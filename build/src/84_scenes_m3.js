/* ==========================================================================
   Module 3 — Modulation and diversity in fading.

   The third chapter of the course. Chapters 1 and 2 described the channel:
   a mean power that depends on distance and shadowing, and a fast variation
   around it. This chapter asks what the variation costs a digital link and
   how a second or fourth copy of the signal removes most of the cost.

   Section 3.1 revises the constellations of EE 312, derives the bit error
   rate in noise for BPSK, QPSK and 16-QAM, and then averages that rate over
   a Rayleigh fade. It ends with the outage probability. Section 3.2 shows
   that independent copies rarely fade together, derives the output SNR of
   selection, equal-gain and maximal-ratio combining, and reads the gain from
   the bit error curves.

   Every teaching scene is a slide: one figure on the left, two to four cards
   on the right and a prediction card. A derivation is shown in full, one step
   to a line, on a scene of its own. Each teaching section closes with a
   gallery and a laboratory.

   Colour, as everywhere in this course: cyan is the transmitted signal or
   the symbol, amber the channel, green the received or combined signal,
   violet an intermediate quantity (a branch, a model curve), red outage or
   an error. Noise takes no colour.

   Section and equation numbers in the comments refer to the March 2020
   draft of Goldsmith, Wireless Communications, posted for Stanford EE359.
   Every simulated trace is built from a fixed set of plane waves with a
   seeded generator, so the artifact stays byte-reproducible.
   ========================================================================== */
(function(){
const P = PLOT, C = P.COL;

/* The canvas of a slide figure and of a gallery figure. */
const SZ  = o => Object.assign({w:560,h:380,pad:{l:64,r:26,t:24,b:46}}, o);
const EXO = o => Object.assign({w:520,h:250,pad:{l:64,r:26,t:24,b:42},ytarget:3}, o);
const LOG = Math.log10, PI = Math.PI, EXP = Math.exp, SQ = Math.sqrt, CL = 3e8;
const GEX = {w:520,h:250,pad:{l:64,r:26,t:24,b:42}};
const EY1 = 'Chapter 3 · Modulation and error rates in fading', EY2 = 'Chapter 3 · Diversity', EY3 = 'Chapter 3 · Summary';

/* ---- seeded generators, so every figure is the same on every build ---- */
function urand(seed){
  let a = seed>>>0;
  return () => { a = (a + 0x6D2B79F5)>>>0; let t = a;
    t = Math.imul(t ^ (t>>>15), t | 1); t ^= t + Math.imul(t ^ (t>>>7), t | 61);
    return ((t ^ (t>>>14))>>>0) / 4294967296; };
}
function rng(seed){ const u = urand(seed); return () => SQ(-2*Math.log(u()+1e-12)) * Math.cos(2*PI*u()); }

/* ---- the mathematics every figure draws from ---- */
/* the Gaussian tail; erfc by a Chebyshev fit with a small relative error in the tail */
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z);
  const y = t*EXP(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277)))))))));
  return x >= 0 ? y : 2-y; };
const Q = x => 0.5*erfc(x/SQ(2));
const lin = d => Math.pow(10, d/10), dbOf = x => 10*LOG(x);
/* BER in AWGN, g = Eb/N0 linear: BPSK and QPSK, and 16-QAM with Gray labels */
const berB = g => Q(SQ(2*g));
const ber16 = g => { const a = SQ(0.8*g); return 0.75*Q(a) + 0.5*Q(3*a) - 0.25*Q(5*a); };
/* average of Q(sqrt(beta*gamma)) over an exponential gamma of mean g */
const rayQ = (g, beta) => { const c = beta*g/2, mu = SQ(c/(1+c)); return 0.5/((1+c)*(1+mu)); };
const rayB = g => rayQ(g, 2);
const ray16 = g => 0.75*rayQ(g, 0.8) + 0.5*rayQ(g, 7.2) - 0.25*rayQ(g, 20);
const binom = (n, k) => { let r = 1; for(let i=1;i<=k;i++) r = r*(n-k+i)/i; return r; };
/* N-branch maximal-ratio combining, BPSK, i.i.d. Rayleigh */
const mrcB = (g, N) => { const mu = SQ(g/(1+g)), u = 1/(2*(1+g)*(1+mu)), v = (1+mu)/2; let s = 0;
  for(let k=0;k<N;k++) s += binom(N-1+k, k)*Math.pow(v, k);
  return Math.pow(u, N)*s; };
/* N-branch selection combining, BPSK: the density N e^{-x}(1-e^{-x})^{N-1} expanded term by term */
const scB = (g, N) => { let s = 0; for(let k=0;k<N;k++) s += Math.pow(-1, k)*binom(N-1, k)/(k+1)*rayB(g/(k+1)); return N*s; };
/* two-branch equal-gain combining, BPSK */
const egc2B = g => { const w = 1/(1+g); return 0.5*w*w/(1+SQ(1-w*w)); };
/* SNR (dB) at which a BER function of linear SNR reaches the target */
function need(f, target){ let lo = -20, hi = 80;
  for(let i=0;i<100;i++){ const m = (lo+hi)/2; if(f(lin(m)) > target) lo = m; else hi = m; }
  return (lo+hi)/2; }
/* Rayleigh outage when the average SNR is gap dB above the threshold */
const pOut = gap => 1 - EXP(-lin(-gap));
const J0 = x => { let s = 0; const n = 400; for(let i=0;i<n;i++) s += Math.cos(x*Math.sin(PI*(i+0.5)/n)); return s/n; };

/* A sum of N plane waves with fixed arrival angles, as a function of the
   position x in wavelengths. It returns the complex gain [re, im] with
   average power 1. */
function field(seed, N){
  const u = urand(seed), c = [], p = [];
  for(let i=0;i<N;i++){ c.push(Math.cos(2*PI*u())); p.push(2*PI*u()); }
  return x => { let re = 0, im = 0;
    for(let i=0;i<N;i++){ const a = 2*PI*x*c[i] + p[i]; re += Math.cos(a); im += Math.sin(a); }
    return [re/SQ(N), im/SQ(N)]; };
}
const pw = h => h[0]*h[0] + h[1]*h[1];                 /* branch power relative to its average */
const pdb = h => 10*LOG(pw(h) + 1e-9);

/* The traces cross 0 dB, which would put the time ticks on the trace. The dB
   axis is drawn shifted by OFF so its lower edge carries the ticks. */
const OFF = 45, Y = v => v + OFF;
const dbAx = o => P.Axes(Object.assign({}, o, {yr:[Y(o.yr[0]), Y(o.yr[1])], yticksOverride:o.yticksOverride.map(Y), ytickfmt:v => String(Math.round(v-OFF))}));
/* a trace of the SNR in dB (average avg) against time; scale converts time to wavelengths */
const snrTrace = (f, x0, x1, n, scale, avg) => { const pts = []; for(let i=0;i<=n;i++){ const x = x0 + (x1-x0)*i/n; pts.push([x, Y(avg + pdb(f(x*scale)))]); } return pts; };
/* a bar in data coordinates, drawn under the axes */
const bar = (a, x0, x1, y0, y1, col, op) => a.under(`<rect x="${a.sx(x0).toFixed(1)}" y="${a.sy(Math.max(y0,y1)).toFixed(1)}"
  width="${(a.sx(x1)-a.sx(x0)).toFixed(1)}" height="${Math.abs(a.sy(y0)-a.sy(y1)).toFixed(1)}" fill="${col}" opacity="${op==null?1:op}" rx="2"/>`);
const decTex = v => '10^{'+Math.round(v)+'}';
const decTicks = (a, x, vals) => vals.filter(v => v !== -1).forEach(v => a.note(x, v+0.3, decTex(v), {tex:true, color:C.muted, anchor:'start'}));
/* a BER axis: the curves are plotted against log10 of the error rate */
const lg = x => LOG(Math.max(x, 1e-12));
function berAx(o){
  const x0 = (o && o.xr) ? o.xr[0] : 0, x1 = (o && o.xr) ? o.xr[1] : 40;
  const mg = 0.1*(x1-x0), xr = [x0-mg, x1];            // margin to the left of the axis holds the decade labels
  const a = P.Axes(SZ(Object.assign({yr:[-6,0], xlabel:'\\gamma_b\\;(\\text{dB})', ylabel:'P_b', xstep:10, yticksOverride:[-5,-3,-1], ytickfmt:v => ''}, o, {xr})));
  decTicks(a, xr[0] + (xr[1]-xr[0])*0.01, [-5,-3,-1]);
  a.xmin0 = x0;
  a.yfloor = ((o && o.yr) ? o.yr[0] : -6) + 0.3;
  return a;
}
/* a curve of the BER against the SNR in dB; f takes the linear SNR */
const berCurve = (a, f, col, o) => a.curve(d => { const v = lg(f(lin(d))); return ((a.yfloor !== undefined && v < a.yfloor) || (a.xmin0 !== undefined && d < a.xmin0)) ? NaN : v; }, Object.assign({color:col, width:2.4, n:500}, o));
/* a horizontal gap between two curves at the BER level yv (in decades), with its length in dB */
function gapMark(a, x0, x1, yv, label, col, where){
  a.poly([[x0,yv],[x1,yv]], {color:col, width:2});
  a.point(x0, yv, {r:3.4, color:col}); a.point(x1, yv, {r:3.4, color:col});
  if(label){ const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
    if(where === 'wedge') a.note(lo + 0.62*(hi-lo), yv-0.5, label, {tex:true, color:col, anchor:'middle'});
    else if(where === 'leftlow') a.note(lo - 0.5, yv-0.55, label, {tex:true, color:col, anchor:'end'});
    else a.note(lo - 0.8, yv, label, {tex:true, color:col, anchor:'end'}); }
}

