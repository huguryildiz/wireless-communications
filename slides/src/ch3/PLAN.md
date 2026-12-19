# Chapter 3 · slide plan

One row per slide, in deck order. Kind: cover, opener, teaching, example or summary.

| # | Kind | Title | What the student learns |
| --- | --- | --- | --- |
| 1 | cover | Modulation andDiversity in Fading |  |
| 2 | teaching | What this chapter covers |  |
| 3 | opener | Modulation in a noisy channel | Start of the section. |
| 4 | teaching | From bits to symbols | mapper groups k bits into one symbol with I and Q values; carrier cos and sin. Review of EE 312 modulation; Goldsmith 2005 Ch 5. |
| 5 | teaching | Three constellations | BPSK 1 bit, QPSK 2 bits, 16-QAM 4 bits per symbol; Gray labels. QPSK is two BPSK signals on I and Q. Coordinates normalised to unit average symbol energy (common.constellation). |
| 6 | teaching | Noise smears the points · Simulated | at equal SNR per bit, denser constellations overlap more. BER values under the panels are the AWGN formulas (values.AWGN) at 8 dB per bit: BPSK/QPSK 1.9e-04, 16-QAM 9.2e-03; noise sigma per axis = sqrt(Es/(2 k Eb/N0)). |
| 7 | teaching | SNR in dB, per bit and per symbol | SNR in dB; per-bit versus per-symbol SNR. 10 log10(2) = 3.01 dB, 10 log10(4) = 6.02 dB. All BER curves in this chapter use SNR per bit (Eb/N0). Formula allowed: SNR in dB (course plan, Week 6). |
| 8 | teaching | Reading a BER curve | the waterfall shape of BER against SNR in AWGN and the ordering of the modulations. BPSK/QPSK: Q(sqrt(2 g)); 16-QAM: exact Gray expression 0.75 Q(a) + 0.5 Q(3a) - 0.25 Q(5a) with a = sqrt(0.8 g) (values.ber_bpsk, values.ber_16qam; Goldsmith 2005 Ch 6). Checked by Monte Carlo in values.py. |
| 9 | example | The price of more bits · Example 1 | Worked solution: (a) Read the SNR per bit that each needs.; (b) How many dB more does 16-QAM need, and what does it give in return? |
| 10 | summary | Summary · Modulation in a noisy channel | The key results of the section, one per card, and one common mistake. |
| 11 | opener | Error rates and outage in fading | Start of the section. |
| 12 | teaching | The SNR moves with the fade · Simulated | SNR at the receiver = average SNR + fade in dB. Same simulated trace as Chapter 2 (common.Channel, seed 5, 25 Hz Doppler); average 20 dB. Needed SNR of 10 dB is an illustrative requirement. |
| 13 | teaching | One curve, many SNRs · Simulated, BPSK | the BER at a moment is the AWGN BER at the instantaneous SNR (values.ber_bpsk). Long-run average at 20 dB average SNR: 2.48e-03 (values.rayleigh_bpsk = 0.5 (1 - sqrt(g/(1+g))), about 1/(4 g)). Slow, flat Rayleigh fading assumed. |
| 14 | teaching | Deep fades dominate the average | the average BER is dominated by the deepest fades. Computed by integrating the AWGN BER over the exponential SNR density in five bands (values.SHARE and values.TIME_SHARE): errors 74.5 %, 25.5 %, then about 0; time 1.00 %, 8.5 %, 53.7 %, 36.8 %. Time shares are consistent with Chapter 2 (1 % at 20 dB). |
| 15 | teaching | AWGN against Rayleigh | BER curves for AWGN and slow flat Rayleigh fading on one plot. BPSK; QPSK has the same BER per bit. AWGN Q(sqrt(2 g)); Rayleigh 0.5 (1 - sqrt(g/(1+g))) (Goldsmith 2005 Ch 6). Monte Carlo check in values.py at 10 and 20 dB. |
| 16 | teaching | Reading the fading penalty | horizontal gaps between the curves. values.N_AWGN / N_RAY: BER 1e-3: 6.79 and 23.97 dB; BER 1e-5: 9.59 and 43.98 dB. The 10-times-per-10-dB slope follows from BER ~ 1/(4 g) and holds at high SNR (above about 10 dB average). |
| 17 | teaching | Higher order in fading | 16-QAM against QPSK in Rayleigh fading. values.N_RAY at 1e-3: QPSK 23.97 dB, 16-QAM 26.95 dB, gap 2.98 dB (exact Gray 16-QAM expression averaged over the exponential SNR density; an independent calculation also gave 2.98 dB). AWGN gap 3.73 dB. |
| 18 | example | Does the link work? · Example 2 | Worked solution: (a) Does it work in AWGN?; (b) Does it work in Rayleigh fading? By how much does it miss or pass? |
| 19 | teaching | Read the curves · Practice |  |
| 20 | teaching | Outage | outage probability = P(SNR below threshold). Rayleigh: 1 - exp(-threshold/average) (values.p_out; shown as a chart, not as a formula): 10 dB 9.5 %, 20 dB 1.00 %, 30 dB 0.100 %, equal to the Chapter 2 fade probabilities (values.FADE_PROB there). |
| 21 | example | Reading the outage chart · Example 3 | Worked solution: (a) Find the outage probability.; (b) The target is an outage of 1 %. What average SNR is needed? |
| 22 | teaching | Average BER or outage? | the average BER is a long-run mean over many channel values; outage fits slow fading where one packet sees one channel value; with fast fading and coding one packet averages over many values. Links to the slow/fast fading definitions of Chapter 2. Block BERs are illustrative: BER at 20 dB average SNR times the listed channel power gain (values.ber_bpsk). Uncoded bits are always affected by the average BER. |
| 23 | teaching | BER curves · Demo |  |
| 24 | summary | Summary · Error rates and outage in fading | The key results of the section, one per card, and one common mistake. |
| 25 | opener | The idea of diversity | Start of the section. |
| 26 | teaching | Two copies, two fades · Simulated | independent branches fade at different times. common.Channel seeds 5 and 21, 3 Hz Doppler (walking speed), 2 s. Both below 10 dB at the same time in 0.00 % of the samples; each alone is below 10 dB much more often. |
| 27 | teaching | Both deep at once is rare | outage with N independent Rayleigh branches and selection = p^N (values.p_out_n at a 10 dB gap): 9.5 %, 0.91 %, 0.086 %, 0.0082 %. Assumes independent, identically distributed Rayleigh branches and selection of the best branch; for maximal-ratio combining the outage is lower still. |
| 28 | teaching | Where do independent copies come from? | space, time, frequency and polarization diversity and what each costs. Rules of thumb: antennas about half a wavelength or more apart (more at a base station), repetition later than the coherence time, carriers further apart than the coherence bandwidth, orthogonal polarizations (reflections scramble the polarization, so the two fade nearly independently). Goldsmith 2005 Ch 7; Ottawa Lecture 11. |
| 29 | teaching | Space diversity: how far apart? | correlation of two antennas against spacing for uniform scattering around the receiver: J0(2 pi d / lambda) (values.j0; Goldsmith 2005 Ch 3 and 7). First zero at d = 0.383 lambda; at lambda/2 J0(pi) = -0.304. Rule of thumb only: correlation below about 0.5 is useful, and half a wavelength does not guarantee independence. |
| 30 | example | Antennas on a phone · Example 4 | Worked solution: (a) Find half a wavelength at 900 MHz, 2 GHz and 3.5 GHz. Does it fit in the phone?; (b) The user walks at 5 km/h on 900 MHz. How long after the first copy should a repeat be sent for time diversity? |
| 31 | summary | Summary · The idea of diversity | The key results of the section, one per card, and one common mistake. |
| 32 | opener | Combining the branches | Start of the section. |
| 33 | teaching | One receiver, N branches | receive diversity structure and the three combiner rules (course plan Week 7). Goldsmith 2005 Ch 7; Ottawa Lecture 11. Transmit diversity is not covered in this course. |
| 34 | teaching | Selection combining · Simulated | SC output SNR = largest branch SNR. Rule allowed on the slide as words (course plan names selection combining). Two independent branches, common.Channel seeds 5 and 21, 3 Hz Doppler, average 20 dB. |
| 35 | teaching | What selection gains | average output SNR of selection over independent Rayleigh branches is the single-branch average times (1 + 1/2 + ... + 1/N) (values.gain_sc): N = 2 1.76 dB, N = 4 3.19 dB. Checked by simulation in values.py. Assumes equal average SNR and noise power on every branch. |
| 36 | teaching | Maximal-ratio combining | MRC output SNR = sum of branch SNRs (Goldsmith 2005 Ch 7). It is the best linear combiner when noise is equal and independent on every branch. Needs the phase and the strength of every branch: a channel estimate per branch (pilots, Chapter 2). |
| 37 | teaching | What maximal-ratio gains · Simulated | average output SNR of MRC = N times the branch average (values.gain_mrc): N = 2 3.01 dB, N = 4 6.02 dB. Branch traces as on the selection slide; MRC trace = 10 log10 of the sum of the branch powers. Checked by simulation in values.py. |
| 38 | teaching | Equal-gain combining | EGC co-phases and adds with equal weights. Average gain 1 + (N-1) pi/4 (values.gain_egc, Goldsmith 2005 Ch 7) for independent Rayleigh branches: N = 2 2.52 dB, N = 4 5.26 dB. Checked by simulation in values.py. |
| 39 | teaching | Three combiners, same branches · Simulated | compare the three combiners on identical branches. EGC trace = (sqrt p1 + sqrt p2)^2 / 2; MRC = p1 + p2; SC = max(p1, p2); p = branch power relative to its average, SNR = 20 dB + 10 log10(...). |
| 40 | teaching | Which combiner? | what each combiner needs and what it gives. values: average gains {'SC': {2: 1.7609125905568124, 4: 3.1875876262441283}, 'EGC': {2: 2.517350836882266, 4: 5.258471200857108}, 'MRC': {2: 3.010299956639812, 4: 6.020599913279624}}; BER 1e-3 SNR needed with 2 branches: SC 12.58 dB, EGC 11.71 dB, MRC 11.09 dB against 23.97 dB for one branch. EGC with N = 2 uses the closed form of Goldsmith 2005 Ch 7; SC by numerical averaging; all three checked by Monte Carlo. |
| 41 | teaching | BER with 1, 2 and 4 branches | BPSK BER with N-branch MRC in i.i.d. Rayleigh fading, SNR per bit per branch (values.mrc_bpsk, Goldsmith 2005 Ch 7). AWGN curve shown for reference. With N = 4 the curve is left of AWGN because the combined SNR is four times larger. N = 1, 2 and 4 checked by Monte Carlo at selected points; N = 8 at one point. |
| 42 | teaching | Reading the diversity gain | diversity gain read from the curves, MRC, BPSK or QPSK, i.i.d. Rayleigh. values.N_MRC at 1e-3: 23.97, 11.09, 4.03 dB; savings 12.9 and 7.1 dB (total 19.9 dB with 4 branches). At 1e-5: 44.0, 21.3, 10.0 dB. Slope rule N decades per 10 dB is a high-SNR approximation. |
| 43 | teaching | Diminishing returns | gain per doubling falls: values.N_MRC at 1e-3: 24.0, 11.1, 4.0, -0.7 dB (N = 8 checked at one Monte Carlo point). Independent equal-power Rayleigh branches. |
| 44 | teaching | SC, EGC and MRC compared | values.N_SC 12.58, values.N_EGC2 11.71, values.N_MRC[2] 11.09 dB at 1e-3 for BPSK, N = 2; one branch 23.97 dB. SC, EGC and MRC two-branch BERs each checked by Monte Carlo (values.py). |
| 45 | example | How much farther can we go? · Example 5 | Worked solution: (a) How many dB of SNR does the second antenna save?; (b) By what factor can the distance grow (Chapter 1: log-distance path loss)? |
| 46 | teaching | Combining branches · Demo |  |
| 47 | teaching | Read the curves · Practice |  |
| 48 | summary | Summary · Combining the branches | The key results of the section, one per card, and one common mistake. |
| 49 | teaching | Chapter 3 in one page |  |
