"""Chapter 1, Section 3: path loss (Week 2, second part)."""
import math, random, cmath
from lib import *
import values as N

EB3 = 'Path loss'
LIGHT, SKY = '#EEF2FA', '#6C8FD0'
LOGT = [(0, '1 m'), (1, '10 m'), (2, '100 m'), (3, '1 km'), (4, '10 km'), (5, '100 km')]


def f1(x):
    return f'{x:.1f}'.replace('-', '−')


def li(t):
    return f'<p class="li f"><span class="sq">■</span><span>{t}</span></p>'


def ticks(lo, hi, step, unit=''):
    return [(v, f'{v}{unit}'.replace('-', '−')) for v in range(lo, hi + 1, step)]


# ---------------------------------------------------------------- figures
def fig_three_scales():
    W, H = 1600, 470
    p = Plot(130, 40, 1340, 360, (2, 3.7), (-120, -55), xname='distance', yname='received power (dBm)',
             xt=[(2, '100 m'), (2.5, '300 m'), (3, '1 km'), (3.5, '3 km')], yt=ticks(-110, -60, 10), xaxis_at=-120)
    rng = random.Random(7)
    mean = lambda u: -60 - 35 * (u - 2)                               # n = 3.5: 35 dB per decade
    # shadowing: smooth random walk in dB; multipath: fast Rayleigh dips on top
    knots = [rng.gauss(0, 6) for _ in range(12)]
    def shadow(u):
        x = (u - 2) / 1.7 * 11
        i = min(int(x), 10); t = x - i
        return knots[i] * (1 - t) + knots[i + 1] * t
    fast = []
    for k in range(1601):
        u = 2 + 1.7 * k / 1600
        a = complex(rng.gauss(0, 1), rng.gauss(0, 1)) / math.sqrt(2)
        fast.append((u, mean(u) + shadow(u) + 10 * math.log10(abs(a) ** 2 + 1e-4)))
    p.path(fast, color='#B9C3DA', width=1.6)
    p.curve(lambda u: mean(u) + shadow(u), 2, 3.7, color=BLUE, width=4)
    p.curve(mean, 2, 3.7, color=NAVY, width=5)
    p.text(2.05, -116, 'multipath fading: changes over a wavelength', 24, 'start', '#7D8AA8', weight=600)
    p.text(3.62, -84, 'shadowing: tens of metres', 24, 'end', BLUE, weight=600)
    p.text(2.15, -58, 'path loss: kilometres', 24, 'start', NAVY, weight=700)
    return svg(W, H, p.svg(), 'Received power against log distance: a straight path-loss line, a slowly wandering shadowing curve around it, and fast multipath dips on top (illustration, not data)', scale=0.95)


