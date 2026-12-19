"""Chapter 1, Section 1: cover, contents and 'Wireless communications today' (Week 1)."""
import math
from lib import *

EB1 = 'Wireless communications today'
LIGHT, SKY = '#EEF2FA', '#6C8FD0'                              # pale fill and light blue for drawings


def li(t):
    """Bullet line that appears on click."""
    return f'<p class="li f"><span class="sq">■</span><span>{t}</span></p>'


def tower(x, y, h=220, color=NAVY):
    """Simple lattice mast with a sector antenna at the top; (x, y) is the foot."""
    s = (f'<line x1="{x-22}" y1="{y}" x2="{x-4}" y2="{y-h}" stroke="{color}" stroke-width="4"/>'
         f'<line x1="{x+22}" y1="{y}" x2="{x+4}" y2="{y-h}" stroke="{color}" stroke-width="4"/>')
    for k in range(1, 5):                                        # cross bracing
        y1, y2 = y - h * (k - 1) / 4, y - h * k / 4
        w1, w2 = 22 - 18 * (k - 1) / 4, 22 - 18 * k / 4
        s += f'<line x1="{x-w1}" y1="{y1}" x2="{x+w2}" y2="{y2}" stroke="{color}" stroke-width="2"/>'
    s += f'<rect x="{x-14}" y="{y-h-46}" width="10" height="46" fill="{RED}"/><rect x="{x+4}" y="{y-h-46}" width="10" height="46" fill="{RED}"/>'
    return s


def phone(x, y, color=NAVY):
    """Small phone icon centred at (x, y)."""
    return (f'<rect x="{x-18}" y="{y-32}" width="36" height="64" rx="7" fill="#FFFFFF" stroke="{color}" stroke-width="3"/>'
            f'<rect x="{x-12}" y="{y-24}" width="24" height="40" fill="{LIGHT}"/>')


def waves(x, y, r0, n=3, color=BLUE, a0=-40, a1=40):
    """Concentric arcs radiating to the right of (x, y)."""
    s = ''
    for k in range(n):
        r = r0 + 26 * k
        p0 = (x + r * math.cos(math.radians(a0)), y + r * math.sin(math.radians(a0)))
        p1 = (x + r * math.cos(math.radians(a1)), y + r * math.sin(math.radians(a1)))
        s += f'<path d="M{p0[0]:.1f} {p0[1]:.1f} A{r} {r} 0 0 1 {p1[0]:.1f} {p1[1]:.1f}" fill="none" stroke="{color}" stroke-width="3"/>'
    return s


# ---------------------------------------------------------------- figures
def fig_wired_vs_wireless():
    W, H = 1640, 420
    s = lab(400, 40, 'Wired link', 32, color=NAVY, weight=700) + lab(1230, 40, 'Wireless link', 32, color=NAVY, weight=700)
    # wired: two boxes joined by a cable
    s += box(60, 150, 200, 100, 'Tx', 34) + box(540, 150, 200, 100, 'Rx', 34)
    s += f'<line x1="260" y1="200" x2="540" y2="200" stroke="{INK}" stroke-width="8"/>'
    s += lab(400, 300, 'one private path', 26, color=GREY) + lab(400, 335, 'loss known and fixed', 26, color=GREY)
    # wireless: open air, several paths, an obstacle and a second user
    s += box(880, 150, 200, 100, 'Tx', 34) + box(1380, 150, 200, 100, 'Rx', 34)
    s += f'<rect x="1150" y="60" width="70" height="90" fill="{LIGHT}" stroke="{GREY}" stroke-width="2"/>'
    s += f'<path d="M1080 190 L1380 190" stroke="{BLUE}" stroke-width="3" fill="none"/>'
    s += f'<path d="M1080 175 L1150 110 L1380 165" stroke="{SKY}" stroke-width="3" fill="none" stroke-dasharray="10 6"/>'
    s += f'<path d="M1080 230 L1230 330 L1380 230" stroke="{SKY}" stroke-width="3" fill="none" stroke-dasharray="10 6"/>'
    s += lab(1230, 380, 'many paths, changing in time', 24, color=BLUE)
    s += phone(1560, 330, RED) + wire(1545, 296, 1520, 260, RED) + lab(1560, 400, 'other users', 24, 'middle', RED)
    return svg(W, H, s, 'A wired link has one private path with a fixed loss; a wireless link has many changing paths, an obstacle and other users sharing the same air', scale=0.92)


