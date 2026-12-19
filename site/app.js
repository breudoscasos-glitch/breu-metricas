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
    sub: "painel do canal", last: "Última coleta", ago: "há", never: "ainda não houve coleta", next: "próxima em ~",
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
    sub: "channel dashboard", last: "Last update", ago: "", never: "no data collected yet", next: "next in ~",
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
const S = { rankRede: "todas", rankOrd: "v24", growRede: "youtube", retVideo: null, aba: "hoje" };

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
      ideias: j.ideias || [], aprendizados: j.aprendizados || [], config: j.config || [],
      coleta: j.coleta || { terminada_em: new Date(Date.now() - 6 * 60e3).toISOString(), status: { youtube: "ok (demo)", instagram: "ok (demo)", tiktok: "sem token (números à mão no painel)" } } };
  }
  const [videos, posts, leituras, contas, retencao, ideias, aprendizados, config, col] = await Promise.all([
    todas("videos"), todas("posts"), todas("leituras", "lido_em"), todas("contas", "lido_em"), todas("retencao_youtube"),
    todas("ideias"), todas("aprendizados"), todas("config"),
    sb.from("coletas").select("*").order("terminada_em", { ascending: false }).limit(1),
  ]);
  return { videos, posts, leituras, contas, retencao, ideias, aprendizados, config, coleta: col.data?.[0] || null };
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
  d.cfg = Object.fromEntries((d.config || []).map((c) => [c.chave, c.valor || {}]));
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
      if (razao >= 2 && x.m.views >= 200) alertas.push({ c: "hot", num: l.v.num, rede, razao, txt: `${l.v.num} · ${NOME[rede]} ${t("hot").replace("{x}", fmt(razao, 1))}` });
      else if (razao <= 0.5) alertas.push({ c: "cold", num: l.v.num, rede, razao, txt: `${l.v.num} · ${NOME[rede]} ${t("cold").replace("{x}", fmt(razao, 1))}` });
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
  const { com, ic: horas, comuns } = prepararComparacao(linhas);
  const redesTxt = comuns.map((r) => NOME[r]).join(" + ");
  if (com.length < 2) return `<section><h2>${t("works")}</h2><p class="muted">${t("norecs")}</p></section>`;
  const vars = porVariavel(com);
  const nomeVar = (V) => (LANG === "pt" ? V.pt : V.en);

  // 1. o melhor vídeo até agora e o que ele tem de diferente dos últimos
  const melhor = com.reduce((a, b) => (b.vComum > a.vComum ? b : a));
  const ultimos = [...com].sort((a, b) => b.pub - a.pub).filter((l) => l !== melhor).slice(0, 2);
  const mu = media(ultimos.map((l) => l.vComum));
  const pct = mu != null ? Math.round((1 - mu / melhor.vComum) * 100) : null;
  const numsU = ultimos.map((l) => l.v.num).join(L(" e ", " and "));
  const difs = VARS.map((V) => { const a = V.g(melhor), bs = [...new Set(ultimos.map((l) => V.g(l)))].filter((x) => x != null); return a != null && bs.length && !bs.includes(a) ? [nomeVar(V), a, bs.join(", ")] : null; }).filter(Boolean);
  const cardMelhor = `<section class="card melhorCard tom tomVideo">
    <div class="melhorCab"><div><h2>${tomIc("check")}${L("Melhor vídeo até agora", "Best video so far")}</h2>
      <p class="melhorNome"><span class="ultNum">${esc(melhor.v.num)}</span> ${esc(nomeV(melhor.v))}</p>
      <p class="muted">${L(`${fmt(melhor.vComum)} views nas primeiras ${horas} h`, `${fmt(melhor.vComum)} views in the first ${horas} h`)} <span class="small">(${redesTxt})</span></p></div>
      ${ultimos.length && pct > 0 ? `<div class="ultPct"><b class="down">−${pct}%</b><span>${L(`${numsU} na mesma idade`, `${numsU} at the same age`)}</span></div>` : ""}</div>
    ${difs.length ? `<h3 class="mt">${L(`O que o ${melhor.v.num} tem de diferente dos últimos`, `What ${melhor.v.num} does differently from the latest`)}</h3>
      <div class="scroll"><table class="difTab"><thead><tr><th>${L("Característica", "Feature")}</th><th>${esc(melhor.v.num)}</th><th>${esc(numsU)}</th></tr></thead>
      <tbody>${difs.map(([n, a, b]) => `<tr><td>${esc(n)}</td><td class="forte">${esc(a)}</td><td class="muted">${esc(b)}</td></tr>`).join("")}</tbody></table></div>` : ""}
  </section>`;

  // 2. pistas: características que dividem os vídeos do MESMO jeito viram um cartão só
  const grupos = [];
  for (const v of vars) {
    const g = grupos.find((x) => x.particao === v.particao);
    if (g) g.vars.push(v); else grupos.push({ particao: v.particao, vars: [v], gs: v.gs, razao: v.razao });
  }
  grupos.sort((a, b) => (b.razao || 0) - (a.razao || 0));
  const maxV = Math.max(...grupos.flatMap((g) => g.gs.map((x) => x.views)), 1);
  const forca = (g) => { const ns = g.gs.map((x) => x.n); const tot = ns.reduce((a, b) => a + b, 0);
    return Math.min(...ns) >= 3 ? L(`${tot} vídeos, pista razoável`, `${tot} videos, reasonable hint`) : L(`só ${tot} vídeos: trate como pista para testar`, `only ${tot} videos: treat as a hint to test`); };
  const cartao = (g, i) => {
    const v = g.vars[0], top = g.gs[0], resto = g.gs.slice(1);
    const titulo = g.vars.map((x) => nomeVar(x.V)).join(", ");
    // frase principal em português simples
    let frase;
    if (!g.razao || g.razao < 1.15) frase = L("Sem diferença clara entre os grupos.", "No clear difference between the groups.");
    else if (resto.length === 1) frase = L(`<b>${esc(top.nome)}</b> teve <b>${vezes(g.razao)}</b> as views de <b>${esc(resto[0].nome)}</b> na mesma idade.`, `<b>${esc(top.nome)}</b> got <b>${vezes(g.razao)}</b> the views of <b>${esc(resto[0].nome)}</b> at the same age.`);
    else frase = L(`<b>${esc(top.nome)}</b> foi o melhor: <b>${vezes(g.razao)}</b> a média dos outros grupos na mesma idade.`, `<b>${esc(top.nome)}</b> did best: <b>${vezes(g.razao)}</b> the other groups' average at the same age.`);
    const barras = g.gs.map((x, k) => `<div class="pBar${k === 0 && g.razao >= 1.15 ? " top" : ""}">
        <span class="pRot">${esc(x.nome)} <span class="muted">${x.nums.join(", ")}</span></span>
        <span class="pTrilho"><i style="width:${Math.max(2, (x.views / maxV) * 100).toFixed(1)}%"></i></span>
        <span class="pVal"><b class="num">${fmt(x.views)}</b> <span class="muted">${L("views", "views")}</span>${x.ret != null ? `<span class="muted"> · ${fmt(x.ret, 0)}% ${L("assistido", "watched")}</span>` : ""}</span></div>`).join("");
    const juntas = g.vars.length > 1 ? `<p class="pNota">${ic("corrente")} ${L(`Essas ${g.vars.length} características separam os vídeos exatamente do mesmo jeito. Não dá para saber qual delas fez a diferença: para descobrir, mude só uma por vez.`, `These ${g.vars.length} features split the videos exactly the same way, so we can't tell which one made the difference. Change one at a time to find out.`)}</p>` : "";
    return `<article class="pista${i < 2 && g.razao >= 1.5 ? " forte" : ""}"><h3>${esc(titulo)}</h3><p class="pFrase">${frase}</p>${barras}${juntas}<p class="pForca">${forca(g)}</p></article>`;
  };
  const N = grupos.length <= 6 ? grupos.length : 4, principais = grupos.slice(0, N), outras = grupos.slice(N);
  const comoLer = `<details class="comoLer"><summary>${ic("guia")} ${L("Como ler esta comparação", "How to read this comparison")}</summary>
    <p>${LANG === "pt" ? `Cada vídeo é comparado <b>na mesma idade</b>: ${horas} h depois de publicar. Assim o vídeo novo não perde só por ser novo. Quando falta leitura naquela hora exata, a conta estima pela curva típica de Shorts.` : `Every video is compared <b>at the same age</b>: ${horas} h after publishing, so a new video isn't penalised for being new. When a reading at that exact hour is missing, it's estimated from the typical Shorts curve.`}</p>
    <p>${LANG === "pt" ? `Cada cartão separa os vídeos por uma característica (por exemplo, com ou sem flash-forward) e mostra a média de views de cada grupo, somando ${redesTxt}, que são as redes que todos os vídeos têm. O "% assistido" é a retenção média no YouTube e no Instagram.` : `Each card splits the videos by one feature (e.g. with or without flash-forward) and shows each group's average views, summing ${redesTxt}, the networks every video has. "% watched" is the average YouTube and Instagram retention.`}</p>
    <p>${L("Com poucos vídeos por grupo, trate o resultado como pista para testar, não como regra. Tema, estrutura e nota do gancho são preenchidos em Variáveis de produção, logo abaixo.", "With few videos per group, treat results as hints to test, not rules. Theme, structure and hook score are filled in under Production variables, below.")}</p></details>`;
  return `<div class="funciona">
    <div class="g-2">${cardMelhor}
      <section class="card tom tomAnalise"><h2>${tomIc("analise")}${L("O que funciona", "What works")}</h2>
        <p class="muted">${L(`Os vídeos agrupados por característica, do que mais fez diferença para o que menos fez. Comparação feita ${horas} h depois de publicar.`, `Videos grouped by feature, from what made the most difference to the least. Compared ${horas} h after publishing.`)}</p>${comoLer}</section></div>
    <div class="pistas">${principais.map(cartao).join("")}</div>
    ${outras.length ? `<details class="maisPistas"><summary>${L(`Ver mais ${outras.length} comparações`, `See ${outras.length} more comparisons`)}</summary><div class="pistas">${outras.map((g, i) => cartao(g, i + N)).join("")}</div></details>` : ""}
  </div>`;
}

// pontos fortes e fracos de cada vídeo, comparando com a mediana dos outros
function pontos(l, com) {
  if (!com.includes(l) || com.length < 2) return null;
  const outros = com.filter((o) => o !== l);
  const med = (f) => { const xs = outros.map(f).filter((x) => x != null && !isNaN(x)).sort((a, b) => a - b); return xs.length ? xs[Math.floor(xs.length / 2)] : null; };
  const M = [
    [LANG === "pt" ? "Views " + t("same_age") : "Views " + t("same_age"), (x) => x.vComum],
    ...REDES.map((r) => [NOME[r], (x) => x.porRede[r]]),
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
  const Tx = (pt, en) => (LANG === "pt" ? pt : en); // aqui L é a margem esquerda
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
  // faixa normal: a metade do meio dos vídeos anteriores em cada idade (25% a 75%), só com 3 ou mais vídeos
  const faixa = [];
  if (outros.length >= 3) for (const h of [0, 1, 2, 3, 4, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48]) {
    const vs = outros.map((s) => viewsEm(rede, s.l.redes[rede].p, s.l.redes[rede].pub, h)).filter((x) => x != null).sort((a, b) => a - b);
    if (vs.length < outros.length) break;
    const q = (f) => { const i = (vs.length - 1) * f, a = Math.floor(i), b = Math.ceil(i); return vs[a] + (vs[b] - vs[a]) * (i - a); };
    faixa.push([h, q(0.25), q(0.75)]);
  }
  const ymax = Math.max(10, ...series.flatMap((s) => s.pts.map((p) => p[1])), ...mediaPts.map((p) => p[1])) * 1.08;
  const X = (h) => L + (h / 48) * (W - L - R), Y = (v) => H - B - (v / ymax) * (H - B - Tp);
  const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("");
  const cinzas = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)"];
  let g = "";
  for (let i = 0; i <= 4; i++) { const v = (ymax / 4) * i; g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grade)"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`; }
  for (const h of [0, 6, 12, 24, 36, 48]) g += `<text x="${X(h)}" y="${H - 8}" text-anchor="middle">${h}h</text>`;
  const leg = [];
  if (faixa.length > 1) {
    g += `<path d="${path(faixa.map((p) => [p[0], p[2]]))}${faixa.slice().reverse().map((p) => `L${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("")}Z" fill="var(--text)" fill-opacity=".1"/>`;
    leg.push(`<span><i style="background:color-mix(in oklab,var(--text) 25%,transparent);height:10px"></i>${Tx("faixa normal", "typical range")}</span>`);
  }
  outros.forEach((s, i) => { const c = cinzas[i % cinzas.length]; g += `<path d="${path(s.pts)}" fill="none" stroke="${c}" stroke-width="1.5"${faixa.length > 1 ? ' stroke-opacity=".45"' : ""}><title>${esc(s.l.v.num + " " + s.l.v.titulo)}</title></path>`; if (faixa.length <= 1) leg.push(`<span><i style="background:${c}"></i>${s.l.v.num}</span>`); });
  if (mediaPts.length) { g += `<path d="${path(mediaPts)}" fill="none" stroke="var(--text)" stroke-width="1.5" stroke-dasharray="5 4"/>`; leg.push(`<span><i style="background:var(--text)"></i>${t("avg_others")}</span>`); }
  g += `<path d="${path(novo.pts)}" fill="none" stroke="var(--novo, var(--accent))" stroke-width="3"><title>${esc(novo.l.v.num + " " + novo.l.v.titulo)}</title></path>`;
  const u = novo.pts[novo.pts.length - 1];
  g += `<circle cx="${X(u[0])}" cy="${Y(u[1])}" r="4" fill="var(--novo, var(--accent))"/>`;
  leg.unshift(`<span style="color:var(--text)"><i style="background:var(--novo, var(--accent))"></i>${esc(novo.l.v.num + " · " + novo.l.v.titulo)}</span>`);
  // frase: o vídeo novo está acima, dentro ou abaixo da faixa normal na idade que ele tem agora
  let frase = "";
  const ult = faixa.length > 1 && faixa[faixa.length - 1][0] >= u[0] ? faixa.findIndex((p) => p[0] >= u[0]) : -1;
  if (ult >= 0) {
    const a = faixa[Math.max(0, ult - 1)], b = faixa[ult], k = b[0] === a[0] ? 0 : (u[0] - a[0]) / (b[0] - a[0]);
    const lo = a[1] + (b[1] - a[1]) * k, hi = a[2] + (b[2] - a[2]) * k, hs = Math.max(1, Math.round(u[0]));
    const onde = u[1] > hi ? `<b class="up">${Tx("acima do normal", "above typical")}</b>` : u[1] < lo ? `<b class="down">${Tx("abaixo do normal", "below typical")}</b>` : `<b>${Tx("dentro do normal", "within the typical range")}</b>`;
    frase = `<p class="faixaTxt">${Tx(`Com ${hs} h, o ${esc(novo.l.v.num)} está ${onde} no ${NOME[rede]}: ${fmt(u[1])} views, e os vídeos anteriores costumam ter entre ${fmt(lo)} e ${fmt(hi)} nessa idade.`, `At ${hs} h, ${esc(novo.l.v.num)} is ${onde} on ${NOME[rede]}: ${fmt(u[1])} views, while earlier videos usually have ${fmt(lo)} to ${fmt(hi)} at that age.`)}</p>`;
  }
  return `${frase}<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("growth")}">${g}</svg><div class="legend">${leg.join("")}</div><div class="muted" style="font-size:12px;margin-top:4px">${t("views")} × ${t("hours_after")}</div>`;
}