def fig_mechanisms():
    W, H = 1600, 470
    s = f'<line x1="40" y1="420" x2="1560" y2="420" stroke="{GREY}" stroke-width="2"/>'
    s += f'<rect x="560" y="220" width="230" height="200" fill="{LIGHT}" stroke="{NAVY}" stroke-width="2.5"/>'   # building that blocks
    s += f'<rect x="1420" y="60" width="140" height="360" fill="{LIGHT}" stroke="{NAVY}" stroke-width="2.5"/>'   # wall behind the mobile
    s += f'<circle cx="1050" cy="300" r="40" fill="#DDE8D6" stroke="{GREEN}" stroke-width="2"/><line x1="1050" y1="340" x2="1050" y2="420" stroke="{GREEN}" stroke-width="5"/>'
    # base station
    s += f'<line x1="140" y1="420" x2="140" y2="110" stroke="{NAVY}" stroke-width="6"/><rect x="130" y="80" width="20" height="44" fill="{RED}"/>'
    s += lab(140, 455, 'base station', 24, color=NAVY, weight=600)
    # mobile
    s += f'<rect x="1290" y="350" width="34" height="60" rx="6" fill="#FFFFFF" stroke="{NAVY}" stroke-width="3"/>' + lab(1307, 455, 'mobile', 24, color=NAVY, weight=600)
    # diffraction over the roof edge
    s += f'<path d="M150 100 L790 220 L1290 360" fill="none" stroke="{RED}" stroke-width="3"/>' + lab(800, 200, 'diffraction', 26, 'start', RED, 700)
    # reflection off the wall behind the mobile
    s += f'<path d="M150 95 L1420 140 L1324 360" fill="none" stroke="{BLUE}" stroke-width="3" stroke-dasharray="12 6"/>' + lab(1200, 105, 'reflection', 26, 'start', BLUE, 700)
    # scattering off the tree
    s += f'<path d="M150 100 L1030 264" fill="none" stroke="{GREEN}" stroke-width="2.5"/>'
    for ang in (20, 50, 80):
        x2, y2 = 1050 + 80 * math.cos(math.radians(ang)), 300 + 80 * math.sin(math.radians(ang))
        s += f'<line x1="1050" y1="300" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{GREEN}" stroke-width="2.5"/>'
    s += lab(1050, 244, 'scattering', 26, color=GREEN, weight=700)
    s += lab(675, 330, 'no line of sight', 24, color=GREY)
    return svg(W, H, s, 'Street scene: a building blocks the direct path; signals reach the mobile by diffraction over the roof edge, by reflection off a wall and by scattering from a tree', scale=0.95)


def fig_friis():
    W, H = 1600, 440
    s = ''
    for k, r in enumerate((60, 120, 180)):                            # spheres of growing radius
        s += f'<circle cx="230" cy="220" r="{r}" fill="none" stroke="{SKY}" stroke-width="{3 - k*0.6:.1f}" stroke-dasharray="{"" if k == 0 else "8 6"}"/>'
    s += f'<circle cx="230" cy="220" r="10" fill="{RED}"/>' + lab(230, 430, 'the same power spreads over a sphere', 24, color=GREY)
    s += lab(230, 180, '*d*', 26, color=NAVY) + lab(320, 110, '2*d*', 26, color=NAVY) + lab(400, 60, '3*d*', 26, color=NAVY)
    p = Plot(600, 40, 820, 330, (0, 3), (20, 110), xname='distance', yname='path loss (dB)', xt=LOGT[:4], yt=ticks(20, 100, 20), xaxis_at=20)
    p.curve(lambda u: N.fspl(10 ** u, 2.4e9), 0, 3, color=BLUE, width=4.5)
    a, b = N.fspl(10, 2.4e9), N.fspl(100, 2.4e9)
    p.hline(a, x0=1, x1=2, color=RED, dash='6 6'); p.vline(2, y0=a, y1=b, color=RED, dash='6 6')
    p.text(2.05, (a + b) / 2, '+20 dB', 28, 'start', RED, weight=700)
    p.text(1.5, a - 8, 'one decade', 24, color=RED)
    p.text(2.9, 104, '2.4 GHz', 24, 'end', BLUE, weight=600)
    return svg(W, H, s + p.svg(), 'Power from a point source spreads over spheres; free-space path loss at 2.4 GHz grows by 20 dB for every ten times more distance', scale=0.95)


def fig_freq():
    W, H = 1250, 470
    p = Plot(140, 40, 960, 360, (0, 3), (20, 130), xname='distance', yname='free-space loss (dB)', xt=LOGT[:4], yt=ticks(20, 120, 20), xaxis_at=20, grid=True)
    for f, c, name in ((900e6, NAVY, '900 MHz'), (3.5e9, BLUE, '3.5 GHz'), (28e9, RED, '28 GHz')):
        p.curve(lambda u: N.fspl(10 ** u, f), 0, 3, color=c, width=4.5)
        p.text(3.02, N.fspl(1000, f), name, 26, 'start', c, weight=700, dy=8)
    return svg(W, H, p.svg(), 'Free-space loss against distance between isotropic antennas at 900 MHz, 3.5 GHz and 28 GHz; the 28 GHz curve sits about 30 dB above the 900 MHz curve', scale=0.95)