def fig_link():
    W, H = 1660, 300
    s = ''
    xs = [('Source', 30), ('Transmitter', 290), ('Receiver', 1070), ('Destination', 1400)]
    for name, x in xs:
        s += box(x, 90, 230, 90, name, 30)
    s += wire(260, 135, 290, 135) + wire(1300, 135, 1400, 135)
    # antennas and channel
    s += f'<line x1="520" y1="135" x2="580" y2="135" stroke="{INK}" stroke-width="2.5"/><line x1="580" y1="135" x2="580" y2="80" stroke="{NAVY}" stroke-width="4"/>'
    s += f'<polygon points="560,60 600,60 580,85" fill="{NAVY}"/>'
    s += f'<line x1="1070" y1="135" x2="1010" y2="135" stroke="{INK}" stroke-width="2.5"/><line x1="1010" y1="135" x2="1010" y2="80" stroke="{NAVY}" stroke-width="4"/>'
    s += f'<polygon points="990,60 1030,60 1010,85" fill="{NAVY}"/>'
    s += f'<rect x="640" y="40" width="310" height="150" rx="18" fill="{LIGHT}" stroke="{SKY}" stroke-width="2" stroke-dasharray="8 6"/>'
    s += waves(600, 75, 40, 3) + lab(795, 125, 'Propagation', 30, color=NAVY, weight=600) + lab(795, 160, 'channel', 30, color=NAVY, weight=600)
    s += lab(405, 230, 'coding, modulation,', 24, color=GREY) + lab(405, 260, 'power amplifier', 24, color=GREY)
    s += lab(795, 230, 'loss, fading, noise,', 24, color=GREY) + lab(795, 260, 'interference', 24, color=GREY)
    s += lab(1185, 230, 'amplify, filter,', 24, color=GREY) + lab(1185, 260, 'demodulate, decode', 24, color=GREY)
    return svg(W, H, s, 'A wireless link: source, transmitter with antenna, propagation channel, receiver with antenna, destination')


def photos():
    """Three AI-generated photos of base-station types, embedded as JPEG data URIs."""
    import base64, pathlib
    here = pathlib.Path(__file__).parent / 'img'                # photo folder beside this file
    items = [('macro', 'Macro site', 'tall mast, covers kilometres'),
             ('rooftop', 'Rooftop site', 'antennas on a building in a city'),
             ('small', 'Small cell', 'on a street pole, covers a street or a square')]
    cells = ''
    for f, name, note in items:                                 # one captioned photo per site type
        b64 = base64.b64encode((here / f'{f}.jpg').read_bytes()).decode()
        cells += (f'<figure style="margin:0;flex:1"><img src="data:image/jpeg;base64,{b64}" alt="{name}: {note}" '
                  f'style="width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:6px;display:block">'
                  f'<figcaption style="margin-top:10px;font-size:26px;color:#1B2A57"><b>{name}</b> · {note}</figcaption></figure>')
    return f'<div style="display:flex;gap:28px;width:1660px">{cells}</div>'