/* ---- the scene shell: one figure, a few cards, some of them revealed in steps ---- */
const SMALLW = new Set(['a','an','the','of','in','on','at','to','and','or','for','with','by','vs','is','are','from']);
const hd = s => s.split(' ').map((w,i) => (i && SMALLW.has(w)) ? w : w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
function SL(o){
  const cards = o.cards.map(c => Array.isArray(c) ? {t:'reveal', at:c[0], items:[c[1]]} : c);
  const steps = o.steps != null ? o.steps : Math.max(0, ...o.cards.filter(Array.isArray).map(c => c[0]));
  const left = o.figs ? [{t:'grid', cols:1, gap:'10px', items:o.figs.map(([s,c]) => [{t:'fig', frame:true, svg:s, caption:c}])}]
                      : [{t:'fig', frame:true, grow:true, svg:o.fig, caption:o.cap}];
  return { id:o.id, module:'M3', nav:o.nav || o.title, title:o.title, objective:o.obj, keywords:o.kw, slide:true, steps,
    blocks:[{t:'eyebrow', text:o.ey || EY1}, {t:'title', text:o.hd || hd(o.title)},
            {t:'cols', ratio:o.ratio || 'c-5-7', fill:true, left, right:cards}] };
}
const def  = (head, html, ask) => ({t:'note', kind:'def',  head, html, ask});
const warn = (head, html) => ({t:'note', kind:'warn', head, html});
const ok   = (head, html) => ({t:'note', kind:'ok',   head, html});
const err  = html => ({t:'note', kind:'err', head:'Common error', html});
const eq   = (label, tex, note) => ({t:'eq', label, tex, note});
const gv   = (stmt, q, key, choices, answer, why) => def('Given', stmt + '<div class="nsep"></div>' + q, {key, choices, answer, why});
const gallery = cfg => ({ id:cfg.id, module:'M3', nav:cfg.nav, title:cfg.title,
  objective:cfg.objective, keywords:cfg.keywords,
  budget:'a gallery of four everyday cases. Each figure is one example',
  slide:true, steps:cfg.notes.length-1, blocks:[
  {t:'eyebrow', text:cfg.eyebrow}, {t:'title', text:cfg.title},
  {t:'cols', ratio:'c-8-4', fill:true, left:[
    {t:'grid', cols:2, gap:'18px 22px', items:cfg.figs.map(([svg,cap]) => [{t:'fig', frame:true, svg, caption:cap}])}
  ], right:cfg.notes.map((n,i) => i ? {t:'reveal', at:i, items:[n]} : n)}
]});

/* ======================================================================
   Figures · 3.1 modulation, error rates and outage
   ====================================================================== */

/* 3.1 · bits to symbols to a carrier */
function figBits(){
  const it = [];
  it.push({t:'text', x:34, y:190, label:'bits', fs:16, color:C.in});
  it.push({t:'arrow', x1:56, y1:185, x2:104, y2:185, color:C.in});
  it.push({t:'box', x:104, y:150, w:92, h:70, label:'mapper', fs:16, color:C.in});
  it.push({t:'arrow', x1:196, y1:168, x2:262, y2:112, color:C.in});
  it.push({t:'arrow', x1:196, y1:202, x2:262, y2:258, color:C.in});
  it.push({t:'text', x:214, y:122, label:'s_I', tex:true, fs:15, color:C.in});
  it.push({t:'text', x:214, y:262, label:'s_Q', tex:true, fs:15, color:C.in});
  it.push({t:'box', x:262, y:86, w:112, h:52, label:'\\cos 2\\pi f_ct', tex:true, fs:15, color:C.h});
  it.push({t:'box', x:262, y:232, w:112, h:52, label:'-\\sin 2\\pi f_ct', tex:true, fs:15, color:C.h});
  it.push({t:'arrow', x1:374, y1:112, x2:430, y2:170, color:C.in});
  it.push({t:'arrow', x1:374, y1:258, x2:430, y2:200, color:C.in});
  it.push({t:'sum', x:444, y:185});
  it.push({t:'arrow', x1:458, y1:185, x2:524, y2:185, color:C.in});
  it.push({t:'text', x:508, y:166, label:'s(t)', tex:true, fs:15, color:C.in});
  it.push({t:'text', x:150, y:262, label:'k bits per symbol', fs:14, color:C.muted});
  return P.blocks({w:560, h:330, items:it});
}

/* the constellation points, normalised to unit average symbol energy */
const CBP = [[-1,0,'1'],[1,0,'0']];
const CQP = [[0.7071,0.7071,'00'],[-0.7071,0.7071,'10'],[-0.7071,-0.7071,'11'],[0.7071,-0.7071,'01']];
const CQM = (() => { const L = [-3,-1,1,3], r = []; L.forEach(x => L.forEach(y => r.push([x/SQ(10), y/SQ(10)]))); return r; })();
const CX = [0, 3.7, 7.4];
const CSET = [CBP, CQP, CQM];
/* three constellations side by side; with sd > 0 each point carries a cloud of noisy receptions */
function figConst(sd, labels){
  const a = P.Axes(SZ({h:230, xr:[-1.7,9.1], yr:[-1.75,1.5], xlabel:'I', ylabel:'Q', xticksOverride:[], yticksOverride:[], pad:{l:40,r:20,t:16,b:40}}));
  const g = rng(31), n = [150, 80, 22];
  CSET.forEach((pts, k) => {
    a.hline(0, {color:C.muted, dash:'2 3', opacity:0.6});
    a.poly([[CX[k],-1.3],[CX[k],1.3]], {color:C.muted, width:1, dash:'2 3', opacity:0.6});
    if(sd[k] > 0) pts.forEach(p => { for(let i=0;i<n[k];i++) a.point(CX[k]+p[0]+sd[k]*g(), p[1]+sd[k]*g(), {r:1.7, color:C.out, ringw:0}); });
    pts.forEach(p => a.point(CX[k]+p[0], p[1], {r:5, color:C.in}));
    if(labels && k < 2) pts.forEach(p => a.note(CX[k]+p[0]+(p[0] >= 0 ? 0.13 : -0.13), p[1]+(k === 1 ? 0.16*(p[1] > 0 ? 1 : -1) : 0.16), '\\text{'+p[2]+'}', {tex:true, color:C.mid, anchor:p[0] >= 0 ? 'start' : 'end', fs:13}));
  });
  return a;
}
function figConstPlain(){
  const a = figConst([0,0,0], true);
  ['\\text{BPSK},\\;1\\text{ bit}', '\\text{QPSK},\\;2\\text{ bits}', '16\\text{-QAM},\\;4\\text{ bits}'].forEach((t, k) => a.note(CX[k], -1.55, t, {tex:true, color:C.ink, anchor:'middle', fs:13}));
  return a.svg();
}
/* the same three at 8 dB per bit: sigma per axis = sqrt(Es / (2 k gamma_b)) with Es = 1 */
const SD8 = [0,1,2].map(k => SQ(1/(2*[1,2,4][k]*lin(8))));
function figNoise(){
  const a = figConst(SD8, false);
  ['1.9\\times10^{-4}', '1.9\\times10^{-4}', '9.2\\times10^{-3}'].forEach((t, k) => a.note(CX[k], -1.55, t, {tex:true, color:C.ink, anchor:'middle', fs:14}));
  return a.svg();
}

/* 3.1 · gamma_s against gamma_b in dB */
function figSnrBars(){
  const a = P.Axes(SZ({xr:[0,3], yr:[0,8], xlabel:'', ylabel:'10\\log_{10}(\\gamma_s/\\gamma_b)\\;(\\text{dB})', xticksOverride:[0.5,1.5,2.5],
    xtickfmt:v => ['BPSK','QPSK','16-QAM'][Math.floor(v)], xstep:1, ystep:2, yticksOverride:[2,4,6,8]}));
  [0, dbOf(2), dbOf(4)].forEach((v, i) => {
    bar(a, 0.2+i, 0.8+i, 0, v, [C.in, C.mid, C.out][i], 0.85);
    a.note(0.5+i, v+0.45, v.toFixed(2), {tex:true, anchor:'middle', color:C.ink}); });
  return a.svg();
}

/* 3.1 · BPSK: the two densities of the decision variable and the error area */
function figBpskPdf(){
  const s = 0.6, g = (x, m) => EXP(-(x-m)*(x-m)/(2*s*s))/(s*SQ(2*PI));
  const a = P.Axes(SZ({xr:[-3,3], yr:[0,0.8], xlabel:'r/\\sqrt{E_b}', ylabel:'p(r\\mid s)', xstep:1, xticksOverride:[-1,0,1], yticksOverride:[], ytickfmt:()=>''}));
  a.area(x => g(x, 1), -3, 0, {color:C.dec.err});
  a.vline(0, {color:C.muted, dash:'6 4', opacity:1});
  a.curve(x => g(x, -1), {color:C.mid, width:2.2, dash:'6 4', n:400});
  a.curve(x => g(x, 1), {color:C.in, width:2.6, n:400});
  a.note(1.05, 0.72, '+\\sqrt{E_b}', {tex:true, color:C.in});
  a.note(-1.05, 0.72, '-\\sqrt{E_b}', {tex:true, color:C.mid, anchor:'end'});
  a.note(-0.55, 0.06, 'P_b', {tex:true, color:C.err, anchor:'end'});
  return a.svg();
}

/* 3.1 · 4-PAM axis of 16-QAM with Gray labels and decision thresholds */
function figQamLevels(){
  const a = P.Axes(SZ({h:260, xr:[-4.6,4.6], yr:[-1,1.4], xlabel:'\\text{level}\\;(\\text{units of }d)', ylabel:'', xticksOverride:[-3,-1,1,3], yticksOverride:[], ytickfmt:()=>'', xstep:1}));
  a.rect(-4.6,-1,-2,1.4,{fill:C.dec.in}); a.rect(0,-1,2,1.4,{fill:C.dec.in});
  [-2,0,2].forEach(t => a.vline(t, {color:C.muted, dash:'6 4', opacity:1}));
  [[-3,'00'],[-1,'01'],[1,'11'],[3,'10']].forEach(([x,l]) => { a.point(x, 0.2, {r:5.5, color:C.in}); a.note(x, 0.72, '\\text{'+l+'}', {tex:true, color:C.mid, anchor:'middle'}); });
  a.note(-2, -0.55, '-2d', {tex:true, color:C.muted, anchor:'middle', fs:13}); a.note(0, -0.55, '0', {tex:true, color:C.muted, anchor:'middle', fs:13});
  a.note(2, -0.55, '2d', {tex:true, color:C.muted, anchor:'middle', fs:13});
  return a.svg();
}

/* 3.1 · BER in AWGN of the three constellations */
function figCurves(){
  const a = berAx({xr:[0,16], xstep:4});
  berCurve(a, berB, C.in); berCurve(a, ber16, C.mid);
  a.note(0.5, -4.2, '\\text{BPSK, QPSK}', {tex:true, color:C.in, anchor:'start'});
  a.note(11.2, -1.5, '16\\text{-QAM}', {tex:true, color:C.mid, anchor:'start'});
  a.point(8, lg(berB(lin(8))), {color:C.in}); a.point(8, lg(ber16(lin(8))), {color:C.mid});
  return a.svg();
}

/* 3.1 · the 1e-3 level read from the AWGN curves (Example 1) */
function figPrice(part){
  const a = berAx({xr:[0,16], xstep:4});
  const q = need(berB, 1e-3), b = need(ber16, 1e-3);
  berCurve(a, berB, C.in); berCurve(a, ber16, C.mid);
  a.hline(-3, {color:C.err, dash:'6 4', opacity:1});
  a.point(q, -3, {color:C.in, r:5}); a.point(b, -3, {color:C.mid, r:5});
  a.poly([[q,-6],[q,-3]], {color:C.in, width:1.4, dash:'3 3'}); a.poly([[b,-6],[b,-3]], {color:C.mid, width:1.4, dash:'3 3'});
  if(part === 2) gapMark(a, q, b, -4.4, '3.7\\;\\text{dB}', C.err);
  return a.svg();
}

/* ======================================================================
   Figures · 3.1 fading
   ====================================================================== */
const FD1 = field(5, 24);
/* the SNR of a link whose average is 20 dB, over one second at 25 Hz Doppler */
function figFadeSnr(){
  const a = dbAx(SZ({xr:[0,1], yr:[-25,30], xlabel:'t\\;(\\text{s})', ylabel:'\\text{SNR}\\;(\\text{dB})', xstep:0.25, ystep:10, yticksOverride:[-20,-10,0,10,20,30]}));
  a.rect(0, Y(-25), 1, Y(10), {fill:C.dec.err});
  a.hline(Y(20), {color:C.muted, dash:'2 3', opacity:1});
  a.hline(Y(10), {color:C.err, dash:'6 4', opacity:1});
  a.poly(snrTrace(FD1, 0, 1, 800, 25, 20), {color:C.out, width:2.2});
  return a.svg();
}
/* the BER at each moment of that trace, AWGN BER at the instantaneous SNR */
function figBerTrace(){
  const a = P.Axes(EXO({xr:[0,1], yr:[-8,0], xlabel:'t\\;(\\text{s})', ylabel:'P_b', xstep:0.25, yticksOverride:[-6,-4], ytickfmt:v => ''}));
  decTicks(a, 0.012, [-6,-4]);
  const pts = []; for(let i=0;i<=800;i++){ const t = i/800; pts.push([t, Math.max(lg(berB(lin(20 + pdb(FD1(t*25))))), -8)]); }
  a.poly(pts, {color:C.err, width:2});
  a.hline(lg(rayB(100)), {color:C.muted, dash:'6 4', opacity:1});
  return a.svg();
}
/* the AWGN curve with three instantaneous SNR values */
function figBerInst(){
  const a = berAx({xr:[0,20], xstep:5});
  berCurve(a, berB, C.in);
  [[0,'7.9\\times10^{-2}'],[5,'6.0\\times10^{-3}'],[10,'3.9\\times10^{-6}']].forEach(([d,t]) => {
    const y = lg(berB(lin(d))); a.point(d, y, {color:C.err, r:5}); a.note(d+0.5, y+0.4, t, {tex:true, color:C.ink, fs:13}); });
  return a.svg();
}

/* 3.1 · where the average BER comes from, by depth of fade */
function figDeep(){
  const a = P.Axes(SZ({xr:[0,4], yr:[0,80], xlabel:'\\text{instantaneous SNR relative to the average (dB)}', ylabel:'\\%', xticksOverride:[0.5,1.5,2.5,3.5],
    xtickfmt:v => ['< -20','-20 to -10','-10 to 0','> 0'][Math.floor(v)], xstep:1, ystep:20, yticksOverride:[20,40,60,80]}));
  const tm = [1.0, 8.5, 53.7, 36.8], er = [74.5, 25.5, 0, 0];
  tm.forEach((v, i) => { bar(a, 0.1+i, 0.48+i, 0, v, C.in, 0.85); bar(a, 0.52+i, 0.9+i, 0, er[i], C.err, 0.85);
    a.note(0.29+i, v+3.5, String(v), {tex:true, anchor:'middle', color:C.ink, fs:12});
    a.note(0.71+i, er[i]+3.5, er[i] > 0 ? String(er[i]) : '\\approx0', {tex:true, anchor:'middle', color:C.ink, fs:12}); });
  a.note(2.1, 74, '\\text{share of time}', {tex:true, color:C.in});
  a.note(2.1, 65, '\\text{share of errors}', {tex:true, color:C.err});
  return a.svg();
}

/* 3.1 · BPSK in AWGN and in Rayleigh fading */
function figAwgnRay(o){
  const a = berAx(Object.assign({xr:[0,40]}, o));
  berCurve(a, berB, C.in); berCurve(a, rayB, C.err);
  a.note(11, lg(berB(lin(11)))+0.55, '\\text{AWGN}', {tex:true, color:C.in, anchor:'start'});
  a.note(27, lg(rayB(lin(27)))+0.6, '\\text{Rayleigh}', {tex:true, color:C.err, anchor:'start'});
  a.point(20, lg(rayB(100)), {color:C.err, r:5});
  return a.svg();
}
function figPenalty(){
  const a = berAx({xr:[0,48]});
  berCurve(a, berB, C.in); berCurve(a, rayB, C.err);
  gapMark(a, need(berB, 1e-3), need(rayB, 1e-3), -3, '17.2\\;\\text{dB}', C.mid, 'wedge');
  gapMark(a, need(berB, 1e-5), need(rayB, 1e-5), -5, '34.4\\;\\text{dB}', C.mid, 'wedge');
  return a.svg();
}
function figHigher(){
  const a = berAx({xr:[0,40]});
  berCurve(a, berB, C.muted, {dash:'6 4', width:1.6}); berCurve(a, ber16, C.muted, {dash:'6 4', width:1.6});
  berCurve(a, rayB, C.in); berCurve(a, ray16, C.mid);
  gapMark(a, need(rayB, 1e-3), need(ray16, 1e-3), -3, '3.0\\;\\text{dB}', C.err, 'leftlow');
  a.note(35.5, -5.4, '\\text{QPSK}', {tex:true, color:C.in, anchor:'start'});
  a.note(33.5, -3.1, '16\\text{-QAM}', {tex:true, color:C.mid, anchor:'start'});
  return a.svg();
}
/* Example 2: the link of 15 dB read on the AWGN curve, then on both */
function figLink(both){
  const a = berAx({xr:[0,30], xstep:5});
  berCurve(a, berB, C.in); if(both) berCurve(a, rayB, C.err);
  a.hline(-3, {color:C.err, dash:'6 4', opacity:1});
  a.poly([[15,-6],[15,0]], {color:C.mid, width:1.6, dash:'6 4'});
  a.point(need(berB, 1e-3), -3, {color:C.in, r:5});
  if(both){ a.point(need(rayB, 1e-3), -3, {color:C.err, r:5}); a.note(15.4, -5.6, '15\\;\\text{dB}', {tex:true, color:C.mid}); }
  else a.note(15.4, -5.6, '15\\;\\text{dB}', {tex:true, color:C.mid});
  return a.svg();
}

/* 3.1 · outage against the gap between the average SNR and the threshold */
function figOutage(marks, o){
  const a = P.Axes(SZ(Object.assign({xr:[-4,35], yr:[-4,0], xlabel:'\\bar\\gamma-\\gamma_0\\;(\\text{dB})', ylabel:'P_{\\text{out}}', xstep:10, yticksOverride:[-3,-2,-1], ytickfmt:v => ''}, o)));
  decTicks(a, -3.8, [-3,-2,-1]);
  a.curve(g => g < 0 ? NaN : LOG(pOut(g)), {color:C.err, width:2.6});
  a.curve(g => g < 0 ? NaN : -g/10, {color:C.muted, width:1.4, dash:'6 4'});
  (marks || [10,20,30]).forEach(g => a.point(g, LOG(pOut(g)), {color:C.mid}));
  return a.svg();
}
/* the three ways to judge a faded link */
function figWhichJudge(){
  const it = [], rows = [['T_c\\ll T_s','the matched filter averages the fade','as in AWGN'],['T_c\\approx T_s','one fade level per symbol','average error probability'],['T_c\\gg T_s','a deep fade holds many symbols','outage probability']];
  it.push({t:'text', x:30, y:34, label:'channel against symbol', fs:15, color:C.muted, anchor:'start'});
  it.push({t:'text', x:260, y:34, label:'what happens', fs:15, color:C.muted, anchor:'start'});
  it.push({t:'text', x:430, y:34, label:'measure', fs:15, color:C.muted, anchor:'start'});
  it.push({t:'line', d:'M20,46 H540', color:C.muted});
  rows.forEach((r, i) => { const y = 92+i*84, col = [C.in, C.out, C.err][i];
    it.push({t:'text', x:30, y, label:r[0], tex:true, fs:17, color:C.ink, anchor:'start'});
    it.push({t:'text', x:190, y, label:r[1].split(' ').slice(0,3).join(' '), fs:14, color:C.ink, anchor:'start'});
    it.push({t:'text', x:190, y:y+20, label:r[1].split(' ').slice(3).join(' '), fs:14, color:C.ink, anchor:'start'});
    it.push({t:'text', x:410, y, label:r[2].split(' ').slice(0,2).join(' '), fs:15, color:col, anchor:'start'});
    if(r[2].split(' ').length > 2) it.push({t:'text', x:410, y:y+20, label:r[2].split(' ').slice(2).join(' '), fs:15, color:col, anchor:'start'}); });
  return P.blocks({w:560, h:330, items:it});
}
/* the width of a Rayleigh integral: the density, and the BER at each SNR, whose product is integrated */
function figAvgInt(){
  const a = P.Axes(SZ({xr:[0,3], yr:[0,1.1], xlabel:'x=\\gamma/\\bar\\gamma', ylabel:'', xstep:1, yticksOverride:[], ytickfmt:()=>''}));
  a.curve(x => EXP(-x), {color:C.h, width:2.4, n:400});
  a.curve(x => Q(SQ(2*lin(8)*x)), {color:C.in, width:2.4, n:400});
  a.area(x => EXP(-x)*Q(SQ(2*lin(8)*x)), 0, 3, {color:C.dec.err});
  a.note(1.15, 0.5, '\\text{density }e^{-x}', {tex:true, color:C.h});
  a.note(0.5, 1.05, 'P_b(\\bar\\gamma x)', {tex:true, color:C.in});
  return a.svg();
}
/* 16-QAM in Rayleigh fading: the three Q terms and their weights */
function figQamTerms(){
  const a = berAx({xr:[0,40]});
  berCurve(a, ray16, C.mid, {width:2.8});
  [[0.75,0.8,C.in,'0.75\\,Q'],[0.5,7.2,C.h,'0.5\\,Q'],[0.25,20,C.err,'0.25\\,Q']].forEach(([w, b, col]) => berCurve(a, g => w*rayQ(g, b), col, {width:1.6, dash:'6 4'}));
  return a.svg();
}

/* 3.1 · QPSK: the four symbols and their quadrants */
function figQpsk(){
  const a = P.Axes(SZ({xr:[-1.7,1.7], yr:[-1.5,1.5], xlabel:'I', ylabel:'Q', xticksOverride:[], yticksOverride:[], pad:{l:40,r:24,t:20,b:40}}));
  a.rect(0,0,1.7,1.5,{fill:C.dec.in}); a.rect(-1.7,-1.5,0,0,{fill:C.dec.in});
  a.hline(0, {color:C.muted, dash:'6 4', opacity:1}); a.vline(0, {color:C.muted, dash:'6 4', opacity:1});
  CQP.forEach(p => { a.point(p[0], p[1], {r:6, color:C.in});
    a.note(p[0]+(p[0] > 0 ? 0.12 : -0.12), p[1]+(p[1] > 0 ? 0.2 : -0.2), '\\text{'+p[2]+'}', {tex:true, color:C.mid, anchor:p[0] > 0 ? 'start' : 'end'}); });
  a.note(0.75, 0.13, 'A', {tex:true, color:C.ink, anchor:'middle', fs:13});
  a.poly([[0,0],[0.7071,0]], {color:C.ink, width:1.4, dash:'3 3'}); a.poly([[0.7071,0],[0.7071,0.7071]], {color:C.ink, width:1.4, dash:'3 3'});
  return a.svg();
}
/* 3.1 · the integrand of the Craig form at an average SNR of 10 dB */
function figCraigInt(){
  const g = lin(10), f = p => Math.pow(Math.sin(p), 2)/(Math.pow(Math.sin(p), 2) + g);
  const a = P.Axes(SZ({xr:[0,PI/2], yr:[0,0.1], xlabel:'\\phi\\;(\\text{rad})', ylabel:'', xticksOverride:[0,0.5,1,1.5], xstep:0.5, yticksOverride:[0.05,0.1], ystep:0.05}));
  a.area(f, 0, PI/2, {color:C.dec.err}); a.curve(f, {color:C.err, width:2.6, n:300});
  a.note(0.15, 0.093, '\\frac{\\sin^2\\phi}{\\sin^2\\phi+\\bar\\gamma}', {tex:true, color:C.err});
  return a.svg();
}
/* 3.1 · the exponential density with the area below a threshold shaded */
function figOutArea(){
  const a = P.Axes(SZ({xr:[0,3], yr:[0,1.1], xlabel:'\\gamma/\\bar\\gamma', ylabel:'p(\\gamma)\\bar\\gamma', xstep:1, yticksOverride:[0.5,1]}));
  a.area(x => EXP(-x), 0, 0.5, {color:C.dec.err});
  a.curve(x => EXP(-x), {color:C.h, width:2.6, n:400});
  a.vline(0.5, {color:C.err, dash:'6 4', opacity:1});
  a.note(0.56, 0.2, '\\gamma_0/\\bar\\gamma', {tex:true, color:C.err});
  a.note(1.4, 0.66, 'P_{\\text{out}}', {tex:true, color:C.err, anchor:'middle'});
  a.poly([[1.2,0.62],[0.3,0.3]], {color:C.err, width:1.3});
  return a.svg();
}
/* 3.1 · SNR per bit needed for 1e-3, four cases */
function figNeedBars(){
  const a = P.Axes(SZ({w:520, h:250, xr:[0,4], yr:[0,32], xlabel:'', ylabel:'\\gamma_b\\;(\\text{dB})', xticksOverride:[0.5,1.5,2.5,3.5],
    xtickfmt:v => ['QPSK','16-QAM','QPSK','16-QAM'][Math.floor(v)], xstep:1, ystep:10, yticksOverride:[10,20,30], pad:{l:64,r:26,t:24,b:42}}));
  const v = [need(berB, 1e-3), need(ber16, 1e-3), need(rayB, 1e-3), need(ray16, 1e-3)];
  v.forEach((x, i) => { bar(a, 0.15+i, 0.85+i, 0, x, i < 2 ? C.in : C.err, 0.85); a.note(0.5+i, x+1.6, x.toFixed(1), {tex:true, anchor:'middle', color:C.ink, fs:13}); });
  a.note(1, 30, '\\text{AWGN}', {tex:true, color:C.in, anchor:'middle'}); a.note(3, 30, '\\text{Rayleigh}', {tex:true, color:C.err, anchor:'middle'});
  return a.svg();
}
/* 3.1 · BPSK at 10 dB per bit, in AWGN and in Rayleigh fading */
function figIotBars(){
  const a = P.Axes(EXO({xr:[0,2], yr:[-6.5,0], xlabel:'', ylabel:'P_b', xticksOverride:[], yticksOverride:[-5,-3,-1], ytickfmt:v => ''}));
  decTicks(a, 0.02, [-5,-3,-1]);
  [[berB(lin(10)), C.in, '\\text{AWGN: }3.9\\times10^{-6}'], [rayB(lin(10)), C.err, '\\text{Rayleigh: }2.3\\times10^{-2}']].forEach(([x, col, t], i) => {
    bar(a, 0.2+i, 0.8+i, -6.5, lg(x), col, 0.85); a.note(0.5+i, lg(x)+0.45, t, {tex:true, anchor:'middle', color:C.ink, fs:13}); });
  return a.svg();
}
/* the opening: the two bit error curves, and two branches with their sum */
function figOpenBer(){ return figAwgnRay({h:210, xlabel:'\\gamma_b\\;(\\text{dB})'}); }

/* ======================================================================
   Figures · 3.2 diversity
   ====================================================================== */
/* a curve that crosses zero is drawn shifted so the ticks of the lower axis stay clear of it */
const shAx = (o, off) => P.Axes(Object.assign({}, o, {yr:[o.yr[0]+off, o.yr[1]+off], yticksOverride:o.yticksOverride.map(v=>v+off), ytickfmt:v => String(Math.round((v-off)*100)/100)}));

/* two independent branches, 3 Hz Doppler (walking speed), average 20 dB each */
const BR = [field(5, 24), field(21, 24)];
const brSnr = (i, t) => 20 + pdb(BR[i](t*3));
const brPow = (i, t) => lin(20) * pw(BR[i](t*3));
function trace2(fn, n){ const pts = []; for(let k=0;k<=n;k++){ const t = 2*k/n; pts.push([t, Y(fn(t))]); } return pts; }
function twoAxes(o){ return dbAx(SZ(Object.assign({xr:[0,2], yr:[-25,35], xlabel:'t\\;(\\text{s})', ylabel:'\\text{SNR}\\;(\\text{dB})', xstep:0.5, ystep:20, yticksOverride:[-20,0,20]}, o))); }
/* the two branches, with the stretches where both are below the 10 dB need shaded */
function figTwoBranch(o){
  const a = twoAxes(o), n = 800;
  for(let k=0;k<n;k++){ const t = 2*k/n; if(brSnr(0, t) < 10 && brSnr(1, t) < 10) a.rect(t, Y(-25), 2*(k+1)/n, Y(35), {fill:C.dec.err}); }
  a.hline(Y(10), {color:C.err, dash:'6 4', opacity:1});
  a.poly(trace2(t => brSnr(0, t), n), {color:C.mid, width:2});
  a.poly(trace2(t => brSnr(1, t), n), {color:C.h, width:2});
  return a.svg();
}
function figOpenDiv(){ return figTwoBranch({h:210}); }
/* the outage with N independent branches and selection, at a 10 dB gap */
function figBothBars(){
  const a = P.Axes(SZ({xr:[-0.5,4], yr:[-4.6,0], xlabel:'N', ylabel:'P_{\\text{out}}', xticksOverride:[0.5,1.5,2.5,3.5], xtickfmt:v => String(Math.floor(v)+1), yticksOverride:[-4,-2], ytickfmt:v => ''}));
  decTicks(a, -0.48, [-4,-2]);
  const lab = ['9.5\\%','0.91\\%','0.086\\%','0.0082\\%'];
  [1,2,3,4].forEach((N, i) => { const v = LOG(Math.pow(pOut(10), N));
    bar(a, 0.15+i, 0.85+i, -4.6, v, [C.err, C.mid, C.mid, C.out][i], 0.85); a.note(0.5+i, v+0.4, lab[i], {tex:true, anchor:'middle', color:C.ink, fs:13}); });
  return a.svg();
}
/* the outage of N-branch selection against the gap */
function figOutN(o){
  const a = P.Axes(SZ(Object.assign({xr:[0,30], yr:[-6,0], xlabel:'\\bar\\gamma-\\gamma_0\\;(\\text{dB})', ylabel:'P_{\\text{out}}', xstep:10, yticksOverride:[-5,-3,-1], ytickfmt:v => ''}, o)));
  decTicks(a, 0.4, [-5,-3,-1]);
  const cols = [C.err, C.mid, C.in, C.out];
  [1,2,3,4].forEach((N, i) => { a.curve(g => N*LOG(pOut(g)), {color:cols[i], width:2.4, n:300}); a.note(4.0+3.3*(i%2), -4.7-0.8*Math.floor(i/2), 'N='+N, {tex:true, color:cols[i], fs:13}); });
  return a.svg();
}
/* the four ways to get independent copies */
function figSources(){
  const it = [], rows = [['Space','antennas apart','no power, no bandwidth'],['Time','a later repeat','lower data rate'],['Frequency','a second carrier','more bandwidth'],['Polarization','two polarizations','two branches, power split']];
  it.push({t:'text', x:30, y:34, label:'source', fs:15, color:C.muted, anchor:'start'});
  it.push({t:'text', x:180, y:34, label:'the copies', fs:15, color:C.muted, anchor:'start'});
  it.push({t:'text', x:355, y:34, label:'cost', fs:15, color:C.muted, anchor:'start'});
  it.push({t:'line', d:'M20,46 H540', color:C.muted});
  rows.forEach((r, i) => { const y = 88+i*62, col = [C.out, C.in, C.h, C.mid][i];
    it.push({t:'text', x:30, y, label:r[0], fs:17, color:col, anchor:'start'});
    it.push({t:'text', x:180, y, label:r[1], fs:15, color:C.ink, anchor:'start'});
    const w = r[2].split(' ');
    it.push({t:'text', x:355, y, label:w.slice(0,3).join(' '), fs:15, color:C.ink, anchor:'start'});
    if(w.length > 3) it.push({t:'text', x:355, y:y+20, label:w.slice(3).join(' '), fs:15, color:C.ink, anchor:'start'}); });
  return P.blocks({w:560, h:330, items:it});
}
/* correlation of two antennas against their spacing for uniform scattering */
function figSpace(){
  const a = shAx(SZ({xr:[0,2], yr:[-0.5,1.1], xlabel:'d/\\lambda', ylabel:'\\rho', xstep:0.5, yticksOverride:[-0.4,0,0.5,1]}), 3);
  a.hline(3, {color:C.muted, dash:'2 3', opacity:1});
  a.curve(x => 3 + J0(2*PI*x), {color:C.mid, width:2.6, n:500});
  a.point(0.383, 3, {color:C.err, r:5}); a.point(0.5, 3 + J0(PI), {color:C.in, r:5});
  a.note(0.42, 3.14, '0.383', {tex:true, color:C.err, fs:13});
  a.note(0.58, 3 + J0(PI) - 0.3, '\\lambda/2:\\;-0.30', {tex:true, color:C.in, fs:13});
  return a.svg();
}
/* half a wavelength at three carriers against a 15 cm phone */
function figHalfLam(){
  const a = P.Axes(SZ({xr:[0,3], yr:[0,20], xlabel:'', ylabel:'\\lambda/2\\;(\\text{cm})', xticksOverride:[0.5,1.5,2.5], xtickfmt:v => ['0.9 GHz','2 GHz','3.5 GHz'][Math.floor(v)], xstep:1, ystep:5, yticksOverride:[5,10,15,20]}));
  [CL/0.9e9/2*100, CL/2e9/2*100, CL/3.5e9/2*100].forEach((h, i) => {
    bar(a, 0.2+i, 0.8+i, 0, h, h > 15 ? C.err : C.out, 0.85); a.note(0.5+i, h+0.9, h.toFixed(1), {tex:true, anchor:'middle', color:C.ink}); });
  a.hline(15, {color:C.mid, dash:'6 4', opacity:1}); a.note(2.95, 15.9, '\\text{phone }15\\;\\text{cm}', {tex:true, color:C.mid, anchor:'end', fs:13});
  return a.svg();
}
/* the correlation over time of a walker at 900 MHz */
function figTcWalk(){
  const fd = 5/3.6/(CL/0.9e9);
  const a = shAx(SZ({xr:[0,0.5], yr:[-0.5,1.1], xlabel:'\\tau\\;(\\text{s})', ylabel:'\\rho', xstep:0.1, yticksOverride:[-0.4,0,0.5,1]}), 3);
  a.hline(3, {color:C.muted, dash:'2 3', opacity:1});
  a.curve(t => 3 + J0(2*PI*fd*t), {color:C.mid, width:2.6, n:500});
  a.vline(1/fd, {color:C.err, dash:'6 4', opacity:1}); a.point(1/fd, 3 + J0(2*PI), {color:C.err, r:5});
  a.note(1/fd - 0.01, 3.78, 'T_c=0.24\\;\\text{s}', {tex:true, color:C.err, anchor:'end', fs:13});
  return a.svg();
}
/* a linear combiner with N branches */
function figStruct(){
  const it = [];
  [[50,'1'],[150,'2'],[270,'N']].forEach(([y, k]) => {
    it.push({t:'box', x:30, y, w:104, h:44, label:'branch '+k, fs:15, color:C.mid});
    it.push({t:'arrow', x1:134, y1:y+22, x2:190, y2:y+22, color:C.mid});
    it.push({t:'box', x:190, y, w:70, h:44, label:'\\alpha_'+k, tex:true, fs:16, color:C.h});
    it.push({t:'arrow', x1:260, y1:y+22, x2:352, y2:y < 100 ? 168 : y < 200 ? 183 : 198, color:C.h});
  });
  it.push({t:'text', x:82, y:262, label:'\\vdots', tex:true, fs:14, color:C.muted});
  it.push({t:'sum', x:366, y:183});
  it.push({t:'arrow', x1:380, y1:183, x2:416, y2:183, color:C.out});
  it.push({t:'box', x:416, y:158, w:118, h:50, label:'demodulator', fs:15, color:C.out});
  return P.blocks({w:560, h:340, items:it});
}
/* the three combiners on two branches whose SNRs are 1 and 4 (relative units) */
function figThreeRule(){
  const a = P.Axes(SZ({xr:[0,3], yr:[0,6], xlabel:'', ylabel:'\\gamma_\\Sigma', xticksOverride:[0.5,1.5,2.5], xtickfmt:v => ['SC','EGC','MRC'][Math.floor(v)], xstep:1, ystep:2, yticksOverride:[2,4,6]}));
  [[4,C.in],[4.5,C.mid],[5,C.out]].forEach(([v, col], i) => { bar(a, 0.2+i, 0.8+i, 0, v, col, 0.85); a.note(0.5+i, v+0.35, String(v), {tex:true, anchor:'middle', color:C.ink}); });
    a.hline(4, {color:C.muted, dash:'6 4', opacity:0.0});
  return a.svg();
}
/* output SNR against the weights (cos t, sin t) for branch amplitudes 1 and 2 */
function figMrcAngle(){
  const f = t => Math.pow(Math.cos(t) + 2*Math.sin(t), 2), d = 180/PI, ts = Math.atan(2);
  const a = P.Axes(SZ({xr:[0,90], yr:[0,6], xlabel:'\\vartheta\\;(\\text{deg})', ylabel:'\\gamma_\\Sigma', xstep:30, ystep:2, yticksOverride:[2,4,6]}));
  a.curve(x => f(x/d), {color:C.out, width:2.6, n:400});
  [[0,f(0),'1',C.in],[45,f(PI/4),'4.5',C.mid],[ts*d,f(ts),'5',C.out],[90,f(PI/2),'4',C.in]].forEach(([x, y, t, col]) => { a.point(x, y, {color:col, r:5}); });
  a.note(2, 0.45, '\\text{branch }1\\text{ only: }1', {tex:true, color:C.in, fs:13});
  a.note(40, 5.55, '\\text{equal: }4.5', {tex:true, color:C.mid, anchor:'end', fs:13});
  a.note(66, 5.55, '\\text{MRC: }5', {tex:true, color:C.out, fs:13});
  a.note(88, 3.4, '\\text{branch }2\\text{: }4', {tex:true, color:C.in, anchor:'end', fs:13});
  return a.svg();
}
/* the output SNR density of MRC with N branches, in units of the branch average */
function figMrcGain(){
  const fac = [1,1,2,6,24];
  const a = P.Axes(SZ({xr:[0,10], yr:[0,1.05], xlabel:'\\gamma_\\Sigma/\\bar\\gamma', ylabel:'p', xstep:2, yticksOverride:[0.5,1]}));
  [[1,C.err],[2,C.mid],[4,C.out]].forEach(([N, col]) => { a.curve(x => Math.pow(x, N-1)*EXP(-x)/fac[N-1], {color:col, width:2.4, n:400}); a.vline(N, {color:col, dash:'3 3', opacity:0.7}); });
  a.note(1.04, 0.88, 'N=1', {tex:true, color:C.err, fs:12}); a.note(2.04, 0.88, 'N=2', {tex:true, color:C.mid, fs:12}); a.note(4.04, 0.88, 'N=4', {tex:true, color:C.out, fs:12});
  return a.svg();
}
/* the density of a Rayleigh amplitude, its mean and its rms */
function figEgcAmp(){
  const a = P.Axes(SZ({xr:[0,3], yr:[0,1], xlabel:'r/\\sqrt{\\bar P}', ylabel:'p(r)', xstep:1, yticksOverride:[0.5,1]}));
  a.curve(z => 2*z*EXP(-z*z), {color:C.err, width:2.6, n:400});
  a.vline(SQ(PI)/2, {color:C.mid, dash:'6 4', opacity:1}); a.vline(1, {color:C.muted, dash:'3 3', opacity:1});
  a.note(0.84, 0.9, '\\sqrt\\pi/2', {tex:true, color:C.mid, anchor:'end'}); a.note(1.04, 0.9, '1', {tex:true, color:C.muted});
  return a.svg();
}
/* the traces of the three combiners on the same two branches (average 20 dB each) */
function figThree(){
  const a = twoAxes(), n = 800;
  const ss = (fn) => trace2(fn, n);
  a.poly(ss(t => brSnr(0, t)), {color:C.muted, width:1.2});
  a.poly(ss(t => 10*LOG(Math.max(brPow(0, t), brPow(1, t)))), {color:C.in, width:2});
  a.poly(ss(t => 10*LOG(Math.pow(SQ(brPow(0, t)) + SQ(brPow(1, t)), 2)/2)), {color:C.mid, width:2});
  a.poly(ss(t => 10*LOG(brPow(0, t) + brPow(1, t))), {color:C.out, width:2.4});
  a.hline(Y(10), {color:C.err, dash:'6 4', opacity:1});
  a.note(0.02, Y(31), '\\text{SC}', {tex:true, color:C.in}); a.note(0.22, Y(31), '\\text{EGC}', {tex:true, color:C.mid}); a.note(0.5, Y(31), '\\text{MRC}', {tex:true, color:C.out});
  return a.svg();
}
/* SC on two branches: the two branch SNRs (faint) and their maximum */
function figSc(){
  const a = twoAxes(), n = 800;
  a.poly(trace2(t => brSnr(0, t), n), {color:C.mid, width:1.4, opacity:0.55});
  a.poly(trace2(t => brSnr(1, t), n), {color:C.h, width:1.4, opacity:0.55});
  a.poly(trace2(t => 10*LOG(Math.max(brPow(0, t), brPow(1, t))), n), {color:C.out, width:2.6});
  a.hline(Y(10), {color:C.err, dash:'6 4', opacity:1});
  return a.svg();
}
/* the average SNR gain of selection, in dB */
function figScGain(){
  const a = P.Axes(SZ({xr:[0,4], yr:[0,4], xlabel:'N', ylabel:'\\text{gain}\\;(\\text{dB})', xticksOverride:[0.5,1.5,2.5,3.5], xtickfmt:v => String(Math.floor(v)+1), ystep:1, yticksOverride:[1,2,3,4]}));
  [1,2,3,4].forEach((N, i) => { let h = 0; for(let k=1;k<=N;k++) h += 1/k; const v = dbOf(h);
    bar(a, 0.2+i, 0.8+i, 0, v, C.in, 0.85); a.note(0.5+i, v+0.22, v.toFixed(2), {tex:true, anchor:'middle', color:C.ink, fs:13}); });
  return a.svg();
}
/* BER of N-branch maximal-ratio combining */
function figMrcBer(o){
  const a = berAx(Object.assign({xr:[0,30]}, o));
  berCurve(a, berB, C.muted, {dash:'6 4', width:1.6});
  [[1,C.err],[2,C.mid],[4,C.out]].forEach(([N, col]) => berCurve(a, g => mrcB(g, N), col));
  a.note(25.3, lg(mrcB(lin(25.3), 1))+0.55, 'N=1', {tex:true, color:C.err}); a.note(15.5, lg(mrcB(lin(15.5), 2))+0.6, 'N=2', {tex:true, color:C.mid}); a.note(10.4, -4.3, 'N=4', {tex:true, color:C.out});
  a.note(14, -0.7, '\\text{noise only}', {tex:true, color:C.muted, fs:12});
  return a.svg();
}
/* the Craig integrand [sin^2/(sin^2+g)]^N at 10 dB per branch for N = 1 and 2 */
function figCraigN(){
  const g = lin(10), f = (p, N) => Math.pow(Math.pow(Math.sin(p), 2)/(Math.pow(Math.sin(p), 2) + g), N);
  const a = P.Axes(SZ({xr:[0,PI/2], yr:[0,0.1], xlabel:'\\phi\\;(\\text{rad})', ylabel:'', xticksOverride:[0,0.5,1,1.5], xstep:0.5, yticksOverride:[0.05,0.1], ystep:0.05}));
  a.area(p => f(p, 2), 0, PI/2, {color:C.dec.out}); a.curve(p => f(p, 1), {color:C.err, width:2.4, n:300}); a.curve(p => f(p, 2), {color:C.out, width:2.6, n:300});
  a.note(1.1, 0.088, 'N=1', {tex:true, color:C.err}); a.note(1.1, 0.012, 'N=2', {tex:true, color:C.out});
  return a.svg();
}
/* the diversity gain read at 1e-3 */
function figGainRead(two){
  const a = berAx({xr:[0,30]});
  berCurve(a, berB, C.muted, {dash:'6 4', width:1.6});
  berCurve(a, g => mrcB(g, 1), C.err); berCurve(a, g => mrcB(g, 2), C.mid); if(!two) berCurve(a, g => mrcB(g, 4), C.out);
  a.hline(-3, {color:C.muted, dash:'3 3', opacity:0.7});
  const n1 = need(g => mrcB(g, 1), 1e-3), n2 = need(g => mrcB(g, 2), 1e-3), n4 = need(g => mrcB(g, 4), 1e-3);
  gapMark(a, n2, n1, -3, '12.9\\;\\text{dB}', C.mid, 'wedge');
  if(!two) gapMark(a, n4, n2, -3, '7.1\\;\\text{dB}', C.out, 'leftlow');
  return a.svg();
}
/* the dB saved by each doubling of the number of branches at 1e-3 */
function figDim(){
  const need4 = N => need(g => mrcB(g, N), 1e-3), a = P.Axes(SZ({xr:[0,3], yr:[0,16], xlabel:'', ylabel:'\\text{saved}\\;(\\text{dB})', xticksOverride:[0.5,1.5,2.5], xtickfmt:v => ['1 to 2','2 to 4','4 to 8'][Math.floor(v)], xstep:1, ystep:4, yticksOverride:[4,8,12,16]}));
  [[1,2],[2,4],[4,8]].forEach(([n0, n1], i) => { const v = need4(n0) - need4(n1);
    bar(a, 0.2+i, 0.8+i, 0, v, C.out, 0.85); a.note(0.5+i, v+0.7, v.toFixed(1), {tex:true, anchor:'middle', color:C.ink}); });
  return a.svg();
}
/* the three combiners at two branches */
function figCompare(){
  const a = berAx({xr:[0,30]});
  berCurve(a, g => mrcB(g, 1), C.err, {width:2});
  berCurve(a, g => scB(g, 2), C.in); berCurve(a, egc2B, C.mid); berCurve(a, g => mrcB(g, 2), C.out);
  a.hline(-3, {color:C.muted, dash:'3 3', opacity:0.7});
  [[12.58,C.in],[11.71,C.mid],[11.09,C.out]].forEach(([x, col]) => a.point(x, -3, {color:col, r:4.5}));
  a.note(21.5, -3.55, '\\text{one branch}', {tex:true, color:C.err, fs:13});
  a.note(12.2, lg(scB(lin(12.2), 2))+0.9, '\\text{SC}', {tex:true, color:C.in, fs:13}); a.note(6.8, -4.6, '\\text{MRC}', {tex:true, color:C.out, fs:13});
  return a.svg();
}
/* a table of what each combiner needs and what it gives */
function figWhichComb(){
  const it = [], rows = [['SC','one receiver, branch SNR','1.76','3.19',C.in],['EGC','phase of every branch','2.52','5.26',C.mid],['MRC','phase and gain of every branch','3.01','6.02',C.out]];
  it.push({t:'text', x:30, y:34, label:'combiner', fs:15, color:C.muted, anchor:'start'});
  it.push({t:'text', x:130, y:34, label:'needs', fs:15, color:C.muted, anchor:'start'});
  it.push({t:'text', x:400, y:34, label:'N = 2', fs:15, color:C.muted, anchor:'start'});
  it.push({t:'text', x:476, y:34, label:'N = 4', fs:15, color:C.muted, anchor:'start'});
  it.push({t:'line', d:'M20,46 H540', color:C.muted});
  rows.forEach((r, i) => { const y = 92+i*84; const w = r[1].split(' ');
    it.push({t:'text', x:30, y, label:r[0], fs:18, color:r[4], anchor:'start'});
    it.push({t:'text', x:130, y, label:w.slice(0,3).join(' '), fs:14, color:C.ink, anchor:'start'});
    if(w.length > 3) it.push({t:'text', x:130, y:y+20, label:w.slice(3).join(' '), fs:14, color:C.ink, anchor:'start'});
    it.push({t:'text', x:400, y, label:r[2]+' dB', fs:15, color:C.ink, anchor:'start'});
    it.push({t:'text', x:476, y, label:r[3]+' dB', fs:15, color:C.ink, anchor:'start'}); });
  return P.blocks({w:560, h:330, items:it});
}
/* distance gained from a saving of 12.87 dB at path-loss exponent 3 */
function figPlDist(){
  const a = P.Axes(SZ({xr:[0,0.8], yr:[0,30], xlabel:'d/d_1', ylabel:'\\text{extra path loss}\\;(\\text{dB})', xticksOverride:[0, LOG(2.6859), LOG(5)], xtickfmt:v => String(Math.round(Math.pow(10, v)*100)/100), ystep:10, yticksOverride:[10,20,30]}));
  a.curve(x => 30*x, {color:C.in, width:2.6});
  a.hline(12.87, {color:C.out, dash:'6 4', opacity:1}); a.vline(LOG(2.6859), {color:C.out, dash:'6 4', opacity:1});
  a.point(LOG(2.6859), 12.87, {color:C.out, r:5});
  a.note(0.02, 14.4, '12.87\\;\\text{dB}', {tex:true, color:C.out, fs:13});
  return a.svg();
}
/* the average SNR gains of the three combiners */
function figGainBars(){
  const a = P.Axes(EXO({xr:[0,6], yr:[0,7], xlabel:'', ylabel:'\\text{gain}\\;(\\text{dB})', xticksOverride:[1.5,4.5], xtickfmt:v => ['N=2','N=4'][Math.floor(v/3)], ystep:2, yticksOverride:[2,4,6]}));
  [[1.76,3.19],[2.52,5.26],[3.01,6.02]].forEach((p, k) => p.forEach((v, j) => { const x0 = j*3 + 0.2 + k*0.86; bar(a, x0, x0+0.76, 0, v, [C.in, C.mid, C.out][k], 0.85);
    a.note(x0+0.38, v+0.35, v.toFixed(2), {tex:true, anchor:'middle', color:C.ink, fs:11}); }));
  return a.svg();
}
/* correlation against the spacing in centimetres at 900 MHz */
function figSpaceCm(){
  const lam = 100*CL/0.9e9, a = shAx(EXO({xr:[0,40], yr:[-0.5,1.1], xlabel:'d\\;(\\text{cm})', ylabel:'\\rho', xstep:10, yticksOverride:[-0.4,0,0.5,1]}), 3);
  a.hline(3, {color:C.muted, dash:'2 3', opacity:1});
  a.curve(x => 3 + J0(2*PI*x/lam), {color:C.mid, width:2.4, n:500});
  a.point(0.383*lam, 3, {color:C.err, r:4.5});
  return a.svg();
}
/* the chapter in four boxes */
function figChain(){
  const it = [], bx = [['Modulation','BER in noise',C.in],['Fading','17 dB penalty',C.err],['Outage','gap in dB',C.h],['Diversity','12.9 dB saved',C.out]];
  bx.forEach((b, i) => { const x = 20 + i*135;
    it.push({t:'box', x, y:130, w:112, h:60, label:b[0]+'\n'+b[1], fs:14, color:b[2]});
    if(i < 3) it.push({t:'arrow', x1:x+112, y1:160, x2:x+135, y2:160, color:C.muted}); });
  it.push({t:'text', x:280, y:100, label:'the cost of fading and its cure', fs:15, color:C.muted});
  return P.blocks({w:560, h:300, items:it});
}

const SC = [

/* ---------------------------------------------------------------- 3.0 ---- */
{ id:'m3-open', module:'M3', nav:'Chapter 3 opening', title:'Modulation and Diversity in Fading',
  objective:'See what fading costs a digital link in error rate and how extra receive antennas recover most of that cost.',
  keywords:'chapter 3 overview modulation diversity fading bit error rate awgn rayleigh outage selection equal gain maximal ratio combining',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 3 · Modulation and diversity in fading'},
  {t:'title', level:1, text:'Modulation and Diversity in Fading'},
  {t:'lede', text:'Chapter 2 showed that the received power fades. This chapter measures what the fade costs a digital link and how a second antenna removes most of the cost.'},
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
      {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">In noise alone the bit error rate falls steeply with SNR. In Rayleigh fading it falls only as $1/(4\\bar\\gamma_b)$, so $10^{-3}$ needs $24$ dB instead of $6.8$ dB.</span>'},
      {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">Two receive antennas with maximal-ratio combining save $12.9$ dB at $10^{-3}$. Four save $19.9$ dB.</span>'}
    ]}
  ], right:[
    {t:'grid', cols:1, gap:'10px', items:[
      [{t:'fig', svg:figOpenBer}],
      [{t:'fig', svg:figOpenDiv}]
    ]}
  ]}
]},

