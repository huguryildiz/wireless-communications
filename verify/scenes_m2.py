"""Chapter 2 numbers, each reached from a definition, a numerical integral, a
distribution function from scipy or a simulation, rather than the formula the
scene prints. Tolerances follow the printed precision."""

import numpy as np
from scipy import integrate, optimize, special, stats

C0 = 3e8                                   # speed of light used throughout the chapter
DEFAULT_TOL = 5e-3


def _db(x):
    """Power ratio to dB."""
    return 10 * np.log10(x)


def _lam(f):
    """Wavelength from c = lambda f."""
    return C0 / f


def _fd(v_kmh, f):
    """Maximum Doppler shift from the rate of change of the path length."""
    return v_kmh / 3.6 / _lam(f)


# ---- Rayleigh: the power of a complex Gaussian is exponential ------------------

def _rayleigh_below(depth_db):
    """P(power < mean - depth) by integrating the exponential density."""
    x0 = 10 ** (-depth_db / 10)
    return integrate.quad(lambda x: np.exp(-x), 0, x0)[0]


def _rayleigh_margin(r):
    """Margin M with P(power > mean - M) = r, from the exponential quantile."""
    return -_db(stats.expon.ppf(1 - r))


def _rician_margin(k_db, r):
    """Rician margin from the noncentral chi-square distribution of 2(K+1)|h|^2/Pbar."""
    k = 10 ** (k_db / 10)
    x = stats.ncx2.ppf(1 - r, 2, 2 * k) / (2 * (k + 1))     # power level in units of the mean
    return -_db(x)


def _mc_rayleigh_below_mean(n=400000, seed=5):
    """Share of complex Gaussian samples whose power is under the mean, by simulation."""
    g = np.random.default_rng(seed)
    h = g.normal(size=n) + 1j * g.normal(size=n)
    p = np.abs(h) ** 2
    return np.mean(p < p.mean())


# ---- paths and phasors ------------------------------------------------------

def _two_wave_power(phi, a1=1.0, a2=1.0):
    """Mean of |a1 e^{j w t} + a2 e^{j(w t + phi)}|^2 over one period."""
    t = np.linspace(0, 1, 20001)[:-1]
    s = a1 * np.exp(2j * np.pi * t) + a2 * np.exp(1j * (2 * np.pi * t + phi))
    return np.mean(np.abs(s) ** 2)


_AL = np.array([4.7, 2.8, 1.2, 3.8, 1.1])
_PH = np.array([4.9, 4.9, 6.2, 4.5, 5.3])


def _five_arrows_db(x):
    """Power of five unit arrows after moving x wavelengths, in dB relative to five arrows' mean power 5."""
    z = np.sum(np.exp(1j * (_PH + 2 * np.pi * x * np.cos(_AL))))
    return _db(abs(z) ** 2 / 5)


# ---- Doppler ------------------------------------------------------------------

def _j0_by_integral(x):
    """J0 from its integral definition (1/2pi) int cos(x cos th) dth."""
    return integrate.quad(lambda th: np.cos(x * np.cos(th)), 0, 2 * np.pi)[0] / (2 * np.pi)


def _correlation_sim(fd_tau, n=40000, seed=7):
    """Correlation of the gain at two times, from many paths with uniform arrival angles."""
    g = np.random.default_rng(seed)
    th = g.uniform(0, 2 * np.pi, n)
    return np.mean(np.cos(2 * np.pi * fd_tau * np.cos(th)))


def _first_zero_j0():
    """First positive zero of J0 divided by 2 pi, which is f_D tau."""
    return optimize.brentq(lambda x: _j0_by_integral(x), 2, 3) / (2 * np.pi)


def _spectrum_area():
    """Area of the Doppler spectrum 1/(pi sqrt(1-x^2)) on (-1, 1)."""
    return integrate.quad(lambda x: 1 / (np.pi * np.sqrt(1 - x * x)), -1, 1)[0]


def _max_abs_j0_after_zero():
    """Largest |J0| beyond the first zero, by scanning."""
    x = np.linspace(2.5, 40, 4000)
    return np.max(np.abs(special.jv(0, x)))


