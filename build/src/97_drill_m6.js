/* ==========================================================================
   Practice questions — Module 6.

   Twenty questions in examination form on frequency reuse and the cluster,
   the signal-to-interference ratio with and without sectors, handoff and
   guard channels, trunking with the Erlang B formula, and the coverage and
   capacity of a city plan. Each one is a statement and three or four
   lettered parts, and each worked solution ends in a figure that shows the
   answer. The worked solution is hidden until the reader asks for it.

   The shapes come from the end-of-chapter problems of Goldsmith, Wireless
   Communications (2005), Chapters 15 and 1, with Chapter 2 for the link
   budget, or are new variants of them where the textbook has no matching
   problem (the handoff margin, guard channels and sectors). Every statement
   is written anew and every number set is new; `src` names the problem the
   shape follows and renders only in the full (unpublished) copy. Every number a
   solution states is re-derived by an independent route in
   verify/drills_m6.py.
   ========================================================================== */
(function(){
const P = PLOT, C = P.COL;
const LOG = Math.log10, PI = Math.PI, SQ = Math.sqrt;
const HEX = 3*SQ(3)/2;                       /* area of a hexagon of radius 1 */

/* ---- the models the figures draw from ----------------------------------- */
/* Erlang B by the recursion B(A,C) = A B(A,C-1) / (C + A B(A,C-1)), B(A,0) = 1 */
const erl = (A, c) => { let b = 1; for(let k=1; k<=c; k++) b = A*b/(k + A*b); return b; };
/* the offered traffic that c channels accept at blocking p, by bisection */
const aAt = (p, c) => { let lo = 1e-6, hi = 4*c+20; for(let i=0; i<80; i++){ const m = (lo+hi)/2; if(erl(m, c) > p) hi = m; else lo = m; } return (lo+hi)/2; };
/* the SIR at the cell edge in dB for cluster N, exponent n and i0 interferers */
const sirDb = (N, n, i0) => 10*LOG(Math.pow(3*N, n/2)/(i0||6));
/* free-space path loss in dB at d metres and f hertz */
const fspl = (d, f) => 20*LOG(4*PI*d*f/3e8);

/* ---- figure helpers ------------------------------------------------------
   Every figure below is a function called when its solution is drawn, so it
   takes the palette in force. A legend is a card inside the plot it keys. */
const mdL = l => (typeof RENDER !== 'undefined' ? RENDER.md : window.renderInline)(l);
const legend = (items, at) => `<div class="legend in-plot lg-at-${at||'tr'}">${items.map(([c,l,d])=>
  `<i class="lg-${c}${d==='dot'?' lg-dot':d?' lg-dash':''}">${mdL(l)}</i>`).join('')}</div>`;
const panel = (svg, lg) => `<div style="position:relative">${svg}${lg||''}</div>`;
const SZ = o => Object.assign({w:700, h:300, pad:{l:64,r:26,t:26,b:44}, zeroAxes:false}, o);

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
/* Plain vertical bars: items hold [tick text, value, colour, label]. */
function figBars(items, o){
  const a = oAx(Object.assign({xo:1, xr:[0, items.length], xt:items.map((v, i) => i+0.5), xf:u => items[Math.round(u-0.5)][0]}, o));
  items.forEach(([, v, col, t, inside], i) => { bar(a, 0.2+i, 0.8+i, o.yr[0], v, col, 0.85);
    if(t) a.note(a.X(0.5+i), a.Y(v), t, {tex:true, anchor:'middle', color:C.ink, fs:14, dy:inside || -10}); });
  return a;
}
/* A target drawn as a red dashed line with its label at the left. */
const target = (a, y, t, below) => { a.hline(a.Y(y), {color:C.err, dash:'6 4', opacity:1});
  a.note(a.X(a.o.xr[0]-(a.o.xo||0))+(0), a.Y(y), t, {tex:true, color:C.err, dx:8, dy:below ? 20 : -9}); };
/* A blocking axis: log10 of the probability, with its decades named 10^{k}. */
function logLabels(a, x, ks){ ks.forEach(k => a.note(a.X(x), a.Y(k), '10^{'+k+'}', {tex:true, color:C.muted, anchor:'end', dx:-10, dy:2})); }

/* A distance axis: the figure plots against log10(d), d in metres, and names
   each decade in m or km. */
const dlab = v => { const m = Math.pow(10, v); return m >= 1000 ? P.fmt(m/1000, 3)+' km' : Math.round(m)+' m'; };
const decs = (lo, hi) => { const out = []; for(let k=Math.ceil(lo-1e-9); k<=hi+1e-9; k++) out.push(k); return out; };

/* Path loss against log distance, with the allowed loss as a red line and the
   radius where each line meets it. `lines` hold {f, col, dash}; `marks` hold
   [log10 d, label, anchor]. */
function figLoss(o){
  const a = P.Axes(SZ({h:320, xr:o.xr, yr:o.yr, xlabel:'d', ylabel:'PL\\;(\\text{dB})', ytarget:5,
    xticksOverride:decs(o.xr[0], o.xr[1]), xtickfmt:dlab}));
  o.lines.forEach(l => a.curve(l.f, {color:l.col, width:2.6, dash:l.dash}));
  a.hline(o.h, {color:C.err, dash:'6 4', opacity:1});
  a.note(o.xr[0]+0.04, o.h, o.hLabel, {tex:true, color:C.err, dy:-9});
  (o.marks||[]).forEach(([v, t, an]) => { a.point(v, o.h, {color:C.out}); a.vline(v, {color:C.mid, opacity:1});
    a.note(an === 'end' ? v-0.03 : v+0.03, o.yr[0], t, {tex:true, color:C.mid, anchor:an||'start', dy:-10}); });
  return panel(a.svg(), legend(o.legend, o.lgAt || 'tl'));
}

/* The centres of a hexagonal cell lattice of radius R (km) and the path of a
   co-channel cell: i steps along a row, a turn of 60 degrees, j steps. */
function figLattice(o){
  const R = o.R, s = SQ(3)*R, u = [s, 0], v = [s/2, 1.5*R];
  const end = [o.i*u[0]+o.j*v[0], o.i*u[1]+o.j*v[1]], mid = [o.i*u[0], 0];
  const yr = [-1.25*R, end[1]+1.25*R];
  /* the data area is measured first, so one km is the same length on both axes */
  const t = P.Axes(SZ({h:330, xr:[0, 1], yr, xlabel:'x\\;(\\text{km})', ylabel:'y\\;(\\text{km})'}));
  const xspan = (yr[1]-yr[0])*(t.x1-t.x0)/(t.y0-t.y1), xr = [end[0]/2-xspan/2, end[0]/2+xspan/2];
  const xo = 1-xr[0], yo = 1-yr[0];
  const a = oAx({h:330, xr, yr, xo, yo, xlabel:'x\\;(\\text{km})', ylabel:'y\\;(\\text{km})',
    xt:[-1,0,1,2,3,4,5].filter(v => v > xr[0] && v < xr[1]), yt:[-1,0,1,2,3].filter(v => v > yr[0] && v < yr[1]-0.4)});
  const pl = (pts, o2) => a.poly(pts.map(([x, y]) => [x+xo, y+yo]), o2), pt = (x, y, o2) => a.point(x+xo, y+yo, o2), nt = (x, y, t, o2) => a.note(x+xo, y+yo, t, o2);
  for(let p=-8; p<=12; p++) for(let q=-4; q<=6; q++){
    const cx = p*u[0]+q*v[0], cy = p*u[1]+q*v[1];
    if(cx < xr[0]-R || cx > xr[1]+R || cy < yr[0]-R || cy > yr[1]+R) continue;
    const hx = []; for(let k=0; k<=6; k++){ const g = (90+60*k)*PI/180; hx.push([cx+R*Math.cos(g), cy+R*Math.sin(g)]); }
    /* a hexagon is drawn only when it lies inside the frame and clear of the legend at the top left */
    const px = hx.map(([x, y]) => [a.sx(x+xo), a.sy(y+yo)]);
    if(px.some(([x, y]) => x < a.x0-0.5 || x > a.x1+0.5 || y > a.y0+0.5 || y < a.y1-0.5)) continue;
    if(px.some(([x, y]) => x < a.x0+120 && y < a.y1+110)) continue;
    pl(hx, {color:C.h, width:1.1});
  }
  pl([[0,0], mid, end], {color:C.mid, width:2.8});
  if(o.showD) pl([[0,0], end], {color:C.out, width:2.8, dash:'7 4'});
  pt(0, 0, {color:C.in, r:5}); pt(mid[0], mid[1], {color:C.mid}); pt(end[0], end[1], {color:C.err, r:5});
  nt(s*Math.max(1, Math.floor(o.i/2)), 0, 'i\\sqrt3R', {tex:true, color:C.mid, anchor:'middle', dy:26});
  nt((mid[0]+end[0])/2, end[1]/2, 'j\\sqrt3R', {tex:true, color:C.mid, anchor:'start', dx:14, dy:4});
  if(o.showD) nt(end[0]*0.42, end[1]*0.42, 'D', {tex:true, color:C.out, anchor:'end', dx:-10, dy:-8});
  return panel(a.svg(), legend([['in','first cell'],['err','co-channel cell'],['mid','the moves']].concat(o.showD ? [['out','$D$',1]] : []), 'tl'));
}

/* ======================================================================
   The question types.
   ====================================================================== */
CONTENT.DRILLTYPES.M6 = [
  { k:'reuse', name:'The cluster, the reuse distance and the channels of a cell',
    asks:'A cell radius, a reuse distance, a pair $(i,j)$ or a number of channels is given. Find the cluster size, the reuse distance, the channels of a cell, or the cells and calls of an area before and after a split.',
    method:['The cluster size is $N=i^2+ij+j^2$, and the allowed sizes are $1,3,4,7,9,12,13,\\dots$ The reuse ratio is $D/R=\\sqrt{3N}$.',
            'A cell gets $k=\\lfloor S/N\\rfloor$ of the $S$ channels. A hexagon of radius $R$ has area $\\tfrac{3\\sqrt3}{2}R^2$.',
            'Halving $R$ gives four times the cells and needs $10n\\log_{10}2$ dB less transmit power for the same edge power.'],
    go:'m6-cluster-b' },

  { k:'sir', name:'The SIR at the cell edge and the smallest cluster',
    asks:'A cluster size or a reuse ratio, a path-loss exponent and an SIR target are given, with or without sectors or noise. Find the SIR, the smallest allowed cluster, the channels of a cell or the SINR.',
    method:['With $i_0$ first-tier interferers, $\\text{SIR}=(D/R)^{n}/i_0=(3N)^{n/2}/i_0$, with $i_0=6$, or $i_0=2$ for $120^\\circ$ sectors.',
            'For a target $\\text{SIR}_0$, $N\\ge\\tfrac13(i_0\\,\\text{SIR}_0)^{2/n}$. Take the next allowed size above it.',
            'With noise, $1/\\text{SINR}=1/\\text{SNR}+1/\\text{SIR}$ in linear units. More power raises the SNR only.'],
    go:'m6-sir-n' },

  { k:'handoff', name:'Handoff: the margin, the crossing time and guard channels',
    asks:'Two base stations on a road, a margin, a speed and a cell size, or the traffic of new and handoff calls are given. Find the handoff point, the handoffs per call, or the blocking and dropping with guard channels.',
    method:['With $P_A=P_0-10n\\log_{10}d$ and $P_B=P_0-10n\\log_{10}(D-d)$, the handoff is at $d_h=D\\rho/(1+\\rho)$ with $\\rho=10^{h/(10n)}$.',
            'A car crosses a cell along a diameter in $2R/v$. A call of length $T$ meets $T\\,v/(2R)$ borders.',
            'With $g$ guard channels, $p_k=\\frac{A_n+A_h}{k}p_{k-1}$ up to $C-g$ and $p_k=\\frac{A_h}{k}p_{k-1}$ above it. Normalise the $p_k$.'],
    go:'m6-ho-margin' },

  { k:'erlang', name:'Trunking and the Erlang B formula',
    asks:'The call rate and call length of the users, a number of channels and a blocking target are given. Find the traffic, the channels needed, the users served or the loss from splitting a pool.',
    method:['The traffic of a user is $A_u=\\lambda H$ in erlangs, with $\\lambda$ and $H$ in the same time unit. Traffic of independent users adds.',
            'The blocking of $C$ channels is $B(A,C)$. Use the recursion $B(A,C)=\\frac{A\\,B(A,C-1)}{C+A\\,B(A,C-1)}$ from $B(A,0)=1$, or read the chart.',
            'The carried traffic is $A(1-B)$. Pools that cannot share must each meet the target alone.'],
    go:'m6-ex-channels' },

  { k:'city', name:'The coverage and the capacity of a city plan',
    asks:'A link budget, a path-loss model, a carrier plan and the traffic of a user are given. Find the cell radius, the number of cells, the users of a cell and of the city, or the cell size a target needs.',
    method:['The allowed loss is $PL_{\\max}=P_t+G_t+G_r-P_{\\min}-M$. Solve $PL(d_0)+10n\\log_{10}(R/d_0)=PL_{\\max}$ for $R$.',
            'The cells are the city area over $\\tfrac{3\\sqrt3}{2}R^2$. The channels of a cell come from the carriers, the slots and the cluster.',
            'Erlang B at the blocking target gives the traffic of a cell. Divide by $A_u$, round down, and multiply by the cells.'],
    go:'m6-ex-city' }
];

/* ======================================================================
   The questions.
   ====================================================================== */
CONTENT.DRILL = CONTENT.DRILL.concat([

/* ---- A. The cluster, the reuse distance and the channels of a cell ---- */

{ id:'D6-01', module:'M6', type:'reuse', src:'Goldsmith P15.4',
  stem:'A cellular plan uses hexagonal cells of radius $R=0.8$ km. To keep the interference low, the centres of two co-channel cells must be at least $4$ km apart. The system has $S=840$ channels.',
  parts:['Find the smallest reuse ratio $D/R$ the plan allows and the smallest allowed cluster size $N$.',
         'Give a pair $(i,j)$ for this cluster, and find the reuse distance $D$ it actually gives.',
         'Find the channels of one cell, and the number of channels left unused.'],
  sol:'<b>Given.</b> $R=0.8$ km, co-channel centres at least $4$ km apart, $S=840$ channels, hexagonal cells.<br>'
     +'<b>Find.</b> $D/R$, the smallest allowed $N$, a pair $(i,j)$, the true $D$ and the channels $k$ of a cell.<br>'
     +'<b>Method.</b> The cluster formula ties the reuse distance to the cluster size, $D/R=\\sqrt{3N}$. A bound on $D$ is therefore a bound on $N$. Only the sizes $N=i^2+ij+j^2$ exist.<br>'
     +'<b>Solution — (a).</b> $$\\frac DR\\ge\\frac{4}{0.8}=5$$'
     +'Square $\\sqrt{3N}\\ge5$ and divide by $3$:'
     +'$$\\begin{aligned}3N&\\ge25\\\\N&\\ge8.33\\end{aligned}$$'
     +'The allowed sizes are $1,3,4,7,9,12,\\dots$ The first one above $8.33$ is $N=9$.<br>'
     +'<b>Solution — (b).</b> $(i,j)=(3,0)$ gives $N=9+0+0=9$.'
     +'$$\\begin{aligned}D&=\\sqrt{3N}\\,R\\\\&=\\sqrt{27}\\times0.8\\\\&=5.196\\times0.8\\\\&=4.157\\;\\text{km}\\end{aligned}$$'
     +'This is above the required $4$ km, as it must be.<br>'
     +'<b>Solution — (c).</b> Each cell holds one of nine equal groups, rounded down to a whole channel.'
     +'$$\\begin{aligned}k&=\\left\\lfloor\\frac{840}{9}\\right\\rfloor\\\\&=\\lfloor93.33\\rfloor=93\\end{aligned}$$'
     +'The nine cells use $9\\times93=837$ channels, so $840-837=3$ channels are left unused.<br>'
     +'<b>Check.</b> The cluster is the area of one rhombus of side $D$ over the area of one cell.'
     +'$$\\begin{aligned}N&=\\frac{D^2}{3R^2}=\\frac{4.157^2}{3\\times0.64}\\\\&=\\frac{17.28}{1.92}=9.00\\end{aligned}$$',
  err:'Rounding $N\\ge8.33$ down to $N=7$. Then $D=\\sqrt{21}\\times0.8=3.666$ km, closer than the $4$ km the plan needs.',
  teach:'Close variant of the textbook shape with hexagons, a new radius and a new channel count. Part (b) makes students list the pair $(i,j)$, which a size like $9$ hides.',
  figSol:()=>{ const Ns = [3,4,7,9,12];
    const a = figBars(Ns.map(N => [String(N), SQ(3*N), N === 9 ? C.out : N < 9 ? C.err : C.mid, P.fmt(SQ(3*N), 3), N === 7 ? -36 : 0]),
      {h:300, yr:[0, 8], xlabel:'N', ylabel:'D/R', yt:[0,1,2,3,4,5,6]});
    target(a, 5, 'D/R=5');
    return panel(a.svg(), legend([['out','smallest allowed $N$'],['err','too small']], 'tl')); } },

{ id:'D6-02', module:'M6', type:'reuse', src:'Goldsmith P15.2',
  stem:'A hexagonal layout has cells of radius $R=0.5$ km. The co-channel cell is found by moving $i=3$ cells along a row, turning $60^\\circ$ to the left and moving $j=2$ cells.',
  parts:['Find the cluster size $N$.',
         'Neighbouring centres are $\\sqrt3R$ apart. Use the law of cosines on the two moves to find the reuse distance $D$.',
         'Check your answer to (a) with the area of one cluster, $N=D^2/(3R^2)$, and give $D/R$.'],
  sol:'<b>Given.</b> $R=0.5$ km, $i=3$, $j=2$, a turn of $60^\\circ$ between the moves.<br>'
     +'<b>Find.</b> $N$, $D$ from the geometry, and the check $N=D^2/(3R^2)$.<br>'
     +'<b>Method.</b> The two moves and $D$ form a triangle. The turn of $60^\\circ$ leaves an angle of $120^\\circ$ between the two legs, so the law of cosines gives $D$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}N&=i^2+ij+j^2\\\\&=9+6+4\\\\&=19\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The legs are $i\\sqrt3R$ and $j\\sqrt3R$. Their squares are $3i^2R^2=3\\times9\\times0.25=6.75$ km² and $3j^2R^2=3\\times4\\times0.25=3.00$ km². Use $\\cos120^\\circ=-\\tfrac12$:'
     +'$$\\begin{aligned}D^2&=(i\\sqrt3R)^2+(j\\sqrt3R)^2-2(i\\sqrt3R)(j\\sqrt3R)\\cos120^\\circ\\\\&=6.75+3.00+3ijR^2\\\\&=6.75+3.00+4.50\\\\&=14.25\\;\\text{km}^2\\\\D&=3.775\\;\\text{km}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}\\frac{D^2}{3R^2}&=\\frac{14.25}{3\\times0.25}\\\\&=\\frac{14.25}{0.75}=19\\end{aligned}$$'
     +'This is the $N$ of part (a). The reuse ratio is $D/R=3.775/0.5=7.550$.<br>'
     +'<b>Check.</b> The cluster formula gives the same ratio:'
     +'$$\\begin{aligned}\\frac DR&=\\sqrt{3N}=\\sqrt{57}\\\\&=7.550\\end{aligned}$$',
  err:'Using $\\cos120^\\circ=+\\tfrac12$. Then $D^2=6.75+3.00-4.50=5.25$ km² and $D=2.291$ km, which is the reuse distance of $N=7$, not $19$.',
  teach:'Close variant of the textbook derivation, worked with numbers. The error shows that a sign slip in the cosine turns the formula into $i^2-ij+j^2$.',
  figSol:()=>figLattice({R:0.5, i:3, j:2, showD:true}) },

{ id:'D6-03', module:'M6', type:'reuse', src:'Goldsmith P15.1',
  stem:'A city of $700$ km² is covered by hexagonal cells of radius $R=1.5$ km. Each cell has $50$ channels, so it carries $50$ calls at once. The path-loss exponent is $n=3.5$, and each base station transmits $43$ dBm.',
  parts:['Find the area of one cell, the number of cells and the calls the city carries at once.',
         'Every cell is split into cells of radius $0.75$ km with $50$ channels each. Repeat part (a).',
         'Find the transmit power of a new base station that keeps the received power at its cell edge unchanged.'],
  sol:'<b>Given.</b> City area $700$ km², $R=1.5$ km, then $R/2=0.75$ km, $50$ channels a cell, $n=3.5$, $P_t=43$ dBm.<br>'
     +'<b>Find.</b> $A_{\\text{cell}}$, the cells and the calls before and after the split, and the new $P_t$.<br>'
     +'<b>Method.</b> The number of cells is the city area over the area of one hexagon. Each cell carries the same $50$ calls, so the calls scale with the cells. The edge power fixes the new transmit power.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}A_{\\text{cell}}&=\\tfrac{3\\sqrt3}{2}R^2\\\\&=2.598\\times1.5^2\\\\&=5.846\\;\\text{km}^2\\end{aligned}$$'
     +'The city needs $700/5.846=119.7$ cells, rounded up to $120$. They carry $120\\times50=6000$ calls at once.<br>'
     +'<b>Solution — (b).</b> $$A_{\\text{new}}=2.598\\times0.75^2=1.4614\\;\\text{km}^2$$'
     +'The city now needs $700/1.4614=478.99$ cells, rounded up to $479$. They carry $479\\times50=23\\,950$ calls at once.<br>'
     +'<b>Solution — (c).</b> Keep $P_tKR^{-n}=P_t^{\\prime}K(R/2)^{-n}$, so $P_t/P_t^{\\prime}=2^{n}$.'
     +'$$\\begin{aligned}10\\log_{10}\\frac{P_t}{P_t^{\\prime}}&=10n\\log_{10}2\\\\&=35\\times0.30103\\\\&=10.54\\;\\text{dB}\\\\P_t^{\\prime}&=43-10.54=32.46\\;\\text{dBm}\\end{aligned}$$<br>'
     +'<b>Check.</b> The area of a hexagon goes with $R^2$, so halving $R$ gives $2^2=4$ times the cells. Indeed $479/120=3.99$, the small gap coming from rounding to whole cells.',
  err:'Halving the cell area instead of quartering it. That gives $240$ cells after the split, half the true $479$.',
  teach:'Close variant of the textbook shape, with hexagons and the power drop of the splitting scene. The handoff side of the same problem is D6-10.',
  figSol:()=>{ const a = figBars([['R=1.5 km', 120, C.in, '120'], ['R=0.75 km', 479, C.out, '479']],
      {h:300, yr:[0, 650], xlabel:'\\text{cell radius}', ylabel:'\\text{cells in the city}', yt:[0,100,200,300,400,500]});
    return panel(a.svg(), legend([['in','before the split'],['out','after the split']], 'tl')); } },

{ id:'D6-04', module:'M6', type:'reuse', src:'Goldsmith P1.10, P15.4',
  stem:'An operator holds $15$ MHz in each direction and uses channels of $25$ kHz. The service area is $400$ km², covered by hexagonal cells of radius $R=1.2$ km. Three cluster sizes are compared: $N=4$, $7$ and $12$.',
  parts:['Find the number $S$ of channels in the system.',
         'Find the channels $k$ of one cell for each cluster size.',
         'Find the number of cells in the area and the calls the area carries at once for each cluster size.',
         'By what factor does $N=4$ beat $N=12$, and what does $N=4$ pay for it?'],
  sol:'<b>Given.</b> $15$ MHz, $25$ kHz channels, area $400$ km², $R=1.2$ km, $N=4,7,12$.<br>'
     +'<b>Find.</b> $S$, $k$ for each $N$, the cells and the calls the area carries at once.<br>'
     +'<b>Method.</b> A cluster uses every channel once, so one cell holds $k=\\lfloor S/N\\rfloor$. The cell size is fixed, so the number of cells is the same for every $N$.<br>'
     +'<b>Solution — (a).</b> $$S=\\frac{15\\times10^{6}}{25\\times10^{3}}=600$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}N=4:\\;k&=\\lfloor600/4\\rfloor=150\\\\N=7:\\;k&=\\lfloor600/7\\rfloor\\\\&=\\lfloor85.71\\rfloor=85\\\\N=12:\\;k&=\\lfloor600/12\\rfloor=50\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> One cell covers $2.598\\times1.2^2=3.741$ km². The area needs $400/3.741=106.9$ cells, rounded up to $107$.'
     +'$$\\begin{aligned}N=4:&\\;107\\times150=16\\,050\\\\N=7:&\\;107\\times85=9095\\\\N=12:&\\;107\\times50=5350\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> $16\\,050/5350=3$, the ratio $12/4$ of the cluster sizes. The price is interference: co-channel cells are only $\\sqrt{12}R=3.46R$ apart instead of $6R$.<br>'
     +'<b>Check.</b> With $M$ clusters in the area the calls are $M\\,k\\,N$. For $N=4$, $M=107/4=26.75$ and $26.75\\times150\\times4=16\\,050$.',
  err:'Rounding $85.71$ up to $86$. Seven cells would then need $7\\times86=602$ channels, two more than the $600$ that exist.',
  teach:'Close variant of the channel-count parts of both problems. Part (d) sets up the SIR type, where the small cluster is paid for.',
  figSol:()=>{ const a = figBars([['N=4', 16050, C.out, '16\\,050'], ['N=7', 9095, C.mid, '9095'], ['N=12', 5350, C.in, '5350']],
      {h:300, yr:[0, 19000], xlabel:'\\text{cluster size}', ylabel:'\\text{calls at once}', yt:[0,5000,10000,15000]});
    return a.svg(); } },

/* ---- B. The SIR at the cell edge and the smallest cluster ------------- */

{ id:'D6-05', module:'M6', type:'sir', src:'Goldsmith P15.5',
  stem:'A hexagonal system uses the cluster size $N=9$ and cells of radius $R=1.2$ km. Take the six first-tier co-channel cells at the reuse distance $D$, and leave out noise.',
  parts:['Find $D/R$, $D$ and the SIR at the cell edge, in dB, for path-loss exponents $n=2.5$, $3.5$ and $4.5$.',
         'Find the SIR gain in dB that each extra unit of $n$ brings, and explain where it comes from.',
         'For $n=3$, find the reuse distance that gives an SIR of $18$ dB. Then find the smallest allowed cluster that reaches it, and its $D$.'],
  sol:'<b>Given.</b> $N=9$, $R=1.2$ km, $i_0=6$ interferers, $n=2.5,3.5,4.5$; target $18$ dB at $n=3$ in (c).<br>'
     +'<b>Find.</b> $D/R$, $D$, the SIR for each $n$, the gain per unit of $n$, the $D$ for $18$ dB and the smallest allowed $N$ for it.<br>'
     +'<b>Method.</b> At the cell edge the wanted signal travels $R$ and each interferer $D$. The transmit power cancels, so $\\text{SIR}=(D/R)^{n}/6$. The cluster fixes $D/R=\\sqrt{3N}$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\frac DR&=\\sqrt{3N}=\\sqrt{27}\\\\&=5.196\\\\D&=5.196\\times1.2=6.235\\;\\text{km}\\end{aligned}$$'
     +'With $(D/R)^n=27^{n/2}$, the three exponents give:'
     +'$$\\begin{aligned}n=2.5:&\\;\\frac{27^{1.25}}{6}=\\frac{61.55}{6}=10.26\\;\\to\\;10.11\\;\\text{dB}\\\\n=3.5:&\\;\\frac{27^{1.75}}{6}=\\frac{319.81}{6}=53.30\\;\\to\\;17.27\\;\\text{dB}\\\\n=4.5:&\\;\\frac{27^{2.25}}{6}=\\frac{1661.76}{6}=276.96\\;\\to\\;24.42\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> One more unit of $n$ multiplies the SIR by $D/R=5.196$ once more. In dB that is $10\\log_{10}5.196=7.157$ dB. The interferers are $5.196$ times farther away than the cell edge, so a faster decay weakens them more.<br>'
     +'<b>Solution — (c).</b> The target is $10^{1.8}=63.1$. Solve $(D/R)^3=6\\times63.1$:'
     +'$$\\begin{aligned}\\left(\\frac DR\\right)^3&=378.6\\\\\\frac DR&=378.6^{1/3}=7.234\\\\D&=7.234\\times1.2=8.68\\;\\text{km}\\end{aligned}$$'
     +'This distance belongs to no hexagonal cluster. The cluster must satisfy $\\sqrt{3N}\\ge7.234$:'
     +'$$\\begin{aligned}3N&\\ge7.234^2=52.33\\\\N&\\ge17.44\\end{aligned}$$'
     +'The allowed sizes near it are $16,19,21$. The first one above $17.44$ is $N=19$, from $(i,j)=(3,2)$.'
     +'$$\\begin{aligned}D&=\\sqrt{57}\\times1.2\\\\&=7.550\\times1.2=9.06\\;\\text{km}\\end{aligned}$$<br>'
     +'<b>Check.</b> In dB, $\\text{SIR}=5n\\log_{10}27-10\\log_{10}6$. For $n=4.5$:'
     +'$$\\begin{aligned}\\text{SIR}&=22.5\\times1.43136-7.7815\\\\&=32.2056-7.7815=24.42\\;\\text{dB}\\end{aligned}$$'
     +'This is the value of part (a). With $N=19$ and $n=3$ the SIR clears the target:'
     +'$$\\begin{aligned}\\text{SIR}&=\\frac{57^{1.5}}{6}=\\frac{430.3}{6}\\\\&=71.72\\;\\to\\;18.56\\;\\text{dB}\\end{aligned}$$',
  err:'Leaving out the factor $6$. For $n=2.5$ that gives $10\\log_{10}61.55=17.89$ dB, $7.78$ dB more than the six interferers allow.',
  teach:'Close variant of the textbook comparison of exponents, with one exponent for all paths, hexagonal cells and new exponents. Part (c) inverts the formula, then rounds up to an allowed cluster.',
  figSol:()=>{ const a = oAx({h:300, xr:[2.2, 4.8], yr:[0, 30], xlabel:'n', ylabel:'\\text{SIR}\\;(\\text{dB})', xt:[2.5,3,3.5,4,4.5], yt:[0,5,10,15,20,25]});
    a.curve(x => 10*LOG(Math.pow(27, x/2)/6), {color:C.out, width:2.6});
    [[2.5, '10.11'], [3.5, '17.27'], [4.5, '24.42']].forEach(([n, t]) => { const y = 10*LOG(Math.pow(27, n/2)/6);
      a.point(a.X(n), a.Y(y), {color:C.out}); a.note(a.X(n), a.Y(y), t+'\\;\\text{dB}', {tex:true, color:C.out, anchor:n === 4.5 ? 'end' : 'start', dx:n === 4.5 ? -14 : 12, dy:n === 4.5 ? -14 : 18}); });
    return panel(a.svg(), legend([['out','$N=9$, $i_0=6$']], 'tl')); } },
{ id:'D6-06', module:'M6', type:'sir', src:'Goldsmith P15.6',
  stem:'A digital cellular system needs an SIR of at least $14$ dB at the cell edge. The path-loss exponent is $n=3.5$, and six first-tier co-channel cells interfere. The system has $20$ MHz and each user needs $200$ kHz.',
  parts:['Write the target as a ratio and find the lower bound on the cluster size $N$.',
         'Choose the smallest allowed $N$ and find the SIR it gives in dB.',
         'Find the number of channels in the system and the channels of one cell.'],
  sol:'<b>Given.</b> $\\text{SIR}_0=14$ dB, $n=3.5$, $i_0=6$, $20$ MHz, $200$ kHz a user.<br>'
     +'<b>Find.</b> The bound on $N$, the smallest allowed $N$ and its SIR, $S$ and $k$.<br>'
     +'<b>Method.</b> The SIR grows with $N$, so the target gives a lower bound on $N$. Invert $(3N)^{n/2}/6\\ge\\text{SIR}_0$ by raising both sides to the power $2/n$.<br>'
     +'<b>Solution — (a).</b> $\\text{SIR}_0=10^{1.4}=25.12$, so $6\\,\\text{SIR}_0=150.7$.'
     +'$$\\begin{aligned}(3N)^{1.75}&\\ge150.7\\\\3N&\\ge150.7^{2/3.5}=17.565\\\\N&\\ge5.86\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The allowed sizes are $1,3,4,7,9,\\dots$ The first one above $5.86$ is $N=7$.'
     +'$$\\begin{aligned}\\text{SIR}&=\\frac{21^{1.75}}{6}=\\frac{206.0}{6}\\\\&=34.33\\\\10\\log_{10}34.33&=15.36\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$S=\\frac{20\\times10^{6}}{200\\times10^{3}}=100$$'
     +'$$\\begin{aligned}k&=\\left\\lfloor\\frac{100}{7}\\right\\rfloor\\\\&=\\lfloor14.29\\rfloor=14\\end{aligned}$$<br>'
     +'<b>Check.</b> The next smaller allowed size, $N=4$, gives $12^{1.75}/6=77.369/6=12.89$, which is $11.10$ dB. It fails, so $N=7$ is the smallest that works.',
  err:'Rounding $N\\ge5.86$ to $N=6$. No hexagonal cluster has six cells, because $i^2+ij+j^2$ never equals $6$.',
  teach:'Close variant of the textbook shape, with the SIR target given in dB instead of derived from a bit error rate. Part (c) is the user capacity of the problem.',
  figSol:()=>{ const a = oAx({h:300, xr:[0, 14], yr:[0, 26], xlabel:'N', ylabel:'\\text{SIR}\\;(\\text{dB})', xt:[0,2,4,6,8,10,12,14], yt:[0,5,10,15,20,25]});
    a.curve(x => x < 0.5 ? null : sirDb(x, 3.5), {color:C.mid, width:2.2, dash:'6 4'});
    [1,3,4,7,9,12,13].forEach(N => a.point(a.X(N), a.Y(sirDb(N, 3.5)), {color:N === 7 ? C.out : N < 7 ? C.err : C.mid, r:N === 7 ? 5.5 : 4}));
    target(a, 14, '\\text{SIR}_0=14\\;\\text{dB}', true);
    a.note(a.X(7)+0.2, a.Y(sirDb(7, 3.5)), 'N=7:\\;15.36\\;\\text{dB}', {tex:true, color:C.out, anchor:'end', dx:-12, dy:-10});
    return panel(a.svg(), legend([['mid','$(3N)^{1.75}/6$',1],['out','smallest allowed $N$'],['err','fails']], 'tr')); } },

{ id:'D6-07', module:'M6', type:'sir', src:'Goldsmith P15.5',
  stem:'A system needs $15$ dB at the cell edge with $n=4$ and has $300$ channels. One plan uses omnidirectional cells. The other uses $N=3$ with three $120^\\circ$ sectors at each site, so $i_0=2$.',
  parts:['Find the smallest allowed omnidirectional cluster that meets $15$ dB.',
         'Find the SIR of the sectored $N=3$ plan.',
         'Find the channels of one site in each plan, and the channels of one sector.',
         'By what factor does the sectored plan raise the channels of a site?'],
  sol:'<b>Given.</b> $\\text{SIR}_0=15$ dB, $n=4$, $S=300$; omnidirectional with $i_0=6$, or $N=3$ with $i_0=2$.<br>'
     +'<b>Find.</b> The smallest omnidirectional $N$, the sectored SIR, the channels of a site and of a sector.<br>'
     +'<b>Method.</b> For $n=4$, $(D/R)^4=(3N)^2$, so $\\text{SIR}=(3N)^2/i_0$. A sector antenna hears only the two co-channel cells inside its wedge.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}N=3:&\\;\\tfrac{81}{6}=13.5\\to11.30\\;\\text{dB}\\\\N=4:&\\;\\tfrac{144}{6}=24\\to13.80\\;\\text{dB}\\\\N=7:&\\;\\tfrac{441}{6}=73.5\\to18.66\\;\\text{dB}\\end{aligned}$$'
     +'The smallest omnidirectional cluster that meets $15$ dB is $N=7$.<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\text{SIR}&=\\frac{(3\\times3)^2}{2}=\\frac{81}{2}\\\\&=40.5\\;\\to\\;16.07\\;\\text{dB}\\end{aligned}$$'
     +'This meets $15$ dB with $1.07$ dB to spare.<br>'
     +'<b>Solution — (c).</b> Omnidirectional, $N=7$: a site gets $\\lfloor300/7\\rfloor=\\lfloor42.86\\rfloor=42$ channels. Sectored, $N=3$: a site gets $300/3=100$ channels, and each sector $\\lfloor100/3\\rfloor=33$, so a site uses $99$.<br>'
     +'<b>Solution — (d).</b> $99/42=2.36$. Sectors let the plan move from $N=7$ to $N=3$, so each site holds more than twice the channels.<br>'
     +'<b>Check.</b> The sector gain is $10\\log_{10}(6/2)=4.77$ dB. Added to the omnidirectional $N=3$ value: $11.30+4.77=16.07$ dB, the result of part (b).',
  err:'Taking $i_0=3$ because there are three sectors. Then $81/3=27$, which is $14.31$ dB, and the sectored plan seems to fail.',
  teach:'Creative variant on the textbook SIR shape, with the sector count of the scenes. Part (d) gives the gain before the trunking loss of the Erlang type.',
  figSol:()=>{ const a = figBars([['N=3', 11.30, C.err, '11.30'], ['N=4', 13.80, C.err, '13.80', -34], ['N=7', 18.66, C.out, '18.66'], ['N=3, sectors', 16.07, C.out, '16.07']],
      {h:300, yr:[0, 26], xlabel:'\\text{plan}', ylabel:'\\text{SIR}\\;(\\text{dB})', yt:[0,5,10,15,20]});
    target(a, 15, '15\\;\\text{dB}');
    return panel(a.svg(), legend([['out','meets $15$ dB'],['err','fails']], 'tl')); } },

{ id:'D6-08', module:'M6', type:'sir', src:'Goldsmith P15.6',
  stem:'A city network uses $N=4$ with $n=4$ and six first-tier interferers. At the cell edge the SNR, with noise alone, is $20$ dB.',
  parts:['Find the SIR at the cell edge as a ratio and in dB.',
         'Find the SINR at the cell edge in dB.',
         'Every base station raises its power by $10$ dB. Find the new SINR.',
         'Instead, the plan moves to $N=7$ at the old power. Find the SINR, and say which change helps more.'],
  sol:'<b>Given.</b> $N=4$, $n=4$, $i_0=6$, $\\text{SNR}=20$ dB; then $+10$ dB of power, or $N=7$.<br>'
     +'<b>Find.</b> The SIR, and the SINR in the three cases.<br>'
     +'<b>Method.</b> Noise and interference add as powers, so $1/\\text{SINR}=1/\\text{SNR}+1/\\text{SIR}$ in linear units. Raising every power raises $S$ and $I$ together, so it changes only the SNR.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\text{SIR}&=\\frac{(3\\times4)^2}{6}=\\frac{144}{6}\\\\&=24\\;\\to\\;13.80\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The SNR is $10^{2}=100$, and $1/24=0.04167$.'
     +'$$\\begin{aligned}\\text{SINR}&=\\frac{1}{0.01+0.04167}\\\\&=\\frac{1}{0.05167}=19.35\\\\&\\to\\;12.87\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The SNR becomes $30$ dB, which is $1000$. The SIR stays $24$.'
     +'$$\\text{SINR}=\\frac{1}{0.001+0.04167}=23.44\\;\\to\\;13.70\\;\\text{dB}$$'
     +'Ten times the power buys only $13.70-12.87=0.83$ dB.<br>'
     +'<b>Solution — (d).</b> For $N=7$ the SIR is $441/6=73.5$, and $1/73.5=0.013605$.'
     +'$$\\begin{aligned}\\text{SINR}&=\\frac{1}{0.01+0.013605}\\\\&=\\frac{1}{0.023605}=42.36\\\\&\\to\\;16.27\\;\\text{dB}\\end{aligned}$$'
     +'The larger cluster gains $3.40$ dB, four times the gain of the extra power. The link is interference-limited.<br>'
     +'<b>Check.</b> The SINR can never exceed the SIR. In (c) the SINR of $13.70$ dB sits just under the ceiling of $13.80$ dB, as it should.',
  err:'Taking the SINR equal to the SIR and ignoring the noise. That states $13.80$ dB for part (b), where the link has $12.87$ dB.',
  teach:'Creative variant built on the SINR scene. It shows in one number why power does not fix an interference-limited cell.',
  figSol:()=>{ const a = oAx({h:300, xr:[0, 40], yr:[0, 30], xlabel:'\\text{SNR}\\;(\\text{dB})', ylabel:'\\text{SINR}\\;(\\text{dB})', xt:[0,10,20,30,40], yt:[0,5,10,15,20]});
    const f = (s, sir) => 10*LOG(1/(Math.pow(10, -s/10)+1/sir));
    a.curve(x => f(x, 24), {color:C.err, width:2.6}); a.curve(x => f(x, 73.5), {color:C.out, width:2.6});
    [[20, 24, '12.87'], [30, 24, '13.70'], [20, 73.5, '16.27']].forEach(([s, sir, t]) => { a.point(a.X(s), a.Y(f(s, sir)), {color:sir === 24 ? C.err : C.out});
      a.note(a.X(s), a.Y(f(s, sir)), t, {tex:true, color:sir === 24 ? C.err : C.out, anchor:'middle', dy:sir === 24 ? 22 : -12}); });
    return panel(a.svg(), legend([['err','$N=4$, SIR $13.80$ dB'],['out','$N=7$, SIR $18.66$ dB']], 'tl')); } },

/* ---- C. Handoff: the margin, the crossing time and guard channels ------ */

{ id:'D6-09', module:'M6', type:'handoff', src:'Goldsmith P15.1',
  stem:'Base stations A and B stand $D=1500$ m apart on a straight road. Both received powers follow $P_0-10n\\log_{10}(\\text{distance})$ with $n=3$, the same $P_0$, and no shadowing. The handoff margin is $h=4$ dB.',
  parts:['A car drives from A toward B. Find the position $d_h$, measured from A, where the call moves to B.',
         'A car drives from B toward A. Find where its call moves to A.',
         'Find the distance between the two handoff points, and say what it prevents.'],
  sol:'<b>Given.</b> $D=1500$ m, $n=3$, $h=4$ dB, equal $P_0$, no shadowing.<br>'
     +'<b>Find.</b> $d_h$ in each direction and the gap between them.<br>'
     +'<b>Method.</b> The call moves when the new station is stronger by $h$. In the difference of the two powers $P_0$ cancels, so only the ratio of the two distances is left.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}P_B-P_A&=10n\\log_{10}\\frac{d}{D-d}=h\\\\\\frac{d}{D-d}&=\\rho=10^{4/30}\\\\&=1.3594\\end{aligned}$$'
     +'Solve $d=\\rho(D-d)$ for $d$:'
     +'$$\\begin{aligned}d_h&=\\frac{D\\rho}{1+\\rho}\\\\&=\\frac{1500\\times1.3594}{2.3594}=864\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> Now A must be stronger by $h$, so $(D-d)/d=\\rho$.'
     +'$$\\begin{aligned}d&=\\frac{D}{1+\\rho}\\\\&=\\frac{1500}{2.3594}=636\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The gap is $864-636=228$ m. A car that stops anywhere in it cannot trigger a handoff in either direction, so the call does not bounce between A and B.<br>'
     +'<b>Check.</b> At $d=864$ m the distance to B is $1500-864=636$ m, the handoff point of part (b).'
     +'$$\\begin{aligned}P_B-P_A&=30\\log_{10}\\frac{864}{636}\\\\&=30\\times0.1331=3.99\\;\\text{dB}\\end{aligned}$$'
     +'This is the margin of $4$ dB.',
  err:'Handing off at the midpoint, $750$ m, in both directions. With no margin the two thresholds coincide, and any small fade sends the call back.',
  teach:'Creative variant: the textbook has no margin problem, so the shape follows the handoff scenes with new numbers. Problem 15.1 is the nearest textbook problem on handoff.',
  figSol:()=>{ const f = d => 30*LOG(d/(1500-d));
    const a = oAx({h:300, xr:[0, 1500], yr:[-14, 14], yo:20, xlabel:'d\\;(\\text{m})', ylabel:'P_B-P_A\\;(\\text{dB})', xt:[0,300,600,900,1200,1500], yt:[-10,-5,0,5]});
    a.curve(x => (x < 30 || x > 1470) ? null : a.Y(f(x)), {color:C.mid, width:2.6});
    a.hline(a.Y(4), {color:C.err, dash:'6 4', opacity:1}); a.hline(a.Y(-4), {color:C.in, dash:'6 4', opacity:1});
    a.point(864, a.Y(4), {color:C.err}); a.point(636, a.Y(-4), {color:C.in});
    a.note(864, a.Y(4), '864\\;\\text{m}', {tex:true, color:C.err, anchor:'end', dx:-10, dy:-10});
    a.note(636, a.Y(-4), '636\\;\\text{m}', {tex:true, color:C.in, anchor:'start', dx:10, dy:20});
    return panel(a.svg(), legend([['mid','$P_B-P_A$'],['err','to B at $+4$ dB',1],['in','to A at $-4$ dB',1]], 'tl')); } },

{ id:'D6-10', module:'M6', type:'handoff', src:'Goldsmith P15.1',
  stem:'A car drives at $72$ km/h straight through the centres of hexagonal cells. One network uses macrocells of radius $2$ km, another uses microcells of radius $250$ m. A call lasts $150$ s on average. Take the path through each cell as a diameter, $2R$ long.',
  parts:['Find the speed in m/s and the time the car needs to cross one cell of each kind.',
         'Find the handoffs per hour of driving in each network.',
         'Find the handoffs during one average call in each network.',
         'Find the cell radius at which an average call meets $10$ handoffs.'],
  sol:'<b>Given.</b> $v=72$ km/h, $R=2$ km and $R=250$ m, call length $T=150$ s, each crossing a diameter $2R$ long.<br>'
     +'<b>Find.</b> $v$ in m/s, the crossing times, the handoffs per hour and per call, and $R$ for $10$ handoffs a call.<br>'
     +'<b>Method.</b> The question takes each crossing as a diameter, $2R$ long, so the crossing time is $2R/v$. One handoff happens at each cell border.<br>'
     +'<b>Solution — (a).</b> $v=72/3.6=20$ m/s.'
     +'$$\\begin{aligned}\\text{macro}:\\;t&=\\frac{2R}{v}=\\frac{4000}{20}\\\\&=200\\;\\text{s}\\\\\\text{micro}:\\;t&=\\frac{500}{20}=25\\;\\text{s}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $3600/200=18$ handoffs an hour in the macrocells, and $3600/25=144$ in the microcells.<br>'
     +'<b>Solution — (c).</b> $150/200=0.75$ handoffs a call in the macrocells, and $150/25=6$ in the microcells.<br>'
     +'<b>Solution — (d).</b> Ten borders in $150$ s means one border every $15$ s, so $2R=20\\times15=300$ m and $R=150$ m.<br>'
     +'<b>Check.</b> The handoffs a call are $Tv/(2R)$, which goes with $1/R$. The radius ratio $2000/250=8$ matches $6/0.75=8$.',
  err:'Taking the radius $R$ as the distance across a cell. That halves every crossing time and gives $1.5$ handoffs a call in the macrocells instead of $0.75$.',
  teach:'Close variant of the textbook shape with hexagons and a call length. The diameter $2R$ follows the handoff scene; a straight road through neighbouring centres crosses only $\\sqrt3R$ of each cell.',
  figSol:()=>{ const g = v => 150*20/(2*Math.pow(10, v));
    const a = P.Axes(SZ({h:300, xr:[2, 3.5], yr:[0, 22], xlabel:'R', ylabel:'\\text{handoffs a call}', ystep:5,
      xticksOverride:[2, LOG(250), 3, LOG(2000)], xtickfmt:v => dlab(v)}));
    a.curve(g, {color:C.mid, width:2.6});
    [[LOG(2000), 0.75, '0.75'], [LOG(250), 6, '6'], [LOG(150), 10, '10']].forEach(([x, y, t]) => { a.point(x, y, {color:C.out});
      a.note(x, y, t, {tex:true, color:C.out, anchor:'start', dx:10, dy:-8}); });
    return panel(a.svg(), legend([['mid','$Tv/(2R)$ at $20$ m/s']], 'tr')); } },

{ id:'D6-11', module:'M6', type:'handoff', src:'Goldsmith P1.10',
  stem:'A cell has $C=6$ channels and keeps $g=1$ of them for handoff calls only. New calls offer $A_n=2$ E and handoff calls $A_h=0.5$ E. Arrivals are Poisson, and refused calls are lost. Holding times are independent and exponential, with the same mean for both kinds of call.',
  parts:['Write the balance equation between state $k-1$ and state $k$, the number of busy channels, for every $k$ from $1$ to $6$.',
         'Take $q_0=1$ and find the unnormalised values $q_1,\\dots,q_6$ and their sum.',
         'Find the probability that a new call is blocked and that a handoff call is dropped.',
         'Find the blocking of the same cell without a guard channel, and compare.'],
  sol:'<b>Given.</b> $C=6$, $g=1$, $A_n=2$ E, $A_h=0.5$ E, blocked calls cleared.<br>'
     +'<b>Find.</b> The balance equations, the $q_k$, $P_{\\text{new}}$, $P_{\\text{drop}}$ and the blocking without a guard channel.<br>'
     +'<b>Method.</b> Both kinds of call share one mean holding time, so the number of busy channels alone is a birth-death chain. New calls enter only while $k<C-g=5$; handoff calls enter while $k<6$. Up-flow equals down-flow across each step.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}p_k&=\\frac{A_n+A_h}{k}\\,p_{k-1}=\\frac{2.5}{k}\\,p_{k-1},&&k\\le5\\\\p_6&=\\frac{A_h}{6}\\,p_5=\\frac{0.5}{6}\\,p_5\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}q_1&=2.5,\\quad q_2=3.125,\\quad q_3=2.6042\\\\q_4&=1.6276,\\quad q_5=0.8138\\\\q_6&=0.8138\\times0.5/6=0.0678\\end{aligned}$$'
     +'$$\\sum_{k=0}^{6}q_k=1+2.5+3.125+2.6042+1.6276+0.8138+0.0678=11.7384$$<br>'
     +'<b>Solution — (c).</b> A new call is refused in states $5$ and $6$, a handoff call only in state $6$.'
     +'$$\\begin{aligned}P_{\\text{new}}&=\\frac{q_5+q_6}{11.7384}\\\\&=\\frac{0.8816}{11.7384}=0.0751\\\\P_{\\text{drop}}&=\\frac{q_6}{11.7384}\\\\&=\\frac{0.0678}{11.7384}=0.00578\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> Without a guard channel the chain is the Erlang B chain for $A=2.5$ E. Then $q_6=2.5^6/6!=0.3391$ and the sum is $11.6706+0.3391=12.0097$.'
     +'$$B(2.5,6)=\\frac{0.3391}{12.0097}=0.0282$$'
     +'The guard channel cuts dropping from $2.82\\%$ to $0.578\\%$, and raises new-call blocking from $2.82\\%$ to $7.51\\%$.<br>'
     +'<b>Check.</b> The carried traffic is the mean number of busy channels, $\\sum k\\,p_k$ with $p_k=q_k/11.7384$. Evaluate it term by term:'
     +'$$\\begin{aligned}\\sum_{k=1}^{6}k\\,q_k&=2.5+6.25+7.8126\\\\&\\quad+6.5104+4.069+0.4068\\\\&=27.5488\\\\\\sum_{k=1}^{6}k\\,p_k&=\\frac{27.5488}{11.7384}=2.3469\\;\\text{E}\\end{aligned}$$'
     +'The accepted calls must give the same value:'
     +'$$\\begin{aligned}A_n(1-P_{\\text{new}})&=2\\times0.9249=1.8498\\\\A_h(1-P_{\\text{drop}})&=0.5\\times0.99422=0.4971\\\\1.8498+0.4971&=2.3469\\;\\text{E}\\end{aligned}$$',
  err:'Counting only the full state for new calls, $P_{\\text{new}}=p_6$. That reports $0.578\\%$ instead of $7.51\\%$, because new calls are also refused in state $5$.',
  teach:'Creative variant of the guard-channel scenes with the Erlang model of the textbook problem. The check uses the carried traffic, which the chain must conserve.',
  figSol:()=>{ const q = [1, 2.5, 3.125, 2.6042, 1.6276, 0.8138, 0.0678], s = 11.7384;
    const a = oAx({h:300, xr:[-0.6, 6.6], yr:[0, 0.33], xo:1, xlabel:'k', ylabel:'p_k', xt:[0,1,2,3,4,5,6], yt:[0,0.1,0.2,0.3]});
    q.forEach((v, k) => bar(a, k-0.3, k+0.3, 0, v/s, k >= 5 ? C.err : C.out, 0.85));
    a.note(a.X(5), a.Y(q[5]/s), '0.069', {tex:true, color:C.err, anchor:'middle', dy:-10});
    a.note(a.X(6), a.Y(q[6]/s), '0.006', {tex:true, color:C.err, anchor:'middle', dy:-10});
    return panel(a.svg(), legend([['err','new calls refused'],['out','new calls accepted']], 'tr')); } },

{ id:'D6-12', module:'M6', type:'handoff', src:'Goldsmith P15.1',
  stem:'Base stations A and B stand $D=1800$ m apart on a road. Each gives $P_0-35\\log_{10}(\\text{distance in m})$ dBm with $P_0=16$ dBm. A call is lost when its serving power falls below $-91$ dBm.',
  parts:['Find the power from A at the midpoint of the road.',
         'Find the farthest point from A at which the call on A survives.',
         'Find the largest handoff margin $h$ that hands the call to B at or before that point.',
         'With $h=6$ dB, find the handoff point and the power from A there.'],
  sol:'<b>Given.</b> $D=1800$ m, $n=3.5$, $P_0=16$ dBm, drop level $-91$ dBm.<br>'
     +'<b>Find.</b> $P_A(900\\;\\text{m})$, the farthest point $d_{\\max}$, the largest margin $h_{\\max}$, and $d_h$ for $h=6$ dB.<br>'
     +'<b>Method.</b> A margin delays the handoff toward B. It must not delay it past the point where A becomes too weak, so $d_h\\le d_{\\max}$ bounds $h$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}P_A(900)&=16-35\\log_{10}900\\\\&=16-103.40=-87.40\\;\\text{dBm}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}16-35\\log_{10}d&=-91\\\\\\log_{10}d&=\\frac{107}{35}=3.05714\\\\d_{\\max}&=10^{3.05714}=1140.6\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The handoff happens where $35\\log_{10}\\frac{d}{D-d}=h$. Put $d=d_{\\max}$:'
     +'$$\\begin{aligned}\\frac{d_{\\max}}{D-d_{\\max}}&=\\frac{1140.6}{659.4}=1.730\\\\h_{\\max}&=35\\log_{10}1.730\\\\&=35\\times0.2380=8.33\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> $\\rho=10^{6/35}=1.4840$.'
     +'$$\\begin{aligned}d_h&=\\frac{1800\\times1.4840}{2.4840}=1075.4\\;\\text{m}\\\\P_A(d_h)&=16-35\\log_{10}1075.4\\\\&=16-106.10=-90.10\\;\\text{dBm}\\end{aligned}$$'
     +'The call moves $0.90$ dB above the drop level.<br>'
     +'<b>Check.</b> $6$ dB is below $h_{\\max}=8.33$ dB, so the handoff point $1075.4$ m lies inside $1140.6$ m, as part (d) found.',
  err:'Taking a larger margin as always safer. With $h=10$ dB the handoff moves to $1185.8$ m, where A gives $-91.59$ dBm, so the call drops first.',
  teach:'Creative variant: the textbook has no margin problem. It shows the upper limit on the margin, the side the ping-pong scene leaves out.',
  figSol:()=>{ const pa = v => 16-35*LOG(v), pb = v => 16-35*LOG(1800-v);
    const a = P.Axes(SZ({h:320, xr:[0, 1800], yr:[-112, -40], xlabel:'d\\;(\\text{m})', ylabel:'P\\;(\\text{dBm})', xticksOverride:[0,300,600,900,1200,1500,1800], ystep:10}));
    a.curve(x => x < 100 ? null : pa(x), {color:C.in, width:2.6}); a.curve(x => x > 1700 ? null : pb(x), {color:C.out, width:2.6});
    a.hline(-91, {color:C.err, dash:'6 4', opacity:1}); a.note(1790, -91, '-91\\;\\text{dBm}', {tex:true, color:C.err, anchor:'end', dy:-9});
    a.vline(1140.6, {color:C.mid, opacity:1}); a.vline(1075.4, {color:C.mid, opacity:1});
    a.point(1140.6, -91, {color:C.err}); a.point(1075.4, pa(1075.4), {color:C.mid});
    a.note(1150, -110, 'd_{\\max}', {tex:true, color:C.mid, anchor:'start', dy:-4});
    a.note(1065, -110, 'd_h', {tex:true, color:C.mid, anchor:'end', dy:-4});
    return panel(a.svg(), legend([['in','$P_A$'],['out','$P_B$']], 'tr')); } },

/* ---- D. Trunking and the Erlang B formula ----------------------------- */

{ id:'D6-13', module:'M6', type:'erlang', src:'Goldsmith P1.10',
  stem:'A small office has $60$ phones on one wireless base station. In the busy hour each phone places $1$ call of $3$ minutes on average. Calls that find no free channel are lost.',
  parts:['Find the traffic $A_u$ of one phone and the offered traffic $A$ of the office.',
         'Use the Erlang B recursion to find the smallest number of channels $C$ that blocks at most $1\\%$ of the calls.',
         'Find the carried and the blocked traffic with that $C$.',
         'Find the blocking if the station had only as many channels as the mean traffic, $C=3$.'],
  sol:'<b>Given.</b> $60$ phones, $\\lambda=1$ call an hour, $H=3$ min, target $B\\le0.01$.<br>'
     +'<b>Find.</b> $A_u$, $A$, the smallest $C$, the carried and blocked traffic, and $B(3,3)$.<br>'
     +'<b>Method.</b> Traffic is call rate times holding time. The blocking falls as $C$ grows, so step the recursion up from $B(A,0)=1$ until it drops below $1\\%$.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}A_u&=\\lambda H=1\\times\\frac{3}{60}\\\\&=0.05\\;\\text{E}\\\\A&=60\\times0.05=3\\;\\text{E}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> With $A=3$, $B(3,C)=3B(3,C-1)/(C+3B(3,C-1))$:'
     +'$$\\begin{aligned}B(3,1)&=3/(1+3)=0.75\\\\B(3,2)&=2.25/4.25=0.52941\\\\B(3,3)&=1.58823/4.58823=0.3462\\\\B(3,4)&=1.0386/5.0386=0.2061\\\\B(3,5)&=0.6183/5.6183=0.1101\\\\B(3,6)&=0.3303/6.3303=0.0522\\\\B(3,7)&=0.1566/7.1566=0.0219\\\\B(3,8)&=0.0657/8.0657=0.0081\\end{aligned}$$'
     +'Seven channels still block $2.19\\%$. The smallest number that meets $1\\%$ is $C=8$.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}A_{\\text{carried}}&=3\\times(1-0.0081)=2.98\\;\\text{E}\\\\A_{\\text{blocked}}&=3\\times0.0081=0.024\\;\\text{E}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> From the recursion, $B(3,3)=0.3462$: about one call in three is lost.<br>'
     +'<b>Check.</b> The closed form is $B(3,8)=\\dfrac{3^8/8!}{\\sum_{j=0}^{8}3^j/j!}$. Evaluate the sum term by term:'
     +'$$\\begin{aligned}\\sum_{j=0}^{8}\\frac{3^j}{j!}&=1+3+4.5+4.5+3.375+2.025\\\\&\\quad+1.0125+0.43393+0.16272\\\\&=20.00915\\\\B(3,8)&=\\frac{0.16272}{20.00915}=0.0081\\end{aligned}$$'
     +'This is the value of the recursion.',
  err:'Taking $C$ equal to the mean traffic, $3$ channels. The blocking is then $34.6\\%$, not $1\\%$, because the busy count often exceeds its mean.',
  teach:'Close variant of the blocking part of the textbook problem. It has a new call pattern, a $1\\%$ target and a load small enough for the recursion by hand.',
  figSol:()=>{ const a = oAx({h:300, xr:[0.4, 9.6], yr:[-3, 0], yo:4, xlabel:'C', ylabel:'B(3,C)', xt:[1,2,3,4,5,6,7,8,9], yt:[-3,-2,-1,0], yf:() => ''});
    logLabels(a, 0.4, [-3,-2,-1]);
    for(let c=1; c<=9; c++) bar(a, c-0.3, c+0.3, -3, LOG(erl(3, c)), erl(3, c) > 0.01 ? C.err : C.out, 0.85);
    a.hline(a.Y(-2), {color:C.err, dash:'6 4', opacity:1});
    a.note(a.X(9.5), a.Y(-2), '1\\%', {tex:true, color:C.err, anchor:'end', dy:-9});
    a.note(a.X(8), a.Y(-2), 'C=8', {tex:true, color:C.out, anchor:'middle', dy:-9});
    return panel(a.svg(), legend([['err','above $1\\%$'],['out','at or below $1\\%$']], 'tr')); } },
{ id:'D6-14', module:'M6', type:'erlang', src:'Goldsmith P1.10',
  stem:'A cell has $C=15$ channels. In the busy hour each user places $0.8$ calls of $3$ minutes on average. The Erlang B chart below gives the offered traffic of $15$ channels: $8.11$ E at $1\\%$ blocking and $9.01$ E at $2\\%$.',
  parts:['Find the traffic $A_u$ of one user.',
         'Find the number of users the cell serves at $1\\%$ blocking.',
         'Repeat part (b) at $2\\%$ blocking, and find the extra users the looser target allows.',
         'Find the carried traffic per channel at $1\\%$ blocking.'],
  figure:()=>{ const a = oAx({h:320, xr:[2, 16], yr:[-3, 0], yo:4, xlabel:'A\\;(\\text{E})', ylabel:'B(A,C)', xt:[2,4,6,8,10,12,14,16], yt:[-3,-2,-1,0], yf:() => ''});
    logLabels(a, 2, [-3,-2,-1]);
    [[10, C.in], [15, C.mid], [20, C.h]].forEach(([c, col]) => a.curve(x => a.Y(LOG(erl(x, c))), {color:col, width:2.4}));
    a.hline(a.Y(-2), {color:C.err, dash:'6 4', opacity:1}); a.hline(a.Y(LOG(0.02)), {color:C.err, dash:'3 4', opacity:1});
    a.note(a.X(2), a.Y(-2), '1\\%', {tex:true, color:C.err, dx:8, dy:20}); a.note(a.X(2), a.Y(LOG(0.02)), '2\\%', {tex:true, color:C.err, dx:8, dy:-9});
    return panel(a.svg(), legend([['in','$C=10$'],['mid','$C=15$'],['h','$C=20$']], 'tl')); },
  sol:'<b>Given.</b> $C=15$, $\\lambda=0.8$ calls an hour, $H=3$ min; $A=8.11$ E at $1\\%$ and $9.01$ E at $2\\%$.<br>'
     +'<b>Find.</b> $A_u$, the users at $1\\%$ and $2\\%$, and the carried traffic per channel.<br>'
     +'<b>Method.</b> The chart turns the channels and the target into the offered traffic of the cell. Independent users add, so the users are the cell traffic over $A_u$, rounded down.<br>'
     +'<b>Solution — (a).</b> $$A_u=0.8\\times\\frac{3}{60}=0.04\\;\\text{E}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}U&=\\left\\lfloor\\frac{8.11}{0.04}\\right\\rfloor\\\\&=\\lfloor202.75\\rfloor=202\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}U&=\\left\\lfloor\\frac{9.01}{0.04}\\right\\rfloor\\\\&=\\lfloor225.25\\rfloor=225\\end{aligned}$$'
     +'The looser target admits $225-202=23$ more users, about $11\\%$ more.<br>'
     +'<b>Solution — (d).</b> At $1\\%$ blocking $99\\%$ of the offered traffic is carried.'
     +'$$\\begin{aligned}\\eta&=\\frac{8.11\\times0.99}{15}\\\\&=\\frac{8.029}{15}=0.535\\end{aligned}$$'
     +'Each channel is busy a little more than half the time.<br>'
     +'<b>Check.</b> $202$ users offer $202\\times0.04=8.08$ E, just below $8.11$ E, so they stay within $1\\%$. One more user would offer $8.12$ E, just above it.',
  err:'Dividing the channels by $A_u$: $15/0.04=375$ users. That books every channel busy all the time, and the blocking would far exceed $1\\%$.',
  teach:'Close variant of the subscriber count of the textbook problem. The chart is given as a figure so that students read it before using the values.',
  figSol:()=>{ const a = oAx({h:320, xr:[4, 14], yr:[-3, 0], yo:4, xlabel:'A\\;(\\text{E})', ylabel:'B(A,15)', xt:[4,6,8,10,12,14], yt:[-3,-2,-1,0], yf:() => ''});
    logLabels(a, 4, [-3,-2,-1]);
    a.curve(x => a.Y(LOG(erl(x, 15))), {color:C.mid, width:2.6});
    [[8.11, 0.01, '8.11\\;\\text{E}'], [9.01, 0.02, '9.01\\;\\text{E}']].forEach(([x, p, t]) => { a.hline(a.Y(LOG(p)), {color:C.err, dash:'6 4', opacity:1});
      a.note(a.X(4), a.Y(LOG(p)), p > 0.015 ? '2\\%' : '1\\%', {tex:true, color:C.err, dx:8, dy:p > 0.015 ? -9 : 20});
      a.point(a.X(x), a.Y(LOG(p)), {color:C.out}); a.note(a.X(x), a.Y(LOG(p)), t, p > 0.015 ? {tex:true, color:C.out, anchor:'end', dx:-10, dy:-10} : {tex:true, color:C.out, anchor:'start', dx:10, dy:20}); });
    return panel(a.svg(), legend([['mid','$C=15$ channels']], 'tl')); } },

{ id:'D6-15', module:'M6', type:'erlang', src:'Goldsmith P1.10',
  stem:'A site has $24$ channels and a blocking target of $2\\%$. It is run as one pool, as two sectors of $12$ channels, or as three sectors of $8$, with no sharing between sectors. Erlang B tables give, at $2\\%$, $16.63$ E for $24$ channels, $6.615$ E for $12$ and $3.627$ E for $8$.',
  parts:['Find the offered traffic the site accepts in each of the three designs.',
         'Find the share of the single-pool traffic lost by each sectored design.',
         'Find the carried traffic per channel in each design.'],
  sol:'<b>Given.</b> $24$ channels, target $2\\%$; $A_{2\\%}(24)=16.63$, $A_{2\\%}(12)=6.615$, $A_{2\\%}(8)=3.627$ E.<br>'
     +'<b>Find.</b> The accepted traffic, the loss against one pool and the carried traffic per channel.<br>'
     +'<b>Method.</b> Sectors that cannot share channels must each meet the target alone. So the site accepts the sum of what each sector accepts.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\text{one pool}:&\\;16.63\\;\\text{E}\\\\\\text{two sectors}:&\\;2\\times6.615=13.23\\;\\text{E}\\\\\\text{three sectors}:&\\;3\\times3.627=10.88\\;\\text{E}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}\\text{two}:&\\;1-\\frac{13.23}{16.63}=0.20\\\\\\text{three}:&\\;1-\\frac{10.88}{16.63}=0.346\\end{aligned}$$'
     +'Two sectors lose $20\\%$ and three sectors lose $34.6\\%$ of the traffic.<br>'
     +'<b>Solution — (c).</b> The carried share is $0.98$ in every design.'
     +'$$\\begin{aligned}\\text{one pool}:&\\;16.63\\times0.98/24=0.679\\\\\\text{two sectors}:&\\;13.23\\times0.98/24=0.540\\\\\\text{three sectors}:&\\;10.88\\times0.98/24=0.444\\end{aligned}$$<br>'
     +'<b>Check.</b> Offer the two-sector traffic, $13.23$ E, to the single pool of $24$ channels. Erlang B gives $B(13.23,24)=0.0024$, far below $2\\%$: one pool wastes fewer spare channels.',
  err:'Splitting the single-pool traffic equally, $16.63/2=8.32$ E for each sector of $12$ channels. Each sector would then block $B(8.32,12)=6.1\\%$, not $2\\%$.',
  teach:'Creative variant built on the Erlang model of the textbook problem. It prices the sectors of D6-07 in traffic, with two and three sectors side by side.',
  figSol:()=>{ const a = figBars([['one pool', 16.63, C.out, '16.63'], ['2 x 12', 13.23, C.mid, '13.23'], ['3 x 8', 10.88, C.err, '10.88']],
      {h:300, yr:[0, 20], xlabel:'\\text{design}', ylabel:'A_{2\\%}\\;(\\text{E})', yt:[0,5,10,15,20]});
    return a.svg(); } },

{ id:'D6-16', module:'M6', type:'erlang', src:'Goldsmith P1.10',
  stem:'A rural cell has $C=10$ channels and a blocking target of $2\\%$. Each user offers $0.03$ E in the busy hour. The Erlang B table gives $5.084$ E for $10$ channels at $2\\%$, and $5.842$ E for $11$ channels.',
  parts:['Find the users the cell serves with $10$ channels.',
         'An eleventh channel is added. Find the users the cell now serves and the users gained.',
         'Keep the offered traffic at $5.084$ E and add the eleventh channel. Find the new blocking with one step of the recursion.'],
  sol:'<b>Given.</b> $C=10$ and $11$, target $2\\%$, $A_u=0.03$ E; $A_{2\\%}(10)=5.084$ E, $A_{2\\%}(11)=5.842$ E.<br>'
     +'<b>Find.</b> The users with $10$ and $11$ channels, the gain, and $B(5.084,11)$.<br>'
     +'<b>Method.</b> The table gives the traffic each pool accepts at the target. The recursion adds one channel to a known blocking, which is the case of part (c).<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}U_{10}&=\\left\\lfloor\\frac{5.084}{0.03}\\right\\rfloor\\\\&=\\lfloor169.47\\rfloor=169\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}U_{11}&=\\left\\lfloor\\frac{5.842}{0.03}\\right\\rfloor\\\\&=\\lfloor194.73\\rfloor=194\\end{aligned}$$'
     +'The eleventh channel adds $194-169=25$ users, $14.8\\%$ more users for $10\\%$ more channels.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}B(5.084,11)&=\\frac{5.084\\times0.02}{11+5.084\\times0.02}\\\\&=\\frac{0.1017}{11.1017}\\\\&=0.0092\\end{aligned}$$'
     +'The same offered traffic now sees $0.92\\%$ blocking instead of $2\\%$.<br>'
     +'<b>Check.</b> The users grow faster than the channels because a larger pool needs a smaller share of spare channels. The carried traffic per channel rises from $5.084\\times0.98/10=0.498$ to $5.842\\times0.98/11=0.520$.',
  err:'Scaling the users with the channels, $169\\times11/10=186$. Erlang B grows faster than that, so the true number is $194$.',
  teach:'Close variant of the capacity part of the textbook problem. Part (c) is the only place the recursion is used on a non-integer traffic.',
  figSol:()=>{ const Cs = [8,9,10,11,12,13];
    const a = figBars(Cs.map(c => { const u = Math.floor(aAt(0.02, c)/0.03 + 1e-9); return [String(c), u, (c === 10 || c === 11) ? C.out : C.mid, String(u)]; }),
      {h:300, yr:[0, 300], xlabel:'C', ylabel:'\\text{users at }2\\%', yt:[0,50,100,150,200,250,300]});
    return panel(a.svg(), legend([['out','the two cases'],['mid','other pool sizes']], 'tl')); } },

/* ---- E. The coverage and the capacity of a city plan ----------------- */

{ id:'D6-17', module:'M6', type:'city', src:'Goldsmith P2.19, P1.10',
  stem:'A $2.6$ GHz base station transmits $P_t=43$ dBm with $G_t=17$ dB. The phone has $G_r=0$ dB and a sensitivity of $-101$ dBm. The plan keeps a margin $M=24$ dB for shadowing and buildings. The path loss is free space up to $d_0=100$ m, then follows $n=3.8$.',
  parts:['Find the largest path loss $PL_{\\max}$ the link tolerates.',
         'Find the loss at $d_0$ and the cell radius $R$.',
         'Find the area of one hexagonal cell and the cells needed for a region of $2400$ km².'],
  sol:'<b>Given.</b> $f=2.6$ GHz, $P_t=43$ dBm, $G_t=17$ dB, $G_r=0$ dB, $P_{\\min}=-101$ dBm, $M=24$ dB, $d_0=100$ m, $n=3.8$, area $2400$ km².<br>'
     +'<b>Find.</b> $PL_{\\max}$, $PL(d_0)$, $R$, $A_{\\text{cell}}$ and the number of cells.<br>'
     +'<b>Method.</b> The cell reaches as far as the mean power stays a margin above the sensitivity. The budget gives the allowed loss, and the log-distance model turns it into a radius.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}PL_{\\max}&=P_t+G_t+G_r-P_{\\min}-M\\\\&=43+17+0+101-24\\\\&=137\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$PL(d_0)=20\\log_{10}\\frac{4\\pi\\times100\\times2.6\\times10^{9}}{3\\times10^{8}}=80.74\\;\\text{dB}$$'
     +'$$\\begin{aligned}80.74+38\\log_{10}\\frac{R}{100}&=137\\\\\\log_{10}\\frac{R}{100}&=\\frac{56.26}{38}=1.4805\\\\R&=100\\times10^{1.4805}=3023.4\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> $$A_{\\text{cell}}=\\tfrac{3\\sqrt3}{2}\\times3.0234^2=23.75\\;\\text{km}^2$$'
     +'The region needs $2400/23.75=101.1$ cells, rounded up to $102$.<br>'
     +'<b>Check.</b> At $3023$ m the loss is $80.74+38\\log_{10}30.23=80.74+56.26=137.0$ dB, the allowed loss.',
  err:'Leaving out the margin. Then $PL_{\\max}=161$ dB and $R=12.9$ km. Even with only zero-mean Gaussian shadowing in dB, half of the edge locations would fall below the sensitivity.',
  teach:'Close variant of the cell-size problem of Chapter 2, with the hexagon count of the capacity problem added. It is the coverage half of a city plan.',
  figSol:()=>figLoss({xr:[2, 4.3], yr:[70, 170], h:137, hLabel:'PL_{\\max}=137\\;\\text{dB}',
    lines:[{f:v => 80.74+38*(v-2), col:C.h}], marks:[[LOG(3023), 'R=3023\\;\\text{m}', 'end']],
    legend:[['h','$PL(d)$, $n=3.8$']], lgAt:'tl'}) },

{ id:'D6-18', module:'M6', type:'city', src:'Goldsmith P1.10',
  stem:'A TDMA system has $40$ carriers of $8$ time slots and a cluster size $N=4$. A city of $812$ km² is covered by hexagonal cells of radius $1.25$ km. Each user offers $0.025$ E, and the grade of service is $2\\%$. Erlang B gives $68.69$ E for $80$ channels at $2\\%$.',
  parts:['Find the channels in the system and the channels of one cell.',
         'Find the users one cell serves.',
         'Find the number of cells and the users of the whole city.'],
  sol:'<b>Given.</b> $40$ carriers, $8$ slots, $N=4$, city $812$ km², $R=1.25$ km, $A_u=0.025$ E, $2\\%$; $A_{2\\%}(80)=68.69$ E.<br>'
     +'<b>Find.</b> $S$, $k$, the users of a cell, the cells and the users of the city.<br>'
     +'<b>Method.</b> A cluster uses every channel once, so each cell gets the same share $S/N$. Erlang B turns that share into the traffic a cell accepts at $2\\%$. Users offer independent traffic that adds, so the users of a cell are that traffic over $A_u$. The cells then multiply it.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}S&=40\\times8=320\\\\k&=\\left\\lfloor\\frac{320}{4}\\right\\rfloor=80\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $$\\begin{aligned}U&=\\left\\lfloor\\frac{68.69}{0.025}\\right\\rfloor\\\\&=\\lfloor2747.6\\rfloor=2747\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> One cell covers $\\tfrac{3\\sqrt3}{2}\\times1.25^2=4.0595$ km². The city needs $812/4.0595=200.02$ cells, rounded up to $201$.'
     +'$$U_{\\text{city}}=201\\times2747=552\\,147$$<br>'
     +'<b>Check.</b> The $80$ channels of a cell carry $68.69\\times0.98=67.3$ E, so each channel is busy $84\\%$ of the time. A large pool is used well, as trunking predicts.',
  err:'Dividing the channels of a cell by $A_u$: $80/0.025=3200$ users. That needs every channel busy all the time, so the blocking would be far above $2\\%$.',
  teach:'Close variant of the capacity chain of the textbook problem with a new carrier plan and city. The check links it to trunking efficiency.',
  figSol:()=>{ const a = oAx({h:300, xr:[55, 80], yr:[-3, 0], yo:4, xlabel:'A\\;(\\text{E})', ylabel:'B(A,80)', xt:[55,60,65,70,75,80], yt:[-3,-2,-1,0], yf:() => ''});
    logLabels(a, 55, [-3,-2,-1]);
    a.curve(x => a.Y(LOG(erl(x, 80))), {color:C.mid, width:2.6});
    a.hline(a.Y(LOG(0.02)), {color:C.err, dash:'6 4', opacity:1});
    a.note(a.X(55.4), a.Y(LOG(0.02)), '2\\%', {tex:true, color:C.err, dy:-9});
    a.point(a.X(68.69), a.Y(LOG(0.02)), {color:C.out});
    a.note(a.X(68.69), a.Y(LOG(0.02)), '68.69\\;\\text{E}', {tex:true, color:C.out, anchor:'start', dx:10, dy:20});
    return panel(a.svg(), legend([['mid','$C=80$ channels']], 'tl')); } },

{ id:'D6-19', module:'M6', type:'city', src:'Goldsmith P1.10',
  stem:'A city of $1500$ km² must serve $300\\,000$ subscribers. Each cell has $60$ channels at $2\\%$ blocking, for which Erlang B gives $49.64$ E. Each subscriber offers $0.03$ E. Today the cells have radius $3$ km, and $n=4$.',
  parts:['Find the subscribers one cell serves.',
         'Find the smallest number of cells that serves the city.',
         'Find the area and the radius of one hexagonal cell in that plan.',
         'Find how much less power a new base station needs than one of today, for the same edge power.'],
  sol:'<b>Given.</b> City $1500$ km², $300\\,000$ subscribers, $60$ channels, $A_{2\\%}(60)=49.64$ E, $A_u=0.03$ E, today $R=3$ km, $n=4$.<br>'
     +'<b>Find.</b> The users of a cell, the cells, the new $A_{\\text{cell}}$ and $R$, and the power drop.<br>'
     +'<b>Method.</b> A cell serves a fixed number of users, so the target fixes the number of cells. The city area then fixes the cell size, and the edge power fixes the transmit power.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}U&=\\left\\lfloor\\frac{49.64}{0.03}\\right\\rfloor\\\\&=\\lfloor1654.7\\rfloor=1654\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> $300\\,000/1654=181.4$. Cells come in whole numbers and $181$ is too few, so the city needs $182$ cells.<br>'
     +'<b>Solution — (c).</b> $$\\begin{aligned}A_{\\text{cell}}&=\\frac{1500}{182}=8.242\\;\\text{km}^2\\\\R&=\\sqrt{\\frac{8.242}{2.598}}\\\\&=\\sqrt{3.172}=1.781\\;\\text{km}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> For the same edge power $P_tR^{-n}$ stays fixed, so the drop is $10n\\log_{10}$ of the radius ratio.'
     +'$$\\Delta P=40\\log_{10}\\frac{3}{1.781}=9.06\\;\\text{dB}$$<br>'
     +'<b>Check.</b> $182$ cells serve $182\\times1654=301\\,028$ subscribers, at least the $300\\,000$ the city needs.',
  err:'Rounding $181.4$ down to $181$ cells. The cells would then hold $300\\,000/181=1657.5$ subscribers on average, so at least one holds $1658$. That is four more than $1654$, so its blocking passes $2\\%$.',
  teach:'Close variant of the cell-size part of the textbook problem, with hexagons and the power drop of cell splitting.',
  figSol:()=>{ const U = r => 1654*1500/(HEX*r*r)/1000;
    const a = P.Axes(SZ({h:300, xr:[1, 3.5], yr:[0, 700], xlabel:'R\\;(\\text{km})', ylabel:'U_{\\text{city}}\\;(10^{3})', xstep:0.5, ystep:100}));
    a.curve(U, {color:C.mid, width:2.6});
    a.hline(300, {color:C.err, dash:'6 4', opacity:1}); a.note(3.45, 300, '300\\,000', {tex:true, color:C.err, anchor:'end', dy:-9});
    a.point(1.781, U(1.781), {color:C.out}); a.note(1.781, U(1.781), 'R=1.781\\;\\text{km}', {tex:true, color:C.out, anchor:'start', dx:10, dy:-10});
    return panel(a.svg(), legend([['mid','$1654$ users a cell']], 'tr')); } },

{ id:'D6-20', module:'M6', type:'city', src:'Goldsmith P2.1',
  stem:'A small cell at $3.5$ GHz reaches $R=400$ m with path-loss exponent $n=3$. The operator moves it to $26$ GHz with the same transmit power, the same phone and the same allowed path loss. The path loss is free space up to $1$ m.',
  parts:['Find the extra path loss at $26$ GHz at every distance.',
         'Find the new radius without any array.',
         'The base station gets an array of $32$ elements that sends coherently toward the phone with the same total power. Find its gain and the new radius.',
         'By what factor does the number of cells for the same area grow, with the array?'],
  sol:'<b>Given.</b> $f_1=3.5$ GHz, $f_2=26$ GHz, $R_1=400$ m, $n=3$, the same budget; an array of $32$ elements in (c).<br>'
     +'<b>Find.</b> $\\Delta PL$, the radius without and with the array, and the growth of the cell count.<br>'
     +'<b>Method.</b> The frequency enters the model only through the free-space loss at $1$ m. So the extra loss is the same at every distance, and $10n$ dB buys one decade of radius.<br>'
     +'<b>Solution — (a).</b> $$\\begin{aligned}\\Delta PL&=20\\log_{10}\\frac{26}{3.5}\\\\&=20\\log_{10}7.429=17.42\\;\\text{dB}\\end{aligned}$$<br>'
     +'<b>Solution — (b).</b> The radius must give back $17.418$ dB at $30$ dB a decade:'
     +'$$\\begin{aligned}30\\log_{10}\\frac{R_2}{R_1}&=-17.418\\\\R_2&=400\\times10^{-0.5806}\\\\&=400\\times0.2627=105.1\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Solution — (c).</b> The elements send in phase, so their fields add in the beam at the same total power. That gives $G=10\\log_{10}32=15.051$ dB. With one more digit, the net loss is $17.418-15.051=2.367$ dB.'
     +'$$\\begin{aligned}R_3&=400\\times10^{-2.367/30}\\\\&=400\\times0.8339=333.6\\;\\text{m}\\end{aligned}$$<br>'
     +'<b>Solution — (d).</b> The cell area goes with $R^2$, so the count grows by $(R_1/R_3)^2$.'
     +'$$\\begin{aligned}\\left(\\frac{R_1}{R_3}\\right)^2&=10^{2\\times2.367/30}\\\\&=10^{0.1578}=1.44\\end{aligned}$$<br>'
     +'<b>Check.</b> $(400/333.6)^2=1.199^2=1.44$, the same factor. Without the array it would be $(400/105.1)^2=14.5$.',
  err:'Scaling the radius with $f_1/f_2$ as in free space. That gives $400\\times3.5/26=53.8$ m, but with $n=3$ the radius shrinks less, to $105.1$ m.',
  teach:'Creative variant built on the free-space frequency problem and the array gain of the millimetre-wave scenes. Part (d) gives the cost of the move in cells.',
  figSol:()=>{ const K1 = fspl(1, 3.5e9), L = K1+30*LOG(400);
    return figLoss({xr:[1.8, 2.8], yr:[90, 140], h:L, hLabel:'\\text{allowed loss}',
      lines:[{f:v => K1+30*v, col:C.in}, {f:v => K1+17.42+30*v, col:C.err}, {f:v => K1+2.367+30*v, col:C.out}],
      marks:[[LOG(105.0), '105\\;\\text{m}', 'end'], [LOG(333.6), '333.6\\;\\text{m}', 'end'], [LOG(400), '400\\;\\text{m}']],
      legend:[['in','$3.5$ GHz'],['err','$26$ GHz'],['out','$26$ GHz, $32$ elements']], lgAt:'tl'}); } }

]);

/* ======================================================================
   The scene that carries them.
   ====================================================================== */
window.DRILL_M6 = [

{ id:'m6-drill', module:'M6', nav:'Chapter 6 · practice questions',
  title:'Chapter 6 — practice questions',
  objective:'Twenty open-ended questions with worked solutions on frequency reuse, the SIR, handoff, trunking and the capacity of a city.',
  keywords:'practice questions chapter 6 cluster size reuse distance channels per cell cell splitting sir sectoring sinr handoff margin guard channels erlang b blocking trunking coverage capacity city millimetre wave array gain',
  steps:0, blocks:[
  {t:'eyebrow', text:'Chapter 6 · Practice D6-01 … D6-20'},
  {t:'title', text:'Practice questions'},
  {t:'small', html:'Work each question before opening its solution. Round the channels of a cell down and the cells of a plan up to what the target needs. Take the next allowed cluster size, never a fraction. Read blocking from the Erlang B chart or the recursion.'},
  {t:'rule', short:true},
  {t:'drill', module:'M6'}
]}

];
})();
