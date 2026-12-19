"""Every number that Chapter 1 shows, computed in one place.
Run from slides/: python3 src/ch1/values.py   (prints each value and checks it against its source)"""
import math

C = 3e8                                                    # speed of light (m/s)
K_B, T0 = 1.380649e-23, 290.0                              # Boltzmann constant (J/K), reference temperature (K)


def db(x):
    """Power ratio to dB."""
    return 10 * math.log10(x)


def dbm(p_w):
    """Power in watts to dBm."""
    return db(p_w / 1e-3)


def fspl(d, f):
    """Free-space path loss (dB) between isotropic antennas at distance d (m), frequency f (Hz)."""
    return 20 * math.log10(4 * math.pi * d * f / C)


def logdist(d, d0, L0, n):
    """Log-distance path loss (dB) at d, with loss L0 at reference distance d0 and exponent n."""
    return L0 + 10 * n * math.log10(d / d0)


def Q(x):
    """Gaussian tail probability."""
    return 0.5 * math.erfc(x / math.sqrt(2))


def Qinv(p):
    """Inverse of Q by bisection."""
    lo, hi = -10.0, 10.0
    for _ in range(200):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if Q(mid) > p else (lo, mid)
    return (lo + hi) / 2


def coverage(gamma, sigma, a=0.0):
    """Cell coverage fraction for log-distance loss and log-normal shadowing (Goldsmith 2019 draft eq. 2.48/2.49)."""
    b = 10 * gamma * math.log10(math.e) / sigma
    return Q(a) + math.exp((2 - 2 * a * b) / b ** 2) * Q((2 - a * b) / b)


# thermal noise density at 290 K (dBm/Hz)
N0_DBM = dbm(K_B * T0)
# noise floor for three bandwidths (dBm), thermal only
NOISE = {bw: N0_DBM + db(bw) for bw in (200e3, 20e6, 100e6)}

# Example 1: Wi-Fi link at 2.4 GHz, 30 m indoors, two plasterboard walls (assumed 3.4 dB each: Goldsmith 2019 draft Table 2.5, double plasterboard near 1 GHz)
EX1 = dict(Pt=20.0, Gt=2.0, Gr=0.0, f=2.4e9, d=30.0, walls=2, wall_loss=3.4, sens=-82.0)
EX1['fspl'] = fspl(EX1['d'], EX1['f'])
EX1['L'] = EX1['fspl'] + EX1['walls'] * EX1['wall_loss']
EX1['Pr'] = EX1['Pt'] + EX1['Gt'] + EX1['Gr'] - EX1['L']
EX1['margin'] = EX1['Pr'] - EX1['sens']

# Example 2: free-space loss at 2.4 GHz, 100 m
EX2 = dict(f=2.4e9, d=100.0)
EX2['lam'] = C / EX2['f']
EX2['ratio'] = 4 * math.pi * EX2['d'] / EX2['lam']
EX2['L'] = fspl(EX2['d'], EX2['f'])

# Example 3: coverage radius at 900 MHz, n = 3.5, reference 100 m in free space
EX3 = dict(Pt=30.0, Gt=10.0, Gr=0.0, sens=-95.0, f=900e6, d0=100.0, n=3.5)
EX3['L0'] = fspl(EX3['d0'], EX3['f'])
EX3['Lmax'] = EX3['Pt'] + EX3['Gt'] + EX3['Gr'] - EX3['sens']
EX3['dec'] = (EX3['Lmax'] - EX3['L0']) / (10 * EX3['n'])
EX3['R'] = EX3['d0'] * 10 ** EX3['dec']

# Example 4: outage at the cell edge, margin 8 dB, sigma 8 dB
EX4 = dict(M=8.0, sigma=8.0)
EX4['z'] = EX4['M'] / EX4['sigma']
EX4['Pout'] = Q(EX4['z'])

# Example 5: transmit power for 95 % edge reliability, sigma 6 dB
EX5 = dict(sens=-95.0, L=125.0, G=10.0, sigma=6.0, rel=0.95)
EX5['z'] = Qinv(1 - EX5['rel'])
EX5['M'] = EX5['z'] * EX5['sigma']
EX5['Pt'] = EX5['sens'] + EX5['L'] - EX5['G'] + EX5['M']

# Practice: 3.5 GHz small cell, 200 m, n = 3, reference 10 m in free space, sigma 6 dB, 90 % reliability
PR = dict(Pt=24.0, Gt=8.0, Gr=0.0, f=3.5e9, d0=10.0, d=200.0, n=3.0, sigma=6.0, rel=0.90, sens=-100.0)
PR['L0'] = fspl(PR['d0'], PR['f'])
PR['L'] = logdist(PR['d'], PR['d0'], PR['L0'], PR['n'])
PR['Pr'] = PR['Pt'] + PR['Gt'] + PR['Gr'] - PR['L']
PR['M'] = Qinv(1 - PR['rel']) * PR['sigma']
PR['slack'] = PR['Pr'] - PR['M'] - PR['sens']

# fade margin table: reliability -> z
MARGINS = {r: Qinv(1 - r) for r in (0.90, 0.95, 0.99)}
# Q table rows shown on the slide
QTAB = [(z, Q(z)) for z in (0.5, 1.0, 1.28, 1.5, 1.645, 2.0, 2.33, 3.0)]

# cell coverage (Goldsmith 2019 draft Table 2.3: a = 0)
COVER = {(g, s): coverage(g, s) for g in (2, 4, 6) for s in (4, 8, 12)}
COVER_BOOK = {(2, 4): .77, (2, 8): .67, (2, 12): .63, (4, 4): .85, (4, 8): .77, (4, 12): .71, (6, 4): .90, (6, 8): .83, (6, 12): .77}

# two-ray critical distance for Goldsmith 2019 draft Fig. 2.4 parameters (ht 50 m, hr 2 m, 900 MHz): book says 1.2 km
TWO_RAY = dict(ht=50.0, hr=2.0, f=900e6)
TWO_RAY['dc'] = 4 * TWO_RAY['ht'] * TWO_RAY['hr'] / (C / TWO_RAY['f'])

if __name__ == '__main__':
    assert abs(N0_DBM - (-174)) < 0.05, N0_DBM                        # -174 dBm/Hz at 290 K
    assert all(abs(COVER[k] - COVER_BOOK[k]) < 0.01 for k in COVER), COVER    # matches Goldsmith 2019 draft Table 2.3 to its rounding
    assert abs(TWO_RAY['dc'] - 1200) < 1                               # Goldsmith 2019 draft: d_c = 1.2 km
    assert abs(MARGINS[0.95] - 1.645) < 0.001
    for name in ('N0_DBM', 'NOISE', 'EX1', 'EX2', 'EX3', 'EX4', 'EX5', 'PR', 'MARGINS', 'QTAB', 'TWO_RAY'):
        print(name, globals()[name])
    print('all checks passed')
