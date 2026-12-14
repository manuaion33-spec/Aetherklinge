#!/usr/bin/env python3
"""Fluchweber-Sprites (Patch 4.3). Siehe CLAUDE.md §44. ÜBERGANGSLÖSUNG bis eigene Bilder vorliegen.
Aus vorhandenen Helden-Bildern (hero_15, 16, 22, 23) entstehen vier Fluchweber (hero_29–32):
 1. Waffe und Stab-Zierrat werden entfernt (feste Rechtecke je Basis, danach Öffnung der Silhouette wie bei tools/alchemist.py).
 2. Farbtonverschiebung je Element.
 3. Neue Waffe „Puppenstab“ gezeichnet: Stab mit Knochenzacken und einer Stoffpuppe (X-Augen, genähter Mund, Kapuze mit Hörnchen) in Elementfarbe.
Aufruf: python3 -I tools/fluchweber.py www   (nach tools/helden.py UND tools/alchemist.py; erweitert www/heldsprites.js auf 32 Einträge). Gleiche Eingabe = gleiche Ausgabe."""
import sys, os, json, re
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from alchemist import strip, hue_shift, Pen, bez, OUT, BRASS, LEATHER   # gemeinsame Zeichenhilfen

BONE = [(120, 108, 96), (206, 196, 176), (244, 238, 222)]
# id, Basis-Held (0-basiert), Farbton, zu löschende Rechtecke (x0,y0,x1,y1), Puppe (Kapuze hell, dunkel, Horn)
SPEC = [
    dict(id=28, base=15, hue=0,   extra=[(176, 30, 214, 84)], doll=((150, 90, 220), (70, 30, 110), (220, 60, 70))),
    dict(id=29, base=21, hue=0,   extra=[], doll=((130, 220, 90), (40, 110, 40), (230, 200, 70))),
    dict(id=30, base=14, hue=150, extra=[], doll=((170, 225, 255), (60, 120, 200), (255, 255, 255))),
    dict(id=31, base=12, hue=110, extra=[], doll=((255, 170, 220), (160, 50, 130), (255, 214, 120))),
]

def left_edge(alpha, y=124):
    """Linker Körperrand (x) auf Höhe der Hand: erster Lauf mit Breite >= 20 – dort sitzt der Stab in der Hand."""
    row = alpha[y] > 127; x = 0
    while x < len(row):
        if row[x]:
            s0 = x
            while x < len(row) and row[x]: x += 1
            if x - s0 >= 20: return s0
        else: x += 1
    return 82

def draw_weapon(size, hx, hy, doll):   # hx, hy = Hand
    pen = Pen(size); lt, dk, horn = doll
    top = hy - 46
    # Stab (dunkles Holz mit Knochenzacken)
    pen.rr(hx - 2.2, top, hx + 2.2, hy + 34, 2, LEATHER[0])
    pen.line([(hx - .8, top + 4), (hx - .8, hy + 30)], LEATHER[2] + (255,), .9)
    for k in range(5):
        y = top + 14 + k * 11
        pen.poly([(hx + 2, y), (hx + 8, y - 5), (hx + 3, y + 3)], BONE[1])
    pen.rr(hx - 4, hy - 4, hx + 4, hy + 4, 2, BONE[1])                                   # Griffring
    # Puppe oben auf dem Stab
    px, py = hx, top - 12
    pen.poly([(px - 9, py + 4), (px + 9, py + 4), (px + 12, py + 22), (px - 12, py + 22)], dk + (255,))   # Körper
    pen.poly([(px - 14, py + 8), (px - 9, py + 6), (px - 8, py + 14)], dk + (255,))                          # Arme
    pen.poly([(px + 14, py + 8), (px + 9, py + 6), (px + 8, py + 14)], dk + (255,))
    pen.ell(px - 10, py - 12, px + 10, py + 8, (238, 232, 226, 255))                                        # Kopf
    pen.poly([(px - 11, py - 4), (px - 8, py - 14), (px, py - 18), (px + 8, py - 14), (px + 11, py - 4), (px, py - 8)], lt + (255,))   # Kapuze
    pen.poly([(px - 9, py - 12), (px - 15, py - 22), (px - 5, py - 16)], horn)                                # Hörnchen
    pen.poly([(px + 9, py - 12), (px + 15, py - 22), (px + 5, py - 16)], horn)
    for ex in (-4.5, 4.5):                                                                                  # X-Augen
        pen.line([(px + ex - 1.8, py - 3), (px + ex + 1.8, py + 1)], OUT, 1.1)
        pen.line([(px + ex - 1.8, py + 1), (px + ex + 1.8, py - 3)], OUT, 1.1)
    pen.line([(px - 4, py + 4.5), (px - 1.3, py + 5.5), (px + 1.3, py + 4.5), (px + 4, py + 5.5)], OUT, .9)   # genähter Mund
    pen.ell(px - 2, py + 9, px + 2, py + 13, lt + (255,), out=False)                                        # Schmuckstein
    glow = Pen(size); glow.ell(px - 22, py - 24, px + 22, py + 26, lt + (110,), out=False)
    g = glow.done(size).filter(ImageFilter.GaussianBlur(5)); ga = np.array(g); ga[..., 3] = np.where(ga[..., 3] < 8, 0, ga[..., 3])
    return Image.fromarray(ga), pen.done(size)

