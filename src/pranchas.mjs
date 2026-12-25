/* Vale a queda? Guia de pranchas (/pranchas/): texto e desenhos.
   Página estática: o build.mjs importa este arquivo e escreve o HTML; nada daqui vai pro navegador como script.
   Os desenhos são SVG gerados aqui, nas tintas do cartaz (preto, ciano e âmbar). As classes .i-* ficam em src/pagina.html.
   O conteúdo é ponto de partida, não regra: as faixas de medida e de volume são as mais usadas, e o texto diz isso. */

const r = v => Math.round(v * 10) / 10;

/* Contorno de uma prancha vista de cima, com o bico em (0,0) e a rabeta em (0,L).
   W = meia largura no ponto mais largo, que fica a p do bico; n = 0 bico fino … 1 bico redondo; t = meia largura da rabeta em fração de W. */
function forma({ L, W, p = .47, n = .2, t = .5, rabeta = "squash" }) {
  const yw = L * p, tw = W * t, cauda = L - yw, canto = Math.min(7, tw * .6);
  const c1 = [W * (.3 + .62 * n), yw * .2 * (1 - n)], c2 = [W, yw * (.62 - .3 * n)], meio = [W, yw];
  let d1 = [W, yw + cauda * .5], d2 = [tw + (W - tw) * .5, L - cauda * .1], fim, tail;
  if (rabeta === "pin") { d2 = [W * .4, L - cauda * .2]; fim = [0, L]; tail = ""; }
  else if (rabeta === "redonda") { d1 = [W, yw + cauda * .55]; d2 = [W * (.3 + t * .6), L]; fim = [0, L]; tail = ""; }   // a borda chega no fim já deitada: curva contínua, sem canto
  else if (rabeta === "swallow") { fim = [tw, L]; tail = `L0 ${r(L - tw * .95)}L${r(-tw)} ${r(L)}`; }
  else if (rabeta === "quadrada") { fim = [tw, L]; tail = `L${r(-tw)} ${r(L)}`; }
  else { fim = [tw, L - 5]; tail = `Q${r(tw)} ${r(L)} ${r(tw - canto)} ${r(L)}L${r(-tw + canto)} ${r(L)}Q${r(-tw)} ${r(L)} ${r(-tw)} ${r(L - 5)}`; }
  const D = a => r(a[0]) + " " + r(a[1]), E = a => r(-a[0]) + " " + r(a[1]);
  return `M0 0C${D(c1)} ${D(c2)} ${D(meio)}C${D(d1)} ${D(d2)} ${D(fim)}${tail}C${E(d2)} ${E(d1)} ${E(meio)}C${E(c2)} ${E(c1)} 0 0Z`;
}
// a prancha impressa: a sombra ciano deslocada (como o título do cartaz) e o contorno preto por cima
const impressa = (d, extra = "") => `<path class="i-c" d="${d}" transform="translate(5 5)"/><path class="i-p" d="${d}"/>${extra}`;
// linha de cota com um tracinho em cada ponta
const cota = (x1, y1, x2, y2) => {
  const v = x1 === x2, a = 5;
  return `<path class="i-l" d="M${x1} ${y1}L${x2} ${y2}M${v ? x1 - a : x1} ${v ? y1 : y1 - a}L${v ? x1 + a : x1} ${v ? y1 : y1 + a}M${v ? x2 - a : x2} ${v ? y2 : y2 - a}L${v ? x2 + a : x2} ${v ? y2 : y2 + a}"/>`;
};

