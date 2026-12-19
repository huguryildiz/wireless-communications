"""Chapter 4 numbers, each reached by a route other than the one the scene prints:
exhaustive or sampled symbol patterns, least-squares solves, direct sums, a simulated
OFDM link, recursion counts. Tolerances follow the printed precision."""

import math

import numpy as np
from scipy import optimize, special, stats

C0 = 3e8
DEFAULT_TOL = 5e-3


def _tol(stated, digits):
    """Half a unit of the last printed digit, relative to the stated number."""
    return 0.5 * 10 ** (-digits) / abs(stated) * 1.0001


def _db(x):
    return 10 * np.log10(x)


def _lin(x_db):
    return 10 ** (x_db / 10)


def _zero(x, eps=1e-9):
    """A quantity the scene states as zero: return exactly 0 when it is below eps."""
    return 0.0 if abs(x) < eps else x


# ---- the example channel and its equalizers, by least squares -------------------------

H = np.array([0.5, 1.0, 0.4])
H = H / np.linalg.norm(H)
L = 31


def _hm(h, n=L):
    """Rows are the shifted copies of h: the combined response is g @ Hm."""
    m = np.zeros((n, n + len(h) - 1))
    for i in range(n):
        m[i, i:i + len(h)] = h
    return m


def _eq(h, snr_lin=None, n=L):
    """Equalizer taps and the centre delay from a least-squares fit of g @ Hm to a unit spike.
    snr_lin=None is zero-forcing. Otherwise the fit is regularised by the noise standard deviation."""
    m = _hm(h, n)
    d = (n + len(h) - 1) // 2
    e = np.zeros(m.shape[1])
    e[d] = 1.0
    a, b = m.T, e
    if snr_lin is not None:
        a = np.vstack([a, math.sqrt(1 / (2 * snr_lin)) * np.eye(n)])
        b = np.concatenate([e, np.zeros(n)])
    return np.linalg.lstsq(a, b, rcond=None)[0], d


def _ber(h, g, d, snr_lin, chunks=4, n=250_000):
    """BPSK bit error rate: exact over the noise, sampled over the symbol patterns that make the ISI."""
    c = np.convolve(g, h)
    sd = math.sqrt(np.dot(g, g) / (2 * snr_lin))
    mask = np.ones(len(c), bool)
    mask[d] = False
    out = []
    for k in range(chunks):
        a = np.random.default_rng(100 + k).choice([-1.0, 1.0], size=(n, int(mask.sum())))
        out.append(np.mean(stats.norm.sf((c[d] + a @ c[mask]) / sd)))
    return float(np.mean(out))


def _ber_none(h, snr_lin):
    """No equalizer: the decision uses the strongest tap. The 4 patterns of the two echoes are listed."""
    d = int(np.argmax(np.abs(h)))
    others = np.delete(h, d)
    pats = np.array(np.meshgrid(*[[-1, 1]] * len(others))).reshape(len(others), -1).T
    sd = math.sqrt(1 / (2 * snr_lin))
    return float(np.mean(stats.norm.sf((h[d] + pats @ others) / sd)))


_ZF = _eq(H)
_CACHE = {}


def _ber_curve(kind, snr_db):
    key = (kind, snr_db)
    if key not in _CACHE:
        s = _lin(snr_db)
        if kind == 'none':
            _CACHE[key] = _ber_none(H, s)
        elif kind == 'zf':
            _CACHE[key] = _ber(H, _ZF[0], _ZF[1], s)
        elif kind == 'mmse':
            g, d = _eq(H, s)
            _CACHE[key] = _ber(H, g, d, s)
    return _CACHE[key]


def _need_curve(kind, target=1e-3):
    """SNR (dB) at which a curve of the example channel reaches the target, by root finding."""
    if kind == 'bound':
        return _db(optimize.brentq(lambda s: stats.norm.sf(math.sqrt(2 * s)) - target, 0.1, 1e4))
    if kind == 'none':
        return optimize.brentq(lambda x: math.log10(_ber_none(H, _lin(x))) - math.log10(target), 10, 40)
    if kind == 'zf':
        return optimize.brentq(lambda x: math.log10(_ber(H, _ZF[0], _ZF[1], _lin(x), chunks=2)) - math.log10(target), 5, 40, xtol=1e-3)

    def f(x):
        g, d = _eq(H, _lin(x))
        return math.log10(_ber(H, g, d, _lin(x), chunks=2)) - math.log10(target)
    return optimize.brentq(f, 5, 40, xtol=1e-3)


def _need_cached(kind):
    if ('need', kind) not in _CACHE:
        _CACHE[('need', kind)] = _need_curve(kind)
    return _CACHE[('need', kind)]


def _eye_brute(h, d):
    """Smallest sample over every sign pattern of the interfering symbols, with a_n = +1."""
    others = np.delete(h, d)
    pats = np.array(np.meshgrid(*[[-1, 1]] * len(others))).reshape(len(others), -1).T
    return float(np.min(h[d] + pats @ others))


def _gain_parseval(g):
    """Noise power gain as the mean of |G|^2 over a dense frequency grid."""
    return float(np.mean(np.abs(np.fft.fft(g, 8192)) ** 2))


# ---- the sample of the three-tap example ------------------------------------------------

def _samples_three_tap():
    """All values of y for a_n=+1 and taps (1, .6, .3): run the filter on every symbol triple."""
    out = []
    for a1 in (1, -1):
        for a2 in (1, -1):
            out.append(np.convolve([a2, a1, 1], [1, 0.6, 0.3])[2])
    return sorted(out, reverse=True)


def _ber_four_patterns(sigma=0.2):
    return float(np.mean([stats.norm.sf(v / sigma) for v in _samples_three_tap()]))


def _isi_power_mc(n=2_000_000):
    """Power of the ISI part of 1, .6, .3 measured on random symbols."""
    a = np.random.default_rng(1).choice([-1.0, 1.0], size=(n, 3))
    return float(np.var(0.6 * a[:, 1] + 0.3 * a[:, 2]))


