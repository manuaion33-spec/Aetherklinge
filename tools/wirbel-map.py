#!/usr/bin/env python3
"""Wirbel-Tor-Hintergrund (Bildschirm vVortex), eigene Grafik, komplett per Skript erzeugt.

Keine fremde Vorlage, kein Stock-Bild: Sturmhimmel (Wolkenrauschen), der aufreissende Dimensions-Wirbel (zwei Spiralarme,
Ring, heller Kern), Blitze, zwei Bergketten und ein Feld mit Ruinensaeulen werden hier Pixel fuer Pixel berechnet.
Oben bleibt der Himmel dunkel, damit der Titel lesbar ist. Gleicher Aufruf ergibt immer dieselbe Datei (fester Zufallswert).

Schreibt
  assets/ui/wirbel-map.png    Quelle, 320x180 Pixel (die Pixel-Art selbst)
  www/img/wirbel_map.webp     das Spielbild, Quelle dreifach vergroessert (960x540, Nearest), verlustfrei

Die Palette wird so lange verkleinert, bis das Bild unter MAX_KB bleibt (www/img hat nur noch wenig Platz).

Aufruf:  python3 tools/wirbel-map.py [Projektordner]
"""
import math
import os
import sys

import numpy as np
from PIL import Image

W, H = 320, 180
SCALE = 3
MAX_KB = 58            # Obergrenze fuer dieses Bild (Restplatz in www/img beachten)
COLOR_STEPS = (56, 48, 40, 32, 28, 24)
SEED = 20261216
VX, VY = 160.0, 74.0   # Mitte des Wirbels
HORIZON = 126
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=np.float32) / 16.0 - 0.5


