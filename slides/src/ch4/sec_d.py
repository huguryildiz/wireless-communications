"""Chapter 4, Section 4: 'The FFT and the cyclic prefix' (Week 9, second part)."""
import math
from common import *

EB4 = 'The FFT and the cyclic prefix'
SKY = '#9FB6E3'


def qam16(r, n):
    lv = np.array([-3, -1, 1, 3]) / math.sqrt(10)
    return r.choice(lv, n) + 1j * r.choice(lv, n)


# ---------------------------------------------------------------- figures
def fig_chain():
    W, H = 1640, 520
    s = lab(30, 40, 'Transmitter', 30, 'start', NAVY, 700)
    tx = [('Bits to\nQAM symbols', 'X_{k}'), ('Serial to\nparallel', ''), ('IFFT', ''), ('Add cyclic\nprefix', ''), ('To the\nantenna', '')]
    def row(y, names, col, rev=False):
        t = ''
        bw, gap = 250, 70
        for i, n in enumerate(names):
            x = 40 + i * (bw + gap)
            hl = n in ('IFFT', 'FFT')
            t += f'<rect x="{x}" y="{y}" width="{bw}" height="110" fill="{"#FFF8DC" if hl else "#FFFFFF"}" stroke="{GOLD if hl else NAVY}" stroke-width="3"/>'
            parts = n.split('\n')
            for j, pt in enumerate(parts):
                t += lab(x + bw / 2, y + 55 + (j - (len(parts) - 1) / 2) * 34 + 10, pt, 30, 'middle', NAVY, 700)
            if i < len(names) - 1:
                t += wire(x + bw, y + 55, x + bw + gap, y + 55)
        return t
    s += row(70, ['Bits to\nQAM symbols', 'Serial to\nparallel', 'IFFT', 'Add cyclic\nprefix', 'To the\nantenna'], NAVY)
    s += lab(30, 300, 'Receiver', 30, 'start', NAVY, 700)
    s += row(330, ['From the\nantenna', 'Remove the\nprefix', 'FFT', 'One-tap\nequalizer', 'QAM symbols\nto bits'], NAVY)
    s += lab(1095 + 125 - 10, 218, 'one value per subcarrier goes in', 24, 'middle', RED, 700) if False else ''
    s += lab(715 - 60, 208, 'values on the subcarriers → one waveform', 26, 'middle', RED, 700)
    s += lab(715 - 60, 478, 'waveform → values on the subcarriers', 26, 'middle', GREEN, 700)
    return svg(W, H, s, 'Block diagram of an OFDM link. Transmitter: bits are mapped to QAM symbols, converted from serial to parallel, passed through an inverse FFT, given a cyclic prefix and sent to the antenna. Receiver: the prefix is removed, an FFT returns the values, a one-tap equalizer corrects each, and the symbols are turned back into bits', scale=0.97)


def fig_fftcost(w=1000, h=560):
    W, H = w, h
    x0, y0, pw, ph = 110, 40, w - 150, h - 150
    lg = lambda v: (math.log10(v) - 1) / (7.4 - 1)
    s = f'<line x1="{x0}" x2="{x0+pw}" y1="{y0+ph}" y2="{y0+ph}" stroke="{INK}" stroke-width="2"/><line x1="{x0}" x2="{x0}" y1="{y0}" y2="{y0+ph}" stroke="{INK}" stroke-width="2"/>'
    for e in range(2, 8):
        yy = y0 + ph - lg(10 ** e) * ph
        s += f'<line x1="{x0}" x2="{x0+pw}" y1="{yy:.1f}" y2="{yy:.1f}" stroke="#E1E4EE" stroke-width="1.5"/>' + lab(x0 - 10, yy + 8, f'10{str(e).translate(str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹"))}', 22, 'end', GREY, 600)
    n = len(V.SIZES)
    gw = pw / n
    for i, N in enumerate(V.SIZES):
        direct, fft = N * N, V.fft_ops(N)
        cx = x0 + (i + 0.5) * gw
        for dx, v, col in ((-gw * 0.2, direct, RED), (gw * 0.2, fft, BLUE)):
            hh = lg(v) * ph
            s += f'<rect x="{cx + dx - gw*0.17:.1f}" y="{y0 + ph - hh:.1f}" width="{gw*0.34:.1f}" height="{hh:.1f}" fill="{col}" fill-opacity="0.9"/>'
        s += lab(cx, y0 + ph + 34, str(N), 24, 'middle', INK, 600)
        s += lab(cx, y0 + ph - lg(direct) * ph - 14, f'×{V.FFT_RATIO[N]:.0f}', 24, 'middle', NAVY, 700)
    s += lab(x0 + pw / 2, y0 + ph + 76, 'number of subcarriers N', 26, 'middle', INK, 600)
    s += f'<rect x="{x0+30}" y="{y0}" width="24" height="24" fill="{RED}"/>' + lab(x0 + 64, y0 + 21, 'plain sum', 26, 'start', INK, 700)
    s += f'<rect x="{x0+220}" y="{y0}" width="24" height="24" fill="{BLUE}"/>' + lab(x0 + 254, y0 + 21, 'FFT', 26, 'start', INK, 700)
    s += lab(30, 28, 'complex multiplications (log scale)', 24, 'start', GREY, 600)
    return svg(W, H, s, 'Log-scale bar chart of the number of complex multiplications needed to build N subcarriers with a plain sum and with an FFT, for N from 64 to 4096. The ratio grows from about 21 at 64 to about 680 at 4096; at 2048 it is about 370', scale=1)


