/* ==========================================================================
   web/sitecheck.js — what the published site actually renders.

   `build-site.js` asserts over the text of the files it writes. This opens
   them in a browser and asserts over the pages they produce, which is the
   only place the questions that matter can be answered: does the sanitised
   artifact still run, can the removed edition be reached, and does the
   cover draw its figure and open the course.

   Run it the way the other Playwright gates are run:
       cd build && node pw.js ../web/sitecheck.js
   ========================================================================== */

const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const path = require('path');
const fs = require('fs');

const SITE = path.join(__dirname, '..', 'site');
const url = f => 'file://' + path.join(SITE, f);
const SHOTS = path.join(__dirname, '..', 'shots');
const problems = [];
const note = m => console.log('  ' + m);

(async () => {
  const browser = await chromium.launch();
  let facts = {};   // what the artifact holds, for the cover's row of facts

  /* ---------------------------------------------------- the artifact ---- */
  {
    const page = await browser.newPage({ viewport: { width: 1600, height: 950 } });
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));

    await page.goto(url('Wireless_Communications.html'));
    await page.waitForTimeout(1200);

    const scenes = await page.evaluate(() => APP.scenes().map(s => ({ id: s.id, steps: s.steps || 0 })));
    note('artifact loaded · ' + scenes.length + ' scenes');
    facts = await page.evaluate(() => ({
      /* module 0 shows how to use the course; the cover counts the six teaching modules */
      modules: CONTENT.MODULES.filter(m => m.id !== 'M0').length,
      scenes: APP.scenes().length,
      labs: APP.scenes().filter(s => /-lab-[a-z]+$/.test(s.id)).length
    }));
    if (scenes.length < 100) problems.push('only ' + scenes.length + ' scenes loaded');

    /* The control is gone. */
    if (await page.$('#btn-edition')) problems.push('the edition button is still in the toolbar');

    /* The shortcut does nothing. */
    await page.keyboard.press('i');
    await page.waitForTimeout(200);
    const ed = await page.evaluate(() => document.body.getAttribute('data-edition'));
    if (ed === 'instructor') problems.push('pressing I still enters the instructor edition');
    note('after pressing I the edition is ' + ed);

    /* Forcing the flag by hand reveals nothing, because nothing is there. */
    const forced = await page.evaluate(() => {
      document.body.setAttribute('data-edition', 'instructor');
      const vis = [].concat(
        [...document.querySelectorAll('.instr')],
        [...document.querySelectorAll('.instr-inline')]
      ).filter(e => e.textContent.trim().length);
      const out = vis.slice(0, 3).map(e => e.textContent.trim().slice(0, 80));
      document.body.setAttribute('data-edition', 'student');
      return out;
    });
    if (forced.length) problems.push('instructor material is still in the page: ' + forced.join(' | '));

    /* It still walks. Every scene, at its last reveal state. */
    let steps = 0, katex = 0, literal = 0;
    for (const s of scenes) {
      await page.evaluate(([id, st]) => { APP.goId(id, st); }, [s.id, s.steps]);
      await page.waitForTimeout(6);
      const r = await page.evaluate(() => {
        const host = document.getElementById('scene-host');
        const bad = host.querySelectorAll('.katex-error').length;
        const txt = [...host.querySelectorAll('*')]
          .filter(e => !e.closest('.katex'))
          .map(e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join(''))
          .join(' ');
        return { bad, lit: /\$[^$]{1,120}\$/.test(txt) };
      });
      katex += r.bad;
      if (r.lit) literal++;
      steps++;
    }
    note('walked ' + steps + ' scenes · katex errors ' + katex + ' · scenes with literal $...$ ' + literal);
    if (katex) problems.push(katex + ' KaTeX error node(s) in the sanitised artifact');
    if (literal) problems.push(literal + ' scene(s) render mathematics as source text');

    /* The practice questions still carry their solutions, and no question
       carries a teaching note or a source reference. Every module's pager is
       walked from the first question to the last, because it is the opened
       solution that would show a teaching note if one survived. */
    let pages = 0, solutions = 0, teaching = 0, refs = 0;
    const mods = await page.evaluate(() => [...new Set(CONTENT.DRILL.map(q => q.module))].sort());
    const total = await page.evaluate(() => CONTENT.DRILL.length);   /* zero while the course has no question bank */
    for (const m of mods) {
      await page.evaluate(id => { APP.goId(id, 0); }, m.toLowerCase() + '-drill');
      await page.waitForTimeout(120);
      const n = await page.evaluate(mm => CONTENT.DRILL.filter(q => q.module === mm).length, m);
      if (!n) { problems.push('module ' + m + ' has no practice questions'); continue; }
      for (let i = 0; i < n; i++) {
        const b = await page.$('#scene-host .drill [data-sol]');
        if (b) { await b.click(); await page.waitForTimeout(90); }
        else problems.push('question ' + m + ' #' + (i + 1) + ' has no solution button');
        const r = await page.evaluate(() => {
          const h = document.getElementById('scene-host');
          return {
            sol: h.querySelectorAll('.drill .note.ok').length,
            teach: /Teaching note/i.test(h.textContent),
            ref: /·\s*ref\s|\[ref\s/i.test(h.textContent)
          };
        });
        solutions += r.sol; if (r.teach) teaching++; if (r.ref) refs++;
        pages++;
        const nx = await page.$('#scene-host .dr-pager [data-step="1"]:not([disabled])');
        if (!nx) break;
        await nx.click(); await page.waitForTimeout(90);
      }
    }
    note('walked ' + pages + ' questions · solutions shown ' + solutions
         + ' · teaching notes ' + teaching + ' · source refs ' + refs);
    if (pages < total) problems.push('only ' + pages + ' of ' + total + ' questions were reached');
    if (teaching) problems.push(teaching + ' question(s) still show a teaching note');
    if (refs) problems.push(refs + ' question(s) still show a source reference');

    if (errors.length) problems.push(errors.length + ' console error(s): ' + errors[0]);
    note('console errors ' + errors.length);
    await page.close();
  }

  /* --------------------------------------------------------- the cover -- */
  fs.mkdirSync(SHOTS, { recursive: true });
  for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(url('index.html'));
    await page.waitForTimeout(1500);

    /* The top and the three steps of Figure 1, each after the cross-fade has settled. */
    for (const [tag, at] of [['top', 0], ['step1', .2], ['step2', .55], ['step3', .95]]) {
      await page.evaluate(a => {
        const t = document.getElementById('track');
        window.scrollTo(0, t.offsetTop + a * (t.offsetHeight - window.innerHeight));
      }, at);
      await page.waitForTimeout(1400);
      const r = await page.evaluate(() => {
        /* the figure is drawn: lit pixels on the canvas */
        const cv = document.getElementById('plot');
        const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
        let lit = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 40) lit++;
        /* exactly one title and at most one caption are shown */
        const on = [...document.querySelectorAll('.titles .on')].length;
        const caps = [...document.querySelectorAll('.caps p.on')].length;
        /* the visible blocks of the frame do not overlap one another */
        const box = sel => { const e = document.querySelector(sel); if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null;
          const b = e.getBoundingClientRect(); return b.width && b.height ? b : null; };
        const parts = ['.top', '.titles .on', '.caps p.on', '.actions', '#plot', '.tag', '.foot'].map(s => [s, box(s)]).filter(p => p[1]);
        const hit = [];
        for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
          const [sa, a] = parts[i], [sb, b] = parts[j];
          const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 2 && oy > 2 && !(sa === '#plot' && sb === '.tag')) hit.push(sa + ' × ' + sb);
        }
        return { lit, on, caps, hit, tag: document.getElementById('tag-t').textContent + ' · ' + document.getElementById('tag-s').textContent };
      });
      const shot = path.join(SHOTS, 'cover-' + vp.name + '-' + tag + '.png');
      await page.screenshot({ path: shot });
      note(vp.name + ' ' + tag + ' · figure pixels ' + r.lit + ' · ' + r.tag + (r.hit.length ? ' · OVERLAP ' + r.hit.join(', ') : ''));
      if (r.lit < 200) problems.push(vp.name + ' ' + tag + ': Figure 1 is not drawn');
      if (r.on !== 1) problems.push(vp.name + ' ' + tag + ': ' + r.on + ' titles shown at once');
      if (r.caps > 1) problems.push(vp.name + ' ' + tag + ': ' + r.caps + ' captions shown at once');
      if (r.hit.length) problems.push(vp.name + ' ' + tag + ': overlapping blocks ' + r.hit.join(', '));
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    if (vp.name === 'desktop')
      await page.screenshot({ path: path.join(SHOTS, 'cover-full.png'), fullPage: true });

    /* Every link on the cover resolves to a file that was published, and every anchor to a section. */
    const hrefs = await page.evaluate(() =>
      [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')));
    const files = hrefs.filter(h => !/^https?:/.test(h) && !h.startsWith('#') && h !== '/');
    const anchors = hrefs.filter(h => h.startsWith('#'));
    const missing = files.filter(h => !fs.existsSync(path.join(SITE, h)));
    const dangling = [];
    for (const a of anchors)
      if (!(await page.$(a))) dangling.push(a);
    note('cover links ' + files.length + ' files (missing ' + missing.length + '), '
         + anchors.length + ' anchors (dangling ' + dangling.length + ')');
    if (missing.length) problems.push('cover links to files that were not published: ' + missing.join(', '));
    if (dangling.length) problems.push('cover links to sections that do not exist: ' + dangling.join(', '));

    /* The course publishes no documents, so the cover shows no document card and links no PDF. */
    const cards = await page.$$('.doc');
    if (cards.length) problems.push('the cover shows ' + cards.length + ' document cards; the course publishes none');
    if (hrefs.some(h => /\.pdf$/i.test(h))) problems.push('the cover links a PDF');

    if (vp.name === 'desktop') {
      /* The row of facts states what the artifact holds; each hand-written number is checked against it. */
      const shown = await page.evaluate(() => Object.fromEntries(
        [...document.querySelectorAll('[data-fact]')].map(b => [b.dataset.fact, +b.textContent])));
      note('cover facts ' + Object.keys(facts).map(k => k + ' ' + shown[k] + '/' + facts[k]).join(' · '));
      for (const k of Object.keys(facts))
        if (shown[k] !== facts[k]) problems.push('the cover says ' + shown[k] + ' ' + k + '; the artifact has ' + facts[k]);
      for (const k of Object.keys(shown))
        if (!(k in facts)) problems.push('the cover states a fact the check does not count: ' + k);

      /* "Open the course" opens the sanitised artifact, and it runs. */
      await page.click('.actions .btn');
      await page.waitForTimeout(1500);
      const opened = await page.evaluate(() => ({
        file: location.pathname.split('/').pop(),
        scenes: typeof APP === 'object' ? APP.scenes().length : 0,
        edition: document.body.getAttribute('data-edition')
      }));
      note('Open the course → ' + opened.file + ' · ' + opened.scenes + ' scenes · edition ' + opened.edition);
      if (opened.file !== 'Wireless_Communications.html' || !opened.scenes) problems.push('"Open the course" does not open the artifact');
      if (opened.edition === 'instructor') problems.push('the linked artifact opens in the instructor edition');
    }

    if (errors.length) problems.push(vp.name + ' cover console error(s): ' + errors[0]);
    note(vp.name + ' cover console errors ' + errors.length);
    await page.close();
  }

  await browser.close();
  console.log('\nPROBLEMS: ' + (problems.length ? '\n  - ' + problems.join('\n  - ') : 'none'));
  process.exit(problems.length ? 1 : 0);
})();
