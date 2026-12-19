"""Every number that Chapter 4 shows, computed in one place.
Run from slides/: python3 src/ch4/values.py   (prints each value and checks it against its source)
Sources: Goldsmith, Wireless Communications (2005), Ch 11 (equalization) and Ch 12 (multicarrier), for the ideas and rules of thumb.
Standards numbers are rebuilt from their defining parameters and asserted against the values the standards state:
3GPP TS 36.211 (LTE), 3GPP TS 38.211 (5G NR), IEEE 802.11-2020 Clause 17 (OFDM PHY), 3GPP TS 45.001 (GSM burst).
The copies of the standards are not in the repository, so the stated values are typed here from the documents and compared with the computed ones."""
import math
import numpy as np
from scipy.special import erfc

C = 3e8


def db(x): return 10 * math.log10(x)
def lin(x): return 10 ** (x / 10)
def Q(x): return 0.5 * erfc(np.asarray(x) / math.sqrt(2))


# ---------------------------------------------------------------- Section 1: symbol time against delay spread
SIGMAS = {'office (50 ns)': 50e-9, 'city street (1 µs)': 1e-6}                          # same values as Chapter 2
SYSTEMS = {'GSM, 270.833 ksymbol/s': 270.833e3, 'single carrier, 5 Msymbol/s': 5e6, 'single carrier, 20 Msymbol/s': 20e6}   # GSM rate from TS 45.001; the others are assumed


def verdict(ratio):
    """T / sigma at least 10: no equalizer; between 1 and 10: short equalizer; below 1: long equalizer."""
    return 'none' if ratio >= 10 - 1e-9 else 'short' if ratio >= 1 - 1e-9 else 'long'


EX1 = {(s, e): (1 / B, (1 / B) / sg, verdict((1 / B) / sg)) for s, B in SYSTEMS.items() for e, sg in SIGMAS.items()}


# ---------------------------------------------------------------- Section 2: the example channel and its equalizers
H = np.array([0.5, 1.0, 0.4]); H = H / np.linalg.norm(H)         # symbol-spaced echo channel, unit energy
L_EQ = 31                                                         # equalizer taps
W = np.linspace(0, math.pi, 1001)
HW = np.abs(sum(H[k] * np.exp(-1j * W * k) for k in range(len(H))))
NOTCH_DB = 20 * math.log10(HW.min() / HW.max())                    # notch below the strongest frequency


def design(h, snr_lin, L=L_EQ):
    """Equalizer taps g and the delay D of the combined response. snr_lin = None gives zero-forcing, else MMSE.
    BPSK, unit-energy symbols, noise variance 1 / (2 snr) per sample (snr = Es/N0)."""
    M = len(h); Hm = np.zeros((L, L + M - 1))
    for i in range(L): Hm[i, i:i + M] = h
    D = (L + M - 1) // 2
    e = np.zeros(L + M - 1); e[D] = 1
    s2 = 0.0 if snr_lin is None else 1 / (2 * snr_lin)
    g = np.linalg.solve(Hm @ Hm.T + (s2 + 1e-12) * np.eye(L), Hm @ e)
    return g, D


def ber_eq(h, g, D, snr_lin, n=300000, seed=1):
    """Average BPSK bit error rate of a linear equalizer: exact over the noise, Monte Carlo over the ISI pattern."""
    c = np.convolve(g, h); s2 = 1 / (2 * snr_lin)
    a = np.random.default_rng(seed).choice([-1.0, 1.0], size=(n, len(c)))
    mask = np.ones(len(c), bool); mask[D] = False
    isi = a[:, mask] @ c[mask]
    return float(np.mean(Q((c[D] + isi) / math.sqrt(s2 * np.dot(g, g)))))


def ber_none(h, snr_lin, n=300000, seed=1):
    """No equalizer: decide on the sample at the main tap."""
    s2 = 1 / (2 * snr_lin); d = int(np.argmax(np.abs(h)))
    a = np.random.default_rng(seed).choice([-1.0, 1.0], size=(n, len(h)))
    mask = np.ones(len(h), bool); mask[d] = False
    return float(np.mean(Q((h[d] + a[:, mask] @ h[mask]) / math.sqrt(s2))))


