"""Re-derives every number stated in the Chapter 4 practice solutions.

Each entry of CHECKS reaches a stated number by a route the worked solution
does not take: the ISI samples by enumerating symbol patterns and by
convolving a random symbol stream with the channel, the equalizer taps by an
augmented least-squares solve instead of the normal equations, the noise
gain as a numerical integral of |G|^2 over the band, the error rates by a
seeded simulation of the actual received signal, the subcarrier gains by
building an OFDM symbol with a cyclic prefix and passing it through the
channel, the slot arithmetic by laying out the samples, and the leakage of a
frequency offset as a sum of sinc^2 terms.

A check carries `dp` when the solution prints the number rounded to that
many decimal places, `abs` for a Monte Carlo estimate, and `tol` (relative)
otherwise.

Run from verify/:  ../.venv/bin/python drills_m4.py
"""

import itertools
import math
import sys

import numpy as np
from scipy import integrate, optimize
from scipy.stats import norm

DEFAULT_TOL = 5e-3
C0 = 3e8                               # the course takes c = 3e8 m/s
TU = 1 / 30.72e6                       # the LTE basic time unit, s

# ── generic tools ──────────────────────────────────────────────────────────


def db(ratio):
    """A power ratio in dB."""
    return 10 * math.log10(ratio)


def patterns(k):
    """Every pattern of k interfering BPSK symbols."""
    return list(itertools.product([1, -1], repeat=k))


def sample_values(c, d):
    """Noise-free decision samples for a_n = +1, one per pattern of the others."""
    others = [x for i, x in enumerate(c) if i != d]
    return [c[d] + sum(s * x for s, x in zip(p, others)) for p in patterns(len(others))]


def tap_matrix(h, n_taps):
    """The n_taps x (n_taps+len(h)-1) matrix whose rows are shifted copies of h."""
    m = len(h)
    mat = np.zeros((n_taps, n_taps + m - 1))
    for i in range(n_taps):
        mat[i, i:i + m] = h
    return mat


def eq_taps(h, n_taps, d, s2):
    """Taps that minimise ||H^T g - e_d||^2 + s2 ||g||^2, found as one stacked
    least-squares problem [H^T; sqrt(s2) I] g = [e_d; 0], not by the normal equations."""
    hm = tap_matrix(np.asarray(h, float), n_taps)
    e = np.zeros(hm.shape[1])
    e[d] = 1
    a = np.vstack([hm.T, math.sqrt(s2) * np.eye(n_taps)])
    b = np.concatenate([e, np.zeros(n_taps)])
    return np.linalg.lstsq(a, b, rcond=None)[0]


def mse(g, h, d, s2):
    """Distortion plus noise of taps g on channel h, from the convolution."""
    c = np.convolve(g, h)
    e = np.zeros(len(c))
    e[d] = 1
    return float(np.sum((c - e) ** 2) + s2 * np.sum(np.asarray(g) ** 2))


def noise_gain_integral(g):
    """(1/2pi) * integral of |G(w)|^2 over the band, numerically (Parseval's other side)."""
    g = np.asarray(g, float)
    f = lambda w: abs(np.sum(g * np.exp(-1j * w * np.arange(len(g))))) ** 2
    return integrate.quad(f, -math.pi, math.pi, limit=400)[0] / (2 * math.pi)


def simulate_ber(h, g, sigma, n=3_000_000, seed=5):
    """Bit error rate of BPSK through channel h, noise sigma, equalizer g and
    the decision delay that the main tap of g*h sets, by simulation."""
    rng = np.random.default_rng(seed)
    a = rng.choice([-1.0, 1.0], n)
    y = np.convolve(a, h)[:n] + sigma * rng.standard_normal(n)
    z = np.convolve(y, g)[:n]
    d = int(np.argmax(np.abs(np.convolve(g, h))))
    return float(np.mean(np.sign(z[d + 50:]) != a[50:n - d]))


def qsf(x):
    """The Gaussian tail Q(x)."""
    return float(norm.sf(x))


def ofdm_gains(h, n, mu, seed=3):
    """Pass one OFDM symbol with a cyclic prefix of mu samples through h and
    return Y[k]/X[k] for every subcarrier, with the DFT unscaled."""
    rng = np.random.default_rng(seed)
    x_freq = rng.choice([1, -1], n) + 1j * rng.choice([1, -1], n)
    x = np.fft.ifft(x_freq)
    tx = np.concatenate([rng.standard_normal(mu) + 0j, x[-mu:], x])   # a previous symbol tail, then this one
    rx = np.convolve(tx, h)[:len(tx)]
    y = rx[2 * mu:2 * mu + n]
    return np.fft.fft(y) / x_freq


def leakage_sum(delta, m_max=400_000):
    """sum over m != 0 of sinc^2(m + delta), the power that leaks to other subcarriers."""
    m = np.arange(-m_max, m_max + 1)
    m = m[m != 0]
    return float(np.sum(np.sinc(m + delta) ** 2))


# ── D4-01 ──────────────────────────────────────────────────────────────────
H1 = [1, -0.5, 0.2]
Y1 = dict(zip(patterns(2), sample_values(H1, 0)))
RNG1 = np.random.default_rng(1)
A1 = RNG1.choice([-1.0, 1.0], 2_000_000)
ISI1 = np.convolve(A1, H1)[2:len(A1)] - A1[2:]                 # the received sample minus the symbol
KAPPA1 = float(np.mean(ISI1 ** 2))
SNR1 = 10 ** 1.5
SINR1 = SNR1 * 1.0 / (1.0 + KAPPA1 * SNR1)                    # Pr/(N + I) with Pr = 1, N = 1/SNR

# ── D4-02 ──────────────────────────────────────────────────────────────────
SIG2, TMAX2, RS2 = 8e-6, 25e-6, 2e6
RMAX2 = optimize.brentq(lambda r: 1 / r - 10 * SIG2, 1, 1e7)
N2 = next(2 ** k for k in range(20) if 2 ** k / RS2 >= 10 * SIG2)

# ── D4-03 ──────────────────────────────────────────────────────────────────
H3, S3 = [0.3, 1, 0.4], 0.25
Y3 = sample_values(H3, 1)
PB3 = float(np.mean([qsf(y / S3) for y in Y3]))
PB3_SIM = simulate_ber(H3, [1.0], S3, n=4_000_000)

# ── D4-04 ──────────────────────────────────────────────────────────────────
LAM4 = C0 / 900e6
T4 = 500 / 400e3
FD4 = optimize.brentq(lambda f: 0.2 / f - T4, 1, 1e6)       # 0.2 Tc = training time
V4 = FD4 * LAM4
T4B = 40 / 400e3
FD4B = optimize.brentq(lambda f: 0.2 / f - T4B, 1, 1e7)
FD4ERR = optimize.brentq(lambda f: 1 / f - T4, 1, 1e7)       # the error: Tc = training time

# ── D4-05 ──────────────────────────────────────────────────────────────────
G5 = np.array([(-0.4) ** i for i in range(3)])
C5 = np.convolve(G5, [1, 0.4])
NG5_INF = noise_gain_integral([(-0.4) ** i for i in range(200)])

# ── D4-06 ──────────────────────────────────────────────────────────────────
def h6(f):
    """The piecewise real, positive channel response of D4-06, f in Hz."""
    f = abs(f)
    return 1.0 if f < 5e3 else 0.8 if f < 10e3 else 0.4 if f < 15e3 else 0.0


N06 = 4e-10                                                   # two-sided noise density, W/Hz
BREAKS6 = [-15e3, -10e3, -5e3, 0, 5e3, 10e3, 15e3]
NIN6 = sum(integrate.quad(lambda f: N06, a, b)[0] for a, b in zip(BREAKS6, BREAKS6[1:]))
NOUT6 = sum(integrate.quad(lambda f: N06 / h6(f) ** 2, a, b)[0] for a, b in zip(BREAKS6, BREAKS6[1:]))
SIN6 = sum(integrate.quad(lambda f: h6(f) ** 2, a, b)[0] for a, b in zip(BREAKS6, BREAKS6[1:]))   # S0 = 1
SOUT6 = sum(integrate.quad(lambda f: (h6(f) / h6(f)) ** 2, a, b)[0] for a, b in zip(BREAKS6, BREAKS6[1:]))
RATIO6 = (SOUT6 / NOUT6) / (SIN6 / NIN6)
GSQ6 = NOUT6 / N06 / 10e3                                     # sum of |G|^2 over the three bands

# ── D4-07 ──────────────────────────────────────────────────────────────────
G7 = eq_taps([1, 0.5], 2, 0, 0.0)
C7 = np.convolve(G7, [1, 0.5])
G7R, C7R = np.round(G7, 4), np.round(C7, 4)

# ── D4-08 ──────────────────────────────────────────────────────────────────
W8 = np.linspace(0, math.pi, 200001)


def hmag(a):
    """|H(w)| of 1 + a e^{-jw} sampled densely over the band."""
    return np.abs(1 + a * np.exp(-1j * W8))


