"""Chapter 6, Section 1: cover, contents and 'The cellular concept' (Week 12, first part)."""
from common import *

EB1 = 'The cellular concept'
R_ = 54                                                                  # hexagon radius in the standard maps


# ---------------------------------------------------------------- figures
def fig_one_vs_many():
    W, H = 1640, 500
    C = 30                                                               # channels of the whole system in this picture
    s = f'<path d="M30 40 L790 40 L790 450 L30 450 Z" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/><path d="M850 40 L1610 40 L1610 450 L850 450 Z" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    s += f'<circle cx="410" cy="235" r="165" fill="{tint(BLUE, 0.85)}" stroke="{BLUE}" stroke-width="4"/>' + tower(410, 262, 1.8)
    s += phone(560, 290, 1.3) + f'<line x1="410" y1="232" x2="560" y2="282" stroke="{RED}" stroke-width="3" stroke-dasharray="8 6"/>' + lab(540, 330, 'far: strong power', 24, 'middle', RED, 700)
    s += lab(410, 30, 'One big cell', 30, 'middle', BLUE, 700) + lab(410, 490, f'{C} channels: at most {C} calls at once', 28, 'middle', INK, 700)
    sv, pos = hexmap(860, 50, 740, 390, 62, (1, 1), origin=(1230, 245), letters=True, size=30)
    n = sv.count('<path d=')
    s += sv + lab(1230, 30, 'Many small cells, three channel groups', 30, 'middle', GREEN, 700)
    s += lab(1230, 490, f'{n} cells × {C // 3} channels = {n * C // 3} calls at once', 28, 'middle', INK, 700)
    return svg(W, H, s, f'Left: one large cell with a tower in the middle and a far phone that needs strong power; thirty channels allow thirty calls. Right: a map of {n} small hexagonal cells that reuse three channel groups, so the same thirty channels carry {n * C // 3} calls', scale=0.97)


def fig_reuse7():
    W, H = 1640, 520
    sv, pos = hexmap(20, 10, 1000, 500, R_, (2, 1), origin=(520, 262))
    s = sv
    # outline one cluster: the centre cell and its six neighbours
    for q, r in ((0, 0), (1, 0), (0, 1), (-1, 1), (-1, 0), (0, -1), (1, -1)):
        x, y = pos(q, r); s += f'<path d="{hex_path(x, y, R_ - 1)}" fill="none" stroke="{NAVY}" stroke-width="6" stroke-linejoin="round"/>'
    s += lab(1330, 90, 'Cluster of N = 7 cells', 32, 'middle', NAVY, 700)
    s += lab(1330, 150, 'The 7 groups A to G use', 28, 'middle', INK, 600) + lab(1330, 186, 'all the channels once.', 28, 'middle', INK, 600)
    s += lab(1330, 270, 'Same letter = same channels', 28, 'middle', RED, 700) + lab(1330, 306, 'The pattern repeats.', 28, 'middle', INK, 600)
    for k in range(7):
        s += f'<rect x="{1090+k*72}" y="360" width="60" height="60" fill="{CH[k]}"/>' + lab(1120 + k * 72, 402, LET[k], 30, 'middle', ink_on(CH[k]), 700)
    s += lab(1330, 462, 'channels split into 7 groups', 26, 'middle', GREY, 600)
    return svg(W, H, s, 'A hexagonal map of cells coloured by seven channel groups A to G. One cluster of seven cells is outlined. Cells with the same letter, in different clusters, use the same channels', scale=0.97)


