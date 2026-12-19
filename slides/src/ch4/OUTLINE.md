# Chapter 4 · Equalization and OFDM · slide outline

This is the design of the Chapter 4 deck, written before any slide. It covers Weeks 8 and 9 of [`docs/course-plan.md`](../../../docs/course-plan.md). Once the slides exist, `make.py` writes `PLAN.md` from them; this outline stays as the approved design.

Kinds: cover, contents, opener, teaching, example, demo, practice, summary. "Visual" names the figure the slide is built around. "Formula" names the only formula on the slide; a dash means none. "Check" names where a number on the slide is verified.

Allowed formulas (course plan): the rule that compares symbol time with delay spread (Week 8); subcarrier spacing, symbol time and the rule "cyclic prefix longer than the delay spread" (Week 9). Equalizers are taught as ideas only, zero-forcing (ZF) and minimum mean-square error (MMSE), with pictures and one line of words each ("the equalizer gain is one over the channel gain at every frequency"). No decision-feedback equalizer, no sequence detection, no matrix algebra, no derivations. The FFT is explained as a fast way to build and split the subcarriers; its cost is compared by counting operations, not derived. BER values are read from plots.

Sources. Ideas and the order of topics: NYU Digital Comm Unit 08 (`nyu_eq.pdf`) and Stanford EE359 L16 and L17, read but not copied; every figure is redrawn and every sentence is new. Facts that must match a standard are listed in `values.py` with the document they come from: 3GPP TS 36.211 (LTE: 15 kHz spacing, normal CP 160 and 144 samples of 1/30.72 MHz, extended CP 512 samples, resource block of 12 subcarriers, 100 RB and FFT size 2048 at 20 MHz); 3GPP TS 38.211 (5G NR: spacing 15·2^μ kHz, μ = 0…4, 14 symbols per slot, normal CP scales as 1/2^μ, extended CP only at 60 kHz); IEEE 802.11-2020 Clause 17 (OFDM PHY: 64-point FFT at 20 MHz, 312.5 kHz spacing, 3.2 µs useful time, 0.8 µs guard interval, 52 used subcarriers of which 48 carry data); 3GPP TS 45.001 (GSM normal burst: 148 bits, 26-bit training sequence, 270.833 kbit/s). Where the copy of a standard cannot be opened in this repository, `values.py` computes the number from the defining parameters and asserts it equals the number the standard states (for example 144 / 30.72 MHz = 4.69 µs).

Conventions. The channel examples use a discrete echo channel written in symbol times. The ISI channel in the BER figure is `h = [0.5, 1, 0.4]` (unit energy after scaling): its frequency response has one deep notch, 25.6 dB below the strongest frequency, and the worst-case eye is narrowly open, not closed. It is a teaching channel, not a measured one. BPSK, symbol-by-symbol detection, equalizers of 31 taps. The frequency-view slides show the ideal inverse (ZF) and the Wiener filter (MMSE); the BER curves use the 31-tap versions of both, which leave a small residual ISI. The statement that MMSE beats ZF is made only for the computed curves of this channel. BER is computed by averaging over random symbol patterns for the ISI term and exactly over the noise, then cross-checked by Monte Carlo. SNR in the equalizer figures is Es/N0 of the transmitted symbols (equal to Eb/N0 for BPSK). Section 1 uses the RMS delay spread of Chapter 2 and the symbol time of each system (GSM 3.69 µs from its 270.833 ksymbol/s; the other two systems are assumed single-carrier signals of 5 and 20 Msymbol/s). The rule of thumb is approximate. The cyclic-prefix rule of Week 9 uses the maximum excess delay $\tau_{\max}$ (the last echo that carries noticeable power), because an RMS value does not bound it. Example 3 counts how many symbol intervals the echoes span; this is the channel memory, not the exact equalizer length. FFT cost counts complex multiplications: N² for the direct sum, (N/2)·log₂N for the radix-2 FFT; only the chart is shown.

Target: 51 slides. Week 8 has 22 (with cover and contents), Week 9 has 29.

