/* ==========================================================================
   Practice questions — Module 3.

   Twenty questions in examination form on the bit error rate in noise, the
   average bit error rate in Rayleigh fading, the outage probability,
   selection combining and maximal-ratio combining. Each one is a statement
   and three or four lettered parts, and each worked solution ends in a
   figure that shows the answer. The worked solution is hidden until the
   reader asks for it.

   The course has no examination papers yet, so the shapes come from the
   end-of-chapter problems of Goldsmith, Wireless Communications (2005),
   Chapters 6 and 7. Every statement is written anew and every number set is
   new; `src` names the problem the shape follows and renders only in the
   full (unpublished) copy. Every number a solution states is re-derived by an
   independent route in verify/drills_m3.py.
   ========================================================================== */
(function(){
const P = PLOT, C = P.COL;
const LOG = Math.log10, PI = Math.PI, EXP = Math.exp, SQ = Math.sqrt;

/* ---- the mathematics the figures draw from ------------------------------ */
/* the Gaussian tail; erfc by a Chebyshev fit with a small relative error in the tail */
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.5*z);
  const y = t*EXP(-z*z-1.26551223+t*(1.00002368+t*(0.37409196+t*(0.09678418+t*(-0.18628806+t*(0.27886807+t*(-1.13520398+t*(1.48851587+t*(-0.82215223+t*0.17087277)))))))));
  return x >= 0 ? y : 2-y; };
const Q = x => 0.5*erfc(x/SQ(2));
const lin = d => Math.pow(10, d/10);
/* BER in noise, g = Eb/N0 linear: BPSK and QPSK, and 16-QAM with Gray labels */
const berB = g => Q(SQ(2*g));
const ber16 = g => { const a = SQ(0.8*g); return 0.75*Q(a) + 0.5*Q(3*a) - 0.25*Q(5*a); };
/* the Rayleigh average of Q(sqrt(beta*gamma)) is F(c) with c = beta*gbar/2 */
const F = c => 0.5*(1 - SQ(c/(1+c)));
const rayB = g => F(g);
const ray16 = g => 0.75*F(0.4*g) + 0.5*F(3.6*g) - 0.25*F(10*g);
const binom = (n, k) => { let r = 1; for(let i=1;i<=k;i++) r = r*(n-k+i)/i; return r; };
/* N-branch maximal-ratio combining, BPSK, independent identical Rayleigh branches */
const mrcB = (g, N) => { const mu = SQ(g/(1+g)); let s = 0;
  for(let k=0;k<N;k++) s += binom(N-1+k, k)*Math.pow((1+mu)/2, k);
  return Math.pow((1-mu)/2, N)*s; };
/* two-branch selection combining, BPSK: the density of the larger branch is
   two exponentials, so the average is 2F(gbar) - F(gbar/2) */
const sc2B = g => 2*F(g) - F(g/2);
/* Rayleigh outage of one branch at a ratio x = gamma_0 / gbar */
const out1 = x => 1 - EXP(-x);
/* two-branch MRC outage at the same ratio */
const outM2 = x => 1 - (1+x)*EXP(-x);

/* ---- figure helpers ------------------------------------------------------
   Every figure below is a function called when its solution is drawn, so it
   takes the palette in force. A legend is a card inside the plot it keys. */
const mdL = l => (typeof RENDER !== 'undefined' ? RENDER.md : window.renderInline)(l);
const legend = (items, at) => `<div class="legend in-plot lg-at-${at||'tr'}">${items.map(([c,l,d])=>
  `<i class="lg-${c}${d==='dot'?' lg-dot':d?' lg-dash':''}">${mdL(l)}</i>`).join('')}</div>`;
const panel = (svg, lg) => `<div style="position:relative">${svg}${lg||''}</div>`;
const SZ = o => Object.assign({w:700, h:300, pad:{l:64,r:26,t:26,b:44}, zeroAxes:false}, o);

/* An error-rate axis: the curves are plotted against log10 of the rate, and
   each decade is named by a TeX label in a strip left of the first SNR. */
const lg = x => LOG(Math.max(x, 1e-14));
function berAx(o){
  const x0 = o.xr[0], x1 = o.xr[1], mg = 0.11*(x1-x0), xr = [x0-mg, x1], dec = o.dec || [-5,-3,-1];
  const a = P.Axes(SZ(Object.assign({yr:[-6,-0.4], xlabel:'\\bar\\gamma_b\\;(\\text{dB})', ylabel:'\\bar P_b',
    yticksOverride:dec, ytickfmt:()=>''}, o, {xr})));
  dec.forEach(v => a.note(xr[0] + 0.012*(x1-xr[0]), v, '10^{'+v+'}', {tex:true, color:C.muted, dy:-5}));
  a.xmin0 = x0; a.yfloor = (o.yr ? o.yr[0] : -6) + 0.05; a.ytop = (o.yr ? o.yr[1] : -0.4);
  return a;
}
/* a curve of the error rate against the SNR in dB; f takes the linear SNR */
const berCurve = (a, f, col, o) => a.curve(d => { const v = lg(f(lin(d)));
  return (v < a.yfloor || v > a.ytop || d < a.xmin0) ? NaN : v; }, Object.assign({color:col, width:2.4, n:500}, o));
/* a marked point at SNR d (dB) and error rate p, with a TeX label set off in pixels */
const mark = (a, d, p, t, col, dx, dy, an) => { a.point(d, lg(p), {color:col, r:4.5});
  if(t) a.note(d, lg(p), t, {tex:true, color:col, anchor:an || 'start', dx:dx == null ? 8 : dx, dy:dy == null ? -8 : dy}); };
/* a probability on the log axis against a plain x; f takes x as drawn */
const logCurve = (a, f, col, o) => a.curve(x => { const v = lg(f(x));
  return (v < a.yfloor || v > a.ytop || x < a.xmin0) ? NaN : v; }, Object.assign({color:col, width:2.4, n:500}, o));
/* a bar in data coordinates, drawn under the axes */
const bar = (a, x0, x1, y0, y1, col) => a.under(`<rect x="${a.sx(x0).toFixed(1)}" y="${a.sy(Math.max(y0,y1)).toFixed(1)}"
  width="${(a.sx(x1)-a.sx(x0)).toFixed(1)}" height="${Math.abs(a.sy(y0)-a.sy(y1)).toFixed(1)}" fill="${col}" opacity="0.85" rx="2"/>`);
/* a horizontal gap between two SNRs at the level y (decades), with its length */
function gapMark(a, x0, x1, y, t, col){
  a.poly([[x0,y],[x1,y]], {color:col, width:2});
  a.point(x0, y, {r:3.4, color:col}); a.point(x1, y, {r:3.4, color:col});
  if(t) a.note((x0+x1)/2, y, t, {tex:true, color:col, anchor:'middle', dy:20});
}
/* outage of one Rayleigh branch, of N-branch selection and of two-branch MRC,
   against the average SNR in dB for a threshold g0 (linear) */
const outSC = (g0, N) => gd => Math.pow(out1(g0/lin(gd)), N);
const outMRC2 = g0 => gd => outM2(g0/lin(gd));

/* the definition of Q, said at its first use in each question that uses it */
const QD = 'Here $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}\\,dt$ is the Gaussian tail, and $Q^{-1}$ is its inverse.';

/* ======================================================================
   The question types.
   ====================================================================== */
