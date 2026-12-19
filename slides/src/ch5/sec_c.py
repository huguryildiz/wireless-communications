"""Chapter 5, Section 3: 'Code division multiple access' (Week 11, first part)."""
import math
from common import *

EB3 = 'Code division multiple access'
W8 = V.W8


def code_strip(x, y, code, cw, col, h=34):
    """A row of chips drawn as black or coloured squares: +1 filled, -1 open."""
    s = ''
    for i, c in enumerate(code):
        s += f'<rect x="{x+i*cw}" y="{y}" width="{cw-3}" height="{h}" fill="{col if c > 0 else "#FFFFFF"}" stroke="{col}" stroke-width="2.5"/>'
    return s


def fig_share():
    W, H = 1640, 520
    s = lab(20, 36, 'Same band, same time', 30, 'start', NAVY, 700)
    base = 440
    s += f'<line x1="40" x2="900" y1="{base}" y2="{base}" stroke="{INK}" stroke-width="2.5"/>' + arrowhead(908, base, 1, 0) + lab(900, base + 40, 'frequency', 26, 'end', GREY, 600)
    for k in range(3):
        d = [(40 + 40 + i * 8, base - (90 + 12 * k) * math.exp(-((i * 8 - 400) / 330) ** 2 * 1.2)) for i in range(0, 104)]
        pts = ' '.join(f'{a:.1f},{b:.1f}' for a, b in d)
        s += f'<polygon points="{d[0][0]:.1f},{base} {pts} {d[-1][0]:.1f},{base}" fill="{U[k]}" fill-opacity="0.35" stroke="{U[k]}" stroke-width="3.5"/>'
    s += lab(470, 120, 'three users on top of each other', 28, 'middle', INK, 700)
    s += lab(1000, 36, 'Each has its own code', 30, 'start', NAVY, 700)
    for k in range(3):
        y = 90 + k * 110
        s += lab(1000, y + 28, f'user {k+1}', 28, 'start', U[k], 700) + code_strip(1130, y, W8[[1, 2, 4][k]], 50, U[k])
    s += lab(1000, 430, 'Receiver of user 1 multiplies by code 1:', 26, 'start', INK, 600) + lab(1000, 466, 'user 1 is restored, the others stay noise-like.', 26, 'start', INK, 600)
    return svg(W, H, s, 'Left: three user spectra drawn on top of each other in the same band. Right: each user has a different code, shown as a row of filled and open squares', scale=0.97)


def fig_walsh():
    W, H = 1640, 560
    s = lab(20, 36, 'Walsh codes of length 8', 28, 'start', NAVY, 700) + lab(300, 36, '(filled = +1, open = −1)', 24, 'start', GREY, 600)
    cw = 46
    for r in range(8):
        hl = r in (1, 2)
        col = (U[0] if r == 1 else U[1]) if hl else GREY
        s += lab(20, 100 + r * 56 + 26, f'code {r+1}', 24, 'start', col, 700 if hl else 400) + code_strip(120, 100 + r * 56, W8[r], cw, col if hl else '#8A8FA8', 40)
    # product of code 2 and code 3
    x1 = 640
    s += lab(x1, 36, 'Multiply two different codes, chip by chip', 28, 'start', NAVY, 700)
    for i, (nm, code, col) in enumerate((('code 2', W8[1], U[0]), ('code 3', W8[2], U[1]), ('product', W8[1] * W8[2], NAVY))):
        y = 90 + i * 70
        s += lab(x1, y + 28, nm, 26, 'start', col, 700) + code_strip(x1 + 130, y, code, cw, col)
    s += lab(x1 + 130 + 8 * cw + 20, 90 + 2 * 70 + 28, '→ sum = 0', 30, 'start', GREEN, 700)
    s += lab(x1, 340, 'Multiply a code by itself', 28, 'start', NAVY, 700)
    for i, (nm, code, col) in enumerate((('code 2', W8[1], U[0]), ('product', W8[1] * W8[1], NAVY))):
        y = 370 + i * 70
        s += lab(x1, y + 28, nm, 26, 'start', col, 700) + code_strip(x1 + 130, y, code, cw, col)
    s += lab(x1 + 130 + 8 * cw + 20, 370 + 70 + 28, '→ sum = 8', 30, 'start', RED, 700)
    s += lab(x1 + 130, 540, 'sum of the product = how well the codes match', 24, 'start', GREY, 600)
    return svg(W, H, s, 'Left: the eight Walsh codes of length eight as rows of filled and open squares. Right: the product of two different codes sums to zero; a code times itself sums to eight', scale=0.97)