/* ---------- os tipos de prancha ---------- */
const TIPOS = [
  { nome: "Softboard", med: `7'0" a 9'0"`, txt: "De espuma, larga e grossa. Pra aprender e pra brincar no mar pequeno sem medo da prancha.", f: { L: 96, W: 11.3, p: .47, n: .9, t: .62 } },
  { nome: "Long", med: `9'0" pra cima`, txt: "Rema fácil e entra na onda cedo. Mar pequeno e cheio, do joelho ao peito, e surfe de linha, andando na prancha.", f: { L: 108, W: 11.5, p: .48, n: .95, t: .6 } },
  { nome: "Fun ou evolution", med: `6'8" a 8'0"`, txt: "Meio-termo entre o long e a pranchinha. Boa segunda prancha de quem saiu da espuma.", f: { L: 90, W: 10.75, p: .46, n: .6, t: .5 } },
  { nome: "Fish", med: `5'2" a 6'0"`, txt: "Curta, larga, reta e de rabeta swallow. Voa em onda fraca e gorda, da cintura ao peito.", f: { L: 66, W: 10.5, p: .42, n: .5, t: .64, rabeta: "swallow" } },
  { nome: "Pranchinha", med: `5'6" a 6'4"`, txt: "A de manobra. Pede onda com força, do peito pra cima, e um surfista que já pega onda com facilidade.", f: { L: 70, W: 9.4, p: .47, n: .12, t: .5 } },
  { nome: "Step-up", med: `6'2" a 7'0"`, txt: "Pranchinha esticada, com mais curva e rabeta redonda ou pin. Pro dia que passa da cabeça e a de todo dia não segura.", f: { L: 78, W: 9.3, p: .47, n: .08, t: .34, rabeta: "redonda" } },
  { nome: "Gun", med: `7'0" pra cima`, txt: "Comprida, estreita e de rabeta pin. Feita pra remar e segurar em onda grande. Não é prancha de fim de semana.", f: { L: 96, W: 9.7, p: .45, n: .05, rabeta: "pin" } }
];
function figuraQuiver() {
  const E = 2.1, passo = 400 / TIPOS.length, chao = 252;   // E = px por polegada: as pranchas saem na proporção certa entre si
  const pranchas = TIPOS.map((t, i) => {
    const L = t.f.L * E, d = forma({ ...t.f, L, W: t.f.W * E }), x = r(passo * (i + .5));
    return `<g transform="translate(${x} ${r(chao - L)})">${impressa(d, `<path class="i-d" d="M0 ${r(L * .05)}V${r(L * .94)}"/>`)}</g><text class="i-n" x="${x}" y="${chao + 26}">${i + 1}</text>`;
  }).join("");
  return `<svg viewBox="0 0 400 286" role="img" aria-label="Sete pranchas em pé, lado a lado, na proporção de tamanho entre elas: softboard, long, fun, fish, pranchinha, step-up e gun"><path class="i-l" d="M4 ${chao + 3}H396" style="stroke-width:2"/>${pranchas}</svg>`;
}

/* ---------- as medidas ---------- */
function figuraMedidas() {
  const L = 400, W = 58, d = forma({ L, W, p: .47, n: .12, t: .5 });
  const quilhas = `<path class="i-d" d="M33 322L37 346M-33 322L-37 346M0 366V388" style="stroke-width:5;stroke-dasharray:none;opacity:.55;stroke-linecap:round"/>`;
  const guia = (x, y, txt) => `<path class="i-l" d="M${x} ${y}H96"/><text class="i-t" x="102" y="${y + 4.5}">${txt}</text>`;
  return `<svg viewBox="0 0 340 462" role="img" aria-label="Prancha vista de cima com as medidas marcadas: comprimento do bico à rabeta, largura no ponto mais largo, e os nomes bico, borda, quilhas e rabeta">
  <g transform="translate(150 30)">${impressa(d, `<path class="i-d" d="M0 22V378"/>` + quilhas)}
    ${cota(-90, 0, -90, L)}<text class="i-t" transform="translate(-100 ${L / 2}) rotate(-90)" text-anchor="middle">Comprimento</text>
    ${cota(-W, 188, W, 188)}<text class="i-t i-th" x="0" y="177" text-anchor="middle">Largura</text>
    ${guia(5, 14, "Bico")}${guia(54, 120, "Borda")}${guia(39, 334, "Quilhas")}${guia(27, 394, "Rabeta")}
  </g></svg>`;
}
function figuraPerfil() {
  return `<svg viewBox="-10 30 372 86" role="img" aria-label="Prancha vista de lado: a espessura no meio e o rocker, que é o quanto o bico e a rabeta sobem em relação a uma linha reta">
  <path class="i-c" d="M12.8 44C88 84 200 98 339 76L339 68C240 64 104 60 12.8 44Z" transform="translate(4 4)"/>
  <path class="i-p" d="M12.8 44C88 84 200 98 339 76L339 68C240 64 104 60 12.8 44Z"/>
  <path class="i-d" d="M2 88H350"/>
  ${cota(157, 59.6, 157, 84)}<text class="i-t" x="157" y="50" text-anchor="middle">Espessura</text>
  ${cota(2, 44, 2, 88)}<text class="i-t" x="12" y="108">Rocker do bico</text>
  ${cota(350, 76, 350, 88)}<text class="i-t" x="350" y="108" text-anchor="end">Rocker da rabeta</text></svg>`;
}

