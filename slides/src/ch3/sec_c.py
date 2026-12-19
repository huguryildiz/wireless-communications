"""Chapter 3, Section 3: 'The idea of diversity' (Week 7, first part)."""
import math
from common import *

EB3 = 'The idea of diversity'
SKY = '#6C8FD0'
AVG = 20.0


# ---------------------------------------------------------------- figures
def fig_two_branches():
    W, H = 1640, 520
    c1, c2 = Channel(seed=5), Channel(seed=21)
    fd, t1 = 3, 2.0
    p = Plot(110, 50, 1330, 380, (0, t1), (-5, 35), xname='s', yname='SNR per bit (dB)', xt=[(0, '0'), (1, '1'), (2, '2')], yt=[(0, '0'), (10, '10'), (20, '20'), (30, '30')], xaxis_at=-5, grid=True, tsize=24)
    t1s = [(t, AVG + d) for t, d in c1.trace(fd, 0, t1, 1000)]
    t2s = [(t, AVG + d) for t, d in c2.trace(fd, 0, t1, 1000)]
    p.hline(10, color=GREY, dash='10 8', width=2.5)
    p.text(t1 * 1.01, 10, 'needed: 10 dB', 24, 'start', GREY, dy=8, weight=600)
    p.path(t1s, color=BLUE, width=3.5)
    p.path(t2s, color=RED, width=3.5)
    # mark time stretches where each branch is below the needed 10 dB
    s = p.svg()
    for tr, y0, c in ((t1s, 462, BLUE), (t2s, 486, RED)):
        run = None
        for (t, v) in tr + [(t1 + 1, 99)]:
            if v < 10 and run is None: run = t
            if v >= 10 and run is not None:
                s += f'<rect x="{p.X(run):.1f}" y="{y0}" width="{max(p.X(t)-p.X(run),3):.1f}" height="14" fill="{c}"/>'; run = None
    s += lab(110, 455, 'branch 1 below 10 dB', 22, 'start', BLUE, 700) if False else ''
    s += lab(1450, 476, 'branch 1 low', 22, 'start', BLUE, 700) + lab(1450, 500, 'branch 2 low', 22, 'start', RED, 700)
    s += lab(1450, 100, 'branch 1', 26, 'start', BLUE, 700) + lab(1450, 136, 'branch 2', 26, 'start', RED, 700)
    both = sum(1 for (a, x), (b, y) in zip(t1s, t2s) if x < 10 and y < 10) / len(t1s)
    return svg(W, H, s, 'Two simulated SNR traces of independent branches over 2 seconds with a 10 dB requirement. Each branch dips below it at different times; bars under the plot mark the low stretches of each branch, which almost never overlap', scale=0.97), both


def fig_outage_n():
    W, H = 1000, 520
    ns = (1, 2, 3, 4)
    p = Plot(130, 40, 780, 330, (0.5, 4.5), (-5, 0), xname='', yname='outage', xt=[(n, f'{n}') for n in ns], yt=[(0, '100 %'), (-1, '10 %'), (-2, '1 %'), (-3, '0.1 %'), (-4, '0.01 %'), (-5, '0.001 %')], xaxis_at=-5, grid=True, tsize=26)
    s = ''
    for n in ns:
        pv = V.p_out_n(10, n)
        lv = math.log10(pv)
        x0, x1 = p.X(n - 0.28), p.X(n + 0.28)
        s += f'<rect x="{x0:.1f}" y="{p.Y(lv):.1f}" width="{x1-x0:.1f}" height="{p.Y(-5)-p.Y(lv):.1f}" fill="{[SKY, BLUE, NAVY, RED][n-1]}"/>'
        s += lab(p.X(n), p.Y(lv) - 12, pct(pv) if pv >= 1e-3 else f'{pv*100:.3f} %', 26, color=INK, weight=700)
    s = p.svg() + s + lab(130 + 390, 440, 'number of independent branches', 28, color=INK, weight=600)
    return svg(W, H, s, 'Bar chart on a log axis of the outage probability for 1, 2, 3 and 4 independent branches at a 10 dB gap: 9.5 percent, 0.91 percent, 0.086 percent and 0.0082 percent', scale=0.97)


