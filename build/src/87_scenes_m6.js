/* ==========================================================================
   Module 6 — Cellular Systems and Next-Generation Networks.

   The last chapter of the course. Chapters 1 to 5 built one link: its path
   loss, its fading, its modulation, its echoes and its multiple access. This
   chapter joins many links into a network. Reusing the same band in distant
   cells raises the capacity, at the price of co-channel interference.

   Section 6.1 treats the cellular concept: reuse, the cluster, the signal-to-
   interference ratio, sectoring and cell splitting. Section 6.2 treats the
   mobile moving between cells (handoff) and the sharing of channels in one
   cell (trunking and the Erlang B formula). Section 6.3 turns these tools
   into a capacity and coverage estimate, then follows the generations from
   1G to LTE, 5G and the directions of 6G, with beamforming at system level.

   Every teaching scene is a slide: one figure on the left, two to four cards
   on the right. A derivation is shown in full, one step to a line. Each
   teaching section closes with a gallery and a laboratory.

   Colour: cyan is the wanted signal or a transmitter, amber the channel or a
   cell, green the received or carried quantity, violet an intermediate
   quantity or a design choice, red interference, blocking or a dropped call.

   Section and equation numbers in the comments refer to the March 2020
   draft of Goldsmith, Wireless Communications, posted for Stanford EE359.
   Handoff, trunking and the Erlang B formula are developed in Rappaport,
   Wireless Communications: Principles and Practice, Chapter 3; those scenes
   name it in a card and carry no anchor. Every simulated trace uses a seeded
   generator, so the artifact stays byte-reproducible.
   ========================================================================== */