/* ---------------------------------------------------------------- 3.1 ---- */
SL({ id:'m3-bits', title:'From bits to symbols',
  obj:'Describe how a mapper turns $k$ bits into one symbol and how the symbol modulates the carrier.',
  kw:'modulation mapper bits symbol in-phase quadrature carrier cosine sine signal space symbol time bit rate',
  fig:figBits, cap:'The mapper groups $k$ bits into one symbol, a pair $(s_I,s_Q)$. The two values scale a cosine and a sine of the carrier.',
  cards:[
    def('Symbol', 'A <b>mapper</b> takes $k$ bits and picks one of $M=2^k$ <b>symbols</b>. A symbol is a pair of numbers $(s_I,s_Q)$, the in-phase and quadrature values.'),
    [1, eq('Transmitted signal', 's(t)=s_I\\cos(2\\pi f_ct)-s_Q\\sin(2\\pi f_ct)',
      'The cosine and the sine are orthogonal, so the two values do not disturb each other. One symbol lasts $T_s$ and the bit rate is $k/T_s$.')],
    [2, gv('A 16-QAM symbol is one of $16$ points.', 'It carries', 'm3-bits', ['$4$ bits','$2$ bits','$16$ bits'], 0, '$M=2^k=16$, so $k=4$.')]
  ]}),

