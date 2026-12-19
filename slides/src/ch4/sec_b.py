"""Chapter 4, Section 2: 'Equalizers: zero-forcing and MMSE' (Week 8, second part)."""
import math
from common import *

EB2 = 'Equalizers: zero-forcing and MMSE'
HDB = lambda w=V.W: 20 * np.log10(V.freq_resp(V.H, w))
INV = lambda: -HDB()                                             # ideal inverse, in dB
G_ZF_DB = lambda: 20 * np.log10(V.freq_resp(V.G_ZF) + 1e-12)
G_MM_DB = lambda snr=20: 20 * np.log10(V.freq_resp(V.design(V.H, V.lin(snr))[0]) + 1e-12)
C_NONE = V.H
C_ZF = np.convolve(V.G_ZF, V.H)
C_MM = np.convolve(V.G_MM, V.H)
WT = [(0, '0'), (math.pi / 2, 'π/2'), (math.pi, 'π')]


def fpanel(x, y, w, h, series, yr=(-30, 30), title='', xlabel='frequency', ytk=(-20, 0, 20), xr=(0, math.pi), xt=None, sel=None):
    """Frequency-domain panel in dB; series is a list of (values over V.W, colour, width, dash)."""
    p = Plot(x, y, w, h, xr, yr, xt=xt or WT, yt=[(v, f'{v}'.replace('-', '−')) for v in ytk], xaxis_at=yr[0], grid=True, tsize=22)
    for vals, col, wd, dash in series:
        p.path([(a, float(b)) for a, b in zip(V.W, vals) if xr[0] <= a <= xr[1]], color=col, width=wd, dash=dash)
    s = p.svg()
    if title: s += lab(x + w / 2, y - 26, title, 28, 'middle', INK, 700)
    s += lab(x + w / 2, y + h + 68, xlabel, 24, 'middle', GREY, 600)
    return s, p


def stems(x, y, w, h, c, d, ymax=1.2, color=BLUE, title='', n=4, label_tap=True):
    """Stem plot of a combined response around its main tap index d."""
    ks = list(range(-n, n + 1))
    p = Plot(x, y, w, h, (-n - 0.7, n + 0.7), (-0.35, ymax), xt=[(k, str(k)) for k in ks], yt=[(0, '0'), (1, '1')], xaxis_at=-0.35, yaxis_at=-n - 0.7, tsize=22)
    p.hline(0, color=GREY, dash='6 5', width=1.5)
    for k in ks:
        i = d + k
        v = float(c[i]) if 0 <= i < len(c) else 0.0
        if abs(v) < 0.004: v = 0.0
        p.stem(k, v, color, r=7, width=4)
    s = p.svg() + lab(x + w / 2, y - 22, title, 28, 'middle', INK, 700) + lab(x + w / 2, y + h + 66, 'symbol positions around the main one', 24, 'middle', GREY, 600)
    return s


# ---------------------------------------------------------------- figures
def fig_idea():
    W, H = 1640, 520
    s = lab(80, 60, 'symbols', 28, 'middle', NAVY, 700)
    s += wire(130, 100, 270, 100) + box(270, 50, 330, 100, 'Channel', 34)
    s += wire(600, 100, 780, 100) + lab(690, 80, 'smeared', 24, 'middle', RED, 700)
    s += box(780, 50, 330, 100, 'Equalizer', 34, fill='#FFF8DC', stroke=GOLD)
    s += wire(1110, 100, 1280, 100) + lab(1195, 80, 'clean', 24, 'middle', GREEN, 700)
    s += box(1280, 50, 250, 100, 'Decision', 34) + wire(1530, 100, 1620, 100)
    # taps under the boxes
    def mini(cx, vals, col, name):
        t = lab(cx, 210, name, 26, 'middle', col, 700)
        base = 420
        t += f'<line x1="{cx-130}" x2="{cx+130}" y1="{base}" y2="{base}" stroke="{GREY}" stroke-width="2"/>'
        for i, v in enumerate(vals):
            xx = cx - 130 + 30 + i * (260 - 60) / max(len(vals) - 1, 1)
            t += f'<line x1="{xx:.1f}" x2="{xx:.1f}" y1="{base}" y2="{base - 150 * v:.1f}" stroke="{col}" stroke-width="7"/><circle cx="{xx:.1f}" cy="{base - 150 * v:.1f}" r="9" fill="{col}"/>'
        return t
    s += mini(435, [0.55, 1.0, 0.44], RED, 'echoes of the channel')
    s += mini(945, [0.1, -0.3, 0.9, -0.3, 0.1], GOLD, 'equalizer taps')
    s += mini(1405, [0.0, 1.0, 0.0], GREEN, 'ideal target: one spike')
    return svg(W, 450, s, 'Block diagram: symbols pass through the channel, which smears them with echoes, then through an equalizer filter, then to the decision. Under the boxes: the echoes of the channel, the taps of the equalizer and the combined response, which is a single spike', scale=0.97)


