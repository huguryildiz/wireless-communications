/* ==========================================================================
   Module 1 — Introduction and radio propagation.

   The first chapter of the course. It names the parts of a wireless link,
   counts power in decibels against the noise floor, derives how the received
   power falls with distance (free space, two rays, the log-distance model),
   and adds shadowing as a Gaussian term in dB, from which the outage at a
   point and the coverage of a whole cell follow.

   Every teaching scene is a slide: one figure on the left, two to four cards
   on the right and a prediction card. A derivation is shown in full, one step
   to a line, on a scene of its own. Each teaching section closes with a
   gallery and a laboratory.

   Colour, as everywhere in this course: cyan is the transmitted signal or
   power, amber the channel (path loss, walls, the propagation path), green
   the received power, violet an intermediate quantity (a reflected ray, a
   model line before shadowing is added), red outage or an error. Noise takes
   no colour.

   Section and table numbers in the comments refer to the March 2020 draft
   of Goldsmith, Wireless Communications, posted for Stanford EE359.
   ========================================================================== */
(function(){
const P = PLOT, C = P.COL;

/* The canvas of a slide figure and of a gallery figure. */
const SZ  = o => Object.assign({w:560,h:380,pad:{l:64,r:26,t:24,b:46}}, o);
const EXO = o => Object.assign({w:520,h:250,pad:{l:64,r:26,t:24,b:42},ytarget:3}, o);
const LOG = Math.log10, PI = Math.PI, CL = 3e8;

/* ---- the physics every figure of the module draws from ---- */
/* free-space path loss in dB between isotropic antennas, d in m, f in Hz */
const fspl = (d, f) => 20*LOG(4*PI*d*f/CL);
/* the Gaussian tail; erfc by the Abramowitz and Stegun rational form 7.1.26 */
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.3275911*z);
  const y = t*(0.254829592+t*(-0.284496736+t*(1.421413741+t*(-1.453152027+t*1.061405429))))*Math.exp(-z*z);
  return x >= 0 ? y : 2-y; };
const Q = x => 0.5*erfc(x/Math.SQRT2);
const gauss = (x, s) => Math.exp(-x*x/(2*s*s))/(s*Math.sqrt(2*PI));
/* cell coverage fraction, Goldsmith (2.49) */
const cover = (a, b) => Q(a) + Math.exp((2-2*a*b)/(b*b))*Q((2-a*b)/b);

/* A seeded generator, so every scatter is the same on every build and the
   artifact stays byte-reproducible. It returns standard Gaussian samples. */
function rng(seed){
  let a = seed>>>0;
  const u = () => { a = (a + 0x6D2B79F5)>>>0; let t = a;
    t = Math.imul(t ^ (t>>>15), t | 1); t ^= t + Math.imul(t ^ (t>>>7), t | 61);
    return ((t ^ (t>>>14))>>>0) / 4294967296; };
  return () => Math.sqrt(-2*Math.log(u()+1e-12)) * Math.cos(2*PI*u());
}

/* A distance axis: the figure plots against log10(d), with d in metres, and
   names each decade in m or km. */
const dlab = v => { const m = Math.pow(10, v); return m >= 1000 ? (m/1000)+' km' : Math.round(m)+' m'; };
const decs = (lo, hi) => { const out = []; for(let k=Math.ceil(lo-1e-9); k<=hi+1e-9; k++) out.push(k); return out; };
/* The y tick on the lower edge is left out: it would sit on the first x tick. */
const yt = o => { if(o.yticksOverride || !o.ystep) return null; const out = [];
  for(let v=Math.ceil(o.yr[0]/o.ystep)*o.ystep; v<=o.yr[1]+1e-9; v+=o.ystep) if(v > o.yr[0]+1e-9) out.push(v); return out; };
const dAx = o => P.Axes(SZ(Object.assign({xlabel:'d', xticksOverride:decs(o.xr[0], o.xr[1]), xtickfmt:dlab, yticksOverride:yt(o)}, o)));

/* A bar in data coordinates, drawn under the axes. */
const bar = (a, x0, x1, y0, y1, col, op) => a.under(`<rect x="${a.sx(x0).toFixed(1)}" y="${a.sy(Math.max(y0,y1)).toFixed(1)}"
  width="${(a.sx(x1)-a.sx(x0)).toFixed(1)}" height="${Math.abs(a.sy(y0)-a.sy(y1)).toFixed(1)}" fill="${col}" opacity="${op==null?1:op}" rx="2"/>`);

/* ======================================================================
   Figures · 1.0 and 1.1
   ====================================================================== */

/* The opening: received power falling with distance, scattered around its
   mean line by shadowing, against the sensitivity of the receiver. */
function figOpenPower(){
  const g = rng(7), a = dAx({w:560, h:220, xr:[2,4], yr:[-140,-10], ylabel:'P_r\\;(\\text{dBm})', ystep:30});
  const mean = v => 40 - fspl(100, 9e8) - 35*(v-2);
  for(let i=0;i<120;i++){ const v = 2 + 2*(i+0.5)/120, p = mean(v) + 8*g();
    a.point(v, p, {r:2.6, color:p < -95 ? C.err : C.out, ringw:0}); }
  a.curve(mean, {color:C.mid, width:2.4});
  a.hline(-95, {color:C.err, dash:'6 4', opacity:1, width:1.4});
  a.note(2.05, -114, 'P_{\\min}', {tex:true, color:C.err});
  return a.svg();
}
/* The opening: the bell curve of shadowing with the outage tail. */
function figOpenBell(){
  const s = 8, M = 10, a = P.Axes(SZ({w:560, h:200, xr:[-30,30], yr:[0,0.058], xlabel:'P_r-\\bar P_r\\;(\\text{dB})',
    ylabel:'\\text{pdf}', ytickfmt:()=>'', yticksOverride:[], xstep:10}));
  a.area(x=>gauss(x,s), -30, -M, {color:C.dec.err});
  a.curve(x=>gauss(x,s), {color:C.out, width:2.4});
  a.vline(-M, {color:C.err, dash:'6 4', opacity:1});
  a.note(-M-1, 0.05, 'outage', {color:C.err, anchor:'end'});
  return a.svg();
}

/* 1.1 · a wired link beside a wireless one */
function figHard(){
  const it = [];
  const row = (y, name, chan, col, gloss) => {
    it.push({t:'box',x:30,y:y-30,w:130,h:60,label:'Transmitter',fs:15});
    it.push({t:'box',x:400,y:y-30,w:130,h:60,label:'Receiver',fs:15});
    it.push({t:'arrow',x1:160,y1:y,x2:400,y2:y});
    it.push({t:'text',x:280,y:y-16,label:chan,fs:14,color:col});
    it.push({t:'text',x:30,y:y-52,label:name,fs:16,color:C.ink,anchor:'start'});
    it.push({t:'text',x:280,y:y+50,label:gloss,fs:13});
  };
  row(90, 'Wired', 'cable: one private path', C.h, 'loss known and fixed');
  row(270, 'Wireless', 'radio: open, shared, moving', C.h, 'loss large, random and changing');
  /* the other users and the obstacles of the wireless row */
  it.push({t:'box',x:410,y:336,w:120,h:40,label:'other users',fs:13,color:C.err});
  it.push({t:'arrow',x1:470,y1:336,x2:470,y2:302});
  return P.blocks({w:560,h:390,items:it});
}

/* 1.1 · the blocks of one radio link */
function figLink(){
  const it = [], y = 110, ant = x => `M${x},${y-30} v30 M${x-9},${y-38} l9,10 l9,-10`;
  it.push({t:'box',x:10,y:y-30,w:120,h:60,label:'Transmitter',fs:14});
  it.push({t:'line',d:ant(156),color:C.in});
  it.push({t:'box',x:190,y:y-36,w:180,h:72,label:'Propagation channel',fs:14,color:C.h});
  it.push({t:'line',d:ant(404),color:C.out});
  it.push({t:'box',x:430,y:y-30,w:120,h:60,label:'Receiver',fs:14});
  it.push({t:'arrow',x1:130,y1:y,x2:148,y2:y});
  it.push({t:'arrow',x1:164,y1:y,x2:190,y2:y});
  it.push({t:'arrow',x1:370,y1:y,x2:396,y2:y});
  it.push({t:'arrow',x1:412,y1:y,x2:430,y2:y});
  it.push({t:'text',x:70,y:y+66,label:'P_t',tex:true,fs:17,color:C.in});
  it.push({t:'text',x:156,y:y+66,label:'G_t',tex:true,fs:17,color:C.in});
  it.push({t:'text',x:280,y:y+66,label:'\\text{loss }PL',tex:true,fs:17,color:C.h});
  it.push({t:'text',x:404,y:y+66,label:'G_r',tex:true,fs:17,color:C.out});
  it.push({t:'text',x:490,y:y+66,label:'P_r',tex:true,fs:17,color:C.out});
  it.push({t:'text',x:280,y:y+100,label:'path loss, shadowing, fading, noise',fs:13});
  return P.blocks({w:560,h:230,items:it});
}

/* 1.1 · a timeline of radio, with dates from Goldsmith Sec. 1.1 */
function figHistory(){
  const it = [], x = yr => 30 + (yr-1890)/(2025-1890)*500, y = 150;
  it.push({t:'line',d:`M20,${y} H550`,color:C.muted});
  const ev = [[1895,'Marconi: first radio link',-1],[1901,'radio across the Atlantic',1],
              [1979,'cellular service, Tokyo',-1],[1983,'AMPS (1G), Chicago',1],
              [1997,'first 802.11 Wi-Fi',-1],[2019,'5G deployments begin',1]];
  ev.forEach(([yr, txt, s], i)=>{
    const X = x(yr), lvl = s < 0 ? (i%4===0 ? 96 : 62) : (i%4===1 ? 204 : 238);
    it.push({t:'line',d:`M${X},${y} V${lvl+(s<0?8:-14)}`,color:C.rule});
    it.push({t:'text',x:X,y:lvl-(s<0?14:-10),label:String(yr),fs:15,color:C.ink});
    const edge = i===0 ? 'start' : i===ev.length-1 ? 'end' : 'middle';
    it.push({t:'text',x:X+(edge==='start'?-10:edge==='end'?10:0),y:lvl+(s<0?2:26),label:txt,fs:12,anchor:edge});
  });
  return P.blocks({w:560,h:290,items:it});
}

/* 1.1 · one step per cellular generation */
function figGens(){
  const it = [], g = [['1G','analog voice'],['2G','digital voice'],['3G','mobile data'],
    ['4G','mobile broadband (LTE)'],['5G','higher rate, low latency'],['6G','research']];
  g.forEach(([n, s], i)=>{
    const x = 20 + i*88, h = 50 + i*42, y = 330 - h;
    it.push({t:'box',x,y,w:82,h,label:'',color:i===5?C.mid:C.in});
    it.push({t:'text',x:x+41,y:y+24,label:n,fs:18,color:C.ink});
    it.push({t:'text',x:x+41,y:y-14,label:s,fs:11});
  });
  return P.blocks({w:560,h:350,items:it});
}

/* 1.1 · the radio spectrum from 100 MHz to 100 GHz */
function figSpectrum(){
  const it = [], x = f => 30 + (LOG(f)-8)/3*500, y = 190;
  it.push({t:'line',d:`M30,${y} H530`,color:C.muted});
  [[1e8,'100 MHz'],[1e9,'1 GHz'],[1e10,'10 GHz'],[1e11,'100 GHz']].forEach(([f,t])=>{
    it.push({t:'line',d:`M${x(f)},${y-6} V${y+6}`,color:C.muted});
    it.push({t:'text',x:x(f),y:y+26,label:t,fs:13}); });
  const bands = [[0.70e9,0.96e9,'cellular low',C.in,-70],[1.57e9,1.58e9,'GPS',C.muted,-112],
    [1.71e9,2.2e9,'cellular mid',C.in,-150],[2.40e9,2.4835e9,'Wi-Fi, Bluetooth',C.out,64],
    [3.3e9,3.8e9,'5G 3.5 GHz',C.mid,-70],[5.15e9,5.85e9,'Wi-Fi 5 GHz',C.out,104],
    [24.25e9,52.6e9,'5G mmWave',C.mid,-70]];
  bands.forEach(([a,b,t,col,dy])=>{
    const xa = x(a), w = Math.max(4, x(b)-xa);
    it.push({t:'box',x:xa,y:y-26,w,h:20,label:'',color:col});
    const ty = y + dy;
    it.push({t:'line',d:`M${xa+w/2},${y+(dy>0?-6:-26)} V${ty+(dy>0?-12:8)}`,color:C.rule});
    it.push({t:'text',x:xa+w/2,y:ty,label:t,fs:12,color:C.ink});
  });
  return P.blocks({w:560,h:320,items:it});
}

/* 1.1 · the words of a cellular system */
function figTerms(){
  const it = [], hex = (cx, cy, r) => { let d = '';
    for(let k=0;k<6;k++){ const t = PI/3*k; d += (k?'L':'M')+(cx+r*Math.cos(t)).toFixed(1)+','+(cy+r*Math.sin(t)).toFixed(1); }
    return d+'Z'; };
  it.push({t:'line',d:hex(160,180,130),color:C.rule});
  it.push({t:'line',d:hex(390,180,130),color:C.rule});
  it.push({t:'box',x:140,y:160,w:40,h:40,label:'BS',fs:13,color:C.in});
  it.push({t:'box',x:370,y:160,w:40,h:40,label:'BS',fs:13,color:C.in});
  it.push({t:'box',x:250,y:240,w:50,h:30,label:'MS',fs:13,color:C.out});
  it.push({t:'arrow',x1:180,y1:190,x2:250,y2:246});
  it.push({t:'arrow',x1:250,y1:262,x2:176,y2:204});
  it.push({t:'text',x:142,y:242,label:'uplink',fs:12});
  it.push({t:'text',x:236,y:204,label:'downlink',fs:12});
  it.push({t:'arrow',x1:300,y1:255,x2:350,y2:255});
  it.push({t:'text',x:330,y:282,label:'handoff',fs:12,color:C.mid});
  it.push({t:'text',x:160,y:66,label:'cell',fs:13,color:C.ink});
  it.push({t:'text',x:390,y:66,label:'cell',fs:13,color:C.ink});
  return P.blocks({w:560,h:330,items:it});
}

/* ======================================================================
   Figures · 1.2 decibels, noise and the link budget
   ====================================================================== */

/* Power in mW on a log axis beside the same power in dBm. */
function figDb(){
  const a = P.Axes(SZ({xr:[-3.4,3.4], yr:[-34,34], xlabel:'\\log_{10}(P/1\\;\\text{mW})', ylabel:'P\\;(\\text{dBm})',
    xticksOverride:[-3,-2,-1,0,1,2,3], yticksOverride:[-30,-20,-10,0,10,20,30]}));
  a.curve(v=>10*v, {color:C.in, width:2.4});
  [[-3,'1\\,\\mu\\text{W}',1],[0,'1\\;\\text{mW}',1],[LOG(2),'2\\;\\text{mW}',-1],[3,'1\\;\\text{W}',1]].forEach(([v,t,sd])=>{
    a.point(v, 10*v, {color:C.mid});
    if(sd > 0) a.note(v+0.12, 10*v-4, t, {tex:true, color:C.mid});
    else a.note(v-0.12, 10*v+3, t, {tex:true, color:C.mid, anchor:'end'}); });
  a.note(-3.2, 24, '\\times 10 \\;\\to\\; +10\\;\\text{dB}', {tex:true, color:C.ink});
  a.note(-3.2, 15, '\\times 2 \\;\\to\\; +3\\;\\text{dB}', {tex:true, color:C.ink});
  return a.svg();
}

/* The thermal noise floor for three channel bandwidths. */
const N0DBM = 10*LOG(1.380649e-23*290/1e-3);
function figNoise(){
  const B = [[2e5,'200\\;\\text{kHz}'],[2e7,'20\\;\\text{MHz}'],[1e8,'100\\;\\text{MHz}']];
  const a = P.Axes(SZ({xr:[0,3], yr:[-130,-80], xlabel:'\\text{bandwidth}', ylabel:'N\\;(\\text{dBm})',
    xticksOverride:[], ystep:10}));
  B.forEach(([b,t],i)=>{ const n = N0DBM + 10*LOG(b);
    bar(a, i+0.22, i+0.78, -130, n, C.noise, 0.85);
    a.note(i+0.5, n+3, n.toFixed(0)+'\\;\\text{dBm}', {tex:true, color:C.ink, anchor:'middle'});
    a.note(i+0.5, -126, t, {tex:true, color:C.ink, anchor:'middle'}); });
  return a.svg();
}

