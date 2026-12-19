"""Chapter 2, Section 4: delay spread and frequency selectivity (Week 5), and the chapter summary."""
import math, cmath
from common import *
from sec_a import car, building
from sec_b import SKY

EB4 = 'Delay spread and frequency selectivity'


def resp(fmhz, profile=V.PROFILE, phases=(0.0, 1.9, 4.1)):
    """Channel gain in dB at frequency f (MHz) for a multipath profile of (delay s, power dB) with fixed path phases."""
    h = sum(10 ** (pw / 20) * cmath.exp(1j * (ph - 2 * math.pi * fmhz * 1e6 * t)) for (t, pw), ph in zip(profile, phases))
    return 20 * math.log10(abs(h) + 1e-6)


def two_path(fmhz, tau, a=0.8, phi=0.0):
    """Gain in dB of a two-path channel: direct path plus an echo of relative amplitude a and delay tau."""
    return 20 * math.log10(abs(1 + a * cmath.exp(1j * (phi - 2 * math.pi * fmhz * 1e6 * tau))) + 1e-6)


def fig_echoes():
    W, H = 1640, 600
    tx, ty, rx, ry = 120, 190, 1500, 190
    s = building(660, 30, 320, 120)
    s += f'<line x1="{tx}" y1="{ty+60}" x2="{tx}" y2="{ty-70}" stroke="{NAVY}" stroke-width="6"/><rect x="{tx-14}" y="{ty-90}" width="28" height="28" fill="{RED}"/>'
    s += car(rx, ry + 30) + f'<line x1="40" y1="{ry+66}" x2="1600" y2="{ry+66}" stroke="{GREY}" stroke-width="3"/>'
    s += f'<path d="M{tx+10} {ty} L{rx-40} {ry+10}" stroke="{BLUE}" stroke-width="4" fill="none"/>' + lab(800, ty - 8, 'direct: 500 m', 26, color=BLUE, weight=700)
    s += f'<path d="M{tx+10} {ty-30} L820 150 L{rx-40} {ry}" stroke="{SKY}" stroke-width="4" fill="none" stroke-dasharray="12 7"/>' + lab(820, 172, 'via building: 800 m (300 m longer)', 24, color=SKY, weight=700) if False else ''
    s += f'<path d="M{tx+10} {ty-30} L820 152 L{rx-40} {ry}" stroke="{SKY}" stroke-width="4" fill="none" stroke-dasharray="12 7"/>' + lab(1000, 90, 'via the building: 800 m, 300 m longer', 25, 'start', '#3E66AD', 700)
    s += f'<rect x="1235" y="60" width="22" height="{ry+66-60}" fill="#D5D9E6" stroke="{NAVY}" stroke-width="2.5"/>'
    s += f'<path d="M{tx+10} {ty+20} L520 {ry+66} L1235 150 L{rx-40} {ry+20}" stroke="{GREEN}" stroke-width="4" fill="none" stroke-dasharray="12 7"/>' + lab(750, ry + 100, 'via ground and a wall: 1100 m, 600 m longer', 25, color=GREEN, weight=700)
    # impulse response
    p = Plot(300, 330, 1000, 190, (0, 3), (0, 1.15), xname='delay (µs)', yname='strength', xt=[(0, '0'), (1, '1'), (2, '2'), (3, '3')], yt=[], xaxis_at=0, tsize=24)
    s += p.svg()
    for t, h_, c, nm in ((0, 1.0, BLUE, 'direct'), (1, 0.6, SKY, '+1 µs'), (2, 0.35, GREEN, '+2 µs')):
        s += f'<line x1="{p.X(t):.1f}" y1="{p.Y(0):.1f}" x2="{p.X(t):.1f}" y2="{p.Y(h_)+10:.1f}" stroke="{c}" stroke-width="7"/>' + arrowhead(p.X(t), p.Y(h_), 0, -1, c, 18)
        s += lab(p.X(t) + 26, p.Y(h_) + 8, nm, 24, 'start', c, 700)
    s += lab(40, 430, 'received response', 24, 'start', GREY) + lab(40, 460, 'to one pulse', 24, 'start', GREY)
    return svg(W, H, s, 'A transmitter, a building and a car with three routes of 500, 800 and 1100 metres. Below, the received response to a single pulse: a direct copy and two later copies at 1 and 2 microseconds', scale=0.97)