def pct(p):
    v = p * 100
    return f'{v:.1f} %' if v >= 1 else f'{v:.2f} %' if v >= 0.1 else f'{v:.3f} %' if v >= 0.01 else f'{v:.4f} %'


def phone(x, y, w=110, h=210):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="16" fill="#FFFFFF" stroke="{NAVY}" stroke-width="3.5"/><rect x="{x+10}" y="{y+22}" width="{w-20}" height="{h-60}" rx="6" fill="{LIGHT}"/>'


def fig_types():
    W, H = 1640, 560
    boxes = [('Space', 'two antennas', 'about λ/2 or more apart', 'cost: extra antenna and receiver'),
             ('Time', 'the same data twice', 'sent more than T_{c} apart', 'cost: delay and capacity'),
             ('Frequency', 'two carriers', 'more than B_{c} apart', 'cost: more bandwidth'),
             ('Polarization', 'vertical and horizontal', 'two antenna orientations', 'cost: dual-polarized antenna')]
    s = ''
    for i, (t, a, b, c) in enumerate(boxes):
        x = 20 + i * 405
        s += f'<rect x="{x}" y="20" width="380" height="520" rx="14" fill="{LIGHT}" stroke="{NAVY}" stroke-width="2.5"/>' + lab(x + 190, 70, t, 38, color=NAVY, weight=700)
        cx = x + 190
        if i == 0:                                                        # two antennas on a phone, two ray colours
            s += phone(cx - 55, 120, 110, 190)
            for dx, col in ((-34, BLUE), (34, RED)):
                s += f'<line x1="{cx+dx}" y1="120" x2="{cx+dx}" y2="92" stroke="{col}" stroke-width="5"/><circle cx="{cx+dx}" cy="88" r="7" fill="{col}"/>'
            s += f'<line x1="{cx-34}" y1="85" x2="{x+30}" y2="100" stroke="{BLUE}" stroke-width="3" stroke-dasharray="10 6"/><line x1="{cx+34}" y1="85" x2="{x+350}" y2="100" stroke="{RED}" stroke-width="3" stroke-dasharray="10 6"/>'
        elif i == 1:                                                      # two packets far apart in time
            s += f'<line x1="{x+30}" y1="230" x2="{x+350}" y2="230" stroke="{GREY}" stroke-width="2"/>'
            s += f'<rect x="{x+45}" y="190" width="70" height="40" fill="{BLUE}"/><rect x="{x+265}" y="190" width="70" height="40" fill="{RED}"/>'
            s += lab(x + 80, 260, 'copy 1', 22, color=BLUE, weight=700) + lab(x + 300, 260, 'copy 2', 22, color=RED, weight=700)
            s += f'<line x1="{x+118}" y1="170" x2="{x+262}" y2="170" stroke="{INK}" stroke-width="3"/>' + arrowhead(x + 262, 170, 1, 0, INK, 12) + arrowhead(x + 118, 170, -1, 0, INK, 12) + lab(cx, 155, '> T_{c}', 26, color=INK, weight=700)
        elif i == 2:                                                      # two bands on a response curve
            pts = [(x + 30 + 320 * k / 100, 250 - 50 * math.sin(k / 100 * 9) ** 2 * 0 - 45 * abs(math.sin(k / 100 * 6.5)) + 20) for k in range(101)]
            s += '<path d="' + ''.join(('M' if k == 0 else 'L') + f'{a:.1f} {b:.1f}' for k, (a, b) in enumerate(pts)) + f'" fill="none" stroke="{GREY}" stroke-width="3"/>'
            s += f'<rect x="{x+60}" y="150" width="34" height="130" fill="{BLUE}" opacity="0.55"/><rect x="{x+270}" y="150" width="34" height="130" fill="{RED}" opacity="0.55"/>'
            s += f'<line x1="{x+95}" y1="140" x2="{x+270}" y2="140" stroke="{INK}" stroke-width="3"/>' + arrowhead(x + 270, 140, 1, 0, INK, 12) + arrowhead(x + 95, 140, -1, 0, INK, 12) + lab(cx, 125, '> B_{c}', 26, color=INK, weight=700)
        else:                                                             # vertical and horizontal antennas
            s += f'<line x1="{cx-60}" y1="270" x2="{cx-60}" y2="140" stroke="{BLUE}" stroke-width="9"/><line x1="{cx+10}" y1="240" x2="{cx+140}" y2="240" stroke="{RED}" stroke-width="9"/>'
            s += lab(cx - 60, 305, 'vertical', 22, color=BLUE, weight=700) + lab(cx + 75, 305, 'horizontal', 22, color=RED, weight=700)
        s += lab(cx, 360, a, 26, color=INK, weight=700) + lab(cx, 400, b, 22, color=INK, weight=600) + lab(cx, 480, c, 22, color=RED, weight=700)
    return svg(W, H, s, 'Four panels: space diversity with two antennas on a phone, time diversity with the same data sent twice more than the coherence time apart, frequency diversity with two carriers more than the coherence bandwidth apart, and polarization diversity with a vertical and a horizontal antenna, each with its cost', scale=0.97)


