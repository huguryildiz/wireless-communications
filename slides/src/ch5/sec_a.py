"""Chapter 5, Section 1: cover, contents and 'Spread spectrum and DSSS' (Week 10, first part)."""
import math
from common import *

EB1 = 'Spread spectrum and DSSS'
BITS = [1, -1, 1]
CHIPS = [int(c) for c in V.BARKER11]


def lobe(f, w):
    """Smooth spectrum shape of half-width w (unit area is not needed, only the shape)."""
    return math.exp(-(f / w) ** 2 * 2.2)


# ---------------------------------------------------------------- figures
def fig_spread():
    """Spectrum before and after spreading: same area, wide and low."""
    W, H = 1640, 520
    N = 8
    s = ''
    for k, (x0, name, wd, ht, col) in enumerate(((60, 'Data signal', 40, 330, BLUE), (880, 'After spreading', 40 * N, 330 / N, RED))):
        base = 420
        s += f'<line x1="{x0}" x2="{x0+720}" y1="{base}" y2="{base}" stroke="{INK}" stroke-width="2.5"/>' + arrowhead(x0 + 728, base, 1, 0)
        s += f'<line x1="{x0}" x2="{x0}" y1="{base}" y2="40" stroke="{INK}" stroke-width="2.5"/>' + arrowhead(x0, 30, 0, -1)
        pts = [(x0 + 360 + dx, base - ht * lobe(dx, wd)) for dx in range(-340, 341, 4)]
        d = 'M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts)
        s += f'<path d="{d} L{x0+700} {base} L{x0+20} {base} Z" fill="{col}" fill-opacity="0.28" stroke="{col}" stroke-width="4"/>'
        s += lab(x0 + 360, 470, 'frequency', 26, 'middle', GREY, 600) + lab(x0 + 22, 28, 'power density', 26, 'start', GREY, 600)
        s += lab(x0 + 360, 500, name, 30, 'middle', col, 700)
    s += lab(820, 230, '→', 70, 'middle', GREY, 700)
    # bandwidth brackets
    b1 = 100 * 1.0
    s += f'<line x1="{60+360-45}" x2="{60+360+45}" y1="438" y2="438" stroke="{BLUE}" stroke-width="4"/>' + lab(60 + 360 + 130, 130, 'narrow band', 26, 'start', BLUE, 700)
    s += lab(880 + 360, 330, f'{N} times wider,', 26, 'middle', RED, 700) + lab(880 + 360, 360, f'{N} times lower', 26, 'middle', RED, 700)
    return svg(W, H, s, 'Two spectra. Left: a narrow, tall spectrum of the data signal. Right: after spreading, a spectrum eight times wider and eight times lower with the same area, so the same total power', scale=0.97)


def fig_why():
    W, H = 1640, 470
    cards = [('Interference', 'A jammer or a narrowband', 'user hurts only a small', 'part of the wide signal', RED),
             ('Multipath', 'Echoes more than one chip', 'late are mostly rejected,', 'or combined by a RAKE', GREEN),
             ('Sharing', 'In CDMA many users share', 'a band at the same time,', 'told apart by their codes', BLUE),
             ('Low power density', 'The signal sits below', 'the noise: hard to spot,', 'little harm to others (GPS)', GOLD)]
    s = ''
    for i, (t, a, b, c, col) in enumerate(cards):
        x = 10 + i * 408
        s += f'<rect x="{x}" y="20" width="388" height="400" fill="#FFFFFF" stroke="{col}" stroke-width="4"/><rect x="{x}" y="20" width="388" height="78" fill="{col}"/>'
        s += lab(x + 194, 72, t, 32, 'middle', '#FFFFFF' if col != GOLD else INK, 700)
        for j, tt in enumerate((a, b, c)):
            s += lab(x + 194, 380 - 80 + j * 34 + 6, tt, 26, 'middle', INK, 600)
        # small icon: spectrum with a spike (interference), echo bars, stacked bands, flat low band
        cx, base = x + 194, 250
        if i == 0:
            s += f'<rect x="{cx-110}" y="{base-70}" width="220" height="60" fill="{BLUE}" fill-opacity="0.3"/><rect x="{cx-100}" y="{base-170}" width="14" height="160" fill="{RED}"/>'
        elif i == 1:
            for k, (dx, hh) in enumerate(((0, 100), (50, 60), (120, 36))):
                s += f'<rect x="{cx-110+dx}" y="{base-10-hh}" width="14" height="{hh}" fill="{GREEN}"/>'
            s += f'<line x1="{cx-120}" x2="{cx+120}" y1="{base-10}" y2="{base-10}" stroke="{INK}" stroke-width="2"/>'
        elif i == 2:
            for k, col2 in enumerate(U[:3]):
                s += f'<rect x="{cx-110}" y="{base-40-k*34}" width="220" height="28" fill="{col2}" fill-opacity="0.75"/>'
        else:
            s += f'<rect x="{cx-110}" y="{base-26}" width="220" height="16" fill="{GOLD}"/><line x1="{cx-120}" x2="{cx+120}" y1="{base-40}" y2="{base-40}" stroke="{GREY}" stroke-width="3" stroke-dasharray="8 6"/>' + lab(cx + 118, base - 48, 'noise', 22, 'end', GREY, 600)
    return svg(W, H, s, 'Four cards: interference resistance, multipath resistance, sharing the band by codes, and low power density', scale=0.97)


