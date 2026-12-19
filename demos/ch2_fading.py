"""Chapter 2 demo: a receiver moving through a multipath field.
Left: the path arrows and their sum. Right: received power against time, with the present moment marked.
Sliders: time, speed and carrier frequency. Run: python3 demos/ch2_fading.py   (needs numpy and matplotlib)
Headless check: MPLBACKEND=Agg python3 demos/ch2_fading.py --save fading.png"""
import sys
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider

C = 3e8
rng = np.random.default_rng(3)
N = 12                                                       # number of paths
cosines = np.cos(2 * np.pi * rng.random(N))                  # how fast each path turns with distance
phase0 = 2 * np.pi * rng.random(N)
amp = np.ones(N) / np.sqrt(N)                                # equal paths, unit average power

fig = plt.figure(figsize=(12, 6))
ax_ph = fig.add_axes([0.05, 0.28, 0.32, 0.62])
ax_tr = fig.add_axes([0.45, 0.28, 0.50, 0.62])
plt.subplots_adjust(bottom=0.25)


def draw(t, speed_kmh, fc_ghz):
    """Redraw both panels for time t (s), speed (km/h) and carrier (GHz)."""
    fd = speed_kmh / 3.6 * fc_ghz * 1e9 / C                  # maximum Doppler shift (Hz)
    x = fd * t                                               # distance travelled, in wavelengths
    arrows = amp * np.exp(1j * (2 * np.pi * cosines * x + phase0))
    tips = np.concatenate([[0], np.cumsum(arrows)])
    ax_ph.clear()
    ax_ph.plot(tips.real, tips.imag, '-o', ms=3, color='C0')   # path arrows, tip to tail
    ax_ph.plot([0, tips[-1].real], [0, tips[-1].imag], color='C3', lw=3)   # their sum
    ax_ph.set_aspect('equal'); ax_ph.set_xlim(-1.5, 1.5); ax_ph.set_ylim(-1.5, 1.5); ax_ph.grid(alpha=0.3)
    ax_ph.set_title(f'sum of {N} arrows: power {10*np.log10(abs(tips[-1])**2 + 1e-12):.1f} dB')
    tt = np.linspace(0, 1, 800)
    h = (amp[None, :] * np.exp(1j * (2 * np.pi * np.outer(fd * tt, cosines) + phase0[None, :]))).sum(axis=1)
    p_db = 10 * np.log10(np.abs(h) ** 2 + 1e-12)
    ax_tr.clear()
    ax_tr.plot(tt, p_db, color='C0'); ax_tr.axhline(0, color='grey', ls='--')   # trace and average power
    ax_tr.plot([t], [10 * np.log10(abs(tips[-1]) ** 2 + 1e-12)], 'o', color='C3', ms=9)
    ax_tr.set_ylim(-35, 12); ax_tr.set_xlim(0, 1); ax_tr.set_xlabel('time (s)'); ax_tr.set_ylabel('power (dB)')
    ax_tr.set_title(f'f_D = {fd:.0f} Hz,  coherence time about {1000/max(fd, 1e-9):.0f} ms')
    fig.canvas.draw_idle()


s_t = Slider(fig.add_axes([0.15, 0.14, 0.7, 0.03]), 'time (s)', 0, 1, valinit=0.3)
s_v = Slider(fig.add_axes([0.15, 0.09, 0.7, 0.03]), 'speed (km/h)', 1, 300, valinit=50)
s_f = Slider(fig.add_axes([0.15, 0.04, 0.7, 0.03]), 'carrier (GHz)', 0.7, 6, valinit=0.9)
for s in (s_t, s_v, s_f):
    s.on_changed(lambda _: draw(s_t.val, s_v.val, s_f.val))
draw(0.3, 50, 0.9)
if '--save' in sys.argv:
    fig.savefig(sys.argv[sys.argv.index('--save') + 1], dpi=80)
else:
    plt.show()
