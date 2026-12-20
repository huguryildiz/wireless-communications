/* ==========================================================================
   Module 4 — Equalization and OFDM.

   The fourth chapter of the course. Chapter 2 showed that a wideband signal
   meets a frequency-selective channel, and that in the time domain this is
   delay spread. Chapter 3 priced flat fading. This chapter treats the other
   case: symbols so short that the echoes of one fall on the next.

   Section 4.1 shows how echoes become intersymbol interference, derives the
   zero-forcing and MMSE equalizers and compares their error rates. Section
   4.2 removes the problem at the source: many slow carriers (OFDM), the FFT,
   the cyclic prefix, and the numbers of LTE, Wi-Fi and 5G NR.

   Every teaching scene is a slide: one figure on the left, two to four cards
   on the right. A derivation is shown in full, one step to a line. Each
   teaching section closes with a gallery and a laboratory.

   Colour: cyan is the transmitted signal or the symbol, amber the channel or
   the equalizer taps, green the received or equalized signal, violet an
   intermediate quantity, red ISI or an error. Noise takes no colour.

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
const EXO = o => Object.assign({w:520,h:250,pad:{l:64,r:26,t:24,b:42},ytarget:3}, o);
const LOG = Math.log10, PI = Math.PI, EXP = Math.exp, SQ = Math.sqrt;
const GEX = {w:520,h:250,pad:{l:64,r:26,t:24,b:42}};
const EY1 = 'Chapter 4 · ISI and equalization', EY2 = 'Chapter 4 · OFDM', EY3 = 'Chapter 4 · Summary';

/* ---- seeded generators, so every figure is the same on every build ---- */
function urand(seed){
  let a = seed>>>0;
  return () => { a = (a + 0x6D2B79F5)>>>0; let t = a;
    t = Math.imul(t ^ (t>>>15), t | 1); t ^= t + Math.imul(t ^ (t>>>7), t | 61);
    return ((t ^ (t>>>14))>>>0) / 4294967296; };
}
function rng(seed){ const u = urand(seed); return () => SQ(-2*Math.log(u()+1e-12)) * Math.cos(2*PI*u()); }

/* ---- the mathematics every figure draws from ---- */
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z);
  const y = t*EXP(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277)))))))));
  return x >= 0 ? y : 2-y; };
const Q = x => 0.5*erfc(x/SQ(2));
const lin = d => Math.pow(10, d/10), dbOf = x => 10*LOG(x);
const lg = x => LOG(Math.max(x, 1e-12));
const sinc = x => Math.abs(x) < 1e-9 ? 1 : Math.sin(PI*x)/(PI*x);
/* raised-cosine pulse with roll-off b, symbol time 1 */
const rc = (t, b) => { const d = 1 - Math.pow(2*b*t, 2);
  return Math.abs(d) < 1e-6 ? PI/4*sinc(1/(2*b)) : sinc(t)*Math.cos(PI*b*t)/d; };

/* the example channel: three symbol-spaced taps of unit total energy */
const unit = h => { const n = SQ(h.reduce((a, v) => a + v*v, 0)); return h.map(v => v/n); };
const HX = unit([0.5, 1, 0.4]);
const conv = (a, b) => { const o = new Array(a.length + b.length - 1).fill(0);
  a.forEach((x, i) => b.forEach((y, j) => { o[i+j] += x*y; })); return o; };
