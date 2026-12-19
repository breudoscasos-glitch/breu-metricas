"""Robô coletor — roda a cada 15 min no GitHub Actions (ou à mão: uv run coletor/coletar.py).
Lê YouTube, Instagram e TikTok pelas APIs oficiais e grava no Supabase.
Os logs do GitHub são públicos: aqui só se imprime contagens e erros, nunca números do canal nem tokens."""
import re
import sys
import unicodedata
from datetime import datetime, timedelta, timezone

from comum import ErroAPI, Supabase, agora, carregar_env, http, iso, ler_iso

CAMPOS = ["views", "likes", "comentarios", "compartilhamentos", "salvos", "alcance",
          "tempo_medio_s", "pct_assistido", "inscritos_ganhos"]
IG = "https://graph.instagram.com/v24.0"  # login antigo; o login unificado da Meta grava outro endereço em tokens.extra.base
TT = "https://open.tiktokapis.com/v2"


# ---------- utilidades ----------
def norm(t):
    t = unicodedata.normalize("NFKD", t or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9 ]+", " ", re.sub(r"\s+", " ", t)).strip()


def casar(texto, videos):
    """Descobre de qual vídeo é um post pelo título/legenda."""
    n = norm(texto)
    if not n:
        return None
    for v in videos:
        falas = v.get("falas") or [{}]  # a legenda às vezes começa pela 1ª frase falada
        for chave in (v.get("gancho"), v.get("titulo"), falas[0].get("texto")):
            c = norm(chave)[:40]
            if len(c) >= 15 and c in n:
                return v["num"]
    return None


def dur_iso(d):  # PT1M51S -> 111
    m = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", d or "")
    if not m:
        return None
    h, mi, s = (int(x or 0) for x in m.groups())
    return h * 3600 + mi * 60 + s


def num(x):
    try:
        return int(x) if x is not None else None
    except (TypeError, ValueError):
        return None


class Coleta:
    def __init__(self, sb):
        self.sb = sb
        self.videos = sb.select("videos", select="num,titulo,gancho,falas,duracao_s,duracao_ig_s,velocidade_ig")
        self.posts = {(p["rede"], p["post_id"]): p for p in sb.select("posts")}
        self.ultima = {(l["rede"], l["post_id"]): l for l in sb.select("ultima_leitura")}
        self.ultimo_seg = {}
        for c in sb.select("contas", select="rede,seguidores,lido_em", order="lido_em.desc", limit="30"):
            self.ultimo_seg.setdefault(c["rede"], c["seguidores"])
        self.novas = []

    def post(self, rede, post_id, titulo, url, publicado_em, duracao_s=None):
        chave = (rede, post_id)
        if chave not in self.posts:
            p = {"rede": rede, "post_id": post_id, "titulo": (titulo or "")[:300], "url": url,
                 "publicado_em": publicado_em, "duracao_s": duracao_s,
                 "video_num": casar(titulo, self.videos)}
            self.sb.insert("posts", [p], upsert=True, on_conflict="rede,post_id")
            self.posts[chave] = p
            self.juntar_manual(p)
        else:
            p = self.posts[chave]
            mud = {k: v for k, v in {"titulo": (titulo or "")[:300], "url": url, "publicado_em": publicado_em,
                                     "duracao_s": duracao_s}.items() if v and p.get(k) != v}
            if not p.get("video_num") and casar(titulo, self.videos):
                mud["video_num"] = casar(titulo, self.videos)
            if mud:
                self.sb.update("posts", {"rede": f"eq.{rede}", "post_id": f"eq.{post_id}"}, mud)
                p.update(mud)
            if "video_num" in mud:
                self.juntar_manual(p)

    def juntar_manual(self, p):
        """Números digitados à mão antes de a API achar o post passam para o post de verdade."""
        manual = (p["rede"], f"manual-{p['video_num']}")
        if p["video_num"] and manual in self.posts:
            f = {"rede": f"eq.{p['rede']}", "post_id": f"eq.{manual[1]}"}
            self.sb.update("leituras", f, {"post_id": p["post_id"]})
            self.sb.delete("posts", f)
            del self.posts[manual]

    def leitura(self, rede, post_id, valores):
        """Junta com a última leitura (para manter campos que não vieram agora) e só grava se algo mudou."""
        ant = self.ultima.get((rede, post_id)) or {}
        nova = {k: ant.get(k) for k in CAMPOS}
        nova.update({k: v for k, v in valores.items() if v is not None})
        if ant and all(str(nova[k]) == str(ant.get(k)) for k in CAMPOS):
            return
        nova.update({"rede": rede, "post_id": post_id, "lido_em": iso(agora()), "fonte": "api"})
        self.novas.append(nova)
        self.ultima[(rede, post_id)] = nova

    def seguidores(self, rede, n):
        if n is not None and self.ultimo_seg.get(rede) != n:
            self.sb.insert("contas", [{"rede": rede, "seguidores": n, "lido_em": iso(agora()), "fonte": "api"}])

    def dur_video(self, rede, post_id):
        p = self.posts.get((rede, post_id)) or {}
        if p.get("duracao_s"):
            return float(p["duracao_s"])
        v = next((v for v in self.videos if v["num"] == p.get("video_num")), None)
        if v and rede == "instagram" and v.get("duracao_ig_s"):
            return float(v["duracao_ig_s"])
        if v and v.get("duracao_s"):
            d = float(v["duracao_s"])
            return d / float(v.get("velocidade_ig") or 1.25) if rede == "instagram" else d
        return None

    def gravar(self):
        # PostgREST exige as mesmas chaves em todas as linhas de um lote
        for l in self.novas:
            for k in CAMPOS:
                l.setdefault(k, None)
        for i in range(0, len(self.novas), 200):
            self.sb.insert("leituras", self.novas[i:i + 200])


