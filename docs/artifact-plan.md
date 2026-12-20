# Interactive artifact: design record

This file says what the EE 414 interactive artifact is, what its first version holds, and how it is built. The weekly topics, formulas and visuals it teaches are in [`course-plan.md`](course-plan.md). The audience and the teaching approach are in [`../PRODUCT.md`](../PRODUCT.md).

## What it is

The artifact is one offline HTML file, `dist/Wireless_Communications.html`. It works both as a lecture deck and as a study guide. Each scene is one slide: a title, one figure and two to four short cards. A laboratory is a scene with controls: the student moves a slider and the plot and the numbers beside it change at once.

It is the seventh course built on the shared engine of the sibling course repositories under `~/Documents/GitHub` (`digital-communications`, `communication-systems` and four others). The look and the navigation (contents rail, search, glossary, light and dark themes, laser pointer, whiteboard, phone layout) come from that engine unchanged.

## First version

The first version holds three parts:

- **Scenes.** The six chapters, plus a short opening module. Their content comes from this course's own slide decks.
- **Laboratories.** About one for each week, built from the Python demos in `demos/`.
- **Code pages.** Each section with a laboratory closes with a code page: three short programs in MATLAB and Python that print the numbers of the section's worked examples. On the published site the Python runs in the browser.

Each chapter closes with a practice-question scene (`m<N>-drill`) after its summary. These parts are left for later versions: lecture notes and PDF editions, and the public site. The engine already supports them, so adding them later needs no change to the design.

## Teaching rules

The artifact follows the same content and design rules as the sibling courses. The slide decks and the artifact teach the same topics in two different ways:

- **The slide decks** keep the approach in `PRODUCT.md`: a picture first, only the formulas in the course plan's "Key formulas" column, and no derivations.
- **The artifact** shows every derivation in full, as the sibling artifacts do. It starts from the definition or the model, shows each step on its own line, and states the result at the end. A scene still opens with its figure.

So `DESIGN.md` and the content rules are taken from `communication-systems` unchanged, apart from the parts that name that course. Every derivation follows Goldsmith (or Rappaport for trunking and handoff) and is checked against the book.

## Modules

| Module | Chapter | Weeks | Textbook |
| --- | --- | --- | --- |
| M0 | Opening: what wireless adds to digital communications, how to use the artifact | – | – |
| M1 | Introduction and Radio Propagation | 1–3 | Goldsmith Ch 1, 2 |
| M2 | Fading and Multipath | 4–5 | Goldsmith Ch 3 |
| M3 | Modulation and Diversity in Fading | 6–7 | Goldsmith Ch 5, 6, 7 |
| M4 | Equalization and OFDM | 8–9 | Goldsmith Ch 11, 12 |
| M5 | Spread Spectrum and Multiple Access | 10–11 | Goldsmith Ch 13, 14 |
| M6 | Cellular Systems and Next-Generation Networks | 12–14 | Goldsmith Ch 15; Rappaport Ch 3 |

Module numbers equal the chapter numbers of the slide decks, so a student sees "Chapter 3" in both.

Textbook anchors point to the March 2020 draft of Goldsmith, *Wireless Communications*, that Stanford EE359 posts for its students. Its chapters match the 2005 catalog edition, but its section, equation and table numbers differ, so every anchor is looked up in the draft. The engine prints one textbook mark per course. Trunking and handoff (M6) are developed in Rappaport, not in Goldsmith, so those sections name Rappaport in a card and carry no anchor.

## Laboratories

Each laboratory re-implements one demo from `demos/` in JavaScript. The planned set:

| Module | Laboratory | From demo |
| --- | --- | --- |
| M1 | Received power against distance (path-loss exponent, frequency, transmit power) | `ch1_pathloss.py` |
| M1 | Shadowing margin and outage | `ch1_outage.py` |
| M2 | Rayleigh fading against time and speed | `ch2_fading.py` |
| M2 | Delay spread and the channel frequency response | `ch2_delay.py` |
| M3 | BER in AWGN and in Rayleigh fading | `ch3_ber.py` |
| M3 | Diversity combining with 1, 2 and 4 branches | `ch3_diversity.py` |
| M4 | Equalizer and the eye diagram | `ch4_equalizer.py` |
| M4 | OFDM subcarriers and the cyclic prefix | `ch4_ofdm.py` |
| M5 | Spreading and processing gain | `ch5_dsss.py` |
| M5 | CDMA with several users | `ch5_cdma.py` |
| M6 | Frequency reuse and SIR | `ch6_reuse.py` |
| M6 | Erlang B and trunking | `ch6_erlang.py` |
| M6 | Array beam pattern | `ch6_beam.py` |

## Sources and checks

- **Scene text** comes from the slide sources in `slides/src/chN/`. Those are already in this course's own words. The artifact adapts them to the scene layout; it does not copy from the reference decks.
- **Reference decks** (Stanford, NYU, Ottawa and the others in `source/references/`) are used only as a coverage checklist and as ideas for figures. No sentence, table or image is copied from them, and every figure is redrawn.
- **Numbers.** Every number a scene states has a PASS/FAIL line in `verify/`. The verify scripts recompute each value on their own, from `slides/src/chN/values.py` where the value is already there. They never call the artifact's JavaScript, so the check is independent of the code it checks.
- **Laboratories** are checked by the engine's laboratory gates: `labtest.js` and `labwalk.js` on the 1920×1080 stage in both themes, and `mcheck.js` on the phone layout. Each laboratory's numbers are also compared with the Python demo it comes from, at a few named control settings.

## Build

- `build/` holds the sources (`build/src/`, numbered files concatenated in order) and the build script. `node build/build.js` writes `dist/Wireless_Communications.html`. Node.js is the only requirement, and the build needs no network.
- The engine is copied from `communication-systems`, whose textbook mark and verify layout are configurable per course. The shared engine files stay identical to the siblings where the siblings keep them identical (`40_core.js` is byte-identical in all of them). Sibling repositories are read only from here: a fix to shared machinery found here is reported, and it goes into the siblings only when the owner asks.
- The built artifact in `dist/` is committed together with the sources that produced it, as in the sibling courses. A rebuild from unchanged sources must leave the file unchanged.

## Order of work

1. Copy the engine and an empty course skeleton, build it and check it in a browser.
2. Take `DESIGN.md` and the content rules from `communication-systems`, changing only the parts that name that course.
3. Write M0 and M1 with its two laboratories as the pilot. The owner reviews M1, and once approved it is the reference for the other modules.
4. Write M2 to M6 on the M1 pattern, one module at a time, each built, checked and reviewed before the next starts.
