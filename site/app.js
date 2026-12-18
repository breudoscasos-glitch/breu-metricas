// Painel de métricas — Breu dos Casos. Lê do Supabase (só com login) e atualiza sozinho (Realtime).
const CFG = window.CONFIG || {};
const DEMO = new URLSearchParams(location.search).has("demo");
const TZ = "America/Sao_Paulo";
const REDES = ["tiktok", "youtube", "instagram"];
const NOME = { tiktok: "TikTok", youtube: "YouTube", instagram: "Instagram" };
const COR = { tiktok: "var(--tt)", youtube: "var(--yt)", instagram: "var(--ig)" };
const HORA = 3600e3;

// ---------- textos PT / EN ----------
const T = {
  pt: {
    sub: "métricas", last: "Última coleta", ago: "há", never: "ainda não houve coleta", next: "próxima em ~",
    min: "min", h: "h", d: "d", followers: "Seguidores", views: "Views", likes: "Curtidas", coment: "Comentários",
    compart: "Compart.", salvos: "Salvos", ret: "Retenção", ret_full: "Retenção (% assistido)", alcance: "Alcance",
    tempo: "Tempo médio", insc: "Inscritos ganhos", v24: "Views 24 h", total: "total", all: "Todas as redes",
    recs: "3 mudanças para o próximo vídeo", alerts: "Alertas", videos: "Vídeos", ranking: "Ranking",
    growth: "Crescimento nas primeiras 48 h", retention: "Retenção no YouTube — onde o público sai",
    manual: "Lançar números à mão", link: "Posts sem vídeo ligado", edit: "Variáveis de produção",
    save: "Salvar", saved: "Salvo", video: "Vídeo", network: "Rede", format: "Formato", fable: "fábula", real: "caso real",
    published: "publicado", notpub: "não publicado", since: "desde a última hora", nodata: "sem dados ainda",
    avg_others: "média dos anteriores", hours_after: "horas depois de publicar", leaving: "saem aqui",
    phrase: "frase", noret: "A curva de retenção do YouTube chega 1–2 dias depois de publicar.",
    norecs: "Ainda há poucos dados para comparar. As recomendações aparecem quando houver 2+ vídeos com números.",
    login_t: "Entrar no painel", login_p: "Digite seu e-mail: chega um link de acesso (sem senha).", send: "Enviar link",
    sent: "Link enviado! Abra o e-mail neste aparelho.", logout: "Sair", status: "Status das redes",
    hook_score: "Nota do gancho", ff: "Flash-forward", hook_txt: "Texto de gancho na tela", yesno: "Pergunta SIM/NÃO",
    theme: "Tema", demo: "MODO DEMONSTRAÇÃO — números de exemplo, nada é salvo", followers_now: "seguidores agora",
    pick: "escolher…", linked: "Ligado", pt_hint: "Use para o TikTok enquanto a API não é aprovada.",
    saved_toast: "Números salvos.", rank_by: "ordenar clicando no título da coluna", none_link: "Todos os posts estão ligados a um vídeo.",
    works: "O que funciona — comparação entre os vídeos", summary: "Resumo", good: "Deu certo", bad: "Deu errado",
    at_age: "views nas primeiras {h} h", same_age: "na mesma idade", few: "poucos dados", vids: "vídeo(s)",
    best_is: "Melhor", vs: "vs", diff_title: "O que mudou do melhor para os últimos",
    hot: "está viralizando: {x}× a média na mesma idade. Responda comentários já e prepare a parte 2.",
    cold: "está abaixo: {x}× a média na mesma idade. Confira gancho e horário.",
  },
  en: {
    sub: "metrics", last: "Last update", ago: "", never: "no data collected yet", next: "next in ~",
    min: "min", h: "h", d: "d", followers: "Followers", views: "Views", likes: "Likes", coment: "Comments",
    compart: "Shares", salvos: "Saves", ret: "Retention", ret_full: "Retention (% watched)", alcance: "Reach",
    tempo: "Avg. watch", insc: "Subs gained", v24: "Views 24 h", total: "total", all: "All networks",
    recs: "3 changes for the next video", alerts: "Alerts", videos: "Videos", ranking: "Ranking",
    growth: "Growth in the first 48 h", retention: "YouTube retention — where viewers leave",
    manual: "Enter numbers manually", link: "Posts not linked to a video", edit: "Production variables",
    save: "Save", saved: "Saved", video: "Video", network: "Network", format: "Format", fable: "fable", real: "true crime",
    published: "published", notpub: "not published", since: "in the last hour", nodata: "no data yet",
    avg_others: "average of previous", hours_after: "hours after publishing", leaving: "leave here",
    phrase: "line", noret: "YouTube's retention curve arrives 1–2 days after publishing.",
    norecs: "Not enough data to compare yet. Recommendations show up once 2+ videos have numbers.",
    login_t: "Sign in", login_p: "Type your e-mail: you'll get a sign-in link (no password).", send: "Send link",
    sent: "Link sent! Open the e-mail on this device.", logout: "Sign out", status: "Network status",
    hook_score: "Hook score", ff: "Flash-forward", hook_txt: "On-screen hook text", yesno: "YES/NO question",
    theme: "Theme", demo: "DEMO MODE — sample numbers, nothing is saved", followers_now: "followers now",
    pick: "choose…", linked: "Linked", pt_hint: "Use for TikTok while the API is not approved.",
    saved_toast: "Numbers saved.", rank_by: "click a column title to sort", none_link: "Every post is linked to a video.",
    works: "What works — comparing the videos", summary: "Summary", good: "Worked", bad: "Didn't work",
    at_age: "views in the first {h} h", same_age: "at the same age", few: "little data", vids: "video(s)",
    best_is: "Best", vs: "vs", diff_title: "What changed from the best to the latest",
    hot: "is going viral: {x}× the average at the same age. Reply to comments now and plan part 2.",
    cold: "is under-performing: {x}× the average at the same age. Check the hook and posting time.",
  },
};
let LANG = localStorage.getItem("lang") || "pt";
const t = (k) => T[LANG][k] ?? k;

// ---------- utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = (n, d = 0) => (n == null || isNaN(n) ? "—" : Number(n).toLocaleString(LANG === "pt" ? "pt-BR" : "en-US", { maximumFractionDigits: d }));
const ms = (s) => (s ? new Date(s).getTime() : null);
const dataHora = (s) => new Date(s).toLocaleString(LANG === "pt" ? "pt-BR" : "en-US", { timeZone: TZ, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const idade = (ms_) => { const m = Math.max(0, Math.round(ms_ / 60000)); return m < 60 ? `${m} ${t("min")}` : m < 2880 ? `${Math.floor(m / 60)} ${t("h")}${m % 60 ? " " + (m % 60) : ""}` : `${Math.floor(m / 1440)} ${t("d")}`; };
const media = (a) => { const b = a.filter((x) => x != null && !isNaN(x)); return b.length ? b.reduce((s, x) => s + x, 0) / b.length : null; };
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); setTimeout(() => el.classList.remove("on"), 2500); }

// ---------- dados ----------
let sb = null, D = null;
const S = { rankRede: "todas", rankOrd: "v24", growRede: "youtube", retVideo: null };

async function todas(tabela, ordem) {
  const out = []; let de = 0;
  for (;;) {
    let q = sb.from(tabela).select("*").range(de, de + 999);
    if (ordem) q = q.order(ordem, { ascending: true });
    const { data, error } = await q;
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
    de += 1000;
  }
}