function grafRetencao(v) {
  const c = v && curva(v);
  if (!c) return `<p class="muted">${t("noret")}</p>`;
  const W = 640, H = 230, L = 40, B = 26, Tp = 10, R = 10, dur = Number(v.duracao_s) || 100;
  const ymax = Math.max(1, ...c.pts.map((p) => p.audience_watch_ratio)) * 1.05;
  const X = (r) => L + r * (W - L - R), Y = (a) => H - B - (a / ymax) * (H - B - Tp);
  let g = "";
  for (const a of [0, 0.25, 0.5, 0.75, 1]) g += `<line x1="${L}" x2="${W - R}" y1="${Y(a)}" y2="${Y(a)}" stroke="var(--grade)"/><text x="${L - 6}" y="${Y(a) + 4}" text-anchor="end">${a * 100}%</text>`;
  for (let s = 0; s <= dur; s += 15) g += `<text x="${X(s / dur)}" y="${H - 8}" text-anchor="middle">${s}s</text>`;
  const d = c.pts.map((p, i) => `${i ? "L" : "M"}${X(p.posicao_pct).toFixed(1)},${Y(p.audience_watch_ratio).toFixed(1)}`).join("");
  g += `<path d="${d}L${X(c.pts[c.pts.length - 1].posicao_pct)},${Y(0)}L${X(c.pts[0].posicao_pct)},${Y(0)}Z" fill="var(--yt)" fill-opacity=".14"/><path d="${d}" fill="none" stroke="var(--yt)" stroke-width="2.5"/>`;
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



function cardVideo(l, novo, com) {
  const v = l.v, pt_ = pontos(l, com || []);
  const nets = REDES.map((rede) => {
    const x = l.redes[rede], m = x.m;
    if (!m) return `<div class="net vazio" style="--c:${COR[rede]}"><div class="h">${redeN(rede)}</div><div class="v">${t("nodata")}</div></div>`;
    const ret = retencao(rede, m);
    return `<div class="net" style="--c:${COR[rede]}"><div class="h"><span>${x.p?.url ? `<a href="${esc(x.p.url)}" target="_blank" rel="noopener" style="color:inherit">${redeN(rede)}</a>` : redeN(rede)}</span>${m.fonte === "manual" ? `<span title="${L("anotado à mão", "entered by hand")}">${ic("mao")}</span>` : ""}</div>
      <div class="v num">${fmt(m.views)}</div>
      <div class="d">${x.dh ? `<span class="up" title="${t("since")}">+${fmt(x.dh)}/h</span>` : "&nbsp;"}</div>
      <dl><dt>${t("likes")}</dt><dd>${fmt(m.likes)}</dd><dt>${t("coment")}</dt><dd>${fmt(m.comentarios)}</dd>
      <dt>${t("compart")}</dt><dd>${fmt(m.compartilhamentos)}</dd><dt>${t("salvos")}</dt><dd>${fmt(m.salvos)}</dd>
      <dt>${t("ret")}</dt><dd>${ret != null ? fmt(ret, 0) + "%" : m.tempo_medio_s != null ? fmt(m.tempo_medio_s) + " s" : "—"}</dd>
      ${m.inscritos_ganhos != null ? `<dt>${t("insc")}</dt><dd>+${fmt(m.inscritos_ganhos)}</dd>` : ""}</dl></div>`;
  }).join("");
  return `<div class="vcard ${novo ? "novo" : ""}" data-num="${v.num}">
    <div class="comCapa">${capa(v)}<div><div class="t">${v.num} · ${esc(v.titulo)}</div>
    <div class="meta"><span class="tag ${v.formato === "fabula" ? "f" : ""}">${v.formato === "fabula" ? t("fable") : t("real")}</span>${v.duracao_s ? `${fmt(v.duracao_s)} s · ` : ""}${l.pub ? `${t("published")} ${dataHora(l.pub)} (${idade(Date.now() - l.pub)})` : t("notpub")}</div></div></div>
    <div class="nets">${nets}</div>
    ${!pt_ ? `<div class="pts muted">${ic("relogio")} ${L("Ainda cedo para comparar com os outros vídeos.", "Too early to compare with the other videos.")}</div>`
      : !pt_.bom.length && !pt_.ruim.length ? `<div class="pts muted">${ic("check")} ${L("Na média: nenhum número ficou 30% acima ou abaixo dos outros vídeos na mesma idade.", "On par: no number is 30% above or below the other videos at the same age.")}</div>` : ""}
    ${pt_ && (pt_.bom.length || pt_.ruim.length) ? `<div class="pts">${pt_.bom.length ? `<div><span class="up">${ic("check")} ${t("good")}:</span> ${esc(pt_.bom.join(" · "))}</div>` : ""}${pt_.ruim.length ? `<div><span class="down">${ic("x")} ${t("bad")}:</span> ${esc(pt_.ruim.join(" · "))}</div>` : ""}</div>` : ""}</div>`;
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
  return `<section class="tom tomVideo"><h2>${tomIc("resultados")}${t("ranking")}<span class="sp"></span>
      <select id="rankRede"><option value="todas">${t("all")}</option>${REDES.map((r) => `<option value="${r}" ${S.rankRede === r ? "selected" : ""}>${NOME[r]}</option>`).join("")}</select></h2>
    <div style="overflow-x:auto"><table><thead><tr><th>#</th><th>${t("video")}</th><th>${t("format")}</th>${cols.map(([k, n]) => `<th class="n ${S.rankOrd === k ? "on" : ""}" data-k="${k}">${n}${S.rankOrd === k ? " ↓" : ""}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((l, i) => `<tr><td>${i + 1}</td><td>${l.v.num} · ${esc(l.v.titulo.slice(0, 48))}</td><td>${l.v.formato === "fabula" ? t("fable") : t("real")}</td>${cols.map(([k]) => `<td class="n">${k === "ret" ? (val(l, k) != null ? fmt(val(l, k), 0) + "%" : "—") : fmt(val(l, k))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="muted" style="font-size:12px;margin-top:6px">${t("rank_by")}</div></section>`;
}

// ---------- painel: abas, agenda, aprovação, ideias, guia ----------
const L = (pt, en) => (LANG === "pt" ? pt : en);
const ST = { planejado: ["Planejado", "Planned", "var(--s3)"], roteiro: ["Em produção", "In production", "var(--warn)"], aguardando: ["Esperando você", "Waiting for you", "var(--accent)"],
  ajuste: ["Ajuste pedido", "Change requested", "var(--bad)"], aprovado: ["Aprovado", "Approved", "var(--good)"], agendado: ["Agendado", "Scheduled", "var(--info)"], publicado: ["Publicado", "Published", "var(--muted)"] };
const PIPE = ["planejado", "roteiro", "aguardando", "aprovado", "agendado", "publicado"];
const stNome = (s) => (ST[s] ? ST[s][LANG === "pt" ? 0 : 1] : s || "—");
const chip = (s) => `<span class="st" style="--c:${ST[s]?.[2] || "var(--muted)"}">${esc(stNome(s))}</span>`;
const hojeISO = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const addDia = (s, n) => { const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const fDia = (s, o = { weekday: "short", day: "2-digit", month: "2-digit" }) => { if (!s) return "—"; const [y, m, d] = s.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString(LANG === "pt" ? "pt-BR" : "en-US", { ...o, timeZone: "UTC" }); };
const nomeV = (v) => v.caso || v.titulo || v.num;
const linkHtml = (v) => {
  const l = v.links || {};
  const xs = REDES.map((r) => { const u = l[r]; if (!u) return ""; return /^https:\/\//.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${redeN(r)}</a>` : `<span class="muted" title="${esc(u)}">${redeN(r)} ✓</span>`; }).filter(Boolean);
  return xs.length ? `<span class="acoes" style="gap:4px 14px">${xs.join("")}</span>` : `<span class="muted">—</span>`;
};
const ABAS = [["hoje", "Hoje", "Today"], ["producao", "Produção", "Production"], ["videos", "Vídeos", "Videos"], ["analise", "Análise", "Analysis"], ["guia", "Guia", "Guide"]];
// endereços antigos continuam funcionando (favoritos, links de mensagens)
const ABA_ANTIGA = { agenda: "producao", ideias: "producao", resultados: "videos" };
const DICA = {
  hoje: ["O dia em poucos segundos: o que está acontecendo, o que precisa de você e como as redes estão.", "The day at a glance: what's happening, what needs you and how the networks are doing."],
  producao: ["O próximo vídeo para aprovar, a semana, a fila de vídeos e as ideias. Mude o status aqui; as tarefas do Claude leem esta lista.", "The next video to approve, the week, the video queue and ideas. Change the status here; Claude's tasks read this list."],
  videos: ["Os números de cada vídeo, atualizados sozinhos a cada 15 minutos.", "Each video's numbers, updated every 15 minutes."],
  analise: ["O que deu certo e o que deu errado, comparando os vídeos na mesma idade, e o caminho até a monetização.", "What worked and what didn't, comparing videos at the same age, and the road to monetization."],
  guia: ["O que cada número quer dizer, as metas e o que já aprendemos.", "What each number means, the targets and what we've learned."],
};

function foco() {
  const hj = hojeISO(), V = D.videos;
  return V.find((v) => v.status === "aguardando") || V.find((v) => v.status === "ajuste")
    || V.filter((v) => v.data && v.data >= hj && v.status !== "publicado").sort((a, b) => a.data.localeCompare(b.data))[0] || null;
}
function seguidores(rede) {
  const cs = D.contas.filter((c) => c.rede === rede && c.seguidores != null).sort((a, b) => ms(a.lido_em) - ms(b.lido_em));
  return cs.length ? cs[cs.length - 1].seguidores : null;
}



function semana() {
  const hj = hojeISO(); let s = "", vazios = 0;
  for (let k = 0; k < 7; k++) {
    const d = addDia(hj, k), vs = D.videos.filter((x) => x.data === d);
    if (!vs.length) vazios++;
    s += `<li class="diaC${k === 0 ? " hj" : ""}${vs.length ? "" : " vazio"}"><span class="dSem">${k === 0 ? L("hoje", "today") : esc(fDia(d, { weekday: "short" }).replace(".", ""))}</span><b class="dNum">${esc(fDia(d, { day: "2-digit" }))}</b>
      ${vs.length ? `${vs.map((v) => `<span class="dVid">${esc(nomeV(v))}</span>`).join("")}${chip(vs[0].status)}` : `<span class="dVid muted">${L("sem vídeo", "no video")}</span>`}</li>`;
  }
  const aviso = vazios ? `<span class="sp"></span><span class="st" style="--c:var(--warn)">${vazios === 1 ? L("1 dia sem vídeo", "1 day without a video") : L(`${vazios} dias sem vídeo`, `${vazios} days without a video`)}</span>` : "";
  return `<section class="tom tomAgenda"><h2>${tomIc("agenda")}${L("Esta semana", "This week")}${aviso}</h2><ol class="semana">${s}</ol></section>`;
}

function metas() {
  const C = D.cfg.contas || {};
  const ls = [["tiktok", "Creator Rewards", [[seguidores("tiktok") ?? C.tiktok, 10000, L("seguidores", "followers")], [C.tiktok30, 100000, L("views em 30 dias", "views in 30 days")]]],
    ["youtube", L("Programa de Parcerias", "Partner Program"), [[seguidores("youtube") ?? C.youtube, 1000, L("inscritos", "subscribers")], [C.youtube90, 10000000, L("views de Shorts em 90 dias", "Shorts views in 90 days")]]],
    ["instagram", L("Meta do canal", "Channel goal"), [[seguidores("instagram") ?? C.instagram, 10000, L("seguidores", "followers")]]]];
  return `<section><h2>${L("Rumo à monetização", "Road to monetization")}</h2><div class="kpis">${ls.map(([r, prog, xs]) =>
    `<div class="kpi" style="--c:${COR[r]}"><div class="lab">${iconeRede(r)}<span><b style="color:var(--text);font-weight:600">${NOME[r]}</b> ${esc(prog)}</span></div>${xs.map(([a, b, txt]) =>
      `<div class="meta-l"><b>${fmt(a)}</b> <span class="muted">${L("de", "of")} ${fmt(b)} ${esc(txt)}</span></div><div class="barra"><i style="width:${Math.min(100, ((+a || 0) / b) * 100).toFixed(1)}%"></i></div>`).join("")}</div>`).join("")}</div>
    <p class="muted small">${L("As views de 30 e 90 dias são calculadas pelo robô a cada coleta.", "30- and 90-day views are calculated by the collector on every run.")}</p></section>`;
}


// capa do vídeo: a miniatura pública do YouTube, recortada no formato vertical do Short; sem ela, aparece o número
function capa(v, cls = "") {
  const id = D.principal(v.num, "youtube")?.post_id;
  return `<span class="capa ${cls}" data-n="${esc(v.num)}">${id ? `<img src="https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()">` : ""}</span>`;
}

// colunas do quadro da fila (status parecidos dividem a coluna)
const COLUNAS = [["planejado"], ["roteiro"], ["aguardando", "ajuste"], ["aprovado", "agendado"]];
function abaAgenda() {
  const hj = hojeISO();
  const opts = (s) => Object.keys(ST).map((k) => `<option value="${k}" ${k === s ? "selected" : ""}>${esc(stNome(k))}</option>`).join("");
  const editar = (v) => `<button class="mini" data-ed="${esc(v.num)}">${ic("lapis")} ${L("Editar", "Edit")}</button>`;
  const prox = D.videos.filter((v) => v.status !== "publicado").sort((a, b) => (a.data || "9999").localeCompare(b.data || "9999") || a.num.localeCompare(b.num));
  const pub = D.videos.filter((v) => v.status === "publicado").sort((a, b) => (b.data || "").localeCompare(a.data || "") || b.num.localeCompare(a.num));
  // quadro: uma coluna por etapa, um cartão por vídeo; o status muda pelo seletor do cartão
  const col = (ks) => {
    const vs = prox.filter((v) => ks.includes(v.status) || (ks[0] === "planejado" && !COLUNAS.flat().includes(v.status)));
    const nome = ks.length === 1 ? stNome(ks[0]) : ks[0] === "aguardando" ? L("Esperando você", "Waiting for you") : L("Aprovado e agendado", "Approved and scheduled");
    return `<div class="kCol"><h3><span class="st" style="--c:${ST[ks[0]][2]}">${esc(nome)}</span><span class="kN">${vs.length}</span></h3>
      ${vs.map((v) => `<article class="kCard${v.status === "aguardando" ? " pede" : v.status === "ajuste" ? " ajusteK" : ""}">
        <div class="kTop"><span>${esc(fDia(v.data))}</span><span class="muted">Nº ${esc(v.num)}</span></div>
        <b class="kTit">${esc(nomeV(v))}</b>${v.nota ? `<p class="kNota">${esc(v.nota)}</p>` : ""}
        <div class="kAc"><select data-st="${esc(v.num)}" aria-label="Status">${opts(v.status)}</select>${editar(v)}</div></article>`).join("") || `<p class="kVazio">${L("nenhum vídeo", "no videos")}</p>`}</div>`;
  };
  const linha = (v) => `<tr><td>${esc(fDia(v.data))}</td><td>${esc(v.num)}</td><td><div class="vCel">${capa(v, "pq")}<div><b>${esc(nomeV(v))}</b>${v.nota ? `<div class="muted small">${esc(v.nota)}</div>` : ""}</div></div></td>
    <td><select data-st="${esc(v.num)}" aria-label="Status">${opts(v.status)}</select></td><td class="small">${linkHtml(v)}</td><td>${editar(v)}</td></tr>`;
  const tab = (xs) => xs.length ? `<div class="scroll"><table class="agenda"><thead><tr><th>${L("Data", "Date")}</th><th>Nº</th><th>${L("Vídeo", "Video")}</th><th>Status</th><th>Links</th><th></th></tr></thead><tbody>${xs.map(linha).join("")}</tbody></table></div>` : `<p class="muted">—</p>`;
  return `<section class="tom tomAgenda"><h2>${tomIc("producao")}${L("Fila de vídeos", "Video queue")} <span class="muted small">${L(`${prox.length} a publicar`, `${prox.length} to publish`)}</span><span class="sp"></span><button class="prim" id="novo">${ic("mais")} ${L("Novo vídeo", "New video")}</button></h2>
    <div class="kanban">${COLUNAS.map(col).join("")}</div>
    <p class="muted small">${L("Postagem todo dia às 12h. Hoje é", "Posting every day at 12:00. Today is")} ${esc(fDia(hj, { weekday: "long", day: "2-digit", month: "2-digit" }))}.</p>
    <details class="publi"><summary>${ic("check")} ${L(`Publicados (${pub.length})`, `Published (${pub.length})`)}<span class="muted small">${L("os números de cada um ficam na aba Vídeos", "each one's numbers are in the Videos tab")}</span></summary>${tab(pub)}</details></section>`;
}

function abaResultados(pub, novo, COM, comRet) {
  return `<section class="tom tomVideo"><h2>${tomIc("videos")}${t("videos")}</h2><div class="vids">${pub.map((l) => cardVideo(l, l === novo, COM)).join("") || `<p class="muted">${t("nodata")}</p>`}</div></section>
    <div class="duo">
      <section class="tom tomAnalise"><h2>${tomIc("sobe")}${t("growth")}<span class="sp"></span><select id="growRede">${REDES.map((r) => `<option value="${r}" ${S.growRede === r ? "selected" : ""}>${NOME[r]}</option>`).join("")}</select></h2>${grafCrescimento(pub, S.growRede)}</section>
      <section class="tom tomAnalise"><h2>${tomIc("relogio")}${t("retention")}<span class="sp"></span>${comRet.length ? `<select id="retV">${comRet.map((v) => `<option value="${v.num}" ${S.retVideo === v.num ? "selected" : ""}>${v.num}</option>`).join("")}</select>` : ""}</h2>${grafRetencao(D.vid[S.retVideo])}</section>
    </div>
    ${ranking(LINHAS)}
    ${ferramentas()}`;
}

function abaAnalise(alertas, recs) {
  const opV = D.videos.map((v) => `<option value="${v.num}">${v.num} · ${esc(nomeV(v).slice(0, 40))}</option>`).join("");
  return `<div class="duo">
      <section class="tom tomAnalise"><h2>${tomIc("analise")}${t("recs")}</h2>${recs.length ? `<ol class="recs">${recs.map((r) => `<li>${esc(r.txt)}<div class="why">${esc(r.why)}</div></li>`).join("")}</ol>` : `<p class="muted">${t("norecs")}</p>`}</section>
      <section class="tom tomVideo"><h2>${tomIc("alerta")}${t("alerts")}</h2>${alertas.length ? alertas.map((a) => `<div class="alert ${a.c}">${ic(a.c === "hot" ? "sobe" : a.c === "cold" ? "desce" : "alerta")}<span>${esc(a.txt)}</span></div>`).join("") : `<p class="muted">—</p>`}</section>
    </div>
    ${secaoFunciona(LINHAS)}
    <section><details><summary>${ic("ajustes")} ${t("edit")}</summary><p class="muted small">${L("Preencha o que mudou em cada vídeo: a análise usa isso para achar o que funciona.", "Fill in what changed in each video: the analysis uses it.")}</p><form class="form" id="fv">
      <label>${t("video")}<select name="num" id="fvnum">${opV}</select></label>
      <label>${t("format")}<select name="formato"><option value="fabula">${t("fable")}</option><option value="caso_real">${t("real")}</option></select></label>
      <label>${t("hook_score")}<input name="nota_gancho" type="number" min="0" max="100"></label>
      <label>${t("theme")}<input name="tema" style="width:150px"></label>
      <label><span><input type="checkbox" name="flash_forward" style="width:auto"> ${t("ff")}</span></label>
      <label><span><input type="checkbox" name="texto_gancho" style="width:auto"> ${t("hook_txt")}</span></label>
      <label><span><input type="checkbox" name="pergunta_sim_nao" style="width:auto"> ${t("yesno")}</span></label>
      <button class="prim">${t("save")}</button></form></details></section>`;
}

function abaIdeias() {
  const ls = D.ideias.filter((i) => i.status !== "usada").sort((a, b) => (b.prioridade || 0) - (a.prioridade || 0) || (a.criada || "").localeCompare(b.criada || ""));
  const usadas = D.ideias.filter((i) => i.status === "usada").length;
  return `<section class="tom tomIdeia"><h2>${tomIc("ideias")}${L("Ideias", "Ideas")} <span class="muted small">${L(`${ls.length} na fila`, `${ls.length} queued`)}</span>${usadas ? `<span class="sp"></span><span class="muted small">${usadas} ${L("já usadas", "used")}</span>` : ""}</h2>
    <form class="form ideiaNova" id="fi">
      <label class="w2">${L("Caso", "Story")}<input name="caso" required placeholder="${L("Ex.: O sumiço do voo MH370", "E.g.: MH370")}"></label>
      <label class="w2">${L("Por que pode viralizar", "Why it could go viral")}<input name="porque" placeholder="${L("Ex.: mistério sem solução, muito buscado", "E.g.: unsolved, highly searched")}"></label>
      <button class="prim">${ic("mais")} ${L("Adicionar", "Add")}</button></form>
      ${ls.length ? `<div class="lista">${ls.map((i, k) => `<div class="ideia"><span class="pos">${k + 1}</span>
        <div><b>${esc(i.caso)}</b>${i.status === "escolhida" ? ` <span class="st" style="--c:var(--good)">${L("vai entrar", "chosen")}</span>` : ""}${i.porque ? `<div class="muted small">${esc(i.porque)}</div>` : ""}</div>
        <div class="acoes"><button class="mini" data-up="${esc(i.id)}" aria-label="${L("Subir", "Up")}">${ic("cima")}</button><button class="mini" data-dn="${esc(i.id)}" aria-label="${L("Descer", "Down")}">${ic("baixo")}</button>
        ${i.status === "escolhida" ? "" : `<button class="mini ok" data-use="${esc(i.id)}">${L("Usar", "Use")}</button>`}<button class="mini" data-deli="${esc(i.id)}">${L("Remover", "Remove")}</button></div></div>`).join("")}</div>`
      : `<p class="muted">${L("Fila vazia. O Claude também adiciona ideias aqui.", "Empty. Claude also adds ideas here.")}</p>`}
      <p class="muted small">${L("“Usar” avisa o Claude para encaixar o caso na agenda.", "“Use” tells Claude to fit the story into the schedule.")}</p></section>`;
}

const METAS = [["TikTok", L("Assistiram até o fim", "Watched to the end"), "15%", "25%+"], ["TikTok", L("Compartilhamentos ÷ views", "Shares ÷ views"), "0,5%", "1%+"],
  ["YouTube", L("Vistos (não deslizaram)", "Viewed (didn't swipe)"), "70%", "80%+"], ["YouTube", L("Retenção média", "Avg. retention"), "70%", "90%+"],
  ["Instagram", L("Envios/compart. ÷ views", "Sends/shares ÷ views"), "0,5%", "1%+"], ["Instagram", L("Não pularam (3 s)", "Didn't skip (3 s)"), "60%", "75%+"], [L("Todas", "All"), L("Salvamentos ÷ views", "Saves ÷ views"), "0,3%", "1%+"]];
function abaGuia() {
  const ap = [...D.aprendizados].sort((a, b) => (b.data || "").localeCompare(a.data || ""));
  return `<div class="duo">
    <section><h2>${L("O que o algoritmo mais pesa", "What the algorithm weighs most")}</h2><ol class="recs">
      <li><b>${L("Tempo assistido e retenção.", "Watch time and retention.")}</b><div class="why">${L("Quanto do vídeo as pessoas veem. É o sinal mais forte nas três redes.", "How much of the video people watch. The strongest signal everywhere.")}</div></li>
      <li><b>${L("Ver até o fim e reassistir.", "Finishing and rewatching.")}</b><div class="why">${L("Em vídeo de 60–90 s, terminar é raro: quem termina vale muito.", "Rare in 60–90 s videos, so it counts a lot.")}</div></li>
      <li><b>${L("Compartilhamentos e salvamentos.", "Shares and saves.")}</b><div class="why">${L("Pesam mais que curtidas. No Instagram, o envio por mensagem é o sinal nº 1 (Adam Mosseri).", "Weigh more than likes. On Instagram, DM sends are the #1 signal.")}</div></li>
      <li><b>${L("Comentários.", "Comments.")}</b><div class="why">${L("Por isso a pergunta no fim: abre conversa e prende a pessoa mais tempo.", "That's why the closing question.")}</div></li>
      <li><b>${L("Curtidas.", "Likes.")}</b><div class="why">${L("Contam, mas são o sinal mais fraco.", "They count, but they're the weakest signal.")}</div></li></ol></section>
    <section><h2>${L("Como diagnosticar", "How to diagnose")}</h2><div class="diag">
      <div><span>${L("Muita gente desliza nos 3 primeiros segundos", "Many swipe in the first 3 s")}</span><b class="bad">${L("gancho fraco", "weak hook")}</b></div>
      <div><span>${L("A retenção despenca no meio", "Retention drops in the middle")}</span><b class="med">${L("ritmo lento ou cena parada", "slow pace or static scene")}</b></div>
      <div><span>${L("Retenção boa, quase nada de compartilhamento", "Good retention, few shares")}</span><b class="med">${L("faltou reviravolta", "missing twist")}</b></div>
      <div><span>${L("Muitos comentários discutindo o caso", "Lots of comments arguing")}</span><b class="good">${L("repetir o tema", "repeat the theme")}</b></div>
      <div><span>${L("Views altos, poucos seguidores novos", "High views, few new followers")}</span><b class="med">${L("série e “parte 2”", "series and “part 2”")}</b></div></div></section></div>
    <section><h2>${L("Metas por rede (vídeos de 61–90 s)", "Targets per network (61–90 s videos)")}</h2><div class="scroll"><table><thead><tr><th>${L("Rede", "Network")}</th><th>${L("Métrica", "Metric")}</th><th>Ok</th><th>${L("Forte", "Strong")}</th></tr></thead>
      <tbody>${METAS.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="muted small">${L("Referências de mercado (dez/2026). Nenhuma rede publica metas oficiais: o melhor é comparar com os próprios vídeos — é o que a aba Análise faz.", "Market references (Dec 2026). The best yardstick is your own videos.")}</p></section>
    <section><h2>${L("Aprendizados do canal", "Channel learnings")} (${ap.length})</h2>
      <form class="form" id="fa"><label class="w3">${L("O que aprendemos", "What we learned")}<input name="texto" required placeholder="${L("Ex.: ganchos com data e lugar seguraram mais nos 3 primeiros segundos", "E.g.: hooks with date and place held better")}"></label><button class="prim">${L("Adicionar", "Add")}</button></form>
      <div class="lista mt">${ap.map((a) => `<div class="aprend"><span class="muted small">${esc(fDia(a.data, { day: "2-digit", month: "2-digit" }))}</span><span>${esc(a.texto)}${a.fonte ? ` <span class="muted small">· ${esc(a.fonte)}</span>` : ""}</span><button class="mini" data-dela="${esc(a.id)}" aria-label="${L("Remover", "Remove")}">${ic("x")}</button></div>`).join("") || `<p class="muted">—</p>`}</div></section>
    <p class="muted small">${L("Fontes", "Sources")}: <a href="https://blog.hootsuite.com/tiktok-algorithm/">Hootsuite</a> · <a href="https://support.google.com/youtube/answer/12220281">${L("Ajuda do YouTube", "YouTube Help")}</a> · <a href="https://1of10.com/blog/youtube-shorts-analytics/">1of10</a> · <a href="https://www.bytecap.io/research/youtube-shorts-retention-benchmarks">Bytecap</a> · <a href="https://www.socialmediaexaminer.com/?p=251758">Social Media Examiner</a></p>`;
}

function ferramentas() {
  const opV = D.videos.map((v) => `<option value="${v.num}">${v.num} · ${esc(nomeV(v).slice(0, 40))}</option>`).join("");
  const soltos = D.posts.filter((p) => !p.video_num);
  const C = D.cfg.contas || {};
  const campos = [["views", t("views")], ["likes", t("likes")], ["comentarios", t("coment")], ["compartilhamentos", t("compart")], ["salvos", t("salvos")], ["tempo_medio_s", t("tempo") + " (s)"], ["pct_assistido", t("ret") + " %"]];
  return `<section>
    <details><summary>${ic("mao")} ${t("manual")}</summary><p class="muted" style="margin:6px 0 0">${t("pt_hint")}</p>
      <form class="form" id="fm"><label>${t("video")}<select name="num" required>${opV}</select></label>
        <label>${t("network")}<select name="rede">${REDES.map((r) => `<option value="${r}">${NOME[r]}</option>`).join("")}</select></label>
        ${campos.map(([k, n]) => `<label>${n}<input name="${k}" type="number" min="0" step="any" inputmode="decimal"></label>`).join("")}
        <button class="prim">${t("save")}</button></form>
      <h3 class="mt">${L("Contas", "Accounts")}</h3>
      <form class="form" id="fs">${REDES.map((r) => `<label>${NOME[r]} · ${t("followers")}<input name="${r}" type="number" min="0"></label>`).join("")}
        <label>${L("Views TikTok (30 dias)", "TikTok views (30 days)")}<input name="tiktok30" type="number" min="0" value="${esc(C.tiktok30 ?? "")}"></label>
        <label>${L("Views Shorts (90 dias)", "Shorts views (90 days)")}<input name="youtube90" type="number" min="0" value="${esc(C.youtube90 ?? "")}"></label>
        <button>${t("save")}</button></form></details>
    <details><summary>${ic("corrente")} ${t("link")} (${soltos.length})</summary>${soltos.length ? soltos.map((p) => `<div class="form"><span style="flex:1;min-width:240px;display:flex;gap:8px;align-items:center">${redeN(p.rede)} <span>${esc((p.titulo || p.post_id).slice(0, 80))}</span></span>
        <select data-link="${p.rede}|${p.post_id}"><option value="">${t("pick")}</option>${opV}</select></div>`).join("") : `<p class="muted">${t("none_link")}</p>`}</details>
  </section>`;
}

// ---------- visual: ícones, barra lateral, topo, gráficos ----------
const IC = {
  hoje: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  producao: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 8l2.5-4.5h15L18 8M8.5 3.5L6 8M14 3.5L11.5 8"/>',
  videos: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M10 9v6l5-3z"/>',
  agenda: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  resultados: '<path d="M5 20v-8M11 20V5M17 20v-5M3 20.5h18"/>',
  analise: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  ideias: '<path d="M9 18h6M10 21.5h4"/><path d="M12 2.5a6.5 6.5 0 0 0-3.9 11.7c.7.6 1.2 1.4 1.2 2.3h5.4c0-.9.5-1.7 1.2-2.3A6.5 6.5 0 0 0 12 2.5z"/>',
  guia: '<path d="M2.5 5.5c2.5-1.5 6-1.5 9.5.5 3.5-2 7-2 9.5-.5V19c-2.5-1.5-6-1.5-9.5.5-3.5-2-7-2-9.5-.5z"/><path d="M12 6v13.5"/>',
  sair: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>',
  check: '<path d="M4.5 12.5l5 5 10-11"/>',
  lapis: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  cima: '<path d="M6 15l6-6 6 6"/>', baixo: '<path d="M6 9l6 6 6-6"/>',
  lixo: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  seta: '<path d="M7 17L17 7M8.5 7H17v8.5"/>',
  alerta: '<path d="M12 3.5l9 16H3z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  mao: '<path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z"/>',
  corrente: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  ajustes: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  sobe: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  desce: '<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
};
const ic = (n, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ""}</svg>`;
// selo colorido no título, na cor do assunto do card
const tomIc = (n) => `<span class="tomIc">${ic(n)}</span>`;
// logos das redes: Simple Icons 13.21.0 (simpleicons.org, CC0), em uma cor só, a cor fixa de cada rede
const IC_REDE = {
  tiktok: "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z",
  youtube: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
  instagram: "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077",
};
const iconeRede = (rede) => (IC_REDE[rede] ? `<svg class="icr" viewBox="0 0 24 24" aria-hidden="true" style="color:${COR[rede]}"><path d="${IC_REDE[rede]}"/></svg>` : "");
// ícone + nome: o nome sempre aparece, a cor nunca é a única pista
const redeN = (rede) => `<span class="redeN">${iconeRede(rede)}${NOME[rede] || esc(rede)}</span>`;

function lateral() {
  const esperando = D.videos.filter((v) => v.status === "aguardando").length;
  const badge = { producao: esperando ? `<span class="badge quente" title="${L("esperando você", "waiting for you")}">${esperando}</span>` : "" };
  return `<aside class="side">
    <a class="marca" href="#hoje" aria-label="Breu dos Casos"><span class="olho" aria-hidden="true"></span><span><b>BREU</b><small>dos casos</small></span></a>
    <nav class="abas" aria-label="${L("Seções", "Sections")}">${ABAS.map(([id, pt, en]) =>
      `<a href="#${id}" class="${S.aba === id ? "on" : ""}" ${S.aba === id ? 'aria-current="page"' : ""}>${ic(id)}<span>${L(pt, en)}</span>${badge[id] || ""}</a>`).join("")}</nav>
    <div class="side-pe">
      <div class="aparencia">
        <span class="apTit" id="apTema">${L("Tema", "Theme")}</span>
        <div class="temas" role="radiogroup" aria-labelledby="apTema">${TEMAS.map(([id, pt, en]) => {
          const on = temaAtual() === id;
          return `<button type="button" class="temaBt tema-${id}" role="radio" aria-checked="${on}" data-tema-op="${id}" title="${L(pt, en)}" aria-label="${L(pt, en)}"><i></i></button>`; }).join("")}</div>
        <span class="apTit" id="apIdioma">${L("Idioma", "Language")}</span>
        <div class="idioma" role="group" aria-labelledby="apIdioma">${[["pt", "PT"], ["en", "EN"]].map(([k, n]) =>
          `<button type="button" data-lang="${k}" aria-pressed="${LANG === k}" lang="${k === "pt" ? "pt-BR" : "en"}">${n}</button>`).join("")}</div>
        ${DEMO ? "" : `<button id="sair" class="fantasma sairBt" aria-label="${t("logout")}" title="${t("logout")}">${ic("sair")}</button>`}
      </div>
    </div></aside>`;
}

// temas (todos escuros). A escolha fica salva só neste aparelho.
const TEMAS = [["breu", "Breu", "Pitch"], ["ametista", "Ametista", "Amethyst"], ["lua", "Lua", "Moon"], ["musgo", "Musgo", "Moss"]];
const temaAtual = () => document.documentElement.dataset.tema || "breu";
function trocarTema(id) {
  if (!TEMAS.some(([k]) => k === id)) return;
  if (id === "breu") delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = id;
  try { localStorage.setItem("temaPainel", id); } catch (_) {}
  document.querySelectorAll("[data-tema-op]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.temaOp === id)));
}

const dataLonga = () => { const s = fDia(hojeISO(), { weekday: "long", day: "numeric", month: "long" }); return s.charAt(0).toUpperCase() + s.slice(1); };
function cabecalho() {
  const c = D.coleta, fim = c && ms(c.terminada_em), velho = fim && Date.now() - fim > 35 * 60e3;
  const erros = c ? Object.entries(c.status || {}).filter(([, s]) => String(s).startsWith("ERRO")) : [];
  const dot = !c ? "old" : erros.length ? "err" : velho ? "old" : "";
  const st = c ? Object.entries(c.status || {}).map(([r, s]) => `${NOME[r] || r}: ${s}`).join(" · ") : "";
  const h = +new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }).format(new Date());
  const ola = L(h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite", h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening");
  const nome = ABAS.find(([id]) => id === S.aba);
  return `<header class="topo"><div class="tit"><p class="ola">${ola}</p><h1>${S.aba === "hoje" ? esc(dataLonga()) : esc(L(nome[1], nome[2]))}</h1></div>
    <div class="topo-d">${DEMO ? `<span class="pilula aviso">${t("demo")}</span>` : ""}
      <span class="pilula live" title="${esc(st)}"><span class="dot ${dot}"></span>${c ? `${L("Ao vivo", "Live")} · ${t("last").toLowerCase()} <b>${dataHora(c.terminada_em)}</b>` : t("never")}</span></div>
    ${erros.length ? `<p class="erro-linha">${ic("alerta")} ${erros.map(([r, s]) => `${NOME[r] || r}: ${esc(s)}`).join(" · ")}</p>` : ""}</header>`;
}

// área suave (sparkline) com gradiente da cor da rede
let SEQ = 0;
function area(vals, cor, W = 220, H = 64) {
  const xs = vals.filter((v) => v != null);
  if (xs.length < 2) return `<div class="area-vazia">${L("aparece com 2+ vídeos", "shows with 2+ videos")}</div>`;
  const max = Math.max(...xs, 1), n = xs.length, id = "g" + ++SEQ;
  const P = xs.map((v, i) => [(i / (n - 1)) * W, H - 4 - (v / max) * (H - 10)]);
  let d = `M${P[0][0]},${P[0][1].toFixed(1)}`;
  for (let i = 1; i < n; i++) { const [x0, y0] = P[i - 1], [x1, y1] = P[i], cx = (x0 + x1) / 2; d += ` C${cx},${y0.toFixed(1)} ${cx},${y1.toFixed(1)} ${x1},${y1.toFixed(1)}`; }
  const u = P[n - 1];
  return `<svg class="area" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cor}" stop-opacity=".45"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></linearGradient></defs>
    <path d="${d} L${W},${H} L0,${H}Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${cor}" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linecap="round"/><circle cx="${u[0]}" cy="${u[1]}" r="3.5" fill="${cor}"/></svg>`;
}

function publicados() { return LINHAS.filter((l) => l.pub && l.pub <= Date.now()).sort((a, b) => a.pub - b.pub); }

// views de um post num instante: a última leitura até ali (0 se ainda não tinha sido publicado)
function viewsNoInstante(rede, p, t) {
  const s = D.serie[rede + "|" + p.post_id]; if (!s) return null;
  let v = null;
  for (const q of s) { if (ms(q.lido_em) > t) break; if (q.views != null) v = q.views; }
  if (v != null) return v;
  const pub = ms(p.publicado_em);
  if (pub && pub >= t) return 0;
  const f = s.find((q) => q.views != null); return f ? f.views : null; // leituras começaram depois: usa a primeira como base
}
function ganhoViews(redes, ini, fim, num) {
  let tot = 0, ok = false;
  for (const p of D.posts) {
    if (!redes.includes(p.rede) || (num && p.video_num !== num)) continue;
    const a = viewsNoInstante(p.rede, p, ini), b = viewsNoInstante(p.rede, p, fim);
    if (a == null || b == null) continue;
    ok = true; tot += Math.max(0, b - a);
  }
  return ok ? tot : null;
}
const DIA = 24 * HORA;
// a semana anterior só vale como comparação se já havia leituras 14 dias atrás
function semanaAnteriorValida() { const ts = D.leituras.map((l) => ms(l.lido_em)).filter(Boolean); return ts.length && Math.min(...ts) <= Date.now() - 14 * DIA + 6 * HORA; }
function compSemana(atual, ant) {
  if (atual == null) return "";
  if (!ant) return `<span class="muted">${L("ainda sem semana anterior para comparar", "no previous week to compare yet")}</span>`;
  const p = Math.round((atual / ant - 1) * 100);
  return `<b class="${p >= 0 ? "up" : "down"}">${p >= 0 ? "+" : "−"}${Math.abs(p)}%</b> <span class="muted">${L("que a semana anterior", "vs the previous week")}</span>`;
}
function seguidoresGanhos(rede, desde) {
  const cs = D.contas.filter((c) => c.rede === rede && c.seguidores != null).sort((a, b) => ms(a.lido_em) - ms(b.lido_em));
  if (cs.length < 2) return null;
  const base = [...cs].reverse().find((c) => ms(c.lido_em) <= desde) || cs[0];
  return cs[cs.length - 1].seguidores - base.seguidores;
}
function resumoSemana() {
  const ag = Date.now(), d7 = ag - 7 * DIA, d14 = ag - 14 * DIA, ant = semanaAnteriorValida();
  const v = ganhoViews(REDES, d7, ag), va = ant ? ganhoViews(REDES, d14, d7) : null;
  const pubs = publicados(), n = pubs.filter((l) => l.pub >= d7).length, na = pubs.filter((l) => l.pub >= d14 && l.pub < d7).length;
  const segs = REDES.map((r) => [r, seguidoresGanhos(r, d7)]).filter(([, x]) => x != null);
  const segTot = segs.reduce((s, [, x]) => s + x, 0);
  const dest = pubs.map((l) => [l, ganhoViews(REDES, d7, ag, l.v.num) || 0]).sort((a, b) => b[1] - a[1])[0];
  const desde = D.leituras.length ? Math.min(...D.leituras.map((l) => ms(l.lido_em)).filter(Boolean)) : null;
  const nota = desde && desde > d7 ? `<span class="sp"></span><span class="muted small">${L(`dados desde ${dataHora(desde)}`, `data since ${dataHora(desde)}`)}</span>` : "";
  return `<section class="card semanaRes tom tomAnalise"><h2>${tomIc("sobe")}${L("Últimos 7 dias", "Last 7 days")}${nota}</h2>
    <div class="sRes">
      <div><span class="sLab">${L("Views ganhas", "Views gained")}</span><b class="sNum num">${v != null ? fmt(v) : "—"}</b><span class="sCmp">${compSemana(v, va)}</span></div>
      <div><span class="sLab">${L("Seguidores novos", "New followers")}</span><b class="sNum num">${segs.length ? (segTot >= 0 ? "+" : "") + fmt(segTot) : "—"}</b><span class="sCmp">${segs.map(([r, x]) => `<span class="sRede">${iconeRede(r)}${x >= 0 ? "+" : ""}${fmt(x)}</span>`).join("")}</span></div>
      <div><span class="sLab">${L("Vídeos publicados", "Videos published")}</span><b class="sNum num">${n}</b><span class="sCmp">${ant ? `<span class="muted">${L(`${na} na semana anterior`, `${na} the week before`)}</span>` : `<span class="muted">${L("meta: 7, um por dia", "goal: 7, one a day")}</span>`}</span></div>
      <div><span class="sLab">${L("Destaque da semana", "Top video this week")}</span>${dest && dest[1] ? `<b class="sDest"><span class="ultNum">${esc(dest[0].v.num)}</span> ${esc(nomeV(dest[0].v))}</b><span class="sCmp"><b>+${fmt(dest[1])}</b> <span class="muted">${L("views nesses 7 dias", "views in these 7 days")}</span></span>` : `<b class="sNum">—</b>`}</div>
    </div></section>`;
}

function kpis(linhas) {
  const pubs = publicados().slice(-8);
  return `<div class="g-redes" style="--nRedes:${REDES.length}">${REDES.map((rede) => {
    const cs = D.contas.filter((c) => c.rede === rede && c.seguidores != null).sort((a, b) => ms(a.lido_em) - ms(b.lido_em));
    const u = cs[cs.length - 1], ant = [...cs].reverse().find((c) => ms(c.lido_em) <= Date.now() - 24 * HORA);
    const dif = u && ant ? u.seguidores - ant.seguidores : null;
    const tot = linhas.reduce((s, l) => s + (l.redes[rede].m?.views || 0), 0);
    const serie = pubs.map((l) => l.redes[rede].m?.views ?? null);
    return `<section class="card rede" style="--c:${COR[rede]}"><div class="rede-h">${iconeRede(rede)}<h2>${NOME[rede]}</h2></div>
      <div class="rede-n"><b class="big">${fmt(tot)}</b><span class="muted">${L("views no total", "total views")}</span></div>
      ${(() => { const g = ganhoViews([rede], Date.now() - 7 * DIA, Date.now()), ga = semanaAnteriorValida() ? ganhoViews([rede], Date.now() - 14 * DIA, Date.now() - 7 * DIA) : null;
        return g != null && g !== tot ? `<p class="rede-w"><b>+${fmt(g)}</b> ${L("em 7 dias", "in 7 days")}${ga ? ` · ${compSemana(g, ga)}` : ""}</p>` : ""; })()}
      <p class="rede-s">${u ? `<b>${fmt(u.seguidores)}</b> ${t("followers").toLowerCase()}${dif ? ` <span class="${dif > 0 ? "up" : "down"}">${dif > 0 ? "+" : ""}${fmt(dif)} 24 h</span>` : ""}` : `<span class="muted">${L("seguidores ainda não lidos", "followers not read yet")}</span>`}</p>
      ${area(serie, COR[rede])}<p class="cap">${L("views por vídeo · antigo → novo", "views per video · old → new")}</p></section>`;
  }).join("")}${donut(linhas)}</div>`;
}

function donut(linhas) {
  const tots = REDES.map((r) => [r, linhas.reduce((s, l) => s + (l.redes[r].m?.views || 0), 0)]);
  const soma = tots.reduce((s, [, v]) => s + v, 0);
  const R = 52, C = 2 * Math.PI * R; let off = 0;
  const arcos = soma ? tots.filter(([, v]) => v).map(([r, v]) => { const f = v / soma, len = Math.max(0, f * C - 4);
    const s = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${COR[r]}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${len.toFixed(1)} ${C}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 70 70)"/>`; off += f * C; return s; }).join("") : "";
  return `<section class="card donut"><h2>${L("Views por rede", "Views by network")}</h2>
    <div class="donut-c"><svg viewBox="0 0 140 140" role="img" aria-label="${L("Views por rede", "Views by network")}"><circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--trilho)" stroke-width="16"/>${arcos}
      <text x="70" y="64" text-anchor="middle" class="dl">${L("Total", "Total")}</text><text x="70" y="86" text-anchor="middle" class="dv">${fmt(soma)}</text></svg></div>
    <ul class="leg-d">${tots.map(([r, v]) => `<li>${redeN(r)}<b>${fmt(v)}</b><span class="muted">${soma ? fmt((v / soma) * 100, 0) + "%" : "—"}</span></li>`).join("")}</ul></section>`;
}

