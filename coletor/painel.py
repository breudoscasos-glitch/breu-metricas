"""Painel do Breu dos Casos pela linha de comando (para as tarefas do Claude). Usa a chave do .env.

  painel.py ver                                  → agenda, ideias escolhidas e pedidos de ajuste (JSON)
  painel.py status 011 aguardando ["nota"]       → muda o status (planejado|roteiro|aguardando|ajuste|aprovado|agendado|publicado)
  painel.py video 011 --caso "..." --data 2026-12-21 [--gancho ..] [--status ..] [--nota ..] [--duracao 88]
                      [--tiktok URL] [--youtube URL] [--instagram URL] [--publicado-em 2026-12-21T12:00:00-03:00]
  painel.py ideia "Caso" ["por que viraliza"]    → adiciona ideia
  painel.py ideia-usada i001                     → marca ideia como usada
  painel.py aprendizado "texto" ["fonte"]        → adiciona aprendizado
  painel.py contas --tiktok30 N --youtube90 N    → views de 30/90 dias; desde 18/12 o robô recalcula sozinho a cada rodada
"""
import argparse
import json
import sys
from datetime import datetime, timezone

from comum import Supabase, carregar_env

STATUS = ["planejado", "roteiro", "aguardando", "ajuste", "aprovado", "agendado", "publicado"]


def main():
    carregar_env()
    sb = Supabase()
    a = sys.argv[1:]
    if not a:
        print(__doc__); return
    cmd = a[0]
    agora = datetime.now(timezone.utc).isoformat()

    if cmd == "ver":
        vs = sb.select("videos", select="num,caso,titulo,status,data,hora,nota,links,gancho", order="num")
        ideias = sb.select("ideias", select="*", order="prioridade.desc")
        print(json.dumps({"videos": vs, "ideias": [i for i in ideias if i["status"] != "usada"]}, ensure_ascii=False, indent=1, default=str))

    elif cmd == "status":
        num, st = a[1].zfill(3), a[2]
        if st not in STATUS:
            sys.exit(f"status inválido: {st}")
        d = {"status": st}
        if len(a) > 3:
            d["nota"] = a[3]
        if st == "aprovado":
            d["aprovado_em"] = agora
        sb.update("videos", {"num": f"eq.{num}"}, d)
        print(f"{num} → {st}")

    elif cmd == "video":
        p = argparse.ArgumentParser(prog="painel.py video")
        p.add_argument("num"); p.add_argument("--caso"); p.add_argument("--data"); p.add_argument("--hora")
        p.add_argument("--gancho"); p.add_argument("--status", choices=STATUS); p.add_argument("--nota")
        p.add_argument("--duracao", type=float); p.add_argument("--publicado-em")
        for r in ("tiktok", "youtube", "instagram"):
            p.add_argument(f"--{r}")
        o = p.parse_args(a[1:])
        num = o.num.zfill(3)
        atual = sb.select("videos", select="num,links", num=f"eq.{num}")
        d = {k: v for k, v in {"caso": o.caso, "data": o.data, "hora": o.hora, "gancho": o.gancho, "status": o.status,
                                "nota": o.nota, "duracao_s": o.duracao, "publicado_em": o.publicado_em}.items() if v is not None}
        links = dict((atual[0].get("links") or {}) if atual else {})
        for r in ("tiktok", "youtube", "instagram"):
            if getattr(o, r):
                links[r] = getattr(o, r)
        if links:
            d["links"] = links
        if atual:
            sb.update("videos", {"num": f"eq.{num}"}, d)
        else:
            d.setdefault("status", "planejado"); d.setdefault("hora", "12:00")
            sb.insert("videos", [{"num": num, "titulo": o.caso or f"Vídeo {num}", "formato": "fabula", **d}])
        print(f"{num} salvo")

    elif cmd == "ideia":
        sb.insert("ideias", [{"caso": a[1], "porque": a[2] if len(a) > 2 else None}])
        print("ideia adicionada")

    elif cmd == "ideia-usada":
        sb.update("ideias", {"id": f"eq.{a[1]}"}, {"status": "usada"})
        print(f"{a[1]} usada")

    elif cmd == "aprendizado":
        sb.insert("aprendizados", [{"texto": a[1], "fonte": a[2] if len(a) > 2 else "Claude"}])
        print("aprendizado salvo")

    elif cmd == "numeros":
        # números lidos à mão (Studio / Business Suite) → leituras com fonte manual
        p = argparse.ArgumentParser(prog="painel.py numeros")
        p.add_argument("num"); p.add_argument("rede", choices=["tiktok", "youtube", "instagram"])
        for k in ("views", "likes", "comentarios", "compartilhamentos", "salvos", "alcance", "inscritos_ganhos"):
            p.add_argument(f"--{k}", type=int)
        p.add_argument("--tempo-medio", type=float, dest="tempo_medio_s"); p.add_argument("--pct-assistido", type=float, dest="pct_assistido")
        o = p.parse_args(a[1:])
        num = o.num.zfill(3)
        vals = {k: v for k, v in vars(o).items() if k not in ("num", "rede") and v is not None}
        if not vals:
            sys.exit("nenhum número informado")
        posts = sb.select("posts", select="post_id", rede=f"eq.{o.rede}", video_num=f"eq.{num}")
        if posts:
            post_id = posts[0]["post_id"]
        else:
            post_id = f"manual-{num}"
            sb.insert("posts", [{"rede": o.rede, "post_id": post_id, "video_num": num}], upsert=True, on_conflict="rede,post_id")
        sb.insert("leituras", [{"rede": o.rede, "post_id": post_id, "lido_em": agora, "fonte": "manual", **vals}])
        print(f"{num} {o.rede}: {vals}")

    elif cmd == "seguidores":
        linhas = [{"rede": r, "seguidores": int(n), "fonte": "manual", "lido_em": agora} for r, n in zip(a[1::2], a[2::2])]
        sb.insert("contas", linhas)
        print("seguidores salvos")

    elif cmd == "contas":
        p = argparse.ArgumentParser(prog="painel.py contas")
        p.add_argument("--tiktok30", type=int); p.add_argument("--youtube90", type=int)
        o = p.parse_args(a[1:])
        atual = sb.select("config", select="valor", chave="eq.contas")
        v = dict(atual[0]["valor"] or {}) if atual else {}
        if o.tiktok30 is not None: v["tiktok30"] = o.tiktok30
        if o.youtube90 is not None: v["youtube90"] = o.youtube90
        v["atualizado"] = agora
        sb.insert("config", [{"chave": "contas", "valor": v, "atualizado_em": agora}], upsert=True, on_conflict="chave")
        print("contas salvas")
    else:
        print(__doc__)


if __name__ == "__main__":
    main()
