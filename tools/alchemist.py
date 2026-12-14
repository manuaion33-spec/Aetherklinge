#!/usr/bin/env python3
"""Alchemisten-Sprites (Patch 4.2, Issue #7). Siehe CLAUDE.md §43.
Aus vorhandenen Helden-Bildern (www/img/hero/hero_01-24.webp) entstehen vier Alchemisten (hero_25-28):
 1. Die gehaltene Waffe wird entfernt (Öffnung der Silhouette: dünne Teile wie Stäbe fallen weg, Reste ohne Körper-Verbindung auch).
 2. Optional Farbtonverschiebung (Gewand/Haar), damit jeder Alchemist eine eigene Farbe hat.
 3. Neue Waffe gezeichnet: Katalysator-Gürtel (Leder, Schnalle, Phiolen) und Destillierkolben mit Druckdüse in der Hand.
Aufruf: python3 -I tools/alchemist.py www   (nach tools/helden.py; erweitert www/heldsprites.js auf 28 Einträge). Gleiche Eingabe = gleiche Ausgabe."""
import sys, os, json, re, colorsys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

SS = 4                                   # Überabtastung beim Zeichnen
OPEN_R, GROW = 7, 5                      # Öffnung (Stab-Dicke) und Rückwuchs der Kontur
OUT = (27, 20, 32, 255)                  # Kontur wie bei den Helden
BRASS = [(122, 82, 36), (201, 150, 62), (246, 214, 120)]
LEATHER = [(58, 36, 24), (96, 62, 38), (130, 90, 56)]
# id (neuer Held), Basis-Held (0-basiert), Farbton-Verschiebung in Grad, Flüssigkeit (hell, dunkel), Gürtel-Höhe über dem Fußpunkt (Anteil der Körperhöhe)
SPEC = [
    dict(id=24, base=13, hue=0,    liq=((255, 150, 60), (200, 60, 20)),  belt=.345),
    dict(id=25, base=12, hue=0,    liq=((120, 220, 255), (40, 120, 220)), belt=.345),
    dict(id=26, base=23, hue=-150, liq=((150, 255, 90), (50, 150, 40)),  belt=.335),
    dict(id=27, base=20, hue=75,   liq=((255, 170, 255), (170, 60, 220)), belt=.345),
]

def disk(r):
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r

def strip(im):
    a = np.array(im); al = a[..., 3] > 40
    op = ndi.binary_opening(al, structure=disk(OPEN_R))
    lab, n = ndi.label(op)
    sizes = ndi.sum(op, lab, range(1, n + 1))
    main = lab == (1 + int(np.argmax(sizes)))
    keep = ndi.binary_dilation(main, structure=disk(GROW)) & (a[..., 3] > 0)
    a[~keep, 3] = 0
    return Image.fromarray(a), main

def hue_shift(im, deg):
    if not deg: return im
    a = np.array(im).astype(np.float32) / 255.0
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = a[..., :3].max(-1); mn = a[..., :3].min(-1); d = mx - mn
    s = np.where(mx > 0, d / np.maximum(mx, 1e-6), 0)
    h = np.zeros_like(mx)
    m = d > 1e-6
    rc = np.where(m, (mx - r) / np.maximum(d, 1e-6), 0); gc = np.where(m, (mx - g) / np.maximum(d, 1e-6), 0); bc = np.where(m, (mx - b) / np.maximum(d, 1e-6), 0)
    h = np.where(mx == r, bc - gc, np.where(mx == g, 2 + rc - bc, 4 + gc - rc)); h = (h / 6.0) % 1.0
    w = np.clip((s - .2) / .25, 0, 1)                # nur farbige Pixel (Haut und Grau bleiben)
    h = (h + deg / 360.0 * w) % 1.0
    i = np.floor(h * 6).astype(int) % 6; f = h * 6 - np.floor(h * 6)
    p = mx * (1 - s); q = mx * (1 - f * s); t = mx * (1 - (1 - f) * s)
    R = np.choose(i, [mx, q, p, p, t, mx]); G = np.choose(i, [t, mx, mx, q, p, p]); B = np.choose(i, [p, p, t, mx, mx, q])
    out = np.stack([R, G, B, a[..., 3]], -1)
    return Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8))

