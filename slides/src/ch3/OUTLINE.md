# Chapter 3 · Modulation and Diversity in Fading · slide outline

This is the design of the Chapter 3 deck, written before any slide. It covers Weeks 6 and 7 of [`docs/course-plan.md`](../../../docs/course-plan.md). Once the slides exist, `make.py` writes `PLAN.md` from them; this outline stays as the approved design.

Kinds: cover, contents, opener, teaching, example, demo, practice, summary. "Visual" names the figure the slide is built around. "Formula" names the only formula on the slide; a dash means none. "Check" names where a number on the slide is verified.

Allowed formulas (course plan): SNR in dB and reading BER from curves (Week 6); diversity gain read from BER curves (Week 7). Week 7 also names the three combiners, so each combiner is stated by its one-line rule (selection takes the largest branch SNR, equal-gain adds co-phased amplitudes, maximal-ratio adds the branch SNRs). No Alamouti, no transmit diversity, no integrals. BER and outage values are read from plots and tables, never computed by students.

Source for checked numbers: Goldsmith, *Wireless Communications* (2005), Chapter 6 (error rates in AWGN) and Chapter 7 (diversity). The copy read is not in the repository, so every formula of the book that a number depends on is coded in `values.py` and each curve is also checked by Monte Carlo simulation (BPSK, 16-QAM, Rayleigh with 1, 2 branches; MRC, EGC and selection). Known values (BPSK needs 6.8 dB for 1e-3 in AWGN, about 24 dB in Rayleigh) are asserted.

Conventions: BER curves use the average SNR per bit, $E_b/N_0$, in dB. BPSK and QPSK have the same BER at the same SNR per bit. 16-QAM is Gray coded and uses the standard nearest-neighbour approximation. Fading is slow, flat Rayleigh from Chapter 2.

Target: 49 slides. Week 6 has 24 (with cover and contents), Week 7 has 25.

## Section 1 · Modulation in a noisy channel (Week 6, first part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | cover | Modulation and Diversity in Fading | | | – | |
| 2 | contents | What this chapter covers | Four sections; the question: how do we send bits reliably when the channel fades? | Section list | – | |
| 3 | opener | Modulation in a noisy channel | | | – | |
| 4 | teaching | From bits to symbols | A mapper groups k bits into one symbol, a point with an I and a Q value; the carrier carries I and Q | Block diagram bits → mapper → I/Q → carrier | – | |
| 5 | teaching | Three constellations | BPSK 1 bit, QPSK 2 bits, 16-QAM 4 bits per symbol; more points means more bits and closer points; Gray labels | Three constellation diagrams | – | |
| 6 | teaching | Noise smears the points | At the same SNR per bit the 16-QAM clouds touch while BPSK stays apart | Three noisy scatter plots, simulated | – | Simulated |
| 7 | teaching | SNR in dB | SNR as a ratio and in dB; a doubling is +3 dB; per bit vs per symbol (16-QAM symbol SNR is 6 dB above per-bit SNR) | dB ruler with points | SNR(dB) = 10 log10(SNR) | Script |
| 8 | teaching | Reading a BER curve | BER falls steeply with SNR in AWGN (waterfall); read the SNR needed for 1e-3 | BER curves for BPSK/QPSK and 16-QAM, with read-off lines | – | Script, Monte Carlo |
| 9 | example | The price of more bits · Example 1 | 16-QAM needs about 3.7 dB more than QPSK at BER 1e-3 and carries twice the bits | Curves with markers + worked steps | – | Script |
| 10 | summary | Summary · Modulation in a noisy channel | | Cards | – | |

