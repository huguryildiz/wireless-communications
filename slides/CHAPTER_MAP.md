# Chapter map

Which weeks, topics and reference files belong to each chapter. The topics and formulas themselves are in [`../docs/course-plan.md`](../docs/course-plan.md). Reference files are under `../source/references/`, which is private and not tracked.

| Ch. | Title | Weeks | Reference decks (read, not reused) | Textbook check |
| --- | --- | --- | --- | --- |
| 1 | Introduction and Radio Propagation | 1–3 | `ottawa/Lec_1`, `Lec_2`, `Lec_2_noise`, `Lec_3`, `Lec_3B`, `Lec_4` (shadowing part); `stanford_ee359/lecture1`–`4` | Goldsmith Ch 1, 2 |
| 2 | Fading and Multipath | 4–5 | `ottawa/Lec_4` (fading part), `Lec_5`; `stanford_ee359/lecture4`–`7`; `nyu_wirelesscomm/Unit03_Fading` | Goldsmith Ch 3 |
| 3 | Modulation and Diversity in Fading | 6–7 | `ottawa/Lec_8`, `Lec_10`, `Lec_11`; `stanford_ee359/lecture10`–`12` | Goldsmith Ch 5, 6, 7 |
| 4 | Equalization and OFDM | 8–9 | `nyu_eq.pdf` (NYU Digital Comm Unit 08); `stanford_ee359/lecture16`–`18` | Goldsmith Ch 11, 12 |
| 5 | Spread Spectrum and Multiple Access | 10–11 | `stanford_ee359/lecture18`, `19` | Goldsmith Ch 13, 14 |
| 6 | Cellular Systems and Next-Generation Networks | 12–14 | `ottawa/Lec_12`, `Lec_1` (generations); `pitt4.pdf`, `pitt4_2.pdf`; `ubc.pdf`; `stanford_ee359/lecture19`; `nyu_wirelesscomm/Unit08_Beamforming` | Goldsmith Ch 15; Rappaport Ch 3 |

## Not yet in `source/references/`

- PySDR chapters used in the plan: https://pysdr.org
- Rappaport textbook. Chapter 1 checks used the Stanford EE359 draft of Goldsmith (December 2019), not the 2005 edition; its table numbers differ.

## Where the reference files come from

The folder is not tracked, so a fresh clone has to fetch it again.

- `ottawa/`: https://www.site.uottawa.ca/~sloyka/elg4179/
- `stanford_ee359/`: `pdfs/lectureN.pdf` from https://web.stanford.edu/class/ee359/lectures.html
- `nyu_wirelesscomm/`: the `lectures/` folder of https://github.com/sdrangan/wirelesscomm
- `nyu_eq.pdf`: Unit 08 of https://github.com/sdrangan/digitalcomm
- `pitt4.pdf`, `pitt4_2.pdf`: https://sites.pitt.edu/~dtipper/2700/
- `ubc.pdf`: https://people.ece.ubc.ca/~edc/7860/lectures/lec15.pdf