def fig_pdp():
    W, H = 1250, 520
    mu, sd = V.EX5['mu'] * 1e6, V.EX5['sd'] * 1e6
    p = Plot(120, 50, 900, 360, (-0.5, 3.8), (-10, 4), xname='delay (µs)', yname='relative power (dB)', xt=[(0, '0'), (1, '1'), (2, '2'), (3, '3')], yt=[(0, '0'), (-3, '−3'), (-6, '−6'), (-9, '−9')], xaxis_at=-10, yaxis_at=-0.5, tsize=24)
    s = p.svg()
    for t, pw in V.PROFILE:
        t = t * 1e6
        s += f'<line x1="{p.X(t):.1f}" y1="{p.Y(-10):.1f}" x2="{p.X(t):.1f}" y2="{p.Y(pw)+8:.1f}" stroke="{BLUE}" stroke-width="8"/>' + arrowhead(p.X(t), p.Y(pw), 0, -1, BLUE, 20)
    p.vline(mu, color=NAVY, dash='8 6', width=3)
    s += p.svg().split('</line>')[0] if False else ''
    s += f'<line x1="{p.X(mu):.1f}" y1="{p.Y(4):.1f}" x2="{p.X(mu):.1f}" y2="{p.Y(-10):.1f}" stroke="{NAVY}" stroke-width="3" stroke-dasharray="8 6"/>'
    y = p.Y(2.2)
    xa, xb = p.X(mu), p.X(mu + sd)
    s += f'<line x1="{xa:.1f}" y1="{y:.1f}" x2="{xb:.1f}" y2="{y:.1f}" stroke="{RED}" stroke-width="4"/>' + arrowhead(xa, y, -1, 0, RED, 14) + arrowhead(xb, y, 1, 0, RED, 14)
    s += lab((xa + xb) / 2 + 60, y - 16, f'RMS delay spread {sd:.2f} µs', 26, color=RED, weight=700)
    s += lab(p.X(mu) + 12, p.Y(-1.2), f'mean delay {mu:.2f} µs', 24, 'start', NAVY, 700)
    return svg(W, H, s, 'Power delay profile: three paths at 0, 0.8 and 2.65 microseconds with relative powers 0, minus 3 and minus 6 dB; the mean delay and the RMS delay spread of about 0.9 microsecond are marked', scale=0.95)


def fig_typical():
    W, H = 1640, 440
    x0, x1 = 300, 1560
    X = lambda t: x0 + (math.log10(t) - math.log10(10e-9)) / 4 * (x1 - x0)          # 10 ns .. 100 us
    s = f'<line x1="{x0}" y1="360" x2="{x1}" y2="360" stroke="{INK}" stroke-width="2.5"/>' + arrowhead(x1 + 12, 360, 1, 0)
    for t, nm in ((10e-9, '10 ns'), (100e-9, '100 ns'), (1e-6, '1 µs'), (10e-6, '10 µs'), (100e-6, '100 µs')):
        s += f'<line x1="{X(t):.1f}" y1="352" x2="{X(t):.1f}" y2="368" stroke="{INK}" stroke-width="2"/>' + lab(X(t), 400, nm, 24)
        s += f'<line x1="{X(t):.1f}" y1="40" x2="{X(t):.1f}" y2="352" stroke="#E1E4EE" stroke-width="1.5"/>'
    for i, (nm, (a, b), c) in enumerate((('Indoor', V.DELAY_TYPICAL['indoor'], BLUE), ('Urban', V.DELAY_TYPICAL['urban'], NAVY), ('Rural', V.DELAY_TYPICAL['rural'], RED))):
        y = 60 + i * 100
        s += f'<rect x="{X(a):.1f}" y="{y}" width="{X(b)-X(a):.1f}" height="56" fill="{c}" opacity="0.85"/>' + lab(x0 - 20, y + 38, nm, 32, 'end', c, 700)
        txt = {0: '10 ns – 1 µs', 1: '1 – 10 µs', 2: '10 – 100 µs'}[i]
        s += lab(X(b) + 14, y + 38, txt, 26, 'start', c, 700) if i < 2 else lab(X(a) - 14, y + 38, txt, 26, 'end', c, 700)   # rural label sits left of its bar
    s += lab(X(10e-9), 118, '10 ns – 1 µs', 24, 'start', '#FFFFFF', 700) if False else ''
    return svg(W, H, s, 'Typical RMS delay spread ranges on a log axis: indoor 10 nanoseconds to 1 microsecond, urban microcells 1 to 10 microseconds, rural macrocells 10 to 100 microseconds', scale=0.97)


