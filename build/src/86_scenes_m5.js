/* ==========================================================================
   Module 5 — Spread Spectrum and Multiple Access.

   The fifth chapter of the course. Chapter 4 met the echoes of a wideband
   channel with an equalizer or with OFDM. This chapter widens the signal on
   purpose. A code that is independent of the data spreads each symbol over a
   band far wider than the data needs, and the receiver removes the code by
   correlating with a synchronised copy of it.

   Section 5.1 treats single-user spread spectrum: direct sequence (DSSS),
   the processing gain, the rejection of narrowband interference and echoes,
   and frequency hopping (FHSS). Section 5.2 treats sharing: code division
   (CDMA) with orthogonal and random codes, the near-far effect and power
   control, then FDMA, TDMA, OFDMA and random access, with the numbers of
   GSM, IS-95, WCDMA and LTE.

   Every teaching scene is a slide: one figure on the left, two to four cards
   on the right. A derivation is shown in full, one step to a line. Each
   teaching section closes with a gallery and a laboratory.

   Colour: cyan is the data or the transmitted signal, violet the spreading
   code or any intermediate quantity, amber the channel, green the despread or
   received output, red interference and errors. Noise takes no colour.

   Section and equation numbers in the comments refer to the March 2020
   draft of Goldsmith, Wireless Communications, posted for Stanford EE359.
   Every simulated trace uses a seeded generator, so the artifact stays
   byte-reproducible.
   ========================================================================== */
(function(){
const P = PLOT, C = P.COL;

let GAL = false;
const SZ  = o => Object.assign({w:560,h:380,pad:{l:64,r:26,t:24,b:46}}, GAL ? {w:520,h:250,pad:{l:64,r:26,t:24,b:42}} : {}, o);
const gal = f => () => { GAL = true; try { return f(); } finally { GAL = false; } };
const LOG = Math.log10, PI = Math.PI, EXP = Math.exp, SQ = Math.sqrt;
const EY1 = 'Chapter 5 · Spread spectrum', EY2 = 'Chapter 5 · Multiple access', EY3 = 'Chapter 5 · Summary';

/* ---- seeded generators, so every figure is the same on every build ---- */
function urand(seed){
  let a = seed>>>0;
  return () => { a = (a + 0x6D2B79F5)>>>0; let t = a;
    t = Math.imul(t ^ (t>>>15), t | 1); t ^= t + Math.imul(t ^ (t>>>7), t | 61);
    return ((t ^ (t>>>14))>>>0) / 4294967296; };
}

/* ---- the mathematics every figure draws from ---- */
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z);
  const y = t*EXP(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277)))))))));
  return x >= 0 ? y : 2-y; };
const Q = x => 0.5*erfc(x/SQ(2));
const lin = d => Math.pow(10, d/10), dbOf = x => 10*LOG(x);
const sinc = x => Math.abs(x) < 1e-9 ? 1 : Math.sin(PI*x)/(PI*x);
const sinc2 = x => { const s = sinc(x); return s*s; };
const BARK = [1,-1,1,1,-1,1,1,1,-1,-1,-1];                 /* the 11-chip Barker code */
const BITS3 = [1,-1,1];
/* the m-sequence of a 5-stage register with feedback from stages 5 and 3, as +1 and -1 */
const MS = (() => { let reg = [1,1,1,1,1]; const o = [];
  for(let i=0;i<31;i++){ o.push(1 - 2*reg[4]); const fb = reg[4]^reg[2]; reg = [fb].concat(reg.slice(0,4)); }
  return o; })();
/* Walsh matrix by the Hadamard recursion */
function walsh(n){ let h = [[1]];
  while(h.length < n){ const m = h.length, g = [];
    for(let i=0;i<m;i++){ g.push(h[i].concat(h[i])); }
    for(let i=0;i<m;i++){ g.push(h[i].concat(h[i].map(v => -v))); }
    h = g; }
  return h; }
const W8 = walsh(8);
/* the hopping patterns of the figures, as 0-based channel numbers */
const HOP_A = [6,5,7,2,3,4,0,1], HOP_B = [1,4,7,0,5,2,0,3], JAM_CH = 3;

/* ---- figure helpers ---- */
const decTex = v => '10^{'+Math.round(v)+'}';
const decTicks = (a, x, vals) => vals.filter(v => v !== -1).forEach(v => a.note(x, v-0.05, decTex(v), {tex:true, color:C.muted, anchor:'start'}));
const bar = (a, x0, x1, y0, y1, col, op) => a.under(`<rect x="${a.sx(x0).toFixed(1)}" y="${a.sy(Math.max(y0,y1)).toFixed(1)}"
  width="${(a.sx(x1)-a.sx(x0)).toFixed(1)}" height="${Math.abs(a.sy(y0)-a.sy(y1)).toFixed(1)}" fill="${col}" opacity="${op==null?1:op}" rx="2"/>`);
/* a staircase through the values of a chip sequence */
const stepPts = (vals, y0, amp, dx) => { const d = dx || 1, p = [];
  vals.forEach((v, i) => { p.push([i*d, y0 + amp*v]); p.push([(i+1)*d, y0 + amp*v]); }); return p; };
/* an error-rate axis with decade labels in the margin; yr is in decades of the error rate */
function logAx(o){
  const x0 = o.xr[0], x1 = o.xr[1], mg = 0.1*(x1-x0), xr = [x0-mg, x1];
  const a = P.Axes(SZ(Object.assign({yr:[-6,-0.02], ylabel:'P_b', yticksOverride:[-5,-3,-1], ytickfmt:v => ''}, o, {xr})));
  decTicks(a, xr[0] + (xr[1]-xr[0])*0.01, [-5,-3,-1]);
  a.xmin0 = x0; a.xr1 = x1; a.yfloor = ((o && o.yr) ? o.yr[0] : -6) + 0.3;
  return a;
}
const lgCurve = (a, f, col, o) => a.curve(x => { if(x < a.xmin0) return NaN; const v = LOG(Math.max(f(x), 1e-30)); return v < a.yfloor ? NaN : v; },
  Object.assign({color:col, width:2.4, n:300}, o));

