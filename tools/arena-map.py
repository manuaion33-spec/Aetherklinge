#!/usr/bin/env python3
"""Arena-Hintergrund (Bildschirm vArena), eigene Grafik, komplett per Skript erzeugt.

Es gibt keine fremde Vorlage und kein Stock-Bild: Mauer, Torbogen, Fallgitter, Laternen und Boden werden hier
Pixel fuer Pixel berechnet (freier Mauerstreifen oben, damit der Titel lesbar bleibt) (Ziegelraster, Lichtwurf der zwei Laternen, Ordered-Dither, kleine Farbpalette).
Gleicher Aufruf ergibt immer dieselbe Datei (fester Zufallswert).

Schreibt
  assets/ui/arena-map.png    Quelle, 320x180 Pixel (die Pixel-Art selbst)
  www/img/arena_map.webp     das Spielbild, Quelle dreifach vergroessert (960x540, Nearest), verlustfrei

Die Datei bleibt weit unter dem Einzeldatei-Limit (600 KB) von tools/asset-check.py; die Gesamtgroesse von www/img
(10240 KB) bleibt im Blick (MAX_KB).

Aufruf:  python3 tools/arena-map.py [Projektordner]
"""
import math
import os
import sys

import numpy as np
from PIL import Image

W, H = 320, 180        # Pixel-Art-Aufloesung
SCALE = 3              # Vergroesserung fuer das WebP (Nearest, damit die Kanten scharf bleiben)
COLORS = 40            # Palettengroesse (kleine Palette = kleine verlustfreie Datei)
MAX_KB = 45            # Obergrenze fuer dieses eine Bild (www/img hat nur noch wenig Platz)
SEED = 20261215

CX = 160               # Mitte des Tores
GATE_HW = 28           # halbe Breite der Toroeffnung
SPRING = 80            # Hoehe, auf der der Bogen beginnt
FLOOR = 138            # Oberkante des Bodens
LANTERNS = ((104, 72), (216, 72))
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=np.float32) / 16.0 - 0.5


def hash2(a, b, salt):
    """Ganzzahl-Hash fuer Zufallswerte pro Stein (deterministisch, ohne globalen Zustand)."""
    v = (a * 73856093) ^ (b * 19349663) ^ (salt * 83492791) ^ SEED
    v = (v ^ (v >> 13)) * 1274126177
    return ((v ^ (v >> 16)) & 0xFFFF) / 65535.0


def glow(xx, yy, x0, y0, sx, sy):
    return np.exp(-(((xx - x0) / sx) ** 2 + ((yy - y0) / sy) ** 2) / 2.0)


