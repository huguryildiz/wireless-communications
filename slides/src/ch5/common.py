"""Helpers shared by the Chapter 5 sections: text bits, a table, spectrum and time-frequency drawings."""
import math, random
import numpy as np
from lib import *
import values as V

LIGHT, PINK = '#EEF2FA', '#FBE6E9'
U = [BLUE, RED, GREEN, GOLD, '#7A4FB5', '#2A9DA8']             # one colour per user, the same in every figure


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


def cell(x, y, w, h, color, text='', size=22, fill=None, op=1.0, tc='#FFFFFF'):
    """One rectangle of a time-frequency grid with an optional label."""
    s = f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill or color}" fill-opacity="{op}" stroke="#FFFFFF" stroke-width="3"/>'
    if text: s += lab(x + w / 2, y + h / 2 + size * 0.35, text, size, 'middle', tc, 700)
    return s


def axes_tf(x, y, w, h, xname='time', yname='frequency'):
    """Plain arrows for a time-frequency picture: time to the right, frequency up."""
    s = f'<line x1="{x}" x2="{x+w+14}" y1="{y+h}" y2="{y+h}" stroke="{INK}" stroke-width="2.5"/>' + arrowhead(x + w + 22, y + h, 1, 0)
    s += f'<line x1="{x}" x2="{x}" y1="{y+h}" y2="{y-14}" stroke="{INK}" stroke-width="2.5"/>' + arrowhead(x, y - 22, 0, -1)
    s += lab(x + w, y + h + 40, xname, 26, 'end', GREY, 600) + lab(x + 12, y - 28, yname, 26, 'start', GREY, 600)
    return s


def wave_path(x0, y0, w, h, vals, color=BLUE, width=3.5, step=True):
    """Waveform drawn as a staircase (step=True) or a polyline through the values (-1..1)."""
    n = len(vals); d = ''
    for i, v in enumerate(vals):
        a, b = x0 + w * i / n, x0 + w * (i + 1) / n
        yv = y0 - v * h / 2
        d += (f'{"M" if i == 0 else "L"}{a:.1f} {yv:.1f}L{b:.1f} {yv:.1f}') if step else f'{"M" if i == 0 else "L"}{(a+b)/2:.1f} {yv:.1f}'
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{width}" stroke-linejoin="miter"/>'


def zero_line(x0, y0, w):
    return f'<line x1="{x0}" x2="{x0+w}" y1="{y0}" y2="{y0}" stroke="#D5D9E6" stroke-width="2"/>'
