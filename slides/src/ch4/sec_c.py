"""Chapter 4, Section 3: 'Many slow carriers' (Week 9, first part)."""
import math
from common import *

EB3 = 'Many slow carriers'
PAL = ['#1F5FBF', '#C8102E', '#1E7B4F', '#E9B824', '#6C8FD0', '#8A8FA8']


def chan_amp(f):
    """Linear gain of a two-path channel (echo of 0.7 two samples late) at normalised frequency f in 0..1 (1 = pi rad)."""
    w = f * math.pi
    return abs(1 + 0.7 * complex(math.cos(2 * w), -math.sin(2 * w)))


# ---------------------------------------------------------------- figures
def fig_split():
    W, H = 1640, 560
    x0, x1 = 400, 1560
    s = ''
    ch = lambda f: 230 - 130 * chan_amp(f) / 1.7
    # top: one wide band
    s += lab(30, 78, 'One fast stream', 30, 'start', RED, 700) + lab(30, 114, 'symbol time T', 26, 'start', INK, 600)
    s += f'<rect x="{x0}" y="30" width="{x1-x0}" height="200" fill="#FBE6E9" stroke="#FFFFFF" stroke-width="2"/>'
    pts = ' '.join(f'{x0 + (x1-x0)*i/200:.1f},{30 + 200 - 170 * chan_amp(i/200) / 1.7:.1f}' for i in range(201))
    s += f'<polyline points="{pts}" fill="none" stroke="{NAVY}" stroke-width="5"/>'
    s += lab(x1 - 20, 60, 'the channel is far from flat across the band', 24, 'end', RED, 700)
    # bottom: N subcarriers
    N = 24
    y0 = 300
    s += lab(30, y0 + 48, 'Many slow streams', 30, 'start', GREEN, 700) + lab(30, y0 + 84, f'symbol time 24 T', 26, 'start', INK, 600)
    bw = (x1 - x0) / N
    for k in range(N):
        f = (k + 0.5) / N
        hgt = 170 * chan_amp(f) / 1.7
        s += f'<rect x="{x0 + k*bw + 3:.1f}" y="{y0 + 200 - hgt:.1f}" width="{bw-6:.1f}" height="{max(hgt, 3):.1f}" fill="{GREEN}" fill-opacity="0.8"/>'
    pts = ' '.join(f'{x0 + (x1-x0)*i/200:.1f},{y0 + 200 - 170 * chan_amp(i/200) / 1.7:.1f}' for i in range(201))
    s += f'<polyline points="{pts}" fill="none" stroke="{NAVY}" stroke-width="4"/>'
    s += lab(x1 - 20, y0 + 30, 'each narrow band sees a nearly flat channel', 24, 'end', GREEN, 700)
    for yy in (230, 500):
        s += f'<line x1="{x0}" x2="{x1}" y1="{yy}" y2="{yy}" stroke="{INK}" stroke-width="2"/>'
    s += lab((x0 + x1) / 2, 546, 'frequency', 24, 'middle', GREY, 600)
    return svg(W, H, s, 'Top: one wide band with a channel curve with a deep notch in the middle. Bottom: the same band cut into 24 narrow subcarriers; in each narrow band the channel is almost constant, and only the subcarriers at the notch are weak', scale=0.97)


def fig_ortho():
    W, H = 1640, 540
    p = Plot(110, 120, 1400, 300, (-0.8, 6.8), (-0.3, 1.2), xt=[(k, f'f{k}' if k else 'f0') for k in range(6)], yt=[], xaxis_at=-0.3, tsize=24, grid=False)
    p.hline(0, color=GREY, dash='6 5', width=1.5)
    for k in range(6):
        p.curve(lambda f, k=k: sinc(f - k), max(k - 2.6, -0.8), min(k + 2.6, 6.8), n=500, color=PAL[k % len(PAL)], width=4)
    for k in range(6):
        p.dot(k, 1.0, PAL[k % len(PAL)], 9)
    p.vline(2, color=NAVY, dash='9 7', width=3, y0=-0.3, y1=1.2)
    s = p.svg() + lab(110, 40, 'At the peak of the third subcarrier, every other subcarrier is exactly zero.', 30, 'start', NAVY, 700)
    s += lab(110, 80, 'The subcarriers overlap, yet they do not disturb each other: they are orthogonal.', 28, 'start', INK, 600)
    return svg(W, H, s, 'Spectra of six subcarriers drawn as sinc-shaped curves in different colours, overlapping each other. The peak of each lies exactly at a zero of all the others', scale=0.97)


