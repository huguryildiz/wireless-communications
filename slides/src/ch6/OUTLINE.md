# Chapter 6 · Cellular Systems and Next-Generation Networks · slide outline

Design of the Chapter 6 deck, written before any slide. It covers Weeks 12 to 14 of [`docs/course-plan.md`](../../../docs/course-plan.md). Once the slides exist, `make.py` writes `PLAN.md` from them; this outline stays as the approved design.

Kinds: cover, contents, opener, teaching, example, demo, practice, summary. "Visual" names the figure the slide is built around. "Check" names where a number on the slide is verified (`values.py`).

Allowed formulas (course plan). Week 12: cluster size N = i² + ij + j²; the SIR approximation (six equal first-tier interferers, reuse ratio D/R = √(3N), so S/I = (D/R)ⁿ / 6; with sectoring the 6 becomes 2). Week 13: traffic A = λ·H; Erlang B is read from a chart or table, its formula is not shown (it lives in `values.py`). No Erlang C. Week 14: none; beamforming and massive MIMO are system-level pictures, no MIMO capacity, no array-factor equation. Everything else (cell splitting power drop, trunking efficiency, handoff time) is arithmetic done in the example, not a displayed formula.

Sources. Order of topics from `ottawa/Lec_12`, `pitt4.pdf` / `pitt4_2.pdf` (cellular concept, reuse, SIR, sectoring, splitting, trunking) and `ubc.pdf` (trunking, GOS). Handoff has no good open reference, so Section 3 is written from textbook knowledge (Rappaport Ch 3, Goldsmith Ch 15) in new words. 5G and 6G figures come from the ITU-R and 3GPP documents named in `values.py`; targets are marked as targets. Every sentence is new and every figure is redrawn.

Conventions. Reuse maps use one colour per channel group and the same colour for co-channel cells. The wanted cell is outlined in red. Chapter 1 terms (path-loss exponent n, link budget, shadowing), Chapter 4 terms (subcarrier spacing, resource block, numerology) and Chapter 5 terms (FDMA/TDMA/CDMA/OFDMA, GSM 124 carriers × 8 slots) are reused and named. The 992 channels of GSM from Chapter 5 Example 5 are the spectrum of the city example in Section 5.

Target: about 58 slides, about 40 teaching slides of which at least two thirds carry a figure.

## Section 1 · The cellular concept: reuse and interference (Week 12, first part)

| # | Kind | Title | What the student learns | Visual | Check |
| --- | --- | --- | --- | --- | --- |
| 1 | cover | Cellular Systems and Next-Generation Networks | | | |
| 2 | contents | What this chapter covers | Seven sections; question: how do millions of users share a limited spectrum, and how does the network follow them? | Section list | |
| 3 | opener | The cellular concept | | | |
| 4 | teaching | Why many small cells? | One tower covers a big area but offers only as many calls as there are channels and needs huge power; many low-power cells reuse the same channels | One big cell vs seven small cells, call counters | Script |
| 5 | teaching | Reuse the same frequencies, far apart | Cells are drawn as hexagons (an idealisation); a cluster of N cells uses all channels once; the pattern repeats | Hex map, N = 7, colours, one cluster outlined | Script |
| 6 | teaching | Cluster size N = i² + ij + j² | Move i cells along one direction, turn 60°, move j cells: you land on the nearest co-channel cell; allowed N: 1, 3, 4, 7, 9, 12, 13 | Hex map with the (i, j) walk for N = 7 and N = 12, table of (i, j) | Script |
| 7 | example | Channels per cell · Example 1 | A band with 124 carriers (GSM 900, Chapter 5) shared by N = 4, 7, 12: carriers per cell, and why a small N gives more capacity | Bars of carriers per cell | Script |
| 8 | teaching | Co-channel interference | Co-channel cells use the same channels; the signal from the first ring of six interferers is the main disturbance; more reuse distance, less interference | Hex map with wanted cell and six interferers, arrows | |
| 9 | teaching | The SIR approximation | Wanted signal falls as Rⁿ, interference as Dⁿ; D/R = √(3N); S/I = (D/R)ⁿ / 6; in dB | Geometry sketch D, R, formula | Script |
| 10 | example | SIR for N = 3, 4, 7, 12 · Example 2 | n = 4: 11.3, 13.8, 18.7, 23.3 dB | Table with bars | Script |
| 11 | teaching | SIR against cluster size | Curves for n = 2, 3, 4: a larger N or a larger n both raise SIR; the GSM and analogue targets as horizontal lines | Plot SIR (dB) vs N | Script |
| 12 | example | Choose the cluster size · Example 3 | Required SIR 18 dB: n = 4 needs N = 7; n = 3 needs N = 19 (Chapter 1: the exponent decides) | Plot with read-off marks | Script |
| 13 | teaching | The real SIR is not a number | The formula gives a mean; shadowing and uneven geometry spread it; a design margin is added | Schematic SIR histogram with threshold | |
| 14 | demo | Reuse and SIR | Sliders: n, N; map and SIR bar | Demo mock-up | Run |
| 15 | summary | Summary · The cellular concept | | Cards | |

