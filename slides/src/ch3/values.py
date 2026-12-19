"""Every number that Chapter 3 shows, computed in one place.
Run from slides/: python3 src/ch3/values.py   (prints each value and checks it against its source)
Source: Goldsmith, Wireless Communications (2005), Ch 6 (AWGN error rates), Ch 7 (diversity). The formulas used here
(BPSK/QPSK Q(sqrt(2 g)), 16-QAM exact Gray expression, Rayleigh averages, MRC/EGC/SC averages) are the book's; the numbers are
computed here and every curve is also checked by Monte Carlo simulation."""
import math, random
import numpy as np
from math import exp, sqrt, pi, comb
from scipy.special import erfc

C = 3e8


def db(x): return 10 * math.log10(x)
def lin(x): return 10 ** (x / 10)
def lam(f): return C / f
def Q(x): return 0.5 * erfc(np.asarray(x) / sqrt(2)) if np.ndim(x) else float(0.5 * erfc(x / sqrt(2)))


# ---------------------------------------------------------------- AWGN bit error rates (g = Eb/N0, linear)
def ber_bpsk(g): return Q(np.sqrt(2 * g))                         # BPSK and QPSK (per bit, Gray mapping)
def ber_16qam(g):
    """16-QAM, Gray labels, exact for AWGN: two 4-PAM axes, a = sqrt(0.8 g) with g = Eb/N0."""
    a = np.sqrt(0.8 * g)
    return 0.75 * Q(a) + 0.5 * Q(3 * a) - 0.25 * Q(5 * a)


AWGN = {'BPSK': ber_bpsk, 'QPSK': ber_bpsk, '16-QAM': ber_16qam}
BITS = {'BPSK': 1, 'QPSK': 2, '16-QAM': 4}


# ---------------------------------------------------------------- Rayleigh average bit error rates (g = average Eb/N0)
def rayleigh_bpsk(g):
    mu = sqrt(g / (1 + g)); return 0.5 * (1 - mu)


def _avg(ber, g, n=1, comb_pdf=None):
    """Average ber(x) over an SNR density by numerical integration on a log grid (x = SNR / average)."""
    xs = np.logspace(-9, 2.2, 20000)
    pdf = comb_pdf(xs) if comb_pdf else np.exp(-xs)
    f = np.asarray(ber(g * xs)) * pdf * xs                    # d(ln x) measure
    return float(np.trapezoid(f, np.log(xs)))


def rayleigh_16qam(g): return _avg(ber_16qam, g)


def mrc_bpsk(g, n):
    """Average BPSK BER with n-branch MRC, i.i.d. Rayleigh branches, average SNR g per branch."""
    mu = sqrt(g / (1 + g))
    return ((1 - mu) / 2) ** n * sum(comb(n - 1 + k, k) * ((1 + mu) / 2) ** k for k in range(n))


def egc2_bpsk(g):
    """Two-branch equal-gain combining, BPSK, Rayleigh (Goldsmith 2005, Ch 7)."""
    return 0.5 * (1 - sqrt(1 - 1 / (1 + g) ** 2))


def sc_bpsk(g, n):
    """Average BPSK BER with selection among n i.i.d. Rayleigh branches."""
    pdf = lambda x: n * np.exp(-x) * (1 - np.exp(-x)) ** (n - 1)
    return _avg(ber_bpsk, g, comb_pdf=pdf)


def need(ber_fn, target):
    """SNR (dB) at which ber_fn(linear snr) = target, by bisection on a log grid."""
    lo, hi = -10.0, 80.0
    for _ in range(100):
        mid = (lo + hi) / 2
        if ber_fn(lin(mid)) > target: lo = mid
        else: hi = mid
    return (lo + hi) / 2


# ---------------------------------------------------------------- outage and average SNR gains
def p_out(gap_db):
    """Rayleigh outage: P(SNR < threshold) when the average SNR is gap_db above the threshold."""
    return 1 - exp(-lin(-gap_db))


def p_out_n(gap_db, n):
    """Selection among n independent Rayleigh branches: all branches below the threshold."""
    return p_out(gap_db) ** n


def gain_sc(n): return sum(1 / k for k in range(1, n + 1))     # average SNR of the selected branch / branch average
def gain_egc(n): return 1 + (n - 1) * pi / 4
def gain_mrc(n): return float(n)


