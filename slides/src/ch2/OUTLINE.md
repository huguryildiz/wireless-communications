# Chapter 2 · Fading and Multipath · slide outline

This is the design of the Chapter 2 deck, written before any slide. It covers Weeks 4 and 5 of [`docs/course-plan.md`](../../../docs/course-plan.md). Once the slides exist, `make.py` writes `PLAN.md` from them; this outline stays as the approved design.

Kinds: cover, contents, opener, teaching, example, demo, practice, summary. "Visual" names the figure the slide is built around. "Formula" names the only formula on the slide; a dash means none. "Check" names where a number on the slide is verified before it ships.

Allowed formulas (course plan): Doppler shift, coherence time ≈ 1 / Doppler (Week 4); coherence bandwidth ≈ 1 / delay spread (Week 5). Fade probabilities, K factors and RMS delay spread appear as values in plots and tables, never as formulas.

Source for checked numbers: Goldsmith, *Wireless Communications* (2005), Chapter 3, in the copy read. Distribution values (Rayleigh, Rician) are computed in `values.py` and cross-checked by Monte Carlo simulation.

Target: 47 slides. Week 4 has 30 (with cover and contents), Week 5 has 17. Slide numbers in the "Checks" list below follow this table.

## Section 1 · Multipath and fading (Week 4, first part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | cover | Fading and Multipath | | | – | |
| 2 | contents | What this chapter covers | The four sections and the question: why does the signal change from moment to moment? | Section list | – | |
| 3 | opener | Multipath and fading | | | – | |
| 4 | teaching | The fast scale | Chapter 1 averaged over wavelengths. Zooming in shows power changing over a few centimetres | Received power vs. distance: slow trend, then a zoom into 1 m showing fast dips | – | Wavelengths in script |
| 5 | teaching | Many paths to one receiver | Reflection, scattering and diffraction create several copies of the signal that arrive by different routes | Street sketch with a transmitter, a car and four rays | – | |
| 6 | teaching | Two waves, two outcomes | Two copies in step add; copies half a cycle apart cancel | Two sine waves and their sum, in step and in opposite phase | – | |
| 7 | teaching | Many waves: a sum of arrows | Each path is an arrow (size and angle). Narrowband assumption: the copies arrive so close in time that the receiver cannot separate them, so it sees only their sum. Three positions give a large, a medium and a tiny sum | Phasor diagrams of five arrows at three nearby positions, with the resulting power | – | |
| 8 | teaching | A quarter of a wavelength changes everything | Moving a few centimetres rotates the arrows and changes the sum. Special case drawn: two equal waves from opposite directions give nulls half a wavelength apart and full cancellation | Two-wave standing pattern vs. position over 4 wavelengths, with λ at 900 MHz and 2.4 GHz | – | λ in script |
| 9 | teaching | Received power vs. time | A moving receiver sees deep, short fades and long smooth peaks | Simulated Rayleigh trace in dB, 1 s, with 0 dB average and fades marked | – | Simulated, labelled so |
| 10 | summary | Summary · Multipath and fading | | Cards | – | |

