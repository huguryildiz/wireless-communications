"""Chapter 4, Section 5: 'OFDM in LTE, Wi-Fi and 5G NR' (Week 9, third part)."""
import math
from common import *

EB5 = 'OFDM in LTE, Wi-Fi and 5G NR'
SKY = '#9FB6E3'


def us(x): return f'{x*1e6:.2f} µs'


# ---------------------------------------------------------------- figures
def fig_rb(w=1640):
    W, H = 1640, 560
    cw, ch = 110, 30
    gx, gy = 220, 60
    s = ''
    for i in range(7):
        for j in range(12):
            col = '#D5E3F7'
            if i == 3 and j == 5: col = RED
            s += f'<rect x="{gx + i*cw}" y="{gy + (11-j)*ch}" width="{cw-3}" height="{ch-3}" fill="{col}"/>'
    # annotations
    s += f'<line x1="{gx-24}" x2="{gx-24}" y1="{gy}" y2="{gy+12*ch-3}" stroke="{NAVY}" stroke-width="4"/>' + arrowhead(gx - 24, gy, 0, -1, NAVY, 14) + arrowhead(gx - 24, gy + 12 * ch - 3, 0, 1, NAVY, 14)
    s += f'<text x="{gx-60}" y="{gy+6*ch}" font-family="Source Sans 3,Arial" font-size="26" fill="{NAVY}" font-weight="700" text-anchor="middle" transform="rotate(-90 {gx-60} {gy+6*ch})">12 subcarriers = 180 kHz</text>'
    s += f'<line x1="{gx}" x2="{gx+7*cw-3}" y1="{gy+12*ch+26}" y2="{gy+12*ch+26}" stroke="{NAVY}" stroke-width="4"/>' + arrowhead(gx, gy + 12 * ch + 26, -1, 0, NAVY, 14) + arrowhead(gx + 7 * cw - 3, gy + 12 * ch + 26, 1, 0, NAVY, 14)
    s += lab(gx + 3.5 * cw, gy + 12 * ch + 64, '7 OFDM symbols = 1 slot = 0.5 ms (normal prefix)', 28, 'middle', NAVY, 700)
    # callouts
    s += lab(1090, 150, 'Resource element (RE)', 32, 'start', RED, 700) + lab(1090, 192, 'one subcarrier in one symbol,', 28, 'start', INK, 600) + lab(1090, 228, 'holds one QAM value', 28, 'start', INK, 600)
    s += f'<line x1="{gx+3*cw+cw/2:.0f}" y1="{gy+6*ch+ch/2:.0f}" x2="1075" y2="170" stroke="{RED}" stroke-width="3"/>'
    s += lab(1090, 330, 'Resource block (RB)', 32, 'start', NAVY, 700) + lab(1090, 372, '12 × 7 = 84 resource elements,', 28, 'start', INK, 600) + lab(1090, 408, 'a block of 12 subcarriers and one slot', 28, 'start', INK, 600)
    s += lab(1090, 480, 'frequency up, time to the right', 24, 'start', GREY, 600)
    return svg(W, H, s, 'Time-frequency grid of one LTE resource block: 12 subcarriers of 15 kilohertz, 180 kilohertz in total, by 7 OFDM symbols, half a millisecond. One cell is a resource element, highlighted in red', scale=0.97)


def slot_row(x0, y, wtot, n, cps, T, label):
    """One slot drawn to scale: n symbols with their prefix lengths (units of Ts) and useful part T (units of Ts)."""
    tot = sum(cps) + n * T
    sc = wtot / tot
    s = lab(x0, y - 14, label, 28, 'start', NAVY, 700)
    x = x0
    for cp in cps:
        s += f'<rect x="{x:.1f}" y="{y}" width="{cp*sc:.1f}" height="70" fill="{GOLD}" stroke="#FFFFFF" stroke-width="2"/>'
        x += cp * sc
        s += f'<rect x="{x:.1f}" y="{y}" width="{T*sc:.1f}" height="70" fill="{SKY}" stroke="#FFFFFF" stroke-width="2"/>'
        x += T * sc
    return s


