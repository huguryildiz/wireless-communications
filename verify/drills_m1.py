"""Re-derives every number stated in the Chapter 1 practice solutions.

Each entry of CHECKS reaches a stated number by a route the worked solution
does not take: the Friis product in linear units, the noise floor from
Boltzmann's constant, a distance found by a numerical root of the budget, the
two-ray field as a sum of two phasors, a least-squares solve by numpy, the
Gaussian tail from scipy and from a seeded Monte Carlo run, and the coverage
of a cell as a numerical integral over its area instead of the closed form.

A check carries `dp` when the solution prints the number rounded to that
many decimal places, and `tol` (relative) otherwise.

Run from verify/:  ../.venv/bin/python drills_m1.py
"""

import math
import sys

import numpy as np
from scipy import integrate, optimize
from scipy.stats import norm

DEFAULT_TOL = 5e-3
C0 = 3e8                               # the course takes c = 3e8 m/s
KB = 1.380649e-23                      # Boltzmann's constant, J/K

# ── generic tools ──────────────────────────────────────────────────────────


def dbm(watts):
    """A power in watts as dBm."""
    return 10 * math.log10(watts / 1e-3)


def watts(dbm_value):
    """A power in dBm as watts."""
    return 1e-3 * 10 ** (dbm_value / 10)


def db(ratio):
    """A power ratio in dB."""
    return 10 * math.log10(ratio)


def friis(d, f):
    """The free-space power ratio Pr/Pt between isotropic antennas, linear."""
    return (C0 / f / (4 * math.pi * d)) ** 2


def floor_const():
    """kT at 290 K in dBm per hertz, rounded to the course's -174."""
    return round(dbm(KB * 290))


def noise_dbm(bw, nf):
    """The noise floor kTB F in dBm."""
    return floor_const() + db(bw) + nf


def logdist_ratio(d, f, gamma, dr=1.0):
    """Pr/Pt for a log-distance model with a free-space reference at dr, linear."""
    return friis(dr, f) * (dr / d) ** gamma


def root(fn, lo, hi):
    """The root of fn on [lo, hi] by Brent's method."""
    return optimize.brentq(fn, lo, hi, xtol=1e-12)


def two_ray_dbm(pt_dbm, d, ht, hr, f):
    """Received power of two rays, the ground ray with R = -1, as a phasor sum."""
    lam = C0 / f
    d0, d1 = math.hypot(d, ht - hr), math.hypot(d, ht + hr)
    field = np.exp(-2j * math.pi * d0 / lam) / d0 - np.exp(-2j * math.pi * d1 / lam) / d1
    return pt_dbm + db((lam / (4 * math.pi)) ** 2 * abs(field) ** 2)


def mc_tail(z, n=4_000_000, seed=7):
    """P(X > z) for a standard Gaussian, by a seeded Monte Carlo run."""
    rng = np.random.default_rng(seed)
    return float(np.mean(rng.standard_normal(n) > z))


def qinv(p):
    """The z with Q(z) = p, found as a root of scipy's survival function."""
    return root(lambda z: norm.sf(z) - p, -10, 10)


def coverage(a, b):
    """C = (1/pi R^2) * integral over the cell of P(Pr > Pmin), with x = r/R:
    C = integral_0^1 2x Q(a + b ln x) dx. Numerical, not the closed form."""
    val, _ = integrate.quad(lambda x: 2 * x * norm.sf(a + b * math.log(x)) if x > 0 else 0.0,
                            0, 1, limit=200, epsabs=1e-12)
    return val


def coverage_mc(a, b, n=2_000_000, seed=11):
    """C by dropping users uniformly in the cell and drawing their shadowing."""
    rng = np.random.default_rng(seed)
    x = np.sqrt(rng.random(n))                          # r/R for a uniform point in a disc
    z = rng.standard_normal(n)
    return float(np.mean(z > a + b * np.log(x)))


LOGE = math.log10(math.e)

# ── D1-01 ──────────────────────────────────────────────────────────────────
F1 = 5.8e9
PT1_20 = -65 - dbm(friis(20, F1) * 1e-3)                # transmit dBm for -65 dBm at 20 m
PT1_200 = -65 - dbm(friis(200, F1) * 1e-3)

# ── D1-02 ──────────────────────────────────────────────────────────────────
N2 = noise_dbm(10e6, 8)
PMIN2 = N2 + 15
D2 = root(lambda d: dbm(watts(20 + 12) * logdist_ratio(d, 2.4e9, 3.5)) - PMIN2, 1, 1e4)
PL2_121 = -db(logdist_ratio(121, 2.4e9, 3.5))

# ── D1-03 ──────────────────────────────────────────────────────────────────
PR3 = dbm(watts(27) * 10 ** (-0.2) * 1000 * friis(8000, 18e9) * 1000 * 10 ** (-0.2))
N3 = noise_dbm(28e6, 5)

# ── D1-04 ──────────────────────────────────────────────────────────────────
# the 900 MHz loss at 2 km is the allowed loss; find the 3.5 GHz distance with the same loss
LALLOW2 = -db(friis(2000, 0.9e9))
D4FS = root(lambda d: -db(friis(d, 3.5e9)) - LALLOW2, 1, 1e5)
LALLOW35 = -db(logdist_ratio(2000, 0.9e9, 3.5))
D4LD = root(lambda d: -db(logdist_ratio(d, 3.5e9, 3.5)) - LALLOW35, 1, 1e5)

# ── D1-05 ──────────────────────────────────────────────────────────────────
TX5, RX5, IMG5 = np.array([0, 15.0]), np.array([200, 1.5]), np.array([0, -15.0])
D05 = float(np.linalg.norm(RX5 - TX5))                 # direct ray
D15 = float(np.linalg.norm(RX5 - IMG5))                # reflected ray, from the image antenna

# ── D1-06 ──────────────────────────────────────────────────────────────────
F6 = 1.8e9
DC6 = root(lambda d: math.hypot(d, 26.5) - math.hypot(d, 23.5) - (C0 / F6) / 2, 10, 1e5)   # where the rays differ by half a wavelength