class Pen:
    def __init__(self, size):
        self.im = Image.new('RGBA', (size[0] * SS, size[1] * SS), (0, 0, 0, 0)); self.d = ImageDraw.Draw(self.im)
    def P(self, pts): return [(x * SS, y * SS) for x, y in pts]
    def ell(self, x0, y0, x1, y1, fill, out=True):
        if out: self.d.ellipse(self.P([(x0 - 1.2, y0 - 1.2), (x1 + 1.2, y1 + 1.2)]), fill=OUT)
        self.d.ellipse(self.P([(x0, y0), (x1, y1)]), fill=fill)
    def poly(self, pts, fill, out=True):
        if out: self.d.polygon(self.P(pts), fill=OUT, outline=OUT, width=int(2.4 * SS))
        self.d.polygon(self.P(pts), fill=fill)
    def rr(self, x0, y0, x1, y1, r, fill, out=True):
        if out: self.d.rounded_rectangle(self.P([(x0 - 1.2, y0 - 1.2), (x1 + 1.2, y1 + 1.2)]), radius=r * SS, fill=OUT)
        self.d.rounded_rectangle(self.P([(x0, y0), (x1, y1)]), radius=r * SS, fill=fill)
    def line(self, pts, col, w):
        self.d.line(self.P(pts), fill=col, width=int(w * SS), joint='curve')
    def done(self, size): return self.im.resize(size, Image.LANCZOS)

def bez(p0, p1, p2, n=14):
    return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]) for t in [i / n for i in range(n + 1)]]

def draw_weapon(size, main, ay, bh, belt, liq):
    pen = Pen(size); lt, dk = liq
    wy = int(ay - bh * belt)                                   # Gürtel-Höhe
    row = np.where(main[wy])[0]
    if len(row) < 10: row = np.where(main[wy - 6])[0]
    x0, x1 = int(row.min() + (row.max() - row.min()) * .10), int(row.max() - (row.max() - row.min()) * .10)
    cx = (x0 + x1) / 2
    # Gürtel
    pen.rr(x0, wy - 4, x1, wy + 4, 3, LEATHER[1])
    pen.line([(x0 + 2, wy - 1.5), (x1 - 2, wy - 1.5)], LEATHER[2] + (255,), 1.1)
    # Schnalle
    pen.rr(cx - 6, wy - 6, cx + 6, wy + 6, 2, BRASS[1]); pen.rr(cx - 3, wy - 3, cx + 3, wy + 3, 1, LEATHER[0], out=False)
    # Phiolen am Gürtel (links und rechts der Schnalle) und Riemen-Tasche
    for k, dx in enumerate((-24, -14, 15, 25)):
        vx = cx + dx; vy = wy + 5; col = (lt, dk, (150, 255, 170), (255, 120, 190))[k % 4] if False else (lt if k % 2 == 0 else dk)
        pen.rr(vx - 3.4, vy, vx + 3.4, vy + 12, 3, col)
        pen.rr(vx - 2, vy - 3, vx + 2, vy + 1, 1, BRASS[1])
        pen.line([(vx - 1.6, vy + 2), (vx - 1.6, vy + 8)], (255, 255, 255, 200), .9)
    pen.rr(cx + 29, wy + 3, cx + 39, wy + 14, 2, LEATHER[1])
    # Destillierkolben mit Druckdüse in der Hand (links vom Körper)
    hx, hy = x0 - 4, wy - 22
    pen.line(bez((hx + 1, hy + 2), (hx - 6, hy + 14), (x0 + 6, wy - 2)), LEATHER[0] + (255,), 3.2)   # Schlauch zum Gürtel
    pen.rr(hx - 3, hy - 4, hx + 5, hy + 7, 2, BRASS[0])                                              # Griff
    pen.poly([(hx - 12, hy - 14), (hx - 3, hy - 17), (hx - 3, hy - 9), (hx - 12, hy - 8)], BRASS[1])   # Düse
    pen.rr(hx - 17, hy - 13, hx - 11, hy - 9, 1.5, BRASS[2])
    pen.ell(hx - 11, hy - 6, hx + 11, hy + 14, (235, 245, 255, 120))                                   # Kolben (Glas)
    pen.ell(hx - 9, hy - 1, hx + 9, hy + 12, lt + (255,), out=False)                                   # Flüssigkeit
    pen.ell(hx - 7, hy + 4, hx + 7, hy + 12, dk + (255,), out=False)
    pen.rr(hx - 2.6, hy - 14, hx + 2.6, hy - 4, 1.5, (235, 245, 255, 150))                             # Hals
    pen.rr(hx - 3.6, hy - 17, hx + 3.6, hy - 13, 1.5, LEATHER[2])                                      # Korken
    pen.line([(hx - 6, hy + 2), (hx - 6, hy + 8)], (255, 255, 255, 220), 1.4)                          # Glanz
    for bx, by, br in ((hx + 1, hy + 4, 1.6), (hx - 2, hy + 8, 1.2), (hx + 3, hy + 9, 1.0)):
        pen.ell(bx - br, by - br, bx + br, by + br, (255, 255, 255, 220), out=False)
    # Leuchten
    glow = Pen(size); glow.ell(hx - 18, hy - 12, hx + 18, hy + 22, lt + (110,), out=False)
    g = glow.done(size).filter(ImageFilter.GaussianBlur(5))
    ga = np.array(g); ga[..., 3] = np.where(ga[..., 3] < 8, 0, ga[..., 3]); g = Image.fromarray(ga)   # keine fast unsichtbaren Streupixel
    return g, pen.done(size), (hx, hy)

