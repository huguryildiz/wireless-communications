/* ==========================================================================
   web/fig.js — Figure 1 on the cover page, drawn from the scroll position.

   Modules 2 and 3 of the course, a fading link and its cure, in three steps:
     1. the transmitter sends a carrier of constant envelope, s(t) = cos 2πf_c t,
        traced out over the window; a quarter is drawn when the page opens,
        the rest follow the scroll;
     2. the channel is a sum of scattered paths plus a line-of-sight path, and
        the received carrier r(t) = |h(t)| cos(2πf_c t + ∠h(t)) rides inside
        the envelope ±|h(t)|; the Rician factor K falls from 10 to 0, so the
        line of sight fades away and the envelope becomes Rayleigh, with deep
        fades;
     3. the received power |h|² in dB over the same time axis, one branch
        faint, and the maximal-ratio combination of M independent branches,
        Σ|h_m|², bright, while M rises from 1 to 4. The label gives the exact
        Rayleigh outage below a tenth of one branch's mean power,
        P(γ < γ̄/10) = 1 − e^(−0.1) Σ_{k<M} 0.1^k / k!, from 9.5 % at M = 1 to
        3.8 × 10⁻⁶ at M = 4.

   The fading is one seeded sum-of-sinusoids realisation per branch (16 paths,
   arrival angles and phases uniform, unit mean power); it is drawn for the
   eye, and only the outage numbers in the label are exact.

   The drawing is a pure function of how far the reader has scrolled through
   #track, so it never runs on its own and needs no reduced-motion branch.
   index.html styles the canvas with CSS custom properties (--cyan, --amber,
   --green, --fig-axis, --fig-text, --fig-grid) and data attributes
   (data-pad="L,R,T,B", data-glow), and receives the state through
   window.onFig(state) to update the caption and the label.
   ========================================================================== */
