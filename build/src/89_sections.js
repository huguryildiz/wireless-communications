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
        'm1-ex-wifi','m1-ex-wifi-b','m1-real-budget','m1-lab-budget','m1-code-budget'] },
    { n:'1.3', title:'Path loss',                               ids:[
        'm1-scales','m1-mech','m1-friis','m1-friis-b','m1-freq','m1-ex-fspl',
        'm1-tworay','m1-tworay-b','m1-tworay-c','m1-logdist','m1-logdist-b','m1-exponents',
        'm1-hata','m1-indoor','m1-ex-radius','m1-ex-radius-b','m1-real-path','m1-lab-path','m1-code-path'] },
    { n:'1.4', title:'Shadowing and coverage',                  ids:[
        'm1-scatter','m1-shadow','m1-shadow-b','m1-combined','m1-outage','m1-outage-b','m1-margin-tab',
        'm1-ex-edge','m1-ex-power','m1-ex-power-b','m1-cover','m1-cover-b','m1-cover-c','m1-ex-cover',
        'm1-real-shadow','m1-lab-outage','m1-code-shadow'] },
    { n:'1.5', title:'Summary',                                 ids:['m1-chain','m1-quick','m1-synth'] }
  ],

  M2: [
    { n:'2.0', title:'Opening',                                 ids:['m2-open'] },
    { n:'2.1', title:'Multipath and fading',                    ids:[
        'm2-fast','m2-paths','m2-paths-b','m2-two','m2-phasor','m2-standing','m2-trace',
        'm2-iq-b','m2-iq-c','m2-rayleigh','m2-rayleigh-b','m2-fade','m2-margin','m2-ex-margin','m2-ex-margin-b',
        'm2-rician','m2-rician-b','m2-kfactor','m2-same','m2-which','m2-ex-rician','m2-real-fade','m2-lab-stat','m2-code-fade'] },
    { n:'2.2', title:'Doppler and time variation',              ids:[
        'm2-doppler','m2-doppler-b','m2-doppler-size','m2-ex-doppler','m2-spectrum','m2-spectrum-b','m2-fadefast',
        'm2-autocorr','m2-autocorr-b','m2-coherence','m2-ex-packet','m2-slowfast','m2-real-doppler','m2-lab-fading','m2-code-doppler'] },
    { n:'2.3', title:'Delay spread and frequency selectivity',  ids:[
        'm2-echo','m2-pdp','m2-pdp-b','m2-typical','m2-filter','m2-filter-b','m2-bc','m2-bc-b','m2-ex-pdp','m2-ex-pdp-b',
        'm2-flat-f','m2-flat-t','m2-ex-systems','m2-four','m2-real-delay','m2-lab-delay','m2-code-delay'] },
    { n:'2.4', title:'Summary',                                 ids:['m2-chain','m2-quick','m2-synth'] }
  ],

  M3: [
    { n:'3.0', title:'Opening',                                 ids:['m3-open'] },
    { n:'3.1', title:'Modulation and error rates in fading',    ids:[
        'm3-bits', 'm3-const', 'm3-snr', 'm3-noise', 'm3-bpsk', 'm3-bpsk-b', 'm3-qam', 'm3-qam-b',
        'm3-curves', 'm3-ex-price', 'm3-ex-price-b', 'm3-fadesnr', 'm3-berinst', 'm3-avg', 'm3-avg-b',
        'm3-deep', 'm3-awgn-ray', 'm3-penalty', 'm3-higher', 'm3-higher-b', 'm3-ex-link', 'm3-ex-link-b',
        'm3-outage', 'm3-outage-b', 'm3-ex-outage', 'm3-ex-outage-b', 'm3-which', 'm3-real-fade',
        'm3-lab-ber', 'm3-code-ber'] },
    { n:'3.2', title:'Diversity',                               ids:[
        'm3-idea', 'm3-both', 'm3-both-b', 'm3-sources', 'm3-space', 'm3-ex-phone', 'm3-ex-phone-b',
        'm3-struct', 'm3-sc', 'm3-sc-b', 'm3-mrc', 'm3-mrc-b', 'm3-mrc-gain', 'm3-egc', 'm3-egc-b',
        'm3-three', 'm3-which-comb', 'm3-mrc-ber', 'm3-mrc-ber-b', 'm3-gain', 'm3-dim', 'm3-compare',
        'm3-ex-far', 'm3-ex-far-b', 'm3-real-div', 'm3-lab-div', 'm3-code-div'] },
    { n:'3.3', title:'Summary',                                 ids:['m3-chain', 'm3-quick', 'm3-synth'] }
  ],

  M4: [
    { n:'4.0', title:'Opening',                                 ids:['m4-open'] },
    { n:'4.1', title:'ISI and equalization',                    ids:[
        'm4-echo','m4-model','m4-sum','m4-floor','m4-rule','m4-ex-links','m4-ex-links-b','m4-eye','m4-eye-b',
        'm4-idea','m4-inverse','m4-zf','m4-zf-b','m4-nenh','m4-mmse','m4-mmse-b','m4-eye-after','m4-ber','m4-ber-b',
        'm4-ex-snr','m4-ex-snr-b','m4-train','m4-ex-span','m4-real-eq','m4-lab-eq','m4-code-eq'] },
    { n:'4.2', title:'OFDM',                                    ids:[
        'm4-split','m4-split-b','m4-orth','m4-orth-b','m4-spacing','m4-ex-wifi','m4-ex-wifi-b','m4-chain','m4-dft','m4-fft',
        'm4-echo-ofdm','m4-cp','m4-cp-b','m4-cp-c','m4-onetap','m4-prefix-len','m4-ex-cp','m4-ex-cp-b','m4-pilots',
        'm4-papr','m4-papr-b','m4-cfo','m4-cfo-b','m4-lte-grid','m4-lte-num','m4-ex-lte','m4-nr','m4-nr-b','m4-ex-nr','m4-ex-nr-b',
        'm4-real-ofdm','m4-lab-of','m4-code-ofdm'] },
    { n:'4.3', title:'Summary',                                 ids:['m4-wrap','m4-quick','m4-synth'] }
  ],
  M5: [
    { n:'5.0', title:'Opening',                                 ids:['m5-open'] },
    { n:'5.1', title:'Spread spectrum',                         ids:[
        'm5-what','m5-mult','m5-despread','m5-mseq','m5-gain','m5-jam','m5-jam-b','m5-ex-gain','m5-ex-gps','m5-ex-gps-b',
        'm5-chips','m5-isi','m5-rake','m5-hop','m5-slowfast','m5-hopjam','m5-bt','m5-ex-bt','m5-dsfh','m5-real-ss','m5-lab-ss','m5-code-ss'] },
    { n:'5.2', title:'Multiple access',                         ids:[
        'm5-sep','m5-orth','m5-orth-b','m5-two','m5-offset','m5-random','m5-ber','m5-ex-cap','m5-nearfar','m5-pc','m5-async',
        'm5-ex-async','m5-std','m5-ovsf','m5-ex-sf','m5-ex-sf-b','m5-grid','m5-fdma','m5-tdma','m5-gsm','m5-ex-gsm','m5-ofdma',
        'm5-aloha','m5-saloha','m5-ex-aloha','m5-csma','m5-compare','m5-real-ma','m5-lab-cd','m5-code-cd'] },
    { n:'5.3', title:'Summary',                                 ids:['m5-wrap','m5-quick','m5-synth'] }
  ],
  M6: [
    { n:'6.0', title:'Opening', ids:['m6-open'] },
    { n:'6.1', title:'The cellular concept', ids:['m6-why','m6-reuse','m6-cluster','m6-cluster-b','m6-ex-carriers','m6-cochannel','m6-sir','m6-ex-sir','m6-sir-n','m6-ex-minn','m6-ex-minn-b','m6-real','m6-sector','m6-ex-sector','m6-ex-sector-b','m6-split','m6-ex-split','m6-real-reuse','m6-lab-reuse','m6-code-reuse'] },
    { n:'6.2', title:'Handoff and trunking', ids:['m6-ho','m6-ho-margin','m6-ho-margin-b','m6-ho-shadow','m6-ho-guard','m6-ho-guard-b','m6-ex-ho','m6-trunk','m6-traffic','m6-ex-traffic','m6-blocking','m6-erlang-b','m6-erlang-b-b','m6-chart','m6-ex-channels','m6-ex-channels-b','m6-eff','m6-ex-pool','m6-real-trunk','m6-lab-erlang','m6-code-erlang'] },
    { n:'6.3', title:'Capacity, 4G, 5G and 6G', ids:['m6-cover','m6-cover-b','m6-ex-city','m6-ex-city-b','m6-limited','m6-project','m6-gens','m6-lte','m6-nr-aims','m6-bands','m6-ex-mmw','m6-ex-mmw-b','m6-beam','m6-beam-b','m6-steer','m6-mimo','m6-net','m6-6g','m6-real-5g','m6-lab-beam','m6-code-beam'] },
    { n:'6.4', title:'Summary', ids:['m6-wrap','m6-quick','m6-synth'] }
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
  'm2-spectrum-b':'3.2.1', 'm2-fadefast':'3.2.3', 'm2-autocorr':'3.2.1', 'm2-autocorr-b':'3.2.1', 'm2-coherence':'3.3.4',
  'm2-ex-packet':'3.3.4', 'm2-slowfast':'3.2.4', 'm2-real-doppler':'3.2.1, 3.3.4', 'm2-lab-fading':'3.2.1, 3.3.4',

  /* 2.3 · delay and delay spread (3.1), the wideband model and ISI (3.3), power delay profile (3.3.2),
     coherence bandwidth and flat against selective fading (3.3.3) */
  'm2-echo':'3.1', 'm2-pdp':'3.3.2', 'm2-pdp-b':'3.3.2', 'm2-typical':'3.1', 'm2-filter':'3.3.3', 'm2-filter-b':'3.3.3',
  'm2-bc':'3.3.3', 'm2-bc-b':'3.3.3', 'm2-ex-pdp':'3.3.2', 'm2-ex-pdp-b':'3.3.2, 3.3.3', 'm2-flat-f':'3.3.3', 'm2-flat-t':'3.3, 3.3.2',
  'm2-ex-systems':'3.3.3', 'm2-real-delay':'3.1, 3.3.2, 3.3.3', 'm2-lab-delay':'3.3.3',

  /* 3.1 · signal space and amplitude-phase constellations (5.3, 5.3.2, 5.3.3), SNR per bit (6.1.1),
     error rates of BPSK and QPSK (6.1.2) and of MQAM (6.1.4), outage (6.3.1), average error rate (6.3.2),
     Craig's form of Q (6.2). The exact Gray bit error rate of 16-QAM and its Rayleigh average are derived
     in the scenes from (6.18)-(6.22) and (6.60) and carry the section anchor only. */
  'm3-bits':'5.3', 'm3-const':'5.3.2, 5.3.3', 'm3-snr':'6.1.1', 'm3-noise':'6.1.1', 'm3-bpsk':'6.1.2', 'm3-bpsk-b':'6.1.2',
  'm3-qam':'6.1.4', 'm3-qam-b':'6.1.4', 'm3-curves':'6.1.2, 6.1.4', 'm3-ex-price':'6.1.2, 6.1.4', 'm3-ex-price-b':'6.1.4',
  'm3-fadesnr':'6.3', 'm3-berinst':'6.3.2', 'm3-avg':'6.2, 6.3.2', 'm3-avg-b':'6.3.2', 'm3-deep':'6.3.2', 'm3-awgn-ray':'6.3.2',
  'm3-penalty':'6.3.2', 'm3-higher':'6.3.2', 'm3-higher-b':'6.3.2', 'm3-ex-link':'6.1.2, 6.3.2', 'm3-ex-link-b':'6.3.2',
  'm3-outage':'6.3.1', 'm3-outage-b':'6.3.1', 'm3-ex-outage':'6.3.1', 'm3-ex-outage-b':'6.3.1', 'm3-which':'6.3',
  'm3-real-fade':'6.1, 6.3', 'm3-lab-ber':'6.1, 6.3.1, 6.3.2',

  /* 3.2 · independent fading paths (7.1), receiver model, array gain and diversity order (7.2.1), selection (7.2.2),
     equal-gain (7.2.4), maximal-ratio (7.2.5), moment generating functions (7.4.1), correlation over a distance (3.2.1) */
  'm3-idea':'7.1', 'm3-both':'7.2.2', 'm3-both-b':'7.2.2', 'm3-sources':'7.1', 'm3-space':'3.2.1, 7.1', 'm3-ex-phone':'7.1', 'm3-ex-phone-b':'7.1, 3.3.4',
  'm3-struct':'7.2.1', 'm3-sc':'7.2.2', 'm3-sc-b':'7.2.2', 'm3-mrc':'7.2.5', 'm3-mrc-b':'7.2.5', 'm3-mrc-gain':'7.2.5',
  'm3-egc':'7.2.4', 'm3-egc-b':'7.2.4', 'm3-three':'7.2', 'm3-which-comb':'7.2', 'm3-mrc-ber':'7.2.5', 'm3-mrc-ber-b':'6.2, 7.4.1',
  'm3-gain':'7.1, 7.2.1', 'm3-dim':'7.2.2, 7.2.5', 'm3-compare':'7.2', 'm3-ex-far':'7.2.5', 'm3-ex-far-b':'2.5.1, 7.2.5',
  'm3-real-div':'7.1, 7.2', 'm3-lab-div':'7.2',

  /* 4.1 · ISI and the error floor (6.5), the sampled model (11.3, eq 11.4), noise enhancement (11.1),
     linear equalizers (11.4), zero-forcing (11.4.1), MMSE (11.4.2), training and tracking (11.8).
     The eye diagram, the GSM burst and the LTE and NR numbers are not in the draft and carry no anchor. */
  'm4-echo':'6.5', 'm4-model':'11.3', 'm4-sum':'11.3', 'm4-floor':'6.5', 'm4-rule':'11, 12.1', 'm4-ex-links':'11', 'm4-ex-links-b':'11',
  'm4-idea':'11.4', 'm4-inverse':'11.1', 'm4-zf':'11.4.1', 'm4-zf-b':'11.4.1', 'm4-nenh':'11.1, 11.4.1', 'm4-mmse':'11.4.2',
  'm4-mmse-b':'11.4.2', 'm4-ber':'11.4', 'm4-ber-b':'11.4', 'm4-ex-snr':'11.4', 'm4-ex-snr-b':'11.4', 'm4-train':'11.8',
  'm4-ex-span':'11', 'm4-real-eq':'11.1, 11.4', 'm4-lab-eq':'11.4.1, 11.4.2',

  /* 4.2 · multiple carriers (12.1), overlapping subchannels (12.2), frequency equalization (12.3.2), pilots (12.3.1),
     the DFT (12.4.1), the cyclic prefix (12.4.2), OFDM (12.4.3), peak-to-average power ratio (12.5.1),
     frequency offset (12.5.2), Wi-Fi (12.6) */
  'm4-split':'12.1', 'm4-split-b':'12.1', 'm4-orth':'12.2', 'm4-orth-b':'12.2', 'm4-spacing':'12.2',
  'm4-ex-wifi':'12.6', 'm4-ex-wifi-b':'12.6', 'm4-chain':'12.4.3', 'm4-dft':'12.4.1', 'm4-fft':'12.4.1',
  'm4-echo-ofdm':'12.4.2', 'm4-cp':'12.4.2', 'm4-cp-b':'12.4.2', 'm4-cp-c':'12.4.1', 'm4-onetap':'12.3.2, 12.4.3',
  'm4-prefix-len':'12.4.2', 'm4-ex-cp':'12.4.2', 'm4-ex-cp-b':'12.4.2', 'm4-pilots':'12.3.1, 12.6',
  'm4-papr':'12.5.1', 'm4-papr-b':'12.5.1', 'm4-cfo':'12.5.2', 'm4-cfo-b':'12.5.2', 'm4-real-ofdm':'12.5.1, 12.6', 'm4-lab-of':'12.4.2',

  /* 5.1 · Goldsmith Ch. 13: principles (13.1), DSSS model (13.2.1), codes (13.2.2), RAKE (13.2.4), FHSS (13.3),
     multiuser FHSS and Bluetooth (13.5). The GPS numbers, the chip resolution, the Bluetooth channel plan
     and the hop tables are not in the draft and carry no anchor. */
  'm5-what':'13.1', 'm5-mult':'13.2.1', 'm5-despread':'13.2.1', 'm5-mseq':'13.2.2', 'm5-gain':'13.1', 'm5-jam':'13.1',
  'm5-jam-b':'13.1', 'm5-ex-gain':'13.1', 'm5-chips':'13.2.1, 13.2.4', 'm5-isi':'13.2.1, 13.2.2', 'm5-rake':'13.2.4',
  'm5-hop':'13.1, 13.3', 'm5-slowfast':'13.1', 'm5-hopjam':'13.3', 'm5-bt':'13.5', 'm5-ex-bt':'13.5', 'm5-dsfh':'13.1',
  'm5-real-ss':'13.1, 13.2', 'm5-lab-ss':'13.1, 13.2.1',

  /* 5.2 · multiuser DSSS (13.4.1 codes, 13.4.2 downlink, 13.4.3 uplink), multiple access (14.2), random access (14.3),
     power control (14.4). OVSF codes and the standards numbers are not in the draft and carry no anchor. */
  'm5-sep':'13.4', 'm5-orth':'13.4.1', 'm5-orth-b':'13.4.1', 'm5-two':'13.4.2', 'm5-offset':'13.4.3',
  'm5-random':'13.4.1, 13.4.2', 'm5-ber':'13.4.2', 'm5-ex-cap':'13.4.2', 'm5-nearfar':'13.4.3', 'm5-pc':'14.4',
  'm5-async':'13.4.3', 'm5-ex-async':'13.4.3, 14.2.3', 'm5-std':'14.2.3', 'm5-grid':'14.2', 'm5-fdma':'14.2.1',
  'm5-tdma':'14.2.2', 'm5-gsm':'14.2.2', 'm5-ex-gsm':'14.2', 'm5-ofdma':'14.2.1', 'm5-aloha':'14.3.1',
  'm5-saloha':'14.3.2', 'm5-ex-aloha':'14.3.2', 'm5-csma':'14.3.3', 'm5-compare':'14.2, 14.3', 'm5-real-ma':'14.2, 14.3',
  'm5-lab-cd':'13.4.1, 13.4.2',
  'm6-why':'15.1', 'm6-reuse':'15.2', 'm6-cluster':'15.2', 'm6-cluster-b':'15.2', 'm6-cochannel':'15.3', 'm6-sir':'15.3.1', 'm6-ex-sir':'15.3.1', 'm6-sir-n':'15.3.1', 'm6-ex-minn':'15.3.1', 'm6-ex-minn-b':'15.3.1', 'm6-real':'15.3', 'm6-sector':'15.4', 'm6-ex-sector':'15.4', 'm6-ex-sector-b':'15.4', 'm6-split':'15.1', 'm6-ex-split':'15.1', 'm6-real-reuse':'15.2', 'm6-lab-reuse':'15.2, 15.3.1', 'm6-ho':'1.2.2, 15.1', 'm6-cover':'2.3, 2.5.1', 'm6-cover-b':'2.3, 2.5.1', 'm6-limited':'15.1', 'm6-ex-city-b':'15.1', 'm6-gens':'1.1.3', 'm6-ex-mmw':'2.3', 'm6-ex-mmw-b':'7.3.1', 'm6-beam':'10.9', 'm6-steer':'10.9', 'm6-mimo':'14.9', 'm6-lab-beam':'10.9'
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
