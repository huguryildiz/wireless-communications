"""Chapter 3, Section 2: 'Error rates and outage in fading' (Week 6, second part)."""
import math
from common import *

EB2 = 'Error rates and outage in fading'
SKY = '#6C8FD0'
AVG = 20.0                                                      # average SNR per bit in the time traces (dB)


def pct(p):
    """Probability as a percentage string."""
    v = p * 100
    return f'{v:.1f} %' if v >= 1 else f'{v:.2f} %' if v >= 0.1 else f'{v:.3f} %'


def sci(b):
    """BER in the form 2.5×10⁻³."""
    e = int(math.floor(math.log10(b)))
    m = b / 10 ** e
    return f'{m:.1f}×10{str(e).translate(str.maketrans("-0123456789", "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"))}'


# ---------------------------------------------------------------- figures
def fig_snr_trace():
    ch = Channel(seed=5)
    p = Plot(110, 50, 1330, 330, (0, 1), (-10, 35), xname='s', yname='SNR per bit (dB)', xt=[(0, '0'), (0.5, '0.5'), (1, '1')], yt=[(0, '0'), (10, '10'), (20, '20'), (30, '30')], xaxis_at=-10, grid=True, tsize=24)
    tr = [(t, AVG + d) for t, d in ch.trace(25, 0, 1, 800)]
    p.path(tr, color=BLUE, width=3.5)
    p.hline(AVG, color=NAVY, dash='10 8', width=2.5)
    p.text(1.01, AVG, 'average 20 dB', 24, 'start', NAVY, dy=8, weight=600)
    p.hline(10, color=RED, dash='10 8', width=2.5)
    p.text(1.01, 10, 'needed: 10 dB', 24, 'start', RED, dy=8, weight=600)
    return svg(1640, 430, p.svg(), 'Simulated SNR per bit in dB against time for a receiver at 30 km/h on 900 MHz with 20 dB average SNR: the SNR follows the fading trace and dips well below a 10 dB requirement', scale=0.98)


def fig_ber_trace():
    ch = Channel(seed=5)
    tr = ch.trace(25, 0, 1, 800)
    W, H = 1640, 640
    p = Plot(110, 40, 1200, 200, (0, 1), (-5, 35), xname='s', yname='SNR (dB)', xt=[(0, '0'), (0.5, '0.5'), (1, '1')], yt=[(0, '0'), (20, '20')], xaxis_at=-5, grid=True, tsize=22)
    p.path([(t, AVG + d) for t, d in tr], color=BLUE, width=3)
    p.hline(AVG, color=NAVY, dash='10 8', width=2)
    q = ber_axes(110, 340, 1200, 210, xr=(0, 1), lo=-6, xstep=1, tsize=22, xlabel='time (s)', xname='s')
    q.path([(t, max(math.log10(max(V.ber_bpsk(V.lin(AVG + d)), 1e-30)), -6)) for t, d in tr], color=RED, width=3.5)
    avg = V.rayleigh_bpsk(V.lin(AVG))
    q.hline(math.log10(avg), color=NAVY, dash='10 8', width=2.5)
    q.text(1.01, math.log10(avg), f'average {sci(avg)}', 24, 'start', NAVY, dy=8, weight=700)
    s = p.svg() + q.svg() + lab(1340, 80, 'SNR', 26, 'start', BLUE, 700) + lab(1340, 372, 'BER at that moment', 26, 'start', RED, 700)
    s += lab(1340, 402, '(below 10⁻⁶ drawn at the floor)', 20, 'start', GREY, 600)
    return svg(W, H, s, 'Two stacked time plots. Top: SNR per bit against time with 20 dB average. Bottom: the BER at each moment on a log axis, mostly far below the average line but jumping to large values inside the fades; the long-run average is 2.5 times 10 to the minus 3', scale=0.97)


