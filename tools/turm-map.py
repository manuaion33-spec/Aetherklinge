#!/usr/bin/env python3
"""Turm-Map-Hintergrund (Endloser Turm, Bildschirm vTower).

Liest assets/ui/turm-map.jpg und schreibt www/img/tower_map.webp (ein statisches Bild, kein Atlas, kein Zeichnen im Bild).
Hochformat, Breite 540 px (Handy-Breite mal Pixeldichte reicht bei CSS-'cover' für einen weichen Hintergrund), WebP Qualität 70.
Die Datei bleibt weit unter dem Einzeldatei-Limit (600 KB) von tools/asset-check.py; die Gesamtgröße von www/img (10240 KB) bleibt im Blick.

Aufruf:  python3 tools/turm-map.py [Quelle] [www-Ordner]
Gleiche Eingabe ergibt immer dieselbe Ausgabe.
"""
import os, sys
from PIL import Image

W = 540            # Breite in Pixeln
QUALITY = 70
MAX_KB = 120       # Obergrenze für dieses eine Bild (www/img hat nur noch wenig Platz)


def build(src, www):
    im = Image.open(src).convert('RGB')
    h = round(im.height * W / im.width)
    out = os.path.join(www, 'img', 'tower_map.webp')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.resize((W, h), Image.LANCZOS).save(out, 'WEBP', quality=QUALITY, method=6)
    kb = os.path.getsize(out) / 1024.0
    if kb > MAX_KB:
        sys.exit('FEHLER: %s ist %.0f KB, erlaubt sind %d KB' % (out, kb, MAX_KB))
    print('%s: %dx%d, %.1f KB' % (os.path.relpath(out), W, h, kb))


if __name__ == '__main__':
    src = sys.argv[1] if len(sys.argv) > 1 else 'assets/ui/turm-map.jpg'
    www = sys.argv[2] if len(sys.argv) > 2 else 'www'
    build(src, www)
