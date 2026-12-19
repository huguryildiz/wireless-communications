# Chapter 1 · slide plan

One row per slide, in deck order. Kind: cover, opener, teaching, example or summary.

| # | Kind | Title | What the student learns |
| --- | --- | --- | --- |
| 1 | cover | Introduction andRadio Propagation |  |
| 2 | teaching | What this chapter covers |  |
| 3 | opener | Wireless communications today | Start of the section. |
| 4 | teaching | What makes wireless hard | the channel is shared, it changes in time, and power and spectrum are limited. |
| 5 | teaching | The parts of a wireless link | transmitter, antennas, propagation channel, receiver, and what each does. |
| 6 | teaching | What a base station looks like · AI-generated illustrations | masts, sector antennas, small cells and the equipment at the foot of the mast. The photos are AI-generated illustrations, not real sites. |
| 7 | teaching | From Marconi to the smartphone | the main milestones of radio communication. Dates: Goldsmith 2019 draft, Ch. 1 (1895, 1901, Fessenden voice and music 1906, Tokyo 1979, Chicago 1983, 5G deployments 2019); GSM Finland 1991, 3G (NTT DoCoMo) 2001, LTE (Oslo, Stockholm) 2009. Fixed 5G service started in 2018; mobile 5G in 2019. |
| 8 | teaching | Cellular generations, 1G to 6G | what each generation added. Decades and the order-of-magnitude peak-rate steps for 3G and 4G: Goldsmith 2019 draft Ch. 1. Blue items are example technologies, not access schemes only. |
| 9 | teaching | The radio spectrum | where cellular, Wi-Fi, Bluetooth, GPS and mmWave bands sit. Representative bands, edges vary by region: GPS L1 1575.42 MHz; 5G n78 3.3–3.8 GHz; 5G FR2-1 24.25–52.6 GHz (FR2-2 reaches 71 GHz); Wi-Fi 2.4, 5 and 6 GHz bands. |
| 10 | teaching | One spectrum, many systems | systems trade range against data rate. Positions are qualitative. |
| 11 | teaching | Words used in this course | base station, mobile, uplink, downlink, cell, handoff. |
| 12 | teaching | The road map of EE 414 | how the six chapters build on each other. |
| 13 | summary | Summary · Wireless communications today | The key results of the section, one per card, and one common mistake. |
| 14 | opener | Decibels, noise and the link budget | Start of the section. |
| 15 | teaching | Counting in decibels | in dB, products become sums; dB, dBm and dBi; a short conversion. Check: 10 log10(200) = 23.01. |
| 16 | teaching | Noise sets the floor | noise density, growth with bandwidth, noise figure. Script: kT at 290 K = −174.0 dBm/Hz; floors −121.0, −101.0, −94.0 dBm. |
| 17 | teaching | SNR and the threshold | SNR as the gap in dB between signal and noise; the minimum SNR for a data rate and error rate; outage. |
| 18 | teaching | The link budget | received power is transmit power plus gains minus losses, in dB. Staircase numbers: 20 dBm + 10 dBi − 100 dB + 3 dBi = −67 dBm. |
| 19 | teaching | Margins | why a design keeps extra dB above sensitivity. Staircase: −67 dBm received, −85 dBm sensitivity, margin 18 dB. |
| 20 | example | A Wi-Fi link budget · Example 1 | Worked solution: (a) Fill the link budget.; (b) Find the margin. |
| 21 | summary | Summary · Decibels, noise and the link budget | The key results of the section, one per card, and one common mistake. |
| 22 | opener | Path loss | Start of the section. |
| 23 | teaching | Three effects on three scales | path loss, shadowing and multipath fading act over kilometres, tens of metres and wavelengths. Illustration with a fixed random seed, not measured data. |
| 24 | teaching | How radio waves travel | the three propagation mechanisms. In a city the mobile is often reached only by these indirect paths. |
| 25 | teaching | Free space: the Friis equation | power spreads over a sphere; free-space path loss grows 20 dB per decade. Curve computed in values.fspl. |
| 26 | teaching | Frequency matters · Between isotropic antennas | a higher carrier has a larger free-space loss between isotropic antennas. Script: 20 log10(28/0.9) = 29.86 dB. |
| 27 | example | Free-space loss · Example 2 | Worked solution: (a) Find the ratio inside the logarithm.; (b) Find the free-space path loss. |
| 28 | teaching | Two rays: the ground reflection | well beyond a critical distance, two-ray path loss approaches 40 dB per decade. Dashed: exact free-space curve and the far-field asymptote 20 log10(h_t h_r) − 40 log10 d. Slopes and d_c = 4 h_t h_r / lambda = 1.2 km for h_t 50 m, h_r 2 m, 900 MHz: Goldsmith 2019 draft Sec. 2.4 and Fig. 2.4. Curve computed in sec_c.two_ray_db. |
| 29 | teaching | The log-distance model | one exponent n sums up an environment; path loss grows by 10n dB per decade. |
| 30 | teaching | Typical path-loss exponents | typical values of n. Ranges: Goldsmith 2019 draft, Table 2.1. |
| 31 | teaching | Models from measurements · Okumura–Hata at 900 MHz, base station 30 m, mobile 1.5 m | empirical models fitted to measured city data. Curves computed from the Hata formulas in Goldsmith 2019 draft eqs. 2.62–2.64 (small/medium city, h_t 30 m, h_r 1.5 m, rural K = 35.94 for countryside); the formulas are not shown to students. |
| 32 | teaching | Indoors: walls and floors | each wall or floor adds a loss in dB. Values near 1 GHz: plasterboard 3.4 dB, concrete 13 dB (Goldsmith 2019 draft Table 2.5); outdoor-to-indoor 8–20 dB at 0.9–3 GHz (Goldsmith 2019 draft Sec. 2.5.5). |
| 33 | teaching | Received power vs. distance · Demo |  |
| 34 | summary | Summary · Path loss | The key results of the section, one per card, and one common mistake. |
| 35 | opener | Shadowing and coverage | Start of the section. |
| 36 | example | Coverage radius · Example 3 | Worked solution: (a) Find the largest loss the link can afford.; (b) Find the coverage radius. |
| 37 | teaching | Reading the radius from the plot · Example 3 |  |
| 38 | teaching | Same distance, different power · Simulated data | obstacles make power vary around the path-loss line. Simulated: n = 3.5, sigma = 8 dB, fixed seed; no licensed measured data set yet. |
| 39 | teaching | Shadowing is Gaussian in dB | shadowing is Gaussian in dB with standard deviation sigma; log-normal in linear power. Range 4–13 dB: Goldsmith 2019 draft Sec. 2.6. |
| 40 | teaching | Path loss plus shadowing | the full model, mean line plus a random term in dB. About 68 % of a Gaussian lies within one sigma. |
| 41 | teaching | Outage probability | outage is the tail of the bell curve below the threshold; P_out = Q(M/sigma) is read from a table. |
| 42 | teaching | Reading the Q table | turn a margin in units of sigma into a probability. Values computed with erfc in values.QTAB. |
| 43 | teaching | The fade margin | extra dB buys reliability. z values from the inverse Q: 1.2816, 1.6449, 2.3263. With sigma 8: 13.2 and 18.6 dB. |
| 44 | example | Outage at the cell edge · Example 4 | Worked solution: (a) Find the outage probability at the edge.; (b) Find the edge reliability. |
| 45 | example | Transmit power for 95 % reliability · Example 5 | Worked solution: (a) Find the shadowing margin.; (b) Find the transmit power. |
| 46 | teaching | Outage and margin · Demo |  |
| 47 | teaching | From the edge to the whole cell | with the mean power falling with distance and a fixed sigma, the expected covered fraction of the area exceeds the edge reliability. Table: Goldsmith 2019 draft Table 2.3 (eq. 2.49), recomputed in values.COVER; book rounds to two digits. Map simulated. |
| 48 | teaching | Coverage in practice · Simulated drive test | how operators combine prediction, margins and drive tests. The map is simulated. |
| 49 | teaching | Design a small link · Practice |  |
| 50 | summary | Summary · Shadowing and coverage | The key results of the section, one per card, and one common mistake. |
| 51 | teaching | Chapter 1 in one page |  |
