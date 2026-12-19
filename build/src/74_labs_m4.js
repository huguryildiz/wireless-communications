/* ==========================================================================
   Chapter 4 laboratories.

   EQ · Equalizer and the eye — the channel [0.5e, 1, 0.4e] scaled to unit
        energy, the two 31-tap equalizers designed for it, and the BPSK error
        rate against the SNR with no equalizer, zero-forcing, MMSE and a link
        without ISI. Same channel, taps, delay and defaults as
        demos/ch4_equalizer.py.
   OF · OFDM and the cyclic prefix — 64 subcarriers of QPSK through a
        three-path channel with a prefix of the chosen length. Same channel
        and defaults as demos/ch4_ofdm.py.

   Every number a laboratory shows is computed from the definitions at the
   moment a control moves. The error rate is averaged exactly over the noise
   and over the symbol patterns of the largest ISI taps; the small remaining
   taps are summed as Gaussian noise. The OFDM points come from a fixed set of
   QPSK symbols and noise samples drawn with a seeded generator.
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
  const lg = x => LOG(Math.max(x, 1e-12));

  /* one control row: a label, its live value and a range input */
  const slider = (k, label, min, max, step, val, unit) => `<div class="ctrl"><label>${label} <span class="val" data-out="${k}">${val}</span>${unit?' '+unit:''}</label>
    <input type="range" data-v="${k}" min="${min}" max="${max}" step="${step}" value="${val}"></div>`;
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
    draw(root);
    root.redraw = () => draw(root);
  };
  const outs = (root, st, keys) => keys.forEach(([k, d])=>root.querySelectorAll(`[data-out="${k}"]`).forEach(o=>{ o.textContent = num(st[k], d); }));

  /* =======================================================================
     EQ · EQUALIZER AND THE EYE
     Channel taps [0.5e, 1, 0.4e] / norm, a 31-tap equalizer with the centre
     delay D = 16, BPSK with unit symbols, noise variance 1/(2 snr) a sample.
     ======================================================================= */
  const EQ = (() => {
    const st = { e:1, snr:20 }, NT = 31, SN = [];
    for(let s=0;s<=35;s++) SN.push(s);
    const chan = e => { const h = [0.5*e, 1, 0.4*e], n = SQ(h.reduce((a, v) => a + v*v, 0)); return h.map(v => v/n); };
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
    /* the equalizer taps: snr = null gives zero-forcing, else MMSE at that linear SNR */
    function design(h, snr){
      const M_ = h.length, D = Math.floor((NT + M_ - 1)/2), s2 = snr == null ? 0 : 1/(2*snr);
      const r = m => { let s = 0; for(let k=0;k+m<M_;k++) s += h[k]*h[k+m]; return s; };
      const A = [], b = [];
      for(let i=0;i<NT;i++){ A.push([]); for(let j=0;j<NT;j++) A[i].push(r(Math.abs(i-j)) + (i === j ? s2 + 1e-12 : 0));
        b.push(D-i >= 0 && D-i < M_ ? h[D-i] : 0); }
      return { g:solve(A, b), D };
    }
    /* the bit error rate: exact over the noise and over the patterns of the 12 largest ISI taps,
       the rest of the ISI taken as Gaussian */
    function ber(h, g, D, snr){
      const c = conv(g, h), sd2 = g.reduce((a, v) => a + v*v, 0)/(2*snr);
      const idx = c.map((v, i) => i).filter(i => i !== D).sort((i, j) => Math.abs(c[j]) - Math.abs(c[i]));
      let vals = [0]; idx.slice(0, 12).forEach(i => { vals = vals.map(v => v + c[i]).concat(vals.map(v => v - c[i])); });
      let sr = 0; idx.slice(12).forEach(i => { sr += c[i]*c[i]; });
      const sd = SQ(sd2 + sr); let s = 0; vals.forEach(v => { s += Q((c[D] + v)/sd); });
      return s/vals.length;
    }
    const eye = (c, D) => { let o = 0; c.forEach((v, i) => { if(i !== D) o += Math.abs(v); }); return (Math.abs(c[D]) - o)/Math.abs(c[D]); };
    const gdb = (taps, w) => { let re = 0, im = 0; taps.forEach((t, k) => { re += t*Math.cos(w*k); im -= t*Math.sin(w*k); }); return 20*LOG(SQ(re*re + im*im) + 1e-12); };
    /* everything that depends on the echo strength, kept for the slider */
    const cache = {};
    function setup(e){
      const key = e.toFixed(2); if(cache[key]) return cache[key];
      const h = chan(e), d0 = h.indexOf(Math.max(...h)), zf = design(h, null);
      const cur = { h, zf, none:[], zfb:[], mm:[], bound:[], d0 };
      SN.forEach(s => { const l = lin(s), mm = design(h, l);
        cur.none.push(ber1(h, [1], 0, l, d0)); cur.zfb.push(ber1(h, zf.g, zf.D, l));
        cur.mm.push(ber1(h, mm.g, mm.D, l)); cur.bound.push(Q(SQ(2*l))); });
      return (cache[key] = cur);
    }
    /* the no-equalizer case decides on the strongest tap, so its pattern sum is written out */
    const berNone = (h, d0, snr) => { const sd = SQ(1/(2*snr)); let vals = [0];
      h.forEach((v, i) => { if(i !== d0) vals = vals.map(a => a + v).concat(vals.map(a => a - v)); });
      let s = 0; vals.forEach(v => { s += Q((h[d0] + v)/sd); }); return s/vals.length; };
    const ber1 = (h, g, D, snr, d0) => g.length === 1 ? berNone(h, d0, snr) : ber(h, g, D, snr);
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?58:70, r:ph?16:26, t:20, b:40};
      const e = st.e, snr = st.snr, cur = setup(e), h = cur.h, l = lin(snr);
      const mm = design(h, l), zf = cur.zf;
      /* left: the gain of the channel and of the two equalizers */
      const a = P.Axes({w, h:ph?240:gh(230), xr:[0,PI], yr:[-35,35], xlabel:'\\omega\\;(\\text{rad})', ylabel:'\\text{gain}\\;(\\text{dB})', pad, xstep:1, yticksOverride:[-20,0,20]});
      a.hline(0, {color:P.COL.muted, dash:'3 3', opacity:0.7});
      a.curve(x => gdb(h, x), {color:P.COL.muted, width:2.4, n:300, dash:'6 4'});
      a.curve(x => gdb(zf.g, x), {color:P.COL.h, width:2.4, n:300});
      a.curve(x => gdb(mm.g, x), {color:P.COL.out, width:2.4, n:300});
      /* right: the error rate against the SNR */
      const b = P.Axes({w, h:ph?220:gh(220), xr:[0,35], yr:[-6,0], xlabel:'\\text{SNR}\\;(\\text{dB})', ylabel:'P_b', pad, xstep:10, yticksOverride:[-5,-3,-1], ytickfmt:P.decade});
      const crv = (arr, col, o) => b.curve(d => { const i = Math.min(34, Math.max(0, Math.floor(d))), f = d - i, v = (1-f)*lg(arr[i]) + f*lg(arr[i+1]); return v < -5.7 ? NaN : v; }, Object.assign({color:col, width:2.6, n:300}, o));
      crv(cur.bound, P.COL.muted, {dash:'6 4', width:1.6}); crv(cur.none, P.COL.err); crv(cur.zfb, P.COL.h); crv(cur.mm, P.COL.out);
      b.hline(-3, {color:P.COL.muted, dash:'3 3', opacity:0.7}); b.vline(snr, {color:P.COL.ink, dash:'3 3', opacity:0.8});
      const bn = ber1(h, [1], 0, l, cur.d0), bz = ber1(h, zf.g, zf.D, l), bm = ber1(h, mm.g, mm.D, l);
      const rw = [[bn, P.COL.err], [bz, P.COL.h], [bm, P.COL.out]]; rw.forEach(([v, col]) => b.point(snr, lg(v), {color:col, r:5}));
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div><div class="plot-wrap">${b.svg()}</div>`;
      const hw = h.map(v => v.toFixed(3)).join(',\\;');
      root.querySelector('.lab-eq').innerHTML = T_('h=[' + hw + ']');
      const sw = Array.from({length:401}, (_, i) => gdb(h, PI*i/400)), notch = Math.min(...sw) - Math.max(...sw);
      const ngz = zf.g.reduce((s, v) => s + v*v, 0), ngm = mm.g.reduce((s, v) => s + v*v, 0);
      const ey = [eye(h, cur.d0), eye(conv(zf.g, h), zf.D), eye(conv(mm.g, h), mm.D)];
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>Notch</dt><dd>${num(-notch)} dB</dd></div>
        <div><dt>Error rate: none, ZF, MMSE</dt><dd>$${sci(bn)}$, $${sci(bz)}$, $${sci(bm)}$</dd></div>
        <div><dt>Noise gain: ZF, MMSE</dt><dd>${num(10*LOG(ngz))} dB, ${num(10*LOG(ngm))} dB</dd></div>
        <div><dt>Eye: none, ZF, MMSE</dt><dd class="okv">${num(Math.max(ey[0], 0), 2)}, ${num(Math.max(ey[1], 0), 2)}, ${num(Math.max(ey[2], 0), 2)}</dd></div>`);
      const tiny = bz < 1e-9 && bm < 1e-9, best = bm < bz ? 'MMSE' : 'zero-forcing';
      root.querySelector('.derive').innerHTML = M(`<div class="note ok"><span class="note-h">The three receivers</span>${tiny ? 'At $'+num(snr, 0)+'$ dB both equalizers give an error rate below $10^{-9}$. ' : 'At $'+num(snr, 0)+'$ dB the best receiver is '+best+'. '}${notch < -15
        ? 'The deep notch makes zero-forcing amplify the noise there, so it gives up most of its gain.' : 'The notch is shallow, so inverting the channel costs little noise.'}</div>`);
      outs(root, st, [['e',2],['snr',0]]);
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${slider('e','Echo strength $e$',0.2,1,0.05,st.e,'')}${slider('snr','SNR per symbol',0,35,1,st.snr,'dB')}`);
      wire(root, st, draw);
    }};
  })();

  /* =======================================================================
     OF · OFDM AND THE CYCLIC PREFIX
     64 subcarriers of QPSK, 60 symbols. The channel is 1 at 0, 0.3 at
     delay/2 and 0.6 at delay. The receiver drops the prefix, takes an FFT
     and divides by the channel. The first two symbols are not scored.
     ======================================================================= */
  const OF = (() => {
    const N = 64, NS = 60, st = { cp:8, d:20, snr:30 };
    /* a seeded generator, so every visit shows the same points */
    function urand(seed){ let a = seed>>>0; return () => { a = (a + 0x6D2B79F5)>>>0; let t = a;
      t = Math.imul(t ^ (t>>>15), t | 1); t ^= t + Math.imul(t ^ (t>>>7), t | 61); return ((t ^ (t>>>14))>>>0) / 4294967296; }; }
    const u = urand(3), gauss = () => SQ(-2*Math.log(u()+1e-12))*Math.cos(2*PI*u());
    const sym = [], noise = [];
    for(let k=0;k<NS;k++){ const row = []; for(let i=0;i<N;i++) row.push([(u() < 0.5 ? -1 : 1)/SQ(2), (u() < 0.5 ? -1 : 1)/SQ(2)]); sym.push(row); }
    for(let i=0;i<NS*(N+40)+60;i++) noise.push([gauss(), gauss()]);
    /* the useful part of each symbol: x[n] = (1/sqrt N) sum X[k] e^{j 2 pi k n / N} */
    const cs = [], sn = [];
    for(let i=0;i<N;i++){ cs.push(Math.cos(2*PI*i/N)); sn.push(Math.sin(2*PI*i/N)); }
    const body = sym.map(row => { const o = []; for(let n=0;n<N;n++){ let re = 0, im = 0;
      for(let k=0;k<N;k++){ const c = cs[(k*n)%N], s = sn[(k*n)%N]; re += row[k][0]*c - row[k][1]*s; im += row[k][0]*s + row[k][1]*c; }
      o.push([re/SQ(N), im/SQ(N)]); } return o; });
    function run(ncp, d, snr){
      const L = N + ncp, tx = [];
      body.forEach(b => { for(let i=N-ncp;i<N;i++) tx.push(b[i]); b.forEach(v => tx.push(v)); });
      const h = new Array(d+1).fill(0); h[0] = 1; h[d] += 0.6; h[Math.floor(d/2)] += 0.3;
      const sd = Math.pow(10, -snr/20)/SQ(2), rx = [];
      for(let n=0;n<tx.length;n++){ let re = 0, im = 0;
        h.forEach((c, k) => { if(c && n-k >= 0){ re += c*tx[n-k][0]; im += c*tx[n-k][1]; } });
        rx.push([re + sd*noise[n][0], im + sd*noise[n][1]]); }
      /* the channel at each subcarrier */
      const H = []; for(let k=0;k<N;k++){ let re = 0, im = 0; h.forEach((c, m) => { if(c){ re += c*cs[(k*m)%N]; im -= c*sn[(k*m)%N]; } }); H.push([re, im]); }
      const pts = [], ref = []; let e2 = 0;
      for(let j=2;j<NS;j++){ const w = rx.slice(j*L + ncp, j*L + ncp + N);
        for(let k=0;k<N;k++){ let re = 0, im = 0;
          for(let n=0;n<N;n++){ const c = cs[(k*n)%N], s = -sn[(k*n)%N]; re += w[n][0]*c - w[n][1]*s; im += w[n][0]*s + w[n][1]*c; }
          re /= SQ(N); im /= SQ(N);
          const q = H[k][0]*H[k][0] + H[k][1]*H[k][1], y = [(re*H[k][0] + im*H[k][1])/q, (im*H[k][0] - re*H[k][1])/q];
          pts.push(y); ref.push(sym[j][k]); e2 += (y[0]-sym[j][k][0])**2 + (y[1]-sym[j][k][1])**2; } }
      return { pts, ref, h, evm:SQ(e2/pts.length) };
    }
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 520, pad = {l:ph?58:70, r:ph?16:26, t:20, b:40};
      const r = run(st.cp, st.d, st.snr), good = st.cp >= st.d;
      const a = P.Axes({w, h:ph?260:gh(230), xr:[-2,2], yr:[-2,2], xlabel:'I', ylabel:'Q', pad, xstep:1, ystep:1, xticksOverride:[-1,0,1], yticksOverride:[-1,0,1]});
      r.pts.forEach(p => a.point(p[0], p[1], {r:1.6, color:good ? P.COL.out : P.COL.err, ringw:0}));
      [[1,1],[-1,1],[-1,-1],[1,-1]].forEach(([x, y]) => a.point(x/SQ(2), y/SQ(2), {r:3.4, color:P.COL.in}));
      const b = P.Axes({w, h:ph?220:gh(150), xr:[-1,41], yr:[0,1.2], xlabel:'\\text{delay}\\;(\\text{samples})', ylabel:'\\text{echo size}', pad, xstep:10, yticksOverride:[0.5,1]});
      b.stem(r.h.map((v, k) => [k, Math.abs(v)]).filter(p => p[1] > 0), {color:P.COL.err});
      b.rect(0, 0, st.cp, 0.08, {fill:P.COL.h});
      b.vline(st.d, {color:P.COL.err, dash:'6 4', opacity:1});
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div><div class="plot-wrap">${b.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_('Y[k]=H[k]\\,X[k]+W[k]\\quad(T_{cp}\\ge\\tau_{\\max})');
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>Error vector magnitude</dt><dd class="${good ? 'okv' : 'errv'}">${num(r.evm, 2)}</dd></div>
        <div><dt>Prefix against the last echo</dt><dd class="${good ? 'okv' : 'errv'}">${st.cp} against ${st.d} samples</dd></div>
        <div><dt>Prefix overhead</dt><dd>${num(100*st.cp/(N + st.cp), 1)} %</dd></div>
        <div><dt>Subcarriers, symbols scored</dt><dd>${N}, ${NS-2}</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ${good ? 'ok' : 'warn'}"><span class="note-h">${good ? 'Prefix long enough' : 'Prefix too short'}</span>${good
        ? 'The echoes stay inside the prefix, so every subcarrier is scaled by one number $H[k]$ and the points sit in four clusters whose size is set by the noise.'
        : 'The last echo reaches outside the prefix. It leaks the previous symbol into this one and breaks orthogonality, so the points smear.'}</div>`);
      outs(root, st, [['cp',0],['d',0],['snr',0]]);
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${slider('cp','Prefix',0,40,1,st.cp,'samples')}${slider('d','Last echo',2,40,2,st.d,'samples')}${slider('snr','SNR',10,40,1,st.snr,'dB')}`);
      wire(root, st, draw);
    }};
  })();

  return { EQ, OF };
})());