def fig_sites():
    W, H = 1660, 470
    s = ''
    # macro site
    s += tower(260, 380, 260) + f'<rect x="300" y="330" width="90" height="50" fill="{LIGHT}" stroke="{NAVY}" stroke-width="2.5"/>'
    s += f'<line x1="80" y1="380" x2="460" y2="380" stroke="{GREY}" stroke-width="2"/>'
    s += lab(260, 430, 'Macro site', 30, color=NAVY, weight=700) + lab(260, 462, 'tall mast, covers kilometres', 22, color=GREY)
    s += wire(360, 120, 288, 100, RED) + lab(370, 128, 'sector antennas', 22, 'start', RED)
    s += wire(430, 300, 392, 335, RED) + lab(440, 300, 'radio cabinet', 22, 'start', RED)
    # rooftop
    s += f'<rect x="640" y="200" width="260" height="180" fill="{LIGHT}" stroke="{NAVY}" stroke-width="2.5"/>'
    for i in range(3):
        for j in range(4):
            s += f'<rect x="{662+j*60}" y="{220+i*52}" width="36" height="30" fill="#FFFFFF" stroke="{GREY}" stroke-width="1.5"/>'
    s += f'<line x1="700" y1="200" x2="700" y2="140" stroke="{NAVY}" stroke-width="4"/><rect x="692" y="110" width="16" height="40" fill="{RED}"/>'
    s += f'<line x1="840" y1="200" x2="840" y2="140" stroke="{NAVY}" stroke-width="4"/><rect x="832" y="110" width="16" height="40" fill="{RED}"/>'
    s += lab(770, 430, 'Rooftop site', 30, color=NAVY, weight=700) + lab(770, 462, 'antennas on a building in a city', 22, color=GREY)
    # small cell on a street pole
    s += f'<line x1="1250" y1="380" x2="1250" y2="150" stroke="{NAVY}" stroke-width="7"/><line x1="1250" y1="150" x2="1320" y2="150" stroke="{NAVY}" stroke-width="5"/>'
    s += f'<rect x="1232" y="240" width="36" height="56" rx="4" fill="{RED}"/>'
    s += waves(1270, 268, 30, 2, BLUE, -50, 50)
    s += lab(1250, 430, 'Small cell', 30, color=NAVY, weight=700) + lab(1250, 462, 'on a street pole, covers a street or a square', 22, color=GREY)
    s += phone(1460, 340) + phone(1540, 330)
    return svg(W, H, s, 'Drawings of a macro site with sector antennas and a radio cabinet, a rooftop site, and a small cell on a street pole', scale=0.95)


def fig_timeline():
    W, H = 1700, 330
    ev = [(1895, 'Marconi: first radio\ntransmissions'), (1901, 'Radio across\nthe Atlantic'), (1906, 'Fessenden: voice and\nmusic broadcast'),
          (1979, 'First cellular\nservice, Tokyo'), (1983, 'AMPS cellular\nin Chicago (1G)'), (1991, 'First GSM\nnetwork (2G)'),
          (2001, 'First 3G\nnetwork'), (2009, 'First LTE\nnetworks (4G)'), (2019, 'Mobile 5G\nservice launches')]
    x0, x1, t0, t1 = 60, 1640, 1890, 2025
    X = lambda t: x0 + (t - t0) / (t1 - t0) * (x1 - x0)
    s = f'<line x1="{x0}" y1="160" x2="{x1}" y2="160" stroke="{NAVY}" stroke-width="4"/>' + arrowhead(x1 + 10, 160, 1, 0, NAVY, 16)
    for t in (1900, 1925, 1950, 1975, 2000, 2025):
        s += f'<line x1="{X(t):.1f}" y1="152" x2="{X(t):.1f}" y2="168" stroke="{NAVY}" stroke-width="2"/>' + lab(X(t), 196, str(t), 20, color=GREY)
    # place labels alternately above and below, spread the crowded late events
    pos = {1895: (X(1895) + 40, 'up'), 1901: (X(1901) + 160, 'down'), 1906: (X(1906) + 250, 'up'),
           1979: (X(1979) - 150, 'down'), 1983: (X(1983) - 30, 'up'), 1991: (X(1991) + 40, 'down'),
           2001: (X(2001) + 50, 'up'), 2009: (X(2009) + 110, 'down'), 2019: (X(2019) + 40, 'up')}
    for t, txt in ev:
        cx, side = pos[t]
        c = RED if t >= 1979 else BLUE
        s += f'<circle cx="{X(t):.1f}" cy="160" r="8" fill="{c}"/>'
        y = 60 if side == 'up' else 240
        s += f'<line x1="{X(t):.1f}" y1="{152 if side=="up" else 168}" x2="{cx:.1f}" y2="{y+(40 if side=="up" else -24)}" stroke="{c}" stroke-width="1.5"/>'
        a, b = txt.split('\n')
        s += lab(cx, y, f'{t} · {a}', 21, color=c, weight=600) + lab(cx, y + 26, b, 21, color=c, weight=600)
    return svg(W, H, s, 'Timeline of radio milestones from 1895 to 2019: Marconi, transatlantic radio, first voice, first cellular service in Tokyo, AMPS, GSM, 3G, LTE and 5G')


