/* ==========================================================================
   Practice questions — Module 4.

   Twenty questions in examination form on intersymbol interference and the
   symbol time rule, zero-forcing and MMSE equalizers, OFDM numerology and
   the LTE and 5G NR grids. Each one is a statement and three or four
   lettered parts, and each worked solution ends in a figure that shows the
   answer. The worked solution is hidden until the reader asks for it.

   The shapes come from the end-of-chapter problems of Goldsmith, Wireless
   Communications (2005), Chapters 11 and 12, or are new variants of them
   where the textbook has no matching problem (the LTE and NR questions).
   Every statement is written anew and every number set is new; `src` names
   the problem the shape follows and renders only in the full (unpublished) copy.
   Every number a solution states is re-derived by an independent route in
   verify/drills_m4.py.
   ========================================================================== */
(function(){
const P = PLOT, C = P.COL;
const LOG = Math.log10, PI = Math.PI, SQ = Math.sqrt;

/* ---- figure helpers ------------------------------------------------------
   Every figure below is a function called when its solution is drawn, so it
   takes the palette in force. A legend is a card inside the plot it keys. */
const mdL = l => (typeof RENDER !== 'undefined' ? RENDER.md : window.renderInline)(l);
const legend = (items, at) => `<div class="legend in-plot lg-at-${at||'tr'}">${items.map(([c,l,d])=>
  `<i class="lg-${c}${d==='dot'?' lg-dot':d?' lg-dash':''}">${mdL(l)}</i>`).join('')}</div>`;
const panel = (svg, lg) => `<div style="position:relative">${svg}${lg||''}</div>`;
const SZ = o => Object.assign({w:700, h:300, pad:{l:64,r:26,t:26,b:44}, zeroAxes:false}, o);
const gauss = (x, s) => Math.exp(-x*x/(2*s*s))/(s*SQ(2*PI));
const sinc = x => Math.abs(x) < 1e-12 ? 1 : Math.sin(PI*x)/(PI*x);

/* Axes drawn with both coordinates shifted by xo and yo, so neither zero line
   falls inside the frame: the tick numbers then sit on the frame and never on
   a zero line that the data cross. Ticks are given and labelled in data units;
   a.X and a.Y map a data value to the drawn one. */
function oAx(o){
  const xo = o.xo || 0, yo = o.yo || 0, xf = o.xf || (u => P.fmt(u, 3)), yf = o.yf || (u => P.fmt(u, 3));
  const a = P.Axes(SZ(Object.assign({}, o, {xr:[o.xr[0]+xo, o.xr[1]+xo], yr:[o.yr[0]+yo, o.yr[1]+yo],
    xticksOverride:(o.xt||[]).map(v => v+xo), xtickfmt:v => xf(+(v-xo).toFixed(9)),
    yticksOverride:(o.yt||[]).map(v => v+yo), ytickfmt:v => yf(+(v-yo).toFixed(9))})));
  a.X = v => v+xo; a.Y = v => v+yo;
  return a;
}
/* a filled bar between two data values, drawn under the axes */
const bar = (a, x0, x1, y0, y1, col, op) => a.under(`<rect x="${a.sx(a.X(x0)).toFixed(1)}" y="${a.sy(a.Y(Math.max(y0,y1))).toFixed(1)}"
  width="${(a.sx(a.X(x1))-a.sx(a.X(x0))).toFixed(1)}" height="${Math.abs(a.sy(a.Y(y0))-a.sy(a.Y(y1))).toFixed(1)}" fill="${col}" opacity="${op==null?1:op}" rx="2"/>`);
/* discrete-time stems on shifted axes, with the zero line drawn as a guide */
function stems(a, pts, col, dx){
  pts.forEach(([n, v]) => { a.poly([[a.X(n+(dx||0)), a.Y(0)], [a.X(n+(dx||0)), a.Y(v)]], {color:col, width:2.2});
    a.point(a.X(n+(dx||0)), a.Y(v), {color:col, r:4.2}); });
}
const zline = (a, x0, x1) => a.poly([[a.X(x0), a.Y(0)], [a.X(x1), a.Y(0)]], {color:C.muted, width:1.2});

/* The sample values of BPSK for each pattern of the interfering symbols, with
   the interference-free value dashed and the worst pattern in red. */
function figSamples(vals, labs, o){
  o = o || {};
  const top = Math.max(...vals) + 0.45;
  const a = oAx({xr:[0, vals.length], yr:[0, top], xo:1, xlabel:o.xlabel || '(a_{n-1},a_{n-2})', ylabel:'y',
    xt:vals.map((v, i) => i+0.5), xf:u => labs[Math.round(u-0.5)], yt:[0, 0.5, 1, 1.5, 2].filter(v => v < top)});
  a.hline(a.Y(1), {color:C.in, dash:'6 4', opacity:1});
  const lo = Math.min(...vals);
  vals.forEach((v, i) => { bar(a, 0.18+i, 0.82+i, 0, v, v === lo ? C.err : C.out, 0.85);
    a.note(a.X(0.5+i), a.Y(v), P.fmt(v, 2), {tex:true, anchor:'middle', color:C.ink, fs:14, dy:-10}); });
  return panel(a.svg(), legend([['in','no ISI, $y=1$',1],['err','worst pattern']], o.lgAt || 'tr'));
}

/* Channel taps as stems, all of one colour. */
function figChannel(h, o){
  o = o || {};
  const lo = Math.min(0, ...h), hi = Math.max(...h);
  const a = oAx({h:240, xr:[-0.6, h.length-0.4], yr:[lo-0.35, hi+0.3], xo:1, yo:1, xlabel:o.xlabel || 'k', ylabel:o.ylabel || 'h_k',
    xt:h.map((v, i) => i), yt:o.yt || [0, 0.5, 1]});
  zline(a, -0.6, h.length-0.4);
  stems(a, h.map((v, i) => [i, v]), C.h);
  h.forEach((v, i) => a.note(a.X(i+0.12), a.Y(v), P.fmt(v, 2), {tex:true, color:C.h, anchor:'start', dy:v < 0 ? 16 : -6}));
  return a.svg();
}

/* Gaussian densities of the decision sample, one for each ISI pattern and each
   weighted by its probability, with the error tails below the threshold. */
function figBells(ys, s, o){
  o = o || {};
  const w = 1/ys.length, pk = Math.max(...ys.map(() => gauss(0, s)*w));
  const a = oAx({xr:[-0.7, 2.3], yr:[0, 1.3*pk], xo:1, xlabel:'y', ylabel:'\\text{density}', xt:[-0.5, 0, 0.5, 1, 1.5, 2], yt:[]});
  ys.forEach(y => { a.area(x => gauss(x-1-y, s)*w, a.X(-0.7), a.X(0), {color:C.dec.err});
    a.curve(x => gauss(x-1-y, s)*w, {color:y === Math.min(...ys) ? C.err : C.out, width:2.3}); });
  a.vline(a.X(0), {color:C.err, dash:'6 4', opacity:1});
  a.note(a.X(-0.05), 1.2*pk, '\\text{threshold}', {tex:true, color:C.err, anchor:'end'});
  if(o.label) a.note(a.X(1.25), 1.2*pk, o.label, {tex:true, color:C.ink, anchor:'start'});
  return a.svg();
}

/* A log-scale bar for each receiver: the height is log10 of the rate. */
function figLogBars(items, o){
  o = o || {};
  const a = oAx({xr:[0, items.length], yr:[-6, 0], xo:1, yo:7, xlabel:o.xlabel || '\\text{receiver}', ylabel:o.ylabel || 'P_b',
    xt:items.map((v, i) => i+0.5), xf:u => items[Math.round(u-0.5)][0], yt:[-6,-5,-4,-3,-2,-1,0], yf:() => ''});
  [-6,-4,-2].forEach(v => a.note(a.X(0), a.Y(v), '10^{'+v+'}', {tex:true, color:C.muted, anchor:'end', dx:-10, dy:2}));
  items.forEach(([, v, col, t], i) => { bar(a, 0.22+i, 0.78+i, -6, LOG(v), col, 0.85);
    a.note(a.X(0.5+i), a.Y(LOG(v)), t, {tex:true, anchor:'middle', color:C.ink, fs:14, dy:-10}); });
  return a.svg();
}

/* Plain vertical bars on a linear axis that starts at zero. */
function figBars(items, o){
  const a = oAx(Object.assign({xo:1, xr:[0, items.length], xt:items.map((v, i) => i+0.5), xf:u => items[Math.round(u-0.5)][0]}, o));
  items.forEach(([, v, col, t, side], i) => { bar(a, 0.2+i, 0.8+i, o.yr[0], v, col, 0.85);
    a.note(a.X(side ? 0.84+i : 0.5+i), a.Y(v), t, {tex:true, anchor:side ? 'start' : 'middle', color:C.ink, fs:14, dy:side ? 4 : -10}); });
  return a;
}

/* One OFDM slot to scale: prefix in green, useful part in blue. */
function slotRow(a, y0, y1, cps, T, tmax){
  let x = 0; const m = v => tmax == null ? v : Math.min(v, tmax);
  cps.forEach(cp => { if(x < m(x+cp)) bar(a, x, m(x+cp), y0, y1, C.out, 0.85); if(m(x+cp) < m(x+cp+T)) bar(a, m(x+cp), m(x+cp+T), y0, y1, C.in, 0.7); x += cp+T; });
  return x;
}

/* ======================================================================
   The question types.
   ====================================================================== */
CONTENT.DRILLTYPES.M4 = [
  { k:'isi', name:'ISI from a sampled channel and the symbol time rule',
    asks:'The taps of a sampled channel, or a delay spread and a symbol rate, are given. Find the samples for each symbol pattern, the eye opening, the ISI power, the error rate or the largest symbol rate.',
    method:['Write the sample as $y[n]=h_D\\,a_n+\\sum_{k\\ne D}h_k\\,a_{n-k+D}$ and list it for every pattern of the interfering symbols.',
            'The eye opening is $h_D-\\sum_{k\\ne D}|h_k|$. The ISI power, as a share of the signal, is $\\sum_{k\\ne D}h_k^2/h_D^2$.',
            'ISI is small when $T_s\\ge10\\,\\sigma_\\tau$. The echoes span $\\lceil\\tau_{\\max}/T_s\\rceil$ symbol intervals.'],
    go:'m4-sum' },

  { k:'zf', name:'The zero-forcing equalizer',
    asks:'A short channel, or a channel gain in frequency bands, is given. Find the zero-forcing taps, the combined response, the leftover ISI and the noise power gain.',
    method:['For $H(z)=1+a\\,z^{-1}$ with $|a|<1$, the inverse is the geometric series with taps $g_i=(-a)^i$.',
            'For a filter of fixed length, solve the least-squares equations $(HH^{T})g=He_D$. Check the combined response $c=g*h$.',
            'The noise power gain is $\\sum_i g_i^2$, the average of $1/|H(\\omega)|^2$ over the band.'],
    go:'m4-zf-b' },

  { k:'mmse', name:'The MMSE equalizer against zero-forcing',
    asks:'A one- or two-tap channel and an SNR are given. Find the MMSE taps, the mean-square error and the bit error rate, and compare them with zero-forcing.',
    method:['The noise variance per sample is $\\sigma^2=1/(2\\,\\text{SNR})$. Solve $(HH^{T}+\\sigma^2I)g=He_D$.',
            'The mean-square error is $J=\\sum_k(c_k-\\delta[k-D])^2+\\sigma^2\\sum_i g_i^2$. At the optimum it equals $1-g^{T}He_D$.',
            'For the error rate, average $Q(y/\\sigma_o)$ over the patterns of the interfering symbols, with $\\sigma_o^2=\\sigma^2\\sum_i g_i^2$.'],
    go:'m4-mmse-b' },

  { k:'ofdm', name:'OFDM numerology and the cyclic prefix',
    asks:'A bandwidth, a delay spread, an FFT size or a channel is given. Find the number of subcarriers, the spacing, the symbol time, the prefix and its overhead, the data rate or the gain of each subcarrier.',
    method:['Choose $N$ from $N\\,T_s\\ge10\\,\\sigma_\\tau$. Then $\\Delta f=B/N$ and $T=1/\\Delta f$.',
            'The prefix must cover the last echo: $T_{cp}\\ge\\tau_{\\max}$, or $\\mu\\ge L-1$ samples. Its overhead is $T_{cp}/(T+T_{cp})$.',
            'The rate counts only the data subcarriers: bits per symbol over $T+T_{cp}$. Each subcarrier sees one gain $H[k]=\\sum_m h_me^{-j2\\pi km/N}$.'],
    go:'m4-ex-wifi' },

  { k:'lte', name:'The LTE and 5G NR grids',
    asks:'A carrier, a number of resource blocks, an echo length or a Doppler shift is given. Find the subcarriers, the FFT size, the prefix, the slot timing, the data rate or the best NR spacing.',
    method:['A resource block is $12$ subcarriers of $15$ kHz for one $0.5$ ms slot. The FFT size is the next power of two above the used subcarriers.',
            'Times are counted in $T_u=1/30.72$ MHz: $T=2048\\,T_u$, and the normal prefix is $144\\,T_u$, or $160\\,T_u$ for the first symbol of a slot.',
            'In NR, $\\Delta f=15\\times2^{\\mu}$ kHz and $T_{cp}=144\\,T_u/2^{\\mu}$. The prefix must cover the echoes, and $\\delta=f_D/\\Delta f$ must keep the leakage small.'],
    go:'m4-ex-lte' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. ISI from a sampled channel and the symbol time rule ---------- */

{ id:'D4-01', module:'M4', type:'isi', src:'Goldsmith P11.2',
  stem:'A BPSK link sends independent, equally likely symbols $a_n=\\pm1$ over a channel with three symbol-spaced taps $h=(h_0,h_1,h_2)=(1,\\,-0.5,\\,0.2)$. The main tap is $h_0$.',
  parts:['Take $a_n=+1$. List the noise-free sample $y[n]=h_0a_n+h_1a_{n-1}+h_2a_{n-2}$ for the four patterns of $(a_{n-1},a_{n-2})$.',
         'Which pattern gives the smallest sample? Find the eye opening relative to the main tap.',
         'Treat the ISI as noise. Find the ratio $\\kappa$ of the ISI power to the signal power, and the ceiling on the SINR in dB.',
         'Find the SINR in dB when the SNR is $15$ dB.'],
  figure:()=>figChannel([1, -0.5, 0.2], {yt:[-0.5, 0, 0.5, 1]}),
  sol:'<b>Given.</b> $h=(1,\\,-0.5,\\,0.2)$, $a_n=\\pm1$ independent and equally likely, main tap $h_0$; SNR $15$ dB in (d).<br>'
     +'<b>Find.</b> The four samples, the worst pattern, the eye opening, $\\kappa$, the SINR ceiling and the SINR at $15$ dB.<br>'
     +'<b>Method.</b> Each sample is the symbol times the main tap plus two ISI terms. With $a_i=\\pm1$ each ISI term is $\\pm|h_k|$, so the four patterns cover every case. The symbols are independent with unit power, so the ISI power is the sum of the squared echo taps.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}(+1,+1):\\;y&=1-0.5+0.2=0.7\\\\(+1,-1):\\;y&=1-0.5-0.2=0.3\\\\(-1,+1):\\;y&=1+0.5+0.2=1.7\\\\(-1,-1):\\;y&=1+0.5-0.2=1.3\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The smallest sample is $0.3$, for $a_{n-1}=+1$ and $a_{n-2}=-1$. Each interfering symbol then opposes its tap: $h_1<0$ meets $+1$ and $h_2>0$ meets $-1$.'
     +'$$\\text{opening}=h_0-|h_1|-|h_2|=1-0.5-0.2=0.3$$'
     +'Relative to the main tap $h_0=1$ the opening is also $0.3$. The eye is open.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\kappa&=\\frac{h_1^2+h_2^2}{h_0^2}\\\\&=\\frac{0.25+0.04}{1}\\\\&=0.29\\end{aligned}$$'
     +'As $P_r\\to\\infty$ the SINR tends to $1/\\kappa=3.45$, that is $10\\log_{10}3.45=5.4$ dB.<br>'
     +'<b>Solution — (d).</b> The SNR is $10^{1.5}=31.6$. Divide the numerator and the denominator of $P_r/(N_0B+\\kappa P_r)$ by $P_r$:'
     +'$$\\begin{aligned}\\text{SINR}&=\\frac{1}{1/\\text{SNR}+\\kappa}\\\\&=\\frac{1}{0.0316+0.29}\\\\&=3.11\\end{aligned}$$'
     +'That is $10\\log_{10}3.11=4.9$ dB, already close to the ceiling of $5.4$ dB.<br>'
     +'<b>Check.</b> The ISI terms $y-1$ of the four patterns are $-0.3$, $-0.7$, $0.7$ and $0.3$. Their mean square is $(0.09+0.49+0.49+0.09)/4=0.29$, which is $\\kappa$.',
  err:'Adding the taps with their signs, $1-0.5+0.2=0.7$, for the worst case. The worst pattern makes every ISI term negative, so the opening is $0.3$, not $0.7$.',
  teach:'Close variant of the textbook ISI-power shape, moved to a sampled channel. Part (d) shows that $15$ dB of SNR leaves the SINR within $0.5$ dB of its ceiling.',
  figSol:()=>figSamples([0.7, 0.3, 1.7, 1.3], ['++','+-','-+','--'], {lgAt:'tl-axis'}) },

{ id:'D4-02', module:'M4', type:'isi', src:'Goldsmith P11.2',
  stem:'A rural macrocell has an RMS delay spread $\\sigma_\\tau=8\\;\\mu$s, and its last noticeable echo arrives $\\tau_{\\max}=25\\;\\mu$s after the first path. Single-carrier links are judged by the symbol time rule $T_s\\ge10\\,\\sigma_\\tau$.',
  parts:['Find the largest symbol rate for which ISI is small.',
         'A link sends $2$ Msymbol/s. Find $T_s/\\sigma_\\tau$ and say how heavy the ISI is.',
         'How many symbol intervals do the echoes of the $2$ Msymbol/s link span?',
         'The same $2$ Msymbol/s are split over $N$ subcarriers. Find the smallest power of two $N$ that meets the rule on each subcarrier.'],
  sol:'<b>Given.</b> $\\sigma_\\tau=8\\;\\mu$s, $\\tau_{\\max}=25\\;\\mu$s, the rule $T_s\\ge10\\,\\sigma_\\tau$, a link at $R_s=2$ Msymbol/s.<br>'
     +'<b>Find.</b> The largest $R_s$, the ratio $T_s/\\sigma_\\tau$, the echo span and the number of subcarriers $N$.<br>'
     +'<b>Method.</b> The rule compares the symbol time with the delay spread. The echo span compares it with the last echo, and it is rounded up because a partial symbol still overlaps. A subcarrier symbol lasts $N\\,T_s$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}T_s&\\ge10\\times8\\;\\mu\\text{s}=80\\;\\mu\\text{s}\\\\R_s&=\\frac{1}{T_s}\\\\&\\le\\frac{1}{80\\times10^{-6}\\;\\text{s}}\\\\&=12.5\\;\\text{ksymbol/s}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $T_s=1/(2\\times10^{6})\\;\\text{s}=0.5\\;\\mu$s.'
     +'$$\\frac{T_s}{\\sigma_\\tau}=\\frac{0.5}{8}=0.0625$$'
     +'The ratio is far below $1$, so the ISI is heavy: one delay spread covers $16$ symbols.<br>'
     +'<b>Solution — (c).</b> $$\\Big\\lceil\\frac{\\tau_{\\max}}{T_s}\\Big\\rceil=\\Big\\lceil\\frac{25}{0.5}\\Big\\rceil=50$$'
     +'Each sample carries ISI from up to $50$ earlier symbols. An equalizer would have to cover this memory of $50$ symbols.<br>'
     +'<b>Solution — (d).</b> $$\\begin{aligned}N\\,T_s&\\ge10\\,\\sigma_\\tau\\\\N&\\ge\\frac{80\\;\\mu\\text{s}}{0.5\\;\\mu\\text{s}}=160\\end{aligned}$$'
     +'The next power of two is $N=256$, with a subcarrier symbol of $T_N=256\\times0.5\\;\\mu\\text{s}=128\\;\\mu$s.<br>'
     +'<b>Check.</b> $T_N/\\sigma_\\tau=128/8=16$, which meets the rule. The power of two below, $N=128$, gives $64/8=8$, which does not.',
  err:'Using $\\tau_{\\max}$ in the symbol time rule, $T_s\\ge10\\times25\\;\\mu$s. That allows only $4$ ksymbol/s, about a third of the rate the rule permits.',
  teach:'Close variant of the textbook shape on the largest rate without ISI. Part (d) links the rule to multicarrier, the subject of the second half of the chapter.',
  figSol:()=>{ const s = 8e-6, OFF = 3;
    const a = oAx({xr:[3, 7], yr:[-2.3, 2.6], yo:OFF, xlabel:'R_s\\;(\\text{symbol/s})', ylabel:'T_s/\\sigma_\\tau',
      xt:[3,4,5,6,7], xunit:'10', xf:u => '10^{'+u+'}', yt:[-2,-1,0,1,2], yf:u => String(Math.pow(10, u))});
    a.curve(x => OFF - LOG(Math.pow(10, x)*s), {color:C.mid, width:2.6});
    a.hline(a.Y(1), {color:C.out, dash:'6 4', opacity:1}); a.hline(a.Y(0), {color:C.err, dash:'6 4', opacity:1});
    a.note(6.05, a.Y(1), '\\text{rule: }10', {tex:true, color:C.out, dy:-9}); a.note(6.05, a.Y(0), '\\text{heavy ISI below }1', {tex:true, color:C.err, dy:20});
    a.point(LOG(12500), a.Y(1), {color:C.out}); a.note(LOG(12500)+0.06, a.Y(1), '12.5\\;\\text{ksymbol/s}', {tex:true, color:C.out, dy:-9});
    a.point(LOG(2e6), a.Y(LOG(0.0625)), {color:C.err}); a.note(LOG(2e6)-0.06, a.Y(LOG(0.0625)), '0.0625', {tex:true, color:C.err, anchor:'end', dy:16});
    return panel(a.svg(), legend([['mid','$T_s/\\sigma_\\tau$ for $\\sigma_\\tau=8\\;\\mu\\text{s}$']], 'tr')); } },

{ id:'D4-03', module:'M4', type:'isi', src:'Goldsmith P11.2',
  stem:'Independent, equally likely BPSK symbols $a_n=\\pm1$ pass through a channel with taps $(0.3,\\,1,\\,0.4)$, and no equalizer is used. The main tap is the middle one. The noise-free sample that decides $a_n$ is $y_0=a_n+0.3\\,a_{n+1}+0.4\\,a_{n-1}$, and the receiver sees $y=y_0+\\nu$. The noise $\\nu$ is Gaussian with standard deviation $\\sigma=0.25$.',
  parts:['Find the eye opening and say whether the eye is open.',
         'Take $a_n=+1$. List the four values of $y_0$ for the patterns of $(a_{n+1},a_{n-1})$.',
         'Find the bit error rate $P_b$ as the average of the four conditional error probabilities.',
         'Compare $P_b$ with the error rate of a link with no ISI and the same noise.'],
  figure:()=>figChannel([0.3, 1, 0.4], {yt:[0, 0.5, 1]}),
  sol:'<b>Given.</b> Taps $(0.3,\\,1,\\,0.4)$ with the main tap $1$ in the middle, independent equally likely BPSK, $y=y_0+\\nu$, $\\sigma=0.25$, no equalizer.<br>'
     +'<b>Find.</b> The eye opening, the four values of $y_0$, $P_b$, and $P_b$ without ISI.<br>'
     +'<b>Method.</b> For a fixed pattern of the two neighbours, $y$ is the constant $y_0$ plus Gaussian noise, so its error probability is one $Q$ value. Here $Q(x)$ is the Gaussian tail $\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}dt$. The four patterns are equally likely, so $P_b$ is the mean of the four.<br>'
     +'<b>Solution — (a).</b> $$\\text{opening}=1-0.3-0.4=0.3>0$$ The eye is open, so no symbol pattern causes an error without noise.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}(+1,+1):\\;y_0&=1+0.3+0.4=1.7\\\\(+1,-1):\\;y_0&=1+0.3-0.4=0.9\\\\(-1,+1):\\;y_0&=1-0.3+0.4=1.1\\\\(-1,-1):\\;y_0&=1-0.3-0.4=0.3\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> With $a_n=+1$ an error needs $y<0$, that is $\\nu<-y_0$. By symmetry this has probability $P_e=Q(y_0/\\sigma)$, and the arguments are $1.7/0.25$, $0.9/0.25$, $1.1/0.25$ and $0.3/0.25$.'
     +'$$\\begin{aligned}P_b&=\\tfrac14\\big[Q(6.8)+Q(3.6)+Q(4.4)+Q(1.2)\\big]\\\\&=\\tfrac14\\big[5\\times10^{-12}+1.59\\times10^{-4}+5.4\\times10^{-6}+0.1151\\big]\\\\&=0.0288\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> With no ISI every $y_0$ is $1$, and $P_b=Q(1/0.25)$, which is $Q(4)$, or $3.2\\times10^{-5}$. The ISI raises the error rate about $900$ times.<br>'
     +'<b>Check.</b> The worst pattern alone gives $Q(1.2)/4=0.1151/4=0.0288$. So the pattern that nearly closes the eye carries almost all of $P_b$.',
  err:'Using only the main tap in the $Q$ function. That ignores the ISI and gives $3.2\\times10^{-5}$ instead of $0.0288$.',
  teach:'Creative variant of the textbook ISI shape, with a precursor tap. It practises the average over patterns of the error-rate scene.',
  figSol:()=>figBells([1.7, 0.9, 1.1, 0.3], 0.25, {label:'P_b=0.0288'}) },

{ id:'D4-04', module:'M4', type:'isi', src:'Goldsmith P11.15',
  stem:'A single-carrier link at $900$ MHz sends $400$ ksymbol/s. Its adaptive equalizer needs $500$ training symbols to converge. It must retrain every fifth of a coherence time, $0.2\\,T_c$, with $T_c\\approx1/f_D$. Training and data use the same symbol rate.',
  parts:['How long does one training run take?',
         'Find the largest Doppler shift $f_D$ for which a training run fits in $0.2\\,T_c$.',
         'Find the largest speed of the handset in km/h.',
         'A faster algorithm converges in $40$ symbols. Repeat parts (a) to (c).'],
  sol:'<b>Given.</b> $f_c=900$ MHz, $R_s=400$ ksymbol/s, $500$ training symbols, retraining every $0.2\\,T_c$, $T_c\\approx1/f_D$; then $40$ symbols.<br>'
     +'<b>Find.</b> The training time, the largest $f_D$ and the largest speed, for both algorithms.<br>'
     +'<b>Method.</b> The equalizer taps are valid only while the channel stays about the same. So training must end well inside the coherence time. The Doppler shift then sets a speed through $f_D=v/\\lambda$.<br>'
     +'<b>Solution — (a).</b> $$T_{\\text{train}}=\\frac{500}{400\\times10^{3}\\;\\text{symbol/s}}=1.25\\;\\text{ms}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}T_{\\text{train}}&\\le0.2\\,T_c=\\frac{0.2}{f_D}\\\\f_D&\\le\\frac{0.2}{1.25\\times10^{-3}\\;\\text{s}}=160\\;\\text{Hz}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The wavelength is $\\lambda=(3\\times10^{8})/(9\\times10^{8})=1/3$ m. Keep it as the fraction $1/3$.'
     +'$$\\begin{aligned}v&=f_D\\,\\lambda\\\\&=160\\times\\tfrac13\\\\&=53.33\\;\\text{m/s}\\\\&=53.33\\times3.6\\;\\text{km/h}\\\\&=192\\;\\text{km/h}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> $$\\begin{aligned}T_{\\text{train}}&=\\frac{40}{400\\times10^{3}\\;\\text{symbol/s}}=0.1\\;\\text{ms}\\\\f_D&\\le\\frac{0.2}{0.1\\times10^{-3}\\;\\text{s}}=2000\\;\\text{Hz}\\\\v&\\le2000\\times\\tfrac13=666.7\\;\\text{m/s}\\\\v&\\le666.7\\times3.6=2400\\;\\text{km/h}\\end{aligned}$$'
     +'The fast algorithm puts no practical limit on the speed.<br>'
     +'<b>Check.</b> At $192$ km/h, $v=192/3.6=53.33$ m/s and $f_D=53.33\\times3=160$ Hz. Then $T_c=1/(160\\;\\text{Hz})=6.25$ ms, and a fifth of it is $1.25$ ms, the training time.',
  err:'Requiring $T_{\\text{train}}\\le T_c$ instead of $0.2\\,T_c$. That allows $800$ Hz and $960$ km/h, five times the true limit.',
  teach:'Close variant of the textbook retraining problem with one equalizer at a time and a tighter retraining interval. It links the training scene to the coherence time of Chapter 2.',
  figSol:()=>{ const lam = 1/3;
    const a = oAx({xr:[40, 420], yr:[0, 7.5], xlabel:'v\\;(\\text{km/h})', ylabel:'0.2\\,T_c\\;(\\text{ms})', xt:[100,200,300,400], yt:[0,2,4,6]});
    a.curve(v => 0.2e3*lam/(v/3.6), {color:C.mid, width:2.6});
    a.hline(1.25, {color:C.err, dash:'6 4', opacity:1}); a.note(300, 1.25, 'T_{\\text{train}}=1.25\\;\\text{ms}', {tex:true, color:C.err, dy:-9});
    a.vline(192, {color:C.out, opacity:1}); a.point(192, 1.25, {color:C.out}); a.note(186, 7.5, 'v_{\\max}=192\\;\\text{km/h}', {tex:true, color:C.out, anchor:'end', dy:22});
    return panel(a.svg(), legend([['mid','$0.2\\,T_c$ at $900$ MHz']], 'tr')); } },

/* ---- B. The zero-forcing equalizer ------------------------------------ */

{ id:'D4-05', module:'M4', type:'zf', src:'Goldsmith P11.12',
  stem:'A channel has two symbol-spaced taps, $H(z)=1+0.4z^{-1}$. A zero-forcing equalizer is built from the series expansion of $1/H(z)$.',
  parts:['Expand $G(z)=1/H(z)$ and give its first four taps. Say why the series converges.',
         'Keep the first three taps. Find the combined response $c=g*h$ and the eye opening relative to the decision tap.',
         'Find the noise power gain $\\sum_i g_i^2$ of the three-tap filter and of the infinite filter.',
         'Compare the eye opening of part (b) with the opening without an equalizer.'],
  sol:'<b>Given.</b> $h=(1,\\,0.4)$, zero-forcing by the series for $1/H(z)$, three taps kept.<br>'
     +'<b>Find.</b> The taps $g_i$, the combined response $c$, the eye opening and the noise power gain.<br>'
     +'<b>Method.</b> $1/(1+x)$ is a geometric series in $-x$, so the inverse filter has the taps $(-0.4)^i$. Truncating it leaves one tap of ISI, which the convolution shows.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}G(z)&=\\frac{1}{1+0.4z^{-1}}\\\\&=1-0.4z^{-1}+0.16z^{-2}-0.064z^{-3}+\\cdots\\end{aligned}$$'
     +'The ratio of the series is $-0.4z^{-1}$. On the unit circle $|z|=1$, so it has size $0.4<1$ and the series converges.<br>'
     +'<b>Solution — (b).</b> $g=(1,\\,-0.4,\\,0.16)$. Each output tap is $c_k=g_k+0.4\\,g_{k-1}$:'
     +'$$\\begin{aligned}c_0&=1\\\\c_1&=-0.4+0.4\\times1=0\\\\c_2&=0.16+0.4\\times(-0.4)=0\\\\c_3&=0.4\\times0.16=0.064\\end{aligned}$$'
     +'The opening is $1-0.064=0.936$ of the decision tap $c_0=1$.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\sum_{i=0}^{2}g_i^2&=1+0.16+0.0256=1.1856\\\\\\sum_{i=0}^{\\infty}0.16^{\\,i}&=\\frac{1}{1-0.16}=1.190\\end{aligned}$$'
     +'The three taps raise the noise power by $10\\log_{10}1.1856=0.74$ dB, and the infinite filter by $10\\log_{10}1.190=0.76$ dB. Three taps already carry almost all of the noise gain.<br>'
     +'<b>Solution — (d).</b> Without an equalizer the opening is $1-0.4=0.6$. The three taps raise it to $0.936$ at a noise cost of $0.74$ dB.<br>'
     +'<b>Check.</b> With $x=0.4z^{-1}$, $(1+x)(1-x+x^2)=1+x^3$. So $c(z)=1+0.064z^{-3}$, as part (b) found.',
  err:'Expanding with the ratio $+0.4z^{-1}$, which gives the taps $1,\\,0.4,\\,0.16$. Then the first echo doubles to $c_1=0.8$ instead of vanishing, and the filter also leaves $c_2=0.32$ and $c_3=0.064$.',
  teach:'Close variant of the textbook two-tap ZF approximation. Part (c) shows how fast the noise gain of a short channel converges.',
  figSol:()=>{ const g = [1, -0.4, 0.16], c = [1, 0, 0, 0.064];
    const a = oAx({xr:[-0.6, 3.6], yr:[-0.6, 1.25], xo:1, yo:1, xlabel:'k', ylabel:'\\text{tap}', xt:[0,1,2,3], yt:[-0.5,0,0.5,1]});
    zline(a, -0.6, 3.6); stems(a, g.map((v, i) => [i, v]), C.h, -0.12); stems(a, c.map((v, i) => [i, v]), C.out, 0.12);
    a.note(a.X(3.2), a.Y(0.064), 'c_3=0.064', {tex:true, color:C.out, anchor:'end', dy:-12});
    return panel(a.svg(), legend([['h','$g_i$, three taps'],['out','$c_k=(g*h)_k$']], 'tr')); } },

{ id:'D4-06', module:'M4', type:'zf', src:'Goldsmith P11.13, P11.3',
  stem:'A baseband channel has a real, positive frequency response that is the same for positive and negative frequencies. It is $H(f)=1$ for $|f|<5$ kHz, $0.8$ for $5\\le|f|<10$ kHz and $0.4$ for $10\\le|f|<15$ kHz. The transmitted signal fills $|f|<15$ kHz with a flat density $S_0$. The noise is white with two-sided density $N_0/2=4\\times10^{-10}$ W/Hz.',
  parts:['Find the zero-forcing equalizer $G(f)$ in each band, in linear units and in dB.',
         'Find the noise power in $|f|<15$ kHz at the input and at the output of the equalizer.',
         'Find the ratio of the SNR after the equalizer to the SNR before it, in dB.'],
  figure:()=>{ const a = oAx({h:240, xr:[0, 16], yr:[0, 1.25], xlabel:'f\\;(\\text{kHz})', ylabel:'H(f)', xt:[0,5,10,15], yt:[0,0.4,0.8,1]});
    a.poly([[0,1],[5,1],[5,0.8],[10,0.8],[10,0.4],[15,0.4],[15,0]], {color:C.h, width:2.6}); return a.svg(); },
  sol:'<b>Given.</b> $H=1$, $0.8$ and $0.4$ in three bands $5$ kHz wide on each side of zero, real and positive.<br>A flat transmitted density $S_0$ over $|f|<15$ kHz; $N_0/2=4\\times10^{-10}$ W/Hz.<br>'
     +'<b>Find.</b> $G(f)$, the noise power before and after the equalizer, and the change in SNR.<br>'
     +'<b>Method.</b> Zero-forcing divides by the channel: $G=1/H$, which is real and positive here because $H$ is. The noise density is multiplied by $|G|^2$. Each band is flat, so its power is the density times its width, counted on both sides of zero.<br>'
     +'<b>Solution — (a).</b> $G=1/H$ is $1$ ($0$ dB), $1.25$ ($20\\log_{10}1.25=1.94$ dB) and $2.5$ ($20\\log_{10}2.5=7.96$ dB) in the three bands.<br>'
     +'<b>Solution — (b).</b> At the input the density is flat over a width of $2\\times15$ kHz:'
     +'$$N_{\\text{in}}=\\frac{N_0}{2}\\times3\\times10^{4}=1.2\\times10^{-5}\\;\\text{W}$$'
     +'At the output each band of width $2\\times5$ kHz has its own $|G|^2$, namely $1$, $1.5625$ and $6.25$:'
     +'$$\\begin{aligned}N_{\\text{out}}&=\\frac{N_0}{2}\\times10^{4}\\times(1+1.5625+6.25)\\\\&=4\\times10^{-10}\\times10^{4}\\times8.8125\\\\&=3.525\\times10^{-5}\\;\\text{W}\\end{aligned}$$'
     +'The noise grows $8.8125/3=2.9375$ times, that is $10\\log_{10}2.9375=4.7$ dB.<br>'
     +'<b>Solution — (c).</b> Before the equalizer the received signal power is $S_0\\times10^{4}\\times(1+0.64+0.16)=18\\,000\\,S_0$. After it the channel is undone, so the power is $30\\,000\\,S_0$.'
     +'$$\\begin{aligned}\\frac{\\text{SNR}_{\\text{out}}}{\\text{SNR}_{\\text{in}}}&=\\frac{30\\,000\\,S_0/(3.525\\times10^{-5})}{18\\,000\\,S_0/(1.2\\times10^{-5})}\\\\&=\\frac{8.511\\times10^{8}}{1.5\\times10^{9}}\\\\&=0.5674\\end{aligned}$$'
     +'That is $10\\log_{10}0.5674=-2.5$ dB. Zero-forcing removes the ISI but lowers the SNR.<br>'
     +'<b>Check.</b> The three bands are equally wide, so the ratio is $1/\\big(\\overline{H^2}\\;\\overline{G^2}\\big)$, with the bars as band averages. Here $\\overline{H^2}=1.8/3=0.6$ and $\\overline{G^2}=8.8125/3=2.9375$. Their product is $1.7625$, so the ratio is $1/1.7625=0.5674$.',
  err:'Counting only positive frequencies for the noise. Both noise powers then halve, and the output noise is wrongly $1.7625\\times10^{-5}$ W.',
  teach:'Close variant of the textbook ZF noise problem with three bands instead of five and new gains. Part (c) borrows the SNR ratio of the textbook problem on SNR with and without equalization.',
  figSol:()=>{ const dB = v => 20*LOG(v);
    const a = oAx({xr:[0, 16], yr:[-12, 16], yo:13, xlabel:'f\\;(\\text{kHz})', ylabel:'\\text{gain}\\;(\\text{dB})', xt:[0,5,10,15], yt:[-8,-4,0,4,8]});
    const step = vs => [[0,vs[0]],[5,vs[0]],[5,vs[1]],[10,vs[1]],[10,vs[2]],[15,vs[2]]].map(([x, y]) => [x, a.Y(y)]);
    a.poly(step([0, dB(0.8), dB(0.4)]), {color:C.h, width:2.6});
    a.poly(step([0, dB(1.25), dB(2.5)]), {color:C.err, width:2.6});
    a.poly([[0, a.Y(0)], [15, a.Y(0)]], {color:C.out, width:2.2, dash:'6 4'});
    a.note(12.5, a.Y(dB(2.5)), '|G|^2:\\;6.25', {tex:true, color:C.err, anchor:'middle', dy:-10});
    a.note(12.5, a.Y(dB(0.4)), 'H^2:\\;0.16', {tex:true, color:C.h, anchor:'middle', dy:22});
    return panel(a.svg(), legend([['h','$H(f)$'],['err','$G(f)=1/H(f)$'],['out','product, $0$ dB',1]], 'tr')); } },

{ id:'D4-07', module:'M4', type:'zf', src:'Goldsmith P11.12',
  stem:'A channel has taps $h=(1,\\,0.5)$. A two-tap zero-forcing equalizer $g=(g_0,g_1)$ with decision delay $D=0$ is designed by least squares. It solves $(HH^{T})g=He_0$, where the rows of $H$ are shifted copies of $h$.',
  parts:['Write the $2\\times3$ matrix $H$, the product $HH^{T}$ and the vector $He_0$.',
         'Solve for $g$.',
         'Find the combined response $c=g*h$ and its squared error $\\sum_k(c_k-\\delta[k])^2$.',
         'Compare with the truncated series $g=(1,\\,-0.5)$: the squared error and the noise power gain.'],
  sol:'<b>Given.</b> $h=(1,\\,0.5)$, two taps, $D=0$, least squares.<br>'
     +'<b>Find.</b> $H$, $HH^{T}$, $He_0$, $g$, $c$, its squared error, and the comparison with $(1,\\,-0.5)$.<br>'
     +'<b>Method.</b> Two taps cannot force all three output taps to the target $(1,0,0)$. Least squares makes the total squared miss as small as possible, and setting its gradient to zero gives the normal equations.<br>'
     +'<b>Solution — (a).</b> Each row of $H$ is $h$ shifted by one place more than the row above.'
     +'$$H=\\begin{pmatrix}1&0.5&0\\\\0&1&0.5\\end{pmatrix},\\qquad HH^{T}=\\begin{pmatrix}1.25&0.5\\\\0.5&1.25\\end{pmatrix},\\qquad He_0=\\begin{pmatrix}1\\\\0\\end{pmatrix}$$'
     +'The diagonal is $1^2+0.5^2=1.25$, and the off-diagonal is $0.5\\times1=0.5$. $He_0$ is the first column of $H$.<br>'
     +'<b>Solution — (b).</b> First find the determinant of $HH^{T}$.'+'$$\\begin{aligned}\\det&=1.25^2-0.5^2\\\\&=1.5625-0.25\\\\&=1.3125\\end{aligned}$$'
     +'$$\\begin{aligned}g&=\\frac{1}{1.3125}\\begin{pmatrix}1.25&-0.5\\\\-0.5&1.25\\end{pmatrix}\\begin{pmatrix}1\\\\0\\end{pmatrix}\\\\&=\\begin{pmatrix}0.9524\\\\-0.3810\\end{pmatrix}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}c_0&=0.9524\\\\c_1&=-0.3810+0.5\\times0.9524=0.0952\\\\c_2&=0.5\\times(-0.3810)=-0.1905\\end{aligned}$$'
     +'$$\\begin{aligned}\\sum_k(c_k-\\delta[k])^2&=0.0476^2+0.0952^2+0.1905^2\\\\&=0.002266+0.009063+0.036290\\\\&=0.0476\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> The truncated series gives $c=(1,\\,0,\\,-0.25)$, with squared error $0.25^2=0.0625$ and noise gain $1+0.25=1.25$. The least-squares taps give a squared error of $0.0476$ and this noise gain:'+'$$\\begin{aligned}\\sum_i g_i^2&=0.9524^2+0.3810^2\\\\&=0.907+0.145\\\\&=1.052\\end{aligned}$$'+'The least-squares taps win on both counts.<br>'
     +'<b>Check.</b> At a least-squares solution the miss $c-e_0$ is orthogonal to both rows of $H$. In exact fractions $g=(20,\\,-8)/21$, so $c=(20,\\,2,\\,-4)/21$ and the miss is $(-1,\\,2,\\,-4)/21$. Row one $(1,\\,0.5,\\,0)$ gives $(-1+0.5\\times2)/21=0$. Row two $(0,\\,1,\\,0.5)$ gives $(2-0.5\\times4)/21=0$.',
  err:'Forcing $c_0=1$ and $c_1=0$ exactly, which gives the truncated series $(1,\\,-0.5)$. It leaves $c_2=-0.25$ and a squared error of $0.0625$ instead of $0.0476$.',
  teach:'Close variant of the textbook two-tap ZF approximation, solved by the least-squares equations of the zero-forcing scene. Part (d) shows that the least-squares taps do not force any output tap to zero.',
  figSol:()=>{ const ls = [0.9524, 0.0952, -0.1905], tr = [1, 0, -0.25];
    const a = oAx({xr:[-0.6, 2.6], yr:[-0.45, 1.25], xo:1, yo:1, xlabel:'k', ylabel:'c_k', xt:[0,1,2], yt:[-0.25,0,0.5,1]});
    zline(a, -0.6, 2.6); stems(a, tr.map((v, i) => [i, v]), C.mid, -0.1); stems(a, ls.map((v, i) => [i, v]), C.out, 0.1);
    a.note(a.X(2.22), a.Y(-0.1905), '-0.1905', {tex:true, color:C.out, anchor:'start', dy:4});
    a.note(a.X(1.78), a.Y(-0.25), '-0.25', {tex:true, color:C.mid, anchor:'end', dy:8});
    return panel(a.svg(), legend([['out','least squares, error $0.0476$'],['mid','truncated series, error $0.0625$']], 'tr')); } },

{ id:'D4-08', module:'M4', type:'zf', src:'Goldsmith P11.12, P11.13',
  stem:'Two channels have the form $H(z)=1+a\\,z^{-1}$, one with $a=0.6$ and one with $a=0.95$. Each is equalized by zero-forcing, with the taps $g_i=(-a)^{i}$ of the series for $1/H(z)$.',
  parts:['Find the depth of the notch of $|H(\\omega)|$, the ratio of its largest to its smallest value, in dB, for each channel.',
         'Find the noise power gain of the infinite zero-forcing filter for each channel, in dB.',
         'An $L$-tap truncation leaves one residual tap of size $a^{L}$. Find the smallest $L$ with $a^{L}\\le0.01$ for each channel.',
         'What happens when $a=1$?'],
  sol:'<b>Given.</b> $H(z)=1+a\\,z^{-1}$ with $a=0.6$ and $a=0.95$; taps $g_i=(-a)^i$.<br>'
     +'<b>Find.</b> The notch depth, the noise power gain, the length $L$ for a residual of $0.01$, and the case $a=1$.<br>'
     +'<b>Method.</b> On the unit circle $H(\\omega)=1+a\\,e^{-j\\omega}$. It is largest at $\\omega=0$ and smallest at $\\omega=\\pi$. The noise gain is $\\sum g_i^2$, a geometric series in $a^2$.<br>'
     +'<b>Solution — (a).</b> $|H|$ runs from $1+a$ down to $1-a$.'
     +'$$\\begin{aligned}a=0.6:&\\quad20\\log_{10}\\frac{1.6}{0.4}=20\\log_{10}4=12.0\\;\\text{dB}\\\\a=0.95:&\\quad20\\log_{10}\\frac{1.95}{0.05}=20\\log_{10}39=31.8\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $\\sum_{i=0}^{\\infty}a^{2i}=1/(1-a^2)$.'
     +'$$\\begin{aligned}a=0.6:&\\quad\\frac{1}{1-0.36}=1.5625,\\;\\text{or}\\;1.94\\;\\text{dB}\\\\a=0.95:&\\quad\\frac{1}{1-0.9025}=10.26,\\;\\text{or}\\;10.11\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> Take the natural logarithm of $a^{L}\\le0.01$: $L\\ln a\\le\\ln0.01$. Since $\\ln a<0$, dividing by it reverses the inequality: $L\\ge\\ln0.01/\\ln a$.'
     +'$$\\begin{aligned}a=0.6:&\\quad L\\ge\\frac{-4.605}{-0.5108}=9.02\\;\\Rightarrow\\;L=10\\\\a=0.95:&\\quad L\\ge\\frac{-4.605}{-0.05129}=89.8\\;\\Rightarrow\\;L=90\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> For $a=1$, $H(\\pi)=1-1=0$, a null. The sum $\\sum a^{2i}$ grows without limit, the series for $1/H$ does not converge, and the noise gain is infinite. Zero-forcing cannot be used.<br>'
     +'<b>Check.</b> For $a=0.6$, $0.6^{9}=0.0101$ is just above $0.01$ and $0.6^{10}=0.0060$ is below it. So $L=10$ is the smallest length.',
  err:'Judging the noise cost by the notch depth, $31.8$ dB. The noise gain is the average of $1/|H|^2$ over the band, here only $10.1$ dB.',
  teach:'Creative variant built on the textbook noise-enhancement shape. It shows that a channel near a null needs both a long filter and a large noise penalty.',
  figSol:()=>{ const OFF = 10, G = (a, w) => -10*LOG(1 + a*a + 2*a*Math.cos(w));
    const a = oAx({xr:[0, PI], yr:[-8, 40], yo:OFF, xlabel:'\\omega', ylabel:'1/|H(\\omega)|^2\\;(\\text{dB})', xt:[0, PI/2, PI], xunit:'\\pi', xf:u => u < 0.1 ? '0' : u < 2 ? '\\pi/2' : '\\pi', yt:[0,10,20,30]});
    a.curve(w => a.Y(G(0.95, w)), {color:C.err, width:2.6}); a.curve(w => a.Y(G(0.6, w)), {color:C.h, width:2.6});
    a.hline(a.Y(10*LOG(1/(1-0.9025))), {color:C.err, dash:'6 4', opacity:1}); a.hline(a.Y(10*LOG(1/0.64)), {color:C.h, dash:'6 4', opacity:1});
    a.note(0.08, a.Y(10.11), '\\text{mean }10.11\\;\\text{dB}', {tex:true, color:C.err, dy:-9});
    a.note(0.08, a.Y(1.94), '\\text{mean }1.94\\;\\text{dB}', {tex:true, color:C.h, dy:-9});
    return panel(a.svg(), legend([['err','$a=0.95$'],['h','$a=0.6$']], 'tr')); } },

/* ---- C. The MMSE equalizer against zero-forcing ----------------------- */

{ id:'D4-09', module:'M4', type:'mmse', src:'Goldsmith P11.13',
  stem:'A flat channel has a single tap $h_0=0.5$. BPSK symbols of unit energy are sent, and the noise variance per sample is $\\sigma^2=1/(2\\,\\text{SNR})$. A one-tap equalizer multiplies each sample by $g$.',
  parts:['At an SNR of $10$ dB, find $\\sigma^2$, the MMSE tap and its mean-square error $J_{\\min}$.',
         'Find the zero-forcing tap and its mean-square error at the same SNR.',
         'Repeat parts (a) and (b) at an SNR of $0$ dB.',
         'Do the two taps give different bit error rates? Explain.'],
  sol:'<b>Given.</b> $h_0=0.5$, unit-energy BPSK, $\\sigma^2=1/(2\\,\\text{SNR})$, SNR $10$ dB and $0$ dB.<br>'
     +'<b>Find.</b> $\\sigma^2$, the MMSE and zero-forcing taps, their mean-square errors, and their bit error rates.<br>'
     +'<b>Method.</b> For one tap the error is $J(g)=(g\\,h_0-1)^2+\\sigma^2g^2$, a distortion term plus a noise term. It is a parabola in $g$, so setting its derivative to zero gives the MMSE tap. Zero-forcing sets the distortion to zero instead.<br>'
     +'<b>Solution — (a).</b> $\\sigma^2=1/(2\\times10)=0.05$.'
     +'$$\\begin{aligned}\\frac{dJ}{dg}&=2h_0(g\\,h_0-1)+2\\sigma^2g=0\\\\g&=\\frac{h_0}{h_0^2+\\sigma^2}=\\frac{0.5}{0.25+0.05}=1.667\\\\J_{\\min}&=\\frac{\\sigma^2}{h_0^2+\\sigma^2}=\\frac{0.05}{0.30}=0.1667\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> Zero-forcing takes $g=1/h_0=2$.'
     +'$$\\begin{aligned}J&=(2\\times0.5-1)^2+0.05\\times2^2\\\\&=0+0.2\\\\&=0.2\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> At $0$ dB, $\\sigma^2=1/2=0.5$.'
     +'$$\\begin{aligned}g_{\\text{MMSE}}&=\\frac{0.5}{0.25+0.5}=0.667\\\\J_{\\min}&=\\frac{0.5}{0.75}=0.667\\\\g_{\\text{ZF}}&=\\frac{1}{0.5}=2\\\\J_{\\text{ZF}}&=0+0.5\\times2^2=2.0\\end{aligned}$$'
     +'At low SNR the MMSE tap shrinks well below $1/h_0$, and its error is three times smaller.<br>'
     +'<b>Solution — (d).</b> No. Both taps are positive, so $g\\,y$ has the sign of $y$ and the hard decision is the same. Both give $P_b=Q(h_0/\\sigma)$, where $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}dt$ is the Gaussian tail. At $10$ dB, $Q(2.236)=0.0127$. So on this one-tap BPSK channel the lower MSE of MMSE buys no lower bit error rate.<br>'
     +'<b>Check.</b> Put the printed tap $g=1.667$ into $J(g)$ at $10$ dB. The result is the value of part (a).'+'$$\\begin{aligned}J(1.667)&=(0.8335-1)^2+0.05\\times1.667^2\\\\&=0.02772+0.13894\\\\&=0.1667\\end{aligned}$$',
  err:'Using $\\sigma^2=1/\\text{SNR}$ for the real noise per sample. At $10$ dB that gives $\\sigma^2=0.1$ and a tap of $1.429$ instead of $1.667$.',
  teach:'Close variant of the textbook ZF-against-MMSE comparison, cut to one tap so that it can be done by hand. Part (d) shows that, with hard decisions and no ISI, a smaller MSE does not mean fewer errors.',
  figSol:()=>{ const J = (g, s2) => (0.5*g-1)*(0.5*g-1) + s2*g*g;
    const a = oAx({xr:[0.2, 2.4], yr:[0, 4.5], xlabel:'g', ylabel:'J(g)', xt:[0.5,1,1.5,2], yt:[0,1,2,3,4]});
    a.curve(g => J(g, 0.05), {color:C.out, width:2.6}); a.curve(g => J(g, 0.5), {color:C.mid, width:2.6});
    a.point(1.6667, 0.1667, {color:C.out}); a.note(1.6667, 0.1667, '0.1667', {tex:true, color:C.out, anchor:'middle', dy:-14});
    a.point(0.6667, 0.6667, {color:C.mid}); a.note(0.6667, 0.6667, '0.667', {tex:true, color:C.mid, anchor:'middle', dy:-12});
    a.vline(2, {color:C.h, opacity:1}); a.point(2, 0.2, {color:C.h}); a.point(2, 2, {color:C.h});
    a.note(2.05, 1.0, '\\text{ZF}', {tex:true, color:C.h, anchor:'start', dy:4});
    return panel(a.svg(), legend([['out','$10$ dB'],['mid','$0$ dB'],['h','$g=1/h_0$',1]], 'tr')); } },

{ id:'D4-10', module:'M4', type:'mmse', src:'Goldsmith P11.11',
  stem:'A channel has taps $h=(1,\\,0.5)$, and BPSK is sent at an SNR of $10$ dB, so $\\sigma^2=0.05$. A two-tap MMSE equalizer with decision delay $D=0$ solves $(HH^{T}+\\sigma^2I)g=He_0$, with $H=\\begin{pmatrix}1&0.5&0\\\\0&1&0.5\\end{pmatrix}$.',
  parts:['Write the matrix $HH^{T}+\\sigma^2I$ and solve for $g$.',
         'Find the combined response $c=g*h$.',
         'Find the mean-square error $J$ as distortion plus noise.',
         'The least-squares zero-forcing taps for this channel are $g=(0.9524,\\,-0.3810)$. Find their $J$ at the same SNR and compare.'],
  sol:'<b>Given.</b> $h=(1,\\,0.5)$, $\\sigma^2=0.05$, two taps, $D=0$; zero-forcing taps $(0.9524,\\,-0.3810)$.<br>'
     +'<b>Find.</b> The MMSE taps, $c$, $J$ for MMSE, and $J$ for zero-forcing.<br>'
     +'<b>Method.</b> The MMSE taps minimise distortion plus noise, so they solve the zero-forcing equations with $\\sigma^2$ added on the diagonal. $J$ is then computed term by term for both filters at the same SNR.<br>'
     +'<b>Solution — (a).</b> $HH^{T}$ has $1.25$ on the diagonal and $0.5$ off it, so'
     +'$$HH^{T}+\\sigma^2I=\\begin{pmatrix}1.30&0.5\\\\0.5&1.30\\end{pmatrix},\\qquad\\det=1.69-0.25=1.44$$'
     +'$$\\begin{aligned}g&=\\frac{1}{1.44}\\begin{pmatrix}1.30&-0.5\\\\-0.5&1.30\\end{pmatrix}\\begin{pmatrix}1\\\\0\\end{pmatrix}\\\\&=\\begin{pmatrix}0.9028\\\\-0.3472\\end{pmatrix}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}c_0&=0.9028\\\\c_1&=-0.3472+0.5\\times0.9028=0.1042\\\\c_2&=0.5\\times(-0.3472)=-0.1736\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The distortion is the miss of $c$ against $(1,0,0)$, and the noise is $\\sigma^2\\sum g_i^2$.'
     +'$$\\begin{aligned}\\text{distortion}&=0.0972^2+0.1042^2+0.1736^2\\\\&=0.009448+0.010858+0.030137\\\\&=0.0504\\\\\\text{noise}&=0.05\\times(0.815+0.121)\\\\&=0.05\\times0.936\\\\&=0.0468\\\\J&=0.0504+0.0468\\\\&=0.0972\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> The zero-forcing taps give $c=(0.9524,\\,0.0952,\\,-0.1905)$, with distortion $0.0476$. Their noise is $0.05\\times(0.907+0.145)=0.0526$.'+'$$J_{\\text{ZF}}=0.0476+0.0526=0.1002$$'+' MMSE accepts more distortion, $0.0504$, for less noise, $0.0468$, and its $J$ is lower.<br>'
     +'<b>Check.</b> At the MMSE optimum the normal equations cancel part of $J$. Write $J$ with $c=H^{T}g$ and expand the square.'+'$$\\begin{aligned}J(g)&=\\lVert H^{T}g-e_0\\rVert^2+\\sigma^2\\lVert g\\rVert^2\\\\&=g^{T}(HH^{T}+\\sigma^2I)g-2\\,g^{T}He_0+1\\end{aligned}$$'+'At the optimum $(HH^{T}+\\sigma^2I)g=He_0$, so the first term equals $g^{T}He_0$.'+'$$\\begin{aligned}J_{\\min}&=g^{T}He_0-2\\,g^{T}He_0+1\\\\&=1-g^{T}He_0\\end{aligned}$$'+'Here $He_0=(1,\\,0)^{T}$, so $g^{T}He_0=g_0$ and $J_{\\min}=1-0.9028=0.0972$, the value of part (c).',
  err:'Taking $\\sigma^2=1/\\text{SNR}=0.1$. The diagonal becomes $1.35$, and the taps $(0.8585,\\,-0.3180)$ shrink more than the noise calls for.',
  teach:'Close variant of the textbook comparison of minimum MSE values, here MMSE against zero-forcing for the same short channel. The two $J$ values are close at $10$ dB; the gap grows at low SNR.',
  figSol:()=>{ const mm = [0.9028, 0.1042, -0.1736], zf = [0.9524, 0.0952, -0.1905];
    const a = oAx({xr:[-0.6, 2.6], yr:[-0.4, 1.25], xo:1, yo:1, xlabel:'k', ylabel:'c_k', xt:[0,1,2], yt:[-0.2,0,0.5,1]});
    zline(a, -0.6, 2.6); stems(a, zf.map((v, i) => [i, v]), C.h, -0.1); stems(a, mm.map((v, i) => [i, v]), C.out, 0.1);
    a.note(a.X(0.2), a.Y(0.9028), '0.9028', {tex:true, color:C.out, anchor:'start', dy:4});
    return panel(a.svg(), legend([['out','MMSE, $J=0.0972$'],['h','zero-forcing, $J=0.1002$']], 'tr')); } },

{ id:'D4-11', module:'M4', type:'mmse', src:'Goldsmith P11.13',
  stem:'Independent, equally likely BPSK symbols are sent over $h=(1,\\,0.6)$ at an SNR of $10$ dB, so the noise deviation per sample is $\\sigma=\\sqrt{0.05}=0.2236$. Three receivers are compared: no equalizer, the truncated zero-forcing filter $g=(1,\\,-0.6)$, and the two-tap MMSE filter $g=(0.866,\\,-0.369)$.',
  parts:['Find $P_b$ with no equalizer.',
         'For the zero-forcing filter, find the combined response, the output noise deviation $\\sigma_o$ and $P_b$.',
         'Repeat part (b) for the MMSE filter.',
         'Rank the three receivers.'],
  sol:'<b>Given.</b> $h=(1,\\,0.6)$, $\\sigma=0.2236$; zero-forcing $g=(1,\\,-0.6)$; MMSE $g=(0.866,\\,-0.369)$.<br>'
     +'<b>Find.</b> The combined responses, $\\sigma_o$, and $P_b$ for each receiver.<br>'
     +'<b>Method.</b> The filter changes both the ISI and the noise. So for each receiver find $c=g*h$ and $\\sigma_o=\\sigma\\sqrt{\\sum g_i^2}$. Then average $Q(y/\\sigma_o)$ over the equally likely patterns of the interfering symbols, with $a_n=+1$. Here $Q(x)=\\frac{1}{\\sqrt{2\\pi}}\\int_x^{\\infty}e^{-t^2/2}dt$ is the Gaussian tail.<br>'
     +'<b>Solution — (a).</b> The sample is $1\\pm0.6$, that is $1.6$ or $0.4$.'
     +'$$\\begin{aligned}P_b&=\\tfrac12\\Big[Q\\Big(\\frac{1.6}{0.2236}\\Big)+Q\\Big(\\frac{0.4}{0.2236}\\Big)\\Big]\\\\&=\\tfrac12\\big[Q(7.16)+Q(1.789)\\big]\\\\&=\\tfrac12\\big[4\\times10^{-13}+0.0368\\big]\\\\&=0.0184\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $c=g*h=(1,\\;0.6-0.6,\\;-0.6\\times0.6)=(1,\\,0,\\,-0.36)$. The noise gain is $1+0.36=1.36$.'
     +'$$\\begin{aligned}\\sigma_o&=0.2236\\times\\sqrt{1.36}\\\\&=0.2236\\times1.1662\\\\&=0.2608\\end{aligned}$$'
     +'The sample is $1\\pm0.36$, that is $1.36$ or $0.64$.'
     +'$$\\begin{aligned}P_b&=\\tfrac12\\big[Q(1.36/0.2608)+Q(0.64/0.2608)\\big]\\\\&=\\tfrac12\\big[Q(5.215)+Q(2.454)\\big]\\\\&=\\tfrac12\\big[9\\times10^{-8}+0.00706\\big]\\\\&=0.00353\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}c_0&=0.866\\\\c_1&=-0.369+0.6\\times0.866=0.1506\\\\c_2&=0.6\\times(-0.369)=-0.2214\\end{aligned}$$'
     +'The noise gain and the output deviation follow, with $\\sigma$ to five places.'+'$$\\begin{aligned}\\sum_i g_i^2&=0.866^2+0.369^2\\\\&=0.74996+0.13616\\\\&=0.88612\\\\\\sigma_o&=0.22361\\times\\sqrt{0.88612}\\\\&=0.22361\\times0.94134\\\\&=0.21049\\end{aligned}$$'+'The noise-free sample is $0.866+0.1506\\,a_{n-1}-0.2214\\,a_{n-2}$. For $(a_{n-1},a_{n-2})=(+,+),(+,-),(-,+),(-,-)$ it is $0.7952$, $1.2380$, $0.4940$ and $0.9368$.'
     +'$$\\begin{aligned}P_b&=\\tfrac14\\big[Q(3.778)+Q(5.882)+Q(2.347)+Q(4.451)\\big]\\\\&=\\tfrac14\\big[7.9\\times10^{-5}+2\\times10^{-9}+0.00946+4.3\\times10^{-6}\\big]\\\\&=0.00239\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> MMSE is best with $0.00239$, zero-forcing next with $0.00353$, and no equalizer worst with $0.0184$.<br>'
     +'<b>Check.</b> In each receiver the worst pattern carries nearly all of $P_b$. For zero-forcing $Q(2.454)/2=0.00353$, and for MMSE $Q(2.347)/4=0.00237$, close to the full sums.',
  err:'Using $\\sigma$ instead of $\\sigma_o$ after the equalizer. For zero-forcing this drops the noise gain $1.36$ and gives $\\tfrac12Q(2.862)=0.00105$, more than three times too low.',
  teach:'Creative variant built on the textbook ZF-against-MMSE shape. The MMSE taps are given so that the question tests the error-rate average, not a second matrix solve.',
  figSol:()=>figLogBars([['none', 0.0184, C.err, '0.0184'], ['ZF', 0.00353, C.h, '0.00353'], ['MMSE', 0.00239, C.out, '0.00239']]) },

{ id:'D4-12', module:'M4', type:'mmse', src:'Goldsmith P11.11',
  stem:'A channel has taps $h=(1,\\,-0.3)$. BPSK is sent with $E_s/N_0=5$, so $\\sigma^2=1/(2\\times5)=0.1$. MMSE equalizers with decision delay $D=0$ and one or two taps are compared.',
  parts:['For one tap, $H=(1\\;\\;-0.3)$. Find $g$, the combined response and $J_{\\min}$.',
         'For two taps, write $(HH^{T}+\\sigma^2I)$ and solve $(HH^{T}+\\sigma^2I)g=He_0$.',
         'Find $J_{\\min}$ for two taps, and split it into distortion and noise.',
         'By how much, in dB, does the second tap lower the error?'],
  sol:'<b>Given.</b> $h=(1,\\,-0.3)$, $\\sigma^2=0.1$, $D=0$, one and two taps.<br>'
     +'<b>Find.</b> The taps, the combined responses and $J_{\\min}$ for both lengths, and the gain of the second tap.<br>'
     +'<b>Method.</b> Both designs solve the same normal equations, only with a different number of rows in $H$. At the optimum $J$ simplifies. Write it with $c=H^{T}g$ and expand the square.'+'$$\\begin{aligned}J(g)&=\\lVert H^{T}g-e_0\\rVert^2+\\sigma^2\\lVert g\\rVert^2\\\\&=g^{T}(HH^{T}+\\sigma^2I)g-2\\,g^{T}He_0+1\\end{aligned}$$'+'At the optimum $(HH^{T}+\\sigma^2I)g=He_0$, so the first term equals $g^{T}He_0$.'+'$$\\begin{aligned}J_{\\min}&=g^{T}He_0-2\\,g^{T}He_0+1\\\\&=1-g^{T}He_0\\end{aligned}$$'+'A term-by-term sum of distortion and noise checks it.<br>'
     +'<b>Solution — (a).</b> $HH^{T}=1+0.09=1.09$, so $(1.09+0.1)\\,g=1$.'
     +'$$\\begin{aligned}g&=\\frac{1}{1.19}=0.8403\\\\c&=g\\,h=(0.8403,\\,-0.2521)\\\\J_{\\min}&=1-0.8403=0.1597\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> With two rows, $H=\\begin{pmatrix}1&-0.3&0\\\\0&1&-0.3\\end{pmatrix}$ and $He_0=(1,\\,0)^{T}$.'
     +'$$HH^{T}+\\sigma^2I=\\begin{pmatrix}1.19&-0.3\\\\-0.3&1.19\\end{pmatrix},\\qquad\\det=1.4161-0.09=1.3261$$'
     +'$$\\begin{aligned}g&=\\frac{1}{1.3261}\\begin{pmatrix}1.19&0.3\\\\0.3&1.19\\end{pmatrix}\\begin{pmatrix}1\\\\0\\end{pmatrix}\\\\&=\\begin{pmatrix}0.8974\\\\0.2262\\end{pmatrix}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $J_{\\min}=1-0.8974=0.1026$. The combined response is $c=(0.8974,\\;-0.2692+0.2262,\\;-0.3\\times0.2262)=(0.8974,\\,-0.0430,\\,-0.0679)$.'
     +'$$\\begin{aligned}\\text{distortion}&=0.1026^2+0.0430^2+0.0679^2\\\\&=0.01053+0.00185+0.00461\\\\&=0.0170\\\\\\text{noise}&=0.1\\times(0.805+0.051)\\\\&=0.1\\times0.856\\\\&=0.0856\\\\J&=0.0170+0.0856\\\\&=0.1026\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> $$10\\log_{10}\\frac{0.1597}{0.1026}=1.92\\;\\text{dB}$$ The second tap cancels most of the echo, so the distortion falls from $0.0890$ to $0.0170$.<br>'
     +'<b>Check.</b> For one tap, add the distortion and the noise term by term.'+'$$\\begin{aligned}J&=(0.8403-1)^2+0.2521^2+0.1\\times0.8403^2\\\\&=0.02550+0.06355+0.07061\\\\&=0.1597\\end{aligned}$$',
  err:'Taking the one-tap equalizer as $g=1/h_0=1$. It ignores the echo and the noise, and gives $J=0+0.09+0.1=0.19$ instead of $0.1597$.',
  teach:'Close variant of the textbook comparison of minimum MSE values, here for one and two taps. It shows that a single tap only scales the sample and cannot remove ISI.',
  figSol:()=>{ const s2 = 0.1, g1 = 1/1.19, det = 1.19*1.19-0.09, b0 = 1.19/det, b1 = 0.3/det;
    const d1 = (g1-1)*(g1-1) + 0.09*g1*g1, d2 = (b0-1)*(b0-1) + Math.pow(b1-0.3*b0, 2) + 0.09*b1*b1;
    const it = [['one tap', d1, s2*g1*g1, d1+s2*g1*g1], ['two taps', d2, s2*(b0*b0+b1*b1), d2+s2*(b0*b0+b1*b1)]];
    const a = oAx({xr:[0, 2], yr:[0, 0.2], xo:1, xlabel:'\\text{equalizer}', ylabel:'J', xt:[0.5, 1.5], xf:u => it[Math.round(u-0.5)][0], yt:[0, 0.05, 0.1, 0.15]});
    it.forEach(([, d, n, j], i) => { bar(a, 0.25+i, 0.75+i, 0, d, C.err, 0.85); bar(a, 0.25+i, 0.75+i, d, d+n, C.mid, 0.75);
      a.note(a.X(0.5+i), j, P.fmt(j, 4), {tex:true, anchor:'middle', color:C.ink, fs:14, dy:-10}); });
    return panel(a.svg(), legend([['err','distortion'],['mid','noise']], 'tr')); } },

/* ---- D. OFDM numerology and the cyclic prefix -------------------------- */

{ id:'D4-13', module:'M4', type:'ofdm', src:'Goldsmith P12.2',
  stem:'An OFDM system is designed for a channel with coherence bandwidth $B_c=20$ kHz. Take the delay spread as $T_m=1/B_c$ and the subcarrier symbol time as $T_N=10\\,T_m$. The system has $N=256$ subcarriers.',
  parts:['Find $T_m$, $T_N$ and the subcarrier bandwidth $B_N=1/T_N$.',
         'The subcarriers are kept apart, each with raised-cosine pulses of roll-off $\\beta=0.5$. Find the total bandwidth.',
         'The subcarriers overlap with spacing $1/T_N$ instead. Find the total bandwidth and the saving against part (b).',
         'Find the data rate with QPSK on every subcarrier, ignoring the prefix.'],
  sol:'<b>Given.</b> $B_c=20$ kHz, $T_m=1/B_c$, $T_N=10\\,T_m$, $N=256$, $\\beta=0.5$ for the separate subcarriers, QPSK.<br>'
     +'<b>Find.</b> $T_m$, $T_N$, $B_N$, the two total bandwidths and the data rate.<br>'
     +'<b>Method.</b> A symbol ten times longer than the delay spread keeps each subcarrier flat. A separate raised-cosine subcarrier needs $(1+\\beta)/T_N$ of band. Overlapping orthogonal subcarriers need only the spacing $1/T_N$ each.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}T_m&=\\frac{1}{20\\times10^{3}\\;\\text{Hz}}=50\\;\\mu\\text{s}\\\\T_N&=10\\times50\\;\\mu\\text{s}=500\\;\\mu\\text{s}\\\\B_N&=\\frac{1}{500\\;\\mu\\text{s}}=2\\;\\text{kHz}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> Each subcarrier takes $(1+0.5)\\times2=3$ kHz.'
     +'$$B\\approx N\\,\\frac{1+\\beta}{T_N}=256\\times3\\;\\text{kHz}=768\\;\\text{kHz}$$<br>'
     +'<b>Solution — (c).</b> $$B\\approx\\frac{N}{T_N}=256\\times2\\;\\text{kHz}=512\\;\\text{kHz}$$'
     +'The overlap saves $768-512=256$ kHz, that is $256/768=33.3\\%$ of the separate design.<br>'
     +'<b>Solution — (d).</b> QPSK carries $2$ bits a subcarrier in each symbol.'
     +'$$R=\\frac{256\\times2\\;\\text{bits}}{500\\;\\mu\\text{s}}=1.024\\;\\text{Mb/s}$$<br>'
     +'<b>Check.</b> The two bandwidths differ only by the factor $1+\\beta$: $768/512=1.5$.',
  err:'Taking $T_N=T_m$ instead of $10\\,T_m$. Then $B_N=20$ kHz equals $B_c$, and the subcarriers are no longer flat.',
  teach:'Close variant of the textbook bandwidth comparison with new numbers and without the time-limiting allowance, which the course does not teach.',
  figSol:()=>{ const a = figBars([['separate', 768, C.h, '768\\;\\text{kHz}'], ['overlapping', 512, C.out, '512\\;\\text{kHz}']],
      {yr:[0, 900], xlabel:'\\text{subcarriers}', ylabel:'B\\;(\\text{kHz})', yt:[0, 200, 400, 600, 800]});
    return a.svg(); } },

{ id:'D4-14', module:'M4', type:'ofdm', src:'Goldsmith P12.4',
  stem:'A single-carrier signal would fill $B=5$ MHz. The channel has an RMS delay spread $\\sigma_\\tau=3\\;\\mu$s and a last echo at $\\tau_{\\max}=10\\;\\mu$s. OFDM is used instead, with an FFT size $N$ that is a power of two and a sample time $1/B$.',
  parts:['Find the smallest $N$ that meets $N\\,T_s\\ge10\\,\\sigma_\\tau$, with $T_s=1/B$.',
         'Find the subcarrier spacing and the useful symbol time.',
         'Find the shortest prefix in samples, and its overhead $T_{cp}/(T+T_{cp})$.',
         'Suppose $200$ subcarriers carry uncoded 16-QAM. Find the data rate.'],
  sol:'<b>Given.</b> $B=5$ MHz, $T_s=1/B=0.2\\;\\mu$s, $\\sigma_\\tau=3\\;\\mu$s, $\\tau_{\\max}=10\\;\\mu$s, $200$ data subcarriers with 16-QAM.<br>'
     +'<b>Find.</b> $N$, $\\Delta f$, $T$, the prefix $\\mu$ and its overhead, and the rate $R$.<br>'
     +'<b>Method.</b> The delay spread fixes $N$ through the symbol time rule. The last echo, not the RMS spread, fixes the prefix. The rate divides the bits of one symbol by the whole symbol time, prefix included.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}N&\\ge\\frac{10\\,\\sigma_\\tau}{T_s}\\\\&=10\\,\\sigma_\\tau B\\\\&=10\\times(3\\times10^{-6})\\times(5\\times10^{6})\\\\&=150\\end{aligned}$$'
     +'The next power of two is $N=256$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\Delta f&=\\frac{B}{N}=\\frac{5\\;\\text{MHz}}{256}=19.53\\;\\text{kHz}\\\\T&=\\frac{N}{B}=\\frac{256}{5\\;\\text{MHz}}=51.2\\;\\mu\\text{s}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The prefix must last $\\tau_{\\max}=10\\;\\mu$s, which is $\\mu=10/0.2=50$ samples.'
     +'$$\\begin{aligned}\\frac{T_{cp}}{T+T_{cp}}&=\\frac{10}{51.2+10}\\\\&=\\frac{10}{61.2}\\\\&=16.3\\%\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> 16-QAM carries $4$ bits a subcarrier, so one symbol carries $200\\times4=800$ bits.'
     +'$$R=\\frac{800\\;\\text{bits}}{61.2\\;\\mu\\text{s}}=13.07\\;\\text{Mb/s}$$<br>'
     +'<b>Check.</b> Count in samples instead. The prefix has $50$ of the $256+50=306$ samples of a symbol, and $50/306=16.3\\%$, the same share.',
  err:'Choosing the prefix from $\\sigma_\\tau$: $15$ samples of $0.2\\;\\mu$s. That covers only $3\\;\\mu$s, and the echoes from $3$ to $10\\;\\mu$s reach into the next symbol.',
  teach:'Close variant of the textbook subcarrier-count shape, with the course rule $N\\,T_s\\ge10\\,\\sigma_\\tau$ and a prefix added. It separates the two delay measures.',
  figSol:()=>{ const a = oAx({xr:[6, 11], yr:[0, 0.5], xlabel:'N', ylabel:'\\text{overhead}', xt:[6,7,8,9,10,11], xf:u => String(Math.pow(2, u)), yt:[0,0.1,0.2,0.3,0.4]});
    a.curve(x => 50/(Math.pow(2, x)+50), {color:C.mid, width:2.6});
    a.point(8, 50/306, {color:C.out}); a.note(8.1, 50/306, '16.3\\%\\;\\text{at}\\;N=256', {tex:true, color:C.out, dy:-10});
    return panel(a.svg(), legend([['mid','$\\mu/(N+\\mu)$, $\\mu=50$']], 'tr')); } },

{ id:'D4-15', module:'M4', type:'ofdm', src:'Goldsmith P12.15, P12.14',
  stem:'A Wi-Fi channel is $40$ MHz wide and uses a $128$-point FFT. It has $108$ data subcarriers and $6$ pilots, and a guard interval of $0.8\\;\\mu$s.',
  parts:['Find the spacing, the useful symbol time and the symbol time with the guard.',
         'One third of the data subcarriers use BPSK with code rate $3/4$, and the other two thirds use 16-QAM with code rate $1/2$. Find the data rate.',
         'All data subcarriers use 64-QAM with code rate $5/6$. Find the rate, and the rate if the pilots also carried data.',
         'A short guard of $0.4\\;\\mu$s is used with the setting of part (c), pilots kept. Find the rate.'],
  sol:'<b>Given.</b> $B=40$ MHz, $N=128$, $108$ data subcarriers, $6$ pilots, $T_g=0.8\\;\\mu$s, then $0.4\\;\\mu$s.<br>'
     +'<b>Find.</b> $\\Delta f$, $T$, $T_{\\text{sym}}$, and the rate for each setting.<br>'
     +'<b>Method.</b> The rate is the number of coded bits in one OFDM symbol, times the code rate, over the symbol time with the guard. Only the subcarriers that carry data count.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\Delta f&=\\frac{40\\;\\text{MHz}}{128}=312.5\\;\\text{kHz}\\\\T&=\\frac{1}{\\Delta f}=3.2\\;\\mu\\text{s}\\\\T_{\\text{sym}}&=3.2+0.8=4.0\\;\\mu\\text{s}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> One third of $108$ is $36$ subcarriers, and two thirds is $72$. BPSK carries $1$ bit and 16-QAM $4$ bits before coding.'
     +'$$\\begin{aligned}\\text{bits per symbol}&=36\\times1\\times\\tfrac34+72\\times4\\times\\tfrac12\\\\&=27+144\\\\&=171\\\\R&=\\frac{171}{4.0\\;\\mu\\text{s}}=42.75\\;\\text{Mb/s}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> 64-QAM carries $6$ bits, and the code keeps $5/6$ of them, so each subcarrier gives $5$ bits.'
     +'$$\\begin{aligned}R&=\\frac{108\\times5}{4.0\\;\\mu\\text{s}}\\\\&=\\frac{540}{4.0\\;\\mu\\text{s}}\\\\&=135\\;\\text{Mb/s}\\end{aligned}$$'
     +'With the pilots as data, $114\\times5=570$ bits give $142.5$ Mb/s. That is $570/540=1.056$ times the rate without them, an increase of $5.6\\%$.<br>'
     +'<b>Solution — (d).</b> $T_{\\text{sym}}=3.2+0.4=3.6\\;\\mu$s, so $R=540/3.6\\;\\mu\\text{s}=150$ Mb/s.<br>'
     +'<b>Check.</b> Only the symbol time changed between (c) and (d): $135\\times4.0/3.6=150$ Mb/s.',
  err:'Counting all $128$ slots as data: $128\\times5=640$ bits and $160$ Mb/s. Only $108$ slots carry data; the rest are pilots or left empty.',
  teach:'Close variant of the textbook 802.11a rate problems, moved to a $40$ MHz channel with a new split and new code rates. Part (c) repeats the textbook idea of using the pilot subcarriers for data.',
  figSol:()=>{ const a = figBars([['(b)', 42.75, C.mid, '42.75'], ['(c)', 135, C.out, '135'], ['(c), pilots', 142.5, C.h, '142.5'], ['(d)', 150, C.in, '150']],
      {yr:[0, 175], xlabel:'\\text{setting}', ylabel:'R\\;(\\text{Mb/s})', yt:[0, 50, 100, 150]});
    return a.svg(); } },

{ id:'D4-16', module:'M4', type:'ofdm', src:'Goldsmith P12.12',
  stem:'A discrete-time channel has $h[n]=0.8\\,\\delta[n]+0.4\\,\\delta[n-4]$. An OFDM system with $N=16$ subcarriers uses a cyclic prefix. The DFT has no scale factor, so subcarrier $k$ sees $H[k]=\\sum_m h_m e^{-j2\\pi km/N}$.',
  parts:['Find the shortest prefix $\\mu$ in samples and its overhead.',
         'Find $H[k]$ for $k=0,\\dots,15$.',
         'Subcarrier $2$ carries $X[2]=1+j$. Find $Y[2]$ without noise, and the one-tap estimate of $X[2]$.',
         'Subcarriers $0$ and $2$ are sent with equal power and see noise of equal power. By how many dB is the SNR of subcarrier $2$ below that of subcarrier $0$?'],
  figure:()=>figChannel([0.8, 0, 0, 0, 0.4], {xlabel:'n', ylabel:'h[n]', yt:[0, 0.4, 0.8]}),
  sol:'<b>Given.</b> $h[0]=0.8$ and $h[4]=0.4$, all other taps zero; $N=16$; a cyclic prefix; $H[k]=\\sum_m h_m e^{-j2\\pi km/16}$; $X[2]=1+j$; equal transmit and noise power on subcarriers $0$ and $2$.<br>'
     +'<b>Find.</b> $\\mu$ and its overhead, $H[k]$, $Y[2]$ and its estimate, and the SNR gap.<br>'
     +'<b>Method.</b> With a prefix at least as long as the channel memory, the channel acts on subcarrier $k$ as the single gain $H[k]$. So $Y[k]=H[k]X[k]$, and the one-tap equalizer divides by $H[k]$.<br>'
     +'<b>Solution — (a).</b> The last tap is at $n=4$, so the channel reaches back $4$ samples and $\\mu=4$.'
     +'$$\\text{overhead}=\\frac{\\mu}{N+\\mu}=\\frac{4}{20}=20\\%$$<br>'
     +'<b>Solution — (b).</b> For $m=4$, $e^{-j2\\pi k\\cdot4/16}=e^{-j\\pi k/2}=(-j)^{k}$, which runs through $1,-j,-1,j$ and then repeats.'
     +'$$H[k]=0.8+0.4\\,(-j)^{k}$$'
     +'$$\\begin{aligned}k=0,4,8,12:&\\quad H=1.2\\\\k=1,5,9,13:&\\quad H=0.8-0.4j,\\;\\;|H|=\\sqrt{0.64+0.16}=0.894\\\\k=2,6,10,14:&\\quad H=0.4\\\\k=3,7,11,15:&\\quad H=0.8+0.4j,\\;\\;|H|=0.894\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}Y[2]&=H[2]\\,X[2]\\\\&=0.4\\,(1+j)\\\\&=0.4+0.4j\\\\\\hat X[2]&=\\frac{Y[2]}{H[2]}\\\\&=\\frac{0.4+0.4j}{0.4}\\\\&=1+j\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> The two subcarriers carry equal power and see equal noise power. So the received signal power, and with it the SNR, scales with $|H[k]|^2$.'
     +'$$10\\log_{10}\\frac{|H[2]|^2}{|H[0]|^2}=10\\log_{10}\\frac{0.16}{1.44}=-9.5\\;\\text{dB}$$'
     +'Subcarrier $2$ is $9.5$ dB below subcarrier $0$. The one-tap division restores the symbol but not this SNR.<br>'
     +'<b>Check.</b> Average $|H[k]|^2$ over the sixteen subcarriers. The four-bin pattern repeats four times, so the mean is $4\\times(1.44+0.8+0.16+0.8)/16=0.8$. This equals $\\sum h_m^2=0.64+0.16=0.8$, as Parseval requires.',
  err:'Counting the non-zero taps and choosing $\\mu=1$. The tap at $n=4$ then reaches into the previous symbol, and $Y[k]=H[k]X[k]$ no longer holds.',
  teach:'Close variant of the textbook DFT-gain problem with sixteen subcarriers and a new channel. The taps at $0$ and $4$ make $H[k]$ a hand calculation with powers of $-j$.',
  figSol:()=>{ const Hm = w => SQ(0.64 + 0.16 + 0.64*Math.cos(4*w));
    const a = oAx({xr:[-0.5, 15.5], yr:[0, 1.9], xo:1, xlabel:'k', ylabel:'|H[k]|', xt:[0,2,4,6,8,10,12,14], yt:[0, 0.4, 0.8, 1.2]});
    a.curve(x => Hm(2*PI*(x-1)/16), {color:C.h, width:1.8, dash:'6 4'});
    stems(a, Array.from({length:16}, (v, k) => [k, Hm(2*PI*k/16)]), C.out);
    return panel(a.svg(), legend([['out','$|H[k]|$'],['h','$|H(e^{j\\omega})|$',1]], 'tr')); } },

/* ---- E. The LTE and 5G NR grids ----------------------------------------- */

{ id:'D4-17', module:'M4', type:'lte', src:'Goldsmith P12.13',
  stem:'An LTE carrier of $10$ MHz has $50$ resource blocks of $12$ subcarriers at $15$ kHz spacing. Its FFT size is the smallest power of two that holds the used subcarriers. In units of $T_u=1/30.72$ MHz, the normal prefix is $160\\,T_u$ for the first symbol of a slot and $144\\,T_u$ for the other six.',
  parts:['Find the number of used subcarriers and the bandwidth they fill.',
         'Find the FFT size and the sampling rate.',
         'Find the two prefix lengths in samples at this sampling rate, and in microseconds.',
         'Show that seven symbols fill the $0.5$ ms slot, and find the share of the slot taken by the prefixes.'],
  sol:'<b>Given.</b> $10$ MHz, $50$ resource blocks of $12$ subcarriers, $\\Delta f=15$ kHz, prefixes $160\\,T_u$ and $144\\,T_u$ with $T_u=1/30.72$ MHz.<br>'
     +'<b>Find.</b> The subcarriers and their band, $N$ and $f_s$, the prefixes in samples and in $\\mu$s, the slot length and the prefix share.<br>'
     +'<b>Method.</b> The FFT must have a slot for every used subcarrier, and the sampling rate is $N\\Delta f$. The prefix lengths are fixed in time, so their sample counts scale with the sampling rate.<br>'
     +'<b>Solution — (a).</b> $50\\times12=600$ subcarriers fill $600\\times15\\;\\text{kHz}=9$ MHz, that is $90\\%$ of the carrier.<br>'
     +'<b>Solution — (b).</b> $2^{9}=512<600\\le1024=2^{10}$, so $N=1024$ and $f_s=1024\\times15\\;\\text{kHz}=15.36$ MHz.<br>'
     +'<b>Solution — (c).</b> $15.36$ MHz is half of $30.72$ MHz, so one sample lasts $2\\,T_u$.'
     +'$$\\begin{aligned}160\\,T_u&=80\\;\\text{samples}\\\\&=\\frac{80}{15.36\\;\\text{MHz}}\\\\&=5.21\\;\\mu\\text{s}\\\\144\\,T_u&=72\\;\\text{samples}\\\\&=\\frac{72}{15.36\\;\\text{MHz}}\\\\&=4.69\\;\\mu\\text{s}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> $$\\begin{aligned}7\\times1024+80+6\\times72&=7168+80+432\\\\&=7680\\;\\text{samples}\\\\\\frac{7680}{15.36\\;\\text{MHz}}&=0.5\\;\\text{ms}\\end{aligned}$$'
     +'The prefixes take this share of the slot:'+'$$\\begin{aligned}\\frac{80+432}{7680}&=\\frac{512}{7680}\\\\&=6.67\\%\\end{aligned}$$<br>'
     +'<b>Check.</b> In time, the useful parts last $7168/15.36\\;\\text{MHz}=466.67\\;\\mu$s and the prefixes $512/15.36\\;\\text{MHz}=33.33\\;\\mu$s. Together they make $500.0\\;\\mu$s.',
  err:'Giving all seven symbols the $72$-sample prefix. The slot then has $7672$ samples and ends $0.52\\;\\mu$s short of $0.5$ ms.',
  teach:'Creative variant: the textbook has no LTE problem, so the shape follows its prefix-overhead problem. It repeats the slot arithmetic of the LTE scene at half the sampling rate.',
  figSol:()=>{ const T = 1024/15.36, cp0 = 80/15.36, cp = 72/15.36;
    const a = oAx({h:240, xr:[0, 500], yr:[0, 2], yo:1, xlabel:'t\\;(\\mu\\text{s})', ylabel:'', xt:[0,100,200,300,400,500], yt:[]});
    slotRow(a, 0.5, 1.3, [cp0, cp, cp, cp, cp, cp, cp], T);
    a.note(a.X(T/2+cp0), a.Y(1.3), '1024', {tex:true, color:C.ink, anchor:'middle', dy:-8});
    a.note(a.X(cp0/2), a.Y(1.3), '80', {tex:true, color:C.out, anchor:'middle', dy:-8});
    a.note(a.X(cp0+T+cp/2), a.Y(1.3), '72', {tex:true, color:C.out, anchor:'middle', dy:-8});
    a.note(a.X(250), a.Y(0.5), '7680\\;\\text{samples}=0.5\\;\\text{ms}', {tex:true, color:C.ink, anchor:'middle', dy:22});
    return panel(a.svg(), legend([['out','prefix'],['in','useful part']], 'tr')); } },

{ id:'D4-18', module:'M4', type:'lte', src:'Goldsmith P12.13',
  stem:'An LTE cell in hilly terrain has echoes up to $\\tau_{\\max}=9\\;\\mu$s. The useful symbol time is $T=1/15\\;\\text{kHz}=66.67\\;\\mu$s. The normal prefix is $5.21\\;\\mu$s on the first symbol of a slot and $4.69\\;\\mu$s on the other six, with $7$ symbols a slot. The extended prefix is $16.67\\;\\mu$s with $6$ symbols a slot.',
  parts:['Which prefix covers the echoes?',
         'Find the share of the $0.5$ ms slot that carries useful time, for each prefix.',
         'A user has $20$ resource blocks of $12$ subcarriers with 16-QAM. Find the raw bit rate with each prefix.',
         'What share of the rate does the extended prefix cost?'],
  sol:'<b>Given.</b> $\\tau_{\\max}=9\\;\\mu$s, $T=66.67\\;\\mu$s, normal prefixes $5.21$ and $4.69\\;\\mu$s ($7$ symbols), extended prefix $16.67\\;\\mu$s ($6$ symbols), $20$ blocks, 16-QAM.<br>'
     +'<b>Find.</b> The prefix that covers the echoes, the useful share of each slot, the two raw rates and the cost.<br>'
     +'<b>Method.</b> The prefix must be at least as long as the last echo. Each prefix type fills the same $0.5$ ms slot, so a longer prefix leaves room for fewer symbols.<br>'
     +'<b>Solution — (a).</b> Both normal prefixes, $5.21\\;\\mu$s and $4.69\\;\\mu$s, are shorter than $9\\;\\mu$s, so the normal prefix is too short. $16.67\\;\\mu\\text{s}\\ge9\\;\\mu$s, so the extended prefix covers the echoes.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\text{normal:}&\\quad\\frac{7\\times66.67}{500}\\\\&=\\frac{466.7}{500}\\\\&=93.3\\%\\\\\\text{extended:}&\\quad\\frac{6\\times66.67}{500}\\\\&=\\frac{400.0}{500}\\\\&=80.0\\%\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> 16-QAM carries $4$ bits on each of the $20\\times12=240$ subcarriers in each symbol.'
     +'$$\\begin{aligned}\\text{normal:}&\\quad\\frac{240\\times7\\times4\\;\\text{bits}}{0.5\\;\\text{ms}}\\\\&=\\frac{6720\\;\\text{bits}}{0.5\\;\\text{ms}}\\\\&=13.44\\;\\text{Mb/s}\\\\\\text{extended:}&\\quad\\frac{240\\times6\\times4\\;\\text{bits}}{0.5\\;\\text{ms}}\\\\&=\\frac{5760\\;\\text{bits}}{0.5\\;\\text{ms}}\\\\&=11.52\\;\\text{Mb/s}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> The cost is $13.44-11.52=1.92$ Mb/s.'+'$$\\begin{aligned}\\frac{1.92}{13.44}&=\\frac17\\\\&=14.3\\%\\end{aligned}$$'+' It is the one symbol of seven that the longer prefixes use up.<br>'
     +'<b>Check.</b> The prefixes take $500-466.7=33.3\\;\\mu$s of the normal slot and $500-400.0=100.0\\;\\mu$s of the extended slot. The second is $6\\times16.67=100.0\\;\\mu$s, as it must be.',
  err:'Keeping the normal prefix because $4.69\\;\\mu$s is longer than a typical RMS delay spread. The last echo decides. Behind each of the six shorter prefixes, $4.31\\;\\mu$s of it falls into the next symbol.',
  teach:'Creative variant: the textbook has no LTE problem, so the shape follows its prefix-overhead problem. Part (d) shows that the cost is exactly one symbol in seven.',
  figSol:()=>{ const T = 2048/30.72, cpn = 144/30.72, cpe = 512/30.72;
    const a = oAx({h:260, xr:[0, 160], yr:[0, 4.8], yo:1, xlabel:'t\\;(\\mu\\text{s})', ylabel:'', xt:[0,40,80,120,160], yt:[]});
    slotRow(a, 1.9, 2.6, [160/30.72, cpn, cpn], T, 160); slotRow(a, 0.4, 1.1, [cpe, cpe, cpe], T, 160);
    [[T+160/30.72, 2.6], [cpe+T, 1.1]].forEach(([t, y]) => { a.poly([[a.X(t), a.Y(y+0.12)], [a.X(t+9), a.Y(y+0.12)]], {color:C.err, width:3.2}); });
    a.note(a.X(T+160/30.72+4.5), a.Y(3.25), '9\\;\\mu\\text{s}\\;\\text{echo}', {tex:true, color:C.err, anchor:'middle'});
    a.note(a.X(2), a.Y(2.6), '\\text{normal}', {tex:true, color:C.ink, anchor:'start', dy:-12});
    a.note(a.X(2), a.Y(1.1), '\\text{extended}', {tex:true, color:C.ink, anchor:'start', dy:-12});
    return panel(a.svg(), legend([['out','prefix'],['in','useful part'],['err','echo length']], 'tr')); } },

{ id:'D4-19', module:'M4', type:'lte', src:'Goldsmith P12.17',
  stem:'A 5G NR cell at $3.5$ GHz serves a train at $300$ km/h, and its last echo arrives $\\tau_{\\max}=2\\;\\mu$s after the first path. The spacing $\\Delta f=15\\times2^{\\mu}$ kHz may use $\\mu=0$, $1$ or $2$, with normal prefix $T_{cp}=144\\,T_u/2^{\\mu}$ and $T_u=1/30.72$ MHz. The leakage $1-\\operatorname{sinc}^2(\\delta)$ must stay below $0.5\\%$.',
  parts:['Find the maximum Doppler shift $f_D=v/\\lambda$.',
         'Find the prefix for each $\\mu$, and say which prefixes cover the echo.',
         'Find $\\delta=f_D/\\Delta f$ and the leakage for each $\\mu$, with $\\operatorname{sinc}(x)=\\sin(\\pi x)/(\\pi x)$.',
         'Which spacing meets both conditions?'],
  sol:'<b>Given.</b> $f_c=3.5$ GHz, $v=300$ km/h, $\\tau_{\\max}=2\\;\\mu$s, $\\mu\\in\\{0,1,2\\}$, $T_{cp}=144\\,T_u/2^{\\mu}$, leakage below $0.5\\%$.<br>'
     +'<b>Find.</b> $f_D$, the three prefixes, the three values of $\\delta$ and of the leakage, and the spacing to use.<br>'
     +'<b>Method.</b> A wider spacing shortens the prefix but makes the Doppler shift a smaller share of the spacing. So each spacing is tested against both conditions. The leakage uses $\\operatorname{sinc}(x)=\\sin(\\pi x)/(\\pi x)$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}v&=\\frac{300}{3.6}=83.33\\;\\text{m/s}\\\\\\lambda&=\\frac{3\\times10^{8}}{3.5\\times10^{9}}=0.08571\\;\\text{m}\\\\f_D&=\\frac{v}{\\lambda}=\\frac{83.33}{0.08571}=972.2\\;\\text{Hz}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $144\\,T_u=144/30.72\\;\\text{MHz}=4.69\\;\\mu$s, then halved for each step of $\\mu$: $4.69$, $2.34$ and $1.17\\;\\mu$s. The prefixes for $\\mu=0$ and $\\mu=1$ cover $2\\;\\mu$s; the one for $\\mu=2$ does not.<br>'
     +'<b>Solution — (c).</b> For $\\mu=1$, $\\delta=972.2/30\\,000=0.032407$.'
     +'The argument is $\\pi\\delta=0.10181$, and $\\operatorname{sinc}(x)=\\sin(\\pi x)/(\\pi x)$.'+'$$\\begin{aligned}\\operatorname{sinc}(0.032407)&=\\frac{\\sin(0.10181)}{0.10181}\\\\&=0.998273\\\\1-\\operatorname{sinc}^2(0.032407)&=1-0.99655\\\\&=0.00345\\end{aligned}$$'
     +'In the same way $\\mu=0$ gives $\\delta=0.0648$ and a leakage of $0.0137$, and $\\mu=2$ gives $\\delta=0.0162$ and $0.00086$.<br>'
     +'<b>Solution — (d).</b> $\\mu=0$ covers the echo but leaks $1.37\\%$. $\\mu=2$ leaks only $0.09\\%$ but its prefix is too short. Only $\\mu=1$, with $30$ kHz, meets both conditions.<br>'
     +'<b>Check.</b> The small-offset form $\\pi^2\\delta^2/3$ gives $9.870\\times0.001050/3=0.00345$ for $\\mu=1$, the same leakage.',
  err:'Using $1-\\operatorname{sinc}(\\delta)$, the loss in amplitude, as the leakage. For $\\mu=0$ it gives $0.69\\%$, about half the power leakage of $1.37\\%$.',
  teach:'Creative variant: the textbook has no NR problem, so the shape follows its problem on intercarrier interference. It repeats the trade-off of the NR worked example at a lower carrier with a faster user.',
  figSol:()=>{ const mus = [0, 1, 2], cps = mus.map(m => 144/30.72/Math.pow(2, m)), lk = mus.map(m => 100*(1-Math.pow(sinc(972.22/(15e3*Math.pow(2, m))), 2)));
    const lab = ['15','30','60'], cols = [C.err, C.out, C.err];
    const a = figBars(mus.map(m => [lab[m], cps[m], m === 2 ? C.err : C.out, P.fmt(cps[m], 2), m === 2]),
      {h:240, yr:[0, 5.6], xlabel:'\\Delta f\\;(\\text{kHz})', ylabel:'T_{cp}\\;(\\mu\\text{s})', yt:[0, 2, 4]});
    a.hline(a.Y(2), {color:C.err, dash:'6 4', opacity:1}); a.note(a.X(2.1), a.Y(2), '\\tau_{\\max}', {tex:true, color:C.err, dy:-9});
    const b = figBars(mus.map(m => [lab[m], lk[m], cols[m], P.fmt(lk[m], 2)+'\\%', m === 1]),
      {h:240, yr:[0, 1.95], xlabel:'\\Delta f\\;(\\text{kHz})', ylabel:'\\text{leakage}\\;(\\%)', yt:[0, 0.5, 1, 1.5]});
    b.hline(b.Y(0.5), {color:C.err, dash:'6 4', opacity:1}); b.note(b.X(2.1), b.Y(0.5), '0.5\\%', {tex:true, color:C.err, dy:-9});
    return a.svg() + b.svg(); } },

{ id:'D4-20', module:'M4', type:'lte', src:'Goldsmith P12.15',
  stem:'An LTE user is given $25$ resource-block pairs in every $1$ ms subframe of $14$ symbols. A pair is the same block of $12$ subcarriers at $15$ kHz in both $0.5$ ms slots. The first $3$ symbols of each subframe carry control data, not user data. Ignore every other overhead, such as reference signals.',
  parts:['Find the number of resource elements per block pair that carry user data.',
         'With 16-QAM and code rate $0.6$, find the user\'s data rate.',
         'With 64-QAM and code rate $0.75$, find the fewest resource-block pairs that give at least $20$ Mb/s.',
         'What bandwidth do those block pairs occupy?'],
  sol:'<b>Given.</b> $25$ resource-block pairs of $12$ subcarriers, the same in both slots. $14$ symbols per $1$ ms, $3$ of them control, no other overhead.<br>16-QAM at rate $0.6$, then 64-QAM at rate $0.75$; target $20$ Mb/s.<br>'
     +'<b>Find.</b> The user resource elements per block pair, the rate, the number of block pairs for $20$ Mb/s and their bandwidth.<br>'
     +'<b>Method.</b> A resource element is one subcarrier in one symbol and carries one modulation symbol. A resource block covers one slot, so a pair covers the $14$ symbols of a subframe. Count the elements of a pair left after the control region, then multiply by the bits per symbol and the code rate.<br>'
     +'<b>Solution — (a).</b> $$12\\times(14-3)=12\\times11=132\\;\\text{elements}$$<br>'
     +'<b>Solution — (b).</b> 16-QAM carries $4$ bits per element.'
     +'$$\\begin{aligned}\\text{bits per subframe}&=25\\times132\\times4\\times0.6=7920\\\\R&=\\frac{7920\\;\\text{bits}}{1\\;\\text{ms}}=7.92\\;\\text{Mb/s}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> One block pair now gives $132\\times6\\times0.75=594$ bits per ms, that is $0.594$ Mb/s.'
     +'$$\\begin{aligned}N_{\\text{RB}}&\\ge\\frac{20}{0.594}=33.7\\\\N_{\\text{RB}}&=34\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> The pairs use the same subcarriers in both slots, so the band is set by one slot.'+'$$\\begin{aligned}B&=34\\times12\\times15\\;\\text{kHz}\\\\&=34\\times180\\;\\text{kHz}\\\\&=6.12\\;\\text{MHz}\\end{aligned}$$<br>'
     +'<b>Check.</b> $34\\times0.594=20.20$ Mb/s meets the target, and $33\\times0.594=19.60$ Mb/s does not.',
  err:'Counting all $14$ symbols as user data, $168$ elements a block pair. That overstates the rate by $168/132=1.27$ times and gives $27$ block pairs, too few.',
  teach:'Creative variant: the textbook has no LTE problem, so the shape follows its OFDM rate count. It adds the control region to the resource-grid scene.',
  figSol:()=>{ const a = oAx({xr:[0, 14], yr:[0, 13.6], xo:1, xlabel:'\\text{OFDM symbol}', ylabel:'\\text{subcarrier}', xt:[0, 3, 7, 14], yt:[0, 6, 12]});
    a.rect(a.X(0), 0, a.X(3), 12, {fill:C.dec.mid, stroke:C.mid, width:2}); a.rect(a.X(3), 0, a.X(14), 12, {fill:C.dec.in, stroke:C.in, width:2});
    for(let s=0;s<14;s++) for(let k=0;k<12;k++) a.point(a.X(s+0.5), k+0.5, {r:2.2, color:s < 3 ? C.mid : C.in, ringw:0});
    a.note(a.X(1.5), 12.6, '\\text{control}', {tex:true, color:C.mid, anchor:'middle', fs:13});
    a.note(a.X(8.5), 12.6, '132\\;\\text{user elements}', {tex:true, color:C.in, anchor:'middle', fs:13});
    return a.svg(); } }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M4 = [

{ id:'m4-drill', module:'M4', nav:'Chapter 4 · practice questions',
  title:'Chapter 4 — practice questions',
  objective:'Twenty open-ended questions with worked solutions on ISI, zero-forcing and MMSE equalizers, OFDM numerology and the LTE and NR grids.',
  keywords:'practice questions chapter 4 intersymbol interference eye opening symbol time rule training zero forcing mmse noise enhancement error rate ofdm subcarriers cyclic prefix overhead wi-fi lte resource block nr numerology doppler',
  steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 4 · Practice D4-01 … D4-20'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. List the sample for every pattern of the interfering symbols. An equalizer changes both the ISI and the noise, so count both. The prefix must cover the last echo, not the RMS delay spread.'},
  {t:'rule', short:true},
  {t:'drill', module:'M4'}
]}

];
})();
