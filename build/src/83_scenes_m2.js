/* ==========================================================================
   Module 2 — Fading and multipath.

   The second chapter of the course. Chapter 1 fixed the mean power and its
   slow variation. This chapter zooms in. Over a wavelength the power of a
   narrowband signal rises and falls because the copies that arrive by
   different paths add with different phases. The chapter derives the
   Rayleigh and Rician models from that sum, adds the Doppler shift of a
   moving receiver and the coherence time it implies, and then turns to
   the time spread of the echoes: the power delay profile, the RMS delay
   spread, the coherence bandwidth and the four kinds of channel they give.

   Every teaching scene is a slide: one figure on the left, two to four cards
   on the right and a prediction card. A derivation is shown in full, one step
   to a line, on a scene of its own. Each teaching section closes with a
   gallery and a laboratory.

   Colour, as everywhere in this course: cyan is the transmitted signal or
   the direct path, amber the channel (echoes, the frequency response),
   green the received signal, violet an intermediate quantity (a reflected
   copy, a model curve), red outage or an error. Noise takes no colour.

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
const LOG = Math.log10, PI = Math.PI, CL = 3e8, EXP = Math.exp, SQ = Math.sqrt;

/* ---- seeded generators, so every figure is the same on every build ---- */
function urand(seed){
  let a = seed>>>0;
  return () => { a = (a + 0x6D2B79F5)>>>0; let t = a;
    t = Math.imul(t ^ (t>>>15), t | 1); t ^= t + Math.imul(t ^ (t>>>7), t | 61);
    return ((t ^ (t>>>14))>>>0) / 4294967296; };
}
/* standard Gaussian samples */
function rng(seed){ const u = urand(seed); return () => SQ(-2*Math.log(u()+1e-12)) * Math.cos(2*PI*u()); }

/* ---- the physics every figure draws from ---- */
/* free-space path loss in dB between isotropic antennas, d in m, f in Hz */
const fspl = (d, f) => 20*LOG(4*PI*d*f/CL);
/* the Gaussian tail; erfc by the Abramowitz and Stegun rational form 7.1.26 */
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.3275911*z);
  const y = t*(0.254829592+t*(-0.284496736+t*(1.421413741+t*(-1.453152027+t*1.061405429))))*Math.exp(-z*z);
  return x >= 0 ? y : 2-y; };
/* modified Bessel function I0 by its power series */
const I0 = x => { let t = 1, s = 1; for(let k=1; k<80; k++){ t *= (x/2)*(x/2)/(k*k); s += t; if(t < 1e-17*s) break; } return s; };
/* Bessel function J0 by its integral definition (midpoint rule) */
const J0 = x => { let s = 0; const n = 400; for(let i=0;i<n;i++) s += Math.cos(x*Math.sin(PI*(i+0.5)/n)); return s/n; };
/* Rician envelope density for linear K and average power 1; K = 0 is Rayleigh */
const ricPdf = (r, K) => 2*(K+1)*r*EXP(-(K+1)*r*r-K)*I0(2*r*SQ(K*(K+1)));
/* power CDF of a Rician channel: a Poisson mixture of gamma CDFs. P(power < x average) */
function ricCdf(x, K){
  if(K <= 0) return 1 - EXP(-x);
  const y = (K+1)*x; let tot = 0, pj = EXP(-K), term = 1, cum = 1;
  for(let j=0; j<200; j++){ tot += pj*(1 - EXP(-y)*cum); pj *= K/(j+1); term *= y/(j+1); cum += term; }
  return tot;
}
/* fade margin in dB below the average power that is exceeded with probability p */
function ricMargin(p, K){
  let lo = 1e-12, hi = 1;
  for(let i=0;i<200;i++){ const m = (lo+hi)/2; if(ricCdf(m, K) < p) lo = m; else hi = m; }
  return -10*LOG((lo+hi)/2);
}
const kLin = kdb => Math.pow(10, kdb/10);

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
/* the same sum plus a strong path of K times the power of the others */
function ricField(seed, N, K){
  const f = field(seed, N), a = SQ(K/(K+1)), b = SQ(1/(K+1));
  return x => { const h = f(x), ph = 2*PI*x*0.8 + 1; return [a*Math.cos(ph) + b*h[0], a*Math.sin(ph) + b*h[1]]; };
}
const pdb = h => 10*LOG(h[0]*h[0] + h[1]*h[1] + 1e-9);

/* A bar in data coordinates, drawn under the axes. */
const bar = (a, x0, x1, y0, y1, col, op) => a.under(`<rect x="${a.sx(x0).toFixed(1)}" y="${a.sy(Math.max(y0,y1)).toFixed(1)}"
  width="${(a.sx(x1)-a.sx(x0)).toFixed(1)}" height="${Math.abs(a.sy(y0)-a.sy(y1)).toFixed(1)}" fill="${col}" opacity="${op==null?1:op}" rx="2"/>`);
/* A power trace crosses 0 dB, which would put the time ticks on the trace. The dB axis is
   drawn shifted by OFF so its lower edge carries the ticks: Y(v) maps dB to plot units. */
const OFF = 45, Y = v => v + OFF;
const dbAx = o => P.Axes(Object.assign({}, o, {yr:[Y(o.yr[0]), Y(o.yr[1])], yticksOverride:o.yticksOverride.map(Y), ytickfmt:v => String(Math.round(v-OFF))}));
/* the trace of a field against a time or distance axis, in shifted dB */
const trace = (f, x0, x1, n, scale) => { const pts = []; for(let i=0;i<=n;i++){ const x = x0 + (x1-x0)*i/n; pts.push([x, Y(pdb(f(x*scale)))]); } return pts; };
/* An axis that shows probabilities by their decade: 10^-k at y = -k. */
const lg = (a, v) => a;
const decTex = v => '10^{'+Math.round(v)+'}';
/* decade labels drawn as TeX notes just right of the y axis */
const decTicks = (a, x, vals) => vals.forEach(v => a.note(x, v+0.12, decTex(v), {tex:true, color:C.muted, anchor:'start'}));

/* ======================================================================
   Figures · 2.1 multipath and narrowband fading
   ====================================================================== */

/* The opening: a fading trace and the two-path response. */
function figOpenTrace(){
  const f = field(11, 24), a = dbAx(SZ({w:560, h:210, xr:[0,1], yr:[-35,10], xlabel:'t\\;(\\text{s})', ylabel:'P\\;(\\text{dB})', xstep:0.25, ystep:15,
    yticksOverride:[-30,-15,0]}));
  a.hline(Y(0), {color:C.muted, dash:'2 3', opacity:1});
  a.poly(trace(f, 0, 1, 700, 25), {color:C.out, width:2});
  return a.svg();
}
function figOpenResp(){
  const a = P.Axes(SZ({w:560, h:210, xr:[0,10], yr:[-30,8], xlabel:'f\\;(\\text{MHz})', ylabel:'|H|\\;(\\text{dB})', xstep:2, ystep:15,
    yticksOverride:[-15,0]}));
  a.curve(f => 20*LOG(Math.hypot(1 + 0.8*Math.cos(2*PI*f*0.7), 0.8*Math.sin(2*PI*f*0.7))), {color:C.h, width:2.2, n:700});
  return a.svg();
}

/* 2.1 · the power over 1 m at 900 MHz */
function figFast(){
  const f = field(5, 24), lam = 0.3333;
  const a = dbAx(SZ({xr:[0,1], yr:[-30,10], xlabel:'d\\;(\\text{m})', ylabel:'P\\;(\\text{dB})', xstep:0.25, ystep:10, yticksOverride:[-20,-10,0]}));
  a.hline(Y(0), {color:C.muted, dash:'2 3', opacity:1});
  a.poly(trace(f, 0, 1, 600, 1/lam), {color:C.out, width:2.2});
  a.span(0.5, 0.5+lam, Y(8.2), '\\lambda', {tex:true, color:C.mid});
  return a.svg();
}

/* 2.1 · reflection, scattering and diffraction around one receiver */
function figPaths(){
  const it = [];
  it.push({t:'box',x:20,y:150,w:44,h:40,label:'BS',fs:13,color:C.in});
  it.push({t:'box',x:200,y:40,w:120,h:110,label:'building',fs:13,color:C.muted});
  it.push({t:'line',d:'M20,335 H540',color:C.muted});
  it.push({t:'box',x:480,y:285,w:54,h:30,label:'MS',fs:13,color:C.out});
  it.push({t:'line',d:'M64,172 L480,300',color:C.in});
  it.push({t:'line',d:'M64,166 L260,150 L490,285',color:C.h});
  it.push({t:'line',d:'M64,186 L320,150 L500,285',color:C.mid});
  it.push({t:'line',d:'M64,178 L280,335 L480,312',color:C.h});
  it.push({t:'text',x:400,y:300,label:'direct path',fs:13,color:C.in});
  it.push({t:'text',x:120,y:138,label:'reflection',fs:13,color:C.h});
  it.push({t:'text',x:400,y:130,label:'diffraction',fs:13,color:C.mid});
  it.push({t:'text',x:330,y:358,label:'ground reflection',fs:13,color:C.h});
  return P.blocks({w:560,h:370,items:it});
}

/* 2.1 · two equal waves, in step or half a cycle apart, and their sum */
function figTwo(phi){
  const a = shAx(EXO({w:520, h:190, xr:[0,2], yr:[-2.4,2.4], xlabel:'t/T', ylabel:'\\text{amplitude}', xstep:0.5, xticksOverride:[0,0.5,1,1.5,2], yticksOverride:[-2,2]}), 3);
  a.curve(t => 3 + Math.cos(2*PI*t), {color:C.in, width:1.8});
  a.curve(t => 3 + Math.cos(2*PI*t + phi), {color:C.mid, width:1.8, dash:'6 4'});
  a.curve(t => 3 + Math.cos(2*PI*t) + Math.cos(2*PI*t + phi), {color:C.out, width:2.8});
  return a.svg();
}

/* 2.1 · five arrows at three positions within one wavelength */
const ARR = { al:[4.7,2.8,1.2,3.8,1.1], ph:[4.9,4.9,6.2,4.5,5.3], pos:[0, 0.2, 0.3] };
const arrowSum = x => { let re = 0, im = 0;
  ARR.al.forEach((al, i) => { const a = ARR.ph[i] + 2*PI*x*Math.cos(al); re += Math.cos(a); im += Math.sin(a); }); return [re, im]; };
const arrowDb = x => { const s = arrowSum(x); return 10*LOG((s[0]*s[0]+s[1]*s[1])/5); };
function figPhasor(){
  const it = [], s = 36, cy = 100;
  ARR.pos.forEach((x, k) => {
    const cx = 96 + 184*k; let px = cx, py = cy;
    ARR.al.forEach((al, i) => {
      const a = ARR.ph[i] + 2*PI*x*Math.cos(al), nx = px + s*Math.cos(a), ny = py - s*Math.sin(a);
      it.push({t:'arrow', x1:px, y1:py, x2:nx, y2:ny, color:C.mid}); px = nx; py = ny; });
    it.push({t:'arrow', x1:cx, y1:cy, x2:px, y2:py, color:C.out});
    const d = arrowDb(x);
    it.push({t:'text', x:cx, y:268, label:'x='+x.toFixed(2).replace(/0$/,'').replace(/\.$/,'')+'\\lambda', tex:true, fs:15, color:C.ink});
    it.push({t:'text', x:cx, y:296, label:(d>=0?'+':'-')+Math.abs(d).toFixed(1)+'\\;\\text{dB}', tex:true, fs:15, color:C.out});
  });
  return P.blocks({w:560, h:320, items:it});
}

/* 2.1 · two equal waves from opposite directions: the power over 4 wavelengths */
function figStanding(){
  const a = P.Axes(SZ({xr:[0,4], yr:[0,2.3], xlabel:'x/\\lambda', ylabel:'P/\\bar P', xstep:1, ystep:1, yticksOverride:[1,2]}));
  a.hline(1, {color:C.muted, dash:'2 3', opacity:1});
  a.curve(x => 2*Math.pow(Math.cos(2*PI*x), 2), {color:C.out, width:2.6, n:700});
  a.span(0.25, 0.75, 2.2, '\\lambda/2', {tex:true, color:C.mid});
  return a.svg();
}

/* 2.1 · a received-power trace at 25 Hz Doppler */
function figTrace(){
  const f = field(7, 24), a = dbAx(SZ({xr:[0,1], yr:[-35,10], xlabel:'t\\;(\\text{s})', ylabel:'P\\;(\\text{dB})', xstep:0.25, ystep:10, yticksOverride:[-30,-20,-10,0]}));
  a.rect(0, Y(-35), 1, Y(-10), {fill:C.dec.err});
  a.hline(Y(0), {color:C.muted, dash:'2 3', opacity:1});
  a.hline(Y(-10), {color:C.err, dash:'6 4', opacity:1});
  a.poly(trace(f, 0, 1, 800, 25), {color:C.out, width:2});
  return a.svg();
}

/* 2.1 · the in-phase and quadrature parts: a cloud around zero */
function cloudPts(seed, n, K){
  const g = rng(seed), s = SQ(K/(K+1)), sg = SQ(1/(2*(K+1))), pts = [];
  for(let i=0;i<n;i++) pts.push([s + sg*g(), sg*g()]);
  return pts;
}
function figCloud(K){
  const a = P.Axes(SZ({xr:[-3.2,3.2], yr:[-2.2,2.2], xlabel:'h_I', ylabel:'h_Q', xstep:1, ystep:1, xticksOverride:[-2,2], yticksOverride:[-2,2]}));
  cloudPts(3, 700, K).forEach(p => a.point(p[0], p[1], {r:2.2, color:C.out, ringw:0}));
  return a.svg();
}
/* the cloud with one sample drawn as an arrow of length z at the angle theta */
function figCloudPolar(){
  const a = P.Axes(SZ({xr:[-3.2,3.2], yr:[-2.2,2.2], xlabel:'h_I', ylabel:'h_Q', xstep:1, ystep:1, xticksOverride:[-2,2], yticksOverride:[-2,2]}));
  cloudPts(3, 500, 0).forEach(p => a.point(p[0], p[1], {r:2.2, color:C.out, ringw:0}));
  const m = [0.9, 0.55], th = Math.atan2(m[1], m[0]);
  a.poly([[0,0],[m[0],0],m], {color:C.mid, width:1.4, dash:'4 3'});
  a.poly([[0,0],m], {color:C.mid, width:2.6});
  a.point(m[0], m[1], {r:4.6, color:C.mid});
  const arc = []; for(let i=0;i<=20;i++){ const t = th*i/20; arc.push([0.4*Math.cos(t), 0.4*Math.sin(t)]); }
  a.poly(arc, {color:C.ink, width:1.4});
  a.note(0.45, 0.2, '\\theta', {tex:true, color:C.ink});
  a.note(0.33, 0.47, 'z', {tex:true, color:C.mid, anchor:'end'});
  return a.svg();
}
/* the cloud for a strong path: shifted to the right by s */
function figCloudRic(){
  const K = kLin(6), s = SQ(K/(K+1)), a = P.Axes(SZ({xr:[-1.6,2.9], yr:[-1.5,1.5], xlabel:'h_I', ylabel:'h_Q', xstep:1, ystep:1, xticksOverride:[-1,1,2], yticksOverride:[-1,1]}));
  cloudPts(3, 700, K).forEach(p => a.point(p[0], p[1], {r:2.2, color:C.out, ringw:0}));
  a.poly([[0,0],[s,0]], {color:C.in, width:3});
  a.point(s, 0, {r:3.4, color:C.in});
  a.note(s/2, 0.2, 's', {tex:true, color:C.in, anchor:'middle'});
  return a.svg();
}

/* 2.1 · envelope histogram of Rayleigh fading with the density curve */
function figRayHist(){
  const g = rng(17), bins = new Array(20).fill(0), N = 20000, w = 0.15;
  for(let i=0;i<N;i++){ const r = Math.hypot(g()/SQ(2), g()/SQ(2)), k = Math.floor(r/w); if(k < 20) bins[k]++; }
  const a = P.Axes(SZ({xr:[0,3], yr:[0,0.95], xlabel:'z/\\sqrt{\\bar P}', ylabel:'p(z)', xstep:1, ystep:0.5, yticksOverride:[0.5]}));
  bins.forEach((c, k) => bar(a, k*w+0.01, (k+1)*w-0.01, 0, c/(N*w), C.mid, 0.45));
  a.curve(z => ricPdf(z, 0), {color:C.out, width:2.6});
  return a.svg();
}

/* 2.1 · the chance of a fade of a given depth */
function figFadeProb(){
  const a = P.Axes(SZ({xr:[0,35], yr:[-4,0], xlabel:'M\\;(\\text{dB})', ylabel:'P_{\\text{out}}', xstep:10,
    yticksOverride:[-3,-2,-1], ytickfmt:v => ''}));
  decTicks(a, 0.6, [-3,-2,-1]);
  a.curve(M => LOG(1-EXP(-Math.pow(10,-M/10))), {color:C.err, width:2.6});
  a.curve(M => -M/10, {color:C.muted, width:1.4, dash:'6 4'});
  [10,20,30].forEach(M => a.point(M, LOG(1-EXP(-Math.pow(10,-M/10))), {color:C.mid}));
  a.note(30.5, -0.6, '10\\;\\text{dB per decade}', {tex:true, color:C.muted, anchor:'end'});
  return a.svg();
}

/* 2.1 · the budget of Example 1: the staircase with a fading margin */
const EXF = (() => { const L = fspl(20, 5e9), Pr = 20 + 3 + 0 - L, M = ricMargin(0.01, 0); return {L, Pr, M, p1:Pr - M, slack:Pr - M + 80}; })();
function figExFade(){
  const steps = [['P_t=20',20],['+G_t\\,3',3],['-PL\\,72.4',-EXF.L],['+G_r\\,0',0],['-M\\,20.0',-EXF.M]];
  const ys = []; let p = 0; steps.forEach(([, v], i) => { p = i ? p + v : v; ys.push(p); });
  const a = P.Axes(SZ({xr:[0, steps.length], yr:[-100, 40], xlabel:'\\text{along the link}', ylabel:'\\text{power}\\;(\\text{dBm})', xticksOverride:[], ystep:40,
    yticksOverride:[-80,-40,0,40]}));
  steps.forEach(([t], i) => {
    const prev = i ? ys[i-1] : ys[0], col = i === steps.length-1 ? C.err : (steps[i][1] < 0 ? C.h : C.in);
    if(i) a.raw(`<line x1="${a.sx(i)}" y1="${a.sy(prev)}" x2="${a.sx(i)}" y2="${a.sy(ys[i])}" stroke="${col}" stroke-width="2" stroke-dasharray="3 3"/>`);
    a.poly([[i, ys[i]], [i+1, ys[i]]], {color:i === steps.length-1 ? C.out : C.in, width:3});
    a.note(i+0.5, ys[i]+8, t, {tex:true, color:C.ink, anchor:'middle', fs:13});
  });
  a.hline(-80, {color:C.err, dash:'6 4', opacity:1});
  a.note(steps.length-0.05, -92, '\\text{sensitivity}', {tex:true, color:C.err, anchor:'end'});
  return a.svg();
}

