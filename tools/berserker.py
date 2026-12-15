#!/usr/bin/env python3
"""Berserker-Sprites (Patch 4.6, Issue #14). Siehe CLAUDE.md §53. ÜBERGANGSLÖSUNG bis eigene Bilder vorliegen.
Vier Berserker (hero_33–36) mit eigener Waffe, den Doppeläxten (Beilen), und blutroter Farbgebung (nicht wie Kael, hero_07, mit der Flammen-Zweihandaxt):
 1. Grimmar (Glut): Basis hero_20 (Ritter in Rüstung, goldene Doppelklingen), Gold wird Karmesin, Doppeläxte mit Orange-Schimmer.
 2. Hrodgar (Erde): dieselbe Basis gespiegelt, dunkles Blutrot mit Bronze, Bartäxte.
 3. Skarn (Sturm): Basis hero_19 (Silberhaar mit Blitz-Doppelklingen), Blau und Türkis werden Scharlach, Spaltbeile.
 4. Valka (Schatten): Basis hero_17 (Schleier-Kämpfer) gespiegelt, Karmesin-Violett, Hakenbeile.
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
    19: dict(cut=((84, 110), (198, 110)), hand=((90, 134), (194, 134))),   # Griffpunkte spiegelsymmetrisch zur Körpermitte (x = 142)
    16: dict(cut=((71, 124), (174, 124)), hand=((72, 131), (165, 131))),
    18: dict(cut=((0, 999), (999, 999)), poly=([(76, 92), (0, 92), (0, 178), (88, 178), (88, 150), (78, 128)], [(182, 92), (266, 92), (266, 178), (194, 178), (194, 150), (186, 128)]), cyan=(114, 166, 178), hand=((80, 125), (176, 125))),   # Blitz-Kämpfer: Körpermitte x = 128, Hände symmetrisch, blaues Leuchten per Farbton entfernt   # Körpermitte x = 118,5: beide Äxte gleich hoch und gleich weit außen
}
SPEC = [
    dict(id=32, base=19, flip=False, ranges=[(34, 70, -50)],   sat=1.5, val=.68, axe='bart',   edge=(255, 150, 60),  steel=(88, 82, 96)),   # Grimmar, Glut
    dict(id=33, base=19, flip=True,  ranges=[(34, 70, -42)],   sat=1.2,  val=.52,  axe='bart',   edge=(205, 150, 90),  steel=(70, 62, 66)),    # Hrodgar, Erde
    dict(id=34, base=18, flip=False, ranges=[(150, 200, 175), (200, 300, 125)], sat=1.2, val=.85, axe='spalt', edge=(150, 200, 255), steel=(80, 84, 100)),   # Skarn, Sturm (Basis hero_19: Silberhaar, Scharlach statt Blau)
    dict(id=35, base=16, flip=True,  ranges=[(230, 330, 38)],  sat=1.0,  val=.8, axe='haken',  edge=(200, 120, 255), steel=(66, 60, 84)),   # Valka, Schatten
]
K = 0.95               # Vergrößerung der Axt (Beile sollen neben dem Körper deutlich lesbar sein)
AX = (40 * K, 80 * K)  # Griffpunkt der Axt im lokalen Bild (Stiel zeigt nach oben)
TILT = 16              # Neigung nach außen in Grad
LW, LH = int(90 * K), int(120 * K)

def shade(c, k): return tuple(max(0, min(255, int(v * k))) for v in c) + (255,)

def axe_img(kind, edge, steel):
    """Eine Axt, Stiel senkrecht (unten Knauf, oben Spitze), Schneide zeigt nach links. Griffpunkt (Faust) bei y = 80."""
    p = Pen((LW, LH)); T = lambda pts: [(x * K, y * K) for x, y in pts]
    wood, wrap, leather = (58, 32, 28), (170, 26, 38), (46, 30, 30)
    p.rr(36.6 * K, 14 * K, 43.4 * K, 94 * K, 2.2, wood)
    for y in range(58, 74, 5): p.line(T([(37, y), (43, y + 3)]), wrap, 2.0)               # roter Wickel über dem Griff
    p.ell(35.2 * K, 91 * K, 44.8 * K, 99 * K, shade(steel, .8))                           # Knauf
    p.poly(T([(37.8, 17), (40, 1), (42.2, 17)]), shade(steel, 1.15))                       # Kopfspitze
    for y in (47, 55, 63): p.ell(38.4 * K, y * K - 1, 41.6 * K, y * K + 2.6, shade(steel, 1.4), out=False)   # Nieten am Schaft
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
    low = [(x, y) for x, y in head if y >= cy]; low = [(40, cy)] + low[::1]                  # untere Hälfte dunkler: Schneidfase
    p.poly(T(low), shade(steel, .78), out=False)
    band = [(cx + (x - cx) * .8, cy + (y - cy) * .8) for x, y in head[1:-1]]                # Blutband entlang der Schneide
    p.line(T(band), (150, 20, 34, 255), 4.0)
    p.line(T([(cx + (x - cx) * .62, cy + (y - cy) * .62) for x, y in head[2:-2]]), shade(steel, 1.5), 1.8)   # Glanzstreifen
    for k, (rx0, ry0, rx1, ry1) in enumerate([(30, 26, 30, 34), (26, 33, 26, 45), (30, 44, 30, 52)]):          # glühende Runen im Blatt
        p.line(T([(rx0, ry0), (rx1, ry1)]), edge + (255,), 1.5); p.line(T([(rx0, ry0 + 1), (rx1, ry1 - 1)]), tuple(min(255, c + 90) for c in edge) + (255,), .7)
    outer = head[1:-1]
    p.line(T(outer), edge + (255,), 2.4)                                                  # leuchtende Schneide
    p.line(T(outer), tuple(min(255, c + 80) for c in edge) + (255,), 1.0)
    for (x, y) in outer[1:-1:2]: p.poly(T([(x - 1.6, y - 1.6), (x, y + 2.2), (x + 1.6, y - 1.6)]), shade(steel, 1.7), out=False)   # Zähne an der Schneide
    p.ell(36.8 * K, 32.8 * K, 43.2 * K, 39.6 * K, (190, 24, 40, 255))                      # Blutrubin am Kopf
    p.ell(38.2 * K, 34 * K, 40.4 * K, 36.2 * K, (255, 190, 190, 255), out=False)
    p.rr(35.2 * K, 74 * K, 44.8 * K, 88 * K, 3.4, leather)                                  # Panzerhandschuh um den Griff, sitzt auf der Faust
    p.line(T([(36, 77), (44, 77)]), shade(edge, .8), 1.1); p.line(T([(36, 85), (44, 85)]), shade(edge, .8), 1.1)   # Nähte in der Akzentfarbe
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
        if 'poly' in B:                                                   # alte Klingen samt Leuchten per Vieleck löschen (Beine und Körper bleiben)
            from PIL import ImageDraw
            mk0 = Image.new('L', (W, H), 0); dd = ImageDraw.Draw(mk0)
            for pg in B['poly']: dd.polygon(pg, fill=255)
            a[np.array(mk0) > 0, 3] = 0
        if 'cyan' in B:                                                   # blaues Leuchten (Farbton Cyan, grell) links und rechts vom Körper entfernen, Körper bleibt
            xa, xb, ym = B['cyan']; hsv = np.array(Image.fromarray(a[..., :3]).convert('HSV')).astype(np.int32); hh = hsv[..., 0] * 360 // 255
            zone = np.zeros(a.shape[:2], bool); zone[60:ym, :] = True; zone[60:ym, xa:xb] = False; zone[60:112, 98:xa] = True; zone[60:112, xb:172] = True      # oberhalb der Taille liegt der Kern enger (Kopf)      # überall außerhalb des Körperkerns (Rumpf, Beine)
            a[zone & (hh >= 160) & (hh <= 215) & (hsv[..., 1] > 25) & (hsv[..., 2] > 120), 3] = 0
            a[zone & (hsv[..., 2] > 190) & (hsv[..., 1] < 70), 3] = 0                          # weiße Blitzlinien
            a[zone & (a[..., 3] < 200), 3] = 0                              # weiche Leuchtränder (halbtransparent) ebenfalls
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
