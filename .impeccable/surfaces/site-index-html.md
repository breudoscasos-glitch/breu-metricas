---
version: 2
slug: "site-index-html"
primary_target: "site/index.html"
related_targets: ["site/app.js"]
---

Scope: site/index.html + site/app.js (5 abas: Hoje, Produção, Vídeos, Análise, Guia). Mode: Operate.
Audience/job: dona do canal decide (aprova/ajusta) e entende os números em segundos, no notebook e no celular.

## Direction contract
THESIS: uma "central de comando" do canal: o dia resumido em uma frase e o que precisa dela em destaque no topo, com gráficos bonitos e bem organizados (nada repetido entre abas), em vez de um mural de gráficos soltos. Simplificar é organizar, não empobrecer: os gráficos ficam.
OWN-WORLD: só tema escuro, com 4 temas que a pessoa escolhe na barra lateral (salvo no aparelho, em localStorage "temaPainel"): Breu (padrão: preto #151515, cards #1c1c1c, rosa #e9b7d3), Ametista (roxo #17131d, lavanda #c4b0ff), Lua (azul-noite #121620, amarelo #e8d47a), Musgo (verde #121914, champanhe #ecd59a). Cada tema é um bloco [data-tema="x"] no <html>; o Breu é o :root. Sempre usar as variáveis CSS, nunca cor solta. Cada rede tem cor fixa em todos os temas (TikTok #21a5b4, YouTube #e8455f, Instagram #d68a22) e aparece com o logo oficial (Simple Icons). Status são ponto + texto, nunca só cor; verde/vermelho/âmbar/azul são reservados para status. Botões chapados, sem glow nem sombras; raio 14px nos cards e 8px nos controles. Títulos em Bricolage Grotesque; corpo no sans do sistema; números tabulares. Sem emojis na interface: ícones SVG de traço.
TONS POR ASSUNTO: cada card tem a cor do que trata, com um selo de ícone ao lado do título, um brilho leve no canto e a borda tingida. Classes: `tom tomVideo` (vídeo e ação, cor do tema), `tom tomAgenda` (datas), `tom tomIdeia` (ideias), `tom tomAnalise` (análise e números); o selo é `tomIc(icone)` no app.js. As cores ficam nas variáveis --tomVideo/--tomAgenda/--tomIdeia/--tomAnalise de cada tema, escolhidas para não repetir a cor de destaque do tema nem as cores das redes. Card novo deve receber um desses tons (cards das redes usam a cor da rede).
STORY: ela abre o Hoje, lê o resumo, vê o que precisa dela, confere as redes; vai na Produção para aprovar ou pedir ajuste no próximo vídeo, ver a semana e as ideias; abre Vídeos para os números de cada vídeo; Análise para o que funcionou e as metas; Guia para o que cada número quer dizer.
FIRST VIEWPORT (Hoje): barra lateral escura com as 5 abas, contador na Produção e, embaixo, Tema (4 bolinhas) e Idioma (PT|EN); no topo, data por extenso + "ao vivo · última coleta" (sem saudação); seletor de período (último vídeo, 24 h padrão, 7 dias, 30 dias, total, datas escolhidas a partir da primeira coleta); primeira fila: Resumo do dia (frase grande com o ícone da rede no texto + frase de apoio) e Precisa de você (lista com contador, cada item diz para qual aba leva); depois 3 cards de rede com área em degradê + donut; embaixo, Último vídeo (primeiras 48 h contra a média) e Views por vídeo (barras).
ABAS: Hoje (resumo, pendências, redes); Produção (próximo vídeo com aprovação, 3 mudanças, semana, agenda, ideias); Vídeos (galeria com capa de cada vídeo: um clique troca os gráficos de crescimento com faixa típica e retenção, duplo clique ou "Ver detalhes" abre a página #video/NNN; ranking; ferramentas); Análise (mudanças, alertas, "O que funciona" com melhor vídeo e comparações por característica em frase simples, variáveis de produção, metas); Guia. Links antigos #agenda, #ideias e #resultados redirecionam.
MOBILE (390 px): navegação de 5 abas embaixo; cards de rede viram carrossel horizontal; nada passa da largura da tela.
FORM: pinned pela usuária. Redesign de 2026-12 feito com o Michel, em fases (REDESIGN.md no computador dele). Fases 3 e 4 (Produção visual com capas, fila em colunas e semana; Vídeos com página de detalhe) feitas; a Fase 5 reorganiza Análise e Guia.
FINISH: testar desktop e celular (390 px), os 4 temas e PT/EN antes de publicar.