def two_ray_db(d, ht=50.0, hr=2.0, f=900e6):
    """Two-ray received power relative to the transmit power (dB), reflection coefficient −1, isotropic antennas."""
    lam = N.C / f
    k = 2 * math.pi / lam
    l = math.hypot(d, ht - hr); x = math.hypot(d, ht + hr)
    e = cmath.exp(-1j * k * l) / l - cmath.exp(-1j * k * x) / x
    return 20 * math.log10(lam / (4 * math.pi) * abs(e) + 1e-30)


def fig_two_ray():
    W, H = 1600, 480
    s = ''
    # geometry sketch
    s += f'<line x1="30" y1="400" x2="520" y2="400" stroke="{GREY}" stroke-width="2"/>'
    s += f'<line x1="70" y1="400" x2="70" y2="140" stroke="{NAVY}" stroke-width="5"/><line x1="470" y1="400" x2="470" y2="330" stroke="{NAVY}" stroke-width="5"/>'
    s += f'<line x1="70" y1="140" x2="470" y2="330" stroke="{BLUE}" stroke-width="3"/>'
    s += f'<path d="M70 140 L355 400 L470 330" fill="none" stroke="{RED}" stroke-width="3" stroke-dasharray="10 6"/>'
    s += lab(270, 215, 'direct', 24, color=BLUE, weight=600) + lab(200, 330, 'ground', 24, 'middle', RED, 600) + lab(200, 358, 'reflection', 24, 'middle', RED, 600)
    s += lab(50, 130, '*h*_{t}', 26, 'end') + lab(490, 330, '*h*_{r}', 26, 'start')
    # received power vs log distance
    p = Plot(660, 40, 770, 360, (1, 5), (-170, -40), xname='distance', yname='P_{r} − P_{t} (dB)', xt=LOGT[1:], yt=ticks(-160, -40, 40), xaxis_at=-170)
    pts = [(u, max(two_ray_db(10 ** u), -170)) for u in [1 + 4 * i / 2400 for i in range(2401)]]
    p.path(pts, color=BLUE, width=2.2)
    dc = math.log10(N.TWO_RAY['dc'])
    p.vline(dc, color=RED, dash='8 6')
    p.text(dc, -48, '*d*_{c} ≈ 1.2 km', 24, color=RED, weight=700)
    p.curve(lambda u: -N.fspl(10 ** u, 900e6), 1.0, 5, color=NAVY, width=3, dash='12 8')                       # free space
    p.curve(lambda u: 20 * math.log10(50.0 * 2.0) - 40 * u, 3.0, 5, color=RED, width=3, dash='12 8')       # far-field asymptote
    p.text(1.5, -60, 'free space: −20 dB/decade', 24, 'start', NAVY, weight=700)
    p.text(3.5, -165, 'far away: → −40 dB/decade', 24, 'start', RED, weight=700)
    return svg(W, H, s + p.svg(), 'Two-ray model: a direct ray and a ground-reflected ray; received power falls 20 dB per decade up to the critical distance of about 1.2 km, then 40 dB per decade (h_t = 50 m, h_r = 2 m, 900 MHz)', scale=0.95)


def fig_logdist():
    W, H = 1200, 470
    p = Plot(140, 40, 760, 360, (0, 3), (40, 170), xname='distance', yname='path loss (dB)', xt=LOGT[:4], yt=ticks(40, 160, 20), xaxis_at=40, grid=True)
    for n, c in ((2, NAVY), (3, BLUE), (4, RED)):
        p.curve(lambda u: 40 + 10 * n * u, 0, 3, color=c, width=4.5)
        p.text(3.03, 40 + 30 * n, f'*n* = {n}: {10*n} dB/decade', 26, 'start', c, weight=700, dy=8)
    p.dot(0, 40, NAVY, 9)
    p.text(1.6, 50, '*L*(*d*_{0}) at *d*_{0} = 1 m', 24, 'start', INK)
    return svg(W, H, p.svg(), 'Log-distance model: straight lines on a log-distance axis with slopes 20, 30 and 40 dB per decade for n = 2, 3 and 4', scale=0.95)


