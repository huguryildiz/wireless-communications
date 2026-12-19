"""Chapter 5 demo: several CDMA users share one band.
User 1 is the wanted user. K-1 other users transmit at the same time and at the same power, each with its own code of N chips per bit. BPSK, Eb/N0 = 10 dB.
Choose random codes, ideal synchronous Walsh codes, or Walsh codes with random chip offsets (users not aligned in time).
Left: bit error rate of user 1 against the number of users (line: estimate for random codes; dot: this run).
Right: histogram of the despread values of user 1 (the receiver decides by the sign; the two clusters must stay apart).
Run: python3 demos/ch5_cdma.py   (needs numpy, scipy and matplotlib)
Headless check: MPLBACKEND=Agg python3 demos/ch5_cdma.py --save cdma.png"""
import sys, math
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider, RadioButtons
from scipy.special import erfc

EBN0 = 10.0
NBITS = 6000


def walsh(n):
    h = np.array([[1.0]])
    while h.shape[0] < n: h = np.block([[h, h], [h, -h]])
    return h


def simulate(N, K, mode, seed=2):
    """Matched-filter outputs of user 1; mode 0 random codes, 1 Walsh synchronous, 2 Walsh with random offsets."""
    r = np.random.default_rng(seed)
    sd = math.sqrt(1 / (2 * 10 ** (EBN0 / 10)))                # noise std at the output (Eb = 1)
    bits = r.choice([-1.0, 1.0], NBITS)
    y = bits + sd * r.normal(size=NBITS)
    W = walsh(N)
    for k in range(1, K):
        b = r.choice([-1.0, 1.0], NBITS)
        if mode == 0:
            c1 = r.choice([-1.0, 1.0], (NBITS, N)); c2 = r.choice([-1.0, 1.0], (NBITS, N))
            y += b * np.sum(c1 * c2, axis=1) / N
        else:
            rows = list(range(1, N)) + [0]                       # row 0 (all ones) is used last
            c = W[rows[k % N]]
            c1 = W[rows[0]]
            if mode == 1:
                y += b * float(np.dot(c1, c)) / N
            else:                                                # user k is late by sh chips: its previous bit leaks into this bit
                sh = int(r.integers(1, N)); bp = r.choice([-1.0, 1.0], NBITS)
                y += (bp * float(np.dot(c1[:sh], c[N - sh:])) + b * float(np.dot(c1[sh:], c[:N - sh]))) / N
    return y, bits


def gauss(N, K):
    return 0.5 * erfc(1 / math.sqrt((K - 1) / N + 1 / (2 * 10 ** (EBN0 / 10))) / math.sqrt(2))


fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13, 6))
plt.subplots_adjust(left=0.07, right=0.97, bottom=0.3, top=0.88, wspace=0.22)
rax = plt.axes([0.02, 0.02, 0.17, 0.16])
radio = RadioButtons(rax, ('random codes', 'Walsh, aligned', 'Walsh, not aligned'))


def draw(_=None):
    N, K = int(2 ** s_n.val), int(s_k.val)
    mode = ['random codes', 'Walsh, aligned', 'Walsh, not aligned'].index(radio.value_selected)
    K = min(K, N)
    y, bits = simulate(N, K, mode)
    ber = float(np.mean(np.sign(y) != bits))
    ax1.clear(); ax2.clear()
    ks = np.arange(1, N + 1)
    ax1.semilogy(ks, [max(gauss(N, k), 1e-9) for k in ks], color='C0', lw=2, label='random codes (estimate)')
    ax1.semilogy([K], [max(ber, 1e-5)], 'o', color='C3', ms=9, label=f'this run: {ber:.4f}')
    ax1.set_xlabel('number of users K'); ax1.set_ylabel('BER of user 1'); ax1.set_ylim(1e-5, 1); ax1.grid(alpha=0.3, which='both'); ax1.legend(loc='lower right')
    ax1.set_title(f'N = {N} chips per bit')
    ax2.hist(y, bins=80, color='C0' if ber < 0.01 else 'C3', alpha=0.8)
    ax2.axvline(0, color='k', ls='--'); ax2.set_xlabel('despread value of user 1'); ax2.set_ylabel('count')
    ax2.set_title(f'{K} users, {radio.value_selected}: BER {ber:.4f}')
    fig.canvas.draw_idle()


s_n = Slider(plt.axes([0.3, 0.16, 0.6, 0.03]), 'log2 of spreading factor', 3, 7, valinit=5, valstep=1)
s_k = Slider(plt.axes([0.3, 0.09, 0.6, 0.03]), 'number of users', 1, 128, valinit=8, valstep=1)
s_n.on_changed(draw); s_k.on_changed(draw); radio.on_clicked(draw)
draw()
if '--save' in sys.argv:
    fig.savefig(sys.argv[sys.argv.index('--save') + 1], dpi=80)
else:
    plt.show()
