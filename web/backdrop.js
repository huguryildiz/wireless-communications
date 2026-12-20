/* ==========================================================================
   web/backdrop.js — the cover page's backdrop.

   Radiant Shaders, "Pendulum Wave".

     MIT License. Copyright (c) 2025 Paul Bakaus.
     Permission is hereby granted, free of charge, to any person obtaining a
     copy of this software and associated documentation files (the "Software"),
     to deal in the Software without restriction, including without limitation
     the rights to use, copy, modify, merge, publish, distribute, sublicense,
     and/or sell copies of the Software, and to permit persons to whom the
     Software is furnished to do so, subject to the following conditions:
     The above copyright notice and this permission notice shall be included in
     all copies or substantial portions of the Software.
     THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
     IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
     FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL
     THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
     LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
     FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
     DEALINGS IN THE SOFTWARE.

   A row of pendulums, each a little shorter than the last, so each swings a
   little faster. They start in phase, drift apart into travelling waves and
   apparent chaos, and come back into step once a cycle. The same few
   frequencies adding with drifting phases is what a multipath channel does
   to a carrier, so the pattern of the row is a picture of fading.

   Changed from the original: the row spans the left of the stage, where the
   CSS mask (`#backdrop` in `index.html`) lets it show, and runs from the cyan
   signal tint through slate to amber. Trails are recomputed from the closed
   form of each swing instead of being stored. Click impulses and the
   standalone page's postMessage parameter channel are gone. Canvas 2D, no
   dependency. It draws at 30 frames a second, starts after the page has
   loaded, pauses when the tab is hidden or the canvas is off screen, and
   draws one still frame under reduced motion.
   ========================================================================== */
(function () {
  var canvas = document.getElementById('backdrop');
  if (!canvas) return;
  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  // the row: count, the time for the pattern to come back into step, swing
  var N = 18, CYCLE = 60, BASE = 30, AMP = 20 * Math.PI / 180;   // narrower than the original, for a row half as wide
  // trail: how many past positions, and how far apart in seconds
  var TRAIL = 22, TRAIL_DT = 1 / 30;
  // horizontal extent of the row, as fractions of the width
  var X0 = 0.05, X1 = 0.5;

  // colours along the row: the cyan signal, slate, amber
  var CYAN = [79, 190, 206], SLATE = [143, 184, 219], AMBER = [230, 179, 84];
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round); }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  // pendulum i makes BASE + i swings per cycle; its length follows from its period
  var bobs = [];
  for (var i = 0; i < N; i++) {
    var period = CYCLE / (BASE + i), t = i / (N - 1);
    bobs.push({ omega: 2 * Math.PI / period, len: 9.81 * Math.pow(period / (2 * Math.PI), 2),
                col: t < 0.5 ? mix(CYAN, SLATE, t * 2) : mix(SLATE, AMBER, (t - 0.5) * 2) });
  }
  var Lmax = bobs[0].len, Lmin = bobs[N - 1].len;

  var W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // where bob i hangs at time t
  function place(i, time) {
    var b = bobs[i], x0 = W * X0, x1 = W * X1, py = H * 0.08;
    var px = x0 + (x1 - x0) * i / (N - 1);
    var L = H * 0.38 + H * 0.34 * (b.len - Lmin) / (Lmax - Lmin);
    var a = AMP * Math.cos(b.omega * time);
    return { px: px, py: py, x: px + Math.sin(a) * L, y: py + Math.cos(a) * L };
  }

  // a smooth curve through the bobs
  function curve(pts) {
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) {
      if (i < pts.length - 1) ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
  }

  function frame(time) {
    ctx.fillStyle = 'rgb(4, 5, 15)';
    ctx.fillRect(0, 0, W, H);
    var x0 = W * X0, x1 = W * X1, py = H * 0.08, i, k, p, q;
    // the bar the row hangs from
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(AMBER, 0.15);
    ctx.beginPath(); ctx.moveTo(x0 - 20, py); ctx.lineTo(x1 + 20, py); ctx.stroke();
    // trails, from the closed form a few frames back
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (i = 0; i < N; i++) {
      q = place(i, time - TRAIL * TRAIL_DT);
      for (k = TRAIL - 1; k >= 0; k--) {
        p = place(i, time - k * TRAIL_DT);
        var f = 1 - k / TRAIL;
        ctx.strokeStyle = rgba(bobs[i].col, f * f * 0.25);
        ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke();
        q = p;
      }
    }
    // the wave the bobs trace together
    var pts = [];
    for (i = 0; i < N; i++) pts.push(place(i, time));
    curve(pts); ctx.strokeStyle = rgba(SLATE, 0.08); ctx.lineWidth = 6; ctx.stroke();
    curve(pts); ctx.strokeStyle = rgba(SLATE, 0.15); ctx.lineWidth = 1; ctx.stroke();
    // strings, pivots and bobs
    for (i = 0; i < N; i++) {
      var c = bobs[i].col, b = pts[i];
      ctx.strokeStyle = rgba(c, 0.2); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(b.px, b.py); ctx.lineTo(b.x, b.y); ctx.stroke();
      var g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 18);
      g.addColorStop(0, rgba(c, 0.3)); g.addColorStop(0.3, rgba(c, 0.1)); g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = rgba(mix(c, [255, 255, 255], 0.3), 0.9);
      ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // reduced motion shows the row a sixth of a cycle in, when the waves are clear
  var STILL = CYCLE / 6;
  // the animation's own clock moves by capped steps, so a pause does not make it jump
  var last = 0, prev = 0, clock = 0, running = true, needsResize = true, raf = 0;
  function render(now) {
    if (!running) return;
    if (now - last < 33) { raf = requestAnimationFrame(render); return; }
    clock += prev ? Math.min((now - prev) / 1000, 0.05) : 0;
    prev = now; last = now;
    if (needsResize) { resize(); needsResize = false; }
    frame(clock);
    raf = requestAnimationFrame(render);
  }
  window.addEventListener('resize', function () {
    needsResize = true;
    if (prefersReduced) { resize(); needsResize = false; frame(STILL); }
  });

  var onScreen = true;
  function wake() {
    var want = onScreen && !document.hidden;
    // one pending frame at a time: a pause cancels it, a resume asks for a fresh one
    if (want && !running) { running = true; prev = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }
    else if (!want) { running = false; cancelAnimationFrame(raf); }
  }

  function start() {
    resize(); needsResize = false;
    canvas.classList.add('is-on');
    if (prefersReduced) { frame(STILL); return; }
    raf = requestAnimationFrame(render);
    document.addEventListener('visibilitychange', wake);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; wake(); })
        .observe(canvas);
    }
  }
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', function () { setTimeout(start, 120); });
})();
