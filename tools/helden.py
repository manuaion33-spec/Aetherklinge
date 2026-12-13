#!/usr/bin/env python3
"""Zerlegt raw_assets/heroes_sheet_24.png (4 Spalten x 6 Zeilen) in 24 Helden-Sprites.

Aufruf: python3 tools/helden.py raw_assets/heroes_sheet_24.png www   [--masken: zusätzlich Figur-Masken für Tests]
Ergebnis: www/img/hero/hero_01.webp … hero_24.webp (gleiches Format, Fußpunkt an derselben Stelle)
          www/heldsprites.js (Maße und Fußpunkt, erzeugt – nicht von Hand ändern)

Freistellen: Die Figuren haben eine dunkle Kontur. Der Hintergrund (grau, verrauscht, heller Sticker-Schein)
wird vom Zellrand her geflutet, aber nur über Pixel, die nicht zur (leicht verdickten) Kontur gehören.
So bleiben helle Rüstungen und Haare innerhalb der Kontur erhalten. Die Verdickung wird je Zelle gewählt:
so klein wie möglich, aber groß genug, dass die Fläche bei weiterer Verdickung nicht mehr sprunghaft wächst
(sonst läuft die Flut durch eine Lücke in die Figur). Danach: hellen Schein direkt außen an der Kontur
entfernen, eingeschlossene Hintergrundflecken (z. B. zwischen Bogen und Sehne) entfernen, Krümel entfernen.
Gleiche Eingabe = gleiche Ausgabe.
"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd

COLS, ROWS = 4, 6
DARK = (90, 110)          # Kontur-Schwellen (Helligkeit), erste passende gewinnt
RMAX = 6                  # größte Kontur-Verdickung in Pixeln
JUMP = .09                # Flächenzuwachs je Schritt, ab dem eine Lücke angenommen wird
SPECK = 60                # kleinere Inseln werden entfernt
PAD = 4                   # Rand um alle Sprites
GLOW = dict(sat=34, lo=50, span=100, n=25, core=168, close=5, edge=10, shut=3, wmax=3000)   # leuchtende Waffen ohne Kontur: farbig, an der Figur
BG = dict(sat=22, lo=105, hi=185, mlo=110, mhi=150, sd=17, n=180, edge=10, wide=22, speck=400)   # eingeschlossener Hintergrund: grau, gleichmäßig, groß
ST = nd.generate_binary_structure(2, 1)


def luma(a):
    return (a[..., 0] * 299 + a[..., 1] * 587 + a[..., 2] * 114) // 1000


def flood(Lc, T, R):
    dark = Lc <= T
    dd = nd.binary_dilation(dark, ST, R)
    lab, _ = nd.label(~dd)
    b = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    return np.isin(lab, b[b > 0]), dark


def cut_cell(rgb):
    a = rgb.astype(np.int32)
    L = luma(a)
    best = None
    for T in DARK:
        areas = []
        for R in range(2, RMAX + 2):
            fl, _ = flood(L, T, R)
            areas.append(int((~fl).sum()))
        for i, R in enumerate(range(2, RMAX + 1)):
            if areas[i + 1] - areas[i] < JUMP * areas[i]:
                best = (T, R)
                break
        if best:
            break
    if not best:
        best = (DARK[-1], RMAX)
    T, R = best
    fl, dark = flood(L, T, R)
    fg = ~fl
    near = nd.binary_dilation(fl, ST, R + 1)
    fg &= ~(near & ~dark)                       # heller Schein außen an der Kontur
    sat = a.max(2) - a.min(2)
    # eingeschlossener Hintergrund (z. B. zwischen Bogen und Sehne, neben langen Haaren): grau, mittelhell,
    # gleichmäßig (geringe Streuung) und groß. Graue Metalle haben mehr Struktur, helles Silberhaar ist heller.
    cand = fg & (sat < BG['sat']) & (L > BG['lo']) & (L < BG['hi'])
    lab, n = nd.label(cand)
    if n:
        idx = np.arange(1, n + 1)
        cnt = nd.sum(np.ones_like(L), lab, idx)
        mL = nd.mean(L, lab, idx); sL = nd.standard_deviation(L, lab, idx)
        bad = idx[(cnt >= BG['n']) & (mL > BG['mlo']) & (mL < BG['mhi']) & (sL < BG['sd'])]
        if len(bad):
            m = np.isin(lab, bad)
            m = nd.binary_dilation(m, ST, 1) & ~dark          # Saum mitnehmen, Kontur bleibt
            fg &= ~m
    # Rauschstreifen am linken/rechten Bogenrand: nur graue Pixel im schmalen Seitenstreifen selbst entfernen
    # (pixelweise, nicht ganze Flächen: graue Rüstung hängt über die Kontur an allem); Reste fallen unten als Krümel weg
    e = PAD + BG['edge']
    side = np.zeros_like(fg); side[:, :e] = side[:, -e:] = True
    fg &= ~(side & (sat < BG['sat'] + 3))
    # kleine graue Flecken im breiteren Seitenstreifen (ohne Kontur): Rauschen, keine Rüstung (die ist größer)
    wide = np.zeros_like(fg); w = PAD + BG['wide']; wide[:, :w] = wide[:, -w:] = True
    g = fg & (sat < BG['sat'] + 3) & (L > 55) & (L < 150)   # mittleres Grau; helle Klingenkanten bleiben
    glab, gn = nd.label(g)
    if gn:
        gi = np.arange(1, gn + 1)
        cnt = nd.sum(g, glab, gi); inb = nd.sum(g & wide, glab, gi)
        bad = gi[(cnt < BG['speck']) & (inb >= .6 * cnt)]
        if len(bad):
            fg &= ~np.isin(glab, bad)
    lab, n = nd.label(fg, np.ones((3, 3)))
    if n:
        sz = nd.sum(fg, lab, range(1, n + 1))
        keep = sz >= SPECK
        big = int(np.argmax(sz))
        for k in range(n):                       # graue Inseln neben der Figur (Rauschen vom Bogenrand)
            if keep[k] and k != big and nd.mean(sat, lab, k + 1) < BG['sat'] + 3:
                keep[k] = False
        fg = np.isin(lab, np.where(keep)[0] + 1)
    # Leucht-Schicht: leuchtende Waffen (Klingen, Bögen, Kugeln) haben keine dunkle Kontur und fielen sonst
    # mit dem Hintergrund weg. Farbige Pixel außerhalb der Figur, die mit ihr zusammenhängen, bleiben mit weichem
    # Alpha (Farbstärke); helle Kerne, die vom Leuchten umschlossen sind (weißglühende Klinge), bleiben voll.
    g = ~fg & (sat >= GLOW['sat'])
    glab, gn = nd.label(g, np.ones((3, 3)))
    ga = np.zeros(L.shape, np.float32)
    if gn:
        touch = nd.binary_dilation(fg, ST, 2)
        gi = np.arange(1, gn + 1)
        cnt = nd.sum(g, glab, gi); tch = nd.sum(g & touch, glab, gi)
        ok = gi[(cnt >= GLOW['n']) & (tch > 0)]
        gm = np.isin(glab, ok)
        allm = fg | gm
        # helle Klingenmitte: von Leuchten umschlossen oder in der geschlossenen Leucht-Form (Klinge am Zellrand)
        shut = nd.binary_closing(np.pad(gm, GLOW['close']), ST, GLOW['close'])[GLOW['close']:-GLOW['close'], GLOW['close']:-GLOW['close']]
        core = (nd.binary_fill_holes(allm) | shut) & ~allm & (L >= GLOW['core'])
        # Innenfläche der Klinge (helle Kontur mit kleinen Lücken): Leucht-Form kurz schließen, Löcher füllen
        k = GLOW['shut']
        sh = nd.binary_closing(np.pad(gm | core, k), ST, k)[k:-k, k:-k]
        inner = nd.binary_fill_holes(sh | fg) & ~fg & ~gm & ~core & (L >= GLOW['core'] - 40)
        il, inn = nd.label(inner)
        if inn:
            ii = np.arange(1, inn + 1)
            sz = nd.sum(inner, il, ii); mL = nd.mean(L, il, ii)
            core |= np.isin(il, ii[(sz <= GLOW['wmax']) & (mL >= GLOW['core'])]) | (sh & ~fg & ~gm & (L >= GLOW['core']))
        # Deckkraft = Farbabstand zum Hintergrund (grauer Dunst durchsichtig, Klinge und Leuchtfarbe deckend)
        B = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), 0)
        dist = np.sqrt(((a - B) ** 2).sum(2))
        ga = np.clip((dist - GLOW['lo']) / GLOW['span'], 0, 1).astype(np.float32) * gm
        ga[core] = 1
    return fg, T, R, ga


def main(src, out, masks=False):
    im = Image.open(src).convert('RGB')
    W, H = im.size
    cw, ch = W / COLS, H / ROWS
    arr = np.asarray(im)
    cells = []
    for r in range(ROWS):
        for c in range(COLS):
            x0, y0, x1, y1 = round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)
            rgb = arr[y0:y1, x0:x1]
            pad = np.pad(rgb, ((PAD, PAD), (PAD, PAD), (0, 0)), mode='constant', constant_values=140)
            fg, T, R, ga = cut_cell(pad)          # gepolstert: auch am Zellrand liegt Hintergrund
            fg = fg[PAD:-PAD, PAD:-PAD]; ga = ga[PAD:-PAD, PAD:-PAD]
            hh, ww = ga.shape                     # Leuchten läuft zum Zellrand hin weich aus (keine gerade Schnittkante)
            ey = np.minimum(np.arange(hh), np.arange(hh)[::-1])[:, None]; ex = np.minimum(np.arange(ww), np.arange(ww)[::-1])[None, :]
            ga = ga * np.clip(np.minimum(ey, ex) / GLOW['edge'], 0, 1)
            ys, xs = np.nonzero(fg | (ga > 0))
            if not len(ys):
                raise SystemExit(f'Zelle {r+1}/{c+1}: keine Figur gefunden')
            if xs.min() == 0 or xs.max() == fg.shape[1] - 1 or ys.min() == 0 or ys.max() == fg.shape[0] - 1:
                print(f'Hinweis: Zelle {r+1}/{c+1} berührt den Zellrand')
            fy = np.nonzero(fg)[0]
            foot = fy.max()                      # Fußpunkt nur aus der Figur, nicht aus dem Leuchten
            fys, fxs = np.nonzero(fg)
            band = fys >= foot - max(4, (foot - fys.min()) // 10)
            px = float(fxs[band].mean())
            # Körper (ohne hochgehaltene Waffen): Spalten nahe der Mitte
            mid = np.abs(fxs - px) < 22
            top = fys[mid].min() if mid.any() else fys.min()
            ga[foot + 1:] = 0                    # kein Leuchten unter dem Fußpunkt (gemeinsame Fußlinie)
            ys, xs = np.nonzero(fg | (ga > 0))
            # weicher Rand: Innen voll, Kante leicht geglättet
            sm = nd.gaussian_filter(fg.astype(np.float32), .55)
            alpha = np.where(fg, np.clip(sm * 1.5, .62, 1), 0)
            gl = nd.gaussian_filter(ga, .7)
            alpha = np.where(fg, alpha, np.minimum(np.maximum(ga, gl), 1))
            alpha[alpha < .04] = 0
            cl, cn = nd.label(alpha > 0, np.ones((3, 3)))   # lose Leucht-Krümel ohne Verbindung zur Figur weg
            if cn:
                alpha[~np.isin(cl, np.unique(cl[fg]))] = 0
            # Farbe des Leuchtens vom grauen Hintergrund lösen (p = a·c + (1-a)·B)
            B = np.median(np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]), 0)
            col = rgb.astype(np.float32)
            gsel = ~fg & (alpha > 0)
            av = np.maximum(alpha[gsel], .25)[:, None]
            col[gsel] = np.clip((col[gsel] - B * (1 - av)) / av, 0, 255)
            rgb = (col + .5).astype(np.uint8)
            rgba = np.dstack([rgb, (alpha * 255 + .5).astype(np.uint8)])
            rgba[alpha == 0, :3] = 0
            yA, xA = ys.min(), xs.min()
            rgba = rgba[yA:ys.max() + 1, xA:xs.max() + 1]
            fgc = fg[yA:ys.max() + 1, xA:xs.max() + 1]
            cells.append(dict(fg=fgc, rgba=rgba, px=px - xA, py=foot - yA, x0=0, x1=xs.max() - xA, y0=0, top=top - yA, T=T, R=R, x=x0, y=y0))
    lft = max(c['px'] - c['x0'] for c in cells)
    rgt = max(c['x1'] - c['px'] for c in cells)
    up = max(c['py'] - c['y0'] for c in cells)
    half = int(np.ceil(max(lft, rgt))) + PAD
    SW, SH = half * 2 + 1, int(up) + 1 + PAD * 2
    AX, AY = half, int(up) + PAD
    os.makedirs(os.path.join(out, 'img', 'hero'), exist_ok=True)
    meta = []
    for i, c in enumerate(cells):
        cv = np.zeros((SH, SW, 4), np.uint8)
        ox, oy = int(round(AX - c['px'])), AY - c['py']
        h, w = c['rgba'].shape[:2]
        cv[oy:oy + h, ox:ox + w] = c['rgba']
        f = os.path.join(out, 'img', 'hero', 'hero_%02d.webp' % (i + 1))
        Image.fromarray(cv, 'RGBA').save(f, 'WEBP', lossless=True, quality=100, method=6, exact=False)
        if masks:                                 # nur für Tests: Figur ohne Leuchten (Kante, Fußpunkt, Krümel)
            mk = np.zeros((SH, SW), np.uint8); mk[oy:oy + h, ox:ox + w] = c['fg'] * 255
            os.makedirs(os.path.join(out, 'masken'), exist_ok=True)
            Image.fromarray(mk, 'L').save(os.path.join(out, 'masken', 'hero_%02d.png' % (i + 1)))
        bh = c['py'] - c['top']
        meta.append(dict(f='img/hero/hero_%02d.webp' % (i + 1), row=i // COLS + 1, col=i % COLS + 1,
                         bh=int(bh), top=int(AY - (c['py'] - c['y0'])), neck=round((AY - bh * .56) / SH, 4),
                         cy=int(round(bh * .45)), T=c['T'], R=c['R']))
    js = ('/* Erzeugt von tools/helden.py aus raw_assets/heroes_sheet_24.png – nicht von Hand ändern. */\n'
          '/* w,h = Bildgröße aller Sprites, ax,ay = Fußpunkt (Mitte unten), je Held: bh = Körperhöhe ohne hochgehaltene Waffe,\n'
          '   neck = Anteil der Bildhöhe ab dem Hals (Rüstungs-Schimmer), cy = Körpermitte über dem Fußpunkt (Pixel). */\n'
          'const HSD=Object.freeze(' + json.dumps(dict(w=SW, h=SH, ax=AX, ay=AY, n=len(meta),
                                                         list=[dict(f=m['f'], row=m['row'], col=m['col'], bh=m['bh'], neck=m['neck'], cy=m['cy']) for m in meta]),
                                                    separators=(',', ':')) + ');\n')
    open(os.path.join(out, 'heldsprites.js'), 'w').write(js)
    for m in meta:
        print(m['f'], 'Zeile', m['row'], 'Spalte', m['col'], 'Körper', m['bh'], 'Kontur', m['T'], '+', m['R'])
    print('Format', SW, 'x', SH, 'Fußpunkt', AX, AY)


if __name__ == '__main__':
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2], '--masken' in sys.argv[3:])
