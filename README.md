<!-- markdownlint-disable MD033 MD041 -->

<p align="center">
  <img src="assets/icon.svg" alt="Wireless Communications logo" width="120" height="120">
</p>

<h1 align="center">Wireless Communications</h1>

<p align="center">
  <strong>Interactive Lecture Artifact</strong><br>
  <sub>An interactive deck and a set of lecture slides for the senior undergraduate wireless communications course I teach to electrical engineering students.</sub>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/HTML_%C2%B7_JavaScript-0b1220?style=for-the-badge&logo=javascript&logoColor=F7DF1E" alt="HTML and JavaScript">
  <img src="https://img.shields.io/badge/KaTeX-0b1220?style=for-the-badge&logo=latex&logoColor=4FBECE" alt="KaTeX">
  <img src="https://img.shields.io/badge/NumPy_%C2%B7_SciPy-0b1220?style=for-the-badge&logo=numpy&logoColor=4DABCF" alt="NumPy and SciPy">
  <img src="https://img.shields.io/badge/Playwright-0b1220?style=for-the-badge&logo=playwright&logoColor=45BA4B" alt="Playwright">
  <a href="https://wireless-communications.huguryildiz.com/"><img src="https://img.shields.io/badge/wireless--communications.huguryildiz.com-0b1220?style=for-the-badge&logo=vercel&logoColor=white" alt="Live site"></a>
  <a href="https://github.com/huguryildiz/wireless-communications/actions/workflows/checks.yml"><img src="https://img.shields.io/github/actions/workflow/status/huguryildiz/wireless-communications/checks.yml?branch=main&style=for-the-badge&label=checks" alt="Checks"></a>
</p>

<h3 align="center">
  <a href="#what-this-is">Overview</a>
  &nbsp;·&nbsp;
  <a href="#topics">Topics</a>
  &nbsp;·&nbsp;
  <a href="#repository-layout">Architecture</a>
  &nbsp;·&nbsp;
  <a href="#building">Building</a>
  &nbsp;·&nbsp;
  <a href="#checks">Checks</a>
</h3>

---

## What this is

The course is taught from a single HTML document that works as both a lecture deck and a study
guide. Each scene reveals one idea at a time, so a derivation can be followed step by step, whether
it is projected in the lecture room or read alone before an exam. Every derivation is shown in full.

The course runs from radio propagation and the link budget, through fading, diversity, equalization
and OFDM, to spread spectrum, multiple access and cellular networks. Its one question is how a radio
link keeps working when the channel fades, spreads the signal in time and is shared with other users.

Alongside the scenes, the artifact contains:

- **Laboratories.** Each has controls for a link, a channel or a receiver; moving one updates the plot and the numbers beside it, computed from the definitions at that moment.
- **Laser pointer and whiteboard.** The Laser button steps the pointer through three states — off, a red dot, and a dot that leaves ink behind it. Pressing `A` draws on the slide, and pressing `W` opens a whiteboard over the page.

The same course also has six lecture slide decks, one per chapter, built from `slides/`. The slides
carry the figures and the formulas students use and show no derivations.

## Topics

| Module | Title | Topics |
| --- | --- | --- |
| 0 | Using the course artifact | How to move through scenes · the tools · the keyboard shortcuts |
| 1 | Introduction and radio propagation | Wireless systems today · decibels, noise and the link budget · free-space and two-ray path loss · empirical path-loss models · shadowing, outage and cell coverage |
| 2 | Fading and multipath | Multipath and the received envelope · Rayleigh and Rician fading · Doppler and coherence time · delay spread and coherence bandwidth · flat and frequency-selective fading |
| 3 | Modulation and diversity in fading | Error rates of BPSK, QPSK and QAM in noise · average error rate and outage in Rayleigh fading · diversity · selection, equal-gain and maximal-ratio combining |
| 4 | Equalization and OFDM | Intersymbol interference · the eye diagram · zero-forcing and MMSE equalizers · OFDM, the FFT and the cyclic prefix · peak power · Wi-Fi, LTE and 5G NR numerology |
| 5 | Spread spectrum and multiple access | Direct-sequence and frequency-hopping spread spectrum · processing gain · the RAKE receiver · CDMA, near-far and power control · FDMA, TDMA and OFDMA · ALOHA and CSMA |
| 6 | Cellular systems and next-generation networks | The cellular concept and frequency reuse · co-channel interference · handoff and trunking · cell splitting and sectoring · capacity, 4G, 5G and 6G |

## How students use it

Students open the course at its site address and work there. Reading progress is kept in the reader's
own browser and is not sent anywhere. The site has no sign-in. Its cover page counts visits and
clicks on its links with GoatCounter, which sets no cookies and stores no personal data; the
artifact sends nothing.

The artifact is built as the instructor copy. The published site carries the student one: the site
build removes the instructor material from the file itself, so it cannot be revealed in a browser.

Press `?` inside the artifact for the keyboard shortcuts.

## Repository layout

```text
build/     the artifact: sources in build/src/, the build script, and the browser checks
slides/    the slide sources, build scripts and the converter to Claude Slides
verify/    Python scripts that recompute every numerical result independently
demos/     short Python demos run in class
web/       the public site and the script that assembles it
docs/      the course plan and the artifact design record
dist/      generated output; never edited by hand
assets/    the course icon
source/    private reference material; not tracked and never redistributed
```

