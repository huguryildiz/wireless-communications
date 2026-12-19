"""Chapter 1 demo: received power against distance with sliders for n, frequency and transmit power.
Run: python3 demos/ch1_pathloss.py   (needs numpy and matplotlib)"""
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider

C = 3e8                                                      # speed of light (m/s)
D0 = 100.0                                                   # reference distance (m), free space up to here
SENS = -95.0                                                 # receiver sensitivity (dBm)
GAINS = 10.0                                                 # Gt + Gr (dB)


def received(d, n, f_mhz, pt):
    """Received power (dBm): free-space loss to D0, then 10 n dB per decade."""
    lam = C / (f_mhz * 1e6)                                  # wavelength (m)
    l0 = 20 * np.log10(4 * np.pi * D0 / lam)                 # free-space loss at D0 (dB)
    return pt + GAINS - (l0 + 10 * n * np.log10(d / D0))


def radius(n, f_mhz, pt):
    """Distance (m) where the received power meets the sensitivity."""
    lam = C / (f_mhz * 1e6)
    l0 = 20 * np.log10(4 * np.pi * D0 / lam)
    return D0 * 10 ** ((pt + GAINS - SENS - l0) / (10 * n))


d = np.logspace(2, 4.5, 400)                                 # 100 m to about 30 km
fig, ax = plt.subplots(figsize=(10, 6))
plt.subplots_adjust(bottom=0.32)                             # room for the sliders
line, = ax.semilogx(d, received(d, 3.5, 900, 30), lw=3)
ax.axhline(SENS, color='C3', ls='--', label=f'sensitivity {SENS:.0f} dBm')
mark = ax.axvline(radius(3.5, 900, 30), color='C3', lw=1)
ax.set_xlabel('distance (m)'); ax.set_ylabel('received power (dBm)')
ax.set_ylim(-150, -20); ax.grid(True, which='both', alpha=0.3); ax.legend(loc='upper right')
title = ax.set_title('')

# sliders: exponent, carrier frequency, transmit power
s_n = Slider(plt.axes([0.15, 0.18, 0.7, 0.03]), 'exponent n', 2.0, 5.0, valinit=3.5)
s_f = Slider(plt.axes([0.15, 0.12, 0.7, 0.03]), 'frequency (MHz)', 700, 6000, valinit=900)
s_p = Slider(plt.axes([0.15, 0.06, 0.7, 0.03]), 'Pt (dBm)', 10, 46, valinit=30)


def update(_=None):
    """Redraw the curve and the range marker."""
    n, f, p = s_n.val, s_f.val, s_p.val
    r = radius(n, f, p)
    dd = np.logspace(2, np.log10(max(3e4, 2 * r)), 400)     # widen the axis so the crossing stays visible
    line.set_data(dd, received(dd, n, f, p))
    ax.set_xlim(dd[0], dd[-1])
    mark.set_xdata([r, r])
    title.set_text(f'coverage radius ≈ {r/1000:.2f} km')
    fig.canvas.draw_idle()


for s in (s_n, s_f, s_p):
    s.on_changed(update)
update()
plt.show()
