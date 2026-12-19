"""Chapter 3, Section 4: 'Combining the branches' (Week 7, second part)."""
import math
from common import *

EB4 = 'Combining the branches'
SKY = '#6C8FD0'
AVG = 20.0
FD, TT = 3, 2.0                                                 # Doppler (Hz) and length (s) of the branch traces
PINKB = '#E49AA6'


def branches():
    """Linear power of two independent branches (average 1) at 400 time points, plus the time axis."""
    a, b = Channel(seed=5), Channel(seed=21)
    n = 400
    ts = [TT * i / n for i in range(n + 1)]
    return ts, [10 ** (a.db(FD * t) / 10) for t in ts], [10 ** (b.db(FD * t) / 10) for t in ts]


def dbv(x):
    return AVG + 10 * math.log10(max(x, 1e-9))


def trace_plot(series, labels=(), h=380, w=1330, y0=50, ylo=-5, yhi=35, legend=True):
    """SNR in dB against time; series = [(points, colour, width)]."""
    p = Plot(110, y0, w, h, (0, TT), (ylo, yhi), xname='s', yname='SNR per bit (dB)', xt=[(0, '0'), (1, '1'), (2, '2')], yt=[(0, '0'), (10, '10'), (20, '20'), (30, '30')], xaxis_at=ylo, grid=True, tsize=24)
    p.hline(10, color=GREY, dash='10 8', width=2.5)
    p.text(TT * 1.01, 10, 'needed: 10 dB', 24, 'start', GREY, dy=8, weight=600)
    for pts, c, wd in series:
        p.path(pts, color=c, width=wd)
    s = p.svg()
    for k, (t, c) in enumerate(labels):
        s += lab(1460, 90 + k * 36, t, 26, 'start', c, 700)
    return s


# ---------------------------------------------------------------- figures
def fig_receiver():
    W, H = 1640, 600
    s = ''
    for k, c in enumerate((BLUE, RED, GREEN)):
        y = 90 + k * 150
        s += f'<line x1="130" y1="{y+40}" x2="130" y2="{y-10}" stroke="{c}" stroke-width="5"/><path d="M100 {y-40} L130 {y-10} L160 {y-40}" fill="none" stroke="{c}" stroke-width="5"/>'
        s += wire(170, y + 20, 470, 190 if k == 1 else (150 if k == 0 else 230), c)
        s += lab(130, y - 52, f'branch {k+1}', 26, 'middle', c, 700)
    s += box(470, 100, 300, 180, 'Combiner', 38)
    s += wire(770, 190, 920, 190) + box(920, 130, 260, 120, 'Detector', 34) + wire(1180, 190, 1310, 190) + lab(1400, 200, 'bits', 30, 'middle', NAVY, 700)
    rules = [('Selection (SC)', 'take the branch with the largest SNR', BLUE), ('Equal gain (EGC)', 'align phases, add with equal weights', GREEN), ('Maximal ratio (MRC)', 'align phases, weight by strength, add', RED)]
    for k, (a, b, c) in enumerate(rules):
        x = 20 + k * 545
        s += f'<rect x="{x}" y="420" width="520" height="150" rx="12" fill="{LIGHT}" stroke="{c}" stroke-width="3"/>' + lab(x + 260, 478, a, 32, color=c, weight=700) + lab(x + 260, 525, b, 24, color=INK, weight=600)
    return svg(W, H, s, 'Three antenna branches feed a combiner and a detector. Below, the three combiner rules: selection takes the strongest branch, equal gain aligns phases and adds equally, maximal ratio aligns phases, weights by strength and adds', scale=0.97)


def fig_sc():
    ts, p1, p2 = branches()
    series = [([(t, dbv(a)) for t, a in zip(ts, p1)], '#9FB6E3', 2.5), ([(t, dbv(b)) for t, b in zip(ts, p2)], '#E7A0AC', 2.5),
              ([(t, dbv(max(a, b))) for t, a, b in zip(ts, p1, p2)], NAVY, 5)]
    s = trace_plot(series, [('branch 1', '#6C8FD0'), ('branch 2', '#D2707F'), ('selected', NAVY)])
    return svg(1640, 470, s, 'Two faint branch SNR traces and, on top in bold, the selection combiner output, which follows whichever branch is higher at each moment', scale=0.97)


def gain_curves(which, w=1000, h=560):
    p = Plot(120, 60, w - 270, h - 160, (1, 8), (0, 10), xname='', yname='', xt=[(n, str(n)) for n in range(1, 9)], yt=[(v, str(v)) for v in (0, 3, 6, 9)], xaxis_at=0, grid=True, tsize=24)
    fs = {'SC': (V.gain_sc, BLUE), 'EGC': (V.gain_egc, GREEN), 'MRC': (V.gain_mrc, RED)}
    for k in which:
        f, c = fs[k]
        p.path([(n, V.db(f(n))) for n in range(1, 9)], color=c, width=4.5)
        for n in range(1, 9): p.dot(n, V.db(f(n)), c, 7)
        p.text(8, V.db(f(8)), k, 26, 'start', c, dx=14, dy=8, weight=700)
    s = p.svg() + lab(120 + (w - 270) / 2, h - 28, 'number of branches N', 26, color=INK, weight=600) + lab(120, 22, 'average SNR gain over one branch (dB)', 26, 'start', NAVY, 700)
    return svg(w, h, s, 'Average SNR gain in dB against the number of branches for ' + ', '.join(which), scale=0.97)