/* Received power wandering above the noise floor; the SNR is the gap. */
function figSnr(){
  const g = rng(3), pts = []; let s = 0;
  for(let i=0;i<=200;i++){ s = 0.9*s + 1.6*g(); pts.push([i/20, -70 + s]); }
  const a = P.Axes(SZ({xr:[0,10], yr:[-110,-55], xlabel:'t\\;(\\text{s})', ylabel:'\\text{power}\\;(\\text{dBm})', xstep:2, ystep:10}));
  a.hline(-101, {color:C.muted, dash:'2 3', opacity:1});
  a.note(9.9, -105, '\\text{noise floor }N', {tex:true, anchor:'end'});
  a.hline(-81, {color:C.err, dash:'6 4', opacity:1});
  a.note(9.9, -88, '\\text{required } N+\\mathrm{SNR}_{\\min}', {tex:true, color:C.err, anchor:'end'});
  a.poly(pts, {color:C.out, width:2});
  a.raw(`<line x1="${a.sx(1.2)}" y1="${a.sy(pts[24][1])}" x2="${a.sx(1.2)}" y2="${a.sy(-101)}" stroke="${C.mid}" stroke-width="2"/>`);
  a.note(1.35, -88, '\\mathrm{SNR}', {tex:true, color:C.mid});
  return a.svg();
}

/* The link budget as a staircase: each element adds or takes away dB. */
function stair(steps, sens){
  const ys = []; let p = 0;
  steps.forEach(([, v], i)=>{ p = i ? p + v : v; ys.push(p); });
  const lo = Math.min(...ys, sens==null?0:sens) - 12, hi = Math.max(...ys) + 12;
  const a = P.Axes(SZ({xr:[0, steps.length], yr:[lo, hi], xlabel:'\\text{along the link}', ylabel:'\\text{power}\\;(\\text{dBm})',
    xticksOverride:[], ystep:20}));
  steps.forEach(([t, v], i)=>{
    const col = i===0 ? C.in : (v < 0 ? C.h : (i===steps.length-1 ? C.out : C.in));
    const prev = i ? ys[i-1] : ys[0];
    if(i) a.raw(`<line x1="${a.sx(i)}" y1="${a.sy(prev)}" x2="${a.sx(i)}" y2="${a.sy(ys[i])}" stroke="${col}" stroke-width="2" stroke-dasharray="3 3"/>`);
    a.poly([[i, ys[i]], [i+1, ys[i]]], {color:i===steps.length-1 ? C.out : C.in, width:3});
    a.note(i+0.5, ys[i]+5, t, {tex:true, color:C.ink, anchor:'middle', fs:13});
  });
  if(sens!=null){ a.hline(sens, {color:C.err, dash:'6 4', opacity:1});
    a.note(steps.length-0.05, sens-6, '\\text{sensitivity}', {tex:true, color:C.err, anchor:'end'}); }
  return {a, ys};
}
function figBudget(){
  return stair([['P_t=20',20],['+G_t\\,10',10],['-PL\\,100',-100],['+G_r\\,3',3]]).a.svg();
}
function figMargin(){
  const {a, ys} = stair([['P_t=20',20],['+G_t\\,10',10],['-PL\\,100',-100],['+G_r\\,3',3]], -85);
  a.raw(`<line x1="${a.sx(3.5)}" y1="${a.sy(ys[3])}" x2="${a.sx(3.5)}" y2="${a.sy(-85)}" stroke="${C.mid}" stroke-width="2.4"/>`);
  a.note(3.42, -76, '18\\;\\text{dB}', {tex:true, color:C.mid, anchor:'end'});
  return a.svg();
}
/* Example 1: the Wi-Fi link of the worked example */
const EX1 = (() => { const L = fspl(30, 2.4e9) + 2*3.4; return {fs:fspl(30, 2.4e9), L, Pr:20+2+0-L}; })();
function figExWifi(){
  return stair([['P_t=20',20],['+G_t\\,2',2],['-PL\\,69.6',-EX1.fs],['-\\text{walls}\\,6.8',-6.8],['+G_r\\,0',0]], -82).a.svg();
}

/* ======================================================================
   Figures · 1.3 path loss
   ====================================================================== */

/* Path loss, shadowing and fading on three scales of distance. */
function figScales(){
  const g = rng(21), a = dAx({xr:[1.5,3.5], yr:[-120,-30], ylabel:'P_r\\;(\\text{dBm})', ystep:30});
  const mean = v => -40 - 35*(v-1.5);
  let s = 0; const sh = [], fa = [];
  for(let i=0;i<=600;i++){ const v = 1.5 + 2*i/600; if(i%15===0) s = 0.7*s + 3.2*g();
    sh.push([v, mean(v)+s]);
    fa.push([v, mean(v)+s + 10*LOG(Math.max(0.01, (g()**2 + g()**2)/2))]); }
  a.poly(fa, {color:C.noise, width:1});
  a.poly(sh, {color:C.mid, width:2});
  a.curve(mean, {color:C.h, width:2.6});
  a.note(3.45, -48, '\\text{path loss}', {tex:true, color:C.h, anchor:'end'});
  a.note(3.45, -58, '+\\text{shadowing}', {tex:true, color:C.mid, anchor:'end'});
  a.note(3.45, -68, '+\\text{fading}', {tex:true, color:C.muted, anchor:'end'});
  return a.svg();
}

/* Reflection, diffraction and scattering on a street. */
function figMech(){
  const it = [];
  it.push({t:'box',x:20,y:120,w:40,h:40,label:'BS',fs:13,color:C.in});
  it.push({t:'box',x:220,y:60,w:110,h:130,label:'building',fs:13,color:C.muted});
  it.push({t:'line',d:'M20,300 H540',color:C.muted});
  it.push({t:'box',x:470,y:250,w:50,h:30,label:'MS',fs:13,color:C.out});
  it.push({t:'line',d:'M60,140 L391,300 L470,262',color:C.h});
  it.push({t:'text',x:391,y:322,label:'reflection',fs:12,color:C.h});
  it.push({t:'line',d:'M60,130 L330,60 L480,250',color:C.mid});
  it.push({t:'text',x:432,y:120,label:'diffraction',fs:12,color:C.mid});
  it.push({t:'line',d:'M60,150 L130,220',color:C.in});
  for(let k=0;k<5;k++){ const t = -0.4 + 0.25*k; it.push({t:'line',d:`M130,220 l${(40*Math.cos(t)).toFixed(1)},${(40*Math.sin(t)).toFixed(1)}`,color:C.in}); }
  it.push({t:'text',x:88,y:262,label:'scattering',fs:12,color:C.in});
  return P.blocks({w:560,h:340,items:it});
}

/* Free-space path loss against distance: 20 dB per decade. */
function figFriis(){
  const a = dAx({xr:[0,4], yr:[20,130], ylabel:'PL\\;(\\text{dB})', ystep:20});
  a.curve(v=>fspl(Math.pow(10,v), 2.4e9), {color:C.h, width:2.6});
  a.note(2.5, fspl(320, 2.4e9)+14, '+20\\;\\text{dB per decade}', {tex:true, color:C.mid, anchor:'end'});
  a.note(3.95, 34, 'f=2.4\\;\\text{GHz},\\;G_t=G_r=1', {tex:true, anchor:'end'});
  return a.svg();
}

/* The same distance at three carriers, isotropic antennas. */
function figFreq(){
  const a = dAx({xr:[0,3.7], yr:[20,130], ylabel:'PL\\;(\\text{dB})', ystep:20});
  [[9e8,'0.9\\;\\text{GHz}',C.in],[3.5e9,'3.5\\;\\text{GHz}',C.mid],[28e9,'28\\;\\text{GHz}',C.h]].forEach(([f,t,col])=>{
    a.poly([[0, fspl(1, f)], [3, fspl(1000, f)]], {color:col, width:2.4});
    a.note(3.06, fspl(1000, f)-2, t, {tex:true, color:col}); });
  a.note(0.05, 122, '\\text{isotropic antennas}', {tex:true});
  return a.svg();
}

/* The two-ray model: exact received power (2.13) with R = -1, and its
   segments, for h_t = 50 m, h_r = 2 m at 900 MHz, normalised to 0 dB at 1 m. */
const TR = {ht:50, hr:2, f:9e8};
const twoRay = d => { const lam = CL/TR.f, d0 = Math.hypot(d, TR.ht-TR.hr), d1 = Math.hypot(d, TR.ht+TR.hr);
  const ph = 2*PI*(d1-d0)/lam, re = Math.cos(2*PI*d0/lam)/d0 - Math.cos(2*PI*d1/lam)/d1,
        im = -Math.sin(2*PI*d0/lam)/d0 + Math.sin(2*PI*d1/lam)/d1;
  return 10*LOG((re*re+im*im)*(lam/(4*PI))**2) - 10*LOG((lam/(4*PI))**2); };
function figTwoRay(){
  const dc = 4*TR.ht*TR.hr/(CL/TR.f);
  const far = 20*LOG(4*PI*TR.ht*TR.hr/(CL/TR.f));          /* the d^4 asymptote at 1 m, (2.19) */
  const a = dAx({xr:[0,5], yr:[-160,-10], ylabel:'P_r/P_{\\text{fs}}(1\\;\\text{m})\\;(\\text{dB})', ystep:40});
  a.curve(v=>twoRay(Math.pow(10,v)), {color:C.out, width:1.8, n:3000});
  a.poly([[LOG(TR.ht), -20*LOG(TR.ht)], [LOG(dc), -20*LOG(dc)]], {color:C.mid, width:2.2, dash:'7 4'});
  a.poly([[LOG(dc), far-40*LOG(dc)], [5, far-200]], {color:C.mid, width:2.2, dash:'7 4'});
  a.vline(LOG(dc), {color:C.mid});
  a.note(LOG(dc)+0.06, -146, 'd_c', {tex:true, color:C.mid});
  a.note(1.75, -20, '-20\\;\\text{dB/decade}', {tex:true, color:C.mid});
  a.note(4.9, -154, '-40\\;\\text{dB/decade}', {tex:true, color:C.mid, anchor:'end'});
  return a.svg();
}
/* The geometry of the two rays. */
function figTwoRayGeom(){
  const it = [], gy = 300, tx = 60, rx = 500, ht = 200, hr = 90;
  it.push({t:'line',d:`M20,${gy} H540`,color:C.muted});
  it.push({t:'line',d:`M${tx},${gy} V${gy-ht}`,color:C.in});
  it.push({t:'line',d:`M${rx},${gy} V${gy-hr}`,color:C.out});
  const xr = tx + (rx-tx)*ht/(ht+hr);
  it.push({t:'line',d:`M${tx},${gy-ht} L${rx},${gy-hr}`,color:C.in});
  it.push({t:'line',d:`M${tx},${gy-ht} L${xr},${gy} L${rx},${gy-hr}`,color:C.mid});
  it.push({t:'text',x:280,y:gy-ht+40,label:'d_0',tex:true,fs:17,color:C.in});
  it.push({t:'text',x:200,y:gy-16,label:'d_1=d_{11}+d_{12}',tex:true,fs:15,color:C.mid});
  it.push({t:'text',x:tx-26,y:gy-ht/2,label:'h_t',tex:true,fs:17,color:C.ink});
  it.push({t:'text',x:rx+24,y:gy-hr/2,label:'h_r',tex:true,fs:17,color:C.ink});
  it.push({t:'arrow',x1:280,y1:gy+28,x2:rx,y2:gy+28});
  it.push({t:'arrow',x1:280,y1:gy+28,x2:tx,y2:gy+28});
  it.push({t:'text',x:280,y:gy+50,label:'d',tex:true,fs:17,color:C.ink});
  it.push({t:'text',x:xr,y:gy+12,label:'R',tex:true,fs:15,color:C.mid});
  return P.blocks({w:560,h:370,items:it});
}

/* The log-distance model for three exponents, reference 1 m in free space. */
function figLogDist(){
  const K = fspl(1, 2.4e9), a = dAx({xr:[0,3.5], yr:[20,170], ylabel:'PL\\;(\\text{dB})', ystep:30});
  [[2,C.in],[3,C.mid],[4,C.h]].forEach(([n,col])=>{
    a.poly([[0, K], [3, K+30*n]], {color:col, width:2.4});
    a.note(3.06, K+30*n-3, '\\gamma='+n, {tex:true, color:col}); });
  return a.svg();
}

/* Typical path-loss exponents, Goldsmith Table 2.1. */
const EXPS = [['urban macrocell',3.7,6.5],['urban microcell',2.7,3.5],['office, same floor',1.6,3.5],
  ['office, several floors',2,6],['store',1.8,2.2],['factory',1.6,3.3],['home',3,3]];
function figExponents(){
  const a = P.Axes(SZ({xr:[1,7], yr:[0.5,7.5], xlabel:'\\gamma', ylabel:'', xstep:1, yticksOverride:[], pad:{l:190,r:26,t:24,b:46}}));
  EXPS.forEach(([t,lo,hi],i)=>{ const y = 7-i;
    if(hi > lo) bar(a, lo, hi, y-0.28, y+0.28, C.h, 0.85); else a.point(lo, y, {color:C.h, r:6});
    a.raw(`<text x="${a.sx(1)-12}" y="${a.sy(y)+5}" text-anchor="end" font-size="14" fill="${C.ink}">${t}</text>`); });
  a.vline(2, {color:C.in});
  a.note(2.05, 7.4, '\\text{free space}', {tex:true, color:C.in});
  return a.svg();
}

/* Hata's model at 900 MHz, h_t = 30 m, h_r = 1.5 m (small or medium city),
   Goldsmith (2.63)-(2.65) with K = 40.94 for the rural curve. */
const hata = (dkm, kind) => { const f = 900, ht = 30, hr = 1.5;
  const ahr = (1.1*LOG(f)-0.7)*hr - (1.56*LOG(f)-0.8);
  const u = 69.55 + 26.16*LOG(f) - 13.82*LOG(ht) - ahr + (44.9-6.55*LOG(ht))*LOG(dkm);
  return kind==='urban' ? u : kind==='suburban' ? u - 2*LOG(f/28)**2 - 5.4 : u - 4.78*LOG(f)**2 + 18.33*LOG(f) - 40.94; };
function figHata(){
  const a = dAx({xr:[3,4.75], yr:[80,180], ylabel:'PL\\;(\\text{dB})', ystep:20});
  [['urban',C.h],['suburban',C.mid],['rural',C.in]].forEach(([k,col])=>{
    a.poly([[3, hata(1, k)], [LOG(2e4), hata(20, k)]], {color:col, width:2.4});
    a.note(LOG(2e4)+0.04, hata(20, k)-2, '\\text{'+k+'}', {tex:true, color:col}); });
  return a.svg();
}

/* Partition losses near 1 GHz, Goldsmith Table 2.5. */
const WALLS = [['cloth partition',1.4],['double plasterboard',3.4],['foil insulation',3.9],
  ['concrete wall',13],['aluminium siding',20.4],['all metal',26]];
function figIndoor(){
  const a = P.Axes(SZ({xr:[0,30], yr:[0.5,6.5], xlabel:'\\text{loss}\\;(\\text{dB})', ylabel:'', xstep:5, yticksOverride:[], pad:{l:190,r:26,t:24,b:46}}));
  WALLS.forEach(([t,v],i)=>{ const y = 6-i;
    bar(a, 0, v, y-0.3, y+0.3, C.h, 0.85);
    a.note(v+0.6, y-0.15, String(v), {color:C.ink});
    a.raw(`<text x="${a.sx(0)-12}" y="${a.sy(y)+5}" text-anchor="end" font-size="14" fill="${C.ink}">${t}</text>`); });
  return a.svg();
}

/* Example 3: received power against distance and the sensitivity line. */
const EX3 = (() => { const L0 = fspl(100, 9e8), Lmax = 30+10+0-(-95), R = 100*Math.pow(10, (Lmax-L0)/35); return {L0, Lmax, R}; })();
function figRadius(){
  const a = dAx({xr:[2,4.5], yr:[-140,-30], ylabel:'P_r\\;(\\text{dBm})', ystep:20});
  a.curve(v=>40 - EX3.L0 - 35*(v-2), {color:C.out, width:2.6});
  a.hline(-95, {color:C.err, dash:'6 4', opacity:1});
  a.note(2.05, -101, 'P_{\\min}=-95\\;\\text{dBm}', {tex:true, color:C.err});
  a.vline(LOG(EX3.R), {color:C.mid, opacity:1});
  a.point(LOG(EX3.R), -95, {color:C.mid});
  a.note(LOG(EX3.R)+0.05, -60, 'R\\approx 6.5\\;\\text{km}', {tex:true, color:C.mid});
  return a.svg();
}

/* ======================================================================
   Figures · 1.4 shadowing and coverage
   ====================================================================== */

