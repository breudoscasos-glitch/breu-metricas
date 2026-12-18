"""Cadastra/atualiza os vídeos no banco a partir das pastas do canal (roda no PC):
    uv run coletor/sincronizar_videos.py            → grava no Supabase
    uv run coletor/sincronizar_videos.py --json X   → só gera um JSON (teste do site sem banco)
Lê videos/NNN-*/public/roteiro.json (título, falas com tempo) e post.md (legenda, links das redes).
Se existir dados-locais/semente.json (números anotados à mão antes do robô), importa também."""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

from comum import RAIZ, carregar_env

CANAL = RAIZ.parent / "videos"
SEMENTE = RAIZ / "dados-locais" / "semente.json"


def duracao_mp4(arq):
    ff = shutil.which("ffprobe")
    if not ff or not arq.exists():
        return None
    try:
        out = subprocess.run([ff, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(arq)],
                             capture_output=True, text=True, timeout=20).stdout.strip()
        return round(float(out), 1)
    except Exception:
        return None


def ler_pasta(pasta):
    rot = json.loads((pasta / "public" / "roteiro.json").read_text(encoding="utf-8"))
    post = (pasta / "post.md").read_text(encoding="utf-8")
    num = pasta.name[:3]
    t, falas = 0.0, []
    for c in rot.get("cenas", []):
        d = float(c.get("durVoz") or 0)
        if c.get("fala"):
            falas.append({"ini": round(t, 2), "fim": round(t + d, 2), "texto": c["fala"]})
        t += d
    gancho = None
    for sec in ("TikTok", "Instagram", "YouTube"):
        m = re.search(rf"## {sec}[^\n]*\n((?:.*\n?){{0,3}})", post)
        linhas = [l for l in (m.group(1).splitlines() if m else []) if l.strip() and not l.strip().startswith(("(", "#"))]
        if linhas:
            gancho = re.sub(r"^(?:T[ií]tulo:\s*)?[⚠️\s]+|[🛑\s]+$", "", linhas[0]).strip()
            break
    dur = duracao_mp4(pasta / "out" / "video-postar.mp4") or round(t, 1)
    takes = sum(len(c.get("imgs") or [0]) for c in rot.get("cenas", []))  # cada imagem = 1 take
    v = {"num": num, "titulo": rot.get("titulo") or pasta.name, "gancho": gancho, "duracao_s": dur,
         "formato": "caso_real" if not rot.get("estilo") else "fabula", "falas": falas,
         "pergunta_sim_nao": bool(re.search(r"SIM ou N[ÃA]O", post)),
         "cenas": takes, "seg_por_cena": round(dur / max(1, takes), 1)}
    posts = []
    for tt in sorted(set(re.findall(r"tiktok\.com/@[\w.]+/video/(\d+)", post))):
        posts.append({"rede": "tiktok", "post_id": tt, "video_num": num,
                      "url": f"https://www.tiktok.com/@breu.dos.casos/video/{tt}"})
    for yt in sorted(set(re.findall(r"youtube\.com/shorts/([\w-]{11})", post))):
        posts.append({"rede": "youtube", "post_id": yt, "video_num": num, "url": f"https://youtube.com/shorts/{yt}"})
    return v, posts


def coletar_pastas():
    por_num = {}
    for p in sorted(CANAL.glob("[0-9][0-9][0-9]*")):
        if (p / "post.md").exists() and (p / "public" / "roteiro.json").exists():
            por_num[p.name[:3]] = p  # pasta com post.md é a que foi publicada
    videos, posts = [], []
    for num in sorted(por_num):
        v, ps = ler_pasta(por_num[num])
        videos.append(v)
        posts += ps
    return videos, posts


def main():
    videos, posts = coletar_pastas()
    semente = json.loads(SEMENTE.read_text(encoding="utf-8")) if SEMENTE.exists() else {}
    for v in videos:  # dados que não estão nas pastas (data de publicação, variáveis de produção)
        v.update(semente.get("videos", {}).get(v["num"], {}))
    for p in semente.get("posts", []):
        if not any(q["rede"] == p["rede"] and q["post_id"] == p["post_id"] for q in posts):
            posts.append(p)
    leituras = semente.get("leituras", [])

    if "--json" in sys.argv:
        destino = Path(sys.argv[sys.argv.index("--json") + 1])
        destino.write_text(json.dumps({"videos": videos, "posts": posts, "leituras": leituras,
                                       "contas": semente.get("contas", [])}, ensure_ascii=False, indent=1),
                           encoding="utf-8")
        print(f"{len(videos)} vídeos, {len(posts)} posts → {destino}")
        return

    carregar_env()
    from comum import Supabase
    sb = Supabase()
    chaves = {"num", "titulo", "gancho", "duracao_s", "formato", "falas", "pergunta_sim_nao", "publicado_em",
              "flash_forward", "texto_gancho", "nota_gancho", "velocidade_ig", "duracao_ig_s", "tema", "estrutura", "cenas", "seg_por_cena"}
    # mesmas chaves em todas as linhas (exigência do PostgREST); não apaga o que ela editou no site
    for grupo in {tuple(sorted(k for k in v if k in chaves)) for v in videos}:
        linhas = [{k: v[k] for k in grupo} for v in videos if tuple(sorted(k for k in v if k in chaves)) == grupo]
        sb.insert("videos", linhas, upsert=True, on_conflict="num")
    existentes = {(p["rede"], p["post_id"]) for p in sb.select("posts", select="rede,post_id")}
    novos = [{"rede": p["rede"], "post_id": p["post_id"], "video_num": p.get("video_num"), "url": p.get("url"),
              "publicado_em": p.get("publicado_em")} for p in posts if (p["rede"], p["post_id"]) not in existentes]
    sb.insert("posts", novos)
    if leituras and not sb.select("leituras", fonte="eq.manual", limit="1"):
        for l in leituras:
            l["fonte"] = "manual"
        cols = {k for l in leituras for k in l}
        sb.insert("leituras", [{k: l.get(k) for k in cols} for l in leituras])
        print(f"{len(leituras)} leituras anotadas à mão importadas.")
    if semente.get("contas") and not sb.select("contas", limit="1"):
        sb.insert("contas", [dict(c, fonte="manual") for c in semente["contas"]])
    print(f"{len(videos)} vídeos atualizados, {len(novos)} posts novos.")


if __name__ == "__main__":
    main()
