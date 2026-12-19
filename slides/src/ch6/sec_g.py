"""Chapter 6, Section 6 (part 2): 6G directions, summary, Chapter 6 in one page and the course in one page."""
from common import *

EB6 = '5G, 6G and beyond'


def fig_6g():
    W, H = 1640, 520
    sc = [('Immersive communication', BLUE), ('Hyper-reliable, low-latency', RED), ('Massive communication', GREEN), ('Ubiquitous connectivity', GOLD), ('AI and communication', '#7A4FB5'), ('Integrated sensing and communication', '#2A9DA8')]
    cx, cy = 500, 270
    s = ''
    for k, (t, c) in enumerate(sc):
        a = math.radians(-90 + 60 * k); x, y = cx + 330 * math.cos(a), cy + 215 * math.sin(a)
        s += f'<line x1="{cx}" y1="{cy}" x2="{x:.0f}" y2="{y:.0f}" stroke="{c}" stroke-width="3"/><rect x="{x-150:.0f}" y="{y-34:.0f}" width="300" height="68" fill="#FFFFFF" stroke="{c}" stroke-width="4"/>'
        words = t.split(' ', 1) if len(t) > 24 else [t]
        if len(t) > 24:
            parts = t.split(' ', 2); words = [' '.join(parts[:2]), parts[2]] if len(parts) == 3 else [parts[0], parts[1]]
        for i, w in enumerate(words): s += lab(x, y - 4 + i * 28 - (0 if len(words) > 1 else -8), w, 22, 'middle', INK, 700)
    s += f'<circle cx="{cx}" cy="{cy}" r="90" fill="{NAVY}"/>' + lab(cx, cy - 4, 'IMT-2030', 30, 'middle', '#FFFFFF', 700) + lab(cx, cy + 32, '6G vision', 24, 'middle', '#FFFFFF', 600)
    s += lab(1050, 100, 'Vision values (targets, not standards):', 28, 'start', NAVY, 700)
    for i, (a, b) in enumerate((('peak rate', '50 to 200 Gbit/s'), ('latency', '0.1 to 1 ms'), ('device density', 'up to 10⁸ per km²'))):
        s += lab(1050, 170 + i * 58, a, 26, 'start', GREY, 600) + lab(1290, 170 + i * 58, b, 30, 'start', INK, 700)
    s += lab(1050, 372, 'Research: sub-THz bands, intelligent surfaces,', 26, 'start', INK, 600) + lab(1050, 406, 'AI in the radio, satellites with phones.', 26, 'start', INK, 600)
    s += lab(1050, 460, 'First systems expected around 2030.', 26, 'start', RED, 700)
    return svg(W, H, s, 'A ring of six IMT-2030 usage scenarios around the centre: immersive communication, hyper-reliable low-latency communication, massive communication, ubiquitous connectivity, AI and communication, integrated sensing and communication. Right: vision targets of 50 to 200 gigabit per second, 0.1 to 1 millisecond and up to 10 to the 8 devices per square kilometre', scale=0.97)


def fig_onepage():
    W, H = 1640, 520
    def bx(x, y, w, h, t1, t2, col=NAVY):
        return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#FFFFFF" stroke="{col}" stroke-width="4"/><rect x="{x}" y="{y}" width="{w}" height="46" fill="{col}"/>' + lab(x + w / 2, y + 34, t1, 26, 'middle', ink_on(col), 700) + lab(x + w / 2, y + 90, t2, 24, 'middle', INK, 600)
    s = ''
    row1 = [('Reuse', 'cluster N = i²+ij+j²', BLUE), ('Interference', 'SIR ≈ (D/R)ⁿ / 6', RED), ('Sectors, splitting', '+4.8 dB; 4× cells', GREEN), ('Handoff', 'margin, guard channels', GOLD)]
    row2 = [('Traffic', 'A = λ·H, Erlang B', '#7A4FB5'), ('Capacity chain', 'channels → users', '#2A9DA8'), ('Coverage', 'link budget → radius', BLUE)]
    for i, (a, b, c) in enumerate(row1): s += bx(10 + i * 405, 10, 380, 130, a, b, c)
    for i, (a, b, c) in enumerate(row2): s += bx(10 + i * 405, 190, 380, 130, a, b, c)
    s += bx(1225, 190, 380, 130, 'LTE, 5G, 6G', 'OFDMA, mmWave, beams', NAVY)
    for i in range(3): s += wire(392 + i * 405, 75, 415 + i * 405, 75)
    s += wire(1000, 142, 1000, 186, GREY) + wire(392, 255, 412, 255) + wire(797, 255, 817, 255) + wire(1202, 255, 1222, 255)
    s += f'<rect x="10" y="370" width="1595" height="120" fill="{tint(NAVY, 0.92)}" stroke="{NAVY}" stroke-width="3"/>'
    s += lab(30, 416, 'Planning loop:', 28, 'start', NAVY, 700) + lab(250, 416, 'SIR target → N → channels per cell → Erlang B → users per cell → cells from the link budget.', 25, 'start', INK, 600)
    s += lab(30, 460, 'Remember:', 28, 'start', RED, 700) + lab(250, 460, 'power does not cure interference; big pools are efficient; mmWave needs beams.', 25, 'start', INK, 600)
    return svg(W, H, s, 'Flow diagram of Chapter 6: reuse, interference, sectors and splitting, handoff; then traffic with Erlang B, the capacity chain, coverage and the move to LTE, 5G and 6G; and a loop for planning a network', scale=0.97)


