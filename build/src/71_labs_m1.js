/* ==========================================================================
   Chapter 1 laboratories.

   LB · Link budget — a staircase of transmit power, gains and path loss
        against the noise floor of the chosen bandwidth and noise figure,
        with the SNR and the margin above the required SNR.
   PL · Received power and distance — free space to 100 m, then the
        log-distance model with exponent gamma; the coverage radius where
        the received power meets the sensitivity. Same model and defaults
        as demos/ch1_pathloss.py.
   OU · Outage and coverage — the bell of shadowing at the cell edge with
        the outage tail below P_min, and the coverage probability across
        the cell. Same bell as demos/ch1_outage.py.

   Every number a laboratory shows is computed from the definitions at the
   moment the control moves.
   ========================================================================== */
Object.assign(LABS, (function(){
  const T = LABS.KIT.T, T_ = (s, d=true) => LABS.KIT.T(s, d), M = LABS.KIT.M, fmt = LABS.KIT.F, GH = LABS.KIT.GH;
  const P = PLOT;
  const LOG = Math.log10, PI = Math.PI;
  const PHONE = () => APP.state.layout === 'phone';

  /* the physics, written again here so a laboratory does not depend on a scene file */
  const fspl = (d, f) => 20*LOG(4*PI*d*f/3e8);
  /* Gaussian tail Q(x) to double precision (West 2005): a rational form
     below 7.07, a continued fraction above it */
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
  const N0DBM = -174;                 /* thermal density at 290 K, dBm/Hz, as the formula shows it */
  const dlab = v => { const m = Math.pow(10, v); return m >= 1000 ? (m/1000)+' km' : Math.round(m)+' m'; };
  const num = (v, d=1) => isFinite(v) ? v.toFixed(d) : '∞';
  /* one decimal, or two near zero so a tiny shortfall never reads as 0.0 */
  const numz = v => num(v, Math.abs(v) < 0.05 ? 2 : 1);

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
     LB · LINK BUDGET
     ======================================================================= */
  const LB = (() => {
    const BW = { n200k:{btn:'200 kHz', B:2e5}, n20M:{btn:'20 MHz', B:2e7}, n100M:{btn:'100 MHz', B:1e8} };
    const st = { Pt:20, Gt:10, Gr:3, PL:100, bw:'n20M', NF:7, S:10 };
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?50:64, r:ph?16:26, t:20, b:40};
      const Pr = st.Pt + st.Gt + st.Gr - st.PL, N = N0DBM + 10*LOG(BW[st.bw].B) + st.NF, need = N + st.S;
      const snr = Pr - N, margin = Pr - need;
      const steps = [st.Pt, st.Pt+st.Gt, st.Pt+st.Gt-st.PL, Pr];
      const lo = Math.min(...steps, N) - 15, hi = Math.max(...steps) + 15;
      const a = P.Axes({w, h:ph?260:gh(400), xr:[0,4], yr:[lo,hi], xlabel:'\\text{along the link}', ylabel:'\\text{power}\\;(\\text{dBm})',
        pad, xticksOverride:[], ystep:20});
      const names = ['P_t','+G_t','-PL','+G_r'];
      steps.forEach((y, i)=>{
        if(i) a.raw(`<line x1="${a.sx(i)}" y1="${a.sy(steps[i-1])}" x2="${a.sx(i)}" y2="${a.sy(y)}" stroke="${i===2?P.COL.h:P.COL.in}" stroke-width="2" stroke-dasharray="3 3"/>`);
        a.poly([[i,y],[i+1,y]], {color:i===3?P.COL.out:P.COL.in, width:3});
        a.note(i+0.5, y+5, names[i], {tex:true, color:P.COL.ink, anchor:'middle'});
      });
      a.hline(N, {color:P.COL.muted, dash:'2 3', opacity:1});
      a.note(0.05, N-6, 'N', {tex:true});
      a.hline(need, {color:P.COL.err, dash:'6 4', opacity:1});
      a.note(0.05, need+4, 'N+\\mathrm{SNR}_{\\min}', {tex:true, color:P.COL.err});
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_('P_r=P_t+G_t+G_r-PL,\\qquad N=-174+10\\log_{10}B+NF');
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>$P_r$</dt><dd>${num(Pr)} dBm</dd></div>
        <div><dt>$N$</dt><dd>${num(N)} dBm</dd></div>
        <div><dt>SNR</dt><dd>${num(snr)} dB</dd></div>
        <div><dt>Margin</dt><dd class="${margin >= 0 ? 'okv' : 'errv'}">${numz(margin)} dB</dd></div>`);
      root.querySelector('.derive').innerHTML = M(margin >= 0
        ? `<div class="note ok"><span class="note-h">The link closes</span>The SNR of ${num(snr)} dB is ${numz(margin)} dB above the ${num(st.S,0)} dB the receiver needs.</div>`
        : `<div class="note err"><span class="note-h">The link fails</span>It is ${numz(-margin)} dB short. Raise $P_t$ or a gain, or cut the bandwidth or the loss.</div>`);
      outs(root, st, [['Pt',0],['Gt',0],['Gr',0],['PL',0],['NF',0],['S',0]]);
      root.querySelectorAll('[data-seg]').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.val===st[b.dataset.seg])));
    }
    return { mount(root){
      root.innerHTML = shell(`
        <div class="ctrl" style="grid-column:1/-1"><label>Bandwidth <span class="seg">
          ${Object.entries(BW).map(([k,b])=>`<button data-seg="bw" data-val="${k}">${b.btn}</button>`).join('')}</span></label></div>
        ${slider('Pt','$P_t$',0,46,1,st.Pt,'dBm')}${slider('PL','$PL$',60,160,1,st.PL,'dB')}
        ${slider('Gt','$G_t$',0,20,1,st.Gt,'dBi')}${slider('Gr','$G_r$',0,10,1,st.Gr,'dBi')}
        ${slider('NF','$NF$',0,12,1,st.NF,'dB')}${slider('S','$\\mathrm{SNR}_{\\min}$',0,30,1,st.S,'dB')}`);
      wire(root, st, draw);
    }};
  })();

  /* =======================================================================
     PL · RECEIVED POWER AND DISTANCE
     Free space to D0 = 100 m, then 10 gamma dB per decade; gains 10 dB in
     all, sensitivity -95 dBm. The radius solves P_r(R) = sensitivity.
     ======================================================================= */
  const PLB = (() => {
    const D0 = 100, GAINS = 10, SENS = -95;
    const st = { n:3.5, f:900, Pt:30 };
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?50:64, r:ph?16:26, t:20, b:40};
      const L0 = fspl(D0, st.f*1e6), Lmax = st.Pt + GAINS - SENS, R = D0*Math.pow(10, (Lmax-L0)/(10*st.n));
      const hiDec = Math.max(4.5, Math.min(7, LOG(2*R)));
      const Pr = v => st.Pt + GAINS - (L0 + 10*st.n*(v - 2));
      const ticks = []; for(let k=2;k<=Math.floor(hiDec);k++) ticks.push(k);
      const a = P.Axes({w, h:ph?340:gh(400), xr:[2,hiDec], yr:[-160,-20], xlabel:'d', ylabel:'P_r\\;(\\text{dBm})',
        pad, xticksOverride:ticks, xtickfmt:dlab, yticksOverride:[-140,-120,-100,-80,-60,-40,-20]});
      a.curve(v=>st.Pt + GAINS - fspl(Math.pow(10,v), st.f*1e6), {color:P.COL.in, width:1.4, dash:'6 4'});
      a.curve(Pr, {color:P.COL.out, width:2.6});
      a.hline(SENS, {color:P.COL.err, dash:'6 4', opacity:1});
      a.note(2.06, SENS-(ph?24:7), '-95\\;\\text{dBm}', {tex:true, color:P.COL.err});
      if(LOG(R) <= hiDec){ a.vline(LOG(R), {color:P.COL.mid, opacity:1}); a.point(LOG(R), SENS, {color:P.COL.mid}); }
      if(ph) a.note(2.06, -148, '\\text{dashed: free space}', {tex:true});
      else a.note(hiDec-0.05, -28, '\\text{dashed: free space}', {tex:true, anchor:'end'});
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_('PL(d)=PL_{\\text{fs}}(100\\;\\text{m})+10\\gamma\\log_{10}\\frac{d}{100\\;\\text{m}}');
      const Rtxt = R >= 1000 ? num(R/1000, 2)+' km' : num(R, 0)+' m';
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>$PL_{\\text{fs}}(100\\;\\text{m})$</dt><dd>${num(L0)} dB</dd></div>
        <div><dt>$PL_{\\max}$</dt><dd>${num(Lmax)} dB</dd></div>
        <div><dt>Radius $R$</dt><dd class="okv">${Rtxt}</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ok"><span class="note-h">Coverage radius</span>The $${num(Lmax-L0)}$ dB left after $100$ m is spent at $${num(10*st.n)}$ dB per decade: $R=100\\times10^{${num((Lmax-L0)/(10*st.n),5)}}$ m.</div>`);
      outs(root, st, [['n',1],['f',0],['Pt',0]]);
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${slider('n','Exponent $\\gamma$',2,5,0.1,st.n,'')}
        ${slider('f','Carrier $f_c$',700,6000,100,st.f,'MHz')}
        ${slider('Pt','$P_t$',10,46,1,st.Pt,'dBm')}`);
      wire(root, st, draw);
    }};
  })();

  /* =======================================================================
     OU · OUTAGE AND COVERAGE
     The edge bell: received power relative to its mean, sigma in dB, with
     P_min a margin M below. Coverage by Goldsmith (2.49) with a = -M/sigma.
     ======================================================================= */
  const OU = (() => {
    const st = { M:8, s:8, g:3.5 };
    const gauss = (x, s) => Math.exp(-x*x/(2*s*s))/(s*Math.sqrt(2*PI));
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?50:64, r:ph?16:26, t:20, b:40};
      const a0 = -st.M/st.s, b = 10*st.g*LOG(Math.E)/st.s;
      const pout = Q(st.M/st.s), C = Q(a0) + Math.exp((2-2*a0*b)/(b*b))*Q((2-a0*b)/b);
      const a = P.Axes({w, h:ph?200:gh(220), xr:[-40,40], yr:[0,0.11], xlabel:'P_r-\\bar P_r(R)\\;(\\text{dB})', ylabel:'\\text{density}',
        pad, ytickfmt:()=>'', yticksOverride:[], xstep:10});
      a.area(x=>gauss(x, st.s), -40, -st.M, {color:P.COL.dec.err});
      a.curve(x=>gauss(x, st.s), {color:P.COL.out, width:2.6});
      a.vline(-st.M, {color:P.COL.err, dash:'6 4', opacity:1});
      a.note(-st.M-1, 0.08, 'P_{\\min}', {tex:true, color:P.COL.err, anchor:'end'});
      const c = P.Axes({w, h:ph?200:gh(200), xr:[0,1], yr:[0,1.05], xlabel:'r/R', ylabel:'P_A(r)', pad, xstep:0.25, ystep:0.5});
      c.curve(x=>x > 1e-4 ? Q(a0 + b*Math.log(x)) : 1, {color:P.COL.out, width:2.4});
      c.hline(1-pout, {color:P.COL.mid});
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div><div class="plot-wrap">${c.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_('P_{\\text{out}}=Q\\!\\left(\\frac{M}{\\sigma}\\right),\\qquad P_A(r)=Q\\!\\left(a+b\\ln\\frac{r}{R}\\right)');
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>Edge outage</dt><dd class="errv">${num(100*pout)} %</dd></div>
        <div><dt>Edge reliability</dt><dd>${num(100*(1-pout))} %</dd></div>
        <div><dt>Cell coverage $C$</dt><dd class="okv">${num(100*C)} %</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ok"><span class="note-h">Edge and area</span>$a=${num(a0,2)}$ and $b=${num(b,2)}$. The lower plot is the chance of coverage at each radius; it falls to the edge reliability at $r=R$.</div>`);
      outs(root, st, [['M',1],['s',1],['g',1]]);
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${slider('M','Margin $M$',0,30,0.5,st.M,'dB')}
        ${slider('s','$\\sigma$',4,13,0.5,st.s,'dB')}
        ${slider('g','Exponent $\\gamma$',2,6,0.1,st.g,'')}`);
      wire(root, st, draw);
    }};
  })();

  return { LB, PL: PLB, OU };
})());
