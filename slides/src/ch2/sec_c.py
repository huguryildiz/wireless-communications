"""Chapter 2, Section 3: Doppler and time variation (Week 4, third part)."""
import math
from common import *
from sec_a import car, fig_trace

EB3 = 'Doppler and time variation'
SKY = '#6C8FD0'


def fig_doppler_geom():
    W, H = 1640, 520
    s = ''
    rows = [(130, 'towards', 'waves arrive more often than they are sent', 'received frequency  f_{c} + f_{D}', GREEN, 1), (370, 'away', 'waves arrive less often than they are sent', 'received frequency  f_{c} − f_{D}', RED, -1)]
    for y, nm, txt, fr, c, sgn in rows:
        tx = 120
        s += f'<line x1="{tx}" y1="{y+60}" x2="{tx}" y2="{y-60}" stroke="{NAVY}" stroke-width="6"/><rect x="{tx-14}" y="{y-80}" width="28" height="30" fill="{RED}"/>'
        for k in range(1, 12):
            r = 60 * k
            a = math.degrees(math.asin(min(1, 105 / r))) if r > 105 else 35        # keep each row's arcs inside its own band
            a = min(35, a)
            s += f'<path d="M{tx + r*math.cos(math.radians(-a)):.1f} {y + r*math.sin(math.radians(-a)):.1f} A{r} {r} 0 0 1 {tx + r*math.cos(math.radians(a)):.1f} {y + r*math.sin(math.radians(a)):.1f}" fill="none" stroke="{SKY}" stroke-width="2.5" opacity="0.8"/>'
        cx = 700 if sgn > 0 else 560
        s += car(cx, y + 34, c)
        x0, x1 = (cx + 70, cx + 70 + 110) if sgn < 0 else (cx - 70, cx - 70 - 110)
        s += wire(cx + (70 if sgn < 0 else -70), y + 34, cx + (190 if sgn < 0 else -190), y + 34, c)
        s += lab(1020, y - 6, f'driving {nm}', 30, 'start', c, 700) + lab(1020, y + 32, txt, 24, 'start', INK) + lab(1020, y + 68, fr, 28, 'start', NAVY, 700)
    return svg(W, H, s, 'A transmitter with circular wavefronts. A car driving towards it meets the waves more often and receives a higher frequency; a car driving away meets them less often and receives a lower frequency', scale=0.97)


def fig_doppler_speed():
    W, H = 1250, 520
    p = Plot(130, 40, 900, 380, (0, 320), (0, 1100), xname='speed (km/h)', yname='f_{D} (Hz)', xt=[(0, '0'), (100, '100'), (200, '200'), (300, '300')], yt=[(0, '0'), (250, '250'), (500, '500'), (750, '750'), (1000, '1000')], grid=True, tsize=24)
    for f, c, nm in ((0.9e9, NAVY, '900 MHz'), (2.0e9, BLUE, '2 GHz'), (3.5e9, RED, '3.5 GHz')):
        p.path([(v, V.fd_max(v / 3.6, f)) for v in (0, 320)], color=c, width=5)
        p.text(322, V.fd_max(320 / 3.6, f), nm, 26, 'start', c, dx=8, dy=8, weight=700)
    for nm, v in (('walking', 5), ('car, town', 50), ('car, motorway', 120), ('high-speed train', 300)):
        p.vline(v, color='#C5CBE0', dash='5 6', width=2)
    s = p.svg()
    for nm, v, y in (('town', 50, 80), ('motorway', 120, 80), ('train', 300, 80)):
        s += lab(p.X(v), 30, nm, 22, 'middle', GREY, 600)
    return svg(W, H, s, 'Maximum Doppler shift in hertz against speed in kilometres per hour for carriers of 900 MHz, 2 GHz and 3.5 GHz: straight lines, steeper for higher carriers', scale=0.95)


