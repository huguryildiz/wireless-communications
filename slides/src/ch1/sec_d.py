"""Chapter 1, Section 4: shadowing and coverage (Week 3), and the chapter summary."""
import math, random
from lib import *
import values as N
from sec_b import table

EB4 = 'Shadowing and coverage'
LIGHT, PINK = '#EEF2FA', '#FBE6E9'


def f1(x):
    return f'{x:.1f}'.replace('-', '−')


def li(t):
    return f'<p class="li f"><span class="sq">■</span><span>{t}</span></p>'


def ticks(lo, hi, step):
    return [(v, f'{v}'.replace('-', '−')) for v in range(lo, hi + 1, step)]


# simulated measurements: n = 3.5, sigma = 8 dB, fixed seed (labelled as simulated on the slides)
SIG = 8.0
_rng = random.Random(11)
MEAN = lambda u: -50 - 35 * (u - 2)                                    # dBm at 10^u metres, 100 m reference
DATA = [(u, MEAN(u) + _rng.gauss(0, SIG)) for u in [2 + 1.7 * _rng.random() for _ in range(260)]]


def bell(z):
    return math.exp(-z * z / 2) / math.sqrt(2 * math.pi)


# ---------------------------------------------------------------- figures
def fig_radius():
    e = N.EX3
    W, H = 1300, 470
    p = Plot(140, 40, 960, 360, (2, 4), (60, 160), xname='distance', yname='path loss (dB)',
             xt=[(2, '100 m'), (3, '1 km'), (4, '10 km')], yt=ticks(60, 160, 20), xaxis_at=60, grid=True)
    p.curve(lambda u: N.logdist(10 ** u, e['d0'], e['L0'], e['n']), 2, 4, color=BLUE, width=4.5)
    p.hline(e['Lmax'], color=RED, dash='10 8', width=2.5)
    p.text(2.05, e['Lmax'] + 4, f'allowed loss {e["Lmax"]:.0f} dB', 26, 'start', RED, weight=600)
    u = math.log10(e['R'])
    p.vline(u, y0=60, y1=e['Lmax'], color=RED, dash='6 6')
    p.dot(u, e['Lmax'], RED, 10)
    p.text(u, 70, f'*R* ≈ {e["R"]/1000:.1f} km', 26, 'start', RED, weight=700, dx=14)
    p.text(2.6, 115, '*n* = 3.5: 35 dB per decade', 26, 'start', BLUE, weight=600)
    return svg(W, H, p.svg(), f'Log-distance path loss with n = 3.5 crossing the allowed loss of 135 dB at about {e["R"]/1000:.1f} km', scale=0.95)


def fig_scatter(band=False):
    W, H = 1500, 470
    p = Plot(140, 40, 1200, 360, (2, 3.7), (-130, -30), xname='distance', yname='received power (dBm)',
             xt=[(2, '100 m'), (2.5, '300 m'), (3, '1 km'), (3.5, '3 km')], yt=ticks(-130, -30, 20), xaxis_at=-130)
    if band:
        pts = [(2, MEAN(2) + SIG), (3.7, MEAN(3.7) + SIG), (3.7, MEAN(3.7) - SIG), (2, MEAN(2) - SIG)]
        p.path(pts, color=BLUE, width=0, fill=BLUE, opacity=0.15)
    for u, v in DATA:
        p.dot(u, v, '#8A9BC4', 5)
    p.curve(MEAN, 2, 3.7, color=NAVY, width=5)
    p.text(3.68, MEAN(3.68) + 14, 'mean line', 26, 'end', NAVY, weight=700)
    if band:
        p.text(2.05, MEAN(2.05) + SIG + 6, '± σ: about two in three points', 24, 'start', BLUE, weight=600)
    p.text(3.68, -36, 'simulated data, σ = 8 dB', 24, 'end', GREY)
    return svg(W, H, p.svg(), 'Scatter of simulated received power against log distance around a straight mean line; the points spread several dB above and below the line', scale=0.95)


