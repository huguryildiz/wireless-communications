"""Helpers shared by the Chapter 6 sections: text bits, a table, hexagonal cell maps, bars and a few small drawings."""
import math
import numpy as np
from lib import *
import values as V

LIGHT, PINK = '#EEF2FA', '#FBE6E9'
SQ3 = math.sqrt(3)
# one colour per channel group, the same in every map (letters A to M)
CH = [BLUE, RED, GREEN, GOLD, '#7A4FB5', '#2A9DA8', '#E07B39', '#8C5E3C', '#D4569A', '#6B7A8F', '#4DAA57', '#7C8CE0', '#B8A21E']
LET = 'ABCDEFGHIJKLM'


def li(t):
    """Bullet line that appears on click."""
    return f'<p class="li f"><span class="sq">■</span><span>{t}</span></p>'


def table(rows, head, widths, size=30, hl=(), colors=None):
    """Plain HTML table; rows are lists of cell strings; hl marks highlighted rows; colors maps a cell text to a colour."""
    th = ''.join(f'<th style="text-align:left;padding:8px 18px;border-bottom:2.5px solid {NAVY};width:{w}px">{h}</th>' for h, w in zip(head, widths))
    tr = ''
    for i, r in enumerate(rows):
        bg = f'background:{LIGHT};' if i in hl else ''
        cells = ''
        for c in r:
            col = f'color:{colors[c]};font-weight:700;' if colors and c in colors else ''
            cells += f'<td style="padding:8px 18px;border-bottom:1px solid #D5D9E6;{bg}{col}">{c}</td>'
        tr += f'<tr>{cells}</tr>'
    return f'<table style="border-collapse:collapse;font-size:{size}px;color:{INK}"><tr>{th}</tr>{tr}</table>'


def tint(c, a=0.85):
    """Blend colour c towards white by a (0 none, 1 white)."""
    c = c.lstrip('#'); r, g, b = (int(c[i:i + 2], 16) for i in (0, 2, 4))
    return '#%02X%02X%02X' % tuple(round(v + (255 - v) * a) for v in (r, g, b))


def ink_on(c):
    """Text colour that reads on fill c."""
    return INK if c in (GOLD, '#B8A21E') else '#FFFFFF'


# ---------------------------------------------------------------- hexagonal maps (axial coordinates, pointy-top cells)
def hex_xy(q, r, R):
    return R * SQ3 * (q + r / 2), R * 1.5 * r


def hex_path(cx, cy, R):
    pts = [(cx + R * math.cos(math.radians(30 + 60 * k)), cy + R * math.sin(math.radians(30 + 60 * k))) for k in range(6)]
    return 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + ' Z'


def rot60(q, r):
    """Rotate an axial offset by 60 degrees."""
    return -r, q + r


def coset(q, r, i, j):
    """Channel-group index key of cell (q, r) in a reuse pattern (i, j): two cells with the same key use the same channels."""
    N = V.cluster(i, j)
    v1, v2 = (i, j), (-j, i + j)
    return ((q * v2[1] - r * v2[0]) % N, (v1[0] * r - v1[1] * q) % N)


def tier1(i, j):
    """Offsets of the six nearest co-channel cells."""
    out, v = [], (i, j)
    for _ in range(6):
        out.append(v); v = rot60(*v)
    return out


def cells_in(x0, y0, w, h, R, origin):
    """Axial cells whose hexagon fits inside the rectangle; origin is the pixel centre of cell (0, 0)."""
    ox, oy = origin
    out = []
    for r in range(-30, 31):
        for q in range(-30, 31):
            x, y = hex_xy(q, r, R); x += ox; y += oy
            if x0 + R * 0.87 <= x <= x0 + w - R * 0.87 and y0 + R <= y <= y0 + h - R: out.append((q, r, x, y))
    return out


