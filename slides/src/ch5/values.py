"""Every number that Chapter 5 shows, computed in one place.
Run from slides/: python3 src/ch5/values.py   (prints each value and checks it against its source)
Textbook check: Goldsmith, Wireless Communications (2005), Ch 13 (spread spectrum) and Ch 14 (multiple access).
Standards numbers are rebuilt from their defining parameters and asserted against the values the standards state:
IS-GPS-200 (GPS C/A code), TIA/EIA-95 (IS-95), 3GPP TS 25.213 and 25.211 (WCDMA), IEEE 802.11-2020 Clause 15 (DSSS PHY, Barker code),
Bluetooth Core Specification (BR/EDR hopping), 3GPP TS 45.001 and 45.002 (GSM), 3GPP TS 36.211 (LTE).
The standards are not in the repository, so the stated values are typed here from the documents and compared with the computed ones."""
import math
import numpy as np
from scipy.special import erfc

K_BOLTZ_DBM = -174.0                        # thermal noise density at 290 K, dBm/Hz


def db(x): return 10 * math.log10(x)
def lin(x): return 10 ** (x / 10)
def Q(x): return 0.5 * erfc(np.asarray(x) / math.sqrt(2))


# ---------------------------------------------------------------- Section 1: processing gain
def gain(b_spread, r_data): return b_spread / r_data           # the Week 10 formula

SYS = {}                                                       # name -> dict(chip rate, data rate, note)
SYS['GPS C/A'] = dict(chip=1.023e6, data=50.0, note='1023-chip code, 50 bit/s message')
SYS['IS-95'] = dict(chip=1.2288e6, data=9600.0, note='full-rate voice, 9.6 kbit/s')
SYS['WCDMA'] = dict(chip=3.84e6, data=12.2e3, note='AMR voice, 12.2 kbit/s')
SYS['802.11b'] = dict(chip=11e6, data=1e6, note='1 Mbit/s, 11-chip Barker code')
for k, d in SYS.items():
    d['G'] = gain(d['chip'], d['data']); d['dB'] = db(d['G'])
# values the standards state
assert SYS['GPS C/A']['G'] == 20460 and abs(SYS['GPS C/A']['dB'] - 43.11) < 0.01
assert SYS['IS-95']['G'] == 128 and abs(SYS['IS-95']['dB'] - 21.07) < 0.01
assert abs(SYS['WCDMA']['G'] - 314.75) < 0.01 and abs(SYS['WCDMA']['dB'] - 24.98) < 0.01
assert SYS['802.11b']['G'] == 11 and abs(SYS['802.11b']['dB'] - 10.41) < 0.01
assert 1023 / 1.023e6 == 1e-3 and 1023 * 20 == 20460            # C/A code period 1 ms, 20 periods per data bit (50 bit/s)
assert abs(1.2288e6 / 9600 - 128) < 1e-9 and abs(1.2288e6 - 12 * 102.4e3) < 1                 # IS-95 chip rate 1.2288 Mchip/s
IS95_BW, WCDMA_BW, WIFI_B_BW = 1.25e6, 5e6, 22e6                # channel bandwidths
BARKER11 = np.array([1, -1, 1, 1, -1, 1, 1, 1, -1, -1, -1])    # IEEE 802.11 Clause 15
_ac = np.correlate(BARKER11, BARKER11, 'full')
assert _ac.max() == 11 and np.abs(np.delete(_ac, len(BARKER11) - 1)).max() <= 1

# Example 2: GPS below the noise (received power at the antenna port from IS-GPS-200: minimum -158.5 dBW for C/A on L1)
GPS_RX_DBM = -158.5 + 30
GPS_NOISE_DBM = K_BOLTZ_DBM + db(1.023e6)                       # noise in a bandwidth equal to the chip rate
GPS_SNR_PRE = GPS_RX_DBM - GPS_NOISE_DBM
GPS_SNR_POST = GPS_SNR_PRE + SYS['GPS C/A']['dB']
GPS_NOISE_50 = K_BOLTZ_DBM + db(50)                              # noise in the 50 Hz data bandwidth
assert abs((GPS_RX_DBM - GPS_NOISE_50) - GPS_SNR_POST) < 0.01 + 0.05     # the two ways of counting agree (chip bandwidth vs 50 Hz)
assert abs(GPS_SNR_PRE + 14.6) < 0.05 and abs(GPS_SNR_POST - 28.5) < 0.1

# chips and multipath: path resolution is c times the chip time
C = 3e8
def chip_res(chip_rate): return C / chip_rate
assert abs(chip_res(3.84e6) - 78.1) < 0.1 and abs(chip_res(1.2288e6) - 244.1) < 0.1 and abs(chip_res(1.023e6) - 293.3) < 0.1