def fig_course():
    W, H = 1640, 520
    chs = [('1', 'Channel', 'path loss, shadowing, link budget', BLUE), ('2', 'Fading', 'multipath, Doppler, delay spread', RED), ('3', 'Modulation, diversity', 'BER in fading, combining', GREEN),
           ('4', 'Equalizer, OFDM', 'undo ISI; subcarriers', GOLD), ('5', 'Many users', 'spreading, multiple access', '#7A4FB5'), ('6', 'Cells', 'reuse, Erlang B, 5G', '#2A9DA8')]
    s = ''
    for k, (n, t, d, c) in enumerate(chs):
        x = 10 + k * 270
        s += f'<rect x="{x}" y="60" width="248" height="340" fill="#FFFFFF" stroke="{c}" stroke-width="5"/><rect x="{x}" y="60" width="248" height="90" fill="{c}"/>' + lab(x + 124, 126, f'Ch. {n}', 38, 'middle', ink_on(c), 700)
        s += lab(x + 124, 210, t.split(',')[0], 28, 'middle', INK, 700)
        if ',' in t: s += lab(x + 124, 244, t.split(',')[1].strip(), 28, 'middle', INK, 700)
        for i, w in enumerate(d.split(', ') if len(d) > 22 else [d]): s += lab(x + 124, 290 + i * 32, w, 24, 'middle', GREY, 600)
        if k < 5: s += wire(x + 250, 210, x + 268, 210)
    s += f'<line x1="10" x2="1600" y1="450" y2="450" stroke="{INK}" stroke-width="3"/>' + arrowhead(1612, 450, 1, 0, INK, 16)
    s += lab(30, 438, 'one link', 26, 'start', NAVY, 700) + lab(1590, 438, 'a whole network', 26, 'end', NAVY, 700)
    s += lab(820, 496, 'Understand the channel, build a reliable link, share it among users, then tile the map with cells.', 28, 'middle', INK, 600)
    return svg(W, H, s, 'Six boxes in a chain for the six chapters: channel, fading, modulation and diversity, equalizer and OFDM, many users, cells; an arrow below runs from one link to a whole network', scale=0.97)


def build():
    out = []
    out.append(slide(EB6, '6G directions', stage(fig_6g(), '6G is still <b>research and vision</b>. The ITU has named six scenarios for IMT-2030. The numbers on the right are the <b>2023 vision values</b>, not results. A later ITU requirements report (M.2576, 2026) may set different values: check it.'),
                     aside='Learns: 6G directions (Week 14). Six usage scenarios of Recommendation ITU-R M.2160 (2023): immersive communication; massive communication; hyper-reliable and low-latency communication; ubiquitous connectivity; artificial intelligence and communication; integrated sensing and communication. Capability values in M.2160 are research examples (peak data rate 50, 100 or 200 Gbit/s; latency 0.1 to 1 ms; connection density up to 10^8 per km2); these are 2023 research examples; ITU-R has since worked on requirements (report M.2576, reported as approved in November 2026; not checked against the text here). Timing is an expectation (values.IMT2030).'))

    out.append(summary_slide(EB6, '4G, 5G and 6G', [
        ('LTE', '<p class="lead" style="font-size:32px">OFDMA, reuse 1 in every cell. Peak rate counted from the resource grid: 100.8 Mbit/s per layer.</p>'),
        ('5G bands', '<p class="lead" style="font-size:32px">FR1 below 7.125 GHz; FR2 from 24.25 GHz. mmWave loses 18 dB more than 3.5 GHz.</p>'),
        ('Beams', '<p class="lead" style="font-size:32px">An array of antennas steers a narrow beam. An ideal 64-element array gives about 18 dB. Massive MIMO serves several users at once.</p>'),
        ('Targets', '<p class="lead" style="font-size:32px">5G: 20 Gbit/s, 1 ms, 10⁶ devices per km². 6G: a vision for about 2030.</p>')],
        'quoting a target as a result. Standards state goals; a real network delivers less, and only in good places.'))

    out.append(slide('Chapter 6', 'Chapter 6 in one page', '<div class="stage">' + fig_onepage()
                     + '<p class="ann f" style="margin-top:14px">Cells turn a limited spectrum into a network for millions. Chapter 1 gave the path loss, Chapter 4 the OFDM grid and Chapter 5 the multiple access that this chapter reuses.</p></div>',
                     cls='dark', aside='Chapter summary: cellular concept, reuse and SIR, sectoring, splitting, handoff, Erlang B, capacity and coverage, generations, 5G beams and 6G directions.'))

    out.append(slide('The course', 'The course in one page', '<div class="stage">' + fig_course()
                     + '<p class="ann f" style="margin-top:14px">Every number in this course came from one of six tools: a link budget, a fading model, a BER curve, an OFDM grid, a code, or a cell plan.</p></div>',
                     cls='dark', aside='Whole-course summary, Chapters 1 to 6.'))
    return out
