"""Liga o Instagram (uma vez). Rodar no PC: uv run coletor/autorizar_instagram.py
Você gera o token no painel da Meta (GUIA-CONTAS.md) e cola aqui — ele não aparece na tela e vai direto para o Supabase.
Depois o robô renova sozinho antes de vencer (60 dias)."""
import getpass
import os
from datetime import timedelta

from comum import ErroAPI, Supabase, agora, carregar_env, http, iso


def main():
    carregar_env()
    sb = Supabase()
    tok = getpass.getpass("Cole o token do Instagram e tecle Enter (não aparece na tela): ").strip()
    if not tok:
        raise SystemExit("Nenhum token colado.")
    eu = http("GET", "https://graph.instagram.com/v24.0/me", params={"fields": "user_id,username,followers_count", "access_token": tok})
    expira = agora() + timedelta(days=59)
    sec = os.environ.get("INSTAGRAM_APP_SECRET")
    if sec:  # se veio um token curto, troca pelo longo (60 dias)
        try:
            r = http("GET", "https://graph.instagram.com/access_token",
                     params={"grant_type": "ig_exchange_token", "client_secret": sec, "access_token": tok})
            tok, expira = r["access_token"], agora() + timedelta(seconds=int(r.get("expires_in", 5184000)))
        except ErroAPI:
            pass  # já era longo
    sb.salvar_token("instagram", access_token=tok, expira_em=iso(expira),
                    extra={"user_id": str(eu.get("user_id") or eu.get("id")), "username": eu.get("username")})
    print(f"Instagram ligado: @{eu.get('username')}. Token vale até {expira:%d/%m/%Y} e o robô renova sozinho.")


if __name__ == "__main__":
    main()
