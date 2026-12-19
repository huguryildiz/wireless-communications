"""Every number that Chapter 2 shows, computed in one place.
Run from slides/: python3 src/ch2/values.py   (prints each value and checks it against its source)
Source for the book values: Goldsmith, Wireless Communications (2005), Chapter 3, in the copy read."""
import math, random

C = 3e8                                                    # speed of light (m/s)


def db(x):
    """Power ratio to dB."""
    return 10 * math.log10(x)


def lam(f):
    """Wavelength (m) at carrier frequency f (Hz)."""
    return C / f


def fd_max(v, f):
    """Maximum Doppler shift (Hz) for speed v (m/s) at carrier f (Hz)."""
    return v / lam(f)


# ---------------------------------------------------------------- Rayleigh and Rician power statistics
def rayleigh_cdf(x):
    """P(power < x * average power) in Rayleigh fading (power is exponential)."""
    return 1 - math.exp(-x)


def rician_cdf(x, k):
    """P(power < x * average power) in Rician fading with linear K factor k (Poisson mixture of gamma CDFs)."""
    y = (k + 1) * x                                        # scaled threshold
    tot, pj = 0.0, math.exp(-k)                            # Poisson weight of j = 0
    term, cum = 1.0, 1.0                                   # y^j / j! and its running sum
    for j in range(0, 150):
        tot += pj * (1 - math.exp(-y) * cum)
        pj *= k / (j + 1)
        term *= y / (j + 1)
        cum += term
    return tot


def margin_db(p, k=0.0):
    """Fade margin (dB below the average power) that is exceeded with probability p. k = 0 is Rayleigh."""
    cdf = rayleigh_cdf if k == 0 else (lambda x: rician_cdf(x, k))
    lo, hi = 1e-9, 1.0
    for _ in range(200):                                   # bisection on the CDF
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if cdf(mid) < p else (lo, mid)
    return -db((lo + hi) / 2)


def simulate_power(n, k, seed=1):
    """Monte Carlo samples of power / average for Rician factor k (k = 0 is Rayleigh)."""
    r = random.Random(seed)
    a, s = math.sqrt(k / (k + 1)), math.sqrt(1 / (2 * (k + 1)))
    out = []
    for _ in range(n):
        x, y = a + r.gauss(0, s), r.gauss(0, s)
        out.append(x * x + y * y)
    return out


def k_lin(kdb):
    return 10 ** (kdb / 10)



def bessel_i0(x):
    """Modified Bessel function I0 by its power series."""
    t, tot, k = 1.0, 1.0, 0
    while t > 1e-16 * tot:
        k += 1
        t *= (x / 2) ** 2 / (k * k)
        tot += t
    return tot


def rician_env_pdf(r, k):
    """Envelope density for Rician factor k (linear) and average power 1; k = 0 is Rayleigh."""
    return 2 * (k + 1) * r * math.exp(-(k + 1) * r * r - k) * bessel_i0(2 * r * math.sqrt(k * (k + 1)))


def j0(x):
    """Bessel function J0 by numerical integration (classical time correlation of the channel)."""
    n = 400
    return sum(math.cos(x * math.sin(math.pi * (i + 0.5) / n)) for i in range(n)) / n


# fade probabilities for the slide table: gap below the average power (dB) -> probability
FADE_PROB = {g: rayleigh_cdf(10 ** (-g / 10)) for g in (10, 20, 30)}
# 99 % reliability margins: Rayleigh, K = 6 dB, K = 12 dB
M99 = {'Rayleigh': margin_db(0.01), 'K = 6 dB': margin_db(0.01, k_lin(6)), 'K = 12 dB': margin_db(0.01, k_lin(12))}

# Example 1: Wi-Fi link with a Rayleigh fading margin for 99 % reliability, 5 GHz, 20 m, free space
EX1 = dict(Pt=20.0, Gt=3.0, Gr=0.0, f=5e9, d=20.0, sens=-80.0)
EX1['L'] = 20 * math.log10(4 * math.pi * EX1['d'] * EX1['f'] / C)
EX1['Pr'] = EX1['Pt'] + EX1['Gt'] + EX1['Gr'] - EX1['L']
EX1['M'] = M99['Rayleigh']
EX1['slack'] = EX1['Pr'] - EX1['M'] - EX1['sens']

# Doppler examples
SPEEDS = {'walking 5 km/h': 5 / 3.6, 'car 50 km/h': 50 / 3.6, 'car 120 km/h': 120 / 3.6, 'train 300 km/h': 300 / 3.6}
CARRIERS = (0.9e9, 2.0e9, 3.5e9)
DOPPLER = {(n, f): fd_max(v, f) for n, v in SPEEDS.items() for f in CARRIERS}
EX3 = dict(v=108 / 3.6, f=2.0e9)                           # Example 3: car at 108 km/h, 2 GHz
EX3['lam'] = lam(EX3['f']); EX3['fd'] = fd_max(EX3['v'], EX3['f'])
EX4 = dict(v=50 / 3.6, f=0.9e9, T=1e-3, burst=0.1)         # Example 4: car at 50 km/h, 900 MHz, 1 ms packet, 100 ms burst
EX4['fd'] = fd_max(EX4['v'], EX4['f']); EX4['Tc'] = 1 / EX4['fd']
EX4['ratio'] = EX4['T'] / EX4['Tc']; EX4['burst_Tc'] = EX4['burst'] / EX4['Tc']

# Delay and delay spread
EXTRA_300M = 300.0 / C                                     # 1 microsecond
DELAY_TYPICAL = {'indoor': (10e-9, 1000e-9), 'urban': (1e-6, 10e-6), 'rural': (10e-6, 100e-6)}   # Goldsmith March 2020 draft Sec. 3.1