function barras() {
  const ls = publicados().slice(-10);
  if (!ls.length) return `<section class="card"><h2>${L("Views por vídeo", "Views per video")}</h2><p class="muted">${t("nodata")}</p></section>`;
  const max = Math.max(1, ...ls.map((l) => l.views || 0)), melhor = ls.reduce((a, b) => ((b.views || 0) > (a.views || 0) ? b : a));
  return `<section class="card tom tomAnalise"><h2>${tomIc("resultados")}${L("Views por vídeo", "Views per video")}<span class="sp"></span><span class="muted small">${L("somando as 3 redes", "all 3 networks")}</span></h2>
    <div class="barras">${ls.map((l) => { const h = Math.max(3, ((l.views || 0) / max) * 100);
      return `<div class="bcol${l === melhor ? " top" : ""}" title="${esc(l.v.num + " · " + nomeV(l.v))}"><span class="bv">${fmt(l.views)}</span><div class="btrilho"><i style="height:${h.toFixed(1)}%"></i></div><span class="bn">${esc(l.v.num)}</span></div>`; }).join("")}</div>
    <p class="cap">${L("O destaque é o vídeo com mais views até agora.", "Highlighted: the most viewed so far.")}</p></section>`;
}

function heroVideo() {
  const f = foco();
  if (!f) return `<section class="card hero tom tomVideo"><h2>${tomIc("videos")}${L("Próximo vídeo", "Next video")}</h2><p class="hero-t">${L("Nada na fila", "Nothing queued")}</p>
    <p class="muted">${L("Adicione um vídeo ou escolha um caso nas ideias, mais abaixo.", "Add a video or pick a story from the ideas below.")}</p></section>`;
  const i = PIPE.indexOf(f.status === "ajuste" ? "aguardando" : f.status);
  const pipe = PIPE.map((p, k) => `<li class="${f.status === "ajuste" && k === i ? "erro" : k < i ? "ok" : k === i ? "now" : ""}"><span>${k < i ? ic("check") : ""}${esc(stNome(p))}</span></li>`).join("");
  let ac;
  if (f.status === "aguardando") ac = `<div class="decide"><button class="prim grande" data-ap="${esc(f.num)}">${ic("check")} ${L("Aprovar e agendar às", "Approve and schedule at")} ${esc(f.hora || "12:00")}</button></div>
    <form id="faj" class="ajuste"><label>${L("Ou peça um ajuste", "Or ask for a change")}<textarea name="txt" rows="2" placeholder="${L("Ex.: a voz correu no começo; troca o gancho", "E.g.: voice too fast at the start")}"></textarea></label>
    <button class="rd" data-aj="${esc(f.num)}">${L("Pedir ajuste", "Ask for change")}</button></form>`;
  else if (f.status === "ajuste") ac = `<div class="nota"><b>${L("Ajuste pedido", "Change requested")}:</b> ${esc(f.nota || "—")}<br><span class="muted">${L("O Claude refaz e te manda de novo.", "Claude redoes it and sends it back.")}</span></div>`;
  else if (f.status === "aprovado") ac = `<p class="muted">${L("Aprovado. A próxima rodada do Claude agenda nas 3 redes.", "Approved. Claude's next run schedules it.")}</p>`;
  else if (f.status === "agendado" || f.status === "publicado") ac = `<p class="lks">${linkHtml(f)}</p>`;
  else ac = `<p class="muted">${L("Ainda em produção. Você recebe o aviso quando der para assistir.", "Still in production.")}</p>`;
  return `<section class="card hero${f.status === "aguardando" ? " pede-voce" : ""} tom tomVideo"><h2>${tomIc("videos")}${L("Próximo vídeo", "Next video")}<span class="sp"></span>${chip(f.status)}</h2>
    <p class="hero-t">${esc(nomeV(f))}</p>
    <p class="hero-m">${ic("relogio")} Nº ${esc(f.num)} · ${esc(fDia(f.data, { weekday: "long", day: "2-digit", month: "2-digit" }))} ${L("às", "at")} ${esc(f.hora || "12:00")}${f.duracao_s ? ` · ${fmt(f.duracao_s)} s` : ""}</p>
    ${f.gancho ? `<blockquote class="gancho">${esc(f.gancho)}</blockquote>` : ""}<ol class="pipe" aria-label="${L("Etapas", "Steps")}">${pipe}</ol><p class="pipeTxt">${L(`Etapa ${i + 1} de ${PIPE.length}: ${esc(stNome(f.status))}`, `Step ${i + 1} of ${PIPE.length}: ${esc(stNome(f.status))}`)}</p>${ac}</section>`;
}

