"""Liga o Instagram (uma vez). Rodar no PC: uv run coletor/autorizar_instagram.py [--copiado]
Você gera o token no painel da Meta (GUIA-CONTAS.md) e cola aqui — ele não aparece na tela e vai direto para o Supabase.
Com --copiado, lê o token da área de transferência e a limpa em seguida.
Aceita o login unificado da Meta (apps novos) e o login antigo do Instagram."""
import getpass
import os
import subprocess
import sys
from datetime import datetime, timedelta, timezone

from comum import ErroAPI, Supabase, agora, carregar_env, http, iso

CONTA = "breu.dos.casos"
META = "https://graph.facebook.com/v27.0"
ANTIGO = "https://graph.instagram.com/v24.0"


def ler_token():
    if "--copiado" not in sys.argv:
        return getpass.getpass("Cole o token do Instagram e tecle Enter (não aparece na tela): ").strip()
    ps = ["powershell", "-NoProfile", "-Command"]
    tok = subprocess.run(ps + ["Get-Clipboard -Raw"], capture_output=True, text=True).stdout.strip()
    subprocess.run(ps + ["Set-Clipboard -Value ' '"], capture_output=True)
    if len(tok) < 40 or any(c.isspace() for c in tok):
        raise SystemExit("O que está copiado não parece um token. Copie de novo no painel da Meta.")
    return tok


def unificado(tok):
    """Login unificado: o token não é da conta, então é preciso achar a conta do Instagram que ele enxerga."""
    contas = http("GET", f"{META}/me/assigned_instagram_accounts",
                  params={"fields": "id,username", "access_token": tok}).get("data", [])
    c = next((c for c in contas if c.get("username") == CONTA), None)
    if not c:
        vistas = ", ".join("@" + str(c.get("username")) for c in contas) or "nenhuma"
        raise SystemExit(f"Este token não enxerga @{CONTA} (contas: {vistas}). Gere outro escolhendo a conta certa.")
    expira = None
    try:  # 0 = não vence
        d = http("GET", f"{META}/debug_token", params={"input_token": tok, "access_token": tok}).get("data", {})
        if d.get("expires_at"):
            expira = datetime.fromtimestamp(d["expires_at"], timezone.utc)
        if d.get("scopes") and "instagram_manage_insights" not in d["scopes"]:
            print("Atenção: falta a permissão instagram_manage_insights; sem ela não vêm visualizações nem retenção.")
    except ErroAPI:
        pass
    return tok, expira, {"base": META, "ig_id": c["id"], "username": c["username"]}


def antigo(tok):
    eu = http("GET", f"{ANTIGO}/me", params={"fields": "user_id,username", "access_token": tok})
    if eu.get("username") != CONTA:
        raise SystemExit(f"Este token é de @{eu.get('username')}, não de @{CONTA}. Gere outro na conta certa.")
    expira, sec = agora() + timedelta(days=59), os.environ.get("INSTAGRAM_APP_SECRET")
    if sec:  # se veio um token curto, troca pelo longo (60 dias)
        try:
            r = http("GET", "https://graph.instagram.com/access_token",
                     params={"grant_type": "ig_exchange_token", "client_secret": sec, "access_token": tok})
            tok, expira = r["access_token"], agora() + timedelta(seconds=int(r.get("expires_in", 5184000)))
        except ErroAPI:
            pass  # já era longo
    return tok, expira, {"user_id": str(eu.get("user_id") or eu.get("id")), "username": eu.get("username")}


def main():
    carregar_env()
    sb = Supabase()
    tok = ler_token()
    if not tok:
        raise SystemExit("Nenhum token colado.")
    try:
        tok, expira, extra = unificado(tok)
    except ErroAPI as e1:
        try:
            tok, expira, extra = antigo(tok)
        except ErroAPI as e2:
            raise SystemExit(f"A Meta não aceitou o token.\n  {e1}\n  {e2}") from None
    sb.salvar_token("instagram", access_token=tok, expira_em=iso(expira) if expira else None, extra=extra)
    print(f"Instagram ligado: @{extra['username']}. " + (f"Token vale até {expira:%d/%m/%Y}." if expira else "Token sem data de vencimento informada."))


if __name__ == "__main__":
    main()
