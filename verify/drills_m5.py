"""Re-derives every number stated in the Chapter 5 practice solutions.

Each entry of CHECKS reaches a stated number by a route the worked solution
does not take: the processing gain and the SIR in linear units, a tone jammer
despread chip by chip, the code length as a numerical root, m-sequences built
from their shift registers and correlated sample by sample, hit probabilities
from the binomial law and from brute-force searches, the Walsh codes from
scipy's Hadamard matrix with the late user simulated chip by chip, power
control run as its iteration and as a linear solve, and ALOHA from a seeded
Poisson simulation and the Poisson law.

A check carries `dp` when the solution prints the number rounded to that
many decimal places, and `abs` for a Monte Carlo value with its bound.

Run from verify/:  ../.venv/bin/python drills_m5.py
"""

import itertools
import math
import sys

import numpy as np
from scipy import optimize
from scipy.linalg import hadamard
from scipy.stats import binom, norm, poisson

DEFAULT_TOL = 5e-3
C0 = 3e8                               # the course takes c = 3e8 m/s

# ── generic tools ──────────────────────────────────────────────────────────


def db(ratio):
    """A power ratio in dB."""
    return 10 * math.log10(ratio)


def lin(dbv):
    """A dB value as a power ratio."""
    return 10 ** (dbv / 10)


def Q(x):
    """The Gaussian tail, from scipy."""
    return norm.sf(x)


def root(fn, lo, hi):
    """The root of fn on [lo, hi] by Brent's method."""
    return optimize.brentq(fn, lo, hi, xtol=1e-12)


def mseq(taps, n):
    """One period of the +-1 m-sequence of an n-stage Fibonacci register
    whose feedback is the XOR of the given stages (1-based)."""
    state = [1] * n
    out = []
    for _ in range(2 ** n - 1):
        out.append(state[-1])
        fb = 0
        for t in taps:
            fb ^= state[t - 1]
        state = [fb] + state[:-1]
    return np.array([1 - 2 * b for b in out])


def rho_frac(code, shift_chips, over=100):
    """The periodic autocorrelation of a code of rectangular chips at a delay
    in chips, by correlating the oversampled waveform sample by sample."""
    w = np.repeat(code, over)
    s = int(round(shift_chips * over))
    return float(np.mean(w * np.roll(w, s)))


# ── D5-01 ──────────────────────────────────────────────────────────────────
G1 = 2.56e6 / 20e3
J1 = lin(15)
SIR1 = G1 / J1                                    # linear, jammer divided by G
GREQ1 = root(lambda g: Q(math.sqrt(g / J1)) - 1e-3, 10, 1e4)
GINT1 = math.ceil(GREQ1)

# ── D5-02 ──────────────────────────────────────────────────────────────────
N2, J2, S2 = 64, lin(8), 0.5


def tone_var(n, j):
    """Sum of the squared samples of a tone of mean power j over n chips,
    which is the variance of the despread jammer for random chips."""
    k = np.arange(n)
    tone = math.sqrt(2 * j) * np.cos(2 * math.pi * 5 * k / n + 0.7)
    return float(np.sum(tone ** 2))


ARG2 = N2 / math.sqrt(tone_var(N2, J2) + N2 * S2)
N2NEW = root(lambda n: math.sqrt(n / (lin(14) + S2)) - ARG2, 10, 1e4)

# ── D5-03 ──────────────────────────────────────────────────────────────────
KT = 10 * math.log10(1.380649e-23 * 290 / 1e-3)   # -173.98 dBm/Hz


def noise_dbm(bw, n0_dbm_hz=-174, nf_db=3, pts=2001):
    """Noise power in a band: the flat PSD in mW/Hz, raised by the noise
    figure, integrated numerically over the band, then put back in dBm."""
    f = np.linspace(0, bw, pts)
    psd = np.full_like(f, 10 ** (n0_dbm_hz / 10) * 10 ** (nf_db / 10))
    return 10 * math.log10(np.trapezoid(psd, f))


NC3 = noise_dbm(3.072e6)
SNRC3 = -130 - NC3
G3 = db(3.072e6 / 120)
ND3 = noise_dbm(120)

# ── D5-04 ──────────────────────────────────────────────────────────────────
JI4 = lin(9)

# ── D5-05 ──────────────────────────────────────────────────────────────────
M127 = mseq([7, 6], 7)                            # x^7 + x^6 + 1, primitive
R025, R075, R050 = (rho_frac(M127, s) for s in (0.25, 0.75, 0.5))

# ── D5-06 ──────────────────────────────────────────────────────────────────
GA6, GB6 = lin(8), lin(5)
M32767 = mseq([15, 14], 15)                       # x^15 + x^14 + 1, primitive; N >> 1
RHO6 = rho_frac(M32767, 1 / 3, over=3)             # waveform correlation at a third of a chip
GL6 = GB6 * RHO6 ** 2


def mrc_snr(amps):
    """Output SNR of maximal-ratio combining built from its weights: each
    finger has unit-variance independent noise, and the weight is the
    finger's amplitude; SNR = (w.a)^2 / (w.w)."""
    a = np.asarray(amps, float)
    w = a.copy()
    return float(np.dot(w, a) ** 2 / np.dot(w, w))


MRC6 = mrc_snr([math.sqrt(GA6), RHO6 * math.sqrt(GB6)])
MRC6P = mrc_snr([math.sqrt(GA6), math.sqrt(GB6)])

# ── D5-07 ──────────────────────────────────────────────────────────────────
TC7 = 1 / 3.84e6
POW7 = np.array([1, 0.7, 0.45, 0.3])
G17 = lin(4)
# the best pair of fingers by brute force over all pairs, scored by the combiner
BEST7 = max(itertools.combinations(range(4), 2), key=lambda ij: mrc_snr([math.sqrt(POW7[i] * G17) for i in ij]))
MRC7_2 = mrc_snr([math.sqrt(POW7[i] * G17) for i in BEST7])
MRC7_4 = mrc_snr(np.sqrt(POW7 * G17))

