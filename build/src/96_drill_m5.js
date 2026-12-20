/* ==========================================================================
   Practice questions — Module 5.

   Twenty questions in examination form on the processing gain against a
   jammer and against noise, chips, echoes and the RAKE receiver, frequency
   hopping, the users a CDMA band can carry with power control, and the
   sharing of a band by frequency, time and random access. Each one is a
   statement and three or four lettered parts, and each worked solution ends
   in a figure that shows the answer. The worked solution is hidden until the
   reader asks for it.

   The course has no examination papers yet, so the shapes come from the
   end-of-chapter problems of Goldsmith, Wireless Communications (2005),
   Chapters 13 and 14, or are new variants where no problem fits. Every
   statement is written anew and every number set is new; `src` names the
   problem the shape follows and renders only in the full (unpublished) copy.
   Every number a solution states is re-derived by an independent route in
   verify/drills_m5.py.
   ========================================================================== */
(function(){
const P = PLOT, C = P.COL;
const LOG = Math.log10, EXP = Math.exp, SQ = Math.sqrt, LOG2 = Math.log2;

/* ---- the physics the figures draw from ---------------------------------- */
/* the Gaussian tail; erfc by the Abramowitz and Stegun rational form 7.1.26 */
const erfc = x => { const z = Math.abs(x), t = 1/(1+0.3275911*z);
  const y = t*(0.254829592+t*(-0.284496736+t*(1.421413741+t*(-1.453152027+t*1.061405429))))*Math.exp(-z*z);
  return x >= 0 ? y : 2-y; };
const Q = x => 0.5*erfc(x/Math.SQRT2);
const lin = db => Math.pow(10, db/10);
/* the autocorrelation of an m-sequence of length N, tau in chips */
const rhoM = (t, N) => { const u = ((t % N) + N) % N, d = Math.min(u, N-u);
  return d <= 1 ? 1 - d*(1+1/N) : -1/N; };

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

/* An error rate on a log axis. The axis plots log10(P) + OFF, with OFF set so
   that the lowest decade sits at 1: zero stays out of the range and the tick
   numbers sit on the frame. `lo` is the lowest decade (-4 is 0.0001). */
const LYT = {'0':'1', '-1':'0.1', '-2':'0.01', '-3':'0.001', '-4':'0.0001'};
function logAx(o){
  const lo = o.lo, hi = o.hi == null ? 0 : o.hi, OFF = 1 - lo, ticks = [];
  for(let d=lo; d<=hi; d++) ticks.push(d+OFF);
  const a = P.Axes(SZ(Object.assign({yr:[1-0.06, hi+OFF+0.1], yticksOverride:ticks,
    ytickfmt:v=>LYT[String(Math.round(v-OFF))]||''}, o.ax)));
  for(let d=lo; d<hi; d++) for(let m=2; m<=9; m++) guideH(a, d+LOG(m)+OFF);
  a.ly = p => LOG(Math.max(p, 1e-12)) + OFF;
  return a;
}
/* a point on a log axis with its label */
function mark(a, x, p, t, an, dy, col){
  a.point(x, a.ly(p), {color:col||C.out, r:4.5});
  if(t) a.note(x, a.ly(p), t, {tex:true, color:col||C.out, anchor:an||'start', dx:an==='end' ? -8 : an==='middle' ? 0 : 8, dy:dy==null ? -10 : dy});
}
/* the code length on a base-two axis: the figure plots log2 N */
const log2Ax = (lo, hi) => ({xr:[lo, hi], xticksOverride:Array.from({length:hi-lo+1}, (_, i)=>lo+i), xtickfmt:v=>String(Math.round(Math.pow(2, v)))});

/* The power along a receiver chain in dBm as flat segments. `segs` holds
   [x0, x1, y, label, colour, label below]. `gaps` holds [x, yA, yB, label]. */
function figLev(o){
  const a = P.Axes(SZ({h:330, xr:[0, 4], yr:o.yr, xlabel:'\\text{band}', ylabel:'\\text{power}\\;(\\text{dBm})',
    xticksOverride:[1, 3], xtickfmt:v=>v===1 ? 'chip band' : 'data band', ytarget:6}));
  o.segs.forEach(([x0, x1, y, t, col, below])=>{ a.poly([[x0, y], [x1, y]], {color:col, width:3});
    a.note((x0+x1)/2, y, t, {tex:true, color:col, anchor:'middle', dy:below ? 22 : -9}); });
  o.gaps.forEach(([x, yA, yB, t])=>{
    a.raw(`<line x1="${a.sx(x)}" y1="${a.sy(yA)}" x2="${a.sx(x)}" y2="${a.sy(yB)}" stroke="${C.mid}" stroke-width="2.4"/>`);
    a.note(x+0.06, (yA+yB)/2, t, {tex:true, color:C.mid, dy:6}); });
  return a.svg();
}

/* Vertical bars, one per category, with their values written on top.
   `bars` holds [label, value, colour key, outline only]. */
function figCols(o){
  const n = o.bars.length;
  const a = P.Axes(SZ({h:o.h||300, xr:[0, n], yr:o.yr, xlabel:o.xlabel, ylabel:o.ylabel,
    xticksOverride:o.bars.map((_, i)=>i+0.5), xtickfmt:v=>o.bars[Math.floor(v)][0], ytarget:5}));
  o.bars.forEach(([, v, k, ghost, t], i)=>{
    a.rect(i+0.2, o.yr[0], i+0.8, v, ghost ? {stroke:C[k], dash:'5 4', width:2} : {fill:C.dec[k], stroke:C[k], width:2});
    if(t) a.note(i+0.5, v, t, {tex:true, color:C[k], anchor:'middle', dy:-9}); });
  return panel(a.svg(), o.legend ? legend(o.legend, o.lgAt) : '');
}

/* A strip of cells along one axis, for a band plan, a channel map or a frame.
   `cells` holds [x0, x1, colour key]; `spans` holds [x0, x1, label, row]. */
function figStrip(o){
  const a = P.Axes(SZ({h:o.h||210, pad:{l:30,r:26,t:26,b:44}, xr:o.xr, yr:[0, o.top||2.2], xlabel:o.xlabel,
    xticksOverride:o.xticks, xtickfmt:o.xtickfmt, yticksOverride:[], ytickfmt:()=>''}));
  o.cells.forEach(([x0, x1, k])=> a.rect(x0, 0.3, x1, 1.1, {fill:C.dec[k], stroke:C[k], width:1.2}));
  (o.spans||[]).forEach(([x0, x1, t, row, k])=> a.span(x0, x1, 1.35 + 0.55*(row||0), t, {tex:true, color:C[k||'mid']}));
  return panel(a.svg(), o.legend ? legend(o.legend, o.lgAt) : '');
}

/* ---- solution figures, one per question --------------------------------- */

/* Error rate against the code length for tone jammers. `js` holds
   [J, sigma^2, colour key]; `marks` holds [N, P, label, anchor, dy]. */
function figPbN(o){
  const a = logAx({lo:o.lo||-4, ax:Object.assign(log2Ax(o.n0||4, o.n1||10), {xlabel:o.xl||'N', ylabel:'P_b'})});
  if(o.target) { a.hline(a.ly(o.target), {color:C.err, dash:'6 4', opacity:1}); }
  o.js.forEach(([J, s2, k])=> a.curve(v=>a.ly(Q(SQ(Math.pow(2, v)/(J+s2)))), {color:C[k], width:2.6}));
  (o.marks||[]).forEach(([N, p, t, an, dy])=> mark(a, LOG2(N), p, t, an, dy));
  return panel(a.svg(), o.legend ? legend(o.legend, o.lgAt) : '');
}

/* The despread error rate of one user against the number of users, for
   synchronous and asynchronous random codes. */
function figPbK(o){
  const a = logAx({lo:-4, ax:{xr:[1, o.kmax], xlabel:'K', ylabel:'P_b', xtarget:8}});
  a.hline(a.ly(o.target), {color:C.err, dash:'6 4', opacity:1});
  a.curve(k=>k < 1.5 ? null : a.ly(Q(SQ(o.N/(k-1)))), {color:C.mid, width:2.6});
  a.curve(k=>k < 1.5 ? null : a.ly(Q(SQ(3*o.N/(k-1)))), {color:C.in, width:2.6});
  (o.marks||[]).forEach(([k, t, an, dy, f])=> mark(a, k, Q(SQ(f*o.N/(k-1))), t, an, dy));
  return panel(a.svg(), legend([['mid','synchronous, $N/(K-1)$'],['in','asynchronous, $3N/(K-1)$'],['err',o.tlabel,1]], 'tc'));
}

/* ======================================================================
   The question types.
   ====================================================================== */
CONTENT.DRILLTYPES.M5 = [
  { k:'gain', name:'Processing gain against interference and noise',
    asks:'A chip rate, a data rate and an interferer or a noise level are given. Find the processing gain, the SIR or SNR after despreading, the error rate or the code length needed.',
    method:['The processing gain is $G=R_c/R_b=N$, the chips per bit. In dB it is $10\\log_{10}G$.',
            'Despreading divides a narrowband interferer by $G$, so $\\text{SIR}_{\\text{out}}=\\text{SIR}_{\\text{in}}+10\\log_{10}G$ in dB. White noise is not reduced, but its power in the data band is $G$ times smaller than in the chip band.',
            'With a tone of power $J$ and noise $\\sigma^2$ per chip, $P_b=Q\\big(\\sqrt{N/(J+\\sigma^2)}\\big)$, where $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}\\,dt$ is the Gaussian tail. For a target, solve $N\\ge z^2(J+\\sigma^2)$ with $z=Q^{-1}(P_b)$.'],
    go:'m5-jam-b' },

  { k:'rake', name:'Chips, echoes and the RAKE receiver',
    asks:'A chip rate, a code and the delays and powers of some paths are given. Find which paths are resolved, how much despreading keeps of each, and the SNR a RAKE receiver collects.',
    method:['Two paths are resolved when they arrive at least one chip apart: $\\Delta d_{\\min}=cT_c$.',
            'The despreader scales a path of delay $\\tau$ by $\\rho_c(\\tau)$: $1-(|\\tau|/T_c)(1+1/N)$ within one chip, $-1/N$ beyond it, repeating every $NT_c$.',
            'Maximal-ratio combining adds the SNRs of the fingers. A finger with amplitude scaled by $\\rho_c$ brings $\\rho_c^2$ times its SNR.'],
    go:'m5-rake' },

  { k:'hop', name:'Frequency hopping',
    asks:'A hop rate, a symbol rate, a number of channels and a jammer or other users are given. Find whether the hopping is slow or fast, the share of hops that are hit and the average error rate.',
    method:['Compare the hop time $T_h$ with the symbol time: one or more symbols per hop is slow hopping, several hops per symbol is fast.',
            'A hop lands on a jammer that covers $M$ of $N$ channels with probability $M/N$. It meets one other random user with probability $1/N$.',
            'Condition on the channel of the hop: $P_s=\\Pr[\\text{free}]\\,P_s^{\\text{free}}+\\Pr[\\text{hit}]\\,P_s^{\\text{hit}}$.'],
    go:'m5-hopjam' },

  { k:'cdma', name:'CDMA users and their interference',
    asks:'A code length, a number of users, their received powers or their timing are given. Find the SIR, the error rate, the number of users a target allows or the powers that power control sets.',
    method:['Random codes give $\\text{SIR}=N/(K-1)$ for users aligned in chips and carrier phase, and $3N/(K-1)$ for asynchronous users with random carrier phases. With interference only, $P_b=Q(\\sqrt{\\text{SIR}})$, with $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}\\,dt$.',
            'An interferer that arrives $\\Delta$ dB stronger counts $10^{\\Delta/10}$ times. Walsh codes give no interference when aligned, but a late user leaks through the partial correlations.',
            'Power control sets every received power to the same level $S$. It exists only when the interference factor $(K-1)\\gamma^{*}/G$ is below $1$.'],
    go:'m5-ex-async' },

  { k:'access', name:'Channels, slots and random access',
    asks:'A band, a channel width, a frame structure or a random-access load is given. Find the number of channels, the slot and frame times, the rate of a user or the throughput.',
    method:['FDMA puts channels side by side between edge guard bands: $N=\\lfloor(B-2B_g)/B_c\\rfloor$.',
            'In TDMA a slot lasts its bit periods divided by the carrier rate. A user gets one slot per frame.',
            'With Poisson arrivals at load $L$, pure ALOHA carries $T=Le^{-2L}$ and slotted ALOHA $T=Le^{-L}$. The maxima are $1/(2e)$ at $L=1/2$ and $1/e$ at $L=1$.'],
    go:'m5-ex-aloha' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. Processing gain against interference and noise -------------- */

{ id:'D5-01', module:'M5', type:'gain', src:'Goldsmith P13.1',
  stem:'A direct-sequence link sends data at $R_b=20$ kbit/s with a chip rate of $R_c=2.56$ Mchip/s. A narrowband jammer reaches the receiver $15$ dB stronger than the wanted signal. Noise is negligible, and the despread output is taken as Gaussian.',
  parts:['Find the processing gain $G$ as a ratio and in dB.',
         'Find the signal-to-interference ratio after despreading, in dB and as a ratio.',
         'Estimate the bit error rate with $P_b=Q\\big(\\sqrt{\\text{SIR}_{\\text{out}}}\\big)$.',
         'The chip rate stays fixed. Find the largest data rate that keeps $P_b\\le10^{-3}$.'],
  sol:'<b>Given.</b> $R_b=20$ kbit/s, $R_c=2.56$ Mchip/s, $\\text{SIR}_{\\text{in}}=-15$ dB, no noise.<br>'
     +'<b>Find.</b> $G$, $\\text{SIR}_{\\text{out}}$, $P_b$ and the largest $R_b$.<br>'
     +'<b>Method.</b> Despreading spreads the jammer over the chip band, and the data filter keeps the share $1/G$ of it. So the gain in dB adds to the SIR. The Gaussian estimate then gives the error rate.<br>'
     +'<b>Solution — (a).</b> $$G=\\frac{R_c}{R_b}=\\frac{2.56\\times10^{6}}{20\\times10^{3}}=128$$'
     +'In dB this is $10\\log_{10}128=21.07$ dB.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\text{SIR}_{\\text{out}}&=\\text{SIR}_{\\text{in}}+10\\log_{10}G\\\\&=-15+21.07\\\\&=6.07\\;\\text{dB}\\end{aligned}$$'
     +'As a ratio this is $10^{0.607}=4.05$.<br>'
     +'<b>Solution — (c).</b> The Gaussian tail is $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}\\,dt$. Here $\\sqrt{4.05}=2.012$, so $P_b=Q(2.012)=0.0221$.<br>'
     +'<b>Solution — (d).</b> The target needs $\\sqrt{\\text{SIR}_{\\text{out}}}\\ge Q^{-1}(0.001)=3.09023$, so $\\text{SIR}_{\\text{out}}\\ge3.09023^2=9.550$. The jammer is $10^{1.5}=31.62$ times the signal, and despreading divides it by $G$:'
     +'$$\\begin{aligned}\\frac{G}{31.62}&\\ge9.550\\\\G&\\ge9.550\\times31.62=302.0\\end{aligned}$$'
     +'So $G=302$ chips per bit, and $R_b\\le R_c/302=2.56\\times10^{6}/302\\approx8476.8$ bit/s, about $8.48$ kbit/s.<br>'
     +'<b>Check.</b> In linear units, the jammer after despreading is $31.62/302$ of the signal. So $\\text{SIR}_{\\text{out}}=302/31.62=9.55$, and $Q(\\sqrt{9.55})=Q(3.090)=0.0010$, the target.',
  err:'Using $20\\log_{10}G=42.1$ dB as the gain. $G$ is a ratio of powers, so the gain is $21.07$ dB. The error predicts $\\text{SIR}_{\\text{out}}=27.1$ dB instead of $6.07$ dB.',
  teach:'Close variant of the textbook SIR derivation, turned into numbers. Part (d) makes the trade between data rate and protection explicit.',
  figSol:()=>figPbN({js:[[lin(15), 0, 'mid']], target:1e-3, xl:'G=R_c/R_b',
    marks:[[128, Q(SQ(128/lin(15))), 'G=128:\\;0.0221'],[302, 1e-3, 'G=302', 'end', 22]],
    legend:[['mid','jammer $15$ dB above the signal'],['err','$P_b=10^{-3}$',1]], lgAt:'tr'}) },

{ id:'D5-02', module:'M5', type:'gain', src:'Goldsmith P13.1',
  stem:'A direct-sequence link uses $N=64$ random chips per bit. Each received chip is $r[n]=b\\,c[n]+j[n]+w[n]$, with signal amplitude $1$ per chip. The tone jammer $j[n]$ has mean power $J$ per chip, $8$ dB above the signal power. The noise $w[n]$ has variance $\\sigma^2=0.5$ per chip.',
  parts:['Find the variance of the jammer term and of the noise term at the despreader output.',
         'Find the bit error rate with the Gaussian estimate.',
         'The jammer becomes $6$ dB stronger. Find the smallest code length that keeps the error rate of part (b).'],
  sol:'<b>Given.</b> $N=64$, $J=10^{0.8}=6.310$, $\\sigma^2=0.5$; in part (c) the jammer is $14$ dB above the signal.<br>'
     +'<b>Find.</b> The two variances, $P_b$ and the new code length $N^{\\prime}$.<br>'
     +'<b>Method.</b> The despreader adds $N$ products. The jammer and noise products have mean zero and are independent, so their variances add. The sum is close to Gaussian, so $P_b$ is $Q$ of the signal over the standard deviation.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\operatorname{Var}[\\text{jammer}]&=N\\,J=64\\times6.310=403.8\\\\\\operatorname{Var}[\\text{noise}]&=N\\sigma^2=64\\times0.5=32\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The Gaussian tail is $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}\\,dt$. The signal term is $N\\,b=\\pm64$, and the standard deviation is $\\sqrt{403.8+32}=20.876$.'
     +'$$\\begin{aligned}P_b&=Q\\Big(\\frac{64}{20.876}\\Big)\\\\&=Q(3.0657)\\end{aligned}$$'
     +'The table gives $Q(3.0657)=0.001086$.<br>'
     +'<b>Solution — (c).</b> The new jammer power is $10^{1.4}=25.12$. The error rate stays the same when $N/(J+\\sigma^2)$ stays the same:'
     +'$$\\begin{aligned}\\frac{N^{\\prime}}{25.12+0.5}&=\\frac{64}{6.310+0.5}\\\\N^{\\prime}&=64\\times\\frac{25.62}{6.810}\\\\&=240.8\\end{aligned}$$'
     +'So the code needs $N^{\\prime}=241$ chips.<br>'
     +'<b>Check.</b> $241/25.62=9.407$, and $\\sqrt{9.407}=3.067$, just above the $3.0657$ of part (b). So the error rate is not above that of part (b). The threshold grows by $25.62/6.810=3.762$, and the whole code by $241/64=3.77$. Both are less than $10^{0.6}=3.98$, because the noise term does not grow.',
  err:'Leaving out the noise term. Then $N^{\\prime}=64\\times25.12/6.310=254.8$, a code $14$ chips longer than needed.',
  teach:'Close variant of the textbook derivation of the despread variance. Part (c) shows that the code length follows the jammer power when the jammer dominates.',
  figSol:()=>figPbN({js:[[lin(8), 0.5, 'mid'],[lin(14), 0.5, 'h']], target:Q(64/SQ(64*lin(8)+32)),
    marks:[[64, Q(64/SQ(64*lin(8)+32)), 'N=64', 'end', 22],[241, Q(SQ(241/(lin(14)+0.5))), 'N=241']],
    legend:[['mid','$J$ at $8$ dB'],['h','$J$ at $14$ dB'],['err','$P_b=0.001086$',1]], lgAt:'tr'}) },

{ id:'D5-03', module:'M5', type:'gain', src:'Goldsmith P13.4',
  stem:'A low-rate telemetry receiver gets a direct-sequence signal at $-130$ dBm. The chip rate is $3.072$ Mchip/s and the data rate is $120$ bit/s. Thermal noise is $-174$ dBm/Hz, and the receiver noise figure is $3$ dB.',
  parts:['Find the noise power in the chip bandwidth and the SNR there.',
         'Find the processing gain in dB.',
         'Find the SNR after despreading.',
         'The demodulator needs $10$ dB after despreading. Find the margin and the weakest signal the receiver can use.'],
  sol:'<b>Given.</b> $P_r=-130$ dBm, $R_c=3.072$ Mchip/s, $R_b=120$ bit/s, $-174$ dBm/Hz, $NF=3$ dB, required $10$ dB.<br>'
     +'<b>Find.</b> $N_c$, the chip-band SNR, $G$, the SNR after despreading, the margin and the weakest $P_r$.<br>'
     +'<b>Method.</b> Before despreading the signal fills the chip band, so its SNR is measured there. Despreading collapses it into the data band, where the noise is $G$ times smaller. So the gain in dB adds to the chip-band SNR.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}N_c&=-174+10\\log_{10}(3.072\\times10^{6})+3\\\\&=-174+64.87+3\\\\&=-106.13\\;\\text{dBm}\\end{aligned}$$'
     +'The SNR is $-130-(-106.13)=-23.87$ dB. The signal lies far below the noise.<br>'
     +'<b>Solution — (b).</b> $G=3.072\\times10^{6}/120=25600$, so $10\\log_{10}G=44.08$ dB.<br>'
     +'<b>Solution — (c).</b> $$\\text{SNR}_{\\text{out}}=-23.87+44.08=20.21\\;\\text{dB}$$<br>'
     +'<b>Solution — (d).</b> The margin is $20.21-10=10.21$ dB. The signal may fall by that much, to $-130-10.21=-140.21$ dBm.<br>'
     +'<b>Check.</b> Compute the noise directly in the $120$ Hz data band: $N_d=-174+20.79+3=-150.21$ dBm. Then $-130-(-150.21)=20.21$ dB, as in part (c).',
  err:'Adding the processing gain to an SNR already measured in the data band. That counts the gain twice and predicts $64.29$ dB.',
  teach:'Creative variant of the textbook problem on the noise after despreading, turned into a link budget. It repeats the satellite-navigation example with a noise figure added.',
  figSol:()=>figLev({yr:[-160,-95],
    segs:[[0.2, 1.8, -106.13, 'N_c=-106.13', C.muted],[0.2, 3.8, -130, 'P_r=-130', C.out],[2.2, 3.8, -150.21, 'N_d=-150.21', C.muted, 1]],
    gaps:[[1.0, -106.13, -130, '-23.87\\;\\text{dB}'],[3.0, -130, -150.21, '20.21\\;\\text{dB}']]}) },

{ id:'D5-04', module:'M5', type:'gain', src:'Goldsmith P13.1',
  stem:'A WCDMA carrier has a chip rate of $3.84$ Mchip/s. A user needs $60$ ksymbol/s and receives a narrowband interferer $9$ dB stronger than its own signal. Noise is negligible.',
  parts:['Find the spreading factor and the processing gain in dB.',
         'Find the error rate after despreading with $P=Q\\big(\\sqrt{\\text{SIR}_{\\text{out}}}\\big)$.',
         'The user moves to $240$ ksymbol/s. Repeat parts (a) and (b).',
         'How many codes of spreading factor $64$ does the new code block in the OVSF tree?'],
  sol:'<b>Given.</b> $R_c=3.84$ Mchip/s, $R_s=60$ ksymbol/s and then $240$ ksymbol/s, $\\text{SIR}_{\\text{in}}=-9$ dB.<br>'
     +'<b>Find.</b> SF, $G$, $\\text{SIR}_{\\text{out}}$ and $P$ at both rates, and the blocked codes.<br>'
     +'<b>Method.</b> The symbol rate is the chip rate over the spreading factor, and the processing gain equals the spreading factor. Against a narrowband interferer the gain multiplies the SIR.<br>'
     +'<b>Solution — (a).</b> $\\text{SF}=3.84\\times10^{6}/(60\\times10^{3})=64$, so $G=10\\log_{10}64=18.06$ dB.<br>'
     +'<b>Solution — (b).</b> The interferer is $10^{0.9}=7.943$ times the signal, so $\\text{SIR}_{\\text{out}}=64/7.943=8.057$, which is $9.06$ dB. The Gaussian tail is $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}\\,dt$.'
     +'$$\\begin{aligned}P&=Q\\big(\\sqrt{8.057}\\big)\\\\&=Q(2.8385)\\end{aligned}$$'
     +'The table gives $Q(2.8385)=0.00227$.<br>'
     +'<b>Solution — (c).</b> $\\text{SF}=3.84\\times10^{6}/(240\\times10^{3})=16$, so $G=12.04$ dB. Then $\\text{SIR}_{\\text{out}}=16/7.943=2.014$.'
     +'$$\\begin{aligned}P&=Q\\big(\\sqrt{2.014}\\big)\\\\&=Q(1.419)\\end{aligned}$$'
     +'The table gives $Q(1.419)=0.0779$.<br>'
     +'<b>Solution — (d).</b> A code of factor $16$ has $2$ children at factor $32$ and $2^2=4$ descendants at factor $64$. All four are blocked.<br>'
     +'<b>Check.</b> Two halvings of SF cost $2\\times3.01=6.02$ dB, and $18.06-6.02=12.04$ dB. The code of factor $16$ takes $1/16$ of the code space, which is $4$ of the $64$ codes of factor $64$.',
  err:'Expecting the same protection at the higher rate. Four times the rate leaves a quarter of the chips per symbol. The error rate rises from $0.00227$ to $0.0779$.',
  teach:'Creative variant of the textbook SIR derivation, joined to the spreading factor and the OVSF tree.',
  figSol:()=>figPbN({js:[[lin(9), 0, 'mid']], lo:-4, n0:2, n1:9, xl:'\\text{SF}',
    marks:[[64, Q(SQ(64/lin(9))), '\\text{SF}=64:\\;0.00227', 'start', -10],[16, Q(SQ(16/lin(9))), '\\text{SF}=16:\\;0.0779', 'start', -10]],
    legend:[['mid','interferer $9$ dB above the signal']], lgAt:'tr'}) },

/* ---- B. Chips, echoes and the RAKE receiver ------------------------- */

{ id:'D5-05', module:'M5', type:'rake', src:'Goldsmith P13.15',
  stem:'A channel sounder sends an m-sequence of $N=127$ chips at $R_c=5$ Mchip/s. The channel has three paths with amplitudes $1$, $0.8$ and $0.5$. The second and third paths travel $75$ m and $270$ m further than the first. The sounder correlates over one code period, at the whole-chip delays $d=0,1,\\dots,126$ after the first path. Each output is scaled so that a lone path of amplitude $1$ at $d=0$ gives $1$. Noise is neglected.',
  parts:['Find the chip time and the smallest path difference the sounder resolves.',
         'Find the delays of the second and third paths in chips.',
         'Find the output of each correlator that sees a path. Neglect the floor of $-1/N$.'],
  sol:'<b>Given.</b> $N=127$, $R_c=5$ Mchip/s, amplitudes $1$, $0.8$, $0.5$, extra lengths $75$ m and $270$ m.<br>'
     +'<b>Find.</b> $T_c$, $\\Delta d_{\\min}$, the delays in chips and the correlator outputs.<br>'
     +'<b>Method.</b> A path at delay $\\tau$ reaches the correlator at delay $d$ through $\\rho_c(\\tau-d)$. Within one chip $\\rho_c$ falls along a triangle, so a path between two whole chips leaks into both correlators.<br>'
     +'<b>Solution — (a).</b> $T_c=1/R_c=200$ ns. The smallest resolved path difference is the distance light travels in one chip:$$\\begin{aligned}\\Delta d_{\\min}&=cT_c\\\\&=3\\times10^{8}\\times200\\times10^{-9}\\\\&=60\\;\\text{m}\\end{aligned}$$'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\tau_2&=\\frac{75}{3\\times10^{8}}\\\\&=250\\;\\text{ns}\\\\&=1.25\\,T_c\\\\\\tau_3&=\\frac{270}{3\\times10^{8}}\\\\&=900\\;\\text{ns}\\\\&=4.5\\,T_c\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> Within one chip, $\\rho_c(\\tau)=1-(|\\tau|/T_c)(1+1/N)$ with $1+1/127=1.00787$.'
     +'$$\\begin{aligned}\\rho_c(0.25\\,T_c)&=1-0.25\\times1.00787=0.748\\\\\\rho_c(0.75\\,T_c)&=1-0.75\\times1.00787=0.244\\\\\\rho_c(0.5\\,T_c)&=1-0.5\\times1.00787=0.496\\end{aligned}$$'
     +'The second path sits $0.25$ chip after correlator $1$ and $0.75$ chip before correlator $2$. The third sits halfway between correlators $4$ and $5$.'
     +'$$\\begin{aligned}\\beta_0&=1\\\\\\beta_1&=0.8\\times0.748=0.598\\\\\\beta_2&=0.8\\times0.244=0.195\\\\\\beta_4=\\beta_5&=0.5\\times0.496=0.248\\end{aligned}$$<br>'
     +'<b>Check.</b> Each off-grid path splits between two correlators with weights that add to $2-1.00787=0.992$. Indeed $0.748+0.244=0.992$ and $2\\times0.496=0.992$. The sounder reports five taps for three paths.',
  err:'Rounding each delay to the nearest whole chip and reporting one tap per path. The path at $4.5$ chips then appears as $0.5$ at one tap instead of $0.248$ at two.',
  teach:'Close variant of the textbook channel-sounder problem with new delays. It shows why a sounder reports more taps than there are paths.',
  figSol:()=>{ const a = P.Axes(SZ({xr:[0, 6.4], yr:[0, 1.25], xlabel:'\\tau/T_c', ylabel:'\\text{amplitude}', xstep:1, ystep:0.25}));
    a.stem([[0,1],[1.25,0.8],[4.5,0.5]], {color:C.h});
    a.stem([[0,1],[1,0.598],[2,0.195],[4,0.248],[5,0.248]], {color:C.out, r:4.6});
    a.note(1, 0.598, '0.598', {tex:true, color:C.out, anchor:'end', dx:-6, dy:-6});
    a.note(2, 0.195, '0.195', {tex:true, color:C.out, anchor:'start', dx:6, dy:-6});
    a.note(4, 0.248, '0.248', {tex:true, color:C.out, anchor:'end', dx:-6, dy:-6});
    a.note(5, 0.248, '0.248', {tex:true, color:C.out, anchor:'start', dx:6, dy:-6});
    return panel(a.svg(), legend([['h','paths'],['out','correlator outputs']], 'tr')); } },

{ id:'D5-06', module:'M5', type:'rake', src:'Goldsmith P13.12',
  stem:'A two-finger RAKE receiver uses an m-sequence with $N\\gg1$. With perfect timing, the despread SNR is $8$ dB on the first path and $5$ dB on the second. The first finger is aligned, but the second finger is late by $T_c/3$. The fingers are combined by maximal-ratio combining. Interference between the paths is negligible, and the noises of the two fingers are independent.',
  parts:['Write the two SNRs as ratios.',
         'Find the SNR of the second finger with its timing error.',
         'Find the SNR at the combiner output, in dB.',
         'How many dB does the timing error cost?'],
  sol:'<b>Given.</b> $\\gamma_1=8$ dB, $\\gamma_2=5$ dB with perfect timing, second finger late by $T_c/3$, $N\\gg1$, maximal-ratio combining.<br>'
     +'<b>Find.</b> $\\gamma_1$, $\\gamma_2$ as ratios, $\\gamma_2^{\\prime}$, the output SNR and the loss.<br>'
     +'<b>Method.</b> A finger late by $\\tau$ despreads its path with the amplitude scaled by $\\rho_c(\\tau)$. The noise is unchanged, so the SNR is scaled by $\\rho_c^2$. Maximal-ratio combining then adds the SNRs of the fingers.<br>'
     +'<b>Solution — (a).</b> $\\gamma_1=10^{0.8}=6.310$ and $\\gamma_2=10^{0.5}=3.162$.<br>'
     +'<b>Solution — (b).</b> With $N\\gg1$, $\\rho_c(T_c/3)=1-1/3=2/3$.'
     +'$$\\gamma_2^{\\prime}=\\rho_c^2\\,\\gamma_2=\\frac49\\times3.162=1.405$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\gamma&=\\gamma_1+\\gamma_2^{\\prime}\\\\&=6.310+1.405\\\\&=7.715\\end{aligned}$$'
     +'In dB this is $10\\log_{10}7.715=8.87$ dB.<br>'
     +'<b>Solution — (d).</b> With perfect timing $\\gamma=6.310+3.162=9.472$, which is $9.76$ dB. The timing error costs $9.76-8.87=0.89$ dB.<br>'
     +'<b>Check.</b> In linear units the loss is the factor $9.472/7.715=1.228$, and $10\\log_{10}1.228=0.89$ dB.',
  err:'Scaling the SNR by $\\rho_c=2/3$ instead of $\\rho_c^2=4/9$. That gives $\\gamma_2^{\\prime}=2.108$ and an output of $9.25$ dB, $0.38$ dB too high.',
  teach:'Close variant of the textbook RAKE problem with fixed path powers in place of random ones. It isolates the effect of a timing error on one finger.',
  figSol:()=>figCols({yr:[0, 12.5], ylabel:'\\text{SNR}\\;(\\text{dB})', xlabel:'\\text{finger}',
    bars:[['first', 8, 'in', 0, '8'],['second, aligned', 5, 'h', 1, '5'],['second, late', 10*LOG(3.162*4/9), 'h', 0, '1.48'],['combined', 10*LOG(7.715), 'out', 0, '8.87']],
    legend:[['h','dashed: perfect timing',1]], lgAt:'tl-axis'}) },

{ id:'D5-07', module:'M5', type:'rake', src:'Goldsmith P13.13',
  stem:'A WCDMA link at $3.84$ Mchip/s sees four paths at delays $0$, $0.4$, $1.1$ and $1.9\\ \\mu$s. Their powers relative to the first are $1$, $0.7$, $0.45$ and $0.3$. Alone, the first path gives a despread SNR of $\\gamma_1=4$ dB. Interference between the paths is negligible, and the noises of the fingers are independent.',
  parts:['Show that the RAKE receiver resolves all four paths.',
         'The receiver has only two fingers. Which paths should they take, and what SNR results?',
         'Find the SNR with four fingers.',
         'How many dB do the two extra fingers add?'],
  sol:'<b>Given.</b> $R_c=3.84$ Mchip/s, delays $0$, $0.4$, $1.1$, $1.9\\ \\mu$s, relative powers $1$, $0.7$, $0.45$, $0.3$, $\\gamma_1=4$ dB.<br>'
     +'<b>Find.</b> Whether the paths are resolved, and the SNR with two and with four fingers.<br>'
     +'<b>Method.</b> Paths at least one chip apart are resolved. Maximal-ratio combining adds the SNRs of the fingers, so a limited number of fingers goes to the strongest paths.<br>'
     +'<b>Solution — (a).</b> $T_c=1/(3.84\\times10^{6})\\;\\text{s}=0.2604\\ \\mu$s. The gaps between neighbouring paths are $0.4$, $0.7$ and $0.8\\ \\mu$s.'
     +'$$\\frac{0.4}{0.2604}=1.536,\\qquad\\frac{0.7}{0.2604}=2.688,\\qquad\\frac{0.8}{0.2604}=3.072$$'
     +'Every gap exceeds one chip, so all four paths are resolved.<br>'
     +'<b>Solution — (b).</b> Each finger adds its own SNR, so the two strongest paths, $1$ and $0.7$, give the most. With $\\gamma_1=10^{0.4}=2.512$:'
     +'$$\\begin{aligned}\\gamma&=(1+0.7)\\,\\gamma_1\\\\&=1.7\\times2.512\\\\&=4.270\\end{aligned}$$'
     +'In dB this is $6.30$ dB.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\gamma&=(1+0.7+0.45+0.3)\\,\\gamma_1\\\\&=2.45\\times2.512\\\\&=6.154\\end{aligned}$$'
     +'In dB this is $7.89$ dB.<br>'
     +'<b>Solution — (d).</b> $7.89-6.30=1.59$ dB.<br>'
     +'<b>Check.</b> The ratio of the two sums does not need $\\gamma_1$: $10\\log_{10}(2.45/1.7)=10\\log_{10}1.441=1.59$ dB.',
  err:'Treating paths $0.4\\ \\mu$s apart as merged because the gap is below $1\\ \\mu$s. The chip time is $0.2604\\ \\mu$s, so the gap is $1.536$ chips and the paths are resolved.',
  teach:'Creative variant on the textbook problem of choosing paths for a RAKE of limited size, with fixed powers instead of random ones.',
  figSol:()=>{ const g = [1, 1.7, 2.15, 2.45].map(s=>4+10*LOG(s));
    const a = P.Axes(SZ({xr:[0.5, 4.5], yr:[3, 9.5], xlabel:'\\text{number of fingers}', ylabel:'\\gamma\\;(\\text{dB})', xticksOverride:[1,2,3,4], ystep:1}));
    a.poly(g.map((v, i)=>[i+1, v]), {color:C.out, width:2.4});
    g.forEach((v, i)=> a.point(i+1, v, {color:C.out, r:4.6}));
    a.note(1, g[0], '4', {tex:true, color:C.out, anchor:'start', dx:10, dy:22});
    a.note(2, g[1], '6.30', {tex:true, color:C.out, anchor:'start', dx:10, dy:14});
    a.note(4, g[3], '7.89', {tex:true, color:C.out, anchor:'end', dx:-10, dy:-8});
    return a.svg(); } },

{ id:'D5-08', module:'M5', type:'rake', src:'Goldsmith P13.13',
  stem:'A link uses the m-sequence of a $6$-stage shift register as a short code, so the code repeats every bit. The chip rate is $2$ Mchip/s. The receiver is locked to the first path, and an echo follows it. Take the data bit of the echo as constant over the despreading window.',
  parts:['Find the code length $N$ and the bit time.',
         'Find the power attenuation in dB that despreading gives an echo delayed by $2.3\\ \\mu$s.',
         'Repeat part (b) for an echo delayed by $0.15\\ \\mu$s.',
         'Find the attenuation for an echo delayed by exactly one bit time.'],
  sol:'<b>Given.</b> A $6$-stage register, a short code, $R_c=2$ Mchip/s, echo delays $2.3\\ \\mu$s, $0.15\\ \\mu$s and one bit time.<br>'
     +'<b>Find.</b> $N$, $T_b$ and the attenuation $20\\log_{10}|\\rho_c|$ of each echo.<br>'
     +'<b>Method.</b> The despreader scales an echo of delay $\\tau$ by $\\rho_c(\\tau)$. It is a triangle within one chip and $-1/N$ beyond it, and it repeats every period $NT_c$. The power of the echo is scaled by $\\rho_c^2$.<br>'
     +'<b>Solution — (a).</b> $N=2^6-1=63$ and $T_c=1/R_c=0.5\\ \\mu$s, so $T_b=63\\times0.5=31.5\\ \\mu$s.<br>'
     +'<b>Solution — (b).</b> The delay is $2.3/0.5=4.6$ chips. That lies between $1$ and $62$ chips, so $\\rho_c=-1/63$.'
     +'$$20\\log_{10}\\frac{1}{63}=-35.99\\;\\text{dB}$$<br>'
     +'<b>Solution — (c).</b> The delay is $0.15/0.5=0.3$ chip, inside the triangle. With $1+1/63=1.0159$:'
     +'$$\\begin{aligned}\\rho_c&=1-0.3\\times1.0159\\\\&=0.695\\\\20\\log_{10}0.695&=-3.16\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> One bit time is $63$ chips, one full period of the short code. The echo meets the code aligned again, so $\\rho_c=1$ and it passes at $0$ dB.<br>'
     +'<b>Check.</b> Convert to lengths: one chip is $cT_c=150$ m. The first echo travels $690$ m further, $4.6$ chips. The second travels $45$ m further, $0.3$ chip.',
  err:'Expecting a full attenuation for the echo one bit late. A short code repeats every bit, so that echo meets the code aligned and passes at $0$ dB.',
  teach:'Close variant of part (a) of the textbook RAKE problem. Part (d) is the reason long scrambling codes are used.',
  figSol:()=>{ const OFF = 1, X = t => t <= 8 ? t : t - 51, T = x => x <= 8 ? x : x + 51;
    const a = P.Axes(SZ({xr:[0, 16], yr:[0.85, 2.22], xlabel:'\\tau/T_c', ylabel:'\\rho_c(\\tau)',
      xticksOverride:[0,2,4,6,8,10,12,14,16], xtickfmt:x=>String(T(x)), yticksOverride:[OFF, OFF+0.5, OFF+1], ytickfmt:v=>P.fmt(v-OFF, 2)}));
    a.hline(OFF, {color:C.muted, dash:'2 3', opacity:1});
    a.vline(8, {color:C.muted, dash:'6 4', opacity:1});
    a.note(8, 2.12, '\\text{axis break: }8\\to59', {tex:true, color:C.muted, anchor:'start', dx:8, dy:4});
    a.curve(x=>(x > 8 && x < 8.01) ? null : rhoM(T(x), 63)+OFF, {color:C.mid, width:2.4, n:3200});
    [[0.3, '0.695', 'start', -6],[4.6, '-1/63', 'middle', -12],[12, '\\rho_c(63T_c)=1', 'start', 4]].forEach(([t, l, an, dy])=>{
      a.point(X(t <= 8 ? t : t+51), rhoM(t <= 8 ? t : t+51, 63)+OFF, {color:C.out, r:4.6});
      a.note(X(t <= 8 ? t : t+51), rhoM(t <= 8 ? t : t+51, 63)+OFF, l, {tex:true, color:C.out, anchor:an, dx:an==='start' ? 10 : 0, dy}); });
    return a.svg(); } },

/* ---- C. Frequency hopping ------------------------------------------- */

{ id:'D5-09', module:'M5', type:'hop', src:'Goldsmith P13.3',
  stem:'A frequency-hopping link crosses a two-path channel. The echo arrives $25\\ \\mu$s after the direct path, and the receiver follows the hops of the direct path. An echo delayed by at least one hop time arrives after the receiver has moved to another channel, and it is not received. A channel is not used again within $25\\ \\mu$s of its last use.',
  parts:['For which hop rates does the echo fall on another channel?',
         'System A sends $10$ ksymbol/s and hops $5\\times10^{4}$ times per second. Is it slow or fast hopping, and does the receiver get the echo?',
         'System B sends $1$ Msymbol/s and hops $1600$ times per second. Answer the same questions.',
         'System A hops over $64$ channels of $100$ kHz. Find its spread bandwidth and processing gain.'],
  sol:'<b>Given.</b> Echo delay $\\tau=25\\ \\mu$s; A: $R_s=10^{4}$ symbol/s, $R_h=5\\times10^{4}$ hops/s; B: $R_s=10^{6}$ symbol/s, $R_h=1600$ hops/s; A uses $64$ channels of $100$ kHz.<br>'
     +'<b>Find.</b> The hop rates that avoid the echo, the kind of hopping of A and B, and $B_s$ and $G$ of A.<br>'
     +'<b>Method.</b> The receiver stays on one channel for the hop time $T_h=1/R_h$. An echo late by more than $T_h$ arrives after the receiver has moved on. So compare $T_h$ with $\\tau$, and $T_h$ with the symbol time $T_s$.<br>'
     +'<b>Solution — (a).</b> The echo misses the receiver when $T_h\\le\\tau$:'
     +'$$R_h=\\frac{1}{T_h}\\ge\\frac{1}{25\\times10^{-6}}=4\\times10^{4}\\;\\text{hops/s}$$<br>'
     +'<b>Solution — (b).</b> $T_s=100\\ \\mu$s and $T_h=20\\ \\mu$s $=T_s/5$, so A is fast hopping with $k=5$. Since $T_h=20\\ \\mu\\text{s}<25\\ \\mu$s, the echo falls on another channel.<br>'
     +'<b>Solution — (c).</b> $T_s=1\\ \\mu$s and $T_h=625\\ \\mu$s $=625\\,T_s$, so B is slow hopping. Since $T_h>25\\ \\mu$s, the echo arrives during the same hop. B fades as a link without hopping would.<br>'
     +'<b>Solution — (d).</b> $B_s=64\\times100$ kHz $=6.4$ MHz, and $G=64$, which is $10\\log_{10}64=18.06$ dB.<br>'
     +'<b>Check.</b> The ratio of the rates gives the same answers: $R_h/R_s=(5\\times10^{4})/(10^{4})=5$ hops per symbol for A, and $R_s/R_h=10^{6}/1600=625$ symbols per hop for B.',
  err:'Calling System B fast because $1600$ hops per second sounds fast. Hopping is fast only when there are several hops per symbol. System B has $625$ symbols per hop.',
  teach:'Close variant of the textbook two-path hopping problem with new rates. The textbook names three fading cases; here only whether the echo is received is asked, as the scenes teach.',
  figSol:()=>{ const XT = {2:'100', 3:'1 k', 4:'10 k', 5:'100 k', 6:'1 M'}, YT = {0:'1', 1:'10', 2:'100', 3:'1000', 4:'10000'};
    const a = P.Axes(SZ({xr:[2, 6], yr:[0, 4.2], xlabel:'R_h\\;(\\text{hops/s})', ylabel:'T_h\\;(\\mu\\text{s})',
      xticksOverride:[2,3,4,5,6], xtickfmt:v=>XT[Math.round(v)], yticksOverride:[0,1,2,3,4], ytickfmt:v=>YT[Math.round(v)]}));
    a.curve(v=>6-v, {color:C.mid, width:2.6});
    a.hline(LOG(25), {color:C.err, dash:'6 4', opacity:1});
    a.note(2.05, LOG(25), '\\tau=25\\;\\mu\\text{s}', {tex:true, color:C.err, dy:20});
    a.point(LOG(5e4), LOG(20), {color:C.out, r:4.6}); a.note(LOG(5e4), LOG(20), '\\text{A}:\\;20\\;\\mu\\text{s}', {tex:true, color:C.out, anchor:'end', dx:-10, dy:24});
    a.point(LOG(1600), LOG(625), {color:C.out, r:4.6}); a.note(LOG(1600), LOG(625), '\\text{B}:\\;625\\;\\mu\\text{s}', {tex:true, color:C.out, dx:10, dy:-6});
    return panel(a.svg(), legend([['mid','$T_h=1/R_h$'],['err','echo delay',1]], 'tr')); } },

{ id:'D5-10', module:'M5', type:'hop', src:'Goldsmith P14.4',
  stem:'In a frequency-hopping CDMA system, $K$ users hop independently over $N=50$ channels. Each user picks every channel with equal probability, and the hops are aligned in time. A hop shared with another user has a bit error rate of $0.5$, and a hop alone has no errors.',
  parts:['With $K=2$, find the probability that the two users meet on a hop.',
         'With $K=10$, find the probability that user 1 is hit on a given hop.',
         'Find the average bit error rate of user 1 for $K=10$.',
         'Find the largest $K$ for which the hit probability stays at $0.1$ or below.'],
  sol:'<b>Given.</b> $N=50$ channels, independent uniform hops, error rate $0.5$ on a shared hop and $0$ on a free one.<br>'
     +'<b>Find.</b> $\\Pr[\\text{meet}]$ for $K=2$, $\\Pr[\\text{hit}]$ and $P_b$ for $K=10$, and the largest $K$.<br>'
     +'<b>Method.</b> Condition on the channel of user 1. Each other user lands on it with probability $1/N$, independently of the others. So user 1 is free only if all $K-1$ others miss it.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\Pr[\\text{meet}]&=\\sum_{i=1}^{N}\\frac1N\\cdot\\frac1N\\\\&=\\frac1N\\\\&=\\frac{1}{50}=0.02\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\Pr[\\text{free}]&=\\Big(1-\\frac{1}{50}\\Big)^{9}\\\\&=0.98^{9}\\\\&=0.83375\\\\\\Pr[\\text{hit}]&=1-0.83375=0.16625\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}P_b&=\\Pr[\\text{free}]\\times0+\\Pr[\\text{hit}]\\times0.5\\\\&=0.16625\\times0.5\\\\&=0.0831\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> The condition is $1-0.98^{K-1}\\le0.1$, that is $0.98^{K-1}\\ge0.9$. Take natural logarithms:'
     +'$$(K-1)\\ln0.98\\ge\\ln0.9$$'
     +'Both logarithms are negative. Dividing by $\\ln0.98<0$ reverses the inequality:'
     +'$$K-1\\le\\frac{\\ln0.9}{\\ln0.98}=\\frac{-0.10536}{-0.020203}=5.215$$'
     +'So $K\\le6.215$, and the largest number of users is $K=6$.<br>'
     +'<b>Check.</b> For $K=6$ the hit probability is $1-0.98^{5}=0.0961$, below $0.1$. For $K=7$ it is $1-0.98^{6}=0.1142$, above it.',
  err:'Taking the hit probability as $(K-1)/N=0.18$ for $K=10$. That adds the chances of the other users, so it counts a hop with two intruders twice.',
  teach:'Close variant of the textbook frequency-hopping CDMA problem with new numbers and a fixed error rate per hit hop.',
  figSol:()=>{ const h = k => 1 - Math.pow(0.98, k-1), pts = []; for(let k=1; k<=20; k++) pts.push([k, h(k)]);
    const a = P.Axes(SZ({xr:[0, 20.6], yr:[0, 0.44], xlabel:'K', ylabel:'\\Pr[\\text{hit}]', xstep:2, ystep:0.05}));
    a.hline(0.1, {color:C.err, dash:'6 4', opacity:1});
    a.stem(pts, {color:C.mid});
    a.point(6, h(6), {color:C.out, r:5}); a.note(6, h(6), 'K=6', {tex:true, color:C.out, anchor:'end', dx:-8, dy:-10});
    a.point(10, h(10), {color:C.out, r:5}); a.note(10, h(10), '0.16625', {tex:true, color:C.out, anchor:'end', dx:-8, dy:-10});
    return panel(a.svg(), legend([['mid','$1-0.98^{K-1}$'],['err','$0.1$',1]], 'tl-axis')); } },

{ id:'D5-11', module:'M5', type:'hop', src:'Goldsmith P14.4',
  stem:'A slow frequency-hopping link hops uniformly at random over $N=40$ channels. A jammer sits on $M=6$ of them. A free hop has a symbol error rate of $10^{-4}$, and a jammed hop has $0.3$.',
  parts:['Find the share of hops that land on the jammer.',
         'Find the average symbol error rate.',
         'The jammer stays on $6$ channels. Find the smallest number of channels that brings the error rate to $0.01$ or below.',
         'Find the processing gain of that design in dB.'],
  sol:'<b>Given.</b> $N=40$, $M=6$, $P_s^{\\text{free}}=10^{-4}$, $P_s^{\\text{hit}}=0.3$, target $0.01$.<br>'
     +'<b>Find.</b> $M/N$, $P_s$, the smallest $N$ for the target and its gain.<br>'
     +'<b>Method.</b> Condition on the channel of the hop. A hop is jammed with probability $M/N$, and the average error rate weights the two error rates by these probabilities.<br>'
     +'<b>Solution — (a).</b> $M/N=6/40=0.15$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}P_s&=0.85\\times10^{-4}+0.15\\times0.3\\\\&=0.000085+0.045\\\\&=0.0451\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> Put $x=M/N$. The target is $x\\times0.3+(1-x)\\times10^{-4}\\le0.01$. Collect the terms in $x$:'
     +'$$\\begin{aligned}x\\,(0.3-0.0001)&\\le0.01-0.0001\\\\x&\\le\\frac{0.0099}{0.2999}=0.03301\\end{aligned}$$'
     +'Then $N=M/x\\ge6/0.03301=181.8$, so $N=182$ channels.<br>'
     +'<b>Solution — (d).</b> $G=N=182$, which is $10\\log_{10}182=22.60$ dB.<br>'
     +'<b>Check.</b> With $N=182$, $P_s=(6/182)\\times0.3+(176/182)\\times10^{-4}=0.00989+0.0000967=0.00999$. With $N=181$ it is $0.01004$, above the target.',
  err:'Ignoring the free hops and requiring $0.3\\,M/N\\le0.01$. That gives $N\\ge180$, two channels too few.',
  teach:'Creative variant on the conditioning step of the textbook hopping-CDMA problem, with a partial-band jammer in place of the other users.',
  figSol:()=>{ const ps = n => (6/n)*0.3 + (1-6/n)*1e-4;
    const a = logAx({lo:-3, hi:-1, ax:{xr:[20, 300], xlabel:'N', ylabel:'P_s', xstep:40}});
    a.hline(a.ly(0.01), {color:C.err, dash:'6 4', opacity:1});
    a.curve(n=>a.ly(ps(n)), {color:C.mid, width:2.6});
    mark(a, 40, ps(40), 'N=40:\\;0.0451', 'start', -10);
    mark(a, 182, ps(182), 'N=182', 'start', -12);
    return panel(a.svg(), legend([['mid','$P_s$ with $M=6$'],['err','$0.01$',1]], 'tr')); } },

{ id:'D5-12', module:'M5', type:'hop', src:'Goldsmith P14.4',
  stem:'A Bluetooth link hops over $79$ channels of $1$ MHz at $1600$ hops per second. Two Wi-Fi networks nearby each cover $22$ adjacent Bluetooth channels. Their centre frequencies are $15$ MHz apart, so their bands overlap. Adaptive hopping needs at least $20$ channels. Every hop picks a channel uniformly at random from those in use.',
  parts:['Find the hop time.',
         'How many Bluetooth channels are blocked, and how many remain? Is adaptive hopping allowed?',
         'Without adaptive hopping, find the share of hops that land on a Wi-Fi band.',
         'Two Bluetooth links hop independently and uniformly over the remaining channels, with their hops aligned in time. Find the chance that they meet on a hop, and compare it with hopping over all $79$.'],
  sol:'<b>Given.</b> $79$ channels of $1$ MHz, $1600$ hops/s, two bands of $22$ channels with centres $15$ channels apart, a minimum of $20$ channels.<br>'
     +'<b>Find.</b> $T_h$, the blocked and the free channels, the share of hops on a busy channel, and the chance that two links meet.<br>'
     +'<b>Method.</b> Two bands of $22$ channels whose centres are $15$ channels apart share $22-15=7$ channels. Count each blocked channel once. A random hop lands on a blocked channel with probability blocked over $79$.<br>'
     +'<b>Solution — (a).</b> $T_h=1/1600=625\\ \\mu$s.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\text{blocked}&=22+22-7=37\\\\\\text{free}&=79-37=42\\end{aligned}$$'
     +'Since $42\\ge20$, adaptive hopping is allowed.<br>'
     +'<b>Solution — (c).</b> $37/79=0.468$, almost half of the hops.<br>'
     +'<b>Solution — (d).</b> Over $42$ channels two links meet with probability $1/42=0.0238$. Over all $79$ it is $1/79=0.0127$, about half as much.<br>'
     +'<b>Check.</b> Number the first band from $k_0$ to $k_0+21$. The second runs from $k_0+15$ to $k_0+36$. Their union runs from $k_0$ to $k_0+36$, which is $37$ channels.',
  err:'Subtracting $22$ for each network without the overlap. That gives $35$ channels left, $7$ fewer than are really free.',
  teach:'Creative variant: no textbook problem treats adaptive hopping. Part (d) takes the same-channel probability of the textbook hopping-CDMA problem.',
  figSol:()=>{ const cells = []; for(let k=0; k<79; k++){ const b1 = k>=10 && k<=31, b2 = k>=25 && k<=46;
      cells.push([k, k+1, b1 && b2 ? 'err' : (b1 || b2) ? 'h' : 'out']); }
    return figStrip({xr:[0, 79], xlabel:'\\text{Bluetooth channel }k', xticks:[0,10,25,32,47,79], xtickfmt:v=>String(v), top:2.85, cells,
      spans:[[10, 32, '22', 1, 'h'],[25, 47, '22', 0, 'h'],[25, 32, '7', 2, 'err'],[0, 10, '10', 0, 'out'],[47, 79, '32', 0, 'out']],
      legend:[['out','free, $42$'],['h','blocked, $37$'],['err','both bands']], lgAt:'tr'}); } },

/* ---- D. CDMA users and their interference --------------------------- */

{ id:'D5-13', module:'M5', type:'cdma', src:'Goldsmith P14.3',
  stem:'A DS-CDMA uplink has a processing gain of $N=128$ and perfect power control, so every user arrives with the same power. Noise is negligible and the codes are random. The target bit error rate is $5\\times10^{-3}$.',
  parts:['Write the SIR of one user as a function of $N$ and the number of users $K$, for users aligned in chip timing and carrier phase.',
         'Find the largest $K$ for synchronous users.',
         'Repeat part (b) for asynchronous users with random carrier phases.',
         'Compare both counts with an FDMA system that has the same total bandwidth and data rate, the same bandwidth per bit and no guard bands.'],
  sol:'<b>Given.</b> $N=128$, equal received powers, random codes, no noise, target $P_b\\le5\\times10^{-3}$.<br>'
     +'<b>Find.</b> $\\text{SIR}(K)$, the largest $K$ in both cases, and the FDMA count.<br>'
     +'<b>Method.</b> Each of the other $K-1$ users adds interference of variance $1/N$ after despreading, with the wanted amplitude $1$. With interference only, $P_b=Q(\\sqrt{\\text{SIR}})$. Asynchronous chips and random phases divide the variance by $3$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\text{SIR}&=\\frac{1}{(K-1)/N}\\\\&=\\frac{N}{K-1}\\\\&=\\frac{128}{K-1}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The Gaussian tail is $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}\\,dt$. The target needs $\\sqrt{\\text{SIR}}\\ge Q^{-1}(0.005)=2.5758$, so $\\text{SIR}\\ge2.5758^2=6.635$.'
     +'$$\\begin{aligned}\\frac{128}{K-1}&\\ge6.635\\\\K-1&\\le\\frac{128}{6.635}=19.29\\end{aligned}$$'
     +'So $K\\le20.29$, and $20$ users fit.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\frac{3\\times128}{K-1}&\\ge6.635\\\\K-1&\\le\\frac{384}{6.635}=57.9\\end{aligned}$$'
     +'So $K\\le58.9$, and $58$ users fit.<br>'
     +'<b>Solution — (d).</b> The FDMA band holds $N=128$ channels of the data bandwidth, so it carries $128$ users. Random codes carry $20$ or $58$, fewer than FDMA.<br>'
     +'<b>Check.</b> For $K=20$, $\\text{SIR}=128/19=6.737$ and $Q(2.596)=0.00472$, inside the target. For $K=21$, $\\text{SIR}=6.4$ and $Q(2.5298)=0.00571$, outside it.',
  err:'Writing $P_b=Q(\\sqrt{2\\,\\text{SIR}})$, the form for white noise. It doubles the SIR and allows $39$ synchronous users instead of $20$.',
  teach:'Close variant of the textbook CDMA user-count problem with a new gain and target. The scenes use $Q(\\sqrt{\\text{SIR}})$ for interference, as here.',
  figSol:()=>figPbK({N:128, kmax:80, target:5e-3, marks:[[20, 'K=20', 'start', 24, 1],[58, 'K=58', 'start', 24, 3]], tlabel:'$P_b=5\\times10^{-3}$'}) },

{ id:'D5-14', module:'M5', type:'cdma', src:'Goldsmith P13.18',
  stem:'An asynchronous DS-CDMA uplink has $N=80$ chips per bit and $K=25$ users with random codes and random carrier phases. The system is limited by interference, and there is no multipath. User 1 is in a deep fade: it arrives $4$ dB weaker than each other user, and the others arrive equally strong.',
  parts:['Before the fade, all $25$ users arrive equally strong. Find the SIR and the bit error rate of one user.',
         'Find the SIR and the bit error rate of user 1.',
         'Repeat part (b) if the users were synchronised in chip timing and carrier phase, still with random codes.'],
  sol:'<b>Given.</b> $N=80$, $K=25$, asynchronous random codes, user 1 $4$ dB below the $24$ others.<br>'
     +'<b>Find.</b> SIR and $P_b$ before the fade, for user 1 in the fade, and for user 1 with synchronous users.<br>'
     +'<b>Method.</b> In units of the power of user 1, each other user has the power $\\Delta=10^{0.4}=2.512$. The interference variances add, so $\\text{SIR}_1=3N/((K-1)\\Delta)$. With interference only, $P_b=Q(\\sqrt{\\text{SIR}})$.<br>'
     +'<b>Solution — (a).</b> $$\\text{SIR}=\\frac{3N}{K-1}=\\frac{240}{24}=10$$'
     +'The Gaussian tail is $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}\\,dt$. Then $P_b=Q(\\sqrt{10})=Q(3.162)=0.000783$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\text{SIR}_1&=\\frac{3N}{(K-1)\\Delta}\\\\&=\\frac{10}{2.512}\\\\&=3.981\\end{aligned}$$'
     +'Then $\\sqrt{3.981}=1.995$ and $P_b=Q(1.995)=0.0230$.<br>'
     +'<b>Solution — (c).</b> Aligned random codes lose the factor $3$:'
     +'$$\\begin{aligned}\\text{SIR}_1&=\\frac{N}{(K-1)\\Delta}\\\\&=\\frac{80}{24\\times2.512}\\\\&=\\frac{80}{60.29}\\\\&=1.327\\end{aligned}$$'
     +'Then $\\sqrt{1.327}=1.152$ and $P_b=Q(1.152)=0.125$.<br>'
     +'<b>Check.</b> In dB, part (b) is $10-4=6.00$ dB, and $10^{0.6}=3.981$. Part (c) is $10\\log_{10}3=4.77$ dB lower, $1.23$ dB, and $10^{0.123}=1.327$.',
  err:'Counting $K=25$ interferers instead of $K-1=24$. User 1 does not interfere with itself. The error gives $\\text{SIR}=3.822$ in part (b).',
  teach:'Close variant of the textbook near-far problem with new numbers. Part (c) follows the scenes: aligned random codes lose the factor $3$.',
  figSol:()=>{ const pb = (d, f) => Q(SQ(f*80/(24*lin(d))));
    const a = logAx({lo:-4, ax:{xr:[0, 10], xlabel:'\\Delta\\;(\\text{dB})', ylabel:'P_b', xstep:2}});
    a.curve(d=>a.ly(pb(d, 3)), {color:C.in, width:2.6});
    a.curve(d=>a.ly(pb(d, 1)), {color:C.mid, width:2.6});
    a.vline(4, {color:C.muted, opacity:1});
    a.note(4, 4.62, '\\Delta=4\\;\\text{dB}', {tex:true, color:C.muted, anchor:'start', dx:8});
    mark(a, 0, pb(0, 3), '0.000783', 'start', 20);
    mark(a, 4, pb(4, 3), '0.0230', 'start', 20);
    mark(a, 4, pb(4, 1), '0.125', 'end', -8);
    return panel(a.svg(), legend([['in','asynchronous'],['mid','synchronous']], 'tc')); } },

{ id:'D5-15', module:'M5', type:'cdma', src:'Goldsmith P13.17',
  stem:'Users share a band with the Walsh codes of length $N=8$, the rows of $H_8$. User 1 has row $5$, $c_5=(+1,+1,+1,+1,-1,-1,-1,-1)$. User 2 has row $7$, $c_7=(+1,+1,-1,-1,-1,-1,+1,+1)$. Both users arrive with amplitude $1$ per chip and aligned carrier phases. Chips are numbered $n=0,\\dots,7$, and noise is negligible.',
  parts:['Build $H_8$ from $H_4$ by the Hadamard recursion, and check that $c_5$ and $c_7$ are orthogonal when the users are aligned.',
         'User 2 is late by two chips. Find the partial correlations $A(2)$ and $B(2)$.',
         'User 1 sends $b_1=+1$. Find its despreader output for each of the four pairs of the current bit $b$ and the previous bit $b^{\\prime}$ of user 2.'],
  sol:'<b>Given.</b> $N=8$, $c_5=(+1,+1,+1,+1,-1,-1,-1,-1)$, $c_7=(+1,+1,-1,-1,-1,-1,+1,+1)$, user 2 late by $s=2$ chips, $b_1=+1$.<br>'
     +'<b>Find.</b> $H_8$, the aligned cross-correlation, $A(2)$, $B(2)$ and the output $y_1$ for the four bit pairs.<br>'
     +'<b>Method.</b> The Hadamard recursion builds the codes. A late user puts the end of its previous bit and the start of its current bit in the window. So the interference is $I=b\\,A(s)+b^{\\prime}B(s)$.<br>'
     +'<b>Solution — (a).</b> $$H_4=\\begin{bmatrix}1&1&1&1\\\\1&-1&1&-1\\\\1&1&-1&-1\\\\1&-1&-1&1\\end{bmatrix},\\qquad H_8=\\begin{bmatrix}H_4&H_4\\\\H_4&-H_4\\end{bmatrix}$$'
     +'Row $5$ is row $1$ of $H_4$ followed by its negative, and row $7$ is row $3$ of $H_4$ followed by its negative. Multiply chip by chip and add:'
     +'$$c_5\\cdot c_7=1+1-1-1+1+1-1-1=0$$<br>'
     +'<b>Solution — (b).</b> $A$ pairs chips $n\\ge2$ with the start of $c_7$, and $B$ pairs chips $0$ and $1$ with its end:'
     +'$$\\begin{aligned}A(2)&=\\sum_{n=2}^{7}c_5[n]\\,c_7[n-2]\\\\&=(1)(1)+(1)(1)+(-1)(-1)+(-1)(-1)+(-1)(-1)+(-1)(-1)\\\\&=6\\\\B(2)&=c_5[0]\\,c_7[6]+c_5[1]\\,c_7[7]\\\\&=(1)(1)+(1)(1)=2\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The output is $y_1=N\\,b_1+I=8+6b+2b^{\\prime}$.'
     +'$$\\begin{aligned}b=+1,\\;b^{\\prime}=+1:&\\quad y_1=8+6+2=16\\\\b=+1,\\;b^{\\prime}=-1:&\\quad y_1=8+6-2=12\\\\b=-1,\\;b^{\\prime}=+1:&\\quad y_1=8-6+2=4\\\\b=-1,\\;b^{\\prime}=-1:&\\quad y_1=8-6-2=0\\end{aligned}$$'
     +'In the last case the output is zero. The sign decision is a tie. The receiver then guesses $+1$ or $-1$ with equal probability, so the bit is right half the time. Shifted by two chips, $c_7$ is the code $c_5$ itself.<br>'
     +'<b>Check.</b> Build the window for $b=b^{\\prime}=-1$. Chips $0$ and $1$ carry $-c_7[6],-c_7[7]=-1,-1$. Chips $2$ to $7$ carry $-c_7[0],\\dots,-c_7[5]=-1,-1,+1,+1,+1,+1$. That is $-c_5$, so the sum $x=c_5-c_5$ is zero and $y_1=0$.',
  err:'Expecting Walsh codes to stay orthogonal with a two-chip offset. Here the late user is a copy of the wanted code and can cancel it completely.',
  teach:'Creative variant on the textbook Hadamard problem, with length $8$ and a whole-chip offset as the scenes teach. Part (c) shows the worst case, a late code equal to the wanted one.',
  figSol:()=>{ const a = P.Axes(SZ({xr:[0, 4], yr:[0, 19], xlabel:'(b,\\,b^{\\prime})', ylabel:'y_1', xticksOverride:[0.5,1.5,2.5,3.5],
      xtickfmt:v=>['(+1, +1)','(+1, -1)','(-1, +1)','(-1, -1)'][Math.floor(v)], ystep:4}));
    a.hline(8, {color:C.in, dash:'6 4', opacity:1});
    [16, 12, 4, 0].forEach((v, i)=>{ a.rect(i+0.25, 0, i+0.75, v, {fill:C.dec[v ? 'out' : 'err'], stroke:C[v ? 'out' : 'err'], width:2});
      a.note(i+0.5, v, String(v), {tex:true, color:C[v ? 'out' : 'err'], anchor:'middle', dy:-9}); });
    return panel(a.svg(), legend([['in','aligned, $y_1=8$',1]], 'tr')); } },
{ id:'D5-16', module:'M5', type:'cdma', src:'Goldsmith P14.7',
  stem:'Three users share a CDMA uplink with processing gain $G=16$, so the interference is scaled by $\\rho=1/G$. The channel power gains are $g=(0.5,\\,0.1,\\,0.02)$, and the receiver noise power is $n=0.01$. Every user needs an SINR of at least $\\gamma^{*}=5$, and the transmit powers are the smallest that meet all three targets.',
  parts:['Explain why every SINR equals $\\gamma^{*}$ at the smallest powers. Show that then every user arrives with the same received power $S=g_kP_k$.',
         'Check that a solution exists, and find $S$.',
         'Find the transmit power of each user.',
         'Find the largest number of users that this target and gain can serve.'],
  sol:'<b>Given.</b> $K=3$, $\\rho=1/16$, $g=(0.5,\\,0.1,\\,0.02)$, $n=0.01$, $\\gamma^{*}=5$.<br>'
     +'<b>Find.</b> The common received power $S$, the powers $P_k$ and the largest $K$.<br>'
     +'<b>Method.</b> Each SINR target is one equation in the received powers $S_k=g_kP_k$. Writing the interference as the total received power minus the user\'s own makes all the equations alike.<br>'
     +'<b>Solution — (a).</b> Suppose one user had an SINR above $\\gamma^{*}$. It could lower its power and still meet its target, and the others would see less interference. So at the smallest powers every SINR equals $\\gamma^{*}$. Let $T=\\sum_jS_j$. The target for user $k$ is'
     +'$$\\begin{aligned}\\frac{S_k}{n+\\rho\\,(T-S_k)}&=\\gamma^{*}\\\\S_k\\,(1+\\rho\\gamma^{*})&=\\gamma^{*}(n+\\rho\\,T)\\end{aligned}$$'
     +'The right side is the same for every $k$, so every $S_k$ is the same $S$.<br>'
     +'<b>Solution — (b).</b> Put $T=3S$ into the same equation:'
     +'$$\\begin{aligned}S\\,(1+\\rho\\gamma^{*})&=\\gamma^{*}(n+3\\rho S)\\\\S\\,(1-2\\rho\\gamma^{*})&=\\gamma^{*}n\\end{aligned}$$'
     +'Here $\\rho\\gamma^{*}=5/16=0.3125$ and $2\\rho\\gamma^{*}=0.625<1$, so a positive $S$ exists.'
     +'$$\\begin{aligned}S&=\\frac{5\\times0.01}{1-0.625}\\\\&=\\frac{0.05}{0.375}\\\\&=\\frac{2}{15}=0.1333\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}P_1&=\\frac{S}{g_1}=\\frac{2/15}{0.5}\\\\&=\\frac{4}{15}=0.2667\\\\P_2&=\\frac{S}{g_2}=\\frac{2/15}{0.1}\\\\&=\\frac{4}{3}=1.333\\\\P_3&=\\frac{S}{g_3}=\\frac{2/15}{0.02}\\\\&=\\frac{20}{3}=6.667\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> With $K$ users the same steps give $S\\,(1-(K-1)\\rho\\gamma^{*})=\\gamma^{*}n$. A positive $S$ needs $(K-1)\\times0.3125<1$, so $K-1<3.2$ and at most $K=4$ users.<br>'
     +'<b>Check.</b> Put the powers back into the SINR of user 1. The other two arrive with $2S=4/15$, scaled by $1/16$ to $1/60$. So the SINR of user 1 is'
     +'$$\\begin{aligned}\\gamma_1&=\\frac{2/15}{0.01+1/60}\\\\&=\\frac{2/15}{2/75}\\\\&=5\\end{aligned}$$'
     +'This is the target.',
  err:'Setting every transmit power equal. The near user then arrives $25$ times stronger than the far one. For powers of $1$ the far user gets an SINR of $0.421$.',
  teach:'Close variant of the textbook power-control feasibility problem, with the processing gain in the interference term as in the scenes. The iteration in the figure starts from equal powers.',
  figSol:()=>{ const g = [0.5, 0.1, 0.02], rho = 1/16, n = 0.01, gs = 5, OFF = 10; let p = [1, 1, 1]; const hist = [[], [], []];
    const sinr = q => g.map((gk, k)=> gk*q[k]/(n + rho*g.reduce((s, gj, j)=> j===k ? s : s + gj*q[j], 0)));
    for(let i=0; i<=8; i++){ const s = sinr(p); s.forEach((v, k)=> hist[k].push([i, 10*LOG(v)+OFF])); p = p.map((pk, k)=> gs/s[k]*pk); }
    const a = P.Axes(SZ({h:320, xr:[0, 8], yr:[-6+OFF, 18+OFF], xlabel:'\\text{iteration}', ylabel:'\\gamma_k\\;(\\text{dB})', xstep:1,
      yticksOverride:[-5,0,5,10,15].map(v=>v+OFF), ytickfmt:v=>P.fmt(v-OFF, 2)}));
    a.hline(10*LOG(5)+OFF, {color:C.err, dash:'6 4', opacity:1});
    [C.in, C.mid, C.h].forEach((col, k)=>{ a.poly(hist[k], {color:col, width:2.4}); hist[k].forEach(([x, y])=> a.point(x, y, {color:col, r:3.4})); });
    a.note(8, 10*LOG(5)+OFF, '6.99\\;\\text{dB}', {tex:true, color:C.err, anchor:'end', dy:22});
    return panel(a.svg(), legend([['in','$g=0.5$'],['mid','$g=0.1$'],['h','$g=0.02$']], 'tr')); } },

/* ---- E. Channels, slots and random access --------------------------- */

{ id:'D5-17', module:'M5', type:'access', src:'Goldsmith P14.1',
  stem:'An FDMA system gives each user a channel of $180$ kHz. The allocation needs a guard band of $0.5$ MHz at each of its two edges.',
  parts:['Find the total bandwidth needed for $60$ simultaneous users.',
         'Find how many users fit in a band of $15$ MHz.',
         'Find the share of the $15$ MHz band that the channels use.'],
  sol:'<b>Given.</b> $B_c=180$ kHz, $B_g=0.5$ MHz at each edge; $60$ users; a band of $15$ MHz.<br>'
     +'<b>Find.</b> The bandwidth for $60$ users, the number $N$ that fits in $15$ MHz and the share the channels use.<br>'
     +'<b>Method.</b> The channels sit side by side between the two edge guard bands. So the band needed is the channels plus both guards, and the count is the floor of what remains over one channel.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}B&=60\\,B_c+2B_g\\\\&=60\\times0.18+2\\times0.5\\\\&=10.8+1\\\\&=11.8\\;\\text{MHz}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}N&=\\Big\\lfloor\\frac{15-2\\times0.5}{0.18}\\Big\\rfloor\\\\&=\\lfloor77.78\\rfloor\\\\&=77\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The channels use $77\\times0.18=13.86$ MHz, and $13.86/15=0.924$, that is $92.4\\%$ of the band.<br>'
     +'<b>Check.</b> $77$ channels and the guards take $13.86+1=14.86$ MHz, which fits. A $78$th channel would need $15.04$ MHz, which does not. The last $15-14.86=0.14$ MHz stay unused.',
  err:'Leaving out the edge guard bands. Then $15/0.18$ gives $83$ users, six more than fit.',
  teach:'Close variant of the textbook FDMA problem with new numbers. Part (c) shows what the edge guards cost.',
  figSol:()=>{ const cells = [[0, 0.5, 'err'], [14.5, 15, 'err']]; for(let i=0; i<77; i++) cells.push([0.5+0.18*i, 0.5+0.18*(i+1), i%2 ? 'in' : 'mid']);
    return figStrip({xr:[0, 15], xlabel:'f\\;(\\text{MHz})', xticks:[0,5,10,15], xtickfmt:v=>P.fmt(v, 3), cells,
      spans:[[0.5, 14.36, '77\\times0.18=13.86\\;\\text{MHz}', 0, 'mid'],[0, 0.5, 'B_g', 0, 'err'],[14.5, 15, 'B_g', 0, 'err'],[14.36, 14.5, '0.14', 1, 'muted']],
      legend:[['mid','channels'],['err','guard bands']], lgAt:'tl', top:2.9, h:260}); } },

{ id:'D5-18', module:'M5', type:'access', src:'Goldsmith P14.2',
  stem:'A TDMA carrier runs at $500$ kbit/s. Its frame has $10$ slots, one per user. A slot holds $4$ tail bits, $60$ data bits, $24$ training bits and $60$ data bits. It ends with $4$ tail bits and a guard time of $8$ bit periods.',
  parts:['Find the slot time and the frame time.',
         'Find the share of data bits in a slot and the information rate of one user.',
         'Find the time from the start of one slot of a user to the start of its next slot.',
         'Echoes of the data bits may overrun the closing tail bits, but they must end before the next slot. Find the largest delay spread this allows.'],
  figure:()=>figStrip({xr:[0, 185], xlabel:'\\text{bit periods in one slot}', xticks:[0,64,88,148,160], xtickfmt:v=>String(v),
    spans:[[4,64,'60',0,'in'],[64,88,'24',0,'h'],[88,148,'60',0,'in'],[152,160,'8',0,'err']],
    cells:[[0,4,'mid'],[4,64,'in'],[64,88,'h'],[88,148,'in'],[148,152,'mid'],[152,160,'err']],
    legend:[['in','data'],['h','training'],['mid','tail'],['err','guard']], lgAt:'tr', top:2.5, h:250}),
  sol:'<b>Given.</b> $R=500$ kbit/s, $M=10$ slots, a slot of $4+60+24+60+4$ bits and a guard of $8$ bit periods.<br>'
     +'<b>Find.</b> $T_{\\text{slot}}$, $T_{\\text{frame}}$, the data share, the user rate $R_u$, the time between slots and the delay spread.<br>'
     +'<b>Method.</b> A slot is a fixed number of bit periods, so its duration is that number over the bit rate. A user gets one slot per frame, so its rate is its data bits per frame time.<br>'
     +'<b>Solution — (a).</b> The slot holds $4+60+24+60+4+8=160$ bit periods, and one bit period is $1/R=2\\ \\mu$s.'
     +'$$\\begin{aligned}T_{\\text{slot}}&=\\frac{160}{500\\times10^{3}}=0.32\\;\\text{ms}\\\\T_{\\text{frame}}&=10\\times0.32=3.2\\;\\text{ms}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The data share is $120/160=0.75$. The user sends $120$ data bits per frame:'
     +'$$R_u=\\frac{120}{3.2\\times10^{-3}}=37.5\\;\\text{kbit/s}$$<br>'
     +'<b>Solution — (c).</b> The slot of a user returns once per frame, so the time is $T_{\\text{frame}}=3.2$ ms.<br>'
     +'<b>Solution — (d).</b> An echo of the last data bit may run over the closing tail bits and the guard. These cover $8+4=12$ bit periods, so the largest delay spread is $12\\times2\\ \\mu\\text{s}=24\\ \\mu$s. The echoes of the tail bits themselves then reach $8\\times2=16\\ \\mu$s into the next slot. Keeping every echo out of it needs a delay spread of at most $16\\ \\mu$s.<br>'
     +'<b>Check.</b> The carrier gives each of the $10$ users $500/10=50$ kbit/s on average. Three quarters of it is data: $0.75\\times50=37.5$ kbit/s.',
  err:'Dividing the data bits by the slot time. That gives $120/0.32$ ms $=375$ kbit/s, the rate inside the burst and ten times the average rate.',
  teach:'Close variant of the textbook GSM frame problem with a frame of new numbers. Part (d) asks the textbook question in new numbers.',
  figSol:()=>{ const cells = []; for(let i=0; i<10; i++) cells.push([0.32*i, 0.32*(i+1), i===2 ? 'out' : 'in']);
    return figStrip({xr:[0, 3.2], xlabel:'t\\;(\\text{ms})', xticks:[0,0.64,0.96,1.6,2.24,2.56,3.2], xtickfmt:v=>P.fmt(v, 3), cells,
      spans:[[0.64, 0.96, '0.32\\;\\text{ms}', 0, 'out'],[0, 3.2, 'T_{\\text{frame}}=3.2\\;\\text{ms}', 1, 'mid']],
      legend:[['out','one user'],['in','other users']], lgAt:'tr', top:2.6}); } },

{ id:'D5-19', module:'M5', type:'access', src:'Goldsmith P14.6',
  stem:'A pure ALOHA channel carries $R=2$ Mbit/s. Packets have $500$ bits and arrive as a Poisson process at $\\lambda=800$ packets per second.',
  parts:['Find the packet time $\\tau$ and the offered load $L$.',
         'Find the throughput $T$ and the rate of bits received without collision.',
         'Find the other load that gives the same throughput.'],
  sol:'<b>Given.</b> $R=2$ Mbit/s, $500$ bits a packet, $\\lambda=800$ packets/s, pure ALOHA.<br>'
     +'<b>Find.</b> $\\tau$, $L$, $T$, the useful bit rate and the second load with the same $T$.<br>'
     +'<b>Method.</b> A packet survives when no other packet starts in the window of $2\\tau$ around it, so $T=Le^{-2L}$. This rises to its peak at $L=1/2$ and then falls, so each $T$ below the peak has two loads.<br>'
     +'<b>Solution — (a).</b> $\\tau=500/(2\\times10^{6})=0.25$ ms, and $L=\\lambda\\tau=800\\times0.25\\times10^{-3}=0.2$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}T&=0.2\\,e^{-0.4}\\\\&=0.2\\times0.67032\\\\&=0.134064\\end{aligned}$$'
     +'The useful rate is $T\\,R=0.134064\\times2$ Mbit/s $=268.1$ kbit/s.<br>'
     +'<b>Solution — (c).</b> Take logarithms of $Le^{-2L}=T$ and solve $f(L)=\\ln L-2L-\\ln T=0$ above $L=1/2$. Here $\\ln T=\\ln0.134064=-2.0094$ and $f^{\\prime}(L)=1/L-2$. Newton\'s method replaces $f$ by its tangent line at a guess $L_0$. The zero of that line is the next guess, $L_1=L_0-f(L_0)/f^{\\prime}(L_0)$. One step from $L_0=1$ gives'
     +'$$\\begin{aligned}f(1)&=0-2+2.0094\\\\&=0.0094\\\\L_1&=1-\\frac{f(1)}{f^{\\prime}(1)}\\\\&=1-\\frac{0.0094}{-1}\\\\&=1.0094\\end{aligned}$$'
     +'A second step changes $L$ by less than $10^{-3}$, so $L=1.009$. This load is about five times the first, yet the throughput is the same.<br>'
     +'<b>Check.</b> Put the second load back into the throughput:'
     +'$$\\begin{aligned}T(1.009)&=1.009\\,e^{-2.018}\\\\&=1.009\\times0.1329\\\\&=0.1341\\end{aligned}$$'
     +'This is the throughput of part (b).',
  err:'Using $T=Le^{-L}$, the slotted formula, for a pure channel. That gives $T=0.1637$ and overstates the useful rate by $22\\%$.',
  teach:'Close variant of the textbook ALOHA problem with new rates. Part (c) needs a numerical root, done here with one Newton step.',
  figSol:()=>{ const t = L => L*EXP(-2*L);
    const a = P.Axes(SZ({xr:[0, 2.5], yr:[0, 0.23], xlabel:'L', ylabel:'T', xstep:0.5, ystep:0.05}));
    a.hline(t(0.2), {color:C.muted, dash:'6 4', opacity:1});
    a.curve(t, {color:C.mid, width:2.6});
    a.point(0.2, t(0.2), {color:C.out, r:4.8}); a.note(0.2, t(0.2), 'L=0.2', {tex:true, color:C.out, dx:8, dy:22});
    a.point(1.009, t(1.009), {color:C.out, r:4.8}); a.note(1.009, t(1.009), 'L=1.009', {tex:true, color:C.out, dx:8, dy:-10});
    a.point(0.5, t(0.5), {color:C.mid, r:4}); a.note(0.5, t(0.5), '0.184', {tex:true, color:C.mid, anchor:'middle', dy:-12});
    a.note(2.45, t(0.2), 'T=0.134064', {tex:true, color:C.muted, anchor:'end', dy:-9});
    return panel(a.svg(), legend([['mid','$T=Le^{-2L}$']], 'tr')); } },

{ id:'D5-20', module:'M5', type:'access', src:'Goldsmith P14.5',
  stem:'A slotted ALOHA channel carries $800$ kbit/s in slots of $2.5$ ms, one packet per slot. Packets arrive as a Poisson process with an offered load of $L=0.6$ packets per slot.',
  parts:['Find the throughput $T$.',
         'Find the share of slots that are empty and the share that hold a collision.',
         'Find the throughput in bit/s.',
         'Find the load that gives the largest throughput, and how much more it carries.'],
  sol:'<b>Given.</b> Slotted ALOHA, $R=800$ kbit/s, slots of $2.5$ ms, $L=0.6$.<br>'
     +'<b>Find.</b> $T$, the shares of empty and collided slots, $T$ in bit/s and the best load.<br>'
     +'<b>Method.</b> The number of packets in a slot is Poisson with mean $L$. A slot is empty with probability $e^{-L}$ and carries one packet with probability $Le^{-L}$. Every other slot holds a collision.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}T&=L\\,e^{-L}\\\\&=0.6\\times0.5488\\\\&=0.3293\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> Empty slots: $e^{-0.6}=0.5488$. A collision needs two packets or more:'
     +'$$\\begin{aligned}1-e^{-L}(1+L)&=1-1.6\\times0.5488\\\\&=1-0.8781\\\\&=0.1219\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> A slot holds $800\\times10^{3}\\times2.5\\times10^{-3}=2000$ bits, so the channel carries $T\\,R=0.3293\\times800=263.4$ kbit/s.<br>'
     +'<b>Solution — (d).</b> $$\\frac{dT}{dL}=e^{-L}(1-L)=0\\;\\Rightarrow\\;L=1,\\qquad T_{\\max}=e^{-1}=0.3679$$'
     +'That is $0.3679/0.3293=1.117$ times the throughput of part (a), $11.7\\%$ more.<br>'
     +'<b>Check.</b> The three kinds of slot cover all slots: $0.5488+0.3293+0.1219=1.0000$.',
  err:'Raising the load past $L=1$ to carry more. At $L=2$ the throughput falls to $0.2707$, below the peak.',
  teach:'Close variant of the textbook ALOHA maximum problem, extended to the three kinds of slot.',
  figSol:()=>{ const a = P.Axes(SZ({xr:[0, 3], yr:[0, 1.05], xlabel:'L', ylabel:'\\text{share of slots}', xstep:0.5, ystep:0.2}));
    a.curve(L=>EXP(-L), {color:C.mid, width:2.4});
    a.curve(L=>L*EXP(-L), {color:C.out, width:2.6});
    a.curve(L=>1-EXP(-L)-L*EXP(-L), {color:C.err, width:2.4});
    a.vline(0.6, {color:C.muted, opacity:1});
    a.note(0.6, 0.97, 'L=0.6', {tex:true, color:C.muted, anchor:'start', dx:8});
    [[EXP(-0.6), '0.5488', C.mid, -10],[0.6*EXP(-0.6), '0.3293', C.out, 20],[1-1.6*EXP(-0.6), '0.1219', C.err, 20]].forEach(([y, l, col, dy])=>{
      a.point(0.6, y, {color:col, r:4.4}); a.note(0.6, y, l, {tex:true, color:col, dx:9, dy}); });
    return panel(a.svg(), legend([['mid','empty, $e^{-L}$'],['out','success, $Le^{-L}$'],['err','collision']], 'tr')); } }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M5 = [

{ id:'m5-drill', module:'M5', nav:'Chapter 5 · practice questions',
  title:'Chapter 5 — practice questions',
  objective:'Twenty open-ended questions with worked solutions on the processing gain, the RAKE receiver, frequency hopping, CDMA users and the sharing of a band.',
  keywords:'practice questions chapter 5 spread spectrum processing gain jammer despreading chip rate rake m-sequence autocorrelation frequency hopping slow fast hit probability bluetooth cdma users near far power control walsh fdma tdma frame aloha throughput',
  steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 5 · Practice D5-01 … D5-20'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. The processing gain is a power ratio, so in dB it is $10\\log_{10}G$. Against interference only, use $Q(\\sqrt{\\text{SIR}})$. A user does not interfere with itself, so count $K-1$ interferers.'},
  {t:'rule', short:true},
  {t:'drill', module:'M5'}
]}

];
})();