## Section 2 · Error rates and outage in fading (Week 6, second part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 11 | opener | Error rates and outage in fading | | | – | |
| 12 | teaching | The SNR moves with the fade | Chapter 2's trace becomes an SNR trace: the SNR at the receiver is the average SNR plus the fade in dB | Rayleigh trace, average SNR 20 dB, fades marked | – | Simulated |
| 13 | teaching | One curve, many SNRs | At each moment the instantaneous SNR sits on the AWGN curve; the BER follows the fade | Two stacked traces: SNR(t) and BER(t) on a log axis | – | Simulated |
| 14 | teaching | Deep fades dominate the average | The average BER is the average of a very uneven trace; most of it comes from the few moments in deep fades | Bar chart: share of the average BER by instantaneous-SNR band | – | Script |
| 15 | teaching | AWGN against Rayleigh | Same average SNR, very different BER: the Rayleigh curve is a straight, slow slope | BPSK BER curves, AWGN vs Rayleigh, one plot | – | Script, Monte Carlo |
| 16 | teaching | Reading the gap | At BER 1e-3 about 6.8 dB in AWGN, 24 dB in Rayleigh; at 1e-5 9.6 vs 44 dB; the gap is the fading margin | Table plus bars | – | Script |
| 17 | teaching | What 10 dB buys | In Rayleigh each 10 dB cuts the BER about ten times; in AWGN it cuts it by orders of magnitude | BER at 10, 20 and 30 dB average SNR, log bars, AWGN vs Rayleigh | – | Script |
| 18 | teaching | Higher order in fading | QPSK and 16-QAM curves in Rayleigh; same ordering, 16-QAM about 2.7 dB behind at 1e-3 | Three Rayleigh curves | – | Script, Monte Carlo |
| 19 | example | Does the link work? · Example 2 | A link has 15 dB average SNR and needs BER 1e-3 with QPSK: fine in AWGN, 9 dB short in Rayleigh | Curves with the 15 dB line + worked steps | – | Script |
| 20 | teaching | Outage | The link is in outage when the SNR falls below the threshold; read outage from a chart of outage against the gap between average SNR and threshold | SNR density with shaded part + outage chart | – | Script (Chapter 2 values) |
| 21 | example | Reading the outage chart · Example 3 | Average 25 dB, threshold 10 dB: outage about 3 %; for 1 % the average must be 30 dB | Outage chart with read-off + steps | – | Script |
| 22 | teaching | Average BER or outage? | Fast fading averages the BER inside a codeword; slow fading leaves blocks with very different BER, so outage describes it | Two timelines (fast and slow) with BER per block | – | |
| 23 | demo | Demo · BER curves | Choose modulation and fading, move a marker along the curve | Preview of the demo plot | – | Script |
| 24 | summary | Summary · Error rates and outage in fading | | Cards | – | |

## Section 3 · The idea of diversity (Week 7, first part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 25 | opener | The idea of diversity | | | – | |
| 26 | teaching | Two copies, two fades | Two branches fade at different times; the link fails only where both are low | Two simulated SNR traces, outage threshold, both-low zone shaded | – | Simulated |
| 27 | teaching | Both deep at once is rare | One branch in outage 9.5 % of the time at a 10 dB margin; independent branches fail together with probability 0.095, 0.009, 0.0009 | Log bar chart for 1, 2, 3, 4 branches | – | Script |
| 28 | teaching | Where do independent copies come from? | Space, time, frequency, polarization; each works if the copies are separated by more than a Chapter 2 scale (distance, T_c, B_c) | Four-panel diagram | – | Qualitative |
| 29 | teaching | Space diversity: how far apart? | Correlation between two antennas falls with spacing; first zero near 0.4 wavelength; half a wavelength is the usual rule at the phone | Correlation against spacing plot | – | Script (J0) |
| 30 | example | Antennas on a phone · Example 4 | Half a wavelength at 900 MHz, 2 GHz and 3.5 GHz; time diversity at walking speed needs a delay of order T_c | Table of spacings, phone outline | – | Script |
| 31 | teaching | Diminishing returns | 1 to 2 branches saves about 13 dB at BER 1e-3, 4 to 8 about 5 dB; correlated or unequal branches give less | Bar chart of required SNR for 1, 2, 4, 8 branches | – | Script |
| 32 | summary | Summary · The idea of diversity | | Cards | – | |

