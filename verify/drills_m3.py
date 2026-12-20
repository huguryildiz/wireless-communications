"""Re-derives every number stated in the Chapter 3 practice solutions.

Each entry of CHECKS reaches a stated number by a route the worked solution
does not take: the Gaussian tail from scipy, a required SNR found as a
numerical root of the forward error rate, the average error rate as a
numerical integral of the noise-only rate over the SNR density (exponential,
gamma, or the density of the largest branch), seeded Monte Carlo runs of
the fading branches and of the combiners, and outages as integrals of the
SNR density up to the threshold.

A check carries `dp` when the solution prints the number rounded to that
many decimal places, `tol` (relative) for a small number printed with a
mantissa, and `abs` for a Monte Carlo estimate.

Run from verify/:  ../.venv/bin/python drills_m3.py
"""

import math
import sys

import numpy as np
from scipy import integrate, optimize
from scipy.stats import norm

DEFAULT_TOL = 5e-3

# ── generic tools ──────────────────────────────────────────────────────────


def lin(d):
    """A ratio in dB as a linear ratio."""
    return 10 ** (d / 10)


def db(x):
    """A linear power ratio in dB."""
    return 10 * math.log10(x)


def Q(x):
    """The Gaussian tail, from scipy."""
    return float(norm.sf(x))


def root(fn, lo, hi):
    """The root of fn on [lo, hi] by Brent's method."""
    return optimize.brentq(fn, lo, hi, xtol=1e-14)


def qinv(p):
    """The z with Q(z) = p, as a root of scipy's survival function."""
    return root(lambda z: norm.sf(z) - p, -10, 40)


def ber_bpsk(g):
    """BPSK (and QPSK per bit) in noise at linear SNR per bit g."""
    return Q(math.sqrt(2 * g))


def ber_16qam(g):
    """16-QAM with Gray labels in noise, from a direct count over the four levels
    of one axis (not the three-term formula): sum over sent level and decided level."""
    a = math.sqrt(0.8 * g)                              # d over the noise deviation
    levels = [-3, -1, 1, 3]
    bits = {-3: (0, 0), -1: (0, 1), 1: (1, 1), 3: (1, 0)}
    edges = [-math.inf, -2, 0, 2, math.inf]             # thresholds in units of d
    tot = 0.0
    for s in levels:
        for j, r in enumerate(levels):
            # probability that the noise moves level s into the cell of level r
            p = norm.cdf((edges[j + 1] - s) * a) - norm.cdf((edges[j] - s) * a)
            nerr = sum(x != y for x, y in zip(bits[s], bits[r]))
            tot += p * nerr
    return tot / (4 * 2)                                # four levels, two bits each


def avg_exp(f, gbar, n=1):
    """E[f(gamma)] for gamma with the gamma density of n exponential branches
    of mean gbar each (n = 1 is Rayleigh), by numerical integration split at
    a few multiples of the mean so quad sees where the mass is."""
    pdf = lambda x: x ** (n - 1) * math.exp(-x / gbar) / (gbar ** n * math.factorial(n - 1))
    cuts = [0, 0.01 * gbar, 0.1 * gbar, gbar, 5 * gbar, 50 * gbar, math.inf]
    return sum(integrate.quad(lambda x: f(x) * pdf(x), lo, hi, limit=400, epsabs=1e-16, epsrel=1e-10)[0]
               for lo, hi in zip(cuts, cuts[1:]))


def mc_rayleigh_ber(gbar, n=4_000_000, seed=3):
    """Average BPSK error rate in Rayleigh fading by drawing the SNR and the bit decision."""
    rng = np.random.default_rng(seed)
    g = rng.exponential(gbar, n)
    noise = rng.standard_normal(n)
    return float(np.mean(np.sqrt(2 * g) + noise < 0))


def need(f, target, lo=1e-3, hi=200):
    """The linear SNR at which a falling error rate f meets the target, by a root."""
    return root(lambda g: math.log(f(g)) - math.log(target), lo, hi)


def ray_bpsk(gbar):
    """Average BPSK error rate in Rayleigh fading, as a numerical integral."""
    return avg_exp(ber_bpsk, gbar)


def ray_16qam(gbar):
    """Average 16-QAM error rate in Rayleigh fading, the level count integrated over the density."""
    return avg_exp(ber_16qam, gbar)


def F_int(c):
    """The Rayleigh average of Q(sqrt(2 gamma)) at mean SNR c, by integration."""
    return avg_exp(ber_bpsk, c)


def out_int(g0, gbar):
    """Rayleigh outage as the integral of the exponential density from 0 to g0."""
    return integrate.quad(lambda x: math.exp(-x / gbar) / gbar, 0, g0, epsabs=1e-15)[0]


def mc_sc_outage(g0, gbars, n=4_000_000, seed=5):
    """Selection outage by drawing independent exponential branches."""
    rng = np.random.default_rng(seed)
    best = np.max(np.stack([rng.exponential(g, n) for g in gbars]), axis=0)
    return float(np.mean(best < g0))


def sc_mean(N):
    """Mean of the largest of N unit exponentials, as the integral of 1 - CDF."""
    return integrate.quad(lambda x: 1 - (1 - math.exp(-x)) ** N, 0, math.inf)[0]


def egc_mean_mc(N, n=2_000_000, seed=9):
    """Mean EGC output SNR over one branch average, by drawing Rayleigh amplitudes."""
    rng = np.random.default_rng(seed)
    r = np.sqrt(rng.exponential(1.0, (N, n)))
    return float(np.mean(r.sum(axis=0) ** 2 / N))


def sc2_bpsk(gbar):
    """Two-branch selection, BPSK: Q(sqrt(2 g)) over the density of the larger branch."""
    pdf = lambda x: 2 / gbar * math.exp(-x / gbar) * (1 - math.exp(-x / gbar))
    cuts = [0, 0.1 * gbar, gbar, 10 * gbar, math.inf]
    return sum(integrate.quad(lambda x: ber_bpsk(x) * pdf(x), a, b, epsabs=1e-16, epsrel=1e-10, limit=400)[0]
               for a, b in zip(cuts, cuts[1:]))


def mrc_out_mc(g0, gbar, N, n=4_000_000, seed=13):
    """MRC outage by drawing N exponential branches and adding them."""
    rng = np.random.default_rng(seed)
    return float(np.mean(rng.exponential(gbar, (N, n)).sum(axis=0) < g0))


def hi_coef(f, N=1):
    """The high-SNR limit of gbar^N E[f(gamma)] over the density of N
    exponential branches: the integral of f(x) x^(N-1)/(N-1)! from 0 to infinity."""
    cuts = [0, 0.1, 1, 10, 100, 1000, math.inf]
    return sum(integrate.quad(lambda x: f(x) * x ** (N - 1) / math.factorial(N - 1), lo, hi,
                              limit=400, epsabs=1e-15, epsrel=1e-11)[0]
               for lo, hi in zip(cuts, cuts[1:]))


def doppler(v, fc=1.9e9, c=3e8):
    """The Doppler shift as the rate of the received carrier phase, in cycles,
    for a receiver closing on the source at v: phase fc (t + v t / c) over one second."""
    return fc * (1 + v / c) - fc


# ── D3-05 ──────────────────────────────────────────────────────────────────
G5, G5B = lin(9), lin(19)
RB5 = avg_exp(ber_bpsk, G5)
RB5B = avg_exp(ber_bpsk, G5B)


# ── D3-01 ──────────────────────────────────────────────────────────────────
GS1 = lin(12)
GQ1, G161 = GS1 / 2, GS1 / 4
A1 = math.sqrt(0.8 * G161)

# ── D3-02 ──────────────────────────────────────────────────────────────────
KT = 1.380649e-23 * 290                               # W/Hz, rounded by the course to -174 dBm/Hz
G2 = lin(-102 + 174 - 6 - 60)
N2V, N2D = need(ber_bpsk, 1e-3), need(ber_bpsk, 1e-6)
PRN2 = lin(-102 + 174 - 6)                            # Pr/N0 in Hz
RV2, RD2 = PRN2 / N2V, PRN2 / N2D                     # largest bit rates

# ── D3-03 ──────────────────────────────────────────────────────────────────
NQ3 = need(ber_bpsk, 1e-5)
N163 = need(ber_16qam, 1e-5)                          # with every term of the level count
N163_1 = need(lambda g: 0.75 * Q(math.sqrt(0.8 * g)), 1e-5)

# ── D3-04 ──────────────────────────────────────────────────────────────────
S4 = 0.12
D4 = math.sqrt(0.1)
GB4 = 0.25 / (2 * S4 ** 2)
SMAX4 = root(lambda s: 0.75 * Q(D4 / s) - 1e-4, 0.01, 0.3)   # first term, as the part asks
SMAX4_FULL = root(lambda s: ber_16qam(0.25 / (2 * s * s)) - 1e-4, 0.01, 0.3)

