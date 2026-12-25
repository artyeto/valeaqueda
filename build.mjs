/* Vale a queda? Gerador do site publicado.
   Lê ./src (página, motor e catálogo de praias), puxa a previsão do momento e escreve ./site:
   uma página por praia já com a previsão escrita no HTML, pra buscadores e IAs lerem sem rodar JavaScript.
   Uso: node build.mjs            (puxa a previsão ao vivo)
        node build.mjs --origem https://outro.endereco   (troca o endereço das URLs canônicas) */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(RAIZ, "src"), EST = path.join(RAIZ, "estatico"), OUT = path.join(RAIZ, "site");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const ORIGEM = (arg("--origem") || "https://valeaqueda.com.br").replace(/\/$/, "");
const NOME = "Vale a queda?";
const ler = f => fs.readFileSync(path.join(SRC, f), "utf8");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const espera = ms => new Promise(r => setTimeout(r, ms));

/* ---------- 1. fontes: a página-modelo vira folha de estilo + script de páginas ---------- */
const modelo = ler("pagina.html");
const css = modelo.match(/<style>([\s\S]*?)<\/style>/)[1].trim();
const scripts = [...modelo.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1].trim());
if (scripts.length < 2) throw new Error("pagina.html: esperava o script de largura e o script das páginas");
const jsPaginas = scripts.join("\n");
const fontes = (modelo.match(/<link href="https:\/\/fonts\.googleapis\.com\/css2[^>]+>/) || [""])[0];
const jsEngine = ler("engine.js"), jsUi = ler("ui.js"), jsNews = ler("news.js");

const cat = JSON.parse(ler("picos.json")).map(p => Object.assign({}, p, { url: "/previsao/" + p.slug + "/" }));
const PADRAO_IDS = ["camburi", "maresias", "juquehy", "itamambuca"];

/* ---------- 2. roda o motor do site aqui dentro, com um navegador de mentira ---------- */
const g = globalThis;
const def = (k, v) => Object.defineProperty(g, k, { value: v, writable: true, configurable: true });
def("window", g); def("self", g);
def("location", { hash: "", hostname: new URL(ORIGEM).hostname, href: ORIGEM + "/" });
def("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });
def("addEventListener", () => {}); def("innerWidth", 390);
def("document", { addEventListener() {}, getElementById: () => null, documentElement: { dataset: {} }, activeElement: null, fonts: null });
g.TDO_CAT = cat;
g.TDO_BOOT = { rota: "home" };
vm.runInThisContext(jsNews, { filename: "news.js" });
vm.runInThisContext(jsEngine, { filename: "engine.js" });
vm.runInThisContext(jsUi, { filename: "ui.js" });
const T = g.TDO;
let P = null;
T.ui.montar = c => { P = c; };
vm.runInThisContext(jsPaginas, { filename: "paginas.js" });
if (!P || !P.home || !P.check || !P.partes) throw new Error("o script das páginas não entregou home/check/partes");

/* ---------- 3. previsão do momento pra todas as praias do catálogo ---------- */
const picoDe = id => T.PADRAO.find(p => p.id === id) || cat.find(p => p.id === id);
const lista = cat.map(c => picoDe(c.id));
for (let i = 0; i < lista.length; i += 8) {
  const lote = lista.slice(i, i + 8);
  let ok = false;
  for (let t = 0; t < 4 && !ok; t++) {
    try { await T.prever(lote); ok = true; } catch (e) { console.warn("previsão falhou, tentando de novo:", e.message); await espera(3000 * (t + 1)); }
  }
  if (!ok) throw new Error("não consegui puxar a previsão; o site anterior fica no ar");
  await espera(600);
}
const semDado = lista.filter(p => !T.dados[p.id]);
if (semDado.length) throw new Error("sem previsão de mar pra: " + semDado.map(p => p.nome).join(", "));

function relogio(tz) {
  const f = new Intl.DateTimeFormat("sv-SE", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false });
  const p = f.formatToParts(new Date()), v = t => p.find(x => x.type === t).value;
  return `${v("year")}-${v("month")}-${v("day")}T${v("hour") === "24" ? "00" : v("hour")}:${v("minute")}`;
}
const arred = a => a.map(v => (typeof v === "number" ? Math.round(v * 100) / 100 : v));
const retrato = {};
for (const p of lista) {
  const d = T.dados[p.id];
  retrato[p.id] = { tempo: d.tempo, tz: d.tz, em: relogio(d.tz), hs: arred(d.hs), dir: arred(d.dir), per: arred(d.per), sst: arred(d.sst), ws: arred(d.ws), wd: arred(d.wd), gust: arred(d.gust), temp: arred(d.temp), code: d.code, nasce: d.nasce, poe: d.poe };
  T.dados[p.id] = Object.assign({ vivo: false }, retrato[p.id]);   // a página nasce igual ao que o navegador desenha primeiro
}
const jsDados = ids => `(function(){var S=window.TDO_SNAP=window.TDO_SNAP||{};S.picos=Object.assign(S.picos||{},${JSON.stringify(Object.fromEntries(ids.map(id => [id, retrato[id]])))});})();`;

/* As melhores do Brasil agora: a página só carrega a previsão de poucas praias, então a nota de todas as praias do catálogo
   sai pronta daqui, por nível, pra hora de agora e as próximas (o site é refeito a cada 3 horas; a janela cobre um atraso).
   Cada hora guarda [nota, aviso, q]: q 0 é a própria hora, 1 a melhor de hoje, 2 a melhor de amanhã.
   h0 é a hora de agora contada desde 1970 (igual em qualquer fuso), pro navegador achar a hora certa na lista. */
const HORAS_TOP = 8, H0 = Math.floor(Date.now() / 3600000);
const horaLocal = tz => {
  const f = new Intl.DateTimeFormat("sv-SE", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false });
  const p = f.formatToParts(new Date(H0 * 3600000)), v = t => p.find(x => x.type === t).value;
  return `${v("year")}-${v("month")}-${v("day")}T${v("hour") === "24" ? "00" : v("hour")}:00`;
};
const top = { h0: H0, horas: HORAS_TOP, picos: {} };
for (const p of lista) {
  const d = T.dados[p.id], i0 = d.tempo.indexOf(horaLocal(d.tz));
  if (i0 < 0) continue;
  top.picos[p.id] = Object.fromEntries(Object.keys(T.NIVEIS).map(nv => [nv, Array.from({ length: HORAS_TOP }, (_, k) => {
    if (i0 + k >= d.tempo.length) return null;
    const { e, q } = T.naHora(p, nv, i0 + k);   // a mesma escolha da página da praia: de noite vale a melhor hora de amanhã
    return [Math.round(e.nota * 100) / 100, e.flag || 0, q];
  })]));
}
g.TDO_TOP = top;   // as páginas geradas aqui já nascem com a faixa das melhores
/* O cartaz da home destaca a melhor praia do Brasil. Pra desenhar, o navegador precisa da previsão inteira dela,
   então vai junto com a home a previsão de quem lidera em qualquer nível, em qualquer hora da janela. */
const lideres = new Set();
for (const nv of Object.keys(T.NIVEIS)) for (let k = 0; k < HORAS_TOP; k++) {
  let m = null;
  for (const p of lista) { const c = top.picos[p.id] && top.picos[p.id][nv][k]; if (c && (!m || c[0] > m.nota)) m = { id: p.id, nota: c[0] }; }
  if (m && !PADRAO_IDS.includes(m.id)) lideres.add(m.id);
}

/* ---------- 4. saída ---------- */
if (fs.existsSync(OUT)) for (const f of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, f), { recursive: true, force: true });   // esvazia sem apagar a pasta: pode ter um servidor local apontado pra ela
const grava = (rel, txt) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, txt); };
const marca = txt => crypto.createHash("sha1").update(txt).digest("hex").slice(0, 8);
const jsPicos = "window.TDO_CAT=" + JSON.stringify(cat.map(({ id, nome, cidade, uf, lat, lon, face, auto, url }) => ({ id, nome, cidade, uf, lat, lon, face, auto: !!auto, url }))) + ";";
const V = { css: marca(css), picos: marca(jsPicos), news: marca(jsNews), engine: marca(jsEngine), ui: marca(jsUi), paginas: marca(jsPaginas) };
grava("estilo.css", css); grava("picos.js", jsPicos); grava("news.js", jsNews); grava("engine.js", jsEngine); grava("ui.js", jsUi); grava("paginas.js", jsPaginas);
grava("dados/base.js", jsDados(PADRAO_IDS) + "window.TDO_TOP=" + JSON.stringify(top) + ";");
for (const c of cat) if (!PADRAO_IDS.includes(c.id)) grava(`dados/${c.id}.js`, jsDados([c.id]));
if (fs.existsSync(EST)) for (const f of fs.readdirSync(EST)) fs.copyFileSync(path.join(EST, f), path.join(OUT, f));
const temOg = fs.existsSync(path.join(EST, "og.png"));

