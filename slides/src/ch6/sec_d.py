"""Chapter 6, Section 4: capacity, coverage and the group project (Week 13, second part)."""
from common import *

EB4 = 'Capacity, coverage and the group project'


# ---------------------------------------------------------------- figures
def fig_waterfall():
    W, H = 820, 440
    E = V.EX10
    steps = [('Tx power', E['Pt'], 'dBm'), ('antenna gain', E['Gt'], 'dB'), ('margin', -E['margin'], 'dB'), ('path loss', -E['Lmax'], 'dB')]
    lo, hi = -110, 60
    Y = lambda v: 30 + (hi - v) / (hi - lo) * 330
    s = f'<line x1="30" x2="790" y1="{Y(0):.0f}" y2="{Y(0):.0f}" stroke="{GREY}" stroke-width="2" stroke-dasharray="6 6"/>' + lab(30, Y(0) - 6, '0 dBm', 22, 'start', GREY, 600)
    cur = 0.0; x = 60
    cols = [BLUE, GREEN, GOLD, RED]
    for (nm, v, u), c in zip(steps, cols):
        a, b = cur, cur + v
        if nm == 'Tx power': a = 0.0
        s += f'<rect x="{x}" y="{min(Y(a), Y(b)):.0f}" width="120" height="{abs(Y(a)-Y(b)):.0f}" fill="{c}"/>'
        s += lab(x + 60, min(Y(a), Y(b)) - 8 if v > 0 else max(Y(a), Y(b)) + 28, f'{v:+.0f} {u}' if nm != 'Tx power' else f'{v:.0f} dBm', 24, 'middle', INK, 700)
        s += lab(x + 60, 400, nm, 24, 'middle', INK, 600)
        cur = b; x += 180
    s += f'<line x1="30" x2="790" y1="{Y(cur):.0f}" y2="{Y(cur):.0f}" stroke="{NAVY}" stroke-width="3" stroke-dasharray="8 6"/>' + lab(790, Y(cur) - 8, f'{cur:.0f} dBm = receiver sensitivity', 24, 'end', NAVY, 700)
    assert abs(cur - E['sens']) < 1e-9
    return svg(W, H, s, 'Waterfall in dB: transmit power 40 dBm, plus antenna gain 12 dB, minus a margin of 28 dB, minus a path loss of 126 dB lands at minus 102 dBm, the receiver sensitivity', scale=0.8)


def fig_pl_radius():
    W, H = 820, 440
    E = V.EX10
    p = Plot(90, 30, 640, 330, (0, 2500), (70, 150), 'd (m)', 'dB', [(v, str(v)) for v in (0, 500, 1000, 1500, 2000, 2500)], [(80, '80'), (100, '100'), (120, '120'), (140, '140')], grid=True, yaxis_at=0, xaxis_at=70, tsize=20)
    p.curve(lambda d: V.logdist(d, E['d0'], E['L0'], E['n']), 100, 2500, color=BLUE, width=5)
    p.hline(E['Lmax'], RED, '9 7', 3); p.text(60, E['Lmax'], 'allowed 126 dB', 24, 'start', RED, dy=-10, weight=700)
    p.vline(E['R'], NAVY, '8 6', 3, y0=70, y1=E['Lmax']); p.dot(E['R'], E['Lmax'], NAVY, 10)
    p.text(E['R'], 76, f'R ≈ {E["R"]/1000:.1f} km', 26, 'middle', NAVY, dy=-8, weight=700)
    p.text(1500, 98, 'path loss, n = 4', 24, 'middle', BLUE, weight=700)
    return svg(W, H, p.svg(), 'Plot of path loss in dB against distance for exponent 4, with a horizontal line at the allowed 126 dB. The curve meets it at about 1.6 kilometres, the cell radius', scale=0.8)