def _half_corr_point():
    """Delta tau f_D where J0(2 pi f_D tau) first falls to 0.5."""
    return optimize.brentq(lambda y: _j0_by_integral(2 * np.pi * y) - 0.5, 0.05, 0.38)


# ---- delay profiles -------------------------------------------------------------

_P3 = np.array([1.0, 10 ** -0.3, 10 ** -0.6])       # 0, -3, -6 dB
_T3 = np.array([0.0, 0.8, 2.65])                    # microseconds


def _pdp_stats():
    p = _P3 / _P3.sum()
    mu = np.sum(p * _T3)
    var = np.sum(p * _T3 ** 2) - mu ** 2
    return p, mu, np.sqrt(var)


def _corr_discrete(df_mhz):
    """|sum p_i e^{-j 2 pi df tau_i}| for the three-echo profile."""
    p, _, _ = _pdp_stats()
    return abs(np.sum(p * np.exp(-2j * np.pi * df_mhz * _T3)))


def _exp_corr(df_sigma):
    """Magnitude of the Fourier transform of an exponential profile, by numerical integration."""
    f = lambda t, part: np.exp(-t) * (np.cos if part == 0 else np.sin)(2 * np.pi * df_sigma * t)
    re = integrate.quad(f, 0, 60, args=(0,), limit=400)[0]
    im = integrate.quad(f, 0, 60, args=(1,), limit=400)[0]
    return np.hypot(re, im)


def _exp_profile_moments():
    """Mean delay and RMS spread of A(t)=e^{-t} (T=1) by integration."""
    m1 = integrate.quad(lambda t: t * np.exp(-t), 0, np.inf)[0]
    m2 = integrate.quad(lambda t: t * t * np.exp(-t), 0, np.inf)[0]
    return m1, np.sqrt(m2 - m1 ** 2)


def _half_corr_exp():
    """Delta f sigma where the exponential-profile correlation falls to 0.5."""
    return optimize.brentq(lambda y: _exp_corr(y) - 0.5, 0.05, 1.0)


def _two_path_db(a):
    """Peak and notch of |1 + a e^{-j theta}|^2 by scanning theta."""
    th = np.linspace(0, 2 * np.pi, 20001)
    g = np.abs(1 + a * np.exp(-1j * th))
    return _db(g.max() ** 2), _db(g.min() ** 2)


def _notch_spacing_mhz(tau_us):
    """Spacing of the notches of |1 + a e^{-j 2 pi f tau}| by finding successive minima."""
    f = np.linspace(0, 10, 400001)
    g = np.abs(1 + 0.8 * np.exp(-2j * np.pi * f * tau_us))
    idx = np.where((g[1:-1] < g[:-2]) & (g[1:-1] < g[2:]))[0] + 1
    return f[idx[1]] - f[idx[0]]


def _notches_in_20mhz():
    """Count minima of |1 + 0.5 e^{-j 2 pi f tau}| for tau = 1 us on 0..20 MHz."""
    f = np.linspace(0, 20, 400001)
    g = np.abs(1 + 0.5 * np.exp(-2j * np.pi * f * 1.0))
    return np.sum((g[1:-1] < g[:-2]) & (g[1:-1] < g[2:]))


def _h3_db(f):
    """Gain in dB of the three-path profile 0, -3, -6 dB at 0, 0.8, 2.65 us."""
    a = np.sqrt(_P3)
    return _db(abs(np.sum(a * np.exp(-2j * np.pi * f * _T3))) ** 2)


def _flat_band_change():
    f = np.linspace(4.8, 5.0, 2001)
    g = np.array([_h3_db(x) for x in f])
    return g.max() - g.min()


def _three_path_min():
    f = np.linspace(0, 8, 80001)
    return min(_h3_db(x) for x in f[::5])


def _ratio(b_mhz, sigma_us):
    return b_mhz / (1 / sigma_us)


# ---- laboratory states --------------------------------------------------------------

def _fd_lab(t, v, fc):
    """Fading laboratory read-outs: the Doppler shift and the instantaneous power in dB,
    from the arrows of the demo's own random draw."""
    g = np.random.default_rng(3)
    n = 12
    cos = np.cos(2 * np.pi * g.random(n))
    ph = 2 * np.pi * g.random(n)
    fd = v / 3.6 * fc * 1e9 / C0
    z = np.sum(np.exp(1j * (2 * np.pi * cos * fd * t + ph))) / np.sqrt(n)
    return fd, _db(abs(z) ** 2 + 1e-12)


