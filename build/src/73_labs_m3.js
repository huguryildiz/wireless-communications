/* ==========================================================================
   Chapter 3 laboratories.

   BE · Error rate in noise and in fading — the bit error rate of QPSK or
        16-QAM against the average SNR per bit, in noise and in Rayleigh
        fading, with the Rayleigh outage for the chosen threshold. Same
        curves and defaults as demos/ch3_ber.py.
   DV · Combining the branches — the SNR of each branch and of the combined
        output over time, and the outage against the threshold, for
        selection, equal-gain or maximal-ratio combining of one to four
        branches with a chosen correlation. Same model, Doppler shift and
        average SNR as demos/ch3_diversity.py.

   Every number a laboratory shows is computed from the definitions at the
   moment the control moves. The traces use the plane-wave constants of the
   demo. For independent branches the outage and the error rate come from
   closed forms where they exist (selection, maximal-ratio, two-branch
   equal-gain) and from a fixed set of simulated channel samples otherwise.
   ========================================================================== */
Object.assign(LABS, (function(){
  const T_ = (s, d=true) => LABS.KIT.T(s, d), M = LABS.KIT.M, GH = LABS.KIT.GH;
  const P = PLOT;
  const LOG = Math.log10, PI = Math.PI, EXP = Math.exp, SQ = Math.sqrt;
  const PHONE = () => APP.state.layout === 'phone';

  /* Gaussian tail Q(x) to double precision (West 2005) */
  const Q = x => { const z = Math.abs(x); let c;
    if(z > 37) c = 0;
    else { const e = Math.exp(-z*z/2);
      if(z < 7.07106781186547){
        let n = 3.52624965998911e-2*z + 0.700383064443688;
        n = n*z + 6.37396220353165; n = n*z + 33.912866078383; n = n*z + 112.079291497871;
        n = n*z + 221.213596169931; n = n*z + 220.206867912376;
        let d = 8.83883476483184e-2*z + 1.75566716318264;
        d = d*z + 16.064177579207; d = d*z + 86.7807322029461; d = d*z + 296.564248779674;
        d = d*z + 637.333633378831; d = d*z + 793.826512519948; d = d*z + 440.413735824752;
        c = e*n/d;
      } else { let b = z + 0.65; b = z + 4/b; b = z + 3/b; b = z + 2/b; b = z + 1/b; c = e/b/2.506628274631; }
    }
    return x >= 0 ? c : 1 - c; };
  const lin = d => Math.pow(10, d/10);
  const num = (v, d=1) => isFinite(v) ? v.toFixed(d) : '∞';
  /* a probability as TeX, such as 2.5\times10^{-3} */
  const sci = v => { if(!(v > 0)) return '<10^{-30}'; if(v < 1e-30) return '<10^{-30}';
    let e = Math.floor(LOG(v) + 1e-12), m = Math.round(v/Math.pow(10, e)*10)/10; if(m >= 10){ m = 1; e++; }
    return m.toFixed(1)+'\\times10^{'+e+'}'; };
  const binom = (n, k) => { let r = 1; for(let i=1;i<=k;i++) r = r*(n-k+i)/i; return r; };

  /* the bit error rates, written again here so a laboratory does not depend on a scene file */
  const berB = g => Q(SQ(2*g));
  const ber16 = g => { const a = SQ(0.8*g); return 0.75*Q(a) + 0.5*Q(3*a) - 0.25*Q(5*a); };
  const rayQ = (g, beta) => { const c = beta*g/2, mu = SQ(c/(1+c)); return 0.5/((1+c)*(1+mu)); };
  const rayB = g => rayQ(g, 2);
  const ray16 = g => 0.75*rayQ(g, 0.8) + 0.5*rayQ(g, 7.2) - 0.25*rayQ(g, 20);
  const mrcB = (g, N) => { const mu = SQ(g/(1+g)), u = 1/(2*(1+g)*(1+mu)), v = (1+mu)/2; let s = 0;
    for(let k=0;k<N;k++) s += binom(N-1+k, k)*Math.pow(v, k);
    return Math.pow(u, N)*s; };
  const scB = (g, N) => { let s = 0; for(let k=0;k<N;k++) s += Math.pow(-1, k)*binom(N-1, k)/(k+1)*rayB(g/(k+1)); return N*s; };
  const egc2B = g => { const w = 1/(1+g); return 0.5*w*w/(1+SQ(1-w*w)); };
  /* SNR in dB at which a BER function of the linear SNR reaches the target */
  const need = (f, t) => { let lo = -20, hi = 80; for(let i=0;i<100;i++){ const m = (lo+hi)/2; if(f(lin(m)) > t) lo = m; else hi = m; } return (lo+hi)/2; };

  /* one control row: a label, its live value and a range input */
  const slider = (k, label, min, max, step, val, unit) => `<div class="ctrl"><label>${label} <span class="val" data-out="${k}">${val}</span>${unit?' '+unit:''}</label>
    <input type="range" data-v="${k}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
  const seg = (k, label, opts) => `<div class="ctrl" style="grid-column:1/-1"><label>${label} <span class="seg">
    ${opts.map(([v, t]) => `<button data-seg="${k}" data-val="${v}">${t}</button>`).join('')}</span></label></div>`;
  const shell = (ctrls) => M(`
    <div class="cols c-7-5" style="gap:44px">
      <div class="col stack"><div class="plots" style="display:flex;flex-direction:column;gap:6px"></div></div>
      <div class="col stack">
        <div class="lab-eq eq key" style="padding:14px 20px"></div>
        <div class="ctrls">${ctrls}</div>
        <dl class="readout ro"></dl>
        <div class="derive stack"></div>
      </div></div>`);
  const wire = (root, st, draw) => {
    root.addEventListener('input', e=>{ const k = e.target.dataset.v; if(!k) return; st[k] = parseFloat(e.target.value); draw(root); });
    root.addEventListener('click', e=>{ const b = e.target.closest('[data-seg]'); if(!b) return; st[b.dataset.seg] = b.dataset.val; draw(root); });
    draw(root);
    root.redraw = () => draw(root);
  };
  const outs = (root, st, keys) => keys.forEach(([k, d])=>root.querySelectorAll(`[data-out="${k}"]`).forEach(o=>{ o.textContent = num(st[k], d); }));
  const pressed = (root, st) => root.querySelectorAll('[data-seg]').forEach(x=>x.setAttribute('aria-pressed', String(x.dataset.val===st[x.dataset.seg])));
  const lg = x => LOG(Math.max(x, 1e-12));

  /* =======================================================================
     BE · ERROR RATE IN NOISE AND IN FADING
     g is the SNR per bit, linear. QPSK has the BPSK curve per bit.
     ======================================================================= */
  const BE = (() => {
    const st = { mod:'qpsk', ch:'ray', snr:20, thr:10 };
    const F = { qpsk:{ awgn:berB, ray:rayB }, qam:{ awgn:ber16, ray:ray16 } };
    const pout = gap => 1 - EXP(-lin(-gap));
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?58:70, r:ph?16:26, t:20, b:40};
      const f = F[st.mod][st.ch], ber = f(lin(st.snr));
      const nAw = need(F[st.mod].awgn, 1e-3), nRy = need(F[st.mod].ray, 1e-3), nowNeed = st.ch === 'awgn' ? nAw : nRy;
      const a = P.Axes({w, h:ph?260:gh(300), xr:[0,40], yr:[-6,0], xlabel:'\\gamma_b\\;(\\text{dB})', ylabel:'P_b', pad, xstep:10,
        yticksOverride:[-5,-3,-1], ytickfmt:P.decade});
      [['qpsk','awgn',P.COL.in],['qam','awgn',P.COL.mid],['qpsk','ray',P.COL.err],['qam','ray',P.COL.h]].forEach(([m, c, col]) => {
        const on = m === st.mod && c === st.ch, g = F[m][c];
        a.curve(d => lg(g(lin(d))), {color:col, width:on ? 3.6 : 1.6, opacity:on ? 1 : 0.4, n:400, dash:m === 'qam' ? '6 4' : undefined}); });
      a.hline(-3, {color:P.COL.muted, dash:'3 3', opacity:0.7});
      a.point(st.snr, lg(ber), {color:P.COL.ink, r:5.5});
      /* the second plot: the Rayleigh outage against the average SNR */
      const b = P.Axes({w, h:ph?220:gh(220), xr:[0,40], yr:[-4,0], xlabel:'\\bar\\gamma\\;(\\text{dB})', ylabel:'P_{\\text{out}}', pad, xstep:10,
        yticksOverride:[-3,-2,-1], ytickfmt:P.decade});
      b.vline(st.thr, {color:P.COL.err, dash:'6 4', opacity:1});
      b.curve(d => LOG(pout(d - st.thr)), {color:P.COL.err, width:2.8, n:400});
      const po = pout(st.snr - st.thr);
      b.point(st.snr, LOG(po), {color:P.COL.ink, r:5.5});
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div><div class="plot-wrap">${b.svg()}</div>`;
      const tex = { qpsk:{ awgn:'P_b=Q\\big(\\sqrt{2\\gamma_b}\\big)', ray:'\\bar P_b=\\tfrac12\\Big(1-\\sqrt{\\tfrac{\\bar\\gamma_b}{1+\\bar\\gamma_b}}\\Big)' },
                    qam:{ awgn:'P_b=\\tfrac34Q(a)+\\tfrac12Q(3a)-\\tfrac14Q(5a),\\;a=\\sqrt{0.8\\gamma_b}', ray:'\\bar P_b=\\tfrac34F(0.4\\bar\\gamma_b)+\\tfrac12F(3.6\\bar\\gamma_b)-\\tfrac14F(10\\bar\\gamma_b)' } };
      root.querySelector('.lab-eq').innerHTML = T_(tex[st.mod][st.ch]);
      const spare = st.snr - nowNeed;
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>Bit error rate</dt><dd>$${sci(ber)}$</dd></div>
        <div><dt>Needed for $10^{-3}$</dt><dd>${num(nowNeed)} dB</dd></div>
        <div><dt>Fading penalty</dt><dd>${num(nRy - nAw)} dB</dd></div>
        <div><dt>Rayleigh outage</dt><dd class="${po < 0.02 ? 'okv' : 'errv'}">${num(po*100, po < 0.01 ? 2 : 1)} %</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ok"><span class="note-h">The link</span>At $${num(st.snr, 0)}$ dB the error rate is $${sci(ber)}$. ${spare >= 0
        ? `It meets $10^{-3}$ with $${num(spare)}$ dB to spare.` : `It misses $10^{-3}$ by $${num(-spare)}$ dB.`} With a threshold of $${num(st.thr, 0)}$ dB the Rayleigh outage is $${num(po*100, po < 0.01 ? 2 : 1)}\\%$.</div>`);
      outs(root, st, [['snr',0],['thr',0]]);
      pressed(root, st);
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${seg('mod', 'Modulation', [['qpsk','QPSK'],['qam','16-QAM']])}${seg('ch', 'Channel', [['awgn','Noise only'],['ray','Rayleigh']])}
        ${slider('snr','Average SNR per bit',0,40,1,st.snr,'dB')}${slider('thr','Outage threshold',0,20,1,st.thr,'dB')}`);
      wire(root, st, draw);
    }};
  })();

  /* =======================================================================
     DV · COMBINING THE BRANCHES
     Branch i is sqrt(rho) base_0 + sqrt(1 - rho) base_i, each base a sum of
     32 plane waves at 3 Hz Doppler. Output SNR relative to one branch's mean:
     SC max p, EGC (sum of amplitudes)^2 / N, MRC sum p.
     ======================================================================= */
  const DV = (() => {
    const COSA = [[0.992477, 0.931414, 0.855125, 0.806098, 0.664228, 0.405501, 0.381728, 0.035095, -0.155866, -0.284254, -0.436945, -0.600173, -0.741593, -0.876786, -0.957199, -0.996159, -0.980957, -0.938689, -0.87036, -0.708638, -0.67659, -0.529144, -0.26907, -0.186621, 0.007006, 0.293081, 0.465534, 0.695513, 0.788857, 0.883225, 0.956762, 0.989105], [0.996265, 0.970527, 0.890784, 0.820771, 0.560811, 0.519984, 0.257852, 0.136931, -0.170783, -0.320612, -0.406429, -0.685273, -0.825416, -0.916496, -0.960824, -0.985956, -0.999286, -0.929204, -0.877032, -0.811256, -0.574353, -0.446703, -0.277163, -0.12216, 0.080603, 0.240978, 0.389576, 0.689714, 0.768975, 0.886292, 0.946223, 0.998808], [0.99938, 0.965276, 0.837085, 0.763796, 0.658351, 0.510473, 0.204318, 0.10886, -0.191313, -0.2932, -0.475058, -0.692598, -0.802361, -0.889275, -0.95266, -0.999714, -0.996735, -0.929577, -0.918632, -0.781657, -0.631427, -0.391566, -0.336705, -0.038075, 0.132435, 0.330798, 0.493688, 0.703147, 0.751755, 0.872331, 0.938389, 0.982679], [0.999971, 0.951638, 0.910917, 0.750387, 0.704175, 0.503866, 0.20695, 0.090512, -0.158681, -0.319832, -0.490462, -0.586395, -0.782194, -0.835774, -0.972446, -0.999969, -0.985974, -0.978794, -0.89641, -0.795182, -0.691285, -0.449329, -0.233931, -0.134343, 0.168603, 0.345588, 0.405984, 0.674008, 0.818445, 0.852361, 0.961038, 0.997485], [0.999872, 0.941363, 0.874498, 0.797357, 0.696259, 0.425214, 0.358781, 0.169374, -0.025657, -0.210714, -0.540195, -0.59873, -0.748344, -0.91082, -0.96351, -0.98729, -0.996358, -0.932361, -0.893191, -0.746087, -0.693539, -0.431576, -0.237935, -0.034204, 0.131993, 0.265905, 0.394301, 0.637239, 0.804079, 0.851699, 0.942613, 0.995855]];
const PHA = [[0.074104, 1.208898, 4.348166, 1.260449, 2.321865, 0.023463, 5.215344, 0.970508, 1.681376, 5.53129, 3.20311, 5.322802, 4.019462, 4.660684, 0.574884, 3.400107, 3.190427, 5.474787, 2.269889, 3.758501, 0.372289, 2.435562, 2.029697, 0.943733, 5.129204, 2.384131, 6.149654, 3.707027, 3.801681, 4.008651, 4.250262, 0.947429], [0.158317, 2.338509, 0.190697, 0.772154, 6.076772, 4.132833, 2.690587, 3.290756, 5.484022, 2.162739, 3.708908, 4.295716, 2.233131, 3.261592, 4.808191, 5.712542, 0.949152, 5.864847, 0.03254, 4.731097, 5.09269, 0.859314, 2.632049, 5.122406, 0.089669, 3.948743, 4.982715, 3.223297, 4.560646, 1.422661, 1.247345, 2.281594], [1.337742, 5.752032, 5.278936, 0.706266, 3.793656, 3.01088, 3.736515, 4.142347, 1.926798, 6.040346, 2.926959, 3.946474, 3.991244, 1.155411, 0.388712, 2.585636, 4.800543, 5.12219, 4.586658, 0.711288, 5.738778, 5.039344, 5.514697, 3.288017, 5.753107, 0.293125, 0.19031, 0.127018, 1.588192, 1.56181, 1.178118, 3.562917], [3.82856, 0.604729, 4.154388, 3.970689, 5.176625, 5.048619, 2.055658, 4.536757, 5.449239, 5.610556, 1.014812, 0.167776, 4.089144, 1.348851, 3.541893, 5.936382, 2.383335, 1.588229, 2.868337, 4.129585, 0.635224, 2.391285, 0.840195, 4.162272, 5.218515, 2.367842, 2.33561, 3.389915, 1.351248, 1.55452, 2.072523, 2.87409], [4.701906, 5.633421, 0.790057, 1.157804, 5.023639, 4.049649, 4.530006, 6.262898, 5.901042, 5.296883, 4.882763, 2.481979, 4.028961, 1.158906, 4.772044, 4.760711, 4.532031, 2.794755, 2.376177, 2.637499, 0.209477, 5.30502, 3.40781, 2.434851, 3.443366, 4.534199, 2.396789, 5.219069, 5.777159, 2.434309, 0.865924, 4.777566]];

    const FD = 3, T = 4, AVG = 20, THR = -10;
    const st = { kind:'mrc', n:2, rho:0 };
    /* a fixed set of channel samples, drawn once, for the cases with no closed form */
    const MS = 200000; let SAMP = null;
    const samples = () => { if(SAMP) return SAMP;
      let a = 20260719>>>0;
      const u = () => { a = (a + 0x6D2B79F5)>>>0; let t = a; t = Math.imul(t ^ (t>>>15), t | 1); t ^= t + Math.imul(t ^ (t>>>7), t | 61); return ((t ^ (t>>>14))>>>0) / 4294967296; };
      SAMP = []; for(let b=0;b<5;b++){ const re = new Float64Array(MS), im = new Float64Array(MS);
        for(let i=0;i<MS;i++){ const r = SQ(-Math.log(u()+1e-300)), th = 2*PI*u(); re[i] = r*Math.cos(th); im[i] = r*Math.sin(th); } SAMP.push([re, im]); }
      return SAMP; };
    /* the output SNR (relative to one branch's mean) of the three rules */
    const comb = (kind, p, amp) => { const n = p.length; let s = 0, m = 0, e = 0;
      for(let i=0;i<n;i++){ s += p[i]; if(p[i] > m) m = p[i]; e += amp[i]; }
      return kind === 'sc' ? m : kind === 'egc' ? e*e/n : s; };
    /* closed forms for independent branches; null where none exists */
    const exactOut = (kind, n, x) => { if(n === 1) return 1 - EXP(-x);
      if(kind === 'sc') return Math.pow(1 - EXP(-x), n);
      if(kind === 'mrc'){ let s = 0, t = 1; for(let k=0;k<n;k++){ if(k) t *= x/k; s += t; } return 1 - EXP(-x)*s; }
      if(kind === 'egc' && n === 2) return 1 - EXP(-2*x) - SQ(PI*x)*EXP(-x)*(1 - 2*Q(SQ(2*x)));
      return null; };
    const exactBer = (kind, n, g) => n === 1 ? rayB(g) : kind === 'sc' ? scB(g, n) : kind === 'mrc' ? mrcB(g, n) : kind === 'egc' && n === 2 ? egc2B(g) : null;
    const exactGain = (kind, n) => kind === 'sc' ? Array.from({length:n}, (_, i) => 1/(i+1)).reduce((a, b) => a + b, 0) : kind === 'egc' ? 1 + (n-1)*PI/4 : n;
    /* the sorted output samples for the present state */
    const RHO = () => st.n > 1 ? st.rho : 0;
    let cache = null, cacheKey = '';
    const outSamples = () => { const key = st.kind+st.n+RHO(); if(cacheKey === key) return cache;
      const S = samples(), n = st.n, sr = SQ(RHO()), sq = SQ(1 - RHO()), out = new Float64Array(MS), one = new Float64Array(MS), p = new Array(n), am = new Array(n);
      let sum = 0;
      for(let i=0;i<MS;i++){
        for(let b=0;b<n;b++){ const re = sr*S[0][0][i] + sq*S[b+1][0][i], im = sr*S[0][1][i] + sq*S[b+1][1][i]; p[b] = re*re + im*im; am[b] = SQ(p[b]); }
        out[i] = comb(st.kind, p, am); sum += out[i];
        one[i] = p[0]; }
      cache = { sorted:out.slice().sort(), one:one.slice().sort(), mean:sum/MS, out }; cacheKey = key; return cache; };
    const frac = (arr, x) => { let lo = 0, hi = arr.length; while(lo < hi){ const m = (lo+hi)>>1; if(arr[m] < x) lo = m+1; else hi = m; } return lo/arr.length; };
    /* the plane-wave branch gains over time */
    const base = (b, t) => { let re = 0, im = 0;
      for(let k=0;k<32;k++){ const ang = 2*PI*COSA[b][k]*FD*t + PHA[b][k]; re += Math.cos(ang); im += Math.sin(ang); }
      return [re/SQ(32), im/SQ(32)]; };
    const branches = t => { const b0 = base(0, t), sr = SQ(RHO()), sq = SQ(1 - RHO()), r = [];
      for(let i=0;i<st.n;i++){ const bi = base(i+1, t); r.push([sr*b0[0] + sq*bi[0], sr*b0[1] + sq*bi[1]]); } return r; };
    const dbv = x => 10*LOG(x + 1e-9);
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?50:64, r:ph?16:26, t:20, b:40};
      /* top: the SNR of every branch and of the output over time */
      const a = P.Axes({w, h:ph?240:gh(280), xr:[0,T], yr:[-5,35], xlabel:'t\\;(\\text{s})', ylabel:'\\text{SNR}\\;(\\text{dB})', pad, xstep:1, yticksOverride:[0,10,20,30]});
      a.hline(AVG + THR, {color:P.COL.err, dash:'6 4', opacity:1});
      const N = 700, brs = [], outp = [];
      for(let k=0;k<=N;k++){ const t = T*k/N, r = branches(t), p = r.map(h => h[0]*h[0] + h[1]*h[1]), am = p.map(SQ);
        brs.push(p.map(v => [t, AVG + dbv(v)])); outp.push([t, AVG + dbv(comb(st.kind, p, am))]); }
      for(let i=0;i<st.n;i++) a.poly(brs.map(row => row[i]), {color:P.COL.mid, width:1.2});
      a.poly(outp, {color:P.COL.out, width:3});
      /* bottom: the outage against the threshold below the average */
      const b = P.Axes({w, h:ph?220:gh(240), xr:[0,30], yr:[-5,0], xlabel:'\\text{threshold below the average}\\;(\\text{dB})', ylabel:'P_{\\text{out}}', pad:Object.assign({}, pad, {l:ph?58:70}), xstep:10,
        yticksOverride:[-4,-3,-2], ytickfmt:P.decade});
      const exact = RHO() === 0 && exactOut(st.kind, st.n, 1) !== null;
      let S = null; if(!exact || RHO() !== 0) S = outSamples();
      const ps = x => exact ? exactOut(st.kind, st.n, lin(x)) : frac(S.sorted, lin(x));
      b.curve(d => lg(1 - EXP(-lin(-d))), {color:P.COL.in, width:2, dash:'6 4', n:300});
      b.curve(d => Math.max(lg(ps(-d)), -5.5), {color:P.COL.err, width:3, n:300});
      b.vline(-THR, {color:P.COL.muted, dash:'3 3', opacity:0.8});
      const po = ps(THR), p1 = 1 - EXP(-lin(THR));
      b.point(-THR, lg(po), {color:P.COL.ink, r:5.5});
      const g = lin(AVG), eb = RHO() === 0 ? exactBer(st.kind, st.n, g) : null;
      let ber = eb, gain = RHO() === 0 ? exactGain(st.kind, st.n) : null, sim = false;
      if(ber === null || gain === null){ S = S || outSamples(); sim = true;
        if(gain === null) gain = S.mean;
        if(ber === null){ let s = 0; for(let i=0;i<MS;i++) s += Q(SQ(2*g*S.out[i])); ber = s/MS; } }
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div><div class="plot-wrap">${b.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_(st.kind === 'sc' ? '\\gamma_\\Sigma=\\max_i\\gamma_i' : st.kind === 'egc' ? '\\gamma_\\Sigma=\\frac1N\\Big(\\sum_i\\sqrt{\\gamma_i}\\Big)^2' : '\\gamma_\\Sigma=\\sum_i\\gamma_i');
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>Mean output SNR gain</dt><dd class="okv">${num(10*LOG(gain), 2)} dB</dd></div>
        <div><dt>Outage at $-10$ dB</dt><dd>${po < 1e-4 ? (!exact || RHO() !== 0 ? '$<10^{-2}$' : '$' + sci(po*100) + '$') : num(po*100, po < 0.01 ? 2 : 1)} %</dd></div>
        <div><dt>Bit error rate at $20$ dB</dt><dd>$${sim && ber < 20/MS ? '<' + sci(20/MS) : sci(ber)}$</dd></div>
        <div><dt>One branch: outage, rate</dt><dd>${num(p1*100, 1)} %, $${sci(rayB(g))}$</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ok"><span class="note-h">${st.n} branch${st.n > 1 ? 'es' : ''}, correlation ${num(RHO(), 2)}</span>The mean output SNR is $${num(10*LOG(gain), 2)}$ dB above one branch. ${RHO() > 0 ? 'Correlated branches fade together, so the outage falls less. ' : ''}${sim ? 'The outage and the error rate are estimates from a fixed set of $200\\,000$ simulated channel samples.' : 'The outage and the error rate are exact for independent branches.'}</div>`);
      outs(root, st, [['n',0],['rho',2]]);
      pressed(root, st);
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${seg('kind', 'Combiner', [['sc','SC'],['egc','EGC'],['mrc','MRC']])}
        ${slider('n','Branches $N$',1,4,1,st.n,'')}${slider('rho','Correlation $\\rho$',0,1,0.05,st.rho,'')}`);
      wire(root, st, draw);
    }};
  })();

  return { BE, DV };
})());