def fig_dsss_time():
    """Data bits times a chip code give the transmitted chip stream."""
    W, H = 1640, 560
    x0, w = 360, 1240
    nch = len(CHIPS)
    data = [b for b in BITS for _ in range(nch)]
    code = CHIPS * len(BITS)
    prod = [d * c for d, c in zip(data, code)]
    rows = [(110, 'Data (3 bits)', data, BLUE), (270, 'Code (11 chips per bit)', code, GREY), (430, 'Transmitted = data × code', prod, RED)]
    s = ''
    for yc, name, v, col in rows:
        s += lab(20, yc - 4, name, 27, 'start', col if col != GREY else INK, 700) + zero_line(x0, yc, w)
        s += wave_path(x0, yc, w, 80, v, col, 4)
    for k in range(len(BITS) + 1):
        x = x0 + w * k / len(BITS)
        s += f'<line x1="{x:.1f}" x2="{x:.1f}" y1="40" y2="500" stroke="#D5D9E6" stroke-width="2" stroke-dasharray="6 6"/>'
    s += lab(x0 + w / 6, 536, 'one bit = one code period', 26, 'middle', GREY, 600)
    s += lab(x0 + w * 5 / 6, 536, 'here 11 chips: chip rate = 11 × bit rate', 26, 'middle', GREY, 600)
    return svg(W, H, s, 'Three waveforms over three bit periods. Top: the data bits plus, minus, plus. Middle: an eleven-chip code repeated in every bit period. Bottom: the product, a fast sequence of chips whose signs follow the data', scale=0.97)


def _rx_sums(shift=0):
    data = [b for b in BITS for _ in CHIPS]
    code = CHIPS * len(BITS)
    rx = [d * c for d, c in zip(data, code)]
    loc = [code[(i - shift) % len(code)] for i in range(len(code))]
    n = len(CHIPS)
    sums = []
    for b in range(len(BITS)):
        acc, row = 0, [0]
        for i in range(n):
            acc += rx[b * n + i] * loc[b * n + i]; row.append(acc)
        sums.append(row)
    return rx, sums


def fig_despread():
    """Received chips times the same code; running sum per bit with the right and a shifted code."""
    W, H = 1640, 560
    x0, w = 360, 1240
    n = len(CHIPS)
    rx, good = _rx_sums(0)
    _, bad = _rx_sums(2)
    code = CHIPS * len(BITS)
    prod = [r * c for r, c in zip(rx, code)]
    s = ''
    rows = [(80, 'Received chips', rx, RED), (200, 'Same code', code, GREY), (320, 'Product = data again', prod, BLUE)]
    for yc, name, v, col in rows:
        s += lab(20, yc + 8, name, 27, 'start', INK, 700) + zero_line(x0, yc, w) + wave_path(x0, yc, w, 62, v, col, 4)
    yc, amp = 470, 70
    s += lab(20, yc - 40, 'Running sum', 27, 'start', INK, 700) + lab(20, yc - 10, 'per bit', 27, 'start', INK, 700) + zero_line(x0, yc, w)
    for lst, col, nm in ((good, BLUE, 'right code'), (bad, RED, 'code 2 chips late')):
        d = ''
        for b, row in enumerate(lst):
            for i, v in enumerate(row):
                x = x0 + w * (b * n + i) / (n * len(BITS)); y = yc - v / 11 * amp
                d += f'{"M" if (b == 0 and i == 0) or i == 0 else "L"}{x:.1f} {y:.1f}'
        s += f'<path d="{d}" fill="none" stroke="{col}" stroke-width="4.5"/>'
    s += lab(x0 + w + 10, yc - 70 + 8, '', 20)
    s += f'<rect x="{x0+w-300}" y="400" width="300" height="34" fill="#FFFFFF"/>'
    s += lab(x0 + w - 8, 426, 'right code: ±11', 24, 'end', BLUE, 700) + lab(x0 + 20, 546, 'code 2 chips late: ends at ±1, not ±11', 24, 'start', RED, 700)
    for k in range(len(BITS) + 1):
        x = x0 + w * k / len(BITS)
        s += f'<line x1="{x:.1f}" x2="{x:.1f}" y1="30" y2="530" stroke="#D5D9E6" stroke-width="2" stroke-dasharray="6 6"/>'
    return svg(W, H, s, 'Despreading. Rows: received chips, the same code, their product which equals the data again, and the running sum over each bit. With the right code the sum climbs to plus or minus eleven; with the code two chips late it ends at plus or minus one', scale=0.97)