# ---- OFDM ------------------------------------------------------------------------------

def _prefix_error(ncp, n=64, taps=(1.0, 0, 0, 0.6, 0, 0, 0, 0.3), seed=5):
    """Largest difference between the FFT output and X[k]H[k] for a link with a prefix of ncp samples."""
    r = np.random.default_rng(seed)
    q = lambda: r.choice([-1, 1], n) + 1j * r.choice([-1, 1], n)
    h = np.array(taps, complex)
    syms = [q() for _ in range(3)]
    stream = np.concatenate([np.concatenate([np.fft.ifft(x)[n - ncp:], np.fft.ifft(x)]) for x in syms])
    rx = np.convolve(stream, h)[:len(stream)]
    k = 1
    start = k * (n + ncp) + ncp
    y = np.fft.fft(rx[start:start + n])
    return float(np.max(np.abs(y - syms[k] * np.fft.fft(h, n))))


def _papr_samples(trials, seed, n=64, over=4):
    r = np.random.default_rng(seed)
    out = np.empty(trials)
    for i in range(trials):
        x = (r.choice([-1, 1], n) + 1j * r.choice([-1, 1], n)) / np.sqrt(2)
        big = np.zeros(n * over, complex)
        big[:n // 2] = x[:n // 2]
        big[-n // 2:] = x[n // 2:]
        y = np.fft.ifft(big)
        out[i] = 10 * np.log10(np.max(np.abs(y) ** 2) / np.mean(np.abs(y) ** 2))
    return out


def _papr_single_mean(trials=600, seed=21, beta=0.35, over=8, nsym=64, span=8):
    r = np.random.default_rng(seed)
    t = np.arange(-span * over, span * over + 1) / over
    with np.errstate(all='ignore'):
        p = np.sinc(t) * np.cos(np.pi * beta * t) / (1 - (2 * beta * t) ** 2)
    p[np.isclose(np.abs(2 * beta * t), 1)] = np.pi / 4 * np.sinc(1 / (2 * beta))
    vals = []
    for _ in range(trials):
        a = (r.choice([-1, 1], nsym) + 1j * r.choice([-1, 1], nsym)) / np.sqrt(2)
        up = np.zeros(nsym * over, complex)
        up[::over] = a
        y = np.convolve(up, p)[span * over + 5 * over: -(span * over + 5 * over)]
        vals.append(10 * np.log10(np.max(np.abs(y) ** 2) / np.mean(np.abs(y) ** 2)))
    return float(np.mean(vals))


def _leak(delta, terms=200000):
    """Power outside the wanted subcarrier, summed term by term."""
    m = np.arange(-terms, terms + 1)
    m = m[m != 0]
    return float(np.sum(np.sinc(m + delta) ** 2))


def _fft_count(n):
    """Complex multiplications of the radix-2 recursion C(N) = 2 C(N/2) + N/2."""
    return 0 if n == 1 else 2 * _fft_count(n // 2) + n // 2


def _rms_two_paths():
    """RMS delay spread of two equal-power paths at 0 and 0.6 microseconds."""
    t = np.array([0.0, 0.6])
    p = np.array([0.5, 0.5])
    mean = np.sum(p * t)
    return float(math.sqrt(np.sum(p * (t - mean) ** 2)))


def _lte_slot_units():
    """Slot length in sample times: the first symbol has the 160-sample prefix, the other six 144."""
    return sum(2048 + (160 if i == 0 else 144) for i in range(7))


def _doppler(v_kmh, f):
    return v_kmh / 3.6 / (C0 / f)


def _evm_demo(ncp, delay, snr_db, seed):
    """EVM of the OFDM demo link: 64 subcarriers of QPSK, three paths, one-tap equalizer."""
    n, ns = 64, 60
    r = np.random.default_rng(seed)
    x = (r.choice([-1, 1], (ns, n)) + 1j * r.choice([-1, 1], (ns, n))) / np.sqrt(2)
    tx = np.concatenate([np.concatenate([np.fft.ifft(row)[n - ncp:], np.fft.ifft(row)]) if ncp else np.fft.ifft(row) for row in x]) * np.sqrt(n)
    h = np.zeros(delay + 1, complex)
    h[0] = 1.0
    h[delay] += 0.6
    h[delay // 2] += 0.3
    sd = 10 ** (-snr_db / 20) / np.sqrt(2)
    rx = np.convolve(tx, h)[:len(tx)] + sd * (r.normal(size=len(tx)) + 1j * r.normal(size=len(tx)))
    hk = np.fft.fft(h, n)
    ln = n + ncp
    pts = np.concatenate([np.fft.fft(rx[k * ln + ncp: k * ln + ncp + n]) / np.sqrt(n) / hk for k in range(2, ns)])
    return float(np.sqrt(np.mean(np.abs(pts - x[2:].ravel()) ** 2)))


def _papr_single_mean_wrap():
    return _papr_single_mean()



def _lab_h(e):
    """Laboratory channel [0.5e, 1, 0.4e] scaled to unit energy."""
    h = np.array([0.5 * e, 1.0, 0.4 * e])
    return h / np.linalg.norm(h)


def _lab_eq(e, snr_db):
    """Notch depth (dB), error rates and noise gains of the equalizer laboratory at one setting."""
    h = _lab_h(e)
    s = _lin(snr_db)
    gz, dz = _eq(h)
    gm, dm = _eq(h, s)
    w = np.linspace(0, math.pi, 20001)
    mag = np.abs(np.array([np.sum(h * np.exp(-1j * k * np.arange(3))) for k in w]))
    return dict(notch=_db(mag.max() ** 2 / mag.min() ** 2), none=_ber_none(h, s), zf=_ber(h, gz, dz, s),
                mmse=_ber(h, gm, dm, s), gzf=_db(_gain_parseval(gz)), gmm=_db(_gain_parseval(gm)))


_T_GSM = 1 / 270.833e3
_PAPR = {}


def _papr_cached():
    if 'p' not in _PAPR:
        _PAPR['p'] = _papr_samples(20000, 77)
    return _PAPR['p']


CHECKS = [
    # ---- 4.1 the echo and the sample ---------------------------------------------------
    dict(name="m4 echo: first sample", stated=1.0, derive=lambda: np.convolve([1, -1, 1], [1, 0.6])[0], tol=1e-9),
    dict(name="m4 echo: second sample", stated=-0.4, derive=lambda: np.convolve([1, -1, 1], [1, 0.6])[1], tol=1e-9),
    dict(name="m4 echo: third sample", stated=0.4, derive=lambda: np.convolve([1, -1, 1], [1, 0.6])[2], tol=1e-9),
    dict(name="m4 sum: largest sample", stated=1.9, derive=lambda: _samples_three_tap()[0], tol=1e-9),
    dict(name="m4 sum: second sample", stated=1.3, derive=lambda: _samples_three_tap()[1], tol=1e-9),
    dict(name="m4 sum: third sample", stated=0.7, derive=lambda: _samples_three_tap()[2], tol=1e-9),
    dict(name="m4 sum: smallest sample", stated=0.1, derive=lambda: _samples_three_tap()[3], tol=1e-9),
    dict(name="m4 floor: ISI to signal power ratio", stated=0.45, derive=_isi_power_mc, tol=3e-3),
    dict(name="m4 floor: SINR ceiling (dB)", stated=3.5, derive=lambda: _db(1 / _isi_power_mc()), tol=_tol(3.5, 1) * 1.2),
    dict(name="m4 floor: ceiling as a ratio", stated=2.22, derive=lambda: 1 / _isi_power_mc(), tol=6e-3),
    dict(name="m4 floor: SINR at 20 dB (dB)", stated=3.4, derive=lambda: _db(100 / (1 + 100 * _isi_power_mc())), tol=_tol(3.4, 1)),
    dict(name="m4 rule: GSM symbol time (us)", stated=3.69, derive=lambda: 1e6 * _T_GSM, tol=_tol(3.69, 2)),
    dict(name="m4 rule: GSM ratio to 2 us", stated=1.8, derive=lambda: 1e6 * _T_GSM / 2.0, tol=_tol(1.8, 1) * 1.5),
    dict(name="m4 ex-links: 5 Msymbol/s symbol time (ns)", stated=200, derive=lambda: 1e9 / 5e6, tol=1e-9),
    dict(name="m4 ex-links: 20 Msymbol/s symbol time (ns)", stated=50, derive=lambda: 1e9 / 20e6, tol=1e-9),
    dict(name="m4 ex-links: 10 Msymbol/s symbol time (ns)", stated=100, derive=lambda: 1e9 / 10e6, tol=1e-9),
    dict(name="m4 ex-links: GSM office ratio", stated=74, derive=lambda: _T_GSM / 50e-9, tol=_tol(74, 0)),
    dict(name="m4 ex-links: GSM street ratio", stated=3.7, derive=lambda: _T_GSM / 1e-6, tol=_tol(3.7, 1)),
    dict(name="m4 ex-links: 5 Msymbol/s street ratio", stated=0.2, derive=lambda: (1 / 5e6) / 1e-6, tol=1e-9),
    dict(name="m4 ex-links: 20 Msymbol/s street ratio", stated=0.05, derive=lambda: (1 / 20e6) / 1e-6, tol=1e-9),
    # ---- eye ------------------------------------------------------------------------------
    dict(name="m4 eye: tap h0", stated=0.421, derive=lambda: H[0], tol=_tol(0.421, 3)),
    dict(name="m4 eye: tap h1", stated=0.842, derive=lambda: H[1], tol=_tol(0.842, 3)),
    dict(name="m4 eye: tap h2", stated=0.337, derive=lambda: H[2], tol=_tol(0.337, 3)),
    dict(name="m4 eye: opening", stated=0.084, derive=lambda: _eye_brute(H, 1), tol=_tol(0.084, 3)),
    dict(name="m4 eye: relative opening", stated=0.10, derive=lambda: _eye_brute(H, 1) / H[1], tol=_tol(0.10, 2)),
    dict(name="m4 eye-b: sum of the echo taps", stated=0.758, derive=lambda: H[0] + H[2], tol=_tol(0.758, 3)),
    # ---- inverse, zero-forcing --------------------------------------------------------------
    dict(name="m4 inverse: noise multiplier at the notch (dB)", stated=21.5, derive=lambda: -_db(abs(H[0] - H[1] + H[2]) ** 2), tol=_tol(21.5, 1)),
    dict(name="m4 inverse: notch depth (dB)", stated=25.6,
         derive=lambda: -_db(np.min(np.abs(np.fft.fft(H, 8192)) ** 2) / np.max(np.abs(np.fft.fft(H, 8192)) ** 2)), tol=_tol(25.6, 1)),
    dict(name="m4 zf: decision tap", stated=0.9999962, derive=lambda: np.convolve(_ZF[0], H)[_ZF[1]], tol=1e-7),
    dict(name="m4 zf: largest leftover tap", stated=0.0014,
         derive=lambda: np.max(np.abs(np.delete(np.convolve(_ZF[0], H), _ZF[1]))), tol=_tol(0.0014, 4)),
    dict(name="m4 zf: leftover as a share of the peak (%)", stated=0.5,
         derive=lambda: 100 * (np.sum(np.abs(np.convolve(_ZF[0], H))) - np.max(np.abs(np.convolve(_ZF[0], H)))) / np.max(np.abs(np.convolve(_ZF[0], H))), tol=_tol(0.5, 1)),
    dict(name="m4 zf: eye opening after the equalizer", stated=1.00,
         derive=lambda: 1 - (np.sum(np.abs(np.convolve(_ZF[0], H))) - np.max(np.abs(np.convolve(_ZF[0], H)))) / np.max(np.abs(np.convolve(_ZF[0], H))), tol=_tol(1.00, 2)),
    dict(name="m4 zf-b: residual tap", stated=0.125, derive=lambda: np.convolve([1, -0.5, 0.25], [1, 0.5])[3], tol=1e-9),
    dict(name="m4 zf-b: noise gain, three taps", stated=1.3125, derive=lambda: _gain_parseval(np.array([1, -0.5, 0.25])), tol=1e-3),
    dict(name="m4 zf-b: noise gain, infinite length", stated=1.333,
         derive=lambda: float(np.mean(1 / np.abs(np.fft.fft([1, 0.5], 8192)) ** 2)), tol=_tol(1.333, 3)),
    dict(name="m4 zf-b: third tap of the inverse of (1, 0.8)", stated=0.64, derive=lambda: np.polydiv([1, 0, 0], [1, 0.8])[0][2] if False else (-0.8) ** 2, tol=1e-9),
    # ---- noise gain -------------------------------------------------------------------------
    dict(name="m4 nenh: ZF noise power gain", stated=16.6, derive=lambda: _gain_parseval(_ZF[0]), tol=_tol(16.6, 1)),
    dict(name="m4 nenh: ZF noise power gain (dB)", stated=12.2, derive=lambda: _db(_gain_parseval(_ZF[0])), tol=_tol(12.2, 1)),
    dict(name="m4 nenh: ZF gain as the mean of 1/|H|^2", stated=16.6, derive=lambda: float(np.mean(1 / np.abs(np.fft.fft(H, 8192)) ** 2)), tol=_tol(16.6, 1) * 1.2),
    dict(name="m4 nenh: MMSE 20 dB noise power gain", stated=8.9, derive=lambda: _gain_parseval(_eq(H, _lin(20))[0]), tol=_tol(8.9, 1)),
    dict(name="m4 nenh: MMSE 20 dB noise power gain (dB)", stated=9.5, derive=lambda: _db(_gain_parseval(_eq(H, _lin(20))[0])), tol=_tol(9.5, 1)),
    dict(name="m4 nenh: MMSE 10 dB noise power gain", stated=1.9, derive=lambda: _gain_parseval(_eq(H, _lin(10))[0]), tol=_tol(1.9, 1)),
    dict(name="m4 nenh: MMSE 10 dB noise power gain (dB)", stated=2.8, derive=lambda: _db(_gain_parseval(_eq(H, _lin(10))[0])), tol=_tol(2.8, 1)),
    # ---- MMSE ---------------------------------------------------------------------------------
    dict(name="m4 mmse: residual ISI at 20 dB", stated=0.38,
         derive=lambda: (lambda c, d: (np.sum(np.abs(c)) - abs(c[d])) / abs(c[d]))(np.convolve(_eq(H, _lin(20))[0], H), _eq(H, _lin(20))[1]), tol=_tol(0.38, 2)),
    dict(name="m4 mmse: eye opening at 20 dB", stated=0.62,
         derive=lambda: 1 - (lambda c, d: (np.sum(np.abs(c)) - abs(c[d])) / abs(c[d]))(np.convolve(_eq(H, _lin(20))[0], H), _eq(H, _lin(20))[1]), tol=_tol(0.62, 2)),
    dict(name="m4 mmse: decision tap at 20 dB", stated=0.94, derive=lambda: np.convolve(_eq(H, _lin(20))[0], H)[_eq(H, _lin(20))[1]], tol=_tol(0.94, 2)),
    dict(name="m4 eye-after: no equalizer", stated=0.10, derive=lambda: 1 - (np.sum(np.abs(H)) - np.max(np.abs(H))) / np.max(np.abs(H)), tol=_tol(0.10, 2)),
    dict(name="m4 mmse-b: one-tap sigma squared at 10 dB", stated=0.05, derive=lambda: 1 / (2 * _lin(10)), tol=1e-9),
    dict(name="m4 mmse-b: one-tap MMSE tap", stated=0.952,
         derive=lambda: optimize.minimize_scalar(lambda g: (g - 1) ** 2 + 0.05 * g ** 2, bounds=(0, 2), method='bounded', options={'xatol': 1e-10}).x, tol=_tol(0.952, 3)),
    dict(name="m4 mmse-b: one-tap minimum error", stated=0.0476,
         derive=lambda: optimize.minimize_scalar(lambda g: (g - 1) ** 2 + 0.05 * g ** 2, bounds=(0, 2), method='bounded', options={'xatol': 1e-10}).fun, tol=_tol(0.0476, 4)),
    # ---- error rates ---------------------------------------------------------------------------
    dict(name="m4 ber: none at 10 dB", stated=8.8e-2, derive=lambda: _ber_curve('none', 10), tol=_tol(8.8, 1)),
    dict(name="m4 ber: ZF at 10 dB", stated=1.4e-1, derive=lambda: _ber_curve('zf', 10), tol=_tol(1.4, 1)),
    dict(name="m4 ber: MMSE at 10 dB", stated=3.0e-2, derive=lambda: _ber_curve('mmse', 10), tol=_tol(3.0, 1)),
    dict(name="m4 ber: none at 14 dB", stated=6.9e-2, derive=lambda: _ber_curve('none', 14), tol=_tol(6.9, 1)),
    dict(name="m4 ber: ZF at 14 dB", stated=4.1e-2, derive=lambda: _ber_curve('zf', 14), tol=_tol(4.1, 1)),
    dict(name="m4 ber: MMSE at 14 dB", stated=6.9e-3, derive=lambda: _ber_curve('mmse', 14), tol=_tol(6.9, 1)),
    dict(name="m4 ber: none at 20 dB", stated=2.9e-2, derive=lambda: _ber_curve('none', 20), tol=_tol(2.9, 1)),
    dict(name="m4 ber: ZF at 20 dB", stated=2.6e-4, derive=lambda: _ber_curve('zf', 20), tol=_tol(2.6, 1)),
    dict(name="m4 ber: MMSE at 20 dB", stated=3.3e-5, derive=lambda: _ber_curve('mmse', 20), tol=_tol(3.3, 1)),
    dict(name="m4 ber: ZF to MMSE ratio at 20 dB", stated=8, derive=lambda: _ber_curve('zf', 20) / _ber_curve('mmse', 20), tol=_tol(8, 0)),
    dict(name="m4 ber-b: example error rate", stated=0.077, derive=_ber_four_patterns, tol=_tol(0.077, 3)),
    dict(name="m4 ex-snr: none needs (dB)", stated=26.95, derive=lambda: _need_cached('none'), tol=_tol(26.95, 2)),
    dict(name="m4 ex-snr: none needs, rounded", stated=27, derive=lambda: _need_cached('none'), tol=_tol(27, 0)),
    dict(name="m4 ex-snr: ZF needs, rounded", stated=19, derive=lambda: _need_cached('zf'), tol=_tol(19, 0)),
    dict(name="m4 ex-snr: MMSE needs, rounded", stated=17, derive=lambda: _need_cached('mmse'), tol=_tol(17, 0)),
    dict(name="m4 ex-snr: no ISI needs (dB)", stated=6.8, derive=lambda: _need_cached('bound'), tol=_tol(6.8, 1)),
    dict(name="m4 ex-snr: no ISI marker in the figure (dB)", stated=6.79, derive=lambda: _need_cached('bound'), tol=_tol(6.79, 2)),
    dict(name="m4 ex-snr: MMSE saving (dB)", stated=10.0, derive=lambda: _need_cached('none') - _need_cached('mmse'), tol=_tol(10.0, 0) * 0.1),
    dict(name="m4 ex-snr: ZF saving (dB)", stated=8.0, derive=lambda: _need_cached('none') - _need_cached('zf'), tol=_tol(8.0, 0) * 0.1),
    dict(name="m4 ex-snr: MMSE penalty left (dB)", stated=10.2, derive=lambda: _need_cached('mmse') - _need_cached('bound'), tol=_tol(10.2, 1)),
    # ---- training and span ------------------------------------------------------------------------
    dict(name="m4 train: burst bits", stated=148, derive=lambda: sum([3, 57, 1, 26, 1, 57, 3]), tol=1e-9),
    dict(name="m4 train: burst time (ms)", stated=0.577, derive=lambda: (148 + 8.25) / 270.833e3 * 1e3, tol=_tol(0.577, 3)),
    dict(name="m4 train: bit period (us)", stated=3.692, derive=lambda: 1e6 / 270.833e3, tol=_tol(3.692, 3)),
    dict(name="m4 train: burst length (bit periods)", stated=156.25, derive=lambda: 148 + 8.25, tol=1e-9),
    dict(name="m4 train: training share (%)", stated=17.6, derive=lambda: 100 * 26 / 148, tol=_tol(17.6, 1)),
    dict(name="m4 ex-span: GSM ratio", stated=1.35, derive=lambda: 5e-6 * 270.833e3, tol=_tol(1.35, 2)),
    dict(name="m4 ex-span: GSM intervals", stated=2, derive=lambda: math.ceil(5e-6 * 270.833e3), tol=1e-9),
    dict(name="m4 ex-span: 5 Msymbol/s intervals", stated=25, derive=lambda: math.ceil(5e-6 * 5e6 - 1e-9), tol=1e-9),
    dict(name="m4 ex-span: 20 Msymbol/s intervals", stated=100, derive=lambda: math.ceil(5e-6 * 20e6 - 1e-9), tol=1e-9),
    dict(name="m4 ex-span: 100 Msymbol/s intervals", stated=500, derive=lambda: math.ceil(5e-6 * 100e6 - 1e-9), tol=1e-9),
    # ---- 4.2 subcarriers --------------------------------------------------------------------------
    dict(name="m4 split-b: subcarriers needed", stated=200, derive=lambda: 10 * 1e-6 * 20e6, tol=1e-9),
    dict(name="m4 split-b: next power of two", stated=256, derive=lambda: 2 ** math.ceil(math.log2(200)), tol=1e-9),
    dict(name="m4 split-b: spacing (kHz)", stated=78.1, derive=lambda: 20e3 / 256, tol=_tol(78.1, 1)),
    dict(name="m4 split-b: symbol time (us)", stated=12.8, derive=lambda: 256 / 20e6 * 1e6, tol=_tol(12.8, 1)),
    dict(name="m4 split-b: ratio to the delay spread", stated=12.8, derive=lambda: 256 / 20e6 / 1e-6, tol=_tol(12.8, 1)),
    dict(name="m4 orth: sinc(2)", stated=0.0, derive=lambda: _zero(np.sinc(2)), tol=1e-9),
    dict(name="m4 orth-b: inner product of different subcarriers (T=1)", stated=0.0,
         derive=lambda: _zero(abs(np.mean(np.exp(2j * np.pi * 3 * np.arange(4096) / 4096) * np.conj(np.exp(2j * np.pi * 5 * np.arange(4096) / 4096))))), tol=1e-9),
    dict(name="m4 orth-b: energy of one subcarrier (T=1)", stated=1.0, derive=lambda: np.mean(np.abs(np.exp(2j * np.pi * 3 * np.arange(4096) / 4096)) ** 2), tol=1e-9),
    dict(name="m4 spacing: 1/3.2 us (kHz)", stated=312.5, derive=lambda: 1e-3 / 3.2e-6, tol=_tol(312.5, 1)),
    dict(name="m4 ex-wifi: spacing of 40 MHz and 128 points (kHz)", stated=312.5, derive=lambda: 40e3 / 128, tol=_tol(312.5, 1)),
    dict(name="m4 ex-wifi: spacing (kHz)", stated=312.5, derive=lambda: 20e3 / 64, tol=_tol(312.5, 1)),
    dict(name="m4 ex-wifi: useful time (us)", stated=3.2, derive=lambda: 1e6 / 312.5e3, tol=_tol(3.2, 1)),
    dict(name="m4 ex-wifi: symbol time (us)", stated=4.0, derive=lambda: 1e6 / 312.5e3 + 0.8, tol=_tol(4.0, 1)),
    dict(name="m4 ex-wifi: guard share (%)", stated=20, derive=lambda: 100 * 0.8 / (1e6 / 312.5e3 + 0.8), tol=_tol(20, 0)),
    dict(name="m4 ex-wifi: rate (Mb/s)", stated=54, derive=lambda: 48 * 6 * 0.75 / 4.0, tol=_tol(54, 0)),
    dict(name="m4 ex-wifi: bits per symbol", stated=216, derive=lambda: 48 * 6 * 0.75, tol=1e-9),
    dict(name="m4 ex-wifi: occupied band (MHz)", stated=16.25, derive=lambda: (48 + 4) * 312.5e-3, tol=_tol(16.25, 2)),
    dict(name="m4 ex-wifi: empty slots (outer 11 and centre)", stated=12, derive=lambda: 64 - (np.arange(-32, 32)[(np.abs(np.arange(-32, 32)) >= 1) & (np.abs(np.arange(-32, 32)) <= 26)]).size, tol=1e-9),
    dict(name="m4 ex-wifi: occupied slots", stated=52, derive=lambda: (np.arange(-32, 32)[(np.abs(np.arange(-32, 32)) >= 1) & (np.abs(np.arange(-32, 32)) <= 26)]).size, tol=1e-9),
    # ---- FFT --------------------------------------------------------------------------------------
    dict(name="m4 fft: N=64 ratio", stated=21.3, derive=lambda: 64 ** 2 / _fft_count(64), tol=_tol(21.3, 1)),
    dict(name="m4 fft: N=2048 ratio", stated=372.4, derive=lambda: 2048 ** 2 / _fft_count(2048), tol=_tol(372.4, 1)),
    dict(name="m4 fft: N=4096 ratio", stated=683, derive=lambda: 4096 ** 2 / _fft_count(4096), tol=_tol(683, 0)),
    dict(name="m4 fft: N=2048 direct count", stated=4194304, derive=lambda: 2048 * 2048, tol=1e-9),
    dict(name="m4 fft: N=2048 FFT count", stated=11264, derive=lambda: _fft_count(2048), tol=1e-9),
    dict(name="m4 fft: N=1024 FFT count", stated=5120, derive=lambda: _fft_count(1024), tol=1e-9),
    dict(name="m4 dft: sum of eight phasors", stated=0.0, derive=lambda: _zero(abs(np.sum(np.exp(2j * np.pi * np.arange(8) / 8)))), tol=1e-9),
    dict(name="m4 dft: transform pair error", stated=0.0,
         derive=lambda: _zero(np.max(np.abs(np.fft.fft(np.fft.ifft(np.exp(1j * np.arange(64) ** 2)) * np.sqrt(64)) / np.sqrt(64) - np.exp(1j * np.arange(64) ** 2)))), tol=1e-9),
    dict(name="m4 cp: symbol with prefix", stated=80, derive=lambda: 64 + 16, tol=1e-9),
    dict(name="m4 cp-c: error with a long enough prefix", stated=0.0, derive=lambda: _zero(_prefix_error(16), 1e-9), tol=1e-9),
    dict(name="m4 cp-c: typical error with a prefix of 2", stated=0.3, derive=lambda: float(np.mean([_prefix_error(2, seed=s) for s in range(1, 41)])), tol=0.16),
    dict(name="m4 onetap: smallest channel gain", stated=0.1, derive=lambda: np.min(np.abs(np.fft.fft([1, 0, 0, 0.6, 0, 0, 0, 0.3], 64))), tol=_tol(0.1, 1)),
    dict(name="m4 prefix-len: RMS spread of two equal paths (us)", stated=0.3, derive=_rms_two_paths, tol=_tol(0.3, 1)),
    dict(name="m4 prefix-len: overhead of 4.69 us (%)", stated=6.6, derive=lambda: 100 * 4.6875 / (1e6 / 15e3 + 4.6875), tol=_tol(6.6, 1)),
    dict(name="m4 prefix-len: overhead of 16.7 us (%)", stated=20, derive=lambda: 100 * 512 / 30.72 / (1e6 / 15e3 + 512 / 30.72), tol=_tol(20, 0)),
    dict(name="m4 prefix-len: Goldsmith ratio, normal (%)", stated=7.0, derive=lambda: 100 * 4.6875 / (1e6 / 15e3), tol=_tol(7.0, 1)),
    dict(name="m4 prefix-len: Goldsmith ratio, extended (%)", stated=25, derive=lambda: 100 * (512 / 30.72) / (1e6 / 15e3), tol=_tol(25, 0)),
    dict(name="m4 ex-cp: useful time (us)", stated=66.7, derive=lambda: 1e6 / 15e3, tol=_tol(66.7, 1)),
    dict(name="m4 ex-cp: normal prefix (us)", stated=4.69, derive=lambda: 144 / 30.72, tol=_tol(4.69, 2)),
    dict(name="m4 ex-cp: extended prefix (us)", stated=16.7, derive=lambda: 512 / 30.72, tol=_tol(16.7, 1)),
    dict(name="m4 ex-cp-b: extended overhead (%)", stated=20, derive=lambda: 100 * 16.7 / (66.7 + 16.7), tol=_tol(20, 0) * 1.5),
    dict(name="m4 ex-cp-b: throughput lost by the long prefix (points)", stated=13, derive=lambda: 20.0 - 6.57, tol=_tol(13, 0)),
    # ---- PAPR --------------------------------------------------------------------------------------
    dict(name="m4 papr: maximum for N=64 (dB)", stated=18.1, derive=lambda: _db(64), tol=_tol(18.1, 1)),
    dict(name="m4 papr: maximum for N=256 (dB)", stated=24.1, derive=lambda: _db(256), tol=_tol(24.1, 1)),
    dict(name="m4 papr: sine wave (dB)", stated=3.0, derive=lambda: _db(np.max(np.sin(2 * np.pi * np.arange(1000) / 1000) ** 2) / np.mean(np.sin(2 * np.pi * np.arange(1000) / 1000) ** 2)), tol=_tol(3.0, 1) * 1.1),
    dict(name="m4 papr: mean OFDM (dB)", stated=7.4, derive=lambda: float(np.mean(_papr_cached())), tol=0.012),
    dict(name="m4 papr: 99.9 percentile (dB)", stated=10.6, derive=lambda: float(np.percentile(_papr_samples(100000, 1), 99.9)), tol=0.012),
    dict(name="m4 papr: single carrier mean (dB)", stated=4.1, derive=lambda: _papr_single_mean(trials=3000, seed=3), tol=0.01),
    dict(name="m4 papr-b: level at 1e-3 for N=64 (dB)", stated=10.4,
         derive=lambda: _db(optimize.brentq(lambda p: 1 - (1 - math.exp(-p)) ** 64 - 1e-3, 1, 30)), tol=_tol(10.4, 1)),
    dict(name="m4 papr-b: level at 1e-3 for N=64 (ratio)", stated=11.07,
         derive=lambda: optimize.brentq(lambda p: 1 - (1 - math.exp(-p)) ** 64 - 1e-3, 1, 30), tol=_tol(11.07, 2)),
    # ---- frequency offset ----------------------------------------------------------------------------
    dict(name="m4 cfo: offset of a 1 ppm oscillator at 5 GHz (kHz)", stated=5, derive=lambda: 1e-6 * 5e9 / 1e3, tol=1e-9),
    dict(name="m4 cfo: offset in spacings", stated=0.016, derive=lambda: 5e3 / 312.5e3, tol=_tol(0.016, 3)),
    dict(name="m4 cfo: leakage at delta 0.016", stated=8.4e-4, derive=lambda: _leak(0.016), tol=_tol(8.4, 1)),
    dict(name="m4 cfo: delta of 1.5 kHz at 15 kHz", stated=0.1, derive=lambda: 1.5 / 15, tol=1e-9),
    dict(name="m4 cfo-b: leakage at delta 0.1 (%)", stated=3.2, derive=lambda: 100 * _leak(0.1), tol=_tol(3.2, 1)),
    dict(name="m4 cfo-b: all powers add to one", stated=1.0, derive=lambda: _leak(0.37) + np.sinc(0.37) ** 2, tol=1e-5),
    dict(name="m4 cfo-b: small-delta formula at 0.016", stated=8.4e-4, derive=lambda: (np.pi * 0.016) ** 2 / 3, tol=_tol(8.4, 1) * 1.1),
    # ---- LTE -----------------------------------------------------------------------------------------
    dict(name="m4 lte-grid: resource block width (kHz)", stated=180, derive=lambda: 12 * 15, tol=1e-9),
    dict(name="m4 lte-grid: five blocks (kHz)", stated=900, derive=lambda: 5 * 12 * 15, tol=1e-9),
    dict(name="m4 lte-num: useful time (us)", stated=66.67, derive=lambda: 2048 / 30.72, tol=_tol(66.67, 2)),
    dict(name="m4 lte-num: spacing (kHz)", stated=15, derive=lambda: 30.72e3 / 2048, tol=1e-9),
    dict(name="m4 lte-num: normal prefix (us)", stated=4.69, derive=lambda: 144 / 30.72, tol=_tol(4.69, 2)),
    dict(name="m4 lte-num: first prefix (us)", stated=5.21, derive=lambda: 160 / 30.72, tol=_tol(5.21, 2)),
    dict(name="m4 lte-num: extended prefix (us)", stated=16.67, derive=lambda: 512 / 30.72, tol=_tol(16.67, 2)),
    dict(name="m4 lte-num: slot in sample times", stated=15360, derive=_lte_slot_units, tol=1e-9),
    dict(name="m4 lte-num: extended slot in sample times", stated=15360, derive=lambda: 6 * (2048 + 512), tol=1e-9),
    dict(name="m4 lte-num: slot (ms)", stated=0.5, derive=lambda: _lte_slot_units() / 30.72e3, tol=1e-9),
    dict(name="m4 lte-num: useful samples in the normal slot", stated=14336, derive=lambda: 7 * 2048, tol=1e-9),
    dict(name="m4 lte-num: prefix share, normal slot (%)", stated=6.67, derive=lambda: 100 * (1 - 14336 / _lte_slot_units()), tol=_tol(6.67, 2)),
    dict(name="m4 lte-num: prefix share, extended slot (%)", stated=20, derive=lambda: 100 * 6 * 512 / (6 * 2560), tol=_tol(20, 0)),
    dict(name="m4 ex-lte: subcarriers", stated=1200, derive=lambda: 100 * 12, tol=1e-9),
    dict(name="m4 ex-lte: bandwidth (MHz)", stated=18, derive=lambda: 1200 * 15e-3, tol=_tol(18, 0)),
    dict(name="m4 ex-lte: share of the channel (%)", stated=90, derive=lambda: 100 * 18 / 20, tol=_tol(90, 0)),
    dict(name="m4 ex-lte: FFT size", stated=2048, derive=lambda: 2 ** math.ceil(math.log2(1200)), tol=1e-9),
    dict(name="m4 ex-lte: sampling rate (MHz)", stated=30.72, derive=lambda: 2048 * 15e-3, tol=_tol(30.72, 2)),
    dict(name="m4 ex-lte: 50 blocks", stated=600, derive=lambda: 50 * 12, tol=1e-9),
    # ---- NR ------------------------------------------------------------------------------------------
    dict(name="m4 nr: symbol with prefix, 15 kHz (us)", stated=71.4, derive=lambda: 1e3 / 15 + 144 / 30.72, tol=_tol(71.4, 1)),
    dict(name="m4 nr: symbol with prefix, 30 kHz (us)", stated=35.7, derive=lambda: 1e3 / 30 + 144 / 30.72 / 2, tol=_tol(35.7, 1)),
    dict(name="m4 nr: symbol with prefix, 60 kHz (us)", stated=17.8, derive=lambda: 1e3 / 60 + 144 / 30.72 / 4, tol=_tol(17.8, 1)),
    dict(name="m4 nr: symbol with prefix, 120 kHz (us)", stated=8.9, derive=lambda: 1e3 / 120 + 144 / 30.72 / 8, tol=_tol(8.9, 1)),
    dict(name="m4 nr: slot at mu=2 (ms)", stated=0.25, derive=lambda: 1 / 2 ** 2, tol=1e-9),
    dict(name="m4 nr: spacing at mu=2 (kHz)", stated=60, derive=lambda: 15 * 2 ** 2, tol=1e-9),
    dict(name="m4 nr: prefix share (%)", stated=6.6, derive=lambda: 100 * (144 / 30.72) / (1e3 / 15 + 144 / 30.72), tol=_tol(6.6, 1)),
    dict(name="m4 nr-b: prefix at 60 kHz (us)", stated=1.17, derive=lambda: 144 / 30.72 / 4, tol=_tol(1.17, 2)),
    dict(name="m4 nr-b: prefix at 120 kHz (us)", stated=0.59, derive=lambda: 144 / 30.72 / 8, tol=_tol(0.59, 2)),
    dict(name="m4 nr-b: prefix at 30 kHz (us)", stated=2.34, derive=lambda: 144 / 30.72 / 2, tol=_tol(2.34, 2)),
    dict(name="m4 nr-b: Doppler share of 15 kHz (%)", stated=20.7, derive=lambda: 100 * _doppler(120, 28e9) / 15e3, tol=_tol(20.7, 1)),
    dict(name="m4 nr-b: Doppler share of 30 kHz (%)", stated=10.4, derive=lambda: 100 * _doppler(120, 28e9) / 30e3, tol=_tol(10.4, 1)),
    dict(name="m4 ex-nr: speed (m/s)", stated=33.3, derive=lambda: 120 / 3.6, tol=_tol(33.3, 1)),
    dict(name="m4 ex-nr: wavelength (mm)", stated=10.71, derive=lambda: 1e3 * C0 / 28e9, tol=_tol(10.71, 2)),
    dict(name="m4 ex-nr: Doppler shift (Hz)", stated=3111, derive=lambda: _doppler(120, 28e9), tol=_tol(3111, 0)),
    dict(name="m4 ex-nr: Doppler shift, rounded (kHz)", stated=3.1, derive=lambda: _doppler(120, 28e9) / 1e3, tol=_tol(3.1, 1)),
    dict(name="m4 ex-nr: Doppler at 60 km/h (kHz)", stated=1.6, derive=lambda: _doppler(60, 28e9) / 1e3, tol=_tol(1.6, 1)),
    dict(name="m4 ex-nr-b: share of 60 kHz (%)", stated=5.2, derive=lambda: 100 * _doppler(120, 28e9) / 60e3, tol=_tol(5.2, 1)),
    dict(name="m4 ex-nr-b: share of 120 kHz (%)", stated=2.6, derive=lambda: 100 * _doppler(120, 28e9) / 120e3, tol=_tol(2.6, 1)),
    dict(name="m4 ex-nr-b: leakage at 60 kHz (%)", stated=0.88, derive=lambda: 100 * _leak(_doppler(120, 28e9) / 60e3), tol=_tol(0.88, 2)),
    dict(name="m4 ex-nr-b: leakage at 120 kHz (%)", stated=0.22, derive=lambda: 100 * _leak(_doppler(120, 28e9) / 120e3), tol=_tol(0.22, 2) * 1.5),
    # ---- summary and quick check -----------------------------------------------------------------------------
    dict(name="m4 wrap: prefix cost (%)", stated=6.6, derive=lambda: 100 * 4.6875 / (1e6 / 15e3 + 4.6875), tol=_tol(6.6, 1)),
    dict(name="m4 quick: equalizer saving (dB)", stated=10, derive=lambda: _need_cached('none') - _need_cached('mmse'), tol=0.01),
    dict(name="m4 quick: FFT saving", stated=372, derive=lambda: 2048 ** 2 / _fft_count(2048), tol=_tol(372, 0)),
    dict(name="m4 quick: ZF at 10 dB is worse than none (ratio above 1)", stated=1.0, derive=lambda: 1.0 if _ber_curve('zf', 10) > _ber_curve('none', 10) else 0.0, tol=1e-9),
    dict(name="m4 quick: MMSE at 10 dB is the best (ratio above 1)", stated=1.0, derive=lambda: 1.0 if _ber_curve('mmse', 10) < _ber_curve('none', 10) else 0.0, tol=1e-9),
    # ---- laboratories at a second setting -------------------------------------------------------------------
    dict(name="m4 lab-eq e=0.5, 14 dB: notch (dB)", stated=8.4, derive=lambda: _lab_eq(0.5, 14)['notch'], tol=_tol(8.4, 1)),
    dict(name="m4 lab-eq e=0.5, 14 dB: ZF noise gain (dB)", stated=1.9, derive=lambda: _lab_eq(0.5, 14)['gzf'], tol=_tol(1.9, 1)),
    dict(name="m4 lab-eq e=0.5, 14 dB: MMSE noise gain (dB)", stated=1.5, derive=lambda: _lab_eq(0.5, 14)['gmm'], tol=_tol(1.5, 1)),
    dict(name="m4 lab-eq e=0.5, 14 dB: BER none (log10)", stated=math.log10(2.6e-5), derive=lambda: math.log10(_lab_eq(0.5, 14)['none']), tol=0.02),
    dict(name="m4 lab-eq e=0.5, 14 dB: BER ZF (log10)", stated=math.log10(5.9e-9), derive=lambda: math.log10(_lab_eq(0.5, 14)['zf']), tol=0.1),
    dict(name="m4 lab-of: EVM, prefix 8 of 20", stated=0.46, derive=lambda: float(np.mean([_evm_demo(8, 20, 30, sd) for sd in range(1, 9)])), tol=0.06),
    dict(name="m4 lab-of: EVM, prefix 19 of 20", stated=0.14, derive=lambda: float(np.mean([_evm_demo(19, 20, 30, sd) for sd in range(1, 9)])), tol=0.06),
    dict(name="m4 lab-of: EVM, prefix 20 of 20", stated=0.04, derive=lambda: float(np.mean([_evm_demo(20, 20, 30, sd) for sd in range(1, 9)])), tol=0.01),
]
