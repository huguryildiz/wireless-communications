/* ==========================================================================
   web/build-site.js — assemble the public site in `site/`.

   The site is the cover page and the artifact. The course has no lecture
   notes, workbook or PDFs, so nothing else is published. Its code pages run
   Python in the browser, so the pinned Python runtime is fetched as well.

   The artifact is published with its instructor edition removed, not hidden.
   In the artifact the instructor material is separated from the student
   material by CSS alone — `body[data-edition=instructor]` reveals it — so
   anything that reaches the file reaches the reader. What this script strips
   from the published copy is:

     · every `{t:'instr'}` block, where presenter notes would live;
     · the `src` field of every scene, laboratory item and question, which
       names the source a scene came from;
     · the `teach` field of every question, which is the teaching note;
     · the edition itself — the artifact is built as the instructor copy, so
       the lines that set it are turned over to the student copy here.

   Nothing in `build/src` is modified. The transforms run over the built
   artifact in memory, one script module at a time, so `30_katex.js` and
   `60_plot.js` are never touched. Every transform asserts its hit count, and
   each one is first run on a small sample that it must change, so a
   transform that stops matching stops the build instead of quietly
   publishing the material it was meant to remove.
   ========================================================================== */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT  = path.join(__dirname, '..');
const DIST  = path.join(ROOT, 'dist');
const SITE  = path.join(ROOT, 'site');
const ART   = 'Wireless_Communications.html';

const log = m => console.log(m);
const fail = m => { throw new Error('build-site: ' + m); };

/* ---------------------------------------------------------------- 1. build */

function run(cwd, script) {
  log('  · ' + path.relative(ROOT, path.join(cwd, script)));
  execFileSync(process.execPath, [script], { cwd, stdio: ['ignore', 'pipe', 'inherit'] });
}

log('Building the pipeline');
run(path.join(ROOT, 'build'), 'build.js');      /* → dist/Wireless_Communications.html */

/* ------------------------------------------------- 2. scanning primitives */

/* Walks JavaScript from `i`, skipping over string literals, template
   literals and comments, and returns the index just past the construct that
   starts there. A scene carries TeX in single quotes, and TeX is full of
   braces and apostrophes that must not be read as code. */
function skipAt(s, i) {
  const c = s[i];
  if (c === "'" || c === '"' || c === '`') {
    for (let k = i + 1; k < s.length; k++) {
      if (s[k] === '\\') { k++; continue; }
      if (s[k] === c) return k + 1;
    }
    fail('unterminated string literal at ' + i);
  }
  if (c === '/' && s[i + 1] === '/') {
    const nl = s.indexOf('\n', i);
    return nl === -1 ? s.length : nl + 1;
  }
  if (c === '/' && s[i + 1] === '*') {
    const end = s.indexOf('*/', i + 2);
    return end === -1 ? s.length : end + 2;
  }
  return i + 1;
}

/* The end of the string literal that starts at `i` (which must be a quote). */
function endOfString(s, i) { return skipAt(s, i); }

/* The index just past the `}` that closes the `{` at `i`. */
function endOfObject(s, i) {
  if (s[i] !== '{') fail('expected { at ' + i);
  let depth = 0;
  for (let k = i; k < s.length;) {
    const c = s[k];
    if (c === '{') { depth++; k++; continue; }
    if (c === '}') { depth--; k++; if (depth === 0) return k; continue; }
    k = skipAt(s, k);
  }
  fail('unbalanced object starting at ' + i);
}

/* Eat a trailing comma and the whitespace around it, so removing a field or
   an array element leaves valid JavaScript behind. */
function eatComma(s, end) {
  let k = end;
  while (k < s.length && /\s/.test(s[k])) k++;
  return s[k] === ',' ? k + 1 : end;
}

/* ------------------------------------------------------ 3. the transforms */

/* Remove `name:'...'` wherever it appears as an object field. */
function stripField(code, name) {
  const re = new RegExp('(^|[{,\\s])' + name + ':\\s*', 'g');
  let out = '', last = 0, hits = 0, m;
  while ((m = re.exec(code)) !== null) {
    const lead = m[1];
    const fieldStart = m.index + lead.length;
    const valStart = m.index + m[0].length;
    /* a scene factory may pass the field through, as `src:cfg.src` */
    const pass = new RegExp('^[A-Za-z_$][\\w$]*\\.' + name + '(?![\\w$])').exec(code.slice(valStart));
    if (!pass && code[valStart] !== "'") fail(name + ' field is not a plain string literal at ' + valStart);
    const end = eatComma(code, pass ? valStart + pass[0].length : endOfString(code, valStart));
    out += code.slice(last, fieldStart);
    last = end;
    hits++;
    re.lastIndex = end;
  }
  out += code.slice(last);
  return { code: out, hits };
}

