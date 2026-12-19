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
]}
];
window.SCENES_M0 = SC;
})();
