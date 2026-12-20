"""Chapter 3 demo: bit error rate against SNR per bit, in AWGN and in Rayleigh fading.
Choose the modulation and the channel, then move the SNR slider. The marker shows the BER at that average SNR and the outage for a 10 dB threshold.
Run: python3 demos/ch3_ber.py   (needs numpy, scipy and matplotlib)
Headless check: MPLBACKEND=Agg python3 demos/ch3_ber.py --save ber.png"""
import sys
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider, RadioButtons
from scipy.special import erfc

Q = lambda x: 0.5 * erfc(x / np.sqrt(2))
db = np.linspace(0, 40, 400)
g = 10 ** (db / 10)                                          # SNR per bit, linear


def awgn(mod, g):
    """BER in AWGN: QPSK equals BPSK per bit; 16-QAM with Gray labels."""
    if mod == 'QPSK':
        return Q(np.sqrt(2 * g))
    a = np.sqrt(0.8 * g)
    return 0.75 * Q(a) + 0.5 * Q(3 * a) - 0.25 * Q(5 * a)


def rayleigh(mod, g):
    """Average BER in slow flat Rayleigh fading: AWGN BER averaged over the exponential SNR density."""
    x = np.logspace(-8, 2, 6000)
    w = np.exp(-x) * x
    return np.array([np.trapezoid(awgn(mod, gi * x) * w, np.log(x)) for gi in np.atleast_1d(g)])


curves = {(m, c): (awgn(m, g) if c == 'AWGN' else rayleigh(m, g)) for m in ('QPSK', '16-QAM') for c in ('AWGN', 'Rayleigh')}
fig, ax = plt.subplots(figsize=(11, 7))
plt.subplots_adjust(left=0.25, bottom=0.2)
state = {'mod': 'QPSK', 'ch': 'Rayleigh'}


def draw(snr):
    ax.clear()
    for (m, c), y in curves.items():
        on = (m == state['mod'] and c == state['ch'])
        ax.semilogy(db, np.maximum(y, 1e-12), lw=4 if on else 1.5, alpha=1 if on else 0.35, color='C3' if c == 'Rayleigh' else 'C0', ls='-' if m == 'QPSK' else '--')
    y = curves[(state['mod'], state['ch'])]
    ber = np.interp(snr, db, y)
    ax.plot([snr], [max(ber, 1e-12)], 'ko', ms=10)
    outage = 1 - np.exp(-10 ** ((10 - snr) / 10))                                   # threshold 10 dB, Rayleigh: P(γ < γ_th) = 1 − e^(−γ_th/γ̄)
    ax.set_title(f'{state["mod"]}, {state["ch"]}: average SNR {snr:.0f} dB → BER {ber:.1e};  Rayleigh outage for a 10 dB threshold {outage*100:.2f} %')
    ax.set_xlabel('average SNR per bit (dB)'); ax.set_ylabel('bit error rate')
    ax.set_xlim(0, 40); ax.set_ylim(1e-6, 1); ax.grid(alpha=0.3, which='both')
    fig.canvas.draw_idle()


s_snr = Slider(plt.axes([0.3, 0.08, 0.6, 0.03]), 'average SNR (dB)', 0, 40, valinit=20, valstep=1)
r_mod = RadioButtons(plt.axes([0.03, 0.55, 0.15, 0.15]), ('QPSK', '16-QAM'))
r_ch = RadioButtons(plt.axes([0.03, 0.30, 0.15, 0.15]), ('AWGN', 'Rayleigh'), active=1)
r_mod.on_clicked(lambda v: (state.update(mod=v), draw(s_snr.val)))
r_ch.on_clicked(lambda v: (state.update(ch=v), draw(s_snr.val)))
s_snr.on_changed(draw)
draw(20)
if '--save' in sys.argv:
    fig.savefig(sys.argv[sys.argv.index('--save') + 1], dpi=80)
else:
    plt.show()