// ---------- aba Hoje: resumo + o que precisa dela + redes e gráficos ----------
const quandoTxt = (f) => { const hj = hojeISO(); return f.data === hj ? L("hoje", "today") : f.data === addDia(hj, 1) ? L("amanhã", "tomorrow") : fDia(f.data, { weekday: "long", day: "2-digit", month: "2-digit" }); };
const redeInline = (rede) => `<span class="redeIn" style="color:${COR[rede]}">${iconeRede(rede)}</span>${NOME[rede]}`;

// frase principal (grande) + frase de apoio (menor). Nada do resumo antigo se perde: o que não cabe na grande vai para a de apoio.
function veredito(alertas) {
  const f = foco(), ult = publicados().slice(-1)[0];
  const quente = alertas.filter((a) => a.c === "hot").sort((a, b) => b.razao - a.razao)[0];
  const frio = alertas.filter((a) => a.c === "cold").sort((a, b) => a.razao - b.razao)[0];
  const al = quente || frio, grande = [], apoio = [];
  if (al) grande.push(L(`O ${esc(al.num)} está ${al.c === "hot" ? "viralizando" : "abaixo"} no ${redeInline(al.rede)}: <b>${fmt(al.razao, 1)}×</b> a média na mesma idade.`,
    `${esc(al.num)} is ${al.c === "hot" ? "going viral" : "under-performing"} on ${redeInline(al.rede)}: <b>${fmt(al.razao, 1)}×</b> the average at the same age.`));
  if (f) grande.push(f.status === "aguardando" ? L(`O <b>${esc(f.num)}</b> está pronto e esperando você.`, `<b>${esc(f.num)}</b> is ready and waiting for you.`)
    : f.status === "ajuste" ? L(`O ajuste do <b>${esc(f.num)}</b> está com o Claude.`, `Claude is working on the <b>${esc(f.num)}</b> change.`)
    : L(`Próximo: <b>${esc(nomeV(f))}</b>, ${quandoTxt(f)} às ${esc(f.hora || "12:00")}.`, `Next: <b>${esc(nomeV(f))}</b>, ${quandoTxt(f)} at ${esc(f.hora || "12:00")}.`));
  if (ult) apoio.push(L(`O último vídeo, ${esc(nomeV(ult.v))}, está com ${fmt(ult.views)} views em ${idade(Date.now() - ult.pub)}.`, `The latest video, ${esc(nomeV(ult.v))}, has ${fmt(ult.views)} views after ${idade(Date.now() - ult.pub)}.`));
  if (al?.c === "hot") apoio.push(L("Responda os comentários já e prepare a parte 2.", "Reply to comments now and plan part 2."));
  if (al?.c === "cold") apoio.push(L("Confira o gancho e o horário.", "Check the hook and posting time."));
  if (!grande.length && apoio.length) grande.push(apoio.shift());
  return { grande: grande.join(" ") || L("Ainda sem dados.", "No data yet."), apoio: apoio.join(" ") };
}

