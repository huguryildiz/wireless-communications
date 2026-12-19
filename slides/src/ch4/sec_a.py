"""Chapter 4, Section 1: cover, contents and 'Intersymbol interference' (Week 8, first part)."""
import math
from common import *

EB1 = 'Intersymbol interference'


def bump(t, c, wd=0.22):
    """Smooth pulse centred at c (symbol times)."""
    return math.exp(-((t - c) / wd) ** 2)


# ---------------------------------------------------------------- figures
def fig_echo():
    """Three symbols sent, an echo one symbol late, and the sum."""
    W, H = 1640, 600
    syms, g = (1, -1, 1), 0.6
    s = ''
    rows = [(30, 'Sent', BLUE), (225, 'Echo: one symbol late, weaker', RED), (420, 'Received = sent + echo', NAVY)]
    x0, x1 = 330, 1560
    X = lambda t: x0 + (t - 0.4) / 4.2 * (x1 - x0)
    for (y, name, col) in rows:
        yc = y + 80
        s += lab(20, y + 20, name, 28, 'start', col, 700)
        s += f'<line x1="{x0}" x2="{x1}" y1="{yc}" y2="{yc}" stroke="{GREY}" stroke-width="2"/>'
    def wave(shift, gain):
        return lambda t: sum(a * gain * bump(t, k + 1 + shift) for k, a in enumerate(syms))
    wv = [wave(0, 1), wave(1, g), lambda t: wave(0, 1)(t) + wave(1, g)(t)]
    for (y, name, col), f in zip(rows, wv):
        yc = y + 80
        pts = ' '.join(f'{X(0.4 + 4.2 * i / 400):.1f},{yc - 65 * f(0.4 + 4.2 * i / 400):.1f}' for i in range(401))
        s += f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="5" stroke-linejoin="round"/>'
    for k in range(1, 5):                                         # symbol instants
        s += f'<line x1="{X(k):.1f}" x2="{X(k):.1f}" y1="25" y2="565" stroke="{GREY}" stroke-width="2" stroke-dasharray="7 7"/>'
        s += lab(X(k), 592, f'{k}T' if k > 1 else 'T', 26, color=GREY, weight=600)
    # values at the instants of the received row
    for k, v in ((1, 1.0), (2, -1 + g), (3, 1 - g), (4, g)):
        yc = 500
        s += f'<circle cx="{X(k):.1f}" cy="{yc - 65 * v:.1f}" r="9" fill="{RED if abs(v) < 0.5 and k in (2, 3) else NAVY}"/>'
    s += lab(X(2) + 14, 500 - 65 * (-0.4) + 40, '−0.4: weak', 24, 'start', RED, 700)
    s += lab(X(3) + 14, 500 - 65 * 0.4 - 18, '+0.4: weak', 24, 'start', RED, 700)
    return svg(W, H, s, 'Three transmitted pulses with signs plus, minus, plus; the same pulses one symbol late and 0.6 times as strong; and their sum. At the sampling instants the sum is much weaker than the sent value, so a decision is easily wrong', scale=0.97)


