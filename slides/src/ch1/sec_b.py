"""Chapter 1, Section 2: decibels, noise and the link budget (Week 2, first part)."""
import math
from lib import *
import values as N

EB2 = 'Decibels, noise and the link budget'
LIGHT = '#EEF2FA'


def f1(x):
    """One decimal, with a true minus sign."""
    return f'{x:.1f}'.replace('-', '−')


def table(rows, head, widths, size=30, hl=()):
    """Plain HTML table; rows are lists of cell strings; hl marks highlighted row indices."""
    th = ''.join(f'<th style="text-align:left;padding:8px 18px;border-bottom:2.5px solid {NAVY};width:{w}px">{h}</th>' for h, w in zip(head, widths))
    tr = ''
    for i, r in enumerate(rows):
        bg = f'background:{LIGHT};' if i in hl else ''
        tr += '<tr>' + ''.join(f'<td style="padding:8px 18px;border-bottom:1px solid #D5D9E6;{bg}">{c}</td>' for c in r) + '</tr>'
    return f'<table style="border-collapse:collapse;font-size:{size}px;color:{INK}"><tr>{th}</tr>{tr}</table>'


# ---------------------------------------------------------------- figures
def fig_db_ladder():
    W, H = 1600, 360
    s = ''
    # linear powers placed on a dB axis
    x0, x1 = 80, 1520
    X = lambda d: x0 + (d + 30) / 80 * (x1 - x0)                 # -30 dBm .. 50 dBm
    s += f'<line x1="{x0}" y1="200" x2="{x1}" y2="200" stroke="{INK}" stroke-width="2.5"/>' + arrowhead(x1 + 12, 200, 1, 0)
    pts = [(-30, '1 µW'), (-20, '10 µW'), (-10, '100 µW'), (0, '1 mW'), (10, '10 mW'), (20, '100 mW'), (30, '1 W'), (40, '10 W'), (50, '100 W')]
    for d, w in pts:
        s += f'<line x1="{X(d):.1f}" y1="190" x2="{X(d):.1f}" y2="210" stroke="{INK}" stroke-width="2"/>'
        s += lab(X(d), 170, w, 26, color=NAVY, weight=600) + lab(X(d), 248, f'{d:+d} dBm'.replace('+0', '0').replace('-', '−'), 24, color=BLUE)
    s += lab(800, 40, 'each step of ×10 in watts is a step of +10 in dBm', 26, color=INK, weight=600)
    return svg(W, H, s, 'Powers from 1 microwatt to 100 watts placed on a dBm axis: each factor of ten is ten dB', scale=0.95)


def fig_noise():
    W, H = 1000, 460
    p = Plot(140, 40, 760, 340, (0, 3.6), (-130, -85), yname='noise floor (dBm)', yt=[(v, f'{v}'.replace('-', '−')) for v in (-130, -120, -110, -100, -90)], xaxis_at=-130)
    s = p.svg()
    for i, (bw, name) in enumerate([(200e3, '200 kHz'), (20e6, '20 MHz'), (100e6, '100 MHz')]):
        v = N.NOISE[bw]
        x = p.X(0.5 + i * 1.1)
        s += f'<rect x="{x:.1f}" y="{p.Y(v):.1f}" width="170" height="{p.Y(-130)-p.Y(v):.1f}" fill="{[NAVY, BLUE, RED][i]}" opacity="0.85"/>'
        s += lab(x + 85, p.Y(v) - 14, f1(v) + ' dBm', 28, color=INK, weight=700) + lab(x + 85, p.Y(-130) + 36, name, 26)
    s += lab(520, 450, 'bandwidth', 26, color=GREY)
    return svg(W, H, s, 'Thermal noise floor at 290 K: about minus 121 dBm in 200 kHz, minus 101 dBm in 20 MHz and minus 94 dBm in 100 MHz')


def fig_snr():
    W, H = 1600, 430
    p = Plot(130, 40, 1350, 330, (0, 10), (-110, -60), xname='time', yname='power (dBm)', yt=[(v, f'{v}'.replace('-', '−')) for v in (-100, -90, -80, -70)], xaxis_at=-110)
    s = ''
    # a slowly wandering received power (fixed shape, not data)
    f = lambda t: -78 + 6 * math.sin(1.3 * t) + 4 * math.sin(3.1 * t + 1) - 9 * math.exp(-((t - 6.6) / 0.45) ** 2)
    thr = -86
    # shade outage where f < thr
    t, regions = 0.0, []
    while t < 10:
        if f(t) < thr:
            a = t
            while t < 10 and f(t) < thr: t += 0.01
            s += f'<rect x="{p.X(a):.1f}" y="{p.y}" width="{p.X(t)-p.X(a):.1f}" height="{p.h}" fill="#FBE6E9"/>'
            regions.append((a + t) / 2)
        t += 0.01
    p.hline(-101, color=GREY, dash='', width=3)
    p.text(9.9, -104.5, 'noise floor N', 26, 'end', GREY)
    p.hline(thr, color=RED, dash='10 8', width=2.5)
    p.text(9.9, thr - 4.5, 'threshold', 26, 'end', RED, weight=600)
    p.curve(f, 0, 10, color=BLUE, width=4)
    p.text(0.5, -69.5, 'received power P_{r}', 26, 'start', BLUE, weight=600)
    # SNR bracket at t = 2
    p.raw(f'<line x1="{p.X(2.2):.1f}" y1="{p.Y(f(2.2)):.1f}" x2="{p.X(2.2):.1f}" y2="{p.Y(-101):.1f}" stroke="{NAVY}" stroke-width="3"/>')
    p.raw(arrowhead(p.X(2.2), p.Y(f(2.2)), 0, -1, NAVY, 14) + arrowhead(p.X(2.2), p.Y(-101), 0, 1, NAVY, 14))
    p.text(2.35, -94, 'SNR = gap in dB', 26, 'start', NAVY, weight=700)
    for c in regions: p.text(c, -63, 'outage', 26, color=RED, weight=700)
    return svg(W, H, s + p.svg(), 'Received power wandering over time above a flat noise floor; the gap is the SNR; where the power drops below the threshold the link is in outage', scale=0.95)