/* ---- the scene shell: one figure, a few cards, some of them revealed in steps ---- */
const SMALLW = new Set(['a','an','the','of','in','on','at','to','and','or','for','with','by','vs','is','are','from']);
const hd = s => s.split(' ').map((w,i) => (i && SMALLW.has(w)) ? w : w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
function SL(o){
  const cards = o.cards.map(c => Array.isArray(c) ? {t:'reveal', at:c[0], items:[c[1]]} : c);
  const steps = o.steps != null ? o.steps : Math.max(0, ...o.cards.filter(Array.isArray).map(c => c[0]));
  const left = o.figs ? [{t:'grid', cols:1, gap:'10px', items:o.figs.map(([s,c]) => [{t:'fig', frame:true, svg:s, caption:c}])}]
                      : [{t:'fig', frame:true, grow:true, svg:o.fig, caption:o.cap}];
  return { id:o.id, module:'M5', nav:o.nav || o.title, title:o.title, objective:o.obj, keywords:o.kw, slide:true, steps,
    budget:o.budget,
    blocks:[{t:'eyebrow', text:o.ey || EY1}, {t:'title', text:o.hd || hd(o.title)},
            {t:'cols', ratio:o.ratio || 'c-5-7', fill:true, left, right:cards}] };
}
const def  = (head, html, ask) => ({t:'note', kind:'def',  head, html, ask});
const warn = (head, html) => ({t:'note', kind:'warn', head, html});
const ok   = (head, html) => ({t:'note', kind:'ok',   head, html});
const err  = html => ({t:'note', kind:'err', head:'Common error', html});
const eq   = (label, tex, note, extra) => Object.assign({t:'eq', label, tex, note}, extra);
const gv   = (stmt, q, key, choices, answer, why) => def('Given', stmt + '<div class="nsep"></div>' + q, {key, choices, answer, why});
const gallery = cfg => ({ id:cfg.id, module:'M5', nav:cfg.nav, title:cfg.title,
  objective:cfg.objective, keywords:cfg.keywords,
  budget:'a gallery of four everyday cases. Each figure is one example',
  slide:true, steps:cfg.notes.length-1, blocks:[
  {t:'eyebrow', text:cfg.eyebrow}, {t:'title', text:cfg.title},
  {t:'cols', ratio:'c-8-4', fill:true, left:[
    {t:'grid', cols:2, gap:'18px 22px', items:cfg.figs.map(([svg,cap]) => [{t:'fig', frame:true, svg, caption:cap}])}
  ], right:cfg.notes.map((n,i) => i ? {t:'reveal', at:i, items:[n]} : n)}
]});

/* ======================================================================
   Figures · 5.1 spread spectrum
   ====================================================================== */

/* the opening: a data spectrum and its spread version, spreading factor 8 */
function figSpec(o){
  const N = 8, a = P.Axes(SZ(Object.assign({xr:[0,12], yr:[0,1.14], xlabel:'f/R_b', ylabel:'\\text{density}', xstep:4, yticksOverride:[0,0.5,1]}, o)));
  a.curve(f => sinc2(f), {color:C.in, width:2.6, n:700});
  a.curve(f => sinc2(f/N)/N, {color:C.mid, width:2.6, n:700});
  a.note(1.3, 0.86, '\\text{data}', {tex:true, color:C.in, anchor:'start', fs:14});
  a.note(2.0, 0.26, '\\text{spread, }N=8', {tex:true, color:C.mid, anchor:'start', fs:14});
  return a.svg();
}
/* the opening: the error rate of one user against the number of users, N = 32, Eb/N0 = 10 dB */
const gaussK = (N, K, e) => Q(1/SQ((K-1)/N + 1/(2*lin(e))));
function figOpenBer(){
  const a = logAx({h:210, xr:[1,32], xlabel:'K', xstep:8, xticksOverride:[1,8,16,24,32]});
  lgCurve(a, K => gaussK(32, K, 10), C.err, {width:2.6});
  a.poly([[a.xmin0,-2],[a.xr1,-2]], {color:C.muted, dash:'3 3', opacity:0.7, width:1.2});
  return a.svg();
}

/* 5.1 · data, code and their product over three bits */
function figBits(){
  const a = P.Axes(SZ({xr:[0,33], yr:[-1.5,7.8], xlabel:'t/T_c', ylabel:'', xstep:11, yticksOverride:[], ytickfmt:() => ''}));
  const data = BITS3.flatMap(b => new Array(11).fill(b)), code = BITS3.flatMap(() => BARK), prod = data.map((d, i) => d*code[i]);
  [11,22].forEach(x => a.vline(x, {color:C.muted, dash:'3 3', opacity:0.7}));
  [[data,6.2,C.in,'b(t)'],[code,3.1,C.mid,'c(t)'],[prod,0,C.in,'b(t)\\,c(t)']].forEach(([v, y, col, t]) => {
    a.poly([[0,y],[33,y]], {color:C.muted, dash:'2 3', opacity:0.5});
    a.poly(stepPts(v, y, 0.85), {color:col, width:2.4});
    a.note(0.4, y+1.4, t, {tex:true, color:col, anchor:'start', fs:13}); });
  return a.svg();
}
/* 5.1 · the running sum over each bit, with the right code and with the code two chips late */
function figDespread(){
  const a = P.Axes(SZ({xr:[0,33], yr:[-13,13], xlabel:'\\text{chip index}', ylabel:'\\text{running sum}', xstep:11, yticksOverride:[-11,0,11]}));
  const data = BITS3.flatMap(b => new Array(11).fill(b)), code = BITS3.flatMap(() => BARK), rx = data.map((d, i) => d*code[i]);
  [11,22].forEach(x => a.vline(x, {color:C.muted, dash:'3 3', opacity:0.7}));
  [[0,C.out],[2,C.err]].forEach(([sh, col]) => { for(let b=0;b<3;b++){ const pts = [[11*b, 0]]; let s = 0;
    for(let i=0;i<11;i++){ const n = 11*b + i; s += rx[n]*code[(n - sh + 33) % 33]; pts.push([n+1, s]); }
    a.poly(pts, {color:col, width:2.6}); } });
  a.note(1, 11.6, '\\text{right code}', {tex:true, color:C.out, anchor:'start', fs:13});
  a.note(12, -9.2, '\\text{code 2 chips late}', {tex:true, color:C.err, anchor:'start', fs:13});
  return a.svg();
}
/* 5.1 · periodic autocorrelation of the 31-chip m-sequence, two periods */
function figMseq(){
  const N = 31, a = P.Axes(SZ({xr:[-1,63], yr:[-3,34], xlabel:'\\text{shift } s\\;(\\text{chips})', ylabel:'\\textstyle\\sum c[n]\\,c[n+s]', xstep:31, yticksOverride:[0,31], xticksOverride:[0,31,62]}));
  const pts = []; for(let s=0;s<=62;s++){ pts.push([s, (s % N === 0) ? 31 : -1]); }
  a.stem(pts, {color:C.mid});
  a.note(33, 17, '-1', {tex:true, color:C.mid, anchor:'start', fs:14});
  return a.svg();
}
/* 5.1 · the two spectra of the despreading step: at the receiver, and after despreading */
function figRx(){
  const N = 8, a = P.Axes(SZ({h:175, xr:[0,12], yr:[0,1.7], xlabel:'f/R_b', ylabel:'\\text{density}', xstep:4, yticksOverride:[0,1], xticksOverride:[0,4,8,12]}));
  a.curve(f => 0.3*sinc2(f/N), {color:C.mid, width:2.4, n:700});
  a.poly([[2.7,0],[3.2,1.55],[3.7,0]], {color:C.err, width:2.6});
  a.note(3.9, 1.33, '\\text{jammer}', {tex:true, color:C.err, anchor:'start', fs:13});
  a.note(5.2, 0.62, '\\text{spread data}', {tex:true, color:C.mid, anchor:'start', fs:13});
  return a.svg();
}
function figAfter(){
  const N = 8, a = P.Axes(SZ({h:175, xr:[0,12], yr:[0,1.7], xlabel:'f/R_b', ylabel:'\\text{density}', xstep:4, yticksOverride:[0,1], xticksOverride:[0,4,8,12]}));
  a.curve(f => 1.4*sinc2(f), {color:C.in, width:2.6, n:700});
  a.curve(f => 0.24*sinc2(f/N), {color:C.err, width:2.4, n:700});
  [1].forEach(x => a.vline(x, {color:C.muted, dash:'3 3', opacity:0.7}));
  a.note(1.2, 1.32, '\\text{data}', {tex:true, color:C.in, anchor:'start', fs:13});
  a.note(3.2, 0.5, '\\text{jammer, spread}', {tex:true, color:C.err, anchor:'start', fs:13});
  return a.svg();
}
/* 5.1 · error rate against the code length for three jammer levels, noise variance 0.25 a chip */
const pbJam = (N, jdb) => Q(SQ(N/(lin(jdb) + 0.25)));
function figJamBer(){
  const a = logAx({h:380, xr:[2,10], xlabel:'N', xstep:2, xticksOverride:[2,4,6,8,10], xtickfmt:v => String(Math.pow(2, v))});
  [[0,C.out],[12,C.mid],[20,C.err]].forEach(([j, col]) => lgCurve(a, x => pbJam(Math.pow(2, x), j), col, {width:2.6}));
  a.poly([[a.xmin0,-3],[a.xr1,-3]], {color:C.muted, dash:'3 3', opacity:0.7, width:1.2});
  a.note(5.6, -5.3, '0\\;\\text{dB}', {tex:true, color:C.out, anchor:'start', fs:13});
  a.note(8.3, -4.1, '12\\;\\text{dB}', {tex:true, color:C.mid, anchor:'start', fs:13});
  a.note(9.0, -1.15, '20\\;\\text{dB}', {tex:true, color:C.err, anchor:'start', fs:13});
  return a.svg();
}
/* 5.1 · processing gain of the four systems of Example 1, in dB */
const SYSG = [['GPS', 1.023e6/50], ['IS-95', 1.2288e6/9600], ['WCDMA', 3.84e6/12.2e3], ['11b', 11e6/1e6]];
function figSysGain(o){
  const a = P.Axes(SZ(Object.assign({xr:[0,4], yr:[0,50], xlabel:'', ylabel:'G\\;(\\text{dB})', xticksOverride:[0.5,1.5,2.5,3.5], xtickfmt:v => SYSG[Math.floor(v)][0], xstep:1, ystep:10, yticksOverride:[10,20,30,40]}, o)));
  SYSG.forEach(([n, g], i) => { const d = dbOf(g); bar(a, 0.15+i, 0.85+i, 0, d, [C.mid, C.in, C.out, C.h][i], 0.85); a.note(0.5+i, d+2.6, d.toFixed(1), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a.svg();
}
/* 5.1 · Example 2, the levels of the GPS signal and of the noise, in dBm */
function figGps(){
  const lv = [['\\text{signal}', -128.5, C.out], ['\\text{noise, }1.023\\;\\text{MHz}', -113.9, C.muted], ['\\text{noise, }50\\;\\text{Hz}', -157.0, C.muted]];
  const a = P.Axes(SZ({xr:[0,3], yr:[-170,-100], xlabel:'', ylabel:'\\text{level}\\;(\\text{dBm})', xticksOverride:[0.5,1.5,2.5], xtickfmt:v => ['sig','n1','n2'][Math.floor(v)], xstep:1, ystep:20, yticksOverride:[-160,-140,-120,-100]}));
  lv.forEach(([t, v, col], i) => { bar(a, 0.15+i, 0.85+i, -170, v, col, i === 0 ? 0.85 : 0.45); a.note(0.5+i, v+3.6, v.toFixed(1), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a.svg();
}
/* 5.1 · path resolution of three chip rates, in metres */
function figRes(o){
  const R = [['IS-95', 1.2288e6], ['WCDMA', 3.84e6], ['GPS', 1.023e6]], a = P.Axes(SZ(Object.assign({xr:[0,3], yr:[0,340], xlabel:'', ylabel:'c\\,T_c\\;(\\text{m})', xticksOverride:[0.5,1.5,2.5], xtickfmt:v => ['W-CDMA','IS-95','GPS'][Math.floor(v)], xstep:1, ystep:100, yticksOverride:[100,200,300]}, o)));
  [3.84e6, 1.2288e6, 1.023e6].forEach((r, i) => { const d = 3e8/r; bar(a, 0.15+i, 0.85+i, 0, d, [C.in, C.mid, C.h][i], 0.85); a.note(0.5+i, d+24, d.toFixed(1), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a.svg();
}
/* 5.1 · three echoes drawn with the triangle of the code autocorrelation */
function figPaths(){
  const a = P.Axes(SZ({xr:[-1,8], yr:[0,1.3], xlabel:'\\text{delay}\\;(\\text{chips})', ylabel:'\\text{relative power}', xstep:1, yticksOverride:[0.5,1]}));
  [[0,1],[2,0.6],[5,0.35]].forEach(([d, p]) => { a.poly([[d-1,0],[d,p],[d+1,0]], {color:C.h, width:2.6}); a.point(d, p, {color:C.h, r:4.4}); });
  a.note(0.15, 1.17, '1', {tex:true, color:C.ink, anchor:'start', fs:14}); a.note(2.15, 0.77, '0.6', {tex:true, color:C.ink, anchor:'start', fs:14}); a.note(5.15, 0.52, '0.35', {tex:true, color:C.ink, anchor:'start', fs:14});
  return a.svg();
}
/* 5.1 · the autocorrelation of a maximal code against the delay, N = 31 (eq. 13.19) */
const rhoC = (t, N) => Math.abs(t) <= 1 ? 1 - Math.abs(t)*(1 + 1/N) : -1/N;
function figRho(){
  const N = 31, a = P.Axes(SZ({xr:[-4,4], yr:[-0.2,1.15], xlabel:'\\tau/T_c', ylabel:'\\rho_c(\\tau)', xstep:1, yticksOverride:[0,0.5,1]}));
  a.curve(t => rhoC(t, N), {color:C.mid, width:2.8, n:801});
  a.point(0.5, rhoC(0.5, N), {color:C.err, r:5}); a.note(0.62, rhoC(0.5, N)+0.07, '0.484', {tex:true, color:C.err, anchor:'start', fs:14});
  a.point(2, rhoC(2, N), {color:C.out, r:5}); a.note(2.1, 0.12, '-1/31', {tex:true, color:C.out, anchor:'start', fs:14});
  return a.svg();
}
/* 5.1 · the combined SNR against the number of RAKE fingers, relative to the strongest path */
function figRake(){
  const p = [1, 1.6, 1.95], a = P.Axes(SZ({xr:[0,3], yr:[0,2.4], xlabel:'\\text{fingers}', ylabel:'\\text{SNR}/\\gamma_1', xticksOverride:[0.5,1.5,2.5], xtickfmt:v => String(Math.floor(v)+1), xstep:1, yticksOverride:[1,2]}));
  p.forEach((v, i) => { bar(a, 0.15+i, 0.85+i, 0, v, C.out, 0.85); a.note(0.5+i, v+0.13, v.toFixed(2), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a.svg();
}
/* 5.1 · the Barker autocorrelation, aperiodic */
function figBarkerAc(){
  const a = P.Axes(SZ({xr:[-11,11], yr:[-2.5,12.5], xlabel:'\\text{shift}\\;(\\text{chips})', ylabel:'\\textstyle\\sum c[n]\\,c[n+s]', xstep:5, yticksOverride:[0,5,10]}));
  const pts = []; for(let s=-10;s<=10;s++){ let t = 0; for(let n=0;n<11;n++){ if(n+s >= 0 && n+s < 11) t += BARK[n]*BARK[n+s]; } pts.push([s, t]); }
  a.stem(pts, {color:C.mid});
  return a.svg();
}

/* 5.1 · a hopping pattern on a time-frequency grid; marks: jammer and a second network */
function figHop(o){
  o = o || {};
  const a = P.Axes(SZ(Object.assign({xr:[0,8], yr:[0,8], xlabel:'\\text{hop}', ylabel:'\\text{channel}', xstep:1, ystep:1, xticksOverride:[0.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5], xtickfmt:v => String(Math.floor(v)+1), yticksOverride:[0.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5], ytickfmt:v => String(Math.floor(v)+1)}, o.ax || {})));
  if(o.jam) a.rect(0, JAM_CH, 8, JAM_CH+1, {fill:C.dec.err, stroke:'none'});
  HOP_A.forEach((c, h) => { a.rect(h+0.06, c+0.08, h+0.94, c+0.92, {fill:C.in, stroke:'none'}); });
  if(o.b) HOP_B.forEach((c, h) => { a.rect(h+0.2, c+0.2, h+0.8, c+0.8, {fill:C.mid, stroke:'none'}); });
  if(o.jam) HOP_A.forEach((c, h) => { if(c === JAM_CH) a.rect(h+0.02, c+0.04, h+0.98, c+0.96, {fill:'none', stroke:C.err, width:3}); });
  if(o.jam && o.b) HOP_B.forEach((c, h) => { if(c === JAM_CH) a.rect(h+0.02, c+0.04, h+0.98, c+0.96, {fill:'none', stroke:C.err, width:3}); });
  if(o.b) HOP_A.forEach((c, h) => { if(HOP_B[h] === c) a.rect(h+0.02, c+0.04, h+0.98, c+0.96, {fill:'none', stroke:C.err, width:3}); });
  return a.svg();
}
/* 5.1 · slow hopping (3 symbols a hop) and fast hopping (3 hops a symbol) */
function figSlow(){
  const a = P.Axes(SZ({h:215, xr:[0,9], yr:[0,4], xlabel:'\\text{symbols}', ylabel:'\\text{channel}', xstep:1, ystep:1, yticksOverride:[0.5,1.5,2.5,3.5], ytickfmt:v => String(Math.floor(v)+1)}));
  [2,0,3].forEach((c, h) => a.rect(3*h+0.06, c+0.1, 3*h+2.94, c+0.9, {fill:C.in, stroke:'none'}));
  for(let s=1;s<9;s++) a.vline(s, {color:C.muted, dash:'2 3', opacity:0.5});
  return a.svg();
}
function figFast(){
  const a = P.Axes(SZ({h:215, xr:[0,3], yr:[0,4], xlabel:'\\text{symbols}', ylabel:'\\text{channel}', xstep:1, ystep:1, yticksOverride:[0.5,1.5,2.5,3.5], ytickfmt:v => String(Math.floor(v)+1)}));
  [2,0,3,1,3,0,2,1,3].forEach((c, h) => a.rect(h/3+0.02, c+0.1, h/3+0.31, c+0.9, {fill:C.in, stroke:'none'}));
  [1,2].forEach(s => a.vline(s, {color:C.muted, dash:'4 3', opacity:0.8}));
  return a.svg();
}
/* 5.1 · the 79 Bluetooth channels with two Wi-Fi networks switched off */
function figBt(o){
  const a = P.Axes(SZ(Object.assign({h:300, xr:[0,79], yr:[0,2.4], xlabel:'f\\;(\\text{MHz})', ylabel:'', xstep:20, xticksOverride:[0,20,40,60,78], xtickfmt:v => String(2402+v), yticksOverride:[], ytickfmt:() => ''}, o)));
  for(let k=0;k<79;k++){ const blk = (k < 22) || (k >= 50 && k < 72); bar(a, k+0.08, k+0.92, 0.3, 1.5, blk ? C.err : C.out, blk ? 0.55 : 0.85); }
  a.note(11, 1.95, '22', {tex:true, color:C.err, anchor:'middle', fs:13}); a.note(61, 1.95, '22', {tex:true, color:C.err, anchor:'middle', fs:13});
  a.note(36, 1.95, '28', {tex:true, color:C.out, anchor:'middle', fs:13}); a.note(75.5, 1.95, '7', {tex:true, color:C.out, anchor:'middle', fs:13});
  return a.svg();
}
/* 5.1 · direct sequence and frequency hopping on a time-frequency plane */
function figDs(){
  const a = P.Axes(SZ({h:215, xr:[0,8], yr:[0,8], xlabel:'t', ylabel:'f', xstep:2, ystep:4, yticksOverride:[], ytickfmt:() => '', xticksOverride:[], xtickfmt:() => ''}));
  a.rect(0.05, 0.4, 7.95, 7.6, {fill:C.dec.mid, stroke:'none'});
  return a.svg();
}
function figFhPlane(){
  const a = P.Axes(SZ({h:215, xr:[0,8], yr:[0,8], xlabel:'t', ylabel:'f', xstep:2, ystep:4, yticksOverride:[], ytickfmt:() => '', xticksOverride:[], xtickfmt:() => ''}));
  HOP_A.forEach((c, h) => a.rect(h+0.06, c+0.08, h+0.94, c+0.92, {fill:C.in, stroke:'none'}));
  return a.svg();
}

/* ======================================================================
   Figures · 5.2 multiple access
   ====================================================================== */

/* 5.2 · a Walsh matrix as a grid of +1 (cyan) and -1 (violet) cells; rows is a list of 0-based rows to outline */
function figWalshGrid(n, o){
  o = o || {};
  const W = walsh(n), a = P.Axes(SZ(Object.assign({xr:[0,n], yr:[0,n], xlabel:'\\text{chip}', ylabel:'\\text{code}', xstep:1, ystep:1,
    xticksOverride:W.map((r, i) => i+0.5), xtickfmt:v => String(Math.floor(v)+1), yticksOverride:W.map((r, i) => i+0.5), ytickfmt:v => String(n-Math.floor(v))}, o.ax || {})));
  W.forEach((row, i) => row.forEach((v, j) => a.rect(j+0.04, n-1-i+0.04, j+0.96, n-1-i+0.96, {fill:v > 0 ? C.in : C.mid, stroke:'none'})));
  (o.rows || []).forEach(r => a.rect(0.02, n-1-r+0.02, n-0.02, n-1-r+0.98, {fill:'none', stroke:C.err, width:3}));
  if(o.quad){ a.vline(n/2, {color:C.ink, width:2.4}); a.hline(n/2, {color:C.ink, width:2.4});
    [['H',0.25,0.75],['H',0.75,0.75],['H',0.25,0.25],['-H',0.75,0.25]].forEach(([t, fx, fy]) => a.note(fx*n, fy*n, t, {tex:true, color:C.ink, anchor:'middle', fs:22})); }
  return a.svg();
}
/* 5.2 · three Walsh codes of length 8 as chip waveforms (rows 2, 3 and 5 of the matrix) */
function figSepCodes(){
  const a = P.Axes(SZ({xr:[0,8], yr:[-1.4,6.6], xlabel:'t/T_c', ylabel:'', xstep:1, yticksOverride:[], ytickfmt:() => ''}));
  [[1,4.4,'c_2'],[2,2.2,'c_3'],[4,0,'c_5']].forEach(([r, y, t]) => { a.poly([[0,y],[8,y]], {color:C.muted, dash:'2 3', opacity:0.5});
    a.poly(stepPts(W8[r], y, 0.8), {color:C.mid, width:2.4}); a.note(0.12, y+1.15, t, {tex:true, color:C.mid, anchor:'start', fs:13}); });
  return a.svg();
}
/* 5.2 · the sum of two users with Walsh codes 2 and 3, three bits each */
function figTwo(){
  const b1 = [1,-1,1], b2 = [1,1,-1], tx = [];
  for(let k=0;k<3;k++) for(let n=0;n<8;n++) tx.push(b1[k]*W8[1][n] + b2[k]*W8[2][n]);
  const a = P.Axes(SZ({xr:[0,24], yr:[-4.2,4.6], xlabel:'t/T_c', ylabel:'x(t)', xstep:8, yticksOverride:[-2,0,2]}));
  [8,16].forEach(x => a.vline(x, {color:C.muted, dash:'3 3', opacity:0.7}));
  a.poly(stepPts(tx, 0, 1), {color:C.in, width:2.6});
  [['8,\\;8',0],['-8,\\;8',1],['8,\\;-8',2]].forEach(([t, k]) => a.note(8*k+4, 3.85, t, {tex:true, color:C.out, anchor:'middle', fs:13}));
  return a.svg();
}
/* 5.2 · the partial correlation of two Walsh codes when the second is late by s chips */
function figOffset(){
  const c1 = W8[1], c2 = W8[2], pts = [];
  for(let s=0;s<8;s++){ let t = 0; for(let n=s;n<8;n++) t += c1[n]*c2[n-s]; pts.push([s, t]); }
  const a = P.Axes(SZ({xr:[-0.5,8], yr:[-2.6,2.6], xlabel:'\\text{delay } s\\;(\\text{chips})', ylabel:'A(s)', xstep:1, yticksOverride:[-1,0,1]}));
  a.stem(pts, {color:C.err});
  return a.svg();
}
/* 5.2 · the probability of each value of the normalised cross-correlation of two random codes, N = 32 */
function figRhoHist(){
  const N = 32, a = P.Axes(SZ({xr:[-1,1], yr:[0,2.7], xlabel:'\\rho', ylabel:'\\text{density}', xstep:0.5, yticksOverride:[1,2]}));
  let c = 1; const d = 2/N;
  for(let m=0;m<=N;m++){ const p = c/Math.pow(2, N), r = (N-2*m)/N; bar(a, r-d/2*0.9, r+d/2*0.9, 0, p/d, C.mid, 0.7); c = c*(N-m)/(m+1); }
  const s = 1/SQ(N);
  a.curve(x => EXP(-x*x/(2*s*s))/(s*SQ(2*PI)), {color:C.err, width:2.4, n:300});
  return a.svg();
}
/* 5.2 · the error rate of one user against the number of users, Eb/N0 = 10 dB */
function figBerUsers(o){
  o = o || {};
  const a = logAx({h:o.h || 380, xr:[1,64], xlabel:'K', xstep:16, xticksOverride:[1,16,32,48,64]});
  [[16,C.in],[32,C.mid],[64,C.out]].forEach(([N, col]) => lgCurve(a, K => K > N ? NaN : gaussK(N, K, 10), col, {width:2.6}));
  a.poly([[a.xmin0,-2],[a.xr1,-2]], {color:C.muted, dash:'3 3', opacity:0.7, width:1.2});
  [[16,3,C.in],[32,5,C.mid],[64,9,C.out]].forEach(([N, K, col]) => a.point(K, LOG(gaussK(N, K, 10)), {color:col, r:4.6}));
  a.note(14.5, -4.55, 'N=16', {tex:true, color:C.in, anchor:'start', fs:13}); a.note(31, -4.55, 'N=32', {tex:true, color:C.mid, anchor:'start', fs:13}); a.note(51, -4.55, 'N=64', {tex:true, color:C.out, anchor:'start', fs:13});
  if(o.mark){ a.point(4, LOG(gaussK(64, 4, 10)), {color:C.err, r:5.4}); a.vline(4, {color:C.err, dash:'4 3', opacity:0.8}); }
  return a.svg();
}
/* 5.2 · the SIR after despreading against the excess power of one near user, N = 64 */
function figNearFar(){
  const a = P.Axes(SZ({xr:[0,40], yr:[-25,22], xlabel:'\\text{excess power of the near user}\\;(\\text{dB})', ylabel:'\\text{SIR}\\;(\\text{dB})', xstep:10, ystep:10, yticksOverride:[-20,-10,0,10,20]}));
  const g = dbOf(64);
  a.hline(7.33, {color:C.muted, dash:'6 4', opacity:0.9});
  a.curve(x => g - x, {color:C.err, width:2.8, n:50});
  a.point(g - 7.33, 7.33, {color:C.out, r:5.4});
  a.note(g-7.33+1.2, 11.5, '10.7', {tex:true, color:C.out, anchor:'start', fs:14});
  a.note(1, 4.4, '7.33\\;\\text{dB needed}', {tex:true, color:C.muted, anchor:'start', fs:13});
  return a.svg();
}
/* 5.2 · Foschini-Miljanic iteration for two users: SINR of each against the iteration */
const PC = { g:[1, 0.04], G:32, n:1e-3, tgt:4 };
function pcRun(iters){
  let Pw = [0.1, 0.1]; const rows = [];
  for(let i=0;i<=iters;i++){
    const rx = [PC.g[0]*Pw[0], PC.g[1]*Pw[1]], s = [rx[0]/(PC.n + rx[1]/PC.G), rx[1]/(PC.n + rx[0]/PC.G)];
    rows.push({P:Pw.slice(), sinr:s}); Pw = [PC.tgt/s[0]*Pw[0], PC.tgt/s[1]*Pw[1]];
  }
  return rows;
}
function figPc(){
  const R = pcRun(8), a = P.Axes(SZ({xr:[0,8], yr:[-2,22], xlabel:'\\text{iteration } i', ylabel:'\\text{SINR}\\;(\\text{dB})', xstep:2, ystep:10, yticksOverride:[0,10,20]}));
  a.hline(dbOf(PC.tgt), {color:C.muted, dash:'6 4', opacity:0.9});
  a.poly(R.map((r, i) => [i, dbOf(r.sinr[0])]), {color:C.out, width:2.6}); R.forEach((r, i) => a.point(i, dbOf(r.sinr[0]), {color:C.out, r:4}));
  a.poly(R.map((r, i) => [i, dbOf(r.sinr[1])]), {color:C.mid, width:2.6}); R.forEach((r, i) => a.point(i, dbOf(r.sinr[1]), {color:C.mid, r:4}));
  a.note(5.3, 8.3, '6.02\\;\\text{dB target}', {tex:true, color:C.muted, anchor:'start', fs:13});
  a.note(0.25, 18.4, '\\text{near user}', {tex:true, color:C.out, anchor:'start', fs:13});
  a.note(0.25, -1.2, '\\text{far user}', {tex:true, color:C.mid, anchor:'start', fs:13});
  return a.svg();
}
/* 5.2 · the power of one asynchronous interferer, as a share of the aligned case, against its chip offset */
function figAsync(){
  const a = P.Axes(SZ({xr:[0,1], yr:[0,1.15], xlabel:'\\varepsilon', ylabel:'\\varepsilon^2+(1-\\varepsilon)^2', xstep:0.25, yticksOverride:[0.5,1]}));
  a.curve(e => e*e + (1-e)*(1-e), {color:C.mid, width:2.8, n:200});
  a.hline(2/3, {color:C.err, dash:'6 4', opacity:1});
  a.note(0.04, 0.74, '2/3', {tex:true, color:C.err, anchor:'start', fs:14});
  return a.svg();
}
/* 5.2 · users that fit at 1 % error with N = 64: three assumptions */
function figUsersCmp(){
  const v = [12, 36, 64], a = P.Axes(SZ({xr:[0,3], yr:[0,76], xlabel:'', ylabel:'K', xticksOverride:[0.5,1.5,2.5], xtickfmt:x => ['sync','async','Walsh'][Math.floor(x)], xstep:1, ystep:20, yticksOverride:[20,40,60]}));
  v.forEach((k, i) => { bar(a, 0.2+i, 0.8+i, 0, k, [C.err, C.mid, C.out][i], 0.85); a.note(0.5+i, k+4.2, String(k), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a.svg();
}
/* 5.2 · carrier bandwidth and chip rate of IS-95 and WCDMA, in MHz */
function figStd(o){
  const a = P.Axes(SZ(Object.assign({xr:[0,4], yr:[0,6], xlabel:'', ylabel:'\\text{MHz}', xticksOverride:[1,3], xtickfmt:x => x < 2 ? 'IS-95' : 'WCDMA', xstep:1, ystep:2, yticksOverride:[2,4,6]}, o)));
  [[0.2,1.2288,C.mid],[1.0,1.25,C.h],[2.2,3.84,C.mid],[3.0,5,C.h]].forEach(([x, v, col]) => { bar(a, x+0.05, x+0.75, 0, v, col, 0.85); a.note(x+0.4, v+0.35, String(v), {tex:true, anchor:'middle', color:C.ink, fs:13}); });
  a.note(0.25, 5.4, '\\text{chip rate}', {tex:true, color:C.mid, anchor:'start', fs:13}); a.note(0.25, 4.65, '\\text{carrier}', {tex:true, color:C.h, anchor:'start', fs:13});
  return a.svg();
}
/* 5.2 · the OVSF tree down to spreading factor 8; taken: a node in use, blocked: its ancestors and descendants */
function figOvsf(o){
  o = o || {};
  const it = [], X = [14, 152, 290, 428], BW = 96, BH = 32, top = 40, H = 300;
  const yOf = (L, k) => top + (k + 0.5)*H/Math.pow(2, L);
  const key = (L, k) => L + '-' + k, taken = new Set(o.taken || []), blocked = new Set(o.blocked || []);
  for(let L=0;L<4;L++){
    it.push({t:'text', x:X[L]+BW/2, y:18, label:'\\text{SF}='+Math.pow(2, L), tex:true, fs:13, color:C.muted});
    for(let k=0;k<Math.pow(2, L);k++){
      const y = yOf(L, k), col = taken.has(key(L, k)) ? C.out : blocked.has(key(L, k)) ? C.err : C.muted;
      if(L < 3) [2*k, 2*k+1].forEach(j => it.push({t:'line', d:`M${X[L]+BW},${y} L${X[L+1]},${yOf(L+1, j)}`, color:C.muted}));
      it.push({t:'box', x:X[L], y:y-BH/2, w:BW, h:BH, label:'c_{'+Math.pow(2, L)+','+k+'}', tex:true, fs:12, color:col});
    }
  }
  return P.blocks({w:560, h:346, items:it});
}
/* 5.2 · the symbol rate of a WCDMA code against its spreading factor, on a log axis in ksymbol/s */
function figSf(o){
  const sf = [256,128,64,32,16,8,4], a = P.Axes(SZ(Object.assign({xr:[0,7], yr:[0.8,3.45], xlabel:'\\text{SF}', ylabel:'R_s\\;(\\text{ksymbol/s})', xticksOverride:sf.map((s, i) => i+0.5), xtickfmt:x => String(sf[Math.floor(x)]), xstep:1, yticksOverride:[1,2,3], ytickfmt:v => String(Math.pow(10, v))}, o)));
  sf.forEach((s, i) => { const r = 3840/s, y = LOG(r); bar(a, 0.12+i, 0.88+i, 0.8, y, s === 32 ? C.out : C.in, 0.85); a.note(0.5+i, y+0.16, String(r), {tex:true, anchor:'middle', color:C.ink, fs:12}); });
  return a.svg();
}
/* 5.2 · one user's share of the time-frequency plane: kind is fdma, tdma or cdma */
function figMA(kind, o){
  const cols = [C.in, C.mid, C.out, C.h];
  const a = P.Axes(SZ(Object.assign({h:150, xr:[0,8], yr:[0,8], xlabel:'t', ylabel:'f', xstep:2, ystep:4, xticksOverride:[], xtickfmt:() => '', yticksOverride:[], ytickfmt:() => '', pad:{l:40,r:18,t:14,b:40}}, o)));
  for(let k=0;k<4;k++){
    if(kind === 'fdma') a.rect(0.05, 2*k+0.2, 7.95, 2*k+1.8, {fill:cols[k], stroke:'none'});
    else if(kind === 'tdma') a.rect(2*k+0.2, 0.05, 2*k+1.8, 7.95, {fill:cols[k], stroke:'none'});
    else bar(a, 0.05, 7.95, 0.05, 7.95, cols[k], 0.28);
  }
  return a.svg();
}
/* 5.2 · the sketch of an FDMA band plan: guard bands at the two edges, equal channels between them */
function figFdmaBand(){
  const a = P.Axes(SZ({h:300, xr:[0,8], yr:[0,2.6], xlabel:'f', ylabel:'', xstep:1, xticksOverride:[], xtickfmt:() => '', yticksOverride:[], ytickfmt:() => ''}));
  bar(a, 0.02, 0.4, 0.3, 1.5, C.muted, 0.35); bar(a, 7.6, 7.98, 0.3, 1.5, C.muted, 0.35);
  for(let k=0;k<6;k++) bar(a, 0.4+1.2*k+0.05, 0.4+1.2*(k+1)-0.05, 0.3, 1.5, [C.in, C.mid][k%2], 0.8);
  a.note(0.21, 1.95, 'B_g', {tex:true, color:C.muted, anchor:'middle', fs:14}); a.note(7.79, 1.95, 'B_g', {tex:true, color:C.muted, anchor:'middle', fs:14});
  a.note(1.0, 1.95, 'B_c', {tex:true, color:C.ink, anchor:'middle', fs:14});
  return a.svg();
}
/* 5.2 · a GSM frame: eight slots, one of them highlighted */
function figGsmFrame(o){
  const a = P.Axes(SZ(Object.assign({h:230, xr:[0,4.615], yr:[0,2], xlabel:'t\\;(\\text{ms})', ylabel:'', xstep:1, yticksOverride:[], ytickfmt:() => ''}, o)));
  const sl = 15/26;
  for(let k=0;k<8;k++) bar(a, k*sl+0.02, (k+1)*sl-0.02, 0.5, 1.5, k === 2 ? C.out : C.in, k === 2 ? 0.95 : 0.45);
  a.note(2.5*sl, 1.75, '\\text{your slot}', {tex:true, color:C.out, anchor:'middle', fs:13});
  return a.svg();
}
/* 5.2 · four GSM carriers by eight slots, one call highlighted */
function figGsmGrid(){
  const a = P.Axes(SZ({xr:[0,8], yr:[0,4], xlabel:'\\text{slot}', ylabel:'\\text{carrier}', xstep:1, ystep:1, xticksOverride:[0.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5], xtickfmt:v => String(Math.floor(v)+1), yticksOverride:[0.5,1.5,2.5,3.5], ytickfmt:v => String(Math.floor(v)+1)}));
  for(let c=0;c<4;c++) for(let s=0;s<8;s++) bar(a, s+0.06, s+0.94, c+0.08, c+0.92, (c === 1 && s === 3) ? C.out : C.in, (c === 1 && s === 3) ? 0.95 : 0.4);
  return a.svg();
}
/* 5.2 · a schematic OFDMA grid: six groups of subcarriers by eight symbols, four users */
function figOfdma(){
  const a = P.Axes(SZ({xr:[0,8], yr:[0,6], xlabel:'\\text{OFDM symbol}', ylabel:'\\text{subcarrier group}', xstep:1, ystep:1, xticksOverride:[0.5,1.5,2.5,3.5,4.5,5.5,6.5,7.5], xtickfmt:v => String(Math.floor(v)+1), yticksOverride:[0.5,1.5,2.5,3.5,4.5,5.5], ytickfmt:v => String(Math.floor(v)+1)}));
  const own = [[0,0,0,0,1,1,1,1],[0,0,0,0,1,1,2,2],[2,2,1,1,1,1,2,2],[3,3,3,3,2,2,2,2],[3,3,3,3,0,0,0,0],[1,1,3,3,3,3,0,0]], cols = [C.in, C.mid, C.out, C.h];
  own.forEach((r, g) => r.forEach((u, s) => a.rect(s+0.05, g+0.07, s+0.95, g+0.93, {fill:cols[u], stroke:'none'})));
  return a.svg();
}
/* 5.2 · throughput of ALOHA against the offered load; o.both draws the slotted curve as well */
function figAloha(o){
  o = o || {};
  const a = P.Axes(SZ({xr:[0,3], yr:[0,0.46], xlabel:'L', ylabel:'T', xstep:1, ystep:0.1, yticksOverride:[0.1,0.2,0.3,0.4]}));
  a.curve(L => L*EXP(-2*L), {color:C.mid, width:2.8, n:300});
  a.point(0.5, 0.5*EXP(-1), {color:C.mid, r:5.4}); a.note(0.62, 0.20, '0.184', {tex:true, color:C.mid, anchor:'start', fs:13});
  if(o.both){ a.curve(L => L*EXP(-L), {color:C.out, width:2.8, n:300}); a.point(1, EXP(-1), {color:C.out, r:5.4}); a.note(1.12, 0.385, '0.368', {tex:true, color:C.out, anchor:'start', fs:13});
    a.note(1.9, 0.355, '\\text{slotted}', {tex:true, color:C.out, anchor:'start', fs:13}); a.note(1.7, 0.13, '\\text{pure}', {tex:true, color:C.mid, anchor:'start', fs:13}); }
  return a.svg();
}
/* 5.2 · a schematic of listen before talk: station A sends, station B waits for the channel, then backs off */
function figCsma(){
  const a = P.Axes(SZ({h:300, xr:[0,20], yr:[0,5], xlabel:'t', ylabel:'', xstep:5, xticksOverride:[], xtickfmt:() => '', yticksOverride:[], ytickfmt:() => ''}));
  const blk = (x0, x1, y, col, t, op) => { bar(a, x0+0.05, x1-0.05, y, y+0.9, col, op == null ? 0.85 : op); if(t) a.note((x0+x1)/2, y+1.15, t, {tex:true, color:C.ink, anchor:'middle', fs:11}); };
  blk(0, 1, 3.3, C.mid, '\\text{D}'); blk(1, 3, 3.3, C.h, '\\text{back-off}'); blk(3, 9, 3.3, C.in, '\\text{A: frame}'); blk(9.4, 10.4, 3.3, C.out, '\\text{ack}');
  blk(10.4, 11.4, 0.7, C.mid, '\\text{D}'); blk(11.4, 14, 0.7, C.h, '\\text{back-off}'); blk(14, 19.4, 0.7, C.in, '\\text{B: frame}');
  a.poly([[4,0.3],[4,2.7]], {color:C.err, width:2.4, dash:'4 3'}); a.note(4.15, 2.2, '\\text{B has data}', {tex:true, color:C.err, anchor:'start', fs:11});
  a.poly([[4,2.45],[10.4,2.45]], {color:C.muted, width:1.6, dash:'3 3'}); a.note(7.2, 1.95, '\\text{B waits}', {tex:true, color:C.muted, anchor:'middle', fs:11});
  return a.svg();
}
/* 5.2 · four schemes against four properties, filled when the property holds */
function figCmp(){
  const rows = ['FDMA','TDMA','CDMA','ALOHA'], cols = ['\\text{hard}\\;\\text{limit}','\\text{time}\\;\\text{aligned}','\\text{power}\\;\\text{control}','\\text{continuous}'];
  const M_ = [[1,0,0,1],[1,1,0,0],[0,0,1,1],[0,0,0,0]];
  const a = P.Axes(SZ({h:330, pad:{l:84,r:20,t:60,b:20}, xr:[0,4], yr:[0,4], xlabel:'', ylabel:'', xstep:1, ystep:1, grid:false, zeroAxes:false, xticksOverride:[], xtickfmt:() => '', yticksOverride:[], ytickfmt:() => ''}));
  rows.forEach((r, i) => a.note(-0.12, 3.5-i, '\\text{'+r+'}', {tex:true, color:C.ink, anchor:'end', fs:14}));
  cols.forEach((c, j) => a.note(j+0.5, 4.38, c, {tex:true, color:C.muted, anchor:'middle', fs:11}));
  M_.forEach((row, i) => row.forEach((v, j) => a.point(j+0.5, 3.5-i, {r:v ? 9 : 4, color:v ? C.out : C.muted, ringw:0})));
  return a.svg();
}
/* 5.3 · the chapter in a row of boxes */
function figChain5(){
  const it = [], bx = [['Spread','code x data',C.mid],['Despread','same code',C.out],['Share','by code',C.in],['Share','by time, band',C.h]];
  bx.forEach((b, i) => { const x = 20 + i*135;
    it.push({t:'box', x, y:130, w:112, h:60, label:b[0]+'\n'+b[1], fs:14, color:b[2]});
    if(i < 3) it.push({t:'arrow', x1:x+112, y1:160, x2:x+135, y2:160, color:C.muted}); });
  it.push({t:'text', x:280, y:100, label:'one user, then many users', fs:15, color:C.muted});
  return P.blocks({w:560, h:300, items:it});
}

/* 5.1 · the densities of the normalised decision variable for b = +1 and b = -1; the red tails are the errors */
function figDecision(m){
  const a = P.Axes(SZ({xr:[-4.5,4.5], yr:[0,0.5], xlabel:'z', ylabel:'\\text{density}', xstep:2, yticksOverride:[0.2,0.4]}));
  const phi = x => EXP(-x*x/2)/SQ(2*PI);
  a.area(z => phi(z-m), -4.5, 0, {color:C.dec.err}); a.area(z => phi(z+m), 0, 4.5, {color:C.dec.err});
  a.curve(z => phi(z-m), {color:C.in, width:2.6, n:300}); a.curve(z => phi(z+m), {color:C.mid, width:2.6, n:300});
  a.vline(0, {color:C.muted, dash:'3 3', opacity:0.8});
  a.note(m+0.15, 0.42, 'b=+1', {tex:true, color:C.in, anchor:'start', fs:13}); a.note(-m-0.15, 0.42, 'b=-1', {tex:true, color:C.mid, anchor:'end', fs:13});
  return a.svg();
}

const SC = [

/* ---------------------------------------------------------------- 5.0 ---- */
{ id:'m5-open', module:'M5', nav:'Chapter 5 opening', title:'Spread Spectrum and Multiple Access',
  objective:'See how a code that widens a signal fights narrowband interference and lets many users share one band.',
  keywords:'chapter 5 overview spread spectrum direct sequence frequency hopping processing gain cdma fdma tdma aloha multiple access walsh codes',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 5 · Spread spectrum and multiple access'},
  {t:'title', level:1, text:'Spread Spectrum and Multiple Access'},
  {t:'lede', text:'This chapter widens a signal on purpose, with a code, and asks how many users can share the band.'},
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
      {t:'note', kind:'warn', head:'Jamming', html:'<span style="color:var(--graphite)">Spreading by a factor $N$ lifts the ratio to a narrowband jammer by $N$. For $N=64$ this is $18$&nbsp;dB.</span>'},
      {t:'note', kind:'warn', head:'Users', html:'<span style="color:var(--graphite)">With $32$&nbsp;chips per bit and $E_b/N_0=10$&nbsp;dB, five users with random codes share the band at an error rate near $10^{-2}$.</span>'}
    ]}
  ], right:[
    {t:'grid', cols:1, gap:'10px', items:[
      [{t:'fig', svg:() => figSpec({h:210})}],
      [{t:'fig', svg:figOpenBer}]
    ]}
  ]}
]},

/* ---------------------------------------------------------------- 5.1 ---- */
SL({ id:'m5-what', title:'Spreading widens the signal',
  obj:'Define spread spectrum and show that spreading keeps the power and lowers the power density by the spreading factor.',
  kw:'spread spectrum definition three properties spreading code bandwidth power density falls by n area equal spectrum 9.03 db',
  fig:() => figSpec(), cap:'The spectrum of a data signal (cyan) and of the same signal spread by $N=8$ (violet). The areas are equal. The axis is in units of the data rate $R_b$.',
  cards:[
    def('Spread spectrum', 'A signal is <b>spread</b> when three things hold. It fills a band far wider than the data needs. A <b>spreading code</b> that does not depend on the data does the widening. The receiver removes the code by correlating with a synchronised copy.'),
    [1, eq('Step 1 · Power is the area', 'P=\\int S(f)\\,df\\approx S_0\\,B',
      'A flat spectrum of density $S_0$ over a band $B$ holds the power $P$. A code of values $\\pm1$ leaves the power unchanged, because $(\\pm1)^2=1$.')],
    [1, eq('Step 2 · Same area, wider base', 'S_0B=S_s\\,B_s\\;\\Rightarrow\\;S_s=\\frac{S_0\\,B}{B_s}=\\frac{S_0}{N},\\qquad N=\\frac{B_s}{B}',
      'The spread signal has the same power over a band $N$ times wider, so its density is $N$ times lower. For $N=8$ the density falls by $10\\log_{10}8=9.03$&nbsp;dB.')],
    [2, gv('A signal is spread by $N=100$.', 'Its power density falls by', 'm5-what', ['$20$&nbsp;dB','$10$&nbsp;dB','$100$&nbsp;dB'], 0, '$10\\log_{10}100=20$&nbsp;dB.')]
  ]}),

SL({ id:'m5-mult', title:'DSSS: multiply by a fast code', hd:'DSSS: Multiply by a Fast Code',
  obj:'Write the direct-sequence signal as the data times a chip sequence and find the chip time and chip rate.',
  kw:'direct sequence dsss chips chip time chip rate spreading code barker 11 chips 802.11 90.9 ns bit time product data code',
  fig:figBits, cap:'The data $b(t)$ (top), the $11$-chip Barker code $c(t)$ (middle) and their product (bottom), over three bits $+,-,+$.',
  cards:[
    def('Chips', 'In <b>direct-sequence</b> spreading each data bit is multiplied by a fast sequence of $N$ values $\\pm1$ called <b>chips</b>. The chip time $T_c$ is $N$ times shorter than the bit time $T_b$.'),
    [1, eq('Step 1 · The spread signal', 'x(t)=b(t)\\,c(t),\\qquad b(t)=\\pm1,\\quad c(t)=\\pm1',
      'Here $b(t)$ is the data waveform and $c(t)$ the code waveform, constant over each chip. Each chip of the product carries the sign of the bit times the sign of the chip.')],
    [1, eq('Step 2 · Timing', 'T_b=N\\,T_c,\\qquad R_c=\\frac1{T_c}=N\\,R_b',
      'The $1$&nbsp;Mbit/s mode of IEEE 802.11 uses the $11$-chip Barker code. Then $R_c=11$&nbsp;Mchip/s and $T_c=90.9$&nbsp;ns.')],
    [2, gv('A bit lasts $1\\ \\mu$s and the code has $N=11$&nbsp;chips.', 'The chip time is', 'm5-mult', ['$90.9$&nbsp;ns','$11$&nbsp;ns','$1\\ \\mu$s'], 0, '$T_c=T_b/N=1\\ \\mu\\text{s}/11=90.9$&nbsp;ns.')]
  ]}),

SL({ id:'m5-despread', title:'Despreading: multiply again',
  obj:'Show that multiplying by the same code returns the bit and that a code two chips late returns almost nothing.',
  kw:'despreading correlation multiply by the same code c squared equals 1 sum over eleven chips plus minus 11 code two chips late autocorrelation minus 1 barker',
  fig:figDespread, cap:'The running sum of the products over each of the three bits. With the right code (green) it climbs to $\\pm11$. With the code two chips late (red) it stays within $\\pm2$.',
  cards:[
    def('Despreading', '<b>Despreading</b> multiplies the received chips by the same code, aligned in time, and adds them over one bit. The sum is the decision variable.'),
    [1, eq('Step 1 · The code cancels', 'r[n]\\,c[n]=b\\,c[n]^2=b',
      'The received chip is $r[n]=b\\,c[n]$ (no noise). Every chip is $\\pm1$, so $c[n]^2=1$. Each product returns the bit $b$.')],
    [1, eq('Step 2 · Sum over one bit', 'y=\\sum_{n=1}^{N}r[n]\\,c[n]=N\\,b=\\pm11',
      'The $N=11$ products all equal $b$, so they add up. The receiver decides by the sign of $y$.')],
    [2, eq('Step 3 · A code two chips late', 'y=b\\sum_{n=1}^{N}c[n]\\,c[n-2]=b\\,R_c(2)=-b',
      'The chips no longer cancel. The sum is the autocorrelation $R_c(2)=-1$ of the Barker code. So $|y|=1$, against $11$ with the right code.')]
  ]}),

SL({ id:'m5-mseq', title:'Pseudo-noise codes from a shift register',
  obj:'Show that a 5-stage register gives a 31-chip code with autocorrelation 31 at zero shift and -1 at every other shift.',
  kw:'m-sequence maximal length shift register feedback x5 x3 1 length 31 sixteen ones balance shift and add autocorrelation minus 1 pseudo-noise pn code',
  fig:figMseq, cap:'The autocorrelation of the $31$-chip m-sequence over two periods: $31$ at zero shift and $-1$ at every other shift.',
  cards:[
    def('m-sequence', 'A register of $n$ stages with feedback repeats every $N=2^n-1$&nbsp;chips. A <b>maximal-length sequence</b>, or m-sequence, visits every non-zero state once. Here $n=5$, with feedback from stages $5$ and $3$, the polynomial $x^5+x^3+1$. It is primitive, and the register starts in a non-zero state.'),
    [1, eq('Step 1 · Length and balance', 'N=2^5-1=31,\\qquad\\#\\{c=-1\\}=2^{4}=16,\\quad\\#\\{c=+1\\}=15',
      'The register has $2^5$ states. The all-zero state never changes, so $31$ states remain and the sequence visits all of them. The output bit is $1$ in $16$ of them. Mapping $0\\to+1$ and $1\\to-1$ gives $\\sum c=-1$.')],
    [1, eq('Step 2 · Shift and add', 'c[n]\\,c[n+s]=c[n+s^{\\prime}]\\qquad(s\\ne0)',
      'Two shifted copies added modulo $2$ obey the same feedback rule. They form a shifted copy of the sequence, since there is one cycle of non-zero states. In the $\\pm1$ notation, addition modulo $2$ is multiplication.')],
    [2, eq('Step 3 · Autocorrelation', '\\sum_{n=1}^{N}c[n]\\,c[n+s]=\\sum_{n=1}^{N}c[n+s^{\\prime}]=-1\\qquad(s\\ne0\\bmod N)',
      'A full period of any shifted copy adds to $-1$. At $s=0$ the sum is $N=31$. Divided by $N$: the autocorrelation is $1$ at zero shift and $-1/31$ elsewhere.')]
  ]}),

SL({ id:'m5-gain', title:'Processing gain',
  obj:'Define the processing gain and show that despreading lifts the ratio of signal to narrowband interference by the gain.',
  kw:'processing gain spread bandwidth data rate chip rate ratio narrowband interference jammer power spread despreading sir in db 10 log g white noise unchanged',
  figs:[[figRx, 'At the receiver: the spread data (violet) is wide and low, the jammer (red) a narrow spike. A sketch.'],
        [figAfter, 'After despreading: the data (cyan) is narrow and tall, the jammer wide and low. Dashed: the data filter.']],
  cards:[
    eq('Definition', 'G=\\frac{B_s}{B}\\approx\\frac{R_c}{R_b}=\\frac{T_b}{T_c}=N',
      'The processing gain is the ratio of the spread bandwidth to the data bandwidth. The chip rate $R_c$ stands for the spread bandwidth.'),
    [1, eq('Step 1 · What a jammer becomes', 'J_{\\text{out}}\\approx J\\,\\frac{B}{B_s}=\\frac{J}{G},\\qquad S_{\\text{out}}=S',
      'Despreading multiplies the jammer by the code, so its power $J$ spreads over the band $B_s$. The data filter of width $B$ keeps the share $B/B_s$ of it. The data signal is whole again.')],
    [1, eq('Result', '\\text{SIR}_{\\text{out}}=\\frac{S}{J/G}=G\\cdot\\text{SIR}_{\\text{in}}\\;\\Longleftrightarrow\\;\\text{SIR}_{\\text{out}}\\,[\\text{dB}]=\\text{SIR}_{\\text{in}}\\,[\\text{dB}]+10\\log_{10}G',
      'The gain in dB is added to the signal-to-interference ratio. This holds for narrowband interference, ideal despreading and correct code timing.')],
    [2, err('Common error: add $10\\log_{10}G$ to $E_b/N_0$ for white noise. Despreading leaves white noise unchanged. The gain acts against narrowband interference and against other users.')]
  ]}),

SL({ id:'m5-jam', title:'A narrowband jammer after despreading',
  obj:'Derive the variance of a tone jammer at the despreader output and the resulting error rate.',
  kw:'jammer tone narrowband interference despreader output variance n j random code chips gaussian approximation error rate q sqrt n over j plus sigma squared',
  fig:() => figDecision(SQ(16/(lin(12)+0.25))), cap:'The densities of the normalised decision variable for $b=\\pm1$, with $N=16$ and a jammer $12$&nbsp;dB above the signal. The red tail under each density has the area $P_b=0.159$, the Gaussian estimate.',
  cards:[
    def('Set-up', 'A tone $j[n]$ of mean power $J$ per chip hits a link with signal amplitude $1$ per chip. White noise $w[n]$ adds the variance $\\sigma^2$ per chip. The code is random $\\pm1$, new for every bit.'),
    [1, eq('Step 1 · Despread', 'y=\\sum_{n=1}^{N}r[n]\\,c[n]=N\\,b+\\underbrace{\\sum_n j[n]\\,c[n]}_{\\text{jammer}}+\\underbrace{\\sum_n w[n]\\,c[n]}_{\\text{noise}}',
      'The received chip is $r[n]=b\\,c[n]+j[n]+w[n]$. The signal terms add to $N\\,b$.')],
    [1, eq('Step 2 · Variances', '\\operatorname{Var}\\Big[\\sum_n j[n]\\,c[n]\\Big]=\\sum_n j[n]^2\\approx N\\,J,\\qquad\\operatorname{Var}\\Big[\\sum_n w[n]\\,c[n]\\Big]=N\\sigma^2',
      'The chips $c[n]$ are independent, with mean $0$ and square $1$. So the products $j[n]c[n]$ are independent with variance $j[n]^2$. The tone has mean square $J$ per chip.')],
    [2, eq('Step 3 · Error rate', 'P_b=Q\\Big(\\frac{N}{\\sqrt{N(J+\\sigma^2)}}\\Big)=Q\\Big(\\sqrt{\\frac{N}{J+\\sigma^2}}\\Big)',
      'The sum is nearly Gaussian, as in Chapter 3. The signal is $\\pm N$ and the standard deviation is $\\sqrt{N(J+\\sigma^2)}$. $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^\\infty e^{-t^2/2}\\,dt$.')]
  ]}),

SL({ id:'m5-jam-b', title:'Error rate against the code length',
  obj:'Read the error rate against the code length for three jammer levels and find the code length that meets a target.',
  kw:'error rate against code length jammer 0 12 20 db n 154 chips 21.9 db gain 10 to the minus 3 target spreading factor needed',
  fig:figJamBer, cap:'The error rate against the code length $N$ for a jammer $0$, $12$ and $20$&nbsp;dB above the signal. The noise variance is $0.25$ per chip. The dashed line is $10^{-3}$.',
  cards:[
    def('Signal-to-interference ratio', 'After despreading, the signal power is $N^2$ and the interference power is $N(J+\\sigma^2)$. Their ratio $N/(J+\\sigma^2)$ is $N$ times the ratio at one chip.'),
    [1, eq('Code length for a target', 'P_b\\le10^{-3}\\;\\Rightarrow\\;\\sqrt{\\frac{N}{J+\\sigma^2}}\\ge3.09\\;\\Rightarrow\\;N\\ge3.09^2\\,(J+\\sigma^2)',
      'For a jammer $12$&nbsp;dB above the signal, $J=15.85$ and $\\sigma^2=0.25$. Then $N\\ge9.55\\times16.10=153.7$. So $N=154$&nbsp;chips or more, a gain of $21.9$&nbsp;dB.')],
    [1, warn('Reading the figure', 'About $6$&nbsp;dB more jammer power needs about four times the code length. Each curve moves two steps to the right on the horizontal axis.')],
    [2, gv('A jammer is $20$&nbsp;dB above the signal and $N=256$.', 'The error rate is about', 'm5-jam-b', ['$5.5\\times10^{-2}$','$10^{-5}$','$0.5$'], 0, '$Q(\\sqrt{256/100.25})=Q(1.598)=0.055$.')]
  ]}),

SL({ id:'m5-ex-gain', ey:'Chapter 5 · Worked example', title:'Worked example: the processing gain of four systems', hd:'Worked Example: The Processing Gain of Four Systems',
  obj:'Compute the processing gain of GPS, IS-95, WCDMA and an 11-chip 802.11 link, as a ratio and in decibels.',
  kw:'worked example processing gain gps 20460 43.11 db is-95 128 21.07 wcdma 314.75 24.98 802.11 11 10.41 chip rate data rate',
  fig:figSysGain, cap:'The processing gain of the four systems in dB.',
  cards:[
    def('Given', 'Chip rate and data rate: GPS $1.023$&nbsp;Mchip/s and $50$&nbsp;bit/s. IS-95 $1.2288$&nbsp;Mchip/s and $9.6$&nbsp;kbit/s. WCDMA $3.84$&nbsp;Mchip/s and $12.2$&nbsp;kbit/s. IEEE 802.11 with $11$&nbsp;chips: $11$&nbsp;Mchip/s and $1$&nbsp;Mbit/s.<div class="nsep"></div>Find $G$ of each, as a ratio and in dB.'),
    [1, eq('Step 1 · Ratio and decibels', '\\begin{aligned}G_{\\text{GPS}}&=\\frac{1.023\\times10^{6}}{50}=20460\\;\\Rightarrow\\;43.11\\ \\text{dB}\\\\G_{\\text{IS-95}}&=\\frac{1.2288\\times10^{6}}{9600}=128\\;\\Rightarrow\\;21.07\\ \\text{dB}\\\\G_{\\text{WCDMA}}&=\\frac{3.84\\times10^{6}}{12.2\\times10^{3}}=314.75\\;\\Rightarrow\\;24.98\\ \\text{dB}\\\\G_{802.11}&=\\frac{11\\times10^{6}}{1\\times10^{6}}=11\\;\\Rightarrow\\;10.41\\ \\text{dB}\\end{aligned}',
      'Divide the chip rate by the data rate, then take $10\\log_{10}G$. GPS has the largest gain, $43.1$&nbsp;dB. The $11$-chip 802.11 link has the smallest, $10.4$&nbsp;dB.')],
    [2, err('Common error: use $20\\log_{10}G$. The gain is a ratio of powers, so use $10\\log_{10}G$.')]
  ]}),

SL({ id:'m5-ex-gps', ey:'Chapter 5 · Worked example', title:'Worked example: GPS below the noise (1/2)', hd:'Worked Example: GPS Below the Noise (1/2)',
  obj:'Find the received power in dBm and the noise power in the chip bandwidth of a GPS receiver.',
  kw:'worked example gps below the noise received power -158.5 dbw -128.5 dbm thermal noise -174 dbm per hz chip bandwidth 1.023 mhz -113.9 dbm snr -14.6 db',
  fig:figGps, cap:'The signal (green) and the noise in two bandwidths (grey), in dBm.',
  cards:[
    def('Given', 'A GPS receiver gets the C/A signal at $-158.5$&nbsp;dBW. The chip rate is $1.023$&nbsp;Mchip/s and the data rate is $50$&nbsp;bit/s. Take thermal noise only, at $-174$&nbsp;dBm/Hz.<div class="nsep"></div>(a) Find the noise power and the SNR in the chip bandwidth.<br>(b) Find the SNR after despreading.'),
    [1, eq('Step 1 · Signal in dBm', 'P_r=-158.5\\ \\text{dBW}+30=-128.5\\ \\text{dBm}',
      'A power in dBW is $30$&nbsp;dB below the same power in dBm, so add $30$.')],
    [1, eq('Step 2 · Noise and SNR in the chip band', 'N=-174+10\\log_{10}(1.023\\times10^{6})=-113.90\\ \\text{dBm},\\qquad\\text{SNR}=-128.5-(-113.90)=-14.60\\ \\text{dB}',
      'The noise power in a band $B$ is $-174+10\\log_{10}B$ in dBm.')],
    [2, ok('Reading', 'The signal is $14.6$&nbsp;dB below the noise. A receiver without the code sees only noise.')]
  ]}),

SL({ id:'m5-ex-gps-b', ey:'Chapter 5 · Worked example', title:'Worked example: GPS below the noise (2/2)', hd:'Worked Example: GPS Below the Noise (2/2)',
  obj:'Add the processing gain to the SNR of the chip band and check the result against the noise in the data band.',
  kw:'worked example gps processing gain 20460 43.11 db snr after despreading 28.5 db noise in 50 hz -157.01 dbm check double counting',
  fig:figGps, cap:'The signal (green) is $28.5$&nbsp;dB above the noise in the $50$&nbsp;Hz data band (right grey bar).',
  cards:[
    eq('Step 3 · Processing gain', 'G=\\frac{1.023\\times10^{6}}{50}=20460,\\qquad10\\log_{10}G=43.11\\ \\text{dB}',
      'The chip rate divided by the data rate.'),
    [1, eq('Step 4 · SNR after despreading', '\\text{SNR}_{\\text{out}}=-14.60+43.11=28.51\\ \\text{dB}',
      'Add the gain to the SNR of the chip band. The result is the SNR in the data band.')],
    [1, eq('Check · Noise in the data band', 'N_{50}=-174+10\\log_{10}50=-157.01\\ \\text{dBm},\\qquad-128.5-(-157.01)=28.51\\ \\text{dB}',
      'Computing the noise directly in the $50$&nbsp;Hz data band gives the same SNR.')],
    [2, err('Common error: add $G$ to an SNR that is already measured in the data band. The $-14.6$&nbsp;dB is measured in the chip band. The gain converts it to the data band.')]
  ]}),

SL({ id:'m5-chips', title:'Chips and multipath',
  obj:'Find the smallest path difference that a given chip rate resolves and relate it to the three echoes of a channel.',
  kw:'chip time path resolution c times chip time 78.1 m 3.84 mchip/s 244 m 1.2288 293 m 1.023 echoes closer than one chip merge multipath delay spread',
  fig:figPaths, cap:'Three paths at delays of $0$, $2$ and $5$&nbsp;chips with relative powers $1$, $0.6$ and $0.35$. Each path is drawn with the triangle of the code autocorrelation, one chip on each side.',
  cards:[
    def('Resolving paths', 'Two echoes can be told apart when they arrive at least one chip time apart. A path difference $\\Delta d$ gives the delay $\\Delta d/c$.'),
    [1, eq('Path resolution', '\\Delta d_{\\min}=c\\,T_c=\\frac{c}{R_c}',
      'For $R_c=3.84$&nbsp;Mchip/s this is $78.1$&nbsp;m. For $1.2288$&nbsp;Mchip/s it is $244$&nbsp;m. For $1.023$&nbsp;Mchip/s it is $293$&nbsp;m.')],
    [1, warn('Merged paths', 'Echoes closer than one chip fall under the same autocorrelation peak. The receiver sees one path with a fading amplitude, as in Chapter 2.')],
    [2, gv('A system has $R_c=3.84$&nbsp;Mchip/s.', 'Two paths whose lengths differ by $50$&nbsp;m are', 'm5-chips', ['not resolved','resolved','resolved only with a RAKE'], 0, '$50$&nbsp;m is below $78.1$&nbsp;m. The delay $0.17\\ \\mu$s is below $T_c=0.26\\ \\mu$s.')]
  ]}),

SL({ id:'m5-isi', title:'Echoes after despreading',
  obj:'Show that despreading attenuates an echo by the autocorrelation of the code at its delay.',
  kw:'echo despreading attenuated autocorrelation rho c tau m-sequence minus 1 over n 31 29.8 db half chip timing error 0.484 6.3 db short code long code period',
  fig:figRho, cap:'The autocorrelation of an m-sequence with $N=31$. A half-chip timing error leaves $0.484$. Any delay from one chip to $30$ chips leaves $-1/31$. The pattern repeats every $31$ chips.',
  cards:[
    def('Autocorrelation', 'The <b>autocorrelation</b> $\\rho_c(\\tau)$ measures how well the code matches a copy of itself delayed by $\\tau$. The despreader scales an echo of delay $\\tau$ by $\\rho_c(\\tau)$.'),
    [1, eq('Step 1 · An echo at the output', 'y=\\sum_{n=1}^{N}\\big[\\alpha_0\\,b\\,c[n]+\\alpha_1\\,b^{\\prime}\\,c[n-d]\\big]c[n]=N\\big[\\alpha_0\\,b+\\alpha_1\\,b^{\\prime}\\,\\rho_c(d)\\big]',
      'The receiver is locked to the first path, with gain $\\alpha_0$. The echo has gain $\\alpha_1$ and delay $d$&nbsp;chips. It carries the bit $b^{\\prime}$, taken as constant over the window.')],
    [1, eq('Step 2 · The autocorrelation', '\\rho_c(\\tau)=\\begin{cases}1-\\dfrac{|\\tau|}{T_c}\\Big(1+\\dfrac1N\\Big)&|\\tau|\\le T_c\\\\[4pt]-\\dfrac1N&T_c<|\\tau|\\le(N-1)T_c\\end{cases}',
      'The pattern repeats every $NT_c$. An echo between one chip and $(N-1)$ chips late is scaled by $1/31$, which is $-29.8$&nbsp;dB in power. A half-chip timing error leaves $\\rho_c=0.484$, which is $-6.3$&nbsp;dB.')],
    [2, err('Common error: expect the attenuation for an echo that is late by exactly one bit time. A code that repeats every bit lines up with that echo. A long code does not repeat.')]
  ]}),

SL({ id:'m5-rake', title:'The RAKE receiver',
  obj:'Combine the despread outputs of several resolved paths and show that their signal-to-noise ratios add.',
  kw:'rake receiver fingers resolved paths maximal ratio combining snr add 1.95 gamma 2.9 db despreading finger delay',
  fig:figRake, cap:'The combined SNR against the number of fingers, relative to the SNR $\\gamma_1$ of the strongest path. The path powers are $1$, $0.6$ and $0.35$.',
  cards:[
    def('RAKE', 'A <b>RAKE receiver</b> has one despreading finger for each resolved path. A finger uses the code delayed by the delay of its path. The finger outputs are combined with maximal-ratio weights.'),
    [1, eq('Step 1 · Finger outputs', 'z_i=\\alpha_i\\,b+n_i,\\qquad i=1,\\dots,L',
      'Each finger sees its own path, with gain $\\alpha_i$, and noise $n_i$ of variance $\\sigma^2$. The other paths are scaled by $\\rho_c\\approx-1/N$ and neglected.')],
    [1, eq('Step 2 · Combine', 'z=\\sum_i\\alpha_i^{*}z_i=\\Big(\\sum_i|\\alpha_i|^2\\Big)b+\\sum_i\\alpha_i^{*}n_i,\\qquad\\text{SNR}=\\frac{\\sum_i|\\alpha_i|^2}{\\sigma^2}=\\sum_i\\gamma_i',
      'This is maximal-ratio combining from Chapter 3. The noise power is $\\sigma^2\\sum|\\alpha_i|^2$. So the SNRs of the fingers add. The cross terms between fingers and the correlated parts of the noise are neglected.')],
    [2, ok('Example', 'Three paths with powers $1$, $0.6$ and $0.35$ give $\\gamma=1.95\\,\\gamma_1$. This is $2.9$&nbsp;dB more than one finger on the strongest path.')]
  ]}),

/* ---------------------------------------------------------------- 5.1 frequency hopping ---- */
SL({ id:'m5-hop', title:'A hopping pattern',
  obj:'Describe frequency hopping as a path on the time-frequency grid and find its spread bandwidth.',
  kw:'frequency hopping fhss hopping pattern channel time frequency grid spread bandwidth n channels processing gain 8 channels 9.0 db 79 channels 19.0 db',
  fig:() => figHop(), cap:'One cycle of a hopping pattern on eight channels: the channel used in each hop. The pattern is $7,6,8,3,4,5,1,2$.',
  cards:[
    def('Hopping', 'In <b>frequency hopping</b> the carrier jumps over $N$&nbsp;channels. A code, not the data, chooses the channel. The signal sits in one narrow channel at a time and covers the whole band over time.'),
    [1, eq('Spread bandwidth', 'B_s\\approx N\\,B,\\qquad G=\\frac{B_s}{B}=N',
      'Here $B$ is the width of one channel. Eight channels give $G=8$, which is $9.0$&nbsp;dB. Bluetooth uses $79$&nbsp;channels, so $G=79$, which is $19.0$&nbsp;dB.')],
    [1, warn('Reading the grid', 'The pattern uses each of the eight channels once. A real code repeats after a long period. The receiver must know the code and its timing.')],
    [2, gv('A system hops over $N=64$&nbsp;channels.', 'Its bandwidth is that of one channel times', 'm5-hop', ['$64$','$6$','$8$'], 0, '$B_s=N\\,B$.')]
  ]}),

SL({ id:'m5-slowfast', title:'Slow and fast hopping',
  obj:'Distinguish slow hopping, with one or more symbols per hop, from fast hopping, with several hops per symbol.',
  kw:'slow hopping fast hopping hop time symbol time k symbols per hop k hops per symbol frequency diversity interleaving coding bluetooth 625 microseconds',
  figs:[[figSlow, 'Slow hopping: three symbols on each channel.'], [figFast, 'Fast hopping: three hops during each symbol. The dashed lines are symbol boundaries.']],
  cards:[
    def('Hop time', 'The <b>hop time</b> $T_h$ is how long the carrier stays on one channel. The chip of the hopping code sets it. <b>Slow hopping</b> sends one or more symbols per hop. <b>Fast hopping</b> sends several hops per symbol.'),
    [1, eq('Slow and fast', 'T_h=k\\,T_s\\;(\\text{slow},\\ k\\ge1),\\qquad T_h=\\frac{T_s}{k}\\;(\\text{fast},\\ k\\ge2)',
      'Slow: a hit or a fade spoils $k$&nbsp;symbols in a row, so coding with interleaving is used. Fast: every symbol is sent on $k$&nbsp;channels, which gives frequency diversity inside the symbol.')],
    [1, warn('Example', 'Bluetooth hops $1600$ times a second at $1$&nbsp;Msymbol/s. A hop lasts $625\\ \\mu$s, or $625$ symbols. A packet keeps one channel, so this is slow hopping.')],
    [2, gv('A system sends $1000$&nbsp;symbols per second and hops $3000$ times per second.', 'This is', 'm5-slowfast', ['fast hopping with $k=3$','slow hopping with $k=3$','fast hopping with $k=1/3$'], 0, '$T_h=T_s/3$.')]
  ]}),

SL({ id:'m5-hopjam', title:'Hopping dodges interference',
  obj:'Find the share of hops hit by a jammer and the chance that two uncoordinated networks meet.',
  kw:'frequency hopping interference jammer m of n channels hit probability m over n symbol error probability conditioning collision two networks 1 over n 1.3 percent 79 channels',
  fig:() => figHop({jam:true, b:true}), cap:'Network A (cyan) and network B (violet) on eight channels. The red band is a jammer on channel $4$. Red outlines mark a hit or a collision.',
  cards:[
    def('A hit', 'A narrowband jammer sits on $M$ of the $N$&nbsp;channels. If the signal visits every channel equally often, a hop lands on the jammer with probability $M/N$.'),
    [1, eq('Error rate', 'P_s=\\frac{N-M}{N}\\,P_s^{\\text{free}}+\\frac{M}{N}\\,P_s^{\\text{hit}}',
      'Condition on the channel of the hop. A free hop has the error rate of the link without a jammer. A hit hop has the error rate with the jammer. The formula assumes slow hopping: the interference stays on its channel during the symbol. For $M=1$ and $N=79$ the hit share is $1.3\\%$.')],
    [1, eq('Two networks', '\\Pr[\\text{same channel}]=\\sum_{i=1}^{N}\\frac1N\\cdot\\frac1N=\\frac1N',
      'Two uncoordinated networks hop with equal probability on every channel, and their hops are aligned in time. They meet in one hop out of $N$. For $N=79$ this is $1.3\\%$.')],
    [2, warn('The figure', 'The jammer hits network A in hop $5$ and network B in hop $8$. Networks A and B meet in hops $3$ and $7$. Error-control coding repairs isolated hit hops, up to its correction capability.')]
  ]}),

SL({ id:'m5-bt', title:'Bluetooth hops',
  obj:'Give the numbers of Bluetooth hopping and show how adaptive hopping avoids Wi-Fi.',
  kw:'bluetooth 79 channels 1 mhz 2402 2480 mhz 1600 hops per second 625 microseconds adaptive frequency hopping 20 channels wi-fi 22 channels blocked 35 left processing gain 19 db',
  fig:figBt, cap:'The $79$&nbsp;channels. Red: the $44$&nbsp;channels under Wi-Fi channels 1 and 11. Green: the $35$ that remain. The numbers count channels in each block.',
  cards:[
    def('Bluetooth hopping', 'Bluetooth sends on one of $79$&nbsp;channels, each $1$&nbsp;MHz wide, with centres from $2402$ to $2480$&nbsp;MHz. While connected it hops up to $1600$ times per second.'),
    [1, eq('Numbers', 'G=\\frac{79\\ \\text{MHz}}{1\\ \\text{MHz}}=79\\ (19.0\\ \\text{dB}),\\qquad T_h=\\frac{1}{1600\\ \\text{s}^{-1}}=625\\ \\mu\\text{s}',
      'Channel $k$ has the centre $2402+k$&nbsp;MHz, for $k=0,\\dots,78$.')],
    [1, warn('Adaptive hopping', 'A Wi-Fi network fills about $22$ Bluetooth channels. Adaptive hopping skips the busy channels. It needs at least $20$&nbsp;channels in use.')],
    [2, gv('Two Wi-Fi networks block $22$&nbsp;channels each.', 'The channels left are', 'm5-bt', ['$35$','$57$','$22$'], 0, '$79-44=35$.')]
  ]}),

SL({ id:'m5-ex-bt', ey:'Chapter 5 · Worked example', title:'Worked example: Bluetooth next to Wi-Fi', hd:'Worked Example: Bluetooth Next to Wi-Fi',
  obj:'Find the hop time, the share of channels one Wi-Fi network covers and the channels left with two networks.',
  kw:'worked example bluetooth wi-fi 79 channels 1600 hops 625 microseconds 22 over 79 27.8 percent 44 blocked 35 left adaptive hopping allowed',
  fig:figBt, cap:'The channels under Wi-Fi channels 1 and 11 (red) and the channels left (green).',
  cards:[
    def('Given', 'Bluetooth hops over $79$&nbsp;channels of $1$&nbsp;MHz at $1600$ hops/s. A Wi-Fi channel is $22$&nbsp;MHz wide. Two networks use Wi-Fi channels 1 and 11, each blocking $22$ Bluetooth channels.<div class="nsep"></div>(a) How long is a hop?<br>(b) What share of the channels does one network cover?<br>(c) Is adaptive hopping still allowed?'),
    [1, eq('Steps 1 and 2 · Hop time and share', 'T_h=\\frac{1}{1600}=625\\ \\mu\\text{s},\\qquad\\frac{22}{79}=0.278=27.8\\%',
      'The hop time is the inverse of the hop rate. One network covers $22$ of the $79$&nbsp;channels.')],
    [1, eq('Step 3 · Channels left', '79-2\\times22=35\\ge20',
      'The two networks use channels $1$ and $11$, which are $50$&nbsp;MHz apart and do not overlap. So the blocked channels do not overlap, and $35$ remain. This is above the minimum of $20$, so adaptive hopping is allowed.')],
    [2, err('Common error: subtract $22$ for each network without checking the overlap. Networks that overlap block some channels twice. Count each blocked channel once.')]
  ]}),

SL({ id:'m5-dsfh', title:'DSSS or FHSS?', hd:'DSSS or FHSS?',
  obj:'Compare direct sequence and frequency hopping against interference, multipath and use.',
  kw:'dsss versus fhss comparison interference reduced power all the time full power fraction 1 over n echoes rake near-far gps is-95 wcdma 802.11b bluetooth',
  figs:[[figDs, 'Direct sequence: the signal fills the band all the time, at low density.'], [figFhPlane, 'Frequency hopping: the signal is in one channel at a time, at full density.']],
  cards:[
    def('Direct sequence', 'The signal fills the whole band all the time at low density. Interference is cut by $G$ in power all the time. A RAKE receiver combines the echoes. GPS, IS-95, WCDMA and 802.11b use it.'),
    [1, warn('Frequency hopping', 'The signal sits in one channel at a time. A jammer hits at full power in a fraction $1/N$ of the hops. An echo that arrives later than one hop usually falls on another channel. Bluetooth and the first IEEE 802.11 radio use it.')],
    [2, ok('Choice of scheme', 'Direct sequence lets more users share a band. Hopping copes better with a strong nearby interferer, because it avoids the interferer instead of attenuating it.')]
  ]}),

gallery({ id:'m5-real-ss', nav:'Spread spectrum around us', title:'Spread spectrum around us', eyebrow:EY1,
  objective:'Read the processing gain of four systems, the Barker autocorrelation, the chip resolution and the Bluetooth channel map.',
  keywords:'examples processing gain gps is-95 wcdma 802.11 barker autocorrelation chip resolution 78.1 244 293 m bluetooth 79 channels 35 left',
  figs:[
    [gal(figSysGain), 'The processing gain of GPS, IS-95, WCDMA and an $11$-chip 802.11 link: $43.1$, $21.1$, $25.0$ and $10.4$&nbsp;dB.'],
    [gal(figBarkerAc), 'The autocorrelation of the $11$-chip Barker code: a peak of $11$ and sidelobes of $0$ or $-1$.'],
    [gal(figRes), 'The smallest path difference two echoes can have and still be told apart: $78.1$, $244$ and $293$&nbsp;m.'],
    [gal(figBt), 'The $79$ Bluetooth channels with two Wi-Fi networks in use: $35$&nbsp;channels remain.']
  ],
  notes:[
    def('Gain and resolution', 'Each system here multiplies by a code or hops by a code. The gain is the ratio of the bandwidths. The chip rate sets the path resolution: a faster code resolves finer echoes.'),
    warn('Autocorrelation', 'The Barker code has a peak of $11$ and sidelobes of $0$ or $-1$. This low sidelobe level protects a $1$&nbsp;Mbit/s link from its own echoes.'),
    ok('Hopping', 'Bluetooth gives up the channels under Wi-Fi and keeps $35$ of its $79$.')
  ]}),

{ id:'m5-lab-ss', module:'M5', nav:'Laboratory {lab} · Spreading and processing gain', title:'Laboratory {lab} · Spreading and processing gain',
  objective:'Set the spreading factor and the jammer power, and watch the spectra and the error count change.',
  keywords:'laboratory spreading factor jammer power spectrum despreading error count processing gain interactive direct sequence',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 5 · Spread spectrum'},
  {t:'title', text:'Laboratory {lab} · Spreading and Processing Gain'},
  {t:'lede', text:'Move the spreading factor and the jammer power. The jammer is a tone that fills a narrow slice of the received spectrum. After despreading it is spread wide, and the data peak rises above it when $N$ exceeds $J$. Levels are in dB relative to a white signal of power $10^{-4}$ per chip.'},
  {t:'lab', id:'SS'}
]},

{ id:'m5-code-ss', module:'M5', nav:'Code · Spreading', title:'Spreading in code',
  objective:'Compute the processing gain of four systems, a 31-chip code from a shift register and the error rate against a tone jammer.',
  keywords:'code matlab python program run processing gain gps is-95 wcdma m-sequence shift register autocorrelation jammer error rate code length',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 5 · Spreading in code'},
  {t:'title', text:'Spreading in Code'},
  {t:'raw', html:()=>CODEBANK.page('m5-code-ss')}
]},

/* ---------------------------------------------------------------- 5.2 ---- */
SL({ id:'m5-sep', ey:EY2, title:'Same band, same time, different codes',
  obj:'State the idea of code division and count the codes of a Walsh set.',
  kw:'cdma code division multiple access same band same time different codes walsh set length n n codes sum of users channels capacity equal fdma tdma',
  fig:figSepCodes, cap:'Three codes of the length-$8$ Walsh set, rows $2$, $3$ and $5$ of the matrix, as chip waveforms.',
  cards:[
    def('Code division', 'In <b>CDMA</b> every user sends in the same band at the same time. Each user has its own spreading code. The receiver of user $k$ despreads with the code of user $k$.'),
    [1, eq('The channel carries a sum', 'x(t)=\\sum_{k=1}^{K}b_k\\,c_k(t)',
      'User $k$ sends the bit $b_k=\\pm1$ with the code $c_k(t)$. The signals add in the air.')],
    [1, warn('How many codes', 'A Walsh set of length $N$ has $N$ codes. That is as many channels as $N$ frequency bands or $N$ time slots give. Orthogonal codes do not create extra capacity.')],
    [2, gv('A Walsh set has length $N=64$.', 'The most users it can separate is', 'm5-sep', ['$64$','$8$','$6$'], 0, 'A set of length $N$ has $N$ orthogonal codes.')]
  ]}),

SL({ id:'m5-orth', ey:EY2, title:'Orthogonal codes',
  obj:'Define orthogonal codes by a zero cross-correlation and check it for two rows of the Walsh matrix.',
  kw:'orthogonal codes cross-correlation zero walsh matrix 8 by 8 rows 2 and 3 products cancel in pairs w w transpose n i',
  fig:() => figWalshGrid(8, {rows:[1,2]}), cap:'The Walsh matrix of order $8$: $+1$ cyan, $-1$ violet. Rows $2$ and $3$ are outlined in red.',
  cards:[
    def('Orthogonal codes', 'Two codes are <b>orthogonal</b> when their normalised cross-correlation $\\rho_{ij}=\\frac1N\\sum_n c_i[n]\\,c_j[n]$ is zero. A code with itself gives $\\rho_{ii}=1$.'),
    [1, eq('Example · rows 2 and 3', '\\sum_{n}c_2[n]\\,c_3[n]=1-1-1+1+1-1-1+1=0',
      'Row $2$ is $+-+-+-+-$ and row $3$ is $++--++--$. The eight products cancel in pairs.')],
    [1, eq('All pairs', 'W\\,W^{T}=N\\,I\\qquad(N=8)',
      'Row $i$ times row $j$ gives $N$ if $i=j$ and $0$ otherwise.')],
    [2, gv('Two Walsh codes of length $8$ are used by two users who are aligned in time.', 'The interference of user 2 at the despreader of user 1 is', 'm5-orth', ['$0$','$1/8$','$1/\\sqrt8$'], 0, 'The cross-correlation is zero.')]
  ]}),

SL({ id:'m5-orth-b', ey:EY2, title:'Why the Walsh codes are orthogonal (derivation)', hd:'Why the Walsh Codes Are Orthogonal (Derivation)',
  obj:'Prove by induction that the Hadamard recursion gives a matrix whose rows are orthogonal.',
  kw:'hadamard recursion proof induction h 2n block matrix transpose h h transpose equals n identity walsh codes orthogonal derivation',
  fig:() => figWalshGrid(4, {quad:true}), cap:'The matrix $H_4$ built from $H_2$. The upper left, upper right and lower left blocks are $H_2$. The lower right block is $-H_2$.',
  cards:[
    eq('Step 1 · The recursion', 'H_1=[1],\\qquad H_{2N}=\\begin{bmatrix}H_N&H_N\\\\H_N&-H_N\\end{bmatrix}',
      'Each step doubles the length. The rows of $H_N$ are the Walsh codes of length $N=1,2,4,8,\\dots$ The claim is $H_N\\,H_N^{T}=N\\,I$. It holds for $N=1$. Assume it holds for $N$.'),
    [1, eq('Step 2 · Multiply', 'H_{2N}H_{2N}^{T}=\\begin{bmatrix}H_N&H_N\\\\H_N&-H_N\\end{bmatrix}\\begin{bmatrix}H_N^{T}&H_N^{T}\\\\H_N^{T}&-H_N^{T}\\end{bmatrix}',
      'Transposing a block matrix transposes each block and swaps the two off-diagonal blocks. They are equal here, so the transpose has the same pattern.')],
    [1, eq('Step 3 · Simplify', '=\\begin{bmatrix}H_NH_N^{T}+H_NH_N^{T}&H_NH_N^{T}-H_NH_N^{T}\\\\H_NH_N^{T}-H_NH_N^{T}&H_NH_N^{T}+H_NH_N^{T}\\end{bmatrix}=\\begin{bmatrix}2N\\,I&0\\\\0&2N\\,I\\end{bmatrix}=2N\\,I',
      'The off-diagonal blocks cancel. The diagonal blocks equal $2N\\,I$ because $H_NH_N^{T}=N\\,I$. So the claim holds for $2N$.')]
  ]}),

SL({ id:'m5-two', ey:EY2, title:'Two users on the air',
  obj:'Send two users with Walsh codes through the same channel and separate them by despreading.',
  kw:'two users walsh codes 2 and 3 bits plus minus plus plus plus minus sum chip by chip despread y1 8 b1 orthogonal synchronous ideal no noise no multipath',
  fig:figTwo, cap:'The sum of the two signals. Each chip is $-2$, $0$ or $2$. The numbers above each bit are $(y_1,\\,y_2)$.',
  cards:[
    def('Two users', 'User 1 sends the bits $+,-,+$ with code $2$. User 2 sends $+,+,-$ with code $3$. Both codes have length $N=8$. The air carries the chip-by-chip sum.'),
    [1, eq('Step 1 · Despread user 1', 'y_1=\\sum_{n}x[n]\\,c_2[n]=\\sum_n\\big(b_1c_2[n]+b_2c_3[n]\\big)c_2[n]=N\\,b_1+b_2\\sum_n c_3[n]\\,c_2[n]=8\\,b_1',
      'The first sum is $N\\,b_1$ because $c_2[n]^2=1$. The second sum is zero because the codes are orthogonal.')],
    [1, eq('Step 2 · The three bits', 'y_1=(8,\\,-8,\\,8),\\qquad y_2=(8,\\,8,\\,-8)',
      'The same steps with $c_3$ give $y_2=N\\,b_2$. The signs of $y_1$ and $y_2$ are the bits that were sent.')],
    [2, warn('Ideal case', 'This holds for users aligned in time, with no noise and no multipath. Real links break orthogonality.')]
  ]}),

SL({ id:'m5-offset', ey:EY2, title:'Orthogonality needs alignment',
  obj:'Show that a Walsh user that is late by some chips leaks into the other user when the bits differ.',
  kw:'walsh orthogonality lost time offset late by s chips partial correlation a s b s previous bit leaks cyclic correlation zero interference 2 a over n 0.25 uplink asynchronous',
  fig:figOffset, cap:'The partial correlation $A(s)$ of codes $2$ and $3$ when the second user is late by $s$&nbsp;chips. It is $1,0,-1,0,1,0,-1$ for $s=1,\\dots,7$.',
  cards:[
    def('Time offset', 'A user that is late by $s$&nbsp;chips overlaps two of its own bits. The despreader of user 1 sees the end of the previous bit $b^{\\prime}$ and the start of the current bit $b$.'),
    [1, eq('Step 1 · The interference', 'I=b\\,A(s)+b^{\\prime}B(s),\\quad A=\\sum_{n\\ge s}c_2[n]\\,c_3[n-s],\\quad B=\\sum_{n<s}c_2[n]\\,c_3[n+N-s]',
      'The first $s$&nbsp;chips of the window carry the old bit, with the end of code $3$. The other chips carry the new bit, with the start of code $3$.')],
    [1, eq('Step 2 · This pair of codes', 'A+B=\\sum_{n}c_2[n]\\,c_3[(n-s)\\bmod N]=0\\;\\Rightarrow\\;I=(b-b^{\\prime})\\,A(s)',
      'For rows $2$ and $3$ the cyclic correlation is zero at every shift. So $I$ is $0$ when the bits are equal and $\\pm2A(s)$ when they differ. The output of the despreader changes by $I/N$.')],
    [2, err('Common error: expect Walsh codes to stay orthogonal when the users are not aligned. A late user changes the output of the other user by up to $2/8=0.25$ here.')]
  ]}),

SL({ id:'m5-random', ey:EY2, title:'Random codes',
  obj:'Derive the variance of the cross-correlation of random codes and the signal-to-interference ratio of K users.',
  kw:'random codes cross-correlation variance 1 over n k minus 1 interferers sir n over k minus 1 central limit gaussian product of random chips binomial n 32',
  fig:figRhoHist, cap:'The distribution of the cross-correlation $\\rho$ of two random codes with $N=32$ (violet) and the Gaussian curve of variance $1/N$ (red).',
  cards:[
    def('Random codes', 'Users that are not aligned lose orthogonality in general. Model each chip as an independent random $\\pm1$. The cross-correlation is then a random number.'),
    [1, eq('Step 1 · One interferer', '\\rho=\\frac1N\\sum_{n=1}^{N}p_n,\\qquad p_n=c_1[n]\\,c_k[n]=\\pm1\\ \\text{with probability}\\ \\tfrac12',
      'The product of two independent random chips is again $\\pm1$ with equal probability. So $\\mathrm{E}[p_n]=0$ and $\\operatorname{Var}[p_n]=1$.')],
    [1, eq('Step 2 · Its variance', '\\operatorname{Var}[\\rho]=\\frac{1}{N^2}\\sum_{n=1}^{N}\\operatorname{Var}[p_n]=\\frac{N}{N^2}=\\frac1N',
      'The $N$ products are independent, so their variances add. For $N=32$ the standard deviation is $0.177$.')],
    [2, eq('Step 3 · $K-1$ interferers', 'I=\\sum_{k=2}^{K}b_k\\,\\rho_k,\\qquad\\operatorname{Var}[I]=\\frac{K-1}{N},\\qquad\\text{SIR}=\\frac{1}{\\operatorname{Var}[I]}=\\frac{N}{K-1}',
      'The users are independent and the bits $b_k$ are $\\pm1$, so the variances add. The amplitude of the wanted signal is $1$.')]
  ]}),

SL({ id:'m5-ber', ey:EY2, title:'More users, more errors',
  obj:'Derive the error rate of one user among K random-code users and find how many users meet an error-rate target.',
  kw:'error rate k users random codes q 1 over sqrt k minus 1 over n plus n0 over 2 eb soft capacity n 16 32 64 users at 1e-2 3 5 9 eb n0 10 db',
  fig:() => figBerUsers(), cap:'The error rate of one user against the number of users $K$ at $E_b/N_0=10$&nbsp;dB. The dots mark $K=3$, $5$ and $9$, the largest numbers of users below $10^{-2}$.',
  cards:[
    def('Decision variable', 'The despread output of user 1 is $y=b_1+I+n$. The interference $I$ has variance $(K-1)/N$. The noise $n$ has variance $N_0/(2E_b)$. The signal amplitude is $1$.'),
    [1, eq('Step 1 · Error rate', 'P_b=Q\\Bigg(\\frac{1}{\\sqrt{\\dfrac{K-1}{N}+\\dfrac{N_0}{2E_b}}}\\Bigg)',
      'Treat $I+n$ as Gaussian with the sum of the variances. The decision is the sign of $y$, with the signal at $\\pm1$. For $K=1$ this is $Q(\\sqrt{2E_b/N_0})$, the single-user BPSK result.')],
    [1, eq('Step 2 · Users at $10^{-2}$', 'P_b\\le10^{-2}\\;\\Rightarrow\\;\\frac{K-1}{N}\\le\\frac{1}{2.326^2}-\\frac{1}{20}=0.1348',
      'Here $E_b/N_0=10$&nbsp;dB, so $N_0/(2E_b)=0.05$. Also $Q^{-1}(10^{-2})=2.326$. So $K-1\\le0.1348\\,N$: $K\\le3$ for $N=16$, $K\\le5$ for $N=32$, $K\\le9$ for $N=64$.')],
    [2, err('Common error: write $Q(\\sqrt{2\\,\\text{SIR}})$ for the interference. The factor $2$ comes from the noise variance $N_0/2$. For interference of variance $(K-1)/N$ the argument is $\\sqrt{\\text{SIR}}$.')]
  ]}),

SL({ id:'m5-ex-cap', ey:'Chapter 5 · Worked example', title:'Worked example: how many users share the band?', hd:'Worked Example: How Many Users Share the Band?',
  obj:'Find the number of random-code users that keep the error rate below 1e-3 for N = 64 and Eb/N0 = 10 dB.',
  kw:'worked example users share the band n 64 eb n0 10 db target 1e-3 inverse q 3.090 0.1047 k minus 1 3.50 k 4 error rate 6.6e-4 1.4e-3',
  fig:() => figBerUsers({mark:true}), cap:'The red marker is $K=4$ on the curve for $N=64$.',
  cards:[
    def('Given', 'Synchronous users with random codes of $N=64$&nbsp;chips and equal powers. $E_b/N_0=10$&nbsp;dB. The target is $P_b\\le10^{-3}$.<div class="nsep"></div>How many users can share the band?'),
    [1, eq('Step 1 · Invert $Q$', 'Q(x)\\le10^{-3}\\;\\Rightarrow\\;x\\ge3.090\\;\\Rightarrow\\;\\frac{K-1}{N}+\\frac{1}{20}\\le\\frac{1}{3.090^2}=0.1047',
      'The argument of $Q$ is $x=1/\\sqrt{(K-1)/N+N_0/(2E_b)}$. At $10$&nbsp;dB, $N_0/(2E_b)=1/20$.')],
    [1, eq('Step 2 · Solve for $K$', 'K-1\\le64\\,(0.1047-0.05)=3.50\\;\\Rightarrow\\;K\\le4.50\\;\\Rightarrow\\;K=4',
      'With $K=4$ the error rate is $6.6\\times10^{-4}$. With $K=5$ it is $1.4\\times10^{-3}$, above the target.')],
    [2, err('Common error: count $K$ interferers, or leave out the noise term. The wanted user does not interfere with itself, and noise is always present.')]
  ]}),

SL({ id:'m5-nearfar', ey:EY2, title:'Near-far and power control', hd:'Near-Far and Power Control',
  obj:'Show that a stronger user removes its excess power, in dB, from the processing gain of a weaker one.',
  kw:'near far effect uplink unequal received powers sir n alpha k squared over sum alpha j squared one strong user excess delta db processing gain 18.1 db 7.33 db needed 10.7 db power control 800 1500 per second wcdma 15 slots 10 ms',
  fig:figNearFar, cap:'The SIR of user $k$ against the excess power of one near user, for $N=64$ and no other interference. The dashed line is the $7.33$&nbsp;dB needed for $10^{-2}$.',
  cards:[
    def('Near-far effect', 'On the uplink the signals reach the base station through different channels. A phone near the base station arrives much stronger than one far away. The strong phone then interferes heavily with the weak one.'),
    [1, eq('Step 1 · Unequal powers', '\\text{SIR}_k=\\frac{\\alpha_k^2}{\\sum_{j\\ne k}\\alpha_j^2/N}=\\frac{N\\,\\alpha_k^2}{\\sum_{j\\ne k}\\alpha_j^2}',
      'The interference of user $j$ has variance $\\alpha_j^2/N$ in units of the wanted power $\\alpha_k^2$. With equal powers this is $N/(K-1)$. This model has synchronous chips.')],
    [1, eq('Step 2 · One strong user', '\\text{SIR}\\,[\\text{dB}]=10\\log_{10}N-\\Delta\\,[\\text{dB}]',
      'A single interferer $\\Delta$&nbsp;dB above user $k$ removes $\\Delta$&nbsp;dB from the gain. For $N=64$ the gain is $18.1$&nbsp;dB. The SIR of $7.33$&nbsp;dB, which gives $10^{-2}$, is lost when $\\Delta=10.7$&nbsp;dB. Asynchronous chips with a random carrier phase replace $N$ by $3N$.')],
    [2, ok('Power control', 'The base station commands every phone to raise or lower its power so that all users arrive equally strong. IS-95 sends $800$ commands per second. WCDMA sends $1500$ per second, one per slot, with $15$ slots in a $10$&nbsp;ms frame.')]
  ]}),

SL({ id:'m5-pc', ey:EY2, title:'Power control by iteration',
  obj:'Write the SINR of a user, the update rule that moves each user to the target, and follow two users to it.',
  kw:'power control iteration foschini miljanic sinr update p k i plus 1 target over sinr two users gains 1 0.04 g 32 noise 1e-3 target 4 6.02 db converge equal received power',
  fig:figPc, cap:'The SINR of a near user (green) and a far user (violet) at each iteration. The dashed line is the target of $6.02$&nbsp;dB.',
  cards:[
    def('Target SINR', 'Each link needs a minimum SINR $\\gamma^{*}$. In a CDMA uplink the processing gain reduces the interference of the other users, so the interference is scaled by $\\rho=1/G$.'),
    [1, eq('Step 1 · SINR of user $k$', '\\gamma_k=\\frac{g_k\\,P_k}{n+\\rho\\sum_{j\\ne k}g_j\\,P_j}',
      '$g_k$ is the power gain of the channel of user $k$ and $P_k$ is its transmit power. $n$ is the receiver noise power.')],
    [1, eq('Step 2 · The update rule', 'P_k(i+1)=\\frac{\\gamma^{*}}{\\gamma_k(i)}\\,P_k(i)',
      'A user below the target raises its power. A user above the target lowers it. Each user needs only its own SINR, which the base station can report.')],
    [2, ok('Two users', 'Take $g=(1,\\,0.04)$, $G=32$, $n=10^{-3}$ and $\\gamma^{*}=4$. Both users start at $P=0.1$. After $4$ iterations both SINRs are within $0.1$&nbsp;dB of the target. The powers settle at $P=(0.00457,\\,0.114)$, so both signals arrive with the power $0.00457$.')]
  ]}),

SL({ id:'m5-async', ey:EY2, title:'Asynchronous users',
  obj:'Derive the signal-to-interference ratio 3N over K-1 of an asynchronous uplink with random codes and random carrier phases.',
  kw:'asynchronous uplink chip offset epsilon random carrier phase variance epsilon squared plus 1 minus epsilon squared two thirds cosine squared one half sir 3n over k minus 1 standard gaussian approximation',
  fig:figAsync, cap:'The variance factor $\\varepsilon^2+(1-\\varepsilon)^2$ against the chip offset $\\varepsilon$. It is $1$ for aligned chips, $1/2$ at half a chip and $2/3$ on average (dashed).',
  cards:[
    def('Asynchronous uplink', 'Phones are not aligned in time. An interferer is late by a fraction $\\varepsilon$ of a chip, with $\\varepsilon$ uniform on $[0,1)$. Its carrier phase relative to the receiver is random.'),
    [1, eq('Step 1 · Chip pairs', 'I=\\frac{b}{N}\\sum_{n=1}^{N}c[n]\\big[\\varepsilon\\,a[n-1]+(1-\\varepsilon)\\,a[n]\\big]',
      'During the receiver chip $n$ the interferer is on its previous chip $a[n-1]$ for a fraction $\\varepsilon$ and on $a[n]$ for the rest. All chips are random $\\pm1$.')],
    [1, eq('Step 2 · Variance', '\\operatorname{Var}[I\\mid\\varepsilon]=\\frac{\\varepsilon^2+(1-\\varepsilon)^2}{N},\\qquad\\int_0^1\\big[\\varepsilon^2+(1-\\varepsilon)^2\\big]d\\varepsilon=\\frac23',
      'The products $c[n]a[n-1]$ and $c[n]a[n]$ are uncorrelated and have variance $1$. Averaged over $\\varepsilon$ the variance is $2/(3N)$.')],
    [2, eq('Step 3 · Carrier phase', '\\operatorname{Var}[I]=\\frac{2}{3N}\\,\\mathrm{E}[\\cos^2\\phi]=\\frac{1}{3N}\\;\\Rightarrow\\;\\text{SIR}=\\frac{3N}{K-1}',
      'A random carrier phase $\\phi$ scales the interference by $\\cos\\phi$, and $\\mathrm{E}[\\cos^2\\phi]=\\tfrac12$. The phase is independent of the offset and uniform, and the chips are rectangular. The factor $3$ comes from both the offset ($2/3$) and the phase ($1/2$). This is the standard Gaussian approximation.')]
  ]}),

SL({ id:'m5-ex-async', ey:'Chapter 5 · Worked example', title:'Worked example: three ways to share', hd:'Worked Example: Three Ways to Share',
  obj:'Count the users at an error rate of 1e-2 for N = 64 with synchronous random codes, asynchronous random codes and Walsh codes.',
  kw:'worked example users supported n 64 target 1e-2 sir 5.41 7.33 db synchronous random 12 asynchronous random 36 walsh 64 soft limit',
  fig:figUsersCmp, cap:'The users that fit at $P_b=10^{-2}$ with $N=64$: synchronous random codes, asynchronous random codes, and Walsh codes.',
  cards:[
    def('Given', 'Codes of $N=64$&nbsp;chips, no noise, target $P_b\\le10^{-2}$.<div class="nsep"></div>How many users fit with (a) synchronous random codes, (b) asynchronous random codes, (c) Walsh codes?'),
    [1, eq('Step 1 · Required SIR', 'Q\\big(\\sqrt{\\text{SIR}}\\big)\\le10^{-2}\\;\\Rightarrow\\;\\text{SIR}\\ge2.326^2=5.41\\ (7.33\\ \\text{dB})',
      'With interference only, the error rate is $Q(\\sqrt{\\text{SIR}})$.')],
    [1, eq('Step 2 · Users', '\\begin{aligned}\\text{(a)}\\;&\\frac{N}{K-1}\\ge5.41\\Rightarrow K-1\\le11.83\\Rightarrow K=12\\\\\\text{(b)}\\;&\\frac{3N}{K-1}\\ge5.41\\Rightarrow K-1\\le35.48\\Rightarrow K=36\\\\\\text{(c)}\\;&K=N=64\\end{aligned}',
      'Walsh codes give $N$&nbsp;users, each free of the others, if all are aligned.')],
    [2, warn('Why (b) beats (a)', 'Random timing and carrier phase lower the average interference power by a factor of $3$. The count is a Gaussian average and not a guarantee. Past the limit the error rate rises smoothly.')]
  ]}),

SL({ id:'m5-std', ey:EY2, title:'CDMA in real standards',
  obj:'Give the chip rate, carrier bandwidth and code structure of IS-95 and WCDMA.',
  kw:'cdma standards is-95 1.2288 mchip/s 1.25 mhz 64 walsh codes 19.2 ksymbol/s 800 power control wcdma 3.84 mchip/s 5 mhz spreading factor 4 to 512 4 to 256 1500 scrambling channelisation lte 5g nr',
  fig:() => figStd(), cap:'The chip rate (violet) and the carrier bandwidth (amber) of IS-95 and WCDMA, in MHz.',
  cards:[
    def('Two layers of codes', 'A CDMA cell uses two kinds of code. A <b>channelisation</b> code of Walsh type separates channels: the users of a cell on the downlink, the channels of one phone on the uplink. A long <b>scrambling</b> code separates cells and phones.'),
    [1, eq('IS-95', 'R_c=1.2288\\ \\text{Mchip/s}=64\\times19.2\\ \\text{ksymbol/s},\\qquad B=1.25\\ \\text{MHz}',
      'Each symbol of $19.2$&nbsp;ksymbol/s is spread by a Walsh code of $64$&nbsp;chips. The forward link has $64$ Walsh codes. Power control runs at $800$ commands per second.')],
    [1, eq('WCDMA', 'R_c=3.84\\ \\text{Mchip/s},\\qquad B=5\\ \\text{MHz},\\qquad R_s=\\frac{R_c}{\\text{SF}}',
      'The spreading factor SF is $4$ to $512$ on the downlink and $4$ to $256$ on the uplink. Power control runs at $1500$ commands per second.')],
    [2, warn('Not in LTE or 5G NR', 'LTE and 5G NR do not use CDMA for user data. The system cdma2000 1x keeps the IS-95 chip rate.')]
  ]}),

SL({ id:'m5-ovsf', ey:EY2, title:'OVSF codes',
  obj:'Build the OVSF code tree from the Walsh recursion and state which codes may be used together.',
  kw:'ovsf orthogonal variable spreading factor tree children c c and c minus c orthogonality ancestor descendant blocked code space share 1 over sf wcdma channelisation',
  fig:() => figOvsf(), cap:'The tree down to spreading factor $8$. Each node $c_{\\text{SF},k}$ has two children to its right.',
  cards:[
    def('OVSF codes', 'WCDMA uses <b>orthogonal variable spreading factor</b> codes. A code of spreading factor SF has two children of factor $2\\,\\text{SF}$. A user takes one code from the tree.'),
    [1, eq('Step 1 · Children', 'c\\;\\longrightarrow\\;(c,\\,c)\\ \\text{and}\\ (c,\\,-c)',
      'The children of $c$ are $c$ followed by $c$, and $c$ followed by $-c$. This is the Hadamard recursion again.')],
    [1, eq('Step 2 · Orthogonality', '(c,\\,c)\\cdot(c,\\,-c)=c\\cdot c-c\\cdot c=0,\\qquad(a,\\,a)\\cdot(b,\\,\\pm b)=a\\cdot b\\pm a\\cdot b=0\\ \\text{if}\\ a\\cdot b=0',
      'The two children of one node are orthogonal. Codes under two different orthogonal nodes are orthogonal too. A longer code that is not a descendant of a shorter one is orthogonal to it, because each block of it is a multiple of a code orthogonal to the shorter one. A code and its own ancestor or descendant are not orthogonal.')],
    [2, warn('Rule', 'A code can be used only if none of its ancestors and none of its descendants is in use. A code of factor SF takes the share $1/\\text{SF}$ of the code space.')]
  ]}),

SL({ id:'m5-ex-sf', ey:'Chapter 5 · Worked example', title:'Worked example: spreading factor and rate (1/2)', hd:'Worked Example: Spreading Factor and Rate (1/2)',
  obj:'Find the spreading factor for a symbol rate and see that halving the factor doubles the rate.',
  kw:'worked example spreading factor symbol rate wcdma 3.84 mchip/s 120 ksymbol/s sf 32 15 30 60 120 240 480 960 halving doubles gain 15.05 db 6.02 db',
  fig:() => figSf(), cap:'The symbol rate of a WCDMA code against its spreading factor, on a log axis. The green bar is $SF=32$.',
  cards:[
    def('Given', 'A WCDMA carrier has $R_c=3.84$&nbsp;Mchip/s. A user needs $120$&nbsp;ksymbol/s.<div class="nsep"></div>(a) Which spreading factor gives this rate?<br>(b) What happens to the rate when the factor is halved?'),
    [1, eq('Step 1 · Factor', 'R_s=\\frac{R_c}{\\text{SF}}\\;\\Rightarrow\\;\\text{SF}=\\frac{3.84\\times10^{6}}{120\\times10^{3}}=32',
      'The symbol rate is the chip rate divided by the number of chips per symbol.')],
    [1, eq('Step 2 · Halve the factor', '\\text{SF}=256,\\,128,\\,64,\\,32,\\,16,\\,8,\\,4\\;\\Rightarrow\\;R_s=15,\\,30,\\,60,\\,120,\\,240,\\,480,\\,960\\ \\text{ksymbol/s}',
      'Each halving doubles the rate. The gain falls with it: $10\\log_{10}32=15.05$&nbsp;dB for $\\text{SF}=32$ and $6.02$&nbsp;dB for $\\text{SF}=4$.')],
    [2, err('Common error: expect a higher rate and the same protection. A smaller factor means fewer chips per symbol. The rate rises and the processing gain falls.')]
  ]}),

SL({ id:'m5-ex-sf-b', ey:'Chapter 5 · Worked example', title:'Worked example: spreading factor and rate (2/2)', hd:'Worked Example: Spreading Factor and Rate (2/2)',
  obj:'Find which codes of the OVSF tree are blocked when one code of factor 4 is taken.',
  kw:'worked example ovsf blocked codes one sf 4 code taken ancestors c 2 0 c 1 0 descendants 2 of sf 8 4 of sf 16 64 of sf 256 quarter of the code space six sf 8 codes left',
  fig:() => figOvsf({taken:['2-1'], blocked:['0-0','1-0','3-2','3-3']}), cap:'The code $c_{4,1}$ is taken (green). Red nodes are blocked: its two ancestors and its two children.',
  cards:[
    def('Given', 'A user holds the code $c_{4,1}$, with $\\text{SF}=4$.<div class="nsep"></div>(a) Which codes can no longer be used?<br>(b) What share of the code space is gone?'),
    [1, eq('Step 1 · Blocked codes', '\\text{ancestors: }c_{2,0},\\,c_{1,0};\\qquad\\text{descendants: }2\\ \\text{at SF}\\,8,\\ 4\\ \\text{at SF}\\,16,\\dots,\\ 64\\ \\text{at SF}\\,256',
      'The descendants at factor $2^m\\cdot4$ number $2^m$. At $\\text{SF}=256$ that is $2^6=64$.')],
    [1, eq('Step 2 · Share', '\\frac{1}{\\text{SF}}=\\frac14=25\\%',
      'The code uses a quarter of the code space. Its sibling $c_{4,0}$, and the two codes $c_{4,2}$ and $c_{4,3}$, stay free.')],
    [2, gv('One $\\text{SF}=4$ code is taken.', 'The $\\text{SF}=8$ codes still free are', 'm5-ex-sf-b', ['$6$ of $8$','$4$ of $8$','$8$ of $8$'], 0, 'Only its two children are blocked.')]
  ]}),

SL({ id:'m5-grid', ey:EY2, title:'One channel, many users',
  obj:'Compare FDMA, TDMA and CDMA as three ways to cut the same time-frequency-code space.',
  kw:'multiple access schemes fdma tdma cdma signal space 2bt dimension n orthogonal channels equal capacity time frequency code fading synchronisation power control',
  budget:'three small figures, one for each scheme',
  figs:[[() => figMA('fdma', {h:128, pad:{l:34,r:14,t:10,b:30}}), 'FDMA: each user has a band, all the time.'], [() => figMA('tdma', {h:128, pad:{l:34,r:14,t:10,b:30}}), 'TDMA: each user has a slot, over the whole band.'], [() => figMA('cdma', {h:128, pad:{l:34,r:14,t:10,b:30}}), 'CDMA: every user is in the whole band and time, with its own code.']],
  cards:[
    def('Dividing the signal space', 'A band $B$ and a time $T$ offer a signal space of about $2BT$ dimensions. A multiple-access scheme cuts it into channels along frequency, time or code.'),
    [1, eq('$N$ orthogonal channels', '\\dim_{\\text{channel}}=\\frac{2BT}{N}\\quad\\text{for FDMA, TDMA and orthogonal CDMA}',
      'Cut along any axis, $N$&nbsp;users get $N$ orthogonal channels of the same size. In white noise the three have the same capacity.')],
    [2, warn('Differences', 'The schemes differ in fading and timing. FDMA suits continuous traffic. TDMA needs time alignment. CDMA with non-orthogonal codes has no hard limit on users but needs power control.')]
  ]}),

SL({ id:'m5-fdma', ey:EY2, title:'FDMA',
  obj:'Count the channels of an FDMA band with guard bands at its edges.',
  kw:'fdma frequency division multiple access channels guard band edge n floor b minus 2 bg over bc 499 25 khz 12.5 mhz 124 200 khz 25 mhz continuous transmission ofdma',
  fig:figFdmaBand, cap:'A band plan: equal channels of width $B_c$ between two edge guard bands of width $B_g$. The figure is a sketch with six channels.',
  cards:[
    def('FDMA', 'In <b>FDMA</b> each user has its own frequency channel, used all the time. Guard bands separate neighbouring channels and protect the edges of the band.'),
    [1, eq('Number of channels', 'N=\\left\\lfloor\\frac{B-2B_g}{B_c}\\right\\rfloor=\\left\\lfloor\\frac{12.5\\ \\text{MHz}-25\\ \\text{kHz}}{25\\ \\text{kHz}}\\right\\rfloor=499',
      'The band $B$ holds $N$&nbsp;channels of width $B_c$, with a guard band $B_g$ at each edge. The numbers are $B=12.5$&nbsp;MHz, $B_c=25$&nbsp;kHz and $B_g=12.5$&nbsp;kHz.')],
    [1, warn('Properties', 'A user transmits all the time, so channel estimation shares the band with data. A narrow channel sees flat fading. OFDMA is FDMA with subcarriers as channels.')],
    [2, gv('A band of $25$&nbsp;MHz has channels of $200$&nbsp;kHz and guard bands of $100$&nbsp;kHz at each edge.', 'The number of channels is', 'm5-fdma', ['$124$','$125$','$126$'], 0, '$(25\\ \\text{MHz}-200\\ \\text{kHz})/200\\ \\text{kHz}=124$.')]
  ]}),

SL({ id:'m5-tdma', ey:EY2, title:'TDMA',
  obj:'State how a user sends in bursts in TDMA and find the burst rate for a given average rate.',
  kw:'tdma time division multiple access slots frame burst rate m r u guard time idle slots measure other base stations handoff synchronisation re-estimate channel gsm 8 slots',
  fig:() => figGsmFrame(), cap:'One TDMA frame of $4.615$&nbsp;ms with eight slots. The green slot is the slot of one user.',
  cards:[
    def('TDMA', 'In <b>TDMA</b> each user has its own time slot, which repeats in every frame. The user sends bursts over the whole band.'),
    [1, eq('Burst rate', 'R_{\\text{burst}}=M\\,R_u',
      'A frame has $M$ slots and a user sends in one of them. The user must send its bits of a whole frame in $1/M$ of the time. So the rate in the slot is $M$ times the average rate $R_u$. GSM has $M=8$.')],
    [1, warn('Properties', 'Idle slots let a phone measure other base stations, which helps handoff. Users must be aligned in time at the base station. Guard times cover timing errors and echoes. The channel is estimated again in every burst.')],
    [2, ok('Same count', 'With $N$ slots in a frame, $N$ bands or $N$ orthogonal codes, the same number of users fits.')]
  ]}),

SL({ id:'m5-gsm', ey:EY2, title:'GSM: FDMA and TDMA together',
  obj:'Derive the slot time and frame time of GSM from its bit rate and slot size.',
  kw:'gsm fdma tdma hybrid 200 khz carriers 8 slots 156.25 bit periods 270.833 kbit/s 1625 over 6 0.5769 ms 15 over 26 frame 4.615 ms slow frequency hopping interference',
  fig:figGsmGrid, cap:'Four of the carriers, eight slots each. The green cell is one call: one carrier and one slot of every frame.',
  cards:[
    def('GSM', 'GSM has carriers $200$&nbsp;kHz apart. Each carrier carries a TDMA frame of $8$ slots. A call is one slot on one carrier.'),
    [1, eq('Bit rate', 'R=\\frac{1625}{6}\\ \\text{kbit/s}=270.833\\ \\text{kbit/s}',
      'This is the rate on one carrier. A slot holds $156.25$ bit periods, including the guard time.')],
    [1, eq('Slot and frame', '\\begin{aligned}T_{\\text{slot}}&=\\frac{156.25}{270.833\\times10^{3}}=0.5769\\ \\text{ms}=\\frac{15}{26}\\ \\text{ms}\\\\T_{\\text{frame}}&=8\\,T_{\\text{slot}}=4.615\\ \\text{ms}\\end{aligned}',
      'The slot time is the number of bit periods in a slot divided by the bit rate.')],
    [2, warn('Hopping too', 'GSM also hops slowly between carriers. This averages the interference from other cells.')]
  ]}),

SL({ id:'m5-ex-gsm', ey:'Chapter 5 · Worked example', title:'Worked example: channels of a GSM band', hd:'Worked Example: Channels of a GSM Band',
  obj:'Count the carriers and carrier-slot channels of a 25 MHz GSM band and the share of the frame that one call uses.',
  kw:'worked example gsm band 25 mhz 200 khz carriers 125 124 used carrier-slot channels 992 8 slots share of frame 12.5 percent 0.577 ms 4.615 ms',
  fig:() => figGsmFrame(), cap:'One of the eight slots of the $4.615$&nbsp;ms frame is $12.5\\%$ of it.',
  cards:[
    def('Given', 'A GSM uplink band is $25$&nbsp;MHz wide. Carriers are $200$&nbsp;kHz apart and have $8$ slots each. The standard uses $124$ carriers.<div class="nsep"></div>(a) How many carriers fit and how many are used?<br>(b) How many carrier-slot channels is that?<br>(c) What share of the frame does one call use?'),
    [1, eq('Step 1 · Carriers and channels', '\\frac{25\\ \\text{MHz}}{200\\ \\text{kHz}}=125\\ \\text{fit},\\qquad124\\ \\text{used},\\qquad124\\times8=992',
      'One carrier width is left for guard room at the edges. Each used carrier has $8$ time slots.')],
    [1, eq('Step 2 · Share of the frame', '\\frac{T_{\\text{slot}}}{T_{\\text{frame}}}=\\frac{0.577\\ \\text{ms}}{4.615\\ \\text{ms}}=\\frac18=12.5\\%',
      'A call sends in one slot in eight.')],
    [2, err('Common error: use $125\\times8=1000$&nbsp;channels. The standard keeps guard room at the band edges and uses $124$ carriers.')]
  ]}),

SL({ id:'m5-ofdma', ey:EY2, title:'OFDMA',
  obj:'Describe OFDMA as the sharing of subcarriers and symbols and give the LTE resource block.',
  kw:'ofdma orthogonal frequency division multiple access subcarrier groups symbols users scheduler lte resource block 12 subcarriers 15 khz 180 khz 0.5 ms slot 1 ms subframe 100 blocks 20 mhz sc-fdma 802.11ax wi-fi 6',
  fig:figOfdma, cap:'A schematic grid: six subcarrier groups by eight symbols, shared by four users (colours).',
  cards:[
    def('OFDMA', '<b>OFDMA</b> gives different users different groups of OFDM subcarriers, in different symbols. It is FDMA on the subcarriers and TDMA on the symbols.'),
    [1, eq('LTE resource block', '12\\times15\\ \\text{kHz}=180\\ \\text{kHz},\\qquad\\text{slot}=0.5\\ \\text{ms}',
      'A block is $12$ subcarriers for one slot. The scheduler assigns blocks to users every $1$&nbsp;ms subframe. A $20$&nbsp;MHz carrier has $100$ blocks.')],
    [1, warn('Uplink and Wi-Fi', 'The LTE uplink uses SC-FDMA, a variant with a lower peak-to-average power ratio. IEEE 802.11ax, Wi-Fi 6, adds OFDMA.')],
    [2, gv('A $20$&nbsp;MHz LTE carrier has $100$ resource blocks and $4$&nbsp;users share it equally.', 'Each user gets', 'm5-ofdma', ['$25$ blocks','$4$ blocks','$100$ blocks'], 0, '$100/4=25$.')]
  ]}),

SL({ id:'m5-aloha', ey:EY2, title:'Random access: pure ALOHA',
  obj:'Derive the throughput of pure ALOHA from the Poisson arrival of packets and find its maximum.',
  kw:'random access pure aloha poisson packets offered load l lambda tau window of risk 2 tau e to the minus 2l throughput t l e minus 2l maximum 0.5 1 over 2e 0.184 18 percent',
  fig:() => figAloha(), cap:'The throughput $T$ of pure ALOHA against the offered load $L$. The maximum is $0.184$ at $L=0.5$.',
  cards:[
    def('Pure ALOHA', 'Users send a packet as soon as it is ready. Packets arrive as a Poisson process with rate $\\lambda$. The load $L=\\lambda\\tau$ is the number of arrivals per packet time $\\tau$. Overlapping packets are lost.'),
    [1, eq('Step 1 · Window of risk', '\\Pr[\\text{no other packet in }[-\\tau,\\tau]]=e^{-\\lambda\\cdot2\\tau}=e^{-2L}',
      'A packet sent in $[0,\\tau]$ is hit by any packet that starts in $[-\\tau,\\tau]$, a window of length $2\\tau$. For Poisson arrivals, $\\Pr[\\text{none in a window }t]=e^{-\\lambda t}$.')],
    [1, eq('Step 2 · Throughput', 'T=L\\,e^{-2L}',
      'The throughput is the load times the chance of success.')],
    [2, eq('Step 3 · Maximum', '\\frac{dT}{dL}=e^{-2L}(1-2L)=0\\;\\Rightarrow\\;L=\\frac12,\\qquad T_{\\max}=\\frac{1}{2e}=0.184',
      'The best load is half a packet per packet time. Only $18\\%$ of the channel carries data.')]
  ]}),

SL({ id:'m5-saloha', ey:EY2, title:'Slotted ALOHA',
  obj:'Derive the throughput of slotted ALOHA and compare its maximum with pure ALOHA.',
  kw:'slotted aloha slot boundaries window of risk tau e to the minus l throughput l e minus l maximum l 1 1 over e 0.368 37 percent doubles synchronisation',
  fig:() => figAloha({both:true}), cap:'The throughput of pure (violet) and slotted (green) ALOHA against the load. The maxima are $0.184$ and $0.368$.',
  cards:[
    def('Slotted ALOHA', 'Packets start only at slot boundaries. Two packets overlap completely or not at all, so the window of risk is one packet time $\\tau$.'),
    [1, eq('Step 1 · Throughput', 'T=L\\,\\Pr[\\text{no other packet in }\\tau]=L\\,e^{-L}',
      'The window of risk is $\\tau$ instead of $2\\tau$.')],
    [1, eq('Step 2 · Maximum', '\\frac{dT}{dL}=e^{-L}(1-L)=0\\;\\Rightarrow\\;L=1,\\qquad T_{\\max}=\\frac1e=0.368',
      'The maximum is twice that of pure ALOHA and occurs at twice the load.')],
    [2, warn('Cost', 'All nodes must be synchronised to the slots. Even then $63\\%$ of the channel carries no useful data. At the best load $36.8\\%$ of the slots are empty and $26.4\\%$ hold a collision.')]
  ]}),

SL({ id:'m5-ex-aloha', ey:'Chapter 5 · Worked example', title:'Worked example: how much does ALOHA carry?', hd:'Worked Example: How Much Does ALOHA Carry?',
  obj:'Find the best arrival rate and the best throughput in bit per second of pure and slotted ALOHA.',
  kw:'worked example aloha 1 mbit/s frames 1000 bits tau 1 ms pure l 0.5 500 frames per second 184 kbit/s slotted l 1 1000 frames per second 368 kbit/s',
  fig:() => figAloha({both:true}), cap:'The two throughput curves. The best points are $L=0.5$ (pure) and $L=1$ (slotted).',
  cards:[
    def('Given', 'A channel carries $R=1$&nbsp;Mbit/s. Frames have $1000$ bits.<div class="nsep"></div>(a) What are the best throughputs of pure and slotted ALOHA?<br>(b) What are they in bit/s, and at which frame arrival rate?'),
    [1, eq('Step 1 · Frame time', '\\tau=\\frac{1000}{10^{6}}=1\\ \\text{ms}',
      'The frame time is the number of bits divided by the rate.')],
    [1, eq('Step 2 · Best points', '\\begin{aligned}\\text{pure:}\\;&L=0.5\\Rightarrow\\lambda=\\frac{L}{\\tau}=500\\ \\text{frames/s},\\quad T=0.184\\Rightarrow184\\ \\text{kbit/s}\\\\\\text{slotted:}\\;&L=1\\Rightarrow\\lambda=1000\\ \\text{frames/s},\\quad T=0.368\\Rightarrow368\\ \\text{kbit/s}\\end{aligned}',
      'Throughput in bit/s is $T\\,R$.')],
    [2, err('Common error: raise the load beyond the peak to carry more. Past $L=1/2$ for pure ALOHA the collisions grow faster than the load, and the throughput falls.')]
  ]}),

SL({ id:'m5-csma', ey:EY2, title:'Listen before talk: CSMA/CA',
  obj:'Describe carrier sensing with random back-off and find the chance that two waiting stations collide.',
  kw:'csma ca carrier sense random back-off window w slots collision probability 1 over w 16 slots 6.25 percent hidden terminal rts cts acknowledgement difs ieee 802.11',
  fig:figCsma, cap:'A schematic timeline, not to scale. Station B has data while A sends. B waits for the end of A and its acknowledgement, then waits a back-off, then sends. D is the fixed wait before the back-off.',
  cards:[
    def('Carrier sensing', '<b>CSMA/CA</b> has stations listen before they talk. If the channel is busy, a station waits until it is free and then waits a random back-off time before it sends.'),
    [1, eq('Collision chance', '\\Pr[\\text{same slot}]=\\sum_{i=0}^{W-1}\\frac1W\\cdot\\frac1W=\\frac1W',
      'Two waiting stations pick a back-off slot uniformly from a window of $W$ slots. They collide only if they pick the same slot. This holds for two stations that hear each other, start counting down together and choose independently. For $W=16$ this is $1/16=6.25\\%$.')],
    [1, warn('Hidden terminal', 'Two stations that cannot hear each other both send to a third. Listening cannot prevent this. A short request-to-send and clear-to-send exchange makes the receiver tell its neighbours to stay silent.')],
    [2, err('Common error: assume carrier sensing removes all collisions. Two stations that pick the same back-off slot collide, and so do hidden terminals.')]
  ]}),

SL({ id:'m5-compare', ey:EY2, title:'Advantages and limits',
  obj:'Compare FDMA, TDMA, CDMA and ALOHA on four properties.',
  kw:'comparison fdma tdma cdma aloha hard limit on users time aligned power control continuous transmission advantages limits table',
  fig:figCmp, cap:'Four schemes against four properties. A green dot means the property holds. CDMA here means non-orthogonal codes on the uplink.',
  cards:[
    def('Reading the table', '<b>Hard limit</b> means a fixed number of channels. <b>Time aligned</b> means the users must be aligned at the receiver. <b>Continuous</b> means a user transmits all the time.'),
    [1, warn('FDMA and TDMA', 'Both give a fixed number of orthogonal channels. FDMA transmits continuously. TDMA needs time alignment and sends in bursts.')],
    [1, ok('CDMA and ALOHA', 'CDMA with non-orthogonal codes has no hard limit but needs power control. ALOHA needs no coordination, but collisions waste most of the channel.')],
    [2, gv('A system uses non-orthogonal codes on the uplink.', 'It needs', 'm5-compare', ['power control','time slots','guard bands between users'], 0, 'The near-far effect needs power control.')]
  ]}),

gallery({ id:'m5-real-ma', nav:'Multiple access around us', title:'Multiple access around us', eyebrow:EY2,
  objective:'Read a GSM frame, an OFDMA grid, the ALOHA throughput and the WCDMA symbol rates.',
  keywords:'examples gsm frame 8 slots 4.615 ms ofdma grid users aloha throughput 0.184 0.368 wcdma symbol rate spreading factor',
  figs:[
    [gal(() => figGsmFrame({h:250})), 'A GSM frame: eight slots in $4.615$&nbsp;ms. One call uses one slot.'],
    [gal(figOfdma), 'An OFDMA grid: groups of subcarriers and symbols shared by four users.'],
    [gal(() => figAloha({both:true})), 'ALOHA: the best throughputs are $0.184$ (pure) and $0.368$ (slotted).'],
    [gal(figSf), 'WCDMA: the symbol rate $3.84\\ \\text{Mchip/s}/\\text{SF}$ against the spreading factor.']
  ],
  notes:[
    def('Three ways to share', 'GSM shares by time and frequency, OFDMA by subcarriers and symbols, WCDMA by code. Each gives users a separate channel.'),
    warn('Without coordination', 'ALOHA lets users send when they like. It carries at most $18\\%$ or $37\\%$ of the channel, because collisions and empty slots waste the rest.'),
    ok('The cost of rate', 'A WCDMA user with a smaller spreading factor gets a higher symbol rate and less processing gain.')
  ]}),

{ id:'m5-lab-cd', module:'M5', nav:'Laboratory {lab} · CDMA with several users', title:'Laboratory {lab} · CDMA with several users',
  objective:'Set the code length, the number of users and the kind of code, and read the error rate of user 1.',
  keywords:'laboratory cdma users code length random codes walsh aligned not aligned error rate histogram despread value gaussian estimate interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 5 · Multiple access'},
  {t:'title', text:'Laboratory {lab} · CDMA with Several Users'},
  {t:'lede', text:'User 1 is the wanted user. The other users send at the same power and at the same time. Compare random codes, aligned Walsh codes and Walsh codes that are late by some chips.'},
  {t:'lab', id:'CD'}
]},

{ id:'m5-code-cd', module:'M5', nav:'Code · Multiple access', title:'Multiple access in code',
  objective:'Compute the error rate of one user among K random-code users, two Walsh users aligned and late, and the users that fit with three kinds of code.',
  keywords:'code matlab python program run cdma users random codes walsh orthogonal late chips asynchronous error rate capacity',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 5 · Multiple access in code'},
  {t:'title', text:'Multiple access in Code'},
  {t:'raw', html:()=>CODEBANK.page('m5-code-cd')}
]},

/* ---------------------------------------------------------------- 5.3 ---- */
SL({ id:'m5-wrap', ey:EY3, title:'From one code to many users',
  obj:'Follow the chapter from the spreading code to the sharing of a band.',
  kw:'summary chapter spread spectrum processing gain rake hopping cdma orthogonal random codes near far power control fdma tdma ofdma aloha csma',
  fig:figChain5, cap:'The chapter in one picture: a code spreads the signal, the gain rejects interference, and codes or slots share the band.',
  cards:[
    def('The steps of the chapter', '<ol class="steps"><li>Spreading: $N$&nbsp;chips per bit give the gain $G=N$, in dB $10\\log_{10}N$.</li><li>Jamming: $P_b=Q\\big(\\sqrt{N/(J+\\sigma^2)}\\big)$ for a tone of power $J$ and noise power $\\sigma^2$ per chip.</li><li>CDMA: $\\text{SIR}=N/(K-1)$ with random codes, $3N/(K-1)$ if asynchronous with random phase, $N$&nbsp;users with Walsh codes.</li><li>Sharing: FDMA, TDMA and OFDMA give orthogonal channels. ALOHA peaks at $1/(2e)$ and $1/e$.</li></ol>'),
    [1, ok('Two kinds of cure', 'Equalization and OFDM cope with echoes. Spreading and orthogonal channels cope with interference and with sharing.')],
    [2, gv('A link has $N=64$ and a jammer $12$&nbsp;dB above the signal.', 'The processing gain, in dB, is', 'm5-wrap', ['$18.1$&nbsp;dB','$12$&nbsp;dB','$64$&nbsp;dB'], 0, '$10\\log_{10}64=18.06$&nbsp;dB.')]
  ]}),

{ id:'m5-quick', module:'M5', nav:'Quick check', title:'Quick check',
  objective:'Check the chapter ideas with six short predictions.',
  keywords:'quick check predict processing gain jammer code length users random codes asynchronous aloha slotted gsm channels',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 5 · Quick check'},
  {t:'title', text:'Quick Check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [def('Processing gain', 'A code of $N=128$&nbsp;chips per bit, as in IS-95, gives a processing gain of about',
      {key:'m5-qc0', choices:['$21$&nbsp;dB','$128$&nbsp;dB','$2$&nbsp;dB'], answer:0, why:'$10\\log_{10}128=21.07$&nbsp;dB.'})],
    [def('Code length', 'A $12$&nbsp;dB jammer and a target of $10^{-3}$ need a code of at least',
      {key:'m5-qc1', choices:['$154$&nbsp;chips','$15$&nbsp;chips','$1540$&nbsp;chips'], answer:0, why:'$3.09^2\\,(15.85+0.25)=153.7$.'})],
    [def('Hop collisions', 'Two users hop at random over $79$&nbsp;channels. The chance that they share a channel in one hop is',
      {key:'m5-qc2', choices:['$1.3\\%$','$12.7\\%$','$50\\%$'], answer:0, why:'$1/79=1.27\\%$.'})],
    [def('Random codes', 'With random codes of length $N$ and $K$ equal users, the SIR is',
      {key:'m5-qc3', choices:['$N/(K-1)$','$N\\,(K-1)$','$K/N$'], answer:0, why:'The variance is $(K-1)/N$.'})],
    [def('Asynchronous users', 'Compared with synchronous random codes, asynchronous users with random carrier phases have an SIR',
      {key:'m5-qc4', choices:['$3$ times higher','$3$ times lower','the same'], answer:0, why:'$3N/(K-1)$ against $N/(K-1)$.'})],
    [def('Slotted ALOHA', 'The best throughput of slotted ALOHA is about',
      {key:'m5-qc5', choices:['$0.37$','$0.18$','$0.63$'], answer:0, why:'$1/e=0.368$ at $L=1$.'})]
  ]}
]},

{ id:'m5-synth', module:'M5', nav:'Summary', title:'Chapter 5 summary',
  objective:'Collect the results this chapter contributes to the rest of the course.',
  keywords:'summary spread spectrum processing gain jammer rake hopping walsh orthogonal random codes sir near far power control ovsf fdma tdma ofdma aloha csma recall',
  dark:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 5 · Summary'},
  {t:'title', text:'Chapter 5 summary'},
  {t:'raw', html:()=>RECALL.deck('m5', [
    {q:'What does spreading do?', glyph:G5.spread,
     a:'Each bit is multiplied by $N$&nbsp;chips. The band grows $N$ times and the despreader recovers $N\\,b$ with the right code. The gain is $G=N$.'},
    {q:'How does the jammer enter?', glyph:G5.jam,
     a:'Despreading spreads a tone over the band. A tone of power $J$ gives the error rate $Q\\big(\\sqrt{N/(J+\\sigma^2)}\\big)$.'},
    {q:'What does a RAKE receiver do?', glyph:G5.rake,
     a:'Echoes more than a chip apart are nearly uncorrelated. A RAKE despreads each one and combines them, $1+0.6+0.35$ in power for the example.'},
    {q:'What does hopping do?', glyph:G5.hop,
     a:'The carrier jumps among $N$&nbsp;channels. Two users meet on one channel with probability $1/N$.'},
    {q:'When do codes separate users?', glyph:G5.orth,
     a:'Walsh codes of length $N$ give $N$&nbsp;users with zero cross-correlation, if aligned. Random codes give $\\text{SIR}=N/(K-1)$.'},
    {q:'What is the near-far effect?', glyph:G5.near,
     a:'A user $\\Delta$&nbsp;dB stronger takes $\\Delta$&nbsp;dB from the gain of the others. Power control keeps the received powers equal.'},
    {q:'How do FDMA, TDMA and OFDMA share?', glyph:G5.grid,
     a:'By band, by slot and by subcarrier group. GSM: $200$&nbsp;kHz, $8$ slots of $0.577$&nbsp;ms, a frame of $4.615$&nbsp;ms.'},
    {q:'How fast can random access go?', glyph:G5.aloha,
     a:'Pure ALOHA $T=Le^{-2L}$, at most $0.184$. Slotted $T=Le^{-L}$, at most $0.368$.'},
    {q:'What are the standards numbers?', glyph:G5.std,
     a:'IS-95: $1.2288$&nbsp;Mchip/s. WCDMA: $3.84$&nbsp;Mchip/s, $R_s=R_c/\\text{SF}$. Bluetooth: $79$&nbsp;channels, $625\\ \\mu$s dwell.'}
  ], {cols:3})},
  {t:'reveal', at:1, items:[
    {t:'note', kind:'ok', head:'Method', html:'<span style="color:var(--graphite)">Find the processing gain. Compare it with the interference you must reject, from a jammer or from other users. Use orthogonal channels when users can be aligned, and codes with power control when they cannot.</span>'}]}
]}

];

/* the glyphs of the summary deck */
const G5 = (()=>{
  const sv = body => `<svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  return {
    spread:sv('<path d="M6 40 H42"/><path d="M20 40 V8 H28 V40"/><path d="M6 40 V30 H14 V40 M34 40 V30 H42 V40"/>'),
    jam:   sv('<path d="M6 40 H44"/><path d="M6 36 H42"/><path d="M24 40 V6"/>'),
    rake:  sv('<path d="M8 40 V24 M16 40 V16 M24 40 V28 M32 40 V20"/><path d="M6 40 H44"/><path d="M8 24 L32 8"/>'),
    hop:   sv('<path d="M6 40 H42 M6 6 V40"/><path d="M10 34 H18 V22 H26 V10 H34 V28 H42"/>'),
    orth:  sv('<path d="M6 16 H12 V8 H18 V16 H24 V8 H30 V16 H42"/><path d="M6 40 H12 V32 H24 V40 H30 V32 H42"/>'),
    near:  sv('<path d="M10 40 V8 M22 40 V32 M34 40 V36"/><path d="M6 40 H44"/>'),
    grid:  sv('<rect x="8" y="8" width="32" height="32"/><path d="M8 20 H40 M8 32 H40 M20 8 V40 M32 8 V40"/>'),
    aloha: sv('<path d="M6 40 C12 40 14 8 24 8 C34 8 36 40 44 40"/><path d="M6 40 H44"/>'),
    std:   sv('<rect x="6" y="14" width="36" height="20"/><path d="M14 14 V34 M22 14 V34 M30 14 V34"/>')
  };
})();

/* the glossary entries this chapter introduces */
Object.assign(CONTENT.GLOSS, {
  Gp:{ s:'G', d:'Processing gain of a spread-spectrum link, the number of chips per bit, $G=N$.', go:'m5-gain' },
  Nch:{ s:'N', d:'Number of chips per bit, the length of the spreading code.', go:'m5-mult' },
  Tchip:{ s:'T_c', d:'Chip time. The bit time is $T_b=N\\,T_c$.', go:'m5-chips' },
  rhoc:{ s:'\\rho_{ij}', d:'Normalised cross-correlation of two spreading codes, $\\frac1N\\sum_n c_i[n]c_j[n]$.', go:'m5-orth' },
  Kus:{ s:'K', d:'Number of simultaneous users of a CDMA cell.', go:'m5-random' },
  SIRc:{ s:'\\text{SIR}', d:'Signal-to-interference ratio at the despreader output, $N/(K-1)$ for synchronous random codes.', go:'m5-random' },
  SF:{ s:'\\text{SF}', d:'Spreading factor of a WCDMA code, chips per symbol, $R_s=R_c/\\text{SF}$.', go:'m5-ovsf' },
  Lload:{ s:'L', d:'Offered load of a random-access channel, packet arrivals per packet time.', go:'m5-aloha' }
});

window.SCENES_M5 = SC;
})();