## Section 2 · Sectoring and cell splitting (Week 12, second part)

| # | Kind | Title | What the student learns | Visual | Check |
| --- | --- | --- | --- | --- | --- |
| 16 | opener | Sectoring and cell splitting | | | |
| 17 | teaching | Sectoring | Directional antennas (three 120° sectors) hear fewer co-channel cells: six interferers become about two; SIR rises by 10 log 3 ≈ 4.8 dB; each sector has a share of the channels | Hex map with sector wedges, interferers marked | Script |
| 18 | example | Sectoring buys a smaller cluster · Example 4 | N = 7 omni: 18.7 dB; N = 4 with sectors: 18.6 dB. Same quality, 7/4 = 1.75 times the channels per cell | Two-bar comparison | Script |
| 19 | teaching | Cell splitting | A congested cell is cut into smaller ones: half the radius, one quarter of the area, four times the cells; transmit power drops by 2ⁿ (12 dB for n = 4) | Hex map before and after, a congested cell split | Script |
| 20 | example | Splitting a city · Example 5 | 1280 km² with R = 1.6 km needs about 192 cells; R = 0.8 km needs about 770; the radio at the new site transmits 12 dB less | Before and after cell counts | Script |
| 21 | teaching | Small cells and layers | Macro, micro, pico and femto layers; 5G densifies with small cells (link to Section 7) | Layered cell sketch, radius ranges (orders of magnitude) | |
| 22 | summary | Summary · Sectoring and cell splitting | | Cards | |

## Section 3 · Handoff (Week 12, third part)

| # | Kind | Title | What the student learns | Visual | Check |
| --- | --- | --- | --- | --- | --- |
| 23 | opener | Handoff | | | |
| 24 | teaching | A call moves from cell to cell | A moving phone crosses cell borders; the call must continue; signal from two base stations along a drive | Drive-test style plot: two signals vs distance, crossing | Script |
| 25 | teaching | When to hand off | Handoff when the new cell is stronger by a margin (hysteresis); no margin gives ping-pong; too large a margin drops calls | Two curves with shadowing; handoff points for margin 0 and 6 dB | Script |
| 26 | teaching | Hard and soft handoff | Hard: break before make (GSM, LTE); soft: connected to two cells at once (CDMA, Chapter 5) | Two timelines | |
| 27 | teaching | A dropped call is worse than a blocked call | Handoff needs a free channel in the new cell; guard channels are reserved for handoff at the price of more blocking | Channel bar: normal and guard channels | |
| 28 | example | How often does a car hand off? · Example 6 | 100 km/h across a 1 km radius cell (about 72 s along a diameter); across a 100 m cell 7 s; so fast users stay on large cells | Timeline of crossings | Script |
| 29 | summary | Summary · Handoff | | Cards | |

## Section 4 · Trunking and Erlang B (Week 13, first part)

