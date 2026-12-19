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
    recs: "Mudanças para o próximo vídeo", alerts: "Alertas", videos: "Vídeos", ranking: "Ranking",
    growth: "Crescimento nas primeiras 48 h", retention: "Retenção no YouTube", ret_sub: "onde o público sai",
    manual: "Anotar números à mão", link: "Posts sem vídeo ligado", edit: "Variáveis de produção",
    save: "Salvar", saved: "Salvo", video: "Vídeo", network: "Rede", format: "Formato", fable: "fábula", real: "caso real",
    published: "publicado", notpub: "não publicado", since: "desde a última hora", nodata: "sem dados ainda",
    avg_others: "normal do canal (mediana dos 10 anteriores)", hours_after: "horas depois de publicar", leaving: "saem aqui",
    phrase: "frase", noret: "A curva de retenção do YouTube chega 1–2 dias depois de publicar.",
    norecs: "Ainda há poucos dados para comparar. As recomendações aparecem quando houver 2+ vídeos com números.",
    login_t: "Entrar no painel", login_p: "Digite seu e-mail: chega um link de acesso (sem senha).", send: "Enviar link",
    sent: "Link enviado! Abra o e-mail neste aparelho.", logout: "Sair", status: "Status das redes",
    hook_score: "Nota do gancho", ff: "Flash-forward", hook_txt: "Texto de gancho na tela", yesno: "Pergunta SIM/NÃO",
    theme: "Tipo de história", demo: "MODO DEMONSTRAÇÃO: números de exemplo, nada é salvo", followers_now: "seguidores agora",
    pick: "escolher…", linked: "Ligado", pt_hint: "Use quando uma rede ainda não é lida sozinha pelo robô (por exemplo, o TikTok enquanto a conexão não é liberada).",
    saved_toast: "Números salvos.", rank_by: "ordenar clicando no título da coluna", none_link: "Todos os posts estão ligados a um vídeo.",
    works: "O que funciona", summary: "Resumo", good: "Deu certo", bad: "Deu errado",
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
    recs: "Changes for the next video", alerts: "Alerts", videos: "Videos", ranking: "Ranking",
    growth: "Growth in the first 48 h", retention: "YouTube retention", ret_sub: "where viewers leave",
    manual: "Enter numbers by hand", link: "Posts not linked to a video", edit: "Production variables",
    save: "Save", saved: "Saved", video: "Video", network: "Network", format: "Format", fable: "fable", real: "true crime",
    published: "published", notpub: "not published", since: "in the last hour", nodata: "no data yet",
    avg_others: "channel's normal (median of the previous 10)", hours_after: "hours after publishing", leaving: "leave here",
    phrase: "line", noret: "YouTube's retention curve arrives 1–2 days after publishing.",
    norecs: "Not enough data to compare yet. Recommendations show up once 2+ videos have numbers.",
    login_t: "Sign in", login_p: "Type your e-mail: you'll get a sign-in link (no password).", send: "Send link",
    sent: "Link sent! Open the e-mail on this device.", logout: "Sign out", status: "Network status",
    hook_score: "Hook score", ff: "Flash-forward", hook_txt: "On-screen hook text", yesno: "YES/NO question",
    theme: "Story type", demo: "DEMO MODE: sample numbers, nothing is saved", followers_now: "followers now",
    pick: "choose…", linked: "Linked", pt_hint: "Use when the collector doesn't read a network on its own yet (for example, TikTok until the connection is approved).",
    saved_toast: "Numbers saved.", rank_by: "click a column title to sort", none_link: "Every post is linked to a video.",
    works: "What works", summary: "Summary", good: "Worked", bad: "Didn't work",
    at_age: "views in the first {h} h", same_age: "at the same age", few: "little data", vids: "video(s)",
    best_is: "Best", vs: "vs", diff_title: "What changed from the best to the latest",
    hot: "is going viral: {x}× the average at the same age. Reply to comments now and plan part 2.",
    cold: "is under-performing: {x}× the average at the same age. Check the hook and posting time.",
  },
};
let LANG = (() => { try { return localStorage.getItem("lang") || "pt"; } catch (_) { return "pt"; } })();
const t = (k) => T[LANG][k] ?? k;