/* ---------- rabetas e jogos de quilha: o mesmo recorte da parte de trás da prancha ---------- */
const TRAS = { L: 300, W: 62, p: .47, n: .12 };
const recorte = (rabeta, t, extra = "") => `<svg viewBox="-78 180 156 130" aria-hidden="true">${impressa(forma({ ...TRAS, rabeta, t }), extra)}</svg>`;
const RABETAS = [
  { nome: "Squash", sub: "a mais comum", rabeta: "squash", t: .5, txt: "Quadrada com os cantos arredondados. Solta nas manobras e ainda segura bem. Vai em quase todo mar: é a escolha segura pra prancha de todo dia." },
  { nome: "Quadrada", sub: "square", rabeta: "quadrada", t: .55, txt: "Cantos vivos e bastante área. Dá sustentação e vira curto em onda pequena, mas solta de repente em onda forte." },
  { nome: "Redonda", sub: "round", rabeta: "redonda", t: .36, txt: "Curva contínua, sem canto. Curvas mais longas e ligadas, e mais aderência em onda cavada e com força. Comum em step-up." },
  { nome: "Pin", sub: "em ponta", rabeta: "pin", t: 0, txt: "Menos área, máxima aderência: segura a linha em onda grande e em tubo. Vira com mais esforço. É a rabeta da gun." },
  { nome: "Swallow", sub: "andorinha", rabeta: "swallow", t: .6, txt: "Duas pontas com um recorte no meio. Tem área de rabeta larga pra correr em onda fraca, e cada ponta segura como uma pin na curva. É a rabeta da fish." }
];
const q = d => `<path class="i-q" d="${d}"/>`;                                           // quilha vista por baixo
const copinho = d => `<path class="i-q" d="${d}" style="stroke-width:9"/><path class="i-s" d="${d}"/>`;   // encaixe vazio
const par = (x1, y1, x2, y2) => `M${x1} ${y1}L${x2} ${y2}M${-x1} ${y1}L${-x2} ${y2}`;
const JOGOS = [
  { n: "1", nome: "Monoquilha", sub: "single", rabeta: "squash", t: .5, des: q("M0 246V286"), txt: "Uma quilha grande no meio. Surfe de linha, com curvas longas e suaves. Clássica de long e de prancha retrô." },
  { n: "2", nome: "Biquilha", sub: "twin", rabeta: "swallow", t: .6, des: q(par(38, 236, 43, 266)), txt: "Duas quilhas maiores perto das bordas, sem a do meio. Rápida e solta, escorrega na saída da manobra. Clássica de fish, em onda pequena e média." },
  { n: "3", nome: "Triquilha", sub: "thruster", rabeta: "squash", t: .5, des: q(par(37, 238, 41, 262) + "M0 270V290"), txt: "Duas laterais e uma central do mesmo tamanho. A do meio dá controle e apoio pra virar. É a mais usada porque funciona em quase todo mar: na dúvida, começa por ela." },
  { n: "4", nome: "Quadriquilha", sub: "quad", rabeta: "squash", t: .5, des: q(par(39, 234, 43, 256) + par(28, 264, 31, 284)), txt: "Duas de cada lado, sem a central. Sem quilha freando no meio, corre mais; com duas na borda, segura na parede. Boa em onda cavada e tubo, e em onda fraca que pede velocidade. Gira menos no próprio eixo que a triquilha." },
  { n: "5", nome: "Cinco copinhos", sub: "five-fin", rabeta: "squash", t: .5, des: copinho(par(39, 234, 43, 256) + par(28, 264, 31, 284) + "M0 274V292"), txt: "Não é pra usar as cinco: é a prancha que aceita os dois jogos. Monta como triquilha no dia de manobra e como quadriquilha no dia de correr. Tem quem use quadri com uma quilhinha pequena no meio pra ganhar controle." }
];