/* solve A x = b by Gaussian elimination with partial pivoting */
function solve(A, b){ const n = b.length, m = A.map((r, i) => r.concat([b[i]]));
  for(let c=0;c<n;c++){ let p = c; for(let r=c+1;r<n;r++) if(Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
    [m[c], m[p]] = [m[p], m[c]];
    for(let r=c+1;r<n;r++){ const f = m[r][c]/m[c][c]; if(f) for(let k=c;k<=n;k++) m[r][k] -= f*m[c][k]; } }
  const x = new Array(n).fill(0);
  for(let r=n-1;r>=0;r--){ let s = m[r][n]; for(let k=r+1;k<n;k++) s -= m[r][k]*x[k]; x[r] = s/m[r][r]; }
  return x; }
/* an NT-tap equalizer for channel h: snr = null is zero-forcing, else MMSE at that linear SNR (BPSK, unit symbols) */
function design(h, snr, NT){
  NT = NT || 31;
  const M_ = h.length, D = Math.floor((NT + M_ - 1)/2), s2 = snr == null ? 0 : 1/(2*snr);
  const r = m => { let s = 0; for(let k=0;k+m<M_;k++) s += h[k]*h[k+m]; return s; };
  const A = [], b = [];
  for(let i=0;i<NT;i++){ A.push([]); for(let j=0;j<NT;j++) A[i].push(r(Math.abs(i-j)) + (i === j ? s2 + 1e-12 : 0));
    b.push(D-i >= 0 && D-i < M_ ? h[D-i] : 0); }
  return { g:solve(A, b), D };
}
/* bit error rate of BPSK through response c with the decision on tap D: exact over the noise and over the
   patterns of the 12 largest ISI taps, the remaining taps taken as Gaussian. sd2 is the noise variance. */
function berC(c, D, sd2){
  const idx = c.map((v, i) => i).filter(i => i !== D).sort((i, j) => Math.abs(c[j]) - Math.abs(c[i]));
  let vals = [0]; idx.slice(0, 12).forEach(i => { vals = vals.map(v => v + c[i]).concat(vals.map(v => v - c[i])); });
  let sr = 0; idx.slice(12).forEach(i => { sr += c[i]*c[i]; });
  const sd = SQ(sd2 + sr); let s = 0; vals.forEach(v => { s += Q((c[D] + v)/sd); });
  return s/vals.length;
}
const sum2 = g => g.reduce((a, v) => a + v*v, 0);
const berNone = (h, snr) => { const d0 = h.indexOf(Math.max(...h)); return berC(h, d0, 1/(2*snr)); };
const berEq = (h, e, snr) => berC(conv(e.g, h), e.D, sum2(e.g)/(2*snr));
/* worst-case eye opening of a response, relative to its decision tap */
const eyeOf = (c, D) => { let o = 0; c.forEach((v, i) => { if(i !== D) o += Math.abs(v); }); return (Math.abs(c[D]) - o)/Math.abs(c[D]); };
/* the gain in dB of an FIR filter at the frequency w (rad per sample) */
const gdb = (taps, w) => { let re = 0, im = 0; taps.forEach((t, k) => { re += t*Math.cos(w*k); im -= t*Math.sin(w*k); }); return 10*LOG(re*re + im*im + 1e-24); };
/* SNR in dB at which a BER function of the linear SNR reaches the target */
function need(f, target){ let lo = -10, hi = 60;
  for(let i=0;i<80;i++){ const m = (lo+hi)/2; if(f(lin(m)) > target) lo = m; else hi = m; }
  return (lo+hi)/2; }

/* the three error-rate curves of the example channel, one value per whole dB from 0 to 35 */
const EQ_ZF = design(HX, null);
const EQC = (() => { const o = {none:[], zf:[], mmse:[], bound:[]};
  for(let s=0;s<=35;s++){ const l = lin(s);
    o.none.push(berNone(HX, l)); o.zf.push(berEq(HX, EQ_ZF, l));
    o.mmse.push(berEq(HX, design(HX, l), l)); o.bound.push(Q(SQ(2*l))); }
  return o; })();
/* a curve of the error rate in decades from a table of whole dB values */
const tab = arr => d => { const i = Math.min(34, Math.max(0, Math.floor(d))), f = d - i; return (1-f)*lg(arr[i]) + f*lg(arr[i+1]); };

/* ---- figure helpers ---- */
const decTex = v => '10^{'+Math.round(v)+'}';
const decTicks = (a, x, vals) => vals.filter(v => v !== -1).forEach(v => a.note(x, v+0.3, decTex(v), {tex:true, color:C.muted, anchor:'start'}));
const bar = (a, x0, x1, y0, y1, col, op) => a.under(`<rect x="${a.sx(x0).toFixed(1)}" y="${a.sy(Math.max(y0,y1)).toFixed(1)}"
  width="${(a.sx(x1)-a.sx(x0)).toFixed(1)}" height="${Math.abs(a.sy(y0)-a.sy(y1)).toFixed(1)}" fill="${col}" opacity="${op==null?1:op}" rx="2"/>`);
/* a BER axis against the SNR in dB; the margin to the left of the axis holds the decade labels */
function berAx(o){
  const x0 = (o && o.xr) ? o.xr[0] : 0, x1 = (o && o.xr) ? o.xr[1] : 35;
  const mg = 0.1*(x1-x0), xr = [x0-mg, x1];
  const a = P.Axes(SZ(Object.assign({yr:[-6,0], xlabel:'\\text{SNR}\\;(\\text{dB})', ylabel:'P_b', xstep:10, yticksOverride:[-5,-3,-1], ytickfmt:v => ''}, o, {xr})));
  decTicks(a, xr[0] + (xr[1]-xr[0])*0.01, [-5,-3,-1]);
  a.xmin0 = x0; a.yfloor = ((o && o.yr) ? o.yr[0] : -6) + 0.3;
  return a;
}
const berTab = (a, arr, col, o) => { const f = tab(arr); return a.curve(d => { const v = f(d); return (v < a.yfloor || d < a.xmin0) ? NaN : v; }, Object.assign({color:col, width:2.4, n:350}, o)); };

/* ---- the scene shell: one figure, a few cards, some of them revealed in steps ---- */
const SMALLW = new Set(['a','an','the','of','in','on','at','to','and','or','for','with','by','vs','is','are','from']);
const hd = s => s.split(' ').map((w,i) => (i && SMALLW.has(w)) ? w : w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
function SL(o){
  const cards = o.cards.map(c => Array.isArray(c) ? {t:'reveal', at:c[0], items:[c[1]]} : c);
  const steps = o.steps != null ? o.steps : Math.max(0, ...o.cards.filter(Array.isArray).map(c => c[0]));
  const left = o.figs ? [{t:'grid', cols:1, gap:'10px', items:o.figs.map(([s,c]) => [{t:'fig', frame:true, svg:s, caption:c}])}]
                      : [{t:'fig', frame:true, grow:true, svg:o.fig, caption:o.cap}];
  return { id:o.id, module:'M4', nav:o.nav || o.title, title:o.title, objective:o.obj, keywords:o.kw, slide:true, steps,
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
const gallery = cfg => ({ id:cfg.id, module:'M4', nav:cfg.nav, title:cfg.title,
  objective:cfg.objective, keywords:cfg.keywords,
  budget:'a gallery of four everyday cases. Each figure is one example',
  slide:true, steps:cfg.notes.length-1, blocks:[
  {t:'eyebrow', text:cfg.eyebrow}, {t:'title', text:cfg.title},
  {t:'cols', ratio:'c-8-4', fill:true, left:[
    {t:'grid', cols:2, gap:'18px 22px', items:cfg.figs.map(([svg,cap]) => [{t:'fig', frame:true, svg, caption:cap}])}
  ], right:cfg.notes.map((n,i) => i ? {t:'reveal', at:i, items:[n]} : n)}
]});

/* ======================================================================
   Figures · 4.1 intersymbol interference and equalization
   ====================================================================== */

/* the opening: the error rate with and without the equalizer */
function figOpenEq(){
  const a = berAx({h:210, xr:[0,35]});
  berTab(a, EQC.bound, C.muted, {dash:'6 4', width:1.6}); berTab(a, EQC.none, C.err); berTab(a, EQC.zf, C.h); berTab(a, EQC.mmse, C.out);
  a.hline(-3, {color:C.muted, dash:'3 3', opacity:0.7});
  return a.svg();
}
/* the opening: the spectra of eight subcarriers, each a sinc centred on its own frequency */
function figOpenOfdm(){
  const a = P.Axes(SZ({h:210, xr:[-1,8], yr:[-0.35,1.1], xlabel:'f\\,T', ylabel:'', xstep:1, yticksOverride:[], ytickfmt:()=>''}));
  for(let k=0;k<8;k++) a.curve(f => sinc(f-k), {color:[C.in, C.mid][k%2], width:1.8, n:300});
  return a.svg();
}

/* 4.1 · three symbols + - + sent through the channel y[n] = a[n] + 0.6 a[n-1] */
function figEcho(){
  const a = P.Axes(SZ({xr:[-1,4], yr:[-1.9,1.9], xlabel:'t/T_s', ylabel:'\\text{amplitude}', xstep:1, yticksOverride:[-1,0,1]}));
  const A = [1,-1,1], s = t => A.reduce((v, x, k) => v + x*rc(t-k, 0.5), 0), r = t => s(t) + 0.6*s(t-1);
  a.hline(0, {color:C.muted, dash:'3 3', opacity:0.7});
  a.curve(s, {color:C.in, width:1.6, opacity:0.7, n:500}); a.curve(r, {color:C.out, width:2.8, n:500});
  [0,1,2].forEach(k => { a.poly([[k, A[k]],[k, r(k)]], {color:C.err, width:2, dash:'4 3'});
    a.point(k, A[k], {color:C.in, r:4.2}); a.point(k, r(k), {color:C.out, r:5}); });
  ['1.0','-0.4','0.4'].forEach((t, k) => a.note(k+0.12, r(k) + (k === 0 ? 0.3 : k === 1 ? 0.35 : -0.42), t, {tex:true, color:C.out, anchor:'start', fs:14}));
  return a.svg();
}
/* 4.1 · the four values the sample can take for a_n = +1, taps 1, 0.6, 0.3 */
function figSum(){
  const T3 = [1, 0.6, 0.3], cases = [[1,1],[1,-1],[-1,1],[-1,-1]];
  const a = P.Axes(SZ({xr:[0,4], yr:[-0.2,2.2], xlabel:'(a_{n-1},a_{n-2})', ylabel:'y[n]', xticksOverride:[0.5,1.5,2.5,3.5],
    xtickfmt:v => ['++','+-','-+','--'][Math.floor(v)], xstep:1, yticksOverride:[0,1,2]}));
  a.hline(1, {color:C.in, dash:'6 4', opacity:1});
  cases.forEach((c, i) => { const v = T3[0] + c[0]*T3[1] + c[1]*T3[2];
    bar(a, 0.15+i, 0.85+i, 0, v, i === 3 ? C.err : C.out, 0.85);
    a.note(0.5+i, v+0.12, v.toFixed(1), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a.svg();
}


/* 4.1 · the sampled model as a block diagram */
function figModel(){
  const it = [];
  it.push({t:'text', x:28, y:150, label:'a_k', tex:true, fs:16, color:C.in});
  it.push({t:'arrow', x1:50, y1:145, x2:86, y2:145, color:C.in});
  it.push({t:'box', x:86, y:112, w:100, h:66, label:'f(t)', tex:true, fs:16, color:C.h});
  it.push({t:'arrow', x1:186, y1:145, x2:222, y2:145, color:C.in});
  it.push({t:'sum', x:236, y:145});
  it.push({t:'arrow', x1:236, y1:84, x2:236, y2:131, color:C.muted});
  it.push({t:'text', x:236, y:70, label:'n(t)', tex:true, fs:15, color:C.muted});
  it.push({t:'arrow', x1:250, y1:145, x2:300, y2:145, color:C.out});
  it.push({t:'box', x:300, y:118, w:88, h:54, label:'T_s', tex:true, fs:16, color:C.mid});
  it.push({t:'arrow', x1:388, y1:145, x2:440, y2:145, color:C.out});
  it.push({t:'text', x:488, y:150, label:'y[n]', tex:true, fs:16, color:C.out});
  it.push({t:'text', x:136, y:205, label:'\\text{pulse, channel, filter}', tex:true, fs:13, color:C.muted});
  it.push({t:'text', x:344, y:205, label:'\\text{sampler}', tex:true, fs:13, color:C.muted});
  return P.blocks({w:560, h:260, items:it});
}
/* 4.1 · the received sample against the SNR when the ISI grows with the signal */
function figFloor(){
  const k = 0.45, a = P.Axes(SZ({xr:[0,40], yr:[-5,40], xlabel:'\\text{SNR}\\;(\\text{dB})', ylabel:'\\text{SINR}\\;(\\text{dB})', xstep:10, ystep:10, yticksOverride:[0,10,20,30,40]}));
  a.poly([[0,0],[40,40]], {color:C.muted, width:1.6, dash:'6 4'});
  a.curve(d => 10*LOG(lin(d)/(1 + k*lin(d))), {color:C.err, width:2.8, n:300});
  a.hline(10*LOG(1/k), {color:C.err, dash:'3 3', opacity:0.8});
  a.note(21, 10*LOG(1/k)+3.6, '3.5\\;\\text{dB}', {tex:true, color:C.err, anchor:'start'});
  a.note(30, 27, '\\text{no ISI}', {tex:true, color:C.muted, anchor:'start', fs:13});
  return a.svg();
}
/* 4.1 · symbol times of three links against the delay-spread bands of Chapter 2 (log scale, microseconds) */
function figRule(){
  const a = P.Axes(SZ({xr:[-2.2,2.2], yr:[0,4.4], xlabel:'\\text{time}\\;(\\mu\\text{s})', ylabel:'', xticksOverride:[-2,-1,0,1,2], xtickfmt:v => String(Math.pow(10,v)), yticksOverride:[], ytickfmt:()=>'', xstep:1}));
  [['\\text{indoor}',-2,0,C.in],['\\text{urban microcell}',0,1,C.h],['\\text{rural macrocell}',1,2,C.mid]].forEach(([t, lo, hi, col], i) => {
    a.rect(lo, 3.1, hi, 3.5, {fill:col, stroke:'none'}); a.note((lo+hi)/2, 3.95, t, {tex:true, color:C.ink, anchor:'middle', fs:12}); });
  a.note(-2.15, 2.7, '\\text{delay spread}', {tex:true, color:C.muted, anchor:'start', fs:13});
  [['\\text{GSM}', LOG(3.69), 2.4], ['5\\;\\text{Msym/s}', LOG(0.2), 1.6], ['20\\;\\text{Msym/s}', LOG(0.05), 0.8]].forEach(([t, x, y]) => {
    a.point(x, y, {color:C.out, r:5.5}); a.poly([[x-1, y],[x, y]], {color:C.out, width:1.2, dash:'3 3'});
    a.note(x+0.12, y+0.1, t, {tex:true, color:C.ink, anchor:'start', fs:13}); });
  a.note(-2.15, 0.25, '\\text{symbol time}', {tex:true, color:C.muted, anchor:'start', fs:13});
  return a.svg();
}
/* 4.1 · T / sigma of the six links of Example 1 on a log scale */
function figLinks(){
  const T = [3.6923e-6, 2e-7, 5e-8], sg = [50e-9, 1e-6];
  const a = P.Axes(SZ({xr:[0,6], yr:[-2.5,2.2], xlabel:'', ylabel:'T_s/\\sigma', xticksOverride:[0.5,1.5,2.5,3.5,4.5,5.5],
    xtickfmt:v => '', xstep:1, yticksOverride:[-1,0,1,2], ytickfmt:v => String(Math.pow(10,v))}));
  a.hline(1, {color:C.out, dash:'6 4', opacity:1}); a.hline(0, {color:C.err, dash:'6 4', opacity:1});
  const lab = ['74','3.7','4','0.2','1','0.05'];
  for(let i=0;i<6;i++){ const v = LOG(T[Math.floor(i/2)]/sg[i%2]);
    bar(a, 0.15+i, 0.85+i, 0, v, v >= 1-1e-9 ? C.out : v >= -1e-9 ? C.mid : C.err, 0.85);
    a.note(0.5+i, -2.2, ['G,O','G,C','5,O','5,C','20,O','20,C'][i], {tex:true, anchor:'middle', color:C.muted, fs:13}); a.note(0.5+i, v + (v >= 0 ? 0.18 : -0.3), lab[i], {tex:true, anchor:'middle', color:C.ink, fs:13}); }
  return a.svg();
}
/* the eye of a response c (symbol-spaced taps, decision tap D) with raised-cosine pulses; BPSK, no noise */
function figEye(c, D, o){
  o = o || {};
  const X0 = 2, Y0 = 3, a = P.Axes(SZ(Object.assign({xr:[X0-1, X0+1], yr:[Y0-2.1, Y0+2.1], xlabel:'t/T_s', ylabel:'', xstep:0.5, xticksOverride:[X0-1, X0-0.5, X0, X0+0.5, X0+1], xtickfmt:v => String(v-X0), yticksOverride:[Y0-2, Y0-1, Y0, Y0+1, Y0+2], ytickfmt:v => String(v-Y0)}, o.ax || {})));
  const pulse = t => c.reduce((v, x, m) => v + x*rc(t-(m-D), 0.5), 0), g = rng(o.seed || 7), u = urand(o.seed || 7);
  const sc = o.scale || 1;
  for(let n=0;n<70;n++){ const A = []; for(let k=-5;k<=5;k++) A.push(u() < 0.5 ? -1 : 1);
    const f = t => A.reduce((v, x, i) => v + x*pulse(t-(i-5)), 0)*sc;
    a.curve(t => f(t-X0)+Y0, {color:o.color || C.out, width:1.1, opacity:0.5, n:60}); }
  a.hline(Y0, {color:C.muted, dash:'3 3', opacity:0.7}); a.vline(X0, {color:C.muted, dash:'3 3', opacity:0.7});
  const op = eyeOf(c, D)*Math.abs(c[D])*sc;
  if(op > 0 && o.mark !== false){ a.poly([[X0+0.12, Y0-op],[X0+0.12, Y0+op]], {color:C.err, width:3}); }
  return a.svg();
}
const figEyeBefore = () => figEye(HX, 1, {scale:1.0, ax:{h:250}});
/* 4.1 · the worst-case sample of the example channel, taken apart */
function figWaterfall(){
  const a = P.Axes(SZ({xr:[0,4], yr:[-0.16,1], xlabel:'', ylabel:'\\text{amplitude}', xticksOverride:[0.5,1.5,2.5,3.5], xtickfmt:v => '', xstep:1, yticksOverride:[0.2,0.4,0.6,0.8,1]}));
  ['h_0','h_1','h_2','\\text{worst}'].forEach((t, i) => a.note(0.5+i, -0.09, t, {tex:true, color:C.muted, anchor:'middle', fs:13}));
  const h = HX, m = h[1], o1 = h[0], o2 = h[2];
  bar(a, 0.15, 0.85, 0, o1, C.err, 0.85); bar(a, 1.15, 1.85, 0, m, C.out, 0.85); bar(a, 2.15, 2.85, 0, o2, C.err, 0.85);
  bar(a, 3.15, 3.85, 0, m-o1-o2, C.mid, 0.85);
  [o1, m, o2, m-o1-o2].forEach((v, i) => a.note(0.5+i, v+0.04, v.toFixed(3), {tex:true, anchor:'middle', color:C.ink, fs:13}));
  return a.svg();
}
/* 4.1 · the equalizer in the receiver chain */
function figIdea(){
  const it = [];
  it.push({t:'text', x:30, y:150, label:'a_n', tex:true, fs:16, color:C.in});
  it.push({t:'arrow', x1:52, y1:145, x2:88, y2:145, color:C.in});
  it.push({t:'box', x:88, y:114, w:96, h:62, label:'h', tex:true, fs:17, color:C.h});
  it.push({t:'arrow', x1:184, y1:145, x2:222, y2:145, color:C.in});
  it.push({t:'sum', x:236, y:145}); it.push({t:'arrow', x1:236, y1:88, x2:236, y2:131, color:C.muted});
  it.push({t:'text', x:236, y:74, label:'v[n]', tex:true, fs:15, color:C.muted});
  it.push({t:'arrow', x1:250, y1:145, x2:296, y2:145, color:C.out});
  it.push({t:'box', x:296, y:114, w:96, h:62, label:'g', tex:true, fs:17, color:C.h});
  it.push({t:'arrow', x1:392, y1:145, x2:430, y2:145, color:C.out});
  it.push({t:'box', x:430, y:122, w:84, h:46, label:'\\text{decide}', tex:true, fs:13, color:C.mid});
  it.push({t:'text', x:136, y:208, label:'\\text{channel}', tex:true, fs:13, color:C.muted});
  it.push({t:'text', x:344, y:208, label:'\\text{equalizer}', tex:true, fs:13, color:C.muted});
  it.push({t:'text', x:264, y:100, label:'y[n]', tex:true, fs:14, color:C.out});
  it.push({t:'text', x:410, y:122, label:'z[n]', tex:true, fs:14, color:C.out});
  return P.blocks({w:560, h:260, items:it});
}
/* 4.1 · the channel, its inverse and their sum, in dB */
function figInverse(){
  const a = P.Axes(SZ({xr:[0,PI], yr:[-30,30], xlabel:'\\omega\\;(\\text{rad})', ylabel:'\\text{gain}\\;(\\text{dB})', xstep:1, ystep:10, yticksOverride:[-20,0,20]}));
  a.hline(0, {color:C.muted, dash:'3 3', opacity:0.7});
  a.curve(w => gdb(HX, w), {color:C.h, width:2.8, n:300});
  a.curve(w => -gdb(HX, w), {color:C.err, width:2.4, n:300});
  a.curve(w => 0, {color:C.out, width:2.4, n:10, dash:'6 4'});
  a.note(0.1, gdb(HX,0.1)+4.5, 'H', {tex:true, color:C.h, anchor:'start'}); a.note(0.05, -gdb(HX,0.05)-6.2, '1/H', {tex:true, color:C.err, anchor:'start'});
  return a.svg();
}
/* 4.1 · the zero-forcing taps */
function figZfTaps(){
  const g = EQ_ZF.g, a = P.Axes(SZ({xr:[6.5,24.5], yr:[-3.2,3.2], xlabel:'i', ylabel:'g_i', xstep:2, yticksOverride:[-2,0,2]}));
  a.stem(g.map((v, i) => [i, v]), {color:C.h});
  return a.svg();
}
/* 4.1 · a combined response c = g * h as stems */
function figCombined(){
  const c = conv(EQ_ZF.g, HX), a = P.Axes(SZ({xr:[9.5,22.5], yr:[-0.3,1.2], xlabel:'k', ylabel:'c_k', xstep:2, yticksOverride:[0,0.5,1]}));
  a.stem(c.map((v, i) => [i, v]), {color:C.out});
  return a.svg();
}
/* 4.1 · the error rates of the three receivers */
function figBerThree(o){
  const a = berAx({xr:[0,35]});
  berTab(a, EQC.bound, C.muted, {dash:'6 4', width:1.6}); berTab(a, EQC.none, C.err); berTab(a, EQC.zf, C.h); berTab(a, EQC.mmse, C.out);
  a.hline(-3, {color:C.muted, dash:'3 3', opacity:0.7});
  if(o && o.read){ [[26.95,C.err],[18.99,C.h],[16.99,C.out],[6.79,C.muted]].forEach(([x, col]) => a.point(x, -3, {color:col, r:4.5})); }
  a.note(1, -4.6, '\\text{no ISI}', {tex:true, color:C.muted, anchor:'start', fs:12});
  a.note(Math.min(EQC.none.findIndex(v => LOG(v) <= -1.8)+1.2, 33), -1.8, '\\text{none}', {tex:true, color:C.err, anchor:'start', fs:12});
  a.note(21, -3.9, '\\text{ZF}', {tex:true, color:C.h, anchor:'start', fs:12});
  a.note(13.4, -5.1, '\\text{MMSE}', {tex:true, color:C.out, anchor:'start', fs:12});
  return a.svg();
}
/* 4.1 · MMSE gain curves at 10 and 20 dB against the ZF gain */
function figMmseGain(){
  const a = P.Axes(SZ({xr:[0,PI], yr:[-30,30], xlabel:'\\omega\\;(\\text{rad})', ylabel:'\\text{gain}\\;(\\text{dB})', xstep:1, ystep:10, yticksOverride:[-20,0,20]}));
  const m10 = design(HX, lin(10)).g, m20 = design(HX, lin(20)).g;
  a.hline(0, {color:C.muted, dash:'3 3', opacity:0.7});
  a.curve(w => gdb(EQ_ZF.g, w), {color:C.h, width:2.6, n:300});
  a.curve(w => gdb(m20, w), {color:C.out, width:2.6, n:300});
  a.curve(w => gdb(m10, w), {color:C.mid, width:2.2, n:300, dash:'6 4'});
  a.note(2.85, gdb(EQ_ZF.g, 2.85)+4, '\\text{ZF}', {tex:true, color:C.h, anchor:'start'}); a.note(2.85, gdb(m20, 2.85)-5, '20\\;\\text{dB}', {tex:true, color:C.out, anchor:'start', fs:13}); a.note(2.4, -11, '10\\;\\text{dB}', {tex:true, color:C.mid, anchor:'start', fs:13});
  return a.svg();
}
/* 4.1 · the noise gain of the three equalizers, in dB */
function figNoiseGain(){
  const vals = [sum2(EQ_ZF.g), sum2(design(HX, lin(20)).g), sum2(design(HX, lin(10)).g)];
  const a = P.Axes(SZ({xr:[0,3], yr:[0,14], xlabel:'', ylabel:'\\text{noise power gain}\\;(\\text{dB})', xticksOverride:[0.5,1.5,2.5], xtickfmt:v => ['ZF','MMSE 20','MMSE 10'][Math.floor(v)], xstep:1, ystep:4, yticksOverride:[4,8,12]}));
  vals.forEach((v, i) => { const d = dbOf(v); bar(a, 0.2+i, 0.8+i, 0, d, [C.h, C.out, C.mid][i], 0.85); a.note(0.5+i, d+0.6, d.toFixed(1), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a.svg();
}
/* 4.1 · the single-tap MMSE shrink, g against the SNR */
function figShrink(){
  const a = P.Axes(SZ({xr:[-10,30], yr:[0,1.1], xlabel:'\\text{SNR}\\;(\\text{dB})', ylabel:'g', xstep:10, yticksOverride:[0.5,1]}));
  a.hline(1, {color:C.h, dash:'6 4', opacity:1});
  a.curve(d => { const s2 = 1/(2*lin(d)); return 1/(1+s2); }, {color:C.out, width:2.8, n:300});
  a.point(10, 1/1.05, {color:C.out, r:5}); a.note(11, 0.8, '0.952', {tex:true, color:C.out, anchor:'start'});
  return a.svg();
}
/* 4.1 · the GSM normal burst */
function figBurst(){
  const parts = [[3,'\\text{tail}',C.muted],[57,'\\text{data}',C.in],[1,'',C.mid],[26,'\\text{training}',C.out],[1,'',C.mid],[57,'\\text{data}',C.in],[3,'\\text{tail}',C.muted],[8.25,'\\text{guard}',C.muted]];
  const tot = 156.25, a = P.Axes(SZ({h:230, xr:[0,tot], yr:[0,2], xlabel:'\\text{bit periods}', ylabel:'', xstep:50, yticksOverride:[], ytickfmt:()=>''}));
  let x = 0; parts.forEach(([w, t, col]) => { bar(a, x+0.4, x+w-0.4, 0.5, 1.5, col, 0.8); if(t && w > 5) a.note(x+w/2, 1.7, t, {tex:true, anchor:'middle', color:C.ink, fs:12}); x += w; });
  a.note(70, 0.2, '148\\;\\text{bits}', {tex:true, color:C.muted, anchor:'middle', fs:13});
  return a.svg();
}
/* 4.1 · the memory of the channel in symbols, against the symbol rate */
function figSpan(){
  const a = P.Axes(SZ({xr:[0,4], yr:[0,3], xlabel:'', ylabel:'\\text{symbols spanned}', xticksOverride:[0.5,1.5,2.5,3.5], xtickfmt:v => ['GSM','5','20','100'][Math.floor(v)], xstep:1, yticksOverride:[0,1,2,3], ytickfmt:v => String(Math.pow(10,v))}));
  [2,25,100,500].forEach((n, i) => { const v = LOG(n); bar(a, 0.15+i, 0.85+i, 0, v, C.err, 0.85); a.note(0.5+i, v+0.12, String(n), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a.svg();
}
/* 4.1 · gallery: the error rate of the three receivers at 20 dB */
function figAt20(){
  const v = [EQC.none[20], EQC.zf[20], EQC.mmse[20]], a = P.Axes(SZ({xr:[-0.45,3], yr:[-5.4,0], xlabel:'', ylabel:'P_b', xticksOverride:[0.5,1.5,2.5], xtickfmt:x => ['none','ZF','MMSE'][Math.floor(x)], xstep:1, yticksOverride:[-4,-2], ytickfmt:x => ''}));
  decTicks(a, -0.42, [-4,-2]);
  const lab = ['2.9\\times10^{-2}','2.6\\times10^{-4}','3.3\\times10^{-5}'];
  v.forEach((x, i) => { const y = LOG(x); bar(a, 0.2+i, 0.8+i, -5.4, y, [C.err, C.h, C.out][i], 0.85); a.note(0.5+i, y+0.3, lab[i], {tex:true, anchor:'middle', color:C.ink, fs:12}); });
  return a.svg();
}

/* ======================================================================
   Figures · 4.2 OFDM
   ====================================================================== */
const chan2 = w => { const re = 1 + 0.7*Math.cos(2*w), im = -0.7*Math.sin(2*w); return SQ(re*re + im*im); };
/* 4.2 · a wide band cut into 24 narrow ones, over the response of a two-path channel */
function figSplit(){
  const a = P.Axes(SZ({xr:[0,24], yr:[0,2], xlabel:'\\text{subcarrier}\\;k', ylabel:'|H|', xstep:6, yticksOverride:[0.5,1,1.5]}));
  for(let k=0;k<24;k++) bar(a, k+0.1, k+0.9, 0, chan2(PI*(k+0.5)/24), [C.in, C.mid][k%2], 0.8);
  a.curve(x => chan2(PI*x/24), {color:C.h, width:2.8, n:300});
  return a.svg();
}
/* 4.2 · five subcarrier spectra; at spacing 1/T the others are zero at each peak */
function figSubSpec(){
  const a = P.Axes(SZ({xr:[-1,5], yr:[-0.35,1.15], xlabel:'f\\,T', ylabel:'S_k(f)/T', xstep:1, yticksOverride:[0,0.5,1]}));
  for(let k=0;k<5;k++) a.curve(f => sinc(f-k), {color:k === 2 ? C.err : [C.in, C.mid][k%2], width:k === 2 ? 2.8 : 1.8, n:400});
  [0,1,3,4].forEach(k => a.point(k, 0, {color:C.out, r:4.4}));
  a.point(2, 1, {color:C.err, r:5});
  return a.svg();
}
/* 4.2 · the overlap between two subcarriers against their spacing */
function figSpacingDet(){
  const a = P.Axes(SZ({xr:[0,3], yr:[0,1.05], xlabel:'\\Delta f\\,T', ylabel:'|I|/T', xstep:1, yticksOverride:[0.5,1]}));
  a.curve(x => Math.abs(sinc(x)), {color:C.mid, width:2.8, n:500});
  [1,2,3].forEach(x => a.point(x, 0, {color:C.out, r:5}));
  a.note(1.06, 0.5, '\\Delta f=1/T', {tex:true, color:C.out, anchor:'start', fs:13});
  return a.svg();
}
/* 4.2 · four subcarriers with a whole number of cycles in T */
function figCycles(){
  const a = P.Axes(SZ({xr:[0,1.14], yr:[-5.6,1.4], xlabel:'t/T', ylabel:'', xstep:0.25, yticksOverride:[], ytickfmt:()=>''}));
  for(let k=1;k<=4;k++){ const off = -(k-1)*1.35; a.poly([[0, off],[1, off]], {color:C.muted, dash:'2 3', opacity:0.5});
    a.poly(Array.from({length:401}, (_, i) => [i/400, off + Math.cos(2*PI*k*i/400)]), {color:[C.in, C.mid, C.h, C.out][k-1], width:2.2});
    a.note(1.03, off, 'k='+k, {tex:true, color:C.muted, anchor:'start', fs:12}); }
  return a.svg();
}
/* 4.2 · the Wi-Fi subcarriers: 64 slots, 52 used, 4 of them pilots */
function figWifi(){
  const a = P.Axes(SZ({xr:[-32,32], yr:[0,1.5], xlabel:'\\text{subcarrier index}', ylabel:'', xstep:8, yticksOverride:[], ytickfmt:()=>''}));
  for(let k=-32;k<32;k++){ const used = Math.abs(k) >= 1 && Math.abs(k) <= 26, pil = [7,21].includes(Math.abs(k));
    if(used) bar(a, k+0.12, k+0.88, 0, 1, pil ? C.mid : C.in, 0.85); else bar(a, k+0.12, k+0.88, 0, 0.1, C.muted, 0.5); }
  a.note(-14, 1.3, '48\\;\\text{data}+4\\;\\text{pilots}', {tex:true, color:C.ink, anchor:'middle', fs:13});
  return a.svg();
}
/* 4.2 · transmitter and receiver chain */
function figTxRx(){
  const it = [], bx = (x, y, l, col, w) => it.push({t:'box', x, y, w:w || 82, h:48, label:l, tex:true, fs:12, color:col});
  bx(18, 40, '\\text{map}', C.in); bx(114, 40, '\\text{IFFT}', C.mid); bx(210, 40, '\\text{add CP}', C.mid); bx(306, 40, 'h', C.h, 60);
  bx(18, 170, '\\text{drop CP}', C.mid); bx(114, 170, '\\text{FFT}', C.mid); bx(210, 170, '\\div H[k]', C.out); bx(306, 170, '\\text{decide}', C.out);
  [[100,64,114,64],[196,64,210,64],[292,64,306,64],[100,194,114,194],[196,194,210,194],[292,194,306,194]].forEach(([x1,y1,x2,y2]) => it.push({t:'arrow', x1:x1, y1:y1, x2:x2, y2:y2, color:C.muted}));
  it.push({t:'arrow', x1:336, y1:88, x2:336, y2:150, color:C.h}); it.push({t:'arrow', x1:336, y1:150, x2:59, y2:150, color:C.h, noHead:true});
  it.push({t:'arrow', x1:59, y1:150, x2:59, y2:170, color:C.h});
  it.push({t:'text', x:110, y:22, label:'X[k]\\to x[n]', tex:true, fs:13, color:C.in}); it.push({t:'text', x:110, y:256, label:'y[n]\\to Y[k]', tex:true, fs:13, color:C.out});
  return P.blocks({w:560, h:280, items:it});
}
/* 4.2 · eight phasors that add to zero */
function figPhasors(){
  const a = P.Axes(SZ({xr:[-1.4,1.4], yr:[-1.4,1.4], xlabel:'\\operatorname{Re}', ylabel:'\\operatorname{Im}', xstep:1, ystep:1, yticksOverride:[-1,0,1], xticksOverride:[-1,0,1]}));
  a.curve(t => 0, {color:C.muted, n:2});
  const pts = []; for(let i=0;i<=200;i++){ const t = 2*PI*i/200; pts.push([Math.cos(t), Math.sin(t)]); } a.poly(pts, {color:C.muted, width:1, dash:'3 3'});
  for(let n=0;n<8;n++) a.point(Math.cos(2*PI*n/8), Math.sin(2*PI*n/8), {color:C.mid, r:5});
  a.point(0, 0, {color:C.out, r:6});
  return a.svg();
}
/* 4.2 · multiplications of the direct sum and of the FFT */
function figFft(){
  const ns = [64,256,1024,4096], a = P.Axes(SZ({xr:[-0.5,4], yr:[1,8], xlabel:'N', ylabel:'\\text{multiplications}', xticksOverride:[0.5,1.5,2.5,3.5], xtickfmt:v => String(ns[Math.floor(v)]), xstep:1, yticksOverride:[2,4,6], ytickfmt:v => ''}));
  decTicks(a, -0.46, [2,4,6]);
  ns.forEach((n, i) => { const d = LOG(n*n), f = LOG(n/2*Math.log2(n));
    bar(a, 0.1+i, 0.5+i, 1, d, C.err, 0.85); bar(a, 0.5+i, 0.9+i, 1, f, C.out, 0.85);
    a.note(0.7+i, d+0.2, (n*n/(n/2*Math.log2(n))).toFixed(0)+'\\times', {tex:true, anchor:'middle', color:C.ink, fs:12}); });
  return a.svg();
}
/* 4.2 · two OFDM symbols with the echo of the first reaching into the second */
function figEchoOfdm(){
  const a = P.Axes(SZ({h:300, xr:[0,2.6], yr:[0,3], xlabel:'t/T', ylabel:'', xstep:0.5, yticksOverride:[], ytickfmt:()=>''}));
  bar(a, 0.05, 1.05, 1.9, 2.6, C.in, 0.85); bar(a, 1.1, 2.1, 1.9, 2.6, C.in, 0.55);
  a.note(0.55, 2.8, 'n', {tex:true, color:C.ink, anchor:'middle'}); a.note(1.6, 2.8, 'n+1', {tex:true, color:C.ink, anchor:'middle'});
  bar(a, 0.25, 1.25, 0.7, 1.4, C.err, 0.55); a.note(0.75, 0.4, '\\text{echo of }n', {tex:true, color:C.ink, anchor:'middle', fs:13});
  a.poly([[1.1,0.3],[1.1,2.9]], {color:C.muted, width:1.4, dash:'3 3'});
  a.note(1.14, 1.65, '\\text{overlap}', {tex:true, color:C.err, anchor:'start', fs:13});
  return a.svg();
}
/* 4.2 · a symbol with its cyclic prefix; the prefix is a copy of the tail */
function figCp(win){
  const a = P.Axes(SZ({h:300, xr:[0,1.5], yr:[0,3], xlabel:'t/T', ylabel:'', xstep:0.25, yticksOverride:[], ytickfmt:()=>''}));
  const tc = 0.25;
  bar(a, 0.02, tc-0.01, 1.7, 2.5, C.out, 0.85); bar(a, tc+0.01, 1.25, 1.7, 2.5, C.in, 0.7); bar(a, 1.25-tc+0.01, 1.248, 1.7, 2.5, C.out, 0.85);
  a.note(tc/2, 2.9, '\\text{prefix}', {tex:true, color:C.out, anchor:'middle', fs:13}); a.note(0.75, 2.9, '\\text{useful part, length }T', {tex:true, color:C.ink, anchor:'middle', fs:13});
  a.poly([[1.125, 1.6],[0.125, 1.6]], {color:C.out, width:1.6, dash:'4 3'}); a.note(0.63, 1.2, '\\text{copy of the tail}', {tex:true, color:C.out, anchor:'middle', fs:13});
  if(win){ a.rect(tc, 0.2, 1.25, 0.8, {fill:C.dec.out}); a.note(0.75, 0.42, '\\text{receiver window}', {tex:true, color:C.ink, anchor:'middle', fs:13}); }
  return a.svg();
}
/* 4.2 · constellation of the equalized subcarriers: 16-QAM through the example channel, before and after the one-tap division */
const HK = k => { const w = 2*PI*k/64; return [1 + 0.6*Math.cos(3*w) + 0.3*Math.cos(7*w), -(0.6*Math.sin(3*w) + 0.3*Math.sin(7*w))]; };
function figOneTap(after){
  const a = P.Axes(SZ({h:190, xr:[-2.6,2.6], yr:[-2.6,2.6], xlabel:'I', ylabel:'Q', xstep:1, ystep:1, xticksOverride:[-2,0,2], yticksOverride:[-2,0,2]}));
  const u = urand(11), g = rng(12), L = [-3,-1,1,3];
  for(let s=0;s<8;s++) for(let k=0;k<64;k++){
    const x = [L[Math.floor(4*u())]/SQ(10), L[Math.floor(4*u())]/SQ(10)], h = HK(k);
    const y = [h[0]*x[0] - h[1]*x[1] + 0.03*g(), h[0]*x[1] + h[1]*x[0] + 0.03*g()];
    let p = y; if(after){ const d = h[0]*h[0] + h[1]*h[1]; p = [(y[0]*h[0] + y[1]*h[1])/d, (y[1]*h[0] - y[0]*h[1])/d]; }
    a.point(p[0], p[1], {r:1.8, color:after ? C.out : C.mid, ringw:0}); }
  return a.svg();
}
/* 4.2 · the prefix overhead against the prefix length, for T = 66.7 microseconds */
function figOverhead(){
  const T = 66.667, a = P.Axes(SZ({xr:[0,20], yr:[0,26], xlabel:'T_{cp}\\;(\\mu\\text{s})', ylabel:'\\text{overhead}\\;(\\%)', xstep:5, ystep:10, yticksOverride:[10,20]}));
  a.curve(x => 100*x/(T+x), {color:C.mid, width:2.8, n:300});
  [[4.6875,'6.6\\%'],[16.667,'20\\%']].forEach(([x, t]) => { a.point(x, 100*x/(T+x), {color:C.out, r:5}); a.note(x+0.4, 100*x/(T+x)-2.6, t, {tex:true, color:C.out, anchor:'start'}); });
  return a.svg();
}
/* 4.2 · pilots in the time-frequency grid (schematic) */
function figPilots(){
  const a = P.Axes(SZ({xr:[0,8], yr:[0,13], xlabel:'\\text{symbol}', ylabel:'\\text{subcarrier}', xstep:2, ystep:4, yticksOverride:[0,6,12]}));
  for(let s=0;s<8;s++) for(let k=0;k<13;k++){ const pil = (s%4 === 0 && (k+ (s === 4 ? 3 : 0)) % 6 === 0);
    a.point(s+0.5, k+0.5, {r:pil ? 5.5 : 2.2, color:pil ? C.err : C.muted, ringw:pil ? 1.4 : 0}); }
  return a.svg();
}
/* 4.2 · probability that the peak-to-average power ratio exceeds a level */
function figPapr(){
  const a = P.Axes(SZ({xr:[2,14], yr:[-4.4,-0.03], xlabel:'\\text{PAPR level}\\;(\\text{dB})', ylabel:'P', xstep:4, zeroAxes:false, yticksOverride:[-3,-2,-1], ytickfmt:()=>''}));
  decTicks(a, 2.1, [-3,-2]); a.note(2.1, -0.7, '10^{-1}', {tex:true, color:C.muted, anchor:'start'});
  [[16,C.in],[64,C.out],[256,C.err]].forEach(([N, col]) => a.curve(d => { const p = 1 - Math.pow(1 - EXP(-lin(d)), N); return p < 4e-5 ? NaN : LOG(p); }, {color:col, width:2.6, n:400}));
  a.hline(-3, {color:C.muted, dash:'3 3', opacity:0.7});
  [[16,C.in],[64,C.out],[256,C.err]].forEach(([N, col], i) => { a.poly([[11.1, -1.1-0.75*i],[11.8, -1.1-0.75*i]], {color:col, width:2.6}); a.note(12.0, -1.1-0.75*i, 'N='+N, {tex:true, color:col, anchor:'start', fs:12}); });
  return a.svg();
}
/* 4.2 · the share of the signal that leaks into other subcarriers against the frequency offset */
function figIci(){
  const a = P.Axes(SZ({xr:[0,0.3], yr:[-4,0], xlabel:'\\delta=\\Delta f_{\\text{off}}/\\Delta f', ylabel:'\\text{leakage}', xstep:0.1, yticksOverride:[-3,-2,-1], ytickfmt:()=>''}));
  decTicks(a, 0.003, [-3,-2]); a.note(0.003, -1+0.3, '10^{-1}', {tex:true, color:C.muted, anchor:'start'});
  a.curve(d => LOG(Math.max(1 - sinc(d)*sinc(d), 1e-9)), {color:C.err, width:2.8, n:300});
  a.point(0.0519, LOG(1 - sinc(0.0519)*sinc(0.0519)), {color:C.out, r:5});
  return a.svg();
}
/* 4.2 · the LTE resource grid: 12 subcarriers by 14 symbols (two slots) */
function figLteGrid(){
  const a = P.Axes(SZ({xr:[0,14], yr:[0,14], xlabel:'\\text{OFDM symbol}', ylabel:'\\text{subcarrier}', xstep:7, ystep:4, yticksOverride:[0,6,12], xticksOverride:[0,7,14]}));
  a.rect(0, 0, 7, 12, {fill:C.dec.in, stroke:C.in, width:2});
  for(let s=0;s<14;s++) for(let k=0;k<12;k++) a.point(s+0.5, k+0.5, {r:2.4, color:s < 7 ? C.in : C.muted, ringw:0});
  a.note(3.5, 13.2, '1\\;\\text{resource block}', {tex:true, color:C.in, anchor:'middle', fs:13});
  return a.svg();
}
/* 4.2 · the seven symbols of an LTE slot with the two prefix lengths */
function figSlot(){
  const Ts = 1/30.72, a = P.Axes(SZ({h:300, xr:[0,500], yr:[0,3.4], xlabel:'t\\;(\\mu\\text{s})', ylabel:'', xstep:100, yticksOverride:[], ytickfmt:()=>''}));
  let x = 0; for(let s=0;s<7;s++){ const cp = (s === 0 ? 160 : 144)*Ts, T = 2048*Ts;
    bar(a, x, x+cp, 2.1, 3.1, C.out, 0.85); bar(a, x+cp, x+cp+T, 2.1, 3.1, C.in, 0.7); x += cp+T; }
  a.note(250, 3.3, '\\text{normal prefix: 7 symbols}', {tex:true, color:C.ink, anchor:'middle', fs:13});
  x = 0; for(let s=0;s<6;s++){ const cp = 512*Ts, T = 2048*Ts;
    bar(a, x, x+cp, 0.6, 1.6, C.out, 0.85); bar(a, x+cp, x+cp+T, 0.6, 1.6, C.in, 0.7); x += cp+T; }
  a.note(250, 0.2, '\\text{extended prefix: 6 symbols}', {tex:true, color:C.ink, anchor:'middle', fs:13});
  return a.svg();
}
/* 4.2 · NR: the symbol time with prefix for four spacings */
function figNr(){
  const mu = [0,1,2,3], v = mu.map(m => 1e6/(15e3*Math.pow(2,m)) + 144/30.72/Math.pow(2,m));
  const a = P.Axes(SZ({xr:[0,4], yr:[0,80], xlabel:'\\Delta f\\;(\\text{kHz})', ylabel:'\\text{symbol with prefix}\\;(\\mu\\text{s})', xticksOverride:[0.5,1.5,2.5,3.5], xtickfmt:x => String(15*Math.pow(2,Math.floor(x))), xstep:1, ystep:20, yticksOverride:[20,40,60]}));
  v.forEach((y, i) => { bar(a, 0.15+i, 0.85+i, 0, y, C.in, 0.85); a.note(0.5+i, y+3, y.toFixed(1), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a.svg();
}
/* 4.2 · the prefix and the Doppler share for four spacings */
function figNrCp(o){
  const a = P.Axes(SZ(Object.assign({xr:[0,4], yr:[0,5.5], xlabel:'\\Delta f\\;(\\text{kHz})', ylabel:'T_{cp}\\;(\\mu\\text{s})', xticksOverride:[0.5,1.5,2.5,3.5], xtickfmt:x => String(15*Math.pow(2,Math.floor(x))), xstep:1, ystep:2, yticksOverride:[1,2,3,4,5]}, o)));
  [0,1,2,3].forEach(i => { const y = 144/30.72/Math.pow(2,i); bar(a, 0.15+i, 0.85+i, 0, y, C.out, 0.85); a.note(0.5+i, y+0.25, y.toFixed(2), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  a.hline(0.3, {color:C.err, dash:'6 4', opacity:1});
  return a.svg();
}
function figNrDop(o){
  const a = P.Axes(SZ(Object.assign({xr:[0,4], yr:[0,25], xlabel:'\\Delta f\\;(\\text{kHz})', ylabel:'f_D/\\Delta f\\;(\\%)', xticksOverride:[0.5,1.5,2.5,3.5], xtickfmt:x => String(15*Math.pow(2,Math.floor(x))), xstep:1, ystep:10, yticksOverride:[10,20]}, o)));
  [0,1,2,3].forEach(i => { const y = 100*3111/(15e3*Math.pow(2,i)); bar(a, 0.15+i, 0.85+i, 0, y, C.mid, 0.85); a.note(0.5+i, y+1.3, y.toFixed(1), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a.svg();
}
/* 4.3 · the chapter in two rows of boxes */
function figChain(){
  const it = [], bx = [['ISI','echoes overlap',C.err],['Equalizer','ZF or MMSE',C.h],['OFDM','slow carriers',C.mid],['Prefix','one division',C.out]];
  bx.forEach((b, i) => { const x = 20 + i*135;
    it.push({t:'box', x, y:130, w:112, h:60, label:b[0]+'\n'+b[1], fs:14, color:b[2]});
    if(i < 3) it.push({t:'arrow', x1:x+112, y1:160, x2:x+135, y2:160, color:C.muted}); });
  it.push({t:'text', x:280, y:100, label:'two ways to meet the echoes', fs:15, color:C.muted});
  return P.blocks({w:560, h:300, items:it});
}


const SC = [

/* ---------------------------------------------------------------- 4.0 ---- */
{ id:'m4-open', module:'M4', nav:'Chapter 4 opening', title:'Equalization and OFDM',
  objective:'See how symbols that are short against the delay spread suffer ISI, and how an equalizer or OFDM removes it.',
  keywords:'chapter 4 overview equalization ofdm intersymbol interference zero-forcing mmse cyclic prefix subcarriers fft lte wi-fi 5g nr',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 4 · Equalization and OFDM'},
  {t:'title', level:1, text:'Equalization and OFDM'},
  {t:'lede', text:'Chapter 2 showed that echoes spread a symbol in time. This chapter shows the two cures: undo the echoes with a filter, or send many slow carriers that the echoes cannot harm.'},
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
      {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">On the example channel, BPSK needs $27$ dB for $10^{-3}$ with no equalizer. A zero-forcing equalizer needs $19$ dB and an MMSE equalizer $17$ dB.</span>'},
      {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">OFDM sends $N$ slow subcarriers. A cyclic prefix longer than the echoes makes each one need a single division.</span>'}
    ]}
  ], right:[
    {t:'grid', cols:1, gap:'10px', items:[
      [{t:'fig', svg:figOpenEq}],
      [{t:'fig', svg:figOpenOfdm}]
    ]}
  ]}
]},

/* ---------------------------------------------------------------- 4.1 ---- */
SL({ id:'m4-echo', title:'Echoes overlapping the next symbol',
  obj:'Show how an echo one symbol late adds the previous symbol to each received sample.',
  kw:'intersymbol interference isi echo one symbol late 0.6 samples pulses overlap sampling instants',
  fig:figEcho, cap:'Symbols $+1,-1,+1$ (cyan) and what arrives with an echo of $0.6$ one symbol late (green). The red dashes are the ISI at the sampling instants.',
  cards:[
    def('Intersymbol interference', 'An echo arrives one symbol time after the direct signal, so it falls on the next symbol. This overlap is <b>intersymbol interference</b>, written ISI.'),
    [1, eq('Sample at the receiver', 'y[n]=a_n+0.6\\,a_{n-1}',
      'Here $a_n$ is the symbol sent at time $n$. The echo is $0.6$ times as strong and one symbol late. The samples are $1.0$, $-0.4$ and $0.4$.')],
    [1, warn('The frequency view', 'An echo makes the channel frequency-selective, as in Chapter 2. ISI is the time-domain face of the same fact.')],
    [2, gv('Symbols $+1,-1,+1$ are sent. The echo is $0.6$ and one symbol late.', 'The second sample is', 'm4-echo', ['$-0.4$','$-1$','$-1.6$'], 0, '$a_1+0.6\\,a_0=-1+0.6=-0.4$.')]
  ]}),

SL({ id:'m4-sum', title:'Each sample is a sum',
  obj:'Write the sample as the symbol plus ISI terms and find its four possible values for three channel taps.',
  kw:'sample sum isi terms channel taps 1 0.6 0.3 worst case eye opening 0.1 1.9 1.3 0.7',
  fig:figSum, cap:'The sample $y[n]$ when $a_n=+1$, for the four patterns of the two earlier symbols. The dashed line is the interference-free value $1$.',
  cards:[
    def('Channel taps', 'A channel with three symbol-spaced <b>taps</b> $h_0,h_1,h_2$ gives each sample three contributions: the symbol itself and two earlier symbols.'),
    [1, eq('Sample with ISI', 'y[n]=h_0\\,a_n+\\underbrace{h_1\\,a_{n-1}+h_2\\,a_{n-2}}_{\\text{ISI}}',
      'Take $h=(1,\\,0.6,\\,0.3)$ and $a_n=+1$. The ISI is $\\pm0.6\\pm0.3$, so $y[n]$ is $1.9$, $1.3$, $0.7$ or $0.1$.')],
    [1, warn('Worst case', 'Both earlier symbols are $-1$. The sample falls to $1-0.6-0.3=0.1$, close to the decision threshold at $0$.')],
    [2, gv('The taps are $(1,\\,0.6,\\,0.3)$ and $a_n=+1$.', 'The smallest sample is', 'm4-sum', ['$0.1$','$0.7$','$-0.9$'], 0, '$1-0.6-0.3=0.1$.')]
  ]}),

SL({ id:'m4-model', title:'The sampled model',
  obj:'Derive the sampled output as the symbol times the main tap plus a sum of earlier and later symbols.',
  kw:'sampled model composite response f[n] pulse shaping channel matched filter sampler isi term noise sample derivation',
  fig:figModel, cap:'The pulse, the channel and the receive filter act as one response $f(t)$. The sampler reads it once per symbol time $T_s$.',
  cards:[
    eq('Step 1 · Received signal', 'r(t)=\\sum_k a_k\\,f(t-kT_s)+n(t)',
      'Every symbol $a_k$ sends its own copy of $f(t)$, delayed by $kT_s$. $f$ joins the transmit pulse, the channel and the receive filter. The copies add.'),
    [1, eq('Step 2 · Sample at $t=nT_s$', 'y[n]=\\sum_k a_k\\,f\\big((n-k)T_s\\big)+\\nu[n]=\\sum_k a_k\\,f[n-k]+\\nu[n]',
      'Write $f[m]=f(mT_s)$ and $\\nu[n]$ for the noise sample.')],
    [2, eq('Step 3 · Split off the symbol', 'y[n]=\\underbrace{f[0]\\,a_n}_{\\text{wanted}}+\\underbrace{\\sum_{k\\ne n}a_k\\,f[n-k]}_{\\text{ISI}}+\\nu[n]',
      'The term $k=n$ is the symbol itself. All other terms are ISI. No ISI means $f[m]=0$ for $m\\ne0$.')],
    [2, warn('Common error', 'Common error: treat ISI as noise from outside. It is made of the signal itself, so it grows with the signal power.')]
  ]}),

SL({ id:'m4-floor', title:'ISI does not shrink with power',
  obj:'Show that ISI power grows with the signal power, so the signal-to-interference ratio stops at a ceiling.',
  kw:'isi floor sinr saturates signal power echoes scale error floor ceiling 3.5 db treat isi as noise',
  fig:figFloor, cap:'SINR against SNR when the ISI power is $0.45$ of the signal power. The dashed diagonal is a link with no ISI.',
  cards:[
    def('Signal-to-interference ratio', 'Treat the ISI as extra noise of power $I$. The signal power is $P_r$ and the noise power is $N_0B$. The ratio is $P_r/(N_0B+I)$.'),
    [1, eq('Step 1 · ISI scales with the signal', 'I=\\kappa P_r,\\qquad \\kappa=\\frac{h_1^2+h_2^2}{h_0^2}=\\frac{0.6^2+0.3^2}{1}=0.45',
      'The echoes are copies of the signal, so doubling the power doubles $I$. This is the model of the signal-to-interference ratio with ISI as noise.')],
    [1, eq('Step 2 · The ceiling', '\\text{SINR}=\\frac{P_r}{N_0B+\\kappa P_r}\\;\\longrightarrow\\;\\frac1\\kappa=\\frac{1}{0.45}=2.22\\;(3.5\\ \\text{dB})\\quad(P_r\\to\\infty)',
      'At $20$ dB of SNR the SINR is only $3.4$ dB. More power does not remove this ceiling.')],
    [2, warn('Limit of the model', 'This Gaussian model is a simple estimate. When the eye is open, as for $(1,\\,0.6,\\,0.3)$, the exact error rate still falls with power. It falls far later than without ISI.')]
  ]}),

SL({ id:'m4-rule', title:'The symbol time rule',
  obj:'State when ISI is small and compare symbol times with the delay spreads of typical environments.',
  kw:'symbol time rule delay spread ten times isi small indoor urban microcell rural macrocell gsm 3.69 microseconds 5 msymbol 20 msymbol',
  fig:figRule, cap:'Delay-spread bands (top) against the symbol times of three links (dots). A link left of its band has ISI.',
  cards:[
    def('The rule', 'ISI is small when the symbol time $T_s$ is much longer than the RMS delay spread $\\sigma_\\tau$. This course uses the rule of thumb below.'),
    [1, eq('Symbol time rule', 'T_s\\gtrsim10\\,\\sigma_\\tau\\quad\\Longleftrightarrow\\quad R_s\\lesssim\\frac{1}{10\\,\\sigma_\\tau}',
      'Here $R_s=1/T_s$ is the symbol rate. Chapter 2 called a channel flat when $B\\le B_c/5$. The safer factor of $10$ is used here because ISI hurts more than a flat fade.')],
    [1, warn('Typical delay spreads', 'Indoor $10$ ns to $1\\ \\mu$s. Urban microcell $1$ to $10\\ \\mu$s. Rural macrocell $10$ to $100\\ \\mu$s.')],
    [2, gv('GSM sends $270.833$ ksymbol/s, so $T_s=3.69\\ \\mu$s.', 'In an urban microcell with $\\sigma_\\tau=2\\ \\mu$s the ratio $T_s/\\sigma_\\tau$ is', 'm4-rule', ['$1.8$, so ISI is present','$18$, so ISI is small','$0.18$, so ISI is heavy'], 0, '$3.69/2=1.85$. This is below $10$ and above $1$.')]
  ]}),

SL({ id:'m4-ex-links', ey:'Chapter 4 · Worked example', title:'Worked example: which links need an equalizer? (1/2)', hd:'Worked Example: Which Links Need an Equalizer? (1/2)',
  obj:'Find the symbol time of three single-carrier links from their symbol rates.',
  kw:'worked example symbol time gsm 270.833 ksymbol 5 msymbol 20 msymbol office 50 ns city street 1 microsecond which links need equalizer',
  fig:figRule, cap:'The three links against the delay-spread bands. The next scene divides each symbol time by the delay spread.',
  cards:[
    def('Given', 'Three links: GSM at $270.833$ ksymbol/s and two assumed ones at $5$ and $20$ Msymbol/s. The RMS delay spread is $50$ ns in an office and $1\\ \\mu$s in a street.<div class="nsep"></div>Find each symbol time, then judge the ISI.'),
    [1, eq('Step 1 · Symbol time', 'T_s=\\frac1{R_s}',
      'One symbol is sent every $1/R_s$ seconds. The next scene applies this to the three rates.')],
    [1, eq('Step 2 · Three values', '\\frac{1}{270.833\\times10^{3}}=3.69\\ \\mu\\text{s},\\qquad\\frac{1}{5\\times10^{6}}=200\\ \\text{ns},\\qquad\\frac{1}{20\\times10^{6}}=50\\ \\text{ns}',
      'The faster the link, the shorter the symbol.')],
    [2, gv('A link sends $10$ Msymbol/s.', 'Its symbol time is', 'm4-ex-links', ['$100$ ns','$10$ ns','$1\\ \\mu$s'], 0, '$1/(10\\times10^6)=10^{-7}$ s.')]
  ]}),

SL({ id:'m4-ex-links-b', ey:'Chapter 4 · Worked example', title:'Worked example: which links need an equalizer? (2/2)', hd:'Worked Example: Which Links Need an Equalizer? (2/2)',
  obj:'Divide each symbol time by the delay spread and read the verdict from the ratio.',
  kw:'worked example ratio symbol time delay spread 74 3.7 4 0.2 1 0.05 isi small some heavy equalizer verdict',
  fig:figLinks, cap:'$T_s/\\sigma_\\tau$ for GSM (G), $5$ Msymbol/s (5) and $20$ Msymbol/s (20) in an office (O) and a city street (C). Green is $10$ or more, red is below $1$.',
  cards:[
    eq('Step 1 · Ratio', '\\frac{T_s}{\\sigma_\\tau}:\\quad\\frac{3.69\\ \\mu\\text{s}}{50\\ \\text{ns}}=74,\\;\\; \\frac{3.69\\ \\mu\\text{s}}{1\\ \\mu\\text{s}}=3.7,\\;\\; \\frac{200}{50}=4,\\;\\; \\frac{200}{1000}=0.2,\\;\\; \\frac{50}{50}=1,\\;\\; \\frac{50}{1000}=0.05',
      'Order: GSM office, GSM city, $5$ office, $5$ city, $20$ office, $20$ city.'),
    [1, def('Step 2 · Verdict', 'A ratio of $10$ or more: ISI is small. From $1$ to $10$: some ISI, a short equalizer. Below $1$: heavy ISI, a long equalizer or OFDM.')],
    [1, ok('Solution', 'Only GSM in an office needs no equalizer. $20$ Msymbol/s in a city street has $\\sigma_\\tau$ equal to $20$ symbol times.')],
    [2, err('Common error: judge the link by its data rate alone. The same $5$ Msymbol/s link is fine in one room and heavily smeared in a street. The delay spread decides.')]
  ]}),

SL({ id:'m4-eye', title:'The eye diagram',
  obj:'Read an eye diagram and find the eye opening of a channel with three taps.',
  kw:'eye diagram eye opening isi traces overlapped raised cosine bpsk 0.421 0.842 0.337 worst case 0.084 0.10',
  fig:figEyeBefore, cap:'The eye of BPSK through the channel $h=(0.421,\\,0.842,\\,0.337)$, with raised-cosine pulses and no noise. The red bar is the opening at the sampling instant: $0.10$ of the peak.',
  cards:[
    def('Eye diagram', 'Cut the received waveform into pieces two symbol times long and draw them on top of each other. The empty space in the middle is the <b>eye</b>.'),
    [1, warn('Reading it', 'The decision is made at the centre. A tall, wide eye means the samples sit far from the threshold. ISI pulls the traces together and closes the eye.')],
    [1, eq('Eye opening', '\\text{opening}=h_D-\\sum_{k\\ne D}|h_k|=0.842-0.421-0.337=0.084',
      'Relative to the main tap this is $0.084/0.842=0.10$. The next scene derives it.')],
    [2, gv('A channel has taps $(0.5,\\,1,\\,0.5)$ and the main tap is $1$.', 'The relative eye opening is', 'm4-eye', ['$0$, a closed eye','$0.5$','$1$'], 0, '$1-0.5-0.5=0$.')]
  ]}),

SL({ id:'m4-eye-b', title:'The worst-case eye opening (derivation)', hd:'The Worst-Case Eye Opening (Derivation)',
  obj:'Derive the smallest sample value of BPSK through a channel and the condition for an open eye.',
  kw:'derivation eye opening worst case triangle inequality sum absolute taps closed eye bpsk decision threshold',
  fig:figWaterfall, cap:'The taps of the example channel and the worst-case sample $h_1-h_0-h_2$.',
  cards:[
    eq('Step 1 · The sample', 'y=h_D\\,a_n+\\sum_{k\\ne D}h_k\\,a_{n-k+D},\\qquad a_i=\\pm1',
      'Take $a_n=+1$. The decision is correct while $y>0$. $h_D$ is the main tap.'),
    [1, eq('Step 2 · The ISI is bounded', '\\Big|\\sum_{k\\ne D}h_k\\,a_{\\cdot}\\Big|\\le\\sum_{k\\ne D}|h_k|',
      'Each term has size $|h_k|$ because $|a|=1$. The sum of sizes bounds the size of the sum.')],
    [1, eq('Step 3 · The bound is reached', 'a_{n-k+D}=-\\operatorname{sign}(h_k)\\;\\Rightarrow\\;y_{\\min}=h_D-\\sum_{k\\ne D}|h_k|',
      'Choose each interfering symbol to oppose its tap. Every term then equals $-|h_k|$. For the example, $y_{\\min}=0.842-0.758=0.084$.')],
    [2, ok('Open and closed', 'The eye is open when $y_{\\min}>0$. Then no pattern of symbols causes an error without noise. If $\\sum_{k\\ne D}|h_k|\\ge h_D$ the eye is closed.')]
  ]}),

SL({ id:'m4-idea', title:'The idea: undo the channel',
  obj:'Describe a linear equalizer as a filter after the sampler that approximately inverts the channel.',
  kw:'equalizer linear filter transversal taps invert channel combined response delta channel knowledge noise decision',
  fig:figIdea, cap:'The channel $h$, the sampler and noise, the equalizer $g$ and the decision.',
  cards:[
    def('Linear equalizer', 'A <b>linear equalizer</b> is a filter with taps $g_i$ placed after the sampler. It tries to cancel the ISI that the channel added.'),
    [1, eq('Output and combined response', 'z[n]=\\sum_i g_i\\,y[n-i],\\qquad c=g*h,\\qquad c_k\\approx\\delta[k-D]',
      '$c$ is the channel followed by the equalizer. A perfect equalizer makes $c$ a single spike at the delay $D$. Then $z[n]=a_{n-D}$ plus filtered noise.')],
    [1, warn('It needs the channel', 'The taps are set from $h$. A receiver that does not know $h$ must estimate it first, from training symbols (later scenes).')],
    [2, gv('The equalizer should return the symbol sent $D$ steps ago.', 'The combined response $c=g*h$ should be', 'm4-idea', ['a single spike at $k=D$','all ones','a copy of $h$'], 0, 'A spike means $z[n]=a_{n-D}$ with no ISI.')]
  ]}),

SL({ id:'m4-inverse', title:'The channel and its inverse',
  obj:'Show that removing ISI means a filter with gain $1/H(\\omega)$ and find where it amplifies the noise.',
  kw:'inverse filter 1/h frequency response notch 25.6 db noise enhancement colored noise power spectral density zero forcing',
  fig:figInverse, cap:'The example channel $H$ (amber), its inverse $1/H$ (red) and the product (green, $0$ dB). The notch near $\\omega=\\pi$ is $25.6$ dB below the peak.',
  cards:[
    def('Equalizing in frequency', 'In the frequency domain the channel multiplies the signal by $H(\\omega)$. The equalizer divides it out. The product of the two gains is $1$ at every frequency.'),
    [1, eq('Ideal equalizer', 'G(\\omega)=\\frac{1}{H(\\omega)},\\qquad G(\\omega)H(\\omega)=1',
      'In dB the red curve is the amber curve turned upside down. The sum is the green line at $0$ dB.')],
    [1, eq('Noise after the equalizer', 'S_{\\text{out}}(\\omega)=\\frac{N_0/2}{|H(\\omega)|^2}',
      'The noise passes through $G$ as well, so its density is multiplied by $|G|^2=1/|H|^2$. At the notch this is $21.5$ dB more noise than at the input.')],
    [2, warn('A null is fatal', 'If $H(\\omega_0)=0$ the noise density at $\\omega_0$ is infinite. Even a deep notch raises the noise a great deal.')]
  ]}),

SL({ id:'m4-zf', title:'Zero-forcing',
  obj:'Set up the zero-forcing equalizer as the filter that forces the combined response to a spike.',
  kw:'zero forcing zf equalizer least squares 31 taps combined response spike residual isi normal equations',
  fig:figCombined, cap:'The combined response $c=g*h$ of the $31$-tap zero-forcing equalizer on the example channel. The decision tap is $c_{16}=0.9999962$.',
  cards:[
    def('Zero-forcing', 'A <b>zero-forcing</b> (ZF) equalizer forces the ISI terms to zero: $c_k=0$ for every $k\\ne D$.'),
    [1, eq('Step 1 · Conditions', 'c_k=\\sum_i g_i\\,h_{k-i}=\\delta[k-D]\\quad\\text{for all }k',
      'One equation for each $k$. The unknowns are the $L$ taps $g_i$. There are more equations than taps ($L+M-1$ against $L$), so they cannot all hold exactly.')],
    [1, eq('Step 2 · Least squares', '\\min_g\\;\\sum_k\\big(c_k-\\delta[k-D]\\big)^2\\;\\Longrightarrow\\;\\big(H H^{T}\\big)g=H\\,e_D',
      'The matrix $H$ has the shifted copies of $h$ as rows. The right side picks the column $D$. For $31$ taps the largest leftover tap is $0.0014$, and the eye opens to $1.00$.')],
    [2, ok('Infinite length', 'With unlimited taps the inverse $1/H$ gives $c=\\delta$ exactly, provided $H(\\omega)\\ne0$ on the whole band and the series converges. A finite filter leaves a small residue: here the off-peak taps sum to $0.5\\%$ of the peak.')]
  ]}),

SL({ id:'m4-zf-b', title:'A zero-forcing example (derivation)', hd:'A Zero-Forcing Example (Derivation)',
  obj:'Invert a two-tap channel by expanding $1/H(z)$ and find the noise gain of the truncated filter.',
  kw:'zero forcing example two tap channel 1 0.5 geometric series inverse truncated three taps residual 0.125 noise gain 1.3125 null',
  fig:figZfTaps, cap:'The central $18$ of the $31$ zero-forcing taps for the example channel. They alternate in sign and are largest near the middle.',
  cards:[
    eq('Step 1 · Channel and inverse', 'H(z)=1+0.5z^{-1}\\;\\Rightarrow\\;G(z)=\\frac{1}{1+0.5z^{-1}}=1-0.5z^{-1}+0.25z^{-2}-0.125z^{-3}+\\cdots',
      'Geometric series with ratio $-0.5z^{-1}$. It converges because $0.5<1$. The taps are $1,-0.5,0.25,\\dots$.'),
    [1, eq('Step 2 · Keep three taps', 'g=(1,\\,-0.5,\\,0.25)\\;\\Rightarrow\\;c=g*h=(1,\\;0,\\;0,\\;0.125)',
      'Each $c_k=g_k+0.5\\,g_{k-1}$. The first two products cancel. The truncated tail leaves $0.125$ at $k=3$.')],
    [1, eq('Step 3 · Cost in noise', '\\sum_i g_i^2=1+0.25+0.0625=1.3125\\quad(\\text{infinite length: }\\tfrac{1}{1-0.25}=1.333)',
      'The noise power is multiplied by $\\sum g_i^2$. A channel $(1,\\,1)$ has $H=0$ at $\\omega=\\pi$. Its inverse series does not converge, and the noise gain is infinite.')],
    [2, gv('The channel is $h=(1,\\,0.8)$.', 'The first three taps of the inverse are', 'm4-zf-b', ['$1,\\,-0.8,\\,0.64$','$1,\\,0.8,\\,0.64$','$1,\\,-0.8,\\,0.8$'], 0, 'The series ratio is $-0.8$, so the taps are $1,-0.8,(-0.8)^2=0.64$.')]
  ]}),

SL({ id:'m4-nenh', title:'Zero-forcing boosts the noise',
  obj:'Find the noise power gain of an equalizer as the sum of its squared taps and compare ZF with MMSE.',
  kw:'noise enhancement noise power gain sum squared taps parseval zero forcing 16.6 12.2 db mmse 8.9 9.5 db',
  fig:figNoiseGain, cap:'Noise power gain $\\sum g_i^2$ of the zero-forcing equalizer and of the MMSE equalizer designed for $20$ dB and $10$ dB.',
  cards:[
    def('Noise power gain', 'White noise of variance $\\sigma^2$ enters the equalizer. Its output is a sum of the input samples with weights $g_i$. The <b>noise power gain</b> is the factor by which the variance grows.'),
    [1, eq('Step 1 · Output noise', '\\operatorname{Var}\\Big[\\sum_i g_i\\,v[n-i]\\Big]=\\sum_i g_i^2\\operatorname{Var}[v]=\\sigma^2\\sum_i g_i^2',
      'The noise samples are independent, so the variances add. The weights enter squared.')],
    [1, eq('Step 2 · Frequency view', '\\sum_i g_i^2=\\frac1{2\\pi}\\int_{-\\pi}^{\\pi}|G(\\omega)|^2\\,d\\omega',
      'Parseval. For zero-forcing $|G|^2=1/|H|^2$, so the gain is the average of $1/|H|^2$. The notch dominates the average.')],
    [2, warn('Numbers', 'For the example channel: ZF $16.6$ ($12.2$ dB). MMSE at $20$ dB: $8.9$ ($9.5$ dB). MMSE at $10$ dB: $1.9$ ($2.8$ dB). MMSE gives up some ISI removal to keep the noise down.')]
  ]}),

SL({ id:'m4-mmse', title:'MMSE: a fair compromise',
  obj:'Show that the mean-square error of an equalizer is a distortion term plus a noise term.',
  kw:'mmse minimum mean square error equalizer wiener residual isi noise term compromise gain curves 10 db 20 db',
  fig:figMmseGain, cap:'Gain of the zero-forcing equalizer and of the MMSE equalizer for $20$ dB and $10$ dB. The lower the SNR, the less MMSE inverts the notch.',
  cards:[
    def('MMSE', 'The <b>minimum mean-square error</b> (MMSE) equalizer chooses the taps that minimize $E[(z-a)^2]$. It balances leftover ISI against noise.'),
    [1, eq('Step 1 · The error', 'z[n]-a_{n-D}=\\sum_k\\big(c_k-\\delta[k-D]\\big)\\,a_{n-k}+\\sum_i g_i\\,v[n-i]',
      'The first sum is the error left in the combined response: the miss at the decision tap and the ISI. The second is the filtered noise. The symbols and the noise are independent.')],
    [1, eq('Step 2 · Mean square', 'J=\\underbrace{\\sum_k\\big(c_k-\\delta[k-D]\\big)^2}_{\\text{distortion}}+\\underbrace{\\sigma^2\\sum_i g_i^2}_{\\text{noise}}',
      'Unit-energy symbols with zero mean, independent of each other, and noise variance $\\sigma^2$. Cross terms have zero mean. The first term is the distortion of the combined response, the main tap included. Zero-forcing sets the first term to its minimum and ignores the second.')],
    [2, ok('Reading the result', 'MMSE at $20$ dB leaves residual ISI of $0.38$ of the peak. In return the noise gain falls from $16.6$ to $8.9$.')]
  ]}),

SL({ id:'m4-mmse-b', title:'The MMSE taps (derivation)', hd:'The MMSE Taps (Derivation)',
  obj:'Minimize the mean-square error to get the MMSE taps and compare with a one-tap example.',
  kw:'derivation mmse taps normal equations gradient toeplitz one tap flat channel shrink 0.952 mean square error 0.0476',
  fig:figShrink, cap:'The single tap of a flat channel $h_0=1$ against the SNR. It approaches $1$ (zero-forcing) at high SNR and shrinks at low SNR.',
  cards:[
    eq('Step 1 · Set the gradient to zero', 'J(g)=\\big\\|H^{T}g-e_D\\big\\|^2+\\sigma^2\\|g\\|^2,\\qquad\\nabla_gJ=2H\\big(H^{T}g-e_D\\big)+2\\sigma^2g=0',
      '$H^{T}g$ is the combined response $c$. Differentiating the two squared norms gives the two terms.'),
    [1, eq('Step 2 · Normal equations', '\\big(H H^{T}+\\sigma^2I\\big)\\,g=H\\,e_D,\\qquad\\sigma^2=\\frac{1}{2\\,\\text{SNR}}',
      'Here $\\text{SNR}=E_s/N_0$ is the symbol energy over the noise density, and $\\sigma^2$ is the real noise variance per sample. For $\\sigma^2=0$ these are the zero-forcing equations. The term $\\sigma^2I$ keeps the matrix invertible and limits the taps.')],
    [1, eq('Step 3 · One tap', 'h=(h_0)\\;\\Rightarrow\\;g=\\frac{h_0}{h_0^2+\\sigma^2},\\qquad J_{\\min}=\\frac{\\sigma^2}{h_0^2+\\sigma^2}',
      'With $h_0=1$ and $10$ dB, $\\sigma^2=0.05$, so $g=0.952$ and $J_{\\min}=0.0476$. The tap is smaller than the inverse $1$, because the noise is not worth amplifying.')],
    [2, gv('A flat channel has $h_0=1$ and $\\sigma^2=0.05$.', 'The MMSE tap is', 'm4-mmse-b', ['$0.952$','$1$','$0.05$'], 0, '$1/(1+0.05)=0.952$.')]
  ]}),

SL({ id:'m4-eye-after', title:'The eye before and after', ey:EY1,
  obj:'Compare the eye of the example channel with no equalizer, after zero-forcing and after MMSE.',
  kw:'eye diagram before after equalizer zero forcing mmse opening 0.10 1.00 0.62 noise free',
  figs:[
    [() => figEye(HX, 1, {ax:{h:215}, mark:false}), 'No equalizer: opening $0.10$.'],
    [() => figEye(conv(EQ_ZF.g, HX), EQ_ZF.D, {ax:{h:215}, mark:false}), 'After zero-forcing: opening $1.00$.']],
  cards:[
    def('Opening, relative to the peak', 'The opening of a response $c$ is $\\max\\big(0,\\,1-\\sum_{k\\ne D}|c_k|/|c_D|\\big)$. It is a fraction of the decision tap, and $0$ means a closed eye.'),
    [1, eq('Three values', '\\text{none: }0.10,\\qquad\\text{ZF: }1.00,\\qquad\\text{MMSE (20 dB): }0.62',
      'No noise is drawn. The MMSE eye is not drawn. Its decision tap is $0.94$, not $1$.')],
    [1, warn('A tidier eye is not a better link', 'MMSE keeps some ISI on purpose. With noise present it still wins, as the next scene shows.')]
  ]}),

SL({ id:'m4-ber', title:'Zero-forcing against MMSE in numbers',
  obj:'Read the bit error rates of no equalizer, zero-forcing and MMSE on the example channel at three SNRs.',
  kw:'bit error rate zero forcing mmse no equalizer bpsk example channel 10 db 14 db 20 db crossing worse than none',
  fig:figBerThree, cap:'BPSK bit error rate against SNR per symbol for the example channel. The dashed curve is a link with no ISI.',
  cards:[
    eq('Error rates at 10, 14 and 20 dB', '\\begin{array}{c|ccc}\\text{SNR}&\\text{none}&\\text{ZF}&\\text{MMSE}\\\\\\hline10\\ \\text{dB}&8.8\\times10^{-2}&1.4\\times10^{-1}&3.0\\times10^{-2}\\\\14\\ \\text{dB}&6.9\\times10^{-2}&4.1\\times10^{-2}&6.9\\times10^{-3}\\\\20\\ \\text{dB}&2.9\\times10^{-2}&2.6\\times10^{-4}&3.3\\times10^{-5}\\end{array}',
      'Each equalizer has $31$ taps designed for its SNR. The statement that MMSE is best holds for this channel and these curves.'),
    [1, warn('ZF can be worse than nothing', 'At $10$ dB zero-forcing is worse than no equalizer. The noise it amplifies costs more than the ISI it removes.')],
    [2, gv('At $20$ dB the MMSE rate is $3.3\\times10^{-5}$ and the zero-forcing rate is $2.6\\times10^{-4}$.', 'MMSE is better by about a factor of', 'm4-ber', ['$8$','$80$','$1.3$'], 0, '$2.6\\times10^{-4}/3.3\\times10^{-5}=7.9$.')]
  ]}),

SL({ id:'m4-ber-b', title:'The error rate with ISI (derivation)', hd:'The Error Rate With ISI (Derivation)',
  obj:'Derive the bit error rate of BPSK as an average of Q functions over the ISI patterns.',
  kw:'derivation bit error rate isi patterns average q function noise variance sigma gaussian 0.0772 four patterns equalizer noise gain',
  fig:figSum, cap:'The four sample values of the three-tap example. Each is used with its own $Q$ term.',
  cards:[
    eq('Step 1 · One pattern', 'P(\\text{error}\\mid\\text{pattern})=Q\\!\\Big(\\frac{y}{\\sigma_o}\\Big),\\qquad y=c_D+\\sum_{k\\ne D}c_k\\,a_{\\cdot}',
      'For a fixed pattern, $y$ is a constant. The noise at the decision input is Gaussian with standard deviation $\\sigma_o$ and for $a_n=+1$ the error needs it to fall below $-y$. By symmetry that has probability $Q(y/\\sigma_o)$, where $Q$ is the Gaussian tail.'),
    [1, eq('Step 2 · Average over patterns', 'P_b=\\frac{1}{2^{K}}\\sum_{\\text{patterns}}Q\\!\\Big(\\frac{c_D+\\sum_{k\\ne D}\\pm c_k}{\\sigma_o}\\Big),\\qquad\\sigma_o^2=\\sigma^2\\sum_i g_i^2',
      'The $K$ interfering symbols take each of the $2^K$ sign patterns equally often. With no equalizer $g=(1)$ and $\\sigma_o=\\sigma$.')],
    [1, eq('Step 3 · Example', 'P_b=\\tfrac14\\big[Q(9.5)+Q(6.5)+Q(3.5)+Q(0.5)\\big]=0.077\\qquad(\\sigma=0.2,\\ c=(1,\\,0.6,\\,0.3))',
      'The four arguments are $1.9,\\,1.3,\\,0.7,\\,0.1$ divided by $0.2$. The worst pattern dominates: $Q(0.5)=0.31$.')],
    [2, warn('Common error', 'Common error: use the average sample $c_D$ in $Q(c_D/\\sigma_o)$. That ignores the ISI and gives a rate that is far too low.')]
  ]}),

SL({ id:'m4-ex-snr', ey:'Chapter 4 · Worked example', title:'Worked example: how much SNR does the equalizer save? (1/2)', hd:'Worked Example: How Much SNR Does the Equalizer Save? (1/2)',
  obj:'Read from the error-rate curves the SNR each receiver needs for a bit error rate of $10^{-3}$.',
  kw:'worked example snr needed 1e-3 none zero forcing mmse no isi 27 db 19 db 17 db 6.8 db read curves',
  fig:() => figBerThree({read:true}), cap:'The dots mark where each curve crosses $10^{-3}$.',
  cards:[
    def('Given', 'BPSK on the example channel. The target is a bit error rate of $10^{-3}$.<div class="nsep"></div>Read the SNR each receiver needs. Then find how much SNR the equalizer saves.'),
    [1, eq('Step 1 · Read the crossings', '\\text{none}\\approx27\\ \\text{dB},\\quad\\text{ZF}\\approx19\\ \\text{dB},\\quad\\text{MMSE}\\approx17\\ \\text{dB},\\quad\\text{no ISI}=6.8\\ \\text{dB}',
      'Find where each curve meets the horizontal line at $10^{-3}$ and read the SNR below the crossing. A reading within $1$ dB is accepted.')],
    [2, gv('The target is $10^{-3}$.', 'Without an equalizer the link needs about', 'm4-ex-snr', ['$27$ dB','$17$ dB','$7$ dB'], 0, 'The red curve crosses $10^{-3}$ at $26.95$ dB.')]
  ]}),

SL({ id:'m4-ex-snr-b', ey:'Chapter 4 · Worked example', title:'Worked example: how much SNR does the equalizer save? (2/2)', hd:'Worked Example: How Much SNR Does the Equalizer Save? (2/2)',
  obj:'Subtract the SNRs to find the saving of each equalizer and the penalty that remains.',
  kw:'worked example saving 10 db 8 db remaining penalty 10.2 db isi cost mmse zero forcing',
  fig:figBerThree, cap:'The same curves. The horizontal gaps at $10^{-3}$ are the savings.',
  cards:[
    eq('Step 2 · Saving', '27.0-17.0\\approx10\\ \\text{dB (MMSE)},\\qquad27.0-19.0\\approx8\\ \\text{dB (ZF)}',
      'The saving is the difference of the two SNRs at the same error rate.'),
    [1, eq('Step 3 · What is left', '17.0-6.8=10.2\\ \\text{dB}',
      'Even the MMSE equalizer needs $10.2$ dB more than a link with no ISI. ISI cannot be removed for free.')],
    [1, ok('Solution', 'MMSE saves about $10$ dB and zero-forcing about $8$ dB. A power amplifier $10$ dB smaller means ten times less power.')],
    [2, err('Common error: read the SNR at the wrong error rate. Check that each reading is on the horizontal line at $10^{-3}$, not at the value of the curve at one chosen SNR.')]
  ]}),

SL({ id:'m4-train', title:'Training sequences',
  obj:'Explain how a known sequence lets the receiver find the channel and why it must be repeated.',
  kw:'training sequence channel estimation least squares gsm normal burst 148 bits 26 training 156.25 bit periods 0.577 ms coherence time retrain',
  fig:figBurst, cap:'A GSM normal burst. The $26$ training bits sit in the middle, so the channel is estimated close to all data bits.',
  cards:[
    def('Training sequence', 'A <b>training sequence</b> is a block of symbols that the transmitter and the receiver both know. The receiver compares what it gets with what was sent.'),
    [1, eq('Least-squares channel estimate', '\\mathbf y=A\\,\\mathbf h+\\mathbf v\\;\\Rightarrow\\;\\hat{\\mathbf h}=\\big(A^{T}A\\big)^{-1}A^{T}\\mathbf y',
      'The matrix $A$ holds shifted copies of the known symbols and must have full column rank. The estimate $\\hat{\\mathbf h}$ then sets the equalizer.')],
    [1, eq('GSM burst timing', '156.25\\times3.692\\ \\mu\\text{s}=0.577\\ \\text{ms},\\qquad\\frac{26}{148}=17.6\\%',
      '$148$ bits plus a guard of $8.25$ bit periods at $270.833$ kbit/s. The training bits are $17.6\\%$ of the burst bits.')],
    [2, warn('Retrain in time', 'The channel changes after about the coherence time $T_c$. If the training takes longer than $T_c$, equalization cannot keep up. A multicarrier signal with a symbol time much shorter than $T_c$ is then the better choice.')]
  ]}),

SL({ id:'m4-ex-span', ey:'Chapter 4 · Worked example', title:'Worked example: how many symbols do the echoes span?', hd:'Worked Example: How Many Symbols Do the Echoes Span?',
  obj:'Divide the echo duration by the symbol time at four symbol rates and judge the equalizer length.',
  kw:'worked example echo span 5 microseconds symbol intervals gsm 5 msymbol 20 msymbol 100 msymbol 2 25 100 500 equalizer length',
  fig:figSpan, cap:'Symbol intervals covered by $5\\ \\mu$s of echoes. The vertical scale is logarithmic.',
  cards:[
    def('Given', 'The echoes of a channel last $5\\ \\mu$s. A single-carrier link runs at four symbol rates: GSM ($270.8$ ksymbol/s) and three assumed rates.<div class="nsep"></div>How many symbol intervals do the echoes span? What does it say about the equalizer?'),
    [1, eq('Step 1 · Divide and round up', '\\Big\\lceil\\frac{5\\ \\mu\\text{s}}{T_s}\\Big\\rceil=\\lceil5\\times10^{-6}R_s\\rceil:\\quad\\lceil1.35\\rceil=2,\\;\\;25,\\;\\;100,\\;\\;500',
      'Round up because a partial symbol still overlaps. The rates are $270.8$ k, $5$ M, $20$ M and $100$ Msymbol/s.')],
    [2, ok('Solution', 'A longer memory usually calls for a longer equalizer. At $100$ Msymbol/s hundreds of taps would have to follow the channel in time. OFDM avoids this.')],
    [2, err('Common error: round down. $1.35$ symbol intervals reach into two later symbols, so the span is $2$, not $1$.')]
  ]}),

gallery({ id:'m4-real-eq', nav:'Equalization around us', title:'Equalization around us', eyebrow:EY1,
  objective:'Read an echo turning symbols into samples, the taps of a zero-forcing filter, the error rates of three receivers and a GSM burst.',
  keywords:'examples echo 0.6 samples zero forcing taps 31 error rate 20 db none zf mmse gsm burst 26 training 0.577 ms',
  figs:[
    [gal(figEcho), 'A link with a reflector one symbol late. The echo $0.6$ turns $+1,-1,+1$ into $1.0,-0.4,0.4$.'],
    [gal(figZfTaps), 'The $31$ taps of a zero-forcing filter for $h=(0.421,0.842,0.337)$. Their signs alternate.'],
    [gal(figAt20), 'The error rate at $20$ dB on the same channel: $2.9\\times10^{-2}$, $2.6\\times10^{-4}$ and $3.3\\times10^{-5}$.'],
    [gal(figBurst), 'A GSM burst lasts $0.577$ ms. Its $26$ training bits let the phone set the equalizer for every burst.']
  ],
  notes:[
    def('The sample is a sum', 'A real link adds echoes of earlier symbols to every sample. The equalizer is a short filter that takes them out again.'),
    warn('A price for the inverse', 'Zero-forcing needs large alternating taps. They remove the ISI and also amplify the noise by $12.2$ dB.'),
    ok('Learn the channel often', 'GSM repeats its training sequence in every burst, because the channel changes between bursts.')
  ]}),


{ id:'m4-lab-eq', module:'M4', nav:'Laboratory {lab} · Equalizer and the eye', title:'Laboratory {lab} · Equalizer and the eye',
  objective:'Set the echo strength and the SNR, and compare the channel, the two equalizers and their error rates.',
  keywords:'laboratory equalizer zero-forcing mmse echo strength snr notch noise gain eye opening error rate interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 4 · ISI and equalization'},
  {t:'title', text:'Laboratory {lab} · Equalizer and the Eye'},
  {t:'lede', text:'Raise the echo strength to deepen the notch. Compare what zero-forcing and MMSE do to the noise and to the error rate.'},
  {t:'lab', id:'EQ'}
]},

{ id:'m4-code-eq', module:'M4', nav:'Code · Equalization', title:'Equalization in code',
  objective:'Compute the eye opening, the error rate with ISI, and the zero-forcing and MMSE equalizers.',
  keywords:'code matlab python program run eye opening isi error rate q function zero forcing mmse equalizer noise gain taps',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 4 · Equalization in code'},
  {t:'title', text:'Equalization in Code'},
  {t:'raw', html:()=>CODEBANK.page('m4-code-eq')}
]},

/* ---------------------------------------------------------------- 4.2 ---- */
SL({ id:'m4-split', ey:EY2, title:'Split the band',
  obj:'Explain how $N$ narrow subcarriers each see a flat channel and a symbol time $N$ times longer.',
  kw:'multicarrier split band subcarriers flat fading symbol time n times longer coherence bandwidth delay spread subchannel',
  fig:figSplit, cap:'A wideband channel with a two-path echo (amber) cut into $24$ subcarriers. Each narrow bar sees a nearly constant gain.',
  cards:[
    def('Multicarrier', 'A wideband signal meets a frequency-selective channel. <b>Multicarrier</b> modulation splits the band into $N$ narrow subbands and sends a slow stream on each.'),
    [1, eq('Subcarrier bandwidth and symbol time', 'B_N=\\frac{B}{N},\\qquad T_N=\\frac{1}{B_N}=N\\,T_s',
      'Each subcarrier carries $1/N$ of the symbols, so its symbol is $N$ times longer. The total rate and the total bandwidth stay the same.')],
    [1, eq('Condition', 'T_N=N\\,T_s\\gtrsim10\\,\\sigma_\\tau\\quad\\Longleftrightarrow\\quad B_N\\lesssim\\frac{B_c}{10}',
      'The symbol-time rule of the last section now holds for every subcarrier. $B_c\\approx1/\\sigma_\\tau$ is the coherence bandwidth of Chapter 2.')],
    [2, gv('A band is split into $N=64$ subcarriers.', 'Each subcarrier symbol is', 'm4-split', ['$64$ times longer','$8$ times longer','the same length'], 0, '$T_N=N\\,T_s$ with $N=64$.')]
  ]}),

SL({ id:'m4-split-b', ey:EY2, title:'Number of subcarriers (derivation)', hd:'Number of Subcarriers (Derivation)',
  obj:'Find the number of subcarriers needed for a given bandwidth and delay spread.',
  kw:'derivation number of subcarriers 20 mhz delay spread 1 microsecond 200 256 power of two spacing 78.125 khz',
  fig:figSplit, cap:'The same channel. Doubling $N$ halves the width of every bar.',
  cards:[
    eq('Step 1 · The rule', 'N\\,T_s\\ge10\\,\\sigma_\\tau\\;\\Longrightarrow\\;N\\ge\\frac{10\\,\\sigma_\\tau}{T_s}=10\\,\\sigma_\\tau B',
      'Use $T_s=1/B$ for a single carrier that fills the band.'),
    [1, eq('Step 2 · Numbers', 'B=20\\ \\text{MHz},\\;\\sigma_\\tau=1\\ \\mu\\text{s}:\\quad N\\ge10\\times10^{-6}\\times20\\times10^{6}=200',
      'An FFT works best when $N$ is a power of two. The next one is $256$.')],
    [1, eq('Step 3 · Result', 'N=256:\\quad\\Delta f=\\frac{20\\ \\text{MHz}}{256}=78.1\\ \\text{kHz},\\qquad T_N=\\frac{256}{20\\ \\text{MHz}}=12.8\\ \\mu\\text{s}',
      'The ratio $T_N/\\sigma_\\tau=12.8$ meets the rule.')],
    [2, err('Common error: use the data rate to choose $N$. The delay spread and the bandwidth set it. The data rate follows from $N$ and the modulation.')]
  ]}),

SL({ id:'m4-orth', ey:EY2, title:'Overlapping, yet orthogonal',
  obj:'See that subcarrier spectra overlap but each is zero at the centre of every other.',
  kw:'orthogonal subcarriers overlap sinc spectrum zero at neighbours spacing 1/t rectangular pulse',
  fig:figSubSpec, cap:'Spectra of five subcarriers, spacing $1/T$. At the peak of each of the other four (green dots), the red one passes through zero. The phase of each spectrum is left out.',
  cards:[
    def('Orthogonal', 'Two subcarriers are <b>orthogonal</b> when their inner product over one symbol is zero. Then the receiver can separate them even though their spectra overlap.'),
    [1, eq('Spectrum of one subcarrier', 'S_k(f)=T\\,\\operatorname{sinc}\\big((f-f_k)T\\big),\\qquad f_k=\\frac kT,\\qquad\\operatorname{sinc}(x)=\\frac{\\sin\\pi x}{\\pi x}',
      'A rectangular symbol of length $T$ has this spectrum. It is zero at every non-zero whole multiple of $1/T$ from its centre.')],
    [1, warn('No guard bands', 'The sidelobes overlap, but at the sampling frequency of each subcarrier all others are zero. No gap between subcarriers is needed.')],
    [2, gv('The spacing is $1/T$.', 'At the centre of subcarrier $3$ the spectrum of subcarrier $5$ is', 'm4-orth', ['$0$','$1$','$0.5$'], 0, '$\\operatorname{sinc}(2)=0$, a whole multiple of $1/T$ away.')]
  ]}),

SL({ id:'m4-orth-b', ey:EY2, title:'Orthogonality (derivation)', hd:'Orthogonality (Derivation)',
  obj:'Derive that complex subcarriers at spacing $1/T$ have zero inner product and that a smaller spacing does not.',
  kw:'derivation orthogonality inner product complex exponential integral zero spacing 1/t minimum separation sinc overlap',
  fig:figSpacingDet, cap:'The size of the overlap of two subcarriers against their spacing $\\Delta f$. It is zero at $\\Delta f=1/T,\\,2/T,\\dots$',
  cards:[
    eq('Step 1 · Inner product', 'I_{kl}=\\int_0^{T}e^{j2\\pi kt/T}\\,e^{-j2\\pi lt/T}\\,dt=\\int_0^{T}e^{j2\\pi(k-l)t/T}\\,dt',
      'The complex conjugate flips the sign of the exponent of the second subcarrier.'),
    [1, eq('Step 2 · Integrate, $k\\ne l$', 'I_{kl}=\\Big[\\frac{T\\,e^{j2\\pi(k-l)t/T}}{j2\\pi(k-l)}\\Big]_0^{T}=\\frac{T\\big(e^{j2\\pi(k-l)}-1\\big)}{j2\\pi(k-l)}=0',
      'For whole $k-l$ the exponential at $t=T$ is $1$. For $k=l$ the integrand is $1$ and $I_{kk}=T$.')],
    [1, eq('Step 3 · Other spacings', '|I|=T\\,\\Big|\\frac{\\sin\\pi\\,\\Delta f\\,T}{\\pi\\,\\Delta f\\,T}\\Big|=T\\,\\big|\\operatorname{sinc}(\\Delta f\\,T)\\big|',
      'It vanishes first at $\\Delta f=1/T$. A smaller spacing leaves a non-zero overlap, so $1/T$ is the smallest spacing that works.')],
    [2, ok('Result', 'The subcarriers $e^{j2\\pi kt/T}$, $k=0,\\dots,N-1$, are orthogonal on $[0,T]$ and each has energy $T$.')]
  ]}),

SL({ id:'m4-spacing', ey:EY2, title:'Subcarrier spacing and symbol time',
  obj:'Relate the subcarrier spacing to the useful symbol time and to the total bandwidth.',
  kw:'subcarrier spacing 1/t useful symbol time whole cycles bandwidth n delta f guard interval nonoverlapping',
  fig:figCycles, cap:'Subcarriers $k=1$ to $4$ over one useful symbol time $T$. Each has a whole number of cycles.',
  cards:[
    eq('Spacing and total bandwidth', '\\Delta f=\\frac1T,\\qquad B\\approx N\\,\\Delta f=\\frac NT',
      'The spacing is the inverse of the useful symbol time $T$, the part the receiver keeps. A longer symbol means closer subcarriers.'),
    [1, def('Whole cycles', 'Over $T$ each subcarrier completes a whole number of cycles. The product of two different ones then averages to zero over $T$.')],
    [1, warn('Compare with separate carriers', 'If the spectra were kept apart, each subcarrier would need its own roll-off band and the total would be about $N(1+\\beta)/T$. Overlap saves that.')],
    [2, gv('A symbol has $T=3.2\\ \\mu$s.', 'The subcarrier spacing is', 'm4-spacing', ['$312.5$ kHz','$3.2$ MHz','$31.25$ kHz'], 0, '$1/3.2\\ \\mu\\text{s}=312.5$ kHz.')]
  ]}),

SL({ id:'m4-ex-wifi', ey:'Chapter 4 · Worked example', title:'Worked example: an OFDM Wi-Fi signal (1/2)', hd:'Worked Example: An OFDM Wi-Fi Signal (1/2)',
  obj:'Find the subcarrier spacing and the useful symbol time of a $20$ MHz Wi-Fi channel with a $64$-point FFT.',
  kw:'worked example wi-fi 802.11a 20 mhz 64 point fft subcarrier spacing 312.5 khz useful symbol time 3.2 microseconds guard 0.8',
  fig:figWifi, cap:'The $64$ subcarrier slots of the channel. $52$ carry signal (blue, with $4$ pilots in violet). The outer $11$ and the centre one are left empty.',
  cards:[
    def('Given', 'A Wi-Fi channel is $20$ MHz wide and uses a $64$-point FFT. The guard interval is $0.8\\ \\mu$s. It has $48$ data subcarriers and $4$ pilots.<div class="nsep"></div>(a) Find the spacing and the useful symbol time.<br>(b) Find the full symbol time and the guard share.<br>(c) How many Mb/s with 64-QAM and code rate $3/4$?'),
    [1, eq('Step 1 · Spacing', '\\Delta f=\\frac{B}{N}=\\frac{20\\ \\text{MHz}}{64}=312.5\\ \\text{kHz}',
      'The FFT size $N$ is the number of subcarrier slots across the sampled band.')],
    [1, eq('Step 2 · Useful time', 'T=\\frac1{\\Delta f}=\\frac{1}{312.5\\ \\text{kHz}}=3.2\\ \\mu\\text{s}',
      'The next scene continues with the guard interval and the rate.')],
    [2, gv('A channel is $40$ MHz wide with a $128$-point FFT.', 'The spacing is', 'm4-ex-wifi', ['$312.5$ kHz','$625$ kHz','$156$ kHz'], 0, '$40\\ \\text{MHz}/128=312.5$ kHz.')]
  ]}),

SL({ id:'m4-ex-wifi-b', ey:'Chapter 4 · Worked example', title:'Worked example: an OFDM Wi-Fi signal (2/2)', hd:'Worked Example: An OFDM Wi-Fi Signal (2/2)',
  obj:'Find the symbol time with the guard interval, the guard share and the highest data rate.',
  kw:'worked example wi-fi symbol time 4 microseconds guard share 20 percent 54 mbps 48 data 6 bits 3/4 rate occupied 16.25 mhz',
  fig:figWifi, cap:'The same channel. The occupied band is $52\\times312.5$ kHz $=16.25$ MHz.',
  cards:[
    eq('Step 3 · Symbol time and guard share', 'T_{\\text{sym}}=T+T_g=3.2+0.8=4\\ \\mu\\text{s},\\qquad\\frac{T_g}{T_{\\text{sym}}}=\\frac{0.8}{4}=20\\%',
      'The guard interval is the cyclic prefix. It is a share of the whole symbol, here $20\\%$.'),
    [1, eq('Step 4 · Rate', 'R=\\frac{48\\times\\log_2 64\\times\\frac34}{4\\ \\mu\\text{s}}=\\frac{48\\times6\\times0.75}{4\\ \\mu\\text{s}}=\\frac{216\\ \\text{bits}}{4\\ \\mu\\text{s}}=54\\ \\text{Mb/s}',
      'Only $48$ data subcarriers carry bits. $64$-QAM gives $6$ bits a symbol, and the code keeps $3/4$ of them.')],
    [1, ok('Solution', 'Spacing $312.5$ kHz, useful time $3.2\\ \\mu$s, symbol time $4\\ \\mu$s, guard share $20\\%$, rate $54$ Mb/s.')],
    [2, err('Common error: count all $64$ subcarriers as data. $12$ are empty and $4$ carry pilots, so $48$ carry data.')]
  ]}),

SL({ id:'m4-chain', ey:EY2, title:'One OFDM symbol: IFFT out, FFT in',
  obj:'Describe the OFDM transmitter and receiver as an IFFT, a prefix, the channel, a prefix removal and an FFT.',
  kw:'ofdm transmitter receiver chain ifft fft serial parallel cyclic prefix channel division per subcarrier x[n] n point',
  fig:figTxRx, cap:'The chain. The top row is the transmitter and the bottom row the receiver, which runs from left to right.',
  cards:[
    def('Chain', 'The transmitter turns $N$ data symbols $X[k]$ into $N$ time samples with an inverse FFT, adds the prefix and sends. The receiver drops the prefix and takes an FFT.'),
    [1, eq('IFFT at the transmitter', 'x[n]=\\frac{1}{\\sqrt N}\\sum_{k=0}^{N-1}X[k]\\,e^{j2\\pi kn/N},\\qquad n=0,\\dots,N-1',
      'These are $N$ samples of the sum of the subcarriers $e^{j2\\pi kt/T}$, taken at $t=nT/N$.')],
    [1, warn('Assumptions', 'The channel is constant during one symbol, and the receiver is synchronized to the start of the symbol.')],
    [2, gv('An OFDM symbol has $N=64$ subcarriers.', 'The IFFT turns', 'm4-chain', ['$64$ symbols into $64$ time samples','$64$ samples into one symbol','one symbol into $64$ samples'], 0, 'The IFFT has $N$ inputs and $N$ outputs.')]
  ]}),

SL({ id:'m4-dft', ey:EY2, title:'The FFT as the inverse of the IFFT (derivation)', hd:'The FFT as the Inverse of the IFFT (Derivation)',
  obj:'Derive that the FFT returns the symbols the IFFT started from, using the sum of $N$-th roots of unity.',
  kw:'derivation dft idft inverse unitary roots of unity geometric series sum zero n delta orthonormal 1/sqrt n',
  fig:figPhasors, cap:'The eight phasors $e^{j2\\pi n/8}$ for $n=0,\\dots,7$. They sum to the green point at $0$.',
  cards:[
    eq('Step 1 · Substitute', '\\hat X[l]=\\frac1{\\sqrt N}\\sum_{n=0}^{N-1}x[n]\\,e^{-j2\\pi ln/N}=\\frac1N\\sum_{k=0}^{N-1}X[k]\\sum_{n=0}^{N-1}e^{j2\\pi(k-l)n/N}',
      'Insert $x[n]$ from the IFFT and swap the order of the two sums.'),
    [1, eq('Step 2 · The inner sum, $k\\ne l$', '\\sum_{n=0}^{N-1}r^{\\,n}=\\frac{1-r^{N}}{1-r}=0,\\qquad r=e^{j2\\pi(k-l)/N}\\ne1,\\;\\;r^{N}=1',
      'A geometric series. The phasors are equally spaced around the circle and cancel, as in the figure. For $k=l$ each term is $1$ and the sum is $N$.')],
    [1, eq('Step 3 · Result', '\\hat X[l]=\\frac1N\\cdot X[l]\\cdot N=X[l]',
      'Only the term $k=l$ survives. The factor $1/\\sqrt N$ in both transforms makes each one unitary: it keeps energy.')],
    [2, warn('Scale factors', 'A different convention puts $1/N$ on the inverse only. Only the total factor $1/N$ matters, and it cancels in the one-tap division by $H[k]$.')]
  ]}),

SL({ id:'m4-fft', ey:EY2, title:'Fast Fourier transform',
  obj:'Count the multiplications of a direct transform and of a radix-2 FFT and compare them.',
  kw:'fft cost direct dft n squared radix 2 n/2 log2 n multiplications ratio 21.3 372.4 683 butterfly divide halves',
  fig:figFft, cap:'Multiplications of the direct sum (red) and of the FFT (green), with the ratio above each pair. The vertical scale is logarithmic.',
  cards:[
    def('Direct transform', 'Each of the $N$ outputs is a sum of $N$ products. The direct transform costs $N^2$ complex multiplications.'),
    [1, eq('Radix-2 split', 'C(N)=2\\,C\\!\\Big(\\frac N2\\Big)+\\frac N2\\;\\Rightarrow\\;C(N)=\\frac N2\\log_2N',
      'Split the sum into even and odd samples. Each half is an $N/2$-point transform. Joining them costs $N/2$ multiplications by $e^{-j2\\pi k/N}$. Apply this $\\log_2N$ times.')],
    [1, eq('Ratio', '\\frac{N^2}{\\tfrac N2\\log_2N}:\\quad N=64:\\ 21.3,\\qquad N=2048:\\ 372.4,\\qquad N=4096:\\ 683',
      'For $N=2048$: $2048^2=4\\,194\\,304$ against $11\\,264$. Only multiplications are counted.')],
    [2, gv('An FFT has $N=1024$.', 'It uses about this many complex multiplications:', 'm4-fft', ['$5\\,120$','$1\\,048\\,576$','$1\\,024$'], 0, '$\\tfrac{1024}{2}\\times10=5120$.')]
  ]}),

SL({ id:'m4-echo-ofdm', ey:EY2, title:'Echoes reach into the next symbol',
  obj:'Name the two ways an echo harms OFDM and show that an empty gap stops only the first.',
  kw:'ofdm echo isi between symbols loss of orthogonality gap guard empty prefix zero padding next symbol window',
  fig:figEchoOfdm, cap:'An echo of symbol $n$ (red) lands inside the window of symbol $n+1$. The figure is a sketch.',
  cards:[
    def('Two harms', 'An echo of symbol $n$ falls on symbol $n+1$. This is ISI between symbols. It also breaks the whole number of cycles that the receiver relies on <i>inside</i> a symbol.'),
    [1, warn('An empty gap helps half', 'A quiet gap longer than the echoes keeps symbol $n$ out of symbol $n+1$. But the echo of the subcarrier then starts late and has a partial cycle. Orthogonality is lost anyway.')],
    [1, ok('The prefix does both', 'A copy of the tail keeps the signal periodic. Each subcarrier still shows a whole number of cycles in the window. The next scenes show why.')],
    [2, gv('A gap is left empty between OFDM symbols.', 'Subcarriers inside the window are', 'm4-echo-ofdm', ['no longer orthogonal','still orthogonal','unaffected by the channel'], 0, 'The echoed signal is cut in the window, so it is not a whole number of cycles.')]
  ]}),

SL({ id:'m4-cp', ey:EY2, title:'The cyclic prefix',
  obj:'Define the cyclic prefix as a copy of the tail of the useful part, placed before it and discarded by the receiver.',
  kw:'cyclic prefix copy tail useful part before discard receiver window length mu samples guard interval overhead',
  fig:() => figCp(false), cap:'One OFDM symbol: the prefix (green) repeats the last part of the useful part (blue). The prefix is sent first.',
  cards:[
    def('Cyclic prefix', 'The <b>cyclic prefix</b> is a copy of the last $\\mu$ samples of the useful part, sent before it. The receiver discards it.'),
    [1, eq('Definition', '\\tilde x[n]=x[(n)\\bmod N],\\qquad n=-\\mu,\\dots,N-1',
      'The $\\mu$ extra samples at the front continue the sequence backwards, as if it were periodic with period $N$. The symbol is now $N+\\mu$ samples long.')],
    [1, warn('Cost', 'The prefix takes time and power but carries no new data. It is the price of the flat-channel behaviour of every subcarrier.')],
    [2, gv('An OFDM symbol has $N=64$ and a prefix of $\\mu=16$ samples.', 'The symbol sent has', 'm4-cp', ['$80$ samples','$64$ samples','$48$ samples'], 0, '$N+\\mu=80$.')]
  ]}),

SL({ id:'m4-cp-b', ey:EY2, title:'The prefix as a copy (derivation)', hd:'The Prefix as a Copy (Derivation)',
  obj:'Derive that, with a prefix at least as long as the channel memory, the linear convolution becomes a circular one.',
  kw:'derivation cyclic prefix linear convolution circular convolution channel memory mu taps modulo n receiver window',
  fig:() => figCp(true), cap:'The receiver keeps only the window after the prefix. The echoes in the prefix region come from the previous symbol and are thrown away.',
  cards:[
    eq('Step 1 · Output of the channel', 'y[n]=\\sum_{k=0}^{\\mu}h_k\\,\\tilde x[n-k],\\qquad n=0,\\dots,N-1',
      'The channel has $\\mu+1$ taps $h_0,\\dots,h_\\mu$. It reaches back at most $\\mu$ samples. The prefix has $N_{cp}\\ge\\mu$ samples.'),
    [1, eq('Step 2 · Use the copy', '\\tilde x[n-k]=x[(n-k)\\bmod N]\\quad\\text{for }0\\le n\\le N-1,\\;0\\le k\\le\\mu',
      'Here $n-k\\ge-\\mu\\ge-N_{cp}$, so the reach-back lands in the prefix, which equals the periodic continuation of $x$.')],
    [1, eq('Step 3 · Circular convolution', 'y[n]=\\sum_{k=0}^{\\mu}h_k\\,x[(n-k)\\bmod N]=\\big(h\\circledast x\\big)[n]',
      'This is the definition of circular convolution of length $N$. It needs $N_{cp}\\ge\\mu$.')],
    [2, warn('Condition', 'The prefix must be at least as long as the channel memory: $N_{cp}\\ge\\mu=L-1$ for an $L$-tap channel. A shorter prefix leaves samples that depend on the previous symbol.')]
  ]}),

SL({ id:'m4-cp-c', ey:EY2, title:'Circular convolution and the DFT (derivation)', hd:'Circular Convolution and the DFT (Derivation)',
  obj:'Derive that the DFT of a circular convolution is the product of the DFTs, so each subcarrier sees one gain.',
  kw:'derivation circular convolution dft product y[k]=h[k]x[k] subcarrier gain prefix too short error 0.22 numerical check',
  fig:figSubSpec, cap:'Each subcarrier is an eigenfunction: it comes out of the channel with the same shape, scaled by $H[k]$.',
  cards:[
    eq('Step 1 · DFT of the output', 'Y[k]=\\sum_{n=0}^{N-1}y[n]\\,e^{-j2\\pi kn/N}=\\sum_{n=0}^{N-1}\\sum_{m=0}^{\\mu}h_m\\,x[(n-m)\\bmod N]\\,e^{-j2\\pi kn/N}',
      'In this scene the DFT has no scale factor: $X[k]=\\sum_n x[n]e^{-j2\\pi kn/N}$.'),
    [1, eq('Step 2 · Shift the index', 'n-m\\to n^{\\prime}:\\quad Y[k]=\\sum_{m=0}^{\\mu}h_m\\,e^{-j2\\pi km/N}\\sum_{n^{\\prime}=0}^{N-1}x[n^{\\prime}]\\,e^{-j2\\pi kn^{\\prime}/N}',
      'The modulo makes the shifted sequence run over one full period, so the sum over $n^{\\prime}$ is a full DFT.')],
    [1, eq('Step 3 · Product', 'Y[k]=H[k]\\,X[k],\\qquad H[k]=\\sum_{m=0}^{\\mu}h_m\\,e^{-j2\\pi km/N}',
      'The channel acts on subcarrier $k$ as a single complex number $H[k]$. Numerically, with $64$ subcarriers and a prefix of $16$, the largest error is $10^{-15}$. With a prefix of $2$ it is of the order of $0.3$, for symbols of size $1.4$.')],
    [2, warn('Common error', 'Common error: keep the prefix samples in the FFT window. The window must start after the prefix, or the product rule fails. A prefix longer than the memory leaves room to start a few samples early, but then each $H[k]$ gains a linear phase.')]
  ]}),

SL({ id:'m4-onetap', ey:EY2, title:'One-tap equalizer',
  obj:'Divide each subcarrier by its channel gain and see that this undoes the distortion but keeps the SNR of each subcarrier.',
  kw:'one tap equalizer frequency domain division h[k] 16-qam simulation 64 subcarriers channel taps 1 0.6 0.3 noise enhancement snr unchanged',
  figs:[[() => figOneTap(false), 'Received subcarrier values: rotated and scaled.'], [() => figOneTap(true), 'After the division by $H[k]$: back on the $16$-QAM grid.']],
  cards:[
    def('One-tap equalizer', 'After the FFT, subcarrier $k$ is $Y[k]=H[k]X[k]+W[k]$. The <b>one-tap equalizer</b> multiplies by $1/H[k]$ for each $k$, where $H[k]\\ne0$. One complex multiplication each.'),
    [1, eq('Estimate and noise', '\\hat X[k]=\\frac{Y[k]}{H[k]}=X[k]+\\frac{W[k]}{H[k]}',
      'Simulation: $64$ subcarriers, $8$ symbols of $16$-QAM, channel taps $1$, $0.6$ and $0.3$ at $0$, $3$ and $7$ samples, and a little noise.')],
    [1, warn('Noise follows the signal', 'Where $|H[k]|$ is small the noise is divided by a small number. But the signal was scaled by the same $H[k]$, so the SNR of that subcarrier does not change. The dips here reach $0.1$ in amplitude.')],
    [2, err('Common error: divide by $H[k]$ without knowing it. The receiver needs an estimate of $H[k]$, found from pilots (next scenes).')]
  ]}),

SL({ id:'m4-prefix-len', ey:EY2, title:'Prefix length',
  obj:'Choose the prefix from the longest echo, not the RMS delay spread, and compute its overhead.',
  kw:'prefix length maximum excess delay rms delay spread two equal paths 0.3 microseconds overhead tcp/(t+tcp) 6.6 percent 20 percent 4.69 16.7 goldsmith mu/n',
  fig:figOverhead, cap:'Overhead $T_{cp}/(T+T_{cp})$ for $T=66.7\\ \\mu$s. The two dots are the normal ($4.69\\ \\mu$s) and extended ($16.7\\ \\mu$s) prefix of LTE.',
  cards:[
    eq('Length and overhead', 'T_{cp}\\ge\\tau_{\\max},\\qquad\\text{overhead}=\\frac{T_{cp}}{T+T_{cp}}',
      '$\\tau_{\\max}$ is the delay of the last echo with noticeable power. Overhead is the share of the symbol time spent on the prefix.'),
    [1, warn('RMS is not enough', 'Two equal paths at $0$ and $0.6\\ \\mu$s have an RMS spread of $0.3\\ \\mu$s, but a prefix of $0.3\\ \\mu$s is too short for the last echo.')],
    [1, def('Two ratios', 'This course divides by the whole symbol, $T_{cp}/(T+T_{cp})$, so $4.69\\ \\mu$s costs $6.6\\%$ and $16.7\\ \\mu$s costs $20\\%$. Another convention divides the prefix duration by $T$, which gives $\\mu/N=7.0\\%$ and $25\\%$.')],
    [2, gv('$T=66.7\\ \\mu$s and $T_{cp}=4.69\\ \\mu$s.', 'The overhead is about', 'm4-prefix-len', ['$6.6\\%$','$4.7\\%$','$14\\%$'], 0, '$4.69/(66.7+4.69)=0.0657$.')]
  ]}),

SL({ id:'m4-ex-cp', ey:'Chapter 4 · Worked example', title:'Worked example: choosing the prefix (1/2)', hd:'Worked Example: Choosing the Prefix (1/2)',
  obj:'Find the useful symbol time and check that the normal prefix covers an echo of $3\\ \\mu$s.',
  kw:'worked example prefix choose 15 khz spacing echoes 3 microseconds useful time 66.7 normal 4.69 extended 16.7',
  fig:figOverhead, cap:'The two LTE prefixes against the echo of $3\\ \\mu$s. The next scene finds their cost.',
  cards:[
    def('Given', 'An OFDM link has $15$ kHz subcarrier spacing. The channel has echoes up to $3\\ \\mu$s. The normal prefix is $4.69\\ \\mu$s and the extended prefix $16.7\\ \\mu$s.<div class="nsep"></div>(a) Find the useful symbol time.<br>(b) Is the normal prefix long enough?<br>(c) What share of time does each prefix cost?'),
    [1, eq('Step 1 · Useful time', 'T=\\frac1{\\Delta f}=\\frac{1}{15\\ \\text{kHz}}=66.7\\ \\mu\\text{s}', 'The spacing fixes the useful time.')],
    [1, eq('Step 2 · Compare', 'T_{cp}=4.69\\ \\mu\\text{s}>\\tau_{\\max}=3\\ \\mu\\text{s}',
      'The condition $T_{cp}\\ge\\tau_{\\max}$ holds. The normal prefix is long enough.')],
    [2, gv('The longest echo is $6\\ \\mu$s.', 'The normal prefix of $4.69\\ \\mu$s is', 'm4-ex-cp', ['too short','long enough','longer than needed'], 0, '$4.69<6$.')]
  ]}),

SL({ id:'m4-ex-cp-b', ey:'Chapter 4 · Worked example', title:'Worked example: choosing the prefix (2/2)', hd:'Worked Example: Choosing the Prefix (2/2)',
  obj:'Compute the overhead of the normal and the extended prefix.',
  kw:'worked example prefix overhead 6.6 percent 20 percent normal extended tcp/(t+tcp) trade off',
  fig:figOverhead, cap:'The two prefixes on the overhead curve.',
  cards:[
    eq('Step 3 · Overhead', '\\frac{4.69}{66.7+4.69}=6.6\\%,\\qquad\\frac{16.7}{66.7+16.7}=20\\%',
      'Overhead is the prefix divided by the total symbol time.'),
    [1, ok('Solution', '$T=66.7\\ \\mu$s. The normal prefix covers $3\\ \\mu$s and costs $6.6\\%$. The extended prefix costs $20\\%$ and covers echoes up to $16.7\\ \\mu$s. It is not needed for this $3\\ \\mu$s echo.')],
    [2, err('Common error: always pick the longest prefix to be safe. That wastes $13$ points of throughput when the echoes are short.')]
  ]}),

SL({ id:'m4-pilots', ey:EY2, title:'Pilots and channel estimation',
  obj:'Explain how pilot subcarriers give $H[k]$ at some points and how the rest is interpolated.',
  kw:'pilots channel estimation known symbols interpolation least squares h[k] time frequency grid reference signals lte wi-fi 4 pilots',
  fig:figPilots, cap:'A sketch of pilots (red) in the time-frequency grid. The pattern resembles the reference signals of LTE but is not an exact copy.',
  cards:[
    def('Pilots', 'To divide by $H[k]$ the receiver must know it. The transmitter inserts <b>pilots</b>: known symbols at known places in the grid.'),
    [1, eq('Estimate at a pilot', '\\hat H[k_p]=\\frac{Y[k_p]}{X[k_p]}=H[k_p]+\\frac{W[k_p]}{X[k_p]}',
      'The pilot symbol $X[k_p]$ is known, so one division gives the channel there. The noise on the estimate is $W[k_p]/X[k_p]$, with variance $\\sigma_W^2/|X[k_p]|^2$.')],
    [1, warn('Fill the gaps', 'Between pilots the estimate is interpolated in frequency and in time. This works when pilots are closer than the coherence bandwidth and the coherence time.')],
    [2, err('Common error: place pilots further apart than $B_c$. The interpolated estimate then misses the dips of $|H|$.')]
  ]}),

SL({ id:'m4-papr', ey:EY2, title:'The price of OFDM: peak power',
  obj:'Define the peak-to-average power ratio and state its maximum, its typical value and the single-carrier value.',
  kw:'papr peak to average power ratio ofdm n subcarriers maximum n 18 db 64 sine 3 db mean 7.4 db 99.9 percent 10.6 db single carrier 4.1 db power amplifier backoff',
  fig:figPapr, cap:'Probability that the PAPR exceeds a level, for $N=16$, $64$ and $256$ subcarriers.',
  cards:[
    def('PAPR', 'The <b>peak-to-average power ratio</b> compares the largest instantaneous power with the mean. A high value forces the power amplifier to run far below its limit.'),
    [1, eq('Definition and maximum', '\\text{PAPR}=\\frac{\\max|x|^2}{\\mathrm E\\,|x|^2},\\qquad\\text{PAPR}_{\\max}=N\\;(18.1\\ \\text{dB for }N=64)',
      'A constant-envelope signal has $0$ dB and a sine has $3$ dB. With unit mean power per sample, $N$ subcarriers that line up in phase reach power $N$.')],
    [1, warn('Typical values', '$64$ QPSK subcarriers, $4\\times$ oversampled: mean $7.4$ dB, $10.6$ dB exceeded once in $1000$ symbols. A QPSK single carrier with raised-cosine pulses of roll-off $0.35$: mean $4.1$ dB.')],
    [2, gv('An OFDM symbol has $N=256$ subcarriers.', 'Its largest possible PAPR is', 'm4-papr', ['$24.1$ dB','$8$ dB','$256$ dB'], 0, '$10\\log_{10}256=24.1$ dB.')]
  ]}),

SL({ id:'m4-papr-b', ey:EY2, title:'The PAPR distribution (derivation)', hd:'The PAPR Distribution (Derivation)',
  obj:'Derive the probability that the PAPR of OFDM exceeds a level, under a Gaussian approximation of the samples.',
  kw:'derivation papr distribution ccdf 1-(1-exp(-p0))^n gaussian approximation central limit rayleigh envelope exponential power 10.4 db n 64',
  fig:figPapr, cap:'The same curves. The horizontal line is a probability of $10^{-3}$. For $N=64$ it is crossed at $10.4$ dB.',
  cards:[
    eq('Step 1 · One sample', 'P\\big(|x[n]|^2>P_0\\,\\sigma^2\\big)=e^{-P_0}',
      'For large $N$, $x[n]$ is a sum of many independent terms. Assume it is circularly symmetric complex Gaussian with fixed mean power $\\sigma^2$. Then $|x|^2$ is exponential with mean $\\sigma^2$.'),
    [1, eq('Step 2 · All samples stay below', 'P(\\text{all }N\\text{ samples}\\le P_0\\sigma^2)=\\big(1-e^{-P_0}\\big)^N',
      'Treat the $N$ samples as independent. This is an approximation: the samples of an IFFT output are uncorrelated, not independent.')],
    [1, eq('Step 3 · Exceed', 'P(\\text{PAPR}>P_0)=1-\\big(1-e^{-P_0}\\big)^N\\;\\Rightarrow\\;N=64,\\;P=10^{-3}:\\;P_0=11.07=10.4\\ \\text{dB}',
      'Set the probability to $10^{-3}$ and solve for $P_0$. The simulation with oversampling gives $10.6$ dB.')],
    [2, ok('Result', 'The PAPR grows only as $\\ln N$ in typical cases, far below the worst case $N$. It still costs several dB of amplifier backoff.')]
  ]}),

SL({ id:'m4-cfo', ey:EY2, title:'Sensitivity to frequency offset',
  obj:'See that a frequency offset spoils orthogonality and that the leakage depends on the offset in units of the spacing.',
  kw:'frequency offset ici intercarrier interference leakage delta spacing doppler oscillator 5 ghz 1 ppm 5 khz 0.016 leakage 1-sinc2',
  fig:figIci, cap:'Share of a subcarrier\'s power that leaks into other subcarriers, against the offset $\\delta$ measured in subcarrier spacings. The dot is $\\delta=0.052$.',
  cards:[
    def('Offset', 'A carrier-frequency offset $\\Delta f_{\\text{off}}$ comes from oscillator error or Doppler shift. It moves all subcarriers off the sampling points of the others. Measure it in spacings: $\\delta=\\Delta f_{\\text{off}}/\\Delta f$.'),
    [1, eq('Leakage', '\\text{leakage}=1-\\operatorname{sinc}^2(\\delta)\\approx\\frac{(\\pi\\delta)^2}{3}\\quad(\\delta\\ll1)',
      'The next scene derives this for a continuous-time subcarrier, with $\\operatorname{sinc}(x)=\\sin(\\pi x)/(\\pi x)$. Doubling the offset quadruples the leakage.')],
    [1, warn('Example', 'A $1$ ppm oscillator at $5$ GHz is off by $5$ kHz. With $312.5$ kHz spacing, $\\delta=0.016$ and the leakage is $8.4\\times10^{-4}$.')],
    [2, gv('The spacing is $15$ kHz and the offset is $1.5$ kHz.', 'The offset is', 'm4-cfo', ['$0.1$ spacing','$0.01$ spacing','$1$ spacing'], 0, '$1.5/15=0.1$.')]
  ]}),

SL({ id:'m4-cfo-b', ey:EY2, title:'Leakage from a frequency offset (derivation)', hd:'Leakage From a Frequency Offset (Derivation)',
  obj:'Derive the inner products between a shifted subcarrier and the others, and sum their power.',
  kw:'derivation ici inner product shifted subcarrier sinc m+delta sum of squares identity one minus sinc squared small delta pi delta squared over 3',
  fig:figIci, cap:'The leakage curve $1-\\operatorname{sinc}^2\\delta$, with $\\operatorname{sinc}(x)=\\sin(\\pi x)/(\\pi x)$.',
  cards:[
    eq('Step 1 · Inner product', 'I_m=\\int_0^{T}e^{j2\\pi(m+\\delta)t/T}\\,dt=\\frac{T\\big(e^{j2\\pi(m+\\delta)}-1\\big)}{j2\\pi(m+\\delta)},\\qquad|I_m|=T\\,|\\operatorname{sinc}(m+\\delta)|',
      'A received subcarrier $k$ shifted by $\\delta$ spacings is correlated with subcarrier $k-m$. For $\\delta=0$ only $m=0$ is non-zero.'),
    [1, eq('Step 2 · Powers add to one', '\\sum_{m=-\\infty}^{\\infty}\\operatorname{sinc}^2(m+\\delta)=1',
      'This is Parseval for samples of a band-limited pulse. The samples at spacing $1$ of a unit-energy pulse have total energy $1$.')],
    [1, eq('Step 3 · Leakage', '\\text{leakage}=\\sum_{m\\ne0}\\operatorname{sinc}^2(m+\\delta)=1-\\operatorname{sinc}^2(\\delta)\\approx\\frac{\\pi^2\\delta^2}{3}',
      'The $m=0$ term is the wanted part. Here $\\operatorname{sinc}(x)=\\sin(\\pi x)/(\\pi x)$. Use $\\operatorname{sinc}\\delta\\approx1-\\pi^2\\delta^2/6$ for small $\\delta$. For $\\delta=0.1$ the leakage is $3.2\\%$.')],
    [2, ok('Result', 'Leakage grows as $\\delta^2$. Wide spacing makes $\\delta$ small, so high-Doppler links use wide spacing.')]
  ]}),

SL({ id:'m4-lte-grid', ey:EY2, title:'The LTE resource grid',
  obj:'Describe the LTE time-frequency grid and compute the width of a resource block.',
  kw:'lte resource grid resource element resource block 12 subcarriers 15 khz 180 khz 7 symbols slot 0.5 ms normal prefix 14 symbols subframe',
  fig:figLteGrid, cap:'Two slots of the LTE grid. The blue box is one resource block: $12$ subcarriers by $7$ symbols.',
  cards:[
    def('Resource element and block', 'One subcarrier in one symbol is a <b>resource element</b>. A <b>resource block</b> is $12$ subcarriers for one slot of $7$ symbols (normal prefix).'),
    [1, eq('Width and time', '12\\times15\\ \\text{kHz}=180\\ \\text{kHz},\\qquad\\text{slot}=0.5\\ \\text{ms}',
      'The base station assigns resource blocks to users. A subframe is two slots, $1$ ms, with $14$ symbols.')],
    [2, gv('A user is given $5$ resource blocks.', 'The bandwidth of those subcarriers is', 'm4-lte-grid', ['$900$ kHz','$180$ kHz','$60$ kHz'], 0, '$5\\times180=900$ kHz.')]
  ]}),

SL({ id:'m4-lte-num', ey:EY2, title:'LTE numbers',
  obj:'Derive the LTE symbol time, the two prefix lengths and the slot duration from the sample time $1/30.72$ MHz.',
  kw:'lte numerology sample time 30.72 mhz ts 2048 144 160 512 prefix 4.69 5.21 16.67 slot 15360 ts 0.5 ms share 6.67 percent 20 percent',
  fig:figSlot, cap:'One LTE slot, drawn to scale. Green is prefix, blue is useful part. The first symbol of the normal slot has a longer prefix.',
  cards:[
    eq('Basic unit', 'T_u=\\frac1{30.72\\ \\text{MHz}},\\qquad T=2048\\,T_u=\\frac{2048}{30.72\\ \\text{MHz}}=66.67\\ \\mu\\text{s}=\\frac{1}{15\\ \\text{kHz}}',
      'The FFT has $2048$ points and runs at $30.72$ MHz. The spacing $30.72\\ \\text{MHz}/2048$ is $15$ kHz.'),
    [1, eq('Prefix lengths', 'T_{cp}=144\\,T_u=4.69\\ \\mu\\text{s}\\ (160\\,T_u=5.21\\ \\mu\\text{s}\\ \\text{first}),\\qquad T_{cp}^{\\text{ext}}=512\\,T_u=16.67\\ \\mu\\text{s}',
      'The first symbol of each slot has a slightly longer normal prefix.')],
    [1, eq('The slot closes', '7\\cdot2048+160+6\\cdot144=15360\\,T_u=0.5\\ \\text{ms}=6\\,(2048+512)\\,T_u',
      'Both prefix types fill exactly one slot. The prefix takes $1-14336/15360=6.67\\%$ of the normal slot and $20\\%$ of the extended slot.')],
    [2, warn('Common error', 'Common error: give every symbol of the slot the same prefix. The first normal prefix is longer so that the slot is exactly $0.5$ ms.')]
  ]}),

SL({ id:'m4-ex-lte', ey:'Chapter 4 · Worked example', title:'Worked example: a 20 MHz LTE carrier', hd:'Worked Example: A 20 MHz LTE Carrier',
  obj:'Find the number of subcarriers, their bandwidth, the FFT size and the sampling rate of a $20$ MHz LTE carrier.',
  kw:'worked example lte 20 mhz 100 resource blocks 1200 subcarriers 18 mhz 90 percent fft 2048 30.72 mhz sampling rate',
  fig:figLteGrid, cap:'One resource block of the grid. The carrier has $100$ of them side by side.',
  cards:[
    def('Given', 'An LTE carrier of $20$ MHz has $100$ resource blocks. The subcarrier spacing is $15$ kHz.<div class="nsep"></div>(a) How many subcarriers are in the grid and what bandwidth do they fill?<br>(b) What FFT size and sampling rate fit?'),
    [1, eq('Step 1 · Subcarriers and bandwidth', '100\\times12=1200,\\qquad1200\\times15\\ \\text{kHz}=18\\ \\text{MHz}=90\\%\\ \\text{of }20\\ \\text{MHz}',
      'The other $10\\%$ is a guard band at the edges of the channel.')],
    [1, eq('Step 2 · FFT size', '2^{10}=1024<1200\\le2048=2^{11}\\;\\Rightarrow\\;N=2048,\\qquad f_s=2048\\times15\\ \\text{kHz}=30.72\\ \\text{MHz}',
      'The FFT must hold all $1200$ subcarriers. The next power of two is $2048$. The sampling rate is $N\\Delta f$.')],
    [2, gv('A carrier has $50$ resource blocks.', 'The number of subcarriers is', 'm4-ex-lte', ['$600$','$50$','$1200$'], 0, '$50\\times12=600$.')]
  ]}),

SL({ id:'m4-nr', ey:EY2, title:'5G NR: scalable subcarrier spacing',
  obj:'Compute the useful time, the prefix, the slot and the symbol time for 5G NR spacings of $15\\times2^{\\mu}$ kHz.',
  kw:'5g nr numerology scalable subcarrier spacing 15 30 60 120 khz mu useful time prefix 144 slot 1 ms 71.4 35.7 17.8 8.9 microseconds',
  fig:figNr, cap:'Symbol time with prefix for $\\mu=0$ to $3$. Each step doubles the spacing and halves the symbol.',
  cards:[
    eq('NR numerology', '\\Delta f=15\\times2^{\\mu}\\ \\text{kHz},\\qquad T=\\frac1{\\Delta f},\\qquad T_{cp}=\\frac{144\\,T_u}{2^{\\mu}},\\qquad\\text{average slot}=\\frac{1\\ \\text{ms}}{2^{\\mu}}',
      'A slot holds $14$ symbols with the normal prefix. Only $\\mu=0$ to $3$ are shown. The standard defines more values.'),
    [1, eq('Symbol with prefix', '\\mu=0:\\ 66.67+4.69=71.4\\ \\mu\\text{s};\\quad\\mu=1:\\ 35.7;\\quad\\mu=2:\\ 17.8;\\quad\\mu=3:\\ 8.9',
      'The prefix share stays about $6.6\\%$ because $T_{cp}$ and $T$ both halve. The first symbol of each half-subframe has a slightly longer prefix. These values are for the other symbols.')],
    [2, gv('NR uses $\\mu=2$.', 'The subcarrier spacing and the slot are', 'm4-nr', ['$60$ kHz and $0.25$ ms','$30$ kHz and $0.5$ ms','$120$ kHz and $0.125$ ms'], 0, '$15\\times4=60$ kHz and $1/4$ ms.')]
  ]}),

SL({ id:'m4-nr-b', ey:EY2, title:'Choosing the spacing',
  obj:'Weigh the shorter prefix of a wide spacing against its smaller sensitivity to Doppler shift.',
  kw:'choosing spacing nr trade off prefix shorter echoes doppler share fd over delta f 20.7 10.4 5.2 2.6 percent 3111 hz sub 7 ghz mmwave',
  figs:[[() => figNrCp({h:170}), 'The normal prefix against a $0.3\\ \\mu$s echo (red line).'], [() => figNrDop({h:170}), 'A Doppler shift of $3.1$ kHz as a share of each spacing.']],
  cards:[
    def('A trade-off', 'A wider spacing shortens the symbol and so the prefix. It also makes a given Doppler shift a smaller part of the spacing.'),
    [1, eq('Two conditions', 'T_{cp}=\\frac{144\\,T_u}{2^{\\mu}}\\ge\\tau_{\\max},\\qquad\\delta=\\frac{f_D}{\\Delta f}\\ \\text{small}',
      'Narrow spacing: long prefix, large $\\delta$. Wide spacing: short prefix, small $\\delta$.')],
    [1, warn('In practice', 'Large cells below $7$ GHz use $15$ to $60$ kHz: long echoes, low Doppler. Millimetre-wave links use $60$ and $120$ kHz: short echoes, large Doppler. This is a simplification of the standard.')],
    [2, gv('The Doppler shift is $3.1$ kHz.', 'Its share of a $15$ kHz spacing is', 'm4-nr-b', ['$20.7\\%$','$2.1\\%$','$5.2\\%$'], 0, '$3111/15000=0.207$.')]
  ]}),

SL({ id:'m4-ex-nr', ey:'Chapter 4 · Worked example', title:'Worked example: prefix and Doppler at 28 GHz (1/2)', hd:'Worked Example: Prefix and Doppler at 28 GHz (1/2)',
  obj:'Find the maximum Doppler shift of a car at $120$ km/h on a $28$ GHz carrier.',
  kw:'worked example 28 ghz 120 km/h doppler 3111 hz wavelength 10.71 mm nr 60 khz 120 khz echo 0.3 microseconds',
  fig:figNrDop, cap:'The Doppler shift of $3.1$ kHz as a share of each spacing. The next scene reads $60$ and $120$ kHz.',
  cards:[
    def('Given', 'A 5G NR link at $28$ GHz serves a car at $120$ km/h. The last echo is assumed to be $0.3\\ \\mu$s. The spacing can be $60$ or $120$ kHz.<div class="nsep"></div>(a) What is the maximum Doppler shift?<br>(b) Compare it with each spacing. Does the prefix cover the echo?'),
    [1, eq('Step 1 · Speed and wavelength', 'v=\\frac{120}{3.6}=33.3\\ \\text{m/s},\\qquad\\lambda=\\frac{c}{f}=\\frac{3\\times10^{8}}{28\\times10^{9}}=10.71\\ \\text{mm}', 'Convert km/h to m/s by dividing by $3.6$.')],
    [1, eq('Step 2 · Doppler shift', 'f_D=\\frac{v}{\\lambda}=\\frac{33.3}{0.01071}=3111\\ \\text{Hz}', 'As in Chapter 2: $f_D=v/\\lambda$ for a path straight ahead.')],
    [2, gv('A car at $60$ km/h uses a $28$ GHz carrier.', 'The Doppler shift is about', 'm4-ex-nr', ['$1.6$ kHz','$3.1$ kHz','$6.2$ kHz'], 0, 'Half the speed gives half of $3111$ Hz.')]
  ]}),

SL({ id:'m4-ex-nr-b', ey:'Chapter 4 · Worked example', title:'Worked example: prefix and Doppler at 28 GHz (2/2)', hd:'Worked Example: Prefix and Doppler at 28 GHz (2/2)',
  obj:'Compare the Doppler shift with each spacing and check the prefix against the echo.',
  kw:'worked example doppler share 5.2 percent 2.6 percent prefix 1.17 0.59 microseconds longer than 0.3 echo leakage 0.88 percent',
  fig:figNrCp, cap:'The prefixes of $60$ kHz ($\\mu=2$) and $120$ kHz ($\\mu=3$) are the third and fourth bars. Both are above the echo.',
  cards:[
    eq('Step 3 · Share of the spacing', '\\frac{3.1}{60}=5.2\\%,\\qquad\\frac{3.1}{120}=2.6\\%',
      'The shift in spacings is $\\delta=0.052$ and $0.026$. By the leakage formula $1-\\operatorname{sinc}^2\\delta$, with $\\operatorname{sinc}(x)=\\sin(\\pi x)/(\\pi x)$, this is $0.88\\%$ and $0.22\\%$ of the power.'),
    [1, eq('Step 4 · Prefix', 'T_{cp}=\\frac{144}{30.72\\ \\text{MHz}\\times2^{\\mu}}=1.17\\ \\mu\\text{s}\\ (\\mu=2),\\quad0.59\\ \\mu\\text{s}\\ (\\mu=3)',
      'Both exceed $0.3\\ \\mu$s.')],
    [1, ok('Solution', '$f_D=3.1$ kHz. Both prefixes cover the echo. $120$ kHz halves the Doppler share to $2.6\\%$ but has a prefix of only $0.59\\ \\mu$s.')],
    [2, err('Common error: compare $f_D$ with the symbol rate. Compare it with the subcarrier spacing. That is what sets the orthogonality.')]
  ]}),

gallery({ id:'m4-real-ofdm', nav:'OFDM around us', title:'OFDM around us', eyebrow:EY2,
  objective:'Read the subcarriers of a Wi-Fi channel, a LTE resource block, the NR symbol times and the PAPR of OFDM.',
  keywords:'examples wi-fi 64 subcarriers 52 used lte resource block 180 khz nr symbol time 71.4 8.9 papr n 16 64 256',
  figs:[
    [gal(figWifi), 'A Wi-Fi channel: $48$ data subcarriers and $4$ pilots among $64$ slots, spacing $312.5$ kHz.'],
    [gal(figLteGrid), 'An LTE resource block: $12$ subcarriers of $15$ kHz, $180$ kHz wide, for a $0.5$ ms slot.'],
    [gal(figNr), 'NR symbol times with prefix: $71.4$, $35.7$, $17.8$ and $8.9\\ \\mu$s for $15$ to $120$ kHz.'],
    [gal(figPapr), 'The tail of the PAPR for $N=16$, $64$ and $256$ subcarriers: more subcarriers, a higher peak.']
  ],
  notes:[
    def('One structure', 'Wi-Fi, LTE and NR all send an IFFT output with a cyclic prefix. They differ in the spacing, the prefix and the grid.'),
    warn('Spacing against Doppler', 'Fast links need a wide spacing. Long echoes need a long prefix, hence a narrow spacing. NR lets the system choose.'),
    ok('The cost of the peak', 'A high PAPR forces the amplifier to back off. This is why LTE uplink uses a different, single-carrier waveform for phones.')
  ]}),

{ id:'m4-lab-of', module:'M4', nav:'Laboratory {lab} · OFDM and the cyclic prefix', title:'Laboratory {lab} · OFDM and the cyclic prefix',
  objective:'Set the prefix length and the delay of the last echo, and see the equalized QPSK points tighten or smear.',
  keywords:'laboratory ofdm cyclic prefix echo delay evm qpsk 64 subcarriers equalized points interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 4 · OFDM'},
  {t:'title', text:'Laboratory {lab} · OFDM and the Cyclic Prefix'},
  {t:'lede', text:'Move the prefix and the delay of the last echo. When the prefix is at least as long as the echo, the points sit in four clusters, as small as the noise allows. The SNR is set at the transmitter, before the channel.'},
  {t:'lab', id:'OF'}
]},

{ id:'m4-code-ofdm', module:'M4', nav:'Code · OFDM', title:'OFDM in code',
  objective:'Compute the Wi-Fi symbol and rate, the prefix and one-tap equalizer, and the prefix and Doppler of 5G NR.',
  keywords:'code matlab python program run ofdm wi-fi rate cyclic prefix one tap equalizer fft 5g nr doppler leakage subcarrier spacing',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 4 · OFDM in code'},
  {t:'title', text:'OFDM in Code'},
  {t:'raw', html:()=>CODEBANK.page('m4-code-ofdm')}
]},

/* ---------------------------------------------------------------- 4.3 ---- */
SL({ id:'m4-wrap', ey:EY3, title:'From echoes to OFDM',
  obj:'Follow the chapter from the echo to the two cures.',
  kw:'summary chapter echoes isi eye equalizer zero forcing mmse ofdm cyclic prefix one tap lte nr',
  fig:figChain, cap:'The chapter in one picture: echoes cause ISI, an equalizer undoes it with a filter, OFDM avoids it with a prefix.',
  cards:[
    def('The steps of the chapter', '<ol class="steps"><li>ISI: $y[n]=h_0a_n+\\sum_{k\\ge1}h_ka_{n-k}$, small when $T_s\\gtrsim10\\sigma_\\tau$.</li><li>Equalizer: ZF makes $c$ approach $\\delta$, MMSE adds $\\sigma^2$ to the matrix.</li><li>OFDM: $N$ subcarriers at $\\Delta f=1/T$.</li><li>Cyclic prefix $\\ge\\tau_{\\max}$: $Y[k]=H[k]X[k]$ without noise, for a channel that stays fixed over the symbol.</li></ol>'),
    [1, ok('The thread', 'Chapter 2 measured the echoes. Chapter 3 priced flat fading. Chapter 4 handles frequency-selective fading, with a filter or with a prefix.')],
    [2, gv('A link meets echoes of $3\\ \\mu$s with $15$ kHz OFDM.', 'The cost of the shortest LTE prefix that covers them is about', 'm4-wrap', ['$6.6\\%$ of the time','$20\\%$ of the time','nothing'], 0, '$4.69/(66.7+4.69)=6.6\\%$.')]
  ]}),

{ id:'m4-quick', module:'M4', nav:'Quick check', title:'Quick check',
  objective:'Check the chapter ideas with six short predictions.',
  keywords:'quick check predict equalizer saving zero forcing worse subcarriers spacing prefix overhead fft ratio',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 4 · Quick check'},
  {t:'title', text:'Quick Check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [def('Equalizer saving', 'On the example channel, MMSE equalization at $10^{-3}$ saves about',
      {key:'m4-qc0', choices:['$10$ dB','$1$ dB','$25$ dB'], answer:0, why:'$26.95-16.99=9.96$ dB.'})],
    [def('Zero-forcing at low SNR', 'At $10$ dB on the example channel, zero-forcing is',
      {key:'m4-qc1', choices:['worse than no equalizer','better than MMSE','the same as no ISI'], answer:0, why:'$0.136$ against $0.088$ with none.'})],
    [def('Subcarriers', 'A $20$ MHz band with $\\sigma_\\tau=1\\ \\mu$s needs at least',
      {key:'m4-qc2', choices:['$200$ subcarriers','$20$ subcarriers','$2$ subcarriers'], answer:0, why:'$N\\ge10\\sigma_\\tau B=200$.'})],
    [def('Symbol time', 'A $15$ kHz spacing gives a useful symbol time of',
      {key:'m4-qc3', choices:['$66.7\\ \\mu$s','$15\\ \\mu$s','$6.7\\ \\mu$s'], answer:0, why:'$1/15\\ \\text{kHz}=66.7\\ \\mu$s.'})],
    [def('Prefix cost', 'The LTE extended prefix costs about',
      {key:'m4-qc4', choices:['$20\\%$ of the time','$6.6\\%$ of the time','$50\\%$ of the time'], answer:0, why:'$16.7/(66.7+16.7)=20\\%$.'})],
    [def('FFT saving', 'For $N=2048$ the FFT uses about this many times fewer multiplications than the direct sum:',
      {key:'m4-qc5', choices:['$372$','$11$','$2048$'], answer:0, why:'$2048^2/11264=372.4$.'})]
  ]}
]},

{ id:'m4-synth', module:'M4', nav:'Summary', title:'Chapter 4 summary',
  objective:'Collect the results this chapter contributes to the rest of the course.',
  keywords:'summary isi eye equalizer zero forcing mmse noise gain ofdm subcarriers orthogonal cyclic prefix fft papr frequency offset lte nr recall',
  dark:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 4 · Summary'},
  {t:'title', text:'Chapter 4 summary'},
  {t:'raw', html:()=>RECALL.deck('m4', [
    {q:'When is ISI small?', glyph:G4.isi,
     a:'When $T_s\\gtrsim10\\sigma_\\tau$. The sample is $y[n]=f[0]a_n+\\sum_{k\\ne n}a_kf[n-k]+\\nu[n]$ and the eye opens if $h_D>\\sum_{k\\ne D}|h_k|$.'},
    {q:'What does zero-forcing do?', glyph:G4.zf,
     a:'It makes the combined response $g*h$ a spike. Infinite length: $G=1/H$. Its cost is the noise power gain $\\sum g_i^2$.'},
    {q:'What does MMSE do?', glyph:G4.mm,
     a:'It minimizes distortion plus noise: $(HH^T+\\sigma^2I)g=He_D$. It never amplifies the noise as much as ZF.'},
    {q:'What did equalizing save on the example?', glyph:G4.save,
     a:'At $10^{-3}$: none $27$ dB, ZF $19$ dB, MMSE $17$ dB, no ISI $6.8$ dB.'},
    {q:'Why OFDM?', glyph:G4.split,
     a:'$N$ subcarriers make the symbol $N$ times longer, so $T_N\\gtrsim10\\sigma_\\tau$ for large enough $N$.'},
    {q:'When are subcarriers orthogonal?', glyph:G4.orth,
     a:'At spacing $\\Delta f=1/T$, $T$ the useful symbol time: $\\int_0^Te^{j2\\pi(k-l)t/T}dt=0$ for $k\\ne l$.'},
    {q:'What does the cyclic prefix do?', glyph:G4.cp,
     a:'A prefix at least as long as the channel makes the convolution circular, so $Y[k]=H[k]X[k]$. Overhead $T_{cp}/(T+T_{cp})$.'},
    {q:'What does OFDM cost?', glyph:G4.papr,
     a:'Prefix time, a high PAPR (mean $7.4$ dB for $64$ subcarriers) and leakage $1-\\operatorname{sinc}^2\\delta$ for a frequency offset $\\delta$, with $\\operatorname{sinc}(x)=\\sin(\\pi x)/(\\pi x)$.'},
    {q:'What are the standards numbers?', glyph:G4.std,
     a:'Wi-Fi: $312.5$ kHz, $3.2+0.8\\ \\mu$s. LTE: $15$ kHz, $4.69\\ \\mu$s, $180$ kHz block. NR: $15\\times2^{\\mu}$ kHz.'}
  ], {cols:3})},
  {t:'reveal', at:1, items:[
    {t:'note', kind:'ok', head:'Method', html:'<span style="color:var(--graphite)">Compare $T_s$ with $\\sigma_\\tau$. If ISI is present and the channel is short, design an equalizer. If the rate is high or the echoes long, use OFDM with a prefix at least as long as the last echo.</span>'}]}
]}

];

/* the glyphs of the summary deck */
const G4 = (()=>{
  const sv = body => `<svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  return {
    isi:  sv('<path d="M4 34 C10 6 16 6 22 34"/><path d="M18 34 C24 14 30 14 36 34"/><path d="M4 40 H44"/>'),
    zf:   sv('<path d="M6 40 V24 H24 V8 H42"/><path d="M6 40 H44"/>'),
    mm:   sv('<path d="M6 40 C14 40 14 10 24 10 C34 10 34 40 42 40"/><path d="M6 40 H44"/>'),
    save: sv('<path d="M8 12 V36 M40 12 V36 M8 24 H40"/><path d="M8 24 l5 -4 M8 24 l5 4 M40 24 l-5 -4 M40 24 l-5 4"/>'),
    split:sv('<path d="M6 8 H42 M6 24 H42 M6 40 H42"/><path d="M12 8 V40 M24 8 V40 M36 8 V40"/>'),
    orth: sv('<path d="M6 24 C12 4 18 4 24 24 C30 44 36 44 42 24"/><path d="M6 24 H44"/>'),
    cp:   sv('<rect x="6" y="14" width="10" height="20"/><rect x="18" y="14" width="24" height="20"/><path d="M36 38 C30 46 14 46 10 38"/>'),
    papr: sv('<path d="M4 24 C8 12 10 36 14 24 C18 8 20 40 24 24 C28 2 30 46 34 24 C38 14 40 30 44 24"/>'),
    std:  sv('<rect x="8" y="8" width="32" height="32"/><path d="M8 20 H40 M8 32 H40 M20 8 V40 M32 8 V40"/>')
  };
})();

/* the glossary entries this chapter introduces */
Object.assign(CONTENT.GLOSS, {
  isi:{ s:'\\text{ISI}', d:'Intersymbol interference: the part of a received sample that comes from other symbols, through echoes.', go:'m4-echo' },
  gtap:{ s:'g_i', d:'Tap $i$ of the linear equalizer. The combined response of channel and equalizer is $c=g*h$.', go:'m4-idea' },
  Nsc:{ s:'N', d:'Number of OFDM subcarriers, equal to the FFT size.', go:'m4-split' },
  Tuse:{ s:'T', d:'Useful OFDM symbol time, $T=1/\\Delta f$, without the prefix.', go:'m4-spacing' },
  Tcp:{ s:'T_{cp}', d:'Length of the cyclic prefix. It must be at least as long as the last echo.', go:'m4-cp' },
  dsp:{ s:'\\Delta f', d:'Subcarrier spacing of an OFDM signal, $1/T$.', go:'m4-orth-b' }
});

window.SCENES_M4 = SC;
})();
