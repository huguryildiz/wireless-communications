/* ==========================================================================
   Module 0 — the course opening.

   For now it holds only the cover, so the skeleton builds and opens. The
   opening scenes are written with the Chapter 1 pilot.
   ========================================================================== */
(function(){

const SC = [
/* The cover takes no address. It is left out of `CONTENT.SECTIONS`, and an
   address is derived only for a scene that is declared there. */
{ id:'title', module:'M0', nav:'Title', title:'Wireless Communications',
  keywords:'title cover version', steps:0, blocks:[
  {t:'stack', style:'justify-content:center;flex:1;align-items:flex-start', items:[
    {t:'eyebrow', text:'Interactive learning artifact · Chapters 1–6'},
    {t:'title', level:1, text:'Wireless Communications'},
    {t:'lede', text:'A radio link loses power with distance, fades as the receiver moves, and shares its band with other users. The course shows how each of these effects is measured, and how a link and a cellular network are designed around them.'}
  ]}
]},
{ id:'m0-howto', module:'M0', nav:'Using the course artifact', title:'Using the course artifact',
  objective:'Explain the controls, the textbook anchors and the fixed conventions.',
  keywords:'help navigation laser board privacy conventions anchors textbook goldsmith',
  slide:true, steps:0, blocks:[
  {t:'eyebrow', text:'Opening'},
  {t:'title', text:'Using the Course Artifact'},
  {t:'grid', cols:3, gap:'30px 28px', style:'flex:1;min-height:0;grid-auto-rows:1fr;', items:[
    [{t:'note', kind:'def', head:'Navigation', html:'<kbd>→</kbd> or <kbd>space</kbd> gives the next state, and <kbd>←</kbd> goes back one. <kbd>↑</kbd> and <kbd>↓</kbd> move a whole scene, and <kbd>Home</kbd> returns to the title.'}],
    [{t:'note', kind:'def', head:'Keys', html:'<kbd>M</kbd> map, <kbd>/</kbd> search, <kbd>G</kbd> glossary, <kbd>?</kbd> help. <kbd>P</kbd> laser, <kbd>A</kbd> pen on the slide, <kbd>W</kbd> board, <kbd>D</kbd> light or dark.'}],
    [{t:'note', kind:'def', head:'Laboratories', html:'Most teaching sections end with a laboratory. Every number it shows is computed from the formulas of that section as you move a control.'}],
    [{t:'note', kind:'def', head:'Derivations', html:'Each formula is derived on a scene of its own, one step to a line, after the scene that uses it.'}],
    [{t:'note', kind:'warn', head:'Textbook anchors', html:'An open book and a number such as <b>AG 2.7.2</b> give the matching section of Goldsmith, <em>Wireless Communications</em>. Its chapter numbers differ from this course\'s.'}],
    [{t:'note', kind:'warn', head:'Conventions', html:'Powers in dBm, gains and losses in dB, and $P_r=P_t+G_t+G_r-PL$. Thermal noise is $-174$ dBm per hertz at $290$ K. $Q(z)$ is the Gaussian tail.'}]
  ]},
  {t:'note', kind:'ok', head:'Privacy and offline use', html:'The artifact is one file. It uses no network and keeps your progress only on this device. <button class="btn" data-act="reset" style="margin-left:14px">Reset progress</button>'}
]}
];
window.SCENES_M0 = SC;
})();