/* ---------- a quilha ---------- */
function figuraQuilha() {
  const d = "M110 48C146 108 204 176 272 194C287 198 290 213 276 210C246 204 224 128 230 48Z";
  return `<svg viewBox="0 0 360 244" role="img" aria-label="Quilha vista de lado, presa embaixo da prancha, com três medidas marcadas: base, altura e inclinação">
  <rect class="i-p" x="10" y="34" width="340" height="14"/>
  <path class="i-c" d="${d}" transform="translate(5 5)"/><path class="i-a" d="${d}"/>
  ${cota(110, 20, 230, 20)}<text class="i-t" x="170" y="12" text-anchor="middle">Base</text>
  ${cota(322, 48, 322, 210)}<text class="i-t" transform="translate(340 126) rotate(90)" text-anchor="middle">Altura</text>
  <path class="i-d" d="M230 52V230M284 214V230"/>${cota(230, 230, 284, 230)}<text class="i-t" x="222" y="234.5" text-anchor="end">Inclinação</text>
  <text class="i-t" x="14" y="68">← Bico</text></svg>`;
}

/* ---------- perguntas rápidas: aparecem na página e vão iguais pros dados estruturados ---------- */
export const PRANCHAS_FAQ = [
  { q: "Quantas pranchas eu preciso ter?", a: "Uma, se você tá começando. Pra quem já surfa, duas cobrem quase tudo: a de todo dia e uma de mar pequeno. A terceira é a de mar maior." },
  { q: "Qual a melhor prancha pra começar?", a: "Softboard ou long de 7'6\" a 9'0\", com bastante volume. Prancha grande pega mais onda, e pegar onda é o que faz evoluir." },
  { q: "Triquilha ou quadriquilha?", a: "Triquilha pra manobra e pra maioria dos dias. Quadriquilha pra correr em onda cavada ou ganhar velocidade em onda fraca. Prancha de cinco copinhos deixa trocar de um jogo pro outro." },
  { q: "O que é o volume da prancha?", a: "É o quanto ela flutua, em litros. Junta comprimento, largura e espessura num número só, e é o melhor jeito de comparar pranchas de formatos diferentes." }
];

const cartoes = (itens, desenho) => `<ul class="cart">${itens.map(x => `<li>${desenho(x)}<small>${x.n ? x.n + " · " : ""}${x.sub}</small><h3>${x.nome}</h3><p>${x.txt}</p></li>`).join("")}</ul>`;

