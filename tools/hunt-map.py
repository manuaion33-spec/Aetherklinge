#!/usr/bin/env python3
"""Jagd-Hintergrund (Bildschirm vHunt, Bestienjagd und Grossjagd).

Liest assets/ui/hunt-map.jpg (Querformat 597x336, Pixel-Art: Burg, Gebirge, Drachen am Abendhimmel) und schreibt
www/img/hunt_map.webp (ein statisches Bild, kein Atlas, kein Zeichnen im Bild). Das Bild ist schon klein und wird
in Originalbreite gespeichert, damit die Pixel-Kanten nicht weichgezeichnet werden. WebP Qualitaet 85.
Die Datei bleibt weit unter dem Einzeldatei-Limit (600 KB) von tools/asset-check.py; die Gesamtgroesse von www/img
(10240 KB) bleibt im Blick.

Aufruf:  python3 tools/hunt-map.py [Quelle] [www-Ordner]
Gleiche Eingabe ergibt immer dieselbe Ausgabe.
"""
import os, sys
from PIL import Image

QUALITY = 85
MAX_KB = 60        # Obergrenze fuer dieses eine Bild (www/img hat nur noch wenig Platz)


def build(src, www):
    im = Image.open(src).convert('RGB')
    out = os.path.join(www, 'img', 'hunt_map.webp')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.save(out, 'WEBP', quality=QUALITY, method=6)
    kb = os.path.getsize(out) / 1024.0
    if kb > MAX_KB:
        sys.exit('FEHLER: %s ist %.0f KB, erlaubt sind %d KB' % (out, kb, MAX_KB))
    print('%s: %dx%d, %.1f KB' % (os.path.relpath(out), im.width, im.height, kb))


if __name__ == '__main__':
    src = sys.argv[1] if len(sys.argv) > 1 else 'assets/ui/hunt-map.jpg'
    www = sys.argv[2] if len(sys.argv) > 2 else 'www'
    build(src, www)