// o que pede uma ação dela; cada item leva para a aba onde a ação é feita
function pendencias(alertas) {
  const P = [], aba = { producao: L("Produção", "Production"), videos: L("Vídeos", "Videos"), analise: L("Análise", "Analysis") };
  const item = (quente, icone, txt, dest) => P.push({ quente, icone, txt, href: "#" + dest, dest: aba[dest] });
  for (const v of D.videos.filter((x) => x.status === "aguardando"))
    item(true, "check", L(`Assistir e aprovar o ${v.num}`, `Watch and approve ${v.num}`) + (v.data ? ` <span class="muted">(${quandoTxt(v)} ${L("às", "at")} ${esc(v.hora || "12:00")})</span>` : ""), "producao");
  for (const v of D.videos.filter((x) => x.status === "ajuste"))
    item(false, "relogio", L(`Ajuste do ${v.num} em andamento com o Claude`, `${v.num} change in progress with Claude`), "producao");
  const porVid = (c) => { const g = {}; for (const a of alertas.filter((x) => x.c === c)) (g[a.num] ||= []).push(a); return Object.entries(g); };
  const redesX = (as) => as.map((a) => `${NOME[a.rede]} ${fmt(a.razao, 1)}×`).join(L(" e ", " and "));
  for (const [num, as] of porVid("hot"))
    item(true, "sobe", L(`Responder os comentários do ${num} e preparar a parte 2 <span class="muted">(${redesX(as)} a média)</span>`, `Reply to ${num}'s comments and plan part 2 <span class="muted">(${redesX(as)} the average)</span>`), "videos");
  for (const [num, as] of porVid("cold"))
    item(false, "desce", L(`Conferir gancho e horário do ${num} <span class="muted">(${redesX(as)} a média)</span>`, `Check ${num}'s hook and posting time <span class="muted">(${redesX(as)} the average)</span>`), "analise");
  if (String(D.coleta?.status?.tiktok || "").includes("sem token")) item(false, "mao", L("Anotar os números do TikTok à mão", "Enter TikTok numbers by hand"), "videos");
  const C = D.cfg.contas || {};
  if (!C.atualizado || Date.now() - ms(C.atualizado) > 7 * 24 * HORA) item(false, "relogio", L("Atualizar as views de 30 e 90 dias (usadas nas metas)", "Update the 30 and 90-day views (used in the goals)"), "videos");
  const soltos = D.posts.filter((p) => !p.video_num).length;
  if (soltos) item(false, "corrente", L(`Ligar ${soltos} post(s) a um vídeo`, `Link ${soltos} post(s) to a video`), "videos");
  return P;
}

