# Chapter 1 · Introduction and Radio Propagation · slide outline

This is the design of the Chapter 1 deck, written before any slide. It covers Weeks 1 to 3 of [`docs/course-plan.md`](../../../docs/course-plan.md). Once the slides exist, `make.py` writes `PLAN.md` from them; this outline stays as the approved design.

Kinds: cover, contents, opener, teaching, example, demo, summary. "Visual" names the figure the slide is built around. "Formula" names the only formula on the slide; a dash means none. "Check" names where a number on the slide is verified before it ships.

Target size: about 50 slides. Week 1 has 13, Week 2 has 21 and Week 3 has 17. The built deck adds one slide after Example 3, "Reading the radius from the plot", so it has 51 slides.

Sources named in the slide notes are the Stanford EE359 draft of Goldsmith's *Wireless Communications* (December 2019), which was the copy read. Its table and section numbers differ from the 2005 edition.

## Section 1 · Wireless communications today (Week 1)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | cover | Introduction and Radio Propagation | | | – | |
| 2 | contents | What this chapter covers | The four sections | Section list | – | |
| 3 | opener | Wireless communications today | | | – | |
| 4 | teaching | What makes wireless hard | The channel is shared, it changes in time, and power and spectrum are limited | Wired link vs. wireless link, side by side | – | |
| 5 | teaching | The parts of a wireless link | Transmitter, antennas, propagation channel, receiver, and what each does | Block diagram Tx → antenna → channel → antenna → Rx | – | |
| 6 | teaching | What a base station looks like | Masts, sector antennas, small cells and the equipment at the foot of the mast | Photos of a macro site, a sector antenna and a small cell, with labels | – | Photos with a free licence; source in aside |
| 7 | teaching | From Marconi to the smartphone | The main milestones of radio communication | Horizontal timeline | – | Dates against Goldsmith Ch 1 |
| 8 | teaching | Cellular generations, 1G to 6G | What each generation added: analog voice, digital voice, data, mobile broadband, 5G, 6G research | Stair diagram, one step per generation, each with its main service and a typical technique; 5G marked with "e.g. mmWave, massive MIMO" | – | Years against Goldsmith Ch 1 and 3GPP release dates |
| 9 | teaching | The radio spectrum | Where cellular, Wi-Fi, Bluetooth, GPS and mmWave bands sit | Log-frequency band chart, 100 MHz to 100 GHz | – | Band edges against ITU and 3GPP band lists |
| 10 | teaching | One spectrum, many systems | Cellular, Wi-Fi, Bluetooth, satellite and IoT trade range against data rate | Range vs. data rate map, log axes, one bubble per system | – | Ranges and rates as orders of magnitude; source noted in aside |
| 11 | teaching | Words used in this course | Base station, mobile, uplink, downlink, cell, handoff | Two cells, a moving phone, labelled arrows | – | |
| 12 | teaching | The road map of EE 414 | How the six chapters build on each other | Course map: channel → link → many users | – | |
| 13 | summary | Summary · Wireless communications today | Key ideas, one per card, and one common mistake | Cards | – | |

## Section 2 · Decibels, noise and the link budget (Week 2, first part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 14 | opener | Decibels, noise and the link budget | | | – | |
| 15 | teaching | Counting in decibels | In dB, products become sums. dB is a ratio, dBm a power referred to 1 mW, dBi an antenna gain. A short conversion example | Ladder of common values: 3 dB ≈ ×2, 10 dB = ×10, 0 dBm = 1 mW, 30 dBm = 1 W | $P_{\text{dBm}} = 10\log_{10}(P/1\,\text{mW})$ | Script |
| 16 | teaching | Noise sets the floor | The thermal noise density is about −174 dBm/Hz at 290 K. Total noise grows with bandwidth, and the receiver adds its noise figure | Bars of noise floor for 200 kHz, 20 MHz and 100 MHz, values printed on the bars | – (values in a table) | Script |
| 17 | teaching | SNR and the threshold | SNR is the gap in dB between signal and noise. A receiver needs a minimum SNR for its data rate and target error rate | Received power vs. time above the noise floor, the gap marked as SNR, a threshold line, outage periods shaded | – (gap shown on the plot) | |
| 18 | teaching | The link budget | Received power is transmit power plus gains minus losses, all in dB | Staircase diagram of power along the link | $P_r = P_t + G_t + G_r - L$ | |
| 19 | teaching | Margins | Why a design keeps extra dB above sensitivity | Staircase with sensitivity line and margin bracket | – | |
| 20 | example | A Wi-Fi link budget · Example 1 | Fill a link budget table and find the margin | Link budget table | as slide 18 | Script |
| 21 | summary | Summary · Decibels, noise and the link budget | | Cards | – | |

