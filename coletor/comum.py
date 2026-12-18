"""Funções comuns: HTTP sem dependências, acesso ao Supabase e leitura do .env local.
Nunca imprime tokens nem URLs com token."""
import time
import json
import os
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from http.client import IncompleteRead

RAIZ = Path(__file__).resolve().parent.parent


def carregar_env():
    """Lê metricas/.env (só no PC dela; no GitHub as variáveis vêm dos Secrets)."""
    arq = RAIZ / ".env"
    if arq.exists():
        for linha in arq.read_text(encoding="utf-8").splitlines():
            linha = linha.strip()
            if linha and not linha.startswith("#") and "=" in linha:
                k, v = linha.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


class ErroAPI(Exception):
    pass


def http(metodo, url, params=None, dados=None, form=None, headers=None, timeout=30):
    """Só leituras (GET) são repetidas quando a conexão cai; gravar duas vezes poderia duplicar."""
    vezes = 3 if metodo == "GET" else 1
    for i in range(vezes):
        try:
            return _http(metodo, url, params, dados, form, headers, timeout)
        except (ConnectionError, TimeoutError, IncompleteRead) as e:
            if i == vezes - 1:
                raise ErroAPI(f"{urllib.parse.urlparse(url).netloc}: conexão caiu ({type(e).__name__})") from None
            time.sleep(2 * (i + 1))


def _http(metodo, url, params, dados, form, headers, timeout):
    if params:
        url += ("&" if "?" in url else "?") + urllib.parse.urlencode(params)
    corpo = None
    h = dict(headers or {})
    if form is not None:
        corpo = urllib.parse.urlencode(form).encode()
        h["Content-Type"] = "application/x-www-form-urlencoded"
    elif dados is not None:
        corpo = json.dumps(dados).encode()
        h["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=corpo, method=metodo, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            txt = r.read().decode("utf-8")
            return json.loads(txt) if txt.strip() else None
    except urllib.error.HTTPError as e:
        try:
            det = json.loads(e.read().decode("utf-8"))
            msg = det.get("error", det)
            if isinstance(msg, dict):
                msg = msg.get("message") or msg.get("error_description") or msg.get("code") or str(msg)
            msg = det.get("error_description") or msg
        except Exception:
            msg = e.reason
        host = urllib.parse.urlparse(url).netloc  # só o domínio: a URL pode ter token
        raise ErroAPI(f"{host} HTTP {e.code}: {str(msg)[:200]}") from None
    except urllib.error.URLError as e:
        raise ErroAPI(f"{urllib.parse.urlparse(url).netloc}: {e.reason}") from None


def agora():
    return datetime.now(timezone.utc)


def iso(dt):
    return dt.astimezone(timezone.utc).isoformat(timespec="seconds")


def ler_iso(txt):
    if not txt:
        return None
    return datetime.fromisoformat(txt.replace("Z", "+00:00"))


class Supabase:
    """Cliente REST mínimo com a chave secreta (service_role). Só roda no robô e nos scripts locais."""

    def __init__(self):
        self.url = os.environ.get("SUPABASE_URL", "").rstrip("/")
        chave = os.environ.get("SUPABASE_SERVICE_KEY", "")
        if not self.url or not chave:
            raise SystemExit("Falta SUPABASE_URL ou SUPABASE_SERVICE_KEY (Secrets do GitHub ou .env local).")
        self.h = {"apikey": chave}
        if not chave.startswith("sb_"):  # chave antiga (JWT) também vai no Authorization
            self.h["Authorization"] = f"Bearer {chave}"

    def _u(self, tabela):
        return f"{self.url}/rest/v1/{tabela}"

    def select(self, tabela, **params):
        params.setdefault("select", "*")
        return http("GET", self._u(tabela), params=params, headers=self.h) or []

    def insert(self, tabela, linhas, upsert=False, on_conflict=None):
        if not linhas:
            return
        h = dict(self.h)
        h["Prefer"] = "return=minimal" + (",resolution=merge-duplicates" if upsert else "")
        params = {"on_conflict": on_conflict} if on_conflict else None
        http("POST", self._u(tabela), params=params, dados=linhas, headers=h)

    def update(self, tabela, filtro, valores):
        h = dict(self.h)
        h["Prefer"] = "return=minimal"
        http("PATCH", self._u(tabela), params=filtro, dados=valores, headers=h)

    def delete(self, tabela, filtro):
        http("DELETE", self._u(tabela), params=filtro, headers=self.h)

    # tokens
    def token(self, rede):
        r = self.select("tokens", rede=f"eq.{rede}")
        return r[0] if r else None

    def salvar_token(self, rede, **campos):
        campos["rede"] = rede
        campos["atualizado_em"] = iso(agora())
        self.insert("tokens", [campos], upsert=True, on_conflict="rede")

    # estado
    def estado(self, chave):
        r = self.select("estado", chave=f"eq.{chave}")
        return r[0] if r else None

    def marcar(self, chave, valor=None):
        self.insert("estado", [{"chave": chave, "valor": valor, "atualizado_em": iso(agora())}],
                    upsert=True, on_conflict="chave")