| # | Kind | Title | What the student learns | Visual | Check |
| --- | --- | --- | --- | --- | --- |
| 30 | opener | Trunking theory | | | |
| 31 | teaching | Share channels: trunking | Users far outnumber channels because they do not call at once; the price is blocking | 100 users, 10 channels icon grid | |
| 32 | teaching | Traffic in Erlangs | One Erlang = one channel busy all the time; A = λ · H | Timeline of one channel, 0.5 E | Script |
| 33 | example | Traffic of a district · Example 7 | 1.2 calls per hour per user, 2 min per call, 500 users: 0.04 E each, 20 E total | Tally | Script |
| 34 | teaching | Blocking and grade of service | When all channels are busy a new call is blocked and cleared; grade of service (GOS) is the blocking probability, 1 to 2 % typical | Block diagram: offered, carried, blocked | |
| 35 | teaching | The Erlang B chart | Blocking against offered traffic for several channel counts; assumptions: many users, random calls, blocked calls cleared | Erlang B chart (log scale) | Script |
| 36 | example | How many channels? · Example 8 | 20 E at 2 % blocking: read the chart and the table: 28 channels; carried traffic 19.6 E | Chart with read-off, small table | Script |
| 37 | teaching | Big groups are efficient | The same blocking: a pool of 10 channels carries 4.46 E (0.45 E per channel), 100 channels carry 84 E (0.84 per channel) | Curve of carried traffic per channel against channel count | Script |
| 38 | example | The price of sectors · Example 9 | A cell with 30 channels at 1 %: 20.3 E; three sectors of 10 channels: 13.4 E, a loss of a third | Two bars | Script |
| 39 | demo | Erlang B explorer | Sliders: channels, traffic; blocking readout and curve | Demo mock-up | Run |
| 40 | practice | Size the cell | A cell has 40 users per sector...: read channels and GOS from the chart and table | Blank chart | Key in aside |
| 41 | summary | Summary · Trunking | | Cards | |

## Section 5 · Capacity and coverage design (Week 13, second part)

| # | Kind | Title | What the student learns | Visual | Check |
| --- | --- | --- | --- | --- | --- |
| 42 | opener | Capacity and coverage | | | |
| 43 | example | Coverage: how far does a cell reach? · Example 10 | Link budget (Chapter 1) to a maximum path loss, then to a radius with the log-distance model; the radius sets the number of cells | Budget ladder in dB, radius | Script |
| 44 | teaching | From spectrum to subscribers | Chain: spectrum → channels → per cell (÷N) → Erlang B → traffic per cell → subscribers per cell → city | Flow diagram with the example numbers | Script |
| 45 | example | A city · Example 11 | 992 GSM channels (Chapter 5), N = 7, 2 % GOS, 0.04 E per user, 192 cells: subscribers per cell and in the city | Flow with numbers | Script |
| 46 | teaching | Coverage-limited or capacity-limited | Rural: few big cells, noise-limited, cost per area; city: many small cells, interference-limited, cost per user | Map: rural big cells, city small cells | |
| 47 | summary | Summary · Capacity and coverage | | Cards | |

## Section 6 · From 1G to 4G (Week 14, first part)

| # | Kind | Title | What the student learns | Visual | Check |
| --- | --- | --- | --- | --- | --- |
| 48 | opener | Generations of cellular systems | | | |
| 49 | teaching | 1G to 5G on one line | Each generation changes the multiple access (FDMA, TDMA, CDMA, OFDMA) and the aim (voice, data, video, everything) | Timeline with the Chapter 5 scheme per generation | Standards |
| 50 | teaching | LTE: OFDMA and reuse 1 | LTE reuses the whole band in every cell; cell-edge users are protected by coordinating resource blocks; Chapter 4 numerology | Cell with centre and edge resource colours | |
| 51 | example | LTE peak rate · Example 12 | 20 MHz = 100 blocks = 1200 subcarriers; 14 symbols per ms; 64-QAM: about 100 Mbit/s per layer before overhead; two layers about 150 Mbit/s after overhead (category 4) | Resource-grid count | Script |
| 52 | summary | Summary · 1G to 4G | | Cards | |

