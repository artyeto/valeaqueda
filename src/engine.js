/* Vale a queda? Motor de previsão compartilhado pelas versões. Sem visual: só dados, contas e desenhos auxiliares. */
(function(){
"use strict";
/* ---------- picos ---------- */
const PADRAO = [
  {id:"camburi", nome:"Camburi", cidade:"São Sebastião, SP", lat:-23.7780, lon:-45.6532, face:180,
   fundo:"Areia (beach break)", onda:"Rápida e forte, quebra perto da areia. Com swell grande fica pesada.", quem:"Melhor pra quem já se vira. Iniciante só nos dias pequenos."},
  {id:"maresias", nome:"Maresias", cidade:"São Sebastião, SP", lat:-23.7931, lon:-45.5572, face:207,
   fundo:"Areia (beach break)", onda:"A mais famosa do litoral norte: tubular, com força e bastante gente na água.", quem:"Intermediário pra cima. Nos dias grandes, só casca-grossa."},
  {id:"juquehy", nome:"Juquehy", cidade:"São Sebastião, SP", lat:-23.7692, lon:-45.7280, face:190,
   fundo:"Areia (beach break)", onda:"Costuma ser mais mansa e gorda que as vizinhas.", quem:"Boa pedida pra quem tá começando e pra long."},
  {id:"itamambuca", nome:"Itamambuca", cidade:"Ubatuba, SP", lat:-23.4011, lon:-45.0013, face:148,
   fundo:"Areia, com boca de rio no canto", onda:"Uma das mais constantes de Ubatuba, pega quase todo swell.", quem:"Tem onda pra todo nível, depende do tamanho do dia."}
];
/* Na versão publicada cada praia do catálogo tem página própria (window.TDO_CAT) e a página diz qual praia abrir (window.TDO_BOOT). */
const CAT = window.TDO_CAT || [];
let MEUS = [];
try{ MEUS = JSON.parse(localStorage.getItem("tdo:picos:v1")||"[]").filter(p => p && /^[a-z0-9-]+$/.test(p.id) && isFinite(p.lat) && isFinite(p.lon) && isFinite(p.face) && typeof p.nome==="string"); }catch(e){}
const visita = () => {
  const b = window.TDO_BOOT;
  if(!b || !b.pico || PADRAO.concat(MEUS).some(p=>p.id===b.pico)) return [];
  const c = CAT.find(p=>p.id===b.pico); return c ? [c] : [];
};
const todos = () => PADRAO.concat(visita(), MEUS);
const NIVEIS = {
  iniciante:{rot:"Tô começando", curto:"quem tá começando", min:.25, a:.4, b:.9, max:1.25},
  inter:{rot:"Já me viro", curto:"quem já se vira", min:.35, a:.7, b:1.7, max:2.4},
  avancado:{rot:"Casca-grossa", curto:"casca-grossa", min:.5, a:1.0, b:3.0, max:5}
};
const ROSA = ["N","NE","L","SE","S","SO","O","NO"];
const ROSA_NOME = ["norte","nordeste","leste","sudeste","sul","sudoeste","oeste","noroeste"];
const SEMANA = ["dom","seg","ter","qua","qui","sex","sáb"];
const UF = {"Amapá":"AP","Pará":"PA","Maranhão":"MA","Piauí":"PI","Ceará":"CE","Rio Grande do Norte":"RN","Paraíba":"PB","Pernambuco":"PE","Alagoas":"AL","Sergipe":"SE","Bahia":"BA","Espírito Santo":"ES","Rio de Janeiro":"RJ","São Paulo":"SP","Paraná":"PR","Santa Catarina":"SC","Rio Grande do Sul":"RS"};

/* ---------- contas ---------- */
const RAD = Math.PI/180;
const norm = a => ((a%360)+360)%360;
const dif = (a,b) => Math.abs(((a-b+540)%360)-180);
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const lerp = (x,x0,x1,y0,y1) => y0+(y1-y0)*clamp((x-x0)/(x1-x0),0,1);
const oct = d => Math.round(norm(d)/45)%8;
const fmt = (n,d=1) => n.toFixed(d).replace(".",",");
const cap = s => s.charAt(0).toUpperCase()+s.slice(1);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const curto = n => { const c = n.replace(/^praia\s+(d[aeo]s?\s+)?/i,""); return !c || /^(grande|brava|mansa|mole|vermelha|branca|preta|vila)\b/i.test(c) ? n : c; };

function vento(pico, vel, de){
  const off = dif(de, pico.face+180);           // 0 = sopra direto da terra pro mar
  const forca = vel<=10?"fraco":vel<22?"moderado":vel<35?"forte":"muito forte";
  const nome = ROSA_NOME[oct(de)];
  if(vel<6) return {tipo:"liso", f:1, rot:"sem vento", nome:null, explica:"Mar liso, espelhado. É o sonho de qualquer surfista."};
  if(off<=50) return {tipo:"terral", f:vel<=22?1:vel<=32?.8:.55, rot:"terral "+forca, nome,
    explica:"O vento vem da terra pro mar: segura a onda em pé e deixa a parede lisa."+(vel>32?" Só que tá forte demais e atrapalha a remada.":"")};
  if(off<=80) return {tipo:"terral", f:vel<=15?.85:vel<=25?.65:.4, rot:"terral de lado "+forca, nome,
    explica:"Vento vindo meio da terra, meio de lado. Ainda ajuda a formação."};
  if(off<=110) return {tipo:"lateral", f:vel<=12?.65:vel<=20?.45:.25, rot:"vento lateral "+forca, nome,
    explica:"Vento de lado: bagunça um pouco a onda e cria corrente."};
  return {tipo:"maral", f:vel<=10?.6:vel<=18?.35:.12, rot:"maral "+forca, nome,
    explica:vel<=10?"O vento vem do mar, mas tá fraco: ainda dá pra surfar.":"O vento vem do mar pra terra: derruba a onda antes da hora e deixa tudo mexido."};
}
function face(pico, hs, dir, per){
  const d = dif(dir, pico.face);
  const expo = d<=30?1:lerp(d,30,100,1,.25);
  const pf = clamp(.6+per/15,.85,1.35);
  return hs*expo*pf;
}
const TAM = [
  {ate:.2, txt:"mar flat", curto:"flat", i:-1},
  {ate:.45, txt:"onda no joelho", curto:"no joelho", i:0},
  {ate:.75, txt:"onda na cintura", curto:"na cintura", i:1},
  {ate:1.05, txt:"onda no peito", curto:"no peito", i:2},
  {ate:1.4, txt:"onda na altura da cabeça", curto:"na cabeça", i:3},
  {ate:1.9, txt:"onda passando da cabeça", curto:"passando da cabeça", i:4},
  {ate:99, txt:"mar grande, dois metros pra cima", curto:"mar grande", i:5}
];
const tamanho = h => TAM.find(t => h<t.ate);
function periodo(p){
  if(p<6) return {f:.6, txt:"Período curto: onda fraca, uma em cima da outra."};
  if(p<8.5) return {f:p<7?.78:.9, txt:"Período médio: onda com alguma força."};
  return {f:1, txt:"Período longo: séries com força e um bom intervalo entre elas."};
}
function entrada(pico, dir){
  const d = dif(dir, pico.face);
  if(d<=30) return "Entra de frente no pico, aproveita quase todo o tamanho.";
  if(d<=65) return "Entra meio de lado e perde um pouco de tamanho até a areia.";
  return "Vem de lado demais pra essa praia e chega bem menor.";
}
function avaliar(pico, i, nivelId){
  const s = DADOS[pico.id], N = NIVEIS[nivelId];
  const hs = s.hs[i], dir = s.dir[i], per = s.per[i];
  const fh = face(pico, hs, dir, per);
  const v = vento(pico, s.ws[i], s.wd[i]);
  const pr = periodo(per);
  let fs, flag = null;
  if(fh<N.min){fs=.08; flag="flat";}
  else if(fh<N.a) fs = lerp(fh,N.min,N.a,.45,1);
  else if(fh<=N.b) fs = 1;
  else if(fh<=N.max) fs = lerp(fh,N.b,N.max,1,.35);
  else {fs=.05; flag="grande";}
  const nota = 10*fs*(.3+.7*v.f)*pr.f;
  if(!flag && v.f<.4) flag = "vento";
  return {i, hora:+s.tempo[i].slice(11,13), hs, dir, per, fh, tam:tamanho(fh), v, pr, nota, flag,
          vel:s.ws[i], de:s.wd[i], raj:s.gust[i], agua:s.sst[i], ar:s.temp[i], cod:s.code[i]};
}
function veredito(e, nivelId){
  const n = e.nota;
  if(n>=8) return {t:"Clássico", tom:"go", acao:nivelId==="iniciante"?"Dia perfeito pra evoluir. Larga tudo e vai.":"Larga tudo e vai."};
  if(n>=6.5) return {t:"Vale a queda", tom:"go", acao:"Tem onda boa te esperando."};
  if(n>=4.5) return {t:"Dá pra brincar", tom:"meh", acao:"Não é o dia da vida, mas rende uma sessão."};
  if(e.flag==="grande") return {t:"Hoje não", tom:"no", acao:"Tá grande demais pro seu nível. Assiste da areia."};
  if(e.flag==="flat") return {t:"Flat", tom:"no", acao:"Quase sem onda. Dia de long, remada ou café."};
  if(e.flag==="vento") return {t:"Mexidão", tom:"no", acao:"O vento estragou a festa."};
  if(n>=2.5) return {t:"Só na saudade", tom:"meh", acao:"Vai se a vontade de água salgada for grande."};
  return {t:"Fraco", tom:"no", acao:"Pouca onda e pouca força. Guarda a energia pro próximo swell."};
}
function frase(e){
  const v = e.v;
  return cap(e.tam.txt)+(v.nome?" com "+v.rot+" de "+v.nome:" e sem vento")+". "+v.explica;
}
function ceu(c){
  if(c===0) return "céu limpo"; if(c<=2) return "sol entre nuvens"; if(c===3) return "nublado";
  if(c<=48) return "neblina"; if(c<=67) return "chuva"; if(c<=82) return "pancadas de chuva"; return "trovoada";
}
function roupa(t){ return t>=24?"só de bermuda":t>=21?"short john ou long fininho":"long john"; }
function textoCena(e){
  const sup = e.v.tipo==="liso" ? "Mar liso feito espelho"
    : e.v.tipo==="terral" ? (e.vel>=12?"Superfície lisa, com o terral penteando a onda e jogando spray pra trás":"Superfície lisa, com um terralzinho leve")
    : e.v.tipo==="lateral" ? "Superfície riscada pelo vento de lado"
    : e.vel<=10 ? "Superfície um pouco enrugada pelo vento" : "Mar picado, cheio de carneirinho branco";
  const onda = e.tam.i<0 ? "quase sem onda quebrando"
    : (e.tam.i===5?"ondas grandes, de dois metros pra cima":e.tam.i===4?"ondas passando da cabeça":"ondas batendo "+e.tam.curto)+(e.per<6?", uma atrás da outra":e.per<8.5?", com intervalo curto entre as séries":", em séries bem espaçadas");
  return sup+", "+onda+". No céu, "+ceu(e.cod)+".";
}

/* ---------- dados ---------- */
const DADOS = {};
(function(){
  const S = window.TDO_SNAP || null;
  if(S) for(const id in S.picos) DADOS[id] = Object.assign({tempo:S.tempo, tz:"America/Sao_Paulo", em:S.em, vivo:false}, S.picos[id]);
})();
function agora(tz){
  const op = {year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false};
  let f;
  try{ f = new Intl.DateTimeFormat("sv-SE",Object.assign({timeZone:tz},op)); }
  catch(e){ f = new Intl.DateTimeFormat("sv-SE",Object.assign({timeZone:"America/Sao_Paulo"},op)); }
  const p = f.formatToParts(new Date()), g = t => p.find(x=>x.type===t).value, h = g("hour")==="24"?"00":g("hour");
  return {chave:`${g("year")}-${g("month")}-${g("day")}T${h}:00`, relogio:`${h}:${g("minute")}`};
}
async function pegar(u){
  const ctl = new AbortController(), to = setTimeout(()=>ctl.abort(), 12000);
  try{
    const r = await fetch(u,{signal:ctl.signal});
    if(!r.ok){ const e = new Error("resposta "+r.status); e.api = true; throw e; }
    return await r.json();
  } finally{ clearTimeout(to); }
}
async function prever(lista){
  const lat = lista.map(p=>p.lat.toFixed(4)).join(","), lon = lista.map(p=>p.lon.toFixed(4)).join(",");
  const tz = "&timezone=auto&forecast_days=10";
  const u1 = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&hourly=wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period,sea_surface_temperature${tz}`;
  const u2 = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,temperature_2m,weather_code&daily=sunrise,sunset&wind_speed_unit=kmh${tz}`;
  const [a,b] = await Promise.all([pegar(u1), pegar(u2)]);
  const mar = [].concat(a), ven = [].concat(b);
  lista.forEach((p,k) => {
    const h = mar[k] && mar[k].hourly, w = ven[k] && ven[k].hourly;
    if(!h || !w || h.wave_height.every(v=>v==null)) return;
    const pos = new Map(w.time.map((t,i)=>[t,i]));
    const idx = h.time.map((t,j)=>{ const i = pos.get(t); return i==null?j:i; });
    const pick = (x,y,i) => (x && x[i]!=null) ? x[i] : (y[i]!=null?y[i]:0);
    const tzp = ven[k].timezone || "America/Sao_Paulo";
    DADOS[p.id] = {
      tempo:h.time, tz:tzp, em:agora(tzp).relogio, vivo:true,
      hs:h.time.map((_,i)=>pick(h.swell_wave_height,h.wave_height,i)),
      dir:h.time.map((_,i)=>pick(h.swell_wave_direction,h.wave_direction,i)),
      per:h.time.map((_,i)=>pick(h.swell_wave_period,h.wave_period,i)),
      sst:h.sea_surface_temperature.map(v=>v==null?0:v),
      ws:idx.map(i=>w.wind_speed_10m[i]||0), wd:idx.map(i=>w.wind_direction_10m[i]||0), gust:idx.map(i=>w.wind_gusts_10m[i]||0),
      temp:idx.map(i=>w.temperature_2m[i]||0), code:idx.map(i=>w.weather_code[i]||0),
      nasce:ven[k].daily.sunrise, poe:ven[k].daily.sunset
    };
  });
}
let carregando = true;
async function aoVivo(){
  carregando = true;
  try{ await prever(todos()); estado.dia = null; estado.hora = null; }
  catch(err){ /* fica com o retrato embutido */ }
  carregando = false; emit();
}
/* Pra onde a praia olha: amostra o relevo em dois anéis ao redor do ponto.
   Onde a altitude é zero é mar; o meio do maior arco de mar é a direção da praia. */
async function olharDaPraia(lat, lon){
  const raios = [300,600], N = 24, R = 6371000, pts = [];
  for(const r of raios) for(let k=0;k<N;k++){ const b = k*360/N;
    pts.push([lat + (r*Math.cos(b*RAD))/(R*RAD), lon + (r*Math.sin(b*RAD))/(R*RAD*Math.cos(lat*RAD))]); }
  const j = await pegar(`https://api.open-meteo.com/v1/elevation?latitude=${pts.map(p=>p[0].toFixed(5)).join(",")}&longitude=${pts.map(p=>p[1].toFixed(5)).join(",")}`);
  let sx = 0, sy = 0, ok = 0;
  raios.forEach((r,ri) => {
    const mar = Array.from({length:N},(_,k)=>j.elevation[ri*N+k]<=0), n = mar.filter(Boolean).length;
    if(!n || n===N) return;
    let best = {len:0, ini:0};
    for(let s=0;s<N;s++){ if(!mar[s] || mar[(s+N-1)%N]) continue; let len = 0; while(len<N && mar[(s+len)%N]) len++; if(len>best.len) best = {len, ini:s}; }
    const centro = (best.ini+(best.len-1)/2)*360/N;
    sx += Math.sin(centro*RAD)/r; sy += Math.cos(centro*RAD)/r; ok++;
  });
  return ok ? Math.round(norm(Math.atan2(sx,sy)/RAD)) : null;
}
async function buscar(q){
  const j = await pegar("https://photon.komoot.io/api/?limit=8&osm_tag=natural:beach&bbox=-74.1,-33.9,-28.6,5.4&q="+encodeURIComponent(q));
  const vistos = new Set();
  return (j.features||[]).filter(f => f.properties.countrycode==="BR" && f.properties.name).map(f => {
    const p = f.properties, uf = UF[p.state] || p.state || "";
    return {id:("p"+(p.osm_type||"x")+p.osm_id).toLowerCase().replace(/[^a-z0-9]/g,""), nome:p.name.replace(/^praia/,"Praia"),
            onde:[p.city||p.county||"", uf].filter(Boolean).join(", "), lat:f.geometry.coordinates[1], lon:f.geometry.coordinates[0]};
  }).filter(r => !vistos.has(r.id) && vistos.add(r.id));
}

/* ---------- estado ---------- */
const estado = {pico:"camburi", nivel:"inter", dia:null, hora:null};
try{ const s = JSON.parse(localStorage.getItem("tdo:v1")||"{}"); if(todos().some(p=>p.id===s.pico)) estado.pico = s.pico; if(NIVEIS[s.nivel]) estado.nivel = s.nivel; }catch(e){}
if(window.TDO_BOOT && window.TDO_BOOT.pico && todos().some(p=>p.id===window.TDO_BOOT.pico)) estado.pico = window.TDO_BOOT.pico;
function salvar(){ try{ localStorage.setItem("tdo:v1", JSON.stringify({pico:estado.pico, nivel:estado.nivel})); }catch(e){} }
function salvarPicos(){ try{ localStorage.setItem("tdo:picos:v1", JSON.stringify(MEUS)); }catch(e){} }
function irPara(id){ estado.pico = id; estado.dia = null; estado.hora = null; salvar(); }

function base(s){
  const ag = agora(s.tz); let i = s.tempo.indexOf(ag.chave); const velho = i<0;
  if(velho) i = Math.max(0, s.tempo.indexOf((s.em||"").slice(0,13)+":00"));
  return {i, dia:Math.floor(i/24), velho};
}
function horasDoDia(s, d){
  const h0 = s.nasce[d] ? +s.nasce[d].slice(11,13) : 5, h1 = s.poe[d] ? +s.poe[d].slice(11,13) : 18;
  const out = []; for(let h=h0; h<=h1; h++) out.push(d*24+h); return out;
}
function janela(evs){
  const top = evs.reduce((a,b)=>b.nota>a.nota?b:a);
  if(top.nota<2.5) return {top, txt:null};
  const lim = Math.max(2.5, top.nota-1.2); let a = evs.indexOf(top), b = a;
  while(a>0 && evs[a-1].nota>=lim) a--; while(b<evs.length-1 && evs[b+1].nota>=lim) b++;
  return {top, txt:`${evs[a].hora}h às ${evs[b].hora+1}h`};
}
function nomeDia(s, d, b, longo){
  const [y,m,dd] = s.tempo[d*24].slice(0,10).split("-").map(Number);
  const sem = SEMANA[new Date(y,m-1,dd).getDay()], data = `${String(dd).padStart(2,"0")}/${String(m).padStart(2,"0")}`;
  if(!b.velho && d===b.dia) return longo?"hoje":"hoje · "+data;
  if(!b.velho && d===b.dia+1) return longo?"amanhã":"amanhã · "+data;
  return sem+" · "+data;
}

/* ---------- bússola ---------- */
function bussola(pico, e){
  const C = 190, R = 128, F = pico.face, L = F+180;
  const pt = (b,r) => (C+r*Math.sin(b*RAD)).toFixed(1)+" "+(C-r*Math.cos(b*RAD)).toFixed(1);
  const arco = (a1,a2,r) => `M ${pt(a1,r)} A ${r} ${r} 0 ${a2-a1>180?1:0} 1 ${pt(a2,r)}`;
  const card = [["N",0],["L",90],["S",180],["O",270]].map(([t,b]) =>
    `<text x="${(C+176*Math.sin(b*RAD)).toFixed(1)}" y="${(C-176*Math.cos(b*RAD)).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${t}</text>`).join("");
  const rot = (t,b) => `<text class="rot" x="${(C+80*Math.sin(b*RAD)).toFixed(1)}" y="${(C-80*Math.cos(b*RAD)).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${t}</text>`;
  return `<svg viewBox="0 0 380 380" role="img" aria-label="Bússola de ${esc(pico.nome)}: a praia olha para ${ROSA_NOME[oct(F)]}. Vento de ${ROSA_NOME[oct(e.de)]}, swell de ${ROSA_NOME[oct(e.dir)]}.">
    <g class="card">${card}</g>
    <circle cx="${C}" cy="${C}" r="160" fill="#0a2a2c"/>
    <g fill="none" stroke-width="13">
      <path d="${arco(L-80,L+80,146)}" stroke="#2fd39a"/>
      <path d="${arco(F+70,F+100,146)}" stroke="#ffd447"/>
      <path d="${arco(F-100,F-70,146)}" stroke="#ffd447"/>
      <path d="${arco(F-70,F+70,146)}" stroke="#ff8370"/>
    </g>
    <circle cx="${C}" cy="${C}" r="${R}" fill="#1aa0b6"/>
    <path d="M ${pt(L-90,R)} A ${R} ${R} 0 0 1 ${pt(L+90,R)} Z" fill="#1d7a55"/>
    <path d="M ${pt(L-90,R-2)} L ${pt(L+90,R-2)}" stroke="#f6e3ad" stroke-width="10"/>
    ${rot("TERRA",L+52)}${rot("MAR",F+52)}
    <g transform="rotate(${norm(e.dir).toFixed(0)} ${C} ${C})" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round">
      <path d="M ${C-34} ${C-112} Q ${C} ${C-98} ${C+34} ${C-112}" opacity=".55"/>
      <path d="M ${C-30} ${C-92} Q ${C} ${C-78} ${C+30} ${C-92}" opacity=".8"/>
      <path d="M ${C-26} ${C-72} Q ${C} ${C-58} ${C+26} ${C-72}"/>
    </g>
    ${e.v.tipo==="liso"?"":`<g class="seta" style="--a:${norm(e.de).toFixed(0)}deg">
      <path d="M ${C} ${C-120} L ${C} ${C-46}" stroke="#0a2a2c" stroke-width="9" stroke-linecap="round"/>
      <path d="M ${C-15} ${C-50} L ${C+15} ${C-50} L ${C} ${C-22} Z" fill="#0a2a2c" stroke="#0a2a2c" stroke-width="3" stroke-linejoin="round"/>
      <path d="M ${C} ${C-120} L ${C} ${C-46}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    </g>`}
    <circle cx="${C}" cy="${C}" r="8" fill="#fff" stroke="#0a2a2c" stroke-width="4"/>
  </svg>`;
}
const setinha = de => `<svg viewBox="0 0 20 20" aria-hidden="true" style="transform:rotate(${norm(de).toFixed(0)}deg)"><path d="M10 2v12M5 10l5 6 5-6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/* ---------- cena do mar ---------- */
function sorteio(seed){ let a = seed>>>0; return () => { a = a+0x6D2B79F5|0; let t = Math.imul(a^a>>>15,1|a); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
function desenharCena(cv, pico, e, nasceH, poeH){
  const W = 1200, H = 520, c = cv.getContext("2d"), R = sorteio(e.i*131+pico.face*7+11);
  const K = +cv.dataset.k || 1;                            // data-k="2" desenha com o dobro de pontos, pra capa em tela cheia
  if(cv.width!==W*K || cv.height!==H*K){ cv.width = W*K; cv.height = H*K; }
  c.setTransform(K,0,0,K,0,0);
  const chuva = e.cod>=51, nublado = e.cod===3 || (e.cod>=45 && e.cod<51), limpo = !chuva && !nublado;
  const aurora = e.hora<=nasceH+1, tarde = e.hora>=poeH-1;
  const mexido = e.v.tipo==="maral" || (e.v.tipo==="lateral" && e.vel>=10);
  const lado = -Math.sin((e.de-pico.face)*RAD);            // >0: vento soprando pra direita de quem olha o mar
  const yh = 205, yb = 392, ys = 452;
  const grad = (y0,y1,cores) => { const g = c.createLinearGradient(0,y0,0,y1); cores.forEach((k,i)=>g.addColorStop(i/(cores.length-1),k)); return g; };
  c.clearRect(0,0,W,H); c.lineCap = "round"; c.lineJoin = "round";

  // céu
  c.fillStyle = grad(0,yh, chuva?["#56666f","#a7b3b8"]: nublado?["#8799a3","#d3dde1"]: aurora?["#33457a","#f6a57e","#ffe0b3"]: tarde?["#40407a","#f08a62","#ffd29c"]:["#2f9fdc","#c4e9f7"]);
  c.fillRect(0,0,W,yh);
  if(limpo){
    const fr = clamp((e.hora+.5-nasceH)/(poeH+1-nasceH),.04,.96), sx = 130+fr*940, sy = yh-22-Math.sin(fr*Math.PI)*150;
    const g = c.createRadialGradient(sx,sy,10,sx,sy,120); g.addColorStop(0,"rgba(255,246,200,.9)"); g.addColorStop(1,"rgba(255,246,200,0)");
    c.fillStyle = g; c.fillRect(sx-120,sy-120,240,240);
    c.fillStyle = "#fff6c8"; c.beginPath(); c.arc(sx,sy,32,0,7); c.fill();
  }
  const nNuv = chuva?9: nublado?8: e.cod===2?4: e.cod===1?2:0;
  for(let k=0;k<nNuv;k++){
    const x = R()*W, y = 28+R()*115, s = .7+R()*.9;
    c.fillStyle = chuva?"rgba(104,118,126,.9)":nublado?"rgba(240,244,245,.9)":"rgba(255,255,255,.92)";
    [[0,0,62,24],[-46,8,40,17],[44,9,44,18],[6,-14,36,20]].forEach(([dx,dy,rx,ry]) => { c.beginPath(); c.ellipse(x+dx*s,y+dy*s,rx*s,ry*s,0,0,7); c.fill(); });
  }

  // mar aberto
  c.fillStyle = grad(yh,yb, limpo?["#157f9c","#27a9b5","#4fc4ba"]:["#3f7482","#5f9aa0","#84b6b2"]);
  c.fillRect(0,yh,W,yb-yh);
  const ppm = Math.min(64, 170/Math.max(e.fh,.3)), Hpx = e.tam.i<0 ? 0 : e.fh*ppm;
  const yTopo = yb-Hpx-16, nLin = clamp(Math.round(14-e.per),4,9);
  for(let k=0;k<nLin;k++){
    const t = Math.pow((k+.5)/nLin,1.6), y = yh+8+(yTopo-yh-8)*t, amp = (1.5+e.hs*3)*(.4+t), fase = R()*6;
    c.strokeStyle = `rgba(255,255,255,${(.18+.34*t).toFixed(2)})`; c.lineWidth = 1.2+2.6*t;
    c.setLineDash(mexido?[22+R()*40,10+R()*14]:[]);
    c.beginPath(); for(let x=-10;x<=W+10;x+=24){ const yy = y+Math.sin(x/190+fase)*amp; x<0?c.moveTo(x,yy):c.lineTo(x,yy); } c.stroke();
  }
  c.setLineDash([]);
  if(mexido){                                                // carneirinhos
    const n = clamp(Math.round((e.vel-5)*6),8,150);
    c.strokeStyle = "rgba(255,255,255,.85)";
    for(let k=0;k<n;k++){ const t = R(), y = yh+10+(yTopo-yh-14)*t, x = R()*W, w = 5+16*t; c.lineWidth = 1.5+2*t;
      c.beginPath(); c.moveTo(x-w,y+2); c.quadraticCurveTo(x+lado*4,y-3-3*t,x+w,y+2); c.stroke(); }
  } else {                                                   // brilhos de mar liso
    c.strokeStyle = "rgba(255,255,255,.16)"; c.lineWidth = 2;
    for(let k=0;k<10;k++){ const t = R(), y = yh+14+(yTopo-yh-18)*t, x = R()*W, w = 60+R()*160; c.beginPath(); c.moveTo(x,y); c.lineTo(x+w,y); c.stroke(); }
  }

  // raso
  c.fillStyle = grad(yb,ys, limpo?["#63cdbf","#c7efe2"]:["#8fbcb6","#d2e5df"]);
  c.fillRect(0,yb,W,ys-yb);

  // a onda
  const xb = 430;
  const topo = x => {
    let h;
    if(x<xb){ const r = clamp((x-(xb-150))/150,0,1); h = Hpx*(.5+.12*Math.sin(x/37)+.08*Math.sin(x/13+1)+.45*r*r); }
    else { const u = clamp((x-xb-260)/(W-xb-260),0,1); h = Hpx*(1-.55*Math.pow(u,1.3)); }
    if(mexido) h *= 1+.09*Math.sin(x/9)+.06*Math.sin(x/23+2);
    return h;
  };
  if(Hpx>0){
    // parede
    c.beginPath(); c.moveTo(xb-14,yb+2);
    for(let x=xb-14;x<=W;x+=6) c.lineTo(x,yb-topo(Math.max(x,xb)));
    c.lineTo(W,yb+2); c.closePath();
    c.fillStyle = grad(yb-Hpx,yb+2, limpo?["#9be8d4","#1f97a6","#136f86"]:["#b1d6ce","#4f8f98","#3a707d"]); c.fill();
    if(!mexido){ c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = 2;
      for(const f of [.35,.62]){ c.beginPath(); for(let x=xb+10;x<=W;x+=12){ const y = yb-topo(x)*f; x===xb+10?c.moveTo(x,y):c.lineTo(x,y); } c.stroke(); } }
    c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = 3.5;
    c.beginPath(); for(let x=xb;x<=W;x+=6){ const y = yb-topo(x); x===xb?c.moveTo(x,y):c.lineTo(x,y); } c.stroke();
    // spray do terral
    if(e.v.tipo==="terral" && e.vel>=7){
      for(let x=xb+16;x<W-10;x+=9){ const y0 = yb-topo(x), len = Math.min(70,Hpx*1.2+10,(8+e.vel*1.7)*(.4+R()*.9));
        c.strokeStyle = `rgba(255,255,255,${(.25+R()*.4).toFixed(2)})`; c.lineWidth = 1.2+R()*1.6;
        c.beginPath(); c.moveTo(x,y0); c.quadraticCurveTo(x+lado*len*.3,y0-len*.6,x+lado*len*.8+(R()-.5)*8,y0-len); c.stroke(); }
    }
    // espuma
    c.fillStyle = "#f5fbfa"; c.beginPath(); c.moveTo(-10,yb+10);
    for(let x=-10;x<=xb+8;x+=8) c.lineTo(x,yb-topo(Math.min(x,xb-1)));
    c.quadraticCurveTo(xb+34,yb-Hpx*1.04,xb+52,yb-Hpx*.82);
    c.quadraticCurveTo(xb+30,yb-Hpx*.5,xb+22,yb+10); c.closePath(); c.fill();
    for(let x=0;x<xb+14;x+=15){ const r = 5+R()*Hpx*.2, y = yb-topo(Math.min(x,xb-1))*(.55+R()*.5);
      c.fillStyle = R()<.5?"#ffffff":"rgba(206,228,232,.9)"; c.beginPath(); c.arc(x+R()*8,y,r,0,7); c.fill(); }
    c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 4;
    for(let k=0;k<5;k++){ const x = R()*(xb+160), y = yb+10+R()*(ys-yb-22), w = 50+R()*120; c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+w/2,y+5,x+w,y); c.stroke(); }
  } else {
    c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 3;
    for(const y of [yb+8,yb+30]){ c.beginPath(); for(let x=-10;x<=W+10;x+=30){ const yy = y+Math.sin(x/70+y)*2.5; x<0?c.moveTo(x,yy):c.lineTo(x,yy); } c.stroke(); }
  }

  // areia
  c.fillStyle = grad(ys,H,["#dcc88f","#f1e0b0","#f5e7bd"]); c.fillRect(0,ys,W,H-ys);
  c.strokeStyle = "#ffffff"; c.lineWidth = 7;
  c.beginPath(); for(let x=-10;x<=W+10;x+=22){ const y = ys+Math.sin(x/85)*5+Math.sin(x/31)*2; x<0?c.moveTo(x,y):c.lineTo(x,y); } c.stroke();

  // surfista agachado na prancha (1,4 m) na base da onda
  const u = ppm, xf = xb+170, yf = yb+3, P = (x,y) => [xf+x*u, yf-y*u], tinta = "#0a2a2c";
  if(Hpx>0){ c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 5; c.beginPath(); c.moveTo(xf-.95*u,yf+3); c.quadraticCurveTo(xf-1.6*u,yf+9,xf-2.3*u,yf+5); c.stroke(); }
  c.fillStyle = "#ff8370"; c.strokeStyle = tinta; c.lineWidth = 2.5;
  c.beginPath(); c.ellipse(xf,yf+.02*u,.95*u,Math.max(3.5,.05*u),-.04,0,7); c.fill(); c.stroke();
  const traco = (pts,lw) => { c.strokeStyle = tinta; c.lineWidth = lw*u; c.beginPath(); pts.forEach((p,i)=>{ const [x,y] = P(p[0],p[1]); i?c.lineTo(x,y):c.moveTo(x,y); }); c.stroke(); };
  traco([[-.35,.04],[-.2,.42],[0,.72]],.15); traco([[.3,.04],[.38,.45],[0,.72]],.15);
  traco([[0,.72],[.22,1.12]],.21);
  traco([[.22,1.1],[.62,.98]],.09); traco([[.2,1.1],[-.3,1.04]],.09);
  c.fillStyle = tinta; c.beginPath(); c.arc(...P(.3,1.3),.12*u,0,7); c.fill();

  // medidas (data-limpo tira os rótulos, pra quando a cena vira capa e é cortada nas laterais)
  c.font = "600 22px Figtree, system-ui, sans-serif"; c.textBaseline = "middle";
  const rotulo = (t,x,y) => { if("limpo" in cv.dataset) return; c.lineWidth = 5; c.strokeStyle = "rgba(255,255,255,.75)"; c.strokeText(t,x,y); c.fillStyle = tinta; c.fillText(t,x,y); };
  if(Hpx>0 && !("limpo" in cv.dataset)){
    const xm = xf+1.3*u; c.strokeStyle = tinta; c.lineWidth = 3;
    c.beginPath(); c.moveTo(xm,yb); c.lineTo(xm,yb-Hpx); c.moveTo(xm-8,yb); c.lineTo(xm+8,yb); c.moveTo(xm-8,yb-Hpx); c.lineTo(xm+8,yb-Hpx); c.stroke();
    rotulo("onda: "+fmt(e.fh,1)+" m", xm+16, yb-Math.max(Hpx/2,12));
  }
  c.font = "500 18px Figtree, system-ui, sans-serif"; c.textAlign = "center";
  rotulo("surfista agachado: 1,4 m", xf, yf+30); c.textAlign = "left";

  if(aurora || tarde){ c.fillStyle = "rgba(255,160,100,.10)"; c.fillRect(0,yh,W,H-yh); }
  if(chuva){ c.strokeStyle = "rgba(255,255,255,.38)"; c.lineWidth = 2;
    for(let k=0;k<150;k++){ const x = R()*W, y = R()*H; c.beginPath(); c.moveTo(x,y); c.lineTo(x-7+lado*9,y+26); c.stroke(); } }
}


/* ---------- API pública: window.TDO ---------- */
const ouvintes = [];
function emit(){ ouvintes.slice().forEach(f => { try{ f(); }catch(err){ console.error(err); } }); }
const semRede = () => (self.claude || /claude/.test(location.hostname))
  ? "A busca precisa falar com serviços de fora, e este endereço do Claude bloqueia isso. Ela funciona quando o site roda num endereço próprio."
  : "Não consegui falar com o serviço agora. Confere a internet e tenta de novo.";
function calc(pico, nivelId, dia, hora){
  const s = DADOS[pico.id];
  if(!s) return {pico, semDados:true, carregando};
  const b = base(s), nDias = Math.floor(s.tempo.length/24);
  let d = dia;
  if(d==null){ d = b.dia; const hs = horasDoDia(s, b.dia); if(b.i>hs[hs.length-1] && b.dia+1<nDias) d = b.dia+1; }
  d = clamp(d,0,nDias-1);
  const idx = horasDoDia(s,d), evs = idx.map(i=>avaliar(pico,i,nivelId)), jan = janela(evs);
  const agoraNoDia = !b.velho && d===b.dia && idx.includes(b.i);
  let e, quando, ehAgora = false;
  if(hora!=null && idx.includes(hora)){ e = evs[idx.indexOf(hora)]; quando = nomeDia(s,d,b,true)+", "+e.hora+"h"; }
  else if(agoraNoDia){ e = evs[idx.indexOf(b.i)]; quando = "agora, "+e.hora+"h"; ehAgora = true; }
  else { e = jan.top; quando = nomeDia(s,d,b,true)+", melhor hora: "+e.hora+"h"; }
  const maxF = Math.max(1.2, ...evs.map(x=>x.fh));
  const dias = [];
  for(let k=b.dia;k<nDias;k++){
    const ev = horasDoDia(s,k).map(i=>avaliar(pico,i,nivelId)), j = janela(ev);
    dias.push({k, rot:nomeDia(s,k,b,false), rotLongo:nomeDia(s,k,b,true), top:j.top, ver:veredito(j.top,nivelId), janela:j.txt, janelaTxt:j.txt?"melhor das "+j.txt:"sem janela boa", longe:k-b.dia>=7, sel:k===d});
  }
  const [dt,hr] = (s.em||"").split("T");
  return {
    pico, d, nDias, quando, ehAgora, e, ver:veredito(e,nivelId), nivelId, nivel:NIVEIS[nivelId], frase:frase(e), janela:jan.txt, janelaTxt:jan.txt?"Melhor janela: "+jan.txt+".":"Sem janela boa nesse dia.", maxF,
    diaRot:nomeDia(s,d,b,true),
    horas:evs.map(x=>Object.assign(x,{ver:veredito(x,nivelId), sel:x.i===e.i, alt:clamp(x.fh/maxF,.06,1)})),
    dias,
    cola:{olha:ROSA_NOME[oct(pico.face)], vem:ROSA_NOME[oct(pico.face+180)], bons:[-45,0,45].map(x=>ROSA[oct(pico.face+180+x)]), ruins:[-45,0,45].map(x=>ROSA[oct(pico.face+x)]), olhaI:oct(pico.face)},
    fatos:{agua:fmt(e.agua,0), roupa:roupa(e.agua), ar:fmt(e.ar,0), ceu:ceu(e.cod), nasce:(s.nasce[d]||"").slice(11), poe:(s.poe[d]||"").slice(11)},
    trad:{
      tam:{grande:cap(e.tam.curto), i:e.tam.i, regua:["joelho","cintura","peito","cabeça","+ cabeça","grande"],
           explica:e.tam.i<0?"Sem onda surfável de prancha pequena.":"Altura da onda comparada com um surfista em cima da prancha.",
           cru:"cerca de "+fmt(e.fh,1)+" m na arrebentação · swell de "+fmt(e.hs,1)+" m lá fora"},
      vento:{grande:cap(e.v.rot), explica:e.v.explica, cru:(e.v.nome?ROSA[oct(e.de)]+" ("+e.v.nome+")":"calmaria")+" · "+fmt(e.vel,0)+" km/h · rajadas de "+fmt(e.raj,0)+" km/h"},
      swell:{grande:"De "+ROSA_NOME[oct(e.dir)]+", "+fmt(e.per,0)+" segundos", explica:entrada(pico,e.dir)+" "+e.pr.txt, cru:"direção "+ROSA[oct(e.dir)]+" "+fmt(norm(e.dir),0)+"° · período médio de "+fmt(e.per,1)+" s"}
    },
    bussolaFrase:e.v.tipo==="liso"?"Quase sem vento. Mar liso.":e.v.tipo==="terral"?"A seta sai da terra e aponta pro mar: é terral. Vento bom.":e.v.tipo==="lateral"?"A seta atravessa a praia de lado: vento lateral.":"A seta sai do mar e aponta pra terra: é maral. Vento ruim.",
    cenaTexto:textoCena(e), nasceH:+(s.nasce[d]||"").slice(11,13)||5, poeH:+(s.poe[d]||"").slice(11,13)||18,
    camUrl:"https://www.youtube.com/results?search_query="+encodeURIComponent("praia "+curto(pico.nome)+" "+pico.cidade+" ao vivo câmera")+"&sp=EgJAAQ%253D%253D",
    status:{vivo:!!s.vivo, texto:s.vivo?"Previsão ao vivo, atualizada às "+s.em+".":(self.claude || /claude/.test(location.hostname)) ? "Retrato da previsão de "+(dt?dt.split("-").reverse().slice(0,2).join("/"):"")+" às "+(hr||"")+". Neste endereço ela não atualiza sozinha." : "Previsão calculada em "+(dt?dt.split("-").reverse().slice(0,2).join("/"):"")+" às "+(hr||"")+"."}
  };
}
function ir(id){ if(todos().some(p=>p.id===id)){ irPara(id); emit(); } }
/* O que a página da praia mostra quando "agora" é a hora i, pela mesma regra do calc: a própria hora, se tem luz (q 0);
   senão a melhor hora de hoje, antes de amanhecer (q 1), ou a de amanhã, depois que escurece (q 2). */
function naHora(pico, nivelId, i){
  const s = DADOS[pico.id], nDias = Math.floor(s.tempo.length/24);
  let d = Math.floor(i/24), q = 1;
  const hs = horasDoDia(s, d);
  if(hs.includes(i)) return {e:avaliar(pico,i,nivelId), q:0};
  if(i>hs[hs.length-1] && d+1<nDias){ d++; q = 2; }
  return {e:janela(horasDoDia(s,d).map(k=>avaliar(pico,k,nivelId))).top, q};
}
/* As melhores praias do catálogo. A página só carrega a previsão de poucas praias, então o build deixa pronta
   a nota de cada praia do catálogo pras próximas horas (window.TDO_TOP). Passou dessa janela o retrato tá velho: devolvo vazio.
   "quando" diz do que a maioria da lista fala: agora, hoje (ainda vai amanhecer) ou amanhã (já escureceu). */
function melhores(n){
  const t = window.TDO_TOP, vazio = Object.assign([], {quando:"agora"});
  if(!t) return vazio;
  const k = Math.max(0, Math.floor(Date.now()/3600000) - t.h0);
  if(k>=t.horas) return vazio;
  const l = CAT.map(p => {
    const x = t.picos[p.id] && t.picos[p.id][estado.nivel], c = x && x[k];
    return c ? {pico:p, nota:c[0], q:c[2]||0, ver:veredito({nota:c[0], flag:c[1]||null}, estado.nivel)} : null;
  }).filter(Boolean).sort((a,b)=>b.nota-a.nota).slice(0,n);
  const conta = q => l.filter(x=>x.q===q).length*2 > l.length;
  l.quando = conta(2) ? "amanhã" : conta(1) ? "hoje" : "agora";
  return l;
}
/* Perguntas que a galera faz sobre cada praia, respondidas com a direção dela. */
function faq(p){
  const n = curto(p.nome), olha = ROSA_NOME[oct(p.face)], vem = ROSA_NOME[oct(p.face+180)];
  const q = [
    {q:"Qual o melhor vento pra surfar em "+n+"?", a:n+" olha pra "+olha+", então o terral vem de "+vem+" (vale de "+ROSA_NOME[oct(p.face+135)]+" a "+ROSA_NOME[oct(p.face+225)]+"). Ele sopra da terra pro mar e deixa a onda lisa. Vento de "+olha+" é maral: vem do mar e bagunça a onda."},
    {q:"Que ondulação entra em "+n+"?", a:"Swell de "+olha+" entra de frente e chega com quase todo o tamanho. De "+ROSA_NOME[oct(p.face-45)]+" ou de "+ROSA_NOME[oct(p.face+45)]+" ainda entra, mas de lado e menor."}
  ];
  if(p.quem) q.push({q:n+" é boa pra quem tá começando?", a:p.quem+" "+p.onda});
  q.push({q:"Qual a melhor hora pra surfar em "+n+"?", a:"Depende do dia. O hora a hora desta página junta o tamanho da onda e o vento de cada hora e mostra a melhor janela."});
  return q;
}
window.TDO = {
  PADRAO, NIVEIS, ROSA, ROSA_NOME, estado, cat:CAT, faq, prever, dados:DADOS,
  urlPico:id => { const c = CAT.find(p=>p.id===id); return c ? c.url : null; },
  marcar:id => { if(todos().some(p=>p.id===id)) irPara(id); },
  get carregando(){ return carregando; },
  picos:todos,
  pico:() => todos().find(p=>p.id===estado.pico) || PADRAO[0],
  modelo:() => { const l = todos(); if(!l.some(p=>p.id===estado.pico)) estado.pico = l[0].id; return calc(l.find(p=>p.id===estado.pico), estado.nivel, estado.dia, estado.hora); },
  resumo:id => { const p = todos().find(x=>x.id===id); return p ? calc(p, estado.nivel, null, null) : null; },
  ranking:() => todos().map(p=>calc(p, estado.nivel, null, null)).sort((x,y)=>(y.semDados?-1:y.e.nota)-(x.semDados?-1:x.e.nota)),
  melhores, naHora,
  // modelo de uma praia do catálogo que não tá na lista da pessoa, quando a previsão dela veio junto com a página (a líder do Brasil, na home)
  resumoCat:id => { const p = todos().find(x=>x.id===id) || CAT.find(x=>x.id===id); return p && DADOS[p.id] ? calc(p, estado.nivel, null, null) : null; },
  on:f => { ouvintes.push(f); }, emit,
  iniciar:() => { emit(); return aoVivo(); },
  aoVivo,
  ir,
  setNivel:k => { if(NIVEIS[k]){ estado.nivel = k; salvar(); emit(); } },
  setDia:k => { estado.dia = k==null?null:+k; estado.hora = null; emit(); },
  setHora:i => { estado.hora = i==null?null:+i; emit(); },
  agora:() => { estado.dia = null; estado.hora = null; emit(); },
  remover:id => { MEUS = MEUS.filter(p=>p.id!==id); delete DADOS[id]; salvarPicos(); if(estado.pico===id) irPara(PADRAO[0].id); emit(); },
  setFace:(id,deg) => { const p = MEUS.find(x=>x.id===id); if(p){ p.face = norm(+deg); p.auto = false; salvarPicos(); emit(); } },
  buscar, semRede,
  adicionar:async (r, aviso) => {
    aviso = aviso || (()=>{});
    if(todos().some(p=>p.id===r.id)){ ir(r.id); return {ok:true}; }
    aviso("Lendo o desenho da costa em "+r.nome+"…");
    let olhar = null;
    try{ olhar = await olharDaPraia(r.lat, r.lon); if(olhar==null) return {ok:false, msg:"Não achei mar aberto colado em "+r.nome+". Pode ser praia de rio, lagoa ou baía bem fechada."}; }
    catch(err){ if(!err.api) return {ok:false, msg:semRede()}; }
    const pico = {id:r.id, nome:r.nome, cidade:r.onde, lat:r.lat, lon:r.lon, face:olhar==null?180:olhar, auto:olhar!=null, meu:true};
    aviso("Buscando a previsão de "+r.nome+"…");
    try{ await prever([pico]); }catch(err){ return {ok:false, msg:err.api?"Os modelos não têm previsão de mar pra esse ponto.":semRede()}; }
    if(!DADOS[pico.id]) return {ok:false, msg:"Os modelos não têm previsão de mar pra esse ponto."};
    MEUS.push(pico); if(MEUS.length>12) MEUS.shift();
    salvarPicos(); ir(pico.id); return {ok:true};
  },
  bussola, setinha, desenharCena,
  cena:(canvas, m) => desenharCena(canvas, m.pico, m.e, m.nasceH, m.poeH),
  vento, veredito, tamanho,
  u:{fmt, cap, esc, curto, oct, norm, dif, clamp, lerp, RAD},
  noticias:window.TDO_NEWS || [],
  copy:{
    nome:"Vale a queda?",
    check:"Wavecheck",
    tagline:"Previsão de surf pra quem não fala gráfico.",
    projeto:"A gente lê os mesmos modelos de onda e vento dos sites tradicionais e devolve em português de surfista: vai ou não vai, que tamanho tá, e se o vento ajuda ou atrapalha na sua praia.",
    como:[
      {t:"Veredito na lata", d:"Antes de qualquer número, a resposta: vale a queda ou fica em casa."},
      {t:"O vento certo pra cada praia", d:"Terral num pico é maral no outro. A gente faz a conta pela direção de cada praia."},
      {t:"O mar desenhado", d:"Uma cena do mar montada com a previsão, pra você chegar sabendo o que vai encontrar."}
    ],
    checkChamada:"Dá um check no mar antes de sair de casa.",
    buscaPlaceholder:"Buscar qualquer praia do Brasil",
    noticiasTitulo:"Rolou no surf",
    noticiasSub:"Matérias publicadas por aí, sempre com a fonte. Toque pra ler no site de quem escreveu.",
    patroTitulo:"Sua marca no line-up",
    patroTexto:"O projeto ainda não tem patrocinador. Esse espaço tá aberto pra marca, surf shop, pousada ou escolinha que queira aparecer pra quem checa o mar todo dia.",
    patroCta:"Quero patrocinar",
    patroAviso:"Pra apoiar ou patrocinar, chama no celular",
    contatoTel:"+5511993977531",
    contatoRot:"(11) 99397-7531",
    anuncio:"Espaço pra anúncio",
    glossario:[
      {t:"Terral", d:"Vento que sopra da terra pro mar. Segura a onda e deixa a parede lisa. Costuma aparecer cedo."},
      {t:"Maral", d:"Vento que sopra do mar pra terra. Quebra a onda antes da hora e deixa o mar picado. Costuma entrar à tarde."},
      {t:"Swell", d:"A ondulação que viaja de longe até a praia. A direção dela decide se a onda entra ou passa reto pelo pico."},
      {t:"Período", d:"Segundos entre uma onda e a próxima. Quanto maior, mais força e mais organizada a série chega."}
    ],
    fontes:"Onda, swell, vento, relevo e temperatura da água vêm dos modelos abertos do Open-Meteo. A busca de praias usa o mapa do OpenStreetMap. O tamanho na arrebentação é uma estimativa: ilhas, fundo e maré mudam o resultado. Não substitui olhar o mar antes de entrar."
  }
};
})();