def fig_inverse():
    W, H = 1640, 520
    s1, _ = fpanel(110, 80, 400, 300, [(HDB(), BLUE, 5, None)], title='Channel', ytk=(-20, 0, 20))
    s2, _ = fpanel(660, 80, 400, 300, [(INV(), GOLD, 5, None)], title='Ideal inverse: 1 / channel', ytk=(-20, 0, 20))
    s3, _ = fpanel(1210, 80, 400, 300, [(HDB() + INV(), GREEN, 5, None)], title='Product: flat', ytk=(-20, 0, 20))
    s = s1 + s2 + s3 + lab(585, 245, '×', 60, 'middle', NAVY, 700) + lab(1135, 245, '=', 60, 'middle', NAVY, 700)
    s += lab(310, 36, 'a notch', 24, 'middle', RED, 700) if False else ''
    return svg(W, H, s, 'Three plots of gain in decibels against frequency. Left: a channel with one deep notch. Middle: the equalizer whose gain is one over the channel, with a tall peak at the notch. Right: their product, a flat line at zero decibels', scale=0.97)


def fig_zf_stems():
    W, H = 1640, 560
    s = stems(110, 90, 640, 300, C_NONE, 1, ymax=1.3, color=RED, title='Without equalizer') + stems(900, 90, 640, 300, C_ZF, V.D_ZF, ymax=1.3, color=GREEN, title='After zero-forcing (31 taps)')
    s += lab(430, 520, f'worst-case eye opening {eye_opening(C_NONE):.2f}', 28, 'middle', RED, 700) + lab(1220, 520, f'worst-case eye opening {eye_opening(C_ZF):.2f}', 28, 'middle', GREEN, 700)
    return svg(W, H, s, 'Two stem plots of the combined response of channel and equalizer at positions around the main symbol. Without equalizer there are echo stems of 0.5 and 0.4 next to the main one. After 31-tap zero-forcing the combined response is close to a single spike, with a small residual', scale=0.97)


def fig_noise():
    W, H = 1640, 520
    zf = G_ZF_DB()
    s, p = fpanel(110, 60, 900, 360, [(np.zeros_like(V.W), GREY, 4, '10 8'), (zf, RED, 5, None)], yr=(-30, 30), ytk=(-20, 0, 20), xlabel='frequency')
    s += lab(520, 272, 'noise before the equalizer', 26, 'start', GREY, 700)
    s += lab(190, 150, 'noise after zero-forcing', 26, 'start', RED, 700)
    ng = V.db(V.NOISE_GAIN['zf'][V.SNR_FIG])
    s += lab(1090, 110, 'Total noise power', 28, 'start', INK, 700) + lab(1090, 190, f'×{V.NOISE_GAIN["zf"][V.SNR_FIG]:.0f}', 90, 'start', RED, 700) + lab(1090, 240, f'({ng:.1f} dB more)', 32, 'start', RED, 700)
    s += lab(1090, 330, 'the equalizer pushes up noise', 26, 'start', INK, 600) + lab(1090, 364, 'where the channel was weakest', 26, 'start', INK, 600)
    s += lab(60, 40, 'noise level (dB)', 24, 'start', GREY, 600)
    return svg(W, H, s, 'Noise level in decibels against frequency. Before the equalizer the noise is flat. After zero-forcing the noise has a tall peak at the frequency of the channel notch, and its total power is about 17 times larger', scale=0.97)