def fig_slots():
    W, H = 1100, 470
    s = lab(20, 34, 'Two slots, both 0.5 ms (prefix gold, useful part blue)', 28, 'start', INK, 700)
    s += slot_row(20, 100, 1060, 7, [160, 144, 144, 144, 144, 144, 144], 2048, 'Normal prefix: 7 symbols')
    s += lab(20, 205, 'first prefix 5.21 µs, the others 4.69 µs', 26, 'start', '#B38600', 700)
    s += slot_row(20, 290, 1060, 6, [512] * 6, 2048, 'Extended prefix: 6 symbols')
    s += lab(20, 395, 'every prefix 16.7 µs', 26, 'start', '#B38600', 700)
    s += lab(20, 450, f'Prefix share of the slot: {V.LTE["over_normal"]*100:.1f} % (normal), {V.LTE["over_ext"]*100:.0f} % (extended)', 28, 'start', NAVY, 700)
    return svg(W, H, s, 'Two LTE slots drawn to scale. The normal-prefix slot has 7 symbols, the first with a slightly longer prefix. The extended-prefix slot has 6 symbols with a much longer prefix. Both last half a millisecond', scale=1)


def fig_lte20(w=1000):
    W, H = 1000, 420
    x0, x1 = 40, 960
    sc = (x1 - x0) / 20.0
    s = f'<rect x="{x0}" y="90" width="{x1-x0}" height="150" fill="#F1F3F9" stroke="{GREY}" stroke-width="2"/>'
    s += f'<rect x="{x0 + sc:.1f}" y="90" width="{18*sc:.1f}" height="150" fill="{BLUE}" fill-opacity="0.85"/>'
    s += lab(x0 + 10 * sc, 178, '100 resource blocks = 1200 subcarriers', 30, 'middle', '#FFFFFF', 700)
    s += lab(x0 + 10 * sc, 212, '18 MHz', 32, 'middle', '#FFFFFF', 700)
    for xx, t in ((x0 + sc / 2, '1 MHz'), (x1 - sc / 2, '1 MHz')):
        s += lab(xx, 270, 'guard', 24, 'middle', GREY, 700) + lab(xx, 298, t, 24, 'middle', GREY, 600)
    s += f'<line x1="{x0}" x2="{x1}" y1="60" y2="60" stroke="{NAVY}" stroke-width="4"/>' + arrowhead(x0, 60, -1, 0, NAVY, 14) + arrowhead(x1, 60, 1, 0, NAVY, 14)
    s += lab((x0 + x1) / 2, 42, '20 MHz channel', 30, 'middle', NAVY, 700)
    s += lab((x0 + x1) / 2, 380, 'FFT size 2048 × 15 kHz = 30.72 MHz sampling rate', 28, 'middle', INK, 700)
    return svg(W, H, s, 'A 20 megahertz LTE channel: the central 18 megahertz carries 1200 subcarriers in 100 resource blocks, with a guard band of about 1 megahertz on each side', scale=w / W)


