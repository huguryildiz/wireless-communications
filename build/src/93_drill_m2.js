/* ==========================================================================
   Practice questions — Module 2.

   Twenty questions in examination form on Rayleigh outage and the fade
   margin, Rician fading and the K factor, the Doppler shift and the
   coherence time, the power delay profile and the coherence bandwidth, and
   the four kinds of channel. Each one is a statement and three or four
   lettered parts, and each worked solution ends in a figure that shows the
   answer. The worked solution is hidden until the reader asks for it.

   The course has no examination papers yet, so the shapes come from the
   end-of-chapter problems of Goldsmith, Wireless Communications (2005),
   Chapter 3. Every statement is written anew and every number set is new;
   `src` names the problem the shape follows and renders only in the
   full (unpublished) copy. Every number a solution states is re-derived by an
   independent route in verify/drills_m2.py.
   ========================================================================== */
(function(){
const P = PLOT, C = P.COL;
const LOG = Math.log10, PI = Math.PI, EXP = Math.exp, SQ = Math.sqrt;

/* ---- the physics the figures draw from ---------------------------------- */
/* Rayleigh outage: the chance that the power is more than M dB below its mean */
const ray = M => 1 - EXP(-Math.pow(10, -M/10));
/* the power CDF of a Rician channel, P(|h|^2 < x times the mean), for linear K:
   a Poisson mixture of gamma CDFs */
function ricCdf(x, K){
  if(K <= 0) return 1 - EXP(-x);
  const y = (K+1)*x; let tot = 0, pj = EXP(-K), term = 1, cum = 1;
  for(let j=0; j<200; j++){ tot += pj*(1 - EXP(-y)*cum); pj *= K/(j+1); term *= y/(j+1); cum += term; }
  return tot;
}
const kLin = kdb => Math.pow(10, kdb/10);
/* outage at a margin M dB for a K factor in dB; null is Rayleigh */
const outK = (M, kdb) => kdb == null ? ray(M) : ricCdf(Math.pow(10, -M/10), kLin(kdb));
/* Bessel function J0 by its integral definition (midpoint rule) */
const J0 = x => { let s = 0; const n = 400; for(let i=0;i<n;i++) s += Math.cos(x*Math.sin(PI*(i+0.5)/n)); return s/n; };

/* ---- figure helpers ------------------------------------------------------
   Every figure below is a function called when its solution is drawn, so it
   takes the palette in force. A legend is a card inside the plot it keys. */
const mdL = l => (typeof RENDER !== 'undefined' ? RENDER.md : window.renderInline)(l);
const legend = (items, at) => `<div class="legend in-plot lg-at-${at||'tr'}">${items.map(([c,l,d])=>
  `<i class="lg-${c}${d==='dot'?' lg-dot':d?' lg-dash':''}">${mdL(l)}</i>`).join('')}</div>`;
const panel = (svg, lg) => `<div style="position:relative">${svg}${lg||''}</div>`;
const SZ = o => Object.assign({w:700, h:300, pad:{l:64,r:26,t:26,b:44}, zeroAxes:false}, o);
/* a thin guide line in the grid colour, drawn under the data */
const guideH = (a, v) => a.under(`<line x1="${a.x0}" y1="${a.sy(v).toFixed(2)}" x2="${a.x1}" y2="${a.sy(v).toFixed(2)}" stroke="${C.grid}" stroke-width="1"/>`);

/* Outage against the margin on a log axis. The axis plots log10(P) + 4, so
   that it stays clear of zero and its tick numbers sit on the frame. `ks`
   lists K in dB (null is Rayleigh); `marks` holds [M, P, label, anchor, dy]. */
const LO = 4, LY = p => LOG(p) + LO;
const LTICK = {1:'0.001', 2:'0.01', 3:'0.1', 4:'1'};
function figOut(o){
  const a = P.Axes(SZ({h:o.h||330, xr:[0, o.Mmax||35], yr:[o.ylo||0.75, 4.12], xlabel:'M\\;(\\text{dB})',
    ylabel:'P_{\\text{out}}', xstep:5, yticksOverride:[1,2,3,4], ytickfmt:v=>LTICK[Math.round(v)]||''}));
  for(let d=1; d<=3; d++) for(let m=2; m<=9; m++) guideH(a, d + LOG(m));
  const ks = o.ks || [null], cols = o.cols || [C.err];
  (o.hl||[]).forEach(p=> a.hline(LY(p), {color:C.err, dash:'6 4', opacity:0.9}));
  if(o.approx) a.curve(M=>LY(Math.pow(10, -M/10)), {color:C.slate, width:1.8, dash:'6 4'});
  ks.forEach((k, i)=> a.curve(M=>LY(outK(M, k)), {color:cols[i], width:2.4, n:600}));
  (o.marks||[]).forEach(([M, p, t, an, dy])=>{ a.point(M, LY(p), {color:C.out, r:4.5});
    if(t) a.note(M + (an==='end' ? -0.5 : 0.5), LY(p), t, {tex:true, color:C.out, anchor:an||'start', dy:dy==null ? (an==='end' ? 22 : -10) : dy}); });
  /* a reading written in a free part of the chart, above the Rayleigh curve */
  (o.box||[]).forEach(([x, p, t])=> a.note(x, LY(p), t, {tex:true, color:C.out}));
  return panel(a.svg(), o.legend ? legend(o.legend, o.lgAt) : '');
}
/* the reading chart of Rician outage for K = 3, 6, 9 and 12 dB with Rayleigh */
const RK = [null, 3, 6, 9, 12];
const rcols = () => [C.err, C.h, C.mid, C.slate, C.in];
const RLEG = [['err','Rayleigh'],['h','$K=3$ dB'],['mid','$K=6$ dB'],['slate','$K=9$ dB'],['in','$K=12$ dB']];
const figRic = o => figOut(Object.assign({ks:RK, cols:rcols(), legend:RLEG, Mmax:32}, o||{}));

/* The Rayleigh envelope density for mean power 1, against z/z_rms, with the
   tail below z0 and the tail above z1 filled. */
function figEnv(o){
  const p = z => 2*z*EXP(-z*z);
  const a = P.Axes(SZ({xr:[0, 3], yr:[0, 1.05], xlabel:'z/z_{\\text{rms}}', ylabel:'z_{\\text{rms}}\\,p(z)', xstep:0.5, ystep:0.25}));
  a.area(p, 0, o.z0, {color:C.dec.err});
  a.area(p, o.z1, 3, {color:C.dec.mid});
  a.curve(p, {color:C.out, width:2.6});
  a.vline(o.z0, {color:C.err, dash:'6 4', opacity:1}); a.vline(o.z1, {color:C.mid, dash:'6 4', opacity:1});
  const zm = SQ(0.5); a.point(zm, p(zm), {color:C.out});
  a.note(zm, p(zm), '0.707', {tex:true, color:C.out, anchor:'middle', dy:-12});
  a.note(o.z0 + 0.04, 0.95, o.l0, {tex:true, color:C.err});
  a.note(o.z1 + 0.06, 0.3, o.l1, {tex:true, color:C.mid});
  return a.svg();
}

/* The Doppler shift f_D cos(theta) of one path against its arrival angle.
   The curve crosses zero, so the axis is drawn OFF higher and relabelled. */
function figDop(o){
  const fd = o.fd, OFF = 2*fd;
  const a = P.Axes(SZ({xr:[0, 180], yr:[-1.3*fd+OFF, 1.35*fd+OFF], xlabel:'\\theta\\;(\\text{deg})', ylabel:'f_i\\;(\\text{Hz})',
    xticksOverride:[0,30,60,90,120,150,180], yticksOverride:[-fd+OFF, OFF, fd+OFF], ytickfmt:v=>P.fmt(v-OFF, 4)}));
  a.hline(OFF, {color:C.muted, dash:'2 3', opacity:1});
  a.curve(t=>fd*Math.cos(t*PI/180) + OFF, {color:C.mid, width:2.6});
  o.pts.forEach(([t, lab, an, dy])=>{ const v = fd*Math.cos(t*PI/180) + OFF; a.point(t, v, {color:C.out, r:4.5});
    a.note(t + (an==='end' ? -3 : 3), v, lab, {tex:true, color:C.out, anchor:an||'start', dy:dy==null ? -10 : dy}); });
  return panel(a.svg(), legend([['mid','$f_D\\cos\\theta$']], 'tc'));
}

/* The time correlation J0(2 pi f_D tau), drawn 2 higher so the zero line sits inside. */
function figJ0(o){
  const OFF = 2;
  const a = P.Axes(SZ({xr:[0, 1.6], yr:[-0.55+OFF, 1.15+OFF], xlabel:'f_D\\tau', ylabel:'A(\\tau)/\\bar P',
    xticksOverride:[0,0.2,0.4,0.6,0.8,1,1.2,1.4,1.6], yticksOverride:[-0.4+OFF,OFF,0.5+OFF,1+OFF], ytickfmt:v=>P.fmt(v-OFF, 2)}));
  [-0.2,0.2,0.4,0.6,0.8].forEach(v=>guideH(a, v+OFF));
  a.hline(OFF, {color:C.muted, dash:'2 3', opacity:1});
  a.curve(x=>J0(2*PI*x) + OFF, {color:C.mid, width:2.6, n:500});
  (o && o.marks || []).forEach(([x, y, t, an, dy])=>{ a.point(x, y+OFF, {color:C.out, r:4.5});
    a.note(x + (an==='end' ? -0.03 : 0.03), y+OFF, t, {tex:true, color:C.out, anchor:an||'start', dy:dy==null ? -10 : dy}); });
  return a.svg();
}

/* A power delay profile as stems, with the mean delay and one RMS delay
   spread to its right. `pts` holds [delay, relative power]. */
function figPdp(o){
  const a = P.Axes(SZ({xr:o.xr, yr:[0, 1.45], xlabel:o.xlabel, ylabel:'P(\\tau)/P_0', xstep:o.xstep, ystep:0.25}));
  a.stem(o.pts, {color:C.h});
  if(o.mu != null){
    a.vline(o.mu, {color:C.mid, dash:'6 4', opacity:1});
    a.span(o.mu, o.mu + o.sd, 1.2, o.sdL, {tex:true, color:C.mid});
    a.note(o.mu + 0.015*(o.xr[1]-o.xr[0]), 0.72, o.muL, {tex:true, color:C.mid});
  }
  return a.svg();
}

/* B/B_c on a log axis for a set of systems, with the flat and selective
   regions of the course rule. The axis plots log10(B/B_c) + 4. */
function figRatio(o){
  const OFF = 4, n = o.items.length;
  const a = P.Axes(SZ({xr:[0, n], yr:[-2+OFF, 1.6+OFF], xlabel:'B', ylabel:'B/B_c',
    xticksOverride:o.items.map((_, i)=>i+0.5), xtickfmt:v=>o.items[Math.floor(v)][0],
    yticksOverride:[-2+OFF,-1+OFF,OFF,1+OFF], ytickfmt:v=>({2:'0.01',3:'0.1',4:'1',5:'10'})[Math.round(v)]||''}));
  a.rect(0, -2+OFF, n, LOG(0.2)+OFF, {fill:C.dec.out});
  a.rect(0, LOG(5)+OFF, n, 1.6+OFF, {fill:C.dec.err});
  a.hline(LOG(0.2)+OFF, {color:C.out, dash:'6 4', opacity:1}); a.hline(LOG(5)+OFF, {color:C.err, dash:'6 4', opacity:1});
  o.items.forEach(([, r, t], i)=>{ a.point(i+0.5, LOG(r)+OFF, {color:C.mid, r:5});
    a.note(i+0.58, LOG(r)+OFF, t, {tex:true, color:C.mid, dy:-10}); });
  a.note(0.04, -1.8+OFF, '\\text{flat}', {tex:true, color:C.out});
  a.note(0.04, 1.4+OFF, '\\text{selective}', {tex:true, color:C.err});
  return a.svg();
}

/* A symbol-rate axis, log10 of symbols per second, with one row of coloured
   segments per design. `rows` holds {y, segs:[[from, to, colour key, label]]}. */
function figRate(o){
  const a = P.Axes(SZ({h:o.h||300, xr:[1, 8], yr:[0, o.top||2], xlabel:'R_s\\;(\\text{symbol/s})', ylabel:'',
    xticksOverride:[1,2,3,4,5,6,7,8], xtickfmt:v=>({1:'10',2:'100',3:'1 k',4:'10 k',5:'100 k',6:'1 M',7:'10 M',8:'100 M'})[Math.round(v)],
    yticksOverride:[]}));
  o.rows.forEach(r=>{
    r.segs.forEach(([x0, x1, k])=> a.rect(x0, r.y-0.16, x1, r.y+0.16, {fill:C.dec[k], stroke:C[k], width:1.6}));
    r.segs.forEach(([x0, x1, k, t, up])=>{ if(t) a.note((x0+x1)/2, r.y + (up ? 0.16 : -0.16), t, {tex:true, color:C[k], anchor:'middle', dy:up ? -9 : 22, fs:13}); });
    if(r.name) a.note(1.05, r.y + 0.45, r.name, {tex:true, color:C.ink, fs:13});
  });
  (o.cuts||[]).forEach(([x, t])=>{ a.vline(x, {color:C.ink, dash:'2 3', opacity:0.7}); });
  return a.svg();
}

/* ======================================================================
   The question types.
   ====================================================================== */
CONTENT.DRILLTYPES.M2 = [
  { k:'rayleigh', name:'Rayleigh outage and the fade margin',
    asks:'A mean received power and a threshold are given, or a target reliability. Find the outage probability, the fade margin or the mean power and transmit power needed.',
    method:['In Rayleigh fading the power $x=|h|^2$ is exponential with mean $\\bar P$, and the envelope $z=|h|$ is Rayleigh.',
            'The outage at a margin $M=\\bar P-P_0$ in dB is $P_{\\text{out}}=1-e^{-10^{-M/10}}$. For $M\\ge10$ dB it is close to $10^{-M/10}$.',
            'For a reliability $R$, invert: $M=-10\\log_{10}(-\\ln R)$. Then $\\bar P=P_0+M$, and the budget gives the transmit power.'],
    go:'m2-margin' },

  { k:'rician', name:'Rician fading and the K factor',
    asks:'The powers of the strong path and of the scattered paths are given, or $K$ and the mean power. Find $K$, the share of each part, or the outage from the Rician chart.',
    method:['$K=s^2/2\\sigma^2$ and $\\bar P=s^2+2\\sigma^2$. In dB, $K$ is the difference of the two powers in dBm.',
            'The strong path carries the share $K/(K+1)$ of $\\bar P$ and the scattered paths $1/(K+1)$.',
            'Read a Rician margin or outage from the chart. When the strong path is blocked, the rest is Rayleigh with mean $2\\sigma^2$.'],
    go:'m2-kfactor' },

  { k:'doppler', name:'The Doppler shift and the coherence time',
    asks:'A speed and a carrier are given, or the measured shifts of some paths. Find $f_D$, the shift of a path, the coherence time, and how a packet or a symbol compares with it.',
    method:['$f_D=v/\\lambda=vf_c/c$ with $v$ in m/s. A path at angle $\\theta$ to the motion is shifted by $f_D\\cos\\theta$.',
            'The coherence time is $T_c\\approx1/f_D$. With paths from all directions, the correlation is $J_0(2\\pi f_D\\tau)$.',
            'A duration much shorter than $T_c$ sees one channel state. A duration longer than $T_c$ sees several.'],
    go:'m2-ex-packet' },

  { k:'pdp', name:'The power delay profile and the coherence bandwidth',
    asks:'A set of echoes with delays and powers is given, or a geometry or an exponential profile. Find the mean delay, the RMS delay spread and the coherence bandwidth.',
    method:['Convert the powers to linear units and divide by their sum to get the weights $p_i$.',
            '$\\mu_\\tau=\\sum p_i\\tau_i$ and $\\sigma_\\tau^2=\\sum p_i\\tau_i^2-\\mu_\\tau^2$. A shift of every delay moves $\\mu_\\tau$ and leaves $\\sigma_\\tau$ unchanged.',
            'The coherence bandwidth is $B_c\\approx1/\\sigma_\\tau$. A direct path plus one echo of delay $\\tau$ has notches $1/\\tau$ apart.'],
    go:'m2-ex-pdp-b' },

  { k:'classify', name:'Flat or selective, slow or fast',
    asks:'A delay spread, a speed, a carrier and the signal of a system are given. Classify the channel, or find the symbol rates for which it is of a given kind.',
    method:['Frequency test: $B/B_c\\le0.2$ is flat and $B/B_c\\ge5$ is selective, with $B_c\\approx1/\\sigma_\\tau$ and $B\\approx1/T_s$.',
            'Time test: $T_s\\ll T_c$ is slow fading and $T_s>T_c$ is fast fading, with $T_c\\approx1/f_D$.',
            'The two tests are independent. Combine them to place the link in one of the four kinds of channel.'],
    go:'m2-four' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. Rayleigh outage and the fade margin ------------------------- */

{ id:'D2-01', module:'M2', type:'rayleigh', src:'Goldsmith P3.6',
  stem:'A narrowband link sees Rayleigh fading. The mean received power, averaged over a few wavelengths, is $\\bar P=-72$ dBm. The receiver fails when the instantaneous power falls below a threshold $P_0$.',
  parts:['Find the outage probability for $P_0=-85$ dBm.',
         'Find the outage probability for $P_0=-78$ dBm.',
         'For each threshold, compare the exact outage with the approximation $P_{\\text{out}}\\approx10^{-M/10}$. Say when the approximation can be used.'],
  sol:'<b>Given.</b> Rayleigh fading, $\\bar P=-72$ dBm; thresholds $P_0=-85$ dBm and $P_0=-78$ dBm.<br>'
     +'<b>Find.</b> $P_{\\text{out}}$ for each threshold, and the error of the approximation $10^{-M/10}$.<br>'
     +'<b>Method.</b> In Rayleigh fading the power $x$ is exponential with mean $\\bar P$, so $P_{\\text{out}}=P(x<P_0)=1-e^{-P_0/\\bar P}$. A margin of $M$ dB gives $P_0/\\bar P=10^{-M/10}$.<br>'
     +'<b>Solution — (a).</b> The margin is $M=\\bar P-P_0=-72-(-85)=13$ dB.'
     +'$$\\begin{aligned}\\frac{P_0}{\\bar P}&=10^{-1.3}=0.0501\\\\P_{\\text{out}}&=1-e^{-0.0501}\\\\&=0.0489\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The margin is $M=-72-(-78)=6$ dB.'
     +'$$\\begin{aligned}\\frac{P_0}{\\bar P}&=10^{-0.6}=0.251\\\\P_{\\text{out}}&=1-e^{-0.251}\\\\&=0.222\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The approximation gives $10^{-M/10}$ itself. At $13$ dB it gives $0.0501$ against $0.0489$, which is $2.5\\%$ too high. At $6$ dB it gives $0.251$ against $0.222$, which is $13\\%$ too high.'
     +' The approximation uses $1-e^{-y}\\approx y$, which holds only for small $y$. Use it for margins of $10$ dB or more.<br>'
     +'<b>Check.</b> Run part (a) backwards with the margin formula. $-\\ln(1-0.0489)=0.0501$, and $-10\\log_{10}0.0501=13.0$ dB, the margin we started from.',
  err:'Writing $P_0/\\bar P=10^{+M/10}$, with the sign of the exponent lost: $10^{1.3}=20$. Then $1-e^{-20}\\approx1$, and the link looks as if it were always in outage.',
  teach:'Close variant of the textbook shape with new powers. Part (c) shows where the one-decade-per-$10$-dB rule of the scenes starts to fail.',
  figSol:()=>figOut({approx:true, marks:[[13, ray(13), '0.0489','end'],[6, ray(6), '0.222','end']],
    legend:[['err','exact $1-e^{-10^{-M/10}}$'],['slate','$10^{-M/10}$',1]]}) },

{ id:'D2-02', module:'M2', type:'rayleigh', src:'Goldsmith P3.7',
  stem:'A sensor link sees Rayleigh fading. Its receiver needs at least $P_0=-88$ dBm. The application tolerates an outage probability of $0.5\\%$.',
  parts:['Find the fade margin $M$ and the mean received power $\\bar P$ needed.',
         'The tolerance is tightened to $0.05\\%$. Find the new margin and mean power.',
         'The link budget actually gives $\\bar P=-70$ dBm. Find the outage probability it achieves.'],
  sol:'<b>Given.</b> Rayleigh fading, $P_0=-88$ dBm; outage targets $0.5\\%$ and $0.05\\%$; in (c) $\\bar P=-70$ dBm.<br>'
     +'<b>Find.</b> $M$ and $\\bar P$ for each target, and $P_{\\text{out}}$ at $\\bar P=-70$ dBm.<br>'
     +'<b>Method.</b> The reliability is $R=1-P_{\\text{out}}=e^{-10^{-M/10}}$. A target fixes $R$, so the formula is solved for $M$: $M=-10\\log_{10}(-\\ln R)$. The mean must sit $M$ dB above $P_0$.<br>'
     +'<b>Solution — (a).</b> $R=0.995$.'
     +'$$\\begin{aligned}-\\ln0.995&=0.005013\\\\M&=-10\\log_{10}0.005013=23.0\\;\\text{dB}\\\\\\bar P&=P_0+M=-88+23.0=-65.0\\;\\text{dBm}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $R=0.9995$.'
     +'$$\\begin{aligned}-\\ln0.9995&=0.0005001\\\\M&=-10\\log_{10}0.0005001=33.0\\;\\text{dB}\\\\\\bar P&=-88+33.0=-55.0\\;\\text{dBm}\\end{aligned}$$'
     +'Ten times less outage costs $10$ dB more mean power.<br>'
     +'<b>Solution — (c).</b> The margin is $M=-70-(-88)=18$ dB.'
     +'$$\\begin{aligned}10^{-1.8}&=0.0158\\\\P_{\\text{out}}&=1-e^{-0.0158}=0.0157\\end{aligned}$$'
     +'The link is in outage about $1.6\\%$ of the time, so it misses the $0.5\\%$ target.<br>'
     +'<b>Check.</b> Put the margin of (a) back into the outage formula. $10^{-2.3}=0.005012$ and $1-e^{-0.005012}=0.00500$, the $0.5\\%$ target.',
  err:'Subtracting the margin from the threshold, $\\bar P=-88-23.0=-111.0$ dBm. The mean must lie above the threshold, so the margin is added.',
  teach:'Close variant of the textbook shape. Parts (a) and (b) make the rule of $10$ dB per decade of outage concrete.',
  figSol:()=>figOut({ylo:0.45, marks:[[23, ray(23), '23.0\\;\\text{dB}'],[33, ray(33)],[18, ray(18), '0.0157','end']], box:[[23.5, 0.0006, '33.0\\;\\text{dB}']],
    hl:[0.005, 0.0005], legend:[['err','Rayleigh $P_{\\text{out}}(M)$']]}) },

{ id:'D2-03', module:'M2', type:'rayleigh', src:'Goldsmith P3.5',
  stem:'In Rayleigh fading the envelope $z=|h|$ has the density $p(z)=(2z/\\bar P)\\,e^{-z^2/\\bar P}$ for $z\\ge0$, and its rms value is $z_{\\text{rms}}=\\sqrt{\\bar P}$. A detector fails when the envelope drops below $0.2\\,z_{\\text{rms}}$.',
  parts:['Integrate the density to find $P(z<z_0)$ for a general level $z_0$.',
         'Find the probability that the detector fails, and the matching fade margin in dB.',
         'Find the envelope at which $p(z)$ peaks, as a multiple of $z_{\\text{rms}}$.',
         'Find the probability that the envelope exceeds $2\\,z_{\\text{rms}}$.'],
  sol:'<b>Given.</b> $p(z)=(2z/\\bar P)e^{-z^2/\\bar P}$, $z\\ge0$; $z_{\\text{rms}}=\\sqrt{\\bar P}$; failure below $0.2\\,z_{\\text{rms}}$.<br>'
     +'<b>Find.</b> $P(z<z_0)$, the failure probability and margin, the peak of $p(z)$ and $P(z>2z_{\\text{rms}})$.<br>'
     +'<b>Method.</b> A probability is the area under the density. The substitution $u=z^2/\\bar P$ turns each area into an integral of $e^{-u}$.<br>'
     +'<b>Solution — (a).</b> Put $u=z^2/\\bar P$, so $du=(2z/\\bar P)\\,dz$. The limits $0$ and $z_0$ become $0$ and $z_0^2/\\bar P$.'
     +'$$\\begin{aligned}P(z<z_0)&=\\int_0^{z_0}\\frac{2z}{\\bar P}e^{-z^2/\\bar P}dz\\\\&=\\int_0^{z_0^2/\\bar P}e^{-u}du\\\\&=\\big[-e^{-u}\\big]_0^{z_0^2/\\bar P}\\\\&=1-e^{-z_0^2/\\bar P}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> With $z_0=0.2\\,z_{\\text{rms}}$, $z_0^2/\\bar P=0.2^2=0.04$.'
     +'$$\\begin{aligned}P(z<z_0)&=1-e^{-0.04}=0.0392\\\\M&=-10\\log_{10}0.04=14.0\\;\\text{dB}\\end{aligned}$$'
     +'The envelope ratio is squared because the margin is a ratio of powers.<br>'
     +'<b>Solution — (c).</b> Set the derivative of the density to zero.'
     +'$$\\begin{aligned}\\frac{dp}{dz}&=\\frac{2}{\\bar P}e^{-z^2/\\bar P}\\Big(1-\\frac{2z^2}{\\bar P}\\Big)=0\\\\z^2&=\\frac{\\bar P}{2}\\\\z&=\\frac{z_{\\text{rms}}}{\\sqrt2}=0.707\\,z_{\\text{rms}}\\end{aligned}$$'
     +'The most likely envelope lies below the rms value, as the skewed shape of the density shows.<br>'
     +'<b>Solution — (d).</b> The complement of part (a) with $z_0=2z_{\\text{rms}}$, so $z_0^2/\\bar P=4$:'
     +'$$P(z>2z_{\\text{rms}})=e^{-4}=0.0183$$<br>'
     +'<b>Check.</b> For (b), expand $1-e^{-y}=y-y^2/2+y^3/6-\\dots$ with $y=0.04$: $0.04-0.0008+0.0000107=0.0392107$, which rounds to $0.0392$. For (d), $e^{4}=54.6$, and $1/54.6=0.0183$.',
  err:'Putting the envelope ratio straight into the margin, $-10\\log_{10}0.2=7.0$ dB. An envelope ratio is squared first, so $0.2$ is a margin of $14.0$ dB.',
  teach:'Creative variant built on the textbook derivation of the Rayleigh and exponential densities. It practises the substitution that the margin formula rests on.',
  figSol:()=>figEnv({z0:0.2, z1:2, l0:'0.0392', l1:'0.0183'}) },

{ id:'D2-04', module:'M2', type:'rayleigh', src:'Goldsmith P3.7',
  stem:'A $10$ dBm transmitter feeds a link with a total antenna gain of $4$ dB and a mean path loss of $98$ dB. The receiver needs $-100$ dBm. The local power sees Rayleigh fading.',
  parts:['Find the mean received power and the fade margin.',
         'Find the outage probability, and the average time the link spends in outage in one hour.',
         'Find the transmit power that gives a reliability of $99.9\\%$.'],
  sol:'<b>Given.</b> $P_t=10$ dBm, $G_t+G_r=4$ dB, $\\overline{PL}=98$ dB, $P_0=-100$ dBm, Rayleigh fading; target $99.9\\%$ in (c).<br>'
     +'<b>Find.</b> $\\bar P$, $M$, $P_{\\text{out}}$, the time in outage per hour, and $P_t$ for $99.9\\%$.<br>'
     +'<b>Method.</b> The budget of Chapter 1 gives the mean power. Fading then moves the power around that mean, so the Rayleigh outage formula gives the share of time below $P_0$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\bar P&=P_t+G_t+G_r-\\overline{PL}\\\\&=10+4-98\\\\&=-84\\;\\text{dBm}\\end{aligned}$$'
     +'The margin is $M=-84-(-100)=16$ dB.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}10^{-1.6}&=0.0251\\\\P_{\\text{out}}&=1-e^{-0.0251}=0.0248\\end{aligned}$$'
     +'The power changes in time, so the outage probability is the expected share of time in outage. On average this is $0.0248\\times3600=89.3$ s in each hour.<br>'
     +'<b>Solution — (c).</b> $R=0.999$ gives $-\\ln0.999=0.0010005$ and $M=-10\\log_{10}0.0010005=30.0$ dB.'
     +'$$\\begin{aligned}\\bar P&=P_0+M=-100+30.0=-70.0\\;\\text{dBm}\\\\P_t&=\\bar P-(G_t+G_r)+\\overline{PL}\\\\&=-70.0-4+98\\\\&=24.0\\;\\text{dBm}\\end{aligned}$$'
     +'The transmitter needs $14.0$ dB more than the $10$ dBm it has.<br>'
     +'<b>Check.</b> With $24.0$ dBm the margin is $30.0$ dB, so $10^{-3}=0.001$ and $1-e^{-0.001}=0.0010$, the $0.1\\%$ outage allowed.',
  err:'Saying the link closes because the mean power is $16$ dB above the sensitivity. Fading takes the power below $-100$ dBm $2.48\\%$ of the time, about $89$ s in each hour on average.',
  teach:'Creative variant built on the textbook shape. It joins the mean-power budget of Chapter 1 to the fading margin of Chapter 2.',
  figSol:()=>figOut({marks:[[16, ray(16), '16\\;\\text{dB},\\;0.0248'],[30, ray(30)]], hl:[0.001], box:[[22, 0.0012, '30.0\\;\\text{dB}']],
    legend:[['err','Rayleigh $P_{\\text{out}}(M)$']]}) },

/* ---- B. Rician fading and the K factor ------------------------------ */

{ id:'D2-05', module:'M2', type:'rician', src:'Goldsmith P3.8',
  stem:'A rooftop link has one line-of-sight path of average power $s^2=-80$ dBm. The scattered paths together carry $2\\sigma^2=-86$ dBm.',
  parts:['Find the K factor, as a ratio and in dB.',
         'Find the mean received power $\\bar P$ in dBm.',
         'What share of $\\bar P$ does the line-of-sight path carry?',
         'A truck blocks the line of sight. Find the outage probability for a threshold of $-96$ dBm while it is blocked.'],
  sol:'<b>Given.</b> $s^2=-80$ dBm, $2\\sigma^2=-86$ dBm; threshold $-96$ dBm in (d).<br>'
     +'<b>Find.</b> $K$, $\\bar P$, the share $s^2/\\bar P$ and the outage with the line of sight blocked.<br>'
     +'<b>Method.</b> $K=s^2/2\\sigma^2$ is a ratio of powers, so in dB it is a difference. The mean $\\bar P=s^2+2\\sigma^2$ is a sum of powers, so it is added in milliwatts.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}10\\log_{10}K&=-80-(-86)=6\\;\\text{dB}\\\\K&=10^{0.6}=3.981\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\bar P&=10^{-8}+10^{-8.6}\\;\\text{mW}\\\\&=(1+0.2512)\\times10^{-8}\\;\\text{mW}\\\\&=1.2512\\times10^{-8}\\;\\text{mW}\\\\&=-79.03\\;\\text{dBm}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\frac{s^2}{\\bar P}=\\frac{K}{K+1}=\\frac{3.981}{4.981}=0.799$$'
     +'The line of sight carries about $80\\%$ of the mean power.<br>'
     +'<b>Solution — (d).</b> Only the scattered paths remain, so the fading is Rayleigh with mean $2\\sigma^2=-86$ dBm. The margin is $M=-86-(-96)=10$ dB.'
     +'$$P_{\\text{out}}=1-e^{-10^{-1}}=1-e^{-0.1}=0.0952$$<br>'
     +'<b>Check.</b> Through $K$: $\\bar P=s^2(1+1/K)$, and $10\\log_{10}(1+1/3.981)=10\\log_{10}1.2512=0.973$ dB. So $\\bar P=-80+0.973=-79.03$ dBm, as in (b).',
  err:'Adding the two powers in dBm, $-80+(-86)=-166$ dBm. Powers add in milliwatts; the stronger one then rises by only $0.97$ dB.',
  teach:'Close variant of the textbook shape with new powers. Part (d) uses the scene on a blocked line of sight: the same link turns from Rician into Rayleigh.',
  figSol:()=>figOut({ks:[null, 6], cols:[C.err, C.mid], marks:[[10, ray(10), '0.0952']],
    legend:[['err','blocked: Rayleigh, mean $-86$ dBm'],['mid','clear: $K=6$ dB']]}) },

{ id:'D2-06', module:'M2', type:'rician', src:'Goldsmith P3.9',
  stem:'A link has $\\bar P=-70$ dBm and Rician fading with $K=3$ dB. The figure gives the outage probability against the margin $M$ below $\\bar P$ for several values of $K$.',
  parts:['Find $s^2$ and $2\\sigma^2$ in dBm.',
         'Find the Rayleigh margins for reliabilities of $95\\%$ and $99.9\\%$ from the closed form.',
         'Read the margins for $K=3$ dB at the same two reliabilities.',
         'How many dB does the strong path save at each target? Say why the saving is small.'],
  figure:()=>figRic(),
  sol:'<b>Given.</b> $\\bar P=-70$ dBm, $K=3$ dB; targets $95\\%$ and $99.9\\%$; the chart of $P_{\\text{out}}(M)$.<br>'
     +'<b>Find.</b> $s^2$, $2\\sigma^2$, the Rayleigh and Rician margins, and the saving.<br>'
     +'<b>Method.</b> $K/(K+1)$ and $1/(K+1)$ split $\\bar P$ between the two parts. The Rayleigh margin has a closed form, and the Rician margin is read where the curve crosses the target.<br>'
     +'<b>Solution — (a).</b> $K=10^{0.3}=1.995$.'
     +'$$\\begin{aligned}\\frac{s^2}{\\bar P}&=\\frac{K}{K+1}=\\frac{1.995}{2.995}=0.6661\\;\\Rightarrow\\;-1.76\\;\\text{dB}\\\\\\frac{2\\sigma^2}{\\bar P}&=\\frac{1}{K+1}=\\frac{1}{2.995}=0.3339\\;\\Rightarrow\\;-4.76\\;\\text{dB}\\end{aligned}$$'
     +'So $s^2=-71.76$ dBm and $2\\sigma^2=-74.76$ dBm.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}M_{95}&=-10\\log_{10}(-\\ln0.95)\\\\&=-10\\log_{10}0.05129\\\\&=12.9\\;\\text{dB}\\\\M_{99.9}&=-10\\log_{10}(-\\ln0.999)\\\\&=-10\\log_{10}0.0010005\\\\&=30.0\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> Follow the lines $P_{\\text{out}}=0.05$ and $P_{\\text{out}}=0.001$ to the $K=3$ dB curve. They meet it at about $9.7$ dB and $26.1$ dB.<br>'
     +'<b>Solution — (d).</b> The saving is $12.9-9.7=3.2$ dB at $95\\%$ and $30.0-26.1=3.9$ dB at $99.9\\%$.'
     +' With $K=3$ dB the scattered paths still carry a third of the power. Their sum can still cancel much of the strong path, so deep fades remain.<br>'
     +'<b>Check.</b> The two parts differ by $-71.76-(-74.76)=3.00$ dB, which is $K$ in dB. The Rayleigh curve of the chart crosses $0.05$ near $12.9$ dB, as part (b) found.',
  err:'Using the Rayleigh margin of $12.9$ dB on this link. It is safe, but it spends $3.2$ dB of transmit power, a factor of $2.1$, that the strong path makes unnecessary.',
  teach:'Creative variant of the textbook problem that plots the Rician CDF for several $K$. A small $K$ saves little; compare with the $15$ dB saving at $K=12$ dB in the scenes.',
  figSol:()=>figRic({hl:[0.05, 0.001], marks:[[12.9, 0.05],[9.69, 0.05],[30, 0.001],[26.11, 0.001]],
    box:[[11, 0.5, '0.05:\\;9.7\\text{ and }12.9\\;\\text{dB}'],[11, 0.25, '0.001:\\;26.1\\text{ and }30.0\\;\\text{dB}']]}) },

{ id:'D2-07', module:'M2', type:'rician', src:'Goldsmith P3.9',
  stem:'A drive test at a street corner records the power over many wavelengths. The mean is $\\bar P=-65$ dBm. The power is more than $7.2$ dB below the mean for $1\\%$ of the time. The figure gives the outage probability against the margin for several $K$. Assume the channel follows one of the plotted models.',
  parts:['Find the $1\\%$ depth that Rayleigh fading would give. Is this channel Rayleigh?',
         'Read from the figure the K factor of the closest curve.',
         'Find $s^2$ and $2\\sigma^2$ in dBm.',
         'The receiver needs $-80$ dBm. A bus blocks the strong path. Find the outage probability while it is blocked.'],
  figure:()=>figRic(),
  sol:'<b>Given.</b> $\\bar P=-65$ dBm; $P(x<\\bar P-7.2\\;\\text{dB})=1\\%$; threshold $-80$ dBm in (d).<br>'
     +'<b>Find.</b> The Rayleigh $1\\%$ depth, $K$, $s^2$, $2\\sigma^2$ and the outage with the strong path blocked.<br>'
     +'<b>Method.</b> A measured depth and its probability form one point $(M,P_{\\text{out}})$ on the chart. The curve through that point names $K$.<br>'
     +'<b>Solution — (a).</b> For $R=0.99$, $-\\ln0.99=0.01005$ and $M=-10\\log_{10}0.01005=20.0$ dB. The measured $7.2$ dB is far shallower, so of the plotted models the channel is not the Rayleigh one. It has a strong path.<br>'
     +'<b>Solution — (b).</b> The point $(7.2\\;\\text{dB},\\,0.01)$ lies on the $K=9$ dB curve, the closest of the plotted models, so $K=10^{0.9}=7.943$.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\frac{K}{K+1}&=\\frac{7.943}{8.943}=0.88818\\;\\Rightarrow\\;-0.51\\;\\text{dB}\\\\\\frac{1}{K+1}&=\\frac{1}{8.943}=0.11182\\;\\Rightarrow\\;-9.51\\;\\text{dB}\\end{aligned}$$'
     +'So $s^2=-65-0.51=-65.5$ dBm and $2\\sigma^2=-65-9.51=-74.5$ dBm.<br>'
     +'<b>Solution — (d).</b> Without the strong path the fading is Rayleigh with mean $-74.5$ dBm. The margin is $M=-74.5-(-80)=5.5$ dB.'
     +'$$\\begin{aligned}10^{-0.55}&=0.282\\\\P_{\\text{out}}&=1-e^{-0.282}=0.246\\end{aligned}$$'
     +'The link fails about a quarter of the time while the bus is in the way.<br>'
     +'<b>Check.</b> The two parts differ by $-65.5-(-74.5)=9.0$ dB, which is $K$. In (d), $5.5$ dB is less than the $9.8$ dB that gives $90\\%$ in Rayleigh fading, so the outage must exceed $10\\%$. It does.',
  err:'Forcing the Rayleigh model on the data and concluding that the measurement is wrong. A $1\\%$ depth of $7.2$ dB means a strong path; Rayleigh fading would give $20.0$ dB.',
  teach:'Creative variant that inverts the textbook CDF problem: the measured point gives $K$ once the Rician model is assumed. A real estimate fits the whole measured distribution, not one point.',
  figSol:()=>figRic({hl:[0.01], marks:[[7.2, 0.01],[20, 0.01]],
    box:[[11, 0.5, '(7.2\\;\\text{dB},\\,0.01)\\text{ on }K=9\\;\\text{dB}'],[11, 0.25, '\\text{Rayleigh: }20.0\\;\\text{dB}']]}) },

{ id:'D2-08', module:'M2', type:'rician', src:'Goldsmith P3.8',
  stem:'A train passes a trackside base station. With a clear line of sight the fading is Rician with $K=12$ dB and $\\bar P=-60$ dBm. For $10\\%$ of the time a mast blocks the line of sight, and only the scattered paths remain. The receiver needs $-66$ dBm. The figure gives the outage against the margin for several $K$.',
  parts:['Find the mean power of the scattered paths, $2\\sigma^2$, in dBm.',
         'With the line of sight clear, read the outage probability from the figure.',
         'With the line of sight blocked, find the outage probability.',
         'Find the outage probability over all the time. Which state causes most of it?'],
  figure:()=>figRic(),
  sol:'<b>Given.</b> $K=12$ dB, $\\bar P=-60$ dBm with a clear line of sight; blocked $10\\%$ of the time; threshold $-66$ dBm.<br>'
     +'<b>Find.</b> $2\\sigma^2$, the outage in each state, and the outage over all the time.<br>'
     +'<b>Method.</b> The two states do not overlap in time, so the total outage is the weighted sum $0.9\\,P_{\\text{clear}}+0.1\\,P_{\\text{blocked}}$. Each state has its own model.<br>'
     +'<b>Solution — (a).</b> $K=10^{1.2}=15.85$.'
     +'$$\\begin{aligned}\\frac{2\\sigma^2}{\\bar P}&=\\frac{1}{K+1}=\\frac{1}{16.85}=0.05935\\\\10\\log_{10}\\frac{1}{1+10^{1.2}}&=-12.2657\\;\\text{dB}\\\\2\\sigma^2&=-60-12.2657=-72.2657\\;\\text{dBm}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The margin is $-60-(-66)=6$ dB. The $K=12$ dB curve at $6$ dB reads about $0.0022$.<br>'
     +'<b>Solution — (c).</b> The fading is Rayleigh with mean $-72.2657$ dBm. The threshold lies $6.2657$ dB above that mean, so the margin is negative.'
     +'$$\\begin{aligned}\\frac{P_0}{2\\sigma^2}&=10^{0.62657}=4.232\\\\P_{\\text{out}}&=1-e^{-4.232}=0.985\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> $$\\begin{aligned}P_{\\text{out}}&=0.9\\times0.0022+0.1\\times0.985\\\\&=0.0020+0.0985\\\\&=0.1005\\approx0.10\\end{aligned}$$'
     +'The blocked state gives almost all of the outage, although it lasts only a tenth of the time.<br>'
     +'<b>Check.</b> Even with no outage at all in the clear state, the total is at least $0.1\\times0.985=0.0985$. So the total must be close to $10\\%$, and it is.',
  err:'Leaving out the blocked state because it lasts only $10\\%$ of the time. The clear state alone promises $0.0022$, but the true outage is $0.10$.',
  teach:'Creative variant built on the textbook Rician problem. It shows that the rare loss of the strong path, not the Rician fading itself, decides the outage.',
  figSol:()=>figRic({marks:[[6, outK(6, 12)]], box:[[11, 0.4, 'K=12\\;\\text{dB at }6\\;\\text{dB}:\\;P_{\\text{out}}\\approx0.0022']]}) },

/* ---- C. The Doppler shift and the coherence time -------------------- */

{ id:'D2-09', module:'M2', type:'doppler', src:'Goldsmith P3.15',
  stem:'A car drives on a straight road and receives a $1.9$ GHz tone. The direct path arrives from straight ahead and is shifted by $+152$ Hz. A reflected path is shifted by $+76$ Hz.',
  parts:['Find the speed of the car in m/s and in km/h.',
         'Find the arrival angle of the reflected path, measured from the direction of motion.',
         'A third path arrives at $150^{\\circ}$. Find its Doppler shift.',
         'Estimate the coherence time of the channel.'],
  sol:'<b>Given.</b> $f_c=1.9$ GHz; the direct path from $\\theta=0$ is shifted by $+152$ Hz, a reflected path by $+76$ Hz; a third path at $150^{\\circ}$.<br>'
     +'<b>Find.</b> $v$, the angle $\\theta_2$, the shift $f_3$ and $T_c$.<br>'
     +'<b>Method.</b> A path at angle $\\theta$ is shifted by $f_D\\cos\\theta$. The direct path has $\\cos0=1$, so its shift is the maximum shift $f_D$ itself.<br>'
     +'<b>Solution — (a).</b> $f_D=152$ Hz and $\\lambda=c/f_c=3\\times10^{8}/1.9\\times10^{9}=0.1579$ m.'
     +'$$\\begin{aligned}v&=f_D\\lambda=152\\times0.1579=24.0\\;\\text{m/s}\\\\&=24.0\\times3.6=86.4\\;\\text{km/h}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\cos\\theta_2&=\\frac{76}{152}=0.5\\\\\\theta_2&=60^{\\circ}\\end{aligned}$$'
     +'A path at $-60^{\\circ}$, on the other side of the road, has the same shift.<br>'
     +'<b>Solution — (c).</b> $$f_3=152\\cos150^{\\circ}=152\\times(-0.866)=-131.6\\;\\text{Hz}$$'
     +'The path arrives from behind, so its frequency is lowered.<br>'
     +'<b>Solution — (d).</b> $$T_c\\approx\\frac{1}{f_D}=\\frac{1}{152}=6.58\\;\\text{ms}$$<br>'
     +'<b>Check.</b> From the speed back to the shift: $f_D=vf_c/c=24.0\\times1.9\\times10^{9}/3\\times10^{8}=152$ Hz.',
  err:'Taking the reflected shift of $76$ Hz as $f_D$. That halves the speed to $12.0$ m/s and doubles the coherence time to $13.2$ ms.',
  teach:'Close variant of the textbook problem that reads the speed from the Doppler shifts of a two-ray channel. Here the angle of the second path is the new unknown.',
  figSol:()=>figDop({fd:152, pts:[[0,'152\\;\\text{Hz}'],[60,'76\\;\\text{Hz}'],[150,'-131.6\\;\\text{Hz}','end',22]]}) },

{ id:'D2-10', module:'M2', type:'doppler', src:'Goldsmith P3.17',
  stem:'A car drives at $72$ km/h and uses a $3.5$ GHz network. The scheduler sends data in subframes of $1$ ms and in frames of $10$ ms.',
  parts:['Find the maximum Doppler shift $f_D$ and the coherence time $T_c$.',
         'Compare a subframe and a frame with $T_c$.',
         'The design treats the channel as constant only if a subframe lasts at most a tenth of $T_c$. Find the largest speed for which this holds.'],
  sol:'<b>Given.</b> $v=72$ km/h, $f_c=3.5$ GHz; a subframe of $1$ ms and a frame of $10$ ms; the condition $1\\;\\text{ms}\\le T_c/10$ in (c).<br>'
     +'<b>Find.</b> $f_D$, $T_c$, the ratios to $T_c$ and the largest speed.<br>'
     +'<b>Method.</b> The coherence time $T_c\\approx1/f_D$ is the time scale on which the gain changes. A duration is judged by its ratio to $T_c$.<br>'
     +'<b>Solution — (a).</b> $v=72/3.6=20$ m/s and $\\lambda=3\\times10^{8}/3.5\\times10^{9}=0.08571$ m.'
     +'$$\\begin{aligned}f_D&=\\frac{v}{\\lambda}=\\frac{20}{0.08571}=233.3\\;\\text{Hz}\\\\T_c&\\approx\\frac{1}{233.3}=4.29\\;\\text{ms}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\frac{1\\;\\text{ms}}{4.29\\;\\text{ms}}=0.233,\\qquad\\frac{10\\;\\text{ms}}{4.29\\;\\text{ms}}=2.33$$'
     +'A subframe lasts $0.233\\,T_c$, more than the $0.1\\,T_c$ of part (c), so it fails that design criterion. A frame spans more than two coherence times, so its first and last subframes see different gains.<br>'
     +'<b>Solution — (c).</b> $1\\;\\text{ms}\\le T_c/10$ means $T_c\\ge10$ ms, so $f_D\\le100$ Hz.'
     +'$$\\begin{aligned}v&\\le f_D\\lambda=100\\times0.08571=8.571\\;\\text{m/s}\\\\&=8.571\\times3.6=30.86\\;\\text{km/h}\\end{aligned}$$The limit is $30.857$ km/h; in whole tenths the car may drive at up to $30.8$ km/h.<br>'
     +'<b>Check.</b> Keep more digits: $\\lambda=0.085714$ m gives $v=8.5714$ m/s $=30.857$ km/h. Then $f_D=8.5714/0.085714=100.0$ Hz, the limit of part (c).',
  err:'Taking the frame as one channel state because the subframe is one. The frame lasts $2.33\\,T_c$, so its gains at the start and at the end are nearly unrelated.',
  teach:'Creative variant built on the textbook question of how far apart two inputs must be to see independent channels. Part (c) turns the rule around to a speed limit.',
  figSol:()=>{ const lam = 3e8/3.5e9;
    const a = P.Axes(SZ({xr:[0, 100], yr:[0, 360], xlabel:'v\\;(\\text{km/h})', ylabel:'f_D\\;(\\text{Hz})', xstep:20, ystep:100}));
    a.curve(v=>v/3.6/lam, {color:C.mid, width:2.6});
    a.hline(100, {color:C.err, dash:'6 4', opacity:1});
    a.note(2, 100, 'f_D=100\\;\\text{Hz}', {tex:true, color:C.err, dy:-10});
    a.point(72, 233.3, {color:C.out, r:4.5}); a.note(71, 233.3, '233.3\\;\\text{Hz}', {tex:true, color:C.out, anchor:'end', dy:-8});
    a.point(30.86, 100, {color:C.out, r:4.5}); a.note(32, 100, '30.86\\;\\text{km/h}', {tex:true, color:C.out, dy:22});
    return panel(a.svg(), legend([['mid','$f_D=vf_c/c$ at $3.5$ GHz']], 'tl-axis')); } },

{ id:'D2-11', module:'M2', type:'doppler', src:'Goldsmith P3.17',
  stem:'A walker moves at $5$ km/h with a $2.4$ GHz phone. Paths of equal power arrive from all directions, so the time correlation is $A(\\tau)/\\bar P=J_0(2\\pi f_D\\tau)$. Take $J_0(x)=0.5$ at $x=1.5211$, and the first zero at $x=2.4048$. The figure plots $J_0(2\\pi f_D\\tau)$.',
  parts:['Find the maximum Doppler shift $f_D$.',
         'The receiver trusts a channel estimate while the correlation stays at $0.5$ or more. Find how long an estimate lasts.',
         'Find the lag at which the correlation first reaches zero, and the distance walked in that time.',
         'Read from the figure the correlation of two samples $90$ ms apart.'],
  figure:()=>figJ0(),
  sol:'<b>Given.</b> $v=5$ km/h, $f_c=2.4$ GHz, $A(\\tau)/\\bar P=J_0(2\\pi f_D\\tau)$; $J_0=0.5$ at $1.5211$, first zero at $2.4048$; a lag of $90$ ms in (d).<br>'
     +'<b>Find.</b> $f_D$, the lag for correlation $0.5$, the first zero and its distance, and the correlation at $90$ ms.<br>'
     +'<b>Method.</b> The correlation depends on $\\tau$ only through $f_D\\tau$. So each value of $x=2\\pi f_D\\tau$ fixes $f_D\\tau$, and dividing by $f_D$ gives the lag.<br>'
     +'<b>Solution — (a).</b> $v=5/3.6=1.389$ m/s and $\\lambda=3\\times10^{8}/2.4\\times10^{9}=0.125$ m.'
     +'$$f_D=\\frac{v}{\\lambda}=\\frac{1.389}{0.125}=11.11\\;\\text{Hz}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}2\\pi f_D\\tau&=1.5211\\\\f_D\\tau&=\\frac{1.5211}{2\\pi}=0.2421\\\\\\tau&=\\frac{0.2421}{11.11}=21.8\\;\\text{ms}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}f_D\\tau&=\\frac{2.4048}{2\\pi}=0.3827\\\\\\tau&=\\frac{0.3827}{11.11}=34.4\\;\\text{ms}\\\\v\\tau&=1.389\\times0.0344=0.0478\\;\\text{m}\\end{aligned}$$'
     +'The walker moves $4.78$ cm, which is $0.3827\\lambda$.<br>'
     +'<b>Solution — (d).</b> $f_D\\tau=11.11\\times0.09=1.0$. The curve at $f_D\\tau=1$ reads about $0.22$: the two samples are only weakly correlated.<br>'
     +'<b>Check.</b> The first zero is a distance, not a time: $0.3827\\lambda=0.3827\\times12.5\\;\\text{cm}=4.78$ cm, for any speed.',
  err:'Using $J_0(f_D\\tau)$ without the $2\\pi$. The first zero then falls at $f_D\\tau=2.4048$, and the lag comes out $2\\pi$ times too long: $216$ ms instead of $34.4$ ms.',
  teach:'Close variant of the textbook question on the time separation for independent responses, made exact with the Bessel correlation of the scenes.',
  figSol:()=>figJ0({marks:[[0.2421, 0.5, '0.2421'],[0.3827, 0, '0.3827','end', 22],[1, J0(2*PI), '0.22','end',-10]]}) },

{ id:'D2-12', module:'M2', type:'doppler', src:'Goldsmith P3.16',
  stem:'A high-speed train runs at $300$ km/h with a $2.1$ GHz carrier. Paths arrive from all directions. The receiver uses symbols of $66.7\\;\\mu$s.',
  parts:['Find the maximum Doppler shift and the width of the band that a transmitted tone occupies at the receiver.',
         'Find the shift of a path that arrives at $120^{\\circ}$ to the motion.',
         'Find the coherence time and the number of symbols it holds.',
         'Is the fading slow or fast? Taking $T_c$ as the time over which the channel stays the same, roughly how often must the estimate be renewed?'],
  sol:'<b>Given.</b> $v=300$ km/h, $f_c=2.1$ GHz, paths from all directions, $T_s=66.7\\;\\mu$s.<br>'
     +'<b>Find.</b> $f_D$, the band $2f_D$, the shift at $120^{\\circ}$, $T_c$, the symbols per $T_c$ and the verdict.<br>'
     +'<b>Method.</b> Paths from all directions have shifts from $-f_D$ to $+f_D$, so a tone becomes a band $2f_D$ wide. Slow or fast compares $T_s$ with $T_c\\approx1/f_D$.<br>'
     +'<b>Solution — (a).</b> $v=300/3.6=83.33$ m/s, and $f_c/c=2.1\\times10^{9}/3\\times10^{8}=7$ per metre.'
     +'$$\\begin{aligned}f_D&=v\\,\\frac{f_c}{c}=83.33\\times7=583.3\\;\\text{Hz}\\\\2f_D&=1167\\;\\text{Hz}\\end{aligned}$$'
     +'The tone spreads over about $1.17$ kHz.<br>'
     +'<b>Solution — (b).</b> $$f=583.3\\cos120^{\\circ}=583.3\\times(-0.5)=-291.7\\;\\text{Hz}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}T_c&\\approx\\frac{1}{583.3}=1.714\\;\\text{ms}\\\\\\frac{T_c}{T_s}&=\\frac{1.714\\;\\text{ms}}{0.0667\\;\\text{ms}}=25.7\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> $T_s$ is about $25$ times shorter than $T_c$, so the fading is slow: one channel state covers many symbols.'
     +' The state changes after about $T_c$, so the estimate must be renewed roughly every $1.7$ ms or sooner, within about $25$ symbols.<br>'
     +'<b>Check.</b> In one coherence time the train moves $vT_c=83.33\\times0.001714=0.143$ m. That is one wavelength, $\\lambda=c/f_c=0.143$ m, as $T_c\\approx1/f_D=\\lambda/v$ requires.',
  err:'Calling the channel of a fast train fast fading. Slow or fast compares $T_s$ with $T_c$; here $T_c$ holds $25.7$ symbols, so the fading is slow even at $300$ km/h.',
  teach:'Creative variant built on the Doppler-spread part of the textbook problem. Part (d) separates the speed of the vehicle from the speed of the fading.',
  figSol:()=>figDop({fd:583.33, pts:[[0,'583.3\\;\\text{Hz}'],[120,'-291.7\\;\\text{Hz}'],[180,'-583.3\\;\\text{Hz}','end',24]]}) },

/* ---- D. The power delay profile and the coherence bandwidth --------- */

{ id:'D2-13', module:'M2', type:'pdp', src:'Goldsmith P3.3',
  stem:'An indoor channel has three paths. The line-of-sight path arrives $18$ ns after transmission with relative power $0$ dB. Two reflections arrive at $38$ ns with $-5$ dB and at $63$ ns with $-9$ dB.',
  parts:['Measure the delays from the line-of-sight path, as a receiver synchronised to it does. Find the mean delay and the RMS delay spread.',
         'Repeat with the delays measured from the moment of transmission. Which result changes?',
         'Find the coherence bandwidth. Is the channel flat for a $20$ MHz Wi-Fi signal?'],
  sol:'<b>Given.</b> Paths at $18$, $38$ and $63$ ns with $0$, $-5$ and $-9$ dB; a $20$ MHz signal in (c).<br>'
     +'<b>Find.</b> $\\mu_\\tau$ and $\\sigma_\\tau$ for both time origins, $B_c$ and the verdict.<br>'
     +'<b>Method.</b> The profile gives weights $p_i=P_i/\\sum P$. The mean delay is the weighted mean of the delays, and $\\sigma_\\tau$ is their weighted spread about it.<br>'
     +'<b>Solution — (a).</b> From the line of sight the delays are $0$, $20$ and $45$ ns. The powers are $1$, $10^{-0.5}=0.3162$ and $10^{-0.9}=0.1259$, with sum $1.4421$.'
     +'$$\\begin{aligned}p_i&=\\frac{(1,\\;0.3162,\\;0.1259)}{1.4421}=(0.6934,\\;0.2193,\\;0.0873)\\\\\\mu_\\tau&=0.2193\\times20+0.0873\\times45=8.31\\;\\text{ns}\\\\E[\\tau^2]&=0.2193\\times20^2+0.0873\\times45^2=264.5\\;\\text{ns}^2\\\\\\sigma_\\tau^2&=264.5-8.31^2\\\\&=264.5-69.1\\\\&=195.4\\;\\text{ns}^2\\\\\\sigma_\\tau&=13.98\\;\\text{ns}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> Every delay grows by $18$ ns. The weights add to $1$, so the mean grows by the same amount: $\\mu_\\tau=18+8.31=26.31$ ns.'
     +' The spread measures distances from the mean, and those do not change. So $\\sigma_\\tau=13.98$ ns again.<br>'
     +'<b>Solution — (c).</b> $$B_c\\approx\\frac{1}{\\sigma_\\tau}=\\frac{1}{13.98\\;\\text{ns}}=71.5\\;\\text{MHz}$$'
     +'Then $B/B_c=20/71.5=0.28$. This is just above the flat limit $0.2$, so the channel is borderline for Wi-Fi.<br>'
     +'<b>Check.</b> Use the deviations from the mean instead of $E[\\tau^2]$. They are $-8.31$, $11.69$ and $36.69$ ns, with squares $69.06$, $136.66$ and $1346.16$.$$\\begin{aligned}\\sigma_\\tau^2&=0.6934\\times69.06+0.2193\\times136.66+0.0873\\times1346.16\\\\&=47.89+29.97+117.52\\\\&=195.38\\approx195.4\\;\\text{ns}^2\\end{aligned}$$',
  err:'Taking the time from the first to the last path, $45$ ns, as the delay spread. It gives $B_c=22.2$ MHz and a ratio of $0.90$, three times the true value.',
  teach:'Close variant of the textbook problem on the choice of time origin. It shows that synchronisation moves the mean delay and leaves the RMS spread alone.',
  figSol:()=>figPdp({xr:[0,52], xlabel:'\\tau-18\\;\\text{ns}', xstep:10, pts:[[0,1],[20,0.3162],[45,0.1259]],
    mu:8.31, sd:13.98, muL:'\\mu_\\tau=8.31\\;\\text{ns}', sdL:'\\sigma_\\tau=13.98\\;\\text{ns}'}) },

{ id:'D2-14', module:'M2', type:'pdp', src:'Goldsmith P3.2',
  stem:'A transmitter at $h_t=12$ m and a receiver at $h_r=3$ m stand $d=60$ m apart over flat ground. The channel has a direct ray and a ray reflected by the ground with $R=-1$. Each ray has the free-space amplitude for its length.',
  parts:['Find the lengths of the two rays and the delay $\\tau$ between them. Compare the path difference with $2h_th_r/d$.',
         'Find the mean delay and the RMS delay spread, measured from the direct ray.',
         'Find the coherence bandwidth and the spacing of the notches of the response.',
         'Find the gain of the response at its peaks and at its notches, in dB against the direct ray alone.'],
  sol:'<b>Given.</b> $h_t=12$ m, $h_r=3$ m, $d=60$ m, $R=-1$, free-space amplitudes.<br>'
     +'<b>Find.</b> $d_0$, $d_1$, $\\tau$, $\\mu_\\tau$, $\\sigma_\\tau$, $B_c$, the notch spacing and the gains.<br>'
     +'<b>Method.</b> The geometry gives the two delays. The free-space amplitudes $\\propto1/d_i$ give the powers $\\propto1/d_i^2$, and so the weights of a two-path profile.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}d_0&=\\sqrt{60^2+9^2}=60.67125\\;\\text{m}\\\\d_1&=\\sqrt{60^2+15^2}=61.84658\\;\\text{m}\\\\d_1-d_0&=1.1753\\;\\text{m}\\\\\\tau&=\\frac{1.1753}{3\\times10^{8}}=3.918\\;\\text{ns}\\end{aligned}$$'
     +'The approximation gives $2h_th_r/d=2\\times12\\times3/60=1.2$ m, $2\\%$ above the exact value.<br>'
     +'<b>Solution — (b).</b> The power ratio is $(d_0/d_1)^2=0.9810^2=0.9624$, so the weights are $p_0=1/1.9624=0.5096$ and $p_1=0.4904$.'
     +'$$\\begin{aligned}\\mu_\\tau&=p_1\\tau=0.4904\\times3.918=1.921\\;\\text{ns}\\\\\\sigma_\\tau^2&=p_1\\tau^2-(p_1\\tau)^2=p_0p_1\\tau^2\\\\\\sigma_\\tau&=\\tau\\sqrt{p_0p_1}=3.918\\sqrt{0.5096\\times0.4904}=1.959\\;\\text{ns}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}B_c&\\approx\\frac{1}{1.959\\;\\text{ns}}=0.51\\;\\text{GHz}\\\\\\Delta f&=\\frac{1}{\\tau}=\\frac{1}{3.918\\;\\text{ns}}=255.2\\;\\text{MHz}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> The echo has amplitude $a=d_0/d_1=0.9810$ times the direct ray. So $|H|$ runs from $1-a$ to $1+a$.'
     +'$$\\begin{aligned}\\text{peak}&=20\\log_{10}(1+0.9810)=5.94\\;\\text{dB}\\\\\\text{notch}&=20\\log_{10}(1-0.9810)=-34.4\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Check.</b> Two paths of almost equal power have $p_0p_1\\approx1/4$, so $\\sigma_\\tau\\approx\\tau/2=1.959$ ns. That matches part (b).',
  err:'Taking the delay $\\tau$ itself as the RMS delay spread. With two nearly equal paths the spread is about $\\tau/2$, so $B_c$ comes out half the true value.',
  teach:'Close variant of the textbook two-path delay-spread problem with new heights. Part (d) links it to the notches of the scene on the channel as a filter.',
  figSol:()=>{ const tau = 3.918e-3, A = 0.9810, OFF = 45;   /* f in MHz, tau in us; drawn 45 dB up so the 0 dB line sits inside */
    const g = f => 20*LOG(Math.hypot(1 - A*Math.cos(2*PI*f*tau), A*Math.sin(2*PI*f*tau)));
    const a = P.Axes(SZ({xr:[0, 800], yr:[-40+OFF, 20+OFF], xlabel:'f\\;(\\text{MHz})', ylabel:'|H|\\;(\\text{dB})', xstep:100,
      yticksOverride:[-30+OFF,-20+OFF,-10+OFF,OFF,10+OFF], ytickfmt:v=>P.fmt(v-OFF, 3)}));
    a.hline(OFF, {color:C.muted, dash:'2 3', opacity:1});
    a.curve(f=>g(f)+OFF, {color:C.h, width:2.4, n:1600});
    a.span(255.2, 510.5, 12+OFF, '\\Delta f=255.2\\;\\text{MHz}', {tex:true, color:C.mid});
    a.note(130, 5.94+OFF, '5.94\\;\\text{dB}', {tex:true, color:C.out, anchor:'middle', dy:-10});
    a.note(262, -34.4+OFF, '-34.4\\;\\text{dB}', {tex:true, color:C.out});
    return a.svg(); } },

{ id:'D2-15', module:'M2', type:'pdp', src:'Goldsmith P3.17',
  stem:'An urban channel has an exponential power delay profile with decay constant $\\bar T=2\\;\\mu$s. Its frequency correlation has magnitude $|A_C(\\Delta f)|=1/\\sqrt{1+(2\\pi\\Delta f\\,\\sigma_\\tau)^2}$.',
  parts:['State the mean delay and the RMS delay spread, and find the coherence bandwidth.',
         'Find the correlation of two carriers $200$ kHz apart.',
         'Find the largest spacing of two carriers whose correlation is at least $0.9$.',
         'Find the correlation at $\\Delta f=B_c$.'],
  sol:'<b>Given.</b> An exponential profile with $\\bar T=2\\;\\mu$s; $|A_C(\\Delta f)|=1/\\sqrt{1+(2\\pi\\Delta f\\sigma_\\tau)^2}$.<br>'
     +'<b>Find.</b> $\\mu_\\tau$, $\\sigma_\\tau$, $B_c$, $|A_C(200\\;\\text{kHz})|$, the spacing for $0.9$ and $|A_C(B_c)|$.<br>'
     +'<b>Method.</b> For an exponential profile, $\\mu_\\tau=\\sigma_\\tau=\\bar T$, as the scenes derive. The correlation formula is then solved forwards for (b) and (d) and backwards for (c).<br>'
     +'<b>Solution — (a).</b> $\\mu_\\tau=\\sigma_\\tau=\\bar T=2\\;\\mu$s, so $B_c\\approx1/\\sigma_\\tau=1/(2\\times10^{-6})=500$ kHz.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}2\\pi\\Delta f\\,\\sigma_\\tau&=2\\pi\\times2\\times10^{5}\\times2\\times10^{-6}=2.5133\\\\|A_C|&=\\frac{1}{\\sqrt{1+2.5133^2}}=\\frac{1}{\\sqrt{7.317}}=0.370\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> Solve $|A_C|\\ge0.9$ for $\\Delta f$. Both sides are positive, so squaring keeps the order. Taking reciprocals of positive numbers reverses it, so $\\ge$ turns into $\\le$.'
     +'$$\\begin{aligned}1+(2\\pi\\Delta f\\sigma_\\tau)^2&\\le\\frac{1}{0.81}\\\\2\\pi\\Delta f\\sigma_\\tau&\\le\\sqrt{\\tfrac{1}{0.81}-1}=\\sqrt{0.23457}=0.4843\\\\\\Delta f&\\le\\frac{0.4843}{2\\pi\\times2\\times10^{-6}}=38.54\\;\\text{kHz}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> At $\\Delta f=B_c=1/\\sigma_\\tau$, $2\\pi\\Delta f\\sigma_\\tau=2\\pi$.'
     +'$$|A_C(B_c)|=\\frac{1}{\\sqrt{1+4\\pi^2}}=\\frac{1}{6.362}=0.157$$'
     +'At $B_c$ the two carriers are only weakly correlated: $B_c\\approx1/\\sigma_\\tau$ marks a scale, not a level of $0.5$ or $0.9$.<br>'
     +'<b>Check.</b> Put $38.54$ kHz back: $2\\pi\\times38\\,540\\times2\\times10^{-6}=0.4843$ and $1/\\sqrt{1+0.2346}=0.900$.',
  err:'Treating two carriers $B_c$ apart as strongly correlated. At $\\Delta f=B_c$ the correlation is only $0.157$; a correlation of $0.9$ needs them within $38.54$ kHz.',
  teach:'Creative variant built on the textbook question of the frequency spacing for independent responses. It uses the exponential profile derived in the scenes.',
  figSol:()=>{ const s = 2e-3;   /* sigma in ms, so f in kHz */
    const a = P.Axes(SZ({xr:[0, 700], yr:[0, 1.1], xlabel:'\\Delta f\\;(\\text{kHz})', ylabel:'|A_C(\\Delta f)|', xstep:100, ystep:0.25}));
    a.curve(f=>1/SQ(1+Math.pow(2*PI*f*s, 2)), {color:C.mid, width:2.6});
    a.vline(500, {color:C.in, dash:'6 4', opacity:1}); a.note(506, 0.62, 'B_c=500\\;\\text{kHz}', {tex:true, color:C.in});
    a.point(38.54, 0.9, {color:C.out, r:4.5}); a.note(48, 0.9, '38.54\\;\\text{kHz},\\;0.9', {tex:true, color:C.out, dy:-6});
    a.point(200, 1/SQ(1+Math.pow(2*PI*200*s, 2)), {color:C.out, r:4.5}); a.note(208, 0.37, '0.370', {tex:true, color:C.out, dy:-8});
    a.point(500, 0.157, {color:C.out, r:4.5}); a.note(508, 0.157, '0.157', {tex:true, color:C.out, dy:-8});
    return a.svg(); } },

{ id:'D2-16', module:'M2', type:'pdp', src:'Goldsmith P3.3',
  stem:'An outdoor channel has four echoes. They arrive at $0$, $1$, $2.5$ and $6\\;\\mu$s, with relative powers $1$, $0.6$, $0.3$ and $0.1$ in linear units. The figure shows the profile.',
  parts:['Find the mean delay $\\mu_\\tau$.',
         'Find the RMS delay spread $\\sigma_\\tau$.',
         'Find the coherence bandwidth, and classify the channel for a $200$ kHz signal.'],
  figure:()=>figPdp({xr:[0,7], xlabel:'\\tau\\;(\\mu\\text{s})', xstep:1, pts:[[0,1],[1,0.6],[2.5,0.3],[6,0.1]]}),
  sol:'<b>Given.</b> Delays $0$, $1$, $2.5$, $6\\;\\mu$s; powers $1$, $0.6$, $0.3$, $0.1$; a $200$ kHz signal in (c).<br>'
     +'<b>Find.</b> $\\mu_\\tau$, $\\sigma_\\tau$, $B_c$ and the verdict.<br>'
     +'<b>Method.</b> The powers sum to $2.0$, so the weights are $p_i=P_i/2.0$. The weighted moments of the delays give $\\mu_\\tau$ and $\\sigma_\\tau$.<br>'
     +'<b>Solution — (a).</b> The weights are $(0.5,\\;0.3,\\;0.15,\\;0.05)$.'
     +'$$\\begin{aligned}\\mu_\\tau&=0.5\\times0+0.3\\times1+0.15\\times2.5+0.05\\times6\\\\&=0+0.3+0.375+0.3\\\\&=0.975\\;\\mu\\text{s}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}E[\\tau^2]&=0.3\\times1^2+0.15\\times2.5^2+0.05\\times6^2\\\\&=0.3+0.9375+1.8\\\\&=3.0375\\;\\mu\\text{s}^2\\\\\\sigma_\\tau^2&=3.0375-0.975^2\\\\&=3.0375-0.950625\\\\&=2.087\\;\\mu\\text{s}^2\\\\\\sigma_\\tau&=1.445\\;\\mu\\text{s}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$B_c\\approx\\frac{1}{1.445\\;\\mu\\text{s}}=692\\;\\text{kHz}$$'
     +'Then $B/B_c=200/692=0.289$. It lies between $0.2$ and $5$, so the channel is borderline for this signal.<br>'
     +'<b>Check.</b> Deviations from the mean are $-0.975$, $0.025$, $1.525$ and $5.025\\;\\mu$s. Weighted squares: $0.5\\times0.9506+0.3\\times0.000625+0.15\\times2.3256+0.05\\times25.2506=0.4753+0.0002+0.3488+1.2625=2.087$.',
  err:'Taking the last delay, $6\\;\\mu$s, as the delay spread. It gives $B_c=167$ kHz and a ratio of $1.2$, about four times the true ratio.',
  teach:'Close variant of the textbook delay-spread problem with four echoes. The weights are chosen exact, so the student can focus on the two moments.',
  figSol:()=>figPdp({xr:[0,7], xlabel:'\\tau\\;(\\mu\\text{s})', xstep:1, pts:[[0,1],[1,0.6],[2.5,0.3],[6,0.1]],
    mu:0.975, sd:1.445, muL:'\\mu_\\tau=0.975\\;\\mu\\text{s}', sdL:'\\sigma_\\tau=1.445\\;\\mu\\text{s}'}) },

/* ---- E. Flat or selective, slow or fast ----------------------------- */

{ id:'D2-17', module:'M2', type:'classify', src:'Goldsmith P3.17',
  stem:'A rural macrocell at $450$ MHz has an RMS delay spread of $\\sigma_\\tau=4\\;\\mu$s. Three systems share the site: a $12.5$ kHz voice radio, a $200$ kHz data channel and a $1.4$ MHz broadband carrier.',
  parts:['Find the coherence bandwidth.',
         'Classify each system as flat, borderline or frequency selective with the course rule.',
         'A car at $100$ km/h uses the voice radio, whose symbol time is $80\\;\\mu$s. Is its fading slow or fast?'],
  sol:'<b>Given.</b> $f_c=450$ MHz, $\\sigma_\\tau=4\\;\\mu$s; bandwidths $12.5$ kHz, $200$ kHz and $1.4$ MHz; $v=100$ km/h and $T_s=80\\;\\mu$s in (c).<br>'
     +'<b>Find.</b> $B_c$, a verdict for each system, and slow or fast for the voice radio.<br>'
     +'<b>Method.</b> The frequency test compares $B$ with $B_c\\approx1/\\sigma_\\tau$. The time test compares $T_s$ with $T_c\\approx1/f_D$. The two are separate questions.<br>'
     +'<b>Solution — (a).</b> $$B_c\\approx\\frac{1}{4\\times10^{-6}}=250\\;\\text{kHz}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\frac{12.5}{250}&=0.05\\;\\Rightarrow\\;\\text{flat}\\\\\\frac{200}{250}&=0.8\\;\\Rightarrow\\;\\text{borderline}\\\\\\frac{1400}{250}&=5.6\\;\\Rightarrow\\;\\text{selective}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $v=100/3.6=27.78$ m/s and $\\lambda=3\\times10^{8}/4.5\\times10^{8}=0.6667$ m.'
     +'$$\\begin{aligned}f_D&=\\frac{27.78}{0.6667}=41.67\\;\\text{Hz}\\\\T_c&\\approx\\frac{1}{41.67}=24.0\\;\\text{ms}\\\\\\frac{T_s}{T_c}&=\\frac{80\\times10^{-6}}{0.024}=0.0033\\end{aligned}$$'
     +'$T_s\\ll T_c$, so the voice radio sees slow fading: about $300$ symbols share one channel state.<br>'
     +'<b>Check.</b> In the time view the voice symbol is $T_s=80\\;\\mu\\text{s}=20\\sigma_\\tau$. That is more than $10\\sigma_\\tau$, so the ISI is negligible, which agrees with the flat verdict.',
  err:'Calling the $200$ kHz channel flat because it is narrower than $B_c$. The course rule needs $B\\le0.2B_c=50$ kHz; at $0.8B_c$ parts of the band fade apart.',
  teach:'Close variant of the textbook question that classifies a voice and a cellular channel on one scattering function. The low carrier keeps $f_D$ small.',
  figSol:()=>figRatio({items:[['12.5 kHz', 0.05, '0.05'],['200 kHz', 0.8, '0.8'],['1.4 MHz', 5.6, '5.6']]}) },

{ id:'D2-18', module:'M2', type:'classify', src:'Goldsmith P3.16',
  stem:'A city link has $\\sigma_\\tau=0.3\\;\\mu$s and a maximum Doppler shift of $f_D=125$ Hz. A single-carrier system sends $R_s$ symbols per second in a bandwidth $B\\approx R_s$.',
  parts:['Find the symbol rates for which the channel is flat by the course rule.',
         'Find the symbol rates for which it is frequency selective.',
         'The stricter rule $T_s>10\\sigma_\\tau$ asks for negligible ISI. Find the bound on the symbol rate that it sets.',
         'Below what symbol rate does the fading become fast? Taking slow as $T_s\\le0.1\\,T_c$, from what rate is it slow?'],
  sol:'<b>Given.</b> $\\sigma_\\tau=0.3\\;\\mu$s, $f_D=125$ Hz, $B\\approx R_s=1/T_s$.<br>'
     +'<b>Find.</b> The ranges of $R_s$ for flat and for selective fading, the limit of the $10\\sigma_\\tau$ rule, and the limit for fast fading.<br>'
     +'<b>Method.</b> Each test is an inequality in $B$ or $T_s$. With $B\\approx R_s$ and $T_s=1/R_s$, each becomes a bound on $R_s$.<br>'
     +'<b>Solution — (a).</b> $B_c\\approx1/\\sigma_\\tau=3.33$ MHz. Flat needs $B\\le0.2B_c$:'
     +'$$R_s\\le\\frac{0.2}{\\sigma_\\tau}=\\frac{0.2}{0.3\\times10^{-6}}=\\frac{2000}{3}\\approx666.7\\;\\text{ksymbol/s}$$<br>'
     +'<b>Solution — (b).</b> Selective means $B\\ge5B_c$:'
     +'$$R_s\\ge\\frac{5}{\\sigma_\\tau}=\\frac{5}{0.3\\times10^{-6}}=16.7\\;\\text{Msymbol/s}$$'
     +'Between the two the channel is borderline.<br>'
     +'<b>Solution — (c).</b> $T_s>10\\sigma_\\tau=3\\;\\mu$s, so $R_s<1/(3\\times10^{-6})=1000/3\\approx333.3$ ksymbol/s. The rate can come as close to this bound as wanted but not reach it.<br>'
     +'<b>Solution — (d).</b> $T_c\\approx1/125=8$ ms. The fading is fast when $T_s>T_c$, that is when $R_s<125$ symbol/s.'
     +' Slow needs $T_s\\le0.1\\,T_c=0.8$ ms, that is $R_s\\ge1.25$ ksymbol/s. So rates from $1.25$ to just under $333.3$ ksymbol/s give slow, flat fading with negligible ISI.<br>'
     +'<b>Check.</b> At $R_s=2000/3$ ksymbol/s, $B/B_c=R_s\\sigma_\\tau=(2000/3)\\times10^{3}\\times0.3\\times10^{-6}=0.2$, the flat limit. At $125$ symbol/s, $T_s=8$ ms $=T_c$.',
  err:'Reading every rate below $16.7$ Msymbol/s as flat. From $666.7$ ksymbol/s up to $16.7$ Msymbol/s the channel is borderline, and the ISI already matters.',
  teach:'Close variant of the textbook question on the range of data rates with frequency-selective fading. Part (d) adds the lower end set by the Doppler shift.',
  figSol:()=>figRate({h:240, top:1.4, rows:[{y:0.62, segs:[[1, LOG(1250), 'err', '\\text{not slow}', 1],[LOG(1250), LOG(333e3), 'out', '\\text{slow, flat}', 1],
    [LOG(333e3), LOG(667e3), 'mid', '\\text{ISI}'],[LOG(667e3), LOG(16.7e6), 'h', '\\text{borderline}', 1],[LOG(16.7e6), 8, 'err', '\\text{selective}', 1]]}],
    cuts:[[LOG(1250)],[LOG(333e3)],[LOG(667e3)],[LOG(16.7e6)]]}) },

{ id:'D2-19', module:'M2', type:'classify', src:'Goldsmith P3.15',
  stem:'A train runs at $300$ km/h on a city line where $\\sigma_\\tau=1\\;\\mu$s. Link 1 is a $20$ MHz carrier at $3.5$ GHz with $T_s=50$ ns. Link 2 is a telemetry link at $900$ MHz that sends $200$ symbols per second.',
  parts:['Find the coherence bandwidth and apply the frequency test to both links.',
         'Find $f_D$ and $T_c$ for each link.',
         'Place each link in one of the four kinds of channel.'],
  sol:'<b>Given.</b> $v=300$ km/h, $\\sigma_\\tau=1\\;\\mu$s. Link 1: $B=20$ MHz, $f_c=3.5$ GHz, $T_s=50$ ns. Link 2: $f_c=900$ MHz, $R_s=200$ symbol/s.<br>'
     +'<b>Find.</b> $B_c$, $B/B_c$, $f_D$ and $T_c$ for each link, and the kind of channel.<br>'
     +'<b>Method.</b> The frequency test uses $B/B_c$ and the time test uses $T_s/T_c$. Each link gets both verdicts, and the pair names its kind of channel.<br>'
     +'<b>Solution — (a).</b> $B_c\\approx1/\\sigma_\\tau=1$ MHz. Link 1: $B/B_c=20$, selective. Link 2: $B\\approx R_s=200$ Hz, so $B/B_c=0.0002$, flat.<br>'
     +'<b>Solution — (b).</b> $v=300/3.6=83.33$ m/s.'
     +'$$\\begin{aligned}f_{D1}&=\\frac{83.33\\times3.5\\times10^{9}}{3\\times10^{8}}=972.2\\;\\text{Hz},&T_{c1}&\\approx1.03\\;\\text{ms}\\\\f_{D2}&=\\frac{83.33\\times9\\times10^{8}}{3\\times10^{8}}=250\\;\\text{Hz},&T_{c2}&\\approx4\\;\\text{ms}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> Link 1: $T_s/T_c=50\\times10^{-9}/1.03\\times10^{-3}=4.9\\times10^{-5}$, so slow. It is slow and frequency selective.'
     +' Link 2: $T_s=1/200=5$ ms, longer than $T_c=4$ ms, so fast. It is fast and flat.<br>'
     +'<b>Check.</b> Link 2 sees $T_s/T_c=5/4=1.25$ channel states in each symbol. Link 1 sees about $20\\,600$ symbols in one $T_c$, since $1.03\\;\\text{ms}/50\\;\\text{ns}=20\\,600$.',
  err:'Expecting the narrowband link to be the easy one. It is flat, but each $5$ ms symbol outlasts $T_c=4$ ms, so the gain changes within one symbol.',
  teach:'Close variant of the textbook question that asks whether a narrowband signal sees flat fading, extended to the time test. The two links land in opposite corners.',
  figSol:()=>{ const X = 5, Y = 6, DEC = {'-5':'0.00001','-4':'0.0001','-3':'0.001','-2':'0.01','-1':'0.1','0':'1','1':'10','2':'100'};   /* log10 axes drawn shifted so that no zero line runs inside */
    const a = P.Axes(SZ({h:330, xr:[-4.5+X, 2+X], yr:[-5.2+Y, 1.2+Y], xlabel:'B/B_c', ylabel:'T_s/T_c',
      xticksOverride:[-4+X,-3+X,-2+X,-1+X,X,1+X,2+X], xtickfmt:v=>DEC[Math.round(v-X)], yticksOverride:[-5+Y,-4+Y,-3+Y,-2+Y,-1+Y,Y,1+Y], ytickfmt:v=>DEC[Math.round(v-Y)], pad:{l:92,r:26,t:26,b:44}}));
    a.rect(-4.5+X, Y, 2+X, 1.2+Y, {fill:C.dec.err});
    a.rect(LOG(5)+X, -5.2+Y, 2+X, 1.2+Y, {fill:C.dec.h});
    a.hline(Y, {color:C.err, dash:'6 4', opacity:1}); a.vline(LOG(0.2)+X, {color:C.out, dash:'6 4', opacity:1}); a.vline(LOG(5)+X, {color:C.h, dash:'6 4', opacity:1});
    a.point(LOG(20)+X, LOG(4.9e-5)+Y, {color:C.out, r:5}); a.note(LOG(20)+X-0.1, LOG(4.9e-5)+Y, '\\text{link 1}', {tex:true, color:C.out, anchor:'end', dy:-10});
    a.point(LOG(2e-4)+X, LOG(1.25)+Y, {color:C.out, r:5}); a.note(LOG(2e-4)+X+0.1, LOG(1.25)+Y, '\\text{link 2}', {tex:true, color:C.out, dy:-10});
    a.note(-4.4+X, 0.85+Y, '\\text{fast}', {tex:true, color:C.err});
    a.note(1.95+X, -4.9+Y, '\\text{selective}', {tex:true, color:C.h, anchor:'end'});
    return a.svg(); } },

{ id:'D2-20', module:'M2', type:'classify', src:'Goldsmith P3.17',
  stem:'A $1.8$ GHz system serves cars at up to $120$ km/h in a city with $\\sigma_\\tau=2\\;\\mu$s. The designer wants a channel that is both slow and flat. Take slow as $T_s\\le0.1\\,T_c$ and flat as $T_s\\ge5\\sigma_\\tau$. Both carriers see the same power delay profile.',
  parts:['Find $f_D$ and $T_c$ at the top speed.',
         'Find the range of symbol times allowed, and the matching range of symbol rates.',
         'Repeat part (b) for a carrier of $3.6$ GHz.'],
  sol:'<b>Given.</b> $f_c=1.8$ GHz, $v=120$ km/h, $\\sigma_\\tau=2\\;\\mu$s; slow: $T_s\\le0.1T_c$; flat: $T_s\\ge5\\sigma_\\tau$; $3.6$ GHz in (c).<br>'
     +'<b>Find.</b> $f_D$, $T_c$, the window of $T_s$ and of $R_s$ at both carriers.<br>'
     +'<b>Method.</b> Flat sets a lower bound on $T_s$ and slow sets an upper bound. The design works only if the lower bound lies below the upper one.<br>'
     +'<b>Solution — (a).</b> $v=120/3.6=33.33$ m/s and $f_c/c=6$ per metre.'
     +'$$\\begin{aligned}f_D&=33.33\\times6=200\\;\\text{Hz}\\\\T_c&\\approx\\frac{1}{200}=5\\;\\text{ms}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}T_s&\\ge5\\sigma_\\tau=10\\;\\mu\\text{s}\\\\T_s&\\le0.1T_c=0.5\\;\\text{ms}\\end{aligned}$$'
     +'So $10\\;\\mu\\text{s}\\le T_s\\le0.5$ ms, and with $R_s=1/T_s$ the rate lies from $2$ to $100$ ksymbol/s.<br>'
     +'<b>Solution — (c).</b> Doubling the carrier doubles $f_D$ to $400$ Hz, so $T_c\\approx2.5$ ms. The upper bound falls to $T_s\\le0.25$ ms.'
     +' The window becomes $10\\;\\mu\\text{s}\\le T_s\\le0.25$ ms, that is $4$ to $100$ ksymbol/s. The stem gives the same delay profile at both carriers, so the lower end stays.<br>'
     +'<b>Check.</b> At $T_s=10\\;\\mu$s, $B\\approx100$ kHz and $B_c\\approx500$ kHz, so $B/B_c=0.2$, the flat limit. At $T_s=0.5$ ms and $1.8$ GHz, $T_s/T_c=0.1$.',
  err:'Keeping the $0.5$ ms upper limit after moving to $3.6$ GHz. There $T_c$ halves, so a $0.5$ ms symbol is $0.2\\,T_c$ and no longer counts as slow.',
  teach:'Creative variant built on the textbook scattering-function problem. It turns the two classification tests into a design window for the symbol rate.',
  figSol:()=>figRate({top:2.1, rows:[{y:1.45, name:'1.8\\;\\text{GHz}', segs:[[1, LOG(2e3), 'err', '\\text{not slow}', 1],[LOG(2e3), 5, 'out', '2\\text{ to }100\\;\\text{k}', 1],[5, 8, 'h', '\\text{not flat}', 1]]},
    {y:0.55, name:'3.6\\;\\text{GHz}', segs:[[1, LOG(4e3), 'err', ''],[LOG(4e3), 5, 'out', '4\\text{ to }100\\;\\text{k}', 1],[5, 8, 'h', '']]}]}) }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M2 = [

{ id:'m2-drill', module:'M2', nav:'Chapter 2 · practice questions',
  title:'Chapter 2 — practice questions',
  objective:'Twenty open-ended questions with worked solutions on Rayleigh and Rician fading, the Doppler shift, the delay spread and the kinds of channel.',
  keywords:'practice questions chapter 2 rayleigh outage fade margin rician k factor doppler shift coherence time bessel power delay profile rms delay spread coherence bandwidth flat selective slow fast',
  steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 2 · Practice D2-01 … D2-20'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. A fade margin is a power ratio in dB below the mean. Powers of separate paths add in milliwatts, never in dBm. A coherence time and a coherence bandwidth set a scale, so compare each duration and bandwidth with them.'},
  {t:'rule', short:true},
  {t:'drill', module:'M2'}
]}

];
})();
