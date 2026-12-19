"""Chapter 6 demo: frequency reuse and SIR.
A hexagonal map is coloured by the channel group of each cell for the chosen cluster size N. The bar shows the SIR at the cell edge
with six equal interferers: S/I = (D/R)^n / 6, D/R = sqrt(3N). Compare it with 18 dB (analogue FM) and 9 dB (GSM).
Run: python3 demos/ch6_reuse.py   (needs numpy and matplotlib)
Headless check: MPLBACKEND=Agg python3 demos/ch6_reuse.py --save reuse.png"""
import sys, math
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.patches import RegularPolygon
from matplotlib.widgets import Slider

ALLOWED = [1, 3, 4, 7, 9, 12, 13, 16, 19, 21]
IJ = {1: (1, 0), 3: (1, 1), 4: (2, 0), 7: (2, 1), 9: (3, 0), 12: (2, 2), 13: (3, 1), 16: (4, 0), 19: (3, 2), 21: (4, 1)}
COL = plt.cm.tab20(np.linspace(0, 1, 20))


def sir_db(N, n): return 10 * math.log10(math.sqrt(3 * N) ** n / 6)       # six equal first-tier interferers


def group(q, r, i, j):
    """Channel group of cell (q, r) in the reuse pattern (i, j); equal keys mean equal channels."""
    N = i * i + i * j + j * j
    v1, v2 = (i, j), (-j, i + j)
    return ((q * v2[1] - r * v2[0]) % N, (v1[0] * r - v1[1] * q) % N)


fig, (ax, ax2) = plt.subplots(1, 2, figsize=(13, 6.4), gridspec_kw={'width_ratios': [2.2, 1]})
plt.subplots_adjust(left=0.04, right=0.96, bottom=0.25, top=0.9, wspace=0.12)


def draw(_=None):
    N = ALLOWED[int(s_n.val)]; n = s_e.val
    i, j = IJ[N]
    ax.clear(); ax2.clear()
    keys = {}
    for r in range(-7, 8):
        for q in range(-8, 9):
            x, y = math.sqrt(3) * (q + r / 2), 1.5 * r
            if abs(x) > 8.2 or abs(y) > 5.8: continue
            k = group(q, r, i, j)
            keys.setdefault(k, len(keys))
            c = COL[keys[k] % 20]
            ax.add_patch(RegularPolygon((x, y), 6, radius=1.0, orientation=0, facecolor=c, edgecolor='white', lw=2))
            if (q, r) == (0, 0): ax.add_patch(RegularPolygon((x, y), 6, radius=0.95, orientation=0, fill=False, edgecolor='k', lw=3))
    ax.set_xlim(-8.6, 8.6); ax.set_ylim(-6.2, 6.2); ax.set_aspect('equal'); ax.axis('off')
    ax.set_title(f'cluster N = {N}  (i = {i}, j = {j}); {N} channel groups; D/R = {math.sqrt(3 * N):.2f}')
    v = sir_db(N, n)
    ax2.bar([0], [v], color='C3' if v < 18 else 'C2', width=0.5)
    ax2.axhline(18, color='C3', ls='--'); ax2.text(0.45, 18.4, '18 dB analogue FM', ha='right', color='C3')
    ax2.axhline(9, color='gray', ls='--'); ax2.text(0.45, 9.4, '9 dB GSM', ha='right', color='gray')
    ax2.set_xlim(-0.6, 0.6); ax2.set_ylim(-5, 35); ax2.set_xticks([]); ax2.set_ylabel('SIR at the cell edge (dB)'); ax2.set_title(f'n = {n:.1f}: SIR = {v:.1f} dB')
    fig.canvas.draw_idle()


s_n = Slider(plt.axes([0.25, 0.13, 0.55, 0.03]), 'cluster size (index)', 0, len(ALLOWED) - 1, valinit=3, valstep=1)
s_e = Slider(plt.axes([0.25, 0.06, 0.55, 0.03]), 'path-loss exponent n', 2.0, 5.0, valinit=4.0, valstep=0.1)
s_n.on_changed(draw); s_e.on_changed(draw)
draw()
if '--save' in sys.argv: fig.savefig(sys.argv[sys.argv.index('--save') + 1], dpi=80)
else: plt.show()