def fig_nr_grids():
    W, H = 1640, 600
    s = ''
    for i, mu in enumerate((0, 1, 2, 3)):
        d = V.NR[mu]
        nf, nt = 8 // 2 ** mu, 2 * 2 ** mu                        # same area: 16 resource elements
        x0, y0, pw, ph = 40 + i * 410, 120, 360, 320
        s += lab(x0 + pw / 2, 40, f'μ = {mu}: {d["df"]/1e3:.0f} kHz', 32, 'middle', NAVY, 700)
        s += lab(x0 + pw / 2, 78, f'symbol {d["sym"]*1e6:.1f} µs', 28, 'middle', INK, 600)
        for a in range(nt):
            for b in range(nf):
                s += f'<rect x="{x0 + a*pw/nt + 1.5:.1f}" y="{y0 + b*ph/nf + 1.5:.1f}" width="{pw/nt-3:.1f}" height="{ph/nf-3:.1f}" fill="{PAL[mu % 4]}" fill-opacity="0.8"/>'
        s += lab(x0 + pw / 2, y0 + ph + 40, f'{nt} symbols × {nf} subcarrier{"s" if nf > 1 else ""}', 26, 'middle', INK, 600)
        s += lab(x0 + pw / 2, y0 + ph + 76, f'slot {d["slot"]*1e3:.4g} ms', 26, 'middle', GREY, 600)
    s += lab(820, 588, 'Every panel covers the same 120 kHz × 143 µs: the same area, divided differently.', 28, 'middle', NAVY, 700)
    return svg(W, H, s, 'Four panels covering the same 120 kilohertz by 143 microseconds of the time-frequency grid for mu equal 0 to 3. Doubling the spacing halves the symbol time: 8 subcarriers by 2 symbols, 4 by 4, 2 by 8, and 1 by 16', scale=0.97)


PAL = ['#1F5FBF', '#1E7B4F', '#E9B824', '#C8102E']


def fig_dopp_cp(w=1000):
    W, H = 1000, 520
    s = lab(20, 36, 'Maximum Doppler shift as a share of the spacing', 28, 'start', NAVY, 700)
    for i, (name, share, col) in enumerate((('60 kHz', V.EX7['share60'], GOLD), ('120 kHz', V.EX7['share120'], GREEN))):
        y = 60 + i * 72
        s += lab(20, y + 36, name, 28, 'start', INK, 700) + f'<rect x="170" y="{y}" width="{share*100/6*600:.1f}" height="50" fill="{col}"/>' + lab(170 + share * 100 / 6 * 600 + 14, y + 36, f'{share*100:.1f} %', 30, 'start', INK, 700)
    s += lab(20, 250, 'Normal prefix against the assumed last echo', 28, 'start', NAVY, 700)
    mx = 1.4
    for i, (name, cp, col) in enumerate((('60 kHz', V.EX7['cp60'], GOLD), ('120 kHz', V.EX7['cp120'], GREEN))):
        y = 274 + i * 72
        s += lab(20, y + 36, name, 28, 'start', INK, 700) + f'<rect x="170" y="{y}" width="{cp*1e6/mx*600:.1f}" height="50" fill="{col}"/>' + lab(170 + cp * 1e6 / mx * 600 + 14, y + 36, f'{cp*1e6:.2f} µs', 28, 'start', INK, 700)
    xe = 170 + 0.3 / mx * 600
    s += f'<line x1="{xe:.1f}" x2="{xe:.1f}" y1="262" y2="428" stroke="{RED}" stroke-width="4" stroke-dasharray="9 7"/>' + lab(xe, 462, 'last echo 0.3 µs (assumed)', 26, 'middle', RED, 700)
    s += lab(20, 506, f'Maximum Doppler at 28 GHz, 120 km/h: {V.EX7["fd"]/1e3:.1f} kHz', 26, 'start', INK, 600)
    return svg(W, H, s, 'Top: bar chart of the maximum Doppler shift as a share of the subcarrier spacing, 5.2 percent for 60 kilohertz and 2.6 percent for 120 kilohertz. Bottom: bars of the normal prefix, 1.17 and 0.59 microseconds, with a dashed line for the assumed last echo of 0.3 microseconds', scale=w / W)