def fig_jam():
    W, H = 1640, 520
    s = ''
    panels = [('Received', 'jammer tall and narrow,|signal wide and low'), ('After despreading', 'signal collapses,|jammer spreads out'), ('After the data filter', 'little of the jammer|gets through')]
    for k, (name, sub) in enumerate(panels):
        x0 = 20 + k * 550; base = 390
        s += f'<line x1="{x0}" x2="{x0+500}" y1="{base}" y2="{base}" stroke="{INK}" stroke-width="2.5"/>' + lab(x0 + 250, 30, name, 30, 'middle', NAVY, 700)
        for j, t in enumerate(sub.split('|')):
            s += lab(x0 + 250, 440 + j * 30, t, 25, 'middle', INK, 600)
        wide, narrow = 220, 24
        if k == 0:
            sig = [(x0 + 250 + d, base - 50 * lobe(d, wide * 0.9)) for d in range(-240, 241, 4)]
            jam = [(x0 + 330 + d, base - 300 * lobe(d, narrow)) for d in range(-60, 61, 2)]
        elif k == 1:
            sig = [(x0 + 250 + d, base - 300 * lobe(d, narrow * 1.3)) for d in range(-120, 121, 2)]
            jam = [(x0 + 250 + d, base - 26 * lobe(d, wide * 0.95)) for d in range(-240, 241, 4)]
        else:
            sig = [(x0 + 250 + d, base - 300 * lobe(d, narrow * 1.3)) for d in range(-120, 121, 2)]
            jam = [(x0 + 250 + d, base - 26 * lobe(d, wide * 0.95)) for d in range(-33, 34, 3)]
        for pts, col in ((jam, RED), (sig, BLUE)):
            d = 'M' + ' L'.join(f'{a:.1f} {b:.1f}' for a, b in pts)
            s += f'<path d="{d} L{pts[-1][0]:.1f} {base} L{pts[0][0]:.1f} {base} Z" fill="{col}" fill-opacity="0.3" stroke="{col}" stroke-width="3.5"/>'
        if k == 2:
            s += f'<rect x="{x0+250-36}" y="{base-330}" width="72" height="{330}" fill="none" stroke="{GREY}" stroke-width="2.5" stroke-dasharray="7 6"/>' + lab(x0 + 250, base - 340, 'filter', 22, 'middle', GREY, 600)
    s += lab(545, 220, '→', 60, 'middle', GREY, 700) + lab(1095, 220, '→', 60, 'middle', GREY, 700)
    s += lab(20, 500, '', 20)
    return svg(W, H, s, 'Three spectra. First: a wide low signal in blue and a tall narrow jammer in red. Second: after despreading the signal is narrow and tall and the jammer is wide and low. Third: a narrow filter keeps the signal and passes only a sliver of the jammer', scale=0.97)


def fig_gp():
    W, H = 1060, 330
    s = lab(10, 40, 'Data rate R', 28, 'start', BLUE, 700) + f'<rect x="10" y="56" width="{1040/ 8:.0f}" height="46" fill="{BLUE}"/>'
    s += lab(10, 170, 'Spread bandwidth B', 28, 'start', RED, 700) + f'<rect x="10" y="186" width="1040" height="46" fill="{RED}"/>'
    s += f'<line x1="140" x2="1050" y1="276" y2="276" stroke="{INK}" stroke-width="3"/>' + arrowhead(1050, 276, 1, 0) + arrowhead(140, 276, -1, 0)
    s += lab(600, 316, 'how many times wider the signal became = processing gain', 27, 'middle', INK, 700)
    return svg(W, H, s, 'Two bars. A short bar for the data rate and a long bar for the spread bandwidth. The ratio of the long bar to the short bar is the processing gain', scale=1.0)


def fig_gp_bars():
    """Processing gain of four systems in dB, horizontal bars."""
    W, H = 760, 400
    s = ''
    mx = 60
    for i, (k, d) in enumerate(V.SYS.items()):
        y = 20 + i * 92
        s += lab(10, y + 30, k, 28, 'start', INK, 700)
        s += f'<rect x="210" y="{y}" width="{d["dB"]/mx*520:.1f}" height="44" fill="{U[i]}"/>' + lab(210 + d['dB'] / mx * 520 + 12, y + 32, f'{d["dB"]:.1f} dB', 28, 'start', INK, 700)
    s += lab(210, 392, 'processing gain in dB', 24, 'start', GREY, 600)
    return svg(W, H, s, 'Bar chart of processing gain in dB: GPS C/A 43.1, WCDMA 25.0, IS-95 21.1 and 802.11b 10.4', scale=1.0)