def fig_two_users():
    W, H = 1640, 570
    x0, w = 340, 1240
    n = 8
    tx = V.TX2
    nb = len(V.BITS1)
    s = ''
    rows = [(70, 'User 1 sends (code 2)', np.concatenate([b * W8[1] for b in V.BITS1]), U[0], 52), (190, 'User 2 sends (code 3)', np.concatenate([b * W8[2] for b in V.BITS2]), U[1], 52), (320, 'On the air = sum', tx, NAVY, 90)]
    for yc, name, v, col, amp in rows:
        s += lab(20, yc + 8, name, 27, 'start', col, 700) + zero_line(x0, yc, w) + wave_path(x0, yc, w, amp, list(v / (2 if amp == 90 else 1)), col, 4)
    # bit decisions of user 1 and user 2
    yc = 470
    s += lab(20, yc + 8, 'After despreading', 27, 'start', INK, 700) + lab(20, yc + 40, 'sum per bit', 27, 'start', INK, 700)
    for k in range(nb):
        for u, (code, col, bits) in enumerate(((W8[1], U[0], V.BITS1), (W8[2], U[1], V.BITS2))):
            val = float(np.dot(tx[k * n:(k + 1) * n], code))
            xa = x0 + w * k / nb + 40 + u * 400 / 2.2
            s += f'<rect x="{xa:.1f}" y="{yc - 20 - (val/8)*34 if val>0 else yc - 20:.1f}" width="60" height="{abs(val)/8*34:.1f}" fill="{col}"/>'
            s += lab(xa + 30, yc - 20 - (val / 8) * 34 - 8 if val > 0 else yc - 20 + abs(val) / 8 * 34 + 26, f'{val:+.0f}'.replace('-', '−'), 24, 'middle', col, 700)
    s += zero_line(x0, yc - 20, w)
    for k in range(nb + 1):
        x = x0 + w * k / nb
        s += f'<line x1="{x:.1f}" x2="{x:.1f}" y1="30" y2="530" stroke="#D5D9E6" stroke-width="2" stroke-dasharray="6 6"/>'
    s += lab(x0 + 40, 556, 'blue = code 2', 24, 'start', U[0], 700) + lab(x0 + 240, 556, 'red = code 3', 24, 'start', U[1], 700) + lab(x0 + 620, 556, 'signs match the bits each user sent: + − +  and  + + −', 24, 'start', INK, 600)
    return svg(W, H, s, 'Waveforms of two users spread with different Walsh codes, their sum, and the per-bit sums after despreading with code 1 (blue bars) and code 2 (red bars). The signs reproduce each user bits, and the other user cancels exactly', scale=0.97)


