"""Copia (uma vez) os dados do painel antigo (exportados em dados-locais/painel-antigo/*.txt) para o Supabase.
Não apaga nada do painel antigo. Pode rodar de novo: atualiza sem duplicar."""
import json
from pathlib import Path

from comum import RAIZ, Supabase, carregar_env

PASTA = RAIZ / "dados-locais" / "painel-antigo"


def ler(nome):
    out = []
    for linha in (PASTA / f"{nome}.txt").read_text(encoding="utf-8").splitlines():
        if "{" not in linha:
            continue
        try:
            d = json.loads(linha[linha.find("{"):])
            out.append((d["id"], d["data"]))
        except (ValueError, KeyError):
            continue
    return out


def main():
    carregar_env()
    sb = Supabase()
    existentes = {v["num"]: v for v in sb.select("videos", select="num,titulo,gancho,duracao_s")}

    for _id, x in ler("videos"):
        num = str(x.get("num") or _id[1:]).zfill(3)
        links = {k: v for k, v in (x.get("links") or {}).items() if str(v).startswith("https://")}
        dados = {"caso": x.get("caso"), "status": x.get("status") or "planejado", "data": x.get("data") or None,
                 "hora": x.get("hora") or "12:00", "nota": x.get("nota") or None, "links": links}
        if num in existentes:
            ant = existentes[num]
            if not ant.get("gancho") and x.get("gancho"):
                dados["gancho"] = x["gancho"]
            sb.update("videos", {"num": f"eq.{num}"}, dados)
        else:
            dados.update({"num": num, "titulo": x.get("caso") or f"Vídeo {num}", "gancho": x.get("gancho"),
                          "duracao_s": float(x["duracao"]) if str(x.get("duracao") or "").replace(".", "").isdigit() else None,
                          "formato": "fabula" if "fábula" in (x.get("caso") or "").lower() else "caso_real"})
            sb.insert("videos", [dados], upsert=True, on_conflict="num")

    ideias = [{"id": i, "caso": x["caso"], "porque": x.get("porque"), "prioridade": int(x.get("prioridade") or 0),
               "status": x.get("status") or "fila", "criada": x.get("criada") or None} for i, x in ler("ideias")]
    sb.insert("ideias", ideias, upsert=True, on_conflict="id")

    aprend = [{"id": i, "texto": x["texto"], "data": x.get("data") or None, "fonte": x.get("fonte")} for i, x in ler("aprendizados")]
    sb.insert("aprendizados", aprend, upsert=True, on_conflict="id")

    for i, x in ler("config"):
        sb.insert("config", [{"chave": i, "valor": x}], upsert=True, on_conflict="chave")

    print(f"vídeos: {len(ler('videos'))} · ideias: {len(ideias)} · aprendizados: {len(aprend)} · config: {len(ler('config'))}")


if __name__ == "__main__":
    main()