def fig_demo_ofdm():
    W, H = 1620, 580
    s = f'<rect x="4" y="4" width="{W-8}" height="{H-8}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    taps = np.zeros(32, complex); taps[0] = 1.0; taps[12] = 0.6; taps[24] = 0.3        # 24 samples of delay on a 64-point FFT
    for i, (cp, name, col) in enumerate(((8, 'prefix too short', RED), (32, 'prefix long enough', GREEN))):
        pts = ofdm_points(cp, taps, nsym=60, noise=0.01)
        cx, cy, r_ = 400 + i * 680, 270, 190
        s += lab(cx, 52, name, 30, 'middle', col, 700)
        s += f'<rect x="{cx-r_}" y="{cy-r_}" width="{2*r_}" height="{2*r_}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/><line x1="{cx-r_}" x2="{cx+r_}" y1="{cy}" y2="{cy}" stroke="{GREY}"/><line x1="{cx}" x2="{cx}" y1="{cy-r_}" y2="{cy+r_}" stroke="{GREY}"/>'
        for z in pts:
            xx, yy = cx + z.real * r_ / 1.6, cy - z.imag * r_ / 1.6
            if abs(xx - cx) < r_ and abs(yy - cy) < r_:
                s += f'<circle cx="{xx:.1f}" cy="{yy:.1f}" r="3" fill="{col}" fill-opacity="0.5"/>'
    for i, (t, v) in enumerate((('prefix length', 0.3), ('last echo', 0.55))):
        xx = 120 + i * 700
        s += lab(xx, 540, t, 26, 'start', INK, 600) + f'<rect x="{xx+190}" y="526" width="380" height="10" rx="5" fill="#D5D9E6"/><circle cx="{xx+190+380*v:.0f}" cy="531" r="15" fill="{NAVY}"/>'
    return svg(W, H, s, 'Mock-up of the OFDM demo: two constellation plots of equalised QPSK points, one with a too short prefix where the points are smeared, one with a long enough prefix where they sit in four tight clusters, and sliders for prefix length and last echo', scale=0.76)


def fig_onepage():
    W, H = 1640, 560
    s = ''
    def bx(x, y, w, h, t1, t2, col=NAVY, fill='#FFFFFF'):
        r = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{col}" stroke-width="3"/>'
        r += lab(x + w / 2, y + 44, t1, 30, 'middle', col, 700)
        for i, t in enumerate(t2.split('|')):
            r += lab(x + w / 2, y + 86 + i * 32, t, 25, 'middle', INK, 600)
        return r
    s += bx(30, 190, 330, 170, 'Delay spread', 'echoes in time|(Chapter 2)', RED, '#FBE6E9')
    s += wire(360, 275, 440, 275)
    s += bx(440, 190, 340, 170, 'ISI', 'symbols overlap|T_{s} below 10 σ', RED, '#FBE6E9')
    s += wire(780, 240, 880, 120) + wire(780, 310, 880, 430)
    s += bx(880, 30, 380, 180, 'Equalizer', 'ZF: removes ISI,|boosts noise|MMSE: balances both', BLUE)
    s += bx(880, 350, 380, 180, 'OFDM', 'many slow carriers|prefix > last echo|one tap per subcarrier', GREEN)
    s += wire(1260, 120, 1330, 120) + wire(1260, 440, 1330, 440)
    s += bx(1330, 30, 280, 180, 'Used in', 'GSM|(single carrier|plus an equalizer)', INK)
    s += bx(1330, 350, 280, 180, 'Used in', 'LTE, 5G NR,|Wi-Fi', INK)
    s += lab(1070, 252, 'single carrier', 26, 'middle', BLUE, 700) + lab(1070, 330, 'multicarrier', 26, 'middle', GREEN, 700)
    return svg(W, H, s, 'Flow diagram. ISI becomes likely as the symbol time falls relative to the delay spread. Two answers: an equalizer on a single carrier, as in GSM, or OFDM with many slow carriers, a prefix longer than the last echo and one tap per subcarrier, as in LTE, 5G NR and Wi-Fi', scale=0.97)


