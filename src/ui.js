/* Vale a queda? Comportamento comum das versões: rotas (#home / #check), cliques, busca de praia.
   Cada versão só entrega duas funções que devolvem HTML: home(T) e check(T). */
(function(){
"use strict";
const T = window.TDO, esc = T.u.esc;
const B = {q:"", msg:"", res:null, ocupado:false};
const MESES = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
let cfg = null, raiz = null, rotaAtual = null;

/* Dentro do Claude as rotas são #home / #check. Publicado, cada página diz a sua em window.TDO_BOOT e os links viram endereços de verdade. */
const boot = () => window.TDO_BOOT || null;
const pag = () => !!(boot() && boot().rota);
const rota = () => pag() ? boot().rota : (location.hash.slice(1)==="check" ? "check" : "home");
const url = {
  home:() => pag() ? "/" : "#home",
  check:() => pag() ? "/wavecheck/" : "#check",
  pico:id => pag() ? (T.urlPico(id) || "/wavecheck/") : "#check",
  ancora:n => pag() && rota()!=="home" ? "/#"+n : "#"+n,
  pranchas:() => pag() ? "/pranchas/" : null   // o guia de pranchas é uma página só do site publicado
};
const dataCurta = iso => { const p = iso.split("-"); return (+p[2])+" "+MESES[p[1]-1]; };

function buscaHTML(o){
  o = o || {};
  const res = B.res && B.res.length ? `<ul class="busca-res">${B.res.map((r,i) =>
    `<li><button type="button" data-res="${i}"><b>${esc(r.nome)}</b> <span>${esc(r.onde)}</span></button></li>`).join("")}</ul>` : "";
  return `<form class="busca" data-busca role="search">
    <label class="busca-rot" for="q">${esc(o.rotulo || T.copy.buscaPlaceholder)}</label>
    <div class="busca-linha"><input id="q" name="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="${esc(o.placeholder || "Joaquina, Itaúna, Praia do Rosa…")}" value="${esc(B.q)}"><button class="busca-btn" type="submit"${B.ocupado?" disabled":""}>${B.ocupado?"Buscando…":esc(o.botao || "Buscar")}</button></div>
    <div class="busca-out" aria-live="polite">${B.msg?`<p class="busca-msg">${esc(B.msg)}</p>`:""}${res}</div>
  </form>`;
}

function chave(el){
  if(el.id) return "#"+CSS.escape(el.id);
  const at = Object.keys(el.dataset).map(k => `[data-${k.replace(/[A-Z]/g, c => "-"+c.toLowerCase())}="${CSS.escape(el.dataset[k])}"]`).join("");
  return at ? el.tagName.toLowerCase()+at : null;
}

function desenhar(){
  if(!cfg) return;
  const r = rota(), ativo = document.activeElement;
  const foco = ativo && raiz.contains(ativo) ? chave(ativo) : null;
  const sel = ativo && ativo.id==="q" ? [ativo.selectionStart, ativo.selectionEnd] : null;
  const rolos = {};
  if(r===rotaAtual) raiz.querySelectorAll("[data-keep]").forEach(el => { rolos[el.dataset.keep] = el.scrollLeft; });
  document.documentElement.dataset.rota = r;
  raiz.innerHTML = cfg[r](T);
  raiz.querySelectorAll("[data-keep]").forEach(el => {
    if(rolos[el.dataset.keep]!=null){ el.scrollLeft = rolos[el.dataset.keep]; return; }
    const s = el.querySelector('[aria-pressed="true"]');
    if(s) el.scrollLeft = s.offsetLeft - el.clientWidth/2 + s.offsetWidth/2;
  });
  raiz.querySelectorAll("canvas[data-cena]").forEach(cv => {
    const m = cv.dataset.cena ? T.resumo(cv.dataset.cena) : T.modelo();
    if(m && !m.semDados) T.cena(cv, m);
  });
  if(foco){
    const el = raiz.querySelector(foco);
    if(el){ el.focus({preventScroll:true}); if(sel && el.setSelectionRange){ try{ el.setSelectionRange(sel[0], sel[1]); }catch(e){} } }
  }
  if(cfg.depois) cfg.depois(r, raiz);
  if(r!==rotaAtual){
    const alvo = r==="home" && location.hash.length>1 ? document.getElementById(location.hash.slice(1)) : null;
    if(alvo) alvo.scrollIntoView(); else scrollTo(0,0);
  }
  rotaAtual = r;
}

async function adicionar(r){
  // praia que já tem página própria: vai direto pra ela
  const feita = pag() ? T.cat.find(c => Math.abs(c.lat-r.lat)<.008 && Math.abs(c.lon-r.lon)<.008) : null;
  if(feita){ location.href = feita.url; return; }
  B.ocupado = true; B.res = null; desenhar();
  const out = await T.adicionar(r, m => { B.msg = m; desenhar(); });
  B.ocupado = false;
  if(out.ok){
    B.q = ""; B.msg = "";
    if(pag()){ if(rota()!=="check" || boot().pico) location.href = "/wavecheck/"; else desenhar(); }
    else if(rota()!=="check") location.hash = "check"; else desenhar();
  }
  else { B.msg = out.msg; desenhar(); }
}

document.addEventListener("click", ev => {
  const a = ev.target.closest("[data-res],[data-rm],[data-face],[data-nivel],[data-dia],[data-hora],[data-agora],[data-retry],[data-pico]");
  if(!a) return;
  const d = a.dataset;
  if("res" in d){ if(B.res && B.res[+d.res]) adicionar(B.res[+d.res]); return; }
  if("rm" in d){ ev.preventDefault(); T.remover(d.rm); return; }
  if("face" in d){ T.setFace(T.pico().id, d.face); return; }
  if("nivel" in d){ T.setNivel(d.nivel); return; }
  if("dia" in d){ T.setDia(d.dia); return; }
  if("hora" in d){ T.setHora(d.hora); return; }
  if("agora" in d){ T.agora(); return; }
  if("retry" in d){ T.aoVivo(); return; }
  if("pico" in d){ if(pag()) T.marcar(d.pico); else T.ir(d.pico); }
});
document.addEventListener("input", ev => { if(ev.target.id==="q") B.q = ev.target.value; });
document.addEventListener("submit", async ev => {
  if(!ev.target.closest("[data-busca]")) return;
  ev.preventDefault();
  const q = B.q.trim();
  const ovo = cfg && cfg.segredo ? cfg.segredo(q) : null;   // easter egg da versão: palavra que não é praia ganha resposta na brincadeira
  if(ovo){ B.msg = ovo; B.res = null; desenhar(); return; }
  if(q.length<3){ B.msg = "Digita pelo menos 3 letras do nome da praia."; B.res = null; desenhar(); return; }
  B.ocupado = true; B.msg = "Procurando “"+q+"” no mapa…"; B.res = null; desenhar();
  try{
    const r = await T.buscar(q); B.res = r;
    B.msg = r.length ? "Achei "+r.length+(r.length>1?" praias":" praia")+". Toque numa pra abrir o wavecheck dela:" : "Não achei praia com esse nome no Brasil. Tenta outro jeito de escrever.";
  }catch(e){ B.msg = T.semRede(); B.res = null; }
  B.ocupado = false; desenhar();
});

T.ui = {
  rota, url, buscaHTML, dataCurta,
  TOM:{go:"bom", meh:"mais ou menos", no:"ruim"},
  montar(c){
    cfg = c; raiz = document.getElementById("app");
    T.on(desenhar);
    addEventListener("hashchange", () => { if(rota()!==rotaAtual) desenhar(); });
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(desenhar);
    T.iniciar();
  }
};
})();
