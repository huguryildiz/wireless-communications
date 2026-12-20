"""Chapter 5 numbers, each reached by a route other than the one the scene prints:
simulated links, exhaustive enumeration of codes and hop tables, least-squares and fixed-point
solves, direct sums, and counts by division. Tolerances follow the printed precision; a
Monte Carlo check carries a tolerance of a few standard errors."""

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


def _Q(x):
    """Gaussian tail from the survival function of the normal distribution."""
    return stats.norm.sf(x)


# ---- codes ----------------------------------------------------------------------------

BARKER = np.array([1, 1, 1, -1, -1, -1, 1, -1, -1, 1, -1], float)


def _lfsr(taps=(5, 3), n=5):
    """One period of the Fibonacci register with feedback from the given stages, output bit 0/1."""
    state = [1] * n
    out = []
    for _ in range(2 ** n - 1):
        out.append(state[-1])
        fb = 0
        for t in taps:
            fb ^= state[t - 1]
        state = [fb] + state[:-1]
    return np.array(out)


def _mseq():
    bits = _lfsr()
    return 1 - 2 * bits.astype(float)          # 0 -> +1, 1 -> -1


def _walsh(n):
    h = np.array([[1.0]])
    while h.shape[0] < n:
        h = np.block([[h, h], [h, -h]])
    return h


def _barker_running(code_shift, bit_index):
    """Running sum of the despread products over one bit of the sequence +,-,+ (the code repeats each bit)."""
    bits = [1, -1, 1]
    rx = np.concatenate([b * BARKER for b in bits])
    ref = np.tile(np.roll(BARKER, code_shift), 3)
    prod = rx * ref
    return np.cumsum(prod[11 * bit_index:11 * (bit_index + 1)])


# ---- Monte Carlo links ----------------------------------------------------------------