# ── D3-06 ──────────────────────────────────────────────────────────────────
NQ6 = need(ber_bpsk, 1e-4)
NR6 = need(ray_bpsk, 1e-4, 1, 1e6)
N16R6 = need(lambda g: 1.989 / (4 * g), 1e-4, 1, 1e7)
N16R6_EX = need(ray_16qam, 1e-4, 1, 1e6)

# ── D3-07 ──────────────────────────────────────────────────────────────────
NR7 = need(ray_bpsk, 5e-4, 1, 1e6)
PR7 = -174 + 7 + 50 + db(NR7)
D7 = root(lambda d: 20 - (70 + 35 * math.log10(d / 10)) - PR7, 10, 1e5)
NA7 = need(ber_bpsk, 5e-4)
D7A = root(lambda d: 20 - (70 + 35 * math.log10(d / 10)) - (-117 + db(NA7)), 10, 1e6)

C16 = 4 * hi_coef(ber_16qam)                          # 16-QAM: lim 4 gbar Pb in fading
CQ = 4 * hi_coef(ber_bpsk)                            # QPSK: lim 4 gbar Pb in fading

# ── D3-08 ──────────────────────────────────────────────────────────────────
P16_8 = ray_16qam(100)
PQ8 = ray_bpsk(100)
GAP8 = db(root(lambda g: ray_16qam(g) - PQ8, 50, 1000)) - 20   # horizontal gap at the QPSK rate

# ── D3-09 ──────────────────────────────────────────────────────────────────
G09 = need(ber_bpsk, 1e-2)
PO9 = out_int(G09, lin(16))
GB9 = root(lambda g: out_int(G09, g) - 0.005, G09, 1e6)

# ── D3-10 ──────────────────────────────────────────────────────────────────
LAM10 = 3e8 / 1.9e9

# ── D3-11 ──────────────────────────────────────────────────────────────────
G011 = need(ber_bpsk, 1e-5)
GB11 = root(lambda g: out_int(G011, g) - 0.02, G011, 1e6)
PR11 = -118 + db(GB11)
FS11 = 20 * math.log10(4 * math.pi / (3e8 / 9e8))
R11 = root(lambda d: 30 - FS11 - 30 * math.log10(d) - PR11, 1, 1e6)

# ── D3-12 ──────────────────────────────────────────────────────────────────
def po12(r):
    """Outage at r = d/R for the D3-12 cell."""
    return out_int(lin(9), lin(21 + 35 * math.log10(1 / r)))


R12 = root(lambda r: po12(r) - 0.01, 0.01, 1)

# ── D3-13 ──────────────────────────────────────────────────────────────────
G013 = need(ber_bpsk, 5e-3)
GB13 = [lin(8), lin(11), lin(14)]
P13 = [out_int(G013, g) for g in GB13]

# ── D3-14 ──────────────────────────────────────────────────────────────────
G14 = lin(6)

# ── D3-15 ──────────────────────────────────────────────────────────────────
SC15 = sc2_bpsk(20)
MRC15 = avg_exp(ber_bpsk, 20, n=2)

# ── D3-16 ──────────────────────────────────────────────────────────────────
P16 = out_int(1, lin(9))
NB16 = min(n for n in range(1, 20) if P16 ** n <= 1e-4)
GAP16 = -db(root(lambda x: out_int(x, 1) ** 2 - 1e-4, 1e-9, 1))
GAP16_1 = -db(root(lambda x: out_int(x, 1) - 1e-4, 1e-9, 1))

# ── D3-17 ──────────────────────────────────────────────────────────────────
R17 = np.array([0.5, 1.0, 1.5])


def comb17(w, r=R17):
    """Output SNR of a co-phased linear combiner with weights w."""
    return float(np.dot(w, r) ** 2 / (0.25 * np.dot(w, w)))


def sim_comb17(w, r=R17, n=2_000_000, seed=17):
    """Output SNR of a combiner with weights w, from simulated branch samples:
    amplitude r_i plus Gaussian noise of power 0.25, the SNR read from the output."""
    rng = np.random.default_rng(seed)
    y = r[:, None] + rng.normal(0.0, 0.5, (len(r), n))  # one row of samples per branch
    z = np.asarray(w) @ y                               # the combined output
    return float(np.mean(z) ** 2 / np.var(z))


def mrc_best17(r=R17):
    """The largest output SNR over weights, found by a numerical search."""
    res = optimize.minimize(lambda w: -comb17(w, r), np.ones(len(r)), method="Nelder-Mead",
                            options={"xatol": 1e-10, "fatol": 1e-12, "maxiter": 20000})
    return -res.fun


# ── D3-18 ──────────────────────────────────────────────────────────────────
G18 = lin(3)
NB18 = min(n for n in range(1, 30) if ber_bpsk(n * G18) <= 1e-5)

# ── D3-19 ──────────────────────────────────────────────────────────────────
G19 = lin(12)
P19 = avg_exp(ber_bpsk, G19, n=3)
MU19 = math.sqrt(G19 / (1 + G19))

# ── D3-20 ──────────────────────────────────────────────────────────────────
G020 = need(ber_bpsk, 1e-4)
X20 = G020 / lin(16)
from scipy.stats import gamma as gamma_dist   # the gamma CDF, not the closed form