def fig_ladder():
    """Example 2: the GPS signal against the noise before and after despreading, in dB above the noise."""
    W, H = 1100, 560
    base = 330; sc = 6.6                                # pixels per dB; noise level is the zero line
    s = ''
    for k, (x0, name, lvl) in enumerate(((60, 'Before despreading', V.GPS_SNR_PRE), (600, 'After despreading', V.GPS_SNR_POST))):
        s += lab(x0 + 200, 40, name, 30, 'middle', NAVY, 700)
        s += f'<rect x="{x0}" y="{base-5}" width="400" height="10" fill="{GREY}"/>' + lab(x0 + 410, base + 10, 'noise', 26, 'start', GREY, 700)
        yb = base - lvl * sc
        s += f'<rect x="{x0+120}" y="{min(base, yb)}" width="160" height="{abs(yb-base):.1f}" fill="{BLUE if lvl>0 else RED}" fill-opacity="0.5"/>'
        s += f'<line x1="{x0+100}" x2="{x0+300}" y1="{yb:.1f}" y2="{yb:.1f}" stroke="{BLUE if lvl>0 else RED}" stroke-width="7"/>'
        s += lab(x0 + 200, yb + (40 if lvl < 0 else -16), f'signal {lvl:+.1f} dB'.replace('-', '−'), 28, 'middle', BLUE if lvl > 0 else RED, 700)
    s += lab(550, 200, f'+{V.SYS["GPS C/A"]["dB"]:.1f} dB', 34, 'middle', GREEN, 700) + lab(550, 240, 'processing gain', 24, 'middle', GREEN, 700) + lab(550, 175, '→', 50, 'middle', GREEN, 700)
    return svg(W, H, s, 'Signal level relative to the noise. Before despreading the signal is 14.6 dB below the noise. After despreading it is 28.5 dB above, a change equal to the 43.1 dB processing gain', scale=0.97)


def fig_multipath():
    W, H = 1640, 520
    chip = V.chip_res(3.84e6) / 3e8 * 1e6                # chip time in µs (0.26)
    paths = [(0.0, 1.0, 'path 1'), (2 * chip, 0.6, 'path 2'), (5 * chip, 0.35, 'path 3')]
    x0, w, base = 90, 760, 400
    X = lambda t: x0 + t / 1.6 * w
    s = f'<line x1="{x0}" x2="{x0+w+20}" y1="{base}" y2="{base}" stroke="{INK}" stroke-width="2.5"/>' + arrowhead(x0 + w + 28, base, 1, 0)
    s += lab(x0 + w, base + 40, 'delay (µs)', 26, 'end', GREY, 600) + lab(x0, 36, 'power', 26, 'start', GREY, 600)
    for k in range(7):
        s += f'<line x1="{X(k*chip):.1f}" x2="{X(k*chip):.1f}" y1="{base}" y2="{base+10}" stroke="{GREY}" stroke-width="2"/>'
    s += f'<rect x="{X(0)-4:.1f}" y="{base+54}" width="{X(chip)-X(0):.1f}" height="16" fill="{GOLD}"/>' + lab(X(chip) + 12, base + 70, f'one chip = {chip:.2f} µs', 24, 'start', INK, 700)
    for t, p, nm in paths:
        s += f'<rect x="{X(t)-9:.1f}" y="{base-p*300:.1f}" width="18" height="{p*300:.1f}" fill="{GREEN}"/>' + lab(X(t), base - p * 300 - 14, nm, 24, 'middle', GREEN, 700)
    # RAKE: three fingers and a combiner
    bx = 880
    for i, (t, p, nm) in enumerate(paths):
        y = 60 + i * 120
        s += f'<rect x="{bx}" y="{y}" width="250" height="84" fill="#FFFFFF" stroke="{NAVY}" stroke-width="3"/>' + lab(bx + 125, y + 36, f'finger {i+1}', 28, 'middle', NAVY, 700) + lab(bx + 125, y + 68, f'delay {t:.2f} µs', 24, 'middle', INK, 600)
        s += wire(bx + 250, y + 42, bx + 330, 242 if i != 1 else 242) if False else f'<line x1="{bx+250}" x2="{bx+330}" y1="{y+42}" y2="242" stroke="{INK}" stroke-width="2.5"/>'
    s += f'<rect x="{bx+330}" y="190" width="180" height="104" fill="{NAVY}"/>' + lab(bx + 420, 232, 'add', 30, 'middle', '#FFFFFF', 700) + lab(bx + 420, 268, 'in phase', 26, 'middle', '#FFFFFF', 600)
    s += wire(bx + 510, 242, bx + 570, 242)
    s += lab(bx + 580, 236, 'one', 26, 'start', INK, 700) + lab(bx + 580, 266, 'stronger', 26, 'start', INK, 700) + lab(bx + 580, 296, 'signal', 26, 'start', INK, 700)
    return svg(W, H, s, 'Left: a power delay profile with three paths, delays 0, two chips and five chips, and the length of one chip. Right: a RAKE receiver with three fingers, one per path, whose outputs are added', scale=0.97)