def fig_corr():
    W, H = 1000, 540
    p = Plot(110, 50, 760, 380, (0, 2), (-0.4, 1.05), xname='λ', yname='correlation of the two branches', xt=[(0, '0'), (0.5, '0.5'), (1, '1'), (1.5, '1.5'), (2, '2')], yt=[(0, '0'), (0.5, '0.5'), (1, '1')], xaxis_at=-0.4, yaxis_at=0, grid=True, tsize=24)
    p.curve(lambda d: V.j0(2 * math.pi * d), 0, 2, color=BLUE, width=4.5, n=200)
    p.hline(0, color=GREY, dash='5 5', width=1.5)
    p.vline(V.SPACING_ZERO, color=RED, dash='7 6', width=2.5, y0=-0.4, y1=0)
    p.dot(V.SPACING_ZERO, 0, RED, 9)
    p.text(V.SPACING_ZERO, 0, '0.38 λ: first zero', 24, 'start', RED, dx=14, dy=-34, weight=700)
    p.vline(0.5, color=GREEN, dash='7 6', width=2.5, y0=-0.4, y1=V.j0(math.pi))
    p.dot(0.5, V.j0(math.pi), GREEN, 9)
    p.text(0.5, V.j0(math.pi), 'λ/2: about −0.3', 24, 'start', GREEN, dx=16, dy=52, weight=700)
    s = p.svg() + lab(490, 515, 'antenna spacing (wavelengths)', 26, color=INK, weight=600)
    return svg(W, H, s, 'Correlation between two antennas against spacing in wavelengths for scattering from all directions: it falls from 1, first reaches zero at 0.38 wavelength, and then oscillates with small values', scale=0.97)


def fig_phone():
    W, H = 760, 420
    s = f'<rect x="270" y="30" width="110" height="360" rx="20" fill="#FFFFFF" stroke="{NAVY}" stroke-width="4"/>'
    for y, c in ((46, BLUE), (374, RED)):
        s += f'<circle cx="325" cy="{y}" r="9" fill="{c}"/>'
    s += f'<line x1="430" y1="46" x2="430" y2="374" stroke="{INK}" stroke-width="3"/>' + arrowhead(430, 46, 0, -1, INK, 12) + arrowhead(430, 374, 0, 1, INK, 12)
    s += lab(445, 220, 'about 15 cm', 26, 'start', INK, 700) + lab(325, 410, 'phone', 22, color=GREY, weight=600)
    return svg(W, H, s, 'A phone about 15 centimetres long with an antenna near each end', scale=0.9)


