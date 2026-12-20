"""Chapter 6, Section 2: sectoring, cell splitting and handoff (Week 12, second and third part)."""
from common import *

EB2 = 'Sectoring, cell splitting and handoff'


# ---------------------------------------------------------------- figures
def _panel(x0, sector):
    """One reuse map (N = 7) with the six first-tier interferers; with sector=True a 120-degree wedge keeps only two of them."""
    R = 40
    sv, pos = hexmap(x0, 20, 780, 430, R, (2, 1), origin=(x0 + 390, 235), dim=lambda q, r: coset(q, r, 2, 1) != coset(0, 0, 2, 1) or (q, r) == (0, 0), letters=False)
    s = sv
    cx, cy = pos(0, 0)
    ang = [math.degrees(math.atan2(pos(a, b)[1] - cy, pos(a, b)[0] - cx)) for a, b in tier1(2, 1)]
    mid = ang[0] + 30
    if sector:
        a0, a1 = math.radians(mid - 60), math.radians(mid + 60)
        s += (f'<path d="M{cx} {cy} L{cx+270*math.cos(a0):.1f} {cy+270*math.sin(a0):.1f} A270 270 0 0 1 {cx+270*math.cos(a1):.1f} {cy+270*math.sin(a1):.1f} Z" '
              f'fill="{GOLD}" fill-opacity="0.28" stroke="{GOLD}" stroke-width="4"/>')
    for (a, b), an in zip(tier1(2, 1), ang):
        x, y = pos(a, b)
        if not (x0 + 20 < x < x0 + 760 and 20 < y < 450): continue
        inside = (not sector) or abs(((an - mid + 180) % 360) - 180) <= 60
        col = RED if inside else GREY
        dx, dy = cx - x, cy - y; L = math.hypot(dx, dy)
        s += f'<line x1="{x+dx/L*46:.1f}" y1="{y+dy/L*46:.1f}" x2="{cx-dx/L*58:.1f}" y2="{cy-dy/L*58:.1f}" stroke="{col}" stroke-width="5" stroke-dasharray="{"12 8" if inside else "3 9"}"/>'
        if inside: s += arrowhead(cx - dx / L * 54, cy - dy / L * 54, dx, dy, col, 18)
    s += ring(pos, R, 0, 0, NAVY, 7) + tower(cx, cy + 18, 0.9)
    return s


def fig_sector():
    W, H = 1640, 520
    s = _panel(20, False) + _panel(840, True)
    s += lab(410, 490, 'Omni antenna: 6 interferers heard', 28, 'middle', RED, 700) + lab(1230, 490, '120° sector antenna: 2 interferers heard', 28, 'middle', GREEN, 700)
    return svg(W, H, s, 'Two reuse maps of a centre cell. Left: an omnidirectional antenna hears six co-channel cells. Right: a 120 degree sector antenna, drawn as a wedge, hears only two of the six; the other four are shown in grey', scale=0.97)


def fig_sect_bars():
    W, H = 760, 380
    vals = [V.sir_db(7, 4), V.sir_db(4, 4), V.EX4['sect4']]
    s = bars(30, 30, 700, 250, vals, ['N=7, omni', 'N=4, omni', 'N=4, sectors'], [RED, BLUE, GREEN], 28, ' dB', size=24, line=(18, '18 dB'))
    return svg(W, H, s, 'Bars of SIR in dB: 18.7 for N equals 7 with omni antennas, 13.8 for N equals 4 omni, 18.6 for N equals 4 with 120 degree sectors, with a dashed line at 18 dB', scale=0.8)