def ber_bound(snr_lin): return float(Q(math.sqrt(2 * snr_lin)))       # no ISI at all (same as BPSK in AWGN)


SNR_GRID = list(range(0, 36))
BER = {'none': [], 'zf': [], 'mmse': [], 'bound': []}
NOISE_GAIN = {'zf': [], 'mmse': []}                                   # sum of squared taps = noise power gain
for _s in SNR_GRID:
    _l = lin(_s)
    BER['none'].append(ber_none(H, _l))
    _g, _D = design(H, None); BER['zf'].append(ber_eq(H, _g, _D, _l)); NOISE_GAIN['zf'].append(float(np.dot(_g, _g)))
    _g, _D = design(H, _l); BER['mmse'].append(ber_eq(H, _g, _D, _l)); NOISE_GAIN['mmse'].append(float(np.dot(_g, _g)))
    BER['bound'].append(ber_bound(_l))


def snr_for(curve, target):
    """SNR (dB) at which a BER curve on SNR_GRID crosses the target, interpolating in log BER."""
    ys = [math.log10(max(b, 1e-300)) for b in curve]
    for i in range(len(ys) - 1):
        if ys[i] >= math.log10(target) >= ys[i + 1]:
            f = (ys[i] - math.log10(target)) / (ys[i] - ys[i + 1])
            return SNR_GRID[i] + f
    return float('nan')


N_BER = {k: snr_for(v, 1e-3) for k, v in BER.items()}                 # SNR needed for BER 1e-3
EX2 = dict(N_BER)
EYE_OPEN_NONE = float(H[np.argmax(np.abs(H))] - sum(abs(H)) + max(abs(H)))   # worst-case eye height at the main tap (unit-amplitude symbols)
SNR_FIG = 20                                                          # SNR of the frequency-view figures, dB
G_ZF, D_ZF = design(H, None)
G_MM, D_MM = design(H, lin(SNR_FIG))


def residual(h, g, D):
    """Sum of the absolute off-peak taps of the combined response, relative to its peak."""
    c = np.convolve(g, h); off = np.sum(np.abs(c)) - abs(c[D])
    return float(off / abs(c[D]))


RESID = {'none': float((np.sum(np.abs(H)) - 1.0 * np.max(np.abs(H))) / np.max(np.abs(H))), 'zf': residual(H, G_ZF, D_ZF), 'mmse': residual(H, G_MM, D_MM)}


def freq_resp(taps, w=W): return np.abs(sum(t * np.exp(-1j * w * k) for k, t in enumerate(taps)))


# Section 2, equalizer length (Example 3)
ECHO_SPAN = 5e-6
RATES = (('GSM, 270.8 ksymbol/s', 270.833e3), ('5 Msymbol/s', 5e6), ('20 Msymbol/s', 20e6), ('100 Msymbol/s', 100e6))
SPAN = {s: math.ceil(ECHO_SPAN * B - 1e-9) for s, B in RATES}      # symbol intervals covered by 5 µs of echoes

# GSM normal burst (3GPP TS 45.001): 3 + 57 + 1 + 26 + 1 + 57 + 3 bits and an 8.25-bit guard
GSM = dict(rate=270.833e3, burst=[3, 57, 1, 26, 1, 57, 3], guard=8.25)
GSM['bits'] = sum(GSM['burst']); GSM['period'] = GSM['bits'] + GSM['guard']
GSM['bit_time'] = 1 / GSM['rate']; GSM['burst_time'] = GSM['period'] * GSM['bit_time']
GSM['train_share'] = GSM['burst'][3] / GSM['bits']

# ---------------------------------------------------------------- Section 3: OFDM
def subcarrier_peak_at_neighbour_zero():
    """Spectrum of a rectangular symbol of length T is sinc((f - f0) T); at spacing 1/T the neighbours' values are exactly zero."""
    T = 1.0
    return [abs(np.sinc((k / T) * T)) for k in (1, 2, 3)]