def fig_share():
    W, H = 1640, 470
    names = ['more than 20 dB\nbelow average', '20 to 10 dB\nbelow', '10 dB below\nto average', 'average to\n10 dB above', 'more than 10 dB\nabove']
    s = lab(110, 40, 'share of the time', 26, 'start', BLUE, 700) + lab(900, 40, 'share of all bit errors', 26, 'start', RED, 700)
    for k in range(5):
        y = 80 + k * 72
        t, e = V.TIME_SHARE[k], V.SHARE[k]
        a, b = names[k].split('\n')
        s += lab(60, y + 22, a, 24, 'end', INK, 700) if False else ''
        s += lab(95, y + 26, f'{a} {b}', 24, 'end', INK, 600) if False else ''
        s += f'<rect x="440" y="{y}" width="{max(t*320,2):.1f}" height="26" fill="{SKY}"/>' + lab(440 + max(t * 320, 2) + 10, y + 22, pct(t) if t > 5e-5 else '0.005 %', 24, 'start', BLUE, 700)
        s += f'<rect x="1100" y="{y}" width="{max(e*400,2):.1f}" height="26" fill="{RED}"/>' + lab(1100 + max(e * 400, 2) + 10, y + 22, (pct(e) if e > 5e-4 else '≈ 0'), 24, 'start', RED, 700)
        s += lab(420, y + 22, f'{a} {b}', 24, 'end', INK, 600)
    s += f'<line x1="440" y1="70" x2="440" y2="440" stroke="{GREY}" stroke-width="2"/><line x1="1100" y1="70" x2="1100" y2="440" stroke="{GREY}" stroke-width="2"/>'
    return svg(W, H, s, 'Two bar groups for five bands of instantaneous SNR relative to the average. The SNR spends 1 percent of the time more than 20 dB below the average but those moments cause 75 percent of the bit errors; 8.5 percent of the time is 20 to 10 dB below and causes 25 percent', scale=0.97)


def fig_ber_vs(kind='main', marks=False, w=1000, h=620):
    xr = (0, 40)
    p = ber_axes(110, 40, w - 260, h - 130, xr=xr, lo=-6, xstep=10, tsize=24)
    if kind == 'main':
        ber_path(p, V.ber_bpsk, xr, BLUE, n=400)
        ber_path(p, V.rayleigh_bpsk, xr, RED)
        p.text(2.5, -5.2, 'AWGN', 26, 'start', BLUE, weight=700)
        p.text(26, -1.45, 'Rayleigh fading', 26, 'start', RED, weight=700)
    else:
        ber_path(p, V.rayleigh_bpsk, xr, BLUE)
        ber_path(p, V.rayleigh_16qam, xr, RED)
        ber_path(p, V.ber_bpsk, xr, GREY, width=3, dash='9 7')
        p.text(1, -5.3, 'AWGN, QPSK', 24, 'start', GREY, weight=700)
        p.text(26.5, -1.2, 'QPSK', 26, 'start', BLUE, weight=700)
        p.text(33, -2.0, '16-QAM', 26, 'start', RED, weight=700)
    if marks:
        a, r = V.N_AWGN['QPSK'][1e-3], V.N_RAY['QPSK'][1e-3]
        readoff(p, a, 1e-3, BLUE, f'{a:.1f} dB', dx=14, dy=-14)
        readoff(p, r, 1e-3, RED, f'{r:.1f} dB', dx=-14, dy=-14, anchor='end')
    return svg(w, h, p.svg(), 'Bit error rate against average SNR per bit: ' + ('AWGN falls like a waterfall while Rayleigh fading falls slowly along a straight line' if kind == 'main' else 'QPSK and 16-QAM in Rayleigh fading, with the AWGN curve dashed'), scale=0.97)


def fig_gap():
    W, H = 1000, 620
    p = ber_axes(110, 40, W - 260, H - 130, xr=(0, 50), lo=-6, xstep=10, tsize=24)
    ber_path(p, V.ber_bpsk, (0, 50), BLUE)
    ber_path(p, V.rayleigh_bpsk, (0, 50), RED)
    for t, c in ((1e-3, NAVY), (1e-5, GREEN)):
        a, r = V.N_AWGN['QPSK'][t], V.N_RAY['QPSK'][t]
        yv = math.log10(t)
        p.hline(yv, color=c, dash='7 6', width=2, x0=0, x1=r)
        p.vline(a, color=BLUE, dash='5 5', width=1.8, y0=-6, y1=yv); p.vline(r, color=RED, dash='5 5', width=1.8, y0=-6, y1=yv)
        p.dot(a, yv, BLUE, 8); p.dot(r, yv, RED, 8)
        p.raw(f'<line x1="{p.X(a)+8:.1f}" x2="{p.X(r)-8:.1f}" y1="{p.Y(yv)-26:.1f}" y2="{p.Y(yv)-26:.1f}" stroke="{c}" stroke-width="4"/>' + arrowhead(p.X(r) - 6, p.Y(yv) - 26, 1, 0, c, 14) + arrowhead(p.X(a) + 6, p.Y(yv) - 26, -1, 0, c, 14))
        p.text((a + r) / 2, yv, f'{r-a:.1f} dB', 26, 'middle', c, dy=-40, weight=700)
    return svg(W, H, p.svg(), 'AWGN and Rayleigh BER curves with the horizontal distance between them marked at BER 1e-3 (17.2 dB) and 1e-5 (34.4 dB)', scale=0.97)