(function(){
const P = PLOT, C = P.COL;

let GAL = false;
const SZ  = o => Object.assign({w:560,h:380,pad:{l:64,r:26,t:24,b:46}}, GAL ? {w:520,h:250,pad:{l:64,r:26,t:24,b:42}} : {}, o);
const gal = f => () => { GAL = true; try { return f(); } finally { GAL = false; } };
const LOG = Math.log10, PI = Math.PI, EXP = Math.exp, SQ = Math.sqrt;
const EY1 = 'Chapter 6 · The cellular concept', EY2 = 'Chapter 6 · Handoff and trunking', EY3 = 'Chapter 6 · Capacity, 4G, 5G and 6G', EY4 = 'Chapter 6 · Summary';

/* ---- seeded generators, so every figure is the same on every build ---- */
function urand(seed){
  let a = seed>>>0;
  return () => { a = (a + 0x6D2B79F5)>>>0; let t = a;
    t = Math.imul(t ^ (t>>>15), t | 1); t ^= t + Math.imul(t ^ (t>>>7), t | 61);
    return ((t ^ (t>>>14))>>>0) / 4294967296; };
}
function rng(seed){ const u = urand(seed); return () => SQ(-2*Math.log(u()+1e-12)) * Math.cos(2*PI*u()); }

/* ---- the mathematics every figure draws from ---- */
const lin = d => Math.pow(10, d/10), dbOf = x => 10*LOG(x);
const lg = x => LOG(Math.max(x, 1e-12));
/* cluster size and the SIR of the six-interferer model */
const clusterN = (i, j) => i*i + i*j + j*j;
const ALLOWED = [1, 3, 4, 7, 9, 12, 13, 16, 19, 21];
const IJ = {1:[1,0], 3:[1,1], 4:[2,0], 7:[2,1], 9:[3,0], 12:[2,2], 13:[3,1], 16:[4,0], 19:[3,2], 21:[4,1]};
const reuseRatio = N => SQ(3*N);
const sirDb = (N, n, i0) => dbOf(Math.pow(reuseRatio(N), n)/(i0 == null ? 6 : i0));
/* Erlang B by the standard recursion; offered traffic A in Erlangs, C channels */
function erlB(A, Cn){ let B = 1; for(let k=1;k<=Cn;k++) B = A*B/(k + A*B); return B; }
/* the offered traffic that C channels carry at blocking B (bisection) */
function trafficFor(Cn, B){ let lo = 0, hi = 2*Cn + 10;
  for(let k=0;k<80;k++){ const m = (lo+hi)/2; if(erlB(m, Cn) < B) lo = m; else hi = m; }
  return lo; }
/* the smallest number of channels that carries A at blocking B or better */
function channelsFor(A, B){ let Cn = 1; while(erlB(A, Cn) > B) Cn++; return Cn; }
/* free-space path loss in dB, distance in metres and frequency in hertz */
const fspl = (d, f) => 20*LOG(d) + 20*LOG(f) - 147.55;
/* power pattern of N half-wavelength-spaced elements steered to st degrees, peak 1 */
function arrayPat(N, thDeg, stDeg){
  const ps = PI*(Math.sin(thDeg*PI/180) - Math.sin((stDeg||0)*PI/180)), den = N*Math.sin(ps/2);
  if(Math.abs(den) < 1e-12) return 1;
  const a = Math.sin(N*ps/2)/den; return a*a; }

/* ---- figure helpers ---- */
const decTex = v => '10^{'+Math.round(v)+'}';
const bar = (a, x0, x1, y0, y1, col, op) => a.under(`<rect x="${a.sx(x0).toFixed(1)}" y="${a.sy(Math.max(y0,y1)).toFixed(1)}"
  width="${(a.sx(x1)-a.sx(x0)).toFixed(1)}" height="${Math.abs(a.sy(y0)-a.sy(y1)).toFixed(1)}" fill="${col}" opacity="${op==null?1:op}" rx="2"/>`);
/* the fill of channel group k out of n groups, readable in both themes */
const groupFill = (k, n) => `hsl(${Math.round(360*k/Math.max(n,1)+20)} 62% 56% / 0.72)`;

/* ---- the scene shell: one figure, a few cards, some of them revealed in steps ---- */
const SMALLW = new Set(['a','an','the','of','in','on','at','to','and','or','for','with','by','vs','is','are','from']);
const hd = s => s.split(' ').map((w,i) => (i && SMALLW.has(w)) ? w : w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
function SL(o){
  const cards = o.cards.map(c => Array.isArray(c) ? {t:'reveal', at:c[0], items:[c[1]]} : c);
  const steps = o.steps != null ? o.steps : Math.max(0, ...o.cards.filter(Array.isArray).map(c => c[0]));
  const left = o.figs ? [{t:'grid', cols:1, gap:'10px', items:o.figs.map(([s,c]) => [{t:'fig', frame:true, svg:s, caption:c}])}]
                      : [{t:'fig', frame:true, grow:true, svg:o.fig, caption:o.cap}];
  return { id:o.id, module:'M6', nav:o.nav || o.title, title:o.title, objective:o.obj, keywords:o.kw, slide:true, steps,
    budget:o.budget,
    blocks:[{t:'eyebrow', text:o.ey || EY1}, {t:'title', text:o.hd || hd(o.title)},
            {t:'cols', ratio:o.ratio || 'c-5-7', fill:true, left, right:cards}] };
}
const def  = (head, html, ask) => ({t:'note', kind:'def',  head, html, ask});
const warn = (head, html) => ({t:'note', kind:'warn', head, html});
const ok   = (head, html) => ({t:'note', kind:'ok',   head, html});
const err  = html => ({t:'note', kind:'err', head:'Common error', html});
const eq   = (label, tex, note, extra) => Object.assign({t:'eq', label, tex, note}, extra);
const gv   = (stmt, q, key, choices, answer, why) => def('Given', stmt + '<div class="nsep"></div>' + q, {key, choices, answer, why});
const gallery = cfg => ({ id:cfg.id, module:'M6', nav:cfg.nav, title:cfg.title,
  objective:cfg.objective, keywords:cfg.keywords,
  budget:'a gallery of four everyday cases. Each figure is one example',
  slide:true, steps:cfg.notes.length-1, blocks:[
  {t:'eyebrow', text:cfg.eyebrow}, {t:'title', text:cfg.title},
  {t:'cols', ratio:'c-8-4', fill:true, left:[
    {t:'grid', cols:2, gap:'18px 22px', items:cfg.figs.map(([svg,cap]) => [{t:'fig', frame:true, svg, caption:cap}])}
  ], right:cfg.notes.map((n,i) => i ? {t:'reveal', at:i, items:[n]} : n)}
]});

const SC = [];

/* ======================================================================
   Figures · 6.1 the cellular concept
   ====================================================================== */

/* the six first-tier co-channel cells of the cell at the origin for the pattern (i, j), in units of the cell radius */
function r_centres(i, j){
  const cx = i*SQ(3) + j*SQ(3)/2, cy = j*1.5, o = [];
  for(let k=0;k<6;k++){ const a = k*PI/3; o.push([cx*Math.cos(a) - cy*Math.sin(a), cx*Math.sin(a) + cy*Math.cos(a)]); }
  return o;
}
/* the channel group of the cell (q, r) in the pattern (i, j); equal keys mean equal channels */
function r_group(q, r, i, j){
  const N = clusterN(i, j), v2x = -j, v2y = i + j;
  const m = x => ((x % N) + N) % N;
  return m(q*v2y - r*v2x)*N + m(i*r - j*q);
}
/* a hexagonal map of the pattern N. Pointy-top cells of radius 1, neighbours at multiples of 60 degrees.
   o: w, h, xr, yr (half extents in cell radii), text (a function of the cell giving its label), mark (list of [q,r] with a bold ring),
   ring (list of [q,r] with a red ring), box (list of [q,r] outlined as one block), centre (draw the centre cell outline), path (centres to join by arrows) */
function r_map(N, o){
  o = o || {};
  const w = o.w || 560, h = o.h || 380, X = o.xr || 4.6, Y = o.yr || 3.1, m = 12;
  const s = Math.min((w-2*m)/(2*X), (h-2*m)/(2*Y)), ox = w/2, oy = h/2;
  const [i, j] = IJ[N] || [1, 0];
  const px = x => ox + x*s, py = y => oy - y*s;
  const cell = (q, r) => [SQ(3)*(q + r/2), 1.5*r];
  const hexPts = (x, y, rad) => { const p = []; for(let k=0;k<6;k++){ const a = (30+60*k)*PI/180; p.push([px(x+rad*Math.cos(a)).toFixed(1), py(y+rad*Math.sin(a)).toFixed(1)].join(',')); } return p.join(' '); };
  const keys = new Map(); let out = '';
  const cells = [];
  for(let r=-9;r<=9;r++) for(let q=-12;q<=12;q++){
    const [x, y] = cell(q, r); if(Math.abs(x) > X - 0.8 || Math.abs(y) > Y - 0.95) continue;
    const g = r_group(q, r, i, j); if(!keys.has(g)) keys.set(g, keys.size);
    cells.push([q, r, x, y, keys.get(g)]);
  }
  /* the cells at the origin first, so the group colours are fixed by the origin cell */
  const lab = k => N <= 12 ? 'ABCDEFGHIJKL'[k] : String(k+1);
  cells.forEach(([q, r, x, y, k]) => {
    out += `<polygon points="${hexPts(x, y, 1)}" fill="${o.plain ? 'none' : groupFill(k, N)}" stroke="${C.muted}" stroke-opacity="0.55" stroke-width="1.2" stroke-linejoin="round"/>`;
    const t = o.text ? o.text(q, r, k) : (o.noLabel ? '' : lab(k));
    if(t) out += `<text x="${px(x).toFixed(1)}" y="${(py(y)+5).toFixed(1)}" paint-order="stroke" stroke="var(--fig-halo,#FCF9F3)" stroke-width="3" stroke-linejoin="round" font-size="${Math.max(11, Math.min(18, s*0.5)).toFixed(0)}" fill="${C.ink}" text-anchor="middle" font-family="var(--sans)" font-weight="600">${t}</text>`;
  });
  const ring = (list, col, wd) => (list || []).forEach(([q, r]) => { const [x, y] = cell(q, r); out += `<polygon points="${hexPts(x, y, 0.93)}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linejoin="round"/>`; });
  ring(o.ring, C.err, 3.4); ring(o.mark, C.ink, 3.4);
  if(o.box){
    const set = new Set(o.box.map(c => c.join(','))), dirs = [[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
    o.box.forEach(([q, r]) => { const [x, y] = cell(q, r);
      for(let k=0;k<6;k++){ const nb = [q + dirs[k][0], r + dirs[k][1]]; if(set.has(nb.join(','))) continue;
        const a0 = (60*k-30)*PI/180, a1 = (60*k+30)*PI/180;
        out += `<line x1="${px(x+Math.cos(a0)).toFixed(1)}" y1="${py(y+Math.sin(a0)).toFixed(1)}" x2="${px(x+Math.cos(a1)).toFixed(1)}" y2="${py(y+Math.sin(a1)).toFixed(1)}" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`; } });
  }
  if(o.path){ const pts = o.path.map(([q, r]) => cell(q, r));
    for(let k=1;k<pts.length;k++){ const [x0, y0] = pts[k-1], [x1, y1] = pts[k], L = Math.hypot(x1-x0, y1-y0), ux = (x1-x0)/L, uy = (y1-y0)/L;
      const a = [x0+ux*0.2, y0+uy*0.2], b = [x1-ux*0.25, y1-uy*0.25];
      out += `<line x1="${px(a[0]).toFixed(1)}" y1="${py(a[1]).toFixed(1)}" x2="${px(b[0]).toFixed(1)}" y2="${py(b[1]).toFixed(1)}" stroke="${C.ink}" stroke-width="3"/>`;
      const hx = px(b[0]), hy = py(b[1]), dx = ux, dy = -uy;
      out += `<path d="M${hx.toFixed(1)},${hy.toFixed(1)} L${(hx-11*dx-5.5*dy).toFixed(1)},${(hy-11*dy+5.5*dx).toFixed(1)} L${(hx-11*dx+5.5*dy).toFixed(1)},${(hy-11*dy-5.5*dx).toFixed(1)} Z" fill="${C.ink}"/>`; } }
  (o.extra || []).forEach(f => { out += f({px, py, s}); });
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Inter,-apple-system,sans-serif">${out}</svg>`;
}
/* a label in a map, in TeX through the shared label helper */
const r_tex = (txt, x, y, col, fs) => ({px, py}) => P.texName(txt, {xMid:px(x), baseline:py(y)+3, size:fs || 16, color:col || C.ink, figW:560});

/* 6.0 · the opening: SIR against the cluster size, and the map of the seven-cell pattern */
function figROpenMap(){ return r_map(7, {h:210, w:560, xr:4.6, yr:2.9, box:[[0,0],[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]]}); }
function figROpenSir(){
  const a = P.Axes(SZ({h:210, xr:[0,22], yr:[0,32], xlabel:'N', ylabel:'\\text{SIR}\\;(\\text{dB})', xstep:4, ystep:10, yticksOverride:[0,10,20,30]}));
  a.hline(18, {color:C.err, dash:'6 4', opacity:1});
  a.curve(N => N < 1 ? NaN : sirDb(N, 4), {color:C.out, width:2.6, n:200});
  ALLOWED.forEach(N => a.point(N, sirDb(N, 4), {color:C.mid, r:4.2}));
  return a.svg();
}

/* 6.1 · why many small cells: the map with three channel groups of ten channels */
function figRWhy(){ return r_map(3, {h:380, xr:4.6, yr:3.5, text:(q, r, k) => '10'}); }
/* 6.1 · reuse and the cluster: N = 7 */
function figRReuse(){ return r_map(7, {xr:4.6, yr:3.5, box:[[0,0],[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]]}); }
/* 6.1 · the move i then j: from the cell at the origin to its nearest co-channel cell, pattern (2, 1) */
function figRMove(){
  return r_map(7, {noLabel:true, plain:true, xr:5.6, yr:3.5, path:[[0,0],[1,0],[2,0],[2,1]], mark:[[0,0]], ring:[[2,1]],
    extra:[({px, py}) => `<line x1="${px(0).toFixed(1)}" y1="${py(0).toFixed(1)}" x2="${px(4.33).toFixed(1)}" y2="${py(1.5).toFixed(1)}" stroke="${C.err}" stroke-width="2.2" stroke-dasharray="6 4"/>`,
      r_tex('i=2', 1.73, -0.62, C.ink, 15), r_tex('j=1', 5.2, 0.15, C.ink, 15), r_tex('D', 1.9, 1.05, C.err, 17)]});
}
/* 6.1 · the cell, its radius and the six first-tier co-channel cells, N = 7 */
function figRCochan(){
  const cs = r_centres(2, 1);
  return r_map(7, {h:380, xr:6.4, yr:6.0, plain:true, noLabel:true, mark:[[0,0]],
    extra:[({px, py, s}) => { let o = ''; cs.forEach(([x, y]) => { o += `<circle cx="${px(x).toFixed(1)}" cy="${py(y).toFixed(1)}" r="${(0.58*s).toFixed(1)}" fill="${C.err}" opacity="0.30" stroke="${C.err}" stroke-width="2.6"/>`; });
      o += `<line x1="${px(0).toFixed(1)}" y1="${py(0).toFixed(1)}" x2="${px(cs[0][0]).toFixed(1)}" y2="${py(cs[0][1]).toFixed(1)}" stroke="${C.ink}" stroke-width="2.2" stroke-dasharray="6 4"/>`;
      return o; },
      ({px, py}) => `<line x1="${px(0).toFixed(1)}" y1="${py(0).toFixed(1)}" x2="${px(0.866).toFixed(1)}" y2="${py(0.5).toFixed(1)}" stroke="${C.ink}" stroke-width="2"/>`,
      r_tex('D', 2.2, 1.2, C.ink, 17), r_tex('R', 0.3, 0.62, C.ink, 15)]});
}
/* 6.1 · the six interferers, three gains of the same picture: the SIR in dB against the cluster size N, the allowed sizes marked */
function figRSirN(){
  const a = P.Axes(SZ({xr:[0,22], yr:[-5,45], xlabel:'N', ylabel:'\\text{SIR}\\;(\\text{dB})', xstep:4, ystep:10, yticksOverride:[0,10,20,30,40]}));
  a.hline(18, {color:C.err, dash:'6 4', opacity:1}); a.hline(9, {color:C.muted, dash:'3 3', opacity:0.9});
  [[2, C.muted], [3, C.in], [4, C.out], [5, C.mid]].forEach(([n, col]) => a.curve(N => N < 1 ? NaN : sirDb(N, n), {color:col, width:2.4, n:200}));
  [[3, C.in, 11.7], [4, C.out, 19.9], [5, C.mid, 30.6]].forEach(([n, col, y]) => ALLOWED.forEach(N => a.point(N, sirDb(N, n), {color:col, r:3.6})));
  a.note(21.6, 41.2, 'n=5', {tex:true, color:C.mid, anchor:'end', fs:13}); a.note(21.6, 32.2, 'n=4', {tex:true, color:C.out, anchor:'end', fs:13});
  a.note(21.6, 23.3, 'n=3', {tex:true, color:C.in, anchor:'end', fs:13}); a.note(21.6, 5.4, 'n=2', {tex:true, color:C.muted, anchor:'end', fs:13});
  a.note(0.3, 19.6, '18\\;\\text{dB}', {tex:true, color:C.err, anchor:'start', fs:13});
  return a.svg();
}
/* 6.1 · bars of a quantity over cluster sizes (used by the examples) */
function r_bars(vals, o){
  const n = vals.length;
  const a = P.Axes(SZ({xr:[0,n], yr:o.yr, xlabel:o.xlabel || '', ylabel:o.ylabel, xticksOverride:vals.map((v, k) => k+0.5), xtickfmt:v => String(o.names[Math.floor(v)]), xstep:1, yticksOverride:o.yticks, ytickfmt:o.ytickfmt || (v => String(v))}));
  if(o.line != null) a.hline(o.line, {color:C.err, dash:'6 4', opacity:1});
  vals.forEach((v, k) => { bar(a, 0.14+k, 0.86+k, 0, v, o.col(v, k), 0.88); a.note(0.5+k, v + o.dy, o.fmt(v), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a;
}
/* Example 1 · carriers per cell for N = 4, 7 and 12 */
function figRCarr(){ const a = r_bars([31, 17, 10], {yr:[0, 38], yticks:[0, 10, 20, 30], names:[4, 7, 12], xlabel:'N', ylabel:'\\text{carriers per cell}', col:(v, k) => [C.out, C.mid, C.h][k], dy:1.3, fmt:v => String(v)}); return a.svg(); }
/* Example 2 · the SIR for four cluster sizes, n = 4 */
function figRSirBars(){
  const Ns = [3, 4, 7, 12], v = Ns.map(N => sirDb(N, 4));
  const a = r_bars(v, {yr:[0, 28], yticks:[0, 10, 20], names:Ns, xlabel:'N', ylabel:'\\text{SIR}\\;(\\text{dB})', line:18, col:x => x >= 18 ? C.out : C.err, dy:1.1, fmt:x => x.toFixed(1)});
  return a.svg();
}
/* 6.1 · the SIR at the cell edge of the seven-cell pattern: exact distances against the six-equal-interferers estimate.
   The mobile stands on the edge of the central cell, at angle phi from the middle of an edge (0) to a vertex (30 degrees). */
function r_edgeSir(n, phiDeg){
  const cs = r_centres(2, 1), a = (phiDeg)*PI/180, rad = (SQ(3)/2)/Math.cos(a), x = rad*Math.cos(a), y = rad*Math.sin(a);
  let I = 0; cs.forEach(([cx, cy]) => { I += Math.pow(Math.hypot(x-cx, y-cy), -n); });
  return dbOf(Math.pow(rad, -n)/I);
}
function figRReal(){
  const a = P.Axes(SZ({xr:[0,30], yr:[8,24], xlabel:'\\text{position on the cell edge}\\;(^\\circ)', ylabel:'\\text{SIR}\\;(\\text{dB})', xstep:10, ystep:4, yticksOverride:[8,12,16,20,24]}));
  a.hline(18, {color:C.err, dash:'6 4', opacity:1});
  a.hline(sirDb(7, 4), {color:C.out, dash:'3 3', opacity:0.9}); a.hline(sirDb(7, 3), {color:C.in, dash:'3 3', opacity:0.9});
  a.curve(p => r_edgeSir(4, p), {color:C.out, width:2.8, n:120}); a.curve(p => r_edgeSir(3, p), {color:C.in, width:2.8, n:120});
  a.note(29.5, 22.6, 'n=4', {tex:true, color:C.out, anchor:'end', fs:14}); a.note(29.5, 14.4, 'n=3', {tex:true, color:C.in, anchor:'end', fs:14});
  a.note(0.5, 16.7, '18\\;\\text{dB}', {tex:true, color:C.err, anchor:'start', fs:13});
  return a.svg();
}
/* 6.1 · the SIR against the path-loss exponent, one line for each cluster size */
function figRSirLine(){
  const a = P.Axes(SZ({xr:[2,6.7], yr:[0,40], xlabel:'n', ylabel:'\\text{SIR}\\;(\\text{dB})', xstep:1, ystep:10, yticksOverride:[0,10,20,30,40]}));
  a.poly([[2, 18], [5.8, 18]], {color:C.err, dash:'6 4', width:1.6});
  [[3, C.muted], [4, C.in], [7, C.out], [12, C.mid]].forEach(([N, col]) => { a.curve(n => n > 5.8 ? NaN : sirDb(N, n), {color:col, width:2.6, n:60});
    a.note(5.9, sirDb(N, 5.8) - 0.8, 'N='+N, {tex:true, color:col, anchor:'start', fs:13}); });
  return a.svg();
}
/* Example 3 · the smallest cluster size that gives 18 dB, as a number and as an allowed size */
function figRMinN(){
  const ns = [5, 4, 3], need = n => Math.pow(6*lin(18), 2/n)/3, got = [4, 7, 19];
  const a = r_bars(ns.map(need), {yr:[0, 25], yticks:[0, 5, 10, 15, 20], names:ns, xlabel:'n', ylabel:'N', col:() => C.mid, dy:3.2, fmt:v => v.toFixed(1)});
  got.forEach((g, k) => a.point(0.5+k, g, {color:C.out, r:5.5}));
  return a.svg();
}
/* 6.1 · a hexagonal map with the 120-degree sector of the central cell and the first-tier cells it hears */
function figRSector(){
  const cs = r_centres(2, 1);
  return r_map(7, {h:380, xr:6.4, yr:6.0, plain:true, noLabel:true, mark:[[0,0]],
    extra:[({px, py, s}) => { let o = '';
      const arc = []; for(let k=0;k<=24;k++){ const t = (30+120*k/24)*PI/180; arc.push([5.0*Math.cos(t), 5.0*Math.sin(t)]); }
      o += `<polygon points="${[[0,0]].concat(arc).map(p => px(p[0]).toFixed(1)+','+py(p[1]).toFixed(1)).join(' ')}" fill="${C.in}" opacity="0.16" stroke="${C.in}" stroke-width="2"/>`;
      cs.forEach(([x, y], k) => { const hit = k === 1 || k === 2;
        o += `<circle cx="${px(x).toFixed(1)}" cy="${py(y).toFixed(1)}" r="${(0.58*s).toFixed(1)}" fill="${hit ? C.err : 'none'}" opacity="${hit ? 0.34 : 0.8}" stroke="${hit ? C.err : C.muted}" stroke-width="${hit ? 3 : 1.8}" ${hit ? '' : 'stroke-dasharray="4 4"'}/>`; });
      return o; }]});
}
/* Example 4 · omnidirectional and sectored SIR for N = 4, and the omnidirectional N = 7 */
function figRSectBars(){
  const v = [sirDb(4, 4, 6), sirDb(4, 4, 2), sirDb(7, 4, 6)];
  const a = P.Axes(SZ({xr:[0,3], yr:[0,28], xlabel:'', ylabel:'\\text{SIR}\\;(\\text{dB})', xticksOverride:[0.5,1.5,2.5], xtickfmt:x => ['N=4 omni','N=4 sectors','N=7 omni'][Math.floor(x)], xstep:1, yticksOverride:[0,10,20]}));
  a.hline(18, {color:C.err, dash:'6 4', opacity:1});
  v.forEach((x, k) => { bar(a, 0.14+k, 0.86+k, 0, x, x >= 18 ? C.out : C.err, 0.88); a.note(0.5+k, x+1.1, x.toFixed(1), {tex:true, anchor:'middle', color:C.ink, fs:14}); });
  return a.svg();
}
/* Example 4 (2/2) · carriers per site */
function figRSectCarr(){
  const a = r_bars([17, 30], {yr:[0, 38], yticks:[0, 10, 20, 30], names:['N=7 omni','N=4, 3 sectors'], ylabel:'\\text{carriers per site}', col:(v, k) => [C.mid, C.out][k], dy:1.3, fmt:v => String(v)});
  return a.svg();
}
/* 6.1 · cell splitting: seven cells of radius R, and the smaller cells of radius R/2 that replace the middle one */
function figRSplit(){
  const w = 560, h = 380, X = 4.6, Y = 3.1, m = 12, s = Math.min((w-2*m)/(2*X), (h-2*m)/(2*Y)), ox = w/2, oy = h/2;
  const px = x => ox + x*s, py = y => oy - y*s;
  const hexPts = (x, y, rad) => { const p = []; for(let k=0;k<6;k++){ const a = (30+60*k)*PI/180; p.push(px(x+rad*Math.cos(a)).toFixed(1)+','+py(y+rad*Math.sin(a)).toFixed(1)); } return p.join(' '); };
  let out = '';
  /* small cells: a lattice of radius 1/2 inside the disc of radius 1.55 around the origin */
  for(let r=-8;r<=8;r++) for(let q=-10;q<=10;q++){
    const yy = 0.75*r, xx = 0.5*SQ(3)*(q + r/2); if(Math.hypot(xx, yy) > 1.45) continue;
    out += `<polygon points="${hexPts(xx, yy, 0.5)}" fill="${C.h}" fill-opacity="0.22" stroke="${C.h}" stroke-width="1.4" stroke-linejoin="round"/>`; }
  for(let r=-3;r<=3;r++) for(let q=-4;q<=4;q++){ const x = SQ(3)*(q + r/2), y = 1.5*r; if(Math.abs(x) > X + 0.9 || Math.abs(y) > Y + 0.9) continue;
    out += `<polygon points="${hexPts(x, y, 1)}" fill="none" stroke="${C.ink}" stroke-opacity="${(q === 0 && r === 0) ? 1 : 0.5}" stroke-width="${(q === 0 && r === 0) ? 3.4 : 1.4}" stroke-linejoin="round"/>`; }
  out += P.texName('R', {xMid:px(0.3), baseline:py(0.5)-4, size:15, color:C.ink, figW:w});
  out += `<line x1="${px(0).toFixed(1)}" y1="${py(0).toFixed(1)}" x2="${px(0.866).toFixed(1)}" y2="${py(0.5).toFixed(1)}" stroke="${C.ink}" stroke-width="2"/>`;
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" font-family="Inter,-apple-system,sans-serif">${out}</svg>`;
}
/* Example 5 · the number of cells before and after the split */
function figRSplitBars(){
  const a = r_bars([192, 770], {yr:[0, 900], yticks:[0, 300, 600, 900], names:['R=1.6 km','R=0.8 km'], ylabel:'\\text{cells in the city}', col:(v, k) => [C.mid, C.out][k], dy:36, fmt:v => String(v)});
  return a.svg();
}
/* the triangle of the cluster-size derivation: i steps, a turn of 60 degrees, j steps */
function figRTriangle(){
  const i = 2, j = 1, B = [i*SQ(3), 0], Cc = [i*SQ(3) + j*SQ(3)/2, j*1.5];
  const a = P.Axes(SZ({xr:[-0.5,5.5], yr:[-1.2,2.6], xlabel:'x/R', ylabel:'y/R', xstep:1, ystep:1, yticksOverride:[-1,0,1,2]}));
  a.poly([[0,0], B, Cc, [0,0]], {color:C.ink, width:2.2});
  a.poly([[0,0], Cc], {color:C.err, width:3});
  a.point(0, 0, {color:C.ink, r:5}); a.point(B[0], B[1], {color:C.mid, r:5}); a.point(Cc[0], Cc[1], {color:C.err, r:5.5});
  a.note(B[0]/2, -0.55, 'i\\sqrt3\\,R', {tex:true, color:C.ink, anchor:'middle', fs:14});
  a.note(4.62, 0.62, 'j\\sqrt3\\,R', {tex:true, color:C.ink, anchor:'start', fs:14});
  a.note(1.5, 1.05, 'D', {tex:true, color:C.err, anchor:'end', fs:17});
  a.note(B[0]-0.12, 0.42, '120^\\circ', {tex:true, color:C.mid, anchor:'end', fs:13});
  return a.svg();
}
/* the chain of the chapter, six boxes in two rows */
function figRChain(){
  const it = [], bx = k => 30 + k*172, y1 = 40, y2 = 150;
  const top = [['\\text{reuse, }N', C.in], ['\\text{SIR}', C.h], ['\\text{sectors, splitting}', C.mid]];
  const bot = [['\\text{handoff}', C.err], ['\\text{trunking}', C.out], ['\\text{capacity, coverage}', C.in]];
  top.forEach(([t, c], k) => { it.push({t:'box', x:bx(k), y:y1, w:140, h:62, label:t, tex:true, fs:14, color:c});
    if(k < 2) it.push({t:'arrow', x1:bx(k)+140, y1:y1+31, x2:bx(k+1), y2:y1+31, color:C.muted}); });
  bot.forEach(([t, c], k) => { it.push({t:'box', x:bx(2-k), y:y2, w:140, h:62, label:t, tex:true, fs:14, color:c});
    if(k < 2) it.push({t:'arrow', x1:bx(2-k), y1:y2+31, x2:bx(1-k)+140, y2:y2+31, color:C.muted}); });
  it.push({t:'arrow', x1:bx(2)+70, y1:y1+62, x2:bx(2)+70, y2:y2, color:C.muted});
  it.push({t:'text', x:280, y:250, label:'\\text{cellular systems, 4G, 5G and 6G}', tex:true, fs:14, color:C.muted});
  return P.blocks({w:560, h:270, items:it});
}

/* ======================================================================
   Scenes · 6.0 opening and 6.1 the cellular concept
   AG = Goldsmith, March 2020 draft. 15.1 cell fundamentals, 15.2 channel reuse (cluster, eq for D),
   15.3.1 SIR of orthogonal systems (15.3 to 15.7), 15.4 interference reduction (sectorization).
   ====================================================================== */
SC.push(

{ id:'m6-open', module:'M6', nav:'Chapter 6 opening', title:'Cellular Systems and Next-Generation Networks',
  objective:'See how reusing channels in distant cells raises capacity, and which three tools limit and then restore it.',
  keywords:'chapter 6 overview cellular concept frequency reuse cluster sir sectoring cell splitting handoff trunking erlang b capacity lte 5g 6g beamforming',
  dark:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 6 · Cellular systems and next-generation networks'},
  {t:'title', level:1, text:'Cellular Systems and Next-Generation Networks'},
  {t:'lede', text:'Chapters 1 to 5 built one link. This chapter joins many links into a network. The same channels are used again in distant cells, and the price is interference from the other cells.'},
  {t:'cols', ratio:'c-6-6', vcenter:true, left:[
    {t:'stack', style:'--ts:1.6;gap:34px', items:[
      {t:'note', kind:'warn', head:'Result 1', html:'<span style="color:var(--graphite)">With seven channel groups and path-loss exponent $4$, the signal-to-interference ratio at the cell edge is $18.7\\ \\text{dB}$. With three groups it is $11.3\\ \\text{dB}$.</span>'},
      {t:'note', kind:'warn', head:'Result 2', html:'<span style="color:var(--graphite)">At $1\\%$ blocking, one pool of $30$ channels accepts $20.3$ erlangs of offered traffic. Three pools of $10$ channels accept only $13.4$ erlangs.</span>'}
    ]}
  ], right:[
    {t:'grid', cols:1, gap:'10px', items:[
      [{t:'fig', svg:figROpenMap}],
      [{t:'fig', svg:figROpenSir}]
    ]}
  ]}
]},

/* ---------------------------------------------------------------- 6.1 ---- */
SL({ id:'m6-why', title:'Capacity with small cells',
  obj:'Explain why reusing channels raises the capacity of an area, and compute the channels of one cell from the system total.',
  kw:'cellular idea frequency reuse channel groups cluster size capacity total channels per cell reuse factor 1/n clusters in area',
  fig:figRWhy, cap:'A system with $30$ channels. Three channel groups repeat across the map, so each small cell has $10$ channels.',
  cards:[
    def('Frequency reuse', 'The spectrum is limited. A cellular system cuts an area into <b>cells</b> and uses the same channel again in cells that are far apart. This is <b>frequency reuse</b>.'),
    [1, eq('Step 1 · Channels of one cell', 'S=k\\,N\\quad\\Longrightarrow\\quad k=\\frac{S}{N}=\\frac{30}{3}=10',
      '$S$ is the number of channels in the system, $N$ the cells in one <b>cluster</b> and $k$ the channels of one cell. A cluster uses every channel exactly once.')],
    [1, eq('Step 2 · Capacity of the area', 'C=M\\,k\\,N=M\\,S,\\qquad M=\\frac{A_{\\text{area}}}{N\\,A_{\\text{cell}}}',
      'The cluster repeats $M$ times in the area, so $C$ counts all channels at work. For a fixed cell size, a smaller $N$ gives a larger $M$ and more capacity.')],
    [2, gv('A system has $S=30$ channels and a cluster of $N=3$ cells.', 'One cell has', 'm6-why', ['$10$ channels','$3$ channels','$30$ channels'], 0, '$k=S/N=30/3=10$.')]
  ]}),

SL({ id:'m6-reuse', title:'Reuse the same frequencies, far apart',
  obj:'Read a reuse map: find the cluster, the co-channel cells and the reuse distance.',
  kw:'cluster co-channel cells reuse distance hexagon cell radius seven cell pattern channel groups letters map',
  fig:figRReuse, cap:'Seven channel groups, A to G. Cells with the same letter share their channels. The bold block is one cluster.',
  cards:[
    def('Cluster', 'A <b>cluster</b> is the block of $N$ cells that together use all the channels once. The same pattern repeats over the map. Each cell holds $1/N$ of the channels.'),
    [1, ok('Co-channel cells', 'Cells with the same letter are <b>co-channel cells</b>. The distance $D$ between the centres of the nearest co-channel cells is the <b>reuse distance</b>. The <b>cell radius</b> $R$ runs from the centre to a vertex.')],
    [1, warn('Hexagons are a model', 'A real cell follows terrain and antenna patterns. The hexagon is the regular shape that tiles the plane and is closest to a circle. It is a tool for planning, not a measurement. See Rappaport, Chapter 3.')],
    [2, gv('The map uses seven channel groups.', 'Each cell holds this share of the channels:', 'm6-reuse', ['$1/7$','$7$','$1/3$'], 0, 'The seven groups split the channels equally: $1/7$ each.')]
  ]}),

SL({ id:'m6-cluster', title:'Cluster size N = i² + ij + j²', hd:'Cluster Size $N=i^2+ij+j^2$',
  obj:'Find the co-channel cell by moving i cells, turning 60 degrees and moving j cells, and list the allowed cluster sizes.',
  kw:'cluster size formula i j move turn 60 degrees allowed sizes 1 3 4 7 9 12 13 16 19 21 hexagonal lattice co-channel',
  fig:figRMove, cap:'Pattern $(i,j)=(2,1)$. Two steps along a row, a left turn of $60^\\circ$, one more step. The red cell uses the same channels as the first.',
  cards:[
    def('Finding the co-channel cell', 'Start at a cell. Move $i$ cells along a row of hexagons. Turn $60^\\circ$ to the left. Move $j$ cells. The cell you reach uses the same channels. Repeat in all six directions.'),
    [1, eq('Cluster size', 'N=i^2+ij+j^2',
      '$i$ and $j$ are whole numbers. For $(i,j)=(2,1)$ this is $N=4+2+1=7$. The next scene derives the formula.')],
    [1, ok('Allowed sizes', 'A regular hexagonal co-channel lattice allows only these $N$: $1,3,4,7,9,12,13,16,19,21,\\dots$ There is no cluster of size $5$, $6$ or $8$.')],
    [2, gv('A pattern has $i=1$ and $j=1$.', 'The cluster size is', 'm6-cluster', ['$3$','$2$','$4$'], 0, '$N=1+1+1=3$.')]
  ]}),

SL({ id:'m6-cluster-b', title:'The cluster size formula (derivation)', hd:'The Cluster Size Formula (Derivation)',
  obj:'Derive the reuse distance with the law of cosines and the cluster size from the ratio of two areas.',
  kw:'derivation cluster size reuse distance law of cosines 120 degrees rhombus area hexagon area sqrt 3 n d over r',
  fig:figRTriangle, cap:'The path of the last scene. Neighbouring cell centres are $\\sqrt3R$ apart. The two moves meet at $120^\\circ$, and $D$ closes the triangle.',
  cards:[
    eq('Step 1 · The reuse distance', '\\begin{aligned}D^2&=(i\\sqrt3R)^2+(j\\sqrt3R)^2-2\\,(i\\sqrt3R)(j\\sqrt3R)\\cos120^\\circ\\\\&=3R^2\\,(i^2+j^2+ij)\\end{aligned}',
      'Law of cosines. The turn of $60^\\circ$ makes the angle between the two moves $120^\\circ$. Use $\\cos120^\\circ=-\\tfrac12$.'),
    [1, def('Step 2 · The area of one cluster', 'The co-channel cells of one group form a lattice. Its repeating unit is a rhombus with side $D$ and angle $60^\\circ$. This rhombus holds exactly one cell of each group, so it holds $N$ cells.')],
    [1, eq('Step 3 · Cells per cluster', '\\begin{aligned}N&=\\frac{A_{\\text{rhombus}}}{A_{\\text{cell}}}=\\frac{D^2\\sin60^\\circ}{\\tfrac{3\\sqrt3}{2}R^2}=\\frac{\\tfrac{\\sqrt3}{2}D^2}{\\tfrac{3\\sqrt3}{2}R^2}=\\frac{D^2}{3R^2}\\\\&=i^2+ij+j^2\\end{aligned}',
      'A hexagon of radius $R$ has area $\\tfrac{3\\sqrt3}{2}R^2$. Insert $D^2$ from Step 1.')],
    [2, ok('Result', '$\\dfrac{D}{R}=\\sqrt{3N}$. A larger cluster puts co-channel cells farther apart. The seven-cell pattern has $D/R=\\sqrt{21}=4.58$.')]
  ]}),

SL({ id:'m6-ex-carriers', ey:'Chapter 6 · Worked example', title:'Worked example: channels per cell', hd:'Worked Example: Channels per Cell',
  obj:'Divide the carriers of a system among the cells of a cluster for three cluster sizes.',
  kw:'worked example channels per cell carriers 124 gsm 900 uplink cluster size 4 7 12 floor division 31 17 10 capacity',
  fig:figRCarr, cap:'Carriers per cell for $N=4$, $7$ and $12$, from $124$ carriers.',
  cards:[
    def('Given', 'A GSM 900 uplink band has $124$ carriers. Find the carriers of one cell for $N=4$, $7$ and $12$. Which $N$ gives the most capacity?'),
    [1, eq('Step 1 · One group for each cell', 'k=\\left\\lfloor\\frac{S}{N}\\right\\rfloor',
      'The carriers form $N$ equal groups, one for each cell. A group has a whole number of carriers, so round down.')],
    [1, eq('Step 2 · Three values', '\\left\\lfloor\\tfrac{124}{4}\\right\\rfloor=31,\\qquad\\left\\lfloor\\tfrac{124}{7}\\right\\rfloor=\\lfloor17.71\\rfloor=17,\\qquad\\left\\lfloor\\tfrac{124}{12}\\right\\rfloor=\\lfloor10.33\\rfloor=10',
      'The smallest $N$ gives the most carriers for each cell.')],
    [2, err('Common error: round $17.71$ up to $18$. Seven cells would then need $126$ carriers, more than the $124$ that exist. Round down.')]
  ]}),

SL({ id:'m6-cochannel', title:'Co-channel interference',
  obj:'Show that raising the transmit power of every base station does not change the ratio of wanted to interfering power.',
  kw:'co-channel interference first tier six interferers power cancels signal to interference ratio transmit power path loss exponent geometry',
  fig:figRCochan, cap:'The central cell and its six first-tier co-channel cells (red). $R$ is the cell radius and $D$ the reuse distance.',
  cards:[
    def('Co-channel interference', 'A co-channel cell sends on the same channels and so disturbs the wanted link. The model keeps only the six nearest co-channel cells, the <b>first tier</b>. They dominate when the path-loss exponent is large enough.'),
    [1, eq('Step 1 · Received powers', 'S=P_t\\,K\\,R^{-n},\\qquad I=P_t\\,K\\,D^{-n}',
      'Path loss follows $P_r=P_t\\,K\\,d^{-n}$ (Chapter 1). The wanted signal travels $R$ at most. One interferer is $D$ away. All base stations send the same power $P_t$.')],
    [1, eq('Step 2 · The power cancels', '\\frac{S}{I}=\\frac{P_t\\,K\\,R^{-n}}{P_t\\,K\\,D^{-n}}=\\left(\\frac{D}{R}\\right)^{n}',
      '$P_t$ and $K$ appear in both powers and drop out. The ratio depends only on the geometry $D/R$ and on $n$.')],
    [2, err('Common error: raise the power of all base stations to improve the SIR. Signal and interference grow together, so the ratio stays the same. Change the layout instead.')]
  ]}),

SL({ id:'m6-sir', title:'The SIR approximation',
  obj:'Derive the signal-to-interference ratio at the cell edge for six equal interferers, in linear form and in dB.',
  kw:'sir approximation six interferers cell edge d over r sqrt 3n path loss exponent 10 log 6 7.78 db a1 a2 reuse factor',
  fig:figRSirLine, cap:'SIR at the cell edge against the path-loss exponent, for four cluster sizes. The red line is $18\\ \\text{dB}$.',
  cards:[
    def('The model', 'The mobile is at the cell edge. Six co-channel cells at distance $D$ interfere. Farther rings and noise are left out.'),
    [1, eq('Steps 1 and 2 · Six equal terms', '\\begin{aligned}\\text{SIR}&=\\frac{R^{-n}}{6\\,D^{-n}}=\\frac16\\left(\\frac{D}{R}\\right)^{n}\\\\&=\\frac{(3N)^{n/2}}{6}\\qquad\\left(\\tfrac DR=\\sqrt{3N}\\right)\\end{aligned}',
      'The six interferers add their powers in the denominator. $D/R=\\sqrt{3N}$ comes from the cluster formula.')],
    [1, eq('Step 3 · In decibels', '\\text{SIR}_{\\text{dB}}=5\\,n\\,\\log_{10}(3N)-10\\log_{10}6=5\\,n\\,\\log_{10}(3N)-7.78\\ \\text{dB}',
      'Take $10\\log_{10}$ of Step 2. The exponent $n/2$ comes out as the factor $5n=10\\cdot n/2$.')],
    [2, gv('The pattern has $N=7$ and $n=4$.', 'The SIR at the cell edge is about', 'm6-sir', ['$18.7\\ \\text{dB}$','$27.8\\ \\text{dB}$','$10.5\\ \\text{dB}$'], 0, '$5\\cdot4\\log_{10}21-7.78=26.44-7.78=18.66\\ \\text{dB}$.')]
  ]}),

SL({ id:'m6-ex-sir', ey:'Chapter 6 · Worked example', title:'Worked example: SIR for four cluster sizes', hd:'Worked Example: SIR for Four Cluster Sizes',
  obj:'Compute D over R and the SIR in dB for four cluster sizes and see which reach 18 dB.',
  kw:'worked example sir n=4 cluster size 3 4 7 12 d over r 3 3.46 4.58 6 11.3 13.8 18.7 23.3 18 db target',
  fig:figRSirBars, cap:'SIR at the cell edge for $n=4$. Green bars reach the red $18\\ \\text{dB}$ line.',
  cards:[
    def('Given', 'The path-loss exponent is $n=4$. Find $D/R$ and the SIR in dB for $N=3,4,7,12$. Which clusters reach $18\\ \\text{dB}$?'),
    [1, eq('Step 1 · Reuse ratio', '\\frac DR=\\sqrt{3N}:\\quad\\sqrt9=3,\\;\\;\\sqrt{12}=3.46,\\;\\;\\sqrt{21}=4.58,\\;\\;\\sqrt{36}=6',
      'Cluster formula, one value for each $N$.')],
    [1, eq('Step 2 · SIR', '\\begin{aligned}\\tfrac{81}{6}&=13.5\\to11.3\\ \\text{dB}\\\\\\tfrac{144}{6}&=24\\to13.8\\ \\text{dB}\\\\\\tfrac{441}{6}&=73.5\\to18.7\\ \\text{dB}\\\\\\tfrac{1296}{6}&=216\\to23.3\\ \\text{dB}\\end{aligned}',
      'For $n=4$, $(D/R)^4=(3N)^2$, which is $81$, $144$, $441$ and $1296$. Divide by $6$ and take $10\\log_{10}$.')],
    [2, err('Common error: leave out the factor $6$. For $N=3$ the ratio $(D/R)^4=81$ is $19.1\\ \\text{dB}$, but six interferers take $7.8\\ \\text{dB}$ off, so the SIR is $11.3\\ \\text{dB}$. Only $N=7$ and $N=12$ reach $18\\ \\text{dB}$.')]
  ]}),

SL({ id:'m6-sir-n', title:'SIR against cluster size',
  obj:'Read how the cluster size and the path-loss exponent move the SIR, and invert the formula for the smallest cluster size.',
  kw:'sir against cluster size path loss exponent smallest cluster size n minimum 18 db analogue fm gsm 9 db invert formula allowed sizes',
  fig:figRSirN, cap:'SIR against $N$ for $n=2$ to $5$. Dots are the allowed cluster sizes. Red: $18\\ \\text{dB}$. Grey: $9\\ \\text{dB}$.',
  cards:[
    def('Reading the figure', 'More distance between co-channel cells, so a larger $N$, raises the SIR. A larger exponent $n$ also helps, because interference dies out faster. $18\\ \\text{dB}$ is the figure usually quoted for analogue FM. $9\\ \\text{dB}$ is a planning value for GSM.'),
    [1, eq('Smallest cluster size', '\\frac{(3N)^{n/2}}{6}\\ge\\text{SIR}_0\\;\\Longrightarrow\\;N\\ge\\frac13\\,\\big(6\\,\\text{SIR}_0\\big)^{2/n}',
      'Raise both sides to the power $2/n$ and divide by $3$. Then pick the next allowed size above this number.')],
    [1, warn('Why $n$ matters', 'For $18\\ \\text{dB}$ the formula gives $N\\ge6.49$ at $n=4$ and $N\\ge17.4$ at $n=3$. A small drop in $n$ forces a much larger cluster.')],
    [2, gv('A GSM link needs $9\\ \\text{dB}$ and $n=4$.', 'The smallest allowed cluster size is', 'm6-sir-n', ['$3$','$1$','$7$'], 0, '$N\\ge\\tfrac13(6\\cdot7.94)^{1/2}=2.30$. The next allowed size is $3$.')]
  ]}),

SL({ id:'m6-ex-minn', ey:'Chapter 6 · Worked example', title:'Worked example: choose the cluster size (1/2)', hd:'Worked Example: Choose the Cluster Size (1/2)',
  obj:'Find the smallest allowed cluster size for 18 dB at n = 4 and n = 3.',
  kw:'worked example choose cluster size n=4 n=3 18 db 63.1 6.49 7 17.4 19 allowed sizes check sir',
  fig:figRMinN, cap:'The smallest $N$ for $18\\ \\text{dB}$ (bars) and the allowed size above it (green dots), for $n=5,4,3$.',
  cards:[
    def('Given', 'The system needs $18\\ \\text{dB}$. Find the smallest allowed $N$ for $n=4$ and for $n=3$.'),
    [1, eq('Step 1 · Target as a ratio', '\\text{SIR}_0=10^{18/10}=63.1,\\qquad 6\\,\\text{SIR}_0=378.6',
      'Convert the target from dB. The factor $6$ stays in the formula.')],
    [1, eq('Step 2 · Smallest N', '\\begin{aligned}n=4:\\;&N\\ge\\tfrac13\\,(378.6)^{1/2}=\\tfrac{19.46}{3}=6.49\\;\\Rightarrow\\;N=7\\\\n=3:\\;&N\\ge\\tfrac13\\,(378.6)^{2/3}=\\tfrac{52.3}{3}=17.4\\;\\Rightarrow\\;N=19\\end{aligned}',
      'The allowed sizes are $1,3,4,7,9,12,13,16,19,21$. Take the first one above each result. $N=16$ is allowed but too small.')],
    [2, ok('Check', '$N=7$, $n=4$: $18.7\\ \\text{dB}$. $N=19$, $n=3$: $\\tfrac{57^{1.5}}{6}=71.7$, which is $18.6\\ \\text{dB}$. $N=16$, $n=3$ gives only $17.4\\ \\text{dB}$.')]
  ]}),

SL({ id:'m6-ex-minn-b', ey:'Chapter 6 · Worked example', title:'Worked example: choose the cluster size (2/2)', hd:'Worked Example: Choose the Cluster Size (2/2)',
  obj:'Compare the carriers of one cell for the two choices of the last scene.',
  kw:'worked example channels per cell n=4 n=3 cluster 7 19 124 carriers 17 6 lower exponent fewer channels',
  fig:figRCarrB, cap:'Carriers per cell from $124$ carriers, at $18\\ \\text{dB}$.',
  cards:[
    def('Given', 'Use the $124$ carriers of the first example. How many carriers does one cell get for $N=7$ and for $N=19$?'),
    [1, eq('Step 1 · Division', '\\left\\lfloor\\tfrac{124}{7}\\right\\rfloor=17,\\qquad\\left\\lfloor\\tfrac{124}{19}\\right\\rfloor=\\lfloor6.53\\rfloor=6',
      'One group for each cell, rounded down, as before.')],
    [1, ok('Solution', 'The lower exponent costs almost two thirds of the capacity: $17$ carriers fall to $6$.')],
    [2, err('Common error: judge a design by its SIR alone. The cluster that meets $18\\ \\text{dB}$ in a street with $n=3$ is $N=19$, the smallest allowed size that works, so each cell has far fewer channels. The environment sets the capacity.')]
  ]}),

SL({ id:'m6-real', title:'The real SIR is not one number',
  obj:'Compute the exact SIR on the edge of the seven-cell pattern from the six true distances and compare it with the estimate.',
  kw:'real sir exact distances cell vertex edge worst case 17.8 db 20.5 db estimate optimistic shadowing fading six distances',
  fig:figRReal, cap:'SIR along the cell edge for $N=7$, from the middle of an edge ($0^\\circ$) to a vertex ($30^\\circ$). Dashed lines are the estimate of the last scenes.',
  cards:[
    def('Exact distances', 'The estimate puts all six interferers at the distance $D$. For a mobile at a vertex of the cell they are at six different distances. The nearest cell is much closer than $D$.'),
    [1, eq('Exact SIR at a vertex', '\\begin{aligned}\\text{SIR}&=\\frac{1}{\\sum_{k=1}^{6}(d_k/R)^{-4}}\\\\d_k/R&=\\sqrt{13},\\,4,\\,\\sqrt{19},\\,5,\\,\\sqrt{28},\\,\\sqrt{31}\\end{aligned}',
      'Distances from the vertex to the six co-channel cells, in units of $R$, from the lattice coordinates. The sum is $0.0165$, so the SIR is $60.6$, which is $17.8\\ \\text{dB}$.')],
    [1, warn('An estimate for the worst place', 'At the middle of an edge the SIR is $20.5\\ \\text{dB}$. At the vertex it is $17.8\\ \\text{dB}$, slightly below $18\\ \\text{dB}$. The estimate $18.7\\ \\text{dB}$ lies between. Shadowing (Chapter 1) and fading (Chapter 2) spread the SIR further.')],
    [2, gv('For $N=7$ and $n=4$ the exact SIR at the cell vertex is', 'about', 'm6-real', ['$17.8\\ \\text{dB}$','$18.7\\ \\text{dB}$','$20.5\\ \\text{dB}$'], 0, 'The sum of the six terms $d_k^{-4}$ is $0.0165$ and $1/0.0165=60.6$.')]
  ]}),

SL({ id:'m6-sector', title:'Sectoring',
  obj:'Explain how 120-degree sectors reduce the number of interferers from six to two and compute the SIR gain.',
  kw:'sectoring 120 degree sector antenna interferers six to two gain 4.77 db 10 log 3 channels per sector handoff between sectors',
  fig:figRSector, cap:'The sector of the central cell (blue wedge). At its base station, only the two co-channel cells inside the wedge (red) interfere. The other four (dashed) do not.',
  cards:[
    def('Sectoring', 'Three <b>sector antennas</b> replace one omnidirectional antenna. Each covers $120^\\circ$ and uses a third of the cell channels. At the base station, the sector antenna hears only the co-channel cells inside its $120^\\circ$ wedge.'),
    [1, eq('Step 1 · Two interferers', '\\text{SIR}=\\frac{1}{i_0}\\left(\\frac DR\\right)^{n},\\qquad i_0=6\\;\\to\\;i_0=2',
      'The formula of the last scenes with $i_0$ interferers. In the figure two of the six co-channel cells stand inside the wedge. (Rappaport, Chapter 3.)')],
    [1, eq('Step 2 · The gain', '10\\log_{10}\\frac{6}{2}=10\\log_{10}3=4.77\\ \\text{dB}',
      'Same distances, a third of the interferers. The estimate is ideal. Real antenna patterns, distances and tilt move the true gain either way.')],
    [2, warn('The price', 'Each sector has a third of the channels, which costs trunking efficiency (Section 6.2). A call that moves between sectors needs a handoff.')]
  ]}),

SL({ id:'m6-ex-sector', ey:'Chapter 6 · Worked example', title:'Worked example: sectors allow a smaller cluster (1/2)', hd:'Worked Example: Sectors Allow a Smaller Cluster (1/2)',
  obj:'Compute the SIR of a four-cell cluster with and without sectors and check it against 18 dB.',
  kw:'worked example sectoring n=4 cluster 4 sir 13.8 18.6 18 db two interferers 72 144 omnidirectional',
  fig:figRSectBars, cap:'SIR at the cell edge for $n=4$. Green bars reach $18\\ \\text{dB}$.',
  cards:[
    def('Given', 'The exponent is $n=4$ and the target is $18\\ \\text{dB}$. Find the SIR of an omnidirectional $N=4$ cluster and of the same cluster with $120^\\circ$ sectors.'),
    [1, eq('Step 1 · Without sectors', '\\text{SIR}=\\frac{(3\\cdot4)^{2}}{6}=\\frac{144}{6}=24\\;\\to\\;13.8\\ \\text{dB}',
      '$(D/R)^4=(3N)^2=144$ and six interferers. The estimate fails $18\\ \\text{dB}$ by $4.2\\ \\text{dB}$.')],
    [1, eq('Step 2 · With sectors', '\\text{SIR}=\\frac{144}{2}=72\\;\\to\\;18.6\\ \\text{dB}',
      'Two interferers. This is $4.77\\ \\text{dB}$ more than $13.8\\ \\text{dB}$.')],
    [2, ok('Solution', '$18.6\\ge18$, so the sectored $N=4$ cluster meets the target. It does what the omnidirectional $N=7$ cluster ($18.7\\ \\text{dB}$) does.')]
  ]}),

SL({ id:'m6-ex-sector-b', ey:'Chapter 6 · Worked example', title:'Worked example: sectors allow a smaller cluster (2/2)', hd:'Worked Example: Sectors Allow a Smaller Cluster (2/2)',
  obj:'Compare the carriers of a three-sector site in an N = 4 plan with those of an omnidirectional N = 7 site.',
  kw:'worked example carriers per site sectored cluster 4 three sectors 12 groups 10 carriers per sector 30 17 omnidirectional capacity gain 1.75',
  fig:figRSectCarr, cap:'Carriers per site from $124$ carriers.',
  cards:[
    def('Given', 'Use $124$ carriers. Compare the carriers of one site for an omnidirectional $N=7$ plan and for an $N=4$ plan with three sectors for each site.'),
    [1, eq('Step 1 · Sector groups', '4\\ \\text{sites}\\times3\\ \\text{sectors}=12\\ \\text{groups},\\qquad\\left\\lfloor\\tfrac{124}{12}\\right\\rfloor=10\\ \\text{carriers per sector}',
      'The cluster still has $N=4$ sites. Each site has three sectors, so the carriers split into twelve groups.')],
    [1, eq('Step 2 · Per site', '3\\times10=30\\quad\\text{against}\\quad\\left\\lfloor\\tfrac{124}{7}\\right\\rfloor=17',
      'The ideal gain is $7/4=1.75$. With whole carriers it is $30/17=1.76$.')],
    [2, err('Common error: set $N=12$ because there are twelve groups. $N$ counts sites in a cluster, and $D/R=\\sqrt{3N}$ uses $N=4$. The twelve groups only share the carriers.')]
  ]}),

SL({ id:'m6-split', title:'Cell splitting',
  obj:'Derive the area, the number of cells and the transmit power drop when the cell radius is halved.',
  kw:'cell splitting radius halved four times as many cells power drop 10 n log 2 12.04 db 9.03 db same edge power handoff cost',
  fig:figRSplit, cap:'A busy cell of radius $R$ (bold) is replaced by cells of radius $R/2$ (amber). The area of a cell falls to a quarter.',
  cards:[
    def('Cell splitting', '<b>Cell splitting</b> replaces a busy cell by smaller cells. Each new cell has its own base station and the same number of channels. More cells in the same area carry more calls.'),
    [1, eq('Step 1 · Four times the cells', 'A_{\\text{cell}}=\\tfrac{3\\sqrt3}{2}R^2\\;\\Longrightarrow\\;\\tfrac{3\\sqrt3}{2}\\left(\\tfrac R2\\right)^2=\\tfrac14A_{\\text{cell}}',
      'The area falls with the square of the radius, so the number of cells per unit area rises four times.')],
    [1, eq('Step 2 · Lower power', '\\begin{aligned}P_t\\,K\\,R^{-n}&=P_t^{\\prime}\\,K\\,(R/2)^{-n}\\\\\\Rightarrow\\;\\frac{P_t}{P_t^{\\prime}}&=2^{\\,n},\\quad\\text{drop}=10\\,n\\log_{10}2\\ \\text{dB}\\end{aligned}',
      'Keep the received power at the new cell edge equal to the old one. For $n=4$ the drop is $12.04\\ \\text{dB}$, for $n=3$ it is $9.03\\ \\text{dB}$.')],
    [2, warn('The cost', 'More base stations, and calls cross cell borders more often, so handoffs rise. Small cells also load the backbone more.')]
  ]}),

SL({ id:'m6-ex-split', ey:'Chapter 6 · Worked example', title:'Worked example: splitting a city', hd:'Worked Example: Splitting a City',
  obj:'Count the cells of a city before and after halving the radius and find the power each new cell needs.',
  kw:'worked example splitting city 1280 square kilometres radius 1.6 km 0.8 km 192 770 cells hexagon area 6.65 1.66 power drop 12 db 16 times',
  fig:figRSplitBars, cap:'Number of cells in the city before and after the split.',
  cards:[
    def('Given', 'A city covers $1280\\ \\text{km}$². Its cells have radius $R=1.6\\ \\text{km}$. Find the cells before and after halving the radius. With $n=4$, how much less power does a new cell need?'),
    [1, eq('Step 1 · Cells', '\\begin{aligned}A_{\\text{cell}}&=\\tfrac{3\\sqrt3}{2}R^2=2.598\\cdot1.6^2=6.651\\ \\text{km}^2\\to\\tfrac{1280}{6.651}=192.45\\approx192\\\\A_{\\text{new}}&=2.598\\cdot0.8^2=1.663\\ \\text{km}^2\\to\\tfrac{1280}{1.663}=769.7\\approx770\\end{aligned}',
      'Divide the area by the area of one hexagon. The ratio $770/192$ is about $4$, as the radius ratio predicts. Whole cells are counted, so the counts are rounded.')],
    [1, eq('Step 2 · Power', '10\\cdot4\\cdot\\log_{10}2=12.04\\ \\text{dB},\\qquad2^4=16',
      'A new cell needs one sixteenth of the old power for the same received power at its edge.')],
    [2, ok('Solution', 'About $192$ cells become about $770$. Each new transmitter sends $12\\ \\text{dB}$ less.')]
  ]}),

gallery({ id:'m6-real-reuse', nav:'Reuse plans around us', title:'Reuse plans around us', eyebrow:EY1,
  objective:'Compare the reuse maps of four cluster sizes and read their reuse ratio and SIR.',
  keywords:'examples reuse plans cluster size 3 4 7 12 d over r sir n=4 11.3 13.8 18.7 23.3 typical cluster sizes',
  figs:[
    [gal(() => r_map(3, {w:520, h:250, xr:8.0, yr:3.7})), '$N=3$. $D/R=3$. SIR $11.3\\ \\text{dB}$ at $n=4$.'],
    [gal(() => r_map(4, {w:520, h:250, xr:8.0, yr:3.7})), '$N=4$. $D/R=3.46$. SIR $13.8\\ \\text{dB}$ at $n=4$.'],
    [gal(() => r_map(7, {w:520, h:250, xr:8.0, yr:3.7})), '$N=7$. $D/R=4.58$. SIR $18.7\\ \\text{dB}$ at $n=4$.'],
    [gal(() => r_map(12, {w:520, h:250, xr:8.0, yr:3.7})), '$N=12$. $D/R=6$. SIR $23.3\\ \\text{dB}$ at $n=4$.']
  ],
  notes:[
    def('One rule', 'The same lattice rule gives every map: move $i$, turn $60^\\circ$, move $j$. A larger cluster keeps the same channels farther apart.'),
    warn('Typical sizes', 'Practical clusters are often $4$, $7$ or $12$ (Rappaport, Chapter 3). With sectors, the three-sector site is the common unit.'),
    ok('The trade', 'A large $N$ gives a clean link and few channels for each cell. A small $N$ gives many channels and more interference.')
  ]}),

{ id:'m6-lab-reuse', module:'M6', nav:'Laboratory {lab} · Reuse and SIR', title:'Laboratory {lab} · Reuse and SIR',
  objective:'Choose the cluster size and the path-loss exponent, and see the channel groups, the SIR at the cell edge and whether it reaches 18 dB.',
  keywords:'laboratory reuse sir cluster size path loss exponent sectors hexagonal map channel groups 18 db 9 db interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 6 · The cellular concept'},
  {t:'title', text:'Laboratory {lab} · Reuse and SIR'},
  {t:'lede', text:'Move the cluster size and the exponent. The map shows the channel groups and the curve shows the SIR at the cell edge. Switch the sectors on to cut the interferers from six to two.'},
  {t:'lab', id:'RU'}
]},

{ id:'m6-code-reuse', module:'M6', nav:'Code · Reuse', title:'Reuse in code',
  objective:'Compute the cell-edge SIR, the smallest allowed cluster size and the gain from sectors.',
  keywords:'code matlab python program run reuse cluster size sir sectors carriers path loss exponent',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 6 · Reuse in code'},
  {t:'title', text:'Reuse in Code'},
  {t:'raw', html:()=>CODEBANK.page('m6-code-reuse')}
]}

);
/* Example 3 (2/2) · carriers per cell of the two designs */
function figRCarrB(){
  const a = r_bars([17, 6], {yr:[0, 22], yticks:[0, 5, 10, 15, 20], names:['N=7, n=4','N=19, n=3'], ylabel:'\\text{carriers per cell}', col:(v, k) => [C.out, C.err][k], dy:0.9, fmt:v => String(v)});
  return a.svg();
}

/* ======================================================================
   Figures · 6.2 handoff and trunking
   ====================================================================== */

/* the drive of Section 6.2: two stations 2000 m apart, path-loss exponent 3.5, 10 dBm at 1 m */
const H_D = 2000, H_N = 3.5, H_P0 = 10, H_STEP = 10;
const H_pa = d => H_P0 - 10*H_N*LOG(d), H_pb = d => H_P0 - 10*H_N*LOG(H_D - d);
/* one seeded drive with log-normal shadowing (6 dB, correlation distance 50 m), sampled every 10 m from 100 m to 1900 m */
function H_drive(seed){
  const g = rng(seed), a = EXP(-H_STEP/50), s = 6, d = [], sa = [], sb = [];
  for(let x=100; x<=1900; x+=H_STEP) d.push(x);
  let ua = s*g(), ub = s*g();
  d.forEach((x, i) => { if(i){ ua = a*ua + SQ(1-a*a)*s*g(); ub = a*ub + SQ(1-a*a)*s*g(); } sa.push(ua); sb.push(ub); });
  return { d, pa:d.map((x, i) => H_pa(x) + sa[i]), pb:d.map((x, i) => H_pb(x) + sb[i]) };
}
/* the positions where the serving station changes, the call starting on station A */
function H_handoffs(dr, margin){
  let cur = 0; const out = [];
  dr.d.forEach((x, i) => {
    if(cur === 0 && dr.pb[i] > dr.pa[i] + margin){ cur = 1; out.push(x); }
    else if(cur === 1 && dr.pa[i] > dr.pb[i] + margin){ cur = 0; out.push(x); }
  });
  return out;
}
const H_DR = H_drive(3);
/* the probabilities of the birth-death chain of a cell with C channels and g guard channels */
function H_chain(Cn, g, An, Ah){
  const p = [1];
  for(let k=1;k<=Cn;k++) p.push(p[k-1]*((k-1 < Cn-g ? An+Ah : Ah))/k);
  const s = p.reduce((a, v) => a+v, 0); return p.map(v => v/s);
}
const H_axP = (o) => P.Axes(SZ(Object.assign({xr:[0,2000], yr:[-120,-50], xlabel:'\\text{distance from station A}\\;(\\text{m})', ylabel:'\\text{power}\\;(\\text{dBm})', xstep:500, yticksOverride:[-110,-90,-70]}, o)));
const H_hline = (a, d, col) => a.vline(d, {color:col, dash:'5 4', opacity:1});

/* 6.2 · the drive without shadowing */
function figHoDrive(){
  const a = H_axP();
  a.curve(d => d < 60 ? NaN : H_pa(d), {color:C.in, width:2.6, n:300});
  a.curve(d => d > H_D-60 ? NaN : H_pb(d), {color:C.out, width:2.6, n:300});
  H_hline(a, 1000, C.muted);
  a.point(1000, H_pa(1000), {color:C.err, r:5});
  a.note(260, -58, 'A', {tex:true, color:C.in, anchor:'start', fs:15});
  a.note(1740, -58, 'B', {tex:true, color:C.out, anchor:'end', fs:15});
  a.note(1030, -66, '-95\\;\\text{dBm}', {tex:true, color:C.err, anchor:'start', fs:13});
  return a.svg();
}
/* 6.2 · the handoff point with a margin of 6 dB */
function figHoMargin(){
  const a = H_axP();
  a.curve(d => d < 60 ? NaN : H_pa(d), {color:C.in, width:2.6, n:300});
  a.curve(d => d > H_D-60 ? NaN : H_pb(d), {color:C.out, width:2.6, n:300});
  H_hline(a, 1000, C.muted); H_hline(a, 1194.84, C.err);
  a.poly([[1194.84, H_pa(1194.84)], [1194.84, H_pb(1194.84)]], {color:C.err, width:3.2});
  a.note(980, -112, '1000', {tex:true, color:C.muted, anchor:'end', fs:13});
  a.note(1215, -112, '1195', {tex:true, color:C.err, anchor:'start', fs:13});
  a.note(1215, -94.5, '6\\;\\text{dB}', {tex:true, color:C.err, anchor:'start', fs:13});
  return a.svg();
}
/* 6.2 · the power difference against the position, with the two thresholds */
function figHoMarginB(){
  const a = P.Axes(SZ({pad:{l:64,r:26,t:24,b:78}, xr:[0,2000], yr:[-30,30], xlabel:'', ylabel:'P_B-P_A\\;(\\text{dB})', xticksOverride:[0,500,1000,1500,2000], xtickfmt:()=>'', yticksOverride:[-20,0,20]}));
  [0,500,1000,1500,2000].forEach(x => a.note(x, -35, String(x), {tex:true, color:C.muted, anchor:'middle', fs:14}));
  a.note(2060, -42, '\\text{distance from station A}\\;(\\text{m})', {tex:true, color:C.ink, anchor:'end', fs:16});
  a.hline(0, {color:C.muted, dash:'3 3', opacity:0.7});
  a.hline(6, {color:C.err, dash:'6 4', opacity:1}); a.hline(-6, {color:C.mid, dash:'6 4', opacity:1});
  a.curve(d => d < 30 || d > H_D-30 ? NaN : 10*H_N*LOG(d/(H_D-d)), {color:C.h, width:2.8, n:400});
  a.point(1194.84, 6, {color:C.err, r:5.5}); a.point(805.16, -6, {color:C.mid, r:5.5});
  a.note(1175, 9.5, '1195\\ \\text{m}', {tex:true, color:C.err, anchor:'end', fs:13});
  a.note(840, -10.5, '805\\ \\text{m}', {tex:true, color:C.mid, anchor:'start', fs:13});
  a.note(1990, 3, '+6\\;\\text{dB}', {tex:true, color:C.err, anchor:'end', fs:13});
  a.note(10, -9, '-6\\;\\text{dB}', {tex:true, color:C.mid, anchor:'start', fs:13});
  return a.svg();
}
/* 6.2 · the same drive with shadowing: the serving changes at the red lines */
function figHoShadow(margin){
  return () => {
    const a = P.Axes(SZ({h:215, xr:[0,2000], yr:[-135,-50], xlabel:'\\text{distance from station A}\\;(\\text{m})', ylabel:'\\text{power}\\;(\\text{dBm})', xstep:500, yticksOverride:[-120,-100,-80,-60]}));
    H_handoffs(H_DR, margin).forEach(d => a.vline(d, {color:C.err, dash:'5 4', opacity:1}));
    a.poly(H_DR.d.map((d, i) => [d, H_DR.pa[i]]), {color:C.in, width:1.8});
    a.poly(H_DR.d.map((d, i) => [d, H_DR.pb[i]]), {color:C.out, width:1.8});
    return a.svg();
  };
}
/* 6.2 · hard against soft handoff: which links exist at each time */
function figHoType(){
  const a = P.Axes(SZ({xr:[0,10], yr:[0,4.6], xlabel:'\\text{time}', ylabel:'', xstep:2, xticksOverride:[], xtickfmt:()=>'', yticksOverride:[], ytickfmt:()=>''}));
  const row = (y, x0, x1, col) => a.rect(x0, y, x1, y+0.5, {fill:col, stroke:'none'});
  row(3.5, 0, 5, C.in); row(2.8, 5, 10, C.out);
  row(1.5, 0, 6, C.in); row(0.8, 4, 10, C.out);
  a.rect(4, 0.6, 6, 2.1, {fill:'none', stroke:C.err, dash:'5 4', width:1.6});
  a.note(0.15, 4.25, '\\text{hard}', {tex:true, color:C.ink, anchor:'start', fs:14});
  a.note(0.15, 2.2, '\\text{soft}', {tex:true, color:C.ink, anchor:'start', fs:14});
  a.note(5.0, 0.2, '\\text{both links}', {tex:true, color:C.err, anchor:'middle', fs:13});
  return a.svg();
}
/* 6.2 · the stationary probabilities of a cell with 10 channels and 2 guard channels */
function figHoGuard(){
  const p = H_chain(10, 2, 5, 1);
  const a = P.Axes(SZ({xr:[-0.7,10.7], yr:[0,0.2], xlabel:'k\\;(\\text{busy channels})', ylabel:'p_k', xticksOverride:[0,2,4,6,8,10], xtickfmt:v => String(v), yticksOverride:[0.1,0.2], ytickfmt:v => v.toFixed(1)}));
  p.forEach((v, k) => bar(a, k-0.38, k+0.38, 0, v, k >= 8 ? C.err : C.in, 0.85));
  a.vline(7.5, {color:C.muted, dash:'5 4', opacity:1});
  a.note(7.6, 0.185, '\\text{guard region}', {tex:true, color:C.err, anchor:'start', fs:13});
  return a.svg();
}
/* 6.2 · new-call blocking and handoff dropping with and without guard channels, on a log axis */
function figHoGuardB(){
  const p0 = H_chain(10, 0, 5, 1), p2 = H_chain(10, 2, 5, 1);
  const bl0 = p0[10], bl2 = p2[8] + p2[9] + p2[10], dr0 = p0[10], dr2 = p2[10];
  const a = P.Axes(SZ({xr:[0,4.4], yr:[-4,-0.02], xlabel:'', ylabel:'\\text{probability}', zeroAxes:false, xticksOverride:[0.5,1.5,2.9,3.9], xtickfmt:v => ['none','2 guard','none','2 guard'][v < 1 ? 0 : v < 2 ? 1 : v < 3.4 ? 2 : 3],
    yticksOverride:[-3,-2,-1], ytickfmt:P.decade}));
  [[0.5, bl0, C.mid], [1.5, bl2, C.err], [2.9, dr0, C.mid], [3.9, dr2, C.out]].forEach(([x, v, col]) => bar(a, x-0.36, x+0.36, -4, lg(v), col, 0.85));
  a.note(1, -0.35, '\\text{new call blocked}', {tex:true, color:C.ink, anchor:'middle', fs:13});
  a.note(3.4, -0.35, '\\text{call dropped}', {tex:true, color:C.ink, anchor:'middle', fs:13});
  return a.svg();
}
/* 6.2 · time between handoffs against speed for two cell radii (log axis) */
function figHoTime(){
  const t = (R, v) => 2*R/(v/3.6);
  const a = P.Axes(SZ({xr:[10,130], yr:[0,3.2], xlabel:'\\text{speed}\\;(\\text{km/h})', ylabel:'\\text{time}\\;(\\text{s})', xstep:30, xticksOverride:[30,60,90,120], yticksOverride:[0,1,2,3], ytickfmt:v => String(Math.pow(10, v))}));
  a.curve(v => LOG(t(1000, v)), {color:C.h, width:2.8, n:200});
  a.curve(v => LOG(t(100, v)), {color:C.in, width:2.8, n:200});
  a.point(100, LOG(72), {color:C.h, r:5.5}); a.point(100, LOG(7.2), {color:C.in, r:5.5});
  a.vline(100, {color:C.muted, dash:'5 4', opacity:0.8});
  a.note(18, LOG(t(1000, 18))+0.12, 'R=1000\\ \\text{m}', {tex:true, color:C.h, anchor:'start', fs:13});
  a.note(18, LOG(t(100, 18))+0.12, 'R=100\\ \\text{m}', {tex:true, color:C.in, anchor:'start', fs:13});
  a.note(102, LOG(72)+0.12, '72\\ \\text{s}', {tex:true, color:C.h, anchor:'start', fs:13});
  a.note(102, LOG(7.2)+0.12, '7.2\\ \\text{s}', {tex:true, color:C.in, anchor:'start', fs:13});
  return a.svg();
}
/* 6.2 · busy users out of 100, each busy 4 % of the time (binomial) */
const H_binom = (n, p, k) => { let c = 1; for(let i=1;i<=k;i++) c *= (n-k+i)/i; return c*Math.pow(p, k)*Math.pow(1-p, n-k); };
function figTBin(){
  const a = P.Axes(SZ({xr:[-0.7,13.7], yr:[0,0.22], xlabel:'k\\;(\\text{busy users})', ylabel:'\\text{probability}', xticksOverride:[0,2,4,6,8,10,12], xtickfmt:v => String(v), yticksOverride:[0.1,0.2], ytickfmt:v => v.toFixed(1)}));
  for(let k=0;k<=13;k++) bar(a, k-0.38, k+0.38, 0, H_binom(100, 0.04, k), C.in, 0.85);
  a.vline(4, {color:C.err, dash:'5 4', opacity:1});
  a.note(4.4, 0.205, '\\text{mean }4', {tex:true, color:C.err, anchor:'start', fs:13});
  return a.svg();
}
/* 6.2 · ten calls of three minutes in one hour: the user is busy half of the time */
function figTTraffic(){
  const a = P.Axes(SZ({h:260, xr:[0,60], yr:[0,2.2], xlabel:'\\text{time}\\;(\\text{min})', ylabel:'', xstep:10, yticksOverride:[], ytickfmt:()=>''}));
  for(let i=0;i<10;i++) a.rect(6*i+1.5, 0.7, 6*i+4.5, 1.5, {fill:C.out, stroke:'none'});
  a.span(1.5, 4.5, 1.5, '3\\ \\text{min}', {tex:true, color:C.out, fs:13});
  a.note(30, 0.25, '10\\times3=30\\ \\text{min busy}', {tex:true, color:C.ink, anchor:'middle', fs:14});
  return a.svg();
}
/* 6.2 · traffic of a district against the number of users */
function figTLine(){
  const a = P.Axes(SZ({xr:[0,600], yr:[0,26], xlabel:'\\text{users }U', ylabel:'A\\;(\\text{E})', xstep:100, yticksOverride:[0,10,20]}));
  a.poly([[0,0],[600,24]], {color:C.h, width:2.8});
  a.hline(20, {color:C.muted, dash:'3 3', opacity:0.7}); a.vline(500, {color:C.muted, dash:'3 3', opacity:0.7});
  a.point(500, 20, {color:C.err, r:5.5});
  a.note(480, 22, '20\\ \\text{E}', {tex:true, color:C.err, anchor:'end', fs:13});
  a.note(280, 5, '\\text{slope }0.04', {tex:true, color:C.h, anchor:'start', fs:13});
  return a.svg();
}
/* a log-blocking axis against the offered traffic in Erlangs */
const H_axB = (o) => P.Axes(SZ(Object.assign({zeroAxes:false, yr:[-3.2,-0.02], xr:[0,45], xlabel:'A\\;(\\text{E})', ylabel:'\\text{blocking}', xstep:10, yticksOverride:[-3,-2,-1,0], ytickfmt:P.decade}, o)));
const H_blk = (A, Cn) => LOG(Math.max(erlB(A, Cn), 1e-9));
/* the offered traffic at which C channels block a share b */
const H_aAt = (Cn, b) => trafficFor(Cn, b);
/* 6.2 · the blocking curve of 28 channels and the point of the example */
function figTBlock(){
  const a = H_axB({xr:[0,40]});
  a.hline(LOG(0.02), {color:C.muted, dash:'3 3', opacity:0.8});
  a.curve(A => H_blk(A, 28), {color:C.h, width:2.8, n:250});
  a.vline(20, {color:C.muted, dash:'3 3', opacity:0.7});
  a.point(20, LOG(erlB(20, 28)), {color:C.err, r:5.5});
  a.note(21, LOG(erlB(20, 28))-0.32, '1.88\\;\\%', {tex:true, color:C.err, anchor:'start', fs:13});
  a.note(1, LOG(0.02)+0.14, '2\\;\\%', {tex:true, color:C.muted, anchor:'start', fs:13});
  return a.svg();
}
/* 6.2 · the chain of states of the Erlang B model */
function figTChain(){
  const it = [], X = [16, 118, 220, 322, 424], W = 56;
  ['0','1','2','\\cdots','C'].forEach((l, i) => it.push({t:'box', x:X[i], y:70, w:W, h:46, label:l, tex:true, fs:17, color:i === 4 ? C.err : C.h}));
  for(let i=0;i<4;i++){
    it.push({t:'arrow', x1:X[i]+W+2, y1:84, x2:X[i+1]-2, y2:84, color:C.in, label:'\\lambda', tex:true});
    it.push({t:'arrow', x1:X[i+1]-2, y1:104, x2:X[i]+W+2, y2:104, color:C.out});
    it.push({t:'text', x:(X[i]+W+X[i+1])/2, y:140, label:['\\mu','2\\mu','3\\mu','C\\mu'][i], tex:true, fs:14, color:C.out});
  }
  it.push({t:'text', x:272, y:30, label:'\\text{state }k=\\text{number of busy channels}', tex:true, fs:14, color:C.muted});
  it.push({t:'text', x:272, y:190, label:'\\text{up: a call arrives}\\qquad\\text{down: one of the }k\\text{ calls ends}', tex:true, fs:13, color:C.muted});
  return P.blocks({w:520, h:220, items:it});
}
/* 6.2 · the blocking of two channels offered 2 E, then of three, four and so on */
function figTRecur(){
  const a = P.Axes(SZ({xr:[0.3,10.7], yr:[-4.6,-0.02], xlabel:'C', ylabel:'B(2,C)', zeroAxes:false, xticksOverride:[2,4,6,8,10], xtickfmt:v => String(v), yticksOverride:[-4,-3,-2,-1], ytickfmt:P.decade}));
  const pts = []; for(let c=1;c<=10;c++) pts.push([c, lg(erlB(2, c))]);
  a.poly(pts, {color:C.h, width:1.8, dash:'4 4'});
  pts.forEach(([c, v]) => a.point(c, v, {color:C.h, r:5}));
  return a.svg();
}
/* 6.2 · the Erlang B chart: blocking against offered traffic for several numbers of channels */
function figTChart(){
  const a = H_axB({xr:[0,45], h:GAL ? 250 : 380});
  const fam = [5, 10, 20, 30, 40];
  fam.forEach(c => a.curve(A => H_blk(A, c), {color:C.h, width:2.2, n:260, opacity:0.9}));
  a.hline(LOG(0.01), {color:C.err, dash:'6 4', opacity:1});
  [[5, 1.361], [10, 4.461], [20, 12.031], [30, 20.337], [40, 29.007]].forEach(([c, A], i) => {
    a.point(A, LOG(0.01), {color:C.err, r:5});
    a.note(A, -2-0.3-0.28*(i%2), A.toFixed(2), {tex:true, color:C.err, anchor:'middle', fs:12}); });
  return a.svg();
}
/* 6.2 · the blocking of 20 E for 24 to 32 channels */
function figTExCh(){
  const a = P.Axes(SZ({xr:[23,33], yr:[-2.6,-0.2], xlabel:'C', ylabel:'\\text{blocking}', xticksOverride:[24,26,28,30,32], xtickfmt:v => String(v), yticksOverride:[-2,-1], ytickfmt:P.decade}));
  a.hline(LOG(0.02), {color:C.muted, dash:'3 3', opacity:0.8});
  const pts = []; for(let c=24;c<=32;c++) pts.push([c, LOG(erlB(20, c))]);
  a.poly(pts, {color:C.h, width:1.8, dash:'4 4'});
  pts.forEach(([c, v]) => a.point(c, v, {color:c < 28 ? C.err : C.out, r:5.5}));
  a.note(23.2, LOG(0.02)+0.1, '2\\;\\%', {tex:true, color:C.muted, anchor:'start', fs:13});
  a.note(28.3, LOG(erlB(20, 28))+0.3, '1.88\\;\\%', {tex:true, color:C.out, anchor:'start', fs:13});
  a.note(26.7, LOG(erlB(20, 27))+0.3, '2.68\\;\\%', {tex:true, color:C.err, anchor:'end', fs:13});
  return a.svg();
}
/* 6.2 · traffic lost by blocking, in Erlangs, for 26 to 30 channels */
function figTExChB(){
  const a = P.Axes(SZ({xr:[25.3,30.7], yr:[0,0.9], xlabel:'C', ylabel:'A\\,B\\;(\\text{E})', xticksOverride:[26,27,28,29,30], xtickfmt:v => String(v), yticksOverride:[0,0.4,0.8], ytickfmt:v => v.toFixed(1)}));
  for(let c=26;c<=30;c++){ const v = 20*erlB(20, c); bar(a, c-0.34, c+0.34, 0, v, c === 28 ? C.out : C.mid, 0.85);
    a.note(c, v+0.05, v.toFixed(2), {tex:true, color:C.ink, anchor:'middle', fs:13}); }
  return a.svg();
}
/* 6.2 · the carried traffic of each channel, at 1 % blocking, against the number of channels */
const H_eff = Cn => trafficFor(Cn, 0.01)*0.99/Cn;
function figTEff(){
  const a = P.Axes(SZ({xr:[0,105], yr:[0,1], xlabel:'C', ylabel:'\\text{carried per channel}', xstep:20, yticksOverride:[0.2,0.4,0.6,0.8], ytickfmt:v => v.toFixed(1)}));
  const ep = []; for(let c=1;c<=105;c++) ep.push([c, H_eff(c)]);
  a.poly(ep, {color:C.h, width:2.8});
  [5, 10, 20, 30, 50, 100].forEach(c => a.point(c, H_eff(c), {color:C.out, r:5}));
  a.hline(1, {color:C.muted, dash:'3 3', opacity:0.7});
  return a.svg();
}
/* 6.2 · one pool of 30 channels against three sectors of 10 */
function figTPool(){
  const a = P.Axes(SZ({xr:[0,4], yr:[0,25], xlabel:'', ylabel:'A\\;(\\text{E})', xticksOverride:[1,3], xtickfmt:v => v < 2 ? 'one pool of 30' : 'three of 10', yticksOverride:[0,10,20]}));
  bar(a, 0.35, 1.65, 0, trafficFor(30, 0.01), C.out, 0.85); bar(a, 2.35, 3.65, 0, 3*trafficFor(10, 0.01), C.err, 0.85);
  a.note(1, trafficFor(30, 0.01)+0.8, '20.34', {tex:true, color:C.ink, anchor:'middle', fs:14});
  a.note(3, 3*trafficFor(10, 0.01)+0.8, '13.38', {tex:true, color:C.ink, anchor:'middle', fs:14});
  return a.svg();
}

SC.push(

/* ---------------------------------------------------------------- 6.2 ---- */
SL({ id:'m6-ho', ey:EY2, title:'A call moves from cell to cell',
  obj:'Describe a handoff and read the received powers of two base stations along a road.',
  kw:'handoff handover mobile moves cell call transfer two base stations 2000 m path loss exponent 3.5 hard soft gsm lte wcdma is-95',
  fig:figHoDrive, cap:'Received power from station A (cyan) and station B (green) on a straight road $2000\\ \\text{m}$ long, with $n=3.5$ and no shadowing. The powers are equal at the midpoint.',
  cards:[
    def('Handoff', 'A mobile moves from one cell into the next during a call. The network then moves the call to a channel of the new base station. This transfer is a <b>handoff</b>.'),
    [1, eq('Power along the road', 'P_A(d)=P_0-10n\\log_{10}d,\\qquad P_B(d)=P_0-10n\\log_{10}(D-d)',
      'Station A is at $d=0$ and station B at $d=D=2000\\ \\text{m}$. The model is the log-distance law of Chapter 1 with $n=3.5$ and $P_0=10\\ \\text{dBm}$ at $1\\ \\text{m}$. At $d=1000\\ \\text{m}$ both stations give $-95\\ \\text{dBm}$.')],
    [2, warn('Hard and soft handoff', 'In a <b>hard</b> handoff the old link ends, then the new one starts. In a <b>soft</b> handoff the mobile holds both links for a short time. GSM uses hard handoff and CDMA systems use soft handoff within one frequency. A handoff between two frequencies is normally hard. See Rappaport, Chapter 3.')],
    [3, gv('The two stations are $2000\\ \\text{m}$ apart.', 'At $d=1000\\ \\text{m}$ the received powers differ by', 'm6-ho', ['$0\\ \\text{dB}$','$3.5\\ \\text{dB}$','$35\\ \\text{dB}$'], 0, 'Both distances are $1000\\ \\text{m}$, so the two powers are equal.')]
  ]}),

SL({ id:'m6-ho-margin', ey:EY2, title:'When to hand off', hd:'When to Hand Off (1/2)',
  obj:'Derive the position where a mobile hands off when the new station must be stronger by a margin.',
  kw:'handoff margin hysteresis decision threshold power difference 6 db 1195 m derivation log distance rho',
  fig:figHoMargin, cap:'The handoff at the margin $h=6\\ \\text{dB}$. The equal-power point is at $1000\\ \\text{m}$. The red segment is the $6\\ \\text{dB}$ gap at $1195\\ \\text{m}$.',
  cards:[
    def('Handoff margin', 'Handing off at the equal-power point is risky: a small fade makes the call return. So the mobile waits until the new station is stronger by a <b>margin</b> $h$ in dB.'),
    [1, eq('Step 1 · The trigger', 'P_B(d)-P_A(d)=h',
      'The mobile moves from A toward B. The call stays on A until the difference reaches $h$.')],
    [1, eq('Step 2 · Substitute the powers', '\\begin{aligned}P_B-P_A&=\\big[P_0-10n\\log_{10}(D-d)\\big]-\\big[P_0-10n\\log_{10}d\\big]\\\\&=10n\\log_{10}\\frac{d}{D-d}\\end{aligned}',
      '$P_0$ cancels. Only the ratio of the two distances is left.')],
    [2, eq('Step 3 · Solve for the position', '10n\\log_{10}\\frac{d}{D-d}=h\\;\\Rightarrow\\;\\frac{d}{D-d}=\\rho,\\;\\;\\rho=10^{h/(10n)}\\;\\Rightarrow\\;d_h=\\frac{D\\,\\rho}{1+\\rho}',
      'Divide by $10n$, raise ten to both sides, then solve $d=\\rho(D-d)$ for $d$. For $h=0$: $\\rho=1$ and $d_h=D/2$.')]
  ]}),

SL({ id:'m6-ho-margin-b', ey:EY2, title:'When to hand off', hd:'When to Hand Off (2/2)',
  obj:'Evaluate the handoff position for a margin of 6 dB and show that the margin separates the two directions of travel.',
  kw:'handoff margin 6 db position 1195 m 805 m return trip ping-pong hysteresis gap 390 m rho 1.484',
  fig:figHoMarginB, cap:'The power difference $P_B-P_A$ along the road. The mobile hands off to B at $+6\\ \\text{dB}$ (red) and back to A at $-6\\ \\text{dB}$ (violet).',
  cards:[
    eq('Step 4 · Numbers', '\\begin{aligned}\\rho&=10^{6/(10\\cdot3.5)}=10^{0.1714}=1.484\\\\d_h&=\\frac{2000\\cdot1.484}{1+1.484}=1195\\ \\text{m}\\end{aligned}',
      'With $h=6\\ \\text{dB}$ the call stays on A for $195\\ \\text{m}$ beyond the midpoint.'),
    [1, eq('Step 5 · The return trip', '\\begin{aligned}P_A-P_B&=h\\;\\Rightarrow\\;\\frac{D-d}{d}=\\rho\\\\d&=\\frac{D}{1+\\rho}=\\frac{2000}{2.484}=805\\ \\text{m}\\end{aligned}',
      'A mobile that comes back from B hands off to A only at $805\\ \\text{m}$, because now A must be stronger by $6\\ \\text{dB}$.')],
    [2, ok('Ping-pong', 'The two thresholds are $1195-805=390\\ \\text{m}$ apart. A mobile that stops near the midpoint cannot trigger a handoff in either direction. This gap is what the margin buys.')],
    [2, err('Common error: take the handoff point as the equal-power point. With a margin it is shifted toward the new station, and the shift is different for each direction.')]
  ]}),

SL({ id:'m6-ho-shadow', ey:EY2, title:'Shadowing makes the call wander', hd:'Shadowing Makes the Call Wander',
  obj:'Generate a drive with correlated log-normal shadowing and count the handoffs for two margins.',
  kw:'shadowing handoff ping-pong log-normal 6 db correlation distance 50 m autoregressive 0.819 average handoffs 12.5 3.5 margin 0 6',
  figs:[[figHoShadow(0), 'One random drive with a margin of $0\\ \\text{dB}$. The red lines mark the handoffs.'], [figHoShadow(6), 'The same drive with a margin of $6\\ \\text{dB}$.']],
  cards:[
    def('Correlated shadowing', 'Shadowing is a slow random change of the received power, with standard deviation $\\sigma=6\\ \\text{dB}$. Two points $50\\ \\text{m}$ apart are only partly independent: this distance is the <b>correlation distance</b>.'),
    eq('Step 1 · One sample per 10 m', 's[k]=a\\,s[k-1]+\\sqrt{1-a^2}\\,w[k],\\qquad a=e^{-10/50}=0.819',
      'Here $w[k]$ is zero-mean Gaussian, independent of $s[k-1]$, with standard deviation $6\\ \\text{dB}$. The cross term vanishes, so the variance stays $a^2\\sigma^2+(1-a^2)\\sigma^2=\\sigma^2$.'),
    [1, eq('Step 2 · Count the handoffs', '\\text{average over many drives from }100\\text{ m to }1900\\text{ m:}\\quad h=0\\ \\text{dB}\\to12.5,\\qquad h=6\\ \\text{dB}\\to3.5',
      'Each drive starts on A. Powers are compared every $10\\ \\text{m}$. The ideal drive of the last scene has exactly one handoff.')],
    [2, warn('Real networks', 'A real network also averages the reported powers and waits a short time before it acts. This model leaves both out, so it overstates the number of handoffs.')],
    [2, err('Common error: believe that a margin removes all repeated handoffs. At $6\\ \\text{dB}$ the average is still $3.5$, not $1$.')]
  ]}),

SL({ id:'m6-ho-guard', ey:EY2, title:'Guard channels (1/2)', hd:'Guard Channels (1/2)',
  obj:'Describe guard channels and write the balance equations of a cell that keeps some channels for handoff calls.',
  kw:'guard channels handoff priority dropped call blocked call birth death chain balance equations 10 channels 2 guard 5 erlang new 1 erlang handoff',
  fig:figHoGuard, cap:'Probability $p_k$ that $k$ of $10$ channels are busy, with $2$ guard channels, $5\\ \\text{E}$ of new calls and $1\\ \\text{E}$ of handoff calls. Red: states in which new calls are refused.',
  cards:[
    def('Guard channels', 'A new call that finds no free channel is <b>blocked</b>. A handoff call that finds none is <b>dropped</b>. A cell keeps $g$ <b>guard channels</b> for handoff calls only. See Rappaport, Chapter 3.'),
    [1, eq('Step 1 · The model', 'A_n=5\\ \\text{E},\\quad A_h=1\\ \\text{E},\\quad C=10,\\quad g=2',
      'Poisson arrivals, rates $\\lambda_n$, $\\lambda_h$. Exponential holding time, mean $1/\\mu$. Refused calls are lost. $A_n=\\lambda_n/\\mu$, $A_h=\\lambda_h/\\mu$. State $k$ is the number of busy channels.')],
    [1, eq('Step 2 · Balance across each step', '\\begin{aligned}p_k&=\\frac{A_n+A_h}{k}\\,p_{k-1},&&k\\le C-g=8\\\\p_k&=\\frac{A_h}{k}\\,p_{k-1},&&k>8\\end{aligned}',
      'Up-flow from $k-1$ equals down-flow $k\\mu\\,p_k$. From $k\\ge8$ the up-rate loses $\\lambda_n$.')],
    [2, gv('Only handoff calls may use the last two channels.', 'The probability that a new call is blocked equals', 'm6-ho-guard', ['$p_8+p_9+p_{10}$','$p_{10}$ only','$p_0$'], 0, 'New calls are refused when $8$ or more channels are busy.')]
  ]}),

SL({ id:'m6-ho-guard-b', ey:EY2, title:'Guard channels (2/2)', hd:'Guard Channels (2/2)',
  obj:'Solve the guard-channel chain for the numbers of the example and compare blocking and dropping with and without guard channels.',
  kw:'guard channel solution normalization 346.89 blocked 13.5 percent dropped 0.13 percent without guard 4.3 percent erlang b 6 erlang 10 channels',
  fig:figHoGuardB, cap:'New-call blocking and handoff dropping for $10$ channels, without and with $2$ guard channels. The scale is logarithmic.',
  cards:[
    eq('Step 3 · Unnormalised values', 'q_k=\\frac{6^k}{k!}\\ (k\\le8),\\quad q_9=\\frac{q_8}{9},\\quad q_{10}=\\frac{q_9}{10}\\;\\Rightarrow\\;\\sum_{k=0}^{10}q_k=346.89',
      'Take $q_0=1$. Then $q_8=41.657$, $q_9=4.629$ and $q_{10}=0.463$. Dividing by the sum gives $p_k=q_k/346.89$.'),
    [1, eq('Step 4 · Blocked and dropped', '\\begin{aligned}P_{\\text{new}}&=p_8+p_9+p_{10}=\\frac{46.749}{346.89}=13.5\\ \\%\\\\P_{\\text{drop}}&=p_{10}=\\frac{0.463}{346.89}=0.13\\ \\%\\end{aligned}',
      'A new call is refused in the three red states. A handoff call is refused only when all $10$ channels are busy.')],
    [1, eq('Step 5 · Without guard channels', 'P_{\\text{new}}=P_{\\text{drop}}=B(6,10)=4.3\\ \\%',
      'With $g=0$ the chain is the Erlang B chain for $A=A_n+A_h=6\\ \\text{E}$. The next sections derive this formula.')],
    [2, ok('The trade', 'Two guard channels cut the dropping probability from $4.3\\ \\%$ to $0.13\\ \\%$, a factor of $32$. New calls pay: their blocking rises from $4.3\\ \\%$ to $13.5\\ \\%$.')]
  ]}),

SL({ id:'m6-ex-ho', ey:'Chapter 6 · Worked example', title:'Worked example: handoffs per call', hd:'Worked Example: Handoffs per Call',
  obj:'Find the time a car needs to cross a cell and the number of handoffs per call for a large and a small cell.',
  kw:'worked example handoff car 100 km/h cell radius 1 km 100 m 72 s 7.2 s handoffs per hour 50 500 per call 1.7 16.7 microcell fast users',
  fig:figHoTime, cap:'Time to cross a cell along a diameter against the speed. The dots are $100\\ \\text{km/h}$.',
  cards:[
    def('Given', 'A car drives at $100\\ \\text{km/h}$ through the centre of cells of radius $1\\ \\text{km}$ and $100\\ \\text{m}$. A call lasts $120\\ \\text{s}$.<div class="nsep"></div>Find the crossing time, the handoffs per hour and the handoffs per call.'),
    [1, eq('Step 1 · Crossing time', 'v=\\frac{100}{3.6}=27.8\\ \\text{m/s},\\quad t=\\frac{2R}{v}:\\quad\\frac{2000\\ \\text{m}}{27.8\\ \\text{m/s}}=72\\ \\text{s},\\qquad\\frac{200\\ \\text{m}}{27.8\\ \\text{m/s}}=7.2\\ \\text{s}',
      'One metre per second is $3.6\\ \\text{km/h}$. The path is a diameter, $2R$ long.')],
    [2, eq('Step 2 · Handoffs', '\\frac{3600}{72}=50\\ \\text{per hour},\\quad\\frac{3600}{7.2}=500\\ \\text{per hour};\\qquad\\frac{120}{72}=1.7,\\quad\\frac{120}{7.2}=16.7\\ \\text{per call}',
      'One handoff happens at each cell border. A $120\\ \\text{s}$ call in the small cells meets about $17$ borders.')],
    [3, err('Common error: shrink the cells and ignore the handoffs. A $10$ times smaller radius gives $10$ times more of them.')]
  ]}),

/* ---- trunking ---- */
SL({ id:'m6-trunk', ey:EY2, title:'Share the channels: trunking',
  obj:'Explain why a pool of channels serves many users who are rarely busy together.',
  kw:'trunking pool channels share on demand 100 users 0.04 erlang mean 4 busy users binomial standard deviation 1.96 statistical multiplexing',
  fig:figTBin, cap:'The number of busy users out of $100$, when each user is busy $4\\ \\%$ of the time. The mean is $4$.',
  cards:[
    def('Trunking', 'A user who makes few calls does not need a channel of their own. In <b>trunking</b> all users of a cell share a pool of channels. A channel is given to a call when it starts and returned when it ends. See Rappaport, Chapter 3.'),
    [1, eq('The number of busy users', 'K\\sim\\text{Binomial}(100,\\,0.04):\\quad\\mathrm{E}[K]=100\\cdot0.04=4,\\quad\\sigma_K=\\sqrt{100\\cdot0.04\\cdot0.96}=1.96',
      'Each user is busy with probability $0.04$ at a random moment, independently of the others. The average load is $4$ channels, and it varies by about $\\pm2$.')],
    [2, warn('A pool needs a margin', 'A pool of $4$ channels is full in a large share of the moments, because the load often exceeds its mean. A pool of about $10$ channels is rarely full. The next scenes find the size that gives a chosen blocking.')],
    [2, err('Common error: give every user a channel. $100$ users with $4$ busy on average need a pool of about $10$ channels, not $100$.')]
  ]}),

SL({ id:'m6-traffic', ey:EY2, title:'Traffic in Erlangs',
  obj:'Define the traffic of one user as the call rate times the mean call duration.',
  kw:'traffic erlang a = lambda h call rate holding time 10 calls per hour 3 minutes 0.5 erlang dimensionless busy hour',
  fig:figTTraffic, cap:'One hour of a user who places $10$ calls of $3$ minutes. The user is busy for $30$ of $60$ minutes.',
  cards:[
    def('The erlang', 'One <b>erlang</b> (E) is the traffic of one channel that is busy all the time. The erlang is a pure number: it is a time fraction. Rappaport, Chapter 3, defines it the same way.'),
    [1, eq('Traffic of one user', 'A_u=\\lambda\\,H=10\\ \\tfrac{\\text{calls}}{\\text{h}}\\times\\frac{3}{60}\\ \\text{h}=0.5\\ \\text{E}',
      '$\\lambda$ is the number of calls per unit time. $H$ is the mean call duration, called the holding time. Both must use the same time unit.')],
    [2, err('Common error: multiply calls per hour by minutes. $10\\times3=30$ is not a traffic. Convert $3\\ \\text{min}$ to $0.05\\ \\text{h}$ first, which gives $0.5\\ \\text{E}$.')],
    [2, gv('A user places $6$ calls per hour, each of $2$ minutes.', 'The traffic of this user is', 'm6-traffic', ['$0.2\\ \\text{E}$','$12\\ \\text{E}$','$0.012\\ \\text{E}$'], 0, '$6\\times2/60=0.2\\ \\text{E}$.')]
  ]}),

SL({ id:'m6-ex-traffic', ey:'Chapter 6 · Worked example', title:'Worked example: traffic of a district', hd:'Worked Example: Traffic of a District',
  obj:'Find the traffic of one user and of 500 users from the call rate and the mean call duration.',
  kw:'worked example traffic district 500 users 1.2 calls per hour 2 minutes 0.04 erlang 20 erlang total traffic',
  fig:figTLine, cap:'Total traffic $A=U\\,A_u$ against the number of users, for $A_u=0.04\\ \\text{E}$. The dot is the district.',
  cards:[
    def('Given', 'A district has $500$ users. Each user places $1.2$ calls per hour, and a call lasts $2$ minutes on average.<div class="nsep"></div>Find the traffic of one user and the traffic of the district.'),
    [1, eq('Step 1 · One user', 'A_u=\\lambda H=1.2\\times\\frac{2}{60}=0.04\\ \\text{E}',
      '$2$ minutes are $2/60$ hour. Each user is busy $4\\ \\%$ of the time.')],
    [2, eq('Step 2 · The district', 'A=U\\,A_u=500\\times0.04=20\\ \\text{E}',
      'The traffic of independent users adds. The district offers $20\\ \\text{E}$.')],
    [3, ok('Check', 'The district offers $20\\ \\text{E}$ on average. A pool of exactly $20$ channels is often full: it would block $15.9\\ \\%$ of the calls. The next scenes find the size that blocks only $2\\ \\%$.')]
  ]}),

SL({ id:'m6-blocking', ey:EY2, title:'Blocking and grade of service',
  obj:'Define offered, carried and blocked traffic and the grade of service for blocked calls cleared.',
  kw:'blocked calls cleared grade of service offered carried blocked traffic 20 e 28 channels 1.88 percent 19.62 carried 0.38 erlang poisson arrivals exponential holding infinite sources',
  fig:figTBlock, cap:'Blocking against the offered traffic for $28$ channels. At $20\\ \\text{E}$ the blocking is $1.88\\ \\%$, below the $2\\ \\%$ target.',
  cards:[
    def('Blocked calls cleared', 'A call that finds all channels busy is lost: it is <b>blocked and cleared</b>. The share of calls lost is the <b>blocking probability</b> $B$, also called the <b>grade of service</b>. See Rappaport, Chapter 3.'),
    [1, eq('Three traffics', 'A_{\\text{carried}}=A\\,(1-B),\\qquad A_{\\text{blocked}}=A\\,B',
      'Offered traffic $A$ is what users try to send. A share $B$ of it is blocked. For $A=20\\ \\text{E}$ and $28$ channels, $B=1.88\\ \\%$, so $19.62\\ \\text{E}$ is carried and $0.38\\ \\text{E}$ is lost.')],
    [2, warn('The assumptions', 'Calls arrive at random with a constant average rate (Poisson arrivals). Call durations are exponential. The number of users is so large that busy users do not change the arrival rate.')],
    [3, gv('A cell offers $20\\ \\text{E}$ and blocks $2\\ \\%$.', 'The carried traffic is', 'm6-blocking', ['$19.6\\ \\text{E}$','$18\\ \\text{E}$','$20.4\\ \\text{E}$'], 0, '$20\\times(1-0.02)=19.6\\ \\text{E}$.')]
  ]}),

SL({ id:'m6-erlang-b', ey:EY2, title:'Where the Erlang B formula comes from', hd:'Where the Erlang B Formula Comes From (1/2)',
  obj:'Model the number of busy channels as a birth-death chain and find its stationary probabilities.',
  kw:'erlang b derivation birth death chain stationary probability balance equation a^k over k factorial normalization blocking probability m/m/c/c',
  fig:figTChain, cap:'The chain of $C$ channels. Calls arrive at rate $\\lambda$ in every state below $C$. In state $k$ each of the $k$ calls ends at rate $\\mu$.',
  cards:[
    def('The model', 'Let $k$ be the number of busy channels. A call arrives at rate $\\lambda$ and is accepted if $k<C$. Each busy call ends at rate $\\mu$, so $k$ calls end at rate $k\\mu$. Write $A=\\lambda/\\mu$.'),
    [1, eq('Step 1 · Balance across one border', '\\lambda\\,p_{k-1}=k\\mu\\,p_k\\;\\Rightarrow\\;p_k=\\frac{A}{k}\\,p_{k-1}',
      'In a stationary system the flow up from $k-1$ equals the flow down from $k$. Divide by $k\\mu$.')],
    [1, eq('Step 2 · Repeat down to zero', 'p_k=\\frac{A}{k}\\cdot\\frac{A}{k-1}\\cdots\\frac{A}{1}\\,p_0=\\frac{A^k}{k!}\\,p_0',
      'Apply Step 1 to $k$, $k-1$, and so on to $1$.')],
    [2, eq('Step 3 · Normalise', '\\sum_{k=0}^{C}p_k=1\\;\\Rightarrow\\;p_0=\\frac{1}{\\sum_{j=0}^{C}A^j/j!}',
      'The probabilities of all states add to one.')]
  ]}),

SL({ id:'m6-erlang-b-b', ey:EY2, title:'Where the Erlang B formula comes from', hd:'Where the Erlang B Formula Comes From (2/2)',
  obj:'Obtain the Erlang B formula and its recursion and use the recursion on a small example.',
  kw:'erlang b formula blocking probability recursion b(a,c) = a b(a,c-1) / (c + a b(a,c-1)) example a 2 two channels 0.4 0.667 0.211',
  fig:figTRecur, cap:'$B(2,C)$ from the recursion for $C=1$ to $10$. The values are $0.667$, $0.4$, $0.211$, $0.095,\\dots$',
  cards:[
    eq('Step 4 · The Erlang B formula', 'B(A,C)=p_C=\\frac{A^C/C!}{\\sum_{j=0}^{C}A^j/j!}',
      'A call is blocked when it arrives in state $C$. Poisson arrivals see the chain as it is on average, so the blocking probability equals $p_C$.'),
    [1, eq('Step 5 · The recursion', '\\begin{aligned}B(A,C)&=\\frac{A^C/C!}{S_{C-1}+A^C/C!}\\;,\\quad S_{C-1}=\\sum_{j=0}^{C-1}\\frac{A^j}{j!}\\\\&=\\frac{\\tfrac{A}{C}\\,B(A,C-1)}{1+\\tfrac{A}{C}\\,B(A,C-1)}=\\frac{A\\,B(A,C-1)}{C+A\\,B(A,C-1)}\\end{aligned}',
      'Divide top and bottom by $S_{C-1}$. Then $A^{C-1}/(C-1)!\\,/S_{C-1}$ is $B(A,C-1)$ and the extra factor is $A/C$. The start is $B(A,0)=1$.')],
    [2, eq('Step 6 · A check by hand', 'B(2,1)=\\frac{2\\cdot1}{1+2}=0.667,\\qquad B(2,2)=\\frac{2\\cdot0.667}{2+2\\cdot0.667}=0.4',
      'The formula gives the same: $(2^2/2!)/(1+2+2)=2/5=0.4$.')],
    [2, err('Common error: sum the blocking of single channels. $B(A,C)$ is the chance that all $C$ channels are busy at once. It falls much faster than $1/C$.')]
  ]}),

SL({ id:'m6-chart', ey:EY2, title:'The Erlang B chart',
  obj:'Read the offered traffic a number of channels can carry from the Erlang B chart at a chosen blocking.',
  kw:'erlang b chart table 1 percent blocking 10 channels 4.46 erlang 20 channels 12.03 30 channels 20.34 5 channels 1.36 read offered traffic users 300',
  fig:figTChart, cap:'Erlang B curves for $5$, $10$, $20$, $30$ and $40$ channels, from left to right. The red dashed line is $1\\ \\%$. The numbers are the offered traffic in E at which each curve crosses it.',
  cards:[
    def('Reading the chart', 'Choose the blocking on the vertical axis and draw a horizontal line. Where it meets the curve of $C$ channels, read the offered traffic $A$ on the horizontal axis. Tables give the same values.'),
    [1, eq('Values at $1\\ \\%$ blocking', 'C=10:\\;4.46\\ \\text{E},\\qquad C=20:\\;12.03\\ \\text{E},\\qquad C=30:\\;20.34\\ \\text{E}',
      'Each is the solution $A$ of $B(A,C)=0.01$. The value for $C=5$ is $1.36\\ \\text{E}$.')],
    [2, warn('More channels, more than proportional traffic', '$10$ channels accept $4.46\\ \\text{E}$, but $30$ channels accept $20.34\\ \\text{E}$ of offered traffic, which is $4.6$ times as much, not $3$ times. The next scenes explain this.')],
    [3, gv('Users each offer $0.04\\ \\text{E}$. A cell has $20$ channels and may block $1\\ \\%$.', 'The cell serves about', 'm6-chart', ['$300$ users','$500$ users','$12$ users'], 0, '$\\lfloor12.03/0.04\\rfloor=\\lfloor300.75\\rfloor=300$.')]
  ]}),

SL({ id:'m6-ex-channels', ey:'Chapter 6 · Worked example', title:'Worked example: required number of channels (1/2)', hd:'Worked Example: Required Number of Channels (1/2)',
  obj:'Find the number of channels for an offered 20 E with at most 2 percent blocking.',
  kw:'worked example how many channels 20 erlang 2 percent blocking 28 channels 27 channels 2.68 percent 1.88 percent recursion step',
  fig:figTExCh, cap:'Blocking of $20\\ \\text{E}$ for $24$ to $32$ channels. Red: above $2\\ \\%$. Green: at or below $2\\ \\%$. The smallest green point, $C=28$, is the answer.',
  cards:[
    def('Given', 'A cell offers $A=20\\ \\text{E}$ and may block at most $2\\ \\%$ of the calls.<div class="nsep"></div>Find the number of channels $C$ and the traffic that is carried.'),
    [1, eq('Step 1 · Read the chart', 'B(20,27)>0.02>B(20,28)\\;\\Rightarrow\\;C_{\\min}=28',
      'Blocking falls as $C$ grows. The curve for $27$ channels crosses $2\\ \\%$ at an offered traffic a little below $20\\ \\text{E}$. The curve for $28$ channels crosses it above $20\\ \\text{E}$.')],
    [2, eq('Step 2 · One step of the recursion', 'B(20,28)=\\frac{20\\cdot B(20,27)}{28+20\\cdot B(20,27)}=\\frac{20\\cdot0.026813}{28+0.5363}=\\frac{0.5363}{28.5363}=0.0188',
      '$B(20,27)=2.68\\ \\%$ is above the target, so $27$ channels are too few. $B(20,28)=1.88\\ \\%$ meets it.')],
    [3, ok('Solution', 'The cell needs $C=28$ channels. Blocking is an integer problem: take the next whole channel, never a fraction.')]
  ]}),

SL({ id:'m6-ex-channels-b', ey:'Chapter 6 · Worked example', title:'Worked example: required number of channels (2/2)', hd:'Worked Example: Required Number of Channels (2/2)',
  obj:'Find the carried and the blocked traffic of 28 channels and compare with 27 channels.',
  kw:'worked example carried traffic 19.62 erlang blocked 0.38 erlang 27 channels 19.46 lost traffic bars 26 to 30 channels',
  fig:figTExChB, cap:'Traffic lost to blocking, $A\\,B$ in E, for $20\\ \\text{E}$ offered to $26$ to $30$ channels.',
  cards:[
    eq('Step 3 · Carried traffic', 'A_{\\text{carried}}=A\\,(1-B)=20\\times(1-0.0188)=19.62\\ \\text{E}',
      'Of the $20\\ \\text{E}$ offered, $0.38\\ \\text{E}$ is blocked.'),
    [1, eq('Step 4 · Compare with one channel less', 'A_{\\text{carried}}(27)=20\\times(1-0.0268)=19.46\\ \\text{E}',
      'The $28$th channel adds only $0.16\\ \\text{E}$ of carried traffic. Each extra channel adds less than the one before.')],
    [2, err('Common error: size the cell for the average traffic. $20$ channels for $20\\ \\text{E}$ would block $15.9\\ \\%$ of the calls. The target needs $8$ more channels.')]
  ]}),

SL({ id:'m6-eff', ey:EY2, title:'Big groups are efficient', hd:'Big Groups Are Efficient',
  obj:'Define trunking efficiency as carried traffic per channel and show that it grows with the pool size.',
  kw:'trunking efficiency carried traffic per channel 1 percent blocking 5 10 20 30 50 100 channels 0.269 0.442 0.596 0.671 0.750 0.832 pooling gain',
  fig:figTEff, cap:'Carried traffic per channel at $1\\ \\%$ blocking against the number of channels. The dots are $5$, $10$, $20$, $30$, $50$ and $100$ channels.',
  cards:[
    def('Trunking efficiency', 'The <b>trunking efficiency</b> is the carried traffic per channel. It is the share of time that a channel is busy.'),
    [1, eq('Efficiency at $1\\ \\%$ blocking', '\\eta(C)=\\frac{A_{1\\%}(C)\\cdot0.99}{C}:\\quad\\eta(10)=\\frac{4.4612\\cdot0.99}{10}=0.442,\\quad\\eta(30)=\\frac{20.337\\cdot0.99}{30}=0.671',
      '$A_{1\\%}(C)$ is the offered traffic from the chart. The factor $0.99$ is the carried share. For $C=5$, $20$, $50$, $100$ the values are $0.269$, $0.596$, $0.750$, $0.832$.')],
    [2, ok('Why it grows', 'The busy count of a large pool varies little compared with its mean. The spare channels that guard against peaks are a smaller share of the pool.')],
    [3, err('Common error: split a cell into small pools to keep things simple. Each small pool needs its own margin, so the cell carries less traffic. The next example gives the price.')]
  ]}),

SL({ id:'m6-ex-pool', ey:'Chapter 6 · Worked example', title:'Worked example: the price of sectors', hd:'Worked Example: The Price of Sectors',
  obj:'Compare one pool of 30 channels with three sectors of 10 channels at 1 percent blocking.',
  kw:'worked example price of sectors 30 channels pool 20.34 erlang three sectors 10 channels 13.38 erlang loss 34.2 percent 6.95 erlang blocking 3.6e-5',
  fig:figTPool, cap:'Offered traffic at $1\\ \\%$ blocking: a pool of $30$ channels against three sectors of $10$ channels.',
  cards:[
    def('Given', 'A cell has $30$ channels and a blocking target of $1\\ \\%$. It is either one pool, or three sectors of $10$ channels each, with no sharing.<div class="nsep"></div>Find the traffic of each design and the loss.'),
    [1, eq('Step 1 · One pool', 'A_{\\text{pool}}=A_{1\\%}(30)=20.337\\ \\text{E}',
      'This is the offered traffic from the chart or the table. The carried traffic is $0.99$ of it.')],
    [1, eq('Step 2 · Three sectors', 'A_{\\text{sectors}}=3\\,A_{1\\%}(10)=3\\times4.46118=13.384\\ \\text{E}',
      'Each sector must meet the target alone, and the traffic of the sectors adds.')],
    [2, eq('Step 3 · The loss', '1-\\frac{13.384}{20.337}=0.342\\;\\Rightarrow\\;34.2\\ \\%\\ \\ (20.337-13.384\\approx6.95\\ \\text{E})',
      'The carried traffic is $0.99$ of each offered value, so the loss is the same $34.2\\ \\%$. Sectoring raises the signal-to-interference ratio, as Chapter 6 showed, but it splits the pool.')],
    [3, ok('Check', 'Offer $13.384\\ \\text{E}$ to the single pool of $30$ channels. It blocks only $3.6\\times10^{-5}$, far below $1\\ \\%$. The sectors waste the spare channels of a pool.')]
  ]}),

gallery({ id:'m6-real-trunk', nav:'Handoff and trunking around us', title:'Handoff and trunking around us', eyebrow:EY2,
  objective:'See the Erlang B chart, the efficiency of pools, a drive with handoffs and guard channels in four plots.',
  keywords:'examples erlang b chart pooling efficiency handoff drive guard channels trunking around us',
  figs:[
    [gal(figTChart), 'The Erlang B chart: five pools of channels, with the $1\\ \\%$ line.'],
    [gal(figTEff), 'Carried traffic per channel at $1\\ \\%$ blocking: $0.27$ for $5$ channels, $0.83$ for $100$.'],
    [gal(figHoDrive), 'The received powers of two stations on a road. The call moves near $1000\\ \\text{m}$.'],
    [gal(figHoGuardB), 'Guard channels: $13.5\\ \\%$ of new calls blocked, $0.13\\ \\%$ of handoffs dropped.']
  ],
  notes:[
    def('One idea behind both', 'The cell shares what is scarce. Trunking shares channels among users. Handoff priority shares them between new calls and calls that already exist.'),
    warn('Peak hour', 'The traffic of a cell is taken in the busiest hour. Outside it, the same pool blocks almost nothing.'),
    ok('The limit of pooling', 'A large pool carries more traffic per channel. With fixed channel assignment, only the channels of one cell can be pooled. Cell size and pool size are therefore chosen together.')
  ]}),

{ id:'m6-lab-erlang', module:'M6', nav:'Laboratory {lab} · Erlang B and trunking', title:'Laboratory {lab} · Erlang B and trunking',
  objective:'Set the number of channels and the offered traffic, and compare one pool of 3C channels with three sectors of C channels.',
  keywords:'laboratory erlang b trunking pool sectors channels offered traffic blocking carried interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:EY2},
  {t:'title', text:'Laboratory {lab} · Erlang B and Trunking'},
  {t:'lede', text:'Move the number of channels $C$ of one sector and the total traffic $A$ of the three sectors. Each sector offers $A/3$ to its own $C$ channels. The same traffic on one pool of $3C$ channels blocks far less.'},
  {t:'lab', id:'EB'}
]},

{ id:'m6-code-erlang', module:'M6', nav:'Code · Trunking', title:'Trunking in code',
  objective:'Build the Erlang B recursion, size a channel group for a blocking target and compare one pool with three sectors.',
  keywords:'code matlab python program run erlang b recursion blocking channels traffic pool sectors trunking efficiency',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 6 · Trunking in code'},
  {t:'title', text:'Trunking in Code'},
  {t:'raw', html:()=>CODEBANK.page('m6-code-erlang')}
]}

);

/* ======================================================================
   Figures · 6.3 capacity, generations, 5G and beamforming
   ====================================================================== */

/* the exact half-power width in degrees of an N-element line steered to st degrees: step out from the peak, then bisect */
function K_width(N, st){
  const edge = dir => { let t = st, h = 0.05;
    while(arrayPat(N, t + dir*h, st) >= 0.5) h += 0.05;
    let lo = h - 0.05, hi = h;
    for(let k=0;k<40;k++){ const m = (lo+hi)/2; if(arrayPat(N, t + dir*m, st) >= 0.5) lo = m; else hi = m; }
    return (lo+hi)/2; };
  return edge(1) + edge(-1);
}
const K_X = 0.8858929;          /* half-power point of (sin x / x)^2, x = 1.39156 */
const K_wApprox = N => 2*Math.asin(K_X/N)*180/PI;
const K_SH = 100;
const K_ang = (lo, hi, step) => { const tk = []; for(let v=lo; v<=hi+1e-9; v+=step) tk.push(v+K_SH);
  return {xr:[lo+K_SH, hi+K_SH], xticksOverride:tk, xtickfmt:v => String(Math.round(v-K_SH))}; };
const K_tick = v => { const f = Math.pow(10, v); return String(+f.toPrecision(2)); };

/* 6.3 · the link budget as a waterfall of levels in dBm */
function figCwaterfall(){
  const a = P.Axes(SZ({xr:[0,4], yr:[-125,62], xlabel:'', ylabel:'\\text{level}\\;(\\text{dBm})', xticksOverride:[], xtickfmt:()=>'', xstep:1, yticksOverride:[-100,-50,0,50]}));
  const st = [[0,40,C.in,'40\\ \\text{dBm}','P_t'],[40,52,C.mid,'+12\\ \\text{dB}','G_t'],[52,24,C.mid,'-28\\ \\text{dB}','M'],[24,-102,C.h,'-126\\ \\text{dB}','PL']];
  st.forEach(([y0, y1, col, lab, nm], i) => { bar(a, 0.15+i, 0.85+i, y0, y1, col, 0.85);
    a.note(0.5+i, Math.max(y0, y1)+7, lab, {tex:true, anchor:'middle', color:C.ink, fs:13});
    a.note(0.5+i, -118, nm, {tex:true, anchor:'middle', color:C.muted, fs:14}); });
  a.hline(-102, {color:C.out, dash:'6 4', opacity:1});
  a.note(0.05, -93, 'P_{\\min}=-102\\ \\text{dBm}', {tex:true, color:C.out, anchor:'start', fs:13});
  return a.svg();
}
/* 6.3 · path loss against distance with the allowed loss and the cell radius */
const K_L0 = 20*LOG(4*PI*100*1.8e9/3e8), K_Lmax = 126, K_R = 100*Math.pow(10, (K_Lmax - K_L0)/40);
function figCradius(){
  const a = P.Axes(SZ({xr:[0,2500], yr:[70,150], xlabel:'d\\;(\\text{m})', ylabel:'PL\\;(\\text{dB})', xstep:500, yticksOverride:[80,100,120,140]}));
  a.curve(d => d < 100 ? NaN : K_L0 + 40*LOG(d/100), {color:C.h, width:2.6, n:400});
  a.hline(K_Lmax, {color:C.mid, dash:'6 4', opacity:1});
  a.vline(K_R, {color:C.out, dash:'5 4', opacity:1});
  a.point(K_R, K_Lmax, {color:C.out, r:5.5});
  a.note(60, K_Lmax+4, '126\\ \\text{dB}', {tex:true, color:C.mid, anchor:'start', fs:13});
  a.note(K_R+60, 76, 'R\\approx1.6\\ \\text{km}', {tex:true, color:C.out, anchor:'start', fs:13});
  return a.svg();
}
/* 6.3 · Erlang B blocking of 141 channels against the offered traffic */
function figCerl(){
  const a = P.Axes(SZ({xr:[100,150], yr:[-4,-0.03], xlabel:'A\\;(\\text{E})', ylabel:'P_B', xstep:10, zeroAxes:false, yticksOverride:[-3,-2,-1], ytickfmt:()=>''}));
  [-3,-2,-1].forEach(v => a.note(100.5, v+0.22, decTex(v), {tex:true, color:C.muted, anchor:'start', fs:13}));
  const A0 = trafficFor(141, 0.02);
  a.curve(A => { const v = lg(erlB(A, 141)); return v < -3.95 ? NaN : v; }, {color:C.err, width:2.6, n:400});
  a.hline(lg(0.02), {color:C.muted, dash:'3 3', opacity:0.8});
  a.vline(A0, {color:C.out, dash:'5 4', opacity:1});
  a.point(A0, lg(0.02), {color:C.out, r:5.5});
  a.note(149, lg(0.02)+0.12, '2\\ \\%', {tex:true, color:C.muted, anchor:'end', fs:13});
  a.note(A0-1.2, -3.45, 'A=127.97\\ \\text{E}', {tex:true, color:C.out, anchor:'end', fs:13});
  return a.svg();
}
/* two-line box: the box is drawn empty and each line is its own text item, so the lines never touch */
function K_box2(it, x, y, w, h, l1, l2, tex, fs, color){
  it.push({t:'box', x, y, w, h, label:'', fs, color});
  it.push({t:'text', x:x+w/2, y:y+h*0.34, label:l1, tex, fs, color:C.ink});
  it.push({t:'text', x:x+w/2, y:y+h*0.70, label:l2, tex, fs, color:C.ink});
}
/* 6.3 · the chain from the spectrum to the subscribers of the city */
function figCchain(){
  const it = [], w = 360, x = 100, h = 56, g = 22;
  const rows = [['\\text{spectrum}', '124\\times8=992', C.in], ['\\text{channels per cell}', '992/7=141', C.mid], ['\\text{traffic per cell}', 'A=127.97\\ \\text{E}', C.h],
                ['\\text{users per cell}', '127.97/0.04=3199', C.out], ['\\text{users in the city}', '192\\times3200\\approx614\\,000', C.out]];
  rows.forEach(([t1, t2, col], i) => { const y = 6 + i*(h+g);
    K_box2(it, x, y, w, h, t1, t2, true, 15, col);
    if(i < rows.length-1) it.push({t:'arrow', x1:x+w/2, y1:y+h, x2:x+w/2, y2:y+h+g, color:C.muted}); });
  return P.blocks({w:560, h:380, items:it});
}
/* 6.3 · the SINR against the SNR when a fixed interference ratio is present */
function figClimited(){
  const sir = lin(18);
  const a = P.Axes(SZ({xr:[0,40], yr:[-2,26], xlabel:'\\text{SNR}\\;(\\text{dB})', ylabel:'\\text{SINR}\\;(\\text{dB})', xstep:10, ystep:10, yticksOverride:[0,10,20]}));
  a.poly([[0,0],[26,26]], {color:C.muted, dash:'6 4', width:1.6});
  a.curve(d => dbOf(1/(1/lin(d) + 1/sir)), {color:C.out, width:2.8, n:300});
  a.hline(18, {color:C.err, dash:'3 3', opacity:0.8});
  a.note(0.8, 19, '\\text{SIR}=18\\ \\text{dB}', {tex:true, color:C.err, anchor:'start', fs:13});
  [10, 30].forEach(s => { const v = dbOf(1/(1/lin(s) + 1/sir)); a.point(s, v, {color:C.out, r:5});
    a.note(s+1.2, v-3.2, v.toFixed(1)+'\\ \\text{dB}', {tex:true, color:C.ink, anchor:'start', fs:13}); });
  a.note(14, 22.2, '\\text{no interference}', {tex:true, color:C.muted, anchor:'start', fs:13});
  return a.svg();
}
/* 6.3 · the six steps of the group project */
function figCproject(){
  const it = [], w = 160, h = 70;
  const names = ['1  District\ndemand', '2  Link\nbudget', '3  Reuse\nplan', '4  Capacity\nErlang B', '5  Mobility\nhandoff', '6  5G\noptions'];
  const pos = [[20,40],[200,40],[380,40],[380,200],[200,200],[20,200]];
  const cols = [C.in, C.h, C.mid, C.out, C.err, C.in];
  pos.forEach(([x, y], i) => { const [l1, l2] = names[i].split('\n'); K_box2(it, x, y, w, h, l1, l2, false, 16, cols[i]); });
  it.push({t:'arrow', x1:180, y1:75, x2:200, y2:75, color:C.muted}); it.push({t:'arrow', x1:360, y1:75, x2:380, y2:75, color:C.muted});
  it.push({t:'arrow', x1:460, y1:110, x2:460, y2:200, color:C.muted});
  it.push({t:'arrow', x1:380, y1:235, x2:360, y2:235, color:C.muted}); it.push({t:'arrow', x1:200, y1:235, x2:180, y2:235, color:C.muted});
  return P.blocks({w:560, h:310, items:it});
}
/* 6.3 · the generations on a time line */
function figCgens(){
  const a = P.Axes(SZ({xr:[1975,2030], yr:[0.3,5.9], xlabel:'\\text{year}', ylabel:'', xticksOverride:[1980,1990,2000,2010,2020], xtickfmt:v => String(v), yticksOverride:[], ytickfmt:()=>''}));
  const g = [[5,[1981,1983],'\\text{1G: FDMA}','start'],[4,[1991,1995],'\\text{2G: TDMA, CDMA}','start'],[3,[2001],'\\text{3G: CDMA}','end'],[2,[2009],'\\text{4G: OFDMA}','end'],[1,[2019],'\\text{5G: OFDMA}','end']];
  g.forEach(([y, yrs, t, an]) => { a.poly([[yrs[0], y],[yrs[yrs.length-1], y]], {color:C.mid, width:1.6});
    yrs.forEach(v => a.point(v, y, {color:C.mid, r:5.5}));
    a.note(an === 'start' ? yrs[yrs.length-1]+1.6 : yrs[0]-1.6, y-0.1, t, {tex:true, color:C.ink, anchor:an, fs:14}); });
  return a.svg();
}
/* 6.3 · one LTE resource block over one millisecond: 12 subcarriers by 14 symbols */
function figCgrid(){
  const a = P.Axes(SZ({xr:[0,14], yr:[0,12], xlabel:'\\text{OFDM symbol}', ylabel:'\\text{subcarrier}', xstep:7, ystep:6, xticksOverride:[0,7,14], yticksOverride:[0,6,12]}));
  for(let r=0;r<12;r++) for(let c=0;c<14;c++)
    a.under(`<rect x="${(a.sx(c)+1).toFixed(1)}" y="${(a.sy(r+1)+1).toFixed(1)}" width="${(a.sx(c+1)-a.sx(c)-2).toFixed(1)}" height="${(a.sy(r)-a.sy(r+1)-2).toFixed(1)}" fill="${(r === 0 && c === 0) ? C.err : C.in}" opacity="${(r === 0 && c === 0) ? 0.95 : ((r+c)%2 ? 0.34 : 0.2)}"/>`);
  a.vline(7, {color:C.ink, dash:'6 4', opacity:0.8});
  return a.svg();
}
/* 6.3 · the three 5G use cases and one target of each */
function figCtargets(){
  const it = [];
  it.push({t:'line', d:'M200 84 L135 246 M360 84 L425 246 M250 280 L310 280', color:C.muted});
  K_box2(it, 140,16,280,68, 'Enhanced mobile','broadband', false, 16, C.in);
  it.push({t:'text', x:280, y:110, label:'20\\ \\text{Gbit/s peak}', tex:true, fs:15, color:C.ink});
  K_box2(it, 20,246,230,68, 'Ultra-reliable,','low latency', false, 16, C.err);
  it.push({t:'text', x:135, y:344, label:'1\\ \\text{ms latency}', tex:true, fs:15, color:C.ink});
  K_box2(it, 310,246,230,68, 'Massive machine','communication', false, 16, C.out);
  it.push({t:'text', x:425, y:344, label:'10^{6}\\ \\text{devices per km}^{2}', tex:true, fs:15, color:C.ink});
  it.push({t:'text', x:280, y:180, label:'\\text{IMT-2020 targets}', tex:true, fs:15, color:C.muted});
  return P.blocks({w:560, h:370, items:it});
}
/* 6.3 · the largest carrier of each NR frequency range on logarithmic axes */
function figCbands(){
  const fx = f => LOG(f) + 1;
  const a = P.Axes(SZ({xr:[fx(0.3), fx(80)], yr:[0.7, 3.7], xlabel:'f\\;(\\text{GHz})', ylabel:'\\text{carrier}\\;(\\text{MHz})', xticksOverride:[0.5,1,2,5,10,20,50].map(fx), xtickfmt:v => K_tick(v-1), yticksOverride:[2,3], ytickfmt:v => String(Math.pow(10, v))}));
  [[0.41,7.125,2,C.in,'\\text{FR1}'],[24.25,52.6,Math.log10(400),C.h,'\\text{FR2-1}'],[52.6,71,Math.log10(2000),C.mid,'\\text{FR2-2}']].forEach(([f0, f1, top, col, nm]) => {
    bar(a, fx(f0), fx(f1), 1.5, top, col, 0.85); a.note((fx(f0)+fx(f1))/2, top+0.12, nm, {tex:true, anchor:'middle', color:C.ink, fs:13}); });
  [[3.5,'3.5\\ \\text{GHz}','end'],[28,'28\\ \\text{GHz}','end']].forEach(([f, t, an]) => { a.point(fx(f), 1.12, {color:C.ink, r:5});
    a.note(fx(f)-0.05, 1.02, t, {tex:true, color:C.ink, anchor:an, fs:13}); });
  return a.svg();
}
/* 6.3 · free-space path loss at 3.5 and 28 GHz */
function figCpl(){
  const a = P.Axes(SZ({xr:[1,LOG(500)], yr:[50,125], xlabel:'d\\;(\\text{m})', ylabel:'PL\\;(\\text{dB})', xticksOverride:[1,2,LOG(500)], xtickfmt:K_tick, yticksOverride:[60,80,100,120]}));
  const pl = f => d => 20*LOG(4*PI*Math.pow(10, d)*f/3e8);
  a.curve(pl(3.5e9), {color:C.h, width:2.6, n:200}); a.curve(pl(28e9), {color:C.err, width:2.6, n:200});
  a.poly([[2.3, pl(3.5e9)(2.3)],[2.3, pl(28e9)(2.3)]], {color:C.ink, width:1.8});
  a.note(2.34, (pl(3.5e9)(2.3)+pl(28e9)(2.3))/2, '18.1\\ \\text{dB}', {tex:true, color:C.ink, anchor:'start', fs:14});
  a.note(1.05, pl(28e9)(1.05)+6, '28\\ \\text{GHz}', {tex:true, color:C.err, anchor:'start', fs:13});
  a.note(1.55, pl(3.5e9)(1.55)-8, '3.5\\ \\text{GHz}', {tex:true, color:C.h, anchor:'start', fs:13});
  return a.svg();
}
/* 6.3 · the array gain against the number of elements */
function figCarray(){
  const a = P.Axes(SZ({xr:[-0.05,1.95], yr:[0,22], xlabel:'N', ylabel:'\\text{gain}\\;(\\text{dB})', xticksOverride:[2,4,8,16,32,64].map(LOG), xtickfmt:K_tick, yticksOverride:[0,10,20]}));
  a.hline(20*LOG(8), {color:C.h, dash:'6 4', opacity:1});
  a.poly([[0,0],[LOG(64), 10*LOG(64)]], {color:C.out, width:2.8});
  a.point(LOG(64), 10*LOG(64), {color:C.out, r:5.5});
  a.note(0.04, 20*LOG(8)+1.2, '\\text{extra path loss}', {tex:true, color:C.h, anchor:'start', fs:13});
  a.note(0.78, 2.2, '10\\log_{10}N', {tex:true, color:C.out, anchor:'start', fs:14});
  a.note(LOG(64)+0.06, 20*LOG(8)+1.6, '18.06\\ \\text{dB}', {tex:true, color:C.ink, anchor:'end', fs:13});
  return a.svg();
}
/* 6.3 · power pattern of arrays of 4, 8 and 16 elements, as a function of the angle */
function figCbeam(){
  const a = P.Axes(SZ(Object.assign({yr:[0,1.12], xlabel:'\\theta\\;(\\text{deg})', ylabel:'\\text{power}', yticksOverride:[0,0.5,1]}, K_ang(-60,60,20))));
  a.hline(0.5, {color:C.muted, dash:'3 3', opacity:0.7});
  [[4,C.in],[8,C.mid],[16,C.out]].forEach(([N, col]) => a.curve(t => arrayPat(N, t-K_SH, 0), {color:col, width:2.4, n:1200}));
  return a.svg();
}
/* 6.3 · the half-power width against the number of elements */
function figCwidth(){
  const a = P.Axes(SZ({xr:[LOG(3), LOG(80)], yr:[0,32], xlabel:'N', ylabel:'\\text{width}\\;(\\text{deg})', xticksOverride:[4,8,16,32,64].map(LOG), xtickfmt:K_tick, yticksOverride:[0,10,20,30]}));
  a.curve(v => K_wApprox(Math.pow(10, v)), {color:C.mid, dash:'6 4', width:2, n:200});
  [4,8,16,64].forEach((N, i) => { const w = K_width(N, 0); a.point(LOG(N), w, {color:C.out, r:5.5});
    a.note(LOG(N)+0.05, w+(i === 0 ? 0.8 : 2.8), w.toFixed(1)+'^{\\circ}', {tex:true, color:C.ink, anchor:'start', fs:13}); });
  return a.svg();
}
/* 6.3 · eight elements steered to 0, 25 and 60 degrees */
function figCsteer(){
  const a = P.Axes(SZ(Object.assign({yr:[0,1.25], xlabel:'\\theta\\;(\\text{deg})', ylabel:'\\text{power}', yticksOverride:[0,0.5,1]}, K_ang(-90,90,30))));
  a.hline(0.5, {color:C.muted, dash:'3 3', opacity:0.7});
  a.curve(t => arrayPat(8, t-K_SH, 0), {color:C.muted, dash:'6 4', width:1.8, n:1500});
  a.curve(t => arrayPat(8, t-K_SH, 25), {color:C.out, width:2.6, n:1500}); a.curve(t => arrayPat(8, t-K_SH, 60), {color:C.mid, width:2.6, n:1500});
  [[0,12.8,C.muted,-18],[25,14.2,C.out,2],[60,28.8,C.mid,0]].forEach(([t0, w, col, dx]) => a.note(t0+dx+K_SH, 1.08, w.toFixed(1)+'^{\\circ}', {tex:true, color:col, anchor:'middle', fs:13}));
  return a.svg();
}
/* 6.3 · four beams of a 32-element array, one for each user */
function figCmimo(){
  const a = P.Axes(SZ(Object.assign({yr:[0,1.12], xlabel:'\\theta\\;(\\text{deg})', ylabel:'\\text{power}', yticksOverride:[0,0.5,1]}, K_ang(-90,90,30))));
  [[-48,C.in],[-16,C.mid],[16,C.out],[48,C.h]].forEach(([s0, col]) => a.curve(t => arrayPat(32, t-K_SH, s0), {color:col, width:2, n:3000}));
  return a.svg();
}
/* 6.3 · the 5G network at block level */
function figCnet(){
  const it = [];
  it.push({t:'box', x:8, y:170, w:92, h:52, label:'Devices', fs:15, color:C.in});
  it.push({t:'box', x:128, y:170, w:92, h:52, label:'gNB', fs:15, color:C.in});
  it.push({t:'arrow', x1:100, y1:196, x2:128, y2:196, color:C.muted});
  it.push({t:'arrow', x1:220, y1:196, x2:250, y2:196, color:C.muted});
  it.push({t:'line', d:'M250 66 H446 V338 H250 Z', color:C.muted});
  it.push({t:'text', x:348, y:52, label:'\\text{5G core}', tex:true, fs:15, color:C.muted});
  it.push({t:'box', x:262, y:82, w:172, h:54, label:'control\n(AMF)', fs:14, color:C.mid});
  it.push({t:'box', x:262, y:150, w:172, h:54, label:'user data\n(UPF)', fs:14, color:C.mid});
  [0,1,2].forEach(i => it.push({t:'box', x:262, y:226+i*36, w:172, h:30, label:'slice '+(i+1), fs:13, color:C.h}));
  it.push({t:'arrow', x1:446, y1:196, x2:476, y2:196, color:C.muted});
  it.push({t:'box', x:476, y:170, w:76, h:52, label:'Internet', fs:14, color:C.out});
  return P.blocks({w:560, h:360, items:it});
}
/* 6.3 · the six usage scenarios of the 6G vision */
function figC6g(){
  const it = [], w = 172, h = 62;
  it.push({t:'box', x:150, y:14, w:260, h:50, label:'IMT-2030 vision', fs:16, color:C.mid});
  const nm = ['Immersive\ncommunication', 'Massive\ncommunication', 'Hyper-reliable,\nlow latency', 'Ubiquitous\nconnectivity', 'AI and\ncommunication', 'Sensing and\ncommunication'];
  nm.forEach((t, i) => it.push({t:'box', x:8+(i%3)*184, y:98+Math.floor(i/3)*84, w, h, label:t, fs:14, color:[C.in,C.out,C.err,C.h,C.mid,C.in][i]}));
  [['\\text{peak rate}', '50\\text{ to }200\\ \\text{Gbit/s}', 94],['\\text{latency}', '0.1\\text{ to }1\\ \\text{ms}', 280],['\\text{device density}', '10^{8}\\ \\text{per km}^{2}', 466]].forEach(([t, v, x]) => {
    it.push({t:'text', x, y:290, label:t, tex:true, fs:13, color:C.muted}); it.push({t:'text', x, y:322, label:v, tex:true, fs:14, color:C.ink}); });
  return P.blocks({w:560, h:350, items:it});
}

SC.push(

/* ---------------------------------------------------------------- 6.3 ---- */
SL({ id:'m6-cover', ey:EY3, title:'Allowed path loss',
  obj:'Find the largest path loss a link tolerates from the link budget.',
  kw:'coverage link budget allowed path loss transmit power antenna gain sensitivity margin 126 db waterfall',
  fig:figCwaterfall, cap:'Levels of the link in dBm. Each bar adds or removes decibels. The path loss brings $24\\ \\text{dBm}$ down to $-102\\ \\text{dBm}$.',
  cards:[
    def('Coverage', 'A cell reaches as far as the signal stays above the receiver sensitivity. The first step is the largest path loss the link can tolerate.'),
    [1, eq('Step 1 · Budget in decibels', 'P_r=P_t+G_t+G_r-PL-M',
      'Powers are in dBm, gains and losses in dB. $M$ is the margin kept for shadowing, walls and the body.')],
    [1, eq('Step 2 · The limit', '\\begin{aligned}P_r&=P_{\\min}\\\\PL_{\\max}&=P_t+G_t+G_r-P_{\\min}-M\\\\&=40+12+0-(-102)-28=126\\ \\text{dB}\\end{aligned}',
      'The base station sends $40\\ \\text{dBm}$ ($10\\ \\text{W}$) with $12\\ \\text{dB}$ of antenna gain. The phone has no gain. Its sensitivity is $-102\\ \\text{dBm}$.')],
    [2, gv('The sensitivity improves to $-108\\ \\text{dBm}$.', 'The allowed path loss becomes', 'm6-cover', ['$132\\ \\text{dB}$','$120\\ \\text{dB}$','$126\\ \\text{dB}$'], 0, '$PL_{\\max}$ grows by $6\\ \\text{dB}$: $126+6=132\\ \\text{dB}$.')]
  ]}),

SL({ id:'m6-cover-b', ey:EY3, title:'Cell radius',
  obj:'Turn the allowed path loss into a cell radius with the log-distance model.',
  kw:'cell radius log distance model path loss exponent n 4 reference loss 77.5 db 1800 mhz 1.6 km sensitivity to exponent',
  fig:figCradius, cap:'Path loss for $n=4$ against distance. The curve reaches the allowed $126\\ \\text{dB}$ at $R\\approx1.6\\ \\text{km}$.',
  cards:[
    def('Log-distance model', 'For $d\\ge d_0$ the path loss is $PL(d)=PL(d_0)+10\\,n\\log_{10}(d/d_0)$, with path-loss exponent $n$. Setting $PL=PL_{\\max}$ gives the cell radius.'),
    [1, eq('Step 1 · Loss at the reference distance', '\\begin{aligned}PL(d_0)&=20\\log_{10}\\frac{4\\pi d_0 f}{c}\\\\&=20\\log_{10}\\frac{4\\pi\\cdot100\\cdot1.8\\times10^{9}}{3\\times10^{8}}=77.5\\ \\text{dB}\\end{aligned}',
      'Free space at $d_0=100\\ \\text{m}$ and $f=1800\\ \\text{MHz}$. The speed of light is $c=3\\times10^{8}\\ \\text{m/s}$.')],
    [1, eq('Step 2 · Solve for $R$', '\\begin{aligned}126&=77.5+10\\cdot4\\,\\log_{10}\\frac{R}{100}\\\\\\log_{10}\\frac{R}{100}&=\\frac{126-77.5}{40}=1.2125\\\\R&=100\\cdot10^{1.2125}\\approx1630\\ \\text{m}\\end{aligned}',
      'The cell radius is about $1.6\\ \\text{km}$ for $n=4$.')],
    [2, warn('Sensitivity to the exponent', 'The exponent divides the decibel budget. With $n=3$ the same budget gives $R=100\\cdot10^{(126-77.5)/30}\\approx4.1\\ \\text{km}$.')]
  ]}),

SL({ id:'m6-ex-city', ey:'Chapter 6 · Worked example', title:'Worked example: a city (1/2)', hd:'Worked Example: A City (1/2)',
  obj:'Find the channels, the traffic and the users of one cell from the number of carriers.',
  kw:'worked example city capacity 124 carriers 8 slots 992 channels cluster 7 141 per cell erlang b 2 percent 128 erlang 0.04 erlang per user 3200 users',
  fig:figCerl, cap:'Blocking of $141$ channels against the offered traffic $A$. At $A=127.97\\ \\text{E}$ the blocking is $2\\ \\%$.',
  cards:[
    def('Given', 'A TDMA system has $124$ carriers of $8$ slots each. The cluster size is $N=7$ and the grade of service is $2\\ \\%$. One user offers $0.04\\ \\text{E}$.<div class="nsep"></div>Find the channels, the traffic and the users of one cell.'),
    [1, eq('Step 1 · Channels per cell', '\\begin{aligned}S&=124\\times8=992\\\\k&=\\left\\lfloor\\frac{992}{7}\\right\\rfloor=\\lfloor141.71\\rfloor=141\\end{aligned}',
      'Each cell gets a whole number of channels, so the answer is rounded down.')],
    [1, eq('Step 2 · Traffic of one cell', 'P_B(A,\\,141)=0.02\\;\\Longrightarrow\\;A=127.97\\ \\text{E}',
      'Solve the Erlang B formula for $A$ at $C=141$ channels. A chart or a table gives the same value.')],
    [2, eq('Step 3 · Users of one cell', 'U=\\frac{A}{A_u}=\\left\\lfloor\\frac{127.97}{0.04}\\right\\rfloor=\\lfloor3199.25\\rfloor=3199\\approx3200',
      'Each user offers $A_u=0.04\\ \\text{E}$ in the busy hour. One cell serves about $3200$ users. The exact Erlang B solution is $A=127.97\\ \\text{E}$, so $3199$ whole users stay within $2\\ \\%$.')]
  ]}),

SL({ id:'m6-ex-city-b', ey:'Chapter 6 · Worked example', title:'Worked example: a city (2/2)', hd:'Worked Example: A City (2/2)',
  obj:'Count the cells of a city from the cell radius and add up the users.',
  kw:'worked example city cells hexagon area 3 sqrt 3 over 2 r squared 6.65 km2 192 cells 614000 users halve radius 2.46 million capacity chain',
  fig:figCchain, cap:'From spectrum to subscribers. Halving the cell radius gives about $2.46$ million users.',
  cards:[
    def('Find', 'The city covers $1280\\ \\text{km}^{2}$ and the cell radius is $R=1.6\\ \\text{km}$. Find the users of the whole city.'),
    [1, eq('Step 1 · Area of one cell', 'A_{\\text{cell}}=\\frac{3\\sqrt3}{2}R^{2}=2.598\\times1.6^{2}=6.65\\ \\text{km}^{2}',
      'A hexagon of radius $R$ is six equilateral triangles of side $R$. Each has area $\\frac{\\sqrt3}{4}R^{2}$.')],
    [1, eq('Step 2 · Number of cells', 'K=\\frac{1280}{6.65}\\approx192',
      'A real plan needs a few more cells, because the cells overlap at the edge of the city.')],
    [2, eq('Step 3 · Users of the city', 'U_{\\text{city}}=192\\times3200\\approx614\\,000',
      'Common error: read this as a guarantee. Traffic is not uniform, so the busy cells block first.')]
  ]}),

SL({ id:'m6-limited', ey:EY3, title:'Coverage-limited or capacity-limited',
  obj:'Show why more transmit power does not help a cell that is limited by interference.',
  kw:'noise limited interference limited sinr snr sir ceiling 18 db 9.4 db 17.7 db coverage capacity rural city smaller cells sectors',
  fig:figClimited, cap:'SINR against SNR for an SIR of $18\\ \\text{dB}$. The dashed diagonal is a link with no interference.',
  cards:[
    def('Two limits', 'A link is <b>noise-limited</b> when $N\\gg I$: more power then reaches farther. It is <b>interference-limited</b> when $I\\gg N$. Rural cells are often the first kind, dense cities the second.'),
    [1, eq('Step 1 · Add the two disturbances', '\\begin{aligned}\\text{SINR}&=\\frac{S}{N+I}\\\\\\frac{1}{\\text{SINR}}&=\\frac{N}{S}+\\frac{I}{S}=\\frac{1}{\\text{SNR}}+\\frac{1}{\\text{SIR}}\\end{aligned}',
      'The interference $I$ comes from cells that use the same band. Raising every power raises $S$ and $I$ together, so SIR stays fixed.')],
    [1, eq('Step 2 · Two values', '\\begin{aligned}\\text{SNR}=10\\ \\text{dB}:&\\;\\text{SINR}=\\frac{1}{0.1+0.01585}=8.63\\;(9.4\\ \\text{dB})\\\\\\text{SNR}=30\\ \\text{dB}:&\\;\\text{SINR}=\\frac{1}{0.001+0.01585}=59.35\\;(17.7\\ \\text{dB})\\end{aligned}',
      'Take $\\text{SIR}=18\\ \\text{dB}$, which is $63.1$. A rise of $20\\ \\text{dB}$ in SNR gives only $8.4\\ \\text{dB}$ more SINR.')],
    [2, warn('The remedy', 'The SINR stays just under the SIR. The cure is a better reuse plan or sectors, not more power. Smaller cells keep the same SIR.')]
  ]}),

SL({ id:'m6-project', ey:EY3, title:'Group design project',
  obj:'Follow the six steps of the group project and the tool each one uses.',
  kw:'group design project 5g small cell deployment link budget reuse plan erlang b mobility handoff assumptions',
  fig:figCproject, cap:'The six steps of the group project. Each step feeds the next.',
  cards:[
    def('Design project', 'The group plans a 5G small-cell deployment for one district. The six steps use the tools of this course in order.'),
    [1, ok('Tools', 'Step 2 uses the link budget of Chapter 1. Step 3 uses the SIR and the cluster size. Step 4 uses Erlang B. Step 5 uses the handoff margin and guard channels.')],
    [1, warn('State the assumptions', 'Fixed channel groups, cluster plans and Erlang B are a simple model of voice traffic. A 5G network assigns resources dynamically, so write this down as an assumption.')],
    [2, ok('Presentation', 'Bring your assumptions, your numbers and one map.')]
  ]}),

SL({ id:'m6-gens', ey:EY3, title:'Generations of mobile systems',
  obj:'Place the five generations on a time line with their main access scheme.',
  kw:'generations 1g 2g 3g 4g 5g nmt amps gsm is-95 wcdma lte nr fdma tdma cdma ofdma years',
  fig:figCgens, cap:'Selected commercial starts of each generation, with its main access scheme.',
  cards:[
    def('Generations', 'Each generation changed the main aim and, up to 4G, the access scheme of Chapter 5. 1G carried analogue voice. 2G made voice digital and added short data messages. 3G raised mobile data rates. 4G is mobile broadband. 5G adds low delay and many devices.'),
    [1, warn('Selected systems', 'Selected commercial launches include NMT $1981$, AMPS $1983$, GSM $1991$, IS-95 $1995$, WCDMA $2001$, LTE $2009$, NR $2019$.')],
    [1, ok('One scheme each', 'The scheme named is the main one. LTE uses OFDMA on the downlink and SC-FDMA on the uplink.')],
    [2, gv('A phone streams video over LTE.', 'The multiple access scheme of its downlink is', 'm6-gens', ['OFDMA','TDMA','FDMA'], 0, 'LTE is 4G, and its downlink uses OFDMA.')]
  ]}),

SL({ id:'m6-lte', ey:EY3, title:'LTE: the resource grid and the peak rate',
  obj:'Count the resource elements of an LTE carrier and derive its raw peak rate.',
  kw:'lte resource element resource block 12 subcarriers 15 khz 180 khz 14 symbols 16800 per ms 64-qam 100.8 mbit/s 201.6 two layers category 4 overhead reuse 1 ofdma',
  fig:figCgrid, cap:'One resource block pair over $1\\ \\text{ms}$: $12$ subcarriers by $14$ symbols. The dashed line separates the two slots. The red square is one resource element.',
  cards:[
    def('Resource grid', 'LTE sends OFDM (Chapter 4) with $15\\ \\text{kHz}$ subcarriers. One subcarrier for one symbol is a <b>resource element</b>. A <b>resource block</b> has $12$ subcarriers, so it is $12\\times15=180\\ \\text{kHz}$ wide. It lasts one slot of $7$ symbols. The figure shows a pair of blocks, which is $1\\ \\text{ms}$. Every cell may use the whole band, which is reuse $1$.'),
    [1, eq('Step 1 · Elements per millisecond', '\\begin{aligned}N_{RE}&=100\\ \\text{blocks}\\times12\\ \\text{subcarriers}\\times14\\ \\text{symbols}\\\\&=16\\,800\\ \\text{per ms}\\end{aligned}',
      'A $20\\ \\text{MHz}$ carrier has $100$ blocks. They occupy $1200\\times15\\ \\text{kHz}=18\\ \\text{MHz}$. Two slots of $7$ symbols fill $1\\ \\text{ms}$.')],
    [1, eq('Step 2 · Raw rate of one layer', 'R_1=16\\,800\\times6\\ \\text{bit}\\times1000\\ \\text{s}^{-1}=100.8\\ \\text{Mbit/s}',
      'Each element carries one 64-QAM symbol, which is $6$ bits. A layer is one independent spatial stream. Two layers give $201.6\\ \\text{Mbit/s}$.')],
    [2, eq('Step 3 · Compare with the published rate', '1-\\frac{150.752}{201.6}=0.252\\approx25\\ \\%',
      'The published peak rate of LTE category 4 is about $150\\ \\text{Mbit/s}$. The gap pays for reference signals, control channels and coding.')]
  ]}),

SL({ id:'m6-nr-aims', ey:EY3, title:'What 5G aims at',
  obj:'Name the three kinds of use of 5G and the ITU targets for each.',
  kw:'5g aims imt-2020 enhanced mobile broadband ultra reliable low latency massive machine type targets 20 gbit/s 1 ms 10^6 devices per km2 500 km/h',
  fig:figCtargets, cap:'The three kinds of use of 5G and one target of each.',
  cards:[
    def('Three kinds of use', 'The ITU set targets for IMT-2020, the family of 5G systems. <b>Enhanced mobile broadband</b> wants high rates. <b>Ultra-reliable low latency</b> wants short delay. <b>Massive machine-type</b> communication wants many devices.'),
    [1, ok('The targets', 'Peak rate: $20\\ \\text{Gbit/s}$ down, $10\\ \\text{Gbit/s}$ up.<br>User rate in a dense city: $100\\ \\text{Mbit/s}$ down, $50\\ \\text{Mbit/s}$ up.<br>User-plane latency: $1\\ \\text{ms}$ for ultra-reliable low latency, $4\\ \\text{ms}$ for broadband.<br>Density: $10^{6}$ devices per $\\text{km}^{2}$. Mobility: up to $500\\ \\text{km/h}$.')],
    [2, warn('Targets, not results', 'These are goals set for the standard. A real network reaches them only in part, and only in some places.')]
  ]}),

SL({ id:'m6-bands', ey:EY3, title:'Spectrum: low, mid and millimetre bands',
  obj:'Read the NR frequency ranges and the widest carrier of each.',
  kw:'nr frequency ranges fr1 fr2 0.41 7.125 24.25 52.6 71 ghz carrier 100 mhz 400 mhz 2 ghz low mid millimetre bands 3.5 ghz 28 ghz logarithmic',
  fig:figCbands, cap:'The largest carrier of each NR frequency range. Both axes are logarithmic.',
  cards:[
    def('Three kinds of band', '<b>Low bands</b> reach far and pass walls. <b>Mid bands</b>, around $3.5\\ \\text{GHz}$, balance reach and bandwidth. <b>Millimetre waves</b> above $24\\ \\text{GHz}$ offer very wide carriers and are blocked easily.'),
    [1, ok('Ranges of NR', 'FR1: $0.41$ to $7.125\\ \\text{GHz}$, carriers up to $100\\ \\text{MHz}$.<br>FR2-1: $24.25$ to $52.6\\ \\text{GHz}$, up to $400\\ \\text{MHz}$.<br>FR2-2: $52.6$ to $71\\ \\text{GHz}$, up to $2\\ \\text{GHz}$.')],
    [2, warn('Reach', 'At the same distance a higher frequency has more free-space loss. The next worked example finds how much.')]
  ]}),

SL({ id:'m6-ex-mmw', ey:'Chapter 6 · Worked example', title:'Worked example: millimetre waves (1/2)', hd:'Worked Example: Millimetre Waves (1/2)',
  obj:'Find the extra free-space loss of moving a link from 3.5 GHz to 28 GHz.',
  kw:'worked example millimetre wave 28 ghz 3.5 ghz free space path loss difference 20 log 8 18.06 db same distance frequency quotient',
  fig:figCpl, cap:'Free-space path loss at $3.5$ and $28\\ \\text{GHz}$. The two lines are parallel, $18.1\\ \\text{dB}$ apart.',
  cards:[
    def('Given', 'An operator moves from $3.5\\ \\text{GHz}$ to $28\\ \\text{GHz}$. The distance and the antennas at the phone stay the same. The base station may use an array of $64$ elements.<div class="nsep"></div>Find the extra free-space loss.'),
    [1, eq('Step 1 · Free-space loss', 'PL=20\\log_{10}\\frac{4\\pi d f}{c}',
      'At a fixed distance $d$ the loss grows with the frequency $f$ (Chapter 1).')],
    [1, eq('Step 2 · Difference of two frequencies', '\\begin{aligned}\\Delta PL&=20\\log_{10}\\frac{4\\pi d f_2}{c}-20\\log_{10}\\frac{4\\pi d f_1}{c}\\\\&=20\\log_{10}\\frac{f_2}{f_1}=20\\log_{10}\\frac{28}{3.5}\\end{aligned}',
      'The distance and the constants cancel in the quotient, so the gap is the same at every distance.')],
    [2, eq('Step 3 · Evaluate', '\\Delta PL=20\\log_{10}8=20\\times0.9031=18.06\\ \\text{dB}',
      'Each doubling of the frequency costs $6\\ \\text{dB}$. Since $8=2^{3}$, the cost is $3\\times6=18\\ \\text{dB}$.')]
  ]}),

SL({ id:'m6-ex-mmw-b', ey:'Chapter 6 · Worked example', title:'Worked example: millimetre waves (2/2)', hd:'Worked Example: Millimetre Waves (2/2)',
  obj:'Find the gain of a 64-element array and compare it with the extra path loss.',
  kw:'worked example array gain 64 elements 10 log n 18.06 db beam coherent amplitude total power fixed 128 elements 21.07 db',
  fig:figCarray, cap:'Array gain against the number of elements. At $N=64$ it equals the extra path loss at $28\\ \\text{GHz}$.',
  cards:[
    def('Array gain', 'An array of $N$ elements sends the same signal with aligned phases. In the beam direction the waves add as amplitudes. The total transmit power stays fixed.'),
    [1, eq('Step 1 · Amplitude and power', '\\begin{aligned}\\text{one element sends}&\\;\\sqrt{P/N}\\\\\\text{amplitude at the user}&=N\\sqrt{P/N}\\,a=\\sqrt{NP}\\,a\\\\\\text{power at the user}&=N\\,P\\,a^{2}\\end{aligned}',
      'Here $a$ is the amplitude gain from one element to the user. The $N$ amplitudes add in phase. One element sending the whole power $P$ would give $P\\,a^{2}$.')],
    [1, eq('Step 2 · Gain in decibels', 'G_{\\text{array}}=10\\log_{10}N=10\\log_{10}64=18.06\\ \\text{dB}',
      'The gain is in the beam direction only. It equals the $18.06\\ \\text{dB}$ of extra loss because $64=8^{2}$. With $128$ elements the gain is $21.07\\ \\text{dB}$.')],
    [2, err('Common error: count the array gain as extra transmit power. The total power is unchanged. The array moves the energy into the beam.')]
  ]}),

SL({ id:'m6-beam', ey:EY3, title:'Beamforming: the array factor',
  obj:'Derive the power pattern of an antenna line from the sum of its element waves.',
  kw:'beamforming array factor antenna line half wavelength phase step geometric sum power pattern sin n psi over 2 steering broadside',
  fig:figCbeam, cap:'Power pattern of $4$ (cyan), $8$ (violet) and $16$ (green) elements at broadside. More elements give a narrower beam.',
  cards:[
    def('Antenna line', 'Place $N$ antennas on a line, half a wavelength apart. All send the same signal. Each gets a phase shift that points the beam at the angle $\\theta_0$.'),
    [1, eq('Step 1 · Phase step between neighbours', '\\psi=\\frac{2\\pi d}{\\lambda}\\left(\\sin\\theta-\\sin\\theta_0\\right)=\\pi\\left(\\sin\\theta-\\sin\\theta_0\\right)',
      'Element $k$ is $k\\,d\\sin\\theta$ nearer to a far user at angle $\\theta$. The weights cancel this phase at $\\theta_0$. Here $d=\\lambda/2$.')],
    [1, eq('Step 2 · Sum of the $N$ waves', '\\begin{aligned}A(\\psi)&=\\sum_{k=0}^{N-1}e^{jk\\psi}=\\frac{1-e^{jN\\psi}}{1-e^{j\\psi}}\\\\&=e^{j(N-1)\\psi/2}\\,\\frac{\\sin(N\\psi/2)}{\\sin(\\psi/2)}\\end{aligned}',
      'The sum is geometric with ratio $e^{j\\psi}$. Factor $e^{jN\\psi/2}$ out of the top and $e^{j\\psi/2}$ out of the bottom.')],
    [2, eq('Step 3 · Power pattern', '\\frac{|A(\\psi)|^{2}}{N^{2}}=\\left[\\frac{\\sin(N\\psi/2)}{N\\sin(\\psi/2)}\\right]^{2}',
      'At $\\psi=0$ the $N$ waves add in phase and the pattern is $1$. Dividing by $N^{2}$ sets this peak to $1$.')]
  ]}),

SL({ id:'m6-beam-b', ey:EY3, title:'Beam width',
  obj:'Find the nulls and the half-power width of the beam and see that the width falls as one over N.',
  kw:'beam width half power null first null sin theta 2 over n 0.886 over n 26.3 12.8 6.4 1.6 degrees more antennas narrower',
  fig:figCwidth, cap:'Half-power width against $N$. Dots are exact. The dashed curve is the estimate $2\\arcsin(0.886/N)$.',
  cards:[
    eq('Step 1 · The first null', '\\sin\\frac{N\\psi}{2}=0\\;\\Rightarrow\\;\\frac{N\\pi\\sin\\theta}{2}=\\pi\\;\\Rightarrow\\;\\sin\\theta_{1}=\\frac{2}{N}',
      'This is at broadside, $\\theta_0=0$. For $N=8$ the first null is at $\\arcsin0.25=14.5^{\\circ}$.'),
    [1, eq('Step 2 · The half-power point', 'x=\\frac{N\\psi}{2},\\qquad\\left(\\frac{\\sin x}{x}\\right)^{2}=\\frac12\\;\\Rightarrow\\;x=1.392',
      'For large $N$ the factor $N\\sin(\\psi/2)$ is close to $N\\psi/2$. The equation has no closed solution, so it is solved numerically.')],
    [2, eq('Step 3 · The width', '\\sin\\theta_h=\\frac{2x}{N\\pi}\\approx\\frac{0.886}{N}\\;\\Rightarrow\\;\\text{width}\\approx2\\arcsin\\frac{0.886}{N}',
      'For $N=64$ this is $1.59^{\\circ}$. The exact widths for $N=4$, $8$, $16$ and $64$ are $26.3^{\\circ}$, $12.8^{\\circ}$, $6.4^{\\circ}$ and $1.6^{\\circ}$.')],
    [2, gv('The number of elements doubles from $8$ to $16$.', 'The beam width becomes about', 'm6-beam-b', ['half as wide','twice as wide','the same'], 0, '$12.8^{\\circ}/2=6.4^{\\circ}$. The width falls as $1/N$.')]
  ]}),

SL({ id:'m6-steer', ey:EY3, title:'Steering a beam',
  obj:'Find the width of a steered beam and show that it grows toward the array axis.',
  kw:'steering beam steered 25 degrees 60 degrees width 14.2 28.8 sin theta cos theta 0 broadside wider array axis phase step',
  fig:figCsteer, cap:'Eight elements steered to $0^{\\circ}$ (dashed), $25^{\\circ}$ and $60^{\\circ}$. The labels give the half-power widths.',
  cards:[
    def('Steering', 'Changing the phase step turns the beam to the angle $\\theta_0$. The beam is narrowest at broadside, $\\theta_0=0$, and widens as it turns toward the array axis.'),
    [1, eq('Step 1 · Edges of the beam', '\\sin\\theta_{\\pm}\\approx\\sin\\theta_0\\pm\\frac{0.886}{N}',
      'The pattern depends on $\\sin\\theta-\\sin\\theta_0$. The half-power edges are a fixed distance in $\\sin\\theta$ from the peak.')],
    [1, eq('Step 2 · Eight elements at $25^{\\circ}$', '\\begin{aligned}\\theta_{+}&=\\arcsin(0.4226+0.1107)=32.23^{\\circ}\\\\\\theta_{-}&=\\arcsin(0.4226-0.1107)=18.17^{\\circ}\\\\\\theta_{+}-\\theta_{-}&=14.06^{\\circ}\\end{aligned}',
      'Here $\\sin25^{\\circ}=0.4226$ and $0.8859/8\\approx0.1107$. The exact width is $14.2^{\\circ}$, against $12.8^{\\circ}$ at broadside.')],
    [2, eq('Step 3 · Why it widens', '\\Delta\\theta\\approx\\frac{\\Delta(\\sin\\theta)}{\\cos\\theta_0}=\\frac{1.772}{N\\cos\\theta_0}',
      'The angle is in radians. A step $\\Delta\\theta$ changes $\\sin\\theta$ by $\\cos\\theta_0\\,\\Delta\\theta$. At $60^{\\circ}$ the rule gives twice the broadside width. The exact ratio is $2.25$.')]
  ]}),

SL({ id:'m6-mimo', ey:EY3, title:'Massive MIMO: many beams at once',
  obj:'Explain how many narrow beams serve several users on the same time and frequency.',
  kw:'massive mimo many beams multi user beamforming 32 elements first null 3.6 degrees sidelobe 13 db same time same frequency spatial reuse panels',
  fig:figCmimo, cap:'Four beams of a $32$-element array, one for each user. The power of each beam peaks at $1$.',
  cards:[
    def('Massive MIMO', 'A base station with tens of antennas forms one narrow beam for each user. Several users are served at the same time and on the same frequency. This is frequency reuse in space.'),
    [1, eq('Beam width and user spacing', '\\sin\\theta_1=\\frac{2}{N}=\\frac{2}{32}=0.0625\\;\\Rightarrow\\;\\theta_1=3.6^{\\circ}',
      'A user at the first null of a beam does not hear it. With $32$ elements the first null at broadside is at $3.6^{\\circ}$, and the beam is $3.2^{\\circ}$ wide.')],
    [1, warn('Not diversity', 'In Chapter 3 several antennas gave one user a more reliable link. Here the antennas serve several users at once.')],
    [2, ok('Typical panels', 'Mid-band 5G arrays range from $32$ to $64$ transceivers, and the panels behind them carry from tens to a few hundred antenna elements. For uniform weights, the first sidelobe of a beam is about $13\\ \\text{dB}$ below its peak.')]
  ]}),

SL({ id:'m6-net', ey:EY3, title:'The 5G network',
  obj:'Name the blocks of a 5G network and the two ways to deploy it.',
  kw:'5g network gnb ng interface 5g core amf upf control user plane non standalone standalone lte core epc network slices',
  fig:figCnet, cap:'Block diagram of a 5G network. The base station is called gNB. The three slices share one core.',
  cards:[
    def('Radio and core', 'A device talks to a base station called <b>gNB</b>. The gNB connects to the <b>5G core</b> through the NG interface. The core routes the data to the internet.'),
    [1, ok('Control and data', 'The <b>AMF</b> handles access and mobility, which is the control side. The <b>UPF</b> forwards the user data.')],
    [1, warn('Two ways to deploy', '<b>Non-standalone</b> 5G adds the NR radio to an LTE network. In the common option it keeps the LTE core. <b>Standalone</b> 5G uses the 5G core.')],
    [2, def('Network slices', 'A <b>slice</b> is a logical network over shared hardware. Each slice has its own rules for rate and delay.')]
  ]}),

SL({ id:'m6-6g', ey:EY3, title:'6G directions',
  obj:'List the six usage scenarios of the 6G vision and read their research values with care.',
  kw:'6g directions imt-2030 six usage scenarios immersive massive hyper reliable ubiquitous ai sensing peak rate 50 200 gbit/s latency 0.1 1 ms density 10^8 research examples',
  fig:figC6g, cap:'The six usage scenarios of the 6G vision, with the research values of three capabilities.',
  cards:[
    def('Six usage scenarios', 'The ITU framework for IMT-2030 lists six scenarios:<br>immersive communication; massive communication; hyper-reliable and low-latency communication; ubiquitous connectivity; AI and communication; integrated sensing and communication.'),
    [1, warn('Research examples', 'The values are research examples, not standards. A later report may change them. Peak rate: $50$, $100$ or $200\\ \\text{Gbit/s}$. Latency: $0.1$ to $1\\ \\text{ms}$. Density: up to $10^{8}$ devices per $\\text{km}^{2}$.')],
    [2, eq('Density in plain terms', '\\frac{10^{8}\\ \\text{devices}}{1\\ \\text{km}^{2}}=\\frac{10^{8}}{10^{6}\\ \\text{m}^{2}}=100\\ \\text{devices per m}^{2}',
      'This is $100$ times the 5G target of $10^{6}$ devices per $\\text{km}^{2}$.')],
    [2, ok('Timing', 'First 6G systems are expected around $2030$. This is an expectation, not a date.')]
  ]}),

gallery({ id:'m6-real-5g', nav:'5G around us', title:'5G around us', eyebrow:EY3,
  objective:'Read the generations, the bands, a steered beam and a set of user beams as they appear in a network.',
  keywords:'examples generations time line bands fr1 fr2 steered beam 8 elements four user beams 32 elements massive mimo',
  figs:[
    [gal(figCgens), 'Five generations on a time line, with the main access scheme of each.'],
    [gal(figCbands), 'The largest carrier of each NR range, on logarithmic axes.'],
    [gal(figCsteer), 'Eight elements steered to three angles. The width grows from $12.8^{\\circ}$ to $28.8^{\\circ}$.'],
    [gal(figCmimo), 'Four beams of a $32$-element array, one for each user.']
  ],
  notes:[
    def('One network, many tools', 'A 5G network joins the generations of the past with new bands and beams. Each picture is a tool of this section.'),
    warn('Bands and beams', 'A high band has more loss, so the base station answers with a narrow beam. The beam must follow the user.'),
    ok('Many users', 'One array serves several users at once when their beams do not overlap.')
  ]}),

{ id:'m6-lab-beam', module:'M6', nav:'Laboratory {lab} · Beamforming with an antenna line', title:'Laboratory {lab} · Beamforming with an antenna line',
  objective:'Set the number of elements and the steering angle, and read the beam width and the peak gain.',
  keywords:'laboratory beamforming antenna line elements steering angle half power width peak gain 10 log n beam pattern interactive',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:EY3},
  {t:'title', text:'Laboratory {lab} · Beamforming with an Antenna Line'},
  {t:'lede', text:'Move the number of elements and the steering angle. More elements give a narrower beam and a higher peak gain. A beam steered away from broadside is wider.'},
  {t:'lab', id:'BF'}
]},

{ id:'m6-code-beam', module:'M6', nav:'Code · Beamforming', title:'Beamforming in code',
  objective:'Compare array gain with the millimetre-wave loss and find the width of a beam at broadside and when steered.',
  keywords:'code matlab python program run beamforming array gain millimetre wave beam width half power steering antenna line',
  slide:true, steps:0, budget:'a code page: the program draws its own figure', blocks:[
  {t:'eyebrow', text:'Chapter 6 · Beamforming in code'},
  {t:'title', text:'Beamforming in Code'},
  {t:'raw', html:()=>CODEBANK.page('m6-code-beam')}
]}

);