def noise(rs, cw, ch, up=None):
    """Weiches Rauschen: kleines Zufallsfeld, bikubisch auf die Bildgroesse gezogen (0..1)."""
    a = rs.rand(ch, cw).astype(np.float32)
    im = Image.fromarray((a * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0


def mix(a, b, t):
    return a + (b - a) * t[..., None]


def ridge(rs, base, amp, cells):
    """Eine Bergkette als Hoehenlinie (ein Wert je Spalte)."""
    pts = rs.rand(cells).astype(np.float32)
    xs = np.linspace(0, cells - 1, W)
    i = np.floor(xs).astype(int).clip(0, cells - 2)
    f = (xs - i)[..., ]
    f = f * f * (3 - 2 * f)
    h = pts[i] * (1 - f) + pts[i + 1] * f
    fine = np.asarray(Image.fromarray((rs.rand(1, 64) * 255).astype(np.uint8)).resize((W, 1), Image.BICUBIC), dtype=np.float32)[0] / 255.0
    return base - amp * (h + 0.25 * fine)


def bolt(px, rs, x0, y0, x1, y1, col, wide=1):
    """Ein Blitz als Zickzack-Linie mit Leuchten (additiv)."""
    n = 14
    pts = [(x0 + (x1 - x0) * k / n + (rs.rand() - .5) * 9 * (0 < k < n), y0 + (y1 - y0) * k / n) for k in range(n + 1)]
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        steps = int(max(abs(bx - ax), abs(by - ay)) * 2) + 1
        for s in range(steps + 1):
            x = ax + (bx - ax) * s / steps
            y = ay + (by - ay) * s / steps
            xi, yi = int(round(x)), int(round(y))
            for dx in range(-3, 4):
                for dy in range(-3, 4):
                    if 0 <= xi + dx < W and 0 <= yi + dy < H:
                        d = math.hypot(dx, dy)
                        k = (1.0 if d < wide - .2 else 0.0) + max(0.0, 1 - d / 3.2) * .13
                        if k:
                            px[yi + dy, xi + dx] = np.minimum(px[yi + dy, xi + dx] + np.array(col, dtype=np.float32) * k, 255)


def build():
    rs = np.random.RandomState(SEED)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # Himmel: dunkles Indigo oben, violetter Schein zum Horizont
    t = np.clip(yy / HORIZON, 0, 1)
    top, mid, low = np.array([6, 5, 22], np.float32), np.array([30, 16, 62], np.float32), np.array([78, 34, 110], np.float32)
    sky = mix(mix(top, mid, np.clip(t * 1.6, 0, 1)), low, np.clip((t - .55) * 2.2, 0, 1) ** 1.4)
    # Wolken
    cl = noise(rs, 9, 5) * .55 + noise(rs, 22, 11) * .3 + noise(rs, 48, 24) * .15
    band = np.clip(1 - np.abs(yy - 62) / 74, 0, 1)
    cloud = np.clip((cl - .42) * 2.6, 0, 1) * (.35 + .65 * band)
    r = np.hypot(xx - VX, (yy - VY) * 1.05)
    th = np.arctan2((yy - VY), (xx - VX))
    # Wirbel: zwei Spiralarme, Ring und Kern
    twist = th * 2 + np.log(r + 3) * 5.2
    arm = .5 + .5 * np.cos(twist - .8)
    fall = np.exp(-(r / 58) ** 2)
    core = np.exp(-(r / 8.5) ** 2)
    ring = np.exp(-((r - 37) / 2.6) ** 2) * (.55 + .45 * arm)
    swirl = fall * (.28 + .72 * arm)
    halo = np.exp(-(r / 120) ** 1.4)
    cyan, vio, mag, white = np.array([90, 230, 255], np.float32), np.array([150, 90, 255], np.float32), np.array([255, 90, 200], np.float32), np.array([255, 250, 255], np.float32)
    col = mix(vio, mag, np.clip((r - 20) / 40, 0, 1) * (1 - arm * .6))
    col = mix(col, cyan, np.clip(1 - r / 30, 0, 1) * .8)
    img = sky + cloud[..., None] * np.array([46, 34, 84], np.float32) * (.5 + halo[..., None] * 1.6)
    img = img + halo[..., None] * np.array([40, 26, 80], np.float32) * (.5 + cloud[..., None])
    img = img + swirl[..., None] * col * 1.0 + ring[..., None] * mix(vio, cyan, np.clip(arm, 0, 1)) * .95
    img = mix(img, white, np.clip(core * 1.1, 0, 1) * .85)
    # dunkle Kruemmung am Rand des Wirbels (Riss im Himmel)
    rim = np.exp(-((r - 48) / 4.0) ** 2) * (1 - arm) * .5
    img = img * (1 - rim[..., None] * .55)
    # Sterne oben
    st = rs.rand(H, W)
    img = img + ((st > .9965) & (yy < 50))[..., None] * np.array([150, 150, 190], np.float32) * np.clip(1 - cloud, 0, 1)[..., None]
    # Blitze
    for bx, ex, ey in ((-34, 118, 126), (30, 214, 126), (6, 168, 122)):
        bolt(img, rs, VX + bx * .6, VY + 20 + abs(bx) * .1, ex, ey, (190, 220, 255), 1)
    # Bergketten (hinten bleich vom Wirbellicht, vorne fast schwarz)
    far = ridge(rs, 134, 26, 9)
    near = ridge(rs, 150, 22, 7)
    ygrid = yy
    farm = ygrid >= far[None, :]
    light = np.exp(-(np.abs(xx - VX) / 120) ** 2)[..., None]
    farc = np.array([30, 20, 58], np.float32) + light * np.array([40, 22, 70], np.float32) * np.clip(1 - (ygrid - far[None, :])[..., None] / 18, 0, 1)
    img = np.where(farm[..., None], farc, img)
    nearm = ygrid >= near[None, :]
    nearc = np.array([12, 8, 26], np.float32) + light * np.array([22, 12, 40], np.float32) * np.clip(1 - (ygrid - near[None, :])[..., None] / 10, 0, 1)
    img = np.where(nearm[..., None], nearc, img)
    # Feld mit Ruinen
    g0 = 152
    gm = yy >= g0
    gn = noise(rs, 40, 8)
    img = np.where(gm[..., None], np.array([8, 6, 18], np.float32) + gn[..., None] * np.array([16, 12, 30], np.float32) + light * np.array([14, 8, 30], np.float32), img)
    for px0 in (112, 208):
        pil = (np.abs(xx - px0) <= 3) & (yy >= g0 - 40) & (yy < g0 + 8)
        inner = (np.abs(xx - (px0 + (2 if px0 < VX else -2))) < 1.1) & pil
        img = np.where(pil[..., None], np.array([9, 7, 20], np.float32), img)
        img = np.where(inner[..., None], np.array([64, 46, 120], np.float32) + light * 60, img)
    # gebrochener Torbogen zwischen den Saeulen (in der Mitte offen)
    ax = np.abs(xx - 160)
    top = (g0 - 40) - 15 * np.sqrt(np.clip(1 - (ax / 48) ** 2, 0, 1))
    arch = (np.abs(yy - top) < 2.2) & (ax < 50) & (ax > 12)
    img = np.where(arch[..., None], np.array([9, 7, 20], np.float32), img)
    archrim = arch & (np.abs(yy - top + 1.6) < 0.8)
    img = np.where(archrim[..., None], np.array([60, 44, 112], np.float32) + light * 55, img)
    # Titelzone oben abdunkeln
    img = img * (1 - np.clip((34 - yy) / 34, 0, 1)[..., None] * .55)
    # Ordered-Dither
    d = BAYER[(yy.astype(int) % 4), (xx.astype(int) % 4)][..., None] * 14.0
    return np.clip(img + d, 0, 255).astype(np.uint8)


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    base = Image.fromarray(build(), 'RGB')
    src = os.path.join(root, 'assets', 'ui', 'wirbel-map.png')
    out = os.path.join(root, 'www', 'img', 'wirbel_map.webp')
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