def fig_mrc():
    W, H = 1640, 530
    s = ''
    amps = [1.0, 0.65, 0.35]
    angs = [0.5, 2.1, -1.4]
    cols = [BLUE, RED, GREEN]
    # panel 1: arrows with different phases
    for pi_, (title, cx) in enumerate((('1  Branch signals have different phases', 270), ('2  Turn them to the same phase', 820), ('3  Weight by strength, then add: the SNRs add', 1370))):
        s += lab(cx, 40, title, 25, color=NAVY, weight=700)
    for a, g, c in zip(amps, angs, cols):
        s += f'<line x1="270" y1="300" x2="{270+170*a*math.cos(g):.1f}" y2="{300-170*a*math.sin(g):.1f}" stroke="{c}" stroke-width="7"/>' + arrowhead(270 + 170 * a * math.cos(g), 300 - 170 * a * math.sin(g), math.cos(g), -math.sin(g), c, 20)
        s += f'<line x1="820" y1="300" x2="{820+170*a:.1f}" y2="300" stroke="{c}" stroke-width="7" transform="translate(0 {-0*0})"/>' if False else ''
    for k, (a, c) in enumerate(zip(amps, cols)):
        y = 200 + k * 55
        s += f'<line x1="640" y1="{y}" x2="{640+250*a:.1f}" y2="{y}" stroke="{c}" stroke-width="9"/>' + arrowhead(640 + 250 * a, y, 1, 0, c, 20)
    s += f'<line x1="640" y1="170" x2="640" y2="345" stroke="{GREY}" stroke-width="2" stroke-dasharray="6 5"/>'
    s += lab(820, 395, 'same direction, different strengths', 26, color=INK, weight=600)
    # panel 3: stacked SNR bar: gamma = a^2
    x0, base = 1290, 440
    top = base
    for k, (a, c) in enumerate(zip(amps, cols)):
        hh = 200 * a * a
        s += f'<rect x="{x0}" y="{top-hh:.1f}" width="150" height="{hh:.1f}" fill="{c}" stroke="#FFFFFF" stroke-width="2"/>'
        top -= hh
    s += f'<line x1="{x0-15}" y1="{base}" x2="{x0+165}" y2="{base}" stroke="{INK}" stroke-width="2.5"/>'
    s += lab(x0 + 75, 125, 'SNR out', 26, color=NAVY, weight=700) + lab(x0 + 75, 482, '= sum of the branch SNRs', 26, color=INK, weight=700) + lab(x0 + 75, 512, 'each branch adds strength × strength', 22, color=GREY, weight=600)
    for k, (a, c) in enumerate(zip(amps, cols)):
        s += lab(x0 + 175, base - sum(200 * q * q for q in amps[:k]) - 100 * a * a + 8, f'branch {k+1}', 24, 'start', c, 700)
    s += lab(270, 395, 'different directions', 26, color=INK, weight=600)
    return svg(W, H, s, 'Maximal-ratio combining in three steps: arrows with different phases, the same arrows turned to one direction and added, and a stacked bar showing that the output SNR is the sum of the branch SNRs', scale=0.97)


def fig_mrc_traces():
    ts, p1, p2 = branches()
    series = [([(t, dbv(a)) for t, a in zip(ts, p1)], '#9FB6E3', 2.5), ([(t, dbv(b)) for t, b in zip(ts, p2)], '#E7A0AC', 2.5),
              ([(t, dbv(a + b)) for t, a, b in zip(ts, p1, p2)], RED, 5)]
    s = trace_plot(series, [('branch 1', '#6C8FD0'), ('branch 2', '#D2707F'), ('MRC', RED)])
    return svg(1640, 470, s, 'Two faint branch SNR traces and the bold maximal-ratio output, which is above both and rarely dips', scale=0.97)


