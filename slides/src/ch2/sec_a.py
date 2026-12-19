"""Chapter 2, Section 1: cover, contents and 'Multipath and fading' (Week 4, first part)."""
import math
from common import *

EB1 = 'Multipath and fading'
SKY = '#6C8FD0'


# ---------------------------------------------------------------- figures
def fig_scales():
    """Slow trend over 200 m on the left, a 1 m zoom with fast fading on the right."""
    W, H = 1640, 440
    s = ''
    # left: mean power against distance with a thin band for the fast changes
    p = Plot(80, 50, 580, 300, (0, 200), (-110, -50), xname='distance (m)', yname='power (dBm)', xt=[(0, '0'), (100, '100'), (200, '200')], yt=[(-100, '−100'), (-80, '−80'), (-60, '−60')], xaxis_at=-110, tsize=22)
    p.curve(lambda d: -55 - 22 * math.log10(1 + d / 10) - 0.0 * d, 0, 200, color=NAVY, width=5)
    p.raw(f'<rect x="{p.X(94):.1f}" y="{p.Y(-72):.1f}" width="{p.X(100)-p.X(94):.1f}" height="{(p.Y(-88)-p.Y(-72)):.1f}" fill="none" stroke="{RED}" stroke-width="3"/>')
    s += p.svg() + lab(370, 410, 'over hundreds of metres: the slow trend (Chapter 1)', 24, color=NAVY, weight=600)
    # zoom arrow
    s += f'<path d="M{p.X(100)+4:.1f} {p.Y(-80):.1f} L 790 {p.Y(-80):.1f}" stroke="{RED}" stroke-width="3" stroke-dasharray="8 6" fill="none"/>' + arrowhead(826, p.Y(-80), 1, 0, RED, 16)
    # right: a 1 m stretch at 900 MHz, 3 wavelengths
    ch = Channel(seed=5)
    q = Plot(900, 50, 560, 300, (0, 3), (-40, 10), xname='position (λ)', yname='power (dB)', xt=[(0, '0'), (1, '1 λ'), (2, '2 λ'), (3, '3 λ')], yt=[(-30, '−30'), (-10, '−10'), (0, '0')], xaxis_at=-40, tsize=22)
    q.path([(x / 100, ch.db(x / 100)) for x in range(301)], color=BLUE, width=3.5)
    q.hline(0, color=GREY, dash='6 6', width=1.5)
    s += q.svg() + lab(1180, 410, 'over one metre at 900 MHz (λ = 33 cm): fast, deep dips', 24, color=BLUE, weight=600)
    return svg(W, H, s, 'Left: received power against distance over 200 metres falls smoothly. Right: a zoom on one metre shows fast deep dips every fraction of a wavelength', scale=0.98)


