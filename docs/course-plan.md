# EE 414 Wireless Communications: Course Plan

This plan groups the EE 414 catalog topics into six chapters over 14 teaching weeks of 3 hours each. Chapters 1 and 2 describe the wireless channel. Chapters 3 and 4 show how a link copes with that channel. Chapters 5 and 6 move to many users and cellular systems. The midterm comes after Chapter 3.

Digital modulation is a prerequisite (EE 312), so Chapter 3 only revises it and moves quickly to performance in fading.

Main textbook: A. Goldsmith, *Wireless Communications*, Cambridge University Press, 2005 (catalog recommended reading). Chapter numbers in the "Goldsmith" column refer to this book. Second reference for trunking and handoff: T. S. Rappaport, *Wireless Communications: Principles and Practice*, Chapter 3.

## Teaching approach

The course is for senior undergraduates. It explains each idea with a picture first and uses only a few formulas.

- **Picture first.** Each new idea starts with a plot, an animation or a measured signal. The formula comes after the picture, if at all.
- **Few formulas.** Each week lists the formulas students must use (the "Key formulas" column). The slide decks show no derivations; the interactive artifact shows each derivation in full for self-study. Derivations are not examined. Students read results from curves and tables.
- **Numbers in dB.** Link budgets, path loss and SIR are done in dB, with addition and subtraction only.
- **One demo each week.** A short Python or MATLAB demo in class shows the effect live: the instructor changes one parameter and the class watches the plot change.
- **Exams match the approach.** Questions ask students to read a plot, compute a link budget, choose a reuse factor or use an Erlang B table. No proofs.
- **Graduate slides for figures only.** Stanford and NYU decks contain heavy math. Use their figures and diagrams, not their derivations.

## Chapters at a glance

| Chapter | Title | Weeks | CLO |
|---|---|---|---|
| 1 | Introduction and Radio Propagation | 1–3 | 1, 5, 6 |
| 2 | Fading and Multipath | 4–5 | 1 |
| 3 | Modulation and Diversity in Fading | 6–7 | 1, 3 |
| – | Midterm exam (Chapters 1–3) | | |
| 4 | Equalization and OFDM | 8–9 | 3 |
| 5 | Spread Spectrum and Multiple Access | 10–11 | 3, 4 |
| 6 | Cellular Systems and Next-Generation Networks | 12–14 | 2, 5, 6 |

## Weekly topics

Catalog terms are in bold.

### Chapter 1. Introduction and Radio Propagation

| Week | Topic | Key formulas | Visuals and demos | Goldsmith | Slide sources |
|---|---|---|---|---|---|
| 1 | Course overview. Wireless system history, 1G to 6G, spectrum, block diagram of a wireless link | None | Spectrum allocation chart; timeline of generations; photos of base stations and antennas | Ch 1 | Ottawa L1, Stanford L1 |
| 2 | **Mobile radio wave propagation**: free-space and two-ray models, empirical path-loss models, noise and link budget | dB conversion; Friis equation in dB; log-distance path loss; link budget sum | Received power vs. distance plot (free space vs. two-ray); link budget worked as a table | Ch 2.1–2.6 | Ottawa L2, L3, L3B; Stanford L2; PySDR "Noise and Random Variables", "Link Budgets" |
| 3 | **Shadowing**: log-normal model, combined path loss and shadowing, outage probability, cell **coverage** area | Path loss + shadowing margin in dB; outage read from a Q-function table | Scatter plot of measured path loss around the mean line; coverage map coloured by received power | Ch 2.7–2.9 | Ottawa L4; Stanford L3 |

### Chapter 2. Fading and Multipath

| Week | Topic | Key formulas | Visuals and demos | Goldsmith | Slide sources |
|---|---|---|---|---|---|
| 4 | **Fading** and **multipath** (narrowband): Rayleigh and Rician fading, Doppler, coherence time | Doppler shift; coherence time ≈ 1 / Doppler | Animation of many waves adding at a moving receiver; received power vs. time showing deep fades; Rayleigh histogram | Ch 3.1–3.2 | Ottawa L4; Stanford L4, L5; PySDR "Multipath Fading" |
| 5 | Wideband multipath: delay spread, coherence bandwidth, frequency-selective and time-varying channels | Coherence bandwidth ≈ 1 / delay spread | Power delay profile plot; channel frequency response that is flat vs. one with notches | Ch 3.3–3.4 | Ottawa L5; Stanford L6 |

### Chapter 3. Modulation and Diversity in Fading

| Week | Topic | Key formulas | Visuals and demos | Goldsmith | Slide sources |
|---|---|---|---|---|---|
| 6 | **Modulation techniques** (short review) and their error rates in AWGN and in fading, outage | Read BER from curves; SNR in dB | Constellation diagrams with noise (BPSK, QPSK, 16-QAM); BER curves for AWGN vs. Rayleigh on one plot | Ch 5, Ch 6 | Ottawa L8, L10; Stanford L9, L10; PySDR "Digital Modulation" |
| 7 | **Diversity**: selection, equal-gain and maximal-ratio combining | Diversity gain read from BER curves | Two fading signals and their combination over time; BER curves for 1, 2 and 4 branches | Ch 7 | Ottawa L11; Stanford L11 |

Midterm exam: Chapters 1–3.

