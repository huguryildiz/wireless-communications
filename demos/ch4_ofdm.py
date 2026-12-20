"""Chapter 4 demo: the cyclic prefix of an OFDM link.
A 64-subcarrier QPSK OFDM link with an ideal one-tap equalizer sends 60 symbols through a channel with three paths: the direct path, an echo at the delay you choose (0.6 of the size) and a second echo at half that delay (0.3).
Move the prefix length (in samples) and the delay of the last echo. When the prefix is shorter than the last echo the points smear; when it is at least as long they sit in four tight clusters.
The right-hand plot shows the echoes (red) and the prefix (gold bar). The title prints the error vector magnitude (EVM, lower is better).
Run: python3 demos/ch4_ofdm.py   (needs numpy and matplotlib)
Headless check: MPLBACKEND=Agg python3 demos/ch4_ofdm.py --save ofdm.png"""
import sys
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider

N = 64                                                       # subcarriers (FFT size)
NSYM = 60


def points(ncp, delay, snr_db, seed=3):
    """Equalised QPSK points after the FFT; the receiver window starts after the prefix and divides by the channel."""
    r = np.random.default_rng(seed)
    x = (r.choice([-1, 1], (NSYM, N)) + 1j * r.choice([-1, 1], (NSYM, N))) / np.sqrt(2)
    tx = np.concatenate([np.concatenate([np.fft.ifft(row)[N - ncp:], np.fft.ifft(row)]) if ncp else np.fft.ifft(row) for row in x]) * np.sqrt(N)
    h = np.zeros(delay + 1, complex); h[0] = 1.0; h[delay] = 0.6; h[delay // 2] += 0.3
    sd = 10 ** (-snr_db / 20) / np.sqrt(2)
    rx = np.convolve(tx, h)[:len(tx)] + sd * (r.normal(size=len(tx)) + 1j * r.normal(size=len(tx)))
    Hk = np.fft.fft(h, N)
    L = N + ncp
    pts = np.concatenate([np.fft.fft(rx[k * L + ncp: k * L + ncp + N]) / np.sqrt(N) / Hk for k in range(2, NSYM)])
    return pts, x[2:].ravel(), h


fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13, 6), gridspec_kw={'width_ratios': [1, 1.2]})
plt.subplots_adjust(left=0.07, right=0.97, bottom=0.3, top=0.88, wspace=0.25)


def draw(_=None):
    ncp, delay, snr = int(s_cp.val), int(s_d.val), s_snr.val
    pts, ref, h = points(ncp, delay, snr)
    evm = np.sqrt(np.mean(np.abs(pts - ref) ** 2))
    ax1.clear(); ax2.clear()
    ax1.scatter(pts.real, pts.imag, s=6, alpha=0.4, color='C2' if ncp >= delay else 'C3')
    ax1.set_xlim(-2, 2); ax1.set_ylim(-2, 2); ax1.set_aspect('equal'); ax1.grid(alpha=0.3)
    ax1.set_xlabel('I'); ax1.set_ylabel('Q')
    ax1.set_title(f'equalised points, EVM {evm:.2f}' + ('' if ncp >= delay else '  (prefix shorter than the last echo)'))
    for k, v in enumerate(h):
        if abs(v) > 0: ax2.vlines(k, 0, abs(v), color='C3', lw=4)
    ax2.axvspan(0, ncp, ymin=0, ymax=0.08, color='goldenrod', alpha=0.9)
    ax2.axvline(delay, color='C3', ls='--')
    ax2.set_xlim(-1, 41); ax2.set_ylim(0, 1.2); ax2.set_xlabel('delay (samples)'); ax2.set_ylabel('echo size'); ax2.grid(alpha=0.3)
    ax2.set_title(f'echoes (red) and prefix of {ncp} samples (gold bar); the last echo is at {delay}')
    fig.canvas.draw_idle()


s_cp = Slider(plt.axes([0.25, 0.18, 0.6, 0.03]), 'prefix (samples)', 0, 40, valinit=8, valstep=1)
s_d = Slider(plt.axes([0.25, 0.12, 0.6, 0.03]), 'last echo delay (samples)', 2, 40, valinit=20, valstep=2)
s_snr = Slider(plt.axes([0.25, 0.06, 0.6, 0.03]), 'SNR (dB)', 10, 40, valinit=30, valstep=1)
s_cp.on_changed(draw); s_d.on_changed(draw); s_snr.on_changed(draw)
draw()
if '--save' in sys.argv:
    fig.savefig(sys.argv[sys.argv.index('--save') + 1], dpi=80)
else:
    plt.show()