def fig_egc():
    W, H = 1000, 460
    amps = [1.0, 0.65, 0.35]
    cols = [BLUE, RED, GREEN]
    s = lab(500, 40, 'after the phases are aligned: add the amplitudes, equal weights', 26, color=NAVY, weight=700)
    x = 140
    for k, (a, c) in enumerate(zip(amps, cols)):
        s += f'<line x1="{x:.1f}" y1="{150+k*60}" x2="{x+250*a:.1f}" y2="{150+k*60}" stroke="{c}" stroke-width="9"/>' + arrowhead(x + 250 * a, 150 + k * 60, 1, 0, c, 20)
        x += 250 * a
    s += f'<line x1="140" y1="360" x2="{140+250*sum(amps):.1f}" y2="360" stroke="{NAVY}" stroke-width="9"/>' + arrowhead(140 + 250 * sum(amps), 360, 1, 0, NAVY, 20)
    s += lab(140, 415, 'sum of amplitudes, then the noise of all branches adds too', 24, 'start', INK, 600)
    return svg(W, H, s, 'Three co-phased arrows of different lengths and below them their sum, equal-gain combining adds the lengths with equal weights', scale=0.97)


def fig_four():
    ts, p1, p2 = branches()
    series = [([(t, dbv(a)) for t, a in zip(ts, p1)], '#9FB6E3', 3),
              ([(t, dbv(max(a, b))) for t, a, b in zip(ts, p1, p2)], BLUE, 3.5),
              ([(t, dbv((math.sqrt(a) + math.sqrt(b)) ** 2 / 2)) for t, a, b in zip(ts, p1, p2)], GREEN, 3.5),
              ([(t, dbv(a + b)) for t, a, b in zip(ts, p1, p2)], RED, 4)]
    s = trace_plot(series, [('one branch', '#6C8FD0'), ('selection', BLUE), ('equal gain', GREEN), ('max. ratio', RED)])
    return svg(1640, 470, s, 'One branch trace and the outputs of selection, equal-gain and maximal-ratio combining on the same two fading branches: the combined traces are higher and fade less', scale=0.97), p1, p2


def fig_ber_n(ns=(1, 2, 4), marks=False, w=1000, h=620, extra=()):
    xr = (0, 40)
    p = ber_axes(110, 40, w - 260, h - 130, xr=xr, lo=-6, xstep=10, tsize=24, xlabel='average SNR per bit and branch (dB)')
    cols = {1: RED, 2: BLUE, 4: GREEN, 3: SKY, 8: NAVY}
    ber_path(p, V.ber_bpsk, xr, GREY, width=3, dash='9 7')
    p.text(11.2, -4.6, 'AWGN', 24, 'start', GREY, weight=700)
    for n in ns:
        ber_path(p, lambda g, n=n: V.mrc_bpsk(g, n), xr, cols[n])
        gx = {1: 32, 2: 18, 4: 9.6, 8: 5}[n]
        p.text(V.N_MRC[n][1e-5] if n > 1 else 36, -5.55 if n > 1 else -1.5, f'N = {n}', 26, 'end' if n == 1 else 'start', cols[n], dx=-8 if n == 1 else 10, weight=700)
    if marks:
        for n in ns:
            a = V.N_MRC[n][1e-3]
            readoff(p, a, 1e-3, cols[n], f'{a:.1f}', dx=-10, dy=-12, anchor='end') if False else readoff(p, a, 1e-3, cols[n], None)
    return svg(w, h, p.svg(), 'Bit error rate against average SNR per bit and branch in Rayleigh fading with maximal-ratio combining of 1, 2 and 4 branches; the curves move left and steepen with more branches; the AWGN curve is dashed', scale=0.97)


def fig_gain_read():
    W, H = 1000, 620
    xr = (0, 50)
    p = ber_axes(110, 40, W - 260, H - 130, xr=xr, lo=-6, xstep=10, tsize=24, xlabel='average SNR per bit and branch (dB)')
    cols = {1: RED, 2: BLUE, 4: GREEN}
    for n in (1, 2, 4):
        ber_path(p, lambda g, n=n: V.mrc_bpsk(g, n), xr, cols[n])
    yv = -3
    for n in (1, 2, 4):
        a = V.N_MRC[n][1e-3]
        p.vline(a, color=cols[n], dash='6 5', width=2, y0=-6, y1=yv); p.dot(a, yv, cols[n], 8)
    p.hline(yv, color=NAVY, dash='7 6', width=2, x0=0, x1=V.N_MRC[1][1e-3])
    for n0, n1, off in ((1, 2, -58), (2, 4, -58)):
        a, b = V.N_MRC[n0][1e-3], V.N_MRC[n1][1e-3]
        y = p.Y(yv) - 26 if n0 == 1 else p.Y(yv) + 36
        p.raw(f'<line x1="{p.X(b)+8:.1f}" x2="{p.X(a)-8:.1f}" y1="{y:.1f}" y2="{y:.1f}" stroke="{NAVY}" stroke-width="4"/>' + arrowhead(p.X(b) + 6, y, -1, 0, NAVY, 14) + arrowhead(p.X(a) - 6, y, 1, 0, NAVY, 14))
        p.raw(lab((p.X(a) + p.X(b)) / 2, y - 12 if n0 == 1 else y + 32, f'{a-b:.1f} dB', 26, color=NAVY, weight=700))
    for n in (1, 2, 4):
        p.text(V.N_MRC[n][1e-3], -6, f'{V.N_MRC[n][1e-3]:.1f}', 24, 'middle', cols[n], dy=-8 if False else -10, weight=700)
    return svg(W, H, p.svg(), 'Maximal-ratio BER curves for 1, 2 and 4 branches with the SNR needed at a BER of 1e-3 read off: 24.0, 11.1 and 4.0 dB, and the savings of 12.9 dB and 7.1 dB between them', scale=0.97)