def fig_cluster_ij():
    W, H = 1640, 520
    i, j = 2, 1
    sv, pos = hexmap(20, 10, 920, 500, 52, (i, j), origin=(420, 300), op=0.55, letters=False)
    s = sv
    # walk: i steps along one direction, turn 60 degrees, j steps
    path = [(k, 0) for k in range(0, i + 1)] + [(i, k) for k in range(1, j + 1)]
    pts = [pos(*p) for p in path]
    s += '<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + f'" fill="none" stroke="{NAVY}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>'
    for x, y in pts: s += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="8" fill="{NAVY}"/>'
    x2, y2 = pos(i, j)
    s += ring(pos, 52, 0, 0) + ring(pos, 52, i, j)
    s += lab(pos(0, 0)[0] - 4, pos(0, 0)[1] + 8, 'A', 30, 'middle', '#FFFFFF', 700) + lab(x2, y2 + 8, 'A', 30, 'middle', '#FFFFFF', 700)
    mx, my = pos(1, 0)
    s += lab(mx, my + 62, f'i = {i}', 28, 'middle', NAVY, 700) + lab(pos(i, 0)[0] + 80, pos(i, 0)[1] + 52, f'turn 60°, j = {j}', 28, 'start', NAVY, 700)
    # table of (i, j)
    s += lab(1050, 70, 'Which (i, j) are allowed?', 30, 'start', NAVY, 700)
    rows = [(1, 0), (1, 1), (2, 0), (2, 1), (3, 0), (2, 2), (3, 1)]
    for k, (a, b) in enumerate(rows):
        y = 130 + k * 58
        s += lab(1060, y, f'i = {a}, j = {b}', 28, 'start', INK, 600) + lab(1290, y, '→', 28, 'start', GREY, 600) + lab(1340, y, f'N = {V.cluster(a, b)}', 30, 'start', RED if (a, b) == (i, j) else INK, 700)
    s += lab(1050, 130 + 7 * 58 + 6, 'then 16, 19, 21 …', 26, 'start', GREY, 600)
    return svg(W, H, s, 'A hexagonal map with a path from one cell A: two steps along one direction, a turn of sixty degrees, then one step, which ends at the nearest cell with the same channels. A table lists the allowed pairs i and j and the cluster sizes N equals 1, 3, 4, 7, 9, 12 and 13', scale=0.97)


def fig_bars_ex1():
    W, H = 760, 360
    vals = [V.EX1[N] for N in (4, 7, 12)]
    s = bars(40, 40, 680, 230, vals, ['N = 4', 'N = 7', 'N = 12'], [BLUE, RED, GREEN], 36, fmt='{:.0f}')
    return svg(W, H, s + lab(380, 345, 'carriers per cell (124 shared)', 26, 'middle', GREY, 600), 'Bars of carriers per cell: 31 for N equals 4, 17 for N equals 7, 10 for N equals 12', scale=0.8)


def fig_interf():
    W, H = 1640, 520
    sv, pos = hexmap(20, 10, 1000, 500, R_, (2, 1), origin=(520, 262), dim=lambda q, r: coset(q, r, 2, 1) != coset(0, 0, 2, 1) or (q, r) == (0, 0))
    s = sv
    cx, cy = pos(0, 0)
    for (a, b) in tier1(2, 1):
        x, y = pos(a, b)
        if 20 < x < 1020 and 10 < y < 510:
            dx, dy = cx - x, cy - y; L = math.hypot(dx, dy)
            s += f'<line x1="{x+dx/L*60:.1f}" y1="{y+dy/L*60:.1f}" x2="{cx-dx/L*70:.1f}" y2="{cy-dy/L*70:.1f}" stroke="{RED}" stroke-width="5" stroke-dasharray="12 8"/>' + arrowhead(cx - dx / L * 66, cy - dy / L * 66, dx, dy, RED, 20)
    s += ring(pos, R_, 0, 0, NAVY, 8)
    s += lab(1330, 100, 'Co-channel interference', 32, 'middle', NAVY, 700)
    s += lab(1330, 170, 'The centre cell (outlined) hears', 28, 'middle', INK, 600) + lab(1330, 206, 'the six nearest cells that use', 28, 'middle', INK, 600) + lab(1330, 242, 'the same channels (red).', 28, 'middle', INK, 600)
    s += lab(1330, 320, 'Farther rings add a little more.', 28, 'middle', GREY, 600)
    s += lab(1330, 400, 'Move the cells apart:', 28, 'middle', RED, 700) + lab(1330, 436, 'less interference, fewer channels.', 28, 'middle', RED, 700)
    return svg(W, H, s, 'A hexagonal reuse map in which the centre cell is outlined and the six nearest cells with the same channel group are drawn in full colour with red dashed arrows pointing at the centre cell. All other cells are faded', scale=0.97)