# ── D1-07 ──────────────────────────────────────────────────────────────────
D7 = root(lambda d: math.hypot(d, 20) - d - C0 * 10e-9, 0.1, 1e4)

# ── D1-09 ──────────────────────────────────────────────────────────────────
DIST9 = np.array([10, 30, 80, 200, 500.0])
PL9 = np.array([50, 68, 77, 96, 104.0])
X9 = np.log10(DIST9 / 10)
TENG9 = float(np.linalg.lstsq(X9[:, None], PL9 - 50, rcond=None)[0][0])   # 10*gamma
RES9 = PL9 - (50 + TENG9 * X9)

# ── D1-11 ──────────────────────────────────────────────────────────────────
def hata_urban(f_mhz, ht, ahr, d_km):
    """The urban Hata path loss in dB."""
    return 69.55 + 26.16 * math.log10(f_mhz) - 13.82 * math.log10(ht) - ahr \
        + (44.9 - 6.55 * math.log10(ht)) * math.log10(d_km)


D11 = root(lambda d: hata_urban(900, 40, 0, d) - 150, 0.1, 100)

# ── D1-12 ──────────────────────────────────────────────────────────────────
D12 = root(lambda d: dbm(watts(17 + 4) * logdist_ratio(d, 5e9, 3) * 10 ** (-1.5)) + 82, 1, 1e3)

# ── D1-14 ──────────────────────────────────────────────────────────────────
F14 = 2.1e9
M14 = 7 * qinv(0.05)


def pr14(d):
    """Mean received dBm at d for the D1-14 cell."""
    return dbm(watts(44) * friis(100, F14) * (100 / d) ** 3.6)


R14 = root(lambda d: pr14(d) - (-93 + M14), 100, 1e5)
R14_NOMARGIN = root(lambda d: pr14(d) + 93, 100, 1e5)

# ── D1-16 ──────────────────────────────────────────────────────────────────
PR16 = 33 + 12 - 80 - db((2000 / 100) ** 3.6)

# ── D1-17 ──────────────────────────────────────────────────────────────────
PR17 = 15 - 40 - db(150 ** 3.2)
A17, B17 = (-95 - PR17) / 5, 10 * 3.2 * LOGE / 5

# ── D1-19 ──────────────────────────────────────────────────────────────────
B19 = {(g, s): 10 * g * LOGE / s for g, s in [(4.5, 5), (2.5, 10), (3.5, 7.5)]}

# ── D1-20 ──────────────────────────────────────────────────────────────────
B20 = 10 * 4 * LOGE / 7