async function carregar() {
  if (DEMO) {
    const j = await (await fetch("demo.json")).json();
    return { videos: j.videos, posts: j.posts, leituras: j.leituras, contas: j.contas || [], retencao: j.retencao || [],
      coleta: j.coleta || { terminada_em: new Date(Date.now() - 6 * 60e3).toISOString(), status: { youtube: "ok (demo)", instagram: "ok (demo)", tiktok: "sem token (números à mão no painel)" } } };
  }
  const [videos, posts, leituras, contas, retencao, col] = await Promise.all([
    todas("videos"), todas("posts"), todas("leituras", "lido_em"), todas("contas", "lido_em"), todas("retencao_youtube"),
    sb.from("coletas").select("*").order("terminada_em", { ascending: false }).limit(1),
  ]);
  return { videos, posts, leituras, contas, retencao, coleta: col.data?.[0] || null };
}

function indexar(d) {
  d.videos.sort((a, b) => a.num.localeCompare(b.num));
  d.serie = {};
  for (const l of d.leituras) (d.serie[l.rede + "|" + l.post_id] ||= []).push(l);
  for (const k in d.serie) d.serie[k].sort((a, b) => ms(a.lido_em) - ms(b.lido_em));
  d.porVideo = {};
  for (const p of d.posts) if (p.video_num) ((d.porVideo[p.video_num] ||= {})[p.rede] ||= []).push(p);
  // post principal de cada rede = o que tem mais views
  d.principal = (num, rede) => {
    const ps = d.porVideo[num]?.[rede] || [];
    let best = null, bv = -1;
    for (const p of ps) { const s = d.serie[rede + "|" + p.post_id]; const v = s ? s[s.length - 1].views ?? 0 : -1; if (v > bv) { bv = v; best = p; } }
    return best;
  };
  d.vid = Object.fromEntries(d.videos.map((v) => [v.num, v]));
  return d;
}

// métricas consolidadas (cada campo = valor mais recente não vazio)
function atual(rede, post) {
  const s = post && D.serie[rede + "|" + post.post_id];
  if (!s) return null;
  const r = {};
  for (const l of s) for (const k in l) if (l[k] != null) r[k] = l[k];
  return r;
}
function pubMs(v, rede, post) { return ms(post?.publicado_em) || ms(v.publicado_em); }
function viewsEm(rede, post, pub, h) {
  const s = (post && D.serie[rede + "|" + post.post_id]) || [];
  if (!pub || !s.length) return null;
  const alvo = pub + h * HORA;
  const pts = [[pub, 0], ...s.filter((l) => l.views != null).map((l) => [ms(l.lido_em), l.views])];
  if (pts[pts.length - 1][0] < alvo - 0.25 * h * HORA) return null; // ainda não chegou nessa idade
  // Interpola numa escala de tempo "curva típica de Short" (cresce rápido nas primeiras ~12 h e depois desacelera).
  // Com leituras de 15 em 15 min isso é praticamente linear; com poucas leituras à mão evita subestimar as primeiras horas.
  const F = (x) => 1 - Math.exp(-Math.max(0, x - pub) / (12 * HORA));
  for (let i = 1; i < pts.length; i++) {
    if (pts[i][0] >= alvo) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; const f0 = F(x0), f1 = F(x1); return f1 === f0 ? y1 : y0 + ((y1 - y0) * (F(alvo) - f0)) / (f1 - f0); }
  }
  return pts[pts.length - 1][1];
}
function variacaoHora(rede, post) {
  const s = (post && D.serie[rede + "|" + post.post_id]) || [];
  const ult = s.filter((l) => l.views != null).pop();
  if (!ult) return null;
  const base = s.filter((l) => l.views != null && ms(l.lido_em) <= ms(ult.lido_em) - 50 * 60e3).pop();
  return base ? ult.views - base.views : null;
}
function retencao(rede, m) { return m?.pct_assistido ?? null; }

function linhaVideo(v) {
  const r = { v, redes: {} };
  for (const rede of REDES) {
    const p = D.principal(v.num, rede);
    const m = atual(rede, p);
    const pub = pubMs(v, rede, p);
    r.redes[rede] = { p, m, pub, v24: viewsEm(rede, p, pub, 24), dh: variacaoHora(rede, p) };
  }
  const soma = (f) => { const xs = REDES.map((x) => f(r.redes[x])).filter((x) => x != null); return xs.length ? xs.reduce((a, b) => a + b, 0) : null; };
  r.views = soma((x) => x.m?.views); r.v24 = soma((x) => x.v24); r.coment = soma((x) => x.m?.comentarios);
  r.compart = soma((x) => x.m?.compartilhamentos); r.salvos = soma((x) => x.m?.salvos);
  r.ret = media(REDES.map((x) => retencao(x, r.redes[x].m)));
  const pubs = REDES.map((x) => r.redes[x].pub).filter(Boolean);
  r.pub = pubs.length ? Math.min(...pubs) : null;
  return r;
}