## Section 1 · Intersymbol interference (Week 8, first part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | cover | Equalization and OFDM | | | – | |
| 2 | contents | What this chapter covers | Five sections; the question: delay spread (Chapter 2) smears symbols, how does a receiver cope? | Section list | – | |
| 3 | opener | Intersymbol interference | | | – | |
| 4 | teaching | When echoes overlap the next symbol | A frequency-selective channel is a time-spread channel; a short symbol and an echo late by more than one symbol collide | Three pulses, an echo of each, and the received sum | – | Simulated |
| 5 | teaching | Each sample is a sum | The received sample at time kT is the current symbol plus echoes of earlier symbols; ISI is the unwanted terms | Stacked contributions at one sampling instant, symbol weights in colour | – | Script |
| 6 | teaching | The symbol time rule | As a rough rule, if the symbol time is at least about ten times the RMS delay spread, ISI is small and no equalizer is needed; if not, the link needs one | Log-scale chart: symbol time of several systems against delay spread bands of Chapter 2 | $T_s \gtrsim 10\,\sigma_\tau$ | Script, Chapter 2 values |
| 7 | example | Which links need an equalizer? · Example 1 | Compare GSM (3.69 µs symbols) and assumed 5 and 20 Msymbol/s signals with delay spreads of 50 ns and 1 µs | Table: symbol time, ratio $T_s/\sigma_\tau$, verdict | as above | Script |
| 8 | teaching | The eye diagram | Overlay many symbol intervals of the received waveform; a wide open eye means safe decisions, a closed eye means ISI | Clean eye, eye with an echo, labels for opening and timing | – | Simulated |
| 9 | summary | Summary · Intersymbol interference | | Cards | – | |

## Section 2 · Equalizers: zero-forcing and MMSE (Week 8, second part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 10 | opener | Equalizers: zero-forcing and MMSE | | | – | |
| 11 | teaching | The idea: undo the channel | An equalizer is a filter after the receiver front end that approximately inverts the channel; it needs to know the channel | Block diagram: bits, channel, equalizer, decision, with the combined response | – | |
| 12 | teaching | The channel and its inverse | In the frequency view the equalizer gain is one over the channel gain at every frequency; the product is flat | Three stacked plots: channel with a notch, equalizer, product | – | Script |
| 13 | teaching | Zero-forcing | Ideal ZF forces the combined response to one clean spike; a 31-tap filter gets close and leaves a small residual | Stem plots of the combined response before and after ZF | – | Script |
| 14 | teaching | Zero-forcing boosts the noise | At the notch the inverse has a huge gain and amplifies the noise there; the noise at the output can be several times larger | Noise level across frequency before and after ZF, noise gain in dB | – | Script |
| 15 | teaching | MMSE: a fair compromise | MMSE accepts a little ISI to keep the noise down; it gives up inversion where the channel is weak; at high SNR it becomes ZF | Equalizer gain curves of ZF and MMSE at two SNRs; residual ISI stems | – | Script |
| 16 | teaching | Eye before and after | The eye of the example channel is closed without an equalizer and opens after it | Two eye diagrams side by side | – | Simulated |
| 17 | teaching | ZF against MMSE in numbers | BER curves: no equalizer, ZF, MMSE and the ISI-free bound; on this channel MMSE needs less SNR than ZF, and both are far from the ISI-free bound because of the notch | BER curves, SNR per symbol | – | Script, Monte Carlo |
| 18 | example | How much SNR does the equalizer save? · Example 2 | Read the SNR needed for BER 10⁻³ for each receiver on the example channel | Curves with read-off lines + steps | – | Script |
| 19 | teaching | Training sequences | The receiver learns the channel from a known sequence in every burst; example: GSM's 26-bit sequence in the middle of a 148-bit burst | Burst structure drawing | – | 3GPP TS 45.001 |
| 20 | example | How many symbols do the echoes span? · Example 3 | Echoes lasting 5 µs reach over 2 symbols at GSM's symbol rate, 25 at 5 Msymbol/s, 100 at 20 Msymbol/s and 500 at 100 Msymbol/s; the equalizer must cover at least that memory | Bar chart of symbol intervals against symbol rate with the worked row | – | Script |
| 21 | demo | Demo · Equalizer | Move the notch depth and the SNR, watch ZF and MMSE output and BER | Preview of the demo plot | – | Script |
| 22 | summary | Summary · Equalizers | | Cards | – | |

## Section 3 · Many slow carriers: multicarrier and OFDM (Week 9, first part)

The first three sections of Week 9 assume an ideal channel (constant during a symbol, receiver correctly synchronised); the echoes arrive in Section 4.

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 23 | opener | Many slow carriers | | | – | |
| 24 | teaching | Split the band | One fast stream in a wide band suffers ISI; N slow streams in N narrow bands each see a flat channel and have a symbol time N times longer, so the Section 1 rule is met | Wide band with a channel notch, then the band cut into subcarriers | – | |
| 25 | teaching | Subcarriers that overlap and still do not interfere | The subcarriers are spaced so that the peak of each falls on the zeros of its neighbours: orthogonal | Subcarrier spectra side by side (plan visual) | – | Script |
| 26 | teaching | Subcarrier spacing and symbol time | The spacing equals one over the useful symbol time; each subcarrier fits a whole number of cycles in one symbol | Subcarrier waveforms with 1, 2, 3 cycles in $T$ | $\Delta f = 1/T$ | Script |
| 27 | example | An OFDM Wi-Fi signal · Example 4 | 20 MHz, 64 FFT positions of 312.5 kHz: 48 data, 4 pilot and 12 unused positions; 3.2 µs useful time, 0.8 µs guard interval, 4 µs per symbol, 54 Mb/s in the best mode | Spectrum with data, pilot and unused positions in three colours + steps | $\Delta f = 1/T$ | IEEE 802.11-2020 Clause 17, script |
| 28 | summary | Summary · Many slow carriers | | Cards | – | |