def fig_returns():
    W, H = 1000, 560
    ns = (1, 2, 4, 8)
    p = Plot(130, 60, 780, 360, (0.4, 4.6), (-5, 30), xname='', yname='', xt=[(i + 1, str(n)) for i, n in enumerate(ns)], yt=[(0, '0'), (10, '10'), (20, '20'), (30, '30')], xaxis_at=-5, grid=True, tsize=26)
    s = ''
    prev = None
    for i, n in enumerate(ns):
        v = V.N_MRC[n][1e-3]
        x0, x1 = p.X(i + 1 - 0.2), p.X(i + 1 + 0.2)
        ya, yb = (p.Y(v), p.Y(0)) if v >= 0 else (p.Y(0), p.Y(v))
        s += f'<rect x="{x0:.1f}" y="{ya:.1f}" width="{x1-x0:.1f}" height="{yb-ya:.1f}" fill="{[RED, BLUE, GREEN, NAVY][i]}"/>'
        s += lab(p.X(i + 1), (p.Y(v) - 12) if v >= 0 else (p.Y(v) + 30), f'{v:.1f} dB'.replace('-', '−'), 26, color=INK, weight=700)
        if prev is not None:
            s += lab(p.X(i + 0.5), p.Y(max(prev, 0)) + 34, f'−{prev-v:.1f} dB'.replace('-', '−') if False else f'−{prev-v:.1f} dB', 24, color=RED, weight=700)
        prev = v
    s = p.svg() + s + lab(130 + 390, 480, 'number of branches N (maximal-ratio combining)', 26, color=INK, weight=600) + lab(130, 30, 'SNR per branch needed for a BER of 10⁻³ (dB)', 26, 'start', NAVY, 700)
    return svg(W, H, s, 'Bars of the SNR needed for a BER of 1e-3 with 1, 2, 4 and 8 branches: 24.0, 11.1, 4.0 and minus 0.7 dB; each doubling saves less: 12.9, 7.1 and 4.7 dB', scale=0.97)


def fig_compare2():
    W, H = 1000, 620
    xr = (0, 30)
    p = ber_axes(110, 40, W - 260, H - 130, xr=xr, lo=-6, xstep=10, tsize=24, xlabel='average SNR per bit and branch (dB)')
    ber_path(p, V.rayleigh_bpsk, xr, GREY, width=3, dash='9 7')
    for fn, c in ((lambda g: V.sc_bpsk(g, 2), BLUE), (V.egc2_bpsk, GREEN), (lambda g: V.mrc_bpsk(g, 2), RED)):
        ber_path(p, fn, xr, c, n=60)
    p.text(24, -2.2, '1 branch', 24, 'start', GREY, weight=700)
    for nm, a, c, dy in (('SC', V.N_SC[2][1e-3], BLUE, -4), ('EGC', V.N_EGC2[1e-3], GREEN, 0), ('MRC', V.N_MRC[2][1e-3], RED, 4)):
        p.dot(a, -3, c, 8)
    p.hline(-3, color=NAVY, dash='7 6', width=2, x0=0, x1=V.N_SC[2][1e-3])
    p.text(V.N_SC[2][1e-3], -3, 'SC', 26, 'start', BLUE, dx=34, dy=-36, weight=700)
    p.text(V.N_EGC2[1e-3], -3, 'EGC', 26, 'middle', GREEN, dy=44, weight=700)
    p.text(V.N_MRC[2][1e-3], -3, 'MRC', 26, 'end', RED, dx=-30, dy=-36, weight=700)
    return svg(W, H, p.svg(), 'BER curves for two branches with selection, equal-gain and maximal-ratio combining, and one branch dashed; the three two-branch curves lie close together, within about 1.5 dB', scale=0.97)