def fig_sir_geom():
    W, H = 1640, 500
    R = 120
    x1, y1, x2, y2 = 330, 250, 330 + 4.583 * R * 1.0, 250       # D/R for N = 7 drawn to scale along a line
    s = f'<path d="{hex_path(x1, y1, R)}" fill="{tint(BLUE, 0.8)}" stroke="{BLUE}" stroke-width="4"/>'
    s += f'<path d="{hex_path(x2, y2, R)}" fill="{tint(RED, 0.8)}" stroke="{RED}" stroke-width="4"/>'
    s += tower(x1, y1 + 20, 1.5) + tower(x2, y2 + 20, 1.5, RED)
    s += lab(x1, y1 + 80, 'wanted base station', 24, 'middle', BLUE, 700) + lab(x2, y2 + 80, 'co-channel base station', 24, 'middle', RED, 700)
    mx = x1 + R * SQ3 / 2 * 1.0 + 2
    s += phone(mx, y1 - 40, 1.4) + lab(mx + 20, y1 - 62, 'phone at the cell edge', 24, 'start', INK, 700)
    s += f'<line x1="{x1}" y1="{y1-100}" x2="{mx}" y2="{y1-100}" stroke="{BLUE}" stroke-width="3"/>' + lab((x1 + mx) / 2, y1 - 110, 'R', 28, 'middle', BLUE, 700)
    s += f'<line x1="{x1}" y1="{y1+150}" x2="{x2}" y2="{y2+150}" stroke="{INK}" stroke-width="3"/>' + arrowhead(x2, y2 + 150, 1, 0, INK, 14) + arrowhead(x1, y1 + 150, -1, 0, INK, 14)
    s += lab((x1 + x2) / 2, y1 + 190, 'D = distance between the two base stations', 26, 'middle', INK, 700)
    s += lab(1010, 120, 'Wanted signal  ∝ R⁻ⁿ', 32, 'start', BLUE, 700) + lab(1010, 180, 'Interference  ∝ D⁻ⁿ  (each of six)', 32, 'start', RED, 700)
    return svg(W, H, s, 'Two hexagonal cells with base stations a distance D apart. A phone at the edge of the left cell is a distance about R from its own base station and about D from the co-channel base station. The wanted signal falls as R to the minus n, the interference as D to the minus n', scale=0.97)


def fig_sir_curves(mark=False, ns=(2, 3, 4), size=0.97, W=1200, H=560):
    p = Plot(110, 40, 1000, 430, (0, 21), (-5, 35), 'N', 'SIR (dB)', [(v, str(v)) for v in (1, 3, 4, 7, 9, 12, 13, 16, 19)], [(v, str(v)) for v in (0, 10, 20, 30)], grid=True, yaxis_at=0, xaxis_at=-5, tsize=22)
    cols = {2: GREEN, 3: BLUE, 4: RED}
    Ns = [1, 3, 4, 7, 9, 12, 13, 16, 19]
    for n in ns:
        p.path([(N, V.sir_db(N, n)) for N in Ns], color=cols[n], width=4)
        for N in Ns: p.dot(N, V.sir_db(N, n), cols[n], 5)
        p.text(19.4, V.sir_db(19, n), f'n = {n}', 26, 'start', cols[n], dy=8, weight=700)
    p.hline(18, RED, '10 7', 2.5); p.raw(f'<rect x="{p.X(0.15):.0f}" y="{p.Y(18)-36:.0f}" width="270" height="30" fill="#FFFFFF" fill-opacity="0.9"/>'); p.text(0.2, 18, '18 dB: analogue FM', 24, 'start', RED, dy=-14, weight=700)
    p.hline(9, GREY, '10 7', 2.5); p.raw(f'<rect x="{p.X(0.15):.0f}" y="{p.Y(9)+4:.0f}" width="250" height="30" fill="#FFFFFF" fill-opacity="0.9"/>'); p.text(0.2, 9, '9 dB: GSM (GMSK)', 24, 'start', GREY, dy=26, weight=700)
    if mark:
        for N, n in ((7, 4), (19, 3)):
            p.vline(N, NAVY, '6 5', 2.5, y0=-5, y1=V.sir_db(N, n)); p.dot(N, V.sir_db(N, n), NAVY, 10)
        p.text(7, -3, 'N = 7', 24, 'middle', NAVY, weight=700); p.text(19, -3, 'N = 19', 24, 'middle', NAVY, weight=700)
    return svg(W, H, p.svg(), 'Plot of signal to interference ratio in dB against cluster size N for path-loss exponents n equal 2, 3 and 4. All curves rise with N; the curve for n equals 4 rises fastest. Horizontal lines mark 18 dB and 9 dB', scale=size)