### Chapter 4. Equalization and OFDM

| Week | Topic | Key formulas | Visuals and demos | Goldsmith | Slide sources |
|---|---|---|---|---|---|
| 8 | **Equalization**: ISI, zero-forcing and MMSE equalizers | Symbol time vs. delay spread rule | Eye diagram before and after the equalizer; pulses smearing into each other | Ch 11 | NYU Digital Comm Unit 08 (figures) |
| 9 | **Multicarrier modulation** and **OFDM**: subcarriers, cyclic prefix, why the FFT is used, OFDM in LTE and 5G NR | Subcarrier spacing; symbol time; cyclic prefix length > delay spread | Subcarrier spectra side by side; time-frequency resource grid of LTE / 5G NR | Ch 12 | Stanford L16, L17; NYU Digital Comm Unit 08 (figures) |

### Chapter 5. Spread Spectrum and Multiple Access

| Week | Topic | Key formulas | Visuals and demos | Goldsmith | Slide sources |
|---|---|---|---|---|---|
| 10 | **Spread spectrum**: DSSS, FHSS, processing gain | Processing gain = spread bandwidth / data rate | Spectrum before and after spreading; frequency-hopping pattern on a time-frequency grid | Ch 13 | Stanford L18, L19 |
| 11 | **Multiple access schemes**: **FDMA**, **TDMA**, **CDMA**, OFDMA, random access; advantages and limits of each | None | One time-frequency diagram per scheme; comparison table students fill in | Ch 14 | Stanford L18, L19 |

### Chapter 6. Cellular Systems and Next-Generation Networks

| Week | Topic | Key formulas | Visuals and demos | Goldsmith | Slide sources |
|---|---|---|---|---|---|
| 12 | **Fundamentals of cellular communications**: **frequency reuse**, cluster size, co-channel **interference** and SIR, sectoring, cell splitting, **handoff** | Cluster size N = i² + ij + j²; SIR approximation | Hexagonal cell maps with reuse patterns; drive-test style plot of signal from two base stations crossing at handoff | Ch 15 | Ottawa L12; Pitt Slides 4 and 4_2 |
| 13 | **Trunking theory**: traffic in Erlangs, grade of service, Erlang B; system **capacity** and **coverage** design | Traffic A = call rate × holding time; Erlang B read from table or chart | Erlang B chart; worked capacity example for a city | Rappaport Ch 3 | Pitt Slides 4; UBC lec15 |
| 14 | **Next-generation wireless networks**, **systems and standards**: 4G LTE, **5G** NR (mmWave, massive MIMO and beamforming at system level), **6G** directions. Group design presentations | None | Beam patterns from an antenna array; 5G network architecture diagram | – | Ottawa L1 (generations); NYU Wireless Unit 08 (beamforming figures); PySDR "Beamforming & DOA" |

## Catalog coverage check

Every catalog term appears in at least one chapter.

| Catalog term | Chapter (week) |
|---|---|
| Mobile radio wave propagation | 1 (2) |
| Shadowing | 1 (3) |
| Fading, multipath | 2 (4, 5) |
| Interference | 6 (12) |
| Diversity | 3 (7) |
| Fundamentals of cellular communications, frequency reuse, handoff | 6 (12) |
| Spread spectrum | 5 (10) |
| Equalization | 4 (8) |
| Modulation techniques | 3 (6) |
| Multicarrier modulation, OFDM | 4 (9) |
| Multiple access: FDMA, TDMA, CDMA | 5 (11) |
| Trunking theory | 6 (13) |
| Coverage, capacity | 1 (3), 6 (13) |
| Next-generation networks, systems and standards, 5G and 6G | 1 (1), 6 (14) |

## Slide sources

| Short name | Link | Level | Licence |
|---|---|---|---|
| Ottawa L1–L12 | https://www.site.uottawa.ca/~sloyka/elg4179/ | Undergraduate | None stated: use as reference only |
| Stanford L1–L20 | https://web.stanford.edu/class/ee359/lectures.html | Graduate | None stated: use as reference only |
| NYU Wireless | https://github.com/sdrangan/wirelesscomm | Graduate | Free to use with citation |
| NYU Digital Comm | https://github.com/sdrangan/digitalcomm | Graduate | Free to use with citation |
| Pitt Slides 4, 4_2 | https://sites.pitt.edu/~dtipper/2700/2700_Slides4.pdf | Graduate | None stated: use as reference only |
| UBC lec15 | https://people.ece.ubc.ca/~edc/7860/lectures/lec15.pdf | Graduate | None stated: use as reference only |
| PySDR | https://pysdr.org | Undergraduate | CC BY-NC-SA 4.0: free for non-commercial teaching with attribution |

## Gaps to watch

- No open slide set found covers handoff in depth. Pitt Slides 4 mentions it only briefly, so Week 12 needs your own slides or Rappaport Ch 3.
- Goldsmith is math-heavy for undergraduates. Assign only the descriptive parts of each chapter, or use Rappaport for reading.
- The weekly demos do not exist yet. They need to be written, about 14 short Python or MATLAB scripts.
- CLO 6 (group design) has no lecture source. It needs a project brief, for example a 5G small-cell deployment with a link budget, a reuse plan and an Erlang B capacity estimate.