def fig_demo_preview():
    W, H = 1250, 520
    ch1, ch2 = Channel(seed=5), Channel(seed=21)
    p = Plot(110, 40, 980, 380, (0, 2), (-5, 35), xname='s', yname='SNR (dB)', xt=[(0, '0'), (1, '1'), (2, '2')], yt=[(0, '0'), (10, '10'), (20, '20'), (30, '30')], xaxis_at=-5, grid=True, tsize=24)
    p.path([(t, AVG + d) for t, d in ch1.trace(3, 0, 2, 800)], color=SKY, width=2.5)
    p.path([(t, AVG + d) for t, d in ch2.trace(3, 0, 2, 800)], color='#E49AA6', width=2.5)
    s1, s2 = ch1.trace(3, 0, 2, 800), ch2.trace(3, 0, 2, 800)
    mrc = []
    for (t, a), (_, b) in zip(s1, s2):
        mrc.append((t, AVG + 10 * math.log10(10 ** (a / 10) + 10 ** (b / 10))))
    p.path(mrc, color=NAVY, width=4.5)
    return svg(W, H, p.svg(), 'Preview of the combining demo: two faint branch traces and a bold combined trace on top', scale=0.95)


# ---------------------------------------------------------------- slides
def build():
    out = [opener(3, EB3, 'If one copy of the signal is in a fade, a second copy may not be.')]

    f, both = fig_two_branches()
    body = ('<div class="stage">' + f
            + '<p class="ann f" style="margin-top:8px">Simulated, average SNR 20 dB per branch, two branches at walking speed, whose fades are independent. Each branch dips below the 10 dB it needs, but at <b>different times</b>. The link is in trouble only when <b>both</b> are low together.</p></div>')
    out.append(slide(EB3, 'Two copies, two fades', body, st='Simulated', aside=f'Learns: independent branches fade at different times. common.Channel seeds 5 and 21, 3 Hz Doppler (walking speed), 2 s. Both below 10 dB at the same time in {both*100:.2f} % of the samples; each alone is below 10 dB much more often.'))

    rows = ''.join(f'{pct(V.p_out_n(10, n))}, ' for n in (1, 2, 3, 4))
    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1000px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_outage_n()}</div><div>'
            + '<p class="lead" style="font-size:30px">With one branch the outage at a 10 dB gap is <b>9.5 %</b>.</p>'
            + '<p class="ann f" style="margin-top:14px">If the branches fade independently and the receiver <b>selects the best one</b>, the link fails only when <b>all</b> branches are below the threshold. The probabilities multiply: 0.095 × 0.095 ≈ 0.009.</p>'
            + '<p class="ann f" style="margin-top:10px">Each extra branch cuts the outage about ten times here. Combining weak branches (later in this chapter) can do even better.</p>'
            + '</div></div></div>')
    out.append(slide(EB3, 'Both deep at once is rare', body, aside=f'Learns: outage with N independent Rayleigh branches and selection = p^N (values.p_out_n at a 10 dB gap): {rows.strip(", ")}. Assumes independent, identically distributed Rayleigh branches and selection of the best branch; for maximal-ratio combining the outage is lower still.'))

    body = ('<div class="stage">' + fig_types()
            + '<p class="ann f" style="margin-top:8px">Diversity works best when the copies fade <b>independently</b>; strong correlation removes the protection against deep fades. Each kind of diversity uses a scale from Chapter 2: wavelength for space, $T_c$ for time, $B_c$ for frequency. In this course we treat <b>receive</b> diversity, with several branches at the receiver.</p></div>')
    out.append(slide(EB3, 'Where do independent copies come from?', body, aside='Learns: space, time, frequency and polarization diversity and what each costs. Rules of thumb: antennas about half a wavelength or more apart (more at a base station), repetition later than the coherence time, carriers further apart than the coherence bandwidth, orthogonal polarizations (reflections scramble the polarization, so the two fade nearly independently). Goldsmith 2005 Ch 7; Ottawa Lecture 11.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1000px 1fr;gap:30px;align-items:center">'
            + f'<div>{fig_corr()}</div><div>'
            + '<p class="lead" style="font-size:30px">Two antennas fade alike when they are close. The correlation falls as they move apart.</p>'
            + li('Scattering from all directions, as around a phone: the first zero is at about <b>0.4 λ</b>.')
            + li('<b>λ/2</b> is the usual design rule: the branches are only weakly related.')
            + li('Not exact: the curve wiggles. At a base station the scattering comes from a narrow range of angles, so it needs <b>many wavelengths</b>.')
            + '</div></div></div>')
    out.append(slide(EB3, 'Space diversity: how far apart?', body, aside=f'Learns: correlation of two antennas against spacing for uniform scattering around the receiver: J0(2 pi d / lambda) (values.j0; Goldsmith 2005 Ch 3 and 7). First zero at d = {V.SPACING_ZERO:.3f} lambda; at lambda/2 J0(pi) = {V.j0(math.pi):.3f}. Rule of thumb only: correlation below about 0.5 is useful, and half a wavelength does not guarantee independence.', k=0.95))

    sp = V.EX_SPACING
    rows = [[f'{int(f/1e6)} MHz' if f < 1e9 else f'{f/1e9:g} GHz', f'{V.lam(f)*100:.1f} cm', f'{sp[f]*100:.1f} cm', 'fits' if sp[f] < 0.15 else 'too long'] for f in (0.9e9, 2.0e9, 3.5e9)]
    st = Steps()
    stmt = 'A phone is about 15 cm long. It carries two receive antennas for space diversity.'
    qs = [('a', 'Find half a wavelength at 900 MHz, 2 GHz and 3.5 GHz. Does it fit in the phone?', True), ('b', 'The user walks at 5 km/h on 900 MHz. How long after the first copy should a repeat be sent for time diversity?', True)]
    sol = (solhead()
           + '<div class="f" style="margin-top:8px">' + table(rows, ['Carrier', 'Wavelength', 'λ/2', 'In 15 cm'], [190, 220, 190, 220], 28) + '</div>'
           + '<p class="ann f" style="margin-top:10px">Wavelength = 300 / frequency in MHz, in metres. Higher carriers need smaller spacing: antennas fit easily at 2 GHz and above.</p>'
           + f'<p class="ann f" style="margin-top:10px"><b>(b)</b> At 5 km/h and 900 MHz the Doppler shift is {V.EX4_WALK["fd"]:.1f} Hz, so $T_c \\approx 1/f_D$ = <b>{V.EX4_WALK["Tc"]*1000:.0f} ms</b>. The repeat must come about that much later or more: too slow for speech, so time diversity suits delay-tolerant data. ($T_c$ is an estimate, not a sharp limit.)</p>')
    out.append(example(EB3, 'Antennas on a phone', 'Example 4', 'EXAMPLE', stmt, qs, sol, cols=600, k=0.92))
    out[-1] = out[-1].replace('<aside>Example.</aside>', f'<aside>Example 4. values.EX_SPACING: lambda/2 = 16.7 cm, 7.5 cm, 4.3 cm. values.EX4_WALK: f_D = {V.EX4_WALK["fd"]:.2f} Hz, T_c = {V.EX4_WALK["Tc"]:.2f} s (Chapter 2 rules f_D = v/lambda and T_c ~ 1/f_D). At 900 MHz half a wavelength is more than the whole phone width and about the phone length; real phones use closely spaced antennas and accept some correlation.</aside>')

    out.append(summary_slide(EB3, EB3, [
        ('The idea', '<p class="lead" style="font-size:32px">Receive several copies of the signal that fade independently. The link fails only when they are all low.</p>'),
        ('Outage', '<p class="lead" style="font-size:32px">With independent branches and selection the outage is multiplied: 9.5 %, 0.9 %, 0.09 % for 1, 2, 3 branches at a 10 dB gap.</p>'),
        ('Four ways', '<p class="lead" style="font-size:32px">Space, time, frequency, polarization. Each needs separation larger than a Chapter 2 scale.</p>'),
        ('Spacing', '<p class="lead" style="font-size:32px">Half a wavelength is the phone rule of thumb: 17 cm at 900 MHz, 7.5 cm at 2 GHz.</p>')],
        'assuming two antennas always give two independent fades: if the antennas are too close, or the paths come from one direction, the branches fade together and the protection against deep fades shrinks.'))
    return out
