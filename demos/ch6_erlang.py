"""Chapter 6 demo: Erlang B blocking.
Curves show the blocking probability against offered traffic (Erlangs) for several channel counts. Choose the number of channels C and
the offered traffic A: the dot gives the blocking probability. The second panel compares one pool of 3C channels with three pools of C
channels at the same total traffic (trunking efficiency).
Blocked calls cleared, Poisson arrivals, many users. Run: python3 demos/ch6_erlang.py   (needs numpy and matplotlib)
Headless check: MPLBACKEND=Agg python3 demos/ch6_erlang.py --save erlang.png"""
import sys
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider


def erlang_b(A, C):
    """Blocking probability by the standard recursion."""
    B = 1.0
    for k in range(1, int(C) + 1): B = A * B / (k + A * B)
    return B


fig, (ax, ax2) = plt.subplots(1, 2, figsize=(13, 6.2))
plt.subplots_adjust(left=0.07, right=0.97, bottom=0.25, top=0.9, wspace=0.22)
Aax = np.linspace(0.2, 60, 300)


def draw(_=None):
    C = int(s_c.val); A = s_a.val
    ax.clear(); ax2.clear()
    for c in (5, 10, 20, 30, 40, 50): ax.semilogy(Aax, [max(erlang_b(a, c), 1e-4) for a in Aax], color='0.75', lw=1.5)
    ax.semilogy(Aax, [max(erlang_b(a, C), 1e-4) for a in Aax], color='C0', lw=3, label=f'C = {C}')
    b = erlang_b(A, C)
    ax.semilogy([A], [max(b, 1e-4)], 'o', color='C3', ms=10)
    for lv in (0.01, 0.02): ax.axhline(lv, color='C3', ls=':', lw=1)
    ax.set_ylim(1e-4, 1); ax.set_xlim(0, 60); ax.set_xlabel('offered traffic A (Erlangs)'); ax.set_ylabel('blocking probability'); ax.grid(alpha=0.3, which='both'); ax.legend(loc='lower right')
    ax.set_title(f'C = {C}, A = {A:.1f} E: blocking {b * 100:.2f} %, carried {A * (1 - b):.2f} E')
    b1 = erlang_b(A, 3 * C); b3 = erlang_b(A / 3, C)
    ax2.bar([0, 1], [b1 * 100, b3 * 100], color=['C0', 'C1'])
    ax2.set_xticks([0, 1]); ax2.set_xticklabels([f'one pool of {3 * C}', f'three pools of {C}\n(A/3 each)'])
    ax2.set_ylabel('blocking probability (%)'); ax2.set_title(f'same total traffic {A:.1f} E'); ax2.grid(alpha=0.3, axis='y')
    fig.canvas.draw_idle()


s_c = Slider(plt.axes([0.25, 0.13, 0.55, 0.03]), 'channels C', 1, 50, valinit=20, valstep=1)
s_a = Slider(plt.axes([0.25, 0.06, 0.55, 0.03]), 'offered traffic A (E)', 0.5, 60, valinit=12, valstep=0.5)
s_c.on_changed(draw); s_a.on_changed(draw)
draw()
if '--save' in sys.argv: fig.savefig(sys.argv[sys.argv.index('--save') + 1], dpi=80)
else: plt.show()