# m-sequence from a 5-stage shift register, feedback x^5 + x^3 + 1 (primitive)
def mseq(n=5, taps=(5, 3)):
    reg = [1] * n; out = []
    for _ in range(2 ** n - 1):
        out.append(reg[-1]); fb = 0
        for t in taps: fb ^= reg[t - 1]
        reg = [fb] + reg[:-1]
    return np.array(out)
MSEQ = 1 - 2 * mseq()                                           # +1/-1
assert len(MSEQ) == 31 and MSEQ.sum() == -1                      # 16 ones and 15 zeros
MS_AC = np.array([np.dot(MSEQ, np.roll(MSEQ, s)) for s in range(31)])
assert MS_AC[0] == 31 and (MS_AC[1:] == -1).all()                # two-valued autocorrelation

# ---------------------------------------------------------------- Section 2: frequency hopping
BT = dict(nch=79, spacing=1e6, f0=2402e6, hops=1600, wifi_bw=22e6, afh_min=20)
BT['dwell'] = 1 / BT['hops']
BT['G_dB'] = db(BT['nch'])
BT['wifi_share'] = BT['wifi_bw'] / BT['spacing'] / BT['nch']
assert abs(BT['dwell'] - 625e-6) < 1e-12 and BT['f0'] + 78 * BT['spacing'] == 2480e6        # 2402 to 2480 MHz
assert abs(BT['G_dB'] - 18.98) < 0.01 and abs(BT['wifi_share'] - 0.2785) < 1e-3

# adaptive hopping: two Wi-Fi networks (channels 1 and 11) each cover about 22 Bluetooth channels
WIFI_BLOCK = {1: range(0, 22), 11: range(50, 72)}
BLOCKED = sorted(set(WIFI_BLOCK[1]) | set(WIFI_BLOCK[11]))
USABLE = 79 - len(BLOCKED)
assert len(BLOCKED) == 44 and USABLE == 35 and USABLE >= BT['afh_min']

# a short hopping pattern for the figures (pseudo-random, fixed seed, no repeats within a row of 8 hops)
def hop_pattern(n=8, nch=8, seed=2):
    r = np.random.default_rng(seed); p = list(r.permutation(nch))[:n]
    return [int(x) for x in p]
HOP_A = hop_pattern(8, 8, 2)
HOP_B = [1, 4, 7, 0, 5, 2, 0, 3]                                  # second network: shares two hops with the first
COLL_AB = [i for i, (a, b) in enumerate(zip(HOP_A, HOP_B)) if a == b]
assert COLL_AB == [2, 6]
JAM_CH = 3                                                        # a narrowband interferer parked on channel 3
JAM_HITS = [i for i, a in enumerate(HOP_A) if a == JAM_CH]
assert JAM_HITS == [4]
# collisions of two uncoordinated hoppers over N channels: probability 1/N per hop
def p_coll(nch): return 1 / nch
assert abs(p_coll(79) - 0.01266) < 1e-4

# ---------------------------------------------------------------- Section 3: CDMA
def walsh(n):
    h = np.array([[1]])
    while h.shape[0] < n: h = np.block([[h, h], [h, -h]])
    return h
W8 = walsh(8); W4 = walsh(4)
assert (W8 @ W8.T == 8 * np.eye(8)).all()
IS95 = dict(chip=1.2288e6, bw=1.25e6, walsh=64, pc=800)
WCDMA = dict(chip=3.84e6, bw=5e6, sf_dl=(4, 512), sf_ul=(4, 256), pc=1500, slots=15, frame=10e-3)
assert WCDMA['slots'] / WCDMA['frame'] == WCDMA['pc']            # 15 slots per 10 ms frame, one power command per slot
assert abs(IS95['chip'] - 64 * 19.2e3) < 1                       # chip rate = 64 Walsh chips per 19.2 ksymbol/s
def sym_rate(sf): return WCDMA['chip'] / sf
assert sym_rate(256) == 15e3 and sym_rate(4) == 960e3 and sym_rate(512) == 7.5e3
EX4_SF = 32
assert sym_rate(EX4_SF) == 120e3
EX4_TABLE = [(sf, sym_rate(sf)) for sf in (256, 128, 64, 32, 16, 8, 4)]

W_PAIR = (W8[1] * W8[2]).sum(); W_SELF = (W8[1] * W8[1]).sum()
assert W_PAIR == 0 and W_SELF == 8
# two users on a Walsh-8 code pair
BITS1, BITS2 = [1, -1, 1], [1, 1, -1]
C1, C2 = W8[1], W8[2]
def two_users():
    tx = np.concatenate([b * C1 for b in BITS1]) + np.concatenate([b * C2 for b in BITS2])
    d1 = [int(np.sign(np.dot(tx[8 * i:8 * i + 8], C1))) for i in range(3)]
    d2 = [int(np.sign(np.dot(tx[8 * i:8 * i + 8], C2))) for i in range(3)]
    return tx, d1, d2
