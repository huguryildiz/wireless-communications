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

  M0: [
    { n:'0', ids:['m0-howto'] }
  ],

  M1: [
    { n:'1.0', title:'Opening',                                 ids:['m1-open'] },
    { n:'1.1', title:'Wireless communications today',           ids:[
        'm1-hard','m1-link','m1-history','m1-gens','m1-spectrum','m1-terms'] },
    { n:'1.2', title:'Decibels, noise and the link budget',     ids:[
        'm1-db','m1-noise','m1-noise-b','m1-snr','m1-budget','m1-budget-b','m1-margin',
        'm1-ex-wifi','m1-ex-wifi-b','m1-real-budget','m1-lab-budget'] },
    { n:'1.3', title:'Path loss',                               ids:[
        'm1-scales','m1-mech','m1-friis','m1-friis-b','m1-freq','m1-ex-fspl',
        'm1-tworay','m1-tworay-b','m1-tworay-c','m1-logdist','m1-logdist-b','m1-exponents',
        'm1-hata','m1-indoor','m1-ex-radius','m1-ex-radius-b','m1-real-path','m1-lab-path'] },
    { n:'1.4', title:'Shadowing and coverage',                  ids:[
        'm1-scatter','m1-shadow','m1-shadow-b','m1-combined','m1-outage','m1-outage-b','m1-margin-tab',
        'm1-ex-edge','m1-ex-power','m1-ex-power-b','m1-cover','m1-cover-b','m1-cover-c','m1-ex-cover',
        'm1-real-shadow','m1-lab-outage'] },
    { n:'1.5', title:'Summary',                                 ids:['m1-chain','m1-quick','m1-synth'] }
  ],

  M2: [
    { n:'2.0', title:'Opening',                                 ids:['m2-open'] },
    { n:'2.1', title:'Multipath and fading',                    ids:[
        'm2-fast','m2-paths','m2-paths-b','m2-two','m2-phasor','m2-standing','m2-trace',
        'm2-iq-b','m2-iq-c','m2-rayleigh','m2-rayleigh-b','m2-fade','m2-margin','m2-ex-margin','m2-ex-margin-b',
        'm2-rician','m2-rician-b','m2-kfactor','m2-same','m2-which','m2-ex-rician','m2-real-fade','m2-lab-stat'] },
    { n:'2.2', title:'Doppler and time variation',              ids:[
        'm2-doppler','m2-doppler-b','m2-doppler-size','m2-ex-doppler','m2-spectrum','m2-spectrum-b','m2-fadefast',
        'm2-autocorr','m2-autocorr-b','m2-coherence','m2-ex-packet','m2-slowfast','m2-real-doppler','m2-lab-fading'] },
    { n:'2.3', title:'Delay spread and frequency selectivity',  ids:[
        'm2-echo','m2-pdp','m2-pdp-b','m2-typical','m2-filter','m2-filter-b','m2-bc','m2-bc-b','m2-ex-pdp','m2-ex-pdp-b',
        'm2-flat-f','m2-flat-t','m2-ex-systems','m2-four','m2-real-delay','m2-lab-delay'] },
    { n:'2.4', title:'Summary',                                 ids:['m2-chain','m2-quick','m2-synth'] }
  ]
};

/* ---- textbook anchors --------------------------------------------------
   Scene id to Goldsmith section. Trunking and handoff are developed in
   Rappaport, not Goldsmith; those scenes name Rappaport in a card and carry
   no anchor here. */