def fig_split():
    W, H = 1640, 520
    s = ''
    for k, (x0, R, name) in enumerate(((20, 72, 'Before: radius R'), (840, 36, 'After: radius R/2, about 4 times as many cells'))):
        s += f'<rect x="{x0}" y="20" width="780" height="430" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
        hot = (lambda q, r: (q, r) == (0, 0)) if k == 0 else (lambda q, r: math.hypot(*(a - b for a, b in zip(hex_xy(q, r, R), (0, 0)))) < 72 * 1.05)
        sv, pos = hexmap(x0, 20, 780, 430, R, None, origin=(x0 + 390 + (0 if k == 0 else 0), 235), fill_fn=lambda q, r, h=hot: tint(RED, 0.6) if h(q, r) else '#EEF2FA')
        s += sv
        n = sv.count('<path d=')
        s += lab(x0 + 390, 488, name, 28, 'middle', RED if k else NAVY, 700)
    return svg(W, H, s, 'Two cell maps of the same area. Left: large hexagonal cells of radius R with one congested cell shaded. Right: cells of radius R over two, about four times as many, with the cells that replace the congested one shaded', scale=0.97)


def fig_split_bars():
    W, H = 700, 360
    s = bars(40, 30, 620, 230, [V.EX5['n1'], V.EX5['n2']], ['R = 1.6 km', 'R = 0.8 km'], [BLUE, RED], 900, '', fmt='{:.0f}')
    return svg(W, H, s + lab(350, 345, 'cells needed for 1280 km²', 26, 'middle', GREY, 600), 'Bars of cells needed to cover 1280 square kilometres: about 192 for a radius of 1.6 kilometres and about 770 for 0.8 kilometres', scale=0.8)


def _serving(pa, pb, margin):
    cur, out = 0, []
    for a, b in zip(pa, pb):
        if cur == 0 and b > a + margin: cur = 1
        elif cur == 1 and a > b + margin: cur = 0
        out.append(cur)
    return out


def fig_drive():
    """Two base stations 2 km apart, signal along the road (path loss only)."""
    W, H = 1640, 520
    D = V.HO['D']
    p = Plot(130, 40, 1200, 380, (0, D), (-115, -45), 'distance', 'dBm', [(v, str(v)) for v in (0, 500, 1000, 1500, 2000)], [(v, str(v)) for v in (-100, -80, -60)], grid=True, yaxis_at=0, xaxis_at=-115, tsize=24)
    fa = lambda d: V.HO['P0'] - 10 * V.HO['n'] * math.log10(max(d, 50)); fb = lambda d: V.HO['P0'] - 10 * V.HO['n'] * math.log10(max(D - d, 50))
    p.curve(fa, 80, D - 80, color=BLUE, width=5); p.curve(fb, 80, D - 80, color=RED, width=5)
    p.vline(D / 2, NAVY, '8 6', 3); p.dot(D / 2, fa(D / 2), NAVY, 10)
    p.text(D / 2 + 20, fa(D / 2) + 36, 'equal signal: switch around here', 26, 'start', NAVY, weight=700)
    p.text(300, fa(300) + 40, 'station A', 28, 'middle', BLUE, weight=700); p.text(D - 300, fb(D - 300) + 40, 'station B', 28, 'middle', RED, weight=700)
    s = p.svg() + tower(130, 487, 0.9, BLUE) + tower(1330, 487, 0.9, RED)
    s += lab(1390, 200, 'Along a road', 28, 'start', INK, 700) + lab(1390, 240, 'the signal of A falls', 26, 'start', INK, 600) + lab(1390, 274, 'and that of B rises.', 26, 'start', INK, 600) + lab(1390, 330, 'Somewhere the call', 26, 'start', NAVY, 700) + lab(1390, 364, 'must switch.', 26, 'start', NAVY, 700)
    return svg(W, H, s, 'Drive-test style plot: received power in dBm against distance along a road between two base stations 2 kilometres apart. The signal of station A falls and that of B rises; they are equal in the middle, where the call must be handed over', scale=0.97)