def fig_mmse():
    W, H = 1640, 520
    s, p = fpanel(110, 60, 920, 360, [(INV(), GOLD, 4, '10 8'), (G_ZF_DB(), RED, 5, None), (G_MM_DB(20), GREEN, 5, None), (G_MM_DB(10), BLUE, 5, None)], yr=(-5, 25), ytk=(0, 10, 20), xlabel='frequency (zoom on the notch)', xr=(2.0, math.pi), xt=[(2.0, '2'), (2.5, '2.5'), (3.0, '3'), (math.pi, 'π')])
    s += lab(1070, 100, 'equalizer gain (dB)', 28, 'start', INK, 700)
    for i, (t, c) in enumerate((('ideal 1 / channel', GOLD), ('zero-forcing, 31 taps', RED), ('MMSE at 20 dB SNR', GREEN), ('MMSE at 10 dB SNR', BLUE))):
        s += f'<line x1="1070" x2="1120" y1="{150+i*48}" y2="{150+i*48}" stroke="{c}" stroke-width="6"/>' + lab(1136, 160 + i * 48, t, 26, 'start', INK, 600)
    s += lab(1070, 372, 'MMSE stops short of the peak:', 26, 'start', INK, 600) + lab(1070, 404, 'less noise, a little ISI left.', 26, 'start', INK, 600)
    return svg(W, H, s, 'Equalizer gain in decibels against frequency for four equalizers. The ideal inverse and the zero-forcing filter rise to a tall peak at the notch. The MMSE equalizers rise less, and the lower the SNR the lower the peak', scale=0.97)


def fig_eyes3():
    W, H = 1640, 540
    s = ''
    for i, (c, name, col) in enumerate(((C_NONE, 'No equalizer', RED), (C_ZF, 'Zero-forcing', GREEN), (C_MM, 'MMSE at 20 dB', BLUE))):
        x = 60 + i * 540
        s += lab(x + 240, 36, name, 30, 'middle', col, 700) + eye_svg(c, x, 60, 480, 330, BLUE, vmax=1.8)
        s += lab(x + 240, 430, f'eye opening {eye_opening(c):.2f}', 28, 'middle', col, 700)
    s += lab(820, 500, 'Noise is not drawn. Both equalizers open the eye; the next slides show what the noise does.', 26, 'middle', INK, 600)
    return svg(W, H, s, 'Three eye diagrams of the example channel without noise: no equalizer, nearly closed; zero-forcing, wide open; MMSE at 20 dB, open with some spread', scale=0.97)


def fig_ber(w=1000, h=620, marks=False):
    p = ber_axes(110, 40, w - 260, h - 130, xr=(0, 35), lo=-6, xstep=5, tsize=24)
    snr = V.SNR_GRID
    for k, col, dash in (('bound', GREY, '12 8'), ('none', RED, None), ('zf', GOLD, None), ('mmse', GREEN, None)):
        curve_xy(p, snr, V.BER[k], color=col, dash=dash)
    if not marks:
        p.text(7.6, -3.2, 'no ISI at all', 24, 'start', GREY, weight=700, dx=-170 if False else 0)
        p.text(31.3, -1.3, 'no equalizer', 24, 'end', RED, weight=700)
        p.text(25.0, -4.7, 'ZF', 26, 'start', GOLD, weight=700)
        p.text(15.5, -4.9, 'MMSE', 26, 'end', GREEN, weight=700)
    else:
        for k, col, dx, dy, anc in (('none', RED, 12, -14, 'start'), ('zf', GOLD, 12, -14, 'start'), ('mmse', GREEN, -12, -14, 'end'), ('bound', GREY, 12, -14, 'start')):
            readoff(p, V.N_BER[k], 1e-3, col, f'{V.N_BER[k]:.1f} dB', dx=dx, dy=dy, anchor=anc, size=22)
    return svg(w, h, p.svg(), 'Bit error rate against SNR for the example channel: without equalizer the curve lies far to the right; at a BER of 10 to the minus 3 both equalizers reduce the required SNR and MMSE gives the largest reduction; the dashed curve is the limit without ISI', scale=0.97)