def vencido(estado, horas):
    return not estado or ler_iso(estado["atualizado_em"]) < agora() - timedelta(hours=horas) + timedelta(minutes=2)


# ---------- YouTube ----------
def youtube(c, sb):
    tk = sb.token("youtube")
    if not tk or not tk.get("refresh_token"):
        return "sem token"
    ex = tk.get("extra") or {}
    if not tk.get("access_token") or not tk.get("expira_em") or ler_iso(tk["expira_em"]) < agora() + timedelta(minutes=5):
        r = http("POST", "https://oauth2.googleapis.com/token", form={
            "client_id": ex["client_id"], "client_secret": ex["client_secret"],
            "refresh_token": tk["refresh_token"], "grant_type": "refresh_token"})
        tk["access_token"] = r["access_token"]
        sb.salvar_token("youtube", access_token=r["access_token"],
                        expira_em=iso(agora() + timedelta(seconds=int(r.get("expires_in", 3600)))))
    h = {"Authorization": f"Bearer {tk['access_token']}"}
    api = "https://www.googleapis.com/youtube/v3"

    canal = http("GET", f"{api}/channels", params={"part": "statistics,contentDetails", "mine": "true"}, headers=h)["items"][0]
    c.seguidores("youtube", num(canal["statistics"].get("subscriberCount")))
    uploads = canal["contentDetails"]["relatedPlaylists"]["uploads"]

    ids, token_pag = [], None
    for _ in range(4):  # até 200 vídeos
        p = {"part": "contentDetails", "playlistId": uploads, "maxResults": 50}
        if token_pag:
            p["pageToken"] = token_pag
        r = http("GET", f"{api}/playlistItems", params=p, headers=h)
        ids += [i["contentDetails"]["videoId"] for i in r.get("items", [])]
        token_pag = r.get("nextPageToken")
        if not token_pag:
            break

    publicos = []
    for i in range(0, len(ids), 50):
        r = http("GET", f"{api}/videos", params={"part": "snippet,statistics,contentDetails,status",
                                                  "id": ",".join(ids[i:i + 50])}, headers=h)
        for v in r.get("items", []):
            if v["status"].get("privacyStatus") != "public":
                continue
            vid, st = v["id"], v["statistics"]
            c.post("youtube", vid, v["snippet"]["title"] + " " + v["snippet"].get("description", "")[:200],
                   f"https://youtube.com/shorts/{vid}", v["snippet"]["publishedAt"],
                   dur_iso(v["contentDetails"].get("duration")))
            c.leitura("youtube", vid, {"views": num(st.get("viewCount")), "likes": num(st.get("likeCount")),
                                       "comentarios": num(st.get("commentCount"))})
            publicos.append((vid, v["snippet"]["publishedAt"][:10]))

    # Analytics (retenção, inscritos, compartilhamentos): dados chegam com 1–2 dias de atraso → a cada 3 h
    if publicos and vencido(sb.estado("yt_analytics"), 3):
        hoje = agora().strftime("%Y-%m-%d")
        rel = "https://youtubeanalytics.googleapis.com/v2/reports"
        falhas = 0
        for vid, data in publicos:
            try:
                base = {"ids": "channel==MINE", "startDate": data, "endDate": hoje, "filters": f"video=={vid}"}
                r = http("GET", rel, params={**base, "metrics": "views,averageViewDuration,averageViewPercentage,subscribersGained,shares"}, headers=h)
                if r.get("rows"):
                    _, dur, pct, insc, comp = r["rows"][0]
                    c.leitura("youtube", vid, {"tempo_medio_s": dur, "pct_assistido": round(pct, 1),
                                               "inscritos_ganhos": num(insc), "compartilhamentos": num(comp)})
                r = http("GET", rel, params={**base, "dimensions": "elapsedVideoTimeRatio",
                                             "metrics": "audienceWatchRatio,relativeRetentionPerformance"}, headers=h)
                if r.get("rows"):
                    sb.insert("retencao_youtube", [{"post_id": vid, "posicao_pct": x[0], "audience_watch_ratio": x[1],
                                                    "relativa": x[2], "lido_em": iso(agora())} for x in r["rows"]],
                              upsert=True, on_conflict="post_id,posicao_pct")
            except ErroAPI as e:  # um relatório que falha não derruba o resto; tenta de novo na próxima rodada
                falhas += 1
                print(f"youtube: relatório falhou ({e})")
        if falhas:
            return f"ok ({len(publicos)} vídeos; {falhas} sem relatório de retenção, tenta de novo)"
        sb.marcar("yt_analytics")
    return f"ok ({len(publicos)} vídeos)"