const AGORA = new Date().toISOString();
const SITE_ID = ORIGEM + "/#site", ORG_ID = ORIGEM + "/#org";
const baseLd = [
  { "@type": "WebSite", "@id": SITE_ID, url: ORIGEM + "/", name: NOME, alternateName: "Vale a queda", inLanguage: "pt-BR", description: T.copy.tagline + " " + T.copy.projeto, publisher: { "@id": ORG_ID } },
  { "@type": "Organization", "@id": ORG_ID, name: NOME, url: ORIGEM + "/", logo: ORIGEM + "/icone-512.png" }
];

function pagina({ rel, rota, boot, titulo, desc, corpo, ld, indexar = true, dados = [], app = true }) {
  const url = ORIGEM + "/" + rel.replace(/index\.html$/, "");
  const html = `<!DOCTYPE html>
<html lang="pt-BR"${rota ? ` data-rota="${rota}"` : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${indexar ? "index,follow,max-image-preview:large,max-snippet:-1" : "noindex,follow"}">
${indexar ? `<link rel="canonical" href="${url}">` : ""}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(NOME)}">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
${temOg ? `<meta property="og:image" content="${ORIGEM}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Cartaz do Vale a queda?: sol âmbar e onda ciano impressos em papel claro">
<meta name="twitter:card" content="summary_large_image">` : `<meta name="twitter:card" content="summary">`}
<meta name="theme-color" content="#f7f7f2">
<meta name="color-scheme" content="light">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${fontes}
${app ? `<link rel="preconnect" href="https://marine-api.open-meteo.com" crossorigin>
<link rel="preconnect" href="https://api.open-meteo.com" crossorigin>` : ""}
<link rel="stylesheet" href="/estilo.css?v=${V.css}">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": baseLd.concat(ld || []) }).replace(/</g, "\\u003c")}</script>
</head>
<body>
<div id="app">${corpo}</div>
${app ? `<script>window.TDO_BOOT=${JSON.stringify(boot)}</script>
<script src="/picos.js?v=${V.picos}"></script>
<script src="/dados/base.js?v=${marca(AGORA)}"></script>
${dados.map(id => `<script src="/dados/${id}.js?v=${marca(AGORA)}"></script>`).join("\n")}
<script src="/news.js?v=${V.news}"></script>
<script src="/engine.js?v=${V.engine}"></script>
<script src="/ui.js?v=${V.ui}"></script>
<script src="/paginas.js?v=${V.paginas}"></script>` : ""}
</body>
</html>
`;
  grava(rel, html);
  return { url, indexar };
}

