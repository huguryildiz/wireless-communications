/* ==========================================================================
   Chapter 5 laboratories.

   SS · Spreading and processing gain — 400 BPSK bits spread by a long random
        code of N chips per bit, a tone jammer and noise of standard
        deviation 0.5 per chip. The spectrum at the receiver and after
        despreading. Same model and defaults as demos/ch5_dsss.py.
   CD · CDMA with several users — user 1 among K equal-power users, random
        codes, Walsh codes aligned and Walsh codes late by random chip
        offsets, at Eb/N0 = 10 dB over 6000 bits. Same model and defaults as
        demos/ch5_cdma.py.

   Every point comes from a seeded generator, so every visit shows the same
   run. The line in the CDMA laboratory is the Gaussian estimate for random
   codes, Q(1 / sqrt((K-1)/N + N0/(2 Eb))).
   ========================================================================== */
Object.assign(LABS, (function(){
  const T_ = (s, d=true) => LABS.KIT.T(s, d), M = LABS.KIT.M, GH = LABS.KIT.GH;
  const P = PLOT;
  const LOG = Math.log10, PI = Math.PI, SQ = Math.sqrt;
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
  const lg = x => LOG(Math.max(x, 1e-12));
  /* a probability as TeX, such as 2.5\times10^{-3} */
  const sci = v => { if(!(v > 0)) return '<10^{-30}'; if(v < 1e-30) return '<10^{-30}';
    let e = Math.floor(LOG(v) + 1e-12), m = Math.round(v/Math.pow(10, e)*10)/10; if(m >= 10){ m = 1; e++; }
    return m.toFixed(1)+'\\times10^{'+e+'}'; };
  /* a seeded generator, so every visit shows the same points */
  function urand(seed){ let a = seed>>>0; return () => { a = (a + 0x6D2B79F5)>>>0; let t = a;
    t = Math.imul(t ^ (t>>>15), t | 1); t ^= t + Math.imul(t ^ (t>>>7), t | 61); return ((t ^ (t>>>14))>>>0) / 4294967296; }; }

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

  /* =======================================================================
     SS · SPREADING AND PROCESSING GAIN
     400 bits, a long random code, noise of standard deviation 0.5 a chip,
     a tone of amplitude sqrt(2 J) at 0.113 cycles a chip. The spectra are
     averages of Hann-windowed periodograms of 1024 chips.
     ======================================================================= */
  const SS = (() => {
    const NB = 400, NOISE = 0.5, FJ = 0.113, NF = 1024, NMAX = 256, LEVEL_SHIFT = 40;
    const st = { n:2, j:12 };
    const u = urand(5), gauss = () => SQ(-2*Math.log(u()+1e-12))*Math.cos(2*PI*u());
    /* the draws are made once for the longest code; a shorter code uses the first chips */
    const bits = Array.from({length:NB}, () => u() < 0.5 ? -1 : 1);
    const code = new Int8Array(NB*NMAX), nz = new Float64Array(NB*NMAX);
    for(let i=0;i<code.length;i++){ code[i] = u() < 0.5 ? -1 : 1; nz[i] = gauss(); }
    const win = Float64Array.from({length:NF}, (_, i) => 0.5 - 0.5*Math.cos(2*PI*i/NF));
    let wsum = 0; win.forEach(v => { wsum += v*v; });
    /* in-place radix-2 FFT */
    function fft(re, im){
      const n = re.length;
      for(let i=1, j=0;i<n;i++){ let bit = n >> 1; for(;j & bit;bit >>= 1) j ^= bit; j ^= bit;
        if(i < j){ [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
      for(let len=2;len<=n;len <<= 1){
        const ang = -2*PI/len, wr = Math.cos(ang), wi = Math.sin(ang);
        for(let i=0;i<n;i += len){ let cr = 1, ci = 0;
          for(let k=0;k<len/2;k++){
            const a = i+k, b = i+k+len/2, xr = re[b]*cr - im[b]*ci, xi = re[b]*ci + im[b]*cr;
            re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
            const t = cr*wr - ci*wi; ci = cr*wi + ci*wr; cr = t; } } }
    }
    /* average periodogram in dB at the frequencies 0 to 0.5 cycles a chip */
    function psd(x){
      const nb = Math.floor(x.length/NF), acc = new Float64Array(NF/2 + 1);
      for(let b=0;b<nb;b++){
        const re = new Float64Array(NF), im = new Float64Array(NF);
        for(let i=0;i<NF;i++) re[i] = x[b*NF + i]*win[i];
        fft(re, im);
        for(let k=0;k<=NF/2;k++) acc[k] += re[k]*re[k] + im[k]*im[k];
      }
      return Array.from(acc, (v, k) => [k/NF, 10*LOG(v/nb/wsum + 1e-12)]);
    }
    const cache = {};
    function run(N, jd){
      const key = N + ':' + jd; if(cache[key]) return cache[key];
      const L = NB*N, rx = new Float64Array(L), des = new Float64Array(L), amp = SQ(2*lin(jd));
      for(let i=0;i<L;i++){
        const tx = bits[Math.floor(i/N)]*code[i];
        rx[i] = tx + amp*Math.cos(2*PI*FJ*i + 0.7) + NOISE*nz[i];
        des[i] = rx[i]*code[i];
      }
      let err = 0;
      for(let b=0;b<NB;b++){ let s = 0; for(let k=0;k<N;k++) s += des[b*N + k]; if((s >= 0 ? 1 : -1) !== bits[b]) err++; }
      return (cache[key] = { p1:psd(rx), p2:psd(des), err });
    }
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?58:70, r:ph?16:26, t:20, b:40};
      const N = Math.pow(2, st.n), jd = st.j, r = run(N, jd), J = lin(jd), pb = Q(SQ(N/(J + NOISE*NOISE)));
      const mk = (pts, col, yl) => { const a = P.Axes({w, h:ph?220:gh(220), xr:[0,0.5], yr:[0,100], xlabel:'f\\;(\\text{cycles per chip})', ylabel:yl, pad, xstep:0.25, xticksOverride:[0,0.25,0.5], yticksOverride:[20,40,60,80]});
        a.poly(pts.map(p => [p[0], p[1] + LEVEL_SHIFT]), {color:col, width:1.8}); return a; };
      const a = mk(r.p1, P.COL.err, '\\text{receiver}\\;(\\text{dB})');
      a.note(FJ + 0.03, 94, '\\text{jammer}', {tex:true, color:P.COL.err, anchor:'start', fs:13});
      const b = mk(r.p2, P.COL.out, '\\text{despread}\\;(\\text{dB})');
      b.note(0.03, 94, '\\text{data}', {tex:true, color:P.COL.out, anchor:'start', fs:13});
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div><div class="plot-wrap">${b.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_('P_b=Q\\Big(\\sqrt{N/(J+\\sigma^2)}\\Big)');
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>Processing gain</dt><dd>${num(10*LOG(N), 1)} dB</dd></div>
        <div><dt>Errors in ${NB} bits</dt><dd class="${r.err ? 'errv' : 'okv'}">${r.err}</dd></div>
        <div><dt>Gaussian estimate of $P_b$</dt><dd>$${sci(pb)}$</dd></div>
        <div><dt>Expected errors, Gaussian</dt><dd>${num(NB*pb, 1)}</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ${pb < 0.01 ? 'ok' : 'warn'}"><span class="note-h">${pb < 0.01 ? 'The gain wins' : 'The jammer wins'}</span>${pb < 0.01
        ? 'After despreading the jammer is spread over the band, so only a share $J/N$ of its power lands on the data.'
        : 'The code is too short for this jammer. A tone of power $J$ leaves the despreader with $J/N$, which is not small against the signal.'}</div>`);
      outs(root, st, [['n',0],['j',0]]);
      root.querySelectorAll('[data-out="n"]').forEach(o => { o.textContent = String(N); });
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${slider('n','Spreading factor $N$',2,8,1,st.n,'')}${slider('j','Jammer power $J$',0,30,1,st.j,'dB')}`);
      wire(root, st, draw);
    }};
  })();

  /* =======================================================================
     CD · CDMA WITH SEVERAL USERS
     User 1 sends BPSK. The other K-1 users have the same power. The output
     of the despreader of user 1 is y = b + I + n, with the noise standard
     deviation sqrt(1/(2 Eb/N0)) for Eb = 1.
     ======================================================================= */
  const CD = (() => {
    const NBITS = 6000, EBN0 = 10, SDN = SQ(1/(2*lin(EBN0)));
    const st = { n:5, k:8, mode:'rand' };
    const walshEl = (i, j) => { let v = i & j, p = 0; while(v){ p ^= v & 1; v >>= 1; } return p ? -1 : 1; };
    /* the sum of N random +-1 products: N minus twice the number of ones among N random bits */
    const randSum = (u, N) => { let ones = 0, left = N;
      while(left > 0){ const m = Math.min(32, left); let x = Math.floor(u()*4294967296) >>> 0;
        if(m < 32) x &= (1 << m) - 1;
        x = x - ((x >>> 1) & 0x55555555); x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
        ones += (((x + (x >>> 4)) & 0x0F0F0F0F) * 0x01010101) >>> 24; left -= m; }
      return N - 2*ones; };
    const cache = {};
    function simulate(N, K, mode){
      const key = N + ':' + K + ':' + mode; if(cache[key]) return cache[key];
      const u = urand(2), g = () => SQ(-2*Math.log(u()+1e-12))*Math.cos(2*PI*u());
      const bits = new Int8Array(NBITS), y = new Float64Array(NBITS);
      for(let i=0;i<NBITS;i++){ bits[i] = u() < 0.5 ? -1 : 1; y[i] = bits[i] + SDN*g(); }
      for(let k=1;k<K;k++){
        if(mode === 'rand'){
          for(let i=0;i<NBITS;i++){ const b = u() < 0.5 ? -1 : 1; y[i] += b*randSum(u, N)/N; }
        } else {
          /* row 0, the all-ones row, is used last */
          const row = i => (i % N === N-1) ? 0 : (i % N) + 1;
          const c = Array.from({length:N}, (_, j) => walshEl(row(k), j)), c1 = Array.from({length:N}, (_, j) => walshEl(row(0), j));
          if(mode === 'al'){
            let d = 0; for(let j=0;j<N;j++) d += c1[j]*c[j];
            for(let i=0;i<NBITS;i++) y[i] += (u() < 0.5 ? -1 : 1)*d/N;
          } else {
            const sh = 1 + Math.floor(u()*(N-1));
            let A = 0, B = 0;
            for(let j=0;j<sh;j++) A += c1[j]*c[N - sh + j];
            for(let j=sh;j<N;j++) B += c1[j]*c[j - sh];
            for(let i=0;i<NBITS;i++){ const b = u() < 0.5 ? -1 : 1, bp = u() < 0.5 ? -1 : 1; y[i] += (bp*A + b*B)/N; }
          }
        }
      }
      let err = 0; for(let i=0;i<NBITS;i++) if((y[i] >= 0 ? 1 : -1) !== bits[i]) err++;
      return (cache[key] = { y, err });
    }
    const gaussPb = (N, K) => Q(1/SQ((K-1)/N + 1/(2*lin(EBN0))));
    const names = { rand:'random codes', al:'Walsh codes, aligned', un:'Walsh codes, not aligned' };
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?58:70, r:ph?16:26, t:20, b:40};
      const N = Math.pow(2, st.n), mode = st.mode;
      /* the number of users cannot pass the code length: the slider follows it */
      const ks = root.querySelector('[data-v="k"]'); if(ks){ ks.max = N; if(st.k > N){ st.k = N; ks.value = N; } }
      const K = Math.min(st.k, N), r = simulate(N, K, mode), ber = r.err/NBITS;
      pressed(root, st);
      const a = P.Axes({w, h:ph?220:gh(220), xr:[1,N], yr:[-5,-0.02], xlabel:'K', ylabel:'P_b', pad, xstep:N/2, xticksOverride:[1, N/2, N], yticksOverride:[-4,-2], ytickfmt:P.decade});
      a.curve(k => { const v = lg(gaussPb(N, k)); return v < -5 ? NaN : v; }, {color:P.COL.in, width:2.6, n:300});
      a.hline(-2, {color:P.COL.muted, dash:'3 3', opacity:0.7});
      a.point(K, Math.max(lg(ber), -5), {color:P.COL.err, r:6});
      /* the histogram of the despread values */
      let mxa = 0; r.y.forEach(v => { mxa = Math.max(mxa, Math.abs(v)); });
      const hi = Math.max(2.5, Math.ceil(mxa*2)/2), lo = -hi, nb = Math.round(hi*20), cnt = new Array(nb).fill(0);
      const tk = []; for(let v=-Math.floor(hi); v<=Math.floor(hi); v += (hi > 4 ? 2 : 1)) if(v) tk.push(v);
      r.y.forEach(v => { const i = Math.floor((v - lo)/(hi - lo)*nb); if(i >= 0 && i < nb) cnt[i]++; });
      const mx = Math.max(...cnt), ym = Math.max(50, Math.ceil(mx*1.1/50)*50);
      const b = P.Axes({w, h:ph?220:gh(220), xr:[lo,hi], yr:[0,ym], xlabel:'y', ylabel:'\\text{count}', pad, xstep:1, xticksOverride:tk, yticksOverride:[0,ym]});
      cnt.forEach((c, i) => { if(c) b.rect(lo + i*(hi-lo)/nb, 0, lo + (i+1)*(hi-lo)/nb, c, {fill: ber < 0.01 ? P.COL.out : P.COL.err}); });
      b.vline(0, {color:P.COL.ink, dash:'3 3', opacity:0.8});
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div><div class="plot-wrap">${b.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_(mode === 'un' ? 'y=b_1+\\frac1N\\sum_{k=2}^{K}\\big(b_k^{\\prime}P_k+b_k\\,C_k\\big)+n' : 'y=b_1+\\sum_{k=2}^{K}b_k\\,\\rho_{1k}+n');
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>Code length, users</dt><dd>${N}, ${K}</dd></div>
        <div><dt>Errors in ${NBITS} bits</dt><dd class="${ber < 0.01 ? 'okv' : 'errv'}">${r.err}</dd></div>
        <div><dt>Error rate of this run</dt><dd>${r.err ? '$'+sci(ber)+'$' : '0'}</dd></div>
        <div><dt>Gaussian estimate, random codes</dt><dd>$${sci(gaussPb(N, K))}$</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ${mode === 'un' ? 'warn' : 'ok'}"><span class="note-h">${names[mode].charAt(0).toUpperCase() + names[mode].slice(1)}</span>${
        mode === 'rand' ? 'Each interferer adds a variance $1/N$, so the error rate follows the line.'
        : mode === 'al' ? 'Aligned Walsh codes are orthogonal. Only the noise causes errors, up to $K=N$ users. A run with no errors sits at the foot of the plot.'
        : 'A user that is late by some chips leaks its previous bit into the despreader of user 1, through the partial correlations $P_k$ (previous bit) and $C_k$ (current bit) of the two codes. For some offsets both are zero, so the clusters spread only for others.'}</div>`);
      outs(root, st, [['n',0],['k',0]]);
      root.querySelectorAll('[data-out="n"]').forEach(o => { o.textContent = String(N); });
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${slider('n','Code length $N$',3,7,1,st.n,'')}${slider('k','Users $K$',1,128,1,st.k,'')}
        ${seg('mode','Codes',[['rand','Random'],['al','Walsh, aligned'],['un','Walsh, late']])}`);
      wire(root, st, draw);
    }};
  })();

  return { SS, CD };
})());
