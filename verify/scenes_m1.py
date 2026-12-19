"""Chapter 1 numbers, each reached from a definition, a linear-units
calculation, a numerical integral or a simulation rather than the dB arithmetic
the slide shows."""

import numpy as np
from scipy import integrate, special, stats

C0 = 3e8                       # speed of light used throughout the chapter
K_B = 1.380649e-23             # Boltzmann constant, J/K
T0 = 290.0                     # standard noise temperature, K


def _db(x):
    """Power ratio to dB."""
    return 10 * np.log10(x)


def _dbm(p_w):
    """Power in W to dBm."""
    return 10 * np.log10(p_w / 1e-3)


def _q(z):
    """Gaussian tail from the complementary error function."""
    return 0.5 * special.erfc(z / np.sqrt(2))


def _fs_gain(d, f):
    """Linear free-space power gain between isotropic antennas, from the
    captured power S*A_r with S = 1/(4 pi d^2) and A_r = lambda^2/(4 pi)."""
    lam = C0 / f
    return (1 / (4 * np.pi * d**2)) * (lam**2 / (4 * np.pi))


def _fspl(d, f):
    """Free-space path loss in dB from the linear gain."""
    return -_db(_fs_gain(d, f))


def _noise_dbm(b, nf=0.0):
    """kTB in dBm, plus a noise figure."""
    return _dbm(K_B * T0 * b) + nf


def _hata(f, ht, hr, d_km, kind="urban"):
    """Hata path loss for a small or medium city, written out term by term."""
    a_hr = (1.1 * np.log10(f) - 0.7) * hr - (1.56 * np.log10(f) - 0.8)
    pl = (69.55 + 26.16 * np.log10(f) - 13.82 * np.log10(ht) - a_hr
          + (44.9 - 6.55 * np.log10(ht)) * np.log10(d_km))
    if kind == "suburban":
        pl -= 2 * np.log10(f / 28) ** 2 + 5.4
    return pl


def _two_ray_db(d, ht=50.0, hr=2.0, f=9e8):
    """Exact two-ray power, R = -1, relative to free space at 1 m."""
    lam = C0 / f
    d0, d1 = np.hypot(d, ht - hr), np.hypot(d, ht + hr)
    field = np.exp(-2j * np.pi * d0 / lam) / d0 - np.exp(-2j * np.pi * d1 / lam) / d1
    return _db(np.abs(field) ** 2)


def _coverage_area(gamma, sigma, margin, n=200000):
    """Share of a disc of radius 1 above P_min, by integrating the
    per-radius probability over the area (midpoint rule in r)."""
    r = (np.arange(n) + 0.5) / n
    mean_above = margin - 10 * gamma * np.log10(r)      # mean power above P_min at radius r
    p = 1 - stats.norm.cdf(-mean_above / sigma)          # P(psi < mean above P_min)
    return float(np.sum(p * 2 * r) / n)


def _coverage_mc(gamma, sigma, margin, n=2_000_000, seed=1):
    """The same share by drawing uniform points in the disc and Gaussian shadowing."""
    rng = np.random.default_rng(seed)
    r = np.sqrt(rng.random(n))
    mean_above = margin - 10 * gamma * np.log10(r)
    return float(np.mean(mean_above + sigma * rng.standard_normal(n) > 0))


def _outage_mc(margin, sigma, n=4_000_000, seed=2):
    """Share of Gaussian draws that fall below P_min."""
    rng = np.random.default_rng(seed)
    return float(np.mean(margin + sigma * rng.standard_normal(n) < 0))


def _radius(pt, gt, gr, pmin, f, d_ref, gamma):
    """Distance where the received power meets P_min, by root search on the
    received-power curve rather than the closed form."""
    from scipy.optimize import brentq
    pl_ref = _fspl(d_ref, f)
    pr = lambda d: pt + gt + gr - (pl_ref + 10 * gamma * np.log10(d / d_ref)) - pmin
    return brentq(pr, d_ref, 1e7)


