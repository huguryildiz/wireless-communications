"""Re-derives every number stated in the Chapter 6 practice solutions.

Each entry of CHECKS reaches a stated number by a route the worked solution
does not take: the cluster sizes by enumerating (i, j) pairs, the reuse
distance from the coordinates of a hexagonal lattice, cell areas by the
shoelace formula on the hexagon's corners, the SIR and SINR from received
powers in milliwatts, the handoff points as numerical roots of the power
difference, every Erlang chain by solving its generator matrix, the users of
a cell and the cells of a city by brute-force search, and the cell radius by
a root of the full link budget.

Entries named "(substitution)" redo the arithmetic a solution prints with the
rounded values it prints, so each printed step follows from the one before.

A check carries `dp` when the solution prints the number rounded to that
many decimal places, and `tol` (relative) otherwise.

Run from verify/:  ../.venv/bin/python drills_m6.py
"""

import math
import sys

import numpy as np
from scipy import optimize

DEFAULT_TOL = 5e-3
C0 = 3e8                               # the course takes c = 3e8 m/s

# ── generic tools ──────────────────────────────────────────────────────────


def db(ratio):
    """A power ratio in dB."""
    return 10 * math.log10(ratio)


def root(fn, lo, hi):
    """The root of fn on [lo, hi] by Brent's method."""
    return optimize.brentq(fn, lo, hi, xtol=1e-12)


def allowed(limit=60):
    """Every cluster size i^2 + ij + j^2 up to limit, by enumeration."""
    return sorted({i * i + i * j + j * j for i in range(9) for j in range(9)} - {0})


def hex_corners(r, cx=0.0, cy=0.0):
    """The six corners of a hexagon of radius r (centre to corner)."""
    return [(cx + r * math.cos(math.radians(90 + 60 * k)), cy + r * math.sin(math.radians(90 + 60 * k)))
            for k in range(6)]


def hex_area(r):
    """Area of a hexagon of radius r by the shoelace formula on its corners."""
    p = hex_corners(r)
    return 0.5 * abs(sum(p[k][0] * p[k - 1][1] - p[k - 1][0] * p[k][1] for k in range(6)))


def lattice_point(i, j, r):
    """Centre of the co-channel cell: i steps along a row, a 60 degree turn, j steps."""
    s = math.sqrt(3) * r
    u, v = np.array([s, 0.0]), np.array([s / 2, 1.5 * r])
    return i * u + j * v


def cochannel_distance(n_cluster, r):
    """Smallest distance to a co-channel centre, found from the lattice points."""
    for i in range(9):
        for j in range(9):
            if i * i + i * j + j * j == n_cluster:
                return float(np.linalg.norm(lattice_point(i, j, r)))
    raise ValueError(n_cluster)


def edge_sir(d, r, n, i0=6, pt_dbm=40.0):
    """Edge SIR from received powers in mW: wanted at r, i0 interferers at d."""
    pw = 10 ** (pt_dbm / 10) * r ** (-n)
    pi = i0 * 10 ** (pt_dbm / 10) * d ** (-n)
    return pw / pi


def sinr_mw(snr_db, sir, pt_dbm=40.0, r=1.0, n=4.0):
    """SINR from powers in mW: the noise power is set by the SNR, the interference by the SIR."""
    s = 10 ** (pt_dbm / 10) * r ** (-n)
    noise = s / 10 ** (snr_db / 10)
    interf = s / sir
    return s / (noise + interf)


def chain(c, g, an, ah):
    """Stationary probabilities of a birth-death channel chain from its generator matrix.
    New calls enter below c - g, handoff calls below c; the mean holding time is 1."""
    q = np.zeros((c + 1, c + 1))
    for k in range(c + 1):
        if k < c:
            q[k, k + 1] = (an + ah) if k < c - g else ah     # arrivals
        if k > 0:
            q[k, k - 1] = k                                    # departures
        q[k, k] = -q[k].sum()
    m = np.vstack([q.T, np.ones(c + 1)])
    rhs = np.zeros(c + 2)
    rhs[-1] = 1
    return np.linalg.lstsq(m, rhs, rcond=None)[0]


def erlang_b(a, c):
    """Erlang B by the direct sum of Poisson terms, not the recursion."""
    terms = [a ** j / math.factorial(j) for j in range(c + 1)]
    return terms[-1] / sum(terms)


def blocking_chain(a, c):
    """Erlang B as the full-state probability of the M/M/c/c generator."""
    return float(chain(c, 0, a, 0)[c])


def carried_chain(a, c):
    """Carried traffic as the mean number of busy channels of the M/M/c/c chain."""
    p = chain(c, 0, a, 0)
    return float(np.dot(np.arange(c + 1), p))


def a_at(p, c):
    """Offered traffic that c channels accept at blocking p, by a root of the direct sum."""
    return root(lambda a: erlang_b(a, c) - p, 1e-6, 10 * c + 50)


def users_at(p, c, au):
    """Largest number of users whose traffic c channels carry at blocking p, by search."""
    u = 0
    while erlang_b((u + 1) * au, c) <= p:
        u += 1
    return u


def cells_for(area, cell):
    """Smallest whole number of cells whose total area covers the region, by search."""
    k = 1
    while k * cell < area:
        k += 1
    return k


def chord_through_centre(r, angle_deg):
    """Length of a straight line through the centre of a hexagon, by intersecting it with each edge."""
    p = hex_corners(r)
    d = np.array([math.cos(math.radians(angle_deg)), math.sin(math.radians(angle_deg))])
    ts = []
    for k in range(6):
        a, b = np.array(p[k - 1]), np.array(p[k])
        m = np.column_stack([d, a - b])
        if abs(np.linalg.det(m)) < 1e-12:
            continue
        t, s = np.linalg.solve(m, a)
        if -1e-9 <= s <= 1 + 1e-9:
            ts.append(t)
    return max(ts) - min(ts)


def fspl(d, f):
    """Free-space path loss in dB as a linear Friis ratio."""
    return -db((C0 / f / (4 * math.pi * d)) ** 2)


# ── D6-01 ──────────────────────────────────────────────────────────────────
N1 = min(n for n in allowed() if cochannel_distance(n, 0.8) >= 4)
D1 = cochannel_distance(N1, 0.8)

# ── D6-02 ──────────────────────────────────────────────────────────────────
D2 = float(np.linalg.norm(lattice_point(3, 2, 0.5)))

# ── D6-03 ──────────────────────────────────────────────────────────────────
A3, A3N = hex_area(1.5), hex_area(0.75)
K3, K3N = cells_for(700, A3), cells_for(700, A3N)
DROP3 = db((0.75 / 1.5) ** (-3.5))      # power ratio for the same edge power

# ── D6-04 ──────────────────────────────────────────────────────────────────
A4 = hex_area(1.2)
K4 = cells_for(400, A4)
S4 = len(range(0, 15_000_000, 25_000))  # channels of 25 kHz in 15 MHz, counted

# ── D6-05 ──────────────────────────────────────────────────────────────────
D5 = cochannel_distance(9, 1.2)
S5 = {n: edge_sir(D5, 1.2, n) for n in (2.5, 3.5, 4.5)}
DR5 = root(lambda x: db(edge_sir(x, 1, 3)) - 18, 1, 50)
N5 = min(n for n in allowed() if db(edge_sir(cochannel_distance(n, 1), 1, 3)) >= 18)

