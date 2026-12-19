"""Chapter 6, Section 5: generations of cellular systems and LTE (Week 14, first part)."""
from common import *

EB5 = 'Generations and LTE'


def fig_gens():
    W, H = 1640, 520
    cards = [('1G', 'about 1981 to 1983', 'analogue voice', 'FDMA', CH[0], 'AMPS, NMT'), ('2G', 'about 1991 to 1995', 'digital voice, SMS', 'TDMA, CDMA', CH[1], 'GSM, IS-95'),
             ('3G', 'about 2001', 'voice and mobile data', 'CDMA', CH[2], 'WCDMA'), ('4G', 'about 2009', 'mobile broadband', 'OFDMA', CH[3], 'LTE'),
             ('5G', 'about 2019', 'broadband, low latency, many devices', 'OFDMA', CH[4], 'NR')]
    s = f'<line x1="20" x2="1600" y1="62" y2="62" stroke="{INK}" stroke-width="3"/>' + arrowhead(1620, 62, 1, 0, INK, 16)
    for k, (g, yr, aim, ma, col, std) in enumerate(cards):
        x = 10 + k * 326
        s += f'<circle cx="{x+145}" cy="62" r="12" fill="{col}"/>' + lab(x + 145, 38, yr, 22, 'middle', GREY, 700)
        s += f'<rect x="{x}" y="100" width="296" height="390" fill="#FFFFFF" stroke="{col}" stroke-width="5"/><rect x="{x}" y="100" width="296" height="84" fill="{col}"/>' + lab(x + 148, 160, g, 54, 'middle', ink_on(col), 700)
        s += lab(x + 148, 236, aim.split(',')[0] if len(aim) < 30 else 'broadband, low latency,', 26, 'middle', INK, 700)
        if len(aim) >= 30: s += lab(x + 148, 270, 'many devices', 26, 'middle', INK, 700)
        elif ',' in aim: s += lab(x + 148, 270, aim.split(',')[1].strip(), 26, 'middle', INK, 700)
        s += lab(x + 148, 340, 'access scheme', 22, 'middle', GREY, 600) + lab(x + 148, 378, ma, 30, 'middle', col if col != GOLD else '#8A6D00', 700)
        s += lab(x + 148, 440, std, 28, 'middle', INK, 600)
    return svg(W, H, s, 'Timeline of five cellular generations with approximate launch years: 1G analogue voice with FDMA; 2G digital voice with TDMA and CDMA; 3G voice and mobile data with CDMA; 4G mobile broadband with OFDMA; 5G broadband, low latency and many devices with OFDMA', scale=0.97)


def fig_lte_reuse():
    W, H = 1640, 520
    R = 70
    sv, pos = hexmap(20, 10, 900, 500, R, (1, 1), origin=(470, 262), letters=False, op=0.8)
    s = sv
    for q, r, x, y in cells_in(20, 10, 900, 500, R, (470, 262)):
        if True: s += f'<path d="{hex_path(x, y, R*0.5)}" fill="#FFFFFF" stroke="{GREY}" stroke-width="2"/>'
    x, y = pos(0, 0)
    s += lab(x, y + 8, 'all', 24, 'middle', INK, 700)
    s += lab(1290, 100, 'LTE: reuse 1', 34, 'middle', NAVY, 700) + lab(1290, 160, 'Every cell may use the whole band.', 26, 'middle', INK, 600)
    s += f'<path d="{hex_path(1030, 270, 40)}" fill="#FFFFFF" stroke="{GREY}" stroke-width="3"/>' + lab(1090, 280, 'cell centre: all resource blocks', 26, 'start', INK, 700)
    s += f'<path d="{hex_path(1030, 350, 40)}" fill="{CH[0]}" opacity="0.8"/>' + lab(1090, 360, 'cell edge: one third of the band,', 26, 'start', INK, 700) + lab(1090, 394, 'different in neighbouring cells', 26, 'start', INK, 700)
    s += lab(1290, 470, 'Fractional frequency reuse: protects edge users', 24, 'middle', GREY, 600)
    return svg(W, H, s, 'A map of hexagonal cells. The centre of each cell is white and uses all resource blocks; the edge ring is coloured with one of three groups that differ between neighbouring cells, so the edge users use one third of the band', scale=0.97)