CONTENT.DRILLTYPES.M3 = [
  { k:'awgn', name:'The bit error rate in noise',
    asks:'A modulation, an SNR per bit or per symbol, or a received power and a bit rate are given. Find the bit error rate, the SNR needed for a target or the price of more bits per symbol.',
    method:['Put every SNR per bit: $\\gamma_b=\\gamma_s/k$ for $k$ bits per symbol, and $\\gamma_b=P_r/(N_0R_b)$ from a received power.',
            'BPSK and QPSK have $P_b=Q(\\sqrt{2\\gamma_b})$, where $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}\\,dt$ is the Gaussian tail. 16-QAM has $P_b=\\tfrac34Q(a)+\\tfrac12Q(3a)-\\tfrac14Q(5a)$ with $a=\\sqrt{0.8\\gamma_b}$.',
            'For a target, invert $Q$ from the table. For 16-QAM keep only $\\tfrac34Q(a)$, then check that the other terms are negligible.'],
    go:'m3-curves' },

  { k:'rayber', name:'The average error rate in Rayleigh fading',
    asks:'An average SNR per bit or a target error rate is given for slow flat Rayleigh fading. Find the average bit error rate, the SNR needed, or the penalty against noise alone.',
    method:['For BPSK and QPSK, $\\bar P_b=\\tfrac12(1-\\mu)$ with $\\mu=\\sqrt{\\bar\\gamma_b/(1+\\bar\\gamma_b)}$; at high SNR $\\bar P_b\\approx1/(4\\bar\\gamma_b)$.',
            'For a target, put $\\mu=1-2\\bar P_b$ and $\\bar\\gamma_b=\\mu^2/(1-\\mu^2)$. For 16-QAM average each term: $F(c)=\\tfrac12[1-\\sqrt{c/(1+c)}]$ with $c=\\beta\\bar\\gamma_b/2$.',
            'The fading penalty is the SNR in fading minus the SNR in noise at the same target.'],
    go:'m3-penalty' },

  { k:'outage', name:'The outage probability in Rayleigh fading',
    asks:'A threshold SNR, or the target error rate that sets it, and an average SNR are given. Find the outage probability, the average SNR a target outage needs, or which measure fits the link.',
    method:['The threshold $\\gamma_0$ is the SNR at which the noise-only error rate meets the target.',
            'The outage is $P_{\\text{out}}=1-e^{-\\gamma_0/\\bar\\gamma}$. It depends only on the gap $\\bar\\gamma-\\gamma_0$ in dB.',
            'For a target outage, the gap is $-10\\log_{10}[-\\ln(1-P_{\\text{out}})]$ dB. Use the outage when $T_c\\gg T_s$.'],
    go:'m3-outage-b' },

  { k:'sc', name:'Selection combining',
    asks:'The number of independent Rayleigh branches, their average SNRs and a threshold are given. Find the outage, the average output SNR, the average error rate or the number of branches needed.',
    method:['Selection outputs the strongest branch, $\\gamma_\\Sigma=\\max_i\\gamma_i$. It is below $\\gamma_0$ only when every branch is.',
            'So the outage is the product of the branch outages, $\\prod_i(1-e^{-\\gamma_0/\\bar\\gamma_i})$, and $(1-e^{-\\gamma_0/\\bar\\gamma})^N$ for identical branches.',
            'The average output SNR is $\\bar\\gamma\\sum_{k=1}^N1/k$. Differentiate the CDF $(1-e^{-\\gamma/\\bar\\gamma})^N$ to get its density.'],
    go:'m3-sc-b' },

  { k:'mrc', name:'Maximal-ratio combining',
    asks:'Branch amplitudes, branch SNRs or an average SNR per branch are given. Find the combined SNR, the average error rate, the outage or the number of branches needed, and compare with selection or equal gain.',
    method:['MRC weights each branch by its amplitude, $a_i\\propto r_i$, and gives $\\gamma_\\Sigma=\\sum_i\\gamma_i$. The mean rises $N$ times: the array gain.',
            'In Rayleigh fading $\\bar P_b=\\big(\\tfrac{1-\\mu}{2}\\big)^N\\sum_{k=0}^{N-1}\\binom{N-1+k}{k}\\big(\\tfrac{1+\\mu}{2}\\big)^k$. At high SNR it falls as $\\bar\\gamma^{-N}$: diversity order $N$.',
            'For $N=2$ the outage is $1-(1+x_0)e^{-x_0}$ with $x_0=\\gamma_0/\\bar\\gamma$. Equal gain gives $\\bar\\gamma[1+(N-1)\\pi/4]$ on average.'],
    go:'m3-mrc-ber' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. The bit error rate in noise ------------------------------------- */

{ id:'D3-01', module:'M3', type:'awgn', src:'Goldsmith P6.1',
  stem:'A receiver measures an SNR per symbol of $\\gamma_s=E_s/N_0=12$ dB. The modem can send QPSK or 16-QAM, both with Gray labels. Both use $1$ Msymbol/s and the same symbol energy.',
  parts:['Find the SNR per bit $\\gamma_b$ of QPSK and of 16-QAM, in dB and in linear units.',
         'Find the bit error rate of QPSK.',
         'Find the bit error rate of 16-QAM.',
         'Find the bit rate and the number of bit errors per second of each modulation.'],
  sol:'<b>Given.</b> $\\gamma_s=12$ dB; QPSK carries $k=2$ bits per symbol and 16-QAM $k=4$; $1$ Msymbol/s.<br>'
     +'<b>Find.</b> $\\gamma_b$ of each, $P_b$ of each, the two bit rates and the bit errors per second.<br>'
     +'<b>Method.</b> The error formulas are written in the SNR per bit. A symbol carries $k$ bits, so $E_s=kE_b$ and $\\gamma_b=\\gamma_s/k$. Then each formula gives $P_b$. '+QD+'<br>'
     +'<b>Solution — (a).</b> In linear units $\\gamma_s=10^{1.2}=15.8489$.'
     +'$$\\begin{aligned}\\gamma_b^{\\text{QPSK}}&=12-10\\log_{10}2\\\\&=12-3.01=8.99\\;\\text{dB}\\\\\\gamma_b^{16\\text{-QAM}}&=12-10\\log_{10}4\\\\&=12-6.02=5.98\\;\\text{dB}\\end{aligned}$$'
     +'In linear units these are $15.8489/2=7.924$ and $15.8489/4=3.962$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}P_b&=Q\\big(\\sqrt{2\\times7.924}\\big)\\\\&=Q\\big(\\sqrt{15.85}\\big)\\\\&=Q(3.981)\\\\&=3.43\\times10^{-5}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The distance to a threshold, in noise deviations, is $a=\\sqrt{0.8\\gamma_b}$.'
     +'$$\\begin{aligned}a&=\\sqrt{0.8\\times3.962}\\\\&=\\sqrt{3.170}=1.7804\\\\P_b&=\\tfrac34Q(a)+\\tfrac12Q(3a)-\\tfrac14Q(5a)\\\\&\\approx\\tfrac34Q(1.7804)\\\\&=\\tfrac34\\times0.03751\\\\&=0.02813\\end{aligned}$$'
     +'The terms $Q(3a)$ and $Q(5a)$ are below $10^{-7}$, so they do not change the result.<br>'
     +'<b>Solution — (d).</b> QPSK sends $2$ Mbit/s and makes $2\\times10^{6}\\times3.43\\times10^{-5}=69$ bit errors per second. 16-QAM sends $4$ Mbit/s and makes $4\\times10^{6}\\times0.02813=1.13\\times10^{5}$ bit errors per second. 16-QAM doubles the bit rate but makes about $1600$ times more errors per second.<br>'
     +'<b>Check.</b> Go back to the symbol energy. QPSK has $\\pm\\sqrt{E_s/2}$ on each axis, so its argument is $\\sqrt{\\gamma_s}=\\sqrt{15.8489}=3.981$. 16-QAM has $E_s=10d^2$, so $a^2=2d^2/N_0=0.2\\gamma_s=3.170$. Both agree with the work above.',
  err:'Putting $\\gamma_s$ into $Q(\\sqrt{2\\gamma_b})$. For QPSK this gives $Q(\\sqrt{31.70})=Q(5.630)$, far below the true $3.43\\times10^{-5}$.',
  teach:'Close variant of the textbook shape. Equal symbol energy hides a large difference per bit, which part (d) turns into errors per second.',
  figSol:()=>{ const a = berAx({xr:[0,14], xstep:2, xlabel:'\\gamma_b\\;(\\text{dB})', ylabel:'P_b'});
    berCurve(a, berB, C.in); berCurve(a, ber16, C.mid);
    mark(a, 8.99, 3.43e-5, '3.43\\times10^{-5}', C.out, 12, -12);
    mark(a, 5.98, 0.02813, '0.02813', C.out, 10, -12);
    return panel(a.svg(), legend([['in','QPSK'],['mid','16-QAM']])); } },

{ id:'D3-02', module:'M3', type:'awgn', src:'Goldsmith P6.9',
  stem:'A BPSK link receives $P_r=-102$ dBm. The receiver noise figure is $6$ dB and the bit rate is $R_b=1$ Mbit/s. Voice needs $P_b\\le10^{-3}$, and data needs $P_b\\le10^{-6}$. The channel adds only noise.',
  parts:['Find the SNR per bit $\\gamma_b$.',
         'Find the bit error rate. Is the link good enough for voice?',
         'Find the largest bit rate that meets the voice target.',
         'Find the largest bit rate that meets the data target.'],
  sol:'<b>Given.</b> $P_r=-102$ dBm, $NF=6$ dB, $R_b=1$ Mbit/s, BPSK; targets $10^{-3}$ and $10^{-6}$.<br>'
     +'<b>Find.</b> $\\gamma_b$, $P_b$, and the largest $R_b$ for each target.<br>'
     +'<b>Method.</b> The energy per bit is $E_b=P_r/R_b$ and the noise density is $N_0=-174+NF$ dBm/Hz. So $\\gamma_b=P_r-N_0-10\\log_{10}R_b$ in dB. A lower bit rate gives each bit more energy. '+QD+'<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\gamma_b&=P_r-(-174+NF)-10\\log_{10}R_b\\\\&=-102+174-6-60\\\\&=6\\;\\text{dB}\\end{aligned}$$'
     +'In linear units $\\gamma_b=10^{0.6}=3.981$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}P_b&=Q\\big(\\sqrt{2\\times3.981}\\big)\\\\&=Q\\big(\\sqrt{7.962}\\big)\\\\&=Q(2.822)\\\\&=0.0024\\end{aligned}$$'
     +'This is above $10^{-3}$, so the link fails for voice.<br>'
     +'<b>Solution — (c).</b> The table gives $Q^{-1}(0.001)=3.0902$, so the link needs $\\gamma_b\\ge3.0902^2/2=4.775$, that is $6.79$ dB. The bit rate enters only through $10\\log_{10}R_b$:'
     +'$$\\begin{aligned}10\\log_{10}R_b&\\le-102+174-6-6.79=59.21\\\\R_b&\\le10^{5.921}=8.34\\times10^{5}\\;\\text{bit/s}\\end{aligned}$$With more digits the bound is $R_{\\max}\\approx833.77$ kbit/s.'
     +'The largest whole number of kbit/s is $833$. At $834$ kbit/s the error rate is $1.0014\\times10^{-3}$, just above the target.<br>'
     +'<b>Solution — (d).</b> The table gives $Q^{-1}(0.000001)=4.753$, so $\\gamma_b\\ge4.753^2/2=11.30$, that is $10.53$ dB.'
     +'$$\\begin{aligned}10\\log_{10}R_b&\\le66-10.53=55.47\\\\R_b&\\le10^{5.547}=3.52\\times10^{5}\\;\\text{bit/s}\\end{aligned}$$'
     +'The data link must slow down to $352$ kbit/s.<br>'
     +'<b>Check.</b> The received power is fixed, so the largest bit rate is inversely proportional to the needed $\\gamma_b$. The ratio of the two bounds is $8.34/3.52=2.37$, and the ratio of the needs is $11.30/4.775=2.37$.',
  err:'Leaving out the noise figure. Then $\\gamma_b=12$ dB, and the link looks good enough for data at $1$ Mbit/s.',
  teach:'Close variant of the textbook shape with a link budget in front. It connects the SNR per bit to the bit rate through $E_b=P_r/R_b$.',
  figSol:()=>{ const a = berAx({xr:[0,14], xstep:2, xlabel:'\\gamma_b\\;(\\text{dB})', ylabel:'P_b', yr:[-7,-0.4], dec:[-6,-4,-2]});
    berCurve(a, berB, C.in);
    a.hline(-3, {color:C.err, dash:'6 4', opacity:1}); a.hline(-6, {color:C.err, dash:'6 4', opacity:1});
    mark(a, 6, 0.0024, '0.0024', C.out, 10, -4);
    mark(a, 6.79, 1e-3, '6.79\\;\\text{dB}', C.mid, -10, 20, 'end');
    mark(a, 10.53, 1e-6, '10.53\\;\\text{dB}', C.mid, -10, 20, 'end');
    return panel(a.svg(), legend([['in','BPSK in noise'],['err','targets',1]])); } },

{ id:'D3-03', module:'M3', type:'awgn', src:'Goldsmith P6.13',
  stem:'A designer must choose QPSK or 16-QAM, both with Gray labels, for a link in noise that needs $P_b=10^{-5}$.',
  parts:['Find the SNR per bit that QPSK needs.',
         'Find the SNR per bit that 16-QAM needs. Keep only the first term of its error rate, and check that the second term is negligible.',
         'Find the power penalty of 16-QAM, in dB.',
         'A colleague compares the SNR per symbol $\\gamma_s$ that each modulation needs instead. What gap does he find, and why does it differ?'],
  sol:'<b>Given.</b> Target $P_b=10^{-5}$; QPSK ($k=2$) and 16-QAM ($k=4$) in noise.<br>'
     +'<b>Find.</b> $\\gamma_b$ of each, the penalty, and the gap in the needed $\\gamma_s$.<br>'
     +'<b>Method.</b> Each error rate falls steadily with $\\gamma_b$, so set it equal to the target and invert $Q$. '+QD+' Near the target the 16-QAM term $\\tfrac34Q(a)$ dominates, because $Q(3a)$ is many decades smaller.<br>'
     +'<b>Solution — (a).</b> $Q(\\sqrt{2\\gamma_b})=10^{-5}$, and the table gives $Q^{-1}(0.00001)=4.264891$.'
     +'$$\\begin{aligned}\\gamma_b&=\\frac{4.264891^2}{2}\\\\&=\\frac{18.189295}{2}=9.09465\\\\&=9.5879\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\tfrac34Q(a)&=10^{-5}\\\\Q(a)&=\\tfrac43\\times10^{-5}\\\\a&=4.200211\\\\\\gamma_b&=\\frac{a^2}{0.8}\\\\&=\\frac{17.64177}{0.8}=22.0522\\\\&=13.4345\\;\\text{dB}\\end{aligned}$$'
     +'The second term is $\\tfrac12Q(3a)=\\tfrac12Q(12.60)$, below $10^{-35}$. It is negligible.<br>'
     +'<b>Solution — (c).</b> $$13.4345-9.5879=3.847\\;\\text{dB}$$'
     +'16-QAM needs $3.847$ dB more energy per bit to carry twice as many bits per symbol.<br>'
     +'<b>Solution — (d).</b> In dB the SNR per symbol is $\\gamma_s=\\gamma_b+10\\log_{10}k$. 16-QAM adds $10\\log_{10}4$ and QPSK adds $10\\log_{10}2$. So the gap in the needed $\\gamma_s$ grows by $10\\log_{10}2=3.010$ dB:'
     +'$$3.847+3.010=6.857\\;\\text{dB}$$'
     +'The extra $3.010$ dB is not a cost of the modulation. A 16-QAM symbol carries four bits, so its energy must cover twice as many bits.<br>'
     +'<b>Check.</b> The full three-term formula at $\\gamma_b=13.4345$ dB gives $1.00\\times10^{-5}$, so dropping the two small terms changed nothing.',
  err:'Setting $Q(a)=10^{-5}$ without the factor $\\tfrac34$. That gives $a=4.2649$ and $13.57$ dB, $0.13$ dB more than needed.',
  teach:'Close variant of the textbook power-penalty problem, with 16-QAM in place of 16-PSK. Part (d) compares the needed SNR per symbol. That gap exceeds the bit-SNR gap by $3.010$ dB, because a 16-QAM symbol carries twice the bits of a QPSK symbol.',
  figSol:()=>{ const a = berAx({xr:[0,16], xstep:2, xlabel:'\\gamma_b\\;(\\text{dB})', ylabel:'P_b', yr:[-7,-0.4], dec:[-6,-4,-2]});
    berCurve(a, berB, C.in); berCurve(a, ber16, C.mid);
    a.hline(-5, {color:C.err, dash:'6 4', opacity:1});
    gapMark(a, 9.5879, 13.4345, -5, '3.847\\;\\text{dB}', C.out);
    return panel(a.svg(), legend([['in','QPSK'],['mid','16-QAM'],['err','target',1]])); } },

{ id:'D3-04', module:'M3', type:'awgn', src:'Goldsmith P6.5',
  stem:'A 16-QAM receiver with Gray labels has average symbol energy $E_s=1$. Each axis carries the levels $\\pm d$ and $\\pm3d$. The noise on each axis is Gaussian with deviation $\\sigma=0.12$, so $N_0/2=\\sigma^2$.',
  parts:['Find $d$ and the energy per bit $E_b$.',
         'Find $a=d/\\sigma$ and the SNR per bit $\\gamma_b$. Check that $a^2=0.8\\gamma_b$.',
         'Find the bit error rate.',
         'Find the largest $\\sigma$ for which the bit error rate stays at $10^{-4}$ or below.'],
  sol:'<b>Given.</b> 16-QAM, $E_s=1$, levels $\\pm d,\\pm3d$ per axis, $\\sigma=0.12$, $N_0=2\\sigma^2$.<br>'
     +'<b>Find.</b> $d$, $E_b$, $a$, $\\gamma_b$, $P_b$ and the largest $\\sigma$ for $10^{-4}$.<br>'
     +'<b>Method.</b> The average energy fixes $d$ through $E_s=10d^2$. The error rate depends only on $a$, the number of noise deviations between a level and its nearest threshold. '+QD+'<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}d&=\\sqrt{\\frac{E_s}{10}}\\\\&=\\sqrt{0.1}=0.316228\\\\E_b&=\\frac{E_s}{4}=0.25\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}a&=\\frac{d}{\\sigma}=\\frac{0.316228}{0.12}=2.6352\\\\N_0&=2\\sigma^2=0.0288\\\\\\gamma_b&=\\frac{E_b}{N_0}=\\frac{0.25}{0.0288}=8.6806\\end{aligned}$$'
     +'That is $9.39$ dB. Now $a^2=2.6352^2=6.944$ and $0.8\\gamma_b=0.8\\times8.6806=6.944$, as required.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}P_b&=\\tfrac34Q(2.6352)+\\tfrac12Q(7.906)-\\tfrac14Q(13.18)\\\\&\\approx\\tfrac34\\times0.00420\\\\&=0.00315\\end{aligned}$$'
     +'The second and third terms are below $10^{-14}$.<br>'
     +'<b>Solution — (d).</b> Keep the first term: $\\tfrac34Q(a)\\le10^{-4}$, so $Q(a)\\le1.3333\\times10^{-4}$. $Q$ falls as $a$ grows, so $a\\ge Q^{-1}(0.00013333)=3.6457$. Since $\\sigma>0$, multiplying by $\\sigma/3.6457$ keeps the direction:'
     +'$$\\begin{aligned}\\frac{d}{\\sigma}&\\ge3.6457\\\\\\sigma&\\le\\frac{0.316228}{3.6457}=0.0867\\end{aligned}$$<br>'
     +'<b>Check.</b> Go back through the SNR per bit that $a=3.6457$ needs.'
     +'$$\\begin{aligned}\\gamma_b&=\\frac{3.6457^2}{0.8}\\\\&=\\frac{13.2911}{0.8}=16.614\\end{aligned}$$'
     +'Then $\\sigma^2=E_b/(2\\gamma_b)=0.125/16.614=0.007524$, and $\\sigma=0.0867$.',
  err:'Taking $d=\\sqrt{E_s}/3$, as if the outer level held all the energy. The four levels have mean square $5d^2$ per axis, so $E_s=10d^2$.',
  teach:'Close variant of the textbook approximation problem for 16-QAM, written in the level and noise picture of the scenes.',
  figSol:()=>{ const s = 0.12, d = SQ(0.1), g = (x, m) => EXP(-(x-m)*(x-m)/(2*s*s))/(s*SQ(2*PI)), pk = g(0, 0);
    const a = P.Axes(SZ({xr:[-1.5,1.5], yr:[0,1.6*pk], xlabel:'r\\;(\\text{one axis})', ylabel:'\\text{density}', xunit:'d',
      xticksOverride:[-3*d,-d,d,3*d], xtickfmt:v=>['-3d','-d','d','3d'][Math.round((v/d+3)/2)], yticksOverride:[], ytickfmt:()=>''}));
    [-2*d, 0, 2*d].forEach(t => a.vline(t, {color:C.err, dash:'6 4', opacity:1}));
    [-3*d, -d, 3*d].forEach(m => a.curve(x=>g(x, m), {color:C.mid, width:2, n:400}));
    a.curve(x=>g(x, d), {color:C.out, width:2.6, n:400});
    a.note(d, 1.12*pk, 'a=d/\\sigma=2.6352', {tex:true, color:C.out, anchor:'middle'});
    return panel(a.svg(), legend([['out','level $d$ sent'],['mid','the other levels'],['err','thresholds',1]], 'tl-axis')); } },

/* ---- B. The average error rate in Rayleigh fading ----------------------- */

{ id:'D3-05', module:'M3', type:'rayber', src:'Goldsmith P6.9',
  stem:'A BPSK link runs at an average SNR per bit of $\\bar\\gamma_b=9$ dB. A voice service needs a bit error rate of $10^{-3}$ or less.',
  parts:['Find the bit error rate when the channel adds only noise and the SNR stays at $9$ dB. Does the link meet the voice target?',
         'Find the average bit error rate in slow flat Rayleigh fading with the same average SNR. Does the link meet the voice target?',
         'Compare the result of part (b) with the high-SNR approximation $1/(4\\bar\\gamma_b)$.',
         'Find the average bit error rate in Rayleigh fading when the average SNR rises to $19$ dB. By what factor has it fallen?'],
  sol:'<b>Given.</b> BPSK, $\\bar\\gamma_b=9$ dB, then $19$ dB; voice target $P_b\\le10^{-3}$.<br>'
     +'<b>Find.</b> $P_b$ in noise, $\\bar P_b$ in Rayleigh fading, the approximation $1/(4\\bar\\gamma_b)$, and $\\bar P_b$ at $19$ dB.<br>'
     +'<b>Method.</b> In noise the SNR is fixed, so $P_b=Q(\\sqrt{2\\gamma_b})$. '+QD+' In slow flat fading each moment has its own SNR. Averaging $Q(\\sqrt{2\\gamma})$ over the exponential SNR density gives $\\bar P_b=\\tfrac12(1-\\mu)$ with $\\mu=\\sqrt{\\bar\\gamma_b/(1+\\bar\\gamma_b)}$.<br>'
     +'<b>Solution — (a).</b> The SNR is $\\gamma_b=10^{0.9}=7.9433$.'
     +'$$\\begin{aligned}P_b&=Q\\big(\\sqrt{2\\times7.9433}\\big)\\\\&=Q\\big(\\sqrt{15.887}\\big)\\\\&=Q(3.986)\\\\&=3.4\\times10^{-5}\\end{aligned}$$'
     +'This is below $10^{-3}$, so the link meets the voice target in noise.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\mu&=\\sqrt{\\frac{7.9433}{8.9433}}\\\\&=\\sqrt{0.888184}=0.942435\\\\\\bar P_b&=\\tfrac12(1-0.942435)\\\\&=\\tfrac12\\times0.057565\\\\&=0.02878\\end{aligned}$$'
     +'This is about $29$ times the voice target, so the link fails in fading.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\frac{1}{4\\bar\\gamma_b}&=\\frac{1}{4\\times7.9433}\\\\&=\\frac{1}{31.773}=0.03147\\end{aligned}$$'
     +'The approximation is $0.03147/0.02878=1.093$ times the exact value, $9.3\\%$ too high. At $9$ dB the SNR is not yet large enough for it.<br>'
     +'<b>Solution — (d).</b> Now $\\bar\\gamma_b=10^{1.9}=79.433$.'
     +'$$\\begin{aligned}\\mu&=\\sqrt{\\frac{79.433}{80.433}}\\\\&=\\sqrt{0.987567}=0.993764\\\\\\bar P_b&=\\tfrac12(1-0.993764)\\\\&=\\tfrac12\\times0.006236=0.003118\\end{aligned}$$'
     +'The rate has fallen by $0.02878/0.003118=9.2$ times for $10$ dB, close to the factor $10$ that $1/(4\\bar\\gamma_b)$ predicts.<br>'
     +'<b>Check.</b> Since $(1-\\mu)(1+\\mu)=1-\\mu^2=1/(1+\\bar\\gamma_b)$, the average is also $\\bar P_b=1/[2(1+\\bar\\gamma_b)(1+\\mu)]$. At $9$ dB this is $1/(2\\times8.94328\\times1.942435)=1/34.743=0.02878$, as in part (b).',
  err:'Using the noise-only curve for a fading link. It gives $3.4\\times10^{-5}$ at $9$ dB, while the fading link averages $0.02878$, about $860$ times more errors.',
  teach:'Close variant of the textbook shape. Part (d) shows the ten-times-per-ten-dB rule emerging as the SNR grows.',
  figSol:()=>{ const a = berAx({xr:[0,30], xstep:5});
    berCurve(a, berB, C.in); berCurve(a, rayB, C.err);
    a.hline(-3, {color:C.err, dash:'6 4', opacity:1});
    mark(a, 9, berB(lin(9)), '3.4\\times10^{-5}', C.in);
    mark(a, 9, rayB(lin(9)), '0.02878', C.out, -10, 22, 'end');
    mark(a, 19, rayB(lin(19)), '0.003118', C.out, 10, -12);
    return panel(a.svg(), legend([['in','noise only'],['err','Rayleigh fading'],['err','voice target',1]])); } },

{ id:'D3-06', module:'M3', type:'rayber', src:'Goldsmith P6.13',
  stem:'A link needs an average bit error rate of $10^{-4}$. It can use QPSK or 16-QAM, both with Gray labels. Compare what QPSK needs in noise and in slow flat Rayleigh fading, and what 16-QAM needs in fading.',
  parts:['Find the SNR per bit that QPSK needs in noise.',
         'Find the average SNR per bit that QPSK needs in Rayleigh fading, from the exact average.',
         'Find the fading penalty of QPSK.',
         'Use the high-SNR form $\\bar P_b\\approx1.989/(4\\bar\\gamma_b)$ of 16-QAM to find what it needs in fading, and its gap to QPSK.'],
  sol:'<b>Given.</b> Target $10^{-4}$; QPSK and 16-QAM; noise alone, then Rayleigh fading.<br>'
     +'<b>Find.</b> $\\gamma_b$ of QPSK in noise, $\\bar\\gamma_b$ of QPSK in fading, the penalty, and $\\bar\\gamma_b$ of 16-QAM in fading.<br>'
     +'<b>Method.</b> In noise invert $Q(\\sqrt{2\\gamma_b})$. '+QD+' In fading invert $\\tfrac12(1-\\mu)$: first $\\mu=1-2\\bar P_b$, then $\\bar\\gamma_b=\\mu^2/(1-\\mu^2)$. The penalty is the horizontal gap between the curves at the target.<br>'
     +'<b>Solution — (a).</b> The table gives $Q^{-1}(0.0001)=3.7190$.'
     +'$$\\begin{aligned}\\gamma_b&=\\frac{3.7190^2}{2}\\\\&=\\frac{13.831}{2}=6.9155\\\\&=8.40\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\mu&=1-2\\times10^{-4}=0.9998\\\\1-\\mu^2&=(1-\\mu)(1+\\mu)\\\\&=0.0002\\times1.9998=3.9996\\times10^{-4}\\\\\\bar\\gamma_b&=\\frac{\\mu^2}{1-\\mu^2}=\\frac{0.99960}{3.9996\\times10^{-4}}=2499\\\\&=33.98\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$33.98-8.40=25.58\\;\\text{dB}$$'
     +'Fading costs QPSK $25.58$ dB at this target, a power factor of $10^{2.558}=361$.<br>'
     +'<b>Solution — (d).</b> The factor comes from the three averaged terms, $\\tfrac{0.75}{0.4}+\\tfrac{0.5}{3.6}-\\tfrac{0.25}{10}=1.875+0.139-0.025=1.989$.'
     +'$$\\begin{aligned}\\frac{1.989}{4\\bar\\gamma_b}&=10^{-4}\\\\\\bar\\gamma_b&=\\frac{1.989}{4\\times10^{-4}}=4972.5\\\\&=36.97\\;\\text{dB}\\end{aligned}$$'
     +'The gap to QPSK is $36.97-33.98=2.99$ dB.<br>'
     +'<b>Check.</b> At this target $1/(4\\bar\\gamma_b)$ is accurate for QPSK: $\\bar\\gamma_b=1/(4\\times10^{-4})=2500$, which is $33.98$ dB, as in part (b). The 16-QAM gap is then $10\\log_{10}1.989=2.99$ dB directly.',
  err:'Inverting the noise-only formula with the average SNR. QPSK would seem to need $8.40$ dB in fading, $25.58$ dB less than it does.',
  teach:'Close variant of the textbook power-penalty problem, part (e), with 16-QAM in place of 16-PSK and a new target.',
  figSol:()=>{ const a = berAx({xr:[0,45], xstep:5});
    berCurve(a, berB, C.in); berCurve(a, rayB, C.err); berCurve(a, ray16, C.mid);
    a.hline(-4, {color:C.err, dash:'6 4', opacity:1});
    gapMark(a, 8.40, 33.98, -4, '25.58\\;\\text{dB}', C.out);
    a.point(36.97, -4, {color:C.mid, r:4.5}); a.note(36.97, -4, '36.97', {tex:true, color:C.mid, dx:8, dy:-14});
    return panel(a.svg(), legend([['in','QPSK, noise'],['err','QPSK, Rayleigh'],['mid','16-QAM, Rayleigh'],['err','target',1]])); } },

{ id:'D3-07', module:'M3', type:'rayber', src:'Goldsmith P6.17',
  stem:'A sensor link uses BPSK at $R_b=100$ kbit/s in slow flat Rayleigh fading and needs $\\bar P_b=5\\times10^{-4}$. The receiver noise figure is $7$ dB. The transmitter sends $20$ dBm with $0$ dB antennas. The mean path loss is $70$ dB at $10$ m and grows by $35$ dB a decade beyond.',
  parts:['Find the average SNR per bit the link needs.',
         'Find the mean received power it needs, in dBm.',
         'Find the largest distance.',
         'A designer uses the noise-only error rate instead. How many dB less does he ask for, and how many times too far is his range?'],
  sol:'<b>Given.</b> BPSK, $R_b=10^{5}$ bit/s, $\\bar P_b=5\\times10^{-4}$, $NF=7$ dB, $P_t=20$ dBm, $PL(10\\;\\text{m})=70$ dB, $35$ dB a decade.<br>'
     +'<b>Find.</b> $\\bar\\gamma_b$, $\\bar P_r$, $d_{\\max}$, and the noise-only design.<br>'
     +'<b>Method.</b> Invert the Rayleigh average for $\\bar\\gamma_b$. The noise in the bit rate, $N_0R_b$, turns $\\bar\\gamma_b$ into a power. The path-loss model turns that power into a distance. '+QD+'<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\mu&=1-2\\times5\\times10^{-4}=0.999\\\\\\bar\\gamma_b&=\\frac{\\mu^2}{1-\\mu^2}=\\frac{0.998001}{0.001999}=499.25\\\\&=26.983\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $N_0R_b=-174+7+10\\log_{10}10^{5}=-117$ dBm.'
     +'$$\\bar P_r=-117+26.983=-90.02\\;\\text{dBm}$$<br>'
     +'<b>Solution — (c).</b> The largest loss is $20-(-90.02)=110.02$ dB.'
     +'$$\\begin{aligned}70+35\\log_{10}\\frac{d}{10}&=110.02\\\\\\log_{10}\\frac{d}{10}&=\\frac{40.02}{35}=1.143\\\\d_{\\max}&=10\\times10^{1.143}=139\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> In noise, $Q(\\sqrt{2\\gamma_b})=5\\times10^{-4}$ and $Q^{-1}(0.0005)=3.2905$. So $\\gamma_b=3.2905^2/2=5.414$, which is $7.335$ dB.'
     +'$$26.983-7.335=19.648\\;\\text{dB}$$'
     +'That many dB buy distance at $35$ dB a decade: $10^{19.648/35}=10^{0.5614}=3.64$. The noise-only design claims a range $3.64$ times too long.<br>'
     +'<b>Check.</b> At $139$ m the loss is $70+35\\log_{10}13.9=110.0$ dB. Then $\\bar P_r=20-110.0=-90.0$ dBm and $\\bar\\gamma_b=27.0$ dB, the needed $26.98$ dB within the rounding of $d$.',
  err:'Planning a fading link with the noise-only curve. The range comes out $3.64$ times too long, $507$ m instead of $139$ m.',
  teach:'Close variant of the textbook shape with shadowing left out, so only the Rayleigh average sets the margin. It ties Chapter 3 back to the path loss of Chapter 1.',
  figSol:()=>{ const pr = v => 20-70-35*(v-1), need = -90.02, nn = -90.02-19.648;
    const a = P.Axes(SZ({xr:[1,3], yr:[-130,-40], xlabel:'d', ylabel:'\\bar P_r\\;(\\text{dBm})',
      xticksOverride:[1,2,3], xtickfmt:v=>['10 m','100 m','1 km'][v-1], ytarget:5}));
    a.curve(pr, {color:C.out, width:2.6});
    a.hline(need, {color:C.err, dash:'6 4', opacity:1}); a.hline(nn, {color:C.in, dash:'6 4', opacity:1});
    a.point(LOG(139), need, {color:C.out}); a.note(LOG(139), need, '139\\;\\text{m}', {tex:true, color:C.out, anchor:'end', dx:-8, dy:22});
    a.point(LOG(139*3.642), nn, {color:C.in}); a.note(LOG(139*3.642), nn, '3.64\\times\\;\\text{too far}', {tex:true, color:C.in, anchor:'end', dx:-8, dy:22});
    return panel(a.svg(), legend([['out','$\\bar P_r(d)$'],['err','need in fading',1],['in','need from the noise-only curve',1]])); } },

{ id:'D3-08', module:'M3', type:'rayber', src:'Goldsmith P6.13',
  stem:'16-QAM with Gray labels runs in slow flat Rayleigh fading at $\\bar\\gamma_b=20$ dB. Its average bit error rate is $\\bar P_b=\\tfrac34F(0.4\\bar\\gamma_b)+\\tfrac12F(3.6\\bar\\gamma_b)-\\tfrac14F(10\\bar\\gamma_b)$, with $F(c)=\\tfrac12\\big[1-\\sqrt{c/(1+c)}\\big]$.',
  parts:['Find the three values of $c$ and of $F(c)$.',
         'Find $\\bar P_b$.',
         'Find $\\bar P_b$ of QPSK at the same average SNR, and the ratio of the two.',
         'Compare part (b) with the high-SNR form $1.989/(4\\bar\\gamma_b)$. What gap in dB does the ratio of part (c) stand for?'],
  sol:'<b>Given.</b> 16-QAM, $\\bar\\gamma_b=20$ dB, so $\\bar\\gamma_b=100$; the three-term average with $F(c)$.<br>'
     +'<b>Find.</b> $c$ and $F(c)$ for each term, $\\bar P_b$ of 16-QAM and of QPSK, their ratio, and the high-SNR form.<br>'
     +'<b>Method.</b> Each term $Q(\\sqrt{\\beta\\gamma})$ of the noise-only rate averages to $F(c)$ with $c=\\beta\\bar\\gamma_b/2$. '+QD+' The weights $\\tfrac34$, $\\tfrac12$, $-\\tfrac14$ stay as they are.<br>'
     +'<b>Solution — (a).</b> The values of $c$ are $0.4\\times100=40$, $3.6\\times100=360$ and $10\\times100=1000$.'
     +'$$\\begin{aligned}F(40)&=\\tfrac12\\big(1-\\sqrt{40/41}\\big)\\\\&=\\tfrac12(1-0.987730)=6.135\\times10^{-3}\\\\F(360)&=\\tfrac12\\big(1-\\sqrt{360/361}\\big)\\\\&=\\tfrac12(1-0.998614)=0.693\\times10^{-3}\\\\F(1000)&=\\tfrac12\\big(1-\\sqrt{1000/1001}\\big)\\\\&=\\tfrac12(1-0.999500)=0.250\\times10^{-3}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\bar P_b&=\\big(0.75\\times6.135+0.5\\times0.693-0.25\\times0.250\\big)\\times10^{-3}\\\\&=(4.60+0.35-0.06)\\times10^{-3}\\\\&=4.89\\times10^{-3}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> QPSK has $\\beta=2$, so $c=\\bar\\gamma_b=100$.'
     +'$$\\begin{aligned}F(100)&=\\tfrac12\\big(1-\\sqrt{100/101}\\big)\\\\&=\\tfrac12(1-0.995037)=2.48\\times10^{-3}\\\\\\frac{4.89}{2.48}&=1.97\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> $1.989/(4\\times100)=4.97\\times10^{-3}$, about $2\\%$ above the exact $4.89\\times10^{-3}$. At high SNR both curves fall as $1/\\bar\\gamma_b$. There a fixed ratio is close to a fixed horizontal gap. In this high-SNR approximation the ratio $1.97$ stands for $10\\log_{10}1.97=2.94$ dB. The exact horizontal gap at the QPSK rate $2.48\\times10^{-3}$ is $2.98$ dB. The high-SNR gap is $10\\log_{10}1.989=2.99$ dB.<br>'
     +'<b>Check.</b> Since $(1-\\mu)(1+\\mu)=1/(1+c)$, also $F(c)=1/[2(1+c)(1+\\mu)]$. For $c=40$ this is $1/(2\\times41\\times1.987730)=1/162.99=6.135\\times10^{-3}$, as in part (a).',
  err:'Adding the third term instead of subtracting it. That gives $5.01\\times10^{-3}$ instead of $4.89\\times10^{-3}$.',
  teach:'Close variant of parts (c) and (d) of the textbook problem, with 16-QAM in place of 16-PSK. It shows that the fading gap between the two modulations is close to $3$ dB at every high SNR.',
  figSol:()=>{ const a = berAx({xr:[0,40], xstep:5});
    berCurve(a, rayB, C.err); berCurve(a, ray16, C.mid);
    berCurve(a, g => 1.989/(4*g), C.mid, {dash:'6 4', width:1.8});
    mark(a, 20, 4.89e-3, '4.89\\times10^{-3}', C.out, 10, -8);
    mark(a, 20, 2.48e-3, '2.48\\times10^{-3}', C.out, -10, 22, 'end');
    return panel(a.svg(), legend([['mid','16-QAM, exact'],['mid','$1.989/(4\\bar\\gamma_b)$',1],['err','QPSK']])); } },

/* ---- C. The outage probability in Rayleigh fading ----------------------- */

{ id:'D3-09', module:'M3', type:'outage', src:'Goldsmith P7.1',
  stem:'A QPSK link in slow flat Rayleigh fading is in outage whenever its bit error rate exceeds $10^{-2}$. Its average SNR per bit is $\\bar\\gamma_b=16$ dB.',
  parts:['Find the threshold SNR $\\gamma_0$.',
         'Find the outage probability.',
         'Find the average SNR that brings the outage down to $0.5\\%$.',
         'How many dB more is that? Compare the fall in outage with the small-outage rule $P_{\\text{out}}\\approx\\gamma_0/\\bar\\gamma_b$.'],
  sol:'<b>Given.</b> QPSK, outage when $P_b>10^{-2}$, $\\bar\\gamma_b=16$ dB, target outage $0.5\\%$.<br>'
     +'<b>Find.</b> $\\gamma_0$, $P_{\\text{out}}$ at $16$ dB, the $\\bar\\gamma_b$ for $0.5\\%$, and the increase in dB.<br>'
     +'<b>Method.</b> In slow fading the error rate at each moment is the noise-only rate at that moment\'s SNR. So the link is out when $\\gamma_b<\\gamma_0$, and $P_{\\text{out}}=1-e^{-\\gamma_0/\\bar\\gamma_b}$. '+QD+'<br>'
     +'<b>Solution — (a).</b> $Q(\\sqrt{2\\gamma_0})=10^{-2}$, and the table gives $Q^{-1}(0.01)=2.3263$.'
     +'$$\\begin{aligned}\\gamma_0&=\\frac{2.3263^2}{2}\\\\&=\\frac{5.4117}{2}=2.706\\\\&=4.32\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> In linear units $\\bar\\gamma_b=10^{1.6}=39.81$.'
     +'$$\\begin{aligned}\\frac{\\gamma_0}{\\bar\\gamma_b}&=\\frac{2.706}{39.81}=0.06797\\\\P_{\\text{out}}&=1-e^{-0.06797}=0.06571\\end{aligned}$$'
     +'The link is out $6.57\\%$ of the time.<br>'
     +'<b>Solution — (c).</b> Invert the outage: $\\gamma_0/\\bar\\gamma_b=-\\ln(1-0.005)=0.005013$.'
     +'$$\\begin{aligned}\\frac{\\bar\\gamma_b}{\\gamma_0}&=\\frac{1}{0.005013}=199.5\\\\&=23.00\\;\\text{dB}\\\\\\bar\\gamma_b&=4.32+23.00=27.32\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> The increase is $27.32-16=11.32$ dB. The outage fell $6.57/0.5=13.1$ times. The rule predicts $10^{1.132}=13.6$ times, a little more, because it slightly overstates the larger outage.<br>'
     +'<b>Check.</b> For small $x$, $1-e^{-x}\\approx x-x^2/2$. With $x=0.06797$, $x^2/2=0.00231$ and $0.06797-0.00231=0.06566$, within $0.0001$ of part (b).',
  err:'Taking the threshold from the fading curve. The threshold is the instantaneous SNR at which noise alone gives $10^{-2}$; fading enters only through $\\bar\\gamma_b$.',
  teach:'Close variant of the first case of the textbook problem, one branch only. The selection cases appear in type D.',
  figSol:()=>{ const a = berAx({xr:[0,35], xstep:5, xlabel:'\\bar\\gamma_b\\;(\\text{dB})', ylabel:'P_{\\text{out}}', yr:[-3.5,-0.1], dec:[-3,-2,-1]});
    logCurve(a, outSC(2.706, 1), C.err);
    mark(a, 16, 0.06571, '6.57\\%', C.out, 10, -8);
    mark(a, 27.32, 0.005, '0.5\\%', C.out, -10, 22, 'end');
    return panel(a.svg(), legend([['err','$1-e^{-\\gamma_0/\\bar\\gamma_b}$, $\\gamma_0=4.32$ dB']])); } },

{ id:'D3-10', module:'M3', type:'outage', src:'Goldsmith P6.10',
  stem:'A $1.9$ GHz network carries two services. Voice uses $25$ ksymbol/s, and a water meter sends $100$ symbol/s. Users walk at $1$ m/s or ride in a car at $20$ m/s. Take $T_c\\approx1/f_D$.',
  parts:['Find the maximum Doppler shift $f_D$ and the coherence time $T_c$ at each speed.',
         'Find the symbol time $T_s$ of each service.',
         'For each of the four cases, decide whether the outage probability or the average bit error rate is the right measure.',
         'A walking voice user in slow flat Rayleigh fading averages $20$ dB and needs $7$ dB. Find the outage probability.'],
  sol:'<b>Given.</b> $f_c=1.9$ GHz; symbol rates $25$ ksymbol/s and $100$ symbol/s; speeds $1$ and $20$ m/s; $T_c\\approx1/f_D$.<br>'
     +'<b>Find.</b> $f_D$ and $T_c$ at each speed, $T_s$ of each service, the right measure in each case, and one outage.<br>'
     +'<b>Method.</b> The measure depends on how long a fade lasts against a symbol. If $T_c\\gg T_s$, one fade holds many symbols and the outage counts. If $T_c\\approx T_s$, each symbol meets its own fade and the average error rate counts.<br>'
     +'<b>Solution — (a).</b> $\\lambda=c/f_c=3\\times10^{8}/1.9\\times10^{9}=0.1579$ m, and $f_D=v/\\lambda$.'
     +'$$\\begin{aligned}1\\;\\text{m/s}:&\\quad f_D=\\frac{1}{0.1579}=6.33\\;\\text{Hz},&T_c&\\approx0.158\\;\\text{s}\\\\20\\;\\text{m/s}:&\\quad f_D=\\frac{20}{0.1579}=126.7\\;\\text{Hz},&T_c&\\approx7.89\\;\\text{ms}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> Voice: $T_s=1/25000=40\\;\\mu$s. Meter: $T_s=1/100=10$ ms.<br>'
     +'<b>Solution — (c).</b> Compare $T_c$ with $T_s$ in each case.<br>'
     +'Voice, walking: $T_c/T_s=0.158/(40\\times10^{-6})$, about $4000$. Outage.<br>'
     +'Voice, car: $T_c/T_s=7.89\\times10^{-3}/(40\\times10^{-6})$, about $200$. Outage.<br>'
     +'Meter, walking: $T_c/T_s=158/10=15.8$. Outage.<br>'
     +'Meter, car: $T_c/T_s=7.89/10=0.79$. The fade changes from one symbol to the next, so the average bit error rate fits.<br>'
     +'<b>Solution — (d).</b> In slow flat Rayleigh fading the outage is $1-e^{-\\gamma_0/\\bar\\gamma}$. The gap is $20-7=13$ dB.'
     +'$$\\begin{aligned}\\frac{\\gamma_0}{\\bar\\gamma}&=10^{-1.3}=0.0501\\\\P_{\\text{out}}&=1-e^{-0.0501}=0.0489\\end{aligned}$$'
     +'The walking voice user is out $4.9\\%$ of the time.<br>'
     +'<b>Check.</b> The small-outage rule gives $P_{\\text{out}}\\approx\\gamma_0/\\bar\\gamma=0.0501$, just above $0.0489$, as it must be.',
  err:'Judging slow fading by the average error rate. For a walking voice user the channel stays about the same for $0.16$ s, about $4000$ symbols. So a deep fade hits a long run of symbols together, and the outage is the measure that counts.',
  teach:'Close variant of the textbook question with a second, very slow service added. One of the four cases then calls for the average error rate.',
  figSol:()=>{ const lam = 3e8/1.9e9;
    const a = berAx({xr:[0,25], xstep:5, xlabel:'v\\;(\\text{m/s})', ylabel:'\\text{time}\\;(\\text{s})', yr:[-5.2,-0.3], dec:[-5,-4,-3,-2,-1]});
    logCurve(a, v => v > 0 ? lam/v : NaN, C.h);
    a.hline(LOG(4e-5), {color:C.in, dash:'6 4', opacity:1}); a.hline(-2, {color:C.mid, dash:'6 4', opacity:1});
    mark(a, 1, 0.158, '0.158\\;\\text{s}', C.out, 10, -6);
    mark(a, 20, 7.89e-3, '7.89\\;\\text{ms}', C.out, 10, -10);
    return panel(a.svg(), legend([['h','$T_c=\\lambda/v$'],['mid','$T_s$, meter',1],['in','$T_s$, voice',1]])); } },

{ id:'D3-11', module:'M3', type:'outage', src:'Goldsmith P6.16',
  stem:'A $900$ MHz base station sends BPSK at $R_b=100$ kbit/s with $P_t=30$ dBm and $0$ dB antennas. A user is out when the bit error rate exceeds $10^{-5}$, and the operator accepts $2\\%$ outage. The fading is slow flat Rayleigh, and the receiver noise figure is $6$ dB. The mean path loss is free space up to $1$ m and then grows by $30$ dB a decade.',
  parts:['Find the threshold SNR $\\gamma_0$.',
         'Find the average SNR per bit the cell edge needs.',
         'Find the mean received power the cell edge needs.',
         'Find the largest cell radius.'],
  sol:'<b>Given.</b> BPSK, $R_b=10^{5}$ bit/s, $P_t=30$ dBm, outage when $P_b>10^{-5}$, $P_{\\text{out}}\\le2\\%$, $NF=6$ dB, $f_c=900$ MHz, $30$ dB a decade from $1$ m.<br>'
     +'<b>Find.</b> $\\gamma_0$, $\\bar\\gamma_b$ at the edge, $\\bar P_r$ at the edge, and the radius $R$.<br>'
     +'<b>Method.</b> The error target sets the threshold. The outage target sets the gap between the average SNR and the threshold. The noise and the path loss then turn the average SNR into a distance. '+QD+'<br>'
     +'<b>Solution — (a).</b> The table gives $Q^{-1}(0.00001)=4.265$.'
     +'$$\\begin{aligned}\\gamma_0&=\\frac{4.265^2}{2}=9.095\\\\&=9.588\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> Invert the outage: $\\gamma_0/\\bar\\gamma_b=-\\ln(1-0.02)=0.02020$.'
     +'$$\\begin{aligned}\\frac{\\bar\\gamma_b}{\\gamma_0}&=\\frac{1}{0.02020}=49.50\\\\&=16.946\\;\\text{dB}\\\\\\bar\\gamma_b&=9.588+16.946=26.534\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $N_0R_b=-174+6+10\\log_{10}10^{5}=-118$ dBm.'
     +'$$\\bar P_r=-118+26.534=-91.47\\;\\text{dBm}$$<br>'
     +'<b>Solution — (d).</b> The largest loss is $30-(-91.47)=121.47$ dB. The free-space loss at $1$ m is $20\\log_{10}(4\\pi/0.3333)=31.53$ dB.'
     +'$$\\begin{aligned}31.53+30\\log_{10}R&=121.47\\\\\\log_{10}R&=\\frac{89.94}{30}=2.998\\\\R&=10^{2.998}=995\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Check.</b> At $995$ m the mean SNR is $30-31.53-30\\log_{10}995+118=26.54$ dB. The gap is $26.54-9.588=16.95$ dB, and $1-e^{-10^{-1.695}}=1-e^{-0.02018}=0.0200$.',
  err:'Designing for an average SNR equal to $\\gamma_0$, with no fade margin. Then $\\gamma_0/\\bar\\gamma_b=1$ and the outage is $1-e^{-1}=63\\%$.',
  teach:'Close variant of the textbook cell-size problem with shadowing left out and BPSK in place of DPSK.',
  figSol:()=>{ const g0 = 9.095, gb = d => 30-31.53-30*LOG(d)+118;
    const a = berAx({xr:[100,1500], xstep:200, xlabel:'d\\;(\\text{m})', ylabel:'P_{\\text{out}}', yr:[-3.5,-0.6], dec:[-3,-2,-1]});
    logCurve(a, d => out1(g0/lin(gb(d))), C.err);
    a.hline(LOG(0.02), {color:C.err, dash:'6 4', opacity:1});
    a.vline(995, {color:C.mid, opacity:1});
    mark(a, 995, 0.02, 'R=995\\;\\text{m}', C.out, -10, -10, 'end');
    return panel(a.svg(), legend([['err','outage at distance $d$'],['err','target $2\\%$',1],['mid','cell edge',1]], 'tl-axis-low')); } },

{ id:'D3-12', module:'M3', type:'outage', src:'Goldsmith P6.17',
  stem:'In a cell of radius $R$ the average SNR at the edge is $21$ dB. A user is out below $\\gamma_0=9$ dB. The fading is slow flat Rayleigh, and the mean power falls by $35$ dB a decade of distance.',
  parts:['Find the outage probability at the edge.',
         'Find the outage probability at $R/2$.',
         'Find the distance, as a fraction of $R$, inside which the outage is $1\\%$ or less.',
         'Users are spread evenly over the cell area. What share of them is inside that distance?'],
  sol:'<b>Given.</b> $\\bar\\gamma(R)=21$ dB, $\\gamma_0=9$ dB, $35$ dB a decade, Rayleigh fading, users uniform over the area.<br>'
     +'<b>Find.</b> $P_{\\text{out}}(R)$, $P_{\\text{out}}(R/2)$, the distance $d_1$ for $1\\%$, and the share of users inside it.<br>'
     +'<b>Method.</b> The outage depends only on the gap $\\bar\\gamma-\\gamma_0$ in dB. Moving inward from $R$ to $d$ adds $35\\log_{10}(R/d)$ dB to the gap.<br>'
     +'<b>Solution — (a).</b> The gap is $21-9=12$ dB.'
     +'$$\\begin{aligned}\\frac{\\gamma_0}{\\bar\\gamma}&=10^{-1.2}=0.063096\\\\P_{\\text{out}}(R)&=1-e^{-0.063096}=0.0611\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> Halving the distance adds $35\\log_{10}2=10.536$ dB, so the gap is $22.536$ dB.'
     +'$$\\begin{aligned}\\frac{\\gamma_0}{\\bar\\gamma}&=10^{-2.2536}=0.005577\\\\P_{\\text{out}}(R/2)&=1-e^{-0.005577}=0.00556\\end{aligned}$$'
     +'The outage drops from $6.11\\%$ to $0.556\\%$.<br>'
     +'<b>Solution — (c).</b> An outage of $1\\%$ needs a gap of $-10\\log_{10}[-\\ln0.99]=-10\\log_{10}0.01005=19.98$ dB. The edge has $12$ dB, so the extra $7.98$ dB must come from distance:'
     +'$$\\begin{aligned}35\\log_{10}\\frac{R}{d}&\\ge7.98\\\\\\log_{10}\\frac{d}{R}&\\le-0.228\\\\d&\\le10^{-0.228}R=0.5916R\\end{aligned}$$'
     +'Multiplying the inequality by $-1$ reversed it in the second line.<br>'
     +'<b>Solution — (d).</b> The share of the area within $0.5916R$ is $(0.5916R)^2/R^2=0.350$. So $35.0\\%$ of the users have an outage of $1\\%$ or less.<br>'
     +'<b>Check.</b> At $0.5916R$ the gap is $12+35\\log_{10}(1/0.5916)=19.98$ dB. Then $\\gamma_0/\\bar\\gamma=10^{-1.998}=0.01005$ and $P_{\\text{out}}=1-e^{-0.01005}=0.0100$.',
  err:'Adding $6$ dB for half the distance, the free-space rule. With $35$ dB a decade the gain is $10.536$ dB.',
  teach:'Creative variant built on the textbook coverage problem, with shadowing left out. It shows how unequal the outage is across one cell.',
  figSol:()=>{ const pout = r => out1(lin(9-21-35*LOG(1/r)));
    const a = berAx({xr:[0.3,1.1], xstep:0.1, xlabel:'d/R', ylabel:'P_{\\text{out}}', yr:[-4.5,-0.5], dec:[-4,-3,-2,-1]});
    logCurve(a, pout, C.err);
    a.hline(-2, {color:C.err, dash:'6 4', opacity:1}); a.vline(0.5916, {color:C.mid, opacity:1});
    mark(a, 1, 0.0611, '6.11\\%', C.out, -10, -8, 'end');
    mark(a, 0.5, 0.00556, '0.556\\%', C.out, 6, 26);
    mark(a, 0.5916, 0.01, '0.5916R', C.mid, -10, -10, 'end');
    return panel(a.svg(), legend([['err','$P_{\\text{out}}(d)$'],['err','target $1\\%$',1],['mid','distance for $1\\%$',1]], 'tl-axis')); } },

/* ---- D. Selection combining --------------------------------------------- */

{ id:'D3-13', module:'M3', type:'sc', src:'Goldsmith P7.1',
  stem:'A QPSK receiver has three antennas with independent slow flat Rayleigh fading and uses selection combining. The average SNRs per bit of the antennas are $8$, $11$ and $14$ dB. The link is out when the bit error rate exceeds $5\\times10^{-3}$.',
  parts:['Find the threshold SNR $\\gamma_0$.',
         'Find the outage probability with antenna 1 ($8$ dB) alone.',
         'Find the outage probability with selection over antennas 1 and 2.',
         'Find the outage probability with selection over all three antennas.'],
  sol:'<b>Given.</b> QPSK, outage when $P_b>5\\times10^{-3}$; $\\bar\\gamma_1=8$ dB, $\\bar\\gamma_2=11$ dB, $\\bar\\gamma_3=14$ dB; independent Rayleigh branches; selection.<br>'
     +'<b>Find.</b> $\\gamma_0$ and the outage with one, two and three branches.<br>'
     +'<b>Method.</b> Selection outputs the strongest branch, so it is below $\\gamma_0$ only when every branch is. For independent branches the probabilities multiply, even when the branch averages differ. '+QD+'<br>'
     +'<b>Solution — (a).</b> The table gives $Q^{-1}(0.005)=2.575829$.'
     +'$$\\begin{aligned}\\gamma_0&=\\frac{2.575829^2}{2}\\\\&=\\frac{6.634895}{2}=3.31745\\\\&=5.21\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $\\bar\\gamma_1=10^{0.8}=6.30957$.'
     +'$$\\begin{aligned}\\frac{\\gamma_0}{\\bar\\gamma_1}&=\\frac{3.31745}{6.30957}=0.52578\\\\p_1&=1-e^{-0.52578}=0.40891\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $\\bar\\gamma_2=10^{1.1}=12.58925$.'
     +'$$\\begin{aligned}\\frac{\\gamma_0}{\\bar\\gamma_2}&=\\frac{3.31745}{12.58925}=0.26351\\\\p_2&=1-e^{-0.26351}=0.23165\\\\P_{\\text{out}}&=p_1p_2\\\\&=0.40891\\times0.23165=0.09472\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> $\\bar\\gamma_3=10^{1.4}=25.11886$.'
     +'$$\\begin{aligned}\\frac{\\gamma_0}{\\bar\\gamma_3}&=\\frac{3.31745}{25.11886}=0.13207\\\\p_3&=1-e^{-0.13207}=0.12372\\\\P_{\\text{out}}&=0.09472\\times0.12372=0.01172\\end{aligned}$$'
     +'Each added antenna divides the outage by a large factor, here $4.3$ and then $8.1$.<br>'
     +'<b>Check.</b> Since $1-e^{-x}<x$, each $p_i$ is below $\\gamma_0/\\bar\\gamma_i$. The product of the ratios, $0.52578\\times0.26351\\times0.13207=0.01830$, is an upper bound, and $0.01172$ lies below it.',
  err:'Adding the three average SNRs and using one Rayleigh outage. Selection does not add the branches; it takes the strongest one at each moment.',
  teach:'Close variant of the textbook problem with new branch averages and a bit error target in place of a symbol error target.',
  figSol:()=>{ const v = [0.40891, 0.09472, 0.01172];
    const a = P.Axes(SZ({xr:[-0.45,3], yr:[-3.5,-0.01], xlabel:'\\text{branches used}', ylabel:'P_{\\text{out}}', xticksOverride:[0.5,1.5,2.5],
      xtickfmt:x=>['1','1, 2','1, 2, 3'][Math.floor(x)], yticksOverride:[-3,-2,-1], ytickfmt:()=>''}));
    [-3,-2,-1].forEach(y => a.note(-0.42, y, '10^{'+y+'}', {tex:true, color:C.muted, dy:-5}));
    v.forEach((p, i) => { bar(a, 0.3+i, 0.7+i, -3.5, LOG(p), i === 2 ? C.out : C.mid);
      a.note(0.5+i, LOG(p), String(p), {tex:true, color:C.ink, anchor:'middle', dy:-8}); });
    return a.svg(); } },

{ id:'D3-14', module:'M3', type:'sc', src:'Goldsmith P7.2',
  stem:'Each antenna of a receiver sees independent Rayleigh fading with an average SNR of $\\bar\\gamma=6$ dB. The receiver uses selection combining.',
  parts:['Find the average output SNR with $N=3$ antennas, in dB.',
         'Find the gain of the average output SNR over one antenna.',
         'Find the smallest $N$ whose average gain is at least $3$ dB.',
         'Repeat part (c) for equal-gain and for maximal-ratio combining.'],
  sol:'<b>Given.</b> $\\bar\\gamma=6$ dB per antenna; independent, identical Rayleigh branches; target gain $3$ dB.<br>'
     +'<b>Find.</b> $\\bar\\gamma_\\Sigma$ for $N=3$, its gain, and the smallest $N$ for $3$ dB with SC, EGC and MRC.<br>'
     +'<b>Method.</b> The mean of the strongest of $N$ independent exponential SNRs is $\\bar\\gamma\\sum_{k=1}^N1/k$. The sum grows slowly, so selection needs more branches than the other combiners for the same gain.<br>'
     +'<b>Solution — (a).</b> In linear units $\\bar\\gamma=10^{0.6}=3.981$.'
     +'$$\\begin{aligned}\\sum_{k=1}^{3}\\frac1k&=1+\\tfrac12+\\tfrac13=1.833\\\\\\bar\\gamma_\\Sigma&=3.981\\times1.833=7.30\\\\&=8.63\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $10\\log_{10}1.833=2.63$ dB.<br>'
     +'<b>Solution — (c).</b> A gain of $3$ dB is a factor $10^{0.3}=1.995$. With $N=3$ the factor is $1.833$, too small. With $N=4$ it is $1.833+\\tfrac14=2.083$, which is $3.19$ dB. So $N=4$.<br>'
     +'<b>Solution — (d).</b> MRC multiplies the mean by $N$. $N=2$ gives $2\\ge1.995$, that is $3.01$ dB, so $N=2$.'
     +'EGC multiplies it by $1+(N-1)\\pi/4$:'
     +'$$\\begin{aligned}N=2:&\\quad1+\\tfrac\\pi4=1.785=2.52\\;\\text{dB}\\\\N=3:&\\quad1+\\tfrac{2\\pi}{4}=2.571=4.10\\;\\text{dB}\\end{aligned}$$'
     +'So EGC needs $N=3$.<br>'
     +'<b>Check.</b> The mean of a positive variable is the integral of one minus its CDF. With $x=\\gamma/\\bar\\gamma$ it is $\\bar\\gamma\\int_0^\\infty[1-(1-e^{-x})^3]\\,dx$. Expanding, $1-(1-e^{-x})^3=3e^{-x}-3e^{-2x}+e^{-3x}$. Integrate term by term:'
     +'$$\\begin{aligned}\\int_0^\\infty\\big(3e^{-x}-3e^{-2x}+e^{-3x}\\big)dx&=\\Big[-3e^{-x}+\\tfrac32e^{-2x}-\\tfrac13e^{-3x}\\Big]_0^\\infty\\\\&=0-\\big(-3+\\tfrac32-\\tfrac13\\big)\\\\&=1.833\\end{aligned}$$'
     +'This is the factor of part (a).',
  err:'Expecting selection to gain $10\\log_{10}N$ dB, as MRC does. Three branches give $2.63$ dB, not $4.77$ dB.',
  teach:'Creative variant of the textbook density problem: it asks for the mean of the selected SNR and the branches needed, not for density plots. Part (d) ranks the three combiners by the branches each needs.',
  figSol:()=>{ const H = n => { let s = 0; for(let k=1;k<=n;k++) s += 1/k; return s; };
    const a = P.Axes(SZ({xr:[1,5], yr:[0,12], xlabel:'N', ylabel:'\\text{gain}\\;(\\text{dB})', xticksOverride:[1,2,3,4,5], ystep:2}));
    a.hline(10*LOG(10**0.3), {color:C.err, dash:'6 4', opacity:1});
    const pts = f => [1,2,3,4,5].map(n => [n, 10*LOG(f(n))]);
    [[H, C.mid], [n => 1+(n-1)*PI/4, C.in], [n => n, C.out]].forEach(([f, c]) => { a.poly(pts(f), {color:c, width:2.2}); pts(f).forEach(p => a.point(p[0], p[1], {color:c, r:3.8})); });
    a.note(4, 10*LOG(H(4)), '3.19', {tex:true, color:C.mid, dx:8, dy:20});
    return panel(a.svg(), legend([['out','MRC'],['in','EGC'],['mid','selection'],['err','$3$ dB',1]])); } },

{ id:'D3-15', module:'M3', type:'sc', src:'Goldsmith P7.12',
  stem:'A BPSK receiver has two antennas with independent Rayleigh fading. Each has an average SNR per bit of $\\bar\\gamma=20$, that is $13.0$ dB. It uses selection combining.',
  parts:['Start from the CDF $(1-e^{-\\gamma/\\bar\\gamma})^2$ of the output SNR. Find its density and write it with two exponential densities.',
         'Find the average bit error rate. Use $F(c)=\\tfrac12\\big[1-\\sqrt{c/(1+c)}\\big]$, the Rayleigh average of $Q(\\sqrt{2\\gamma})$ at mean SNR $c$. Here $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}\\,dt$ is the Gaussian tail.',
         'Compare it with one antenna and with two-branch MRC at the same SNR.'],
  sol:'<b>Given.</b> BPSK, $N=2$ independent Rayleigh branches, $\\bar\\gamma=20$ each, selection.<br>'
     +'<b>Find.</b> The density $p(\\gamma)$ of the output SNR, $\\bar P_b$ for selection, and the comparison.<br>'
     +'<b>Method.</b> The density is the derivative of the CDF. If it is a weighted sum of exponential densities, the average of $Q(\\sqrt{2\\gamma})$ is the same weighted sum of the Rayleigh averages $F(c)$.<br>'
     +'<b>Solution — (a).</b> Differentiate the CDF with the chain rule:'
     +'$$\\begin{aligned}p(\\gamma)&=\\frac{d}{d\\gamma}\\big(1-e^{-\\gamma/\\bar\\gamma}\\big)^2\\\\&=2\\big(1-e^{-\\gamma/\\bar\\gamma}\\big)\\frac{1}{\\bar\\gamma}e^{-\\gamma/\\bar\\gamma}\\\\&=2\\cdot\\frac{1}{\\bar\\gamma}e^{-\\gamma/\\bar\\gamma}-\\frac{1}{\\bar\\gamma/2}e^{-\\gamma/(\\bar\\gamma/2)}\\end{aligned}$$'
     +'The first term is twice the exponential density of mean $\\bar\\gamma$. The second is the exponential density of mean $\\bar\\gamma/2$.<br>'
     +'<b>Solution — (b).</b> Average $Q(\\sqrt{2\\gamma})$ over each term: $\\bar P_b=2F(\\bar\\gamma)-F(\\bar\\gamma/2)=2F(20)-F(10)$.'
     +'$$\\begin{aligned}F(20)&=\\tfrac12\\big(1-\\sqrt{20/21}\\big)\\\\&=\\tfrac12(1-0.975900)=0.012050\\\\F(10)&=\\tfrac12\\big(1-\\sqrt{10/11}\\big)\\\\&=\\tfrac12(1-0.953463)=0.023269\\\\\\bar P_b&=2\\times0.012050-0.023269\\\\&=0.024100-0.023269\\\\&=8.31\\times10^{-4}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> One antenna gives $F(20)=0.012050$, which is $14.5$ times the selection result. Two-branch MRC has $\\mu=0.975900$:'
     +'$$\\begin{aligned}\\bar P_b&=\\Big(\\frac{1-\\mu}{2}\\Big)^2\\Big[1+2\\cdot\\frac{1+\\mu}{2}\\Big]\\\\&=0.012050^2\\times2.975900\\\\&=4.32\\times10^{-4}\\end{aligned}$$'
     +'Selection makes $8.31/4.32=1.92$ times more errors than MRC, but far fewer than one antenna.<br>'
     +'<b>Check.</b> Integrate the density of part (a), written as $\\tfrac{2}{\\bar\\gamma}e^{-\\gamma/\\bar\\gamma}-\\tfrac{2}{\\bar\\gamma}e^{-2\\gamma/\\bar\\gamma}$:'
     +'$$\\begin{aligned}\\int_0^\\infty p(\\gamma)\\,d\\gamma&=\\Big[-2e^{-\\gamma/\\bar\\gamma}+e^{-2\\gamma/\\bar\\gamma}\\Big]_0^\\infty\\\\&=0-(-2+1)=1\\end{aligned}$$'
     +'So $p(\\gamma)$ is a density. An exponential density of mean $m$ has $\\int_0^\\infty\\gamma\\,\\tfrac1me^{-\\gamma/m}d\\gamma=\\big[-(\\gamma+m)e^{-\\gamma/m}\\big]_0^\\infty=m$. So the mean of $p(\\gamma)$ is $2\\bar\\gamma-\\bar\\gamma/2=1.5\\bar\\gamma$, the selection gain $1+\\tfrac12$ for two branches.',
  err:'Differentiating only the $e^{-2\\gamma/\\bar\\gamma}$ term of the expanded CDF. The expansion $1-2e^{-\\gamma/\\bar\\gamma}+e^{-2\\gamma/\\bar\\gamma}$ has two terms that depend on $\\gamma$.',
  teach:'Close variant of the textbook comparison, limited to the combiners whose error rate the scenes derive. Part (a) builds the selection density from the CDF the scenes give.',
  figSol:()=>{ const a = berAx({xr:[0,30], xstep:5});
    berCurve(a, rayB, C.err); berCurve(a, sc2B, C.mid); berCurve(a, g => mrcB(g, 2), C.out);
    a.vline(10*LOG(20), {color:C.muted, opacity:1});
    a.note(10*LOG(20), -5.6, '\\bar\\gamma=13.0\\;\\text{dB}', {tex:true, color:C.muted, dx:6, dy:-4});
    mark(a, 10*LOG(20), 8.31e-4, '8.31\\times10^{-4}', C.mid, 10, -8);
    return panel(a.svg(), legend([['err','one antenna'],['mid','selection, $N=2$'],['out','MRC, $N=2$']])); } },

{ id:'D3-16', module:'M3', type:'sc', src:'Goldsmith P7.1',
  stem:'A receiver uses selection combining over $N$ antennas with independent, identical Rayleigh fading. The average SNR of each antenna is $9$ dB above the threshold $\\gamma_0$. The target outage is $10^{-4}$.',
  parts:['Find the outage probability with one antenna.',
         'Find the smallest $N$ that meets the target.',
         'Repeat part (b) with the small-outage form $(\\gamma_0/\\bar\\gamma)^N$.',
         'With $N=2$, find the gap between the average SNR and $\\gamma_0$ that meets the target.'],
  sol:'<b>Given.</b> Selection, identical Rayleigh branches, gap $9$ dB, target $10^{-4}$.<br>'
     +'<b>Find.</b> $p_1$, the smallest $N$, the same from the small-outage form, and the gap needed with $N=2$.<br>'
     +'<b>Method.</b> With identical branches $P_{\\text{out}}=p_1^N$, with $p_1=1-e^{-\\gamma_0/\\bar\\gamma}$. Taking logarithms turns the power into a product that can be solved for $N$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\frac{\\gamma_0}{\\bar\\gamma}&=10^{-0.9}=0.1259\\\\p_1&=1-e^{-0.1259}=0.1183\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> Take the natural logarithm of $p_1^N\\le10^{-4}$:'
     +'$$N\\ln0.1183\\le\\ln10^{-4},\\qquad N(-2.135)\\le-9.210$$'
     +'Dividing by the negative number $-2.135$ reverses the inequality: $N\\ge9.210/2.135=4.31$. So $N=5$.<br>'
     +'<b>Solution — (c).</b> $(10^{-0.9})^N\\le10^{-4}$ gives $0.9N\\ge4$, so $N\\ge4.44$ and again $N=5$. The form overstates the outage, so it never asks for fewer branches than the exact one.<br>'
     +'<b>Solution — (d).</b> Solve $(1-e^{-x})^2=10^{-4}$ with $x=\\gamma_0/\\bar\\gamma$:'
     +'$$\\begin{aligned}1-e^{-x}&=0.01\\\\x&=-\\ln0.99=0.01005\\\\\\bar\\gamma-\\gamma_0&=-10\\log_{10}0.01005=19.98\\;\\text{dB}\\end{aligned}$$'
     +'One antenna would need $1-e^{-x}=10^{-4}$, so $x=1.0\\times10^{-4}$ and a gap of $40.0$ dB. The second antenna saves $20$ dB.<br>'
     +'<b>Check.</b> Each added branch multiplies the outage by $0.1183$. Four branches give $0.1183^4=1.96\\times10^{-4}$, still above the target. The fifth brings it to $2.32\\times10^{-5}$.',
  err:'Dividing by $\\ln0.1183$ without reversing the inequality. That gives $N\\le4.31$, which any single antenna would satisfy.',
  teach:'Creative variant of the textbook selection-outage problem, turned around to ask for the number of branches.',
  figSol:()=>{ const p = 1 - EXP(-Math.pow(10, -0.9));
    const a = P.Axes(SZ({xr:[-0.2,6.5], yr:[-6,-0.4], xlabel:'N', ylabel:'P_{\\text{out}}', xticksOverride:[1,2,3,4,5,6], yticksOverride:[-5,-4,-3,-2,-1], ytickfmt:()=>''}));
    [-5,-4,-3,-2,-1].forEach(y => a.note(-0.17, y, '10^{'+y+'}', {tex:true, color:C.muted, dy:-5}));
    a.hline(-4, {color:C.err, dash:'6 4', opacity:1});
    for(let n=1;n<=6;n++) bar(a, n-0.25, n+0.25, -6, n*LOG(p), n === 5 ? C.out : C.mid);
    return panel(a.svg(), legend([['out','$N=5$: $2.32\\times10^{-5}$'],['mid','other $N$'],['err','target',1]])); } },

/* ---- E. Maximal-ratio combining ------------------------------------------ */

{ id:'D3-17', module:'M3', type:'mrc', src:'Goldsmith P7.8',
  stem:'At one moment the three antennas of a receiver have amplitudes $r_1=0.5$, $r_2=1.0$ and $r_3=1.5$ after co-phasing. The signal power is $1$, and the noise power on each branch is $N_0B=0.25$. The branch noises are uncorrelated.',
  parts:['Find the three branch SNRs and the output SNR of selection, in dB.',
         'Find the MRC weights and the MRC output SNR.',
         'Find the output SNR of equal-gain combining.',
         'The receiver switches off its weakest branch and uses MRC on the other two. How many dB does it lose?'],
  sol:'<b>Given.</b> $r=(0.5,\\,1.0,\\,1.5)$, $N_0B=0.25$, co-phased branches.<br>'
     +'<b>Find.</b> $\\gamma_i$, $\\gamma_{\\text{SC}}$, the MRC weights, $\\gamma_{\\text{MRC}}$, $\\gamma_{\\text{EGC}}$ and the loss without branch 1.<br>'
     +'<b>Method.</b> With weights $a_i$ the output SNR is $\\gamma_\\Sigma=(\\sum_ia_ir_i)^2/(N_0B\\sum_ia_i^2)$. Each combiner is one choice of weights, so one formula covers all three.<br>'
     +'<b>Solution — (a).</b> $\\gamma_i=r_i^2/(N_0B)$: $0.25/0.25=1$, $1/0.25=4$ and $2.25/0.25=9$. In dB these are $0$, $6.02$ and $9.54$ dB. Selection takes the largest, $9$, which is $9.54$ dB.<br>'
     +'<b>Solution — (b).</b> MRC sets $a_i\\propto r_i$; take $a=(0.5,\\,1.0,\\,1.5)$.'
     +'$$\\begin{aligned}\\gamma_{\\text{MRC}}&=\\frac{(0.25+1+2.25)^2}{0.25\\times(0.25+1+2.25)}\\\\&=\\frac{3.5^2}{0.875}=\\frac{12.25}{0.875}\\\\&=14=11.46\\;\\text{dB}\\end{aligned}$$'
     +'This equals $1+4+9$, the sum of the branch SNRs.<br>'
     +'<b>Solution — (c).</b> EGC sets every $a_i=1$.'
     +'$$\\begin{aligned}\\gamma_{\\text{EGC}}&=\\frac{(0.5+1.0+1.5)^2}{0.25\\times3}\\\\&=\\frac{9}{0.75}=12\\\\&=10.79\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> MRC on branches 2 and 3 gives $4+9=13$, which is $11.14$ dB. The loss is $11.46-11.14=0.32$ dB, because the weak branch added only $1$ to the sum.<br>'
     +'<b>Check.</b> Cauchy–Schwarz with $a_i=1$ gives $(\\sum r_i)^2\\le3\\sum r_i^2$, that is $9\\le10.5$. Dividing both sides by $0.75$ gives $\\gamma_{\\text{EGC}}=12\\le14=\\gamma_{\\text{MRC}}$.',
  err:'Weighting each branch by its SNR, $a_i\\propto r_i^2$, instead of its amplitude. The output falls to $13.22$, below the $14$ of MRC.',
  teach:'Close variant of the textbook weight problem, worked as numbers at one moment. One formula with three weight choices gives all three combiners.',
  figSol:()=>{ const v = [1, 4, 9, 9, 12, 14], lab = ['\\gamma_1','\\gamma_2','\\gamma_3','\\text{SC}','\\text{EGC}','\\text{MRC}'];
    const a = P.Axes(SZ({xr:[0,6], yr:[0,17], xlabel:'', ylabel:'\\text{SNR (linear)}', xticksOverride:[0.5,1.5,2.5,3.5,4.5,5.5],
      xunit:'x', xtickfmt:x=>lab[Math.floor(x)], ystep:4}));
    v.forEach((y, i) => { bar(a, 0.25+i, 0.75+i, 0, y, i < 3 ? C.mid : C.out);
      a.note(0.5+i, y, String(y), {tex:true, color:C.ink, anchor:'middle', dy:-8}); });
    return a.svg(); } },

{ id:'D3-18', module:'M3', type:'mrc', src:'Goldsmith P7.9',
  stem:'A BPSK receiver has $N$ antennas and uses MRC with coherent co-phasing. The channel does not fade. Every antenna sees the same SNR per bit, $\\gamma=3$ dB, and the same noise power, with independent noise. The target is $P_b\\le10^{-5}$.',
  parts:['Find the bit error rate with one antenna.',
         'Find the smallest $N$ that meets the target.',
         'Find the bit error rate with that $N$, and with one antenna fewer.',
         'What would selection and equal-gain combining give with these branches?'],
  sol:'<b>Given.</b> BPSK, no fading, $\\gamma=3$ dB per antenna, equal and independent branch noise, co-phased MRC, target $10^{-5}$.<br>'
     +'<b>Find.</b> $P_b$ for $N=1$, the smallest $N$, $P_b$ for that $N$ and for one fewer, and the result of SC and EGC.<br>'
     +'<b>Method.</b> With equal branch noise and co-phased branches, MRC adds the branch SNRs, $\\gamma_\\Sigma=N\\gamma$. The signals add in amplitude while the independent noises add in power. This rise of the SNR is the array gain, and it needs no fading. '+QD+'<br>'
     +'<b>Solution — (a).</b> $\\gamma=10^{0.3}=1.99526$.'
     +'$$\\begin{aligned}P_b&=Q\\big(\\sqrt{2\\times1.99526}\\big)\\\\&=Q\\big(\\sqrt{3.991}\\big)\\\\&=Q(1.998)\\\\&=0.0229\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The table gives $Q^{-1}(0.00001)=4.2649$, so the target needs $\\gamma_\\Sigma\\ge4.2649^2/2=9.095$.'
     +'$$\\begin{aligned}N\\gamma&\\ge9.095\\\\N&\\ge\\frac{9.095}{1.99526}=4.56\\end{aligned}$$'
     +'So $N=5$.<br>'
     +'<b>Solution — (c).</b> With $N=5$, $\\gamma_\\Sigma=5\\times1.99526=9.976$.'
     +'$$\\begin{aligned}P_b&=Q\\big(\\sqrt{19.95}\\big)\\\\&=Q(4.467)\\\\&=4.0\\times10^{-6}\\end{aligned}$$'
     +'With $N=4$, $\\gamma_\\Sigma=7.981$ and $P_b=Q(\\sqrt{15.96})=Q(3.995)$, which is $3.2\\times10^{-5}$, above the target.<br>'
     +'<b>Solution — (d).</b> Every branch has the same SNR, so selection outputs $\\gamma=1.99526$ and gains nothing: $P_b$ stays $0.0229$. Equal gain gives $(\\sum_i\\sqrt{\\gamma})^2/N=(N\\sqrt\\gamma)^2/N=N\\gamma$, the same as MRC.<br>'
     +'<b>Check.</b> The target needs $10\\log_{10}9.095=9.59$ dB. Five antennas add $10\\log_{10}5=6.99$ dB, which gives $3+6.99=9.99$ dB, above it. Four add $6.02$ dB, which gives $3+6.02=9.02$ dB, below it.',
  err:'Expecting no gain from diversity without fading. MRC still has an array gain of $10\\log_{10}N$ dB, because the signals add in step and the noises do not.',
  teach:'Close variant of the textbook noise-averaging problem, with BPSK and the exact $Q$ function in place of the exponential approximation.',
  figSol:()=>{ const g = 1.99526;
    const a = berAx({xr:[0,14], xstep:2, xlabel:'\\gamma_\\Sigma\\;(\\text{dB})', ylabel:'P_b', yr:[-7,-0.4], dec:[-6,-5,-4,-3,-2]});
    berCurve(a, berB, C.in);
    a.hline(-5, {color:C.err, dash:'6 4', opacity:1});
    for(let n=1;n<=5;n++){ const d = 10*LOG(n*g); a.point(d, lg(berB(n*g)), {color:n === 5 ? C.out : C.mid, r:4.5});
      a.note(d, lg(berB(n*g)), 'N='+n, {tex:true, color:n === 5 ? C.out : C.mid, anchor:n === 5 ? 'end' : 'start', dx:n === 5 ? -10 : 8, dy:n === 5 ? 20 : -8}); }
    return panel(a.svg(), legend([['in','BPSK in noise'],['err','target',1]])); } },

{ id:'D3-19', module:'M3', type:'mrc', src:'Goldsmith P7.18',
  stem:'A BPSK receiver uses MRC over $N=3$ antennas with independent Rayleigh fading. Each antenna has an average SNR per bit of $\\bar\\gamma=12$ dB.',
  parts:['Find $\\mu=\\sqrt{\\bar\\gamma/(1+\\bar\\gamma)}$, $(1-\\mu)/2$ and $(1+\\mu)/2$.',
         'Find the average bit error rate.',
         'Find the high-SNR approximation, and state the diversity order.',
         'Compare with one antenna at the same SNR.'],
  sol:'<b>Given.</b> BPSK, MRC, $N=3$, independent Rayleigh branches, $\\bar\\gamma=12$ dB per branch.<br>'
     +'<b>Find.</b> $\\mu$ and the two factors, $\\bar P_b$, its high-SNR form, and the one-antenna rate.<br>'
     +'<b>Method.</b> MRC adds the branch SNRs, so the output SNR has the gamma density of three exponentials. '+QD+' Averaging $Q(\\sqrt{2\\gamma})$ over it gives the closed form $\\bar P_b=\\big(\\tfrac{1-\\mu}{2}\\big)^N\\sum_{k=0}^{N-1}\\binom{N-1+k}{k}\\big(\\tfrac{1+\\mu}{2}\\big)^k$.<br>'
     +'<b>Solution — (a).</b> $\\bar\\gamma=10^{1.2}=15.849$.'
     +'$$\\begin{aligned}\\mu&=\\sqrt{\\frac{15.849}{16.849}}\\\\&=\\sqrt{0.940649}=0.9698706\\\\\\frac{1-\\mu}{2}&=0.0150647,\\qquad\\frac{1+\\mu}{2}=0.9849353\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The sum has three terms, with $\\binom{2}{0}=1$, $\\binom{3}{1}=3$ and $\\binom{4}{2}=6$.'
     +'$$\\begin{aligned}\\sum&=1+3\\times0.9849353+6\\times0.9849353^2\\\\&=1+2.9548+5.8206=9.7754\\\\\\bar P_b&=0.0150647^3\\times9.7754\\\\&=3.419\\times10^{-6}\\times9.7754\\\\&=3.342\\times10^{-5}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\bar P_b&\\approx\\frac{1}{2\\cdot4^3}\\binom{6}{3}\\bar\\gamma^{-3}=\\frac{20}{128}\\times\\frac{1}{15.849^3}\\\\&=\\frac{0.15625}{3981}=3.925\\times10^{-5}\\end{aligned}$$'
     +'It is $17\\%$ above the exact value at $12$ dB. The rate falls as $\\bar\\gamma^{-3}$, so the diversity order is $3$: three decades for every $10$ dB.<br>'
     +'<b>Solution — (d).</b> One antenna gives $\\tfrac12(1-\\mu)=0.0150647$, which is $1.51\\times10^{-2}$. Three antennas divide it by $0.0150647/3.342\\times10^{-5}=451$.<br>'
     +'<b>Check.</b> Each $(1+\\mu)/2$ is below $1$, so the sum is below $1+3+6=10$. Then $\\bar P_b<3.419\\times10^{-6}\\times10=3.419\\times10^{-5}$, just above $3.342\\times10^{-5}$.',
  err:'Using $\\mu$ in place of $(1-\\mu)/2$ in the leading factor. Then the cube is close to $1$ and the error rate comes out above one.',
  teach:'Close variant of the Rayleigh part of the textbook problem with a new branch SNR. Part (c) links the closed form to the diversity order.',
  figSol:()=>{ const a = berAx({xr:[0,25], xstep:5, yr:[-7,-0.4], dec:[-6,-4,-2]});
    berCurve(a, rayB, C.err); berCurve(a, g => mrcB(g, 2), C.mid); berCurve(a, g => mrcB(g, 3), C.out);
    berCurve(a, g => 0.15625/(g*g*g), C.out, {dash:'6 4', width:1.8});
    mark(a, 12, 3.342e-5, '3.342\\times10^{-5}', C.out, -10, 22, 'end');
    return panel(a.svg(), legend([['err','$N=1$'],['mid','$N=2$'],['out','$N=3$'],['out','$N=3$, high SNR',1]])); } },

{ id:'D3-20', module:'M3', type:'mrc', src:'Goldsmith P7.14',
  stem:'A BPSK receiver has two antennas with independent Rayleigh fading. Each has an average SNR per bit of $16$ dB. The link is out when the bit error rate exceeds $10^{-4}$.',
  parts:['Find the threshold $\\gamma_0$ and the ratio $x_0=\\gamma_0/\\bar\\gamma$.',
         'Find the outage with one antenna and with selection over both.',
         'Find the outage with MRC over both.',
         'Find the average output SNR of selection, equal-gain and MRC, in dB.'],
  sol:'<b>Given.</b> BPSK, $N=2$ independent Rayleigh branches, $\\bar\\gamma=16$ dB each, outage when $P_b>10^{-4}$.<br>'
     +'<b>Find.</b> $\\gamma_0$, $x_0$, the outage of one antenna, of SC and of MRC, and the three mean output SNRs.<br>'
     +'<b>Method.</b> Selection is out when both branches are below $\\gamma_0$: $(1-e^{-x_0})^2$. MRC is out when the sum is below $\\gamma_0$: $1-(1+x_0)e^{-x_0}$ for $N=2$. '+QD+'<br>'
     +'<b>Solution — (a).</b> The table gives $Q^{-1}(0.0001)=3.719016$.'
     +'$$\\begin{aligned}\\gamma_0&=\\frac{3.719016^2}{2}\\\\&=\\frac{13.83108}{2}=6.91554\\\\x_0&=\\frac{6.91554}{10^{1.6}}\\\\&=\\frac{6.91554}{39.8107}=0.173711\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $e^{-0.173711}=0.840540$.'
     +'$$\\begin{aligned}p_1&=1-0.840540=0.15946\\\\P_{\\text{out}}^{\\text{SC}}&=0.15946^2=0.0254\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}P_{\\text{out}}^{\\text{MRC}}&=1-(1+0.173711)\\times0.840540\\\\&=1-0.986551\\\\&=0.0134\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> The average gains are $10\\log_{10}1.5=1.76$ dB for selection, $10\\log_{10}(1+\\pi/4)=2.52$ dB for equal gain and $10\\log_{10}2=3.01$ dB for MRC.'
     +'$$\\begin{aligned}\\bar\\gamma_{\\text{SC}}&=16+1.76=17.76\\;\\text{dB}\\\\\\bar\\gamma_{\\text{EGC}}&=16+2.52=18.52\\;\\text{dB}\\\\\\bar\\gamma_{\\text{MRC}}&=16+3.01=19.01\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Check.</b> For small $x_0$, $e^{-x_0}\\approx1-x_0+x_0^2/2$. Then selection gives about $x_0^2=0.03018$ and MRC about $x_0^2/2=0.01509$. So MRC halves the outage, and indeed $0.0134/0.0254=0.53$.',
  err:'Using the selection outage $(1-e^{-x_0})^2$ for MRC. It gives $0.0254$, almost twice the true MRC outage of $0.0134$.',
  teach:'Close variant of the textbook outage comparison, with selection in place of equal gain because the scenes derive its outage and not that of EGC.',
  figSol:()=>{ const g0 = 6.91554;
    const a = berAx({xr:[5,35], xstep:5, ylabel:'P_{\\text{out}}', yr:[-5,-0.2], dec:[-4,-3,-2,-1]});
    logCurve(a, outSC(g0, 1), C.err); logCurve(a, outSC(g0, 2), C.mid); logCurve(a, outMRC2(g0), C.out);
    mark(a, 16, 0.0254, '0.0254', C.mid, 10, -8);
    mark(a, 16, 0.0134, '0.0134', C.out, -10, 22, 'end');
    return panel(a.svg(), legend([['err','one antenna'],['mid','selection'],['out','MRC']])); } }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M3 = [

{ id:'m3-drill', module:'M3', nav:'Chapter 3 · practice questions',
  title:'Chapter 3 — practice questions',
  objective:'Twenty open-ended questions with worked solutions on error rates in noise and in Rayleigh fading, outage, and selection and maximal-ratio combining.',
  keywords:'practice questions chapter 3 bit error rate bpsk qpsk 16-qam q function snr per bit rayleigh fading average ber fading penalty outage probability diversity selection combining maximal ratio combining equal gain diversity order array gain',
  steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 3 · Practice D3-01 … D3-20'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. Put every SNR per bit before you read a curve. Use the noise-only error rate only when the SNR is fixed. An outage depends only on the gap between the average SNR and the threshold, in dB.'},
  {t:'rule', short:true},
  {t:'drill', module:'M3'}
]}

];
})();
