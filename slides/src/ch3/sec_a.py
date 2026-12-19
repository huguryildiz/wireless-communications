"""Chapter 3, Section 1: cover, contents and 'Modulation in a noisy channel' (Week 6, first part)."""
import math, random
from common import *

EB1 = 'Modulation in a noisy channel'
SKY = '#6C8FD0'
GB = {'BPSK': BLUE, 'QPSK': GREEN, '16-QAM': RED}                # colour of each modulation in every plot


# ---------------------------------------------------------------- figures
def fig_chain():
    W, H = 1640, 400
    s = ''
    s += lab(110, 60, 'bits', 30, color=NAVY, weight=700) + lab(110, 215, '1 0 1 1 0 0 1 0', 30, color=INK, weight=600)
    s += wire(210, 205, 300, 205)
    s += box(300, 150, 270, 110, 'Mapper', 34)
    s += lab(435, 300, 'k bits → 1 symbol', 26, color=BLUE, weight=600)
    s += wire(570, 205, 700, 205) + lab(635, 190, 'I, Q', 28, color=RED, weight=700)
    s += box(700, 150, 300, 110, 'Carrier', 34) + lab(850, 300, 'cos and sin of f_{c}', 26, color=BLUE, weight=600)
    s += wire(1000, 205, 1130, 205)
    s += f'<line x1="1180" y1="205" x2="1180" y2="110" stroke="{NAVY}" stroke-width="5"/><path d="M1140 70 L1180 110 L1220 70" fill="none" stroke="{NAVY}" stroke-width="5"/>'
    s += lab(1180, 55, 'antenna', 26, color=NAVY, weight=700)
    # one symbol in the I/Q plane
    s += f'<line x1="1330" y1="205" x2="1590" y2="205" stroke="{GREY}" stroke-width="2"/><line x1="1460" y1="85" x2="1460" y2="325" stroke="{GREY}" stroke-width="2"/>'
    s += f'<circle cx="1540" cy="145" r="12" fill="{RED}"/><line x1="1460" y1="205" x2="1540" y2="145" stroke="{RED}" stroke-width="3" stroke-dasharray="6 5"/>'
    s += lab(1590, 228, 'I', 24, 'end', GREY, 700) + lab(1475, 100, 'Q', 24, 'start', GREY, 700) + lab(1460, 360, 'one symbol = one point', 26, color=RED, weight=700)
    return svg(W, H, s, 'Block diagram: bits enter a mapper that turns k bits into one symbol with an in-phase and a quadrature value; the carrier stage sends them to the antenna. Right: one symbol drawn as a point in the I and Q plane', scale=0.97)


def gray(n):
    """Gray code of n bits as a list of strings."""
    return [format(i ^ (i >> 1), f'0{n}b') for i in range(2 ** n)]


def constellation(name):
    """List of (x, y, bit label) with unit average symbol energy."""
    if name == 'BPSK':
        return [(-1, 0, '0'), (1, 0, '1')]
    if name == 'QPSK':
        g = ['0', '1']
        return [(sx / math.sqrt(2), sy / math.sqrt(2), g[(sx > 0)] + g[(sy > 0)]) for sx in (-1, 1) for sy in (-1, 1)]
    lv = [-3, -1, 1, 3]
    g2 = ['00', '01', '11', '10']                                   # Gray labels along one axis
    return [(a / math.sqrt(10), b / math.sqrt(10), g2[i] + g2[j]) for i, a in enumerate(lv) for j, b in enumerate(lv)]


def panel(cx, cy, r, name, pts=None, labels=True, lsize=19):
    """One constellation panel with axes, optional noisy points and bit labels."""
    s = f'<rect x="{cx-r}" y="{cy-r}" width="{2*r}" height="{2*r}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    s += f'<line x1="{cx-r}" y1="{cy}" x2="{cx+r}" y2="{cy}" stroke="{GREY}" stroke-width="1.5"/><line x1="{cx}" y1="{cy-r}" x2="{cx}" y2="{cy+r}" stroke="{GREY}" stroke-width="1.5"/>'
    sc = r / 1.45
    for x, y, b in constellation(name):
        s += f'<circle cx="{cx+x*sc:.1f}" cy="{cy-y*sc:.1f}" r="{9 if not pts else 6}" fill="{GB[name]}"/>'
        if labels and not pts:
            s += lab(cx + x * sc, cy - y * sc - 16, b, lsize, color=INK, weight=600)
    for x, y in (pts or []):
        s += f'<circle cx="{cx+x*sc:.1f}" cy="{cy-y*sc:.1f}" r="3.2" fill="{GB[name]}" fill-opacity="0.45"/>'
    return s