// ---------- análise ----------
function analisar(linhas) {
  const pub = linhas.filter((l) => l.views != null && l.pub && l.pub < Date.now());
  const alertas = [], recs = [];
  // alertas: vídeos com menos de 48 h comparados com a média dos outros na mesma idade
  for (const l of pub) {
    const h = (Date.now() - l.pub) / HORA;
    if (h > 48 || h < 1) continue;
    for (const rede of REDES) {
      const x = l.redes[rede]; if (!x.p || x.m?.views == null) continue;
      const vals = pub.filter((o) => o !== l).map((o) => viewsEm(rede, o.redes[rede].p, o.redes[rede].pub, h)).filter((x) => x != null);
      const outros = media(vals);
      if (vals.length < 2 || outros < 20) continue;
      const razao = x.m.views / outros;
      if (razao >= 2 && x.m.views >= 200) alertas.push({ c: "hot", txt: `🔥 ${l.v.num} · ${NOME[rede]} ${t("hot").replace("{x}", fmt(razao, 1))}` });
      else if (razao <= 0.5) alertas.push({ c: "cold", txt: `⚠️ ${l.v.num} · ${NOME[rede]} ${t("cold").replace("{x}", fmt(razao, 1))}` });
    }
  }
  if (pub.length < 2) return { alertas, recs };
  const alvo = [...pub].filter((l) => Date.now() - l.pub > 6 * HORA).sort((a, b) => b.pub - a.pub)[0] || pub[pub.length - 1];
  const outros = pub.filter((l) => l !== alvo);
  const add = (peso, pt, en, porque_pt, porque_en) => recs.push({ peso, txt: LANG === "pt" ? pt : en, why: LANG === "pt" ? porque_pt : porque_en });
  const R = (l, rede) => l.redes[rede].m || {};

  // 1. retenção do YouTube abaixo dos anteriores
  const ytA = R(alvo, "youtube").pct_assistido, ytM = media(outros.map((o) => R(o, "youtube").pct_assistido));
  if (ytA != null && ytM && ytA < ytM * 0.92)
    add((ytM - ytA) / ytM * 3, "Prender mais nos 3 primeiros segundos: imagem mais forte no 1º quadro + pergunta aberta logo na 1ª frase.",
      "Hook harder in the first 3 seconds: strongest image on frame 1 + an open question in the first line.",
      `YouTube ${alvo.v.num}: ${fmt(ytA, 1)}% assistido vs ${fmt(ytM, 1)}% nos anteriores.`, `YouTube ${alvo.v.num}: ${fmt(ytA, 1)}% watched vs ${fmt(ytM, 1)}% before.`);
  // 2. Instagram: média assistida < 40% → meio arrasta
  const igA = R(alvo, "instagram").pct_assistido;
  if (igA != null && igA < 40)
    add((40 - igA) / 40 * 2.5, "O meio arrasta: cortar 10–15 s do meio e abrir uma nova pergunta a cada 15 s.",
      "The middle drags: cut 10–15 s and open a new question every 15 s.",
      `Instagram ${alvo.v.num}: só ${fmt(igA, 0)}% do vídeo assistido em média.`, `Instagram ${alvo.v.num}: only ${fmt(igA, 0)}% watched on average.`);
  // 3. maior queda na curva de retenção → frase
  const queda = maiorQueda(alvo.v);
  if (queda)
    add(queda.perda * 6, `Reescrever ou cortar a frase dos ${fmt(queda.seg)} s: "${queda.frase.slice(0, 90)}".`,
      `Rewrite or cut the line at ${fmt(queda.seg)} s: "${queda.frase.slice(0, 90)}".`,
      `Ali ${fmt(queda.perda * 100, 0)}% do público sai de uma vez (YouTube).`, `${fmt(queda.perda * 100, 0)}% of viewers leave right there (YouTube).`);
  // 4. comentários quase zero
  const cr = alvo.views > 150 ? (alvo.coment || 0) / alvo.views : null;
  if (cr != null && cr < 0.005)
    add((0.005 - cr) / 0.005 * 2.2, "Pergunta final mais fácil e polêmica (1 palavra: SIM/NÃO) + comentário fixado em todas as redes.",
      "Make the final question easier and more divisive (one word: YES/NO) + pin the comment on every network.",
      `${fmt(alvo.coment || 0)} comentários em ${fmt(alvo.views)} views (${fmt(cr * 100, 2)}%).`, `${fmt(alvo.coment || 0)} comments on ${fmt(alvo.views)} views (${fmt(cr * 100, 2)}%).`);
  // 5. Instagram sem compartilhamento
  const ig = R(alvo, "instagram");
  if (ig.views > 300 && (ig.compartilhamentos || 0) / ig.views < 0.003)
    add(1.8, "Dar um motivo para mandar: virada que pede \"manda pra quem…\" ou uma regra que a pessoa queira testar com alguém.",
      "Give a reason to send it: a twist that begs \"send this to someone who…\" or a rule people want to test with a friend.",
      `Instagram: ${fmt(ig.compartilhamentos || 0)} compartilhamentos em ${fmt(ig.views)} views.`, `Instagram: ${fmt(ig.compartilhamentos || 0)} shares on ${fmt(ig.views)} views.`);
  // 6. TikTok muito abaixo das outras redes
  const tt = R(alvo, "tiktok").views, outrasR = media(["youtube", "instagram"].map((r) => R(alvo, r).views));
  if (tt != null && outrasR > 200 && tt < outrasR * 0.4)
    add((1 - tt / outrasR) * 2, "TikTok: texto de gancho grande nos 2 primeiros segundos e troca de imagem até 1,5 s; testar postar 1–2 h antes.",
      "TikTok: big hook text in the first 2 seconds and a cut within 1.5 s; try posting 1–2 h earlier.",
      `TikTok ${fmt(tt)} views vs ${fmt(outrasR)} de média no YouTube/Instagram.`, `TikTok ${fmt(tt)} views vs ${fmt(outrasR)} average on YouTube/Instagram.`);
  // 7. formato
  const fab = media(pub.filter((l) => l.v.formato === "fabula").map((l) => l.v24 ?? l.views));
  const cas = media(pub.filter((l) => l.v.formato === "caso_real").map((l) => l.v24 ?? l.views));
  if (fab && cas && fab > cas * 2)
    add(1, "Manter as fábulas \"Nesse mundo…\"; caso real no máximo 1 por semana.", "Keep the \"In this world…\" fables; true crime at most once a week.",
      `Fábulas: ${fmt(fab)} views em média vs ${fmt(cas)} dos casos reais.`, `Fables: ${fmt(fab)} views on average vs ${fmt(cas)} for true crime.`);
  // 8. está indo muito bem
  const vm = media(outros.map((o) => o.v24));
  if (alvo.v24 && vm && alvo.v24 > vm * 2)
    add(3, `Repetir a fórmula do ${alvo.v.num} amanhã (mesmo tipo de regra e de virada) e anunciar uma parte 2.`,
      `Repeat video ${alvo.v.num}'s formula tomorrow (same kind of rule and twist) and announce a part 2.`,
      `${alvo.v.num}: ${fmt(alvo.v24)} views em 24 h vs ${fmt(vm)} de média.`, `${alvo.v.num}: ${fmt(alvo.v24)} views in 24 h vs ${fmt(vm)} average.`);
  // 9. variáveis: o que o melhor grupo tem em comum (pista para testar)
  const { com } = prepararComparacao(linhas);
  let nVar = 0;
  for (const v of porVariavel(com)) {
    if (!v.razao || v.razao < 1.5 || v.igual || v.V.pt === "Formato" || nVar >= 3) continue; // formato já tem a regra 7
    nVar++;
    const g = v.gs[0];
    add(Math.min(2.5, v.razao / 2) * (v.poucos ? 0.6 : 1),
      `Testar de novo ${v.V.pt.toLowerCase()}: ${g.nome} (como no ${g.nums.join(", ")}).`,
      `Try again ${v.V.en.toLowerCase()}: ${g.nome} (as in ${g.nums.join(", ")}).`,
      `Esse grupo teve ${vezes(v.razao)} as views dos outros na mesma idade${v.poucos ? " — ainda com poucos vídeos" : ""}.`,
      `That group had ${vezes(v.razao)} the views of the others at the same age${v.poucos ? " — still few videos" : ""}.`);
  }
  recs.sort((a, b) => b.peso - a.peso);
  return { alertas, recs: recs.slice(0, 3), alvo };
}

function curva(v) {
  const p = D.principal(v.num, "youtube");
  if (!p) return null;
  const pts = D.retencao.filter((r) => r.post_id === p.post_id).sort((a, b) => a.posicao_pct - b.posicao_pct);
  return pts.length > 5 ? { p, pts } : null;
}
function fraseEm(v, seg) {
  const f = v.falas || []; if (!f.length) return null;
  const tot = f[f.length - 1].fim, dur = Number(v.duracao_s) || tot;
  const s = (seg * tot) / dur; // falas em tempo de voz; escala para a duração do vídeo
  return (f.find((x) => s >= x.ini && s < x.fim) || f[f.length - 1]).texto;
}
function quedas(v) {
  const c = curva(v); if (!c) return [];
  const dur = Number(v.duracao_s) || 100, out = [];
  for (let i = 1; i < c.pts.length; i++) {
    const a = c.pts[i - 1], b = c.pts[i];
    if (a.posicao_pct < 0.04) continue; // o começo sempre cai (deslizadas)
    const perda = a.audience_watch_ratio - b.audience_watch_ratio;
    if (perda > 0) out.push({ perda, seg: b.posicao_pct * dur, frase: fraseEm(v, b.posicao_pct * dur) || "" });
  }
  return out.sort((x, y) => y.perda - x.perda).slice(0, 3);
}
function maiorQueda(v) { const q = quedas(v)[0]; return q && q.perda > 0.03 && q.frase ? q : null; }