SL({ id:'m3-const', title:'Three constellations',
  obj:'Draw the BPSK, QPSK and 16-QAM constellations and read the bits that each point carries.',
  kw:'constellation bpsk qpsk 16-qam gray labels bits per symbol in-phase quadrature unit average energy neighbours distance',
  fig:figConstPlain, cap:'The three constellations at unit average symbol energy. Neighbouring QPSK points differ in one bit (Gray labels).',
  cards:[
    def('Constellation', 'The <b>constellation</b> is the set of all symbols in the $(I,Q)$ plane. BPSK has $2$ points, QPSK $4$ and 16-QAM $16$.'),
    [1, warn('Gray labels', 'Neighbouring points differ in exactly one bit. A symbol error to a neighbour then costs one bit error, not two.')],
    [1, def('Built from simpler parts', 'QPSK is one BPSK signal on $I$ and one on $Q$. 16-QAM is one 4-level signal on $I$ and one on $Q$.')],
    [2, gv('All three have average symbol energy $1$.', 'The closest neighbours are in', 'm3-const', ['16-QAM','QPSK','BPSK'], 0,
      'The same energy is shared by $16$ points. Neighbours are $2/\\sqrt{10}=0.63$ apart, against $\\sqrt2=1.41$ for QPSK and $2$ for BPSK.')]
  ]}),

SL({ id:'m3-snr', title:'SNR per bit and per symbol',
  obj:'Relate the SNR per symbol to the SNR per bit and state why curves are compared at equal SNR per bit.',
  kw:'snr per bit per symbol eb n0 es n0 db 3.01 6.02 energy per bit bits per symbol noise density two-sided',
  fig:figSnrBars, cap:'The shift in dB between the SNR per symbol and the SNR per bit, $10\\log_{10}k$.',
  cards:[
    def('Two SNRs', 'The noise has two-sided density $N_0/2$. The <b>SNR per symbol</b> is $\\gamma_s=E_s/N_0$ and the <b>SNR per bit</b> is $\\gamma_b=E_b/N_0$.'),
    eq('Symbol and bit', '\\gamma_s=k\\,\\gamma_b,\\qquad 10\\log_{10}\\gamma_s=10\\log_{10}\\gamma_b+10\\log_{10}k',
      'A symbol holds $k$ bits, so $E_s=kE_b$. The shift is $3.01$ dB for QPSK and $6.02$ dB for 16-QAM.'),
    [1, warn('Equal energy per bit', 'Every error curve in this chapter uses $\\gamma_b$. Energy per bit is the fair basis for comparing modulations that carry different numbers of bits.')],
    [2, gv('A QPSK link has $\\gamma_b=7$ dB.', 'Its SNR per symbol is', 'm3-snr', ['$10$ dB','$7$ dB','$14$ dB'], 0, '$7+10\\log_{10}2=10.0$ dB.')]
  ]}),

SL({ id:'m3-noise', title:'Noise smears the points',
  obj:'See that denser constellations overlap more at equal SNR per bit and find the noise spread on each axis.',
  kw:'noise clouds received points constellation 8 db per bit sigma per axis overlap denser errors simulated',
  fig:figNoise, cap:'Simulated receptions at $\\gamma_b=8$ dB. The number under each panel is the bit error rate.',
  cards:[
    def('Received points', 'The receiver sees a symbol plus Gaussian noise on $I$ and on $Q$. Each point turns into a cloud.'),
    [1, eq('Spread on each axis', '\\sigma=\\sqrt{\\frac{N_0}{2}}=\\sqrt{\\frac{E_s}{2k\\gamma_b}}',
      'With $E_s=1$ and $\\gamma_b=8$ dB, $\\sigma=0.28$, $0.20$ and $0.14$. The step uses $N_0=E_s/(k\\gamma_b)$.')],
    [1, warn('Denser means closer', 'More points share the same energy, so neighbours sit closer and the clouds overlap. The bit error rate rises.')],
    [2, gv('All three run at $\\gamma_b=8$ dB.', 'The highest bit error rate belongs to', 'm3-noise', ['16-QAM','QPSK','BPSK'], 0, '$9.2\\times10^{-3}$ against $1.9\\times10^{-4}$.')]
  ]}),

SL({ id:'m3-bpsk', title:'The BPSK error rate (derivation)', hd:'The BPSK Error Rate (Derivation)',
  obj:'Derive the BPSK bit error rate in noise from the Gaussian decision variable.',
  kw:'derivation bpsk bit error rate q function gaussian tail decision variable matched filter threshold energy per bit',
  fig:figBpskPdf, cap:'The densities of the decision variable $r$ for the two symbols. The shaded area is the probability of deciding wrongly when $+\\sqrt{E_b}$ was sent.',
  cards:[
    eq('Step 1 · The decision variable', 'r=\\pm\\sqrt{E_b}+n,\\qquad n\\sim\\mathcal N\\Big(0,\\frac{N_0}{2}\\Big)',
      'The matched-filter output is the sent value plus Gaussian noise of variance $N_0/2$. The receiver decides $+$ when $r>0$.'),
    [1, eq('Step 2 · Error probability', '\\begin{aligned}P_b&=P\\big(n<-\\sqrt{E_b}\\big)\\\\&=P\\Big(\\frac{n}{\\sqrt{N_0/2}}>\\frac{\\sqrt{E_b}}{\\sqrt{N_0/2}}\\Big)\\\\&=Q\\Big(\\sqrt{\\frac{2E_b}{N_0}}\\Big)\\end{aligned}',
      'The ratio $n/\\sqrt{N_0/2}$ is standard Gaussian, so its upper tail is $Q(z)=\\frac{1}{\\sqrt{2\\pi}}\\int_z^\\infty e^{-t^2/2}dt$. Sending $-\\sqrt{E_b}$ gives the same result.')],
    [2, gv('BPSK runs at $\\gamma_b=8$ dB.', 'The bit error rate is about', 'm3-bpsk', ['$2\\times10^{-4}$','$2\\times10^{-2}$','$2\\times10^{-6}$'], 0,
      '$\\gamma_b=6.31$, so $P_b=Q(\\sqrt{12.6})=Q(3.55)=1.9\\times10^{-4}$.')]
  ]}),

SL({ id:'m3-bpsk-b', title:'The QPSK error rate (derivation)', hd:'The QPSK Error Rate (Derivation)',
  obj:'Show that QPSK has the same bit error rate per bit as BPSK and find its symbol error rate.',
  kw:'derivation qpsk bit error rate symbol error rate two bpsk in-phase quadrature independent gray one bit error ps pb',
  fig:figQpsk, cap:'A QPSK symbol is $\\pm A$ on each axis. The in-phase bit and the quadrature bit are decided separately.',
  cards:[
    eq('Step 1 · Energy', 'E_s=A^2+A^2=2A^2,\\qquad E_b=\\frac{E_s}{2}=A^2',
      'The symbol energy is shared by two bits. Each axis has amplitude $A=\\sqrt{E_b}$.'),
    [1, eq('Step 2 · Two BPSK decisions', 'P_b=Q\\Big(\\sqrt{\\frac{2E_b}{N_0}}\\Big)=Q\\big(\\sqrt{2\\gamma_b}\\big)',
      'The $I$ bit meets only the $I$ noise, of variance $N_0/2$, and its threshold is at distance $A=\\sqrt{E_b}$. This is the BPSK problem. The $Q$ bit is identical.')],
    [2, eq('Step 3 · Symbol error', 'P_s=1-\\big[1-Q(\\sqrt{2\\gamma_b})\\big]^2\\approx2Q(\\sqrt{2\\gamma_b})',
      'The symbol is right only if both bits are right. With Gray labels a symbol error is nearly always one bit error, so $P_b\\approx P_s/2$.')],
    [3, gv('A QPSK link has $\\gamma_b=7$ dB.', 'Its bit error rate is about', 'm3-bpsk-b', ['$7.7\\times10^{-4}$','$1.5\\times10^{-3}$','$3.9\\times10^{-4}$'], 0,
      '$Q(\\sqrt{10.02})=Q(3.166)=7.7\\times10^{-4}$. The symbol error rate is twice that, $1.5\\times10^{-3}$.')]
  ]}),

SL({ id:'m3-qam', title:'The 16-QAM levels (derivation)', hd:'The 16-QAM Levels (Derivation)',
  obj:'Write the 16-QAM symbol energy and the distance to a threshold in units of the noise.',
  kw:'derivation 16-qam levels four-level pam energy per symbol 10 d squared distance noise a equals sqrt 0.8 gamma b thresholds gray',
  fig:figQamLevels, cap:'The four levels on one axis with Gray labels. The dashed lines are the decision thresholds. Each level lies a distance $d$ from its nearest threshold.',
  cards:[
    def('Two 4-level signals', 'A 16-QAM symbol is a pair of levels, each in $\\{-3d,-d,d,3d\\}$. Each axis carries two bits, and the noise on the two axes is independent.'),
    [1, eq('Step 1 · Average energy', '\\begin{aligned}E_s&=2\\cdot\\frac{(3d)^2+d^2+d^2+(3d)^2}{4}\\\\&=10d^2,\\qquad E_b=\\frac{E_s}{4}=2.5d^2\\end{aligned}',
      'Each axis has mean square $5d^2$ and there are two axes. A symbol holds four bits.')],
    [2, eq('Step 2 · Distance in noise units', '\\begin{aligned}a&=\\frac{d}{\\sqrt{N_0/2}}=\\sqrt{\\frac{2d^2}{N_0}}\\\\&=\\sqrt{\\frac{2E_b}{2.5N_0}}=\\sqrt{0.8\\,\\gamma_b}\\end{aligned}',
      'A threshold lies $d$ from the nearest level, which is $a$ noise standard deviations. At $\\gamma_b=10$ dB, $a=2.83$. The next scene counts the bit errors in terms of $a$.')]
  ]}),

SL({ id:'m3-qam-b', title:'The 16-QAM error rate (derivation)', hd:'The 16-QAM Error Rate (Derivation)',
  obj:'Count the bit errors of the two Gray bits on one axis and average them into the 16-QAM bit error rate.',
  kw:'derivation 16-qam bit error rate gray labels first bit second bit q a q 3a q 5a average 0.75 0.5 0.25 levels crossing',
  fig:figQamLevels, cap:'Gray labels $00,01,11,10$. The first bit flips at the middle threshold. The second bit is $1$ for the inner levels and $0$ for the outer ones.',
  cards:[
    eq('Step 1 · First bit', 'P_1=\\frac12\\big[Q(a)+Q(3a)\\big]',
      'The first bit is the sign. From $\\pm d$ it is wrong if the noise exceeds $d$ towards zero, probability $Q(a)$. From $\\pm3d$ it is wrong beyond $3d$, probability $Q(3a)$. Each case is half of the levels.'),
    [1, eq('Step 2 · Second bit', 'P_2=\\frac12\\Big[\\big(Q(a)+Q(3a)\\big)+\\big(Q(a)-Q(5a)\\big)\\Big]',
      'From $d$ the bit is wrong if the decision is $3d$ (noise above $d$) or $-3d$ (noise below $-3d$). From $3d$ it is wrong for noise below $-d$, except below $-5d$, where the decision $-3d$ has the right bit.')],
    [2, eq('Step 3 · Average', '\\begin{aligned}P_b&=\\frac12(P_1+P_2)\\\\&=\\frac34Q(a)+\\frac12Q(3a)-\\frac14Q(5a)\\end{aligned}',
      'The two axes are alike, so one axis gives the bit error rate. Here $a=\\sqrt{0.8\\gamma_b}$.')],
    [3, err('count a symbol error as four bit errors. With Gray labels a step to a neighbouring level changes one bit.')]
  ]}),

SL({ id:'m3-curves', title:'Reading a BER curve',
  obj:'Read the SNR per bit that a modulation needs for a target bit error rate and compare the three constellations.',
  kw:'ber curve awgn waterfall bpsk qpsk 16-qam target bit error rate read snr needed comparison 8 db 48 times',
  fig:figCurves, cap:'Bit error rate against SNR per bit in noise. BPSK and QPSK share one curve. The dots mark $\\gamma_b=8$ dB.',
  cards:[
    def('The waterfall', 'The error rate falls steeply once the SNR passes a few dB. To read a curve, go up to the target, across to the curve and down to the SNR.'),
    [1, eq('The two curves', 'P_b^{\\text{QPSK}}=Q(\\sqrt{2\\gamma_b}),\\qquad P_b^{16\\text{-QAM}}=\\frac34Q(\\sqrt{0.8\\gamma_b})+\\frac12Q(\\sqrt{7.2\\gamma_b})-\\frac14Q(\\sqrt{20\\gamma_b})',
      'The arguments are $a$, $3a$ and $5a$ of the last scene, with $a^2=0.8\\gamma_b$.')],
    [2, gv('Both run at $\\gamma_b=8$ dB.', 'Compared with QPSK, 16-QAM makes', 'm3-curves', ['about $50$ times more bit errors','about $5$ times more','about $500$ times more'], 0,
      '$9.2\\times10^{-3}/1.9\\times10^{-4}=48$.')]
  ]}),

SL({ id:'m3-ex-price', title:'Worked example: the price of more bits (1/2)', hd:'Worked Example: The Price of More Bits (1/2)', ey:'Chapter 3 · Worked example',
  obj:'Find the SNR per bit that QPSK and 16-QAM need for a bit error rate of $10^{-3}$ in noise.',
  kw:'worked example qpsk 16-qam bit error rate 1e-3 inverse q function 3.090 snr needed 6.8 db 10.5 db',
  fig:()=>figPrice(1), cap:'The two curves with the target level $10^{-3}$. The dots mark the SNR each needs.',
  cards:[
    def('Given', 'A radio can use QPSK ($2$ bits per symbol) or 16-QAM ($4$ bits per symbol). The target is a bit error rate of $10^{-3}$ in noise.<div class="nsep"></div>Find the $\\gamma_b$ each needs.',
      {key:'m3-ex-price', choices:['QPSK $6.8$ dB, 16-QAM $10.5$ dB','QPSK $3.4$ dB, 16-QAM $10.5$ dB','both $6.8$ dB'], answer:0,
       why:'16-QAM packs more points at the same energy per bit, so it needs more.'}),
    [1, eq('Step 1 · QPSK', '\\begin{aligned}Q(\\sqrt{2\\gamma_b})&=10^{-3}\\\\\\sqrt{2\\gamma_b}&=3.090\\\\\\gamma_b&\\approx4.775=6.79\\;\\text{dB}\\end{aligned}',
      'Invert $Q$ with a table or calculator: $Q(3.090)=10^{-3}$. Then square and halve.')],
    [2, eq('Step 2 · 16-QAM', '\\begin{aligned}\\tfrac34Q(a)&\\approx10^{-3}\\\\Q(a)&=1.33\\times10^{-3}\\Rightarrow a=3.004\\\\\\gamma_b&=\\frac{a^2}{0.8}=11.28=10.52\\;\\text{dB}\\end{aligned}',
      'The terms $Q(3a)$ and $Q(5a)$ are below $10^{-18}$, so only the first term matters. Recall $a=\\sqrt{0.8\\gamma_b}$.')]
  ]}),

