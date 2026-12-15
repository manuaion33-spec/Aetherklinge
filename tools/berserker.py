#!/usr/bin/env python3
"""Berserker-Sprites (Patch 4.6, Issue #14). Siehe CLAUDE.md §53. ÜBERGANGSLÖSUNG bis eigene Bilder vorliegen.
Vier Berserker (hero_33–36) mit eigener Waffe, den Doppeläxten (Beilen), und blutroter Farbgebung (nicht wie Kael, hero_07, mit der Flammen-Zweihandaxt):
 1. Grimmar (Glut): Basis hero_20 (Ritter in Rüstung, goldene Doppelklingen), Gold wird Karmesin, Doppeläxte mit Orange-Schimmer.
 2. Hrodgar (Erde): dieselbe Basis gespiegelt, dunkles Blutrot mit Bronze, Bartäxte.
 3. Skarn (Sturm): Basis hero_17 (Schleier-Kämpfer mit Doppeldolchen), Violett wird Blutrot, Spaltbeile.
 4. Valka (Schatten): dieselbe Basis gespiegelt, Karmesin-Violett, Hakenbeile.
Die alten Klingen samt Leuchten werden aus der Figur gelöscht, die Äxte (Stiel mit Wickel, Axtkopf mit Schneide, Zacke) neu gezeichnet: je Seite eine Axt, schräg nach außen oben gehalten.
Aufruf: python3 -I tools/berserker.py www   (nach tools/helden.py, tools/alchemist.py UND tools/fluchweber.py, vor tools/anker.py;
erweitert www/heldsprites.js auf 36 Einträge). Gleiche Eingabe = gleiche Ausgabe. Gibt die Axtkopf-Mitten (für WFX.A) aus."""
import sys, os, json, re
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from alchemist import Pen, OUT   # gemeinsame Zeichenhilfen

W, H = 267, 198
# Basis (0-basiert), spiegeln, Löschzonen links/rechts (x-Grenze, y ab), Hand links/rechts, Farbbereiche (von, bis, Verschiebung), Sättigung, Helligkeit, Axt-Stil
BASES = {
    19: dict(cut=((84, 110), (198, 110)), hand=((90, 134), (196, 133))),
    16: dict(cut=((71, 124), (174, 124)), hand=((73, 131), (172, 137))),
}
SPEC = [
    dict(id=32, base=19, flip=False, ranges=[(34, 70, -50)],   sat=1.5, val=.68, axe='bart',   edge=(255, 150, 60),  steel=(88, 82, 96)),   # Grimmar, Glut
    dict(id=33, base=19, flip=True,  ranges=[(34, 70, -42)],   sat=1.2,  val=.52,  axe='bart',   edge=(205, 150, 90),  steel=(70, 62, 66)),    # Hrodgar, Erde
    dict(id=34, base=16, flip=False, ranges=[(230, 330, 82)],  sat=1.25, val=.85, axe='spalt',  edge=(150, 200, 255), steel=(80, 84, 100)),  # Skarn, Sturm
    dict(id=35, base=16, flip=True,  ranges=[(230, 330, 38)],  sat=1.0,  val=.8, axe='haken',  edge=(200, 120, 255), steel=(66, 60, 84)),   # Valka, Schatten
]
K = 1.1                # Vergrößerung der Axt (Beile sollen neben dem Körper deutlich lesbar sein)
AX = (40 * K, 84 * K)  # Griffpunkt der Axt im lokalen Bild (Stiel zeigt nach oben)
TILT = 15              # Neigung nach außen in Grad
LW, LH = int(90 * K), int(120 * K)

def shade(c, k): return tuple(max(0, min(255, int(v * k))) for v in c) + (255,)