def notch_db(a):
    """Largest over smallest |H(w)| in dB, by a dense search over the band."""
    m = hmag(a)
    return 20 * math.log10(m.max() / m.min())


def zf_noise_gain(a):
    """Average of 1/|H(w)|^2 over the band, numerically."""
    return integrate.quad(lambda w: 1 / abs(1 + a * np.exp(-1j * w)) ** 2, -math.pi, math.pi, limit=400)[0] / (2 * math.pi)


def taps_needed(a):
    """The smallest L whose truncated inverse leaves a residual tap of at most 0.01, by convolution."""
    for n in range(1, 500):
        c = np.convolve([(-a) ** i for i in range(n)], [1, a])
        if np.max(np.abs(c[1:])) <= 0.01:
            return n
    return None


# ── D4-09 ──────────────────────────────────────────────────────────────────
def j9(g, s2):
    """Mean-square error of a one-tap equalizer on h0 = 0.5."""
    return (0.5 * g - 1) ** 2 + s2 * g * g


G9A = optimize.minimize_scalar(lambda g: j9(g, 0.05)).x
G9B = optimize.minimize_scalar(lambda g: j9(g, 0.5)).x
G9A_LS = float(eq_taps([0.5], 1, 0, 0.05)[0])                 # the same tap by a stacked least-squares solve
RNG9 = np.random.default_rng(91)
A9 = RNG9.choice([-1.0, 1.0], 2_000_000)
NU9 = math.sqrt(0.05) * RNG9.standard_normal(A9.size)
DIST9 = float(np.mean((G9A_LS * 0.5 * A9 - A9) ** 2))         # distortion of the received stream
NOISE9 = float(np.mean((G9A_LS * NU9) ** 2))                  # noise of the received stream

# ── D4-10 ──────────────────────────────────────────────────────────────────
G10 = eq_taps([1, 0.5], 2, 0, 0.05)
G10R = np.round(G10, 4)
C10R = np.round(np.convolve(G10R, [1, 0.5]), 4)
G10ERR = eq_taps([1, 0.5], 2, 0, 0.1)

# ── D4-11 ──────────────────────────────────────────────────────────────────
S11 = math.sqrt(0.05)
G11Z, G11M = np.array([1, -0.6]), np.array([0.866, -0.369])
C11M = np.convolve(G11M, [1, 0.6])
SO11Z = S11 * math.sqrt(np.sum(G11Z ** 2))
SO11M = S11 * math.sqrt(np.sum(G11M ** 2))
Y11M = sample_values(C11M, 0)          # patterns (+,+), (+,-), (-,+), (-,-)
PB11N = float(np.mean([qsf(y / S11) for y in sample_values([1, 0.6], 0)]))
PB11Z = float(np.mean([qsf(y / SO11Z) for y in sample_values(np.convolve(G11Z, [1, 0.6]), 0)]))
PB11M = float(np.mean([qsf(y / SO11M) for y in Y11M]))
SIM11 = {k: simulate_ber([1, 0.6], g, S11, n=6_000_000, seed=s)
         for k, g, s in [("none", [1.0], 21), ("zf", G11Z, 22), ("mmse", G11M, 23)]}

# ── D4-12 ──────────────────────────────────────────────────────────────────
G12A = eq_taps([1, -0.3], 1, 0, 0.1)
G12B = eq_taps([1, -0.3], 2, 0, 0.1)
G12BR = np.round(G12B, 4)
C12BR = np.round(np.convolve(G12BR, [1, -0.3]), 4)
G12AR = round(float(G12A[0]), 4)
C12B = np.convolve(G12B, [1, -0.3])                          # combined response from the solved taps
C12A = np.convolve(G12A, [1, -0.3])

# ── D4-13 ──────────────────────────────────────────────────────────────────
TN13 = 10 / 20e3                                             # subcarrier symbol time, s
EDGES13 = [k * (1.5 / TN13) for k in range(257)]             # band edges of 256 separate subcarriers
B13SEP = EDGES13[-1] - EDGES13[0]
SYM13 = np.zeros(4096, complex)
SYM13[np.r_[0:128, 4096 - 128:4096]] = 1                     # every used bin on
B13BINS = np.count_nonzero(SYM13) / TN13                     # occupied bins times the spacing

# ── D4-14 ──────────────────────────────────────────────────────────────────
FS14 = 5e6
N14 = next(2 ** k for k in range(20) if 2 ** k / FS14 >= 10 * 3e-6)
MU14 = int(np.ceil(10e-6 * FS14 - 1e-9))
SYMBOL14 = np.r_[np.ones(MU14), np.zeros(N14)]               # 1 marks a prefix sample
STREAM14 = np.tile(SYMBOL14, 1000)                           # one thousand symbols in a row
BITS14 = 1000 * 200 * 4                                      # bits they carry
RATE14 = BITS14 / (STREAM14.size / FS14)

