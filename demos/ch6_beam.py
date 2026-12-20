"""Chapter 6 demo: beamforming with an antenna line.
N antennas in a line, half a wavelength apart, all sending the same signal with a phase shift that grows from element to element.
The polar plot shows the amplitude pattern. Slide the number of antennas and the steering angle: more antennas make a narrower
beam; the beam points where the phases say and gets wider when steered away from the broadside direction.
Run: python3 demos/ch6_beam.py   (needs numpy and matplotlib)
Headless check: MPLBACKEND=Agg python3 demos/ch6_beam.py --save beam.png"""
import sys
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider


def pattern(N, theta_deg, steer_deg):
    """Power pattern (peak 1) of N elements at half-wavelength spacing steered to steer_deg from broadside."""
    th = np.radians(theta_deg); ps = np.pi * (np.sin(th) - np.sin(np.radians(steer_deg)))
    k = np.arange(N)[:, None]
    af = np.abs(np.exp(1j * k * ps[None, :]).sum(axis=0)) / N
    return af ** 2


def half_power_width(p):
    """Span between the first half-power angles either side of the main peak; None if the lobe reaches ±90 deg first."""
    k = int(np.argmax(p)); lo = k; hi = k
    while lo > 0 and p[lo] >= 0.5: lo -= 1                         # walk left until the pattern drops below one half
    while hi < len(p) - 1 and p[hi] >= 0.5: hi += 1                # walk right the same way
    if p[lo] >= 0.5 or p[hi] >= 0.5: return None                   # hit the horizon before falling to one half
    return th[hi - 1] - th[lo + 1]                                 # last angles still at or above one half


fig = plt.figure(figsize=(9, 7))
ax = fig.add_axes([0.1, 0.25, 0.8, 0.68], projection='polar')
ax.set_theta_zero_location('N'); ax.set_theta_direction(-1)
th = np.linspace(-90, 90, 1441)


def draw(_=None):
    N = int(s_n.val); st = s_s.val
    ax.clear(); ax.set_theta_zero_location('N'); ax.set_theta_direction(-1); ax.set_thetamin(-90); ax.set_thetamax(90)
    ax.plot(np.radians(th), np.sqrt(pattern(N, th, 0)), color='0.6', ls='--', label='broadside')
    p = pattern(N, th, st)
    ax.plot(np.radians(th), np.sqrt(p), color='C3', lw=3, label=f'steered to {st:.0f} deg')
    width = half_power_width(p)                                    # None when the main lobe reaches the horizon
    wtxt = 'main lobe reaches the horizon, no half-power width' if width is None else f'half-power width {width:.1f} deg'
    ax.set_title(f'{N} antennas: {wtxt}, peak gain {10 * np.log10(N):.1f} dB', pad=14)
    ax.legend(loc='lower left', bbox_to_anchor=(-0.1, -0.05))
    fig.canvas.draw_idle()


s_n = Slider(plt.axes([0.25, 0.13, 0.55, 0.03]), 'antennas N', 2, 64, valinit=8, valstep=1)
s_s = Slider(plt.axes([0.25, 0.06, 0.55, 0.03]), 'steering angle (deg)', -80, 80, valinit=25, valstep=1)
s_n.on_changed(draw); s_s.on_changed(draw)
draw()
if '--save' in sys.argv: fig.savefig(sys.argv[sys.argv.index('--save') + 1], dpi=80)
else: plt.show()
