#!/usr/bin/env python3
"""Skill-Effektbilder (Patch 4.1, Issue #24): 15 PNG-Quellen -> EIN WebP-Atlas + Registry.

Liest assets/effects/skills/<Quelle>.png (Effekt auf transparentem Hintergrund, Reste von schwarzem Hintergrund
an halbdurchsichtigen Rändern), bereinigt dunkle Randpixel, begrenzt die Größe, packt alle Bilder in ein Atlas-Bild
www/img/sk/skillfx.webp und schreibt die Registry www/skillimgs.js (SKI: Atlas-Datei, Maße, Lage je Bild).
Danach wird geprüft, dass an keinem Bildrand ein deckender Kasten übrig ist.

Aufruf:  python3 tools/skillimgs.py assets/effects/skills www
Gleiche Eingabe ergibt immer dieselbe Ausgabe.
"""
import os, sys
import numpy as np
from PIL import Image

# Quelle (ohne .png) -> Name im Spiel. Reihenfolge = Reihenfolge im Atlas.
NAMES = [
    ('20261213_213536', 'kosm_strahl'),        # kosmischer blauer Strahl mit hellem Einschlagspunkt
    ('20261213_213559', 'blitz_schlag'),       # vertikaler Blitz mit Bodenaufwurf
    ('20261213_213615', 'void_wirbel'),        # dunkler Void-/Seelen-Wirbel
    ('20261213_213636', 'klingen_schub'),      # horizontaler roter Strahl-/Klingenschub
    ('20261213_213716', 'ruinen_saeule'),      # dunkle Rauchsäule mit Feuerherd
    ('20261213_213743', 'energie_bogen'),      # gebogener blauer Energiebogen
    ('20261213_213809', 'feuer_wolke'),        # große Feuer-/Explosionswolke
    ('20261213_213836', 'flammen_stoss'),      # diagonaler Flammen-/Gasstoß
    ('20261213_213903', 'energie_kugel'),      # runde blaue Energiekugel
    ('20261213_213932', 'detonation'),         # kompakte Detonation
    ('20261213_213954', 'kuppel_entladung'),   # Kuppel-/Feld-Entladung
    ('20261213_214018', 'feuer_void_strahl'),  # diagonaler Feuer-/Void-Strahl
    ('20261213_214200', 'gift_schaedel'),      # grüner Totenkopf mit Schweif
    ('20261213_214236', 'meteor_schwall'),     # Feuer-/Meteor-Schwall
    ('20261213_214308', 'sternen_licht'),      # dunkelblauer Sternenlicht-Effekt
]
MAXE = 200          # längste Kante im Atlas in Pixeln (größer lohnt sich auf dem Handy nicht)
PAD = 2             # Rand um jedes Bild im Atlas
ATLAS_W = 640       # Breite des Atlas
FRINGE = (0.10, 0.30)   # dunkle, halbdurchsichtige Randpixel: Alpha × Rampe über die Helligkeit
SOLID = 230         # ab dieser Deckkraft bleibt ein Pixel unberührt (schwarzer Kern des Voids ist gewollt)
BOX_MAX = .12       # höchstens so viele Randpixel dürfen deckend und dunkel sein (sonst ist es ein schwarzer Kasten)
QUALITY = 82


def clean(im):
    a = np.asarray(im.convert('RGBA'), dtype=np.float32) / 255.0
    lum = a[..., :3].max(axis=2)
    soft = a[..., 3] < SOLID / 255.0
    ramp = np.clip((lum - FRINGE[0]) / (FRINGE[1] - FRINGE[0]), 0, 1)
    a[..., 3] = np.where(soft, a[..., 3] * ramp, a[..., 3])
    return Image.fromarray((a * 255 + .5).astype(np.uint8), 'RGBA')


def fit(im):
    s = min(1.0, MAXE / max(im.size))
    if s >= 1: return im
    return im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)


def border_box(im):
    """Anteil der Randpixel, die deckend UND dunkel sind (Kasten); Inhalt darf den Rand berühren."""
    a = np.asarray(im)
    ring = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bad = (ring[:, 3] > 200) & (ring[:, :3].max(axis=1) < 30)
    return float(bad.mean())


def main(src, out):
    imgs = []
    for f, name in NAMES:
        p = os.path.join(src, f + '.png')
        if not os.path.exists(p): sys.exit('FEHLT: ' + p)
        im = fit(clean(Image.open(p)))
        b = border_box(im)
        if b > BOX_MAX: sys.exit(f'{name}: {b:.0%} des Rands deckend dunkel, schwarzer Kasten?')
        imgs.append((name, im))
    # Regalpackung: Zeile für Zeile, höchstes Bild bestimmt die Zeilenhöhe
    x = y = rh = 0; place = []
    for name, im in imgs:
        w, h = im.width + PAD * 2, im.height + PAD * 2
        if x + w > ATLAS_W: x, y, rh = 0, y + rh, 0
        place.append((name, x + PAD, y + PAD, im)); x += w; rh = max(rh, h)
    H = y + rh
    atlas = Image.new('RGBA', (ATLAS_W, H), (0, 0, 0, 0))
    for name, px, py, im in place: atlas.paste(im, (px, py))
    os.makedirs(os.path.join(out, 'img', 'sk'), exist_ok=True)
    path = os.path.join(out, 'img', 'sk', 'skillfx.webp')
    atlas.save(path, 'WEBP', quality=QUALITY, alpha_quality=90, method=6)
    items = ',\n'.join(f"  {name}:[{px},{py},{im.width},{im.height}]" for name, px, py, im in place)
    reg = ("/* Erzeugt von tools/skillimgs.py (Patch 4.1): Lage der Skill-Effektbilder im Atlas [x, y, Breite, Höhe]. Nicht von Hand ändern. */\n"
           f"const SKI=Object.freeze({{f:'img/sk/skillfx.webp',w:{ATLAS_W},h:{H},it:Object.freeze({{\n{items}\n}})}});\n")
    open(os.path.join(out, 'skillimgs.js'), 'w').write(reg)
    print(f'{len(imgs)} Bilder, Atlas {ATLAS_W}x{H}, {os.path.getsize(path)//1024} KB')


if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