/* Remove every `{t:'instr', ...}` block object. */
function stripInstrBlocks(code) {
  const re = /\{\s*t:\s*'instr'/g;
  let out = '', last = 0, hits = 0, m;
  while ((m = re.exec(code)) !== null) {
    const end = eatComma(code, endOfObject(code, m.index));
    out += code.slice(last, m.index);
    last = end;
    hits++;
    re.lastIndex = end;
  }
  out += code.slice(last);
  return { code: out, hits };
}

/* A replacement that must happen exactly `n` times or the build stops. */
function replaceExactly(text, find, into, n, what) {
  const parts = text.split(find);
  if (parts.length - 1 !== n)
    fail(what + ': expected ' + n + ' occurrence(s), found ' + (parts.length - 1));
  return parts.join(into);
}

/* The artifact carries no instructor block, src field or teaching note at
   the time of writing, so their hit counts are zero and a zero cannot tell
   "nothing there" from "the transform broke". Each transform is therefore
   run first on a sample written the way the sources write these fields; it
   must remove exactly what the sample holds and leave valid code behind. */
(function selfTest() {
  const sample = "[{t:'p', html:'a'}, {t:'instr', head:'H', html:'it\\'s {x}'}, {t:'eq', tex:'\\\\frac{1}{2}'}]";
  let r = stripInstrBlocks(sample);
  if (r.hits !== 1 || /instr/.test(r.code)) fail('self-test: the instructor-block transform failed');
  new Function('return ' + r.code);   /* still parses */
  const scene = "{id:'m1-x', src:'Goldsmith 3.2, p. 64', title:'T', teach:'Say {this}.'}, {id:'m1-y', src:cfg.src}";
  r = stripField(scene, 'src');
  if (r.hits !== 2 || /src/.test(r.code)) fail('self-test: the src transform failed');
  r = stripField(r.code, 'teach');
  if (r.hits !== 1 || /teach/.test(r.code)) fail('self-test: the teach transform failed');
  new Function('return [' + r.code + ']');   /* still parses */
})();

/* ------------------------------------- 4. sanitise the artifact in memory */

log('Removing the instructor edition from the published artifact');

let art = fs.readFileSync(path.join(DIST, ART), 'utf8');

/* `build/build.js` labels every script module it concatenates, so the module
   boundaries survive into the built file. The content transforms are applied
   to the modules that carry authored content and to nothing else — KaTeX and
   the plotting library are left exactly as built. */
const MODULE_RE = /(<script>\n\/\* ==== )([0-9A-Za-z_.]+\.js)( ==== \*\/\n)([\s\S]*?)(\n<\/script>)/g;
const CONTENT_MODULE = /^(7|8|9)[0-9]_/;

let instrBlocks = 0, srcFields = 0, teachFields = 0, seen = 0;

art = art.replace(MODULE_RE, (whole, open, name, mid, body, close) => {
  if (!CONTENT_MODULE.test(name)) return whole;
  seen++;
  let r = stripInstrBlocks(body);  instrBlocks += r.hits;  body = r.code;
  r = stripField(body, 'src');     srcFields   += r.hits;  body = r.code;
  r = stripField(body, 'teach');   teachFields += r.hits;  body = r.code;
  return open + name + mid + body + close;
});

/* 17 content modules at the time of writing: 70_labs, six 7x_labs_mN, 80_content_core,
   seven 8x_scenes_mN, 89_sections and 90_app. Fewer means the module labels stopped
   matching and nothing was sanitised. The field counts are floors at today's value
   (zero); the leak scan in section 6 catches any field the transforms missed. */
if (seen < 17) fail('found only ' + seen + ' content modules in the built artifact');
const FLOOR = { instr: 0, src: 0, teach: 0 };
if (instrBlocks < FLOOR.instr) fail('found only ' + instrBlocks + ' instructor blocks');
if (srcFields < FLOOR.src) fail('found only ' + srcFields + ' src fields');
if (teachFields < FLOOR.teach) fail('found only ' + teachFields + ' teaching notes');

/* The edition. The artifact is built as the instructor copy; the two lines
   that fix that are turned over here, so the published copy can only ever be
   the student one. */
art = replaceExactly(art,
  `      edition: 'instructor',`,
  `      edition: 'student',`,
  1, 'fixed edition');

art = replaceExactly(art,
  `    edition: 'instructor', // 'student' | 'instructor' — fixed; the published copy is built as the student one`,
  `    edition: 'student',`,
  1, 'edition state field');

/* The renderer for an instructor block draws nothing, so a block that some
   later edit reintroduces still cannot reach the page. */
art = replaceExactly(art,
  `    instr:   b => \`<div class="instr"><div class="instr-panel">
        <span class="note-h">\${md(b.head||'Instructor note')}</span>\${symLinks(md(b.html))}</div></div>\`,`,
  `    instr:   () => '',`,
  1, 'instructor block renderer');

/* The branch that would draw a question's teaching note is emptied too, so
   the words do not survive in the renderer. */
art = replaceExactly(art,
  '${q.teach?`<div class="instr"><div class="instr-panel"><span class="note-h">Teaching note</span>${md(q.teach)}</div></div>`:\'\'}',
  '', 1, 'question teaching-note renderer');

/* Nothing that names the removed edition may survive as something a reader
   can see. What is left is code and comments — a CSS rule, two stylesheet
   comments, an emptied check — none of which puts a character on the page.
   Each is listed by its own signature, so a new occurrence anywhere else
   stops the build. */
const RESIDUE = [
  /kept for the instructor edition \*\//,              /* stylesheet comment        */
  /body\[data-edition=instructor\]/,                   /* rules that select nothing */
  /instructor-only material/,                          /* stylesheet section head   */
  /S\.edition==='instructor'/                          /* a check that stays false  */
];
const leaks = [];
const lower = art.toLowerCase();
for (const word of ['instructor', 'presenter note', 'teaching note']) {
  let from = 0, i;
  while ((i = lower.indexOf(word, from)) !== -1) {
    const around = art.slice(Math.max(0, i - 70), i + 70).replace(/\s+/g, ' ');
    if (!RESIDUE.some(r => r.test(around))) leaks.push(around);
    from = i + word.length;
  }
}
if (leaks.length) {
  console.error(leaks.slice(0, 5).join('\n---\n'));
  fail(leaks.length + ' reference(s) to the instructor edition survived');
}

log('  · ' + instrBlocks + ' instructor blocks, ' + srcFields + ' source references, '
    + teachFields + ' teaching notes removed from ' + seen + ' content modules; 4 edition lines replaced');

/* --------------------------------------------------------- 5. assemble it */

fs.rmSync(SITE, { recursive: true, force: true });
fs.mkdirSync(SITE, { recursive: true });

const copy = (from, to) => {
  fs.copyFileSync(from, path.join(SITE, to));
  log('  · ' + to + '  ' + (fs.statSync(from).size / 1048576).toFixed(2) + ' MB');
};

log('Assembling site/');
fs.writeFileSync(path.join(SITE, ART), art);
log('  · ' + ART + '  ' + (art.length / 1048576).toFixed(2) + ' MB  (sanitised)');

/* The cover page, its backdrop, Figure 1 and the icon. The cover carries no
   document cards, so it must not link a PDF. */
const index = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
if (/\.pdf\b/i.test(index)) fail('the cover links a PDF, but the course publishes none');
fs.writeFileSync(path.join(SITE, 'index.html'), index);
log('  · index.html');
for (const f of ['backdrop.js', 'fig.js'])
  copy(path.join(__dirname, f), f);
copy(path.join(ROOT, 'assets', 'icon.svg'), 'icon.svg');

/* The Python runtime for the code pages' Run button, fetched and checked
   against pinned hashes by web/pyodide.js. */
execFileSync(process.execPath, [path.join(__dirname, 'pyodide.js'), path.join(SITE, 'pyodide')],
  { stdio: ['ignore', 'inherit', 'inherit'] });

/* ------------------------------------------------------------ 6. last look */

const published = fs.readdirSync(SITE, { recursive: true }).filter(f => !f.startsWith('pyodide')).sort();
const forbidden = published.filter(f => /instructor/i.test(f));
if (forbidden.length) fail('instructor material reached the site: ' + forbidden.join(', '));

/* A scan that does not depend on how a field was written: every published
   HTML and JS file is read as text, and a string-valued src or teach field in
   any spelling (spaced, quoted key), an instr block in any key order, or a
   reference in the form private records use, stops the build. */
const LEAK = [
  [/(?:^|[{,\s])['"]?(?:src|teach)['"]?\s*:\s*['"`]/, 'a string-valued src or teach field'],
  [/['"]?\bt['"]?\s*:\s*['"]instr['"]/, 'an instructor block'],
  [/\bCH\d+\s+[sw]\.\s*\d/, 'a slide reference'],
  [/\bSyllabus week\b/i, 'a syllabus reference'],
  [/\b(?:MT|Final|Midterm)\s*Q\d/, 'an examination reference'],
  [/\b(?:Goldsmith|Rappaport)\s+P\d/, 'a textbook problem reference'],
];
for (const f of published.filter(f => /\.(html|js)$/.test(f))) {
  let skipped = 0;
  /* KaTeX ships `src:h` and font `src:` rules that are not ours: drop its script and style bodies first */
  const text = fs.readFileSync(path.join(SITE, f), 'utf8')
    .replace(/<style>[\s\S]*?<\/style>/g, st => /\.katex\b/.test(st) && /@font-face/.test(st) ? '' : st)   /* only KaTeX's own stylesheet */
    .replace(/<script>[\s\S]*?<\/script>/g, s => {
      /* only the KaTeX library itself is skipped, recognised by its UMD header */
      if (/^<script>\s*!function\(e,t\)\{"object"==typeof exports&&"object"==typeof module\?module\.exports=t\(\)/.test(s)) { skipped++; return ''; }
      return s; });
  log('  · leak scan: ' + f + ', ' + skipped + ' KaTeX script(s) skipped');
  for (const [re, what] of LEAK) {
    const m = re.exec(text);
    if (m) fail(f + ' carries ' + what + ': ' + text.slice(Math.max(0, m.index - 40), m.index + 60).replace(/\s+/g, ' '));
  }
}

log('site/ holds ' + published.length + ' files: ' + published.join(', '));