def fig_spectrum():
    W, H = 1250, 420
    s = ''
    # left: transmitted tone
    s += f'<line x1="60" y1="330" x2="520" y2="330" stroke="{INK}" stroke-width="2.5"/>' + arrowhead(530, 330, 1, 0)
    s += f'<line x1="290" y1="330" x2="290" y2="110" stroke="{NAVY}" stroke-width="6"/>' + arrowhead(290, 100, 0, -1, NAVY, 20)
    s += lab(290, 380, 'f_{c}', 28, color=INK) + lab(290, 60, 'transmitted tone', 28, color=NAVY, weight=700)
    # right: Doppler spectrum
    ox, oy, wd = 880, 330, 270                                 # centre, baseline, half width of f_D
    s += f'<line x1="{ox-380}" y1="{oy}" x2="{ox+380}" y2="{oy}" stroke="{INK}" stroke-width="2.5"/>' + arrowhead(ox + 390, oy, 1, 0)
    pts = [(-0.995 + 1.99 * i / 400) for i in range(401)]
    d = ''.join(('M' if i == 0 else 'L') + f'{ox + x*wd:.1f} {oy - min(60 / math.sqrt(1 - x*x), 210):.1f}' for i, x in enumerate(pts))
    s += f'<path d="{d} L{ox+0.995*wd:.1f} {oy} L{ox-0.995*wd:.1f} {oy} Z" fill="{PALE}" stroke="{RED}" stroke-width="4"/>'
    for sg in (-1, 1):
        s += f'<line x1="{ox+sg*wd}" y1="{oy+10}" x2="{ox+sg*wd}" y2="{oy-210}" stroke="{GREY}" stroke-width="2" stroke-dasharray="6 6"/>'
        s += lab(ox + sg * wd, oy + 46, 'f_{c} + f_{D}' if sg > 0 else 'f_{c} − f_{D}', 26, color=INK)
    s += lab(ox, oy + 46, 'f_{c}', 26, color=INK) + lab(ox, 60, 'received: a band of width 2 f_{D}', 28, color=RED, weight=700)
    return svg(W, H, s, 'Left: a single transmitted tone at the carrier frequency. Right: the received signal spreads over a band from the carrier minus the maximum Doppler shift to the carrier plus it, with a U-shaped profile', scale=0.95)


def fig_two_rates():
    W, H = 1640, 440
    s = ''
    ch = Channel(seed=5)
    for i, fd in enumerate((5, 50)):
        y0 = 20 + i * 215
        p = Plot(120, y0 + 30, 1250, 130, (0, 1), (-45, 10), xaxis_at=-45, yt=[(-30, '−30'), (0, '0')], xt=[(0, '0'), (0.5, '0.5'), (1, '1 s')] if i == 1 else [], tsize=22)
        p.path(ch.trace(fd, 0, 1, 900), color=BLUE if i == 0 else RED, width=3.2)
        p.hline(0, color=GREY, dash='8 6', width=1.5)
        s += p.svg() + lab(1440, y0 + 70, f'f_{{D}} = {fd} Hz', 30, 'start', BLUE if i == 0 else RED, 700) + lab(1440, y0 + 104, 'walking, 1 GHz' if fd == 5 else 'car, 1 GHz', 22, 'start', GREY)
    return svg(W, H, s, 'The same one second of fading at a Doppler shift of 5 Hz and of 50 Hz: ten times the Doppler gives ten times as many fades per second', scale=0.97)


def fig_coherence():
    W, H = 1250, 500
    p = Plot(130, 40, 900, 360, (0, 3), (-0.4, 1.1), xname='time gap', yname='similarity', xt=[(0, '0'), (1, '1/f_{D}'), (2, '2/f_{D}'), (3, '3/f_{D}')], yt=[(0, '0'), (0.5, '0.5'), (1, '1')], xaxis_at=0, grid=False, tsize=24)
    p.curve(lambda x: V.j0(2 * math.pi * x), 0, 3, color=BLUE, width=5, n=300)
    p.vline(1, color=RED, dash='8 6', width=3, y0=-0.4, y1=1.1)
    p.dot(1, V.j0(2 * math.pi), RED, 10)
    p.text(1.04, 0.55, 'T_{c} ≈ 1/f_{D}', 32, 'start', RED, weight=700)
    p.text(0.05, 1.0, 'same moment', 24, 'start', GREY, dy=-10, weight=600)
    p.text(1.7, -0.3, 'later: almost unrelated', 26, 'start', GREY, weight=600)
    return svg(W, H, p.svg(), 'Similarity of the channel at two moments against the time gap between them, in units of one over the maximum Doppler shift: it drops from one to about 0.2 at the coherence time and then stays small', scale=0.95)