def fig_chain(numbers=False):
    W, H = 1640, 330
    E = V.EX11
    steps = [('Spectrum', f'{E["channels"]} channels' if numbers else 'channels', '124 carriers × 8 slots' if numbers else 'carriers × slots'),
             ('Per cell', f'{E["per_cell"]} channels' if numbers else 'channels ÷ N', f'÷ N = {E["N"]}' if numbers else 'reuse'),
             ('Traffic per cell', f'{E["A"]:.0f} E' if numbers else 'A in Erlangs', f'Erlang B, {E["B"]*100:.0f} %' if numbers else 'Erlang B, GOS'),
             ('Users per cell', f'{E["subs_cell"]:,.0f}' if numbers else 'traffic ÷ per user', f'÷ {E["au"]} E each' if numbers else 'per-user traffic'),
             ('Whole city', f'{E["subs_city"]/1e3:,.0f} thousand' if numbers else '× number of cells', f'× {E["cells"]} cells' if numbers else 'area ÷ cell area')]
    s = ''
    for k, (a, b, c) in enumerate(steps):
        x = 10 + k * 326
        s += f'<rect x="{x}" y="60" width="290" height="200" fill="#FFFFFF" stroke="{[BLUE, RED, GREEN, GOLD, NAVY][k]}" stroke-width="5"/><rect x="{x}" y="60" width="290" height="56" fill="{[BLUE, RED, GREEN, GOLD, NAVY][k]}"/>'
        s += lab(x + 145, 98, a, 28, 'middle', ink_on([BLUE, RED, GREEN, GOLD, NAVY][k]), 700) + lab(x + 145, 178, b, 34 if numbers else 27, 'middle', INK, 700) + lab(x + 145, 228, c, 24, 'middle', GREY, 600)
        if k < 4: s += wire(x + 292, 160, x + 322, 160)
    s += lab(820, 304, 'each box feeds the next', 24, 'middle', GREY, 600)
    return svg(W, H, s, 'Five boxes in a chain: spectrum gives channels, the cluster size divides them per cell, Erlang B turns channels into traffic, dividing by the traffic per user gives users per cell, and multiplying by the number of cells gives the whole city', scale=0.97)


def fig_limited():
    W, H = 1640, 500
    s = f'<rect x="20" y="40" width="780" height="390" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/><rect x="840" y="40" width="780" height="390" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    for cx, cy in ((200, 160), (480, 150), (680, 290), (330, 320)):
        s += f'<circle cx="{cx}" cy="{cy}" r="110" fill="{tint(BLUE, 0.85)}" stroke="{BLUE}" stroke-width="3"/>' + tower(cx, cy + 16, 1.0)
    sv, pos = hexmap(850, 50, 760, 370, 34, (1, 1), op=0.9, letters=False)
    s += sv
    s += lab(410, 25, 'Rural: coverage-limited', 30, 'middle', BLUE, 700) + lab(1230, 25, 'City: capacity-limited', 30, 'middle', RED, 700)
    s += lab(410, 462, 'Few big cells. Signal weak at the edge:', 26, 'middle', INK, 600) + lab(410, 494, 'noise-limited. Cost per area counts.', 26, 'middle', INK, 600)
    s += lab(1230, 462, 'Many small cells. Interference between them:', 26, 'middle', INK, 600) + lab(1230, 494, 'interference-limited. Cost per user counts.', 26, 'middle', INK, 600)
    return svg(W, H, s, 'Left: a few large circular cells with gaps, for a rural area. Right: many small coloured hexagonal cells packed together, for a city', scale=0.97)