def _ds_lab(tau, a, bw):
    """Delay laboratory read-outs for a direct path and one echo, from the profile moments."""
    p = np.array([1.0, a * a])
    p = p / p.sum()
    t = np.array([0.0, tau])
    mu = np.sum(p * t)
    sigma = np.sqrt(np.sum(p * t ** 2) - mu ** 2)
    return sigma, 1 / sigma, bw * sigma


CHECKS = [
    # ---- 2.1 the fast scale -----------------------------------------------
    dict(name="m2 wavelength 900 MHz (m)", stated=0.333, derive=lambda: _lam(900e6), tol=2e-3),
    dict(name="m2 wavelength 2.4 GHz (m)", stated=0.125, derive=lambda: _lam(2.4e9), tol=1e-3),
    dict(name="m2 wavelength 28 GHz (mm)", stated=10.7, derive=lambda: _lam(28e9) * 1e3, tol=3e-3),
    dict(name="m2 null spacing 900 MHz (cm)", stated=16.7, derive=lambda: _lam(900e6) / 2 * 100, tol=3e-3),
    dict(name="m2 null spacing 2.4 GHz (cm)", stated=6.25, derive=lambda: _lam(2.4e9) / 2 * 100, tol=1e-3),
    dict(name="m2 null spacing 28 GHz (mm)", stated=5.36, derive=lambda: _lam(28e9) / 2 * 1e3, tol=3e-3),
    dict(name="m2 5 cm at 900 MHz in wavelengths", stated=0.15, derive=lambda: 0.05 / _lam(900e6), tol=1e-3),
    dict(name="m2 two equal waves at pi/2: power 2", stated=2.0, derive=lambda: _two_wave_power(np.pi / 2), tol=1e-3),
    dict(name="m2 two equal waves in step: power 4", stated=4.0, derive=lambda: _two_wave_power(0.0), tol=1e-3),
    dict(name="m2 five arrows at x=0 (dB)", stated=5.5, derive=lambda: _five_arrows_db(0.0), tol=1e-2),
    dict(name="m2 five arrows at x=0.2 lambda (dB)", stated=1.2, derive=lambda: -_five_arrows_db(0.2), tol=4e-2),
    dict(name="m2 five arrows at x=0.3 lambda (dB)", stated=14.9, derive=lambda: -_five_arrows_db(0.3), tol=1e-2),
    dict(name="m2 five aligned arrows (dB)", stated=7.0, derive=lambda: _db(25 / 5), tol=5e-3),
    dict(name="m2 Rayleigh power below its mean", stated=0.632, derive=lambda: _rayleigh_below(0.0), tol=1e-3),
    dict(name="m2 Rayleigh power below mean, simulated", stated=0.632, derive=_mc_rayleigh_below_mean, tol=1e-2),
    dict(name="m2 fade 10 dB deep (%)", stated=9.52, derive=lambda: 100 * _rayleigh_below(10), tol=1e-3),
    dict(name="m2 fade 20 dB deep (%)", stated=0.995, derive=lambda: 100 * _rayleigh_below(20), tol=1e-3),
    dict(name="m2 fade 30 dB deep (%)", stated=0.0999, derive=lambda: 100 * _rayleigh_below(30), tol=1e-3),
    dict(name="m2 Rayleigh margin 90 % (dB)", stated=9.77, derive=lambda: _rayleigh_margin(0.90), tol=1e-3),
    dict(name="m2 Rayleigh margin 95 % (dB)", stated=12.9, derive=lambda: _rayleigh_margin(0.95), tol=1e-3),
    dict(name="m2 Rayleigh margin 99 % (dB)", stated=19.98, derive=lambda: _rayleigh_margin(0.99), tol=1e-3),
    dict(name="m2 Rayleigh margin 99.9 % (dB)", stated=30.0, derive=lambda: _rayleigh_margin(0.999), tol=1e-3),
    # ---- 2.1 worked examples ----------------------------------------------
    dict(name="m2 ex1 free-space loss 20 m, 5 GHz (dB)", stated=72.4,
         derive=lambda: -_db((_lam(5e9) / (4 * np.pi * 20)) ** 2), tol=1e-3),
    dict(name="m2 ex1 mean received power (dBm)", stated=-49.4,
         derive=lambda: 20 + 3 + 0 + _db((_lam(5e9) / (4 * np.pi * 20)) ** 2), tol=1e-3),
    dict(name="m2 ex1 power held 99 % (dBm)", stated=-69.4,
         derive=lambda: 20 + 3 + _db((_lam(5e9) / (4 * np.pi * 20)) ** 2) - _rayleigh_margin(0.99), tol=1e-3),
    dict(name="m2 ex1 slack over -80 dBm (dB)", stated=10.6,
         derive=lambda: 20 + 3 + _db((_lam(5e9) / (4 * np.pi * 20)) ** 2) - _rayleigh_margin(0.99) + 80, tol=5e-3),
    dict(name="m2 ex1 sensitivity under the mean (dB)", stated=30.6,
         derive=lambda: (20 + 3 + _db((_lam(5e9) / (4 * np.pi * 20)) ** 2)) + 80, tol=3e-3),
    dict(name="m2 ex1 outage at -80 dBm (%)", stated=0.09,
         derive=lambda: 100 * stats.expon.cdf(10 ** (-((20 + 3 + _db((_lam(5e9) / (4 * np.pi * 20)) ** 2)) + 80) / 10)),
         tol=3e-2),
    dict(name="m2 ex2 Rician margin K=6 dB (dB)", stated=11.55, derive=lambda: _rician_margin(6, 0.99), tol=2e-3),
    dict(name="m2 ex2 Rician margin K=12 dB (dB)", stated=4.60, derive=lambda: _rician_margin(12, 0.99), tol=3e-3),
    dict(name="m2 ex2 saving K=12 dB vs Rayleigh (dB)", stated=15.4,
         derive=lambda: _rayleigh_margin(0.99) - _rician_margin(12, 0.99), tol=3e-3),
    dict(name="m2 ex2 saving as a power factor", stated=34.7,
         derive=lambda: 10 ** ((_rayleigh_margin(0.99) - _rician_margin(12, 0.99)) / 10), tol=1e-2),
    dict(name="m2 K=0 Rician is Rayleigh (margin 99 %)", stated=19.98, derive=lambda: _rician_margin(-60, 0.99), tol=2e-3),
    dict(name="m2 share of power in the strong path, K=3", stated=0.75, derive=lambda: 3 / (3 + 1), tol=1e-3),
    dict(name="m2 share of power in the strong path, K=10 dB", stated=0.909, derive=lambda: 10 / (10 + 1), tol=1e-3),
    # ---- 2.2 Doppler ------------------------------------------------------
    dict(name="m2 f_D 30 km/h at 900 MHz (Hz)", stated=25.0, derive=lambda: _fd(30, 900e6), tol=1e-2),
    dict(name="m2 f_D 50 km/h at 900 MHz (Hz)", stated=41.7, derive=lambda: _fd(50, 900e6), tol=2e-3),
    dict(name="m2 f_D 108 km/h at 2 GHz (Hz)", stated=200.0, derive=lambda: _fd(108, 2e9), tol=1e-3),
    dict(name="m2 f_D 1 m/s at 2.4 GHz (Hz)", stated=8.0, derive=lambda: 1 / _lam(2.4e9), tol=1e-3),
    dict(name="m2 f_D 5 km/h at 0.9 GHz (Hz)", stated=4.2, derive=lambda: _fd(5, 0.9e9), tol=1e-2),
    dict(name="m2 f_D 50 km/h at 2 GHz (Hz)", stated=92.6, derive=lambda: _fd(50, 2e9), tol=1e-3),
    dict(name="m2 f_D 120 km/h at 3.5 GHz (Hz)", stated=389.0, derive=lambda: _fd(120, 3.5e9), tol=1e-3),
    dict(name="m2 f_D 300 km/h at 3.5 GHz (Hz)", stated=972.0, derive=lambda: _fd(300, 3.5e9), tol=1e-3),
    dict(name="m2 f_D 300 km/h at 0.9 GHz (Hz)", stated=250.0, derive=lambda: _fd(300, 0.9e9), tol=1e-3),
    dict(name="m2 factor 3.5 GHz over 0.9 GHz", stated=3.89, derive=lambda: _fd(50, 3.5e9) / _fd(50, 0.9e9), tol=2e-3),
    dict(name="m2 f_D 300 km/h at 2 GHz (Hz)", stated=556.0, derive=lambda: _fd(300, 2e9), tol=1e-3),
    dict(name="m2 Doppler spectrum area", stated=1.0, derive=_spectrum_area, tol=1e-6),
    dict(name="m2 J0 first zero f_D tau", stated=0.383, derive=_first_zero_j0, tol=2e-3),
    dict(name="m2 J0 at f_D tau = 1", stated=0.22, derive=lambda: _j0_by_integral(2 * np.pi), tol=1e-2),
    dict(name="m2 correlation at f_D tau = 0.5 lambda path (J0(pi))", stated=0.304,
         derive=lambda: -_j0_by_integral(np.pi), tol=3e-3),
    dict(name="m2 correlation at f_D tau = 1, simulated", stated=0.22, derive=lambda: _correlation_sim(1.0), tol=4e-2),
    dict(name="m2 correlation falls to 0.5 at f_D tau", stated=0.24, derive=_half_corr_point, tol=1e-2),
    dict(name="m2 largest |J0| after the first zero", stated=0.40, derive=_max_abs_j0_after_zero, tol=1e-2),
    dict(name="m2 coherence time 5 km/h at 2 GHz (ms)", stated=108.0, derive=lambda: 1e3 / _fd(5, 2e9), tol=3e-3),
    dict(name="m2 coherence time 50 km/h at 2 GHz (ms)", stated=10.8, derive=lambda: 1e3 / _fd(50, 2e9), tol=3e-3),
    dict(name="m2 coherence time 120 km/h at 2 GHz (ms)", stated=4.5, derive=lambda: 1e3 / _fd(120, 2e9), tol=1e-2),
    dict(name="m2 coherence time 300 km/h at 2 GHz (ms)", stated=1.8, derive=lambda: 1e3 / _fd(300, 2e9), tol=1e-3),
    dict(name="m2 coherence time at f_D = 41.7 Hz (ms)", stated=24.0, derive=lambda: 1e3 / _fd(50, 900e6), tol=1e-3),
    dict(name="m2 coherence time at f_D = 80 Hz (ms)", stated=12.5, derive=lambda: 1e3 / 80.0, tol=1e-3),
    dict(name="m2 train decorrelation time (ms)", stated=0.69, derive=lambda: 1e3 * _first_zero_j0() / _fd(300, 2e9), tol=1e-2),
    dict(name="m2 5G slot correlation after 0.5 ms", stated=0.66,
         derive=lambda: _j0_by_integral(2 * np.pi * _fd(120, 3.5e9) * 0.5e-3), tol=1e-2),
    dict(name="m2 Doppler band width 50 km/h, 900 MHz (Hz)", stated=83.0, derive=lambda: 2 * _fd(50, 900e6), tol=5e-3),
    dict(name="m2 packet 1 ms over T_c = 24 ms", stated=0.04, derive=lambda: 1 / (1e3 / _fd(50, 900e6)), tol=5e-2),
    dict(name="m2 burst 100 ms over T_c = 24 ms", stated=4.2, derive=lambda: 100 / (1e3 / _fd(50, 900e6)), tol=1e-2),
    dict(name="m2 Bluetooth coherence time (ms)", stated=125.0, derive=lambda: 1e3 / 8.0, tol=1e-3),
    # ---- 2.3 delay spread --------------------------------------------------
    dict(name="m2 extra path 150 m (us)", stated=0.5, derive=lambda: 150 / C0 * 1e6, tol=1e-3),
    dict(name="m2 extra path 300 m (us)", stated=1.0, derive=lambda: 300 / C0 * 1e6, tol=1e-3),
    dict(name="m2 extra path 15 m (ns)", stated=50.0, derive=lambda: 15 / C0 * 1e9, tol=1e-3),
    dict(name="m2 notch spacing, 0.5 us echo (MHz)", stated=2.0, derive=lambda: _notch_spacing_mhz(0.5), tol=2e-3),
    dict(name="m2 notch spacing, 1 us echo (MHz)", stated=1.0, derive=lambda: _notch_spacing_mhz(1.0), tol=2e-3),
    dict(name="m2 notch spacing, 0.7 us echo (MHz)", stated=1.43, derive=lambda: _notch_spacing_mhz(0.7), tol=2e-3),
    dict(name="m2 echo a=0.8 peak (dB)", stated=5.1, derive=lambda: _two_path_db(0.8)[0], tol=1e-2),
    dict(name="m2 echo a=0.8 notch (dB)", stated=14.0, derive=lambda: -_two_path_db(0.8)[1], tol=1e-2),
    dict(name="m2 echo a=0.8 peak to notch (dB)", stated=19.1,
         derive=lambda: _two_path_db(0.8)[0] - _two_path_db(0.8)[1], tol=3e-3),
    dict(name="m2 PDP weight 1", stated=0.571, derive=lambda: _pdp_stats()[0][0], tol=2e-3),
    dict(name="m2 PDP weight 2", stated=0.286, derive=lambda: _pdp_stats()[0][1], tol=3e-3),
    dict(name="m2 PDP weight 3", stated=0.143, derive=lambda: _pdp_stats()[0][2], tol=5e-3),
    dict(name="m2 PDP mean delay (us)", stated=0.609, derive=lambda: _pdp_stats()[1], tol=2e-3),
    dict(name="m2 PDP RMS delay spread (us)", stated=0.905, derive=lambda: _pdp_stats()[2], tol=2e-3),
    dict(name="m2 PDP coherence bandwidth (MHz)", stated=1.105, derive=lambda: 1 / _pdp_stats()[2], tol=3e-3),
    dict(name="m2 PDP correlation at 50 kHz", stated=0.96, derive=lambda: _corr_discrete(0.05), tol=1e-2),
    dict(name="m2 PDP correlation at 2 MHz", stated=0.30, derive=lambda: _corr_discrete(2.0), tol=2e-2),
    dict(name="m2 PDP wrong spread, last echo (MHz)", stated=0.38, derive=lambda: 1 / 2.65, tol=1e-2),
    dict(name="m2 PDP wrong spread, factor too small", stated=2.9, derive=lambda: (1 / _pdp_stats()[2]) / (1 / 2.65), tol=1e-2),
    dict(name="m2 PDP spread over last echo", stated=1 / 3.0, derive=lambda: _pdp_stats()[2] / 2.65, tol=5e-2),
    dict(name="m2 exponential profile mean delay", stated=1.0, derive=lambda: _exp_profile_moments()[0], tol=1e-6),
    dict(name="m2 exponential profile RMS spread", stated=1.0, derive=lambda: _exp_profile_moments()[1], tol=1e-6),
    dict(name="m2 exponential profile: correlation 0.5 at delta f sigma", stated=0.276,
         derive=_half_corr_exp, tol=3e-3),
    dict(name="m2 exponential profile correlation at 0.28/sigma", stated=0.5, derive=lambda: _exp_corr(0.28), tol=2e-2),
    dict(name="m2 ex-systems office coherence bandwidth (MHz)", stated=20.0, derive=lambda: 1 / 50e-9 / 1e6, tol=1e-9),
    dict(name="m2 ex-systems street coherence bandwidth (MHz)", stated=1.0, derive=lambda: 1 / 1e-6 / 1e6, tol=1e-9),
    dict(name="m2 ex-systems ratio office 0.2 MHz", stated=0.01, derive=lambda: 0.2 * 50e-3, tol=1e-9),
    dict(name="m2 ex-systems ratio office 5 MHz", stated=0.25, derive=lambda: 5 * 50e-3, tol=1e-9),
    dict(name="m2 ex-systems ratio office 20 MHz", stated=1.0, derive=lambda: 20 * 50e-3, tol=1e-9),
    dict(name="m2 ex-systems ratio street 0.2 MHz", stated=0.2, derive=lambda: _ratio(0.2, 1.0), tol=1e-9),
    dict(name="m2 ex-systems ratio street 5 MHz", stated=5.0, derive=lambda: _ratio(5, 1.0), tol=1e-9),
    dict(name="m2 ex-systems ratio street 20 MHz", stated=20.0, derive=lambda: _ratio(20, 1.0), tol=1e-9),
    dict(name="m2 Bluetooth coherence bandwidth (MHz)", stated=33.0, derive=lambda: 1 / 30e-9 / 1e6, tol=1.5e-2),
    dict(name="m2 Bluetooth B over B_c", stated=0.03, derive=lambda: 1e6 * 30e-9, tol=1e-2),
    dict(name="m2 symbol rate for T_s = 10 sigma, 300 ns (ksymbol/s)", stated=333.0,
         derive=lambda: 1 / (10 * 300e-9) / 1e3, tol=2e-3),
    dict(name="m2 notches in 20 MHz for a 1 us echo", stated=20.0, derive=_notches_in_20mhz, tol=1e-9),
    # ---- laboratory defaults and states ---------------------------------------
    dict(name="m2 lab fading default f_D (Hz)", stated=41.666667, derive=lambda: _fd_lab(0.3, 50, 0.9)[0], tol=1e-6),
    dict(name="m2 lab fading default power (dB)", stated=-11.744318, derive=lambda: _fd_lab(0.3, 50, 0.9)[1], tol=1e-4),
    dict(name="m2 lab fading f_D, 120 km/h at 2 GHz (Hz)", stated=222.222222, derive=lambda: _fd_lab(0.7, 120, 2)[0], tol=1e-6),
    dict(name="m2 lab fading power, 120 km/h at 2 GHz (dB)", stated=2.110506, derive=lambda: _fd_lab(0.7, 120, 2)[1], tol=1e-4),
    dict(name="m2 lab fading f_D, 1 km/h at 0.7 GHz (Hz)", stated=0.648148, derive=lambda: _fd_lab(0.0, 1, 0.7)[0], tol=1e-5),
    dict(name="m2 lab fading power at t=0 (dB)", stated=-9.755346, derive=lambda: _fd_lab(0.0, 1, 0.7)[1], tol=1e-4),
    dict(name="m2 lab stat: Rayleigh margin 90 % (dB)", stated=9.7732, derive=lambda: _rayleigh_margin(0.90), tol=1e-4),
    dict(name="m2 lab stat: K=15 dB margin 99.9 % (dB)", stated=4.2677, derive=lambda: _rician_margin(15, 0.999), tol=2e-3),
    dict(name="m2 lab stat default: K=6 dB, 99 % (dB)", stated=11.55, derive=lambda: _rician_margin(6, 0.99), tol=2e-3),
    dict(name="m2 lab stat default: linear K", stated=3.98, derive=lambda: 10 ** 0.6, tol=2e-3),
    dict(name="m2 lab delay default: sigma (us)", stated=0.328859, derive=lambda: _ds_lab(0.7, 0.7, 2)[0], tol=1e-5),
    dict(name="m2 lab delay default: B_c (MHz)", stated=3.0408, derive=lambda: _ds_lab(0.7, 0.7, 2)[1], tol=1e-4),
    dict(name="m2 lab delay default: B over B_c", stated=0.6577, derive=lambda: _ds_lab(0.7, 0.7, 2)[2], tol=1e-4),
    dict(name="m2 lab delay selective state: sigma (us)", stated=1.498029, derive=lambda: _ds_lab(3, 0.95, 10)[0], tol=1e-5),
    dict(name="m2 lab delay selective state: B over B_c", stated=14.98, derive=lambda: _ds_lab(3, 0.95, 10)[2], tol=1e-3),
    dict(name="m2 lab delay third state: sigma (us)", stated=0.097561, derive=lambda: _ds_lab(0.2, 0.8, 6)[0], tol=1e-5),
    dict(name="m2 ex2 K=12 dB quantile x at 99 %", stated=0.346, derive=lambda: stats.ncx2.ppf(0.01, 2, 2 * 10 ** 1.2) / (2 * (10 ** 1.2 + 1)), tol=3e-3),
    dict(name="m2 flat band 4.8-5.0 MHz: response change (dB)", stated=2.1, derive=_flat_band_change, tol=3e-2),
    dict(name="m2 three-path response minimum (dB)", stated=-29.0, derive=_three_path_min, tol=5e-3),
]