# ---------- Instagram (login unificado da Meta; ainda aceita o login antigo do Instagram) ----------
def instagram(c, sb):
    tk = sb.token("instagram")
    if not tk or not tk.get("access_token"):
        return "sem token"
    at, ex = tk["access_token"], tk.get("extra") or {}
    base, conta = ex.get("base") or IG, ex.get("ig_id") or "me"
    unificado = "graph.facebook.com" in base
    exp = ler_iso(tk.get("expira_em"))
    if exp and exp < agora():
        return "ERRO: token vencido — gerar outro no painel da Meta e rodar autorizar_instagram.py"
    if not unificado and exp and exp < agora() + timedelta(days=15):  # token longo vence em 60 dias: renova antes
        r = http("GET", "https://graph.instagram.com/refresh_access_token",
                 params={"grant_type": "ig_refresh_token", "access_token": at})
        at = r["access_token"]
        sb.salvar_token("instagram", access_token=at,
                        expira_em=iso(agora() + timedelta(seconds=int(r.get("expires_in", 5184000)))))

    eu = http("GET", f"{base}/{conta}", params={"fields": "followers_count", "access_token": at})
    c.seguidores("instagram", num(eu.get("followers_count")))

    # A lista vem em páginas de 50, da mais nova para a mais antiga. A 1ª página é lida em toda coleta; as seguintes
    # (até 200 mídias) só 1 vez por dia, para os reels antigos não congelarem sem gastar o limite de chamadas da Meta.
    todas_pag = vencido(sb.estado("ig_paginas"), 24)
    midias, apos = [], None
    for _ in range(4 if todas_pag else 1):
        p = {"fields": "id,caption,media_product_type,permalink,timestamp,like_count,comments_count",
             "limit": 50, "access_token": at}
        if apos:
            p["after"] = apos
        r = http("GET", f"{base}/{conta}/media", params=p)
        pag = r.get("data", [])
        midias += pag
        apos = ((r.get("paging") or {}).get("cursors") or {}).get("after")
        if not apos or len(pag) < 50:
            break
    antigos_ok = vencido(sb.estado("ig_antigos"), 6)
    lidos = 0
    for i, m in enumerate(midias):
        if m.get("media_product_type") != "REELS":
            continue
        c.post("instagram", m["id"], m.get("caption", ""), m.get("permalink"), m.get("timestamp"))
        val = {"likes": num(m.get("like_count")), "comentarios": num(m.get("comments_count"))}
        novo = ler_iso(m["timestamp"]) > agora() - timedelta(days=14)
        if novo or antigos_ok or i >= 50:  # além da 1ª página só chega 1 vez por dia: lê tudo
            ins = None
            for met in ("views,reach,saved,shares,ig_reels_avg_watch_time", "views,reach,saved,shares"):
                try:
                    ins = http("GET", f"{base}/{m['id']}/insights", params={"metric": met, "access_token": at})
                    break
                except ErroAPI:
                    continue
            if ins:
                d = {}
                for x in ins.get("data", []):
                    v = x.get("total_value", {}).get("value") if x.get("total_value") else (x.get("values") or [{}])[0].get("value")
                    d[x["name"]] = v
                val.update({"views": num(d.get("views")), "alcance": num(d.get("reach")),
                            "salvos": num(d.get("saved")), "compartilhamentos": num(d.get("shares"))})
                if d.get("ig_reels_avg_watch_time") is not None:
                    seg = round(d["ig_reels_avg_watch_time"] / 1000, 1)
                    val["tempo_medio_s"] = seg
                    dur = c.dur_video("instagram", m["id"])
                    if dur:
                        val["pct_assistido"] = round(min(100, 100 * seg / dur), 1)
        c.leitura("instagram", m["id"], val)
        lidos += 1
    if antigos_ok:
        sb.marcar("ig_antigos")
    if todas_pag:
        sb.marcar("ig_paginas")
    dias = (exp - agora()).days if unificado and exp else None  # o token do login unificado não renova sozinho aqui
    return f"ok ({lidos} reels" + (f"; token vence em {dias} dias, gerar outro)" if dias is not None and dias < 10 else ")")


