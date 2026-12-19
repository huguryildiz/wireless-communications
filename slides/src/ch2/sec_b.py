"""Chapter 2, Section 2: Rayleigh and Rician fading (Week 4, second part)."""
import math, random
from common import *
from sec_a import fig_trace

EB2 = 'Rayleigh and Rician fading'
SKY = '#6C8FD0'
K6, K12 = V.k_lin(6), V.k_lin(12)


def samples(k, n=1500, seed=7):
    """Complex samples with unit average power and Rician factor k (linear)."""
    r = random.Random(seed)
    a, s = math.sqrt(k / (k + 1)), math.sqrt(1 / (2 * (k + 1)))
    return [(a + r.gauss(0, s), r.gauss(0, s)) for _ in range(n)]


def fig_cloud(k, n=700, seed=7):
    """In-phase / quadrature scatter, with one sample drawn as an arrow from the origin."""
    W, H = 760, 640
    R = 1.5
    p = Plot(380 - 260, 40, 520, 520, (-R, R), (-R, R), xname='in-phase', yname='quadrature', xaxis_at=0, yaxis_at=0)
    p.parts = []
    cx, cy, sc = 380, 300, 250 / R * 1.0
    s = f'<line x1="{cx-270}" y1="{cy}" x2="{cx+270}" y2="{cy}" stroke="{INK}" stroke-width="2"/>' + arrowhead(cx + 280, cy, 1, 0)
    s += f'<line x1="{cx}" y1="{cy+270}" x2="{cx}" y2="{cy-270}" stroke="{INK}" stroke-width="2"/>' + arrowhead(cx, cy - 280, 0, -1)
    s += lab(cx + 290, cy + 32, 'in-phase', 24, 'end', GREY) + lab(cx + 12, cy - 286, 'quadrature', 24, 'start', GREY)
    pts = samples(k, n, seed)
    for x, y in pts:
        s += f'<circle cx="{cx + x*sc:.1f}" cy="{cy - y*sc:.1f}" r="4" fill="{BLUE}" fill-opacity="0.45"/>'
    if k:
        a = math.sqrt(k / (k + 1))
        s += f'<line x1="{cx}" y1="{cy}" x2="{cx + a*sc - 8:.1f}" y2="{cy}" stroke="{RED}" stroke-width="7"/>' + arrowhead(cx + a * sc, cy, 1, 0, RED, 22)
        s += lab(40, 622, 'red arrow: the strong path', 24, 'start', RED, 700)
    x, y = pts[11] if not k else pts[21]
    if k: x, y = pts[40]
    ex, ey = cx + x * sc, cy - y * sc
    s += f'<line x1="{cx}" y1="{cy}" x2="{ex:.1f}" y2="{ey:.1f}" stroke="{NAVY}" stroke-width="5"/>' + arrowhead(ex, ey, ex - cx, ey - cy, NAVY, 18)
    s += lab(40, 590, 'dark arrow: the envelope of one sample', 24, 'start', NAVY, 700)
    s += f'<circle cx="{cx}" cy="{cy}" r="6" fill="{INK}"/>'
    return svg(W, H, s, ('Scatter of received samples in the in-phase and quadrature plane, centred on the origin: no strong path' if not k else
                         'Scatter of received samples centred away from the origin by a strong path'), scale=1.0)


def fig_env_hist():
    W, H = 1250, 520
    p = Plot(110, 50, 900, 370, (0, 2.6), (0, 1.0), xname='envelope', yname='how often', xt=[(0, '0'), (1, 'RMS level'), (2, '2×')], yt=[], xaxis_at=0, tsize=24)
    r = random.Random(3)
    env = [math.hypot(x, y) for x, y in samples(0, 20000, 3)]
    ed, hh = hist(env, 0, 2.6, 26)
    bars(p, ed, [h * 0.5 for h in hh])
    p.curve(lambda e: 0.5 * V.rician_env_pdf(e, 0), 0.0, 2.6, color=RED, width=4.5)
    p.text(1.75, 0.55, 'Rayleigh curve', 28, 'start', RED, weight=700)
    p.text(0.04, 0.78, 'few tiny values', 24, 'start', GREY, weight=600)
    return svg(W, H, p.svg(), 'Histogram of simulated envelope values with the Rayleigh curve: skewed, most values near the average level, few near zero or above twice the average', scale=0.95)