def staircase(Pt, Gt, L, Gr, sens=None, margin=False, W=1600, H=470):
    """Power level along the link, as a staircase in dBm."""
    lo, hi = -100, 40
    Y = lambda v: 40 + (hi - v) / (hi - lo) * (H - 110)
    steps = [('P_{t}', Pt), ('+ G_{t}', Pt + Gt), ('− L', Pt + Gt - L), ('+ G_{r}', Pt + Gt - L + Gr)]
    s = ''
    xs = [120, 470, 820, 1170, 1450]
    for v in (40, 20, 0, -20, -40, -60, -80, -100):
        s += f'<line x1="100" x2="1520" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="#E1E4EE" stroke-width="1.5"/>' + lab(90, Y(v) + 8, f'{v}'.replace('-', '−'), 22, 'end', GREY)
    s += lab(90, 26, 'dBm', 22, 'end', GREY)
    pts = []
    for i, (name, v) in enumerate(steps):
        pts += [(xs[i], Y(v)), (xs[i + 1], Y(v))]
        s += lab((xs[i] + xs[i + 1]) / 2, Y(v) - 14, f'{name} → {f1(v)} dBm', 26, color=NAVY, weight=600)
    s += '<path d="' + ''.join(('M' if i == 0 else 'L') + f'{a:.1f} {b:.1f}' for i, (a, b) in enumerate(pts)) + f'" fill="none" stroke="{BLUE}" stroke-width="5"/>'
    s += lab(1310, Y(Pt + Gt - L + Gr) + 40, 'P_{r} at the receiver', 24, color=BLUE, weight=700)
    if sens is not None:
        s += f'<line x1="100" x2="1520" y1="{Y(sens):.1f}" y2="{Y(sens):.1f}" stroke="{RED}" stroke-width="2.5" stroke-dasharray="10 8"/>'
        s += lab(130, Y(sens) + 34, f'sensitivity {f1(sens)} dBm', 24, 'start', RED, 600)
        if margin:
            pr = Pt + Gt - L + Gr
            s += f'<line x1="1490" x2="1490" y1="{Y(pr):.1f}" y2="{Y(sens):.1f}" stroke="{RED}" stroke-width="3"/>' + arrowhead(1490, Y(pr), 0, -1, RED, 14) + arrowhead(1490, Y(sens), 0, 1, RED, 14)
            s += lab(1515, Y(sens) + 34, 'margin', 26, 'end', RED, 700)
    return svg(W, H, s, 'Staircase of power along the link in dBm: transmitter output, plus transmit antenna gain, minus path loss, plus receive antenna gain', scale=0.95)


