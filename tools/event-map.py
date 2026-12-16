#!/usr/bin/env python3
"""Event-Insel-Hintergrund (Bildschirm vEvent).

Liest assets/ui/event-map.jpg (Querformat 1360x768, schwebende Inseln) und schreibt www/img/event_map.webp
(ein statisches Bild, kein Atlas, kein Zeichnen im Bild). Breite 680 px: Das Bild ist Pixel-Art mit grossen Bloecken,
so bleibt die Optik erhalten und die Datei klein. WebP Qualitaet 75, Verlaeufe im Nachthimmel bleiben sauber.
Die Datei bleibt weit unter dem Einzeldatei-Limit (600 KB) von tools/asset-check.py; die Gesamtgroesse von www/img (10240 KB) bleibt im Blick.

Aufruf:  python3 tools/event-map.py [Quelle] [www-Ordner]
Gleiche Eingabe ergibt immer dieselbe Ausgabe.
"""
import os, sys
from PIL import Image

W = 680            # Breite in Pixeln
QUALITY = 75
MAX_KB = 60        # Obergrenze fuer dieses eine Bild (www/img hat nur noch wenig Platz)


def build(src, www):
    im = Image.open(src).convert('RGB')
    h = round(im.height * W / im.width)
    out = os.path.join(www, 'img', 'event_map.webp')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im.resize((W, h), Image.LANCZOS).save(out, 'WEBP', quality=QUALITY, method=6)
    kb = os.path.getsize(out) / 1024.0
    if kb > MAX_KB:
        sys.exit('FEHLER: %s ist %.0f KB, erlaubt sind %d KB' % (out, kb, MAX_KB))
    print('%s: %dx%d, %.1f KB' % (os.path.relpath(out), W, h, kb))


if __name__ == '__main__':
    src = sys.argv[1] if len(sys.argv) > 1 else 'assets/ui/event-map.jpg'
    www = sys.argv[2] if len(sys.argv) > 2 else 'www'
    build(src, www)