def build():
    out = []
    out.append(opener(5, EB5, 'The same ideas, with the numbers that real standards chose.'))

    body = ('<div class="stage">' + fig_rb()
            + '<p class="ann f" style="margin-top:6px">LTE shares the OFDM grid among users. A user is given a number of resource blocks for a short time. Chapter 5 returns to this when it covers multiple access (OFDMA).</p></div>')
    out.append(slide(EB5, 'The LTE resource grid', body, aside=f'Learns: resource element, resource block. 3GPP TS 36.211 Sec. 5.2: 12 subcarriers of 15 kHz = {V.LTE["rb_bw"]/1e3:.0f} kHz; 7 symbols per slot with the normal prefix; slot 0.5 ms (values.LTE). Plan visual: time-frequency resource grid of LTE and 5G NR.', k=0.97))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1100px 1fr;gap:30px;align-items:start"><div>' + fig_slots() + '</div><div>'
            + '<div class="f" style="margin-top:20px">' + M('\\Delta f = \\dfrac{1}{T} = 15\\ \\text{kHz}', 40) + '</div>'
            + table([['Useful time T', '66.7 µs'], ['Normal prefix', '4.69 µs*'], ['Extended prefix', '16.7 µs'], ['Symbols per 0.5 ms', '7 or 6']], ['LTE', '15 kHz'], [250, 200], 26)
            + '<p class="ann" style="margin-top:8px">* 5.21 µs for the first symbol of the slot.</p></div></div>'
            + '<p class="ann f" style="margin-top:6px">Two prefixes, one rule: a cell with long echoes uses the extended prefix, at the price of 20 % of the time instead of 6.7 %.</p></div>')
    out.append(slide(EB5, 'LTE numbers', body, aside=f'Learns: LTE numerology (3GPP TS 36.211 Sec. 5.2, 6.12). T = {V.LTE["T"]*1e6:.2f} us; prefix 160 Ts first, 144 Ts others (Ts = 1/30.72 MHz): {V.LTE["cp_f_us"]*1e6:.3f} and {V.LTE["cp_n_us"]*1e6:.4f} us; extended 512 Ts = {V.LTE["cp_e_us"]*1e6:.2f} us with 6 symbols. Slot = 15360 Ts = 0.5 ms in both cases (values.LTE, asserted). Prefix share {V.LTE["over_normal"]*100:.2f} % and {V.LTE["over_ext"]*100:.1f} %.', k=0.95))

    L = V.LTE
    stmt = 'An LTE carrier of 20 MHz has 100 resource blocks. The subcarrier spacing is 15 kHz.'
    qs = [('a', 'How many subcarriers are in the resource grid, and what bandwidth do they represent?', True), ('b', 'What FFT size and sampling rate fit?', True)]
    sol = (solhead()
           + f'<div class="f" style="margin-top:6px">{fig_lte20(1000)}</div>'
           + f'<p class="ann f" style="margin-top:4px"><b>(a)</b> $100 \\times 12 = {L["sc20"]}$ subcarriers; $1200 \\times 15\\ \\text{{kHz}} = {L["occ20"]/1e6:.0f}$ MHz, which is {100*L["occ20"]/20e6:.0f} % of the channel.</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(b)</b> The next power of two above 1200 is {L["nfft"]}; $2048 \\times 15\\ \\text{{kHz}} = {L["fs"]/1e6:.2f}$ MHz.</p>')
    out.append(example(EB5, 'A 20 MHz LTE carrier', 'Example 6', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.86))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 6. values.LTE: 100 RB x 12 = {L["sc20"]} subcarriers = {L["occ20"]/1e6:.0f} MHz (the transmission bandwidth configuration of a 20 MHz channel, 3GPP TS 36.101 Table 5.6-1; guard band about 10 %); FFT size 2048 and sampling rate 30.72 MHz (TS 36.211, Ts = 1/30.72 MHz). 2048 x 15 kHz = 30.72 MHz is asserted.</aside>')

    body = ('<div class="stage">' + fig_nr_grids()
            + '<p class="lead f" style="margin-top:6px"><b>5G NR</b> lets the spacing grow: $\\Delta f = 15 \\times 2^{\\mu}$ kHz. Each step halves the symbol and, for most symbols, the prefix, so the <b>same time-frequency area</b> holds the same number of values.</p>'
            + '<p class="ann f" style="margin-top:6px">A slot is always <b>14 OFDM symbols</b> (normal prefix), so it lasts 1 ms / $2^{\\mu}$.</p></div>')
    out.append(slide(EB5, '5G NR: scalable subcarrier spacing', body, aside=f'Learns: NR numerology (3GPP TS 38.211 Sec. 4.2, 4.3, 5.3.1). Spacing 15 x 2^mu kHz; slot = 14 symbols (normal prefix), 1 ms / 2^mu; normal prefix = 144 Ts / 2^mu (first symbol of each half millisecond longer); extended prefix only at 60 kHz (12 symbols per slot, {V.NR[2]["ext"]*1e6:.2f} us). The slides show mu = 0 to 3 as selected examples; the specification defines more values. Symbol incl. prefix: {", ".join(f"{d["sym"]*1e6:.1f}" for d in V.NR[:4])} us (values.NR).', k=0.92))

    rows = [[f'{d["mu"]}', f'{d["df"]/1e3:.0f} kHz', f'{d["T"]*1e6:.1f} µs', f'{d["cp"]*1e6:.2f} µs', f'{d["slot"]*1e3:.4g} ms', ['large cells, sub-7 GHz', 'mid-band 5G, 3.5 GHz', 'sub-7 GHz and mmWave', 'mmWave (28 GHz)'][d['mu']]] for d in V.NR[:4]]
    body = ('<div class="stage"><div class="f">' + table(rows, ['μ', 'Spacing', 'Useful time', 'Normal prefix', 'Slot', 'Typical use'], [80, 200, 240, 280, 180, 600], 32, hl=(3,)) + '</div>'
            + '<p class="lead f" style="margin-top:22px;font-size:32px">Wide spacing: <b>short prefix</b> (suits short echoes) and <b>less harm from Doppler</b>. Narrow spacing: <b>long prefix</b> (suits large cells).</p>'
            + '<p class="ann f" style="margin-top:10px">For most symbols the normal prefix is about 6.6 % of the symbol at every spacing: the share stays the same and only its length changes. (The first symbol of each half millisecond has a longer prefix.) The designer picks the spacing from the last echo and the Doppler shift of the cell.</p></div>')
    out.append(slide(EB5, 'Choosing the spacing', body, aside='Learns: how the spacing is chosen. Values.NR: useful time 1 / spacing; normal prefix 144 Ts / 2^mu; slot 1 ms / 2^mu. The typical-use column is a simplification (3GPP TS 38.104: 15, 30 and 60 kHz in the sub-7 GHz range, 60 and 120 kHz above 24 GHz). Only selected values of mu are shown.'))

    ex7 = V.EX7
    stmt = 'A 5G NR link at 28 GHz serves a car at 120 km/h. The last echo is assumed to be 0.3 µs. The spacing can be 60 or 120 kHz.'
    qs = [('a', 'What is the maximum Doppler shift at this speed?', True), ('b', 'Compare it with each spacing. Does the prefix cover the echo?', True)]
    sol = (solhead()
           + f'<div class="f" style="margin-top:4px">{fig_dopp_cp(860)}</div>'
           + f'<p class="ann f" style="margin-top:4px"><b>(a)</b> {ex7["fd"]/1e3:.1f} kHz (speed divided by wavelength, as in Chapter 2).</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(b)</b> {ex7["fd"]/1e3:.1f} / 60 = {ex7["share60"]*100:.1f} %; {ex7["fd"]/1e3:.1f} / 120 = {ex7["share120"]*100:.1f} %. Both prefixes (1.17 and 0.59 µs) are longer than 0.3 µs.</p>')
    out.append(example(EB5, 'Prefix and Doppler at 28 GHz', 'Example 7', 'EXAMPLE', stmt, qs, sol, cols=480, k=0.85))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 7. values.EX7: wavelength {ex7["lam"]*1e3:.2f} mm, maximum Doppler {ex7["fd"]:.0f} Hz at 120 km/h; share of 60 kHz {ex7["share60"]*100:.2f} %, of 120 kHz {ex7["share120"]*100:.2f} %. Normal prefix at 60 kHz {ex7["cp60"]*1e6:.2f} us, at 120 kHz {ex7["cp120"]*1e6:.2f} us. The 0.3 us echo is an assumption of the example. 15 kHz is not defined in the 28 GHz band (3GPP TS 38.104 Table 5.3.5-2), so it is not compared.</aside>')

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_demo_ofdm()}</div><div>'
            + '<p class="lead" style="font-size:30px">Run <b>demos/ch4_ofdm.py</b>.</p>'
            + li('Move the prefix below the last echo: what happens to the points?')
            + li('Add the prefix back: do the points return?')
            + li('Raise the SNR: what is left?')
            + '</div></div></div>')
    out.append(slide(EB5, 'OFDM', body, st='Demo', aside='Demo slide. Answers: with a prefix shorter than the last echo the points smear (ISI and loss of orthogonality); with a longer prefix they return to four tight clusters; extra SNR tightens the clusters but cannot cure a too-short prefix.'))

    rows = [[f'<b>{p["name"]}</b>', '', '', '', f'{p["sg"]*1e6:.1f} µs'] for p in V.PRACT]
    body = ('<div class="stage"><p class="lead" style="font-size:32px">Use the table of the NR slide (normal-prefix symbols, not the first of each half millisecond). Work in pairs, 8 minutes.</p>'
            + '<p class="ann" style="margin-top:10px">For each case find the useful time and the normal prefix. Is the prefix longer than the last echo? What share of the time does it use?</p>'
            + f'<div style="margin-top:14px">{table(rows, ["Numerology", "Useful time", "Normal prefix", "Enough? Share of time", "Last echo"], [330, 270, 290, 380, 250], 32)}</div></div>')
    key = '; '.join(f'{p["name"]}: T {p["T"]*1e6:.1f} us, prefix {p["cp"]*1e6:.2f} us, {p["ok"]}, {p["over"]*100:.1f} %' for p in V.PRACT)
    out.append(slide(EB5, 'Numerology', body, st='Practice', aside=f'Practice. Answer key (values.PRACT): {key}. The share is the same for all (144 / 2192) because the prefix scales with the symbol.'))

    out.append(summary_slide(EB5, EB5, [
        ('Resource grid', '<p class="lead" style="font-size:32px">LTE and NR cut time and frequency into resource elements. With the normal prefix, 12 subcarriers by 7 symbols make an LTE resource block of 180 kHz.</p>'),
        ('LTE', '<p class="lead" style="font-size:32px">15 kHz spacing, 66.7 µs useful time, prefix 4.69 µs or 16.7 µs. A 20 MHz carrier uses 1200 subcarriers and a 2048-point FFT.</p>'),
        ('5G NR', '<p class="lead" style="font-size:32px">Spacing $15 \\times 2^{\\mu}$ kHz. Doubling the spacing halves the symbol and the prefix (of most symbols).</p>'),
        ('Choosing', '<p class="lead" style="font-size:32px">Pick the spacing so that the prefix covers the last echo and the maximum Doppler shift is a small share of the spacing.</p>')],
        'expecting the prefix share to change with the spacing. It does not for most symbols: the prefix scales with the symbol, so only its length changes.'))

    out.append(slide('Chapter 4', 'Chapter 4 in one page', '<div class="stage">' + fig_onepage()
                     + '<p class="ann f" style="margin-top:14px">Chapter 5 shares the channel among many users with spread spectrum and multiple access. OFDM returns there as OFDMA.</p></div>',
                     cls='dark', aside='Chapter summary: delay spread, ISI, equalizers or OFDM, and the standards that use them.'))
    return out