def fig_deepfades():
    W, H = 1640, 520
    # left: histogram of power in dB
    p = Plot(90, 40, 640, 380, (-40, 10), (0, 0.1), xname='dB', yname='how often', xt=[(-40, '−40'), (-30, '−30'), (-20, '−20'), (-10, '−10'), (0, '0'), (10, '10')], yt=[], xaxis_at=0, tsize=22)
    pw = [x * x + y * y for x, y in samples(0, 40000, 4)]
    db = [10 * math.log10(max(v, 1e-9)) for v in pw]
    ed, hh = hist(db, -40, 10, 50)
    for a, b, h in zip(ed, ed[1:], hh):
        x0, x1, y0, y1 = p.X(a), p.X(b), p.Y(0), p.Y(h)
        c = '#E7A3AE' if b <= -10 else '#9FB6E3'
        p.raw(f'<rect x="{x0:.1f}" y="{y1:.1f}" width="{x1-x0:.1f}" height="{y0-y1:.1f}" fill="{c}" stroke="#FFFFFF" stroke-width="1.2"/>')
    p.vline(0, color=NAVY, dash='8 6', width=2)
    p.text(0.8, 0.095, 'average', 24, 'start', NAVY, weight=600)
    s = p.svg() + lab(410, 480, 'power in dB, 0 dB = average power', 24, color=GREY)
    s += lab(120, 90, f'below −10 dB: {V.FADE_PROB[10]*100:.1f} % of the time (red)', 26, 'start', RED, 700)
    # right: outage vs margin on log axes
    q = Plot(900, 40, 600, 380, (0, 35), (-4, 0), xname='dB', yname='probability', xt=ticks(0, 30, 10), yt=[(0, '100 %'), (-1, '10 %'), (-2, '1 %'), (-3, '0.1 %')], xaxis_at=-4, grid=True, tsize=22)
    q.curve(lambda m: math.log10(V.rayleigh_cdf(10 ** (-m / 10))), 0, 35, color=BLUE, width=5, n=300)
    for g in (10, 20, 30):
        pr = V.FADE_PROB[g]
        q.dot(g, math.log10(pr), RED, 9)
        q.text(g, math.log10(pr), {10: '10 %', 20: '1 %', 30: '0.1 %'}[g], 26, 'start', RED, dx=14, dy=-14, weight=700)
    s += q.svg() + lab(1220, 480, 'probability that the power is below (average − margin)', 22, color=GREY)
    s += f'<line x1="810" y1="40" x2="810" y2="430" stroke="#D5D9E6" stroke-width="2"/>'
    return svg(W, H, s, 'Left: histogram of Rayleigh power in dB with the part more than 10 dB below the average shaded. Right: probability of being below the average by a margin: 10 percent at 10 dB, 1 percent at 20 dB, 0.1 percent at 30 dB', scale=0.97)


def fig_kpdf():
    W, H = 1250, 520
    p = Plot(110, 40, 900, 380, (0, 2.2), (0, 2.6), xname='envelope', yname='how often', xt=[(0, '0'), (1, 'RMS level'), (2, '2×')], yt=[], xaxis_at=0, tsize=24)
    for k, c, nm in ((0, RED, 'Rayleigh'), (K6, BLUE, 'K = 6 dB'), (K12, NAVY, 'K = 12 dB')):
        p.curve(lambda r, k=k: V.rician_env_pdf(r, k), 0, 2.2, color=c, width=5, n=300)
    p.text(1.45, 0.45, 'Rayleigh', 28, 'start', RED, weight=700)
    p.text(1.45, 1.35, 'K = 6 dB', 28, 'start', BLUE, weight=700, dx=0)
    p.text(1.2, 2.3, 'K = 12 dB', 28, 'start', NAVY, weight=700)
    return svg(W, H, p.svg(), 'Envelope histograms as curves for Rayleigh fading and Rician fading with K of 6 dB and 12 dB: the larger K, the narrower the curve around the average level', scale=0.95)


