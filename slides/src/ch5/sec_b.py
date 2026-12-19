"""Chapter 5, Section 2: 'Frequency hopping' (Week 10, second part)."""
import math
from common import *

EB2 = 'Frequency hopping'
NSL, NCH = 8, 8


def hop_grid(x0, y0, cw, ch, users, jam=None, mark=(), show_axes=True, lab_size=20):
    """Time-frequency grid of NSL time slots by NCH channels; users: list of (pattern, colour, name)."""
    s = ''
    for c in range(NCH):
        for t in range(NSL):
            s += f'<rect x="{x0+t*cw}" y="{y0+(NCH-1-c)*ch}" width="{cw}" height="{ch}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    if jam is not None:
        s += f'<rect x="{x0}" y="{y0+(NCH-1-jam)*ch}" width="{cw*NSL}" height="{ch}" fill="{GREY}" fill-opacity="0.35" stroke="#D5D9E6" stroke-width="2"/>'
    for pat, col, name in users:
        pts = []
        for t, c in enumerate(pat):
            s += cell(x0 + t * cw, y0 + (NCH - 1 - c) * ch, cw, ch, col, '', 20, op=0.9)
            pts.append((x0 + t * cw + cw / 2, y0 + (NCH - 1 - c) * ch + ch / 2))
        d = 'M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts)
        s += f'<path d="{d}" fill="none" stroke="{col}" stroke-width="3" stroke-dasharray="3 7" stroke-opacity="0.9"/>'
    for t, c in mark:
        s += f'<rect x="{x0+t*cw+3}" y="{y0+(NCH-1-c)*ch+3}" width="{cw-6}" height="{ch-6}" fill="none" stroke="{INK}" stroke-width="5"/>'
        s += lab(x0 + t * cw + cw / 2, y0 + (NCH - 1 - c) * ch + ch / 2 + 11, '✕', 32, 'middle', '#FFFFFF', 700)
    if show_axes:
        s += axes_tf(x0 - 4, y0, cw * NSL + 6, ch * NCH + 4, 'time (hops)', 'channel')
    return s


def fig_hop():
    W, H = 1640, 620
    cw, ch = 104, 60
    x0, y0 = 150, 80
    s = hop_grid(x0, y0, cw, ch, [(V.HOP_A, BLUE, 'user')])
    for t in range(NSL):
        s += lab(x0 + t * cw + cw / 2, y0 + NCH * ch + 28, str(t + 1), 22, 'middle', GREY, 600)
    for c in range(NCH):
        s += lab(x0 - 16, y0 + (NCH - 1 - c) * ch + ch / 2 + 8, str(c + 1), 22, 'end', GREY, 600)
    # side panel
    s += lab(1090, 130, 'The pattern', 32, 'start', NAVY, 700)
    seq = ', '.join(str(c + 1) for c in V.HOP_A)
    s += lab(1090, 180, f'channels used: {seq}', 28, 'start', INK, 600)
    s += lab(1090, 250, 'Transmitter and receiver run', 28, 'start', INK, 600) + lab(1090, 286, 'the same pseudo-random list,', 28, 'start', INK, 600) + lab(1090, 322, 'in step.', 28, 'start', INK, 600)
    s += lab(1090, 390, 'Anyone else sees a carrier', 28, 'start', INK, 600) + lab(1090, 426, 'that appears for a moment', 28, 'start', INK, 600) + lab(1090, 462, 'on one channel and is gone.', 28, 'start', INK, 600)
    return svg(W, H, s, 'A time-frequency grid with eight hops in time and eight channels in frequency. One user occupies a different channel in every hop, following a pseudo-random order', scale=0.97)


