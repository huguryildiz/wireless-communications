/* ==========================================================================
   Practice questions — Module 1.

   Twenty questions in examination form on the link budget, the two-ray
   model, path-loss models fitted to data, shadowing outage and cell
   coverage. Each one is a statement and three or four lettered parts, and
   each worked solution ends in a figure that shows the answer. The worked
   solution is hidden until the reader asks for it.

   The course has no examination papers yet, so the shapes come from the
   end-of-chapter problems of Goldsmith, Wireless Communications (2005),
   Chapter 2. Every statement is written anew and every number set is new;
   `src` names the problem the shape follows and renders only in the
   full (unpublished) copy. Every number a solution states is re-derived by an
   independent route in verify/drills_m1.py.
   ========================================================================== */
(function(){
const P = PLOT, C = P.COL;
const LOG = Math.log10, PI = Math.PI, CL = 3e8;

/* ---- the physics the figures draw from ---------------------------------- */
/* free-space path loss in dB between isotropic antennas, d in m, f in Hz */
const fspl = (d, f) => 20*LOG(4*PI*d*f/CL);
/* the Gaussian tail; erfc by the Abramowitz and Stegun rational form 7.1.26 */
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.3275911*z);
  const y = t*(0.254829592+t*(-0.284496736+t*(1.421413741+t*(-1.453152027+t*1.061405429))))*Math.exp(-z*z);
  return x >= 0 ? y : 2-y; };
const Q = x => 0.5*erfc(x/Math.SQRT2);
const gauss = (x, s) => Math.exp(-x*x/(2*s*s))/(s*Math.sqrt(2*PI));
/* the coverage percentage of a cell, with a and b as in Section 1.4 */
const cover = (a, b) => Q(a) + Math.exp((2-2*a*b)/(b*b))*Q((2-a*b)/b);
/* the two-ray received power in dB relative to free space at 1 m, R = -1 */
const twoRay = (d, ht, hr, f) => { const lam = CL/f, d0 = Math.hypot(d, ht-hr), d1 = Math.hypot(d, ht+hr);
  const re = Math.cos(2*PI*d0/lam)/d0 - Math.cos(2*PI*d1/lam)/d1,
        im = -Math.sin(2*PI*d0/lam)/d0 + Math.sin(2*PI*d1/lam)/d1;
  return 10*LOG(re*re+im*im); };

/* ---- figure helpers ------------------------------------------------------
   Every figure below is a function called when its solution is drawn, so it
   takes the palette in force. A legend is a card inside the plot it keys. */
const mdL = l => (typeof RENDER !== 'undefined' ? RENDER.md : window.renderInline)(l);
const legend = (items, at) => `<div class="legend in-plot lg-at-${at||'tr'}">${items.map(([c,l,d])=>
  `<i class="lg-${c}${d==='dot'?' lg-dot':d?' lg-dash':''}">${mdL(l)}</i>`).join('')}</div>`;
const panel = (svg, lg) => `<div style="position:relative">${svg}${lg||''}</div>`;
const SZ = o => Object.assign({w:700, h:300, pad:{l:64,r:26,t:26,b:44}, zeroAxes:false}, o);

/* A distance axis: the figure plots against log10(d), d in metres, and names
   each decade in m or km. */
const dlab = v => { const m = Math.pow(10, v); return m >= 1000 ? (m/1000)+' km' : Math.round(m)+' m'; };
const decs = (lo, hi) => { const out = []; for(let k=Math.ceil(lo-1e-9); k<=hi+1e-9; k++) out.push(k); return out; };
const dAx = o => P.Axes(SZ(Object.assign({xlabel:'d', xticksOverride:decs(o.xr[0], o.xr[1]), xtickfmt:dlab}, o)));

/* The power along a link as a staircase: one step per gain or loss in dB,
   with the sensitivity as a red line when it is given. */
function figStair(steps, o){
  o = o || {};
  const ys = []; let p = 0;
  steps.forEach(([, v], i)=>{ p = i ? p + v : v; ys.push(p); });
  const lo = Math.min(...ys, o.sens==null ? 0 : o.sens) - 14, hi = Math.max(...ys) + 14;
  const a = P.Axes(SZ({h:380, xr:[0, steps.length], yr:[lo, hi], xlabel:'\\text{along the link}',
    ylabel:'\\text{power}\\;(\\text{dBm})', xticksOverride:[], ytarget:5}));
  steps.forEach(([t, v], i)=>{
    const last = i === steps.length-1;
    const col = last ? C.out : (i && v < 0 ? C.h : C.in);
    if(i) a.raw(`<line x1="${a.sx(i)}" y1="${a.sy(ys[i-1])}" x2="${a.sx(i)}" y2="${a.sy(ys[i])}" stroke="${col}" stroke-width="2" stroke-dasharray="3 3"/>`);
    a.poly([[i, ys[i]], [i+1, ys[i]]], {color:col, width:3});
    a.note(i+0.5, ys[i], t, {tex:true, color:C.ink, anchor:'middle', fs:13, dy:(i && v < 0 && i < steps.length-1) ? 20 : -9});
  });
  if(o.sens != null){
    a.hline(o.sens, {color:C.err, dash:'6 4', opacity:1});
    a.note(0.05, o.sens, o.sensLabel || '\\text{sensitivity}', {tex:true, color:C.err, dy:20});
    const yl = ys[ys.length-1], xm = steps.length-0.12;
    a.raw(`<line x1="${a.sx(xm)}" y1="${a.sy(yl)}" x2="${a.sx(xm)}" y2="${a.sy(o.sens)}" stroke="${C.mid}" stroke-width="2.4"/>`);
    if(o.marginLabel) a.note(xm-0.06, (yl+o.sens)/2, o.marginLabel, {tex:true, color:C.mid, anchor:'end', dy:6});
  }
  return a.svg();
}

/* Lines of received power or path loss against log distance. `lines` holds
   {f, col, label}; `marks` holds [log10 d, y, label] points; `h` a threshold. */
function figDist(o){
  const a = dAx(Object.assign({xr:o.xr, yr:o.yr, ylabel:o.ylabel, ytarget:5}, o.ytickfmt ? {ytickfmt:o.ytickfmt} : {}));
  (o.lines||[]).forEach(l=> a.curve(l.f, {color:l.col, width:l.w||2.6, dash:l.dash, n:l.n||400}));
  if(o.h != null){ a.hline(o.h, {color:C.err, dash:'6 4', opacity:1});
    if(o.hLabel) a.note(o.xr[0]+0.05, o.h, o.hLabel, {tex:true, color:C.err, dy:o.hBelow ? 20 : -9}); }
  (o.vlines||[]).forEach(([v, t, top])=>{ a.vline(v, {color:C.mid, opacity:1});
    if(t) a.note(top ? v-0.04 : v+0.04, top ? o.yr[1] : o.yr[0], t, {tex:true, color:C.mid, anchor:top ? 'end' : 'start', dy:top ? 22 : -10}); });
  (o.marks||[]).forEach(([v, y, t, an, below])=>{ a.point(v, y, {color:C.mid});
    if(t) a.note(v + (an==='end' ? -0.04 : 0.04), y, t, {tex:true, color:C.mid, anchor:an||'start', dy:(o.markBelow || below) ? 22 : -12}); });
  (o.pts||[]).forEach(([v, y])=> a.point(v, y, {color:C.out, r:4.5}));
  return panel(a.svg(), o.legend ? legend(o.legend, o.lgAt) : '');
}

/* The two-ray geometry: the direct ray and the ray reflected by the ground,
   drawn to scale in metres. The reflection point divides d in the ratio
   h_t : h_r. */
function figGeom(o){
  const xs = o.d*o.ht/(o.ht+o.hr);
  const a = P.Axes(SZ({h:280, xr:[-0.06*o.d, 1.28*o.d], yr:[0, 1.35*o.ht], xlabel:'x\\;(\\text{m})',
    ylabel:'\\text{height}\\;(\\text{m})', xticksOverride:[0, o.d], ytarget:3}));
  a.poly([[0,0],[0,o.ht]], {color:C.ink, width:3});
  a.poly([[o.d,0],[o.d,o.hr]], {color:C.ink, width:3});
  a.poly([[0,o.ht],[o.d,o.hr]], {color:C.in, width:2.6});
  a.poly([[0,o.ht],[xs,0],[o.d,o.hr]], {color:C.mid, width:2.6, dash:'7 4'});
  a.point(xs, 0, {color:C.h});
  a.note(0.02*o.d, o.ht, o.htL, {tex:true, color:C.ink, dy:-6});
  a.note(1.02*o.d, o.hr, o.hrL, {tex:true, color:C.ink, dy:-6});
  a.note(0.5*o.d, (o.ht+o.hr)/2, 'd_0', {tex:true, color:C.in, dy:-12});
  a.note(0.4*xs, 0.6*o.ht, 'd_1', {tex:true, color:C.mid, anchor:'end', dy:22});
  return panel(a.svg(), legend([['in','direct ray'],['mid','reflected ray',1]]));
}

/* The shadowing bell around the mean, with the outage tail below P_min. */
function figBell(o){
  const s = o.s, M = o.M, pk = gauss(0, s), lim = Math.max(4*s, M+2*s);
  const a = P.Axes(SZ({xr:[-lim, lim], yr:[0, 1.32*pk], xlabel:'P_r-\\bar P_r\\;(\\text{dB})',
    ylabel:'\\text{density}', ytickfmt:()=>'', yticksOverride:[], xtarget:8}));
  a.area(x=>gauss(x, s), -lim, -M, {color:C.dec.err});
  a.curve(x=>gauss(x, s), {color:C.out, width:2.6});
  a.vline(-M, {color:C.err, dash:'6 4', opacity:1});
  a.note(-M-0.02*lim, 1.22*pk, 'P_{\\min}', {tex:true, color:C.err, anchor:'end'});
  if(M > 0) a.span(-M, 0, 1.12*pk, o.mL || 'M', {tex:true, color:C.mid});
  a.note(-0.96*lim, 0.6*pk, 'P_{\\text{out}}='+(o.pL||''), {tex:true, color:C.err});
  return a.svg();
}