def fig_project():
    W, H = 1640, 470
    steps = [('1', 'District and demand', 'area, users, traffic per user', 'Ch 6'), ('2', 'Link budget', 'budget → cell radius', 'Ch 1'), ('3', 'Reuse plan', 'cluster N from the SIR target', 'Ch 6'),
             ('4', 'Capacity', 'channels per cell, Erlang B, users', 'Ch 6'), ('5', 'Mobility', 'handoff margin, guard channels', 'Ch 6'), ('6', '5G options', 'band, numerology, beams', 'Ch 4, 6')]
    s = ''
    for k, (n, a, b, c) in enumerate(steps):
        x = 10 + (k % 3) * 540; y = 20 + (k // 3) * 215
        col = [BLUE, RED, GREEN, GOLD, '#7A4FB5', '#2A9DA8'][k]
        s += f'<rect x="{x}" y="{y}" width="506" height="180" fill="#FFFFFF" stroke="{col}" stroke-width="4"/><rect x="{x}" y="{y}" width="70" height="180" fill="{col}"/>' + lab(x + 35, y + 108, n, 48, 'middle', ink_on(col), 700)
        s += lab(x + 90, y + 62, a, 32, 'start', INK, 700) + lab(x + 90, y + 108, b, 24, 'start', GREY, 600) + lab(x + 490, y + 160, c, 22, 'end', col if col != GOLD else '#8A6D00', 700)
    return svg(W, H, s, 'Six boxes in two rows: district and demand, link budget from Chapter 1, reuse plan, capacity with Erlang B, mobility and handoff, and 5G options', scale=0.97)


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append(opener(4, EB4, 'How many cells, how many channels, how many subscribers: from a link budget to a city.'))

    E = V.EX10
    stmt = 'A base station sends 40 dBm (10 W) with 12 dB antenna gain. The phone needs −102 dBm. The designer keeps 28 dB of margin for shadowing, walls and the like. Carrier 1800 MHz; reference loss at 100 m taken from free space; n = 4.'
    qs = [('a', 'What path loss is allowed?', True), ('b', 'What cell radius follows?', True)]
    tab = table([['Transmit power', '+40 dBm'], ['Antenna gain', '+12 dB'], ['Sensitivity −102 dBm (subtract)', '+102 dB'], ['Margin', '−28 dB'], ['<b>Allowed path loss</b>', f'<b>{E["Lmax"]:.0f} dB</b>']], ['Link budget', ''], [400, 130], 26, hl=(4,))
    sol = (solhead() + '<div style="display:grid;grid-template-columns:520px 1fr;gap:20px;align-items:center"><div class="f"><p class="ann" style="margin-top:0"><b>(a)</b> Add and subtract in dB:</p>' + tab + '</div>'
           + f'<div class="f">{fig_pl_radius()}<p class="ann" style="margin-top:4px"><b>(b)</b> Loss at 100 m: {E["L0"]:.1f} dB. The curve reaches 126 dB at <b>R ≈ {E["R"]/1000:.1f} km</b>.</p></div></div>')
    out.append(example(EB4, 'Coverage: how far does a cell reach?', 'Example 10', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.88))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 10. values.EX10: Lmax = {E["Lmax"]:.0f} dB, free-space loss at 100 m and 1800 MHz = {E["L0"]:.2f} dB, R = {E["R"]:.0f} m (asserted within 1550 to 1650 m). The log-distance model is the Chapter 1 model. The 28 dB margin is an assumed lump (shadowing about 10 dB, indoor penetration, body and implementation loss). It is not a 900 MHz GSM calculation: the next example borrows only the radius, rounded to 1.6 km.</aside>')

    out.append(slide(EB4, 'From spectrum to subscribers', stage(fig_chain(), 'A cell design is a <b>chain of small steps</b>. Each step uses one tool of this chapter: the cluster size, Erlang B, the traffic per user and the cell area.'),
                     aside='Learns: the capacity chain (Week 13). Numbers follow in Example 11.'))

    E = V.EX11
    stmt = f'A TDMA system has {E["channels"]} channels (124 carriers × 8 slots, Chapter 5). Cluster size N = 7, grade of service 2 %, {E["au"]} E per user (Example 7). The city is {E["area"]:.0f} km², cell radius {E["R"]} km (Example 10).'
    qs = [('a', 'Channels and traffic per cell', True), ('b', 'Users per cell', True), ('c', 'Users in the city', True)]
    rows = [['Channels', '124 × 8', f'{E["channels"]}'], ['Per cell', f'{E["channels"]} / {E["N"]}', f'{E["per_cell"]}'], ['Traffic per cell', 'Erlang B, 2 %', f'<b>{E["A"]:.1f} E</b>'],
            ['Users per cell', f'{E["A"]:.1f} / {E["au"]}', f'<b>≈ 3,200</b>'], ['Cells', f'1280 / 6.65', f'{E["cells"]}'], ['City', f'{E["cells"]} × {E["subs_cell"]:,.0f}', f'<b>≈ {E["subs_city"]/1e3:,.0f} thousand</b>']]
    sol = (solhead() + '<div class="f" style="margin-top:8px">' + table(rows, ['Step', 'Calculation', 'Result'], [300, 340, 340], 28, hl=(5,)) + '</div>'
           + '<p class="ann f" style="margin-top:8px">Idealised: 141 channels is an average, control channels are ignored, traffic is uniform, cells are perfect hexagons.</p>')
    out.append(example(EB4, 'A city', 'Example 11', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.88))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 11. values.EX11: 992 // 7 = {E["per_cell"]} channels per cell (an average: carriers are shared unevenly, 18 or 17 carriers per cell with 8 slots each, and control channels use some slots); Erlang B 2 % for 141 channels gives {E["A"]:.1f} E; {E["subs_cell"]:.0f} users per cell; {E["cells"]} cells is the area ratio (a real plan needs somewhat more because cells overlap at the edges). Result {E["subs_city"]:.0f} users, about 0.6 million. Idealised: uniform traffic, ideal hexagons.</aside>')

    out.append(slide(EB4, 'Coverage-limited or capacity-limited', stage(fig_limited(), 'The same tools lead to <b>different designs</b>. In the country the question is how far one tower reaches. In a city the question is how many users one cell can carry.'),
                     aside='Learns: noise-limited (coverage) and interference-limited (capacity) design. In the city, adding power does not help (Section 1); the remedy is smaller cells, sectors and a better reuse plan.'))

    body = ('<div class="stage">' + fig_project()
            + '<p class="lead f" style="margin-top:8px"><b>Group design project</b>: plan a 5G small-cell deployment for a district. Follow the six steps and bring <b>your assumptions, your numbers and one map</b> to the Week 14 presentation. Reuse plans and Erlang B give a simple <b>first estimate</b>: 5G assigns resources dynamically.</p></div>')
    out.append(slide(EB4, 'Group design project', body, aside='Learns: how the course ties together. Project brief from docs/course-plan.md (CLO 6): link budget, reuse plan and Erlang B capacity estimate for a 5G small-cell deployment. Week 14 hosts the group presentations. Each step uses a tool from an earlier chapter or from this chapter. Fixed channel groups, cluster plans and Erlang B are a simplified voice-traffic model; NR schedules resources dynamically (3GPP TS 38.300), so the group should state this as an assumption.'))

    out.append(summary_slide(EB4, 'Trunking and capacity', [
        ('Traffic', M('A = \\lambda \\, H', 44) + '<p class="ann" style="margin-top:6px">Unit: Erlang. 1.2 calls/h × 2 min = 0.04 E.</p>'),
        ('Erlang B', '<p class="lead" style="font-size:32px">Read blocking from the chart or table. 20 E at 2 % needs 28 channels.</p>'),
        ('Big pools', '<p class="lead" style="font-size:32px">Same blocking, more traffic per channel in a bigger pool: 3 × 10 channels carry a third less than 30 (at 1 %).</p>'),
        ('Capacity chain', '<p class="lead" style="font-size:32px">Spectrum → channels per cell → Erlang B → users per cell → city. Coverage comes from the link budget.</p>')],
        'forgetting that Erlang B starts from offered traffic. The carried traffic is a little less: with 28 channels, 19.6 of 20 E.'))
    return out