def seg(x, y, w, h, col, txt='', tcol=INK, op=1.0, stroke='#FFFFFF', size=28):
    t = f'<rect x="{x:.1f}" y="{y}" width="{w:.1f}" height="{h}" fill="{col}" fill-opacity="{op}" stroke="{stroke}" stroke-width="3"/>'
    if txt: t += lab(x + w / 2, y + h / 2 + size * 0.35, txt, size, 'middle', tcol, 700)
    return t


def fig_echo_ofdm():
    W, H = 1640, 520
    sc = 1100 / 2.4
    x0 = 200
    s = ''
    # row 1: transmitted symbols, row 2: echo of the symbol, row 3: what arrives
    s += lab(20, 90, 'Sent', 28, 'start', BLUE, 700) + seg(x0, 60, sc, 70, SKY, 'symbol 1', INK) + seg(x0 + sc, 60, sc, 70, '#B7D7C4', 'symbol 2', INK)
    tau = 0.3 * sc / 1.0
    s += lab(20, 250, 'Echo', 28, 'start', RED, 700) + seg(x0 + tau, 220, sc, 70, '#F2B5BE', 'symbol 1 (late)', INK) + seg(x0 + tau + sc, 220, sc * 0.5, 70, '#F7D2D7', 'symbol 2…', INK)
    s += lab(20, 410, 'Arrives', 28, 'start', NAVY, 700) + seg(x0, 380, sc + tau, 70, SKY, '', INK) + seg(x0 + sc, 380, sc, 70, '#B7D7C4', '', INK)
    s += f'<rect x="{x0 + sc:.1f}" y="380" width="{tau:.1f}" height="70" fill="{RED}" fill-opacity="0.55" stroke="none"/>'
    s += lab(x0 + sc + tau / 2, 480, 'symbol 2 starts', 24, 'middle', RED, 700) + lab(x0 + sc + tau / 2, 506, 'with the tail of symbol 1', 24, 'middle', RED, 700)
    s += f'<line x1="{x0+sc:.1f}" x2="{x0+sc:.1f}" y1="40" y2="455" stroke="{NAVY}" stroke-width="3" stroke-dasharray="8 7"/>'
    s += f'<line x1="{x0+sc:.1f}" x2="{x0+sc+tau:.1f}" y1="318" y2="318" stroke="{RED}" stroke-width="4"/>' + lab(x0 + sc + tau + 14, 325, 'echo delay', 24, 'start', RED, 700)
    return svg(W, H, s, 'Timeline: symbol 1 and symbol 2 are sent one after the other. The echo of each arrives a little late. The start of symbol 2 is therefore mixed with the end of symbol 1, in the shaded part', scale=0.97)