def delay_stats(profile):
    """Mean delay and RMS delay spread (s) of a list of (delay s, power dB)."""
    p = [10 ** (d / 10) for _, d in profile]
    tot = sum(p)
    mu = sum(t * w for (t, _), w in zip(profile, p)) / tot
    sd = math.sqrt(sum((t - mu) ** 2 * w for (t, _), w in zip(profile, p)) / tot)
    return mu, sd


# Example 5 profile: three paths
PROFILE = [(0.0, 0.0), (0.8e-6, -3.0), (2.65e-6, -6.0)]
EX5 = {}
EX5['mu'], EX5['sd'] = delay_stats(PROFILE)
EX5['Bc'] = 1 / EX5['sd']


def freq_corr(df, profile=PROFILE):
    """Magnitude of the correlation between the channel at two frequencies df apart (power-weighted path sum)."""
    import cmath
    p = [10 ** (d / 10) for _, d in profile]
    return abs(sum(w * cmath.exp(-2j * math.pi * df * t) for (t, _), w in zip(profile, p))) / sum(p)


# Example 6: coherence bandwidth for two environments and three systems
SIGMAS = {'office (50 ns)': 50e-9, 'city street (1 µs)': 1e-6}
SYSTEMS = {'GSM, 200 kHz': 200e3, '3G, 5 MHz': 5e6, 'LTE or Wi-Fi, 20 MHz': 20e6}


def verdict(B, Bc):
    """Flat if the signal is at most a fifth of Bc, selective if at least five times Bc, else borderline."""
    r = B / Bc
    return 'flat' if r <= 0.2 + 1e-9 else 'selective' if r >= 5 - 1e-9 else 'borderline'


EX6 = {(s, e): (1 / sg, B / (1 / sg), verdict(B, 1 / sg)) for s, B in SYSTEMS.items() for e, sg in SIGMAS.items()}

# Practice: classify three links (name, speed m/s, carrier Hz, symbol-block time s, bandwidth Hz, delay spread s)
PRACTICE = [('Bluetooth in a room', 1.0, 2.44e9, 1e-3, 1e6, 30e-9),
            ('5G NR 100 MHz, street', 3.0, 3.5e9, 0.5e-3, 100e6, 300e-9),
            ('Wi-Fi 20 MHz on a train', 83.3, 5.0e9, 1e-3, 20e6, 100e-9)]
PRACT = []
for name, v, f, T, B, sg in PRACTICE:
    fd = fd_max(v, f); Tc = 1 / fd; Bc = 1 / sg
    PRACT.append(dict(name=name, fd=fd, Tc=Tc, Bc=Bc, T=T, B=B, time='Yes' if T <= 0.2 * Tc else 'No' if T >= Tc else 'partly', freq=verdict(B, Bc)))

if __name__ == '__main__':
    assert abs(lam(900e6) - 0.3333) < 1e-3 and abs(lam(2.4e9) - 0.125) < 1e-9
    assert abs(FADE_PROB[10] - 0.09516) < 1e-4 and abs(FADE_PROB[20] - 0.00995) < 1e-5 and abs(FADE_PROB[30] - 0.0009995) < 1e-6
    assert abs(M99['Rayleigh'] - 19.98) < 0.01 and abs(M99['K = 6 dB'] - 11.55) < 0.05 and abs(M99['K = 12 dB'] - 4.60) < 0.05   # also found by an independent Codex calculation
    # Monte Carlo check of the distributions (200 000 samples each)
    for k, name in ((0, 'Rayleigh'), (k_lin(6), 'K = 6 dB'), (k_lin(12), 'K = 12 dB')):
        s = simulate_power(200000, k)
        assert abs(sum(s) / len(s) - 1) < 0.01, 'average power is not 1'
        for x in (0.01, 0.1, 0.5):
            emp = sum(1 for v in s if v < x) / len(s)
            th = rayleigh_cdf(x) if k == 0 else rician_cdf(x, k)
            assert abs(emp - th) < 0.004 + 0.05 * th, (name, x, emp, th)
    for k in (0, k_lin(6), k_lin(12)):                     # each envelope density integrates to 1 and has average power 1
        dr = 0.002
        rs = [dr * (i + 0.5) for i in range(int(4 / dr))]
        assert abs(sum(rician_env_pdf(r, k) * dr for r in rs) - 1) < 1e-3
        assert abs(sum(r * r * rician_env_pdf(r, k) * dr for r in rs) - 1) < 2e-3
    assert abs(j0(0) - 1) < 1e-9 and abs(j0(2 * math.pi) - 0.2203) < 1e-3   # J0(2 pi) = 0.2203
    assert abs(EX3['fd'] - 200) < 1e-9                     # 30 m/s / 0.15 m
    assert abs(EX4['fd'] - 41.67) < 0.01 and abs(EX4['Tc'] - 0.024) < 1e-4
    assert abs(EXTRA_300M - 1e-6) < 1e-12
    assert abs(EX5['sd'] - 0.905e-6) < 0.002e-6, EX5      # by hand: mean 0.609 us, E[t^2] 1.190 us^2, variance 0.819, sigma 0.905 us
    assert freq_corr(50e3) > 0.9 and freq_corr(2e6) < 0.35, (freq_corr(50e3), freq_corr(2e6))   # Example 5 (b)
    for name in ('M99', 'FADE_PROB', 'EX1', 'EX3', 'EX4', 'EX5', 'EX6', 'PRACT'):
        print(name, globals()[name])
    for k, v in DOPPLER.items():
        print(k, round(v, 1))
    print('all checks passed')