# ---------- TikTok (Display API) ----------
def tiktok(c, sb):
    tk = sb.token("tiktok")
    if not tk or not tk.get("refresh_token"):
        return "sem token (números à mão no painel)"
    ex = tk.get("extra") or {}
    if not tk.get("expira_em") or ler_iso(tk["expira_em"]) < agora() + timedelta(minutes=30):
        r = http("POST", f"{TT}/oauth/token/", form={
            "client_key": ex["client_key"], "client_secret": ex["client_secret"],
            "grant_type": "refresh_token", "refresh_token": tk["refresh_token"]})
        if "access_token" not in r:
            return f"ERRO renovação: {r.get('error_description') or r.get('error')}"
        tk["access_token"] = r["access_token"]
        sb.salvar_token("tiktok", access_token=r["access_token"], refresh_token=r.get("refresh_token", tk["refresh_token"]),
                        expira_em=iso(agora() + timedelta(seconds=int(r.get("expires_in", 86400)))))
    h = {"Authorization": f"Bearer {tk['access_token']}"}

    u = http("GET", f"{TT}/user/info/", params={"fields": "open_id,follower_count"}, headers=h)
    c.seguidores("tiktok", num((u.get("data") or {}).get("user", {}).get("follower_count")))

    campos = "id,title,video_description,create_time,duration,share_url,view_count,like_count,comment_count,share_count"
    cursor, n = None, 0
    for _ in range(5):
        corpo = {"max_count": 20}
        if cursor:
            corpo["cursor"] = cursor
        r = http("POST", f"{TT}/video/list/", params={"fields": campos}, dados=corpo, headers=h)
        err = (r.get("error") or {}).get("code", "ok")
        if err != "ok":
            return f"ERRO: {err}"
        d = r.get("data") or {}
        for v in d.get("videos", []):
            pub = iso(datetime.fromtimestamp(int(v["create_time"]), timezone.utc))
            c.post("tiktok", str(v["id"]), (v.get("title") or "") + " " + (v.get("video_description") or ""),
                   v.get("share_url"), pub, v.get("duration"))
            c.leitura("tiktok", str(v["id"]), {"views": num(v.get("view_count")), "likes": num(v.get("like_count")),
                                               "comentarios": num(v.get("comment_count")),
                                               "compartilhamentos": num(v.get("share_count"))})
            n += 1
        if not d.get("has_more"):
            break
        cursor = d.get("cursor")
    return f"ok ({n} vídeos)"