def fig_exponents():
    W, H = 1500, 470
    rows = [('Free space', 2, 2), ('Store', 1.8, 2.2), ('Factory', 1.6, 3.3), ('Office, same floor', 1.6, 3.5), ('Home', 3, 3),
            ('Urban microcell', 2.7, 3.5), ('Office, several floors', 2, 6), ('Urban macrocell', 3.7, 6.5)]
    x0, x1 = 420, 1400
    X = lambda v: x0 + (v - 1) / 6 * (x1 - x0)
    s = ''
    for v in range(1, 8):
        s += f'<line x1="{X(v):.1f}" x2="{X(v):.1f}" y1="20" y2="{40 + 50*len(rows)}" stroke="#E1E4EE" stroke-width="1.5"/>' + lab(X(v), 70 + 50 * len(rows), str(v), 24)
    s += lab(X(4), 110 + 50 * len(rows), 'path-loss exponent *n*', 26, color=GREY)
    for i, (name, a, b) in enumerate(rows):
        y = 40 + 50 * i
        s += lab(x0 - 20, y + 10, name, 26, 'end', INK, 600)
        c = NAVY if i == 0 else (RED if 'Urban' in name else BLUE)
        if a == b:
            s += f'<circle cx="{X(a):.1f}" cy="{y:.1f}" r="11" fill="{c}"/>'
        else:
            s += f'<rect x="{X(a):.1f}" y="{y-12}" width="{X(b)-X(a):.1f}" height="24" rx="12" fill="{c}" opacity="0.85"/>'
    return svg(W, H, s, 'Ranges of the path-loss exponent: free space 2, store 1.8 to 2.2, factory 1.6 to 3.3, office same floor 1.6 to 3.5, home 3, urban microcell 2.7 to 3.5, office several floors 2 to 6, urban macrocell 3.7 to 6.5', scale=0.95)


def hata(d_km, f=900.0, ht=30.0, hr=1.5, area='urban'):
    """Okumura-Hata median path loss (dB), small or medium city correction (Goldsmith 2019 draft eqs. 2.62-2.64)."""
    a = (1.1 * math.log10(f) - 0.7) * hr - (1.56 * math.log10(f) - 0.8)
    L = 69.55 + 26.16 * math.log10(f) - 13.82 * math.log10(ht) - a + (44.9 - 6.55 * math.log10(ht)) * math.log10(d_km)
    if area == 'suburban': L -= 2 * math.log10(f / 28) ** 2 + 5.4
    if area == 'rural': L -= 4.78 * math.log10(f) ** 2 - 18.33 * math.log10(f) + 35.94     # K for countryside
    return L


def fig_hata():
    W, H = 1250, 470
    p = Plot(140, 40, 940, 360, (0, math.log10(20)), (90, 180), xname='distance', yname='path loss (dB)',
             xt=[(0, '1 km'), (math.log10(2), '2'), (math.log10(5), '5'), (1, '10 km'), (math.log10(20), '20')], yt=ticks(90, 170, 20), xaxis_at=90, grid=True)
    for area, c in (('urban', RED), ('suburban', BLUE), ('rural', NAVY)):
        p.curve(lambda u: hata(10 ** u, area=area), 0, math.log10(20), color=c, width=4.5)
        p.text(math.log10(20) + 0.02, hata(20, area=area), area, 26, 'start', c, weight=700, dy=8)
    return svg(W, H, p.svg(), 'Okumura-Hata median path loss at 900 MHz for urban, suburban and rural areas from 1 to 20 km; urban is highest and rural lowest', scale=0.95)