def fig_burst():
    W, H = 1640, 420
    parts = V.GSM['burst'] + [V.GSM['guard']]
    names = ['tail', 'data', '', 'training', '', 'data', 'tail', 'guard']
    cols = [GREY, '#9FB6E3', GREY, GOLD, GREY, '#9FB6E3', GREY, '#E1E4EE']
    tot = sum(parts); x0, wd = 40, 1560
    s = ''; x = x0
    for v, n, c in zip(parts, names, cols):
        ww = wd * v / tot
        s += f'<rect x="{x:.1f}" y="120" width="{ww:.1f}" height="110" fill="{c}" stroke="#FFFFFF" stroke-width="3"/>'
        if n and ww > 60: s += lab(x + ww / 2, 185, n, 28 if n != 'training' else 30, 'middle', INK, 700)
        s += lab(x + ww / 2, 262, f'{v:g}' if v > 1 else '', 24, 'middle', INK, 600) if v > 1 else ''
        x += ww
    s += lab(40, 60, 'One GSM time slot: 148 burst bits + 8.25 guard periods = 0.577 ms', 30, 'start', NAVY, 700)
    tx = x0 + wd * sum(parts[:3]) / tot
    s += f'<line x1="{tx + wd*26/tot/2:.1f}" x2="{tx + wd*26/tot/2:.1f}" y1="230" y2="300" stroke="{GOLD}" stroke-width="4"/>'
    s += lab(tx + wd * 26 / tot / 2, 345, 'the receiver knows these 26 bits in advance', 28, 'middle', INK, 700)
    s += lab(tx + wd * 26 / tot / 2, 385, 'and compares them with what arrives', 28, 'middle', INK, 600)
    return svg(W, H, s, 'Structure of a GSM normal burst: 3 tail bits, 57 data bits, 1 flag bit, a 26-bit training sequence in the middle, 1 flag bit, 57 data bits, 3 tail bits and a guard of 8.25 bit periods', scale=0.97)


def fig_span(w=1000, h=520):
    names = [n for n, _ in V.RATES]
    vals = [V.SPAN[n] for n in names]
    p = Plot(110, 30, w - 190, h - 130, (0, 4), (0, 3), xname='', yname='', xt=[], yt=[], xaxis_at=0, tsize=22)
    s = p.svg()
    ymax = math.log10(1000)
    bw = 150
    for i, (n, v) in enumerate(zip(names, vals)):
        cx = 110 + (i + 0.5) * (w - 190) / 4
        hh = (math.log10(v) + 0.3) / (3.3) * (h - 130)
        s += f'<rect x="{cx-bw/2:.1f}" y="{30 + (h-130) - hh:.1f}" width="{bw}" height="{hh:.1f}" fill="{BLUE if v < 100 else RED}" fill-opacity="0.85"/>'
        s += lab(cx, 30 + (h - 130) - hh - 12, str(v), 34, 'middle', INK, 700)
        s += lab(cx, h - 62, ('GSM', '5 Msym/s', '20 Msym/s', '100 Msym/s')[i], 24, 'middle', INK, 600)
    s += lab(110, 18, 'symbol intervals reached by 5 µs of echoes (log scale)', 26, 'start', NAVY, 700)
    return svg(w, h, s, 'Bar chart on a log scale of how many symbol intervals 5 microseconds of echoes span: 2 at the GSM symbol rate, 25 at 5 megasymbols per second, 100 at 20 and 500 at 100 megasymbols per second', scale=0.97)


def fig_demo_eq():
    W, H = 1620, 580
    s = f'<rect x="4" y="4" width="{W-8}" height="{H-8}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    s2, _ = fpanel(70, 80, 560, 300, [(HDB(), BLUE, 4, None), (G_ZF_DB(), GOLD, 4, None), (G_MM_DB(20), GREEN, 4, None)], yr=(-30, 30), ytk=(-20, 0, 20), title='Channel and equalizers (dB)')
    p = ber_axes(900, 80, 560, 300, xr=(0, 35), lo=-6, xstep=10, tsize=22, xlabel='SNR per symbol (dB)')
    for k, col, dash in (('bound', GREY, '12 8'), ('none', RED, None), ('zf', GOLD, None), ('mmse', GREEN, None)):
        curve_xy(p, V.SNR_GRID, V.BER[k], color=col, width=3.5, dash=dash)
    p.dot(20, math.log10(V.BER['mmse'][20]), NAVY, 9)
    s += s2 + p.svg() + lab(1180, 54, 'BER at the chosen SNR', 28, 'middle', INK, 700)
    for i, (t, v) in enumerate((('notch depth', 0.7), ('SNR', 0.57))):
        y = 530
        xx = 70 + i * 620
        s += lab(xx, y, t, 24, 'start', INK, 600) + f'<rect x="{xx+170}" y="{y-14}" width="360" height="10" rx="5" fill="#D5D9E6"/><circle cx="{xx+170+360*v:.0f}" cy="{y-9}" r="14" fill="{NAVY}"/>'
    return svg(W, H, s, 'Mock-up of the equalizer demo: a plot of channel and equalizer gains, a plot of BER curves, and two sliders for notch depth and SNR', scale=0.76)