// ---------- o que funciona: compara os vídeos por variável ----------
const FAIXAS = [[0, 6, "madrugada (0–6 h)", "late night (0–6)"], [6, 12, "manhã (6–12 h)", "morning (6–12)"], [12, 14, "almoço (12–14 h)", "lunch (12–14)"], [14, 18, "tarde (14–18 h)", "afternoon (14–18)"], [18, 24, "noite (18–24 h)", "evening (18–24)"]];
const horaBR = (m) => +new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }).format(m);
const vezes = (r) => (r > 10 ? "10×+" : fmt(r, 1) + "×");
const simNao = (b) => (b == null ? null : b ? (LANG === "pt" ? "sim" : "yes") : LANG === "pt" ? "não" : "no");
const VARS = [
  { pt: "Horário de postagem", en: "Posting time", g: (l) => { if (!l.pub) return null; const h = horaBR(l.pub); const f = FAIXAS.find((x) => h >= x[0] && h < x[1]); return LANG === "pt" ? f[2] : f[3]; } },
  { pt: "Tipo de história", en: "Story type", g: (l) => l.v.tema || null },
  { pt: "Formato", en: "Format", g: (l) => (l.v.formato === "fabula" ? t("fable") : t("real")) },
  { pt: "Estrutura do roteiro", en: "Script structure", g: (l) => l.v.estrutura || null },
  { pt: "Duração", en: "Length", g: (l) => { const d = +l.v.duracao_s; return !d ? null : d < 75 ? "< 75 s" : d < 100 ? "75–99 s" : "100 s +"; } },
  { pt: "Ritmo dos takes", en: "Cut pace", g: (l) => { const r = +l.v.seg_por_cena; return !r ? null : r < 5 ? (LANG === "pt" ? "troca < 5 s" : "cut < 5 s") : r < 6.5 ? "5–6,5 s" : "> 6,5 s"; } },
  { pt: "Nota do gancho", en: "Hook score", g: (l) => { const n = l.v.nota_gancho; return n == null ? null : n >= 90 ? "90+" : n >= 75 ? "75–89" : "< 75"; } },
  { pt: "Flash-forward no início", en: "Flash-forward opening", g: (l) => simNao(l.v.flash_forward) },
  { pt: "Texto de gancho na tela", en: "On-screen hook text", g: (l) => simNao(l.v.texto_gancho) },
  { pt: "Pergunta final SIM/NÃO", en: "Final YES/NO question", g: (l) => simNao(l.v.pergunta_sim_nao) },
];

function prepararComparacao(linhas) {
  const com = linhas.filter((l) => l.pub && l.views != null && l.pub < Date.now());
  const idades = com.map((l) => (Date.now() - l.pub) / HORA);
  const ic = Math.round(Math.min(24, Math.max(3, Math.min(...idades, 24))));
  for (const l of com) l.porRede = Object.fromEntries(REDES.map((r) => [r, viewsEm(r, l.redes[r].p, l.redes[r].pub, ic)]));
  // só as redes que TODOS os vídeos têm (senão quem tem números de 3 redes "ganha" de quem tem de 1)
  let comuns = REDES.filter((r) => com.length && com.every((l) => l.porRede[r] != null));
  if (!comuns.length) comuns = REDES;
  for (const l of com) {
    const vs = comuns.map((r) => l.porRede[r]).filter((x) => x != null);
    l.vComum = vs.length ? vs.reduce((a, b) => a + b, 0) : null;
    const taxa = (k) => { let n = 0, v = 0; for (const r of REDES) { const m = l.redes[r].m; if (m?.[k] != null && m.views) { n += m[k]; v += m.views; } } return v >= 50 ? (n / v) * 1000 : null; };
    l.taxas = { likes: taxa("likes"), coment: taxa("comentarios"), compart: taxa("compartilhamentos"), salvos: taxa("salvos") };
    l.ytRet = l.redes.youtube.m?.pct_assistido ?? null;
    l.igRet = l.redes.instagram.m?.pct_assistido ?? null;
  }
  return { com: com.filter((l) => l.vComum != null), ic, comuns };
}

function porVariavel(com) {
  const out = [];
  for (const V of VARS) {
    const grupos = {};
    for (const l of com) { const g = V.g(l); if (g != null && g !== "") (grupos[g] ||= []).push(l); }
    const gs = Object.entries(grupos).map(([nome, ls]) => ({ nome, n: ls.length, nums: ls.map((l) => l.v.num), views: media(ls.map((l) => l.vComum)), ret: media(ls.map((l) => media([l.ytRet, l.igRet]))), coment: media(ls.map((l) => l.taxas.coment)) }))
      .sort((a, b) => b.views - a.views);
    if (gs.length < 2) continue;
    const resto = media(gs.slice(1).map((g) => g.views));
    const razao = resto ? gs[0].views / resto : null; // melhor grupo vs a média dos outros grupos
    out.push({ nome: LANG === "pt" ? V.pt : V.en, V, gs, razao, poucos: gs.some((g) => g.n < 2), particao: gs.map((g) => g.nums.join(",")).sort().join("|") });
  }
  out.sort((a, b) => (b.razao || 0) - (a.razao || 0));
  // variáveis que separam os vídeos exatamente igual: não dá para saber qual delas fez a diferença
  const visto = {};
  for (const v of out) { if (visto[v.particao]) v.igual = visto[v.particao]; else visto[v.particao] = v.nome; }
  return out;
}

