"""Helpers shared by the Chapter 3 sections: text bits, a table, and the fading simulator behind the plots."""
import math, random
from lib import *
import values as V

LIGHT, PINK = '#EEF2FA', '#FBE6E9'


def li(t):
    """Bullet line that appears on click."""
    return f'<p class="li f"><span class="sq">■</span><span>{t}</span></p>'


def f1(x):
    """One decimal, with a true minus sign."""
    return f'{x:.1f}'.replace('-', '−')


def ticks(lo, hi, step):
    return [(v, f'{v}'.replace('-', '−')) for v in range(lo, hi + 1, step)]


def table(rows, head, widths, size=30, hl=(), colors=None):
    """Plain HTML table; rows are lists of cell strings; hl marks highlighted rows; colors maps a cell text to a colour."""
    th = ''.join(f'<th style="text-align:left;padding:8px 18px;border-bottom:2.5px solid {NAVY};width:{w}px">{h}</th>' for h, w in zip(head, widths))
    tr = ''
    for i, r in enumerate(rows):
        bg = f'background:{LIGHT};' if i in hl else ''
        cells = ''
        for c in r:
            col = f'color:{colors[c]};font-weight:700;' if colors and c in colors else ''
            cells += f'<td style="padding:8px 18px;border-bottom:1px solid #D5D9E6;{bg}{col}">{c}</td>'
        tr += f'<tr>{cells}</tr>'
    return f'<table style="border-collapse:collapse;font-size:{size}px;color:{INK}"><tr>{th}</tr>{tr}</table>'


# ---------------------------------------------------------------- fading simulator
class Channel:
    """Sum of N plane waves with fixed random angles and phases (Clarke model); unit average power.
    k is the linear Rician factor: a fixed strong path is added and the scattered part scaled down."""
    def __init__(self, n=24, seed=3, k=0.0):
        r = random.Random(seed)
        self.cos = [math.cos(2 * math.pi * (i + r.random()) / n) for i in range(n)]       # cosine of each arrival angle
        self.ph = [2 * math.pi * r.random() for _ in range(n)]
        self.k, self.n = k, n
        self.los_ph = 2 * math.pi * r.random()

    def h(self, x, cosines=None):
        """Complex gain at x, the distance travelled in wavelengths."""
        re = im = 0.0
        for c, p in zip(self.cos, self.ph):
            a = 2 * math.pi * c * x + p
            re += math.cos(a); im += math.sin(a)
        s = 1 / math.sqrt(self.n * (self.k + 1))
        re, im = re * s, im * s
        if self.k:
            a0 = math.sqrt(self.k / (self.k + 1))
            re += a0 * math.cos(2 * math.pi * x + self.los_ph); im += a0 * math.sin(2 * math.pi * x + self.los_ph)
        return re, im

    def db(self, x):
        re, im = self.h(x)
        return 10 * math.log10(re * re + im * im + 1e-12)

    def trace(self, fd, t0=0.0, t1=1.0, n=500):
        """(time, power in dB) for a receiver whose Doppler shift is fd Hz: x = fd * t wavelengths."""
        return [(t0 + (t1 - t0) * i / n, self.db(fd * (t0 + (t1 - t0) * i / n))) for i in range(n + 1)]


def path_xy(p, pts, color=BLUE, width=3.5, clipy=None, dash=None):
    """Polyline of data points on a Plot, with the y values clipped to the plot box."""
    p.path(pts, color=color, width=width, dash=dash)


def bars(p, edges, heights, color='#9FB6E3', stroke='#FFFFFF'):
    """Histogram rectangles on a Plot; edges has one more entry than heights."""
    for a, b, h in zip(edges, edges[1:], heights):
        if h <= 0: continue
        x0, x1, y0, y1 = p.X(a), p.X(b), p.Y(0), p.Y(h)
        p.raw(f'<rect x="{x0:.1f}" y="{y1:.1f}" width="{x1-x0:.1f}" height="{y0-y1:.1f}" fill="{color}" stroke="{stroke}" stroke-width="1.5"/>')


def hist(samples, lo, hi, nb):
    """Density histogram on [lo, hi]; returns edges and heights."""
    w = (hi - lo) / nb
    cnt = [0] * nb
    for s in samples:
        if lo <= s < hi: cnt[int((s - lo) / w)] += 1
    n = len(samples)
    return [lo + i * w for i in range(nb + 1)], [c / (n * w) for c in cnt]


# ---------------------------------------------------------------- BER plots (log axis: y is log10 of the BER)
SUP = {'-1': '10⁻¹', '-2': '10⁻²', '-3': '10⁻³', '-4': '10⁻⁴', '-5': '10⁻⁵', '-6': '10⁻⁶', '0': '1'}


def ber_axes(x, y, w, h, xr=(0, 30), lo=-6, xstep=10, xlabel='SNR per bit (dB)', xname='dB', **k):
    """Plot with SNR in dB on x and log10(BER) on y, labelled 10^-n."""
    yt = [(v, SUP[str(v)]) for v in range(lo, 0 + 1) if str(v) in SUP]
    xt = [(v, str(v)) for v in range(int(xr[0]), int(xr[1]) + 1, xstep)]
    p = Plot(x, y, w, h, xr, (lo, 0), xname=xname, yname='BER', xt=xt, yt=yt, xaxis_at=lo, grid=True, **k)
    p.parts.append(lab(x + w / 2, y + h + 76, xlabel, 26, color=INK, weight=600))
    return p


def ber_path(p, fn, xr, color=BLUE, width=4.5, dash=None, n=300):
    """Draw a BER curve; fn takes the SNR per bit (linear)."""
    pts = []
    for i in range(n + 1):
        d = xr[0] + (xr[1] - xr[0]) * i / n
        b = fn(V.lin(d))
        pts.append((d, math.log10(max(b, 1e-300))))
        if pts[-1][1] < p.yr[0] - 0.02: break                      # stop where the curve leaves the plot
    p.path(pts, color=color, width=width, dash=dash)


def readoff(p, snr, ber, color=RED, label=None, size=24, dx=10, dy=-14, anchor='start'):
    """Dashed read-off lines from a point on a BER plot to both axes, with a dot and a label."""
    yv = math.log10(ber)
    p.hline(yv, color=color, dash='7 6', width=2, x0=p.xr[0], x1=snr)
    p.vline(snr, color=color, dash='7 6', width=2, y0=p.yr[0], y1=yv)
    p.dot(snr, yv, color, 8)
    if label: p.text(snr, yv, label, size, anchor, color, dx=dx, dy=dy, weight=700)