def fig_three_traces():
    W, H = 1640, 560
    s = ''
    for i, (k, nm, c) in enumerate(((0.0, 'Rayleigh', RED), (K6, 'Rician, K = 6 dB', BLUE), (K12, 'Rician, K = 12 dB', NAVY))):
        ch = Channel(seed=9, k=k)
        y0 = 20 + i * 180
        p = Plot(150, y0 + 22, 1100, 130, (0, 1), (-45, 10), xaxis_at=-45, yt=[(-30, '−30'), (0, '0')], xt=[(0, '0'), (1, '1 s')] if i == 2 else [], grid=False, tsize=22)
        p.path(ch.trace(25, 0, 1, 700), color=c, width=3.2)
        p.hline(0, color=GREY, dash='8 6', width=1.5)
        s += p.svg() + lab(1330, y0 + 80, nm, 28, 'start', c, 700)
    return svg(W, H, s, 'Three simulated power traces in dB over one second with the same average power: Rayleigh with deep fades, Rician K 6 dB with moderate dips, Rician K 12 dB nearly flat', scale=0.97)


def fig_margins():
    W, H = 1000, 460
    p = Plot(110, 50, 800, 330, (0, 3), (0, 24), xname='', yname='margin for 99 % (dB)', xt=[], yt=ticks(0, 20, 10), xaxis_at=0, tsize=24)
    items = [('Rayleigh', V.M99['Rayleigh'], RED), ('K = 6 dB', V.M99['K = 6 dB'], BLUE), ('K = 12 dB', V.M99['K = 12 dB'], NAVY)]
    s = ''
    for i, (nm, v, c) in enumerate(items):
        x0, x1 = p.X(0.3 + i), p.X(1.2 + i)
        s += f'<rect x="{x0:.1f}" y="{p.Y(v):.1f}" width="{x1-x0:.1f}" height="{p.Y(0)-p.Y(v):.1f}" fill="{c}" opacity="0.85"/>'
        s += lab((x0 + x1) / 2, p.Y(v) - 14, f'{v:.1f} dB', 30, color=c, weight=700) + lab((x0 + x1) / 2, p.Y(0) + 40, nm, 26, color=INK, weight=600)
    return svg(W, H, p.svg() + s, 'Bar chart of the fade margin for 99 percent reliability: 20.0 dB for Rayleigh, 11.5 dB for K of 6 dB and 4.6 dB for K of 12 dB', scale=0.95)