def fig_hyst():
    W, H = 1640, 520
    d, pa, pb = V.HO['d'], V.HO['pa'], V.HO['pb']
    s = ''
    for k, (x0, margin, hs, name) in enumerate(((10, 0.0, V.HO['h0'], 'No margin'), (840, 6.0, V.HO['h6'], 'Margin 6 dB'))):
        p = Plot(x0 + 90, 50, 660, 340, (0, V.HO['D']), (-130, -60), 'm', '', [(v, str(v)) for v in (0, 1000, 2000)], [], grid=False, yaxis_at=0, xaxis_at=-130, tsize=22)
        ser = _serving(pa, pb, margin)
        for arr, c in ((pa, BLUE), (pb, RED)):
            p.path(list(zip(d, arr)), color=tint(c, 0.55), width=2.5)
        # serving signal in strong colour
        pts = [(x, (a if sv == 0 else b)) for x, a, b, sv in zip(d, pa, pb, ser)]
        p.path(pts, color=NAVY, width=5)
        for h in hs: p.vline(h, GOLD, '6 5', 3.5, y0=-130, y1=-60)
        s += p.svg() + lab(x0 + 420, 30, f'{name}: {len(hs)} handoff{"s" if len(hs) != 1 else ""}', 30, 'middle', RED if len(hs) > 1 else GREEN, 700)
        s += lab(x0 + 420, 470, 'thick line: signal of the serving station', 24, 'middle', NAVY, 600)
    return svg(W, H, s, f'Two plots of the same drive between two base stations with shadowing. Left: handing off as soon as the other station is stronger gives {len(V.HO["h0"])} handoffs in a short stretch, a ping-pong. Right: waiting until the other station is 6 dB stronger gives one handoff', scale=0.97)


def fig_hard_soft():
    W, H = 1640, 500
    s = ''
    for k, (y0, name, sub) in enumerate(((60, 'Hard handoff: break before make', 'GSM, LTE: the phone leaves A, then joins B'), (270, 'Soft handoff: make before break', 'CDMA (Chapter 5): the phone listens to A and B together'))):
        s += lab(30, y0, name, 30, 'start', NAVY, 700) + lab(30, y0 + 36, sub, 24, 'start', GREY, 600)
        yy = y0 + 70
        if k == 0:
            s += f'<rect x="130" y="{yy}" width="640" height="50" fill="{BLUE}"/><rect x="790" y="{yy}" width="710" height="50" fill="{RED}"/>'
            s += lab(450, yy + 35, 'connected to A', 26, 'middle', '#FFFFFF', 700) + lab(1145, yy + 35, 'connected to B', 26, 'middle', '#FFFFFF', 700)
            s += f'<rect x="770" y="{yy-10}" width="20" height="70" fill="{GOLD}"/>' + lab(780, yy + 98, 'short gap', 24, 'middle', INK, 700)
        else:
            s += f'<rect x="130" y="{yy}" width="840" height="50" fill="{BLUE}"/><rect x="620" y="{yy+60}" width="880" height="50" fill="{RED}"/>'
            s += lab(450, yy + 35, 'connected to A', 26, 'middle', '#FFFFFF', 700) + lab(1060, yy + 95, 'connected to B', 26, 'middle', '#FFFFFF', 700)
            s += f'<rect x="620" y="{yy-8}" width="350" height="126" fill="none" stroke="{GOLD}" stroke-width="5" stroke-dasharray="10 7"/>' + lab(795, yy + 150, 'both at once', 24, 'middle', INK, 700)
        s += f'<line x1="130" x2="1560" y1="{yy+(75 if k==0 else 132)+60}" y2="{yy+(75 if k==0 else 132)+60}" stroke="none"/>'
    s += arrowhead(1580, 494, 1, 0, INK, 14) + f'<line x1="130" x2="1570" y1="494" y2="494" stroke="{INK}" stroke-width="2"/>' + lab(1590, 482, 'time', 24, 'end', GREY, 600)
    return svg(W, H, s, 'Two timelines. Hard handoff: the phone is connected to A, there is a short gap, then it is connected to B. Soft handoff: the phone is connected to A and B at the same time during the changeover', scale=0.97)