def fig_generations():
    W, H = 1660, 520
    gens = [('1G', '1980s', 'analog voice', 'FDMA'), ('2G', '1990s', 'digital voice, SMS', 'TDMA, CDMA'),
            ('3G', '2000s', 'mobile data', 'CDMA'), ('4G', '2010s', 'mobile broadband', 'OFDMA'),
            ('5G', '2019 on', 'higher rates, low latency', 'OFDMA, mmWave, massive MIMO'), ('6G', 'research', 'under study', '–')]
    s = ''
    for i, (g, yr, svc, tech) in enumerate(gens):
        x, h = 40 + i * 268, 190 + i * 52
        y = 470 - h
        fill = LIGHT if i < 5 else '#FFFFFF'
        dash = '' if i < 5 else ' stroke-dasharray="10 6"'
        s += f'<rect x="{x}" y="{y}" width="250" height="{h}" fill="{fill}" stroke="{NAVY}" stroke-width="2.5"{dash}/>'
        s += lab(x + 125, y + 54, g, 46, color=RED if i == 4 else NAVY, weight=700)
        s += lab(x + 125, y + 92, yr, 22, color=GREY)
        for k, part in enumerate(svc.split(', ')):                    # one service per line
            s += lab(x + 125, y + 128 + 28 * k, part, 22, color=INK, weight=600)
        for k, part in enumerate(tech.split(', ')):                   # one technique per line
            s += lab(x + 125, y + 128 + 28 * len(svc.split(', ')) + 8 + 26 * k, part, 20, color=BLUE)
    s += lab(830, 505, 'service added (black) · example technologies (blue)', 22, color=GREY)
    return svg(W, H, s, 'Stair diagram of cellular generations 1G to 6G with decade, main service and a typical access technique', scale=0.95)


def fig_spectrum():
    W, H = 1660, 520
    x0, x1 = 60, 1600
    X = lambda f: x0 + (math.log10(f) - 8) / 3 * (x1 - x0)       # 100 MHz to 100 GHz on a log axis
    AX = 400                                                     # y of the frequency axis
    s = f'<line x1="{x0}" y1="{AX}" x2="{x1}" y2="{AX}" stroke="{INK}" stroke-width="2.5"/>' + arrowhead(x1 + 12, AX, 1, 0)
    for f, t in [(1e8, '100 MHz'), (3e8, '300 MHz'), (1e9, '1 GHz'), (3e9, '3 GHz'), (1e10, '10 GHz'), (3e10, '30 GHz'), (1e11, '100 GHz')]:
        s += f'<line x1="{X(f):.1f}" y1="{AX-8}" x2="{X(f):.1f}" y2="{AX+8}" stroke="{INK}" stroke-width="2"/>' + lab(X(f), AX + 40, t, 24)
    # (low edge, high edge, label, colour, label x, label y): labels placed by hand so that none overlap
    bands = [(0.70e9, 0.96e9, 'Cellular low band', NAVY), (1.57e9, 1.58e9, 'GPS', GREY),
             (1.71e9, 2.2e9, 'Cellular mid band', NAVY), (2.5e9, 2.69e9, '', NAVY), (2.40e9, 2.4835e9, 'Wi-Fi, Bluetooth 2.4 GHz', BLUE),
             (3.3e9, 3.8e9, '5G 3.5 GHz', RED), (5.15e9, 5.85e9, 'Wi-Fi 5 GHz', BLUE),
             (5.925e9, 7.125e9, 'Wi-Fi 6 GHz', BLUE), (24.25e9, 52.6e9, '5G mmWave (FR2-1)', RED)]
    for i, (a, b, name, c) in enumerate(bands):
        xa, xb = X(a), max(X(b), X(a) + 8)
        s += f'<rect x="{xa:.1f}" y="{AX-50}" width="{xb-xa:.1f}" height="44" fill="{c}" opacity="0.85"/>'
        if not name: continue                                      # a second bar of a band already labelled
        lx, ly = (xa + xb) / 2, 40 + 36 * i if i < 8 else 290          # rows step down from left to right, so leaders never cross labels
        s += f'<line x1="{lx:.1f}" y1="{AX-52}" x2="{lx:.1f}" y2="{ly-8}" stroke="{c}" stroke-width="1.5"/>'
        s += lab(lx + 6, ly, name, 25, 'start', color=c, weight=700)
    s += lab(830, 505, 'carrier frequency (log scale); representative bands, edges vary by region', 24, color=GREY)
    return svg(W, H, s, 'Radio spectrum from 100 MHz to 100 GHz on a log axis with cellular low and mid bands, GPS, Wi-Fi at 2.4, 5 and 6 GHz, 5G at 3.5 GHz and 5G millimetre wave', scale=0.95)