/* ======================================================================
   Figures and scenes · 6.4 summary
   ====================================================================== */
SC.push(

SL({ id:'m6-wrap', ey:EY4, title:'From one cell to a network',
  obj:'Follow the chapter from the reuse of channels to the capacity of a city.',
  kw:'summary chapter reuse cluster sir sectoring cell splitting handoff trunking erlang b capacity coverage lte 5g 6g beamforming',
  fig:figRChain, cap:'The chapter in one picture: reuse sets the interference. Sectors and splitting adjust it. Handoff and trunking serve the users. The chain ends in capacity.',
  cards:[
    def('The steps of the chapter', '<ol class="steps"><li>Reuse: $S=kN$ and $D/R=\\sqrt{3N}$.</li><li>Interference: $\\text{SIR}=(3N)^{n/2}/i_0$ with $i_0=6$, or $2$ with $120^\\circ$ sectors.</li><li>Splitting: radius $R/2$ gives four times the cells and $10n\\log_{10}2\\ \\text{dB}$ less power.</li><li>Handoff and trunking: a margin against ping-pong, and Erlang B for the blocking of $C$ channels.</li><li>Capacity: carriers, channels, erlangs, users.</li></ol>'),
    [1, ok('The thread', 'Chapter 1 gave the exponent $n$. Chapter 5 gave the carriers of a cell. Chapter 6 reuses them, and the SIR and the traffic decide how many users fit.')],
    [2, gv('A system needs $18\\ \\text{dB}$ at $n=4$ with three-sector sites.', 'The smallest cluster size that works is', 'm6-wrap', ['$4$','$3$','$7$'], 0, 'Sectors give $144/2=72$, which is $18.6\\ \\text{dB}$ for $N=4$. For $N=3$ the value is $81/2=40.5$, which is $16.1\\ \\text{dB}$.')]
  ]}),

{ id:'m6-quick', module:'M6', nav:'Quick check', title:'Quick check',
  objective:'Check the chapter ideas with six short predictions.',
  keywords:'quick check predict sir cluster seven sectoring gain splitting power drop pooling trunking millimetre wave loss array gain',
  budget:'a set of six prediction cards. The questions carry no figure',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 6 · Quick check'},
  {t:'title', text:'Quick Check'},
  {t:'grid', cols:3, gap:'22px 20px', style:'flex:1;grid-auto-rows:1fr;padding-bottom:8px', items:[
    [def('SIR of the seven-cell plan', 'For $N=7$ and $n=4$ the SIR at the cell edge is about',
      {key:'m6-qc0', choices:['$18.7\\ \\text{dB}$','$13.8\\ \\text{dB}$','$27.8\\ \\text{dB}$'], answer:0, why:'$5\\cdot4\\log_{10}21-7.78=18.66\\ \\text{dB}$.'})],
    [def('Sector gain', 'Three sectors cut the interferers from six to two. The SIR gain is about',
      {key:'m6-qc1', choices:['$4.8\\ \\text{dB}$','$3\\ \\text{dB}$','$9.5\\ \\text{dB}$'], answer:0, why:'$10\\log_{10}(6/2)=4.77\\ \\text{dB}$.'})],
    [def('Cell splitting', 'Halving the cell radius at $n=4$ lets the transmit power fall by about',
      {key:'m6-qc2', choices:['$12\\ \\text{dB}$','$6\\ \\text{dB}$','$3\\ \\text{dB}$'], answer:0, why:'$10\\cdot4\\cdot\\log_{10}2=12.04\\ \\text{dB}$.'})],
    [def('One pool or three', 'At $1\\%$ blocking, three pools of $10$ channels accept less offered traffic than one pool of $30$ by about',
      {key:'m6-qc3', choices:['$34\\%$','$3\\%$','$50\\%$'], answer:0, why:'$1-13.38/20.34=0.342$.'})],
    [def('Millimetre-wave loss', 'Moving from $3.5\\ \\text{GHz}$ to $28\\ \\text{GHz}$ adds free-space path loss of about',
      {key:'m6-qc4', choices:['$18\\ \\text{dB}$','$9\\ \\text{dB}$','$36\\ \\text{dB}$'], answer:0, why:'$20\\log_{10}(28/3.5)=20\\log_{10}8=18.06\\ \\text{dB}$.'})],
    [def('Array gain', 'Sixty-four antennas of an array give a peak gain of about',
      {key:'m6-qc5', choices:['$18\\ \\text{dB}$','$36\\ \\text{dB}$','$64\\ \\text{dB}$'], answer:0, why:'$10\\log_{10}64=18.06\\ \\text{dB}$.'})]
  ]}
]},

