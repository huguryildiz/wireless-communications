"""Re-derives every number stated in the Chapter 2 practice solutions.

Each entry of CHECKS reaches a stated number by a route the worked solution
does not take: the outage of a fading channel from a seeded Monte Carlo run of
complex Gaussian taps and from scipy's exponential and noncentral chi-square
laws, margins found as numerical roots, powers added in watts, the Doppler
shift from the rate of change of a path length, the Bessel correlation as an
average over random arrival angles, the delay spread from pairs of paths, the
two-ray geometry from numpy vectors, and the frequency correlation of an
exponential profile as a numerical Fourier integral.

A check carries `dp` when the solution prints the number rounded to that
many decimal places, `abs` for a Monte Carlo estimate with a bound of about
four standard errors, and `tol` (relative) otherwise.

Run from verify/:  ../.venv/bin/python drills_m2.py
"""

import math
import sys

import numpy as np
from scipy import integrate, optimize
from scipy.special import j0
from scipy.stats import expon, ncx2

DEFAULT_TOL = 5e-3
C0 = 3e8                               # the course takes c = 3e8 m/s

# ── generic tools ──────────────────────────────────────────────────────────


def db(ratio):
    """A power ratio in dB."""
    return 10 * math.log10(ratio)


def mw(dbm_value):
    """A power in dBm as milliwatts."""
    return 10 ** (dbm_value / 10)


def root(fn, lo, hi):
    """The root of fn on [lo, hi] by Brent's method."""
    return optimize.brentq(fn, lo, hi, xtol=1e-14)


def ray_out(m_db):
    """Rayleigh outage at a margin of m_db below the mean, from scipy's exponential law."""
    return float(expon.cdf(10 ** (-m_db / 10)))


def ric_out(m_db, k):
    """Rician outage at a margin m_db for a linear K: 2(K+1)|h|^2/mean is noncentral chi-square."""
    if k == 0:
        return ray_out(m_db)
    return float(ncx2.cdf(2 * (k + 1) * 10 ** (-m_db / 10), 2, 2 * k))


def margin(p, k=0.0):
    """The margin in dB at which the outage equals p, as a numerical root."""
    return root(lambda m: ric_out(m, k) - p, -20, 60)


def taps(k, n=4_000_000, seed=3):
    """|h|^2 of seeded complex Gaussian taps with a strong path, mean power 1."""
    rng = np.random.default_rng(seed)
    g = (rng.standard_normal(n) + 1j * rng.standard_normal(n)) / math.sqrt(2)
    h = math.sqrt(k / (k + 1)) + math.sqrt(1 / (k + 1)) * g
    return np.abs(h) ** 2


def mc_out(m_db, k=0.0, seed=3):
    """Outage at a margin m_db by Monte Carlo."""
    return float(np.mean(taps(k, seed=seed) < 10 ** (-m_db / 10)))


def mc_bound(p, n=4_000_000):
    """About four standard errors of a Monte Carlo share p."""
    return 4 * math.sqrt(p * (1 - p) / n) + 1e-6


def doppler(v, f, theta_deg=0.0):
    """Shift of one path from the rate of change of its length, by a numerical derivative."""
    lam = C0 / f
    length = lambda t: 1000.0 - v * t * math.cos(math.radians(theta_deg))   # path length, m
    dt = 1e-6
    rate = (length(dt) - length(-dt)) / (2 * dt)
    return -rate / lam


def j0_mc(x, n=2_000_000, seed=5):
    """J0(x) as the average of cos(x cos theta) over seeded uniform angles."""
    th = np.random.default_rng(seed).uniform(0, 2 * math.pi, n)
    return float(np.mean(np.cos(x * np.cos(th))))


def pair_spread(t, p):
    """The RMS delay spread from pairs of paths, sum_{i<k} p_i p_k (t_i-t_k)^2, with no mean."""
    w = np.array(p, float) / sum(p)
    t = np.array(t, float)
    s2 = sum(w[i] * w[k] * (t[i] - t[k]) ** 2 for i in range(len(t)) for k in range(i + 1, len(t)))
    return math.sqrt(s2)


def exp_corr(df, tbar):
    """|A_C(df)| of an exponential profile as a numerical Fourier integral of the profile."""
    re = integrate.quad(lambda t: math.exp(-t / tbar) / tbar * math.cos(2 * math.pi * df * t), 0, 60 * tbar, limit=400)[0]
    im = integrate.quad(lambda t: math.exp(-t / tbar) / tbar * math.sin(2 * math.pi * df * t), 0, 60 * tbar, limit=400)[0]
    return math.hypot(re, im)


# ── values used by several checks ─────────────────────────────────────────
K5 = mw(-80) / mw(-86)
K6, K7, K8 = 10 ** 0.3, 10 ** 0.9, 10 ** 1.2
S2_8 = -60 + db(1 / (K8 + 1))                          # scattered mean of D2-08, dBm
X8 = mw(-66) / mw(S2_8)                                # threshold over that mean
P8_CLEAR = ric_out(6, K8)
P8_BLOCK = float(expon.cdf(X8))
LAM10 = C0 / 3.5e9
FD11 = doppler(5 / 3.6, 2.4e9)
X05 = root(lambda x: j0(2 * math.pi * x) - 0.5, 0.1, 0.3)
X00 = root(lambda x: j0(2 * math.pi * x), 0.3, 0.5)
FD12 = doppler(300 / 3.6, 2.1e9)
T13, P13 = [0, 20, 45], [1, 10 ** -0.5, 10 ** -0.9]
W13 = np.array(P13) / sum(P13)
MU13 = float(W13 @ np.array(T13))
SD13 = pair_spread(T13, P13)
TX, RX = np.array([0, 12.0]), np.array([60, 3.0])
D0 = float(np.linalg.norm(RX - TX))
D1 = float(np.linalg.norm(RX - np.array([0, -12.0])))  # from the image of the transmitter
TAU14 = (D1 - D0) / C0
W14 = np.array([1 / D0 ** 2, 1 / D1 ** 2]) / (1 / D0 ** 2 + 1 / D1 ** 2)
SD14 = pair_spread([0, TAU14], [1 / D0 ** 2, 1 / D1 ** 2])
T16, P16 = [0, 1, 2.5, 6], [1, 0.6, 0.3, 0.1]
W16 = np.array(P16) / 2.0
MU16 = float(W16 @ np.array(T16))
SD16 = pair_spread(T16, P16)
FD17 = doppler(100 / 3.6, 450e6)
FD19A, FD19B = doppler(300 / 3.6, 3.5e9), doppler(300 / 3.6, 900e6)
FD20 = doppler(120 / 3.6, 1.8e9)