// último vídeo: views somadas nas primeiras 48 h contra a média dos anteriores na mesma idade
function cardUltimo() {
  const pubs = publicados(), ult = pubs[pubs.length - 1];
  if (!ult) return `<section class="card"><h2>${L("Último vídeo", "Latest video")}</h2><p class="muted">${t("nodata")}</p></section>`;
  const outros = pubs.slice(0, -1);
  let redes = REDES.filter((r) => ult.redes[r].p && outros.every((o) => o.redes[r].p));
  if (!redes.length) redes = REDES.filter((r) => ult.redes[r].p);
  const tot = (l, h) => { let s = 0; for (const r of redes) { const v = viewsEm(r, l.redes[r].p, l.redes[r].pub, h); if (v == null) return null; s += v; } return s; };
  const ida = (Date.now() - ult.pub) / HORA, lim = Math.min(48, ida);
  const HS = [0, 1, 2, 3, 4, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48];
  const serieU = [...HS.filter((h) => h < lim), lim].map((h) => [h, tot(ult, h)]).filter((p) => p[1] != null);
  const serieM = [];
  if (outros.length >= 2) for (const h of HS) { const vs = outros.map((o) => tot(o, h)); if (vs.some((x) => x == null)) break; serieM.push([h, media(vs)]); }
  const redesTxt = redes.map((r) => NOME[r]).join(" + ");
  let num = "", frase = "";
  if (ida < 1) frase = L("A comparação com a média aparece depois da primeira hora.", "The comparison shows up after the first hour.");
  else {
    const u = tot(ult, lim), vs = outros.map((o) => tot(o, lim)).filter((x) => x != null), m = vs.length >= 2 ? media(vs) : null;
    if (u != null && m) {
      const pct = Math.round((u / m - 1) * 100), em = lim >= 48 ? L("nas primeiras 48 h", "in the first 48 h") : L(`em ${idade(lim * HORA)}`, `after ${idade(lim * HORA)}`);
      num = `<b class="${Math.abs(pct) < 5 ? "" : pct > 0 ? "up" : "down"}">${Math.abs(pct) < 5 ? "≈" : (pct > 0 ? "+" : "−") + Math.abs(pct) + "%"}</b>`;
      frase = Math.abs(pct) < 5 ? L(`${fmt(u)} views ${em}, na média dos vídeos anteriores na mesma idade (${fmt(m)}).`, `${fmt(u)} views ${em}, in line with the previous videos at the same age (${fmt(m)}).`)
        : L(`${fmt(u)} views ${em}: ${Math.abs(pct)}% ${pct > 0 ? "acima" : "abaixo"} da média dos vídeos anteriores na mesma idade, que era ${fmt(m)}.`,
          `${fmt(u)} views ${em}: ${Math.abs(pct)}% ${pct > 0 ? "above" : "below"} the previous videos' average at the same age, which was ${fmt(m)}.`);
    } else frase = L("Ainda não há vídeos anteriores suficientes na mesma idade para comparar.", "Not enough previous videos at the same age to compare yet.");
  }
  let graf = "";
  if (serieU.length >= 2) {
    const W = 640, H = 230, Lm = 46, B = 24, Tp = 14, R = 64, id = "gu" + ++SEQ;
    const ymax = Math.max(10, ...serieU.map((p) => p[1]), ...serieM.map((p) => p[1])) * 1.12;
    const X = (h) => Lm + (h / 48) * (W - Lm - R), Y = (v) => H - B - (v / ymax) * (H - B - Tp);
    const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("");
    let g = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>`;
    for (let i = 0; i <= 3; i++) { const v = (ymax / 3) * i; g += `<line x1="${Lm}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grade)"/><text x="${Lm - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`; }
    for (const h of [0, 12, 24, 36, 48]) g += `<text x="${X(h)}" y="${H - 6}" text-anchor="middle">${h} h</text>`;
    if (serieM.length >= 2) { const um = serieM[serieM.length - 1];
      g += `<path d="${path(serieM)}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4"><title>${t("avg_others")}</title></path><text x="${X(um[0]) + 6}" y="${Y(um[1]) + 4}" class="rot">${L("média", "average")}</text>`; }
    const uu = serieU[serieU.length - 1];
    g += `<path d="${path(serieU)}L${X(uu[0]).toFixed(1)},${Y(0)}L${X(0)},${Y(0)}Z" fill="url(#${id})"/>
      <path d="${path(serieU)}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><title>${esc(ult.v.num + " " + nomeV(ult.v))}</title></path>
      <circle cx="${X(uu[0])}" cy="${Y(uu[1])}" r="5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/><text x="${X(uu[0]) + 9}" y="${Y(uu[1]) - 9}" class="rot forte">${esc(ult.v.num)}</text>`;
    graf = `<svg class="chart ultGraf" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L(`Views do ${ult.v.num} nas primeiras 48 horas comparadas com a média dos vídeos anteriores`, `${ult.v.num} views in the first 48 hours compared with the previous videos' average`))}">${g}</svg>
      <p class="cap">${L(`Views somadas (${redesTxt}) por horas depois de publicar. Tracejado: média dos vídeos anteriores.`, `Summed views (${redesTxt}) by hours after publishing. Dashed: previous videos' average.`)}</p>`;
  }
  return `<section class="card ultCard tom tomVideo"><h2>${tomIc("sobe")}${L("Último vídeo", "Latest video")}<span class="sp"></span><a class="lk-mais" href="#videos">${L("todos os números", "all numbers")} ${ic("seta")}</a></h2>
    <div class="ultCab"><div class="comCapa">${capa(ult.v)}<div><p class="ultNome"><span class="ultNum">${esc(ult.v.num)}</span> ${esc(nomeV(ult.v))}</p><p class="muted small">${L("publicado há", "published")} ${idade(Date.now() - ult.pub)}${LANG === "pt" ? "" : " ago"}</p></div></div>${num ? `<div class="ultPct">${num}<span>${L("vs média", "vs average")}</span></div>` : ""}</div>
    ${graf}<p class="ultFrase">${frase}</p></section>`;
}

function abaHoje(alertas) {
  const P = pendencias(alertas), V = veredito(alertas);
  return `<div class="hojeTopo">
      <section class="card resumoHj tom tomAnalise"><h2>${tomIc("hoje")}${L("Resumo do dia", "Today's briefing")}</h2>
        <p class="veredito">${V.grande}</p>${V.apoio ? `<p class="vApoio">${V.apoio}</p>` : ""}</section>
      <section class="card precisaHj tom tomVideo"><h2>${tomIc("mao")}${L("Precisa de você", "Needs you")}${P.length ? `<span class="contaHj">${P.length}</span>` : ""}</h2>
        ${P.length ? `<ul class="precisa">${P.map((x) => `<li><a class="${x.quente ? "quente" : ""}" href="${x.href}">${ic(x.icone)}<span>${x.txt}</span><small>${esc(x.dest)}</small>${ic("seta", "fim")}</a></li>`).join("")}</ul>`
          : `<p class="ok-tudo">${ic("check")} ${L("Nada pendente. Tudo em dia.", "Nothing pending. All caught up.")}</p>`}</section>
    </div>
    ${kpis(LINHAS)}
    ${resumoSemana()}
    <div class="g-2">${cardUltimo()}${barras()}</div>`;
}

// Produção (provisória até a Fase 3): o que saiu do Hoje e das abas Agenda e Ideias, nada se perde
function abaProducao(recs) {
  return `<div class="g-topo">${heroVideo()}
      <section class="tom tomAnalise"><h2>${tomIc("analise")}${t("recs")}<span class="sp"></span><a href="#analise" class="lk-mais">${L("ver a evidência", "see the evidence")} ${ic("seta")}</a></h2>${recs.length ? `<ol class="recs">${recs.map((r) => `<li>${esc(r.txt)}<div class="why">${esc(r.why)}</div></li>`).join("")}</ol>` : `<p class="muted">${t("norecs")}</p>`}</section></div>
    ${semana()}
    ${abaAgenda()}
    ${abaIdeias()}`;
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
  const corpo = { hoje: () => abaHoje(alertas), producao: () => abaProducao(recs), videos: () => abaResultados(pub, pub[0], COM, comRet), analise: () => abaAnalise(alertas, recs) + metas(), guia: abaGuia }[S.aba]();
  $("#app").innerHTML = `<div class="shell">${lateral()}<div class="principal">${cabecalho()}<main><p class="dica">${esc(DICA[S.aba][LANG === "pt" ? 0 : 1])}</p>${corpo}</main></div></div>`;
  document.querySelectorAll("details").forEach((d, i) => { if (abertos[i]) d.open = true; });
  scrollTo(0, rolagem);
  ligarCabecalho();
  if ($("#fvnum")) preencherV();
}

function cabecalhoDeNovo() {
  const h = $("header"); if (!h) return;
  h.outerHTML = cabecalho(); ligarCabecalho();
}
function ligarCabecalho() {
  $("#sair") && ($("#sair").onclick = async () => { await sb.auth.signOut(); location.reload(); });
}
function preencherV() { const v = D.vid[$("#fvnum").value], f = $("#fv"); if (!v) return; f.formato.value = v.formato || "fabula"; f.nota_gancho.value = v.nota_gancho ?? ""; f.tema.value = v.tema ?? ""; for (const k of ["flash_forward", "texto_gancho", "pergunta_sim_nao"]) f[k].checked = !!v[k]; }

// ---------- diálogo de vídeo (fica fora do #app para não sumir quando os dados atualizam) ----------
let editNum = null;
function abrirVideo(num) {
  editNum = num || null;
  const v = D.vid[num] || {}, f = $("#fd"), prox = String(Math.max(0, ...D.videos.map((x) => +x.num || 0)) + 1).padStart(3, "0");
  $("#dtit").textContent = num ? L("Editar vídeo", "Edit video") : L("Novo vídeo", "New video");
  f.num.value = v.num || prox; f.num.disabled = !!num;
  f.data.value = v.data || ""; f.caso.value = v.caso || v.titulo || ""; f.gancho.value = v.gancho || "";
  f.status.innerHTML = Object.keys(ST).map((k) => `<option value="${k}">${esc(stNome(k))}</option>`).join(""); f.status.value = v.status || "planejado";
  f.duracao.value = v.duracao_s ?? ""; f.nota.value = v.nota || "";
  for (const r of REDES) f["l_" + r].value = v.links?.[r] || "";
  $("#dlg").showModal();
}

// ---------- eventos (delegados: valem para qualquer aba) ----------
function ligar() {
  document.addEventListener("click", (e) => {
    const th = e.target.closest("th[data-k]"); if (th) { S.rankOrd = th.dataset.k; render(); return; }
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.temaOp) { trocarTema(d.temaOp); return; }
    if (d.lang) { if (d.lang !== LANG) { LANG = d.lang; try { localStorage.setItem("lang", LANG); } catch (_) {} document.documentElement.lang = LANG === "pt" ? "pt-BR" : "en"; render(); } return; }
    if (b.id === "novo") abrirVideo(null);
    else if (b.id === "dcan") $("#dlg").close();
    else if (d.ed) abrirVideo(d.ed);
    else if (d.ap) gravar(() => sb.from("videos").update({ status: "aprovado", aprovado_em: new Date().toISOString(), nota: null }).eq("num", d.ap), null, L("Aprovado! O Claude agenda às 12h.", "Approved!"));
    else if (d.aj) { e.preventDefault(); const tx = $("#faj")?.txt.value.trim(); if (!tx) { $("#faj").txt.focus(); toast(L("Escreva o que mudar", "Write what to change")); return; }
      gravar(() => sb.from("videos").update({ status: "ajuste", nota: tx, ajuste_em: new Date().toISOString() }).eq("num", d.aj), null, L("Ajuste enviado", "Change sent")); }
    else if (d.up || d.dn) { const id = d.up || d.dn, ls = D.ideias.filter((i) => i.status !== "usada").sort((a, b) => (b.prioridade || 0) - (a.prioridade || 0) || (a.criada || "").localeCompare(b.criada || ""));
      const k = ls.findIndex((i) => i.id === id), j = d.up ? k - 1 : k + 1; if (j < 0 || j >= ls.length) return;
      const a = ls[k], o = ls[j], pa = o.prioridade || 0, po = a.prioridade || 0;
      gravar(async () => { const r = await sb.from("ideias").update({ prioridade: pa === po ? pa + (d.up ? 1 : -1) : pa }).eq("id", a.id); if (r.error || pa === po) return r; return sb.from("ideias").update({ prioridade: po }).eq("id", o.id); }, null, ""); }
    else if (d.use) gravar(() => sb.from("ideias").update({ status: "escolhida" }).eq("id", d.use), null, L("O Claude vai encaixar esse caso", "Claude will fit this story in"));
    else if (d.deli) { if (confirm(L("Remover esta ideia?", "Remove this idea?"))) gravar(() => sb.from("ideias").delete().eq("id", d.deli), null, L("Ideia removida", "Removed")); }
    else if (d.dela) { if (confirm(L("Remover este aprendizado?", "Remove this learning?"))) gravar(() => sb.from("aprendizados").delete().eq("id", d.dela), null, L("Removido", "Removed")); }
  });
  document.addEventListener("change", (e) => {
    const s = e.target;
    if (s.id === "growRede") { S.growRede = s.value; render(); }
    else if (s.id === "retV") { S.retVideo = s.value; render(); }
    else if (s.id === "rankRede") { S.rankRede = s.value; render(); }
    else if (s.id === "fvnum") preencherV();
    else if (s.dataset.st) gravar(() => sb.from("videos").update({ status: s.value }).eq("num", s.dataset.st), null, L("Status salvo", "Status saved"));
    else if (s.dataset.link) { const [rede, id] = s.dataset.link.split("|"); if (s.value) gravar(() => sb.from("posts").update({ video_num: s.value }).eq("rede", rede).eq("post_id", id)); }
  });
  document.addEventListener("submit", (e) => {
    const f = e.target; e.preventDefault();
    if (f.id === "faj") $("#faj [data-aj]")?.click();
    else if (f.id === "fv") gravar(() => sb.from("videos").update({ formato: f.formato.value, nota_gancho: f.nota_gancho.value === "" ? null : +f.nota_gancho.value, tema: f.tema.value || null,
      flash_forward: f.flash_forward.checked, texto_gancho: f.texto_gancho.checked, pergunta_sim_nao: f.pergunta_sim_nao.checked }).eq("num", f.num.value));
    else if (f.id === "fm") { const num = f.num.value, rede = f.rede.value, linha = { rede, fonte: "manual", lido_em: new Date().toISOString() };
      let algum = false;
      for (const k of ["views", "likes", "comentarios", "compartilhamentos", "salvos", "tempo_medio_s", "pct_assistido"]) if (f[k].value !== "") { linha[k] = +f[k].value; algum = true; }
      if (!algum) return;
      gravar(async () => {
        let p = D.principal(num, rede);
        if (!p) { p = { rede, post_id: `manual-${num}`, video_num: num }; const r = await sb.from("posts").upsert(p); if (r.error) return r; }
        linha.post_id = p.post_id;
        return sb.from("leituras").insert(linha);
      }, () => f.reset()); }
    else if (f.id === "fs") { const agora = new Date().toISOString();
      const ls = REDES.filter((r) => f[r].value !== "").map((r) => ({ rede: r, seguidores: +f[r].value, fonte: "manual", lido_em: agora }));
      const C = { ...(D.cfg.contas || {}) }; let mudou = false;
      for (const k of ["tiktok30", "youtube90"]) if (f[k].value !== "" && +f[k].value !== C[k]) { C[k] = +f[k].value; mudou = true; }
      if (!ls.length && !mudou) return;
      gravar(async () => { if (ls.length) { const r = await sb.from("contas").insert(ls); if (r.error) return r; }
        if (mudou) return sb.from("config").upsert({ chave: "contas", valor: { ...C, atualizado: agora }, atualizado_em: agora }); }); }
    else if (f.id === "fi") gravar(() => sb.from("ideias").insert({ caso: f.caso.value.trim(), porque: f.porque.value.trim() || null, prioridade: 0, status: "fila" }), () => f.reset(), L("Ideia adicionada", "Idea added"));
    else if (f.id === "fa") gravar(() => sb.from("aprendizados").insert({ texto: f.texto.value.trim(), fonte: "Maria Eduarda" }), () => f.reset(), L("Aprendizado salvo", "Saved"));
    else if (f.id === "fd") { const num = f.num.value.trim().padStart(3, "0"), caso = f.caso.value.trim() || L("Sem título", "Untitled");
      const links = Object.fromEntries(REDES.map((r) => [r, f["l_" + r].value.trim()]).filter(([, u]) => u));
      const dados = { caso, data: f.data.value || null, gancho: f.gancho.value.trim() || null, status: f.status.value, duracao_s: f.duracao.value === "" ? null : +f.duracao.value, nota: f.nota.value.trim() || null, links };
      gravar(() => editNum ? sb.from("videos").update(dados).eq("num", editNum) : sb.from("videos").insert({ num, titulo: caso, hora: "12:00", formato: "fabula", ...dados }),
        () => $("#dlg").close(), editNum ? L("Vídeo salvo", "Saved") : L("Vídeo criado", "Created")); }
  });
}

async function gravar(fn, depois, msg) {
  if (DEMO) { toast("Demo: nada é salvo"); depois?.(); return; }
  const r = await fn();
  if (r?.error) { toast("Erro: " + r.error.message); return; }
  if (msg !== "") toast(msg || t("saved_toast")); depois?.(); await atualizar();
}

// ---------- atualização automática ----------
let tAtual = null;
async function atualizar(flash) {
  try {
    D = indexar(await carregar());
    if (document.activeElement?.closest("form") || $("#dlg")?.open) { cabecalhoDeNovo(); setTimeout(() => atualizar(), 30e3); return; } // não apagar o que ela está digitando
    render();
    if (flash) document.querySelectorAll(".card.novo, .live").forEach((el) => el.classList.add("flash"));
  } catch (e) { console.error(e); toast("Erro ao ler: " + (e.message || e)); }
}
function agendar() { clearTimeout(tAtual); tAtual = setTimeout(() => atualizar(true), 2500); }

async function iniciar() {
  document.documentElement.lang = LANG === "pt" ? "pt-BR" : "en";
  const lerAba = () => { let h = location.hash.slice(1); if (ABA_ANTIGA[h]) { h = ABA_ANTIGA[h]; history.replaceState(null, "", "#" + h); } S.aba = ABAS.some(([id]) => id === h) ? h : "hoje"; };
  lerAba(); ligar();
  addEventListener("hashchange", () => { lerAba(); if (D) { render(); scrollTo(0, 0); } });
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
    .on("postgres_changes", { event: "*", schema: "public", table: "videos" }, agendar)
    .on("postgres_changes", { event: "*", schema: "public", table: "ideias" }, agendar)
    .on("postgres_changes", { event: "*", schema: "public", table: "aprendizados" }, agendar)
    .on("postgres_changes", { event: "*", schema: "public", table: "config" }, agendar)
    .subscribe();
  setInterval(cabecalhoDeNovo, 60e3);              // atualiza o "há X min"
  setInterval(() => atualizar(), 5 * 60e3);        // reserva, caso o tempo real caia
  document.addEventListener("visibilitychange", () => { if (!document.hidden) atualizar(); });
}
iniciar();
