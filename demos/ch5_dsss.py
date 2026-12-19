"""Chapter 5 demo: direct-sequence spreading against a narrowband jammer.
A BPSK signal is spread by a long random +-1 code, N chips per bit, hit by a tone (the jammer) and by noise, then despread.
Move the spreading factor N and the jammer power (relative to the signal power per chip).
Left: spectrum of the received chips (the signal is wide and low, the jammer is a spike).
Right: spectrum after despreading (the signal collapses to a narrow tall peak, the jammer spreads out).
The title counts the bit errors out of 400 bits.
Run: python3 demos/ch5_dsss.py   (needs numpy and matplotlib)
Headless check: MPLBACKEND=Agg python3 demos/ch5_dsss.py --save dsss.png"""
import sys
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider

NB = 400                                                     # data bits
NOISE = 0.5                                                  # noise std per chip (signal amplitude is 1 per chip)
FJ = 0.113                                                   # jammer frequency, cycles per chip
NFFT = 1024


def run(N, jam_db, seed=5):
    """Return the received chips, the code stream, the despread chips and the error count."""
    r = np.random.default_rng(seed)
    bits = r.choice([-1.0, 1.0], NB)
    code = r.choice([-1.0, 1.0], NB * N)                      # long code: a new random chip pattern for every bit
    tx = np.repeat(bits, N) * code
    n = np.arange(len(tx))
    jam = np.sqrt(2 * 10 ** (jam_db / 10)) * np.cos(2 * np.pi * FJ * n + 0.7)
    rx = tx + jam + NOISE * r.normal(size=len(tx))
    des = rx * code
    out = des.reshape(NB, N).sum(axis=1)
    return rx, des, int(np.sum(np.sign(out) != bits))


def psd(x):
    """Average periodogram in dB over blocks of NFFT chips (frequency in cycles per chip, 0 to 0.5)."""
    k = len(x) // NFFT
    w = np.hanning(NFFT)
    p = np.mean([np.abs(np.fft.rfft(x[i * NFFT:(i + 1) * NFFT] * w)) ** 2 for i in range(k)], axis=0) / np.sum(w ** 2)
    return np.fft.rfftfreq(NFFT), 10 * np.log10(p + 1e-12)


fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13, 6), sharey=True)
plt.subplots_adjust(left=0.07, right=0.97, bottom=0.27, top=0.86, wspace=0.08)


def draw(_=None):
    N, jd = int(2 ** s_n.val), s_j.val
    rx, des, err = run(N, jd)
    f, p1 = psd(rx); _, p2 = psd(des)
    ax1.clear(); ax2.clear()
    ax1.plot(f, p1, color='C3', lw=1); ax2.plot(f, p2, color='C0', lw=1)
    for ax, t in ((ax1, 'spectrum at the receiver'), (ax2, 'spectrum after despreading')):
        ax.set_title(t); ax.set_xlabel('frequency (cycles per chip)'); ax.grid(alpha=0.3); ax.set_ylim(-30, 45)
    ax1.set_ylabel('power density (dB)')
    ax1.annotate('jammer', (FJ, p1[np.argmin(np.abs(f - FJ))]), xytext=(FJ + 0.08, 38), arrowprops=dict(arrowstyle='->'), color='C3')
    fig.suptitle(f'spreading factor N = {N} ({10 * np.log10(N):.0f} dB gain), jammer {jd:.0f} dB above the signal: {err} errors in {NB} bits', fontsize=13)
    fig.canvas.draw_idle()


s_n = Slider(plt.axes([0.25, 0.14, 0.6, 0.03]), 'log2 of spreading factor', 2, 8, valinit=2, valstep=1)
s_j = Slider(plt.axes([0.25, 0.07, 0.6, 0.03]), 'jammer power (dB)', 0, 30, valinit=12, valstep=1)
s_n.on_changed(draw); s_j.on_changed(draw)
draw()
if '--save' in sys.argv:
    fig.savefig(sys.argv[sys.argv.index('--save') + 1], dpi=80)
else:
    plt.show()
