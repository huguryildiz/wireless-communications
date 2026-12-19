"""Every number that Chapter 6 shows, computed in one place.
Run from slides/: python3 src/ch6/values.py   (prints each value and checks it against its source)
Textbook check: Rappaport, Wireless Communications: Principles and Practice (2nd ed., 2002), Ch 3 (cellular concept, handoff,
trunking and Erlang B, sectoring, cell splitting) and Goldsmith, Wireless Communications (2005), Ch 15 (cellular systems).
Standards and ITU numbers are typed here from the documents (they are not in the repository) and compared with values rebuilt from their parameters:
3GPP TS 36.211 and 36.306 (LTE), 3GPP TS 38.101 and 38.104 (NR frequency ranges), ITU-R M.2410 (IMT-2020 requirements, 2017),
ITU-R M.2160 (IMT-2030 framework, 2023). ITU and 3GPP performance figures are targets, not measured results."""
import math
import numpy as np

def db(x): return 10 * math.log10(x)
def lin(x): return 10 ** (x / 10)


# ---------------------------------------------------------------- Section 1: reuse and SIR
def cluster(i, j): return i * i + i * j + j * j                       # Week 12 formula
ALLOWED = sorted({cluster(i, j) for i in range(0, 6) for j in range(0, 6)} - {0})
assert ALLOWED[:10] == [1, 3, 4, 7, 9, 12, 13, 16, 19, 21]
assert cluster(1, 1) == 3 and cluster(2, 0) == 4 and cluster(2, 1) == 7 and cluster(2, 2) == 12 and cluster(3, 1) == 13

def reuse_ratio(N): return math.sqrt(3 * N)                           # D/R for hexagonal cells
def sir(N, n, i0=6): return reuse_ratio(N) ** n / i0                  # six equal first-tier interferers (i0 = 2 with 120-degree sectors)
def sir_db(N, n, i0=6): return db(sir(N, n, i0))
assert abs(reuse_ratio(7) - 4.583) < 0.001 and abs(reuse_ratio(3) - 3.0) < 1e-9 and abs(reuse_ratio(12) - 6.0) < 1e-9

