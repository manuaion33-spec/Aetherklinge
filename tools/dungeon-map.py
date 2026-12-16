#!/usr/bin/env python3
"""Tages-Dungeon-Hintergrund (Bildschirm vDungeon), eigene Grafik, komplett per Skript erzeugt.

Keine fremde Vorlage, kein Stock-Bild: eine Gewoelbehalle aus Stein (Mauerfugen, zwei Saeulenpaare, Spitzbogen-Tor mit
warmem Licht), Kristallgruppen, Lichtstrahlen von oben und ein Plattenboden mit Spiegelung werden Pixel fuer Pixel berechnet.
Oben bleibt die Halle dunkel, damit der Titel lesbar ist. Gleicher Aufruf ergibt immer dieselbe Datei (fester Zufallswert).

Schreibt
  assets/ui/dungeon-map.png    Quelle, 320x180 Pixel (die Pixel-Art selbst)
  www/img/dungeon_map.webp     das Spielbild, Quelle dreifach vergroessert (960x540, Nearest), verlustfrei

Die Palette wird so lange verkleinert, bis das Bild unter MAX_KB bleibt (www/img hat nur begrenzt Platz).

Aufruf:  python3 tools/dungeon-map.py [Projektordner]
"""
import math
import os
import sys

import numpy as np
from PIL import Image

W, H = 320, 180
SCALE = 3
MAX_KB = 58
COLOR_STEPS = (56, 48, 40, 32, 28, 24)
SEED = 20261217
CX = 160.0             # Mitte des Tors
FLOOR = 124            # Horizont des Bodens
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=np.float32) / 16.0 - 0.5


