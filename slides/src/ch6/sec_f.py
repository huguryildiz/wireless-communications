"""Chapter 6, Section 6 (part 1): 5G aims, spectrum, millimetre waves, beamforming and massive MIMO (Week 14, second part)."""
from common import *

EB6 = '5G, 6G and beyond'


def fig_imt():
    W, H = 1640, 520
    ax, ay, lx, rx, by = 820, 150, 520, 1120, 430
    s = f'<path d="M{ax} {ay} L{rx} {by} L{lx} {by} Z" fill="{tint(BLUE, 0.9)}" stroke="{NAVY}" stroke-width="4"/>'
    for x, y, c in ((ax, ay, BLUE), (lx, by, RED), (rx, by, GREEN)): s += f'<circle cx="{x}" cy="{y}" r="16" fill="{c}"/>'
    s += lab(ax, 52, 'Enhanced mobile broadband', 30, 'middle', BLUE, 700) + lab(ax, 90, 'peak 20 Gbit/s down', 26, 'middle', INK, 600) + lab(ax, 124, '100 Mbit/s per user (dense urban)', 26, 'middle', INK, 600)
    s += lab(lx - 30, by - 6, 'Ultra-reliable, low latency', 30, 'end', RED, 700) + lab(lx - 30, by + 32, '1 ms user-plane latency', 26, 'end', INK, 600)
    s += lab(rx + 30, by - 6, 'Massive machine', 30, 'start', GREEN, 700) + lab(rx + 30, by + 28, 'communication', 30, 'start', GREEN, 700) + lab(rx + 30, by + 66, '10⁶ devices per km²', 26, 'start', INK, 600)
    s += lab(ax, 300, '5G (IMT-2020)', 34, 'middle', NAVY, 700)
    s += lab(1240, 150, 'ITU-R M.2410 targets:', 26, 'start', GREY, 700) + lab(1240, 186, 'goals of the standard,', 26, 'start', GREY, 600) + lab(1240, 220, 'not what a network', 26, 'start', GREY, 600) + lab(1240, 254, 'always delivers.', 26, 'start', GREY, 600) + lab(1240, 304, 'Mobility: up to 500 km/h', 26, 'start', GREY, 600)
    return svg(W, H, s, 'A triangle with three use cases of 5G at its corners: enhanced mobile broadband with a 20 gigabit per second peak target, ultra-reliable low latency with a 1 millisecond target, and massive machine communication with a million devices per square kilometre target', scale=0.97)


def fig_bands():
    W, H = 1640, 420
    lo, hi = math.log10(0.3), math.log10(80)
    X = lambda f: 60 + (math.log10(f) - lo) / (hi - lo) * 1520
    s = f'<line x1="60" x2="1590" y1="300" y2="300" stroke="{INK}" stroke-width="3"/>'
    for f in (0.5, 1, 2, 5, 10, 20, 50): s += f'<line x1="{X(f):.0f}" x2="{X(f):.0f}" y1="294" y2="306" stroke="{INK}" stroke-width="2.5"/>' + lab(X(f), 336, f'{f:g}', 24, 'middle', INK, 600)
    s += lab(1590, 372, 'frequency (GHz), logarithmic axis', 24, 'end', GREY, 600)
    segs = [(V.FR1[0], V.FR1[1], BLUE, 'FR1: 0.41 to 7.125 GHz, carriers up to 100 MHz'), (V.FR2[0], V.FR2[1], RED, 'FR2-1: 24.25 to 52.6 GHz, carriers up to 400 MHz'), (V.FR2B[0], V.FR2B[1], '#7A4FB5', 'FR2-2: 52.6 to 71 GHz, carriers up to 2 GHz')]
    for k, (a, b, c, t) in enumerate(segs):
        s += f'<rect x="{X(a):.0f}" y="180" width="{X(b)-X(a):.0f}" height="100" fill="{c}" fill-opacity="0.85"/>'
        s += f'<rect x="60" y="{30+k*40}" width="26" height="26" fill="{c}"/>' + lab(100, 52 + k * 40, t, 28, 'start', INK, 700)
    for f, t in ((3.5, '3.5 GHz'), (28, '28 GHz')): s += f'<circle cx="{X(f):.0f}" cy="230" r="12" fill="#FFFFFF" stroke="{INK}" stroke-width="3"/>' + lab(X(f), 266, t, 22, 'middle', '#FFFFFF', 700)
    s += lab(X(0.7), 218, 'low band:', 22, 'middle', '#FFFFFF', 700) + lab(X(0.7), 246, 'coverage', 22, 'middle', '#FFFFFF', 700)
    return svg(W, H, s, 'A logarithmic frequency axis from 0.3 to 80 GHz with three shaded ranges of 5G NR: FR1 from 0.41 to 7.125 GHz with carriers up to 100 MHz, FR2-1 from 24.25 to 52.6 GHz with carriers up to 400 MHz, and FR2-2 from 52.6 to 71 GHz with carriers up to 2 GHz. Common examples 3.5 and 28 GHz are marked', scale=0.97)