{ id:'m6-synth', module:'M6', nav:'Summary', title:'Chapter 6 summary',
  objective:'Collect the results this chapter contributes to the rest of the course.',
  keywords:'summary reuse cluster sir sectoring cell splitting handoff trunking erlang b blocking capacity coverage generations lte 5g beamforming 6g recall',
  dark:true, steps:1, blocks:[
  {t:'eyebrow', text:'Chapter 6 · Summary'},
  {t:'title', text:'Chapter 6 summary'},
  {t:'raw', html:()=>RECALL.deck('m6', [
    {q:'Why reuse channels?', glyph:G6.reuse,
     a:'$S=kN$ and $C=MS$. At a fixed cell size a smaller cluster $N$ repeats more often in the area, so the capacity is larger.'},
    {q:'What sets the cluster size?', glyph:G6.cluster,
     a:'$N=i^2+ij+j^2$ and $D/R=\\sqrt{3N}$. Allowed sizes: $1,3,4,7,9,12,13,16,19,21,\\dots$'},
    {q:'What is the SIR at the cell edge?', glyph:G6.sir,
     a:'$\\text{SIR}=(3N)^{n/2}/i_0$ with $i_0=6$ first-tier interferers. For $N=7$ and $n=4$ it is $18.7\\ \\text{dB}$. It is an estimate for the worst place.'},
    {q:'What do sectors and splitting do?', glyph:G6.sector,
     a:'$120^\\circ$ sectors cut $i_0$ from $6$ to $2$, a gain of $4.77\\ \\text{dB}$. Halving $R$ gives four times the cells and needs $10n\\log_{10}2\\ \\text{dB}$ less power.'},
    {q:'What does handoff need?', glyph:G6.handoff,
     a:'A margin against ping-pong, and guard channels, because a dropped call is worse than a blocked one.'},
    {q:'How is blocking found?', glyph:G6.erlang,
     a:'Offered traffic $A=\\lambda H$ in erlangs. Erlang B gives the blocking of $C$ channels. For $20\\ \\text{E}$ at $2\\%$, $C=28$.'},
    {q:'Why are big groups efficient?', glyph:G6.pool,
     a:'One pool of $30$ channels carries $20.3\\ \\text{E}$ at $1\\%$. Three pools of $10$ carry $13.4\\ \\text{E}$, so splitting the pool loses $34\\%$.'},
    {q:'What is the capacity chain?', glyph:G6.chain,
     a:'Carriers, channels per cell, erlangs at the blocking target, users per cell, cells in the city.'},
    {q:'What do 5G and beamforming add?', glyph:G6.beam,
     a:'More bandwidth at higher frequency, which costs $20\\log_{10}$ of the frequency ratio in free-space loss. An array of $N$ elements recovers $10\\log_{10}N\\ \\text{dB}$ and narrows the beam.'}
  ], {cols:3})},
  {t:'reveal', at:1, items:[
    {t:'note', kind:'ok', head:'Method', html:'<span style="color:var(--graphite)">Pick the cluster size from the SIR target and the exponent. Size the channels of a cell with Erlang B at the blocking target. Split cells or add sectors when the traffic grows.</span>'}]}
]}

);