def build():
    out = []
    out.append(opener(2, EB2, 'An equalizer is a filter that undoes the channel. Two designs show the trade-off.'))

    body = ('<div class="stage">' + fig_idea()
            + '<p class="lead f" style="margin-top:10px">An <b>equalizer</b> sits between the channel and the decision. It is tuned so that the echoes of the channel cancel and each symbol arrives alone.</p>'
            + '<p class="ann f" style="margin-top:8px">It must <b>know the channel</b>. Later in this section: how the receiver learns it.</p></div>')
    out.append(slide(EB2, 'The idea: undo the channel', body, aside='Learns: an equalizer is a linear filter after the front end that approximately inverts the channel; it needs channel knowledge. Linear equalization: Goldsmith 2005 Sec. 11.4; NYU Digital Comm Unit 08 slide Linear Equalization. Tap values in the drawing are illustrative.'))

    body = ('<div class="stage">' + fig_inverse()
            + '<p class="lead f" style="margin-top:8px">In the frequency view, an <b>ideal inverse</b> has a gain of <b>one over the channel gain at every frequency</b> (and undoes the phase too). Where the channel is weak, the equalizer is strong, and the product is flat.</p>'
            + '<p class="ann f" style="margin-top:6px">With the phase also undone, the combined response is a single delayed pulse: no ISI. Example channel: echoes of 0.5 and 0.4 of the main path, one symbol apart; the notch is 25.6 dB deep.</p></div>')
    out.append(slide(EB2, 'The channel and its inverse', body, aside=f'Learns: equalization as inversion in the frequency domain (G = 1/H). Channel h = {np.round(V.H, 3).tolist()} (values.H, unit energy), notch {V.NOTCH_DB:.1f} dB below the strongest frequency (values.NOTCH_DB). Plots are 20 log10 |H(w)|, its negative and their sum (ideal inverse, no finite length).'))

    body = ('<div class="stage">' + fig_zf_stems()
            + '<p class="lead f" style="margin-top:8px"><b>Zero-forcing (ZF)</b> uses the full inverse. It forces the ISI to zero: the combined response becomes a single spike.</p>'
            + f'<p class="ann f" style="margin-top:6px">The ideal ZF filter would be exact; the 31-tap filter drawn here is a close approximation (the leftovers add up to {V.RESID["zf"]*100:.1f} % of the main tap). The price follows on the next slide.</p></div>')
    out.append(slide(EB2, 'Zero-forcing', body, aside=f'Learns: ZF removes ISI by forcing the combined response to a spike. values.design(H, None): least-squares inverse with 31 taps; worst-case eye opening {eye_opening(C_NONE):.2f} before, {eye_opening(C_ZF):.3f} after; sum of absolute off-peak taps relative to the peak {V.RESID["zf"]:.3f} (values.RESID). Ideal infinite-length ZF has zero residual.'))

    body = ('<div class="stage">' + fig_noise()
            + '<p class="lead f" style="margin-top:6px">Zero-forcing also <b>boosts the noise</b>. At the notch the equalizer has a huge gain, and it amplifies the noise there along with the weak signal.</p>'
            + f'<p class="ann f" style="margin-top:6px">At 20 dB SNR the 31-tap ZF filter raises the total noise power by {V.db(V.NOISE_GAIN["zf"][20]):.1f} dB. A deeper notch makes it worse.</p></div>')
    out.append(slide(EB2, 'Zero-forcing boosts the noise', body, aside=f'Learns: noise enhancement. Noise power gain = sum of squared taps (values.NOISE_GAIN): ZF {V.NOISE_GAIN["zf"][20]:.1f} ({V.db(V.NOISE_GAIN["zf"][20]):.1f} dB), MMSE at 20 dB {V.NOISE_GAIN["mmse"][20]:.1f} ({V.db(V.NOISE_GAIN["mmse"][20]):.1f} dB). The red curve is 20 log10 |G(w)| of the realised ZF filter, which is also the gain of the noise power spectrum in dB (the output noise spectrum is |G|^2 times the input spectrum).', k=0.97))

    body = ('<div class="stage">' + fig_mmse()
            + '<p class="lead f" style="margin-top:6px"><b>MMSE</b> (minimum mean-square error) balances two errors: the ISI left over and the noise let in. It does <b>not</b> invert where the channel is weak.</p>'
            + f'<p class="ann f" style="margin-top:6px">At high SNR MMSE looks like ZF; at low SNR it holds back. At 20 dB the noise gain is {V.db(V.NOISE_GAIN["mmse"][20]):.1f} dB against {V.db(V.NOISE_GAIN["zf"][20]):.1f} dB for ZF, and a little ISI stays.</p></div>')
    out.append(slide(EB2, 'MMSE: a fair compromise', body, aside=f'Learns: MMSE trades residual ISI against noise (Wiener filter, values.design(H, snr)). Gains in dB for snr 10 and 20 dB; MMSE residual ISI at 20 dB: {V.RESID["mmse"]:.2f} of the peak (values.RESID). Goldsmith 2005 Sec. 11.4.2.'))

    body = ('<div class="stage">' + fig_eyes3()
            + '<p class="lead f" style="margin-top:6px">Without an equalizer the eye is nearly shut. Both equalizers open it.</p></div>')
    out.append(slide(EB2, 'Eye before and after', body, st='Simulated', aside=f'Learns: the eye of the example channel before and after equalization (Week 8 visual of the course plan). Noise-free; eye opening = worst-case height relative to the main tap: none {eye_opening(C_NONE):.2f}, ZF {eye_opening(C_ZF):.2f}, MMSE at 20 dB {eye_opening(C_MM):.2f} (common.eye_opening). MMSE keeps some ISI on purpose; with noise it still wins (next slides).'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1020px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_ber()}</div><div>'
            + '<p class="lead" style="font-size:30px">On this channel, MMSE needs <b>less SNR</b> than ZF for the same error rate, and both are far from the limit without ISI.</p>'
            + li('The deep notch makes inversion amplify noise, so both equalizers need more SNR than the ISI-free dashed curve.')
            + li('Without an equalizer the BER falls very slowly.')
            + li('ZF and MMSE come closer as the SNR rises.')
            + '</div></div></div>')
    out.append(slide(EB2, 'ZF against MMSE in numbers', body, aside=f'Learns: BER of BPSK with symbol-by-symbol detection on h = {np.round(V.H,3).tolist()} (values.BER). 31-tap equalizers designed for each SNR. Averaged exactly over the noise and by Monte Carlo over the ISI pattern; one point also checked by a direct simulation with noise (values.py). The statement that MMSE beats ZF is made for this channel and these curves only.'))

    st = Steps()
    stmt = 'The link uses BPSK on the example channel. The target is a bit error rate of $10^{-3}$.'
    qs = [('a', 'Read the SNR that each receiver needs.', True), ('b', 'How much SNR does the equalizer save compared with none?', True)]
    sol = (solhead()
           + f'<div class="f" style="margin-top:10px">{fig_ber(900, 540, True)}</div>'
           + f'<p class="ann f" style="margin-top:6px"><b>(a)</b> None ≈ {V.N_BER["none"]:.0f} dB, ZF ≈ {V.N_BER["zf"]:.0f} dB, MMSE ≈ {V.N_BER["mmse"]:.0f} dB. Without ISI: {V.N_BER["bound"]:.1f} dB.</p>'
           + f'<p class="ann f" style="margin-top:6px"><b>(b)</b> {V.N_BER["none"]:.0f} − {V.N_BER["mmse"]:.0f} ≈ <b>{V.N_BER["none"]-V.N_BER["mmse"]:.0f} dB</b> saved with MMSE ({V.N_BER["none"]-V.N_BER["zf"]:.0f} dB with ZF).</p>')
    out.append(example(EB2, 'How much SNR does the equalizer save?', 'Example 2', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.82))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 2. values.N_BER at BER 1e-3 (interpolated on a 1 dB grid): none {V.N_BER["none"]:.2f}, ZF {V.N_BER["zf"]:.2f}, MMSE {V.N_BER["mmse"]:.2f}, no ISI {V.N_BER["bound"]:.2f} dB. Readings from the plot within 1 dB are accepted.</aside>')

    body = ('<div class="stage">' + fig_burst()
            + '<p class="lead f" style="margin-top:8px">The receiver learns the channel from a <b>training sequence</b>: bits that the transmitter and the receiver both know. A GSM normal burst has 26 of them in the middle.</p>'
            + '<p class="ann f" style="margin-top:6px">The receiver compares what arrives with what was sent, finds the echoes, and sets the equalizer. A GSM time slot lasts 0.58 ms and eight slots make a 4.6 ms frame, so the equalizer is set again in every burst and follows the channel as it changes (Chapter 2: coherence time). LTE and 5G NR use known reference symbols in the grid for the same purpose.</p></div>')
    out.append(slide(EB2, 'Training sequences', body, aside=f'Learns: training sequences. GSM normal burst: 3 + 57 + 1 + 26 + 1 + 57 + 3 = {V.GSM["bits"]} bits plus 8.25 guard periods = {V.GSM["period"]} bit periods = {V.GSM["burst_time"]*1e3:.3f} ms at 270.833 kbit/s (values.GSM; 3GPP TS 45.001 and 45.002). Training share {V.GSM["train_share"]*100:.0f} % of the burst bits.'))

    sp = V.SPAN
    stmt = 'The echoes of a channel last 5 µs. A single-carrier link runs at four symbol rates (GSM at 270.8 ksymbol/s and three assumed rates).'
    qs = [('a', 'How many symbol intervals do the echoes span at each rate?', True), ('b', 'What does that say about the equalizer?', True)]
    sol = (solhead()
           + f'<div class="f" style="margin-top:8px">{fig_span(900, 470)}</div>'
           + '<p class="ann f" style="margin-top:6px"><b>(a)</b> Divide 5 µs by the symbol time and round up: 1.35 → 2, then 25, 100 and 500 symbol intervals.</p>'
           + '<p class="ann f" style="margin-top:6px"><b>(b)</b> A longer channel memory usually calls for a longer equalizer; the exact length depends on the design. Hundreds of taps, updated as the channel changes, are a heavy load.</p>')
    out.append(example(EB2, 'How many symbols do the echoes span?', 'Example 3', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.82))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 3. values.SPAN = {sp} (ceil of 5 us divided by the symbol time). This is the channel memory in symbols; the equalizer length needed in practice depends on the channel, the SNR and the design (a longer memory usually calls for a longer equalizer). Goldsmith 2005 Sec. 11.1.</aside>')

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_demo_eq()}</div><div>'
            + '<p class="lead" style="font-size:30px">Run <b>demos/ch4_equalizer.py</b>.</p>'
            + li('Deepen the notch: how does the ZF gain change?')
            + li('Lower the SNR: which equalizer holds up?')
            + li('Read the BER at your SNR.')
            + '</div></div></div>')
    out.append(slide(EB2, 'Equalizer', body, st='Demo', aside='Demo slide. Answers: a deeper notch raises the ZF peak and its noise gain; at low SNR MMSE has the lower BER; at high SNR ZF and MMSE give nearly the same BER.'))

    out.append(summary_slide(EB2, EB2, [
        ('The idea', '<p class="lead" style="font-size:32px">An equalizer is a filter tuned to the channel. The ideal inverse has a gain of one over the channel gain.</p>'),
        ('ZF and MMSE', '<p class="lead" style="font-size:32px">An ideal ZF removes all ISI but boosts noise at weak frequencies. MMSE balances ISI and noise; on our channel it needs less SNR.</p>'),
        ('Training', '<p class="lead" style="font-size:32px">The receiver learns the channel from known symbols in every burst, such as the 26 bits of a GSM normal burst.</p>'),
        ('The limit', '<p class="lead" style="font-size:32px">At high symbol rates the echoes span hundreds of symbols, and a longer memory usually calls for a longer equalizer.</p>')],
        'believing that more equalizer gain is always better. Gain where the channel is weak amplifies the noise as well as the signal.'))
    return out
