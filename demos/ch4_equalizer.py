"""Chapter 4 demo: zero-forcing and MMSE equalizers on a channel with two echoes.
The channel is three symbol-spaced taps [0.5 e, 1, 0.4 e] (e = echo strength, scaled to unit energy). A deeper notch needs a bigger e.
Left: gain in dB of the channel and of the two 31-tap equalizers. Right: BPSK bit error rate against SNR for no equalizer, ZF, MMSE and a link without ISI.
The marker shows the SNR chosen with the slider; the title prints the three BERs at that SNR.
Run: python3 demos/ch4_equalizer.py   (needs numpy, scipy and matplotlib)
Headless check: MPLBACKEND=Agg python3 demos/ch4_equalizer.py --save eq.png"""
import sys
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider
from scipy.special import erfc

Q = lambda x: 0.5 * erfc(x / np.sqrt(2))
L = 31                                                       # equalizer taps
W = np.linspace(0, np.pi, 801)
SNRS = np.arange(0, 36, 1.0)


def design(h, snr):
    """31-tap equalizer for channel h: snr = None gives zero-forcing, else MMSE at that linear SNR (Es/N0, BPSK)."""
    M = len(h); Hm = np.zeros((L, L + M - 1))
    for i in range(L): Hm[i, i:i + M] = h
    D = (L + M - 1) // 2
    e = np.zeros(L + M - 1); e[D] = 1
    s2 = 0 if snr is None else 1 / (2 * snr)
    return np.linalg.solve(Hm @ Hm.T + (s2 + 1e-12) * np.eye(L), Hm @ e), D


def ber(h, g, D, snr, n=40000):
    """BPSK BER: exact over the noise, Monte Carlo over the symbol pattern that causes the ISI."""
    c = np.convolve(g, h)
    a = np.random.default_rng(1).choice([-1.0, 1.0], size=(n, len(c)))
    m = np.ones(len(c), bool); m[D] = False
    return float(np.mean(Q((c[D] + a[:, m] @ c[m]) / np.sqrt(np.dot(g, g) / (2 * snr)))))


def gain_db(taps):
    return 20 * np.log10(np.abs(sum(t * np.exp(-1j * W * k) for k, t in enumerate(taps))) + 1e-12)


fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(13, 6))
plt.subplots_adjust(left=0.07, right=0.97, bottom=0.25, top=0.88, wspace=0.25)


def draw(_=None):
    e, snr_db = s_e.val, s_snr.val
    h = np.array([0.5 * e, 1.0, 0.4 * e]); h = h / np.linalg.norm(h)
    ax1.clear(); ax2.clear()
    ax1.plot(W, gain_db(h), color='C0', lw=2.5, label='channel')
    gz, Dz = design(h, None)
    gm, Dm = design(h, 10 ** (snr_db / 10))
    ax1.plot(W, gain_db(gz), color='C1', lw=2.5, label='zero-forcing')
    ax1.plot(W, gain_db(gm), color='C2', lw=2.5, label='MMSE at the chosen SNR')
    ax1.set_xlabel('frequency (rad per sample)'); ax1.set_ylabel('gain (dB)'); ax1.set_xlim(0, np.pi); ax1.grid(alpha=0.3); ax1.legend(loc='lower left')
    notch = gain_db(h).min() - gain_db(h).max()
    ax1.set_title(f'notch {notch:.1f} dB below the peak')
    curves = {'none': [], 'ZF': [], 'MMSE': [], 'no ISI': []}
    for sdb in SNRS:
        l = 10 ** (sdb / 10)
        d = int(np.argmax(np.abs(h)))
        a = np.random.default_rng(1).choice([-1.0, 1.0], size=(40000, len(h))); m = np.ones(len(h), bool); m[d] = False
        curves['none'].append(np.mean(Q((h[d] + a[:, m] @ h[m]) / np.sqrt(1 / (2 * l)))))
        curves['ZF'].append(ber(h, gz, Dz, l))
        g_, D_ = design(h, l); curves['MMSE'].append(ber(h, g_, D_, l))
        curves['no ISI'].append(float(Q(np.sqrt(2 * l))))
    for (k, v), col, ls in zip(curves.items(), ('C3', 'C1', 'C2', 'gray'), ('-', '-', '-', '--')):
        ax2.semilogy(SNRS, np.maximum(v, 1e-12), color=col, ls=ls, lw=2.5, label=k)
    ax2.axvline(snr_db, color='k', ls=':')
    ax2.set_ylim(1e-6, 1); ax2.set_xlabel('SNR per symbol (dB)'); ax2.set_ylabel('bit error rate'); ax2.grid(alpha=0.3, which='both'); ax2.legend(loc='lower left')
    i = int(round(snr_db))
    ax2.set_title(f'at {snr_db:.0f} dB: none {curves["none"][i]:.1e}, ZF {curves["ZF"][i]:.1e}, MMSE {curves["MMSE"][i]:.1e}')
    fig.canvas.draw_idle()


s_e = Slider(plt.axes([0.25, 0.12, 0.6, 0.03]), 'echo strength e', 0.2, 1.0, valinit=1.0, valstep=0.05)
s_snr = Slider(plt.axes([0.25, 0.06, 0.6, 0.03]), 'SNR (dB)', 0, 35, valinit=20, valstep=1)
s_e.on_changed(draw); s_snr.on_changed(draw)
draw()
if '--save' in sys.argv:
    fig.savefig(sys.argv[sys.argv.index('--save') + 1], dpi=80)
else:
    plt.show()
