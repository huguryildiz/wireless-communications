"""Chapter 3 numbers, each reached from a definition, a numerical integral, a
distribution function from scipy or a simulation, rather than the formula the
scene prints. Tolerances follow the printed precision."""

import numpy as np
from scipy import integrate, optimize, special, stats

C0 = 3e8                                   # speed of light used throughout the chapter
DEFAULT_TOL = 5e-3


def _tol(stated, digits):
    """Half a unit of the last printed digit, relative to the stated number."""
    return 0.5 * 10 ** (-digits) / abs(stated) * 1.0001


def _db(x):
    """Power ratio to dB."""
    return 10 * np.log10(x)


def _lin(x_db):
    """dB to power ratio."""
    return 10 ** (x_db / 10)


# ---- bit error rate in noise, from the Gaussian tail ---------------------------------

def _q(x):
    """Gaussian tail from the survival function of the standard normal."""
    return stats.norm.sf(x)


def _bpsk(g):
    """BPSK or QPSK bit error rate: the noise must exceed half the distance, sqrt(2 g) sigma."""
    return _q(np.sqrt(2 * g))


def _gray16(g):
    """Gray 16-QAM bit error rate by integrating the noise density over the decision
    regions of each 4-PAM level; the two bits of a level are the sign and the inner/outer flag."""
    s = 1 / np.sqrt(0.8 * g)               # noise sigma in units of the half distance d
    total = 0.0
    for x in (-3, -1, 1, 3):
        p_sign = stats.norm.cdf(0, loc=x, scale=s) if x > 0 else stats.norm.sf(0, loc=x, scale=s)
        p_in = stats.norm.cdf(2, x, s) - stats.norm.cdf(-2, x, s)
        p_flag = (1 - p_in) if abs(x) == 1 else p_in
        total += (p_sign + p_flag) / 2
    return total / 4


def _need(f, target):
    """SNR in dB at which f(g) falls to the target, by root finding."""
    return _db(optimize.brentq(lambda g: f(g) - target, 1e-3, 1e8))


# ---- averages over Rayleigh fading: integrate against the exponential density -------

def _ray(f, gb):
    """Average of f(g) with g exponential of mean gb."""
    return integrate.quad(lambda g: f(g) * np.exp(-g / gb) / gb, 0, np.inf, limit=400)[0]


def _ray_bpsk(gb):
    return _ray(_bpsk, gb)


def _ray_16(gb):
    return _ray(_gray16, gb)


def _band_error_share(lo, hi, avg_db=20.0):
    """Share of the average BPSK errors that come from SNR between lo and hi times the mean."""
    g0 = _lin(avg_db)
    part = integrate.quad(lambda x: _bpsk(g0 * x) * np.exp(-x), lo, hi)[0]
    return part / _ray_bpsk(g0)


def _band_time(lo, hi):
    """Share of the time the power lies between lo and hi times the mean (exponential cdf)."""
    return stats.expon.cdf(hi) - stats.expon.cdf(lo)


def _high_snr_ratio():
    """Ratio of the 16-QAM to the QPSK average error rate at a large SNR, numerically."""
    g = 1e6
    return _ray_16(g) / _ray_bpsk(g)


# ---- combining ------------------------------------------------------------------

def _sc_ber(n, gb):
    """Selection: integrate the BPSK rate against the density of the largest of n exponentials."""
    return integrate.quad(
        lambda g: _bpsk(g) * n * (1 - np.exp(-g / gb)) ** (n - 1) * np.exp(-g / gb) / gb,
        0, np.inf, limit=400)[0]


def _mrc_ber(n, gb):
    """MRC: the sum of n exponentials is gamma distributed with shape n."""
    return integrate.quad(lambda g: _bpsk(g) * stats.gamma.pdf(g, n, scale=gb), 0, np.inf, limit=400)[0]


def _egc_ber2(gb):
    """Equal-gain, two branches: the output is (r1 + r2)^2 / 2 with Rayleigh amplitudes."""
    def inner(r1):
        f = lambda r2: _bpsk((r1 + r2) ** 2 / 2) * (2 * r2 / gb) * np.exp(-r2 ** 2 / gb)
        return integrate.quad(f, 0, np.inf, limit=200)[0] * (2 * r1 / gb) * np.exp(-r1 ** 2 / gb)
    return integrate.quad(inner, 0, np.inf, limit=200)[0]


def _need_mrc(n, target):
    return _need(lambda g: _mrc_ber(n, g), target)