SL({ id:'m3-ex-price-b', title:'Worked example: the price of more bits (2/2)', hd:'Worked Example: The Price of More Bits (2/2)', ey:'Chapter 3 · Worked example',
  obj:'Compare the two SNRs and state what the extra power buys.',
  kw:'worked example difference 3.7 db twice the bits per symbol data rate same bandwidth equal snr per bit common error',
  fig:()=>figPrice(2), cap:'The horizontal distance between the two dots is the extra power per bit that 16-QAM needs.',
  cards:[
    eq('Step 3 · The difference', '10.52-6.79=3.73\\;\\text{dB}',
      'The extra power per bit that 16-QAM needs for the same error rate.'),
    [1, def('What it buys', '16-QAM sends $4$ bits per symbol instead of $2$. In the same bandwidth the data rate doubles. The price is $3.7$ dB more energy per bit.')],
    [2, err('compare the two at equal SNR per symbol. Energy per bit is the fair basis, since 16-QAM carries twice as many bits per symbol.')]
  ]}),

/* ---- fading ---- */
SL({ id:'m3-fadesnr', title:'The SNR moves with the fade',
  obj:'Write the SNR at each moment as the average SNR plus the fade in dB and compare it with the SNR the link needs.',
  kw:'instantaneous snr average snr fade db needed snr threshold simulated trace 25 hz doppler 20 db average 10 db needed',
  fig:figFadeSnr, cap:'Simulated SNR of a link that averages $20$ dB, in a car at $30$ km/h on $900$ MHz ($f_D=25$ Hz). The shaded part is below the $10$ dB the link needs.',
  cards:[
    def('SNR at the receiver', 'The received power is the mean power times the fade. In dB, the SNR at each moment is the average SNR plus the fade, as in Chapter 2.'),
    [1, eq('Instantaneous SNR', '\\gamma_b(t)=\\bar\\gamma_b\\,|h(t)|^2,\\qquad \\gamma_b(t)\\big|_{\\text{dB}}=\\bar\\gamma_b\\big|_{\\text{dB}}+10\\log_{10}|h(t)|^2',
      '$h(t)$ is the complex channel gain with $E|h|^2=1$. $\\bar\\gamma_b$ is the average SNR per bit.')],
    [2, gv('The average SNR is $20$ dB and the link needs $10$ dB.', 'The SNR is below the need for about', 'm3-fadesnr', ['$10\\%$ of the time','$1\\%$ of the time','$0.1\\%$ of the time'], 0,
      '$1-e^{-0.1}=9.5\\%$, the $10$ dB row of Chapter 2.')]
  ]}),

SL({ id:'m3-berinst', title:'One curve, many SNRs',
  obj:'State that in slow flat fading the bit error rate at each moment is the AWGN rate at the instantaneous SNR.',
  kw:'instantaneous ber awgn curve slow flat fading constant over symbol fade moves along curve 1500 times 5 db',
  fig:figBerInst, cap:'The noise-only curve with three instantaneous SNR values. The fade moves the operating point along it.',
  cards:[
    def('BER at a moment', 'If the channel is nearly constant over a symbol, the error rate at that moment is the noise-only rate for the instantaneous SNR.'),
    [1, eq('Slow, flat fading', 'P_b(t)=Q\\Big(\\sqrt{2\\gamma_b(t)}\\Big)',
      'Assumes the gain is constant during a symbol and the same across the signal band.')],
    [1, warn('Steep curve', 'A fall of $5$ dB, from $10$ dB to $5$ dB, raises the error rate from $3.9\\times10^{-6}$ to $6.0\\times10^{-3}$, about $1500$ times.')],
    [2, gv('A fade takes the SNR from $10$ dB down to $5$ dB.', 'The bit error rate', 'm3-berinst', ['rises about $1500$ times','rises about $5$ times','doubles'], 0,
      '$6.0\\times10^{-3}/3.9\\times10^{-6}\\approx1.5\\times10^{3}$.')]
  ]}),

SL({ id:'m3-avg', title:'The average BER in Rayleigh fading (derivation 1/2)', hd:'The Average BER in Rayleigh Fading (Derivation 1/2)',
  obj:'Set up the average bit error rate as an integral over the exponential SNR density and remove the Gaussian tail with Craig\'s form.',
  kw:'derivation average ber rayleigh fading integral exponential snr density craig form q function finite integral swap order of integration',
  fig:figAvgInt, cap:'At $\\bar\\gamma_b=8$ dB: the density of the SNR (amber), the noise-only BER at each SNR (blue) and their product, whose area is the average.',
  cards:[
    eq('Step 1 · The average', '\\bar P_b=\\int_0^\\infty Q\\big(\\sqrt{2\\gamma}\\big)\\,\\frac{1}{\\bar\\gamma}e^{-\\gamma/\\bar\\gamma}\\,d\\gamma',
      'Weigh the noise-only error rate by how often each SNR occurs. In Rayleigh fading the SNR is exponential with mean $\\bar\\gamma$.'),
    [1, eq('Step 2 · Craig\'s form of $Q$', 'Q(z)=\\frac{1}{\\pi}\\int_0^{\\pi/2}\\exp\\Big(-\\frac{z^2}{2\\sin^2\\phi}\\Big)d\\phi,\\quad z=\\sqrt{2\\gamma}\\;\\Rightarrow\\;Q=\\frac1\\pi\\int_0^{\\pi/2}e^{-\\gamma/\\sin^2\\phi}d\\phi',
      'The integrand is nonnegative, so the angle integral can be exchanged with the $\\gamma$ integral. The form is a standard identity for $z>0$.')],
    [2, eq('Step 3 · The inner integral', '\\begin{aligned}\\bar P_b&=\\frac1\\pi\\int_0^{\\pi/2}\\Big[\\int_0^\\infty\\frac{1}{\\bar\\gamma}e^{-\\gamma\\,(1/\\sin^2\\phi+1/\\bar\\gamma)}d\\gamma\\Big]d\\phi\\\\&=\\frac1\\pi\\int_0^{\\pi/2}\\frac{1/\\bar\\gamma}{1/\\sin^2\\phi+1/\\bar\\gamma}\\,d\\phi=\\frac1\\pi\\int_0^{\\pi/2}\\frac{\\sin^2\\phi}{\\sin^2\\phi+\\bar\\gamma}\\,d\\phi\\end{aligned}',
      'The inner integral is $\\int_0^\\infty e^{-s\\gamma}d\\gamma=1/s$ with $s=1/\\sin^2\\phi+1/\\bar\\gamma$.')]
  ]}),

SL({ id:'m3-avg-b', title:'The average BER in Rayleigh fading (derivation 2/2)', hd:'The Average BER in Rayleigh Fading (Derivation 2/2)',
  obj:'Evaluate the angle integral, state the closed form and its high-SNR limit.',
  kw:'derivation average ber rayleigh closed form tangent substitution one over four gamma high snr limit 10 db 20 db 30 db',
  fig:figCraigInt, cap:'The integrand at $\\bar\\gamma=10$ dB. The shaded area divided by $\\pi$ is the average bit error rate, $2.3\\times10^{-2}$.',
  cards:[
    eq('Step 4 · Split the integrand', '\\bar P_b=\\frac1\\pi\\int_0^{\\pi/2}\\Big[1-\\frac{\\bar\\gamma}{\\sin^2\\phi+\\bar\\gamma}\\Big]d\\phi=\\frac12-\\frac{\\bar\\gamma}{\\pi}\\int_0^{\\pi/2}\\frac{d\\phi}{\\sin^2\\phi+\\bar\\gamma}',
      'Write the fraction as one minus a remainder. The first part integrates to $1/2$.'),
    [1, eq('Step 5 · Substitute $u=\\tan\\phi$', '\\begin{aligned}\\int_0^{\\pi/2}\\frac{d\\phi}{\\sin^2\\phi+\\bar\\gamma}&=\\int_0^\\infty\\frac{du}{\\bar\\gamma+(1+\\bar\\gamma)u^2}\\\\&=\\frac{1}{\\sqrt{\\bar\\gamma(1+\\bar\\gamma)}}\\cdot\\frac\\pi2\\end{aligned}',
      'With $u=\\tan\\phi$: $\\sin^2\\phi=u^2/(1+u^2)$ and $d\\phi=du/(1+u^2)$. The limits $0,\\pi/2$ become $0,\\infty$. Then $\\int_0^\\infty du/(p+qu^2)=\\pi/(2\\sqrt{pq})$.')],
    [2, eq('Step 6 · Result', '\\bar P_b=\\frac12\\Big(1-\\sqrt{\\frac{\\bar\\gamma}{1+\\bar\\gamma}}\\Big)\\approx\\frac{1}{4\\bar\\gamma}',
      'For large $\\bar\\gamma$, $\\sqrt{\\bar\\gamma/(1+\\bar\\gamma)}\\approx1-1/(2\\bar\\gamma)$. At $10$, $20$, $30$ dB the rate is $2.3\\times10^{-2}$, $2.5\\times10^{-3}$, $2.5\\times10^{-4}$.')]
  ]}),

SL({ id:'m3-deep', title:'Deep fades dominate the average',
  obj:'Find which fades cause most of the errors in Rayleigh fading and what share of the time they occupy.',
  kw:'deep fades dominate average ber share of errors share of time bands 20 db below average 74.5 25.5 1 percent 8.5 percent',
  fig:figDeep, cap:'Share of the time and share of the errors by depth of the fade below the average, for $\\bar\\gamma_b=20$ dB.',
  cards:[
    def('Where the errors come from', 'Split the fades into bands by depth below the average. In each band, multiply the error rate by the share of the time.'),
    [1, eq('Share of the errors', '\\text{share}_i=\\frac{\\int_{\\text{band }i}Q(\\sqrt{2\\gamma})\\,p(\\gamma)\\,d\\gamma}{\\bar P_b}',
      'Computed at $\\bar\\gamma_b=20$ dB. The shares add to $100\\%$.')],
    [1, warn('Rare fades dominate', 'Fades deeper than $20$ dB fill $1\\%$ of the time and cause $74.5\\%$ of the errors. A further $8.5\\%$ of the time, $10$ to $20$ dB deep, adds $25.5\\%$.')],
    [2, gv('The average SNR is $20$ dB.', 'Nearly all errors come from', 'm3-deep', ['the deepest $10\\%$ of the time','the shallow half of the time','all times equally'], 0,
      'Fades deeper than $10$ dB fill $9.5\\%$ of the time and cause more than $99.99\\%$ of the errors.')]
  ]}),

SL({ id:'m3-awgn-ray', title:'AWGN against Rayleigh',
  obj:'Compare the bit error rate of BPSK in noise and in Rayleigh fading on one chart.',
  kw:'awgn rayleigh comparison bpsk average ber one over four gamma slope straight line fading curve far above 20 db 2.5e-3',
  fig:figAwgnRay, cap:'BPSK in noise (blue) and in slow flat Rayleigh fading (red). QPSK has the same curves per bit. The dot marks $2.5\\times10^{-3}$ at $20$ dB.',
  cards:[
    def('Two slopes', 'In noise the error rate falls faster and faster. In Rayleigh fading it falls about tenfold for every $10$ dB at high SNR, a straight line on this chart.'),
    [1, eq('The two formulas', 'P_b^{\\text{AWGN}}=Q(\\sqrt{2\\gamma_b}),\\qquad\\bar P_b^{\\text{Rayleigh}}=\\frac12\\Big(1-\\sqrt{\\frac{\\bar\\gamma_b}{1+\\bar\\gamma_b}}\\Big)',
      'At $20$ dB the first is $10^{-45}$ and the second is $2.5\\times10^{-3}$.')],
    [2, gv('BPSK in Rayleigh fading has $\\bar\\gamma_b=20$ dB.', 'The average bit error rate is about', 'm3-awgn-ray', ['$2.5\\times10^{-3}$','$10^{-10}$','$2.5\\times10^{-5}$'], 0,
      '$1/(4\\times100)=2.5\\times10^{-3}$.')]
  ]}),

SL({ id:'m3-penalty', title:'Reading the fading penalty',
  obj:'Read the extra SNR that fading needs at a target error rate and state the ten-times-per-ten-dB rule.',
  kw:'fading penalty horizontal gap 17.2 db 34.4 db 1e-3 1e-5 awgn rayleigh ten times per ten db target ber',
  fig:figPenalty, cap:'The horizontal distance between the curves at a target is the extra SNR that fading costs.',
  cards:[
    def('Fading penalty', 'At a given error rate, the extra SNR that Rayleigh fading needs, compared with noise alone.'),
    [1, eq('Two targets', '\\begin{array}{c|ccc}\\text{target}&\\text{noise}&\\text{Rayleigh}&\\text{penalty}\\\\\\hline10^{-3}&6.8\\;\\text{dB}&24.0\\;\\text{dB}&17.2\\;\\text{dB}\\\\10^{-5}&9.6\\;\\text{dB}&44.0\\;\\text{dB}&34.4\\;\\text{dB}\\end{array}',
      'Going from $10^{-3}$ to $10^{-5}$ costs $20$ dB in Rayleigh fading and $2.8$ dB in noise.')],
    [1, warn('Ten times per ten dB', 'From $\\bar P_b\\approx1/(4\\bar\\gamma_b)$, ten times more SNR gives a tenth of the error rate. The rule holds above about $10$ dB.')],
    [2, gv('A Rayleigh link meets $10^{-3}$ at $24$ dB.', 'To meet $10^{-4}$ it needs about', 'm3-penalty', ['$34$ dB','$27$ dB','$44$ dB'], 0, 'A tenth of the error rate needs ten times the SNR, which is $10$ dB more.')]
  ]}),

SL({ id:'m3-higher', title:'Higher order in fading',
  obj:'Compare QPSK and 16-QAM in Rayleigh fading and in noise at a target error rate.',
  kw:'16-qam qpsk rayleigh fading gap 2.98 db awgn gap 3.73 db higher order modulation cost average ber target 1e-3',
  fig:figHigher, cap:'QPSK and 16-QAM in Rayleigh fading (solid) and in noise (dashed). The gap at $10^{-3}$ is $3.0$ dB in fading.',
  cards:[
    def('Same ordering', 'Fading does not change which modulation is cheaper. It raises the cost of every one.'),
    [1, eq('SNR per bit at $10^{-3}$ (dB)', '\\begin{array}{c|cc}&\\text{noise}&\\text{Rayleigh}\\\\\\hline\\text{QPSK}&6.8&24.0\\\\16\\text{-QAM}&10.5&26.9\\\\\\text{gap}&3.7&3.0\\end{array}',
      'The 16-QAM curve in fading is the exact Gray expression averaged over the exponential SNR density.')],
    [2, gv('Both run at $10^{-3}$.', 'The extra power that 16-QAM needs over QPSK is larger in', 'm3-higher', ['noise ($3.7$ dB against $3.0$ dB)','Rayleigh fading','neither: they are equal'], 0,
      'The table gives $3.7$ dB in noise and $3.0$ dB in fading.')]
  ]}),

SL({ id:'m3-higher-b', title:'16-QAM in Rayleigh fading (derivation)', hd:'16-QAM in Rayleigh Fading (Derivation)',
  obj:'Average each Q term of the 16-QAM bit error rate over the Rayleigh density and find the high-SNR gap to QPSK.',
  kw:'derivation 16-qam rayleigh average q term beta c equals beta gamma over 2 high snr ratio 1.989 2.99 db qpsk',
  fig:figQamTerms, cap:'The average bit error rate of 16-QAM in Rayleigh fading (solid) and the size of its three weighted terms (dashed). The third term is subtracted.',
  cards:[
    eq('Step 1 · One term', '\\int_0^\\infty Q\\big(\\sqrt{\\beta\\gamma}\\big)\\frac{e^{-\\gamma/\\bar\\gamma}}{\\bar\\gamma}d\\gamma=\\frac12\\Big[1-\\sqrt{\\frac{c}{1+c}}\\Big]\\equiv F(c),\\quad c=\\frac{\\beta\\bar\\gamma}{2}',
      'The steps are those of the BPSK derivation. Craig\'s form gives $e^{-\\beta\\gamma/(2\\sin^2\\phi)}$, so $\\bar\\gamma$ is replaced by $c=\\beta\\bar\\gamma/2$. BPSK has $\\beta=2$.'),
    [1, eq('Step 2 · The three terms', '\\bar P_b^{16\\text{-QAM}}=\\frac34F(0.4\\bar\\gamma_b)+\\frac12F(3.6\\bar\\gamma_b)-\\frac14F(10\\bar\\gamma_b)',
      'The terms of $P_b$ have $\\beta=0.8$, $7.2$ and $20$. So $c=0.4\\bar\\gamma_b$, $3.6\\bar\\gamma_b$ and $10\\bar\\gamma_b$.')],
    [2, eq('Step 3 · High SNR', '\\bar P_b\\approx\\frac{1}{4\\bar\\gamma_b}\\Big[\\frac{0.75}{0.4}+\\frac{0.5}{3.6}-\\frac{0.25}{10}\\Big]=\\frac{1.989}{4\\bar\\gamma_b}',
      'Use $F(c)\\approx1/(4c)$. QPSK is $1/(4\\bar\\gamma_b)$, so the ratio is $1.989$, which is $2.99$ dB. The gap read at $10^{-3}$ is $2.98$ dB.')]
  ]}),

SL({ id:'m3-ex-link', title:'Worked example: does the link work? (1/2)', hd:'Worked Example: Does the Link Work? (1/2)', ey:'Chapter 3 · Worked example',
  obj:'Check a QPSK link at $15$ dB against the SNR that noise alone needs.',
  kw:'worked example link check qpsk 15 db awgn 6.79 db spare margin 8.2 db bit error rate 1e-3',
  fig:()=>figLink(false), cap:'The noise-only curve, the target $10^{-3}$ and the link\'s $15$ dB. The dot marks the SNR that noise alone needs.',
  cards:[
    def('Given', 'A link uses QPSK with an average SNR of $15$ dB per bit. It needs a bit error rate of $10^{-3}$.<div class="nsep"></div>Does it work in noise alone?',
      {key:'m3-ex-link', choices:['yes, with $8.2$ dB to spare','no, it misses by $8.2$ dB','yes, with $1$ dB to spare'], answer:0,
       why:'Noise alone needs $6.79$ dB, which is $8.2$ dB below the $15$ dB available.'}),
    [1, eq('Step 1 · What noise needs', '\\gamma_b^{\\text{need}}=6.79\\;\\text{dB}',
      'The value found in the last example: $Q(\\sqrt{2\\gamma_b})=10^{-3}$.')],
    [2, eq('Step 2 · The margin', '15-6.79=8.2\\;\\text{dB}',
      'The link has $8.2$ dB to spare in noise. Part (b) repeats the check in Rayleigh fading.')]
  ]}),

