#!/usr/bin/env python3
"""Verlustfreie Umwandlung der Illustrations-Helden www/img/h_<element>[_b].png in WebP (Patch 4.20).

Jedes PNG wird verlustfrei als WebP geschrieben (kein Qualitaetsverlust) und danach Pixel fuer Pixel gegen das PNG
geprueft: gleiche Groesse, gleicher Alphakanal, gleiche Farbe ueberall dort, wo das Bild sichtbar ist (unter voller
Transparenz darf WebP die Farbe weglassen, sie ist nie zu sehen). Erst wenn alle Dateien identisch sind, werden die PNGs
entfernt. Ohne --loeschen wird nur geprueft und geschrieben.

Aufruf:  python3 tools/helden-webp.py [Projektordner] [--loeschen]
"""
import glob
import os
import sys

import numpy as np
from PIL import Image


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    root = args[0] if args else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    loeschen = '--loeschen' in sys.argv
    src = sorted(glob.glob(os.path.join(root, 'www', 'img', 'h_*.png')))
    if not src:
        sys.exit('keine h_*.png gefunden')
    alt = neu = 0
    for p in src:
        q = p[:-4] + '.webp'
        a = Image.open(p).convert('RGBA')
        a.save(q, 'WEBP', lossless=True, quality=100, method=6)
        b = Image.open(q).convert('RGBA')
        A, B = np.asarray(a), np.asarray(b)
        if A.shape != B.shape:
            sys.exit('Groesse weicht ab: ' + p)
        if not np.array_equal(A[..., 3], B[..., 3]):
            sys.exit('Alphakanal weicht ab: ' + p)
        sicht = A[..., 3] > 0
        if not np.array_equal(A[sicht], B[sicht]):
            sys.exit('Farbe weicht ab: ' + p)
        s, n = os.path.getsize(p), os.path.getsize(q)
        alt += s
        neu += n
        print('%-18s %6.1f KB -> %6.1f KB  identisch (%d sichtbare Pixel)' % (os.path.basename(p), s / 1024, n / 1024, int(sicht.sum())))
    print('Summe: %.1f KB -> %.1f KB (Ersparnis %.1f KB)' % (alt / 1024, neu / 1024, (alt - neu) / 1024))
    if loeschen:
        for p in src:
            os.remove(p)
        print('%d PNG entfernt' % len(src))


if __name__ == '__main__':
    main()
