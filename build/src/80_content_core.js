/* ==========================================================================
   COURSE CONTENT — the shared constants every other content file reads.

   This file holds what is true of the course as a whole: its identity, the
   module list the contents rail filters on, the notation glossary, the
   conventions fixed for the whole artifact, and the textbook mark.

   Addresses and textbook anchors are not here. They are declared once in
   `89_sections.js` and derived onto the scenes at load time.
   ========================================================================== */
const CONTENT = {

  META: {
    course:'Wireless Communications',
    title:'Wireless Communications',
    version:'0.1',
    language:'Academic English',
    /* The conventions panel shows these, in the order a reader meets them.
       The course works its numbers in dB, so the dB scale and the noise floor
       are the conventions a reader needs most often. */
    conventions:{
      db:'A power ratio in decibels is $10\\log_{10}$ of the ratio. A power in dBm is in decibels above $1$ mW, so $1$ W is $30$ dBm. Logarithms are base ten throughout.',
      budget:'Path loss $PL$ is a positive number of dB. Received power is $P_r=P_t+G_t+G_r-PL$, with powers in dBm and gains and losses in dB.',
      noise:'Thermal noise power is $kTB$. At $T=290$ K it is $-174$ dBm in each hertz of bandwidth, plus the receiver noise figure.',
      snr:'SNR is the average received signal power over the noise power, in dB. $E_b/N_0$ is the energy per bit over the noise density.'
    }
  },

  MODULES: [
    { id:'M0', title:'Opening' },
    { id:'M1', title:'Introduction and Radio Propagation' },
    { id:'M2', title:'Fading and Multipath' },
    { id:'M3', title:'Modulation and Diversity in Fading' },
    { id:'M4', title:'Equalization and OFDM' },
    { id:'M5', title:'Spread Spectrum and Multiple Access' },
    { id:'M6', title:'Cellular Systems and Next-Generation Networks' }
  ],

  /* ---- the textbook mark ----
     The short form that prefixes every rendered anchor, and the full statement
     of what it points into. Course chapter numbers and textbook chapter
     numbers differ, so an anchor is never rendered as a bare number. */
  BOOKMARK:'AG',
  BOOKREF:'Goldsmith, <i>Wireless Communications</i>, draft of March 2020 for Stanford EE359',

  /* On screen the mark is an open book drawn as inline SVG in `currentColor`,
     because the artifact is one offline file and fetches nothing. */
  BOOKICON:
    '<svg class="ebicon" viewBox="0 0 16 16" width="11" height="11" aria-hidden="true" focusable="false">'
  + '<path d="M8 4.4C7.2 3.5 6 3 4.6 3H2v9.1h2.6c1.4 0 2.6.5 3.4 1.4" '
  + 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>'
  + '<path d="M8 4.4C8.8 3.5 10 3 11.4 3H14v9.1h-2.6c-1.4 0-2.6.5-3.4 1.4" '
  + 'fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>'
  + '<path d="M8 4.4v9.1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
  + '</svg>',

  /* ---- notation glossary; every symbol defined once, linked from prose ----
     `go` names the scene where the symbol is introduced. An entry with no `go`
     is one whose scene is not written yet. Each module adds its own entries
     with Object.assign. */
  GLOSS: {
  },

  /* ---- practice questions ----
     Not part of the first version. The engine reads both, so they stay
     declared and empty. */
  DRILL: [],
  DRILLTYPES: {}
};
