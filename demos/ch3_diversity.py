"""Chapter 3 demo: combining the branches of a receiver in Rayleigh fading.
Choose selection, equal-gain or maximal-ratio combining, the number of branches and the correlation between branches.
Top: the SNR of every branch (faint) and of the combiner output (bold) for a walking user. Bottom: outage against threshold, from 100 000 simulated samples.
The window also prints the BPSK bit error rate at the chosen average SNR.
Run: python3 demos/ch3_diversity.py   (needs numpy, scipy and matplotlib)
Headless check: MPLBACKEND=Agg python3 demos/ch3_diversity.py --save div.png"""
import sys
import numpy as np
import matplotlib.pyplot as plt
from matplotlib.widgets import Slider, RadioButtons
from scipy.special import erfc

Q = lambda x: 0.5 * erfc(x / np.sqrt(2))
rng = np.random.default_rng(7)
T, FD, AVG = 4.0, 3.0, 20.0                                  # trace length (s), Doppler (Hz), average SNR per branch (dB)
t = np.linspace(0, T, 1200)


def clarke(n_paths=32):
    """Complex Rayleigh gain over time (unit average power): a sum of plane waves."""
    ang = 2 * np.pi * (np.arange(n_paths) + rng.random(n_paths)) / n_paths
    ph = 2 * np.pi * rng.random(n_paths)
    return np.exp(1j * (2 * np.pi * FD * np.cos(ang)[:, None] * t[None, :] + ph[:, None])).sum(0) / np.sqrt(n_paths)


base = [clarke() for _ in range(5)]                          # base[0] is the part shared by all branches


def branches(n, rho):
    """n branch gains with correlation rho (0 independent, 1 identical)."""
    return np.array([np.sqrt(rho) * base[0] + np.sqrt(1 - rho) * base[i + 1] for i in range(n)])


def combine(h, kind):
    """Output SNR (linear, relative to one branch average) of the three combiners. h has shape (branches, samples)."""
    p = np.abs(h) ** 2
    if kind == 'SC':
        return p.max(0)
    if kind == 'EGC':
        return np.abs(h).sum(0) ** 2 / h.shape[0]
    return p.sum(0)


fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(11, 8))
plt.subplots_adjust(left=0.25, bottom=0.25, hspace=0.4)
state = {'kind': 'MRC'}


def draw(_=None):
    n, rho = int(s_n.val), s_rho.val
    h = branches(n, rho)
    out = combine(h, state['kind'])
    ax1.clear(); ax2.clear()
    for hi in h:
        ax1.plot(t, AVG + 10 * np.log10(np.abs(hi) ** 2 + 1e-9), color='C0', alpha=0.3, lw=1.2)
    ax1.plot(t, AVG + 10 * np.log10(out + 1e-9), color='C3', lw=2.5)
    ax1.axhline(10, color='gray', ls='--')
    ax1.set_ylim(-5, 35); ax1.set_xlabel('time (s)'); ax1.set_ylabel('SNR per bit (dB)')
    # outage and BER from many independent samples with the same correlation
    m = 100000
    g0 = (rng.normal(size=m) + 1j * rng.normal(size=m)) / np.sqrt(2)
    hs = np.array([np.sqrt(rho) * g0 + np.sqrt(1 - rho) * (rng.normal(size=m) + 1j * rng.normal(size=m)) / np.sqrt(2) for _ in range(n)])
    so = combine(hs, state['kind'])
    ber = np.mean(Q(np.sqrt(2 * 10 ** (AVG / 10) * so)))
    thr = np.linspace(-30, 0, 120)
    ax2.semilogy(thr, [np.mean(so < 10 ** (v / 10)) + 1e-12 for v in thr], color='C3', lw=3)
    one = [np.mean(np.abs(hs[0]) ** 2 < 10 ** (v / 10)) + 1e-12 for v in thr]
    ax2.semilogy(thr, one, color='C0', ls='--', lw=2, label='one branch')
    ax2.set_ylim(1e-5, 1); ax2.set_xlabel('threshold below the average SNR (dB)'); ax2.set_ylabel('outage probability')
    ax2.grid(alpha=0.3, which='both'); ax2.legend(loc='lower right')
    ax1.set_title(f'{state["kind"]}, {n} branch(es), correlation {rho:.2f}:  average BPSK BER at {AVG:.0f} dB per branch = {ber:.1e}')
    fig.canvas.draw_idle()


s_n = Slider(plt.axes([0.3, 0.12, 0.6, 0.03]), 'branches', 1, 4, valinit=2, valstep=1)
s_rho = Slider(plt.axes([0.3, 0.06, 0.6, 0.03]), 'correlation', 0, 1, valinit=0, valstep=0.05)
r_kind = RadioButtons(plt.axes([0.03, 0.4, 0.15, 0.18]), ('SC', 'EGC', 'MRC'), active=2)
r_kind.on_clicked(lambda v: (state.update(kind=v), draw()))
s_n.on_changed(draw); s_rho.on_changed(draw)
draw()
if '--save' in sys.argv:
    fig.savefig(sys.argv[sys.argv.index('--save') + 1], dpi=80)
else:
    plt.show()