def build(root):
    src = lambda i: Image.open(os.path.join(root, 'img/hero/hero_%02d.webp' % (i + 1))).convert('RGBA')
    js = open(os.path.join(root, 'heldsprites.js'), encoding='utf-8').read()
    m = re.search(r'const HSD=Object\.freeze\((\{.*\})\);', js, re.S); hsd = json.loads(m.group(1))
    hsd['list'] = hsd['list'][:24]; hsd['n'] = 24
    out = []
    for sp in SPEC:
        base = src(sp['base']); size = base.size; e = hsd['list'][sp['base']]
        body, main = strip(base); body = hue_shift(body, sp['hue'])
        glow, wep, _ = draw_weapon(size, main, hsd['ay'], e['bh'], sp['belt'], sp['liq'])
        canvas = Image.new('RGBA', size, (0, 0, 0, 0))
        canvas = Image.alpha_composite(canvas, glow); canvas = Image.alpha_composite(canvas, body); canvas = Image.alpha_composite(canvas, wep)
        ys = np.where((np.array(body)[..., 3] > 127).any(1))[0]
        dy = hsd['ay'] - int(ys.max())                      # Fußlinie wie bei allen Helden (ay); bei Basen mit Stabspitze unter den Füßen
        if dy:
            cv = np.array(canvas); sh = np.zeros_like(cv)
            if dy > 0: sh[dy:] = cv[:-dy]
            else: sh[:dy] = cv[-dy:]
            canvas = Image.fromarray(sh)
        cv = np.array(canvas); lab, nn = ndi.label(cv[..., 3] > 0, structure=np.ones((3, 3)))      # Streuteile ohne Verbindung zur Figur entfernen
        for j in range(1, nn + 1):
            mm = lab == j
            if not (cv[..., 3][mm] > 127).any(): cv[mm] = 0
        canvas = Image.fromarray(cv)
        f = 'img/hero/hero_%02d.webp' % (sp['id'] + 1)
        canvas.save(os.path.join(root, f), 'WEBP', lossless=True, method=6)
        out.append({'f': f, 'row': 7, 'col': sp['id'] - 23, 'bh': e['bh'], 'neck': e['neck'], 'cy': e['cy'], 'src': sp['base'] + 1})
    hsd['list'] = hsd['list'] + out; hsd['n'] = len(hsd['list'])
    head = js[:js.index('const HSD=')]
    text = head + 'const HSD=Object.freeze(' + json.dumps(hsd, separators=(',', ':')) + ');\n' + js[m.end():].lstrip('\n')
    open(os.path.join(root, 'heldsprites.js'), 'w', encoding='utf-8').write(text)
    return out

if __name__ == '__main__':
    root = sys.argv[1] if len(sys.argv) > 1 else 'www'
    r = build(root); print('Alchemisten:', len(r))