# ---------------------------------------------------------------- slides
def build():
    out = [opener(2, EB2)]
    body = ('<div class="stage">' + fig_db_ladder()
            + '<div class="f" style="display:grid;grid-template-columns:1fr 1fr;gap:60px;align-items:center;margin-top:10px">'
            + M('P_{\\text{dBm}} = 10\\log_{10}\\!\\left(\\frac{P}{1\\ \\text{mW}}\\right)', 42)
            + '<div><p class="ann"><b>dB</b>: a ratio (gain or loss). ×2 ≈ +3 dB, ×10 = +10 dB.</p><p class="ann"><b>dBm</b>: a power referred to 1 mW.</p>'
              '<p class="ann"><b>dBi</b>: antenna gain referred to an ideal isotropic antenna.</p></div></div>'
            + '<p class="ann f" style="margin-top:6px">Example: 200 mW is 10 log<sub>10</sub>(200) ≈ <b>23 dBm</b>. A 3 dB loss halves it to 100 mW = 20 dBm.</p></div>')
    out.append(slide(EB2, 'Counting in decibels', body, aside='Learns: in dB, products become sums; dB, dBm and dBi; a short conversion. Check: 10 log10(200) = 23.01.', k=0.95))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1000px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_noise()}</div><div>'
            + '<p class="lead" style="font-size:34px">Thermal noise power density at 290 K is about <b>−174 dBm per hertz</b>.</p>'
            + '<p class="ann f" style="margin-top:24px">Ten times the bandwidth lets in ten times the noise: +10 dB.</p>'
            + '<p class="ann f" style="margin-top:14px">A real receiver lowers the SNR further. Its <b>noise figure</b> NF is added to the floor in the budget: with NF = 7 dB, every bar rises by 7 dB.</p>'
            + '</div></div></div>')
    out.append(slide(EB2, 'Noise sets the floor', body, aside=f'Learns: noise density, growth with bandwidth, noise figure. Script: kT at 290 K = {f1(N.N0_DBM)} dBm/Hz; floors {", ".join(f1(N.NOISE[b]) for b in (200e3, 20e6, 100e6))} dBm.'))

    body = ('<div class="stage">' + fig_snr()
            + '<p class="ann f" style="margin-top:6px">The threshold depends on the data rate and on the error rate the service accepts. Below it, the link is in <b>outage</b>: the service is not delivered.</p></div>')
    out.append(slide(EB2, 'SNR and the threshold', body, aside='Learns: SNR as the gap in dB between signal and noise; the minimum SNR for a data rate and error rate; outage.'))

    body = ('<div class="stage">' + staircase(20, 10, 100, 3)
            + '<div class="f" style="margin-top:4px">' + result('P_r = P_t + G_t + G_r - L', 44, frag=False) + '<p class="ann" style="margin-top:10px">Powers in dBm, antenna gains in dBi, losses in dB.</p>' + '</div></div>')
    out.append(slide(EB2, 'The link budget', body, aside='Learns: received power is transmit power plus gains minus losses, in dB. Staircase numbers: 20 dBm + 10 dBi − 100 dB + 3 dBi = −67 dBm.'))

    body = ('<div class="stage">' + staircase(20, 10, 100, 3, sens=-85, margin=True)
            + '<p class="ann f" style="margin-top:4px"><b>Sensitivity</b>: the weakest power the receiver can use at its data rate. <b>Margin</b> = received power − sensitivity. It covers what the average budget cannot see: shadowing (Section 4), fading (Chapter 2), a body or a wall.</p></div>')
    out.append(slide(EB2, 'Margins', body, aside='Learns: why a design keeps extra dB above sensitivity. Staircase: −67 dBm received, −85 dBm sensitivity, margin 18 dB.'))

    e = N.EX1
    stmt = (f'A Wi-Fi router sends {e["Pt"]:.0f} dBm through a {e["Gt"]:.0f} dBi antenna at 2.4 GHz. A laptop ({e["Gr"]:.0f} dBi) is {e["d"]:.0f} m away, '
            f'behind two plasterboard walls; assume {e["wall_loss"]} dB each. Take free-space loss for the distance. The laptop needs {f1(e["sens"])} dBm.')
    qs = [('a', 'Fill the link budget.', True), ('b', 'Find the margin.', True)]
    rows = [['Transmit power $P_t$', f'{e["Pt"]:.0f} dBm'], ['Transmit antenna $G_t$', f'+{e["Gt"]:.0f} dB'], ['Receive antenna $G_r$', f'+{e["Gr"]:.0f} dB'],
            ['Free-space loss, 30 m', f'−{e["fspl"]:.1f} dB'], ['Two walls', f'−{e["walls"]*e["wall_loss"]:.1f} dB'],
            ['<b>Received power</b> $P_r$', f'<b>{f1(e["Pr"])} dBm</b>'], ['Sensitivity', f'{f1(e["sens"])} dBm'], ['<b>Margin</b>', f'<b>{e["margin"]:.1f} dB</b>']]
    sol = solhead() + f'<div style="margin-top:10px">{table(rows, ["Item", "Value"], [520, 260], 30, hl=(5, 7))}</div>'
    out.append(example(EB2, 'A Wi-Fi link budget', 'Example 1', 'EXAMPLE', stmt, qs, sol, cols=600, long=True))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 1. Script values.py EX1: FSPL(30 m, 2.4 GHz) = {e["fspl"]:.2f} dB; wall loss assumed 3.4 dB (Goldsmith 2019 draft Table 2.5 gives this for double plasterboard near 1 GHz); Pr = {e["Pr"]:.2f} dBm; margin {e["margin"]:.2f} dB. Free-space loss is computed on slide 25.</aside>')

    out.append(summary_slide(EB2, EB2, [
        ('Decibels', '<p class="lead" style="font-size:32px">×10 is +10 dB, ×2 is about +3 dB. dBm is power referred to 1 mW.</p>'),
        ('Noise floor', '<p class="lead" style="font-size:32px">About −174 dBm/Hz, +10 dB for each ten times more bandwidth, plus the noise figure.</p>'),
        ('Link budget', M('P_r = P_t + G_t + G_r - L', 40)),
        ('Margin', '<p class="lead" style="font-size:32px">Received power minus sensitivity: the room left for shadowing and fading.</p>')],
        'adding dBm values together: dBm + dB is a power, but dBm + dBm has no meaning; convert to milliwatts first.'))
    return out
