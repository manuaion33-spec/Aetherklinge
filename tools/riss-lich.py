#!/usr/bin/env python3
"""Riss-Lich Morvhal: Sprite-Boss mit Animationen aus dem Frost-Sheet (CLAUDE.md §127).

Quelle: assets/riss-bosse/lich-king/lich-king-frost.png (5888×1680, 10 Zeilen à 168 px, harte Alpha-Kante).
Die Zellbreite wechselt je Zeile (192/272/208/256, siehe ROWS); jedes Bild beginnt links in seiner Zelle,
der Fuß liegt in allen Zeilen bei etwa x 93 / y 158 in der Zelle. Ember und Blood sind dieselben Formen in
anderer Farbe und werden nicht eingebunden (Entscheidung: Frost für beide Phasen).

Das Werkzeug nimmt fünf Zeilen (Ruhe, Stabschwung, Stabstoß, Zauber, Beschwörung), je ANIM_N Bilder gleichmäßig
verteilt, schneidet alle auf einen gemeinsamen Ausschnitt (gleicher Fußpunkt in jedem Bild, Rand PAD frei) und
legt sie als Atlas ANIM_N × 5 ab (eine Zeile je Animation, wie der Greifenritter). Pixelkunst: verlustfreies WebP,
nicht skaliert. Ausgabe www/img/boss_risslich.webp, gibt fw/fh/ax/ay aus (stehen in SBOSS.RISS, sboss.js).

Aufruf:  python3 -I tools/riss-lich.py [quelle.png] [www]
         --pruefen  schreibt nichts, prüft nur Datei und Maße
Gleiche Eingabe ergibt dieselbe Ausgabe.
"""
import io
import os
import sys

import numpy as np
from PIL import Image

SRC = 'assets/riss-bosse/lich-king/lich-king-frost.png'
OUT = 'img/boss_risslich.webp'
CH = 168                                   # Zeilenhöhe im Sheet
ROWS = ((192, 15), (192, 6), (272, 14), (272, 15), (208, 13), (208, 13), (192, 9), (192, 9), (256, 7), (256, 23))   # (Zellbreite, Bilder) je Zeile
SEL = (('idle', 0), ('atk', 2), ('atk2', 3), ('cast', 4), ('summon', 5))   # Animation → Quellzeile
ANIM_N = 8                                 # Bilder je Animation
PAD = 2                                    # durchsichtiger Rand um den gemeinsamen Ausschnitt
A_MIN = 16
FOOT_ROWS = 10                             # unterste Zeilen der Figur für die Fußmitte
MAX_KB = 120                               # Datei (www/img hat ein Gesamtbudget, §35)
MAX_MB = 4.5                               # entpackt (SBR.IMG ist in guard.js mit 6 MB angemeldet)


def pick(n):
    return [int(round(i * (n - 1) / (ANIM_N - 1))) for i in range(ANIM_N)]


def build(src):
    a = np.asarray(Image.open(src).convert('RGBA')).copy()
    if a.shape[:2] != (CH * len(ROWS), 5888):
        raise SystemExit('Quelle hat %dx%d, erwartet 5888x%d' % (a.shape[1], a.shape[0], CH * len(ROWS)))
    a[a[:, :, 3] < A_MIN] = 0
    cells = []
    for name, r in SEL:
        w, n = ROWS[r]
        cells.append([a[r * CH:(r + 1) * CH, c * w:(c + 1) * w] for c in pick(n)])
    x0 = y0 = 10 ** 6
    x1 = y1 = 0
    for row in cells:
        for c in row:
            ys, xs = np.nonzero(c[:, :, 3])
            if not len(ys):
                raise SystemExit('leeres Bild im Sheet')
            x0, y0, x1, y1 = min(x0, xs.min()), min(y0, ys.min()), max(x1, xs.max()), max(y1, ys.max())
    x0, y0 = max(0, x0 - PAD), max(0, y0 - PAD)
    fw, fh = int(x1 + PAD + 1 - x0), int(y1 + PAD + 1 - y0)
    at = np.zeros((fh * len(SEL), fw * ANIM_N, 4), np.uint8)
    for j, row in enumerate(cells):
        for i, c in enumerate(row):
            part = c[y0:y0 + fh, x0:x0 + fw]
            at[j * fh:j * fh + part.shape[0], i * fw:i * fw + part.shape[1]] = part
    at[at[:, :, 3] == 0, :3] = 0
    # Fußpunkt aus der Ruhe-Animation: Mitte der untersten Zeilen, unterste Zeile (Median über alle Bilder)
    fx, fy = [], []
    for i in range(ANIM_N):
        al = at[0:fh, i * fw:(i + 1) * fw, 3]
        rows = np.nonzero(al.max(axis=1))[0]
        bot = rows.max()
        cols = np.nonzero(al[bot - FOOT_ROWS + 1:bot + 1].max(axis=0))[0]
        fx.append((cols.min() + cols.max()) / 2)
        fy.append(bot)
    return Image.fromarray(at, 'RGBA'), fw, fh, int(round(float(np.median(fx)))), int(np.median(fy))


def main():
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    src = args[0] if args else SRC
    www = args[1] if len(args) > 1 else 'www'
    im, fw, fh, ax, ay = build(src)
    dst = os.path.join(www, OUT)
    info = 'fw=%d fh=%d ax=%d ay=%d Atlas %dx%d' % (fw, fh, ax, ay, im.width, im.height)
    if '--pruefen' in sys.argv:
        ok = os.path.exists(dst) and Image.open(dst).size == im.size
        print('vorhanden' if ok else 'FEHLT/abweichend', dst, info)
        sys.exit(0 if ok else 1)
    mb = im.width * im.height * 4 / 2 ** 20
    if mb > MAX_MB:
        raise SystemExit('Atlas entpackt %.1f MB, erlaubt %.1f MB' % (mb, MAX_MB))
    b = io.BytesIO()
    im.save(b, 'WEBP', lossless=True, method=6, exact=False)
    kb = len(b.getvalue()) / 1024
    if kb > MAX_KB:
        raise SystemExit('%s wäre %.1f KB, erlaubt %d KB' % (dst, kb, MAX_KB))
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(dst, 'wb') as f:
        f.write(b.getvalue())
    print('%s %.1f KB, entpackt %.1f MB, %s' % (dst, kb, mb, info))


if __name__ == '__main__':
    main()