def fig_one_page():
    W, H = 1640, 560
    cols = [('Modulation', BLUE, [('bits → symbols', 'BPSK, QPSK, 16-QAM'), ('noise smears the points', 'BER falls like a waterfall'), ('more bits per symbol', f'{V.N_AWGN["16-QAM"][1e-3]-V.N_AWGN["QPSK"][1e-3]:.1f} dB more SNR at 10⁻³'), ('SNR in dB, per bit', 'compare at equal SNR per bit')]),
            ('Fading penalty', RED, [('SNR follows the fade', 'BER jumps in every fade'), ('deep fades dominate', '1 % of the time, 75 % of the errors'), ('Rayleigh curve is slow', '+10 dB → BER ÷ 10'), ('outage and fading penalty', f'{V.N_RAY["QPSK"][1e-3]-V.N_AWGN["QPSK"][1e-3]:.0f} dB at 10⁻³')]),
            ('Diversity cure', GREEN, [('copies that fade independently', 'space, time, frequency, polarization'), ('select, add equally, add by weight', 'SC, EGC, MRC'), ('diversity gain from the curves', f'{V.EX5["save"]:.1f} dB with 2 branches'), ('diminishing returns', 'the first branches matter most')])]
    s = ''
    for k, (t, c, items) in enumerate(cols):
        x = 30 + k * 545
        s += f'<rect x="{x}" y="40" width="520" height="470" rx="14" fill="{LIGHT}" stroke="{c}" stroke-width="2.5"/>' + lab(x + 260, 90, t, 32, color=c, weight=700)
        for j, (a, b) in enumerate(items):
            y = 130 + j * 92
            s += f'<rect x="{x+25}" y="{y}" width="470" height="68" rx="9" fill="#FFFFFF" stroke="{c}" stroke-width="2"/>' + lab(x + 260, y + 30, a, 25, color=INK, weight=700) + lab(x + 260, y + 58, b, 22, color=GREY)
            if j < len(items) - 1: s += wire(x + 260, y + 68, x + 260, y + 92, c)
        if k < 2: s += wire(x + 522, 275, x + 543, 275, NAVY)
    return svg(W, H, s, 'Chapter summary in three columns: modulation (symbols, noise, BER curves, SNR in dB), the fading penalty (BER follows the fade, deep fades dominate, slow Rayleigh curve, outage) and the diversity cure (independent copies, three combiners, diversity gain, diminishing returns)', scale=0.97)