def fig_re_grid():
    W, H = 700, 420
    s = ''
    cw, ch = 40, 26
    for r in range(12):
        for c in range(14):
            s += f'<rect x="{60+c*cw}" y="{20+r*ch}" width="{cw-2}" height="{ch-2}" fill="{tint(BLUE, 0.55) if (r + c) % 2 else tint(BLUE, 0.75)}"/>'
    s += f'<rect x="{60+0*cw}" y="{20+0*ch}" width="{cw-2}" height="{ch-2}" fill="{RED}"/>'
    s += lab(60 + 14 * cw / 2, 365, '14 symbols = 1 ms', 24, 'middle', INK, 700) + lab(50, 20 + 6 * ch, '12', 24, 'end', INK, 700)
    s += lab(60, 405, 'red square = one resource element', 22, 'start', RED, 700)
    s += lab(660, 220, '12 subcarriers', 22, 'end', INK, 700)
    return svg(W, H, s, 'A grid of 12 subcarriers by 14 symbols, one resource block for one millisecond, with one resource element in red', scale=0.9)


def build():
    out = []
    out.append(opener(5, EB5, 'Each generation changed the radio. What stayed, and what did the move to LTE bring?'))

    out.append(slide(EB5, '1G to 5G on one line', stage(fig_gens(), 'Each generation changed the <b>multiple access scheme</b> (Chapter 5) and the <b>aim</b>: first voice, then data, now video, machines and low latency. Years are approximate first commercial launches.'),
                     aside='Learns: the generations. Approximate first commercial service: NMT 1981, AMPS 1983; GSM 1991 to 1992, IS-95 1995; WCDMA 2001; LTE 2009; 5G NR 2019. Access scheme listed is the main one: LTE downlink OFDMA, uplink SC-FDMA; NR uses OFDMA in the downlink. Ottawa L1; Goldsmith Ch 15; values.GEN.'))

    body = stage(fig_lte_reuse(), '<b>LTE</b> uses OFDMA with 15 kHz subcarriers (Chapter 4) and reuses the <b>whole band in every cell</b>. To keep cell-edge users safe from neighbours, edge users get <b>different parts</b> of the band in neighbouring cells.')
    out.append(slide(EB5, 'LTE: OFDMA and reuse 1', body, aside='Learns: LTE system view. Reuse 1 is the common deployment; fractional frequency reuse is one of several inter-cell interference coordination schemes (3GPP TS 36.300). Subcarrier spacing 15 kHz and resource block 12 subcarriers = 180 kHz (Chapter 4, 3GPP TS 36.211). The map is a schematic.'))

    E = V.EX12
    stmt = 'An LTE downlink has a 20 MHz carrier: 100 resource blocks of 12 subcarriers. Each subcarrier carries 14 OFDM symbols per millisecond (two slots of 7). Each symbol uses 64-QAM (6 bits).'
    qs = [('a', 'Symbols (resource elements) per millisecond', True), ('b', 'Raw grid bit rate of one layer', True), ('c', 'Compare with the published 150 Mbit/s (category 4, two layers)', True)]
    sol = (solhead() + '<div style="display:grid;grid-template-columns:520px 1fr;gap:20px;align-items:center"><div class="f">' + fig_re_grid() + '</div><div>'
           + f'<p class="ann f" style="margin-top:4px"><b>(a)</b> 100 × 12 × 14 = <b>{E["re_ms"]:,}</b> per ms.</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(b)</b> × 6 bits × 1000 per s = <b>{E["raw1"]/1e6:.1f} Mbit/s</b> per layer (raw grid rate).</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(c)</b> Two layers: {E["raw2"]/1e6:.1f} Mbit/s raw. The published figure is lower: some symbols carry reference signals and control, and coding adds redundancy.</p></div></div>')
    out.append(example(EB5, 'LTE peak rate', 'Example 12', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.9))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 12. values.EX12: 16,800 resource elements per ms, {E["raw1"]/1e6:.1f} Mbit/s per layer, {E["raw2"]/1e6:.1f} Mbit/s for two layers (asserted). The category 4 downlink peak of 150.752 Mbit/s is the limit stated in 3GPP TS 36.306; it is not derived from a fixed overhead percentage here. 100 blocks occupy 18 MHz of the 20 MHz carrier (the rest is guard band). Chapter 4 Section 5 has the numerology.</aside>')
    return out