def axe_img(kind, edge, steel):
    """Eine Axt, Stiel senkrecht (unten Knauf, oben Spitze), Schneide zeigt nach links."""
    p = Pen((LW, LH)); T = lambda pts: [(x * K, y * K) for x, y in pts]
    wood, wrap = (62, 34, 28), (170, 26, 38)
    p.rr(36.4 * K, 14 * K, 43.6 * K, 96 * K, 2.5, wood)
    for y in range(62, 92, 6): p.line(T([(36.8, y), (43.2, y + 3.4)]), wrap, 2.2)         # roter Wickel
    p.ell(35 * K, 93 * K, 45 * K, 101 * K, shade(steel, .8))                              # Knauf
    p.poly(T([(37.6, 17), (40, 0), (42.4, 17)]), shade(steel, 1.15))                       # Kopfspitze
    if kind == 'bart':        # Bartaxt: breiter Bogen, Zacke hinten
        head = [(40, 20), (30, 11), (16, 11), (6, 23), (3, 38), (6, 53), (16, 66), (30, 62), (40, 55)]
        back = [(40, 27), (57, 23), (61, 31), (40, 41)]
    elif kind == 'spalt':     # Spaltbeil: schmal, lang, gerade Schneide
        head = [(40, 18), (28, 8), (13, 6), (6, 20), (7, 50), (12, 74), (28, 69), (40, 56)]
        back = [(40, 24), (54, 21), (57, 30), (40, 37)]
    else:                     # Hakenbeil: gekrümmt, Sichelspitzen oben und unten
        head = [(40, 20), (26, 9), (11, 6), (0, 13), (9, 23), (12, 40), (9, 57), (0, 69), (11, 74), (28, 67), (40, 55)]
        back = [(40, 28), (52, 29), (59, 38), (48, 41), (40, 39)]
    p.poly(T(back), shade(steel, .7))
    p.poly(T(head), shade(steel, 1.12))
    cx, cy = 40, 38
    band = [(cx + (x - cx) * .8, cy + (y - cy) * .8) for x, y in head[1:-1]]                # Blutband entlang der Schneide
    p.line(T(band), (150, 20, 34, 255), 4.2)
    p.line(T([(cx + (x - cx) * .62, cy + (y - cy) * .62) for x, y in head[2:-2]]), shade(steel, 1.5), 2.2)   # Glanzstreifen
    outer = head[1:-1]
    p.line(T(outer), edge + (255,), 2.6)                                                  # leuchtende Schneide
    p.line(T(outer), tuple(min(255, c + 80) for c in edge) + (255,), 1.1)
    p.ell(36.6 * K, 32.6 * K, 43.4 * K, 40.6 * K, (190, 24, 40, 255))                      # Blutrubin am Kopf
    p.ell(38 * K, 34 * K, 40.4 * K, 36.4 * K, (255, 190, 190, 255), out=False)
    return p.done((LW, LH))

def place(canvas, kind, edge, steel, hand, left):
    ax = axe_img(kind, edge, steel)
    if not left: ax = ax.transpose(Image.FLIP_LEFT_RIGHT)
    ang = TILT if left else -TILT
    gx = AX[0] if left else LW - AX[0]
    ox, oy = 90, 40
    big = Image.new('RGBA', (LW + 2 * ox + 40, LH + 2 * oy + 40), (0, 0, 0, 0)); big.paste(ax, (ox, oy))
    rot = big.rotate(ang, resample=Image.BICUBIC, center=(ox + gx, oy + AX[1]))
    canvas.alpha_composite(rot, (int(hand[0] - (ox + gx)), int(hand[1] - (oy + AX[1]))))
    # Axtkopf-Mitte (lokal 12,40 bzw. gespiegelt) nach Drehung -> Bild
    lx = 12 * K if left else LW - 12 * K
    dx, dy = lx - gx, 40 * K - AX[1]
    import math
    a = math.radians(ang)   # PIL dreht gegen den Uhrzeigersinn
    rx = dx * math.cos(a) + dy * math.sin(a); ry = -dx * math.sin(a) + dy * math.cos(a)
    return (round(hand[0] + rx), round(hand[1] + ry))