def fig_filter():
    W, H = 1640, 560
    s = ''
    for i, (tau, nm, c) in enumerate(((0.2e-6, 'echo delay 0.2 µs', BLUE), (1.0e-6, 'echo delay 1 µs', RED))):
        x0 = 30 + i * 820
        p = Plot(x0 + 90, 70, 590, 330, (0, 10), (-25, 7), xname='MHz', yname='gain (dB)', xt=ticks(0, 10, 2), yt=[(-20, '−20'), (-10, '−10'), (0, '0')], xaxis_at=-25, tsize=22, grid=True)
        p.path([(f / 20, two_path(f / 20, tau)) for f in range(0, 201)], color=c, width=4.5)
        s += p.svg() + lab(x0 + 400, 40, nm, 30, color=c, weight=700) + lab(x0 + 400, 470, 'frequency across the band', 24, color=GREY)
    return svg(W, H, s, 'Frequency response of a two-path channel for an echo delay of 0.2 microseconds (two notches in 10 MHz) and of 1 microsecond (ten notches in 10 MHz)', scale=0.97)


def fig_coh(show=None, bw=None):
    """Response of the three-path channel over 0..8 MHz; show='bc' marks the coherence bandwidth, 'sig' two signal bands."""
    W, H = 1250, 520
    p = Plot(110, 50, 960, 360, (0, 10), (-25, 13), xname='MHz', yname='gain (dB)', xt=ticks(0, 10, 2), yt=[(-20, '−20'), (-10, '−10'), (0, '0')], xaxis_at=-25, tsize=24, grid=True)
    s = ''
    if show == 'sig':
        for (a, b, c, nm, ty) in ((1.35, 1.40, RED, '', 0), (3.6, 9.6, NAVY, '', 0)):
            s += f'<rect x="{p.X(a):.1f}" y="{p.y}" width="{p.X(b)-p.X(a):.1f}" height="{p.h}" fill="{c}" opacity="0.12"/>'
        s += lab(p.X(1.7), 34, 'narrow signal, 50 kHz', 24, 'start', RED, 700) + lab(p.X(6.6), 34, 'wide signal, 6 MHz', 24, 'middle', NAVY, 700)
    s += p.svg()
    pts = [(f / 25, resp(f / 25)) for f in range(0, 251)]
    p.parts = []
    p.path(pts, color=BLUE, width=4.5)
    s += ''.join(p.parts)
    if show == 'bc':
        bc = V.EX5['Bc'] / 1e6
        y = p.Y(10)
        xa, xb = p.X(3.0), p.X(3.0 + bc)
        s += f'<line x1="{xa:.1f}" y1="{y:.1f}" x2="{xb:.1f}" y2="{y:.1f}" stroke="{RED}" stroke-width="4"/>' + arrowhead(xa, y, -1, 0, RED, 14) + arrowhead(xb, y, 1, 0, RED, 14)
        s += lab((xa + xb) / 2, y - 16, f'B_{{c}} ≈ {bc:.1f} MHz', 26, color=RED, weight=700)
    return svg(W, H, s, 'Frequency response of a three-path channel over 0 to 8 MHz with peaks and notches about one megahertz apart', scale=0.95)