def fig_slowfast():
    W, H = 1640, 520
    s = ''
    # slow: each hop carries 3 symbols; fast: each symbol is sent over 3 hops
    for k, (x0, name, col) in enumerate(((50, 'Slow hopping: several symbols per hop', BLUE), (860, 'Fast hopping: several hops per symbol', RED))):
        s += lab(x0 + 360, 36, name, 28, 'middle', col, 700)
        cw, chh = 120 if k == 0 else 40, 52
        base_y = 70
        for c in range(6):
            for t in range(6 if k == 0 else 18):
                s += f'<rect x="{x0+t*(120 if k==0 else 40)}" y="{base_y+(5-c)*chh}" width="{120 if k==0 else 40}" height="{chh}" fill="#FFFFFF" stroke="#E1E4EE" stroke-width="2"/>'
        pat = [1, 4, 0, 3, 5, 2] if k == 0 else [1, 4, 0, 3, 5, 2, 4, 1, 3, 0, 5, 2, 0, 3, 1, 5, 2, 4]
        if k == 0:
            for t, c in enumerate(pat):
                s += cell(x0 + t * 120, base_y + (5 - c) * chh, 120, chh, col, '', 20, op=0.9)
                for j in range(1, 3):
                    s += f'<line x1="{x0+t*120+j*40}" x2="{x0+t*120+j*40}" y1="{base_y+(5-c)*chh+8}" y2="{base_y+(5-c)*chh+chh-8}" stroke="#FFFFFF" stroke-width="3"/>'
            s += lab(x0 + 360, base_y + 6 * chh + 34, '3 symbols in one hop', 26, 'middle', col, 700)
        else:
            for t, c in enumerate(pat):
                s += cell(x0 + t * 40, base_y + (5 - c) * chh, 40, chh, col, '', 20, op=0.9)
            for q in range(7):
                x = x0 + q * 120
                s += f'<line x1="{x}" x2="{x}" y1="{base_y-6}" y2="{base_y+6*chh+10}" stroke="{INK}" stroke-width="2.5"/>'
            s += lab(x0 + 360, base_y + 6 * chh + 34, 'one symbol = 3 hops (lines mark symbols)', 26, 'middle', col, 700)
    s += lab(410, 450, 'Easy to build. Used by Bluetooth.', 26, 'middle', INK, 600) + lab(1220, 450, 'A jammer hurts only part of each symbol.', 26, 'middle', INK, 600) + lab(1220, 484, 'Needs very fast frequency switching.', 26, 'middle', INK, 600)
    return svg(W, H, s, 'Two time-frequency grids. Left: slow hopping, each hop carries three symbols. Right: fast hopping, each symbol is sent over three different channels', scale=0.97)


def fig_interf():
    W, H = 1640, 600
    cw, ch = 96, 56
    x0, y0 = 150, 80
    mark = [(t, V.HOP_A[t]) for t in V.COLL_AB] + [(t, V.HOP_A[t]) for t in V.JAM_HITS]
    s = hop_grid(x0, y0, cw, ch, [(V.HOP_B, RED, 'B'), (V.HOP_A, BLUE, 'A')], jam=V.JAM_CH, mark=mark)
    s += lab(x0 - 14, y0 + (NCH - 1 - V.JAM_CH) * ch + ch / 2 + 8, 'jammer', 22, 'end', GREY, 700)
    # legend
    lx = 1000
    for i, (col, t) in enumerate(((BLUE, 'network A'), (RED, 'network B'), (GREY, 'narrowband interferer'))):
        s += f'<rect x="{lx}" y="{80+i*52}" width="40" height="30" fill="{col}" fill-opacity="{0.9 if i<2 else 0.4}"/>' + lab(lx + 56, 104 + i * 52, t, 28, 'start', INK, 600)
    s += f'<rect x="{lx}" y="{80+3*52}" width="40" height="30" fill="{INK}"/>' + lab(lx + 56, 104 + 3 * 52, '✕ hop that is hit', 28, 'start', INK, 600)
    hits = len(V.COLL_AB) + len(V.JAM_HITS)
    s += lab(lx, 340, f'Network A is hit in {len(V.COLL_AB)+len(V.JAM_HITS)} of 8 hops', 30, 'start', NAVY, 700)
    s += lab(lx, 380, '(2 by B, 1 by the jammer, once each).', 26, 'start', INK, 600)
    s += lab(lx, 430, 'The other hops are clean, so only a few', 26, 'start', INK, 600) + lab(lx, 462, 'symbols are damaged and error coding', 26, 'start', INK, 600) + lab(lx, 494, 'can repair many of them.', 26, 'start', INK, 600)
    return svg(W, H, s, 'A time-frequency grid with two hopping networks in blue and red and a grey row for a narrowband interferer. Crosses mark the hops of network A that collide with network B or with the interferer', scale=0.97)