def building(x, y, w, h, fill=LIGHT):
    s = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{NAVY}" stroke-width="2.5"/>'
    for i in range(int(w // 56)):
        for j in range(int(h // 60)):
            s += f'<rect x="{x+16+i*56}" y="{y+16+j*60}" width="30" height="34" fill="#FFFFFF" stroke="{GREY}" stroke-width="1.2"/>'
    return s


def car(x, y, color=RED):
    return (f'<rect x="{x-44}" y="{y-18}" width="88" height="30" rx="8" fill="{color}"/><rect x="{x-24}" y="{y-34}" width="48" height="22" rx="6" fill="{color}"/>'
            f'<circle cx="{x-24}" cy="{y+14}" r="9" fill="{INK}"/><circle cx="{x+24}" cy="{y+14}" r="9" fill="{INK}"/>')


def fig_paths():
    W, H = 1640, 520
    s = f'<line x1="40" y1="460" x2="1600" y2="460" stroke="{GREY}" stroke-width="3"/>'            # ground
    s += building(420, 40, 300, 180) + building(880, 380, 200, 80, '#F2F4FA')
    s += f'<line x1="150" y1="460" x2="150" y2="300" stroke="{NAVY}" stroke-width="6"/><rect x="132" y="268" width="36" height="36" fill="{RED}"/>'
    s += lab(150, 240, 'transmitter', 26, color=NAVY, weight=700)
    s += car(1480, 440) + lab(1470, 360, 'receiver in a car', 26, color=RED, weight=700)
    tx, ty, rx, ry = 168, 290, 1440, 410
    s += f'<path d="M{tx} {ty} L{rx} {ry}" stroke="{BLUE}" stroke-width="3.5" fill="none"/>'                                  # direct, clear of the buildings
    s += f'<path d="M{tx} {ty} L510 220 L{rx} {ry}" stroke="{SKY}" stroke-width="3.5" fill="none" stroke-dasharray="12 7"/>'    # reflection: equal angles at the underside of the tall building
    s += f'<path d="M{tx} {ty+16} L1151 460 L{rx} {ry}" stroke="{GREEN}" stroke-width="3.5" fill="none" stroke-dasharray="12 7"/>'  # ground bounce, equal angles at the ground
    s += f'<path d="M{tx} {ty+16} L900 380 L{rx} {ry+20}" stroke="{GOLD}" stroke-width="3.5" fill="none" stroke-dasharray="3 7"/>'  # bends over the edge of the low roof
    s += lab(740, 130, 'reflection off a building', 26, 'start', '#3E66AD', 700) + lab(1151, 494, 'ground reflection', 26, 'middle', GREEN, 700)
    s += lab(520, 498, 'diffraction over a roof edge', 26, 'start', '#B08A10', 700) + lab(900, 345, 'direct path', 26, 'middle', BLUE, 700)
    return svg(W, H, s, 'A street with a transmitter, a car, and four routes of the signal: direct, reflected off a building, reflected off the ground and diffracted over a roof edge', scale=0.97)


def wavepanel(x, y, w, h, ph, label, lab2):
    """Two sine waves (blue, red) and their sum (navy), phase offset ph of the second one."""
    amp = h / 5
    s = f'<line x1="{x}" y1="{y}" x2="{x+w}" y2="{y}" stroke="{GREY}" stroke-width="1.5"/>'
    n = 200
    for fn, c, wd in ((lambda t: math.sin(t), BLUE, 3), (lambda t: math.sin(t + ph), RED, 3), (lambda t: math.sin(t) + math.sin(t + ph), NAVY, 6)):
        pts = [(x + w * i / n, y - amp * fn(4 * math.pi * i / n)) for i in range(n + 1)]
        s += '<path d="' + ''.join(('M' if i == 0 else 'L') + f'{a:.1f} {b:.1f}' for i, (a, b) in enumerate(pts)) + f'" fill="none" stroke="{c}" stroke-width="{wd}"/>'
    s += lab(x + w / 2, y - 2.55 * amp, label, 28, color=NAVY, weight=700) + lab(x + w / 2, y + 2.9 * amp, lab2, 26, color=INK)
    return s


def fig_two_waves():
    W, H = 1640, 520
    s = wavepanel(30, 270, 740, 400, 0, 'In step: the sum is twice as large', 'two copies of equal strength at the same point of the cycle')
    s += wavepanel(870, 270, 740, 400, math.pi, 'Half a cycle apart: the sum is zero', 'equal copies: one peaks when the other is in its trough')
    s += lab(820, 28, 'blue: copy 1    red: copy 2    dark: received sum', 24, color=GREY)
    s += f'<line x1="820" y1="30" x2="820" y2="490" stroke="#D5D9E6" stroke-width="2"/>'
    return svg(W, H, s, 'Two equal sine waves. When they are in step the sum has twice the amplitude; when they are half a cycle apart the sum is zero', scale=0.97)


def arrows_diagram(cx, cy, amps_ph, scale, color_list):
    """Tip-to-tail arrows of the paths and the red resultant; the drawing is centred on (cx, cy). Returns svg and the sum length."""
    pts, x, y = [(0.0, 0.0)], 0.0, 0.0
    for a, ph in amps_ph:
        x, y = x + scale * a * math.cos(ph), y - scale * a * math.sin(ph)
        pts.append((x, y))
    mx = (min(p[0] for p in pts) + max(p[0] for p in pts)) / 2
    my = (min(p[1] for p in pts) + max(p[1] for p in pts)) / 2
    pts = [(cx + a - mx, cy + b - my) for a, b in pts]
    s = ''
    for (x0, y0), (x1, y1), c in zip(pts, pts[1:], color_list):
        s += f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{c}" stroke-width="5"/>' + arrowhead(x1, y1, x1 - x0, y1 - y0, c, 14)
    (x0, y0), (x1, y1) = pts[0], pts[-1]
    s += f'<line x1="{x0:.1f}" y1="{y0:.1f}" x2="{x1:.1f}" y2="{y1:.1f}" stroke="{RED}" stroke-width="8"/>' + arrowhead(x1, y1, x1 - x0, y1 - y0, RED, 22)
    return s, math.hypot(x1 - x0, y1 - y0) / scale


def fig_phasors():
    W, H = 1640, 560
    base = [(1.0, 0.2), (0.8, 1.5), (0.7, 2.9), (0.9, 4.3), (0.6, 5.4)]                # amplitude and angle of five paths
    cosines = [0.9, 0.35, -0.4, -0.8, 0.1]                                               # how fast each angle turns with distance
    def at(x):
        return [(a, ph + 2 * math.pi * c * x) for (a, ph), c in zip(base, cosines)]
    # choose three positions in one wavelength: largest, middle and smallest sum
    cand = [i / 200 for i in range(201)]
    def tot(x):
        re = sum(a * math.cos(p) for a, p in at(x)); im = sum(a * math.sin(p) for a, p in at(x)); return math.hypot(re, im)
    xs = sorted(cand, key=tot)
    pos = [xs[-1], xs[len(xs) // 2], xs[0]]
    names = ['large sum', 'medium sum', 'tiny sum']
    cols = [NAVY, BLUE, SKY, GREEN, '#B08A10']
    s = ''
    for i, (x, nm) in enumerate(zip(pos, names)):
        ox = 280 + i * 540
        d, L = arrows_diagram(ox, 280, at(x), 120, cols)
        s += d
        s += lab(ox, 70, f'position {i+1}', 30, color=NAVY, weight=700)
        s += f'<rect x="{ox-130}" y="470" width="{max(L / 3.2 * 260, 6):.1f}" height="34" fill="{RED}" opacity="0.85"/>' + lab(ox + 150, 497, nm, 26, 'start', RED, 700)
        s += lab(ox, 535, 'size of the red arrow = received amplitude', 20, color=GREY) if i == 1 else ''
    return svg(W, H, s, 'Three phasor diagrams of five paths at three nearby positions: the same five arrows add to a large, a medium and a nearly zero resultant', scale=0.97)


def fig_standing():
    W, H = 1640, 460
    p = Plot(100, 40, 1000, 300, (0, 4), (0, 4.6), xname='position', yname='power', xt=[(i, f'{i} λ') for i in range(0, 5)], yt=[(0, '0'), (1, '1'), (4, '4')], tsize=24)
    p.curve(lambda x: 4 * math.cos(2 * math.pi * x) ** 2, 0, 4, color=NAVY, width=4.5, n=800)
    for k in range(8):
        xn = 0.25 + 0.5 * k
        p.dot(xn, 0, RED, 9)
    p.text(0.75, 3.4, 'null', 26, 'middle', RED, dx=0, weight=700)
    p.raw(f'<line x1="{p.X(0.75):.1f}" y1="{p.Y(3.15):.1f}" x2="{p.X(0.75):.1f}" y2="{p.Y(0.35):.1f}" stroke="{RED}" stroke-width="2"/>' + arrowhead(p.X(0.75), p.Y(0.2), 0, 1, RED, 12))
    # bracket for one spacing
    s = p.svg() + f'<line x1="{p.X(0.25):.1f}" y1="372" x2="{p.X(0.75):.1f}" y2="372" stroke="{RED}" stroke-width="3"/>' + arrowhead(p.X(0.75), 372, 1, 0, RED, 12) + arrowhead(p.X(0.25), 372, -1, 0, RED, 12)
    s += lab((p.X(0.25) + p.X(0.75)) / 2, 408, 'λ/2', 28, color=RED, weight=700)
    # numbers
    s += lab(1200, 90, 'Distance between nulls', 28, 'start', NAVY, 700)
    for k, (f, name) in enumerate(((0.9e9, '900 MHz'), (2.4e9, '2.4 GHz'), (28e9, '28 GHz'))):
        s += lab(1200, 150 + 74 * k, f'{name}', 26, 'start', BLUE, 700) + lab(1200, 182 + 74 * k, f'λ = {V.lam(f)*100:.1f} cm, nulls {V.lam(f)*50:.1f} cm apart', 24, 'start', INK, 600)
    return svg(W, H, s, 'Two equal waves from opposite directions make a standing pattern with a null every half wavelength; at 900 MHz the nulls are 17 centimetres apart', scale=0.97)


def fig_trace(ch=None, fd=25, w=1600, h=420, ylo=-35, yhi=12, mark=-20, t1=1.0, xlabel='time (s)'):
    ch = ch or Channel(seed=5)
    p = Plot(110, 60, w - 330, h - 130, (0, t1), (ylo, yhi), xname=xlabel, yname='power (dB)', xt=[(0, '0'), (t1 / 2, f'{t1/2:g}'), (t1, f'{t1:g}')], yt=ticks(ylo + 5, yhi, 10) if False else [(-30, '−30'), (-20, '−20'), (-10, '−10'), (0, '0'), (10, '10')], xaxis_at=ylo, grid=True, tsize=24)
    tr = ch.trace(fd, 0, t1, 800)
    p.path(tr, color=BLUE, width=3.5)
    p.hline(0, color=NAVY, dash='10 8', width=2.5)
    p.text(t1 * 1.01, 0, 'average', 24, 'start', NAVY, dy=8, weight=600)
    if mark is not None:
        p.hline(mark, color=RED, dash='10 8', width=2)
        p.text(t1 * 1.01, mark, f'{mark} dB', 24, 'start', RED, dy=8, weight=600)
    return p, tr


def fig_trace_slide():
    p, tr = fig_trace(fd=25)
    return svg(1600, 420, p.svg(), 'Simulated received power in dB against time for a receiver at 30 km/h on 900 MHz: smooth peaks and short deep fades far below the average', scale=0.98)


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append('''<section class="slide cover" data-p="">
 <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">
  <div>
   <p class="cv-eb">EE 414 &nbsp;•&nbsp; Wireless Communications</p>
   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>
   <p class="cv-ch">CHAPTER 2</p>
   <p class="cv-t" style="margin-top:18px">Fading and<br>Multipath</p>
  </div>
  <p class="bignum">2</p>
 </div>
 <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; multipath, Rayleigh and Rician fading, Doppler, delay spread</p></div>
 <aside>Cover of the Chapter 2 deck.</aside>
</section>
''')
    toc = ['Multipath and fading', 'Rayleigh and Rician fading', 'Doppler and time variation', 'Delay spread and frequency selectivity']
    items = ''.join(f'<p><b>{i+1}</b>{t}</p>' for i, t in enumerate(toc))
    out.append(slide('Contents', 'What this chapter covers', f'<div class="stage"><div class="toc">{items}</div>'
                     '<p class="ann" style="margin-top:40px">Weeks 4 and 5. One question runs through the chapter: <b>why does the received signal change from moment to moment and from frequency to frequency?</b></p></div>',
                     aside='Sections of Chapter 2.'))

    out.append(opener(1, EB1))
    body = ('<div class="stage">' + fig_scales()
            + '<p class="lead f" style="margin-top:24px">Chapter 1 gave the <b>average</b> power. Look closely and the power moves by tens of dB within a few centimetres. This is <b>fading</b>.</p></div>')
    out.append(slide(EB1, 'The fast scale', body, aside='Learns: Chapter 1 averaged over wavelengths; zooming in shows power changing over a few centimetres. Left curve is only schematic; right trace is simulated (sum of 24 plane waves). Wavelength at 900 MHz = 33.3 cm (values.lam).'))

    body = ('<div class="stage">' + fig_paths()
            + '<p class="ann f" style="margin-top:12px">Every route has its own length, so every copy arrives with its own delay and strength. The receiver adds them all up. This is <b>multipath</b>.</p></div>')
    out.append(slide(EB1, 'Many paths to one receiver', body, aside='Learns: reflection, scattering and diffraction create several copies of the signal that arrive by different routes.'))

    body = ('<div class="stage">' + fig_two_waves()
            + '<p class="ann f" style="margin-top:12px">A change of a few centimetres in the route is enough to turn the left picture into the right one.</p></div>')
    out.append(slide(EB1, 'Two waves, two outcomes', body, aside='Learns: two copies in step add, copies half a cycle apart cancel. Full cancellation needs equal amplitudes.'))

    body = ('<div class="stage">' + fig_phasors()
            + '<p class="ann f" style="margin-top:6px">Each path is an <b>arrow</b>: its length is the strength and its angle is the phase. The receiver sees the <b>sum</b> of the arrows. We assume the copies arrive so close in time that the receiver cannot tell them apart: this is the <b>narrowband</b> case.</p></div>')
    out.append(slide(EB1, 'Many waves: a sum of arrows', body, aside='Learns: the received signal is the sum of path arrows; moving a little rotates each arrow by a different amount. Same five arrows at three positions within one wavelength: the positions are the ones with the largest, the median and the smallest sum. Narrowband assumption: Goldsmith 2005 Sec. 3.2.', k=0.95))

    body = ('<div class="stage">' + fig_standing()
            + '<p class="ann f" style="margin-top:8px">Two equal waves from opposite directions produce nulls half a wavelength apart. With many paths the spacing varies, but the <b>scale</b> is the same: a fraction of a wavelength.</p></div>')
    out.append(slide(EB1, 'A quarter of a wavelength changes everything', body, aside='Learns: moving a few centimetres changes the sum. Two equal waves from opposite directions: power 4cos^2(2 pi x / lambda), nulls half a wavelength apart. lambda = 33.3 cm at 900 MHz, 12.5 cm at 2.4 GHz, 1.07 cm at 28 GHz (values.lam).'))

    body = ('<div class="stage">' + fig_trace_slide()
            + '<p class="ann f" style="margin-top:6px">Simulated: a receiver at 30 km/h on 900 MHz. Most of the time the power is near the average or above. A few short, deep dips fall 20 dB or more below it.</p></div>')
    out.append(slide(EB1, 'Received power over time', body, st='Simulated', aside='Learns: a moving receiver sees deep, short fades and longer smooth peaks. Trace from the sum-of-plane-waves model in common.Channel, 25 Hz Doppler (30 km/h at 900 MHz = 8.33 m/s / 0.333 m).'))

    out.append(summary_slide(EB1, EB1, [
        ('Multipath', '<p class="lead" style="font-size:32px">Reflections, scattering and diffraction deliver several copies by different routes.</p>'),
        ('Sum of arrows', '<p class="lead" style="font-size:32px">The receiver adds the copies as arrows. Their sum changes when the receiver moves a fraction of a wavelength.</p>'),
        ('Fading', '<p class="lead" style="font-size:32px">Power moves by tens of dB around its average, with short deep fades.</p>'),
        ('Scale', '<p class="lead" style="font-size:32px">Two equal waves give nulls λ/2 apart, 17 cm at 900 MHz. With many paths the spacing varies.</p>')],
        'thinking that a fade means the transmitter is weak: the average power is unchanged, the copies simply cancel at that point.'))
    return out