def fig_indoor():
    W, H = 1600, 480
    s = ''
    # outdoor base station and a building with walls
    s += f'<line x1="40" y1="440" x2="1560" y2="440" stroke="{GREY}" stroke-width="2"/>'
    s += f'<line x1="110" y1="440" x2="110" y2="150" stroke="{NAVY}" stroke-width="6"/><rect x="100" y="120" width="20" height="44" fill="{RED}"/>'
    s += f'<rect x="420" y="80" width="1060" height="360" fill="{LIGHT}" stroke="{NAVY}" stroke-width="4"/>'
    s += f'<line x1="420" y1="260" x2="1480" y2="260" stroke="{NAVY}" stroke-width="5"/>'           # floor
    for x, kind in ((780, 'plaster'), (1130, 'concrete')):
        s += f'<line x1="{x}" y1="260" x2="{x}" y2="440" stroke="{NAVY if kind == "plaster" else INK}" stroke-width="{3 if kind == "plaster" else 9}"/>'
    s += f'<path d="M120 150 L600 350 L950 360 L1300 370" fill="none" stroke="{RED}" stroke-width="3" stroke-dasharray="10 6"/>'
    s += f'<rect x="1290" y="340" width="30" height="54" rx="6" fill="#FFFFFF" stroke="{NAVY}" stroke-width="3"/>'
    s += lab(150, 50, 'outdoor to indoor:', 24, 'start', RED, 700) + lab(150, 80, '8–20 dB (0.9–3 GHz)', 24, 'start', RED, 700)
    s += lab(792, 310, 'double plasterboard', 24, 'start', NAVY, 600) + lab(792, 338, '≈ 3.4 dB', 24, 'start', NAVY, 600)
    s += lab(1144, 310, 'concrete wall', 24, 'start', INK, 600) + lab(1144, 338, '≈ 13 dB', 24, 'start', INK, 600)
    s += lab(950, 170, 'a floor also adds loss; wall values measured near 1 GHz', 24, color=GREY)
    return svg(W, H, s, 'An outdoor base station serving a phone inside a building: entering the building costs 8 to 20 dB, a plasterboard wall about 3.4 dB and a concrete wall about 13 dB', scale=0.95)


def fig_demo():
    W, H = 1250, 470
    p = Plot(140, 40, 880, 360, (2, 4.7), (-170, -20), xname='distance', yname='P_{r} (dBm)', xt=LOGT[2:5] + [(4.7, '50 km')], yt=ticks(-160, -20, 20), xaxis_at=-170, grid=True)
    pr = lambda u, n: 30 + 10 - (N.fspl(100, 900e6) + 10 * n * (u - 2))
    for n, c in ((2.5, NAVY), (3.5, BLUE), (4.5, RED)):
        p.curve(lambda u: pr(u, n), 2, 4.7, color=c, width=4)
        p.text(4.72, pr(4.7, n), f'*n* = {n}', 24, 'start', c, weight=700, dy=8)
    p.hline(-95, color=RED, dash='10 8', width=2.5)
    p.text(2.05, -91, 'sensitivity −95 dBm', 24, 'start', RED, weight=600)
    return svg(W, H, p.svg(), 'Received power against distance for path-loss exponents 2.5, 3.5 and 4.5 with a sensitivity line at minus 95 dBm; each curve crosses the line at a different range', scale=0.95)