def fig_consts():
    W, H = 1640, 520
    s = ''
    info = [('BPSK', '1 bit per symbol', 'two points'), ('QPSK', '2 bits per symbol', 'four points'), ('16-QAM', '4 bits per symbol', 'sixteen points')]
    for i, (n, a, b) in enumerate(info):
        cx = 280 + i * 540
        s += lab(cx, 50, n, 36, color=GB[n], weight=700) + panel(cx, 290, 210, n, lsize=20 if n == '16-QAM' else 24)
        s += lab(cx, 530, f'{a}, {b}', 24, color=INK, weight=600) if False else ''
        s += lab(cx, 545, f'{a} · {b}', 25, color=INK, weight=600)
    return svg(W, H + 40, s, 'Constellation diagrams of BPSK with two points, QPSK with four and 16-QAM with sixteen, each point labelled with its Gray-coded bits', scale=0.97)


def noisy(name, gb_db, n, seed):
    """Received points for symbols of one constellation at a given SNR per bit (dB), unit average symbol energy."""
    r = random.Random(seed)
    k = V.BITS[name]
    sd = math.sqrt(1 / (2 * k * V.lin(gb_db)))                      # noise per axis, N0 = Es / (k * Eb/N0)
    c = constellation(name)
    out = []
    for _ in range(n):
        x, y, _b = c[r.randrange(len(c))]
        out.append((x + r.gauss(0, sd), y + r.gauss(0, sd)))
    return out


def fig_noise(gb=8.0):
    W, H = 1640, 560
    s = ''
    for i, n in enumerate(('BPSK', 'QPSK', '16-QAM')):
        cx = 280 + i * 540
        s += lab(cx, 50, n, 36, color=GB[n], weight=700) + panel(cx, 290, 210, n, noisy(n, gb, 700, 11 + i))
        s += lab(cx, 545, f'BER ≈ {V.AWGN[n](V.lin(gb)):.0e}'.replace('e-0', '×10⁻').replace('e-', '×10⁻').replace('1×', '1×'), 26, color=INK, weight=700)
    return svg(W, H, s, 'Noisy received points of BPSK, QPSK and 16-QAM at the same SNR per bit of 8 dB: BPSK clouds stay apart, QPSK clouds are close, 16-QAM clouds overlap', scale=0.97)


def fig_db():
    W, H = 1640, 330
    s = f'<line x1="120" y1="130" x2="1060" y2="130" stroke="{INK}" stroke-width="3"/>' + arrowhead(1070, 130, 1, 0)
    for v in (-10, 0, 3, 10, 20, 30):
        x = 120 + (v + 10) / 40 * 900
        s += f'<line x1="{x:.1f}" y1="118" x2="{x:.1f}" y2="142" stroke="{INK}" stroke-width="3"/>' + lab(x, 98, f'{v} dB'.replace('-', '−'), 28, color=NAVY, weight=700)
        ratio = {-10: '0.1×', 0: '1×', 3: '2×', 10: '10×', 20: '100×', 30: '1000×'}[v]
        s += lab(x, 190, ratio, 30, color=RED, weight=700)
    s += lab(120, 40, 'SNR in dB', 28, 'start', NAVY, 700) + lab(120, 250, 'SNR as a ratio', 28, 'start', RED, 700)
    s += lab(550, 300, 'every +10 dB is 10 times more, every +3 dB is about 2 times more', 26, color=INK, weight=600)
    return svg(W, H, s, 'A decibel ruler from minus 10 to 30 dB with the matching power ratios 0.1, 1, 2, 10, 100 and 1000', scale=0.97)


