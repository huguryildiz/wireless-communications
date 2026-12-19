/* ==========================================================================
   Chapter 2 laboratories.

   RF · Rayleigh and Rician statistics — the envelope density for the chosen
        K factor against the Rayleigh one, and the outage against the fade
        margin on a log scale, with the margin that meets a target reliability.
   FD · Fading trace — twelve path arrows added tip to tail at a moving
        receiver, and the power trace they make. Same paths, constants and
        defaults as demos/ch2_fading.py.
   DS · Delay spread and notches — the gain of a two-path channel against
        frequency, with the signal band shaded and the flat-or-selective
        verdict. Same model and defaults as demos/ch2_delay.py.

   Every number a laboratory shows is computed from the definitions at the
   moment the control moves.
   ========================================================================== */
Object.assign(LABS, (function(){
  const T_ = (s, d=true) => LABS.KIT.T(s, d), M = LABS.KIT.M, GH = LABS.KIT.GH;
  const P = PLOT;
  const LOG = Math.log10, PI = Math.PI;
  const PHONE = () => APP.state.layout === 'phone';

  const num = (v, d=1) => isFinite(v) ? v.toFixed(d) : '∞';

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
    root.addEventListener('click', e=>{ const b = e.target.closest('[data-seg]'); if(!b) return; st[b.dataset.seg] = b.dataset.val; draw(root); });
    draw(root);
    root.redraw = () => draw(root);
  };
  const outs = (root, st, keys) => keys.forEach(([k, d])=>root.querySelectorAll(`[data-out="${k}"]`).forEach(o=>{ o.textContent = num(st[k], d); }));

  /* =======================================================================
     RF · RAYLEIGH AND RICIAN STATISTICS
     Power normalised to an average of 1. K is the linear Rician factor;
     K = 0 is Rayleigh. The power CDF is a Poisson mixture of gamma CDFs.
     ======================================================================= */
  const RF = (() => {
    const st = { K:6, mode:'ric', rel:99 };
    /* modified Bessel function I0 by its power series */
    const I0 = x => { let t = 1, s = 1, k = 0; while(t > 1e-16*s && k < 500){ k++; t *= (x/2)*(x/2)/(k*k); s += t; } return s; };
    /* envelope density, average power 1 */
    const pdf = (r, K) => 2*(K+1)*r*Math.exp(-(K+1)*r*r - K)*I0(2*r*Math.sqrt(K*(K+1)));
    /* P(power < x), Poisson mixture of gamma CDFs with y = (K+1)x */
    const cdf = (x, K) => {
      if(K <= 0) return 1 - Math.exp(-x);
      const y = (K+1)*x;
      let tot = 0, pj = Math.exp(-K), term = 1, cum = 1;
      for(let j=0; j<200; j++){
        tot += pj*(1 - Math.exp(-y)*cum);
        pj *= K/(j+1); term *= y/(j+1); cum += term;
      }
      return tot;
    };
    /* margin in dB for which the outage is p, by bisection on the CDF */
    const margin = (p, K) => {
      let lo = 1e-9, hi = 1;
      for(let i=0; i<200; i++){ const mid = (lo+hi)/2; if(cdf(mid, K) < p) lo = mid; else hi = mid; }
      return -10*LOG((lo+hi)/2);
    };
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?50:64, r:ph?16:26, t:20, b:40};
      const K = st.mode === 'ray' ? 0 : Math.pow(10, st.K/10);
      const pout = 1 - st.rel/100;
      const M99 = margin(pout, K), Mray = margin(pout, 0);
      /* top plot: the envelope density against the Rayleigh one; the axis top follows the peak */
      let peak = 0; for(let i=1;i<=250;i++) peak = Math.max(peak, pdf(i*0.01, K));
      const a = P.Axes({w, h:ph?200:gh(240), xr:[0,2.5], yr:[0,Math.max(2.2, 1.1*peak)], xlabel:'r/\\sqrt{\\bar P}', ylabel:'\\text{density}',
        pad, ytickfmt:()=>'', yticksOverride:[], xstep:0.5});
      a.curve(r=>pdf(r, 0), {color:P.COL.muted, width:1.6, dash:'6 4'});
      a.curve(r=>pdf(r, K), {color:P.COL.out, width:2.6});
      /* bottom plot: outage against margin, log scale */
      const b = P.Axes({w, h:ph?220:gh(240), xr:[0,30], yr:[0,4.3], xlabel:'M\\;(\\text{dB})', ylabel:'P_{\\text{out}}',
        pad:Object.assign({}, pad, {l:ph?66:70}), xstep:5, yticksOverride:[1,2,3], ytickfmt:v=>String(Math.round(Math.pow(10, v-4)*1000)/1000)});
      /* the axis is shifted by 4 so the margin ticks sit below the curves */
      const lp = (m, k) => LOG(Math.max(cdf(Math.pow(10, -m/10), k), 1e-9)) + 4;
      b.curve(m=>lp(m, 0), {color:P.COL.muted, width:1.6, dash:'6 4'});
      b.curve(m=>lp(m, K), {color:P.COL.err, width:2.6});
      b.hline(LOG(pout) + 4, {color:P.COL.mid, dash:'6 4', opacity:1});
      if(M99 <= 30) b.point(M99, LOG(pout) + 4, {color:P.COL.mid});
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div><div class="plot-wrap">${b.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_('P_{\\text{out}}(M)=F\\!\\left(10^{-M/10}\\right),\\qquad\\text{Rayleigh: }1-e^{-10^{-M/10}}');
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>Linear $K$</dt><dd>${num(K, 2)}</dd></div>
        <div><dt>Margin for ${num(st.rel, 1)} %</dt><dd class="okv">${num(M99)} dB</dd></div>
        <div><dt>Rayleigh margin</dt><dd>${num(Mray)} dB</dd></div>
        <div><dt>Saving</dt><dd class="okv">${num(Mray - M99)} dB</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ok"><span class="note-h">The margin</span>The average received power must be $${num(M99)}$ dB above the level the receiver needs, so that the power stays above it ${num(st.rel, 1)} % of the time. The dashed curves are Rayleigh fading.</div>`);
      outs(root, st, [['K',1],['rel',1]]);
      root.querySelectorAll('[data-seg]').forEach(x=>x.setAttribute('aria-pressed', String(x.dataset.val===st[x.dataset.seg])));
    }
    return { mount(root){
      root.innerHTML = shell(`
        <div class="ctrl" style="grid-column:1/-1"><label>Fading <span class="seg">
          <button data-seg="mode" data-val="ray">Rayleigh</button><button data-seg="mode" data-val="ric">Rician</button></span></label></div>
        ${slider('K','$K$',0,15,0.5,st.K,'dB')}${slider('rel','Reliability',90,99.9,0.1,st.rel,'%')}`);
      wire(root, st, draw);
    }};
  })();

  /* =======================================================================
     FD · FADING TRACE
     Twelve paths of equal amplitude 1/sqrt(12); path i turns by
     2 pi c_i f_D t, with c_i the cosine of its arrival angle.
     ======================================================================= */
  const FD = (() => {
    const N = 12, AMP = 1/Math.sqrt(N);
    const COS = [0.85865857553, 0.082777206008, 0.316622781719, -0.869681656772, 0.830145514808, -0.913017231084,
                 -0.991349984838, 0.537211149202, -0.096753022982, 0.755602843634, -0.775409219624, -0.994473506073];
    const PH0 = [2.705715650726, 3.686964162334, 4.635971544196, 6.008404365323, 1.78568857635, 4.074942282536,
                 4.374454120901, 1.839218709302, 0.009362470809, 6.116431295535, 1.874910180104, 1.972832234642];
    const st = { t:0.3, v:50, fc:0.9 };
    const OFFD = 40;   // shifts the dB axis so the time ticks sit below the trace
    const fdOf = (v, fc) => v/3.6*fc*1e9/3e8;
    /* complex sum at the time t, for the maximum Doppler shift fd */
    const sum = (fd, t) => { let re = 0, im = 0;
      for(let i=0;i<N;i++){ const ang = 2*PI*COS[i]*fd*t + PH0[i]; re += AMP*Math.cos(ang); im += AMP*Math.sin(ang); }
      return [re, im]; };
    const pdb = (fd, t) => { const [re, im] = sum(fd, t); return 10*LOG(re*re + im*im + 1e-12); };
    function draw(root){
      const ph = PHONE(), gh = GH(root), pad = {l:ph?50:60, r:ph?16:20, t:20, b:40};
      const fd = fdOf(st.v, st.fc);
      /* left plot: the arrows tip to tail; equal scales on both axes */
      const hA = ph ? 300 : gh(410);
      /* axis limit from every tip of the arrow chain, in steps of 0.5 */
      let lim = 1.5, cr = 0, ci = 0;
      for(let i=0;i<N;i++){ const ang = 2*PI*COS[i]*fd*st.t + PH0[i]; cr += AMP*Math.cos(ang); ci += AMP*Math.sin(ang); lim = Math.max(lim, Math.ceil(2*1.08*Math.max(Math.abs(cr), Math.abs(ci)))/2); }
      const tk = []; for(let v=-Math.floor(lim); v<=lim+1e-9; v+=lim>2.5?1:0.5) tk.push(v);
      const mk = (wA) => P.Axes({w:wA, h:hA, xr:[-lim,lim], yr:[-lim,lim], xlabel:'\\operatorname{Re}', ylabel:'\\operatorname{Im}',
        pad, xstep:0.5, ystep:0.5, yticksOverride:tk, xticksOverride:tk});
      let a = mk(hA);
      a = mk(Math.round((a.y0 - a.y1) + a.x0 + (a.W - a.x1)));   // data width = data height
      const tips = [[0,0]]; let re = 0, im = 0;
      for(let i=0;i<N;i++){ const ang = 2*PI*COS[i]*fd*st.t + PH0[i]; re += AMP*Math.cos(ang); im += AMP*Math.sin(ang); tips.push([re, im]); }
      a.poly(tips, {color:P.COL.in, width:1.6});
      tips.slice(1, -1).forEach(p=>a.point(p[0], p[1], {r:2.4, color:P.COL.in, ringw:0}));
      a.poly([[0,0], tips[N]], {color:P.COL.out, width:3.6});
      a.point(tips[N][0], tips[N][1], {r:4.5, color:P.COL.out, ringw:0});
      /* right plot: power in dB against time, the present moment marked */
      const wB = ph ? 300 : 440;
      const b = P.Axes({w:wB, h:ph?240:hA, xr:[0,1], yr:[5,52], xlabel:'t\\;(\\text{s})', ylabel:'P\\;(\\text{dB})', ytickfmt:v=>String(v-OFFD),
        pad:{l:ph?50:64, r:ph?16:20, t:20, b:40}, xstep:0.25, yticksOverride:[10,20,30,40,50].map(v=>v)});
      b.hline(OFFD, {color:P.COL.muted, dash:'6 4', opacity:1});
      b.curve(x=>pdb(fd, x)+OFFD, {color:P.COL.out, width:2, n:Math.min(24000, Math.max(800, Math.ceil(16*fd/100)*100))});
      const pnow = pdb(fd, st.t);
      b.point(st.t, pnow+OFFD, {color:P.COL.err});
      root.querySelector('.plots').innerHTML = ph
        ? `<div class="plot-wrap">${a.svg()}</div><div class="plot-wrap">${b.svg()}</div>`
        : `<div style="display:flex;gap:10px;align-items:flex-start"><div class="plot-wrap" style="flex:${a.W} 1 0;min-width:0">${a.svg()}</div><div class="plot-wrap" style="flex:${wB} 1 0;min-width:0">${b.svg()}</div></div>`;
      root.querySelector('.lab-eq').innerHTML = T_('h(t)=\\sum_{i=1}^{12}\\tfrac{1}{\\sqrt{12}}\\,e^{\\,j(2\\pi c_i f_D t+\\phi_i)},\\qquad f_D=\\frac{v}{\\lambda}');
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>$f_D$</dt><dd>${num(fd, 0)} Hz</dd></div>
        <div><dt>Wavelength $\\lambda$</dt><dd>${num(3e8/(st.fc*1e9), 3)} m</dd></div>
        <div><dt>$T_c\\approx1/f_D$</dt><dd>${num(1000/fd, 0)} ms</dd></div>
        <div><dt>Power now</dt><dd class="${pnow < -10 ? 'errv' : 'okv'}">${num(pnow)} dB</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ok"><span class="note-h">Arrows and trace</span>Each arrow is one path. Their sum is the red dot on the trace; its length squared is the power. The dashed line is the average, $0$ dB.</div>`);
      outs(root, st, [['t',2],['v',0],['fc',1]]);
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${slider('t','Time $t$',0,1,0.01,st.t,'s')}${slider('v','Speed $v$',1,300,1,st.v,'km/h')}
        ${slider('fc','Carrier $f_c$',0.7,6,0.1,st.fc,'GHz')}`);
      wire(root, st, draw);
    }};
  })();

  /* =======================================================================
     DS · DELAY SPREAD AND NOTCHES
     Direct path plus one echo: H(f) = 1 + a exp(-j 2 pi f tau). The signal
     band is 5 MHz wide around the centre of the plot.
     ======================================================================= */
  const DS = (() => {
    const st = { tau:0.7, a:0.7, bw:2 };
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?50:64, r:ph?16:26, t:20, b:40};
      /* two-path profile: RMS delay spread and coherence bandwidth */
      const sigma = st.tau*st.a/(1 + st.a*st.a);
      const echo = st.a > 0;
      const Bc = echo ? 1/sigma : Infinity;
      const ratio = echo ? st.bw/Bc : 0;
      const verdict = ratio <= 0.2 + 1e-9 ? 'flat' : ratio >= 5 - 1e-9 ? 'selective' : 'borderline';
      const gain = f => { const re = 1 + st.a*Math.cos(2*PI*f*st.tau), im = -st.a*Math.sin(2*PI*f*st.tau);
        return 20*LOG(Math.hypot(re, im) + 1e-6); };
      const a = P.Axes({w, h:ph?300:gh(420), xr:[0,10], yr:[10,48], xlabel:'f\\;(\\text{MHz})', ylabel:'|H|\\;(\\text{dB})',
        pad, xstep:2, yticksOverride:[20,30,40], ytickfmt:v=>String(v-40)});
      a.rect(5 - st.bw/2, 10, 5 + st.bw/2, 48, {fill:P.COL.dec.in});
      a.curve(f => gain(f) + 40, {color:P.COL.h, width:2.8, n:1000});
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_('|H(f)|^2=1+a^2+2a\\cos(2\\pi f\\tau),\\qquad B_c\\approx\\frac{1}{\\sigma_\\tau}');
      const cls = verdict === 'flat' ? 'okv' : verdict === 'selective' ? 'errv' : '';
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>$\\sigma_\\tau$</dt><dd>${echo ? num(sigma, 3)+' µs' : 'no echo'}</dd></div>
        <div><dt>$B_c$</dt><dd>${echo ? num(Bc, 1)+' MHz' : '∞'}</dd></div>
        <div><dt>$B/B_c$</dt><dd>${num(ratio, 2)}</dd></div>
        <div><dt>The signal sees</dt><dd class="${cls}">${verdict}</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ok"><span class="note-h">Rule of thumb</span>The course calls the channel flat when $B\\le0.2B_c$ and selective when $B\\ge5B_c$. Between the two it is borderline. ${echo ? `The notches are $1/\\tau=${num(1/st.tau, 2)}$ MHz apart.` : 'With no echo there are no notches.'}</div>`);
      outs(root, st, [['tau',2],['a',2],['bw',1]]);
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${slider('tau','Echo delay $\\tau$',0.05,3,0.05,st.tau,'$\\mu\\text{s}$')}${slider('a','Echo strength $a$',0,0.95,0.05,st.a,'')}
        ${slider('bw','Bandwidth $B$',0.1,10,0.1,st.bw,'MHz')}`);
      wire(root, st, draw);
    }};
  })();

  return { RF, FD, DS };
})());