def fig_fspl():
    W, H = 900, 480
    E = V.EX13
    p = Plot(110, 40, 700, 330, (1, 2.7), (40, 125), 'd (m)', 'dB', [(1, '10'), (2, '100'), (2.7, '500')], [(60, '60'), (80, '80'), (100, '100'), (120, '120')], grid=True, yaxis_at=1, xaxis_at=40, tsize=24)
    p.curve(lambda x: V.fspl(10 ** x, E['f1']), 1, 2.7, color=BLUE, width=5); p.curve(lambda x: V.fspl(10 ** x, E['f2']), 1, 2.7, color=RED, width=5)
    p.text(1.45, V.fspl(10 ** 1.45, E['f2']) + 0, '28 GHz', 28, 'middle', RED, dy=-18, weight=700); p.text(1.8, V.fspl(10 ** 1.8, E['f1']), '3.5 GHz', 28, 'middle', BLUE, dy=40, weight=700)
    x = 2.4; y1, y2 = V.fspl(10 ** x, E['f1']), V.fspl(10 ** x, E['f2'])
    s = p.svg() + f'<line x1="{p.X(x)}" x2="{p.X(x)}" y1="{p.Y(y1)}" y2="{p.Y(y2)}" stroke="{NAVY}" stroke-width="5"/>' + lab(p.X(x) + 14, (p.Y(y1) + p.Y(y2)) / 2 + 9, f'{E["extra"]:.0f} dB more', 28, 'start', NAVY, 700)
    return svg(W, H, s, 'Free-space path loss in dB against distance for 3.5 and 28 gigahertz: parallel lines, with the 28 gigahertz line 18 dB higher at every distance', scale=0.8)


def polar(cx, cy, Rm, curves, ticks=(0.5, 1.0)):
    """Polar plot of amplitude patterns over -90..90 degrees from broadside (up). curves: list of (N, steer, colour, dash)."""
    s = ''
    for t in ticks: s += f'<path d="M{cx-Rm*t:.0f} {cy} A{Rm*t:.0f} {Rm*t:.0f} 0 0 1 {cx+Rm*t:.0f} {cy}" fill="none" stroke="#D5D9E6" stroke-width="2"/>'
    s += f'<line x1="{cx-Rm-10}" x2="{cx+Rm+10}" y1="{cy}" y2="{cy}" stroke="{INK}" stroke-width="2.5"/><line x1="{cx}" x2="{cx}" y1="{cy}" y2="{cy-Rm-14}" stroke="#D5D9E6" stroke-width="2"/>'
    th = np.linspace(-90, 90, 721)
    for N, steer, col, dash in curves:
        a = np.sqrt(V.array_pattern(N, th, steer))
        pts = ' '.join(f'{cx+Rm*v*math.sin(math.radians(t)):.1f},{cy-Rm*v*math.cos(math.radians(t)):.1f}' for t, v in zip(th, a))
        s += f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="4" stroke-linejoin="round"{f" stroke-dasharray={chr(34)}{dash}{chr(34)}" if dash else ""}/>'
    for k in range(-2, 3): s += f'<circle cx="{cx+k*Rm*0.18:.0f}" cy="{cy+14}" r="6" fill="{NAVY}"/>' if abs(k) < 3 else ''
    return s