CHECKS = [
    # D1-01
    dict(name="D1-01 wavelength", stated=0.0517, dp=4, derive=lambda: C0 / F1),
    dict(name="D1-01 4*pi*d/lambda at 20 m", stated=4859, dp=0, derive=lambda: friis(20, F1) ** -0.5),
    dict(name="D1-01 PL at 20 m", stated=73.7, dp=1, derive=lambda: -db(friis(20, F1))),
    dict(name="D1-01 Pt at 20 m", stated=8.7, dp=1, derive=lambda: PT1_20),
    dict(name="D1-01 Pt at 20 m in mW", stated=7.5, dp=1, derive=lambda: watts(PT1_20) * 1e3),
    dict(name="D1-01 PL at 200 m", stated=93.7, dp=1, derive=lambda: -db(friis(200, F1))),
    dict(name="D1-01 Pt at 200 m", stated=28.7, dp=1, derive=lambda: PT1_200),
    dict(name="D1-01 Pt at 200 m in W", stated=0.75, dp=2, derive=lambda: watts(PT1_200)),
    dict(name="D1-01 Pr/Pt at 20 m", stated=4.24e-8, tol=3e-3, derive=lambda: friis(20, F1)),
    dict(name="D1-01 check Pr", stated=-65.0, dp=1, derive=lambda: dbm(watts(PT1_20) * friis(20, F1))),
    # D1-02
    dict(name="D1-02 noise floor", stated=-96, dp=0, derive=lambda: N2),
    dict(name="D1-02 sensitivity", stated=-81, dp=0, derive=lambda: PMIN2),
    dict(name="D1-02 largest path loss", stated=113, dp=0, derive=lambda: 32 - PMIN2),
    dict(name="D1-02 PL(1 m)", stated=40.0, dp=1, derive=lambda: -db(friis(1, 2.4e9))),
    dict(name="D1-02 log10 dmax", stated=2.084, dp=3, derive=lambda: math.log10(D2)),
    dict(name="D1-02 dmax", stated=121, dp=0, derive=lambda: D2),
    dict(name="D1-02 check PL(121 m)", stated=112.9, dp=1, derive=lambda: PL2_121),
    dict(name="D1-02 check Pr(121 m)", stated=-80.9, dp=1, derive=lambda: 32 - PL2_121),
    dict(name="D1-02 check SNR(121 m)", stated=15.1, dp=1, derive=lambda: 32 - PL2_121 - N2),
    dict(name="D1-02 error: range without NF", stated=206, dp=0,
         derive=lambda: root(lambda d: dbm(watts(32) * logdist_ratio(d, 2.4e9, 3.5)) - (N2 - 8 + 15), 1, 1e4)),
    # D1-03
    dict(name="D1-03 wavelength", stated=0.0167, dp=4, derive=lambda: C0 / 18e9),
    dict(name="D1-03 4*pi*d/lambda", stated=6.03e6, tol=2e-3, derive=lambda: friis(8000, 18e9) ** -0.5),
    dict(name="D1-03 PL", stated=135.6, dp=1, derive=lambda: -db(friis(8000, 18e9))),
    dict(name="D1-03 Pr", stated=-52.6, dp=1, derive=lambda: PR3),
    dict(name="D1-03 10log10(B)", stated=74.5, dp=1, derive=lambda: db(28e6)),
    dict(name="D1-03 noise floor", stated=-94.5, dp=1, derive=lambda: N3),
    dict(name="D1-03 SNR", stated=41.9, dp=1, derive=lambda: PR3 - N3),
    dict(name="D1-03 margin", stated=19.9, dp=1, derive=lambda: PR3 - N3 - 22),
    dict(name="D1-03 sensitivity", stated=-72.5, dp=1, derive=lambda: N3 + 22),
    # D1-04
    dict(name="D1-04 extra loss", stated=11.8, dp=1, derive=lambda: db(friis(1, 0.9e9) / friis(1, 3.5e9))),
    dict(name="D1-04 frequency ratio", stated=3.889, dp=3, derive=lambda: 3.5 / 0.9),
    dict(name="D1-04 free-space range", stated=514, dp=0, derive=lambda: D4FS),
    dict(name="D1-04 range factor gamma=3.5", stated=0.460, dp=3, derive=lambda: D4LD / 2000),
    dict(name="D1-04 log-distance range", stated=920, dp=0, derive=lambda: D4LD),
    dict(name="D1-04 lambda at 3.5 GHz", stated=0.0857, dp=4, derive=lambda: C0 / 3.5e9),
    dict(name="D1-04 lambda at 900 MHz", stated=0.333, dp=3, derive=lambda: C0 / 0.9e9),
    dict(name="D1-04 check 0.460^3.5", stated=0.066, dp=3, derive=lambda: (D4LD / 2000) ** 3.5),
    # D1-05
    dict(name="D1-05 d0", stated=200.455, dp=3, derive=lambda: D05),
    dict(name="D1-05 d1", stated=200.679, dp=3, derive=lambda: D15),
    dict(name="D1-05 d1-d0", stated=0.2244, dp=4, derive=lambda: D15 - D05),
    dict(name="D1-05 delay ns", stated=0.748, dp=3, derive=lambda: (D15 - D05) / C0 * 1e9),
    dict(name="D1-05 phase difference", stated=9.40, dp=2, derive=lambda: 2 * math.pi * (D15 - D05) / (C0 / 2e9)),
    dict(name="D1-05 phase approximation", stated=9.42, dp=2, derive=lambda: 4 * math.pi * 22.5 / (C0 / 2e9 * 200)),
    dict(name="D1-05 path difference approximation", stated=0.225, dp=3, derive=lambda: 2 * 22.5 / 200),
    # D1-06
    dict(name="D1-06 critical distance", stated=900, dp=0, derive=lambda: DC6),
    dict(name="D1-06 20log10(ht hr)", stated=31.5, dp=1, derive=lambda: db(37.5 ** 2)),
    dict(name="D1-06 40log10(5000)", stated=148.0, dp=1, derive=lambda: db(5000 ** 4)),
    dict(name="D1-06 far-field Pr at 5 km (linear units)", stated=-76.5, dp=1,
         derive=lambda: dbm(watts(40) * (25 * 1.5 / 5000 ** 2) ** 2)),
    dict(name="D1-06 far field within 0.15 dB of the phasor sum at 5 km", stated=0.0, abs=0.15,
         derive=lambda: two_ray_dbm(40, 5000, 25, 1.5, F6) - dbm(watts(40) * (25 * 1.5 / 5000 ** 2) ** 2)),
    dict(name="D1-06 free-space PL at 5 km", stated=111.5, dp=1, derive=lambda: -db(friis(5000, F6))),
    dict(name="D1-06 free-space Pr at 5 km", stated=-71.5, dp=1, derive=lambda: 40 + db(friis(5000, F6))),
    dict(name="D1-06 two-ray deficit", stated=5.0, dp=1,
         derive=lambda: 40 + db(friis(5000, F6)) - dbm(watts(40) * (25 * 1.5 / 5000 ** 2) ** 2)),
    dict(name="D1-06 drop 5 to 10 km (phasor sum)", stated=12.0, dp=1,
         derive=lambda: two_ray_dbm(40, 5000, 25, 1.5, F6) - two_ray_dbm(40, 10000, 25, 1.5, F6)),
    dict(name="D1-06 Pr at 10 km", stated=-88.5, dp=1, derive=lambda: two_ray_dbm(40, 10000, 25, 1.5, F6)),
    dict(name="D1-06 check crossing of the two lines (km)", stated=2.83, dp=2,
         derive=lambda: root(lambda d: db((37.5 / d ** 2) ** 2) - db(friis(d, F6)), 100, 1e5) / 1000),
    # D1-07
    dict(name="D1-07 distance", stated=65.2, dp=1, derive=lambda: D7),
    dict(name="D1-07 reflected length", stated=68.2, dp=1, derive=lambda: math.hypot(D7, 20)),
    dict(name="D1-07 amplitude ratio", stated=-0.956, dp=3, derive=lambda: -D7 / math.hypot(D7, 20)),
    dict(name="D1-07 critical distance", stated=1200, dp=0, derive=lambda: 4 * 100 / (C0 / 9e8)),
    # D1-08
    dict(name="D1-08 critical distance", stated=576, dp=0, derive=lambda: 4 * 12 * 1.5 / (C0 / 2.4e9)),
    dict(name="D1-08 decades 12 m to dc", stated=1.681, dp=3, derive=lambda: math.log10(576 / 12)),
    dict(name="D1-08 fall 12 m to dc", stated=33.6, dp=1, derive=lambda: db((576 / 12) ** 2)),
    dict(name="D1-08 decades dc to 5 km", stated=0.9385, dp=4, derive=lambda: math.log10(5000 / 576)),
    dict(name="D1-08 fall dc to 5 km", stated=37.5, dp=1, derive=lambda: db((5000 / 576) ** 4)),
    dict(name="D1-08 total fall", stated=71.2, dp=1, derive=lambda: db((576 / 12) ** 2 * (5000 / 576) ** 4)),
    dict(name="D1-08 free-space fall", stated=52.4, dp=1, derive=lambda: -db(friis(5000, 2.4e9) / friis(12, 2.4e9))),
    dict(name="D1-08 extra loss", stated=18.8, dp=1,
         derive=lambda: db((576 / 12) ** 2 * (5000 / 576) ** 4) + db(friis(5000, 2.4e9) / friis(12, 2.4e9))),
    dict(name="D1-08 error: decades from ht", stated=2.62, dp=2, derive=lambda: math.log10(5000 / 12)),
    dict(name="D1-08 error: d^4 from ht", stated=105, dp=0, derive=lambda: db((5000 / 12) ** 4)),
    # D1-09
    dict(name="D1-09 sum x*y", stated=184.6, dp=1, derive=lambda: float(np.dot(X9, PL9 - 50))),
    dict(name="D1-09 sum x^2", stated=5.622, dp=3, derive=lambda: float(np.dot(X9, X9))),
    dict(name="D1-09 10*gamma", stated=32.83, dp=2, derive=lambda: TENG9),
    dict(name="D1-09 gamma", stated=3.28, dp=2, derive=lambda: TENG9 / 10),
    *[dict(name=f"D1-09 model at {int(d)} m", stated=v, dp=1, derive=(lambda i=i: 50 + TENG9 * X9[i]))
      for i, (d, v) in enumerate(zip(DIST9[1:], [65.7, 79.6, 92.7, 105.8]), start=1)],
    *[dict(name=f"D1-09 residual at {int(d)} m", stated=v, dp=2, derive=(lambda i=i: RES9[i]))
      for i, (d, v) in enumerate(zip(DIST9[1:], [2.34, -2.65, 3.29, -1.77]), start=1)],
    dict(name="D1-09 sum of squared residuals", stated=26.44, dp=2, derive=lambda: float(np.sum(RES9 ** 2))),
    dict(name="D1-09 sigma", stated=2.30, dp=2, derive=lambda: float(np.sqrt(np.mean(RES9 ** 2)))),
    dict(name="D1-09 PL at 1 km", stated=115.7, dp=1, derive=lambda: 50 + TENG9 * 2),
    dict(name="D1-09 check weighted residuals", stated=0.00, dp=2, derive=lambda: float(np.dot(X9, RES9))),
    # D1-10
    dict(name="D1-10 4*pi*d/lambda", stated=4021, dp=0, derive=lambda: friis(40, 2.4e9) ** -0.5),
    dict(name="D1-10 PL", stated=72.1, dp=1, derive=lambda: -db(friis(40, 2.4e9))),
    dict(name="D1-10 partitions", stated=35.2, dp=1, derive=lambda: 16 + 9 + 3 * 3.4),
    dict(name="D1-10 Pt", stated=32.3, dp=1, derive=lambda: -75 - db(friis(40, 2.4e9)) + 16 + 9 + 3 * 3.4),
    dict(name="D1-10 Pt in W", stated=1.7, dp=1, derive=lambda: watts(-75 - db(friis(40, 2.4e9)) + 16 + 9 + 3 * 3.4)),
    # D1-11
    dict(name="D1-11 26.16 log10 f", stated=77.28, dp=2, derive=lambda: 26.16 * math.log10(900)),
    dict(name="D1-11 13.82 log10 ht", stated=22.14, dp=2, derive=lambda: 13.82 * math.log10(40)),
    dict(name="D1-11 loss at 1 km", stated=124.69, dp=2, derive=lambda: hata_urban(900, 40, 0, 1)),
    dict(name="D1-11 6.55 log10 ht", stated=10.49, dp=2, derive=lambda: 6.55 * math.log10(40)),
    dict(name="D1-11 slope", stated=34.41, dp=2, derive=lambda: hata_urban(900, 40, 0, 10) - hata_urban(900, 40, 0, 1)),
    dict(name="D1-11 slope x log10 3", stated=16.42, dp=2, derive=lambda: hata_urban(900, 40, 0, 3) - hata_urban(900, 40, 0, 1)),
    dict(name="D1-11 PL at 3 km", stated=141.1, dp=1, derive=lambda: hata_urban(900, 40, 0, 3)),
    dict(name="D1-11 gamma", stated=3.44, dp=2, derive=lambda: (hata_urban(900, 40, 0, 10) - hata_urban(900, 40, 0, 1)) / 10),
    dict(name="D1-11 log10 dmax", stated=0.7355, dp=4, derive=lambda: math.log10(D11)),
    dict(name="D1-11 dmax km", stated=5.44, dp=2, derive=lambda: D11),
    dict(name="D1-11 error: d in metres", stated=103, dp=0, derive=lambda: hata_urban(900, 40, 0, 3000) - hata_urban(900, 40, 0, 3)),
    # D1-12
    dict(name="D1-12 PL(1 m)", stated=46.4, dp=1, derive=lambda: -db(friis(1, 5e9))),
    dict(name="D1-12 30 log10 25", stated=41.9, dp=1, derive=lambda: db(25 ** 3)),
    dict(name="D1-12 PL(25 m)", stated=88.4, dp=1, derive=lambda: -db(logdist_ratio(25, 5e9, 3))),
    dict(name="D1-12 PL(25 m) one floor up", stated=103.4, dp=1, derive=lambda: -db(logdist_ratio(25, 5e9, 3)) + 15),
    dict(name="D1-12 largest loss", stated=103, dp=0, derive=lambda: 17 + 4 + 82),
    dict(name="D1-12 log10 dmax", stated=1.386, dp=3, derive=lambda: math.log10(D12)),
    dict(name="D1-12 dmax", stated=24.3, dp=1, derive=lambda: D12),
    # D1-13
    dict(name="D1-13 Q(1) (Monte Carlo)", stated=0.159, abs=2e-3, derive=lambda: mc_tail(1.0)),
    dict(name="D1-13 Qinv(0.01)", stated=2.326, dp=3, derive=lambda: qinv(0.01)),
    dict(name="D1-13 margin sigma=5", stated=11.63, dp=2, derive=lambda: 5 * qinv(0.01)),
    dict(name="D1-13 mean sigma=5", stated=-83.4, dp=1, derive=lambda: -95 + 5 * qinv(0.01)),
    dict(name="D1-13 margin sigma=10", stated=23.26, dp=2, derive=lambda: 10 * qinv(0.01)),
    dict(name="D1-13 mean sigma=10", stated=-71.7, dp=1, derive=lambda: -95 + 10 * qinv(0.01)),
    dict(name="D1-13 check Q(2.326)", stated=0.0100, dp=4, derive=lambda: norm.sf(5 * qinv(0.01) / 5)),
    dict(name="D1-13 error: two-sided 1% point", stated=2.58, dp=2, derive=lambda: qinv(0.005)),
    # D1-14
    dict(name="D1-14 sensitivity", stated=-93, dp=0, derive=lambda: -103 + 10),
    dict(name="D1-14 Qinv(0.05)", stated=1.6449, dp=4, derive=lambda: qinv(0.05)),
    dict(name="D1-14 margin", stated=11.51, dp=2, derive=lambda: M14),
    dict(name="D1-14 edge mean", stated=-81.49, dp=2, derive=lambda: -93 + M14),
    dict(name="D1-14 largest PL", stated=125.49, dp=2, derive=lambda: 36 + 8 + 93 - M14),
    dict(name="D1-14 wavelength", stated=0.1429, dp=4, derive=lambda: C0 / F14),
    dict(name="D1-14 PL(100 m)", stated=78.89, dp=2, derive=lambda: -db(friis(100, F14))),
    dict(name="D1-14 PL above reference", stated=46.60, dp=2, derive=lambda: 44 + 93 - M14 + db(friis(100, F14))),
    dict(name="D1-14 log10(R/100)", stated=1.2944, dp=4, derive=lambda: math.log10(R14 / 100)),
    dict(name="D1-14 radius", stated=1970, dp=0, derive=lambda: R14),
    dict(name="D1-14 check 36 log10 19.70", stated=46.60, dp=2, derive=lambda: db(19.70 ** 3.6)),
    dict(name="D1-14 check edge mean", stated=-81.49, dp=2, derive=lambda: pr14(R14)),
    dict(name="D1-14 check z", stated=1.645, dp=3, derive=lambda: (pr14(R14) + 93) / 7),
    dict(name="D1-14 check edge outage (Monte Carlo)", stated=0.050, abs=2e-3, derive=lambda: mc_tail((pr14(R14) + 93) / 7)),
    dict(name="D1-14 error: radius with no margin", stated=4.1, dp=1, derive=lambda: R14_NOMARGIN / 1000),
    # D1-15
    dict(name="D1-15 Q(0.5)", stated=0.309, dp=3, derive=lambda: norm.sf(0.5)),
    dict(name="D1-15 35 log10 2", stated=10.54, dp=2, derive=lambda: db(2 ** 3.5)),
    dict(name="D1-15 margin at R/2", stated=14.54, dp=2, derive=lambda: 4 + db(2 ** 3.5)),
    dict(name="D1-15 outage at R/2", stated=0.035, dp=3, derive=lambda: norm.sf((4 + db(2 ** 3.5)) / 8)),
    dict(name="D1-15 Qinv(0.05)", stated=1.645, dp=3, derive=lambda: qinv(0.05)),
    dict(name="D1-15 margin for 5%", stated=13.16, dp=2, derive=lambda: 8 * qinv(0.05)),
    dict(name="D1-15 power increase", stated=9.16, dp=2, derive=lambda: 8 * qinv(0.05) - 4),
    dict(name="D1-15 error: gain at R/2", stated=10.5, dp=1, derive=lambda: db(2 ** 3.5)),
    # D1-16
    dict(name="D1-16 36 log10 20", stated=46.84, dp=2, derive=lambda: db(20 ** 3.6)),
    dict(name="D1-16 PL at 2 km", stated=126.84, dp=2, derive=lambda: 80 + db(20 ** 3.6)),
    dict(name="D1-16 mean Pr", stated=-81.84, dp=2, derive=lambda: PR16),
    dict(name="D1-16 margin", stated=18.16, dp=2, derive=lambda: PR16 + 100),
    dict(name="D1-16 outage", stated=0.0116, dp=4, derive=lambda: norm.sf((PR16 + 100) / 8)),
    dict(name="D1-16 largest sigma", stated=14.17, dp=2, derive=lambda: root(lambda s: norm.sf((PR16 + 100) / s) - 0.1, 1, 100)),
    dict(name="D1-16 check outage at 14.17 dB", stated=0.100, dp=3, derive=lambda: norm.sf(18.16 / 14.17)),
    dict(name="D1-16 error: coverage read as outage", stated=0.988, dp=3, derive=lambda: norm.cdf((PR16 + 100) / 8)),
    # D1-17
    dict(name="D1-17 32 log10 150", stated=69.63, dp=2, derive=lambda: db(150 ** 3.2)),
    dict(name="D1-17 edge mean", stated=-94.63, dp=2, derive=lambda: PR17),
    dict(name="D1-17 a", stated=-0.073, dp=3, derive=lambda: A17),
    dict(name="D1-17 b", stated=2.78, dp=2, derive=lambda: B17),
    dict(name="D1-17 (2-2ab)/b^2", stated=0.311, dp=3, derive=lambda: (2 - 2 * A17 * B17) / B17 ** 2),
    dict(name="D1-17 (2-ab)/b", stated=0.793, dp=3, derive=lambda: (2 - A17 * B17) / B17),
    dict(name="D1-17 Q(-0.073)", stated=0.529, dp=3, derive=lambda: norm.sf(A17)),
    dict(name="D1-17 exp term", stated=1.365, dp=3, derive=lambda: math.exp((2 - 2 * A17 * B17) / B17 ** 2)),
    dict(name="D1-17 Q(0.793)", stated=0.214, dp=3, derive=lambda: norm.sf((2 - A17 * B17) / B17)),
    dict(name="D1-17 C (area integral)", stated=0.821, dp=3, derive=lambda: coverage(A17, B17)),
    dict(name="D1-17 C (Monte Carlo users)", stated=0.821, abs=2e-3, derive=lambda: coverage_mc(A17, B17)),
    dict(name="D1-17 edge coverage", stated=0.529, dp=3, derive=lambda: norm.sf(A17)),
    dict(name="D1-17 check exp(2/b^2)", stated=1.295, dp=3, derive=lambda: math.exp(2 / B17 ** 2)),
    dict(name="D1-17 check Q(2/b)", stated=0.236, dp=3, derive=lambda: norm.sf(2 / B17)),
    dict(name="D1-17 check C with a=0", stated=0.806, dp=3, derive=lambda: coverage(0, B17)),
    # D1-18
    dict(name="D1-18 b", stated=2.17, dp=2, derive=lambda: 10 * 5 * LOGE / 10),
    dict(name="D1-18 edge coverage", stated=0.933, dp=3, derive=lambda: norm.cdf(1.5)),
    dict(name="D1-18 b^2", stated=4.715, dp=3, derive=lambda: (5 * LOGE) ** 2),
    dict(name="D1-18 (2-2ab)/b^2", stated=1.806, dp=3, derive=lambda: (2 + 3 * 5 * LOGE) / (5 * LOGE) ** 2),
    dict(name="D1-18 (2-ab)/b", stated=2.42, dp=2, derive=lambda: (2 + 1.5 * 5 * LOGE) / (5 * LOGE)),
    dict(name="D1-18 exp term", stated=6.08, dp=2, derive=lambda: math.exp((2 + 3 * 5 * LOGE) / (5 * LOGE) ** 2)),
    dict(name="D1-18 Q(2.42)", stated=0.00776, tol=5e-3, derive=lambda: norm.sf(2.42)),
    dict(name="D1-18 C (area integral)", stated=0.980, dp=3, derive=lambda: coverage(-1.5, 5 * LOGE)),
    # D1-19
    dict(name="D1-19 best b", stated=3.909, dp=3, derive=lambda: B19[(4.5, 5)]),
    dict(name="D1-19 best b^2", stated=15.28, dp=2, derive=lambda: B19[(4.5, 5)] ** 2),
    dict(name="D1-19 best 2/b", stated=0.5117, dp=4, derive=lambda: 2 / B19[(4.5, 5)]),
    dict(name="D1-19 best exp term", stated=1.14, dp=3, derive=lambda: math.exp(2 / B19[(4.5, 5)] ** 2)),
    dict(name="D1-19 best Q(2/b)", stated=0.3044, dp=4, derive=lambda: norm.sf(2 / B19[(4.5, 5)])),
    dict(name="D1-19 best C (area integral)", stated=0.847, dp=3, derive=lambda: coverage(0, B19[(4.5, 5)])),
    dict(name="D1-19 best C (Monte Carlo users)", stated=0.847, abs=2e-3, derive=lambda: coverage_mc(0, B19[(4.5, 5)])),
    dict(name="D1-19 worst b", stated=1.086, dp=3, derive=lambda: B19[(2.5, 10)]),
    dict(name="D1-19 worst b^2", stated=1.179, dp=3, derive=lambda: B19[(2.5, 10)] ** 2),
    dict(name="D1-19 worst 2/b", stated=1.8421, dp=4, derive=lambda: 2 / B19[(2.5, 10)]),
    dict(name="D1-19 worst exp term", stated=5.455, dp=3, derive=lambda: math.exp(2 / B19[(2.5, 10)] ** 2)),
    dict(name="D1-19 worst Q(2/b)", stated=0.03273, dp=5, derive=lambda: norm.sf(2 / B19[(2.5, 10)])),
    dict(name="D1-19 worst C (area integral)", stated=0.679, dp=3, derive=lambda: coverage(0, B19[(2.5, 10)])),
    dict(name="D1-19 worst C (Monte Carlo users)", stated=0.679, abs=2e-3, derive=lambda: coverage_mc(0, B19[(2.5, 10)])),
    dict(name="D1-19 middle b", stated=2.027, dp=3, derive=lambda: B19[(3.5, 7.5)]),
    dict(name="D1-19 middle b^2", stated=4.108, dp=3, derive=lambda: B19[(3.5, 7.5)] ** 2),
    dict(name="D1-19 middle 2/b", stated=0.9868, dp=4, derive=lambda: 2 / B19[(3.5, 7.5)]),
    dict(name="D1-19 middle exp term", stated=1.627, dp=3, derive=lambda: math.exp(2 / B19[(3.5, 7.5)] ** 2)),
    dict(name="D1-19 middle Q(2/b)", stated=0.1619, dp=4, derive=lambda: norm.sf(2 / B19[(3.5, 7.5)])),
    dict(name="D1-19 middle C (area integral)", stated=0.763, dp=3, derive=lambda: coverage(0, B19[(3.5, 7.5)])),
    dict(name="D1-19 middle C (Monte Carlo users)", stated=0.763, abs=2e-3, derive=lambda: coverage_mc(0, B19[(3.5, 7.5)])),
    # D1-20
    dict(name="D1-20 b", stated=2.48, dp=2, derive=lambda: B20),
    dict(name="D1-20 a for 5 dB", stated=-0.714, dp=3, derive=lambda: -5 / 7),
    dict(name="D1-20 2ab for 5 dB", stated=-3.545, dp=3, derive=lambda: 2 * (-5 / 7) * B20),
    dict(name="D1-20 b^2", stated=6.159, dp=3, derive=lambda: B20 ** 2),
    dict(name="D1-20 (2-2ab)/b^2 for 5 dB", stated=0.900, dp=3, derive=lambda: (2 + 2 * 5 / 7 * B20) / B20 ** 2),
    dict(name="D1-20 ab for 5 dB", stated=-1.773, dp=3, derive=lambda: (-5 / 7) * B20),
    dict(name="D1-20 (2-ab)/b for 5 dB", stated=1.5202, dp=4, derive=lambda: (2 + 5 / 7 * B20) / B20),
    dict(name="D1-20 Q(-0.714)", stated=0.762, dp=3, derive=lambda: norm.sf(-5 / 7)),
    dict(name="D1-20 exp(0.900)", stated=2.461, dp=3, derive=lambda: math.exp((2 + 2 * 5 / 7 * B20) / B20 ** 2)),
    dict(name="D1-20 Q(1.52)", stated=0.0642, dp=4, derive=lambda: norm.sf((2 + 5 / 7 * B20) / B20)),
    dict(name="D1-20 C for 5 dB (area integral)", stated=0.921, dp=3, derive=lambda: coverage(-5 / 7, B20)),
    dict(name="D1-20 2ab for 7 dB", stated=-4.963, dp=3, derive=lambda: -2 * B20),
    dict(name="D1-20 (2-2ab)/b^2 for 7 dB", stated=1.131, dp=3, derive=lambda: (2 + 2 * B20) / B20 ** 2),
    dict(name="D1-20 (2-ab)/b for 7 dB", stated=1.806, dp=3, derive=lambda: (2 + B20) / B20),
    dict(name="D1-20 exp(1.131)", stated=3.098, dp=3, derive=lambda: math.exp((2 + 2 * B20) / B20 ** 2)),
    dict(name="D1-20 Q(1.81)", stated=0.0355, dp=4, derive=lambda: norm.sf((2 + B20) / B20)),
    dict(name="D1-20 C for 7 dB (Monte Carlo users)", stated=0.951, dp=3, derive=lambda: coverage_mc(-1, B20)),
    dict(name="D1-20 edge coverage for 7 dB", stated=0.841, dp=3, derive=lambda: norm.cdf(1)),
    dict(name="D1-20 error: edge margin for 95%", stated=11.5, dp=1, derive=lambda: 7 * qinv(0.05)),
    dict(name="D1-20 error: extra power", stated=4.5, dp=1, derive=lambda: 7 * qinv(0.05) - 7),
    # derived intermediates the solutions print along the way
    dict(name="D1-01 4*pi*20", stated=251.3, dp=1, derive=lambda: 4 * math.pi * 20),
    dict(name="D1-01 check Pr in W", stated=3.2e-10, tol=0.016, derive=lambda: 7.5e-3 * friis(20, F1)),
    dict(name="D1-02 35 log10 121", stated=72.9, dp=1, derive=lambda: db(121 ** 3.5)),
    dict(name="D1-05 approximation error percent", stated=0.3, dp=1,
         derive=lambda: 100 * (4 * math.pi * 22.5 / (C0 / 2e9 * 200) / (2 * math.pi * (D15 - D05) / (C0 / 2e9)) - 1)),
    dict(name="D1-07 distance, unrounded", stated=65.17, dp=2, derive=lambda: D7),
    dict(name="D1-07 reflected length, unrounded", stated=68.17, dp=2, derive=lambda: math.hypot(D7, 20)),
    dict(name="D1-07 6d", stated=391, dp=0, derive=lambda: 6 * D7),
    *[dict(name=f"D1-09 x at {int(d)} m", stated=v, dp=3, derive=(lambda d=d: math.log10(d / 10)))
      for d, v in zip(DIST9[1:], [0.477, 0.903, 1.301, 1.699])],
    dict(name="D1-12 reference plus floor", stated=61.4, dp=1, derive=lambda: -db(friis(1, 5e9)) + 15),
    dict(name="D1-12 excess at 25 m", stated=0.4, dp=1, derive=lambda: -db(logdist_ratio(25, 5e9, 3)) + 15 - 103),
    dict(name="D1-13 power ratio for 11.6 dB", stated=15, dp=0, derive=lambda: 10 ** (5 * qinv(0.01) / 10)),
    dict(name="D1-15 z at R/2", stated=1.817, dp=3, derive=lambda: (4 + db(2 ** 3.5)) / 8),
    dict(name="D1-16 z", stated=2.27, dp=2, derive=lambda: (PR16 + 100) / 8),
    dict(name="D1-17 -ab", stated=0.203, dp=3, derive=lambda: -A17 * B17),
    dict(name="D1-17 -2ab", stated=0.406, dp=3, derive=lambda: -2 * A17 * B17),
    dict(name="D1-17 edge coverage percent", stated=52.9, dp=1, derive=lambda: 100 * norm.sf(A17)),
    dict(name="D1-18 -ab", stated=3.26, dp=2, derive=lambda: 1.5 * 5 * LOGE),
    dict(name="D1-18 -2ab", stated=6.51, dp=2, derive=lambda: 3 * 5 * LOGE),
    # given data combined once, wavelengths and other small derived values
    dict(name="D1-01 mantissa of Pr/Pt", stated=4.24, dp=2, derive=lambda: friis(20, F1) * 1e8),
    dict(name="D1-01 10^0.873", stated=7.5, dp=1, derive=lambda: watts(PT1_20) * 1e3),
    dict(name="D1-02 wavelength", stated=0.125, dp=3, derive=lambda: C0 / 2.4e9),
    dict(name="D1-02 error: noise floor without NF", stated=-104, dp=0, derive=lambda: N2 - 8),
    dict(name="D1-03 mantissa of 4*pi*d/lambda", stated=6.03, dp=2, derive=lambda: friis(8000, 18e9) ** -0.5 / 1e6),
    dict(name="D1-05 wavelength", stated=0.15, dp=2, derive=lambda: C0 / 2e9),
    dict(name="D1-05 ht-hr", stated=13.5, dp=1, derive=lambda: 15 - 1.5),
    dict(name="D1-05 ht+hr", stated=16.5, dp=1, derive=lambda: 15 + 1.5),
    dict(name="D1-06 wavelength", stated=0.1667, dp=4, derive=lambda: C0 / F6),
    dict(name="D1-06 ht*hr", stated=37.5, dp=1, derive=lambda: 25 * 1.5),
    dict(name="D1-07 wavelength", stated=0.333, dp=3, derive=lambda: C0 / 9e8),
    dict(name="D1-08 wavelength", stated=0.125, dp=3, derive=lambda: C0 / 2.4e9),
    *[dict(name=f"D1-09 y at {int(d)} m", stated=v, dp=0, derive=(lambda i=i: PL9[i] - 50))
      for i, (d, v) in enumerate(zip(DIST9[1:], [18, 27, 46, 54]), start=1)],
    dict(name="D1-10 wavelength", stated=0.125, dp=3, derive=lambda: C0 / 2.4e9),
    dict(name="D1-11 PL above 1 km at the edge", stated=25.31, dp=2, derive=lambda: 150 - hata_urban(900, 40, 0, 1)),
    dict(name="D1-12 wavelength", stated=0.06, dp=2, derive=lambda: C0 / 5e9),
    dict(name="D1-14 R/100", stated=19.70, dp=2, derive=lambda: R14 / 100),
    dict(name="D1-15 z at the edge", stated=0.5, dp=1, derive=lambda: 4 / 8),
    dict(name="D1-16 Qinv(0.1)", stated=1.282, dp=3, derive=lambda: qinv(0.10)),
    dict(name="D1-17 error: ln 10", stated=2.30, dp=2, derive=lambda: math.log(10)),
    dict(name="D1-18 a", stated=-1.5, dp=1, derive=lambda: -15 / 10),
    dict(name="D1-19 middle gamma", stated=3.5, dp=1, derive=lambda: (2.5 + 4.5) / 2),
    dict(name="D1-19 middle sigma", stated=7.5, dp=1, derive=lambda: (5 + 10) / 2),
    dict(name="D1-20 Qinv(0.05)", stated=1.645, dp=3, derive=lambda: qinv(0.05)),
    dict(name="D1-08 fall 12 m to dc, unrounded", stated=33.62, dp=2, derive=lambda: db((576 / 12) ** 2)),
    dict(name="D1-08 fall dc to 5 km, unrounded", stated=37.54, dp=2, derive=lambda: db((5000 / 576) ** 4)),
    dict(name="D1-02 error: largest loss without NF", stated=121, dp=0, derive=lambda: 32 - (N2 - 8 + 15)),
    dict(name="D1-10 check Pr", stated=-75.0, dp=1,
         derive=lambda: (-75 - db(friis(40, 2.4e9)) + 16 + 9 + 3 * 3.4) + db(friis(40, 2.4e9)) - (16 + 9 + 3 * 3.4)),
    dict(name="D1-10 Pt in mW over 1000", stated=1.7, dp=1, derive=lambda: watts(-75 - db(friis(40, 2.4e9)) + 35.2)),
    dict(name="D1-10 Pt in dBm over 10", stated=3.23, dp=2, derive=lambda: (-75 - db(friis(40, 2.4e9)) + 35.2) / 10),
    dict(name="D1-11 check PL at dmax", stated=150.0, dp=1, derive=lambda: hata_urban(900, 40, 0, D11)),
    dict(name="D1-01 Pt in dBm over 10", stated=0.873, dp=3, derive=lambda: PT1_20 / 10),
    # sizes printed after a minus sign (a difference with a negative, a square)
    dict(name="D1-02 minus the noise floor", stated=96, dp=0, derive=lambda: -N2),
    dict(name="D1-09 size of the residual at 80 m", stated=2.65, dp=2, derive=lambda: -RES9[2]),
    dict(name="D1-09 size of the residual at 500 m", stated=1.77, dp=2, derive=lambda: -RES9[4]),
    dict(name="D1-14 minus the sensitivity", stated=93, dp=0, derive=lambda: -(-103 + 10)),
    dict(name="D1-17 minus a", stated=0.073, dp=3, derive=lambda: -A17),
    dict(name="D1-17 b^2", stated=7.73, dp=2, derive=lambda: B17 ** 2),
    dict(name="D1-17 minus the edge mean", stated=94.63, dp=2, derive=lambda: -PR17),
    dict(name="D1-20 minus 2ab for 5 dB", stated=3.545, dp=3, derive=lambda: 2 * (5 / 7) * B20),
    dict(name="D1-20 minus ab for 5 dB", stated=1.773, dp=3, derive=lambda: (5 / 7) * B20),
    dict(name="D1-20 minus 2ab for 7 dB", stated=4.963, dp=3, derive=lambda: 2 * B20),
    # whole numbers printed in the working
    dict(name="D1-01 power factor for 20 dB", stated=100, dp=0, derive=lambda: 10 ** (20 / 10)),
    dict(name="D1-02 10 log10 B", stated=70, dp=0, derive=lambda: 10 * math.log10(1e7)),
    dict(name="D1-04 d1 in metres", stated=2000, dp=0, derive=lambda: 2 * 1000),
    dict(name="D1-06 d in metres", stated=5000, dp=0, derive=lambda: 5 * 1000),
    dict(name="D1-07 c tau", stated=3.00, dp=2, derive=lambda: 3e8 * 1e-8),
    dict(name="D1-07 20 squared", stated=400, dp=0, derive=lambda: 20 ** 2),
    dict(name="D1-08 d in metres", stated=5000, dp=0, derive=lambda: 5 * 1000),
    dict(name="D1-09 1 km over 10 m", stated=100, dp=0, derive=lambda: 1000 / 10),
    dict(name="D1-11 d in metres", stated=3000, dp=0, derive=lambda: 3 * 1000),
    dict(name="D1-10 power in mW", stated=1.7e3, tol=0.03, derive=lambda: 10 ** (32.3 / 10)),
    dict(name="D1-03 8 km in metres", stated=8000, dp=0, derive=lambda: 8 * 1000),
    dict(name="D1-07 h squared", stated=100, dp=0, derive=lambda: 10 ** 2),
]


if __name__ == "__main__":
    import verify_drills
    sys.exit(verify_drills.main())