def fig_cp():
    W, H = 1640, 440
    x0, T, cpw = 200, 900, 220
    s = lab(20, 100, 'Useful part', 28, 'start', BLUE, 700)
    s += seg(x0 + cpw, 60, T, 90, SKY, 'the useful symbol, time T', INK, size=30)
    s += seg(x0 + cpw + T * 0.77, 60, T * 0.23, 90, '#6C8FD0', 'tail', '#FFFFFF', size=26)
    s += lab(20, 280, 'Sent', 28, 'start', NAVY, 700)
    s += seg(x0, 240, cpw, 90, GOLD, 'prefix', INK, size=28) + seg(x0 + cpw, 240, T * 0.77, 90, SKY, '', INK) + seg(x0 + cpw + T * 0.77, 240, T * 0.23, 90, '#6C8FD0', 'tail', '#FFFFFF', size=26)
    # copy arrow
    xa = x0 + cpw + T * 0.77 + T * 0.115
    s += f'<path d="M{xa:.1f} 156 C{xa:.1f} 200 {x0+cpw/2:.1f} 190 {x0+cpw/2:.1f} 236" fill="none" stroke="{RED}" stroke-width="4"/>' + arrowhead(x0 + cpw / 2, 238, 0, 1, RED, 16)
    s += lab(x0 + cpw + T * 0.35, 208, 'copy the tail to the front', 26, 'middle', RED, 700)
    s += f'<line x1="{x0+cpw}" x2="{x0+cpw+T}" y1="372" y2="372" stroke="{GREEN}" stroke-width="5"/>' + arrowhead(x0 + cpw + T, 372, 1, 0, GREEN) + arrowhead(x0 + cpw, 372, -1, 0, GREEN)
    s += lab(x0 + cpw + T / 2, 412, 'the receiver takes this window and ignores the prefix', 26, 'middle', GREEN, 700)
    s += f'<line x1="{x0}" x2="{x0+cpw}" y1="372" y2="372" stroke="{GOLD}" stroke-width="5"/>' + lab(x0 + cpw / 2, 412, '', 20)
    return svg(W, H, s, 'A useful symbol of duration T; its last part is copied and placed in front as the cyclic prefix of duration Tcp. The receiver uses only the window of length T and ignores the prefix', scale=0.97)


def fig_whycopy():
    W, H = 1640, 560
    T, Tcp, tau, k = 1.0, 0.25, 0.14, 3
    x0, x1 = 180, 1560
    tmin, tmax = -0.5, 1.0
    X = lambda t: x0 + (t - tmin) / (tmax - tmin) * (x1 - x0)
    def sig(t):
        if t < -Tcp: return math.cos(2 * math.pi * 6 * t + 1.0)       # previous symbol: other subcarriers
        return math.cos(2 * math.pi * k * t)                          # prefix and useful part of this subcarrier
    rows = [(30, 'This subcarrier', BLUE, lambda t: sig(t)), (200, 'Its echo, delayed', RED, lambda t: 0.6 * sig(t - tau)), (370, 'Sum that arrives', NAVY, lambda t: sig(t) + 0.6 * sig(t - tau))]
    s = ''
    for y, name, col, f in rows:
        yc = y + 70
        s += lab(20, yc - 40, name, 26, 'start', col, 700)
        s += f'<rect x="{X(0):.1f}" y="{y}" width="{X(1)-X(0):.1f}" height="140" fill="#E3F1E9" fill-opacity="0.8"/>'
        s += f'<line x1="{x0}" x2="{x1}" y1="{yc}" y2="{yc}" stroke="{GREY}" stroke-width="1.5"/>'
        pts = ' '.join(f'{X(tmin + (tmax - tmin) * i / 700):.1f},{yc - 42 * f(tmin + (tmax - tmin) * i / 700):.1f}' for i in range(701))
        s += f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="4.5" stroke-linejoin="round"/>'
    s += lab(X(0.5), 532, 'receiver window: 3 whole cycles of the sum, only size and phase changed', 28, 'middle', GREEN, 700)
    s += lab(X(-0.125), 532, 'prefix', 26, 'middle', '#B38600', 700)
    s += lab(X(-0.38), 532, 'previous symbol', 24, 'middle', GREY, 600)
    s += f'<line x1="{X(-Tcp):.1f}" x2="{X(-Tcp):.1f}" y1="20" y2="520" stroke="{GOLD}" stroke-width="3" stroke-dasharray="8 7"/>'
    return svg(W, H, s, 'Three waveform rows. Top: a subcarrier with three cycles in the window, with a prefix in front and a different previous symbol before that. Middle: its echo, delayed and weaker. Bottom: the sum. Inside the shaded receiver window the sum is still exactly three cycles; only its size and phase changed', scale=0.97)