CONTENT.BOOK = {
  /* 1.1 · Goldsmith Ch. 1: history (1.1), systems (1.2), spectrum (1.3), challenges (1.6) */
  'm1-hard':'1.6', 'm1-link':'2.1, 2.2', 'm1-history':'1.1', 'm1-gens':'1.1.3', 'm1-spectrum':'1.3', 'm1-terms':'1.2.2',
  /* 1.2 · dBm and the link budget (2.3, footnote 3), SNR and P_min (2.2, 2.7.2).
     The kTB noise floor is not developed in the book's Chapter 2, so those scenes carry no anchor. */
  'm1-db':'2.3', 'm1-snr':'2.2, 2.7.2', 'm1-budget':'2.3', 'm1-budget-b':'2.2, 2.3', 'm1-margin':'2.7.2',
  'm1-ex-wifi':'2.3, 2.9.6', 'm1-ex-wifi-b':'2.3, 2.9.6', 'm1-real-budget':'2.3', 'm1-lab-budget':'2.3',
  /* 1.3 · free space (2.3), two rays (2.4), single slope (2.5.1), Hata (2.9.2), indoor (2.9.6) */
  'm1-scales':'2', 'm1-mech':'2.1, 2.8', 'm1-friis':'2.3', 'm1-friis-b':'2.3', 'm1-freq':'2.3', 'm1-ex-fspl':'2.3',
  'm1-tworay':'2.4', 'm1-tworay-b':'2.4', 'm1-tworay-c':'2.4', 'm1-logdist':'2.5.1', 'm1-logdist-b':'2.5.1',
  'm1-exponents':'2.5.1', 'm1-hata':'2.9.2', 'm1-indoor':'2.9.6', 'm1-ex-radius':'2.3, 2.5.1', 'm1-ex-radius-b':'2.5.1',
  'm1-real-path':'2.3, 2.4, 2.9', 'm1-lab-path':'2.5.1',
  /* 1.4 · shadowing (2.6), combined model (2.7.1), outage (2.7.2), coverage (2.7.3) */
  'm1-scatter':'2.6', 'm1-shadow':'2.6', 'm1-shadow-b':'2.6', 'm1-combined':'2.7.1',
  'm1-outage':'2.7.2', 'm1-outage-b':'2.7.2', 'm1-margin-tab':'2.7.2', 'm1-ex-edge':'2.7.2',
  'm1-ex-power':'2.7.2', 'm1-ex-power-b':'2.7.2', 'm1-cover':'2.7.3', 'm1-cover-b':'2.7.3', 'm1-cover-c':'2.7.3',
  'm1-ex-cover':'2.7.3', 'm1-real-shadow':'2.6, 2.7', 'm1-lab-outage':'2.7.2, 2.7.3',

  /* 2.1 · time-varying response and delay (3.1), narrowband model and Gaussian parts (3.2),
     correlation over a wavelength (3.2.1), envelope and power distributions (3.2.2) */
  'm2-fast':'3.2', 'm2-paths':'3.1', 'm2-paths-b':'3.1', 'm2-two':'3.1', 'm2-phasor':'3.2',
  'm2-trace':'3.2', 'm2-iq-b':'3.2', 'm2-iq-c':'3.2', 'm2-rayleigh':'3.2.2', 'm2-rayleigh-b':'3.2.2', 'm2-fade':'3.2.2',
  'm2-margin':'3.2.2', 'm2-ex-margin':'3.2.2', 'm2-ex-margin-b':'3.2.2', 'm2-rician':'3.2.2', 'm2-rician-b':'3.2.2',
  'm2-kfactor':'3.2.2', 'm2-which':'3.2.2', 'm2-ex-rician':'3.2.2', 'm2-real-fade':'3.2, 3.2.2', 'm2-lab-stat':'3.2.2',

  /* 2.2 · Doppler shift of a path (3.1), correlation and Doppler spectrum (3.2.1),
     block fading and the symbol against the coherence time (3.2.4), Doppler spread and coherence time (3.3.4) */
  'm2-doppler':'3.1', 'm2-doppler-b':'3.1', 'm2-doppler-size':'3.1', 'm2-ex-doppler':'3.1', 'm2-spectrum':'3.2.1',
  'm2-spectrum-b':'3.2.1', 'm2-fadefast':'3.2.1', 'm2-autocorr':'3.2.1', 'm2-autocorr-b':'3.2.1', 'm2-coherence':'3.3.4',
  'm2-ex-packet':'3.3.4', 'm2-slowfast':'3.2.4', 'm2-real-doppler':'3.2.1, 3.3.4', 'm2-lab-fading':'3.2.1, 3.3.4',

  /* 2.3 · delay and delay spread (3.1), the wideband model and ISI (3.3), power delay profile (3.3.2),
     coherence bandwidth and flat against selective fading (3.3.3) */
  'm2-echo':'3.1', 'm2-pdp':'3.3.2', 'm2-pdp-b':'3.3.2', 'm2-typical':'3.1', 'm2-filter':'3.3.3', 'm2-filter-b':'3.3.3',
  'm2-bc':'3.3.3', 'm2-bc-b':'3.3.3', 'm2-ex-pdp':'3.3.2', 'm2-ex-pdp-b':'3.3.2, 3.3.3', 'm2-flat-f':'3.3.3', 'm2-flat-t':'3.3, 3.3.2',
  'm2-ex-systems':'3.3.3', 'm2-real-delay':'3.1, 3.3.2, 3.3.3', 'm2-lab-delay':'3.3.3'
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