function secaoFunciona(linhas) {
  const { com, ic, comuns } = prepararComparacao(linhas);
  const redesTxt = comuns.map((r) => NOME[r]).join(" + ");
  if (com.length < 2) return `<section><h2>${t("works")}</h2><p class="muted">${t("norecs")}</p></section>`;
  const vars = porVariavel(com);
  // resumo: o melhor vídeo vs os últimos, e o que mudou entre eles
  const melhor = com.reduce((a, b) => (b.vComum > a.vComum ? b : a));
  const ultimos = [...com].sort((a, b) => b.pub - a.pub).filter((l) => l !== melhor).slice(0, 2);
  const mu = media(ultimos.map((l) => l.vComum));
  const pct = mu != null ? Math.round((1 - mu / melhor.vComum) * 100) : null;
  const difs = VARS.map((V) => { const a = V.g(melhor), bs = [...new Set(ultimos.map((l) => V.g(l)))].filter((x) => x != null); return a != null && bs.length && !bs.includes(a) ? `<li><b>${LANG === "pt" ? V.pt : V.en}:</b> ${melhor.v.num} = ${esc(a)} · ${ultimos.map((l) => l.v.num).join("/")} = ${esc(bs.join(", "))}</li>` : ""; }).join("");
  const resumo = LANG === "pt"
    ? `<p><b>${melhor.v.num} · ${esc(melhor.v.titulo)}</b> é o melhor até agora: ${fmt(melhor.vComum)} views nas primeiras ${ic} h (${redesTxt}).${ultimos.length && pct > 0 ? ` Os últimos (${ultimos.map((l) => l.v.num).join(", ")}) estão <b class="down">${pct}% abaixo</b> dele na mesma idade.` : ""}</p>`
    : `<p><b>${melhor.v.num} · ${esc(melhor.v.titulo)}</b> is the best so far: ${fmt(melhor.vComum)} views in the first ${ic} h (${redesTxt}).${ultimos.length && pct > 0 ? ` The latest (${ultimos.map((l) => l.v.num).join(", ")}) are <b class="down">${pct}% lower</b> at the same age.` : ""}</p>`;
  const max = Math.max(...vars.flatMap((v) => v.gs.map((g) => g.views)), 1);
  const blocos = vars.map((v) => `<div class="var"><div class="vh"><b>${esc(v.nome)}</b>${v.razao ? ` <span class="muted">· ${t("best_is")}: ${esc(v.gs[0].nome)} (${vezes(v.razao)})</span>` : ""}${v.poucos ? ` <span class="tag">${t("few")}</span>` : ""}${v.igual ? ` <span class="tag" title="${LANG === "pt" ? "mesmos vídeos nos mesmos grupos: o efeito não dá para separar" : "same videos in the same groups: effects can't be separated"}">= ${esc(v.igual)}</span>` : ""}</div>
    ${v.gs.map((g, i) => `<div class="gr"><span class="gl">${esc(g.nome)} <span class="muted">(${g.nums.join(", ")})</span></span><span class="gb"><i style="width:${Math.max(2, (g.views / max) * 100)}%;background:${i === 0 ? "var(--accent)" : "#4c545e"}"></i></span><span class="gv num">${fmt(g.views)}</span><span class="gv num muted">${g.ret != null ? fmt(g.ret, 0) + "%" : "—"}</span></div>`).join("")}</div>`).join("");
  return `<section><h2>${t("works")}</h2>
    <div class="duo"><div><h3>${t("summary")}</h3>${resumo}${difs ? `<p class="muted" style="margin-bottom:4px">${t("diff_title")}:</p><ul class="difs">${difs}</ul>` : ""}</div>
    <div class="muted" style="font-size:13px">${LANG === "pt" ? `Compara todos os vídeos <b>na mesma idade</b> (${ic} h depois de publicar), para o vídeo novo não perder só por ser novo. Quando falta leitura naquela hora exata, estima pela curva típica de Shorts (até o robô juntar leituras de 15 em 15 min). Barra = views somadas das redes que todos os vídeos têm (${redesTxt}); % = retenção média (YouTube/Instagram). Com poucos vídeos por grupo, trate como pista para testar, não como regra. Preencha tema, estrutura e nota do gancho em 🎬 Variáveis de produção.` : `Compares every video <b>at the same age</b> (${ic} h after publishing), so a new video isn't penalised for being new. Bar = views summed over the networks every video has (${redesTxt}); % = average retention (YouTube/Instagram). With few videos per group, treat it as a hint to test, not a rule.`}</div></div>
    <div class="vars">${blocos}</div></section>`;
}

// pontos fortes e fracos de cada vídeo, comparando com a mediana dos outros
function pontos(l, com) {
  if (!com.includes(l) || com.length < 2) return null;
  const outros = com.filter((o) => o !== l);
  const med = (f) => { const xs = outros.map(f).filter((x) => x != null && !isNaN(x)).sort((a, b) => a - b); return xs.length ? xs[Math.floor(xs.length / 2)] : null; };
  const M = [
    [LANG === "pt" ? "Views " + t("same_age") : "Views " + t("same_age"), (x) => x.vComum],
    ["TikTok", (x) => x.porRede.tiktok], ["YouTube", (x) => x.porRede.youtube], ["Instagram", (x) => x.porRede.instagram],
    [LANG === "pt" ? "Retenção YouTube" : "YouTube retention", (x) => x.ytRet], [LANG === "pt" ? "Retenção Instagram" : "Instagram retention", (x) => x.igRet],
    [LANG === "pt" ? "Curtidas por mil views" : "Likes per 1k views", (x) => x.taxas.likes], [LANG === "pt" ? "Comentários por mil" : "Comments per 1k", (x) => x.taxas.coment],
    [LANG === "pt" ? "Compartilhamentos por mil" : "Shares per 1k", (x) => x.taxas.compart], [LANG === "pt" ? "Salvos por mil" : "Saves per 1k", (x) => x.taxas.salvos],
  ];
  const bom = [], ruim = [];
  for (const [nome, f] of M) {
    const v = f(l), m = med(f);
    if (v == null || m == null || m === 0) continue;
    const r = v / m;
    if (r >= 1.3) bom.push([r, `${nome} ${vezes(r)}`]);
    else if (r <= 0.7) ruim.push([1 / Math.max(r, 0.01), `${nome} ${fmt(r, 1)}×`]);
  }
  const top = (a) => a.sort((x, y) => y[0] - x[0]).slice(0, 3).map((x) => x[1]);
  return { bom: top(bom), ruim: top(ruim) };
}

// ---------- gráficos (SVG simples) ----------
function grafCrescimento(linhas, rede) {
  const W = 640, H = 260, L = 46, B = 26, Tp = 10, R = 10;
  const series = linhas.map((l) => {
    const x = l.redes[rede]; if (!x.p || !x.pub) return null;
    const s = (D.serie[rede + "|" + x.p.post_id] || []).filter((q) => q.views != null)
      .map((q) => [(ms(q.lido_em) - x.pub) / HORA, q.views]).filter(([h]) => h >= 0 && h <= 48);
    return s.length ? { l, pts: [[0, 0], ...s] } : null;
  }).filter(Boolean);
  if (!series.length) return `<p class="muted">${t("nodata")}</p>`;
  const novo = series.reduce((a, b) => (b.l.pub > a.l.pub ? b : a));
  const outros = series.filter((s) => s !== novo);
  // média dos anteriores só enquanto todos eles já tinham essa idade (senão a linha "cai" à toa)
  const mediaPts = [];
  if (outros.length >= 2) for (const h of [0, 1, 2, 3, 4, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48]) {
    const vs = outros.map((s) => viewsEm(rede, s.l.redes[rede].p, s.l.redes[rede].pub, h)).filter((x) => x != null);
    if (vs.length < outros.length) break;
    mediaPts.push([h, media(vs)]);
  }
  const ymax = Math.max(10, ...series.flatMap((s) => s.pts.map((p) => p[1])), ...mediaPts.map((p) => p[1])) * 1.08;
  const X = (h) => L + (h / 48) * (W - L - R), Y = (v) => H - B - (v / ymax) * (H - B - Tp);
  const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("");
  const cinzas = ["#5b6470", "#6f7782", "#838b95", "#4c545e", "#969ea7"];
  let g = "";
  for (let i = 0; i <= 4; i++) { const v = (ymax / 4) * i; g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#1c232c"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`; }
  for (const h of [0, 6, 12, 24, 36, 48]) g += `<text x="${X(h)}" y="${H - 8}" text-anchor="middle">${h}h</text>`;
  const leg = [];
  outros.forEach((s, i) => { const c = cinzas[i % cinzas.length]; g += `<path d="${path(s.pts)}" fill="none" stroke="${c}" stroke-width="1.5"><title>${esc(s.l.v.num + " " + s.l.v.titulo)}</title></path>`; leg.push(`<span><i style="background:${c}"></i>${s.l.v.num}</span>`); });
  if (mediaPts.length) { g += `<path d="${path(mediaPts)}" fill="none" stroke="#f5f1e8" stroke-width="1.5" stroke-dasharray="5 4"/>`; leg.push(`<span><i style="background:#f5f1e8"></i>${t("avg_others")}</span>`); }
  g += `<path d="${path(novo.pts)}" fill="none" stroke="var(--accent)" stroke-width="3"><title>${esc(novo.l.v.num + " " + novo.l.v.titulo)}</title></path>`;
  const u = novo.pts[novo.pts.length - 1];
  g += `<circle cx="${X(u[0])}" cy="${Y(u[1])}" r="4" fill="var(--accent)"/>`;
  leg.unshift(`<span style="color:var(--text)"><i style="background:var(--accent)"></i>${esc(novo.l.v.num + " · " + novo.l.v.titulo)}</span>`);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("growth")}">${g}</svg><div class="legend">${leg.join("")}</div><div class="muted" style="font-size:12px;margin-top:4px">${t("views")} × ${t("hours_after")}</div>`;
}