def fig_timeview():
    W, H = 1640, 560
    s = ''
    cols = [NAVY, BLUE]
    for i, (T, nm, note) in enumerate(((8.0, 'Symbol time 8 µs, echo delay 1 µs', 'the echo only touches the start of the next symbol'), (1.0, 'Symbol time 1 µs, echo delay 1 µs', 'symbol 3 overlaps with the echo of symbol 2: inter-symbol interference'))):
        y0 = 20 + i * 270
        sc = 1050 / 16 if i == 0 else 1050 / 6                                   # pixels per µs
        n = int(16 / T) if i == 0 else 6
        ox = 330
        s += lab(ox, y0 + 24, nm, 30, 'start', NAVY, 700) + lab(ox, y0 + 56, note, 24, 'start', INK)
        for k in range(n):
            x = ox + k * T * sc
            s += f'<rect x="{x+2:.1f}" y="{y0+80}" width="{T*sc-4:.1f}" height="50" fill="{cols[k%2]}" opacity="0.85"/>'
            if i == 1:
                s += lab(x + T * sc / 2, y0 + 113, str(k + 1), 26, color='#FFFFFF', weight=700)
        for k in range(n):                                                          # one echo of each symbol, delayed by 1 us
            x = ox + (k * T + 1.0) * sc
            if x + T * sc > ox + 1050 + 40: continue
            s += f'<rect x="{x+2:.1f}" y="{y0+150}" width="{T*sc-4:.1f}" height="40" fill="{RED}" opacity="0.55"/>'
            if i == 1:
                s += lab(x + T * sc / 2, y0 + 178, str(k + 1), 22, color='#FFFFFF', weight=700)
        s += lab(ox - 20, y0 + 112, 'sent', 26, 'end', INK, 600) + lab(ox - 20, y0 + 178, 'echoes', 26, 'end', RED, 600)
        if i == 0:
            s += f'<rect x="{ox+T*sc:.1f}" y="{y0+72}" width="{1.0*sc:.1f}" height="130" fill="none" stroke="{RED}" stroke-width="3"/>'
        else:
            s += f'<rect x="{ox+2*sc:.1f}" y="{y0+72}" width="{sc:.1f}" height="130" fill="none" stroke="{RED}" stroke-width="3"/>' + lab(ox + 2.5 * sc, y0 + 226, 'symbol 3 arrives together with the echo of symbol 2', 24, 'middle', RED, 700)
    return svg(W, H, s, 'Two timelines of sent symbols and their echoes delayed by 1 microsecond. With 8 microsecond symbols the echo barely overlaps the next symbol. With 1 microsecond symbols the echo of each symbol lands exactly on the next one', scale=0.97)


def fig_four():
    W, H = 1640, 560
    cw, chh = 380, 190
    s = ''
    heads = ['Frequency: flat', 'Frequency: selective']
    for j, h_ in enumerate(heads):
        s += lab(250 + cw / 2 + j * (cw + 20), 40, h_, 28, color=NAVY, weight=700)
    cells = [[('Bluetooth in a room', 'fade margin or diversity', 'Ch. 3'), ('5G NR in a street', 'OFDM or equalizer', 'Ch. 4')],
             [('narrowband link on a train', 'diversity, coding, pilots', 'Ch. 3'), ('wideband link on a train', 'both remedies', 'Ch. 3 and 4')]]
    for i, nm in enumerate(('Time: slow', 'Time: fast')):
        s += lab(230, 60 + chh / 2 + i * (chh + 20) + 10, nm, 28, 'end', NAVY, 700)
        for j in range(2):
            x, y = 250 + j * (cw + 20), 60 + i * (chh + 20)
            ex, rm, ch = cells[i][j]
            c = [[LIGHT, '#E8EEF8'], ['#FFF4D6', PINK]][i][j]
            s += f'<rect x="{x}" y="{y}" width="{cw}" height="{chh}" rx="12" fill="{c}" stroke="{NAVY}" stroke-width="2"/>'
            s += lab(x + cw / 2, y + 62, ex, 26, color=INK, weight=700) + lab(x + cw / 2, y + 108, rm, 24, color=BLUE, weight=600) + lab(x + cw / 2, y + 148, ch, 24, color=RED, weight=700)
    # right: response at two times
    p = Plot(1130, 150, 420, 250, (0, 4), (-14, 7), xname='MHz', yname='gain (dB)', xt=ticks(0, 4, 2), yt=[(-10, '−10'), (0, '0')], xaxis_at=-14, tsize=22, grid=True)
    p.path([(f / 40, two_path(f / 40, 1.0e-6, 0.8, 0.0)) for f in range(0, 161)], color=BLUE, width=4)
    p.path([(f / 40, two_path(f / 40, 1.0e-6, 0.8, 2.6)) for f in range(0, 161)], color=RED, width=4, dash='10 6')
    s += p.svg() + lab(1340, 52, 'one selective channel,', 26, color=NAVY, weight=700) + lab(1340, 84, 'two snapshots with different path phases', 24, color=NAVY, weight=600)
    s += lab(1340, 475, 'the notches shift when the path phases change', 24, color=GREY)
    return svg(W, H, s, 'A two by two grid of channel types: slow or fast in time, flat or selective in frequency, each with an example and the chapter that gives the remedy. On the right, the frequency response of one selective channel at two moments, with the notches shifted', scale=0.97)


