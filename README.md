# EE 414 · Wireless Communications

Lecture slides and an interactive learning artifact for EE 414 Wireless Communications, a senior undergraduate elective in electrical engineering at TED University.

The course covers radio propagation, fading, diversity, equalization, OFDM, spread spectrum, multiple access, cellular systems, trunking and next-generation networks. It is taught with many figures and few formulas.

## Chapters

| Ch. | Title | Weeks |
| --- | --- | --- |
| 1 | Introduction and Radio Propagation | 1–3 |
| 2 | Fading and Multipath | 4–5 |
| 3 | Modulation and Diversity in Fading | 6–7 |
| 4 | Equalization and OFDM | 8–9 |
| 5 | Spread Spectrum and Multiple Access | 10–11 |
| 6 | Cellular Systems and Next-Generation Networks | 12–14 |

The weekly plan, with the formulas and the visual for each week, is in [`docs/course-plan.md`](docs/course-plan.md).

## Repository layout

```text
slides/    slide sources, build scripts and the converter to Claude Slides
build/     the interactive artifact: sources in build/src/, the build script and the browser checks
dist/      the built artifact; never edited by hand
assets/    the course icon
demos/     short Python demos run in class (numpy, scipy, matplotlib)
docs/      the course plan and the artifact design record
source/    private reference material; not tracked and never redistributed
```

How to write and build a deck is in [`slides/README.md`](slides/README.md). The artifact is built with `cd build && node build.js`, which needs only Node.js; its design is in [`docs/artifact-plan.md`](docs/artifact-plan.md).

## Requirements

Python 3, Google Chrome and poppler (`pdftoppm`, `pdftocairo`). KaTeX is vendored, so a build needs no network.

The demos need the packages in `requirements.txt`:

```bash
/opt/homebrew/bin/python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
```

## Licence

The scripts are under the MIT License ([`LICENSE`](LICENSE)). The course content is under CC BY-NC-SA 4.0 ([`LICENSE-CONTENT`](LICENSE-CONTENT)). Third-party components are listed in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