## Section 2 · Rayleigh and Rician fading (Week 4, second part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 11 | opener | Rayleigh and Rician fading | | | – | |
| 12 | teaching | No line of sight: the Rayleigh model | With many weak paths and no strong one, the complex sum is a cloud centred on zero | Scatter cloud of the in-phase and quadrature parts around the origin; the envelope is the distance from the origin | – | Simulated |
| 13 | teaching | The Rayleigh histogram | The envelope has a skewed bell shape; most samples are near the average, a few are tiny | Histogram of the envelope with the Rayleigh curve | – | Script vs. simulation |
| 14 | teaching | Deep fades are rare but they happen | The power gap to the average (0 dB = average power) exceeds 10 dB about 10 % of the time, 20 dB about 1 %, 30 dB about 0.1 %. Each 10 dB more margin cuts the outage about ten times in this deep-fade range | Histogram of power in dB with the tail marked, and outage probability vs. margin on log axes with a 10 dB per decade guide | – | Script, Monte Carlo |
| 15 | example | Fade margin in Rayleigh fading · Example 1 | Read the margin for 99 % reliability from the plot and add it to a link budget | Worked table: budget with a fading-margin row | – | Script |
| 16 | teaching | With a line of sight: the Rician model | One strong path plus many weak ones: the cloud is centred away from zero | Scatter cloud shifted from the origin, strong-path arrow drawn | – | Simulated |
| 17 | teaching | The K factor | K is the power of the strong path divided by the power of all the others, quoted in dB. Rayleigh is the limit of no strong path (K = 0 in linear terms). Large K means shallow fades | Three histograms: Rayleigh, K = 6 dB and K = 12 dB | – | Script |
| 18 | teaching | Same average, different fades | Time traces for Rayleigh, K = 6 dB and K = 12 dB at equal average power | Three stacked traces in dB, 1 s | – | Simulated |
| 19 | teaching | Which model for which place? | Rayleigh when no component dominates (dense city, indoor without a clear path); Rician when one component dominates, from a line of sight or a strong reflection (open road, rural, satellite, short indoor links) | Table with place, dominant path, model | – | Qualitative |
| 20 | example | A Rician link needs less margin · Example 2 | Compare 99 % margins for Rayleigh, K = 6 dB and K = 12 dB | Bar chart of three margins with values | – | Script, Monte Carlo |
| 21 | summary | Summary · Rayleigh and Rician fading | | Cards | – | |

## Section 3 · Doppler and time variation (Week 4, third part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 22 | opener | Doppler and time variation | | | – | |
| 23 | teaching | A moving receiver shifts the frequency | Moving towards the transmitter squeezes the waves, moving away stretches them. The shift of one path depends on the angle; its largest value is $f_D = v/\lambda$ | Car and wavefronts, closing and receding | Doppler shift $f_D = v/\lambda$ (maximum) | Script |
| 24 | teaching | How big is the Doppler shift? | Walking, driving and high-speed trains at 900 MHz, 2 GHz and 3.5 GHz | Doppler shift vs. speed for three carriers; named points | as above | Script |
| 25 | example | Doppler shift of a car · Example 3 | Find the maximum shift for 108 km/h at 2 GHz | Worked steps | as above | Script |
| 26 | teaching | One tone becomes a band | With paths from all directions (uniform scattering, the classical case) the received spectrum spreads between −f_D and +f_D | Transmitted tone vs. received Doppler spectrum (U shape) | – | Shape of the classical spectrum: Goldsmith Ch 3 |
| 27 | teaching | Faster means more fades | Fade rate grows with f_D; the same 1 s of signal at 5 Hz and 50 Hz | Two traces side by side | – | Simulated |
| 28 | teaching | Coherence time | The channel stays about the same for a time of the order of 1 / f_D, with f_D the maximum Doppler shift. Textbooks differ by a constant | Channel correlation vs. time lag with T_c marked | $T_c \approx 1/f_D$ | Goldsmith Ch 3: T_c ≈ 1/B_d |
| 29 | example | A packet inside a fade · Example 4 | Compare the packet length with the coherence time for a car at 50 km/h at 900 MHz | Timeline of packets over the fading trace | as above | Script |
| 30 | teaching | Slow fading and fast fading | Defined by the symbol time: slow if the symbol is much shorter than T_c, fast if longer. A long packet can still see the channel change from symbol to symbol. Channel estimates go stale after about T_c | Two timelines: one packet inside one fade state, one packet across several; pilots as markers | – | |
| 31 | demo | Demo · Fading trace | Change speed and carrier and watch the fade rate and the fade spacing change | Live plot from a Python script | – | Script |
| 32 | summary | Summary · Doppler and time variation | | Cards | – | |