function desenha(rota, picoId) {
  g.TDO_BOOT = picoId ? { rota, pico: picoId } : { rota };
  if (picoId) T.estado.pico = picoId; else T.estado.pico = "camburi";
  T.estado.dia = null; T.estado.hora = null; T.estado.nivel = "inter";
  g.document.documentElement.dataset = {};
  return P[rota](T);
}
const mapaUrls = [];

/* home */
mapaUrls.push(pagina({
  rel: "index.html", rota: "home", boot: { rota: "home" },
  titulo: `${NOME} Previsão de ondas e surf em português de surfista`,
  desc: "Tem onda hoje? O Vale a queda? traduz a previsão de surf em veredito direto: vai ou não vai, tamanho da onda, vento terral ou maral, hora a hora e 10 dias, praia por praia.",
  corpo: desenha("home"), dados: [...lideres],
  ld: [{ "@type": "WebPage", "@id": ORIGEM + "/", url: ORIGEM + "/", name: `${NOME} Previsão de ondas e surf em português de surfista`, isPartOf: { "@id": SITE_ID }, inLanguage: "pt-BR", dateModified: AGORA },
       { "@type": "ItemList", name: "Previsão de ondas por praia", itemListElement: cat.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.nome + ", " + c.cidade, url: ORIGEM + c.url })) }]
}));