# ── D6-06 ──────────────────────────────────────────────────────────────────
NB6 = root(lambda nn: db(edge_sir(math.sqrt(3 * nn), 1, 3.5)) - 14, 0.5, 50)
N6 = min(n for n in allowed() if db(edge_sir(cochannel_distance(n, 1), 1, 3.5)) >= 14)

# ── D6-07 ──────────────────────────────────────────────────────────────────
N7 = min(n for n in allowed() if db(edge_sir(cochannel_distance(n, 1), 1, 4)) >= 15)

# ── D6-09 ──────────────────────────────────────────────────────────────────
DIFF9 = lambda d: -30 * math.log10(1500 - d) + 30 * math.log10(d)
DH9 = root(lambda d: DIFF9(d) - 4, 1, 1499)
DR9 = root(lambda d: DIFF9(d) + 4, 1, 1499)

# ── D6-10 ──────────────────────────────────────────────────────────────────
DIAM10 = lambda r: chord_through_centre(r, 90)          # corner to corner: the diameter 2R
V10 = 72 * 1000 / 3600

# ── D6-11 ──────────────────────────────────────────────────────────────────
P11 = chain(6, 1, 2, 0.5)
Q11 = P11 / P11[0]                      # unnormalised, q0 = 1
P11N = chain(6, 0, 2, 0.5)

# ── D6-12 ──────────────────────────────────────────────────────────────────
PA12 = lambda d: 16 - 35 * math.log10(d)
DMAX12 = root(lambda d: PA12(d) + 91, 1, 1e4)
HMAX12 = 35 * math.log10(DMAX12 / (1800 - DMAX12))
DH12 = root(lambda d: PA12(1800 - d) - PA12(d) - 6, 1, 1799)
DH12_10 = root(lambda d: PA12(1800 - d) - PA12(d) - 10, 1, 1799)

# ── D6-13 ──────────────────────────────────────────────────────────────────
B13 = {c: blocking_chain(3, c) for c in range(1, 10)}
C13 = min(c for c in range(1, 20) if blocking_chain(3, c) <= 0.01)

# ── D6-17 ──────────────────────────────────────────────────────────────────
PL17 = lambda d: fspl(100, 2.6e9) + 38 * math.log10(d / 100)
R17 = root(lambda d: PL17(d) - 137, 100, 1e6)
R17E = root(lambda d: PL17(d) - 161, 100, 1e7)
A17 = hex_area(R17 / 1000)
K17 = cells_for(2400, A17)
PMAX17 = db(10 ** 4.3 * 10 ** 1.7 / 10 ** (-10.1))     # mW ratio of transmit EIRP to sensitivity

# ── D6-18 ──────────────────────────────────────────────────────────────────
A18 = hex_area(1.25)
K18 = cells_for(812, A18)
U18 = users_at(0.02, 80, 0.025)

# ── D6-19 ──────────────────────────────────────────────────────────────────
U19 = users_at(0.02, 60, 0.03)
K19 = min(k for k in range(1, 1000) if k * U19 >= 300000)
R19 = root(lambda r: hex_area(r) * K19 - 1500, 0.1, 10)

# ── D6-20 ──────────────────────────────────────────────────────────────────
PL20 = lambda d, f, g=0: fspl(1, f) + 30 * math.log10(d) - g
LMAX20 = PL20(400, 3.5e9)
R20A = root(lambda d: PL20(d, 26e9) - LMAX20, 1, 1e4)
# coherent array: 32 unit-power-split elements, fields add in phase at the user
G20 = db(abs(np.sum(np.ones(32) / math.sqrt(32))) ** 2)
R20B = root(lambda d: PL20(d, 26e9, G20) - LMAX20, 1, 1e4)