## Section 4 · From the ideal to the real channel: FFT and the cyclic prefix (Week 9, second part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 29 | opener | The FFT and the cyclic prefix | | | – | |
| 30 | teaching | One OFDM symbol: IFFT at the transmitter, FFT at the receiver | Bits become one value per subcarrier; an inverse FFT builds the sum of all subcarriers; the FFT at the receiver gives the values back (ideal channel) | Transmitter and receiver block diagram | – | |
| 31 | teaching | Why the FFT | Building the subcarriers with a plain sum takes about N times N complex multiplications, the FFT takes far fewer; for 2048 subcarriers the ratio is about 370 | Bar chart (log scale) of complex multiplications for N = 64…4096 | – | Script |
| 32 | teaching | Echoes reach into the next symbol | A long OFDM symbol is still smeared at its start by the echo of the previous one, and an echo inside the symbol breaks the whole-cycle property | Two symbols with echoes, overlap region marked | – | Simulated |
| 33 | teaching | The cyclic prefix | Copy the last part of the symbol to its front; the prefix takes the smear of the previous symbol | Symbol with copied end, and the receiver window | – | |
| 34 | teaching | Why a copy works | Inside the window, each echoed subcarrier is still a whole number of cycles: only its size and phase change | Subcarrier waveforms with an echo, window marked | – | Simulated, script |
| 35 | teaching | One-tap equalizer | Each subcarrier is corrected by one complex number; no long filter; this is the answer to Section 2's tap count | Channel response with subcarrier dots; constellation before and after | – | Simulated |
| 36 | teaching | How long a prefix? | The prefix must be longer than the last echo that matters; the RMS delay spread of Chapter 2 is not enough as a bound; the cost is the share of time it takes | Overhead bars against prefix length, echo span marked | $T_{cp} > \tau_{\max}$ | Script |
| 37 | example | Choosing the prefix · Example 5 | 15 kHz spacing (66.7 µs useful time) and echoes up to 3 µs: the LTE normal prefix of 4.7 µs covers them and costs 6.6 %; the extended prefix costs 20 % | Timeline with the echo span and the prefix + steps | $T_{cp} > \tau_{\max}$ | Script |
| 38 | teaching | Pilots and channel estimation | Known symbols at fixed grid positions let the receiver measure the channel and interpolate; the channel must change slowly (Chapter 2 coherence) | Time-frequency grid with pilots | – | |
| 39 | teaching | The price of OFDM | A high peak-to-average ratio and sensitivity to frequency error; the first is shown on a simulated waveform | OFDM waveform against a single carrier, with peak-to-average values | – | Simulated |
| 40 | summary | Summary · The FFT and the cyclic prefix | | Cards | – | |

## Section 5 · OFDM in LTE, Wi-Fi and 5G NR (Week 9, third part)