# ---------------------------------------------------------------- slides
def build():
    out = [opener(3, EB3)]
    out.append(slide(EB3, 'Three effects on three scales', '<div class="stage">' + fig_three_scales()
                     + '<p class="ann f" style="margin-top:10px">This section is about the straight line. Section 4 adds the slow wander; Chapter 2 the fast dips.</p></div>',
                     aside='Learns: path loss, shadowing and multipath fading act over kilometres, tens of metres and wavelengths. Illustration with a fixed random seed, not measured data.'))

    out.append(slide(EB3, 'How radio waves travel', '<div class="stage">' + fig_mechanisms()
                     + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:36px;margin-top:6px">'
                     '<p class="ann f"><b>Reflection</b>: off a surface much larger than the wavelength (walls, ground).</p>'
                     '<p class="ann f"><b>Diffraction</b>: bending around an edge, into the shadow of a building.</p>'
                     '<p class="ann f"><b>Scattering</b>: off objects about the size of the wavelength or smaller (leaves, signs).</p></div></div>',
                     aside='Learns: the three propagation mechanisms. In a city the mobile is often reached only by these indirect paths.'))

    body = ('<div class="stage">' + fig_friis()
            + '<div class="f" style="display:grid;grid-template-columns:auto 1fr;gap:50px;align-items:center;margin-top:4px">'
            + M('L = 20\\log_{10}\\!\\left(\\frac{4\\pi d}{\\lambda}\\right)\\ \\text{dB}', 44)
            + '<p class="ann">Free-space loss between isotropic antennas; $d$ distance, $\\lambda$ wavelength. It goes into the budget $P_r = P_t + G_t + G_r - L$.</p></div></div>')
    out.append(slide(EB3, 'Free space: the Friis equation', body, aside='Learns: power spreads over a sphere; free-space path loss grows 20 dB per decade. Curve computed in values.fspl.'))

    gap = N.fspl(1000, 28e9) - N.fspl(1000, 900e6)
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1190px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_freq()}</div><div>'
            + li(f'From 900 MHz to 28 GHz the loss rises by about <b>{gap:.0f} dB</b> at every distance.')
            + li('The reason: a smaller wavelength means a smaller receive antenna area, not a "weaker" wave.')
            + li('Antennas with high gain win the loss back. That is why mmWave uses arrays (Chapter 6).')
            + '</div></div></div>')
    out.append(slide(EB3, 'Frequency matters', body, st='Between isotropic antennas', aside=f'Learns: a higher carrier has a larger free-space loss between isotropic antennas. Script: 20 log10(28/0.9) = {gap:.2f} dB.'))

    e = N.EX2
    st = Steps()
    stmt = 'A 2.4 GHz link spans 100 m in free space. The wavelength is $\\lambda = 0.125$ m. Both antennas are isotropic.'
    qs = [('a', 'Find the ratio inside the logarithm.', True), ('b', 'Find the free-space path loss.', True)]
    sol = (solhead() + st(f'\\frac{{4\\pi d}}{{\\lambda}} = \\frac{{4\\pi(100)}}{{{e["lam"]:.3f}}} \\approx {e["ratio"]:,.0f}'.replace(',', '{,}'), 'the ratio inside the logarithm', gap=0, size=42)
           + st(f'L = 20\\log_{{10}}({e["ratio"]:,.0f}) \\approx \\R{{{e["L"]:.0f}\\ \\text{{dB}}}}'.replace(',', '{,}'), 'Friis in dB', size=42)
           + '<p class="ann f" style="margin-top:20px">Ten times farther, 1 km, adds 20 dB: about 100 dB.</p>')
    out.append(example(EB3, 'Free-space loss', 'Example 2', 'EXAMPLE', stmt, qs, sol, cols=560))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 2. Script values.py EX2: lambda = c/f = {e["lam"]} m (given), ratio = {e["ratio"]:.1f}, L = {e["L"]:.2f} dB.</aside>')

    body = ('<div class="stage">' + fig_two_ray()
            + '<p class="ann f" style="margin-top:6px">Up to the <b>critical distance</b> the two rays add and cancel in turn around the free-space line. Well beyond it they nearly cancel, and the loss approaches 40 dB per decade: twice the free-space slope.</p></div>')
    out.append(slide(EB3, 'Two rays: the ground reflection', body,
                     aside='Learns: well beyond a critical distance, two-ray path loss approaches 40 dB per decade. Dashed: exact free-space curve and the far-field asymptote 20 log10(h_t h_r) − 40 log10 d. Slopes and d_c = 4 h_t h_r / lambda = 1.2 km for h_t 50 m, h_r 2 m, 900 MHz: Goldsmith 2019 draft Sec. 2.4 and Fig. 2.4. Curve computed in sec_c.two_ray_db.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1150px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_logdist()}</div><div>'
            + M('L(d) = L(d_0) + 10\\,n\\log_{10}\\!\\frac{d}{d_0}', 38)
            + '<p class="ann f" style="margin-top:20px">$d_0$: a reference distance where the loss $L(d_0)$ is known, often 1 m or 100 m.</p>'
            + '<p class="ann f" style="margin-top:12px">$n$: the path-loss exponent. Free space has $n = 2$, the far two-ray region $n = 4$.</p>'
            + '</div></div></div>')
    out.append(slide(EB3, 'The log-distance model', body, aside='Learns: one exponent n sums up an environment; path loss grows by 10n dB per decade.'))

    body = ('<div class="stage">' + fig_exponents()
            + '<p class="ann f" style="margin-top:4px">Cities and buildings with many floors give the largest exponents. The ranges are wide: a measured value for the site always beats the table.</p></div>')
    out.append(slide(EB3, 'Typical path-loss exponents', body, aside='Learns: typical values of n. Ranges: Goldsmith 2019 draft, Table 2.1.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1190px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_hata()}</div><div>'
            + li('Okumura drove through Tokyo and measured. Hata fitted formulas to those curves.')
            + li('Engineers read the curves: urban loss is largest, rural smallest.')
            + li('Valid for 150–1500 MHz and 1–20 km. Newer models (COST 231, 3GPP) extend the idea.')
            + '</div></div></div>')
    out.append(slide(EB3, 'Models from measurements', body, st='Okumura–Hata at 900 MHz, base station 30 m, mobile 1.5 m',
                     aside='Learns: empirical models fitted to measured city data. Curves computed from the Hata formulas in Goldsmith 2019 draft eqs. 2.62–2.64 (small/medium city, h_t 30 m, h_r 1.5 m, rural K = 35.94 for countryside); the formulas are not shown to students.'))

    body = ('<div class="stage">' + fig_indoor()
            + '<p class="ann f" style="margin-top:4px">Indoors, add a loss in dB for each wall and floor the signal crosses. The same wall type can measure quite differently from one study to the next.</p></div>')
    out.append(slide(EB3, 'Indoors: walls and floors', body,
                     aside='Learns: each wall or floor adds a loss in dB. Values near 1 GHz: plasterboard 3.4 dB, concrete 13 dB (Goldsmith 2019 draft Table 2.5); outdoor-to-indoor 8–20 dB at 0.9–3 GHz (Goldsmith 2019 draft Sec. 2.5.5).'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1190px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_demo()}</div><div>'
            + '<p class="lead" style="font-size:32px">Run <b>demos/ch1_pathloss.py</b>.</p>'
            + li('Move the exponent $n$: where does the link stop working?')
            + li('Raise the carrier frequency: what happens to the range?')
            + li('Add 10 dB of transmit power: how much farther can you go?')
            + '</div></div></div>')
    out.append(slide(EB3, 'Received power vs. distance', body, st='Demo', aside='Demo slide: 900 MHz, 30 dBm + 10 dBi, free-space reference at 100 m. Answer to the last question: 10 dB buys a factor 10^(10/(10n)) in range.'))

    out.append(summary_slide(EB3, EB3, [
        ('Three scales', '<p class="lead" style="font-size:32px">Path loss (km), shadowing (tens of m), multipath (wavelengths).</p>'),
        ('Free space', '<p class="lead" style="font-size:32px">+20 dB per decade of distance; higher carriers lose more between isotropic antennas.</p>'),
        ('Log-distance', M('L(d) = L(d_0) + 10\\,n\\log_{10}(d/d_0)', 36)),
        ('Real sites', '<p class="lead" style="font-size:32px">$n$ from 1.6 indoors to 6.5 in cities; walls and floors add dB.</p>')],
        'using the free-space formula in a city: with $n$ near 4, the loss at 1 km is tens of dB larger.'))
    return out