def fig_pdf():
    W, H = 780, 460
    p = Plot(80, 60, 620, 300, (0, 3), (0, 1.1), xname='x', yname='', xt=[(0, '0'), (1, '1')], yt=[], xaxis_at=0, tsize=24)
    p.area(lambda x: math.exp(-x), 0, 3, color='#E4EAF6')
    p.area(lambda x: math.exp(-x), 0, 0.1, color='#E7A0AC')
    p.curve(lambda x: math.exp(-x), 0, 3, color=BLUE, width=4.5)
    p.vline(0.1, color=RED, dash='8 6', width=2.5)
    p.text(0.1, 1.0, 'threshold', 26, 'start', RED, dx=16, dy=-4, weight=700)
    p.text(0.1, 1.0, '10 dB below average', 22, 'start', RED, dx=16, dy=24, weight=600)
    p.vline(1, color=NAVY, dash='8 6', width=2)
    p.text(1, 0.55, 'average', 26, 'start', NAVY, dx=12, weight=700)
    s = p.svg() + lab(390, 425, 'x = instantaneous SNR ÷ average SNR', 24, color=INK, weight=600)
    s += f'<path d="M{p.X(0.16):.1f} {p.Y(0.55):.1f} Q {p.X(0.5):.1f} {p.Y(0.55):.1f} {p.X(0.5)+20:.1f} {p.Y(0.15):.1f}" stroke="{RED}" stroke-width="2.5" fill="none"/>' if False else ''
    s += lab(560, 250, 'pink area:', 24, 'start', RED, 700) + lab(560, 282, '9.5 % of the time', 24, 'start', RED, 700)
    return svg(W, H, s, 'Density of the instantaneous SNR relative to its average in Rayleigh fading: a falling curve, with the small area below a threshold 10 dB under the average shaded; it is 9.5 percent', scale=0.97)


def fig_outage(marks=None, w=880, h=520):
    p = Plot(110, 60, w - 260, h - 160, (0, 40), (-4, 0), xname='dB', yname='outage', xt=[(v, str(v)) for v in range(0, 41, 10)], yt=[(0, '100 %'), (-1, '10 %'), (-2, '1 %'), (-3, '0.1 %'), (-4, '0.01 %')], xaxis_at=-4, grid=True, tsize=24)
    p.path([(g / 2, math.log10(V.p_out(g / 2))) for g in range(0, 81)], color=RED, width=4.5)
    p.raw(lab(110 + (w - 260) / 2, 60 + h - 160 + 76, 'average SNR minus threshold (dB)', 26, color=INK, weight=600))
    for g in (10, 20, 30):
        pv = V.p_out(g)
        p.dot(g, math.log10(pv), NAVY, 8)
        p.text(g, math.log10(pv), pct(pv), 24, 'start', NAVY, dx=12, dy=-14, weight=700)
    if marks:
        for g, c in marks:
            pv = V.p_out(g)
            p.hline(math.log10(pv), color=c, dash='7 6', width=2, x0=0, x1=g); p.vline(g, color=c, dash='7 6', width=2, y0=-4, y1=math.log10(pv))
    return svg(w, h, p.svg(), 'Outage probability in Rayleigh fading against the gap between average SNR and the threshold: 9.5 percent at 10 dB, 1 percent at 20 dB and 0.1 percent at 30 dB; each 10 dB cuts it about ten times', scale=0.97)