def fig_hist():
    W, H = 1100, 460
    res = [v - MEAN(u) for u, v in DATA]
    p = Plot(80, 40, 760, 340, (-28, 28), (0, 0.06), xname='dB from mean', xt=[(v, f'{v}'.replace('-', '−')) for v in range(-24, 25, 8)], xaxis_at=0, yaxis_at=-28)
    bw = 4
    for k in range(-7, 7):
        a = k * bw
        c = sum(1 for r in res if a <= r < a + bw) / (len(res) * bw)
        p.raw(f'<rect x="{p.X(a)+1:.1f}" y="{p.Y(c):.1f}" width="{p.X(a+bw)-p.X(a)-2:.1f}" height="{p.Y(0)-p.Y(c):.1f}" fill="#B9C3DA"/>')
    p.curve(lambda x: bell(x / SIG) / SIG, -28, 28, color=RED, width=4)
    p.text(10, 0.045, 'Gaussian, σ = 8 dB', 26, 'start', RED, weight=700)
    return svg(W, H, p.svg(), 'Histogram of the scatter around the mean line in dB, with a Gaussian bell curve of standard deviation 8 dB on top')


def fig_tail(z=1.0, label='threshold'):
    W, H = 1100, 440
    p = Plot(80, 40, 940, 320, (-4, 4), (0, 0.45), xaxis_at=0, xt=[(0, 'mean'), (-z, label)])
    p.area(bell, -4, -z, color=PINK)
    p.curve(bell, -4, 4, color=NAVY, width=4)
    p.vline(-z, y0=0, y1=0.42, color=RED, dash='10 8', width=2.5)
    p.raw(f'<line x1="{p.X(-z):.1f}" y1="{p.Y(0.42):.1f}" x2="{p.X(0):.1f}" y2="{p.Y(0.42):.1f}" stroke="{RED}" stroke-width="3"/>'
          + arrowhead(p.X(-z), p.Y(0.42), -1, 0, RED, 14) + arrowhead(p.X(0), p.Y(0.42), 1, 0, RED, 14))
    p.text(-z / 2, 0.435, 'margin *M*', 24, color=RED, weight=700)
    p.text(-z - 0.3, 0.05, 'outage', 26, 'end', RED, weight=700)
    p.text(1.4, 0.3, 'received power in dB', 24, 'start', GREY)
    return svg(W, H, p.svg(), 'Bell curve of received power in dB; the tail below the threshold, a margin M below the mean, is the outage probability')


def fig_margins():
    W, H = 1000, 420
    p = Plot(60, 30, 880, 320, (-3.6, 3.6), (0, 0.45), xaxis_at=0, xt=[(0, 'mean')])
    p.curve(bell, -3.6, 3.6, color=NAVY, width=4)
    for (r, z), c in zip(N.MARGINS.items(), (BLUE, NAVY, RED)):
        p.vline(-z, y0=0, y1=bell(z) + 0.05, color=c, dash='8 6', width=2.5)
        p.text(-z, bell(z) + 0.075, f'{r*100:.0f} %', 24, color=c, weight=700)
    p.text(1.3, 0.3, 'threshold further left', 24, 'start', GREY)
    p.text(1.3, 0.27, '→ less outage', 24, 'start', GREY)
    return svg(W, H, p.svg(), 'Bell curve with three thresholds at 1.28, 1.645 and 2.33 sigma below the mean, for 90, 95 and 99 percent reliability')


def fig_cover_map():
    W, H = 900, 560
    rng = random.Random(5)
    s, cx, cy, R = '', 450, 260, 230
    # grid of cells coloured by received power: mean falls with distance, plus shadowing
    for i in range(46):
        for j in range(26):
            x, y = 15 + i * 19, 15 + j * 19
            r = math.hypot(x - cx, y - cy) + 1
            if r > R + 30: continue
            v = -35 * math.log10(r / 25) + rng.gauss(0, 6)
            ok = v > -35 * math.log10(R / 25)
            s += f'<rect x="{x}" y="{y}" width="17" height="17" fill="{BLUE if ok else RED}" opacity="{0.45 if ok else 0.9}"/>'
    s += f'<circle cx="{cx}" cy="{cy}" r="{R}" fill="none" stroke="{NAVY}" stroke-width="4" stroke-dasharray="14 8"/>'
    s += f'<line x1="{cx}" y1="{cy-60}" x2="{cx}" y2="{cy}" stroke="{NAVY}" stroke-width="6"/><rect x="{cx-9}" y="{cy-84}" width="18" height="34" fill="{RED}"/>'
    s += f'<rect x="{cx-75}" y="{cy+R+14}" width="150" height="36" fill="#FFFFFF"/>' + lab(cx, cy + R + 42, 'cell edge', 26, color=NAVY, weight=700)
    return svg(W, H, s, 'Map around a base station: blue squares receive enough power, red squares do not; red squares appear mostly near the dashed cell edge (simulated)')