def _jam_ber(N, jam_db, nbits, seed=7, sigma=0.5):
    """Bit error rate of a long-code DSSS link against a tone of power J per chip and white noise."""
    r = np.random.default_rng(seed)
    J = _lin(jam_db)
    errs = 0
    done = 0
    chunk = max(1, 4_000_000 // N)
    while done < nbits:
        m = min(chunk, nbits - done)
        code = r.choice([-1.0, 1.0], (m, N))
        ph = r.uniform(0, 2 * np.pi, (m, 1))
        n = np.arange(N)
        jam = math.sqrt(2 * J) * np.cos(2 * np.pi * 0.113 * n + ph)
        rx = code + jam + sigma * r.normal(size=(m, N))        # bit +1
        y = np.sum(rx * code, axis=1)
        errs += int(np.sum(y < 0))
        done += m
    return errs / nbits


def _cdma_ber(N, K, ebn0_db, nbits, seed=11):
    """Synchronous random codes: output of user 1 is b + sum of rho_k b_k + noise, with rho_k from chips."""
    r = np.random.default_rng(seed)
    sd = math.sqrt(1 / (2 * _lin(ebn0_db)))
    y = 1.0 + sd * r.normal(size=nbits)
    for _ in range(K - 1):
        c1 = r.choice([-1.0, 1.0], (nbits, N))
        c2 = r.choice([-1.0, 1.0], (nbits, N))
        b = r.choice([-1.0, 1.0], nbits)
        y += b * np.sum(c1 * c2, axis=1) / N
    return float(np.mean(y < 0))


def _async_var(N, nsamp=300_000, seed=5):
    """Interference variance (in units of the wanted amplitude squared) of one asynchronous interferer:
    random chips, uniform chip offset, uniform carrier phase."""
    r = np.random.default_rng(seed)
    eps = r.uniform(0, 1, (nsamp, 1))
    phi = r.uniform(0, 2 * np.pi, nsamp)
    c = r.choice([-1.0, 1.0], (nsamp, N))
    a_prev = r.choice([-1.0, 1.0], (nsamp, N))
    a_cur = r.choice([-1.0, 1.0], (nsamp, N))
    y = np.sum(c * (eps * a_prev + (1 - eps) * a_cur), axis=1) / N * np.cos(phi)
    return float(np.var(y))


def _rho_std(N, nsamp=400_000, seed=3):
    r = np.random.default_rng(seed)
    c1 = r.choice([-1.0, 1.0], (nsamp, N))
    c2 = r.choice([-1.0, 1.0], (nsamp, N))
    return float(np.std(np.sum(c1 * c2, axis=1) / N))


def _max_users(N, target, ebn0_db=None, model="sync"):
    """Largest K that keeps the error rate at or below target, found by scanning K."""
    best = 0
    for K in range(1, 400):
        v = (K - 1) / N if model == "sync" else (K - 1) / (3 * N)
        if ebn0_db is not None:
            v += 1 / (2 * _lin(ebn0_db))
        if v == 0:
            pb = 0.0
        else:
            pb = _Q(1 / math.sqrt(v))
        if pb <= target:
            best = K
        else:
            break
    return best


# ---- hopping --------------------------------------------------------------------------

HOP_A = np.random.default_rng(2).permutation(8)


def _hop_b():
    return np.array([1, 4, 7, 0, 5, 2, 0, 3])


def _collision_hops():
    return [i + 1 for i in range(8) if HOP_A[i] == _hop_b()[i]]


def _two_net_collision(N, trials=2_000_000, seed=9):
    r = np.random.default_rng(seed)
    return float(np.mean(r.integers(0, N, trials) == r.integers(0, N, trials)))


# ---- partial correlations of the Walsh pair -------------------------------------------

def _partial(s, a, b):
    """Sum over the n >= s of a[n] b[n-s]: the part of the late user's code that falls on the new bit."""
    return float(sum(a[n] * b[n - s] for n in range(s, len(a))))


def _walsh_pair_pc():
    W = _walsh(8)
    return [_partial(s, W[1], W[2]) for s in range(1, 8)]


def _cyclic_zero_all_shifts():
    W = _walsh(8)
    return max(abs(np.sum(W[1] * np.roll(W[2], s))) for s in range(8))


def _mean_partial_sq():
    """Mean of (A/N)^2 over every ordered pair of distinct Walsh rows and every shift: the random-code value is 1/N."""
    W = _walsh(8)
    vals = []
    for i in range(8):
        for j in range(8):
            if i == j:
                continue
            for s in range(1, 8):
                A = _partial(s, W[i], W[j])
                B = float(sum(W[i][n] * W[j][n + 8 - s] for n in range(s)))
                vals.append((A / 8) ** 2 + (B / 8) ** 2)
    return float(np.mean(vals)) / 2


# ---- power control --------------------------------------------------------------------

def _pc_iterates():
    g = np.array([1.0, 0.04])
    G, n, tgt = 32.0, 1e-3, 4.0
    P = np.array([0.1, 0.1])
    out = []
    for _ in range(12):
        sinr = np.array([g[0] * P[0] / (n + g[1] * P[1] / G), g[1] * P[1] / (n + g[0] * P[0] / G)])
        out.append((P.copy(), sinr))
        P = tgt / sinr * P
    return out


def _pc_fixed_point():
    g = np.array([1.0, 0.04])
    G, n, tgt = 32.0, 1e-3, 4.0
    # gamma_k = tgt  <=>  g_k P_k - tgt (1/G) g_j P_j = tgt n   (linear system in g_k P_k)
    A = np.array([[1, -tgt / G], [-tgt / G, 1]])
    x = np.linalg.solve(A, tgt * n * np.ones(2))
    return x / g, A


# ---- ALOHA ----------------------------------------------------------------------------

def _aloha_sim(L, slotted, trials=400_000, seed=4):
    """Throughput by simulating Poisson arrivals over a long window."""
    r = np.random.default_rng(seed)
    T = trials
    n = r.poisson(L * T)
    t = np.sort(r.uniform(0, T, n))
    if slotted:
        t = np.floor(t)
        _, cnt = np.unique(t, return_counts=True)
        ok = int(np.sum(cnt == 1))
    else:
        gap_prev = np.diff(t, prepend=-10)
        gap_next = np.diff(t, append=T + 10)
        ok = int(np.sum((gap_prev > 1) & (gap_next > 1)))
    return ok / T


def _aloha_peak(slotted):
    f = (lambda L: -L * math.exp(-L)) if slotted else (lambda L: -L * math.exp(-2 * L))
    res = optimize.minimize_scalar(f, bounds=(0.01, 3), method="bounded", options={"xatol": 1e-10})
    return res.x, -res.fun


# ---- OVSF -----------------------------------------------------------------------------

def _ovsf_blocked(sf, k, deepest):
    """Codes blocked by taking code k of factor sf: ancestors and descendants, counted by walking the tree."""
    anc = 0
    s, i = sf, k
    while s > 1:
        s //= 2
        i //= 2
        anc += 1
    desc = {}
    s, lo, hi = sf, k, k
    while s < deepest:
        s *= 2
        lo, hi = 2 * lo, 2 * hi + 1
        desc[s] = hi - lo + 1
    return anc, desc


CHECKS = [
    # ---- 5.1 spreading --------------------------------------------------------------------
    dict(name="m5 what: density fall for N=8 (dB)", stated=9.03, derive=lambda: _db(8), tol=_tol(9.03, 2)),
    dict(name="m5 what: density fall for N=100 (dB)", stated=20.0, derive=lambda: _db(100), tol=1e-9),
    dict(name="m5 mult: chip time of the 11-chip code (ns)", stated=90.9, derive=lambda: 1e9 / 11e6, tol=_tol(90.9, 1)),
    dict(name="m5 despread: right-code sum ends at 11", stated=11.0, derive=lambda: abs(_barker_running(0, 0)[-1]), tol=1e-9),
    dict(name="m5 despread: right-code sum of bit 2 ends at -11", stated=-11.0, derive=lambda: _barker_running(0, 1)[-1], tol=1e-9),
    dict(name="m5 despread: late-code sum, largest excursion", stated=2.0, derive=lambda: max(np.max(np.abs(_barker_running(2, i))) for i in range(3)), tol=1e-9),
    dict(name="m5 despread: late-code end value magnitude", stated=1.0, derive=lambda: abs(_barker_running(2, 0)[-1]), tol=1e-9),
    dict(name="m5 mseq: length", stated=31.0, derive=lambda: len(_mseq()), tol=1e-9),
    dict(name="m5 mseq: number of -1 chips", stated=16.0, derive=lambda: np.sum(_mseq() == -1), tol=1e-9),
    dict(name="m5 mseq: chip sum", stated=-1.0, derive=lambda: np.sum(_mseq()), tol=1e-9),
    dict(name="m5 mseq: autocorrelation at zero shift", stated=31.0, derive=lambda: np.dot(_mseq(), _mseq()), tol=1e-9),
    dict(name="m5 mseq: autocorrelation at every other shift (max)", stated=-1.0,
         derive=lambda: max(np.dot(_mseq(), np.roll(_mseq(), s)) for s in range(1, 31)), tol=1e-9),
    dict(name="m5 mseq: autocorrelation at every other shift (min)", stated=-1.0,
         derive=lambda: min(np.dot(_mseq(), np.roll(_mseq(), s)) for s in range(1, 31)), tol=1e-9),
    dict(name="m5 barker: periodic sidelobe at shift 2", stated=-1.0, derive=lambda: np.dot(BARKER, np.roll(BARKER, 2)), tol=1e-9),
    dict(name="m5 barker: aperiodic sidelobe magnitude at most 1", stated=1.0,
         derive=lambda: max(abs(np.correlate(BARKER, BARKER, "full")[k]) for k in range(21) if k != 10), tol=1e-9),
    dict(name="m5 barker: peak", stated=11.0, derive=lambda: np.correlate(BARKER, BARKER, "full")[10], tol=1e-9),
    # ---- jammer -------------------------------------------------------------------------
    dict(name="m5 jam: N=16, 12 dB Gaussian estimate by numerical integration", stated=0.159,
         derive=lambda: integrate_tail(math.sqrt(16 / (_lin(12) + 0.25))), tol=_tol(0.159, 3)),
    dict(name="m5 jam: N=4, 12 dB Gaussian estimate by numerical integration", stated=0.309,
         derive=lambda: integrate_tail(math.sqrt(4 / (_lin(12) + 0.25))), tol=_tol(0.309, 3)),
    dict(name="m5 jam: N=16, 12 dB simulated rate lies within 5 percent of the estimate", stated=0.159,
         derive=lambda: _jam_ber(16, 12, 1_500_000), tol=5e-2),
    dict(name="m5 jam: N=64, 12 dB error rate (simulated)", stated=0.0231, derive=lambda: _jam_ber(64, 12, 1_500_000), tol=3e-2),
    dict(name="m5 jam: N=256, 20 dB error rate (simulated)", stated=0.055, derive=lambda: _jam_ber(256, 20, 150_000), tol=5e-2),
    dict(name="m5 jam: N=16, 12 dB decision argument", stated=0.9969,
         derive=lambda: float(optimize.brentq(lambda x: _Q(x) - 0.1594, 0.5, 2.0)), tol=2e-3),
    dict(name="m5 jam: code length for 1e-3 at 12 dB", stated=153.7,
         derive=lambda: float(optimize.brentq(lambda n: _Q(math.sqrt(n / (_lin(12) + 0.25))) - 1e-3, 10, 1000)), tol=_tol(153.7, 1) * 1.5),
    dict(name="m5 jam: minimum integer code length", stated=154.0,
         derive=lambda: next(n for n in range(1, 1000) if _Q(math.sqrt(n / (_lin(12) + 0.25))) <= 1e-3), tol=1e-9),
    dict(name="m5 jam: gain of that code (dB)", stated=21.9, derive=lambda: _db(154), tol=_tol(21.9, 1)),
    dict(name="m5 jam: J at 12 dB", stated=15.85, derive=lambda: _lin(12), tol=_tol(15.85, 2)),
    dict(name="m5 jam: Q inverse at 1e-3", stated=3.09, derive=lambda: stats.norm.isf(1e-3), tol=_tol(3.09, 2)),
    dict(name="m5 jam: 3.09 squared times (J + 0.25)", stated=153.7, derive=lambda: stats.norm.isf(1e-3) ** 2 * (_lin(12) + 0.25), tol=2e-3),
    dict(name="m5 open: 64 chips, gain (dB)", stated=18.0, derive=lambda: _db(64), tol=_tol(18, 0) * 0.5),
    # ---- processing gains --------------------------------------------------------------
    dict(name="m5 gain: GPS ratio", stated=20460.0, derive=lambda: 1.023e6 / 50, tol=1e-9),
    dict(name="m5 gain: GPS dB", stated=43.11, derive=lambda: 10 * math.log10(20460), tol=_tol(43.11, 2)),
    dict(name="m5 gain: IS-95 ratio", stated=128.0, derive=lambda: 1.2288e6 / 9600, tol=1e-9),
    dict(name="m5 gain: IS-95 dB", stated=21.07, derive=lambda: 20 * math.log10(2) * 3.5, tol=_tol(21.07, 2)),
    dict(name="m5 gain: WCDMA ratio", stated=314.75, derive=lambda: 3.84e6 / 12.2e3, tol=_tol(314.75, 2)),
    dict(name="m5 gain: WCDMA dB", stated=24.98, derive=lambda: math.log10(3.84e6 / 12.2e3) * 10, tol=_tol(24.98, 2)),
    dict(name="m5 gain: 802.11 dB", stated=10.41, derive=lambda: _db(11e6 / 1e6), tol=_tol(10.41, 2)),
    # ---- GPS -----------------------------------------------------------------------------
    dict(name="m5 gps: signal in dBm", stated=-128.5, derive=lambda: -158.5 + 30.0, tol=1e-9),
    dict(name="m5 gps: noise in the chip band (dBm)", stated=-113.90,
         derive=lambda: (-174 + 10 * math.log10(1.023e6)), tol=2e-4),
    dict(name="m5 gps: SNR in the chip band (dB)", stated=-14.60,
         derive=lambda: -128.5 - (-174 + 10 * math.log10(1.023e6)), tol=_tol(14.6, 2)),
    dict(name="m5 gps: noise in the 50 Hz band (dBm)", stated=-157.01,
         derive=lambda: (-174 + 10 * math.log10(50)), tol=_tol(157.01, 2) * 1.5),
    dict(name="m5 gps: SNR after despreading, by the data band (dB)", stated=28.51,
         derive=lambda: -128.5 - (-174 + 10 * math.log10(50)), tol=_tol(28.51, 2) * 1.5),
    dict(name="m5 gps: SNR after despreading, by adding the gain (dB)", stated=28.51,
         derive=lambda: (-128.5 - (-174 + 10 * math.log10(1.023e6))) + 10 * math.log10(1.023e6 / 50),
         tol=_tol(28.51, 2) * 1.5),
    # ---- chips and echoes ----------------------------------------------------------------
    dict(name="m5 chips: resolution at 3.84 Mchip/s (m)", stated=78.1, derive=lambda: C0 / 3.84e6, tol=_tol(78.1, 1)),
    dict(name="m5 chips: resolution at 1.2288 Mchip/s (m)", stated=244.0, derive=lambda: C0 / 1.2288e6, tol=_tol(244, 0)),
    dict(name="m5 chips: resolution at 1.023 Mchip/s (m)", stated=293.0, derive=lambda: C0 / 1.023e6, tol=_tol(293, 0)),
    dict(name="m5 chips: delay of 50 m (us)", stated=0.17, derive=lambda: 50 / C0 * 1e6, tol=_tol(0.17, 2) * 1.5),
    dict(name="m5 chips: chip time at 3.84 Mchip/s (us)", stated=0.26, derive=lambda: 1 / 3.84e6 * 1e6, tol=_tol(0.26, 2)),
    dict(name="m5 isi: m-sequence value at half a chip", stated=0.484,
         derive=lambda: np.interp(0.5, [0, 1], [1.0, -1 / 31]), tol=_tol(0.484, 3)),
    dict(name="m5 isi: half-chip value in dB (power)", stated=-6.3,
         derive=lambda: 20 * math.log10(np.interp(0.5, [0, 1], [1.0, -1 / 31])), tol=_tol(6.3, 1)),
    dict(name="m5 isi: echo beyond a chip, power (dB)", stated=-29.8, derive=lambda: 20 * math.log10(1 / 31), tol=_tol(29.8, 1)),
    dict(name="m5 isi: m-sequence autocorrelation beyond a chip", stated=-1 / 31,
         derive=lambda: np.dot(_mseq(), np.roll(_mseq(), 4)) / 31, tol=1e-9),
    # ---- RAKE ----------------------------------------------------------------------------
    dict(name="m5 rake: sum of path powers", stated=1.95, derive=lambda: sum([1.0, 0.6, 0.35]), tol=1e-9),
    dict(name="m5 rake: gain over the strongest finger (dB)", stated=2.9, derive=lambda: _db(1.95), tol=_tol(2.9, 1)),
    # ---- hopping -------------------------------------------------------------------------
    dict(name="m5 hop: gain of 8 channels (dB)", stated=9.0, derive=lambda: _db(8), tol=_tol(9.0, 1)),
    dict(name="m5 hop: gain of 79 channels (dB)", stated=19.0, derive=lambda: _db(79), tol=_tol(19.0, 1)),
    dict(name="m5 hop: pattern as printed, first hop", stated=7.0, derive=lambda: HOP_A[0] + 1, tol=1e-9),
    dict(name="m5 hop: pattern as printed, last hop", stated=2.0, derive=lambda: HOP_A[7] + 1, tol=1e-9),
    dict(name="m5 hop: pattern as printed, 3rd hop", stated=8.0, derive=lambda: HOP_A[2] + 1, tol=1e-9),
    dict(name="m5 hop: A and B meet in hop 3", stated=3.0, derive=lambda: _collision_hops()[0], tol=1e-9),
    dict(name="m5 hop: A and B meet in hop 7", stated=7.0, derive=lambda: _collision_hops()[1], tol=1e-9),
    dict(name="m5 hop: number of meetings", stated=2.0, derive=lambda: len(_collision_hops()), tol=1e-9),
    dict(name="m5 hop: jammer (channel 4) hits A in hop 5", stated=5.0,
         derive=lambda: [i + 1 for i in range(8) if HOP_A[i] == 3][0], tol=1e-9),
    dict(name="m5 hop: jammer hits A once", stated=1.0, derive=lambda: sum(1 for i in range(8) if HOP_A[i] == 3), tol=1e-9),
    dict(name="m5 hop: two networks on 79 channels meet (percent)", stated=1.3,
         derive=lambda: 100 * _two_net_collision(79), tol=_tol(1.3, 1) * 3),
    dict(name="m5 hop: one jammer on 79 channels (percent)", stated=1.3, derive=lambda: 100 / 79, tol=_tol(1.3, 1)),
    dict(name="m5 quick: two users on 79 channels, one hop (percent)", stated=1.3, derive=lambda: 100 * _two_net_collision(79, seed=21), tol=_tol(1.3, 1) * 3),
    dict(name="m5 bt: hop time (us)", stated=625.0, derive=lambda: 1e6 / 1600, tol=1e-9),
    dict(name="m5 bt: symbols per hop at 1 Msymbol/s", stated=625.0, derive=lambda: 1e6 * 625e-6, tol=1e-9),
    dict(name="m5 bt: channels left with two Wi-Fi networks", stated=35.0, derive=lambda: 79 - 2 * 22, tol=1e-9),
    dict(name="m5 bt: share of one Wi-Fi network (percent)", stated=27.8, derive=lambda: 100 * 22 / 79, tol=_tol(27.8, 1)),
    dict(name="m5 bt: Wi-Fi channels 1 and 11 centre spacing (MHz)", stated=50.0, derive=lambda: (2412 + 5 * 10) - 2412, tol=1e-9),
    dict(name="m5 bt: channel at 2480 MHz is channel 78", stated=78.0, derive=lambda: 2480 - 2402, tol=1e-9),
    dict(name="m5 slowfast: Bluetooth hop at 1 Msymbol/s", stated=625.0, derive=lambda: 1e6 / 1600, tol=1e-9),
    dict(name="m5 slowfast: 3000 hops per 1000 symbols/s gives k", stated=3.0, derive=lambda: 3000 / 1000, tol=1e-9),
    # ---- 5.2 orthogonal codes ------------------------------------------------------------
    dict(name="m5 orth: rows 2 and 3 cross-correlation", stated=0.0, derive=lambda: np.dot(_walsh(8)[1], _walsh(8)[2]), tol=1e-9),
    dict(name="m5 orth: W W^T equals N I (max deviation)", stated=0.0,
         derive=lambda: np.max(np.abs(_walsh(8) @ _walsh(8).T - 8 * np.eye(8))), tol=1e-9),
    dict(name="m5 orth: W64 W64^T equals N I (max deviation)", stated=0.0,
         derive=lambda: np.max(np.abs(_walsh(64) @ _walsh(64).T - 64 * np.eye(64))), tol=1e-9),
    dict(name="m5 two: user 1 outputs, first bit", stated=8.0,
         derive=lambda: np.dot(1 * _walsh(8)[1] + 1 * _walsh(8)[2], _walsh(8)[1]), tol=1e-9),
    dict(name="m5 two: user 1 outputs, second bit", stated=-8.0,
         derive=lambda: np.dot(-1 * _walsh(8)[1] + 1 * _walsh(8)[2], _walsh(8)[1]), tol=1e-9),
    dict(name="m5 two: user 2 outputs, third bit", stated=-8.0,
         derive=lambda: np.dot(1 * _walsh(8)[1] - 1 * _walsh(8)[2], _walsh(8)[2]), tol=1e-9),
    dict(name="m5 two: user 2 outputs, second bit", stated=8.0,
         derive=lambda: np.dot(-1 * _walsh(8)[1] + 1 * _walsh(8)[2], _walsh(8)[2]), tol=1e-9),
    dict(name="m5 offset: partial correlation at shift 1", stated=1.0, derive=lambda: _walsh_pair_pc()[0], tol=1e-9),
    dict(name="m5 offset: partial correlation at shift 2", stated=0.0, derive=lambda: _walsh_pair_pc()[1], tol=1e-9),
    dict(name="m5 offset: partial correlation at shift 3", stated=-1.0, derive=lambda: _walsh_pair_pc()[2], tol=1e-9),
    dict(name="m5 offset: partial correlation at shift 5", stated=1.0, derive=lambda: _walsh_pair_pc()[4], tol=1e-9),
    dict(name="m5 offset: partial correlation at shift 7", stated=-1.0, derive=lambda: _walsh_pair_pc()[6], tol=1e-9),
    dict(name="m5 offset: cyclic correlation at every shift", stated=0.0, derive=_cyclic_zero_all_shifts, tol=1e-9),
    dict(name="m5 offset: interference amplitude when bits differ", stated=0.25,
         derive=lambda: max(abs(2 * a) for a in _walsh_pair_pc()) / 8, tol=1e-9),
    dict(name="m5 random: std of rho for N=32", stated=0.177, derive=lambda: _rho_std(32), tol=1e-2),
    dict(name="m5 random: 1/sqrt(32)", stated=0.177, derive=lambda: 1 / math.sqrt(32), tol=_tol(0.177, 3)),
    dict(name="m5 random: variance of rho for N=64 times N", stated=1.0, derive=lambda: _rho_std(64, seed=8) ** 2 * 64, tol=1e-2),
    dict(name="m5 ber: users at 1e-2, N=16", stated=3.0, derive=lambda: _max_users(16, 1e-2, 10), tol=1e-9),
    dict(name="m5 ber: users at 1e-2, N=32", stated=5.0, derive=lambda: _max_users(32, 1e-2, 10), tol=1e-9),
    dict(name="m5 ber: users at 1e-2, N=64", stated=9.0, derive=lambda: _max_users(64, 1e-2, 10), tol=1e-9),
    dict(name="m5 ber: (K-1)/N bound at 1e-2, 10 dB", stated=0.1348,
         derive=lambda: 1 / stats.norm.isf(1e-2) ** 2 - 1 / (2 * _lin(10)), tol=_tol(0.1348, 4) * 3),
    dict(name="m5 ber: Q inverse at 1e-2", stated=2.326, derive=lambda: stats.norm.isf(1e-2), tol=_tol(2.326, 3)),
    dict(name="m5 ber: lab default N=32, K=8, 10 dB (simulated)", stated=0.0269, derive=lambda: _cdma_ber(32, 8, 10, 600_000), tol=4e-2),
    dict(name="m5 ber: lab default Gaussian estimate", stated=0.0269,
         derive=lambda: _Q(1 / math.sqrt(7 / 32 + 1 / (2 * _lin(10)))), tol=_tol(0.0269, 4)),
    dict(name="m5 ex-cap: N=64, 1e-3 argument bound", stated=0.1047,
         derive=lambda: 1 / stats.norm.isf(1e-3) ** 2, tol=_tol(0.1047, 4)),
    dict(name="m5 ex-cap: K-1 bound", stated=3.50,
         derive=lambda: 64 * (1 / stats.norm.isf(1e-3) ** 2 - 1 / (2 * _lin(10))), tol=_tol(3.5, 2) * 2),
    dict(name="m5 ex-cap: users", stated=4.0, derive=lambda: _max_users(64, 1e-3, 10), tol=1e-9),
    dict(name="m5 ex-cap: error rate with K=4 (simulated)", stated=6.6e-4, derive=lambda: _cdma_ber(64, 4, 10, 3_000_000), tol=0.25),
    dict(name="m5 ex-cap: error rate with K=4", stated=6.6e-4,
         derive=lambda: _Q(1 / math.sqrt(3 / 64 + 1 / (2 * _lin(10)))), tol=_tol(6.6e-4, 5) * 1.2),
    dict(name="m5 ex-cap: error rate with K=5", stated=1.4e-3,
         derive=lambda: _Q(1 / math.sqrt(4 / 64 + 1 / (2 * _lin(10)))), tol=_tol(1.4e-3, 4) * 1.2),
    dict(name="m5 open: N=32, K=5, 10 dB error rate near 1e-2", stated=1e-2,
         derive=lambda: _Q(1 / math.sqrt(4 / 32 + 1 / (2 * _lin(10)))), tol=0.5),
    # ---- near-far ------------------------------------------------------------------------
    dict(name="m5 nearfar: gain N=64 (dB)", stated=18.1, derive=lambda: _db(64), tol=_tol(18.1, 1)),
    dict(name="m5 nearfar: excess that costs 7.33 dB", stated=10.7, derive=lambda: _db(64) - _db(stats.norm.isf(1e-2) ** 2), tol=_tol(10.7, 1)),
    dict(name="m5 nearfar: required SIR for 1e-2 (dB)", stated=7.33, derive=lambda: _db(stats.norm.isf(1e-2) ** 2), tol=_tol(7.33, 2)),
    # ---- power control --------------------------------------------------------------------
    dict(name="m5 pc: target SINR 4 in dB", stated=6.02, derive=lambda: _db(4), tol=_tol(6.02, 2)),
    dict(name="m5 pc: fixed-point power of the near user", stated=0.00457, derive=lambda: _pc_fixed_point()[0][0], tol=_tol(0.00457, 5) * 1.2),
    dict(name="m5 pc: fixed-point power of the far user", stated=0.114, derive=lambda: _pc_fixed_point()[0][1], tol=_tol(0.114, 3)),
    dict(name="m5 pc: received power at the fixed point", stated=0.00457,
         derive=lambda: _pc_fixed_point()[0][0] * 1.0, tol=_tol(0.00457, 5) * 1.2),
    dict(name="m5 pc: received powers equal (far user)", stated=0.00457,
         derive=lambda: _pc_fixed_point()[0][1] * 0.04, tol=_tol(0.00457, 5) * 1.2),
    dict(name="m5 pc: both SINRs within 0.1 dB after 4 iterations", stated=0.1,
         derive=lambda: 0.1 if all(abs(_db(s) - _db(4)) < 0.1 for s in _pc_iterates()[4][1]) else 99.0, tol=1e-9),
    dict(name="m5 pc: spectral radius of the interference matrix", stated=0.125,
         derive=lambda: max(abs(np.linalg.eigvals(np.array([[0, 4 / 32 * 0.04 / 1], [4 / 32 * 1 / 0.04, 0]])))), tol=1e-9),
    # ---- asynchronous ---------------------------------------------------------------------
    dict(name="m5 async: mean of eps^2+(1-eps)^2", stated=2 / 3, derive=lambda: float(integrate_mean()), tol=1e-6),
    dict(name="m5 async: variance times N per interferer (simulated)", stated=1 / 3, derive=lambda: _async_var(64) * 64, tol=1.2e-2),
    dict(name="m5 async: mean of cos^2 of a random phase", stated=0.5,
         derive=lambda: float(np.mean(np.cos(np.random.default_rng(1).uniform(0, 2 * np.pi, 2_000_000)) ** 2)), tol=2e-3),
    dict(name="m5 ex-async: SIR required for 1e-2", stated=5.41, derive=lambda: stats.norm.isf(1e-2) ** 2, tol=_tol(5.41, 2)),
    dict(name="m5 ex-async: K-1 bound, synchronous", stated=11.83, derive=lambda: 64 / stats.norm.isf(1e-2) ** 2, tol=_tol(11.83, 2)),
    dict(name="m5 ex-async: K-1 bound, asynchronous", stated=35.48, derive=lambda: 3 * 64 / stats.norm.isf(1e-2) ** 2, tol=_tol(35.48, 2)),
    dict(name="m5 ex-async: users, synchronous random", stated=12.0, derive=lambda: _max_users(64, 1e-2), tol=1e-9),
    dict(name="m5 ex-async: users, asynchronous random", stated=36.0, derive=lambda: _max_users(64, 1e-2, None, "async"), tol=1e-9),
    dict(name="m5 ex-async: users, asynchronous, from the simulated variance", stated=36.0,
         derive=lambda: math.floor(1 + 1 / (_async_var(64) * stats.norm.isf(1e-2) ** 2)), tol=1e-9),
    dict(name="m5 ex-async: users, Walsh", stated=64.0, derive=lambda: _walsh(64).shape[0], tol=1e-9),
    # ---- standards ------------------------------------------------------------------------
    dict(name="m5 std: IS-95 chip rate over 64 gives 19.2 ksymbol/s", stated=19.2, derive=lambda: 1.2288e6 / 64 / 1e3, tol=_tol(19.2, 1)),
    dict(name="m5 std: WCDMA 3.84 Mchip/s over SF 256 (ksymbol/s)", stated=15.0, derive=lambda: 3.84e6 / 256 / 1e3, tol=1e-9),
    dict(name="m5 sf: SF 128 gives 30 ksymbol/s", stated=30.0, derive=lambda: 3.84e6 / 128 / 1e3, tol=1e-9),
    dict(name="m5 sf: SF 64 gives 60 ksymbol/s", stated=60.0, derive=lambda: 3.84e6 / 64 / 1e3, tol=1e-9),
    dict(name="m5 sf: SF 32 gives 120 ksymbol/s", stated=120.0, derive=lambda: 3.84e6 / 32 / 1e3, tol=1e-9),
    dict(name="m5 sf: SF 16 gives 240 ksymbol/s", stated=240.0, derive=lambda: 3.84e6 / 16 / 1e3, tol=1e-9),
    dict(name="m5 sf: SF 8 gives 480 ksymbol/s", stated=480.0, derive=lambda: 3.84e6 / 8 / 1e3, tol=1e-9),
    dict(name="m5 sf: SF 4 gives 960 ksymbol/s", stated=960.0, derive=lambda: 3.84e6 / 4 / 1e3, tol=1e-9),
    dict(name="m5 sf: SF for 120 ksymbol/s", stated=32.0, derive=lambda: 3.84e6 / 120e3, tol=1e-9),
    dict(name="m5 sf: gain at SF 32 (dB)", stated=15.05, derive=lambda: _db(32), tol=_tol(15.05, 2)),
    dict(name="m5 sf: gain at SF 4 (dB)", stated=6.02, derive=lambda: _db(4), tol=_tol(6.02, 2)),
    dict(name="m5 ovsf: ancestors of an SF 4 code", stated=2.0, derive=lambda: _ovsf_blocked(4, 1, 256)[0], tol=1e-9),
    dict(name="m5 ovsf: SF 8 descendants of an SF 4 code", stated=2.0, derive=lambda: _ovsf_blocked(4, 1, 256)[1][8], tol=1e-9),
    dict(name="m5 ovsf: SF 16 descendants of an SF 4 code", stated=4.0, derive=lambda: _ovsf_blocked(4, 1, 256)[1][16], tol=1e-9),
    dict(name="m5 ovsf: SF 256 descendants of an SF 4 code", stated=64.0, derive=lambda: _ovsf_blocked(4, 1, 256)[1][256], tol=1e-9),
    dict(name="m5 ovsf: share of the code space of SF 4 (percent)", stated=25.0, derive=lambda: 100 / 4, tol=1e-9),
    dict(name="m5 ovsf: SF 8 codes left after one SF 4 code", stated=6.0, derive=lambda: 8 - _ovsf_blocked(4, 1, 8)[1][8], tol=1e-9),
    dict(name="m5 ovsf: children are orthogonal", stated=0.0,
         derive=lambda: float(np.dot(np.concatenate([_walsh(4)[1], _walsh(4)[1]]), np.concatenate([_walsh(4)[1], -_walsh(4)[1]]))), tol=1e-9),
    dict(name="m5 ovsf: a code and its child are not orthogonal", stated=8.0,
         derive=lambda: abs(np.dot(np.concatenate([_walsh(4)[1], _walsh(4)[1]]), np.tile(_walsh(4)[1], 2))), tol=1e-9),
    # ---- multiple access -------------------------------------------------------------------
    dict(name="m5 fdma: channels in the example band", stated=499.0, derive=lambda: math.floor((12.5e6 - 25e3) / 25e3), tol=1e-9),
    dict(name="m5 fdma: 25 MHz with 200 kHz channels and 100 kHz edges", stated=124.0, derive=lambda: math.floor((25e6 - 200e3) / 200e3), tol=1e-9),
    dict(name="m5 gsm: carriers that fit by division", stated=125.0, derive=lambda: 25e6 / 200e3, tol=1e-9),
    dict(name="m5 gsm: carrier-slot channels, 124 carriers", stated=992.0, derive=lambda: 124 * 8, tol=1e-9),
    dict(name="m5 gsm: slot time (ms)", stated=0.5769, derive=lambda: 156.25 / (1625 / 6 * 1e3) * 1e3, tol=_tol(0.5769, 4)),
    dict(name="m5 gsm: slot time (ms) as a fraction", stated=0.5769, derive=lambda: 15 / 26, tol=_tol(0.5769, 4)),
    dict(name="m5 gsm: frame time (ms)", stated=4.615, derive=lambda: 8 * 156.25 / (1625 / 6 * 1e3) * 1e3, tol=_tol(4.615, 3)),
    dict(name="m5 gsm: frame time as 1250 bit periods (ms)", stated=4.615, derive=lambda: 1250 / (1625 / 6) , tol=_tol(4.615, 3)),
    dict(name="m5 gsm: bit rate (kbit/s)", stated=270.833, derive=lambda: 1625 / 6, tol=_tol(270.833, 3)),
    dict(name="m5 gsm: share of the frame (percent)", stated=12.5, derive=lambda: 100 * (15 / 26) / (8 * 15 / 26), tol=1e-9),
    dict(name="m5 gsm: slot time of the standard against 0.577", stated=0.577, derive=lambda: 15 / 26, tol=_tol(0.577, 3)),
    dict(name="m5 ofdma: resource block width (kHz)", stated=180.0, derive=lambda: 12 * 15, tol=1e-9),
    dict(name="m5 ofdma: blocks in a 20 MHz carrier shared by 4", stated=25.0, derive=lambda: 100 / 4, tol=1e-9),
    # ---- random access ---------------------------------------------------------------------
    dict(name="m5 aloha: pure peak load", stated=0.5, derive=lambda: _aloha_peak(False)[0], tol=1e-5),
    dict(name="m5 aloha: pure peak throughput", stated=0.184, derive=lambda: _aloha_peak(False)[1], tol=_tol(0.184, 3)),
    dict(name="m5 aloha: pure peak throughput (simulated)", stated=0.184, derive=lambda: _aloha_sim(0.5, False), tol=1.5e-2),
    dict(name="m5 aloha: slotted peak load", stated=1.0, derive=lambda: _aloha_peak(True)[0], tol=1e-5),
    dict(name="m5 aloha: slotted peak throughput", stated=0.368, derive=lambda: _aloha_peak(True)[1], tol=_tol(0.368, 3)),
    dict(name="m5 aloha: slotted peak throughput (simulated)", stated=0.368, derive=lambda: _aloha_sim(1.0, True), tol=1.5e-2),
    dict(name="m5 aloha: slotted peak against 1/e", stated=0.368, derive=lambda: 1 / math.e, tol=_tol(0.368, 3)),
    dict(name="m5 aloha: slotted is twice pure", stated=2.0, derive=lambda: _aloha_peak(True)[1] / _aloha_peak(False)[1], tol=1e-6),
    dict(name="m5 aloha: pure at 500 frames/s (kbit/s)", stated=184.0, derive=lambda: _aloha_peak(False)[1] * 1e3, tol=_tol(184, 0)),
    dict(name="m5 aloha: slotted at 1000 frames/s (kbit/s)", stated=368.0, derive=lambda: _aloha_peak(True)[1] * 1e3, tol=_tol(368, 0)),
    dict(name="m5 aloha: frame time (ms)", stated=1.0, derive=lambda: 1000 / 1e6 * 1e3, tol=1e-9),
    dict(name="m5 aloha: pure peak lost share (percent)", stated=82.0, derive=lambda: 100 * (1 - _aloha_peak(False)[1]), tol=_tol(82, 0)),
    dict(name="m5 aloha: slotted peak lost share (percent)", stated=63.0, derive=lambda: 100 * (1 - _aloha_peak(True)[1]), tol=_tol(63, 0)),
    dict(name="m5 aloha: empty slots at the slotted optimum (percent)", stated=36.8, derive=lambda: 100 * math.exp(-1), tol=_tol(36.8, 1)),
    dict(name="m5 aloha: collision slots at the slotted optimum (percent)", stated=26.4,
         derive=lambda: 100 * (1 - math.exp(-1) - 1 * math.exp(-1)), tol=_tol(26.4, 1)),
    dict(name="m5 aloha: empty and collision slots, simulated (percent)", stated=26.4,
         derive=lambda: 100 * (1 - _aloha_sim(1.0, True) - math.exp(-1)), tol=3e-2),
    dict(name="m5 hit: BER below 1e-2 at K=9 and not at K=10 (N=64, 10 dB)", stated=1.0,
         derive=lambda: 1.0 if (_Q(1 / math.sqrt(8 / 64 + 1 / (2 * _lin(10)))) < 1e-2 <= _Q(1 / math.sqrt(9 / 64 + 1 / (2 * _lin(10))))) else 0.0, tol=1e-9),
    dict(name="m5 csma: collision chance for 16 slots (percent)", stated=6.25,
         derive=lambda: 100 * sum(1 for a in range(16) for b in range(16) if a == b) / 256, tol=1e-9),
]


def integrate_mean():
    """Mean of eps^2 + (1-eps)^2 for eps uniform on [0,1), by the trapezoid rule on a fine grid."""
    e = np.linspace(0, 1, 200_001)
    return np.trapz(e ** 2 + (1 - e) ** 2, e) if hasattr(np, "trapz") else np.trapezoid(e ** 2 + (1 - e) ** 2, e)


def integrate_tail(x):
    """Gaussian tail by numerical integration of the density from x to a far point."""
    t = np.linspace(x, x + 12, 400_001)
    f = np.exp(-t ** 2 / 2) / math.sqrt(2 * math.pi)
    return float(np.trapezoid(f, t)) if hasattr(np, "trapezoid") else float(np.trapz(f, t))
