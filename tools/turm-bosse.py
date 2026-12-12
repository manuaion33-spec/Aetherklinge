#!/usr/bin/env python3
"""Turm-Bosse aus Pixel-Bildern (Patch 0.16).

Liest alle Bilder aus einem Quellordner (Standard: assets/turm-bosse/), macht den Hintergrund
transparent, schneidet zu, speichert sie als verlustfreies WebP und schreibt die Registry
tbosses.js (const TBM). Element, Kampfart (Archetyp) und Größe kommen aus dem Dateinamen,
Abweichungen aus assets/turm-bosse/bosse.json. Kein Spielcode wird geändert.

Aufruf:  python3 tools/turm-bosse.py <quellordner> <www-ordner>
         python3 tools/turm-bosse.py assets/turm-bosse www
Ergebnis: <www>/img/tb/<schlüssel>.webp und <www>/tbosses.js

Gleiche Eingabe ergibt immer dieselbe Ausgabe (sortiert, keine Zeitstempel).
"""
import json, os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage

MAXS = 256          # größte Bildseite nach dem Verkleinern
PAD = 2             # Rand um die Figur nach dem Zuschneiden
A_MIN = 12          # schwächere Pixel zählen als leer
BG_TOL = 46         # Abstand zur Hintergrundfarbe (Schwarz/Weiß), der noch als Hintergrund gilt

# Element aus Wörtern im Dateinamen (erstes Treffer-Wort zählt)
EL_WORDS = [
    ('schatten', 'shadow dark void undead cursed black night'),
    ('glut', 'fire flame lava magma inferno ember red'),
    ('sturm', 'storm electric thunder lightning spark'),
    ('seuche', 'poison toxic plague venom rot'),
    ('flut', 'water sea aqua tide ocean blue'),
    ('frost', 'ice frost snow crystal glacier'),
    ('erde', 'earth stone rock mud'),
    ('licht', 'light holy sun golden radiant'),
    ('hain', 'nature forest wood green leaf'),
    ('zeit', 'time clock chrono hour'),
    ('aether', 'aether arcane cosmic star astral'),
]
EL_OF = {w: el for el, ws in EL_WORDS for w in ws.split()}
ELS = [el for el, _ in EL_WORDS]