def build():
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    xi, yi = xx.astype(np.int64), yy.astype(np.int64)
    img = np.zeros((H, W, 3), dtype=np.float32)

    # ---- Ziegelwand (oben) ----
    bh, bw = 9, 20
    row = yi // bh
    off = (row % 2) * (bw // 2)
    col = (xi + off) // bw
    tone = np.vectorize(lambda r, c: hash2(int(r), int(c), 1))(row, col).astype(np.float32) - 0.5
    base = np.stack([88 + 26 * tone, 90 + 24 * tone, 112 + 22 * tone], axis=-1)
    mortar = (yi % bh == 0) | ((xi + off) % bw == 0)
    edge_hi = ((yi % bh == 1) | ((xi + off) % bw == 1)) & ~mortar
    base[edge_hi] += 14
    base[mortar] = (34, 34, 54)
    img[:] = base

    # ---- Zinnen oben: dunkle Luecken mit Himmel und ein paar Sternen ----
    merlon = ((xi % 36) < 24)
    sky = (yi < 13) & ~merlon
    img[sky] = (26, 22, 58)
    stars = sky & (np.vectorize(lambda x, y: hash2(int(x), int(y), 9))(xi, yi) > 0.965)
    img[stars] = (230, 224, 255)
    img[(yi == 13) & merlon] = (28, 28, 46)

    # ---- Tor: Maske, Steinring, Innenraum ----
    r_in = GATE_HW
    dx = xx - CX
    dyb = yy - SPRING
    inside = ((yy >= SPRING) & (np.abs(dx) < GATE_HW) & (yy < FLOOR)) | ((yy < SPRING) & (dx * dx + dyb * dyb < r_in * r_in))
    ring_w = 9
    outer = ((yy >= SPRING) & (np.abs(dx) < GATE_HW + ring_w) & (yy < FLOOR)) | \
            ((yy < SPRING) & (dx * dx + dyb * dyb < (r_in + ring_w) ** 2))
    ring = outer & ~inside
    ang = np.arctan2(dyb, dx)
    seg = np.where(yy < SPRING, np.floor(ang / math.radians(15)), np.floor(yy / 12.0)).astype(np.int64)
    rnd = np.vectorize(lambda s, side: hash2(int(s), int(side), 2))(seg, (dx > 0).astype(np.int64)).astype(np.float32) - 0.5
    stone = np.stack([122 + 24 * rnd, 120 + 22 * rnd, 140 + 20 * rnd], axis=-1)
    seam = np.where(yy < SPRING, np.abs(ang / math.radians(15) - np.round(ang / math.radians(15))) < 0.045,
                    (yi % 12) == 0)
    stone[seam] = (46, 44, 66)
    # Innen- und Aussenkante des Rings etwas heller (Fase)
    dist = np.where(yy < SPRING, np.sqrt(dx * dx + dyb * dyb), np.abs(dx))
    stone[(dist >= r_in) & (dist < r_in + 1.2)] = (70, 66, 92)
    stone[(dist >= r_in + ring_w - 1.2) & (dist < r_in + ring_w)] = (150, 148, 170)
    img[ring] = stone[ring]

    # Schlussstein oben im Bogen
    key = (np.abs(dx) < 6) & (yy > SPRING - r_in - ring_w) & (yy < SPRING - r_in + 3)
    img[key & ring] = (170, 160, 178)
    img[key & ring & ((np.abs(dx) > 5.2))] = (46, 44, 66)

    # Innenraum: dunkler Gang mit gluehendem Ende
    t = np.clip((yy - 40) / (FLOOR - 40), 0, 1)
    tun = np.stack([14 + 8 * t, 10 + 4 * t, 26 + 8 * t], axis=-1)
    end = glow(xx, yy, CX, FLOOR - 2, 18, 12)
    tun[..., 0] += 92 * end
    tun[..., 1] += 30 * end
    tun[..., 2] += 14 * end
    img[inside] = tun[inside]

    # Fallgitter (halb hochgezogen): senkrechte Staebe mit Spitzen, zwei Querstreben
    bars = inside & (yy < SPRING + 18)
    barx = ((xi - (CX - 24)) % 8 < 2) & (np.abs(dx) < 26)
    cross = (np.abs(yy - (SPRING - 14)) < 1.1) | (np.abs(yy - (SPRING + 2)) < 1.1)
    iron = bars & (barx | (cross & (np.abs(dx) < 26)))
    img[iron] = (46, 50, 66)
    hi = iron & barx & ((xi - (CX - 24)) % 8 == 0)
    img[hi] = (104, 108, 128)
    # Spitzen unten an den Staeben
    tip = bars & barx & (yy >= SPRING + 18 - 3) & (yy < SPRING + 18)
    img[tip & ((xi - (CX - 24)) % 8 == 1)] = (20, 20, 30)

    # ---- Boden: gepflasterte Reihen mit Tiefe ----
    fl = yi >= FLOOR
    rows_y = [FLOOR, FLOOR + 5, FLOOR + 11, FLOOR + 18, FLOOR + 26, FLOOR + 36, FLOOR + 48, 999]
    ridx = np.zeros_like(yi)
    for k in range(len(rows_y) - 1):
        ridx[(yi >= rows_y[k]) & (yi < rows_y[k + 1])] = k
    cw = (14 + ridx * 4).astype(np.int64)
    c2 = (xi + (ridx % 2) * (cw // 2)) // cw
    ftone = np.vectorize(lambda r, c: hash2(int(r), int(c), 3))(ridx, c2).astype(np.float32) - 0.5
    floor = np.stack([74 + 22 * ftone, 62 + 18 * ftone, 84 + 16 * ftone], axis=-1)
    floor_seam = np.zeros_like(fl)
    for k in range(len(rows_y) - 1):
        floor_seam |= (yi == rows_y[k])
    floor_seam |= ((xi + (ridx % 2) * (cw // 2)) % cw == 0)
    floor[floor_seam] = (30, 26, 44)
    img[fl] = floor[fl]
    # Schatten der Wand auf dem Boden
    img[(yi == FLOOR) | (yi == FLOOR + 1)] *= 0.55

    # ---- Beleuchtung: kuehles Umgebungslicht + warmer Wurf der Laternen und des Tor-Gluehens ----
    warm = np.zeros((H, W), dtype=np.float32)
    for lx, ly in LANTERNS:
        warm += glow(xx, yy, lx, ly + 4, 27, 32)
        warm += 0.8 * glow(xx, yy, lx, FLOOR + 10, 38, 12)
    warm += 0.35 * glow(xx, yy, CX, FLOOR + 6, 20, 9)
    warm = np.clip(warm, 0, 1.4)
    cool = np.array([0.40, 0.45, 0.78], dtype=np.float32)
    hot = np.array([1.75, 0.95, 0.36], dtype=np.float32)
    lit = img * (cool[None, None, :] * 0.66 + hot[None, None, :] * warm[..., None] * 1.55)
    # Gang und Fallgitter nicht komplett ueberstrahlen: Innenraum nur halb beleuchtet
    lit[inside] = 0.50 * lit[inside] + 0.30 * img[inside]
    # Vignette
    vig = 1.0 - 0.42 * ((xx - CX) / (W / 2)) ** 2 - 0.20 * np.clip((yy - 150) / 30, 0, 1)
    lit *= np.clip(vig, 0.35, 1.0)[..., None]

    # ---- Ordered-Dither: weiche Verlaeufe bleiben Pixel-Art ----
    d = BAYER[(yi % 4), (xi % 4)][..., None] * 14.0
    out = np.clip(lit + d, 0, 255).astype(np.uint8)
    return out


def lanterns(px):
    # ---- Laternen (nach der Farbreduktion gezeichnet, damit ihr warmes Gelb erhalten bleibt) ----
    for lx, ly in LANTERNS:
        # Konsole an der Wand und Kette
        px[ly - 18:ly - 16, lx - 8:lx + 9] = (30, 26, 34)
        for k in range(ly - 16, ly - 9):
            px[k, lx] = (60, 56, 72) if k % 2 == 0 else (36, 32, 44)
        # Dach, Rahmen, Glas, Fuss
        px[ly - 9:ly - 7, lx - 4:lx + 5] = (36, 30, 40)
        px[ly - 8:ly - 6, lx - 5:lx + 6] = (30, 26, 36)
        px[ly - 6:ly + 6, lx - 5:lx + 6] = (28, 24, 34)
        for j in range(ly - 5, ly + 5):
            f = (j - (ly - 5)) / 9.0
            px[j, lx - 4:lx + 5] = (255, int(222 - 78 * f), int(88 - 60 * f))
        px[ly - 3:ly + 2, lx - 1:lx + 2] = (255, 246, 196)
        px[ly + 5:ly + 7, lx - 5:lx + 6] = (30, 26, 36)
        px[ly + 6:ly + 8, lx - 3:lx + 4] = (40, 34, 46)
        px[ly - 6:ly + 6, lx] = (120, 60, 20)  # Mittelsteg im Glas
        # ein paar Funken
        for s in range(6):
            sx = lx + int((hash2(lx, s, 5) - 0.5) * 18)
            sy = ly - 10 - int(hash2(lx, s, 6) * 16)
            if 0 <= sy < H and 0 <= sx < W:
                px[sy, sx] = (255, 190 + int(hash2(s, lx, 7) * 50), 90)

    return px


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else '.'
    im = Image.fromarray(build(), 'RGB').quantize(colors=COLORS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    im = Image.fromarray(lanterns(np.array(im)), 'RGB')
    src = os.path.join(root, 'assets', 'ui', 'arena-map.png')
    out = os.path.join(root, 'www', 'img', 'arena_map.webp')
    os.makedirs(os.path.dirname(src), exist_ok=True)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.save(src, optimize=True)
    big = im.resize((W * SCALE, H * SCALE), Image.NEAREST)
    big.save(out, 'WEBP', lossless=True, quality=100, method=6)
    kb = os.path.getsize(out) / 1024.0
    print('%s: %dx%d, %.1f KB' % (os.path.relpath(out, root), big.width, big.height, kb))
    print('%s: %dx%d, %.1f KB' % (os.path.relpath(src, root), W, H, os.path.getsize(src) / 1024.0))
    if kb > MAX_KB:
        sys.exit('FEHLER: %s ist %.0f KB, erlaubt sind %d KB' % (out, kb, MAX_KB))


if __name__ == '__main__':
    main()