def hexmap(x0, y0, w, h, R, ij, origin=None, dim=lambda q, r: False, letters=True, size=None, op=0.9, fill_fn=None):
    """Hexagonal cell map filling the rectangle. ij = (i, j) gives the reuse pattern; ij = None draws plain pale cells.
    Returns (svg, pos) where pos(q, r) gives the pixel centre."""
    origin = origin or (x0 + w / 2, y0 + h / 2)
    ox, oy = origin
    keys = {}
    if ij:
        N = V.cluster(*ij)
        base = coset(0, 0, *ij)
        keys[base] = 0
        for r in range(-N, N + 1):
            for q in range(-N, N + 1):
                k = coset(q, r, *ij)
                if k not in keys: keys[k] = len(keys)
    s = ''
    size = size or round(R * 0.55)
    for q, r, x, y in cells_in(x0, y0, w, h, R, origin):
        if ij:
            idx = keys[coset(q, r, *ij)]; col = CH[idx % len(CH)]
            d = dim(q, r)
            fillc = tint(col, 0.78) if d else col
            s += f'<path d="{hex_path(x, y, R)}" fill="{fillc}" fill-opacity="{op}" stroke="#FFFFFF" stroke-width="3"/>'
            if letters: s += lab(x, y + size * 0.35, LET[idx % len(LET)], size, 'middle', INK if d else ink_on(col), 700)
        else:
            fc = fill_fn(q, r) if fill_fn else '#EEF2FA'
            s += f'<path d="{hex_path(x, y, R)}" fill="{fc}" stroke="{GREY}" stroke-width="2"/>'
    return s, (lambda q, r: (hex_xy(q, r, R)[0] + ox, hex_xy(q, r, R)[1] + oy))


def ring(pos, R, q, r, color=RED, sw=7):
    """Heavy outline round one cell."""
    x, y = pos(q, r)
    return f'<path d="{hex_path(x, y, R - 3)}" fill="none" stroke="{color}" stroke-width="{sw}" stroke-linejoin="round"/>'


def tower(x, y, s=1.0, color=NAVY):
    """Small base-station mast with two arcs."""
    k = s
    return (f'<path d="M{x} {y-34*k} L{x-11*k} {y} L{x+11*k} {y} Z" fill="none" stroke="{color}" stroke-width="{3.2*k:.1f}" stroke-linejoin="round"/>'
            f'<circle cx="{x}" cy="{y-38*k}" r="{5*k:.1f}" fill="{color}"/>'
            f'<path d="M{x-16*k} {y-52*k} A{22*k} {22*k} 0 0 1 {x-16*k} {y-26*k}M{x+16*k} {y-52*k} A{22*k} {22*k} 0 0 0 {x+16*k} {y-26*k}" fill="none" stroke="{color}" stroke-width="{2.6*k:.1f}" stroke-linecap="round"/>')


def phone(x, y, s=1.0, color=INK):
    """Small handset."""
    return f'<rect x="{x-8*s:.1f}" y="{y-14*s:.1f}" width="{16*s:.1f}" height="{28*s:.1f}" rx="{3*s:.1f}" fill="{color}"/><rect x="{x-5.5*s:.1f}" y="{y-10*s:.1f}" width="{11*s:.1f}" height="{17*s:.1f}" fill="#FFFFFF"/>'


def bars(x, y, w, h, vals, labels, colors, vmax, unit='', size=26, line=None, fmt='{:.1f}'):
    """Vertical bar chart without axes arrows: values over bars, labels below; line = (value, text) draws a dashed level."""
    n = len(vals); bw = w / n * 0.56; gap = w / n
    s = f'<line x1="{x}" x2="{x+w}" y1="{y+h}" y2="{y+h}" stroke="{INK}" stroke-width="2.5"/>'
    for k, (v, lb, c) in enumerate(zip(vals, labels, colors)):
        bx = x + gap * k + (gap - bw) / 2; bh = h * v / vmax
        s += f'<rect x="{bx:.1f}" y="{y+h-bh:.1f}" width="{bw:.1f}" height="{bh:.1f}" fill="{c}"/>'
        s += lab(bx + bw / 2, y + h - bh - 10, fmt.format(v) + unit, size, 'middle', INK, 700) + lab(bx + bw / 2, y + h + size + 8, lb, size, 'middle', INK, 600)
    if line:
        yy = y + h - h * line[0] / vmax
        s += f'<line x1="{x}" x2="{x+w}" y1="{yy:.1f}" y2="{yy:.1f}" stroke="{RED}" stroke-width="2.5" stroke-dasharray="9 7"/>' + lab(x + w, yy - 10, line[1], size - 2, 'end', RED, 700)
    return s


def slider(x, y, name, v, width=360, size=26):
    """Slider drawing for demo mock-ups; v in 0..1."""
    return (lab(x, y + 5, name, size, 'start', INK, 600) + f'<rect x="{x+280}" y="{y-6}" width="{width}" height="10" rx="5" fill="#D5D9E6"/>'
            f'<circle cx="{x+280+width*v:.0f}" cy="{y-1}" r="15" fill="{NAVY}"/>')


def stage(fig, text, mt=6):
    """Figure over one lead line."""
    return f'<div class="stage">{fig}<p class="lead f" style="margin-top:{mt}px">{text}</p></div>'