SL({ id:'m3-ex-link-b', title:'Worked example: does the link work? (2/2)', hd:'Worked Example: Does the Link Work? (2/2)', ey:'Chapter 3 · Worked example',
  obj:'Find the SNR that Rayleigh fading needs for $10^{-3}$ and the shortfall of the link.',
  kw:'worked example link check rayleigh fading qpsk need 23.97 db short 9 db invert average ber mu squared',
  fig:()=>figLink(true), cap:'Both curves. The red dot is the SNR that Rayleigh fading needs, far to the right of the $15$ dB line.',
  cards:[
    eq('Step 3 · Invert the average BER', '\\begin{aligned}\\tfrac12(1-\\mu)&=10^{-3},\\quad\\mu=\\sqrt{\\tfrac{\\bar\\gamma}{1+\\bar\\gamma}}=0.998\\\\\\bar\\gamma&=\\frac{\\mu^2}{1-\\mu^2}=\\frac{0.996004}{0.003996}=249.3=23.97\\;\\text{dB}\\end{aligned}',
      'Solve $\\mu=1-2\\bar P_b$ first. Then $\\mu^2=\\bar\\gamma/(1+\\bar\\gamma)$ gives $\\bar\\gamma=\\mu^2/(1-\\mu^2)$.'),
    [1, eq('Step 4 · The shortfall', '23.97-15=9.0\\;\\text{dB}',
      'The link misses its target by $9.0$ dB. It needs $9$ dB more power, a coding gain, or diversity.')],
    [2, err('use the noise-only curve for a fading link. It says the link has $8$ dB to spare. In Rayleigh fading the same link is $9$ dB short.')]
  ]}),

SL({ id:'m3-outage', title:'Outage',
  obj:'Define the outage probability and read it from the gap between the average SNR and the threshold.',
  kw:'outage probability threshold snr rayleigh 1 minus exp gap in db 9.5 percent 1 percent 0.1 percent chart',
  fig:()=>figOutage(), cap:'Outage probability against the gap between the average SNR and the threshold. The dashed line falls one decade per $10$ dB.',
  cards:[
    def('Outage', 'The <b>outage probability</b> is the probability that the SNR falls below a threshold $\\gamma_0$, the SNR that gives the target error rate.'),
    [1, eq('Rayleigh outage', 'P_{\\text{out}}=P(\\gamma<\\gamma_0)=1-e^{-\\gamma_0/\\bar\\gamma}',
      'It depends only on the ratio $\\gamma_0/\\bar\\gamma$, that is on the gap in dB. The next scene derives it.')],
    [1, eq('Three gaps', '\\begin{array}{c|ccc}\\bar\\gamma-\\gamma_0&10\\;\\text{dB}&20\\;\\text{dB}&30\\;\\text{dB}\\\\\\hline P_{\\text{out}}&9.5\\%&1.0\\%&0.10\\%\\end{array}',
      'The same numbers as the fade probabilities of Chapter 2.')],
    [2, gv('A link needs $10$ dB and averages $40$ dB.', 'Its outage is about', 'm3-outage', ['$0.1\\%$','$1\\%$','$10\\%$'], 0, 'The gap is $30$ dB, the last column of the table: $0.10\\%$.')]
  ]}),

SL({ id:'m3-outage-b', title:'The Rayleigh outage (derivation)', hd:'The Rayleigh Outage (Derivation)',
  obj:'Integrate the exponential SNR density up to the threshold and invert the result for the required gap.',
  kw:'derivation outage rayleigh integrate exponential density threshold antiderivative inverse fade margin gap db natural logarithm',
  fig:figOutArea, cap:'The exponential density of the SNR. The shaded area below $\\gamma_0$ is the outage probability.',
  cards:[
    eq('Step 1 · The area', 'P_{\\text{out}}=\\int_0^{\\gamma_0}\\frac{1}{\\bar\\gamma}e^{-\\gamma/\\bar\\gamma}\\,d\\gamma',
      'The probability that the SNR lies between $0$ and $\\gamma_0$.'),
    [1, eq('Step 2 · Evaluate', '\\begin{aligned}P_{\\text{out}}&=\\Big[-e^{-\\gamma/\\bar\\gamma}\\Big]_0^{\\gamma_0}\\\\&=1-e^{-\\gamma_0/\\bar\\gamma}\\end{aligned}',
      'The antiderivative of $e^{-\\gamma/\\bar\\gamma}/\\bar\\gamma$ is $-e^{-\\gamma/\\bar\\gamma}$.')],
    [2, eq('Step 3 · The required gap', '\\bar\\gamma=\\frac{\\gamma_0}{-\\ln(1-P_{\\text{out}})},\\qquad\\bar\\gamma-\\gamma_0\\Big|_{\\text{dB}}=-10\\log_{10}\\big[-\\ln(1-P_{\\text{out}})\\big]',
      'Solve for $\\bar\\gamma$ and take $10\\log_{10}$. For $P_{\\text{out}}=1\\%$: $-\\ln0.99=0.01005$, so the gap is $19.98$ dB.')]
  ]}),

SL({ id:'m3-ex-outage', title:'Worked example: reading the outage (1/2)', hd:'Worked Example: Reading the Outage (1/2)', ey:'Chapter 3 · Worked example',
  obj:'Find the outage probability of a link whose average SNR is $15$ dB above its threshold.',
  kw:'worked example outage probability 25 db average 10 db threshold gap 15 db 3.1 percent rayleigh',
  fig:()=>figOutage([15], GEX), cap:'The outage chart with the gap of $15$ dB marked.',
  cards:[
    def('Given', 'A receiver needs an SNR of $10$ dB. The link averages $25$ dB. The channel is Rayleigh.<div class="nsep"></div>Find the outage probability.',
      {key:'m3-ex-outage', choices:['about $3\\%$','about $10\\%$','about $0.3\\%$'], answer:0, why:'A $15$ dB gap lies between the $10$ dB row ($9.5\\%$) and the $20$ dB row ($1\\%$).'}),
    [1, eq('Step 1 · The ratio', '\\frac{\\gamma_0}{\\bar\\gamma}=10^{-(25-10)/10}=10^{-1.5}=0.0316',
      'The gap is $25-10=15$ dB. Convert it to a ratio of powers.')],
    [2, eq('Step 2 · The outage', 'P_{\\text{out}}=1-e^{-0.0316}=0.0311=3.1\\%',
      'Check against the chart: the dot at $15$ dB lies near $3\\%$.')]
  ]}),

SL({ id:'m3-ex-outage-b', title:'Worked example: reading the outage (2/2)', hd:'Worked Example: Reading the Outage (2/2)', ey:'Chapter 3 · Worked example',
  obj:'Find the average SNR that gives an outage of $1\\%$.',
  kw:'worked example outage target 1 percent required average snr 30 db gap 19.98 db invert common error ten db gap',
  fig:()=>figOutage([15,20]), cap:'The chart with the gap of $20$ dB marked. It gives $1\\%$.',
  cards:[
    eq('Step 3 · The gap for $1\\%$', '\\begin{aligned}-\\ln(1-0.01)&=0.01005\\\\\\frac{\\bar\\gamma}{\\gamma_0}&=\\frac{1}{0.01005}=99.5=19.98\\;\\text{dB}\\end{aligned}',
      'Invert the outage formula. The chart gives the same gap: $20$ dB.'),
    [1, eq('Step 4 · The average SNR', '\\bar\\gamma=10+19.98\\approx30\\;\\text{dB}',
      'The threshold is $10$ dB and the gap is $20$ dB.')],
    [2, err('use a $10$ dB gap. That gives $9.5\\%$ outage. An outage of $1\\%$ needs a $20$ dB gap.')]
  ]}),

SL({ id:'m3-which', title:'Error rate and outage compared',
  obj:'Choose between the average bit error rate and the outage probability from the channel speed against the symbol time.',
  kw:'average ber or outage fast fading slow fading coherence time symbol time burst errors coding walking user 8 hz 125 ms',
  fig:figWhichJudge, cap:'The measure that fits each ratio of the coherence time $T_c$ to the symbol time $T_s$.',
  cards:[
    def('Which measure', 'It depends on how fast the channel changes against the symbol time. Chapter 2 gave the coherence time $T_c$.'),
    [1, warn('Slow fading', 'If $T_c\\gg T_s$, one deep fade corrupts a long run of symbols. A short code cannot repair it. Judge the link by its outage probability.')],
    [2, ok('Fast fading', 'If $T_c\\approx T_s$, each symbol meets its own fade. Errors are spread out and coding can repair them. The average bit error rate is the useful measure.')],
    [3, gv('A walker has $f_D=8$ Hz and sends symbols of $10\\;\\mu$s.', 'The right measure is', 'm3-which', ['the outage probability','the average bit error rate','neither: the fade averages out'], 0,
      '$T_c\\approx1/f_D=125$ ms, much longer than $T_s$: slow fading.')]
  ]}),

gallery({ id:'m3-real-fade', nav:'Error rates around us', title:'Error rates around us', eyebrow:EY1,
  objective:'Read the error rate over time, an outage, the SNR needed by two modulations and the cost of fading for a sensor.',
  keywords:'examples car 30 km/h ber trace outage 3.1 percent qpsk 16-qam snr needed sensor bpsk 10 db awgn rayleigh 6000 times',
  figs:[
    [figBerTrace, 'A car at $30$ km/h, $900$ MHz, $20$ dB average. Error rate at each moment and its long-run average, $2.5\\times10^{-3}$.'],
    [()=>figOutage([15], GEX), 'A receiver needs $10$ dB on a $25$ dB link. The outage is $1-e^{-10^{-1.5}}=3.1\\%$.'],
    [figNeedBars, 'SNR per bit needed for $10^{-3}$. Fading adds $17$ dB to QPSK and $16$ dB to 16-QAM.'],
    [figIotBars, 'A BPSK sensor at $10$ dB per bit: $3.9\\times10^{-6}$ in noise, $2.3\\times10^{-2}$ in Rayleigh fading, $6000$ times more.']
  ],
  notes:[
    def('Moment and average', 'The rate at one instant is the noise-only rate for that SNR. The average over fades is far larger than the rate at the average SNR.'),
    warn('Fading costs power', 'Rayleigh fading needs $17$ dB more SNR at $10^{-3}$ and $34$ dB more at $10^{-5}$.'),
    ok('Outage is a budget', 'A $10$ dB gap means $9.5\\%$ outage. Each $10$ dB more divides it by about ten.')
  ]}),

{ id:'m3-lab-ber', module:'M3', nav:'Laboratory {lab} · Error rate in noise and in fading', title:'Laboratory {lab} · Error rate in noise and in fading',
  objective:'Choose the modulation and the channel, move the average SNR and read the error rate and the outage.',
  keywords:'laboratory ber awgn rayleigh qpsk 16-qam average snr outage threshold interactive error rate curve marker',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 3 · Modulation and error rates in fading'},
  {t:'title', text:'Laboratory {lab} · Error Rate in Noise and in Fading'},
  {t:'lede', text:'Pick the modulation and the channel. Move the average SNR and read the error rate and the outage.'},
  {t:'lab', id:'BE'}
]},

{ id:'m3-code-ber', module:'M3', nav:'Code · Error rates', title:'Error rates in code',
  objective:'Compute the SNR that QPSK and 16-QAM need, the margin of a link in noise and in fading, and the Rayleigh outage.',
  keywords:'code matlab python program run bit error rate qpsk 16-qam awgn rayleigh fading snr needed margin outage gap',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 3 · Error rates in code'},
  {t:'title', text:'Error Rates in Code'},
  {t:'raw', html:()=>CODEBANK.page('m3-code-ber')}
]},

/* ---------------------------------------------------------------- 3.2 ---- */
SL({ id:'m3-idea', ey:EY2, title:'Two copies, two fades',
  obj:'See that two independent branches rarely fade together and that using both removes most deep fades.',
  kw:'diversity two copies independent fades branches threshold both below simulated walking 3 hz 9.5 percent 0.9 percent',
  fig:figTwoBranch, cap:'Two simulated branches, each averaging $20$ dB, at $3$ Hz Doppler. The shaded stretches are the moments when both are below the $10$ dB the link needs.',
  cards:[
    def('Diversity', '<b>Diversity</b> means receiving the same signal on two or more paths that fade independently, and using all of them. One path in a deep fade is rarely joined by another.'),
    [1, warn('Independence is the point', 'If the copies fade together, the outage and the error rate barely fall. They must fade at different moments.')],
    [2, gv('Each branch is below its need $9.5\\%$ of the time, independently of the other.', 'Both are below it together for about', 'm3-idea', ['$0.9\\%$ of the time','$9.5\\%$ of the time','$19\\%$ of the time'], 0,
      'Independent events multiply: $0.095\\times0.095=0.0090$.')]
  ]}),

SL({ id:'m3-both', ey:EY2, title:'Both deep at once is rare',
  obj:'Read the outage of a selection combiner with one to four independent branches at a gap of $10$ dB.',
  kw:'outage n branches selection independent product 9.5 percent 0.91 percent 0.086 percent 0.0082 percent gap 10 db',
  fig:figBothBars, cap:'Outage at a $10$ dB gap with $N$ independent Rayleigh branches and selection. Each added branch divides it by about ten.',
  cards:[
    def('Outage with N branches', 'The link is out only when every branch is below the threshold. For independent, identical Rayleigh branches the single-branch outages multiply.'),
    [1, eq('Four values', '\\begin{array}{c|cccc}N&1&2&3&4\\\\\\hline P_{\\text{out}}&9.5\\%&0.91\\%&0.086\\%&0.0082\\%\\end{array}',
      'The product $0.0952^N$. The next scene derives it and gives the slope.')],
    [2, gv('The gap is $10$ dB and there are four independent branches.', 'The outage is about', 'm3-both', ['$0.0082\\%$','$2.4\\%$','$0.1\\%$'], 0, '$0.0952^4=8.2\\times10^{-5}$.')]
  ]}),

SL({ id:'m3-both-b', ey:EY2, title:'Outage with N branches (derivation)', hd:'Outage with N Branches (Derivation)',
  obj:'Derive the outage of N-branch selection from the single-branch outage and find its slope.',
  kw:'derivation outage n branches selection independent product exponential approximation diversity order slope n decades per 10 db',
  fig:figOutN, cap:'Outage against the gap for $N=1$ to $4$. At large gaps each curve falls $N$ decades for every $10$ dB.',
  cards:[
    eq('Step 1 · One branch', 'P(\\gamma_i<\\gamma_0)=1-e^{-\\gamma_0/\\bar\\gamma}',
      'The Rayleigh outage of one branch, derived in the last section.'),
    [1, eq('Step 2 · All branches', 'P_{\\text{out}}=P(\\gamma_1<\\gamma_0,\\dots,\\gamma_N<\\gamma_0)=\\big(1-e^{-\\gamma_0/\\bar\\gamma}\\big)^N',
      'Selection fails only if every branch is below $\\gamma_0$. For independent branches the joint probability is the product.')],
    [2, eq('Step 3 · Small outage', '1-e^{-x}\\approx x\\;\\Rightarrow\\;P_{\\text{out}}\\approx\\Big(\\frac{\\gamma_0}{\\bar\\gamma}\\Big)^N=10^{-N\\,(\\bar\\gamma-\\gamma_0)/10}',
      'For $x=\\gamma_0/\\bar\\gamma\\ll1$. Each $10$ dB of gap divides the outage by $10^N$. $N$ is the <b>diversity order</b>.')]
  ]}),

SL({ id:'m3-sources', ey:EY2, title:'Sources of independent copies',
  obj:'List the four ways to obtain independent copies of a signal and the price of each.',
  kw:'space time frequency polarization diversity independent copies antenna spacing half wavelength coherence time coherence bandwidth cost',
  fig:figSources, cap:'The four sources of independent copies and what each costs.',
  cards:[
    def('Four sources', 'Space: antennas apart. Time: the same data sent again later. Frequency: the same data on a second carrier. Polarization: a vertical and a horizontal antenna.'),
    [1, eq('Spacing rules', 'd\\gtrsim\\frac{\\lambda}{2},\\qquad\\Delta t>T_c,\\qquad\\Delta f>B_c',
      'Rules of thumb. Copies spaced by more than the correlation length of the channel fade nearly independently. $T_c$ and $B_c$ are from Chapter 2.')],
    [1, warn('Reflections scramble polarization', 'A wave that has reflected several times has largely lost its polarization. The two polarizations then fade nearly independently, but there are only two branches.')],
    [2, gv('A user stands still, so $f_D=0$.', 'Time diversity is', 'm3-sources', ['useless: the channel never changes','the best choice','unaffected'], 0, 'With $f_D=0$ the coherence time is infinite, so a repeat meets the same fade.')]
  ]}),

SL({ id:'m3-space', ey:EY2, title:'Antenna spacing',
  obj:'Read the correlation of two antennas against their spacing and find the spacing that makes it small.',
  kw:'space diversity antenna spacing correlation bessel j0 uniform scattering first zero 0.383 wavelength half wavelength minus 0.30',
  fig:figSpace, cap:'Correlation of the fading on two antennas against their spacing, for scattering from all directions. The curve is $J_0(2\\pi d/\\lambda)$.',
  cards:[
    eq('Correlation of two antennas', '\\rho(d)=J_0\\Big(\\frac{2\\pi d}{\\lambda}\\Big)',
      'The same Bessel function as the time correlation of Chapter 2, with distance instead of time. It assumes uniform scattering around the receiver.'),
    [1, def('First zero', '$J_0(x)=0$ first at $x=2.405$, so $d=2.405\\lambda/(2\\pi)=0.383\\lambda$. At $d=\\lambda/2$, $J_0(\\pi)=-0.30$.')],
    [2, warn('A rule, not a guarantee', 'A correlation of magnitude below about $0.5$ is useful. At a base station the scattering comes from a narrow range of angles, and the antennas need many wavelengths.')]
  ]}),

SL({ id:'m3-ex-phone', ey:'Chapter 3 · Worked example', title:'Worked example: antennas on a phone (1/2)', hd:'Worked Example: Antennas on a Phone (1/2)',
  obj:'Find half a wavelength at three carriers and decide whether two antennas fit in a phone.',
  kw:'worked example phone 15 cm antennas half wavelength 900 mhz 2 ghz 3.5 ghz 16.7 cm 7.5 cm 4.3 cm space diversity fit',
  fig:figHalfLam, cap:'Half a wavelength at three carriers, against the $15$ cm of a phone. Only $900$ MHz does not fit.',
  cards:[
    def('Given', 'A phone is about $15$ cm long. It carries two receive antennas for space diversity.<div class="nsep"></div>Find $\\lambda/2$ at $900$ MHz, $2$ GHz and $3.5$ GHz. Does it fit?',
      {key:'m3-ex-phone', choices:['$2$ GHz and $3.5$ GHz only','all three','$3.5$ GHz only'], answer:0, why:'$\\lambda/2$ is $16.7$, $7.5$ and $4.3$ cm. Only $16.7$ cm is longer than $15$ cm.'}),
    [1, eq('Step 1 · Wavelengths', '\\lambda=\\frac{c}{f}:\\quad\\frac{3\\times10^8}{9\\times10^8}=0.333\\;\\text{m},\\quad\\frac{3\\times10^8}{2\\times10^9}=0.150\\;\\text{m},\\quad\\frac{3\\times10^8}{3.5\\times10^9}=0.0857\\;\\text{m}',
      'Use $c=3\\times10^8$ m/s.')],
    [2, eq('Step 2 · Spacing', '\\frac{\\lambda}{2}=16.7\\;\\text{cm},\\quad7.5\\;\\text{cm},\\quad4.3\\;\\text{cm}',
      'Compare with $15$ cm. Only the $900$ MHz value is too long. A higher carrier needs a smaller spacing.')]
  ]}),

SL({ id:'m3-ex-phone-b', ey:'Chapter 3 · Worked example', title:'Worked example: antennas on a phone (2/2)', hd:'Worked Example: Antennas on a Phone (2/2)',
  obj:'Find how long after the first copy a repeat should be sent for time diversity to a walking user.',
  kw:'worked example time diversity walking 5 km/h 900 mhz doppler 4.17 hz coherence time 0.24 s correlation 0.22 repeat delay',
  fig:figTcWalk, cap:'Correlation of the fading against the delay, for a walker at $5$ km/h on $900$ MHz.',
  cards:[
    eq('Step 3 · Doppler shift', 'f_D=\\frac{v}{\\lambda}=\\frac{5/3.6}{0.333}=4.17\\;\\text{Hz}',
      'Walking speed $5$ km/h is $1.39$ m/s. The wavelength at $900$ MHz is $0.333$ m.'),
    [1, eq('Step 4 · Coherence time', 'T_c\\approx\\frac{1}{f_D}=0.24\\;\\text{s}',
      'A repeat later than $T_c$ meets a nearly independent fade: the correlation has fallen to $J_0(2\\pi)=0.22$. A quarter of a second is too slow for speech; time diversity suits data that can wait.')],
    [2, err('send the repeat one symbol later. Much closer than $T_c$ the channel hardly changes, so both copies fade together.')]
  ]}),