def recolor(im, ranges, sat, val):
    """Farbtöne in den angegebenen Bereichen (Grad) verschieben, Sättigung und Helligkeit skalieren; Alpha bleibt."""
    a = np.array(im); al = a[..., 3].copy()
    hsv = np.array(Image.fromarray(a[..., :3]).convert('HSV')).astype(np.float32)
    h = hsv[..., 0] * 360.0 / 255.0
    for lo, hi, d in ranges:
        m = (h >= lo) & (h <= hi) & (hsv[..., 1] > 40)
        h = np.where(m, (h + d) % 360.0, h)
    hsv[..., 0] = h * 255.0 / 360.0
    col = hsv[..., 1] > 40                                   # nur Farbiges abdunkeln: graue Teile bleiben, sonst wirken sie wie Hintergrund
    hsv[..., 1] = np.clip(hsv[..., 1] * sat, 0, 255); hsv[..., 2] = np.clip(np.where(col, hsv[..., 2] * val, hsv[..., 2]), 0, 255)
    rgb = np.array(Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB'))
    return Image.fromarray(np.dstack([rgb, al]))

def build(root):
    src = lambda i: Image.open(os.path.join(root, 'img/hero/hero_%02d.webp' % (i + 1))).convert('RGBA')
    js = open(os.path.join(root, 'heldsprites.js'), encoding='utf-8').read()
    m = re.search(r'const HSD=Object\.freeze\((\{.*\})\);', js, re.S); hsd = json.loads(m.group(1))
    hsd['list'] = hsd['list'][:32]
    out = []; heads = {}
    from scipy import ndimage as ndi
    for sp in SPEC:
        B = BASES[sp['base']]; e = hsd['list'][sp['base']]
        a = np.array(src(sp['base']))
        (xl, yl), (xr, yr) = B['cut']
        a[yl:, :xl, 3] = 0; a[yr:, xr + 1:, 3] = 0                      # alte Klingen samt Leuchten löschen
        base = Image.fromarray(a)
        hl, hr = B['hand']
        if sp['flip']:
            base = base.transpose(Image.FLIP_LEFT_RIGHT); hl, hr = (W - 1 - hr[0], hr[1]), (W - 1 - hl[0], hl[1])
        canvas = recolor(base, sp['ranges'], sp['sat'], sp['val'])
        hc = [place(canvas, sp['axe'], sp['edge'], sp['steel'], hl, True), place(canvas, sp['axe'], sp['edge'], sp['steel'], hr, False)]
        ys = np.where((np.array(canvas)[..., 3] > 127).any(1))[0]; dy = hsd['ay'] - int(ys.max())
        if dy:
            cv = np.array(canvas); sh = np.zeros_like(cv)
            if dy > 0: sh[dy:] = cv[:-dy]
            else: sh[:dy] = cv[-dy:]
            canvas = Image.fromarray(sh)
        cv = np.array(canvas)
        lab, nn = ndi.label(cv[..., 3] > 0, structure=np.ones((3, 3)))
        for j in range(1, nn + 1):
            mm = lab == j
            if not (cv[..., 3][mm] > 127).any(): cv[mm] = 0
        sol = cv[..., 3] > 127; lab2, n2 = ndi.label(sol, structure=np.ones((3, 3)))        # Einzelpixel-Krümel (Rest alter Klingen) entfernen
        for j in range(1, n2 + 1):
            if (lab2 == j).sum() < 30: cv[ndi.binary_dilation(lab2 == j, iterations=2)] = 0
        canvas = Image.fromarray(cv)
        heads[sp['id']] = [(x, y + dy) for x, y in hc]
        mk = os.path.join(root, 'masken')
        if os.path.isdir(mk): Image.fromarray(((cv[..., 3] > 127) * 255).astype(np.uint8), 'L').save(os.path.join(mk, 'hero_%02d.png' % (sp['id'] + 1)))   # Figur-Maske (Axt gehört zur Figur)
        f = 'img/hero/hero_%02d.webp' % (sp['id'] + 1)
        canvas.save(os.path.join(root, f), 'WEBP', lossless=True, method=6)
        out.append({'f': f, 'row': 9, 'col': sp['id'] - 31, 'bh': e['bh'], 'neck': e['neck'], 'cy': e['cy'], 'src': sp['base'] + 1})
    hsd['list'] = hsd['list'] + out; hsd['n'] = len(hsd['list'])
    head = js[:js.index('const HSD=')]
    text = head + 'const HSD=Object.freeze(' + json.dumps(hsd, separators=(',', ':')) + ');\n' + js[m.end():].lstrip('\n')
    open(os.path.join(root, 'heldsprites.js'), 'w', encoding='utf-8').write(text)
    print('Axtkopf-Mitten (x,y) je Held:', json.dumps(heads))
    return out

if __name__ == '__main__':
    r = build(sys.argv[1] if len(sys.argv) > 1 else 'www'); print('Berserker:', len(r))