/* 2.1 · envelope densities for three values of K */
function figKPdf(){
  const a = P.Axes(SZ({xr:[0,2.5], yr:[0,2.6], xlabel:'z/\\sqrt{\\bar P}', ylabel:'p(z)', xstep:0.5, ystep:1, yticksOverride:[1,2]}));
  [[0,C.err,'\\text{Rayleigh}',1.45,0.75],[kLin(6),C.mid,'K=6\\;\\text{dB}',1.5,1.4],[kLin(12),C.in,'K=12\\;\\text{dB}',1.15,2.3]].forEach(([K,col,t,nx,ny]) => {
    a.curve(z => ricPdf(z, K), {color:col, width:2.4, n:500});
    a.note(nx, ny, t, {tex:true, color:col}); });
  return a.svg();
}

/* 2.1 · three traces at equal average power, on one set of axes */
function figSame(){
  const a = dbAx(SZ({xr:[0,1], yr:[-35,20], xlabel:'t\\;(\\text{s})', ylabel:'P\\;(\\text{dB})', xstep:0.25, ystep:15, yticksOverride:[-30,-15,0,15]}));
  a.hline(Y(0), {color:C.muted, dash:'2 3', opacity:1});
  [[0,C.err],[kLin(6),C.mid],[kLin(12),C.in]].forEach(([K,col]) => {
    const f = K === 0 ? field(9, 24) : ricField(9, 24, K);
    a.poly(trace(f, 0, 1, 700, 25), {color:col, width:2}); });
  return a.svg();
}

/* 2.1 · which model for which place */
function figWhich(){
  const it = [], rows = [['Dense city street','no strong path','Rayleigh'],['Indoor, no clear path','no strong path','Rayleigh'],
    ['Open road, rural','line of sight','Rician'],['Short indoor link','line of sight','Rician'],['Satellite to a dish','line of sight','Rician']];
  it.push({t:'text',x:30,y:34,label:'place',fs:15,color:C.muted,anchor:'start'});
  it.push({t:'text',x:260,y:34,label:'dominant path',fs:15,color:C.muted,anchor:'start'});
  it.push({t:'text',x:440,y:34,label:'model',fs:15,color:C.muted,anchor:'start'});
  it.push({t:'line',d:'M20,46 H540',color:C.muted});
  rows.forEach((r,i)=>{ const y = 84+i*58, col = r[2]==='Rayleigh' ? C.err : C.in;
    it.push({t:'text',x:30,y,label:r[0],fs:16,color:C.ink,anchor:'start'});
    it.push({t:'text',x:260,y,label:r[1],fs:16,color:C.ink,anchor:'start'});
    it.push({t:'text',x:440,y,label:r[2],fs:16,color:col,anchor:'start'}); });
  return P.blocks({w:560,h:370,items:it});
}

/* 2.1 · the 99 % margins of Example 2 */
function figMargins(){
  const m = [0, 6, 12].map(k => ricMargin(0.01, k === 0 ? 0 : kLin(k)));
  const a = P.Axes(SZ({xr:[0,3], yr:[0,28], xlabel:'', ylabel:'M\\;(\\text{dB})', xticksOverride:[], ystep:8, yticksOverride:[8,16,24]}));
  m.forEach((v, i) => {
    bar(a, 0.3+i, 0.95+i, 0, v, [C.err, C.mid, C.in][i], 0.85);
    a.note(0.625+i, v+1.3, v.toFixed(1), {tex:true, anchor:'middle', color:C.ink});
    a.note(0.625+i, v+4.2, ['\\text{Rayleigh}','K=6\\;\\text{dB}','K=12\\;\\text{dB}'][i], {tex:true, anchor:'middle', color:C.ink, fs:13}); });
  return a.svg();
}

/* ======================================================================
   Figures · 2.2 Doppler and time variation
   ====================================================================== */
/* a curve that crosses zero is drawn shifted so the ticks of the lower axis stay clear of it */
const shAx = (o, off) => P.Axes(Object.assign({}, o, {yr:[o.yr[0]+off, o.yr[1]+off], yticksOverride:o.yticksOverride.map(v=>v+off), ytickfmt:v => o.ytickfmt ? o.ytickfmt(v-off) : String(Math.round((v-off)*100)/100)}));

/* the Doppler shift of one path against its arrival angle */
function figDopAngle(){
  const a = shAx(SZ({xr:[0,180], yr:[-1.3,1.3], xlabel:'\\theta\\;(\\text{deg})', ylabel:'f_i/f_D', xstep:45, xticksOverride:[0,45,90,135,180], yticksOverride:[-1,0,1]}), 3);
  a.hline(3, {color:C.muted, dash:'2 3', opacity:1});
  a.curve(t => 3 + Math.cos(t*PI/180), {color:C.mid, width:2.6});
  [[0,'\\text{ahead}'],[90,'\\text{side}'],[180,'\\text{behind}']].forEach(([t,s]) => a.point(t, 3+Math.cos(t*PI/180), {color:C.out}));
  a.note(8, 3.35, '+f_D', {tex:true, color:C.out});
  a.note(172, 2.55, '-f_D', {tex:true, color:C.out, anchor:'end'});
  return a.svg();
}
/* the maximum Doppler shift against speed, for three carriers */
function figDopSize(mark){
  const a = P.Axes(SZ({xr:[0,300], yr:[0,1000], xlabel:'v\\;(\\text{km/h})', ylabel:'f_D\\;(\\text{Hz})', xstep:100, ystep:250, yticksOverride:[250,500,750]}));
  [[0.9e9,C.in,'0.9\\;\\text{GHz}'],[2e9,C.mid,'2\\;\\text{GHz}'],[3.5e9,C.h,'3.5\\;\\text{GHz}']].forEach(([f,col,t]) => {
    a.curve(v => v/3.6*f/CL, {color:col, width:2.4}); a.note(296, 300/3.6*f/CL+34, t, {tex:true, color:col, anchor:'end'}); });
  if(mark) a.point(mark[0], mark[1], {color:C.err});
  return a.svg();
}
/* the classical Doppler spectrum, 1/(pi sqrt(1-x^2)), clipped near its edges */
function figDopSpec(){
  const a = P.Axes(SZ({xr:[-1.4,1.4], yr:[0,2.4], xlabel:'(f-f_c)/f_D', ylabel:'f_D\\,S', xticksOverride:[-1,0,1], yticksOverride:[1,2], ytickfmt:v=>String(v)}));
  a.vline(-1, {color:C.muted}); a.vline(1, {color:C.muted});
  a.curve(x => Math.abs(x) < 1 ? 1/(PI*SQ(1-x*x)) : NaN, {color:C.out, width:2.6, n:900});
  return a.svg();
}
/* the same fading pattern at two Doppler shifts */
function figFadeFast(fd){
  const f = field(13, 24), last = fd === 50;
  const a = dbAx(EXO({h:last ? 210 : 180, xr:[0,1], yr:[-30,18], xlabel:last ? 't\\;(\\text{s})' : '', ylabel:'P\\;(\\text{dB})', xstep:0.25, ystep:15,
    yticksOverride:[-30,-15,0], xticksOverride:last ? null : []}));
  a.hline(Y(0), {color:C.muted, dash:'2 3', opacity:1});
  a.poly(trace(f, 0, 1, 900, fd), {color:C.out, width:2});
  a.note(0.99, Y(13), 'f_D='+fd+'\\;\\text{Hz}', {tex:true, color:C.ink, anchor:'end'});
  return a.svg();
}
/* the time correlation J0(2 pi f_D tau) */
function figJ0(){
  const a = shAx(SZ({xr:[0,2], yr:[-0.5,1.15], xlabel:'f_D\\tau', ylabel:'A(\\tau)/\\bar P', xstep:0.5, xticksOverride:[0,0.5,1,1.5,2], yticksOverride:[-0.4,0,0.5,1]}), 2);
  a.hline(2, {color:C.muted, dash:'2 3', opacity:1});
  a.curve(x => 2 + J0(2*PI*x), {color:C.mid, width:2.6, n:500});
  a.point(0.3827, 2, {color:C.err}); a.point(1, 2+J0(2*PI), {color:C.out});
  a.note(0.42, 2.12, '0.38', {tex:true, color:C.err});
  a.note(1.05, 2+J0(2*PI)+0.16, '0.22', {tex:true, color:C.out});
  return a.svg();
}
/* a packet and a burst on the fading trace of Example 4 */
function figPacket(){
  const fd = 41.67, f = field(15, 24);
  const a = dbAx(SZ({xr:[0,0.1], yr:[-35,10], xlabel:'t\\;(\\text{s})', ylabel:'P\\;(\\text{dB})', xstep:0.025, xticksOverride:[0,0.025,0.05,0.075,0.1], ystep:15, yticksOverride:[-30,-15,0]}));
  a.rect(0.02, Y(-35), 0.021, Y(10), {fill:C.dec.in});
  a.hline(Y(0), {color:C.muted, dash:'2 3', opacity:1});
  a.poly(trace(f, 0, 0.1, 900, fd), {color:C.out, width:2});
  a.span(0.02, 0.02+0.024, Y(-23), 'T_c', {tex:true, color:C.mid});
  a.note(0.0225, Y(7), '1\\;\\text{ms}', {tex:true, color:C.in});
  return a.svg();
}
/* symbols against the fading trace: slow and fast */
function figSlowFast(Ts, last){
  const fd = 10, f = field(19, 24);
  const a = dbAx(EXO({h:last ? 210 : 175, xr:[0,0.4], yr:[-30,10], xlabel:last ? 't\\;(\\text{s})' : '', ylabel:'P\\;(\\text{dB})', xstep:0.1, ystep:15,
    yticksOverride:[-30,-15,0], xticksOverride:last ? null : []}));
  a.hline(Y(0), {color:C.muted, dash:'2 3', opacity:1});
  a.poly(trace(f, 0, 0.4, 600, fd), {color:C.out, width:2});
  const n = Math.round(0.4/Ts), L = Ts < 0.05 ? 10 : 160;
  for(let k=0;k<=n;k++) a.raw(`<line x1="${a.sx(k*Ts).toFixed(1)}" y1="${a.y0}" x2="${a.sx(k*Ts).toFixed(1)}" y2="${(a.y0-L).toFixed(1)}" stroke="${C.in}" stroke-width="2"/>`);
  return a.svg();
}
/* the correlation time of four everyday movers at 2 GHz, 1/f_D in ms */
function figTcBars(){
  const v = [5, 50, 120, 300], names = ['5','50','120','300'];
  const a = P.Axes(EXO({xr:[0,4], yr:[0,125], xlabel:'v\\;(\\text{km/h})', ylabel:'1/f_D\\;(\\text{ms})', xticksOverride:[0.5,1.5,2.5,3.5], xtickfmt:x=>names[Math.floor(x)], ystep:40, yticksOverride:[40,80,120]}));
  v.forEach((s,i) => { const t = 1000*CL/(s/3.6*2e9); bar(a, i+0.15, i+0.85, 0, t, C.mid, 0.85); a.note(i+0.5, t+8, t.toFixed(1), {tex:true, anchor:'middle', color:C.ink}); });
  return a.svg();
}

/* ======================================================================
   Figures · 2.3 delay spread and frequency selectivity
   ====================================================================== */
/* the profile of the worked example: delays in us and powers in dB */
const PROF = [[0, 0], [0.8, -3], [2.65, -6]];
const profStats = () => { const p = PROF.map(r => Math.pow(10, r[1]/10)), s = p.reduce((a,b) => a+b, 0);
  const mu = PROF.reduce((a, r, i) => a + r[0]*p[i], 0)/s, v = PROF.reduce((a, r, i) => a + (r[0]-mu)*(r[0]-mu)*p[i], 0)/s;
  return {p, s, mu, sd:SQ(v)}; };
/* a horizontal bar in data coordinates */
const hbar = (a, x0, x1, y0, y1, col, op) => a.under(`<rect x="${a.sx(x0).toFixed(1)}" y="${a.sy(y1).toFixed(1)}" width="${(a.sx(x1)-a.sx(x0)).toFixed(1)}" height="${(a.sy(y0)-a.sy(y1)).toFixed(1)}" fill="${col}" opacity="${op==null?1:op}" rx="2"/>`);

/* echoes: the impulse response of a street with a direct path and two reflections */
function figEchoes(){
  const a = P.Axes(SZ({xr:[0,3], yr:[0,1.25], xlabel:'\\tau\\;(\\mu\\text{s})', ylabel:'|c(\\tau)|', xstep:1, ystep:0.5, yticksOverride:[0.5,1]}));
  a.stem([[0,1]], {color:C.in}); a.stem([[1,0.6],[2.2,0.35]], {color:C.h});
  a.note(0.1, 1.1, '\\text{direct}', {tex:true, color:C.in});
  a.note(1.07, 0.74, '\\Delta d=300\\;\\text{m}', {tex:true, color:C.h});
  a.note(2.27, 0.49, '\\text{echo}', {tex:true, color:C.h});
  return a.svg();
}
/* the power delay profile of the worked example with its mean and spread */
function figPdp(){
  const st = profStats(), a = P.Axes(SZ({xr:[0,3.2], yr:[0,1.25], xlabel:'\\tau\\;(\\mu\\text{s})', ylabel:'P(\\tau)/P_0', xstep:1, ystep:0.5, yticksOverride:[0.5,1]}));
  a.stem(PROF.map((r, i) => [r[0], st.p[i]]), {color:C.h});
  a.vline(st.mu, {color:C.mid, dash:'6 4', opacity:1});
  a.span(st.mu-st.sd, st.mu+st.sd, 1.12, '\\pm\\sigma_\\tau', {tex:true, color:C.mid});
  a.note(st.mu+0.05, 0.62, '\\mu_\\tau', {tex:true, color:C.mid});
  return a.svg();
}
/* the exponential profile, mean and spread equal */
function figExpPdp(){
  const a = P.Axes(SZ({xr:[0,5], yr:[0,1.15], xlabel:'\\tau/\\bar T', ylabel:'\\bar T\\,A(\\tau)', xstep:1, ystep:0.5, yticksOverride:[0.5,1]}));
  a.area(x => EXP(-x), 0, 5, {color:C.dec.h});
  a.curve(x => EXP(-x), {color:C.h, width:2.6});
  a.vline(1, {color:C.mid, dash:'6 4', opacity:1});
  a.note(1.08, 0.78, '\\mu_\\tau=\\sigma_\\tau=\\bar T', {tex:true, color:C.mid});
  return a.svg();
}
/* typical RMS delay spreads on a log axis */
function figTypical(){
  const a = P.Axes(SZ({xr:[-8.3,-3.7], yr:[0,3.6], xlabel:'\\sigma_\\tau', ylabel:'', xticksOverride:[-8,-7,-6,-5,-4], xtickfmt:v => ({'-8':'10 ns','-7':'100 ns','-6':'1 µs','-5':'10 µs','-4':'100 µs'})[Math.round(v)], yticksOverride:[], grid:true}));
  [[-8,-6,'\\text{indoor}',C.in],[-6,-5,'\\text{urban microcell}',C.h],[-5,-4,'\\text{rural macrocell}',C.mid]].forEach(([x0,x1,t,col],i) => {
    hbar(a, x0, x1, 2.5-i*1.0-0.3, 2.5-i*1.0+0.3, col, 0.8); a.note(x0+0.04, 2.5-i*1.0+0.5, t, {tex:true, color:col}); });
  return a.svg();
}
/* gain of a two-path channel for two echo delays */
function figFilter(){
  const g = (tau, A) => f => 20*LOG(Math.hypot(1 + A*Math.cos(2*PI*f*tau), A*Math.sin(2*PI*f*tau)));
  const a = dbAx(SZ({xr:[0,10], yr:[-25,10], xlabel:'f\\;(\\text{MHz})', ylabel:'|H|\\;(\\text{dB})', xstep:2, ystep:10, yticksOverride:[-20,-10,0]}));
  a.hline(Y(0), {color:C.muted, dash:'2 3', opacity:1});
  a.curve(f => Y(g(0.2, 0.8)(f)), {color:C.h, width:2.4, n:900});
  a.curve(f => Y(g(1, 0.8)(f)), {color:C.mid, width:2.0, n:900});
  a.note(9.9, Y(6.6), '\\tau=0.2\\;\\mu\\text{s}', {tex:true, color:C.h, anchor:'end'});
  a.note(0.1, Y(-23), '\\tau=1\\;\\mu\\text{s}', {tex:true, color:C.mid});
  return a.svg();
}
/* correlation of the channel at two frequencies for an exponential profile */
function figCorrF(){
  const a = P.Axes(SZ({xr:[0,2], yr:[0,1.1], xlabel:'\\Delta f\\,\\sigma_\\tau', ylabel:'|A_C(\\Delta f)|', xstep:0.5, ystep:0.5, yticksOverride:[0.5,1], xticksOverride:[0,0.5,1,1.5,2]}));
  a.curve(x => 1/SQ(1 + 4*PI*PI*x*x), {color:C.mid, width:2.6});
  a.vline(1, {color:C.in, dash:'6 4', opacity:1});
  a.note(1.04, 0.62, 'B_c=1/\\sigma_\\tau', {tex:true, color:C.in});
  a.point(0.2757, 0.5, {color:C.out}); a.note(0.33, 0.57, '0.28', {tex:true, color:C.out});
  return a.svg();
}
/* a three-path response with a narrow and a wide signal */
const H3 = f => { let re = 0, im = 0; PROF.forEach((r, i) => { const am = SQ(Math.pow(10, r[1]/10)); re += am*Math.cos(2*PI*f*r[0]); im -= am*Math.sin(2*PI*f*r[0]); });
  return 20*LOG(Math.hypot(re, im)); };