SL({ id:'m3-struct', ey:EY2, title:'One receiver, N branches',
  obj:'Describe a linear combiner and the three rules that choose its weights.',
  kw:'receive diversity linear combiner weights alpha co-phasing branches selection equal gain maximal ratio demodulator',
  fig:figStruct, cap:'Each branch is multiplied by a complex weight. The weighted branches are added and the sum goes to one demodulator.',
  cards:[
    def('Linear combiner', 'The combiner multiplies branch $i$ by a complex weight $\\alpha_i$ and adds the results. One demodulator follows.'),
    [1, eq('Combiner output', 'r=\\sum_{i=1}^{N}\\alpha_i\\,(h_is+n_i),\\qquad\\alpha_i=a_ie^{-j\\theta_i}',
      'Branch $i$ has complex gain $h_i=r_ie^{j\\theta_i}$ and noise $n_i$. The factor $e^{-j\\theta_i}$ removes the branch phase: <b>co-phasing</b>. Without it the branches would not add in step.')],
    [2, warn('Three rules for the weights', 'Selection: one $a_i=1$, the rest $0$. Maximal-ratio: $a_i\\propto r_i$. Equal-gain: all $a_i$ equal. Noise power is the same on every branch.')]
  ]}),

SL({ id:'m3-sc', ey:EY2, title:'Selection combining',
  obj:'State what selection combining outputs and what it needs.',
  kw:'selection combining largest branch snr maximum one receiver no co-phasing simulated two branches 20 db average',
  fig:figSc, cap:'Selection on the two branches of the earlier trace. The green line is the larger of the two at each moment.',
  cards:[
    def('Selection', 'The combiner outputs the branch with the highest SNR at each moment. It needs one receiver and no co-phasing.'),
    [1, eq('Output SNR', '\\gamma_\\Sigma=\\max\\{\\gamma_1,\\dots,\\gamma_N\\}',
      'The output is never below any branch. Its fades are shallower, but they still occur when all branches are low.')],
    [2, gv('Two branches have SNRs $12$ dB and $3$ dB.', 'Selection outputs', 'm3-sc', ['$12$ dB','$15$ dB','$7.5$ dB'], 0, 'It takes the larger, $12$ dB. Adding the powers would give $12.5$ dB.')]
  ]}),

SL({ id:'m3-sc-b', ey:EY2, title:'Selection gain (derivation)', hd:'Selection Gain (Derivation)',
  obj:'Derive the average output SNR of selection over independent Rayleigh branches.',
  kw:'derivation selection combining average snr gain harmonic number sum 1 over k cdf maximum substitution 1.76 db 3.19 db',
  fig:figScGain, cap:'Average SNR gain of selection over one branch. The gain is $10\\log_{10}$ of $1+\\tfrac12+\\dots+\\tfrac1N$.',
  cards:[
    eq('Step 1 · The CDF of the maximum', 'P(\\gamma_\\Sigma<\\gamma)=\\prod_{i=1}^NP(\\gamma_i<\\gamma)=\\big(1-e^{-\\gamma/\\bar\\gamma}\\big)^N',
      'The maximum is below $\\gamma$ only if every branch is. The branches are independent.'),
    [1, eq('Step 2 · The mean from the CDF', '\\bar\\gamma_\\Sigma=\\int_0^\\infty\\big[1-P(\\gamma_\\Sigma<\\gamma)\\big]d\\gamma=\\bar\\gamma\\int_0^\\infty\\big[1-(1-e^{-x})^N\\big]dx',
      'For a non-negative variable the mean is the integral of one minus the CDF. Here $x=\\gamma/\\bar\\gamma$.')],
    [2, eq('Step 3 · Substitute $u=1-e^{-x}$', '\\begin{aligned}\\frac{\\bar\\gamma_\\Sigma}{\\bar\\gamma}&=\\int_0^1\\frac{1-u^N}{1-u}\\,du=\\int_0^1\\big(1+u+\\dots+u^{N-1}\\big)du\\\\&=\\sum_{k=1}^N\\frac1k\\end{aligned}',
      'Then $dx=du/(1-u)$ and the limits $0,\\infty$ become $0,1$. The fraction is a geometric sum. $N=2$: $1.5$, $1.76$ dB. $N=4$: $2.083$, $3.19$ dB.')]
  ]}),

SL({ id:'m3-mrc', ey:EY2, title:'Maximal-ratio combining',
  obj:'State the output SNR of maximal-ratio combining and what it needs.',
  kw:'maximal ratio combining output snr sum of branch snrs best linear combiner channel estimate pilots weights proportional amplitude',
  fig:figThreeRule, cap:'Two branches with SNRs $1$ and $4$ (linear). Selection gives $4$, equal-gain $4.5$ and maximal-ratio $5$.',
  cards:[
    def('MRC', '<b>Maximal-ratio combining</b> (MRC) weights each branch by its own gain and adds them. A strong branch counts more than a weak one.'),
    [1, eq('Output SNR', '\\gamma_\\Sigma=\\sum_{i=1}^N\\gamma_i',
      'The sum of the branch SNRs, for equal noise power on every branch. It is the best a linear combiner can do. The next scene proves it.')],
    [1, warn('Cost', 'MRC needs the phase and the strength of every branch: a channel estimate on each branch, from the pilots of Chapter 2.')],
    [2, gv('Two branches have linear SNRs $3$ and $9$.', 'The MRC output SNR is', 'm3-mrc', ['$12$','$9$','$6$'], 0, '$3+9=12$, which is $10.8$ dB. Selection gives $9$.')]
  ]}),

SL({ id:'m3-mrc-b', ey:EY2, title:'Optimal MRC weights (derivation)', hd:'Optimal MRC Weights (Derivation)',
  obj:'Show with the Cauchy–Schwarz inequality that weights proportional to the branch amplitudes maximize the output SNR.',
  kw:'derivation maximal ratio combining cauchy schwarz inequality optimal weights proportional amplitude output snr sum of snrs two branches angle',
  fig:figMrcAngle, cap:'Two branches with amplitudes $1$ and $2$. Output SNR for weights $(\\cos\\vartheta,\\sin\\vartheta)$. The maximum, $5$, is at $\\tan\\vartheta=2$.',
  cards:[
    eq('Step 1 · Output SNR for weights $a_i$', '\\gamma_\\Sigma=\\frac{\\big(\\sum_ia_ir_i\\big)^2}{N_0B\\sum_ia_i^2}',
      'After co-phasing the branch amplitudes add to $\\sum a_ir_i$. With a unit signal power and uncorrelated branch noise, the noise powers add to $N_0B\\sum a_i^2$.'),
    [1, eq('Step 2 · Cauchy–Schwarz', '\\Big(\\sum_ia_ir_i\\Big)^2\\le\\Big(\\sum_ia_i^2\\Big)\\Big(\\sum_ir_i^2\\Big)',
      'True for any real lists. Equality holds when the lists are proportional: $a_i=c\\,r_i$.')],
    [2, eq('Step 3 · The bound', '\\gamma_\\Sigma\\le\\frac{\\sum_ir_i^2}{N_0B}=\\sum_i\\gamma_i',
      'The best output SNR is the sum of the branch SNRs, reached by $a_i\\propto r_i$. In the figure, $r=(1,2)$ gives $\\vartheta=\\arctan2=63.4^\\circ$ and $\\gamma_\\Sigma=1+4=5$.')]
  ]}),

SL({ id:'m3-mrc-gain', ey:EY2, title:'Maximal-ratio gain',
  obj:'Find the average output SNR and the outage of N-branch maximal-ratio combining.',
  kw:'maximal ratio combining average snr n times gain 3.01 db 6.02 db chi square gamma density outage two branches 0.47 percent integration by parts',
  fig:figMrcGain, cap:'Density of the MRC output SNR in units of the branch average. The dashed lines mark the means $1$, $2$ and $4$.',
  cards:[
    eq('Average output SNR', '\\bar\\gamma_\\Sigma=\\sum_{i=1}^N\\bar\\gamma_i=N\\bar\\gamma',
      'The mean of a sum is the sum of the means. The gain is $10\\log_{10}N$: $3.01$ dB for $N=2$, $6.02$ dB for $N=4$. Four branches of $10$ dB average $16$ dB.'),
    [1, eq('Density for $N=2$', 'p(\\gamma_\\Sigma)=\\int_0^{\\gamma_\\Sigma}\\frac{e^{-x/\\bar\\gamma}}{\\bar\\gamma}\\frac{e^{-(\\gamma_\\Sigma-x)/\\bar\\gamma}}{\\bar\\gamma}dx=\\frac{\\gamma_\\Sigma e^{-\\gamma_\\Sigma/\\bar\\gamma}}{\\bar\\gamma^2}',
      'The density of a sum of independent branches is the convolution of their densities. In general $p=\\gamma^{N-1}e^{-\\gamma/\\bar\\gamma}/[\\bar\\gamma^N(N-1)!]$.')],
    [2, eq('Outage for $N=2$', '\\begin{aligned}P_{\\text{out}}&=\\int_0^{x_0}te^{-t}dt=\\Big[-(1+t)e^{-t}\\Big]_0^{x_0}\\\\&=1-(1+x_0)e^{-x_0},\\quad x_0=\\frac{\\gamma_0}{\\bar\\gamma}\\end{aligned}',
      'With $t=\\gamma/\\bar\\gamma$. At a $10$ dB gap, $x_0=0.1$ and $P_{\\text{out}}=0.47\\%$, about half of selection ($0.91\\%$).')]
  ]}),

SL({ id:'m3-egc', ey:EY2, title:'Equal-gain combining',
  obj:'State the output SNR of equal-gain combining and what it needs.',
  kw:'equal gain combining output snr co-phase add equal weights phase only not amplitude between selection and maximal ratio 4.5',
  fig:figThreeRule, cap:'The same two branches as before. Equal-gain gives $(1+2)^2/2=4.5$, between selection and maximal-ratio.',
  cards:[
    def('EGC', '<b>Equal-gain combining</b> (EGC) co-phases every branch and adds them with the same weight. It needs the phase of each branch but not its strength.'),
    [1, eq('Output SNR', '\\gamma_\\Sigma=\\frac{1}{N\\,N_0B}\\Big(\\sum_{i=1}^Nr_i\\Big)^2',
      'The combiner formula of the last section with all $a_i$ equal. $r_i$ is the amplitude of branch $i$.')],
    [2, gv('Two branches have amplitudes $r_1=1$ and $r_2=2$, with $N_0B=1$.', 'The EGC output SNR is', 'm3-egc', ['$4.5$','$5$','$4$'], 0, '$(1+2)^2/2=4.5$. MRC gives $1+4=5$ and selection gives $4$.')]
  ]}),

SL({ id:'m3-egc-b', ey:EY2, title:'Equal-gain average gain (derivation)', hd:'Equal-Gain Average Gain (Derivation)',
  obj:'Derive the average output SNR of equal-gain combining over independent Rayleigh branches.',
  kw:'derivation equal gain combining average snr gain 1 plus n minus 1 pi over 4 mean amplitude rayleigh sqrt pi over 2 independence 2.52 db 5.26 db',
  fig:figEgcAmp, cap:'The Rayleigh amplitude density. The mean amplitude $\\sqrt\\pi/2=0.886$ is below the rms value $1$.',
  cards:[
    eq('Step 1 · Mean amplitude', 'E[r]=\\int_0^\\infty r\\,\\frac{2r}{\\bar P}e^{-r^2/\\bar P}dr=\\frac{2}{\\bar P}\\cdot\\frac{\\sqrt\\pi}{4}\\bar P^{3/2}=\\frac{\\sqrt{\\pi\\bar P}}{2}',
      'The Gaussian integral $\\int_0^\\infty r^2e^{-r^2/\\bar P}dr=\\frac{\\sqrt\\pi}{4}\\bar P^{3/2}$. In SNR terms, $E[\\sqrt{\\gamma_i}]=\\sqrt{\\pi\\bar\\gamma}/2$.'),
    [1, eq('Step 2 · Expand the square', '\\begin{aligned}E[\\gamma_\\Sigma]&=\\frac1NE\\Big[\\Big(\\sum_i\\sqrt{\\gamma_i}\\Big)^2\\Big]\\\\&=\\frac1N\\Big[\\sum_iE[\\gamma_i]+\\sum_{i\\ne j}E[\\sqrt{\\gamma_i}]E[\\sqrt{\\gamma_j}]\\Big]\\end{aligned}',
      'The cross terms factor because the branches are independent. There are $N$ squares and $N(N-1)$ cross terms.')],
    [2, eq('Step 3 · Result', '\\bar\\gamma_\\Sigma=\\frac1N\\Big[N\\bar\\gamma+N(N-1)\\frac{\\pi\\bar\\gamma}{4}\\Big]=\\bar\\gamma\\Big[1+(N-1)\\frac\\pi4\\Big]',
      '$N=2$: $1.785$, $2.52$ dB. $N=4$: $3.356$, $5.26$ dB. MRC gives $N$ and selection gives $\\sum1/k$.')]
  ]}),

SL({ id:'m3-three', ey:EY2, title:'Three combiners, same branches',
  obj:'Compare the output of the three combiners on the same two branches over time.',
  kw:'three combiners same branches simulated selection equal gain maximal ratio traces output snr over time two branches 20 db average',
  fig:figThree, cap:'Outputs of the three combiners on the two branches of the earlier trace. The grey line is branch $1$ alone. The dashed line is the $10$ dB need.',
  cards:[
    def('Same branches', 'All three outputs use the same two branch traces. Maximal-ratio is highest at every moment.'),
    [1, eq('Three outputs', '\\gamma_{\\text{SC}}=\\max(p_1,p_2),\\quad\\gamma_{\\text{EGC}}=\\frac{(\\sqrt{p_1}+\\sqrt{p_2})^2}{2},\\quad\\gamma_{\\text{MRC}}=p_1+p_2',
      '$p_i$ is the branch SNR. At every moment both $\\gamma_{\\text{SC}}$ and $\\gamma_{\\text{EGC}}$ are at most $\\gamma_{\\text{MRC}}$.')],
    [2, gv('At one moment $p_1=p_2$.', 'The three outputs are', 'm3-three', ['SC $=p$; EGC and MRC $=2p$','all three $=p$','all three $=2p$'], 0, 'SC: $\\max=p$. EGC: $(2\\sqrt p)^2/2=2p$. MRC: $p+p=2p$. With equal branches EGC equals MRC.')]
  ]}),

SL({ id:'m3-which-comb', ey:EY2, title:'Choice of combiner',
  obj:'Choose a combiner from what it needs and what it gives.',
  kw:'which combiner selection equal gain maximal ratio hardware cost average gain 1.76 2.52 3.01 3.19 5.26 6.02 co-phasing',
  fig:figWhichComb, cap:'What each combiner needs and the average gain of its output SNR over one branch, in dB.',
  cards:[
    eq('Average gain (dB)', '\\begin{array}{c|ccc}&\\text{SC}&\\text{EGC}&\\text{MRC}\\\\\\hline N=2&1.76&2.52&3.01\\\\N=4&3.19&5.26&6.02\\end{array}',
      'The mean output SNR over the mean SNR of one branch, in dB. Independent, identical Rayleigh branches.'),
    [1, warn('Hardware', 'SC needs one receiver and a branch SNR. EGC needs the phase of every branch. MRC needs the phase and the gain of every branch.')],
    [2, gv('A receiver cannot estimate branch phase.', 'The combiner it can use is', 'm3-which-comb', ['selection','equal-gain','maximal-ratio'], 0, 'Selection compares branch SNRs without co-phasing them. Coherent detection still needs the chosen branch\'s phase.')]
  ]}),

SL({ id:'m3-mrc-ber', ey:EY2, title:'BER with 1, 2 and 4 branches',
  obj:'Read the bit error rate of N-branch maximal-ratio combining and compare it with the noise-only curve.',
  kw:'ber one two four branches maximal ratio combining bpsk rayleigh closed form noise only curve array gain steeper slope',
  fig:figMrcBer, cap:'Average bit error rate of BPSK with $N$-branch MRC in independent Rayleigh fading. The SNR is per bit and per branch.',
  cards:[
    eq('Average BER with N branches', '\\bar P_b=\\Big(\\frac{1-\\mu}{2}\\Big)^N\\sum_{k=0}^{N-1}\\binom{N-1+k}{k}\\Big(\\frac{1+\\mu}{2}\\Big)^k,\\quad\\mu=\\sqrt{\\frac{\\bar\\gamma_b}{1+\\bar\\gamma_b}}',
      '$N=1$ is the Rayleigh formula of the last section. The next scene derives the slope of this curve.'),
    [1, def('Reading it', 'The curves bend down faster as $N$ grows. At $10^{-3}$ the $N=4$ curve lies left of the noise-only one, because the combined SNR is four times larger on average.')],
    [2, gv('Two-branch MRC runs at $10$ dB per branch.', 'The bit error rate is about', 'm3-mrc-ber', ['$1.6\\times10^{-3}$','$2.3\\times10^{-2}$','$1.6\\times10^{-5}$'], 0,
      'The formula gives $1.6\\times10^{-3}$, about fifteen times below the single-branch $2.3\\times10^{-2}$.')]
  ]}),

SL({ id:'m3-mrc-ber-b', ey:EY2, title:'The diversity order (derivation)', hd:'The Diversity Order (Derivation)',
  obj:'Derive the high-SNR slope of the N-branch MRC error rate from the Craig form and the gamma density.',
  kw:'derivation diversity order mrc ber craig form moment generating function product wallis integral binomial 2n choose n over 2 4 to the n high snr',
  fig:figCraigN, cap:'The integrand of the Craig form at $10$ dB per branch for $N=1$ and $N=2$. The area divided by $\\pi$ is the average bit error rate.',
  cards:[
    eq('Step 1 · Average over the SNR', '\\bar P_b=\\frac1\\pi\\int_0^{\\pi/2}\\Big(1+\\frac{\\bar\\gamma}{\\sin^2\\phi}\\Big)^{-N}d\\phi=\\frac1\\pi\\int_0^{\\pi/2}\\Big(\\frac{\\sin^2\\phi}{\\sin^2\\phi+\\bar\\gamma}\\Big)^Nd\\phi',
      'Craig\'s form gives $e^{-\\gamma_\\Sigma/\\sin^2\\phi}$. For independent branches, $E[e^{-s\\gamma_\\Sigma}]$ is the product of the branch factors $1/(1+s\\bar\\gamma)$, with $s=1/\\sin^2\\phi$.'),
    [1, eq('Step 2 · High SNR', '\\bar P_b\\approx\\frac{1}{\\pi\\bar\\gamma^N}\\int_0^{\\pi/2}\\sin^{2N}\\phi\\,d\\phi',
      'For $\\bar\\gamma\\gg1$, $\\sin^2\\phi+\\bar\\gamma\\approx\\bar\\gamma$. The error rate falls as $\\bar\\gamma^{-N}$: $N$ decades for every $10$ dB.')],
    [2, eq('Step 3 · The Wallis integral', '\\int_0^{\\pi/2}\\sin^{2N}\\phi\\,d\\phi=\\frac\\pi2\\cdot\\frac{1}{4^N}\\binom{2N}{N}\\;\\Rightarrow\\;\\bar P_b\\approx\\frac{1}{2\\cdot4^N}\\binom{2N}{N}\\bar\\gamma^{-N}',
      '$N=1$: $1/(4\\bar\\gamma)$. $N=2$: $3/(16\\bar\\gamma^2)$. $N=4$: $35/(256\\bar\\gamma^4)$. $N$ is the <b>diversity order</b>.')]
  ]}),