def _need_sc(n, target):
    return _need(lambda g: _sc_ber(n, g), target)


def _need_egc2(target):
    return _need(_egc_ber2, target)


def _sc_gain(n):
    """Mean of the largest of n unit exponentials: the integral of its survival function."""
    return integrate.quad(lambda x: 1 - (1 - np.exp(-x)) ** n, 0, np.inf)[0]


def _egc_gain_mc(n, samples=4_000_000, seed=11):
    """Mean of (sum of amplitudes)^2 / n over unit-mean exponential powers, by simulation."""
    g = np.random.default_rng(seed)
    p = g.exponential(size=(samples, n))
    return np.mean(np.sqrt(p).sum(axis=1) ** 2 / n)


def _outage_mrc(n, x):
    """P(sum of n unit exponentials < x) from the gamma distribution function."""
    return stats.gamma.cdf(x, n)


def _outage_sc(n, x):
    """P(all n branches below x), by the exponential distribution function."""
    return stats.expon.cdf(x) ** n


def _db_gap_out(gap_db):
    """Outage of one Rayleigh branch whose mean is gap_db above the threshold."""
    return stats.expon.cdf(_lin(-gap_db))


def _slope_per_decade(n):
    """High-SNR decades of MRC error rate lost per 10 dB, from two integrals (diversity order)."""
    return np.log10(_mrc_ber(n, 1e4) / _mrc_ber(n, 1e5))


# ---- geometry and Doppler ------------------------------------------------------------

def _first_zero_j0():
    return optimize.brentq(special.j0, 2, 3)


def _fd(v_kmh, f):
    return v_kmh / 3.6 / (C0 / f)


# ---- laboratory defaults ----------------------------------------------------------

def _lab_be_penalty():
    """Rayleigh minus AWGN need for QPSK at 1e-3."""
    return _need(_ray_bpsk, 1e-3) - _need(_bpsk, 1e-3)