def fig_contrib():
    """Sampling-instant sums for three neighbour patterns, channel 1, 0.6, 0.3."""
    W, H = 1640, 480
    h = (1.0, 0.6, 0.3)
    cases = [('Both earlier symbols the same sign', (1, 1)), ('Earlier symbols differ', (-1, 1)), ('Earlier symbols both opposite', (-1, -1))]
    x0, sc = 760, 210                                               # origin and pixels per unit
    s = lab(x0, 36, 'decision threshold', 24, 'middle', GREY, 600)
    s += f'<line x1="{x0}" x2="{x0}" y1="48" y2="440" stroke="{GREY}" stroke-width="3" stroke-dasharray="8 7"/>'
    for i, (name, (p1, p2)) in enumerate(cases):
        y = 95 + i * 125
        s += lab(30, y + 8, name, 28, 'start', INK, 600)
        parts = [(h[0], BLUE), (h[1] * p1, RED), (h[2] * p2, GOLD)]
        x = x0
        for v, col in parts:
            s += f'<rect x="{min(x, x + v * sc):.1f}" y="{y - 18}" width="{abs(v) * sc:.1f}" height="36" fill="{col}" fill-opacity="0.85"/>'
            x += v * sc
        tot = sum(v for v, _ in parts)
        s += lab(1300, y + 9, f'sum {tot:.1f}'.replace('-', '−'), 30, 'start', NAVY, 700)
    s += f'<rect x="900" y="426" width="26" height="26" fill="{BLUE}"/>' + lab(936, 447, 'this symbol', 24, 'start')
    s += f'<rect x="1100" y="426" width="26" height="26" fill="{RED}"/>' + lab(1136, 447, 'one earlier', 24, 'start')
    s += f'<rect x="1290" y="426" width="26" height="26" fill="{GOLD}"/>' + lab(1326, 447, 'two earlier', 24, 'start')
    return svg(W, H, s, 'Three bars showing how the sample for a symbol of size 1 is changed by the echoes of the two earlier symbols with sizes 0.6 and 0.3: the sum is 1.9, 0.7 or 0.1 depending on the earlier symbols', scale=0.97)


def fig_rule():
    """Symbol time against RMS delay spread, log axes, with the ten-times line."""
    W, H = 1080, 620
    x, y, w, h = 120, 150, 600, 380
    lo, hi = -8, -4                                                  # log10 seconds: 10 ns to 100 µs
    X = lambda v: x + (math.log10(v) - lo) / (hi - lo) * w
    Y = lambda v: y + h - (math.log10(v) - lo) / (hi - lo) * h
    P = lambda pts: ' '.join(f'{X(a):.1f},{Y(b):.1f}' for a, b in pts)
    s = f'<polygon points="{P([(1e-8, 1e-7), (1e-5, 1e-4), (1e-8, 1e-4)])}" fill="#DDF0E6"/>'
    s += f'<polygon points="{P([(1e-8, 1e-7), (1e-5, 1e-4), (1e-4, 1e-4), (1e-4, 1e-8), (1e-8, 1e-8)])}" fill="#FBE6E9"/>'
    s += f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="{GREY}" stroke-width="1.5"/>'
    for v, t in ((1e-8, '10 ns'), (1e-7, '100 ns'), (1e-6, '1 µs'), (1e-5, '10 µs'), (1e-4, '100 µs')):
        s += f'<line x1="{X(v):.1f}" x2="{X(v):.1f}" y1="{y+h}" y2="{y+h+8}" stroke="{INK}" stroke-width="2"/>' + lab(X(v), y + h + 34, t, 22)
        s += f'<line x1="{x}" x2="{x-8}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="{INK}" stroke-width="2"/>' + lab(x - 14, Y(v) + 8, t, 22, 'end')
    s += lab(x + w / 2, y + h + 76, 'RMS delay spread σ (log scale)', 26, 'middle', INK, 600)
    s += lab(x - 100, y - 18, 'symbol time T', 26, 'start', INK, 600)
    s += f'<line x1="{X(1e-8):.1f}" y1="{Y(1e-7):.1f}" x2="{X(1e-5):.1f}" y2="{Y(1e-4):.1f}" stroke="{NAVY}" stroke-width="5"/>'
    s += lab(X(1.5e-8), Y(2.2e-8), 'T below 10σ: expect an equalizer', 24, 'start', RED, 700)
    s += lab(X(1.2e-8), Y(6e-5), 'T above 10σ: ISI small', 24, 'start', GREEN, 700)
    s += lab(X(1.5e-6), Y(2.6e-5) , 'T = 10 σ', 24, 'start', NAVY, 700)
    for name, T in (('GSM, 3.69 µs', 1 / 270.833e3), ('5 Msymbol/s', 1 / 5e6), ('20 Msymbol/s', 1 / 20e6)):
        s += f'<line x1="{x}" x2="{x+w}" y1="{Y(T):.1f}" y2="{Y(T):.1f}" stroke="{BLUE}" stroke-width="3" stroke-dasharray="14 8"/>'
        s += lab(x + w + 14, Y(T) + 8, name, 24, 'start', BLUE, 700)
    s += lab(x - 100, 36, 'Typical delay spread (Chapter 2)', 24, 'start', INK, 700)
    for k, (name, (a, b), col) in enumerate((('indoor', (1e-8, 1e-6), '#9FB6E3'), ('urban', (1e-6, 1e-5), '#E9B824'), ('rural', (1e-5, 1e-4), '#C8102E'))):
        yy = 52 + k * 30
        s += f'<rect x="{X(a):.1f}" y="{yy}" width="{X(b) - X(a):.1f}" height="24" fill="{col}" fill-opacity="0.8"/>'
        s += lab(X(a) + 8, yy + 19, name, 22, 'start', INK if col != '#C8102E' else '#FFFFFF', 700)
    return svg(W, H, s, 'Symbol time against RMS delay spread on log scales. A diagonal line marks symbol time equal to ten times the delay spread. Above the line ISI is small, below it ISI is likely and an equalizer may be needed. Three dashed lines show the symbol times of GSM, 5 and 20 megasymbols per second. Bars along the top show typical delay spreads for indoor, urban microcell and rural macrocell environments')