function figFlatF(){
  const a = dbAx(SZ({xr:[0,8], yr:[-30,10], xlabel:'f\\;(\\text{MHz})', ylabel:'|H|\\;(\\text{dB})', xstep:2, ystep:10, yticksOverride:[-20,-10,0]}));
  a.rect(1, Y(-30), 7, Y(10), {fill:C.dec.in});
  a.rect(4.8, Y(-30), 5.0, Y(10), {fill:C.dec.in, stroke:C.in, width:2});
  a.curve(f => Y(H3(f)), {color:C.h, width:2.4, n:900});
  a.note(0.15, Y(7.5), 'B_c\\approx1.1\\;\\text{MHz}', {tex:true, color:C.mid});
  return a.svg();
}
/* a symbol train through a channel with echoes */
function figIsi(Ts, taus, amps, last){
  const sym = [1,-1,1,1,-1,1,-1,-1], n = sym.length, T = n*Ts;
  const rx = t => { let v = 0; taus.forEach((d, i) => { const k = Math.floor((t-d)/Ts); if(k >= 0 && k < n) v += amps[i]*sym[k]; }); return v; };
  const a = P.Axes(EXO({h:last ? 215 : 180, xr:[0,T+0.2*T/n*4], yr:[-2.4,2.4], xlabel:last ? 't/T_s' : '', ylabel:'\\text{signal}', xticksOverride:[], yticksOverride:[-1,1]}));
  const tx = []; for(let k=0;k<n;k++){ tx.push([k*Ts, sym[k]], [(k+1)*Ts, sym[k]]); }
  a.poly(tx, {color:C.in, width:1.8, dash:'6 4'});
  const pts = []; const N = n*80; for(let i=0;i<=N;i++){ const t = i*(T+0.2*T/n*4)/N; pts.push([t, rx(t)]); }
  a.poly(pts, {color:C.out, width:2.2});
  for(let k=0;k<=n;k++) a.raw(`<line x1="${a.sx(k*Ts).toFixed(1)}" y1="${a.y0}" x2="${a.sx(k*Ts).toFixed(1)}" y2="${(a.y0-8).toFixed(1)}" stroke="${C.muted}" stroke-width="1.4"/>`);
  return a.svg();
}
/* B over Bc for three systems in two places, with the course thresholds */
function figSystems(){
  const Bs = [0.2, 5, 20], Bc = [20, 1];
  const a = P.Axes(SZ({xr:[0,3], yr:[-2.3,1.6], xlabel:'B', ylabel:'B/B_c', xticksOverride:[0.5,1.5,2.5], xtickfmt:v => ['200 kHz','5 MHz','20 MHz'][Math.floor(v)], yticksOverride:[-2,-1,0,1], ytickfmt:v => String(Math.pow(10, v))}));
  a.rect(0, -2.3, 3, Math.log10(0.2), {fill:C.dec.out});
  a.rect(0, Math.log10(5), 3, 1.6, {fill:C.dec.err});
  a.hline(Math.log10(0.2), {color:C.out, dash:'6 4', opacity:1}); a.hline(Math.log10(5), {color:C.err, dash:'6 4', opacity:1});
  Bs.forEach((B, i) => { Bc.forEach((c, j) => { const y = LOG(B/c); a.point(i+0.35+0.3*j, y, {color:j ? C.mid : C.in}); }); });
  a.note(0.04, -2.05, '\\text{flat}', {tex:true, color:C.out}); a.note(0.04, 1.3, '\\text{selective}', {tex:true, color:C.err});
  a.note(2.95, -0.25, '\\text{office}', {tex:true, color:C.in, anchor:'end'}); a.note(2.95, -0.62, '\\text{street}', {tex:true, color:C.mid, anchor:'end'});
  return a.svg();
}
/* the four kinds of channel */
function figFour(){
  const it = [];
  it.push({t:'line',d:'M150,50 H540 M150,50 V350 M345,50 V350 M150,200 H540 M150,350 H540',color:C.muted});
  it.push({t:'text',x:247,y:30,label:'flat in frequency',fs:15,color:C.ink});
  it.push({t:'text',x:442,y:30,label:'selective in frequency',fs:15,color:C.ink});
  it.push({t:'text',x:80,y:128,label:'slow',fs:15,color:C.ink}); it.push({t:'text',x:80,y:150,label:'in time',fs:13,color:C.muted});
  it.push({t:'text',x:80,y:278,label:'fast',fs:15,color:C.ink}); it.push({t:'text',x:80,y:300,label:'in time',fs:13,color:C.muted});
  [[247,115,'B\\ll B_c',C.out,'T_s\\ll T_c'],[442,115,'B\\gg B_c',C.h,'T_s\\ll T_c'],[247,265,'B\\ll B_c',C.out,'T_s\\gg T_c'],[442,265,'B\\gg B_c',C.h,'T_s\\gg T_c']].forEach(([x,y,a,col,b]) => {
    it.push({t:'text',x,y,label:a,tex:true,fs:17,color:col}); it.push({t:'text',x,y:y+34,label:b,tex:true,fs:17,color:C.ink}); });
  return P.blocks({w:560,h:370,items:it});
}

/* ======================================================================
   Galleries
   ====================================================================== */
