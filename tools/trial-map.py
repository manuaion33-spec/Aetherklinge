#!/usr/bin/env python3
"""Waechterpruefungen-Hintergrund (Bildschirm vTrial), eigene Grafik, komplett per Skript erzeugt.

Keine fremde Vorlage, kein Stock-Bild: ein antiker Pruefungs-Korridor in Zentralperspektive (Steinsaeulen mit Laternen, Plattenboden
mit Runenband, Architrav-Balken) und am Ende eine Waechterstatue mit Schwert vor einem leuchtenden Runentor werden hier Pixel fuer
Pixel berechnet. Oben bleibt der Gang dunkel, damit der Titel lesbar ist. Gleicher Aufruf ergibt immer dieselbe Datei (fester Zufallswert).

Schreibt
  assets/ui/trial-map.png    Quelle, 320x180 Pixel (die Pixel-Art selbst)
  www/img/trial_map.webp     das Spielbild, Quelle dreifach vergroessert (960x540, Nearest), verlustfrei

Die Palette wird so lange verkleinert, bis das Bild unter MAX_KB bleibt (www/img hat nur begrenzt Platz).

Aufruf:  python3 tools/trial-map.py [Projektordner]
"""
import os
import sys

import numpy as np
from PIL import Image

W, H = 320, 180
SCALE = 3
MAX_KB = 58
COLOR_STEPS = (56, 48, 40, 32, 28, 24)
SEED = 20261218
VX, VY = 160.0, 82.0     # Fluchtpunkt
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=np.float32) / 16.0 - 0.5