def metas(sb):
    """Views ganhas nos últimos 30 dias (TikTok) e 90 dias (YouTube), para o bloco "Rumo à monetização".
    Soma o último número lido de cada post; nos posts mais velhos que a janela, desconta o que já tinham antes dela."""
    val = {}
    for rede, dias, chave in (("tiktok", 30, "tiktok30"), ("youtube", 90, "youtube90")):
        corte, total = agora() - timedelta(days=dias), 0
        publicado = {p["post_id"]: p.get("publicado_em") for p in sb.select("posts", select="post_id,publicado_em", rede=f"eq.{rede}")}
        for l in sb.select("ultima_leitura", select="post_id,views", rede=f"eq.{rede}", views="not.is.null"):
            f = {"select": "views", "rede": f"eq.{rede}", "post_id": f"eq.{l['post_id']}", "views": "not.is.null", "limit": "1"}
            pub, base = ler_iso(publicado.get(l["post_id"])), []
            if not pub or pub < corte:
                base = sb.select("leituras", **f, lido_em=f"lt.{iso(corte).replace('+00:00', 'Z')}", order="lido_em.desc")
                if not base and pub:  # velho, mas só começou a ser lido dentro da janela
                    base = sb.select("leituras", **f, order="lido_em.asc")
            total += max(0, l["views"] - (base[0]["views"] if base else 0))
        val[chave] = total
    atual = sb.select("config", select="valor", chave="eq.contas")
    v = dict(atual[0]["valor"] or {}) if atual else {}
    if any(v.get(k) != n for k, n in val.items()):
        v.update(val, atualizado=iso(agora()))
        sb.insert("config", [{"chave": "contas", "valor": v, "atualizado_em": iso(agora())}], upsert=True, on_conflict="chave")


def main():
    carregar_env()
    sb = Supabase()
    inicio = agora()
    c = Coleta(sb)
    status = {}
    for nome, f in (("youtube", youtube), ("instagram", instagram), ("tiktok", tiktok)):
        try:
            status[nome] = f(c, sb)
        except ErroAPI as e:
            status[nome] = f"ERRO: {e}"
        except Exception as e:  # nunca derrubar as outras redes
            status[nome] = f"ERRO: {type(e).__name__}: {str(e)[:150]}"
        print(f"{nome}: {status[nome]}")
    c.gravar()
    print(f"leituras novas: {len(c.novas)}")
    try:
        metas(sb)
    except Exception as e:  # o resumo das metas nunca derruba a coleta
        print(f"metas: ERRO {type(e).__name__}: {str(e)[:150]}")
    sb.insert("coletas", [{"iniciada_em": iso(inicio), "terminada_em": iso(agora()), "status": status}])
    if all(str(s).startswith("ERRO") for s in status.values()):
        sys.exit(1)  # GitHub manda e-mail de falha


if __name__ == "__main__":
    main()