def fig_range_rate():
    W, H = 1300, 560
    p = Plot(120, 50, 1050, 420, (0, 10), (0, 10), xname='range', yname='data rate')
    s = p.svg()
    items = [(1.2, 3.0, 'Bluetooth', BLUE), (2.6, 8.2, 'Wi-Fi', BLUE), (5.4, 8.8, '5G', RED), (5.8, 6.4, '4G', NAVY),
             (6.6, 1.6, 'IoT', GREY), (9.0, 4.2, 'Satellite', NAVY)]
    for x, y, name, c in items:
        s += f'<circle cx="{p.X(x):.1f}" cy="{p.Y(y):.1f}" r="66" fill="{c}" fill-opacity="0.18" stroke="{c}" stroke-width="2.5"/>'
        s += lab(p.X(x), p.Y(y) + 9, name, 24 if len(name) > 10 else 28, color=c, weight=700)
    s += lab(p.X(0.3), p.Y(-0.9), 'metres', 22, 'start', GREY) + lab(p.X(9.7), p.Y(-0.9), 'thousands of km', 22, 'end', GREY)
    return svg(W, H, s, 'Qualitative map of range against data rate: Bluetooth short and moderate, Wi-Fi short and high, 4G and 5G long and high, IoT long and low, satellite very long and moderate', scale=0.9)


def fig_terms():
    W, H = 1600, 640
    def hexagon(cx, cy, r, c):
        pts = ' '.join(f'{cx + r*math.cos(math.radians(60*k)):.1f},{cy + r*math.sin(math.radians(60*k)):.1f}' for k in range(6))
        return f'<polygon points="{pts}" fill="{c}" fill-opacity="0.5" stroke="{NAVY}" stroke-width="2.5"/>'
    r = 200
    c1, c2 = (260, 230), (260 + 1.5 * r, 230 + 0.866 * r)          # two touching flat-top hexagons
    s = hexagon(*c1, r, LIGHT) + hexagon(*c2, r, '#FBE6E9')
    s += tower(c1[0], c1[1] + 60, 130) + tower(c2[0], c2[1] + 60, 130, RED)
    s += lab(c1[0], c1[1] + 100, 'base station', 26, color=NAVY, weight=600) + lab(c2[0], c2[1] + 100, 'base station', 26, color=RED, weight=600)
    px, py = 470, 280                                              # the mobile, near the shared edge
    s += phone(px, py) + lab(px - 30, py + 40, 'mobile', 26, 'end', INK, 600)
    s += wire(px - 26, py - 40, c1[0] + 20, c1[1] - 90, BLUE) + lab(330, 250, 'uplink', 26, 'start', BLUE, 600)
    s += wire(c1[0] + 30, c1[1] - 120, px - 8, py - 44, GREEN) + lab(400, 110, 'downlink', 26, 'start', GREEN, 600)
    s += f'<path d="M{px+24} {py+10} C 520 330, 540 360, 545 400" fill="none" stroke="{RED}" stroke-width="3" stroke-dasharray="10 6"/>' + arrowhead(545, 400, 0.1, 1, RED, 14)
    tx = 900
    s += lab(tx, 150, 'Cell', 30, 'start', NAVY, 700) + lab(tx, 186, 'the area one base station serves', 26, 'start', INK)
    s += lab(tx, 250, 'Mobile', 30, 'start', NAVY, 700) + lab(tx, 286, 'the user device', 26, 'start', INK)
    s += lab(tx, 350, 'Uplink / downlink', 30, 'start', NAVY, 700) + lab(tx, 386, 'mobile to base station / base station to mobile', 26, 'start', INK)
    s += lab(tx, 450, 'Handoff', 30, 'start', RED, 700) + lab(tx, 486, 'the call moves to the next cell', 26, 'start', INK)
    return svg(W, H, s, 'Two hexagonal cells with base stations; a mobile with uplink and downlink arrows moves towards the second cell, which is a handoff; definitions of cell, mobile, uplink, downlink and handoff', scale=0.95)


