# Chapter 2 · slide plan

One row per slide, in deck order. Kind: cover, opener, teaching, example or summary.

| # | Kind | Title | What the student learns |
| --- | --- | --- | --- |
| 1 | cover | Fading andMultipath |  |
| 2 | teaching | What this chapter covers |  |
| 3 | opener | Multipath and fading | Start of the section. |
| 4 | teaching | The fast scale | Chapter 1 averaged over wavelengths; zooming in shows power changing over a few centimetres. Left curve is only schematic; right trace is simulated (sum of 24 plane waves). Wavelength at 900 MHz = 33.3 cm (values.lam). |
| 5 | teaching | Many paths to one receiver | reflection, scattering and diffraction create several copies of the signal that arrive by different routes. |
| 6 | teaching | Two waves, two outcomes | two copies in step add, copies half a cycle apart cancel. Full cancellation needs equal amplitudes. |
| 7 | teaching | Many waves: a sum of arrows | the received signal is the sum of path arrows; moving a little rotates each arrow by a different amount. Same five arrows at three positions within one wavelength: the positions are the ones with the largest, the median and the smallest sum. Narrowband assumption: Goldsmith 2005 Sec. 3.2. |
| 8 | teaching | A quarter of a wavelength changes everything | moving a few centimetres changes the sum. Two equal waves from opposite directions: power 4cos^2(2 pi x / lambda), nulls half a wavelength apart. lambda = 33.3 cm at 900 MHz, 12.5 cm at 2.4 GHz, 1.07 cm at 28 GHz (values.lam). |
| 9 | teaching | Received power over time · Simulated | a moving receiver sees deep, short fades and longer smooth peaks. Trace from the sum-of-plane-waves model in common.Channel, 25 Hz Doppler (30 km/h at 900 MHz = 8.33 m/s / 0.333 m). |
| 10 | summary | Summary · Multipath and fading | The key results of the section, one per card, and one common mistake. |
| 11 | opener | Rayleigh and Rician fading | Start of the section. |
| 12 | teaching | No strong path: the Rayleigh model · Simulated | with many weak paths and no dominant one, the complex sum is a cloud centred on zero. 700 samples drawn from independent Gaussian in-phase and quadrature parts, average power 1. |
| 13 | teaching | The Rayleigh histogram · Simulated, 20 000 samples | the envelope histogram. Curve = Rayleigh envelope density for average power 1 (values.rician_env_pdf with K = 0), bars from 20 000 simulated samples. The envelope is Rayleigh distributed and the power is exponentially distributed. |
| 14 | teaching | Deep fades are rare, but they happen | probability of a fade of a given depth. Values.FADE_PROB: 10 dB: 9.516 %, 20 dB: 0.995 %, 30 dB: 0.100 % (power is exponential: P = 1 - exp(-x)); checked by Monte Carlo in values.py. The one-decade-per-10-dB rule is exact only for deep fades. |
| 15 | example | Fade margin in Rayleigh fading · Example 1 | Worked solution: (a) Read the fading margin from the plot of the previous slide.; (b) Does the link still close? |
| 16 | teaching | One strong path: the Rician model · Simulated | one dominant path plus many weak ones shifts the cloud away from zero. K = 6 dB in this picture. |
| 17 | teaching | The K factor | K as the ratio of the strong-path power to the scattered power, in dB. Curves: values.rician_env_pdf for average power 1; each integrates to 1 (checked in values.py). In linear terms Rayleigh is K = 0, which has no finite dB value. |
| 18 | teaching | Same average, different fades · Simulated | time traces for Rayleigh and two Rician cases at equal average power; sum-of-plane-waves model, 25 Hz Doppler. |
| 19 | teaching | Which model for which place? | Rayleigh when no component dominates; Rician when one does. Qualitative guidance consistent with Goldsmith 2005 Sec. 3.2. |
| 20 | example | A Rician link needs less margin · Example 2 | Worked solution: (a) Read the 99 % fading margin for each case.; (b) How much transmit power does K = 12 dB save compared with Rayleigh? |
| 21 | summary | Summary · Rayleigh and Rician fading | The key results of the section, one per card, and one common mistake. |
| 22 | opener | Doppler and time variation | Start of the section. |
| 23 | teaching | A moving receiver shifts the frequency | Doppler shift of one path. f_D = v / lambda is the maximum; a path at angle theta to the direction of motion gives f_D cos(theta). Goldsmith 2005 Sec. 3.2. |
| 24 | teaching | How big is the Doppler shift? | typical Doppler shifts. values.DOPPLER: walking 5 km/h at 2 GHz = 9.3 Hz; car 50 km/h at 2 GHz = 92.6 Hz; car 120 km/h at 2 GHz = 222.2 Hz; train 300 km/h at 2 GHz = 555.6 Hz. A shift of a few hundred hertz is tiny compared with the carrier but matters for how fast the channel changes. |
| 25 | example | Doppler shift of a car · Example 3 | Worked solution: (a) Convert the speed to m/s.; (b) Find the maximum Doppler shift. |
| 26 | teaching | One tone becomes a band | the Doppler spectrum. Classical (uniform scattering) U-shaped spectrum 1/sqrt(1-(f/fD)^2): Goldsmith 2005 Sec. 3.2 and 3.3.3. Drawn clipped near the edges where it is theoretically infinite. |
| 27 | teaching | Faster means more fades · Simulated | fade rate grows with the Doppler shift. Same fading pattern, position = f_D x time (in wavelengths): 5 Hz and 50 Hz. |
| 28 | teaching | Coherence time | coherence time Tc ~ 1/f_D, with f_D the maximum Doppler shift. Curve: classical correlation J0(2 pi f_D t); at t = 1/f_D it is 0.22. Other constants in use (0.423/f_D, 9/(16 pi f_D)) follow from other correlation levels. Goldsmith 2005 Sec. 3.3.3: Tc ~ 1/B_d. |
| 29 | example | A packet inside a fade · Example 4 | Worked solution: (a) Find f_D and T_c.; (b) How does the packet compare with T_c? And the burst? |
| 30 | teaching | Slow fading and fast fading | slow fading means symbol time much shorter than Tc, fast fading means symbol time longer than Tc. The words also have a scale meaning (shadowing slow, multipath fast), used in Chapter 1 and in many course notes. Goldsmith 2005 Sec. 3.3.3 and Table of channel types. |
| 31 | teaching | Fading trace · Demo |  |
| 32 | summary | Summary · Doppler and time variation | The key results of the section, one per card, and one common mistake. |
| 33 | opener | Delay spread and frequency selectivity | Start of the section. |
| 34 | teaching | Echoes arrive late | a longer route means a later copy. 300 m / (3e8 m/s) = 1 us (values.EXTRA_300M). Route lengths and strengths are illustrative. |
| 35 | teaching | The power delay profile | the profile and the RMS delay spread. Profile (0, 0 dB), (0.8 us, -3 dB), (2.65 us, -6 dB): mean delay 0.609 us, RMS spread 0.905 us (values.EX5, power-weighted, by hand: mean 0.609 us, variance 0.819 us^2). The arrow starts at the mean delay and is one RMS spread long. Goldsmith 2005 Sec. 3.3.1. |
| 36 | teaching | Typical delay spreads | typical RMS delay spreads. Goldsmith March 2020 draft Sec. 3.1: indoor 10 to 1000 ns, urban microcells 1 to 10 us, rural macrocells 10 to 100 us. |
| 37 | example | From a profile to a coherence bandwidth · Example 5 | Worked solution: (a) Find the coherence bandwidth.; (b) Two carriers 50 kHz apart: do they fade together? And two that are 2 MHz apart? |
| 38 | teaching | The channel as a filter | echoes make the frequency response ripple. Two paths, echo amplitude 0.8 of the direct path, delay 0.2 us and 1 us; notches fall where the echo is half a cycle out of step with the direct path. |
| 39 | teaching | Coherence bandwidth | coherence bandwidth Bc ~ 1/sigma. Goldsmith 2005 Sec. 3.3.2: Bc ~ 1/sigma, with constants such as 0.02/sigma (correlation 0.9) and 0.2/sigma (correlation 0.5) in use. Response: the three-path profile of Example 5 with fixed path phases. |
| 40 | teaching | Flat or selective? The frequency view | compare the signal bandwidth with Bc. Narrow band 0.05 MHz and wide band 6 MHz drawn on the same three-path response. |
| 41 | teaching | Flat or selective? The time view | a wide-band signal has short symbols; when the symbol time is not much larger than the delay spread the channel causes inter-symbol interference. Goldsmith 2005 Sec. 3.3.2 (flat fading corresponds to Ts >> sigma). |
| 42 | teaching | Which systems see which channel? · Example 6 |  |
| 43 | teaching | Four kinds of channel | slow or fast in time (symbol time against T_c), flat or selective in frequency (bandwidth against B_c); a frequency-selective channel can be static or time-varying. Remedies in Chapters 3 and 4. |
| 44 | teaching | Delay spread and notches · Demo |  |
| 45 | teaching | Classify the channel · Practice |  |
| 46 | summary | Summary · Delay spread and frequency selectivity | The key results of the section, one per card, and one common mistake. |
| 47 | teaching | Chapter 2 in one page |  |