CHECKS = [
    # D2-01
    dict(name="D2-01 exponent -M/10 at 13 dB", stated=-1.3, dp=1, derive=lambda: -(-72 + 85) / 10),
    dict(name="D2-01 exponent -M/10 at 6 dB", stated=-0.6, dp=1, derive=lambda: -(-72 + 78) / 10),
    dict(name="D2-01 P0/P at 13 dB", stated=0.0501, dp=4, derive=lambda: mw(-85) / mw(-72)),
    dict(name="D2-01 P0/P at 6 dB", stated=0.251, dp=3, derive=lambda: mw(-78) / mw(-72)),
    dict(name="D2-01 outage at 13 dB", stated=0.0489, dp=4, derive=lambda: ray_out(13)),
    dict(name="D2-01 outage at 13 dB (Monte Carlo)", stated=0.0489, abs=mc_bound(0.0489) + 5e-5, derive=lambda: mc_out(13)),
    dict(name="D2-01 outage at 6 dB", stated=0.222, dp=3, derive=lambda: ray_out(6)),
    dict(name="D2-01 outage at 6 dB (Monte Carlo)", stated=0.222, abs=mc_bound(0.222) + 5e-4, derive=lambda: mc_out(6)),
    dict(name="D2-01 approximation error at 13 dB, percent", stated=2.5, dp=1, derive=lambda: 100 * (10 ** -1.3 / ray_out(13) - 1)),
    dict(name="D2-01 approximation error at 6 dB, percent", stated=13, dp=0, derive=lambda: 100 * (10 ** -0.6 / ray_out(6) - 1)),
    dict(name="D2-01 check margin back", stated=13.0, dp=1, derive=lambda: -db(-math.log(1 - 0.0489))),
    # D2-02
    dict(name="D2-02 reliability 99.5", stated=0.995, dp=3, derive=lambda: 1 - 0.005),
    dict(name="D2-02 reliability 99.95", stated=0.9995, dp=4, derive=lambda: 1 - 0.0005),
    dict(name="D2-02 -ln 0.995", stated=0.005013, dp=6, derive=lambda: -math.log(0.995)),
    dict(name="D2-02 margin for 0.5 percent", stated=23.0, dp=1, derive=lambda: margin(0.005)),
    dict(name="D2-02 mean for 0.5 percent", stated=-65.0, dp=1, derive=lambda: -88 + margin(0.005)),
    dict(name="D2-02 -ln 0.9995", stated=0.0005001, dp=7, derive=lambda: -math.log(0.9995)),
    dict(name="D2-02 margin for 0.05 percent", stated=33.0, dp=1, derive=lambda: margin(0.0005)),
    dict(name="D2-02 exponent at 18 dB", stated=-1.8, dp=1, derive=lambda: -(-70 + 88) / 10),
    dict(name="D2-02 10^-1.8", stated=0.0158, dp=4, derive=lambda: mw(-88) / mw(-70)),
    dict(name="D2-02 outage at 18 dB", stated=0.0157, dp=4, derive=lambda: ray_out(18)),
    dict(name="D2-02 outage at 18 dB (Monte Carlo)", stated=0.0157, abs=mc_bound(0.0157) + 5e-5, derive=lambda: mc_out(18)),
    dict(name="D2-02 check exponent", stated=-2.3, dp=1, derive=lambda: -23.0 / 10),
    dict(name="D2-02 check 10^-2.3", stated=0.005012, dp=6, derive=lambda: 10 ** -2.3),
    dict(name="D2-02 error: subtracted margin", stated=-111.0, dp=1, derive=lambda: -88 - margin(0.005)),
    # D2-03
    dict(name="D2-03 z0^2/P", stated=0.04, dp=2, derive=lambda: 0.2 ** 2),
    dict(name="D2-03 failure probability (integral)", stated=0.0392, dp=4,
         derive=lambda: integrate.quad(lambda z: 2 * z * math.exp(-z * z), 0, 0.2)[0]),
    dict(name="D2-03 failure probability (Monte Carlo)", stated=0.0392, abs=mc_bound(0.0392) + 5e-5,
         derive=lambda: float(np.mean(np.sqrt(taps(0)) < 0.2))),
    dict(name="D2-03 margin", stated=14.0, dp=1, derive=lambda: -db(0.2 ** 2)),
    dict(name="D2-03 peak of the density", stated=0.707, dp=3,
         derive=lambda: optimize.minimize_scalar(lambda z: -2 * z * math.exp(-z * z), bounds=(0, 3), method="bounded",
                                                 options={"xatol": 1e-10}).x),
    dict(name="D2-03 tail above 2 z_rms (integral)", stated=0.0183, dp=4,
         derive=lambda: integrate.quad(lambda z: 2 * z * math.exp(-z * z), 2, 20)[0]),
    dict(name="D2-03 tail above 2 z_rms (Monte Carlo)", stated=0.0183, abs=mc_bound(0.0183) + 5e-5,
         derive=lambda: float(np.mean(np.sqrt(taps(0)) > 2))),
    dict(name="D2-03 series term y^2/2", stated=0.0008, dp=4, derive=lambda: 0.04 ** 2 / 2),
    dict(name="D2-03 series term y^3/6", stated=0.00001, dp=5, derive=lambda: 0.04 ** 3 / 6),
    dict(name="D2-03 e^4", stated=54.6, dp=1, derive=lambda: math.exp(4)),
    dict(name="D2-03 error: unsquared ratio", stated=7.0, dp=1, derive=lambda: -db(0.2)),
    # D2-04
    dict(name="D2-04 mean received power", stated=-84, dp=0, derive=lambda: db(mw(10) * 10 ** 0.4 / 10 ** 9.8)),
    dict(name="D2-04 exponent", stated=-1.6, dp=1, derive=lambda: -16 / 10),
    dict(name="D2-04 10^-1.6", stated=0.0251, dp=4, derive=lambda: 10 ** -1.6),
    dict(name="D2-04 outage", stated=0.0248, dp=4, derive=lambda: ray_out(16)),
    dict(name="D2-04 outage (Monte Carlo)", stated=0.0248, abs=mc_bound(0.0248) + 5e-5, derive=lambda: mc_out(16)),
    dict(name="D2-04 seconds in outage per hour", stated=89.3, dp=1, derive=lambda: 3600 * ray_out(16)),
    dict(name="D2-04 -ln 0.999", stated=0.0010005, dp=7, derive=lambda: -math.log(0.999)),
    dict(name="D2-04 margin for 99.9 percent", stated=30.0, dp=1, derive=lambda: margin(0.001)),
    dict(name="D2-04 transmit power", stated=24.0, dp=1, derive=lambda: -100 + margin(0.001) - 4 + 98),
    dict(name="D2-04 check outage", stated=0.0010, dp=4, derive=lambda: ray_out(30.0)),
    # D2-05
    dict(name="D2-05 K linear (watts)", stated=3.981, dp=3, derive=lambda: K5),
    dict(name="D2-05 K in dB as exponent", stated=0.6, dp=1, derive=lambda: math.log10(K5)),
    dict(name="D2-05 scattered over LOS", stated=0.2512, dp=4, derive=lambda: mw(-86) / mw(-80)),
    dict(name="D2-05 mean over LOS", stated=1.2512, dp=4, derive=lambda: (mw(-80) + mw(-86)) / mw(-80)),
    dict(name="D2-05 mean power", stated=-79.03, dp=2, derive=lambda: db(mw(-80) + mw(-86))),
    dict(name="D2-05 K+1", stated=4.981, dp=3, derive=lambda: K5 + 1),
    dict(name="D2-05 LOS share", stated=0.799, dp=3, derive=lambda: mw(-80) / (mw(-80) + mw(-86))),
    dict(name="D2-05 exponent -0.1", stated=-0.1, dp=1, derive=lambda: -mw(-96) / mw(-86)),
    dict(name="D2-05 blocked outage", stated=0.0952, dp=4, derive=lambda: ray_out(10)),
    dict(name="D2-05 blocked outage (Monte Carlo)", stated=0.0952, abs=mc_bound(0.0952) + 5e-5, derive=lambda: mc_out(10)),
    dict(name="D2-05 rise of the mean over LOS", stated=0.973, dp=3, derive=lambda: db(1 + 1 / K5)),
    dict(name="D2-05 error: rise to 2 dp", stated=0.97, dp=2, derive=lambda: db(1 + 1 / K5)),
    dict(name="D2-05 error: dBm sum", stated=-166, dp=0, derive=lambda: -80 + -86),
    # D2-06
    dict(name="D2-06 K linear", stated=1.995, dp=3, derive=lambda: K6),
    dict(name="D2-06 K+1", stated=2.995, dp=3, derive=lambda: K6 + 1),
    dict(name="D2-06 LOS share", stated=0.6661, dp=4, derive=lambda: K6 / (K6 + 1)),
    dict(name="D2-06 scattered share", stated=0.3339, dp=4, derive=lambda: 1 / (K6 + 1)),
    dict(name="D2-06 LOS share in dB", stated=-1.76, dp=2, derive=lambda: db(K6 / (K6 + 1))),
    dict(name="D2-06 scattered share in dB", stated=-4.76, dp=2, derive=lambda: db(1 / (K6 + 1))),
    dict(name="D2-06 s^2", stated=-71.76, dp=2, derive=lambda: -70 + db(K6 / (K6 + 1))),
    dict(name="D2-06 2 sigma^2", stated=-74.76, dp=2, derive=lambda: -70 + db(1 / (K6 + 1))),
    dict(name="D2-06 -ln 0.95", stated=0.05129, dp=5, derive=lambda: -math.log(0.95)),
    dict(name="D2-06 target 95 as outage", stated=0.05, dp=2, derive=lambda: 1 - 0.95),
    dict(name="D2-06 target 99.9 as outage", stated=0.001, dp=3, derive=lambda: 1 - 0.999),
    dict(name="D2-06 -ln 0.999", stated=0.0010005, dp=7, derive=lambda: -math.log(0.999)),
    dict(name="D2-06 Rayleigh margin 95", stated=12.9, dp=1, derive=lambda: margin(0.05)),
    dict(name="D2-06 Rayleigh margin 99.9", stated=30.0, dp=1, derive=lambda: margin(0.001)),
    dict(name="D2-06 Rician margin 95", stated=9.7, dp=1, derive=lambda: margin(0.05, K6)),
    dict(name="D2-06 Rician margin 95 (Monte Carlo)", stated=9.7, abs=0.06,
         derive=lambda: -db(float(np.quantile(taps(K6), 0.05)))),
    dict(name="D2-06 Rician margin 99.9", stated=26.1, dp=1, derive=lambda: margin(0.001, K6)),
    dict(name="D2-06 saving 95", stated=3.2, dp=1, derive=lambda: margin(0.05) - margin(0.05, K6)),
    dict(name="D2-06 saving 99.9", stated=3.9, dp=1, derive=lambda: margin(0.001) - margin(0.001, K6)),
    dict(name="D2-06 error: power factor", stated=2.1, dp=1, derive=lambda: 10 ** 0.32),
    # D2-07
    dict(name="D2-07 reliability", stated=0.99, dp=2, derive=lambda: 1 - 0.01),
    dict(name="D2-07 -ln 0.99", stated=0.01005, dp=5, derive=lambda: -math.log(0.99)),
    dict(name="D2-07 Rayleigh 1 percent depth", stated=20.0, dp=1, derive=lambda: margin(0.01)),
    dict(name="D2-07 the K = 9 dB curve passes through (7.2 dB, 0.01)", stated=7.2, dp=1, derive=lambda: margin(0.01, K7)),
    dict(name="D2-07 the same point by Monte Carlo", stated=7.2, abs=0.06,
         derive=lambda: -db(float(np.quantile(taps(K7), 0.01)))),
    dict(name="D2-07 K exponent", stated=0.9, dp=1, derive=lambda: 9 / 10),
    dict(name="D2-07 K linear", stated=7.943, dp=3, derive=lambda: K7),
    dict(name="D2-07 K+1", stated=8.943, dp=3, derive=lambda: K7 + 1),
    dict(name="D2-07 LOS share", stated=0.88818, dp=5, derive=lambda: K7 / (K7 + 1)),
    dict(name="D2-07 scattered share", stated=0.11182, dp=5, derive=lambda: 1 / (K7 + 1)),
    dict(name="D2-07 LOS share in dB", stated=-0.51, dp=2, derive=lambda: db(K7 / (K7 + 1))),
    dict(name="D2-07 scattered share in dB", stated=-9.51, dp=2, derive=lambda: db(1 / (K7 + 1))),
    dict(name="D2-07 s^2", stated=-65.5, dp=1, derive=lambda: db(mw(-65) * K7 / (K7 + 1))),
    dict(name="D2-07 2 sigma^2", stated=-74.5, dp=1, derive=lambda: db(mw(-65) / (K7 + 1))),
    dict(name="D2-07 blocked margin", stated=5.5, dp=1, derive=lambda: db(mw(-65) / (K7 + 1)) + 80),
    dict(name="D2-07 exponent", stated=-0.55, dp=2, derive=lambda: -5.5 / 10),
    dict(name="D2-07 10^-0.55 from the printed margin", stated=0.282, dp=3, derive=lambda: 10 ** -0.55),
    dict(name="D2-07 size of the LOS share in dB", stated=0.51, dp=2, derive=lambda: -db(K7 / (K7 + 1))),
    dict(name="D2-07 size of the scattered share in dB", stated=9.51, dp=2, derive=lambda: -db(1 / (K7 + 1))),
    dict(name="D2-07 blocked outage", stated=0.246, dp=3, derive=lambda: float(expon.cdf(mw(-80) / (mw(-65) / (K7 + 1))))),
    dict(name="D2-07 Rayleigh 90 percent margin", stated=9.8, dp=1, derive=lambda: margin(0.10)),
    # D2-08
    dict(name="D2-08 K linear", stated=15.85, dp=2, derive=lambda: K8),
    dict(name="D2-08 K+1", stated=16.85, dp=2, derive=lambda: K8 + 1),
    dict(name="D2-08 scattered share", stated=0.05935, dp=5, derive=lambda: 1 / (K8 + 1)),
    dict(name="D2-08 scattered share in dB", stated=-12.266, dp=3, derive=lambda: db(1 / (K8 + 1))),
    dict(name="D2-08 size of the scattered share in dB", stated=12.266, dp=3, derive=lambda: -db(1 / (K8 + 1))),
    dict(name="D2-08 2 sigma^2", stated=-72.266, dp=3, derive=lambda: S2_8),
    dict(name="D2-08 clear outage read from the chart", stated=0.0022, dp=4, derive=lambda: P8_CLEAR),
    dict(name="D2-08 clear outage (Monte Carlo)", stated=0.0022, abs=mc_bound(0.0022) + 5e-5, derive=lambda: mc_out(6, K8)),
    dict(name="D2-08 threshold above the scattered mean", stated=6.266, dp=3, derive=lambda: -66 - S2_8),
    dict(name="D2-08 exponent", stated=0.62657, dp=5, derive=lambda: (-66 - S2_8) / 10),
    dict(name="D2-08 threshold over scattered mean", stated=4.232, dp=3, derive=lambda: X8),
    dict(name="D2-08 blocked outage", stated=0.985, dp=3, derive=lambda: P8_BLOCK),
    dict(name="D2-08 blocked outage (Monte Carlo)", stated=0.985, abs=mc_bound(0.985) + 5e-4,
         derive=lambda: float(np.mean(taps(0) * mw(S2_8) < mw(-66)))),
    dict(name="D2-08 clear weight", stated=0.9, dp=1, derive=lambda: 1 - 0.10),
    dict(name="D2-08 clear term", stated=0.0020, dp=4, derive=lambda: 0.9 * P8_CLEAR),
    dict(name="D2-08 blocked term", stated=0.0985, dp=4, derive=lambda: 0.1 * P8_BLOCK),
    dict(name="D2-08 total outage", stated=0.10, dp=2, derive=lambda: 0.9 * P8_CLEAR + 0.1 * P8_BLOCK),
    # D2-09
    dict(name="D2-09 wavelength", stated=0.1579, dp=4, derive=lambda: C0 / 1.9e9),
    dict(name="D2-09 speed m/s", stated=24.0, dp=1, derive=lambda: root(lambda v: doppler(v, 1.9e9) - 152, 1, 100)),
    dict(name="D2-09 km/h factor", stated=3.6, dp=1, derive=lambda: 3600 / 1000),
    dict(name="D2-09 speed km/h", stated=86.4, dp=1, derive=lambda: 3.6 * root(lambda v: doppler(v, 1.9e9) - 152, 1, 100)),
    dict(name="D2-09 cos theta", stated=0.5, dp=1, derive=lambda: 76 / 152),
    dict(name="D2-09 angle", stated=60, dp=0, derive=lambda: root(lambda t: doppler(24.0, 1.9e9, t) - 76, 1, 179)),
    dict(name="D2-09 cos 150", stated=-0.866, dp=3, derive=lambda: math.cos(math.radians(150))),
    dict(name="D2-09 shift at 150 deg", stated=-131.6, dp=1, derive=lambda: doppler(24.0, 1.9e9, 150)),
    dict(name="D2-09 coherence time ms", stated=6.58, dp=2, derive=lambda: 1e3 / doppler(24.0, 1.9e9)),
    dict(name="D2-09 error: halved speed", stated=12.0, dp=1, derive=lambda: 76 * C0 / 1.9e9),
    dict(name="D2-09 error: doubled Tc ms", stated=13.2, dp=1, derive=lambda: 1e3 / 76),
    # D2-10
    dict(name="D2-10 wavelength", stated=0.08571, dp=5, derive=lambda: LAM10),
    dict(name="D2-10 km/h factor", stated=3.6, dp=1, derive=lambda: 3600 / 1000),
    dict(name="D2-10 fD", stated=233.3, dp=1, derive=lambda: doppler(20, 3.5e9)),
    dict(name="D2-10 Tc ms", stated=4.29, dp=2, derive=lambda: 1e3 / doppler(20, 3.5e9)),
    dict(name="D2-10 subframe over Tc", stated=0.233, dp=3, derive=lambda: 1e-3 * doppler(20, 3.5e9)),
    dict(name="D2-10 frame over Tc", stated=2.33, dp=2, derive=lambda: 1e-2 * doppler(20, 3.5e9)),
    dict(name="D2-10 largest speed m/s", stated=8.571, dp=3, derive=lambda: root(lambda v: doppler(v, 3.5e9) - 100, 0.1, 100)),
    dict(name="D2-10 largest speed km/h", stated=30.9, dp=1, derive=lambda: 3.6 * root(lambda v: doppler(v, 3.5e9) - 100, 0.1, 100)),
    dict(name="D2-10 check speed m/s", stated=8.583, dp=3, derive=lambda: 30.9 / 3.6),
    dict(name="D2-10 check fD", stated=100.1, dp=1, derive=lambda: doppler(30.9 / 3.6, 3.5e9)),
    # D2-11
    dict(name="D2-11 speed m/s", stated=1.389, dp=3, derive=lambda: 5 / 3.6),
    dict(name="D2-11 km/h factor", stated=3.6, dp=1, derive=lambda: 3600 / 1000),
    dict(name="D2-11 wavelength", stated=0.125, dp=3, derive=lambda: C0 / 2.4e9),
    dict(name="D2-11 fD", stated=11.11, dp=2, derive=lambda: FD11),
    dict(name="D2-11 fD tau at 0.5", stated=0.2421, dp=4, derive=lambda: X05),
    dict(name="D2-11 J0 is 0.5 there (random angles)", stated=0.5, abs=3e-3, derive=lambda: j0_mc(2 * math.pi * 0.2421)),
    dict(name="D2-11 lag at 0.5 ms", stated=21.8, dp=1, derive=lambda: 1e3 * X05 / FD11),
    dict(name="D2-11 fD tau at first zero", stated=0.3827, dp=4, derive=lambda: X00),
    dict(name="D2-11 lag at first zero ms", stated=34.4, dp=1, derive=lambda: 1e3 * X00 / FD11),
    dict(name="D2-11 distance m", stated=0.0478, dp=4, derive=lambda: 5 / 3.6 * X00 / FD11),
    dict(name="D2-11 distance cm", stated=4.78, dp=2, derive=lambda: 100 * X00 * C0 / 2.4e9),
    dict(name="D2-11 correlation at 90 ms (random angles)", stated=0.22, abs=6e-3, derive=lambda: j0_mc(2 * math.pi * FD11 * 0.09)),
    dict(name="D2-11 error: lag without 2 pi, ms", stated=216, dp=0, derive=lambda: 1e3 * 2 * math.pi * X00 / FD11),
    # D2-12
    dict(name="D2-12 speed m/s", stated=83.33, dp=2, derive=lambda: 300 / 3.6),
    dict(name="D2-12 km/h factor", stated=3.6, dp=1, derive=lambda: 3600 / 1000),
    dict(name="D2-12 fD", stated=583.3, dp=1, derive=lambda: FD12),
    dict(name="D2-12 band", stated=1167, dp=0, derive=lambda: 2 * FD12),
    dict(name="D2-12 band kHz", stated=1.17, dp=2, derive=lambda: 2 * FD12 / 1e3),
    dict(name="D2-12 cos 120", stated=-0.5, dp=1, derive=lambda: math.cos(math.radians(120))),
    dict(name="D2-12 shift at 120 deg", stated=-291.7, dp=1, derive=lambda: doppler(300 / 3.6, 2.1e9, 120)),
    dict(name="D2-12 Tc ms", stated=1.714, dp=3, derive=lambda: 1e3 / FD12),
    dict(name="D2-12 Tc rounded ms", stated=1.7, dp=1, derive=lambda: 1e3 / FD12),
    dict(name="D2-12 symbols per Tc", stated=25.7, dp=1, derive=lambda: (1 / FD12) / 66.7e-6),
    dict(name="D2-12 distance in Tc", stated=0.143, dp=3, derive=lambda: 300 / 3.6 / FD12),
    dict(name="D2-12 wavelength", stated=0.143, dp=3, derive=lambda: C0 / 2.1e9),
    # D2-13
    dict(name="D2-13 power -5 dB", stated=0.3162, dp=4, derive=lambda: P13[1]),
    dict(name="D2-13 power -9 dB", stated=0.1259, dp=4, derive=lambda: P13[2]),
    dict(name="D2-13 sum of powers", stated=1.4421, dp=4, derive=lambda: sum(P13)),
    dict(name="D2-13 weight 0", stated=0.6934, dp=4, derive=lambda: W13[0]),
    dict(name="D2-13 weight 1", stated=0.2193, dp=4, derive=lambda: W13[1]),
    dict(name="D2-13 weight 2", stated=0.0873, dp=4, derive=lambda: W13[2]),
    dict(name="D2-13 mean delay", stated=8.31, dp=2, derive=lambda: MU13),
    dict(name="D2-13 second moment", stated=264.5, dp=1, derive=lambda: float(W13 @ np.array(T13) ** 2)),
    dict(name="D2-13 mean squared", stated=69.1, dp=1, derive=lambda: MU13 ** 2),
    dict(name="D2-13 variance (pairs)", stated=195.4, dp=1, derive=lambda: SD13 ** 2),
    dict(name="D2-13 RMS delay spread (pairs)", stated=13.98, dp=2, derive=lambda: SD13),
    dict(name="D2-13 absolute mean delay", stated=26.31, dp=2, derive=lambda: float(W13 @ (np.array(T13) + 18))),
    dict(name="D2-13 absolute spread unchanged", stated=13.98, dp=2, derive=lambda: pair_spread([18, 38, 63], P13)),
    dict(name="D2-13 coherence bandwidth MHz", stated=71.5, dp=1, derive=lambda: 1e3 / SD13),
    dict(name="D2-13 B over Bc", stated=0.28, dp=2, derive=lambda: 20 / (1e3 / SD13)),
    dict(name="D2-13 pair term 0-1", stated=60.8, dp=1, derive=lambda: W13[0] * W13[1] * 400),
    dict(name="D2-13 pair term 0-2", stated=122.6, dp=1, derive=lambda: W13[0] * W13[2] * 2025),
    dict(name="D2-13 error: Bc from span", stated=22.2, dp=1, derive=lambda: 1e3 / 45),
    dict(name="D2-13 error: ratio from span", stated=0.90, dp=2, derive=lambda: 20 / (1e3 / 45)),
    # D2-14
    dict(name="D2-14 d0", stated=60.67125, dp=5, derive=lambda: D0),
    dict(name="D2-14 d1", stated=61.84658, dp=5, derive=lambda: D1),
    dict(name="D2-14 path difference", stated=1.1753, dp=4, derive=lambda: D1 - D0),
    dict(name="D2-14 delay ns", stated=3.918, dp=3, derive=lambda: 1e9 * TAU14),
    dict(name="D2-14 amplitude ratio", stated=0.9810, dp=4, derive=lambda: D0 / D1),
    dict(name="D2-14 power ratio", stated=0.9624, dp=4, derive=lambda: (D0 / D1) ** 2),
    dict(name="D2-14 one plus power ratio", stated=1.9624, dp=4, derive=lambda: 1 + (D0 / D1) ** 2),
    dict(name="D2-14 weight 0", stated=0.5096, dp=4, derive=lambda: W14[0]),
    dict(name="D2-14 weight 1", stated=0.4904, dp=4, derive=lambda: W14[1]),
    dict(name="D2-14 mean delay ns", stated=1.921, dp=3, derive=lambda: 1e9 * W14[1] * TAU14),
    dict(name="D2-14 RMS delay spread ns (pairs)", stated=1.959, dp=3, derive=lambda: 1e9 * SD14),
    dict(name="D2-14 coherence bandwidth GHz", stated=0.51, dp=2, derive=lambda: 1e-9 / SD14),
    dict(name="D2-14 notch spacing MHz (from the response)", stated=255.2, dp=1,
         derive=lambda: 1e-6 * (root(lambda f: math.sin(2 * math.pi * f * TAU14 / 2), 0.9 / TAU14, 1.1 / TAU14) - 0)),
    dict(name="D2-14 peak dB (from the response)", stated=5.94, dp=2,
         derive=lambda: 20 * math.log10(abs(1 - D0 / D1 * np.exp(-1j * math.pi)))),
    dict(name="D2-14 notch dB (from the response)", stated=-34.4, dp=1,
         derive=lambda: 20 * math.log10(abs(1 - D0 / D1 * np.exp(-2j * math.pi)))),
    # D2-15
    dict(name="D2-15 2 pi df sigma at 200 kHz", stated=2.5133, dp=4, derive=lambda: 2 * math.pi * 200e3 * 2e-6),
    dict(name="D2-15 1 + square", stated=7.317, dp=3, derive=lambda: 1 + (2 * math.pi * 200e3 * 2e-6) ** 2),
    dict(name="D2-15 correlation at 200 kHz (integral)", stated=0.370, dp=3, derive=lambda: exp_corr(200e3, 2e-6)),
    dict(name="D2-15 0.9 squared", stated=0.81, dp=2, derive=lambda: 0.9 ** 2),
    dict(name="D2-15 1/0.81", stated=1.2346, dp=4, derive=lambda: 1 / 0.81),
    dict(name="D2-15 1/0.81 - 1", stated=0.2346, dp=4, derive=lambda: 1 / 0.81 - 1),
    dict(name="D2-15 root", stated=0.4843, dp=4, derive=lambda: math.sqrt(1 / 0.81 - 1)),
    dict(name="D2-15 spacing for 0.9 kHz (root of the integral)", stated=38.54, dp=2,
         derive=lambda: 1e-3 * root(lambda f: exp_corr(f, 2e-6) - 0.9, 1e3, 2e5)),
    dict(name="D2-15 sqrt(1 + 4 pi^2)", stated=6.362, dp=3, derive=lambda: math.sqrt(1 + 4 * math.pi ** 2)),
    dict(name="D2-15 correlation at Bc (integral)", stated=0.157, dp=3, derive=lambda: exp_corr(500e3, 2e-6)),
    dict(name="D2-15 check back", stated=0.900, dp=3, derive=lambda: exp_corr(38.54e3, 2e-6)),
    dict(name="D2-15 Bc in MHz", stated=0.5, dp=1, derive=lambda: 1e-6 / 2e-6),
    # D2-16
    dict(name="D2-16 weight 0", stated=0.5, dp=1, derive=lambda: W16[0]),
    dict(name="D2-16 weight 2", stated=0.15, dp=2, derive=lambda: W16[2]),
    dict(name="D2-16 weight 3", stated=0.05, dp=2, derive=lambda: W16[3]),
    dict(name="D2-16 term 2", stated=0.375, dp=3, derive=lambda: W16[2] * 2.5),
    dict(name="D2-16 mean delay", stated=0.975, dp=3, derive=lambda: MU16),
    dict(name="D2-16 term 2 squared", stated=0.9375, dp=4, derive=lambda: W16[2] * 2.5 ** 2),
    dict(name="D2-16 term 3 squared", stated=1.8, dp=1, derive=lambda: W16[3] * 36),
    dict(name="D2-16 second moment", stated=3.0375, dp=4, derive=lambda: float(W16 @ np.array(T16) ** 2)),
    dict(name="D2-16 mean squared", stated=0.950625, dp=6, derive=lambda: MU16 ** 2),
    dict(name="D2-16 variance (pairs)", stated=2.087, dp=3, derive=lambda: SD16 ** 2),
    dict(name="D2-16 RMS delay spread (pairs)", stated=1.445, dp=3, derive=lambda: SD16),
    dict(name="D2-16 coherence bandwidth kHz", stated=692, dp=0, derive=lambda: 1e3 / SD16),
    dict(name="D2-16 B over Bc", stated=0.289, dp=3, derive=lambda: 0.2 * SD16),
    dict(name="D2-16 deviation 0", stated=-0.975, dp=3, derive=lambda: 0 - MU16),
    dict(name="D2-16 deviation 2", stated=1.525, dp=3, derive=lambda: 2.5 - MU16),
    dict(name="D2-16 deviation 3", stated=5.025, dp=3, derive=lambda: 6 - MU16),
    dict(name="D2-16 deviation 0 squared", stated=0.9506, dp=4, derive=lambda: MU16 ** 2),
    dict(name="D2-16 deviation 1 squared", stated=0.000625, dp=6, derive=lambda: (1 - MU16) ** 2),
    dict(name="D2-16 deviation 2 squared", stated=2.3256, dp=4, derive=lambda: (2.5 - MU16) ** 2),
    dict(name="D2-16 deviation 3 squared", stated=25.2506, dp=4, derive=lambda: (6 - MU16) ** 2),
    dict(name="D2-16 weighted 0", stated=0.4753, dp=4, derive=lambda: W16[0] * MU16 ** 2),
    dict(name="D2-16 weighted 1", stated=0.0002, dp=4, derive=lambda: W16[1] * (1 - MU16) ** 2),
    dict(name="D2-16 weighted 2", stated=0.3488, dp=4, derive=lambda: W16[2] * (2.5 - MU16) ** 2),
    dict(name="D2-16 weighted 3", stated=1.2625, dp=4, derive=lambda: W16[3] * (6 - MU16) ** 2),
    dict(name="D2-16 error: Bc from last delay kHz", stated=167, dp=0, derive=lambda: 1e3 / 6),
    dict(name="D2-16 error: ratio from last delay", stated=1.2, dp=1, derive=lambda: 200 / (1e3 / 6)),
    # D2-17
    dict(name="D2-17 ratio voice", stated=0.05, dp=2, derive=lambda: 12.5e3 * 4e-6),
    dict(name="D2-17 ratio broadband", stated=5.6, dp=1, derive=lambda: 1.4e6 * 4e-6),
    dict(name="D2-17 km/h factor", stated=3.6, dp=1, derive=lambda: 3600 / 1000),
    dict(name="D2-17 speed", stated=27.78, dp=2, derive=lambda: 100 / 3.6),
    dict(name="D2-17 wavelength", stated=0.6667, dp=4, derive=lambda: C0 / 450e6),
    dict(name="D2-17 fD", stated=41.67, dp=2, derive=lambda: FD17),
    dict(name="D2-17 Tc ms", stated=24.0, dp=1, derive=lambda: 1e3 / FD17),
    dict(name="D2-17 Tc s", stated=0.024, dp=3, derive=lambda: 1 / FD17),
    dict(name="D2-17 Ts over Tc", stated=0.0033, dp=4, derive=lambda: 80e-6 * FD17),
    dict(name="D2-17 symbols per state", stated=300, dp=-2, derive=lambda: 1 / (80e-6 * FD17)),
    # D2-18
    dict(name="D2-18 Bc MHz", stated=3.33, dp=2, derive=lambda: 1e-6 / 0.3e-6),
    dict(name="D2-18 flat limit factor", stated=0.2, dp=1, derive=lambda: 1 / 5),
    dict(name="D2-18 flat limit ksymbol/s", stated=666.7, dp=1, derive=lambda: 1e-3 * 0.2 / 0.3e-6),
    dict(name="D2-18 flat limit Msymbol/s", stated=0.6667, dp=4, derive=lambda: 1e-6 * 0.2 / 0.3e-6),
    dict(name="D2-18 selective limit Msymbol/s", stated=16.7, dp=1, derive=lambda: 1e-6 * 5 / 0.3e-6),
    dict(name="D2-18 ISI limit ksymbol/s", stated=333.3, dp=1, derive=lambda: 1e-3 / (10 * 0.3e-6)),
    # D2-19
    dict(name="D2-19 km/h factor", stated=3.6, dp=1, derive=lambda: 3600 / 1000),
    dict(name="D2-19 speed", stated=83.33, dp=2, derive=lambda: 300 / 3.6),
    dict(name="D2-19 fD link 1", stated=972.2, dp=1, derive=lambda: FD19A),
    dict(name="D2-19 Tc link 1 ms", stated=1.03, dp=2, derive=lambda: 1e3 / FD19A),
    dict(name="D2-19 fD link 2", stated=250, dp=0, derive=lambda: FD19B),
    dict(name="D2-19 Ts/Tc link 1", stated=4.9e-5, tol=0.0102, derive=lambda: 50e-9 * FD19A),
    dict(name="D2-19 Ts/Tc link 2", stated=1.25, dp=2, derive=lambda: FD19B / 200),
    dict(name="D2-19 symbols per Tc link 1", stated=20600, dp=-2, derive=lambda: 1 / (50e-9 * FD19A)),
    # D2-20
    dict(name="D2-20 speed", stated=33.33, dp=2, derive=lambda: 120 / 3.6),
    dict(name="D2-20 fD", stated=200, dp=0, derive=lambda: FD20),
    dict(name="D2-20 Tc ms", stated=5, dp=0, derive=lambda: 1e3 / FD20),
    dict(name="D2-20 slow limit ms", stated=0.5, dp=1, derive=lambda: 0.1 * 1e3 / FD20),
    dict(name="D2-20 slow factor", stated=0.1, dp=1, derive=lambda: 0.1),
    dict(name="D2-20 slow limit at 3.6 GHz ms", stated=0.25, dp=2, derive=lambda: 0.1 * 1e3 / doppler(120 / 3.6, 3.6e9)),
    dict(name="D2-20 Tc at 3.6 GHz ms", stated=2.5, dp=1, derive=lambda: 1e3 / doppler(120 / 3.6, 3.6e9)),
    dict(name="D2-20 old symbol over new Tc", stated=0.2, dp=1, derive=lambda: 0.5e-3 * doppler(120 / 3.6, 3.6e9)),
    # added after review
    dict(name="D2-03 cubic term", stated=0.0000107, dp=7, derive=lambda: 0.04 ** 3 / 6),
    dict(name="D2-03 three-term sum", stated=0.0392107, dp=7, derive=lambda: sum((-1) ** (k + 1) * 0.04 ** k / math.factorial(k) for k in (1, 2, 3))),
    dict(name="D2-08 scattered share dB", stated=-12.2657, dp=4, derive=lambda: -db(1 + 10 ** 1.2)),
    dict(name="D2-08 scattered share, size", stated=12.2657, dp=4, derive=lambda: db(1 + 10 ** 1.2)),
    dict(name="D2-08 scattered power dBm", stated=-72.2657, dp=4, derive=lambda: -60 - db(1 + 10 ** 1.2)),
    dict(name="D2-08 threshold above scattered mean", stated=6.2657, dp=4, derive=lambda: -66 + 60 + db(1 + 10 ** 1.2)),
    dict(name="D2-08 total printed", stated=0.1005, dp=4, derive=lambda: 0.0020 + 0.0985),
    dict(name="D2-10 wavelength", stated=0.085714, dp=6, derive=lambda: C0 / 3.5e9),
    dict(name="D2-10 limit speed m/s", stated=8.5714, dp=4, derive=lambda: 100 * C0 / 3.5e9),
    dict(name="D2-10 limit speed km/h", stated=30.857, dp=3, derive=lambda: root(lambda v: v / 3.6 * 3.5e9 / C0 - 100, 1, 200)),
    dict(name="D2-11 J0 = 0.5", stated=1.5211, dp=4, derive=lambda: root(lambda x: j0(x) - 0.5, 1, 2)),
    dict(name="D2-13 deviation 1", stated=11.69, dp=2, derive=lambda: 20 - 8.31),
    dict(name="D2-13 deviation 2", stated=36.69, dp=2, derive=lambda: 45 - 8.31),
    dict(name="D2-13 square 0", stated=69.06, dp=2, derive=lambda: 8.31 ** 2),
    dict(name="D2-13 square 1", stated=136.66, dp=2, derive=lambda: 11.69 ** 2),
    dict(name="D2-13 square 2", stated=1346.16, dp=2, derive=lambda: 36.69 ** 2),
    dict(name="D2-13 weighted 0", stated=47.89, dp=2, derive=lambda: 0.6934 * 69.06),
    dict(name="D2-13 weighted 1", stated=29.97, dp=2, derive=lambda: 0.2193 * 136.66),
    dict(name="D2-13 weighted 2", stated=117.52, dp=2, derive=lambda: 0.0873 * 1346.16),
    dict(name="D2-13 centred variance (exact weights)", stated=195.38, abs=0.1, derive=lambda: float(np.cov([0, 20, 45], aweights=[1, 10 ** -0.5, 10 ** -0.9], bias=True))),
    dict(name="D2-15 1/0.81 - 1", stated=0.23457, dp=5, derive=lambda: 1 / 0.81 - 1),
    dict(name="D2-18 slow limit ms", stated=0.8, dp=1, derive=lambda: 0.1 * 1e3 / 125),
    dict(name="D2-18 slow rate ksymbol/s", stated=1.25, dp=2, derive=lambda: 1 / (0.1 / 125) / 1e3),
    dict(name="D2-05 mean power mW", stated=1.2512e-8, tol=4e-5, derive=lambda: 10 ** (-80 / 10) + 10 ** (-86 / 10)),
    # whole numbers printed in the working
    dict(name="D2-02 required mean", stated=-55.0, dp=1, derive=lambda: -88 + margin(0.0005)),
    dict(name="D2-04 required mean", stated=-70.0, dp=1, derive=lambda: -100 + margin(0.001)),
    dict(name="D2-04 extra power", stated=14.0, dp=1, derive=lambda: (-100 + margin(0.001) - 4 + 98) - 10),
    dict(name="D2-10 fD at the limit speed", stated=100.0, dp=1, derive=lambda: doppler(30.857142857 / 3.6, 3.5e9)),
    dict(name="D2-11 fD tau at 90 ms", stated=1.0, dp=1, derive=lambda: FD11 * 0.09),
    dict(name="D2-15 Bc kHz", stated=500, dp=0, derive=lambda: 1e-3 / 2e-6),
    dict(name="D2-15 38.54 kHz in Hz", stated=38540, abs=5, derive=lambda: root(lambda f: exp_corr(f, 2e-6) - 0.9, 1e3, 1e5)),
    dict(name="D2-17 Bc kHz", stated=250, dp=0, derive=lambda: 1e-3 / 4e-6),
    dict(name="D2-20 top rate ksymbol/s", stated=100, dp=0, derive=lambda: 1e-3 / (5 * 2e-6)),
    dict(name="D2-20 fD at 3.6 GHz", stated=400, dp=0, derive=lambda: doppler(120 / 3.6, 3.6e9)),
    dict(name="D2-10 limit km/h, two decimals", stated=30.86, dp=2, derive=lambda: root(lambda v: v / 3.6 * 3.5e9 / C0 - 100, 1, 200)),
    dict(name="D2-10 limit km/h, whole tenths", stated=30.8, dp=1, derive=lambda: math.floor(10 * root(lambda v: v / 3.6 * 3.5e9 / C0 - 100, 1, 200)) / 10),
    dict(name="D2-18 flat bound times 3, ksymbol/s", stated=2000, dp=0, derive=lambda: 3 * root(lambda r: r * 1e3 * 0.3e-6 - 0.2, 1, 1e5)),
    dict(name="D2-18 ten sigma in s", stated=3e-6, tol=1e-9, derive=lambda: 10 * 0.3e-6),
    dict(name="D2-19 Tc link 1 in s", stated=1.03e-3, tol=5e-3, derive=lambda: 1 / FD19A),
    dict(name="D2-04 seconds in an hour", stated=3600, dp=0, derive=lambda: 60 * 60),
    dict(name="D2-11 first-zero lag in s", stated=0.0344, dp=4, derive=lambda: X00 / FD11),
    dict(name="D2-12 Tc in s", stated=0.001714, dp=6, derive=lambda: 1 / FD12),
]


if __name__ == "__main__":
    import verify_drills
    sys.exit(verify_drills.main())