def fig_guard():
    W, H = 1640, 360
    C, G = 10, 2
    s = lab(30, 50, f'A cell with {C} channels', 30, 'start', NAVY, 700)
    for k in range(C):
        x = 30 + k * 150; g = k >= C - G
        s += f'<rect x="{x}" y="90" width="136" height="90" fill="{tint(GOLD, 0.3) if g else tint(BLUE, 0.7)}" stroke="{GOLD if g else BLUE}" stroke-width="4"/>' + lab(x + 68, 145, f'ch {k+1}', 26, 'middle', INK, 700)
        if k % 2 == 0 and not g: s += phone(x + 30, 125, 0.7, BLUE)
    s += f'<line x1="30" x2="{30+8*150-14}" y1="215" y2="215" stroke="{BLUE}" stroke-width="4"/>' + lab(30 + 4 * 150 - 7, 250, 'new calls and handoffs', 28, 'middle', BLUE, 700)
    s += f'<line x1="{30+8*150}" x2="{30+10*150-14}" y1="215" y2="215" stroke="{GOLD}" stroke-width="5"/>' + lab(30 + 9 * 150 - 7, 250, 'handoffs only', 28, 'middle', '#8A6D00', 700)
    s += lab(30, 330, 'Guard channels cost some blocking of new calls, but fewer dropped calls.', 28, 'start', INK, 600)
    return svg(W, H, s, 'Ten channels in a row. The first eight are open to new calls and to handoffs; the last two are guard channels reserved for handoffs only', scale=0.97)