def fig_drive():
    W, H = 1000, 460
    rng = random.Random(3)
    s = ''
    for x in (80, 330, 580, 830):
        s += f'<rect x="{x}" y="40" width="170" height="380" fill="#F4F5F9" stroke="#D5D9E6" stroke-width="2"/>'
    route = [(265, 420 - k * 10) for k in range(38)] + [(265 + k * 10, 50) for k in range(50)] + [(765, 60 + k * 10) for k in range(36)]
    for x, y in route:
        d = math.hypot(x - 120, y - 400) + 30
        v = -35 * math.log10(d / 30) + rng.gauss(0, 6)
        c = BLUE if v > -45 else (GOLD if v > -55 else RED)
        s += f'<circle cx="{x}" cy="{y}" r="6" fill="{c}"/>'
    s += f'<line x1="120" y1="420" x2="120" y2="360" stroke="{NAVY}" stroke-width="6"/><rect x="111" y="336" width="18" height="34" fill="{RED}"/>'
    s += lab(500, 452, 'blue strong · gold fair · red weak (simulated drive test)', 22, color=GREY)
    return svg(W, H, s, 'A simulated drive-test route through streets near a base station, with measured points coloured blue, gold or red by signal strength')


def fig_one_page():
    W, H = 1660, 420
    s = ''
    blocks = [('Link budget', 'P_{r} = P_{t} + G_{t} + G_{r} − L', NAVY), ('Path loss', '*L* grows 10*n* dB per decade', BLUE),
              ('Shadowing', 'Gaussian in dB, σ ≈ 4–13 dB', BLUE), ('Margin', '*M* = margin for the reliability', RED)]
    for i, (t, sub, c) in enumerate(blocks):
        x = 30 + i * 410
        s += f'<rect x="{x}" y="80" width="360" height="200" rx="14" fill="#FFFFFF" stroke="{c}" stroke-width="3"/>'
        s += lab(x + 180, 150, t, 34, color=c, weight=700) + lab(x + 180, 210, sub, 24, color=INK)
        if i < 3: s += wire(x + 362, 180, x + 408, 180, c)
    s += lab(830, 360, 'Will the received power stay above the sensitivity often enough?', 32, color=NAVY, weight=700)
    return svg(W, H, s, 'Chapter summary as a chain: link budget, path loss, shadowing, margin, answering whether the received power stays above sensitivity often enough')