def noise(rs, cw, ch):
    a = rs.rand(ch, cw).astype(np.float32)
    im = Image.fromarray((a * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0


def mix(a, b, t):
    return a + (b - a) * t[..., None]


def put(img, mask, col):
    return np.where(mask[..., None], np.array(col, np.float32), img)


def crystal(img, xx, yy, bx, by, h, w, col, lean):
    """Ein Kristall als schraeger Spitzkoerper mit heller Kante und Leuchten (additiv)."""
    t = np.clip((by - yy) / h, 0, 1)
    cx = bx + lean * t * h
    half = w * (1 - t) ** .7
    m = (yy <= by) & (yy >= by - h) & (np.abs(xx - cx) <= half)
    glow = np.exp(-(np.hypot(xx - cx, (yy - (by - h * .45)) * 1.1) / (h * .65)) ** 2)
    c = np.array(col, np.float32)
    img = img + glow[..., None] * c * .38
    body = c * (.62 + .55 * np.clip((xx - cx) / (half + 1) * -.6 + .6, 0, 1)[..., None])
    img = np.where(m[..., None], body, img)
    edge = m & (np.abs(xx - cx + half * .55) < .9)
    return np.where(edge[..., None], np.minimum(c * 1.25 + 40, 255), img)


def build():
    rs = np.random.RandomState(SEED)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # Rueckwand: kuehler Stein, Mauerfugen als Ziegelmuster, zur Mitte hin vom Torlicht erwaermt
    wall = np.array([20, 24, 44], np.float32) + noise(rs, 40, 22)[..., None] * np.array([20, 20, 30], np.float32)
    row = np.floor(yy / 9)
    off = (row % 2) * 8
    mortar = ((yy % 9) < 1) | (((xx + off) % 16) < 1)
    wall = np.where(mortar[..., None], wall * .55, wall)
    door_glow = np.exp(-(np.hypot((xx - CX) * .8, (yy - 92) * 1.1) / 78) ** 2)
    wall = wall + door_glow[..., None] * np.array([96, 62, 26], np.float32)
    img = wall
    # Spitzbogen-Tor in der Mitte (innen warmes Licht, Rand aus hellem Stein)
    ax = np.abs(xx - CX)
    arch_top = 40 + 0.0 * xx
    rim_out = (ax < 30) & (yy > 40 + (ax / 30) ** 2 * 26) & (yy < FLOOR)
    rim_in = (ax < 24) & (yy > 46 + (ax / 24) ** 2 * 24) & (yy < FLOOR)
    img = put(img, rim_out, (74, 80, 110))
    light = np.clip(1 - (yy - 46) / 90, 0, 1)
    inner = mix(np.array([255, 196, 96], np.float32), np.array([120, 60, 40], np.float32), np.clip((yy - 70) / 55, 0, 1) * 0 + (1 - light) * .8)
    img = np.where(rim_in[..., None], inner, img)
    # Treppenstufen vor dem Tor
    for i, (w0, y0) in enumerate(((26, 124), (31, 128), (36, 132))):
        img = put(img, (ax < w0) & (yy >= y0) & (yy < y0 + 4), (58 + i * 6, 62 + i * 6, 92 + i * 6))
        img = put(img, (ax < w0) & (yy >= y0) & (yy < y0 + 1), (116, 112, 150))
    # Boden: Platten in Perspektive, Spiegelung des Torlichts
    gm = yy >= FLOOR
    fy = np.clip((yy - FLOOR) / (H - FLOOR), 0, 1)
    floor = mix(np.array([26, 28, 52], np.float32), np.array([12, 12, 28], np.float32), fy)
    persp = 1 + fy * 2.2
    u = (xx - CX) / persp
    seam = ((np.floor(fy * 7) != np.floor(np.clip(fy - .02, 0, 1) * 7))) | (np.abs(((u + 400) % 22) - 11) > 10.2)
    floor = np.where(seam[..., None], floor * .6, floor)
    refl = np.exp(-(np.abs(xx - CX) / (26 + 60 * fy)) ** 2) * (1 - fy * .6)
    floor = floor + refl[..., None] * np.array([88, 58, 24], np.float32)
    img = np.where(gm[..., None], floor, img)
    # Saeulen: zwei Paare, hinten schmal, vorne breit; Kopf und Fuss etwas heller
    for px0, wd, top_y in ((82, 7, 20), (238, 7, 20), (30, 11, 0), (290, 11, 0)):
        base = FLOOR + (6 if wd > 8 else 0)
        sh = ((xx - px0) / wd)
        body = (np.abs(xx - px0) <= wd) & (yy >= top_y) & (yy < base)
        shade = np.array([34, 38, 66], np.float32) + np.clip(.6 - sh * (1 if px0 < CX else -1) * .5, 0, 1)[..., None] * np.array([34, 34, 40], np.float32)
        shade = shade + door_glow[..., None] * np.array([40, 24, 8], np.float32)
        img = np.where(body[..., None], shade, img)
        cap = (np.abs(xx - px0) <= wd + 3) & (((yy >= top_y) & (yy < top_y + 5)) | ((yy >= base - 5) & (yy < base)))
        img = put(img, cap, (66, 72, 104))
        flute = body & (((xx - px0 + 200) % 4) < 1)
        img = np.where(flute[..., None], img * .78, img)
    # Fackeln an den hinteren Saeulen
    for tx in (82 + 12, 238 - 12):
        fl = np.exp(-(np.hypot(xx - tx, (yy - 62) * 1.2) / 30) ** 2)
        img = img + fl[..., None] * np.array([120, 70, 20], np.float32)
        img = put(img, (np.abs(xx - tx) < 1.2) & (yy > 62) & (yy < 74), (80, 50, 30))
        img = put(img, (np.abs(xx - tx) < 2.2) & (yy > 56) & (yy <= 62) & ((np.abs(xx - tx) + (62 - yy) * .35) < 2.4), (255, 190, 70))
        img = put(img, (np.abs(xx - tx) < .9) & (yy > 58) & (yy <= 62), (255, 240, 170))
    # Kristallgruppen links und rechts im Vordergrund
    for bx, by, h, w, col, lean in ((50, 170, 38, 7, (90, 220, 255), -.15), (62, 172, 26, 6, (170, 110, 255), .2), (40, 174, 18, 5, (255, 190, 90), -.3),
                                    (268, 170, 36, 7, (170, 110, 255), .15), (256, 173, 24, 6, (90, 220, 255), -.2), (282, 175, 17, 5, (255, 190, 90), .3)):
        img = crystal(img, xx, yy, bx, by, h, w, col, lean)
    # Lichtstrahlen von oben (schraeg, additiv)
    for sx, sl in ((120, .5), (200, -.5), (160, 0)):
        beam = np.exp(-(((xx - sx) - sl * yy * .3) / 9) ** 2) * np.clip(1 - yy / 130, 0, 1) * .2
        img = img + beam[..., None] * np.array([120, 130, 170], np.float32)
    # Staubfunken
    sp = (rs.rand(H, W) > .9955) & (yy > 20) & (yy < FLOOR)
    img = img + sp[..., None] * np.array([180, 160, 110], np.float32)
    # Titelzone oben und Raender abdunkeln
    img = img * (1 - np.clip((38 - yy) / 38, 0, 1)[..., None] * .6)
    vig = np.clip((np.abs(xx - CX) - 110) / 80, 0, 1)
    img = img * (1 - vig[..., None] * .45)
    d = BAYER[(yy.astype(int) % 4), (xx.astype(int) % 4)][..., None] * 14.0
    return np.clip(img + d, 0, 255).astype(np.uint8)


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    base = Image.fromarray(build(), 'RGB')
    src = os.path.join(root, 'assets', 'ui', 'dungeon-map.png')
    out = os.path.join(root, 'www', 'img', 'dungeon_map.webp')
    os.makedirs(os.path.dirname(src), exist_ok=True)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    for c in COLOR_STEPS:
        im = base.quantize(colors=c, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
        im.save(src, optimize=True)
        im.resize((W * SCALE, H * SCALE), Image.NEAREST).save(out, 'WEBP', lossless=True, quality=100, method=6)
        kb = os.path.getsize(out) / 1024
        print(f'{c} Farben: {kb:.1f} KB')
        if kb <= MAX_KB:
            break
    else:
        sys.exit(f'Bild bleibt ueber {MAX_KB} KB')
    print('geschrieben:', src, out)


if __name__ == '__main__':
    main()
