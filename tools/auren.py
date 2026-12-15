#!/usr/bin/env python3
"""Entwicklungs-Auren aus Sprite-Sheets (Patch 0.20).

Liest je Effekt die drei Schichten <name>_behind.png, <name>_front.png, <name>_glow.png
(8×4 = 32 Bilder zu je 516×516, transparenter Hintergrund) aus assets/auren/ und baut daraus
EIN Atlas-Bild pro Effekt: 16 Bilder (jedes zweite), auf den gemeinsamen Inhalt zugeschnitten,
Höhe FH Pixel, 4×4 Raster, verlustbehaftetes WebP mit Alpha. Dazu die Registry aurasheets.js.

Zusammensetzen (alles liegt im Spiel HINTER dem Helden):
  behind deckend, front darüber mit FRONT_A (große Vorhänge würden sonst alles zudecken),
  glow additiv mit GLOW_A. Danach wird geprüft, dass kein deckend schwarzer Kasten übrig ist.

Aufruf:  python3 tools/auren.py assets/auren www
Gleiche Eingabe ergibt immer dieselbe Ausgabe.
"""
import os, sys, json
import numpy as np
from PIL import Image

CELL = 516          # Größe eines Einzelbilds im Quell-Sheet
COLS, ROWS = 8, 4   # Raster im Quell-Sheet
STEP = 2            # jedes zweite Bild -> 16 Bilder
FH = 160            # Höhe eines Atlas-Bildes in Pixeln (1,43-fach feiner als vorher; mehr sprengt das Größenlimit von www/img)
ACOLS = 4           # Spalten im Atlas
FRONT_A = 0.6
ROW_MIN = 0.04       # Zeile zählt zum Inhalt, wenn sie mindestens 4 % der vollsten Zeile hat
DARK = (0.10, 0.30)  # dunkle, trübe Pixel werden durchsichtig: Alpha × Rampe über die Helligkeit (max r,g,b)
GLOW_A = 0.5
A_MIN = 10          # schwächere Pixel zählen als leer
QUALITY = 70

def frames(path):
    if not os.path.exists(path): return None
    a = np.asarray(Image.open(path).convert('RGBA'), dtype=np.float32) / 255.0
    out = []
    for i in range(0, COLS * ROWS, STEP):
        r, c = divmod(i, COLS)
        out.append(a[r*CELL:(r+1)*CELL, c*CELL:(c+1)*CELL])
    return out

def premul(x):
    p = x.copy(); p[..., :3] *= p[..., 3:4]; return p

def compose(b, f, g):
    o = premul(b) if b is not None else np.zeros((CELL, CELL, 4), np.float32)
    if f is not None:
        fp = premul(f) * FRONT_A
        o = fp + o * (1 - fp[..., 3:4])
    if g is not None:
        gp = premul(g) * GLOW_A
        o = o + gp
    o = np.clip(o, 0, 1)
    a = o[..., 3:4]
    rgb = np.where(a > 1e-4, o[..., :3] / np.maximum(a, 1e-4), 0)
    v = rgb.max(-1, keepdims=True)
    a = a * np.clip((v - DARK[0]) / (DARK[1] - DARK[0]), 0, 1)
    return np.concatenate([np.clip(rgb, 0, 1), a], -1)

def build(src, name, outdir):
    L = {k: frames(os.path.join(src, f'{name}_{k}.png')) for k in ('behind', 'front', 'glow')}
    n = len(next(v for v in L.values() if v is not None))
    comp = [compose(*(L[k][i] if L[k] else None for k in ('behind', 'front', 'glow'))) for i in range(n)]
    al = np.max([c[..., 3] for c in comp], 0)
    ys, xs = np.where(al * 255 > A_MIN)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    # Fußpunkt: breiteste Zeile im unteren Fünftel (Mitte der Boden-Ellipse), waagrecht die Mitte der Zelle
    base = L['behind'] or L['front']
    bal = np.max([f[..., 3] for f in base], 0)
    lo = y1 - (y1 - y0) // 5
    width = [(bal[y] * 255 > A_MIN).sum() for y in range(lo, y1)]
    gy = lo + int(np.argmax(width))
    k = FH / (y1 - y0)
    fw = int(round((x1 - x0) * k)); fw += fw & 1
    rows = (n + ACOLS - 1) // ACOLS
    atlas = Image.new('RGBA', (fw * ACOLS, FH * rows), (0, 0, 0, 0))
    black = 0
    for i, c in enumerate(comp):
        im = Image.fromarray((c[y0:y1, x0:x1] * 255 + .5).astype(np.uint8), 'RGBA').resize((fw, FH), Image.LANCZOS)
        q = np.asarray(im)
        black += int(((q[..., :3].max(-1) < 16) & (q[..., 3] > 200)).sum())
        atlas.paste(im, ((i % ACOLS) * fw, (i // ACOLS) * FH))
    if black: raise SystemExit(f'{name}: {black} deckend schwarze Pixel')
    # Mitte der sichtbaren Aura (für die Ausrichtung auf die Körpermitte des Helden):
    # waagrecht der Alpha-Schwerpunkt über alle Bilder, senkrecht die Mitte der Zeilen mit nennenswertem Inhalt
    # (vereinzelte blasse Funken am Rand zählen nicht), hh = halbe Höhe dieses Bereichs.
    A = np.asarray(atlas, dtype=np.float32)[..., 3] / 255.0
    acc = sum(A[(i // ACOLS) * FH:(i // ACOLS + 1) * FH, (i % ACOLS) * fw:(i % ACOLS + 1) * fw] for i in range(n))
    cx = float((acc.sum(0) * np.arange(fw)).sum() / acc.sum())
    rs = acc.sum(1); on = np.where(rs > rs.max() * ROW_MIN)[0]
    top, bot = int(on[0]), int(on[-1]) + 1
    os.makedirs(os.path.join(outdir, 'img', 'au'), exist_ok=True)
    atlas.save(os.path.join(outdir, 'img', 'au', name + '.webp'), 'WEBP', quality=QUALITY, alpha_quality=90, method=6)
    return dict(f=f'img/au/{name}.webp', fw=fw, fh=FH, cols=ACOLS, n=n,
                ax=round((CELL / 2 - x0) * k, 1), ay=round((gy - y0) * k, 1),
                cx=round(cx, 1), cy=round((top + bot) / 2, 1), hh=round((bot - top) / 2, 1))

def main(src, www):
    names = sorted({f.rsplit('_', 1)[0] for f in os.listdir(src) if f.endswith('.png')})
    reg = {}
    for nm in names:
        reg[nm] = build(src, nm, www); print(nm, reg[nm])
    keep = {nm + '.webp' for nm in names}
    d = os.path.join(www, 'img', 'au')
    for f in sorted(os.listdir(d)):
        if f not in keep: os.remove(os.path.join(d, f))
    body = ',\n'.join(f'  {k}:{json.dumps(v, separators=(",", ":"))}' for k, v in reg.items())
    open(os.path.join(www, 'aurasheets.js'), 'w').write(
        '/* Erzeugt von tools/auren.py – nicht von Hand ändern. Atlas je Effekt: 16 Bilder, Fußpunkt ax/ay, Mitte cx/cy und halbe Höhe hh im Einzelbild. */\n'
        f'const AUS={{\n{body}\n}};\n')

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'assets/auren', sys.argv[2] if len(sys.argv) > 2 else 'www')