# ── D5-08 ──────────────────────────────────────────────────────────────────
M63 = mseq([6, 5], 6)                             # x^6 + x^5 + 1, primitive

# ── D5-10 ──────────────────────────────────────────────────────────────────
FREE10 = binom.pmf(0, 9, 1 / 50)
KMAX10 = max(k for k in range(2, 200) if 1 - binom.pmf(0, k - 1, 1 / 50) <= 0.1)


def ps11(n, m=6):
    """The average symbol error rate of the hopping link with n channels,
    averaged over every channel a uniform hop can land on."""
    per_channel = [0.3 if k < m else 1e-4 for k in range(n)]
    return sum(per_channel) / n


NMIN11 = min(n for n in range(7, 2000) if ps11(n) <= 0.01)

# ── D5-13 ──────────────────────────────────────────────────────────────────
Z13 = norm.isf(0.005)
KS13 = max(k for k in range(2, 400) if Q(math.sqrt(128 / (k - 1))) <= 0.005)
KA13 = max(k for k in range(2, 400) if Q(math.sqrt(3 * 128 / (k - 1))) <= 0.005)
# FDMA: channels of the data bandwidth laid side by side across the spread band
RB13 = 9.6e3
FDMA13 = sum(1 for k in range(1000) if (k + 1) * RB13 <= 128 * RB13 * (1 + 1e-12))


def sir14(f):
    """SIR of user 1 as the ratio of its power to the sum of 24 interference
    variances, each of power 10^0.4 over f*N."""
    return 1 / sum(lin(4) / (f * 80) for _ in range(24))


# ── D5-15 ──────────────────────────────────────────────────────────────────
H8 = hadamard(8)
C5, C7 = H8[4], H8[6]


def late_output(b, bp, s=2):
    """Despreader output of user 1 (b1 = +1) with user 2 s chips late,
    built chip by chip from the two bits of user 2."""
    u2 = np.concatenate((bp * C7[8 - s:], b * C7[:8 - s]))
    return float(np.dot(C5 + u2, C5))


XCORR15 = int(np.dot(C5, C7))
AB15 = (late_output(1, 0) - 8, late_output(0, 1) - 8)

# ── D5-16 ──────────────────────────────────────────────────────────────────
G16 = np.array([0.5, 0.1, 0.02])


def pc_iterate(g, gt=5, rho=1 / 16, n=0.01, steps=400):
    """Run the distributed power-control update from equal powers."""
    p = np.ones(len(g))
    for _ in range(steps):
        rx = g * p
        sinr = rx / (n + rho * (rx.sum() - rx))
        p = gt / sinr * p
    return p


P16 = pc_iterate(G16)


def feasible16(k, gt=5, rho=1 / 16):
    """Spectral radius of the interference matrix below one."""
    f = gt * rho * (np.ones((k, k)) - np.eye(k))
    return max(abs(np.linalg.eigvals(f))) < 1


KMAX16 = max(k for k in range(1, 20) if feasible16(k))


def pc_lp(g, gt=5, rho=1 / 16, n=0.01):
    """The smallest total transmit power meeting SINR >= gt for every user,
    as a linear programme: g_k P_k - gt rho sum_{j!=k} g_j P_j >= gt n."""
    k = len(g)
    a_ub = np.array([[gt * rho * g[j] if j != i else -g[i] for j in range(k)] for i in range(k)])
    res = optimize.linprog(np.ones(k), A_ub=a_ub, b_ub=-gt * n * np.ones(k), bounds=[(0, None)] * k)
    return res.x


LP16 = pc_lp(G16)

# ── D5-18 ──────────────────────────────────────────────────────────────────
# one frame built bit period by bit period: (user, field) for every period
SLOT18 = ["tail"] * 4 + ["data"] * 60 + ["train"] * 24 + ["data"] * 60 + ["tail"] * 4 + ["guard"] * 8
FRAME18 = [(u, f) for u in range(10) for f in SLOT18]
TB18 = 1 / 500e3
T_SLOT18 = sum(1 for u, _ in FRAME18 if u == 0) * TB18
T_FRAME18 = len(FRAME18) * TB18
DATA18 = sum(1 for u, f in FRAME18 if u == 0 and f == "data")
# the periods after the last data bit of a slot, before the next slot starts
AFTER18 = len(SLOT18) - 1 - max(i for i, f in enumerate(SLOT18) if f == "data")
GUARD18 = SLOT18.count("guard")

# ── D5-19 ──────────────────────────────────────────────────────────────────
T19 = 0.2 * math.exp(-0.4)
L19 = root(lambda x: x * math.exp(-2 * x) - T19, 0.5, 5)


def aloha_mc(load, n=400_000, seed=5):
    """Pure ALOHA throughput by a seeded Poisson simulation in packet times."""
    rng = np.random.default_rng(seed)
    t = np.cumsum(rng.exponential(1 / load, n))
    gap = np.diff(t)
    ok = (gap[1:] > 1) & (gap[:-1] > 1)           # free before and after
    return ok.sum() / t[-1]


def slotted_mc(load, slots=400_000, seed=7):
    """Slotted ALOHA throughput by a seeded simulation: Poisson arrivals per
    slot, success when a slot holds exactly one."""
    rng = np.random.default_rng(seed)
    return float(np.mean(rng.poisson(load, slots) == 1))


# ── D5-20 ──────────────────────────────────────────────────────────────────
LBEST20 = optimize.minimize_scalar(lambda x: -poisson.pmf(1, x), bounds=(0.1, 5), method="bounded").x