def j0(x):
    n = 400
    return sum(math.cos(x * math.sin(pi * (i + 0.5) / n)) for i in range(n)) / n


# ---------------------------------------------------------------- Monte Carlo
def mc_ber(mod, g_db, fading='awgn', n=1, comb='mrc', N=400000, seed=1):
    """Simulated bit error rate. mod: BPSK or 16-QAM (Gray). fading: awgn or rayleigh. g_db: average Eb/N0 per branch."""
    rng = np.random.default_rng(seed)
    g = lin(g_db)
    b = BITS[mod]
    if mod == 'BPSK':
        bits = rng.integers(0, 2, N); s = (2 * bits - 1).astype(float)
        es = 1.0
    else:                                                       # 16-QAM: two 4-PAM axes, Gray-coded levels
        bi = rng.integers(0, 2, (N, 4))
        lv = lambda b1, b0: np.select([(b1 == 0) & (b0 == 0), (b1 == 0) & (b0 == 1), (b1 == 1) & (b0 == 1), (b1 == 1) & (b0 == 0)], [-3, -1, 1, 3])
        s = lv(bi[:, 0], bi[:, 1]) + 1j * lv(bi[:, 2], bi[:, 3]); es = 10.0
    n0 = es / (b * g)                                           # Eb = Es / bits per symbol
    def noise(shape):
        sd = sqrt(n0 / 2)
        return rng.normal(0, sd, shape) + 1j * rng.normal(0, sd, shape) if mod != 'BPSK' else rng.normal(0, sqrt(n0 / 2), shape)
    if fading == 'awgn':
        r = s + noise(N)
        z = r
    else:
        h = (rng.normal(0, sqrt(.5), (n, N)) + 1j * rng.normal(0, sqrt(.5), (n, N)))
        nz = (rng.normal(0, sqrt(n0 / 2), (n, N)) + 1j * rng.normal(0, sqrt(n0 / 2), (n, N)))
        if mod == 'BPSK': nz = nz.real * 1 + 0j
        r = h * s + nz if mod != 'BPSK' else h * s + (rng.normal(0, sqrt(n0 / 2), (n, N)) + 1j * rng.normal(0, sqrt(n0 / 2), (n, N)))
        if mod == 'BPSK':
            # complex noise with total power n0, signal energy 1: Eb/N0 = 1/n0 ; real part of the co-phased output is used
            nz = rng.normal(0, sqrt(n0 / 2), (n, N)) + 1j * rng.normal(0, sqrt(n0 / 2), (n, N))
            r = h * s + nz
        if comb == 'mrc': z = (np.conj(h) * r).sum(0)
        elif comb == 'egc': z = (np.conj(h) / np.abs(h) * r).sum(0)
        else:
            k = np.abs(h).argmax(0); idx = np.arange(N)
            z = np.conj(h[k, idx]) * r[k, idx]
        if mod != 'BPSK':                                        # scale so the grid is again +-1, +-3
            if comb == 'mrc': z = z / (np.abs(h) ** 2).sum(0)
            elif comb == 'egc': z = z / np.abs(h).sum(0)
            else: z = z / np.abs(h[k, idx]) ** 2
    if mod == 'BPSK':
        return float(np.mean((z.real > 0) != (s > 0)))
    def dec(x):
        return np.select([x < -2, x < 0, x < 2], [-3, -1, 1], 3)
    sh, sq = dec(z.real), dec(z.imag)
    e = lambda x, y: np.mean((np.abs(x) != np.abs(y)) | ((x > 0) != (y > 0)))
    # bit errors: compare Gray bits
    def bits_of(v):
        return np.stack([(v > 0).astype(int), (np.abs(v) == 1).astype(int)])
    return float(np.mean(bits_of(sh) != bits_of(s.real)) / 2 + np.mean(bits_of(sq) != bits_of(s.imag)) / 2)