def fig_lfsr():
    W, H = 1640, 520
    s = ''
    # shift register of 5 boxes, feedback from stages 3 and 5 through an XOR
    x0, y0, bw = 60, 120, 100
    for i in range(5):
        x = x0 + i * (bw + 36)
        s += f'<rect x="{x}" y="{y0}" width="{bw}" height="{bw}" fill="#FFFFFF" stroke="{NAVY}" stroke-width="3"/>' + lab(x + bw / 2, y0 + 62, str(i + 1), 34, 'middle', NAVY, 700)
        if i < 4: s += wire(x + bw, y0 + 50, x + bw + 36, y0 + 50)
    xe = x0 + 5 * (bw + 36) - 36 + bw
    s += wire(x0 + 4 * (bw + 36) + bw, y0 + 50, x0 + 4 * (bw + 36) + bw + 60, y0 + 50)
    s += lab(x0 + 4 * (bw + 36) + bw + 66, y0 + 40, 'out', 28, 'start', INK, 700)
    # feedback path
    s += f'<path d="M{x0+4*(bw+36)+bw+30} {y0+50} V{y0+190} H{x0-30} V{y0+50} H{x0}" fill="none" stroke="{RED}" stroke-width="3"/>' + arrowhead(x0, y0 + 50, 1, 0, RED)
    cx = x0 + 2 * (bw + 36) + bw / 2
    s += f'<line x1="{cx}" x2="{cx}" y1="{y0+bw}" y2="{y0+190}" stroke="{RED}" stroke-width="3"/><circle cx="{cx}" cy="{y0+190}" r="26" fill="#FFFFFF" stroke="{RED}" stroke-width="3"/>' + lab(cx, y0 + 202, '⊕', 36, 'middle', RED, 700)
    s += lab(x0 + 2.2 * (bw + 36), y0 + 250, 'XOR of stages 3 and 5 feeds stage 1', 26, 'middle', RED, 700)
    s += lab(x0, 70, '5-stage shift register', 28, 'start', NAVY, 700) + lab(x0, 400, 'This sequence repeats every 31 chips', 28, 'start', INK, 700)
    s += lab(x0, 440, 'Chips (as ±1): ' + ' '.join('+' if v > 0 else '−' for v in V.MSEQ[:20]) + ' …', 26, 'start', GREY, 600)
    # autocorrelation
    p = Plot(1000, 80, 600, 330, (-15, 15), (-4, 33), xname='shift', yname='match', xt=[(-15, '−15'), (0, '0'), (15, '15')], yt=[(0, '0'), (31, '31')], xaxis_at=0)
    for sh in range(-15, 16):
        v = V.MS_AC[sh % 31]
        p.stem(sh, v, color=GREEN if sh == 0 else BLUE, r=5, width=3)
    p.text(15, -1, '−1 at every other shift', 24, 'end', BLUE, dy=-30, weight=700)
    s += p.svg() + lab(1300, 470, 'Match of the code with a shifted copy of itself', 26, 'middle', INK, 600)
    return svg(W, H, s, 'Left: a five-stage shift register whose feedback is the exclusive or of stages three and five, producing a 31-chip sequence. Right: the match between the sequence and a shifted copy of itself, 31 at zero shift and minus one at every other shift', scale=0.97)