def fig_slowfast():
    W, H = 1640, 560
    s = lab(30, 40, 'Slow fading: one packet sees one channel value', 28, 'start', NAVY, 700)
    xs = [1.8, 0.9, 0.03, 2.5, 0.4, 1.1, 0.012, 0.7]               # channel power / average in each block, illustrative
    bw = 190
    for i, x in enumerate(xs):
        b = V.ber_bpsk(V.lin(AVG) * x)
        bad = b > 2e-3
        hgt = 40 + 60 * min(x, 2.6)
        s += f'<rect x="{40+i*(bw+8)}" y="{250-hgt:.1f}" width="{bw}" height="{hgt:.1f}" fill="{"#F2C7CE" if bad else "#DCE6F6"}" stroke="{RED if bad else BLUE}" stroke-width="2.5"/>'
        s += lab(40 + i * (bw + 8) + bw / 2, 285, f'BER {sci(b) if b > 1e-12 else "≈ 0"}', 22, color=RED if bad else INK, weight=700)
        s += lab(40 + i * (bw + 8) + bw / 2, 312, 'above target' if bad else 'below target', 22, color=RED if bad else GREEN, weight=700)
    s += lab(820, 355, 'Outage probability = share of blocks whose BER misses the target (here 2×10⁻³)', 28, color=RED, weight=700)
    s += f'<line x1="30" y1="385" x2="1610" y2="385" stroke="#D5D9E6" stroke-width="2"/>'
    s += lab(30, 430, 'Fast fading: one packet sees many channel values', 28, 'start', NAVY, 700)
    ch = Channel(seed=9)
    base = 545
    pts = [(40 + 1000 * i / 700, base - 4 * max(min(ch.db(i / 700 * 16), 6), -14) - 50) for i in range(701)]
    s += '<path d="' + ''.join(('M' if i == 0 else 'L') + f'{a:.1f} {b:.1f}' for i, (a, b) in enumerate(pts)) + f'" fill="none" stroke="{BLUE}" stroke-width="3"/>'
    s += f'<line x1="720" y1="452" x2="1000" y2="452" stroke="{RED}" stroke-width="4"/><line x1="720" y1="442" x2="720" y2="462" stroke="{RED}" stroke-width="4"/><line x1="1000" y1="442" x2="1000" y2="462" stroke="{RED}" stroke-width="4"/>'
    s += lab(860, 432, 'one packet', 24, color=RED, weight=700)
    s += lab(1330, 490, 'Inside the packet the errors average out', 26, 'middle', GREEN, 700) + lab(1330, 526, 'and coding can use the good moments', 26, 'middle', GREEN, 700)
    return svg(W, H + 20, s, 'Top: slow fading, eight packets each in a different constant channel state, with a different BER each and the weak ones lost. Bottom: fast fading, a quickly changing channel inside one packet bracket, so the packet sees the average', scale=0.97)


def fig_demo_ber():
    W, H = 1250, 520
    p = ber_axes(110, 50, 980, 360, xr=(0, 40), lo=-6, xstep=10, tsize=24)
    ber_path(p, V.ber_bpsk, (0, 40), BLUE)
    ber_path(p, V.rayleigh_bpsk, (0, 40), RED)
    ber_path(p, V.ber_16qam, (0, 40), BLUE, width=3, dash='9 7')
    ber_path(p, V.rayleigh_16qam, (0, 40), RED, width=3, dash='9 7')
    readoff(p, 20, V.rayleigh_bpsk(V.lin(20)), NAVY, None)
    return svg(W, H, p.svg(), 'Preview of the BER demo: AWGN and Rayleigh BER curves for QPSK and 16-QAM with a marker at 20 dB', scale=0.95)


