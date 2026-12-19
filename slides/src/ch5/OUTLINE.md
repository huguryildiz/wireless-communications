# Chapter 5 · Spread Spectrum and Multiple Access · slide outline

Design of the Chapter 5 deck, written before any slide. It covers Weeks 10 and 11 of [`docs/course-plan.md`](../../../docs/course-plan.md). Once the slides exist, `make.py` writes `PLAN.md` from them; this outline stays as the approved design.

Kinds: cover, contents, opener, teaching, example, demo, practice, summary. "Visual" names the figure the slide is built around. "Check" names where a number on the slide is verified (`values.py`).

Allowed formulas (course plan): processing gain = spread bandwidth / data rate (Week 10). Week 11 has none. The dB form of the gain (add the gain in dB) is the same formula. No correlation integrals, no Gold-code construction, no capacity equations. The RAKE receiver is shown as an idea only. ALOHA throughput is read from a plotted curve.

Sources. Order of topics: Stanford EE359 L18 and L19 as listed in the chapter map (not in `source/references/`; ideas known from Goldsmith Ch 13 and 14, which are the textbook check). Every sentence is new and every figure is redrawn. System numbers are rebuilt from their defining parameters in `values.py` and asserted against the values the standards state: GPS IS-GPS-200 (C/A code), TIA/EIA IS-95, 3GPP TS 25.213 (WCDMA), IEEE 802.11-2020 Clause 15 (DSSS, Barker), Bluetooth Core Specification (BR/EDR hopping), 3GPP TS 45.001 (GSM), 3GPP TS 36.211 (LTE).

Conventions. Chip = one symbol of the spreading code. Examples use short codes (Barker 11, length 7 to 31) so that waveforms are readable. Chapter 4 terms (subcarrier, resource grid, cyclic prefix) and Chapter 2 terms (delay spread, multipath) are reused. Time-frequency diagrams use one fixed colour per user across the whole chapter.

Target: 48 slides, about 30 teaching slides of which at least two thirds carry a figure.

## Section 1 · Spread spectrum and DSSS (Week 10, first part)

| # | Kind | Title | What the student learns | Visual | Check |
| --- | --- | --- | --- | --- | --- |
| 1 | cover | Spread Spectrum and Multiple Access | | | |
| 2 | contents | What this chapter covers | Four sections; question: how do many users share one radio channel, and why would we spread a signal over more bandwidth than it needs? | Section list | |
| 3 | opener | Spread spectrum and DSSS | | | |
| 4 | teaching | Spreading widens the signal | Same power, much wider band, much lower power density | Spectrum before and after (area equal, height small) | Script |
| 5 | teaching | Why spread? | Four reasons: resist narrowband interference, resist multipath, let many users share a band, hide the signal (GPS, military) | Four-card diagram | |
| 6 | teaching | DSSS: multiply by a fast code | Each data bit is multiplied by a chip sequence; the chip rate is N times the bit rate; example: 802.11b Barker code of 11 chips | Waveforms: data, code, product | Script |
| 7 | teaching | Despreading: multiply again | Same code at the receiver restores the bit; a wrong or shifted code gives noise-like output | Waveforms: received, code, product, integrated output | Script |
| 8 | teaching | What despreading does to interference | The wanted signal collapses back to a narrow band; a narrowband jammer is spread out and mostly falls outside the filter | Three spectra: received, after despreading, after filter | Script |
| 9 | teaching | Processing gain | Gain = spread bandwidth / data rate; in dB; the price of the gain is bandwidth | Bar picture of bandwidth ratio; formula | Script |
| 10 | example | Processing gain of four systems · Example 1 | GPS C/A 20460 (43.1 dB), IS-95 128 (21.1 dB), WCDMA voice 315 (25.0 dB), 802.11b Barker 11 (10.4 dB) | Table, log bars | Standards |
| 11 | example | GPS below the noise · Example 2 | A GPS signal sits about 15 dB below the noise before despreading and about 28 dB above it after | Level ladder in dB | Script |
| 12 | teaching | Chips and multipath | Chip time sets the path resolution; paths later than a chip look like noise to the code; a RAKE receiver adds the resolved paths (idea only) | Power delay profile with fingers, chip width marked | Script |
| 13 | teaching | Spreading codes | Codes are pseudo-random sequences from a shift register; good ones have a sharp autocorrelation peak | 5-stage shift register, autocorrelation plot of the length-31 sequence | Script |
| 14 | demo | Spread your own data | Sliders: spreading factor, jammer power; watch spectrum and error count | Demo mock-up | Run |
| 15 | summary | Summary · Spread spectrum and DSSS | | Cards | |

## Section 2 · Frequency hopping (Week 10, second part)

| # | Kind | Title | What the student learns | Visual | Check |
| --- | --- | --- | --- | --- | --- |
| 16 | opener | Frequency hopping | | | |
| 17 | teaching | A hopping pattern | The carrier jumps between channels in a pseudo-random order known to both ends | Time-frequency grid with one user's path | Script |
| 18 | teaching | Slow and fast hopping | Slow: several symbols per hop; fast: several hops per symbol; trade-offs | Two grids side by side | |
| 19 | teaching | Hopping dodges interference | A narrowband interferer or a second network hits only some hops; errors are spread out and coded away | Grid with an interferer column and a second user, collisions marked | Script |
| 20 | teaching | Bluetooth hops | 79 channels of 1 MHz, 1600 hops per second; adaptive hopping skips channels used by Wi-Fi | Channel strip with Wi-Fi blocks | Standard |
| 21 | example | Bluetooth next to Wi-Fi · Example 3 | Dwell time, hops per second, share of channels covered by one Wi-Fi channel | Channel strip | Script |
| 22 | teaching | DSSS or FHSS? | Compare bandwidth use, sync, near-far, typical systems | Table | |
| 23 | summary | Summary · Frequency hopping | | Cards | |

