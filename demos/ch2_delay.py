"""Chapter 2 demo: a two-path channel seen in frequency.
Sliders: echo delay, echo strength and signal bandwidth. The plot shows the channel gain against frequency with the signal band shaded.
Run: python3 demos/ch2_delay.py   (needs numpy and matplotlib)
Headless check: MPLBACKEND=Agg python3 demos/ch2_delay.py --save delay.png"""
import sys
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider

f = np.linspace(0, 10, 1000)                                 # frequency axis in MHz
fig, ax = plt.subplots(figsize=(11, 6))
plt.subplots_adjust(bottom=0.28)


def draw(tau_us, a, bw):
    """Gain of 1 + a exp(-j 2 pi f tau) in dB, with the signal band around 5 MHz shaded."""
    ax.clear()
    h = 1 + a * np.exp(-2j * np.pi * f * tau_us)             # f in MHz and tau in microseconds: the product is in cycles
    ax.plot(f, 20 * np.log10(np.abs(h) + 1e-6), lw=3)
    ax.axvspan(5 - bw / 2, 5 + bw / 2, color='C1', alpha=0.25)
    sigma = tau_us * a / (1 + a * a)                         # RMS delay spread of the two-path profile (microseconds)
    bc = 1 / sigma if sigma > 0 else np.inf                  # coherence bandwidth, about 1 / sigma (MHz)
    ratio = bw / bc
    verdict = 'flat' if ratio <= 0.2 else 'selective' if ratio >= 5 else 'borderline'
    ax.set_title(f'delay spread {sigma:.2f} µs, coherence bandwidth about {bc:.1f} MHz, signal {bw:.1f} MHz → {verdict}')
    ax.set_xlabel('frequency (MHz)'); ax.set_ylabel('channel gain (dB)')
    ax.set_xlim(0, 10); ax.set_ylim(-30, 8); ax.grid(alpha=0.3)
    fig.canvas.draw_idle()


s_d = Slider(plt.axes([0.15, 0.15, 0.7, 0.03]), 'echo delay (µs)', 0.05, 3, valinit=0.7)
s_a = Slider(plt.axes([0.15, 0.10, 0.7, 0.03]), 'echo strength', 0, 0.95, valinit=0.7)
s_b = Slider(plt.axes([0.15, 0.05, 0.7, 0.03]), 'signal bandwidth (MHz)', 0.1, 10, valinit=2)
for s in (s_d, s_a, s_b):
    s.on_changed(lambda _: draw(s_d.val, s_a.val, s_b.val))
draw(0.7, 0.7, 2)
if '--save' in sys.argv:
    fig.savefig(sys.argv[sys.argv.index('--save') + 1], dpi=80)
else:
    plt.show()