/* Coverage C against the edge margin M for one gamma and sigma. The axis is
   drawn shifted by OFF dB, so the tick numbers sit on the frame and not on a
   zero line that the curves cross. */
function figCoverM(o){
  const b = 10*o.g*LOG(Math.E)/o.s, top = o.Mmax || 16, OFF = 5;
  const ticks = []; for(let M=-4; M<=top+1e-9; M+=4) ticks.push(M+OFF);
  const a = P.Axes(SZ({xr:[1, top+OFF], yr:[0.3, 1.16], xlabel:'M=\\bar P_r(R)-P_{\\min}\\;(\\text{dB})',
    ylabel:'\\text{share}', xticksOverride:ticks, xtickfmt:v=>P.fmt(v-OFF,2), yticksOverride:[0.4,0.5,0.6,0.7,0.8,0.9,1]}));
  a.hline(1, {color:C.muted}); a.vline(OFF, {color:C.muted});
  a.curve(x=>cover(-(x-OFF)/o.s, b), {color:C.out, width:2.6});
  a.curve(x=>1-Q((x-OFF)/o.s), {color:C.mid, width:2, dash:'6 4'});
  (o.marks||[]).forEach(M=>{ a.point(M+OFF, cover(-M/o.s, b), {color:C.out});
    a.point(M+OFF, 1-Q(M/o.s), {color:C.mid}); a.vline(M+OFF, {color:C.muted}); });
  return panel(a.svg(), legend([['out','$C$, the whole cell'],['mid','edge reliability $1-Q(M/\\sigma)$',1]]));
}

/* Coverage C against sigma at a = 0, for chosen exponents. */
function figCoverS(o){
  const a = P.Axes(SZ({xr:[3, 13], yr:[0.5, 1], xlabel:'\\sigma\\;(\\text{dB})', ylabel:'C', xstep:1, ystep:0.1}));
  const cols = [C.in, C.mid, C.h], keys = ['in', 'mid', 'h'];
  o.gs.forEach((g, i)=> a.curve(s=>cover(0, 10*g*LOG(Math.E)/s), {color:cols[i%3], width:2.4}));
  (o.marks||[]).forEach(([g, s, t])=>{ const y = cover(0, 10*g*LOG(Math.E)/s);
    const low = o.below && o.below.includes(t), side = o.side && o.side.includes(t);
    a.point(s, y, {color:C.out});
    a.note(side ? s+0.12 : s, y, t, {tex:true, color:C.out, anchor:side ? 'start' : 'middle', dy:side ? 19 : low ? 24 : -14}); });
  a.hline(0.5, {color:C.muted});
  return panel(a.svg(), legend(o.gs.map((g, i)=>[keys[i%3], '$\\gamma='+g+'$'])));
}

/* ======================================================================
   The question types.
   ====================================================================== */