/* Simulated measurements scattered around the mean path-loss line. */
function figScatter(){
  const g = rng(13), a = dAx({xr:[2,3.5], yr:[-120,-10], ylabel:'P_r\\;(\\text{dBm})', ystep:20});
  const mean = v => 40 - EX3.L0 - 35*(v-2);
  for(let i=0;i<90;i++){ const v = 2 + 1.5*(i+0.5)/90; a.point(v, mean(v)+8*g(), {r:3, color:C.out, ringw:0}); }
  a.curve(mean, {color:C.mid, width:2.6});
  a.note(3.45, -18, '\\text{simulated: }\\gamma=3.5,\\;\\sigma=8\\;\\text{dB}', {tex:true, anchor:'end'});
  return a.svg();
}

/* The spread in dB around the line, with a Gaussian of the same sigma. */
function figShadow(){
  const g = rng(13), s = 8, bins = new Array(16).fill(0), N = 400;
  for(let i=0;i<N;i++){ const x = s*g(), k = Math.floor((x+32)/4); if(k>=0 && k<16) bins[k]++; }
  const a = P.Axes(SZ({xr:[-32,32], yr:[0,0.06], xlabel:'\\psi_{\\text{dB}}-\\mu\\;(\\text{dB})', ylabel:'\\text{density}', ytickfmt:()=>'', yticksOverride:[], xstep:8}));
  bins.forEach((c,k)=>bar(a, -32+4*k+0.3, -28+4*k-0.3, 0, c/(N*4), C.mid, 0.45));
  a.curve(x=>gauss(x,s), {color:C.out, width:2.6});
  a.span(-s, s, gauss(s,s)+0.004, '\\pm\\sigma', {tex:true, color:C.ink});
  return a.svg();
}

/* The combined model: the mean line with a band of one sigma. */
function figBand(){
  const a = dAx({xr:[2,3.5], yr:[-120,-10], ylabel:'P_r\\;(\\text{dBm})', ystep:20});
  const mean = v => 40 - EX3.L0 - 35*(v-2);
  a.under(`<path d="M${a.sx(2)},${a.sy(mean(2)+8)} L${a.sx(3.5)},${a.sy(mean(3.5)+8)} L${a.sx(3.5)},${a.sy(mean(3.5)-8)} L${a.sx(2)},${a.sy(mean(2)-8)} Z" fill="${C.dec.mid}"/>`);
  a.curve(mean, {color:C.mid, width:2.6});
  a.curve(v=>mean(v)+8, {color:C.mid, width:1.2, dash:'5 4'});
  a.curve(v=>mean(v)-8, {color:C.mid, width:1.2, dash:'5 4'});
  a.note(2.3, mean(2.3)+12, '\\bar P_r(d)\\pm\\sigma', {tex:true, color:C.mid});
  return a.svg();
}

/* Outage: the tail of the bell below P_min, here with M = 8 dB, sigma = 8 dB. */
function figOutage(M, s){
  M = M ?? 8; s = s ?? 8;
  const pk = gauss(0, s), a = P.Axes(SZ({xr:[-32,32], yr:[0,1.15*pk], xlabel:'P_r\\;(\\text{dB relative to }\\bar P_r)', ylabel:'\\text{density}', ytickfmt:()=>'', yticksOverride:[], xstep:8}));
  a.area(x=>gauss(x,s), -32, -M, {color:C.dec.err});
  a.curve(x=>gauss(x,s), {color:C.out, width:2.6});
  a.vline(-M, {color:C.err, dash:'6 4', opacity:1});
  a.note(-M-1, 1.04*pk, 'P_{\\min}', {tex:true, color:C.err, anchor:'end'});
  a.span(-M, 0, 0.82*pk, 'M', {tex:true, color:C.mid});
  a.note(-20, 0.24*pk, 'P_{\\text{out}}', {tex:true, color:C.err, anchor:'middle'});
  return a.svg();
}

/* The Q function with the three reliability margins marked. */
function figQ(){
  const a = P.Axes(SZ({xr:[0,3.2], yr:[0,0.5], xlabel:'z=M/\\sigma', ylabel:'Q(z)', xstep:0.5, ystep:0.1}));
  a.curve(Q, {color:C.err, width:2.6});
  [[1.2816,'10\\%'],[1.6449,'5\\%'],[2.3263,'1\\%']].forEach(([z,t])=>{
    a.point(z, Q(z), {color:C.mid});
    a.note(z+0.05, Q(z)+0.03, t, {tex:true, color:C.mid}); });
  return a.svg();
}

/* A cell with random shadowing: locations above P_min in green, outage in
   red. gamma = 3.5, sigma = 8 dB, P_min equal to the mean power at the edge. */
function figCoverMap(h){
  h = h || 390;
  const g = rng(31), N = 36, s = 8, gam = 3.5, it = [];
  const cx = 280, cy = h/2, R = h/2-20, cell = 2*R/N;
  let svg = '';
  for(let i=0;i<N;i++) for(let j=0;j<N;j++){
    const x = -R + (i+0.5)*cell, y = -R + (j+0.5)*cell, r = Math.hypot(x,y);
    const z = g();
    if(r > R) continue;
    const p = -10*gam*LOG(Math.max(r, 4)/R) + s*z;      /* dB above P_min */
    svg += `<rect x="${(cx+x-cell/2).toFixed(1)}" y="${(cy+y-cell/2).toFixed(1)}" width="${cell.toFixed(1)}" height="${cell.toFixed(1)}" fill="${p >= 0 ? C.out : C.err}" opacity="${p >= 0 ? 0.35 : 0.8}"/>`;
  }
  it.push({t:'box',x:cx-14,y:cy-14,w:28,h:28,label:'BS',fs:11,color:C.in});
  return P.blocks({w:560,h,items:it}).replace('>', `>${svg}<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${C.mid}" stroke-width="2" stroke-dasharray="6 4"/>`);
}

/* Coverage C against sigma for three exponents, a = 0. */
function figCoverCurve(){
  const a = P.Axes(SZ({xr:[2,14], yr:[0.5,1], xlabel:'\\sigma\\;(\\text{dB})', ylabel:'C', xstep:2, ystep:0.1}));
  [[2,C.in],[4,C.mid],[6,C.h]].forEach(([gam,col])=>{
    a.curve(s=>cover(0, 10*gam*LOG(Math.E)/s), {color:col, width:2.4});
    a.note(13.8, cover(0, 10*gam*LOG(Math.E)/13.8)+0.02, '\\gamma='+gam, {tex:true, color:col, anchor:'end'}); });
  a.hline(0.5, {color:C.muted});
  return a.svg();
}

/* ======================================================================
   Galleries
   ====================================================================== */
function realGallery(cfg){
  return { id:cfg.id, module:'M1', nav:cfg.nav, title:cfg.title,
    objective:cfg.objective, keywords:cfg.keywords,
    budget:cfg.budget||'a gallery of four everyday cases. Each figure is one example',
    slide:true, steps:cfg.notes.length-1, blocks:[
    {t:'eyebrow', text:cfg.eyebrow},
    {t:'title', text:cfg.title},
    {t:'cols', ratio:'c-8-4', fill:true, left:[
      {t:'grid', cols:2, gap:'18px 22px', items:cfg.figs.map(([svg,cap])=>[{t:'fig', frame:true, svg, caption:cap}])}
    ], right:cfg.notes.map((n,i)=>i ? {t:'reveal', at:i, items:[n]} : n)}
  ]};
}

/* 1.2 · decibels, noise and budgets in everyday links */
const REAL_BUDGET = realGallery({ id:'m1-real-budget', nav:'Link budgets around us',
  title:'Link budgets around us', eyebrow:'Chapter 1 · Decibels, noise and the link budget',
  objective:'Read the free-space loss and the noise floor of four everyday links in dB.',
  keywords:'examples earbuds bluetooth satellite television geostationary wi-fi channel noise floor phone receiver noise figure',
  figs:[
    [()=>{ const a=P.Axes(EXO({xr:[0,2],yr:[0,60],xlabel:'d\\;(\\text{m})',ylabel:'PL\\;(\\text{dB})',xstep:0.5,ystep:20}));
      a.curve(d=>d>0.05?fspl(d,2.44e9):NaN,{color:C.h,width:2.4}); a.point(1,fspl(1,2.44e9),{color:C.mid});
      return a.svg(); }, 'Earbuds and a phone at $2.44$ GHz. At $1$ m the free-space loss is already $40.2$ dB.'],
    [()=>{ const a=P.Axes(EXO({xr:[0,3],yr:[-110,-85],xlabel:'\\text{receiver}',ylabel:'N\\;(\\text{dBm})',xticksOverride:[],ystep:10}));
      bar(a,0.3,1.2,-110,N0DBM+73.01,C.noise,0.85); bar(a,1.8,2.7,-110,N0DBM+73.01+7,C.noise,0.85);
      a.note(0.75,-98,'\\text{thermal}',{tex:true,anchor:'middle',color:C.ink}); a.note(2.25,-91,'+7\\;\\text{dB NF}',{tex:true,anchor:'middle',color:C.ink});
      return a.svg(); }, 'A $20$ MHz channel at $290$ K has a thermal floor of $-101$ dBm. A noise figure of $7$ dB lifts it to $-94$ dBm.'],
    [()=>{ const a=P.Axes(EXO({xr:[0,4],yr:[180,215],xlabel:'f\\;(\\text{GHz})',ylabel:'PL\\;(\\text{dB})',xticksOverride:[1,2,3],xtickfmt:v=>String(4*v),ystep:10}));
      a.curve(x=>x>0.05?fspl(35786e3,4*x*1e9):NaN,{color:C.h,width:2.4}); a.point(3,fspl(35786e3,12e9),{color:C.mid});
      return a.svg(); }, 'A dish aimed at a geostationary satellite, $35\\,786$ km above the equator. At $12$ GHz the free-space loss is about $205$ dB.'],
    [()=>{ const a=P.Axes(EXO({xr:[0,3],yr:[60,85],xlabel:'f',ylabel:'PL\\;(\\text{dB})',xticksOverride:[],ystep:10}));
      bar(a,0.3,1.2,60,fspl(30,2.4e9),C.h,0.85); bar(a,1.8,2.7,60,fspl(30,5e9),C.h,0.85);
      a.note(0.75,fspl(30,2.4e9)+2,'2.4\\;\\text{GHz}',{tex:true,anchor:'middle',color:C.ink}); a.note(2.25,fspl(30,5e9)+2,'5\\;\\text{GHz}',{tex:true,anchor:'middle',color:C.ink});
      return a.svg(); }, 'A laptop $30$ m from a Wi-Fi router. Between isotropic antennas the $5$ GHz band loses $6.4$ dB more than $2.4$ GHz.']
  ],
  notes:[
    {t:'note', kind:'def', head:'Sums, not products', html:'Each figure is one line of a budget. In dB a long chain of gains and losses is added, so a link is checked with a pencil.'},
    {t:'note', kind:'warn', head:'Noise grows with bandwidth', html:'Each tenfold increase in bandwidth adds $10$ dB of noise. A wide channel needs more received power for the same SNR.'},
    {t:'note', kind:'ok', head:'Satellite antenna gains', html:'A satellite link closes over $205$ dB because both ends use high-gain dishes. Their gains enter the budget as plus signs.'}
  ]});

/* 1.3 · path loss in everyday places */
const REAL_PATH = realGallery({ id:'m1-real-path', nav:'Path loss around us',
  title:'Path loss around us', eyebrow:'Chapter 1 · Path loss',
  objective:'Recognise frequency, ground reflection, walls and city clutter in four everyday links.',
  keywords:'examples millimetre wave 28 ghz two-ray highway critical distance office walls plasterboard concrete hata city 900 mhz',
  figs:[
    [()=>{ const a=dAx({w:520,h:250,pad:{l:64,r:26,t:24,b:42},xr:[1,3],yr:[40,140],ylabel:'PL\\;(\\text{dB})',ystep:40});
      a.curve(v=>fspl(Math.pow(10,v),9e8),{color:C.in,width:2.2}); a.curve(v=>fspl(Math.pow(10,v),28e9),{color:C.h,width:2.2});
      return a.svg(); }, 'A $28$ GHz small cell beside a $900$ MHz macro cell. With isotropic antennas the higher carrier loses $29.9$ dB more at every distance.'],
    [()=>{ const a=dAx({w:520,h:250,pad:{l:64,r:26,t:24,b:42},xr:[1,4],yr:[-140,-20],ylabel:'P_r/P_{\\text{fs}}(1\\;\\text{m})\\;(\\text{dB})',ystep:40});
      const dc=400, far=20*LOG(4*PI*10*1.5/0.15); a.poly([[1,-20],[LOG(dc),-20*LOG(dc)]],{color:C.mid,width:2.2});
      a.poly([[LOG(dc),far-40*LOG(dc)],[4,far-160]],{color:C.mid,width:2.2}); a.vline(LOG(dc),{color:C.mid});
      return a.svg(); }, 'A roadside unit $10$ m high talks to a car antenna at $1.5$ m, at $2$ GHz. Far beyond $d_c=400$ m the two rays cancel more and more, and the loss grows by $40$ dB per decade.'],
    [()=>{ const a=P.Axes(EXO({xr:[0,4],yr:[0,25],xlabel:'\\text{wall}',ylabel:'\\text{loss}\\;(\\text{dB})',xticksOverride:[],ystep:5}));
      let y=0; [[3.4,'plaster'],[3.4,'plaster'],[13,'concrete']].forEach(([v,t],i)=>{ bar(a,0.5+i*1.1,1.4+i*1.1,y,y+v,C.h,0.85); y+=v;
        a.note(0.95+i*1.1,y+1.4,'\\text{'+t+'}',{tex:true,anchor:'middle',color:C.ink}); });
      return a.svg(); }, 'A desk two plasterboard walls and one concrete wall from the access point. The walls add $3.4+3.4+13=19.8$ dB to the path loss.'],
    [()=>{ const a=dAx({w:520,h:250,pad:{l:64,r:26,t:24,b:42},xr:[3,4.3],yr:[80,170],ylabel:'PL\\;(\\text{dB})',ystep:30});
      a.curve(v=>hata(Math.pow(10,v)/1000,'urban'),{color:C.h,width:2.2}); a.curve(v=>fspl(Math.pow(10,v),9e8),{color:C.in,width:2.2,dash:'6 4'});
      return a.svg(); }, 'A $900$ MHz macro cell in a city, mast $30$ m. Hata gives $126$ dB at $1$ km, about $35$ dB above free space.']
  ],
  notes:[
    {t:'note', kind:'def', head:'Frequency', html:'Free-space loss grows with $20\\log_{10}f$. A higher band needs more antenna gain to reach the same range.'},
    {t:'note', kind:'warn', head:'Clutter', html:'Walls, the ground and buildings raise the loss above free space. In a city the slope is about $35$ dB per decade, not $20$.'},
    {t:'note', kind:'ok', head:'One line per environment', html:'Each case is a straight line in dB against $\\log_{10}d$. Only the start and the slope change.'}
  ]});

/* 1.4 · shadowing and coverage in everyday places */
const REAL_SHADOW = realGallery({ id:'m1-real-shadow', nav:'Shadowing around us',
  title:'Shadowing around us', eyebrow:'Chapter 1 · Shadowing and coverage',
  objective:'Recognise shadowing along a street, the margin it costs, and its effect on a whole cell.',
  keywords:'examples shadowing street decorrelation distance fade margin 99 percent coverage map drive test operator',
  figs:[
    [()=>{ const g=rng(5),pts=[];let s=8*g(); for(let i=0;i<=400;i++){ const x=i; s=Math.exp(-1/50)*s+8*Math.sqrt(1-Math.exp(-2/50))*g(); pts.push([x,s]); }
      const a=P.Axes(EXO({xr:[0,400],yr:[-25,25],xlabel:'\\text{position}\\;(\\text{m})',ylabel:'\\psi_{\\text{dB}}\\;(\\text{dB})',xstep:100,ystep:10}));
      a.poly(pts,{color:C.mid,width:1.8}); return a.svg(); }, 'Walking along a street, the shadowing changes over tens of metres. This trace is simulated with $\\sigma=8$ dB and $X_c=50$ m.'],
    [()=>{ const a=P.Axes(EXO({xr:[0,25],yr:[0,0.5],xlabel:'M\\;(\\text{dB})',ylabel:'P_{\\text{out}}',xstep:5,ystep:0.1}));
      a.curve(M=>Q(M/8),{color:C.err,width:2.4}); a.point(18.61,0.01,{color:C.mid});
      return a.svg(); }, 'With $\\sigma=8$ dB an operator who wants $99\\%$ at the edge keeps $2.33\\times8=18.6$ dB in hand.'],
    [()=>figCoverMap(250), 'A simulated cell with $\\gamma=3.5$ and $\\sigma=8$ dB. Red squares are in outage, even some near the base station.'],
    [()=>{ const a=P.Axes(EXO({xr:[0,12],yr:[0.5,1],xlabel:'\\text{edge margin}\\;(\\text{dB})',ylabel:'C',xstep:3,ystep:0.1}));
      const b=10*3.5*LOG(Math.E)/8; a.curve(M=>cover(-M/8,b),{color:C.out,width:2.4}); a.point(8,cover(-1,b),{color:C.mid});
      return a.svg(); }, 'The covered share of the same cell as the edge margin grows. An $8$ dB margin covers $94\\%$ of the area.']
  ],
  notes:[
    {t:'note', kind:'def', head:'Slow and random', html:'Shadowing stays nearly the same over a few metres and changes over tens of metres. It is a random term, so it is planned for, not predicted.'},
    {t:'note', kind:'warn', head:'Margin is power', html:'Every dB of margin is a dB of transmit power or antenna gain. Each step up in reliability costs more dB than the last.'},
    {t:'note', kind:'ok', head:'Edge and area', html:'The edge is the worst place in the cell. The share of the area that is covered is always higher than the reliability at the edge.'}
  ]});