(function () {
  var cv = document.getElementById('plot'), ctx = cv.getContext('2d');
  var track = document.getElementById('track'), fig = document.getElementById('fig');
  var FC = 40;                            // carrier cycles across the window
  var FD = 3;                             // maximum Doppler shifts across the window
  var NPATH = 16, MMAX = 4, SEED = 13;    // paths per branch, branches, realisation
  var K_HI = 10;                          // Rician factor at the start of step 2
  var N = 2400;                           // samples across the window
  var UP0 = .25;                          // share of the carrier drawn when the page opens
  var DB_LO = -30, DB_HI = 12;            // power axis of step 3, dB
  var W = 0, H = 0, dpr = 1, C = {};
  var pad = (cv.dataset.pad || '40,16,24,40').split(',').map(Number);
  var L = pad[0], R = pad[1], T = pad[2], B = pad[3];
  var GLOW = cv.hasAttribute('data-glow');

  // seeded uniform generator (mulberry32), so every visit draws the same channel
  function rng(s) {
    return function () {
      s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // one branch: the scattered part of h(t) as a sum of NPATH sinusoids, unit mean power
  function branch(seed) {
    var r = rng(seed), p = [];
    for (var n = 0; n < NPATH; n++) p.push([Math.cos(2 * Math.PI * r()), 2 * Math.PI * r()]);
    var g = 1 / Math.sqrt(NPATH);
    return function (u) {
      var re = 0, im = 0;
      for (var n = 0; n < NPATH; n++) { var ph = 2 * Math.PI * FD * p[n][0] * u + p[n][1]; re += Math.cos(ph); im += Math.sin(ph); }
      return [re * g, im * g];
    };
  }
  // the branches, sampled once on the plot grid
  var HS = [];
  (function () {
    for (var m = 0; m < MMAX; m++) {
      var f = branch(SEED * 7 + m), a = [];
      for (var i = 0; i <= N; i++) a.push(f(i / N));
      HS.push(a);
    }
  })();
  // the channel of branch 1 with Rician factor K: line of sight plus scatter
  function hK(i, K) {
    var los = Math.sqrt(K / (K + 1)), sc = Math.sqrt(1 / (K + 1)), h = HS[0][i];
    return [los + sc * h[0], sc * h[1]];
  }
  // exact Rayleigh outage of M-branch MRC below a tenth of one branch's mean
  function outage(M) {
    var x = .1, s = 0, t = 1;
    for (var k = 0; k < M; k++) { s += t; t *= x / (k + 1); }
    return 1 - Math.exp(-x) * s;
  }

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(v) { return v * v * (3 - 2 * v); }
  function css(n) { return getComputedStyle(cv).getPropertyValue(n).trim(); }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    C = { cyan: css('--cyan'), amber: css('--amber'), green: css('--green'),
          axis: css('--fig-axis'), text: css('--fig-text'), grid: css('--fig-grid') };
  }
  function progress() {
    var r = track.getBoundingClientRect();
    var st = parseFloat(getComputedStyle(fig).top) || 0;
    var span = r.height - fig.offsetHeight;
    return span > 0 ? clamp((st - r.top) / span) : 0;
  }
  function fx(u) { return L + u * (W - L - R); }
  function fy(v, lo, hi) { return T + (1 - (v - lo) / (hi - lo)) * (H - T - B); }

  function stroke(pts, color, width, alpha, glow, dash) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round';
    if (dash) ctx.setLineDash(dash);
    if (glow && GLOW) { ctx.shadowColor = color; ctx.shadowBlur = 10; }
    ctx.beginPath();
    for (var i = 0; i < pts.length; i++) i ? ctx.lineTo(pts[i][0], pts[i][1]) : ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.stroke(); ctx.restore();
  }
  function text(txt, x, y, align, color, alpha, font) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.textAlign = align || 'left';
    ctx.font = font || 'italic 15px "Iowan Old Style", Palatino, Georgia, serif'; ctx.fillText(txt, x, y); ctx.restore();
  }

  // points of f(i) for sample indices 0..n, f returning the value at sample i
  function trace(f, upto, lo, hi) {
    var pts = [], n = Math.max(1, Math.round(N * upto));
    for (var i = 0; i <= n; i++) pts.push([fx(i / N), fy(f(i), lo, hi)]);
    return pts;
  }
  function carrier(i) { return 2 * Math.PI * FC * i / N; }

  // steps 1 and 2: the carrier in time, constant or fading
  function drawTime(st, alpha) {
    var lo = -2.6, hi = 2.6, y0 = fy(0, lo, hi);
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = C.axis; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(L, y0); ctx.lineTo(W - R, y0); ctx.moveTo(L, T); ctx.lineTo(L, H - B); ctx.stroke();
    ctx.restore();
    text('t', W - R, y0 + 20, 'right', C.text, alpha);

    if (st.stage === 0) {
      // the whole carrier faint and dashed, the part sent so far bright, its envelope ±1
      stroke(trace(function (i) { return Math.cos(carrier(i)); }, 1, lo, hi), C.text, 1, .3 * alpha, false, [4, 5]);
      stroke(trace(function (i) { return Math.cos(carrier(i)); }, st.upto, lo, hi), C.cyan, 1.5, alpha, true);
      stroke(trace(function () { return 1; }, 1, lo, hi), C.cyan, 1, .5 * alpha, false, [5, 4]);
      stroke(trace(function () { return -1; }, 1, lo, hi), C.cyan, 1, .5 * alpha, false, [5, 4]);
      text('s(t)', L + 8, T + 2, 'left', C.cyan, alpha);
      text('constant envelope', W - R, T + 2, 'right', C.cyan, alpha);
    } else {
      var K = st.K;
      function env(i) { var h = hK(i, K); return Math.hypot(h[0], h[1]); }
      // the received carrier, then the channel envelope above and below it
      stroke(trace(function (i) { var h = hK(i, K); return h[0] * Math.cos(carrier(i)) - h[1] * Math.sin(carrier(i)); }, 1, lo, hi),
             C.green, 1.3, alpha, true);
      stroke(trace(env, 1, lo, hi), C.amber, 1.6, .9 * alpha, false, [5, 4]);
      stroke(trace(function (i) { return -env(i); }, 1, lo, hi), C.amber, 1.6, .9 * alpha, false, [5, 4]);
      text('r(t)', L + 8, T + 2, 'left', C.green, alpha);
      text('envelope ±|h(t)|', W - R, T + 2, 'right', C.amber, alpha);
    }
  }

  // step 3: received power in dB, one branch against M-branch MRC
  function drawPower(sc, M, alpha) {
    var lo = DB_LO, hi = DB_HI;
    function db(g) { return Math.max(lo, 10 * Math.log10(Math.max(g, 1e-9))); }
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.beginPath();
    for (var g = -30; g <= 10; g += 10) { var y = Math.round(fy(g, lo, hi)) + .5; ctx.moveTo(L, y); ctx.lineTo(W - R, y); }
    ctx.stroke();
    ctx.strokeStyle = C.axis; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, H - B); ctx.lineTo(W - R, H - B); ctx.stroke();
    ctx.fillStyle = C.text; ctx.font = '12px Inter, -apple-system, sans-serif'; ctx.textAlign = 'right';
    [-30, -20, -10, 0, 10].forEach(function (v) { ctx.fillText(String(v).replace('-', '\u2212'), L - 8, fy(v, lo, hi) + 4); });
    // the outage threshold: a tenth of one branch's mean power
    ctx.strokeStyle = C.text; ctx.setLineDash([2, 5]); ctx.beginPath();
    ctx.moveTo(L, fy(-10, lo, hi)); ctx.lineTo(W - R, fy(-10, lo, hi)); ctx.stroke();
    ctx.restore();
    text('t', W - R, H - B + 22, 'right', C.text, alpha);
    text('dB', L + 8, T + 2, 'left', C.text, alpha, '12px Inter, -apple-system, sans-serif');
    text('γ̄ / 10', W - R - 4, fy(-10, lo, hi) + 16, 'right', C.text, alpha, '12px Inter, -apple-system, sans-serif');

    var draw = ease(clamp((sc - .2) / .35));
    // one branch, faint, always the full window
    stroke(trace(function (i) { var h = HS[0][i]; return db(h[0] * h[0] + h[1] * h[1]); }, 1, lo, hi), C.amber, 1.1, .55 * alpha, false);
    text('|h₁|², one branch', fx(.02), fy(-26, lo, hi), 'left', C.amber, alpha * .9);
    if (draw > 0) {
      // the MRC output: the sum of M branch powers, wiped in from the left
      ctx.save(); ctx.beginPath(); ctx.rect(L, 0, (W - L - R) * draw + 1, H); ctx.clip();
      stroke(trace(function (i) {
        var s = 0; for (var m = 0; m < M; m++) { var h = HS[m][i]; s += h[0] * h[0] + h[1] * h[1]; }
        return db(s);
      }, 1, lo, hi), C.green, 2.2, alpha, true);
      ctx.restore();
      text('MRC, M = ' + M, W - R, T + 2, 'right', C.green, alpha * draw);
    }
  }

  function render() {
    if (!W) size();
    var p = progress();
    var sa = clamp(p / .34), sb = clamp((p - .36) / .28), sc = clamp((p - .68) / .3);
    var s = p < .35 ? 0 : p < .67 ? 1 : 2;
    var upto = UP0 + ease(sa) * (1 - UP0);
    // K falls from K_HI to 0 along step 2, faster at the start so most of the step is near Rayleigh
    var K = K_HI * Math.pow(1 - ease(sb), 2);
    // M climbs 1 → 4 over the second half of step 3, once the MRC trace is drawn
    var M = Math.min(MMAX, 1 + Math.floor(clamp((sc - .45) / .5) * MMAX));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    var tA = 1 - ease(clamp(sc / .3)), fA = ease(clamp((sc - .12) / .3));
    if (tA > 0) drawTime({ stage: s === 0 ? 0 : 1, upto: upto, K: K }, tA);
    if (fA > 0) drawPower(sc, M, fA);
    if (window.onFig) window.onFig({
      p: p, s: s, sa: sa, sb: sb, sc: sc,
      sent: Math.round(100 * upto), K: K, M: M, out: outage(M)
    });
  }

  var queued = false;
  function queue() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; render(); }); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', function () { size(); queue(); });
  size(); render();
})();