def noise(rs, cw, ch):
    a = rs.rand(ch, cw).astype(np.float32)
    im = Image.fromarray((a * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
    return np.asarray(im, dtype=np.float32) / 255.0


def put(img, mask, col):
    return np.where(mask[..., None], np.array(col, np.float32), img)


def build():
    rs = np.random.RandomState(SEED)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    dx, dy = xx - VX, yy - VY
    r = np.hypot(dx * .9, dy)
    # Grundstimmung: tiefes Blaugruen, zur Mitte hin heller (Licht vom Runentor)
    glow = np.exp(-(r / 70) ** 1.6)
    img = np.array([8, 14, 26], np.float32) + noise(rs, 30, 17)[..., None] * np.array([10, 14, 18], np.float32)
    img = img + glow[..., None] * np.array([34, 96, 104], np.float32)
    # Runentor am Ende: Kreis aus Licht mit Ring
    ring = np.exp(-((np.hypot(dx, (dy + 4) * 1.0) - 30) / 2.2) ** 2)
    disc = np.exp(-(np.hypot(dx, dy + 4) / 26) ** 2)
    img = img + disc[..., None] * np.array([110, 230, 220], np.float32) * .55 + ring[..., None] * np.array([150, 255, 240], np.float32) * .8
    ang = np.arctan2(dy + 4, dx)
    runes = (np.abs(np.hypot(dx, dy + 4) - 22) < 1.1) & (np.sin(ang * 12) > .35)
    img = np.where(runes[..., None], np.array([220, 255, 250], np.float32), img)
    # Boden (Perspektive): Platten, Runenband in der Mitte
    FL = VY + 6
    fm = yy > FL
    t = np.clip((yy - FL) / (H - FL), .001, 1)
    u = dx / (t * 150 + 1)                         # Spalte im Boden (konstant entlang der Tiefe)
    zrow = np.floor(1.0 / (t + .09) * 1.4)         # Reihe nach Tiefe
    seam_r = (zrow != np.floor(1.0 / (np.clip(t - .012, .001, 1) + .09) * 1.4))
    seam_c = np.abs(((u * 6 + 20) % 1) - .5) > .46
    floor = np.array([16, 28, 40], np.float32) + t[..., None] * np.array([14, 18, 22], np.float32)
    floor = floor + noise(rs, 40, 8)[..., None] * np.array([8, 10, 12], np.float32)
    floor = np.where((seam_r | seam_c)[..., None], floor * .55, floor)
    band = np.exp(-(np.abs(u) / .09) ** 2) * (1 - t * .25)
    floor = floor + band[..., None] * np.array([40, 150, 150], np.float32) * (.55 + .45 * (np.sin(zrow * 2.1) > 0))[..., None]
    floor = floor + (glow * (1 - t))[..., None] * np.array([20, 60, 64], np.float32)
    img = np.where(fm[..., None], floor, img)
    # Waechterstatue vor dem Tor (Silhouette: Sockel, Koerper, Schultern, Kopf, Schwert)
    sx = VX
    body = (np.abs(xx - sx) < 7 - np.clip((yy - 70) / 40, 0, 1) * 2) & (yy > 58) & (yy < FL + 1)
    shoulders = (np.abs(xx - sx) < 12) & (yy > 56) & (yy < 63)
    head = (np.hypot(xx - sx, (yy - 51) * 1.1) < 5)
    helm = (np.abs(xx - sx) < 2.2) & (yy > 41) & (yy <= 47)
    sword = (np.abs(xx - (sx + 15)) < 1.2) & (yy > 52) & (yy < FL + 3)
    guard = (np.abs(xx - (sx + 15)) < 4) & (yy > 70) & (yy < 72.5)
    stone = np.array([14, 22, 34], np.float32)
    for m in (body, shoulders, head, helm, sword, guard):
        img = put(img, m, stone)
    edge = ((np.abs(xx - sx) > 5.2) & (np.abs(xx - sx) < 7) & (yy > 62) & (yy < FL)) | (head & (np.abs(xx - sx) > 3))
    img = np.where(edge[..., None], img + np.array([20, 60, 64], np.float32), img)
    img = put(img, (np.abs(xx - (sx - 2)) < 1) & (np.abs(yy - 51) < .8), (130, 255, 240))
    img = put(img, (np.abs(xx - (sx + 2)) < 1) & (np.abs(yy - 51) < .8), (130, 255, 240))
    img = put(img, (np.abs(xx - (sx + 15)) < .5) & (yy > 54) & (yy < 70), (70, 120, 130))
    # Saeulenreihen links und rechts, von hinten nach vorn (je naeher, desto breiter und weiter aussen)
    lamps = []
    for i, z in enumerate((6, 4.6, 3.4, 2.4, 1.6, 1.0)):
        s = 1.0 / z
        for side in (-1, 1):
            px = VX + side * (64 + 120 * s * 1.0) * (0.55 + 0.45 * s) * 1.0
            half = 3 + 15 * s
            top = VY - 20 - 88 * s
            base = VY + 6 + 80 * s
            body = (np.abs(xx - px) <= half) & (yy >= top) & (yy < base)
            lit = np.clip(.5 - side * (xx - px) / (half * 2 + 1), 0, 1)
            col = np.array([20, 32, 48], np.float32) + lit[..., None] * np.array([26, 36, 44], np.float32) * (.5 + .5 * s)
            img = np.where(body[..., None], col, img)
            flute = body & (((xx - px + 400) % max(3, int(half / 2.2))) < 1)
            img = np.where(flute[..., None], img * .8, img)
            cap = (np.abs(xx - px) <= half + 2 + 3 * s) & (((yy >= top) & (yy < top + 3 + 5 * s)) | ((yy >= base - 3 - 5 * s) & (yy < base)))
            img = put(img, cap, (36, 52, 70))
            lamps.append((px - side * (half + 2), VY - 8 - 36 * s, s, side))
    # Architrav-Balken zwischen den Saeulenpaaren (oben, perspektivisch)
    for z in (6, 3.4, 1.6):
        s = 1.0 / z
        yb = VY - 20 - 88 * s
        beam = (np.abs(dx) < 64 + 120 * s * (0.55 + 0.45 * s) + 4) & (yy >= yb - 2) & (yy < yb + 3 + 6 * s)
        img = np.where(beam[..., None], np.array([14, 22, 34], np.float32) + 6 * s, img)
    # Laternen mit warmem Licht (additiv)
    for lx, ly, s, side in lamps:
        gl = np.exp(-(np.hypot(xx - lx, (yy - ly) * 1.1) / (5 + 13 * s)) ** 2)
        img = img + gl[..., None] * np.array([150, 88, 24], np.float32) * (.35 + .45 * s)
        img = put(img, (np.abs(xx - lx) < .6 + 1.4 * s) & (yy > ly - 5 * s - 3) & (yy < ly - 2 * s), (40, 36, 40))
        img = put(img, (np.abs(xx - lx) < .8 + 2.2 * s) & (np.abs(yy - ly) < 1.2 + 3.2 * s), (255, 206, 110))
    # Staubfunken im Strahl
    sp = (rs.rand(H, W) > .9955) & (yy > 24) & (yy < FL + 40)
    img = img + sp[..., None] * np.array([150, 200, 190], np.float32)
    # Titelzone oben und Raender abdunkeln
    img = img * (1 - np.clip((38 - yy) / 38, 0, 1)[..., None] * .62)
    vig = np.clip((np.abs(xx - VX) - 120) / 70, 0, 1)
    img = img * (1 - vig[..., None] * .4)
    d = BAYER[(yy.astype(int) % 4), (xx.astype(int) % 4)][..., None] * 14.0
    return np.clip(img + d, 0, 255).astype(np.uint8)


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    base = Image.fromarray(build(), 'RGB')
    src = os.path.join(root, 'assets', 'ui', 'trial-map.png')
    out = os.path.join(root, 'www', 'img', 'trial_map.webp')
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