def fig_sir_bars():
    W, H = 760, 380
    vals = [V.EX2[N] for N in (3, 4, 7, 12)]
    s = bars(40, 30, 680, 250, vals, ['N = 3', 'N = 4', 'N = 7', 'N = 12'], [BLUE, BLUE, RED, GREEN], 28, ' dB', size=24, line=(18, '18 dB'))
    return svg(W, H, s, 'Bars of SIR in dB for n equals 4: 11.3 for N equals 3, 13.8 for N equals 4, 18.7 for N equals 7 and 23.3 for N equals 12, with a dashed line at 18 dB', scale=0.8)


def fig_sir_spread():
    W, H = 1640, 470
    p = Plot(120, 40, 1100, 340, (0, 40), (0, 1), 'SIR (dB)', '', [(v, str(v)) for v in (0, 10, 20, 30, 40)], [], tsize=24)
    mu, sg = V.EX2[7], 6.0
    f = lambda x: math.exp(-((x - mu) / sg) ** 2 / 2)
    p.area(lambda x: f(x) if x <= 18 else 0, 0, 18, color=RED, opacity=0.35)
    p.curve(f, 0, 40, color=BLUE, width=5)
    p.vline(mu, BLUE, '8 6', 3, y0=0, y1=1.05); p.text(mu + 0.5, 1.03, f'formula: {mu:.1f} dB', 26, 'start', BLUE, dy=-6, weight=700)
    p.vline(18, RED, '8 6', 3); p.text(18.6, 0.1, 'required 18 dB', 26, 'start', RED, weight=700)
    s = p.svg() + lab(1290, 150, 'A real cell is not', 28, 'start', INK, 600) + lab(1290, 186, 'one number. Shadowing', 28, 'start', INK, 600) + lab(1290, 222, 'and uneven geometry', 28, 'start', INK, 600) + lab(1290, 258, 'spread the SIR.', 28, 'start', INK, 600)
    s += lab(1290, 320, 'Red: calls below target.', 28, 'start', RED, 700) + lab(1290, 360, 'Schematic, not measured.', 24, 'start', GREY, 600)
    return svg(W, H, s, 'Schematic bell curve of the signal to interference ratio around the formula value of 18.7 dB. The part below the required 18 dB is shaded red, showing that a share of locations falls below target', scale=0.97)


