"""Chapter 6, Section 3: trunking and Erlang B (Week 13, first part)."""
from common import *

EB3 = 'Trunking and Erlang B'
CC = {5: '#6B7A8F', 10: GREEN, 15: '#2A9DA8', 20: BLUE, 25: '#7A4FB5', 28: RED, 30: '#E07B39', 35: '#8C5E3C', 40: GOLD}


# ---------------------------------------------------------------- figures
def fig_users():
    W, H = 1640, 480
    s = lab(30, 40, '100 users', 30, 'start', NAVY, 700)
    active = {7, 23, 38, 61}
    for k in range(100):
        x = 40 + (k % 20) * 44; y = 80 + (k // 20) * 44
        s += phone(x + 12, y + 14, 0.8, RED if k in active else '#C9CDDD')
    s += lab(1010, 40, '10 channels', 30, 'start', NAVY, 700)
    for k in range(10):
        x = 1010 + (k % 5) * 120; y = 70 + (k // 5) * 100
        busy = k < 4
        s += f'<rect x="{x}" y="{y}" width="106" height="80" fill="{tint(RED, 0.7) if busy else "#FFFFFF"}" stroke="{RED if busy else GREY}" stroke-width="3"/>' + lab(x + 53, y + 48, 'busy' if busy else 'free', 26, 'middle', RED if busy else GREY, 700)
    s += lab(30, 340, 'At a given moment only a few users talk (red). On average 100 × 0.04 = 4 channels are busy.', 28, 'start', INK, 600)
    s += lab(30, 392, 'A channel pool can serve more users than it has channels, but sometimes all channels are busy.', 28, 'start', INK, 600)
    s += lab(30, 444, 'Then a new call is blocked. How often? That is trunking theory.', 28, 'start', RED, 700)
    return svg(W, H, s, 'Left: a grid of one hundred phones, four of them red for active calls. Right: ten channel boxes, four busy and six free. Text: only a few users talk at any moment', scale=0.97)


def fig_erlang_line():
    W, H = 1640, 330
    s = lab(30, 36, 'One channel during one hour: 10 calls of 3 minutes', 28, 'start', NAVY, 700)
    x0, w = 90, 1400
    s += f'<rect x="{x0}" y="70" width="{w}" height="60" fill="#FFFFFF" stroke="{GREY}" stroke-width="2"/>'
    starts = [2, 8, 15, 21, 27, 34, 40, 46, 51, 56]
    for t in starts: s += f'<rect x="{x0+w*t/60:.1f}" y="70" width="{w*3/60:.1f}" height="60" fill="{BLUE}"/>'
    for t in (0, 15, 30, 45, 60): s += lab(x0 + w * t / 60, 168, f'{t} min', 24, 'middle', GREY, 600)
    s += lab(x0, 230, 'Busy 10 × 3 = 30 minutes of 60: ', 30, 'start', INK, 600) + lab(x0 + 540, 230, 'traffic = 0.5 Erlang', 30, 'start', RED, 700)
    s += lab(x0, 282, 'calls per hour × minutes per call ÷ 60 = 10 × 3 / 60 = 0.5 E', 28, 'start', GREY, 600)
    return svg(W, H, s, 'A timeline of one hour with ten blue blocks of three minutes each, thirty minutes busy of sixty, which is half an Erlang', scale=0.97)


def fig_gos():
    W, H = 1640, 400
    s = f'<rect x="560" y="110" width="360" height="150" fill="#FFFFFF" stroke="{NAVY}" stroke-width="4"/>' + lab(740, 170, f'C = {V.EX8["C"]} channels', 32, 'middle', NAVY, 700) + lab(740, 214, 'no waiting room', 26, 'middle', GREY, 600)
    s += wire(180, 185, 556, 185, BLUE) + lab(350, 150, 'offered', 28, 'middle', BLUE, 700) + lab(350, 235, f'A = {V.EX8["A"]:.0f} E', 30, 'middle', BLUE, 700)
    s += wire(924, 185, 1300, 185, GREEN) + lab(1110, 150, 'carried', 28, 'middle', GREEN, 700) + lab(1110, 235, f'{V.EX8["carried"]:.1f} E', 30, 'middle', GREEN, 700)
    s += wire(740, 262, 740, 360, RED) + lab(770, 330, f'blocked: B = {V.EX8["blk"]*100:.1f} %', 28, 'start', RED, 700)
    s += lab(1340, 160, 'Grade of service', 28, 'start', NAVY, 700) + lab(1340, 198, '= blocking probability B', 28, 'start', NAVY, 700) + lab(1340, 240, 'typical 1 % to 2 %', 28, 'start', INK, 600)
    return svg(W, H, s, 'Block diagram: offered traffic of 20 Erlangs enters a box of 28 channels with no queue; carried traffic of 19.6 Erlangs leaves; a share of 1.9 percent is blocked and cleared. The blocking probability is the grade of service', scale=0.97)


def fig_erlang(readoff=False, size=0.97, W=1500, H=620, Cs=(10, 15, 20, 25, 30, 35, 40), hi=None):
    ly = math.log10
    yt = [(ly(v), t) for v, t in ((0.001, '0.1 %'), (0.01, '1 %'), (0.1, '10 %'), (1.0, '100 %'))]
    p = Plot(120, 60, 1250, 490, (0, 45), (-3, 0), 'A (E)', 'blocking', [(v, str(v)) for v in range(0, 46, 5)], yt, grid=True, yaxis_at=0, xaxis_at=-3, tsize=22)
    for C in Cs:
        col = CC.get(C, BLUE)
        pts = [(a, ly(max(V.erlang_b(a, C), 1e-3))) for a in np.arange(0.5, 45.01, 0.5)]
        p.path(pts, color=col, width=3.5)
        a_end = next((a for a, y in pts if y >= -0.0001), None)
        xe = 0
        # label at the 1 % crossing
        a1 = V.traffic_for(C, 0.01)
        p.text(a1 - 0.2, -2, f'{C}', 24, 'end', col, dy=-8, weight=700)
    if hi:
        pts = [(a, ly(max(V.erlang_b(a, hi), 1e-3))) for a in np.arange(0.5, 45.01, 0.5)]
        p.path(pts, color=CC[hi], width=6)
    if readoff:
        A, B = V.EX8['A'], V.EX8['B']
        p.vline(A, NAVY, '8 6', 3, y0=-3, y1=ly(B)); p.hline(ly(B), NAVY, '8 6', 3, x0=0, x1=A); p.dot(A, ly(B), NAVY, 10)
        p.text(A + 0.6, -2.85, 'A = 20 E', 26, 'start', NAVY, weight=700); p.text(0.5, ly(B), '2 %', 26, 'start', NAVY, dy=-12, weight=700)
    s = p.svg() + lab(1370, 600, 'numbers on the curves = channels C', 24, 'end', GREY, 700)
    return svg(W, H, s, 'Erlang B chart: blocking probability on a logarithmic scale against offered traffic in Erlangs, with one curve for each channel count from 10 to 40. Curves with more channels are further to the right', scale=size)


def fig_eff():
    W, H = 1180, 500
    p = Plot(110, 30, 880, 380, (0, 105), (0, 1), 'channels C', '', [(v, str(v)) for v in (0, 20, 40, 60, 80, 100)], [(0.2, '0.2'), (0.4, '0.4'), (0.6, '0.6'), (0.8, '0.8'), (1, '1')], grid=True, tsize=22)
    p.path([(C, V.traffic_for(C, 0.01) * 0.99 / C) for C in range(1, 101)], color=BLUE, width=5)
    for C in (10, 30, 100):
        e = V.traffic_for(C, 0.01) * 0.99 / C
        p.dot(C, e, RED, 10); p.text(C + (4 if C < 100 else -3), e, f'{C} channels: {e:.2f}', 26, 'start' if C < 100 else 'end', RED, dy=40 if C < 100 else 44, weight=700)
    s = p.svg() + lab(110, 480, 'carried traffic per channel (E) at 1 % blocking', 26, 'start', GREY, 600)
    return svg(W, H, s, 'Plot of carried traffic per channel against the number of channels at one percent blocking: it rises from 0.27 for five channels to 0.44 for ten, 0.67 for thirty and 0.83 for one hundred', scale=0.97)


def fig_ex9():
    W, H = 760, 380
    s = bars(60, 30, 640, 250, [V.EX9['pool'], V.EX9['sec']], ['one pool of 30', '3 sectors of 10'], [BLUE, RED], 24, ' E', size=26)
    return svg(W, H, s + lab(380, 372, 'offered traffic at 1 % blocking', 24, 'middle', GREY, 600), 'Bars of traffic at one percent blocking: 20.3 Erlangs for one pool of thirty channels and 13.4 Erlangs for three sectors of ten channels each', scale=0.8)


def fig_demo_erlang():
    W, H = 1620, 580
    s = f'<rect x="4" y="4" width="{W-8}" height="{H-8}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    s += fig_erlang(False, 1.0, 1500, 620, (10, 20, 30)).replace('<svg ', '<svg x="20" y="0" ', 1).replace('width="1500"', 'width="1050"').replace('height="620"', 'height="430"')
    s += lab(1200, 120, 'Blocking for', 28, 'start', INK, 700) + lab(1200, 160, 'C = 20, A = 12 E:', 28, 'start', INK, 700) + lab(1200, 230, f'{V.erlang_b(12, 20)*100:.1f} %', 60, 'start', RED, 700)
    s += slider(60, 500, 'channels C', 0.4, 300) + slider(840, 500, 'offered traffic A', 0.35, 300)
    return svg(W, H, s, 'Mock-up of the Erlang B demo: the blocking curves, a readout of the blocking probability for the chosen channels and traffic, and two sliders', scale=0.76)


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append(opener(3, EB3, 'More users than channels, and still almost every call goes through. Why, and when does it fail?'))

    out.append(slide(EB3, 'Share the channels: trunking', stage(fig_users(), 'A cell has <b>far fewer channels than subscribers</b> because people rarely talk at once. Sharing the channels this way is <b>trunking</b>. The price is occasional <b>blocking</b>.'), aside='Learns: trunking. Picture: 100 users with 0.04 E each give 4 E on average (values.EX7 per-user traffic). Rappaport Ch 3.7; UBC lec15.'))

    body = ('<div class="stage">' + fig_erlang_line()
            + '<div class="f" style="display:grid;grid-template-columns:auto 1fr;gap:40px;align-items:center;margin-top:6px">' + M('A = \\lambda \\, H', 52)
            + '<p class="ann" style="margin:0"><b>λ</b> = call rate (calls per hour), <b>H</b> = mean holding time (hours). The unit of A is the <b>Erlang</b>: one Erlang keeps one channel busy all the time.</p></div></div>')
    out.append(slide(EB3, 'Traffic in Erlangs', body, aside='Learns: A = lambda x H (Week 13). 10 calls/h x 3 min = 0.5 E. Erlang is dimensionless. Rappaport Ch 3.7; UBC lec15 (Au = lambda H).'))

    stmt = f'In the busy hour each user makes {V.EX7["rate"]} calls per hour and a call lasts {V.EX7["hold_min"]:.0f} minutes. A district has {V.EX7["users"]} users.'
    qs = [('a', 'Traffic per user', True), ('b', 'Traffic of the district', True)]
    sol = (solhead()
           + f'<p class="ann f" style="margin-top:10px"><b>(a)</b> H = 2 min = 1/30 h. A<sub>u</sub> = λH = 1.2 × 2/60 = <b>{V.EX7["au"]:.2f} E</b>.</p>'
           + f'<p class="ann f" style="margin-top:6px"><b>(b)</b> {V.EX7["users"]} × {V.EX7["au"]:.2f} = <b>{V.EX7["A"]:.0f} E</b> offered: with enough channels, 20 would be busy on average.</p>'
           + '<p class="ann f" style="margin-top:10px">20 E is the <b>offered</b> traffic. The next question: how many channels give an acceptable blocking probability for it?</p>')
    out.append(example(EB3, 'Traffic of a district', 'Example 7', 'EXAMPLE', stmt, qs, sol, cols=560, k=1.0))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 7. values.EX7: 1.2 x (2/60) = 0.04 E; 500 x 0.04 = 20 E (asserted). The busy hour is the one-hour period with most traffic.</aside>')

    out.append(slide(EB3, 'Blocking and grade of service', stage(fig_gos(), 'If all channels are busy, a new call is <b>blocked and cleared</b>: the user hangs up and tries later. The share of blocked calls is the <b>grade of service</b> (GOS). Cellular systems aim for about 1 to 2 %.'), aside=f'Learns: blocked calls cleared, offered, carried and blocked traffic. Numbers are Example 8: A = 20 E, C = {V.EX8["C"]}, B = {V.EX8["blk"]*100:.2f} %, carried {V.EX8["carried"]:.2f} E (values.EX8). Rappaport Ch 3.7.'))

    body = stage(fig_erlang(), 'The <b>Erlang B chart</b>: pick the traffic on the bottom, go up to the blocking you accept, and read how many channels you need. It assumes many users, random (Poisson) call arrivals and blocked calls cleared.')
    out.append(slide(EB3, 'The Erlang B chart', body, aside='Learns: reading Erlang B (Week 13: read from chart or table; the formula is not shown). Curves computed in values.erlang_b (recursion, cross-checked against the textbook sum and against standard table entries: 10 channels 4.46 E, 20 channels 12.03 E, 30 channels 20.34 E at 1 %). Assumptions: infinite sources, Poisson arrivals, exponential holding times, blocked calls cleared. UBC lec15.'))

    stmt = f'A cell is offered {V.EX8["A"]:.0f} E. The operator accepts 2 % blocking. Use the chart and the table.'
    qs = [('a', 'How many channels are needed?', True), ('b', 'How much traffic is carried?', True)]
    sol = (solhead() + '<div class="f" style="margin-top:4px">' + fig_erlang(True, 0.62, 1500, 620, (20, 25, 28, 30, 35), 28) + '</div>'
           + f'<p class="ann f" style="margin-top:4px"><b>(a)</b> Offered traffic 20 E at 2 %: the point lies between the curves for 25 and 30. The table gives the exact blocking: 26 channels 3.7 %, 27 channels 2.7 %, <b>{V.EX8["C"]} channels {V.EX8["blk"]*100:.1f} %</b>. So <b>C = {V.EX8["C"]}</b>.</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(b)</b> Carried: 20 E offered minus the 1.9 % blocked = <b>{V.EX8["carried"]:.1f} E</b>.</p>')
    out.append(example(EB3, 'How many channels?', 'Example 8', 'EXAMPLE', stmt, qs, sol, cols=480, k=0.9))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 8. values.EX8: blocking for 20 E is {V.erlang_b(20,26)*100:.2f} % with 26 channels, {V.erlang_b(20,27)*100:.2f} % with 27, {V.EX8["blk"]*100:.2f} % with {V.EX8["C"]}, {V.erlang_b(20,29)*100:.2f} % with 29 (asserted). Carried = A (1 - B) = {V.EX8["carried"]:.2f} E.</aside>')

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1180px 1fr;gap:24px;align-items:center">' + f'<div>{fig_eff()}</div>'
            + '<div><p class="lead f" style="font-size:32px">At the <b>same blocking</b>, a big group of channels is used better than a small one.</p>'
            + f'<p class="ann f" style="margin-top:12px">10 channels: {V.EFF[10]:.2f} E each.<br>100 channels: {V.EFF[100]:.2f} E each.</p>'
            + '<p class="ann f" style="margin-top:12px">This is <b>trunking efficiency</b>. Splitting a pool into small ones wastes capacity.</p></div></div></div>')
    out.append(slide(EB3, 'Big groups are efficient', body, aside=f'Learns: trunking efficiency. Carried traffic per channel at 1 % blocking, carried = 0.99 x offered: {V.EFF} (values.EFF, offered 4.46 E, 20.34 E, 84.06 E for 10, 30, 100 channels).'))

    stmt = 'A cell has 30 channels. It is cut into three sectors of 10 channels each. Blocking must stay at 1 %.'
    qs = [('a', 'Traffic of the 30-channel pool', True), ('b', 'Traffic of three 10-channel sectors', True), ('c', 'How much is lost?', True)]
    sol = (solhead()
           + f'<p class="ann f" style="margin-top:8px"><b>(a)</b> Chart or table: 30 channels at 1 % take <b>{V.EX9["pool"]:.1f} E</b>. <b>(b)</b> 10 channels take 4.46 E, three sectors <b>{V.EX9["sec"]:.1f} E</b>.</p>'
           + '<div class="f">' + fig_ex9() + '</div>'
           + f'<p class="ann f" style="margin-top:4px"><b>(c)</b> Loss = 1 − 13.4/20.3 = <b>{V.EX9["loss"]*100:.0f} %</b>. Sectoring gives SIR but costs capacity.</p>')
    out.append(example(EB3, 'The price of sectors', 'Example 9', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.88))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 9. values.EX9: pool {V.EX9["pool"]:.2f} E, sectors {V.EX9["sec"]:.2f} E, loss {V.EX9["loss"]*100:.1f} % (asserted). Offered traffic at 1 % blocking. Table values: 4.46 E (10 channels) and 20.34 E (30 channels).</aside>')

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_demo_erlang()}</div><div>'
            + '<p class="lead" style="font-size:30px">Run <b>demos/ch6_erlang.py</b>.</p>'
            + li('Fix C = 20. At what traffic does blocking pass 1 %? 2 %?')
            + li('Double C and the traffic. What happens to blocking?')
            + li('Compare one pool of 30 with three of 10.')
            + '</div></div></div>')
    out.append(slide(EB3, 'Erlang B explorer', body, st='Demo', aside=f'Demo slide. Answers: C = 20 passes 1 % at {V.traffic_for(20,0.01):.1f} E and 2 % at {V.traffic_for(20,0.02):.1f} E; doubling both lowers blocking (bigger pools are more efficient); one pool of 30 beats three of 10.'))

    stmt = f'A sector has {V.PR["C"]} channels. Users make {V.PR["au"]} E each in the busy hour. The grade of service is 2 %. Use the chart.'
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1000px 1fr;gap:30px;align-items:center"><div>' + fig_erlang(False, 0.67, 1500, 620, (10, 15, 20, 25, 30)) + '</div><div>'
            + f'<p class="lead" style="font-size:30px">{stmt}</p>'
            + '<p class="ann" style="margin-top:14px"><b>(a)</b> How much traffic can be offered to the sector?</p><p class="ann"><b>(b)</b> How many users does one sector serve?</p><p class="ann"><b>(c)</b> How many in a three-sector cell?</p>'
            + '<p class="ann" style="margin-top:14px">Work in pairs, 6 minutes. Read the chart; interpolate between curves.</p></div></div></div>')
    out.append(slide(EB3, 'Size the sector', body, st='Practice', aside=f'Practice. Answer key (values.PR): (a) offered traffic for 16 channels at 2 % is {V.PR["A"]:.2f} E, read as about 9.8 E (between the 15-channel curve, {V.traffic_for(15,0.02):.1f} E, and the 20-channel curve, {V.traffic_for(20,0.02):.1f} E); (b) 9.83 / 0.03 = {int(V.PR["users"])} users; (c) about {3*int(V.PR["users"])} users per cell. Chart reading within about 0.5 E is fine.'))
    return out