def orthogonality(n=4096):
    """Inner products of subcarriers k and l over one useful symbol time (normalised)."""
    t = np.arange(n) / n
    out = np.zeros((6, 6), complex)
    for k in range(6):
        for l in range(6):
            out[k, l] = np.mean(np.exp(2j * np.pi * k * t) * np.conj(np.exp(2j * np.pi * l * t)))
    return out


# Example 4: IEEE 802.11-2020 Clause 17, 20 MHz channel
WIFI = dict(B=20e6, nfft=64, gi=0.8e-6, data=48, pilots=4, bits=6, rate=3 / 4)
WIFI['df'] = WIFI['B'] / WIFI['nfft']; WIFI['T'] = 1 / WIFI['df']; WIFI['Tsym'] = WIFI['T'] + WIFI['gi']
WIFI['used'] = WIFI['data'] + WIFI['pilots']; WIFI['unused'] = WIFI['nfft'] - WIFI['used']; WIFI['occupied'] = WIFI['used'] * WIFI['df']
WIFI['mbps'] = WIFI['data'] * WIFI['bits'] * WIFI['rate'] / WIFI['Tsym'] / 1e6          # 64-QAM, rate 3/4
WIFI['gi_share'] = WIFI['gi'] / WIFI['Tsym']


def fft_ops(n): return n / 2 * math.log2(n)                      # complex multiplications of a radix-2 FFT
SIZES = [64, 128, 256, 512, 1024, 2048, 4096]
FFT_RATIO = {n: n * n / fft_ops(n) for n in SIZES}


# ---------------------------------------------------------------- Section 4: the cyclic prefix
def ofdm_symbol(x, ncp):
    """Time samples of one OFDM symbol with a cyclic prefix of ncp samples (x = values on the subcarriers)."""
    u = np.fft.ifft(x)
    return np.concatenate([u[len(u) - ncp:], u]) if ncp else u


def check_prefix(n=64, ncp=16, taps=(1.0, 0.0, 0.0, 0.6, 0.0, 0.0, 0.0, 0.3), seed=2):
    """Through a channel shorter than the prefix, each FFT output is X[k] * H[k]; return the largest error. Also
    return the error when the prefix is too short to cover the channel (ncp = 2)."""
    r = np.random.default_rng(seed)
    x = r.choice([-1, 1], n) + 1j * r.choice([-1, 1], n)
    h = np.array(taps, complex); Hk = np.fft.fft(h, n)
    out = []
    for cp in (ncp, 2):
        s = ofdm_symbol(x, cp)
        # previous symbol precedes this one, so that echoes of it reach into the prefix
        prev = ofdm_symbol(r.choice([-1, 1], n) + 1j * r.choice([-1, 1], n), cp)
        rx = np.convolve(np.concatenate([prev, s]), h)[len(prev):len(prev) + len(s)]
        y = np.fft.fft(rx[cp:cp + n])
        out.append(float(np.max(np.abs(y - x * Hk))))
    return out


PREFIX_ERR = check_prefix()


# Example 5: choose a prefix for 15 kHz spacing and echoes up to 3 µs
EX5 = dict(df=15e3, echo=3e-6)
EX5['T'] = 1 / EX5['df']
EX5['normal'] = 144 / 30.72e6; EX5['extended'] = 512 / 30.72e6
EX5['over_normal'] = EX5['normal'] / (EX5['T'] + EX5['normal']); EX5['over_ext'] = EX5['extended'] / (EX5['T'] + EX5['extended'])