TX2, D1, D2 = two_users()
assert D1 == BITS1 and D2 == BITS2

# BER against the number of users: BPSK, random signature per bit (synchronous), AWGN at Eb/N0 = 10 dB.
def ber_users(N, K, ebn0_db=10.0, nbits=40000, seed=1):
    r = np.random.default_rng(seed)
    errs = 0
    sd = math.sqrt(1 / (2 * lin(ebn0_db)))                       # noise std at the matched-filter output (Eb = 1)
    bits = r.choice([-1.0, 1.0], nbits)
    # interference from K-1 users: sum of b_k * (c_1 . c_k) / N, with random codes
    inter = np.zeros(nbits)
    for _ in range(K - 1):
        c = r.choice([-1.0, 1.0], (nbits, N)); c1 = r.choice([-1.0, 1.0], (nbits, N))
        inter += r.choice([-1.0, 1.0], nbits) * np.sum(c * c1, axis=1) / N
    y = bits + inter + sd * r.normal(size=nbits)
    return float(np.mean(np.sign(y) != bits))
def ber_gauss(N, K, ebn0_db=10.0):
    return float(Q(1 / math.sqrt((K - 1) / N + 1 / (2 * lin(ebn0_db)))))
SIM = {}
for N in (16, 32, 64):
    SIM[N] = [(K, ber_users(N, K), ber_gauss(N, K)) for K in range(1, N + 1, max(1, N // 16))]
for N in SIM:                                                      # simulation agrees with the Gaussian estimate
    for K, b, g in SIM[N]:
        assert abs(b - g) < max(0.25 * g, 0.004), (N, K, b, g)

# ---------------------------------------------------------------- Section 4: multiple access
GSM = dict(carrier=200e3, slots=8, slot=15 / 26 * 1e-3, bits_slot=156.25, rate=1625e3 / 6, band=25e6, nch=124)
GSM['frame'] = GSM['slots'] * GSM['slot']
GSM['channels'] = GSM['nch'] * GSM['slots']
assert abs(GSM['frame'] - 4.615e-3) < 1e-6 and abs(GSM['rate'] - 270.833e3) < 1
assert abs(GSM['bits_slot'] / GSM['rate'] - GSM['slot']) < 1e-9
assert GSM['band'] / GSM['carrier'] == 125 and GSM['channels'] == 992      # 890-915 MHz uplink: 124 carriers (ARFCN 1 to 124)
LTE = dict(df=15e3, sc_rb=12, rb_bw=180e3, subframe=1e-3)
assert LTE['df'] * LTE['sc_rb'] == LTE['rb_bw']

# ALOHA (Abramson): S = G exp(-2G) pure, S = G exp(-G) slotted
def aloha(G): return G * math.exp(-2 * G)
def saloha(G): return G * math.exp(-G)
ALOHA_PURE, ALOHA_SLOT = aloha(0.5), saloha(1.0)
assert abs(ALOHA_PURE - 1 / (2 * math.e)) < 1e-12 and abs(ALOHA_SLOT - 1 / math.e) < 1e-12
assert abs(ALOHA_PURE - 0.184) < 1e-3 and abs(ALOHA_SLOT - 0.368) < 1e-3
EX6 = dict(rate=1e6, pure=ALOHA_PURE * 1e6, slot=ALOHA_SLOT * 1e6, frame_bits=1000)
EX6['frame_time'] = EX6['frame_bits'] / EX6['rate']
EX6['fps_pure'] = EX6['pure'] / EX6['frame_bits']

if __name__ == '__main__':
    for k, d in SYS.items(): print(f"{k:8s} G = {d['G']:.2f} = {d['dB']:.2f} dB")
    print('GPS pre/post SNR', round(GPS_SNR_PRE, 2), round(GPS_SNR_POST, 2), 'noise', round(GPS_NOISE_DBM, 2))
    print('BT', BT)
    print('HOP', HOP_A, HOP_B, 'coll', COLL_AB)
    print('GSM', GSM)
    print('SIM16', SIM[16])
    print('EX6', EX6)
    print('all checks passed')

# users at which the Gaussian estimate crosses BER 1e-2 (Eb/N0 = 10 dB)
def k_at(N, target=1e-2):
    return max(k for k in range(1, 4 * N) if ber_gauss(N, k) <= target)
K_AT = {N: k_at(N) for N in (16, 32, 64)}
assert K_AT == {16: 3, 32: 5, 64: 9}