def fig_nearfar():
    W, H = 1640, 570
    s = lab(20, 36, 'Without power control', 30, 'start', RED, 700)
    # layout: base station triangle in the middle of the left panel
    bs = (330, 250)
    s += f'<polygon points="{bs[0]},{bs[1]-50} {bs[0]-34},{bs[1]+30} {bs[0]+34},{bs[1]+30}" fill="{NAVY}"/>' + lab(bs[0], bs[1] + 66, 'base station', 24, 'middle', NAVY, 700)
    for (x, y, name, col, r_) in ((170, 250, 'near', U[1], 160), (540, 250, 'far', U[0], 230)):
        s += f'<circle cx="{x}" cy="{y}" r="22" fill="{col}"/>' + lab(x, y + 56, f'{name} phone', 24, 'middle', col, 700)
    s += f'<line x1="{170+22}" x2="{bs[0]-40}" y1="250" y2="250" stroke="{U[1]}" stroke-width="7"/>' + f'<line x1="{540-22}" x2="{bs[0]+40}" y1="250" y2="250" stroke="{U[0]}" stroke-width="2.5" stroke-dasharray="8 8"/>'
    # bars
    def bars(x0, vals, title):
        s_ = lab(x0 + 180, 150, title, 26, 'middle', INK, 700)
        for i, (v, col, nm) in enumerate(vals):
            s_ += f'<rect x="{x0+i*200+30}" y="{440-v*2.6:.1f}" width="120" height="{v*2.6:.1f}" fill="{col}"/>' + lab(x0 + i * 200 + 90, 476, nm, 24, 'middle', col, 700)
        s_ += f'<line x1="{x0}" x2="{x0+400}" y1="440" y2="440" stroke="{INK}" stroke-width="2.5"/>'
        return s_
    s += bars(700, ((100, U[1], 'near'), (2, U[0], 'far')), 'power at the base station')
    s += lab(1150, 36, 'With power control', 30, 'start', GREEN, 700)
    s += lab(1150, 80, 'The base station sends "up" or', 25, 'start', INK, 600) + lab(1150, 112, '"down" commands, often.', 25, 'start', INK, 600)
    s += bars(1150, ((30, U[1], 'near'), (30, U[0], 'far')), 'power at the base station')
    s += lab(1150, 530, f'IS-95: {V.IS95["pc"]} per second.', 26, 'start', NAVY, 700) + lab(1150, 562, f'WCDMA: {V.WCDMA["pc"]} per second.', 26, 'start', NAVY, 700)
    return svg(W, H, s, 'Left: a base station with a near phone and a far phone. Without power control the near phone arrives far stronger than the far phone and drowns it. Right: with power control both arrive at the same power', scale=0.97)


def fig_users_ber():
    W, H = 1640, 600
    p = Plot(130, 40, 860, 440, (0, 64), (-5, -0.5), xname='users', yname='BER', xt=[(0, '0'), (16, '16'), (32, '32'), (48, '48'), (64, '64')], yt=[(-5, '10⁻⁵'), (-4, '10⁻⁴'), (-3, '10⁻³'), (-2, '10⁻²'), (-1, '10⁻¹')], xaxis_at=-5, grid=True)
    cols = {16: RED, 32: GREEN, 64: BLUE}
    for N, col in cols.items():
        pts = [(K, math.log10(V.ber_gauss(N, K))) for K in range(1, N + 1)]
        p.path(pts, color=col, width=4.5)
        for K, b, g in V.SIM[N]:
            if b > 0: p.dot(K, math.log10(b), col, 6)
    p.hline(-2, color=GREY, dash='8 6', width=2)
    for N, col in cols.items():
        p.text(N, math.log10(V.ber_gauss(N, N)), f'N = {N}', 26, 'end', col, dx=-10, dy=-16 if N != 16 else 30, weight=700)
    s = p.svg() + lab(560, 548, 'number of users in the cell sharing one band', 26, 'middle', INK, 600)
    x1 = 1130
    s += lab(x1, 70, 'Dots: simulation. Lines: estimate.', 26, 'start', GREY, 600)
    s += lab(x1, 130, 'N = spreading factor (chips per bit)', 26, 'start', INK, 700)
    s += lab(x1, 200, 'BER of 10⁻² is reached at', 26, 'start', NAVY, 700)
    for i, N in enumerate((16, 32, 64)):
        s += lab(x1 + 20, 244 + i * 40, f'N = {N}: about {V.K_AT[N]} users', 28, 'start', cols[N], 700)
    s += lab(x1, 400, 'Every added user raises the noise', 26, 'start', INK, 600) + lab(x1, 434, 'for everybody a little.', 26, 'start', INK, 600)
    s += lab(x1, 484, 'No hard limit: the quality fades.', 26, 'start', INK, 700)
    return svg(W, H, s, 'Bit error rate against the number of users for spreading factors 16, 32 and 64 at 10 dB signal-to-noise ratio. The error rate rises gradually with each added user. At 10 to the minus two the supported users are about 3, 5 and 9', scale=0.97)


