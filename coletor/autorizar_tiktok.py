"""Liga o TikTok (quando o app do TikTok for aprovado ou em modo Sandbox). Rodar: uv run coletor/autorizar_tiktok.py
1) O script abre a página de autorização do TikTok; você entra e permite.
2) O TikTok volta para o site do painel (página tiktok.html), que mostra um código.
3) Copie o código e cole aqui (não aparece na tela)."""
import getpass
import os
import secrets
import urllib.parse
import webbrowser
from datetime import timedelta

from comum import Supabase, agora, carregar_env, http, iso

ESCOPOS = "user.info.basic,user.info.stats,video.list"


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
