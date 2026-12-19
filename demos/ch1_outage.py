"""Chapter 1 demo: shadowing outage as the tail of a bell curve, with sliders for margin and sigma.
Run: python3 demos/ch1_outage.py   (needs numpy, scipy and matplotlib)"""
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider
from scipy.stats import norm

x = np.linspace(-40, 40, 800)                                # received power relative to the mean (dB)
fig, ax = plt.subplots(figsize=(10, 6))
plt.subplots_adjust(bottom=0.25)                             # room for the sliders
title = ax.set_title('')


def draw(margin, sigma):
    """Bell curve of shadowing in dB with the outage tail below the threshold shaded."""
    ax.clear()
    pdf = norm.pdf(x, 0, sigma)                              # Gaussian in dB
    ax.plot(x, pdf, lw=3)
    tail = x <= -margin                                      # threshold sits a margin below the mean
    ax.fill_between(x[tail], pdf[tail], color='C3', alpha=0.4)
    ax.axvline(-margin, color='C3', ls='--')
    p_out = norm.sf(margin / sigma)                          # Q(M / sigma)
    ax.set_title(f'margin {margin:.1f} dB, σ = {sigma:.1f} dB  →  outage {100*p_out:.1f} %')
    ax.set_xlabel('received power minus its mean (dB)'); ax.set_yticks([])
    ax.set_xlim(-40, 40); ax.set_ylim(0, 0.11)
    fig.canvas.draw_idle()


s_m = Slider(plt.axes([0.15, 0.12, 0.7, 0.03]), 'margin M (dB)', 0, 30, valinit=8)
s_s = Slider(plt.axes([0.15, 0.06, 0.7, 0.03]), 'σ (dB)', 4, 13, valinit=8)
for s in (s_m, s_s):
    s.on_changed(lambda _: draw(s_m.val, s_s.val))
draw(8, 8)
plt.show()
