#!/usr/bin/env python3
"""Misst je Roster-Sprite die waagrechte Körpermitte und schreibt sie als `gx` in www/heldsprites.js (CLAUDE.md §51).
   gx = Schwerpunkt aller sichtbaren Pixel (Alpha-gewichtet) minus Fußpunkt-Spalte ax, in Bildpixeln; fx = dasselbe nur für die untersten 14 Zeilen (Sohlen). Der Schwerpunkt zählt dünne Waffenspitzen
   kaum, große Schilde, Äxte und Umhänge dagegen mit. Aura und Siegel liegen dadurch auf der Masse der Figur, nicht auf der Bildmitte.
   Aufruf:  python3 tools/anker.py [www]     (idempotent; nach tools/helden.py erneut ausführen)  ·  --pruefen: nur prüfen, nichts schreiben"""
import json, re, sys, os
import numpy as np
from PIL import Image

FUSS = 14   # so viele unterste Bildzeilen zählen als Füße (fx)

def messen(www):
    p = os.path.join(www, 'heldsprites.js')
    src = open(p, encoding='utf-8').read()
    m = re.search(r'Object\.freeze\((\{.*\})\)', src)
    d = json.loads(m.group(1))
    ax = d['ax']
    for e in d['list']:
        a = np.array(Image.open(os.path.join(www, e['f'])).convert('RGBA'))[:, :, 3].astype(float) / 255
        _, xs = np.mgrid[0:a.shape[0], 0:a.shape[1]]
        w = a * (a > .25)
        e['gx'] = round(float((w * xs).sum() / w.sum() - ax) * 2) / 2
        fw = w[-FUSS:]                                  # unterste Pixelzeilen = Sohlen
        e['fx'] = round(float((fw * xs[-FUSS:]).sum() / fw.sum() - ax) * 2) / 2
    return p, src, m, d

if __name__ == '__main__':
    www = next((a for a in sys.argv[1:] if not a.startswith('-')), 'www')
    p, src, m, d = messen(www)
    old = json.loads(m.group(1))
    if '--pruefen' in sys.argv:
        bad = [i + 1 for i, (a, b) in enumerate(zip(old['list'], d['list'])) if a.get('gx') != b['gx'] or a.get('fx') != b['fx']]
        print('gx/fx stimmen bei allen %d Sprites' % d['n'] if not bad else 'gx/fx veraltet bei hero_%s' % bad)
        sys.exit(1 if bad else 0)
    out = src[:m.start(1)] + json.dumps(d, separators=(',', ':'), ensure_ascii=False) + src[m.end(1):]
    out = out.replace('cy = Körpermitte über dem Fußpunkt (Pixel). */', 'cy = Körpermitte über dem Fußpunkt (Pixel), gx/fx = waagrechte Massen- und Fußmitte zum Fußpunkt (Pixel, tools/anker.py). */')
    open(p, 'w', encoding='utf-8').write(out)
    print('gx geschrieben:', ', '.join(str(e['gx']) for e in d['list']))
