"""Chapter 5, Section 4: 'Multiple access schemes' (Week 11, second part)."""
import math
from common import *

EB4 = 'Multiple access schemes'


# ---------------------------------------------------------------- time-frequency panels (one per scheme)
def tf_panel(kind, x, y, w, h, sz=1.0, labels=True):
    """One time-frequency diagram of a multiple access scheme in a box (x, y, w, h)."""
    s = ''
    g = 12 * sz                                                       # guard width
    if kind == 'fdma':
        n = 4; bh = (h - g * (n - 1)) / n
        for k in range(n):
            yy = y + h - (k + 1) * bh - k * g
            s += cell(x, yy, w, bh, U[k], f'user {k+1}' if labels else '', int(26 * sz), op=0.9)
        if labels: s += lab(x + w + 16, y + h - bh - g / 2 - bh / 2 + 4, '', 20)
    elif kind == 'tdma':
        n = 4; bw = (w - g * (n - 1)) / n
        for k in range(n):
            s += cell(x + k * (bw + g), y, bw, h, U[k], f'user {k+1}' if labels else '', int(26 * sz), op=0.9)
    elif kind == 'cdma':
        n = 3; off = (44 if labels else 26) * sz
        for k in reversed(range(n)):
            s += f'<rect x="{x+k*off:.1f}" y="{y+(n-1-k)*off:.1f}" width="{w-(n-1)*off:.1f}" height="{h-(n-1)*off:.1f}" fill="{U[k]}" fill-opacity="0.55" stroke="#FFFFFF" stroke-width="3"/>'
            if labels: s += lab(x + k * off + 16, y + (n - 1 - k) * off + 34 * sz, f'user {k+1}, code {k+1}', int(24 * sz), 'start', '#FFFFFF' if k != 3 else INK, 700)
    elif kind == 'ofdma':
        nc, nt = 6, 8
        cw_, ch_ = w / nt, h / nc
        r = np.random.default_rng(7)
        own = r.integers(0, 4, (nc, nt))
        own = np.array([[(2 * (c // 2) + (t // 3)) % 4 for t in range(nt)] for c in range(nc)])
        for c in range(nc):
            for t in range(nt):
                s += cell(x + t * cw_, y + (nc - 1 - c) * ch_, cw_, ch_, U[own[c, t]], '', 20, op=0.9)
    elif kind == 'aloha':
        # one channel, frames at random times; overlaps in red
        fr = [(0.0, 'user 1'), (1.1, 'user 2'), (1.6, 'user 3'), (3.6, 'user 1'), (4.9, 'user 4'), (5.35, 'user 2')]
        T = 6.8; fw = w * 1.0 / T
        for i, (t0, nm) in enumerate(fr):
            lvl = i % 2
            col = U[int(nm.split()[1]) - 1]
            s += f'<rect x="{x+t0*fw:.1f}" y="{y+h*(0.08+0.42*lvl):.1f}" width="{fw:.1f}" height="{h*0.4:.1f}" fill="{col}" fill-opacity="0.85" stroke="#FFFFFF" stroke-width="3"/>'
            if labels: s += lab(x + t0 * fw + fw / 2, y + h * (0.08 + 0.42 * lvl) + h * 0.26, nm, int(22 * sz), 'middle', '#FFFFFF', 700)
        for a, b in ((1.1, 2.1), (1.6, 2.6), (4.9, 5.9), (5.35, 6.35)):
            pass
        for a, b in ((1.6, 2.1), (5.35, 5.9)):                        # overlapping stretches
            s += f'<rect x="{x+a*fw:.1f}" y="{y+h*0.04:.1f}" width="{(b-a)*fw:.1f}" height="{h*0.92:.1f}" fill="{INK}" fill-opacity="0.18" stroke="{INK}" stroke-width="3" stroke-dasharray="8 6"/>'
            if labels: s += lab(x + (a + b) / 2 * fw, y + h + 28, 'collision', int(24 * sz), 'middle', INK, 700)
    s += f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="{GREY}" stroke-width="1.5"/>' if kind in ('fdma', 'tdma', 'ofdma') else ''
    return s


def tf_frame(kind, W, H, x=140, y=80, w=980, h=380, notes=()):
    s = axes_tf(x - 6, y - 6, w + 10, h + 12, 'time', 'frequency' if kind != 'aloha' else 'one channel')
    s += tf_panel(kind, x, y, w, h)
    for i, t in enumerate(notes):
        s += lab(1210, 110 + i * 46, t, 28, 'start', INK, 600 if i else 700)
    return s


def note_col(x, y, lines, size=28, step=44):
    return ''.join(lab(x, y + i * step, t, size, 'start', INK if i else NAVY, 700 if i == 0 else 600) for i, t in enumerate(lines))


def fig_fdma():
    W, H = 1640, 560
    s = tf_frame('fdma', W, H) + note_col(1210, 90, ['Each user: its own band,', 'all the time.', '', 'Needs guard bands', 'between neighbours.', '', 'An idle user wastes', 'its whole band.'])
    return svg(W, H, s, 'Time-frequency diagram of FDMA: four users each occupy a horizontal band for the whole time, with small guard gaps between the bands', scale=0.97)


def fig_tdma():
    W, H = 1640, 560
    s = tf_frame('tdma', W, H) + note_col(1210, 90, ['Each user: the whole', 'band, but only in its', 'own time slot.', '', 'Needs guard times and', 'a shared clock.', '', 'Bursty: the radio is', 'off between slots.'])
    return svg(W, H, s, 'Time-frequency diagram of TDMA: four users take turns, each using the whole band in a vertical time slot, with small guard gaps between slots', scale=0.97)


def fig_cdma_grid():
    W, H = 1640, 560
    s = tf_frame('cdma', W, H, h=380) + note_col(1210, 90, ['Every user: the whole', 'band, all the time.', '', 'Told apart by the code', '(a third axis).', '', 'No guard bands, no slots,', 'but codes and power', 'control.'])
    return svg(W, H, s, 'Time-frequency diagram of CDMA: three users are drawn as stacked rectangles, all covering the whole band and the whole time, separated by their codes', scale=0.97)


def fig_ofdma():
    W, H = 1640, 560
    s = tf_frame('ofdma', W, H) + note_col(1210, 90, ['A user gets blocks of', 'subcarriers for some', 'OFDM symbols.', '', 'LTE: block = 12 × 15 kHz', '= 180 kHz (0.5 ms).', '', 'Blocks are reassigned', 'every millisecond (ideal case).'])
    return svg(W, H, s, 'Time-frequency grid of OFDMA: six subcarrier groups by eight symbols, divided into blocks of four colours, one colour per user', scale=0.97)


def fig_gsm():
    W, H = 1640, 600
    x0, y0, cw, ch = 140, 80, 120, 90
    s = ''
    r = np.random.default_rng(3)
    owner = [[(3 * c + t) % 4 + (0 if r.random() > 0.2 else 0) for t in range(8)] for c in range(4)]
    for c in range(4):
        for t in range(8):
            hl = (c == 1 and t == 2)
            s += cell(x0 + t * cw, y0 + (3 - c) * ch, cw, ch, U[owner[c][t]], 'you' if hl else '', 26, fill='#C8102E' if hl else tint(U[owner[c][t]], 0.55), op=1)
    s += axes_tf(x0 - 6, y0 - 6, 8 * cw + 10, 4 * ch + 12, 'time', 'frequency')
    s += lab(x0 + 4 * cw, y0 + 4 * ch + 100, f'one frame = 8 slots = {V.GSM["frame"]*1e3:.3f} ms', 28, 'middle', NAVY, 700)
    s += f'<line x1="{x0}" x2="{x0+8*cw}" y1="{y0+4*ch+62}" y2="{y0+4*ch+62}" stroke="{NAVY}" stroke-width="3"/>'
    s += f'<line x1="{x0+2*cw}" x2="{x0+3*cw}" y1="{y0+4*ch+36}" y2="{y0+4*ch+36}" stroke="{RED}" stroke-width="3"/>' + lab(x0 + 2.5 * cw, y0 + 4 * ch + 28, f'slot {V.GSM["slot"]*1e3:.3f} ms', 22, 'middle', RED, 700)
    s += f'<line x1="{x0+8*cw+30}" x2="{x0+8*cw+30}" y1="{y0+2*ch}" y2="{y0+3*ch}" stroke="{NAVY}" stroke-width="3"/>' + lab(x0 + 8 * cw + 44, y0 + 2.5 * ch + 8, '200 kHz', 26, 'start', NAVY, 700)
    s += note_col(1340, 90, ['One call =', 'one carrier,', 'one slot in', 'every frame.', '', 'FDMA between', 'carriers,', 'TDMA inside.'])
    return svg(W, H, s, 'GSM time-frequency grid: four carriers of 200 kilohertz by eight time slots in a frame of 4.615 milliseconds. One cell is highlighted as the slot of one call', scale=0.97)


def fig_overview():
    W, H = 1640, 520
    s = ''
    for i, (kind, name, sub) in enumerate((('fdma', 'FDMA', 'divide frequency'), ('tdma', 'TDMA', 'divide time'), ('cdma', 'CDMA', 'divide by code'), ('ofdma', 'OFDMA', 'divide subcarriers and time'))):
        x = 20 + i * 410
        s += lab(x + 175, 34, name, 34, 'middle', NAVY, 700) + lab(x + 175, 70, sub, 24, 'middle', INK, 600)
        s += tf_panel(kind, x, 100, 350, 300, 0.55, labels=False)
        s += f'<line x1="{x}" x2="{x+350}" y1="420" y2="420" stroke="{INK}" stroke-width="2"/>' + f'<line x1="{x}" x2="{x}" y1="420" y2="100" stroke="{INK}" stroke-width="2"/>'
    s += lab(20, 470, 'In every picture: time to the right, frequency up. The area is the whole resource that the users must share.', 26, 'start', INK, 600)
    return svg(W, H, s, 'Four small time-frequency diagrams: FDMA divides frequency, TDMA divides time, CDMA stacks users by code, OFDMA divides subcarriers and time', scale=0.97)


def fig_aloha_tl():
    W, H = 1640, 520
    x, y, w, h = 140, 80, 980, 300
    s = axes_tf(x - 6, y - 6, w + 10, h + 12, 'time', 'one channel')
    s += f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#FFFFFF" stroke="#E1E4EE" stroke-width="2"/>'
    s += tf_panel('aloha', x, y, w, h)
    s += note_col(1210, 110, ['Pure ALOHA:', 'send whenever you', 'have data.', '', 'If frames overlap,', 'both are lost.', '', 'Slotted ALOHA: start', 'only at slot edges.'])
    return svg(W, H, s, 'Frames of different users on one channel over time. Two pairs of frames overlap in time; the overlaps are marked as collisions', scale=0.97)


def fig_aloha_curve(readoff=False, size=1.0):
    W, H = 900, 560
    p = Plot(110, 30, 700, 400, (0, 3), (0, 0.45), xname='G', yname='S', xt=[(0, '0'), (0.5, '0.5'), (1, '1'), (2, '2'), (3, '3')], yt=[(0, '0'), (0.1, '0.1'), (0.2, '0.2'), (0.3, '0.3'), (0.4, '0.4')], grid=True)
    p.curve(V.aloha, 0, 3, color=RED, width=5)
    p.curve(V.saloha, 0, 3, color=BLUE, width=5)
    p.dot(0.5, V.ALOHA_PURE, RED, 10); p.dot(1.0, V.ALOHA_SLOT, BLUE, 10)
    p.hline(V.ALOHA_PURE, RED, '8 6', 2, 0, 0.5); p.vline(0.5, RED, '8 6', 2, 0, V.ALOHA_PURE)
    p.hline(V.ALOHA_SLOT, BLUE, '8 6', 2, 0, 1.0); p.vline(1.0, BLUE, '8 6', 2, 0, V.ALOHA_SLOT)
    p.text(0.5, V.ALOHA_PURE, f'pure: {V.ALOHA_PURE:.3f}', 26, 'start', RED, dx=14, dy=30, weight=700)
    p.text(1.0, V.ALOHA_SLOT, f'slotted: {V.ALOHA_SLOT:.3f}', 26, 'start', BLUE, dx=14, dy=-14, weight=700)
    s = p.svg() + lab(460, 500, 'G: frames offered per frame time.   S: frames delivered per frame time.', 24, 'middle', INK, 600)
    return svg(W, H, s, 'Throughput S against offered load G for pure ALOHA, peak 0.184 at G equal 0.5, and slotted ALOHA, peak 0.368 at G equal 1', scale=size)


def fig_csma():
    W, H = 1640, 420
    x0, w = 280, 1300
    s = ''
    rows = [('Station A', 90), ('Station B', 190), ('Station C', 290)]
    for nm, y in rows:
        s += lab(20, y + 10, nm, 28, 'start', INK, 700) + f'<line x1="{x0}" x2="{x0+w}" y1="{y+26}" y2="{y+26}" stroke="#D5D9E6" stroke-width="2"/>'
    # A sends 100..560, B and C wait, then back off and B sends
    def blk(x1, x2, y, col, t):
        return f'<rect x="{x0+x1}" y="{y-14}" width="{x2-x1}" height="40" fill="{col}"/>' + lab(x0 + (x1 + x2) / 2, y + 14, t, 24, 'middle', '#FFFFFF', 700)
    s += blk(100, 520, 90, BLUE, 'frame')
    s += blk(520, 600, 90, GREEN, 'ack') if False else ''
    s += f'<rect x="{x0+100}" y="{190-14}" width="420" height="40" fill="{GREY}" fill-opacity="0.35"/>' + lab(x0 + 310, 204, 'busy: wait', 24, 'middle', INK, 700)
    s += f'<rect x="{x0+100}" y="{290-14}" width="420" height="40" fill="{GREY}" fill-opacity="0.35"/>' + lab(x0 + 310, 304, 'busy: wait', 24, 'middle', INK, 700)
    s += f'<rect x="{x0+560}" y="{190-14}" width="90" height="40" fill="{GOLD}"/>' + lab(x0 + 605, 214 - 6, 'wait', 22, 'middle', INK, 700)
    s += f'<rect x="{x0+560}" y="{290-14}" width="90" height="40" fill="{GOLD}"/>' + lab(x0 + 605, 304, 'wait', 22, 'middle', INK, 700)
    s += blk(650, 1050, 190, RED, 'frame')
    s += f'<rect x="{x0+650}" y="{290-14}" width="400" height="40" fill="{GREY}" fill-opacity="0.35"/>' + lab(x0 + 850, 304, 'busy: counter frozen', 24, 'middle', INK, 700)
    s += f'<rect x="{x0+1050}" y="{290-14}" width="100" height="40" fill="{GOLD}"/>' + lab(x0 + 1100, 304, 'rest', 22, 'middle', INK, 700)
    s += f'<rect x="{x0+1150}" y="{290-14}" width="140" height="40" fill="{BLUE}"/>' + lab(x0 + 1220, 304, 'frame', 24, 'middle', '#FFFFFF', 700)
    s += lab(x0, 380, 'Listen first. If the channel is busy, wait. After it frees, wait a random time, then send.', 28, 'start', NAVY, 700)
    return svg(W, H, s, 'Timeline of three stations. Station A sends a frame; B and C sense the channel busy and wait; after it frees they wait random times; B has the shorter wait and sends, C freezes its wait and resumes when the channel is free', scale=0.97)


def fig_onepage():
    W, H = 1640, 560
    s = ''
    def bx(x, y, w, h, t1, t2, col=NAVY, fill='#FFFFFF'):
        r = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{col}" stroke-width="3"/>' + lab(x + w / 2, y + 42, t1, 30, 'middle', col, 700)
        for i, t in enumerate(t2.split('|')):
            r += lab(x + w / 2, y + 82 + i * 32, t, 25, 'middle', INK, 600)
        return r
    s += bx(20, 20, 400, 200, 'Spread spectrum', 'a code makes the signal wide|processing gain = B / R')
    s += bx(20, 330, 400, 200, 'Why use it', 'interference, multipath,|sharing, low density', GREEN)
    s += wire(420, 120, 520, 120) + wire(220, 220, 220, 330, GREEN)
    s += bx(520, 20, 380, 90, 'DSSS', 'chips: GPS, 3G, 802.11b', RED, '#FBE6E9') + bx(520, 130, 380, 90, 'FHSS', 'hops: Bluetooth', BLUE, '#EEF2FA')
    s += wire(900, 65, 1000, 140) + wire(900, 175, 1000, 175)
    s += bx(1000, 30, 620, 130, 'Multiple access', 'many users, one channel')
    for i, (t, c, col) in enumerate((('FDMA', 'frequency', U[0]), ('TDMA', 'time', U[1]), ('CDMA', 'code', U[2]), ('OFDMA', 'subcarriers', U[3]), ('Random', 'by contention', U[4]))):
        x = 520 + i * 222
        s += f'<rect x="{x}" y="330" width="206" height="170" fill="#FFFFFF" stroke="{col}" stroke-width="4"/><rect x="{x}" y="330" width="206" height="54" fill="{col}"/>' + lab(x + 103, 368, t, 28, 'middle', '#FFFFFF' if col != GOLD else INK, 700) + lab(x + 103, 436, 'shares', 24, 'middle', GREY, 600) + lab(x + 103, 468, c, 26, 'middle', INK, 700)
    s += wire(1310, 160, 1310, 326)
    return svg(W, H, s, 'Flow diagram. Spread spectrum, with DSSS and FHSS, has benefits of interference resistance, multipath resistance, sharing and low density. DSSS leads to CDMA. Multiple access has five schemes: FDMA shares frequency, TDMA time, CDMA code, OFDMA subcarriers, random access collisions', scale=0.97)


def fig_demo_stub(label):
    W, H = 1620, 580
    return svg(W, H, '', label, scale=0.76)


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append(opener(4, EB4, 'One radio channel, many users: who may speak, and when?'))

    body = ('<div class="stage">' + fig_overview()
            + '<p class="lead f" style="margin-top:8px">A channel has <b>frequency</b>, <b>time</b> and, with spreading, a <b>code</b>. A multiple access scheme says how users <b>share</b> them.</p></div>')
    out.append(slide(EB4, 'One channel, many users', body, aside='Learns: the common view of all schemes as a division of the time-frequency (and code) area. Plan visual: one time-frequency diagram per scheme. Goldsmith Ch 14.1.'))

    body = ('<div class="stage">' + fig_fdma()
            + '<p class="lead f" style="margin-top:6px"><b>FDMA</b> (frequency division): each user gets <b>its own frequency band</b> for the whole call. Radio and TV stations, analogue phones and the carriers of GSM work this way.</p></div>')
    out.append(slide(EB4, 'FDMA', body, aside='Learns: FDMA. Goldsmith Ch 14.2. Four users, drawn with guard gaps. Analogue AMPS used 30 kHz channels; GSM carriers are 200 kHz apart (values.GSM).'))

    body = ('<div class="stage">' + fig_tdma()
            + '<p class="lead f" style="margin-top:6px"><b>TDMA</b> (time division): users take turns in <b>time slots</b> that repeat in a frame. All users must agree on the clock, and each user sends in <b>bursts</b>.</p></div>')
    out.append(slide(EB4, 'TDMA', body, aside='Learns: TDMA. Goldsmith Ch 14.2. A user that sends bursts can use the idle slots to listen to other base stations, which helps handoff (Chapter 6).'))

    body = ('<div class="stage">' + fig_gsm()
            + '<p class="lead f" style="margin-top:6px"><b>GSM</b> uses <b>both</b>: carriers 200 kHz apart (FDMA) and eight slots on each carrier (TDMA).</p></div>')
    out.append(slide(EB4, 'GSM: FDMA and TDMA together', body, aside=f'Learns: a real hybrid. GSM carrier spacing 200 kHz, 8 slots, slot 15/26 ms = {V.GSM["slot"]*1e3:.4f} ms, frame {V.GSM["frame"]*1e3:.3f} ms, 270.833 kbit/s (3GPP TS 45.001, 45.002; values.GSM, asserted). Only four of the carriers are drawn.'))

    stmt = 'The primary GSM 900 uplink band is 890 to 915 MHz, 25 MHz wide. Carriers are 200 kHz apart and each has 8 time slots.'
    qs = [('a', 'How many carriers fit, and how many does the standard use?', True), ('b', 'How many traffic channels does that make?', True), ('c', 'What share of the frame is allocated to one call?', True)]
    sol = (solhead()
           + f'<p class="ann f" style="margin-top:10px"><b>(a)</b> 25 MHz / 200 kHz = {int(V.GSM["band"]/V.GSM["carrier"])}. The standard numbers 124 carriers (channels 1 to 124): the 125th place is the guard at the band edge.</p>'
           + f'<p class="ann f" style="margin-top:6px"><b>(b)</b> {V.GSM["nch"]} × {V.GSM["slots"]} = <b>{V.GSM["channels"]}</b> time-slot channels, before some are given to control signalling.</p>'
           + f'<p class="ann f" style="margin-top:6px"><b>(c)</b> One slot in eight: {100/V.GSM["slots"]:.1f} % of the frame is allocated, in bursts of {V.GSM["slot"]*1e3:.2f} ms every {V.GSM["frame"]*1e3:.2f} ms.</p>'
           + '<div class="f" style="margin-top:14px">' + table([['Carriers', f'{V.GSM["nch"]}'], ['Slots per carrier', f'{V.GSM["slots"]}'], ['Channels', f'{V.GSM["channels"]}']], ['GSM 900 uplink band', '25 MHz'], [380, 220], 30) + '</div>')
    out.append(example(EB4, 'Channels of a GSM band', 'Example 5', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.92))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 5. values.GSM: 25 MHz / 200 kHz = 125 places; P-GSM 900 uses ARFCN 1 to 124, that is 124 carriers (3GPP TS 45.005); 124 x 8 = {V.GSM["channels"]}. This counts carrier-slot pairs before control channels (the broadcast and control channels take slots on some carriers) and before frequency reuse (Chapter 6): the channels are shared among the cells of a cluster, so a single cell has far fewer. Allocated share 1/8 = 12.5 % of the frame; the actual transmit time is a little less because of guard periods and idle frames.</aside>')

    body = ('<div class="stage">' + fig_cdma_grid()
            + '<p class="lead f" style="margin-top:6px"><b>CDMA</b> does not cut the area at all. Every user covers <b>all of it</b>; the <b>code</b> is the third axis. Chapter 5 Section 3 showed how.</p></div>')
    out.append(slide(EB4, 'CDMA on the grid', body, aside='Learns: CDMA drawn on the same grid as FDMA and TDMA. Goldsmith Ch 14.2.3.'))

    body = ('<div class="stage">' + fig_ofdma()
            + '<p class="lead f" style="margin-top:6px"><b>OFDMA</b> is Chapter 4\'s resource grid shared among users: each gets <b>blocks of subcarriers</b> for some symbols. It combines FDMA and TDMA <b>inside one OFDM signal</b>. It is the downlink of LTE and 5G NR and is used in Wi-Fi 6.</p></div>')
    out.append(slide(EB4, 'OFDMA', body, aside=f'Learns: OFDMA. LTE resource block = 12 subcarriers x 15 kHz = {V.LTE["rb_bw"]/1e3:.0f} kHz (values.LTE; 3GPP TS 36.211), a block lasts one 0.5 ms slot and the scheduler assigns blocks every 1 ms subframe. The LTE uplink uses SC-FDMA, a variant with a lower peak-to-average power ratio. IEEE 802.11ax (Wi-Fi 6) adds OFDMA. The grid drawn is a schematic, six groups by eight symbols.'))

    body = ('<div class="stage">' + fig_aloha_tl()
            + '<p class="lead f" style="margin-top:6px"><b>Random access</b>: nobody schedules. Users send when they have data; <b>overlapping frames collide</b> and are lost. Good for rare, bursty traffic; poor when many users are active.</p></div>')
    out.append(slide(EB4, 'Random access: ALOHA', body, aside='Learns: ALOHA. Frames drawn on one channel with two overlaps (sec_d.tf_panel). Slotted ALOHA is the variant in which stations start only at slot boundaries. Goldsmith Ch 14.3.1 to 14.3.2. Used in practice for the first message of a phone to the network (the random access channel of LTE).'))

    stmt = 'Many stations share a 1 Mbit/s channel. Every frame is 1000 bits (1 ms). Frames arrive at random (Poisson traffic) and all have the same length.'
    qs = [('a', 'Read the best throughput of pure and slotted ALOHA from the curves.', True), ('b', 'What is that in bit/s?', True)]
    sol = (solhead() + '<div style="display:grid;grid-template-columns:700px 1fr;gap:20px;align-items:center"><div class="f">' + fig_aloha_curve(size=0.76) + '</div><div>'
           + f'<p class="ann f" style="margin-top:6px"><b>(a)</b> Pure: peak {V.ALOHA_PURE*100:.1f} % at G = 0.5. Slotted: peak {V.ALOHA_SLOT*100:.1f} % at G = 1.</p>'
           + f'<p class="ann f" style="margin-top:6px"><b>(b)</b> Pure: {V.EX6["pure"]/1e3:.0f} kbit/s, about {V.EX6["fps_pure"]:.0f} frames per second. Slotted: {V.EX6["slot"]/1e3:.0f} kbit/s.</p>'
           + '<p class="ann f" style="margin-top:6px">Slotted doubles the best throughput because a frame can only collide with others that start in the same slot, not in the neighbouring ones.</p></div></div>')
    out.append(example(EB4, 'How much does ALOHA carry?', 'Example 6', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.9))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 6. values.aloha and values.saloha: the curves are drawn from the two standard throughput formulas (in values.py); maxima 1/(2e) = {V.ALOHA_PURE:.4f} and 1/e = {V.ALOHA_SLOT:.4f} (asserted), valid for Poisson arrivals, equal frame lengths and no capture. Pure: {V.EX6["pure"]:.0f} bit/s = {V.EX6["fps_pure"]:.0f} frames/s. Students read the peaks from the curves.</aside>')

    body = ('<div class="stage">' + fig_csma()
            + '<p class="lead f" style="margin-top:6px"><b>CSMA/CA</b>, used by Wi-Fi, adds good manners to random access: <b>listen before talk</b> and a <b>random wait</b> so that two stations rarely start together.</p></div>')
    out.append(slide(EB4, 'Listen before talk: CSMA/CA', body, aside='Learns: carrier sense and random backoff (IEEE 802.11 DCF). The timeline is a schematic; real timings (slot time, DIFS, acknowledgement) depend on the PHY. Goldsmith Ch 14.3.3.'))

    rows = [[f'<b>{n}</b>', '', '', '', ''] for n in ('FDMA', 'TDMA', 'CDMA', 'OFDMA', 'Random access')]
    body = ('<div class="stage"><p class="lead" style="font-size:32px">Fill in the table for each scheme. Then choose a scheme for each case below. Work in pairs, 8 minutes.</p>'
            + f'<div style="margin-top:12px">{table(rows, ["Scheme", "Shares", "Main advantage", "Main limit", "Used in"], [260, 260, 420, 420, 280], 30)}</div>'
            + '<p class="ann" style="margin-top:12px"><b>Cases.</b> (1) A sensor sends 20 bytes once an hour. (2) Thousands of voice calls in one cell. (3) Eight radio stations in one city. (4) A stadium where users stream video.</p></div>')
    out.append(slide(EB4, 'Fill in the table', body, st='Practice', aside='Practice. Answer key: see the next slide for the table. Cases: (1) random access (ALOHA or the random access channel), bursty and rare; (2) TDMA or CDMA (GSM, IS-95, WCDMA) or today OFDMA (LTE VoLTE) with a scheduler; (3) FDMA, one frequency per station; (4) OFDMA with a scheduler (LTE, 5G NR, Wi-Fi 6), because rates differ and the grid can be assigned in small pieces.'))

    rows = [['<b>FDMA</b>', 'frequency', 'simple, continuous, no timing', 'guard bands; idle band wasted', 'radio, TV, GSM carriers'],
            ['<b>TDMA</b>', 'time', 'several slots give higher rates; idle slots for scanning', 'needs a shared clock and guard times', 'GSM'],
            ['<b>CDMA</b>', 'code', 'soft capacity, reuse of all bands, soft handoff', 'power control; users disturb each other', 'IS-95, WCDMA, GPS'],
            ['<b>OFDMA</b>', 'subcarriers and time', 'flexible rates; no interference inside the cell if orthogonal', 'strict synchronisation; high peak power', 'LTE, 5G NR, Wi-Fi 6'],
            ['<b>Random access</b>', 'a shared channel, by contention', 'simple, no prior allocation; good for bursty data', 'collisions; low throughput under load', 'Wi-Fi, first message to a cell']]
    body = ('<div class="stage">' + table(rows, ['Scheme', 'Shares', 'Main advantage', 'Main limit', 'Used in'], [260, 260, 420, 420, 280], 28)
            + '<p class="ann f" style="margin-top:14px">Modern systems mix schemes: LTE and NR use OFDMA with a scheduler, TDD or FDD, and random access for the first message.</p></div>')
    out.append(slide(EB4, 'Advantages and limits', body, aside='Learns: the comparison. Answer key of the practice slide. Goldsmith Ch 14; the entries are standard textbook points. TDMA lets the phone measure neighbouring cells in idle slots (GSM handoff).', k=0.95))

    out.append(summary_slide(EB4, EB4, [
        ('FDMA and TDMA', '<p class="lead" style="font-size:32px">Split frequency or time. GSM uses both: 200 kHz carriers with 8 slots each.</p>'),
        ('CDMA', '<p class="lead" style="font-size:32px">Everyone uses everything; codes separate users. Soft capacity, but needs power control.</p>'),
        ('OFDMA', '<p class="lead" style="font-size:32px">Users get blocks of subcarriers and symbols. Used in LTE, 5G NR and Wi-Fi 6.</p>'),
        ('Random access', '<p class="lead" style="font-size:32px">No scheduling. Pure ALOHA carries at most 18 %, slotted 37 %. CSMA/CA listens first.</p>')],
        'thinking that one scheme is best. Each fits a kind of traffic: steady calls, bursts, or many users with different rates.'))

    out.append(slide('Chapter 5', 'Chapter 5 in one page', '<div class="stage">' + fig_onepage()
                     + '<p class="ann f" style="margin-top:14px">Chapter 6 puts these users in cells: it reuses frequencies from cell to cell and measures the interference between them.</p></div>',
                     cls='dark', aside='Chapter summary: spread spectrum (DSSS and FHSS), processing gain, CDMA, and the five multiple access schemes.'))
    return out