def fig_beams():
    W, H = 1640, 490
    s = lab(410, 30, 'More antennas, narrower beam', 30, 'middle', NAVY, 700) + lab(1230, 30, 'The beam is steered by the phases', 30, 'middle', NAVY, 700)
    s += polar(410, 410, 330, [(4, 0, BLUE, None), (8, 0, RED, None), (16, 0, GREEN, None)])
    s += lab(410, 470, f'beam width: 4 antennas {V.BW[4]:.0f}°  ·  8: {V.BW[8]:.0f}°  ·  16: {V.BW[16]:.1f}°', 26, 'middle', INK, 700)
    s += polar(1230, 410, 330, [(8, 0, GREY, '10 7'), (8, 30, RED, None), (8, -45, BLUE, None)])
    s += lab(1230, 470, '8 antennas: 0° (dashed), 30° (red), −45° (blue)', 26, 'middle', INK, 700)
    return svg(W, H, s, f'Two polar plots of the beam of an antenna line. Left: beams for 4, 8 and 16 antennas, with half-power widths of {V.BW[4]:.0f}, {V.BW[8]:.0f} and {V.BW[16]:.1f} degrees; more antennas give a narrower beam. Right: the same 8-antenna beam steered to 30 degrees and to minus 45 degrees by changing the phases', scale=0.97)


def fig_demo_beam():
    W, H = 1620, 580
    s = f'<rect x="4" y="4" width="{W-8}" height="{H-8}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    s += polar(560, 440, 380, [(8, 0, GREY, '10 7'), (8, 25, RED, None)])
    s += lab(1180, 150, 'half-power width', 28, 'start', INK, 700) + lab(1180, 214, f'{V.BW_ST:.1f}°', 64, 'start', RED, 700)
    s += slider(850, 330, 'antennas', 0.5, 300) + slider(850, 410, 'steering angle', 0.65, 300) + lab(850, 500, 'beam points where the phases say', 26, 'start', GREY, 600)
    return svg(W, H, s, 'Mock-up of the beam demo: a polar plot of the beam of an antenna line steered to 25 degrees, a readout of the half-power width and two sliders for the number of antennas and the steering angle', scale=0.76)


def fig_mimo():
    W, H = 1640, 520
    s = ''
    bx, by = 820, 90
    for r in range(4):
        for c in range(4): s += f'<rect x="{bx-60+c*30}" y="{by-20+r*18}" width="22" height="12" fill="{NAVY}"/>'
    s += lab(bx + 90, by + 10, 'base station, many antennas', 26, 'start', NAVY, 700)
    users = [(200, 360), (560, 385), (1080, 385), (1440, 360)]
    for k, (ux, uy) in enumerate(users):
        col = [BLUE, RED, GREEN, GOLD][k]
        dx, dy = ux - bx, uy - (by + 60); L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
        s += f'<path d="M{bx} {by+50} L{ux+nx*50:.0f} {uy+ny*50-20:.0f} L{ux-nx*50:.0f} {uy-ny*50-20:.0f} Z" fill="{col}" fill-opacity="0.28" stroke="{col}" stroke-width="3"/>'
        s += phone(ux, uy, 2.0, col) + lab(ux, uy + 56, f'user {k+1}', 26, 'middle', col if col != GOLD else '#8A6D00', 700)
    s += lab(820, 505, 'Same time, same frequency, separate beams', 30, 'middle', RED, 700)
    return svg(W, H, s, 'A base station with a block of many antennas sends four narrow beams, each to one user, at the same time and on the same frequency', scale=0.97)