## Section 7 · 5G, 6G and the group project (Week 14, second part)

| # | Kind | Title | What the student learns | Visual | Check |
| --- | --- | --- | --- | --- | --- |
| 53 | opener | 5G, 6G and beyond | | | |
| 54 | teaching | What 5G aims at | Three use cases (broadband, ultra-reliable low latency, massive machine communication) and the ITU targets (marked as targets) | Triangle with targets | Standards |
| 55 | teaching | Spectrum: low, mid and millimetre bands | FR1 below 7.125 GHz, FR2 24.25 to 52.6 GHz; bandwidth per carrier up to 100 MHz and 400 MHz | Frequency bar | Standards |
| 56 | example | Why mmWave needs beams · Example 13 | 28 GHz loses 18 dB more than 3.5 GHz in free space (Chapter 1); a 64-element array gives about 18 dB back | Two path-loss lines, array gain bar | Script |
| 57 | teaching | Beamforming | Many small antennas with the right phase shifts add up in one direction; more elements, narrower beam; the beam is steered by the phases | Wavefront sketch and polar patterns for 4, 8, 16 elements | Script |
| 58 | teaching | Massive MIMO: many beams at once | A base station with tens of antennas serves several users on the same time and frequency with separate beams (system view) | Base station with beams to four users | |
| 59 | teaching | The 5G network | Radio access (gNB) and core; standalone or non-standalone with an LTE anchor; small cells and network slices | Block diagram | Standards |
| 60 | teaching | 6G directions | ITU-R IMT-2030 vision: new scenarios (sensing, AI, ubiquitous coverage), targets in 6G; research on sub-THz, intelligent surfaces; first systems expected around 2030 | Scenario ring, target card (marked targets) | Standards |
| 61 | teaching | Group design project | Brief: design a 5G small-cell deployment for a district: link budget, reuse plan, Erlang B capacity estimate, handoff plan; what the presentation must show | Pipeline from this course's chapters | |
| 62 | summary | Summary · 5G, 6G and beyond | | Cards | |
| 63 | teaching | Chapter 6 in one page | | Flow diagram | |
| 64 | teaching | The course in one page | Chapters 1 to 6 as one chain: channel, link, many users, cells | Chain diagram | |

## Changes after the Codex outline review (one round)

- Accepted: Erlang B examples distinguish offered from carried traffic (10, 30, 100 channels at 1 %: offered 4.46, 20.34, 84.06 E; carried 99 % of that); Example 8 gives 28 channels (27 gives 2.7 %); the city example states that 992 is before control channels, that cells share carriers unevenly (141 channels is an average) and that 192 cells is the area ratio, not a planned count; the 1800 MHz coverage example is not tied to the TDMA band of the city example; FR2 is split into FR2-1 (24.25 to 52.6 GHz, 400 MHz) and FR2-2 (52.6 to 71 GHz, 2 GHz, Release 17); the SIR estimate is described as a cell-edge estimate with equal interferers, not a mean; sectoring and beamforming gains carry their conditions (ideal 6 to 2 interferers; ideal phase alignment); the displayed 2ⁿ expression is dropped, only the numbers are shown; the LTE category 4 figure is a published limit, not derived from an overhead percentage; ITU numbers are marked as targets with their scope (1 ms is the URLLC user-plane target, 100 and 50 Mbit/s are dense-urban user-experienced targets, the IMT-2030 rates are research examples); handoff shows measurement averaging and time-to-trigger next to the margin; crossing times are along a diameter; Erlang B assumptions name Poisson arrivals; the practice question matches `values.PR` (16 channels per sector, 2 %, 0.03 E per user, 327 users); the beamforming slide has a live demo; the group project frame moves to the end of Week 13 and says what the Week 14 presentations show.
- Cut to reach about 60 slides: the summaries of Sections 2, 5 and 6 are merged into neighbouring summaries; the small-cell layer slide becomes a callout on the cell-splitting slide.
- Declined: dropping "Chapter 6 in one page" (the task asks for it).