def fig_packet(fd, T, tmax, w=1580):
    """Fading trace over tmax seconds with a packet of duration T marked and the coherence time bracket."""
    ch = Channel(seed=5)
    p = Plot(110, 70, w - 270, 280, (0, tmax * 1e3), (-45, 10), xname='time (ms)', yname='power (dB)', xt=[(0, '0'), (tmax * 500, f'{tmax*500:g}'), (tmax * 1000, f'{tmax*1000:g}')], yt=[(-30, '−30'), (0, '0')], xaxis_at=-45, tsize=22)
    p.path([(t * 1e3, ch.db(fd * t)) for t in [tmax * i / 900 for i in range(901)]], color=BLUE, width=3.2)
    p.hline(0, color=GREY, dash='8 6', width=1.5)
    t0 = tmax * 1e3 * 0.12
    p.raw(f'<rect x="{p.X(t0):.1f}" y="{p.y}" width="{max(p.X(t0+T*1e3)-p.X(t0), 4):.1f}" height="{p.h}" fill="{RED}" opacity="0.35"/>')
    s = p.svg() + lab(p.X(t0) + 14, 112, 'one packet, 1 ms', 24, 'start', RED, 700)
    tc = 1 / fd * 1e3
    xa, xb = p.X(tmax * 1e3 * 0.45), p.X(tmax * 1e3 * 0.45 + tc)
    s += f'<line x1="{xa:.1f}" y1="392" x2="{xb:.1f}" y2="392" stroke="{NAVY}" stroke-width="3"/>' + arrowhead(xa, 392, -1, 0, NAVY, 12) + arrowhead(xb, 392, 1, 0, NAVY, 12)
    s += lab((xa + xb) / 2, 432, f'T_{{c}} ≈ {tc:.0f} ms', 26, color=NAVY, weight=700)
    return svg(w, 460, s, 'Fading trace for a car at 50 km per hour on 900 MHz over 100 milliseconds, with a one-millisecond packet shaded and the coherence time of 24 milliseconds as a bracket', scale=0.97)


def fig_slowfast():
    W, H = 1640, 580
    s = ''
    ch = Channel(seed=5)
    for i, (T, nm, note) in enumerate(((0.1, 'Slow fading: symbol time 0.1 T_{c}', 'the channel is nearly constant during each symbol'), (2.0, 'Fast fading: symbol time 2 T_{c}', 'the channel changes inside each symbol'))):
        y0 = 20 + i * 265
        p = Plot(80, y0 + 100, 1400, 100, (0, 6), (-30, 8), xaxis_at=-30, xt=[(0, '0'), (3, '3 T_{c}'), (6, '6 T_{c}')] if False else [], yt=[], tsize=20)
        p.path([(t, ch.db(t)) for t in [6 * j / 900 for j in range(901)]], color=BLUE, width=3.2)   # time in units of T_c = 1 / f_D: 1 wavelength per T_c
        s += p.svg() + lab(80, y0 + 28, nm, 30, 'start', NAVY, 700) + lab(80, y0 + 62, note, 25, 'start', INK)
        n = int(round(6 / T))
        for k in range(n):
            x0, x1 = p.X(k * T), p.X(min((k + 1) * T, 6))
            s += f'<rect x="{x0+1:.1f}" y="{y0+228:.1f}" width="{max(x1-x0-2, 1):.1f}" height="34" fill="{LIGHT}" stroke="{NAVY}" stroke-width="1.5"/>'
        s += lab(1500, y0 + 252, 'symbols', 24, 'start', GREY) + lab(1500, y0 + 160, 'channel', 24, 'start', BLUE)
        s += lab(80, y0 + 226 + 52, '6 T_{c} of time', 22, 'start', GREY) if i == 1 else ''
    return svg(W, H, s, 'Two timelines over six coherence times with a row of symbols below: with symbols of 0.1 coherence time the channel does not change inside a symbol; with symbols of 2 coherence times it changes inside each symbol', scale=0.97)