SL({ id:'m3-gain', ey:EY2, title:'Reading the diversity gain',
  obj:'Read the SNR saved by two and four branches at a target error rate and separate array gain, diversity order and diversity gain.',
  kw:'diversity gain read curves 1e-3 24 11.1 4.0 db saved 12.9 19.9 array gain diversity order slope target ber 1e-5 44.0 21.3 10.0',
  fig:()=>figGainRead(false), cap:'The SNR saved by two and by four branches at $10^{-3}$, read as horizontal gaps. The dashed curve is noise only.',
  cards:[
    def('Three terms', '<b>Array gain</b> is the rise of the mean output SNR, $N$ for MRC. <b>Diversity order</b> is the slope, $N$ decades per $10$ dB. <b>Diversity gain</b>, here, is the dB saved at a target error rate.'),
    [1, eq('Saved at $10^{-3}$', '\\begin{array}{c|ccc}N&1&2&4\\\\\\hline\\gamma_b\\;(\\text{dB})&24.0&11.1&4.0\\\\\\text{saved}&0&12.9&19.9\\end{array}',
      'MRC, BPSK or QPSK, independent Rayleigh branches. At $10^{-5}$ the values are $44.0$, $21.3$ and $10.0$ dB.')],
    [2, warn('Two meanings', 'Some texts call the change of slope the diversity gain. Here it is the SNR saved at a target, which includes the array gain.')]
  ]}),

SL({ id:'m3-dim', ey:EY2, title:'Diminishing returns',
  obj:'Show that each doubling of the number of branches saves fewer dB than the one before.',
  kw:'diminishing returns doubling branches saves 12.9 7.1 4.7 db n equals 8 minus 0.7 db 1e-3 mrc',
  fig:figDim, cap:'The SNR saved at $10^{-3}$ by each doubling of the number of MRC branches.',
  cards:[
    def('Each doubling saves less', 'The first extra branch removes most of the fades. Later branches only trim what is left.'),
    [1, eq('Needed SNR at $10^{-3}$ (dB)', '\\begin{array}{c|cccc}N&1&2&4&8\\\\\\hline\\gamma_b&24.0&11.1&4.0&-0.7\\end{array}',
      'MRC, independent equal-power Rayleigh branches. With $N=8$ the need is below the $6.8$ dB that noise alone requires, because of the $9$ dB array gain.')],
    [2, gv('A receiver goes from four to eight branches.', 'At $10^{-3}$ it saves about', 'm3-dim', ['$4.7$ dB','$12.9$ dB','$7.1$ dB'], 0, '$4.03-(-0.71)=4.74$ dB.')]
  ]}),

SL({ id:'m3-compare', ey:EY2, title:'SC, EGC and MRC compared',
  obj:'Compare the SNR that the three combiners need at $10^{-3}$ with two branches.',
  kw:'compare selection equal gain maximal ratio two branches bpsk 1e-3 12.58 11.71 11.09 23.97 one branch within 0.6 db 1.5 db',
  fig:figCompare, cap:'BPSK with two branches. The dots mark the SNR each combiner needs for $10^{-3}$.',
  cards:[
    eq('SNR per bit at $10^{-3}$ (dB)', '\\begin{array}{c|cccc}&\\text{one}&\\text{SC}&\\text{EGC}&\\text{MRC}\\\\\\hline\\gamma_b&24.0&12.6&11.7&11.1\\end{array}',
      'Two independent Rayleigh branches. Selection by numerical averaging, equal-gain by its closed form, MRC by the formula of the last scenes.'),
    [1, def('Close together', 'Equal-gain is $0.6$ dB from MRC. Selection is $1.5$ dB from MRC. All three are far better than one branch.')],
    [2, gv('Two branches, target $10^{-3}$.', 'The combiner closest to MRC is', 'm3-compare', ['equal-gain, $0.6$ dB away','selection, $1.5$ dB away','all three are equal'], 0, '$11.71-11.09=0.6$ dB, against $12.58-11.09=1.5$ dB for selection.')]
  ]}),

SL({ id:'m3-ex-far', ey:'Chapter 3 · Worked example', title:'Worked example: how much farther can we go? (1/2)', hd:'Worked Example: How Much Farther Can We Go? (1/2)',
  obj:'Read the SNR that a second antenna saves at $10^{-3}$ in Rayleigh fading.',
  kw:'worked example second antenna maximal ratio combining saves 12.87 db 1e-3 rayleigh 23.97 11.09 cell edge path loss exponent 3',
  fig:()=>figGainRead(true), cap:'One-branch and two-branch curves. The horizontal gap at $10^{-3}$ is the saving.',
  cards:[
    def('Given', 'A cell-edge link in Rayleigh fading is limited by a bit error rate of $10^{-3}$. The receiver adds a second antenna with maximal-ratio combining. The path-loss exponent is $3$.<div class="nsep"></div>How many dB does the second antenna save?',
      {key:'m3-ex-far', choices:['$12.9$ dB','$3.0$ dB','$6.0$ dB'], answer:0, why:'The curves need $24.0$ dB with one branch and $11.1$ dB with two.'}),
    [1, eq('Step 1 · The two needs', '\\gamma_b^{(1)}=23.97\\;\\text{dB},\\qquad\\gamma_b^{(2)}=11.09\\;\\text{dB}',
      'Read at $10^{-3}$ on the one-branch and two-branch curves.')],
    [2, eq('Step 2 · The saving', '23.966-11.094=12.87\\;\\text{dB}',
      'The second antenna lets the link run with $12.9$ dB less power per bit, or with $12.9$ dB more path loss.')]
  ]}),

SL({ id:'m3-ex-far-b', ey:'Chapter 3 · Worked example', title:'Worked example: how much farther can we go? (2/2)', hd:'Worked Example: How Much Farther Can We Go? (2/2)',
  obj:'Turn the saving into a larger range with the log-distance path-loss law.',
  kw:'worked example range factor 2.69 path loss exponent 3 log-distance 10 gamma log distance 12.87 db common error 4.4',
  fig:figPlDist, cap:'Extra path loss against distance for exponent $3$. A saving of $12.87$ dB moves the edge from $1$ to $2.69$ times the distance.',
  cards:[
    eq('Step 3 · Path loss against distance', 'PL(d_2)-PL(d_1)=10\\gamma\\log_{10}\\frac{d_2}{d_1}=12.87\\;\\text{dB},\\quad\\gamma=3',
      'Chapter 1: path loss grows by $10\\gamma$ dB per decade of distance. The saving can pay for this much more path loss.'),
    [1, eq('Step 4 · The factor', '\\frac{d_2}{d_1}=10^{12.87/30}=2.69',
      'Divide by $30$ and raise ten to the power. The range grows by a factor of $2.7$.')],
    [2, err('divide the saving by $20$, the free-space rule. That gives $10^{12.87/20}=4.4$, too large for an exponent of $3$.')]
  ]}),

gallery({ id:'m3-real-div', nav:'Diversity around us', title:'Diversity around us', eyebrow:EY2,
  objective:'Read the antenna spacing of a car at 900 MHz, the outage with four branches, the BER with four branches and the gains of the three combiners.',
  keywords:'examples car roof antennas 900 mhz 12.8 cm correlation four branches outage 0.0082 percent maximal ratio 4 branches combiner gains base station',
  figs:[
    [figSpaceCm, 'Car antennas at $900$ MHz. The correlation first reaches zero at $0.383\\lambda=12.8$ cm.'],
    [()=>figOutN(GEX), 'Four selection branches at a $10$ dB gap: outage $0.0082\\%$, against $9.5\\%$ for one.'],
    [()=>figMrcBer(GEX), 'A base station with four antennas and MRC needs $4.0$ dB for $10^{-3}$, not $24.0$ dB.'],
    [figGainBars, 'Average SNR gain of the three combiners, in dB, for two and four branches.']
  ],
  notes:[
    def('Spacing scales with wavelength', 'At $900$ MHz the spacing is $13$ cm, at $3.5$ GHz $3.3$ cm.'),
    warn('Branches multiply the outage', 'Each independent branch multiplies the outage by the single-branch value.'),
    ok('First antenna first', 'One extra antenna saves $12.9$ dB. Two more save $7.1$ dB.')
  ]}),

{ id:'m3-lab-div', module:'M3', nav:'Laboratory {lab} · Combining the branches', title:'Laboratory {lab} · Combining the branches',
  objective:'Choose the combiner, the number of branches and their correlation, and watch the output SNR, the outage and the bit error rate.',
  keywords:'laboratory diversity combining selection equal gain maximal ratio branches correlation output snr outage bit error rate interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 3 · Diversity'},
  {t:'title', text:'Laboratory {lab} · Combining the Branches'},
  {t:'lede', text:'Pick a combiner and the number of branches. Raise the correlation between the branches and compare the outage and the error rate.'},
  {t:'lab', id:'DV'}
]},

{ id:'m3-code-div', module:'M3', nav:'Code · Diversity', title:'Diversity in code',
  objective:'Compute the antenna spacing and coherence time, the gains of three combiners and the SNR that maximal-ratio combining needs.',
  keywords:'code matlab python program run diversity antenna spacing coherence time selection equal gain maximal ratio combining branches range',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 3 · Diversity in code'},
  {t:'title', text:'Diversity in Code'},
  {t:'raw', html:()=>CODEBANK.page('m3-code-div')}
]},

/* ---------------------------------------------------------------- 3.3 ---- */
SL({ id:'m3-chain', ey:EY3, title:'From modulation to diversity',
  obj:'Follow the chapter from the constellation to the cure for fading.',
  kw:'summary chapter modulation ber awgn rayleigh penalty outage diversity combining gain 12.9 db',
  fig:figChain, cap:'The chapter in one picture: the error rate in noise, the penalty of fading, the outage and the saving from diversity.',
  cards:[
    def('The steps of the chapter', '<ol class="steps"><li>Noise only: $P_b=Q(\\sqrt{2\\gamma_b})$ for BPSK and QPSK.</li><li>Rayleigh fading: $\\bar P_b\\approx1/(4\\bar\\gamma_b)$, $17$ dB more at $10^{-3}$.</li><li>Outage: $1-e^{-\\gamma_0/\\bar\\gamma}$, $20$ dB of gap for $1\\%$.</li><li>Diversity: $N$ independent branches, outage $\\propto(\\gamma_0/\\bar\\gamma)^N$.</li></ol>'),
    [1, ok('The thread', 'Chapter 1 fixed the mean power and Chapter 2 the fast variation. This chapter prices the variation and removes most of it. Chapter 4 treats the echoes.')],
    [2, gv('A link needs $10^{-3}$ in Rayleigh fading with MRC on two branches.', 'Compared with one branch, it saves about', 'm3-chain', ['$12.9$ dB','$3$ dB','$20$ dB'], 0, '$23.966-11.094=12.87$ dB.')]
  ]}),

{ id:'m3-quick', module:'M3', nav:'Quick check', title:'Quick check',
  objective:'Check the chapter ideas with six short predictions.',
  keywords:'quick check predict ber awgn rayleigh outage branches selection maximal ratio equal gain',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 3 · Quick check'},
  {t:'title', text:'Quick Check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [def('BPSK in noise', 'At $\\gamma_b=8$ dB the bit error rate is about',
      {key:'m3-qc0', choices:['$2\\times10^{-4}$','$2\\times10^{-2}$','$2\\times10^{-6}$'], answer:0, why:'$Q(\\sqrt{2\\times6.31})=1.9\\times10^{-4}$.'})],
    [def('BPSK in fading', 'In Rayleigh fading, $10^{-3}$ needs about',
      {key:'m3-qc1', choices:['$24$ dB','$7$ dB','$14$ dB'], answer:0, why:'$1/(4\\bar\\gamma)=10^{-3}$ gives $250$, which is $24$ dB.'})],
    [def('Outage', 'A $10$ dB gap between the average SNR and the threshold gives an outage of about',
      {key:'m3-qc2', choices:['$10\\%$','$1\\%$','$0.1\\%$'], answer:0, why:'$1-e^{-0.1}=9.5\\%$.'})],
    [def('Two branches', 'Two independent branches with selection, at a $10$ dB gap, give an outage of about',
      {key:'m3-qc3', choices:['$0.9\\%$','$9.5\\%$','$4.8\\%$'], answer:0, why:'$0.095^2=0.0090$.'})],
    [def('MRC average gain', 'Four branches with MRC raise the average SNR by',
      {key:'m3-qc4', choices:['$6$ dB','$3$ dB','$4$ dB'], answer:0, why:'$10\\log_{10}4=6.02$ dB.'})],
    [def('Equal-gain gain', 'Two branches with equal-gain combining raise the average SNR by about',
      {key:'m3-qc5', choices:['$2.5$ dB','$3.0$ dB','$1.8$ dB'], answer:0, why:'$1+\\pi/4=1.785$, which is $2.52$ dB.'})]
  ]}
]},

{ id:'m3-synth', module:'M3', nav:'Summary', title:'Chapter 3 summary',
  objective:'Collect the results this chapter contributes to the rest of the course.',
  keywords:'summary modulation snr per bit ber awgn rayleigh outage branches selection equal gain maximal ratio diversity gain recall',
  dark:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 3 · Summary'},
  {t:'title', text:'Chapter 3 summary'},
  {t:'raw', html:()=>RECALL.deck('m3', [
    {q:'How are SNR per bit and per symbol related?', glyph:G3.con,
     a:'$\\gamma_s=k\\gamma_b$, where $k$ is the number of bits in a symbol. Curves are compared at equal $\\gamma_b$.'},
    {q:'What is the bit error rate in noise?', glyph:G3.noise,
     a:'BPSK and QPSK: $Q(\\sqrt{2\\gamma_b})$. 16-QAM with Gray labels: $\\tfrac34Q(a)+\\tfrac12Q(3a)-\\tfrac14Q(5a)$ with $a=\\sqrt{0.8\\gamma_b}$.'},
    {q:'What is the average BER in Rayleigh fading?', glyph:G3.fade,
     a:'BPSK or QPSK: $\\tfrac12\\big(1-\\sqrt{\\bar\\gamma_b/(1+\\bar\\gamma_b)}\\big)\\approx1/(4\\bar\\gamma_b)$. It falls tenfold per $10$ dB, so $10^{-3}$ needs $24$ dB.'},
    {q:'What is the outage probability?', glyph:G3.out,
     a:'$P(\\gamma<\\gamma_0)=1-e^{-\\gamma_0/\\bar\\gamma}$ in Rayleigh fading. An outage of $1\\%$ needs a $20$ dB gap.'},
    {q:'Average BER or outage?', glyph:G3.which,
     a:'Outage when $T_c\\gg T_s$ (a deep fade holds many symbols). Average BER when $T_c\\approx T_s$.'},
    {q:'What does diversity do to the outage?', glyph:G3.indep,
     a:'With $N$ independent branches and selection, $P_{\\text{out}}=(1-e^{-\\gamma_0/\\bar\\gamma})^N\\approx(\\gamma_0/\\bar\\gamma)^N$. The slope is $N$ decades per $10$ dB.'},
    {q:'What do SC and EGC gain?', glyph:G3.sc,
     a:'Mean output SNR over one branch: SC $\\sum_{k=1}^N1/k$ ($1.76$, $3.19$ dB for $N=2,4$); EGC $1+(N-1)\\pi/4$ ($2.52$, $5.26$ dB).'},
    {q:'What does MRC do?', glyph:G3.mrc,
     a:'Weights $a_i\\propto r_i$ give $\\gamma_\\Sigma=\\sum\\gamma_i$, the best linear combiner. The mean gain is $N$ ($3.01$, $6.02$ dB).'},
    {q:'How much does diversity save at $10^{-3}$?', glyph:G3.save,
     a:'MRC in Rayleigh fading needs $24.0$, $11.1$ and $4.0$ dB for $N=1,2,4$. Each doubling saves less: $12.9$, then $7.1$ dB.'}
  ], {cols:3})},
  {t:'reveal', at:1, items:[
    {t:'note', kind:'ok', head:'Method', html:'<span style="color:var(--graphite)">Find the SNR the target error rate needs in noise. Add the fading penalty or the outage gap. Subtract the diversity gain found for the same kind of target. Chapter 4 adds the penalty of echoes.</span>'}]}
]}

];

/* the glyphs of the summary deck */
const G3 = (()=>{
  const sv = body => `<svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  return {
    con:  sv('<circle cx="14" cy="14" r="3" fill="currentColor"/><circle cx="34" cy="14" r="3" fill="currentColor"/><circle cx="14" cy="34" r="3" fill="currentColor"/><circle cx="34" cy="34" r="3" fill="currentColor"/><path d="M24 4 V44 M4 24 H44"/>'),
    noise:sv('<path d="M6 8 C14 8 18 36 26 40 C34 44 40 44 44 44"/><path d="M6 40 H44 M6 8 V40"/>'),
    fade: sv('<path d="M6 8 L44 36"/><path d="M6 40 H44 M6 8 V40"/>'),
    out:  sv('<path d="M6 40 H44 M6 8 V40 M10 12 C16 34 22 38 44 38"/><path d="M14 40 V30"/>'),
    which:sv('<path d="M6 24 C12 10 18 10 24 24 C30 38 36 38 42 24"/><path d="M6 42 H42"/>'),
    indep:sv('<path d="M4 18 C10 8 14 8 18 24 C22 38 26 32 30 22 C34 12 38 16 44 22"/><path d="M4 34 C10 40 16 44 22 30 C28 16 34 40 44 34"/>'),
    sc:   sv('<path d="M6 40 V20 M16 40 V30 M26 40 V12 M36 40 V26 M4 40 H44"/>'),
    mrc:  sv('<path d="M8 38 L24 10 L40 38 Z"/><path d="M24 10 V38"/>'),
    save: sv('<path d="M8 12 V36 M40 12 V36 M8 24 H40"/><path d="M8 24 l5 -4 M8 24 l5 4 M40 24 l-5 -4 M40 24 l-5 4"/>')
  };
})();

/* the glossary entries this chapter introduces */
Object.assign(CONTENT.GLOSS, {
  gb:{ s:'\\gamma_b', d:'SNR per bit, $E_b/N_0$. The average over the fading is $\\bar\\gamma_b$. All error curves of Chapter 3 use it.', go:'m3-snr' },
  gs:{ s:'\\gamma_s', d:'SNR per symbol, $E_s/N_0=k\\gamma_b$ for $k$ bits per symbol.', go:'m3-snr' },
  Pb:{ s:'P_b', d:'Bit error rate. In noise, $P_b=Q(\\sqrt{2\\gamma_b})$ for BPSK and QPSK.', go:'m3-bpsk' },
  Pout:{ s:'P_{\\text{out}}', d:'Outage probability: the probability that the SNR is below the threshold $\\gamma_0$. In Rayleigh fading, $1-e^{-\\gamma_0/\\bar\\gamma}$.', go:'m3-outage' },
  Nbr:{ s:'N', d:'Number of receive branches in a diversity system.', go:'m3-struct' },
  alpha:{ s:'\\alpha_i', d:'Complex weight of branch $i$ in the linear combiner. It includes the co-phasing factor $e^{-j\\theta_i}$.', go:'m3-struct' }
});

window.SCENES_M3 = SC;
})();