def fig_eye_read():
    """One clean eye and one with ISI, both labelled."""
    W, H = 1640, 560
    s = lab(420, 36, 'No ISI: wide open', 30, 'middle', GREEN, 700) + lab(1220, 36, 'With ISI: nearly shut', 30, 'middle', RED, 700)
    s += eye_svg(np.array([1.0]), 140, 60, 560, 380, BLUE) + eye_svg(V.H, 940, 60, 560, 380, BLUE)
    # opening arrows
    s += f'<line x1="420" x2="420" y1="{60+190-0.85*190}" y2="{60+190+0.85*190}" stroke="{GREEN}" stroke-width="5"/>'
    s += f'<rect x="432" y="240" width="118" height="30" fill="#FFFFFF"/>' + lab(441, 264, 'opening', 24, 'start', GREEN, 700)
    s += lab(1220, 480, 'time: two symbols', 26, 'middle', GREY, 600) + lab(420, 480, 'time: two symbols', 26, 'middle', GREY, 600)
    s += lab(420, 520, 'The receiver decides in the middle of the eye.', 26, 'middle', INK, 600)
    s += lab(1220, 520, 'Little room is left for noise.', 26, 'middle', INK, 600)
    return svg(W, H, s, 'Two eye diagrams made by overlaying many symbol intervals. Left: an open eye with two clear levels at the decision instant. Right: the eye of a channel with echoes, where the levels spread and nearly close the opening', scale=0.97)


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append('''<section class="slide cover" data-p="">
 <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">
  <div>
   <p class="cv-eb">EE 414 &nbsp;•&nbsp; Wireless Communications</p>
   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>
   <p class="cv-ch">CHAPTER 4</p>
   <p class="cv-t" style="margin-top:18px">Equalization<br>and OFDM</p>
  </div>
  <p class="bignum">4</p>
 </div>
 <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; intersymbol interference, zero-forcing and MMSE equalizers, multicarrier modulation, OFDM, cyclic prefix, LTE and 5G NR</p></div>
 <aside>Cover of the Chapter 4 deck.</aside>
</section>
''')
    toc = ['Intersymbol interference', 'Equalizers: zero-forcing and MMSE', 'Many slow carriers', 'The FFT and the cyclic prefix', 'OFDM in LTE, Wi-Fi and 5G NR']
    items = ''.join(f'<p><b>{i+1}</b>{t}</p>' for i, t in enumerate(toc))
    out.append(slide('Contents', 'What this chapter covers', f'<div class="stage"><div class="toc">{items}</div>'
                     '<p class="ann" style="margin-top:30px">Weeks 8 and 9. Chapter 2 showed that echoes smear symbols in time. This chapter answers one question: <b>how does a receiver cope when echoes overlap the next symbol?</b> One answer works on a single fast carrier (equalizers). The other splits the band into many slow carriers (OFDM).</p></div>',
                     aside='Sections of Chapter 4.'))

    out.append(opener(1, EB1, 'Chapter 2 gave us the delay spread. Here we see what it does to a stream of symbols.'))

    body = ('<div class="stage">' + fig_echo()
            + '<p class="lead f" style="margin-top:14px">A second path delivers a weaker copy of every symbol, <b>one symbol time late</b>. The copy of one symbol lands on top of the next. This overlap is <b>intersymbol interference (ISI)</b>.</p></div>')
    out.append(slide(EB1, 'When echoes overlap the next symbol', body, aside='Learns: ISI as the time-domain view of a frequency-selective channel (Chapter 2). Smooth pulses, three symbols + - +, echo one symbol late and 0.6 times as strong; received values at the sampling instants are 1.0, -0.4, 0.4 (simulated in sec_a.fig_echo). Goldsmith 2005 Sec. 11.1; NYU Digital Comm Unit 08.'))

    body = ('<div class="stage">' + fig_contrib()
            + '<p class="lead f" style="margin-top:10px">At the sampling instant the receiver sees <b>this symbol plus echoes of the earlier ones</b>. Their signs are random, so the echoes sometimes add and sometimes subtract.</p>'
            + '<p class="ann f" style="margin-top:8px">Example channel: echoes of 0.6 and 0.3 of the size of the symbol. In the worst case only 0.1 of the symbol is left, so a little noise causes an error. More power does not help: the echoes grow with the symbol, so ISI sets an error floor.</p></div>')
    out.append(slide(EB1, 'Each sample is a sum', body, aside='Learns: the received sample is the symbol plus ISI terms from earlier symbols. Channel taps 1, 0.6, 0.3 (illustrative); sums 1.9, 0.7, 0.1 are the three cases drawn (arithmetic, sec_a.fig_contrib). The worst-case margin is the eye opening 1 - 0.6 - 0.3 = 0.1. Raising the power scales the echoes too, so the BER cannot fall below an ISI floor (irreducible error floor; Stanford EE359 lecture 10).'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1080px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_rule()}</div><div>'
            + '<div class="f">' + M('T_s \\gtrsim 10\\,\\sigma_\\tau', 54) + '</div>'
            + '<p class="lead f" style="font-size:30px;margin-top:16px">Rule of thumb: ISI stays small when the <b>symbol time is at least about ten times the RMS delay spread</b>.</p>'
            + '<p class="ann f" style="margin-top:12px">Same idea as Chapter 2, seen in time: a symbol shorter than the echoes cannot hide them. The factor 10 is approximate.</p>'
            + '</div></div></div>')
    out.append(slide(EB1, 'The symbol time rule', body, aside='Learns: Ts >= about 10 sigma means ISI is small (Week 8 formula of the course plan). Delay-spread bands: Chapter 2 values.DELAY_TYPICAL (Goldsmith March 2020 draft Sec. 3.1): indoor 10 ns to 1 us, urban microcell 1 to 10 us, rural macrocell 10 to 100 us. The rule of thumb is approximate; Goldsmith writes the condition as Ts much larger than sigma. GSM symbol time 3.69 us from 270.833 ksymbol/s (3GPP TS 45.001). Chapter 2 called a channel flat when B is at most Bc/5; the safer factor 10 is used here for ISI.', k=0.97))

    # Example 1
    G_, S5, S20 = list(V.SYSTEMS); O_, C_ = list(V.SIGMAS)
    def tcell(T): return f'{T*1e6:.2f} µs' if T >= 1e-6 else f'{T*1e9:.0f} ns'
    rows = []
    cols = {'ISI small': GREEN, 'some ISI': GOLD, 'heavy ISI': RED}
    name = {'none': 'ISI small', 'short': 'some ISI', 'long': 'heavy ISI'}
    for sname, nm in ((G_, 'GSM'), (S5, '5 Msymbol/s'), (S20, '20 Msymbol/s')):
        for e in (O_, C_):
            T, r, v = V.EX1[(sname, e)]
            rows.append([nm, tcell(T), e.split(' (')[0] + ' ' + e.split('(')[1].rstrip(')'), f'{r:.2g}' if r < 10 else f'{r:.0f}', name[v]])
    stmt = 'Three links send single-carrier symbols: GSM at 270.833 ksymbol/s, and two assumed systems at 5 and 20 Msymbol/s. The RMS delay spread is 50 ns in an office and 1 µs in a city street (Chapter 2).'
    qs = [('a', 'Find the symbol time of each link.', True), ('b', 'Divide it by the delay spread. As a rough guide: ratio 10 or more, ISI small; 1 to 10, some ISI; below 1, heavy ISI.', True)]
    sol = (solhead()
           + f'<div class="f" style="margin-top:12px">{table(rows, ["Link", "Symbol time T", "Environment", "T / σ", "Verdict"], [220, 220, 270, 120, 330], 28, colors={k: v for k, v in cols.items()})}</div>'
           + '<p class="ann f" style="margin-top:12px">The faster the symbols, the more likely ISI becomes. At 20 Msymbol/s in a city street the RMS delay spread equals <b>20 symbol intervals</b>.</p>')
    out.append(example(EB1, 'Which links need an equalizer?', 'Example 1', 'EXAMPLE', stmt, qs, sol, cols=560, k=0.92))
    out[-1] = out[-1].replace('<aside>Example.</aside>', '<aside>Example 1. values.EX1: T = 1/rate (GSM 3.69 us, 0.2 us, 50 ns), ratio T/sigma, verdict thresholds 10 and 1 (values.verdict; a rough guide, not exact limits). The 5 and 20 Msymbol/s systems are assumptions of the example; delay spreads as in Chapter 2.</aside>')

    body = ('<div class="stage">' + fig_eye_read()
            + '<p class="ann f" style="margin-top:10px">An <b>eye diagram</b> overlays many two-symbol stretches of the received waveform. Where the traces stay apart at the decision instant, the receiver can tell the symbols apart. Right: the example channel of the next section, without noise.</p></div>')
    out.append(slide(EB1, 'The eye diagram', body, aside=f'Learns: how to read an eye diagram. Raised-cosine pulses (roll-off 0.5), 140 random BPSK symbols, noise-free (sec_a.fig_eye_read). Right eye: symbol-spaced channel h = {np.round(V.H, 3).tolist()} (unit energy); worst-case opening {eye_opening(V.H):.2f} of the main tap (values.H, common.eye_opening). Eye diagram before and after the equalizer is the plan visual for Week 8.'))

    out.append(summary_slide(EB1, EB1, [
        ('ISI', '<p class="lead" style="font-size:32px">Echoes late by about a symbol land on the next symbol. The sample is the symbol plus echoes of earlier ones.</p>'),
        ('The rule', M('T_s \\gtrsim 10\\,\\sigma_\\tau', 40) + '<p class="ann" style="margin-top:6px">If it holds, ISI is small. If not, expect to need an equalizer.</p>'),
        ('Faster means worse', '<p class="lead" style="font-size:32px">Raising the symbol rate shortens $T_s$ and makes the same echoes span more symbols.</p>'),
        ('Eye diagram', '<p class="lead" style="font-size:32px">A wide eye means safe decisions. ISI closes the eye.</p>')],
        'thinking that a short delay spread never matters. What counts is the delay spread <b>compared with the symbol time</b>.'))
    return out