def fig_one_page():
    W, H = 1640, 560
    s = ''
    # left: time branch, right: frequency branch, middle: amplitude
    def column(x, title, c, items):
        t = f'<rect x="{x}" y="40" width="470" height="470" rx="14" fill="{LIGHT}" stroke="{c}" stroke-width="2.5"/>' + lab(x + 235, 90, title, 30, color=c, weight=700)
        for k, (a, b) in enumerate(items):
            y = 130 + k * 92
            t += f'<rect x="{x+25}" y="{y}" width="420" height="68" rx="9" fill="#FFFFFF" stroke="{c}" stroke-width="2"/>' + lab(x + 235, y + 30, a, 25, color=INK, weight=700) + lab(x + 235, y + 58, b, 22, color=GREY)
            if k < len(items) - 1: t += wire(x + 235, y + 68, x + 235, y + 92, c)
        return t
    s += column(30, 'Time: how fast it changes', BLUE, [('speed v, carrier f_{c}', 'what moves and how fast'), ('Doppler  f_{D} = v/λ', 'maximum shift'), ('coherence time  T_{c} ≈ 1/f_{D}', 'channel stays about the same'), ('symbol time vs. T_{c}', 'slow or fast fading')])
    s += column(585, 'Amplitude: how deep', NAVY, [('many paths add as arrows', 'multipath'), ('no strong path: Rayleigh', 'fades 20 dB deep 1 % of the time'), ('strong path: Rician, K in dB', 'shallower fades, smaller margin'), ('fade margin', 'read from the outage curve')])
    s += column(1140, 'Frequency: how wide', RED, [('echo delays', 'multipath'), ('RMS delay spread  σ', 'from the power delay profile'), ('coherence bandwidth  B_{c} ≈ 1/σ', 'frequencies that fade together'), ('bandwidth vs. B_{c}', 'flat or selective')])
    return svg(W, H, s, 'Chapter summary diagram in three columns: time (Doppler, coherence time, slow or fast), amplitude (multipath, Rayleigh, Rician, fade margin) and frequency (delay spread, coherence bandwidth, flat or selective)', scale=0.97)


def fig_demo_preview():
    W, H = 1250, 470
    p = Plot(110, 40, 900, 340, (0, 8), (-16, 7), xname='MHz', yname='gain (dB)', xt=ticks(0, 8, 2), yt=[(-10, '−10'), (0, '0')], xaxis_at=-16, tsize=24, grid=True)
    s = f'<rect x="{p.X(2):.1f}" y="{p.y}" width="{p.X(6)-p.X(2):.1f}" height="{p.h}" fill="{NAVY}" opacity="0.10"/>'
    p.path([(f / 25, two_path(f / 25, 0.7e-6, 0.7)) for f in range(0, 201)], color=BLUE, width=4.5)
    s += p.svg() + lab(p.X(4), 30, 'signal bandwidth', 26, color=NAVY, weight=700)
    return svg(W, H, s, 'Preview of the delay spread demo: channel gain against frequency with a shaded signal band', scale=0.95)