/* uma página por praia */
for (const c of cat) {
  const p = picoDe(c.id), curto = T.u.curto(p.nome), url = ORIGEM + c.url;
  const titulo = `Previsão de ondas em ${curto} (${c.cidade}) hoje | ${NOME}`;
  const desc = `Tem onda em ${curto} hoje? Previsão de surf pra ${p.nome}, em ${c.cidade}: veredito direto, tamanho da onda, vento terral ou maral, hora a hora e os próximos 10 dias.`;
  mapaUrls.push(pagina({
    rel: `previsao/${c.slug}/index.html`, rota: "check", boot: { rota: "check", pico: c.id }, titulo, desc,
    corpo: desenha("check", c.id), dados: PADRAO_IDS.includes(c.id) ? [] : [c.id],
    ld: [
      { "@type": "WebPage", "@id": url, url, name: titulo, description: desc, isPartOf: { "@id": SITE_ID }, inLanguage: "pt-BR", dateModified: AGORA, about: { "@id": url + "#praia" }, breadcrumb: { "@id": url + "#trilha" } },
      { "@type": "Beach", "@id": url + "#praia", name: /^pra/i.test(p.nome) ? p.nome : "Praia de " + p.nome, address: { "@type": "PostalAddress", addressLocality: c.cidade.replace(/,\s*[A-Z]{2}$/, ""), addressRegion: c.uf, addressCountry: "BR" }, geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lon } },
      { "@type": "BreadcrumbList", "@id": url + "#trilha", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: ORIGEM + "/" },
        { "@type": "ListItem", position: 2, name: "Previsão por praia", item: ORIGEM + "/previsao/" },
        { "@type": "ListItem", position: 3, name: curto, item: url }] },
      { "@type": "FAQPage", "@id": url + "#duvidas", mainEntity: T.faq(p).map(x => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) }
    ]
  }));
}

/* wavecheck da praia que a pessoa salvou: ferramenta, não entra no índice */
pagina({ rel: "wavecheck/index.html", rota: "check", boot: { rota: "check" }, indexar: false,
  titulo: `Wavecheck | ${NOME}`, desc: "O check da sua praia: veredito de agora, hora a hora e os próximos dias.", corpo: desenha("check", "camburi") });