def build(root):
    src = lambda i: Image.open(os.path.join(root, 'img/hero/hero_%02d.webp' % (i + 1))).convert('RGBA')
    js = open(os.path.join(root, 'heldsprites.js'), encoding='utf-8').read()
    m = re.search(r'const HSD=Object\.freeze\((\{.*\})\);', js, re.S); hsd = json.loads(m.group(1))
    hsd['list'] = hsd['list'][:28]
    out = []
    for sp in SPEC:
        base = src(sp['base']); size = base.size; e = hsd['list'][sp['base']]
        a = np.array(base); le = left_edge(a[..., 3]); hy = 120; hx = le + 3
        a[8:hy + 6, 24:le - 1, 3] = 0                       # alter Stab samt Kopf und Schweif links der Hand
        for (x0, y0, x1, y1) in sp['extra']: a[y0:y1, x0:x1, 3] = 0
        body, _ = strip(Image.fromarray(a)); body = hue_shift(body, sp['hue'])
        glow, wep = draw_weapon(size, hx, hy, sp['doll'])
        canvas = Image.new('RGBA', size, (0, 0, 0, 0))
        canvas = Image.alpha_composite(canvas, glow); canvas = Image.alpha_composite(canvas, body); canvas = Image.alpha_composite(canvas, wep)
        ys = np.where((np.array(body)[..., 3] > 127).any(1))[0]; dy = hsd['ay'] - int(ys.max())
        if dy:
            cv = np.array(canvas); sh = np.zeros_like(cv)
            if dy > 0: sh[dy:] = cv[:-dy]
            else: sh[:dy] = cv[-dy:]
            canvas = Image.fromarray(sh)
        from scipy import ndimage as ndi
        cv = np.array(canvas); sol = cv[..., 3] > 127; edge = sol & ndi.binary_dilation(~sol)      # dunkle Kontur: kein heller Saum (gleich für alle vier)
        cv[edge, :3] = (cv[edge, :3] * .45).astype(np.uint8)
        lab, nn = ndi.label(cv[..., 3] > 0, structure=np.ones((3, 3)))
        for j in range(1, nn + 1):
            mm = lab == j
            if not (cv[..., 3][mm] > 127).any(): cv[mm] = 0
        canvas = Image.fromarray(cv)
        f = 'img/hero/hero_%02d.webp' % (sp['id'] + 1)
        canvas.save(os.path.join(root, f), 'WEBP', lossless=True, method=6)
        out.append({'f': f, 'row': 8, 'col': sp['id'] - 27, 'bh': e['bh'], 'neck': e['neck'], 'cy': e['cy'], 'src': sp['base'] + 1})
    hsd['list'] = hsd['list'] + out; hsd['n'] = len(hsd['list'])
    head = js[:js.index('const HSD=')]
    text = head + 'const HSD=Object.freeze(' + json.dumps(hsd, separators=(',', ':')) + ');\n' + js[m.end():].lstrip('\n')
    open(os.path.join(root, 'heldsprites.js'), 'w', encoding='utf-8').write(text)
    return out

if __name__ == '__main__':
    r = build(sys.argv[1] if len(sys.argv) > 1 else 'www'); print('Fluchweber:', len(r))