# ---------------------------------------------------------------- numbers for the slides
TARGETS = (1e-3, 1e-5)
N_AWGN = {m: {t: need(AWGN[m], t) for t in TARGETS} for m in AWGN}
N_RAY = {'BPSK': {t: need(rayleigh_bpsk, t) for t in TARGETS}, '16-QAM': {t: need(rayleigh_16qam, t) for t in TARGETS}}
N_RAY['QPSK'] = N_RAY['BPSK']
N_MRC = {n: {t: need(lambda g, n=n: mrc_bpsk(g, n), t) for t in TARGETS} for n in (1, 2, 3, 4, 8)}
N_SC = {n: {t: need(lambda g, n=n: sc_bpsk(g, n), t) for t in (1e-3,)} for n in (1, 2, 4)}
N_EGC2 = {t: need(egc2_bpsk, t) for t in TARGETS}
OUT_GAP = {g: p_out(g) for g in (10, 20, 30)}
GAIN_DB = {'SC': {n: db(gain_sc(n)) for n in (2, 4)}, 'EGC': {n: db(gain_egc(n)) for n in (2, 4)}, 'MRC': {n: db(gain_mrc(n)) for n in (2, 4)}}
SPACING_ZERO = 2.405 / (2 * pi)                                # first zero of J0, in wavelengths
EX_SPACING = {f: lam(f) * 0.5 for f in (0.9e9, 2.0e9, 3.5e9)}  # half a wavelength, metres


# share of the Rayleigh BPSK average BER (average SNR 20 dB) that comes from each band of instantaneous SNR (dB around the average)
BANDS = [(-60, -20), (-20, -10), (-10, 0), (0, 10), (10, 60)]


def band_share(avg_db=20.0):
    xs = np.logspace(-9, 2.2, 60000)
    f = ber_bpsk(lin(avg_db) * xs) * np.exp(-xs) * xs
    out = []
    for a, b in BANDS:
        m = (xs >= lin(a)) & (xs < lin(b))
        out.append(float(np.trapezoid(f[m], np.log(xs[m]))))
    tot = sum(out)
    return [o / tot for o in out], tot


SHARE, SHARE_TOT = band_share()
TIME_SHARE = [exp(-lin(a)) * 0 + (1 - exp(-lin(b))) - (1 - exp(-lin(a))) if a > -60 else 1 - exp(-lin(b)) for a, b in BANDS]   # fraction of time in each band
TIME_SHARE[-1] = exp(-lin(10))
# average BER at 10, 20, 30 dB for AWGN and Rayleigh (BPSK)
BER_AT = {g: (ber_bpsk(lin(g)), rayleigh_bpsk(lin(g))) for g in (10, 20, 30)}
EX2 = dict(snr=15.0, target=1e-3)                                   # Example 2: QPSK link at 15 dB average SNR
EX2['short'] = N_RAY['QPSK'][1e-3] - EX2['snr']; EX2['spare'] = EX2['snr'] - N_AWGN['QPSK'][1e-3]
EX3 = dict(avg=25.0, thr=10.0); EX3['p'] = p_out(EX3['avg'] - EX3['thr'])            # Example 3: outage reading
EX5 = dict(n=3.0); EX5['save'] = N_MRC[1][1e-3] - N_MRC[2][1e-3]; EX5['range'] = 10 ** (EX5['save'] / (10 * EX5['n']))
EX4_WALK = dict(v=5 / 3.6, f=0.9e9); EX4_WALK['fd'] = EX4_WALK['v'] / lam(EX4_WALK['f']); EX4_WALK['Tc'] = 1 / EX4_WALK['fd']
PRACT = {n: N_MRC[n][1e-3] for n in (1, 2, 4)}                       # practice key: SNR needed at 1e-3
PRACT_LINK = 8.0


