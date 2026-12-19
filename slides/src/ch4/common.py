"""Helpers shared by the Chapter 4 sections: text bits, a table, and shared plot helpers."""
import math, random
import numpy as np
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


def ber_axes(x, y, w, h, xr=(0, 30), lo=-6, xstep=10, xlabel='SNR per symbol (dB)', xname='dB', **k):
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


def curve_xy(p, xs, bers, color=BLUE, width=4.5, dash=None):
    """BER curve from lists of SNR (dB) and BER on a log-BER plot; the curve stops where it leaves the plot."""
    pts = []
    for x, b in zip(xs, bers):
        y = math.log10(max(b, 1e-300))
        pts.append((x, max(y, p.yr[0])))
        if y < p.yr[0]: break
    p.path(pts, color=color, width=width, dash=dash)


# ---------------------------------------------------------------- eye diagrams
OSF = 16                                                          # samples per symbol in the eye plots


def rc_pulse(t, beta=0.5):
    """Raised-cosine pulse, t in symbol times (zero at every other symbol instant)."""
    t = np.asarray(t, float)
    with np.errstate(all='ignore'):
        v = np.sinc(t) * np.cos(math.pi * beta * t) / (1 - (2 * beta * t) ** 2)
    sing = np.isclose(np.abs(2 * beta * t), 1.0)
    v[sing] = math.pi / 4 * np.sinc(1 / (2 * beta))
    return v


def eye_data(c, n=160, seed=4, os=OSF, span=6):
    """Eye traces of a link whose symbol-spaced combined response is c; returns (list of traces, sampling-instant levels).
    Each trace covers two symbol times centred on a sampling instant."""
    r = np.random.default_rng(seed)
    a = r.choice([-1.0, 1.0], n + 20)
    y = np.convolve(a, c)                                        # value at each symbol instant
    d = int(np.argmax(np.abs(c)))
    tt = np.arange(-span * os, span * os + 1) / os
    p = rc_pulse(tt)
    up = np.zeros(len(y) * os + len(p)); 
    for j, yj in enumerate(y):
        up[j * os: j * os + len(p)] += yj * p
    off = span * os                                              # index of symbol instant j is j*os + off
    traces = []
    for j in range(12, n + 6):
        k = j + d
        lo = k * os + off - os
        traces.append(up[lo: lo + 2 * os + 1] / abs(c[d]))
    return traces


def eye_svg(c, x, y, w, h, color=BLUE, vmax=2.0, title='', n=140, level_lines=True):
    """Draw an eye diagram of the response c in a box (x, y, w, h); amplitude normalised to the main tap."""
    tr = eye_data(c, n=n)
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    s += f'<line x1="{x}" x2="{x+w}" y1="{y+h/2}" y2="{y+h/2}" stroke="#E1E4EE" stroke-width="2"/>'
    s += f'<line x1="{x+w/2}" x2="{x+w/2}" y1="{y}" y2="{y+h}" stroke="{GREY}" stroke-width="2" stroke-dasharray="8 6"/>'
    for t in tr:
        pts = ' '.join(f'{x + w * i / (len(t) - 1):.1f},{y + h / 2 - np.clip(v, -vmax, vmax) / vmax * h / 2:.1f}' for i, v in enumerate(t))
        s += f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="2" stroke-opacity="0.35" stroke-linejoin="round"/>'
    return s


def eye_opening(c):
    """Worst-case eye height at the sampling instant, relative to the main tap (negative: closed)."""
    d = int(np.argmax(np.abs(c)))
    return float((abs(c[d]) - (np.sum(np.abs(c)) - abs(c[d]))) / abs(c[d]))


def ofdm_points(ncp, taps, n=64, nsym=40, seed=3, noise=0.01):
    """Equalised QPSK points of an OFDM link: prefix of ncp samples, channel taps (sample-spaced), ideal one-tap equalizer."""
    r = np.random.default_rng(seed)
    x = (r.choice([-1, 1], (nsym, n)) + 1j * r.choice([-1, 1], (nsym, n))) / math.sqrt(2)
    tx = []
    for row in x:
        u = np.fft.ifft(row) * math.sqrt(n)
        tx.append(np.concatenate([u[n - ncp:], u]) if ncp else u)
    tx = np.concatenate(tx)
    h = np.zeros(len(taps), complex); h[:] = taps
    rx = np.convolve(tx, h)[:len(tx)] + noise * (r.normal(size=len(tx)) + 1j * r.normal(size=len(tx)))
    Hk = np.fft.fft(h, n)
    L = n + ncp
    pts = []
    for k in range(2, nsym):                                     # skip the first symbols (start-up)
        w = rx[k * L + ncp: k * L + ncp + n]
        pts.append(np.fft.fft(w) / math.sqrt(n) / Hk)
    return np.concatenate(pts)