/* the glyphs of the summary deck */
const G6 = (()=>{
  const sv = body => `<svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const hx = (x, y, r) => { let p = ''; for(let k=0;k<6;k++){ const a = (30+60*k)*PI/180; p += (k ? 'L' : 'M') + (x+r*Math.cos(a)).toFixed(1) + ',' + (y-r*Math.sin(a)).toFixed(1); } return `<path d="${p}Z"/>`; };
  return {
    reuse:  sv(hx(24, 24, 9) + hx(24, 8.4, 9) + hx(10.5, 16.2, 9) + hx(37.5, 16.2, 9)),
    cluster:sv(hx(12, 24, 8) + hx(24, 17, 8) + hx(24, 31, 8) + hx(36, 24, 8)),
    sir:    sv('<path d="M6 40 L24 8 L42 40"/><path d="M14 28 H34"/>'),
    sector: sv('<path d="M24 40 L6 12 A24 24 0 0 1 42 12 Z"/>'),
    handoff:sv('<circle cx="14" cy="24" r="8"/><circle cx="34" cy="24" r="8"/><path d="M20 24 H28"/>'),
    erlang: sv('<path d="M6 40 V8"/><path d="M6 40 H44"/><path d="M10 12 C16 34 28 38 44 38"/>'),
    pool:   sv('<rect x="6" y="6" width="36" height="36" rx="3"/><path d="M6 18 H42 M6 30 H42"/>'),
    chain:  sv('<path d="M6 12 H18 M18 12 V24 H30 M30 24 V36 H42"/><circle cx="6" cy="12" r="2"/><circle cx="42" cy="36" r="2"/>'),
    beam:   sv('<path d="M8 40 L24 8 L40 40"/><path d="M24 40 V8"/><path d="M14 40 H34"/>')
  };
})();

/* the glossary entries this chapter introduces */
Object.assign(CONTENT.GLOSS, {
  clN:{ s:'N', d:'Cluster size: the number of cells that use every channel of the system once. $N=i^2+ij+j^2$.', go:'m6-cluster' },
  reuseD:{ s:'D', d:'Reuse distance: the distance between the centres of the nearest co-channel cells. $D/R=\\sqrt{3N}$.', go:'m6-cluster-b' },
  cellR:{ s:'R', d:'Cell radius: the distance from the centre of a hexagonal cell to a vertex.', go:'m6-reuse' },
  sirR:{ s:'\\text{SIR}', d:'Signal-to-interference ratio: the wanted power over the power of the co-channel cells. Noise is left out.', go:'m6-sir' },
  intN:{ s:'i_0', d:'Number of first-tier co-channel cells that interfere: $6$ for an omnidirectional cell, $2$ for $120^\\circ$ sectors.', go:'m6-sector' }
});


window.SCENES_M6 = SC;
})();