export function pranchasHTML() {
  return `<section class="folha">
    <h1>Pranchas: como montar o seu quiver</h1>
    <p class="acao">Quiver é o conjunto de pranchas de um surfista. Ninguém precisa de dez: precisa da prancha certa pro mar que costuma pegar.</p>
    <p>Aqui tá o básico pra escolher sem depender de conversa de vendedor: o que cada medida muda, pra que serve cada rabeta e quando usar 3, 4 ou 5 quilhas. É ponto de partida. Seu peso, seu preparo e a onda da sua praia mudam a conta, e um bom shaper ajusta o resto.</p>
    <nav class="guia-ind" aria-label="Nesta página"><a href="#quiver">Quiver</a><a href="#tipos">Tipos</a><a href="#medidas">Medidas</a><a href="#rabetas">Rabetas</a><a href="#quilhas">Quilhas</a><a href="#jogos">3, 4 ou 5</a><a href="#mar">Qual usar hoje</a></nav>
  </section>

  <section class="folha" id="quiver">
    <h2>Como montar o quiver</h2>
    <p>Monta de dentro pra fora: primeiro a prancha de todo dia, depois as que cobrem o mar pequeno e o mar grande.</p>
    <div class="tres">
      <div><h3>1. A de todo dia</h3><p>A que funciona no mar que mais rola no seu pico. É nela que você evolui, então escolhe com sobra de flutuação, e não com a medida do seu ídolo.</p></div>
      <div><h3>2. A de mar pequeno</h3><p>Mais curta, mais larga e mais reta: uma fish ou uma merrequeira. Salva o dia de onda fraca, da cintura pra baixo.</p></div>
      <div><h3>3. A de mar maior</h3><p>Algumas polegadas mais comprida que a de todo dia, com mais curva e rabeta mais fina: a step-up. Pra quando passa da cabeça.</p></div>
    </div>
    <h3 class="sub-t">O que ter em cada fase</h3>
    <table class="tab">
      <thead><tr><th scope="col">Fase</th><th scope="col">Quantas</th><th scope="col">Quais</th></tr></thead>
      <tbody>
        <tr><th scope="row">Tô começando</th><td>1</td><td>Softboard ou long, de 7'6" a 9'0", com muito volume. Quanto maior e mais larga, mais onda você pega e mais rápido fica em pé. Pranchinha agora só atrasa.</td></tr>
        <tr><th scope="row">Já me viro</th><td>2</td><td>Uma evolution ou pranchinha mais cheia pro dia normal e uma fish pro mar pequeno. Baixa o volume aos poucos, não de uma vez.</td></tr>
        <tr><th scope="row">Casca-grossa</th><td>3 ou mais</td><td>Pranchinha de performance, merrequeira pro dia fraco e step-up pro dia grande. Gun só se você rema em onda grande de verdade.</td></tr>
      </tbody>
    </table>
  </section>

  <section class="folha" id="tipos">
    <h2>Os tipos de prancha</h2>
    <p>Da esquerda pra direita, na proporção de tamanho entre elas. Os números batem com a lista.</p>
    <figure class="fig largo">${figuraQuiver()}</figure>
    <ol class="tipos">${TIPOS.map((t, i) => `<li><b aria-hidden="true">${i + 1}</b><div><h3>${t.nome} <small>${t.med}</small></h3><p>${t.txt}</p></div></li>`).join("")}</ol>
    <p class="nota">As medidas são as faixas mais comuns. Mudam com o peso de quem surfa e com o desenho de cada shaper.</p>
  </section>

  <section class="folha" id="medidas">
    <h2>O que significam as medidas</h2>
    <p>Toda prancha traz três números escritos perto da longarina, quase sempre em pés e polegadas. Muitas trazem também o volume, em litros. Um exemplo:</p>
    <dl class="medidas">
      <div><dt>Comprimento</dt><dd><b>5'10"</b>5 pés e 10 polegadas, cerca de 1,78 m, do bico à rabeta</dd></div>
      <div><dt>Largura</dt><dd><b>19 1/4"</b>uns 48,9 cm, no ponto mais largo</dd></div>
      <div><dt>Espessura</dt><dd><b>2 3/8"</b>uns 6 cm, no ponto mais grosso</dd></div>
      <div><dt>Volume</dt><dd><b>29,5 L</b>a flutuação da prancha, em litros</dd></div>
    </dl>
    <p class="nota">Um pé tem 12 polegadas, ou 30,48 cm. Uma polegada tem 2,54 cm.</p>
    <div class="duas">
      <figure class="fig">${figuraMedidas()}</figure>
      <div>
        <h3>Comprimento, o tamanho</h3><p>Mais comprida: rema mais rápido, entra antes na onda e perdoa erro, mas vira mais devagar. Mais curta: cabe na parte curva da onda e muda de direção num instante, mas exige onda com força e remada em dia.</p>
        <h3>Largura</h3><p>Mais larga: estável, e desliza cedo em onda fraca. Mais estreita: troca de borda rápido e segura melhor em onda forte e cavada.</p>
        <h3>Espessura</h3><p>Mais grossa: flutua mais, rema melhor e passa por cima do trecho fraco da onda. Mais fina: afunda a borda com facilidade e dá mais sensibilidade, mas cobra remada. Numa pranchinha costuma ir de 2 1/4" a 2 3/4".</p>
        <h3>Volume</h3><p>É a flutuação somada: comprimento, largura e espessura juntos, mais o jeito como a espuma tá distribuída. É o melhor número pra comparar duas pranchas de formatos diferentes.</p>
      </div>
    </div>
    <h3 class="sub-t">Conta de padaria do volume</h3>
    <p>Multiplica o seu peso, em quilos, pelo número da sua fase. O resultado é a faixa de litros pra prancha de todo dia.</p>
    <table class="tab">
      <thead><tr><th scope="col">Fase</th><th scope="col">Peso vezes</th><th scope="col">Quem pesa 75 kg</th></tr></thead>
      <tbody>
        <tr><th scope="row">Tô começando</th><td>0,60 a 1,00</td><td>45 a 75 L</td></tr>
        <tr><th scope="row">Já me viro</th><td>0,40 a 0,50</td><td>30 a 38 L</td></tr>
        <tr><th scope="row">Casca-grossa</th><td>0,34 a 0,40</td><td>26 a 30 L</td></tr>
      </tbody>
    </table>
    <p class="nota">É uma faixa pra começar a conversa, não uma regra. Quem surfa pouco, tá fora de forma ou pega onda fraca vai pra cima dela. Quem surfa todo dia vai pra baixo.</p>
    <h3 class="sub-t">De lado: espessura, rocker e borda</h3>
    <figure class="fig">${figuraPerfil()}</figure>
    <div class="tres" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr))">
      <div><h3>Rocker</h3><p>É a curva da prancha vista de lado. Com muito rocker ela encaixa em onda cavada e não embica no drop, mas perde velocidade em onda fraca. Com pouco rocker (prancha reta) ela corre em onda fraca e rema bem, mas embica mais fácil em onda em pé.</p></div>
      <div><h3>Borda</h3><p>Borda cheia e redonda perdoa e flutua. Borda fina e afilada morde a água e responde mais rápido, mas enrosca se você errar o pé.</p></div>
    </div>
  </section>

  <section class="folha" id="rabetas">
    <h2>Rabetas</h2>
    <p>A rabeta é por onde a água sai da prancha. Mais área atrás dá sustentação e velocidade em onda fraca. Menos área dá aderência em onda forte.</p>
    ${cartoes(RABETAS, x => recorte(x.rabeta, x.t))}
  </section>

  <section class="folha" id="quilhas">
    <h2>Quilhas</h2>
    <p>A quilha é o que transforma velocidade em direção. Três medidas explicam quase tudo.</p>
    <div class="duas">
      <figure class="fig">${figuraQuilha()}</figure>
      <div>
        <h3>Base</h3><p>O comprimento de onde ela encosta na prancha. Base longa empurra pra frente na saída da curva. Base curta deixa a prancha mais solta.</p>
        <h3>Altura</h3><p>O quanto ela entra na água. Mais altura segura mais na curva e dá controle. Menos altura deixa a rabeta escorregar com mais facilidade.</p>
        <h3>Inclinação</h3><p>O quanto a ponta fica pra trás da base (o rake). Muito inclinada: curvas longas e desenhadas, boa em onda com parede. Mais em pé: gira rápido no próprio eixo, boa em onda curta e fraca.</p>
      </div>
    </div>
    <h3 class="sub-t">Que tamanho usar</h3>
    <p>O tamanho da quilha vai pelo seu peso: surfista mais pesado precisa de mais área pra prancha não soltar.</p>
    <table class="tab">
      <thead><tr><th scope="col">Tamanho</th><th scope="col">Seu peso</th></tr></thead>
      <tbody>
        <tr><th scope="row">P</th><td>até uns 65 kg</td></tr>
        <tr><th scope="row">M</th><td>de 65 a 80 kg</td></tr>
        <tr><th scope="row">G</th><td>de 80 kg pra cima</td></tr>
      </tbody>
    </table>
    <p class="nota">Cada marca tem a sua tabela e as faixas se sobrepõem: confere a do fabricante. Na dúvida entre dois tamanhos, a maior pra onda forte e a menor pra onda fraca.</p>
    <h3 class="sub-t">O encaixe</h3>
    <p>Antes de comprar, olha o encaixe (o copinho) da sua prancha. Os dois mais comuns são o de dois pinos (FCS) e o de base inteira (Futures), e quilha de um não entra no outro.</p>
  </section>

  <section class="folha" id="jogos">
    <h2>1, 2, 3, 4 ou 5 quilhas</h2>
    <p>O número de quilhas muda o quanto a prancha corre, o quanto segura e o quanto gira. O desenho mostra a rabeta vista por baixo.</p>
    ${cartoes(JOGOS, x => recorte(x.rabeta, x.t, x.des))}
    <h3 class="sub-t">Onde usar cada uma</h3>
    <table class="tab">
      <thead><tr><th scope="col">O mar</th><th scope="col">O jogo de quilhas</th></tr></thead>
      <tbody>
        <tr><th scope="row">Pequeno e fraco, do joelho à cintura</th><td>Biquilha ou quadriquilha, pela velocidade</td></tr>
        <tr><th scope="row">Médio e manobrável, da cintura à cabeça</th><td>Triquilha</td></tr>
        <tr><th scope="row">Rápido e cavado, com tubo</th><td>Quadriquilha, ou triquilha com quilhas maiores</td></tr>
        <tr><th scope="row">Grande</th><td>Triquilha ou quadriquilha com quilhas maiores, em step-up ou gun</td></tr>
      </tbody>
    </table>
  </section>

  <section class="folha" id="mar">
    <h2>Qual prancha pra cada mar</h2>
    <p>O tamanho aqui é o mesmo que aparece no veredito de cada praia.</p>
    <table class="tab">
      <thead><tr><th scope="col">Tamanho da onda</th><th scope="col">Prancha</th></tr></thead>
      <tbody>
        <tr><th scope="row">No joelho</th><td>Long ou softboard</td></tr>
        <tr><th scope="row">Na cintura</th><td>Long, fish ou merrequeira</td></tr>
        <tr><th scope="row">No peito</th><td>Fish, evolution ou pranchinha</td></tr>
        <tr><th scope="row">Na cabeça</th><td>Pranchinha</td></tr>
        <tr><th scope="row">Passando da cabeça</th><td>Step-up</td></tr>
        <tr><th scope="row">Mar grande, dois metros pra cima</th><td>Step-up ou gun, e só pra quem já tem experiência nesse mar</td></tr>
      </tbody>
    </table>
    <p>Antes de escolher a prancha, vê o tamanho do mar.</p>
    <a class="placa" href="/previsao/">Ver a previsão por praia</a>
  </section>

  <section class="folha">
    <h2>Dúvidas rápidas</h2>
    <div class="tres" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))">${PRANCHAS_FAQ.map(x => `<div><h3>${x.q}</h3><p>${x.a}</p></div>`).join("")}</div>
  </section>`;
}