def fig_ex6():
    W, H = 760, 330
    s = lab(20, 50, 'Large cell, radius 1 km', 26, 'start', NAVY, 700) + f'<rect x="20" y="64" width="720" height="34" fill="{BLUE}"/>' + lab(380, 90, f'{V.EX6["t_macro"]:.0f} s along a diameter', 24, 'middle', '#FFFFFF', 700)
    s += lab(20, 180, 'Small cell, radius 100 m', 26, 'start', NAVY, 700) + f'<rect x="20" y="194" width="{720*V.EX6["t_micro"]/V.EX6["t_macro"]:.0f}" height="34" fill="{RED}"/>' + lab(20 + 720 * V.EX6['t_micro'] / V.EX6['t_macro'] + 12, 222, f'{V.EX6["t_micro"]:.1f} s', 24, 'start', RED, 700)
    s += lab(20, 300, 'same scale, car at 100 km/h', 24, 'start', GREY, 600)
    return svg(W, H, s, 'Two bars drawn to the same time scale: 72 seconds to cross a large cell and 7.2 seconds to cross a small cell at 100 kilometres per hour', scale=0.8)


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append(opener(2, EB2, 'Squeeze more users out of the same spectrum, and keep calls alive while people move.'))

    body = stage(fig_sector(), 'A <b>directional antenna</b> (three sectors of 120°) hears only the co-channel cells in front of it. In the ideal case the six interferers become <b>two</b>: the SIR rises by about <b>4.8 dB</b>.')
    out.append(slide(EB2, 'Sectoring', body, aside=f'Learns: sectoring. Ideal case: six interferers become two (values.SECT_GAIN = {V.SECT_GAIN:.2f} dB); with real antenna patterns and exact distances the gain is a little smaller. Each sector gets a share of the cell channels, which costs trunking efficiency (Section 3). Rappaport Ch 3.7.2.'))

    stmt = 'Required SIR is 18 dB, n = 4. An operator wants to shrink the cluster from N = 7 to N = 4 by installing 120° sector antennas (ideal: two interferers).'
    qs = [('a', 'SIR for N = 4 without and with sectors', True), ('b', 'Does N = 4 now meet 18 dB?', True), ('c', 'Channels per cell compared with N = 7?', True)]
    sol = (solhead()
           + f'<p class="ann f" style="margin-top:8px"><b>(a)</b> N = 4, six interferers: {V.sir_db(4, 4):.1f} dB. With two: (3.46)⁴/2 = 72, that is <b>{V.EX4["sect4"]:.1f} dB</b>.</p>'
           + '<div class="f">' + fig_sect_bars() + '</div>'
           + f'<p class="ann f" style="margin-top:4px"><b>(b)</b> Yes ({V.EX4["sect4"]:.1f} dB ≈ 18 dB, the same as N = 7). <b>(c)</b> 7/4 = {V.EX4["gain_ch"]:.2f} times as many channels, shared by 3 sectors.</p>')
    out.append(example(EB2, 'Sectoring allows a smaller cluster', 'Example 4', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.88))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 4. values.EX4: N = 7 omni {V.EX4["omni7"]:.2f} dB; N = 4 omni {V.sir_db(4, 4):.2f} dB; N = 4 with i0 = 2: {V.EX4["sect4"]:.2f} dB (asserted). Channels per cell rise by 1.75 times, but not the carried traffic by the same factor: each sector has fewer channels and trunking efficiency falls (Example 9). Slight shortfall of 0.07 dB from 18.66 is within planning tolerance.</aside>')

    body = ('<div class="stage">' + fig_split()
            + '<p class="lead f" style="margin-top:6px">A congested area is covered by smaller cells. <b>Half the radius</b> means <b>one quarter of the area</b>, so four times as many cells and four times the channels per area. Each new cell transmits <b>12 dB less</b> power (n = 4).</p>'
            + '<p class="ann f" style="margin-top:6px">Layers: <b>macro</b> cells (kilometres), <b>micro</b> (hundreds of metres), <b>pico</b> (tens of metres), <b>femto</b> (a home). 5G adds many small cells.</p></div>')
    out.append(slide(EB2, 'Cell splitting', body, aside=f'Learns: cell splitting. The power drop keeps the same received power at the new cell edge: path loss at R/2 is lower by 10 n log 2 = {V.split_power_drop(4):.2f} dB for n = 4 ({V.split_power_drop(3):.2f} dB for n = 3) (values.split_power_drop). The window counts in the figure come from the drawing. Cell layers: orders of magnitude only. Rappaport Ch 3.7.1.', k=0.96))

    stmt = 'A city of 1280 km² is covered by hexagonal cells of radius 1.6 km. Demand grows and the cells are split to radius 0.8 km.'
    qs = [('a', 'How many cells before and after?', True), ('b', 'How much less power does a new cell need (n = 4)?', True)]
    sol = (solhead()
           + f'<p class="ann f" style="margin-top:8px"><b>(a)</b> A hexagon of radius 1.6 km covers 6.65 km², so 1280 / 6.65 ≈ <b>{V.EX5["n1"]:.0f}</b> cells. R = 0.8 km: one quarter, so ≈ <b>{V.EX5["n2"]:.0f}</b> cells.</p>'
           + '<div class="f">' + fig_split_bars() + '</div>'
           + f'<p class="ann f" style="margin-top:4px"><b>(b)</b> Half the radius, loss lower by 4 × 3.01 = <b>{V.split_power_drop(4):.0f} dB</b>: 1/16 of the power.</p>')
    out.append(example(EB2, 'Splitting a city', 'Example 5', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.88))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 5. values.EX5: {V.EX5["n1"]:.1f} and {V.EX5["n2"]:.1f} cells (area ratio; a real plan needs more because cells overlap at the border). Hexagon area 3 sqrt(3) / 2 R^2 = 2.598 R^2. 12.04 dB = 1/16. Rappaport Ch 3 uses the same 1280 km², 1.6 km example.</aside>')

    out.append(slide(EB2, 'A call moves from cell to cell', stage(fig_drive(), 'A moving phone leaves one cell and enters the next. The network must <b>hand the call over</b> without the user noticing. This is <b>handoff</b> (US) or handover (Europe).'), aside=f'Learns: what handoff is. Drive-test style plot from the log-distance model, n = {V.HO["n"]}, base stations {V.HO["D"]:.0f} m apart, no shadowing in this figure (values.HO). Rappaport Ch 3.4; Goldsmith Ch 15.'))

    body = stage(fig_hyst(), 'Real signals fluctuate (shadowing, Chapter 1). Switching at the first crossing makes the call <b>ping-pong</b>. Networks average the measurements, require a <b>margin</b> and wait a short <b>time-to-trigger</b>: this <b>reduces</b> ping-pong. A margin too large drops calls.')
    out.append(slide(EB2, 'When to hand off', body, aside=f'Learns: handoff decision. Same drive with log-normal shadowing, sigma {V.HO["sigma"]:.0f} dB, correlation distance {V.HO["dcorr"]:.0f} m (values.HO, seed fixed): margin 0 dB gives {len(V.HO["h0"])} handoffs, margin 6 dB gives {len(V.HO["h6"])}. A real network averages the reports and adds a time-to-trigger, which this figure omits; LTE uses event A3 with offset, hysteresis and time-to-trigger (3GPP TS 36.331).'))

    out.append(slide(EB2, 'Hard and soft handoff', stage(fig_hard_soft(), '<b>Hard</b>: the old link is released, then the new one is set up. <b>Soft</b>: both links exist for a while; possible when all cells use the same frequencies, as in CDMA.'), aside='Learns: hard and soft handoff. GSM and LTE use hard handoff (in LTE the data path is forwarded between the base stations). WCDMA and IS-95 use soft handoff. Rappaport Ch 3.4.'))

    out.append(slide(EB2, 'A dropped call is worse than a blocked call', stage(fig_guard(), 'A handoff needs a <b>free channel in the new cell</b>. If none is free the call is <b>dropped</b>, which annoys users more than a refused new call. So some channels are held back for handoffs.'), aside='Learns: guard channels (Rappaport Ch 3.4). The example split of 8 + 2 is illustrative; the best split depends on traffic. This links to Section 3: blocking probability.'))

    stmt = 'A car drives at 100 km/h straight through the middle of a circular cell. How long does it stay in a cell of radius 1 km? Of radius 100 m?'
    qs = [('a', 'Time across a cell of radius 1 km', True), ('b', 'Time across a cell of radius 100 m', True), ('c', 'What does that mean for fast users?', True)]
    sol = (solhead()
           + f'<p class="ann f" style="margin-top:8px"><b>(a)</b> 100 km/h = {V.EX6["v"]:.1f} m/s. Path 2 × 1000 m: t = 2000 / {V.EX6["v"]:.1f} ≈ <b>{V.EX6["t_macro"]:.0f} s</b>.</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(b)</b> 200 / {V.EX6["v"]:.1f} ≈ <b>{V.EX6["t_micro"]:.1f} s</b>.</p>'
           + '<div class="f">' + fig_ex6() + '</div>'
           + '<p class="ann f" style="margin-top:4px"><b>(c)</b> Fast users would change cell every few seconds in small cells. They are kept on large cells.</p>')
    out.append(example(EB2, 'How often does a car hand off?', 'Example 6', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.88))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 6. values.EX6: {V.EX6["t_macro"]:.1f} s and {V.EX6["t_micro"]:.1f} s along a diameter (the longest path; a chord is shorter). Time between handoffs for random paths is shorter on average.</aside>')

    out.append(summary_slide(EB2, EB2, [
        ('Sectoring', '<p class="lead" style="font-size:32px">Ideal 120° antennas hear two co-channel cells instead of six: +4.8 dB, so a smaller N.</p>'),
        ('Cell splitting', '<p class="lead" style="font-size:32px">Half the radius: four times the cells, 12 dB less power (n = 4).</p>'),
        ('Handoff', '<p class="lead" style="font-size:32px">Switch when the new cell is stronger by a margin: no ping-pong. Hard (GSM, LTE) or soft (CDMA).</p>'),
        ('Guard channels', '<p class="lead" style="font-size:32px">Reserve channels for handoffs: fewer dropped calls, slightly more blocked ones.</p>')],
        'thinking that sectoring multiplies the traffic by the gain in channels. Each sector has fewer channels, so it carries less than its share (Example 9).'))
    return out