CHECKS = [
    # 1.2 decibels
    {"name": "m1-db 200 mW in dBm", "stated": 23.0, "derive": lambda: _dbm(0.2), "tol": 2e-3},
    {"name": "m1-db doubling in dB", "stated": 3.01, "derive": lambda: _db(2), "tol": 2e-3},
    {"name": "m1-db 2 W in dBm", "stated": 33.0, "derive": lambda: _dbm(2.0), "tol": 2e-3},
    {"name": "m1-db 1 W in dBm", "stated": 30.0, "derive": lambda: _dbm(1.0), "tol": 1e-9},
    # 1.2 noise
    {"name": "m1-noise-b kT at 290 K (x1e-21 W/Hz)", "stated": 4.00, "derive": lambda: K_B * T0 * 1e21, "tol": 3e-3},
    {"name": "m1-noise-b thermal density dBm/Hz", "stated": -174.0, "derive": lambda: _noise_dbm(1.0), "tol": 1e-3},
    {"name": "m1-noise 20 MHz floor dBm", "stated": -101, "derive": lambda: _noise_dbm(20e6), "tol": 5e-3},
    {"name": "m1-noise 10 log10 B for 20 MHz", "stated": 73.0, "derive": lambda: _db(20e6), "tol": 1e-3},
    {"name": "m1-noise 500x wider channel, extra dB", "stated": 27, "derive": lambda: _noise_dbm(1e8) - _noise_dbm(2e5), "tol": 1e-2},
    {"name": "m1-noise 200 kHz with NF 6 dB", "stated": -115, "derive": lambda: _noise_dbm(2e5, 6), "tol": 5e-3},
    {"name": "m1-noise-b 1 to 10 MHz rise dB", "stated": 10, "derive": lambda: _noise_dbm(1e7) - _noise_dbm(1e6), "tol": 1e-9},
    {"name": "m1-snr SNR dB", "stated": 23, "derive": lambda: _db(10 ** (-7.8) / 10 ** (-10.1)), "tol": 1e-9},
    # 1.2 link budget, in linear units
    {"name": "m1-budget P_r dBm", "stated": -67,
     "derive": lambda: _dbm(0.1 * 10 * 10 ** 0.3 / 1e10), "tol": 1e-3},
    {"name": "m1-budget with 3 dB cable loss", "stated": -70,
     "derive": lambda: _dbm(0.1 / 10 ** 0.3 * 10 * 10 ** 0.3 / 1e10), "tol": 1e-9},
    {"name": "m1-margin margin dB", "stated": 18,
     "derive": lambda: _db((0.1 * 10 * 10 ** 0.3 / 1e10) / 10 ** (-11.5)), "tol": 2e-3},
    {"name": "m1-ex-wifi wavelength m", "stated": 0.125, "derive": lambda: C0 / 2.4e9, "tol": 1e-9},
    {"name": "m1-ex-wifi free-space loss 30 m", "stated": 69.6, "derive": lambda: _fspl(30, 2.4e9), "tol": 1e-3},
    {"name": "m1-ex-wifi total loss", "stated": 76.4, "derive": lambda: _fspl(30, 2.4e9) + 2 * 3.4, "tol": 1e-3},
    {"name": "m1-ex-wifi-b P_r dBm", "stated": -54.4,
     "derive": lambda: _dbm(0.1 * 10 ** 0.2 * _fs_gain(30, 2.4e9) / 10 ** 0.68), "tol": 2e-3},
    {"name": "m1-ex-wifi-b margin dB", "stated": 27.6,
     "derive": lambda: _dbm(0.1 * 10 ** 0.2 * _fs_gain(30, 2.4e9) / 10 ** 0.68) + 82, "tol": 3e-3},
    {"name": "m1-ex-wifi-b no walls P_r dBm", "stated": -47.6,
     "derive": lambda: _dbm(0.1 * 10 ** 0.2 * _fs_gain(30, 2.4e9)), "tol": 2e-3},
    {"name": "m1-ex-wifi-b 2 dBi linear", "stated": 1.585, "derive": lambda: 10 ** 0.2, "tol": 1e-3},
    {"name": "m1-ex-wifi-b linear path gain (x1e-8)", "stated": 2.30,
     "derive": lambda: _fs_gain(30, 2.4e9) / 10 ** 0.68 * 1e8, "tol": 3e-3},
    {"name": "m1-ex-wifi-b P_r mW (x1e-6)", "stated": 3.6,
     "derive": lambda: 100 * 10 ** 0.2 * _fs_gain(30, 2.4e9) / 10 ** 0.68 * 1e6, "tol": 1.5e-2},
    # 1.3 free space and frequency
    {"name": "m1-friis doubling distance dB", "stated": 6.02, "derive": lambda: _fspl(2, 1e9) - _fspl(1, 1e9), "tol": 1e-3},
    {"name": "m1-friis decade adds dB", "stated": 20, "derive": lambda: _fspl(10, 1e9) - _fspl(1, 1e9), "tol": 1e-9},
    {"name": "m1-freq 28 vs 0.9 GHz dB", "stated": 29.9, "derive": lambda: _fspl(50, 28e9) - _fspl(50, 9e8), "tol": 2e-3},
    {"name": "m1-freq 2 to 20 GHz dB", "stated": 20, "derive": lambda: _fspl(7, 20e9) - _fspl(7, 2e9), "tol": 1e-9},
    {"name": "m1-ex-fspl ratio 4 pi d/lambda (x1e4)", "stated": 1.005,
     "derive": lambda: np.sqrt(1 / _fs_gain(100, 2.4e9)) / 1e4, "tol": 1e-3},
    {"name": "m1-ex-fspl loss at 100 m", "stated": 80.0, "derive": lambda: _fspl(100, 2.4e9), "tol": 1e-3},
    {"name": "m1-ex-fspl 100 m vs 30 m dB", "stated": 10.46, "derive": lambda: _fspl(100, 2.4e9) - _fspl(30, 2.4e9), "tol": 1e-3},
    # 1.3 two rays
    {"name": "m1-tworay critical distance km", "stated": 1.2, "derive": lambda: 4 * 50 * 2 / (C0 / 9e8) / 1e3, "tol": 1e-9},
    {"name": "m1-tworay far slope dB per decade", "stated": 40,
     "derive": lambda: _two_ray_db(1e5) - _two_ray_db(1e6), "tol": 1e-3},
    {"name": "m1-tworay doubling far beyond d_c dB", "stated": 12.0,
     "derive": lambda: _two_ray_db(1e5) - _two_ray_db(2e5), "tol": 5e-3},
    {"name": "m1-tworay-c indoor critical distance m", "stated": 160,
     "derive": lambda: 4 * 3 * 2 / (C0 / 2e9), "tol": 1e-9},
    # 1.3 log-distance and measured models
    {"name": "m1-logdist PL(1 km) gamma 3", "stated": 110, "derive": lambda: 80 + 3 * 10 * np.log10(1000 / 100), "tol": 1e-9},
    {"name": "m1-hata slope dB per decade ht 30 m", "stated": 35.2,
     "derive": lambda: _hata(900, 30, 1.5, 10) - _hata(900, 30, 1.5, 1), "tol": 2e-3},
    {"name": "m1-hata urban loss at 1 km dB", "stated": 126, "derive": lambda: _hata(900, 30, 1.5, 1), "tol": 5e-3},
    {"name": "m1-real-path Hata above free space at 1 km", "stated": 35,
     "derive": lambda: _hata(900, 30, 1.5, 1) - _fspl(1000, 9e8), "tol": 1e-2},
    {"name": "m1-indoor two concrete vs two plasterboard", "stated": 19.2, "derive": lambda: 2 * 13 - 2 * 3.4, "tol": 1e-9},
    {"name": "m1-real-path walls total", "stated": 19.8, "derive": lambda: 3.4 + 3.4 + 13, "tol": 1e-9},
    {"name": "m1-real-path 28 GHz vs 900 MHz", "stated": 29.9, "derive": lambda: _fspl(300, 28e9) - _fspl(300, 9e8), "tol": 2e-3},
    {"name": "m1-real-path roadside critical distance m", "stated": 400,
     "derive": lambda: 4 * 10 * 1.5 / (C0 / 2e9), "tol": 1e-9},
    # 1.3 coverage radius, by root search
    {"name": "m1-ex-radius allowed loss dB", "stated": 135, "derive": lambda: 30 + 10 + 0 + 95, "tol": 1e-9},
    {"name": "m1-ex-radius wavelength m", "stated": 0.333, "derive": lambda: C0 / 9e8, "tol": 2e-3},
    {"name": "m1-ex-radius reference loss 100 m", "stated": 71.5, "derive": lambda: _fspl(100, 9e8), "tol": 1e-3},
    {"name": "m1-ex-radius-b R km", "stated": 6.51,
     "derive": lambda: _radius(30, 10, 0, -95, 9e8, 100, 3.5) / 1e3, "tol": 2e-3},
    {"name": "m1-ex-radius-b exponent of ten", "stated": 1.81,
     "derive": lambda: np.log10(_radius(30, 10, 0, -95, 9e8, 100, 3.5) / 100), "tol": 3e-3},
    {"name": "m1-ex-radius-b with 20 dB per decade, km", "stated": 150,
     "derive": lambda: _radius(30, 10, 0, -95, 9e8, 100, 2.0) / 1e3, "tol": 3e-2},
    # 1.2 and 1.3 galleries
    {"name": "m1-real-budget earbuds 1 m at 2.44 GHz", "stated": 40.2, "derive": lambda: _fspl(1, 2.44e9), "tol": 2e-3},
    {"name": "m1-real-budget 20 MHz with NF 7", "stated": -94, "derive": lambda: _noise_dbm(20e6, 7), "tol": 5e-3},
    {"name": "m1-real-budget geostationary 12 GHz", "stated": 205, "derive": lambda: _fspl(35786e3, 12e9), "tol": 2e-3},
    {"name": "m1-real-budget 5 vs 2.4 GHz", "stated": 6.4, "derive": lambda: _fspl(30, 5e9) - _fspl(30, 2.4e9), "tol": 5e-3},
    # 1.4 shadowing and outage
    {"name": "m1-shadow share within one sigma", "stated": 0.68,
     "derive": lambda: 1 - _outage_mc(8, 8) - _outage_mc(8, 8, seed=9), "tol": 1e-2},
    {"name": "m1-combined 16 % level dBm", "stated": -96,
     "derive": lambda: -90 + 6 * stats.norm.ppf(0.1587), "tol": 2e-3},
    {"name": "m1-outage Q(1)", "stated": 0.159, "derive": lambda: _outage_mc(8, 8), "tol": 5e-3},
    {"name": "m1-outage Q(1.645)", "stated": 0.05,
     "derive": lambda: integrate.quad(lambda y: np.exp(-y * y / 2) / np.sqrt(2 * np.pi), 1.645, np.inf)[0], "tol": 1e-3},
    {"name": "m1-outage Q(2.33)", "stated": 0.01,
     "derive": lambda: integrate.quad(lambda y: np.exp(-y * y / 2) / np.sqrt(2 * np.pi), 2.33, np.inf)[0], "tol": 1.5e-2},
    {"name": "m1-outage-b Q(2)", "stated": 0.0228,
     "derive": lambda: integrate.quad(lambda y: np.exp(-y * y / 2) / np.sqrt(2 * np.pi), 2, np.inf)[0], "tol": 3e-3},
    {"name": "m1-margin-tab z for 90 %", "stated": 1.28, "derive": lambda: stats.norm.isf(0.10), "tol": 3e-3},
    {"name": "m1-margin-tab z for 99 %", "stated": 2.33, "derive": lambda: stats.norm.isf(0.01), "tol": 2e-3},
    {"name": "m1-margin-tab margin 90 % sigma 8", "stated": 10.3, "derive": lambda: 8 * stats.norm.isf(0.10), "tol": 5e-3},
    {"name": "m1-margin-tab margin 95 % sigma 8", "stated": 13.2, "derive": lambda: 8 * stats.norm.isf(0.05), "tol": 5e-3},
    {"name": "m1-margin-tab margin 99 % sigma 8", "stated": 18.6, "derive": lambda: 8 * stats.norm.isf(0.01), "tol": 3e-3},
    {"name": "m1-margin-tab 90 to 95 % cost dB", "stated": 2.9,
     "derive": lambda: 8 * (stats.norm.isf(0.05) - stats.norm.isf(0.10)), "tol": 1.5e-2},
    {"name": "m1-margin-tab 95 to 99 % cost dB", "stated": 5.5,
     "derive": lambda: 8 * (stats.norm.isf(0.01) - stats.norm.isf(0.05)), "tol": 1e-2},
    {"name": "m1-margin-tab sigma 6 at 95 %", "stated": 9.87, "derive": lambda: 6 * stats.norm.isf(0.05), "tol": 1e-3},
    {"name": "m1-ex-edge reliability", "stated": 0.841, "derive": lambda: 1 - _outage_mc(8, 8, seed=5), "tol": 2e-3},
    {"name": "m1-ex-edge one-sigma share", "stated": 0.683,
     "derive": lambda: special.erf(1 / np.sqrt(2)), "tol": 1e-3},
    {"name": "m1-ex-power required mean dBm", "stated": -85.1, "derive": lambda: -95 + 6 * stats.norm.isf(0.05), "tol": 1e-3},
    {"name": "m1-ex-power-b transmit power dBm", "stated": 29.9,
     "derive": lambda: -95 + 6 * stats.norm.isf(0.05) + 125 - 10, "tol": 3e-3},
    {"name": "m1-ex-power-b about 1 W", "stated": 1.0,
     "derive": lambda: 10 ** ((-95 + 6 * stats.norm.isf(0.05) + 115) / 10) / 1e3, "tol": 3e-2},
    {"name": "m1-ex-power-b margin of 6 dB gives", "stated": 0.84, "derive": lambda: 1 - _q(1.0), "tol": 2e-3},
    {"name": "m1-real-shadow 99 % margin sigma 8", "stated": 18.6, "derive": lambda: 8 * stats.norm.isf(0.01), "tol": 3e-3},
    # 1.4 coverage, by integrating over the cell and by simulation
    {"name": "m1-cover C for a=0, gamma 4, sigma 8", "stated": 0.77, "derive": lambda: _coverage_area(4, 8, 0), "tol": 5e-3},
    {"name": "m1-ex-cover b", "stated": 1.90, "derive": lambda: 10 * 3.5 * np.log10(np.e) / 8, "tol": 1e-3},
    {"name": "m1-ex-cover exponential factor", "stated": 4.99,
     "derive": lambda: np.exp((2 + 2 * 10 * 3.5 * np.log10(np.e) / 8) / (10 * 3.5 * np.log10(np.e) / 8) ** 2), "tol": 3e-3},
    {"name": "m1-ex-cover Q term", "stated": 0.0201,
     "derive": lambda: _q((2 + 10 * 3.5 * np.log10(np.e) / 8) / (10 * 3.5 * np.log10(np.e) / 8)), "tol": 1e-2},
    {"name": "m1-ex-cover C by area integral", "stated": 0.941, "derive": lambda: _coverage_area(3.5, 8, 8), "tol": 2e-3},
    {"name": "m1-ex-cover C by simulation", "stated": 0.941, "derive": lambda: _coverage_mc(3.5, 8, 8), "tol": 2e-3},
    {"name": "m1-real-shadow C with 8 dB margin", "stated": 0.94, "derive": lambda: _coverage_area(3.5, 8, 8), "tol": 2e-3},
    # 1.5 quick check and summary
    {"name": "m1-quick 100 mW in dBm", "stated": 20, "derive": lambda: _dbm(0.1), "tol": 1e-9},
    {"name": "m1-quick 1 MHz floor dBm", "stated": -114, "derive": lambda: _noise_dbm(1e6), "tol": 2e-3},
    {"name": "m1-quick tripling distance dB", "stated": 9.54, "derive": lambda: _fspl(3, 1e9) - _fspl(1, 1e9), "tol": 1e-3},
    {"name": "m1-quick Q(2.33)", "stated": 0.0099,
     "derive": lambda: integrate.quad(lambda y: np.exp(-y * y / 2) / np.sqrt(2 * np.pi), 2.33, np.inf)[0], "tol": 1e-2},
    {"name": "m1-chain Q(2)", "stated": 0.023,
     "derive": lambda: integrate.quad(lambda y: np.exp(-y * y / 2) / np.sqrt(2 * np.pi), 2, np.inf)[0], "tol": 2.2e-2},
    # laboratories at their default settings
    {"name": "m1-lab-budget P_r default dBm", "stated": -67.0, "derive": lambda: _dbm(0.1 * 10 * 10 ** 0.3 / 1e10), "tol": 1e-3},
    {"name": "m1-lab-budget N default dBm", "stated": -94.0, "derive": lambda: _noise_dbm(20e6, 7), "tol": 5e-4},
    {"name": "m1-lab-budget SNR default dB", "stated": 27.0,
     "derive": lambda: _dbm(0.1 * 10 * 10 ** 0.3 / 1e10) - _noise_dbm(20e6, 7), "tol": 2e-3},
    {"name": "m1-lab-path radius default km", "stated": 6.51,
     "derive": lambda: _radius(30, 10, 0, -95, 9e8, 100, 3.5) / 1e3, "tol": 2e-3},
    {"name": "m1-lab-outage edge outage default", "stated": 0.159, "derive": lambda: _outage_mc(8, 8, seed=11), "tol": 5e-3},
    {"name": "m1-lab-outage coverage default", "stated": 0.941, "derive": lambda: _coverage_mc(3.5, 8, 8, seed=4), "tol": 2e-3},
    {"name": "m1-lab-outage coverage M 3 sigma 13 gamma 2 ", "stated": 0.70249, "derive": lambda: _coverage_area(2, 13, 3), "tol": 1e-5},
    {"name": "m1-lab-path radius 700 MHz 46 dBm gamma 2, km", "stated": 1210.08,
     "derive": lambda: _radius(46, 10, 0, -95, 7e8, 100, 2.0) / 1e3, "tol": 1e-5},
    {"name": "m1-ex-power-b check Q(9.9/6)", "stated": 0.05, "derive": lambda: _q(9.9 / 6), "tol": 1.5e-2},
]