def fig_demo_dsss():
    W, H = 1620, 580
    s = f'<rect x="4" y="4" width="{W-8}" height="{H-8}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    for i, (name, col) in enumerate((('Spectrum at the receiver', RED), ('Spectrum after despreading', BLUE))):
        x0 = 60 + i * 790; base = 380
        s += lab(x0 + 330, 50, name, 28, 'middle', col, 700) + f'<line x1="{x0}" x2="{x0+700}" y1="{base}" y2="{base}" stroke="{INK}" stroke-width="2.5"/>'
        if i == 0:
            s += f'<path d="M{x0+20} {base} L{x0+680} {base} L{x0+680} {base-40} L{x0+20} {base-40} Z" fill="{BLUE}" fill-opacity="0.3"/><rect x="{x0+420}" y="{base-300}" width="26" height="300" fill="{RED}"/>'
        else:
            s += f'<rect x="{x0+320}" y="{base-300}" width="60" height="300" fill="{BLUE}" fill-opacity="0.5"/><path d="M{x0+20} {base} L{x0+680} {base} L{x0+680} {base-20} L{x0+20} {base-20} Z" fill="{RED}" fill-opacity="0.3"/>'
    for i, (t, v) in enumerate((('spreading factor', 0.45), ('jammer power', 0.6))):
        xx = 120 + i * 700
        s += lab(xx, 520, t, 26, 'start', INK, 600) + f'<rect x="{xx+250}" y="506" width="360" height="10" rx="5" fill="#D5D9E6"/><circle cx="{xx+250+360*v:.0f}" cy="511" r="15" fill="{NAVY}"/>'
    s += lab(W / 2, 470, 'errors counted over 400 bits: 0', 28, 'middle', GREEN, 700)
    return svg(W, H, s, 'Mock-up of the DSSS demo: two spectra, before and after despreading, a jammer spike, a counter of bit errors and two sliders for the spreading factor and the jammer power', scale=0.76)


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append('''<section class="slide cover" data-p="">
 <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">
  <div>
   <p class="cv-eb">EE 414 &nbsp;•&nbsp; Wireless Communications</p>
   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>
   <p class="cv-ch">CHAPTER 5</p>
   <p class="cv-t" style="margin-top:18px">Spread Spectrum<br>and Multiple Access</p>
  </div>
  <p class="bignum">5</p>
 </div>
 <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; direct-sequence and frequency-hopping spread spectrum, processing gain, CDMA, FDMA, TDMA, OFDMA, random access</p></div>
 <aside>Cover of the Chapter 5 deck.</aside>
</section>
''')
    toc = ['Spread spectrum and DSSS', 'Frequency hopping', 'Code division multiple access (CDMA)', 'Multiple access schemes']
    items = ''.join(f'<p><b>{i+1}</b>{t}</p>' for i, t in enumerate(toc))
    out.append(slide('Contents', 'What this chapter covers', f'<div class="stage"><div class="toc">{items}</div>'
                     '<p class="ann" style="margin-top:30px">Weeks 10 and 11. Two questions. First: why would a radio send a signal over <b>much more bandwidth</b> than it needs? Second: how do <b>many users share</b> one radio channel? Chapter 4 ended with OFDM; here it comes back as OFDMA.</p></div>',
                     aside='Sections of Chapter 5.'))

    out.append(opener(1, EB1, 'A signal is made wider on purpose. Here is why, and what it buys.'))

    body = ('<div class="stage">' + fig_spread()
            + '<p class="lead f" style="margin-top:12px">Spreading uses <b>much more bandwidth</b> than the data needs. The total power stays the same, so the power in every hertz falls: the signal can sit <b>below the noise</b>.</p></div>')
    out.append(slide(EB1, 'Spreading widens the signal', body, aside='Learns: spread spectrum trades bandwidth for robustness; the area under the spectrum (power) is unchanged, so the density falls by the spreading factor. Drawn with a factor of 8 for readability. Textbook: Goldsmith Ch 13.1.'))

    body = ('<div class="stage">' + fig_why()
            + '<p class="ann f" style="margin-top:12px">Military systems first used spreading for the first and last reasons. Civil systems (GPS, 3G phones, 802.11b Wi-Fi) use different combinations of these benefits.</p></div>')
    out.append(slide(EB1, 'Why spread?', body, aside='Learns: the four motives of spread spectrum: resistance to narrowband interference and to multipath, code-based sharing, low power density. Qualitative slide, Goldsmith Ch 13.1.'))

    body = ('<div class="stage">' + fig_dsss_time()
            + '<p class="lead f" style="margin-top:10px">In <b>direct-sequence spread spectrum (DSSS)</b> every data bit is multiplied by a fast code. Each code symbol is a <b>chip</b>. Here 11 chips replace one bit, so the chip rate is 11 times the bit rate.</p></div>')
    out.append(slide(EB1, 'DSSS: multiply by a fast code', body, aside=f'Learns: spreading as a multiplication by the chip code. The code is the 11-chip Barker sequence {CHIPS} of IEEE 802.11 Clause 15, used by the 1 and 2 Mbit/s modes (values.BARKER11; autocorrelation peak 11, sidelobes at most 1 in magnitude, asserted).'))

    body = ('<div class="stage">' + fig_despread()
            + '<p class="lead f" style="margin-top:8px">The receiver multiplies by <b>the same code</b>. The code cancels itself and the bits come back. Adding the chips over one bit gives a big value (±11). A code that is only <b>two chips late</b> gives almost nothing, so the signal looks like noise to anyone without the right code.</p></div>')
    out.append(slide(EB1, 'Despreading: multiply again', body, aside='Learns: despreading (correlation). A +/-1 chip multiplied by itself gives 1, so the product returns the data; the sum over 11 chips is +/-11. The code delayed by two chips gives sums that never exceed 2 in size and end at +/-1 (a delay of a whole code period would match again, but the receiver tracks the code timing) (sec_a._rx_sums, same data and code as the previous slide).'))

    body = ('<div class="stage">' + fig_jam()
            + '<p class="lead f" style="margin-top:10px">Despreading squeezes the wanted signal back into its narrow band. The same step <b>spreads a narrowband jammer</b> out. A narrow filter then removes most of it.</p></div>')
    out.append(slide(EB1, 'What despreading does to interference', body, aside='Learns: why spread spectrum rejects narrowband interference. Qualitative sketch of the spectra; the jammer power falls by about the spreading factor after the data filter (Goldsmith Ch 13.1).'))

    G = V.SYS
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1060px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_gp()}</div><div>'
            + '<div class="f">' + M('G_p = \\dfrac{B_{ss}}{R_b}', 56) + '</div>'
            + '<p class="ann f" style="margin-top:14px">$B_{ss}$: spread bandwidth. $R_b$: data rate. In dB: $G_p$ in dB = 10 log₁₀ of the ratio.</p>'
            + '</div></div>'
            + '<p class="lead f" style="margin-top:18px">The <b>processing gain</b> tells how much better the receiver does against interference after despreading. The price is bandwidth: <b>the gain is what you pay for in hertz</b>.</p></div>')
    out.append(slide(EB1, 'Processing gain', body, aside='Learns: processing gain = spread bandwidth / data rate (Week 10 formula of the course plan). In practice the chip rate is used for the spread bandwidth (the null-to-null width of a rectangular-chip DSSS spectrum is twice the chip rate; the ratio is used as a rule of thumb, Goldsmith Ch 13.2). The gain is added to the signal-to-interference ratio in dB, for narrowband interference, ideal despreading and correct code timing.'))

    # Example 1
    rows = []
    for k, d in G.items():
        rows.append([k, f'{d["chip"]/1e6:.4g} Mchip/s', f'{d["data"]/1e3:.4g} kbit/s' if d['data'] >= 1000 else f'{d["data"]:.0f} bit/s', f'{d["G"]:.0f}' if d['G'] >= 100 else f'{d["G"]:.0f}', f'{d["dB"]:.1f} dB'])
    stmt = 'Four systems spread their data. The table gives the chip rate and the data rate of each. We take the chip rate as the spread bandwidth.'
    qs = [('a', 'Divide chip rate by data rate for each system.', True), ('b', 'Write the gain in dB. Which system has the most?', True)]
    sol = (solhead()
           + f'<div class="f" style="margin-top:12px">{table(rows, ["System", "Chip rate", "Data rate", "Gain", "In dB"], [190, 250, 230, 120, 140], 28)}</div>'
           + f'<div class="f" style="margin-top:10px">{fig_gp_bars()}</div>'
           + '<p class="ann f" style="margin-top:4px">GPS has the most gain because each data bit lasts 20 ms (20 repeats of a 1023-chip code). Gains are taken against the information rate, not against the physical spreading factor.</p>')
    out.append(example(EB1, 'Processing gain of four systems', 'Example 1', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.78))
    out[-1] = out[-1].replace('<aside>Example.</aside>', '<aside>Example 1. values.SYS: GPS C/A 1.023 Mchip/s, 50 bit/s, 20460 = 43.1 dB (IS-GPS-200: 1023-chip code, 1 ms period, 20 periods per bit); IS-95 1.2288 Mchip/s, 9.6 kbit/s full-rate voice, 128 = 21.1 dB; WCDMA 3.84 Mchip/s, 12.2 kbit/s AMR voice, 314.75 = 25.0 dB (relative to the 12.2 kbit/s information rate, which is not the same as the physical spreading factor); 802.11b 11 Mchip/s, 1 Mbit/s, 11 = 10.4 dB (Barker code is used for the 1 and 2 Mbit/s rates). All asserted in values.py.</aside>')

    # Example 2
    stmt = 'A GPS receiver gets about −158.5 dBW (−128.5 dBm) from a satellite. Take thermal noise at −174 dBm/Hz (290 K), an ideal receiver and a noise bandwidth equal to the chip rate, 1.023 MHz.'
    qs = [('a', 'Find the noise power and the signal-to-noise ratio before despreading.', True), ('b', 'Add the processing gain. What is the ratio after despreading?', True)]
    sol = (solhead()
           + f'<div class="f" style="margin-top:8px">{fig_ladder()}</div>'
           + f'<p class="ann f" style="margin-top:6px"><b>(a)</b> Noise: −174 + 10 log₁₀(1.023×10⁶) = {V.GPS_NOISE_DBM:.1f} dBm. Signal minus noise: {V.GPS_SNR_PRE:.1f} dB.</p>'
            + f'<p class="ann f" style="margin-top:4px"><b>(b)</b> {V.GPS_SNR_PRE:.1f} + {V.SYS["GPS C/A"]["dB"]:.1f} = {V.GPS_SNR_POST:.1f} dB. The signal is invisible in the noise, yet the message is recovered.</p>')
    out.append(example(EB1, 'GPS below the noise', 'Example 2', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.8))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 2. values: signal -158.5 dBW + 30 = {V.GPS_RX_DBM:.1f} dBm (IS-GPS-200 minimum received C/A power on L1; typical quoted value, the exact figure depends on the edition and antenna); noise {V.GPS_NOISE_DBM:.2f} dBm in 1.023 MHz; ratio {V.GPS_SNR_PRE:.2f} dB; plus {V.SYS["GPS C/A"]["dB"]:.2f} dB = {V.GPS_SNR_POST:.2f} dB, equal to the ratio found by counting noise in the 50 Hz data bandwidth (asserted). Assumes 290 K, an ideal receiver and ideal integration over one 20 ms bit; real receivers lose a few dB. The output is a signal-to-noise ratio of the data bandwidth, so it corresponds to Eb/N0.</aside>')

    body = ('<div class="stage">' + fig_multipath()
            + f'<p class="lead f" style="margin-top:8px">The chip time sets how finely the receiver can separate paths: at 3.84 Mchip/s one chip is 0.26 µs, so paths whose <b>length differs by about {V.chip_res(3.84e6):.0f} m</b> can be told apart. A <b>RAKE receiver</b> (idea only) listens to each path with its own finger and adds them: echoes become help. Echoes less than a chip late merge, and late echoes still leave some residual interference.</p></div>')
    out.append(slide(EB1, 'Chips and multipath', body, aside=f'Learns: path resolution (difference in path length)  c x chip time: {V.chip_res(3.84e6):.1f} m at 3.84 Mchip/s, {V.chip_res(1.2288e6):.0f} m at 1.2288 Mchip/s, {V.chip_res(1.023e6):.0f} m at 1.023 Mchip/s (values.chip_res, asserted). Paths closer than one chip merge. The three paths (0, 2 and 5 chips, relative power 1, 0.6, 0.35) are illustrative. RAKE: Goldsmith Ch 13; idea only, no combining formula. Links to Chapter 2 (delay spread).', k=0.97))

    body = ('<div class="stage">' + fig_lfsr()
            + '<p class="lead f" style="margin-top:6px">A good code looks random but can be made by a <b>shift register</b>. This one repeats every 31 chips and matches itself only at zero shift. Real systems use longer codes: GPS uses 1023 chips.</p></div>')
    out.append(slide(EB1, 'Spreading codes', body, aside='Learns: pseudo-noise (PN) codes. Five-stage register, feedback x^5 + x^3 + 1 (primitive polynomial): length 31, 16 ones and 15 zeros, autocorrelation 31 at zero shift and -1 at every other shift (values.mseq and MS_AC, asserted). GPS C/A uses 1023-chip Gold codes made from two 10-stage registers.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_demo_dsss()}</div><div>'
            + '<p class="lead" style="font-size:30px">Run <b>demos/ch5_dsss.py</b>.</p>'
            + li('Raise the jammer power with a small spreading factor: do errors appear?')
            + li('Raise the spreading factor. What changes in the two spectra?')
            + li('What does the extra gain cost in bandwidth?')
            + '</div></div></div>')
    out.append(slide(EB1, 'Spread your own data', body, st='Demo', aside='Demo slide. Answers: a strong jammer with a small spreading factor causes bit errors; a larger factor reduces them because the jammer power left after the data filter falls by about the factor; the cost is a wider spread bandwidth, in proportion to the factor.'))

    out.append(summary_slide(EB1, EB1, [
        ('Spreading', '<p class="lead" style="font-size:32px">A fast code multiplies the data. The signal becomes much wider and its power density much lower.</p>'),
        ('Despreading', '<p class="lead" style="font-size:32px">The same code, applied again, restores the data. A wrong or late code gives noise.</p>'),
        ('Processing gain', M('G_p = \\dfrac{B_{ss}}{R_b}', 40) + '<p class="ann" style="margin-top:6px">GPS 43 dB, WCDMA voice 25 dB, IS-95 21 dB, 802.11b 10 dB.</p>'),
        ('Benefits', '<p class="lead" style="font-size:32px">Strong against narrowband interference, can resolve multipath (RAKE), allows code sharing.</p>')],
        'thinking that spread spectrum gives more data rate. It does the opposite: it uses more bandwidth for the same bits, in return for robustness.'))
    return out