def fig_channelization():
    W, H = 1640, 400
    s = ''
    def bx(x, y, w, h, t, col=NAVY, fill='#FFFFFF', size=28):
        return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}" stroke="{col}" stroke-width="3"/>' + lab(x + w / 2, y + h / 2 + 10, t, size, 'middle', col, 700)
    s += bx(20, 100, 230, 90, 'data bits') + wire(250, 145, 330, 145)
    s += f'<circle cx="355" cy="145" r="26" fill="#FFFFFF" stroke="{BLUE}" stroke-width="3"/>' + lab(355, 157, '×', 36, 'middle', BLUE, 700)
    s += bx(235, 0, 240, 70, 'channelization', BLUE, '#EEF2FA', 26) + f'<line x1="355" x2="355" y1="70" y2="119" stroke="{BLUE}" stroke-width="3"/>' + arrowhead(355, 119, 0, 1, BLUE)
    s += wire(381, 145, 560, 145)
    s += f'<circle cx="585" cy="145" r="26" fill="#FFFFFF" stroke="{RED}" stroke-width="3"/>' + lab(585, 157, '×', 36, 'middle', RED, 700)
    s += bx(500, 0, 170, 70, 'scrambling', RED, '#FBE6E9', 26) + f'<line x1="585" x2="585" y1="70" y2="119" stroke="{RED}" stroke-width="3"/>' + arrowhead(585, 119, 0, 1, RED)
    s += wire(611, 145, 720, 145) + bx(720, 100, 230, 90, 'chips on air', NAVY, '#FFFFFF')
    s += lab(1010, 70, 'Channelization (Walsh or OVSF)', 28, 'start', BLUE, 700) + lab(1010, 106, 'separates users or channels of one cell.', 26, 'start', INK, 600)
    s += lab(1010, 168, 'Scrambling (PN or Gold)', 28, 'start', RED, 700) + lab(1010, 204, 'separates cells (downlink) or users (uplink).', 26, 'start', INK, 600)
    s += lab(20, 280, 'Channelization uses ±1 chips; scrambling codes can be complex. The chip rate is 3.84 Mchip/s in WCDMA.', 27, 'start', NAVY, 700)
    return svg(W, H, s, 'Block diagram: data bits multiplied by a channelization code and then by a scrambling code give the chips sent on the air', scale=0.97)


def fig_tree():
    """OVSF code tree down to spreading factor 8, one code allocated."""
    W, H = 860, 480
    s = ''
    lv = [1, 2, 4, 8]
    pos = {}
    ys = [40, 150, 260, 370]
    for d, n in enumerate(lv):
        for i in range(n):
            x = 20 + (i + 0.5) * (680 / n)
            pos[(d, i)] = (x, ys[d])
    alloc = (2, 1)                                              # SF 4, index 1
    def blocked(d, i):
        ad, ai = alloc
        if d > ad: return i // (2 ** (d - ad)) == ai
        if d < ad: return ai // (2 ** (ad - d)) == i
        return False
    for d in range(3):
        for i in range(lv[d]):
            for j in (2 * i, 2 * i + 1):
                (x1, y1), (x2, y2) = pos[(d, i)], pos[(d + 1, j)]
                s += f'<line x1="{x1:.1f}" x2="{x2:.1f}" y1="{y1+28}" y2="{y2-28}" stroke="{GREY}" stroke-width="2.5"/>'
    for (d, i), (x, y) in pos.items():
        if (d, i) == alloc: fill, tc, st = RED, '#FFFFFF', RED
        elif blocked(d, i): fill, tc, st = '#E1E4EE', GREY, GREY
        else: fill, tc, st = '#FFFFFF', NAVY, NAVY
        wd = min(110, 680 / lv[d] - 14)
        s += f'<rect x="{x-wd/2:.1f}" y="{y-28}" width="{wd:.1f}" height="56" fill="{fill}" stroke="{st}" stroke-width="3"/>' + lab(x, y + 9, f'C{lv[d]},{i}', 24, 'middle', tc, 700)
    for d, n in enumerate(lv):
        s += lab(730, ys[d] + 8, f'SF {n}', 26, 'start', NAVY, 700)
        s += lab(980, ys[d] + 8, f'{V.sym_rate(n)/1e3:g}' if n > 1 else '', 22, 'end', GREY, 600) if False else ''
    s += lab(20, 460, 'red: in use. Grey: blocked (same branch). White: free.', 24, 'start', INK, 600)
    return svg(W, H, s, 'Code tree. One code at spreading factor 4 is in use, drawn red. Its parent codes above and its child codes below are grey because they cannot be used at the same time. All other codes are free', scale=0.85)