def fig_bt():
    W, H = 1640, 520
    x0, w = 60, 1520
    cwid = w / 79
    s = lab(x0, 36, 'Bluetooth: 79 channels of 1 MHz, 2402 to 2480 MHz', 28, 'start', NAVY, 700)
    for k in range(79):
        blocked = k in V.BLOCKED
        s += f'<rect x="{x0+k*cwid:.1f}" y="70" width="{cwid-2:.1f}" height="90" fill="{GREY if blocked else GREEN}" fill-opacity="{0.45 if blocked else 0.85}"/>'
    s += lab(x0, 190, '2402 MHz', 24, 'start', GREY, 600) + lab(x0 + w, 190, '2480 MHz', 24, 'end', GREY, 600)
    # Wi-Fi blocks
    for ch_, (a, b) in ((1, (0, 21)), (6, (24, 45)), (11, (50, 71))):
        xa, xb = x0 + a * cwid, x0 + (b + 1) * cwid
        on = ch_ != 6
        s += f'<rect x="{xa:.1f}" y="230" width="{xb-xa:.1f}" height="70" fill="{RED if on else GREY}" fill-opacity="{0.35 if on else 0.15}" stroke="{RED if on else GREY}" stroke-width="3" stroke-dasharray="{"" if on else "8 6"}"/>'
        s += lab((xa + xb) / 2, 273, f'Wi-Fi channel {ch_}' + ('' if on else ' (unused here)'), 26, 'middle', RED if on else GREY, 700)
    s += lab(x0, 350, 'Each Wi-Fi channel is 22 MHz wide: it covers about 22 Bluetooth channels.', 28, 'start', INK, 600)
    s += f'<rect x="{x0}" y="384" width="36" height="26" fill="{GREEN}"/>' + lab(x0 + 48, 406, f'channels still used ({V.USABLE})', 26, 'start', INK, 600)
    s += f'<rect x="{x0+500}" y="384" width="36" height="26" fill="{GREY}" fill-opacity="0.45"/>' + lab(x0 + 548, 406, f'skipped by adaptive hopping ({len(V.BLOCKED)})', 26, 'start', INK, 600)
    s += lab(x0, 462, 'Adaptive frequency hopping marks poor channels and leaves them out of the list. Bluetooth keeps at least 20.', 26, 'start', NAVY, 700)
    return svg(W, H, s, 'A strip of 79 Bluetooth channels. Wi-Fi channels 1 and 11 cover 22 channels each; those channels are shown grey, the 35 others green. Wi-Fi channel 6 is shown dashed as unused', scale=0.97)


def fig_vs():
    W, H = 1640, 250
    s = lab(20, 36, 'DSSS: all of the band, all of the time', 28, 'start', RED, 700) + lab(840, 36, 'FHSS: one narrow channel at a time, moving', 28, 'start', BLUE, 700)
    s += f'<rect x="20" y="70" width="760" height="130" fill="{RED}" fill-opacity="0.3" stroke="{RED}" stroke-width="3"/>' + lab(400, 150, 'low density, wide spectrum', 28, 'middle', RED, 700)
    for t in range(8):
        c = V.HOP_A[t]
        s += f'<rect x="{840+t*95}" y="{70+(7-c)*16}" width="95" height="16" fill="{BLUE}"/>'
    s += f'<rect x="840" y="70" width="760" height="128" fill="none" stroke="{GREY}" stroke-width="2"/>'
    return svg(W, H, s, 'Left: DSSS fills the whole band all the time at low density. Right: FHSS uses one narrow channel at a time and hops', scale=0.97)


def fig_demo_hop():
    return fig_demo_stub('Mock-up of the hopping demo: a time-frequency grid with two networks and a jammer, a collision counter, and sliders for the number of channels and the number of networks')