## Section 3 · Path loss (Week 2, second part)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 22 | opener | Path loss | | | – | |
| 23 | teaching | Three effects on three scales | Path loss, shadowing and multipath fading change over kilometres, tens of metres and wavelengths | Received power vs. distance with the three effects stacked | – | |
| 24 | teaching | How radio waves travel | Reflection, diffraction and scattering | City street sketch with one ray of each kind | – | |
| 25 | teaching | Free space: the Friis equation | Power spreads over a sphere; path loss grows by 20 dB per decade of distance | Expanding spheres; path loss vs. log distance | $L = 20\log_{10}\!\left(\tfrac{4\pi d}{\lambda}\right)$ in the budget of slide 18 | |
| 26 | teaching | Frequency matters | Between isotropic antennas at a fixed distance, a higher carrier has a larger free-space loss. Antenna gain can win it back | Free-space loss vs. distance at 900 MHz, 3.5 GHz and 28 GHz; the condition "isotropic antennas" printed on the plot | as slide 25 | Script |
| 27 | example | Free-space loss · Example 2 | Compute the loss of a 2.4 GHz link at 100 m | Worked steps | as slide 25 | Script |
| 28 | teaching | Two rays: the ground reflection | A direct ray and a reflected ray interfere. Beyond a critical distance, path loss grows by about 40 dB per decade | Geometry sketch; path loss vs. log distance with the 20 and 40 dB/decade slopes | – | Slopes and condition against Goldsmith Ch 2 |
| 29 | teaching | The log-distance model | One exponent $n$ sums up an environment: path loss grows by $10n$ dB per decade | Path loss vs. log distance for $n = 2, 3, 4$, slopes labelled 20, 30 and 40 dB/decade | $L(d) = L(d_0) + 10\,n\log_{10}(d/d_0)$ | |
| 30 | teaching | Typical path-loss exponents | Free space, urban, indoor and obstructed values of $n$ | Bar chart of $n$ by environment | – | Values against Goldsmith Ch 2 and Rappaport Ch 4 tables |
| 31 | teaching | Models from measurements | Okumura–Hata and its successors fit measured city data; engineers read them as curves | Fitted curves for urban, suburban and rural areas | – | Curve shapes only, no model formula |
| 32 | teaching | Indoors: walls and floors | Each wall or floor adds a loss in dB | Building cross-section with per-floor and per-wall losses | – | Example losses against Goldsmith Ch 2 |
| 33 | demo | Demo · Received power vs. distance | Change $n$, frequency and transmit power and watch where the link budget stops closing | Live plot from a Python script | – | Script |
| 34 | summary | Summary · Path loss | | Cards | – | |

## Section 4 · Shadowing and coverage (Week 3)

