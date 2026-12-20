/* ==========================================================================
   Chapter 6 laboratories.

   RU · Reuse and SIR — a hexagonal map coloured by channel group for the
        chosen cluster size, and the SIR at the cell edge for the chosen
        path-loss exponent, with and without 120-degree sectors. Same cluster
        sizes and formula as demos/ch6_reuse.py.
   EB · Erlang B and trunking — blocking against offered traffic for the chosen
        number of channels, and one pool against three smaller pools. Same
        recursion as demos/ch6_erlang.py, with its own defaults.
   BF · Beam pattern — an antenna line of half-wavelength-spaced elements,
        its half-power width and peak gain, and a steered beam. Same pattern
        and defaults as demos/ch6_beam.py.

   Every number a laboratory shows is computed from the definitions at the
   moment a control moves.
   ========================================================================== */
Object.assign(LABS, (function(){
  const T_ = (s, d=true) => LABS.KIT.T(s, d), M = LABS.KIT.M, GH = LABS.KIT.GH;
  const P = PLOT;
  const LOG = Math.log10, PI = Math.PI, EXP = Math.exp, SQ = Math.sqrt;
  const PHONE = () => APP.state.layout === 'phone';
  const lin = d => Math.pow(10, d/10);
  const num = (v, d=1) => isFinite(v) ? v.toFixed(d) : '∞';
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
     RU · REUSE AND SIR
     The map of the cluster N, the SIR at the cell edge (six equal interferers,
     or two with 120-degree sectors) against N for the chosen exponent.
     ======================================================================= */
  const RU = (() => {
    const ALLOWED = [1, 3, 4, 7, 9, 12, 13, 16, 19, 21];
    const IJ = {1:[1,0], 3:[1,1], 4:[2,0], 7:[2,1], 9:[3,0], 12:[2,2], 13:[3,1], 16:[4,0], 19:[3,2], 21:[4,1]};
    const st = { k:3, n:4, sec:'off' };
    const seg = (k, label, opts) => `<div class="ctrl" style="grid-column:1/-1"><label>${label} <span class="seg">
      ${opts.map(([v, t]) => `<button data-seg="${k}" data-val="${v}">${t}</button>`).join('')}</span></label></div>`;
    const sirDb = (N, n, i0) => 10*LOG(Math.pow(SQ(3*N), n)/i0);
    /* the channel group of the cell (q, r) in the pattern (i, j) */
    const group = (q, r, i, j) => { const N = i*i + i*j + j*j, v2x = -j, v2y = i + j, m = x => ((x % N) + N) % N;
      return m(q*v2y - r*v2x)*N + m(i*r - j*q); };
    function map(N, w, h){
      const [i, j] = IJ[N], Y = 2.6, mg = 10, s = (h-2*mg)/(2*Y), X = (w-2*mg)/(2*s);
      const px = x => w/2 + x*s, py = y => h/2 - y*s, keys = new Map(); let out = '';
      const lab = k => N <= 12 ? 'ABCDEFGHIJKL'[k] : String(k+1);
      const hex = (x, y) => { let p = ''; for(let k=0;k<6;k++){ const a = (30+60*k)*PI/180; p += (k ? ' ' : '') + px(x+Math.cos(a)).toFixed(1) + ',' + py(y+Math.sin(a)).toFixed(1); } return p; };
      for(let r=-9;r<=9;r++) for(let q=-16;q<=16;q++){
        const x = SQ(3)*(q + r/2), y = 1.5*r; if(Math.abs(x) > X - 0.87 || Math.abs(y) > Y - 1.0) continue;
        const g = group(q, r, i, j); if(!keys.has(g)) keys.set(g, keys.size); const k = keys.get(g);
        out += `<polygon points="${hex(x, y)}" fill="hsl(${Math.round(360*k/N+20)} 62% 56% / 0.72)" stroke="${P.COL.muted}" stroke-opacity="0.55" stroke-width="1.2" stroke-linejoin="round"/>`;
        if(q === 0 && r === 0) out += `<polygon points="${hex(x, y)}" fill="none" stroke="${P.COL.ink}" stroke-width="3.2" stroke-linejoin="round"/>`;
        out += `<text x="${px(x).toFixed(1)}" y="${(py(y)+5).toFixed(1)}" paint-order="stroke" stroke="var(--fig-halo,#FCF9F3)" stroke-width="3" stroke-linejoin="round" font-size="${Math.max(11, Math.min(17, s*0.5)).toFixed(0)}" fill="${P.COL.ink}" text-anchor="middle" font-family="var(--sans)" font-weight="600">${lab(k)}</text>`;
      }
      return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Inter,-apple-system,sans-serif">${out}</svg>`;
    }
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?58:70, r:ph?16:26, t:20, b:40};
      const N = ALLOWED[st.k], n = st.n, i0 = st.sec === 'on' ? 2 : 6, v = sirDb(N, n, i0), hh = ph ? 240 : gh(230);
      const a = P.Axes({w, h:hh, xr:[0,22], yr:[-5,45], xlabel:'N', ylabel:'\\text{SIR}\\;(\\text{dB})', pad, xstep:4, ystep:10, yticksOverride:[0,10,20,30,40]});
      a.hline(18, {color:P.COL.err, dash:'6 4', opacity:1}); a.hline(9, {color:P.COL.muted, dash:'3 3', opacity:0.9});
      a.curve(x => x < 1 ? NaN : sirDb(x, n, i0), {color:P.COL.out, width:2.6, n:200});
      ALLOWED.forEach(x => a.point(x, sirDb(x, n, i0), {color:P.COL.mid, r:3.6}));
      a.vline(N, {color:P.COL.ink, dash:'3 3', opacity:0.8}); a.point(N, v, {color:P.COL.err, r:6});
      a.note(0.3, 19.8, '18\\;\\text{dB}', {tex:true, color:P.COL.err, anchor:'start', fs:13});
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${map(N, w, hh)}</div><div class="plot-wrap">${a.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_('\\text{SIR}=\\dfrac{(3N)^{n/2}}{i_0}\\quad(i_0='+i0+')');
      const nmin = x => ALLOWED.find(c => sirDb(c, n, i0) >= x), n18 = nmin(18), n9 = nmin(9);
      const ok18 = v >= 18, ok9 = v >= 9;
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>Cluster size, $D/R$</dt><dd>${N}, ${num(SQ(3*N), 2)}</dd></div>
        <div><dt>SIR at the cell edge</dt><dd class="${ok18 ? 'okv' : 'warnv'}">${num(v, (Math.abs(v-18) < 0.05 || Math.abs(v-9) < 0.05) ? 3 : 1)} dB</dd></div>
        <div><dt>Carriers per site, of 124</dt><dd>${st.sec === 'on' ? 3*Math.floor(124/(3*N)) : Math.floor(124/N)}</dd></div>
        <div><dt>Smallest $N$ for 18 dB, 9 dB</dt><dd>${n18 || '>21'}, ${n9 || '>21'}</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ${ok18 ? 'ok' : ok9 ? 'warn' : 'err'}"><span class="note-h">${ok18 ? 'Meets 18 dB' : ok9 ? 'Meets 9 dB only' : 'Below both targets'}</span>${ok18
        ? 'The plan meets the $18$ dB target. A smaller cluster gives at least as many carriers.'
        : ok9 ? 'Enough for $9$ dB, not for $18$ dB. ' + (st.sec === 'on' ? 'Raise $N$.' : 'Add sectors or raise $N$.')
        : 'Too much co-channel interference. ' + (st.sec === 'on' ? 'Raise $N$.' : 'Raise $N$ or add sectors.')}</div>`);
      outs(root, st, [['n',1]]);
      root.querySelectorAll('[data-out="k"]').forEach(o => { o.textContent = String(ALLOWED[st.k]); });
      root.querySelectorAll('[data-seg]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === st[b.dataset.seg])));
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${slider('k','Cluster size $N$',0,9,1,st.k,'')}${slider('n','Path-loss exponent $n$',2,5,0.1,st.n,'')}
        ${seg('sec','Sectors', [['off','Omnidirectional'],['on','$120^\\circ$ sectors']])}`);
      root.addEventListener('click', e => { const b = e.target.closest('[data-seg]'); if(!b) return; st[b.dataset.seg] = b.dataset.val; draw(root); });
      wire(root, st, draw);
    }};
  })();


  /* =======================================================================
     EB · ERLANG B AND TRUNKING
     C channels in each of three sectors, total traffic A, so A/3 a sector.
     The same traffic on one pool of 3C channels is the comparison.
     ======================================================================= */
  const EB = (() => {
    const st = { C:10, A:15 };
    /* the Erlang B recursion */
    const erl = (A, Cn) => { let B = 1; for(let k=1;k<=Cn;k++) B = A*B/(k + A*B); return B; };
    /* a probability as TeX, such as 2.5\times10^{-3} */
    const sci = v => { if(!(v > 1e-30)) return '<10^{-30}';
      let e = Math.floor(LOG(v) + 1e-12), m = Math.round(v/Math.pow(10, e)*10)/10; if(m >= 10){ m = 1; e++; }
      return m.toFixed(1)+'\\times10^{'+e+'}'; };
    const dec = v => P.decade(v);
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 620, pad = {l:ph?60:72, r:ph?16:26, t:20, b:40};
      const Cn = st.C, A = st.A, B3 = erl(A/3, Cn), B1 = erl(A, 3*Cn), hh = ph ? 240 : gh(225);
      /* left: blocking against the offered traffic of one pool of C and one pool of 3C channels */
      const xmax = Math.max(3.3*Cn, 1.1*A), xs = xmax > 60 ? 20 : xmax > 30 ? 10 : 5;
      const a = P.Axes({w, h:hh, xr:[0,xmax], yr:[-4,-0.02], xlabel:'\\text{offered traffic }A\\;(\\text{E})', ylabel:'\\text{blocking}', pad, zeroAxes:false, xstep:xs, yticksOverride:[-3,-2,-1,0], ytickfmt:dec});
      a.hline(LOG(0.01), {color:P.COL.muted, dash:'3 3', opacity:0.7});
      a.curve(x => LOG(Math.max(erl(x, Cn), 1e-9)), {color:P.COL.err, width:2.4, n:260});
      a.curve(x => LOG(Math.max(erl(x, 3*Cn), 1e-9)), {color:P.COL.out, width:2.4, n:260});
      a.point(A/3, LOG(Math.max(B3, 1e-9)), {color:P.COL.err, r:5});
      a.point(A, LOG(Math.max(B1, 1e-9)), {color:P.COL.out, r:5});
      /* right: the two blockings at the same total traffic, on a log scale */
      const lo = Math.min(-6, Math.max(-300, Math.floor(LOG(Math.max(Math.min(B1, B3), 1e-300))) - 1)), lstep = Math.ceil(-lo/3), lt = [-1, -1-lstep, -1-2*lstep].filter(v => v > lo), b = P.Axes({w, h:hh, xr:[0,4], yr:[lo,-0.02], xlabel:'', ylabel:'\\text{blocking}', pad, zeroAxes:false, xticksOverride:[1,3],
        xtickfmt:v => v < 2 ? 'one pool of '+(3*Cn) : 'three of '+Cn, yticksOverride:lt, ytickfmt:dec});
      b.hline(LOG(0.01), {color:P.COL.muted, dash:'3 3', opacity:0.7});
      const bx = (x0, x1, v, col) => b.rect(x0, lo, x1, Math.max(lo, LOG(Math.max(v, 1e-300))), {fill:col});
      bx(0.35, 1.65, B1, P.COL.out); bx(2.35, 3.65, B3, P.COL.err);
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div><div class="plot-wrap">${b.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_('B(A,C)=\\dfrac{A^C/C!}{\\sum_{j=0}^{C}A^j/j!}');
      const car1 = A*(1-B1), car3 = A*(1-B3);
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>Blocking, one pool of ${3*Cn}</dt><dd class="${B1 > 0.02 ? 'warnv' : 'okv'}">$${sci(B1)}$</dd></div>
        <div><dt>Blocking, each sector of ${Cn}</dt><dd class="${B3 > 0.02 ? 'warnv' : 'okv'}">$${sci(B3)}$</dd></div>
        <div><dt>Carried traffic: pool, sectors</dt><dd>${num(car1, 2)}&nbsp;E, ${num(car3, 2)}&nbsp;E</dd></div>
        <div><dt>Carried per channel: pool, sectors</dt><dd>${num(car1/(3*Cn), 3)}, ${num(car3/(3*Cn), 3)}</dd></div>`);
      const msg = B1 > 1e-12 ? 'With the same '+num(A, 0)+'&nbsp;E the sectors block '+(B3/B1 < 1.005 ? 'about '+num((B3/B1-1)*100, 2)+'&nbsp;% more calls than the single pool.' : num(B3/B1, 2)+' times as many calls as the single pool.')
        : 'The single pool blocks almost nothing at this traffic. The sectors block $'+sci(B3)+'$.';
      root.querySelector('.derive').innerHTML = M(`<div class="note ${B3 > B1 ? 'warn' : 'ok'}"><span class="note-h">One pool against three sectors</span>${msg} Each sector offers $${num(A/3, 1)}\\ \\text{E}$ to its own $${Cn}$ channels.</div>`);
      outs(root, st, [['C',0],['A',0]]);
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${slider('C','Channels in one sector $C$',1,30,1,st.C,'')}${slider('A','Total traffic $A$',1,90,1,st.A,'E')}`);
      wire(root, st, draw);
    }};
  })();

  /* =======================================================================
     BF · BEAMFORMING WITH AN ANTENNA LINE
     N elements half a wavelength apart, steered s degrees from broadside.
     Power pattern [sin(N psi/2) / (N sin(psi/2))]^2, psi = pi (sin t - sin s).
     The half-power width is the span between the first half-power angles either side of the main peak (no width if the beam reaches the horizon first);
     ======================================================================= */
  const BF = (() => {
    const st = { n:8, s:25 };
    const pat = (N, t, s) => { const ps = PI*(Math.sin(t*PI/180) - Math.sin(s*PI/180)), den = N*Math.sin(ps/2);
      if(Math.abs(den) < 1e-12) return 1; const a = Math.sin(N*ps/2)/den; return a*a; };
    /* the first angles at which the pattern falls to one half on each side of the main peak: walk outward from the peak, then bisect; null when the beam reaches the horizon first */
    const edges = (N, s, step) => {
      const side = d => { let t = s;
        while(true){ const u = t + d*step;
          if(d*(u - d*90) > 1e-9) return null;
          if(pat(N, u, s) < 0.5){ let a = t, b = u; for(let k=0;k<30;k++){ const m = (a+b)/2; if(pat(N, m, s) >= 0.5) a = m; else b = m; } return a; }
          t = u; } };
      return [side(-1), side(1)]; };
    const width = (N, s, step) => { const e = edges(N, s, step); return (e[0] === null || e[1] === null) ? null : e[1] - e[0]; };
    const lt = v => String(Math.round(Math.pow(10, v)));
    function draw(root){
      const ph = PHONE(), gh = GH(root), w = ph ? 300 : 680, pad = {l:ph?58:70, r:ph?16:26, t:20, b:40};
      const N = Math.round(st.n), s = st.s;
      const e = edges(N, s, 0.05), wS = width(N, s, 0.05), wB = width(N, 0, 0.05);
      const SH = 100, a = P.Axes({w, h:ph?240:gh(230), xr:[10,190], yr:[0,1.12], xlabel:'\\theta\\;(\\text{deg})', ylabel:'\\text{power}', pad, xticksOverride:[10,40,70,100,130,160,190], xtickfmt:v => String(v-SH), yticksOverride:[0,0.5,1]});
      a.hline(0.5, {color:P.COL.muted, dash:'3 3', opacity:0.7});
      a.curve(t => pat(N, t-SH, 0), {color:P.COL.muted, dash:'6 4', width:1.8, n:1500});
      a.curve(t => pat(N, t-SH, s), {color:P.COL.out, width:2.8, n:1500});
      e.forEach(x => { if(x !== null) a.point(x+SH, 0.5, {color:P.COL.mid, r:4.5}); });
      const b = P.Axes({w, h:ph?220:gh(230), xr:[LOG(2), LOG(64)], yr:[0,100], xlabel:'N', ylabel:'\\text{width}\\;(\\text{deg})', pad, xticksOverride:[2,4,8,16,32,64].map(LOG), xtickfmt:lt, yticksOverride:[0,50,100]});
      const Ns = Array.from({length:63}, (_, i) => i + 2);
      const runs = (sv, o) => { let cur = []; Ns.forEach(n => { const w = width(n, sv, 0.2); if(w === null){ if(cur.length > 1) b.poly(cur, o); cur = []; } else cur.push([LOG(n), w]); }); if(cur.length > 1) b.poly(cur, o); };
      runs(0, {color:P.COL.muted, dash:'6 4', width:1.8});
      runs(s, {color:P.COL.out, width:2.6});
      b.vline(LOG(N), {color:P.COL.ink, dash:'3 3', opacity:0.8});
      if(wS !== null) b.point(LOG(N), wS, {color:P.COL.out, r:5});
      root.querySelector('.plots').innerHTML = `<div class="plot-wrap">${a.svg()}</div><div class="plot-wrap">${b.svg()}</div>`;
      root.querySelector('.lab-eq').innerHTML = T_('P(\\theta)=\\left[\\frac{\\sin(N\\psi/2)}{N\\sin(\\psi/2)}\\right]^{2},\\quad\\psi=\\pi(\\sin\\theta-\\sin\\theta_0)');
      root.querySelector('.ro').innerHTML = M(`
        <div><dt>Half-power width, steered</dt><dd class="okv">${wS === null ? 'none' : num(wS, 1)+'°'}</dd></div>
        <div><dt>Half-power width, broadside</dt><dd>${wB === null ? 'none' : num(wB, 1)+'°'}</dd></div>
        <div><dt>Steered over broadside</dt><dd>${(wB && wS !== null) ? num(wS/wB, 2) : '–'}</dd></div>
        <div><dt>Peak gain $10\\log_{10}N$</dt><dd>${num(10*LOG(N), 1)}&nbsp;dB</dd></div>`);
      root.querySelector('.derive').innerHTML = M(`<div class="note ok"><span class="note-h">${s === 0 ? 'Broadside' : 'Steered beam'}</span>${s === 0
        ? 'The beam points straight out of the array. This is its narrowest setting, and the width falls as $1/N$.'
        : (wS === null ? 'The beam points to $'+num(s, 0)+'^{\\circ}$ and its main lobe reaches the horizon, so the half-power width is not defined.' : 'The beam points to $'+num(s, 0)+'^{\\circ}$. Its width is $'+num((wB && wS !== null) ? wS/wB : 0, 2)+'$ times the broadside width, because a step in $\\sin\\theta$ is a longer step in $\\theta$ away from broadside.')}</div>`);
      outs(root, st, [['n',0],['s',0]]);
    }
    return { mount(root){
      root.innerHTML = shell(`
        ${slider('n','Elements $N$',2,64,1,st.n,'')}${slider('s','Steering angle',-80,80,1,st.s,'degrees')}`);
      wire(root, st, draw);
    }};
  })();


  return { RU, EB, BF };
})());