## Section 4 · Combining the branches (Week 7, second part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 33 | opener | Combining the branches | | | – | |
| 34 | teaching | One receiver, N branches | N antennas feed a combiner and one detector; three rules: select, add equally, add by weight | Block diagram with three rules | – | |
| 35 | teaching | Selection combining | Pick the branch with the largest SNR; the output envelope follows the upper edge of the traces | Two traces with the selected one in bold | SNR out = largest branch SNR | Simulated |
| 36 | teaching | What selection gains | Average SNR of the output is 1.8 dB above one branch for N = 2 and 3.2 dB for N = 4; the main benefit is fewer deep fades | Bar chart of average gain | – | Script, Monte Carlo |
| 37 | teaching | Maximal-ratio combining | Co-phase the branches and weight each by its strength, then add; the SNRs add | Arrows before and after co-phasing and weighting | SNR out = sum of branch SNRs | Script |
| 38 | teaching | What maximal-ratio gains | N branches give N times the average SNR: 3 dB for 2, 6 dB for 4; the output rarely fades | Branch traces and the MRC trace | – | Script, Monte Carlo |
| 39 | teaching | Equal-gain combining | Co-phase and add with equal weights; no amplitude estimate needed; 2.5 dB for N = 2, 5.3 dB for N = 4 | Arrows with equal weights; gain bar | SNR out = (sum of amplitudes)² / N, noted in words | Script, Monte Carlo |
| 40 | teaching | Three combiners, same branches | One branch, SC, EGC and MRC on the same two fading traces | One plot, four traces | – | Simulated |
| 41 | teaching | Which combiner? | What each needs (power meter; phase; phase and amplitude) against its gain | Comparison table | – | Script |
| 42 | teaching | BER with 1, 2 and 4 branches | The curves move left and steepen; AWGN curve as the limit | BER curves, MRC N = 1, 2, 4, AWGN | – | Script, Monte Carlo |
| 43 | teaching | Reading the diversity gain | Diversity gain is the SNR saved at a target BER: 12.9 dB (N = 2) and 20 dB (N = 4) at 1e-3; slope = N decades per 10 dB | Curves with read-off lines + table | – | Script |
| 44 | teaching | SC, EGC and MRC compared | With 2 branches the three are within 1.5 dB at BER 1e-3 | BER curves for the three, N = 2 | – | Script, Monte Carlo |
| 45 | example | How much farther can we go? · Example 5 | 12.9 dB saved by two-branch MRC at BER 1e-3 stretches the range by 2.7× at path-loss exponent 3 | Curves with the saving + steps using Chapter 1's log-distance rule | Log-distance path loss (Chapter 1) | Script |
| 46 | demo | Demo · Combining | Pick the combiner and number of branches, watch the traces and BER | Preview of the demo plot | – | Script |
| 47 | practice | Practice · Read the curves | Read required SNR for N = 1, 2, 4; decide which meets a link with 8 dB | Blank table | – | Script for the key |
| 48 | summary | Summary · Combining the branches | | Cards | – | |
| 49 | summary | Chapter 3 in one page | The chain: modulation, fading penalty, diversity cure | One diagram | – | |

## Checks against the course plan

- **Coverage.** Week 6: modulation review (1), BER in AWGN and Rayleigh, outage (2). Week 7: diversity types and idea (3), selection, equal-gain and maximal-ratio combining (4).
- **Formulas.** SNR in dB; the three combiner rules in one line each; log-distance path loss reused from Chapter 1 in one example. Everything else is read from plots.
- **Visuals.** The plan's visuals are present: constellations with noise (BPSK, QPSK, 16-QAM), BER curves for AWGN vs Rayleigh on one plot, two fading signals and their combination over time, BER curves for 1, 2 and 4 branches.
- **Demos.** Two: BER curves, and combiners on simulated fading branches.
- **Deviations.** Week 6 asks for a short review; the review is 7 slides (4–10) including the summary. The exam relevance is the reading of curves, so no BER formula is shown.

## Open points

- **Exact curves.** The 16-QAM BER uses the nearest-neighbour approximation of Goldsmith; the deck says "about".
- **Correlated branches.** Only described, not quantified, beyond the J0 plot.
- **Transmit diversity.** Named once as outside this course.

## Changes after the Codex review of the outline

- 16-QAM uses the exact Gray expression instead of the nearest-neighbour approximation; the Rayleigh gap to QPSK at 10⁻³ is stated as about 3 dB.
- Slow against fast fading is explained by how many independent channel values one packet or code word sees; outage fits slow fading, the average BER fits fast fading with coding.
- Curves of diversity slides say "per branch"; the average-SNR gain and the diversity gain at a target BER are shown in separate columns, with the independent-Rayleigh and equal-noise assumptions stated.
- The correlation plot is presented as a rule of thumb for scattering from all directions, not as a guarantee; polarization has its own explanation.
- The Equal-gain combiner is described by its rule in words only.
- Selection is stated as the assumption behind the "all branches low" outage; the 4-branch value (0.008 %) is shown.
- "Fading penalty" names the gap between AWGN and Rayleigh; the ten-times-per-10-dB rule is labelled a high-SNR approximation.
- "Diminishing returns" moved after the diversity gain slides, and the practice slide names the target BER, the combiners and the curves.
- Slides 15 to 17 became two (AWGN against Rayleigh, Reading the fading penalty); a Week 6 practice slide was added.
- Monte Carlo checks now include four-branch MRC and selection and one eight-branch point.
- Declined: dropping the range example. Chapter 1 already teaches the log-distance rule, and the example reads the saved dB from the curves; it ties diversity to a link budget.