CHECKS = [
    # ---- 3.1 constellations and SNR -------------------------------------------------------
    dict(name="m3 QPSK axis value 1/sqrt2", stated=0.7071, derive=lambda: 1 / np.sqrt(2), tol=1e-4),
    dict(name="m3 16-QAM neighbour distance 2/sqrt10", stated=0.63, derive=lambda: 2 / np.sqrt(10), tol=_tol(0.63, 2)),
    dict(name="m3 QPSK neighbour distance sqrt2", stated=1.41, derive=lambda: np.sqrt(2), tol=_tol(1.41, 2)),
    dict(name="m3 16-QAM energy per symbol over d^2", stated=10.0,
         derive=lambda: np.mean([x ** 2 + y ** 2 for x in (-3, -1, 1, 3) for y in (-3, -1, 1, 3)]), tol=1e-9),
    dict(name="m3 16-QAM Eb over d^2", stated=2.5,
         derive=lambda: np.mean([x ** 2 + y ** 2 for x in (-3, -1, 1, 3) for y in (-3, -1, 1, 3)]) / 4, tol=1e-9),
    dict(name="m3 16-QAM a at 10 dB, a^2/gb = 0.8", stated=2.83, derive=lambda: np.sqrt(0.8 * 10), tol=_tol(2.83, 2)),
    dict(name="m3 noise sigma BPSK at 8 dB, Es=1", stated=0.28, derive=lambda: np.sqrt(1 / (2 * 1 * _lin(8))), tol=_tol(0.28, 2)),
    dict(name="m3 noise sigma QPSK at 8 dB, Es=1", stated=0.20, derive=lambda: np.sqrt(1 / (2 * 2 * _lin(8))), tol=_tol(0.20, 2)),
    dict(name="m3 noise sigma 16-QAM at 8 dB, Es=1", stated=0.14, derive=lambda: np.sqrt(1 / (2 * 4 * _lin(8))), tol=_tol(0.14, 2)),
    dict(name="m3 Es/N0 shift QPSK (dB)", stated=3.01, derive=lambda: _db(2), tol=_tol(3.01, 2)),
    dict(name="m3 Es/N0 shift 16-QAM (dB)", stated=6.02, derive=lambda: _db(4), tol=_tol(6.02, 2)),
    dict(name="m3 arctan 2 (degrees)", stated=63.4, derive=lambda: np.degrees(np.arctan(2)), tol=_tol(63.4, 1)),
    # ---- 3.1 bit error rate in noise ---------------------------------------------------
    dict(name="m3 Q inverse at 1e-3", stated=3.090, derive=lambda: stats.norm.isf(1e-3), tol=_tol(3.090, 3)),
    dict(name="m3 gamma_b from Q inverse (linear)", stated=4.775, derive=lambda: stats.norm.isf(1e-3) ** 2 / 2, tol=_tol(4.775, 3)),
    dict(name="m3 BPSK needs at 1e-3 in noise (dB)", stated=6.79, derive=lambda: _need(_bpsk, 1e-3), tol=_tol(6.79, 2)),
    dict(name="m3 BPSK needs at 1e-5 in noise (dB)", stated=9.6, derive=lambda: _need(_bpsk, 1e-5), tol=_tol(9.6, 1)),
    dict(name="m3 16-QAM needs at 1e-3 in noise (dB)", stated=10.52, derive=lambda: _need(_gray16, 1e-3), tol=_tol(10.52, 2)),
    dict(name="m3 16-QAM Q(a) at 1e-3 times 3/4", stated=1.33e-3, derive=lambda: 1e-3 / 0.75, tol=_tol(1.33e-3, 5)),
    dict(name="m3 16-QAM a at 1e-3", stated=3.004, derive=lambda: stats.norm.isf(1e-3 / 0.75), tol=_tol(3.004, 3) * 2),
    dict(name="m3 16-QAM gamma_b from a (linear)", stated=11.28, derive=lambda: stats.norm.isf(1e-3 / 0.75) ** 2 / 0.8, tol=_tol(11.28, 2) * 3),
    dict(name="m3 16-QAM penalty over QPSK in noise (dB)", stated=3.7, derive=lambda: _need(_gray16, 1e-3) - _need(_bpsk, 1e-3), tol=_tol(3.7, 1)),
    dict(name="m3 16-QAM penalty over QPSK in noise, table (dB)", stated=3.73, derive=lambda: _need(_gray16, 1e-3) - _need(_bpsk, 1e-3), tol=_tol(3.73, 2)),
    dict(name="m3 BER BPSK at 8 dB in noise", stated=1.9e-4, derive=lambda: _bpsk(_lin(8)), tol=_tol(1.9e-4, 5) * 2),
    dict(name="m3 BER 16-QAM at 8 dB in noise", stated=9.2e-3, derive=lambda: _gray16(_lin(8)), tol=_tol(9.2e-3, 4) * 1.1),
    dict(name="m3 ratio of the two at 8 dB", stated=48.0, derive=lambda: _gray16(_lin(8)) / _bpsk(_lin(8)), tol=1e-2),
    dict(name="m3 BER at 7 dB in noise", stated=7.7e-4, derive=lambda: _bpsk(_lin(7)), tol=_tol(7.7e-4, 5) * 1.2),
    dict(name="m3 7 dB: 2 gamma_b", stated=10.02, derive=lambda: 2 * _lin(7), tol=_tol(10.02, 2)),
    dict(name="m3 7 dB: Q argument", stated=3.166, derive=lambda: np.sqrt(2 * _lin(7)), tol=_tol(3.166, 3)),
    dict(name="m3 QPSK symbol error at 7 dB", stated=1.5e-3, derive=lambda: 1 - (1 - _bpsk(_lin(7))) ** 2, tol=3e-2),
    dict(name="m3 8 dB: 2 gamma_b", stated=12.6, derive=lambda: 2 * _lin(8), tol=_tol(12.6, 1)),
    dict(name="m3 8 dB: Q argument", stated=3.55, derive=lambda: np.sqrt(2 * _lin(8)), tol=_tol(3.55, 2)),
    dict(name="m3 gamma_b at 8 dB", stated=6.31, derive=lambda: _lin(8), tol=_tol(6.31, 2)),
    dict(name="m3 BPSK at 10 dB in noise", stated=3.9e-6, derive=lambda: _bpsk(10), tol=_tol(3.9e-6, 7) * 1.5),
    dict(name="m3 BPSK at 5 dB in noise", stated=6.0e-3, derive=lambda: _bpsk(_lin(5)), tol=_tol(6.0e-3, 4) * 3),
    dict(name="m3 sensor 5 dB loss, ratio of the two", stated=1.5e3, derive=lambda: _bpsk(_lin(5)) / _bpsk(10), tol=3e-2),
    dict(name="m3 1e-3 to 1e-5 costs in noise (dB)", stated=2.8, derive=lambda: _need(_bpsk, 1e-5) - _need(_bpsk, 1e-3), tol=_tol(2.8, 1)),
    # ---- 3.1 fading ---------------------------------------------------------------------------
    dict(name="m3 Rayleigh BPSK needs at 1e-3 (dB)", stated=23.97, derive=lambda: _need(_ray_bpsk, 1e-3), tol=_tol(23.97, 2)),
    dict(name="m3 Rayleigh BPSK needs at 1e-5 (dB)", stated=44.0, derive=lambda: _need(_ray_bpsk, 1e-5), tol=_tol(44.0, 1)),
    dict(name="m3 Rayleigh 16-QAM needs at 1e-3 (dB)", stated=26.9, derive=lambda: _need(_ray_16, 1e-3), tol=_tol(26.9, 1)),
    dict(name="m3 gap 16-QAM over QPSK in fading (dB)", stated=3.0, derive=lambda: _need(_ray_16, 1e-3) - _need(_ray_bpsk, 1e-3), tol=_tol(3.0, 1)),
    dict(name="m3 gap 16-QAM over QPSK in fading, 2 digits (dB)", stated=2.98, derive=lambda: _need(_ray_16, 1e-3) - _need(_ray_bpsk, 1e-3), tol=_tol(2.98, 2)),
    dict(name="m3 high-SNR ratio 16-QAM over QPSK", stated=1.989, derive=_high_snr_ratio, tol=_tol(1.989, 3) * 3),
    dict(name="m3 high-SNR ratio in dB", stated=2.99, derive=lambda: _db(_high_snr_ratio()), tol=_tol(2.99, 2) * 3),
    dict(name="m3 fading penalty at 1e-3 (dB)", stated=17.2, derive=lambda: _need(_ray_bpsk, 1e-3) - _need(_bpsk, 1e-3), tol=_tol(17.2, 1)),
    dict(name="m3 fading penalty at 1e-5 (dB)", stated=34.4, derive=lambda: _need(_ray_bpsk, 1e-5) - _need(_bpsk, 1e-5), tol=_tol(34.4, 1)),
    dict(name="m3 1e-3 to 1e-5 costs in fading (dB)", stated=20.0, derive=lambda: _need(_ray_bpsk, 1e-5) - _need(_ray_bpsk, 1e-3), tol=_tol(20.0, 1)),
    dict(name="m3 Rayleigh BER at 10 dB", stated=2.3e-2, derive=lambda: _ray_bpsk(10), tol=_tol(2.3e-2, 3) * 1.1),
    dict(name="m3 Rayleigh BER at 20 dB", stated=2.5e-3, derive=lambda: _ray_bpsk(100), tol=1.1e-2),
    dict(name="m3 Rayleigh BER at 30 dB", stated=2.5e-4, derive=lambda: _ray_bpsk(1000), tol=1.1e-2),
    dict(name="m3 Rayleigh BER at 40 dB", stated=2.5e-5, derive=lambda: _ray_bpsk(10000), tol=1.1e-2),
    dict(name="m3 1/(4 gamma) at 20 dB", stated=2.5e-3, derive=lambda: 1 / (4 * 100.0), tol=1e-9),
    dict(name="m3 BPSK sensor, fading over noise at 10 dB", stated=6000.0, derive=lambda: _ray_bpsk(10) / _bpsk(10), tol=1e-2),
    dict(name="m3 mu from 1e-3", stated=0.998, derive=lambda: 1 - 2e-3, tol=1e-9),
    dict(name="m3 gamma from mu (linear)", stated=249.3, derive=lambda: 0.998 ** 2 / (1 - 0.998 ** 2), tol=_tol(249.3, 1)),
    dict(name="m3 mu^2", stated=0.996004, derive=lambda: 0.998 ** 2, tol=1e-9),
    dict(name="m3 1 - mu^2", stated=0.003996, derive=lambda: 1 - 0.998 ** 2, tol=1e-6),
    dict(name="m3 mean amplitude sqrt(pi)/2", stated=0.886, derive=lambda: integrate.quad(lambda r: r * 2 * r * np.exp(-r * r), 0, np.inf)[0], tol=_tol(0.886, 3)),
    dict(name="m3 Rayleigh amplitude moment", stated=0.886, derive=lambda: stats.rayleigh(scale=np.sqrt(0.5)).mean(), tol=_tol(0.886, 3)),
    # ---- 3.1 errors come from the deep fades -------------------------------------------------
    dict(name="m3 errors from fades deeper than 20 dB (%)", stated=74.5, derive=lambda: 100 * _band_error_share(0, 0.01), tol=_tol(74.5, 1)),
    dict(name="m3 errors from fades 10 to 20 dB deep (%)", stated=25.5, derive=lambda: 100 * _band_error_share(0.01, 0.1), tol=_tol(25.5, 1)),
    dict(name="m3 errors from fades deeper than 10 dB exceed 99.99 (%)", stated=99.99, derive=lambda: min(100 * _band_error_share(0, 0.1), 99.99) if 100 * _band_error_share(0, 0.1) > 99.99 else 0.0, tol=1e-9),
    dict(name="m3 time in the deepest band (%)", stated=1.0, derive=lambda: 100 * _band_time(0, 0.01), tol=_tol(1.0, 1) * 0.1 + 1e-2),
    dict(name="m3 time in the second band (%)", stated=8.5, derive=lambda: 100 * _band_time(0.01, 0.1), tol=_tol(8.5, 1)),
    dict(name="m3 time in the third band (%)", stated=53.7, derive=lambda: 100 * _band_time(0.1, 1), tol=_tol(53.7, 1)),
    dict(name="m3 time above the mean (%)", stated=36.8, derive=lambda: 100 * _band_time(1, np.inf), tol=_tol(36.8, 1)),
    # ---- 3.1 outage ---------------------------------------------------------------------
    dict(name="m3 outage at a 10 dB gap (%)", stated=9.5, derive=lambda: 100 * _db_gap_out(10), tol=_tol(9.5, 1)),
    dict(name="m3 outage at a 20 dB gap (%)", stated=1.0, derive=lambda: 100 * _db_gap_out(20), tol=1e-2),
    dict(name="m3 outage at a 30 dB gap (%)", stated=0.10, derive=lambda: 100 * _db_gap_out(30), tol=1e-2),
    dict(name="m3 outage: -ln 0.99", stated=0.01005, derive=lambda: -np.log(0.99), tol=_tol(0.01005, 5)),
    dict(name="m3 outage 1 % needs a gap of (dB)", stated=19.98, derive=lambda: -_db(stats.expon.ppf(0.01)), tol=_tol(19.98, 2)),
    dict(name="m3 1/0.01005", stated=99.5, derive=lambda: 1 / -np.log(0.99), tol=_tol(99.5, 1)),
    dict(name="m3 outage example: 10^-1.5", stated=0.0316, derive=lambda: _lin(-15), tol=_tol(0.0316, 4)),
    dict(name="m3 outage example (%)", stated=3.1, derive=lambda: 100 * _db_gap_out(15), tol=_tol(3.1, 1)),
    dict(name="m3 outage example, three digits", stated=0.0311, derive=lambda: _db_gap_out(15), tol=_tol(0.0311, 4)),
    dict(name="m3 small-gap outage 10^-1.5 for exp(-x)", stated=3.1, derive=lambda: 100 * (1 - np.exp(-_lin(-15))), tol=_tol(3.1, 1)),
    # ---- 3.1 worked examples ------------------------------------------------------------
    dict(name="m3 ex link: spare margin in noise (dB)", stated=8.2, derive=lambda: 15 - _need(_bpsk, 1e-3), tol=_tol(8.2, 1)),
    dict(name="m3 ex link: shortfall in fading (dB)", stated=9.0, derive=lambda: _need(_ray_bpsk, 1e-3) - 15, tol=_tol(9.0, 1)),
    dict(name="m3 ex price: 16-QAM needs (dB)", stated=10.5, derive=lambda: _need(_gray16, 1e-3), tol=_tol(10.5, 1)),
    dict(name="m3 ex price: QPSK needs (dB)", stated=6.8, derive=lambda: _need(_bpsk, 1e-3), tol=_tol(6.8, 1)),
    # ---- 3.2 diversity: outage ------------------------------------------------------------
    dict(name="m3 selection outage N=2 at a 10 dB gap (%)", stated=0.91, derive=lambda: 100 * _outage_sc(2, _lin(-10)), tol=_tol(0.91, 2)),
    dict(name="m3 selection outage N=2 from p squared", stated=0.0090, derive=lambda: 0.095 ** 2, tol=_tol(0.0090, 4)),
    dict(name="m3 selection outage N=3 (%)", stated=0.086, derive=lambda: 100 * _outage_sc(3, _lin(-10)), tol=_tol(0.086, 3)),
    dict(name="m3 selection outage N=4 (%)", stated=0.0082, derive=lambda: 100 * _outage_sc(4, _lin(-10)), tol=_tol(0.0082, 4)),
    dict(name="m3 selection outage N=4 as a probability", stated=8.2e-5, derive=lambda: _outage_sc(4, _lin(-10)), tol=_tol(8.2e-5, 6)),
    dict(name="m3 MRC outage N=2 at a 10 dB gap (%)", stated=0.47, derive=lambda: 100 * _outage_mrc(2, _lin(-10)), tol=_tol(0.47, 2)),
    dict(name="m3 selection outage, 30 dB gap table (%)", stated=0.10, derive=lambda: 100 * _db_gap_out(30), tol=1e-2),
    dict(name="m3 MRC outage formula 1-(1+x)e^-x at x=0.1 (%)", stated=0.47,
         derive=lambda: 100 * (1 - (1 + 0.1) * np.exp(-0.1)), tol=_tol(0.47, 2)),
    # ---- 3.2 diversity: mean gains ------------------------------------------------------
    dict(name="m3 SC mean gain N=2", stated=1.5, derive=lambda: _sc_gain(2), tol=1e-6),
    dict(name="m3 SC mean gain N=2 (dB)", stated=1.76, derive=lambda: _db(_sc_gain(2)), tol=_tol(1.76, 2)),
    dict(name="m3 SC mean gain N=4", stated=2.083, derive=lambda: _sc_gain(4), tol=_tol(2.083, 3)),
    dict(name="m3 SC mean gain N=4 (dB)", stated=3.19, derive=lambda: _db(_sc_gain(4)), tol=_tol(3.19, 2)),
    dict(name="m3 EGC mean gain N=2", stated=1.785, derive=lambda: _egc_gain_mc(2), tol=2e-3),
    dict(name="m3 EGC mean gain N=2 (dB)", stated=2.52, derive=lambda: _db(_egc_gain_mc(2)), tol=_tol(2.52, 2) * 1.5),
    dict(name="m3 EGC mean gain N=4", stated=3.356, derive=lambda: _egc_gain_mc(4), tol=2e-3),
    dict(name="m3 EGC mean gain N=4 (dB)", stated=5.26, derive=lambda: _db(_egc_gain_mc(4)), tol=_tol(5.26, 2) * 1.5),
    dict(name="m3 MRC mean gain N=2 (dB)", stated=3.01, derive=lambda: _db(stats.gamma.mean(2)), tol=_tol(3.01, 2)),
    dict(name="m3 MRC mean gain N=4 (dB)", stated=6.02, derive=lambda: _db(stats.gamma.mean(4)), tol=_tol(6.02, 2)),
    dict(name="m3 EGC mean of one amplitude pair, (1+2)^2/2", stated=4.5, derive=lambda: (1 + 2) ** 2 / 2, tol=1e-9),
    dict(name="m3 example r=(1,2): MRC sum", stated=5.0, derive=lambda: 1 + 4, tol=1e-9),
    dict(name="m3 selection adds 12 dB and 3 dB to 12.5 dB", stated=12.5, derive=lambda: _db(_lin(12) + _lin(3)), tol=_tol(12.5, 1)),
    dict(name="m3 3 + 9 = 12 linear is (dB)", stated=10.8, derive=lambda: _db(12), tol=_tol(10.8, 1)),
    dict(name="m3 7 + 3 dB equal powers (dB)", stated=10.0, derive=lambda: 7 + _db(2), tol=_tol(10.0, 1)),
    # ---- 3.2 diversity: error rate -----------------------------------------------------
    dict(name="m3 MRC N=1 needs at 1e-3 (dB)", stated=24.0, derive=lambda: _need_mrc(1, 1e-3), tol=_tol(24.0, 1)),
    dict(name="m3 MRC N=2 needs at 1e-3 (dB)", stated=11.09, derive=lambda: _need_mrc(2, 1e-3), tol=_tol(11.09, 2)),
    dict(name="m3 MRC N=4 needs at 1e-3 (dB)", stated=4.03, derive=lambda: _need_mrc(4, 1e-3), tol=_tol(4.03, 2)),
    dict(name="m3 MRC N=8 needs at 1e-3 (dB)", stated=-0.71, derive=lambda: _need_mrc(8, 1e-3), tol=_tol(0.71, 2)),
    dict(name="m3 MRC N=2 needs at 1e-5 (dB)", stated=21.3, derive=lambda: _need_mrc(2, 1e-5), tol=_tol(21.3, 1)),
    dict(name="m3 MRC N=4 needs at 1e-5 (dB)", stated=10.0, derive=lambda: _need_mrc(4, 1e-5), tol=_tol(10.0, 1) * 1.1),
    dict(name="m3 SC N=2 needs at 1e-3 (dB)", stated=12.58, derive=lambda: _need_sc(2, 1e-3), tol=_tol(12.58, 2)),
    dict(name="m3 SC N=4 needs at 1e-3 (dB)", stated=7.34, derive=lambda: _need_sc(4, 1e-3), tol=_tol(7.34, 2)),
    dict(name="m3 EGC N=2 needs at 1e-3 (dB)", stated=11.71, derive=lambda: _need_egc2(1e-3), tol=_tol(11.71, 2) * 2),
    dict(name="m3 EGC away from MRC at 1e-3 (dB)", stated=0.6, derive=lambda: _need_egc2(1e-3) - _need_mrc(2, 1e-3), tol=_tol(0.6, 1) * 1.1),
    dict(name="m3 SC away from MRC at 1e-3 (dB)", stated=1.5, derive=lambda: _need_sc(2, 1e-3) - _need_mrc(2, 1e-3), tol=_tol(1.5, 1)),
    dict(name="m3 second antenna saves at 1e-3 (dB)", stated=12.87, derive=lambda: _need_mrc(1, 1e-3) - _need_mrc(2, 1e-3), tol=_tol(12.87, 2)),
    dict(name="m3 second antenna saves, one decimal (dB)", stated=12.9, derive=lambda: _need_mrc(1, 1e-3) - _need_mrc(2, 1e-3), tol=_tol(12.9, 1)),
    dict(name="m3 two more antennas save (dB)", stated=7.1, derive=lambda: _need_mrc(2, 1e-3) - _need_mrc(4, 1e-3), tol=_tol(7.1, 1)),
    dict(name="m3 four to eight saves (dB)", stated=4.74, derive=lambda: _need_mrc(4, 1e-3) - _need_mrc(8, 1e-3), tol=_tol(4.74, 2)),
    dict(name="m3 four to eight saves, one decimal (dB)", stated=4.7, derive=lambda: _need_mrc(4, 1e-3) - _need_mrc(8, 1e-3), tol=_tol(4.7, 1)),
    dict(name="m3 four branches save (dB)", stated=19.9, derive=lambda: _need_mrc(1, 1e-3) - _need_mrc(4, 1e-3), tol=_tol(19.9, 1)),
    dict(name="m3 MRC N=2 BER at 10 dB per branch", stated=1.6e-3, derive=lambda: _mrc_ber(2, 10), tol=_tol(1.6e-3, 4) * 1.3),
    dict(name="m3 MRC N=2 against N=1 at 10 dB", stated=15.0, derive=lambda: _mrc_ber(1, 10) / _mrc_ber(2, 10), tol=4e-2),
    dict(name="m3 EGC N=2 BER formula against integral at 10 dB", stated=_egc_ber2(10.0) if False else 1.0,
         derive=lambda: _egc_ber2(10.0) / (0.5 * (1 - np.sqrt(1 - 1 / (1 + 10.0) ** 2))), tol=2e-3),
    dict(name="m3 diversity order N=2 (decades per 10 dB)", stated=2.0, derive=lambda: _slope_per_decade(2), tol=2e-2),
    dict(name="m3 diversity order N=4 (decades per 10 dB)", stated=4.0, derive=lambda: _slope_per_decade(4), tol=2e-2),
    dict(name="m3 selection outage falls N decades per 10 dB (N=3)", stated=3.0,
         derive=lambda: np.log10(_outage_sc(3, 1e-2) / _outage_sc(3, 1e-3)), tol=2e-2),
    # ---- 3.2 spacing and walking example ----------------------------------------------
    dict(name="m3 J0 first zero x", stated=2.405, derive=_first_zero_j0, tol=_tol(2.405, 3)),
    dict(name="m3 first zero spacing in wavelengths", stated=0.383, derive=lambda: _first_zero_j0() / (2 * np.pi), tol=_tol(0.383, 3)),
    dict(name="m3 first zero at 900 MHz (cm)", stated=12.8, derive=lambda: 100 * C0 / 0.9e9 * _first_zero_j0() / (2 * np.pi), tol=_tol(12.8, 1)),
    dict(name="m3 first zero at 900 MHz, rounded (cm)", stated=13.0, derive=lambda: 100 * C0 / 0.9e9 * _first_zero_j0() / (2 * np.pi), tol=_tol(13.0, 0) * 0.5),
    dict(name="m3 first zero at 3.5 GHz (cm)", stated=3.3, derive=lambda: 100 * C0 / 3.5e9 * _first_zero_j0() / (2 * np.pi), tol=_tol(3.3, 1)),
    dict(name="m3 J0 at half a wavelength", stated=-0.30, derive=lambda: special.j0(np.pi), tol=_tol(0.30, 2)),
    dict(name="m3 lambda at 900 MHz (m)", stated=0.333, derive=lambda: C0 / 0.9e9, tol=_tol(0.333, 3)),
    dict(name="m3 lambda at 2 GHz (m)", stated=0.150, derive=lambda: C0 / 2e9, tol=_tol(0.150, 3)),
    dict(name="m3 lambda at 3.5 GHz (m)", stated=0.0857, derive=lambda: C0 / 3.5e9, tol=_tol(0.0857, 4)),
    dict(name="m3 half wavelength at 900 MHz (cm)", stated=16.7, derive=lambda: 100 * C0 / 0.9e9 / 2, tol=_tol(16.7, 1)),
    dict(name="m3 half wavelength at 2 GHz (cm)", stated=7.5, derive=lambda: 100 * C0 / 2e9 / 2, tol=_tol(7.5, 1)),
    dict(name="m3 half wavelength at 3.5 GHz (cm)", stated=4.3, derive=lambda: 100 * C0 / 3.5e9 / 2, tol=_tol(4.3, 1)),
    dict(name="m3 walking speed 5 km/h (m/s)", stated=1.39, derive=lambda: 5 / 3.6, tol=_tol(1.39, 2)),
    dict(name="m3 walking Doppler shift (Hz)", stated=4.17, derive=lambda: _fd(5, 0.9e9), tol=_tol(4.17, 2)),
    dict(name="m3 walking coherence time (s)", stated=0.24, derive=lambda: 1 / _fd(5, 0.9e9), tol=_tol(0.24, 2)),
    dict(name="m3 walking correlation after Tc, J0(2 pi)", stated=0.22, derive=lambda: special.j0(2 * np.pi), tol=_tol(0.22, 2) * 1.5),
    dict(name="m3 1/f_D at 8 Hz, the coherence-time estimate (ms)", stated=125.0, derive=lambda: 1e3 / 8.0, tol=1e-6),
    # ---- 3.2 far-edge example --------------------------------------------------------
    dict(name="m3 range factor at exponent 3", stated=2.69, derive=lambda: 10 ** (_need_mrc(1, 1e-3) / 30 - _need_mrc(2, 1e-3) / 30), tol=_tol(2.69, 2)),
    dict(name="m3 range factor at exponent 3, one decimal", stated=2.7, derive=lambda: 10 ** ((_need_mrc(1, 1e-3) - _need_mrc(2, 1e-3)) / 30), tol=_tol(2.7, 1)),
    dict(name="m3 range factor with the free-space exponent 2", stated=4.4, derive=lambda: 10 ** ((_need_mrc(1, 1e-3) - _need_mrc(2, 1e-3)) / 20), tol=_tol(4.4, 1)),
    # ---- laboratories: defaults -------------------------------------------------------------
    dict(name="m3 lab BE QPSK in fading at 20 dB", stated=2.5e-3, derive=lambda: _ray_bpsk(100), tol=1.1e-2),
    dict(name="m3 lab BE need for 1e-3 (dB)", stated=23.97, derive=lambda: _need(_ray_bpsk, 1e-3), tol=_tol(23.97, 2)),
    dict(name="m3 lab BE fading penalty (dB)", stated=17.2, derive=_lab_be_penalty, tol=_tol(17.2, 1)),
    dict(name="m3 lab BE outage at the default threshold (%)", stated=9.5, derive=lambda: 100 * _db_gap_out(10), tol=_tol(9.5, 1)),
    dict(name="m3 lab DV MRC N=2 mean gain (dB)", stated=3.01, derive=lambda: _db(stats.gamma.mean(2)), tol=_tol(3.01, 2)),
    dict(name="m3 lab DV MRC N=2 outage at -10 dB (%)", stated=0.47, derive=lambda: 100 * _outage_mrc(2, _lin(-10)), tol=_tol(0.47, 2)),
    dict(name="m3 lab DV one branch outage at -10 dB (%)", stated=9.5, derive=lambda: 100 * _db_gap_out(10), tol=_tol(9.5, 1)),
    dict(name="m3 lab DV MRC N=2 error rate at 20 dB", stated=1.8e-5, derive=lambda: _mrc_ber(2, 100), tol=3e-2),
    dict(name="m3 lab DV one branch error rate at 20 dB", stated=2.5e-3, derive=lambda: _ray_bpsk(100), tol=1.1e-2),
]