| # | Kind | Title | What the student learns | Visual | Formula | Check |
| --- | --- | --- | --- | --- | --- | --- |
| 35 | opener | Shadowing and coverage | | | – | |
| 36 | example | Coverage radius · Example 3 | Find the largest distance at which the link budget closes, with no shadowing yet | Path loss line crossing the allowed loss | as slide 29 | Script |
| 37 | teaching | Same distance, different power | Buildings and terrain make power vary around the path-loss line | Scatter of path loss around the mean line, labelled "simulated" unless measured data is found | – | |
| 38 | teaching | Shadowing is Gaussian in dB | The spread in dB follows a bell curve with standard deviation $\sigma$. In linear power this is the log-normal distribution, and the mean dB value is the median power | Histogram of the scatter in dB with a fitted bell curve | – | Typical $\sigma$ range against Goldsmith Ch 2 |
| 39 | teaching | Path loss plus shadowing | The full model: the mean line plus a random term in dB | Mean line with a ±σ band | $P_r = \bar{P}_r(d) + X_\sigma$ | |
| 40 | teaching | Outage probability | Outage is the tail of the bell curve below the threshold | Bell curve with the tail shaded | Read $Q(\cdot)$ from a table | |
| 41 | teaching | Reading the Q table | Turn a margin in units of $\sigma$ into a probability | Q-function table with three values highlighted | – | Script |
| 42 | teaching | The fade margin | Extra dB buys reliability | Table: reliability 90 %, 95 %, 99 % against margin 1.28σ, 1.645σ, 2.33σ; bell curves with the three margins marked | – (values in a table) | Script |
| 43 | example | Outage at the cell edge · Example 4 | Compute the outage of a link with a given margin and $\sigma$ | Worked steps with the shaded tail | as slides 39–42 | Script |
| 44 | example | Transmit power for 95 % reliability · Example 5 | Work the link budget backwards from the sensitivity, with a shadowing margin | Worked link budget with a margin row, solved for $P_t$ | as slides 18, 42 | Script |
| 45 | demo | Demo · Outage and margin | Change $\sigma$ and the margin and watch the outage tail grow and shrink | Live plot from a Python script | – | Script |
| 46 | teaching | From the edge to the whole cell | With mean power falling with distance and a fixed $\sigma$, the expected fraction of the cell area that is covered is higher than the reliability at the edge | Coverage map coloured by received power, edge ring marked | – | Goldsmith 2019 draft Table 2.3, recomputed in `values.py` |
| 47 | teaching | Coverage in practice | How operators use margins and drive tests | Drive-test style map with measured points | – | |
| 48 | example | Practice · Design a small link | Students fill a full budget with path loss and margin in pairs | Blank budget table | – | Script for the answer key |
| 49 | summary | Summary · Shadowing and coverage | | Cards | – | |
| 50 | summary | Chapter 1 in one page | The full link model: budget, path loss, shadowing, margin | One diagram joining the four sections | – | |

## Checks against the course plan

- **Coverage.** Week 1: slides 4–12. Week 2: noise and link budget (15–20), propagation and path-loss models (23–33). Week 3: shadowing (37–39), outage (40–45), coverage area (36, 46–47). Every topic in the three plan rows has a slide.
- **Formulas.** Only the plan's formulas appear: dB conversion (15), the link budget sum (18), Friis in dB (25), log-distance path loss (29), path loss plus shadowing (39) and outage read from a Q table (40). The noise floor, the SNR gap and the fade margins are shown as values in tables and plots, not as formulas.
- **Visuals.** All teaching, example and demo slides carry a figure, a diagram, a worked table or a live plot. The plan's visual for each week is present: spectrum chart (9), timeline (7, 8), base station photos (6), received power vs. distance (25, 28, 33), link budget table (20), scatter around the mean line (37), coverage map (46).
- **Demos.** Week 2 has the path-loss demo (33) and Week 3 the outage demo (45). Week 1 has no demo; the photos and the spectrum chart take its place.

## Open points

- **Measured data for slide 37.** The plan asks for measured path loss. Until a measured data set with a free licence is found, the scatter is simulated and labelled so.
- **Photo licences for slide 6.** The deck uses drawn sketches; photos can replace them once free-licence photos are found.

## Numbers to check before writing

Every value below comes from memory and is checked before it appears on a slide.

- Milestone dates and generation years (slides 7, 8).
- Band edges (slide 9) and range and rate figures (slide 10).
- Typical path-loss exponents (slide 30), wall and floor losses (slide 32).
- Typical shadowing $\sigma$ (slide 38).
