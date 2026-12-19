/* ==========================================================================
   NUMBERING — the contents address of every scene, and its textbook anchor.

   The address (`sec`) says where a scene sits in this course: chapter,
   section, scene. The anchor (`book`) says where the same material is
   developed at length in the course textbook, Goldsmith's Wireless
   Communications. It is a reference only: no sentence and no figure is taken
   from the book.

   Both are declared once, here, and derived onto the scene objects at load
   time by `applyNumbering`. No scene file carries either field.

   Course chapter numbers follow the six slide decks, not the textbook:
   course Chapter 4 (equalization and OFDM) is textbook Chapters 11 and 12.
   The mark in `CONTENT.BOOKMARK` keeps the two apart on the page.
   ========================================================================== */
(function(){

/* ---- chapters ----------------------------------------------------------
   `flat:true` marks a chapter with no section level. Chapter 0 is the course
   opening. */
CONTENT.CHAPTERS = [
  { n:'0', module:'M0', title:'Opening', flat:true },
  { n:'1', module:'M1', title:'Introduction and radio propagation' },
  { n:'2', module:'M2', title:'Fading and multipath' },
  { n:'3', module:'M3', title:'Modulation and diversity in fading' },
  { n:'4', module:'M4', title:'Equalization and OFDM' },
  { n:'5', module:'M5', title:'Spread spectrum and multiple access' },
  { n:'6', module:'M6', title:'Cellular systems and next-generation networks' }
];

/* ---- sections ----------------------------------------------------------
   Per module, in scene order: the section number, its title and the scene
   ids it holds. The cover takes no address. A module whose scenes are not
   written yet has no entry. */
CONTENT.SECTIONS = {
};

/* ---- textbook anchors --------------------------------------------------
   Scene id to Goldsmith section. Trunking and handoff are developed in
   Rappaport, not Goldsmith; those scenes name Rappaport in a card and carry
   no anchor here. */
CONTENT.BOOK = {
};

/* ---- derivation --------------------------------------------------------
   Hangs `sec` and `book` on every scene object, and returns the chapter view
   the contents surfaces render from. Addresses are computed rather than
   written down twice, so a section that gains a scene renumbers by itself and
   cannot drift out of step with the declaration.

   Three id shapes take a space of their own rather than an ordinal, because
   they are not teaching scenes: a laboratory (`*-lab-*`) takes `L`, a code
   page (`*-code-*`) takes `C` after its section, and the question scene of a
   module takes `Q1`.

   A converted module names a laboratory after the section it closes: the one
   in section 2.4 is Laboratory 2.4 and has the address 2.4.L, and two in one
   section take a and b in declared order. Its scene file writes `{lab}` where
   the number goes, in `nav`, `title`, `keywords` and the text of its blocks,
   and it is filled in here. A module not yet converted keeps its letters and
   numbers its laboratories through the chapter (3.L1, 3.L2). The single
   letters in code (`{t:'lab', id:'B'}`) are internal keys either way. */
function nameLab(s){
  const fill = t => typeof t === 'string' ? t.split('{lab}').join(s.lab) : t;
  s.nav = fill(s.nav); s.title = fill(s.title); s.keywords = fill(s.keywords);
  (s.blocks||[]).forEach(b=>{ if(b.text) b.text = fill(b.text); if(b.html) b.html = fill(b.html); });
}
window.applyNumbering = function(scenes){
  const byId = {};
  scenes.forEach(s=>{ byId[s.id] = s; });

  return CONTENT.CHAPTERS.map(ch=>{
    const secs = CONTENT.SECTIONS[ch.module] || [];
    let labN = 0;
    const out = { n:ch.n, title:ch.title, module:ch.module, flat:!!ch.flat, sections:[] };

    /* The questions close the chapter: they are worked after the teaching
       scenes. The scene is listed where it occurs, so it is collected from the
       scene array rather than from the declaration. */
    const q = { drill:byId[ch.module.toLowerCase()+'-drill'] };
    if(q.drill) q.drill.sec = ch.n+'.Q1';

    secs.forEach(sec=>{
      const entries = [];
      let ord = 0, labK = 0;
      const named = sec.ids.filter(id=>/-lab-/.test(id) && byId[id] && /\{lab\}/.test(byId[id].title||''));
      sec.ids.forEach(id=>{
        const s = byId[id];
        if(!s){ console.error('numbering: no scene with id '+id); return; }
        if(named.includes(id)){
          const suf = named.length > 1 ? 'abcdefgh'[labK++] : '';
          s.lab = sec.n+suf;
          s.sec = sec.n+'.L'+suf;
          nameLab(s);
        }
        else s.sec = /-lab-/.test(id)  ? ch.n+'.L'+(++labN)
                   : /-code-/.test(id) ? sec.n+'.C'
                   : ch.flat           ? ch.n+'.'+(++ord)
                   :                     sec.n+'.'+(++ord);
        s.book = CONTENT.BOOK[id];
        entries.push(s);
      });
      out.sections.push({ n:sec.n, title:sec.title, scenes:entries });
    });

    out.q = q;
    return out;
  });
};

})();