# Kampfart: (Muster im Namen, Name, Archetyp, Element ohne Element-Wort, königlich)
KINDS = [
    ('lich-king', 'Lichkönig', 'zauberer', 'schatten', 1), ('skeleton-king', 'Skelettkönig', 'skelett', 'schatten', 1),
    ('skeleton-mage', 'Skelettmagier', 'zauberer', 'schatten', 0), ('skeleton', 'Skelett', 'skelett', 'schatten', 0),
    ('goblin-king', 'Goblinkönig', 'kobold', 'erde', 1), ('goblin-shaman', 'Goblin-Schamane', 'zauberer', 'hain', 0),
    ('goblin', 'Goblin', 'kobold', 'hain', 0),
    ('slime-king', 'Schleimkönig', 'schleim', 'seuche', 1), ('slime-mother', 'Schleimmutter', 'schleim', 'seuche', 1),
    ('slime', 'Schleim', 'schleim', 'flut', 0),
    ('spider-queen', 'Spinnenkönigin', 'spinne', 'seuche', 1), ('broodmother', 'Brutmutter', 'spinne', 'seuche', 1),
    ('spider', 'Spinne', 'spinne', 'seuche', 0), ('scorpion', 'Skorpion', 'spinne', 'zeit', 0),
    ('crab', 'Krabbe', 'spinne', 'flut', 0), ('beetle', 'Panzerkäfer', 'spinne', 'erde', 0),
    ('eye-tyrant', 'Augentyrann', 'geist', 'aether', 1), ('eyeball', 'Schwebeauge', 'geist', 'aether', 0),
    ('will-o-wisp', 'Irrflamme', 'geist', 'glut', 0), ('wisp', 'Irrlicht', 'geist', 'licht', 0),
    ('banshee', 'Klagegeist', 'geist', 'schatten', 0), ('wraith', 'Phantom', 'geist', 'schatten', 0),
    ('ghost', 'Gespenst', 'geist', 'schatten', 0),
    ('death-reaper', 'Sensenmann', 'zauberer', 'zeit', 1), ('necromancer', 'Nekromant', 'zauberer', 'schatten', 1),
    ('cultist', 'Kultist', 'zauberer', 'schatten', 0), ('mushroom', 'Pilzwesen', 'zauberer', 'hain', 0),
    ('plant-creature', 'Rankenbestie', 'zauberer', 'hain', 0), ('treant', 'Baumhirte', 'koloss', 'hain', 1),
    ('octopus', 'Krake', 'zauberer', 'aether', 0), ('kraken', 'Tiefenkraken', 'zauberer', 'aether', 1),
    ('fallen-angel', 'Gefallener Engel', 'flieger', 'schatten', 1), ('gargoyle-elder', 'Gargylenältester', 'flieger', 'schatten', 1),
    ('gargoyle', 'Gargyl', 'flieger', 'schatten', 0), ('harpy', 'Harpyie', 'flieger', 'schatten', 0),
    ('werebat', 'Werfledermaus', 'flieger', 'schatten', 0), ('bat', 'Fledermaus', 'flieger', 'schatten', 0),
    ('cockatrice', 'Kokatrix', 'flieger', 'glut', 0), ('wyvern', 'Wyvern', 'flieger', 'aether', 0),
    ('gryphon', 'Greif', 'flieger', 'licht', 0),
    ('dragon', 'Drache', 'drache', 'glut', 1), ('hydra', 'Hydra', 'drache', 'flut', 1),
    ('basilisk', 'Basilisk', 'schlange', 'schatten', 0), ('salamander', 'Salamander', 'schlange', 'glut', 0),
    ('sandworm', 'Sandwurm', 'schlange', 'zeit', 0), ('snake', 'Schlange', 'schlange', 'hain', 0),
    ('hellhound', 'Höllenhund', 'bestie', 'glut', 0), ('werewolf', 'Werwolf', 'bestie', 'schatten', 1),
    ('wolf-pack', 'Rudelführer', 'bestie', 'schatten', 1), ('wolf', 'Wolf', 'bestie', 'schatten', 0),
    ('rat', 'Riesenratte', 'bestie', 'schatten', 0), ('unicorn', 'Einhorn', 'bestie', 'licht', 0),
    ('minotaur', 'Minotaurus', 'koloss', 'erde', 1),
    ('imp', 'Wicht', 'kobold', 'glut', 0), ('kobold', 'Kobold', 'kobold', 'hain', 0),
    ('mimic', 'Mimik', 'kobold', 'schatten', 0), ('murloc', 'Fischkrieger', 'kobold', 'flut', 0),
    ('fishman', 'Fischmensch', 'kobold', 'flut', 0), ('mummy', 'Mumie', 'skelett', 'zeit', 0),
    ('orc-warchief', 'Ork-Kriegsherr', 'koloss', 'erde', 1), ('orc', 'Ork', 'koloss', 'erde', 0),
    ('demon-lord', 'Dämonenfürst', 'koloss', 'glut', 1), ('demon', 'Dämon', 'koloss', 'schatten', 0),
    ('troll', 'Troll', 'koloss', 'erde', 0), ('zombie', 'Zombie', 'koloss', 'seuche', 0),
    ('yeti', 'Yeti', 'koloss', 'frost', 1), ('cyclops', 'Zyklop', 'koloss', 'erde', 1),
    ('abomination', 'Fleischkoloss', 'koloss', 'seuche', 1), ('junk-golem', 'Schrottgolem', 'koloss', 'zeit', 0),
    ('robot', 'Wachautomat', 'koloss', 'aether', 0), ('golem', 'Golem', 'koloss', 'erde', 0),
    ('elemental', 'Elementar', 'koloss', 'erde', 0),
    ('', 'Ungeheuer', 'koloss', 'schatten', 0),
]
ROYAL_WORDS = set('king queen lord boss alpha elder ancient giant mother broodmother tyrant warchief'.split())
ARCHS = sorted({k[2] for k in KINDS})


def slug(name):
    return 'tb_' + re.sub(r'[^a-z0-9]+', '_', name.lower()).strip('_')


def classify(name):
    """Element, Archetyp, Name, königlich aus dem Dateinamen (ohne Endung)."""
    low = name.lower()
    words = re.split(r'[^a-z]+', low)
    el = next((EL_OF[w] for w in words if w in EL_OF), None)
    for pat, noun, arch, el0, royal in KINDS:
        if pat in low:
            break
    royal = 1 if royal or any(w in ROYAL_WORDS for w in words) else 0
    return {'el': el or el0, 'arch': arch, 'noun': noun, 'royal': royal}


def clear_background(im):
    """Deckenden schwarzen oder weißen Hintergrund vom Rand her transparent machen.
    Nur wenn der Rand wirklich deckend ist; halbtransparente Konturen der Figur bleiben."""
    A = np.array(im)
    rgb, al = A[..., :3].astype(np.int16), A[..., 3]
    edge = np.concatenate([A[0], A[-1], A[:, 0], A[:, -1]])
    op = edge[edge[:, 3] > A_MIN]
    if not len(op):
        return im, 0
    dark = int((op[:, :3].max(1) < BG_TOL).sum())
    light = int((op[:, :3].min(1) > 255 - BG_TOL).sum())
    bg = (rgb.max(2) < BG_TOL) if dark >= light else (rgb.min(2) > 255 - BG_TOL)
    # Hintergrund = leere oder hintergrundfarbige Pixel, die mit dem Rand verbunden sind
    cand = (al <= A_MIN) | bg
    lab, _ = ndimage.label(cand)
    ids = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    ids = ids[ids > 0]
    kill = np.isin(lab, ids) & (al > 0)
    n = int(kill.sum())
    A[kill] = 0
    return Image.fromarray(A, 'RGBA'), n


