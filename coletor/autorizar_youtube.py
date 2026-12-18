"""Liga o YouTube (uma vez). Rodar no PC: uv run coletor/autorizar_youtube.py
Abre o navegador para você entrar na conta do canal e permitir SÓ LEITURA. O token vai direto para o Supabase."""
import http.server as servidor
import secrets
import threading
import urllib.parse
import webbrowser
from datetime import timedelta
import os

from comum import Supabase, agora, carregar_env, http, iso

ESCOPOS = "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly"


def main():
    carregar_env()
    cid, csec = os.environ.get("GOOGLE_CLIENT_ID"), os.environ.get("GOOGLE_CLIENT_SECRET")
    if not cid or not csec:
        raise SystemExit("Coloque GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no arquivo .env (ver GUIA-CONTAS.md).")
    sb = Supabase()
    estado = secrets.token_urlsafe(16)
    recebido = {}

    class H(servidor.BaseHTTPRequestHandler):
        def do_GET(self):
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            if "code" in q or "error" in q:
                recebido.update({k: v[0] for k, v in q.items()})
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.end_headers()
                self.wfile.write("<h2>Pronto! Pode fechar esta aba e voltar ao terminal.</h2>".encode())
            else:
                self.send_response(404)
                self.end_headers()

        def log_message(self, *a):
            pass

    srv = servidor.HTTPServer(("127.0.0.1", 0), H)
    redir = f"http://127.0.0.1:{srv.server_port}"
    url = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode({
        "client_id": cid, "redirect_uri": redir, "response_type": "code", "scope": ESCOPOS,
        "access_type": "offline", "prompt": "consent", "state": estado})
    print("Abrindo o navegador… entre na conta Google do canal Breu dos Casos e clique em Permitir.")
    webbrowser.open(url)
    t = threading.Thread(target=lambda: [srv.handle_request() for _ in range(5) if not recebido])
    t.start()
    t.join(timeout=600)
    srv.server_close()
    if recebido.get("state") != estado or "code" not in recebido:
        raise SystemExit(f"Não autorizado: {recebido.get('error', 'tempo esgotado')}")

    r = http("POST", "https://oauth2.googleapis.com/token", form={
        "code": recebido["code"], "client_id": cid, "client_secret": csec,
        "redirect_uri": redir, "grant_type": "authorization_code"})
    if not r.get("refresh_token"):
        raise SystemExit("O Google não mandou refresh token. Remova o acesso em myaccount.google.com/permissions e rode de novo.")
    sb.salvar_token("youtube", access_token=r["access_token"], refresh_token=r["refresh_token"],
                    expira_em=iso(agora() + timedelta(seconds=int(r.get("expires_in", 3600)))),
                    extra={"client_id": cid, "client_secret": csec})
    canal = http("GET", "https://www.googleapis.com/youtube/v3/channels", params={"part": "snippet", "mine": "true"},
                 headers={"Authorization": f"Bearer {r['access_token']}"})
    nome = canal["items"][0]["snippet"]["title"] if canal.get("items") else "?"
    print(f"YouTube ligado: canal \"{nome}\". O robô começa a ler na próxima rodada.")


if __name__ == "__main__":
    main()