CONTENT.DRILLTYPES.M1 = [
  { k:'budget', name:'A link budget against the noise floor',
    asks:'A transmitter, two antennas, a carrier frequency and a distance are given, with a receiver bandwidth and noise figure. Find the path loss, the received power, the SNR or the largest distance.',
    method:['Find the path loss first: the free-space loss $20\\log_{10}(4\\pi d/\\lambda)$, or a log-distance model from its reference point.',
            'Add the budget in dB: $P_r=P_t+G_t+G_r-PL$, with every cable or wall loss subtracted.',
            'The noise floor is $-174+10\\log_{10}B+NF$ dBm. The SNR is $P_r-N$, and the sensitivity is $N+\\mathrm{SNR}_{\\min}$.'],
    go:'m1-budget' },

  { k:'tworay', name:'The two-ray model',
    asks:'The heights of two antennas, their distance and the carrier are given. Find the path difference, the delay between the rays, the critical distance or the far-field received power.',
    method:['Write the two path lengths from the geometry: $d_0=\\sqrt{d^2+(h_t-h_r)^2}$ and $d_1=\\sqrt{d^2+(h_t+h_r)^2}$.',
            'The delay between the rays is $(d_1-d_0)/c$. The critical distance is $d_c=4h_th_r/\\lambda$.',
            'Far beyond $d_c$ ($d\\gg d_c$) use $P_r=P_tG(h_th_r/d^2)^2$, which falls by $40$ dB a decade. Closer in, the power swings around the free-space line.'],
    go:'m1-tworay' },

  { k:'fit', name:'A path-loss model from measurements or partitions',
    asks:'A set of measured losses, an empirical formula or a list of walls and floors is given. Find the path-loss exponent, the predicted loss at a new distance or the transmit power needed.',
    method:['Write the model in dB: $PL(d)=PL(d_r)+10\\gamma\\log_{10}(d/d_r)$, or free space plus the sum of the partition losses.',
            'For measured data, put $x_i=\\log_{10}(d_i/d_r)$ and minimise the squared error. With $PL(d_r)$ fixed, $10\\gamma=\\sum x_i(PL_i-PL(d_r))/\\sum x_i^2$.',
            'The shadowing deviation $\\sigma$ is the root mean square of the residuals about the fitted line.'],
    go:'m1-logdist' },

  { k:'outage', name:'Shadowing outage and the fade margin',
    asks:'The mean received power, the shadowing deviation and the sensitivity are given, or a required reliability. Find the outage, the margin or the largest cell radius.',
    method:['The received power in dB is Gaussian with mean $\\bar P_r$ and deviation $\\sigma$.',
            'The outage is $P_{\\text{out}}=Q(M/\\sigma)$ with $M=\\bar P_r-P_{\\min}$. Read $Q$ from the table.',
            'For a required outage $p$, take $M=\\sigma\\,Q^{-1}(p)$. Then solve the budget for the transmit power or the distance.'],
    go:'m1-outage' },

  { k:'cover', name:'The coverage of a whole cell',
    asks:'A cell radius, a path-loss exponent, a shadowing deviation and the edge power are given. Find $a$, $b$ and the share $C$ of the cell area that is covered.',
    method:['Find the mean power at the edge, $\\bar P_r(R)$, from the budget.',
            'Put $a=(P_{\\min}-\\bar P_r(R))/\\sigma$ and $b=10\\gamma\\log_{10}e/\\sigma$.',
            'Then $C=Q(a)+\\exp\\!\\left(\\frac{2-2ab}{b^2}\\right)Q\\!\\left(\\frac{2-ab}{b}\\right)$. Compare it with the edge reliability $Q(a)$.'],
    go:'m1-cover' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. A link budget against the noise floor ----------------------- */

{ id:'D1-01', module:'M1', type:'budget', src:'Goldsmith P2.1',
  stem:'An indoor link at $f_c=5.8$ GHz uses isotropic antennas at both ends ($G_t=G_r=0$ dB) and follows the free-space model. The receiver needs a received power of $-65$ dBm.',
  parts:['Calculate the free-space path loss at a distance of $20$ m.',
         'Find the transmit power, in dBm, that gives $-65$ dBm at $20$ m.',
         'Repeat part (b) for a distance of $200$ m, and explain the difference in one sentence.'],
  sol:'<b>Given.</b> $f_c=5.8$ GHz, $G_t=G_r=0$ dB, free-space propagation, required $P_r=-65$ dBm.<br>'
     +'<b>Find.</b> $PL_{\\text{fs}}(20\\;\\text{m})$, and $P_t$ at $20$ m and at $200$ m.<br>'
     +'<b>Method.</b> The link is in free space, so the Friis equation holds. In dB it reads $P_r=P_t+G_t+G_r-PL_{\\text{fs}}$; solve it for $P_t$.<br>'
     +'<b>Solution — (a).</b> The wavelength is $\\lambda=c/f_c=3\\times10^{8}/5.8\\times10^{9}=0.0517$ m.'
     +'$$\\begin{aligned}PL_{\\text{fs}}&=20\\log_{10}\\frac{4\\pi d}{\\lambda}\\\\&=20\\log_{10}\\frac{4\\pi\\times20}{0.0517}\\\\&=20\\log_{10}4859\\\\&=73.7\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}P_t&=P_r-G_t-G_r+PL_{\\text{fs}}\\\\&=-65-0-0+73.7\\\\&=8.7\\;\\text{dBm}\\end{aligned}$$'
     +'That is $10^{0.873}=7.5$ mW.<br>'
     +'<b>Solution — (c).</b> Ten times the distance adds $20\\log_{10}10=20$ dB of loss, so $PL_{\\text{fs}}(200\\;\\text{m})=93.7$ dB.'
     +'$$P_t=-65+93.7=28.7\\;\\text{dBm}$$'
     +'The free-space power falls with $d^2$, so each decade of distance costs $20$ dB and the transmitter needs $100$ times more power, about $0.75$ W.<br>'
     +'<b>Check.</b> In linear units, $P_r/P_t=(\\lambda/4\\pi d)^2=(0.0517/251.3)^2=4.24\\times10^{-8}$. Then $P_r=7.5\\;\\text{mW}\\times4.24\\times10^{-8}=3.2\\times10^{-10}$ W, which is $-65.0$ dBm.',
  err:'Using $f_c$ in MHz and $d$ in km in $20\\log_{10}(4\\pi d/\\lambda)$ without changing the formula. The ratio $4\\pi d/\\lambda$ needs $d$ and $\\lambda$ in the same unit.',
  teach:'Close variant of the textbook shape. It fixes the units of the Friis equation before any model is added.',
  figSol:()=>figDist({xr:[0.7,2.7], yr:[0,40], ylabel:'P_t\\;(\\text{dBm})',
    lines:[{f:v=>-65+fspl(Math.pow(10,v),5.8e9), col:C.in}],
    marks:[[LOG(20), -65+fspl(20,5.8e9), '8.7\\;\\text{dBm}', 'end'],[LOG(200), -65+fspl(200,5.8e9), '28.7\\;\\text{dBm}', 'end']],
    legend:[['in','$P_t$ for $P_r=-65$ dBm']]}) },

{ id:'D1-02', module:'M1', type:'budget', src:'Goldsmith P2.13',
  stem:'A $2.4$ GHz access point transmits $P_t=20$ dBm with $G_t=6$ dB, and the client antenna has $G_r=6$ dB. The receiver has a bandwidth of $10$ MHz and a noise figure of $8$ dB, and it needs an SNR of $15$ dB. The path loss follows the log-distance model with $\\gamma=3.5$ from a free-space reference at $d_r=1$ m.',
  parts:['Calculate the noise floor of the receiver in dBm.',
         'Find the sensitivity $P_{\\min}$ and the largest path loss the link can tolerate.',
         'Find the largest distance at which the link works.'],
  sol:'<b>Given.</b> $P_t=20$ dBm, $G_t=G_r=6$ dB, $B=10$ MHz, $NF=8$ dB, $\\mathrm{SNR}_{\\min}=15$ dB, $\\gamma=3.5$, $d_r=1$ m at $2.4$ GHz.<br>'
     +'<b>Find.</b> $N$, $P_{\\min}$, $PL_{\\max}$ and $d_{\\max}$.<br>'
     +'<b>Method.</b> The noise floor sets the sensitivity. The budget then gives the largest loss, and the log-distance model turns that loss into a distance.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}N&=-174+10\\log_{10}B+NF\\\\&=-174+10\\log_{10}(10^{7})+8\\\\&=-174+70+8\\\\&=-96\\;\\text{dBm}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $P_{\\min}=N+\\mathrm{SNR}_{\\min}=-96+15=-81$ dBm. The link works while $P_t+G_t+G_r-PL\\ge P_{\\min}$:'
     +'$$\\begin{aligned}PL_{\\max}&=P_t+G_t+G_r-P_{\\min}\\\\&=20+6+6-(-81)\\\\&=113\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The reference loss is $PL(1\\;\\text{m})=20\\log_{10}(4\\pi/0.125)=40.0$ dB, with $\\lambda=0.125$ m. Solve $PL(d)=PL_{\\max}$:'
     +'$$\\begin{aligned}40.0+35\\log_{10}d&=113\\\\\\log_{10}d&=\\frac{113-40.0}{35}=2.084\\\\d_{\\max}&=10^{2.084}=121\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Check.</b> At $121$ m the loss is $40.0+35\\log_{10}121=40.0+72.9=112.9$ dB. Then $P_r=32-112.9=-80.9$ dBm and the SNR is $-80.9+96=15.1$ dB, the required $15$ dB.',
  err:'Leaving out the noise figure, which gives $N=-104$ dBm, $PL_{\\max}=121$ dB and a range of $206$ m, almost twice the true value.',
  teach:'Creative variant built on the textbook shape. It links Section 1.2 (noise floor) to Section 1.3 (log-distance model) in one chain.',
  figSol:()=>figDist({xr:[0,3], yr:[-130,-10], ylabel:'P_r\\;(\\text{dBm})', h:-81, hLabel:'P_{\\min}=-81\\;\\text{dBm}',
    lines:[{f:v=>32-fspl(1,2.4e9)-35*v, col:C.out}], vlines:[[LOG(121),'d_{\\max}=121\\;\\text{m}']],
    marks:[[LOG(121), -81]], legend:[['out','$\\bar P_r(d)$, $\\gamma=3.5$']]}) },

{ id:'D1-03', module:'M1', type:'budget', src:'Goldsmith P2.1',
  stem:'A point-to-point microwave link at $18$ GHz spans $8$ km in free space. The transmitter delivers $27$ dBm to a $2$ dB cable, and a $2$ dB cable also sits at the receiver. Both dish antennas have a gain of $30$ dBi. The receiver bandwidth is $28$ MHz and its noise figure is $5$ dB.',
  parts:['Calculate the free-space path loss over the hop.',
         'Find the received power at the receiver input.',
         'Find the SNR.',
         'The modem needs $22$ dB of SNR. How large is the fade margin left for rain?'],
  sol:'<b>Given.</b> $f_c=18$ GHz, $d=8$ km, $P_t=27$ dBm, two $2$ dB cable losses, $G_t=G_r=30$ dBi, $B=28$ MHz, $NF=5$ dB, $\\mathrm{SNR}_{\\min}=22$ dB.<br>'
     +'<b>Find.</b> $PL_{\\text{fs}}$, $P_r$, the SNR and the margin.<br>'
     +'<b>Method.</b> Each element multiplies the power, so in dB each gain or loss adds. Write every one in dB and add them in order along the link.<br>'
     +'<b>Solution — (a).</b> $\\lambda=3\\times10^{8}/1.8\\times10^{10}=0.0167$ m.'
     +'$$\\begin{aligned}PL_{\\text{fs}}&=20\\log_{10}\\frac{4\\pi\\times8000}{0.0167}\\\\&=20\\log_{10}(6.03\\times10^{6})\\\\&=135.6\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}P_r&=P_t-L_c+G_t-PL_{\\text{fs}}+G_r-L_c\\\\&=27-2+30-135.6+30-2\\\\&=-52.6\\;\\text{dBm}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $N=-174+10\\log_{10}(2.8\\times10^{7})+5=-174+74.5+5=-94.5$ dBm.'
     +'$$\\mathrm{SNR}=P_r-N=-52.6-(-94.5)=41.9\\;\\text{dB}$$<br>'
     +'<b>Solution — (d).</b> $M=41.9-22=19.9$ dB. Rain may add up to $19.9$ dB of loss before the link fails.<br>'
     +'<b>Check.</b> The sensitivity is $-94.5+22=-72.5$ dBm, and $-52.6-(-72.5)=19.9$ dB, the same margin.',
  err:'Counting each cable loss once for the whole link, or adding the cable losses as gains. Each cable sits at one end and each is subtracted.',
  teach:'Creative variant. A fixed link with high-gain dishes shows why a free-space hop of $8$ km still has margin at $18$ GHz.',
  figSol:()=>figStair([['P_t=27',27],['-2',-2],['+30',30],['-PL\\;135.6',-135.6],['+30',30],['-2',-2]],
    {sens:-72.5, sensLabel:'N+22=-72.5\\;\\text{dBm}', marginLabel:'19.9\\;\\text{dB}'}) },

{ id:'D1-04', module:'M1', type:'budget', src:'Goldsmith P2.1',
  stem:'An operator compares a $900$ MHz carrier and a $3.5$ GHz carrier for the same site. The transmit power and the antenna gains are the same for both, and the antennas are isotropic.',
  parts:['In free space, how many dB more path loss does the $3.5$ GHz carrier suffer at the same distance?',
         'In free space, the $900$ MHz link reaches $2$ km. Find the range of the $3.5$ GHz link with the same budget.',
         'Now both links follow the log-distance model with $\\gamma=3.5$ from free-space references at $d_r=1$ m. The budget is raised so that the $900$ MHz link still reaches $2$ km. Find the range of the $3.5$ GHz link.'],
  sol:'<b>Given.</b> $f_1=0.9$ GHz, $f_2=3.5$ GHz, the same $P_t$, $G_t$, $G_r$; range $2$ km at $f_1$.<br>'
     +'<b>Find.</b> The extra loss $\\Delta L$, and the range at $f_2$ for $\\gamma=2$ and for $\\gamma=3.5$.<br>'
     +'<b>Method.</b> Only the reference loss depends on the frequency: $PL(1\\;\\text{m})=20\\log_{10}(4\\pi f_c/c)$. The exponent sets how much distance one dB buys.<br>'
     +'<b>Solution — (a).</b> $$\\Delta L=20\\log_{10}\\frac{f_2}{f_1}=20\\log_{10}\\frac{3.5}{0.9}=20\\log_{10}3.889=11.8\\;\\text{dB}$$<br>'
     +'<b>Solution — (b).</b> The same budget allows the same total loss. The higher carrier must recover $11.8$ dB from distance at $20$ dB a decade:'
     +'$$\\begin{aligned}20\\log_{10}\\frac{d_2}{d_1}&=-11.8\\\\d_2&=2000\\times10^{-11.8/20}=2000\\times\\frac{0.9}{3.5}=514\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> Now each decade of distance is worth $35$ dB:'
     +'$$\\begin{aligned}35\\log_{10}\\frac{d_2}{d_1}&=-11.8\\\\d_2&=2000\\times10^{-11.8/35}=2000\\times0.460=920\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Check.</b> In free space $d$ scales with $\\lambda$: $2000\\times(0.0857/0.333)=514$ m. With $\\gamma=3.5$, $(0.460)^{3.5}=0.066$ and $10\\log_{10}(1/0.066)=11.8$ dB, the same penalty.',
  err:'Taking the range ratio as $f_1/f_2$ also when $\\gamma=3.5$. That gives $514$ m instead of $920$ m: a steeper exponent makes the higher carrier lose less range.',
  teach:'Creative variant. It shows why the frequency penalty in range shrinks as the environment grows more cluttered.',
  figSol:()=>figDist({xr:[2,3.6], yr:[60,180], hBelow:true, ylabel:'PL\\;(\\text{dB})',
    lines:[{f:v=>fspl(1,0.9e9)+35*v, col:C.in},{f:v=>fspl(1,3.5e9)+35*v, col:C.h}],
    h:fspl(1,0.9e9)+35*LOG(2000), hLabel:'\\text{allowed loss}',
    marks:[[LOG(920), fspl(1,0.9e9)+35*LOG(2000), '920\\;\\text{m}', 'end'],[LOG(2000), fspl(1,0.9e9)+35*LOG(2000)]],
    legend:[['in','$900$ MHz, $\\gamma=3.5$'],['h','$3.5$ GHz, $\\gamma=3.5$']]}) },

/* ---- B. The two-ray model ------------------------------------------- */

{ id:'D1-05', module:'M1', type:'tworay', src:'Goldsmith P2.2, P2.3',
  stem:'A base station antenna sits at $h_t=15$ m and a handset at $h_r=1.5$ m, a horizontal distance $d=200$ m apart. The ground reflects a second ray. The carrier is $2$ GHz.',
  parts:['Calculate the lengths $d_0$ of the direct ray and $d_1$ of the reflected ray.',
         'Find the delay between the two rays in nanoseconds.',
         'Find the phase difference $2\\pi(d_1-d_0)/\\lambda$, and compare it with the approximation $4\\pi h_th_r/(\\lambda d)$.'],
  figure:()=>figGeom({d:200, ht:15, hr:1.5, htL:'h_t=15\\;\\text{m}', hrL:'h_r=1.5\\;\\text{m}'}),
  sol:'<b>Given.</b> $h_t=15$ m, $h_r=1.5$ m, $d=200$ m, $f_c=2$ GHz, so $\\lambda=0.15$ m.<br>'
     +'<b>Find.</b> $d_0$, $d_1$, the delay $\\tau=(d_1-d_0)/c$ and the phase difference $\\Delta\\phi$.<br>'
     +'<b>Method.</b> The reflected ray behaves as if it came from an image antenna at depth $h_t$ below the ground. Each ray is the hypotenuse of a right triangle.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}d_0&=\\sqrt{d^2+(h_t-h_r)^2}=\\sqrt{200^2+13.5^2}=200.455\\;\\text{m}\\\\d_1&=\\sqrt{d^2+(h_t+h_r)^2}=\\sqrt{200^2+16.5^2}=200.679\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $d_1-d_0=0.2244$ m.'
     +'$$\\tau=\\frac{d_1-d_0}{c}=\\frac{0.2244}{3\\times10^{8}}=0.748\\;\\text{ns}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\Delta\\phi&=\\frac{2\\pi(d_1-d_0)}{\\lambda}=\\frac{2\\pi\\times0.2244}{0.15}=9.40\\;\\text{rad}\\\\\\Delta\\phi_{\\text{approx}}&=\\frac{4\\pi h_th_r}{\\lambda d}=\\frac{4\\pi\\times22.5}{0.15\\times200}=9.42\\;\\text{rad}\\end{aligned}$$'
     +'The two agree to $0.3\\%$, because $h_t+h_r$ is small next to $d$.<br>'
     +'<b>Check.</b> For $d\\gg h_t+h_r$, $d_1-d_0\\approx2h_th_r/d=2\\times22.5/200=0.225$ m, against $0.2244$ m exactly.',
  err:'Subtracting the heights in both rays, $d_1=\\sqrt{d^2+(h_t-h_r)^2}$. The reflected ray reaches the image of the transmitter, so its vertical leg is $h_t+h_r$.',
  teach:'Close variant of the textbook shape. A delay below a nanosecond explains why the two rays are not resolved by a narrowband receiver.',
  figSol:()=>{ const g = d => Math.hypot(d,16.5)-Math.hypot(d,13.5);
    const a = P.Axes(SZ({xr:[1.5,3], yr:[0,1.2], xlabel:'d', ylabel:'d_1-d_0\\;(\\text{m})',
      xticksOverride:[2,3], xtickfmt:dlab, ystep:0.2}));
    a.curve(v=>g(Math.pow(10,v)), {color:C.mid, width:2.6});
    a.curve(v=>45/Math.pow(10,v), {color:C.in, width:2, dash:'6 4'});
    a.point(LOG(200), g(200), {color:C.out}); a.note(LOG(200)+0.04, g(200)+0.08, '0.224\\;\\text{m}', {tex:true, color:C.out});
    return panel(a.svg(), legend([['mid','exact'],['in','$2h_th_r/d$',1]])); } },

{ id:'D1-06', module:'M1', type:'tworay', src:'Goldsmith P2.5',
  stem:'A suburban macrocell has its antenna at $h_t=25$ m and handsets at $h_r=1.5$ m. The carrier is $1.8$ GHz, the transmit power is $40$ dBm and the antenna gains are $0$ dB. The ground reflection has $R=-1$.',
  parts:['Calculate the critical distance $d_c$.',
         'Use the far-field two-ray formula to find the received power at $5$ km.',
         'Find the received power at $5$ km in free space and compare the two.',
         'How much does the two-ray received power fall when the distance grows from $5$ km to $10$ km?'],
  sol:'<b>Given.</b> $h_t=25$ m, $h_r=1.5$ m, $f_c=1.8$ GHz ($\\lambda=0.1667$ m), $P_t=40$ dBm, $G=1$, $R=-1$.<br>'
     +'<b>Find.</b> $d_c$, $P_r(5\\;\\text{km})$ for two rays and for free space, and the drop from $5$ to $10$ km.<br>'
     +'<b>Method.</b> Far beyond $d_c$ ($d\\gg d_c$) the two rays nearly cancel, and $P_r\\approx P_tG(h_th_r/d^2)^2$. In dB this is $P_t+20\\log_{10}(h_th_r)-40\\log_{10}d$.<br>'
     +'<b>Solution — (a).</b> $$d_c=\\frac{4h_th_r}{\\lambda}=\\frac{4\\times25\\times1.5}{0.1667}=900\\;\\text{m}$$<br>'
     +'<b>Solution — (b).</b> $5$ km is more than five times $d_c$, so the far-field formula holds.'
     +'$$\\begin{aligned}P_r&=40+20\\log_{10}(37.5)-40\\log_{10}(5000)\\\\&=40+31.5-148.0\\\\&=-76.5\\;\\text{dBm}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $PL_{\\text{fs}}=20\\log_{10}(4\\pi\\times5000/0.1667)=111.5$ dB, so $P_r=40-111.5=-71.5$ dBm. The two-ray power is $5.0$ dB lower: the ground ray cancels part of the direct ray.<br>'
     +'<b>Solution — (d).</b> Doubling the distance in the $d^{-4}$ region costs $40\\log_{10}2=12.0$ dB, so $P_r(10\\;\\text{km})=-88.5$ dBm.<br>'
     +'<b>Check.</b> The far-field line and the free-space line cross where $(h_th_r/d^2)^2=(\\lambda/4\\pi d)^2$, that is at $d=4\\pi h_th_r/\\lambda=\\pi d_c=2.83$ km. At $5$ km the link is beyond that point, so the two-ray power must lie below free space, as part (c) found.',
  err:'Using the far-field formula near or inside $d_c$. There the rays add with a phase that still changes, so the power swings above and below free space and does not follow $d^{-4}$.',
  teach:'Close variant. Part (c) shows that far from the mast the ground reflection costs power against free space; the plot of the exact model shows the swings closer in.',
  figSol:()=>figDist({xr:[1.5,4.2], yr:[-110,-10], ylabel:'P_r\\;(\\text{dBm})',
    lines:[{f:v=>40+20*LOG(CL/1.8e9/(4*PI))+twoRay(Math.pow(10,v),25,1.5,1.8e9), col:C.out, w:1.6, n:3000},
           {f:v=>40-fspl(Math.pow(10,v),1.8e9), col:C.in, w:2, dash:'6 4'}],
    vlines:[[LOG(900),'d_c=900\\;\\text{m}']], marks:[[LOG(5000),-76.5,'-76.5\\;\\text{dBm}','end',1]],
    legend:[['out','two rays, exact'],['in','free space',1]]}) },

{ id:'D1-07', module:'M1', type:'tworay', src:'Goldsmith P2.7',
  stem:'Two isotropic antennas are both mounted $h=10$ m above flat ground. The channel shows two paths: a direct one and one reflected by the ground with $R=-1$. The reflected path arrives $\\tau=10$ ns after the direct one. The carrier is $900$ MHz.',
  parts:['Find the horizontal distance $d$ between the antennas.',
         'Find the ratio of the amplitude of the reflected path to that of the direct path, with its sign.',
         'Calculate the critical distance and say which region of the two-ray model the link is in.'],
  sol:'<b>Given.</b> $h_t=h_r=10$ m, $\\tau=10$ ns, $R=-1$, $f_c=900$ MHz ($\\lambda=0.333$ m).<br>'
     +'<b>Find.</b> $d$, the amplitude ratio $\\alpha_1/\\alpha_0$ and $d_c$.<br>'
     +'<b>Method.</b> With equal heights the direct ray has length $d$ and the reflected ray $\\sqrt{d^2+(2h)^2}$. Free space gives each path an amplitude proportional to $1/\\text{length}$.<br>'
     +'<b>Solution — (a).</b> The extra length is $c\\tau=3\\times10^{8}\\times10^{-8}=3$ m. Square both sides of $\\sqrt{d^2+400}=d+3$:'
     +'$$\\begin{aligned}d^2+400&=d^2+6d+9\\\\6d&=391\\\\d&=65.2\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $d_0=65.2$ m and $d_1=68.2$ m.'
     +'$$\\frac{\\alpha_1}{\\alpha_0}=R\\,\\frac{d_0}{d_1}=-\\frac{65.2}{68.2}=-0.956$$'
     +'The reflected path is almost as strong as the direct one and opposite in sign.<br>'
     +'<b>Solution — (c).</b> $d_c=4h^2/\\lambda=4\\times100/0.333=1200$ m. The link at $65$ m is well inside $d_c$, where the power follows free space on average.<br>'
     +'<b>Check.</b> $\\sqrt{65.17^2+20^2}=68.17$ m, and $68.17-65.17=3.00$ m, which is $c\\tau$.',
  err:'Taking $c\\tau$ as the vertical difference $2h$ and concluding that no such distance exists. The delay fixes the difference of the two path lengths, not a height.',
  teach:'Close variant. Solving a square-root equation by squaring once is the only algebra; the physics is in the sign of $R$.',
  figSol:()=>{ const g = d => (Math.hypot(d,20)-d)/CL*1e9;
    const a = P.Axes(SZ({xr:[1,3], yr:[0,30], xlabel:'d', ylabel:'\\tau\\;(\\text{ns})', xticksOverride:[1,2,3], xtickfmt:dlab, ystep:5}));
    a.curve(v=>g(Math.pow(10,v)), {color:C.mid, width:2.6});
    a.hline(10, {color:C.h, dash:'6 4', opacity:1});
    a.point(LOG(65.17), 10, {color:C.out}); a.note(LOG(65.17)+0.04, 12, 'd=65.2\\;\\text{m}', {tex:true, color:C.out});
    return panel(a.svg(), legend([['mid','$\\tau(d)$ for $h=10$ m'],['h','$\\tau=10$ ns',1]])); } },

{ id:'D1-08', module:'M1', type:'tworay', src:'Goldsmith P2.8, P2.16',
  stem:'A street-level link at $2.4$ GHz has $h_t=12$ m and $h_r=1.5$ m. Its received power follows a piecewise model. The power is flat up to $d=h_t$. It falls by $20$ dB a decade up to the critical distance and by $40$ dB a decade beyond it.',
  parts:['Calculate the critical distance $d_c$.',
         'How many dB does the received power fall between $12$ m and $d_c$?',
         'How many dB does it fall between $d_c$ and $5$ km?',
         'Compare the total fall from $12$ m to $5$ km with free space over the same span.'],
  sol:'<b>Given.</b> $f_c=2.4$ GHz ($\\lambda=0.125$ m), $h_t=12$ m, $h_r=1.5$ m; slopes $0$, $20$ and $40$ dB a decade.<br>'
     +'<b>Find.</b> $d_c$, the fall over each segment and the total against free space.<br>'
     +'<b>Method.</b> On a log-distance axis each segment is a straight line. So the fall over a segment is its slope times the number of decades it spans.<br>'
     +'<b>Solution — (a).</b> $$d_c=\\frac{4h_th_r}{\\lambda}=\\frac{4\\times12\\times1.5}{0.125}=576\\;\\text{m}$$<br>'
     +'<b>Solution — (b).</b> The segment spans $\\log_{10}(576/12)=1.681$ decades.'
     +'$$20\\times1.681=33.62\\;\\text{dB}$$<br>'
     +'<b>Solution — (c).</b> The segment spans $\\log_{10}(5000/576)=0.9385$ decades.'
     +'$$40\\times0.9385=37.54\\;\\text{dB}$$<br>'
     +'<b>Solution — (d).</b> The total fall is $33.62+37.54=71.2$ dB. Free space falls $20\\log_{10}(5000/12)=52.4$ dB over the same span. So the ground reflection costs $18.8$ dB more at $5$ km.<br>'
     +'<b>Check.</b> The extra loss is the difference of the two slopes, $20$ dB a decade, times the decades beyond $d_c$: $20\\times0.9385=18.8$ dB.',
  err:'Starting the $40$ dB slope at $h_t$ instead of at $d_c$. That counts $40\\times2.62=105$ dB, far beyond what the model predicts.',
  teach:'Close variant of the textbook plot problem with new heights, reduced to hand arithmetic on a log axis.',
  figSol:()=>{ const O = 100, D0 = LOG(12), DC = LOG(576);   /* drawn 100 dB up, so the zero line sits inside the frame */
    return figDist({xr:[1,3.8], yr:[O-90,O+8], ytickfmt:v=>P.fmt(v-O,2), ylabel:'P_r/P_r(12\\;\\text{m})\\;(\\text{dB})',
    lines:[{f:v=>O+(v<=D0?0:(v<=DC?-20*(v-D0):-20*(DC-D0)-40*(v-DC))), col:C.mid},
           {f:v=>v<D0?null:O-20*(v-D0), col:C.in, w:2, dash:'6 4'}],
    vlines:[[DC,'d_c=576\\;\\text{m}',1]], markBelow:true, marks:[[DC,O-33.6,'-33.6\\;\\text{dB}','end'],[LOG(5000),O-71.2,'-71.2\\;\\text{dB}','end']],
    legend:[['mid','piecewise two-ray'],['in','free space',1]]}); } },

/* ---- C. A path-loss model from measurements or partitions ----------- */

{ id:'D1-09', module:'M1', type:'fit', src:'Goldsmith P2.18',
  stem:'A drive test measures the path loss at five distances. It records $50$ dB at $10$ m, $68$ dB at $30$ m and $77$ dB at $80$ m. Further out it records $96$ dB at $200$ m and $104$ dB at $500$ m. The model is $PL(d)=PL(10\\;\\text{m})+10\\gamma\\log_{10}(d/10\\;\\text{m})$ with $PL(10\\;\\text{m})=50$ dB fixed.',
  parts:['Find the exponent $\\gamma$ that minimises the squared error between the model and the measurements.',
         'Find the shadowing deviation $\\sigma$ as the root mean square of the residuals.',
         'Predict the mean path loss at $1$ km.'],
  figure:()=>figDist({xr:[1,3], yr:[40,120], ylabel:'PL\\;(\\text{dB})',
    pts:[[1,50],[LOG(30),68],[LOG(80),77],[LOG(200),96],[LOG(500),104]], legend:[['out','measured','dot']]}),
  sol:'<b>Given.</b> $(d_i,PL_i)$: $(10,50)$, $(30,68)$, $(80,77)$, $(200,96)$, $(500,104)$; $PL(10\\;\\text{m})=50$ dB.<br>'
     +'<b>Find.</b> $\\gamma$, $\\sigma$ and $PL(1\\;\\text{km})$.<br>'
     +'<b>Method.</b> Put $x_i=\\log_{10}(d_i/10)$ and $y_i=PL_i-50$. The error $F(\\gamma)=\\sum(y_i-10\\gamma x_i)^2$ is a parabola in $\\gamma$; set $dF/d\\gamma=0$.<br>'
     +'<b>Solution — (a).</b> $x_i=0,\\;0.477,\\;0.903,\\;1.301,\\;1.699$ and $y_i=0,\\;18,\\;27,\\;46,\\;54$.'
     +'$$\\begin{aligned}\\frac{dF}{d\\gamma}&=-20\\sum x_i(y_i-10\\gamma x_i)=0\\\\10\\gamma&=\\frac{\\sum x_iy_i}{\\sum x_i^2}=\\frac{184.6}{5.622}=32.83\\\\\\gamma&=3.28\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The model gives $50,\\;65.7,\\;79.6,\\;92.7,\\;105.8$ dB, so the residuals are $0,\\;2.34,\\;-2.65,\\;3.29,\\;-1.77$ dB.'
     +'$$\\sigma=\\sqrt{\\frac{0^2+2.34^2+2.65^2+3.29^2+1.77^2}{5}}=\\sqrt{\\frac{26.44}{5}}=2.30\\;\\text{dB}$$<br>'
     +'<b>Solution — (c).</b> $$PL(1\\;\\text{km})=50+32.83\\log_{10}100=50+65.7=115.7\\;\\text{dB}$$<br>'
     +'<b>Check.</b> The residuals weighted by $x_i$ sum to zero, as the minimum requires: $0.477(2.34)+0.903(-2.65)+1.301(3.29)+1.699(-1.77)=0.00$.',
  err:'Fitting a slope with a free intercept by an ordinary straight-line fit. The model fixes $PL(10\\;\\text{m})=50$ dB, so only $\\gamma$ is free and the normal equation has one unknown.',
  teach:'Close variant of the textbook fit with a new data set. Students often divide by $n-1$ for $\\sigma$; the course uses the mean of the squares, as the textbook does.',
  figSol:()=>figDist({xr:[1,3.1], yr:[40,135], ylabel:'PL\\;(\\text{dB})',
    lines:[{f:v=>50+32.83*(v-1), col:C.mid}],
    pts:[[1,50],[LOG(30),68],[LOG(80),77],[LOG(200),96],[LOG(500),104]],
    marks:[[3,115.7,'115.7\\;\\text{dB}','end']],
    legend:[['mid','fit, $\\gamma=3.28$'],['out','measured','dot']]}) },

{ id:'D1-10', module:'M1', type:'fit', src:'Goldsmith P2.17',
  stem:'An indoor transmitter at $2.4$ GHz must deliver $-75$ dBm to a receiver $40$ m away. The path crosses two floors, which cost $16$ dB for the first and $9$ dB for the second. It also crosses three double plasterboard walls of $3.4$ dB each. The antennas are isotropic, and free space holds apart from the partitions.',
  parts:['Calculate the free-space path loss over $40$ m.',
         'Find the total partition loss.',
         'Find the transmit power needed, in dBm and in mW.'],
  sol:'<b>Given.</b> $f_c=2.4$ GHz ($\\lambda=0.125$ m), $d=40$ m, floors $16$ and $9$ dB, three walls of $3.4$ dB, $P_r=-75$ dBm, $G_t=G_r=0$ dB.<br>'
     +'<b>Find.</b> $PL_{\\text{fs}}$, the partition loss $L_p$ and $P_t$.<br>'
     +'<b>Method.</b> Each partition the ray crosses adds its loss in dB to the free-space loss.<br>'
     +'<b>Solution — (a).</b> $$PL_{\\text{fs}}=20\\log_{10}\\frac{4\\pi\\times40}{0.125}=20\\log_{10}4021=72.1\\;\\text{dB}$$<br>'
     +'<b>Solution — (b).</b> $$L_p=16+9+3\\times3.4=35.2\\;\\text{dB}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}P_t&=P_r+PL_{\\text{fs}}+L_p\\\\&=-75+72.1+35.2\\\\&=32.3\\;\\text{dBm}\\end{aligned}$$'
     +'In milliwatts this is $10^{3.23}=1.7\\times10^{3}$ mW, that is $1.7$ W.<br>'
     +'<b>Check.</b> $P_t-PL_{\\text{fs}}-L_p=32.3-72.1-35.2=-75.0$ dBm.',
  err:'Charging the first-floor loss for every floor, $2\\times16=32$ dB. The first floor crossed costs the most and each further floor costs less, as the stem lists.',
  teach:'Close variant. Part (c) gives a number that is too large on purpose; it opens the discussion of why a building needs an access point on each floor.',
  figSol:()=>figStair([['P_t=32.3',32.3],['-PL\\;72.1',-72.1],['-16',-16],['-9',-9],['-3\\times3.4',-10.2]],
    {sens:-75, sensLabel:'P_r=-75\\;\\text{dBm}'}) },

{ id:'D1-11', module:'M1', type:'fit', src:'Goldsmith P2.15',
  stem:'An urban macrocell at $900$ MHz has its base station antenna at $h_t=40$ m and handsets at $1.5$ m. For this handset height the mobile correction is $a(h_r)=0$ dB. The path loss follows the urban Hata model of Section 1.3.',
  parts:['Calculate the median path loss at $3$ km.',
         'Find the slope per decade of distance and the equivalent path-loss exponent $\\gamma$.',
         'The link can tolerate a path loss of $150$ dB. Find the largest cell radius.'],
  sol:'<b>Given.</b> $f_c=900$ MHz, $h_t=40$ m, $a(h_r)=0$ dB, urban Hata, $PL_{\\max}=150$ dB.<br>'
     +'<b>Find.</b> $PL(3\\;\\text{km})$, the slope and $\\gamma$, and $d_{\\max}$.<br>'
     +'<b>Method.</b> Hata is a log-distance model in $d$ (km). Collect the terms that do not depend on $d$ into one intercept $A$, the loss at $1$ km.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}A&=69.55+26.16\\log_{10}900-13.82\\log_{10}40-0\\\\&=69.55+77.28-22.14\\\\&=124.69\\;\\text{dB}\\end{aligned}$$'
     +'The slope is $44.9-6.55\\log_{10}40=44.9-10.49=34.41$ dB a decade.'
     +'$$PL(3\\;\\text{km})=124.69+34.41\\log_{10}3=124.69+16.42=141.1\\;\\text{dB}$$<br>'
     +'<b>Solution — (b).</b> The slope is $34.4$ dB a decade, and $10\\gamma=34.41$ gives $\\gamma=3.44$.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}124.69+34.41\\log_{10}d&=150\\\\\\log_{10}d&=\\frac{25.31}{34.41}=0.7355\\\\d_{\\max}&=10^{0.7355}=5.44\\;\\text{km}\\end{aligned}$$<br>'
     +'<b>Check.</b> At $5.44$ km the loss is $124.69+34.41\\times0.7355=150.0$ dB.',
  err:'Entering $d$ in metres. Hata takes $d$ in km, so $d=3000$ adds $3\\times34.4=103$ dB too much.',
  teach:'Creative variant built on the textbook shape. It shows that an empirical model is still a straight line on a log-distance axis.',
  figSol:()=>figDist({xr:[2.7,4.1], yr:[110,170], ylabel:'PL\\;(\\text{dB})',
    lines:[{f:v=>124.69+34.41*(v-3), col:C.h}], h:150, hLabel:'PL_{\\max}=150\\;\\text{dB}',
    marks:[[LOG(3000),141.1,'141.1\\;\\text{dB}','end'],[LOG(5440),150,'5.44\\;\\text{km}','end']],
    legend:[['h','urban Hata, $h_t=40$ m']]}) },

{ id:'D1-12', module:'M1', type:'fit', src:'Goldsmith P2.17',
  stem:'In an office at $5$ GHz the path loss on one floor follows the log-distance model with $\\gamma=3$ from a free-space reference at $1$ m. A floor between transmitter and receiver adds $15$ dB. The access point transmits $17$ dBm, the antenna gains total $4$ dB, and the receiver needs $-82$ dBm.',
  parts:['Calculate the path loss at $25$ m on the same floor.',
         'Find the path loss at $25$ m when the receiver is one floor up.',
         'Find the largest distance on the floor above at which the link still works.'],
  sol:'<b>Given.</b> $f_c=5$ GHz ($\\lambda=0.06$ m), $\\gamma=3$, $d_r=1$ m, floor loss $15$ dB, $P_t=17$ dBm, $G_t+G_r=4$ dB, $P_{\\min}=-82$ dBm.<br>'
     +'<b>Find.</b> $PL(25\\;\\text{m})$ on the same floor and one floor up, and $d_{\\max}$ one floor up.<br>'
     +'<b>Method.</b> The floor adds a constant $15$ dB to the log-distance model. The budget gives the largest loss, and the model gives the distance.<br>'
     +'<b>Solution — (a).</b> $PL(1\\;\\text{m})=20\\log_{10}(4\\pi/0.06)=46.4$ dB.'
     +'$$PL(25\\;\\text{m})=46.4+30\\log_{10}25=46.4+41.9=88.4\\;\\text{dB}$$<br>'
     +'<b>Solution — (b).</b> $88.4+15=103.4$ dB.<br>'
     +'<b>Solution — (c).</b> The largest loss is $PL_{\\max}=17+4-(-82)=103$ dB.'
     +'$$\\begin{aligned}46.4+30\\log_{10}d+15&=103\\\\\\log_{10}d&=\\frac{103-61.4}{30}=1.386\\\\d_{\\max}&=10^{1.386}=24.3\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Check.</b> Part (b) gives $103.4$ dB at $25$ m, $0.4$ dB more than allowed, so the edge must sit just inside $25$ m. It does: $24.3$ m.',
  err:'Adding the floor loss to the exponent, as if a floor made $\\gamma$ larger. A floor is crossed once, so it adds a fixed number of dB at every distance.',
  teach:'Creative variant. Part (b) and part (c) check each other, which teaches students to use one result to test the next.',
  figSol:()=>figDist({xr:[0,2], yr:[30,130], ylabel:'PL\\;(\\text{dB})',
    lines:[{f:v=>fspl(1,5e9)+30*v, col:C.in, w:2, dash:'6 4'},{f:v=>fspl(1,5e9)+30*v+15, col:C.h}],
    h:103, hLabel:'PL_{\\max}=103\\;\\text{dB}', marks:[[LOG(24.3),103,'24.3\\;\\text{m}','end']],
    legend:[['h','one floor up'],['in','same floor',1]]}) },

/* ---- D. Shadowing outage and the fade margin ------------------------ */

{ id:'D1-13', module:'M1', type:'outage', src:'Goldsmith P2.21',
  stem:'At a fixed distance the received power in dBm is Gaussian (log-normal shadowing). The receiver needs at least $P_{\\min}=-95$ dBm.',
  parts:['Find the outage probability when the mean is $\\bar P_r=-88$ dBm and $\\sigma=7$ dB.',
         'With $\\sigma=5$ dB, find the mean power needed for an outage of $1\\%$.',
         'Repeat part (b) for $\\sigma=10$ dB, and say what the change in $\\sigma$ costs in transmit power.'],
  sol:'<b>Given.</b> $P_{\\min}=-95$ dBm; (a) $\\bar P_r=-88$ dBm, $\\sigma=7$ dB; (b) $\\sigma=5$ dB; (c) $\\sigma=10$ dB; target outage $1\\%$.<br>'
     +'<b>Find.</b> $P_{\\text{out}}$ in (a) and the required mean $\\bar P_r$ in (b) and (c).<br>'
     +'<b>Method.</b> $P_{\\text{out}}=Q(M/\\sigma)$ with $M=\\bar P_r-P_{\\min}$. For a target outage, read $z=Q^{-1}(0.01)=2.326$ and set $M=z\\sigma$.<br>'
     +'<b>Solution — (a).</b> $M=-88-(-95)=7$ dB, so $M/\\sigma=1$ and $P_{\\text{out}}=Q(1)=0.159$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}M&=2.326\\times5=11.63\\;\\text{dB}\\\\\\bar P_r&=-95+11.63=-83.4\\;\\text{dBm}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}M&=2.326\\times10=23.26\\;\\text{dB}\\\\\\bar P_r&=-95+23.26=-71.7\\;\\text{dBm}\\end{aligned}$$'
     +'Doubling $\\sigma$ doubles the margin: the transmitter needs $11.63$ dB more, about $15$ times the power.<br>'
     +'<b>Check.</b> $Q(11.63/5)=Q(2.326)=0.0100$ and $Q(23.26/10)=Q(2.326)=0.0100$, both $1\\%$.',
  err:'Reading $Q^{-1}(0.01)$ as $2.58$, the two-sided $1\\%$ point. Outage is one tail of the Gaussian, so $z=2.326$.',
  teach:'Close variant of the textbook shape. It makes the margin proportional to $\\sigma$, which is the point of part (c).',
  figSol:()=>figBell({s:7, M:7, mL:'M=7\\;\\text{dB}', pL:'15.9\\%'}) },

{ id:'D1-14', module:'M1', type:'outage', src:'Goldsmith P2.19',
  stem:'A $2.1$ GHz base station transmits $36$ dBm with an $8$ dB antenna gain, and the handset antenna has $0$ dB. The path loss follows the log-distance model with $\\gamma=3.6$ from a free-space reference at $d_r=100$ m. Shadowing is log-normal with $\\sigma=7$ dB. The noise power in the band is $-103$ dBm, and the data service needs an SNR of $10$ dB.',
  parts:['Find the sensitivity $P_{\\min}$ of the handset.',
         'Find the fade margin that keeps $95\\%$ of the locations at the cell edge connected.',
         'Find the largest path loss allowed at the edge, and the largest cell radius.'],
  sol:'<b>Given.</b> $P_t=36$ dBm, $G_t=8$ dB, $G_r=0$ dB, $f_c=2.1$ GHz, $\\gamma=3.6$, $d_r=100$ m, $\\sigma=7$ dB, $N=-103$ dBm, $\\mathrm{SNR}_{\\min}=10$ dB, edge reliability $95\\%$.<br>'
     +'<b>Find.</b> $P_{\\min}$, $M$, $PL_{\\max}$ and $R$.<br>'
     +'<b>Method.</b> Shadowing makes the edge power Gaussian in dB, so a $5\\%$ outage needs $M=\\sigma Q^{-1}(0.05)$. The edge mean must be $P_{\\min}+M$. The budget and the model then give $R$.<br>'
     +'<b>Solution — (a).</b> $P_{\\min}=N+\\mathrm{SNR}_{\\min}=-103+10=-93$ dBm.<br>'
     +'<b>Solution — (b).</b> $Q^{-1}(0.05)=1.6449$, so $M=1.6449\\times7=11.51$ dB.<br>'
     +'<b>Solution — (c).</b> The edge mean must be $-93+11.51=-81.49$ dBm.'
     +'$$\\begin{aligned}PL_{\\max}&=P_t+G_t+G_r-\\bar P_r(R)\\\\&=36+8+0-(-81.49)\\\\&=125.49\\;\\text{dB}\\end{aligned}$$'
     +'The wavelength is $\\lambda=0.1429$ m, so the reference loss is $PL(100\\;\\text{m})=20\\log_{10}(4\\pi\\times100/0.1429)=78.89$ dB.'
     +'$$\\begin{aligned}78.89+36\\log_{10}\\frac{R}{100}&=125.49\\\\\\log_{10}\\frac{R}{100}&=\\frac{46.60}{36}=1.2944\\\\R&=100\\times10^{1.2944}=1970\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Check.</b> At $R=1970$ m the mean power is $44-78.89-36\\log_{10}19.70=44-78.89-46.60=-81.49$ dBm. Then $Q((-81.49+93)/7)=Q(1.645)=0.050$.',
  err:'Leaving out the margin and designing for $\\bar P_r(R)=P_{\\min}$. The radius becomes $4.1$ km, but half of the edge locations are then in outage.',
  teach:'Creative variant of the textbook shape with a log-distance model in place of free space, which gives a realistic radius.',
  figSol:()=>figDist({xr:[2,3.8], yr:[-120,-30], ylabel:'P_r\\;(\\text{dBm})',
    lines:[{f:v=>44-fspl(100,2.1e9)-36*(v-2), col:C.out}],
    h:-93, hLabel:'P_{\\min}=-93\\;\\text{dBm}', marks:[[LOG(1970),-81.49,'P_{\\min}+11.5\\;\\text{dB}']],
    vlines:[[LOG(1970),'R=1970\\;\\text{m}']], legend:[['out','$\\bar P_r(d)$']]}) },

{ id:'D1-15', module:'M1', type:'outage', src:'Goldsmith P2.19, P2.21',
  stem:'A cell has $\\gamma=3.5$ and shadowing with $\\sigma=8$ dB. The mean received power at the cell edge, a distance $R$ from the base station, is $4$ dB above the sensitivity.',
  parts:['Find the outage probability at the edge.',
         'Find the outage probability at $R/2$.',
         'By how many dB must the transmit power rise to keep the outage at the edge at $5\\%$?'],
  sol:'<b>Given.</b> $\\gamma=3.5$, $\\sigma=8$ dB, $M(R)=4$ dB.<br>'
     +'<b>Find.</b> $P_{\\text{out}}(R)$, $P_{\\text{out}}(R/2)$ and the power increase $\\Delta P$.<br>'
     +'<b>Method.</b> Moving inward from $R$ to $R/2$ raises the mean power by $10\\gamma\\log_{10}2$ dB. The outage at each point is $Q(M/\\sigma)$.<br>'
     +'<b>Solution — (a).</b> $P_{\\text{out}}(R)=Q(4/8)=Q(0.5)=0.309$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}M(R/2)&=4+35\\log_{10}2=4+10.54=14.54\\;\\text{dB}\\\\P_{\\text{out}}(R/2)&=Q(14.54/8)=Q(1.817)=0.035\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $Q^{-1}(0.05)=1.645$, so the edge needs $M=1.645\\times8=13.16$ dB.'
     +'$$\\Delta P=13.16-4=9.16\\;\\text{dB}$$<br>'
     +'<b>Check.</b> With $9.16$ dB more power the edge margin is $13.16$ dB and $Q(13.16/8)=Q(1.645)=0.050$.',
  err:'Halving the distance and adding $6$ dB, the free-space rule. With $\\gamma=3.5$ the gain is $10.5$ dB.',
  teach:'Creative variant. Parts (a) and (b) show how unequal the outage is across one cell, which motivates the coverage formula of type E.',
  figSol:()=>figBell({s:8, M:4, mL:'4\\;\\text{dB}', pL:'30.9\\%'}) },

{ id:'D1-16', module:'M1', type:'outage', src:'Goldsmith P2.21',
  stem:'A $2$ GHz macrocell transmits $33$ dBm with a total antenna gain of $12$ dB. The path loss is $80$ dB at $100$ m and then follows the log-distance model with $\\gamma=3.6$, with shadowing of $\\sigma=8$ dB. The handset needs $-100$ dBm.',
  parts:['Calculate the mean received power at $2$ km.',
         'Find the fade margin and the outage probability at $2$ km.',
         'Find the largest $\\sigma$ for which the outage at $2$ km stays at $10\\%$ or below.'],
  sol:'<b>Given.</b> $P_t=33$ dBm, $G_t+G_r=12$ dB, $PL(100\\;\\text{m})=80$ dB, $\\gamma=3.6$, $\\sigma=8$ dB, $P_{\\min}=-100$ dBm, $d=2$ km.<br>'
     +'<b>Find.</b> $\\bar P_r(2\\;\\text{km})$, $M$, $P_{\\text{out}}$ and the largest $\\sigma$ for $10\\%$.<br>'
     +'<b>Method.</b> The budget gives the mean. The outage is $Q(M/\\sigma)$, and a bound on outage is a bound on $M/\\sigma$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}PL(2\\;\\text{km})&=80+36\\log_{10}20=80+46.84=126.84\\;\\text{dB}\\\\\\bar P_r&=33+12-126.84=-81.84\\;\\text{dBm}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $M=-81.84-(-100)=18.16$ dB, so $P_{\\text{out}}=Q(18.16/8)=Q(2.27)=0.0116$.<br>'
     +'<b>Solution — (c).</b> The outage stays at $10\\%$ or below while $M/\\sigma\\ge Q^{-1}(0.1)=1.282$. Both sides are positive, so dividing keeps the direction:'
     +'$$\\sigma\\le\\frac{M}{1.282}=\\frac{18.16}{1.282}=14.17\\;\\text{dB}$$<br>'
     +'<b>Check.</b> With $\\sigma=14.17$ dB, $Q(18.16/14.17)=Q(1.282)=0.100$.',
  err:'Reading the outage as $1-Q(M/\\sigma)=0.988$. That is the probability of coverage at the point, not of outage.',
  teach:'Creative variant. Part (c) asks for the worst environment a design survives, the inverse of the usual question.',
  figSol:()=>figBell({s:8, M:18.16, mL:'M=18.2\\;\\text{dB}', pL:'1.2\\%'}) },

/* ---- E. The coverage of a whole cell -------------------------------- */

{ id:'D1-17', module:'M1', type:'cover', src:'Goldsmith P2.23',
  stem:'A microcell of radius $R=150$ m transmits $15$ dBm with isotropic antennas. The path loss is $40$ dB at $1$ m and then follows the log-distance model with $\\gamma=3.2$, with shadowing of $\\sigma=5$ dB. The receiver needs $P_{\\min}=-95$ dBm.',
  parts:['Calculate the mean received power at the cell edge.',
         'Find $a$ and $b$ of the coverage formula.',
         'Find the coverage percentage $C$ and compare it with the coverage at the edge.'],
  sol:'<b>Given.</b> $R=150$ m, $P_t=15$ dBm, $PL(1\\;\\text{m})=40$ dB, $\\gamma=3.2$, $\\sigma=5$ dB, $P_{\\min}=-95$ dBm.<br>'
     +'<b>Find.</b> $\\bar P_r(R)$, $a$, $b$ and $C$.<br>'
     +'<b>Method.</b> The coverage formula averages the probability of coverage over the whole cell area, so it fits this question. It needs the edge mean and two numbers. $a=-M/\\sigma$ is the edge margin in units of $\\sigma$ with its sign reversed, and $b$ measures how fast the mean rises inward.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\bar P_r(R)&=15-40-32\\log_{10}150\\\\&=15-40-69.63\\\\&=-94.63\\;\\text{dBm}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}a&=\\frac{P_{\\min}-\\bar P_r(R)}{\\sigma}=\\frac{-95+94.63}{5}=-0.073\\\\b&=\\frac{10\\gamma\\log_{10}e}{\\sigma}=\\frac{32\\times0.4343}{5}=2.78\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\frac{2-2ab}{b^2}&=\\frac{2+0.406}{7.73}=0.311\\\\\\frac{2-ab}{b}&=\\frac{2+0.203}{2.78}=0.793\\\\C&=Q(-0.073)+e^{0.311}Q(0.793)\\\\&=0.529+1.365\\times0.214\\\\&=0.821\\end{aligned}$$'
     +'About $82\\%$ of the area is covered, while only $1-Q(0.073)=52.9\\%$ of the edge locations are covered.<br>'
     +'<b>Check.</b> The edge is almost exactly at $P_{\\min}$, so $a\\approx0$. With $a=0$ the formula gives $\\tfrac12+e^{2/b^2}Q(2/b)=0.5+1.295\\times0.236=0.806$, a little below $0.821$ as it should be.',
  err:'Using $\\log_{10}e$ in $b$ as $\\ln10=2.30$ instead of $0.4343$. That makes $b$ five times too large and $C$ close to $1$.',
  teach:'Close variant of the textbook shape with a new number set. An edge almost at the sensitivity shows that the cell average is far better than the edge.',
  figSol:()=>figCoverM({g:3.2, s:5, marks:[0.37], Mmax:14}) },

{ id:'D1-18', module:'M1', type:'cover', src:'Goldsmith P2.24',
  stem:'A dense urban cell has a path-loss exponent $\\gamma=5$ and shadowing with $\\sigma=10$ dB. The mean received power at the cell edge is $15$ dB above the sensitivity.',
  parts:['Find $a$ and $b$.',
         'Find the coverage at the edge.',
         'Find the coverage percentage $C$ of the cell.'],
  sol:'<b>Given.</b> $\\gamma=5$, $\\sigma=10$ dB, $\\bar P_r(R)-P_{\\min}=15$ dB.<br>'
     +'<b>Find.</b> $a$, $b$, the edge coverage and $C$.<br>'
     +'<b>Method.</b> The question asks for the share of the cell area, so the coverage formula fits. A positive edge margin makes $a$ negative.<br>'
     +'<b>Solution — (a).</b> $$a=\\frac{-15}{10}=-1.5,\\qquad b=\\frac{50\\times0.4343}{10}=2.17$$<br>'
     +'<b>Solution — (b).</b> $1-Q(1.5)=Q(-1.5)=0.933$.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\frac{2-2ab}{b^2}&=\\frac{2+6.51}{4.715}=1.806\\\\\\frac{2-ab}{b}&=\\frac{2+3.26}{2.17}=2.42\\\\C&=0.933+e^{1.806}Q(2.42)\\\\&=0.933+6.08\\times0.00776\\\\&=0.980\\end{aligned}$$<br>'
     +'<b>Check.</b> $C$ lies between the edge coverage $0.933$ and $1$, as it must for $a<0$.',
  err:'Taking $a=+1.5$. The definition is $a=(P_{\\min}-\\bar P_r(R))/\\sigma$; with the mean above the sensitivity, $a$ is negative.',
  teach:'Close variant of the textbook shape. Large margins make $C$ close to the edge value; the second term matters less.',
  figSol:()=>figCoverM({g:5, s:10, marks:[15], Mmax:20}) },

{ id:'D1-19', module:'M1', type:'cover', src:'Goldsmith P2.25',
  stem:'A microcell is designed so that the mean received power at the edge equals the sensitivity ($a=0$). Measurements in a city give path-loss exponents from $2.5$ to $4.5$ and shadowing deviations from $5$ to $10$ dB.',
  parts:['Which pair $(\\gamma,\\sigma)$ in these ranges gives the best coverage? Find $C$ for it.',
         'Which pair gives the worst coverage? Find $C$ for it.',
         'Find $C$ at the middle of both ranges.'],
  sol:'<b>Given.</b> $a=0$; $2.5\\le\\gamma\\le4.5$; $5\\le\\sigma\\le10$ dB.<br>'
     +'<b>Find.</b> The best and worst pairs, their $C$, and $C$ at $(3.5,\\,7.5)$.<br>'
     +'<b>Method.</b> With $a=0$, $C=\\tfrac12+e^{2/b^2}Q(2/b)$ depends only on $b=10\\gamma\\log_{10}e/\\sigma$, and it grows with $b$. So the best case has the largest $\\gamma$ and the smallest $\\sigma$.<br>'
     +'<b>Solution — (a).</b> $\\gamma=4.5$, $\\sigma=5$ dB: $b=45\\times0.4343/5=3.909$, so $b^2=15.28$ and $2/b=0.5117$.'
     +'$$\\begin{aligned}C&=0.5+e^{2/15.28}\\,Q(0.5117)\\\\&=0.5+1.140\\times0.3044\\\\&=0.847\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $\\gamma=2.5$, $\\sigma=10$ dB: $b=25\\times0.4343/10=1.086$, so $b^2=1.179$ and $2/b=1.8421$.'
     +'$$\\begin{aligned}C&=0.5+e^{2/1.179}\\,Q(1.8421)\\\\&=0.5+5.455\\times0.03273\\\\&=0.679\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $\\gamma=3.5$, $\\sigma=7.5$ dB: $b=35\\times0.4343/7.5=2.027$, so $b^2=4.108$ and $2/b=0.9868$.'
     +'$$\\begin{aligned}C&=0.5+e^{2/4.108}\\,Q(0.9868)\\\\&=0.5+1.627\\times0.1619\\\\&=0.763\\end{aligned}$$<br>'
     +'<b>Check.</b> All three lie between $0.5$, the edge value, and $1$. A steep exponent helps here because it makes the power rise fast inward from the edge.',
  err:'Assuming that a small exponent gives the best coverage because the signal travels further. With $a=0$ the edge is fixed, and a large $\\gamma$ raises the power inside the cell faster.',
  teach:'Close variant of the textbook shape with new ranges. The result that a larger $\\gamma$ improves coverage surprises most students and is worth discussing.',
  figSol:()=>figCoverS({gs:[2.5,3.5,4.5], below:['0.679'], side:['0.763'], marks:[[4.5,5,'0.847'],[2.5,10,'0.679'],[3.5,7.5,'0.763']]}) },

{ id:'D1-20', module:'M1', type:'cover', src:'Goldsmith P2.24',
  stem:'An operator wants at least $95\\%$ of the area of each cell covered. The environment has $\\gamma=4$ and $\\sigma=7$ dB. Two designs are compared: one with the edge mean $5$ dB above the sensitivity and one with $7$ dB.',
  parts:['Find $b$.',
         'Find $C$ for the $5$ dB design.',
         'Find $C$ for the $7$ dB design, and say which design meets the target.',
         'Find the edge coverage of the design that meets the target.'],
  sol:'<b>Given.</b> $\\gamma=4$, $\\sigma=7$ dB, edge margins $5$ dB and $7$ dB, target $C\\ge0.95$.<br>'
     +'<b>Find.</b> $b$, $C$ for each design and the edge coverage of the chosen one.<br>'
     +'<b>Method.</b> $b$ is the same for both designs. Each margin $M$ gives $a=-M/\\sigma$.<br>'
     +'<b>Solution — (a).</b> $b=40\\times0.4343/7=2.48$.<br>'
     +'<b>Solution — (b).</b> $a=-5/7=-0.714$.'
     +'$$\\begin{aligned}\\frac{2-2ab}{b^2}&=\\frac{2+3.545}{6.159}=0.900\\\\\\frac{2-ab}{b}&=\\frac{2+1.773}{2.48}=1.5202\\\\C&=Q(-0.714)+e^{0.900}Q(1.5202)\\\\&=0.762+2.461\\times0.0642\\\\&=0.921\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $a=-1$.'
     +'$$\\begin{aligned}\\frac{2-2ab}{b^2}&=\\frac{2+4.963}{6.159}=1.131\\\\\\frac{2-ab}{b}&=\\frac{2+2.48}{2.48}=1.806\\\\C&=Q(-1)+e^{1.131}Q(1.806)\\\\&=0.841+3.098\\times0.0355\\\\&=0.951\\end{aligned}$$'
     +'Only the $7$ dB design meets $95\\%$.<br>'
     +'<b>Check.</b> Its edge coverage is $Q(-1)=1-Q(1)=0.841$, so $84\\%$ at the edge gives $95\\%$ over the area.',
  err:'Requiring $95\\%$ at the edge, which needs $M=1.645\\times7=11.5$ dB. That meets an edge target, not an area target, and costs $4.5$ dB more power than needed.',
  teach:'Creative variant. Part (d) shows the gap between an edge target and an area target in one number.',
  figSol:()=>figCoverM({g:4, s:7, marks:[5,7], Mmax:16}) }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M1 = [

{ id:'m1-drill', module:'M1', nav:'Chapter 1 · practice questions',
  title:'Chapter 1 — practice questions',
  objective:'Twenty open-ended questions with worked solutions on link budgets, path-loss models, shadowing outage and cell coverage.',
  keywords:'practice questions chapter 1 link budget noise floor friis free space two-ray critical distance log-distance hata indoor partition shadowing outage fade margin coverage',
  steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 1 · Practice D1-01 … D1-20'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. Write every budget in dB and every distance in the unit its model takes. An outage is one tail of a Gaussian, read from the $Q$ table. The coverage of a cell is better than the coverage at its edge.'},
  {t:'rule', short:true},
  {t:'drill', module:'M1'}
]}

];
})();
