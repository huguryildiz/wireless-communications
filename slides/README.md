# EE 414 lecture slides

These are the sources of the EE 414 · Wireless Communications lecture slides. The course has six chapters, and each chapter has one deck. The decks are published as Claude Slides artifacts. A one-slide index deck links to all of them.

The published artifact is the copy students open. This folder is the master copy: change a slide here, rebuild, and publish a new version of the same artifact so that its link stays the same.

[CHAPTER_MAP.md](CHAPTER_MAP.md) says which topics and which reference material belong to each chapter.

## Layout

| Path | What it holds |
| --- | --- |
| `src/chN/sec_*.py` | The slides of one chapter, written as Python functions that return slide HTML |
| `src/chN/lib.py`, `src/chN/make.py` | Slide helpers and the script that writes `part*.body.html` and `PLAN.md` |
| `src/chN/part*.body.html` | Generated slides of one chapter, joined in name order |
| `src/chN/OUTLINE.md` | The approved design of a chapter, written before its slides |
| `src/chN/PLAN.md`, `src/chN/DECK.md` | The slide plan generated from the slides, and the link and version of the published deck |
| `src/chN/values.py` | Every number a chapter shows, computed once and checked against its source (`python3 src/chN/values.py`) |
| `src/_template/` | Starting copies of `lib.py` and `make.py` for a new chapter |
| `src/tedu.head.html`, `src/*.css.html` | Fonts and the shared look (light, hybrid pen colours, academic style) |
| `src/tedu-logo.png` | University logo used on the covers |
| `vendor/katex.*` | KaTeX 0.16.11, inlined into each deck so that it needs no network |
| `assemble.py`, `inline.py`, `template_*.html` | Join a chapter into one HTML deck and inline its assets |
| `toprint.py`, `prev.sh`, `sheet.sh`, `shot.sh` | Render a deck to PDF, contact sheets or single-slide screenshots for checking |
| `conv/build_slides.py` | Convert a built HTML deck into the files of a Claude Slides artifact |

Generated files (`out/`, `pdf/`, `src/cN.body.html`) are not tracked.

## Sources and scope

This course has no lecture notes of its own. A deck is written from three inputs:

1. **The course plan** ([`../docs/course-plan.md`](../docs/course-plan.md)) decides the topics, their order, the formulas students use and the visual for each week.
2. **Reference material** in `../source/references/` (public lecture slides from other universities) shows how a topic is usually taught. It is private working material and is never redistributed.
3. **Textbooks** (Goldsmith, Rappaport) are used to check facts, numbers and scale factors.

Each chapter meets three targets, measured again after every change to its deck:

- **Coverage.** Every topic in the chapter's rows of the course plan has at least one slide.
- **Formulas.** A slide shows only formulas listed in the "Key formulas" column for its week. No derivations and no proofs.
- **Visuals.** At least two thirds of the teaching slides carry a figure, a diagram or a plot.

## Writing rules

- Write every slide in your own words and redraw every figure. Copy no sentence, table or image from the reference material or from a textbook. Most reference decks state no licence, so they are read, not reused.
- Every number on a slide (a path-loss exponent, a delay spread, an Erlang B value) is checked against a textbook or computed by a script. Note the check in the slide's `<aside>`.
- The audience is senior undergraduates. Each idea starts with a picture, and the formula comes after it, if at all. Link budgets and SIR are worked in dB.
- The deck title is `EE 414 · Ch. N · <Title>`. The footer is `EE 414 · Wireless Communications`. The logo is on the cover only.

## Start a new chapter

```bash
mkdir -p src/ch1 && cp src/_template/lib.py src/_template/make.py src/ch1/
```

Set `CRUMB` and `OPENER` in `src/ch1/lib.py`, write the section modules `sec_a.py`, `sec_b.py`, … (each with a `build()` function that returns a list of slide strings), and add their names to the `mods` tuple in `make.py`.

## Build one chapter

Run from this folder. Replace `1` with the chapter.

```bash
python3 src/ch1/make.py
cat src/tedu.head.html src/light.css.html src/hybrid.css.html src/acad.css.html src/ch1/part*.body.html > src/c1.body.html
python3 assemble.py src/c1 "EE 414 · Ch. 1"
python3 inline.py out/c1.html
./prev.sh c1
python3 conv/build_slides.py out/c1_slides --deck out/c1.html --title "EE 414 · Ch. 1 · <Title>" --prefix c1 --svgpath --theme tedu --light --acad --foot "EE 414 · Wireless Communications"
```

`prev.sh` prints the deck to PDF in a temporary folder; `./sheet.sh c1 1 9` then makes a 3×3 contact sheet of slides 1 to 9. Check for overflow below y ≈ 950, overlapping boxes, KaTeX errors and unreadable figures. `./shot.sh out/c1.html 3` takes a screenshot of one slide.

`build_slides.py` writes `project/deck.json`, `project/deck.css` and `project/slides/*.html` under the output folder, and the drawings as SVG files. Publish only the files that changed, in patch mode, to the existing artifact. A deck holds at most 512 files.

The drawings land in `svg/`, but slides refer to them as `project/ds/figs/assets/<name>.svg`: copy them there before publishing. The source cover has no logo; upload `src/tedu-logo.png` to the artifact and add it (`<img src="/_blob/<id>">`, top right) to the converted cover slide each time it is republished.

A transient Chrome failure in `build_slides.py` goes away on a retry.