# ---------------------------------------------------------------- slides
def build():
    out = [opener(2, EB2, 'Chapter 2 gave the fade. Now we price it in bit errors and in outage.')]

    body = ('<div class="stage">' + fig_snr_trace()
            + '<p class="ann f" style="margin-top:8px">The fading trace of Chapter 2, now read as <b>SNR</b>: the average SNR plus the fade, in dB. The average is 20 dB, but for a moment the SNR falls far below the 10 dB this receiver needs.</p></div>')
    out.append(slide(EB2, 'The SNR moves with the fade', body, st='Simulated', aside='Learns: SNR at the receiver = average SNR + fade in dB. Same simulated trace as Chapter 2 (common.Channel, seed 5, 25 Hz Doppler); average 20 dB. Needed SNR of 10 dB is an illustrative requirement.'))

    body = ('<div class="stage">' + fig_ber_trace()
            + '<p class="ann f" style="margin-top:6px">At every moment the SNR picks a point on the AWGN curve, so the BER follows the fade. Most of the time the BER is tiny; inside a fade it jumps by many orders of magnitude.</p></div>')
    out.append(slide(EB2, 'One curve, many SNRs', body, st='Simulated, BPSK', aside=f'Learns: the BER at a moment is the AWGN BER at the instantaneous SNR (values.ber_bpsk). Long-run average at 20 dB average SNR: {V.rayleigh_bpsk(V.lin(20)):.2e} (values.rayleigh_bpsk = 0.5 (1 - sqrt(g/(1+g))), about 1/(4 g)). Slow, flat Rayleigh fading assumed.'))

    body = ('<div class="stage">' + fig_share()
            + '<p class="ann f" style="margin-top:10px">Average SNR 20 dB, BPSK. The SNR is more than 20 dB below its average only <b>1 %</b> of the time, yet that 1 % causes <b>three quarters</b> of all bit errors. The average BER is decided by the deep fades.</p></div>')
    out.append(slide(EB2, 'Deep fades dominate the average', body, aside=f'Learns: the average BER is dominated by the deepest fades. Computed by integrating the AWGN BER over the exponential SNR density in five bands (values.SHARE and values.TIME_SHARE): errors {V.SHARE[0]*100:.1f} %, {V.SHARE[1]*100:.1f} %, then about 0; time {V.TIME_SHARE[0]*100:.2f} %, {V.TIME_SHARE[1]*100:.1f} %, {V.TIME_SHARE[2]*100:.1f} %, {V.TIME_SHARE[3]*100:.1f} %. Time shares are consistent with Chapter 2 (1 % at 20 dB).'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1020px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_ber_vs("main")}</div><div>'
            + '<p class="lead" style="font-size:30px">Same average SNR, very different BER.</p>'
            + li('<b>AWGN</b>: a waterfall. A few more dB and the errors are gone.')
            + li('<b>Rayleigh</b>: a gentle, straight slope on this plot.')
            + li('The horizontal gap between the curves is the <b>fading penalty</b>: extra SNR that fading demands.')
            + '</div></div></div>')
    out.append(slide(EB2, 'AWGN against Rayleigh', body, aside='Learns: BER curves for AWGN and slow flat Rayleigh fading on one plot. BPSK; QPSK has the same BER per bit. AWGN Q(sqrt(2 g)); Rayleigh 0.5 (1 - sqrt(g/(1+g))) (Goldsmith 2005 Ch 6). Monte Carlo check in values.py at 10 and 20 dB.'))

    a3, r3, a5, r5 = V.N_AWGN['QPSK'][1e-3], V.N_RAY['QPSK'][1e-3], V.N_AWGN['QPSK'][1e-5], V.N_RAY['QPSK'][1e-5]
    rows = [['10⁻³', f'{a3:.1f} dB', f'{r3:.1f} dB', f'<b>{r3-a3:.1f} dB</b>'], ['10⁻⁵', f'{a5:.1f} dB', f'{r5:.1f} dB', f'<b>{r5-a5:.1f} dB</b>']]
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1020px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_gap()}</div><div>'
            + table(rows, ['Target BER', 'AWGN', 'Rayleigh', 'Fading penalty'], [180, 150, 170, 220], 28)
            + '<p class="ann f" style="margin-top:20px">A target <b>100 times lower</b> ($10^{-3}$ to $10^{-5}$) costs <b>20 dB more</b> in Rayleigh fading but only <b>2.8 dB</b> more in AWGN, so the fading penalty grows from 17 to 34 dB. Reading the Rayleigh line at high SNR: <b>every +10 dB cuts the BER about ten times</b>.</p>'
            + '</div></div></div>')
    out.append(slide(EB2, 'Reading the fading penalty', body, aside=f'Learns: horizontal gaps between the curves. values.N_AWGN / N_RAY: BER 1e-3: {a3:.2f} and {r3:.2f} dB; BER 1e-5: {a5:.2f} and {r5:.2f} dB. The 10-times-per-10-dB slope follows from BER ~ 1/(4 g) and holds at high SNR (above about 10 dB average).', k=0.95))

    q3, s3 = V.N_RAY['QPSK'][1e-3], V.N_RAY['16-QAM'][1e-3]
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1020px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_ber_vs("qam")}</div><div>'
            + '<p class="lead" style="font-size:30px">The order stays the same: 16-QAM needs more SNR than QPSK.</p>'
            + f'<p class="ann f" style="margin-top:16px">At $10^{{-3}}$ the gap is about <b>3 dB</b> ({q3:.0f} dB and {s3:.0f} dB), a little less than in AWGN. Both lines are far to the right of the dashed AWGN curve.</p>'
            + '<p class="ann f" style="margin-top:10px">Fading does not change which modulation is cheaper. It changes how <b>expensive</b> every one of them is.</p>'
            + '</div></div></div>')
    out.append(slide(EB2, 'Higher order in fading', body, aside=f'Learns: 16-QAM against QPSK in Rayleigh fading. values.N_RAY at 1e-3: QPSK {q3:.2f} dB, 16-QAM {s3:.2f} dB, gap {s3-q3:.2f} dB (exact Gray 16-QAM expression averaged over the exponential SNR density; an independent calculation also gave 2.98 dB). AWGN gap 3.73 dB.'))

    # Example 2
    stmt = 'A link has an average SNR of 15 dB per bit. It uses QPSK and needs a BER of $10^{-3}$.'
    qs = [('a', 'Does it work in AWGN?', True), ('b', 'Does it work in Rayleigh fading? By how much does it miss or pass?', True)]
    sol = (solhead()
           + '<div class="f"><p class="ann" style="margin-top:10px">Mark 15 dB on the SNR axis and compare with the SNR each curve needs.</p></div>'
           + f'<div class="f" style="margin-top:6px">{fig_ber_vs("main", True, 900, 500)}</div>'
           + f'<p class="ann f" style="margin-top:6px"><b>(a)</b> AWGN needs {a3:.1f} dB. 15 dB is <b>{15-a3:.0f} dB above</b> it: it works.</p>'
           + f'<p class="ann f" style="margin-top:6px"><b>(b)</b> Rayleigh needs {r3:.0f} dB. 15 dB is <b>{r3-15:.0f} dB short</b>: the link fails, unless it adds margin, coding or diversity.</p>')
    out.append(example(EB2, 'Does the link work?', 'Example 2', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.9))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 2. values.EX2: AWGN needs {a3:.2f} dB (spare {V.EX2["spare"]:.1f} dB); Rayleigh needs {r3:.2f} dB (short by {V.EX2["short"]:.1f} dB).</aside>')

    # practice (Week 6)
    rows = []
    for mod, fad in (('QPSK', 'AWGN'), ('QPSK', 'Rayleigh'), ('16-QAM', 'AWGN'), ('16-QAM', 'Rayleigh')):
        rows.append([f'<b>{mod}</b>, {fad}', '', '', ''])
    body = ('<div class="stage"><p class="lead" style="font-size:32px">Use the BER curves of this section. Work in pairs, 10 minutes.</p>'
            + '<p class="ann" style="margin-top:10px">(1) Read the SNR per bit needed for a BER of $10^{-3}$. (2) Mark whether the link works at 25 dB average SNR.</p>'
            + f'<div style="margin-top:14px">{table(rows, ["Modulation and channel", "SNR needed (dB)", "Works at 25 dB?", "Margin (dB)"], [560, 330, 330, 330], 32)}</div></div>')
    key = '; '.join(f'{m} {f}: {V.N_AWGN[m][1e-3] if f == "AWGN" else V.N_RAY[m][1e-3]:.1f} dB' for m in ('QPSK', '16-QAM') for f in ('AWGN', 'Rayleigh'))
    out.append(slide(EB2, 'Read the curves', body, st='Practice', aside=f'Practice. Answer key (values.N_AWGN, values.N_RAY, BER 1e-3): {key}. At 25 dB: all work in AWGN; QPSK in Rayleigh works with 1 dB spare; 16-QAM in Rayleigh misses by about 2 dB. Readings within 0.5 dB are accepted.'))

    # outage
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:780px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_pdf()}</div><div>'
            + '<p class="lead" style="font-size:30px">In Rayleigh fading the link is in <b>outage</b> when the SNR is below what the receiver needs.</p>'
            + f'<div style="margin-top:6px">{fig_outage()}</div>'
            + '</div></div><p class="ann f" style="margin-top:6px">Read the outage from the chart: it depends only on the gap between the average SNR and the threshold. Every extra 10 dB cuts it about ten times (the same rule as the fade margin of Chapter 2).</p></div>')
    out.append(slide(EB2, 'Outage', body, aside=f'Learns: outage probability = P(SNR below threshold). Rayleigh: 1 - exp(-threshold/average) (values.p_out; shown as a chart, not as a formula): 10 dB {V.OUT_GAP[10]*100:.1f} %, 20 dB {V.OUT_GAP[20]*100:.2f} %, 30 dB {V.OUT_GAP[30]*100:.3f} %, equal to the Chapter 2 fade probabilities (values.FADE_PROB there).', k=0.95))

    e = V.EX3
    stmt = 'A receiver needs an SNR of 10 dB. The average SNR of the link is 25 dB. The channel is Rayleigh.'
    qs = [('a', 'Find the outage probability.', True), ('b', 'The target is an outage of 1 %. What average SNR is needed?', True)]
    sol = (solhead()
           + '<div class="f"><p class="ann" style="margin-top:10px">Gap = average SNR − threshold, then read the chart.</p></div>'
           + f'<div class="f" style="margin-top:4px">{fig_outage([(15, RED), (20, GREEN)], 800, 470)}</div>'
           + f'<p class="ann f" style="margin-top:4px"><b>(a)</b> Gap = 25 − 10 = 15 dB. The chart gives about <b>{e["p"]*100:.0f} %</b>.</p>'
           + '<p class="ann f" style="margin-top:4px"><b>(b)</b> 1 % needs a gap of <b>20 dB</b>, so the average SNR must be 10 + 20 = <b>30 dB</b>.</p>')
    out.append(example(EB2, 'Reading the outage chart', 'Example 3', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.88))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 3. values.EX3: p_out(15 dB) = {e["p"]*100:.2f} %; p_out(20 dB) = {V.OUT_GAP[20]*100:.2f} %.</aside>')

    body = ('<div class="stage">' + fig_slowfast()
            + '<p class="ann f" style="margin-top:4px">The question is <b>how many independent channel values one packet or code word sees</b>. Slow fading: one, so each block is either good or bad and the outage describes it. Fast fading, or coding across several fades: many, so the block sees the average.</p></div>')
    out.append(slide(EB2, 'Average BER or outage?', body, aside='Learns: the average BER is a long-run mean over many channel values; outage fits slow fading where one packet sees one channel value; with fast fading and coding one packet averages over many values. Links to the slow/fast fading definitions of Chapter 2. Block BERs are illustrative: BER at 20 dB average SNR times the listed channel power gain (values.ber_bpsk). Uncoded bits are always affected by the average BER.', k=0.93))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_demo_ber()}</div><div>'
            + '<p class="lead" style="font-size:30px">Run <b>demos/ch3_ber.py</b>.</p>'
            + li('Switch AWGN and Rayleigh: how far apart are the curves at $10^{-3}$?')
            + li('Add 16-QAM: how much further to the right?')
            + li('Move the marker: what BER and outage does a given average SNR give?')
            + '</div></div></div>')
    out.append(slide(EB2, 'BER curves', body, st='Demo', aside='Demo slide. Answers: about 17 dB at 1e-3 for QPSK; 16-QAM about 3 dB (Rayleigh) to 3.7 dB (AWGN) to the right; marker shows BER at the chosen SNR and the outage for a 10 dB threshold.'))

    out.append(summary_slide(EB2, EB2, [
        ('BER follows the fade', '<p class="lead" style="font-size:32px">At each moment the SNR picks a point on the AWGN curve. The BER jumps inside every fade.</p>'),
        ('Fading penalty', '<p class="lead" style="font-size:32px">At $10^{-3}$, BPSK or QPSK needs 7 dB in AWGN and 24 dB in Rayleigh fading. The gap is 17 dB.</p>'),
        ('Slope', '<p class="lead" style="font-size:32px">In Rayleigh fading each +10 dB cuts the BER and the outage about ten times (at high SNR).</p>'),
        ('Outage', '<p class="lead" style="font-size:32px">Slow fading: report the outage, read from the chart. Fast fading with coding: the average BER.</p>')],
        'reading a BER curve at the average SNR as if the SNR stayed fixed: in fading the SNR keeps moving, and the deepest fades decide the result.'))
    return out