CHECKS = [
    # constants and sizes printed in the solutions
    dict(name="D3-01 coefficient 0.2", stated=0.2, dp=1, derive=lambda: 2 / 10),
    dict(name="D3-01 gamma_s linear", stated=15.8489, dp=4, derive=lambda: GS1),
    dict(name="D3-01 2 gamma_b of QPSK", stated=15.85, dp=2, derive=lambda: 2 * GQ1),
    dict(name="D3-06 coefficient 0.25", stated=0.25, dp=2, derive=lambda: 1 / 4),
    dict(name="D3-08 1 + c", stated=1001, dp=0, derive=lambda: 1 + 10 * 100),
    dict(name="D3-08 1 + c (360)", stated=361, dp=0, derive=lambda: 1 + 3.6 * 100),
    dict(name="D3-08 1 + c (100)", stated=101, dp=0, derive=lambda: 1 + 100),
    dict(name="D3-11 minus N0 Rb", stated=118, dp=0, derive=lambda: 174 - 6 - db(1e5)),
    dict(name="D3-12 edge exponent (from the outage integral)", stated=-1.2, dp=1, derive=lambda: math.log10(-math.log(1 - po12(1)))),
    dict(name="D3-12 minus log10(d/R)", stated=0.228, dp=3, derive=lambda: -math.log10(R12)),
    # D3-01
    dict(name="D3-01 10log10 2", stated=3.01, dp=2, derive=lambda: db(2)),
    dict(name="D3-01 10log10 4", stated=6.02, dp=2, derive=lambda: db(4)),
    dict(name="D3-01 QPSK gamma_b dB", stated=8.99, dp=2, derive=lambda: db(GQ1)),
    dict(name="D3-01 16-QAM gamma_b dB", stated=5.98, dp=2, derive=lambda: db(G161)),
    dict(name="D3-01 QPSK gamma_b", stated=7.924, dp=3, derive=lambda: GQ1),
    dict(name="D3-01 16-QAM gamma_b", stated=3.962, dp=3, derive=lambda: G161),
    dict(name="D3-01 QPSK Q argument", stated=3.981, dp=3, derive=lambda: math.sqrt(GS1)),
    dict(name="D3-01 QPSK Pb", stated=3.43e-5, tol=2e-3, derive=lambda: ber_bpsk(GQ1)),
    dict(name="D3-01 coefficient 0.8", stated=0.8, dp=1, derive=lambda: 2 / 2.5),
    dict(name="D3-01 a^2", stated=3.170, dp=3, derive=lambda: 0.2 * GS1),
    dict(name="D3-01 a", stated=1.7804, dp=4, derive=lambda: math.sqrt(0.2 * GS1)),
    dict(name="D3-01 Q(a)", stated=0.03751, dp=5, derive=lambda: Q(A1)),
    dict(name="D3-01 16-QAM Pb (level count)", stated=0.02813, dp=5, derive=lambda: ber_16qam(G161)),
    dict(name="D3-01 QPSK errors per second", stated=69, dp=0, derive=lambda: 2e6 * ber_bpsk(GQ1)),
    dict(name="D3-01 16-QAM errors per second", stated=1.13e5, tol=5e-3, derive=lambda: 4e6 * ber_16qam(G161)),
    dict(name="D3-01 ratio of errors, about 1600", stated=1600, tol=4e-2, derive=lambda: 2 * ber_16qam(G161) / ber_bpsk(GQ1)),
    dict(name="D3-01 error: 2 gamma_s", stated=31.70, dp=2, derive=lambda: 2 * GS1),
    dict(name="D3-01 error: its root", stated=5.630, dp=3, derive=lambda: math.sqrt(2 * GS1)),
    # D3-02
    dict(name="D3-02 gamma_b dB", stated=6, dp=0, derive=lambda: db(G2)),
    dict(name="D3-02 gamma_b (Boltzmann, within the -174 rounding)", stated=3.981, tol=1.5e-2,
         derive=lambda: (1e-3 * 10 ** (-10.2) / 1e6) / (KT * lin(6))),
    dict(name="D3-02 2 gamma_b", stated=7.962, dp=3, derive=lambda: 2 * G2),
    dict(name="D3-02 Q argument", stated=2.822, dp=3, derive=lambda: math.sqrt(2 * G2)),
    dict(name="D3-02 Pb", stated=0.0024, dp=4, derive=lambda: ber_bpsk(G2)),
    dict(name="D3-02 Qinv(1e-3)", stated=3.0902, dp=4, derive=lambda: qinv(1e-3)),
    dict(name="D3-02 voice need", stated=4.775, dp=3, derive=lambda: N2V),
    dict(name="D3-02 voice need dB", stated=6.79, dp=2, derive=lambda: db(N2V)),
    dict(name="D3-02 voice 10log Rb", stated=59.21, dp=2, derive=lambda: db(RV2)),
    dict(name="D3-02 voice exponent", stated=5.921, dp=3, derive=lambda: math.log10(RV2)),
    dict(name="D3-02 voice rate", stated=8.34e5, dp=-3, derive=lambda: RV2),
    dict(name="D3-02 largest whole kbit/s for voice (search)", stated=833, dp=0,
         derive=lambda: max(k for k in range(700, 1000) if ber_bpsk(PRN2 / (k * 1e3)) <= 1e-3)),
    dict(name="D3-02 Pb at 834 kbit/s", stated=1.0014e-3, tol=1e-4, derive=lambda: ber_bpsk(PRN2 / 834e3)),
    dict(name="D3-02 voice bound mantissa", stated=8.34, dp=2, derive=lambda: RV2 / 1e5),
    dict(name="D3-02 data bound mantissa", stated=3.52, dp=2, derive=lambda: RD2 / 1e5),
    dict(name="D3-02 error: Pb at 12 dB is below 1e-6", stated=0, abs=1e-6, derive=lambda: ber_bpsk(lin(12))),
    dict(name="D3-02 Qinv(1e-6)", stated=4.753, dp=3, derive=lambda: qinv(1e-6)),
    dict(name="D3-02 data need", stated=11.30, dp=2, derive=lambda: N2D),
    dict(name="D3-02 data need dB", stated=10.53, dp=2, derive=lambda: db(N2D)),
    dict(name="D3-02 Pr/N0 dB-Hz", stated=66, dp=0, derive=lambda: db(PRN2)),
    dict(name="D3-02 data 10log Rb", stated=55.47, dp=2, derive=lambda: db(RD2)),
    dict(name="D3-02 data exponent", stated=5.547, dp=3, derive=lambda: math.log10(RD2)),
    dict(name="D3-02 data rate", stated=3.52e5, dp=-3, derive=lambda: RD2),
    dict(name="D3-02 data rate kbit/s", stated=352, dp=0, derive=lambda: RD2 / 1e3),
    dict(name="D3-02 check rate ratio", stated=2.37, dp=2, derive=lambda: RV2 / RD2),
    dict(name="D3-02 check need ratio", stated=2.37, dp=2, derive=lambda: N2D / N2V),
    dict(name="D3-03 Qinv(1e-5)", stated=4.264891, dp=6, derive=lambda: qinv(1e-5)),
    dict(name="D3-03 4.264891^2", stated=18.189295, dp=6, derive=lambda: round(qinv(1e-5), 6) ** 2),
    dict(name="D3-03 QPSK need", stated=9.09465, dp=5, derive=lambda: NQ3),
    dict(name="D3-03 QPSK need dB", stated=9.5879, dp=4, derive=lambda: db(NQ3)),
    dict(name="D3-03 Q(a) target", stated=1.3333e-5, tol=1e-4, derive=lambda: 1e-5 / 0.75),
    dict(name="D3-03 a", stated=4.200211, dp=6, derive=lambda: math.sqrt(0.8 * N163_1)),
    dict(name="D3-03 a^2", stated=17.64177, dp=5, derive=lambda: 0.8 * N163_1),
    dict(name="D3-03 16-QAM need (every term)", stated=22.0522, dp=4, derive=lambda: N163),
    dict(name="D3-03 16-QAM need dB", stated=13.4345, dp=4, derive=lambda: db(N163)),
    dict(name="D3-03 half Q(3a) is below 1e-35", stated=0, abs=1e-35, derive=lambda: 0.5 * Q(3 * math.sqrt(0.8 * N163))),
    dict(name="D3-03 check three-term rate", stated=1.00e-5, dp=7, derive=lambda: ber_16qam(lin(13.4345))),
    dict(name="D3-03 error: a from Q(a)=1e-5", stated=4.2649, dp=4, derive=lambda: qinv(1e-5)),
    # D3-03
    dict(name="D3-03 coefficient 0.8", stated=0.8, dp=1, derive=lambda: 2 / 2.5),
    dict(name="D3-03 3a", stated=12.60, dp=2, derive=lambda: 3 * math.sqrt(0.8 * N163_1)),
    dict(name="D3-03 penalty", stated=3.847, dp=3, derive=lambda: db(N163) - db(NQ3)),
    dict(name="D3-03 10log10 4", stated=6.02, dp=2, derive=lambda: db(4)),
    dict(name="D3-03 10log10 2", stated=3.01, dp=2, derive=lambda: db(2)),
    dict(name="D3-03 10log10 2, three decimals", stated=3.010, dp=3, derive=lambda: db(2)),
    dict(name="D3-03 gap at equal gamma_s", stated=6.857, dp=3, derive=lambda: db(4 * N163) - db(2 * NQ3)),
    dict(name="D3-03 error: need dB", stated=13.57, dp=2, derive=lambda: db(qinv(1e-5) ** 2 / 0.8)),
    dict(name="D3-03 error: excess", stated=0.13, dp=2, derive=lambda: db(qinv(1e-5) ** 2 / 0.8) - db(N163)),
    # D3-04
    dict(name="D3-04 0.1", stated=0.1, dp=1, derive=lambda: 1 / 10),
    dict(name="D3-04 d", stated=0.316228, dp=6, derive=lambda: root(lambda d: 2 * (9 * d * d + d * d) / 4 * 2 - 1, 0.01, 1)),
    dict(name="D3-04 Q(a) target", stated=1.3333e-4, tol=1e-4, derive=lambda: 1e-4 / 0.75),
    dict(name="D3-04 Qinv(1.3333e-4)", stated=3.6457, dp=4, derive=lambda: qinv(1.3333e-4)),
    dict(name="D3-04 Q(a) target as a decimal", stated=0.00013333, dp=8, derive=lambda: 1e-4 / 0.75),
    dict(name="D3-04 check a^2", stated=13.2911, dp=4, derive=lambda: (D4 / SMAX4) ** 2),
    dict(name="D3-04 check gamma_b (full-rate sigma)", stated=16.614, dp=3, derive=lambda: 0.125 / SMAX4_FULL ** 2),
    dict(name="D3-04 check sigma^2 (full-rate sigma)", stated=0.007524, dp=6, derive=lambda: SMAX4_FULL ** 2),
    dict(name="D3-04 Eb", stated=0.25, dp=2, derive=lambda: 1 / 4),
    dict(name="D3-04 a", stated=2.6352, dp=4, derive=lambda: D4 / S4),
    dict(name="D3-04 N0", stated=0.0288, dp=4, derive=lambda: 2 * S4 ** 2),
    dict(name="D3-04 gamma_b", stated=8.6806, dp=4, derive=lambda: GB4),
    dict(name="D3-04 gamma_b dB", stated=9.39, dp=2, derive=lambda: db(GB4)),
    dict(name="D3-04 a^2", stated=6.944, dp=3, derive=lambda: (D4 / S4) ** 2),
    dict(name="D3-04 0.8 gamma_b", stated=6.944, dp=3, derive=lambda: 0.8 * GB4),
    dict(name="D3-04 coefficient 0.8", stated=0.8, dp=1, derive=lambda: 2 / 2.5),
    dict(name="D3-04 3a", stated=7.906, dp=3, derive=lambda: 3 * D4 / S4),
    dict(name="D3-04 5a", stated=13.18, dp=2, derive=lambda: 5 * D4 / S4),
    dict(name="D3-04 Q(a)", stated=0.00420, dp=5, derive=lambda: Q(D4 / S4)),
    dict(name="D3-04 Pb (level count)", stated=0.00315, dp=5, derive=lambda: ber_16qam(GB4)),
    dict(name="D3-04 largest sigma", stated=0.0867, dp=4, derive=lambda: SMAX4),
    dict(name="D3-04 largest sigma, full rate", stated=0.0867, dp=4, derive=lambda: SMAX4_FULL),
    dict(name="D3-04 check Eb/2", stated=0.125, dp=3, derive=lambda: 0.25 / 2),
    # D3-06
    dict(name="D3-06 Qinv(1e-4)", stated=3.7190, dp=4, derive=lambda: qinv(1e-4)),
    dict(name="D3-06 3.7190^2", stated=13.831, dp=3, derive=lambda: 2 * NQ6),
    dict(name="D3-06 QPSK need", stated=6.9155, dp=4, derive=lambda: NQ6),
    dict(name="D3-06 QPSK need dB", stated=8.40, dp=2, derive=lambda: db(NQ6)),
    dict(name="D3-06 mu", stated=0.9998, dp=4, derive=lambda: 1 - 2 * 1e-4),
    dict(name="D3-06 1 + mu", stated=1.9998, dp=4, derive=lambda: 2 - 2e-4),
    dict(name="D3-06 1 - mu", stated=0.0002, dp=4, derive=lambda: 2e-4),
    dict(name="D3-06 1 - mu^2", stated=3.9996e-4, tol=1e-5, derive=lambda: 1 / (1 + NR6)),
    dict(name="D3-06 mu^2", stated=0.99960, dp=5, derive=lambda: NR6 / (1 + NR6)),
    dict(name="D3-06 Rayleigh need (integral)", stated=2499, dp=0, derive=lambda: NR6),
    dict(name="D3-06 Rayleigh need dB", stated=33.98, dp=2, derive=lambda: db(NR6)),
    dict(name="D3-06 penalty", stated=25.58, dp=2, derive=lambda: db(NR6) - db(NQ6)),
    dict(name="D3-06 penalty over ten", stated=2.558, dp=3, derive=lambda: math.log10(NR6 / NQ6)),
    dict(name="D3-06 power factor", stated=361, dp=0, derive=lambda: NR6 / NQ6),
    dict(name="D3-06 0.75/0.4 (high-SNR integral of the term)", stated=1.875, dp=3, derive=lambda: 4 * hi_coef(lambda x: 0.75 * Q(math.sqrt(0.8 * x)))),
    dict(name="D3-06 0.5/3.6 (high-SNR integral of the term)", stated=0.139, dp=3, derive=lambda: 4 * hi_coef(lambda x: 0.5 * Q(math.sqrt(7.2 * x)))),
    dict(name="D3-06 0.25/10 (high-SNR integral of the term)", stated=0.025, dp=3, derive=lambda: 4 * hi_coef(lambda x: 0.25 * Q(math.sqrt(20 * x)))),
    dict(name="D3-06 bracket (high-SNR integral of the level count)", stated=1.989, dp=3, derive=lambda: C16),
    dict(name="D3-06 16-QAM need, high SNR", stated=4972.5, dp=1, derive=lambda: round(C16, 3) / 4e-4),
    dict(name="D3-06 16-QAM need dB", stated=36.97, dp=2, derive=lambda: db(C16 / 4e-4)),
    dict(name="D3-06 gap", stated=2.99, dp=2, derive=lambda: db(C16 / 4e-4) - db(NR6)),
    dict(name="D3-06 check QPSK high-SNR need", stated=2500, dp=0, derive=lambda: CQ / 4e-4),
    dict(name="D3-06 check 10log 1.989", stated=2.99, dp=2, derive=lambda: db(C16 / CQ)),
    dict(name="D3-06 beta 0.8 halves to 0.4", stated=0.4, dp=1, derive=lambda: 0.8 / 2),
    dict(name="D3-06 beta 7.2 halves to 3.6", stated=3.6, dp=1, derive=lambda: 7.2 / 2),
    dict(name="D3-06 coefficient 0.75", stated=0.75, dp=2, derive=lambda: 3 / 4),
    dict(name="D3-06 coefficient 0.5", stated=0.5, dp=1, derive=lambda: 1 / 2),
    dict(name="D3-06 16-QAM need dB (exact average, within 0.01 dB)", stated=36.97, abs=0.012, derive=lambda: db(N16R6_EX)),
    # D3-07
    dict(name="D3-07 mu", stated=0.999, dp=3, derive=lambda: 1 - 2 * 5e-4),
    dict(name="D3-07 mu^2", stated=0.998001, dp=6, derive=lambda: NR7 / (1 + NR7)),
    dict(name="D3-07 1 - mu^2", stated=0.001999, dp=6, derive=lambda: 1 / (1 + NR7)),
    dict(name="D3-07 need (integral)", stated=499.25, dp=2, derive=lambda: NR7),
    dict(name="D3-07 need dB", stated=26.983, dp=3, derive=lambda: db(NR7)),
    dict(name="D3-07 need dB, two decimals", stated=26.98, dp=2, derive=lambda: db(NR7)),
    dict(name="D3-07 N0 Rb", stated=-117, dp=0, derive=lambda: -174 + 7 + db(1e5)),
    dict(name="D3-07 mean Pr", stated=-90.02, dp=2, derive=lambda: PR7),
    dict(name="D3-07 minus mean Pr", stated=90.02, dp=2, derive=lambda: -PR7),
    dict(name="D3-07 largest loss", stated=110.02, dp=2, derive=lambda: 20 - PR7),
    dict(name="D3-07 loss above 10 m", stated=40.02, dp=2, derive=lambda: 20 - PR7 - 70),
    dict(name="D3-07 log10(d/10)", stated=1.143, dp=3, derive=lambda: math.log10(D7 / 10)),
    dict(name="D3-07 dmax", stated=139, dp=0, derive=lambda: D7),
    dict(name="D3-07 Qinv(5e-4)", stated=3.2905, dp=4, derive=lambda: qinv(5e-4)),
    dict(name="D3-07 noise-only need", stated=5.414, dp=3, derive=lambda: NA7),
    dict(name="D3-07 noise-only need dB", stated=7.335, dp=3, derive=lambda: db(NA7)),
    dict(name="D3-07 difference", stated=19.648, dp=3, derive=lambda: db(NR7) - db(NA7)),
    dict(name="D3-07 exponent", stated=0.5614, dp=4, derive=lambda: math.log10(D7A / D7)),
    dict(name="D3-07 range factor", stated=3.64, dp=2, derive=lambda: D7A / D7),
    dict(name="D3-07 noise-only range", stated=507, dp=0, derive=lambda: D7A),
    dict(name="D3-07 check log 13.9", stated=13.9, dp=1, derive=lambda: D7 / 10),
    dict(name="D3-07 check loss at 139 m", stated=110.0, dp=1, derive=lambda: 70 + 35 * math.log10(13.9)),
    dict(name="D3-07 check Pr at 139 m", stated=-90.0, dp=1, derive=lambda: 20 - 70 - 35 * math.log10(13.9)),
    dict(name="D3-07 check SNR at 139 m", stated=27.0, dp=1, derive=lambda: 20 - 70 - 35 * math.log10(13.9) + 117),
    # D3-08
    dict(name="D3-08 c = 0.4 gbar", stated=0.4, dp=1, derive=lambda: 0.8 / 2),
    dict(name="D3-08 c = 3.6 gbar", stated=3.6, dp=1, derive=lambda: 7.2 / 2),
    dict(name="D3-08 sqrt(40/41)", stated=0.987730, dp=6, derive=lambda: 1 - 2 * F_int(40)),
    dict(name="D3-08 F(40)", stated=6.135e-3, dp=6, derive=lambda: F_int(40)),
    dict(name="D3-08 sqrt(360/361)", stated=0.998614, dp=6, derive=lambda: 1 - 2 * F_int(360)),
    dict(name="D3-08 F(360) in 1e-3", stated=0.693, dp=3, derive=lambda: 1e3 * F_int(360)),
    dict(name="D3-08 sqrt(1000/1001)", stated=0.999500, dp=6, derive=lambda: 1 - 2 * F_int(1000)),
    dict(name="D3-08 F(1000) in 1e-3", stated=0.250, dp=3, derive=lambda: 1e3 * F_int(1000)),
    dict(name="D3-08 coefficient 0.75", stated=0.75, dp=2, derive=lambda: 3 / 4),
    dict(name="D3-08 coefficient 0.5", stated=0.5, dp=1, derive=lambda: 1 / 2),
    dict(name="D3-08 coefficient 0.25", stated=0.25, dp=2, derive=lambda: 1 / 4),
    dict(name="D3-08 first term in 1e-3", stated=4.60, dp=2, derive=lambda: 0.75e3 * F_int(40)),
    dict(name="D3-08 second term in 1e-3", stated=0.35, dp=2, derive=lambda: 0.5e3 * F_int(360)),
    dict(name="D3-08 third term in 1e-3", stated=0.06, dp=2, derive=lambda: 0.25e3 * F_int(1000)),
    dict(name="D3-08 Pb 16-QAM (level count over the density)", stated=4.89e-3, dp=5, derive=lambda: P16_8),
    dict(name="D3-08 sqrt(100/101)", stated=0.995037, dp=6, derive=lambda: 1 - 2 * PQ8),
    dict(name="D3-08 Pb QPSK", stated=2.48e-3, dp=5, derive=lambda: PQ8),
    dict(name="D3-08 ratio", stated=1.97, dp=2, derive=lambda: P16_8 / PQ8),
    dict(name="D3-08 ratio in dB", stated=2.94, dp=2, derive=lambda: db(P16_8 / PQ8)),
    dict(name="D3-08 high-SNR form", stated=4.97e-3, dp=5, derive=lambda: C16 / 400),
    dict(name="D3-08 high-SNR form about 2% above", stated=2, dp=0, derive=lambda: 100 * (C16 / 400 / P16_8 - 1)),
    dict(name="D3-08 exact horizontal gap (root)", stated=2.98, dp=2, derive=lambda: GAP8),
    dict(name="D3-08 high-SNR gap", stated=2.99, dp=2, derive=lambda: db(C16 / CQ)),
    dict(name="D3-08 bracket (high-SNR integral)", stated=1.989, dp=3, derive=lambda: C16),
    dict(name="D3-08 check 1 + mu", stated=1.987730, dp=6, derive=lambda: 2 - 2 * F_int(40)),
    dict(name="D3-08 check 2 x 41 x (1 + mu)", stated=162.99, dp=2, derive=lambda: 1 / F_int(40)),
    dict(name="D3-08 error: third term added", stated=5.01e-3, dp=5, derive=lambda: 0.75 * F_int(40) + 0.5 * F_int(360) + 0.25 * F_int(1000)),
    # D3-09
    dict(name="D3-09 Qinv(0.01)", stated=2.3263, dp=4, derive=lambda: qinv(0.01)),
    dict(name="D3-09 2.3263^2", stated=5.4117, dp=4, derive=lambda: round(qinv(0.01), 4) ** 2),
    dict(name="D3-09 threshold", stated=2.706, dp=3, derive=lambda: G09),
    dict(name="D3-09 threshold dB", stated=4.32, dp=2, derive=lambda: db(G09)),
    dict(name="D3-09 gbar", stated=39.81, dp=2, derive=lambda: lin(16)),
    dict(name="D3-09 ratio", stated=0.06797, dp=5, derive=lambda: G09 / lin(16)),
    dict(name="D3-09 outage (integral)", stated=0.06571, dp=5, derive=lambda: PO9),
    dict(name="D3-09 outage (Monte Carlo)", stated=0.06571, abs=6e-4, derive=lambda: mc_sc_outage(G09, [lin(16)])),
    dict(name="D3-09 outage per cent", stated=6.57, dp=2, derive=lambda: 100 * PO9),
    dict(name="D3-09 target 0.005", stated=0.005, dp=3, derive=lambda: 0.5 / 100),
    dict(name="D3-09 -ln(0.995)", stated=0.005013, dp=6, derive=lambda: G09 / GB9),
    dict(name="D3-09 gbar/g0", stated=199.5, dp=1, derive=lambda: GB9 / G09),
    dict(name="D3-09 gap", stated=23.00, dp=2, derive=lambda: db(GB9 / G09)),
    dict(name="D3-09 needed gbar", stated=27.32, dp=2, derive=lambda: db(GB9)),
    dict(name="D3-09 increase", stated=11.32, dp=2, derive=lambda: db(GB9) - 16),
    dict(name="D3-09 increase over ten", stated=1.132, dp=3, derive=lambda: (db(GB9) - 16) / 10),
    dict(name="D3-09 fall factor", stated=13.1, dp=1, derive=lambda: PO9 / 0.005),
    dict(name="D3-09 rule factor", stated=13.6, dp=1, derive=lambda: GB9 / lin(16)),
    dict(name="D3-09 check x^2/2", stated=0.00231, dp=5, derive=lambda: (G09 / lin(16)) ** 2 / 2),
    dict(name="D3-09 check x - x^2/2", stated=0.06566, dp=5, derive=lambda: G09 / lin(16) - (G09 / lin(16)) ** 2 / 2),
    dict(name="D3-09 check difference", stated=0.0001, dp=4, derive=lambda: PO9 - (G09 / lin(16) - (G09 / lin(16)) ** 2 / 2)),
    # D3-10
    dict(name="D3-10 wavelength", stated=0.1579, dp=4, derive=lambda: LAM10),
    dict(name="D3-10 fD walking (carrier phase rate)", stated=6.33, dp=2, derive=lambda: doppler(1)),
    dict(name="D3-10 Tc walking", stated=0.158, dp=3, derive=lambda: 1 / doppler(1)),
    dict(name="D3-10 Tc walking ms", stated=158, dp=0, derive=lambda: 1e3 / doppler(1)),
    dict(name="D3-10 Tc walking, two decimals", stated=0.16, dp=2, derive=lambda: 1 / doppler(1)),
    dict(name="D3-10 fD car (carrier phase rate)", stated=126.7, dp=1, derive=lambda: doppler(20)),
    dict(name="D3-10 Tc car ms", stated=7.89, dp=2, derive=lambda: 1e3 / doppler(20)),
    dict(name="D3-10 Tc car in s", stated=7.89e-3, tol=1e-3, derive=lambda: 1 / doppler(20)),
    dict(name="D3-10 symbols per Tc, voice walking, about 4000", stated=4000, tol=2e-2, derive=lambda: 25e3 / doppler(1)),
    dict(name="D3-10 symbols per Tc, voice car, about 200", stated=200, tol=2e-2, derive=lambda: 25e3 / doppler(20)),
    dict(name="D3-10 symbols per Tc, meter walking", stated=15.8, dp=1, derive=lambda: 100 / doppler(1)),
    dict(name="D3-10 symbols per Tc, meter car", stated=0.79, dp=2, derive=lambda: 100 / doppler(20)),
    dict(name="D3-10 ratio 10^-1.3", stated=0.0501, dp=4, derive=lambda: lin(7) / lin(20)),
    dict(name="D3-10 outage (integral)", stated=0.0489, dp=4, derive=lambda: out_int(lin(7), lin(20))),
    dict(name="D3-10 outage per cent", stated=4.9, dp=1, derive=lambda: 100 * out_int(lin(7), lin(20))),
    # D3-11
    dict(name="D3-11 Qinv(1e-5)", stated=4.265, dp=3, derive=lambda: qinv(1e-5)),
    dict(name="D3-11 threshold", stated=9.095, dp=3, derive=lambda: G011),
    dict(name="D3-11 threshold dB", stated=9.588, dp=3, derive=lambda: db(G011)),
    dict(name="D3-11 -ln(0.98)", stated=0.02020, dp=5, derive=lambda: G011 / GB11),
    dict(name="D3-11 gbar/g0", stated=49.50, dp=2, derive=lambda: GB11 / G011),
    dict(name="D3-11 gap", stated=16.946, dp=3, derive=lambda: db(GB11 / G011)),
    dict(name="D3-11 needed gbar dB", stated=26.534, dp=3, derive=lambda: db(GB11)),
    dict(name="D3-11 N0 Rb", stated=-118, dp=0, derive=lambda: -174 + 6 + db(1e5)),
    dict(name="D3-11 mean Pr", stated=-91.47, dp=2, derive=lambda: PR11),
    dict(name="D3-11 minus mean Pr", stated=91.47, dp=2, derive=lambda: -PR11),
    dict(name="D3-11 largest loss", stated=121.47, dp=2, derive=lambda: 30 - PR11),
    dict(name="D3-11 wavelength", stated=0.3333, dp=4, derive=lambda: 3e8 / 9e8),
    dict(name="D3-11 free space at 1 m", stated=31.53, dp=2, derive=lambda: FS11),
    dict(name="D3-11 loss above 1 m", stated=89.94, dp=2, derive=lambda: 30 - PR11 - FS11),
    dict(name="D3-11 log10 R", stated=2.998, dp=3, derive=lambda: math.log10(R11)),
    dict(name="D3-11 radius", stated=995, dp=0, derive=lambda: R11),
    dict(name="D3-11 check SNR at 995 m", stated=26.54, dp=2, derive=lambda: 30 - FS11 - 30 * math.log10(995) + 118),
    dict(name="D3-11 check gap", stated=16.95, dp=2, derive=lambda: 30 - FS11 - 30 * math.log10(995) + 118 - db(G011)),
    dict(name="D3-11 check exponent", stated=1.695, dp=3, derive=lambda: (30 - FS11 - 30 * math.log10(995) + 118 - db(G011)) / 10),
    dict(name="D3-11 check ratio", stated=0.02018, dp=5, derive=lambda: G011 / lin(30 - FS11 - 30 * math.log10(995) + 118)),
    dict(name="D3-11 check outage", stated=0.0200, dp=4, derive=lambda: out_int(G011, lin(30 - FS11 - 30 * math.log10(995) + 118))),
    dict(name="D3-11 target 0.02", stated=0.02, dp=2, derive=lambda: 2 / 100),
    dict(name="D3-11 error: outage with no margin, per cent", stated=63, dp=0, derive=lambda: 100 * out_int(1, 1)),
    # D3-12
    dict(name="D3-12 edge ratio", stated=0.063096, dp=6, derive=lambda: lin(9) / lin(21)),
    dict(name="D3-12 edge outage", stated=0.0611, dp=4, derive=lambda: po12(1)),
    dict(name="D3-12 edge outage per cent", stated=6.11, dp=2, derive=lambda: 100 * po12(1)),
    dict(name="D3-12 35 log10 2", stated=10.536, dp=3, derive=lambda: db(2 ** 3.5)),
    dict(name="D3-12 gap at R/2", stated=22.536, dp=3, derive=lambda: 12 + db(2 ** 3.5)),
    dict(name="D3-12 exponent at R/2", stated=2.2536, dp=4, derive=lambda: (12 + db(2 ** 3.5)) / 10),
    dict(name="D3-12 ratio at R/2", stated=0.005577, dp=6, derive=lambda: lin(9) / lin(21 + db(2 ** 3.5))),
    dict(name="D3-12 outage at R/2", stated=0.00556, dp=5, derive=lambda: po12(0.5)),
    dict(name="D3-12 outage at R/2 per cent", stated=0.556, dp=3, derive=lambda: 100 * po12(0.5)),
    dict(name="D3-12 -ln 0.99 (root of the outage)", stated=0.01005, dp=5, derive=lambda: root(lambda x: out_int(x, 1) - 0.01, 1e-9, 1)),
    dict(name="D3-12 0.99, the 1% point of exp(-x) (root of the outage)", stated=0.99, dp=2, derive=lambda: math.exp(-root(lambda x: out_int(x, 1) - 0.01, 1e-9, 1))),
    dict(name="D3-12 1% gap (root of the outage)", stated=19.98, dp=2, derive=lambda: -db(root(lambda x: out_int(x, 1) - 0.01, 1e-9, 1))),
    dict(name="D3-12 d/R (root of the outage)", stated=0.5916, dp=4, derive=lambda: R12),
    dict(name="D3-12 check gap at 0.5916R (from the outage)", stated=19.98, dp=2, derive=lambda: -db(-math.log(1 - po12(0.5916)))),
    dict(name="D3-12 check exponent", stated=1.998, dp=3, derive=lambda: -math.log10(-math.log(1 - po12(0.5916)))),
    dict(name="D3-12 check ratio", stated=0.01005, dp=5, derive=lambda: -math.log(1 - po12(0.5916))),
    dict(name="D3-12 check outage", stated=0.0100, dp=4, derive=lambda: po12(0.5916)),
    dict(name="D3-12 extra gap", stated=7.98, dp=2, derive=lambda: 21 + 35 * math.log10(1 / R12) - 9 - 12),
    dict(name="D3-12 log10(d/R)", stated=-0.228, dp=3, derive=lambda: math.log10(R12)),
    dict(name="D3-12 area share", stated=0.350, dp=3, derive=lambda: R12 ** 2),
    dict(name="D3-12 area share per cent", stated=35.0, dp=1, derive=lambda: 100 * R12 ** 2),
    dict(name="D3-12 error: 10.536", stated=10.536, dp=3, derive=lambda: db(2 ** 3.5)),
    # D3-13
    dict(name="D3-13 Qinv(0.005)", stated=2.575829, dp=6, derive=lambda: qinv(0.005)),
    dict(name="D3-13 2.575829^2", stated=6.634895, dp=6, derive=lambda: round(qinv(0.005), 6) ** 2),
    dict(name="D3-13 threshold", stated=3.31745, dp=5, derive=lambda: G013),
    dict(name="D3-13 gbar 1", stated=6.30957, dp=5, derive=lambda: GB13[0]),
    dict(name="D3-13 gbar 2", stated=12.58925, dp=5, derive=lambda: GB13[1]),
    dict(name="D3-13 gbar 3", stated=25.11886, dp=5, derive=lambda: GB13[2]),
    dict(name="D3-13 ratio 1", stated=0.52578, dp=5, derive=lambda: -math.log(1 - P13[0])),
    dict(name="D3-13 ratio 2", stated=0.26351, dp=5, derive=lambda: -math.log(1 - P13[1])),
    dict(name="D3-13 ratio 3", stated=0.13207, dp=5, derive=lambda: -math.log(1 - P13[2])),
    dict(name="D3-13 p1 (integral)", stated=0.40891, dp=5, derive=lambda: P13[0]),
    dict(name="D3-13 p2 (integral)", stated=0.23165, dp=5, derive=lambda: P13[1]),
    dict(name="D3-13 p3 (integral)", stated=0.12372, dp=5, derive=lambda: P13[2]),
    dict(name="D3-13 two branches (Monte Carlo)", stated=0.09472, abs=7e-4, derive=lambda: mc_sc_outage(G013, GB13[:2])),
    dict(name="D3-13 two branches", stated=0.09472, dp=5, derive=lambda: P13[0] * P13[1]),
    dict(name="D3-13 three branches (Monte Carlo)", stated=0.01172, abs=3e-4, derive=lambda: mc_sc_outage(G013, GB13)),
    dict(name="D3-13 three branches", stated=0.01172, dp=5, derive=lambda: P13[0] * P13[1] * P13[2]),
    dict(name="D3-13 first division", stated=4.3, dp=1, derive=lambda: 1 / P13[1]),
    dict(name="D3-13 second division", stated=8.1, dp=1, derive=lambda: 1 / P13[2]),
    dict(name="D3-13 check bound", stated=0.01830, dp=5, derive=lambda: G013 ** 3 / (GB13[0] * GB13[1] * GB13[2])),
    # D3-13
    dict(name="D3-13 threshold dB", stated=5.21, dp=2, derive=lambda: db(G013)),
    # D3-14
    dict(name="D3-14 gbar", stated=3.981, dp=3, derive=lambda: G14),
    dict(name="D3-14 harmonic sum 3 (integral of 1 - CDF)", stated=1.833, dp=3, derive=lambda: sc_mean(3)),
    dict(name="D3-14 mean output", stated=7.30, dp=2, derive=lambda: G14 * sc_mean(3)),
    dict(name="D3-14 mean output dB", stated=8.63, dp=2, derive=lambda: db(G14 * sc_mean(3))),
    dict(name="D3-14 gain N=3", stated=2.63, dp=2, derive=lambda: db(sc_mean(3))),
    dict(name="D3-14 10^0.3", stated=1.995, dp=3, derive=lambda: lin(3)),
    dict(name="D3-14 harmonic sum 4", stated=2.083, dp=3, derive=lambda: sc_mean(4)),
    dict(name="D3-14 gain N=4", stated=3.19, dp=2, derive=lambda: db(sc_mean(4))),
    dict(name="D3-14 MRC gain N=2", stated=3.01, dp=2, derive=lambda: db(2)),
    dict(name="D3-14 EGC N=2 (Monte Carlo)", stated=1.785, abs=4e-3, derive=lambda: egc_mean_mc(2)),
    dict(name="D3-14 EGC N=2", stated=1.785, dp=3, derive=lambda: 1 + math.pi / 4),
    dict(name="D3-14 EGC N=2 dB", stated=2.52, dp=2, derive=lambda: db(1 + math.pi / 4)),
    dict(name="D3-14 EGC N=3 (Monte Carlo)", stated=2.571, abs=5e-3, derive=lambda: egc_mean_mc(3)),
    dict(name="D3-14 EGC N=3", stated=2.571, dp=3, derive=lambda: 1 + math.pi / 2),
    dict(name="D3-14 EGC N=3 dB", stated=4.10, dp=2, derive=lambda: db(1 + math.pi / 2)),
    dict(name="D3-14 error: 10 log 3", stated=4.77, dp=2, derive=lambda: db(3)),
    # D3-15
    dict(name="D3-15 13.0 dB", stated=13.0, dp=1, derive=lambda: db(20)),
    dict(name="D3-15 sqrt(20/21)", stated=0.975900, dp=6, derive=lambda: 1 - 2 * F_int(20)),
    dict(name="D3-15 F(20)", stated=0.012050, dp=6, derive=lambda: F_int(20)),
    dict(name="D3-15 sqrt(10/11)", stated=0.953463, dp=6, derive=lambda: 1 - 2 * F_int(10)),
    dict(name="D3-15 F(10)", stated=0.023269, dp=6, derive=lambda: F_int(10)),
    dict(name="D3-15 2F(20)", stated=0.024100, dp=6, derive=lambda: 2 * F_int(20)),
    dict(name="D3-15 selection Pb (integral over the max density)", stated=8.31e-4, dp=6, derive=lambda: SC15),
    dict(name="D3-15 one antenna over selection", stated=14.5, dp=1, derive=lambda: F_int(20) / SC15),
    dict(name="D3-15 mu", stated=0.975900, dp=6, derive=lambda: math.sqrt(20 / 21)),
    dict(name="D3-15 2 + mu", stated=2.975900, dp=6, derive=lambda: 2 + math.sqrt(20 / 21)),
    dict(name="D3-15 MRC Pb (integral over the gamma density)", stated=4.32e-4, dp=6, derive=lambda: MRC15),
    dict(name="D3-15 selection over MRC", stated=1.92, dp=2, derive=lambda: SC15 / MRC15),
    dict(name="D3-15 check mean factor", stated=1.5, dp=1, derive=lambda: integrate.quad(lambda x: x * 2 * math.exp(-x) * (1 - math.exp(-x)), 0, math.inf)[0]),
    # D3-16
    dict(name="D3-16 ratio", stated=0.1259, dp=4, derive=lambda: lin(-9)),
    dict(name="D3-16 p1 (integral)", stated=0.1183, dp=4, derive=lambda: P16),
    dict(name="D3-16 ln p1", stated=-2.135, dp=3, derive=lambda: math.log(P16)),
    dict(name="D3-16 ln 1e-4", stated=-9.210, dp=3, derive=lambda: math.log(1e-4)),
    dict(name="D3-16 minus ln 1e-4", stated=9.210, dp=3, derive=lambda: -math.log(1e-4)),
    dict(name="D3-16 minus ln p1", stated=2.135, dp=3, derive=lambda: -math.log(P16)),
    dict(name="D3-16 N bound (root in N)", stated=4.31, dp=2, derive=lambda: root(lambda N: P16 ** N - 1e-4, 1, 10)),
    dict(name="D3-16 smallest N (search)", stated=5, dp=0, derive=lambda: NB16),
    dict(name="D3-16 0.9", stated=0.9, dp=1, derive=lambda: 9 / 10),
    dict(name="D3-16 approximate N bound", stated=4.44, dp=2, derive=lambda: 4 / 0.9),
    dict(name="D3-16 0.01", stated=0.01, dp=2, derive=lambda: math.sqrt(1e-4)),
    dict(name="D3-16 0.99", stated=0.99, dp=2, derive=lambda: 1 - math.sqrt(1e-4)),
    dict(name="D3-16 -ln 0.99", stated=0.01005, dp=5, derive=lambda: lin(-GAP16)),
    dict(name="D3-16 gap N=2 (root)", stated=19.98, dp=2, derive=lambda: GAP16),
    dict(name="D3-16 one-antenna x", stated=1.0e-4, tol=1e-3, derive=lambda: lin(-GAP16_1)),
    dict(name="D3-16 one-antenna gap", stated=40.0, dp=1, derive=lambda: GAP16_1),
    dict(name="D3-16 saving about 20 dB", stated=20, dp=0, derive=lambda: GAP16_1 - GAP16),
    dict(name="D3-16 four branches", stated=1.96e-4, dp=6, derive=lambda: P16 ** 4),
    dict(name="D3-16 five branches (Monte Carlo)", stated=2.32e-5, abs=6e-6, derive=lambda: mc_sc_outage(1.0, [lin(9)] * 5, n=6_000_000)),
    dict(name="D3-16 five branches", stated=2.32e-5, tol=3e-3, derive=lambda: P16 ** 5),
    # D3-17
    dict(name="D3-17 selection dB", stated=9.54, dp=2, derive=lambda: db(comb17(np.array([0, 0, 1.0])))),
    dict(name="D3-17 r1^2 (simulated branch SNR)", stated=0.25, abs=1e-3, derive=lambda: 0.25 * sim_comb17([1.0, 0, 0])),
    dict(name="D3-17 r3^2 (simulated branch SNR)", stated=2.25, abs=8e-3, derive=lambda: 0.25 * sim_comb17([0, 0, 1.0])),
    dict(name="D3-17 branch 2 dB", stated=6.02, dp=2, derive=lambda: db(comb17(np.array([0, 1.0, 0])))),
    dict(name="D3-17 sum r^2 (from the best weights)", stated=3.5, dp=1, derive=lambda: 0.25 * mrc_best17()),
    dict(name="D3-17 3.5^2 (from the best weights)", stated=12.25, dp=2, derive=lambda: (0.25 * mrc_best17()) ** 2),
    dict(name="D3-17 0.25 x 3.5 (from the best weights)", stated=0.875, dp=3, derive=lambda: 0.0625 * mrc_best17()),
    dict(name="D3-17 MRC (simulated output)", stated=14, abs=0.06, derive=lambda: sim_comb17(R17)),
    dict(name="D3-17 EGC", stated=12, dp=0, derive=lambda: comb17(np.ones(3))),
    dict(name="D3-17 EGC (simulated output)", stated=12, abs=0.05, derive=lambda: sim_comb17(np.ones(3))),
    dict(name="D3-17 check 10.5 (from the best weights)", stated=10.5, dp=1, derive=lambda: 0.75 * mrc_best17()),
    dict(name="D3-17 MRC (numerical best weights)", stated=14, dp=0, derive=lambda: mrc_best17()),
    dict(name="D3-17 MRC dB", stated=11.46, dp=2, derive=lambda: db(mrc_best17())),
    dict(name="D3-17 0.25 x 3", stated=0.75, dp=2, derive=lambda: 0.25 * 3),
    dict(name="D3-17 EGC dB", stated=10.79, dp=2, derive=lambda: db(comb17(np.ones(3)))),
    dict(name="D3-17 two-branch MRC dB", stated=11.14, dp=2, derive=lambda: db(mrc_best17(R17[1:]))),
    dict(name="D3-17 loss", stated=0.32, dp=2, derive=lambda: db(mrc_best17()) - db(mrc_best17(R17[1:]))),
    dict(name="D3-17 error: weights r^2", stated=13.22, dp=2, derive=lambda: comb17(R17 ** 2)),
    # D3-18
    dict(name="D3-18 2 gamma", stated=3.991, dp=3, derive=lambda: 2 * G18),
    dict(name="D3-18 Q argument", stated=1.998, dp=3, derive=lambda: math.sqrt(2 * G18)),
    dict(name="D3-18 Pb one antenna", stated=0.0229, dp=4, derive=lambda: ber_bpsk(G18)),
    dict(name="D3-18 gamma", stated=1.99526, dp=5, derive=lambda: G18),
    dict(name="D3-18 Qinv(1e-5)", stated=4.2649, dp=4, derive=lambda: qinv(1e-5)),
    dict(name="D3-18 need", stated=9.095, dp=3, derive=lambda: need(ber_bpsk, 1e-5)),
    dict(name="D3-18 N bound", stated=4.56, dp=2, derive=lambda: need(ber_bpsk, 1e-5) / G18),
    dict(name="D3-18 smallest N (search)", stated=5, dp=0, derive=lambda: NB18),
    dict(name="D3-18 5 gamma", stated=9.976, dp=3, derive=lambda: 5 * G18),
    dict(name="D3-18 10 gamma", stated=19.95, dp=2, derive=lambda: 10 * G18),
    dict(name="D3-18 Q argument N=5", stated=4.467, dp=3, derive=lambda: math.sqrt(10 * G18)),
    dict(name="D3-18 Pb N=5", stated=4.0e-6, tol=1.5e-2, derive=lambda: ber_bpsk(5 * G18)),
    dict(name="D3-18 4 gamma", stated=7.981, dp=3, derive=lambda: 4 * G18),
    dict(name="D3-18 8 gamma", stated=15.96, dp=2, derive=lambda: 8 * G18),
    dict(name="D3-18 Q argument N=4", stated=3.995, dp=3, derive=lambda: math.sqrt(8 * G18)),
    dict(name="D3-18 Pb N=4", stated=3.2e-5, tol=1.5e-2, derive=lambda: ber_bpsk(4 * G18)),
    dict(name="D3-18 need dB", stated=9.59, dp=2, derive=lambda: db(need(ber_bpsk, 1e-5))),
    dict(name="D3-18 10 log 5", stated=6.99, dp=2, derive=lambda: db(5)),
    dict(name="D3-18 SNR with five", stated=9.99, dp=2, derive=lambda: db(5 * G18)),
    dict(name="D3-18 10 log 4", stated=6.02, dp=2, derive=lambda: db(4)),
    dict(name="D3-18 SNR with four", stated=9.02, dp=2, derive=lambda: db(4 * G18)),
    # D3-19
    dict(name="D3-19 gbar", stated=15.849, dp=3, derive=lambda: G19),
    dict(name="D3-19 1 + gbar", stated=16.849, dp=3, derive=lambda: 1 + G19),
    dict(name="D3-19 ratio", stated=0.940649, dp=6, derive=lambda: G19 / (1 + G19)),
    dict(name="D3-19 mu (one-branch integral)", stated=0.9698706, dp=7, derive=lambda: 1 - 2 * F_int(G19)),
    dict(name="D3-19 (1-mu)/2 (one-branch integral)", stated=0.0150647, dp=7, derive=lambda: F_int(G19)),
    dict(name="D3-19 (1+mu)/2", stated=0.9849353, dp=7, derive=lambda: (1 + MU19) / 2),
    dict(name="D3-19 second term", stated=2.9548, dp=4, derive=lambda: 3 * (1 + MU19) / 2),
    dict(name="D3-19 third term", stated=5.8206, dp=4, derive=lambda: 6 * ((1 + MU19) / 2) ** 2),
    dict(name="D3-19 sum", stated=9.7754, dp=4, derive=lambda: 1 + 3 * (1 + MU19) / 2 + 6 * ((1 + MU19) / 2) ** 2),
    dict(name="D3-19 cube", stated=3.419e-6, dp=9, derive=lambda: F_int(G19) ** 3),
    dict(name="D3-19 Pb (gamma-density integral)", stated=3.342e-5, dp=8, derive=lambda: P19),
    dict(name="D3-19 high-SNR coefficient 20/128 (integral)", stated=0.15625, dp=5, derive=lambda: hi_coef(ber_bpsk, 3)),
    dict(name="D3-19 2 x 4^3", stated=128, dp=0, derive=lambda: 20 / hi_coef(ber_bpsk, 3)),
    dict(name="D3-19 high SNR", stated=3.925e-5, dp=8, derive=lambda: hi_coef(ber_bpsk, 3) / G19 ** 3),
    dict(name="D3-19 high SNR excess per cent", stated=17, dp=0, derive=lambda: 100 * (hi_coef(ber_bpsk, 3) / G19 ** 3 / P19 - 1)),
    dict(name="D3-19 gbar cubed", stated=3981, dp=0, derive=lambda: G19 ** 3),
    dict(name="D3-19 slope three decades per 10 dB (integral at 32 and 42 dB)", stated=3, abs=0.02,
         derive=lambda: math.log10(avg_exp(ber_bpsk, lin(32), n=3) / avg_exp(ber_bpsk, lin(42), n=3))),
    dict(name="D3-19 one antenna", stated=1.51e-2, dp=4, derive=lambda: F_int(G19)),
    dict(name="D3-19 gain factor", stated=451, dp=0, derive=lambda: F_int(G19) / P19),
    dict(name="D3-19 check bound", stated=3.419e-5, dp=8, derive=lambda: 10 * F_int(G19) ** 3),
    # D3-20
    dict(name="D3-20 Qinv(1e-4)", stated=3.719016, dp=6, derive=lambda: qinv(1e-4)),
    dict(name="D3-20 3.719016^2", stated=13.83108, dp=5, derive=lambda: round(qinv(1e-4), 6) ** 2),
    dict(name="D3-20 threshold", stated=6.91554, dp=5, derive=lambda: G020),
    dict(name="D3-20 gbar", stated=39.8107, dp=4, derive=lambda: lin(16)),
    dict(name="D3-20 x0 (from the outage integral)", stated=0.173711, dp=6, derive=lambda: -math.log(1 - out_int(G020, lin(16)))),
    dict(name="D3-20 one antenna, five digits", stated=0.15946, dp=5, derive=lambda: out_int(G020, lin(16))),
    dict(name="D3-20 1 + x0", stated=1.173711, dp=6, derive=lambda: 1 + X20),
    # D3-20
    dict(name="D3-20 exp(-x0)", stated=0.840540, dp=6, derive=lambda: 1 - out_int(G020, lin(16))),
    dict(name="D3-20 selection (Monte Carlo)", stated=0.0254, abs=4e-4, derive=lambda: mc_sc_outage(G020, [lin(16)] * 2)),
    dict(name="D3-20 selection", stated=0.0254, dp=4, derive=lambda: out_int(G020, lin(16)) ** 2),
    dict(name="D3-20 product", stated=0.986551, dp=6, derive=lambda: 1 - gamma_dist.cdf(X20, 2)),
    dict(name="D3-20 MRC (gamma CDF)", stated=0.0134, dp=4, derive=lambda: gamma_dist.cdf(X20, 2)),
    dict(name="D3-20 MRC (Monte Carlo)", stated=0.0134, abs=3e-4, derive=lambda: mrc_out_mc(G020, lin(16), 2)),
    dict(name="D3-20 SC gain 1.5", stated=1.5, dp=1, derive=lambda: sc_mean(2)),
    dict(name="D3-20 SC gain dB", stated=1.76, dp=2, derive=lambda: db(sc_mean(2))),
    dict(name="D3-20 EGC gain dB (Monte Carlo)", stated=2.52, abs=0.01, derive=lambda: db(egc_mean_mc(2))),
    dict(name="D3-20 MRC gain dB", stated=3.01, dp=2, derive=lambda: db(2)),
    dict(name="D3-20 SC mean", stated=17.76, dp=2, derive=lambda: 16 + db(sc_mean(2))),
    dict(name="D3-20 EGC mean", stated=18.52, dp=2, derive=lambda: 16 + db(1 + math.pi / 4)),
    dict(name="D3-20 MRC mean", stated=19.01, dp=2, derive=lambda: 16 + db(2)),
    dict(name="D3-20 check x0^2", stated=0.03018, dp=5, derive=lambda: X20 ** 2),
    dict(name="D3-20 check x0^2/2", stated=0.01509, dp=5, derive=lambda: X20 ** 2 / 2),
    dict(name="D3-20 check ratio", stated=0.53, dp=2, derive=lambda: gamma_dist.cdf(X20, 2) / out_int(G020, lin(16)) ** 2),
    # D3-05
    dict(name="D3-05 Q argument", stated=3.986, dp=3, derive=lambda: math.sqrt(2 * G5)),
    dict(name="D3-05 Pb in noise", stated=3.4e-5, tol=1.5e-2, derive=lambda: ber_bpsk(G5)),
    dict(name="D3-05 gamma_b at 9 dB", stated=7.9433, dp=4, derive=lambda: G5),
    dict(name="D3-05 2 gamma_b", stated=15.887, dp=3, derive=lambda: 2 * G5),
    dict(name="D3-05 1 + gamma_b", stated=8.9433, dp=4, derive=lambda: 1 + G5),
    dict(name="D3-05 gamma/(1+gamma)", stated=0.888184, dp=6, derive=lambda: (1 - 2 * RB5) ** 2),
    dict(name="D3-05 mu (integral)", stated=0.942435, dp=6, derive=lambda: 1 - 2 * RB5),
    dict(name="D3-05 1 - mu (integral)", stated=0.057565, dp=6, derive=lambda: 2 * RB5),
    dict(name="D3-05 4 gamma_b", stated=31.773, dp=3, derive=lambda: 4 * G5),
    dict(name="D3-05 gamma_b at 19 dB", stated=79.433, dp=3, derive=lambda: G5B),
    dict(name="D3-05 1 + gamma_b at 19 dB", stated=80.433, dp=3, derive=lambda: 1 + G5B),
    dict(name="D3-05 gamma/(1+gamma) at 19 dB", stated=0.987567, dp=6, derive=lambda: (1 - 2 * RB5B) ** 2),
    dict(name="D3-05 mu at 19 dB (integral)", stated=0.993764, dp=6, derive=lambda: 1 - 2 * RB5B),
    dict(name="D3-05 1 - mu at 19 dB (integral)", stated=0.006236, dp=6, derive=lambda: 2 * RB5B),
    dict(name="D3-05 average Pb at 19 dB (integral)", stated=0.003118, dp=6, derive=lambda: RB5B),
    dict(name="D3-05 check 1 + mu", stated=1.942435, dp=6, derive=lambda: 2 - 2 * RB5),
    dict(name="D3-05 check 2(1+g)(1+mu)", stated=34.743, dp=3, derive=lambda: 1 / RB5),
    dict(name="D3-05 average Pb (integral)", stated=0.02878, dp=5, derive=lambda: RB5),
    dict(name="D3-05 average Pb (Monte Carlo)", stated=0.02878, abs=4e-4, derive=lambda: mc_rayleigh_ber(G5)),
    dict(name="D3-05 times the voice target", stated=29, dp=0, derive=lambda: RB5 / 1e-3),
    dict(name="D3-05 high-SNR approximation", stated=0.03147, dp=5, derive=lambda: 1 / (4 * G5)),
    dict(name="D3-05 approximation over exact", stated=1.093, dp=3, derive=lambda: 1 / (4 * G5) / RB5),
    dict(name="D3-05 approximation too high (%)", stated=9.3, dp=1, derive=lambda: 100 * (1 / (4 * G5) / RB5 - 1)),
    dict(name="D3-05 fall factor", stated=9.2, dp=1, derive=lambda: RB5 / RB5B),
    dict(name="D3-05 error: times more errors", stated=860, tol=2e-2, derive=lambda: RB5 / ber_bpsk(G5)),
    dict(name="D3-10 voice symbol time s", stated=40e-6, tol=1e-9, derive=lambda: 1 / 25e3),
    # whole numbers printed in the working
    dict(name="D3-02 10 log10 Rb", stated=60, dp=0, derive=lambda: 10 * math.log10(1e6)),
    dict(name="D3-01 QPSK bit rate", stated=2e6, tol=1e-9, derive=lambda: 1e6 * math.log2(4)),
    dict(name="D3-01 16-QAM bit rate", stated=4e6, tol=1e-9, derive=lambda: 1e6 * math.log2(16)),
    dict(name="D3-08 F(360)", stated=0.693e-3, tol=1e-3, derive=lambda: 0.5 * (1 - math.sqrt(360 / 361))),
    dict(name="D3-08 F(1000)", stated=0.250e-3, tol=2e-3, derive=lambda: 0.5 * (1 - math.sqrt(1000 / 1001))),
    dict(name="D3-02 voice rate bound kbit/s", stated=833.77, dp=2, derive=lambda: root(lambda r: 0.5 * math.erfc(math.sqrt(10 ** ((-102 + 174 - 6 - 10 * math.log10(r)) / 10))) - 1e-3, 1e5, 1e7) / 1e3),
    dict(name="D3-05 1 + mean SNR", stated=8.94328, dp=5, derive=lambda: 1 + 10 ** 0.9),
]


if __name__ == "__main__":
    import verify_drills
    sys.exit(verify_drills.main())