# ---------------------------------------------------------------- slides
def build():
    out = [opener(2, EB2)]
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:760px 1fr;gap:50px;align-items:center">'
            + f'<div>{fig_cloud(0)}</div><div>'
            + '<p class="lead" style="font-size:32px">No path dominates.</p>'
            + li('Many weak paths arrive with random phases; none dominates.')
            + li('Each dot is one received sample at one position.')
            + li('The cloud is centred on zero: the arrows cancel as often as they add.')
            + li('The distance from the centre is the <b>envelope</b>, the size of the received signal.')
            + '<p class="ann f" style="margin-top:20px">This is <b>Rayleigh fading</b>.</p></div></div></div>')
    out.append(slide(EB2, 'No strong path: the Rayleigh model', body, st='Simulated', aside='Learns: with many weak paths and no dominant one, the complex sum is a cloud centred on zero. 700 samples drawn from independent Gaussian in-phase and quadrature parts, average power 1.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_env_hist()}</div><div>'
            + li('Most samples lie near the average level.')
            + li('Very small values are rare, but not impossible.')
            + li('The curve is skewed: it falls slowly on the high side.')
            + '</div></div></div>')
    out.append(slide(EB2, 'The Rayleigh histogram', body, st='Simulated, 20 000 samples', aside='Learns: the envelope histogram. Curve = Rayleigh envelope density for average power 1 (values.rician_env_pdf with K = 0), bars from 20 000 simulated samples. The envelope is Rayleigh distributed and the power is exponentially distributed.'))

    body = ('<div class="stage">' + fig_deepfades()
            + '<p class="ann f" style="margin-top:8px">With 0 dB as the average power, the power is more than 10 dB below it about <b>10 %</b> of the time, more than 20 dB below about <b>1 %</b>, more than 30 dB below about <b>0.1 %</b>. In this deep-fade range, every 10 dB of extra margin makes a fade about ten times rarer.</p></div>')
    out.append(slide(EB2, 'Deep fades are rare, but they happen', body, aside=f'Learns: probability of a fade of a given depth. Values.FADE_PROB: {", ".join(f"{g} dB: {p*100:.3f} %" for g, p in V.FADE_PROB.items())} (power is exponential: P = 1 - exp(-x)); checked by Monte Carlo in values.py. The one-decade-per-10-dB rule is exact only for deep fades.', k=0.96))

    e = V.EX1
    stmt = (f'A 5 GHz Wi-Fi access point sends {e["Pt"]:.0f} dBm through a {e["Gt"]:.0f} dBi antenna. A laptop (0 dBi) is {e["d"]:.0f} m away behind furniture, with free-space loss of {e["L"]:.1f} dB. '
            f'The laptop needs {f1(e["sens"])} dBm. Assume Rayleigh fading and neglect additional obstruction loss. The user wants the link to hold 99 % of the time.')
    qs = [('a', 'Read the fading margin from the plot of the previous slide.', True), ('b', 'Does the link still close?', True)]
    rows = [['Transmit power $P_t$', f'{e["Pt"]:.0f} dBm'], ['Antenna gains', f'+{e["Gt"]+e["Gr"]:.0f} dB'], ['Free-space loss', f'−{e["L"]:.1f} dB'],
            ['Average received power', f'{f1(e["Pr"])} dBm'], ['Fading margin, 99 %', f'−{e["M"]:.1f} dB'], ['<b>1st-percentile power</b>', f'<b>{f1(e["Pr"]-e["M"])} dBm</b>'],
            ['Sensitivity', f'{f1(e["sens"])} dBm'], ['<b>Slack</b>', f'<b>+{e["slack"]:.1f} dB</b>']]
    sol = (solhead() + f'<div style="margin-top:10px">{table(rows, ["Item", "Value"], [480, 260], 30, hl=(5, 7))}</div>'
           + '<p class="ann f" style="margin-top:10px">1 % outage is the 20 dB point of the curve. The link closes with about 10 dB to spare.</p>')
    out.append(example(EB2, 'Fade margin in Rayleigh fading', 'Example 1', 'EXAMPLE', stmt, qs, sol, cols=600, long=True, k=0.95))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 1. values.EX1: FSPL(20 m, 5 GHz) = {e["L"]:.2f} dB, mean Pr = {e["Pr"]:.2f} dBm, 99 % margin {e["M"]:.2f} dB, slack {e["slack"]:.2f} dB.</aside>')

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:760px 1fr;gap:50px;align-items:center">'
            + f'<div>{fig_cloud(K6, 700, 8)}</div><div>'
            + '<p class="lead" style="font-size:32px">One path is clearly stronger than the rest.</p>'
            + li('The strong path pushes the whole cloud away from zero.')
            + li('The weak paths still scatter the dots around its tip.')
            + li('The envelope rarely gets close to zero.')
            + '<p class="ann f" style="margin-top:20px">This is <b>Rician fading</b>. The strong path often comes from a line of sight, but a strong reflection can do the same.</p></div></div></div>')
    out.append(slide(EB2, 'One strong path: the Rician model', body, st='Simulated', aside='Learns: one dominant path plus many weak ones shifts the cloud away from zero. K = 6 dB in this picture.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_kpdf()}</div><div>'
            + '<p class="lead" style="font-size:30px">The <b>K factor</b> compares the strong path with the rest.</p>'
            + '<p class="ann f" style="margin-top:14px">K compares the power of the strong path with the power of all the scattered paths together. We quote this ratio in dB.</p>'
            + '<p class="ann f" style="margin-top:14px">Larger K: narrower curve, shallower fades. Rayleigh is the case with no strong path.</p>'
            + '</div></div></div>')
    out.append(slide(EB2, 'The K factor', body, aside='Learns: K as the ratio of the strong-path power to the scattered power, in dB. Curves: values.rician_env_pdf for average power 1; each integrates to 1 (checked in values.py). In linear terms Rayleigh is K = 0, which has no finite dB value.'))

    body = ('<div class="stage">' + fig_three_traces()
            + '<p class="ann f" style="margin-top:6px">Same average power, same speed. Only the strength of the dominant path changes the depth of the fades.</p></div>')
    out.append(slide(EB2, 'Same average, different fades', body, st='Simulated', aside='Learns: time traces for Rayleigh and two Rician cases at equal average power; sum-of-plane-waves model, 25 Hz Doppler.'))

    rows = [['Dense city street, no clear path', 'none dominates', 'Rayleigh'], ['Inside an office, around corners', 'none dominates', 'Rayleigh'],
            ['Open road, rural area', 'often one dominates', 'Rician'], ['Satellite or aircraft link', 'direct path dominates', 'Rician'], ['Short indoor link in the same room', 'direct path dominates', 'Rician']]
    body = ('<div class="stage">' + table(rows, ['Where', 'Dominant path?', 'Model'], [720, 520, 320], 32, colors={'Rayleigh': RED, 'Rician': BLUE})
            + '<p class="ann f" style="margin-top:24px">The table is a guide, not a rule. What counts is whether <b>one</b> component is much stronger than all the others, from a direct path or from a strong reflection.</p></div>')
    out.append(slide(EB2, 'Which model for which place?', body, aside='Learns: Rayleigh when no component dominates; Rician when one does. Qualitative guidance consistent with Goldsmith 2005 Sec. 3.2.'))

    e = V.M99
    st = Steps()
    stmt = 'A link must hold 99 % of the time. It sits in a place where the dominant path is absent (Rayleigh), moderate (K = 6 dB) or strong (K = 12 dB).'
    qs = [('a', 'Read the 99 % fading margin for each case.', True), ('b', 'How much transmit power does K = 12 dB save compared with Rayleigh?', True)]
    sav = e['Rayleigh'] - e['K = 12 dB']
    sol = (solhead() + f'<div>{fig_margins()}</div>'
           + f'<p class="ann f" style="margin-top:6px">Saving: {e["Rayleigh"]:.1f} − {e["K = 12 dB"]:.1f} = <b>{sav:.1f} dB</b>, which is a factor of about {10**(sav/10):.0f} in power.</p>')
    out.append(example(EB2, 'A Rician link needs less margin', 'Example 2', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.9))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 2. values.M99: {", ".join(f"{k} {v:.2f} dB" for k, v in e.items())} (bisection on the CDF, Monte Carlo checked). Saving {sav:.2f} dB = x{10**(sav/10):.1f}.</aside>')

    out.append(summary_slide(EB2, EB2, [
        ('Rayleigh', '<p class="lead" style="font-size:32px">No dominant path. Power falls 10 dB below the average 10 % of the time, 20 dB below 1 % of the time.</p>'),
        ('Rician', '<p class="lead" style="font-size:32px">One strong path. K compares it with the rest, in dB. Larger K, shallower fades.</p>'),
        ('Margins', '<p class="lead" style="font-size:32px">99 % reliability: about 20 dB in Rayleigh, 11.5 dB for K = 6 dB, 4.6 dB for K = 12 dB.</p>'),
        ('Reading plots', '<p class="lead" style="font-size:32px">Fade margin and outage are read from the curve, not computed.</p>')],
        'applying the Rayleigh margin to every link: with a strong direct path the margin can be much smaller, and shadowing (Chapter 1) needs its own margin.'))
    return out