# ---------------------------------------------------------------- slides
def build():
    out = [opener(3, EB3)]
    body = ('<div class="stage">' + fig_doppler_geom()
            + '<div class="f" style="display:grid;grid-template-columns:600px 1fr;gap:50px;align-items:center;margin-top:6px">' + M('f_D = \\frac{v}{\\lambda}', 52)
            + '<p class="ann">$v$: speed, $\\lambda = c/f_c$: wavelength. This is the <b>largest</b> shift. It occurs when the receiver moves straight towards or away from the transmitter; moving across the line gives zero.</p></div></div>')
    out.append(slide(EB3, 'A moving receiver shifts the frequency', body, aside='Learns: Doppler shift of one path. f_D = v / lambda is the maximum; a path at angle theta to the direction of motion gives f_D cos(theta). Goldsmith 2005 Sec. 3.2.', k=0.95))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_doppler_speed()}</div><div>'
            + li(f'Walking, 5 km/h, 900 MHz: <b>{V.DOPPLER[("walking 5 km/h", 0.9e9)]:.0f} Hz</b>.')
            + li(f'Car, 120 km/h, 2 GHz: <b>{V.DOPPLER[("car 120 km/h", 2e9)]:.0f} Hz</b>.')
            + li(f'Train, 300 km/h, 3.5 GHz: <b>{V.DOPPLER[("train 300 km/h", 3.5e9)]:.0f} Hz</b>.')
            + '<p class="ann f" style="margin-top:14px">Double the speed or the carrier: double the shift.</p></div></div></div>')
    out.append(slide(EB3, 'How big is the Doppler shift?', body, aside='Learns: typical Doppler shifts. values.DOPPLER: ' + '; '.join(f'{n} at {f/1e9:g} GHz = {v:.1f} Hz' for (n, f), v in V.DOPPLER.items() if f == 2e9) + '. A shift of a few hundred hertz is tiny compared with the carrier but matters for how fast the channel changes.'))

    e = V.EX3
    st = Steps()
    stmt = f'A car drives at 108 km/h straight towards a base station that transmits at {e["f"]/1e9:g} GHz. At this carrier the wavelength is {e["lam"]:.2f} m.'
    qs = [('a', 'Convert the speed to m/s.', True), ('b', 'Find the maximum Doppler shift.', True)]
    sol = (solhead() + st(f'v = 108\\ \\text{{km/h}} = \\frac{{108}}{{3.6}}\\ \\text{{m/s}} = {e["v"]:.0f}\\ \\text{{m/s}}', 'divide km/h by 3.6', gap=0, size=42)
           + st(f'f_D = \\frac{{v}}{{\\lambda}} = \\frac{{{e["v"]:.0f}}}{{{e["lam"]:.2f}}} = \\R{{{e["fd"]:.0f}\\ \\text{{Hz}}}}', '0.1 ppm of the carrier', size=42)
           + '<p class="ann f" style="margin-top:14px">Driving straight at the base station, the direct path arrives at 2 GHz + 200 Hz.</p>')
    out.append(example(EB3, 'Doppler shift of a car', 'Example 3', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.92))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 3. values.EX3: lambda = {e["lam"]} m, v = {e["v"]} m/s, f_D = {e["fd"]} Hz.</aside>')

    body = ('<div class="stage">' + fig_spectrum()
            + '<p class="ann f" style="margin-top:16px">Paths arrive from many directions, so each has its own shift between −f<sub>D</sub> and +f<sub>D</sub>. The sum is a <b>band</b> of frequencies, not a single tone. The U shape is the classical case of waves arriving evenly from all directions.</p></div>')
    out.append(slide(EB3, 'One tone becomes a band', body, aside='Learns: the Doppler spectrum. Classical (uniform scattering) U-shaped spectrum 1/sqrt(1-(f/fD)^2): Goldsmith 2005 Sec. 3.2 and 3.3.3. Drawn clipped near the edges where it is theoretically infinite.'))

    body = ('<div class="stage">' + fig_two_rates()
            + '<p class="ann f" style="margin-top:10px">The fade pattern is fixed in space; the receiver drives through it. A faster receiver, or a higher carrier, crosses the same pattern in less time, so the signal changes faster.</p></div>')
    out.append(slide(EB3, 'Faster means more fades', body, st='Simulated', aside='Learns: fade rate grows with the Doppler shift. Same fading pattern, position = f_D x time (in wavelengths): 5 Hz and 50 Hz.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_coherence()}</div><div>'
            + '<p class="lead" style="font-size:30px">The channel stays about the same for a time of the order of the <b>coherence time</b>.</p>'
            + '<div class="f" style="margin-top:18px">' + M('T_c \\approx \\frac{1}{f_D}', 52) + '</div>'
            + '<p class="ann f" style="margin-top:14px">An order of magnitude: the channel changes little over times much shorter than $T_c$. Textbooks use slightly different constants.</p></div></div></div>')
    out.append(slide(EB3, 'Coherence time', body, aside=f'Learns: coherence time Tc ~ 1/f_D, with f_D the maximum Doppler shift. Curve: classical correlation J0(2 pi f_D t); at t = 1/f_D it is {V.j0(2*math.pi):.2f}. Other constants in use (0.423/f_D, 9/(16 pi f_D)) follow from other correlation levels. Goldsmith 2005 Sec. 3.3.3: Tc ~ 1/B_d.'))

    e = V.EX4
    st = Steps()
    stmt = f'A car drives at 50 km/h on a 900 MHz network. Data packets last 1 ms; a streaming burst lasts 100 ms.'
    qs = [('a', 'Find $f_D$ and $T_c$.', True), ('b', 'How does the packet compare with $T_c$? And the burst?', True)]
    sol = (solhead() + st(f'f_D = \\frac{{v}}{{\\lambda}} = \\frac{{13.9}}{{0.333}} \\approx \\R{{{e["fd"]:.1f}\\ \\text{{Hz}}}}', '50 km/h = 13.9 m/s, λ = 0.333 m', gap=0, size=40)
           + st(f'T_c \\approx \\frac{{1}}{{f_D}} \\approx \\R{{{e["Tc"]*1e3:.0f}\\ \\text{{ms}}}}', '', size=40)
           + f'<p class="ann f" style="margin-top:10px">A 1 ms packet is {e["ratio"]*100:.0f} % of $T_c$: the channel is almost constant during it. The 100 ms burst lasts about {e["burst_Tc"]:.0f} $T_c$: it sees several different channel states.</p>'
           + f'<div class="f">{fig_packet(e["fd"], 1e-3, 0.1, 1000)}</div>')
    out.append(example(EB3, 'A packet inside a fade', 'Example 4', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.82))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 4. values.EX4: f_D = {e["fd"]:.2f} Hz, Tc = {e["Tc"]*1e3:.1f} ms, packet/Tc = {e["ratio"]:.3f}, burst/Tc = {e["burst_Tc"]:.1f}.</aside>')

    body = ('<div class="stage">' + fig_slowfast()
            + '<p class="ann f" style="margin-top:8px">A receiver estimates the channel from known <b>pilot</b> symbols. A larger Doppler spread requires more frequent pilots for channel tracking. In fast fading even one symbol sees a changing channel.</p>'
            + '<p class="ann f" style="margin-top:8px">Here slow and fast compare the symbol time with T<sub>c</sub>. Chapter 1 used the same words for scale: shadowing is the slow wander, multipath fading the fast dips.</p></div>')
    out.append(slide(EB3, 'Slow fading and fast fading', body, aside='Learns: slow fading means symbol time much shorter than Tc, fast fading means symbol time longer than Tc. The words also have a scale meaning (shadowing slow, multipath fast), used in Chapter 1 and in many course notes. Goldsmith 2005 Sec. 3.3.3 and Table of channel types.'))

    ch = Channel(seed=5)
    pp, _ = fig_trace(fd=25, w=1250, h=420, mark=None)
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{svg(1250, 420, pp.svg(), "Preview of the live fading demo: power in dB against time", scale=0.95)}</div><div>'
            + '<p class="lead" style="font-size:30px">Run <b>demos/ch2_fading.py</b>.</p>'
            + li('Drag the position slider: watch the arrows add up and the power point move on the trace.')
            + li('Double the speed: how does the fade spacing change?')
            + li('Go from 900 MHz to 3.5 GHz at the same speed.')
            + '</div></div></div>')
    out.append(slide(EB3, 'Fading trace', body, st='Demo', aside='Demo slide. Answers: doubling the speed halves the time between fades; at the same speed 3.5 GHz has f_D about 3.9 times that at 900 MHz.'))

    out.append(summary_slide(EB3, EB3, [
        ('Doppler shift', M('f_D = v/\\lambda', 40)),
        ('Doppler spectrum', '<p class="lead" style="font-size:32px">Paths from many directions spread one tone over −f<sub>D</sub> to +f<sub>D</sub>.</p>'),
        ('Coherence time', M('T_c \\approx 1/f_D', 40)),
        ('Slow or fast', '<p class="lead" style="font-size:32px">Compare the symbol time with T<sub>c</sub>. A larger Doppler spread requires more frequent pilots.</p>')],
        'mixing up the speeds: the Doppler shift depends on the receiver speed in m/s; divide km/h by 3.6 first.'))
    return out