# ---------------------------------------------------------------- slides
def build():
    out = [opener(4, EB4)]
    body = ('<div class="stage">' + fig_echoes()
            + '<p class="ann f" style="margin-top:6px">A route that is 300 m longer delivers its copy <b>1 µs</b> later (light travels 300 m in 1 µs). One short pulse becomes a pulse followed by echoes.</p></div>')
    out.append(slide(EB4, 'Echoes arrive late', body, aside='Learns: a longer route means a later copy. 300 m / (3e8 m/s) = 1 us (values.EXTRA_300M). Route lengths and strengths are illustrative.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_pdp()}</div><div>'
            + '<p class="lead" style="font-size:30px">The <b>power delay profile</b> lists the power of each copy against its delay.</p>'
            + '<p class="ann f" style="margin-top:14px">The <b>RMS delay spread</b> measures how widely the power is spread around its average delay. It is not the maximum excess delay, the time between the first and the last echo; some texts use that larger number instead.</p>'
            + '</div></div></div>')
    out.append(slide(EB4, 'The power delay profile', body, aside=f'Learns: the profile and the RMS delay spread. Profile (0, 0 dB), (0.8 us, -3 dB), (2.65 us, -6 dB): mean delay {V.EX5["mu"]*1e6:.3f} us, RMS spread {V.EX5["sd"]*1e6:.3f} us (values.EX5, power-weighted, by hand: mean 0.609 us, variance 0.819 us^2). The arrow starts at the mean delay and is one RMS spread long. Goldsmith 2005 Sec. 3.3.1.'))

    body = ('<div class="stage">' + fig_typical()
            + '<p class="ann f" style="margin-top:10px">Indoors the echoes are close in time; outdoors, far buildings and hills deliver echoes microseconds to tens of microseconds late. The ranges are typical, not limits.</p></div>')
    out.append(slide(EB4, 'Typical delay spreads', body, aside='Learns: typical RMS delay spreads. Goldsmith March 2020 draft Sec. 3.1: indoor 10 to 1000 ns, urban microcells 1 to 10 us, rural macrocells 10 to 100 us.'))

    e = V.EX5
    st = Steps()
    stmt = (f'A channel has three paths: 0 dB at 0 µs, −3 dB at 0.8 µs, −6 dB at 2.65 µs. Its RMS delay spread, found from this profile, is $\\sigma$ = {e["sd"]*1e6:.2f} µs.')
    qs = [('a', 'Find the coherence bandwidth.', True), ('b', 'Two carriers 50 kHz apart: do they fade together? And two that are 2 MHz apart?', True)]
    sol = (solhead() + st(f'B_c \\approx \\frac{{1}}{{\\sigma}} = \\frac{{1}}{{{e["sd"]*1e6:.2f}\\ \\mu\\text{{s}}}} \\approx \\R{{{e["Bc"]/1e6:.2f}\\ \\text{{MHz}}}}', 'about 1 MHz', gap=0, size=42)
           + '<p class="ann f" style="margin-top:20px"><b>50 kHz</b> is far below $B_c$: the two carriers see almost the same channel and fade together (correlation 0.96).</p>'
           + '<p class="ann f" style="margin-top:10px"><b>2 MHz</b> is above $B_c$: the channel at the two carriers is only weakly related (correlation 0.30), so one can be in a notch while the other is not.</p>')
    out.append(example(EB4, 'From a profile to a coherence bandwidth', 'Example 5', 'EXAMPLE', stmt, qs, sol, cols=600, k=0.95))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 5. values.EX5: sigma = {e["sd"]*1e6:.3f} us, Bc = {e["Bc"]/1e6:.2f} MHz. The RMS delay spread is given in the statement and is not computed by students. Correlation of the channel at the two carriers (values.freq_corr): 50 kHz 0.96, 2 MHz 0.30.</aside>')

    body = ('<div class="stage">' + fig_filter()
            + '<p class="ann f" style="margin-top:8px">A direct path plus one echo acts like a filter. The channel gain has peaks and <b>notches</b> across frequency. The longer the echo delay, the closer the notches.</p></div>')
    out.append(slide(EB4, 'The channel as a filter', body, aside='Learns: echoes make the frequency response ripple. Two paths, echo amplitude 0.8 of the direct path, delay 0.2 us and 1 us; notches fall where the echo is half a cycle out of step with the direct path.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_coh("bc")}</div><div>'
            + '<p class="lead" style="font-size:30px">Frequencies much closer than the <b>coherence bandwidth</b> tend to fade together.</p>'
            + '<div class="f" style="margin-top:18px">' + M('B_c \\approx \\frac{1}{\\sigma_\\tau}', 52) + '</div>'
            + '<p class="ann f" style="margin-top:14px">$\\sigma_\\tau$: RMS delay spread. An approximation, not a sharp limit.</p></div></div></div>')
    out.append(slide(EB4, 'Coherence bandwidth', body, aside='Learns: coherence bandwidth Bc ~ 1/sigma. Goldsmith 2005 Sec. 3.3.2: Bc ~ 1/sigma, with constants such as 0.02/sigma (correlation 0.9) and 0.2/sigma (correlation 0.5) in use. Response: the three-path profile of Example 5 with fixed path phases.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_coh("sig")}</div><div>'
            + li('<b>Flat</b>: the signal is much narrower than $B_c$ and sees one gain.')
            + li('<b>Selective</b>: the signal is much wider than $B_c$ and some of its frequencies are in notches.')
            + li('In between: borderline.')
            + '</div></div></div>')
    out.append(slide(EB4, 'Flat or selective? The frequency view', body, aside='Learns: compare the signal bandwidth with Bc. Narrow band 0.05 MHz and wide band 6 MHz drawn on the same three-path response.'))

    body = ('<div class="stage">' + fig_timeview()
            + '<p class="ann f" style="margin-top:6px">The same channel seen in time: when the symbol duration is comparable to or shorter than the echo delay, echoes of earlier symbols land on later ones. This is <b>inter-symbol interference</b>. Chapter 4 shows how to remove it.</p></div>')
    out.append(slide(EB4, 'Flat or selective? The time view', body, aside='Learns: a wide-band signal has short symbols; when the symbol time is not much larger than the delay spread the channel causes inter-symbol interference. Goldsmith 2005 Sec. 3.3.2 (flat fading corresponds to Ts >> sigma).'))

    sysrows = []
    for sname, B in V.SYSTEMS.items():
        row = [sname]
        for env in V.SIGMAS:
            bc, ratio, ver = V.EX6[(sname, env)]
            row.append(f'{ver}  ({ratio:g}×)')
        sysrows.append(row)
    colors = {}
    for r in sysrows:
        for c in r[1:]:
            colors[c] = {'flat': GREEN, 'borderline': '#B08A10', 'selective': RED}[c.split()[0]]
    body = ('<div class="stage">' + table(sysrows, ['System, bandwidth', 'Office: σ = 50 ns,  B<sub>c</sub> = 20 MHz', 'City street: σ = 1 µs,  B<sub>c</sub> = 1 MHz'], [560, 560, 560], 32, colors=colors)
            + '<p class="ann f" style="margin-top:22px">In brackets: bandwidth divided by $B_c$. Classification rule for this exercise: flat if the ratio is at most 0.2, selective if at least 5, borderline in between.</p></div>')
    stmt = 'Three systems with bandwidths of 200 kHz, 5 MHz and 20 MHz work in an office (σ = 50 ns) and on a city street (σ = 1 µs).'
    body = body.replace('<div class="stage">', f'<div class="stage"><p class="lead" style="font-size:32px;margin-bottom:18px">{stmt}</p>', 1)
    out.append(slide(EB4, 'Which systems see which channel?', body, st='Example 6', aside='Example 6. Bc = 1/sigma: 20 MHz for 50 ns, 1 MHz for 1 us (values.EX6). Verdict rule in values.verdict. The 200 kHz system is flat in both places, the 20 MHz system is borderline in the office and selective in the street.'))

    body = ('<div class="stage">' + fig_four()
            + '<p class="ann f" style="margin-top:6px">Time and frequency are separate questions. A link can be slow and selective, or fast and flat. The remedy depends on the cell it falls in.</p></div>')
    out.append(slide(EB4, 'Four kinds of channel', body, aside='Learns: slow or fast in time (symbol time against T_c), flat or selective in frequency (bandwidth against B_c); a frequency-selective channel can be static or time-varying. Remedies in Chapters 3 and 4.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_demo_preview()}</div><div>'
            + '<p class="lead" style="font-size:30px">Run <b>demos/ch2_delay.py</b>.</p>'
            + li('Increase the echo delay: what happens to the notch spacing?')
            + li('Widen the signal: when does it stop being flat?')
            + li('Make the echo weaker: how deep are the notches?')
            + '</div></div></div>')
    out.append(slide(EB4, 'Delay spread and notches', body, st='Demo', aside='Demo slide. Answers: a longer delay packs the notches closer; the signal stops being flat when its bandwidth approaches 1/delay; a weaker echo gives shallower notches (depth 20 log10((1-a)/(1+a)) dB between the extremes).'))

    rows = []
    for r in V.PRACT:
        giv = {'Bluetooth in a room': '1 m/s, 2.44 GHz, packet 1 ms, B = 1 MHz, σ = 30 ns',
               '5G NR 100 MHz, street': '3 m/s, 3.5 GHz, slot 0.5 ms, B = 100 MHz, σ = 300 ns',
               'Wi-Fi 20 MHz on a train': '83.3 m/s, 5 GHz, packet 1 ms, B = 20 MHz, σ = 100 ns'}[r['name']]
        rows.append([f'<b>{r["name"]}</b><br><span style="font-size:24px;color:#4E5370">{giv}</span>', '', '', '', ''])
    body = ('<div class="stage"><p class="lead" style="font-size:32px">Classify three links. Work in pairs, 10 minutes. Use $f_D = v/\\lambda$, $T_c \\approx 1/f_D$ and $B_c \\approx 1/\\sigma$.</p>'
            + f'<div style="margin-top:10px">{table(rows, ["Link and numbers", "$T_c$", "$B_c$", "Constant over the packet?", "Flat or selective?"], [760, 150, 150, 340, 300], 30)}</div></div>')
    key = '; '.join(f'{r["name"]}: T_c = {r["Tc"]*1e3:.1f} ms, B_c = {r["Bc"]/1e6:.1f} MHz, {r["time"]}, {r["freq"]}' for r in V.PRACT)
    out.append(slide(EB4, 'Classify the channel', body, st='Practice', aside='Practice. Rule: the channel is nearly constant over the packet if the packet is at most T_c/5 (answers Yes, Yes, No; no slow or fast verdict, the symbol time is not given); flat if B at most B_c/5, selective if at least 5 B_c. Answer key (values.PRACT): ' + key + '. The train link: f_D = 1388 Hz at 83.3 m/s and 5 GHz, T_c = 0.72 ms, shorter than the 1 ms packet.'))

    out.append(summary_slide(EB4, EB4, [
        ('Delay spread', '<p class="lead" style="font-size:32px">Echoes arrive late. The RMS delay spread is 10 ns to 1 µs indoors and 1 to 100 µs outdoors.</p>'),
        ('Coherence bandwidth', M('B_c \\approx 1/\\sigma_\\tau', 40)),
        ('Flat or selective', '<p class="lead" style="font-size:32px">Compare the signal bandwidth with B<sub>c</sub>. A wide signal sees notches and inter-symbol interference.</p>'),
        ('Four kinds', '<p class="lead" style="font-size:32px">Slow or fast in time, flat or selective in frequency. A frequency-selective channel can be static or time-varying.</p>')],
        'mixing the RMS delay spread with the maximum excess delay (first to last echo): the RMS value is power-weighted, so weak late echoes count little. Some texts use the maximum; check which one a number means.'))

    out.append(slide('Chapter 2', 'Chapter 2 in one page', '<div class="stage">' + fig_one_page()
                     + '<p class="ann f" style="margin-top:20px">Chapter 3 shows how a link copes with deep fades in time (diversity); Chapter 4 copes with notches in frequency (equalization and OFDM).</p></div>',
                     cls='dark', aside='Chapter summary: the three descriptions of the fading channel.'))
    return out