def fig_cycles():
    W, H = 1200, 520
    s = ''
    x0, x1 = 210, 1010
    for i, (k, col) in enumerate(((1, BLUE), (2, RED), (3, GREEN))):
        yc = 90 + i * 140
        s += lab(30, yc + 8, f'subcarrier {k}', 26, 'start', col, 700)
        s += f'<line x1="{x0}" x2="{x1}" y1="{yc}" y2="{yc}" stroke="{GREY}" stroke-width="1.5"/>'
        pts = ' '.join(f'{x0 + (x1-x0)*t/400:.1f},{yc - 50*math.cos(2*math.pi*k*t/400):.1f}' for t in range(401))
        s += f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="5"/>'
        s += lab(x1 + 14, yc + 8, f'{k} cycle{"s" if k > 1 else ""}', 26, 'start', col, 700)
    for xx in (x0, x1):
        s += f'<line x1="{xx}" x2="{xx}" y1="20" y2="440" stroke="{NAVY}" stroke-width="3" stroke-dasharray="8 7"/>'
    s += f'<line x1="{x0}" x2="{x1}" y1="470" y2="470" stroke="{NAVY}" stroke-width="3"/>' + arrowhead(x1, 470, 1, 0, NAVY) + arrowhead(x0, 470, -1, 0, NAVY)
    s += lab((x0 + x1) / 2, 505, 'one useful symbol time T', 28, 'middle', NAVY, 700)
    return svg(W, H, s, 'Three cosine waves with 1, 2 and 3 whole cycles inside one symbol time T; each starts and ends at the same phase', scale=0.97)


def fig_wifi(w=1000):
    W, H = 1000, 430
    N = 64
    s = ''
    x0, x1 = 30, 970
    bw = (x1 - x0) / N
    pilots = {-21, -7, 7, 21}
    for i in range(N):
        k = i - 32                                                  # subcarrier index -32 ... 31
        if k == 0 or k < -26 or k > 26: col, hh = '#D5D9E6', 60
        elif k in pilots: col, hh = RED, 170
        else: col, hh = BLUE, 170
        s += f'<rect x="{x0 + i*bw + 1.5:.1f}" y="{270 - hh}" width="{bw-3:.1f}" height="{hh}" fill="{col}"/>'
    s += f'<line x1="{x0}" x2="{x1}" y1="270" y2="270" stroke="{INK}" stroke-width="3"/>'
    for k in (-26, -7, 0, 7, 26):
        s += lab(x0 + (k + 32 + 0.5) * bw, 286, str(k).replace('-', '−'), 24, 'middle', GREY, 600)
    s += lab((x0 + x1) / 2, 330, 'subcarrier index (64 positions, 312.5 kHz apart)', 26, 'middle', GREY, 600)
    s += f'<rect x="30" y="12" width="26" height="26" fill="{BLUE}"/>' + lab(66, 34, '48 data', 28, 'start', INK, 700)
    s += f'<rect x="250" y="12" width="26" height="26" fill="{RED}"/>' + lab(286, 34, '4 pilots', 28, 'start', INK, 700)
    s += f'<rect x="30" y="52" width="26" height="26" fill="#D5D9E6"/>' + lab(66, 74, '12 unused (centre and band edges)', 28, 'start', INK, 700)
    return svg(W, H, s, 'Spectrum of an 802.11a Wi-Fi OFDM symbol: 64 positions, 48 data subcarriers in blue, 4 pilots in red at plus and minus 7 and plus and minus 21, and 12 unused positions in grey at the centre and band edges', scale=w / W)