## Section 4 · Delay spread and frequency selectivity (Week 5)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 33 | opener | Delay spread and frequency selectivity | | | – | |
| 34 | teaching | Echoes arrive late | A longer route means a later copy: 300 m extra is 1 µs | Street with a direct path and two reflected paths, and the impulse response below | – | Script |
| 35 | teaching | The power delay profile | Power of each copy against its delay. The RMS delay spread measures how widely the power is spread around its average delay; it is not the time between the first and the last echo | Stem plot of a profile with the mean delay and the RMS spread marked | – | Script |
| 36 | teaching | Typical delay spreads | Indoor tens to hundreds of ns, suburb 0.2–2 µs, city 1–30 µs | Log-scale range bars by environment | – | Goldsmith Ch 3 |
| 37 | example | From a profile to a coherence bandwidth · Example 5 | The RMS delay spread of a given three-path profile is read from the table, then the coherence bandwidth follows | Worked table with a given profile and its RMS delay spread | $B_c \approx 1/\sigma_\tau$ | Script |
| 38 | teaching | The channel as a filter | The echoes make the frequency response ripple with notches. The longer the echo delay, the closer the notches | Two frequency responses of a two-path channel, with delay 0.2 µs and 1 µs | – | Script |
| 39 | teaching | Coherence bandwidth | Frequencies closer than about B_c fade together; farther apart they fade almost independently. It is an approximation | Frequency response with B_c marked | Coherence bandwidth $B_c \approx 1/\sigma_\tau$ | Goldsmith Ch 3 |
| 40 | teaching | Flat or selective? The frequency view | A signal narrower than B_c sits inside one smooth part; a wider one covers notches | Signal spectra on the response, narrow vs. wide | as above | |
| 41 | teaching | Flat or selective? The time view | If the symbol time is shorter than the delay spread, echoes of one symbol land on the next: ISI | Pulse train with echoes, narrow and wide | – | |
| 42 | example | Which systems see which channel? · Example 6 | Compare GSM (200 kHz), Wi-Fi and LTE (20 MHz) with delay spreads of 50 ns and 1 µs. Verdict: flat, borderline or selective | Table with B_c, signal bandwidth and verdict | as above | Script |
| 43 | teaching | Four kinds of channel | Time: slow or fast. Frequency: flat or selective. The same selective channel also moves: its notches shift after about T_c | 2×2 diagram with examples, plus the frequency response of one channel at two times | – | |
| 44 | demo | Demo · Delay spread and notches | Change the echo delay and strength and the signal bandwidth and watch the response | Live plot from a Python script | – | Script |
| 45 | practice | Practice · Classify the channel | Students classify three links from their numbers | Blank table | – | Script for the key |
| 46 | summary | Summary · Delay spread and frequency selectivity | | Cards | – | |
| 47 | summary | Chapter 2 in one page | Time and frequency behaviour of the channel in one picture | One diagram | – | |

## Checks against the course plan

- **Coverage.** Week 4: fading and multipath (sections 1 and 2), Doppler and coherence time (section 3). Week 5: delay spread, coherence bandwidth and the four channel kinds (section 4).
- **Formulas.** Doppler shift (maximum, $v/\lambda$), coherence time, coherence bandwidth. Nothing else is written as a formula.
- **Visuals.** The plan's visuals are present: wave sums (phasors, two-wave pattern), received power vs. time with deep fades, the Rayleigh histogram, the power delay profile, the flat vs. notched response.
- **Demos.** Two: a moving receiver (position slider showing the arrows, the sum and the power trace together, plus speed and carrier) and a delay spread and notch demo.

## Changes after the Codex review

K is labelled in dB with Rayleigh as its own case; Doppler uses the maximum shift and the isotropic-scattering assumption is stated; borderline is a third verdict for coherence bandwidth; the delay spread is read from a table, not computed by students; the model table has no fade-depth column; slow and fast fading are defined by symbol time; three redundant slides were merged away; a frequency response at two times shows that a selective channel also moves.

## Open points

- **Animation.** The plan asks for an animation of waves adding at a moving receiver. Slides cannot run a script, so the phasor slide shows three frames of it and the first demo runs it live.
- **Coherence constants.** Textbooks give several constants (1/f_D, 0.423/f_D, 9/(16π f_D)). The deck uses the plan's approximations and says they are orders of magnitude.
- **Level crossing rate.** Not covered; it is a derivation topic.
