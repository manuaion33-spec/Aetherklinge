#!/usr/bin/env python3
"""Weltboss-Hintergrund (Bildschirm vWBoss), eigene Grafik, komplett per Skript erzeugt.

Keine fremde Vorlage, kein Stock-Bild: eine bedrohliche Oedland-Landschaft unter einem riesigen verfinsterten Mond, mit
gluehenden Erdspalten, dunklen Felsnadeln im Vordergrund, Nebel am weiten Horizont und der Silhouette eines Kolosses mit
Hoernern und gluehenden Augen hinter den fernen Bergen. Alles wird hier Pixel fuer Pixel berechnet. Oben bleibt der Himmel dunkel,
damit der Titel lesbar ist. Gleicher Aufruf ergibt immer dieselbe Datei (fester Zufallswert).

Schreibt
  assets/ui/worldboss-map.png    Quelle, 320x180 Pixel (die Pixel-Art selbst)
  www/img/worldboss_map.webp     das Spielbild, Quelle dreifach vergroessert (960x540, Nearest), verlustfrei

Die Palette wird so lange verkleinert, bis das Bild unter MAX_KB bleibt (www/img hat nur begrenzt Platz).

Aufruf:  python3 tools/worldboss-map.py [Projektordner]
"""
import os
import sys

import numpy as np
from PIL import Image

W, H = 320, 180
SCALE = 3
MAX_KB = 58
COLOR_STEPS = (56, 48, 40, 32, 28, 24)
SEED = 20261219
HOR = 118                 # Horizont
MX, MY, MR = 232.0, 50.0, 26.0  # Mond (Mitte x, y, Radius)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=np.float32) / 16.0 - 0.5