CHECKS = [
    # D6-01
    dict(name="D6-01 bound on N", stated=8.33, dp=2, derive=lambda: root(lambda x: math.sqrt(3 * x) - 5, 1, 50)),
    dict(name="D6-01 smallest allowed N", stated=9, dp=0, derive=lambda: N1),
    dict(name="D6-01 sqrt 27", stated=5.196, dp=3, derive=lambda: D1 / 0.8),
    dict(name="D6-01 reuse distance", stated=4.157, dp=3, derive=lambda: D1),
    dict(name="D6-01 channels share", stated=93.33, dp=2, derive=lambda: 840 / N1),
    dict(name="D6-01 channels per cell", stated=93, dp=0, derive=lambda: max(k for k in range(200) if N1 * k <= 840)),
    dict(name="D6-01 channels used", stated=837, dp=0, derive=lambda: N1 * max(k for k in range(200) if N1 * k <= 840)),
    dict(name="D6-01 D squared", stated=17.28, dp=2, derive=lambda: D1 ** 2),
    dict(name="D6-01 3R^2", stated=1.92, dp=2, derive=lambda: 3 * 0.8 ** 2),
    dict(name="D6-01 R squared", stated=0.64, dp=2, derive=lambda: hex_area(0.8) / hex_area(1)),
    dict(name="D6-01 check N", stated=9.00, dp=2, derive=lambda: D1 ** 2 / (3 * 0.64)),
    dict(name="D6-01 error: D for N=7", stated=3.666, dp=3, derive=lambda: cochannel_distance(7, 0.8)),
    # D6-02
    dict(name="D6-02 cluster", stated=19, dp=0, derive=lambda: D2 ** 2 / (3 * 0.25)),
    dict(name="D6-02 first leg squared", stated=6.75, dp=2, derive=lambda: float(np.linalg.norm(lattice_point(3, 0, 0.5))) ** 2),
    dict(name="D6-02 second leg squared", stated=3.00, dp=2, derive=lambda: float(np.linalg.norm(lattice_point(0, 2, 0.5))) ** 2),
    dict(name="D6-02 cross term", stated=4.50, dp=2, derive=lambda: D2 ** 2 - 6.75 - 3.0),
    dict(name="D6-02 D squared", stated=14.25, dp=2, derive=lambda: D2 ** 2),
    dict(name="D6-02 D", stated=3.775, dp=3, derive=lambda: D2),
    dict(name="D6-02 3R^2", stated=0.75, dp=2, derive=lambda: 3 * 0.25),
    dict(name="D6-02 R squared", stated=0.25, dp=2, derive=lambda: hex_area(0.5) / hex_area(1)),
    dict(name="D6-02 D over R", stated=7.550, dp=3, derive=lambda: D2 / 0.5),
    dict(name="D6-02 sqrt 3N", stated=57, dp=0, derive=lambda: (D2 / 0.5) ** 2),
    dict(name="D6-02 error: D squared", stated=5.25, dp=2, derive=lambda: float(np.linalg.norm(lattice_point(3, -2, 0.5))) ** 2),
    dict(name="D6-02 error: D", stated=2.291, dp=3, derive=lambda: cochannel_distance(7, 0.5)),
    dict(name="D6-02 angle between the moves", stated=120, dp=0,
         derive=lambda: math.degrees(math.acos(np.dot(-lattice_point(1, 0, 1), lattice_point(0, 1, 1)) / 3))),
    # D6-03
    dict(name="D6-03 hexagon factor", stated=2.598, dp=3, derive=lambda: hex_area(1)),
    dict(name="D6-03 cell area", stated=5.846, dp=3, derive=lambda: A3),
    dict(name="D6-03 cells before", stated=119.7, dp=1, derive=lambda: 700 / A3),
    dict(name="D6-03 cells before, whole", stated=120, dp=0, derive=lambda: K3),
    dict(name="D6-03 calls before", stated=6000, dp=0, derive=lambda: K3 * 50),
    dict(name="D6-03 new cell area", stated=1.4614, dp=4, derive=lambda: A3N),
    dict(name="D6-03 cells after, share", stated=478.99, dp=2, derive=lambda: 700 / A3N),
    dict(name="D6-03 cells after, share (substitution)", stated=478.99, dp=2, derive=lambda: 700 / 1.4614),
    dict(name="D6-03 cells after", stated=479, dp=0, derive=lambda: K3N),
    dict(name="D6-03 calls after", stated=23950, dp=0, derive=lambda: K3N * 50),
    dict(name="D6-03 log10 2", stated=0.30103, dp=5, derive=lambda: math.log(2) / math.log(10)),
    dict(name="D6-03 power drop", stated=10.54, dp=2, derive=lambda: DROP3),
    dict(name="D6-03 new power", stated=32.46, dp=2, derive=lambda: 43 - DROP3),
    dict(name="D6-03 ratio of counts", stated=3.99, dp=2, derive=lambda: K3N / K3),
    dict(name="D6-03 error: half area cells", stated=240, dp=0, derive=lambda: cells_for(700, A3 / 2)),
    # D6-04
    dict(name="D6-04 channels", stated=600, dp=0, derive=lambda: S4),
    dict(name="D6-04 channels N=4", stated=150, dp=0, derive=lambda: S4 // 4),
    dict(name="D6-04 channels N=7 share", stated=85.71, dp=2, derive=lambda: S4 / 7),
    dict(name="D6-04 channels N=7", stated=85, dp=0, derive=lambda: max(k for k in range(200) if 7 * k <= S4)),
    dict(name="D6-04 hexagon factor", stated=2.598, dp=3, derive=lambda: hex_area(1)),
    dict(name="D6-04 cell area", stated=3.741, dp=3, derive=lambda: A4),
    dict(name="D6-04 cells share", stated=106.9, dp=1, derive=lambda: 400 / A4),
    dict(name="D6-04 cells", stated=107, dp=0, derive=lambda: K4),
    dict(name="D6-04 calls N=4", stated=16050, dp=0, derive=lambda: K4 * (S4 // 4)),
    dict(name="D6-04 calls N=7", stated=9095, dp=0, derive=lambda: K4 * (S4 // 7)),
    dict(name="D6-04 calls N=12", stated=5350, dp=0, derive=lambda: K4 * (S4 // 12)),
    dict(name="D6-04 sqrt 12", stated=3.46, dp=2, derive=lambda: cochannel_distance(4, 1)),
    dict(name="D6-04 clusters", stated=26.75, dp=2, derive=lambda: K4 / 4),
    dict(name="D6-04 error: channels needed", stated=602, dp=0, derive=lambda: 7 * math.ceil(S4 / 7)),
    # D6-05
    dict(name="D6-05 D over R", stated=5.196, dp=3, derive=lambda: D5 / 1.2),
    dict(name="D6-05 D", stated=6.235, dp=3, derive=lambda: D5),
    dict(name="D6-05 exponent n=2.5", stated=1.25, dp=2, derive=lambda: 2.5 / 2),
    dict(name="D6-05 exponent n=3.5", stated=1.75, dp=2, derive=lambda: 3.5 / 2),
    dict(name="D6-05 exponent n=4.5", stated=2.25, dp=2, derive=lambda: 4.5 / 2),
    dict(name="D6-05 27^1.25", stated=61.55, dp=2, derive=lambda: 6 * S5[2.5]),
    dict(name="D6-05 SIR n=2.5", stated=10.26, dp=2, derive=lambda: S5[2.5]),
    dict(name="D6-05 SIR n=2.5 dB", stated=10.11, dp=2, derive=lambda: db(S5[2.5])),
    dict(name="D6-05 27^1.75", stated=319.81, dp=2, derive=lambda: 6 * S5[3.5]),
    dict(name="D6-05 SIR n=3.5", stated=53.30, dp=2, derive=lambda: S5[3.5]),
    dict(name="D6-05 SIR n=3.5 dB", stated=17.27, dp=2, derive=lambda: db(S5[3.5])),
    dict(name="D6-05 27^2.25", stated=1661.76, dp=2, derive=lambda: 6 * S5[4.5]),
    dict(name="D6-05 SIR n=4.5", stated=276.96, dp=2, derive=lambda: S5[4.5]),
    dict(name="D6-05 SIR n=4.5 dB", stated=24.42, dp=2, derive=lambda: db(S5[4.5])),
    dict(name="D6-05 gain per unit of n", stated=7.157, dp=3, derive=lambda: (db(S5[4.5]) - db(S5[2.5])) / 2),
    dict(name="D6-05 target ratio", stated=63.1, dp=1, derive=lambda: 10 ** 1.8),
    dict(name="D6-05 6 SIR0 (substitution)", stated=378.6, dp=1, derive=lambda: 6 * 63.1),
    dict(name="D6-05 D over R for 18 dB", stated=7.234, dp=3, derive=lambda: DR5),
    dict(name="D6-05 D for 18 dB", stated=8.68, dp=2, derive=lambda: 1.2 * DR5),
    dict(name="D6-05 3N bound", stated=52.33, dp=2, derive=lambda: DR5 ** 2),
    dict(name="D6-05 N bound", stated=17.44, dp=2, derive=lambda: root(lambda x: math.sqrt(3 * x) - DR5, 1, 50)),
    dict(name="D6-05 smallest allowed N", stated=19, dp=0, derive=lambda: N5),
    dict(name="D6-05 3N for N=19", stated=57, dp=0, derive=lambda: (cochannel_distance(N5, 1)) ** 2),
    dict(name="D6-05 sqrt 57", stated=7.550, dp=3, derive=lambda: cochannel_distance(N5, 1)),
    dict(name="D6-05 D for N=19", stated=9.06, dp=2, derive=lambda: cochannel_distance(N5, 1.2)),
    dict(name="D6-05 log10 27", stated=1.43136, dp=5, derive=lambda: math.log(27) / math.log(10)),
    dict(name="D6-05 10 log 6", stated=7.7815, dp=4, derive=lambda: math.log(6) / math.log(10) * 10),
    dict(name="D6-05 5n for n=4.5", stated=22.5, dp=1, derive=lambda: 5 * 4.5),
    dict(name="D6-05 product (substitution)", stated=32.2056, dp=4, derive=lambda: 22.5 * 1.43136),
    dict(name="D6-05 check total (substitution)", stated=24.42, dp=2, derive=lambda: 32.2056 - 7.7815),
    dict(name="D6-05 exponent of 57", stated=1.5, dp=1, derive=lambda: 3 / 2),
    dict(name="D6-05 57^1.5", stated=430.3, dp=1, derive=lambda: 6 * edge_sir(cochannel_distance(19, 1), 1, 3)),
    dict(name="D6-05 SIR N=19", stated=71.72, dp=2, derive=lambda: edge_sir(cochannel_distance(19, 1), 1, 3)),
    dict(name="D6-05 SIR N=19 dB", stated=18.56, dp=2, derive=lambda: db(edge_sir(cochannel_distance(19, 1), 1, 3))),
    dict(name="D6-05 error: dB without the six", stated=17.89, dp=2, derive=lambda: db(6 * S5[2.5])),
    dict(name="D6-05 error: excess", stated=7.78, dp=2, derive=lambda: db(6 * S5[2.5]) - db(S5[2.5])),
    # D6-06
    dict(name="D6-06 target ratio", stated=25.12, dp=2, derive=lambda: 10 ** 1.4),
    dict(name="D6-06 6 SIR0", stated=150.7, dp=1, derive=lambda: 6 * 10 ** 1.4),
    dict(name="D6-06 3N bound", stated=17.565, dp=3, derive=lambda: 3 * NB6),
    dict(name="D6-06 N bound", stated=5.86, dp=2, derive=lambda: NB6),
    dict(name="D6-06 exponent", stated=1.75, dp=2, derive=lambda: 3.5 / 2),
    dict(name="D6-06 smallest allowed N", stated=7, dp=0, derive=lambda: N6),
    dict(name="D6-06 21^1.75", stated=206.0, dp=1, derive=lambda: 6 * edge_sir(cochannel_distance(7, 1), 1, 3.5)),
    dict(name="D6-06 SIR N=7", stated=34.33, dp=2, derive=lambda: edge_sir(cochannel_distance(N6, 1), 1, 3.5)),
    dict(name="D6-06 SIR N=7 dB", stated=15.36, dp=2, derive=lambda: db(edge_sir(cochannel_distance(N6, 1), 1, 3.5))),
    dict(name="D6-06 channels", stated=100, dp=0, derive=lambda: len(range(0, 20_000_000, 200_000))),
    dict(name="D6-06 channels share", stated=14.29, dp=2, derive=lambda: 100 / N6),
    dict(name="D6-06 12^1.75", stated=77.369, dp=3, derive=lambda: 6 * edge_sir(cochannel_distance(4, 1), 1, 3.5)),
    dict(name="D6-06 SIR N=4", stated=12.89, dp=2, derive=lambda: edge_sir(cochannel_distance(4, 1), 1, 3.5)),
    dict(name="D6-06 SIR N=4 (substitution)", stated=12.89, dp=2, derive=lambda: 77.369 / 6),
    dict(name="D6-06 SIR N=4 dB", stated=11.10, dp=2, derive=lambda: db(edge_sir(cochannel_distance(4, 1), 1, 3.5))),
    # D6-07
    dict(name="D6-07 (3N)^2 N=3", stated=81, dp=0, derive=lambda: cochannel_distance(3, 1) ** 4),
    dict(name="D6-07 (3N)^2 N=4", stated=144, dp=0, derive=lambda: cochannel_distance(4, 1) ** 4),
    dict(name="D6-07 (3N)^2 N=7", stated=441, dp=0, derive=lambda: cochannel_distance(7, 1) ** 4),
    dict(name="D6-07 SIR N=3", stated=13.5, dp=1, derive=lambda: edge_sir(cochannel_distance(3, 1), 1, 4)),
    dict(name="D6-07 SIR N=3 dB", stated=11.30, dp=2, derive=lambda: db(edge_sir(cochannel_distance(3, 1), 1, 4))),
    dict(name="D6-07 SIR N=4 dB", stated=13.80, dp=2, derive=lambda: db(edge_sir(cochannel_distance(4, 1), 1, 4))),
    dict(name="D6-07 SIR N=7", stated=73.5, dp=1, derive=lambda: edge_sir(cochannel_distance(7, 1), 1, 4)),
    dict(name="D6-07 SIR N=7 dB", stated=18.66, dp=2, derive=lambda: db(edge_sir(cochannel_distance(7, 1), 1, 4))),
    dict(name="D6-07 smallest omni N", stated=7, dp=0, derive=lambda: N7),
    dict(name="D6-07 sectored SIR", stated=40.5, dp=1, derive=lambda: edge_sir(cochannel_distance(3, 1), 1, 4, 2)),
    dict(name="D6-07 sectored SIR dB", stated=16.07, dp=2, derive=lambda: db(edge_sir(cochannel_distance(3, 1), 1, 4, 2))),
    dict(name="D6-07 spare", stated=1.07, dp=2, derive=lambda: db(edge_sir(cochannel_distance(3, 1), 1, 4, 2)) - 15),
    dict(name="D6-07 omni share", stated=42.86, dp=2, derive=lambda: 300 / N7),
    dict(name="D6-07 channels a sectored site", stated=100, dp=0, derive=lambda: 300 / 3),
    dict(name="D6-07 channels a site", stated=99, dp=0, derive=lambda: 3 * max(k for k in range(200) if 3 * k <= 100)),
    dict(name="D6-07 gain factor", stated=2.36, dp=2, derive=lambda: 99 / max(k for k in range(200) if N7 * k <= 300)),
    dict(name="D6-07 sector gain", stated=4.77, dp=2, derive=lambda: db(edge_sir(3, 1, 4, 2) / edge_sir(3, 1, 4))),
    dict(name="D6-07 error: i0=3", stated=14.31, dp=2, derive=lambda: db(edge_sir(cochannel_distance(3, 1), 1, 4, 3))),
    # D6-08
    dict(name="D6-08 (3N)^2 N=4", stated=144, dp=0, derive=lambda: cochannel_distance(4, 1) ** 4),
    dict(name="D6-08 (3N)^2 N=7", stated=441, dp=0, derive=lambda: cochannel_distance(7, 1) ** 4),
    dict(name="D6-08 SIR dB", stated=13.80, dp=2, derive=lambda: db(edge_sir(cochannel_distance(4, 1), 1, 4))),
    dict(name="D6-08 SNR ratio", stated=100, dp=0, derive=lambda: 10 ** (20 / 10)),
    dict(name="D6-08 one over SIR", stated=0.04167, dp=5, derive=lambda: 1 / edge_sir(cochannel_distance(4, 1), 1, 4)),
    dict(name="D6-08 sum (substitution)", stated=0.05167, dp=5, derive=lambda: 0.01 + 0.04167),
    dict(name="D6-08 SINR", stated=19.35, dp=2, derive=lambda: sinr_mw(20, 24)),
    dict(name="D6-08 SINR dB", stated=12.87, dp=2, derive=lambda: db(sinr_mw(20, 24))),
    dict(name="D6-08 one over SNR at 30 dB", stated=0.001, dp=3, derive=lambda: 10 ** (-30 / 10)),
    dict(name="D6-08 SINR at 30 dB", stated=23.44, dp=2, derive=lambda: sinr_mw(30, 24, pt_dbm=50)),
    dict(name="D6-08 SINR at 30 dB (substitution)", stated=23.44, dp=2, derive=lambda: 1 / (0.001 + 0.04167)),
    dict(name="D6-08 SINR at 30 dB in dB", stated=13.70, dp=2, derive=lambda: db(sinr_mw(30, 24, pt_dbm=50))),
    dict(name="D6-08 power gain", stated=0.83, dp=2, derive=lambda: db(sinr_mw(30, 24)) - db(sinr_mw(20, 24))),
    dict(name="D6-08 SIR N=7", stated=73.5, dp=1, derive=lambda: edge_sir(cochannel_distance(7, 1), 1, 4)),
    dict(name="D6-08 one over 73.5", stated=0.013605, dp=6, derive=lambda: 1 / edge_sir(cochannel_distance(7, 1), 1, 4)),
    dict(name="D6-08 sum N=7 (substitution)", stated=0.023605, dp=6, derive=lambda: 0.01 + 0.013605),
    dict(name="D6-08 SINR N=7", stated=42.36, dp=2, derive=lambda: sinr_mw(20, 73.5)),
    dict(name="D6-08 SINR N=7 (substitution)", stated=42.36, dp=2, derive=lambda: 1 / 0.023605),
    dict(name="D6-08 SINR N=7 dB", stated=16.27, dp=2, derive=lambda: db(sinr_mw(20, 73.5))),
    dict(name="D6-08 cluster gain", stated=3.40, dp=2, derive=lambda: db(sinr_mw(20, 73.5)) - db(sinr_mw(20, 24))),
    # D6-09
    dict(name="D6-09 rho", stated=1.3594, dp=4, derive=lambda: DH9 / (1500 - DH9)),
    dict(name="D6-09 one plus rho", stated=2.3594, dp=4, derive=lambda: 1500 / (1500 - DH9)),
    dict(name="D6-09 handoff to B", stated=864, dp=0, derive=lambda: DH9),
    dict(name="D6-09 handoff to B (substitution)", stated=864, dp=0, derive=lambda: 1500 * 1.3594 / 2.3594),
    dict(name="D6-09 handoff to A", stated=636, dp=0, derive=lambda: DR9),
    dict(name="D6-09 gap", stated=228, dp=0, derive=lambda: DH9 - DR9),
    dict(name="D6-09 log of the ratio (substitution)", stated=0.1331, dp=4, derive=lambda: math.log10(864 / 636)),
    dict(name="D6-09 margin check (substitution)", stated=3.99, dp=2, derive=lambda: 30 * 0.1331),
    dict(name="D6-09 midpoint", stated=750, dp=0, derive=lambda: root(DIFF9, 1, 1499)),
    # D6-10
    dict(name="D6-10 km/h factor", stated=3.6, dp=1, derive=lambda: 3600 / 1000),
    dict(name="D6-10 macro radius in m", stated=2000, dp=0, derive=lambda: 2 * 1000),
    dict(name="D6-10 macro diameter", stated=4000, dp=0, derive=lambda: DIAM10(2000)),
    dict(name="D6-10 micro diameter", stated=500, dp=0, derive=lambda: DIAM10(250)),
    dict(name="D6-10 macro crossing", stated=200, dp=0, derive=lambda: DIAM10(2000) / V10),
    dict(name="D6-10 seconds an hour", stated=3600, dp=0, derive=lambda: 60 * 60),
    dict(name="D6-10 handoffs per hour micro", stated=144, dp=0, derive=lambda: 3600 / (DIAM10(250) / V10)),
    dict(name="D6-10 handoffs per call macro", stated=0.75, dp=2, derive=lambda: 150 / (DIAM10(2000) / V10)),
    dict(name="D6-10 diameter for 10", stated=300, dp=0, derive=lambda: DIAM10(root(lambda r: 150 / (DIAM10(r) / V10) - 10, 1, 1e4))),
    dict(name="D6-10 radius for 10", stated=150, dp=0, derive=lambda: root(lambda r: 150 / (DIAM10(r) / V10) - 10, 1, 1e4)),
    dict(name="D6-10 error: per call with R", stated=1.5, dp=1, derive=lambda: 150 / ((DIAM10(2000) / 2) / V10)),
    # D6-11
    dict(name="D6-11 offered", stated=2.5, dp=1, derive=lambda: Q11[1]),
    dict(name="D6-11 q2", stated=3.125, dp=3, derive=lambda: Q11[2]),
    dict(name="D6-11 q3", stated=2.6042, dp=4, derive=lambda: Q11[3]),
    dict(name="D6-11 q4", stated=1.6276, dp=4, derive=lambda: Q11[4]),
    dict(name="D6-11 q5", stated=0.8138, dp=4, derive=lambda: Q11[5]),
    dict(name="D6-11 q6", stated=0.0678, dp=4, derive=lambda: Q11[6]),
    dict(name="D6-11 sum", stated=11.7384, dp=4, derive=lambda: Q11.sum()),
    dict(name="D6-11 q5+q6", stated=0.8816, dp=4, derive=lambda: Q11[5] + Q11[6]),
    dict(name="D6-11 new blocked", stated=0.0751, dp=4, derive=lambda: P11[5] + P11[6]),
    dict(name="D6-11 dropped", stated=0.00578, dp=5, derive=lambda: P11[6]),
    dict(name="D6-11 no guard q6", stated=0.3391, dp=4, derive=lambda: (P11N / P11N[0])[6]),
    dict(name="D6-11 no guard partial sum", stated=11.6706, dp=4, derive=lambda: (P11N / P11N[0])[:6].sum()),
    dict(name="D6-11 no guard sum", stated=12.0097, dp=4, derive=lambda: (P11N / P11N[0]).sum()),
    dict(name="D6-11 no guard blocking", stated=0.0282, dp=4, derive=lambda: P11N[6]),
    dict(name="D6-11 2 q2 (substitution)", stated=6.25, dp=2, derive=lambda: 2 * 3.125),
    dict(name="D6-11 3 q3 (substitution)", stated=7.8126, dp=4, derive=lambda: 3 * 2.6042),
    dict(name="D6-11 4 q4 (substitution)", stated=6.5104, dp=4, derive=lambda: 4 * 1.6276),
    dict(name="D6-11 5 q5 (substitution)", stated=4.069, dp=3, derive=lambda: 5 * 0.8138),
    dict(name="D6-11 6 q6 (substitution)", stated=0.4068, dp=4, derive=lambda: 6 * 0.0678),
    dict(name="D6-11 sum k q_k", stated=27.5488, dp=4, derive=lambda: float(np.dot(np.arange(7), Q11))),
    dict(name="D6-11 carried", stated=2.3469, dp=4, derive=lambda: float(np.dot(np.arange(7), P11))),
    dict(name="D6-11 new accepted share", stated=0.9249, dp=4, derive=lambda: P11[:5].sum()),
    dict(name="D6-11 handoff accepted share", stated=0.99422, dp=5, derive=lambda: P11[:6].sum()),
    dict(name="D6-11 new carried", stated=1.8498, dp=4, derive=lambda: 2 * 0.9249),
    dict(name="D6-11 handoff carried", stated=0.4971, dp=4, derive=lambda: 0.5 * P11[:6].sum()),
    # D6-12
    dict(name="D6-12 midpoint", stated=900, dp=0, derive=lambda: 1800 / 2),
    dict(name="D6-12 midpoint loss", stated=103.40, dp=2, derive=lambda: 16 - PA12(900)),
    dict(name="D6-12 midpoint power", stated=-87.40, dp=2, derive=lambda: db(10 ** 1.6 * 900 ** -3.5)),
    dict(name="D6-12 budget to the drop level", stated=107, dp=0, derive=lambda: 16 + 91),
    dict(name="D6-12 log d", stated=3.05714, dp=5, derive=lambda: math.log10(DMAX12)),
    dict(name="D6-12 d max", stated=1140.6, dp=1, derive=lambda: DMAX12),
    dict(name="D6-12 D minus d max", stated=659.4, dp=1, derive=lambda: 1800 - DMAX12),
    dict(name="D6-12 ratio", stated=1.730, dp=3, derive=lambda: DMAX12 / (1800 - DMAX12)),
    dict(name="D6-12 log ratio", stated=0.2380, dp=4, derive=lambda: HMAX12 / 35),
    dict(name="D6-12 h max", stated=8.33, dp=2, derive=lambda: HMAX12),
    dict(name="D6-12 rho at 6 dB", stated=1.4840, dp=4, derive=lambda: DH12 / (1800 - DH12)),
    dict(name="D6-12 one plus rho", stated=2.4840, dp=4, derive=lambda: 1800 / (1800 - DH12)),
    dict(name="D6-12 handoff point", stated=1075.4, dp=1, derive=lambda: DH12),
    dict(name="D6-12 loss at handoff", stated=106.10, dp=2, derive=lambda: 16 - PA12(DH12)),
    dict(name="D6-12 power at handoff", stated=-90.10, dp=2, derive=lambda: PA12(DH12)),
    dict(name="D6-12 headroom", stated=0.90, dp=2, derive=lambda: PA12(DH12) + 91),
    dict(name="D6-12 error: handoff at 10 dB", stated=1185.8, dp=1, derive=lambda: DH12_10),
    dict(name="D6-12 error: power at 10 dB", stated=-91.59, dp=2, derive=lambda: PA12(DH12_10)),
    # D6-13
    dict(name="D6-13 user traffic", stated=0.05, dp=2, derive=lambda: 3 / 60),
    dict(name="D6-13 B(3,1)", stated=0.75, dp=2, derive=lambda: B13[1]),
    dict(name="D6-13 B(3,2) numerator", stated=2.25, dp=2, derive=lambda: 3 * 0.75),
    dict(name="D6-13 B(3,2) denominator", stated=4.25, dp=2, derive=lambda: 2 + 3 * 0.75),
    dict(name="D6-13 B(3,2)", stated=0.52941, dp=5, derive=lambda: B13[2]),
    dict(name="D6-13 B(3,3) numerator (substitution)", stated=1.58823, dp=5, derive=lambda: 3 * 0.52941),
    dict(name="D6-13 B(3,3) denominator (substitution)", stated=4.58823, dp=5, derive=lambda: 3 + 3 * 0.52941),
    dict(name="D6-13 B(3,3)", stated=0.3462, dp=4, derive=lambda: B13[3]),
    dict(name="D6-13 B(3,3) (substitution)", stated=0.3462, dp=4, derive=lambda: 1.58823 / 4.58823),
    dict(name="D6-13 B(3,4) numerator (substitution)", stated=1.0386, dp=4, derive=lambda: 3 * 0.3462),
    dict(name="D6-13 B(3,4) denominator (substitution)", stated=5.0386, dp=4, derive=lambda: 4 + 3 * 0.3462),
    dict(name="D6-13 B(3,4)", stated=0.2061, dp=4, derive=lambda: B13[4]),
    dict(name="D6-13 B(3,4) (substitution)", stated=0.2061, dp=4, derive=lambda: 1.0386 / 5.0386),
    dict(name="D6-13 B(3,5) numerator (substitution)", stated=0.6183, dp=4, derive=lambda: 3 * 0.2061),
    dict(name="D6-13 B(3,5) denominator (substitution)", stated=5.6183, dp=4, derive=lambda: 5 + 3 * 0.2061),
    dict(name="D6-13 B(3,5)", stated=0.1101, dp=4, derive=lambda: B13[5]),
    dict(name="D6-13 B(3,5) (substitution)", stated=0.1101, dp=4, derive=lambda: 0.6183 / 5.6183),
    dict(name="D6-13 B(3,6) numerator (substitution)", stated=0.3303, dp=4, derive=lambda: 3 * 0.1101),
    dict(name="D6-13 B(3,6) denominator (substitution)", stated=6.3303, dp=4, derive=lambda: 6 + 3 * 0.1101),
    dict(name="D6-13 B(3,6)", stated=0.0522, dp=4, derive=lambda: B13[6]),
    dict(name="D6-13 B(3,6) (substitution)", stated=0.0522, dp=4, derive=lambda: 0.3303 / 6.3303),
    dict(name="D6-13 B(3,7) numerator (substitution)", stated=0.1566, dp=4, derive=lambda: 3 * 0.0522),
    dict(name="D6-13 B(3,7) denominator (substitution)", stated=7.1566, dp=4, derive=lambda: 7 + 3 * 0.0522),
    dict(name="D6-13 B(3,7)", stated=0.0219, dp=4, derive=lambda: B13[7]),
    dict(name="D6-13 B(3,7) (substitution)", stated=0.0219, dp=4, derive=lambda: 0.1566 / 7.1566),
    dict(name="D6-13 B(3,8) numerator (substitution)", stated=0.0657, dp=4, derive=lambda: 3 * 0.0219),
    dict(name="D6-13 B(3,8) denominator (substitution)", stated=8.0657, dp=4, derive=lambda: 8 + 3 * 0.0219),
    dict(name="D6-13 B(3,8)", stated=0.0081, dp=4, derive=lambda: B13[8]),
    dict(name="D6-13 B(3,8) (substitution)", stated=0.0081, dp=4, derive=lambda: 0.0657 / 8.0657),
    dict(name="D6-13 B(3,7) in %", stated=2.19, dp=2, derive=lambda: 100 * B13[7]),
    dict(name="D6-13 smallest C", stated=8, dp=0, derive=lambda: C13),
    dict(name="D6-13 carried", stated=2.98, dp=2, derive=lambda: carried_chain(3, 8)),
    dict(name="D6-13 blocked", stated=0.024, dp=3, derive=lambda: 3 - carried_chain(3, 8)),
    dict(name="D6-13 term 2 and 3", stated=4.5, dp=1, derive=lambda: 3 ** 2 / 2),
    dict(name="D6-13 term 4", stated=3.375, dp=3, derive=lambda: 3 ** 4 / 24),
    dict(name="D6-13 term 5", stated=2.025, dp=3, derive=lambda: 3 ** 5 / 120),
    dict(name="D6-13 term 6", stated=1.0125, dp=4, derive=lambda: 3 ** 6 / 720),
    dict(name="D6-13 term 7", stated=0.43393, dp=5, derive=lambda: 3 ** 7 / 5040),
    dict(name="D6-13 term 8", stated=0.16272, dp=5, derive=lambda: 3 ** 8 / 40320),
    dict(name="D6-13 sum", stated=20.00915, dp=5, derive=lambda: float(1 / chain(8, 0, 3, 0)[0])),
    dict(name="D6-13 sum (substitution)", stated=20.00915, dp=5,
         derive=lambda: 1 + 3 + 4.5 + 4.5 + 3.375 + 2.025 + 1.0125 + 0.43393 + 0.16272),
    dict(name="D6-13 formula (substitution)", stated=0.0081, dp=4, derive=lambda: 0.16272 / 20.00915),
    dict(name="D6-13 error: B(3,3) in %", stated=34.6, dp=1, derive=lambda: 100 * B13[3]),
    # D6-14
    dict(name="D6-14 table 1%", stated=8.11, dp=2, derive=lambda: a_at(0.01, 15)),
    dict(name="D6-14 table 2%", stated=9.01, dp=2, derive=lambda: a_at(0.02, 15)),
    dict(name="D6-14 minutes an hour", stated=60, dp=0, derive=lambda: 3600 / 60),
    dict(name="D6-14 user traffic", stated=0.04, dp=2, derive=lambda: 0.8 * 3 / 60),
    dict(name="D6-14 users 1% share (substitution)", stated=202.75, dp=2, derive=lambda: 8.11 / 0.04),
    dict(name="D6-14 users 1%", stated=202, dp=0, derive=lambda: users_at(0.01, 15, 0.04)),
    dict(name="D6-14 users 2% share (substitution)", stated=225.25, dp=2, derive=lambda: 9.01 / 0.04),
    dict(name="D6-14 users 2%", stated=225, dp=0, derive=lambda: users_at(0.02, 15, 0.04)),
    dict(name="D6-14 more users in %", stated=11, dp=0,
         derive=lambda: 100 * (users_at(0.02, 15, 0.04) / users_at(0.01, 15, 0.04) - 1)),
    dict(name="D6-14 carried share", stated=0.99, dp=2, derive=lambda: carried_chain(a_at(0.01, 15), 15) / a_at(0.01, 15)),
    dict(name="D6-14 carried (substitution)", stated=8.029, dp=3, derive=lambda: 8.11 * 0.99),
    dict(name="D6-14 per channel", stated=0.535, dp=3, derive=lambda: carried_chain(a_at(0.01, 15), 15) / 15),
    dict(name="D6-14 traffic of 202", stated=8.08, dp=2, derive=lambda: 202 * 0.04),
    dict(name="D6-14 traffic of 203", stated=8.12, dp=2, derive=lambda: 203 * 0.04),
    dict(name="D6-14 203 users exceed 1%", stated=1, dp=0, derive=lambda: float(erlang_b(203 * 0.04, 15) > 0.01)),
    dict(name="D6-14 error: users", stated=375, dp=0, derive=lambda: 15 / 0.04),
    # D6-15
    dict(name="D6-15 table 24", stated=16.63, dp=2, derive=lambda: a_at(0.02, 24)),
    dict(name="D6-15 table 12", stated=6.615, dp=3, derive=lambda: a_at(0.02, 12)),
    dict(name="D6-15 table 8", stated=3.627, dp=3, derive=lambda: a_at(0.02, 8)),
    dict(name="D6-15 two sectors", stated=13.23, dp=2, derive=lambda: 2 * a_at(0.02, 12)),
    dict(name="D6-15 three sectors", stated=10.88, dp=2, derive=lambda: 3 * a_at(0.02, 8)),
    dict(name="D6-15 loss two", stated=0.20, dp=2, derive=lambda: 1 - 2 * a_at(0.02, 12) / a_at(0.02, 24)),
    dict(name="D6-15 loss three", stated=0.346, dp=3, derive=lambda: 1 - 3 * a_at(0.02, 8) / a_at(0.02, 24)),
    dict(name="D6-15 carried share", stated=0.98, dp=2, derive=lambda: carried_chain(a_at(0.02, 12), 12) / a_at(0.02, 12)),
    dict(name="D6-15 per channel pool", stated=0.679, dp=3, derive=lambda: carried_chain(a_at(0.02, 24), 24) / 24),
    dict(name="D6-15 per channel two", stated=0.540, dp=3, derive=lambda: 2 * carried_chain(a_at(0.02, 12), 12) / 24),
    dict(name="D6-15 per channel three", stated=0.444, dp=3, derive=lambda: 3 * carried_chain(a_at(0.02, 8), 8) / 24),
    dict(name="D6-15 pool at two-sector load", stated=0.0024, dp=4, derive=lambda: blocking_chain(13.23, 24)),
    dict(name="D6-15 error: half the pool", stated=8.32, dp=2, derive=lambda: 16.63 / 2),
    dict(name="D6-15 error: blocking at the printed 8.32 E, %", stated=6.1, dp=1, derive=lambda: 100 * blocking_chain(8.32, 12)),
    dict(name="D6-15 error: its blocking in %", stated=6.1, dp=1, derive=lambda: 100 * blocking_chain(16.63 / 2, 12)),
    # D6-16
    dict(name="D6-16 table 10", stated=5.084, dp=3, derive=lambda: a_at(0.02, 10)),
    dict(name="D6-16 table 11", stated=5.842, dp=3, derive=lambda: a_at(0.02, 11)),
    dict(name="D6-16 users share 10 (substitution)", stated=169.47, dp=2, derive=lambda: 5.084 / 0.03),
    dict(name="D6-16 users 10", stated=169, dp=0, derive=lambda: users_at(0.02, 10, 0.03)),
    dict(name="D6-16 users share 11 (substitution)", stated=194.73, dp=2, derive=lambda: 5.842 / 0.03),
    dict(name="D6-16 users 11", stated=194, dp=0, derive=lambda: users_at(0.02, 11, 0.03)),
    dict(name="D6-16 users gained in %", stated=14.8, dp=1,
         derive=lambda: 100 * (users_at(0.02, 11, 0.03) / users_at(0.02, 10, 0.03) - 1)),
    dict(name="D6-16 numerator (substitution)", stated=0.1017, dp=4, derive=lambda: 5.084 * 0.02),
    dict(name="D6-16 denominator (substitution)", stated=11.1017, dp=4, derive=lambda: 11 + 5.084 * 0.02),
    dict(name="D6-16 new blocking", stated=0.0092, dp=4, derive=lambda: blocking_chain(5.084, 11)),
    dict(name="D6-16 new blocking in %", stated=0.92, dp=2, derive=lambda: 100 * blocking_chain(5.084, 11)),
    dict(name="D6-16 carried share", stated=0.98, dp=2, derive=lambda: carried_chain(a_at(0.02, 10), 10) / a_at(0.02, 10)),
    dict(name="D6-16 per channel 10", stated=0.498, dp=3, derive=lambda: carried_chain(a_at(0.02, 10), 10) / 10),
    dict(name="D6-16 per channel 11", stated=0.520, dp=3, derive=lambda: carried_chain(a_at(0.02, 11), 11) / 11),
    dict(name="D6-16 error: scaled users", stated=186, dp=0, derive=lambda: 169 * 11 / 10),
    # D6-17
    dict(name="D6-17 PL max", stated=137, dp=0, derive=lambda: PMAX17 - 24),
    dict(name="D6-17 reference loss", stated=80.74, dp=2, derive=lambda: fspl(100, 2.6e9)),
    dict(name="D6-17 loss left", stated=56.26, dp=2, derive=lambda: 38 * math.log10(R17 / 100)),
    dict(name="D6-17 log ratio", stated=1.4805, dp=4, derive=lambda: math.log10(R17 / 100)),
    dict(name="D6-17 radius", stated=3023, dp=0, derive=lambda: R17),
    dict(name="D6-17 radius km", stated=3.023, dp=3, derive=lambda: R17 / 1000),
    dict(name="D6-17 ratio", stated=30.23, dp=2, derive=lambda: R17 / 100),
    dict(name="D6-17 radius km, 4 dp", stated=3.0234, dp=4, derive=lambda: R17 / 1000),
    dict(name="D6-17 cells share (substitution)", stated=101.1, dp=1, derive=lambda: 2400 / 23.75),
    dict(name="D6-17 area", stated=23.75, dp=2, derive=lambda: A17),
    dict(name="D6-17 cells share", stated=101.1, dp=1, derive=lambda: 2400 / A17),
    dict(name="D6-17 cells", stated=102, dp=0, derive=lambda: K17),
    dict(name="D6-17 one fewer cell falls short", stated=1, dp=0, derive=lambda: float((K17 - 1) * A17 < 2400)),
    dict(name="D6-17 loss at R", stated=137.0, dp=1, derive=lambda: PL17(R17)),
    dict(name="D6-17 error: PL max", stated=161, dp=0, derive=lambda: PMAX17),
    dict(name="D6-17 error: radius", stated=12.9, dp=1, derive=lambda: R17E / 1000),
    # D6-18
    dict(name="D6-18 table 80", stated=68.69, dp=2, derive=lambda: a_at(0.02, 80)),
    dict(name="D6-18 channels", stated=320, dp=0, derive=lambda: len([(c, t) for c in range(40) for t in range(8)])),
    dict(name="D6-18 users share (substitution)", stated=2747.6, dp=1, derive=lambda: 68.69 / 0.025),
    dict(name="D6-18 users", stated=2747, dp=0, derive=lambda: U18),
    dict(name="D6-18 cell area", stated=4.0595, dp=4, derive=lambda: A18),
    dict(name="D6-18 cells share", stated=200.02, dp=2, derive=lambda: 812 / A18),
    dict(name="D6-18 cells share (substitution)", stated=200.02, dp=2, derive=lambda: 812 / 4.0595),
    dict(name="D6-18 cells", stated=201, dp=0, derive=lambda: K18),
    dict(name="D6-18 one fewer cell falls short", stated=1, dp=0, derive=lambda: float((K18 - 1) * A18 < 812)),
    dict(name="D6-18 city users", stated=552147, dp=0, derive=lambda: K18 * U18),
    dict(name="D6-18 carried share", stated=0.98, dp=2, derive=lambda: carried_chain(a_at(0.02, 80), 80) / a_at(0.02, 80)),
    dict(name="D6-18 carried", stated=67.3, dp=1, derive=lambda: carried_chain(a_at(0.02, 80), 80)),
    dict(name="D6-18 per channel in %", stated=84, dp=0, derive=lambda: 100 * carried_chain(a_at(0.02, 80), 80) / 80),
    dict(name="D6-18 error: users", stated=3200, dp=0, derive=lambda: 80 / 0.025),
    # D6-19
    dict(name="D6-19 table 60", stated=49.64, dp=2, derive=lambda: a_at(0.02, 60)),
    dict(name="D6-19 users share (substitution)", stated=1654.7, dp=1, derive=lambda: 49.64 / 0.03),
    dict(name="D6-19 users", stated=1654, dp=0, derive=lambda: U19),
    dict(name="D6-19 cells share", stated=181.4, dp=1, derive=lambda: 300000 / U19),
    dict(name="D6-19 cells", stated=182, dp=0, derive=lambda: K19),
    dict(name="D6-19 too few", stated=181, dp=0, derive=lambda: K19 - 1),
    dict(name="D6-19 cell area", stated=8.242, dp=3, derive=lambda: hex_area(R19)),
    dict(name="D6-19 hexagon factor", stated=2.598, dp=3, derive=lambda: hex_area(1)),
    dict(name="D6-19 R squared", stated=3.172, dp=3, derive=lambda: R19 ** 2),
    dict(name="D6-19 radius", stated=1.781, dp=3, derive=lambda: R19),
    dict(name="D6-19 power drop", stated=9.06, dp=2, derive=lambda: db((R19 / 3) ** (-4))),
    dict(name="D6-19 users served", stated=301028, dp=0, derive=lambda: K19 * U19),
    dict(name="D6-19 error: mean load of 181 cells", stated=1657.5, dp=1, derive=lambda: 300000 / (K19 - 1)),
    dict(name="D6-19 error: fullest cell", stated=1658, dp=0, derive=lambda: math.ceil(300000 / (K19 - 1))),
    # D6-20
    dict(name="D6-20 frequency ratio", stated=7.429, dp=3, derive=lambda: 26 / 3.5),
    dict(name="D6-20 extra loss", stated=17.42, dp=2, derive=lambda: fspl(1, 26e9) - fspl(1, 3.5e9)),
    dict(name="D6-20 extra loss, 3 dp", stated=17.418, dp=3, derive=lambda: fspl(77, 26e9) - fspl(77, 3.5e9)),
    dict(name="D6-20 exponent", stated=0.5806, dp=4, derive=lambda: -math.log10(R20A / 400)),
    dict(name="D6-20 factor", stated=0.2627, dp=4, derive=lambda: R20A / 400),
    dict(name="D6-20 radius", stated=105.1, dp=1, derive=lambda: R20A),
    dict(name="D6-20 array gain", stated=15.05, dp=2, derive=lambda: G20),
    dict(name="D6-20 array gain 3 dp", stated=15.051, dp=3, derive=lambda: G20),
    dict(name="D6-20 net loss", stated=2.367, dp=3, derive=lambda: fspl(1, 26e9) - fspl(1, 3.5e9) - G20),
    dict(name="D6-20 factor with array", stated=0.8339, dp=4, derive=lambda: R20B / 400),
    dict(name="D6-20 radius with array", stated=333.6, dp=1, derive=lambda: R20B),
    dict(name="D6-20 exponent of count", stated=0.1578, dp=4, derive=lambda: 2 * math.log10(400 / R20B)),
    dict(name="D6-20 count factor", stated=1.44, dp=2, derive=lambda: (400 / R20B) ** 2),
    dict(name="D6-20 radius ratio", stated=1.199, dp=3, derive=lambda: 400 / R20B),
    dict(name="D6-20 count without array", stated=14.5, dp=1, derive=lambda: (400 / R20A) ** 2),
    dict(name="D6-20 error: free-space radius", stated=53.8, dp=1, derive=lambda: root(lambda d: fspl(d, 26e9) - fspl(400, 3.5e9), 1, 1e4)),
    dict(name="D6-17 radius m, one decimal", stated=3023.4, dp=1, derive=lambda: 100 * 10 ** ((137 - 20 * math.log10(4 * math.pi * 100 * 2.6e9 / 3e8)) / 38)),
]


if __name__ == "__main__":
    import verify_drills
    sys.exit(verify_drills.main())