def fig_onetap():
    W, H = 1640, 520
    N = 64
    r = np.random.default_rng(7)
    taps = np.array((1.0, 0, 0, 0.6, 0, 0, 0, 0.3), complex)
    Hk = np.fft.fft(taps, N)
    X = qam16(r, N * 8).reshape(8, N)
    Y = X * Hk + (r.normal(size=X.shape) + 1j * r.normal(size=X.shape)) * 0.02
    Z = Y / Hk
    s = ''
    p = Plot(80, 70, 560, 320, (0, N - 1), (-23, 8), xt=[(0, '0'), (N // 2, f'{N//2}'), (N - 1, f'{N-1}')], yt=[(-20, '−20'), (-10, '−10'), (0, '0')], xaxis_at=-23, grid=True, tsize=22)
    p.path([(k, 20 * math.log10(abs(Hk[k]))) for k in range(N)], color=NAVY, width=3, dash='6 5')
    for k in range(N):
        p.dot(k, 20 * math.log10(abs(Hk[k])), BLUE, 5)
    s += p.svg() + lab(360, 40, 'Channel gain on each subcarrier (dB)', 28, 'middle', INK, 700) + lab(360, 452, 'subcarrier number', 24, 'middle', GREY, 600)
    def cons(cx, cy, pts, title, col):
        t = lab(cx, 40, title, 28, 'middle', col, 700)
        r_ = 190
        t += f'<rect x="{cx-r_}" y="{cy-r_}" width="{2*r_}" height="{2*r_}" fill="#FFFFFF" stroke="#D5D9E6" stroke-width="2"/><line x1="{cx-r_}" x2="{cx+r_}" y1="{cy}" y2="{cy}" stroke="{GREY}" stroke-width="1.2"/><line x1="{cx}" x2="{cx}" y1="{cy-r_}" y2="{cy+r_}" stroke="{GREY}" stroke-width="1.2"/>'
        for z in pts.ravel():
            xx, yy = cx + z.real * r_ / 2.2, cy - z.imag * r_ / 2.2
            if abs(xx - cx) < r_ and abs(yy - cy) < r_:
                t += f'<circle cx="{xx:.1f}" cy="{yy:.1f}" r="3.4" fill="{col}" fill-opacity="0.6"/>'
        return t
    s += cons(960, 240, Y, 'Received, uncorrected', RED) + cons(1400, 240, Z, 'After one-tap correction', GREEN)
    s += lab(960, 475, 'each subcarrier has its own size and turn', 24, 'middle', RED, 600) + lab(1400, 475, 'the 16 points are back', 24, 'middle', GREEN, 600)
    return svg(W, H, s, 'Left: the gain of an echo channel on each of 64 subcarriers, varying by more than 10 decibels. Middle: the received 16-QAM points scattered into rings and smears, because each subcarrier is scaled and turned differently. Right: after dividing each subcarrier by its own channel value the 16 points are back in place', scale=0.97)


def fig_overhead(w=1000, h=560, marks=True):
    T = V.EX5['T'] * 1e6
    p = Plot(100, 40, w - 180, h - 130, (0, 20), (0, 26), xname='', yname='share of time (%)', xt=[(v, str(v)) for v in range(0, 21, 5)], yt=[(v, str(v)) for v in (0, 10, 20)], xaxis_at=0, grid=True, tsize=24)
    p.area(lambda x: 26, 0, 3, color='#FBE6E9', base=0, opacity=1.0) if False else None
    p.path([(0, 0), (3, 0), (3, 26), (0, 26)], color='#FBE6E9', width=0, fill='#FBE6E9')
    p.curve(lambda x: 100 * x / (T + x), 0, 20, color=NAVY, width=5)
    p.vline(3, color=RED, dash='9 7', width=3)
    p.text(3.3, 23.5, 'last echo', 24, 'start', RED, weight=700)
    p.text(0.3, 2.2, 'too short', 24, 'start', RED, weight=700) if False else None
    for tcp, name, col, dx, dy, anc in ((V.EX5['normal'] * 1e6, 'LTE normal prefix 4.69 µs: 6.6 %', GREEN, 24, 70, 'start'), (V.EX5['extended'] * 1e6, 'extended 16.7 µs: 20 %', BLUE, -20, -26, 'end')):
        p.dot(tcp, 100 * tcp / (T + tcp), col, 10)
        p.text(tcp, 100 * tcp / (T + tcp), name, 24, anc, col, dx=dx, dy=dy, weight=700)
    return svg(w, h, p.svg() + lab(100 + (w - 180) / 2, h - 30, 'prefix length (µs)', 24, 'middle', GREY, 600), 'Share of time spent on the prefix against prefix length for a 66.7 microsecond useful symbol, rising from zero to about 23 percent at 20 microseconds; the region left of the last echo at 3 microseconds is too short; the LTE normal prefix costs 6.6 percent and the extended prefix 20 percent', scale=0.97)


def fig_timeline():
    W, H = 1000, 330
    T, cp = V.EX5['T'] * 1e6, V.EX5['normal'] * 1e6
    sc = 900 / (T + cp)
    x0 = 50
    s = seg(x0, 80, cp * sc, 80, GOLD, '', INK) + seg(x0 + cp * sc, 80, T * sc, 80, SKY, 'useful part  66.7 µs', INK, size=28)
    s += lab(x0 + cp * sc / 2, 126, 'cp', 24, 'middle', INK, 700)
    s += f'<line x1="{x0}" x2="{x0 + 3*sc:.1f}" y1="200" y2="200" stroke="{RED}" stroke-width="7"/>' + lab(x0 + 3 * sc + 14, 208, 'echoes up to 3 µs', 26, 'start', RED, 700)
    s += f'<line x1="{x0}" x2="{x0 + cp*sc:.1f}" y1="250" y2="250" stroke="{GOLD}" stroke-width="7"/>' + lab(x0 + cp * sc + 14, 258, 'prefix 4.69 µs', 26, 'start', '#B38600', 700)
    s += lab(x0, 50, 'One LTE symbol with the normal prefix', 28, 'start', NAVY, 700)
    s += lab(x0, 310, 'The echoes end before the prefix does, so nothing leaks into the window.', 26, 'start', GREEN, 700)
    return svg(W, H, s, 'Timeline of one OFDM symbol with a 4.69 microsecond prefix followed by a 66.7 microsecond useful part; a 3 microsecond bar for the echoes is shorter than the prefix bar', scale=1)


def fig_pilots():
    W, H = 1640, 560
    nsc, nsym = 24, 14
    cw, ch = 40, 18
    gx, gy = 60, 60
    s = lab(gx, 38, 'Time-frequency grid with known pilot symbols', 28, 'start', NAVY, 700)
    for i in range(nsym):
        for j in range(nsc):
            pil = (i in (0, 4, 7, 11)) and ((j - (3 if i in (4, 11) else 0)) % 6 == 0)
            s += f'<rect x="{gx + i*cw}" y="{gy + (nsc-1-j)*ch}" width="{cw-2}" height="{ch-2}" fill="{RED if pil else "#D5E3F7"}"/>'
    s += lab(gx + nsym * cw / 2, gy + nsc * ch + 36, 'time (OFDM symbols)', 24, 'middle', GREY, 600)
    s += f'<text x="30" y="{gy + nsc*ch/2}" font-family="Source Sans 3,Arial" font-size="24" fill="{GREY}" font-weight="600" text-anchor="middle" transform="rotate(-90 30 {gy + nsc*ch/2})">subcarriers</text>'
    # channel estimate panel
    p = Plot(820, 80, 740, 330, (0, nsc - 1), (-14, 8), xt=[(0, '0'), (12, '12'), (23, '23')], yt=[(-10, '−10'), (0, '0')], xaxis_at=-14, grid=True, tsize=22)
    f = lambda k: -6 + 7 * math.sin(k / 3.8) - 0.12 * k + 2
    p.curve(f, 0, nsc - 1, n=200, color=GREY, width=3, dash='8 6')
    pk = list(range(0, nsc, 6))
    p.path([(k, f(k)) for k in pk], color=BLUE, width=4)
    for k in pk: p.dot(k, f(k), RED, 10)
    s += p.svg() + lab(1190, 50, 'Channel gain along frequency', 28, 'middle', INK, 700) + lab(1190, 460, 'subcarrier number', 24, 'middle', GREY, 600)
    s += lab(960, 120, 'true channel (grey)', 24, 'start', GREY, 700) + lab(960, 150, 'pilot measurements and interpolation (blue)', 24, 'start', BLUE, 700)
    return svg(W, H, s, 'Left: a grid of 14 OFDM symbols by 24 subcarriers in which a few cells are red pilots placed every sixth subcarrier on four of the symbols. Right: the channel gain along frequency measured at the pilot subcarriers and interpolated in between, close to the true curve', scale=0.97)


def _papr_of(a):
    return 20 * math.log10(float(np.max(a)) / math.sqrt(float(np.mean(a ** 2))))


def fig_papr():
    W, H = 1640, 540
    n, os_ = 64, 4
    # take the first random draw whose PAPR is within 0.3 dB of the simulated mean (so the picture is typical)
    for seed in range(200):
        r = np.random.default_rng(seed)
        x = (r.choice([-1, 1], n) + 1j * r.choice([-1, 1], n)) / math.sqrt(2)
        X = np.zeros(n * os_, complex); X[:n // 2] = x[:n // 2]; X[-n // 2:] = x[n // 2:]
        a1 = np.abs(np.fft.ifft(X))
        if abs(_papr_of(a1) - V.PAPR_MEAN) < 0.3: break
    t = np.arange(-8 * 4, 8 * 4 + 1) / 4
    pc = rc_pulse(t, 0.35)
    for seed in range(200):
        r = np.random.default_rng(100 + seed)
        sy = (r.choice([-1, 1], 80) + 1j * r.choice([-1, 1], 80)) / math.sqrt(2)
        up = np.zeros(80 * 4, complex); up[::4] = sy
        a2 = np.abs(np.convolve(up, pc)[16 * 4: 16 * 4 + 256])
        if abs(_papr_of(a2) - V.PAPR_SC_MEAN) < 0.3: break
    a1 = a1 / math.sqrt(np.mean(a1 ** 2)); a2 = a2 / math.sqrt(np.mean(a2 ** 2))
    s = ''
    for i, (a, name, col) in enumerate(((a1, 'OFDM, 64 subcarriers', RED), (a2, 'Single carrier', BLUE))):
        y0 = 50 + i * 230
        sc = 70
        s += lab(30, y0 - 10, name, 28, 'start', col, 700)
        s += f'<line x1="150" x2="1400" y1="{y0+170}" y2="{y0+170}" stroke="{INK}" stroke-width="2"/>'
        pts = ' '.join(f'{150 + 1250*i_/(len(a)-1):.1f},{y0 + 170 - sc * v:.1f}' for i_, v in enumerate(a))
        s += f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="3"/>'
        s += f'<line x1="150" x2="1400" y1="{y0+170-sc:.1f}" y2="{y0+170-sc:.1f}" stroke="{NAVY}" stroke-width="2.5" stroke-dasharray="9 7"/>' + lab(1412, y0 + 170 - sc + 8, 'average', 22, 'start', NAVY, 700)
        pk = float(np.max(a))
        s += f'<line x1="150" x2="1400" y1="{y0+170-sc*pk:.1f}" y2="{y0+170-sc*pk:.1f}" stroke="{col}" stroke-width="2" stroke-dasharray="3 5"/>'
        s += lab(1412, y0 + 170 - sc * pk + 8, f'peak {20*math.log10(pk):.1f} dB', 24, 'start', col, 700)
    return svg(W, H, s, 'Amplitude of one typical simulated OFDM symbol and of a single-carrier signal, each against its own average level. The OFDM waveform has taller peaks', scale=0.97)


def build():
    out = []
    out.append(opener(4, EB4, 'How an OFDM signal is made, and how a short copy at the front of each symbol tames the echoes.'))

    body = ('<div class="stage">' + fig_chain()
            + '<p class="lead f" style="margin-top:8px">The transmitter puts one value on each subcarrier and uses an <b>inverse FFT</b> to build the sum of all subcarriers. The receiver uses an <b>FFT</b> to read the values back.</p>'
            + '<p class="ann f" style="margin-top:6px">This slide assumes an ideal channel. The prefix and the one-tap equalizer, added next, deal with the echoes.</p></div>')
    out.append(slide(EB4, 'One OFDM symbol: IFFT out, FFT in', body, aside='Learns: OFDM transmitter and receiver chain. Assumptions: channel constant during a symbol; receiver correctly synchronised. NYU Digital Comm Unit 08 (OFDM TX and RX); Goldsmith 2005 Sec. 12.4.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1000px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_fftcost()}</div><div>'
            + '<p class="lead" style="font-size:30px">Why the <b>FFT</b>? Building the subcarriers one by one takes very many multiplications. The FFT is a fast shortcut.</p>'
            + f'<p class="ann f" style="margin-top:14px">For 2048 subcarriers: {2048**2:,} against {V.fft_ops(2048):,.0f}, <b>about {V.FFT_RATIO[2048]:.0f} times fewer</b>.</p>'
            + '<p class="ann f" style="margin-top:10px">Without it, OFDM with thousands of subcarriers would not fit in a phone.</p>'
            + '</div></div></div>')
    out.append(slide(EB4, 'Why the FFT', body, aside=f'Learns: FFT cost. Complex multiplications: direct sum N^2, radix-2 FFT (N/2) log2 N (values.fft_ops, values.FFT_RATIO): N = 64 ratio {V.FFT_RATIO[64]:.1f}, 2048 ratio {V.FFT_RATIO[2048]:.1f}, 4096 ratio {V.FFT_RATIO[4096]:.0f}. Counting multiplications only; the formulas are not shown to students.'))

    body = ('<div class="stage">' + fig_echo_ofdm()
            + '<p class="lead f" style="margin-top:6px">A long symbol still meets its neighbour. The <b>echo of one symbol spills into the start of the next</b>, and inside the symbol the echoed subcarriers no longer fit whole cycles. The subcarriers stop being orthogonal.</p></div>')
    out.append(slide(EB4, 'Echoes reach into the next symbol', body, st='Simulated', aside='Learns: echoes break OFDM in two ways: ISI from the previous symbol and loss of orthogonality inside the symbol. A plain empty gap would stop the first, not the second. Timeline is schematic.', k=0.97))

    body = ('<div class="stage">' + fig_cp()
            + '<p class="lead f" style="margin-top:6px">The fix: <b>copy the last part of every symbol to its front</b>. This is the <b>cyclic prefix</b>. Echoes of the previous symbol die out inside the prefix, which the receiver throws away.</p></div>')
    out.append(slide(EB4, 'The cyclic prefix', body, aside='Learns: the cyclic prefix is a copy of the tail of the useful part placed before it; the receiver discards it. Goldsmith 2005 Sec. 12.2.2; NYU Digital Comm Unit 08 slide OFDM Symbol Structure.'))

    body = ('<div class="stage">' + fig_whycopy()
            + '<p class="ann f" style="margin-top:4px">With the prefix, the echoed copy of a subcarrier is still a smooth wave with a whole number of cycles in the window. Only its size and phase change, so each subcarrier stays separate.</p></div>')
    out.append(slide(EB4, 'Why a copy works', body, st='Simulated', aside=f'Learns: inside the window, y(t) = x(t) + 0.6 x(t - tau) with tau shorter than the prefix is again a 3-cycle wave. Drawn with T = 1, Tcp = 0.25, tau = 0.14. Numerically, through a channel shorter than the prefix every FFT output equals X[k] H[k] to {V.PREFIX_ERR[0]:.0e}; with a prefix that is too short the error is {V.PREFIX_ERR[1]:.2f} (values.check_prefix).', k=0.97))

    body = ('<div class="stage">' + fig_onetap()
            + '<p class="lead f" style="margin-top:4px">After the FFT, each subcarrier has only been scaled and turned by the channel. The receiver divides by <b>one complex number per subcarrier</b>: a <b>one-tap equalizer</b> (zero-forcing on each subcarrier).</p>'
            + '<p class="ann f" style="margin-top:4px">No long filter is needed. But, as in Section 2, a subcarrier in a deep fade (the dips in the left plot) has its noise amplified by the division.</p></div>')
    out.append(slide(EB4, 'One-tap equalizer', body, st='Simulated', aside='Learns: after the FFT, Y[k] = H[k] X[k] + noise, so X[k] is estimated by dividing by H[k] (a one-tap ZF equalizer; noise is amplified where |H[k]| is small, as in Section 2; the dips in this example reach 0.1 in amplitude) (the receiver needs an estimate of H[k], next slides). Simulation: 64 subcarriers, 8 symbols of 16-QAM, channel taps 1 at 0, 0.6 at 3 and 0.3 at 7 samples, small noise (sec_d.fig_onetap).', k=0.92))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1000px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_overhead()}</div><div>'
            + '<div class="f">' + M('T_{cp} > \\tau_{\\max}', 54) + '</div>'
            + '<p class="lead f" style="font-size:30px;margin-top:16px">The prefix must be <b>longer than the last echo that matters</b>, $\\tau_{\\max}$.</p>'
            + '<p class="ann f" style="margin-top:12px">The prefix carries no data, so it costs time. Too short: ISI. Too long: waste. Use the last echo, not the RMS delay spread of Chapter 2: an RMS value can be smaller than the last echo.</p>'
            + '</div></div></div>')
    out.append(slide(EB4, 'How long a prefix?', body, aside=f'Learns: Tcp must exceed the maximum excess delay tau_max, the last echo with noticeable power; the RMS delay spread does not bound it (two equal paths 0 and 0.6 us have RMS spread 0.3 us). Overhead = Tcp / (T + Tcp) for T = {V.EX5["T"]*1e6:.1f} us (values.EX5): 4.69 us costs {V.EX5["over_normal"]*100:.1f} %, 16.7 us costs {V.EX5["over_ext"]*100:.1f} %. Goldsmith 2005 Sec. 12.2.2.', k=0.97))

    ex = V.EX5
    stmt = 'An OFDM link has 15 kHz subcarrier spacing. The channel has echoes up to 3 µs. The LTE normal prefix is 4.69 µs and the extended prefix is 16.7 µs.'
    qs = [('a', 'Find the useful symbol time.', True), ('b', 'Is the normal prefix long enough?', True), ('c', 'What share of time does each prefix cost?', True)]
    sol = (solhead()
           + f'<div class="f" style="margin-top:6px">{fig_timeline()}</div>'
           + f'<p class="ann f" style="margin-top:4px"><b>(a)</b> $T = 1/\\Delta f = {ex["T"]*1e6:.1f}$ µs.</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(b)</b> Yes: {ex["normal"]*1e6:.2f} µs is longer than 3 µs.</p>'
           + f'<p class="ann f" style="margin-top:4px"><b>(c)</b> Normal: {ex["normal"]*1e6:.2f} / ({ex["T"]*1e6:.1f} + {ex["normal"]*1e6:.2f}) = <b>{ex["over_normal"]*100:.1f} %</b>. Extended: <b>{ex["over_ext"]*100:.0f} %</b>.</p>')
    out.append(example(EB4, 'Choosing the prefix', 'Example 5', 'EXAMPLE', stmt, qs, sol, cols=520, k=0.86))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 5. values.EX5: T = {ex["T"]*1e6:.2f} us; normal prefix 144 / 30.72 MHz = {ex["normal"]*1e6:.4f} us (3GPP TS 36.211); extended 512 / 30.72 MHz = {ex["extended"]*1e6:.2f} us; overhead {ex["over_normal"]*100:.2f} % and {ex["over_ext"]*100:.2f} %. The first symbol of a slot has a slightly longer normal prefix (5.21 us); ignored here.</aside>')

    body = ('<div class="stage">' + fig_pilots()
            + '<p class="lead f" style="margin-top:6px">To divide by the channel the receiver must know it. The transmitter inserts <b>pilots</b>: known symbols at known places in the time-frequency grid.</p>'
            + '<p class="ann f" style="margin-top:4px">The receiver measures the channel at the pilots and <b>interpolates</b> between them. This works only if the channel changes slowly between pilots (Chapter 2: coherence bandwidth and coherence time).</p></div>')
    out.append(slide(EB4, 'Pilots and channel estimation', body, aside='Learns: pilot-aided channel estimation. The pattern is schematic and similar in spirit to the LTE cell-specific reference signals (pilots every sixth subcarrier on symbols 0 and 4 of a slot, shifted by three), not an exact copy. The curve is invented for the picture. NYU Digital Comm Unit 08 (synchronisation and channel estimation).', k=0.97))

    body = ('<div class="stage">' + fig_papr()
            + f'<p class="lead f" style="margin-top:2px">Two prices. <b>(1) Tall peaks:</b> OFDM adds many subcarriers, so now and then they add up. On average the peak is {V.PAPR_MEAN:.1f} dB above the average power ({V.PAPR_SC_MEAN:.1f} dB for a shaped single carrier). The power amplifier must cope.</p>'
            + '<p class="ann f" style="margin-top:2px"><b>(2) Frequency error:</b> the spacing is small, so a frequency error or large Doppler shift makes subcarriers disturb each other.</p></div>')
    out.append(slide(EB4, 'The price of OFDM', body, st='Simulated', aside=f'Learns: peak-to-average power ratio and sensitivity to frequency offset. values.PAPR (4000 random QPSK OFDM symbols, 64 subcarriers, 4x oversampling): mean {V.PAPR_MEAN:.1f} dB, 99.9th percentile {V.PAPR_999:.1f} dB; raised-cosine QPSK single carrier (roll-off 0.35) mean {V.PAPR_SC_MEAN:.1f} dB. Waveforms drawn are single random examples.', k=0.93))

    out.append(summary_slide(EB4, EB4, [
        ('IFFT and FFT', '<p class="lead" style="font-size:32px">The transmitter builds the sum of subcarriers with an IFFT, the receiver reads the values with an FFT. The FFT makes thousands of subcarriers affordable.</p>'),
        ('Cyclic prefix', '<p class="lead" style="font-size:32px">A copy of each symbol tail placed in front takes the echoes. The receiver drops it.</p>'),
        ('Prefix rule', M('T_{cp} > \\tau_{\\max}', 40) + '<p class="ann" style="margin-top:6px">Longer than the last echo that matters. A longer prefix leaves less time for data.</p>'),
        ('One-tap equalizer', '<p class="lead" style="font-size:32px">One division per subcarrier replaces a long filter. Pilots tell the receiver the channel.</p>')],
        'using the RMS delay spread to size the prefix. The prefix must cover the <b>last echo that matters</b>.'))
    return out