# ---------------------------------------------------------------- slides
def build():
    out = [opener(4, EB4)]

    e = N.EX3
    st = Steps()
    stmt = (f'A 900 MHz base station sends {e["Pt"]:.0f} dBm through a {e["Gt"]:.0f} dBi antenna. The mobile antenna is {e["Gr"]:.0f} dBi and needs {f1(e["sens"])} dBm. '
            f'Use the log-distance model with $n = {e["n"]}$ and a free-space reference at $d_0 = {e["d0"]:.0f}$ m ($\\lambda = 0.333$ m). Ignore shadowing.')
    qs = [('a', 'Find the largest loss the link can afford.', True), ('b', 'Find the coverage radius.', True)]
    sol = (solhead()
           + st(f'L_{{\\max}} = {e["Pt"]:.0f} + {e["Gt"]:.0f} + {e["Gr"]:.0f} - ({f1(e["sens"])}) = \\R{{{e["Lmax"]:.0f}\\ \\text{{dB}}}}'.replace('−', '-'), 'link budget solved for $L$', gap=0, size=38)
           + st(f'L(d_0) = 20\\log_{{10}}\\!\\frac{{4\\pi(100)}}{{0.333}} \\approx {e["L0"]:.1f}\\ \\text{{dB}}', 'free space at 100 m, $\\lambda = 0.333$ m', size=38)
           + st(f'10({e["n"]})\\log_{{10}}\\!\\frac{{R}}{{100}} = {e["Lmax"]:.0f} - {e["L0"]:.1f} \\Rightarrow \\log_{{10}}\\!\\frac{{R}}{{100}} = {e["dec"]:.2f}', 'log-distance model', size=38)
           + st(f'R = 100\\times10^{{{e["dec"]:.2f}}} \\approx \\R{{{e["R"]/1000:.1f}\\ \\text{{km}}}}', '', size=38))
    out.append(example(EB4, 'Coverage radius', 'Example 3', 'EXAMPLE', stmt, qs, sol, cols=560))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 3. Script values.py EX3: L0 = {e["L0"]:.2f} dB, decades = {e["dec"]:.3f}, R = {e["R"]:.0f} m.</aside>')
    out.append(slide(EB4, 'Reading the radius from the plot', '<div class="stage">' + fig_radius()
                     + '<p class="ann f" style="margin-top:6px">The radius is where the path-loss line meets the allowed loss. Every 10 dB more of budget moves it out by a factor of $10^{1/n}$, about 1.9 for $n = 3.5$.</p></div>',
                     st='Example 3', aside=f'Same numbers as Example 3: crossing at {e["R"]:.0f} m. 10^(1/3.5) = {10**(1/3.5):.3f}.'))

    out.append(slide(EB4, 'Same distance, different power', '<div class="stage">' + fig_scatter()
                     + '<p class="ann f" style="margin-top:6px">Two mobiles at the same distance can differ by 15 dB or more: one sits behind a building, the other in an open square. This slow variation is <b>shadowing</b>.</p></div>',
                     st='Simulated data', aside='Learns: obstacles make power vary around the path-loss line. Simulated: n = 3.5, sigma = 8 dB, fixed seed; no licensed measured data set yet.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1100px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_hist()}</div><div>'
            + li('Measured in dB, the spread follows a bell curve with standard deviation $\\sigma$.')
            + li('Outdoor studies find $\\sigma$ from about 4 to 13 dB.')
            + li('In watts this is the <b>log-normal</b> distribution; the mean in dB is the median power.')
            + '</div></div></div>')
    out.append(slide(EB4, 'Shadowing is Gaussian in dB', body, aside='Learns: shadowing is Gaussian in dB with standard deviation sigma; log-normal in linear power. Range 4–13 dB: Goldsmith 2019 draft Sec. 2.6.'))

    body = ('<div class="stage">' + fig_scatter(band=True)
            + '<div class="f" style="display:grid;grid-template-columns:auto 1fr;gap:50px;align-items:center;margin-top:4px">'
            + M('P_r = \\bar{P}_r(d) + X_\\sigma', 46)
            + '<p class="ann">$\\bar{P}_r(d)$: the mean line from the link budget and the path-loss model. $X_\\sigma$: a random term in dB, Gaussian with mean 0 and standard deviation $\\sigma$.</p></div></div>')
    out.append(slide(EB4, 'Path loss plus shadowing', body, aside='Learns: the full model, mean line plus a random term in dB. About 68 % of a Gaussian lies within one sigma.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1100px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_tail()}</div><div>'
            + '<p class="lead" style="font-size:34px">The link fails when shadowing eats the whole margin.</p>'
            + '<div class="f" style="margin-top:24px">' + M('P_{\\text{out}} = Q\\!\\left(\\frac{M}{\\sigma}\\right)', 46) + '</div>'
            + '<p class="ann f" style="margin-top:14px">$Q$ is the area of the tail. We read it from a table.</p>'
            + '</div></div></div>')
    out.append(slide(EB4, 'Outage probability', body, aside='Learns: outage is the tail of the bell curve below the threshold; P_out = Q(M/sigma) is read from a table.'))

    rows = [[f'{z:g}', f'{q:.4f}', f'{q*100:.1f} %'] for z, q in N.QTAB]
    hl = tuple(i for i, (z, _) in enumerate(N.QTAB) if z in (1.0, 1.645, 2.33))
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:auto 1fr;gap:70px;align-items:center">'
            + table(rows, ['$M/\\sigma$', '$Q(M/\\sigma)$', 'outage'], [200, 220, 200], 32, hl=hl)
            + '<div>' + li('Divide the margin by $\\sigma$.') + li('Find that row; read the outage.')
            + li('A margin of one $\\sigma$ still leaves about 16 % outage.') + '</div></div></div>')
    out.append(slide(EB4, 'Reading the Q table', body, aside='Learns: turn a margin in units of sigma into a probability. Values computed with erfc in values.QTAB.'))

    rows = [[f'{r*100:.0f} %', f'{(1-r)*100:.0f} %', f'{z:.2f} σ' if r != 0.95 else f'{z:.3f} σ'] for r, z in N.MARGINS.items()]
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1000px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_margins()}</div><div>'
            + table(rows, ['reliability', 'outage', 'margin'], [190, 150, 170], 32)
            + '<p class="ann f" style="margin-top:24px">With σ = 8 dB, 95 % needs about 13 dB of margin; 99 % needs about 19 dB.</p>'
            + '</div></div></div>')
    out.append(slide(EB4, 'The fade margin', body, aside=f'Learns: extra dB buys reliability. z values from the inverse Q: {", ".join(f"{z:.4f}" for z in N.MARGINS.values())}. With sigma 8: {1.645*8:.1f} and {N.MARGINS[0.99]*8:.1f} dB.'))

    e = N.EX4
    st = Steps()
    stmt = f'At the cell edge the mean received power is {e["M"]:.0f} dB above the sensitivity. Shadowing has $\\sigma = {e["sigma"]:.0f}$ dB.'
    qs = [('a', 'Find the outage probability at the edge.', True), ('b', 'Find the edge reliability.', True)]
    sol = (solhead() + st(f'\\frac{{M}}{{\\sigma}} = \\frac{{{e["M"]:.0f}}}{{{e["sigma"]:.0f}}} = {e["z"]:.0f}', 'margin in units of $\\sigma$', gap=0, size=42)
           + st(f'P_{{\\text{{out}}}} = Q(1) \\approx \\R{{{e["Pout"]:.3f}}}', 'Q table, row 1', size=42)
           + st(f'\\text{{reliability}} = 1 - {e["Pout"]:.3f} \\approx \\R{{{(1-e["Pout"])*100:.0f}\\,\\%}}', '', size=42)
           + f'<div class="f" style="margin-top:6px">{fig_tail(1.0)}</div>')
    out.append(example(EB4, 'Outage at the cell edge', 'Example 4', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.85))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 4. Script values.py EX4: Q(1) = {e["Pout"]:.4f}.</aside>')

    e = N.EX5
    st = Steps()
    stmt = (f'A mobile needs {f1(e["sens"])} dBm. The mean path loss to the cell edge is {e["L"]:.0f} dB and the two antennas give {e["G"]:.0f} dB together. '
            f'Shadowing has $\\sigma = {e["sigma"]:.0f}$ dB. The operator wants 95 % reliability at the edge.')
    qs = [('a', 'Find the shadowing margin.', True), ('b', 'Find the transmit power.', True)]
    rows = [['Sensitivity', f'{f1(e["sens"])} dBm'], ['+ path loss', f'+{e["L"]:.0f} dB'], ['− antenna gains', f'−{e["G"]:.0f} dB'],
            ['+ shadowing margin', f'+{e["M"]:.1f} dB'], ['<b>Transmit power</b>', f'<b>{e["Pt"]:.1f} dBm ≈ 1 W</b>']]
    sol = (solhead() + st(f'M = {e["z"]:.3f}\\times{e["sigma"]:.0f} \\approx \\R{{{e["M"]:.1f}\\ \\text{{dB}}}}', '95 % row of the margin table', gap=0, size=40)
           + '<p class="ann f" style="margin-top:14px">Work the budget backwards, from the receiver to the transmitter:</p>'
           + f'<div class="f" style="margin-top:8px">{table(rows, ["Item", "Value"], [420, 300], 30, hl=(4,))}</div>')
    out.append(example(EB4, 'Transmit power for 95 % reliability', 'Example 5', 'EXAMPLE', stmt, qs, sol, cols=560))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 5. Script values.py EX5: M = {e["M"]:.3f} dB, Pt = {e["Pt"]:.2f} dBm (0.97 W).</aside>')

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1100px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_tail(1.0, "threshold")}</div><div>'
            + '<p class="lead" style="font-size:32px">Run <b>demos/ch1_outage.py</b>.</p>'
            + li('Double $\\sigma$ with the same margin: what happens to the outage?')
            + li('Which margin gives 1 % outage when $\\sigma$ = 6 dB?')
            + li('Is 3 dB more power worth the same everywhere on the curve?')
            + '</div></div></div>')
    out.append(slide(EB4, 'Outage and margin', body, st='Demo', aside='Demo slide. Answers: margin 1 sigma to 0.5 sigma raises outage from 16 % to 31 %; 1 % outage at sigma 6 needs 2.33 x 6 = 14 dB.'))

    cov = N.COVER
    rows = [[f'$n$ = {g}'] + [f'{cov[(g, s)]*100:.0f} %' for s in (4, 8, 12)] for g in (2, 4, 6)]
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:900px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_cover_map()}</div><div>'
            + '<p class="lead" style="font-size:30px">Users closer in have a larger margin. So, on average, the covered share of the <b>area</b> is larger than the reliability <b>at the edge</b>.</p>'
            + '<p class="ann f" style="margin-top:16px">Zero margin at the edge: 50 % outage there. Expected share of the cell area covered:</p>'
            + f'<div class="f" style="margin-top:8px">{table(rows, ["", "σ = 4 dB", "σ = 8 dB", "σ = 12 dB"], [110, 150, 150, 160], 28)}</div>'
            + '</div></div></div>')
    out.append(slide(EB4, 'From the edge to the whole cell', body,
                     aside='Learns: with the mean power falling with distance and a fixed sigma, the expected covered fraction of the area exceeds the edge reliability. Table: Goldsmith 2019 draft Table 2.3 (eq. 2.49), recomputed in values.COVER; book rounds to two digits. Map simulated.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1000px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_drive()}</div><div>'
            + li('Plan with a model and a margin.')
            + li('Measure: drive or walk the area and log the received power.')
            + li('Fix the weak spots: tilt antennas, add a small cell.')
            + '</div></div></div>')
    out.append(slide(EB4, 'Coverage in practice', body, st='Simulated drive test', aside='Learns: how operators combine prediction, margins and drive tests. The map is simulated.'))

    e = N.PR
    rows = [['Transmit power $P_t$', f'{e["Pt"]:.0f} dBm'], ['Antenna gains $G_t + G_r$', f'{e["Gt"]+e["Gr"]:.0f} dB'], ['Path loss at 200 m', ''],
            ['Received power (mean)', ''], ['Shadowing margin (90 %)', ''], ['Sensitivity', f'{f1(e["sens"])} dBm'], ['Does the link close?', '']]
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1fr 760px;gap:50px;align-items:start">'
            + '<div><p class="lead" style="font-size:32px">A 3.5 GHz small cell serves a user 200 m away.</p>'
            + li(f'$n = {e["n"]:.0f}$, with free space up to $d_0 = {e["d0"]:.0f}$ m.')
            + li(f'Shadowing $\\sigma = {e["sigma"]:.0f}$ dB; target 90 % at this point.')
            + li('Work in pairs, 10 minutes. Fill every empty cell.') + '</div>'
            + table(rows, ['Item', 'Value'], [460, 240], 30) + '</div></div>')
    out.append(slide(EB4, 'Design a small link', body, st='Practice',
                     aside=f'Practice. Answer key (values.PR): L(d0) = {e["L0"]:.1f} dB, L(200 m) = {e["L"]:.1f} dB, Pr = {e["Pr"]:.1f} dBm, margin 1.28 x 6 = {e["M"]:.1f} dB, slack {e["slack"]:.1f} dB: the link closes.'))

    out.append(summary_slide(EB4, EB4, [
        ('Shadowing', '<p class="lead" style="font-size:32px">Gaussian in dB around the mean line, σ about 4–13 dB.</p>'),
        ('Outage', M('P_{\\text{out}} = Q(M/\\sigma)', 40)),
        ('Margin', '<p class="lead" style="font-size:32px">90 %, 95 %, 99 % need about 1.28σ, 1.645σ, 2.33σ.</p>'),
        ('Coverage', '<p class="lead" style="font-size:32px">On average, the covered share of the area is larger than the reliability at the edge.</p>')],
        'designing to the mean line with no margin: then half of the users at the cell edge are in outage.'))

    out.append(slide('Chapter 1', 'Chapter 1 in one page', '<div class="stage">' + fig_one_page()
                     + '<p class="ann f" style="margin-top:20px">Chapter 2 zooms in on the fast dips that this chapter averaged away: multipath fading.</p></div>',
                     cls='dark', aside='Chapter summary: the full link model.'))
    return out
