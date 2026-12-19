# Wireless Communications — operating instructions

This file is authoritative for routine work. `AGENTS.md` links to it so Codex and Claude share one root contract.

## What this repository is

The EE 414 · Wireless Communications course at TED University, a senior undergraduate elective. It has two deliverables: six Claude Slides decks, one per chapter, built from `slides/`, and an interactive artifact, `dist/Wireless_Communications.html`, built from `build/`. The artifact's scope, modules and laboratories are in `docs/artifact-plan.md`.

## Facts

- The topics, their order, the formulas students use and the visual for each week are fixed in `docs/course-plan.md`. A change to the plan is the owner's decision.
- How to write and build a deck, and the three targets each chapter meets (coverage, formulas, visuals), are in `slides/README.md`.
- Which topics and reference files belong to each chapter is in `slides/CHAPTER_MAP.md`.
- The audience and the teaching approach are in `PRODUCT.md`. Read it before writing a slide.

## Sources

- The course has no lecture notes of its own. `source/references/` holds public lecture slides from other universities. It is private, never tracked and never redistributed.
- Write every slide in your own words and redraw every figure. Copy no sentence, table or image from a reference deck or a textbook.
- Check every number on a slide against a textbook or a script. Do not invent references, values or results.

## Design

- The slide look (fonts, colours, cover, footer) comes from `slides/src/*.css.html` and `slides/src/tedu.head.html`, copied from `digital-communications/slides`. Keep the two courses visually the same.
- When a design question is not settled here, take the answer from `~/Documents/GitHub/digital-communications/slides` (its README, source and built decks). Read it only; never edit that repository from here.
- The artifact's visual design is in `DESIGN.md`, taken unchanged from the sibling courses. Its content, figure, source and build rules are in `.claude/rules/`. Read `DESIGN.md` and the matching rule file before writing a scene or a laboratory.

## Working loop

- For a slide change: rebuild the chapter, render it with `prev.sh` and `sheet.sh`, and inspect the contact sheets before reporting.
- Run `git status` before committing. Stage only task-owned paths. No pull requests and no AI attribution in commits.
- For an artifact change: `cd build && node build.js`, then `node pw.js shot.js <scene-id>` and look at the image in `shots/`. Run `node pw.js qa.js` before reporting.
- `source/`, `slides/out/`, `slides/pdf/`, generated `slides/src/c*.body.html` and `shots/` are never committed.
- `dist/Wireless_Communications.html` is committed together with the sources that produced it. The build is byte-reproducible: a rebuild from unchanged sources must leave it unchanged.
- The artifact engine comes from the sibling course repositories (`communication-systems`, `digital-communications`). Read them only; never edit them from here. A fix to shared engine code found here is reported to the owner.