def build():
    out = []
    out.append(opener(3, EB3, 'Instead of one fast stream, send many slow ones side by side.'))

    body = ('<div class="stage">' + fig_split()
            + '<p class="lead f" style="margin-top:8px">Cut the band into $N$ narrow pieces and send $N$ slow streams. Each stream has a symbol time <b>$N$ times longer</b>, so, with enough subcarriers, it is much longer than the delay spread (the rule of Section 1). This is <b>multicarrier modulation</b>.</p></div>')
    out.append(slide(EB3, 'Split the band', body, aside=f'Learns: multicarrier idea. A wide band with delay spread is frequency-selective; narrow subbands are flat (Chapter 2 coherence bandwidth). N subcarriers give symbol time N T, so the rule of thumb T_s >= 10 sigma is met once N is large enough. Channel curve: a two-path channel with an echo of 0.7 two samples late (sec_c.chan_amp), not the example channel of Section 2. N = 24 bars are drawn. Goldsmith 2005 Sec. 12.1.'))

    body = ('<div class="stage">' + fig_ortho()
            + '<p class="ann f" style="margin-top:6px">Each subcarrier has a sinc-shaped spectrum. If neighbours are spaced correctly, they can overlap and still be separated at the receiver. This packs more data into the band than keeping them apart.</p></div>')
    out.append(slide(EB3, 'Overlapping, yet orthogonal', body, aside=f'Learns: orthogonality. Spectrum of a rectangular symbol of length T is sinc((f - f0) T); at spacing 1/T the others are zero at each peak (values.subcarrier_peak_at_neighbour_zero, max {max(V.subcarrier_peak_at_neighbour_zero()):.1e}); inner products of subcarriers over one T are the identity matrix to 1e-9 (values.orthogonality).'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1200px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_cycles()}</div><div>'
            + '<div class="f">' + M('\\Delta f = \\dfrac{1}{T}', 64) + '</div>'
            + '<p class="lead f" style="font-size:30px;margin-top:20px">The <b>subcarrier spacing</b> is one over the useful symbol time $T$.</p>'
            + '<p class="ann f" style="margin-top:12px">Then each subcarrier fits a whole number of cycles in $T$, which is exactly what makes them orthogonal. A longer symbol means closer subcarriers.</p>'
            + '</div></div></div>')
    out.append(slide(EB3, 'Subcarrier spacing and symbol time', body, aside='Learns: subcarrier spacing = 1 / useful symbol time (Week 9 formula of the course plan). Whole cycles in T give zero inner product between different subcarriers. Goldsmith 2005 Sec. 12.2; Stanford EE359 L17.'))

    w = V.WIFI
    st = Steps()
    stmt = 'A Wi-Fi 802.11a/g channel is 20 MHz wide and uses a 64-point FFT. Its guard interval is 0.8 µs.'
    qs = [('a', 'Find the subcarrier spacing and the useful symbol time.', True), ('b', 'Find the full symbol time and the guard-interval share.', True), ('c', 'How many Mb/s with 64-QAM and code rate 3/4?', True)]
    sol = (solhead()
           + f'<div class="f" style="margin-top:6px">{fig_wifi(1000)}</div>'
           + f'<p class="ann f" style="margin-top:4px"><b>(a)</b> $\\Delta f = 20\\ \\text{{MHz}} / 64 = {w["df"]/1e3:.1f}$ kHz, so $T = 1/\\Delta f = {w["T"]*1e6:.1f}$ µs.</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(b)</b> $3.2 + 0.8 = {w["Tsym"]*1e6:.0f}$ µs per symbol; the guard interval takes {w["gi_share"]*100:.0f} %.</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(c)</b> $48 \\times 6 \\times \\tfrac34 / 4\\ \\mu s = {w["mbps"]:.0f}$ Mb/s.</p>')
    out.append(example(EB3, 'An OFDM Wi-Fi signal', 'Example 4', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.86))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 4. values.WIFI (IEEE 802.11-2020 Clause 17, 20 MHz OFDM PHY): spacing {w["df"]:.0f} Hz, T = {w["T"]*1e6:.2f} us, guard interval 0.8 us, symbol {w["Tsym"]*1e6:.1f} us, 48 data + 4 pilot subcarriers (52 of 64), occupied {w["occupied"]/1e6:.2f} MHz, 54 Mb/s in the 64-QAM rate-3/4 mode (asserted). Pilots at +-7 and +-21.</aside>')

    out.append(summary_slide(EB3, EB3, [
        ('Split the band', '<p class="lead" style="font-size:32px">$N$ slow carriers have symbols $N$ times longer; with enough of them, each sees an almost flat channel.</p>'),
        ('Orthogonal', '<p class="lead" style="font-size:32px">Subcarriers overlap in frequency but do not disturb each other, because each peak sits on the zeros of the others.</p>'),
        ('Spacing', M('\\Delta f = \\dfrac{1}{T}', 44) + '<p class="ann" style="margin-top:6px">Whole cycles in $T$.</p>'),
        ('Wi-Fi example', '<p class="lead" style="font-size:32px">20 MHz, 64 positions: 312.5 kHz spacing, 3.2 µs useful time, 4 µs with the guard interval.</p>')],
        'mixing up the useful symbol time $T$ with the full symbol time. The spacing uses $T$; the guard interval comes on top.'))
    return out