# ---------------------------------------------------------------- slides
def build():
    out = [opener(4, EB4, 'Several branches, one detector: three ways to merge them.')]

    body = ('<div class="stage">' + fig_receiver()
            + '<p class="ann f" style="margin-top:6px">$N$ antennas feed one <b>combiner</b>, and the combiner feeds one detector. The three classic rules differ in how much they ask of the receiver.</p></div>')
    out.append(slide(EB4, 'One receiver, N branches', body, aside='Learns: receive diversity structure and the three combiner rules (course plan Week 7). Goldsmith 2005 Ch 7; Ottawa Lecture 11. Transmit diversity is not covered in this course.'))

    body = ('<div class="stage">' + fig_sc()
            + '<p class="ann f" style="margin-top:6px">Selection combining (SC): at each moment the receiver uses the branch with the <b>largest SNR</b> and ignores the others. The output follows the upper edge of the branches.</p></div>')
    out.append(slide(EB4, 'Selection combining', body, st='Simulated', aside='Learns: SC output SNR = largest branch SNR. Rule allowed on the slide as words (course plan names selection combining). Two independent branches, common.Channel seeds 5 and 21, 3 Hz Doppler, average 20 dB.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1000px 1fr;gap:30px;align-items:center">'
            + f'<div>{gain_curves(("SC",))}</div><div>'
            + '<p class="lead" style="font-size:30px">Selection raises the <b>average</b> SNR by 1.8 dB with 2 branches and 3.2 dB with 4.</p>'
            + '<p class="ann f" style="margin-top:14px">The average gain is modest. The real benefit is <b>fewer deep fades</b>: the output is low only when every branch is low.</p>'
            + '<p class="ann f" style="margin-top:10px">Hardware is simple: one receiver chain, a power meter and a switch. No phase estimate is needed.</p>'
            + '</div></div></div>')
    out.append(slide(EB4, 'What selection gains', body, aside=f'Learns: average output SNR of selection over independent Rayleigh branches is the single-branch average times (1 + 1/2 + ... + 1/N) (values.gain_sc): N = 2 {V.GAIN_DB["SC"][2]:.2f} dB, N = 4 {V.GAIN_DB["SC"][4]:.2f} dB. Checked by simulation in values.py. Assumes equal average SNR and noise power on every branch.'))

    body = ('<div class="stage">' + fig_mrc()
            + '<p class="ann f" style="margin-top:6px">Maximal-ratio combining (MRC): turn every branch to the same phase, give each branch a weight in proportion to its strength, and add. The weight is proportional to the branch strength (equal noise on every branch), so strong branches count more and weak ones hurt less. <b>The output SNR is the sum of the branch SNRs</b> (as linear ratios).</p></div>')
    out.append(slide(EB4, 'Maximal-ratio combining', body, aside='Learns: MRC output SNR = sum of branch SNRs (Goldsmith 2005 Ch 7). It is the best linear combiner when noise is equal and independent on every branch. Needs the phase and the strength of every branch: a channel estimate per branch (pilots, Chapter 2).'))

    body = ('<div class="stage">' + fig_mrc_traces()
            + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:30px;margin-top:8px"><p class="ann f">Two branches: the MRC output sits above both and has far shallower dips.</p>'
            + f'<p class="ann f">Average SNR gain over one branch: <b>3 dB with N = 2</b>, <b>6 dB with N = 4</b>: it is the number of branches in dB.</p></div></div>')
    out.append(slide(EB4, 'What maximal-ratio gains', body, st='Simulated', aside=f'Learns: average output SNR of MRC = N times the branch average (values.gain_mrc): N = 2 {V.GAIN_DB["MRC"][2]:.2f} dB, N = 4 {V.GAIN_DB["MRC"][4]:.2f} dB. Branch traces as on the selection slide; MRC trace = 10 log10 of the sum of the branch powers. Checked by simulation in values.py.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1000px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_egc()}</div><div>'
            + '<p class="lead" style="font-size:30px">Equal-gain combining (EGC): align the phases and add with <b>equal weights</b>.</p>'
            + '<p class="ann f" style="margin-top:14px">No strength estimate is needed, only the phases. It loses a little to MRC because weak branches add their noise at full weight.</p>'
            + f'<p class="ann f" style="margin-top:10px">Average SNR gain: <b>{V.GAIN_DB["EGC"][2]:.1f} dB</b> with N = 2 and <b>{V.GAIN_DB["EGC"][4]:.1f} dB</b> with N = 4, between selection and MRC.</p>'
            + '</div></div></div>')
    out.append(slide(EB4, 'Equal-gain combining', body, aside=f'Learns: EGC co-phases and adds with equal weights. Average gain 1 + (N-1) pi/4 (values.gain_egc, Goldsmith 2005 Ch 7) for independent Rayleigh branches: N = 2 {V.GAIN_DB["EGC"][2]:.2f} dB, N = 4 {V.GAIN_DB["EGC"][4]:.2f} dB. Checked by simulation in values.py.'))

    f4, _, _ = fig_four()
    body = ('<div class="stage">' + f4
            + '<p class="ann f" style="margin-top:6px">The same two branches, four outputs. Maximal ratio is always at or above the others. Selection and equal gain are close; each is the better of the two at some moments, and both are better than one branch.</p></div>')
    out.append(slide(EB4, 'Three combiners, same branches', body, st='Simulated', aside='Learns: compare the three combiners on identical branches. EGC trace = (sqrt p1 + sqrt p2)^2 / 2; MRC = p1 + p2; SC = max(p1, p2); p = branch power relative to its average, SNR = 20 dB + 10 log10(...).'))

    sc2, eg2, mr2 = V.N_SC[2][1e-3], V.N_EGC2[1e-3], V.N_MRC[2][1e-3]
    one = V.N_MRC[1][1e-3]
    rows = [['<b>SC</b>', 'a power meter per branch, one receiver chain', f'{V.GAIN_DB["SC"][2]:.1f} dB', f'{one-sc2:.1f} dB'],
            ['<b>EGC</b>', 'phase of every branch', f'{V.GAIN_DB["EGC"][2]:.1f} dB', f'{one-eg2:.1f} dB'],
            ['<b>MRC</b>', 'phase and strength of every branch', f'{V.GAIN_DB["MRC"][2]:.1f} dB', f'{one-mr2:.1f} dB']]
    body = ('<div class="stage">' + table(rows, ['Combiner', 'What it needs', 'Average SNR gain, N = 2', 'Diversity gain at BER 10⁻³, N = 2'], [200, 620, 380, 440], 30)
            + '<p class="ann f" style="margin-top:22px">Two different gains: the <b>average SNR gain</b> is how much the mean SNR rises; the <b>diversity gain</b> is how many dB the link saves at a given BER, and it is larger because deep fades become rare. Independent Rayleigh branches with equal average SNR and equal noise are assumed.</p>'
            + '<p class="ann f" style="margin-top:10px">Practical choice: phones use MRC-like combining, because the extra channel estimates are available anyway. Selection is the cheapest and still useful.</p></div>')
    out.append(slide(EB4, 'Which combiner?', body, aside=f'Learns: what each combiner needs and what it gives. values: average gains {V.GAIN_DB}; BER 1e-3 SNR needed with 2 branches: SC {sc2:.2f} dB, EGC {eg2:.2f} dB, MRC {mr2:.2f} dB against {one:.2f} dB for one branch. EGC with N = 2 uses the closed form of Goldsmith 2005 Ch 7; SC by numerical averaging; all three checked by Monte Carlo.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1020px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_ber_n()}</div><div>'
            + '<p class="lead" style="font-size:30px">More branches move the curve to the <b>left</b> and make it <b>steeper</b>.</p>'
            + li('<b>N = 1</b>: the slow Rayleigh slope.')
            + li('<b>N = 2, 4</b>: the curve bends towards the AWGN waterfall.')
            + li('AWGN (dashed) is the limit with a perfectly steady channel, but diversity can even beat it per branch, because the output adds the energy of every branch.')
            + '</div></div></div>')
    out.append(slide(EB4, 'BER with 1, 2 and 4 branches', body, aside='Learns: BPSK BER with N-branch MRC in i.i.d. Rayleigh fading, SNR per bit per branch (values.mrc_bpsk, Goldsmith 2005 Ch 7). AWGN curve shown for reference. With N = 4 the curve is left of AWGN because the combined SNR is four times larger. N = 1, 2 and 4 checked by Monte Carlo at selected points; N = 8 at one point.'))

    n1, n2, n4 = (V.N_MRC[n][1e-3] for n in (1, 2, 4))
    rows = [[f'{n}', f'{V.N_MRC[n][1e-3]:.1f} dB', f'{one-V.N_MRC[n][1e-3]:.1f} dB' if n > 1 else '–', f'{V.N_MRC[n][1e-5]:.1f} dB'] for n in (1, 2, 4)]
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1020px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_gain_read()}</div><div>'
            + '<p class="lead" style="font-size:30px"><b>Diversity gain</b> = the SNR saved at the same BER. Read it off along a horizontal line.</p>'
            + table(rows, ['N', 'needed at 10⁻³', 'diversity gain', 'needed at 10⁻⁵'], [90, 220, 230, 220], 27)
            + '<p class="ann f" style="margin-top:16px">With $N$ branches the BER falls about $N$ decades for every +10 dB at high SNR: the more branches, the steeper the line. A lower target BER gives a larger diversity gain.</p>'
            + '<p class="ann f" style="margin-top:10px">Words differ between books: the slope $N$ is the <b>diversity order</b>. Goldsmith calls the slope the diversity gain and the rise in mean SNR the <b>array gain</b>.</p>'
            + '</div></div></div>')
    out.append(slide(EB4, 'Reading the diversity gain', body, aside=f'Learns: diversity gain read from the curves, MRC, BPSK or QPSK, i.i.d. Rayleigh. values.N_MRC at 1e-3: {n1:.2f}, {n2:.2f}, {n4:.2f} dB; savings {n1-n2:.1f} and {n2-n4:.1f} dB (total {n1-n4:.1f} dB with 4 branches). At 1e-5: {V.N_MRC[1][1e-5]:.1f}, {V.N_MRC[2][1e-5]:.1f}, {V.N_MRC[4][1e-5]:.1f} dB. Slope rule N decades per 10 dB is a high-SNR approximation. Terms: here diversity gain = SNR saved at a target BER (course plan); Goldsmith uses diversity gain for the slope and array gain for the mean-SNR rise.', k=0.95))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1000px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_returns()}</div><div>'
            + '<p class="lead" style="font-size:30px">Each doubling of the branches saves <b>less</b>.</p>'
            + '<p class="ann f" style="margin-top:14px">Going from 1 to 2 branches saves 12.9 dB, from 2 to 4 only 7.1 dB, from 4 to 8 only 4.7 dB. The first extra antenna is worth the most. (A negative dB value means a linear SNR below one: with 8 branches the link works even when each branch alone is weaker than the noise.)</p>'
            + '<p class="ann f" style="margin-top:10px">Real branches are often <b>correlated</b> (close antennas, one dominant path). Then the gain is smaller than these bars.</p>'
            + '</div></div></div>')
    out.append(slide(EB4, 'Diminishing returns', body, aside=f'Learns: gain per doubling falls: values.N_MRC at 1e-3: {V.N_MRC[1][1e-3]:.1f}, {V.N_MRC[2][1e-3]:.1f}, {V.N_MRC[4][1e-3]:.1f}, {V.N_MRC[8][1e-3]:.1f} dB (N = 8 checked at one Monte Carlo point). Independent equal-power Rayleigh branches.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1020px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_compare2()}</div><div>'
            + '<p class="lead" style="font-size:30px">With two branches the three combiners are <b>close</b>.</p>'
            + f'<p class="ann f" style="margin-top:14px">At $10^{{-3}}$: SC needs {sc2:.1f} dB, EGC {eg2:.1f} dB, MRC {mr2:.1f} dB. The best and the worst are only <b>{sc2-mr2:.1f} dB</b> apart, while one branch needs {one:.0f} dB.</p>'
            + '<p class="ann f" style="margin-top:10px">Most of the benefit comes from having a second independent branch, not from the combiner.</p>'
            + '</div></div></div>')
    out.append(slide(EB4, 'SC, EGC and MRC compared', body, aside=f'Learns: values.N_SC {sc2:.2f}, values.N_EGC2 {eg2:.2f}, values.N_MRC[2] {mr2:.2f} dB at 1e-3 for BPSK, N = 2; one branch {one:.2f} dB. SC, EGC and MRC two-branch BERs each checked by Monte Carlo (values.py).'))

    # Example 5
    sv = V.EX5['save']; rg = V.EX5['range']
    stmt = 'A cell edge link in Rayleigh fading is limited by BER $10^{-3}$. The receiver adds a second antenna with maximal-ratio combining. The path-loss exponent is 3.'
    qs = [('a', 'How many dB of SNR does the second antenna save?', True), ('b', 'By what factor can the distance grow (Chapter 1: log-distance path loss)?', True)]
    sol = (solhead()
           + f'<div class="f" style="margin-top:6px">{fig_gain_read().replace("scale", "scale")}</div>'
           + f'<p class="ann f" style="margin-top:6px"><b>(a)</b> From the curves: {n1:.1f} dB with one branch, {n2:.1f} dB with two: <b>{sv:.1f} dB</b> saved.</p>'
           + f'<p class="ann f" style="margin-top:6px"><b>(b)</b> Path loss grows by $10\\,n$ dB per decade of distance, so {sv:.1f} dB buys a factor $10^{{{sv:.1f}/30}}$ ≈ <b>{rg:.1f}×</b> more distance.</p>')
    out.append(example(EB4, 'How much farther can we go?', 'Example 5', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.85))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 5. values.EX5: saving {sv:.2f} dB; range factor 10^(saving / (10 n)) = {rg:.2f} for n = 3. Reuses the log-distance rule of Chapter 1; the saving is read from the curves. Same link budget otherwise; shadowing ignored.</aside>')

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_demo_preview_wrap()}</div><div>'
            + '<p class="lead" style="font-size:30px">Run <b>demos/ch3_diversity.py</b>.</p>'
            + li('Pick SC, EGC or MRC and add branches: how does the output trace change?')
            + li('Raise the correlation: what happens to the gain?')
            + li('Read the BER at a chosen SNR from the curve.')
            + '</div></div></div>')
    out.append(slide(EB4, 'Combining branches', body, st='Demo', aside='Demo slide. Answers: with each extra branch the output has fewer deep dips; with correlation near 1 the branches fade together and the gain disappears; BER readings agree with the curves of this section.'))

    rows = [[f'<b>N = {n}</b>, MRC', '', '', ''] for n in (1, 2, 4)] + [['<b>N = 2</b>, selection', '', '', '']]
    body = ('<div class="stage"><p class="lead" style="font-size:32px">Use the BER curves of Week 7. Work in pairs, 10 minutes.</p>'
            + '<p class="ann" style="margin-top:10px">(1) Read the SNR per branch needed for a BER of $10^{-3}$. (2) Compute the diversity gain over one branch. (3) Does the link work with an average SNR of <b>8 dB</b> per branch?</p>'
            + f'<div style="margin-top:14px">{table(rows, ["Receiver", "SNR needed (dB)", "Diversity gain (dB)", "Works at 8 dB?"], [440, 330, 360, 300], 32)}</div></div>')
    key = f'N=1: {n1:.1f} dB, none, no; N=2 MRC: {n2:.1f} dB, {n1-n2:.1f} dB, no; N=4 MRC: {n4:.1f} dB, {n1-n4:.1f} dB, yes; N=2 SC: {sc2:.1f} dB, {n1-sc2:.1f} dB, no'
    out.append(slide(EB4, 'Read the curves', body, st='Practice', aside=f'Practice. Answer key (values.PRACT, BER 1e-3, BPSK or QPSK, i.i.d. Rayleigh): {key}. N = 3 would need {V.N_MRC[3][1e-3]:.1f} dB and also works at 8 dB. Readings within 1 dB are accepted.'))

    out.append(summary_slide(EB4, EB4, [
        ('Three rules', '<p class="lead" style="font-size:32px">SC takes the strongest branch. EGC aligns phases and adds equally. MRC aligns phases, weights by strength and adds: the SNRs add.</p>'),
        ('Average SNR gain', '<p class="lead" style="font-size:32px">N = 2: SC 1.8 dB, EGC 2.5 dB, MRC 3.0 dB. N = 4: 3.2, 5.3, 6.0 dB.</p>'),
        ('Diversity gain', '<p class="lead" style="font-size:32px">Read at a target BER: 12.9 dB for two branches at $10^{-3}$, much more than the average gain, because deep fades become rare.</p>'),
        ('Limits', '<p class="lead" style="font-size:32px">Each doubling saves less, and correlated branches give less. Most of the gain comes from the second branch.</p>')],
        'confusing the two gains: 3 dB is how much the average SNR rises with two MRC branches; 12.9 dB is how much SNR the link saves at BER $10^{-3}$.'))

    out.append(slide('Chapter 3', 'Chapter 3 in one page', '<div class="stage">' + fig_one_page()
                     + '<p class="ann f" style="margin-top:20px">Diversity fights fading in time and space. Chapter 4 turns to the other effect of Chapter 2, delay spread, with equalization and OFDM.</p></div>',
                     cls='dark', aside='Chapter summary: modulation, the fading penalty and the diversity cure.'))
    return out


def fig_demo_preview_wrap():
    from sec_c import fig_demo_preview
    return fig_demo_preview()