## Section 3 · CDMA (Week 11, first part)

| # | Kind | Title | What the student learns | Visual | Check |
| --- | --- | --- | --- | --- | --- |
| 24 | opener | Code division multiple access | | | |
| 25 | teaching | Same band, same time, different codes | Users transmit together over the full band; each has its own code | Stacked spectra of three users, coloured codes | |
| 26 | teaching | Orthogonal codes | Walsh codes of length 4 or 8: the product of two different codes sums to zero | Walsh matrix as black-white grid with a worked pair | Script |
| 27 | teaching | Two users on the air | Signals add; despreading with user 1's code returns user 1's bits and cancels user 2 | Waveforms: sum, despread output | Script |
| 28 | teaching | Near-far and power control | A close phone drowns a far one; the base station tells phones to adjust power many times a second | Cell sketch, received power bars before and after control | Standards |
| 29 | teaching | More users, more noise | Each added user raises the interference for everybody; errors grow gradually: soft capacity | Simulated BER against number of users, three spreading factors | Simulation |
| 30 | teaching | CDMA in real standards | IS-95 and WCDMA: channelization (Walsh/OVSF) plus scrambling, chip rates and bandwidths | Table, code tree | Standards |
| 31 | example | Spreading factor and rate · Example 4 | WCDMA: a table of spreading factor against symbol rate (no formula, read the table); which factor gives 120 ksymbol/s | Code tree with rates | Standard |
| 32 | demo | Share a band by code | Sliders: users, spreading factor; BER of user 1 | Demo mock-up | Run |
| 33 | summary | Summary · CDMA | | Cards | |

## Section 4 · Multiple access schemes (Week 11, second part)

| # | Kind | Title | What the student learns | Visual | Check |
| --- | --- | --- | --- | --- | --- |
| 34 | opener | Multiple access schemes | | | |
| 35 | teaching | One channel, many users | Resources: frequency, time, code; each scheme cuts one or two of them | Cube / three-axis sketch | |
| 36 | teaching | FDMA | Each user a frequency slot for the whole time; guard bands; simple, wastes capacity when idle | Time-frequency diagram | |
| 37 | teaching | TDMA | Each user the whole band for a short slot, in turn; guard times and synchronisation | Time-frequency diagram | |
| 38 | teaching | GSM: FDMA and TDMA together | 200 kHz carriers, 8 slots per frame of 4.615 ms | Time-frequency diagram with frame | Standard |
| 39 | example | Channels of a GSM band · Example 5 | 25 MHz gives 124 carriers and 992 channels | Table | Standard |
| 40 | teaching | CDMA on the grid | Everyone everywhere, separated by a code axis | Time-frequency diagram with code layers | |
| 41 | teaching | OFDMA | Users get groups of subcarriers for some symbols (Chapter 4 grid); LTE downlink | Resource-grid diagram with users | Standard |
| 42 | teaching | Random access: ALOHA | Users send when they like; collisions; slotted ALOHA doubles the best throughput | Timeline with collisions, throughput curves | Script |
| 43 | example | How much does ALOHA carry? · Example 6 | Best throughput 18.4 % (pure) and 36.8 % (slotted) of 1 Mbit/s | Curve read-off | Script |
| 44 | teaching | Listen before talk: CSMA/CA | Wi-Fi senses the channel and backs off | Timeline of three stations | |
| 45 | practice | Fill in the table | Students fill the blank comparison table and choose a scheme for four scenarios | Blank table | Key in aside |
| 46 | teaching | Advantages and limits | The comparison table, filled | Table | |
| 47 | summary | Summary · Multiple access schemes | | Cards | |
| 48 | teaching | Chapter 5 in one page | | Flow diagram | |

## Changes after the Codex outline review (one round)

- Accepted: no formula on the spreading-factor slide; chip rate is used as the spread bandwidth and the gain is taken against the information rate (stated on the slides); GPS example states its assumptions (290 K noise, chip-rate bandwidth, ideal receiver); the CDMA slides say that the waveform example uses ideal synchronous Walsh codes while the capacity curve uses random codes; GSM example shows 124 carriers (125 minus the edge guard) and notes that 992 is before control channels; Barker 11 is quoted for the 1 and 2 Mbit/s modes; Bluetooth hopping is "up to 1600 hops/s"; no claim that coding removes all errors; ALOHA assumptions (Poisson traffic, equal frame length) stated; FDD/TDD slide cut; the practice table comes before the filled table; random access gets a time-frequency picture.
- Declined: moving the multiple-access overview (FDMA, TDMA) before CDMA. CDMA follows directly from DSSS and needs no overview first; the plan order FDMA, TDMA, CDMA, OFDMA is kept inside Section 4 where the schemes are compared side by side.

## Changes after the Codex deck review (one round)

- Accepted and applied: scrambling codes may be complex-valued; power control keeps phones at the signal quality each needs, about equal power; equal-area spreading figure; echoes later than a chip are mostly rejected, not harmless, and path resolution is stated as a path-length difference; late-code direction in the despreading figure; demo FFT length; ALOHA formulas only in `values.py`; wording of Bluetooth (basic rate, slots, 22 MHz typical), coding claims, GSM allocated share, LTE block and scheduling times, OFDMA orthogonality condition, random access wording; user and Walsh row numbering; OVSF indices from 0; CSMA backoff freezing; Goldsmith section numbers; CDMA demo mock-up matches the demo.
- Declined: none of substance.