def fig_ber_awgn(marks=False, w=1000, h=620):
    p = ber_axes(110, 40, w - 260, h - 130, xr=(0, 16), lo=-6, xstep=4, tsize=24)
    for n in ('BPSK', '16-QAM'):
        ber_path(p, V.AWGN[n], (0, 16), color=GB[n] if n != 'BPSK' else BLUE)
    if not marks:
        p.text(0.7, -4.3, 'BPSK and QPSK', 26, 'start', BLUE, weight=700)
        p.text(10.8, -1.5, '16-QAM', 26, 'start', RED, weight=700)
    if marks:
        readoff(p, V.N_AWGN['QPSK'][1e-3], 1e-3, BLUE, f'{V.N_AWGN["QPSK"][1e-3]:.1f} dB', dx=-12, dy=-14, anchor='end')
        readoff(p, V.N_AWGN['16-QAM'][1e-3], 1e-3, RED, f'{V.N_AWGN["16-QAM"][1e-3]:.1f} dB', dx=12, dy=-14)
    return svg(w, h, p.svg(), 'Bit error rate against SNR per bit in AWGN for BPSK or QPSK and for 16-QAM: both fall steeply; 16-QAM lies to the right', scale=0.97)


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append('''<section class="slide cover" data-p="">
 <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">
  <div>
   <p class="cv-eb">EE 414 &nbsp;•&nbsp; Wireless Communications</p>
   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>
   <p class="cv-ch">CHAPTER 3</p>
   <p class="cv-t" style="margin-top:18px">Modulation and<br>Diversity in Fading</p>
  </div>
  <p class="bignum">3</p>
 </div>
 <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; constellations, error rates, outage, selection, equal-gain and maximal-ratio combining</p></div>
 <aside>Cover of the Chapter 3 deck.</aside>
</section>
''')
    toc = ['Modulation in a noisy channel', 'Error rates and outage in fading', 'The idea of diversity', 'Combining the branches']
    items = ''.join(f'<p><b>{i+1}</b>{t}</p>' for i, t in enumerate(toc))
    out.append(slide('Contents', 'What this chapter covers', f'<div class="stage"><div class="toc">{items}</div>'
                     '<p class="ann" style="margin-top:40px">Weeks 6 and 7. One question runs through the chapter: <b>how do we send bits reliably when the channel fades?</b> Chapter 2 showed the problem; this chapter measures its cost and shows a cure.</p></div>',
                     aside='Sections of Chapter 3.'))

    out.append(opener(1, EB1, 'A short review of digital modulation, then how noise decides the error rate.'))

    body = ('<div class="stage">' + fig_chain()
            + '<p class="lead f" style="margin-top:22px">A <b>mapper</b> turns every group of $k$ bits into one <b>symbol</b>. A symbol is a point with two numbers: an in-phase value I and a quadrature value Q. The carrier sends them together.</p>'
            + '<p class="ann f" style="margin-top:10px">You met this in EE 312. Here we only need the picture: more bits per symbol means more points.</p></div>')
    out.append(slide(EB1, 'From bits to symbols', body, aside='Learns: mapper groups k bits into one symbol with I and Q values; carrier cos and sin. Review of EE 312 modulation; Goldsmith 2005 Ch 5.'))

    body = ('<div class="stage">' + fig_consts()
            + '<p class="ann f" style="margin-top:8px">Every point is labelled with its bits. Neighbouring points differ by <b>one bit only</b> (Gray labels), so a small mistake costs one bit, not two. The average symbol energy is the same in all three drawings.</p></div>')
    out.append(slide(EB1, 'Three constellations', body, aside='Learns: BPSK 1 bit, QPSK 2 bits, 16-QAM 4 bits per symbol; Gray labels. QPSK is two BPSK signals on I and Q. Coordinates normalised to unit average symbol energy (common.constellation).'))

    body = ('<div class="stage">' + fig_noise(8.0)
            + '<p class="ann f" style="margin-top:6px">Simulated received points, 700 symbols per panel, same SNR per bit (8 dB). The decision for a point is its nearest ideal point. With 16-QAM the clouds touch, so more symbols are decided wrongly.</p></div>')
    out.append(slide(EB1, 'Noise smears the points', body, st='Simulated', aside=f'Learns: at equal SNR per bit, denser constellations overlap more. BER values under the panels are the AWGN formulas (values.AWGN) at 8 dB per bit: BPSK/QPSK {V.ber_bpsk(V.lin(8)):.1e}, 16-QAM {V.ber_16qam(V.lin(8)):.1e}; noise sigma per axis = sqrt(Es/(2 k Eb/N0)).'))

    body = ('<div class="stage">' + fig_db()
            + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:6px">'
            + '<div>' + '<div class="f">' + M('\\text{SNR (dB)} = 10\\,\\log_{10}(\\text{SNR})', 46) + '</div>'
            + '<p class="ann f" style="margin-top:12px">Same rule as Chapter 1: ratios multiply, dB add.</p></div>'
            + '<div class="f"><p class="lead" style="font-size:30px">SNR <b>per bit</b> is the fair way to compare modulations. A symbol of $k$ bits carries $k$ times the energy of one bit.</p>'
            + table([['BPSK', '1', '+0 dB'], ['QPSK', '2', '+3 dB'], ['16-QAM', '4', '+6 dB']], ['', 'bits per symbol', 'SNR per symbol is'], [200, 280, 300], 28) + '</div></div></div>')
    out.append(slide(EB1, 'SNR in dB, per bit and per symbol', body, aside='Learns: SNR in dB; per-bit versus per-symbol SNR. 10 log10(2) = 3.01 dB, 10 log10(4) = 6.02 dB. All BER curves in this chapter use SNR per bit (Eb/N0). Formula allowed: SNR in dB (course plan, Week 6).', k=0.95))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1020px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_ber_awgn()}</div><div>'
            + '<p class="lead" style="font-size:30px">A <b>BER curve</b> shows the bit error rate against the SNR per bit. With only noise (AWGN) it drops like a waterfall.</p>'
            + li('Each extra dB lowers the BER by a clear factor.')
            + li('BPSK and QPSK sit on the <b>same</b> curve.')
            + li('16-QAM sits to the right: it needs more SNR for the same BER.')
            + '</div></div></div>')
    out.append(slide(EB1, 'Reading a BER curve', body, aside='Learns: the waterfall shape of BER against SNR in AWGN and the ordering of the modulations. BPSK/QPSK: Q(sqrt(2 g)); 16-QAM: exact Gray expression 0.75 Q(a) + 0.5 Q(3a) - 0.25 Q(5a) with a = sqrt(0.8 g) (values.ber_bpsk, values.ber_16qam; Goldsmith 2005 Ch 6). Checked by Monte Carlo in values.py.'))

    # Example 1
    q, b = V.N_AWGN['QPSK'][1e-3], V.N_AWGN['16-QAM'][1e-3]
    st = Steps()
    stmt = 'A radio can use QPSK (2 bits per symbol) or 16-QAM (4 bits per symbol). The target is a bit error rate of $10^{-3}$ in AWGN.'
    qs = [('a', 'Read the SNR per bit that each needs.', True), ('b', 'How many dB more does 16-QAM need, and what does it give in return?', True)]
    sol = (solhead()
           + f'<div class="f"><p class="ann" style="margin-top:10px">Go up to $10^{{-3}}$ on the BER axis, across to the curve, down to the SNR axis.</p></div>'
           + f'<div class="f" style="margin-top:12px">{fig_ber_awgn(True, 900, 500).replace("scale", "scale")}</div>'
           + f'<p class="ann f" style="margin-top:6px"><b>(a)</b> QPSK ≈ {q:.1f} dB, 16-QAM ≈ {b:.1f} dB.</p>'
           + f'<p class="ann f" style="margin-top:6px"><b>(b)</b> {b:.1f} − {q:.1f} ≈ <b>{b-q:.1f} dB</b> more for <b>twice</b> the bits per symbol: a higher rate in the same bandwidth, paid for with power.</p>')
    out.append(example(EB1, 'The price of more bits', 'Example 1', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.9))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 1. values.N_AWGN: QPSK {q:.2f} dB, 16-QAM {b:.2f} dB at BER 1e-3; difference {b-q:.2f} dB (exact Gray expression; "about" because the curves are read by eye).</aside>')

    out.append(summary_slide(EB1, EB1, [
        ('Symbols', '<p class="lead" style="font-size:32px">A mapper turns $k$ bits into one point of a constellation: 1, 2 or 4 bits for BPSK, QPSK and 16-QAM.</p>'),
        ('Noise', '<p class="lead" style="font-size:32px">Noise smears each point into a cloud. Denser constellations overlap sooner.</p>'),
        ('SNR in dB', M('\\text{SNR (dB)} = 10\\,\\log_{10}(\\text{SNR})', 36)),
        ('BER curves', '<p class="lead" style="font-size:32px">In AWGN the BER falls like a waterfall. 16-QAM needs about 3.7 dB more than QPSK at $10^{-3}$.</p>')],
        'comparing modulations at the same SNR per symbol: 16-QAM then has 6 dB less energy per bit than BPSK. Compare at equal SNR per bit.'))
    return out