def fig_demo_stub(label):
    W, H = 1620, 580
    s = f'<rect x="4" y="4" width="{W-8}" height="{H-8}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    return svg(W, H, s, label, scale=0.76)


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append(opener(2, EB2, 'The other way to spread: keep the signal narrow, but keep moving it.'))

    body = ('<div class="stage">' + fig_hop()
            + '<p class="lead f" style="margin-top:8px">In <b>frequency-hopping spread spectrum (FHSS)</b> the carrier <b>jumps</b> between channels in a pseudo-random order. The band that the signal uses over time is wide, even though at any moment it is narrow.</p></div>')
    out.append(slide(EB2, 'A hopping pattern', body, aside=f'Learns: FHSS as a path on the time-frequency grid. Pattern {V.HOP_A} (0-based channel numbers; drawn 1-based) is an arbitrary pseudo-random permutation chosen for the figure (values.hop_pattern, seed 2). Goldsmith Ch 13.3. Plan visual: frequency-hopping pattern on a time-frequency grid.'))

    body = ('<div class="stage">' + fig_slowfast()
            + '<p class="ann f" style="margin-top:10px">Bluetooth and most civil systems hop slowly. Fast hopping is used where jamming is the main worry.</p></div>')
    out.append(slide(EB2, 'Slow and fast hopping', body, aside='Learns: slow hopping = more than one symbol per hop; fast hopping = more than one hop per symbol (Goldsmith Ch 13.3). Qualitative drawing with 3 symbols per hop and 3 hops per symbol.'))

    body = ('<div class="stage">' + fig_interf() + '<p class="ann f" style="margin-top:8px">The hopping advantage: interference that sits on one channel, or a second network that hops on its own list, hits only the hops where the two meet.</p></div>')
    out.append(slide(EB2, 'Hopping dodges interference', body, aside=f'Learns: hits are rare and spread out. Network A (values.HOP_A), network B (values.HOP_B, chosen to share hops 3 and 7), jammer on channel 4 (1-based) meets A in hop 5 (values.COLL_AB {V.COLL_AB}, JAM_HITS {V.JAM_HITS}, asserted). Two uncoordinated hoppers choosing channels independently and equally likely, with aligned hops, meet in about 1 hop in N: 1/79 = {V.p_coll(79)*100:.1f} % for 79 channels. Error-control coding can repair isolated hit hops up to its correction capability; it does not repair every error.'))

    body = ('<div class="stage">' + fig_bt()
            + f'<p class="lead f" style="margin-top:8px">Bluetooth (basic rate) hops over <b>79 channels</b>, up to <b>1600 times a second</b> (Bluetooth basic rate). With <b>adaptive hopping</b> it skips channels where Wi-Fi is busy.</p></div>')
    out.append(slide(EB2, 'Bluetooth hops', body, aside=f'Learns: a real FHSS system. Bluetooth BR/EDR: 79 channels of 1 MHz from 2402 to 2480 MHz, up to 1600 hops/s (625 us slots) while connected, adaptive frequency hopping needs at least {V.BT["afh_min"]} used channels (Bluetooth Core Specification, Baseband). Wi-Fi channels 1 and 11 drawn as 22 channels each (values.BLOCKED: {len(V.BLOCKED)} skipped, {V.USABLE} left); the exact count depends on the Wi-Fi mask.'))

    stmt = 'A Bluetooth link hops on 79 channels of 1 MHz at 1600 hops per second. A typical 802.11b/g Wi-Fi channel is about 22 MHz wide.'
    qs = [('a', 'How long is one time slot, the unit of hopping?', True), ('b', 'What share of the 79 channels does one Wi-Fi channel cover?', True), ('c', 'Two Wi-Fi networks (channels 1 and 11) are busy. How many channels are left?', True)]
    sol = (solhead()
           + f'<div class="f" style="margin-top:8px">{fig_bt_small()}</div>'
           + f'<p class="ann f" style="margin-top:6px"><b>(a)</b> 1 / 1600 = {V.BT["dwell"]*1e6:.0f} µs. A packet takes 1, 3 or 5 slots on one channel.</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(b)</b> 22 / 79 = {V.BT["wifi_share"]*100:.0f} %. A random hop lands on Wi-Fi about once in {1/V.BT["wifi_share"]:.1f} hops.</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(c)</b> 79 − 2 × 22 = {V.USABLE} channels, more than the minimum of 20.</p>'
           + f'<p class="ann f" style="margin-top:4px">The hopping band is 79 times as wide as one channel, which is 10 log₁₀ 79 = {V.BT["G_dB"]:.0f} dB; for a 1 Mbit/s link that is a processing gain of 79.</p>')
    out.append(example(EB2, 'Bluetooth next to Wi-Fi', 'Example 3', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.85))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 3. values.BT: dwell 1/1600 = 625 us; Wi-Fi share 22/79 = {V.BT["wifi_share"]*100:.1f} %; 79 - 44 = {V.USABLE} channels (values.USABLE, asserted >= 20); 10 log10 79 = {V.BT["G_dB"]:.1f} dB. 1600 hops/s is the maximum while a link is connected (Bluetooth Core Specification).</aside>')

    body = ('<div class="stage">' + fig_vs() + '<div style="margin-top:6px">' + table([
        ['Spreads by', 'a fast code (chips)', 'a list of carrier frequencies'],
        ['Signal at one moment', 'wide, low density', 'narrow, tall, but moving'],
        ['Needs', 'code timing to within a chip', 'hop timing to a fraction of a hop'],
        ['Interference', 'spread out, then filtered', 'hits a few hops only'],
        ['Typical use', 'GPS, 3G phones, 802.11b', 'Bluetooth, military radio']],
        ['', 'DSSS', 'FHSS'], [420, 560, 620], 32) + '</div></div>')
    out.append(slide(EB2, 'DSSS or FHSS?', body, aside='Learns: the main differences. Typical systems: GPS, IS-95, WCDMA and 802.11b use DSSS; Bluetooth and the original 802.11 FHSS PHY use FHSS (Goldsmith Ch 13).', k=0.95))

    out.append(summary_slide(EB2, EB2, [
        ('Hopping', '<p class="lead" style="font-size:32px">The carrier jumps between channels in a pseudo-random order that both ends know.</p>'),
        ('Slow or fast', '<p class="lead" style="font-size:32px">Slow: many symbols per hop. Fast: many hops per symbol.</p>'),
        ('Benefit', '<p class="lead" style="font-size:32px">A narrowband interferer or a second network hits only a few hops, so most of the signal gets through (coding repairs part of the rest).</p>'),
        ('Bluetooth', '<p class="lead" style="font-size:32px">79 channels of 1 MHz, up to 1600 hops/s, adaptive hopping around Wi-Fi.</p>')],
        'thinking that hopping makes interference disappear. A hop that is hit is still damaged; hopping spreads the damage so that coding can repair it.'))
    return out


def fig_bt_small():
    """Strip for Example 3 (channels 1 and 11 blocked)."""
    W, H = 900, 170
    x0, w = 20, 860
    cwid = w / 79
    s = ''
    for k in range(79):
        b = k in V.BLOCKED
        s += f'<rect x="{x0+k*cwid:.1f}" y="30" width="{cwid-1.5:.1f}" height="60" fill="{GREY if b else GREEN}" fill-opacity="{0.45 if b else 0.85}"/>'
    s += lab(x0, 120, '2402 MHz', 22, 'start', GREY, 600) + lab(x0 + w, 120, '2480 MHz', 22, 'end', GREY, 600)
    s += lab(x0 + 11 * cwid, 22, 'Wi-Fi 1', 22, 'middle', RED, 700) + lab(x0 + 61 * cwid, 22, 'Wi-Fi 11', 22, 'middle', RED, 700)
    s += lab(x0 + w / 2, 156, f'{V.USABLE} of 79 channels left (green)', 24, 'middle', INK, 700)
    return svg(W, H, s, 'Strip of 79 Bluetooth channels with the 44 channels covered by Wi-Fi channels 1 and 11 shown grey', scale=0.9)