if __name__ == '__main__':
    assert abs(ber_bpsk(lin(9.6)) - 1e-5) < 3e-6 and abs(ber_bpsk(lin(6.8)) - 1e-3) < 2e-4
    # Monte Carlo against the formulas
    for g in (4, 8):
        assert abs(mc_ber('BPSK', g) - ber_bpsk(lin(g))) < 0.1 * ber_bpsk(lin(g)) + 1e-4
    for g in (8, 11):                                          # 16-QAM needs more SNR for the same error rate
        th = ber_16qam(lin(g)); mc = mc_ber('16-QAM', g, N=1000000)
        assert abs(mc - th) < 0.1 * th, (g, mc, th)
    for g in (10, 20):
        for n, f in ((1, lambda x: rayleigh_bpsk(x)), (2, lambda x: mrc_bpsk(x, 2))):
            th = f(lin(g)); mc = mc_ber('BPSK', g, 'rayleigh', n, N=1000000)
            assert abs(mc - th) < 0.12 * th + 5e-5, ('mrc', g, n, mc, th)
        th = egc2_bpsk(lin(g)); mc = mc_ber('BPSK', g, 'rayleigh', 2, 'egc', N=1000000)
        assert abs(mc - th) < 0.12 * th + 5e-5, ('egc', g, mc, th)
        th = sc_bpsk(lin(g), 2); mc = mc_ber('BPSK', g, 'rayleigh', 2, 'sc', N=1000000)
        assert abs(mc - th) < 0.12 * th + 5e-5, ('sc', g, mc, th)
    for g in (4, 8):                                           # four branches: MRC and selection
        th = mrc_bpsk(lin(g), 4); mc = mc_ber('BPSK', g, 'rayleigh', 4, N=2000000)
        assert abs(mc - th) < 0.12 * th + 3e-5, ('mrc4', g, mc, th)
        th = sc_bpsk(lin(g), 4); mc = mc_ber('BPSK', g, 'rayleigh', 4, 'sc', N=2000000)
        assert abs(mc - th) < 0.12 * th + 3e-5, ('sc4', g, mc, th)
    th = mrc_bpsk(lin(2), 8); mc = mc_ber('BPSK', 2, 'rayleigh', 8, N=2000000)                # eight branches, one point
    assert abs(mc - th) < 0.1 * th + 3e-5, ('mrc8', mc, th)
    th = rayleigh_16qam(lin(20)); mc = mc_ber('16-QAM', 20, 'rayleigh', 1, N=1000000)
    assert abs(mc - th) < 0.1 * th, (mc, th)
    assert abs(rayleigh_bpsk(lin(20)) - 0.5 * (1 - sqrt(100 / 101))) < 1e-12 and abs(rayleigh_bpsk(lin(20)) - 1 / (4 * 100)) < 3e-5
    # average SNR gains by simulation
    rng = np.random.default_rng(3); X = rng.exponential(1, (4, 400000))
    assert abs(X[:2].max(0).mean() - gain_sc(2)) < 0.01 and abs(X.max(0).mean() - gain_sc(4)) < 0.015
    H = np.sqrt(X)
    assert abs(((H[:2].sum(0)) ** 2 / 2).mean() - gain_egc(2)) < 0.015 and abs(((H.sum(0)) ** 2 / 4).mean() - gain_egc(4)) < 0.03
    assert abs(X.sum(0).mean() - 4) < 0.02
    assert abs(OUT_GAP[10] - 0.09516) < 1e-4 and abs(OUT_GAP[20] - 0.00995) < 1e-5
    assert abs(j0(2.405) < 5e-3) and abs(SPACING_ZERO - 0.383) < 1e-3
    assert abs(sum(TIME_SHARE) - 1) < 1e-6
    assert abs(sum(SHARE) - 1) < 1e-9 and abs(SHARE_TOT - rayleigh_bpsk(lin(20))) < 2e-6 * 10 + 1e-5 * rayleigh_bpsk(lin(20)), (SHARE_TOT, rayleigh_bpsk(lin(20)))
    assert abs(N_RAY['16-QAM'][1e-3] - N_RAY['QPSK'][1e-3] - 2.98) < 0.03     # an independent Codex calculation gave 2.98 dB
    assert abs(N_RAY['BPSK'][1e-3] - 24.0) < 0.1 and abs(N_RAY['BPSK'][1e-5] - 44.0) < 0.1     # textbook rule: 1/(4 SNR)
    assert abs(EX3['p'] - 0.0311) < 5e-4 and abs(EX5['range'] - 2.69) < 0.02
    for name in ('SHARE', 'TIME_SHARE', 'BER_AT', 'EX2', 'EX3', 'EX4_WALK', 'EX5', 'N_AWGN', 'N_RAY', 'N_MRC', 'N_SC', 'N_EGC2', 'OUT_GAP', 'GAIN_DB', 'EX_SPACING'):
        print(name, globals()[name])
    print('all checks passed')