CHECKS = [
    # D5-01
    dict(name="D5-01 gain", stated=128, dp=0, derive=lambda: G1),
    dict(name="D5-01 gain dB", stated=21.07, dp=2, derive=lambda: db(G1)),
    dict(name="D5-01 SIR out dB", stated=6.07, dp=2, derive=lambda: db(SIR1)),
    dict(name="D5-01 SIR out dB over 10", stated=0.607, dp=3, derive=lambda: db(SIR1) / 10),
    dict(name="D5-01 SIR out linear", stated=4.05, dp=2, derive=lambda: SIR1),
    dict(name="D5-01 sqrt SIR", stated=2.012, dp=3, derive=lambda: math.sqrt(SIR1)),
    dict(name="D5-01 Pb", stated=0.0221, dp=4, derive=lambda: Q(math.sqrt(SIR1))),
    dict(name="D5-01 inverse Q of 1e-3", stated=3.09023, dp=5, derive=lambda: norm.isf(1e-3)),
    dict(name="D5-01 required SIR", stated=9.550, dp=3, derive=lambda: norm.isf(1e-3) ** 2),
    dict(name="D5-01 jammer ratio", stated=31.62, dp=2, derive=lambda: J1),
    dict(name="D5-01 required gain (root)", stated=302.0, dp=1, derive=lambda: GREQ1),
    dict(name="D5-01 whole gain", stated=302, dp=0, derive=lambda: GINT1),
    dict(name="D5-01 largest rate bit/s", stated=8476.8, dp=1, derive=lambda: 2.56e6 / GINT1),
    dict(name="D5-01 largest rate kbit/s", stated=8.48, dp=2, derive=lambda: 2.56e6 / GINT1 / 1e3),
    dict(name="D5-01 check SIR at 302", stated=9.55, dp=2, derive=lambda: GINT1 / J1),
    dict(name="D5-01 check sqrt", stated=3.090, dp=3, derive=lambda: math.sqrt(GINT1 / J1)),
    dict(name="D5-01 check Pb", stated=0.0010, dp=4, derive=lambda: Q(math.sqrt(GINT1 / J1))),
    dict(name="D5-01 error 20 log G", stated=42.1, dp=1, derive=lambda: 20 * math.log10(G1)),
    dict(name="D5-01 error SIR", stated=27.1, dp=1, derive=lambda: 20 * math.log10(G1) - 15),
    dict(name="D5-01 target", stated=0.001, dp=3, derive=lambda: Q(norm.isf(1e-3))),
    # D5-02
    dict(name="D5-02 J linear", stated=6.310, dp=3, derive=lambda: J2),
    dict(name="D5-02 jammer variance (tone)", stated=403.8, dp=1, derive=lambda: tone_var(N2, J2)),
    dict(name="D5-02 std", stated=20.876, dp=3, derive=lambda: math.sqrt(tone_var(N2, J2) + N2 * S2)),
    dict(name="D5-02 argument", stated=3.0657, dp=4, derive=lambda: ARG2),
    dict(name="D5-02 Pb", stated=0.001086, dp=6, derive=lambda: Q(ARG2)),
    dict(name="D5-02 J at 14 dB", stated=25.12, dp=2, derive=lambda: lin(14)),
    dict(name="D5-02 14 dB over 10", stated=1.4, dp=1, derive=lambda: 14 / 10),
    dict(name="D5-02 J+s2 at 14 dB", stated=25.62, dp=2, derive=lambda: lin(14) + S2),
    dict(name="D5-02 J+s2 at 8 dB", stated=6.810, dp=3, derive=lambda: J2 + S2),
    dict(name="D5-02 new length (root)", stated=240.8, dp=1, derive=lambda: N2NEW),
    dict(name="D5-02 whole length", stated=241, dp=0, derive=lambda: math.ceil(N2NEW)),
    dict(name="D5-02 check ratio new", stated=9.407, dp=3, derive=lambda: 241 / (lin(14) + S2)),
    dict(name="D5-02 check root new", stated=3.067, dp=3, derive=lambda: math.sqrt(241 / (lin(14) + S2))),
    dict(name="D5-02 threshold growth (root)", stated=3.762, dp=3, derive=lambda: N2NEW / N2),
    dict(name="D5-02 whole-code growth", stated=3.77, dp=2, derive=lambda: math.ceil(N2NEW) / N2),
    dict(name="D5-02 6 dB factor", stated=3.98, dp=2, derive=lambda: lin(6)),
    dict(name="D5-02 error length", stated=254.8, dp=1, derive=lambda: N2 * lin(14) / J2),
    # D5-03
    dict(name="D5-03 10 log chip rate", stated=64.87, dp=2, derive=lambda: db(3.072e6)),
    dict(name="D5-03 chip-band noise", stated=-106.13, dp=2, derive=lambda: NC3),
    dict(name="D5-03 chip-band SNR", stated=-23.87, dp=2, derive=lambda: SNRC3),
    dict(name="D5-03 gain dB", stated=44.08, dp=2, derive=lambda: G3),
    dict(name="D5-03 SNR out", stated=20.21, dp=2, derive=lambda: -130 - ND3),
    dict(name="D5-03 margin", stated=10.21, dp=2, derive=lambda: -130 - ND3 - 10),
    dict(name="D5-03 weakest signal", stated=-140.21, dp=2, derive=lambda: ND3 + 10),
    dict(name="D5-03 10 log data rate", stated=20.79, dp=2, derive=lambda: db(120)),
    dict(name="D5-03 data-band noise", stated=-150.21, dp=2, derive=lambda: ND3),
    dict(name="D5-03 error double count", stated=64.29, dp=2, derive=lambda: -130 - ND3 + G3),
    dict(name="D5-03 gain ratio", stated=25600, dp=0, derive=lambda: 3.072e6 / 120),
    dict(name="D5-08 chip length m", stated=150, dp=0, derive=lambda: C0 / 2e6),
    dict(name="D5-08 extra length 1 m", stated=690, dp=0, derive=lambda: 2.3e-6 * C0),
    dict(name="D5-08 extra length 2 m", stated=45, dp=0, derive=lambda: 0.15e-6 * C0),
    dict(name="D5-14 3N", stated=240, dp=0, derive=lambda: 3 * 80),
    dict(name="D5-16 1/60 denominator", stated=60, dp=0, derive=lambda: 1 / (2 * G16[0] * P16[0] / 16)),
    dict(name="D5-16 2/75 denominator", stated=75, dp=0, derive=lambda: 2 / (0.01 + 2 * G16[0] * P16[0] / 16)),
    dict(name="D5-04 SF at 60 ksymbol/s", stated=64, dp=0, derive=lambda: 3.84e6 / 60e3),
    dict(name="D5-04 SF at 240 ksymbol/s", stated=16, dp=0, derive=lambda: 3.84e6 / 240e3),
    dict(name="D5-04 blocked SF 64 codes", stated=4, dp=0, derive=lambda: 64 // 16),
    dict(name="D5-13 FDMA users (channel count)", stated=128, dp=0, derive=lambda: FDMA13),
    dict(name="D5-19 load", stated=0.2, dp=1, derive=lambda: 800 * 500 / 2e6),
    # D5-04
    dict(name="D5-04 gain dB", stated=18.06, dp=2, derive=lambda: db(3.84e6 / 60e3)),
    dict(name="D5-04 interferer ratio", stated=7.943, dp=3, derive=lambda: JI4),
    dict(name="D5-04 SIR out", stated=8.057, dp=3, derive=lambda: 64 / JI4),
    dict(name="D5-04 SIR out dB", stated=9.06, dp=2, derive=lambda: db(64 / JI4)),
    dict(name="D5-04 argument", stated=2.8385, dp=4, derive=lambda: math.sqrt(64 / JI4)),
    dict(name="D5-04 P at SF 64", stated=0.00227, dp=5, derive=lambda: Q(math.sqrt(64 / JI4))),
    dict(name="D5-04 gain dB SF 16", stated=12.04, dp=2, derive=lambda: db(3.84e6 / 240e3)),
    dict(name="D5-04 SIR out SF 16", stated=2.014, dp=3, derive=lambda: 16 / JI4),
    dict(name="D5-04 argument SF 16", stated=1.419, dp=3, derive=lambda: math.sqrt(16 / JI4)),
    dict(name="D5-04 P at SF 16", stated=0.0779, dp=4, derive=lambda: Q(math.sqrt(16 / JI4))),
    dict(name="D5-04 two halvings", stated=6.02, dp=2, derive=lambda: db(4)),
    dict(name="D5-04 one halving", stated=3.01, dp=2, derive=lambda: db(2)),
    # D5-05
    dict(name="D5-05 delay of path 2 in chips", stated=1.25, dp=2, derive=lambda: 75 / C0 * 5e6),
    dict(name="D5-05 delay of path 3 in chips", stated=4.5, dp=1, derive=lambda: 270 / C0 * 5e6),
    dict(name="D5-05 offset of path 2", stated=0.25, dp=2, derive=lambda: 75 / C0 * 5e6 - 1),
    dict(name="D5-05 1+1/N", stated=1.00787, dp=5, derive=lambda: 1 + 1 / len(M127)),
    dict(name="D5-05 rho at 0.25 (m-sequence)", stated=0.748, dp=3, derive=lambda: R025),
    dict(name="D5-05 rho at 0.75 (m-sequence)", stated=0.244, dp=3, derive=lambda: R075),
    dict(name="D5-05 rho at 0.5 (m-sequence)", stated=0.496, dp=3, derive=lambda: R050),
    dict(name="D5-05 beta1", stated=0.598, dp=3, derive=lambda: 0.8 * R025),
    dict(name="D5-05 beta2", stated=0.195, dp=3, derive=lambda: 0.8 * R075),
    dict(name="D5-05 beta4", stated=0.248, dp=3, derive=lambda: 0.5 * R050),
    dict(name="D5-05 split weights", stated=0.992, dp=3, derive=lambda: R025 + R075),
    dict(name="D5-05 chip time ns", stated=200, dp=0, derive=lambda: 1 / 5e6 * 1e9),
    dict(name="D5-05 resolution m", stated=60, dp=0, derive=lambda: C0 / 5e6),
    dict(name="D5-05 delay 2 ns", stated=250, dp=0, derive=lambda: 75 / C0 * 1e9),
    dict(name="D5-05 delay 3 ns", stated=900, dp=0, derive=lambda: 270 / C0 * 1e9),
    # D5-06
    dict(name="D5-06 gamma1", stated=6.310, dp=3, derive=lambda: GA6),
    dict(name="D5-06 gamma2", stated=3.162, dp=3, derive=lambda: GB6),
    dict(name="D5-06 late finger (waveform)", stated=1.405, dp=3, derive=lambda: GL6),
    dict(name="D5-06 combined (MRC weights)", stated=7.715, dp=3, derive=lambda: MRC6),
    dict(name="D5-06 combined dB", stated=8.87, dp=2, derive=lambda: db(MRC6)),
    dict(name="D5-06 perfect (MRC weights)", stated=9.472, dp=3, derive=lambda: MRC6P),
    dict(name="D5-06 perfect dB", stated=9.76, dp=2, derive=lambda: db(MRC6P)),
    dict(name="D5-06 loss", stated=0.89, dp=2, derive=lambda: db(MRC6P / MRC6)),
    dict(name="D5-06 loss factor", stated=1.228, dp=3, derive=lambda: MRC6P / MRC6),
    dict(name="D5-06 error late finger", stated=2.108, dp=3, derive=lambda: GB6 * 2 / 3),
    dict(name="D5-06 error output", stated=9.25, dp=2, derive=lambda: db(GA6 + GB6 * 2 / 3)),
    dict(name="D5-06 error excess", stated=0.38, dp=2, derive=lambda: db((GA6 + GB6 * 2 / 3) / (GA6 + GL6))),
    dict(name="D5-06 late finger dB (figure)", stated=1.48, dp=2, derive=lambda: db(GL6)),
    # D5-07
    dict(name="D5-07 chip time us", stated=0.2604, dp=4, derive=lambda: TC7 * 1e6),
    dict(name="D5-07 gap 1 chips", stated=1.536, dp=3, derive=lambda: 0.4e-6 / TC7),
    dict(name="D5-07 gap 2 chips", stated=2.688, dp=3, derive=lambda: 0.7e-6 / TC7),
    dict(name="D5-07 gap 3 chips", stated=3.072, dp=3, derive=lambda: 0.8e-6 / TC7),
    dict(name="D5-07 gap 2 us", stated=0.7, dp=1, derive=lambda: 1.1 - 0.4),
    dict(name="D5-07 gap 3 us", stated=0.8, dp=1, derive=lambda: 1.9 - 1.1),
    dict(name="D5-07 gamma1 linear", stated=2.512, dp=3, derive=lambda: G17),
    dict(name="D5-07 best pair is paths 1 and 2", stated=0.0, abs=0, derive=lambda: float(BEST7 != (0, 1))),
    dict(name="D5-07 two-finger sum (MRC weights)", stated=1.7, dp=1, derive=lambda: MRC7_2 / G17),
    dict(name="D5-07 two fingers (MRC weights)", stated=4.270, dp=3, derive=lambda: MRC7_2),
    dict(name="D5-07 two fingers dB", stated=6.30, dp=2, derive=lambda: db(MRC7_2)),
    dict(name="D5-07 four-finger sum (MRC weights)", stated=2.45, dp=2, derive=lambda: MRC7_4 / G17),
    dict(name="D5-07 four fingers (MRC weights)", stated=6.154, dp=3, derive=lambda: MRC7_4),
    dict(name="D5-07 four fingers dB", stated=7.89, dp=2, derive=lambda: db(MRC7_4)),
    dict(name="D5-07 gain of extra fingers", stated=1.59, dp=2, derive=lambda: db(MRC7_4 / MRC7_2)),
    dict(name="D5-07 ratio of sums", stated=1.441, dp=3, derive=lambda: MRC7_4 / MRC7_2),
    # D5-08
    dict(name="D5-08 code length", stated=63, dp=0, derive=lambda: len(M63)),
    dict(name="D5-08 last shift with -1/N", stated=62, dp=0, derive=lambda: len(M63) - 1),
    dict(name="D5-08 chip time", stated=0.5, dp=1, derive=lambda: 1 / 2e6 * 1e6),
    dict(name="D5-08 bit time", stated=31.5, dp=1, derive=lambda: len(M63) / 2e6 * 1e6),
    dict(name="D5-08 delay chips", stated=4.6, dp=1, derive=lambda: 2.3e-6 * 2e6),
    dict(name="D5-08 rho at 4.6 is -1/63", stated=0.0, abs=1e-9, derive=lambda: rho_frac(M63, 4.6, 10) + 1 / 63),
    dict(name="D5-08 attenuation at 4.6", stated=-35.99, dp=2, derive=lambda: 20 * math.log10(abs(rho_frac(M63, 4.6, 10)))),
    dict(name="D5-08 delay chips 2", stated=0.3, dp=1, derive=lambda: 0.15e-6 * 2e6),
    dict(name="D5-08 1+1/63", stated=1.0159, dp=4, derive=lambda: 1 + 1 / 63),
    dict(name="D5-08 rho at 0.3", stated=0.695, dp=3, derive=lambda: rho_frac(M63, 0.3, 10)),
    dict(name="D5-08 attenuation at 0.3", stated=-3.16, dp=2, derive=lambda: 20 * math.log10(rho_frac(M63, 0.3, 10))),
    dict(name="D5-08 rho one period late", stated=1.0, abs=1e-12, derive=lambda: rho_frac(M63, 63, 10)),
    # D5-09
    dict(name="D5-09 gain dB", stated=18.06, dp=2, derive=lambda: db(64 * 100e3 / 100e3)),
    dict(name="D5-09 spread bandwidth MHz", stated=6.4, dp=1, derive=lambda: 64 * 100e3 / 1e6),
    dict(name="D5-09 hop rate bound (root)", stated=4e4, dp=0, derive=lambda: root(lambda rh: 1 / rh - 25e-6, 1e3, 1e6)),
    dict(name="D5-09 hops per symbol A", stated=5, dp=0, derive=lambda: (1 / 1e4) / (1 / 5e4)),
    dict(name="D5-09 hop time A us", stated=20, dp=0, derive=lambda: 1 / 5e4 * 1e6),
    dict(name="D5-09 symbol time A us", stated=100, dp=0, derive=lambda: 1 / 1e4 * 1e6),
    dict(name="D5-09 hop time B us", stated=625, dp=0, derive=lambda: 1 / 1600 * 1e6),
    dict(name="D5-09 symbols per hop B (count)", stated=625, dp=0,
         derive=lambda: int(np.sum(np.arange(0, 1 / 1600, 1e-6) < 1 / 1600 - 1e-12))),
    # D5-10
    dict(name="D5-10 meet (pair count)", stated=0.02, dp=2,
         derive=lambda: sum(a == b for a, b in itertools.product(range(50), repeat=2)) / 50 ** 2),
    dict(name="D5-10 one minus 1/N", stated=0.98, dp=2, derive=lambda: 49 / 50),
    dict(name="D5-10 free", stated=0.83375, dp=5, derive=lambda: FREE10),
    dict(name="D5-10 hit", stated=0.16625, dp=5, derive=lambda: 1 - FREE10),
    dict(name="D5-10 Pb", stated=0.0831, dp=4, derive=lambda: 0.5 * (1 - FREE10)),
    dict(name="D5-10 ln 0.9", stated=-0.10536, dp=5, derive=lambda: math.log(0.9)),
    dict(name="D5-10 ln 0.98", stated=-0.020203, dp=6, derive=lambda: math.log(0.98)),
    dict(name="D5-10 bound", stated=5.215, dp=3, derive=lambda: math.log(0.9) / math.log(0.98)),
    dict(name="D5-10 largest K (search)", stated=6, dp=0, derive=lambda: KMAX10),
    dict(name="D5-10 hit at K=6", stated=0.0961, dp=4, derive=lambda: 1 - binom.pmf(0, 5, 1 / 50)),
    dict(name="D5-10 hit at K=7", stated=0.1142, dp=4, derive=lambda: 1 - binom.pmf(0, 6, 1 / 50)),
    dict(name="D5-10 error (K-1)/N", stated=0.18, dp=2, derive=lambda: 9 / 50),
    # D5-11
    dict(name="D5-11 hit share", stated=0.15, dp=2, derive=lambda: 6 / 40),
    dict(name="D5-11 free share", stated=0.85, dp=2, derive=lambda: 34 / 40),
    dict(name="D5-11 free term", stated=0.000085, dp=6, derive=lambda: 34 / 40 * 1e-4),
    dict(name="D5-11 hit term", stated=0.045, dp=3, derive=lambda: 6 / 40 * 0.3),
    dict(name="D5-11 Ps", stated=0.0451, dp=4, derive=lambda: ps11(40)),
    dict(name="D5-11 numerator", stated=0.0099, dp=4, derive=lambda: 0.01 - 1e-4),
    dict(name="D5-11 denominator", stated=0.2999, dp=4, derive=lambda: 0.3 - 1e-4),
    dict(name="D5-11 largest share (root)", stated=0.03301, dp=5,
         derive=lambda: root(lambda x: x * 0.3 + (1 - x) * 1e-4 - 0.01, 0, 1)),
    dict(name="D5-11 bound on N", stated=181.8, dp=1, derive=lambda: 6 / root(lambda x: x * 0.3 + (1 - x) * 1e-4 - 0.01, 0, 1)),
    dict(name="D5-11 smallest N (search)", stated=182, dp=0, derive=lambda: NMIN11),
    dict(name="D5-11 gain dB", stated=22.60, dp=2, derive=lambda: db(NMIN11)),
    dict(name="D5-11 free channels at 182", stated=176, dp=0, derive=lambda: NMIN11 - 6),
    dict(name="D5-11 hit term at 182", stated=0.00989, dp=5, derive=lambda: 6 / NMIN11 * 0.3),
    dict(name="D5-11 free term at 182", stated=0.0000967, dp=7, derive=lambda: (1 - 6 / NMIN11) * 1e-4),
    dict(name="D5-11 Ps at 182", stated=0.00999, dp=5, derive=lambda: ps11(NMIN11)),
    dict(name="D5-11 one channel fewer", stated=181, dp=0, derive=lambda: NMIN11 - 1),
    dict(name="D5-11 Ps at 181", stated=0.01004, dp=5, derive=lambda: ps11(NMIN11 - 1)),
    # D5-12
    dict(name="D5-12 hop time us", stated=625, dp=0, derive=lambda: 1 / 1600 * 1e6),
    dict(name="D5-12 blocked (set union)", stated=37, dp=0, derive=lambda: len(set(range(10, 32)) | set(range(25, 47)))),
    dict(name="D5-12 free", stated=42, dp=0, derive=lambda: 79 - len(set(range(10, 32)) | set(range(25, 47)))),
    dict(name="D5-12 busy share", stated=0.468, dp=3, derive=lambda: 37 / 79),
    dict(name="D5-12 meet over 42 (pair count)", stated=0.0238, dp=4,
         derive=lambda: sum(a == b for a, b in itertools.product(range(42), repeat=2)) / 42 ** 2),
    dict(name="D5-12 meet over 79 (pair count)", stated=0.0127, dp=4,
         derive=lambda: sum(a == b for a, b in itertools.product(range(79), repeat=2)) / 79 ** 2),
    # D5-13
    dict(name="D5-13 inverse Q", stated=2.5758, dp=4, derive=lambda: Z13),
    dict(name="D5-13 required SIR", stated=6.635, dp=3, derive=lambda: Z13 ** 2),
    dict(name="D5-13 bound sync", stated=19.29, dp=2, derive=lambda: 128 / Z13 ** 2),
    dict(name="D5-13 3N", stated=384, dp=0, derive=lambda: 3 * 128),
    dict(name="D5-13 bound async", stated=57.9, dp=1, derive=lambda: 384 / Z13 ** 2),
    dict(name="D5-13 K async (search)", stated=58, dp=0, derive=lambda: KA13),
    dict(name="D5-13 K sync (search)", stated=20, dp=0, derive=lambda: KS13),
    dict(name="D5-13 K bound sync", stated=20.29, dp=2, derive=lambda: 1 + 128 / Z13 ** 2),
    dict(name="D5-13 K bound async", stated=58.9, dp=1, derive=lambda: 1 + 384 / Z13 ** 2),
    dict(name="D5-13 check SIR K=20", stated=6.737, dp=3, derive=lambda: 128 / 19),
    dict(name="D5-13 check root K=20", stated=2.596, dp=3, derive=lambda: math.sqrt(128 / 19)),
    dict(name="D5-13 check Pb K=20", stated=0.00472, dp=5, derive=lambda: Q(math.sqrt(128 / 19))),
    dict(name="D5-13 check SIR K=21", stated=6.4, dp=1, derive=lambda: 128 / 20),
    dict(name="D5-13 check root K=21", stated=2.5298, dp=4, derive=lambda: math.sqrt(128 / 20)),
    dict(name="D5-13 check Pb K=21", stated=0.00571, dp=5, derive=lambda: Q(math.sqrt(128 / 20))),
    dict(name="D5-13 error K with 2 SIR", stated=39, dp=0,
         derive=lambda: max(k for k in range(2, 400) if Q(math.sqrt(2 * 128 / (k - 1))) <= 0.005)),
    # D5-14
    dict(name="D5-14 Delta", stated=2.512, dp=3, derive=lambda: lin(4)),
    dict(name="D5-14 SIR equal", stated=10, dp=0, derive=lambda: 1 / sum(1 / (3 * 80) for _ in range(24))),
    dict(name="D5-14 root 10", stated=3.162, dp=3, derive=lambda: math.sqrt(10)),
    dict(name="D5-14 Pb equal", stated=0.000783, dp=6, derive=lambda: Q(math.sqrt(10))),
    dict(name="D5-14 SIR faded (variance sum)", stated=3.981, dp=3, derive=lambda: sir14(3)),
    dict(name="D5-14 root faded", stated=1.995, dp=3, derive=lambda: math.sqrt(sir14(3))),
    dict(name="D5-14 Pb faded", stated=0.0230, dp=4, derive=lambda: Q(math.sqrt(sir14(3)))),
    dict(name="D5-14 24 Delta", stated=60.29, dp=2, derive=lambda: 24 * lin(4)),
    dict(name="D5-14 SIR synchronous", stated=1.327, dp=3, derive=lambda: sir14(1)),
    dict(name="D5-14 root synchronous", stated=1.152, dp=3, derive=lambda: math.sqrt(sir14(1))),
    dict(name="D5-14 Pb synchronous", stated=0.125, dp=3, derive=lambda: Q(math.sqrt(sir14(1)))),
    dict(name="D5-14 SIR faded dB over 10", stated=0.6, dp=1, derive=lambda: db(sir14(3)) / 10),
    dict(name="D5-14 10 log 3", stated=4.77, dp=2, derive=lambda: db(3)),
    dict(name="D5-14 SIR synchronous dB", stated=1.23, dp=2, derive=lambda: db(sir14(1))),
    dict(name="D5-14 SIR synchronous dB over 10", stated=0.123, dp=3, derive=lambda: db(sir14(1)) / 10),
    dict(name="D5-14 error SIR", stated=3.822, dp=3, derive=lambda: 1 / sum(lin(4) / 240 for _ in range(25))),
    # D5-15
    dict(name="D5-15 aligned c5.c7", stated=0, dp=0, derive=lambda: XCORR15),
    dict(name="D5-15 A(2)", stated=6, dp=0, derive=lambda: AB15[0]),
    dict(name="D5-15 B(2)", stated=2, dp=0, derive=lambda: AB15[1]),
    dict(name="D5-15 output ++", stated=16, dp=0, derive=lambda: late_output(1, 1)),
    dict(name="D5-15 output +-", stated=12, dp=0, derive=lambda: late_output(1, -1)),
    dict(name="D5-15 output -+", stated=4, dp=0, derive=lambda: late_output(-1, 1)),
    dict(name="D5-15 output --", stated=0, dp=0, derive=lambda: late_output(-1, -1)),
    # D5-16
    dict(name="D5-16 rho gamma", stated=0.3125, dp=4, derive=lambda: 5 / 16),
    dict(name="D5-16 2 rho gamma", stated=0.625, dp=3, derive=lambda: 2 * 5 / 16),
    dict(name="D5-16 1 minus 2 rho gamma", stated=0.375, dp=3, derive=lambda: 1 - 2 * 5 / 16),
    dict(name="D5-16 S (iteration)", stated=0.1333, dp=4, derive=lambda: G16[0] * P16[0]),
    dict(name="D5-16 P1 (iteration)", stated=0.2667, dp=4, derive=lambda: P16[0]),
    dict(name="D5-16 P2 (iteration)", stated=1.333, dp=3, derive=lambda: P16[1]),
    dict(name="D5-16 P3 (iteration)", stated=6.667, dp=3, derive=lambda: P16[2]),
    dict(name="D5-16 K-1 bound", stated=3.2, dp=1, derive=lambda: 16 / 5),
    dict(name="D5-16 largest K (spectral radius)", stated=4, dp=0, derive=lambda: KMAX16),
    dict(name="D5-16 check scaled interference", stated=0.01667, dp=5, derive=lambda: 2 * G16[0] * P16[0] / 16),
    dict(name="D5-16 check denominator", stated=0.02667, dp=5, derive=lambda: 0.01 + 2 * G16[0] * P16[0] / 16),
    dict(name="D5-16 P1 (linear programme)", stated=0.2667, dp=4, derive=lambda: LP16[0]),
    dict(name="D5-16 P2 (linear programme)", stated=1.333, dp=3, derive=lambda: LP16[1]),
    dict(name="D5-16 P3 (linear programme)", stated=6.667, dp=3, derive=lambda: LP16[2]),
    dict(name="D5-16 check SINR", stated=5.00, dp=2,
         derive=lambda: G16[0] * P16[0] / (0.01 + (G16[1] * P16[1] + G16[2] * P16[2]) / 16)),
    dict(name="D5-16 error far SINR", stated=0.421, dp=3, derive=lambda: 0.02 / (0.01 + 0.6 / 16)),
    # D5-17
    dict(name="D5-17 channels for 60", stated=10.8, dp=1, derive=lambda: 60 * 0.18),
    dict(name="D5-17 total for 60", stated=11.8, dp=1, derive=lambda: 60 * 0.18 + 1),
    dict(name="D5-17 ratio", stated=77.78, dp=2, derive=lambda: 14 / 0.18),
    dict(name="D5-17 users (channel placement)", stated=77, dp=0,
         derive=lambda: sum(1 for i in range(200) if 0.5 + 0.18 * (i + 1) <= 14.5 + 1e-12)),
    dict(name="D5-17 unused MHz", stated=0.14, dp=2, derive=lambda: 14.5 - (0.5 + 0.18 * 77)),
    dict(name="D5-17 channels MHz", stated=13.86, dp=2, derive=lambda: 77 * 0.18),
    dict(name="D5-17 share", stated=0.924, dp=3, derive=lambda: 77 * 0.18 / 15),
    dict(name="D5-17 share percent", stated=92.4, dp=1, derive=lambda: 77 * 0.18 / 15 * 100),
    dict(name="D5-17 with guards", stated=14.86, dp=2, derive=lambda: 77 * 0.18 + 1),
    dict(name="D5-17 78 channels", stated=78, dp=0, derive=lambda: 77 + 1),
    dict(name="D5-17 78 channels MHz", stated=15.04, dp=2, derive=lambda: 78 * 0.18 + 1),
    dict(name="D5-17 error no guards", stated=83, dp=0, derive=lambda: math.floor(15 / 0.18)),
    # D5-18
    dict(name="D5-18 slot ms (timeline)", stated=0.32, dp=2, derive=lambda: T_SLOT18 * 1e3),
    dict(name="D5-18 frame ms (timeline)", stated=3.2, dp=1, derive=lambda: T_FRAME18 * 1e3),
    dict(name="D5-18 data share", stated=0.75, dp=2, derive=lambda: DATA18 / len(SLOT18)),
    dict(name="D5-18 user rate kbit/s", stated=37.5, dp=1, derive=lambda: DATA18 / T_FRAME18 / 1e3),
    dict(name="D5-18 frame time in s", stated=3.2e-3, tol=1e-9, derive=lambda: T_FRAME18),
    dict(name="D5-18 slot bit periods", stated=160, dp=0, derive=lambda: len(SLOT18)),
    dict(name="D5-18 bit period us", stated=2, dp=0, derive=lambda: TB18 * 1e6),
    dict(name="D5-18 delay spread us (timeline)", stated=24, dp=0, derive=lambda: AFTER18 * TB18 * 1e6),
    dict(name="D5-18 guard-only spread us", stated=16, dp=0, derive=lambda: GUARD18 * TB18 * 1e6),
    dict(name="D5-18 average rate kbit/s", stated=50, dp=0, derive=lambda: 160 * 500e3 / 1600 / 1e3),
    dict(name="D5-18 data bits per slot", stated=120, dp=0, derive=lambda: 60 + 60),
    dict(name="D5-18 burst rate kbit/s", stated=375, dp=0, derive=lambda: 120 / 0.32e-3 / 1e3),
    # D5-19
    dict(name="D5-19 packet time ms", stated=0.25, dp=2, derive=lambda: 500 / 2e6 * 1e3),
    dict(name="D5-19 exp(-0.4)", stated=0.67032, dp=5, derive=lambda: math.exp(-0.4)),
    dict(name="D5-19 two L", stated=-0.4, dp=1, derive=lambda: -2 * 0.2),
    dict(name="D5-19 throughput (Poisson simulation)", stated=0.134064, abs=2.5e-3, derive=lambda: aloha_mc(0.2)),
    dict(name="D5-19 throughput", stated=0.134064, dp=6, derive=lambda: T19),
    dict(name="D5-19 useful rate kbit/s", stated=268.1, dp=1, derive=lambda: 0.134064 * 2e3),
    # the Newton step redone from the printed operands, not from full precision
    dict(name="D5-19 ln T of printed T", stated=-2.0094, dp=4, derive=lambda: math.log(0.134064)),
    dict(name="D5-19 minus ln T", stated=2.0094, dp=4, derive=lambda: -math.log(0.134064)),
    dict(name="D5-19 f(1) from printed ln T", stated=0.0094, dp=4, derive=lambda: math.log(1) - 2 * 1 + 2.0094),
    dict(name="D5-19 Newton step from printed f(1)", stated=1.0094, dp=4, derive=lambda: 1 - 0.0094 / (1 / 1 - 2)),
    dict(name="D5-19 second Newton step below 1e-3", stated=0.0, abs=1e-3,
         derive=lambda: (math.log(1.0094) - 2 * 1.0094 - math.log(0.134064)) / (1 / 1.0094 - 2)),
    dict(name="D5-19 second load (root)", stated=1.009, dp=3, derive=lambda: L19),
    dict(name="D5-19 second load throughput (Poisson simulation)", stated=0.134064, abs=2.5e-3, derive=lambda: aloha_mc(L19)),
    dict(name="D5-19 check exponent", stated=-2.018, dp=3, derive=lambda: -2 * 1.009),
    dict(name="D5-19 check exp", stated=0.1329, dp=4, derive=lambda: math.exp(-2.018)),
    dict(name="D5-19 check T", stated=0.1341, dp=4, derive=lambda: 1.009 * math.exp(-2.018)),
    dict(name="D5-19 error slotted T", stated=0.1637, dp=4, derive=lambda: 0.2 * math.exp(-0.2)),
    dict(name="D5-19 error excess percent", stated=22, dp=0, derive=lambda: (0.2 * math.exp(-0.2) / T19 - 1) * 100),
    # D5-20
    dict(name="D5-20 empty (Poisson law)", stated=0.5488, dp=4, derive=lambda: poisson.pmf(0, 0.6)),
    dict(name="D5-20 throughput (Poisson law)", stated=0.3293, dp=4, derive=lambda: poisson.pmf(1, 0.6)),
    dict(name="D5-20 collision (Poisson law)", stated=0.1219, dp=4, derive=lambda: poisson.sf(1, 0.6)),
    dict(name="D5-20 bit/s", stated=263.4, dp=1, derive=lambda: poisson.pmf(1, 0.6) * 800),
    dict(name="D5-20 best load (search)", stated=1, dp=0, derive=lambda: LBEST20),
    dict(name="D5-20 best throughput", stated=0.3679, dp=4, derive=lambda: poisson.pmf(1, LBEST20)),
    dict(name="D5-20 gain factor", stated=1.117, dp=3, derive=lambda: poisson.pmf(1, 1) / poisson.pmf(1, 0.6)),
    dict(name="D5-20 gain percent", stated=11.7, dp=1, derive=lambda: (poisson.pmf(1, 1) / poisson.pmf(1, 0.6) - 1) * 100),
    dict(name="D5-20 shares add", stated=1.0000, dp=4, derive=lambda: sum(poisson.pmf(k, 0.6) for k in range(60))),
    dict(name="D5-20 error throughput at 2 (simulation)", stated=0.2707, abs=3e-3, derive=lambda: slotted_mc(2)),
    dict(name="D5-20 error throughput at 2", stated=0.2707, dp=4, derive=lambda: poisson.pmf(1, 2)),
    dict(name="D5-20 throughput (simulation)", stated=0.3293, abs=3e-3, derive=lambda: slotted_mc(0.6)),
    dict(name="D5-20 1+L", stated=1.6, dp=1, derive=lambda: 1 + 0.6),
    dict(name="D5-20 no collision", stated=0.8781, dp=4, derive=lambda: poisson.cdf(1, 0.6)),
    dict(name="D5-20 bits per slot", stated=2000, dp=0, derive=lambda: 800e3 * 2.5e-3),
    dict(name="D5-10 0.98^(K-1) bound", stated=0.9, dp=1, derive=lambda: 1 - 0.1),
    dict(name="D5-10 K bound", stated=6.215, dp=3, derive=lambda: 1 + math.log(0.9) / math.log(0.98)),
    dict(name="D5-11 error: channels without free hops", stated=180, dp=0, derive=lambda: math.ceil(0.3 * 6 / 0.01 - 1e-9)),
]


if __name__ == "__main__":
    import verify_drills
    sys.exit(verify_drills.main())