def fig_course_map():
    W, H = 1660, 440
    groups = [('The channel', [('1', 'Radio propagation'), ('2', 'Fading and multipath')], BLUE),
              ('One link against the channel', [('3', 'Modulation and diversity'), ('4', 'Equalization and OFDM')], NAVY),
              ('Many users', [('5', 'Spread spectrum and multiple access'), ('6', 'Cellular systems and 5G/6G')], RED)]
    s = ''
    for i, (g, chs, c) in enumerate(groups):
        x = 30 + i * 550
        s += f'<rect x="{x}" y="40" width="500" height="360" rx="14" fill="{LIGHT if i != 2 else "#FBE6E9"}" stroke="{c}" stroke-width="2.5"/>'
        s += lab(x + 250, 90, g, 30, color=c, weight=700)
        for k, (n, t) in enumerate(chs):
            y = 140 + k * 125
            s += f'<rect x="{x+30}" y="{y}" width="440" height="100" rx="10" fill="#FFFFFF" stroke="{c}" stroke-width="2"/>'
            s += lab(x + 75, y + 64, n, 46, color=c, weight=700)
            words = t.split(' ')
            if len(t) > 22:
                cut = len(words) // 2 + (1 if len(words) % 2 else 0)
                s += lab(x + 290, y + 44, ' '.join(words[:cut]), 25, color=INK, weight=600) + lab(x + 290, y + 76, ' '.join(words[cut:]), 25, color=INK, weight=600)
            else:
                s += lab(x + 290, y + 60, t, 25, color=INK, weight=600)
        if i < 2:
            s += wire(x + 505, 220, x + 545, 220, c)
    return svg(W, H, s, 'Course map: chapters 1 and 2 describe the channel, chapters 3 and 4 a single link against it, chapters 5 and 6 many users')


