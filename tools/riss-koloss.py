#!/usr/bin/env python3
"""Riss-Koloss: Einzelbild-Sprite-Boss aus der Ganzkörper-Referenz (CLAUDE.md §127).

Liest die freigestellte Ganzkörper-Referenz (RGBA, Hintergrund schon durchsichtig), entfernt schwache
Alpha-Reste, schneidet auf die Figur zu, verkleinert sie in ein festes Einzelbild FW×FH (unten mittig,
mit durchsichtigem Rand PAD) und speichert es als WebP mit Alpha nach <www>/img/boss_risskoloss.webp.
Gibt den Fußpunkt ax/ay (Mitte zwischen den Füßen in den untersten Zeilen, unterste Zeile der Figur) aus; er steht in SBOSS.RISS (sboss.js).

Aufruf:  python3 -I tools/riss-koloss.py [quelle.png] [www]
         python3 -I tools/riss-koloss.py assets/riss-bosse/riss-koloss/cb3fbec2-57e2-4398-b262-352b0ba513d6.png www
         --pruefen  schreibt nichts, prüft nur, ob die Datei da ist und die Maße stimmen
Gleiche Eingabe ergibt dieselbe Ausgabe (keine Zeitstempel, feste Kodierung).
"""
import os
import sys

import numpy as np
from PIL import Image

SRC = 'assets/riss-bosse/riss-koloss/cb3fbec2-57e2-4398-b262-352b0ba513d6.png'
OUT = 'img/boss_risskoloss.webp'
FW, FH = 256, 304      # Einzelbild (die Figur ist breit: rund 885×1036 deckende Pixel in der Quelle)
PAD = 10               # durchsichtiger Rand um die Figur
A_MIN = 16             # schwächere Alpha-Werte zählen als leer (Halo der Freistellung)
FOOT_ROWS = 20         # unterste Zeilen der Figur: beide Füße, ax = Mitte zwischen ihnen
QUALITY = 86           # WebP verlustbehaftet für die Farbe, Alpha verlustfrei
MAX_KB = 120           # Obergrenze für die Datei (www/img hat ein Gesamtbudget, CLAUDE.md §35)


def build(src):
    im = Image.open(src).convert('RGBA')
    a = np.asarray(im).copy()
    a[a[:, :, 3] < A_MIN] = 0
    ys, xs = np.nonzero(a[:, :, 3])
    if not len(ys):
        raise SystemExit('Quelle ist leer: ' + src)
    crop = Image.fromarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 'RGBA')
    s = min((FW - 2 * PAD) / crop.width, (FH - 2 * PAD) / crop.height)
    w, h = max(1, round(crop.width * s)), max(1, round(crop.height * s))
    # premultipliziert verkleinern: keine dunklen oder hellen Säume an der Kante
    crop = crop.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
    out = Image.new('RGBA', (FW, FH), (0, 0, 0, 0))
    out.paste(crop, ((FW - w) // 2, FH - PAD - h), crop)
    o = np.asarray(out).copy()
    o[o[:, :, 3] < A_MIN] = 0
    o[o[:, :, 3] == 0, :3] = 0
    out = Image.fromarray(o, 'RGBA')
    al = o[:, :, 3]
    rows = np.nonzero(al.max(axis=1))[0]
    bot = rows.max()
    band = al[bot - FOOT_ROWS + 1:bot + 1].astype(float)
    cols = np.nonzero(band.max(axis=0))[0]
    return out, int(round((cols.min() + cols.max()) / 2)), int(bot)


def main():
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    src = args[0] if args else SRC
    www = args[1] if len(args) > 1 else 'www'
    out, ax, ay = build(src)
    dst = os.path.join(www, OUT)
    if '--pruefen' in sys.argv:
        ok = os.path.exists(dst) and Image.open(dst).size == (FW, FH)
        print('vorhanden' if ok else 'FEHLT/abweichend', dst, 'ax=%d ay=%d' % (ax, ay))
        sys.exit(0 if ok else 1)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    out.save(dst, 'WEBP', quality=QUALITY, alpha_quality=100, method=6, exact=False)
    kb = os.path.getsize(dst) / 1024
    if kb > MAX_KB:
        raise SystemExit('%s ist %.1f KB, erlaubt %d KB' % (dst, kb, MAX_KB))
    print('%s %dx%d %.1f KB ax=%d ay=%d' % (dst, FW, FH, kb, ax, ay))


if __name__ == '__main__':
    main()