// ---------- utilidades ----------
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = (n, d = 0) => (n == null || isNaN(n) ? "—" : Number(n).toLocaleString(LANG === "pt" ? "pt-BR" : "en-US", { maximumFractionDigits: d }));
const ms = (s) => (s ? new Date(s).getTime() : null);
const dataHora = (s) => new Date(s).toLocaleString(LANG === "pt" ? "pt-BR" : "en-US", { timeZone: TZ, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const idade = (ms_) => { const m = Math.max(0, Math.round(ms_ / 60000)); return m < 60 ? `${m} ${t("min")}` : m < 2880 ? `${Math.floor(m / 60)} ${t("h")}${m % 60 ? " " + (m % 60) + " " + t("min") : ""}` : `${Math.floor(m / 1440)} ${t("d")}`; };
const mediana = (a) => { const b = a.filter((x) => x != null && !isNaN(x)).sort((x, y) => x - y); if (!b.length) return null; const m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const media = (a) => { const b = a.filter((x) => x != null && !isNaN(x)); return b.length ? b.reduce((s, x) => s + x, 0) / b.length : null; };
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("on"); setTimeout(() => el.classList.remove("on"), 2500); }

// ---------- dados ----------
let sb = null, D = null;
const S = { rankRede: "todas", rankOrd: "v24", growRede: "youtube", retVideo: null, aba: "hoje", video: null, selVideo: null, periodo: (() => { try { return localStorage.getItem("periodoHoje") || "24h"; } catch (_) { return "24h"; } })(),
  perAna: (() => { try { const v = localStorage.getItem("periodoAnalise"); return ["7d", "30d", "total", "datas"].includes(v) ? v : "7d"; } catch (_) { return "7d"; } })(),
  perIni: (() => { try { return localStorage.getItem("perIni"); } catch (_) { return null; } })(), perFim: (() => { try { return localStorage.getItem("perFim"); } catch (_) { return null; } })() };

// Lê a tabela inteira em páginas de 1000. Com ordem, pede o total antes e baixa até 6 páginas ao mesmo tempo.
// A ordem precisa ser por uma coluna sem repetição (id): com lido_em, linhas da mesma coleta empatam e podem
// aparecer duas vezes ou sumir na virada de página.
async function todas(tabela, ordem) {
  if (ordem) {
    const { count, error } = await sb.from(tabela).select("*", { count: "exact", head: true });
    if (error) throw error;
    const pags = Math.ceil((count || 0) / 1000) + 1, out = new Array(pags);
    for (let i = 0; i < pags; i += 6) {
      const lote = await Promise.all(Array.from({ length: Math.min(6, pags - i) }, (_, k) => sb.from(tabela).select("*").order(ordem, { ascending: true }).range((i + k) * 1000, (i + k) * 1000 + 999)));
      lote.forEach((r, k) => { if (r.error) throw r.error; out[i + k] = r.data; });
    }
    return out.flat();
  }
  const out = []; let de = 0;
  for (;;) {
    const { data, error } = await sb.from(tabela).select("*").range(de, de + 999);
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
  // As leituras e as contas só crescem: depois da primeira carga, busca só as linhas novas (id maior que o último visto).
  // A carga completa se repete a cada 30 min, ou quando um post anotado à mão some (o robô juntou as leituras dele
  // ao post de verdade, mudando linhas antigas).
  const inc = CARGA && Date.now() - CARGA.quando < 30 * 60e3;
  const [videos, posts, leituras, contas, retencao, ideias, aprendizados, config, col] = await Promise.all([
    todas("videos"), todas("posts"), inc ? depoisDe("leituras", CARGA.maxL) : todas("leituras", "id"), inc ? depoisDe("contas", CARGA.maxC) : todas("contas", "id"),
    todas("retencao_youtube"), todas("ideias"), todas("aprendizados"), todas("config"),
    sb.from("coletas").select("*").order("terminada_em", { ascending: false }).limit(1),
  ]);
  const chaves = new Set(posts.map((p) => p.rede + "|" + p.post_id));
  if (inc && CARGA.manuais.some((k) => !chaves.has(k))) { CARGA = null; return carregar(); }
  const L2 = inc ? CARGA.leituras.concat(leituras) : leituras, C2 = inc ? CARGA.contas.concat(contas) : contas;
  let maxL = 0, maxC = 0;
  for (const l of L2) if (l.id > maxL) maxL = l.id;
  for (const c of C2) if (c.id > maxC) maxC = c.id;
  CARGA = { leituras: L2, contas: C2, maxL, maxC, quando: inc ? CARGA.quando : Date.now(), manuais: posts.filter((p) => String(p.post_id).startsWith("manual-")).map((p) => p.rede + "|" + p.post_id) };
  return { videos, posts, leituras: L2, contas: C2, retencao, ideias, aprendizados, config, coleta: col.data?.[0] || null };
}
let CARGA = null;
async function depoisDe(tabela, id) {
  const out = [];
  for (;;) {
    const { data, error } = await sb.from(tabela).select("*").gt("id", id).order("id", { ascending: true }).limit(1000);
    if (error) throw error;
    out.push(...data);
    if (data.length < 1000) return out;
    id = data[data.length - 1].id;
  }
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
  // primeira leitura: laço simples (Math.min(...lista) estoura a pilha com ~100 mil leituras, ou menos no iPhone)
  d.desde = null;
  for (const l of d.leituras) { const t = ms(l.lido_em); if (t && (d.desde == null || t < d.desde)) d.desde = t; }
  // cada série guarda os instantes e as views em arrays, para a busca binária (com meses de dados, varrer a série toda a cada conta deixa o painel lento)
  for (const k in d.serie) {
    const sr = d.serie[k]; sr.T = []; sr.V = []; sr.manual = true;
    for (const l of sr) { if (l.fonte !== "manual") sr.manual = false; if (l.views != null) { sr.T.push(ms(l.lido_em)); sr.V.push(+l.views); } }
  }
  // até quando cada rede foi lida pelo robô. O robô só grava quando algum número muda, então "sem leitura nova" num post
  // quer dizer "não mudou", e não "sem dados": a série vale, parada, até a última coleta que deu certo naquela rede.
  d.ultApi = {};
  for (const l of d.leituras) if (l.fonte !== "manual") { const t = ms(l.lido_em); if (t && !(d.ultApi[l.rede] >= t)) d.ultApi[l.rede] = t; }
  d.coletaOk = {};
  const fimCol = ms(d.coleta?.terminada_em);
  for (const r of REDES) d.coletaOk[r] = fimCol && String(d.coleta?.status?.[r] || "").startsWith("ok") ? fimCol : null;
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
const serieDe = (rede, post) => (post && D.serie[rede + "|" + post.post_id]) || null;
// publicação do post; o post anotado à mão não tem data própria e usa a do vídeo
const pubPost = (p) => ms(p?.publicado_em) || ms(D.vid[p?.video_num]?.publicado_em) || null;
// até quando a série de um post vale: a última coleta boa da rede (post lido pelo robô) ou a última anotação (post à mão)
function fimSerie(rede, post) {
  const s = serieDe(rede, post); if (!s?.T.length) return null;
  const ult = s.T[s.T.length - 1];
  return s.manual ? ult : Math.max(ult, D.coletaOk[rede] || D.ultApi[rede] || ult);
}
// a rede está sem números automáticos (sem conexão, erro ou robô parado): desde quando
function redeParada(rede) {
  if (D.coletaOk[rede] && Date.now() - D.coletaOk[rede] < 3 * HORA) return null;
  if (D.ultApi[rede] && Date.now() - D.ultApi[rede] < 2 * HORA) return null; // uma coleta que falhou de passagem não conta
  return { desde: D.ultApi[rede] || null };
}
// primeiro índice com T[i] > t
function busca(T, t) { let a = 0, b = T.length; while (a < b) { const m = (a + b) >> 1; if (T[m] <= t) a = m + 1; else b = m; } return a; }
// views de um post num instante. O robô só grava quando um número muda: em intervalos curtos (até 3 h) entre duas
// leituras o valor estava parado e subiu no fim (degrau). Num buraco longo (robô parado) ou entre anotações à mão,
// as views do intervalo se espalham pela curva típica de Short, em vez de caírem todas na leitura seguinte. Antes da primeira leitura: parte de 0 na publicação,
// se o post saiu depois que a coleta começou; senão usa a primeira leitura como base (não dá para saber o antes).
function viewsAt(rede, post, t) {
  const s = serieDe(rede, post); if (!s?.T.length) return null;
  const T = s.T, V = s.V, n = T.length;
  if (t >= T[n - 1]) return V[n - 1];
  if (t < T[0]) {
    const pub = pubPost(post);
    if (pub && t <= pub) return 0;
    if (pub && D.desde && pub >= D.desde - HORA) return (V[0] * (t - pub)) / (T[0] - pub);
    return V[0];
  }
  const i = busca(T, t) - 1;
  if (!s.manual && T[i + 1] - T[i] <= 3 * HORA) return V[i];
  const pub = pubPost(post);
  if (pub) {
    const F = (x) => 1 - Math.exp(-Math.max(0, x - pub) / (12 * HORA)), f0 = F(T[i]), f1 = F(T[i + 1]);
    if (f1 - f0 > 1e-6) return V[i] + ((V[i + 1] - V[i]) * (F(t) - f0)) / (f1 - f0);
  }
  return V[i] + ((V[i + 1] - V[i]) * (t - T[i])) / (T[i + 1] - T[i]);
}
const MEMO = new Map(); // viewsEm de cada post e idade, refeito a cada render
function viewsEm(rede, post, pub, h) {
  const s = serieDe(rede, post);
  if (!pub || !s?.T.length) return null;
  const chave = rede + "|" + post.post_id + "|" + pub + "|" + h;
  if (MEMO.has(chave)) return MEMO.get(chave);
  const alvo = pub + h * HORA, fim = fimSerie(rede, post), T = s.T, V = s.V, n = T.length;
  let r;
  if (fim < alvo - 0.25 * h * HORA) r = null; // ainda não chegou nessa idade
  else if (alvo >= T[n - 1]) r = V[n - 1];
  else {
    // Interpola numa escala de tempo "curva típica de Short" (cresce rápido nas primeiras ~12 h e depois desacelera).
    // Com leituras de 15 em 15 min isso é praticamente linear; com poucas leituras à mão evita subestimar as primeiras horas.
    const F = (x) => 1 - Math.exp(-Math.max(0, x - pub) / (12 * HORA));
    const i = busca(T, alvo);
    const [x0, y0] = i === 0 ? [pub, 0] : [T[i - 1], V[i - 1]], [x1, y1] = [T[i], V[i]];
    const f0 = F(x0), f1 = F(x1);
    r = f1 === f0 ? y1 : y0 + ((y1 - y0) * (F(alvo) - f0)) / (f1 - f0);
  }
  MEMO.set(chave, r);
  return r;
}
// views na última hora; nada se a rede estiver parada há mais de 2 h (senão um salto velho aparece como ritmo atual)
function variacaoHora(rede, post) {
  const fim = fimSerie(rede, post);
  if (!fim || Date.now() - fim > 2 * HORA) return null;
  const a = viewsAt(rede, post, fim - HORA), b = viewsAt(rede, post, fim);
  return a == null || b == null ? null : Math.round(b - a);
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
// "O normal do canal": a mediana dos 10 vídeos publicados logo antes, na mesma rede e na mesma idade.
// Mediana porque um viral não puxa a régua para cima; só os 10 anteriores porque o canal muda (cresce) com o tempo.
let PUBDESC = []; // publicados, do mais novo ao mais antigo (refeito a cada render)
const N_REF = 10;
function anteriores(l) { return PUBDESC.filter((o) => o.pub < l.pub); }
function refRede(l, rede, h) {
  const vs = [];
  for (const o of anteriores(l)) { const x = o.redes[rede], v = viewsEm(rede, x.p, x.pub, h); if (v != null) { vs.push(v); if (vs.length >= N_REF) break; } }
  return vs.length >= 3 ? { med: mediana(vs), n: vs.length } : null;
}
// views de um vídeo numa rede contra o normal do canal na mesma idade (a idade até onde há números dessa rede)
function razaoMesmaIdade(l, rede, _pub, h = idadeDados(l, [rede])) {
  const x = l.redes[rede]; if (!x.p || x.m?.views == null || h < 1) return null;
  const v = viewsEm(rede, x.p, x.pub, h) ?? x.m.views, ref = refRede(l, rede, h);
  if (!ref || ref.med < 20) return null;
  return { razao: v / ref.med, views: v, media: ref.med, n: ref.n, h };
}
function analisar(linhas) {
  const pub = linhas.filter((l) => l.views != null && l.pub && l.pub < Date.now());
  const alertas = [], recs = [];
  // alertas: vídeos com menos de 48 h comparados com a média dos outros na mesma idade
  for (const l of pub) {
    const real = (Date.now() - l.pub) / HORA;
    if (real > 48 || real < 3) continue; // antes de 3 h o número oscila demais e o alerta erra (o de "abaixo" espera 6 h)
    for (const rede of REDES) {
      const fimR = fimSerie(rede, l.redes[rede].p); if (!fimR || Date.now() - fimR > 3 * HORA) continue; // números parados há mais de 3 h: o alerta falaria de um momento velho
      const c = razaoMesmaIdade(l, rede, pub); if (!c || c.h < 3) continue;
      const antes = razaoMesmaIdade(l, rede, pub, c.h - 1); if (!antes) continue; // confirma: uma hora antes já estava assim
      const x = l.redes[rede], razao = c.razao;
      if (razao >= 2 && antes.razao >= 2 && c.views >= 200) alertas.push({ c: "hot", num: l.v.num, rede, razao, txt: L(`O ${l.v.num} está viralizando no ${NOME[rede]}: ${fmt(razao, 1)}× o normal do canal na mesma idade. Responda os comentários já e prepare a parte 2.`, `${l.v.num} is going viral on ${NOME[rede]}: ${fmt(razao, 1)}× the channel's normal at the same age. Reply to comments now and plan part 2.`) });
      else if (razao <= 0.5 && antes.razao <= 0.5 && c.h >= 6) alertas.push({ c: "cold", num: l.v.num, rede, razao, txt: L(`O ${l.v.num} está abaixo no ${NOME[rede]}: ${fmt(razao, 1)}× o normal do canal na mesma idade. Confira o gancho e o horário.`, `${l.v.num} is under-performing on ${NOME[rede]}: ${fmt(razao, 1)}× the channel's normal at the same age. Check the hook and posting time.`) });
    }
  }
  if (pub.length < 2) return { alertas, recs };
  const alvo = [...pub].filter((l) => Date.now() - l.pub > 6 * HORA).sort((a, b) => b.pub - a.pub)[0] || pub[pub.length - 1];
  // régua de cada dica: o normal do próprio canal (mediana dos 10 vídeos anteriores ao vídeo analisado, com pelo menos 3).
  // Uma dica só aparece quando o vídeo está claramente abaixo do que o canal costuma fazer, e não abaixo de uma meta fixa.
  const prev = anteriores(alvo).slice(0, N_REF);
  const med3 = (xs) => { const b = xs.filter((x) => x != null && !isNaN(x)); return b.length >= 3 ? mediana(b) : null; };
  const add = (peso, pt, en, porque_pt, porque_en, ev) => recs.push({ peso, txt: LANG === "pt" ? pt : en, why: LANG === "pt" ? porque_pt : porque_en, ev });
  const NORMAL = L("normal do canal", "channel's normal");
  const R = (l, rede) => l.redes[rede].m || {};
  const taxa = (l, k, min = 150) => (l.views > min ? (l[k] || 0) / l.views : null);

  // 1. retenção do YouTube abaixo do normal (a retenção chega com 1 a 2 dias: usa o vídeo mais novo que já tem esse número)
  const alvoYt = PUBDESC.find((l) => R(l, "youtube").pct_assistido != null) || alvo;
  const ytA = R(alvoYt, "youtube").pct_assistido, ytM = med3(anteriores(alvoYt).slice(0, N_REF).map((o) => R(o, "youtube").pct_assistido));
  if (ytA != null && ytM && ytA < ytM * 0.92)
    add((ytM - ytA) / ytM * 4.5, "Prender mais nos 3 primeiros segundos: imagem mais forte no 1º quadro + pergunta aberta logo na 1ª frase.",
      "Hook harder in the first 3 seconds: strongest image on frame 1 + an open question in the first line.",
      `YouTube ${alvoYt.v.num}: ${fmt(ytA, 1)}% assistido; o normal do canal é ${fmt(ytM, 1)}%.`, `YouTube ${alvoYt.v.num}: ${fmt(ytA, 1)}% watched; the channel's normal is ${fmt(ytM, 1)}%.`,
      { a: ytA, b: ytM, aLab: `${alvoYt.v.num} · YouTube`, bLab: NORMAL, un: "%" });
  // 2. Instagram: pouco do vídeo assistido, abaixo do normal do canal
  const igA = R(alvo, "instagram").pct_assistido, igM = med3(prev.map((o) => R(o, "instagram").pct_assistido));
  if (igA != null && igM && igA < 40 && igA < igM * 0.85)
    add((igM - igA) / igM * 3, "O meio arrasta: cortar 10–15 s do meio e abrir uma nova pergunta a cada 15 s.",
      "The middle drags: cut 10–15 s and open a new question every 15 s.",
      `Instagram ${alvo.v.num}: ${fmt(igA, 0)}% do vídeo assistido em média; o normal do canal é ${fmt(igM, 0)}%.`, `Instagram ${alvo.v.num}: ${fmt(igA, 0)}% watched on average; the channel's normal is ${fmt(igM, 0)}%.`,
      { a: igA, b: igM, aLab: `${alvo.v.num} · Instagram`, bLab: NORMAL, un: "%" });
  // 3. maior queda na curva de retenção → frase (a dica mais certeira: aponta o trecho exato)
  const alvoCurva = PUBDESC.find((l) => curva(l.v)) || alvo, queda = maiorQueda(alvoCurva.v);
  if (queda)
    add(queda.perda * 9, `Reescrever ou cortar a frase dos ${fmt(queda.seg)} s: "${queda.frase.slice(0, 90)}".`,
      `Rewrite or cut the line at ${fmt(queda.seg)} s: "${queda.frase.slice(0, 90)}".`,
      `No ${alvoCurva.v.num}, ${fmt(queda.perda * 100, 0)}% do público sai de uma vez ali (YouTube).`, `In ${alvoCurva.v.num}, ${fmt(queda.perda * 100, 0)}% of viewers leave right there (YouTube).`);
  // 4. comentários bem abaixo do normal
  const cr = taxa(alvo, "coment"), crM = med3(prev.map((o) => taxa(o, "coment")));
  if (cr != null && crM && cr < crM * 0.7) {
    const jaTem = !!alvo.v.pergunta_sim_nao;
    add((crM - cr) / crM * 2.2,
      jaTem ? "A pergunta SIM/NÃO não puxou conversa: deixe-a mais polêmica (dois lados com razão) e responda os primeiros comentários na primeira hora." : "Pergunta final mais fácil e polêmica (1 palavra: SIM/NÃO) + comentário fixado em todas as redes.",
      jaTem ? "The YES/NO question didn't spark replies: make it more divisive (both sides have a point) and answer the first comments within the first hour." : "Make the final question easier and more divisive (one word: YES/NO) + pin the comment on every network.",
      `${fmt(alvo.coment || 0)} comentários em ${fmt(alvo.views)} views (${fmt(cr * 100, 2)}%); o normal do canal é ${fmt(crM * 100, 2)}%.`, `${fmt(alvo.coment || 0)} comments on ${fmt(alvo.views)} views (${fmt(cr * 100, 2)}%); the channel's normal is ${fmt(crM * 100, 2)}%.`,
      { a: cr * 100, b: crM * 100, aLab: alvo.v.num, bLab: NORMAL, un: "%" });
  }
  // 5. Instagram: compartilhamentos bem abaixo do normal
  const ig = R(alvo, "instagram"), txIg = (m) => (m.views > 300 ? (m.compartilhamentos || 0) / m.views : null);
  const shA = txIg(ig), shM = med3(prev.map((o) => txIg(R(o, "instagram"))));
  if (shA != null && shM && shA < shM * 0.7)
    add((shM - shA) / shM * 1.8, "Dar um motivo para mandar: virada que pede \"manda pra quem…\" ou uma regra que a pessoa queira testar com alguém.",
      "Give a reason to send it: a twist that begs \"send this to someone who…\" or a rule people want to test with a friend.",
      `Instagram: ${fmt(ig.compartilhamentos || 0)} compartilhamentos em ${fmt(ig.views)} views (${fmt(shA * 100, 2)}%); o normal do canal é ${fmt(shM * 100, 2)}%.`, `Instagram: ${fmt(ig.compartilhamentos || 0)} shares on ${fmt(ig.views)} views (${fmt(shA * 100, 2)}%); the channel's normal is ${fmt(shM * 100, 2)}%.`,
      { a: shA * 100, b: shM * 100, aLab: `${alvo.v.num} · Instagram`, bLab: NORMAL, un: "%" });
  // 6. TikTok com fatia bem menor que a de costume (só com números automáticos do TikTok)
  const outrasRedes = REDES.filter((r) => r !== "tiktok"), outrasTxt = outrasRedes.map((r) => NOME[r]).join("/");
  const fatia = (l) => { const t = R(l, "tiktok").views, o = media(outrasRedes.map((r) => R(l, r).views)); return t != null && o > 200 ? t / o : null; };
  const ttOk = !redeParada("tiktok") && serieDe("tiktok", alvo.redes.tiktok.p)?.manual === false;
  const fA = ttOk ? fatia(alvo) : null, fM = med3(prev.map(fatia));
  if (fA != null && fM && fA < fM * 0.6) {
    const tt = R(alvo, "tiktok").views, esperado = media(outrasRedes.map((r) => R(alvo, r).views)) * fM;
    add((1 - fA / fM) * 2, "TikTok: texto de gancho grande nos 2 primeiros segundos e troca de imagem até 1,5 s; testar postar 1–2 h antes.",
      "TikTok: big hook text in the first 2 seconds and a cut within 1.5 s; try posting 1–2 h earlier.",
      `TikTok ${fmt(tt)} views; pelo ${outrasTxt} desse vídeo, o normal do canal seria uns ${fmt(esperado)}.`, `TikTok ${fmt(tt)} views; given ${outrasTxt} for this video, the channel's normal would be about ${fmt(esperado)}.`,
      { a: tt, b: esperado, aLab: `${alvo.v.num} · TikTok`, bLab: NORMAL, un: " views" });
  }
  // 8. está indo muito bem (24 h contra o normal das 24 h)
  const vm = med3(prev.map((o) => o.v24));
  if (alvo.v24 && vm && alvo.v24 > vm * 2)
    add(3, `Repetir a fórmula do ${alvo.v.num} amanhã (mesmo tipo de regra e de virada) e anunciar uma parte 2.`,
      `Repeat video ${alvo.v.num}'s formula tomorrow (same kind of rule and twist) and announce a part 2.`,
      `${alvo.v.num}: ${fmt(alvo.v24)} views em 24 h; o normal do canal é ${fmt(vm)}.`, `${alvo.v.num}: ${fmt(alvo.v24)} views in 24 h; the channel's normal is ${fmt(vm)}.`,
      { a: alvo.v24, b: vm, aLab: alvo.v.num, bLab: NORMAL, un: " views" });
  // 9. características: só as pistas firmes (5+ vídeos de cada lado, repete nas duas metades do histórico, não é só a fase do canal)
  const { com } = prepararComparacao(linhas);
  let nVar = 0;
  for (const v of porVariavel(com)) {
    if (!v.firme || !v.razao || v.razao < 1.3 || v.igual || nVar >= 2) continue;
    const g = v.gs[0];
    if (PUBDESC.slice(0, 3).length === 3 && PUBDESC.slice(0, 3).every((l) => v.V.g(l) === g.nome)) continue; // os 3 últimos já fazem isso
    nVar++;
    add(Math.min(2.5, v.razao / 2),
      `Testar de novo ${v.V.pt.toLowerCase()}: ${g.nome} (como no ${g.nums.slice(-5).join(", ")}).`,
      `Try again ${v.V.en.toLowerCase()}: ${g.nome} (as in ${g.nums.slice(-5).join(", ")}).`,
      `Vídeos com ${g.nome} ficam ${vezes(v.razao)} acima dos outros, já descontando o crescimento do canal (${g.n} vídeos).`,
      `Videos with ${g.nome} do ${vezes(v.razao)} better than the others, already adjusted for channel growth (${g.n} videos).`,
      { a: g.nota, b: v.resto, aLab: g.nome, bLab: L("os outros vídeos", "the other videos"), un: "×" });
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
  const res = [];
  for (const q of out.sort((x, y) => y.perda - x.perda)) { if (q.perda < 0.03 || res.some((r) => Math.abs(r.seg - q.seg) < 2)) continue; res.push(q); if (res.length >= 3) break; }
  return res;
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
  { pt: "Ritmo das cenas", en: "Scene pace", g: (l) => { const r = +l.v.seg_por_cena; return !r ? null : r < 5 ? (LANG === "pt" ? "troca < 5 s" : "cut < 5 s") : r < 6.5 ? "5–6,5 s" : "> 6,5 s"; } },
  { pt: "Nota do gancho", en: "Hook score", g: (l) => { const n = l.v.nota_gancho; return n == null ? null : n >= 90 ? "90+" : n >= 75 ? "75–89" : "< 75"; } },
  { pt: "Flash-forward no início", en: "Flash-forward opening", g: (l) => simNao(l.v.flash_forward) },
  { pt: "Texto de gancho na tela", en: "On-screen hook text", g: (l) => simNao(l.v.texto_gancho) },
  { pt: "Pergunta final SIM/NÃO", en: "Final YES/NO question", g: (l) => simNao(l.v.pergunta_sim_nao) },
];

// até que idade (em horas) existem leituras do vídeo em todas as redes pedidas. Se o robô atrasar ou uma rede
// for anotada à mão, a idade "de relógio" engana: comparar nela faz o vídeo parecer pior (ou sem dados) à toa.
// Todas as comparações "na mesma idade" usam esta idade, para o painel dar um veredito só.
function idadeDados(l, redes = REDES) {
  let fim = Infinity, achou = false;
  for (const r of redes) {
    const f = fimSerie(r, l.redes[r].p); if (f == null) continue;
    achou = true; fim = Math.min(fim, f);
  }
  return l.pub && achou ? Math.max(0, (Math.min(Date.now(), fim) - l.pub) / HORA) : 0;
}
// Todas as comparações entre vídeos usam a mesma idade fixa (24 h depois de publicar): assim o ranking não muda de
// ordem ao longo do dia. Vídeos com menos de 24 h ficam de fora até chegar lá.
const IDADE_COMP = 24;
let CACHE_COMP = null, CACHE_VAR = null; // a mesma conta é pedida por várias partes da tela no mesmo render
function prepararComparacao(linhas) {
  if (CACHE_COMP?.linhas === linhas) return CACHE_COMP.r;
  const r = prepararComparacao0(linhas); CACHE_COMP = { linhas, r }; return r;
}
function prepararComparacao0(linhas) {
  const ic = IDADE_COMP;
  const com = linhas.filter((l) => l.pub && l.views != null && Date.now() - l.pub >= ic * HORA);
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
  // nota de cada vídeo: as views dele em 24 h ÷ o normal do canal naquele momento (mediana dos 10 vídeos anteriores),
  // rede por rede, e a média das redes. Desconta o crescimento: um vídeo de hoje e um de dois meses atrás ficam na mesma régua.
  const ord = [...com].sort((a, b) => a.pub - b.pub);
  ord.forEach((l, i) => {
    const rs = []; l.notaRede = {};
    for (const r of REDES) {
      const v = l.porRede[r]; if (v == null) continue;
      const ant = []; for (let j = i - 1; j >= 0 && ant.length < N_REF; j--) { const x = ord[j].porRede[r]; if (x != null) ant.push(x); }
      if (ant.length >= 3) { const m = mediana(ant); if (m > 0) { rs.push(v / m); l.notaRede[r] = v / m; } }
    }
    l.nota = rs.length ? media(rs) : null;
  });
  return { com: com.filter((l) => l.vComum != null), ic, comuns };
}

// Agrupa os vídeos por característica e compara a nota (já sem o efeito do crescimento) do melhor grupo com a dos outros.
// Uma pista só é "firme" com 5+ vídeos de cada lado, se a diferença aparece nas duas metades do histórico e se a
// característica não entrou (ou saiu) numa época só, porque aí ela se confunde com a fase do canal.
function porVariavel(com) {
  // guardado entre renders enquanto as notas e as características dos vídeos não mudam (o teste de embaralhamento custa)
  const chave = LANG + "|" + com.map((l) => l.v.num + ":" + (l.nota == null ? "" : l.nota.toFixed(3)) + ":" + VARS.map((V) => V.g(l) ?? "").join(",")).join(";");
  if (CACHE_VAR?.chave === chave) { for (const v of CACHE_VAR.r) for (const g of v.gs) g.ls = g.ls.map((x) => com.find((l) => l.v.num === x.v.num) || x); return CACHE_VAR.r; }
  const r = porVariavel0(com); CACHE_VAR = { chave, r }; return r;
}
function porVariavel0(com) {
  const base = com.filter((l) => l.nota != null);
  const meio = base.length ? mediana(base.map((l) => l.pub)) : 0;
  const avaliar = (V, notaDe) => {
    const grupos = {};
    for (const l of base) { const g = V.g(l); if (g != null && g !== "") (grupos[g] ||= []).push(l); }
    const gs = Object.entries(grupos).map(([nome, ls]) => ({ nome, n: ls.length, ls, nums: ls.sort((a, b) => a.pub - b.pub).map((l) => l.v.num), nota: mediana(ls.map(notaDe)), views: mediana(ls.map((l) => l.vComum)), ret: media(ls.map((l) => media([l.ytRet, l.igRet]))), coment: media(ls.map((l) => l.taxas.coment)) }))
      .sort((a, b) => (b.n >= 3) - (a.n >= 3) || b.nota - a.nota); // um grupo de 1 ou 2 vídeos não vira "o melhor"
    if (gs.length < 2 || gs[0].n < 3) return null;
    const top = gs[0], resto = gs.slice(1).flatMap((g) => g.ls), mr = mediana(resto.map(notaDe));
    const razao = mr ? top.nota / mr : top.nota > 0 ? 99 : null;
    const poucos = top.n < 5 || resto.length < 5;
    const metade = (f) => { const a = top.ls.filter(f), b = resto.filter(f); return a.length && b.length ? mediana(a.map(notaDe)) / (mediana(b.map(notaDe)) || 1e-9) : null; };
    const r1 = metade((l) => l.pub < meio), r2 = metade((l) => l.pub >= meio);
    const repete = r1 != null && r2 != null && r1 > 1.1 && r2 > 1.1;
    const seq = [...top.ls, ...resto].sort((a, b) => a.pub - b.pub).map((l) => top.ls.includes(l));
    let trocas = 0; for (let i = 1; i < seq.length; i++) if (seq[i] !== seq[i - 1]) trocas++;
    const fase = seq.length >= 6 && trocas <= 2;
    // teste de embaralhamento: com vários grupos, algum sempre sai melhor por sorte. Embaralha as notas entre os vídeos
    // 300 vezes (sempre do mesmo jeito, para não piscar) e só aceita a pista se o acaso chega nessa diferença em menos de
    // 1% das vezes. É exigente de propósito: são umas 10 características testadas de uma vez, e cada uma é uma chance de sorte.
    let acaso = 1;
    if (!poucos && razao) {
      const ls = gs.flatMap((g) => g.ls.map((l) => [g.nome, notaDe(l)])), labs = ls.map((x) => x[0]), vals = ls.map((x) => x[1]);
      const est = (vs) => { const por = {}; labs.forEach((g, i) => (por[g] ||= []).push(vs[i]));
        let best = -1, bestG = null; for (const g in por) { if (por[g].length < 2) continue; const m = mediana(por[g]); if (m > best) { best = m; bestG = g; } }
        const r = mediana(vs.filter((_, i) => labs[i] !== bestG)); return r ? best / r : 0; };
      let semente = 7, maior = 0; const rnd = () => ((semente = (semente * 16807) % 2147483647) / 2147483647);
      const obs = est(vals), N = 300, vs = [...vals];
      for (let k = 0; k < N; k++) { for (let i = vs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [vs[i], vs[j]] = [vs[j], vs[i]]; } if (est(vs) >= obs) maior++; }
      acaso = (maior + 1) / (N + 1);
    }
    return { nome: LANG === "pt" ? V.pt : V.en, V, gs, razao, resto: mr, poucos, repete, fase, acaso, firme: !poucos && repete && !fase && acaso < 0.01, particao: gs.map((g) => g.nums.join(",")).sort().join("|") };
  };
  const ordenar = (xs) => xs.sort((a, b) => (b.firme - a.firme) || (b.razao || 0) - (a.razao || 0));
  let out = ordenar(VARS.map((V) => avaliar(V, (l) => l.nota)).filter(Boolean));
  // a característica mais forte "contamina" as outras: se os vídeos com flash-forward também tendem a ser de um tipo de
  // história, esse tipo parece bom sem ser. Então as outras são avaliadas de novo já descontando o efeito da mais forte.
  const F = out[0]?.firme && out[0].razao >= 1.3 ? out[0] : null;
  if (F) {
    const fator = new Map();
    for (const g of F.gs) for (const l of g.ls) fator.set(l, g.nota || 1);
    out = [F, ...ordenar(VARS.filter((V) => V !== F.V).map((V) => avaliar(V, (l) => l.nota / (fator.get(l) || 1))).filter(Boolean).map((v) => ({ ...v, ajustado: F.nome })))];
  }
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
  // o melhor é o que mais superou o normal do canal da época dele (a nota), e não o de mais views: senão um viral antigo
  // ganha para sempre e o crescimento do canal decide sozinho
  const comNota = com.filter((l) => l.nota != null), pelaNota = comNota.length >= 2;
  const melhor = (pelaNota ? comNota : com).reduce((a, b) => ((pelaNota ? b.nota > a.nota : b.vComum > a.vComum) ? b : a));
  const ultimos = [...(pelaNota ? comNota : com)].sort((a, b) => b.pub - a.pub).filter((l) => l !== melhor).slice(0, 2);
  const numsU = ultimos.map((l) => l.v.num).join(L(" e ", " and "));
  // só o que é pista firme entra na tabela: diferença de um vídeo só, sem pista firme por trás, é coincidência
  const firmes = new Set(vars.filter((v) => v.firme).map((v) => v.V));
  const difs = VARS.filter((V) => firmes.has(V)).map((V) => { const a = V.g(melhor), bs = [...new Set(ultimos.map((l) => V.g(l)))].filter((x) => x != null); return a != null && bs.length && !bs.includes(a) ? [nomeVar(V), a, bs.join(", ")] : null; }).filter(Boolean);
  const notasU = ultimos.map((l) => `${esc(l.v.num)} ${fmt(l.nota, 1)}×`).join(L(" e ", " and "));
  const cardMelhor = `<section class="card melhorCard tom tomVideo">
    <div class="melhorCab"><div><h2>${tomIc("check")}${pelaNota ? L("Vídeo que mais superou o normal", "Video that most beat the normal") : L("Melhor vídeo na mesma idade", "Best video at the same age")}</h2>
      <p class="melhorNome"><span class="ultNum">${esc(melhor.v.num)}</span> ${esc(nomeV(melhor.v))}</p>
      <p class="muted">${pelaNota ? L(`<b>${fmt(melhor.nota, 1)}×</b> o normal do canal da época, com ${fmt(melhor.vComum)} views nas primeiras ${horas} h`, `<b>${fmt(melhor.nota, 1)}×</b> the channel's normal at the time, with ${fmt(melhor.vComum)} views in the first ${horas} h`) : L(`${fmt(melhor.vComum)} views nas primeiras ${horas} h`, `${fmt(melhor.vComum)} views in the first ${horas} h`)} <span class="small">(${redesTxt})</span></p>
      ${pelaNota && ultimos.length ? `<p class="melhorComp">${L(`Os últimos ficaram em ${notasU} o normal.`, `The latest came in at ${notasU} normal.`)}</p>` : ""}</div>
      </div>
    ${pelaNota && !difs.length ? `<p class="muted small">${L(`Nenhuma característica do ${melhor.v.num} é pista firme ainda: pode ter sido o tema, o dia ou sorte.`, `None of ${melhor.v.num}'s features is a solid hint yet: it may have been the topic, the day or luck.`)}</p>` : ""}
    ${difs.length ? `<h3 class="mt">${L(`O que o ${melhor.v.num} tem de diferente dos últimos`, `What ${melhor.v.num} does differently from the latest`)}</h3>
      <div class="scroll"><table class="difTab"><thead><tr><th>${L("Característica", "Feature")}</th><th>${esc(melhor.v.num)}</th><th>${esc(numsU)}</th></tr></thead>
      <tbody>${difs.map(([n, a, b]) => `<tr><td>${esc(n)}</td><td class="forte">${esc(a)}</td><td class="muted">${esc(b)}</td></tr>`).join("")}</tbody></table></div>` : ""}
  </section>`;

  // 2. pistas: características que dividem os vídeos do MESMO jeito viram um cartão só
  const grupos = [];
  for (const v of vars) {
    const g = grupos.find((x) => x.particao === v.particao);
    if (g) g.vars.push(v); else grupos.push({ particao: v.particao, vars: [v], gs: v.gs, razao: v.razao, v });
  }
  grupos.sort((a, b) => (b.v.firme - a.v.firme) || (b.razao || 0) - (a.razao || 0));
  let maxV = 1; for (const g of grupos) for (const x of g.gs) if (x.nota > maxV) maxV = x.nota;
  const forca = (g) => { const v = g.v, tot = g.gs.reduce((a, x) => a + x.n, 0);
    if (v.poucos) return L(`${tot} vídeos, com menos de 5 num dos lados: ainda é só uma pista para testar`, `${tot} videos, fewer than 5 on one side: still just a hint to test`);
    if (v.fase) return L(`${tot} vídeos, mas essa característica entrou ou saiu numa época só: a diferença pode ser a fase do canal, e não ela`, `${tot} videos, but this feature started or stopped at one point in time: the difference may be the channel's phase, not the feature`);
    if (!v.repete) return L(`${tot} vídeos, mas a diferença não aparece nas duas metades do histórico: pista fraca`, `${tot} videos, but the difference doesn't show in both halves of the history: weak hint`);
    if (!v.firme) return L(`${tot} vídeos, mas uma diferença desse tamanho ainda pode ser sorte: pista fraca`, `${tot} videos, but a difference this size could still be luck: weak hint`);
    return L(`${tot} vídeos, e a diferença aparece nas duas metades do histórico: pista firme`, `${tot} videos, and the difference shows in both halves of the history: solid hint`); };
  const cartao = (g, i) => {
    const top = g.gs[0], resto = g.gs.slice(1);
    const titulo = g.vars.map((x) => nomeVar(x.V)).join(", ");
    // frase principal em português simples
    let frase;
    if (!g.razao || g.razao < 1.15) frase = L("Sem diferença clara entre os grupos.", "No clear difference between the groups.");
    else if (resto.length === 1) frase = L(`<b>${esc(top.nome)}</b> rendeu <b>${vezes(g.razao)}</b> o que rendeu <b>${esc(resto[0].nome)}</b>, já descontando o crescimento do canal.`, `<b>${esc(top.nome)}</b> did <b>${vezes(g.razao)}</b> as well as <b>${esc(resto[0].nome)}</b>, already adjusted for channel growth.`);
    else frase = L(`<b>${esc(top.nome)}</b> foi o melhor: <b>${vezes(g.razao)}</b> o resultado dos outros grupos, já descontando o crescimento do canal.`, `<b>${esc(top.nome)}</b> did best: <b>${vezes(g.razao)}</b> the other groups' result, already adjusted for channel growth.`);
    if (g.v.ajustado && g.razao >= 1.15) frase += ` <span class="muted">${L(`(Também já descontando o efeito de ${esc(g.v.ajustado.toLowerCase())}.)`, `(Also adjusted for ${esc(g.v.ajustado.toLowerCase())}.)`)}</span>`;
    const barras = g.gs.map((x, k) => `<div class="pBar${k === 0 && g.razao >= 1.15 ? " top" : ""}">
        <span class="pRot">${esc(x.nome)} <span class="muted">${x.n > 6 ? L(`${x.n} vídeos`, `${x.n} videos`) : x.nums.join(", ")}</span></span>
        <span class="pTrilho"><i style="width:${Math.max(2, (x.nota / maxV) * 100).toFixed(1)}%"></i></span>
        <span class="pVal"><b class="num">${fmt(x.nota, 1)}×</b> <span class="muted">${L("o normal", "normal")} · ${fmt(x.views)} views ${L("em 24 h", "in 24 h")}</span></span></div>`).join("");
    const juntas = g.vars.length > 1 ? `<p class="pNota">${ic("corrente")} ${L(`Essas ${g.vars.length} características separam os vídeos exatamente do mesmo jeito. Não dá para saber qual delas fez a diferença: para descobrir, mude só uma por vez.`, `These ${g.vars.length} features split the videos exactly the same way, so we can't tell which one made the difference. Change one at a time to find out.`)}</p>` : "";
    return `<article class="pista${i < 2 && g.razao >= 1.5 && g.v.firme ? " forte" : ""}"><h3>${esc(titulo)}</h3><p class="pFrase">${frase}</p>${barras}${juntas}<p class="pForca">${forca(g)}</p></article>`;
  };
  const N = grupos.length <= 6 ? grupos.length : 4, principais = grupos.slice(0, N), outras = grupos.slice(N);
  const comoLer = `<details class="comoLer"><summary>${ic("guia")} ${L("Como ler esta comparação", "How to read this comparison")}</summary>
    <p>${LANG === "pt" ? `Cada vídeo é comparado <b>na mesma idade</b>: ${horas} h depois de publicar. Assim o vídeo novo não perde só por ser novo. Quando não há número daquela hora exata, a conta estima pela curva típica de Shorts.` : `Every video is compared <b>at the same age</b>: ${horas} h after publishing, so a new video isn't penalised for being new. When a reading at that exact hour is missing, it's estimated from the typical Shorts curve.`}</p>
    <p>${LANG === "pt" ? `Cada vídeo ganha uma nota: as views dele em ${horas} h divididas pelo normal do canal naquele momento (a mediana dos 10 vídeos anteriores). Nota 1× é o normal; 2× é o dobro. Isso desconta o crescimento do canal, senão tudo que é novo pareceria melhor. Cada cartão separa os vídeos por uma característica e mostra a nota típica (mediana) de cada grupo.` : `Each video gets a score: its views at ${horas} h divided by the channel's normal at that time (the median of the 10 previous videos). 1× is normal; 2× is double. This removes the channel's growth, otherwise anything new would look better. Each card splits the videos by one feature and shows each group's typical (median) score.`}</p>
    <p>${L("Uma pista é firme quando cada lado tem pelo menos 5 vídeos, a diferença aparece tanto na primeira quanto na segunda metade do histórico, a característica não entrou numa época só e a diferença é maior do que o acaso costuma produzir. As dicas da Produção usam só pistas firmes. Tipo de história, nota do gancho e as marcações (flash-forward, texto na tela, pergunta SIM/NÃO) são preenchidos em Variáveis de produção, logo abaixo.", "A hint is solid when each side has at least 5 videos, the difference shows in both the first and second half of the history, the feature didn't start at one point in time and the difference is bigger than chance usually produces. Production's tips only use solid hints. Story type, hook score and the checkboxes (flash-forward, on-screen text, YES/NO question) are filled in under Production variables, below.")}</p></details>`;
  return `<div class="funciona">
    <section class="card tom tomAnalise funcCab"><h2>${tomIc("analise")}${L("O que funciona", "What works")}</h2>
      <p class="muted">${L(`Os vídeos agrupados por característica, do que mais fez diferença para o que menos fez. Comparação feita ${horas} h depois de publicar.`, `Videos grouped by feature, from what made the most difference to the least. Compared ${horas} h after publishing.`)}</p>${comoLer}</section>
    ${principais.length ? `<div class="pistas">${principais.map(cartao).join("")}</div>` : `<p class="muted">${L("As comparações por característica aparecem quando houver vídeos suficientes: cada vídeo precisa de 3 vídeos anteriores com números em 24 h, e cada grupo de pelo menos 3 vídeos.", "Feature comparisons show up once there are enough videos: each video needs 3 earlier videos with 24 h numbers, and each group at least 3 videos.")}</p>`}
    ${outras.length ? `<details class="maisPistas"><summary>${L(`Ver mais ${outras.length} comparações`, `See ${outras.length} more comparisons`)}</summary><div class="pistas">${outras.map((g, i) => cartao(g, i + N)).join("")}</div></details>` : ""}
    ${cardMelhor}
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
    [LANG === "pt" ? "Curtidas a cada mil views" : "Likes per 1k views", (x) => x.taxas.likes], [LANG === "pt" ? "Comentários a cada mil views" : "Comments per 1k views", (x) => x.taxas.coment],
    [LANG === "pt" ? "Compartilhamentos a cada mil views" : "Shares per 1k views", (x) => x.taxas.compart], [LANG === "pt" ? "Salvos a cada mil views" : "Saves per 1k views", (x) => x.taxas.salvos],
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
// topo do eixo redondo (1, 2, 2,5 ou 5 × 10^n por divisão), para as marcas saírem 500 / 1.000 / 1.500 e não 506 / 1.011
function eixoRedondo(max, partes) {
  const bruto = Math.max(1, max) / partes, p = 10 ** Math.floor(Math.log10(bruto)), f = bruto / p;
  const passo = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  return passo * partes;
}
function grafCrescimento(linhas, rede, alvo) {
  const Tx = (pt, en) => (LANG === "pt" ? pt : en); // aqui L é a margem esquerda
  const W = 640, H = 270, L = 68, B = 30, Tp = 12, R = 14;
  const series = linhas.map((l) => {
    const x = l.redes[rede]; if (!x.p || !x.pub) return null;
    const s = (D.serie[rede + "|" + x.p.post_id] || []).filter((q) => q.views != null)
      .map((q) => [(ms(q.lido_em) - x.pub) / HORA, q.views]).filter(([h]) => h >= 0 && h <= 48);
    return s.length ? { l, pts: [[0, 0], ...s] } : null;
  }).filter(Boolean);
  if (!series.length) return `<p class="muted">${t("nodata")}</p>`;
  if (alvo && !series.some((s) => s.l === alvo)) return `<p class="muted">${Tx("Ainda não há números deste vídeo nessa rede.", "No numbers for this video on this network yet.")}</p>`;
  const novo = (alvo && series.find((s) => s.l === alvo)) || series.reduce((a, b) => (b.l.pub > a.l.pub ? b : a));
  const outros = series.filter((s) => s !== novo && (s.l.pub || 0) < (novo.l.pub || 0)).sort((a, b) => b.l.pub - a.l.pub).slice(0, N_REF); // os 10 anteriores mais recentes, como a legenda diz
  // o normal (mediana dos anteriores) só enquanto todos eles já tinham essa idade (senão a linha "cai" à toa)
  const mediaPts = [];
  if (outros.length >= 3) for (const h of [0, 1, 2, 3, 4, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48]) {
    const vs = outros.map((s) => viewsEm(rede, s.l.redes[rede].p, s.l.redes[rede].pub, h)).filter((x) => x != null);
    if (vs.length < outros.length) break;
    mediaPts.push([h, mediana(vs)]);
  }
  // faixa normal: a metade do meio dos vídeos anteriores em cada idade (25% a 75%), só com 3 ou mais vídeos
  const faixa = [];
  if (outros.length >= 3) for (const h of [0, 1, 2, 3, 4, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48]) {
    const vs = outros.map((s) => viewsEm(rede, s.l.redes[rede].p, s.l.redes[rede].pub, h)).filter((x) => x != null).sort((a, b) => a - b);
    if (vs.length < 3) break; // vídeos mais novos que essa idade ficam de fora; com menos de 3, a faixa para
    const q = (f) => { const i = (vs.length - 1) * f, a = Math.floor(i), b = Math.ceil(i); return vs[a] + (vs[b] - vs[a]) * (i - a); };
    faixa.push([h, q(0.25), q(0.75)]);
  }
  const ymax = eixoRedondo(Math.max(10, ...series.flatMap((s) => s.pts.map((p) => p[1])), ...mediaPts.map((p) => p[1]), ...faixa.map((p) => p[2])) * 1.04, 4);
  const X = (h) => L + (h / 48) * (W - L - R), Y = (v) => H - B - (v / ymax) * (H - B - Tp);
  const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("");
  const cinzas = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)"];
  let g = "";
  for (let i = 0; i <= 4; i++) { const v = (ymax / 4) * i; g += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grade)"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`; }
  for (const h of [0, 6, 12, 24, 36, 48]) g += `<text x="${X(h)}" y="${H - 6}" text-anchor="middle">${h}h</text>`;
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
    frase = `<p class="faixaTxt">${Tx(`Com ${hs} h, o ${esc(novo.l.v.num)} está ${onde} no ${NOME[rede]}: ${fmt(u[1])} views, e os ${outros.length} vídeos anteriores costumam ter entre ${fmt(lo)} e ${fmt(hi)} nessa idade.`, `At ${hs} h, ${esc(novo.l.v.num)} is ${onde} on ${NOME[rede]}: ${fmt(u[1])} views, while the ${outros.length} previous videos usually have ${fmt(lo)} to ${fmt(hi)} at that age.`)}</p>`;
  }
  return `${frase}<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("growth")}">${g}</svg><div class="legend">${leg.join("")}</div><div class="muted" style="font-size:12px;margin-top:4px">${t("views")} × ${t("hours_after")}</div>`;
}

function grafRetencao(v) {
  const c = v && curva(v);
  if (!c) return `<p class="muted">${t("noret")}</p>`;
  const W = 640, H = 240, L = 66, B = 32, Tp = 14, R = 14, dur = Number(v.duracao_s) || 100;
  const ymax = Math.max(1, ...c.pts.map((p) => p.audience_watch_ratio)) * 1.05;
  const X = (r) => L + r * (W - L - R), Y = (a) => H - B - (a / ymax) * (H - B - Tp);
  let g = "";
  for (const a of [0, 0.25, 0.5, 0.75, 1]) g += `<line x1="${L}" x2="${W - R}" y1="${Y(a)}" y2="${Y(a)}" stroke="var(--grade)"/><text x="${L - 6}" y="${Y(a) + 4}" text-anchor="end">${a * 100}%</text>`;
  for (let s = 0; s <= dur; s += 15) g += `<text x="${X(s / dur)}" y="${H - 8}" text-anchor="middle">${s}s</text>`;
  const d = c.pts.map((p, i) => `${i ? "L" : "M"}${X(p.posicao_pct).toFixed(1)},${Y(p.audience_watch_ratio).toFixed(1)}`).join("");
  g += `<path d="${d}L${X(c.pts[c.pts.length - 1].posicao_pct)},${Y(0)}L${X(c.pts[0].posicao_pct)},${Y(0)}Z" fill="var(--yt)" fill-opacity=".14"/><path d="${d}" fill="none" stroke="var(--yt)" stroke-width="2.5"/>`;
  const qs = quedas(v);
  qs.forEach((q, i) => { g += `<line x1="${X(q.seg / dur)}" x2="${X(q.seg / dur)}" y1="${Tp}" y2="${H - B}" stroke="var(--bad)" stroke-dasharray="3 3"/><text x="${X(q.seg / dur) + 4}" y="${Tp + 12 + i * 13}" style="fill:var(--bad)">${i + 1}</text>`; });
  const lista = qs.map((q, i) => `<li><b>${i + 1} · ${fmt(q.seg)} s:</b> ${fmt(q.perda * 100, 0)}% ${t("leaving")}${q.frase ? ` · ${t("phrase")}: “${esc(q.frase)}”` : ""}</li>`).join("");
  return `<svg class="chart retGraf" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t("retention")}">${g}</svg><ul class="drops">${lista}</ul>`;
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
  $("#lg2").onclick = () => { LANG = LANG === "pt" ? "en" : "pt"; try { localStorage.setItem("lang", LANG); } catch (_) {} document.documentElement.lang = LANG === "pt" ? "pt-BR" : "en"; telaLogin(); };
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
  const cel = (l, k, n) => `<td class="n${k === S.rankOrd ? " ord" : ""}${k === "views" ? " vw" : ""}" data-lab="${esc(n)}">${k === "ret" ? (val(l, k) != null ? fmt(val(l, k), 0) + "%" : "—") : fmt(val(l, k))}</td>`;
  return `<section class="tom tomVideo"><h2>${tomIc("resultados")}${t("ranking")}<span class="sp"></span>
      <select id="rankOrd" class="soCel" aria-label="${L("Ordenar por", "Sort by")}">${cols.map(([k, n]) => `<option value="${k}" ${S.rankOrd === k ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
      <select id="rankRede"><option value="todas">${t("all")}</option>${REDES.map((r) => `<option value="${r}" ${S.rankRede === r ? "selected" : ""}>${NOME[r]}</option>`).join("")}</select></h2>
    <div class="scroll"><table class="rank"><thead><tr><th>#</th><th>${t("video")}</th><th>${t("format")}</th>${cols.map(([k, n]) => `<th class="n ${S.rankOrd === k ? "on" : ""}" data-k="${k}">${n}${S.rankOrd === k ? " ↓" : ""}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((l, i) => `<tr><td class="rPos">${i + 1}</td><td class="rNome"><a class="lkV" href="#video/${l.v.num}">${l.v.num} · ${esc(nomeV(l.v))}</a></td><td class="rFmt">${l.v.formato === "fabula" ? t("fable") : t("real")}</td>${cols.map(([k, n]) => cel(l, k, n)).join("")}</tr>`).join("")}</tbody></table></div>
    <div class="muted naoCel" style="font-size:12px;margin-top:6px">${t("rank_by")}</div></section>`;
}

// ---------- painel: abas, agenda, aprovação, ideias, guia ----------
const L = (pt, en) => (LANG === "pt" ? pt : en);
const ST = { planejado: ["Planejado", "Planned", "var(--s3)"], roteiro: ["Em produção", "In production", "var(--stProd, var(--warn))"], aguardando: ["Esperando você", "Waiting for you", "var(--accent)"],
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
  videos: ["Os números de cada vídeo. O robô atualiza sozinho a cada 15 minutos as redes já conectadas; o que faltar pode ser anotado à mão.", "Each video's numbers. The collector updates connected networks every 15 minutes; anything missing can be entered by hand."],
  analise: ["As views de cada dia, o porquê das mudanças sugeridas, como os últimos vídeos estão indo, o que funciona e o caminho até a monetização.", "Daily views, the reasons behind the suggested changes, how the latest videos are doing, what works and the road to monetization."],
  guia: ["O que cada número quer dizer, as referências de cada rede comparadas com o seu canal e o que já aprendemos.", "What each number means, each network's benchmarks compared with your channel and what we've learned."],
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
    s += `<li class="diaC${k === 0 ? " hj" : ""}${vs.length ? "" : " vazio"}"><span class="dSem">${k === 0 ? L("hoje", "today") : esc(fDia(d, { weekday: "short" }).replace(".", ""))}</span><span class="dTop"><b class="dNum">${esc(fDia(d, { day: "2-digit" }))}</b>${vs.length ? capa(vs[0], "pq") : ""}</span>
      ${vs.length ? `${vs.map((v) => `<span class="dVid">${esc(nomeV(v))}</span>`).join("")}${chip(vs[0].status)}` : `<span class="dVid muted">${L("sem vídeo", "no video")}</span>`}</li>`;
  }
  const aviso = vazios ? `<span class="sp"></span><span class="st" style="--c:var(--warn)">${vazios === 1 ? L("1 dia sem vídeo", "1 day without a video") : L(`${vazios} dias sem vídeo`, `${vazios} days without a video`)}</span>` : "";
  const feitos = 7 - vazios, R = 15, C = 2 * Math.PI * R;
  const anel = `<span class="anel" role="img" aria-label="${L(`${feitos} de 7 dias com vídeo`, `${feitos} of 7 days with a video`)}" title="${L(`${feitos} de 7 dias com vídeo`, `${feitos} of 7 days with a video`)}"><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><circle cx="20" cy="20" r="${R}" fill="none" stroke="var(--trilho)" stroke-width="5"/><circle cx="20" cy="20" r="${R}" fill="none" stroke="var(--tc, var(--accent))" stroke-width="5" stroke-linecap="round" stroke-dasharray="${((feitos / 7) * C).toFixed(1)} ${C}" transform="rotate(-90 20 20)"/><text x="20" y="24.5" text-anchor="middle">${feitos}</text></svg></span>`;
  return `<section class="tom tomAgenda"><h2>${tomIc("agenda")}${L("Esta semana", "This week")}<span class="sp"></span>${anel}${aviso.replace('<span class="sp"></span>', "")}</h2><ol class="semana">${s}</ol></section>`;
}

function metas() {
  const C = D.cfg.contas || {};
  const ls = [["tiktok", "Creator Rewards", [[seguidores("tiktok") ?? C.tiktok, 10000, L("seguidores", "followers")], [C.tiktok30, 100000, L("views em 30 dias", "views in 30 days")]]],
    ["youtube", L("Programa de Parcerias", "Partner Program"), [[seguidores("youtube") ?? C.youtube, 1000, L("inscritos", "subscribers")], [C.youtube90, 10000000, L("views de Shorts em 90 dias", "Shorts views in 90 days")]]],
    ["instagram", L("Meta do canal", "Channel goal"), [[seguidores("instagram") ?? C.instagram, 10000, L("seguidores", "followers")]]]];
  return `<section class="tom tomAgenda"><h2>${tomIc("sobe")}${L("Rumo à monetização", "Road to monetization")}</h2><div class="kpis">${ls.map(([r, prog, xs]) =>
    `<div class="kpi" style="--c:${COR[r]}"><div class="lab">${iconeRede(r)}<span><b style="color:var(--text);font-weight:600">${NOME[r]}</b> ${esc(prog)}</span></div>${xs.map(([a, b, txt]) =>
      `<div class="meta-l"><b>${fmt(a)}</b> <span class="muted">${L("de", "of")} ${fmt(b)} ${esc(txt)}</span></div><div class="barra"><i style="width:${Math.min(100, ((+a || 0) / b) * 100).toFixed(1)}%"></i></div>`).join("")}</div>`).join("")}</div>
    <p class="muted small">${L("As views de 30 e 90 dias são calculadas pelo robô a cada coleta. Só anote à mão se precisar corrigir.", "30- and 90-day views are calculated by the collector on every run. Only enter them by hand to correct them.")}</p></section>`;
}


// capa do vídeo: a miniatura pública do YouTube, recortada no formato vertical do Short; sem ela, aparece o número
function capa(v, cls = "") {
  const id = D.principal(v.num, "youtube")?.post_id;
  return `<span class="capa ${cls}${id ? "" : " cartaz"}" data-n="${esc(v.num)}" style="--cc:${ST[v.status]?.[2] || "var(--accent)"}">${id ? `<img src="https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()" onload="if(this.naturalWidth<=120)this.remove()">` : ""}</span>`;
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
    return `<div class="kCol" style="--kc:${ST[ks[0]][2]}"><h3><span class="st" style="--c:${ST[ks[0]][2]}">${esc(nome)}</span><span class="kN">${vs.length}</span></h3>
      ${vs.map((v) => `<article class="kCard${v.status === "aguardando" ? " pede" : v.status === "ajuste" ? " ajusteK" : ""}">
        <div class="kTop"><span>${esc(fDia(v.data))}</span><span class="muted">Nº ${esc(v.num)}</span></div>
        <div class="kMeio">${capa(v, "pq")}<div><b class="kTit">${esc(nomeV(v))}</b>${v.nota ? `<p class="kNota">${esc(v.nota)}</p>` : ""}</div></div>
        <div class="kAc"><select data-st="${esc(v.num)}" aria-label="${L("Status", "Status")}">${opts(v.status)}</select>${editar(v)}</div></article>`).join("") || `<p class="kVazio">${L("nenhum vídeo", "no videos")}</p>`}</div>`;
  };
  const linha = (v) => `<tr><td>${esc(fDia(v.data))}</td><td>${esc(v.num)}</td><td><div class="vCel">${capa(v, "pq")}<div><b>${esc(nomeV(v))}</b>${v.nota ? `<div class="muted small">${esc(v.nota)}</div>` : ""}</div></div></td>
    <td><select data-st="${esc(v.num)}" aria-label="Status">${opts(v.status)}</select></td><td class="small">${linkHtml(v)}</td><td>${editar(v)}</td></tr>`;
  const tab = (xs) => xs.length ? `<div class="scroll"><table class="agenda"><thead><tr><th>${L("Data", "Date")}</th><th>Nº</th><th>${L("Vídeo", "Video")}</th><th>Status</th><th>Links</th><th></th></tr></thead><tbody>${xs.map(linha).join("")}</tbody></table></div>` : `<p class="muted">${L("Nenhum vídeo aqui ainda.", "No videos here yet.")}</p>`;
  return `<section class="tom tomAgenda"><h2>${tomIc("producao")}${L("Fila de vídeos", "Video queue")} <span class="muted small">${L(`${prox.length} a publicar`, `${prox.length} to publish`)}</span><span class="sp"></span><button class="prim" id="novo">${ic("mais")} ${L("Novo vídeo", "New video")}</button></h2>
    <div class="kanban">${COLUNAS.map(col).join("")}</div>
    <p class="muted small">${L("Postagem todo dia às 12h. Hoje é", "Posting every day at 12:00. Today is")} ${esc(fDia(hj, { weekday: "long", day: "2-digit", month: "2-digit" }))}.</p>
    <details class="publi"><summary>${ic("check")} ${L(`Publicados (${pub.length})`, `Published (${pub.length})`)}<span class="muted small">${L("os números de cada um ficam na aba Vídeos", "each one's numbers are in the Videos tab")}</span></summary>${tab(pub)}</details></section>`;
}

// selo de cada vídeo: como ele está contra os outros na mesma idade
function seloVideo(l, com) {
  if (!com.includes(l)) return `<span class="st" style="--c:var(--s3)">${Date.now() - (l.pub || 0) < 24 * HORA ? L("cedo para comparar", "too early to compare") : L("sem comparação", "no comparison")}</span>`;
  const r = l.nota;
  if (r == null) return `<span class="st" style="--c:var(--s3)">${L("poucos vídeos antes", "few videos before")}</span>`;
  if (r >= 1.3) return `<span class="st" style="--c:var(--good)">${vezes(r)} ${L("o normal", "normal")}</span>`;
  if (r <= 0.7) return `<span class="st" style="--c:var(--bad)">${r < 0.1 ? L("menos de 0,1×", "under 0.1×") : fmt(r, 1) + "×"} ${L("o normal", "normal")}</span>`;
  return `<span class="st" style="--c:var(--s4)">${L("no normal", "normal")}</span>`;
}
function tileVideo(l, sel, com) {
  const v = l.v;
  return `<div class="vTile${sel ? " sel" : ""}" data-sel="${esc(v.num)}" role="button" tabindex="0" aria-pressed="${sel}" title="${L("Clique para ver nos gráficos; clique duas vezes para abrir os detalhes", "Click to show in the charts; double-click to open the details")}">${capa(v, "media")}
    <div class="vtCorpo"><span class="vtMeta">Nº ${esc(v.num)} · ${v.formato === "fabula" ? t("fable") : t("real")}${l.pub ? ` · ${L(`há ${idade(Date.now() - l.pub)}`, `${idade(Date.now() - l.pub)} ago`)}` : ""}</span>
      <b class="vtTit">${esc(nomeV(v))}</b>
      <span class="vtViews"><b class="num">${fmt(l.views)}</b> ${L("views", "views")}</span>
      <span class="vtRedes">${REDES.map((r) => `<span>${iconeRede(r)}${l.redes[r].m ? fmt(l.redes[r].m.views) : "—"}</span>`).join("")}</span>
      <span class="vtPe">${seloVideo(l, com)}<a class="vtDet" href="#video/${esc(v.num)}">${L("Ver detalhes", "See details")} ${ic("seta")}</a></span></div></div>`;
}
function abaResultados(pub, novo, COM, comRet) {
  // o vídeo escolhido na galeria (o mais recente ao abrir a aba) comanda os dois gráficos
  const sel = pub.find((l) => l.v.num === S.selVideo) || novo;
  const semRet = sel && !comRet.some((v) => v.num === sel.v.num);
  if (sel && !semRet) S.retVideo = sel.v.num;
  return `<section class="tom tomVideo"><h2>${tomIc("videos")}${t("videos")} <span class="muted small">${L(`${pub.length} publicados · toque num vídeo para vê-lo nos gráficos; "Ver detalhes" abre tudo dele`, `${pub.length} published · tap a video to show it in the charts; "See details" opens everything about it`)}</span></h2>
      <div class="galeria">${pub.map((l) => tileVideo(l, l === sel, COM)).join("") || `<p class="muted">${t("nodata")}</p>`}</div></section>
    <div class="duo">
      <section class="tom tomAnalise"><h2>${tomIc("sobe")}${t("growth")}<span class="sp"></span><select id="growRede">${REDES.map((r) => `<option value="${r}" ${S.growRede === r ? "selected" : ""}>${NOME[r]}</option>`).join("")}</select></h2>${grafCrescimento(pub, S.growRede, sel)}</section>
      <section class="tom tomAnalise"><h2>${tomIc("relogio")}${t("retention")} <span class="muted small">${t("ret_sub")}</span><span class="sp"></span>${comRet.length ? `<select id="retV">${comRet.map((v) => `<option value="${v.num}" ${S.retVideo === v.num ? "selected" : ""}>${v.num}</option>`).join("")}</select>` : ""}</h2>${semRet ? `<p class="muted">${L(`O ${esc(sel.v.num)} ainda não tem curva de retenção do YouTube. Escolha outro vídeo no seletor ou na galeria.`, `${esc(sel.v.num)} has no YouTube retention curve yet. Pick another video in the selector or the gallery.`)}</p>` : grafRetencao(D.vid[S.retVideo])}</section>
    </div>
    ${ranking(LINHAS)}
    ${ferramentas()}`;
}

// os números de cada rede de um vídeo, lado a lado (rede nova entra sozinha)
function blocosRedes(l) {
  return REDES.map((rede) => {
    const x = l.redes[rede], m = x.m;
    if (!m) return `<div class="detRede vazio" style="--c:${COR[rede]}"><div class="h">${redeN(rede)}</div><p class="muted small">${t("nodata")}</p></div>`;
    const ret = retencao(rede, m);
    return `<div class="detRede" style="--c:${COR[rede]}"><div class="h">${x.p?.url ? `<a href="${esc(x.p.url)}" target="_blank" rel="noopener">${redeN(rede)} ${ic("seta")}</a>` : redeN(rede)}${m.fonte === "manual" ? `<span class="muted small" title="${L("anotado à mão", "entered by hand")}">${ic("mao")}</span>` : ""}</div>
      <b class="big num">${fmt(m.views)}</b><span class="muted small">${L("views", "views")}${x.dh ? ` · <span class="up">+${fmt(x.dh)}/h</span>` : ""}</span>
      <dl><dt>${t("likes")}</dt><dd>${fmt(m.likes)}</dd><dt>${t("coment")}</dt><dd>${fmt(m.comentarios)}</dd><dt>${t("compart")}</dt><dd>${fmt(m.compartilhamentos)}</dd><dt>${t("salvos")}</dt><dd>${fmt(m.salvos)}</dd>
      <dt>${t("ret")}</dt><dd>${ret != null ? fmt(ret, 0) + "%" : "—"}</dd>${ret == null && m.tempo_medio_s != null ? `<dt>${t("tempo")}</dt><dd>${fmt(m.tempo_medio_s)} s</dd>` : ""}${m.inscritos_ganhos != null ? `<dt>${t("insc")}</dt><dd>+${fmt(m.inscritos_ganhos)}</dd>` : ""}</dl></div>`;
  }).join("");
}
function abaDetalhe(num, COM) {
  const l = LINHAS.find((x) => x.v.num === num), v = l.v, pt_ = pontos(l, COM);
  const ord = LINHAS.filter((x) => x.pub || x.views != null).map((x) => x.v.num).sort(), i = ord.indexOf(num);
  const ant = i > 0 ? ord[i - 1] : null, prox = i >= 0 && i < ord.length - 1 ? ord[i + 1] : null;
  const pubs = LINHAS.filter((x) => (x.pub && x.pub <= Date.now()) || x.views != null);
  const veredito = !pt_ ? `<p class="detVer muted">${ic("relogio")} ${L("Ainda cedo para comparar com os outros vídeos na mesma idade.", "Too early to compare with the other videos at the same age.")}</p>`
    : !pt_.bom.length && !pt_.ruim.length ? `<p class="detVer muted">${ic("check")} ${L("Na média: nenhum número ficou 30% acima ou abaixo dos outros vídeos na mesma idade.", "On par: no number is 30% above or below the other videos at the same age.")}</p>`
    : `<div class="detVer">${pt_.bom.length ? `<p><span class="up">${ic("check")} ${t("good")}:</span> ${esc(pt_.bom.join(" · "))}</p>` : ""}${pt_.ruim.length ? `<p><span class="down">${ic("x")} ${t("bad")}:</span> ${esc(pt_.ruim.join(" · "))}</p>` : ""}<p class="muted small">${L("Comparado com o vídeo típico do canal na mesma idade.", "Compared with the channel's typical video at the same age.")}</p></div>`;
  const marca = (k) => (v[k] ? `<span class="tag f">${ic("check")} ${t({ flash_forward: "ff", texto_gancho: "hook_txt", pergunta_sim_nao: "yesno" }[k])}</span>` : "");
  return `<nav class="detNav"><a href="#videos">${ic("seta", "volta")} ${L("Todos os vídeos", "All videos")}</a><span class="sp"></span>
      ${ant ? `<a href="#video/${ant}">${ic("seta", "volta")} ${ant}</a>` : ""}${prox ? `<a href="#video/${prox}">${prox} ${ic("seta", "vai")}</a>` : ""}</nav>
    <section class="card tom tomVideo detCard"><div class="detCab">${capa(v, "grande")}
      <div class="detInfo"><p class="vtMeta">Nº ${esc(v.num)} · ${v.formato === "fabula" ? t("fable") : t("real")}${v.duracao_s ? ` · ${fmt(v.duracao_s)} s` : ""}</p>
        <h2 class="detTit">${esc(nomeV(v))}</h2>
        <p class="muted small">${l.pub ? `${t("published")} ${dataHora(l.pub)} (${idade(Date.now() - l.pub)})` : t("notpub")}</p>
        <div class="detTot"><b class="num">${fmt(l.views)}</b><span class="muted">${L("views somando as redes", "views across networks")}</span>${pt_ ? seloVideo(l, COM) : ""}</div>
        ${veredito}</div></div>
      <div class="detRedes">${blocosRedes(l)}</div></section>
    <div class="duo">
      <section class="tom tomAnalise"><h2>${tomIc("sobe")}${t("growth")}<span class="sp"></span><select id="growRede">${REDES.map((r) => `<option value="${r}" ${S.growRede === r ? "selected" : ""}>${NOME[r]}</option>`).join("")}</select></h2>${grafCrescimento(pubs, S.growRede, l)}</section>
      <section class="tom tomAnalise"><h2>${tomIc("relogio")}${t("retention")} <span class="muted small">${t("ret_sub")}</span></h2>${grafRetencao(v)}</section>
    </div>
    <section class="tom tomIdeia"><h2>${tomIc("ajustes")}${L("Variáveis de produção", "Production variables")}</h2>
      <p class="muted small">${L("O que este vídeo tem. A aba Análise usa isso para descobrir o que funciona.", "What this video has. The Analysis tab uses it to find what works.")}</p>
      <div class="detTags"><span class="tag">${v.formato === "fabula" ? t("fable") : t("real")}</span>${v.tema ? `<span class="tag">${esc(v.tema)}</span>` : ""}${v.nota_gancho != null ? `<span class="tag">${t("hook_score")}: ${fmt(v.nota_gancho)}</span>` : ""}${marca("flash_forward")}${marca("texto_gancho")}${marca("pergunta_sim_nao")}</div>
      <details><summary>${ic("lapis")} ${L("Editar variáveis", "Edit variables")}</summary><form class="form" id="fv"><input type="hidden" name="num" value="${esc(v.num)}">
        <label>${t("format")}<select name="formato"><option value="fabula" ${v.formato !== "caso_real" ? "selected" : ""}>${t("fable")}</option><option value="caso_real" ${v.formato === "caso_real" ? "selected" : ""}>${t("real")}</option></select></label>
        <label>${t("hook_score")}<input name="nota_gancho" type="number" min="0" max="100" value="${v.nota_gancho ?? ""}"></label>
        <label>${t("theme")}<input name="tema" style="width:150px" value="${esc(v.tema ?? "")}"></label>
        ${["flash_forward", "texto_gancho", "pergunta_sim_nao"].map((k) => `<label><span><input type="checkbox" name="${k}" style="width:auto" ${v[k] ? "checked" : ""}> ${t({ flash_forward: "ff", texto_gancho: "hook_txt", pergunta_sim_nao: "yesno" }[k])}</span></label>`).join("")}
        <button class="prim">${t("save")}</button></form></details></section>`;
}

// evidência de cada mudança sugerida: o número deste vídeo contra a referência, em barras
function evidencia(recs) {
  const valor = (v, e) => (e.un === "%" ? fmt(v, v < 1 ? 2 : v < 10 ? 1 : 0) + "%" : e.un === "×" ? fmt(v, 1) + L("× o normal", "× normal") : fmt(v, v < 10 ? 1 : 0) + e.un);
  const itens = recs.map((r) => {
    const e = r.ev; let bars = "";
    if (e && e.a != null) {
      const mx = e.b == null ? (e.un === "%" ? 100 : e.a) : Math.max(e.a, e.b) || 1;
      const linha = (lab, v, cls) => `<div class="eBar ${cls}"><span class="eRot">${esc(lab)}</span><span class="eTrilho"><i style="width:${Math.max(2, Math.min(100, (v / mx) * 100)).toFixed(1)}%"></i></span><b class="eVal num">${valor(v, e)}</b></div>`;
      bars = `<div class="eBars">${linha(e.aLab, e.a, "eEste")}${e.b != null ? linha(e.bLab, e.b, "eRef") : ""}</div>`;
    }
    return `<li><p class="eTit">${esc(r.txt)}</p>${bars}<p class="why">${esc(r.why)}</p></li>`;
  });
  return `<section class="tom tomAnalise"><h2>${tomIc("analise")}${L("Por que essas mudanças", "Why these changes")}<span class="sp"></span><a href="#producao" class="lk-mais">${L("ver na Produção", "see in Production")} ${ic("seta")}</a></h2>
    <p class="muted small">${L("As mudanças sugeridas para o próximo vídeo e o número que levou a cada uma.", "The changes suggested for the next video and the number behind each one.")}</p>
    ${itens.length ? `<ol class="recs evid">${itens.join("")}</ol>` : `<p class="muted">${t("norecs")}</p>`}</section>`;
}

// views ganhas por dia (ou por semana, em períodos longos), por rede
const PERIODOS_ANA = [["7d", "7 dias", "7 days"], ["30d", "30 dias", "30 days"], ["total", "Desde o início", "Since the start"], ["datas", "Escolher datas", "Pick dates"]];
function janelaAna() {
  const desde = dadosDesde(), hj = hojeISO(), min = desde ? isoDia(desde) : hj, p = S.perAna;
  let ini, fim = hj, pedido;
  if (p === "datas") { const j = janelaDatas(); ini = j.ini; fim = j.fim; }
  else if (p === "total") ini = min;
  else ini = isoDia(Date.now() - ((p === "30d" ? 30 : 7) - 1) * DIA);
  pedido = ini; if (ini < min) ini = min;
  return { ini, fim, min, cortado: pedido < min };
}
// views de um post em cada instante da lista (mesma regra de viewsNoInstante, numa passada só)
function valoresNosLimites(rede, p, bs) {
  if (!serieDe(rede, p)?.T.length) return null;
  return bs.map((t) => viewsAt(rede, p, t));
}
function viewsPorDia() {
  const j = janelaAna(), t0 = msDia(j.ini), tFim = Math.min(Date.now(), msDia(j.fim) + DIA);
  const dias = Math.round((msDia(j.fim) - t0) / DIA) + 1, passo = dias > 62 ? 7 : 1;
  const bs = []; for (let t = t0; t < tFim; t += passo * DIA) bs.push(t);
  bs.push(tFim);
  const cols = bs.slice(0, -1).map((t, k) => ({ t, fimT: bs[k + 1], r: Object.fromEntries(REDES.map((r) => [r, 0])), tem: false }));
  for (const p of D.posts) {
    if (!REDES.includes(p.rede)) continue;
    const vs = valoresNosLimites(p.rede, p, bs); if (!vs) continue;
    for (let k = 0; k < cols.length; k++) if (vs[k] != null && vs[k + 1] != null) { cols[k].r[p.rede] += vs[k + 1] - vs[k]; cols[k].tem = true; }
  }
  for (const c of cols) for (const r of REDES) c.r[r] = Math.max(0, Math.round(c.r[r]));
  return { ...j, cols, passo, t0, tFim };
}
function grafDias() {
  const Q = viewsPorDia(), { cols, passo } = Q;
  const j = S.perAna === "datas" ? janelaDatas() : null;
  const datas = j ? `<span class="perDatas"><label>${L("de", "from")} <input type="date" id="perIni" value="${j.ini}" min="${j.min}" max="${j.max}"></label><label>${L("até", "to")} <input type="date" id="perFim" value="${j.fim}" min="${j.min}" max="${j.max}"></label></span>` : "";
  const barra = `<div class="perBar"><div class="seg" role="group" aria-label="${L("Período", "Period")}">${PERIODOS_ANA.map(([k, pt, en]) => `<button type="button" data-pera="${k}" aria-pressed="${S.perAna === k}"${k === "datas" ? ` aria-label="${L(pt, en)}" title="${L(pt, en)}"` : ""}>${k === "datas" ? `${ic("agenda")}<span class="naoCel"> ${L(pt, en)}</span>` : k === "total" ? `<span class="naoCel">${L(pt, en)}</span><span class="soCel">${L("Tudo", "All")}</span>` : L(pt, en)}</button>`).join("")}</div>${datas}</div>`;
  const cab = `<h2>${tomIc("resultados")}${passo === 7 ? L("Views por semana em cada rede", "Weekly views per network") : L("Views por dia em cada rede", "Daily views per network")}</h2>${barra}`;
  if (!cols.length || !cols.some((c) => c.tem)) return `<section class="tom tomAnalise diaCard">${cab}<p class="muted">${t("nodata")}</p></section>`;
  const soma = (c) => REDES.reduce((a, r) => a + c.r[r], 0);
  const tots = Object.fromEntries(REDES.map((r) => [r, cols.reduce((a, c) => a + c.r[r], 0)])), total = REDES.reduce((a, r) => a + tots[r], 0);
  const cel = innerWidth < 700, W = cel ? 640 : 1000, H = cel ? 330 : 250, Lm = cel ? 80 : 56, B = cel ? 40 : 30, Tp = 12, Rm = 8, n = cols.length; // no celular o desenho é mais alto, para o texto não encolher
  const ymax = eixoRedondo(Math.max(10, ...cols.map(soma)) * 1.04, 4), slot = (W - Lm - Rm) / n, bw = Math.min(34, slot * 0.72);
  const Y = (v) => H - B - (v / ymax) * (H - B - Tp);
  const rotulo = (c) => (passo === 7 ? L(`semana de ${fCurta(isoDia(c.t))}`, `week of ${fCurta(isoDia(c.t))}`) : fCurta(isoDia(c.t)));
  let g = "";
  for (let i = 0; i <= 4; i++) { const v = (ymax / 4) * i; g += `<line x1="${Lm}" x2="${W - Rm}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grade)"/><text x="${Lm - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`; }
  const cada = Math.ceil(n / 7);
  cols.forEach((c, k) => {
    const parcial = c.fimT >= Date.now() - 60e3 && Date.now() - c.t < passo * DIA;
    const x = Lm + k * slot + (slot - bw) / 2; let base = H - B, segs = "", primeiro = true;
    for (const r of REDES) {
      const h = (c.r[r] / ymax) * (H - B - Tp); if (h <= 0) continue;
      const gap = primeiro ? 0 : 2, alt = Math.max(1, h - gap);
      segs += `<rect x="${x.toFixed(1)}" y="${(base - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${alt.toFixed(1)}" rx="2" fill="${COR[r]}"/>`;
      base -= h; primeiro = false;
    }
    const tip = `<b>${esc(rotulo(c))}${parcial ? L(" (até agora)", " (so far)") : ""}</b>${REDES.map((r) => `<span><i style="background:${COR[r]}"></i>${NOME[r]} <b>${fmt(c.r[r])}</b></span>`).join("")}<span>${L("Total", "Total")} <b>${fmt(soma(c))}</b></span>`;
    g += `<g class="dCol${parcial ? " dParcial" : ""}" tabindex="0" role="img" data-tip="${esc(tip)}" aria-label="${esc(`${rotulo(c)}: ${fmt(soma(c))} views`)}"><rect class="hit" x="${(Lm + k * slot).toFixed(1)}" y="${Tp}" width="${slot.toFixed(1)}" height="${H - B - Tp}" fill="transparent"/>${segs}</g>`;
    if (k % cada === 0) g += `<text x="${(Lm + k * slot + slot / 2).toFixed(1)}" y="${H - (cel ? 6 : 8)}" text-anchor="middle">${esc(parcial && passo === 1 ? L("hoje", "today") : fCurta(isoDia(c.t)))}</text>`;
  });
  const melhor = cols.reduce((a, c) => (soma(c) > soma(a) ? c : a));
  const dur = Q.tFim - Q.t0, desde = dadosDesde();
  const va = desde && desde <= Q.t0 - dur + 6 * HORA ? ganhoViews(REDES, Q.t0 - dur, Q.t0) : null;
  const periodoTxt = Q.ini === Q.fim ? L(`em ${fCurta(Q.ini)}`, `on ${fCurta(Q.ini)}`) : L(`de ${fCurta(Q.ini)} a ${fCurta(Q.fim)}`, `from ${fCurta(Q.ini)} to ${fCurta(Q.fim)}`);
  const notaCal = S.perAna === "7d" || S.perAna === "30d" ? `<p class="muted small">${L("Aqui os dias são do calendário, de 0 h a 24 h. No Hoje, \"7 dias\" e \"30 dias\" contam as últimas horas corridas a partir de agora, por isso o total pode ser um pouco diferente.", "Here days are calendar days, midnight to midnight. On Today, \"7 days\" and \"30 days\" count rolling hours back from now, so the total can differ a little.")}</p>` : "";
  const resumo = `<div class="dRes"><div><b class="big num">${fmt(total)}</b> <span class="muted">${L("views ganhas", "views gained")} ${periodoTxt}</span>${va ? `<p class="rede-w">${compPct(total, va, L("que o período anterior do mesmo tamanho", "vs the previous period of the same length"))}</p>` : ""}</div>
    ${n > 1 ? `<div class="dMelhor"><span class="muted small">${passo === 7 ? L("Melhor semana", "Best week") : L("Melhor dia", "Best day")}</span><b>${esc(passo === 7 ? fCurta(isoDia(melhor.t)) : fDia(isoDia(melhor.t), { weekday: "short", day: "2-digit", month: "2-digit" }))}</b><span class="muted small">${fmt(soma(melhor))} views · ${total ? fmt((soma(melhor) / total) * 100, 0) : 0}% ${L("do período", "of the period")}</span></div>` : ""}</div>`;
  const leg = `<ul class="leg-d dLeg">${REDES.map((r) => `<li>${redeN(r)}<b>${fmt(tots[r])}</b><span class="muted">${total ? fmt((tots[r] / total) * 100, 0) + "%" : "—"}</span></li>`).join("")}</ul>`;
  const nota = Q.cortado ? `<p class="muted small">${L(`Os números começam em ${fCurta(Q.min)}, quando o robô começou a coletar.`, `Numbers start on ${fCurta(Q.min)}, when the collector started.`)}</p>` : "";
  return `<section class="tom tomAnalise diaCard">${cab}${resumo}
    <svg class="chart diaGraf" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(L(`Views por ${passo === 7 ? "semana" : "dia"} ${periodoTxt}: ${fmt(total)} no total`, `Views per ${passo === 7 ? "week" : "day"} ${periodoTxt}: ${fmt(total)} in total`))}">${g}</svg>
    ${leg}${notaCal}<p class="cap">${passo === 7 ? L("Período longo: cada barra soma uma semana. Toque ou passe o mouse numa barra para ver os números.", "Long period: each bar is one week's total. Tap or hover a bar to see the numbers.") : L("Views ganhas em cada dia, somando todos os vídeos. Toque ou passe o mouse numa barra para ver os números. A barra mais clara é o dia de hoje, que ainda não acabou.", "Views gained each day across all videos. Tap or hover a bar to see the numbers. The lighter bar is today, which isn't over yet.")}</p>${nota}</section>`;
}


// ---------- sinais de cada vídeo (termômetro, Guia vivo e diagnóstico usam a mesma conta) ----------
const SINAIS = () => [
  { k: "ytRet", nome: L("Retenção no YouTube", "YouTube retention"), un: "%", ok: 70, forte: 90, rede: "youtube",
    v: (l) => l.redes.youtube.m?.pct_assistido ?? null },
  { k: "igRet", nome: L("Retenção no Instagram", "Instagram retention"), un: "%", rede: "instagram",
    v: (l) => l.redes.instagram.m?.pct_assistido ?? null },
  { k: "reass", nome: L("Reassistir no Instagram", "Rewatching on Instagram"), un: "×", rede: "instagram", dica: L("views ÷ pessoas alcançadas: acima de 1× quer dizer que gente viu mais de uma vez", "views ÷ people reached: above 1× means people watched more than once"),
    v: (l) => { const m = l.redes.instagram.m; return m?.alcance > 50 && m.views ? m.views / m.alcance : null; } },
  { k: "compart", nome: L("Compartilhamentos", "Shares"), un: "%", ok: 0.5, forte: 1, dica: L("a cada 100 views, somando as redes", "per 100 views, all networks"),
    v: (l) => taxaVideo(l, "compartilhamentos") },
  { k: "salvos", nome: L("Salvamentos", "Saves"), un: "%", ok: 0.3, forte: 1, dica: L("a cada 100 views, somando as redes", "per 100 views, all networks"),
    v: (l) => taxaVideo(l, "salvos") },
  { k: "coment", nome: L("Comentários", "Comments"), un: "%", dica: L("a cada 100 views, somando as redes", "per 100 views, all networks"),
    v: (l) => taxaVideo(l, "comentarios") },
  { k: "insc", nome: L("Inscritos novos no YouTube", "New YouTube subscribers"), un: L(" a cada mil views", " per 1k views"), rede: "youtube",
    v: (l) => { const m = l.redes.youtube.m; return !ytAtrasado(l) && m?.views >= 200 && m.inscritos_ganhos != null ? (m.inscritos_ganhos / m.views) * 1000 : null; } },
];
// compartilhamentos e inscritos do YouTube vêm do Analytics, que chega 1 a 2 dias atrasado; dividir pelas views ao vivo
// deixaria o vídeo novo "abaixo" sem motivo. Antes de 3 dias de vida, o YouTube fica fora dessas taxas.
const ytAtrasado = (l) => !l.pub || Date.now() - l.pub < 72 * HORA;
function taxaVideo(l, k) {
  let n = 0, v = 0;
  for (const r of REDES) { if (r === "youtube" && k !== "comentarios" && k !== "likes" && ytAtrasado(l)) continue; const m = l.redes[r].m; if (m?.[k] != null && m.views) { n += m[k]; v += m.views; } }
  return v >= 200 ? (n / v) * 100 : null;
}
const fmtSinal = (x, S1) => (x == null ? "—" : S1.un === "%" ? fmt(x, x < 1 ? 2 : x < 10 ? 1 : 0) + "%" : S1.un === "×" ? fmt(x, 2) + "×" : fmt(x, x < 10 ? 1 : 0) + S1.un);
const dicaHtml = (titulo, linha) => esc(`<b>${esc(titulo)}</b>${linha ? `<span>${linha}</span>` : ""}`);

// o vídeo em destaque na Análise e no Diagnóstico: o mais novo que já tem 24 h (o mesmo do placar)
function destaque() { return PUBDESC.find((l) => Date.now() - l.pub >= 24 * HORA && l.views) || PUBDESC[0] || null; }

// termômetro: um ponto por vídeo em cada sinal, o vídeo em destaque maior, a mediana do canal marcada e a faixa ok/forte ao fundo.
// Se o vídeo em destaque ainda não tem o número de um sinal (a retenção do YouTube atrasa 1 a 2 dias), destaca o mais
// recente que tem, com o número dele escrito.
function termometro() {
  const ult = destaque(), vids = PUBDESC.filter((l) => !ult || l.pub <= ult.pub).slice(0, 15);
  if (!ult) return `<section class="tom tomAnalise"><h2>${tomIc("analise")}${L("Termômetro de sinais", "Signal thermometer")}</h2><p class="muted">${t("nodata")}</p></section>`;
  const linhas = SINAIS().map((x) => {
    const pts = vids.map((l) => [l, x.v(l)]).filter(([, v]) => v != null);
    if (!pts.length) return "";
    const eu = pts[0][0], vu = pts[0][1], outro = eu !== ult;
    const outros = pts.slice(1).map(([, v]) => v), med = outros.length >= 3 ? mediana(outros) : null;
    const max = Math.max(...pts.map(([, v]) => v), x.forte || 0, med || 0) * 1.12 || 1, P = (v) => Math.min(100, (v / max) * 100);
    const faixa = x.ok != null ? `<i class="tFaixa" style="left:${P(x.ok).toFixed(1)}%;width:${(P(Math.min(max, x.forte)) - P(x.ok)).toFixed(1)}%"></i>` : "";
    const dot = (l, v, cls) => `<span class="tDot${cls}" style="left:${P(v).toFixed(1)}%" tabindex="0" role="img" aria-label="${esc(`${l.v.num}: ${x.nome} ${fmtSinal(v, x)}`)}" data-tip="${dicaHtml(`${l.v.num} · ${nomeV(l.v)}`, `${esc(x.nome)} <b>${esc(fmtSinal(v, x))}</b>`)}"></span>`;
    const dots = pts.slice(1).map(([l, v]) => dot(l, v, "")).join("") + dot(eu, vu, " tEu");
    const marca = med != null ? `<i class="tMed" style="left:${P(med).toFixed(1)}%"></i>` : "";
    const r = med ? vu / med : null;
    const ver = r == null ? `<span class="muted small">${L("poucos vídeos para comparar", "too few videos to compare")}</span>`
      : `<span class="st" style="--c:${r >= 1.25 ? "var(--good)" : r <= 0.8 ? "var(--bad)" : "var(--s4)"}">${r >= 1.25 ? L("acima do seu normal", "above your normal") : r <= 0.8 ? L("abaixo do seu normal", "below your normal") : L("no seu normal", "your normal")}</span>`;
    return `<div class="tLinha"><div class="tNome"><b>${x.rede ? iconeRede(x.rede) : ""}${esc(x.nome)}</b><span class="tVal">${outro ? `<span class="muted small">${esc(eu.v.num)}:</span> ` : ""}<b class="num">${esc(fmtSinal(vu, x))}</b> ${ver}</span>${x.dica ? `<span class="muted small">${esc(x.dica)}</span>` : ""}</div>
      <div class="tTrilho" role="group" aria-label="${esc(`${x.nome}: ${eu.v.num} ${fmtSinal(vu, x)}${med != null ? `, ${L("normal", "normal")} ${fmtSinal(med, x)}` : ""}`)}">${faixa}${marca}${dots}</div></div>`;
  }).join("");
  return `<section class="tom tomAnalise termo"><h2>${tomIc("analise")}${L("Termômetro de sinais", "Signal thermometer")}</h2>
    <p class="muted small">${L(`Os sinais que as redes mais pesam, vídeo a vídeo (os últimos 15 com 24 h). O ponto grande é o ${esc(ult.v.num)}, o vídeo mais novo com 24 h; quando ele ainda não tem um número, aparece o mais recente que tem, com o número dele escrito. O traço é o seu normal (mediana); a faixa verde vai do "ok" ao "forte" das referências do Guia. Toque num ponto para ver o vídeo.`, `The signals networks weigh most, video by video (the last 15 that are 24 h old). The big dot is ${esc(ult.v.num)}, the newest video with 24 h; when it doesn't have a number yet, the most recent one that does is shown, with its number written. The tick is your normal (median); the green band runs from the Guide's "ok" to "strong". Tap a dot to see the video.`)}</p>
    <div class="tLista">${linhas}</div>
    <div class="legend"><span><i class="lgDot lgEu"></i>${esc(ult.v.num)}</span><span><i class="lgDot"></i>${L("outros vídeos", "other videos")}</span><span><i class="lgMed"></i>${L("seu normal", "your normal")}</span><span><i class="lgFaixa"></i>${L("de ok a forte", "ok to strong")}</span></div></section>`;
}

// curvas de retenção do YouTube sobrepostas: onde o público sai, neste vídeo e no normal do canal
function valorCurva(pts, x) {
  if (x <= pts[0].posicao_pct) return pts[0].audience_watch_ratio;
  for (let i = 1; i < pts.length; i++) if (pts[i].posicao_pct >= x) { const a = pts[i - 1], b = pts[i]; return a.audience_watch_ratio + ((b.audience_watch_ratio - a.audience_watch_ratio) * (x - a.posicao_pct)) / (b.posicao_pct - a.posicao_pct || 1); }
  return pts[pts.length - 1].audience_watch_ratio;
}
function curvasRetencao() {
  const com = PUBDESC.filter((l) => curva(l.v));
  const cab = `<h2>${tomIc("videos")}${L("Onde o público sai", "Where viewers leave")} <span class="muted small">YouTube</span></h2>`;
  if (!com.length) return `<section class="tom tomVideo">${cab}<p class="muted">${L("A curva de retenção do YouTube chega 1 a 2 dias depois de publicar.", "YouTube's retention curve arrives 1 to 2 days after publishing.")}</p></section>`;
  const ult = com[0], outros = com.slice(1, 1 + N_REF), cu = curva(ult.v), dur = Number(ult.v.duracao_s) || 100;
  const novos = PUBDESC.filter((l) => l.pub > ult.pub).map((l) => l.v.num).reverse();
  const aviso = novos.length ? `<p class="muted small">${L(`Curva do ${esc(ult.v.num)}. A do ${esc(novos.join(" e do "))} chega 1 a 2 dias depois de publicar.`, `${esc(ult.v.num)}'s curve. ${esc(novos.join(" and "))}'s arrives 1 to 2 days after publishing.`)}</p>` : "";
  const W = 640, H = 250, Lm = 56, B = 32, Tp = 12, Rm = 12, XS = Array.from({ length: 21 }, (_, i) => i / 20);
  const ymax = Math.max(1, ...cu.pts.map((p) => p.audience_watch_ratio)) * 1.05;
  const X = (r) => Lm + r * (W - Lm - Rm), Y = (a) => H - B - (Math.min(a, ymax) / ymax) * (H - B - Tp);
  const linha = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${X(p.posicao_pct).toFixed(1)},${Y(p.audience_watch_ratio).toFixed(1)}`).join("");
  let g = `<rect x="${X(0)}" y="${Tp}" width="${Math.max(4, X(Math.min(1, 3 / dur)) - X(0)).toFixed(1)}" height="${H - B - Tp}" fill="var(--warn)" fill-opacity=".12"/><text x="${X(0) + 4}" y="${Tp + 13}" style="fill:var(--warn)">${L("gancho", "hook")}</text>`;
  for (const a of [0, 0.25, 0.5, 0.75, 1]) if (a <= ymax) g += `<line x1="${Lm}" x2="${W - Rm}" y1="${Y(a)}" y2="${Y(a)}" stroke="var(--grade)"/><text x="${Lm - 6}" y="${Y(a) + 4}" text-anchor="end">${a * 100}%</text>`;
  for (let k = 0; k <= 4; k++) g += `<text x="${X(k / 4)}" y="${H - 8}" text-anchor="${k === 4 ? "end" : k === 0 ? "start" : "middle"}">${fmt((dur * k) / 4)} s</text>`;
  let faixaTxt = "";
  if (outros.length >= 3) {
    const cs = outros.map((o) => curva(o.v).pts), q = (vs, f) => { const b = [...vs].sort((a, c) => a - c), i = (b.length - 1) * f, lo = Math.floor(i); return b[lo] + (b[Math.ceil(i)] - b[lo]) * (i - lo); };
    const fx = XS.map((x) => { const vs = cs.map((pts) => valorCurva(pts, x)); return [x, q(vs, 0.25), q(vs, 0.5), q(vs, 0.75)]; });
    g += `<path d="${fx.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[3]).toFixed(1)}`).join("")}${fx.slice().reverse().map((p) => `L${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("")}Z" fill="var(--text)" fill-opacity=".09"/>`;
    g += `<path d="${fx.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[2]).toFixed(1)}`).join("")}" fill="none" stroke="var(--text)" stroke-width="1.5" stroke-dasharray="5 4"/>`;
    const m50 = fx[10][2], u50 = valorCurva(cu.pts, 0.5);
    faixaTxt = `<p class="faixaTxt">${L(`Na metade do vídeo, o ${esc(ult.v.num)} ainda tinha <b>${fmt(u50 * 100, 0)}%</b> do público; o normal do canal é <b>${fmt(m50 * 100, 0)}%</b>.`, `Halfway through, ${esc(ult.v.num)} still had <b>${fmt(u50 * 100, 0)}%</b> of viewers; the channel's normal is <b>${fmt(m50 * 100, 0)}%</b>.`)}</p>`;
  } else for (const o of outros) g += `<path d="${linha(curva(o.v).pts)}" fill="none" stroke="var(--s3)" stroke-width="1.2" stroke-opacity=".7"/>`;
  g += `<path d="${linha(cu.pts)}" fill="none" stroke="var(--yt)" stroke-width="3"/>`;
  const qs = quedas(ult.v);
  qs.forEach((q, i) => { const cx = X(q.seg / dur), cy = Y(valorCurva(cu.pts, q.seg / dur));
    g += `<g tabindex="0" role="img" aria-label="${esc(`${fmt(q.seg)} s: ${fmt(q.perda * 100, 0)}%`)}" data-tip="${dicaHtml(`${fmt(q.seg)} s: ${fmt(q.perda * 100, 0)}% ${L("saem", "leave")}`, q.frase ? esc(`“${q.frase.slice(0, 120)}”`) : "")}"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="9" fill="var(--bad)"/><text x="${cx.toFixed(1)}" y="${(cy + 4).toFixed(1)}" text-anchor="middle" class="qNum">${i + 1}</text></g>`; });
  const rel = media(cu.pts.map((p) => p.relativa).filter((x) => x != null));
  const relTxt = rel != null ? `<p class="small">${L("O próprio YouTube compara com Shorts de duração parecida: ", "YouTube itself compares with Shorts of similar length: ")}<span class="st" style="--c:${rel >= 0.55 ? "var(--good)" : rel <= 0.45 ? "var(--bad)" : "var(--s4)"}">${rel >= 0.55 ? L("retém mais que a maioria", "holds better than most") : rel <= 0.45 ? L("retém menos que a maioria", "holds worse than most") : L("na média deles", "about average")}</span></p>` : "";
  const lista = qs.map((q, i) => `<li><b>${i + 1} · ${fmt(q.seg)} s:</b> ${fmt(q.perda * 100, 0)}% ${t("leaving")}${q.frase ? ` · “${esc(q.frase)}”` : ""}</li>`).join("");
  return `<section class="tom tomVideo">${cab}${aviso}${faixaTxt}
    <svg class="chart retGraf" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(L(`Curva de retenção do ${ult.v.num} no YouTube comparada com o normal do canal`, `${ult.v.num} YouTube retention curve compared with the channel's normal`))}">${g}</svg>
    <div class="legend"><span><i style="background:var(--yt)"></i>${esc(ult.v.num)}</span>${outros.length >= 3 ? `<span><i style="background:var(--text)"></i>${L(`normal (${outros.length} vídeos anteriores)`, `normal (${outros.length} previous videos)`)}</span><span><i style="background:color-mix(in oklab,var(--text) 25%,transparent);height:10px"></i>${L("faixa típica", "typical range")}</span>` : outros.length ? `<span><i style="background:var(--s3)"></i>${L("vídeos anteriores", "previous videos")}</span>` : ""}</div>
    ${relTxt}${lista ? `<ul class="drops">${lista}</ul>` : ""}</section>`;
}

// placar: cada vídeo contra o normal do canal (24 h), rede por rede, numa régua de 0,25× a 10×
function placar(COM) {
  const vs = COM.filter((l) => l.notaRede && Object.keys(l.notaRede).length).sort((a, b) => b.pub - a.pub).slice(0, 30);
  const cab = `<h2>${tomIc("sobe")}${L("Placar dos vídeos", "Video scoreboard")}</h2>`;
  if (vs.length < 3) return `<section class="tom tomVideo">${cab}<p class="muted">${L("O placar aparece quando houver pelo menos 3 vídeos com 24 h e com 3 vídeos antes de cada um para comparar.", "The scoreboard shows up once at least 3 videos are 24 h old, each with 3 earlier videos to compare against.")}</p></section>`;
  const lo = Math.log(0.25), hi = Math.log(10), P = (r) => (((Math.log(Math.min(10, Math.max(0.25, r))) - lo) / (hi - lo)) * 100).toFixed(1);
  const rec = new Set(vs.slice(0, 1)); // só o mais novo leva o número escrito (três rótulos se atropelam)
  const faixas = REDES.map((r) => {
    const pts = vs.filter((l) => l.notaRede[r] != null);
    if (pts.length < 3) return "";
    return `<div class="pcLinha"><span class="pcRede">${iconeRede(r)}${NOME[r]}</span><div class="pcTrilho"><i class="pcUm" style="left:${P(1)}%"></i><i class="pcDois" style="left:${P(2)}%"></i>
      ${pts.map((l) => { const x = l.notaRede[r]; return `<span class="pcDot${x >= 2 ? " fora" : ""}${rec.has(l) ? " rec" : ""}" style="left:${P(x)}%;--c:${COR[r]}" tabindex="0" role="img" aria-label="${esc(`${l.v.num}, ${NOME[r]}: ${fmt(x, 1)}× ${L("o normal", "normal")}`)}" data-tip="${dicaHtml(`${l.v.num} · ${nomeV(l.v)}`, `${NOME[r]} <b>${fmt(x, 1)}× ${L("o normal", "normal")}</b>`)}">${rec.has(l) ? `<em>${esc(l.v.num)}</em>` : ""}</span>`; }).join("")}</div></div>`;
  }).join("");
  const eixo = `<div class="pcLinha pcEixo"><span></span><div>${[0.25, 0.5, 1, 2, 5, 10].map((x) => `<b style="left:${P(x)}%">${fmt(x, 2)}×</b>`).join("")}</div></div>`;
  const fora = vs.filter((l) => l.nota >= 2).slice(0, 4), baixo = vs.filter((l) => l.nota <= 0.5).slice(0, 4);
  const lista = (ls, cor, txt) => ls.length ? `<p class="small pcLista"><span class="st" style="--c:${cor}">${txt}</span> ${ls.map((l) => `<a href="#video/${esc(l.v.num)}">${esc(l.v.num)}</a> ${fmt(l.nota, 1)}×`).join(", ")}</p>` : "";
  return `<section class="tom tomVideo">${cab}
    <p class="muted small">${L(`Cada ponto é um vídeo (os últimos ${vs.length}) com 24 h, comparado com o normal do canal naquela época. A linha do meio é o normal (1×); a da direita, o dobro. A escala abre os extremos, para um viral não esmagar o resto. O mais novo tem o número escrito.`, `Each dot is a video (the last ${vs.length}) at 24 h, against the channel's normal at the time. The middle line is normal (1×); the right one, double. The scale spreads out the extremes so one viral doesn't squash the rest. The newest shows its number.`)}</p>
    <div class="pc">${faixas}${eixo}</div>
    ${lista(fora, "var(--good)", L("Fora da curva (vale parte 2):", "Outliers (worth a part 2):"))}${lista(baixo, "var(--bad)", L("Bem abaixo:", "Well below:"))}</section>`;
}

// diário de experimentos: o que mudou de um vídeo para o seguinte e o que aconteceu
function diario(COM) {
  const ls = PUBDESC.slice(0, 9).reverse(), nomeVar = (V) => (LANG === "pt" ? V.pt : V.en);
  const notaDe = new Map(COM.map((l) => [l, l.nota]));
  // o tipo de história muda em quase todo vídeo (é o conteúdo, não um teste): aparece, mas não conta como mudança
  const conta = (V) => V.pt !== "Tipo de história";
  const linhas = []; let muitas = 0;
  for (let i = ls.length - 1; i >= 1; i--) {
    const l = ls[i], a = ls[i - 1];
    const mudou = VARS.filter((V) => { const x = V.g(a), y = V.g(l); return x != null && y != null && x !== y; }), testes = mudou.filter(conta);
    if (testes.length >= 3) muitas++;
    const muds = mudou.map((V, k) => `<span class="tag${conta(V) ? "" : " tagConteudo"}${k >= 3 ? " tagMais" : ""}">${esc(nomeVar(V))}: <s>${esc(V.g(a))}</s> ${esc(V.g(l))}</span>`);
    const n = notaDe.get(l);
    const barra = n == null ? `<span class="muted small">${Date.now() - l.pub < 24 * HORA ? L("ainda não tem 24 h", "not 24 h old yet") : L("sem nota ainda", "no score yet")}</span>`
      : `<span class="dBarra"><i style="width:${Math.min(100, (Math.log(Math.max(0.25, n) / 0.25) / Math.log(40)) * 100).toFixed(1)}%;--c:${n >= 1.25 ? "var(--good)" : n <= 0.8 ? "var(--bad)" : "var(--s4)"}"></i></span><b class="num">${fmt(n, 1)}×</b>`;
    const quais = testes.map((V) => nomeVar(V).toLowerCase()).join(", ");
    const txt = testes.length && testes.length <= 2 && n != null ? L(`${l.v.num}: mudei ${quais} e o vídeo ficou em ${fmt(n, 1)}× o normal`, `${l.v.num}: changed ${quais} and the video did ${fmt(n, 1)}× normal`) : null;
    linhas.push(`<li class="dLinha">${capa(l.v, "pq")}<div class="dMeio"><b>${esc(l.v.num)} · ${esc(nomeV(l.v))}</b>
      <div class="dMuds">${muds.length ? muds.join("") + (muds.length > 3 ? `<span class="tag tagResto">+${muds.length - 3}</span>` : "") : `<span class="muted small">${L("nada mudou nas características marcadas", "no marked feature changed")}</span>`}</div></div>
      <div class="dRes2">${barra}${txt ? `<button type="button" class="mini" data-aprende="${esc(txt)}">${ic("mais")} ${L("Virar aprendizado", "Save as learning")}</button>` : ""}</div></li>`);
  }
  const aviso = muitas ? `<p class="small dAviso">${ic("alerta")} ${L(`Em ${muitas} de ${linhas.length} vídeos mudaram 3 ou mais coisas de uma vez (sem contar o tipo de história): assim não dá para saber o que causou o resultado. Mudar uma por vez deixa o diário útil.`, `In ${muitas} of ${linhas.length} videos, 3 or more things changed at once (not counting story type): that way there's no telling what caused the result. Changing one at a time makes the log useful.`)}</p>` : "";
  const primeiras = linhas.slice(0, 5), resto = linhas.slice(5);
  return `<section class="tom tomIdeia diarioCard"><h2>${tomIc("lapis")}${L("Diário de experimentos", "Experiment log")}</h2>
    <p class="muted small">${L("O que mudou de um vídeo para o seguinte (nas características marcadas em Variáveis de produção) e a nota dele em 24 h contra o normal do canal.", "What changed from one video to the next (in the features marked under Production variables) and its score at 24 h against the channel's normal.")}</p>
    ${aviso}${linhas.length ? `<ol class="dLista">${primeiras.join("")}</ol>${resto.length ? `<details class="maisPistas"><summary>${L(`Ver mais ${resto.length} vídeos`, `See ${resto.length} more videos`)}</summary><ol class="dLista">${resto.join("")}</ol></details>` : ""}` : `<p class="muted">${t("nodata")}</p>`}</section>`;
}

// mapa de horário: views ganhas em cada hora do dia e dia da semana (horário de Brasília), últimas 4 semanas
function mapaHorario() {
  const ag = Math.floor(Date.now() / HORA) * HORA, ini = Math.max(ag - 28 * DIA, D.desde || ag), horas = Math.floor((ag - ini) / HORA), dias = (ag - ini) / DIA; // só horas cheias e completas
  const cel = innerWidth < 700, passo = cel ? 3 : 1, cols = 24 / passo;
  const cab = `<h2>${tomIc("relogio")}${L("Quando as views chegam", "When views come in")}</h2>`;
  if (horas < 24) return `<section class="tom tomAgenda">${cab}<p class="muted">${t("nodata")}</p></section>`;
  const t0 = ag - horas * HORA, bs = Array.from({ length: horas + 1 }, (_, i) => t0 + i * HORA);
  const soma = Array.from({ length: 7 }, () => new Array(24).fill(0)), conta = Array.from({ length: 7 }, () => new Array(24).fill(0));
  const fmtH = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short", hour: "numeric", hourCycle: "h23" });
  const DS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const chave = bs.slice(0, -1).map((t) => { const pr = fmtH.formatToParts(new Date(t)); return [DS[pr.find((x) => x.type === "weekday").value], +pr.find((x) => x.type === "hour").value % 24]; });
  for (const [d, h] of chave) conta[d][h]++;
  for (const p of D.posts) {
    const sr = serieDe(p.rede, p); if (!sr?.T.length || sr.manual) continue; // anotação à mão não diz a hora em que as views chegaram
    const vs = bs.map((t) => viewsAt(p.rede, p, t));
    for (let i = 0; i < chave.length; i++) { const g = vs[i + 1] - vs[i]; if (g > 0) soma[chave[i][0]][chave[i][1]] += g; }
  }
  const val = soma.map((ln, d) => Array.from({ length: cols }, (_, c) => { let s = 0, n = 0; for (let h = c * passo; h < (c + 1) * passo; h++) { s += ln[h]; n += conta[d][h]; } return n ? s / n : null; }));
  const max = Math.max(1, ...val.flat().filter((x) => x != null));
  const NOMES = LANG === "pt" ? ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const hs = PUBDESC.slice(0, 7).map((l) => +String(l.v.hora || "12").split(":")[0]).filter((h) => h >= 0 && h < 24), cont = {};
  for (const h of hs) cont[h] = (cont[h] || 0) + 1;
  const ordem = [1, 2, 3, 4, 5, 6, 0], postH = hs.length ? +Object.entries(cont).sort((a, b) => b[1] - a[1])[0][0] : 12, ehPost = (c) => c * passo <= postH && postH < (c + 1) * passo;
  let melhor = null;
  for (const d of ordem) for (let c = 0; c < cols; c++) if (val[d][c] != null && (!melhor || val[d][c] > melhor[2])) melhor = [d, c, val[d][c]];
  const faixaH = (c) => (passo > 1 ? `${c * passo}h–${(c + 1) * passo}h` : `${c}h`);
  const grade = `<div class="mapa" style="--cols:${cols}"><span></span>${Array.from({ length: cols }, (_, c) => `<span class="mpH${ehPost(c) ? " post" : ""}">${(c * passo) % 6 === 0 ? `${c * passo}h` : ""}</span>`).join("")}
    ${ordem.map((d) => `<span class="mpD">${NOMES[d]}</span>${val[d].map((v, c) => `<span class="mpC${ehPost(c) ? " post" : ""}" style="--a:${v == null ? 0 : (0.06 + 0.94 * (v / max)).toFixed(2)}" tabindex="0" role="img" aria-label="${esc(`${NOMES[d]} ${faixaH(c)}: ${v == null ? "—" : fmt(v)} ${L("views por hora", "views per hour")}`)}" data-tip="${dicaHtml(`${NOMES[d]} ${faixaH(c)}`, `${L("views por hora, em média", "views per hour, on average")} <b>${v == null ? "—" : fmt(v)}</b>`)}"></span>`).join("")}`).join("")}</div>`;
  const pouco = dias < 14 ? `<p class="small dAviso">${ic("relogio")} ${L(`Ainda juntando dados: ${fmt(dias, 0)} de 14 dias. Até lá o mapa mostra mais os dias em que saiu vídeo do que o hábito do público.`, `Still gathering data: ${fmt(dias, 0)} of 14 days. Until then the map reflects posting days more than audience habits.`)}</p>` : "";
  return `<section class="tom tomAgenda">${cab}
    <p class="muted small">${L(`Views ganhas por hora, somando todos os vídeos, em cada dia da semana (horário de Brasília, últimas 4 semanas). Mais forte = mais views. A coluna marcada é o horário de postagem mais comum (${postH}h).`, `Views gained per hour across all videos, for each weekday (Brasília time, last 4 weeks). Stronger = more views. The marked column is the most common posting time (${postH}:00).`)}</p>
    ${pouco}${grade}
    ${melhor ? `<p class="small">${L(`Pico: <b>${NOMES[melhor[0]]}, ${faixaH(melhor[1])}</b>. Isso mostra quando seu público assiste, o que também depende do horário em que você posta. Para testar, poste 1 a 2 horas antes de um pico.`, `Peak: <b>${NOMES[melhor[0]]}, ${faixaH(melhor[1])}</b>. This shows when your audience watches, which also depends on when you post. To test, post 1 to 2 hours before a peak.`)}</p>` : ""}</section>`;
}

function abaAnalise(alertas, recs) {
  const opV = D.videos.map((v) => `<option value="${v.num}">${v.num} · ${esc(nomeV(v).slice(0, 40))}</option>`).join("");
  const COM = prepararComparacao(LINHAS).com;
  return `${grafDias()}
    <div class="duo anaDuo">${evidencia(recs)}${placar(COM)}</div>
    ${termometro()}
    <div class="duo anaDuo">${curvasRetencao()}${mapaHorario()}</div>
    ${diario(COM)}
    ${secaoFunciona(LINHAS)}
    ${metas()}
    <section><details><summary>${ic("ajustes")} ${t("edit")}</summary><p class="muted small">${L("Marque o que cada vídeo tem: a análise usa isso para achar o que funciona.", "Mark what each video has: the analysis uses it to find what works.")}</p><form class="form" id="fv">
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
      <label class="w2">${L("Por que pode viralizar", "Why it could go viral")}<input name="porque" placeholder="${L("Ex.: mistério sem solução, muito buscado", "E.g.: unsolved mystery, highly searched")}"></label>
      <button class="prim">${ic("mais")} ${L("Adicionar", "Add")}</button></form>
      ${ls.length ? `<div class="lista">${ls.map((i, k) => `<div class="ideia"><span class="pos">${k + 1}</span>
        <div><b>${esc(i.caso)}</b>${i.status === "escolhida" ? ` <span class="st" style="--c:var(--good)">${L("vai entrar", "chosen")}</span>` : ""}${i.porque ? `<div class="muted small">${esc(i.porque)}</div>` : ""}</div>
        <div class="acoes"><button class="mini" data-up="${esc(i.id)}" aria-label="${L("Subir", "Up")}">${ic("cima")}</button><button class="mini" data-dn="${esc(i.id)}" aria-label="${L("Descer", "Down")}">${ic("baixo")}</button>
        ${i.status === "escolhida" ? "" : `<button class="mini ok" data-use="${esc(i.id)}">${L("Usar", "Use")}</button>`}<button class="mini" data-deli="${esc(i.id)}">${L("Remover", "Remove")}</button></div></div>`).join("")}</div>`
      : `<p class="muted">${L("Fila vazia. O Claude também adiciona ideias aqui.", "Queue empty. Claude also adds ideas here.")}</p>`}
      <p class="muted small">${L("“Usar” avisa o Claude para encaixar o caso na agenda.", "“Use” tells Claude to fit the story into the schedule.")}</p></section>`;
}


// Guia vivo: cada sinal que o algoritmo pesa, com a referência de mercado e o número do canal (mediana dos últimos 10)
function guiaSinais() {
  const ult = PUBDESC.slice(0, 10), SG = Object.fromEntries(SINAIS().map((x) => [x.k, x]));
  const regua = (x) => {
    const vs = ult.map((l) => x.v(l)).filter((v) => v != null), med = vs.length >= 3 ? mediana(vs) : null;
    const mr = med == null ? null : +med.toFixed(x.un === "×" ? 2 : med < 1 ? 2 : med < 10 ? 1 : 0); // o selo decide pelo número que aparece na tela (mesmas casas do fmtSinal)
    const st = mr == null || x.ok == null ? null : mr >= x.forte ? ["var(--good)", L("forte", "strong")] : mr >= x.ok ? ["var(--s4)", "ok"] : ["var(--warn)", L("abaixo do ok", "below ok")];
    return `<div class="gsLinha"><span class="gsNome">${x.rede ? iconeRede(x.rede) : ""}${esc(x.nome)}</span><span class="gsSeu">${med == null ? `<span class="muted small">${L("poucos dados ainda", "not enough data yet")}</span>` : `<b class="num">${esc(fmtSinal(med, x))}</b>${st ? ` <span class="st" style="--c:${st[0]}">${st[1]}</span>` : ""}`}</span><span class="muted small gsRef">${x.ok != null ? `ok ${esc(fmtSinal(x.ok, x))} · ${L("forte", "strong")} ${esc(fmtSinal(x.forte, x))}+` : L("sem referência de mercado", "no market benchmark")}</span></div>`;
  };
  const soApp = (rede, txt, ref) => `<div class="gsLinha"><span class="gsNome">${iconeRede(rede)}${txt}</span><span class="gsSeu muted small">${L("só no app da rede", "only in the network's app")}</span><span class="muted small gsRef">${ref}</span></div>`;
  const itens = [
    [L("Tempo assistido e retenção", "Watch time and retention"), L("Quanto do vídeo as pessoas veem. É o sinal mais forte nas três redes.", "How much of the video people watch. The strongest signal everywhere."),
      regua(SG.ytRet) + regua(SG.igRet) + soApp("tiktok", L("Assistiram até o fim", "Watched to the end"), L("ok 15% · forte 25%+", "ok 15% · strong 25%+")) + soApp("youtube", L("Vistos (não deslizaram)", "Viewed (didn't swipe)"), L("ok 70% · forte 80%+", "ok 70% · strong 80%+"))],
    [L("Ver até o fim e reassistir", "Finishing and rewatching"), L("Em vídeo de 60 a 90 s, terminar é raro: quem termina vale muito. Reassistir também conta.", "Rare in 60 to 90 s videos, so finishing counts a lot. Rewatching counts too."),
      regua(SG.reass) + soApp("instagram", L("Não pularam (3 s)", "Didn't skip (3 s)"), L("ok 60% · forte 75%+", "ok 60% · strong 75%+"))],
    [L("Compartilhamentos e salvamentos", "Shares and saves"), L("Pesam mais que curtidas. No Instagram, o envio por mensagem é o sinal nº 1 (Adam Mosseri, chefe do Instagram).", "Weigh more than likes. On Instagram, DM sends are the #1 signal (Adam Mosseri, head of Instagram)."),
      regua(SG.compart) + regua(SG.salvos)],
    [L("Comentários", "Comments"), L("Por isso a pergunta no fim: abre conversa e prende a pessoa mais tempo.", "That's why the closing question: it starts a conversation and keeps people watching longer."), regua(SG.coment)],
    [L("Seguidores novos", "New followers"), L("Mostram se quem assistiu quer ver o próximo. Série e parte 2 costumam puxar.", "Show whether viewers want the next one. Series and part 2 tend to help."), regua(SG.insc)],
  ];
  return `<section class="tom tomAnalise"><h2>${tomIc("analise")}${L("O que o algoritmo pesa, e como está o canal", "What the algorithm weighs, and how the channel is doing")}</h2>
    <p class="muted small">${L("Em ordem de peso. Em cada sinal: o número do canal (mediana dos últimos 10 vídeos) e, quando existe, a referência de mercado para vídeos de 61 a 90 s (dez/2026; nenhuma rede publica metas oficiais).", "By weight. For each signal: the channel's number (median of the last 10 videos) and, when there is one, the market benchmark for 61 to 90 s videos (Dec 2026; no network publishes official targets).")}
      <a class="lk-mais" href="#analise">${L("ver vídeo a vídeo na Análise", "see video by video in Analysis")} ${ic("seta")}</a></p>
    <ol class="recs gsLista">${itens.map(([tit, por, rows]) => `<li><b>${esc(tit)}.</b><div class="why">${esc(por)}</div><div class="gsReg">${rows}</div></li>`).join("")}</ol></section>`;
}

// diagnóstico vivo: cada sintoma acende ou não com os números do último vídeo que já tem 24 h
function diagnostico() {
  const alvo = destaque(); // o mesmo vídeo do termômetro e do placar; os sintomas de retenção usam a curva mais recente
  const alvoC = PUBDESC.find((l) => l.pub <= (alvo?.pub ?? Infinity) && curva(l.v)) || alvo;
  const cab = `<h2>${tomIc("alerta")}${L("Como diagnosticar", "How to diagnose")}${alvo ? ` <span class="muted small">${L(`com os números do ${esc(alvo.v.num)}`, `with ${esc(alvo.v.num)}'s numbers`)}</span>` : ""}</h2>`;
  if (!alvo) return `<section class="tom tomVideo">${cab}<p class="muted">${t("nodata")}</p></section>`;
  const prev = anteriores(alvo).slice(0, N_REF), SG = Object.fromEntries(SINAIS().map((x) => [x.k, x]));
  const med = (k) => { const vs = prev.map((l) => SG[k].v(l)).filter((v) => v != null); return vs.length >= 3 ? mediana(vs) : null; };
  const val = (k) => SG[k].v(alvo), falta = L("faltam números para comparar", "not enough numbers to compare");
  const res = [];
  { // 1. desliza nos 3 primeiros segundos (aproximação pela curva do YouTube)
    const c = curva(alvoC.v), dur = Number(alvoC.v.duracao_s) || 100, cs = anteriores(alvoC).slice(0, N_REF).map((l) => curva(l.v)).filter(Boolean);
    const x = Math.min(1, 3 / dur), u = c ? valorCurva(c.pts, x) : null, m = cs.length >= 3 ? mediana(cs.map((cc) => valorCurva(cc.pts, x))) : null;
    res.push([L("Muita gente desliza nos 3 primeiros segundos", "Many swipe in the first 3 s"), L("gancho fraco", "weak hook"), "bad",
      u == null || m == null ? null : u < m * 0.9, u == null || m == null ? L("sem curva de retenção do YouTube para comparar", "no YouTube retention curve to compare") : L(`${alvoC !== alvo ? `no ${alvoC.v.num}, ` : ""}aos 3 s ficaram ${fmt(u * 100, 0)}%; o normal é ${fmt(m * 100, 0)}% (pela curva do YouTube)`, `${alvoC !== alvo ? `in ${alvoC.v.num}, ` : ""}at 3 s ${fmt(u * 100, 0)}% stayed; normal is ${fmt(m * 100, 0)}% (from YouTube's curve)`)]);
  }
  { // 2. despenca no meio
    const c = curva(alvoC.v), q = maiorQueda(alvoC.v), dur = Number(alvoC.v.duracao_s) || 100, meio = !!(q && q.seg > dur * 0.2 && q.seg < dur * 0.8);
    res.push([L("A retenção despenca no meio", "Retention drops in the middle"), L("ritmo lento ou cena parada", "slow pace or static scene"), "med",
      c ? meio : null, !c ? L("sem curva de retenção do YouTube ainda", "no YouTube retention curve yet") : meio ? L(`${alvoC !== alvo ? `no ${alvoC.v.num}, ` : ""}${fmt(q.perda * 100, 0)}% saem aos ${fmt(q.seg)} s: “${q.frase.slice(0, 70)}”`, `${alvoC !== alvo ? `in ${alvoC.v.num}, ` : ""}${fmt(q.perda * 100, 0)}% leave at ${fmt(q.seg)} s: “${q.frase.slice(0, 70)}”`) : L("nenhuma queda forte no meio", "no sharp drop in the middle")]);
  }
  { // 3. retenção boa, pouco compartilhamento
    const r = val("ytRet"), rm = med("ytRet"), c = val("compart"), cm = med("compart"), ok = r != null && rm != null && c != null && cm != null;
    res.push([L("Retenção boa, quase nada de compartilhamento", "Good retention, few shares"), L("faltou reviravolta", "missing twist"), "med",
      ok ? r >= rm && c < cm * 0.7 : null, ok ? L(`retenção ${fmt(r, 0)}% (normal ${fmt(rm, 0)}%), compartilhamentos ${fmtSinal(c, SG.compart)} (normal ${fmtSinal(cm, SG.compart)})`, `retention ${fmt(r, 0)}% (normal ${fmt(rm, 0)}%), shares ${fmtSinal(c, SG.compart)} (normal ${fmtSinal(cm, SG.compart)})`) : falta]);
  }
  { // 4. muitos comentários
    const c = val("coment"), cm = med("coment");
    res.push([L("Muitos comentários discutindo o caso", "Lots of comments arguing"), L("repetir o tema", "repeat the theme"), "good",
      c != null && cm ? c >= cm * 2 : null, c != null && cm ? L(`${fmtSinal(c, SG.coment)} de comentários; o normal é ${fmtSinal(cm, SG.coment)}`, `${fmtSinal(c, SG.coment)} comments; normal is ${fmtSinal(cm, SG.coment)}`) : falta]);
  }
  { // 5. muitas views, poucos seguidores
    const n = prepararComparacao(LINHAS).com.find((l) => l === alvo)?.nota, s = val("insc"), sm = med("insc"), ok = n != null && s != null && sm;
    res.push([L("Muitas views, poucos seguidores novos", "Lots of views, few new followers"), L("série e “parte 2”", "series and “part 2”"), "med",
      ok ? n >= 1.3 && s < sm * 0.7 : null, ok ? L(`${fmt(n, 1)}× o normal em views; ${fmtSinal(s, SG.insc)} no YouTube (normal ${fmtSinal(sm, SG.insc)})`, `${fmt(n, 1)}× normal in views; ${fmtSinal(s, SG.insc)} on YouTube (normal ${fmtSinal(sm, SG.insc)})`) : falta]);
  }
  return `<section class="tom tomVideo">${cab}
    <p class="muted small">${L("Cada sintoma acende quando aparece nos números do vídeo, comparado com o normal do canal.", "Each symptom lights up when it shows in the video's numbers, compared with the channel's normal.")}</p>
    <div class="diag diagVivo">${res.map(([sint, causa, cls, aceso, det]) => `<div class="${aceso ? "aceso" : aceso === false ? "apagado" : "semDado"}"><span><b>${esc(sint)}</b><small>${aceso === false ? L("não aconteceu", "didn't happen") + " · " : ""}${esc(det)}</small></span><b class="${aceso ? cls : "muted"}">${esc(causa)}</b></div>`).join("")}</div></section>`;
}
function rascunho() { return S.rascunho || ""; }

function abaGuia() {
  const ap = [...D.aprendizados].sort((a, b) => (b.data || "").localeCompare(a.data || ""));
  return `${guiaSinais()}
    ${diagnostico()}
    <section class="tom tomIdeia"><h2>${tomIc("ideias")}${L("Aprendizados do canal", "Channel learnings")} (${ap.length})</h2>
      <form class="form" id="fa"><label class="w3">${L("O que aprendemos", "What we learned")}<input name="texto" required value="${esc(rascunho())}" placeholder="${L("Ex.: ganchos com data e lugar seguraram mais nos 3 primeiros segundos", "E.g.: hooks with a date and place held better in the first 3 seconds")}"></label><button class="prim">${L("Adicionar", "Add")}</button></form>
      <div class="lista mt">${ap.map((a) => `<div class="aprend"><span class="muted small">${esc(fDia(a.data, { day: "2-digit", month: "2-digit" }))}</span><span>${esc(a.texto)}${a.fonte ? ` <span class="muted small">· ${esc(a.fonte)}</span>` : ""}</span><button class="mini" data-dela="${esc(a.id)}" aria-label="${L("Remover", "Remove")}">${ic("x")}</button></div>`).join("") || `<p class="muted">${L("Nenhum aprendizado anotado ainda.", "No learnings noted yet.")}</p>`}</div></section>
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
// YouTube chama de inscritos; as outras redes, de seguidores
const segNome = (rede) => (rede === "youtube" ? L("inscritos", "subscribers") : L("seguidores", "followers"));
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
  const nome = ABAS.find(([id]) => id === S.aba);
  return `<header class="topo"><div class="tit"><h1>${S.aba === "hoje" ? esc(dataLonga()) : esc(L(nome[1], nome[2]))}</h1></div>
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
function viewsNoInstante(rede, p, t) { return viewsAt(rede, p, t); }
// views ganhas entre dois instantes; uma recontagem para baixo (a rede às vezes corrige) desconta, em vez de virar zero
function ganhoViews(redes, ini, fim, num) {
  let tot = 0, ok = false;
  for (const p of D.posts) {
    if (!redes.includes(p.rede) || (num && p.video_num !== num)) continue;
    const a = viewsAt(p.rede, p, ini), b = viewsAt(p.rede, p, fim);
    if (a == null || b == null) continue;
    ok = true; tot += b - a;
  }
  return ok ? Math.max(0, Math.round(tot)) : null;
}
const DIA = 24 * HORA;
// a semana anterior só vale como comparação se já havia leituras 14 dias atrás
function semanaAnteriorValida() { return D.desde != null && D.desde <= Date.now() - 14 * DIA + 6 * HORA; }
function dadosDesde() { return D.desde ?? null; }
function compPct(atual, ant, txt) {
  if (atual == null || !ant) return "";
  const p = Math.round((atual / ant - 1) * 100);
  return `<b class="${p >= 0 ? "up" : "down"}">${p >= 0 ? "+" : "−"}${Math.abs(p)}%</b> <span class="muted">${txt}</span>`;
}
const PERIODOS = [["ultimo", "Último vídeo", "Latest video"], ["24h", "24 h", "24 h"], ["7d", "7 dias", "7 days"], ["30d", "30 dias", "30 days"], ["total", "Total", "Total"], ["datas", "Escolher datas", "Pick dates"]];
// datas do período personalizado: de 00:00 do primeiro dia até 24:00 do último (horário de Brasília), nunca depois de agora
const isoDia = (t) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(t));
const msDia = (iso) => Date.parse(iso + "T00:00:00-03:00");
function janelaDatas() {
  const desde = dadosDesde(), hj = hojeISO(), min = desde ? isoDia(desde) : hj;
  let ini = S.perIni || isoDia(Date.now() - 6 * DIA), fim = S.perFim || hj;
  if (ini < min) ini = min; if (ini > hj) ini = hj; if (fim > hj) fim = hj; if (fim < min) fim = min; if (fim < ini) fim = ini;
  return { ini, fim, min, max: hj, t0: msDia(ini), t1: Math.min(Date.now(), msDia(fim) + DIA) };
}
const fCurta = (iso) => fDia(iso, { day: "2-digit", month: "2-digit" });
const DUR = { "24h": 24 * HORA, "7d": 7 * 24 * HORA, "30d": 30 * 24 * HORA };
// o número grande de cada rede no período escolhido, com a comparação certa para cada período
function valorRede(rede, linhas) {
  const ag = Date.now(), per = S.periodo;
  if (per === "total") return { v: linhas.reduce((s, l) => s + (l.redes[rede].m?.views || 0), 0), rot: L("views no total", "total views"), comp: "" };
  if (per === "ultimo") {
    const todos = publicados(), u = todos[todos.length - 1], ps = todos.filter((l) => l.redes[rede].m);
    if (!u) return { v: null, rot: L("sem vídeo publicado", "no published video"), comp: "" };
    if (!u.redes[rede].m) return { v: null, rot: L(`o ${u.v.num} ainda não tem números nessa rede`, `${u.v.num} has no numbers on this network yet`), comp: "" };
    const c = razaoMesmaIdade(u, rede), r = c?.razao;
    return { v: u.redes[rede].m.views, rot: L(`views do ${u.v.num}`, `views of ${u.v.num}`),
      comp: r ? `<b class="${r >= 1 ? "up" : "down"}">${vezes(r)}</b> <span class="muted">${L("o normal do canal na mesma idade", "the channel's normal at the same age")}</span>` : "" };
  }
  if (per === "datas") {
    const j = janelaDatas(), dur = j.t1 - j.t0, desde = dadosDesde();
    const v = ganhoViews([rede], j.t0, j.t1), va = desde && desde <= j.t0 - dur + 6 * HORA ? ganhoViews([rede], j.t0 - dur, j.t0) : null;
    return { v, rot: j.ini === j.fim ? L(`views em ${fCurta(j.ini)}`, `views on ${fCurta(j.ini)}`) : L(`views de ${fCurta(j.ini)} a ${fCurta(j.fim)}`, `views from ${fCurta(j.ini)} to ${fCurta(j.fim)}`),
      comp: compPct(v, va, L("que o período anterior do mesmo tamanho", "vs the previous period of the same length")) };
  }
  const dur = DUR[per], desde = dadosDesde();
  const v = ganhoViews([rede], ag - dur, ag), va = desde && desde <= ag - 2 * dur + 6 * HORA ? ganhoViews([rede], ag - 2 * dur, ag - dur) : null;
  const rot = { "24h": L("views nas últimas 24 h", "views in the last 24 h"), "7d": L("views nos últimos 7 dias", "views in the last 7 days"), "30d": L("views nos últimos 30 dias", "views in the last 30 days") }[per];
  return { v, rot, comp: compPct(v, va, L("que o período anterior", "vs the previous period")) };
}
function barraPeriodo() {
  const dur = DUR[S.periodo], desde = dadosDesde();
  const nota = dur && desde && desde > Date.now() - dur ? `<span class="muted small">${L(`dados desde ${dataHora(desde)}`, `data since ${dataHora(desde)}`)}</span>` : "";
  const j = S.periodo === "datas" ? janelaDatas() : null;
  const datas = j ? `<span class="perDatas"><label>${L("de", "from")} <input type="date" id="perIni" value="${j.ini}" min="${j.min}" max="${j.max}"></label><label>${L("até", "to")} <input type="date" id="perFim" value="${j.fim}" min="${j.min}" max="${j.max}"></label>
    <span class="muted small">${L(`dá para escolher a partir de ${fCurta(j.min)}, quando o robô começou a coletar`, `available from ${fCurta(j.min)}, when the collector started`)}</span></span>` : "";
  return `<div class="perBar"><h2>${L("Redes", "Networks")}</h2><div class="seg" role="group" aria-label="${L("Período", "Period")}">${PERIODOS.map(([k, pt, en]) => `<button type="button" data-per="${k}" aria-pressed="${S.periodo === k}"${k === "datas" ? ` aria-label="${L(pt, en)}" title="${L(pt, en)}"` : ""}>${k === "datas" ? `${ic("agenda")}<span class="naoCel"> ${L(pt, en)}</span>` : L(pt, en)}</button>`).join("")}</div>${j ? "" : nota}${datas}</div>`;
}
function compSemana(atual, ant) {
  if (atual == null) return "";
  if (!ant) return `<span class="muted">${L("ainda sem semana anterior para comparar", "no previous week to compare yet")}</span>`;
  const p = Math.round((atual / ant - 1) * 100);
  return `<b class="${p >= 0 ? "up" : "down"}">${p >= 0 ? "+" : "−"}${Math.abs(p)}%</b> <span class="muted">${L("que a semana anterior", "vs the previous week")}</span>`;
}
// seguidores ganhos entre dois instantes
function seguidoresGanhos(rede, desde, ate = Infinity) {
  const cs = D.contas.filter((c) => c.rede === rede && c.seguidores != null).sort((a, b) => ms(a.lido_em) - ms(b.lido_em));
  if (cs.length < 2) return null;
  const em = (t) => {
    if (t <= ms(cs[0].lido_em)) return cs[0].seguidores;
    // o robô só grava quando o número muda: em intervalo curto, vale o último número (degrau); num buraco longo, uma reta
    for (let i = 1; i < cs.length; i++) { const t1 = ms(cs[i].lido_em); if (t1 > t) { const t0 = ms(cs[i - 1].lido_em), a = cs[i - 1].seguidores; return t1 - t0 <= 3 * HORA ? a : a + ((cs[i].seguidores - a) * (t - t0)) / (t1 - t0 || 1); } }
    return cs[cs.length - 1].seguidores;
  };
  return Math.round(em(Math.min(ate, Date.now())) - em(desde));
}
function resumoSemana() {
  const ag = Date.now(), d7 = ag - 7 * DIA, d14 = ag - 14 * DIA, ant = semanaAnteriorValida();
  const v = ganhoViews(REDES, d7, ag), va = ant ? ganhoViews(REDES, d14, d7) : null;
  const pubs = publicados(), n = pubs.filter((l) => l.pub >= d7).length, na = pubs.filter((l) => l.pub >= d14 && l.pub < d7).length;
  const segs = REDES.map((r) => [r, seguidoresGanhos(r, d7)]).filter(([, x]) => x != null);
  const segTot = segs.reduce((s, [, x]) => s + x, 0);
  const dest = pubs.map((l) => [l, ganhoViews(REDES, d7, ag, l.v.num) || 0]).sort((a, b) => b[1] - a[1])[0];
  const desde = dadosDesde();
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
  const vals = Object.fromEntries(REDES.map((r) => [r, valorRede(r, linhas)]));
  return `${barraPeriodo()}<div class="g-redes" style="--nRedes:${REDES.length}">${REDES.map((rede) => {
    const cs = D.contas.filter((c) => c.rede === rede && c.seguidores != null).sort((a, b) => ms(a.lido_em) - ms(b.lido_em));
    const u = cs[cs.length - 1];
    // o ganho de seguidores acompanha o período escolhido (no "Último vídeo", desde que ele saiu)
    const ultV = S.periodo === "ultimo" ? publicados().slice(-1)[0] : null;
    const jd = S.periodo === "datas" ? janelaDatas() : null;
    const desde = S.periodo === "total" ? null : ultV ? ultV.pub : jd ? jd.t0 : Date.now() - DUR[S.periodo];
    const dif = desde ? seguidoresGanhos(rede, desde, jd ? jd.t1 : undefined) : null;
    const quando = ultV ? L(`desde o ${ultV.v.num}`, `since ${ultV.v.num}`) : jd ? (jd.ini === jd.fim ? L(`em ${fCurta(jd.ini)}`, `on ${fCurta(jd.ini)}`) : L(`de ${fCurta(jd.ini)} a ${fCurta(jd.fim)}`, `from ${fCurta(jd.ini)} to ${fCurta(jd.fim)}`)) : { "24h": L("em 24 h", "in 24 h"), "7d": L("em 7 dias", "in 7 days"), "30d": L("em 30 dias", "in 30 days") }[S.periodo] || "";
    const x = vals[rede], serie = pubs.map((l) => l.redes[rede].m?.views ?? null);
    return `<section class="card rede" style="--c:${COR[rede]}"><div class="rede-h">${iconeRede(rede)}<h2>${NOME[rede]}</h2></div>
      <div class="rede-n"><b class="big">${x.v != null ? fmt(x.v) : "—"}</b><span class="muted">${x.rot}</span></div>
      ${(() => { const par = redeParada(rede);
        if (par) return `<p class="rede-w redeAviso">${ic("alerta")}<span>${par.desde ? L(`Último número automático: ${dataHora(par.desde)}. Pode estar incompleto.`, `Last automatic number: ${dataHora(par.desde)}. May be incomplete.`) : L(`${NOME[rede]} sem conexão: só números anotados à mão.`, `${NOME[rede]} not connected: hand-entered numbers only.`)}</span></p>`;
        return x.comp ? `<p class="rede-w">${x.comp}</p>` : ""; })()}
      <p class="rede-s">${u ? `<b>${fmt(u.seguidores)}</b> ${segNome(rede)}${dif ? ` <span class="${dif > 0 ? "up" : "down"}">${dif > 0 ? "+" : ""}${fmt(dif)} ${quando}</span>` : ""}` : `<span class="muted">${L(`${segNome(rede)} ainda sem número`, `no ${segNome(rede)} count yet`)}</span>`}</p>
      ${area(serie, COR[rede])}<p class="cap">${L("views por vídeo · antigo → novo", "views per video · old → new")}</p></section>`;
  }).join("")}${donut(vals)}</div>`;
}

function donut(vals) {
  const tots = REDES.map((r) => [r, vals[r].v || 0]);
  const curto = S.periodo === "datas" ? L("Período", "Period") : Object.fromEntries(PERIODOS.map(([k, pt, en]) => [k, L(pt, en)]))[S.periodo];
  const soma = tots.reduce((s, [, v]) => s + v, 0);
  const R = 52, C = 2 * Math.PI * R; let off = 0;
  const arcos = soma ? tots.filter(([, v]) => v).map(([r, v]) => { const f = v / soma, len = Math.max(0, f * C - 4);
    const s = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${COR[r]}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${len.toFixed(1)} ${C}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 70 70)"/>`; off += f * C; return s; }).join("") : "";
  return `<section class="card donut"><h2>${L("Views por rede", "Views by network")}</h2>
    <div class="donut-c"><svg viewBox="0 0 140 140" role="img" aria-label="${L("Views por rede", "Views by network")}"><circle cx="70" cy="70" r="${R}" fill="none" stroke="var(--trilho)" stroke-width="16"/>${arcos}
      <text x="70" y="64" text-anchor="middle" class="dl">${esc(curto)}</text><text x="70" y="86" text-anchor="middle" class="dv">${fmt(soma)}</text></svg></div>
    <ul class="leg-d">${tots.map(([r, v]) => `<li>${redeN(r)}<b>${fmt(v)}</b><span class="muted">${soma ? fmt((v / soma) * 100, 0) + "%" : "—"}</span></li>`).join("")}</ul></section>`;
}

function barras() {
  const ls = publicados().slice(-10);
  if (!ls.length) return `<section class="card"><h2>${L("Views por vídeo", "Views per video")}</h2><p class="muted">${t("nodata")}</p></section>`;
  const max = Math.max(1, ...ls.map((l) => l.views || 0)), melhor = ls.reduce((a, b) => ((b.views || 0) > (a.views || 0) ? b : a));
  return `<section class="card tom tomAnalise"><h2>${tomIc("resultados")}${L("Views por vídeo", "Views per video")}<span class="sp"></span><span class="muted small">${L(`somando as ${REDES.length} redes`, `all ${REDES.length} networks`)}</span></h2>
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
    <form id="faj" class="ajuste"><label>${L("Ou peça um ajuste", "Or ask for a change")}<textarea name="txt" rows="2" placeholder="${L("Ex.: a voz correu no começo; troca o gancho", "E.g.: the voice rushed at the start; change the hook")}"></textarea></label>
    <button class="rd" data-aj="${esc(f.num)}">${L("Pedir ajuste", "Ask for change")}</button></form>`;
  else if (f.status === "ajuste") ac = `<div class="nota"><b>${L("Ajuste pedido", "Change requested")}:</b> ${esc(f.nota || L("sem detalhes", "no details"))}<br><span class="muted">${L("O Claude refaz e te manda de novo.", "Claude redoes it and sends it back.")}</span></div>`;
  else if (f.status === "aprovado") ac = `<p class="muted">${L("Aprovado. A próxima rodada do Claude agenda nas 3 redes.", "Approved. Claude's next run schedules it on all 3 networks.")}</p>`;
  else if (f.status === "agendado" || f.status === "publicado") ac = `<p class="lks">${linkHtml(f)}</p>`;
  else ac = `<p class="muted">${L("Ainda em produção. Você recebe o aviso quando der para assistir.", "Still in production. You'll be notified when it's ready to watch.")}</p>`;
  return `<section class="card hero${f.status === "aguardando" ? " pede-voce" : ""} tom tomVideo"><h2>${tomIc("videos")}${L("Próximo vídeo", "Next video")}<span class="sp"></span>${chip(f.status)}</h2>
    <div class="heroCorpo">${capa(f, "grande")}<div class="heroInfo"><p class="hero-t">${esc(nomeV(f))}</p>
    <p class="hero-m">${ic("relogio")} Nº ${esc(f.num)} · ${esc(fDia(f.data, { weekday: "long", day: "2-digit", month: "2-digit" }))} ${L("às", "at")} ${esc(f.hora || "12:00")}${f.duracao_s ? ` · ${fmt(f.duracao_s)} s` : ""}</p>
    ${f.gancho ? `<blockquote class="gancho">${esc(f.gancho)}</blockquote>` : ""}</div></div><ol class="pipe" aria-label="${L("Etapas", "Steps")}">${pipe}</ol><p class="pipeTxt">${L(`Etapa ${i + 1} de ${PIPE.length}: ${esc(stNome(f.status))}`, `Step ${i + 1} of ${PIPE.length}: ${esc(stNome(f.status))}`)}</p>${ac}</section>`;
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
  if (al) grande.push(L(`O ${esc(al.num)} está ${al.c === "hot" ? "viralizando" : "abaixo"} no ${redeInline(al.rede)}: <b>${fmt(al.razao, 1)}×</b> o normal do canal na mesma idade.`,
    `${esc(al.num)} is ${al.c === "hot" ? "going viral" : "under-performing"} on ${redeInline(al.rede)}: <b>${fmt(al.razao, 1)}×</b> the channel's normal at the same age.`));
  if (f) grande.push(f.status === "aguardando" ? L(`O <b>${esc(f.num)}</b> está pronto e esperando você.`, `<b>${esc(f.num)}</b> is ready and waiting for you.`)
    : f.status === "ajuste" ? L(`O ajuste do <b>${esc(f.num)}</b> está com o Claude.`, `Claude is working on the <b>${esc(f.num)}</b> change.`)
    : L(`Próximo: <b>${esc(nomeV(f))}</b>, ${quandoTxt(f)} às ${esc(f.hora || "12:00")}.`, `Next: <b>${esc(nomeV(f))}</b>, ${quandoTxt(f)} at ${esc(f.hora || "12:00")}.`));
  if (ult) apoio.push(ult.views == null ? L(`O último vídeo, ${esc(nomeV(ult.v))}, ainda não tem números (publicado há ${idade(Date.now() - ult.pub)}).`, `The latest video, ${esc(nomeV(ult.v))}, has no numbers yet (published ${idade(Date.now() - ult.pub)} ago).`)
    : L(`O último vídeo, ${esc(nomeV(ult.v))}, tem ${fmt(ult.views)} views (publicado há ${idade(Date.now() - ult.pub)}).`, `The latest video, ${esc(nomeV(ult.v))}, has ${fmt(ult.views)} views (published ${idade(Date.now() - ult.pub)} ago).`));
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
    item(true, "sobe", L(`Responder os comentários do ${num} e preparar a parte 2 <span class="muted">(${redesX(as)} o normal)</span>`, `Reply to ${num}'s comments and plan part 2 <span class="muted">(${redesX(as)} normal)</span>`), "videos");
  for (const [num, as] of porVid("cold"))
    item(false, "desce", L(`Conferir gancho e horário do ${num} <span class="muted">(${redesX(as)} o normal)</span>`, `Check ${num}'s hook and posting time <span class="muted">(${redesX(as)} normal)</span>`), "analise");
  if (String(D.coleta?.status?.tiktok || "").includes("sem token")) item(false, "mao", L("Anotar os números do TikTok à mão", "Enter TikTok numbers by hand"), "videos");
  const C = D.cfg.contas || {};
  if (!C.atualizado || Date.now() - ms(C.atualizado) > 7 * 24 * HORA) item(false, "relogio", L("As views de 30 e 90 dias das metas não mudam há mais de 7 dias: confira se o robô está rodando", "The 30 and 90-day views in the goals haven't changed in over 7 days: check that the collector is running"), "videos");
  const soltos = D.posts.filter((p) => !p.video_num).length;
  if (soltos) item(false, "corrente", L(`Ligar ${soltos} post(s) a um vídeo`, `Link ${soltos} post(s) to a video`), "videos");
  return P;
}

// último vídeo: views somadas nas primeiras 48 h contra a média dos anteriores na mesma idade
function cardUltimo() {
  const pubs = publicados(), ult = pubs[pubs.length - 1];
  if (!ult) return `<section class="card"><h2>${L("Último vídeo", "Latest video")}</h2><p class="muted">${t("nodata")}</p></section>`;
  const outros = anteriores(ult); // do mais novo ao mais antigo
  // redes que o último tem e que os vídeos anteriores costumam ter (uma rede que faltou num vídeo antigo não tira a rede da conta)
  let redes = REDES.filter((r) => ult.redes[r].p && outros.slice(0, N_REF).filter((o) => o.redes[r].p).length >= 3);
  if (!redes.length) redes = REDES.filter((r) => ult.redes[r].p);
  const tot = (l, h) => { let s = 0; for (const r of redes) { const v = viewsEm(r, l.redes[r].p, l.redes[r].pub, h); if (v == null) return null; s += v; } return s; };
  const real = (Date.now() - ult.pub) / HORA, ida = Math.min(real, idadeDados(ult, redes)), lim = Math.min(48, ida);
  const HS = [0, 1, 2, 3, 4, 6, 9, 12, 15, 18, 21, 24, 30, 36, 42, 48];
  const serieU = [...HS.filter((h) => h < lim), lim].map((h) => [h, tot(ult, h)]).filter((p) => p[1] != null);
  // régua: os 10 vídeos anteriores mais recentes que têm números nessa idade; a linha tracejada é a mediana deles
  const refSet = ida >= 1 ? outros.filter((o) => tot(o, lim) != null).slice(0, N_REF) : [];
  const serieM = [];
  if (refSet.length >= 3) for (const h of HS) { const vs = refSet.map((o) => tot(o, h)); if (vs.some((x) => x == null)) break; serieM.push([h, mediana(vs)]); }
  const redesTxt = redes.map((r) => NOME[r]).join(" + ");
  let num = "", frase = "";
  if (ida < 1) frase = real < 1 ? L("A comparação com a média aparece depois da primeira hora.", "The comparison shows up after the first hour.") : L("Ainda não há números suficientes deste vídeo para comparar.", "Not enough numbers for this video to compare yet.");
  else {
    const u = tot(ult, lim), m = refSet.length >= 3 ? mediana(refSet.map((o) => tot(o, lim))) : null, nR = refSet.length;
    if (u != null && m) {
      const pct = Math.round((u / m - 1) * 100), em = lim >= 48 ? L("nas primeiras 48 h", "in the first 48 h") : L(`em ${idade(lim * HORA)}`, `after ${idade(lim * HORA)}`);
      num = `<b class="${Math.abs(pct) < 5 ? "" : pct > 0 ? "up" : "down"}">${Math.abs(pct) < 5 ? "≈" : (pct > 0 ? "+" : "−") + Math.abs(pct) + "%"}</b>`;
      frase = Math.abs(pct) < 5 ? L(`${fmt(u)} views ${em}, igual ao normal do canal nessa idade (${fmt(m)}, a mediana dos ${nR} vídeos anteriores).`, `${fmt(u)} views ${em}, in line with the channel's normal at that age (${fmt(m)}, the median of the ${nR} previous videos).`)
        : L(`${fmt(u)} views ${em}: ${Math.abs(pct)}% ${pct > 0 ? "acima" : "abaixo"} do normal do canal nessa idade, que é ${fmt(m)} (a mediana dos ${nR} vídeos anteriores).`,
          `${fmt(u)} views ${em}: ${Math.abs(pct)}% ${pct > 0 ? "above" : "below"} the channel's normal at that age, which is ${fmt(m)} (the median of the ${nR} previous videos).`);
    } else frase = L("A comparação aparece quando houver pelo menos 3 vídeos anteriores com números nessa idade.", "The comparison shows up once at least 3 previous videos have numbers at this age.");
    if (num && real - lim > 2 && lim < 48) frase += ` <span class="muted">${L(`Os números deste vídeo só foram atualizados até ${idade(lim * HORA)} depois de publicar, por isso a comparação é feita nessa idade.`, `This video's numbers were only updated up to ${idade(lim * HORA)} after publishing, so the comparison uses that age.`)}</span>`;
  }
  let graf = "";
  if (serieU.length >= 2) {
    const W = 640, H = 230, Lm = 70, B = 28, Tp = 14, R = 64, id = "gu" + ++SEQ;
    const ymax = eixoRedondo(Math.max(10, ...serieU.map((p) => p[1]), ...serieM.map((p) => p[1])) * 1.08, 3);
    const X = (h) => Lm + (h / 48) * (W - Lm - R), Y = (v) => H - B - (v / ymax) * (H - B - Tp);
    const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("");
    let g = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".35"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>`;
    for (let i = 0; i <= 3; i++) { const v = (ymax / 3) * i; g += `<line x1="${Lm}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--grade)"/><text x="${Lm - 6}" y="${Y(v) + 4}" text-anchor="end">${fmt(v)}</text>`; }
    for (const h of [0, 12, 24, 36, 48]) g += `<text x="${X(h)}" y="${H - 6}" text-anchor="middle">${h} h</text>`;
    if (num && serieM.length >= 2) { const um = serieM[serieM.length - 1];
      g += `<path d="${path(serieM)}" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4"><title>${t("avg_others")}</title></path><text x="${X(um[0]) + 6}" y="${Y(um[1]) + 4}" class="rot">${L("normal", "normal")}</text>`; }
    const uu = serieU[serieU.length - 1];
    g += `<path d="${path(serieU)}L${X(uu[0]).toFixed(1)},${Y(0)}L${X(0)},${Y(0)}Z" fill="url(#${id})"/>
      <path d="${path(serieU)}" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><title>${esc(ult.v.num + " " + nomeV(ult.v))}</title></path>
      <circle cx="${X(uu[0])}" cy="${Y(uu[1])}" r="5" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"/><text x="${X(uu[0]) + 9}" y="${Y(uu[1]) - 9}" class="rot forte">${esc(ult.v.num)}</text>`;
    graf = `<svg class="chart ultGraf" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L(`Views do ${ult.v.num} nas primeiras 48 horas comparadas com o normal do canal`, `${ult.v.num} views in the first 48 hours compared with the channel's normal`))}">${g}</svg>
      <p class="cap">${num ? L(`Views somadas (${redesTxt}) por horas depois de publicar. Tracejado: o normal do canal (mediana dos ${refSet.length} vídeos anteriores).`, `Summed views (${redesTxt}) by hours after publishing. Dashed: the channel's normal (median of the ${refSet.length} previous videos).`) : L(`Views somadas (${redesTxt}) por horas depois de publicar.`, `Summed views (${redesTxt}) by hours after publishing.`)}</p>`;
  }
  return `<section class="card ultCard tom tomVideo"><h2>${tomIc("sobe")}${L("Último vídeo", "Latest video")}<span class="sp"></span><a class="lk-mais" href="#videos">${L("todos os números", "all numbers")} ${ic("seta")}</a></h2>
    <div class="ultCab"><div class="comCapa">${capa(ult.v)}<div><p class="ultNome"><span class="ultNum">${esc(ult.v.num)}</span> ${esc(nomeV(ult.v))}</p><p class="muted small">${L("publicado há", "published")} ${idade(Date.now() - ult.pub)}${LANG === "pt" ? "" : " ago"}</p></div></div>${num ? `<div class="ultPct">${num}<span>${L("vs o normal", "vs normal")}</span></div>` : ""}</div>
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
  MEMO.clear();
  LINHAS = D.videos.map(linhaVideo);
  PUBDESC = LINHAS.filter((l) => l.pub && l.pub <= Date.now()).sort((a, b) => b.pub - a.pub);
  const pub = LINHAS.filter((l) => (l.pub && l.pub <= Date.now()) || l.views != null).sort((a, b) => (b.pub || 0) - (a.pub || 0) || b.v.num.localeCompare(a.v.num));
  const { alertas, recs } = analisar(LINHAS);
  const COM = prepararComparacao(LINHAS).com;
  const comRet = D.videos.filter((v) => curva(v));
  if (!S.retVideo || !comRet.find((v) => v.num === S.retVideo)) S.retVideo = comRet[comRet.length - 1]?.num || null;
  const corpo = { hoje: () => abaHoje(alertas), producao: () => abaProducao(recs), videos: () => (S.video && LINHAS.some((l) => l.v.num === S.video) ? abaDetalhe(S.video, COM) : abaResultados(pub, pub[0], COM, comRet)), analise: () => abaAnalise(alertas, recs), guia: abaGuia }[S.aba]();
  $("#app").innerHTML = `<div class="shell">${lateral()}<div class="principal">${cabecalho()}<main><p class="dica">${esc(DICA[S.aba][LANG === "pt" ? 0 : 1])}</p>${corpo}</main></div></div>`;
  const mesmaTela = S.telaAnt === location.hash; S.telaAnt = location.hash;
  if (mesmaTela) document.querySelectorAll("details").forEach((d, i) => { if (abertos[i]) d.open = true; });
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
  f.querySelectorAll("[data-en]").forEach((s) => { s.textContent = LANG === "pt" ? s.dataset.pt : s.dataset.en; });
  $("#dLinks").innerHTML = REDES.map((r) => `<label class="w">${L("Link", "Link")} ${NOME[r]}<input name="l_${r}" placeholder="https://"></label>`).join("");
  f.num.value = v.num || prox; f.num.disabled = !!num;
  f.data.value = v.data || ""; f.caso.value = v.caso || v.titulo || ""; f.gancho.value = v.gancho || "";
  f.status.innerHTML = Object.keys(ST).map((k) => `<option value="${k}">${esc(stNome(k))}</option>`).join(""); f.status.value = v.status || "planejado";
  f.duracao.value = v.duracao_s ?? ""; f.nota.value = v.nota || "";
  for (const r of REDES) f["l_" + r].value = v.links?.[r] || "";
  $("#dlg").showModal();
}

// ---------- eventos (delegados: valem para qualquer aba) ----------
let tPer;
// dica dos gráficos: qualquer elemento com data-tip mostra os números ao passar o mouse ou ao receber foco
function dica(alvo, x, y) {
  let tip = document.getElementById("tip");
  if (!tip) { tip = document.createElement("div"); tip.id = "tip"; tip.setAttribute("role", "tooltip"); document.body.appendChild(tip); }
  if (!alvo) { tip.hidden = true; return; }
  tip.innerHTML = alvo.dataset.tip; tip.hidden = false;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 14)) + "px";
  tip.style.top = Math.max(8, y - h - 12) + "px";
}
function ligar() {
  document.addEventListener("pointermove", (e) => { const a = e.target.closest?.("[data-tip]"); if (a || document.getElementById("tip")?.hidden === false) dica(a, e.clientX, e.clientY); });
  document.addEventListener("focusin", (e) => { const a = e.target.closest?.("[data-tip]"); if (a) { const r = a.getBoundingClientRect(); dica(a, r.left + r.width / 2, r.top); } else dica(null); });
  addEventListener("scroll", () => dica(null), { passive: true });
  document.addEventListener("dblclick", (e) => { const tile = e.target.closest("[data-sel]"); if (tile) location.hash = "#video/" + tile.dataset.sel; });
  document.addEventListener("keydown", (e) => { if (e.target.closest?.("a")) return; const tile = (e.key === "Enter" || e.key === " ") && e.target.closest?.("[data-sel]"); if (tile) { e.preventDefault(); S.selVideo = tile.dataset.sel; render(); document.querySelector(`[data-sel="${tile.dataset.sel}"]`)?.focus(); } });
  document.addEventListener("click", (e) => {
    const th = e.target.closest("th[data-k]"); if (th) { S.rankOrd = th.dataset.k; render(); return; }
    const tile = !e.target.closest("a") && e.target.closest("[data-sel]");
    if (tile) { if (S.selVideo !== tile.dataset.sel) { S.selVideo = tile.dataset.sel; render(); } return; }
    const b = e.target.closest("button"); if (!b) return;
    const d = b.dataset;
    if (d.temaOp) { trocarTema(d.temaOp); return; }
    if (d.aprende) { S.rascunho = d.aprende; location.hash = "#guia"; setTimeout(() => { const c = document.querySelector("#fa [name=texto]"); if (c) { c.focus(); c.setSelectionRange(c.value.length, c.value.length); } }, 60); return; }
    if (d.pera) { S.perAna = d.pera; try { localStorage.setItem("periodoAnalise", d.pera); } catch (_) {} render(); document.querySelector(`[data-pera="${d.pera}"]`)?.focus(); return; }
    if (d.per) { S.periodo = d.per; try { localStorage.setItem("periodoHoje", d.per); } catch (_) {} render(); document.querySelector(`[data-per="${d.per}"]`)?.focus(); return; }
    if (d.lang) { if (d.lang !== LANG) { LANG = d.lang; try { localStorage.setItem("lang", LANG); } catch (_) {} document.documentElement.lang = LANG === "pt" ? "pt-BR" : "en"; render(); document.querySelector(`[data-lang="${d.lang}"]`)?.focus(); } return; }
    if (b.id === "novo") abrirVideo(null);
    else if (b.id === "dcan") $("#dlg").close();
    else if (d.ed) abrirVideo(d.ed);
    else if (d.ap) gravar(() => sb.from("videos").update({ status: "aprovado", aprovado_em: new Date().toISOString(), nota: null }).eq("num", d.ap), null, L(`Aprovado! O Claude agenda para ${D.vid[d.ap]?.hora || "12:00"}.`, `Approved! Claude will schedule it for ${D.vid[d.ap]?.hora || "12:00"}.`));
    else if (d.aj) { e.preventDefault(); const tx = $("#faj")?.txt.value.trim(); if (!tx) { $("#faj").txt.focus(); toast(L("Escreva o que mudar", "Write what to change")); return; }
      gravar(() => sb.from("videos").update({ status: "ajuste", nota: tx, ajuste_em: new Date().toISOString() }).eq("num", d.aj), null, L("Ajuste enviado", "Change sent")); }
    else if (d.up || d.dn) { const id = d.up || d.dn, ls = D.ideias.filter((i) => i.status !== "usada").sort((a, b) => (b.prioridade || 0) - (a.prioridade || 0) || (a.criada || "").localeCompare(b.criada || ""));
      const k = ls.findIndex((i) => i.id === id), j = d.up ? k - 1 : k + 1; if (j < 0 || j >= ls.length) return;
      const a = ls[k], o = ls[j], pa = o.prioridade || 0, po = a.prioridade || 0;
      gravar(async () => { const r = await sb.from("ideias").update({ prioridade: pa === po ? pa + (d.up ? 1 : -1) : pa }).eq("id", a.id); if (r.error || pa === po) return r; return sb.from("ideias").update({ prioridade: po }).eq("id", o.id); }, null, ""); }
    else if (d.use) gravar(() => sb.from("ideias").update({ status: "escolhida" }).eq("id", d.use), null, L("O Claude vai encaixar esse caso", "Claude will fit this story in"));
    else if (d.deli) { if (confirm(L("Remover esta ideia?", "Remove this idea?"))) gravar(() => sb.from("ideias").delete().eq("id", d.deli), null, L("Ideia removida", "Idea removed")); }
    else if (d.dela) { if (confirm(L("Remover este aprendizado?", "Remove this learning?"))) gravar(() => sb.from("aprendizados").delete().eq("id", d.dela), null, L("Removido", "Removed")); }
  });
  document.addEventListener("input", (e) => { if (e.target.closest?.("#fa") && e.target.name === "texto") S.rascunho = e.target.value; });
  document.addEventListener("change", (e) => {
    const s = e.target;
    if (s.id === "growRede") { S.growRede = s.value; render(); }
    else if (s.id === "retV") { S.retVideo = s.value; if (S.aba === "videos" && !S.video) S.selVideo = s.value; render(); }
    else if (s.id === "rankRede") { S.rankRede = s.value; render(); }
    else if (s.id === "rankOrd") { S.rankOrd = s.value; render(); }
    else if (s.id === "perIni" || s.id === "perFim") {
      // o Chrome dispara "change" a cada parte da data digitada: espera a pessoa parar antes de redesenhar
      clearTimeout(tPer);
      tPer = setTimeout(() => {
        const v = s.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || +v.slice(0, 4) < 2020) return;
        S[s.id] = v;
        if (s.id === "perFim" && S.perIni && v < S.perIni) S.perIni = v; // "até" antes do "de": o "de" acompanha
        const j = janelaDatas(); S.perIni = j.ini; S.perFim = j.fim;
        try { localStorage.setItem("perIni", j.ini); localStorage.setItem("perFim", j.fim); } catch (_) {}
        render(); document.getElementById(s.id)?.focus();
      }, 900);
    }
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
        if (!p) { p = { rede, post_id: `manual-${num}`, video_num: num, publicado_em: D.vid[num]?.publicado_em || null }; const r = await sb.from("posts").upsert(p); if (r.error) return r; }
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
    else if (f.id === "fa") gravar(() => sb.from("aprendizados").insert({ texto: f.texto.value.trim(), fonte: "Maria Eduarda" }), () => { S.rascunho = null; f.reset(); }, L("Aprendizado salvo", "Learning saved"));
    else if (f.id === "fd") { const num = f.num.value.trim().padStart(3, "0"), caso = f.caso.value.trim() || L("Sem título", "Untitled");
      const links = Object.fromEntries(REDES.map((r) => [r, f["l_" + r].value.trim()]).filter(([, u]) => u));
      const dados = { caso, data: f.data.value || null, gancho: f.gancho.value.trim() || null, status: f.status.value, duracao_s: f.duracao.value === "" ? null : +f.duracao.value, nota: f.nota.value.trim() || null, links };
      gravar(() => editNum ? sb.from("videos").update(dados).eq("num", editNum) : sb.from("videos").insert({ num, titulo: caso, hora: "12:00", formato: "fabula", ...dados }),
        () => $("#dlg").close(), editNum ? L("Vídeo salvo", "Video saved") : L("Vídeo criado", "Video created")); }
  });
}

async function gravar(fn, depois, msg) {
  if (DEMO) { toast(L("Demo: nada é salvo", "Demo: nothing is saved")); depois?.(); return; }
  const r = await fn();
  if (r?.error) { toast(L("Erro: ", "Error: ") + r.error.message); return; }
  if (msg !== "") toast(msg || t("saved_toast")); depois?.(); await atualizar();
}

// ---------- atualização automática ----------
let tAtual = null;
let carregando = false, deNovo = false;
async function atualizar(flash) {
  // uma carga por vez: duas ao mesmo tempo somariam as mesmas leituras novas duas vezes
  if (carregando) { deNovo = true; return; }
  carregando = true;
  try {
    D = indexar(await carregar());
    if (document.activeElement?.closest("form") || $("#dlg")?.open) { cabecalhoDeNovo(); setTimeout(() => atualizar(), 30e3); return; } // não apagar o que ela está digitando
    render();
    if (flash) document.querySelectorAll(".card.novo, .live").forEach((el) => el.classList.add("flash"));
  } catch (e) { console.error(e); toast(L("Erro ao ler os dados: ", "Error loading data: ") + (e.message || e)); }
  finally { carregando = false; if (deNovo) { deNovo = false; atualizar(flash); } }
}
function agendar() { clearTimeout(tAtual); tAtual = setTimeout(() => atualizar(true), 2500); }

async function iniciar() {
  document.documentElement.lang = LANG === "pt" ? "pt-BR" : "en";
  const lerAba = () => { let h = location.hash.slice(1); S.video = null; const mv = h.match(/^video\/(\w+)$/); if (mv) { S.video = mv[1]; h = "videos"; } if (ABA_ANTIGA[h]) { h = ABA_ANTIGA[h]; history.replaceState(null, "", "#" + h); } S.aba = ABAS.some(([id]) => id === h) ? h : "hoje"; };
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