/* índice de praias e página de erro: HTML puro, sem o aplicativo */
g.TDO_BOOT = { rota: "lista" };
const casca = (miolo, rota = "lista") => P.partes.topo(rota) + `<main>${miolo}</main>` + P.partes.rodape("Vale a queda? Previsão de surf em português de surfista.");
mapaUrls.push(pagina({
  rel: "previsao/index.html", app: false,
  titulo: `Previsão de ondas por praia | ${NOME}`,
  desc: `Previsão de surf praia por praia: ${cat.length} picos do Brasil com veredito direto, vento certo pra cada praia, hora a hora e 10 dias.`,
  corpo: casca(`<section class="folha"><h1>Previsão por praia</h1><p>Escolhe o pico. Cada página abre com o veredito de agora, o hora a hora e os próximos dias, e explica qual vento e qual ondulação funcionam ali.</p>${P.partes.lista()}<p style="margin-top:18px">Não achou a sua? Na <a class="link" href="/#wavecheck">página inicial</a> dá pra buscar qualquer praia do Brasil.</p></section>`),
  ld: [{ "@type": "CollectionPage", "@id": ORIGEM + "/previsao/", url: ORIGEM + "/previsao/", name: "Previsão de ondas por praia", isPartOf: { "@id": SITE_ID }, inLanguage: "pt-BR" }]
}));
/* guia de pranchas: texto e desenhos vêm de src/pranchas.mjs */
const { pranchasHTML, PRANCHAS_FAQ } = await import(pathToFileURL(path.join(SRC, "pranchas.mjs")).href);
{
  const url = ORIGEM + "/pranchas/", titulo = `Pranchas de surf: como montar o quiver, medidas, rabetas e quilhas | ${NOME}`;
  const desc = "Guia de pranchas com desenhos: como montar o quiver, o que significam comprimento, largura, espessura e volume, pra que serve cada rabeta e quando usar 3, 4 ou 5 quilhas.";
  mapaUrls.push(pagina({
    rel: "pranchas/index.html", app: false, titulo, desc, corpo: casca(pranchasHTML(), "pranchas"),
    ld: [
      { "@type": "Article", "@id": url + "#guia", headline: "Pranchas: como montar o seu quiver", description: desc, url, inLanguage: "pt-BR", dateModified: AGORA, isPartOf: { "@id": SITE_ID }, publisher: { "@id": ORG_ID }, author: { "@id": ORG_ID }, mainEntityOfPage: url },
      { "@type": "BreadcrumbList", "@id": url + "#trilha", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: ORIGEM + "/" },
        { "@type": "ListItem", position: 2, name: "Pranchas", item: url }] },
      { "@type": "FAQPage", "@id": url + "#duvidas", mainEntity: PRANCHAS_FAQ.map(x => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })) }
    ]
  }));
}
pagina({ rel: "404.html", app: false, indexar: false, titulo: `Página não encontrada | ${NOME}`, desc: "Esse endereço não existe no Vale a queda?.",
  corpo: casca(`<section class="folha"><h1>Essa página não existe</h1><p>O endereço pode ter mudado ou sido digitado errado.</p><a class="placa" href="/">Voltar pro início</a> <a class="placa clara" href="/previsao/">Ver as praias</a></section>`) });

/* robots, sitemap e o resumo pra IAs */
grava("robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${ORIGEM}/sitemap.xml\n`);
grava("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${mapaUrls.filter(u => u.indexar).map(u => `  <url><loc>${u.url}</loc><lastmod>${AGORA.slice(0, 10)}</lastmod></url>`).join("\n")}\n</urlset>\n`);
grava("llms.txt", `# ${NOME}

> Previsão de surf do Brasil em português de surfista. Em vez de gráficos, cada praia recebe um veredito direto (por exemplo "Vale a queda", "Dá pra brincar", "Flat"), o tamanho da onda comparado ao corpo, o tipo de vento (terral ou maral) calculado pela direção de cada praia, o hora a hora do dia e os próximos 10 dias.

Os dados de onda, swell, vento e temperatura vêm dos modelos abertos do Open-Meteo. As páginas são regeneradas várias vezes por dia e atualizam ao vivo quando abertas no navegador. O tamanho na arrebentação é uma estimativa e não substitui olhar o mar.

## Páginas principais

- [Início](${ORIGEM}/): o que é o projeto, ranking das praias agora, notícias de surf com fonte e dicionário (terral, maral, swell, período)
- [Previsão por praia](${ORIGEM}/previsao/): lista de todas as praias com página própria
- [Pranchas](${ORIGEM}/pranchas/): guia de pranchas com desenhos (como montar o quiver, medidas, volume, rabetas, quilhas e quando usar 3, 4 ou 5 quilhas)

## Previsão por praia

${cat.map(c => `- [${c.nome}, ${c.cidade}](${ORIGEM}${c.url}): previsão de ondas, melhor vento e ondulação que entra`).join("\n")}
`);
grava(".nojekyll", "");
console.log(`site gerado em ${OUT}: ${mapaUrls.length} páginas no sitemap, ${cat.length} praias, origem ${ORIGEM}`);