/* ======================================================================
   Recall glyphs for the summary deck
   ====================================================================== */
const G1 = (()=>{
  const sv = body => `<svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  return {
    db:   sv('<path d="M8 40 L40 8"/><path d="M8 40 H40"/>'),
    noise:sv('<path d="M6 30 l4 -6 l4 9 l4 -12 l4 10 l4 -7 l4 8 l4 -5 l4 6"/>'),
    stair:sv('<path d="M6 14 H16 V8 H26 V36 H34 V30 H42"/>'),
    friis:sv('<circle cx="14" cy="24" r="4"/><path d="M22 14 a14 14 0 0 1 0 20"/><path d="M28 9 a20 20 0 0 1 0 30"/>'),
    two:  sv('<path d="M8 10 V40 M40 22 V40 M8 10 L40 22 M8 10 L26 40 L40 22"/>'),
    slope:sv('<path d="M6 10 L42 38"/><path d="M6 10 L42 26"/>'),
    bell: sv('<path d="M4 40 C14 40 16 10 24 10 C32 10 34 40 44 40"/>'),
    tail: sv('<path d="M4 40 C14 40 16 10 24 10 C32 10 34 40 44 40"/><path d="M4 40 C8 40 10 36 12 32 V40 Z" fill="currentColor"/>'),
    cell: sv('<circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="3" fill="currentColor"/>')
  };
})();

const SC = [

/* ---------------------------------------------------------------- 1.0 ---- */
{ id:'m1-open', module:'M1', nav:'Chapter 1 opening', title:'Introduction and Radio Propagation',
  objective:'See where the received power of a radio link comes from and why it is random.',
  keywords:'chapter 1 overview wireless link decibel noise link budget path loss free space two ray log distance shadowing outage coverage',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Introduction and radio propagation'},
  {t:'title', level:1, text:'Introduction and Radio Propagation'},
  {t:'lede', text:'A radio link works when the received power stays above what the receiver needs. Distance, obstacles and noise decide whether it does.'},
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
      {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">The mean received power falls by $10\\gamma$ dB for each tenfold increase in distance. In free space $\\gamma=2$; in a city $\\gamma$ is about $3$ to $4$.</span>'},
      {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">Obstacles scatter the power around that line by a Gaussian term in dB. A margin of $M$ dB keeps the outage at $Q(M/\\sigma)$.</span>'}
    ]}
  ], right:[
    {t:'grid', cols:1, gap:'10px', items:[
      [{t:'fig', svg:figOpenPower}],
      [{t:'fig', svg:figOpenBell}]
    ]}
  ]}
]},

/* ---------------------------------------------------------------- 1.1 ---- */
{ id:'m1-hard', module:'M1', nav:'Wireless channel challenges', title:'Wireless channel challenges',
  objective:'Name the three properties that make a radio channel harder than a cable.',
  keywords:'wireless versus wired shared medium time varying channel limited power limited spectrum interference mobility',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Wireless communications today'},
  {t:'title', text:'Wireless Channel Challenges'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figHard,
      caption:'A cable is one private path with a known loss. A radio path is open to other users and changes as people and objects move.'}
  ], right:[
    {t:'note', kind:'def', head:'Shared', html:'Every transmitter in a band reaches every receiver in it. One user\'s signal is the next user\'s <b>interference</b>.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Changing and lossy', html:'The loss between two antennas is large and it changes as the mobile moves. Battery power and licensed spectrum are both limited.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A phone moves behind a large building while the base station stays fixed.<div class="nsep"></div>What changes first?',
        ask:{key:'m1-hard', choices:['the received power','the transmit power','the carrier frequency'], answer:0,
          why:'The building adds loss to the path, so less power arrives. The transmitter has not changed.'}}]}
  ]}
]},

{ id:'m1-link', module:'M1', nav:'The parts of a wireless link', title:'The parts of a wireless link',
  objective:'Name the blocks of a radio link and the power quantity each one adds or removes.',
  keywords:'wireless link transmitter antenna gain propagation channel receiver transmit power received power path loss block diagram',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Wireless communications today'},
  {t:'title', text:'The Parts of a Wireless Link'},
  {t:'cols', ratio:'c-6-6', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figLink,
      caption:'The transmitter sends power $P_t$. The antennas add gains $G_t$ and $G_r$. The channel removes the path loss $PL$, and $P_r$ arrives.'}
  ], right:[
    {t:'note', kind:'def', head:'Transmitter and receiver', html:'The <b>transmitter</b> puts the data on a carrier at power $P_t$. The <b>receiver</b> takes it off again; it works only if $P_r$ is high enough above the noise.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'The propagation channel', html:'Everything between the two antennas: distance, the ground, buildings, walls and moving objects. This chapter models what it does to the <b>mean</b> power.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'An antenna radiates more power toward the receiver than an isotropic antenna would.<div class="nsep"></div>In the budget its gain is',
        ask:{key:'m1-link', choices:['added in dB','subtracted in dB','ignored'], answer:0,
          why:'A gain multiplies the power, and a product becomes a sum in dB.'}}]}
  ]}
]},

{ id:'m1-history', module:'M1', nav:'From Marconi to the smartphone', title:'From Marconi to the smartphone',
  objective:'Place the main steps of radio communication on a timeline.',
  keywords:'history marconi 1895 transatlantic 1901 cellular tokyo 1979 amps chicago 1983 wi-fi 802.11 1997 5g 2019',
  slide:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Wireless communications today'},
  {t:'title', text:'From Marconi to the Smartphone'},
  {t:'cols', ratio:'c-6-6', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figHistory,
      caption:'Radio is more than a century old. Cellular service is about forty years old, and a new cellular generation has come about every decade.'}
  ], right:[
    {t:'note', kind:'def', head:'Radio to cellular', html:'Marconi sent the first radio signals in $1895$ and crossed the Atlantic in $1901$. Cellular service started in Tokyo in $1979$; AMPS, the first US system, started in Chicago in $1983$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'The first Chicago cellular system was full within a year.<div class="nsep"></div>What did the next generation need most?',
        ask:{key:'m1-history', choices:['more users in the same spectrum','longer range','lower carrier frequency'], answer:0,
          why:'Demand outgrew capacity. Digital systems were built to carry more users in the same band.'}}]}
  ]}
]},

{ id:'m1-gens', module:'M1', nav:'Cellular generations', title:'Cellular generations, 1G to 6G',
  objective:'State what each cellular generation added.',
  keywords:'generations 1g analog 2g digital voice 3g data 4g lte broadband 5g latency 6g research 3gpp',
  slide:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Wireless communications today'},
  {t:'title', text:'Cellular Generations, 1G to 6G'},
  {t:'cols', ratio:'c-6-6', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figGens,
      caption:'Each step is one generation and the service it made common. 4G LTE came in the early 2010s and 5G deployments began in 2019.'}
  ], right:[
    {t:'note', kind:'def', head:'From voice to data', html:'1G carried analog voice and 2G digital voice. 3G moved the phone to data. 4G LTE raised the peak rate by about ten times over 3G. 5G adds higher rates and lower delay.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'A user streams video on a train.<div class="nsep"></div>Which generation first made this common?',
        ask:{key:'m1-gens', choices:['2G','4G','1G'], answer:1,
          why:'Mobile broadband for video came with 4G LTE.'}}]}
  ]}
]},

{ id:'m1-spectrum', module:'M1', nav:'The radio spectrum', title:'The radio spectrum',
  objective:'Locate the main cellular, Wi-Fi, GPS and millimetre-wave bands between 100 MHz and 100 GHz.',
  keywords:'radio spectrum bands cellular low band mid band gps wi-fi 2.4 ghz 5 ghz bluetooth 5g 3.5 ghz n78 millimetre wave fr2',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Wireless communications today'},
  {t:'title', text:'The Radio Spectrum'},
  {t:'cols', ratio:'c-6-6', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figSpectrum,
      caption:'Representative bands on a log axis. Exact edges depend on the region and the operator.'}
  ], right:[
    {t:'note', kind:'def', head:'Licensed and unlicensed', html:'Cellular bands are licensed to one operator. Wi-Fi and Bluetooth share the unlicensed band at $2.4$ GHz, and Wi-Fi also uses $5$ GHz. Unlicensed users must live with interference.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'High bands are wide', html:'Above $24$ GHz there is far more bandwidth. The next section shows the price: a higher carrier loses more power over the same distance.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A network needs the widest possible block of new spectrum.<div class="nsep"></div>Where is it found?',
        ask:{key:'m1-spectrum', choices:['in the millimetre-wave bands','below $1$ GHz','in the GPS band'], answer:0,
          why:'The millimetre-wave bands above $24$ GHz hold the widest blocks.'}}]}
  ]}
]},

{ id:'m1-terms', module:'M1', nav:'Words used in this course', title:'Words used in this course',
  objective:'Define base station, mobile, cell, uplink, downlink and handoff.',
  keywords:'terms base station mobile station cell uplink downlink handoff handover cellular',
  slide:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Wireless communications today'},
  {t:'title', text:'Words Used in This Course'},
  {t:'cols', ratio:'c-6-6', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figTerms,
      caption:'Two cells, each served by a base station. The mobile crosses from one cell to the other.'}
  ], right:[
    {t:'note', kind:'def', head:'The words', html:'A <b>base station</b> (BS) serves a <b>cell</b>. The <b>downlink</b> runs from the BS to the <b>mobile</b> (MS), the <b>uplink</b> back. <b>Handoff</b> moves a call to the next BS as the mobile crosses.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'A phone sends a photo to the network.<div class="nsep"></div>Which link carries it?',
        ask:{key:'m1-terms', choices:['the uplink','the downlink','the handoff'], answer:0,
          why:'Data from the mobile to the base station travels on the uplink.'}}]}
  ]}
]},

/* ---------------------------------------------------------------- 1.2 ---- */
{ id:'m1-db', module:'M1', nav:'Counting in decibels', title:'Counting in decibels',
  objective:'Convert powers and ratios to dB and dBm, and add them instead of multiplying.',
  keywords:'decibel db dbm dbi power ratio logarithm conversion 3 db doubling 10 db 30 dbm 1 watt',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Decibels, noise and the link budget'},
  {t:'title', text:'Counting in Decibels'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figDb,
      caption:'Power in dBm is a straight line against $\\log_{10}$ of the power. Each factor of ten adds $10$ dB.'}
  ], right:[
    {t:'eq', label:'dB and dBm', tex:'G_{\\text{dB}}=10\\log_{10}G\\qquad P_{\\text{dBm}}=10\\log_{10}\\frac{P}{1\\;\\text{mW}}',
      note:'A ratio is in dB, a power in dBm, and an antenna gain over an isotropic antenna in dBi. $1$ W is $30$ dBm.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Products become sums', tex:'\\begin{aligned}10\\log_{10}(G_1G_2)&=10\\log_{10}G_1+10\\log_{10}G_2\\\\200\\;\\text{mW}&=10\\log_{10}200\\;\\text{dBm}=23.0\\;\\text{dBm}\\end{aligned}',
        note:'Doubling a power adds $10\\log_{10}2=3.01$ dB.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A transmitter puts out $2$ W.<div class="nsep"></div>What is that in dBm?',
        ask:{key:'m1-db', choices:['$33$ dBm','$20$ dBm','$3$ dBm'], answer:0,
          why:'$2$ W is $2000$ mW, and $10\\log_{10}2000=33.0$ dBm.'}}]}
  ]}
]},

{ id:'m1-noise', module:'M1', nav:'Noise sets the floor', title:'Noise sets the floor',
  objective:'State the thermal noise power of a receiver in dBm from its bandwidth and noise figure.',
  keywords:'thermal noise kTB boltzmann 290 kelvin -174 dBm per hertz noise floor bandwidth noise figure',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Decibels, noise and the link budget'},
  {t:'title', text:'Noise Sets the Floor'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figNoise,
      caption:'The thermal floor at $290$ K for three channel bandwidths. A channel $500$ times wider carries $27$ dB more noise.'}
  ], right:[
    {t:'eq', label:'Noise floor', tex:'N_{\\text{dBm}}=-174+10\\log_{10}B+NF',
      note:'$B$ is the bandwidth in Hz. $NF$ is the receiver <b>noise figure</b> in dB: how much noise the receiver adds to the thermal floor.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Wider is noisier', html:'Noise power grows with bandwidth. A $20$ MHz channel has a thermal floor of $-174+73.0=-101$ dBm.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A receiver has $B=200$ kHz and $NF=6$ dB.<div class="nsep"></div>What is its noise floor?',
        ask:{key:'m1-noise', choices:['$-115$ dBm','$-121$ dBm','$-168$ dBm'], answer:0,
          why:'$-174+10\\log_{10}(2\\times10^5)+6=-174+53.0+6=-115$ dBm.'}}]}
  ]}
]},

{ id:'m1-noise-b', module:'M1', nav:'Noise sets the floor (derivation)', title:'Noise sets the floor (derivation)',
  objective:'Derive the thermal noise floor of -174 dBm per hertz from kTB.',
  keywords:'derivation thermal noise kTB boltzmann constant 290 kelvin noise density N0 -174 dBm per hertz',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Decibels, noise and the link budget'},
  {t:'title', text:'Noise Sets the Floor (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figNoise,
      caption:'Each bar is $-174$ dBm plus $10\\log_{10}B$. The bandwidth is the only thing that changes between them.'}
  ], right:[
    {t:'eq', label:'Step 1 · Power in a band', tex:'\\begin{aligned}N&=\\frac{N_0}{2}\\cdot2B=N_0B\\\\N_0&=kT\\end{aligned}',
      note:'White noise has the two-sided density $N_0/2$ at every frequency. A band of width $B$ covers $2B$ of positive and negative frequency, so its power is $N_0B$. For thermal noise $N_0=kT$, with $k=1.381\\times10^{-23}$ J/K.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Density in dBm per Hz', tex:'\\begin{aligned}kT&=1.381\\times10^{-23}\\times290=4.00\\times10^{-21}\\;\\text{W/Hz}\\\\10\\log_{10}\\frac{4.00\\times10^{-21}}{10^{-3}}&=-174.0\\;\\text{dBm/Hz}\\end{aligned}',
        note:'$T=290$ K is the standard room temperature. Then $N_{\\text{dBm}}=-174+10\\log_{10}B$, and the receiver adds $NF$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The bandwidth of a receiver grows from $1$ MHz to $10$ MHz.<div class="nsep"></div>How much does the noise floor rise?',
        ask:{key:'m1-noise-b', choices:['$10$ dB','$3$ dB','$20$ dB'], answer:0,
          why:'$N$ grows with $B$, and a factor of ten is $10$ dB.'}}]}
  ]}
]},

{ id:'m1-snr', module:'M1', nav:'SNR and the threshold', title:'SNR and the threshold',
  objective:'Read the SNR as the gap in dB between received power and noise, and compare it with a required minimum.',
  keywords:'signal to noise ratio snr db gap threshold minimum snr sensitivity outage receiver requirement',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Decibels, noise and the link budget'},
  {t:'title', text:'SNR and the Threshold'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figSnr,
      caption:'Received power in a $20$ MHz channel. The link works while the green trace stays above the red line.'}
  ], right:[
    {t:'eq', label:'SNR in dB', tex:'\\mathrm{SNR}_{\\text{dB}}=P_{r,\\text{dBm}}-N_{\\text{dBm}}',
      note:'A ratio of powers is a difference of their dB values. The required minimum is written $P_{\\min}=\\mathrm{SNR}_{\\min}N_0BF$, with $F=10^{NF/10}$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Sensitivity', html:'A receiver needs a minimum SNR for its data rate and error rate. The <b>sensitivity</b> $P_{\\min}=N+\\mathrm{SNR}_{\\min}$ is the least power it can work with.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$P_r=-78$ dBm and $N=-101$ dBm. The receiver needs $20$ dB.<div class="nsep"></div>Does the link work?',
        ask:{key:'m1-snr', choices:['yes, with $3$ dB to spare','no, it is $3$ dB short','yes, with $23$ dB to spare'], answer:0,
          why:'$\\mathrm{SNR}=-78-(-101)=23$ dB, which is $3$ dB above $20$ dB.'}}]}
  ]}
]},

{ id:'m1-budget', module:'M1', nav:'The link budget', title:'The link budget',
  objective:'Write the received power as transmit power plus antenna gains minus path loss, in dB.',
  keywords:'link budget received power transmit power antenna gain path loss dbm db staircase sum',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Decibels, noise and the link budget'},
  {t:'title', text:'The Link Budget'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figBudget,
      caption:'Power along the link: $20$ dBm out, $+10$ dB transmit gain, $-100$ dB path loss, $+3$ dB receive gain.'}
  ], right:[
    {t:'eq', label:'Link budget', key:true, tex:'P_r=P_t+G_t+G_r-PL',
      note:'Powers in dBm, gains and the path loss in dB. Any other loss, such as a cable or a wall, is subtracted the same way.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'The staircase', html:'$P_r=20+10+3-100=-67$ dBm. The budget is a sum because each element multiplies the power.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'In the same link, a $3$ dB cable loss is added at the transmitter.<div class="nsep"></div>What is $P_r$ now?',
        ask:{key:'m1-budget', choices:['$-70$ dBm','$-64$ dBm','$-67$ dBm'], answer:0,
          why:'A loss is subtracted: $-67-3=-70$ dBm.'}}]}
  ]}
]},

{ id:'m1-budget-b', module:'M1', nav:'The link budget (derivation)', title:'The link budget (derivation)',
  objective:'Derive the dB link budget from the product of gains and losses along the link.',
  keywords:'derivation link budget product of gains linear power ratio logarithm sum dbm db',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Decibels, noise and the link budget'},
  {t:'title', text:'The Link Budget (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figBudget,
      caption:'Each step of the staircase is one factor of the product, drawn in dB.'}
  ], right:[
    {t:'eq', label:'Step 1 · Linear power', tex:'P_r=P_t\\,G_t\\,G_r\\,\\frac{1}{PL_{\\text{lin}}}',
      note:'The linear path loss is defined as $PL_{\\text{lin}}=P_t/P_r$ between isotropic antennas. Each antenna multiplies the power by its gain.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Take 10 log of both sides', tex:'\\begin{aligned}10\\log_{10}\\frac{P_r}{1\\;\\text{mW}}&=10\\log_{10}\\frac{P_t}{1\\;\\text{mW}}+10\\log_{10}G_t\\\\&\\quad+10\\log_{10}G_r-10\\log_{10}PL_{\\text{lin}}\\\\P_r&=P_t+G_t+G_r-PL\\end{aligned}',
        note:'Divide both sides by $1$ mW and take $10\\log_{10}$. The log of a product is the sum of the logs.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'In linear units $G_t=10$ and $PL_{\\text{lin}}=10^{10}$.<div class="nsep"></div>What do they add to the budget?',
        ask:{key:'m1-budget-b', choices:['$+10$ dB and $-100$ dB','$+10$ dB and $-10$ dB','$+1$ dB and $-10$ dB'], answer:0,
          why:'$10\\log_{10}10=10$ dB and $10\\log_{10}10^{10}=100$ dB, which is subtracted.'}}]}
  ]}
]},

{ id:'m1-margin', module:'M1', nav:'Margins', title:'Margins',
  objective:'Compute the margin of a link as the received power above the sensitivity.',
  keywords:'link margin sensitivity fade margin reserve dB above sensitivity design',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Decibels, noise and the link budget'},
  {t:'title', text:'Margins'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figMargin,
      caption:'The same link against a sensitivity of $-85$ dBm. The violet bar is the margin.'}
  ], right:[
    {t:'eq', label:'Margin', tex:'M=P_r-P_{\\min}=-67-(-85)=18\\;\\text{dB}',
      note:'The margin is how many dB the link can lose before it fails.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Reserve for random loss', html:'The budget gives the <b>mean</b> power. Shadowing and fading take power away at random, so a design keeps dB in reserve. Section 1.4 sizes that reserve.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A wall adds $13$ dB of loss to this link.<div class="nsep"></div>Does it still work?',
        ask:{key:'m1-margin', choices:['yes, with $5$ dB left','no, it is $5$ dB short','yes, with $31$ dB left'], answer:0,
          why:'$18-13=5$ dB of margin remains.'}}]}
  ]}
]},

{ id:'m1-ex-wifi', module:'M1', nav:'Worked example · a Wi-Fi link (1/2)', title:'Worked example: a Wi-Fi link budget (1/2)',
  objective:'Fill the link budget of an indoor Wi-Fi link with free-space loss and two walls.',
  keywords:'worked example wi-fi 2.4 ghz 30 m indoor link budget free space path loss plasterboard walls',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Worked example'},
  {t:'title', text:'Worked Example: A Wi-Fi Link Budget (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figExWifi,
      caption:'The router transmits $20$ dBm with a $2$ dBi antenna. The laptop antenna has $0$ dBi.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'A router at $2.4$ GHz sends $P_t=20$ dBm with $G_t=2$ dBi to a laptop with $G_r=0$ dBi. The laptop is $30$ m away, behind two double plasterboard walls of $3.4$ dB each. It needs $-82$ dBm.<div class="nsep"></div>Find $P_r$ and the margin.',
      ask:{key:'m1-ex-wifi', choices:['about $-54$ dBm','about $-82$ dBm','about $-30$ dBm'], answer:0,
        why:'The free-space loss at $30$ m is near $70$ dB and the walls add $6.8$ dB, so $P_r\\approx22-77=-55$ dBm.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · Free-space loss', tex:'\\begin{aligned}\\lambda&=\\frac{3\\times10^8}{2.4\\times10^9}=0.125\\;\\text{m}\\\\PL_{\\text{fs}}&=20\\log_{10}\\frac{4\\pi\\times30}{0.125}=69.6\\;\\text{dB}\\end{aligned}',
        note:'The Friis loss between isotropic antennas, derived in Section 1.3.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · Total loss', tex:'PL=69.6+2\\times3.4=76.4\\;\\text{dB}',
        note:'Typical partition losses near $1$ GHz: double plasterboard $3.4$ dB.'}]}
  ]}
]},

{ id:'m1-ex-wifi-b', module:'M1', nav:'Worked example · a Wi-Fi link (2/2)', title:'Worked example: a Wi-Fi link budget (2/2)',
  objective:'Add up the Wi-Fi budget and find its margin above sensitivity.',
  keywords:'worked example wi-fi link budget received power margin sensitivity -82 dBm check',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Worked example'},
  {t:'title', text:'Worked Example: A Wi-Fi Link Budget (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figExWifi,
      caption:'The staircase ends at $-54.4$ dBm, well above the $-82$ dBm the laptop needs.'}
  ], right:[
    {t:'eq', label:'Step 3 · Received power', tex:'P_r=20+2+0-76.4=-54.4\\;\\text{dBm}',
      note:'Transmit power and gains in, total loss out.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 4 · Margin', tex:'M=-54.4-(-82)=27.6\\;\\text{dB}',
        note:'The link closes with $27.6$ dB in hand.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Check', html:'Each wall changes the answer by its own loss: with no walls $P_r=-47.6$ dBm, $6.8$ dB higher. With $P_t$ in mW, $P_r=100\\times1.585\\times(2.30\\times10^{-8})\\approx3.6\\times10^{-6}$ mW, which is $-54.4$ dBm.'}]}
  ]}
]},

REAL_BUDGET,

{ id:'m1-lab-budget', module:'M1', nav:'Laboratory {lab} · Link budget', title:'Laboratory {lab} · Link budget',
  objective:'Change the transmit power, gains, loss, bandwidth and noise figure, and watch the SNR and the margin.',
  keywords:'laboratory link budget staircase noise floor bandwidth noise figure snr margin required snr interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Decibels, noise and the link budget'},
  {t:'title', text:'Laboratory {lab} · Link Budget'},
  {t:'lede', text:'Move the controls. The staircase shows where the power goes; the readout shows the SNR and the margin above what the receiver needs.'},
  {t:'lab', id:'LB'}
]},

{ id:'m1-code-budget', module:'M1', nav:'Code · Link budget', title:'Link budget in code',
  objective:'Compute the thermal noise floor, the SNR and margin of a link and a Wi-Fi link budget.',
  keywords:'code matlab python program run link budget decibel dbm noise floor kTB noise figure snr sensitivity margin wifi',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 1 · Link budget in code'},
  {t:'title', text:'Link Budget in Code'},
  {t:'raw', html:()=>CODEBANK.page('m1-code-budget')}
]},

/* ---------------------------------------------------------------- 1.3 ---- */
{ id:'m1-scales', module:'M1', nav:'Three effects on three scales', title:'Three effects on three scales',
  objective:'Separate path loss, shadowing and multipath fading by the distance over which each changes.',
  keywords:'path loss shadowing multipath fading large scale small scale distance wavelength tens of metres kilometres',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'Three Effects on Three Scales'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figScales,
      caption:'An illustration with a fixed random seed. Path loss is the straight line, shadowing the slow wander, fading the fast ripple.'}
  ], right:[
    {t:'note', kind:'def', head:'Three effects', html:'<b>Path loss</b> changes over hundreds of metres to kilometres. <b>Shadowing</b> by obstacles changes over tens of metres. <b>Multipath fading</b> changes over a wavelength.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'This chapter and the next', html:'Chapter 1 models path loss and shadowing, which set the mean power. Chapter 2 models the fast fading on top of them.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A phone moves $10$ cm at $2$ GHz, where $\\lambda=15$ cm.<div class="nsep"></div>Which effect can change the power most?',
        ask:{key:'m1-scales', choices:['multipath fading','path loss','shadowing'], answer:0,
          why:'Only fading changes over a fraction of a wavelength.'}}]}
  ]}
]},

{ id:'m1-mech', module:'M1', nav:'Propagation mechanisms', title:'Propagation mechanisms',
  objective:'Name reflection, diffraction and scattering as the three ways a wave reaches a receiver without a direct path.',
  keywords:'propagation mechanisms reflection diffraction scattering line of sight non line of sight building street',
  slide:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'Propagation Mechanisms'},
  {t:'cols', ratio:'c-6-6', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figMech,
      caption:'A building blocks the direct path. The wave still arrives by the ground, over the roof edge and off small objects.'}
  ], right:[
    {t:'note', kind:'def', head:'Three mechanisms', html:'<b>Reflection</b> off surfaces much larger than $\\lambda$. <b>Diffraction</b> around an edge. <b>Scattering</b> off objects about the size of $\\lambda$ or smaller.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'A mobile on a street has no line of sight to the base station.<div class="nsep"></div>How does it receive the signal?',
        ask:{key:'m1-mech', choices:['by reflection, diffraction and scattering','it does not','only through the building'], answer:0,
          why:'In a city most links have no direct path. The power arrives by the three indirect mechanisms.'}}]}
  ]}
]},

{ id:'m1-friis', module:'M1', nav:'Free space: the Friis equation', title:'Free space: the Friis equation',
  objective:'Use the Friis equation for the free-space received power and its path loss in dB.',
  keywords:'free space path loss friis equation wavelength distance squared 20 dB per decade isotropic antenna gain',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'Free Space: The Friis Equation'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFriis,
      caption:'Free-space loss at $2.4$ GHz between isotropic antennas. Each decade of distance adds $20$ dB.'}
  ], right:[
    {t:'eq', label:'Friis equation', key:true, tex:'\\frac{P_r}{P_t}=G_tG_r\\left(\\frac{\\lambda}{4\\pi d}\\right)^{2}',
      note:'$\\lambda=c/f_c$ is the wavelength and $d$ the distance. The power falls with $d^2$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Free-space path loss', tex:'PL_{\\text{fs}}=20\\log_{10}\\frac{4\\pi d}{\\lambda}\\;\\text{dB}',
        note:'Between isotropic antennas, $G_t=G_r=1$. The gains then enter the budget of Section 1.2 on their own.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'In free space the distance doubles.<div class="nsep"></div>How much more is the loss?',
        ask:{key:'m1-friis', choices:['$6$ dB','$3$ dB','$20$ dB'], answer:0,
          why:'$20\\log_{10}2=6.02$ dB.'}}]}
  ]}
]},

{ id:'m1-friis-b', module:'M1', nav:'The Friis equation (derivation)', title:'The Friis equation (derivation)',
  objective:'Derive the Friis equation from power spread over a sphere and the effective area of the receive antenna.',
  keywords:'derivation friis power density sphere 4 pi d squared effective area lambda squared over 4 pi received power',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'The Friis Equation (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFriis,
      caption:'The $20$ dB per decade comes from the $d^2$ area of the sphere the power spreads over.'}
  ], right:[
    {t:'eq', label:'Step 1 · Power density at distance d', tex:'S=\\frac{P_tG_t}{4\\pi d^{2}}\\;\\;\\text{W/m}^2',
      note:'An isotropic antenna spreads $P_t$ over a sphere of area $4\\pi d^2$. A directional antenna sends $G_t$ times more toward the receiver.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Captured power', tex:'\\begin{aligned}A_r&=\\frac{\\lambda^{2}G_r}{4\\pi}\\\\P_r&=S\\,A_r\\\\&=\\frac{P_tG_t}{4\\pi d^{2}}\\cdot\\frac{\\lambda^{2}G_r}{4\\pi}\\\\&=P_tG_tG_r\\left(\\frac{\\lambda}{4\\pi d}\\right)^{2}\\end{aligned}',
        note:'$A_r$ is the <b>effective area</b> of the receive antenna. Then $PL_{\\text{fs}}=10\\log_{10}(P_t/P_r)$ with $G_t=G_r=1$ gives $20\\log_{10}(4\\pi d/\\lambda)$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The carrier frequency doubles and the antennas stay isotropic.<div class="nsep"></div>What happens to $A_r$?',
        ask:{key:'m1-friis-b', choices:['it falls to a quarter','it doubles','it stays the same'], answer:0,
          why:'$A_r$ grows with $\\lambda^2$, and $\\lambda$ halves.'}}]}
  ]}
]},

{ id:'m1-freq', module:'M1', nav:'Carrier frequency and path loss', title:'Carrier frequency and path loss',
  objective:'Compare free-space loss at three carrier frequencies between isotropic antennas.',
  keywords:'frequency dependence free space loss 900 mhz 3.5 ghz 28 ghz isotropic antennas 20 log f antenna gain',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'Carrier Frequency and Path Loss'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFreq,
      caption:'The three lines are parallel. Between isotropic antennas $28$ GHz loses $29.9$ dB more than $0.9$ GHz at every distance.'}
  ], right:[
    {t:'eq', label:'Loss between two carriers', tex:'PL(f_2)-PL(f_1)=20\\log_{10}\\frac{f_2}{f_1}',
      note:'$\\lambda=c/f$, so $20\\log_{10}(4\\pi d/\\lambda)$ grows with $20\\log_{10}f$. Here $20\\log_{10}(28/0.9)=29.9$ dB.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Effective antenna area', html:'The extra loss comes from the smaller $A_r$ of an isotropic antenna at a short $\\lambda$. Antenna arrays change the effective area and can remove the dependence on $\\lambda$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A link moves from $2$ GHz to $20$ GHz with isotropic antennas.<div class="nsep"></div>How much more is the free-space loss?',
        ask:{key:'m1-freq', choices:['$20$ dB','$10$ dB','$40$ dB'], answer:0,
          why:'$20\\log_{10}10=20$ dB.'}}]}
  ]}
]},

{ id:'m1-ex-fspl', module:'M1', nav:'Worked example · free-space loss', title:'Worked example: free-space loss',
  objective:'Compute the free-space loss of a 2.4 GHz link at 100 m.',
  keywords:'worked example free space path loss 2.4 ghz 100 m wavelength ratio 80 db',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Worked example'},
  {t:'title', text:'Worked Example: Free-Space Loss'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFriis,
      caption:'The point to find lies on this line, at $d=100$ m.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'A $2.4$ GHz link over $100$ m of free space, with isotropic antennas.<div class="nsep"></div>Find the path loss.',
      ask:{key:'m1-ex-fspl', choices:['about $80$ dB','about $40$ dB','about $120$ dB'], answer:0,
        why:'$4\\pi d/\\lambda$ is about $10^4$, and $20\\log_{10}10^4=80$ dB.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · The ratio', tex:'\\frac{4\\pi d}{\\lambda}=\\frac{4\\pi\\times100}{0.125}=1.005\\times10^{4}',
        note:'$\\lambda=c/f=3\\times10^8/2.4\\times10^9=0.125$ m.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · Solution', tex:'PL_{\\text{fs}}=20\\log_{10}(1.005\\times10^{4})=80.0\\;\\text{dB}',
        note:'Check: going from $30$ m to $100$ m adds $20\\log_{10}(100/30)=10.46$ dB to the Wi-Fi example\'s free-space loss, which gives $80.0$ dB.'}]}
  ]}
]},

{ id:'m1-tworay', module:'M1', nav:'Two rays: the ground reflection', title:'Two rays: the ground reflection',
  objective:'Describe the received power of the two-ray model and its 40 dB per decade fall beyond the critical distance.',
  keywords:'two ray model ground reflection line of sight reflected ray critical distance 40 dB per decade fourth power',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'Two Rays: The Ground Reflection'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figTwoRay,
      caption:'Two-ray received power for $h_t=50$ m, $h_r=2$ m at $900$ MHz, with $R=-1$, relative to free space at $1$ m. The dashed lines are the $d^2$ law near the mast and the $d^4$ law far away.'}
  ], right:[
    {t:'note', kind:'def', head:'Two rays', html:'The direct ray travels $d_0$; the ray reflected by the ground travels $d_1$ and is scaled by the reflection coefficient $R$. The two add with a phase difference.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Far from the transmitter', key:true, tex:'P_r\\approx P_tG\\left(\\frac{h_th_r}{d^{2}}\\right)^{2}\\quad(d\\gg d_c),\\qquad d_c=\\frac{4h_th_r}{\\lambda}',
        note:'Far beyond the <b>critical distance</b> $d_c$ the power falls with $d^4$: $40$ dB per decade, and no longer depends on $\\lambda$. Here $d_c=1.2$ km.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Far beyond $d_c$, where the $d^4$ law holds, the distance doubles.<div class="nsep"></div>How much more is the loss?',
        ask:{key:'m1-tworay', choices:['$12$ dB','$6$ dB','$40$ dB'], answer:0,
          why:'$40\\log_{10}2=12.0$ dB.'}}]}
  ]}
]},

{ id:'m1-tworay-b', module:'M1', nav:'Two rays (derivation, 1/2)', title:'Two rays (derivation, 1/2)',
  objective:'Write the two-ray received power and approximate the phase difference of the two rays at large distance.',
  keywords:'derivation two ray received power phase difference path difference taylor approximation square root',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'Two Rays (Derivation, 1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figTwoRayGeom,
      caption:'The reflected ray seems to come from an image antenna $h_t$ below the ground, so it travels $\\sqrt{(h_t+h_r)^2+d^2}$.'}
  ], right:[
    {t:'eq', label:'Step 1 · Received power of two rays', tex:'P_r=P_t\\left(\\frac{\\lambda}{4\\pi}\\right)^{2}\\left|\\frac{\\sqrt{G_0}}{d_0}+\\frac{R\\sqrt{G_1}\\,e^{-j\\Delta\\phi}}{d_1}\\right|^{2},\\qquad\\Delta\\phi=\\frac{2\\pi(d_1-d_0)}{\\lambda}',
      note:'Each ray is a free-space ray. A narrowband signal lets the two be added as phasors with the phase lag $\\Delta\\phi$ of the longer path.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · The path difference', tex:'\\begin{aligned}d_1-d_0&=\\sqrt{(h_t+h_r)^2+d^2}-\\sqrt{(h_t-h_r)^2+d^2}\\\\&\\approx\\Big(d+\\frac{(h_t+h_r)^2}{2d}\\Big)-\\Big(d+\\frac{(h_t-h_r)^2}{2d}\\Big)\\\\&=\\frac{2h_th_r}{d}\\end{aligned}',
        note:'For $d\\gg h_t+h_r$, $\\sqrt{a^2+d^2}\\approx d+a^2/(2d)$. So $\\Delta\\phi\\approx4\\pi h_th_r/(\\lambda d)$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The distance $d$ doubles, far from the transmitter.<div class="nsep"></div>What happens to $\\Delta\\phi$?',
        ask:{key:'m1-tworay-b', choices:['it halves','it doubles','it stays the same'], answer:0,
          why:'$\\Delta\\phi\\approx4\\pi h_th_r/(\\lambda d)$ falls as $1/d$.'}}]}
  ]}
]},

{ id:'m1-tworay-c', module:'M1', nav:'Two rays (derivation, 2/2)', title:'Two rays (derivation, 2/2)',
  objective:'Reduce the two-ray power to the fourth-power law at large distance and find the critical distance.',
  keywords:'derivation two ray reflection coefficient minus one small angle fourth power law critical distance 4 ht hr over lambda',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'Two Rays (Derivation, 2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figTwoRay,
      caption:'The rays last add in phase near $d_c$. Far beyond it they cancel more and more, and the power falls with $d^4$.'}
  ], right:[
    {t:'eq', label:'Step 3 · Grazing ray, R = −1', tex:'\\begin{aligned}P_r&\\approx P_t\\left(\\frac{\\lambda\\sqrt G}{4\\pi d}\\right)^{2}\\big|1-e^{-j\\Delta\\phi}\\big|^{2}\\\\\\big|1-e^{-j\\Delta\\phi}\\big|^{2}&=2-2\\cos\\Delta\\phi\\\\&\\approx\\Delta\\phi^{2}\\end{aligned}',
      note:'Far away $d_0\\approx d_1\\approx d$, $G_0\\approx G_1=G$ and the ray grazes the ground, so $R\\approx-1$. For small $\\Delta\\phi$, $\\cos\\Delta\\phi\\approx1-\\Delta\\phi^2/2$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 4 · Fourth-power law', tex:'\\begin{aligned}P_r&\\approx P_t\\left(\\frac{\\lambda\\sqrt G}{4\\pi d}\\right)^{2}\\left(\\frac{4\\pi h_th_r}{\\lambda d}\\right)^{2}\\\\&=P_tG\\,\\frac{(h_th_r)^{2}}{d^{4}}\\end{aligned}',
        note:'$\\lambda$ cancels, and the law holds for $d\\gg d_c$. The rays last add in phase near $\\Delta\\phi=\\pi$. Setting $4\\pi h_th_r/(\\lambda d_c)=\\pi$ gives the approximate place $d_c=4h_th_r/\\lambda$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'An indoor cell has $h_t=3$ m, $h_r=2$ m at $2$ GHz.<div class="nsep"></div>What is $d_c$?',
        ask:{key:'m1-tworay-c', choices:['$160$ m','$16$ m','$800$ m'], answer:0,
          why:'$\\lambda=0.15$ m, so $d_c=4\\times3\\times2/0.15=160$ m.'}}]}
  ]}
]},

{ id:'m1-logdist', module:'M1', nav:'The log-distance model', title:'The log-distance model',
  objective:'Use one path-loss exponent to describe how the loss of an environment grows with distance.',
  keywords:'log distance model simplified path loss single slope exponent gamma reference distance 10 gamma dB per decade',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'The Log-Distance Model'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figLogDist,
      caption:'Path loss at $2.4$ GHz from a free-space reference at $1$ m, for three exponents.'}
  ], right:[
    {t:'eq', label:'Log-distance path loss', key:true, tex:'PL(d)=PL(d_r)+10\\gamma\\log_{10}\\frac{d}{d_r},\\qquad d\\ge d_r',
      note:'$\\gamma$ is the <b>path-loss exponent</b> and $d_r$ a reference distance, often $1$ m indoors and $100$ m outdoors.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Reading the exponent', html:'Free space has $\\gamma=2$ and the two-ray model far beyond $d_c$ has $\\gamma=4$. A measured environment is fitted with the $\\gamma$ that best matches its data.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$PL(100\\;\\text{m})=80$ dB and $\\gamma=3$.<div class="nsep"></div>What is $PL(1\\;\\text{km})$?',
        ask:{key:'m1-logdist', choices:['$110$ dB','$100$ dB','$140$ dB'], answer:0,
          why:'One decade at $10\\times3=30$ dB per decade: $80+30=110$ dB.'}}]}
  ]}
]},

{ id:'m1-logdist-b', module:'M1', nav:'The log-distance model (derivation)', title:'The log-distance model (derivation)',
  objective:'Derive the dB form of the single-slope model and its constant from free space at the reference distance.',
  keywords:'derivation single slope model power law d to the minus gamma constant K free space reference distance dB form',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'The Log-Distance Model (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figLogDist,
      caption:'Every line starts at the free-space loss at $d_r=1$ m. Only the slope changes with $\\gamma$.'}
  ], right:[
    {t:'eq', label:'Step 1 · A power law', tex:'P_r=P_tK\\left(\\frac{d_r}{d}\\right)^{\\gamma}',
      note:'The single-slope model. $K$ is the path gain $P_r/P_t$ at $d=d_r$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Into dB', tex:'\\begin{aligned}PL(d)&=10\\log_{10}\\frac{P_t}{P_r}\\\\&=-10\\log_{10}K+10\\gamma\\log_{10}\\frac{d}{d_r}\\\\-10\\log_{10}K&=20\\log_{10}\\frac{4\\pi d_r}{\\lambda}\\\\&=PL_{\\text{fs}}(d_r)\\end{aligned}',
        note:'The first term is the loss at $d_r$. Taking $K$ from free space at $d_r$ with isotropic antennas gives $PL(d_r)=PL_{\\text{fs}}(d_r)$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'With $\\gamma=2$ and $K$ from free space at $d_r$.<div class="nsep"></div>The model is',
        ask:{key:'m1-logdist-b', choices:['the Friis loss at every $d$','the two-ray loss','a constant loss'], answer:0,
          why:'$PL_{\\text{fs}}(d_r)+20\\log_{10}(d/d_r)=20\\log_{10}(4\\pi d/\\lambda)$.'}}]}
  ]}
]},

{ id:'m1-exponents', module:'M1', nav:'Typical path-loss exponents', title:'Typical path-loss exponents',
  objective:'Read the range of path-loss exponents measured in common environments.',
  keywords:'path loss exponent table urban macrocell microcell office building store factory home measured ranges',
  slide:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'Typical Path-Loss Exponents'},
  {t:'cols', ratio:'c-6-6', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figExponents,
      caption:'Measured ranges of $\\gamma$ in typical environments. Free space, $\\gamma=2$, is marked for comparison.'}
  ], right:[
    {t:'note', kind:'def', head:'From the table', html:'Urban macrocells: $3.7$ to $6.5$. Urban microcells: $2.7$ to $3.5$. Offices on one floor: $1.6$ to $3.5$. Homes: about $3$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'A design must cover a dense city centre from rooftop masts.<div class="nsep"></div>Which $\\gamma$ is a fair starting guess?',
        ask:{key:'m1-exponents', choices:['about $4$','$2$','$1.8$'], answer:0,
          why:'Urban macrocells measure from $3.7$ to $6.5$.'}}]}
  ]}
]},

{ id:'m1-hata', module:'M1', nav:'Models from measurements', title:'Models from measurements',
  objective:'Use the Hata model as a measured path-loss curve for urban, suburban and rural areas.',
  keywords:'empirical model okumura hata urban suburban rural 900 mhz base station height mobile height measured city data',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'Models from Measurements'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figHata,
      caption:'Hata at $900$ MHz, base station $30$ m, mobile $1.5$ m, small or medium city. All three curves have the same slope.'}
  ], right:[
    {t:'eq', label:'Hata, urban', tex:'\\begin{aligned}PL&=69.55+26.16\\log_{10}f_c-13.82\\log_{10}h_t-a(h_r)\\\\&\\quad+(44.9-6.55\\log_{10}h_t)\\log_{10}d\\end{aligned}',
      note:'$f_c$ in MHz, $d$ in km, heights in m, valid for $150$ to $1500$ MHz. $a(h_r)$ corrects for the mobile height. Suburban and rural curves subtract a correction.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'It is a log-distance model', html:'The last term is $10\\gamma\\log_{10}d$ with $10\\gamma=44.9-6.55\\log_{10}h_t$. For $h_t=30$ m that is $35.2$ dB per decade, so $\\gamma=3.5$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The base station is raised so that $\\log_{10}h_t$ grows.<div class="nsep"></div>The slope per decade',
        ask:{key:'m1-hata', choices:['falls','rises','stays the same'], answer:0,
          why:'The slope is $44.9-6.55\\log_{10}h_t$, which falls as $h_t$ grows.'}}]}
  ]}
]},

{ id:'m1-indoor', module:'M1', nav:'Indoors: walls and floors', title:'Indoors: walls and floors',
  objective:'Add the loss of each wall and floor to the path loss of an indoor link.',
  keywords:'indoor propagation partition loss wall floor plasterboard concrete metal attenuation factor',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'Indoors: Walls and Floors'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figIndoor,
      caption:'Typical partition losses near $1$ GHz.'}
  ], right:[
    {t:'eq', label:'Indoor path loss', tex:'PL=PL_{\\text{fs}}(d)+\\sum_i\\text{(wall and floor losses)}_i',
      note:'Each partition the ray crosses adds its loss in dB. The first floor crossed costs the most; each further floor costs less.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Material decides', html:'A double plasterboard wall costs $3.4$ dB, a concrete wall $13$ dB and an all-metal wall $26$ dB.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A path crosses two concrete walls instead of two plasterboard walls.<div class="nsep"></div>How much more is the loss?',
        ask:{key:'m1-indoor', choices:['$19.2$ dB','$9.6$ dB','$26$ dB'], answer:0,
          why:'$2\\times(13-3.4)=19.2$ dB.'}}]}
  ]}
]},

{ id:'m1-ex-radius', module:'M1', nav:'Worked example · coverage radius (1/2)', title:'Worked example: coverage radius (1/2)',
  objective:'Find the largest path loss a link can afford from its budget.',
  keywords:'worked example coverage radius maximum allowed path loss link budget 900 mhz sensitivity -95 dBm',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Worked example'},
  {t:'title', text:'Worked Example: Coverage Radius (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figRadius,
      caption:'Received power against distance. The cell edge is where it meets the sensitivity.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'A $900$ MHz base station sends $30$ dBm with $10$ dBi; the mobile has $0$ dBi and needs $-95$ dBm. Free space holds to $d_r=100$ m, then $\\gamma=3.5$. No shadowing.<div class="nsep"></div>Find the coverage radius.',
      ask:{key:'m1-ex-radius', choices:['a few km','a few hundred m','tens of km'], answer:0,
        why:'About $63$ dB must be lost beyond $100$ m at $35$ dB per decade: under two decades.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · Largest allowed loss', tex:'PL_{\\max}=P_t+G_t+G_r-P_{\\min}=30+10+0-(-95)=135\\;\\text{dB}',
        note:'The link budget solved for the path loss at the edge.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · Loss at the reference', tex:'PL(100\\;\\text{m})=20\\log_{10}\\frac{4\\pi\\times100}{0.333}=71.5\\;\\text{dB}',
        note:'$\\lambda=3\\times10^8/9\\times10^8=0.333$ m.'}]}
  ]}
]},

{ id:'m1-ex-radius-b', module:'M1', nav:'Worked example · coverage radius (2/2)', title:'Worked example: coverage radius (2/2)',
  objective:'Solve the log-distance model for the distance at which the allowed loss is used up.',
  keywords:'worked example coverage radius solve log distance decades 6.5 km check',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Worked example'},
  {t:'title', text:'Worked Example: Coverage Radius (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figRadius,
      caption:'The line meets $-95$ dBm at $R\\approx6.5$ km.'}
  ], right:[
    {t:'eq', label:'Step 3 · Solve for R', tex:'\\begin{aligned}71.5+35\\log_{10}\\frac{R}{100}&=135\\\\\\log_{10}\\frac{R}{100}&=\\frac{63.5}{35}=1.81\\\\R&=100\\times10^{1.81}=6.5\\;\\text{km}\\end{aligned}',
      note:'The loss left after $100$ m is spent at $35$ dB per decade.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Check', html:'At $R=6.51$ km, $PL=71.5+35\\log_{10}65.1=71.5+63.5=135$ dB, the allowed loss.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Using $20$ dB per decade beyond $d_r$. That gives $R=100\\times10^{63.5/20}\\approx150$ km, far too large for a city.'}]}
  ]}
]},

REAL_PATH,

{ id:'m1-lab-path', module:'M1', nav:'Laboratory {lab} · Received power and distance', title:'Laboratory {lab} · Received power and distance',
  objective:'Change the path-loss exponent, the carrier frequency and the transmit power and watch the coverage radius move.',
  keywords:'laboratory path loss exponent frequency transmit power received power distance coverage radius sensitivity interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss'},
  {t:'title', text:'Laboratory {lab} · Received Power and Distance'},
  {t:'lede', text:'Free space holds to $100$ m and the exponent $\\gamma$ takes over after it. Find where the received power falls to the sensitivity.'},
  {t:'lab', id:'PL'}
]},

{ id:'m1-code-path', module:'M1', nav:'Code · Path loss', title:'Path loss in code',
  objective:'Compute the free-space loss, the coverage radius of a cell and the effect of the path-loss exponent.',
  keywords:'code matlab python program run path loss free space friis log distance exponent coverage radius',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 1 · Path loss in code'},
  {t:'title', text:'Path Loss in Code'},
  {t:'raw', html:()=>CODEBANK.page('m1-code-path')}
]},

/* ---------------------------------------------------------------- 1.4 ---- */
{ id:'m1-scatter', module:'M1', nav:'Same distance, different power', title:'Same distance, different power',
  objective:'See that the received power at one distance varies from place to place around the path-loss line.',
  keywords:'shadowing variation measurements scatter around mean path loss line obstacles buildings terrain simulated',
  slide:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing and coverage'},
  {t:'title', text:'Same Distance, Different Power'},
  {t:'cols', ratio:'c-6-6', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figScatter,
      caption:'Simulated measurements around the line of the coverage example. At one distance the power spreads over tens of dB.'}
  ], right:[
    {t:'note', kind:'def', head:'Shadowing', html:'Buildings, hills and trees block the path by different amounts at different places. The power at a given distance is therefore random around the path-loss line.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'def', head:'Given', html:'Two mobiles stand $2$ km from the same base station.<div class="nsep"></div>Do they receive the same power?',
        ask:{key:'m1-scatter', choices:['not in general','always','only at night'], answer:0,
          why:'They see different obstacles, so their shadowing differs.'}}]}
  ]}
]},

{ id:'m1-shadow', module:'M1', nav:'Shadowing is Gaussian in dB', title:'Shadowing is Gaussian in dB',
  objective:'Model shadowing as a Gaussian random variable in dB, log-normal in linear power.',
  keywords:'log normal shadowing gaussian in dB standard deviation sigma 4 to 13 dB psi dB distribution',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing and coverage'},
  {t:'title', text:'Shadowing Is Gaussian in dB'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figShadow,
      caption:'The spread of the simulated points around the line, with a Gaussian of $\\sigma=8$ dB drawn over it.'}
  ], right:[
    {t:'eq', label:'Log-normal shadowing', key:true, tex:'p(\\psi_{\\text{dB}})=\\frac{1}{\\sqrt{2\\pi}\\,\\sigma}\\exp\\!\\left[-\\frac{(\\psi_{\\text{dB}}-\\mu)^{2}}{2\\sigma^{2}}\\right]',
      note:'$\\psi=P_t/P_r$ and $\\psi_{\\text{dB}}=10\\log_{10}\\psi$. The dB value is Gaussian, so the linear $\\psi$ is <b>log-normal</b>.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Typical spread', html:'Outdoor measurements give $\\sigma$ from $4$ to $13$ dB. It is larger where obstacles are dense and at higher frequencies.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$\\sigma=8$ dB.<div class="nsep"></div>About what share of locations lie within $\\pm8$ dB of the line?',
        ask:{key:'m1-shadow', choices:['$68\\%$','$95\\%$','$50\\%$'], answer:0,
          why:'A Gaussian puts $68\\%$ of its probability within one $\\sigma$ of its mean.'}}]}
  ]}
]},

{ id:'m1-shadow-b', module:'M1', nav:'Shadowing is Gaussian in dB (derivation)', title:'Shadowing is Gaussian in dB (derivation)',
  objective:'Justify the Gaussian shape of shadowing in dB from the attenuation of many blocking objects.',
  keywords:'derivation shadowing many objects attenuation exponential depth sum central limit theorem gaussian log',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing and coverage'},
  {t:'title', text:'Shadowing Is Gaussian in dB (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figShadow,
      caption:'The bell shape follows from adding many independent random depths of blocking material.'}
  ], right:[
    {t:'eq', label:'Step 1 · Many objects', tex:'\\begin{aligned}s(d_t)&=c\\prod_i e^{-\\alpha d_i}\\\\&=c\\,e^{-\\alpha\\sum_i d_i}\\\\&=c\\,e^{-\\alpha d_t}\\end{aligned}',
      note:'An object of random depth $d_i$ keeps the share $e^{-\\alpha d_i}$ of the power, and $c$ holds the rest of the path. The shares multiply, so the depths add to $d_t=\\sum_i d_i$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Take the logarithm', tex:'10\\log_{10}s(d_t)=10\\log_{10}c-\\alpha\\,(10\\log_{10}e)\\,d_t',
        note:'With many objects, $d_t$ is a sum of many random terms, so by the central limit theorem it is close to Gaussian. A linear function of a Gaussian is Gaussian: the loss in dB is Gaussian.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Shadowing is Gaussian in dB.<div class="nsep"></div>What is $P_{r,\\text{dBm}}=P_{t,\\text{dBm}}-\\psi_{\\text{dB}}$?',
        ask:{key:'m1-shadow-b', choices:['Gaussian with the same $\\sigma$','log-normal in dBm','uniform'], answer:0,
          why:'Subtracting a Gaussian from a constant gives a Gaussian with the same spread.'}}]}
  ]}
]},

{ id:'m1-combined', module:'M1', nav:'Path loss plus shadowing', title:'Path loss plus shadowing',
  objective:'Combine the log-distance mean with a Gaussian shadowing term in dB.',
  keywords:'combined model path loss plus shadowing mean received power gaussian term sigma band received power dBm',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing and coverage'},
  {t:'title', text:'Path Loss Plus Shadowing'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figBand,
      caption:'The mean line of the coverage example with a band of one $\\sigma=8$ dB. About two thirds of locations lie inside it.'}
  ], right:[
    {t:'eq', label:'Combined model', key:true, tex:'P_r(d)=\\underbrace{P_t+10\\log_{10}K-10\\gamma\\log_{10}\\tfrac{d}{d_r}}_{\\bar P_r(d)}-\\psi_{\\text{dB}}',
      note:'Powers in dBm. $\\psi_{\\text{dB}}$ is Gaussian with mean $0$ and standard deviation $\\sigma$ when $K$ already holds the average shadowing.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Two scales', html:'$\\bar P_r(d)$ changes over kilometres; $\\psi_{\\text{dB}}$ changes over tens of metres, the size of the blocking objects.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$\\bar P_r=-90$ dBm and $\\sigma=6$ dB.<div class="nsep"></div>Below what level are $16\\%$ of locations?',
        ask:{key:'m1-combined', choices:['$-96$ dBm','$-84$ dBm','$-102$ dBm'], answer:0,
          why:'A Gaussian has $16\\%$ of its mass more than one $\\sigma$ below the mean: $-90-6=-96$ dBm.'}}]}
  ]}
]},

{ id:'m1-outage', module:'M1', nav:'Outage probability', title:'Outage probability',
  objective:'Compute the outage probability at a distance as a Gaussian tail read from the Q function.',
  keywords:'outage probability Q function tail margin sigma minimum received power cell edge',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing and coverage'},
  {t:'title', text:'Outage Probability'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figOutage,
      caption:'The shaded tail below $P_{\\min}$ is the outage probability. Here the margin is $8$ dB and $\\sigma=8$ dB.'}
  ], right:[
    {t:'eq', label:'Outage', key:true, tex:'P_{\\text{out}}=p\\big(P_r(d)<P_{\\min}\\big)=Q\\!\\left(\\frac{M}{\\sigma}\\right),\\qquad M=\\bar P_r(d)-P_{\\min}',
      note:'$Q(z)$ is the probability that a standard Gaussian exceeds $z$. $M$ is the <b>fade margin</b> in dB.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Read from a table', html:'$Q(1)=0.159$, $Q(1.645)=0.05$, $Q(2.33)=0.01$. A margin of one $\\sigma$ leaves $16\\%$ outage.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'At the cell edge the mean power equals $P_{\\min}$.<div class="nsep"></div>What is the outage there?',
        ask:{key:'m1-outage', choices:['$50\\%$','$0\\%$','$16\\%$'], answer:0,
          why:'$M=0$ and $Q(0)=0.5$: half the edge locations are below the mean.'}}]}
  ]}
]},

{ id:'m1-outage-b', module:'M1', nav:'Outage probability (derivation)', title:'Outage probability (derivation)',
  objective:'Derive the outage probability from the Gaussian model of the received power in dB.',
  keywords:'derivation outage probability standardise gaussian Q function symmetry one minus Q margin over sigma',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing and coverage'},
  {t:'title', text:'Outage Probability (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figOutage,
      caption:'Standardising moves the bell to mean $0$ and spread $1$; the threshold moves to $-M/\\sigma$.'}
  ], right:[
    {t:'eq', label:'Step 1 · Standardise', tex:'\\begin{aligned}P_{\\text{out}}&=p\\big(\\bar P_r-\\psi_{\\text{dB}}<P_{\\min}\\big)\\\\&=p\\!\\left(\\frac{\\psi_{\\text{dB}}}{\\sigma}>\\frac{\\bar P_r-P_{\\min}}{\\sigma}\\right)\\\\&=p\\!\\left(X>\\frac{M}{\\sigma}\\right)\\end{aligned}',
      note:'$X=\\psi_{\\text{dB}}/\\sigma$ is a standard Gaussian: mean $0$, variance $1$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · The Q function', tex:'\\begin{aligned}Q(z)&=\\int_{z}^{\\infty}\\frac{1}{\\sqrt{2\\pi}}e^{-y^{2}/2}\\,\\mathrm{d}y\\\\P_{\\text{out}}&=Q\\!\\left(\\frac{M}{\\sigma}\\right)\\\\&=1-Q\\!\\left(\\frac{P_{\\min}-\\bar P_r}{\\sigma}\\right)\\end{aligned}',
        note:'Both forms give the same number, because $Q(-z)=1-Q(z)$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The margin doubles from $1\\sigma$ to $2\\sigma$.<div class="nsep"></div>The outage falls from $15.9\\%$ to',
        ask:{key:'m1-outage-b', choices:['$2.3\\%$','$8\\%$','$0.1\\%$'], answer:0,
          why:'$Q(2)=0.0228$.'}}]}
  ]}
]},

{ id:'m1-margin-tab', module:'M1', nav:'The fade margin', title:'The fade margin',
  objective:'Read the fade margin for a target reliability from the inverse Q function.',
  keywords:'fade margin reliability 90 95 99 percent inverse Q 1.28 1.645 2.33 sigma table',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing and coverage'},
  {t:'title', text:'The Fade Margin'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figQ,
      caption:'$Q(z)$ with the outage targets of $10\\%$, $5\\%$ and $1\\%$ marked.'}
  ], right:[
    {t:'eq', label:'Margin for a target', tex:'M=\\sigma\\,Q^{-1}(P_{\\text{out}})\\qquad\\begin{array}{c|ccc}\\text{reliability}&90\\%&95\\%&99\\%\\\\\\hline z&1.28&1.645&2.33\\end{array}',
      note:'Reliability is $1-P_{\\text{out}}$. With $\\sigma=8$ dB the three margins are $10.3$, $13.2$ and $18.6$ dB.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Diminishing return', html:'Going from $90\\%$ to $95\\%$ costs $2.9$ dB at $\\sigma=8$ dB; going from $95\\%$ to $99\\%$ costs $5.5$ dB more.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$\\sigma=6$ dB and $95\\%$ edge reliability.<div class="nsep"></div>What margin is needed?',
        ask:{key:'m1-margin-tab', choices:['$9.9$ dB','$6$ dB','$14$ dB'], answer:0,
          why:'$1.645\\times6=9.87$ dB.'}}]}
  ]}
]},

{ id:'m1-ex-edge', module:'M1', nav:'Worked example · outage at the edge', title:'Worked example: outage at the cell edge',
  objective:'Compute the outage and reliability at the edge of a cell from its margin and sigma.',
  keywords:'worked example outage cell edge margin 8 dB sigma 8 dB Q of 1 reliability 84 percent',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Worked example'},
  {t:'title', text:'Worked Example: Outage at the Cell Edge'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figOutage,
      caption:'The case of the example: $M=8$ dB, $\\sigma=8$ dB.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'At the cell edge the mean power is $8$ dB above $P_{\\min}$, and $\\sigma=8$ dB.<div class="nsep"></div>Find the outage and the reliability at the edge.',
      ask:{key:'m1-ex-edge', choices:['$16\\%$ and $84\\%$','$8\\%$ and $92\\%$','$50\\%$ and $50\\%$'], answer:0,
        why:'The margin is one $\\sigma$, and $Q(1)=0.159$.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Solution', tex:'\\begin{aligned}P_{\\text{out}}&=Q\\!\\left(\\frac{8}{8}\\right)=Q(1)\\\\&=0.159\\\\1-P_{\\text{out}}&=0.841\\end{aligned}',
        note:'One mobile in six at the edge is in outage.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Check', html:'A Gaussian keeps $68.3\\%$ within $\\pm\\sigma$, so each tail holds $(1-0.683)/2=15.9\\%$.'}]}
  ]}
]},

{ id:'m1-ex-power', module:'M1', nav:'Worked example · power for 95 % (1/2)', title:'Worked example: transmit power for 95 % reliability (1/2)',
  objective:'Size the shadowing margin for 95 % edge reliability.',
  keywords:'worked example transmit power 95 percent reliability shadowing margin sigma 6 dB inverse Q 1.645',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Worked example'},
  {t:'title', text:'Worked Example: Transmit Power for 95 % Reliability (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figQ,
      caption:'The $5\\%$ point of $Q$ sits at $z=1.645$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'The path loss to the edge is $125$ dB on average, the antenna gains total $10$ dB, $P_{\\min}=-95$ dBm and $\\sigma=6$ dB.<div class="nsep"></div>Find $P_t$ for $95\\%$ reliability at the edge.',
      ask:{key:'m1-ex-power', choices:['about $30$ dBm','about $20$ dBm','about $40$ dBm'], answer:0,
        why:'Without shadowing $P_t=-95+125-10=20$ dBm; the margin adds about $10$ dB.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · The margin', tex:'M=1.645\\times6=9.87\\;\\text{dB}',
        note:'$Q(1.645)=0.05$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · Required mean power', tex:'\\bar P_r(R)=P_{\\min}+M=-95+9.87=-85.1\\;\\text{dBm}',
        note:'The mean at the edge must sit $M$ above the sensitivity.'}]}
  ]}
]},

{ id:'m1-ex-power-b', module:'M1', nav:'Worked example · power for 95 % (2/2)', title:'Worked example: transmit power for 95 % reliability (2/2)',
  objective:'Work the link budget backwards from the required mean power to the transmit power.',
  keywords:'worked example link budget backwards transmit power 29.9 dBm 1 watt check',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Worked example'},
  {t:'title', text:'Worked Example: Transmit Power for 95 % Reliability (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figOutage(9.87, 6),
      caption:'With $M=9.87$ dB and $\\sigma=6$ dB, the tail below $P_{\\min}$ holds $5\\%$ of the edge locations.'}
  ], right:[
    {t:'eq', label:'Step 3 · Transmit power', tex:'\\begin{aligned}P_t&=\\bar P_r(R)+PL-G\\\\&=-85.1+125-10\\\\&=29.9\\;\\text{dBm}\\end{aligned}',
      note:'The budget $\\bar P_r=P_t+G-PL$ solved for $P_t$: about $1$ W.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'Check', html:'With $P_t=29.9$ dBm the edge mean is $29.9+10-125=-85.1$ dBm. That is $9.9$ dB above $P_{\\min}$, and $Q(9.9/6)=Q(1.65)\\approx0.05$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Adding $\\sigma$ instead of $1.645\\,\\sigma$. A margin of $6$ dB gives only $84\\%$ at the edge.'}]}
  ]}
]},

{ id:'m1-cover', module:'M1', nav:'From the edge to the whole cell', title:'From the edge to the whole cell',
  objective:'Define the cell coverage percentage and read it for given exponent and sigma.',
  keywords:'cell coverage percentage area useful service area reudink edge reliability gamma sigma table',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing and coverage'},
  {t:'title', text:'From the Edge to the Whole Cell'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCoverMap,
      caption:'A simulated cell with $\\gamma=3.5$, $\\sigma=8$ dB and $P_{\\min}=\\bar P_r(R)$. Red squares are in outage.'}
  ], right:[
    {t:'eq', label:'Cell coverage percentage', key:true, tex:'C=Q(a)+\\exp\\!\\left(\\frac{2-2ab}{b^{2}}\\right)Q\\!\\left(\\frac{2-ab}{b}\\right),\\quad a=\\frac{P_{\\min}-\\bar P_r(R)}{\\sigma},\\;b=\\frac{10\\gamma\\log_{10}e}{\\sigma}',
      note:'$C$ is the expected share of the cell area where $P_r>P_{\\min}$. With $P_{\\min}=\\bar P_r(R)$, $a=0$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Better than the edge', html:'Inside the cell the mean power is higher than at the edge. With $a=0$ the edge is covered only half the time, yet $C=0.77$ for $\\gamma=4$, $\\sigma=8$ dB.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$a=0$ and $\\sigma$ falls toward $0$ dB.<div class="nsep"></div>$C$ tends to',
        ask:{key:'m1-cover', choices:['$1$','$0.5$','$0$'], answer:0,
          why:'With no shadowing every location inside the edge is above $P_{\\min}$.'}}]}
  ]}
]},

{ id:'m1-cover-b', module:'M1', nav:'Cell coverage (derivation, 1/2)', title:'Cell coverage (derivation, 1/2)',
  objective:'Write the coverage percentage as an area integral of the coverage probability at each radius.',
  keywords:'derivation cell coverage integral indicator expectation polar coordinates coverage probability at radius r',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing and coverage'},
  {t:'title', text:'Cell Coverage (Derivation, 1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCoverMap,
      caption:'Each small square is an element $\\mathrm{d}A$. $C$ is the expected share of squares that are green.'}
  ], right:[
    {t:'eq', label:'Step 1 · Average over the area', tex:'\\begin{aligned}C&=\\frac{1}{\\pi R^{2}}\\int_{\\text{cell}}p\\big(P_r(r)>P_{\\min}\\big)\\,\\mathrm{d}A\\\\&=\\frac{1}{\\pi R^{2}}\\int_{0}^{2\\pi}\\!\\!\\int_{0}^{R}P_A(r)\\,r\\,\\mathrm{d}r\\,\\mathrm{d}\\theta\\\\&=\\frac{2}{R^{2}}\\int_{0}^{R}P_A(r)\\,r\\,\\mathrm{d}r\\end{aligned}',
      note:'Each element counts with its chance of coverage, and $\\mathrm{d}A=r\\,\\mathrm{d}r\\,\\mathrm{d}\\theta$. The model is used down to $r=0$, which is close when $d_r\\ll R$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Coverage at radius r', tex:'\\begin{aligned}P_A(r)&=Q\\!\\left(\\frac{P_{\\min}-\\bar P_r(R)+10\\gamma\\log_{10}(r/R)}{\\sigma}\\right)\\\\&=Q\\!\\left(a+b\\ln\\frac{r}{R}\\right)\\end{aligned}',
        note:'$\\bar P_r(r)=\\bar P_r(R)-10\\gamma\\log_{10}(r/R)$. With $\\log_{10}x=\\log_{10}e\\,\\ln x$ the argument becomes $a+b\\ln(r/R)$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'At the centre, $r\\to0$.<div class="nsep"></div>$P_A(r)$ tends to',
        ask:{key:'m1-cover-b', choices:['$1$','$0.5$','$Q(a)$'], answer:0,
          why:'$\\ln(r/R)\\to-\\infty$, so the argument of $Q$ goes to $-\\infty$ and $Q\\to1$.'}}]}
  ]}
]},

{ id:'m1-cover-c', module:'M1', nav:'Cell coverage (derivation, 2/2)', title:'Cell coverage (derivation, 2/2)',
  objective:'Evaluate the coverage integral by parts and complete the square to reach the closed form.',
  keywords:'derivation cell coverage integration by parts substitution complete the square closed form Q exp',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing and coverage'},
  {t:'title', text:'Cell Coverage (Derivation, 2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCoverCurve,
      caption:'The closed form for $a=0$. $C$ grows as $\\sigma$ falls and, at fixed $\\sigma$, as $\\gamma$ grows.'}
  ], right:[
    {t:'eq', label:'Step 3 · By parts, with x = r/R', tex:'\\begin{aligned}C&=\\int_{0}^{1}2x\\,Q(a+b\\ln x)\\,\\mathrm{d}x\\\\&=\\Big[x^{2}Q(a+b\\ln x)\\Big]_{0}^{1}+\\int_{0}^{1}x^{2}\\frac{b}{x}\\,\\frac{e^{-(a+b\\ln x)^{2}/2}}{\\sqrt{2\\pi}}\\,\\mathrm{d}x\\\\&=Q(a)+\\int_{-\\infty}^{a}\\frac{1}{\\sqrt{2\\pi}}\\,e^{-y^{2}/2+2(y-a)/b}\\,\\mathrm{d}y\\end{aligned}',
      note:'$\\mathrm{d}Q(u)/\\mathrm{d}u=-e^{-u^2/2}/\\sqrt{2\\pi}$. Then $y=a+b\\ln x$, so $x=e^{(y-a)/b}$ and $\\mathrm{d}x=x\\,\\mathrm{d}y/b$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 4 · Complete the square', tex:'\\begin{aligned}-\\tfrac{y^{2}}{2}+\\tfrac{2(y-a)}{b}&=-\\tfrac{1}{2}\\big(y-\\tfrac{2}{b}\\big)^{2}+\\tfrac{2-2ab}{b^{2}}\\\\C&=Q(a)+e^{(2-2ab)/b^{2}}\\,Q\\!\\left(\\tfrac{2}{b}-a\\right)\\end{aligned}',
        note:'The integral of a unit Gaussian centred at $2/b$ up to $a$ is $Q(2/b-a)$, and $2/b-a=(2-ab)/b$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$a=0$.<div class="nsep"></div>The closed form becomes',
        ask:{key:'m1-cover-c', choices:['$\\tfrac12+e^{2/b^2}Q(2/b)$','$Q(2/b)$','$\\tfrac12$'], answer:0,
          why:'$Q(0)=\\tfrac12$ and $(2-0)/b^2=2/b^2$.'}}]}
  ]}
]},

{ id:'m1-ex-cover', module:'M1', nav:'Worked example · coverage of a cell', title:'Worked example: coverage of a cell',
  objective:'Compute the coverage percentage of a cell whose edge carries an 8 dB margin.',
  keywords:'worked example cell coverage gamma 3.5 sigma 8 dB margin 8 dB a minus one b 1.9 94 percent',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Worked example'},
  {t:'title', text:'Worked Example: Coverage of a Cell'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCoverCurve,
      caption:'For comparison: with no edge margin ($a=0$), $\\gamma=4$ and $\\sigma=8$ dB give $C=0.77$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'A cell has $\\gamma=3.5$ and $\\sigma=8$ dB. The mean power at the edge is $8$ dB above $P_{\\min}$.<div class="nsep"></div>Find the edge reliability and $C$.',
      ask:{key:'m1-ex-cover', choices:['$84\\%$ at the edge, $94\\%$ of the area','$84\\%$ for both','$50\\%$ and $77\\%$'], answer:0,
        why:'The edge has one $\\sigma$ of margin; the inside of the cell does better than the edge.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · a and b', tex:'a=\\frac{-8}{8}=-1,\\qquad b=\\frac{10\\times3.5\\times0.4343}{8}=1.90',
        note:'$a$ is negative because $P_{\\min}$ lies below the edge mean. The edge reliability is $1-Q(1)=0.841$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · Solution', tex:'\\begin{aligned}C&=Q(-1)+\\exp\\!\\left(\\frac{2+3.80}{3.61}\\right)Q\\!\\left(\\frac{2+1.90}{1.90}\\right)\\\\&=0.841+4.99\\times0.0201\\\\&=0.941\\end{aligned}',
        note:'$94\\%$ of the area is covered, against $84\\%$ at the edge.'}]}
  ]}
]},

REAL_SHADOW,

{ id:'m1-lab-outage', module:'M1', nav:'Laboratory {lab} · Outage and coverage', title:'Laboratory {lab} · Outage and coverage',
  objective:'Change the margin, sigma and the path-loss exponent and watch the edge outage and the cell coverage.',
  keywords:'laboratory outage margin sigma bell curve tail Q function cell coverage percentage interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing and coverage'},
  {t:'title', text:'Laboratory {lab} · Outage and Coverage'},
  {t:'lede', text:'The bell is the received power at the cell edge. Move the margin and $\\sigma$ and watch the tail; the readout gives the coverage of the whole cell.'},
  {t:'lab', id:'OU'}
]},

{ id:'m1-code-shadow', module:'M1', nav:'Code · Shadowing', title:'Shadowing in code',
  objective:'Compute the outage at the cell edge, the transmit power for a target reliability and the coverage of a whole cell.',
  keywords:'code matlab python program run shadowing outage fade margin reliability transmit power cell coverage',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 1 · Shadowing in code'},
  {t:'title', text:'Shadowing in Code'},
  {t:'raw', html:()=>CODEBANK.page('m1-code-shadow')}
]},

/* ---------------------------------------------------------------- 1.5 ---- */
{ id:'m1-chain', module:'M1', nav:'From budget to coverage', title:'From budget to coverage',
  objective:'Follow one link from its budget through path loss and shadowing to its coverage.',
  keywords:'summary link budget path loss exponent shadowing margin outage coverage chain of the chapter',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Summary'},
  {t:'title', text:'From Budget to Coverage'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figBand,
      caption:'The whole chapter in one picture: a mean line set by the budget and the exponent, and a spread set by $\\sigma$.'}
  ], right:[
    {t:'note', kind:'def', head:'The steps of the chapter', html:'<ol class="steps"><li>Budget: $P_r=P_t+G_t+G_r-PL$ in dB.</li><li>Path loss: $PL(d_r)+10\\gamma\\log_{10}(d/d_r)$.</li><li>Shadowing: a Gaussian term of spread $\\sigma$ in dB.</li><li>Outage $Q(M/\\sigma)$ at the edge; coverage $C$ over the cell.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'The thread', html:'This chapter fixes the mean power and its slow variation. Chapter 2 adds the fast fading that rides on top of it.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A design raises the edge margin from $1\\sigma$ to $2\\sigma$.<div class="nsep"></div>The edge outage falls to',
        ask:{key:'m1-chain', choices:['$2.3\\%$','$8\\%$','$0\\%$'], answer:0,
          why:'$Q(2)=0.023$.'}}]}
  ]}
]},

{ id:'m1-quick', module:'M1', nav:'Quick check', title:'Quick check',
  objective:'Check the chapter ideas with six short predictions.',
  keywords:'quick check predict dbm noise floor free space exponent outage margin coverage',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Quick check'},
  {t:'title', text:'Quick Check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [{t:'note', kind:'def', head:'Decibels', html:'$100$ mW is',
      ask:{key:'m1-qc0', choices:['$20$ dBm','$10$ dBm','$100$ dBm'], answer:0,
        why:'$10\\log_{10}100=20$ dBm.'}}],
    [{t:'note', kind:'def', head:'Noise', html:'The thermal floor of a $1$ MHz channel at $290$ K is',
      ask:{key:'m1-qc1', choices:['$-114$ dBm','$-174$ dBm','$-104$ dBm'], answer:0,
        why:'$-174+60=-114$ dBm.'}}],
    [{t:'note', kind:'def', head:'Free space', html:'Tripling the distance in free space adds',
      ask:{key:'m1-qc2', choices:['$9.5$ dB','$4.8$ dB','$19.1$ dB'], answer:0,
        why:'$20\\log_{10}3=9.54$ dB.'}}],
    [{t:'note', kind:'def', head:'Exponent', html:'With $\\gamma=3.5$, one decade of distance adds',
      ask:{key:'m1-qc3', choices:['$35$ dB','$3.5$ dB','$70$ dB'], answer:0,
        why:'$10\\gamma=35$ dB per decade.'}}],
    [{t:'note', kind:'def', head:'Outage', html:'A margin of $2.33\\sigma$ gives an edge outage of',
      ask:{key:'m1-qc4', choices:['$1\\%$','$5\\%$','$10\\%$'], answer:0,
        why:'$Q(2.33)=0.0099$.'}}],
    [{t:'note', kind:'def', head:'Coverage', html:'With $P_{\\min}=\\bar P_r(R)$, the share of the cell covered is',
      ask:{key:'m1-qc5', choices:['more than $50\\%$','exactly $50\\%$','less than $50\\%$'], answer:0,
        why:'The edge is $50\\%$, and every point inside has a higher mean.'}}]
  ]}
]},

{ id:'m1-synth', module:'M1', nav:'Summary', title:'Chapter 1 summary',
  objective:'Collect the results this chapter contributes to the rest of the course.',
  keywords:'summary decibels noise floor link budget friis two ray log distance shadowing outage fade margin coverage recall',
  dark:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Summary'},
  {t:'title', text:'Chapter 1 summary'},
  {t:'raw', html:()=>RECALL.deck('m1', [
    {q:'How is a power written in dBm?', glyph:G1.db,
     a:'$P_{\\text{dBm}}=10\\log_{10}(P/1\\;\\text{mW})$. A factor of $10$ is $10$ dB, a factor of $2$ is $3$ dB.'},
    {q:'What is the thermal noise floor?', glyph:G1.noise,
     a:'$N=kTB$: $-174+10\\log_{10}B$ dBm at $290$ K, plus the noise figure.'},
    {q:'What is the link budget?', glyph:G1.stair,
     a:'$P_r=P_t+G_t+G_r-PL$, powers in dBm and gains and losses in dB. The margin is $P_r-P_{\\min}$.'},
    {q:'What is the free-space loss?', glyph:G1.friis,
     a:'$P_r/P_t=G_tG_r(\\lambda/4\\pi d)^2$, so $PL_{\\text{fs}}=20\\log_{10}(4\\pi d/\\lambda)$: $20$ dB per decade.'},
    {q:'What does the ground reflection do far away?', glyph:G1.two,
     a:'Far beyond $d_c=4h_th_r/\\lambda$, $P_r\\approx P_tG(h_th_r)^2/d^4$: $40$ dB per decade.'},
    {q:'What is the log-distance model?', glyph:G1.slope,
     a:'$PL(d)=PL(d_r)+10\\gamma\\log_{10}(d/d_r)$, with $\\gamma$ from $2$ in free space to about $4$ in a city.'},
    {q:'How is shadowing modelled?', glyph:G1.bell,
     a:'A Gaussian term in dB with spread $\\sigma$, typically $4$ to $13$ dB: log-normal in linear power.'},
    {q:'What is the outage at a distance?', glyph:G1.tail,
     a:'$P_{\\text{out}}=Q(M/\\sigma)$ with $M=\\bar P_r-P_{\\min}$. $95\\%$ needs $M=1.645\\sigma$.'},
    {q:'What share of a cell is covered?', glyph:G1.cell,
     a:'$C=Q(a)+e^{(2-2ab)/b^2}Q\\big((2-ab)/b\\big)$, always more than the reliability at the edge.'}
  ], {cols:3})},
  {t:'reveal', at:1, items:[
    {t:'note', kind:'ok', head:'Method', html:'<span style="color:var(--graphite)">Work every link in dB. Find the mean power from the budget and the path-loss model, then keep a margin of a few $\\sigma$ for shadowing. Chapter 2 adds the fading that varies over a wavelength.</span>'}]}
]}
];

/* the glossary entries this chapter introduces */
Object.assign(CONTENT.GLOSS, {
  Pt:{ s:'P_t,\\;P_r', d:'Transmit power and received power, in W or in dBm.', go:'m1-link' },
  Gt:{ s:'G_t,\\;G_r', d:'Transmit and receive antenna gains over an isotropic antenna, in dBi.', go:'m1-link' },
  PL:{ s:'PL', d:'Path loss: $10\\log_{10}(P_t/P_r)$ between isotropic antennas, in dB.', go:'m1-budget' },
  N0:{ s:'N_0,\\;N', d:'Noise density $kT$ and noise power $N_0B$. At $290$ K, $N_0$ is $-174$ dBm/Hz.', go:'m1-noise' },
  NF:{ s:'NF', d:'Noise figure: the noise a receiver adds above the thermal floor, in dB.', go:'m1-noise' },
  Pmin:{ s:'P_{\\min}', d:'Sensitivity: the least received power a receiver works with, $N+\\mathrm{SNR}_{\\min}$.', go:'m1-snr' },
  lam:{ s:'\\lambda', d:'Wavelength, $\\lambda=c/f_c$ with $c=3\\times10^8$ m/s.', go:'m1-friis' },
  dc:{ s:'d_c', d:'Critical distance of the two-ray model, $4h_th_r/\\lambda$. Far beyond it the power falls with $d^4$.', go:'m1-tworay' },
  gam:{ s:'\\gamma', d:'Path-loss exponent: path loss grows by $10\\gamma$ dB per decade of distance.', go:'m1-logdist' },
  sig:{ s:'\\sigma', d:'Standard deviation of shadowing in dB.', go:'m1-shadow' },
  Mg:{ s:'M', d:'Fade margin: mean received power above $P_{\\min}$, in dB.', go:'m1-outage' },
  Qf:{ s:'Q(z)', d:'Gaussian tail: the probability that a standard Gaussian exceeds $z$.', go:'m1-outage' },
  Cc:{ s:'C', d:'Cell coverage percentage: the expected share of the cell area with $P_r>P_{\\min}$.', go:'m1-cover' }
});

window.SCENES_M1 = SC;
})();