def papr_ofdm(n=64, os=4, trials=4000, seed=5):
    """Peak-to-average power ratio (dB) samples of QPSK OFDM waveforms (oversampled by os)."""
    r = np.random.default_rng(seed)
    out = []
    for _ in range(trials):
        x = (r.choice([-1, 1], n) + 1j * r.choice([-1, 1], n)) / math.sqrt(2)
        X = np.zeros(n * os, complex); X[:n // 2] = x[:n // 2]; X[-n // 2:] = x[n // 2:]
        y = np.fft.ifft(X)
        out.append(10 * math.log10(np.max(np.abs(y) ** 2) / np.mean(np.abs(y) ** 2)))
    return np.array(out)


PAPR = papr_ofdm()
PAPR_999 = float(np.percentile(PAPR, 99.9)); PAPR_MEAN = float(np.mean(PAPR))


def papr_single(trials=400, nsym=64, os=8, beta=0.35, span=8, seed=6):
    """PAPR (dB) of a raised-cosine pulse-shaped QPSK single carrier."""
    r = np.random.default_rng(seed)
    t = np.arange(-span * os, span * os + 1) / os
    with np.errstate(all='ignore'):
        p = np.sinc(t) * np.cos(np.pi * beta * t) / (1 - (2 * beta * t) ** 2)
    p[np.isclose(np.abs(2 * beta * t), 1)] = np.pi / 4 * np.sinc(1 / (2 * beta))
    out = []
    for _ in range(trials):
        a = (r.choice([-1, 1], nsym) + 1j * r.choice([-1, 1], nsym)) / math.sqrt(2)
        up = np.zeros(nsym * os, complex); up[::os] = a
        y = np.convolve(up, p)[span * os + 5 * os: -(span * os + 5 * os)]
        out.append(10 * math.log10(np.max(np.abs(y) ** 2) / np.mean(np.abs(y) ** 2)))
    return np.array(out)


PAPR_SC = papr_single(); PAPR_SC_MEAN = float(np.mean(PAPR_SC))


# ---------------------------------------------------------------- Section 5: LTE and 5G NR
TS = 1 / 30.72e6                                                         # LTE basic time unit
LTE = dict(df=15e3, nfft=2048, cp_normal=144, cp_first=160, cp_ext=512, sc_rb=12, sym_slot=7, sym_slot_ext=6, rb20=100)
LTE['T'] = 1 / LTE['df']
LTE['fs'] = LTE['df'] * LTE['nfft']
LTE['cp_n_us'] = LTE['cp_normal'] * TS; LTE['cp_f_us'] = LTE['cp_first'] * TS; LTE['cp_e_us'] = LTE['cp_ext'] * TS
LTE['rb_bw'] = LTE['sc_rb'] * LTE['df']
LTE['slot'] = LTE['sym_slot'] * LTE['nfft'] * TS + (LTE['cp_first'] + 6 * LTE['cp_normal']) * TS
LTE['slot_ext'] = LTE['sym_slot_ext'] * (LTE['nfft'] + LTE['cp_ext']) * TS
LTE['sc20'] = LTE['rb20'] * LTE['sc_rb']; LTE['occ20'] = LTE['sc20'] * LTE['df']
LTE['over_normal'] = 1 - LTE['sym_slot'] * LTE['nfft'] * TS / LTE['slot']          # share of the slot spent on prefixes
LTE['over_ext'] = 1 - LTE['sym_slot_ext'] * LTE['nfft'] * TS / LTE['slot_ext']
LTE['guard20'] = 1 - LTE['occ20'] / 20e6

NR = []
for mu in range(5):
    d = dict(mu=mu, df=15e3 * 2 ** mu)
    d['T'] = 1 / d['df']; d['cp'] = 144 * TS / 2 ** mu; d['slot'] = 1e-3 / 2 ** mu; d['sym'] = d['T'] + d['cp']
    d['ext'] = 512 * TS / 2 ** mu if mu == 2 else None
    NR.append(d)
NR_USE = {0: 'FR1 (below 7 GHz), large cells', 1: 'FR1, most mid-band 5G', 2: 'FR1 and FR2', 3: 'FR2 (mmWave), data', 4: 'synchronisation signals in FR2'}

# Example 7: Doppler and delay spread at 28 GHz
EX7 = dict(f=28e9, v=120 / 3.6, echo=0.3e-6)                 # last echo is an assumption of the example
EX7['lam'] = C / EX7['f']; EX7['fd'] = EX7['v'] / EX7['lam']
EX7['share60'] = EX7['fd'] / 60e3; EX7['share120'] = EX7['fd'] / 120e3
EX7['cp120'] = NR[3]['cp']; EX7['cp60'] = NR[2]['cp']

# Practice: three numerologies (spacing, delay spread of the cell)
PRACT = []
for name, mu, sg in (('LTE, 15 kHz', 0, 3.0e-6), ('NR, 30 kHz', 1, 3.0e-6), ('NR, 120 kHz', 3, 0.5e-6)):
    d = NR[mu]
    PRACT.append(dict(name=name, df=d['df'], T=d['T'], cp=d['cp'], sg=sg, ok='yes' if d['cp'] > sg else 'no', over=d['cp'] / d['sym']))


if __name__ == '__main__':
    # --- section 1
    G_, S5, S20 = list(SYSTEMS)
    O_, C_ = list(SIGMAS)
    assert abs(EX1[(S5, C_)][1] - 0.2) < 1e-9 and abs(EX1[(G_, O_)][1] - 73.9) < 0.1 and abs(EX1[(G_, C_)][1] - 3.69) < 0.01
    assert [EX1[(g, e)][2] for g in (G_, S5, S20) for e in (O_, C_)] == ['none', 'short', 'short', 'long', 'short', 'long']
    # --- section 2
    assert abs(np.linalg.norm(H) - 1) < 1e-12 and -26 < NOTCH_DB < -25            # notch about 25.6 dB deep
    for k in range(0, 36, 5):                                                       # curves agree with an independent Monte Carlo run
        l = lin(k)
        for name, fn in (('zf', lambda: ber_eq(H, *design(H, None), l, seed=9)), ('mmse', lambda: ber_eq(H, *design(H, l), l, seed=9)), ('none', lambda: ber_none(H, l, seed=9))):
            a, b = BER[name][k], fn()
            assert abs(a - b) < 0.02 * a + 2e-4 or (a < 1e-9 and b < 1e-9), (name, k, a, b)
    # direct Monte Carlo of one point with the actual noise (no semi-analytic step)
    rr = np.random.default_rng(3); nb = 400000; sn = 14
    a = rr.choice([-1.0, 1.0], nb + 40)
    for name, g, D in (('zf', *design(H, None)), ('mmse', *design(H, lin(sn)))):
        r_ = np.convolve(a, H) + rr.normal(0, math.sqrt(1 / (2 * lin(sn))), nb + 42)
        z = np.convolve(r_, g)
        est = z[D: D + nb]                                 # z[n] estimates a[n - D]
        ref = a[:nb]
        mc = float(np.mean(np.sign(est) != ref))
        th = BER[name][sn]
        assert abs(mc - th) < 0.25 * th + 5e-4, (name, mc, th)
    assert BER['mmse'][10] < BER['zf'][10] < 0.5 and BER['mmse'][20] < BER['zf'][20] < BER['none'][20]
    assert N_BER['mmse'] < N_BER['zf'] < N_BER['none'] and abs(N_BER['bound'] - 6.79) < 0.1       # BPSK AWGN: 6.8 dB for 1e-3
    assert NOISE_GAIN['zf'][20] > NOISE_GAIN['mmse'][20] > 1 > NOISE_GAIN['mmse'][0]
    assert NOISE_GAIN['mmse'][35] <= NOISE_GAIN['zf'][35] + 1e-6                                   # MMSE tends to ZF at high SNR
    assert EYE_OPEN_NONE > 0
    assert SPAN == {'GSM, 270.8 ksymbol/s': 2, '5 Msymbol/s': 25, '20 Msymbol/s': 100, '100 Msymbol/s': 500}
    assert WIFI['unused'] == 12 and WIFI['used'] == 52
    assert RESID['zf'] < RESID['none'] and RESID['zf'] < 0.2 and 0 < RESID['mmse'], RESID
    assert GSM['bits'] == 148 and abs(GSM['burst_time'] - 0.5769e-3) < 1e-7 and abs(GSM['bit_time'] - 3.692e-6) < 1e-9   # TS 45.001: 156.25 bit periods = 0.577 ms
    # --- section 3
    assert max(subcarrier_peak_at_neighbour_zero()) < 1e-12
    O = orthogonality(); assert np.max(np.abs(O - np.eye(6))) < 1e-9
    assert WIFI['df'] == 312.5e3 and abs(WIFI['T'] - 3.2e-6) < 1e-12 and abs(WIFI['Tsym'] - 4e-6) < 1e-12 and abs(WIFI['mbps'] - 54) < 1e-9   # IEEE 802.11-2020: 312.5 kHz, 3.2 µs, 4 µs, 54 Mb/s
    assert abs(WIFI['occupied'] - 16.25e6) < 1 and abs(WIFI['gi_share'] - 0.2) < 1e-12
    assert abs(FFT_RATIO[2048] - 372.36) < 0.01 and abs(FFT_RATIO[64] - 21.33) < 0.01 and 2048 ** 2 == 4194304 and fft_ops(2048) == 11264
    # --- section 4
    assert PREFIX_ERR[0] < 1e-9 and PREFIX_ERR[1] > 0.1, PREFIX_ERR                # long enough prefix: exact; too short: errors
    assert abs(EX5['T'] - 66.667e-6) < 1e-9 and abs(EX5['normal'] - 4.6875e-6) < 1e-12 and EX5['normal'] > EX5['echo']
    assert abs(EX5['over_normal'] - 0.0657) < 5e-4 and abs(EX5['over_ext'] - 0.1999) < 5e-4
    assert 9 < PAPR_999 < 12 and 5 < PAPR_MEAN < 9 and PAPR_SC_MEAN < PAPR_MEAN - 2
    # --- section 5 (3GPP TS 36.211 and 38.211)
    assert abs(LTE['T'] - 66.667e-6) < 1e-9 and LTE['fs'] == 30.72e6
    assert abs(LTE['cp_n_us'] - 4.6875e-6) < 1e-12 and abs(LTE['cp_f_us'] - 5.2083e-6) < 1e-9 and abs(LTE['cp_e_us'] - 16.667e-6) < 1e-9   # 4.69, 5.21, 16.67 µs
    assert abs(LTE['slot'] - 0.5e-3) < 1e-12 and abs(LTE['slot_ext'] - 0.5e-3) < 1e-12                   # both slot types are 0.5 ms
    assert LTE['rb_bw'] == 180e3 and LTE['sc20'] == 1200 and LTE['occ20'] == 18e6 and abs(LTE['guard20'] - 0.1) < 1e-12
    assert abs(LTE['over_normal'] - 1024 / 15360) < 1e-9 and abs(LTE['over_ext'] - 0.2) < 1e-9
    assert [round(d['cp'] * 1e6, 2) for d in NR] == [4.69, 2.34, 1.17, 0.59, 0.29]
    assert [d['df'] for d in NR] == [15e3, 30e3, 60e3, 120e3, 240e3] and abs(NR[2]['ext'] - 4.1667e-6) < 1e-9
    assert [round(d['slot'] * 1e3, 4) for d in NR] == [1.0, 0.5, 0.25, 0.125, 0.0625]
    assert abs(EX7['fd'] - 3111) < 1 and abs(EX7['share60'] - 0.0519) < 1e-3 and abs(EX7['share120'] - 0.0259) < 1e-3 and EX7['cp120'] > EX7['echo']
    assert [p['ok'] for p in PRACT] == ['yes', 'no', 'yes'] and all(abs(p['over'] - 144 / (2048 + 144)) < 1e-12 for p in PRACT)
    print('Chapter 4 values: all checks passed')
    print(f'notch {NOTCH_DB:.1f} dB; SNR for BER 1e-3 (dB):', {k: round(v, 1) for k, v in N_BER.items()})
    print('noise gain at 20 dB (dB): ZF', round(db(NOISE_GAIN['zf'][20]), 1), 'MMSE', round(db(NOISE_GAIN['mmse'][20]), 1))
    print(f'PAPR 99.9%: OFDM {PAPR_999:.1f} dB, mean {PAPR_MEAN:.1f}; single carrier mean {PAPR_SC_MEAN:.1f}')
    print('prefix errors:', PREFIX_ERR, 'residual ISI:', {k: round(x, 3) for k, x in RESID.items()})