`build/src/` is a set of numbered files concatenated in order. Content is data: scenes and laboratories
are plain JavaScript objects, and one renderer and one plotting module draw them. Figures are drawn at
render time, so they always follow the current light or dark theme.

## Building

Node.js is the only requirement for the artifact. KaTeX is vendored into the sources, so nothing is
installed and nothing is fetched from the network.

```bash
cd build && node build.js                              # the artifact
node web/build-site.js                                 # the public site, in site/
```

The artifact build is byte-reproducible. If a rebuild from unchanged sources changes the output, that
difference needs to be explained before anything ships.

The site is hosted on Vercel as static files. On each deploy `vercel.json` runs `node web/build-site.js`,
which rebuilds the artifact, removes the instructor material from the published copy, and assembles the
cover page and the artifact in `site/`. After a site build, `cd build && node pw.js ../web/sitecheck.js`
walks the published artifact and checks the cover's figure, links and facts.

The numerical checks and the demos use a local Python environment:

```bash
/opt/homebrew/bin/python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

How to write and build a slide deck is in [`slides/README.md`](slides/README.md). The decks also need
Google Chrome and poppler (`pdftoppm`, `pdftocairo`).

## Checks

Before a release, the sources pass a chain of checks. Browser checks render every scene and look for
overflow, damaged mathematics and labels that collide with a drawn curve, and they drive every
laboratory control in both themes. Python scripts in `verify/` recompute every number the course
states. The browser checks run through `build/pw.js`, which locates the local Playwright install (set
`PW_PATH` if it is elsewhere). Report the result a run actually printed, not a remembered one.

## Reporting errors

If you find a mistake in a scene, a figure or a slide, please open an issue on
[GitHub Issues](https://github.com/huguryildiz/wireless-communications/issues). Say where it is (the
scene title or the slide number), what is wrong, and, if it is a display problem, which browser and
theme you used. A screenshot helps.

## Conventions

These are fixed for the whole course and stated in the artifact where a reader first meets them.

- Powers are in dBm, gains and losses in dB, and path loss is a positive number of dB.
- Noise is white and Gaussian with two-sided power spectral density `N₀/2`, unless a scene says otherwise.
- Thermal noise power is `kTB`, which is −174 dBm per hertz at `T = 290 K`. With `N₀ = kT`, the noise power in a bandwidth `B` is `N₀B`.

## Design

The visual language, the colour roles of signals and the figure rules are in [`DESIGN.md`](DESIGN.md).
The audience, purpose and constraints are in [`PRODUCT.md`](PRODUCT.md). The weekly plan, with the
formulas and the visual for each week, is in [`docs/course-plan.md`](docs/course-plan.md).

## Sources

The course has no lecture notes of its own. The content is written in the course's own words, with
A. Goldsmith, *Wireless Communications*, as the authority for section numbers, notation and scope;
section numbers follow the March 2020 draft of its second edition. Trunking and handoff also follow
T. S. Rappaport, *Wireless Communications: Principles and Practice*, Chapter 3. Public lecture material
from other universities was read for coverage only. No textbook or reference text, table or figure is
quoted, reproduced or redistributed.

**Reference textbooks**

- A. Goldsmith, *Wireless Communications*. Cambridge, UK: Cambridge University Press, 2005.
- T. S. Rappaport, *Wireless Communications: Principles and Practice*, 2nd ed. Upper Saddle River, NJ: Prentice Hall, 2002.

## Citing

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25451615.svg)](https://doi.org/10.5281/zenodo.25451615)

Cite the [20 December 2026 snapshot](https://doi.org/10.5281/zenodo.25451616) to identify this exact archive. The [project DOI](https://doi.org/10.5281/zenodo.25451615) covers all versions.

If you use this material in teaching or research, please cite it. The citation metadata is in
[`CITATION.cff`](CITATION.cff), and GitHub's **Cite this repository** button in the repository sidebar
gives it in APA and BibTeX. In BibTeX:

```bibtex
@misc{yildiz_wireless_communications,
  author       = {Y{\i}ld{\i}z, H{\"u}seyin U{\u{g}}ur},
  title        = {Wireless Communications: An Interactive Lecture Artifact},
  year         = {2026},
  version      = {0.1},
  howpublished = {\url{https://wireless-communications.huguryildiz.com/}},
  note         = {Source: \url{https://github.com/huguryildiz/wireless-communications}}
}
```

Please cite the version you used. When a new version is released, the version number in
`CITATION.cff` changes with it.

## License

The repository separates original course content from original software.

- **Course content** (scenes, laboratories, worked examples, slides, figures and the authored material
  in the generated files) is licensed under
  [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). See `LICENSE-CONTENT`.
- **Software** (the build pipeline, renderer, plotting code, checks, slide pipeline and demos) is
  licensed under the MIT License. See `LICENSE`.
- **Generated HTML files** combine both, plus third-party components, and each part keeps its own
  license.

KaTeX, the backdrop shader on the public page and the TED University logo keep their own terms; see `THIRD_PARTY_NOTICES.md`. Material in
`source/` is third-party and is covered by neither project license.

Suggested attribution:

> Hüseyin Uğur Yıldız, *Wireless Communications*, https://huguryildiz.com/