# ── D4-15 ──────────────────────────────────────────────────────────────────
GRID15 = np.zeros(128, int)                                  # bits after coding on each FFT bin, x4
GRID15[:108 // 3] = 3                                        # one third BPSK at 3/4: 0.75 bit, times 4
GRID15[108 // 3:108] = 8                                           # 16-QAM at 1/2: 2 bits, times 4
BITS15B = GRID15.sum() / 4


def payload_grid15(n_used):
    """Coded bits on each of the 128 bins when n_used bins carry 64-QAM at rate 5/6."""
    g = np.zeros(128)
    g[:n_used] = np.log2(64) * 5 / 6
    return g


def payload15(n_used):
    """Payload bits of one symbol, summed over the laid-out grid."""
    return float(payload_grid15(n_used).sum())


def rate15(n_data, t_guard, n_sym=1000):
    """Rate of n_sym symbols of 64-QAM rate 5/6 on n_data bins, from a laid-out sample stream at 40 MHz."""
    samples = n_sym * (128 + round(t_guard * 40e6))
    return n_sym * payload15(n_data) / (samples / 40e6)


# ── D4-16 ──────────────────────────────────────────────────────────────────
HK16 = ofdm_gains([0.8, 0, 0, 0, 0.4], 16, 4)
MU16 = max(i for i, v in enumerate([0.8, 0, 0, 0, 0.4]) if v)  # the last non-zero tap

# ── D4-17 ──────────────────────────────────────────────────────────────────
NSC17 = 50 * 12
N17 = next(2 ** k for k in range(20) if 2 ** k >= NSC17)
FS17 = N17 * 15e3
CP17 = [round(160 * TU * FS17)] + [round(144 * TU * FS17)] * 6   # prefix samples, built from the Tu lengths
LAYOUT17 = np.concatenate([np.r_[np.ones(cp), np.zeros(N17)] for cp in CP17])   # 1 marks a prefix sample

# ── D4-18 ──────────────────────────────────────────────────────────────────
FS18 = 30.72e6                                               # sample at the basic rate, one sample per Tu
NORMAL18 = np.concatenate([np.r_[np.ones(cp), np.zeros(2048)] for cp in [160] + [144] * 6])
EXTENDED18 = np.concatenate([np.r_[np.ones(512), np.zeros(2048)] for _ in range(6)])
GRID18N = np.full((20 * 12, 7), 4)                           # bits on every element of 20 blocks
GRID18E = np.full((20 * 12, 6), 4)

# ── D4-19 ──────────────────────────────────────────────────────────────────
V19 = 300 / 3.6
LAM19 = C0 / 3.5e9
FD19 = V19 / LAM19
DEL19 = {m: FD19 / (15e3 * 2 ** m) for m in (0, 1, 2)}
LEAK19 = {m: leakage_sum(DEL19[m]) for m in (0, 1, 2)}

# ── D4-20 ──────────────────────────────────────────────────────────────────
GRID20 = np.ones((12, 14))              # one block pair: 12 subcarriers over both slots
GRID20[:, :3] = 0                       # control symbols carry no user data
RE20 = int(GRID20.sum())
PER_RB20 = RE20 * 6 * 0.75 / 1e-3 / 1e6  # Mb/s per block, 64-QAM at rate 0.75
NRB20 = next(n for n in range(1, 200) if n * PER_RB20 >= 20)


CHECKS = [
    # D4-01
    dict(name="D4-01 sample (+,+)", stated=0.7, dp=1, derive=lambda: Y1[(1, 1)]),
    dict(name="D4-01 sample (+,-)", stated=0.3, dp=1, derive=lambda: Y1[(1, -1)]),
    dict(name="D4-01 sample (-,+)", stated=1.7, dp=1, derive=lambda: Y1[(-1, 1)]),
    dict(name="D4-01 sample (-,-)", stated=1.3, dp=1, derive=lambda: Y1[(-1, -1)]),
    dict(name="D4-01 h1 squared", stated=0.25, dp=2, derive=lambda: H1[1] ** 2),
    dict(name="D4-01 h2 squared", stated=0.04, dp=2, derive=lambda: H1[2] ** 2),
    dict(name="D4-01 kappa from a simulated stream", stated=0.29, abs=3e-3, derive=lambda: KAPPA1),
    dict(name="D4-01 SINR ceiling", stated=3.45, dp=2, derive=lambda: 1 / KAPPA1),
    dict(name="D4-01 SINR ceiling in dB", stated=5.4, dp=1, derive=lambda: db(1 / KAPPA1)),
    dict(name="D4-01 SNR exponent", stated=1.5, dp=1, derive=lambda: 15 / 10),
    dict(name="D4-01 SNR linear", stated=31.6, dp=1, derive=lambda: SNR1),
    dict(name="D4-01 1/SNR", stated=0.0316, dp=4, derive=lambda: 1 / SNR1),
    dict(name="D4-01 SINR", stated=3.11, dp=2, derive=lambda: SINR1),
    dict(name="D4-01 SINR in dB", stated=4.9, dp=1, derive=lambda: db(SINR1)),
    dict(name="D4-01 ISI term of (+,-)", stated=-0.7, dp=1, derive=lambda: Y1[(1, -1)] - 1),
    dict(name="D4-01 squared ISI 0.3", stated=0.09, dp=2, derive=lambda: (Y1[(1, 1)] - 1) ** 2),
    dict(name="D4-01 squared ISI 0.7", stated=0.49, dp=2, derive=lambda: (Y1[(-1, 1)] - 1) ** 2),
    # D4-02
    dict(name="D4-02 smallest symbol time in us", stated=80, dp=0, derive=lambda: 1e6 / RMAX2),
    dict(name="D4-02 smallest symbol time in s", stated=80e-6, tol=1e-9, derive=lambda: 1 / RMAX2),
    dict(name="D4-02 largest rate in ksymbol/s", stated=12.5, dp=1, derive=lambda: RMAX2 / 1e3),
    dict(name="D4-02 symbol time in us", stated=0.5, dp=1, derive=lambda: 1e6 / RS2),
    dict(name="D4-02 Ts over sigma", stated=0.0625, dp=4, derive=lambda: (1 / RS2) / SIG2),
    dict(name="D4-02 symbols per delay spread", stated=16, dp=0, derive=lambda: SIG2 * RS2),
    dict(name="D4-02 echo span", stated=50, dp=0, derive=lambda: math.ceil(TMAX2 * RS2 - 1e-9)),
    dict(name="D4-02 N bound", stated=160, dp=0, derive=lambda: 10 * SIG2 * RS2),
    dict(name="D4-02 N", stated=256, dp=0, derive=lambda: N2),
    dict(name="D4-02 TN in us", stated=128, dp=0, derive=lambda: N2 / RS2 * 1e6),
    dict(name="D4-02 TN of N=128 in us", stated=64, dp=0, derive=lambda: 128 / RS2 * 1e6),
    # D4-03
    dict(name="D4-03 sample (+,-)", stated=0.9, dp=1, derive=lambda: Y3[1]),
    dict(name="D4-03 sample (-,+)", stated=1.1, dp=1, derive=lambda: Y3[2]),
    dict(name="D4-03 sample (+,+)", stated=1.7, dp=1, derive=lambda: Y3[0]),
    dict(name="D4-03 argument 6.8", stated=6.8, dp=1, derive=lambda: Y3[0] / S3),
    dict(name="D4-03 argument 3.6", stated=3.6, dp=1, derive=lambda: Y3[1] / S3),
    dict(name="D4-03 argument 4.4", stated=4.4, dp=1, derive=lambda: Y3[2] / S3),
    dict(name="D4-03 argument 1.2", stated=1.2, dp=1, derive=lambda: Y3[3] / S3),
    dict(name="D4-03 Q(6.8)", stated=5e-12, tol=0.15, derive=lambda: qsf(Y3[0] / S3)),
    dict(name="D4-03 Q(3.6)", stated=1.59e-4, tol=5e-3, derive=lambda: qsf(3.6)),
    dict(name="D4-03 Q(4.4)", stated=5.4e-6, tol=1e-2, derive=lambda: qsf(4.4)),
    dict(name="D4-03 Q(1.2)", stated=0.1151, dp=4, derive=lambda: qsf(1.2)),
    dict(name="D4-03 Pb", stated=0.0288, dp=4, derive=lambda: PB3),
    dict(name="D4-03 Pb by simulation", stated=0.0288, abs=4e-4, derive=lambda: PB3_SIM),
    dict(name="D4-03 Pb without ISI", stated=3.2e-5, tol=2e-2, derive=lambda: qsf(1 / S3)),
    dict(name="D4-03 ratio of the rates", stated=900, tol=0.05, derive=lambda: PB3 / qsf(1 / S3)),
    # D4-04
    dict(name="D4-04 training time in ms", stated=1.25, dp=2, derive=lambda: T4 * 1e3),
    dict(name="D4-04 training time in s", stated=1.25e-3, tol=1e-9, derive=lambda: T4),
    dict(name="D4-04 largest Doppler", stated=160, dp=0, derive=lambda: FD4),
    dict(name="D4-04 wavelength as a fraction", stated=1 / 3, tol=1e-9, derive=lambda: LAM4),
    dict(name="D4-04 speed in m/s", stated=53.33, dp=2, derive=lambda: V4),
    dict(name="D4-04 km/h factor", stated=3.6, dp=1, derive=lambda: 3600 / 1000),
    dict(name="D4-04 speed in km/h", stated=192, dp=0, derive=lambda: V4 * 3.6),
    dict(name="D4-04 fast training in ms", stated=0.1, dp=1, derive=lambda: T4B * 1e3),
    dict(name="D4-04 fast training in s", stated=0.1e-3, tol=1e-9, derive=lambda: T4B),
    dict(name="D4-04 fast Doppler", stated=2000, dp=0, derive=lambda: FD4B),
    dict(name="D4-04 fast speed in m/s", stated=666.7, dp=1, derive=lambda: FD4B * LAM4),
    dict(name="D4-04 fast speed in km/h", stated=2400, dp=0, derive=lambda: FD4B * LAM4 * 3.6),
    dict(name="D4-04 check: coherence time in ms", stated=6.25, dp=2, derive=lambda: 1e3 / FD4),
    dict(name="D4-04 error: Doppler", stated=800, dp=0, derive=lambda: FD4ERR),
    dict(name="D4-04 error: speed in km/h", stated=960, dp=0, derive=lambda: FD4ERR * LAM4 * 3.6),
    # D4-05
    dict(name="D4-05 echo tap a", stated=0.4, dp=1, derive=lambda: -np.roots([1, 0.4])[0]),
    dict(name="D4-05 tap 1", stated=-0.4, dp=1, derive=lambda: G5[1]),
    dict(name="D4-05 tap 2", stated=0.16, dp=2, derive=lambda: G5[2]),
    dict(name="D4-05 tap 3", stated=-0.064, dp=3, derive=lambda: (-0.4) ** 3),
    dict(name="D4-05 residual c3", stated=0.064, dp=3, derive=lambda: C5[3]),
    dict(name="D4-05 opening", stated=0.936, dp=3, derive=lambda: 1 - np.sum(np.abs(C5[1:])) / C5[0]),
    dict(name="D4-05 g2 squared", stated=0.0256, dp=4, derive=lambda: G5[2] ** 2),
    dict(name="D4-05 noise gain of three taps", stated=1.1856, dp=4, derive=lambda: noise_gain_integral(G5)),
    dict(name="D4-05 noise gain, infinite", stated=1.190, dp=3, derive=lambda: NG5_INF),
    dict(name="D4-05 noise gain of three taps in dB", stated=0.74, dp=2, derive=lambda: db(noise_gain_integral(G5))),
    dict(name="D4-05 noise gain, infinite, in dB", stated=0.76, dp=2, derive=lambda: db(NG5_INF)),
    dict(name="D4-05 opening without equalizer", stated=0.6, dp=1, derive=lambda: 1 - 0.4),
    dict(name="D4-05 error c1", stated=0.8, dp=1, derive=lambda: np.convolve([1, 0.4, 0.16], [1, 0.4])[1]),
    dict(name="D4-05 error c2", stated=0.32, dp=2, derive=lambda: np.convolve([1, 0.4, 0.16], [1, 0.4])[2]),
    dict(name="D4-05 error c3", stated=0.064, dp=3, derive=lambda: np.convolve([1, 0.4, 0.16], [1, 0.4])[3]),
    # D4-06
    dict(name="D4-06 G, middle band", stated=1.25, dp=2, derive=lambda: 1 / h6(7e3)),
    dict(name="D4-06 G, top band", stated=2.5, dp=1, derive=lambda: 1 / h6(12e3)),
    dict(name="D4-06 G in dB, middle band", stated=1.94, dp=2, derive=lambda: db(1 / h6(7e3) ** 2)),
    dict(name="D4-06 G in dB, top band", stated=7.96, dp=2, derive=lambda: db(1 / h6(12e3) ** 2)),
    dict(name="D4-06 |G|^2, middle band", stated=1.5625, dp=4, derive=lambda: 1 / h6(7e3) ** 2),
    dict(name="D4-06 |G|^2, top band", stated=6.25, dp=2, derive=lambda: 1 / h6(12e3) ** 2),
    dict(name="D4-06 input noise", stated=1.2e-5, tol=1e-6, derive=lambda: NIN6),
    dict(name="D4-06 sum of |G|^2", stated=8.8125, dp=4, derive=lambda: GSQ6),
    dict(name="D4-06 output noise", stated=3.525e-5, tol=1e-6, derive=lambda: NOUT6),
    dict(name="D4-06 noise growth", stated=2.9375, dp=4, derive=lambda: NOUT6 / NIN6),
    dict(name="D4-06 noise growth in dB", stated=4.7, dp=1, derive=lambda: db(NOUT6 / NIN6)),
    dict(name="D4-06 0.8 squared", stated=0.64, dp=2, derive=lambda: h6(7e3) ** 2),
    dict(name="D4-06 0.4 squared", stated=0.16, dp=2, derive=lambda: h6(12e3) ** 2),
    dict(name="D4-06 received signal over S0", stated=18000, dp=0, derive=lambda: SIN6),
    dict(name="D4-06 equalized signal over S0", stated=30000, dp=0, derive=lambda: SOUT6),
    dict(name="D4-06 signal after over noise", stated=8.511e8, tol=1e-4, derive=lambda: SOUT6 / NOUT6),
    dict(name="D4-06 signal before over noise", stated=1.5e9, tol=1e-6, derive=lambda: SIN6 / NIN6),
    dict(name="D4-06 SNR ratio", stated=0.5674, dp=4, derive=lambda: RATIO6),
    dict(name="D4-06 SNR ratio in dB", stated=-2.5, dp=1, derive=lambda: db(RATIO6)),
    dict(name="D4-06 sum of |H|^2", stated=1.8, dp=1, derive=lambda: SIN6 / 10e3),
    dict(name="D4-06 band mean of |H|^2", stated=0.6, dp=1, derive=lambda: SIN6 / 30e3),
    dict(name="D4-06 product of means", stated=1.7625, dp=4, derive=lambda: 1 / RATIO6),
    dict(name="D4-06 error: one-sided output noise", stated=1.7625e-5, tol=1e-6, derive=lambda: NOUT6 / 2),
    # D4-07
    dict(name="D4-07 diagonal of HH^T", stated=1.25, dp=2, derive=lambda: (tap_matrix([1, 0.5], 2) @ tap_matrix([1, 0.5], 2).T)[0, 0]),
    dict(name="D4-07 1.25 squared", stated=1.5625, dp=4, derive=lambda: 1.25 ** 2),
    dict(name="D4-07 0.5 squared", stated=0.25, dp=2, derive=lambda: 0.5 ** 2),
    dict(name="D4-07 determinant", stated=1.3125, dp=4, derive=lambda: np.linalg.det(tap_matrix([1, 0.5], 2) @ tap_matrix([1, 0.5], 2).T)),
    dict(name="D4-07 g0", stated=0.9524, dp=4, derive=lambda: G7[0]),
    dict(name="D4-07 g1", stated=-0.3810, dp=4, derive=lambda: G7[1]),
    dict(name="D4-07 size of g1", stated=0.3810, dp=4, derive=lambda: -G7[1]),
    dict(name="D4-07 size of c2", stated=0.1905, dp=4, derive=lambda: -C7[2]),
    dict(name="D4-07 c1", stated=0.0952, dp=4, derive=lambda: C7[1]),
    dict(name="D4-07 c2", stated=-0.1905, dp=4, derive=lambda: C7[2]),
    dict(name="D4-07 miss at c0", stated=-0.0476, dp=4, derive=lambda: C7[0] - 1),
    dict(name="D4-07 square of the printed miss", stated=0.002266, dp=6, derive=lambda: (C7R[0] - 1) ** 2),
    dict(name="D4-07 square of the printed c1", stated=0.009063, dp=6, derive=lambda: C7R[1] ** 2),
    dict(name="D4-07 square of the printed c2", stated=0.036290, dp=6, derive=lambda: C7R[2] ** 2),
    dict(name="D4-07 squared error", stated=0.0476, dp=4, derive=lambda: mse(G7, [1, 0.5], 0, 0)),
    dict(name="D4-07 squared error, truncated", stated=0.0625, dp=4, derive=lambda: mse([1, -0.5], [1, 0.5], 0, 0)),
    dict(name="D4-07 g0 squared", stated=0.907, dp=3, derive=lambda: G7R[0] ** 2),
    dict(name="D4-07 g1 squared", stated=0.145, dp=3, derive=lambda: G7R[1] ** 2),
    dict(name="D4-07 noise gain", stated=1.052, dp=3, derive=lambda: noise_gain_integral(G7)),
    # D4-08
    dict(name="D4-08 largest |H| for 0.6", stated=1.6, dp=1, derive=lambda: hmag(0.6).max()),
    dict(name="D4-08 smallest |H| for 0.6", stated=0.4, dp=1, derive=lambda: hmag(0.6).min()),
    dict(name="D4-08 notch for 0.6", stated=12.0, dp=1, derive=lambda: notch_db(0.6)),
    dict(name="D4-08 largest |H| for 0.95", stated=1.95, dp=2, derive=lambda: hmag(0.95).max()),
    dict(name="D4-08 smallest |H| for 0.95", stated=0.05, dp=2, derive=lambda: hmag(0.95).min()),
    dict(name="D4-08 ratio for 0.95", stated=39, dp=0, derive=lambda: hmag(0.95).max() / hmag(0.95).min()),
    dict(name="D4-08 notch for 0.95", stated=31.8, dp=1, derive=lambda: notch_db(0.95)),
    dict(name="D4-08 0.6 squared", stated=0.36, dp=2, derive=lambda: 0.6 ** 2),
    dict(name="D4-08 noise gain for 0.6", stated=1.5625, dp=4, derive=lambda: zf_noise_gain(0.6)),
    dict(name="D4-08 noise gain for 0.6 in dB", stated=1.94, dp=2, derive=lambda: db(zf_noise_gain(0.6))),
    dict(name="D4-08 0.95 squared", stated=0.9025, dp=4, derive=lambda: 0.95 ** 2),
    dict(name="D4-08 noise gain for 0.95", stated=10.26, dp=2, derive=lambda: zf_noise_gain(0.95)),
    dict(name="D4-08 noise gain for 0.95 in dB", stated=10.11, dp=2, derive=lambda: db(zf_noise_gain(0.95))),
    dict(name="D4-08 ln 0.01", stated=-4.605, dp=3, derive=lambda: math.log(0.01)),
    dict(name="D4-08 ln 0.6", stated=-0.5108, dp=4, derive=lambda: math.log(0.6)),
    dict(name="D4-08 ln 0.95", stated=-0.05129, dp=5, derive=lambda: math.log(0.95)),
    dict(name="D4-08 L bound for 0.6", stated=9.02, dp=2, derive=lambda: math.log(0.01) / math.log(0.6)),
    dict(name="D4-08 L bound for 0.95", stated=89.8, dp=1, derive=lambda: math.log(0.01) / math.log(0.95)),
    dict(name="D4-08 L for 0.6 by convolution", stated=10, dp=0, derive=lambda: taps_needed(0.6)),
    dict(name="D4-08 L for 0.95 by convolution", stated=90, dp=0, derive=lambda: taps_needed(0.95)),
    dict(name="D4-08 0.6^9", stated=0.0101, dp=4, derive=lambda: 0.6 ** 9),
    dict(name="D4-08 0.6^10", stated=0.0060, dp=4, derive=lambda: 0.6 ** 10),
    # D4-09
    dict(name="D4-09 sigma^2 at 10 dB", stated=0.05, dp=2, derive=lambda: 1 / (2 * 10 ** 1)),
    dict(name="D4-09 h0 squared", stated=0.25, dp=2, derive=lambda: 0.5 ** 2),
    dict(name="D4-09 MMSE tap at 10 dB", stated=1.667, dp=3, derive=lambda: G9A),
    dict(name="D4-09 h0^2 + sigma^2", stated=0.30, dp=2, derive=lambda: 0.25 + 0.05),
    dict(name="D4-09 Jmin at 10 dB", stated=0.1667, dp=4, derive=lambda: j9(G9A, 0.05)),
    dict(name="D4-09 ZF J at 10 dB", stated=0.2, dp=1, derive=lambda: j9(2, 0.05)),
    dict(name="D4-09 h0^2 + sigma^2 at 0 dB", stated=0.75, dp=2, derive=lambda: 0.25 + 0.5),
    dict(name="D4-09 MMSE tap at 0 dB", stated=0.667, dp=3, derive=lambda: G9B),
    dict(name="D4-09 Jmin at 0 dB", stated=0.667, dp=3, derive=lambda: j9(G9B, 0.5)),
    dict(name="D4-09 ZF J at 0 dB", stated=2.0, dp=1, derive=lambda: j9(2, 0.5)),
    dict(name="D4-09 h0/sigma", stated=2.236, dp=3, derive=lambda: 0.5 / math.sqrt(0.05)),
    dict(name="D4-09 Pb", stated=0.0127, dp=4, derive=lambda: simulate_ber([0.5], [1.0], math.sqrt(0.05), n=4_000_000, seed=9)),
    dict(name="D4-09 MMSE tap by least squares", stated=1.667, dp=3, derive=lambda: G9A_LS),
    dict(name="D4-09 Jmin from a simulated stream", stated=0.1667, abs=1e-3, derive=lambda: DIST9 + NOISE9),
    # the check of D4-09 redoes the arithmetic with the printed tap; these lines test its rounding
    dict(name="D4-09 g h0 at the printed tap", stated=0.8335, dp=4, derive=lambda: round(G9A_LS, 3) * 0.5),
    dict(name="D4-09 distortion at the printed tap", stated=0.02772, dp=5, derive=lambda: (round(G9A_LS, 3) * 0.5 - 1) ** 2),
    dict(name="D4-09 noise at the printed tap", stated=0.13894, dp=5, derive=lambda: 0.05 * round(G9A_LS, 3) ** 2),
    dict(name="D4-09 printed J sum", stated=0.1667, dp=4, derive=lambda: (round(G9A_LS, 3) * 0.5 - 1) ** 2 + 0.05 * round(G9A_LS, 3) ** 2),
    dict(name="D4-09 error: sigma^2 = 1/SNR", stated=0.1, dp=1, derive=lambda: 1 / 10),
    dict(name="D4-09 error: tap", stated=1.429, dp=3, derive=lambda: optimize.minimize_scalar(lambda g: j9(g, 0.1)).x),
    # D4-10
    dict(name="D4-10 diagonal of HH^T", stated=1.25, dp=2, derive=lambda: 1 + 0.5 ** 2),
    dict(name="D4-10 diagonal with sigma^2", stated=1.30, dp=2, derive=lambda: 1.25 + 0.05),
    dict(name="D4-10 1.3 squared", stated=1.69, dp=2, derive=lambda: 1.3 ** 2),
    dict(name="D4-10 0.5 squared", stated=0.25, dp=2, derive=lambda: 0.5 ** 2),
    dict(name="D4-10 determinant", stated=1.44, dp=2, derive=lambda: np.linalg.det(tap_matrix([1, 0.5], 2) @ tap_matrix([1, 0.5], 2).T + 0.05 * np.eye(2))),
    dict(name="D4-10 g0", stated=0.9028, dp=4, derive=lambda: G10[0]),
    dict(name="D4-10 g1", stated=-0.3472, dp=4, derive=lambda: G10[1]),
    dict(name="D4-10 c1", stated=0.1042, dp=4, derive=lambda: np.convolve(G10, [1, 0.5])[1]),
    dict(name="D4-10 c2", stated=-0.1736, dp=4, derive=lambda: np.convolve(G10, [1, 0.5])[2]),
    dict(name="D4-10 size of c2", stated=0.1736, dp=4, derive=lambda: -np.convolve(G10, [1, 0.5])[2]),
    dict(name="D4-10 miss at c0", stated=0.0972, dp=4, derive=lambda: 1 - np.convolve(G10, [1, 0.5])[0]),
    dict(name="D4-10 square of the printed miss", stated=0.009448, dp=6, derive=lambda: (1 - C10R[0]) ** 2),
    dict(name="D4-10 square of the printed c1", stated=0.010858, dp=6, derive=lambda: C10R[1] ** 2),
    dict(name="D4-10 square of the printed c2", stated=0.030137, dp=6, derive=lambda: C10R[2] ** 2),
    dict(name="D4-10 distortion", stated=0.0504, dp=4, derive=lambda: mse(G10, [1, 0.5], 0, 0)),
    dict(name="D4-10 g0 squared", stated=0.815, dp=3, derive=lambda: G10[0] ** 2),
    dict(name="D4-10 g1 squared", stated=0.121, dp=3, derive=lambda: G10[1] ** 2),
    dict(name="D4-10 noise gain", stated=0.936, dp=3, derive=lambda: noise_gain_integral(G10)),
    dict(name="D4-10 noise", stated=0.0468, dp=4, derive=lambda: 0.05 * noise_gain_integral(G10)),
    dict(name="D4-10 J", stated=0.0972, dp=4, derive=lambda: mse(G10, [1, 0.5], 0, 0.05)),
    dict(name="D4-10 ZF c1", stated=0.0952, dp=4, derive=lambda: np.convolve([0.9524, -0.3810], [1, 0.5])[1]),
    dict(name="D4-10 ZF c2", stated=-0.1905, dp=4, derive=lambda: np.convolve([0.9524, -0.3810], [1, 0.5])[2]),
    dict(name="D4-10 ZF distortion", stated=0.0476, dp=4, derive=lambda: mse([0.9524, -0.3810], [1, 0.5], 0, 0)),
    dict(name="D4-10 ZF g0 squared", stated=0.907, dp=3, derive=lambda: 0.9524 ** 2),
    dict(name="D4-10 ZF g1 squared", stated=0.145, dp=3, derive=lambda: 0.3810 ** 2),
    dict(name="D4-10 ZF noise", stated=0.0526, dp=4, derive=lambda: 0.05 * noise_gain_integral([0.9524, -0.3810])),
    dict(name="D4-10 ZF J", stated=0.1002, dp=4, derive=lambda: mse([0.9524, -0.3810], [1, 0.5], 0, 0.05)),
    dict(name="D4-10 error: sigma^2", stated=0.1, dp=1, derive=lambda: 1 / 10),
    dict(name="D4-10 error: diagonal", stated=1.35, dp=2, derive=lambda: 1.25 + 0.1),
    dict(name="D4-10 error: g0", stated=0.8585, dp=4, derive=lambda: G10ERR[0]),
    dict(name="D4-10 error: g1", stated=-0.3180, dp=4, derive=lambda: G10ERR[1]),
    # D4-11
    dict(name="D4-11 sample 1.6", stated=1.6, dp=1, derive=lambda: max(sample_values([1, 0.6], 0))),
    dict(name="D4-11 sample 0.4", stated=0.4, dp=1, derive=lambda: min(sample_values([1, 0.6], 0))),
    dict(name="D4-11 argument 7.16", stated=7.16, dp=2, derive=lambda: 1.6 / S11),
    dict(name="D4-11 argument 1.789", stated=1.789, dp=3, derive=lambda: 0.4 / S11),
    dict(name="D4-11 Q(1.789)", stated=0.0368, dp=4, derive=lambda: qsf(0.4 / S11)),
    dict(name="D4-11 Q(7.16)", stated=4e-13, tol=0.15, derive=lambda: qsf(1.6 / S11)),
    dict(name="D4-11 Pb, none", stated=0.0184, dp=4, derive=lambda: PB11N),
    dict(name="D4-11 Pb, none, simulated", stated=0.0184, abs=3e-4, derive=lambda: SIM11["none"]),
    dict(name="D4-11 ZF c2", stated=-0.36, dp=2, derive=lambda: np.convolve(G11Z, [1, 0.6])[2]),
    dict(name="D4-11 size of ZF c2", stated=0.36, dp=2, derive=lambda: -np.convolve(G11Z, [1, 0.6])[2]),
    dict(name="D4-11 sigma to five places", stated=0.22361, dp=5, derive=lambda: S11),
    dict(name="D4-11 ZF noise gain", stated=1.36, dp=2, derive=lambda: noise_gain_integral(G11Z)),
    dict(name="D4-11 sqrt of 1.36", stated=1.1662, dp=4, derive=lambda: math.sqrt(1.36)),
    dict(name="D4-11 ZF sigma_o", stated=0.2608, dp=4, derive=lambda: SO11Z),
    dict(name="D4-11 ZF sample 0.64", stated=0.64, dp=2, derive=lambda: 1 - 0.36),
    dict(name="D4-11 ZF argument 5.215", stated=5.215, dp=3, derive=lambda: 1.36 / SO11Z),
    dict(name="D4-11 ZF argument 2.454", stated=2.454, dp=3, derive=lambda: 0.64 / SO11Z),
    dict(name="D4-11 ZF Q(5.215)", stated=9e-8, tol=0.05, derive=lambda: qsf(1.36 / SO11Z)),
    dict(name="D4-11 ZF Q(2.454)", stated=0.00706, dp=5, derive=lambda: qsf(0.64 / SO11Z)),
    dict(name="D4-11 ZF Pb", stated=0.00353, dp=5, derive=lambda: PB11Z),
    dict(name="D4-11 ZF Pb, simulated", stated=0.00353, abs=1.5e-4, derive=lambda: SIM11["zf"]),
    dict(name="D4-11 MMSE taps solve the normal equations", stated=0.866, dp=3, derive=lambda: eq_taps([1, 0.6], 2, 0, 0.05)[0]),
    dict(name="D4-11 MMSE tap g1", stated=-0.369, dp=3, derive=lambda: eq_taps([1, 0.6], 2, 0, 0.05)[1]),
    dict(name="D4-11 MMSE c1", stated=0.1506, dp=4, derive=lambda: C11M[1]),
    dict(name="D4-11 MMSE c2", stated=-0.2214, dp=4, derive=lambda: C11M[2]),
    dict(name="D4-11 g0 squared", stated=0.74996, dp=5, derive=lambda: 0.866 ** 2),
    dict(name="D4-11 g1 squared", stated=0.13616, dp=5, derive=lambda: 0.369 ** 2),
    dict(name="D4-11 MMSE noise gain", stated=0.88612, dp=5, derive=lambda: noise_gain_integral(G11M)),
    dict(name="D4-11 sqrt of the noise gain", stated=0.94134, dp=5, derive=lambda: math.sqrt(noise_gain_integral(G11M))),
    dict(name="D4-11 MMSE sigma_o", stated=0.21049, dp=5, derive=lambda: SO11M),
    dict(name="D4-11 MMSE sample (+,+)", stated=0.7952, dp=4, derive=lambda: Y11M[0]),
    dict(name="D4-11 MMSE sample (+,-)", stated=1.2380, dp=4, derive=lambda: Y11M[1]),
    dict(name="D4-11 MMSE sample (-,+)", stated=0.4940, dp=4, derive=lambda: Y11M[2]),
    dict(name="D4-11 MMSE sample (-,-)", stated=0.9368, dp=4, derive=lambda: Y11M[3]),
    dict(name="D4-11 MMSE argument 3.778", stated=3.778, dp=3, derive=lambda: Y11M[0] / SO11M),
    dict(name="D4-11 MMSE argument 5.882", stated=5.882, dp=3, derive=lambda: Y11M[1] / SO11M),
    dict(name="D4-11 MMSE argument 2.347", stated=2.347, dp=3, derive=lambda: Y11M[2] / SO11M),
    dict(name="D4-11 MMSE argument 4.451", stated=4.451, dp=3, derive=lambda: Y11M[3] / SO11M),
    dict(name="D4-11 Q(3.778)", stated=7.9e-5, tol=1e-2, derive=lambda: qsf(Y11M[0] / SO11M)),
    dict(name="D4-11 Q(5.881)", stated=2e-9, tol=0.05, derive=lambda: qsf(Y11M[1] / SO11M)),
    dict(name="D4-11 Q(2.347)", stated=0.00946, dp=5, derive=lambda: qsf(Y11M[2] / SO11M)),
    dict(name="D4-11 Q(4.450)", stated=4.3e-6, tol=1.5e-2, derive=lambda: qsf(Y11M[3] / SO11M)),
    dict(name="D4-11 MMSE Pb", stated=0.00239, dp=5, derive=lambda: PB11M),
    dict(name="D4-11 MMSE Pb, simulated", stated=0.00239, abs=1.2e-4, derive=lambda: SIM11["mmse"]),
    dict(name="D4-11 MMSE worst pattern alone", stated=0.00237, dp=5, derive=lambda: qsf(Y11M[2] / SO11M) / 4),
    dict(name="D4-11 error: argument", stated=2.862, dp=3, derive=lambda: 0.64 / S11),
    dict(name="D4-11 error: Pb", stated=0.00105, dp=5, derive=lambda: qsf(0.64 / S11) / 2),
    # D4-12
    dict(name="D4-12 0.3 squared", stated=0.09, dp=2, derive=lambda: 0.3 ** 2),
    dict(name="D4-12 one-tap HH^T", stated=1.09, dp=2, derive=lambda: (tap_matrix([1, -0.3], 1) @ tap_matrix([1, -0.3], 1).T).item()),
    dict(name="D4-12 one-tap diagonal", stated=1.19, dp=2, derive=lambda: 1.09 + 0.1),
    dict(name="D4-12 one-tap g", stated=0.8403, dp=4, derive=lambda: G12A[0]),
    dict(name="D4-12 one-tap c1", stated=-0.2521, dp=4, derive=lambda: np.convolve(G12A, [1, -0.3])[1]),
    dict(name="D4-12 one-tap Jmin", stated=0.1597, dp=4, derive=lambda: mse(G12A, [1, -0.3], 0, 0.1)),
    dict(name="D4-12 1.19 squared", stated=1.4161, dp=4, derive=lambda: 1.19 ** 2),
    dict(name="D4-12 determinant", stated=1.3261, dp=4, derive=lambda: np.linalg.det(tap_matrix([1, -0.3], 2) @ tap_matrix([1, -0.3], 2).T + 0.1 * np.eye(2))),
    dict(name="D4-12 two-tap g0", stated=0.8974, dp=4, derive=lambda: G12B[0]),
    dict(name="D4-12 two-tap g1", stated=0.2262, dp=4, derive=lambda: G12B[1]),
    dict(name="D4-12 two-tap Jmin", stated=0.1026, dp=4, derive=lambda: mse(G12B, [1, -0.3], 0, 0.1)),
    dict(name="D4-12 -0.3 times g0", stated=-0.2692, dp=4, derive=lambda: -0.3 * G12BR[0]),
    dict(name="D4-12 c1", stated=-0.0430, dp=4, derive=lambda: C12BR[1]),
    dict(name="D4-12 c2", stated=-0.0679, dp=4, derive=lambda: C12BR[2]),
    dict(name="D4-12 miss squared", stated=0.01053, dp=5, derive=lambda: (1 - C12BR[0]) ** 2),
    dict(name="D4-12 c1 squared", stated=0.00185, dp=5, derive=lambda: C12BR[1] ** 2),
    dict(name="D4-12 c2 squared", stated=0.00461, dp=5, derive=lambda: C12BR[2] ** 2),
    dict(name="D4-12 printed squares summed", stated=0.01699, dp=5,
         derive=lambda: round((1 - C12BR[0]) ** 2, 5) + round(C12BR[1] ** 2, 5) + round(C12BR[2] ** 2, 5)),
    dict(name="D4-12 distortion from the solved taps", stated=0.0170, dp=4, derive=lambda: float(np.sum((C12B - [1, 0, 0]) ** 2))),
    dict(name="D4-12 noise from the solved taps", stated=0.0856, dp=4, derive=lambda: 0.1 * float(np.sum(G12B ** 2))),
    dict(name="D4-12 one-tap distortion from the solved tap", stated=0.0890, dp=4, derive=lambda: float(np.sum((C12A - [1, 0]) ** 2))),
    dict(name="D4-12 one-tap noise from the solved tap", stated=0.0706, dp=4, derive=lambda: 0.1 * float(G12A[0] ** 2)),
    dict(name="D4-12 distortion", stated=0.0170, dp=4, derive=lambda: mse(G12B, [1, -0.3], 0, 0)),
    dict(name="D4-12 g0 squared", stated=0.805, dp=3, derive=lambda: G12B[0] ** 2),
    dict(name="D4-12 g1 squared", stated=0.051, dp=3, derive=lambda: G12B[1] ** 2),
    dict(name="D4-12 noise gain", stated=0.856, dp=3, derive=lambda: noise_gain_integral(G12B)),
    dict(name="D4-12 noise", stated=0.0856, dp=4, derive=lambda: 0.1 * noise_gain_integral(G12B)),
    dict(name="D4-12 size of c1", stated=0.0430, dp=4, derive=lambda: -C12BR[1]),
    dict(name="D4-12 size of c2", stated=0.0679, dp=4, derive=lambda: -C12BR[2]),
    dict(name="D4-12 size of one-tap c1", stated=0.2521, dp=4, derive=lambda: -np.convolve(G12A, [1, -0.3])[1]),
    dict(name="D4-12 gain of the second tap in dB", stated=1.92, dp=2,
         derive=lambda: db(mse(G12A, [1, -0.3], 0, 0.1) / mse(G12B, [1, -0.3], 0, 0.1))),
    dict(name="D4-12 one-tap distortion", stated=0.0890, dp=4, derive=lambda: mse(G12A, [1, -0.3], 0, 0)),
    dict(name="D4-12 two-tap distortion", stated=0.0170, dp=4, derive=lambda: mse(G12B, [1, -0.3], 0, 0)),
    dict(name="D4-12 check: miss squared", stated=0.02550, dp=5, derive=lambda: (G12AR - 1) ** 2),
    dict(name="D4-12 check: c1 squared", stated=0.06355, dp=5, derive=lambda: round(0.3 * G12AR, 4) ** 2),
    dict(name="D4-12 check: noise", stated=0.07061, dp=5, derive=lambda: 0.1 * G12AR ** 2),
    dict(name="D4-12 error: J for g=1", stated=0.19, dp=2, derive=lambda: mse([1.0], [1, -0.3], 0, 0.1)),
    # D4-13
    dict(name="D4-13 Tm in us", stated=50, dp=0, derive=lambda: 1e6 / 20e3),
    dict(name="D4-13 TN in us", stated=500, dp=0, derive=lambda: TN13 * 1e6),
    dict(name="D4-13 B with separate subcarriers", stated=768, dp=0, derive=lambda: B13SEP / 1e3),
    dict(name="D4-13 B with overlap", stated=512, dp=0, derive=lambda: B13BINS / 1e3),
    dict(name="D4-13 band saved", stated=256, dp=0, derive=lambda: (B13SEP - B13BINS) / 1e3),
    dict(name="D4-13 saving", stated=33.3, dp=1, derive=lambda: 100 * (B13SEP - B13BINS) / B13SEP),
    dict(name="D4-13 rate in Mb/s", stated=1.024, dp=3, derive=lambda: np.count_nonzero(SYM13) * 2 / TN13 / 1e6),
    dict(name="D4-13 ratio of the bandwidths", stated=1.5, dp=1, derive=lambda: B13SEP / B13BINS),
    # D4-14
    dict(name="D4-14 sample time in us", stated=0.2, dp=1, derive=lambda: 1e6 / FS14),
    dict(name="D4-14 N bound", stated=150, dp=0, derive=lambda: optimize.brentq(lambda n: n / FS14 - 10 * 3e-6, 1, 1e4)),
    dict(name="D4-14 N", stated=256, dp=0, derive=lambda: N14),
    dict(name="D4-14 spacing in kHz", stated=19.53, dp=2, derive=lambda: FS14 / N14 / 1e3),
    dict(name="D4-14 useful time in us", stated=51.2, dp=1, derive=lambda: np.sum(SYMBOL14 == 0) / FS14 * 1e6),
    dict(name="D4-14 symbol with prefix in us", stated=61.2, dp=1, derive=lambda: SYMBOL14.size / FS14 * 1e6),
    dict(name="D4-14 overhead", stated=16.3, dp=1, derive=lambda: 100 * np.mean(STREAM14)),
    dict(name="D4-14 bits per symbol", stated=800, dp=0, derive=lambda: BITS14 / 1000),
    dict(name="D4-14 rate in Mb/s", stated=13.07, dp=2, derive=lambda: RATE14 / 1e6),
    dict(name="D4-14 samples per symbol", stated=306, dp=0, derive=lambda: SYMBOL14.size),
    # D4-15
    dict(name="D4-15 spacing in kHz", stated=312.5, dp=1, derive=lambda: 40e6 / 128 / 1e3),
    dict(name="D4-15 useful time in us", stated=3.2, dp=1, derive=lambda: 128 / 40e6 * 1e6),
    dict(name="D4-15 symbol time in us", stated=4.0, dp=1, derive=lambda: (128 + round(0.8e-6 * 40e6)) / 40e6 * 1e6),
    dict(name="D4-15 BPSK subcarriers", stated=36, dp=0, derive=lambda: np.count_nonzero(GRID15 == 3)),
    dict(name="D4-15 16-QAM subcarriers", stated=72, dp=0, derive=lambda: np.count_nonzero(GRID15 == 8)),
    dict(name="D4-15 BPSK bits", stated=27, dp=0, derive=lambda: GRID15[GRID15 == 3].sum() / 4),
    dict(name="D4-15 16-QAM bits", stated=144, dp=0, derive=lambda: GRID15[GRID15 == 8].sum() / 4),
    dict(name="D4-15 bits per symbol", stated=171, dp=0, derive=lambda: BITS15B),
    dict(name="D4-15 rate (b)", stated=42.75, dp=2,
         derive=lambda: 1000 * BITS15B / (1000 * (128 + 32) / 40e6) / 1e6),
    dict(name="D4-15 bits (c)", stated=540, dp=0, derive=lambda: payload15(108)),
    dict(name="D4-15 rate (c)", stated=135, dp=0, derive=lambda: rate15(108, 0.8e-6) / 1e6),
    dict(name="D4-15 subcarriers with pilots", stated=114, dp=0, derive=lambda: int(np.count_nonzero(payload_grid15(114)))),
    dict(name="D4-15 bits with pilots", stated=570, dp=0, derive=lambda: payload15(114)),
    dict(name="D4-15 rate with pilots", stated=142.5, dp=1, derive=lambda: rate15(114, 0.8e-6) / 1e6),
    dict(name="D4-15 gain from the pilots", stated=1.056, dp=3, derive=lambda: rate15(114, 0.8e-6) / rate15(108, 0.8e-6)),
    dict(name="D4-15 increase from the pilots in %", stated=5.6, dp=1, derive=lambda: 100 * (rate15(114, 0.8e-6) / rate15(108, 0.8e-6) - 1)),
    dict(name="D4-15 short-guard symbol", stated=3.6, dp=1, derive=lambda: (128 + round(0.4e-6 * 40e6)) / 40e6 * 1e6),
    dict(name="D4-15 rate (d)", stated=150, dp=0, derive=lambda: rate15(108, 0.4e-6) / 1e6),
    dict(name="D4-15 error: all slots", stated=640, dp=0, derive=lambda: payload15(128)),
    dict(name="D4-15 error: rate", stated=160, dp=0, derive=lambda: rate15(128, 0.8e-6) / 1e6),
    # D4-16
    dict(name="D4-16 prefix", stated=4, dp=0, derive=lambda: MU16),
    dict(name="D4-16 overhead", stated=0.2, dp=1, derive=lambda: MU16 / (16 + MU16)),
    dict(name="D4-16 0.8 squared", stated=0.64, dp=2, derive=lambda: 0.8 ** 2),
    dict(name="D4-16 0.4 squared", stated=0.16, dp=2, derive=lambda: 0.4 ** 2),
    dict(name="D4-16 H[0] from a simulated symbol", stated=1.2, dp=1, derive=lambda: HK16[0].real),
    dict(name="D4-16 H[8] from a simulated symbol", stated=1.2, dp=1, derive=lambda: HK16[8].real),
    dict(name="D4-16 |H[1]| from a simulated symbol", stated=0.894, dp=3, derive=lambda: abs(HK16[1])),
    dict(name="D4-16 Im H[1]", stated=-0.4, dp=1, derive=lambda: HK16[1].imag),
    dict(name="D4-16 |H[15]|", stated=0.894, dp=3, derive=lambda: abs(HK16[15])),
    dict(name="D4-16 H[2]", stated=0.4, dp=1, derive=lambda: HK16[2].real),
    dict(name="D4-16 H[14]", stated=0.4, dp=1, derive=lambda: HK16[14].real),
    dict(name="D4-16 |H[0]|^2", stated=1.44, dp=2, derive=lambda: abs(HK16[0]) ** 2),
    dict(name="D4-16 |H[1]|^2", stated=0.8, dp=1, derive=lambda: abs(HK16[1]) ** 2),
    dict(name="D4-16 Y[2] from a simulated symbol", stated=0.4, dp=1, derive=lambda: (HK16[2] * (1 + 1j)).imag),
    dict(name="D4-16 SNR gap in dB", stated=-9.5, dp=1, derive=lambda: db(abs(HK16[2]) ** 2 / abs(HK16[0]) ** 2)),
    dict(name="D4-16 size of the SNR gap", stated=9.5, dp=1, derive=lambda: db(abs(HK16[0]) ** 2 / abs(HK16[2]) ** 2)),
    dict(name="D4-16 mean |H|^2", stated=0.8, dp=1, derive=lambda: float(np.mean(np.abs(HK16) ** 2))),
    # D4-17
    dict(name="D4-17 used subcarriers", stated=600, dp=0, derive=lambda: NSC17),
    dict(name="D4-17 occupied band in MHz", stated=9, dp=0, derive=lambda: NSC17 * 15e3 / 1e6),
    dict(name="D4-17 occupied share in %", stated=90, dp=0, derive=lambda: 100 * NSC17 * 15e3 / 10e6),
    dict(name="D4-17 FFT size", stated=1024, dp=0, derive=lambda: N17),
    dict(name="D4-17 2^9", stated=512, dp=0, derive=lambda: N17 // 2),
    dict(name="D4-17 sampling rate in MHz", stated=15.36, dp=2, derive=lambda: FS17 / 1e6),
    dict(name="D4-17 30.72 MHz", stated=30.72, dp=2, derive=lambda: 1 / TU / 1e6),
    dict(name="D4-17 first prefix in samples", stated=80, dp=0, derive=lambda: CP17[0]),
    dict(name="D4-17 first prefix in us", stated=5.21, dp=2, derive=lambda: CP17[0] / FS17 * 1e6),
    dict(name="D4-17 other prefix in samples", stated=72, dp=0, derive=lambda: CP17[1]),
    dict(name="D4-17 other prefix in us", stated=4.69, dp=2, derive=lambda: CP17[1] / FS17 * 1e6),
    dict(name="D4-17 useful samples", stated=7168, dp=0, derive=lambda: int(np.sum(LAYOUT17 == 0))),
    dict(name="D4-17 six prefixes", stated=432, dp=0, derive=lambda: sum(CP17[1:])),
    dict(name="D4-17 slot samples", stated=7680, dp=0, derive=lambda: len(LAYOUT17)),
    dict(name="D4-17 slot in ms", stated=0.5, dp=1, derive=lambda: len(LAYOUT17) / FS17 * 1e3),
    dict(name="D4-17 prefix samples", stated=512, dp=0, derive=lambda: int(np.sum(LAYOUT17))),
    dict(name="D4-17 prefix share", stated=6.67, dp=2, derive=lambda: 100 * np.mean(LAYOUT17)),
    dict(name="D4-17 useful time in us", stated=466.67, dp=2, derive=lambda: np.sum(LAYOUT17 == 0) / FS17 * 1e6),
    dict(name="D4-17 prefix time in us", stated=33.33, dp=2, derive=lambda: np.sum(LAYOUT17) / FS17 * 1e6),
    dict(name="D4-17 slot in us", stated=500.0, dp=1, derive=lambda: len(LAYOUT17) / FS17 * 1e6),
    dict(name="D4-17 error: short slot", stated=7672, dp=0, derive=lambda: len(LAYOUT17) - (CP17[0] - CP17[1])),
    dict(name="D4-17 error: missing time in us", stated=0.52, dp=2, derive=lambda: (CP17[0] - CP17[1]) / FS17 * 1e6),
    # D4-18
    dict(name="D4-18 useful symbol time in us", stated=66.67, dp=2, derive=lambda: 2048 / FS18 * 1e6),
    dict(name="D4-18 first normal prefix in us", stated=5.21, dp=2, derive=lambda: 160 / FS18 * 1e6),
    dict(name="D4-18 normal prefix in us", stated=4.69, dp=2, derive=lambda: 144 / FS18 * 1e6),
    dict(name="D4-18 extended prefix in us", stated=16.67, dp=2, derive=lambda: 512 / FS18 * 1e6),
    dict(name="D4-18 normal slot in us", stated=500, dp=0, derive=lambda: NORMAL18.size / FS18 * 1e6),
    dict(name="D4-18 extended slot in us", stated=500, dp=0, derive=lambda: EXTENDED18.size / FS18 * 1e6),
    dict(name="D4-18 useful time, normal", stated=466.7, dp=1, derive=lambda: np.sum(NORMAL18 == 0) / FS18 * 1e6),
    dict(name="D4-18 useful share, normal", stated=93.3, dp=1, derive=lambda: 100 * np.mean(NORMAL18 == 0)),
    dict(name="D4-18 useful time, extended", stated=400.0, dp=1, derive=lambda: np.sum(EXTENDED18 == 0) / FS18 * 1e6),
    dict(name="D4-18 useful share, extended", stated=80.0, dp=1, derive=lambda: 100 * np.mean(EXTENDED18 == 0)),
    dict(name="D4-18 subcarriers", stated=240, dp=0, derive=lambda: GRID18N.shape[0]),
    dict(name="D4-18 bits per slot, normal", stated=6720, dp=0, derive=lambda: GRID18N.sum()),
    dict(name="D4-18 bits per slot, extended", stated=5760, dp=0, derive=lambda: GRID18E.sum()),
    dict(name="D4-18 rate, normal", stated=13.44, dp=2, derive=lambda: GRID18N.sum() / (NORMAL18.size / FS18) / 1e6),
    dict(name="D4-18 rate, extended", stated=11.52, dp=2, derive=lambda: GRID18E.sum() / (EXTENDED18.size / FS18) / 1e6),
    dict(name="D4-18 cost in Mb/s", stated=1.92, dp=2,
         derive=lambda: (GRID18N.sum() - GRID18E.sum()) / (NORMAL18.size / FS18) / 1e6),
    dict(name="D4-18 cost share", stated=14.3, dp=1, derive=lambda: 100 * (1 - GRID18E.sum() / GRID18N.sum())),
    dict(name="D4-18 prefix time, normal", stated=33.3, dp=1, derive=lambda: np.sum(NORMAL18) / FS18 * 1e6),
    dict(name="D4-18 prefix time, extended", stated=100.0, dp=1, derive=lambda: np.sum(EXTENDED18) / FS18 * 1e6),
    dict(name="D4-18 error: echo beyond the prefix", stated=4.31, dp=2, derive=lambda: 9 - 144 / FS18 * 1e6),
    # D4-19
    dict(name="D4-19 speed", stated=83.33, dp=2, derive=lambda: V19),
    dict(name="D4-19 wavelength", stated=0.08571, dp=5, derive=lambda: LAM19),
    dict(name="D4-19 Doppler", stated=972.2, dp=1, derive=lambda: FD19),
    dict(name="D4-19 prefix mu=0", stated=4.69, dp=2, derive=lambda: 144 * TU * 1e6),
    dict(name="D4-19 prefix mu=1", stated=2.34, dp=2, derive=lambda: 144 * TU / 2 * 1e6),
    dict(name="D4-19 prefix mu=2", stated=1.17, dp=2, derive=lambda: 144 * TU / 4 * 1e6),
    dict(name="D4-19 delta mu=1", stated=0.0324, dp=4, derive=lambda: DEL19[1]),
    dict(name="D4-19 delta mu=1, six decimals", stated=0.032407, dp=6, derive=lambda: DEL19[1]),
    dict(name="D4-19 pi delta mu=1", stated=0.10181, dp=5, derive=lambda: math.pi * DEL19[1]),
    dict(name="D4-19 sinc mu=1", stated=0.998273, dp=6, derive=lambda: math.sqrt(1 - LEAK19[1])),
    dict(name="D4-19 sinc at the printed argument", stated=0.998273, dp=6, derive=lambda: math.sin(0.10181) / 0.10181),
    dict(name="D4-19 square of the printed sinc", stated=0.99655, dp=5, derive=lambda: 0.998273 ** 2),
    dict(name="D4-19 sinc^2 mu=1", stated=0.99655, dp=5, derive=lambda: 1 - LEAK19[1]),
    dict(name="D4-19 leakage mu=1", stated=0.00345, dp=5, derive=lambda: LEAK19[1]),
    dict(name="D4-19 delta mu=0", stated=0.0648, dp=4, derive=lambda: DEL19[0]),
    dict(name="D4-19 leakage mu=0", stated=0.0137, dp=4, derive=lambda: LEAK19[0]),
    dict(name="D4-19 delta mu=2", stated=0.0162, dp=4, derive=lambda: DEL19[2]),
    dict(name="D4-19 leakage mu=2", stated=0.00086, dp=5, derive=lambda: LEAK19[2]),
    dict(name="D4-19 leakage mu=2 in %", stated=0.09, dp=2, derive=lambda: 100 * LEAK19[2]),
    dict(name="D4-19 pi squared", stated=9.870, dp=3, derive=lambda: math.pi ** 2),
    dict(name="D4-19 delta squared", stated=0.001050, dp=6, derive=lambda: 0.0324 ** 2),
    dict(name="D4-19 km/h factor", stated=3.6, dp=1, derive=lambda: 3600 / 1000),
    dict(name="D4-19 error: amplitude loss mu=0", stated=0.0069, dp=4, derive=lambda: 1 - math.sqrt(1 - LEAK19[0])),
    # D4-20
    dict(name="D4-20 user elements per block", stated=132, dp=0, derive=lambda: RE20),
    dict(name="D4-20 bits per subframe", stated=7920, dp=0, derive=lambda: 25 * RE20 * 4 * 0.6),
    dict(name="D4-20 rate", stated=7.92, dp=2, derive=lambda: 25 * RE20 * 4 * 0.6 / 1e-3 / 1e6),
    dict(name="D4-20 bits per block per ms", stated=594, dp=0, derive=lambda: PER_RB20 * 1e3),
    dict(name="D4-20 rate per block", stated=0.594, dp=3, derive=lambda: PER_RB20),
    dict(name="D4-20 blocks bound", stated=33.7, dp=1, derive=lambda: 20 / PER_RB20),
    dict(name="D4-20 blocks", stated=34, dp=0, derive=lambda: NRB20),
    dict(name="D4-20 block width in kHz", stated=180, dp=0, derive=lambda: GRID20.shape[0] * 15),
    dict(name="D4-20 bandwidth in MHz", stated=6.12, dp=2, derive=lambda: NRB20 * 12 * 15e3 / 1e6),
    dict(name="D4-20 rate of 34 blocks", stated=20.20, dp=2, derive=lambda: 34 * PER_RB20),
    dict(name="D4-20 rate of 33 blocks", stated=19.60, dp=2, derive=lambda: 33 * PER_RB20),
    dict(name="D4-20 error: all symbols", stated=168, dp=0, derive=lambda: 12 * 14),
    dict(name="D4-20 error: overstatement", stated=1.27, dp=2, derive=lambda: 168 / RE20),
    dict(name="D4-20 error: blocks", stated=27, dp=0, derive=lambda: math.ceil(20 / (168 * 6 * 0.75 / 1e3))),
]


if __name__ == "__main__":
    import verify_drills
    sys.exit(verify_drills.main())