Release 18 of 3GPP TS 38.211 defines spacings 15·2^μ kHz for μ = 0 to 6; the slides use μ = 0 to 3 as selected examples (higher values exist). Normal-prefix symbols are not all alike: the first symbol of each half millisecond has a longer prefix.

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 41 | opener | OFDM in LTE, Wi-Fi and 5G NR | | | – | |
| 42 | teaching | The LTE resource grid | One resource element is one subcarrier in one symbol; a resource block is 12 subcarriers (180 kHz) × 7 symbols (0.5 ms) | Time-frequency grid of one resource block, to scale | – | 3GPP TS 36.211 |
| 43 | teaching | LTE numbers | 15 kHz spacing, 66.7 µs useful time; normal prefix 4.69 µs (5.21 µs for the first symbol of a slot), extended prefix 16.7 µs with 6 symbols per slot; two slot drawings to the same scale | Two slots drawn to scale | $\Delta f = 1/T$ | 3GPP TS 36.211, script |
| 44 | example | A 20 MHz LTE carrier · Example 6 | 100 resource blocks = 1200 subcarriers = 18 MHz (the transmission bandwidth configuration of a 20 MHz channel); FFT size 2048 at 30.72 MHz; 15 kHz × 2048 = 30.72 MHz | Spectrum with the 18 MHz and the guard bands + steps | $\Delta f = 1/T$ | 3GPP TS 36.211, 36.101, script |
| 45 | teaching | 5G NR: scalable subcarrier spacing | Spacing 15·2^μ kHz; each step halves the symbol and the slot and halves the prefix; extended prefix only at 60 kHz | Grids for μ = 0, 1, 2, 3 on one time axis, same area per box | – | 3GPP TS 38.211 |
| 46 | teaching | Choosing the spacing | Wide spacing gives a short prefix (suits short echoes) and tolerates Doppler; narrow spacing gives a long prefix (suits large cells); the choice follows the measured $\tau_{\max}$ and Doppler | Table: spacing, useful time, normal prefix, slot, typical use | – | 3GPP TS 38.211, script |
| 47 | example | Prefix and Doppler at 28 GHz · Example 7 | At 28 GHz and 120 km/h the Doppler shift (computed as in Chapter 2) is 3.1 kHz: 5.2 % of 60 kHz but 2.6 % of 120 kHz; the assumed last echo of 0.3 µs fits the 120 kHz prefix of 0.59 µs | Bars of Doppler as a share of the spacing + prefix against the assumed echo | Prefix rule | Script |
| 48 | demo | Demo · OFDM | Change the prefix length and the last echo: when does the constellation clean up? | Preview of the demo plot | – | Script |
| 49 | practice | Practice · Numerology | Fill a table for LTE 15 kHz, NR 30 kHz and NR 120 kHz | Blank table | – | Script for the key |
| 50 | summary | Summary · OFDM in LTE, Wi-Fi and 5G NR | | Cards | – | |
| 51 | summary | Chapter 4 in one page | The chain: ISI, equalizers, OFDM, prefix, standards | One diagram | – | |

## Checks against the course plan

- **Coverage.** Week 8: ISI, ZF and MMSE equalizers, symbol time against delay spread (sections 1 and 2). Week 9: multicarrier modulation, subcarriers, cyclic prefix, why the FFT, OFDM in LTE and 5G NR (sections 3 to 5).
- **Formulas.** The symbol-time rule, $\Delta f = 1/T$, symbol time with the prefix as arithmetic in the examples, the prefix rule. Doppler from Chapter 2 is reused in one example. Equalizers are given in words and pictures.
- **Visuals.** The plan's visuals are present: eye diagram before and after the equalizer, pulses smearing into each other, subcarrier spectra side by side, time-frequency resource grids of LTE and 5G NR.
- **Demos.** Two: an equalizer demo (notch depth, SNR) and an OFDM demo (prefix length, delay spread).
- **Deviations.** Section 5 adds Wi-Fi only inside Example 4 (the plan names LTE and NR). The deck does not teach DFE or sequence detection, as the plan states. Pilots and the price of OFDM are one slide each. Example 7 compares 60 and 120 kHz because 15 kHz is not defined in the 28 GHz band.

## Open points

- **Standards copies.** The standards are not in the repository; values come from the defining parameters (asserted).
- **Block sizes.** The FFT cost comparison counts complex multiplications only.
- **Standards.** Values are rebuilt from defining parameters and asserted; the cited clauses are TS 36.211 (Sec. 5.2, 6.2, 6.12), TS 36.101 Table 5.6-1, TS 38.211 (Sec. 4.2, 4.3, 5.3.1), TS 38.104 Table 5.3.5-2, IEEE 802.11-2020 Clause 17, TS 45.001/45.002.

## Changes after the Codex review of the outline

- The notch is 25.6 dB deep and the eye is narrowly open; no error-floor claim; the BER axis runs to 35 dB.
- Cyclic prefix rule uses the maximum excess delay, not the RMS value.
- Ideal ZF and the 31-tap realisation are shown separately; the MMSE advantage is stated for the computed curves only.
- Example 3 counts symbol intervals spanned by the echoes, not equalizer taps.
- FFT cost uses complex multiplications (ratio about 370 at N = 2048) and appears as a chart only; Doppler is quoted as a value.
- NR examples are selected numerologies (μ = 0 to 3) with a note that more exist; the normal prefix is 0.59 µs at 120 kHz; the first symbol of each half millisecond has a longer prefix. Example 7 compares 60 and 120 kHz.
- GSM symbol time is the real 3.69 µs. The 18 MHz is the transmission bandwidth configuration of a 20 MHz LTE channel. Wi-Fi spectrum shows 48 data, 4 pilot and 12 unused positions.
- Order changed: ideal channel and orthogonality first, then echoes, the prefix, the FFT receiver and the one-tap equalizer.
- Counts corrected to 51 slides.