# ---------------------------------------------------------------- slides
def build():
    out = []
    out.append('''<section class="slide cover" data-p="">
 <div style="flex:1;display:grid;grid-template-columns:1fr auto;align-items:center">
  <div>
   <p class="cv-eb">EE 414 &nbsp;•&nbsp; Wireless Communications</p>
   <svg width="200" height="8" aria-label="Accent rule" style="display:block;margin:36px 0 52px"><rect width="200" height="8" fill="#C8102E"/></svg>
   <p class="cv-ch">CHAPTER 1</p>
   <p class="cv-t" style="margin-top:18px">Introduction and<br>Radio Propagation</p>
  </div>
  <p class="bignum">1</p>
 </div>
 <div class="cv-band"><p><b>Dr. Huseyin Ugur Yildiz</b> &nbsp;·&nbsp; wireless systems, decibels, link budget, path loss and shadowing</p></div>
 <aside>Cover of the Chapter 1 deck.</aside>
</section>
''')
    toc = ['Wireless communications today', 'Decibels, noise and the link budget', 'Path loss', 'Shadowing and coverage']
    items = ''.join(f'<p><b>{i+1}</b>{t}</p>' for i, t in enumerate(toc))
    out.append(slide('Contents', 'What this chapter covers', f'<div class="stage"><div class="toc">{items}</div>'
                     '<p class="ann" style="margin-top:40px">Weeks 1 to 3. One question runs through the chapter: <b>how much power reaches the receiver?</b></p></div>',
                     aside='Sections of Chapter 1.'))

    out.append(opener(1, EB1))
    body = ('<div class="stage">' + f'<div>{fig_wired_vs_wireless()}</div>'
            '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:36px;margin-top:10px">'
            '<p class="ann f"><b>Shared.</b> Every user in the area sends into the same air, so signals interfere.</p>'
            '<p class="ann f"><b>Changing.</b> Paths appear and vanish as people and cars move; the received power changes from moment to moment.</p>'
            '<p class="ann f"><b>Scarce.</b> Batteries limit power, and spectrum is licensed and expensive.</p></div></div>')
    out.append(slide(EB1, 'What makes wireless hard', body, aside='Learns: the channel is shared, it changes in time, and power and spectrum are limited.'))

    body = ('<div class="stage">' + fig_link()
            + '<p class="lead f" style="margin-top:30px">This course is mostly about the middle box: what the <b>propagation channel</b> does to the signal, and how the transmitter and receiver fight back.</p></div>')
    out.append(slide(EB1, 'The parts of a wireless link', body, aside='Learns: transmitter, antennas, propagation channel, receiver, and what each does.'))

    body = ('<div class="stage">' + photos()
            + '<p class="ann f" style="margin-top:20px">Large sites give wide coverage; small cells add capacity where many users gather. Chapter 6 returns to this trade-off.</p></div>')
    out.append(slide(EB1, 'What a base station looks like', body, st='AI-generated illustrations',
                     aside='Learns: masts, sector antennas, small cells and the equipment at the foot of the mast. The photos are AI-generated illustrations, not real sites.'))

    body = ('<div class="stage">' + fig_timeline()
            + '<p class="lead f" style="margin-top:24px">More than 80 years separate the first radio link from the first cellular network. Since then a new cellular generation has arrived roughly every ten years.</p></div>')
    out.append(slide(EB1, 'From Marconi to the smartphone', body,
                     aside='Learns: the main milestones of radio communication. Dates: Goldsmith 2019 draft, Ch. 1 (1895, 1901, Fessenden voice and music 1906, Tokyo 1979, Chicago 1983, 5G deployments 2019); GSM Finland 1991, 3G (NTT DoCoMo) 2001, LTE (Oslo, Stockholm) 2009. Fixed 5G service started in 2018; mobile 5G in 2019.'))

    body = ('<div class="stage">' + fig_generations()
            + '<p class="ann f" style="margin-top:14px">3G and 4G each raised the peak data rate about tenfold. The techniques in blue are met again in Chapters 4, 5 and 6.</p></div>')
    out.append(slide(EB1, 'Cellular generations, 1G to 6G', body,
                     aside='Learns: what each generation added. Decades and the order-of-magnitude peak-rate steps for 3G and 4G: Goldsmith 2019 draft Ch. 1. Blue items are example technologies, not access schemes only.'))

    body = ('<div class="stage">' + fig_spectrum()
            + '<p class="ann f" style="margin-top:16px">Low frequencies travel far and pass through walls; high frequencies offer wide bandwidth but short range. Section 3 shows why.</p></div>')
    out.append(slide(EB1, 'The radio spectrum', body,
                     aside='Learns: where cellular, Wi-Fi, Bluetooth, GPS and mmWave bands sit. Representative bands, edges vary by region: GPS L1 1575.42 MHz; 5G n78 3.3–3.8 GHz; 5G FR2-1 24.25–52.6 GHz (FR2-2 reaches 71 GHz); Wi-Fi 2.4, 5 and 6 GHz bands.'))

    body = ('<div class="stage"><div style="display:grid;grid-template-columns:1180px 1fr;gap:40px;align-items:center">'
            + f'<div>{fig_range_rate()}</div><div>'
            + li('No system wins on both axes.')
            + li('Long range costs data rate or power.')
            + li('A phone uses several of them at once.')
            + '</div></div></div>')
    out.append(slide(EB1, 'One spectrum, many systems', body, aside='Learns: systems trade range against data rate. Positions are qualitative.'))

    body = '<div class="stage">' + fig_terms() + '</div>'
    out.append(slide(EB1, 'Words used in this course', body, aside='Learns: base station, mobile, uplink, downlink, cell, handoff.'))

    body = ('<div class="stage">' + fig_course_map()
            + '<p class="ann f" style="margin-top:20px">Chapter 1 answers the first question of the whole course: <b>how much power reaches the receiver, on average?</b></p></div>')
    out.append(slide(EB1, 'The road map of EE 414', body, aside='Learns: how the six chapters build on each other.'))

    out.append(summary_slide(EB1, 'Wireless communications today', [
        ('Why it is hard', '<p class="lead" style="font-size:32px">The channel is shared, changes in time, and power and spectrum are limited.</p>'),
        ('A link', '<p class="lead" style="font-size:32px">Transmitter → antenna → propagation channel → antenna → receiver.</p>'),
        ('Generations', '<p class="lead" style="font-size:32px">A new cellular generation about every ten years, each with higher data rates.</p>'),
        ('Spectrum', '<p class="lead" style="font-size:32px">Low bands reach far; high bands carry more data over shorter range.</p>')],
        'thinking that a newer generation simply replaces the old one: 2G, 4G and 5G networks run side by side today.'))
    return out