def fig_demo_reuse():
    W, H = 1620, 580
    s = f'<rect x="4" y="4" width="{W-8}" height="{H-8}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    sv, pos = hexmap(30, 30, 760, 430, 48, (2, 1), origin=(410, 245), letters=True, size=24)
    s += sv + ring(pos, 48, 0, 0, NAVY, 6)
    s += lab(1200, 100, 'SIR for this cluster', 28, 'middle', INK, 700) + bars(900, 130, 600, 250, [V.sir_db(7, 4)], ['N = 7, n = 4'], [RED], 30, ' dB', line=(18, '18 dB'))
    s += slider(60, 520, 'cluster size N', 0.5) + slider(830, 520, 'path-loss exponent n', 0.75)
    return svg(W, H, s, 'Mock-up of the reuse demo: a coloured hexagonal map for the chosen cluster size, a bar showing the SIR against an 18 dB line, and two sliders for the cluster size and the path-loss exponent', scale=0.76)


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append('''<section class="slide cover" data-p="">
 <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">
  <div>
   <p class="cv-eb">EE 414 &nbsp;•&nbsp; Wireless Communications</p>
   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>
   <p class="cv-ch">CHAPTER 6</p>
   <p class="cv-t" style="margin-top:18px">Cellular Systems and<br>Next-Generation Networks</p>
  </div>
  <p class="bignum">6</p>
 </div>
 <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; frequency reuse, interference, handoff, trunking and Erlang B, capacity and coverage, LTE, 5G and 6G</p></div>
 <aside>Cover of the Chapter 6 deck.</aside>
</section>
''')
    toc = ['The cellular concept', 'Sectoring, cell splitting and handoff', 'Trunking and Erlang B', 'Capacity, coverage and the group project', 'Generations and LTE', '5G, 6G and beyond']
    items = ''.join(f'<p><b>{i+1}</b>{t}</p>' for i, t in enumerate(toc))
    out.append(slide('Contents', 'What this chapter covers', f'<div class="stage"><div class="toc">{items}</div>'
                     '<p class="ann" style="margin-top:30px">Weeks 12 to 14. One question: how can millions of phones share a <b>limited spectrum</b>, and how does the network <b>follow them</b> as they move? The answer uses Chapter 1 (path loss), Chapter 4 (OFDM) and Chapter 5 (multiple access).</p></div>',
                     aside='Sections of Chapter 6. Section 2 covers sectoring, splitting and handoff; the Chapter 6 outline lists seven topic blocks that are grouped into six sections.'))

    out.append(opener(1, EB1, 'Many small cells that reuse the same frequencies: how close can they be?'))

    body = stage(fig_one_vs_many(), 'One tower serves only as many calls as it has <b>channels</b>, and far phones need high power. Many <b>small cells reuse</b> the channels, so the same spectrum carries many more calls.')
    out.append(slide(EB1, 'Why many small cells?', body, aside='Learns: the cellular idea (Bell Labs, 1971): reuse instead of one big tower. Picture: 30 channels in the whole system; the right map reuses three channel groups, so each small cell has 10 channels. Goldsmith Ch 15.1; Rappaport Ch 3.1; Pitt Slides 4; Ottawa L12.'))

    body = stage(fig_reuse7(), 'Cells are drawn as <b>hexagons</b> because they tile the plane without gaps. Real cells are irregular, but the hexagon makes the counting easy. A <b>cluster</b> of N cells uses every channel once.')
    out.append(slide(EB1, 'Reuse the same frequencies, far apart', body, aside='Learns: frequency reuse and the cluster. Hexagons are a model only: real coverage follows terrain and antenna patterns (Rappaport Ch 3.2). Map generated by common.hexmap with (i, j) = (2, 1).'))

    body = ('<div class="stage">' + fig_cluster_ij()
            + '<div class="f" style="display:grid;grid-template-columns:auto 1fr;gap:40px;align-items:center;margin-top:4px">' + M('N = i^2 + ij + j^2', 46)
            + '<p class="ann" style="margin:0">Count <b>i</b> cells along one line, turn 60°, count <b>j</b> cells: you land on the nearest cell with the <b>same channels</b>. Only some N exist: 1, 3, 4, 7, 9, 12, 13, 16, 19, …</p></div></div>')
    out.append(slide(EB1, 'Cluster size N = i² + ij + j²', body, aside=f'Learns: the cluster-size formula (Week 12). Allowed N (values.ALLOWED): {V.ALLOWED[:10]}. (2, 1) gives 7, as drawn. Goldsmith Ch 15; Rappaport Ch 3.2, Eq. (3.3).', k=0.97))

    stmt = f'A system has {V.CARRIERS} carriers (the GSM 900 band of Chapter 5). The carriers are split among the cells of a cluster.'
    qs = [('a', 'How many carriers does one cell get for N = 4, 7 and 12?', True), ('b', 'Which N gives the most capacity?', True)]
    sol = (solhead()
           + f'<p class="ann f" style="margin-top:10px"><b>(a)</b> {V.CARRIERS} / N, rounded down: N = 4 gives <b>{V.EX1[4]}</b>, N = 7 gives <b>{V.EX1[7]}</b>, N = 12 gives <b>{V.EX1[12]}</b> carriers per cell.</p>'
           + '<div class="f" style="margin-top:6px">' + fig_bars_ex1() + '</div>'
           + '<p class="ann f" style="margin-top:6px"><b>(b)</b> The <b>smallest N</b>: each cell gets more carriers. But a small N puts co-channel cells closer, so interference grows. Next: how much.</p>')
    out.append(example(EB1, 'Channels per cell', 'Example 1', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.9))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 1. values.EX1: 124 carriers (Chapter 5, Example 5) divided by N and rounded down. Real planning also reserves carriers for control channels, and groups of different size are allowed in practice; the point is the trend.</aside>')

    body = stage(fig_interf(), '<b>Co-channel interference</b> comes from cells that use the same channels. If every cell raises its power, the wanted signal and the interference rise together: the <b>SIR does not change</b>.')
    out.append(slide(EB1, 'Co-channel interference', body, aside='Learns: co-channel interference and the first tier of six interferers (Rappaport Ch 3.5). Raising the transmit power of all cells does not change the ratio of wanted to interfering power.'))

    body = ('<div class="stage">' + fig_sir_geom()
            + '<div class="f" style="display:grid;grid-template-columns:auto auto 1fr;gap:40px;align-items:center;margin-top:0">' + M('\\dfrac{S}{I} \\approx \\dfrac{(D/R)^n}{6}', 46) + M('\\dfrac{D}{R} = \\sqrt{3N}', 46)
            + '<p class="ann" style="margin:0">The phone at the <b>cell edge</b> hears six equal interferers at distance D. A larger N gives a larger D/R.</p></div></div>')
    out.append(slide(EB1, 'The SIR approximation', body, aside='Learns: SIR approximation (Week 12). S/I = (D/R)^n / i0 with i0 = 6 first-tier co-channel cells, all taken at the same distance D from the phone at the cell edge; D/R = sqrt(3N) for hexagonal cells (values.reuse_ratio, sir). An estimate for the worst place in the cell, not an average. The exponent n is the path-loss exponent of Chapter 1. Rappaport Ch 3.5.', k=0.97))

    stmt = 'Hexagonal cells, path-loss exponent n = 4, six equal interferers. Find the SIR at the cell edge for N = 3, 4, 7 and 12. Work in dB.'
    qs = [('a', 'D/R for each N', True), ('b', 'SIR in dB', True), ('c', 'Which clusters reach 18 dB?', True)]
    sol = (solhead()
           + f'<p class="ann f" style="margin-top:8px"><b>(a)</b> D/R = √(3N): {V.reuse_ratio(3):.1f}, {V.reuse_ratio(4):.2f}, {V.reuse_ratio(7):.2f}, {V.reuse_ratio(12):.1f}.</p>'
           + f'<p class="ann f" style="margin-top:6px"><b>(b)</b> Example N = 7: (4.58)⁴ / 6 = 73.5, that is <b>{V.EX2[7]:.1f} dB</b>. The others are on the bars.</p>'
           + '<div class="f">' + fig_sir_bars() + '</div>'
           + '<p class="ann f" style="margin-top:6px"><b>(c)</b> Only N = 7 and N = 12 reach 18 dB.</p>')
    out.append(example(EB1, 'SIR for four cluster sizes', 'Example 2', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.88))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 2. values.EX2 = {{3: {V.EX2[3]:.2f}, 4: {V.EX2[4]:.2f}, 7: {V.EX2[7]:.2f}, 12: {V.EX2[12]:.2f}}} dB, asserted. N = 7, n = 4 gives 18.66 dB, the classic figure for an analogue system that needs about 18 dB (Rappaport Ch 3.5).</aside>')

    body = stage(fig_sir_curves(), 'A <b>larger N</b> or a <b>larger exponent n</b> raises the SIR. In this model a larger n gives a higher SIR, because the interference fades faster with distance (open country: n near 2).', 4)
    out.append(slide(EB1, 'SIR against cluster size', body, aside='Learns: how N and n move the SIR (values.sir_db). Dots are the allowed N. 18 dB: the figure usually quoted for analogue FM systems (AMPS); GSM tolerates about 9 dB for GMSK traffic channels (3GPP TS 45.005, planning value). Chapter 1: n from path-loss measurements.'))

    stmt = 'A system needs SIR ≥ 18 dB. Pick the smallest allowed cluster size for n = 4 (suburb) and for n = 3 (open area). Use the chart.'
    qs = [('a', 'N for n = 4', True), ('b', 'N for n = 3', True), ('c', 'What does that mean for channels per cell?', True)]
    sol = (solhead() + '<div class="f">' + fig_sir_curves(True, (3, 4), 0.72, 1200, 560) + '</div>'
           + f'<p class="ann f" style="margin-top:6px"><b>(a)</b> n = 4: N = <b>{V.EX3[4]}</b> ({V.sir_db(7, 4):.1f} dB). <b>(b)</b> n = 3: N = <b>{V.EX3[3]}</b> ({V.sir_db(19, 3):.1f} dB; N = 16 gives {V.sir_db(16, 3):.1f}, too low).</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(c)</b> Same band: with N = 19 each cell has only 7/19 of the channels it has with N = 7.</p>')
    out.append(example(EB1, 'Choose the cluster size', 'Example 3', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.9))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 3. values.EX3 = {V.EX3}: n = 4 gives N = 7 (18.66 dB), n = 3 gives N = 19 (18.55 dB; N = 16 gives {V.sir_db(16, 3):.2f}, N = 13 gives {V.sir_db(13, 3):.2f}). The exponent from Chapter 1 decides the capacity.</aside>')

    body = stage(fig_sir_spread(), 'The formula is an <b>estimate at the cell edge</b>. In a real cell, shadowing (Chapter 1) and uneven cell sizes spread the SIR, so planners add a <b>margin</b> or reach for a bigger N.')
    out.append(slide(EB1, 'The real SIR is not one number', body, aside='Learns: limits of the approximation. The bell is schematic (width 6 dB chosen for the picture, mean = formula value); it is not measured data. Rappaport Ch 3.5 notes that the worst case is lower than the approximation when real distances are used.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_demo_reuse()}</div><div>'
            + '<p class="lead" style="font-size:30px">Run <b>demos/ch6_reuse.py</b>.</p>'
            + li('Set n = 4 and move N. Which N first passes 18 dB?')
            + li('Set N = 7 and lower n. What happens to the SIR?')
            + li('Which N gives the most channels per cell?')
            + '</div></div></div>')
    out.append(slide(EB1, 'Reuse and SIR', body, st='Demo', aside='Demo slide. Answers: N = 7 first passes 18 dB at n = 4; lowering n lowers the SIR sharply (n = 3 needs N = 19); the smallest N gives the most channels per cell but the least SIR.'))

    out.append(summary_slide(EB1, EB1, [
        ('Reuse', '<p class="lead" style="font-size:32px">Many small cells reuse the same channels. A cluster of N cells uses each channel once.</p>'),
        ('Cluster size', M('N = i^2 + ij + j^2', 40) + '<p class="ann" style="margin-top:6px">N = 1, 3, 4, 7, 9, 12, 13, …</p>'),
        ('Interference', M('\\dfrac{S}{I} \\approx \\dfrac{(D/R)^n}{6}', 38) + '<p class="ann" style="margin-top:6px">D/R = √(3N). N = 7, n = 4: 18.7 dB.</p>'),
        ('Trade-off', '<p class="lead" style="font-size:32px">Small N: more channels per cell, less SIR. Large N: the opposite. The exponent n decides.</p>')],
        'thinking that more transmit power fixes interference. Every cell raises its power, so the SIR does not change.'))
    return out