# Example 1: carriers per cell (GSM 900 uplink, 124 carriers, Chapter 5 Example 5)
CARRIERS = 124
EX1 = {N: CARRIERS // N for N in (4, 7, 12)}
assert EX1 == {4: 31, 7: 17, 12: 10}

# Example 2: SIR, n = 4
EX2 = {N: sir_db(N, 4) for N in (3, 4, 7, 12)}
assert [round(EX2[N], 1) for N in (3, 4, 7, 12)] == [11.3, 13.8, 18.7, 23.3]       # Rappaport Ch 3: N = 7, n = 4 gives 18.7 dB (his 18.66)
assert abs(sir_db(7, 4) - 18.66) < 0.01

# Example 3: smallest allowed N with SIR >= 18 dB
REQ = 18.0
def min_n(n, req=REQ, i0=6): return next(N for N in ALLOWED if sir_db(N, n, i0) >= req)
EX3 = {n: min_n(n) for n in (3, 4)}
assert EX3[4] == 7 and EX3[3] == 19 and abs(sir_db(19, 3) - 18.55) < 0.01 and sir_db(16, 3) < 18
assert sir_db(13, 3) < 18
GSM_CI = 9.0                                                           # GSM minimum C/I in dB (3GPP TS 45.005, 9 dB planning target)
assert min_n(4, GSM_CI) == 3 and min_n(3, GSM_CI) == 7 and abs(sir_db(3, 4) - 11.3) < 0.05

# ---------------------------------------------------------------- Section 2: sectoring and splitting
SECT_GAIN = db(6 / 2)                                                  # six interferers become two
assert abs(SECT_GAIN - 4.77) < 0.01
EX4 = dict(omni7=sir_db(7, 4), sect4=sir_db(4, 4, 2), gain_ch=7 / 4)
assert abs(EX4['sect4'] - 18.57) < 0.01 and EX4['sect4'] >= REQ and sir_db(4, 4) < REQ
assert EX4['gain_ch'] == 1.75

def hex_area(R): return 3 * math.sqrt(3) / 2 * R * R
EX5 = dict(A=1280.0, R1=1.6, R2=0.8)
EX5['n1'] = EX5['A'] / hex_area(EX5['R1']); EX5['n2'] = EX5['A'] / hex_area(EX5['R2'])
assert round(EX5['n1']) == 192 and round(EX5['n2']) == 770            # Rappaport Example 3.? uses 1280 km^2, R = 1.6 km, about 192 cells
assert abs(EX5['n2'] / EX5['n1'] - 4) < 1e-9
def split_power_drop(n, k=2): return 10 * n * math.log10(k)             # radius divided by k, same edge power
assert abs(split_power_drop(4) - 12.04) < 0.01 and abs(split_power_drop(3) - 9.03) < 0.01

# ---------------------------------------------------------------- Section 3: handoff
EX6 = dict(v_kmh=100.0)
EX6['v'] = EX6['v_kmh'] / 3.6
EX6['t_macro'] = 2 * 1000.0 / EX6['v']                                 # along a diameter of a cell of radius 1 km
EX6['t_micro'] = 2 * 100.0 / EX6['v']
assert abs(EX6['t_macro'] - 72.0) < 0.01 and abs(EX6['t_micro'] - 7.2) < 0.01

# drive test: two base stations 2 km apart, path-loss exponent 3.5, log-normal shadowing 6 dB with 50 m correlation
HO = dict(D=2000.0, n=3.5, sigma=6.0, dcorr=50.0, step=10.0, seed=7, P0=10.0)   # P0: power at 1 m, so about -95 dBm at 1 km
def drive_test():
    r = np.random.default_rng(HO['seed'])
    d = np.arange(100.0, HO['D'] - 100.0 + 1e-9, HO['step'])
    a = math.exp(-HO['step'] / HO['dcorr'])
    def shadow():
        s = np.zeros(len(d)); s[0] = r.normal(0, HO['sigma'])
        for k in range(1, len(d)): s[k] = a * s[k - 1] + math.sqrt(1 - a * a) * r.normal(0, HO['sigma'])
        return s
    pa = HO['P0'] - 10 * HO['n'] * np.log10(d) + shadow()               # dBm at d metres from station A
    pb = HO['P0'] - 10 * HO['n'] * np.log10(HO['D'] - d) + shadow()
    return d, pa, pb
def handoffs(d, pa, pb, margin):
    """Serving cell starts at A; hand off to the other station when it is stronger by more than margin dB. Returns the list of positions."""
    cur, out = 0, []
    for k in range(len(d)):
        if cur == 0 and pb[k] > pa[k] + margin: cur = 1; out.append(d[k])
        elif cur == 1 and pa[k] > pb[k] + margin: cur = 0; out.append(d[k])
    return out
HO['d'], HO['pa'], HO['pb'] = drive_test()
HO['h0'] = handoffs(HO['d'], HO['pa'], HO['pb'], 0.0)
HO['h6'] = handoffs(HO['d'], HO['pa'], HO['pb'], 6.0)
assert len(HO['h0']) >= 3 and len(HO['h6']) == 1 and len(HO['h0']) % 2 == 1      # without a margin the call ping-pongs; with 6 dB it hands off once

# ---------------------------------------------------------------- Section 4: trunking and Erlang B
def erlang_b(A, C):
    """Blocking probability of C channels offered A Erlangs (blocked calls cleared), by the standard recursion."""
    B = 1.0
    for k in range(1, C + 1): B = A * B / (k + A * B)
    return B
def erlang_b_sum(A, C):
    """Same value from the textbook formula (A^C / C!) / sum_k A^k / k!, as a cross-check."""
    t = [A ** k / math.factorial(k) for k in range(C + 1)]
    return t[C] / sum(t)
def traffic_for(C, B):
    """Offered traffic that C channels carry at blocking B (bisection)."""
    lo, hi = 0.0, 2.0 * C + 10
    for _ in range(80):
        mid = (lo + hi) / 2
        if erlang_b(mid, C) < B: lo = mid
        else: hi = mid
    return lo
def channels_for(A, B):
    C = 1
    while erlang_b(A, C) > B: C += 1
    return C
for A, C in ((4.46, 10), (12.03, 20), (20.34, 30)): assert abs(erlang_b(A, C) - erlang_b_sum(A, C)) < 1e-12
# published Erlang B table values (Rappaport Appendix; standard tables), offered traffic in Erlangs
TABLE = {(10, 0.01): 4.46, (10, 0.02): 5.08, (10, 0.05): 6.22, (20, 0.01): 12.03, (20, 0.02): 13.18, (20, 0.05): 15.25,
         (30, 0.01): 20.34, (50, 0.01): 37.90, (100, 0.01): 84.06, (1, 0.01): 0.0101, (5, 0.01): 1.36}
for (C, B), A in TABLE.items(): assert abs(traffic_for(C, B) - A) < 0.006, (C, B, traffic_for(C, B), A)
assert abs(erlang_b(1.0, 1) - 0.5) < 1e-12 and abs(erlang_b(2.0, 2) - 0.4) < 1e-12              # hand checks

# Example 7: traffic of a district
EX7 = dict(rate=1.2, hold_min=2.0, users=500)
EX7['au'] = EX7['rate'] * EX7['hold_min'] / 60                         # A = lambda * H, per user
EX7['A'] = EX7['au'] * EX7['users']
assert abs(EX7['au'] - 0.04) < 1e-12 and abs(EX7['A'] - 20.0) < 1e-9

# Example 8: how many channels for 20 E at 2 %
EX8 = dict(A=20.0, B=0.02)
EX8['C'] = channels_for(EX8['A'], EX8['B'])
EX8['blk'] = erlang_b(EX8['A'], EX8['C']); EX8['blk_less'] = erlang_b(EX8['A'], EX8['C'] - 1)
EX8['carried'] = EX8['A'] * (1 - EX8['blk'])
assert [round(erlang_b(EX8['A'], c) * 100, 1) for c in (26, 27, 28, 29)] == [3.7, 2.7, 1.9, 1.3]
assert EX8['C'] == 28 and EX8['blk'] <= 0.02 < EX8['blk_less']

# trunking efficiency at 1 %
EFF = {C: traffic_for(C, 0.01) * 0.99 / C for C in (5, 10, 20, 30, 50, 100)}
assert abs(EFF[10] - 0.4415) < 0.001 and abs(EFF[100] - 0.8322) < 0.001
# Example 9: three sectors of 10 channels against one pool of 30
EX9 = dict(pool=traffic_for(30, 0.01), sec=3 * traffic_for(10, 0.01))
EX9['loss'] = 1 - EX9['sec'] / EX9['pool']
assert abs(EX9['pool'] - 20.34) < 0.01 and abs(EX9['sec'] - 13.38) < 0.02 and abs(EX9['loss'] - 0.342) < 0.002

# practice: a cell with 3 sectors of 16 channels, 2 % blocking, 0.03 E per user
PR = dict(C=16, B=0.02, au=0.03)
PR['A'] = traffic_for(PR['C'], PR['B']); PR['users'] = PR['A'] / PR['au']
assert abs(PR['A'] - 9.83) < 0.02 and int(PR['users']) == 327 and 3 * int(PR['users']) == 981
assert erlang_b(327 * PR['au'], PR['C']) <= 0.02 < erlang_b(328 * PR['au'], PR['C'])
PR['A_chart'] = round(PR['A'], 1)

# ---------------------------------------------------------------- Section 5: capacity and coverage
def fspl(d, f): return 20 * math.log10(d) + 20 * math.log10(f) - 147.55         # dB, d in m, f in Hz
def logdist(d, d0, L0, n): return L0 + 10 * n * math.log10(d / d0)
EX10 = dict(Pt=40.0, Gt=12.0, Gr=0.0, sens=-102.0, margin=28.0, f=1800e6, d0=100.0, n=4.0)
EX10['Lmax'] = EX10['Pt'] + EX10['Gt'] + EX10['Gr'] - EX10['sens'] - EX10['margin']
EX10['L0'] = fspl(EX10['d0'], EX10['f'])
EX10['R'] = EX10['d0'] * 10 ** ((EX10['Lmax'] - EX10['L0']) / (10 * EX10['n']))
assert abs(EX10['Lmax'] - 126.0) < 1e-9 and abs(EX10['L0'] - 77.55) < 0.02 and 1550 < EX10['R'] < 1650
assert abs(logdist(EX10['R'], EX10['d0'], EX10['L0'], EX10['n']) - EX10['Lmax']) < 1e-9

EX11 = dict(channels=992, N=7, B=0.02, au=EX7['au'], R=1.6, area=1280.0)           # 992 = 124 carriers x 8 slots (Chapter 5 Example 5)
EX11['per_cell'] = EX11['channels'] // EX11['N']
EX11['A'] = traffic_for(EX11['per_cell'], EX11['B'])
EX11['subs_cell'] = EX11['A'] / EX11['au']
EX11['cells'] = round(EX11['area'] / hex_area(EX11['R']))
EX11['subs_city'] = EX11['subs_cell'] * EX11['cells']
assert EX11['per_cell'] == 141 and EX11['cells'] == 192 and abs(EX11['A'] - 127.97) < 0.01
assert round(EX11['subs_cell'], -1) == 3200 and round(EX11['subs_city'], -3) == 614000
assert EX11['channels'] == 124 * 8

# ---------------------------------------------------------------- Section 6: generations and LTE
GEN = [('1G', 'analogue voice', 'FDMA', 'about 1981 to 1983'), ('2G', 'digital voice and SMS', 'TDMA (GSM), CDMA (IS-95)', 'about 1991 to 1995'),
       ('3G', 'voice and mobile data', 'CDMA (WCDMA)', 'about 2001'), ('4G', 'mobile broadband', 'OFDMA (LTE)', 'about 2009'),
       ('5G', 'broadband, low latency, many devices', 'OFDMA (NR)', 'about 2019')]
EX12 = dict(rb=100, sc=12, sym_ms=14, bits=6, layers=2, cat4=150.752e6)
EX12['re_ms'] = EX12['rb'] * EX12['sc'] * EX12['sym_ms']
EX12['raw1'] = EX12['re_ms'] * EX12['bits'] * 1000
EX12['raw2'] = EX12['raw1'] * EX12['layers']
EX12['over'] = 1 - EX12['cat4'] / EX12['raw2']
assert EX12['re_ms'] == 16800 and abs(EX12['raw1'] - 100.8e6) < 1 and abs(EX12['raw2'] - 201.6e6) < 1 and 0.24 < EX12['over'] < 0.26
assert EX12['rb'] * EX12['sc'] * 15e3 == 18e6                                       # 18 MHz occupied of 20 MHz

# ---------------------------------------------------------------- Section 7: 5G and 6G
IMT2020 = dict(peak_dl=20e9, peak_ul=10e9, user_dl=100e6, user_ul=50e6, latency_ms=1.0, density=1e6, mobility=500.0)   # ITU-R M.2410, targets
IMT2030 = dict(peak=(50e9, 200e9), latency_ms=(0.1, 1.0), density=(1e6, 1e8))                                           # ITU-R M.2160, targets
FR1 = (0.410, 7.125); FR2 = (24.25, 52.6); FR2B = (52.6, 71.0)                                                         # GHz, 3GPP TS 38.104 (Release 17: FR2-1 and FR2-2)
NR_BW = dict(fr1=100e6, fr2=400e6, fr2b=2000e6)                                                                         # largest carrier bandwidth per range
EX13 = dict(f1=3.5e9, f2=28e9, N=64)
EX13['extra'] = fspl(100, EX13['f2']) - fspl(100, EX13['f1'])
EX13['gain'] = db(EX13['N'])
assert abs(EX13['extra'] - 18.06) < 0.01 and abs(EX13['gain'] - 18.06) < 0.01 and abs(EX13['extra'] - 20 * math.log10(8)) < 1e-9

def array_pattern(N, theta_deg, steer_deg=0.0):
    """Power pattern (linear, peak 1) of an N-element line of antennas, half-wavelength spacing, steered to steer_deg from broadside."""
    th = np.radians(np.asarray(theta_deg, float)); ps = np.pi * (np.sin(th) - math.sin(math.radians(steer_deg)))
    num = np.sin(N * ps / 2); den = N * np.sin(ps / 2)
    af = np.where(np.abs(den) < 1e-12, 1.0, num / np.where(np.abs(den) < 1e-12, 1.0, den))
    return af ** 2
def beamwidth(N):
    """Half-power beamwidth in degrees at broadside."""
    th = np.linspace(0, 90, 90001); p = array_pattern(N, th)
    return 2 * float(th[np.argmax(p < 0.5)])
BW = {N: beamwidth(N) for N in (4, 8, 16, 64)}
assert abs(BW[4] - 26.3) < 0.2 and abs(BW[8] - 12.8) < 0.2 and abs(BW[16] - 6.4) < 0.2 and BW[4] > BW[8] > BW[16] > BW[64]
def beamwidth_steered(N, steer):
    """Half-power width in degrees of a beam steered to steer degrees."""
    th = np.linspace(-90, 90, 180001); p = array_pattern(N, th, steer)
    k = int(np.argmin(np.abs(th - steer))); lo = k
    while p[lo] >= 0.5: lo -= 1
    hi = k
    while p[hi] >= 0.5: hi += 1
    return float(th[hi] - th[lo])
BW_ST = beamwidth_steered(8, 25.0)
assert abs(BW_ST - 14.2) < 0.1 and abs(beamwidth_steered(8, 0.0) - BW[8]) < 0.05
assert abs(array_pattern(8, 30.0, 30.0) - 1.0) < 1e-9                              # the beam points where the phases say

if __name__ == '__main__':
    print('allowed N', ALLOWED[:10]); print('Ex1', EX1); print('Ex2', {k: round(v, 2) for k, v in EX2.items()}); print('Ex3', EX3)
    print('Ex4', EX4); print('Ex5', round(EX5['n1'], 1), round(EX5['n2'], 1)); print('Ex6', EX6['t_macro'], EX6['t_micro'])
    print('handoffs margin 0:', [int(x) for x in HO['h0']], ' margin 6:', [int(x) for x in HO['h6']])
    print('Ex7', EX7); print('Ex8', {k: EX8[k] for k in ('C', 'blk', 'blk_less', 'carried')}); print('eff', {k: round(v, 3) for k, v in EFF.items()})
    print('Ex9', EX9); print('practice', PR); print('Ex10', {k: round(v, 2) for k, v in EX10.items()}); print('Ex11', EX11)
    print('Ex12', EX12); print('Ex13', EX13); print('beamwidth', {k: round(v, 1) for k, v in BW.items()}); print('ok')