def fig_5g_net():
    W, H = 1640, 520
    s = ''
    # UEs and radio
    s += phone(90, 150, 2.0, INK) + phone(90, 290, 2.0, INK) + phone(90, 430, 2.0, INK) + lab(90, 490, 'devices', 24, 'middle', GREY, 600)
    s += box(300, 90, 260, 90, 'gNB macro', 30, '#FFFFFF', BLUE) + box(300, 250, 260, 90, 'gNB small cell', 30, '#FFFFFF', BLUE) + box(300, 400, 260, 70, 'gNB small cell', 28, '#FFFFFF', BLUE)
    s += f'<rect x="700" y="70" width="560" height="400" fill="{tint(NAVY, 0.92)}" stroke="{NAVY}" stroke-width="4"/>' + lab(980, 112, '5G core', 32, 'middle', NAVY, 700)
    s += box(730, 140, 240, 70, 'control (AMF)', 26, '#FFFFFF', NAVY) + box(990, 140, 240, 70, 'user plane (UPF)', 26, '#FFFFFF', NAVY)
    for k, (nm, c) in enumerate((('slice: broadband', BLUE), ('slice: low latency', RED), ('slice: devices', GREEN))):
        s += f'<rect x="730" y="{250+k*68}" width="500" height="52" fill="{c}" fill-opacity="0.85"/>' + lab(980, 285 + k * 68, nm, 26, 'middle', '#FFFFFF', 700)
    s += box(1380, 220, 220, 90, 'internet, cloud', 26, '#FFFFFF', GREY)
    for y in (135, 295, 435): s += wire(130, 150 if y == 135 else (290 if y == 295 else 430), 300, y, GREY)
    s += wire(560, 135, 700, 175, BLUE) + wire(560, 295, 700, 300, BLUE) + wire(560, 435, 700, 410, BLUE) + wire(1260, 265, 1380, 265, NAVY)
    s += lab(630, 60, 'radio access network', 26, 'middle', BLUE, 700) + lab(980, 500, 'core network', 26, 'middle', NAVY, 700)
    s += lab(430, 510, 'NG interface to the core', 22, 'middle', GREY, 600)
    return svg(W, H, s, 'Block diagram of a 5G network: devices connect over radio to base stations called gNB, a macro cell and small cells; the base stations connect to the 5G core with a control part and a user plane part and three network slices; the user plane leads to the internet and cloud', scale=0.97)