def process(path):
    im = Image.open(path).convert('RGBA')
    im, cleared = clear_background(im)
    A = np.array(im)
    A[A[..., 3] <= A_MIN] = 0                      # schwache Streupixel weg
    im = Image.fromarray(A, 'RGBA')
    box = im.getchannel('A').getbbox()
    if not box:
        raise ValueError('leeres Bild')
    x0, y0, x1, y1 = box
    im = im.crop((max(0, x0 - PAD), max(0, y0 - PAD), min(im.width, x1 + PAD), min(im.height, y1 + PAD)))
    if max(im.size) > MAXS:
        k = MAXS / max(im.size)
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    w, h = im.size
    m = np.array(im)[..., 3] > 128
    rows = np.where(m.any(1))[0]
    ay = int(rows[-1]) + 1 if len(rows) else h
    # Fußpunkt: Schwerpunkt des unteren Fünftels der Figur (beide Füße, nicht nur der tiefste)
    top = int(rows[0]) if len(rows) else 0
    y0b = max(top, ay - max(4, (ay - top) // 5))
    ys, xs = np.nonzero(m[y0b:ay])
    ax = int(round(xs.mean())) if len(xs) else w // 2
    return im, {'fw': w, 'fh': h, 'ax': ax, 'ay': ay, 'cleared': cleared}


def main(src, out):
    over = {}
    jp = os.path.join(src, 'bosse.json')
    if os.path.exists(jp):
        with open(jp, encoding='utf-8') as f:
            over = {k: v for k, v in json.load(f).items() if not k.startswith('_')}
    files = sorted(f for f in os.listdir(src) if f.lower().endswith(('.png', '.webp')))
    os.makedirs(os.path.join(out, 'img', 'tb'), exist_ok=True)
    keep = set()
    lst, off, bad = [], [], []
    for fn in files:
        name = os.path.splitext(fn)[0]
        o = over.get(name, {})
        if o.get('aktiv') is False:
            off.append((name, o.get('warum', '')))
            continue
        c = classify(name)
        for k in ('el', 'arch', 'noun', 'royal'):
            if k in o:
                c[k] = o[k]
        if c['el'] not in ELS or c['arch'] not in ARCHS:
            bad.append((name, 'unbekanntes Element oder Archetyp'))
            continue
        try:
            im, m = process(os.path.join(src, fn))
        except Exception as e:
            bad.append((name, str(e)))
            continue
        key = slug(name)
        keep.add(key + '.webp')
        im.save(os.path.join(out, 'img', 'tb', key + '.webp'), 'WEBP', lossless=True, quality=80, method=4)
        e = {'k': key, 'f': name, 'el': c['el'], 'arch': c['arch'], 'noun': c['noun'], 'royal': c['royal'],
             'face': 1 if o.get('face') else 0, 'fw': m['fw'], 'fh': m['fh'], 'ax': m['ax'], 'ay': m['ay']}
        lst.append(e)
    # alte Bilder entfernen, die keine Quelle mehr haben
    for fn in os.listdir(os.path.join(out, 'img', 'tb')):
        if fn not in keep:
            os.remove(os.path.join(out, 'img', 'tb', fn))
    js = ('/* Turm-Bosse aus Bildern: von tools/turm-bosse.py erzeugt, nicht von Hand ändern.\n'
          '   Quelle: assets/turm-bosse/*.png (+ bosse.json). Felder: k Schlüssel, f Datei, el Element, arch Kampfart,\n'
          '   noun Name, royal königlich (größer, stärker), face 1 = schaut nach rechts, fw/fh Bildgröße, ax/ay Fußpunkt. */\n'
          'const TBM=Object.freeze({dir:\'img/tb/\',list:Object.freeze([\n'
          + ',\n'.join('  ' + json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in lst)
          + '\n].map(Object.freeze))});\n')
    with open(os.path.join(out, 'tbosses.js'), 'w', encoding='utf-8') as f:
        f.write(js)
    by = {}
    for e in lst:
        by[e['el']] = by.get(e['el'], 0) + 1
    print(f'{len(lst)} Bosse eingebunden, {len(off)} abgeschaltet, {len(bad)} Fehler')
    print('Je Element: ' + ', '.join(f'{el} {by.get(el, 0)}' for el in ELS))
    for n, w in off:
        print(f'  abgeschaltet: {n} ({w})')
    for n, w in bad:
        print(f'  FEHLER: {n}: {w}')
    return 0 if not bad else 1


if __name__ == '__main__':
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1], sys.argv[2]))