def noise(rs, cw, ch):
    a = rs.rand(ch, cw).astype(np.float32)
    im = Image.fromarray((a * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0


def mix(a, b, t):
    return a + (b - a) * t[..., None]


def put(img, mask, col):
    return np.where(mask[..., None], np.array(col, np.float32), img)


def ridge(rs, base, amp, cells):
    pts = rs.rand(cells).astype(np.float32)
    xs = np.linspace(0, cells - 1, W)
    i = np.floor(xs).astype(int).clip(0, cells - 2)
    f = xs - i
    f = f * f * (3 - 2 * f)
    h = pts[i] * (1 - f) + pts[i + 1] * f
    fine = np.asarray(Image.fromarray((rs.rand(1, 64) * 255).astype(np.uint8)).resize((W, 1), Image.BICUBIC), dtype=np.float32)[0] / 255.0
    return base - amp * (h + 0.25 * fine)


def build():
    rs = np.random.RandomState(SEED)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    # Himmel: fast schwarz oben, Purpur und Glut zum Horizont
    t = np.clip(yy / HOR, 0, 1)
    top, mid, low = np.array([5, 4, 16], np.float32), np.array([34, 12, 48], np.float32), np.array([120, 34, 56], np.float32)
    sky = mix(mix(top, mid, np.clip(t * 1.5, 0, 1)), low, np.clip((t - .6) * 2.4, 0, 1) ** 1.5)
    cl = noise(rs, 8, 4) * .6 + noise(rs, 24, 12) * .4
    cloud = np.clip((cl - .45) * 2.6, 0, 1) * np.clip(1 - np.abs(yy - 70) / 70, 0, 1)
    img = sky + cloud[..., None] * np.array([46, 20, 54], np.float32)
    st = rs.rand(H, W)
    img = img + ((st > .9965) & (yy < 60))[..., None] * np.array([160, 150, 190], np.float32) * np.clip(1 - cloud * 1.5, 0, 1)[..., None]
    # Verfinsterter Mond: dunkle Scheibe mit gluehender Korona
    rm = np.hypot(xx - MX, yy - MY)
    corona = np.exp(-((rm - MR) / 5.0) ** 2) * (rm >= MR - 1)
    halo = np.exp(-(rm / 90) ** 1.3)
    img = img + halo[..., None] * np.array([70, 20, 30], np.float32) * .55
    img = img + corona[..., None] * np.array([255, 110, 60], np.float32) * .95
    disc = rm < MR
    surf = np.array([46, 14, 26], np.float32) + noise(rs, 20, 12)[..., None] * np.array([30, 10, 16], np.float32)
    lit = np.clip(.5 - (xx - MX) / (MR * 2.2) + (yy - MY) / (MR * 6), 0, 1)
    img = np.where(disc[..., None], surf + lit[..., None] * np.array([70, 26, 20], np.float32), img)
    # Ferne Berge und der Koloss dahinter (Hoerner, Schultern, gluehende Augen)
    far = ridge(rs, HOR + 2, 26, 9)
    kx, ky = 98.0, HOR - 34.0
    head = np.hypot((xx - kx) * .85, (yy - ky) * 1.0) < 15
    sh = (np.abs(xx - kx) < 46 - np.clip((HOR - yy) * -.2, 0, 8)) & (yy > ky + 6) & (yy < HOR + 4) & (yy > ky + 6 + np.abs(xx - kx) * .32)
    horn = (np.abs(np.abs(xx - kx) - (13 + np.clip((ky - yy) * .35, 0, 12))) < 2.3 - np.clip((ky - yy) * .06, 0, 2)) & (yy < ky - 3) & (yy > ky - 30)
    colossus = head | sh | horn
    img = put(img, colossus, (18, 8, 24))
    rim = colossus & (np.hypot(xx - MX, yy - MY) < 250) & (((xx - kx) > 6) & ((xx - kx) < 16) & (yy < ky + 12) | (np.abs(yy - (ky + 6 + np.abs(xx - kx) * .32)) < 1.2) & (xx > kx))
    img = np.where(rim[..., None], img + np.array([60, 22, 16], np.float32), img)
    for ex in (-5, 5):
        g = np.exp(-(np.hypot(xx - (kx + ex), (yy - (ky - 1)) * 1.4) / 7) ** 2)
        img = img + g[..., None] * np.array([255, 150, 40], np.float32) * .55
        img = put(img, (np.abs(xx - (kx + ex)) < 2.2) & (np.abs(yy - (ky - 1)) < 1.1), (255, 214, 120))
    farm = yy >= far[None, :]
    img = np.where(farm[..., None], np.array([22, 10, 34], np.float32) + (1 - np.clip((yy - far[None, :]) / 16, 0, 1))[..., None] * np.array([40, 16, 30], np.float32), img)
    # Oedland: dunkler Fels mit gluehenden Spalten (Schwellwert auf Rauschen)
    gm = yy >= HOR
    rock = np.array([14, 8, 20], np.float32) + noise(rs, 44, 12)[..., None] * np.array([22, 12, 22], np.float32)
    n1 = noise(rs, 30, 10)
    crack = (np.abs(n1 - .5) < .022 + (yy - HOR) / (H - HOR) * .018) & gm
    cr_glow = np.zeros((H, W), np.float32)
    cr_glow[crack] = 1.0
    gl = np.asarray(Image.fromarray((cr_glow * 255).astype(np.uint8)).resize((W // 2, H // 2), Image.BOX).resize((W, H), Image.BICUBIC), dtype=np.float32) / 255.0
    rock = rock + gl[..., None] * np.array([210, 70, 70], np.float32) * 1.15
    rock = np.where(crack[..., None], np.array([255, 170, 90], np.float32), rock)
    ref = np.exp(-((yy - HOR) / 30) ** 2) * (np.abs(xx - MX) < 90) * (1 - (np.abs(xx - MX) / 90)) * .5
    rock = rock + ref[..., None] * np.array([70, 18, 22], np.float32)
    img = np.where(gm[..., None], rock, img)
    # Nebelband am Horizont
    fog = np.exp(-((yy - (HOR + 2)) / 8) ** 2) * (.55 + .45 * noise(rs, 14, 3))
    img = img + fog[..., None] * np.array([66, 26, 52], np.float32) * .8
    # Felsnadeln im Vordergrund links und rechts
    for bx, wd, hh, by in ((14, 20, 112, 182), (50, 12, 70, 182), (300, 22, 118, 182), (268, 12, 62, 182), (86, 8, 34, 182), (232, 8, 38, 182)):
        prof = np.clip(1 - (by - yy) / hh, 0, 1)
        jag = (noise(rs, 12, 30) - .5) * 5
        sp = (np.abs(xx - bx + jag) <= wd * prof ** .8) & (yy <= by) & (yy >= by - hh)
        img = put(img, sp, (10, 6, 16))
        side = 1 if bx < 160 else -1
        edge = sp & (np.abs((xx - bx) * side + wd * prof ** .8) < 1.6) & (side * (xx - bx) < 0)
        edge2 = sp & (np.abs(np.abs(xx - bx + jag) - wd * prof ** .8) < 1.4) & (((xx - MX) * (xx - bx)) < 0) & ((xx - bx) * (MX - bx) > 0)
        img = np.where(edge2[..., None], np.array([120, 36, 40], np.float32), img)
    # Glutfunken und Titelzone
    sp = (rs.rand(H, W) > .9965) & (yy > HOR - 10)
    img = img + sp[..., None] * np.array([255, 130, 60], np.float32) * .8
    img = img * (1 - np.clip((38 - yy) / 38, 0, 1)[..., None] * .6)
    vig = np.clip((np.abs(xx - 160) - 120) / 70, 0, 1)
    img = img * (1 - vig[..., None] * .3)
    d = BAYER[(yy.astype(int) % 4), (xx.astype(int) % 4)][..., None] * 14.0
    return np.clip(img + d, 0, 255).astype(np.uint8)


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    base = Image.fromarray(build(), 'RGB')
    src = os.path.join(root, 'assets', 'ui', 'worldboss-map.png')
    out = os.path.join(root, 'www', 'img', 'worldboss_map.webp')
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