function grafRetencao(v) {
  const c = v && curva(v);
  if (!c) return `<p class="muted">${t("noret")}</p>`;
  const W = 640, H = 230, L = 40, B = 26, Tp = 10, R = 10, dur = Number(v.duracao_s) || 100;
  const ymax = Math.max(1, ...c.pts.map((p) => p.audience_watch_ratio)) * 1.05;
  const X = (r) => L + r * (W - L - R), Y = (a) => H - B - (a / ymax) * (H - B - Tp);
  let g = "";
  for (const a of [0, 0.25, 0.5, 0.75, 1]) g += `<line x1="${L}" x2="${W - R}" y1="${Y(a)}" y2="${Y(a)}" stroke="#1c232c"/><text x="${L - 6}" y="${Y(a) + 4}" text-anchor="end">${a * 100}%</text>`;
  for (let s = 0; s <= dur; s += 15) g += `<text x="${X(s / dur)}" y="${H - 8}" text-anchor="middle">${s}s</text>`;
  const d = c.pts.map((p, i) => `${i ? "L" : "M"}${X(p.posicao_pct).toFixed(1)},${Y(p.audience_watch_ratio).toFixed(1)}`).join("");
  g += `<path d="${d}L${X(c.pts[c.pts.length - 1].posicao_pct)},${Y(0)}L${X(c.pts[0].posicao_pct)},${Y(0)}Z" fill="rgba(255,90,79,.12)"/><path d="${d}" fill="none" stroke="var(--yt)" stroke-width="2.5"/>`;
  const qs = quedas(v);
  qs.forEach((q, i) => { g += `<line x1="${X(q.seg / dur)}" x2="${X(q.seg / dur)}" y1="${Tp}" y2="${H - B}" stroke="var(--bad)" stroke-dasharray="3 3"/><text x="${X(q.seg / dur) + 4}" y="${Tp + 12 + i * 13}" style="fill:var(--bad)">${i + 1}</text>`; });
  const lista = qs.map((q, i) => `<li><b>${i + 1} · ${fmt(q.seg)} s</b> — ${fmt(q.perda * 100, 0)}% ${t("leaving")}${q.frase ? ` · ${t("phrase")}: “${esc(q.frase)}”` : ""}</li>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("retention")}">${g}</svg><ul class="drops">${lista}</ul>`;
}

// ---------- telas ----------
function telaLogin(msg) {
  $("#app").innerHTML = `<section class="login"><h2 style="justify-content:center">Breu dos Casos</h2><p><b>${t("login_t")}</b></p><p class="muted">${t("login_p")}</p>
    <form id="fl"><input type="email" id="em" required autocomplete="email" placeholder="email@…"><button class="prim" style="width:100%">${t("send")}</button></form><p id="lm" class="muted">${msg || ""}</p>
    <p><button id="lg2">${LANG === "pt" ? "English" : "Português"}</button></p></section>`;
  $("#fl").onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await sb.auth.signInWithOtp({ email: $("#em").value.trim(), options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
    $("#lm").textContent = error ? error.message : t("sent");
  };
  $("#lg2").onclick = () => { LANG = LANG === "pt" ? "en" : "pt"; localStorage.setItem("lang", LANG); telaLogin(); };
}

function cabecalho() {
  const c = D.coleta, fim = c && ms(c.terminada_em), velho = fim && Date.now() - fim > 35 * 60e3;
  const erros = c ? Object.entries(c.status || {}).filter(([, s]) => String(s).startsWith("ERRO")) : [];
  const dot = !c ? "old" : erros.length ? "err" : velho ? "old" : "";
  const prox = fim ? Math.max(0, 15 - Math.floor((Date.now() - fim) / 60e3)) : null;
  const st = c ? Object.entries(c.status || {}).map(([r, s]) => `${NOME[r] || r}: ${s}`).join(" · ") : "";
  return `<header><div class="bar">
    <span class="brand">Breu dos Casos<small>${t("sub")}</small></span>
    ${DEMO ? `<span class="tag f">${t("demo")}</span>` : ""}
    <span class="sp"></span>
    <span class="live" title="${esc(st)}"><span class="dot ${dot}"></span>${c ? `${t("last")}: <b>${dataHora(c.terminada_em)}</b> (${LANG === "pt" ? "há " + idade(Date.now() - fim) : idade(Date.now() - fim) + " ago"})${prox != null && !velho ? ` · ${t("next")}${prox} ${t("min")}` : ""}` : t("never")}</span>
    <button id="lang">${LANG === "pt" ? "EN" : "PT"}</button>
    ${DEMO ? "" : `<button id="sair">${t("logout")}</button>`}
  </div>${erros.length ? `<div class="bar erro" style="padding-top:0;font-size:13px">${erros.map(([r, s]) => `${NOME[r] || r}: ${esc(s)}`).join(" · ")}</div>` : ""}</header>`;
}

function kpis(linhas) {
  return `<section><div class="kpis">${REDES.map((rede) => {
    const cs = D.contas.filter((c) => c.rede === rede).sort((a, b) => ms(a.lido_em) - ms(b.lido_em));
    const u = cs[cs.length - 1];
    const ant = [...cs].reverse().find((c) => ms(c.lido_em) <= Date.now() - 24 * HORA);
    const dif = u && ant ? u.seguidores - ant.seguidores : null;
    const tot = linhas.reduce((s, l) => s + (l.redes[rede].m?.views || 0), 0);
    return `<div class="kpi" style="--c:${COR[rede]}"><div class="lab">${NOME[rede]} · ${t("followers")}</div>
      <div class="big">${fmt(u?.seguidores)}</div>
      <div class="sub">${dif != null ? `<span class="${dif >= 0 ? "up" : "down"}">${dif >= 0 ? "+" : ""}${fmt(dif)}</span> 24 h · ` : ""}${fmt(tot)} ${t("views").toLowerCase()} ${t("total")}</div></div>`;
  }).join("")}</div></section>`;
}

function cardVideo(l, novo, com) {
  const v = l.v, pt_ = pontos(l, com || []);
  const nets = REDES.map((rede) => {
    const x = l.redes[rede], m = x.m;
    if (!m) return `<div class="net vazio" style="--c:${COR[rede]}"><div class="h"><span>${NOME[rede]}</span></div><div class="v">${t("nodata")}</div></div>`;
    const ret = retencao(rede, m);
    return `<div class="net" style="--c:${COR[rede]}"><div class="h"><span>${x.p?.url ? `<a href="${esc(x.p.url)}" target="_blank" rel="noopener" style="color:inherit">${NOME[rede]} ↗</a>` : NOME[rede]}</span>${m.fonte === "manual" ? "<span>✍</span>" : ""}</div>
      <div class="v num">${fmt(m.views)}</div>
      <div class="d">${x.dh ? `<span class="up" title="${t("since")}">+${fmt(x.dh)}/h</span>` : "&nbsp;"}</div>
      <dl><dt>${t("likes")}</dt><dd>${fmt(m.likes)}</dd><dt>${t("coment")}</dt><dd>${fmt(m.comentarios)}</dd>
      <dt>${t("compart")}</dt><dd>${fmt(m.compartilhamentos)}</dd><dt>${t("salvos")}</dt><dd>${fmt(m.salvos)}</dd>
      <dt>${t("ret")}</dt><dd>${ret != null ? fmt(ret, 0) + "%" : m.tempo_medio_s != null ? fmt(m.tempo_medio_s) + " s" : "—"}</dd>
      ${m.inscritos_ganhos != null ? `<dt>${t("insc")}</dt><dd>+${fmt(m.inscritos_ganhos)}</dd>` : ""}</dl></div>`;
  }).join("");
  return `<div class="card ${novo ? "novo" : ""}" data-num="${v.num}">
    <div class="t">${v.num} · ${esc(v.titulo)}</div>
    <div class="meta"><span class="tag ${v.formato === "fabula" ? "f" : ""}">${v.formato === "fabula" ? t("fable") : t("real")}</span>${v.duracao_s ? `${fmt(v.duracao_s)} s · ` : ""}${l.pub ? `${t("published")} ${dataHora(l.pub)} (${idade(Date.now() - l.pub)})` : t("notpub")}</div>
    <div class="nets">${nets}</div>
    ${pt_ && (pt_.bom.length || pt_.ruim.length) ? `<div class="pts">${pt_.bom.length ? `<div><span class="up">✔ ${t("good")}:</span> ${esc(pt_.bom.join(" · "))}</div>` : ""}${pt_.ruim.length ? `<div><span class="down">✘ ${t("bad")}:</span> ${esc(pt_.ruim.join(" · "))}</div>` : ""}</div>` : ""}</div>`;
}

function ranking(linhas) {
  const rede = S.rankRede;
  const val = (l, k) => {
    const x = rede === "todas" ? l : null, m = rede === "todas" ? null : l.redes[rede];
    return { views: x ? x.views : m.m?.views, v24: x ? x.v24 : m.v24, ret: x ? x.ret : m.m?.pct_assistido,
      compart: x ? x.compart : m.m?.compartilhamentos, coment: x ? x.coment : m.m?.comentarios, salvos: x ? x.salvos : m.m?.salvos }[k];
  };
  const cols = [["v24", t("v24")], ["views", t("views")], ["ret", t("ret") + " %"], ["compart", t("compart")], ["coment", t("coment")], ["salvos", t("salvos")]];
  const rows = linhas.filter((l) => l.views != null).sort((a, b) => (val(b, S.rankOrd) ?? -1) - (val(a, S.rankOrd) ?? -1));
  return `<section><h2>${t("ranking")}<span class="sp"></span>
      <select id="rankRede"><option value="todas">${t("all")}</option>${REDES.map((r) => `<option value="${r}" ${S.rankRede === r ? "selected" : ""}>${NOME[r]}</option>`).join("")}</select></h2>
    <div style="overflow-x:auto"><table><thead><tr><th>#</th><th>${t("video")}</th><th>${t("format")}</th>${cols.map(([k, n]) => `<th class="n ${S.rankOrd === k ? "on" : ""}" data-k="${k}">${n}${S.rankOrd === k ? " ↓" : ""}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((l, i) => `<tr><td>${i + 1}</td><td>${l.v.num} · ${esc(l.v.titulo.slice(0, 48))}</td><td>${l.v.formato === "fabula" ? t("fable") : t("real")}</td>${cols.map(([k]) => `<td class="n">${k === "ret" ? (val(l, k) != null ? fmt(val(l, k), 0) + "%" : "—") : fmt(val(l, k))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="muted" style="font-size:12px;margin-top:6px">${t("rank_by")}</div></section>`;
}

function ferramentas() {
  const opV = D.videos.map((v) => `<option value="${v.num}">${v.num} · ${esc(v.titulo.slice(0, 40))}</option>`).join("");
  const soltos = D.posts.filter((p) => !p.video_num);
  const campos = [["views", t("views")], ["likes", t("likes")], ["comentarios", t("coment")], ["compartilhamentos", t("compart")], ["salvos", t("salvos")], ["tempo_medio_s", t("tempo") + " (s)"], ["pct_assistido", t("ret") + " %"]];
  return `<section>
    <details><summary>✍ ${t("manual")}</summary><p class="muted" style="margin:6px 0 0">${t("pt_hint")}</p>
      <form class="form" id="fm"><label>${t("video")}<select name="num" required>${opV}</select></label>
        <label>${t("network")}<select name="rede">${REDES.map((r) => `<option value="${r}">${NOME[r]}</option>`).join("")}</select></label>
        ${campos.map(([k, n]) => `<label>${n}<input name="${k}" type="number" min="0" step="any" inputmode="decimal"></label>`).join("")}
        <button class="prim">${t("save")}</button></form>
      <form class="form" id="fs">${REDES.map((r) => `<label>${NOME[r]} · ${t("followers")}<input name="${r}" type="number" min="0"></label>`).join("")}<button>${t("save")}</button></form></details>
    <details><summary>🔗 ${t("link")} (${soltos.length})</summary>${soltos.length ? soltos.map((p) => `<div class="form"><span style="flex:1;min-width:240px">${NOME[p.rede]} · ${esc((p.titulo || p.post_id).slice(0, 80))}</span>
        <select data-link="${p.rede}|${p.post_id}"><option value="">${t("pick")}</option>${opV}</select></div>`).join("") : `<p class="muted">${t("none_link")}</p>`}</details>
    <details><summary>🎬 ${t("edit")}</summary><form class="form" id="fv">
      <label>${t("video")}<select name="num" id="fvnum">${opV}</select></label>
      <label>${t("format")}<select name="formato"><option value="fabula">${t("fable")}</option><option value="caso_real">${t("real")}</option></select></label>
      <label>${t("hook_score")}<input name="nota_gancho" type="number" min="0" max="100"></label>
      <label>${t("theme")}<input name="tema" style="width:150px"></label>
      <label><span><input type="checkbox" name="flash_forward" style="width:auto"> ${t("ff")}</span></label>
      <label><span><input type="checkbox" name="texto_gancho" style="width:auto"> ${t("hook_txt")}</span></label>
      <label><span><input type="checkbox" name="pergunta_sim_nao" style="width:auto"> ${t("yesno")}</span></label>
      <button class="prim">${t("save")}</button></form></details>
  </section>`;
}

let LINHAS = [];
function render() {
  const rolagem = scrollY, abertos = [...document.querySelectorAll("details")].map((d) => d.open);
  LINHAS = D.videos.map(linhaVideo);
  const pub = LINHAS.filter((l) => (l.pub && l.pub <= Date.now()) || l.views != null).sort((a, b) => (b.pub || 0) - (a.pub || 0) || b.v.num.localeCompare(a.v.num));
  const { alertas, recs } = analisar(LINHAS);
  const COM = prepararComparacao(LINHAS).com;
  const comRet = D.videos.filter((v) => curva(v));
  if (!S.retVideo || !comRet.find((v) => v.num === S.retVideo)) S.retVideo = comRet[comRet.length - 1]?.num || null;
  const novo = pub[0];
  $("#app").innerHTML = cabecalho() + `<main>
    ${kpis(LINHAS)}
    <div class="duo">
      <section><h2>${t("recs")}</h2>${recs.length ? `<ol class="recs">${recs.map((r) => `<li>${esc(r.txt)}<div class="why">${esc(r.why)}</div></li>`).join("")}</ol>` : `<p class="muted">${t("norecs")}</p>`}</section>
      <section><h2>${t("alerts")}</h2>${alertas.length ? alertas.map((a) => `<div class="alert ${a.c}">${esc(a.txt)}</div>`).join("") : `<p class="muted">—</p>`}</section>
    </div>
    ${secaoFunciona(LINHAS)}
    <section><h2>${t("videos")}</h2><div class="vids">${pub.map((l) => cardVideo(l, l === novo, COM)).join("")}</div></section>
    <div class="duo">
      <section><h2>${t("growth")}<span class="sp"></span><select id="growRede">${REDES.map((r) => `<option value="${r}" ${S.growRede === r ? "selected" : ""}>${NOME[r]}</option>`).join("")}</select></h2>${grafCrescimento(pub, S.growRede)}</section>
      <section><h2>${t("retention")}<span class="sp"></span>${comRet.length ? `<select id="retV">${comRet.map((v) => `<option value="${v.num}" ${S.retVideo === v.num ? "selected" : ""}>${v.num}</option>`).join("")}</select>` : ""}</h2>${grafRetencao(D.vid[S.retVideo])}</section>
    </div>
    ${ranking(LINHAS)}
    ${ferramentas()}
  </main>`;
  document.querySelectorAll("details").forEach((d, i) => { if (abertos[i]) d.open = true; });
  scrollTo(0, rolagem);
  ligar();
}

function cabecalhoDeNovo() {
  const h = $("header"); if (!h) return;
  h.outerHTML = cabecalho(); ligarCabecalho();
}
function ligarCabecalho() {
  $("#lang").onclick = () => { LANG = LANG === "pt" ? "en" : "pt"; localStorage.setItem("lang", LANG); document.documentElement.lang = LANG === "pt" ? "pt-BR" : "en"; render(); };
  $("#sair") && ($("#sair").onclick = async () => { await sb.auth.signOut(); location.reload(); });
}
function ligar() {
  ligarCabecalho();
  $("#rankRede").onchange = (e) => { S.rankRede = e.target.value; render(); };
  document.querySelectorAll("th[data-k]").forEach((th) => (th.onclick = () => { S.rankOrd = th.dataset.k; render(); }));
  $("#growRede").onchange = (e) => { S.growRede = e.target.value; render(); };
  $("#retV") && ($("#retV").onchange = (e) => { S.retVideo = e.target.value; render(); });
  const preencherV = () => { const v = D.vid[$("#fvnum").value], f = $("#fv"); f.formato.value = v.formato || "fabula"; f.nota_gancho.value = v.nota_gancho ?? ""; f.tema.value = v.tema ?? ""; for (const k of ["flash_forward", "texto_gancho", "pergunta_sim_nao"]) f[k].checked = !!v[k]; };
  $("#fvnum").onchange = preencherV; preencherV();
  $("#fv").onsubmit = (e) => { e.preventDefault(); const f = e.target;
    gravar(() => sb.from("videos").update({ formato: f.formato.value, nota_gancho: f.nota_gancho.value === "" ? null : +f.nota_gancho.value, tema: f.tema.value || null,
      flash_forward: f.flash_forward.checked, texto_gancho: f.texto_gancho.checked, pergunta_sim_nao: f.pergunta_sim_nao.checked }).eq("num", f.num.value)); };
  document.querySelectorAll("select[data-link]").forEach((s) => (s.onchange = () => { const [rede, id] = s.dataset.link.split("|"); if (s.value) gravar(() => sb.from("posts").update({ video_num: s.value }).eq("rede", rede).eq("post_id", id)); }));
  $("#fm").onsubmit = (e) => { e.preventDefault(); const f = e.target, num = f.num.value, rede = f.rede.value;
    const linha = { rede, fonte: "manual", lido_em: new Date().toISOString() };
    let algum = false;
    for (const k of ["views", "likes", "comentarios", "compartilhamentos", "salvos", "tempo_medio_s", "pct_assistido"]) if (f[k].value !== "") { linha[k] = +f[k].value; algum = true; }
    if (!algum) return;
    gravar(async () => {
      let p = D.principal(num, rede);
      if (!p) { p = { rede, post_id: `manual-${num}`, video_num: num }; const r = await sb.from("posts").upsert(p); if (r.error) return r; }
      linha.post_id = p.post_id;
      return sb.from("leituras").insert(linha);
    }, () => f.reset());
  };
  $("#fs").onsubmit = (e) => { e.preventDefault(); const f = e.target;
    const ls = REDES.filter((r) => f[r].value !== "").map((r) => ({ rede: r, seguidores: +f[r].value, fonte: "manual", lido_em: new Date().toISOString() }));
    if (ls.length) gravar(() => sb.from("contas").insert(ls), () => f.reset()); };
}

async function gravar(fn, depois) {
  if (DEMO) { toast("Demo: nada é salvo"); return; }
  const r = await fn();
  if (r?.error) { toast("Erro: " + r.error.message); return; }
  toast(t("saved_toast")); depois?.(); await atualizar();
}

// ---------- atualização automática ----------
let tAtual = null;
async function atualizar(flash) {
  try {
    D = indexar(await carregar());
    if (document.activeElement?.closest("form")) { cabecalhoDeNovo(); setTimeout(() => atualizar(), 30e3); return; } // não apagar o que ela está digitando
    render();
    if (flash) document.querySelectorAll(".card.novo, .live").forEach((el) => el.classList.add("flash"));
  } catch (e) { console.error(e); toast("Erro ao ler: " + (e.message || e)); }
}
function agendar() { clearTimeout(tAtual); tAtual = setTimeout(() => atualizar(true), 2500); }

async function iniciar() {
  document.documentElement.lang = LANG === "pt" ? "pt-BR" : "en";
  if (DEMO) { await atualizar(); setInterval(cabecalhoDeNovo, 60e3); return; }
  if (!CFG.SUPABASE_URL || !CFG.SUPABASE_KEY) { $("#app").innerHTML = `<p class="erro" style="text-align:center;margin-top:30vh">Falta preencher site/config.js</p>`; return; }
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
  sb = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_KEY);
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { telaLogin(); sb.auth.onAuthStateChange((ev, s) => { if (s) location.reload(); }); return; }
  await atualizar();
  // tempo real: quando o robô grava, o painel recarrega sozinho
  sb.channel("metricas")
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "coletas" }, agendar)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "leituras" }, agendar)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "contas" }, agendar)
    .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, agendar)
    .subscribe();
  setInterval(cabecalhoDeNovo, 60e3);              // atualiza o "há X min"
  setInterval(() => atualizar(), 5 * 60e3);        // reserva, caso o tempo real caia
  document.addEventListener("visibilitychange", () => { if (!document.hidden) atualizar(); });
}
iniciar();