function realGallery(cfg){
  return { id:cfg.id, module:'M2', nav:cfg.nav, title:cfg.title,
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

/* 2.1 · fading in everyday places */
const REAL_FADE = realGallery({ id:'m2-real-fade', nav:'Fading around us',
  title:'Fading around us', eyebrow:'Chapter 2 · Multipath and fading',
  objective:'Recognise the nulls of a reflection, the fade rate of a walking user, the margin of a Wi-Fi link and the shallow fades of a clear road.',
  keywords:'examples laptop desk wall standing wave 2.4 ghz walking pedestrian doppler wi-fi office fade margin highway line of sight rician',
  figs:[
    [()=>{ const a=P.Axes(EXO({xr:[0,25],yr:[0,2.3],xlabel:'x\\;(\\text{cm})',ylabel:'P/\\bar P',xstep:5,ystep:1,yticksOverride:[1,2]}));
      a.curve(x=>2*Math.pow(Math.cos(2*PI*x/12.5),2),{color:C.out,width:2.4,n:600});
      return a.svg(); }, 'A laptop on a desk near a wall at $2.4$ GHz, $\\lambda=12.5$ cm. Two waves give $P/\\bar P=2\\cos^2(2\\pi x/\\lambda)$, so the nulls are $6.25$ cm apart.'],
    [()=>{ const f=field(21,24),a=dbAx(EXO({xr:[0,1],yr:[-30,10],xlabel:'t\\;(\\text{s})',ylabel:'P\\;(\\text{dB})',xstep:0.25,ystep:20,yticksOverride:[-20,0]}));
      a.hline(Y(0),{color:C.muted,dash:'2 3',opacity:1}); a.poly(trace(f,0,1,500,8),{color:C.out,width:2});
      return a.svg(); }, 'A pedestrian walking at $1$ m/s with a $2.4$ GHz phone. The maximum Doppler shift is $f_D=v/\\lambda=8$ Hz, so the trace changes within a fraction of a second.'],
    [()=>{ const a=P.Axes(EXO({xr:[0,30],yr:[-3,0],xlabel:'M\\;(\\text{dB})',ylabel:'P_{\\text{out}}',xstep:10,yticksOverride:[-2,-1],ytickfmt:v=>''}));
      decTicks(a, 0.5, [-2,-1]);
      a.curve(M=>LOG(1-EXP(-Math.pow(10,-M/10))),{color:C.err,width:2.4}); a.point(19.98,-2,{color:C.mid});
      return a.svg(); }, 'A Wi-Fi link in an office that must hold $99\\%$ of the time. The Rayleigh margin is $M=-10\\log_{10}(-\\ln0.99)=20$ dB.'],
    [()=>{ const a=P.Axes(EXO({xr:[0,2.5],yr:[0,2.6],xlabel:'z/\\sqrt{\\bar P}',ylabel:'p(z)',xstep:0.5,ystep:1,yticksOverride:[1,2]}));
      a.curve(z=>ricPdf(z,0),{color:C.err,width:2.2,dash:'6 4'}); a.curve(z=>ricPdf(z,kLin(12)),{color:C.in,width:2.4,n:500});
      return a.svg(); }, 'A car on an open road with a clear path to the mast, $K=12$ dB. The envelope stays near its mean; the dashed Rayleigh curve has far more mass near zero.']
  ],
  notes:[
    {t:'note', kind:'def', head:'Fast scale', html:'The fades of a room or a street are $\\lambda$ apart in space. At $2.4$ GHz that is centimetres, so a walk changes the channel within a second.'},
    {t:'note', kind:'warn', head:'Margin is power', html:'Every dB of fading margin is a dB of transmit power. In Rayleigh fading each extra nine of reliability costs $10$ dB.'},
    {t:'note', kind:'ok', head:'A clear path helps', html:'A line of sight lets a link run with a few dB of margin instead of twenty.'}
  ]});


/* 2.2 · Doppler and coherence time in everyday places */
const REAL_DOPPLER = realGallery({ id:'m2-real-doppler', nav:'Doppler around us',
  title:'Doppler around us', eyebrow:'Chapter 2 · Doppler and time variation',
  objective:'Read the Doppler shift, the coherence time and the correlation over a packet for a car, a train and a 5G slot.',
  keywords:'examples car 108 km/h doppler 200 hz coherence time pedestrian car train high speed train correlation 5g nr slot 120 km/h 3.5 ghz',
  figs:[
    [()=>{ const a=shAx(EXO({xr:[0,180],yr:[-250,250],xlabel:'\\theta\\;(\\text{deg})',ylabel:'f_i\\;(\\text{Hz})',xticksOverride:[0,90,180],yticksOverride:[-200,0,200]}),300);
      a.hline(300,{color:C.muted,dash:'2 3',opacity:1}); a.curve(t=>300+200*Math.cos(t*PI/180),{color:C.mid,width:2.4});
      return a.svg(); }, 'A car at $108$ km/h on a $2$ GHz carrier. One path has the shift $f_i=f_D\\cos\\theta_i$, with $f_D=200$ Hz.'],
    [()=>figTcBars(), 'Time over which the channel stays about the same, $T_c\\approx1/f_D$, on a $2$ GHz carrier. A pedestrian has $108$ ms and a train $1.8$ ms.'],
    [()=>{ const a=shAx(EXO({xr:[0,3],yr:[-0.5,1.15],xlabel:'\\tau\\;(\\text{ms})',ylabel:'A(\\tau)/\\bar P',xstep:1,xticksOverride:[0,1,2,3],yticksOverride:[-0.4,0,0.5,1]}),2);
      a.hline(2,{color:C.muted,dash:'2 3',opacity:1}); a.curve(t=>2+J0(2*PI*556*t/1000),{color:C.mid,width:2.4,n:600});
      return a.svg(); }, 'A train at $300$ km/h on $2$ GHz, $f_D=556$ Hz. The gain decorrelates, $J_0(2\\pi f_D\\tau)=0$, after $0.69$ ms.'],
    [()=>{ const a=shAx(EXO({xr:[0,3],yr:[-0.5,1.15],xlabel:'\\tau\\;(\\text{ms})',ylabel:'A(\\tau)/\\bar P',xstep:1,xticksOverride:[0,1,2,3],yticksOverride:[-0.4,0,0.5,1]}),2);
      a.rect(0,1.5,0.5,3.15,{fill:C.dec.in}); a.hline(2,{color:C.muted,dash:'2 3',opacity:1}); a.curve(t=>2+J0(2*PI*388.9*t/1000),{color:C.mid,width:2.4,n:600});
      return a.svg(); }, 'A $5$G slot of $0.5$ ms (shaded) in a car at $120$ km/h on $3.5$ GHz, $f_D=389$ Hz. The correlation is still above $0.65$ at the end of the slot.']
  ],
  notes:[
    {t:'note', kind:'def', head:'Speed times carrier', html:'$f_D=vf_c/c$. A faster mover or a higher carrier means a shorter $T_c$.'},
    {t:'note', kind:'warn', head:'Packets and slots', html:'A packet that is short against $T_c$ sees one channel state. A long burst sees many, and its channel estimate goes stale.'},
    {t:'note', kind:'ok', head:'Orders of magnitude', html:'Pedestrian: about $100$ ms. Car: $10$ ms. Train: $2$ ms. Plan packets and pilots on these times.'}
  ]});

/* 2.3 · echoes and delay spread in everyday places */
const REAL_DELAY = realGallery({ id:'m2-real-delay', nav:'Delay spread around us',
  title:'Delay spread around us', eyebrow:'Chapter 2 · Delay spread and frequency selectivity',
  objective:'Read the delay of a wall echo, the profile of a street, the notches seen by Wi-Fi and the coherence bandwidth of three places.',
  keywords:'examples wall reflection 15 m 50 ns city street exponential profile wi-fi 20 mhz notches coherence bandwidth office street rural macrocell',
  figs:[
    [()=>{ const a=P.Axes(EXO({xr:[0,100],yr:[0,1.25],xlabel:'\\tau\\;(\\text{ns})',ylabel:'|c(\\tau)|',xstep:25,ystep:0.5,yticksOverride:[0.5,1]}));
      a.stem([[0,1]],{color:C.in}); a.stem([[50,0.55]],{color:C.h});
      return a.svg(); }, 'An office with a wall that adds $15$ m to the route of an echo. The delay is $\\Delta\\tau=\\Delta d/c=50$ ns.'],
    [()=>{ const a=P.Axes(EXO({xr:[0,5],yr:[0,1.15],xlabel:'\\tau\\;(\\mu\\text{s})',ylabel:'A(\\tau)',xstep:1,ystep:0.5,yticksOverride:[0.5,1]}));
      a.area(x=>EXP(-x),0,5,{color:C.dec.h}); a.curve(x=>EXP(-x),{color:C.h,width:2.4});
      return a.svg(); }, 'A city street with an exponential profile of $\\sigma_\\tau=1\\;\\mu$s, $A(\\tau)=e^{-\\tau/\\sigma_\\tau}/\\sigma_\\tau$.'],
    [()=>{ const a=dbAx(EXO({xr:[0,20],yr:[-10,6],xlabel:'f\\;(\\text{MHz})',ylabel:'|H|\\;(\\text{dB})',xstep:5,ystep:10,yticksOverride:[-10,0]}));
      a.rect(0,Y(-10),20,Y(6),{fill:C.dec.in}); a.hline(Y(0),{color:C.muted,dash:'2 3',opacity:1});
      a.curve(f=>Y(20*LOG(Math.hypot(1+0.5*Math.cos(2*PI*f),0.5*Math.sin(2*PI*f)))),{color:C.h,width:2.2,n:900});
      return a.svg(); }, 'A $20$ MHz Wi-Fi channel in the street, with an echo of half the amplitude at $1\\;\\mu$s: $|H|^2=1+a^2+2a\\cos(2\\pi f\\tau)$. Twenty notches fall inside the band.'],
    [()=>{ const a=shAx(EXO({xr:[0,3],yr:[-1.4,1.7],xlabel:'\\sigma_\\tau',ylabel:'B_c\\;(\\text{MHz})',ytickfmt:v=>String(Math.round(Math.pow(10,v)*10)/10),xticksOverride:[0.5,1.5,2.5],xtickfmt:v=>['50 ns','1 µs','10 µs'][Math.floor(v)],yticksOverride:[-1,0,1]}),3);
      [[1.301,C.in],[0,C.mid],[-1,C.h]].forEach(([y,col],i)=>{ bar(a,i+0.15,i+0.85,1.6,y+3,col,0.85); });
      return a.svg(); }, 'Coherence bandwidth $B_c\\approx1/\\sigma_\\tau$ of an office ($20$ MHz), a street ($1$ MHz) and a rural macrocell ($0.1$ MHz).']
  ],
  notes:[
    {t:'note', kind:'def', head:'Distance becomes delay', html:'Every $300$ m of extra route is $1\\;\\mu$s. Walls add nanoseconds, hills add microseconds.'},
    {t:'note', kind:'warn', head:'Wide signals meet notches', html:'An echo $1\\;\\mu$s late puts a notch every $1/\\tau=1$ MHz. A $20$ MHz channel covers twenty of them, and the coherence bandwidth is of the same order, so the fading is frequency selective.'},
    {t:'note', kind:'ok', head:'Inverse rule', html:'Ten times the delay spread means a tenth of the coherence bandwidth.'}
  ]});

/* ======================================================================
   Recall glyphs for the summary deck
   ====================================================================== */
const G2 = (()=>{
  const sv = body => `<svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  return {
    fade: sv('<path d="M4 20 C10 6 14 6 18 26 C20 36 22 40 26 28 C30 12 34 8 44 22"/>'),
    ray:  sv('<circle cx="24" cy="24" r="3" fill="currentColor"/><path d="M6 24 H42 M24 6 V42"/>'),
    ric:  sv('<circle cx="32" cy="24" r="3" fill="currentColor"/><path d="M8 24 H42 M24 6 V42"/>'),
    dopp: sv('<path d="M6 24 C12 10 18 10 24 24 C30 38 36 38 42 24"/><path d="M6 40 H42"/>'),
    tc:   sv('<path d="M6 36 C16 36 20 12 24 12 C28 12 32 36 42 36"/><path d="M24 8 V42"/>'),
    pdp:  sv('<path d="M8 40 V14 M20 40 V24 M32 40 V30 M44 40 V36 M4 40 H46"/>'),
    sig:  sv('<path d="M6 40 H42 M12 40 V20 M24 40 V28 M36 40 V34"/><path d="M26 12 H44 M44 12 l-4 -3 M44 12 l-4 3"/>'),
    bc:   sv('<path d="M4 24 C10 24 12 40 18 40 C24 40 26 8 32 8 C38 8 40 24 44 24"/>'),
    four: sv('<path d="M6 6 H42 V42 H6 Z M24 6 V42 M6 24 H42"/>')
  };
})();

const SC = [

/* ---------------------------------------------------------------- 2.0 ---- */
{ id:'m2-open', module:'M2', nav:'Chapter 2 opening', title:'Fading and Multipath',
  objective:'See why the power and the shape of a received signal change from moment to moment and from frequency to frequency.',
  keywords:'chapter 2 overview fading multipath rayleigh rician doppler coherence time delay spread coherence bandwidth frequency selective',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Fading and multipath'},
  {t:'title', level:1, text:'Fading and Multipath'},
  {t:'lede', text:'Chapter 1 gave the average power. Up close, the power of a moving receiver changes in a few centimetres, and echoes change the signal itself.'},
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
      {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">Copies of the signal add with different phases. Without a strong path the power is exponential about its mean, so a fade of $20$ dB happens $1\\%$ of the time.</span>'},
      {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">Motion sets how fast the channel changes, $T_c\\approx1/f_D$. Echoes set how wide a band stays flat, $B_c\\approx1/\\sigma_\\tau$.</span>'}
    ]}
  ], right:[
    {t:'grid', cols:1, gap:'10px', items:[
      [{t:'fig', svg:figOpenTrace}],
      [{t:'fig', svg:figOpenResp}]
    ]}
  ]}
]},

/* ---------------------------------------------------------------- 2.1 ---- */
{ id:'m2-fast', module:'M2', nav:'The fast scale', title:'The fast scale',
  objective:'See that the received power changes over a distance of a few centimetres, set by the wavelength.',
  keywords:'fast scale small scale fading wavelength 900 mhz received power distance zoom multipath fading',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'The Fast Scale'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFast,
      caption:'Simulated power along $1$ m at $900$ MHz, in dB relative to its local mean. The power rises and falls every few centimetres.'}
  ], right:[
    {t:'note', kind:'def', head:'Two scales', html:'Chapter 1 gave the mean power over many wavelengths. Zoomed in, the power changes within a distance of the order of the <b>wavelength</b> $\\lambda$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Wavelength at $900$ MHz', tex:'\\lambda=\\frac{c}{f_c}=\\frac{3\\times10^{8}}{9\\times10^{8}}=0.333\\;\\text{m}',
        note:'Here $c$ is the speed of light and $f_c$ the carrier frequency. A peak and the next fade are a few centimetres apart.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A receiver at $900$ MHz moves $5$ cm.<div class="nsep"></div>What is the largest change the power can show?',
        ask:{key:'m2-fast', choices:['more than 10 dB','under 1 dB, always','it follows the path-loss line'], answer:0,
          why:'A step of $5$ cm is $0.15\\lambda$. Over some $5$ cm steps the trace changes by more than $10$ dB, because $0.15\\lambda$ can take the path from a peak into a fade.'}}]}
  ]}
]},

{ id:'m2-paths', module:'M2', nav:'Many paths to one receiver', title:'Many paths to one receiver',
  objective:'Name the three ways a copy of the signal reaches a receiver and why their sum varies.',
  keywords:'multipath reflection scattering diffraction direct path copies arrive different routes delay phase',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'Many Paths to One Receiver'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPaths,
      caption:'The receiver gets a direct copy and copies that reflect from walls, scatter from the ground and diffract round corners.'}
  ], right:[
    {t:'note', kind:'def', head:'Multipath', html:'<b>Multipath</b> means that several copies of one signal arrive by different routes. Each copy has its own delay, amplitude and phase.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Why the sum varies', html:'A route that is one wavelength longer turns the phase of its copy by a full cycle. A few centimetres of motion change every phase, so the sum changes.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A reflected copy travels $\\lambda/2$ farther than the direct copy.<div class="nsep"></div>Its phase relative to the direct copy is',
        ask:{key:'m2-paths', choices:['half a cycle','a full cycle','zero'], answer:0,
          why:'A path difference of $\\lambda$ is $2\\pi$ of phase, so $\\lambda/2$ is $\\pi$, half a cycle.'}}]}
  ]}
]},

{ id:'m2-paths-b', module:'M2', nav:'The sum of paths (derivation)', title:'The sum of paths (derivation)',
  objective:'Write the received signal as a sum over paths and reduce it to one complex gain when the signal is narrowband.',
  keywords:'derivation multipath sum of paths complex gain narrowband assumption delay much smaller than inverse bandwidth equivalent lowpass phase',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'The Sum of Paths (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPaths,
      caption:'Each route is one term of the sum, with its own amplitude $\\alpha_i$ and delay $\\tau_i$.'}
  ], right:[
    {t:'eq', label:'Step 1 · One path', tex:'\\begin{aligned}r_i(t)&=\\alpha_i\\operatorname{Re}\\{u(t-\\tau_i)\\,e^{j2\\pi f_c(t-\\tau_i)}\\}\\\\&=\\operatorname{Re}\\{\\alpha_i e^{-j\\varphi_i}\\,u(t-\\tau_i)\\,e^{j2\\pi f_ct}\\}\\\\\\varphi_i&=2\\pi f_c\\tau_i\\end{aligned}',
      note:'$u(t)$ is the complex envelope of the transmitted signal, $\\alpha_i$ the amplitude and $\\tau_i$ the delay of path $i$. The delay turns the carrier by $\\varphi_i$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · The sum over paths', tex:'r(t)=\\operatorname{Re}\\Big\\{\\Big[\\sum_i\\alpha_ie^{-j\\varphi_i}\\,u(t-\\tau_i)\\Big]e^{j2\\pi f_ct}\\Big\\}',
        note:'The real part of a sum is the sum of the real parts, so the paths add before the carrier is restored.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 3 · The narrowband case', tex:'\\begin{aligned}r(t)&\\approx\\operatorname{Re}\\Big\\{\\Big[\\sum_i\\alpha_ie^{-j\\varphi_i}\\Big]u(t)\\,e^{j2\\pi f_ct}\\Big\\}\\\\&=\\operatorname{Re}\\{h\\,u(t)\\,e^{j2\\pi f_ct}\\},\\qquad h=\\sum_i\\alpha_ie^{-j\\varphi_i}\\end{aligned}',
        note:'If every $\\tau_i$ is much smaller than $1/B_u$, with $B_u$ the signal bandwidth, then $u(t-\\tau_i)\\approx u(t)$. The whole channel is one complex number $h$.'}]}
  ]}
]},

{ id:'m2-two', module:'M2', nav:'Two waves, two outcomes', title:'Two waves, two outcomes',
  objective:'Add two copies of a sinusoid and find when they reinforce and when they cancel.',
  keywords:'two waves constructive destructive interference in step opposite phase cancel amplitude sum power cosine',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'Two Waves, Two Outcomes'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'grid', cols:1, gap:'10px', items:[
      [{t:'fig', frame:true, svg:()=>figTwo(0), caption:'In step, $\\varphi=0$: the sum has twice the amplitude.'}],
      [{t:'fig', frame:true, svg:()=>figTwo(PI), caption:'Half a cycle apart, $\\varphi=\\pi$: the equal copies cancel.'}]
    ]}
  ], right:[
    {t:'eq', label:'Power of two copies', tex:'\\begin{aligned}|A_1+A_2e^{j\\varphi}|^2&=(A_1+A_2e^{j\\varphi})(A_1+A_2e^{-j\\varphi})\\\\&=A_1^2+A_2^2+A_1A_2(e^{j\\varphi}+e^{-j\\varphi})\\\\&=A_1^2+A_2^2+2A_1A_2\\cos\\varphi\\end{aligned}',
      note:'$A_1$ and $A_2$ are the amplitudes of the two copies and $\\varphi$ is their phase difference.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Extremes', html:'At $\\varphi=0$ the power is $(A_1+A_2)^2$. At $\\varphi=\\pi$ it is $(A_1-A_2)^2$, which is zero only when $A_1=A_2$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Two copies have equal power $1$ and $\\varphi=\\pi/2$.<div class="nsep"></div>The sum has power',
        ask:{key:'m2-two', choices:['$2$','$4$','$0$'], answer:0,
          why:'$A_1^2+A_2^2+2A_1A_2\\cos(\\pi/2)=1+1+0=2$, the same as the sum of the two powers.'}}]}
  ]}
]},

{ id:'m2-phasor', module:'M2', nav:'Many waves: a sum of arrows', title:'Many waves: a sum of arrows',
  objective:'Draw the received signal as a sum of arrows and see how motion changes its length.',
  keywords:'phasor sum arrows complex gain many paths position change wavelength narrowband power relative mean',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'Many Waves: A Sum of Arrows'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPhasor,
      caption:'The same five paths at three positions within one wavelength. Violet arrows are the paths, the green arrow is their sum.'}
  ], right:[
    {t:'note', kind:'def', head:'Arrows', html:'Each path is an arrow: its length is the amplitude and its angle is the phase. The receiver sees only the <b>sum</b>, the green arrow, because the copies arrive too close in time to be separated.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Motion turns the arrows', html:'Moving by $x$ turns arrow $i$ by $2\\pi x\\cos\\alpha_i/\\lambda$, where $\\alpha_i$ is its arrival angle. Each arrow turns at its own rate, so the sum changes length.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Five arrows of length $1$ all point the same way.<div class="nsep"></div>The power, relative to the mean power $5$, is',
        ask:{key:'m2-phasor', choices:['$5$, or $+7$ dB','$1$, or $0$ dB','$25$, or $+14$ dB'], answer:0,
          why:'The sum has length $5$ and power $25$. The mean power is $5$, so the ratio is $5$, which is $+7$ dB.'}}]}
  ]}
]},

{ id:'m2-standing', module:'M2', nav:'Fading over a wavelength', title:'Fading over a wavelength',
  objective:'Find the nulls of two equal waves arriving from opposite directions and their spacing.',
  keywords:'standing wave two waves opposite directions nulls half wavelength 4 cos squared 2.4 ghz 900 mhz 28 ghz decorrelation distance',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'Fading over a Wavelength'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figStanding,
      caption:'Two equal waves from opposite directions. The power, relative to its mean, has a null every half wavelength.'}
  ], right:[
    {t:'eq', label:'Power along the line', tex:'\\begin{aligned}P(x)&=\\big|e^{j2\\pi x/\\lambda}+e^{-j2\\pi x/\\lambda}\\big|^2\\\\&=\\big|2\\cos(2\\pi x/\\lambda)\\big|^2\\\\&=4\\cos^2(2\\pi x/\\lambda)\\end{aligned}',
      note:'Each wave has power $1$, so the mean is $2$. The nulls are where $\\cos(2\\pi x/\\lambda)=0$: $x=\\lambda/4+k\\lambda/2$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Null spacing', tex:'\\Delta x=\\frac{\\lambda}{2}=\\begin{array}{c|ccc}f_c&0.9\\;\\text{GHz}&2.4\\;\\text{GHz}&28\\;\\text{GHz}\\\\\\hline\\Delta x&16.7\\;\\text{cm}&6.25\\;\\text{cm}&5.36\\;\\text{mm}\\end{array}',
        note:'A higher carrier gives a finer pattern. Real channels have many waves, so the nulls have no fixed spacing, but the scale is still $\\lambda$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Two equal waves at $2.4$ GHz.<div class="nsep"></div>How far from a null is the next peak?',
        ask:{key:'m2-standing', choices:['$\\lambda/4=3.1$ cm','$\\lambda/2=6.25$ cm','$\\lambda=12.5$ cm'], answer:0,
          why:'Nulls are $\\lambda/2$ apart and a peak lies halfway between two nulls.'}}]}
  ]}
]},

{ id:'m2-trace', module:'M2', nav:'Received power over time', title:'Received power over time',
  objective:'Read a fading trace in time and tell deep short fades from long smooth peaks.',
  keywords:'received power over time moving receiver fading trace deep fades 25 hz doppler 30 km/h 900 mhz speed times frequency',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'Received Power over Time'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figTrace,
      caption:'Simulated power at $25$ Hz Doppler: $30$ km/h at $900$ MHz. The shaded band is more than $10$ dB below the mean.'}
  ], right:[
    {t:'note', kind:'def', head:'From distance to time', html:'A receiver at speed $v$ sees the pattern of the last scene go by in time. The distance is $x=vt$, so a peak-to-fade spacing of order $\\lambda$ becomes a time of order $\\lambda/v$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Shape of the trace', html:'The trace has deep, narrow fades and wide, smooth peaks. Most of the time the power is near the mean or above it; the fades are rare.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The speed doubles and the carrier stays the same.<div class="nsep"></div>The fades come',
        ask:{key:'m2-trace', choices:['twice as often','half as often','at the same rate'], answer:0,
          why:'The pattern is fixed in space. At twice the speed the receiver crosses it in half the time.'}}]}
  ]}
]},

{ id:'m2-iq-b', module:'M2', nav:'In-phase and quadrature parts (1/2)', title:'In-phase and quadrature parts (1/2)',
  objective:'Write the complex gain as an in-phase and a quadrature sum and find its mean.',
  keywords:'derivation in-phase quadrature complex gain mean zero uniform phase independent amplitude cosine sine',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'In-Phase and Quadrature Parts (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figCloud(0),
      caption:'The complex gain $h$ at many positions, drawn as points. With no strong path the cloud is centred on zero.'}
  ], right:[
    {t:'eq', label:'Step 1 · Two real sums', tex:'\\begin{aligned}h&=h_I+jh_Q\\\\h_I&=\\sum_i\\alpha_i\\cos\\varphi_i\\\\h_Q&=-\\sum_i\\alpha_i\\sin\\varphi_i\\end{aligned}',
      note:'This is $h=\\sum_i\\alpha_ie^{-j\\varphi_i}$ split into its real part $h_I$ and imaginary part $h_Q$. Each path has amplitude $\\alpha_i$ and phase $\\varphi_i$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · The mean is zero', tex:'\\begin{aligned}E[h_I]&=\\sum_iE[\\alpha_i]\\,E[\\cos\\varphi_i]\\\\&=\\sum_iE[\\alpha_i]\\cdot0\\\\&=0\\end{aligned}',
        note:'Assume $\\alpha_i$ and $\\varphi_i$ are independent and $\\varphi_i$ is uniform on $[0,2\\pi)$. A change of path length by a few wavelengths makes this true. The same holds for $E[h_Q]$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Assuming the phases are uniform when one path is much stronger than the rest. The mean of $h$ is then the strong path, not zero.'}]}
  ]}
]},

{ id:'m2-iq-c', module:'M2', nav:'In-phase and quadrature parts (2/2)', title:'In-phase and quadrature parts (2/2)',
  objective:'Find the variance and correlation of the two parts and conclude they are Gaussian.',
  keywords:'derivation variance in-phase quadrature uncorrelated central limit theorem gaussian cos squared half average power 2 sigma squared',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'In-Phase and Quadrature Parts (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figCloud(0),
      caption:'Each part is a sum of many small independent terms, so it is Gaussian. The two parts have equal spread.'}
  ], right:[
    {t:'eq', label:'Step 3 · Variance and correlation', tex:'\\begin{aligned}E[h_I^2]&=\\sum_iE[\\alpha_i^2]\\,E[\\cos^2\\varphi_i]\\\\E[\\cos^2\\varphi_i]&=\\tfrac12+\\tfrac12E[\\cos2\\varphi_i]=\\tfrac12\\\\\\sigma^2&=\\tfrac12\\sum_iE[\\alpha_i^2]\\\\E[h_Ih_Q]&=-\\sum_iE[\\alpha_i^2]\\,E[\\cos\\varphi_i\\sin\\varphi_i]=0\\end{aligned}',
      note:'Cross terms with $i\\ne k$ vanish because $E[\\cos\\varphi_i]=0$. $h_Q$ has the same variance $\\sigma^2$, and the two parts are uncorrelated.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 4 · Gaussian parts and mean power', tex:'\\begin{aligned}h_I,\\,h_Q&\\sim\\mathcal N(0,\\sigma^2)\\;\\text{independent}\\\\\\bar P&=E|h|^2=E[h_I^2]+E[h_Q^2]=2\\sigma^2\\end{aligned}',
        note:'By the central limit theorem a sum of many independent terms is close to Gaussian. The paths are independent, so $h_I$ and $h_Q$ are jointly Gaussian, and for jointly Gaussian variables uncorrelated means independent.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The mean power is $\\bar P=1$.<div class="nsep"></div>The variance of $h_I$ is',
        ask:{key:'m2-iq-c', choices:['$1/2$','$1$','$2$'], answer:0,
          why:'$\\bar P=2\\sigma^2$, so $\\sigma^2=1/2$. The power is shared equally by the two parts.'}}]}
  ]}
]},

{ id:'m2-rayleigh', module:'M2', nav:'The Rayleigh model', title:'The Rayleigh model',
  objective:'State the Rayleigh envelope density and the exponential power density.',
  keywords:'rayleigh fading envelope density exponential power no line of sight histogram mean power below average 63 percent',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'The Rayleigh Model'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figRayHist,
      caption:'The envelope $z=|h|$ from $20\\,000$ simulated samples (bars) and the Rayleigh density (curve), for mean power $\\bar P=1$.'}
  ], right:[
    {t:'note', kind:'def', head:'Rayleigh fading', html:'With many weak paths and no strong one, the envelope $z=|h|$ is <b>Rayleigh</b> distributed and the power $z^2$ is exponential.'},
    {t:'eq', label:'Densities', tex:'p(z)=\\frac{2z}{\\bar P}e^{-z^2/\\bar P},\\qquad p(x)=\\frac{1}{\\bar P}e^{-x/\\bar P}',
      note:'$z\\ge0$ is the envelope, $x=z^2\\ge0$ the power and $\\bar P$ the mean power.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Skewed shape', html:'The density peaks below the mean envelope and has a long tail to the right. Most samples are near the mean, and a few are tiny.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Rayleigh fading with mean power $\\bar P$.<div class="nsep"></div>The power is below $\\bar P$ for what share of the time?',
        ask:{key:'m2-rayleigh', choices:['$63\\%$','$50\\%$','$37\\%$'], answer:0,
          why:'$1-e^{-1}=0.632$. The power is skewed, so it is below its mean more often than half the time.'}}]}
  ]}
]},

{ id:'m2-rayleigh-b', module:'M2', nav:'The Rayleigh model (derivation)', title:'The Rayleigh model (derivation)',
  objective:'Derive the Rayleigh envelope density and the exponential power density from two independent Gaussian parts.',
  keywords:'derivation rayleigh polar coordinates joint density integrate angle change of variable envelope power exponential',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'The Rayleigh Model (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCloudPolar,
      caption:'One sample as an arrow of length $z$ at angle $\\theta$. The density depends on the length only.'}
  ], right:[
    {t:'eq', label:'Step 1 · Joint density', tex:'p(h_I,h_Q)=\\frac{1}{2\\pi\\sigma^2}\\exp\\Big(-\\frac{h_I^2+h_Q^2}{2\\sigma^2}\\Big)',
      note:'The product of two independent Gaussian densities of variance $\\sigma^2$ and mean zero.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Polar coordinates', tex:'\\begin{aligned}h_I&=z\\cos\\theta,\\quad h_Q=z\\sin\\theta\\\\dh_I\\,dh_Q&=z\\,dz\\,d\\theta\\\\p(z,\\theta)&=\\frac{z}{2\\pi\\sigma^2}e^{-z^2/2\\sigma^2}\\end{aligned}',
        note:'The area element in polar coordinates is $z\\,dz\\,d\\theta$, and $h_I^2+h_Q^2=z^2$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 3 · Envelope and power', tex:'\\begin{aligned}p(z)&=\\int_0^{2\\pi}p(z,\\theta)\\,d\\theta=\\frac{z}{\\sigma^2}e^{-z^2/2\\sigma^2}\\\\p(x)&=\\frac{p(z)}{2z}\\Big|_{z=\\sqrt x}=\\frac{1}{2\\sigma^2}e^{-x/2\\sigma^2}\\end{aligned}',
        note:'The angle is uniform and drops out. For the power $x=z^2$, $dx=2z\\,dz$. With $\\bar P=2\\sigma^2$ both match the densities of the last scene.'}]}
  ]}
]},

{ id:'m2-fade', module:'M2', nav:'Deep fades are rare', title:'Deep fades are rare',
  objective:'Find the probability that the power is a given number of dB below its mean in Rayleigh fading.',
  keywords:'deep fade probability rayleigh outage margin 10 db 20 db 30 db exponential cumulative distribution one decade per 10 db',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'Deep Fades Are Rare'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFadeProb,
      caption:'Probability that the power is more than $M$ dB below the mean. The dashed line has a slope of one decade per $10$ dB.'}
  ], right:[
    {t:'eq', label:'Outage at margin M', tex:'\\begin{aligned}P_{\\text{out}}(M)&=\\int_0^{x_0}\\frac{1}{\\bar P}e^{-x/\\bar P}dx,\\quad x_0=\\bar P\\,10^{-M/10}\\\\&=1-e^{-x_0/\\bar P}\\\\&=1-e^{-10^{-M/10}}\\end{aligned}',
      note:'$P_{\\text{out}}$ is the chance that the power falls below $x_0$, which is $M$ dB under the mean.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Three depths', tex:'\\begin{array}{c|ccc}M&10\\;\\text{dB}&20\\;\\text{dB}&30\\;\\text{dB}\\\\\\hline P_{\\text{out}}&9.5\\%&1.0\\%&0.10\\%\\end{array}',
        note:'For $M\\ge10$ dB, $1-e^{-y}\\approx y$, so $P_{\\text{out}}\\approx10^{-M/10}$: each $10$ dB of margin cuts the outage tenfold.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A link needs a margin of $20$ dB against fading.<div class="nsep"></div>The power is that low about',
        ask:{key:'m2-fade', choices:['$1\\%$ of the time','$10\\%$ of the time','$0.1\\%$ of the time'], answer:0,
          why:'$1-e^{-0.01}=0.00995$, about $1\\%$.'}}]}
  ]}
]},

{ id:'m2-margin', module:'M2', nav:'The Rayleigh fade margin', title:'The Rayleigh fade margin',
  objective:'Invert the outage formula to find the margin for a target reliability.',
  keywords:'fade margin reliability rayleigh inverse 90 95 99 99.9 percent logarithm of natural logarithm margin table',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'The Rayleigh Fade Margin'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFadeProb,
      caption:'To find a margin, start from the target outage on the vertical axis and read across to the curve.'}
  ], right:[
    {t:'eq', label:'Margin for a reliability R', tex:'\\begin{aligned}R&=1-P_{\\text{out}}=e^{-10^{-M/10}}\\\\10^{-M/10}&=-\\ln R\\\\M&=-10\\log_{10}(-\\ln R)\\end{aligned}',
      note:'The reliability $R$ is the share of time the power stays above the level $M$ dB under the mean.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Four targets', tex:'\\begin{array}{c|cccc}R&90\\%&95\\%&99\\%&99.9\\%\\\\\\hline M&9.8\\;\\text{dB}&12.9\\;\\text{dB}&20.0\\;\\text{dB}&30.0\\;\\text{dB}\\end{array}',
        note:'Each extra nine of reliability costs $10$ dB. Shadowing from Chapter 1 needs a margin of its own.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Using the Gaussian rule $2.33\\sigma$ for fading. The power is exponential, not Gaussian in dB, so $99\\%$ needs $20$ dB whatever the mean.'}]}
  ]}
]},

{ id:'m2-ex-margin', module:'M2', nav:'Worked example · fading margin (1/2)', title:'Worked example: fading margin (1/2)',
  objective:'Find the mean received power of a Wi-Fi link in free space and read its Rayleigh fading margin.',
  keywords:'worked example fading margin wi-fi 5 ghz 20 m free space 99 percent rayleigh link budget sensitivity -80 dbm',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Worked example'},
  {t:'title', text:'Worked Example: Fading Margin (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figExFade,
      caption:'The staircase of the budget, with a last step down for the fading margin.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'A $5$ GHz access point sends $20$ dBm through a $3$ dBi antenna. A laptop with $0$ dBi is $20$ m away in free space. It needs $-80$ dBm. The link must hold $99\\%$ of the time in Rayleigh fading.<div class="nsep"></div>Find the mean $P_r$ and the margin.',
      ask:{key:'m2-ex-margin', choices:['about $-49$ dBm and $20$ dB','about $-70$ dBm and $10$ dB','about $-49$ dBm and $10$ dB'], answer:0,
        why:'Free-space loss at $20$ m and $5$ GHz is near $72$ dB, so $P_r\\approx23-72=-49$ dBm. The $99\\%$ margin is $20$ dB.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · Free-space loss', tex:'\\begin{aligned}\\lambda&=\\frac{3\\times10^8}{5\\times10^9}=0.06\\;\\text{m}\\\\PL_{\\text{fs}}&=20\\log_{10}\\frac{4\\pi\\times20}{0.06}=72.4\\;\\text{dB}\\end{aligned}',
        note:'The Friis loss between isotropic antennas, from Chapter 1. The antenna gains enter the budget next.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · Mean received power', tex:'P_r=20+3+0-72.4=-49.4\\;\\text{dBm}',
        note:'This is the mean over a few wavelengths. The instantaneous power rises and falls around it.'}]}
  ]}
]},

{ id:'m2-ex-margin-b', module:'M2', nav:'Worked example · fading margin (2/2)', title:'Worked example: fading margin (2/2)',
  objective:'Apply the 99 percent Rayleigh margin to the budget and check that the link closes.',
  keywords:'worked example fading margin 99 percent 19.98 db first percentile power slack closes check outage probability',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Worked example'},
  {t:'title', text:'Worked Example: Fading Margin (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figExFade,
      caption:'The power that is exceeded $99\\%$ of the time ends $10.6$ dB above the sensitivity line.'}
  ], right:[
    {t:'eq', label:'Step 3 · Margin for 99 %', tex:'M=-10\\log_{10}(-\\ln0.99)=-10\\log_{10}(0.01005)=20.0\\;\\text{dB}',
      note:'From the Rayleigh margin formula of the last section.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 4 · Power held 99 % of the time', tex:'\\begin{aligned}P_{99}&=-49.4-20.0=-69.4\\;\\text{dBm}\\\\\\text{slack}&=-69.4-(-80)=10.6\\;\\text{dB}\\end{aligned}',
        note:'The link closes with $10.6$ dB to spare, so it holds more than $99\\%$ of the time.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'ok', head:'Check', html:'The sensitivity $-80$ dBm is $30.6$ dB under the mean $-49.4$ dBm. Then $P_{\\text{out}}=1-e^{-10^{-3.06}}=0.09\\%$, which is below $1\\%$. Common error: add the margin to the mean power instead of subtracting it.'}]}
  ]}
]},

{ id:'m2-rician', module:'M2', nav:'The Rician model', title:'The Rician model',
  objective:'Define the Rician model and the K factor from one strong path and many weak ones.',
  keywords:'rician fading k factor strong line of sight path scattered paths ratio power in db rayleigh k equals zero no fading',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'The Rician Model'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCloudRic,
      caption:'One strong path of amplitude $s$ moves the cloud away from zero. Here $K=6$ dB.'}
  ], right:[
    {t:'note', kind:'def', head:'Rician fading', html:'One strong path plus many weak ones gives <b>Rician</b> fading. The strong path is often a line of sight, but a strong reflection works as well.'},
    {t:'eq', label:'The K factor', tex:'K=\\frac{s^2}{2\\sigma^2},\\qquad\\bar P=s^2+2\\sigma^2',
      note:'$s^2$ is the power of the strong path and $2\\sigma^2$ the power of all the others. $K$ is quoted in dB: $10\\log_{10}K$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Limits', html:'$K=0$ is Rayleigh fading and has no finite value in dB. As $K\\to\\infty$ only the strong path is left, and there is no fading.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The strong path has $K=3$ times the power of the others.<div class="nsep"></div>Its share of the mean power is',
        ask:{key:'m2-rician', choices:['$75\\%$','$50\\%$','$25\\%$'], answer:0,
          why:'$s^2/\\bar P=K/(K+1)=3/4$.'}}]}
  ]}
]},

{ id:'m2-rician-b', module:'M2', nav:'The Rician model (derivation)', title:'The Rician model (derivation)',
  objective:'Derive the Rician envelope density from a Gaussian cloud centred on the strong path.',
  keywords:'derivation rician density bessel i0 polar coordinates mean s joint gaussian integrate angle envelope',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'The Rician Model (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCloudRic,
      caption:'The scattered paths give a Gaussian cloud of variance $\\sigma^2$ in each part, centred on the strong path at $(s,0)$.'}
  ], right:[
    {t:'eq', label:'Step 1 · Joint density', tex:'p(h_I,h_Q)=\\frac{1}{2\\pi\\sigma^2}\\exp\\Big(-\\frac{(h_I-s)^2+h_Q^2}{2\\sigma^2}\\Big)',
      note:'The same density as in the Rayleigh case, with the mean moved to $h_I=s$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Polar coordinates', tex:'\\begin{aligned}(h_I-s)^2+h_Q^2&=z^2-2zs\\cos\\theta+s^2\\\\p(z,\\theta)&=\\frac{z}{2\\pi\\sigma^2}e^{-(z^2+s^2)/2\\sigma^2}\\,e^{zs\\cos\\theta/\\sigma^2}\\end{aligned}',
        note:'Put $h_I=z\\cos\\theta$ and $h_Q=z\\sin\\theta$, with the area element $z\\,dz\\,d\\theta$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 3 · Integrate the angle', tex:'\\begin{aligned}\\frac{1}{2\\pi}\\int_0^{2\\pi}e^{a\\cos\\theta}d\\theta&=I_0(a)\\\\p(z)&=\\frac{z}{\\sigma^2}e^{-(z^2+s^2)/2\\sigma^2}\\,I_0\\Big(\\frac{zs}{\\sigma^2}\\Big)\\end{aligned}',
        note:'$I_0$ is the modified Bessel function of order zero, defined by the integral. For $s=0$, $I_0(0)=1$ and the Rayleigh density returns.'}]}
  ]}
]},

{ id:'m2-kfactor', module:'M2', nav:'The K factor', title:'The K factor',
  objective:'Compare envelope densities for K of zero, 6 dB and 12 dB and read how K shapes the fades.',
  keywords:'k factor rician envelope density rayleigh 6 db 12 db shallow fades larger k narrower curve share of power strong path',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'The K Factor'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figKPdf,
      caption:'Envelope densities for mean power $\\bar P=1$. A larger $K$ gives a narrower curve around the mean envelope.'}
  ], right:[
    {t:'eq', label:'Density in terms of K', tex:'p(z)=\\frac{2z(K+1)}{\\bar P}\\exp\\Big(-K-\\frac{(K+1)z^2}{\\bar P}\\Big)I_0\\Big(2z\\sqrt{\\frac{K(K+1)}{\\bar P}}\\Big)',
      note:'Substitute $s^2=K\\bar P/(K+1)$ and $2\\sigma^2=\\bar P/(K+1)$ into the density of the last derivation.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Small K, severe fades', html:'A small $K$ gives wide curves with mass near zero, so deep fades. A large $K$ gives a narrow curve, so shallow fades.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A link has $K=10$ dB.<div class="nsep"></div>The strong path carries what share of the mean power?',
        ask:{key:'m2-kfactor', choices:['$91\\%$','$50\\%$','$10\\%$'], answer:0,
          why:'$K=10$ in linear terms, so $K/(K+1)=10/11=0.909$.'}}]}
  ]}
]},

{ id:'m2-same', module:'M2', nav:'Same average, different fades', title:'Same average, different fades',
  objective:'Compare simulated power traces for Rayleigh, K = 6 dB and K = 12 dB at equal mean power.',
  keywords:'time traces rayleigh rician k 6 db k 12 db equal average power same speed fades depth dominant path',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'Same Average, Different Fades'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figSame,
      caption:'Simulated traces at $25$ Hz Doppler and equal mean power. Only the strength of the strong path changes.'},
    {t:'legend', items:[['err','Rayleigh'],['mid','$K=6$ dB',false,1],['in','$K=12$ dB',false,2]], at:'tr'}
  ], right:[
    {t:'note', kind:'def', head:'Equal mean, unequal depth', html:'All three traces have mean power $0$ dB and the same speed. The stronger the dominant path, the shallower the fades.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Fade rate', html:'The speed sets the time scale of the fades. The dominant path mainly changes how deep they go, and so how many fall below a given level.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A design moves from Rayleigh fading to $K=12$ dB with the same mean power.<div class="nsep"></div>The margin for $99\\%$ goes',
        ask:{key:'m2-same', choices:['down','up','stays the same'], answer:0,
          why:'The curves narrow, so a smaller margin keeps the power above the sensitivity. The next example gives the numbers.'}}]}
  ]}
]},

{ id:'m2-which', module:'M2', nav:'Which model for which place', title:'Which model for which place',
  objective:'Choose Rayleigh or Rician fading from the dominant path of a place.',
  keywords:'which model rayleigh rician dense city indoor open road rural satellite short indoor link dominant path line of sight',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'Which Model for Which Place'},
  {t:'cols', ratio:'c-6-6', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figWhich,
      caption:'The model follows the dominant path, not the place. The table is a guide.'}
  ], right:[
    {t:'note', kind:'def', head:'The test', html:'Ask whether the receiver gets a steady component in addition to many weak paths. If not, use Rayleigh. If so, use Rician with the $K$ of that component.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Blocked line of sight', html:'A line of sight can disappear when a vehicle or a wall blocks it. The same link then changes from Rician to Rayleigh fading.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A receiver in the street canyon of a dense city has no clear path to the base station and many weak echoes.<div class="nsep"></div>Use',
        ask:{key:'m2-which', choices:['Rayleigh','Rician with $K=12$ dB','no fading'], answer:0,
          why:'No component dominates, so the envelope is Rayleigh.'}}]}
  ]}
]},

{ id:'m2-ex-rician', module:'M2', nav:'Worked example · Rician margin', title:'Worked example: Rician margin',
  objective:'Compare the 99 percent margins of Rayleigh, K = 6 dB and K = 12 dB and the power the dominant path saves.',
  keywords:'worked example rician margin 99 percent rayleigh 19.98 k 6 db 11.55 k 12 db 4.60 transmit power saving',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Worked example'},
  {t:'title', text:'Worked Example: Rician Margin'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figMargins,
      caption:'The margin that keeps the power above the sensitivity $99\\%$ of the time, in dB.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'A link must hold $99\\%$ of the time. It sits where the dominant path is absent (Rayleigh), moderate ($K=6$ dB) or strong ($K=12$ dB).<div class="nsep"></div>Find the three margins and the power saved at $K=12$ dB.',
      ask:{key:'m2-ex-rician', choices:['about $15$ dB','about $5$ dB','about $25$ dB'], answer:0,
        why:'The margins are $20.0$ and $4.6$ dB, and $20.0-4.6=15.4$ dB.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · Margins', tex:'\\begin{aligned}M_{\\text{Rayleigh}}&=20.0\\;\\text{dB}\\\\M_{K=6}&=11.5\\;\\text{dB}\\\\M_{K=12}&=4.6\\;\\text{dB}\\end{aligned}',
        note:'Let $x=|h|^2/\\bar P$ and $F_K$ its Rician distribution. Each margin is $M=-10\\log_{10}x$ with $F_K(x)=0.01$, solved numerically. At $K=12$ dB, $x=0.346$ and $F_K(0.346)=0.01$. The Rayleigh value is the closed form of the last section.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · Saving', tex:'20.0-4.6=15.4\\;\\text{dB}\\quad\\Rightarrow\\quad10^{1.54}=34.7',
        note:'The Rician link needs $15.4$ dB less transmit power, a factor of about $35$ in watts, for the same $99\\%$ reliability. Common error: use the Rayleigh margin on a link with a strong path, which wastes about $15$ dB.'}]}
  ]}
]},

REAL_FADE,

{ id:'m2-lab-stat', module:'M2', nav:'Laboratory {lab} · Rayleigh and Rician fading', title:'Laboratory {lab} · Rayleigh and Rician fading',
  objective:'Change K and the target reliability and read the fade margin for a Rayleigh or Rician link.',
  keywords:'laboratory rayleigh rician k factor margin reliability envelope density outage curve interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Multipath and fading'},
  {t:'title', text:'Laboratory {lab} · Rayleigh and Rician Fading'},
  {t:'lede', text:'Move $K$ and the target. The upper plot is the envelope density; the lower plot is the outage against the margin, with the target marked.'},
  {t:'lab', id:'RF'}
]},

{ id:'m2-code-fade', module:'M2', nav:'Code · Fading', title:'Fading in code',
  objective:'Compute the Rayleigh fade margin, the margin of a Wi-Fi link and the margin with a dominant path.',
  keywords:'code matlab python program run rayleigh rician fade margin reliability k factor link budget',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 2 · Fading in code'},
  {t:'title', text:'Fading in Code'},
  {t:'raw', html:()=>CODEBANK.page('m2-code-fade')}
]},

/* ---------------------------------------------------------------- 2.2 ---- */
{ id:'m2-doppler', module:'M2', nav:'A moving receiver shifts the frequency', title:'A moving receiver shifts the frequency',
  objective:'State the Doppler shift of one path and its largest value.',
  keywords:'doppler shift moving receiver path angle of arrival maximum doppler frequency speed over wavelength f_d cos theta',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler and time variation'},
  {t:'title', text:'A Moving Receiver Shifts the Frequency'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figDopAngle,
      caption:'The shift of one path against its arrival angle $\\theta$. A path from ahead is raised by $f_D$; a path from behind is lowered by $f_D$.'}
  ], right:[
    {t:'note', kind:'def', head:'Doppler shift', html:'A receiver that moves toward a wave meets the crests more often, so the frequency rises. Moving away lowers it. The size of the shift depends on the arrival angle $\\theta_i$ of the path.'},
    {t:'eq', label:'Shift of path i', tex:'f_i=f_D\\cos\\theta_i,\\qquad f_D=\\frac{v}{\\lambda}=\\frac{v\\,f_c}{c}',
      note:'$\\theta_i$ is measured from the direction of motion. $f_D$ is the <b>maximum Doppler shift</b>.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Small against the carrier', html:'A shift of a few hundred hertz is a tiny part of a carrier of $10^9$ Hz. It matters because it changes the phase of every path, one at a time.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A path arrives from the side of the car, at $\\theta=90^{\\circ}$.<div class="nsep"></div>Its Doppler shift is',
        ask:{key:'m2-doppler', choices:['zero','$+f_D$','$-f_D$'], answer:0,
          why:'$\\cos90^{\\circ}=0$. A path at right angles to the motion does not change its length.'}}]}
  ]}
]},

{ id:'m2-doppler-b', module:'M2', nav:'The Doppler shift (derivation)', title:'The Doppler shift (derivation)',
  objective:'Derive the Doppler shift of a path from the change of its length as the receiver moves.',
  keywords:'derivation doppler shift path length change phase derivative instantaneous frequency velocity cosine arrival angle',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler and time variation'},
  {t:'title', text:'The Doppler Shift (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figDopAngle,
      caption:'A path along the motion changes its length fastest. A path at right angles does not change it.'}
  ], right:[
    {t:'eq', label:'Step 1 · Length of the path', tex:'d_i(t)=d_i(0)-v\\,t\\cos\\theta_i',
      note:'A receiver moving at speed $v$ gains $vt\\cos\\theta_i$ on a wave that arrives from angle $\\theta_i$ ahead, so the path gets shorter by that amount.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Phase of the path', tex:'\\begin{aligned}\\varphi_i(t)&=\\frac{2\\pi d_i(t)}{\\lambda}\\\\&=\\frac{2\\pi d_i(0)}{\\lambda}-2\\pi\\frac{v\\cos\\theta_i}{\\lambda}\\,t\\end{aligned}',
        note:'The path delays the carrier by the phase $\\varphi_i=2\\pi d_i/\\lambda$, as in the sum of paths of the last section.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 3 · Frequency of the path', tex:'\\begin{aligned}f_c+f_i&=f_c-\\frac{1}{2\\pi}\\frac{d\\varphi_i}{dt}\\\\&=f_c+\\frac{v\\cos\\theta_i}{\\lambda}\\end{aligned}',
        note:'The received signal carries $e^{j(2\\pi f_ct-\\varphi_i(t))}$, so its frequency is $f_c$ minus the rate of change of $\\varphi_i$ over $2\\pi$. This gives $f_i=f_D\\cos\\theta_i$.'}]}
  ]}
]},

{ id:'m2-doppler-size', module:'M2', nav:'The size of the Doppler shift', title:'The size of the Doppler shift',
  objective:'Read the maximum Doppler shift for walking, driving and train speeds at three carriers.',
  keywords:'doppler shift size walking car train 900 mhz 2 ghz 3.5 ghz speed table km/h maximum doppler',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler and time variation'},
  {t:'title', text:'The Size of the Doppler Shift'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDopSize(),
      caption:'The maximum Doppler shift is proportional to the speed and to the carrier frequency. Each line is one carrier.'}
  ], right:[
    {t:'eq', label:'Maximum shift in Hz', tex:'\\begin{array}{c|ccc}&0.9\\;\\text{GHz}&2\\;\\text{GHz}&3.5\\;\\text{GHz}\\\\\\hline5\\;\\text{km/h}&4.2&9.3&16.2\\\\50\\;\\text{km/h}&41.7&92.6&162\\\\120\\;\\text{km/h}&100&222&389\\\\300\\;\\text{km/h}&250&556&972\\end{array}',
      note:'$f_D=v\\,f_c/c$ with $v$ in m/s. A speed in km/h is divided by $3.6$ first.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Both factors', html:'Doubling the speed or doubling the carrier doubles $f_D$. A fast train on a $3.5$ GHz carrier sees about $1$ kHz.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A car at $50$ km/h moves from a $900$ MHz network to a $3.5$ GHz network.<div class="nsep"></div>$f_D$ grows by a factor of',
        ask:{key:'m2-doppler-size', choices:['$3.9$','$1$','$16$'], answer:0,
          why:'$f_D$ is proportional to $f_c$, and $3.5/0.9=3.89$.'}}]}
  ]}
]},

{ id:'m2-ex-doppler', module:'M2', nav:'Worked example · Doppler shift of a car', title:'Worked example: Doppler shift of a car',
  objective:'Find the maximum Doppler shift of a car at 108 km/h on a 2 GHz carrier.',
  keywords:'worked example doppler shift car 108 km/h 2 ghz wavelength 0.15 m 30 m/s 200 hz',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Worked example'},
  {t:'title', text:'Worked Example: Doppler Shift of a Car'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:()=>figDopSize([108, 200]),
      caption:'The point to find lies on the $2$ GHz line, at $108$ km/h.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'A car drives at $108$ km/h straight toward a base station that transmits at $2$ GHz.<div class="nsep"></div>Find the maximum Doppler shift.',
      ask:{key:'m2-ex-doppler', choices:['$200$ Hz','$20$ Hz','$2$ kHz'], answer:0,
        why:'$108$ km/h is $30$ m/s and $\\lambda=0.15$ m, so $f_D=30/0.15=200$ Hz.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · Speed and wavelength', tex:'\\begin{aligned}v&=\\frac{108}{3.6}=30\\;\\text{m/s}\\\\\\lambda&=\\frac{c}{f_c}=\\frac{3\\times10^8}{2\\times10^9}=0.15\\;\\text{m}\\end{aligned}',
        note:'Divide km/h by $3.6$ to get m/s.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · Maximum shift', tex:'f_D=\\frac{v}{\\lambda}=\\frac{30}{0.15}=200\\;\\text{Hz}',
        note:'The direct path from the base station arrives at $2\\;\\text{GHz}+200\\;\\text{Hz}$. Common error: put $v$ in km/h and get $720$ Hz.'}]}
  ]}
]},

{ id:'m2-spectrum', module:'M2', nav:'One tone becomes a band', title:'One tone becomes a band',
  objective:'Describe the Doppler spectrum of a tone when paths arrive from all directions.',
  keywords:'doppler spectrum u shaped classical uniform scattering band between minus and plus f d unmodulated tone jakes',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler and time variation'},
  {t:'title', text:'One Tone Becomes a Band'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figDopSpec,
      caption:'The power spectrum of a received tone when paths arrive evenly from all directions. It is clipped near its edges, where it rises without limit.'}
  ], right:[
    {t:'note', kind:'def', head:'A band, not a tone', html:'Each path has its own shift between $-f_D$ and $+f_D$. The sum is a band of frequencies around the carrier, not a single line.'},
    {t:'eq', label:'Classical Doppler spectrum', tex:'S(f)=\\frac{1}{\\pi f_D\\sqrt{1-\\big((f-f_c)/f_D\\big)^2}},\\qquad|f-f_c|<f_D',
      note:'Normalised to unit area. The shape assumes paths of equal power arriving evenly from all angles.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Why the edges are high', html:'Many angles near $0$ and near $\\pi$ give almost the same shift, since $\\cos\\theta$ is flat there. Their power piles up at $\\pm f_D$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A car at $50$ km/h on a $900$ MHz network, paths from all directions.<div class="nsep"></div>The received tone occupies a band about',
        ask:{key:'m2-spectrum', choices:['$83$ Hz wide','$42$ Hz wide','$900$ MHz wide'], answer:0,
          why:'$f_D=41.7$ Hz, so the band runs from $-41.7$ to $+41.7$ Hz, a width of $83$ Hz.'}}]}
  ]}
]},

{ id:'m2-spectrum-b', module:'M2', nav:'The Doppler spectrum (derivation)', title:'The Doppler spectrum (derivation)',
  objective:'Derive the classical Doppler spectrum from a uniform distribution of arrival angles.',
  keywords:'derivation doppler spectrum uniform angle change of variable density derivative arcsine unit area integral',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler and time variation'},
  {t:'title', text:'The Doppler Spectrum (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figDopSpec,
      caption:'The power at a frequency is the share of arrival angles that give that shift.'}
  ], right:[
    {t:'eq', label:'Step 1 · Angle to frequency', tex:'f=f_D\\cos\\theta,\\qquad p(\\theta)=\\frac{1}{2\\pi}',
      note:'Here $f$ is the shift away from the carrier. Paths of equal power arrive from all angles $\\theta$ with equal chance, so the power is spread uniformly over $\\theta$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Change of variable', tex:'\\begin{aligned}\\Big|\\frac{df}{d\\theta}\\Big|&=f_D|\\sin\\theta|=f_D\\sqrt{1-(f/f_D)^2}\\\\S(f)&=\\sum_{\\pm\\theta}\\frac{p(\\theta)}{|df/d\\theta|}\\\\&=2\\cdot\\frac{1}{2\\pi}\\cdot\\frac{1}{f_D\\sqrt{1-(f/f_D)^2}}\\end{aligned}',
        note:'Two angles, $\\theta$ and $-\\theta$, give the same frequency, so their densities add.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 3 · Check the area', tex:'\\begin{aligned}\\int_{-f_D}^{f_D}S(f)\\,df&=\\frac{1}{\\pi}\\int_{-1}^{1}\\frac{dx}{\\sqrt{1-x^2}}\\\\&=\\frac{1}{\\pi}\\big[\\arcsin x\\big]_{-1}^{1}\\\\&=1\\end{aligned}',
        note:'With $x=f/f_D$. The spectrum has unit area, so it is the density of the Doppler shift.'}]}
  ]}
]},

{ id:'m2-fadefast', module:'M2', nav:'Faster means more fades', title:'Faster means more fades',
  objective:'Compare the same fading pattern at two Doppler shifts and relate fade rate to f_D.',
  keywords:'fade rate faster more fades 5 hz 50 hz doppler same pattern position times frequency simulated traces',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler and time variation'},
  {t:'title', text:'Faster Means More Fades'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'grid', cols:1, gap:'6px', items:[
      [{t:'fig', frame:true, svg:()=>figFadeFast(5)}],
      [{t:'fig', frame:true, svg:()=>figFadeFast(50), caption:'The same spatial pattern, seen at $5$ Hz and at $50$ Hz. The time axis is stretched by ten.'}]
    ]}
  ], right:[
    {t:'note', kind:'def', head:'Pattern in space, trace in time', html:'The fading pattern depends on position only. The receiver crosses a distance $x=vt$, so in time the pattern is scaled by the speed.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Rate scales with f_D', html:'Ten times the Doppler shift gives, on average, ten times as many fades in each second. The pattern is compressed in time, so its depth does not change.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A fade lasts $20$ ms at $f_D=10$ Hz.<div class="nsep"></div>At $f_D=40$ Hz the same fade lasts',
        ask:{key:'m2-fadefast', choices:['$5$ ms','$20$ ms','$80$ ms'], answer:0,
          why:'The pattern is the same and the speed is four times higher, so each fade passes in a quarter of the time.'}}]}
  ]}
]},

{ id:'m2-autocorr', module:'M2', nav:'Correlation over time', title:'Correlation over time',
  objective:'Read how fast the channel decorrelates from the Bessel function J0(2 pi f_D tau).',
  keywords:'time correlation autocorrelation bessel j0 decorrelation 0.38 first zero 0.22 at 1 over f d channel gain two times apart',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler and time variation'},
  {t:'title', text:'Correlation over Time'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figJ0,
      caption:'The correlation of the channel gain at two times $\\tau$ apart, against $f_D\\tau$. It first reaches zero at $0.38$ and is $0.22$ at $1$.'}
  ], right:[
    {t:'eq', label:'Time correlation', tex:'A(\\tau)=\\bar P\\,J_0(2\\pi f_D\\tau)',
      note:'$A(\\tau)=E[h^*(t)h(t+\\tau)]$ for paths from all directions. $J_0$ is the Bessel function of order zero.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Decorrelation', html:'The gain at two times is uncorrelated when $f_D\\tau\\approx0.4$, a distance of about $0.4\\lambda$. After the first zero it keeps oscillating, with a size of at most $0.40$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A receiver moves $\\lambda/2$.<div class="nsep"></div>The channel gain at the two points is',
        ask:{key:'m2-autocorr', choices:['nearly uncorrelated','almost the same','identical'], answer:0,
          why:'A distance of $\\lambda/2$ is $f_D\\tau=0.5$, past the first zero at $0.38$, where $J_0(2\\pi\\times0.5)=-0.30$.'}}]}
  ]}
]},

{ id:'m2-autocorr-b', module:'M2', nav:'Correlation over time (derivation)', title:'Correlation over time (derivation)',
  objective:'Derive the time correlation J0(2 pi f_D tau) from paths of equal power arriving from all angles.',
  keywords:'derivation autocorrelation bessel j0 uniform arrival angle expectation cross terms vanish phase uniform integral definition',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler and time variation'},
  {t:'title', text:'Correlation over Time (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figJ0,
      caption:'The result of the derivation: the Bessel function $J_0$ of $2\\pi f_D\\tau$.'}
  ], right:[
    {t:'eq', label:'Step 1 · The sum over paths', tex:'\\begin{aligned}h(t)&=\\sum_i\\alpha_ie^{-j\\varphi_i}e^{j2\\pi f_it}\\\\A(\\tau)&=E[h^*(t)\\,h(t+\\tau)]\\\\&=\\sum_iE[\\alpha_i^2]\\,E\\big[e^{j2\\pi f_i\\tau}\\big]\\end{aligned}',
      note:'Terms with $i\\ne k$ vanish because the phases $\\varphi_i$ are independent and uniform. Each path keeps only its own shift $f_i$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Average over angles', tex:'\\begin{aligned}\\frac{A(\\tau)}{\\bar P}&=\\frac{1}{2\\pi}\\int_0^{2\\pi}e^{j2\\pi f_D\\tau\\cos\\theta}\\,d\\theta\\\\&=\\frac{1}{2\\pi}\\int_0^{2\\pi}\\cos(2\\pi f_D\\tau\\cos\\theta)\\,d\\theta\\end{aligned}',
        note:'Paths of equal power from all angles: replace the average over paths by the average over $\\theta$. The sine part integrates to zero by symmetry.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 3 · The Bessel function', tex:'J_0(x)=\\frac{1}{2\\pi}\\int_0^{2\\pi}\\cos(x\\cos\\theta)\\,d\\theta\\quad\\Rightarrow\\quad\\frac{A(\\tau)}{\\bar P}=J_0(2\\pi f_D\\tau)',
        note:'This is the definition of $J_0$. Its first zero is at $x=2.405$, which is $f_D\\tau=2.405/2\\pi=0.38$.'}]}
  ]}
]},

{ id:'m2-coherence', module:'M2', nav:'Coherence time', title:'Coherence time',
  objective:'Define the coherence time as about one over the maximum Doppler shift.',
  keywords:'coherence time t_c one over doppler spread channel stays about the same constants differ correlation level',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler and time variation'},
  {t:'title', text:'Coherence Time'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figJ0,
      caption:'The channel stays correlated for a time of the order of $1/f_D$, marked here as $f_D\\tau=1$.'}
  ], right:[
    {t:'note', kind:'def', head:'Coherence time', html:'The <b>coherence time</b> $T_c$ is the time over which the channel stays about the same. Samples more than $T_c$ apart are nearly independent.'},
    {t:'eq', label:'Coherence time', key:true, tex:'T_c\\approx\\frac{1}{f_D}',
      note:'$f_D$ is the maximum Doppler shift. The Doppler spread of the channel, $B_D\\approx f_D$, and $T_c$ are inverses.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'An order of magnitude', html:'Other constants follow from other correlation levels. The correlation is $0.5$ at $0.24/f_D$ and $0$ at $0.38/f_D$. The rule $T_c\\approx1/f_D$ sets the scale only.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$f_D=80$ Hz.<div class="nsep"></div>Samples that are about independent are spaced',
        ask:{key:'m2-coherence', choices:['$12.5$ ms or more','$1$ ms','$1$ s'], answer:0,
          why:'$T_c\\approx1/80=12.5$ ms.'}}]}
  ]}
]},

{ id:'m2-ex-packet', module:'M2', nav:'Worked example · a packet in a fade', title:'Worked example: a packet in a fade',
  objective:'Compare a 1 ms packet and a 100 ms burst with the coherence time of a car at 50 km/h on 900 MHz.',
  keywords:'worked example packet inside a fade coherence time 50 km/h 900 mhz 41.7 hz 24 ms burst 100 ms',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Worked example'},
  {t:'title', text:'Worked Example: A Packet in a Fade'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPacket,
      caption:'A $1$ ms packet (shaded) on a simulated fading trace. The bracket is the coherence time $T_c$.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'A car drives at $50$ km/h on a $900$ MHz network. Packets last $1$ ms and a streaming burst lasts $100$ ms.<div class="nsep"></div>Compare each with $T_c$.',
      ask:{key:'m2-ex-packet', choices:['packet inside one state, burst across several','both inside one state','both across many states'], answer:0,
        why:'$T_c$ is about $24$ ms. The packet is a small part of it and the burst is about four times longer.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · Doppler shift and coherence time', tex:'\\begin{aligned}f_D&=\\frac{13.9}{0.333}=41.7\\;\\text{Hz}\\\\T_c&\\approx\\frac{1}{41.7}=24\\;\\text{ms}\\end{aligned}',
        note:'$50$ km/h is $13.9$ m/s and $\\lambda=c/f_c=0.333$ m.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · Compare', tex:'\\frac{1\\;\\text{ms}}{24\\;\\text{ms}}=0.04,\\qquad\\frac{100\\;\\text{ms}}{24\\;\\text{ms}}=4.2',
        note:'The packet sees an almost constant channel. The burst sees about four different channel states. Common error: treat the channel as fixed for a whole burst.'}]}
  ]}
]},

{ id:'m2-slowfast', module:'M2', nav:'Slow fading and fast fading', title:'Slow fading and fast fading',
  objective:'Classify a link as slow or fast fading by comparing the symbol time with the coherence time.',
  keywords:'slow fading fast fading symbol time coherence time channel estimate stale pilots block fading classification',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler and time variation'},
  {t:'title', text:'Slow Fading and Fast Fading'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'grid', cols:1, gap:'6px', items:[
      [{t:'fig', frame:true, svg:()=>figSlowFast(0.01, false), caption:'Slow: short symbols (ticks), many per fade.'}],
      [{t:'fig', frame:true, svg:()=>figSlowFast(0.2, true), caption:'Fast: each symbol is longer than $T_c$.'}]
    ]}
  ], right:[
    {t:'note', kind:'def', head:'By symbol time', html:'A link has <b>slow fading</b> when the symbol time $T_s$ is much shorter than $T_c$, and <b>fast fading</b> when $T_s$ is longer than $T_c$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Stale estimates', html:'In slow fading the channel is nearly constant over many symbols, so a channel estimate stays valid for about $T_c$. In fast fading it is out of date within one symbol.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$T_c=24$ ms and the symbol time is $4\\;\\mu$s.<div class="nsep"></div>The fading is',
        ask:{key:'m2-slowfast', choices:['slow','fast','neither'], answer:0,
          why:'$4\\;\\mu\\text{s}\\ll24$ ms, so thousands of symbols share one channel state.'}}]}
  ]}
]},

REAL_DOPPLER,

{ id:'m2-lab-fading', module:'M2', nav:'Laboratory {lab} · A fading trace', title:'Laboratory {lab} · A fading trace',
  objective:'Change the time, the speed and the carrier and watch the arrows, their sum and the fading trace.',
  keywords:'laboratory fading trace receiver speed carrier frequency doppler coherence time arrows sum power time interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler and time variation'},
  {t:'title', text:'Laboratory {lab} · A Fading Trace'},
  {t:'lede', text:'Twelve paths add at a moving receiver. Move the time to turn the arrows; change the speed or the carrier to change $f_D$ and the fade rate.'},
  {t:'lab', id:'FD'}
]},

{ id:'m2-code-doppler', module:'M2', nav:'Code · Doppler', title:'Doppler in code',
  objective:'Compute the Doppler shift and the coherence time, and see how fast the channel decorrelates.',
  keywords:'code matlab python program run doppler shift speed coherence time packet correlation bessel',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 2 · Doppler in code'},
  {t:'title', text:'Doppler in Code'},
  {t:'raw', html:()=>CODEBANK.page('m2-code-doppler')}
]},

/* ---------------------------------------------------------------- 2.3 ---- */
{ id:'m2-echo', module:'M2', nav:'Echoes arrive late', title:'Echoes arrive late',
  objective:'Relate the extra length of a route to the delay of its echo and write the impulse response.',
  keywords:'echo delay impulse response extra path length 300 m one microsecond speed of light multipath time spread',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'Echoes Arrive Late'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figEchoes,
      caption:'The impulse response of a street link: a direct path and two echoes. A route $300$ m longer arrives $1\\;\\mu$s later.'}
  ], right:[
    {t:'note', kind:'def', head:'Impulse response', html:'A short pulse sent through the channel comes back as a train of copies. The copies, with their delays and amplitudes, form the <b>impulse response</b> $c(\\tau)$.'},
    {t:'eq', label:'Delay and impulse response', tex:'\\tau_i=\\frac{d_i}{c},\\qquad c(\\tau)=\\sum_i\\alpha_ie^{-j\\varphi_i}\\,\\delta(\\tau-\\tau_i)',
      note:'$d_i$ is the length of route $i$ and $c$ the speed of light. A route longer by $\\Delta d$ arrives later by $\\Delta d/c$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'The rule of thumb', html:'Light covers $300$ m in $1\\;\\mu$s, or $0.3$ m in $1$ ns. A reflection from a wall $15$ m away adds tens of nanoseconds.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'An echo travels $150$ m farther than the direct path.<div class="nsep"></div>It arrives later by',
        ask:{key:'m2-echo', choices:['$0.5\\;\\mu$s','$5\\;\\mu$s','$50$ ns'], answer:0,
          why:'$150/(3\\times10^8)=0.5\\times10^{-6}$ s.'}}]}
  ]}
]},

{ id:'m2-pdp', module:'M2', nav:'The power delay profile', title:'The power delay profile',
  objective:'Define the power delay profile, the mean delay and the RMS delay spread of a set of echoes.',
  keywords:'power delay profile mean delay rms delay spread sigma tau weighted by power not first to last echo definition',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'The Power Delay Profile'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPdp,
      caption:'A profile of three echoes. The dashed line is the mean delay $\\mu_\\tau$ and the bracket is one $\\sigma_\\tau$ on each side.'}
  ], right:[
    {t:'note', kind:'def', head:'Profile', html:'The <b>power delay profile</b> gives the average power $P_i$ of the echo at each delay $\\tau_i$. Weak echoes count for little.'},
    {t:'eq', label:'Mean delay and RMS delay spread', tex:'\\mu_\\tau=\\frac{\\sum_iP_i\\tau_i}{\\sum_iP_i},\\qquad\\sigma_\\tau=\\sqrt{\\frac{\\sum_iP_i(\\tau_i-\\mu_\\tau)^2}{\\sum_iP_i}}',
      note:'$\\sigma_\\tau$ is the <b>RMS delay spread</b>: the spread of the delays about their power-weighted mean.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'err', head:'Common error', html:'Taking the time from the first to the last echo as the delay spread. A weak late echo moves $\\sigma_\\tau$ only a little.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Two echoes of equal power, at $0$ and at $2\\;\\mu$s.<div class="nsep"></div>The RMS delay spread is',
        ask:{key:'m2-pdp', choices:['$1\\;\\mu$s','$2\\;\\mu$s','$0.5\\;\\mu$s'], answer:0,
          why:'The mean delay is $1\\;\\mu$s, and each echo is $1\\;\\mu$s from it, so $\\sigma_\\tau=1\\;\\mu$s.'}}]}
  ]}
]},

{ id:'m2-pdp-b', module:'M2', nav:'The exponential profile (derivation)', title:'The exponential profile (derivation)',
  objective:'Find the mean delay and RMS delay spread of an exponential power delay profile.',
  keywords:'derivation exponential power delay profile mean delay equals rms delay spread second moment integration by parts gamma function',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'The Exponential Profile (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figExpPdp,
      caption:'An exponential profile with decay constant $\\bar T$. Its mean delay and its RMS delay spread are both $\\bar T$.'}
  ], right:[
    {t:'eq', label:'Step 1 · Mean delay', tex:'\\begin{aligned}\\mu_\\tau&=\\int_0^\\infty\\tau\\,\\frac{1}{\\bar T}e^{-\\tau/\\bar T}d\\tau\\\\&=\\bar T\\int_0^\\infty u\\,e^{-u}du\\\\&=\\bar T\\big(\\big[-ue^{-u}\\big]_0^\\infty+\\int_0^\\infty e^{-u}du\\big)=\\bar T\\end{aligned}',
      note:'The profile $A(\\tau)=e^{-\\tau/\\bar T}/\\bar T$ has unit area. Put $u=\\tau/\\bar T$ and integrate by parts.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Second moment', tex:'\\begin{aligned}E[\\tau^2]&=\\bar T^2\\int_0^\\infty u^2e^{-u}du\\\\&=\\bar T^2\\big(\\big[-u^2e^{-u}\\big]_0^\\infty+2\\int_0^\\infty ue^{-u}du\\big)=2\\bar T^2\\end{aligned}',
        note:'Integrate by parts once more. The last integral is the one of Step 1, equal to $1$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 3 · RMS delay spread', tex:'\\begin{aligned}\\sigma_\\tau^2&=E[\\tau^2]-\\mu_\\tau^2\\\\&=2\\bar T^2-\\bar T^2=\\bar T^2\\\\\\sigma_\\tau&=\\bar T\\end{aligned}',
        note:'For this profile the mean delay and the RMS delay spread are equal.'}]}
  ]}
]},

{ id:'m2-typical', module:'M2', nav:'Typical delay spreads', title:'Typical delay spreads',
  objective:'Name the usual range of the RMS delay spread indoors, in urban microcells and in rural macrocells.',
  keywords:'typical delay spread indoor 10 to 1000 ns urban microcell 1 to 10 microseconds rural macrocell 10 to 100 microseconds',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'Typical Delay Spreads'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figTypical,
      caption:'Usual ranges of the RMS delay spread, on a logarithmic axis.'}
  ], right:[
    {t:'note', kind:'def', head:'By environment', html:'Indoors the delay spread is $10$ to $1000$ ns. In urban microcells it is $1$ to $10\\;\\mu$s. In rural macrocells it is $10$ to $100\\;\\mu$s.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Wide ranges', html:'Each range covers one or two decades. The value for a given link depends on the buildings and the distance, so it is measured or taken from a standard model.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'Echoes from distant hills and large buildings travel several kilometres.<div class="nsep"></div>This environment has the',
        ask:{key:'m2-typical', choices:['longest delay spread','shortest delay spread','no delay spread'], answer:0,
          why:'A route that is $3$ km longer arrives $10\\;\\mu$s later.'}}]}
  ]}
]},

{ id:'m2-filter', module:'M2', nav:'The channel as a filter', title:'The channel as a filter',
  objective:'See that a direct path plus one echo gives a frequency response with peaks and notches.',
  keywords:'channel as a filter two path echo frequency response notches peaks delay notch spacing one over tau',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'The Channel as a Filter'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFilter,
      caption:'Gain of a direct path plus an echo of $0.8$ times its amplitude. The $1\\;\\mu$s echo gives notches $1$ MHz apart, the $0.2\\;\\mu$s echo $5$ MHz apart.'}
  ], right:[
    {t:'note', kind:'def', head:'Echoes filter the signal', html:'A direct path plus one echo adds two copies of the signal with a delay between them. Some frequencies add up and others cancel, so the gain has peaks and <b>notches</b>.'},
    {t:'eq', label:'Two-path response', tex:'H(f)=1+a\\,e^{-j2\\pi f\\tau}',
      note:'The echo has amplitude $a$ times that of the direct path and delay $\\tau$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Longer delay, closer notches', html:'The notches are $1/\\tau$ apart. An echo ten times later packs the notches ten times closer.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'The echo delay is $0.5\\;\\mu$s.<div class="nsep"></div>The notches are spaced',
        ask:{key:'m2-filter', choices:['$2$ MHz','$0.5$ MHz','$5$ MHz'], answer:0,
          why:'$1/\\tau=1/(0.5\\times10^{-6})=2$ MHz.'}}]}
  ]}
]},

{ id:'m2-filter-b', module:'M2', nav:'The two-path response (derivation)', title:'The two-path response (derivation)',
  objective:'Derive the gain of a direct path plus one echo and the depth and spacing of its notches.',
  keywords:'derivation two path frequency response magnitude squared cosine peaks notches depth 1 plus a squared 2a cos fourier transform impulse response',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'The Two-Path Response (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFilter,
      caption:'Peaks and notches alternate every $1/(2\\tau)$. The notches are at $f\\tau=k+\\tfrac12$.'}
  ], right:[
    {t:'eq', label:'Step 1 · Transform of the impulse response', tex:'\\begin{aligned}c(t)&=\\delta(t)+a\\,\\delta(t-\\tau)\\\\H(f)&=\\int c(t)\\,e^{-j2\\pi ft}dt\\\\&=1+a\\,e^{-j2\\pi f\\tau}\\end{aligned}',
      note:'The channel response is the Fourier transform of its impulse response. Each delta gives one term.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Gain', tex:'\\begin{aligned}|H|^2&=(1+ae^{-j\\theta})(1+ae^{j\\theta})\\\\&=1+a^2+a(e^{j\\theta}+e^{-j\\theta})\\\\&=1+a^2+2a\\cos\\theta,\\quad\\theta=2\\pi f\\tau\\end{aligned}',
        note:'Multiply $H$ by its complex conjugate.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 3 · Peaks and notches', tex:'\\begin{aligned}\\max|H|&=1+a\\quad(f\\tau=k)\\\\\\min|H|&=|1-a|\\quad(f\\tau=k+\\tfrac12)\\\\\\Delta f&=1/\\tau\\end{aligned}',
        note:'For $a=0.8$ the peak is $+5.1$ dB and the notch $-14.0$ dB against the direct path alone: $19.1$ dB apart.'}]}
  ]}
]},

{ id:'m2-bc', module:'M2', nav:'Coherence bandwidth', title:'Coherence bandwidth',
  objective:'Define the coherence bandwidth as about one over the RMS delay spread.',
  keywords:'coherence bandwidth b_c one over rms delay spread frequencies fade together correlation frequency approximation',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'Coherence Bandwidth'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCorrF,
      caption:'Correlation of the channel at two frequencies $\\Delta f$ apart, for an exponential profile. It has fallen well below $1$ at $\\Delta f=1/\\sigma_\\tau$.'}
  ], right:[
    {t:'note', kind:'def', head:'Coherence bandwidth', html:'The <b>coherence bandwidth</b> $B_c$ is the frequency separation over which the channel gains stay strongly correlated. Much closer frequencies fade together, and well beyond it the correlation is small.'},
    {t:'eq', label:'Coherence bandwidth', key:true, tex:'B_c\\approx\\frac{1}{\\sigma_\\tau}',
      note:'$\\sigma_\\tau$ is the RMS delay spread. This is an approximation, not a sharp limit.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Inverse of time', html:'A wide spread in delay means a narrow band of frequencies that fade together. Time width and frequency width trade off.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'$\\sigma_\\tau=0.5\\;\\mu$s.<div class="nsep"></div>The coherence bandwidth is about',
        ask:{key:'m2-bc', choices:['$2$ MHz','$0.5$ MHz','$20$ MHz'], answer:0,
          why:'$1/(0.5\\times10^{-6})=2\\times10^{6}$ Hz.'}}]}
  ]}
]},

{ id:'m2-bc-b', module:'M2', nav:'Coherence bandwidth (derivation)', title:'Coherence bandwidth (derivation)',
  objective:'Derive the frequency correlation of an exponential profile as the Fourier transform of the profile.',
  keywords:'derivation frequency correlation fourier transform of power delay profile exponential 1 over 1 plus j 2 pi delta f t magnitude 0.5 at 0.28',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'Coherence Bandwidth (Derivation)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figCorrF,
      caption:'The magnitude of the frequency correlation falls as the delay spread grows. Here $\\Delta f\\,\\sigma_\\tau=0.28$ gives $0.5$.'}
  ], right:[
    {t:'eq', label:'Step 1 · Correlation and profile', tex:'A_C(\\Delta f)=\\int_0^\\infty A(\\tau)\\,e^{-j2\\pi\\Delta f\\tau}d\\tau',
      note:'$A_C(\\Delta f)=E[H^*(f)H(f+\\Delta f)]$ for a profile of unit area. Echoes with different delays are uncorrelated, so their cross terms vanish. It is the Fourier transform of the power delay profile.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 2 · Exponential profile', tex:'\\begin{aligned}A_C(\\Delta f)&=\\frac{1}{\\bar T}\\int_0^\\infty e^{-\\tau(1/\\bar T+j2\\pi\\Delta f)}d\\tau\\\\&=\\frac{1}{1+j2\\pi\\Delta f\\,\\bar T}\\end{aligned}',
        note:'The integral of $e^{-s\\tau}$ over $\\tau\\ge0$ is $1/s$, with $s=1/\\bar T+j2\\pi\\Delta f$. Here $\\bar T=\\sigma_\\tau$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 3 · Magnitude', tex:'\\begin{aligned}|A_C|&=\\frac{1}{\\sqrt{1+(2\\pi\\Delta f\\,\\sigma_\\tau)^2}}\\\\|A_C|=\\tfrac12&\\;\\Rightarrow\\;\\Delta f=\\frac{\\sqrt3}{2\\pi\\sigma_\\tau}=\\frac{0.28}{\\sigma_\\tau}\\end{aligned}',
        note:'The constant depends on the profile and on the correlation level. The rule $B_c\\approx1/\\sigma_\\tau$ gives the scale.'}]}
  ]}
]},

{ id:'m2-ex-pdp', module:'M2', nav:'Worked example · delay spread (1/2)', title:'Worked example: delay spread (1/2)',
  objective:'Find the mean delay of a three-path profile from its weights.',
  keywords:'worked example rms delay spread three paths 0 db 0 us -3 db 0.8 us -6 db 2.65 us weights mean delay 0.609',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Worked example'},
  {t:'title', text:'Worked Example: Delay Spread (1/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPdp,
      caption:'The profile of the example: $0$ dB at $0$, $-3$ dB at $0.8\\;\\mu$s and $-6$ dB at $2.65\\;\\mu$s.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'A channel has three paths: $0$ dB at $0$, $-3$ dB at $0.8\\;\\mu$s and $-6$ dB at $2.65\\;\\mu$s.<div class="nsep"></div>Find the mean delay, the RMS delay spread and the coherence bandwidth.',
      ask:{key:'m2-ex-pdp', choices:['$\\sigma_\\tau\\approx0.9\\;\\mu$s, $B_c\\approx1.1$ MHz','$\\sigma_\\tau\\approx2.65\\;\\mu$s, $B_c\\approx0.4$ MHz','$\\sigma_\\tau\\approx0.3\\;\\mu$s, $B_c\\approx3$ MHz'], answer:0,
        why:'Most of the power is in the first two paths, at $0$ and $0.8\\;\\mu$s, so the spread is a little under $1\\;\\mu$s.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · Weights', tex:'\\begin{aligned}P&=\\big(1,\\;10^{-0.3},\\;10^{-0.6}\\big)=(1,\\;0.501,\\;0.251)\\\\p_i&=\\frac{P_i}{\\sum P}=\\frac{P_i}{1.752}=(0.571,\\;0.286,\\;0.143)\\end{aligned}',
        note:'Convert the dB values to powers, then divide by their sum so that the weights add to $1$.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · Mean delay', tex:'\\begin{aligned}\\mu_\\tau&=\\sum_ip_i\\tau_i\\\\&=0.571\\times0+0.286\\times0.8+0.143\\times2.65\\\\&=0.609\\;\\mu\\text{s}\\end{aligned}',
        note:'The mean delay is the weighted average of the three delays. The products use the unrounded weights.'}]}
  ]}
]},

{ id:'m2-ex-pdp-b', module:'M2', nav:'Worked example · delay spread (2/2)', title:'Worked example: delay spread (2/2)',
  objective:'Find the RMS delay spread and coherence bandwidth of the profile and judge two carrier pairs.',
  keywords:'worked example rms delay spread 0.905 microseconds coherence bandwidth 1.1 mhz carriers 50 khz 2 mhz correlation 0.96 0.30',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Worked example'},
  {t:'title', text:'Worked Example: Delay Spread (2/2)'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figPdp,
      caption:'The spread $\\sigma_\\tau=0.905\\;\\mu$s is about a third of the time to the last echo.'}
  ], right:[
    {t:'eq', label:'Step 3 · RMS delay spread', tex:'\\begin{aligned}E[\\tau^2]&=0.286\\times0.8^2+0.143\\times2.65^2=1.190\\\\\\sigma_\\tau^2&=1.190-0.609^2=0.819\\\\\\sigma_\\tau&=0.905\\;\\mu\\text{s}\\end{aligned}',
      note:'The variance is the mean of $\\tau^2$ minus the square of the mean. The products use the unrounded weights. $\\tau^2$ is in $\\mu\\text{s}^2$.'},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 4 · Coherence bandwidth', tex:'B_c\\approx\\frac{1}{\\sigma_\\tau}=\\frac{1}{0.905\\;\\mu\\text{s}}=1.1\\;\\text{MHz}',
        note:'Two carriers $50$ kHz apart are far inside $B_c$ and fade together; the correlation is $0.96$. Two carriers $2$ MHz apart are outside it; the correlation is $0.30$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'err', head:'Common error', html:'Using the last echo delay, $2.65\\;\\mu$s, as $\\sigma_\\tau$. That gives $B_c=0.38$ MHz, about three times too small.'}]}
  ]}
]},

{ id:'m2-flat-f', module:'M2', nav:'Flat or selective: frequency view', title:'Flat or selective: frequency view',
  objective:'Compare the signal bandwidth with the coherence bandwidth to decide whether the fading is flat or frequency selective.',
  keywords:'flat fading frequency selective fading signal bandwidth coherence bandwidth narrow wide notches rule one fifth five times',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'Flat or Selective: Frequency View'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFlatF,
      caption:'The response of the three-path channel with a narrow band ($0.2$ MHz, dark, response within about $2$ dB) and a wide band ($6$ MHz, shaded) on top of it.'}
  ], right:[
    {t:'note', kind:'def', head:'Two cases', html:'A signal much narrower than $B_c$ sits in one smooth part of the response: <b>flat fading</b>. A signal much wider than $B_c$ covers several notches: <b>frequency-selective fading</b>.'},
    {t:'eq', label:'Course rule', tex:'\\frac{B}{B_c}\\le0.2\\;\\Rightarrow\\;\\text{flat},\\qquad\\frac{B}{B_c}\\ge5\\;\\Rightarrow\\;\\text{selective}',
      note:'Between the two the channel is borderline. These limits are a rule of thumb, not exact values.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Flat means one gain', html:'In flat fading every frequency of the signal sees almost the same gain. The channel is then one complex number $h$.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A $20$ MHz signal in a channel with $B_c=1$ MHz.<div class="nsep"></div>The fading is',
        ask:{key:'m2-flat-f', choices:['frequency selective','flat','borderline'], answer:0,
          why:'$B/B_c=20\\ge5$.'}}]}
  ]}
]},

{ id:'m2-flat-t', module:'M2', nav:'Flat or selective: time view', title:'Flat or selective: time view',
  objective:'Relate the symbol time and the delay spread and recognise intersymbol interference.',
  keywords:'time view intersymbol interference isi symbol time delay spread echoes land on next symbol 10 sigma rule symbol rate',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'Flat or Selective: Time View'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'grid', cols:1, gap:'6px', items:[
      [{t:'fig', frame:true, svg:()=>figIsi(1, [0, 0.1], [1, 0.4], false), caption:'Long symbols, short echo: the edges blur and the symbols stay apart.'}],
      [{t:'fig', frame:true, svg:()=>figIsi(0.25, [0, 0.4, 0.7], [1, 0.5, 0.4], true), caption:'Short symbols: echoes land on later symbols.'}]
    ]}
  ], right:[
    {t:'note', kind:'def', head:'Echoes of one symbol', html:'The echoes of a symbol arrive up to a few $\\sigma_\\tau$ late. When the symbol time $T_s$ is not much longer than that, they land on the next symbols: <b>intersymbol interference</b> (ISI).'},
    {t:'eq', label:'Symbol time against delay spread', tex:'B\\approx\\frac{1}{T_s}\\quad\\Rightarrow\\quad\\text{flat}\\iff T_s\\gtrsim5\\,\\sigma_\\tau',
      note:'The same condition as in the frequency view. A stricter rule of thumb for negligible ISI is $T_s>10\\,\\sigma_\\tau$.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'Symbol rate limit', html:'With $T_s>10\\sigma_\\tau$ the symbol rate is $R_s<0.1/\\sigma_\\tau$. For $\\sigma_\\tau=300$ ns that is $333$ ksymbol/s, far below the rates of modern systems.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A link has $T_s=5\\;\\mu$s and $\\sigma_\\tau=1\\;\\mu$s.<div class="nsep"></div>The ISI is',
        ask:{key:'m2-flat-t', choices:['small: the channel is flat','large: the channel is selective','zero'], answer:0,
          why:'$T_s=5\\sigma_\\tau$, which meets the flat condition $T_s\\gtrsim5\\sigma_\\tau$.'}}]}
  ]}
]},

{ id:'m2-ex-systems', module:'M2', nav:'Worked example · which systems see which channel', title:'Worked example: which systems see which channel',
  objective:'Classify three systems as flat, borderline or selective in an office and on a city street.',
  keywords:'worked example gsm 200 khz 5 mhz 20 mhz lte wi-fi office 50 ns city street 1 microsecond coherence bandwidth verdict',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Worked example'},
  {t:'title', text:'Worked Example: Which Systems See Which Channel'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figSystems,
      caption:'$B/B_c$ for three systems in an office (blue) and on a street (violet). Below the lower dashed line the channel is flat, above the upper one it is selective.'}
  ], right:[
    {t:'note', kind:'def', head:'Given', html:'Systems of $200$ kHz, $5$ MHz and $20$ MHz work in an office with $\\sigma_\\tau=50$ ns and on a city street with $\\sigma_\\tau=1\\;\\mu$s.<div class="nsep"></div>Classify each case.',
      ask:{key:'m2-ex-systems', choices:['the $20$ MHz system is selective on the street','all six cases are flat','the $200$ kHz system is selective in the office'], answer:0,
        why:'On the street $B_c=1$ MHz, and $20$ MHz is twenty times that.'}},
    {t:'reveal', at:1, items:[
      {t:'eq', label:'Step 1 · Coherence bandwidths', tex:'\\begin{aligned}B_c^{\\text{office}}&=\\frac{1}{50\\;\\text{ns}}=20\\;\\text{MHz}\\\\B_c^{\\text{street}}&=\\frac{1}{1\\;\\mu\\text{s}}=1\\;\\text{MHz}\\end{aligned}',
        note:'$B_c\\approx1/\\sigma_\\tau$ in each place.'}]},
    {t:'reveal', at:2, items:[
      {t:'eq', label:'Step 2 · Ratios and verdicts', tex:'\\begin{array}{c|ccc}B/B_c&0.2\\;\\text{MHz}&5\\;\\text{MHz}&20\\;\\text{MHz}\\\\\\hline\\text{office}&0.01\\;\\text{flat}&0.25\\;\\text{border.}&1\\;\\text{border.}\\\\\\text{street}&0.2\\;\\text{flat}&5\\;\\text{select.}&20\\;\\text{select.}\\end{array}',
        note:'Apply the course rule: flat up to $0.2$, selective from $5$. The $200$ kHz system sits on the flat limit in the street. Common error: judge a system alone; the same system is flat in one place and selective in another.'}]}
  ]}
]},

{ id:'m2-four', module:'M2', nav:'Four kinds of channel', title:'Four kinds of channel',
  objective:'Combine the time test and the frequency test into four kinds of channel and place a link in one.',
  keywords:'four kinds of channel slow fast flat selective symbol time coherence time bandwidth coherence bandwidth time variation selective channel moves',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'Four Kinds of Channel'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFour,
      caption:'Time asks whether $T_s$ is short against $T_c$. Frequency asks whether $B$ is small against $B_c$. The two questions are independent.'}
  ], right:[
    {t:'note', kind:'def', head:'Two separate tests', html:'Doppler spread decides slow or fast. Delay spread decides flat or selective. A link can be slow and selective, or fast and flat.'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'warn', head:'A selective channel also moves', html:'The notches of a selective channel shift in frequency after about $T_c$, so an equalizer must follow them. Chapter 4 treats the remedies.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A Bluetooth link in a room has $B=1$ MHz and $\\sigma_\\tau=30$ ns. A walker gives $f_D=8$ Hz and the symbol time is $1\\;\\mu$s.<div class="nsep"></div>The channel is',
        ask:{key:'m2-four', choices:['slow and flat','fast and flat','slow and selective'], answer:0,
          why:'$B_c=33$ MHz, so $B/B_c=0.03$: flat. $T_c\\approx125$ ms, far longer than $1\\;\\mu$s: slow.'}}]}
  ]}
]},

REAL_DELAY,

{ id:'m2-lab-delay', module:'M2', nav:'Laboratory {lab} · Delay spread and notches', title:'Laboratory {lab} · Delay spread and notches',
  objective:'Change the echo delay, the echo strength and the signal bandwidth and watch the notches and the verdict.',
  keywords:'laboratory delay spread notches echo delay strength signal bandwidth coherence bandwidth flat selective verdict interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread and frequency selectivity'},
  {t:'title', text:'Laboratory {lab} · Delay Spread and Notches'},
  {t:'lede', text:'A direct path and one echo make a channel with notches. Move the delay and the strength, then widen the signal band and read the verdict.'},
  {t:'lab', id:'DS'}
]},

{ id:'m2-code-delay', module:'M2', nav:'Code · Delay spread', title:'Delay spread in code',
  objective:'Compute the RMS delay spread and the coherence bandwidth, and classify flat and selective channels.',
  keywords:'code matlab python program run delay spread power delay profile coherence bandwidth flat selective frequency response',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 2 · Delay spread in code'},
  {t:'title', text:'Delay Spread in Code'},
  {t:'raw', html:()=>CODEBANK.page('m2-code-delay')}
]},

/* ---------------------------------------------------------------- 2.4 ---- */
{ id:'m2-chain', module:'M2', nav:'From fading to channel types', title:'From fading to channel types',
  objective:'Follow the chapter from the sum of paths to the four kinds of channel.',
  keywords:'summary chapter fading rayleigh rician doppler coherence time delay spread coherence bandwidth four channel types',
  slide:true, steps:2, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Summary'},
  {t:'title', text:'From Fading to Channel Types'},
  {t:'cols', ratio:'c-5-7', fill:true, left:[
    {t:'fig', frame:true, grow:true, svg:figFour,
      caption:'The chapter in one picture: motion sets the time behaviour and echoes set the frequency behaviour.'}
  ], right:[
    {t:'note', kind:'def', head:'The steps of the chapter', html:'<ol class="steps"><li>Paths add: $h=\\sum_i\\alpha_ie^{-j\\varphi_i}$.</li><li>No strong path: Rayleigh. One strong path: Rician with $K$.</li><li>Motion: $f_D=v/\\lambda$ and $T_c\\approx1/f_D$.</li><li>Echoes: $\\sigma_\\tau$ and $B_c\\approx1/\\sigma_\\tau$.</li></ol>'},
    {t:'reveal', at:1, items:[
      {t:'note', kind:'ok', head:'The thread', html:'Chapter 1 fixed the mean power. This chapter adds the fast variation around it. Chapter 3 measures its cost in error rate and removes it with diversity.'}]},
    {t:'reveal', at:2, items:[
      {t:'note', kind:'def', head:'Given', html:'A link is fast in time and flat in frequency.<div class="nsep"></div>Its symbol time compared with $T_c$ and its bandwidth compared with $B_c$ are',
        ask:{key:'m2-chain', choices:['$T_s>T_c$ and $B<B_c$','$T_s<T_c$ and $B<B_c$','$T_s>T_c$ and $B>B_c$'], answer:0,
          why:'Fast means a symbol longer than $T_c$. Flat means a bandwidth below $B_c$.'}}]}
  ]}
]},

{ id:'m2-quick', module:'M2', nav:'Quick check', title:'Quick check',
  objective:'Check the chapter ideas with six short predictions.',
  keywords:'quick check predict rayleigh margin k factor doppler coherence time coherence bandwidth flat selective',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Quick check'},
  {t:'title', text:'Quick Check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [{t:'note', kind:'def', head:'Rayleigh margin', html:'A Rayleigh link must hold $99\\%$ of the time. The margin is about',
      ask:{key:'m2-qc0', choices:['$20$ dB','$10$ dB','$30$ dB'], answer:0,
        why:'$-10\\log_{10}(-\\ln0.99)=19.98$ dB.'}}],
    [{t:'note', kind:'def', head:'The K factor', html:'$K=0$ means',
      ask:{key:'m2-qc1', choices:['Rayleigh fading','no fading','a pure line of sight'], answer:0,
        why:'No strong path: the envelope is Rayleigh.'}}],
    [{t:'note', kind:'def', head:'Doppler', html:'A car at $108$ km/h on $2$ GHz has a maximum Doppler shift of',
      ask:{key:'m2-qc2', choices:['$200$ Hz','$20$ Hz','$2$ kHz'], answer:0,
        why:'$30/0.15=200$ Hz.'}}],
    [{t:'note', kind:'def', head:'Coherence time', html:'With $f_D=100$ Hz the coherence time is about',
      ask:{key:'m2-qc3', choices:['$10$ ms','$100$ ms','$1$ ms'], answer:0,
        why:'$T_c\\approx1/f_D=10$ ms.'}}],
    [{t:'note', kind:'def', head:'Coherence bandwidth', html:'With $\\sigma_\\tau=0.5\\;\\mu$s the coherence bandwidth is about',
      ask:{key:'m2-qc4', choices:['$2$ MHz','$0.5$ MHz','$20$ MHz'], answer:0,
        why:'$1/(0.5\\;\\mu\\text{s})=2$ MHz.'}}],
    [{t:'note', kind:'def', head:'Frequency selectivity', html:'A $20$ MHz signal meets $B_c=1$ MHz. The fading is',
      ask:{key:'m2-qc5', choices:['frequency selective','flat','borderline'], answer:0,
        why:'$B/B_c=20\\ge5$.'}}]
  ]}
]},

{ id:'m2-synth', module:'M2', nav:'Summary', title:'Chapter 2 summary',
  objective:'Collect the results this chapter contributes to the rest of the course.',
  keywords:'summary fading sum of paths rayleigh rician k factor doppler coherence time delay spread coherence bandwidth four channel kinds recall',
  dark:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Summary'},
  {t:'title', text:'Chapter 2 summary'},
  {t:'raw', html:()=>RECALL.deck('m2', [
    {q:'What is the narrowband channel?', glyph:G2.fade,
     a:'One complex gain $h=\\sum_i\\alpha_ie^{-j\\varphi_i}$, valid when every delay is much smaller than $1/B$.'},
    {q:'What is Rayleigh fading?', glyph:G2.ray,
     a:'No strong path: $h$ has Gaussian parts, the envelope is Rayleigh and the power is exponential. $P_{\\text{out}}=1-e^{-10^{-M/10}}$, so $99\\%$ needs $M=20$ dB.'},
    {q:'What is Rician fading?', glyph:G2.ric,
     a:'One strong path of power $s^2$ plus scattered power $2\\sigma^2$, with $K=s^2/2\\sigma^2$. $K=0$ is Rayleigh; a larger $K$ gives shallower fades.'},
    {q:'What is the Doppler shift?', glyph:G2.dopp,
     a:'$f_i=f_D\\cos\\theta_i$ with $f_D=v/\\lambda$. From all directions the spectrum is U-shaped between $\\pm f_D$.'},
    {q:'What is the coherence time?', glyph:G2.tc,
     a:'$T_c\\approx1/f_D$. The gain correlation is $J_0(2\\pi f_D\\tau)$, first zero at $f_D\\tau=0.38$.'},
    {q:'What is the RMS delay spread?', glyph:G2.pdp,
     a:'$\\sigma_\\tau$ is the power-weighted spread of the echo delays about their mean. Typical values: $10$ to $1000$ ns indoors, $1$ to $10\\;\\mu$s in urban microcells.'},
    {q:'What does a two-path channel do?', glyph:G2.sig,
     a:'$|H|^2=1+a^2+2a\\cos(2\\pi f\\tau)$: peaks and notches spaced $1/\\tau$ apart.'},
    {q:'What is the coherence bandwidth?', glyph:G2.bc,
     a:'$B_c\\approx1/\\sigma_\\tau$. Flat if $B/B_c\\le0.2$, selective if $B/B_c\\ge5$.'},
    {q:'What are the four kinds of channel?', glyph:G2.four,
     a:'Slow or fast ($T_s$ against $T_c$), flat or selective ($B$ against $B_c$). The two tests are independent.'}
  ], {cols:3})},
  {t:'reveal', at:1, items:[
    {t:'note', kind:'ok', head:'Method', html:'<span style="color:var(--graphite)">Size a link with the mean power from Chapter 1 and a fade margin from this chapter. Then compare the symbol time and the bandwidth with $T_c$ and $B_c$ to see what Chapter 3 and Chapter 4 must deal with.</span>'}]}
]}

];

/* the glossary entries this chapter introduces */
Object.assign(CONTENT.GLOSS, {
  hc:{ s:'h', d:'Complex gain of a narrowband channel, $h=\\sum_i\\alpha_ie^{-j\\varphi_i}$: one number that scales the signal.', go:'m2-paths-b' },
  Pbar:{ s:'\\bar P', d:'Mean received power over a few wavelengths, the value of Chapter 1. The fading varies around it.', go:'m2-rayleigh' },
  Kf:{ s:'K', d:'Rician factor: power of the strong path over the power of all the other paths, $K=s^2/2\\sigma^2$, quoted in dB. $K=0$ is Rayleigh fading.', go:'m2-rician' },
  fD:{ s:'f_D', d:'Maximum Doppler shift, $f_D=v/\\lambda$, in Hz.', go:'m2-doppler' },
  Tc:{ s:'T_c', d:'Coherence time, about $1/f_D$: the time over which the channel stays about the same.', go:'m2-coherence' },
  sgt:{ s:'\\sigma_\\tau', d:'RMS delay spread: the power-weighted spread of the echo delays about their mean.', go:'m2-pdp' },
  Bc:{ s:'B_c', d:'Coherence bandwidth, about $1/\\sigma_\\tau$: frequencies closer than this fade together.', go:'m2-bc' },
  Ts:{ s:'T_s', d:'Symbol time. It is compared with $T_c$ for slow or fast fading and with $\\sigma_\\tau$ for intersymbol interference.', go:'m2-slowfast' }
});


window.SCENES_M2 = SC;
})();