def build():
    out = []
    out.append(opener(6, EB6, 'Faster, with lower delay and more devices: how 5G gets there, and what 6G may add.'))

    out.append(slide(EB6, 'What 5G aims at', stage(fig_imt(), '5G is designed for <b>three kinds of use</b> at once. The numbers are <b>targets</b> set by the ITU for IMT-2020; real networks reach them only in part and only in some places.'),
                     aside='Learns: the 5G use cases and their targets (ITU-R M.2410, 2017): peak data rate 20 Gbit/s down and 10 Gbit/s up; user experienced 100 Mbit/s down and 50 Mbit/s up in dense urban (eMBB); user-plane latency 1 ms for URLLC (4 ms for eMBB); 10^6 devices per km2 for mMTC; mobility up to 500 km/h. Targets, not measured results (values.IMT2020).'))

    out.append(slide(EB6, 'Spectrum: low, mid and millimetre bands', stage(fig_bands(), '<b>Low bands</b> reach far. <b>Mid bands</b> (3.5 GHz) balance reach and bandwidth. <b>Millimetre waves</b> (above 24 GHz) offer very wide carriers but are blocked easily and reach only short distances.'),
                     aside='Learns: NR frequency ranges (3GPP TS 38.104, Release 17): FR1 410 MHz to 7.125 GHz, carriers up to 100 MHz; FR2-1 24.25 to 52.6 GHz, up to 400 MHz; FR2-2 52.6 to 71 GHz, up to 2 GHz (values.FR1, FR2, FR2B, NR_BW). Operating bands such as n78 (3.3 to 3.8 GHz) lie inside FR1. The axis is logarithmic.'))

    E = V.EX13
    stmt = 'An operator moves from 3.5 GHz to 28 GHz at the same distance, with the same antennas at the phone. The base station can use an array of 64 antenna elements.'
    qs = [('a', 'How much more free-space path loss at 28 GHz?', True), ('b', 'How much gain can 64 elements give?', True)]
    sol = (solhead() + '<div style="display:grid;grid-template-columns:700px 1fr;gap:20px;align-items:center"><div class="f">' + fig_fspl() + '</div><div>'
           + f'<p class="ann f" style="margin-top:4px"><b>(a)</b> Loss grows with frequency (Chapter 1): <b>{E["extra"]:.0f} dB</b> more, at every distance.</p>'
           + f'<p class="ann f" style="margin-top:6px"><b>(b)</b> ideal 64-element array, same total power, perfect phases: <b>{E["gain"]:.0f} dB</b>. It wins back the loss.</p></div></div>')
    out.append(example(EB6, 'Why millimetre waves need beams', 'Example 13', 'EXAMPLE', stmt, qs, sol, cols=500, k=0.9))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 13. values.EX13: free-space loss difference {E["extra"]:.2f} dB = 20 log 8; array gain 10 log 64 = {E["gain"]:.2f} dB (asserted). Conditions: ideal phase alignment, the total transmit power unchanged and an array that is larger at 28 GHz than a single element (the wavelength is eight times shorter, so 64 elements fit in a small panel). Real arrays have losses.</aside>')

    body = stage(fig_beams(), 'An array of antennas sends the same signal from every element with a small <b>phase shift</b> between elements. The waves add up in one direction and cancel in others: a <b>beam</b>. More elements give a narrower beam; changing the phases <b>steers</b> it.')
    out.append(slide(EB6, 'Beamforming', body, aside=f'Learns: beamforming at system level. Antenna line of N elements spaced half a wavelength, power pattern computed in values.array_pattern. Half-power widths at broadside: {", ".join(f"N={n}: {w:.1f} deg" for n, w in V.BW.items())} (values.BW, asserted). A steered beam is wider than the broadside beam, as the right plot shows. NYU Wireless Unit 08; PySDR beamforming chapter.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_demo_beam()}</div><div>'
            + '<p class="lead" style="font-size:30px">Run <b>demos/ch6_beam.py</b>.</p>'
            + li('Double the antennas. What happens to the beam width?')
            + li('Steer to 60°. Does the beam stay as narrow?')
            + li('Why does a phone need a beam at 28 GHz?')
            + '</div></div></div>')
    out.append(slide(EB6, 'Steer a beam', body, st='Demo', aside='Demo slide. Answers: doubling the antennas halves the width (about); a beam steered far from broadside gets wider; at 28 GHz the beam recovers the extra path loss (Example 13).'))

    out.append(slide(EB6, 'Massive MIMO: many beams at once', stage(fig_mimo(), 'A base station with <b>tens of antennas</b> forms one beam per user and serves several users on the <b>same time and frequency</b>. It is <b>frequency reuse in space</b>: capacity can grow with the number of users served together, if their channels are different enough to tell apart.'),
                     aside='Learns: massive MIMO at system level, no capacity formula (Week 14). Multi-user beamforming; typical 5G mid-band panels have 32 to 64 transmit/receive elements. Chapter 1 and Chapter 3 diversity ideas are related but different: here the antennas serve several users at once.'))

    out.append(slide(EB6, 'The 5G network', stage(fig_5g_net(), 'Devices talk to <b>gNB</b> base stations. The <b>5G core</b> routes data to the internet and can offer separate <b>network slices</b>. Early 5G ran as <b>non-standalone</b>, with an LTE anchor; later networks run <b>standalone</b>.'),
                     aside='Learns: 5G architecture at block level. gNB = NR base station, NG = interface between gNB and 5G core, AMF handles access and mobility (control), UPF forwards user data (3GPP TS 38.300, TS 23.501). Non-standalone (option 3) adds NR to the LTE core (EPC); standalone (option 2) uses the 5G core. Slices are logical networks over shared hardware.'))
    return out
