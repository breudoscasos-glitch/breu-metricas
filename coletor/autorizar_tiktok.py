"""Liga o TikTok (quando o app do TikTok for aprovado ou em modo Sandbox). Rodar: uv run coletor/autorizar_tiktok.py
1) O script abre a página de autorização do TikTok; você entra e permite.
2) O TikTok volta para o site do painel (página tiktok.html), que mostra um código.
3) Copie o código e cole aqui (não aparece na tela).
Em duas etapas: --link só mostra o endereço de autorização; depois de copiar o código, --copiado lê da área de transferência e a limpa."""
import getpass
import os
import secrets
import subprocess
import sys
import urllib.parse
import webbrowser
from datetime import timedelta

from comum import Supabase, agora, carregar_env, http, iso

ESCOPOS = "user.info.basic,user.info.stats,video.list"


def codigo_copiado():
    ps = ["powershell", "-NoProfile", "-Command"]
    cod = subprocess.run(ps + ["Get-Clipboard -Raw"], capture_output=True, text=True).stdout.strip()
    subprocess.run(ps + ["Set-Clipboard -Value ' '"], capture_output=True)
    if len(cod) < 20 or any(c.isspace() for c in cod):
        raise SystemExit("O que está copiado não parece o código do TikTok. Clique em Copiar na página de novo.")
    return cod


def main():
    carregar_env()
    ck, cs, site = (os.environ.get(k) for k in ("TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "SITE_URL"))
    if not (ck and cs and site):
        raise SystemExit("Coloque TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET e SITE_URL no .env (ver GUIA-CONTAS.md).")
    sb = Supabase()
    redir = site.rstrip("/") + "/tiktok.html"
    url = "https://www.tiktok.com/v2/auth/authorize/?" + urllib.parse.urlencode({
        "client_key": ck, "scope": ESCOPOS, "response_type": "code",
        "redirect_uri": redir, "state": secrets.token_urlsafe(12)})
    if "--link" in sys.argv:
        print(url)
        return
    if "--copiado" in sys.argv:
        code = codigo_copiado()
    else:
        webbrowser.open(url)
        code = getpass.getpass("Cole o código que apareceu na página e tecle Enter: ").strip()
    r = http("POST", "https://open.tiktokapis.com/v2/oauth/token/", form={
        "client_key": ck, "client_secret": cs, "code": urllib.parse.unquote(code),
        "grant_type": "authorization_code", "redirect_uri": redir})
    if "access_token" not in r:
        raise SystemExit(f"TikTok recusou: {r.get('error_description') or r.get('error')}")
    sb.salvar_token("tiktok", access_token=r["access_token"], refresh_token=r["refresh_token"],
                    expira_em=iso(agora() + timedelta(seconds=int(r.get("expires_in", 86400)))),
                    extra={"client_key": ck, "client_secret": cs, "open_id": r.get("open_id")})
    print("TikTok ligado. O robô começa a ler na próxima rodada (renova o acesso sozinho; vale 1 ano sem uso).")


if __name__ == "__main__":
    main()