def fig_demo_cdma():
    W, H = 1620, 580
    s = f'<rect x="4" y="4" width="{W-8}" height="{H-8}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/>'
    p = Plot(140, 80, 620, 330, (0, 32), (-4, -0.5), xt=[(0, '0'), (16, '16'), (32, '32')], yt=[(-3, '10⁻³'), (-2, '10⁻²'), (-1, '10⁻¹')], xaxis_at=-4, grid=True)
    p.path([(k, math.log10(V.ber_gauss(32, k))) for k in range(1, 33)], color=BLUE, width=4.5)
    p.dot(10, math.log10(V.ber_gauss(32, 10)), RED, 10)
    s += lab(450, 52, 'BER of user 1 against users', 28, 'middle', NAVY, 700) + p.svg()
    s += lab(1180, 52, 'despread values of user 1', 28, 'middle', NAVY, 700)
    base = 410
    s += f'<line x1="900" x2="1460" y1="{base}" y2="{base}" stroke="{INK}" stroke-width="2.5"/><line x1="1180" x2="1180" y1="{base}" y2="90" stroke="{INK}" stroke-width="2" stroke-dasharray="7 6"/>'
    for c0 in (1040, 1320):
        d = [(c0 + dx, base - 250 * math.exp(-(dx / 70) ** 2)) for dx in range(-150, 151, 5)]
        s += f'<polygon points="{c0-150},{base} ' + ' '.join(f'{a},{b:.1f}' for a, b in d) + f' {c0+150},{base}" fill="{BLUE}" fill-opacity="0.5" stroke="{BLUE}" stroke-width="3"/>'
    s += lab(1180, 450, 'decide by the sign', 24, 'middle', GREY, 600)
    for i, (t, v) in enumerate((('spreading factor', 0.5), ('number of users', 0.3))):
        xx = 120 + i * 700
        s += lab(xx, 520, t, 26, 'start', INK, 600) + f'<rect x="{xx+250}" y="506" width="360" height="10" rx="5" fill="#D5D9E6"/><circle cx="{xx+250+360*v:.0f}" cy="511" r="15" fill="{NAVY}"/>'
    return svg(W, H, s, 'Mock-up of the CDMA demo: a plot of the bit error rate of user 1 against the number of users, a histogram of the despread values with two clusters, and sliders for the spreading factor and the number of users', scale=0.76)


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append(opener(3, EB3, 'Many users, one band, one moment. They are told apart by a code, not by a frequency or a time slot.'))

    body = ('<div class="stage">' + fig_share()
            + '<p class="lead f" style="margin-top:8px">In <b>code division multiple access (CDMA)</b> every user spreads the data with <b>its own code</b>, and all users transmit <b>together</b> over the whole band. The receiver picks out one user by despreading with that user\'s code.</p></div>')
    out.append(slide(EB3, 'Same band, same time, different codes', body, aside='Learns: the CDMA idea. Users separated by code instead of frequency or time (Goldsmith Ch 14.2). The codes drawn are rows 2, 3 and 5 of the length-8 Walsh matrix (values.W8).'))

    body = ('<div class="stage">' + fig_walsh()
            + '<p class="lead f" style="margin-top:6px">Codes that are <b>orthogonal</b> do not disturb each other: the chip-by-chip product of two different codes adds up to <b>zero</b>. <b>Walsh codes</b> are a family of such codes. This only works when the users are <b>aligned in time</b>.</p></div>')
    out.append(slide(EB3, 'Orthogonal codes', body, aside=f'Learns: orthogonality as sum of products = 0 (values.W_PAIR = {V.W_PAIR}, W_SELF = {V.W_SELF}; the full 8 x 8 matrix satisfies W W^T = 8 I, asserted). Walsh codes are generated by the Hadamard recursion (values.walsh).', k=0.97))

    body = ('<div class="stage">' + fig_two_users()
            + '<p class="lead f" style="margin-top:6px">The signals simply <b>add</b> on the air. Despreading with code 2 returns user 1\'s bits and user 2 <b>cancels exactly</b>. With code 3 the roles swap. (This example uses ideal, perfectly aligned Walsh codes and no noise.)</p></div>')
    out.append(slide(EB3, 'Two users on the air', body, aside=f'Learns: separation by despreading. User 1 sends {V.BITS1} with Walsh code 2, user 2 sends {V.BITS2} with Walsh code 3 (rows of values.W8); decisions {V.D1} and {V.D2} equal the sent bits (asserted in values.two_users). Ideal: synchronous, no noise, no multipath. Real links are not orthogonal; see the capacity slide.'))

    body = ('<div class="stage">' + fig_nearfar()
            + '<p class="lead f" style="margin-top:6px">Other users act as noise, so a phone <b>close to the base station</b> can drown a far one. The base station therefore keeps the phones at <b>about the same received power</b> (more exactly, at the signal quality each needs) by sending power commands, <b>800</b> a second in IS-95 and <b>1500</b> a second in WCDMA.</p></div>')
    out.append(slide(EB3, 'Near-far and power control', body, aside=f'Learns: the near-far problem and fast closed-loop power control. IS-95 {V.IS95["pc"]} power-control bits per second (TIA/EIA-95); WCDMA {V.WCDMA["pc"]} per second: one command per slot, {V.WCDMA["slots"]} slots in a {V.WCDMA["frame"]*1e3:.0f} ms frame (3GPP TS 25.214, TS 25.211; asserted). The bar heights are illustrative.'))

    body = ('<div class="stage">' + fig_users_ber()
            + '<p class="ann f" style="margin-top:4px">Model: random codes (not Walsh), BPSK, Eb/N0 = 10 dB, all users equally strong. With ideal synchronous Walsh codes the other users would cancel; echoes, unaligned users and unequal powers make a real link worse.</p></div>')
    out.append(slide(EB3, 'More users, more noise', body, aside=f'Learns: soft capacity. values.SIM: Monte-Carlo (40 000 bits per point, seed 1) against the Gaussian estimate Q(1 / sqrt((K-1)/N + 1/(2 Eb/N0))); agreement within 25 % or 0.004 absolute asserted (K = 1 has almost no errors). Users at BER 1e-2: {V.K_AT} (values.K_AT). Model: Eb/N0 = 10 dB. The model uses random signatures, not the Walsh codes of the previous slides: with ideal synchronous Walsh codes the other users would cancel exactly, but echoes, asynchronous links and the uplink destroy orthogonality.'))

    body = ('<div class="stage">' + fig_channelization()
            + '<div style="margin-top:10px">' + table([
                ['IS-95', '1.2288 Mchip/s', '1.25 MHz', 'Walsh 64 + short PN code', '800 / s'],
                ['cdma2000 1x', '1.2288 Mchip/s', '1.25 MHz', 'Walsh + scrambling', '800 / s'],
                ['WCDMA (3G)', '3.84 Mchip/s', '5 MHz', 'OVSF + Gold scrambling', '1500 / s']],
                ['System', 'Chip rate', 'Carrier', 'Codes', 'Power control'], [250, 300, 220, 520, 280], 28) + '</div></div>')
    out.append(slide(EB3, 'CDMA in real standards', body, aside=f'Learns: two layers of codes and the numbers of the 2G and 3G CDMA standards. IS-95 {V.IS95["chip"]/1e6:.4f} Mchip/s, 1.25 MHz carrier, 64 Walsh codes forward (TIA/EIA-95); WCDMA {V.WCDMA["chip"]/1e6:.2f} Mchip/s, 5 MHz carrier, OVSF channelization and scrambling (3GPP TS 25.213). cdma2000 1x keeps the IS-95 chip rate; its power-control rate is 800 per second. LTE and 5G NR do not use CDMA for user data.', k=0.95))

    stmt = 'A WCDMA cell uses 3.84 Mchip/s. A data channel is spread with spreading factor (SF) 32 in one case, and a second channel needs 120 ksymbol/s.'
    rows = [[f'{sf}', f'{r/1e3:g} ksymbol/s'] for sf, r in V.EX4_TABLE]
    qs = [('a', 'Read the table: which SF gives 120 ksymbol/s?', True), ('b', 'What happens to the rate when the SF is halved? Which codes are blocked when one SF-4 code is taken?', True)]
    sol = (solhead() + '<div style="display:grid;grid-template-columns:420px 1fr;gap:10px;align-items:start;margin-top:8px">'
           + f'<div class="f">{table(rows, ["SF", "Symbol rate"], [120, 300], 28, hl=(3,))}</div>'
           + f'<div class="f">{fig_tree()}</div></div>'
           + '<p class="ann f" style="margin-top:6px"><b>(a)</b> SF 32 (highlighted row).</p>'
           + '<p class="ann f" style="margin-top:4px"><b>(b)</b> The rate doubles each time the SF halves. A code in use blocks its ancestors and descendants in the same branch.</p>')
    out.append(example(EB3, 'Spreading factor and rate', 'Example 4', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.88))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 4. values.EX4_TABLE: symbol rate = chip rate / SF, 3.84 Mchip/s / 32 = {V.sym_rate(32)/1e3:g} ksymbol/s (asserted); SF 256 = 15 ksymbol/s and SF 4 = 960 ksymbol/s (3GPP TS 25.211). The formula is not shown on the slide; students read the table. Spreading factors: uplink 4 to 256, downlink 4 to 512 (TS 25.213). The code tree follows the OVSF construction of TS 25.213 Sec. 4.3.1: a code and its descendants or ancestors cannot be used at the same time.</aside>')

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1250px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_demo_cdma()}</div><div>'
            + '<p class="lead" style="font-size:30px">Run <b>demos/ch5_cdma.py</b>.</p>'
            + li('Add users one at a time. How does the BER of user 1 grow?')
            + li('Double the spreading factor. How many users fit at the same BER?')
            + li('Switch from random to Walsh codes: what changes?')
            + '</div></div></div>')
    out.append(slide(EB3, 'Share a band by code', body, st='Demo', aside='Demo slide. Answers: the BER rises gradually with every user; doubling the spreading factor roughly doubles the number of users at a given BER (a little less when noise limits it); with ideal synchronous Walsh codes the other users cancel and the BER stays flat, but the real links lose orthogonality through echoes.'))

    out.append(summary_slide(EB3, EB3, [
        ('Same band, same time', '<p class="lead" style="font-size:32px">Every user has its own code and all transmit together. The receiver despreads with the wanted code.</p>'),
        ('Orthogonal codes', '<p class="lead" style="font-size:32px">Walsh codes cancel exactly when users are aligned. Echoes and unsynchronised users spoil it.</p>'),
        ('Power control', '<p class="lead" style="font-size:32px">Phones must arrive at similar strength: 800 commands/s in IS-95, 1500/s in WCDMA.</p>'),
        ('Soft capacity', '<p class="lead" style="font-size:32px">More users means more noise for everybody. Quality fades; there is no hard limit.</p>')],
        'thinking that a CDMA code protects a user completely. Other users are noise-like; capacity comes from the processing gain and from power control.'))
    return out
