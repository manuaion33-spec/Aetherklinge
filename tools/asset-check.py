#!/usr/bin/env python3
"""Automatische Asset-Prüfung (Issue #17).

Prüft das Repository, ohne etwas zu verändern:
  1. Doppelte Dateien (byte-identisch) über alle Ordner,
  2. Dateinamen (Kleinschreibung, keine Leerzeichen, bekannte Tippfehler, unsprechende Namen),
  3. tote und verwaiste Verweise (Quelltext, CSS, erzeugte Register, bosse.json),
  4. fremde/ungeklärte Dateien (Freigaben in assets/FREIGABEN.json), die nie ins Spiel (www/) gelangen dürfen,
  5. Bildformat, Maße gegen die Register, Transparenz, schwarzer Kasten, Ränder zwischen Atlas-Bildern,
  6. Größen-Grenzen für das Spiel-Bündel (www/img).

Aufruf (aus dem Repository-Wurzelordner):
  python3 tools/asset-check.py                 Prüfung, Bericht, Ausgang 1 bei neuen Fehlern
  python3 tools/asset-check.py --voll          alle Funde einzeln auflisten
  python3 tools/asset-check.py --strikt        Altlasten und Warnungen zählen als Fehler
  python3 tools/asset-check.py --json          Ergebnis maschinenlesbar
  python3 tools/asset-check.py --baseline-schreiben   bekannte Altlasten festschreiben (tools/asset-baseline.json)
  python3 tools/asset-check.py --selbsttest    prüft die Prüfung selbst an kleinen Beispiel-Ordnern
  python3 tools/asset-check.py --root ORDNER   anderen Wurzelordner prüfen (für Tests)

Stufen der Funde:
  fehler   bricht die Prüfung, außer der Fund steht in tools/asset-baseline.json (Altlast, wird weiter gemeldet)
  warnung  sichtbar, bricht nur mit --strikt (z. B. ungeklärte Quelldatei außerhalb des Spiels)
  hinweis  Information, wird nur gezählt (mit --voll einzeln)
Keine Netzwerkzugriffe, keine Änderungen an Dateien außer mit --baseline-schreiben.
Braucht python3 mit Pillow und numpy (wie tools/turm-bosse.py).
"""
import argparse, fnmatch, hashlib, json, os, re, shutil, sys, tempfile

try:
    from PIL import Image
    import numpy as np
except ImportError:  # klare Meldung statt Traceback
    sys.stderr.write('asset-check: Pillow und numpy werden gebraucht (pip install pillow numpy)\n')
    sys.exit(2)

# ---------------------------------------------------------------- Konfiguration (eine Stelle, keine Zahlen im Code)
CFG = {
    'src_dirs': ('assets', 'raw_assets'),          # Quellordner (nicht im Spiel)
    'www': 'www',                                  # Spiel-Bündel (kommt in die APK)
    'img': 'www/img',
    'img_ext': ('.png', '.webp', '.jpg', '.jpeg', '.gif', '.bmp'),
    'name_re': r'^[a-z0-9][a-z0-9_.-]*$',          # erlaubt: Kleinbuchstaben, Ziffern, _ . -
    'typos': {'furnance': 'furnace', 'recieve': 'receive', 'goblim': 'goblin', 'skelton': 'skeleton',
              'gargoyal': 'gargoyle', 'dragan': 'dragon', 'wizzard': 'wizard', 'armour': 'armor'},
    'opaque_name': (r'^_?[0-9a-f]{8}(-[0-9a-f]{4}){0,3}', r'^\d{8}_\d{6}', r'^\d{9,}'),   # UUID, Zeitstempel, Zahlenfolge
    'legacy_png': ('bg_*.png',),                   # Altbestand, der PNG bleiben darf (h_* ist seit Patch 4.20 WebP)
    'bg_size': (128, 128),                         # Maße der Hintergründe www/img/bg_*.png
    'sprite_dirs': ('hero', 'tb', 'au'),           # Unterordner von www/img mit freigestellten Sprites
    'sprite_prefix': ('boss_', 'vil_'),            # Einzeldateien in www/img mit freigestellten Sprites
    'min_clear': 0.01,                             # Anteil durchsichtiger Pixel, den ein Sprite mindestens hat
    'min_filled': 0.005,                           # Anteil sichtbarer Pixel, den ein Sprite mindestens hat
    'alpha_edge': 20,                              # ab diesem Alpha zählt ein Pixel als „Inhalt“
    'dark': 24,                                    # unter diesem Rot/Grün/Blau gilt Schwarz
    'dark_corner_share': 0.6,                      # Anteil dunkler deckender Pixel im Rand → „schwarzer Kasten“
    'cell_edge_max': 0.30,                         # größter Anteil Inhalt auf dem Rand eines Atlas-Bildes
    'max_file_kb': 600,                            # größte Einzeldatei in www/img
    'max_total_kb': 10240,                         # Gesamtgröße von www/img
    'max_src_kb': 1024,                            # Quelldatei größer → Hinweis
    'foreign': ('*swordtember*', '*hedgy*'),       # Namensmuster fremder Referenz-Dateien
    'foreign_dirs': ('assets/sprites/weapons',),   # Ordner, in denen alles eine Freigabe braucht
    'approvals': 'assets/FREIGABEN.json',
    'baseline': 'tools/asset-baseline.json',
    'crown': r'crown|krone',                       # CLAUDE.md: strikt keine Krone über dem Kopf
    'audio': 'www/audio',                          # Audio-Slots (CLAUDE.md §105): bgm/ und sfx/
    'audio_ext': ('.ogg', '.opus', '.oga', '.m4a', '.aac', '.mp3', '.wav', '.webm'),
    'audio_keep': ('.gitkeep',),                   # Platzhalter für leere Slot-Ordner
    'max_audio_kb': {'bgm': 3072, 'sfx': 256},     # größte Datei je Ordner (Musik als Stream, Effekte werden dekodiert)
    'max_audio_total_kb': 16384,                   # Gesamtgröße von www/audio
}
ORDER = {'fehler': 0, 'warnung': 1, 'hinweis': 2}


class Ctx:
    def __init__(self, root):
        self.root = os.path.abspath(root)
        self.finds = []
        self.stats = {}

    def p(self, *a):
        return os.path.join(self.root, *a)

    def rel(self, path):
        return os.path.relpath(path, self.root).replace(os.sep, '/')

    def add(self, regel, stufe, ident, text, pfade=()):
        self.finds.append({'regel': regel, 'stufe': stufe, 'id': regel + ':' + ident, 'text': text, 'pfade': list(pfade)})


def walk(base):
    out = []
    for r, ds, fs in os.walk(base):
        ds[:] = [d for d in ds if d not in ('.git', 'node_modules')]
        for f in fs:
            out.append(os.path.join(r, f))
    return sorted(out)


def is_img(path):
    return path.lower().endswith(CFG['img_ext'])


def sha1(path):
    h = hashlib.sha1()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def read(path):
    try:
        with open(path, encoding='utf8', errors='replace') as f:
            return f.read()
    except OSError:
        return ''


def img_files(c):
    """Alle Bilder in Quellordnern und www/img (relative Pfade)."""
    out = []
    for d in CFG['src_dirs'] + (CFG['img'],):
        if os.path.isdir(c.p(d)):
            out += [c.rel(f) for f in walk(c.p(d)) if is_img(f)]
    return sorted(set(out))


# ---------------------------------------------------------------- 1. Doppelte Dateien
def check_duplicates(c, files):
    groups = {}
    for f in files:
        groups.setdefault(sha1(c.p(f)), []).append(f)
    for h, fs in groups.items():
        if len(fs) > 1:
            fs = sorted(fs)
            c.add('dup', 'fehler', '|'.join(fs),
                  'Byte-identische Datei liegt %d-mal vor: %s. Eine Ablage behalten, die andere löschen oder umstellen.' % (len(fs), ', '.join(fs)), fs)


# ---------------------------------------------------------------- 2. Dateinamen
def check_names(c, files):
    nre = re.compile(CFG['name_re'])
    for f in files:
        base = os.path.basename(f)
        stem = os.path.splitext(base)[0]
        if not nre.match(base):
            sug = re.sub(r'[^a-z0-9_.-]+', '-', base.lower()).strip('-')
            c.add('name', 'fehler', f, 'Dateiname „%s“ hat Leerzeichen, Großbuchstaben oder Sonderzeichen. Vorschlag: %s' % (base, sug), [f])
        low = stem.lower()
        for bad, good in CFG['typos'].items():
            if bad in low:
                c.add('typo', 'fehler', f, 'Möglicher Tippfehler „%s“ (richtig: „%s“) in %s' % (bad, good, f), [f])
        if any(re.match(p, low) for p in CFG['opaque_name']):
            c.add('opak', 'hinweis', f, 'Unsprechender Name (Kennung/Zeitstempel): %s. Besser nach Inhalt benennen.' % f, [f])
        if re.search(CFG['crown'], low):
            c.add('krone', 'hinweis', f, 'Name enthält „Krone/Crown“: %s. Regel: strikt keine Krone über dem Kopf.' % f, [f])


# ---------------------------------------------------------------- 3. Verweise
RE_LIT = re.compile(r"""img/[A-Za-z0-9_./-]+\.(?:png|webp|jpe?g|gif|svg)""")
RE_DYN = re.compile(r"""img/([A-Za-z0-9_./-]*)['"]\s*\+[^+;]{0,40}\+\s*['"]([A-Za-z0-9_.-]*\.(?:png|webp))['"]""")
RE_DIR = re.compile(r"""['"](img/[A-Za-z0-9_/-]+/)['"]""")
RE_URL = re.compile(r"""url\(\s*['"]?(?!data:|#|https?:)([^)'"\s]+)""")


def www_sources(c):
    base = c.p(CFG['www'])
    if not os.path.isdir(base):
        return []
    return [f for f in walk(base) if f.endswith(('.js', '.html', '.css'))]


def registries(c):
    """Liest die erzeugten Register: Helden, Auren, Turm-Bosse. Gibt Listen von Beschreibungen zurück."""
    www = c.p(CFG['www'])
    reg = {'hero': None, 'au': [], 'tb': [], 'sboss': []}
    t = read(os.path.join(www, 'heldsprites.js'))
    m = re.search(r'"w":(\d+),"h":(\d+)', t)
    if m:
        reg['hero'] = {'size': (int(m.group(1)), int(m.group(2))), 'files': re.findall(r'"f":"(img/hero/[^"]+)"', t)}
    t = read(os.path.join(www, 'aurasheets.js'))
    for m in re.finditer(r'"f":"(img/au/[^"]+)","fw":(\d+),"fh":(\d+),"cols":(\d+),"n":(\d+)', t):
        reg['au'].append({'f': m.group(1), 'fw': int(m.group(2)), 'fh': int(m.group(3)), 'cols': int(m.group(4)), 'n': int(m.group(5))})
    t = read(os.path.join(www, 'tbosses.js'))
    d = re.search(r"dir:'([^']+)'", t)
    for m in re.finditer(r'"k":"([^"]+)","f":"([^"]+)".*?"fw":(\d+),"fh":(\d+)', t):
        reg['tb'].append({'k': m.group(1), 'f': m.group(2), 'fw': int(m.group(3)), 'fh': int(m.group(4)), 'dir': d.group(1) if d else 'img/tb/'})
    t = read(os.path.join(www, 'sboss.js'))
    for m in re.finditer(r"src:'(img/[^']+\.webp)',fw:(\d+),fh:(\d+)(?:,cols:(\d+))?", t):
        reg['sboss'].append({'f': m.group(1), 'fw': int(m.group(2)), 'fh': int(m.group(3)), 'cols': int(m.group(4) or 0)})
    return reg


def check_refs(c, reg):
    www = c.p(CFG['www'])
    used = set()                                   # relative Pfade zu www, die irgendwo gebraucht werden
    for src in www_sources(c):
        text = read(src)
        name = c.rel(src)
        for lit in set(RE_LIT.findall(text)):
            used.add(lit)
            if not os.path.isfile(os.path.join(www, lit)):
                c.add('ref', 'fehler', name + '>' + lit, 'Totes Bild: %s verweist auf %s, die Datei fehlt.' % (name, lit), [name])
        for pre, suf in set(RE_DYN.findall(text)):
            hits = [f for f in os.listdir(os.path.join(www, 'img')) if f.startswith(pre.split('/')[-1]) and f.endswith(suf)] if os.path.isdir(os.path.join(www, 'img')) else []
            if not hits:
                c.add('ref', 'fehler', name + '>' + pre + '*' + suf, 'Totes Bildmuster: %s baut „img/%s…%s“ zusammen, aber keine Datei passt.' % (name, pre, suf), [name])
            for h in hits:
                used.add('img/' + os.path.dirname(pre) + ('/' if os.path.dirname(pre) else '') + h)
        for d in set(RE_DIR.findall(text)):
            if not os.path.isdir(os.path.join(www, d)):
                c.add('ref', 'fehler', name + '>' + d, 'Toter Ordner: %s verweist auf %s, der Ordner fehlt.' % (name, d), [name])
        if name.endswith('.css'):
            for u in set(RE_URL.findall(text)):
                if not os.path.isfile(os.path.join(os.path.dirname(src), u)):
                    c.add('ref', 'fehler', name + '>' + u, 'Tote Datei in CSS: %s verweist auf %s.' % (name, u), [name])
    # Register
    if reg['hero']:
        for f in reg['hero']['files']:
            used.add(f)
            if not os.path.isfile(os.path.join(www, f)):
                c.add('ref', 'fehler', 'heldsprites>' + f, 'Heldenregister (heldsprites.js) verweist auf %s, die Datei fehlt.' % f, [f])
    for a in reg['au']:
        used.add(a['f'])
        if not os.path.isfile(os.path.join(www, a['f'])):
            c.add('ref', 'fehler', 'aurasheets>' + a['f'], 'Aurenregister (aurasheets.js) verweist auf %s, die Datei fehlt.' % a['f'], [a['f']])
    for b in reg['tb']:
        rel = b['dir'] + b['k'] + '.webp'
        used.add(rel)
        if not os.path.isfile(os.path.join(www, rel)):
            c.add('ref', 'fehler', 'tbosses>' + rel, 'Turm-Boss-Register (tbosses.js) verweist auf %s, die Datei fehlt.' % rel, [rel])
        if not os.path.isfile(c.p('assets', 'turm-bosse', b['f'] + '.png')):
            c.add('ref', 'fehler', 'tbosses-quelle>' + b['f'], 'Turm-Boss „%s“ hat keine Quelldatei assets/turm-bosse/%s.png.' % (b['k'], b['f']), [b['f']])
    for s in reg['sboss']:
        used.add(s['f'])
    # bosse.json: Schlüssel müssen auf Quelldateien zeigen
    bj = c.p('assets', 'turm-bosse', 'bosse.json')
    if os.path.isfile(bj):
        try:
            data = json.load(open(bj, encoding='utf8'))
        except ValueError as e:
            c.add('ref', 'fehler', 'bosse.json', 'assets/turm-bosse/bosse.json ist kein gültiges JSON: %s' % e, ['assets/turm-bosse/bosse.json'])
            data = {}
        for k in data:
            if k.startswith('_'):
                continue
            if not os.path.isfile(c.p('assets', 'turm-bosse', k + '.png')):
                c.add('ref', 'fehler', 'bosse.json>' + k, 'bosse.json beschreibt „%s“, aber assets/turm-bosse/%s.png fehlt.' % (k, k), ['assets/turm-bosse/bosse.json'])
    # verwaiste Bilder im Spiel-Bündel
    img = c.p(CFG['img'])
    if os.path.isdir(img):
        for f in walk(img):
            rel = c.rel(f)[len(CFG['www']) + 1:]
            if is_img(f) and rel not in used:
                c.add('verwaist', 'hinweis', rel, 'Bild wird nirgends verwendet: %s (nur Platz in der APK).' % rel, [CFG['www'] + '/' + rel])
    return used


def check_unwired_sources(c):
    """Quellbilder, die weder im Quelltext noch in Werkzeugen oder Tests vorkommen: nur zählen."""
    texts = ''
    for d in ('www', 'tools', 'tests'):
        if os.path.isdir(c.p(d)):
            for f in walk(c.p(d)):
                if f.endswith(('.js', '.py', '.sh', '.json', '.html', '.css')) and c.rel(f) not in (CFG['baseline'], 'tools/asset-check.py'):
                    texts += read(f)
    for d in ('sprites', 'effects', 'backgrounds', 'portraits'):
        base = c.p('assets', d)
        if not os.path.isdir(base):
            continue
        for f in walk(base):
            if is_img(f) and os.path.basename(f) not in texts and os.path.splitext(os.path.basename(f))[0] not in texts:
                c.add('ungenutzt', 'hinweis', c.rel(f), 'Rohdatei ohne Verweis in Quelltext oder Werkzeugen: %s' % c.rel(f), [c.rel(f)])


# ---------------------------------------------------------------- 4. Fremde / ungeklärte Dateien
def load_approvals(c):
    p = c.p(CFG['approvals'])
    if not os.path.isfile(p):
        return {}
    try:
        return json.load(open(p, encoding='utf8')).get('files', {})
    except ValueError as e:
        c.add('freigabe', 'fehler', 'json', '%s ist kein gültiges JSON: %s' % (CFG['approvals'], e), [CFG['approvals']])
        return {}


def approved(entry):
    return isinstance(entry, dict) and all(str(entry.get(k, '')).strip() for k in ('lizenz', 'quelle', 'freigabe'))


def check_foreign(c):
    ap = load_approvals(c)
    foreign = []
    for d in CFG['src_dirs'] + (CFG['www'],):
        if not os.path.isdir(c.p(d)):
            continue
        for f in walk(c.p(d)):
            rel = c.rel(f)
            base = os.path.basename(f).lower()
            if base == '.gitkeep' or not is_img(f):
                continue
            if any(fnmatch.fnmatch(base, pat) for pat in CFG['foreign']) or any(rel.startswith(fd + '/') for fd in CFG['foreign_dirs']):
                foreign.append(rel)
    unclear = []
    for rel in foreign:
        if approved(ap.get(rel)):
            continue
        unclear.append(rel)
        if rel.startswith(CFG['www'] + '/'):
            c.add('freigabe', 'fehler', rel, 'Fremde/ungeklärte Datei im Spiel-Bündel (APK): %s. Entfernen oder in %s freigeben.' % (rel, CFG['approvals']), [rel])
        else:
            c.add('freigabe', 'warnung', rel, 'Ungeklärte Herkunft/Lizenz: %s. Nicht ins Spiel übernehmen, bis in %s Lizenz, Quelle und Freigabe stehen (oder die Datei entfernen).' % (rel, CFG['approvals']), [rel])
    for rel in ap:
        if not os.path.isfile(c.p(rel)):
            c.add('freigabe', 'fehler', 'tot>' + rel, 'Freigabe in %s zeigt auf eine fehlende Datei: %s' % (CFG['approvals'], rel), [rel])
    # Inhalt: ungeklärte Quelldatei darf auch unter anderem Namen nicht im Spiel liegen
    if unclear and os.path.isdir(c.p(CFG['img'])):
        want = {sha1(c.p(r)): r for r in unclear if os.path.isfile(c.p(r))}
        for f in walk(c.p(CFG['img'])):
            if is_img(f) and sha1(f) in want:
                c.add('freigabe', 'fehler', 'inhalt>' + c.rel(f), 'Im Spiel-Bündel liegt der Inhalt einer ungeklärten Datei (%s): %s' % (want[sha1(f)], c.rel(f)), [c.rel(f)])


# ---------------------------------------------------------------- 5. Bilder: Format, Maße, Transparenz, Ränder
def load_rgba(path):
    with Image.open(path) as im:
        return im.size, im.mode, np.array(im.convert('RGBA'))


def is_sprite(rel):
    r = rel[len(CFG['www']) + 1:]                  # img/...
    sub = r.split('/')
    if len(sub) > 2 and sub[1] in CFG['sprite_dirs']:
        return True
    return len(sub) == 2 and sub[1].startswith(CFG['sprite_prefix'])


def cell_edge(arr, fw, fh, cols, n):
    """Größter Anteil sichtbarer Pixel auf dem äußeren Rand eines Einzelbildes im Atlas (0 = sauber)."""
    worst = 0.0
    a = arr[..., 3] > CFG['alpha_edge']
    for i in range(n):
        x0, y0 = (i % cols) * fw, (i // cols) * fh
        cell = a[y0:y0 + fh, x0:x0 + fw]
        if cell.shape != (fh, fw):
            continue
        for ring in (cell[0, :], cell[-1, :], cell[:, 0], cell[:, -1]):
            worst = max(worst, float(ring.mean()))
    return worst


def check_images(c, reg):
    www = CFG['www']
    base = c.p(CFG['img'])
    if not os.path.isdir(base):
        return
    total = 0
    metas = {}
    for f in walk(base):
        rel = c.rel(f)
        ext = os.path.splitext(f)[1].lower()
        size_kb = os.path.getsize(f) / 1024.0
        total += size_kb
        if not is_img(f):
            continue
        short = rel[len(www) + 1:]
        if ext != '.webp' and not any(fnmatch.fnmatch(os.path.basename(f), p) for p in CFG['legacy_png']):
            c.add('format', 'fehler', rel, 'Spiel-Bild %s ist %s. Im Spiel-Bündel nur WebP (PNG nur für Altbestand bg_*).' % (rel, ext[1:].upper()), [rel])
        if size_kb > CFG['max_file_kb']:
            c.add('groesse', 'fehler', rel, 'Datei %s ist %.0f KB, erlaubt sind %d KB je Bild (CLAUDE.md §3, Speicher).' % (rel, size_kb, CFG['max_file_kb']), [rel])
        try:
            size, mode, arr = load_rgba(f)
        except Exception as e:  # defektes Bild
            c.add('defekt', 'fehler', rel, 'Bild lässt sich nicht lesen: %s (%s)' % (rel, e), [rel])
            continue
        metas[short] = (size, mode)
        if fnmatch.fnmatch(os.path.basename(f), 'bg_*.png') and size != CFG['bg_size']:
            c.add('masse', 'fehler', rel, 'Hintergrund %s ist %dx%d, erwartet %dx%d.' % (rel, size[0], size[1], CFG['bg_size'][0], CFG['bg_size'][1]), [rel])
        if is_sprite(rel):
            al = arr[..., 3]
            clear = float((al < 8).mean())
            fill = float((al > CFG['alpha_edge']).mean())
            if mode not in ('RGBA', 'LA', 'PA') and 'transparency' not in Image.open(f).info:
                c.add('alpha', 'fehler', rel, 'Sprite %s hat keinen Alpha-Kanal (deckender Hintergrund).' % rel, [rel])
            elif clear < CFG['min_clear']:
                c.add('alpha', 'fehler', rel, 'Sprite %s ist fast nicht durchsichtig (%.1f %% transparent): Hintergrund nicht freigestellt?' % (rel, clear * 100), [rel])
            if fill < CFG['min_filled']:
                c.add('alpha', 'fehler', rel, 'Sprite %s ist (fast) leer (%.2f %% sichtbar).' % (rel, fill * 100), [rel])
            ring = np.concatenate([arr[0, :, :], arr[-1, :, :], arr[:, 0, :], arr[:, -1, :]])
            dark = ((ring[:, :3].max(axis=1) < CFG['dark']) & (ring[:, 3] > 230)).mean()
            if dark > CFG['dark_corner_share']:
                c.add('kasten', 'fehler', rel, 'Sprite %s hat einen schwarzen Rand/Kasten (%.0f %% des Randes deckend schwarz).' % (rel, dark * 100), [rel])
    if total > CFG['max_total_kb']:
        c.add('groesse', 'fehler', 'gesamt', 'www/img ist %.1f MB groß, erlaubt sind %.1f MB (APK-Größe, Speicher).' % (total / 1024, CFG['max_total_kb'] / 1024.0), [CFG['img']])

    # Maße gegen Register
    if reg['hero']:
        for f in reg['hero']['files']:
            m = metas.get(f)
            if m and m[0] != reg['hero']['size']:
                c.add('masse', 'fehler', f, 'Heldenbild %s ist %dx%d, heldsprites.js verlangt %dx%d.' % (f, m[0][0], m[0][1], reg['hero']['size'][0], reg['hero']['size'][1]), [f])
    for a in reg['au']:
        m = metas.get(a['f'])
        rows = -(-a['n'] // a['cols'])
        want = (a['cols'] * a['fw'], rows * a['fh'])
        if m and m[0] != want:
            c.add('masse', 'fehler', a['f'], 'Auren-Atlas %s ist %dx%d, aurasheets.js verlangt %dx%d (%d Bilder, %d Spalten).' % (a['f'], m[0][0], m[0][1], want[0], want[1], a['n'], a['cols']), [a['f']])
        elif m:
            arr = load_rgba(c.p(CFG['www'], a['f']))[2]
            w = cell_edge(arr, a['fw'], a['fh'], a['cols'], a['n'])
            if w > CFG['cell_edge_max']:
                c.add('rand', 'fehler', a['f'], 'Auren-Atlas %s: Inhalt reicht bis %.0f %% auf den Rand eines Einzelbildes (erlaubt %.0f %%): Nachbarbilder bluten ineinander.' % (a['f'], w * 100, CFG['cell_edge_max'] * 100), [a['f']])
    for b in reg['tb']:
        rel = b['dir'] + b['k'] + '.webp'
        m = metas.get(rel)
        if m and m[0] != (b['fw'], b['fh']):
            c.add('masse', 'fehler', rel, 'Turm-Boss %s ist %dx%d, tbosses.js verlangt %dx%d.' % (rel, m[0][0], m[0][1], b['fw'], b['fh']), [rel])
    for s in reg['sboss']:
        m = metas.get(s['f'])
        if m and (m[0][0] % s['fw'] or m[0][1] % s['fh']):
            c.add('masse', 'fehler', s['f'], 'Sprite-Boss-Atlas %s (%dx%d) ist nicht in %dx%d-Bilder teilbar.' % (s['f'], m[0][0], m[0][1], s['fw'], s['fh']), [s['f']])
        elif m and s['cols']:
            arr = load_rgba(c.p(CFG['www'], s['f']))[2]
            n = (m[0][0] // s['fw']) * (m[0][1] // s['fh'])
            w = cell_edge(arr, s['fw'], s['fh'], m[0][0] // s['fw'], n)
            if w > CFG['cell_edge_max']:
                c.add('rand', 'fehler', s['f'], 'Sprite-Boss-Atlas %s: Inhalt reicht bis %.0f %% auf den Bildrand (erlaubt %.0f %%).' % (s['f'], w * 100, CFG['cell_edge_max'] * 100), [s['f']])

    # Quelldateien: Größe
    for d in CFG['src_dirs']:
        if os.path.isdir(c.p(d)):
            for f in walk(c.p(d)):
                if is_img(f) and os.path.getsize(f) / 1024.0 > CFG['max_src_kb']:
                    c.add('quellgroesse', 'hinweis', c.rel(f), 'Große Quelldatei: %s (%.1f MB). Bei weiterem Wachstum Git LFS oder Archiv erwägen.' % (c.rel(f), os.path.getsize(f) / 1048576.0), [c.rel(f)])


# ---------------------------------------------------------------- Ablauf
# ---------------------------------------------------------------- 7. Audio-Slots (CLAUDE.md §105)
RE_AUD = re.compile(r"""['"](audio/[A-Za-z0-9_./-]+\.(?:ogg|opus|oga|m4a|aac|mp3|wav|webm))['"]""")


def check_audio(c):
    www = c.p(CFG['www'])
    used = set()
    for src in www_sources(c):
        text = read(src)
        name = c.rel(src)
        if src.endswith(('.js', '.css')):
            # Beispiele in Kommentaren (z. B. S(...,'audio/sfx/hit.ogg')) sind keine Verweise
            text = re.sub(r'/\*.*?\*/', '', text, flags=re.S)
            text = re.sub(r'(^|[\s;{}(,])//[^\n]*', r'\1', text)
        for lit in set(RE_AUD.findall(text)):
            used.add(lit)
            if not os.path.isfile(os.path.join(www, lit)):
                c.add('ref', 'fehler', name + '>' + lit, 'Totes Audio: %s verweist auf %s, die Datei fehlt (Slot leeren oder Datei ablegen).' % (name, lit), [name])
    base = c.p(CFG['audio'])
    n = tot = 0
    if os.path.isdir(base):
        files = [c.rel(f) for f in walk(base)]
        for rel in files:
            b = os.path.basename(rel)
            if b in CFG['audio_keep']:
                continue
            if not rel.lower().endswith(CFG['audio_ext']):
                c.add('format', 'fehler', rel, 'Keine Audiodatei im Audio-Ordner: %s (erlaubt: %s).' % (rel, ', '.join(CFG['audio_ext'])), [rel])
                continue
            n += 1
            check_names(c, [rel])
            kb = os.path.getsize(c.p(rel)) / 1024
            tot += kb
            part = 'sfx' if '/sfx/' in rel else 'bgm'
            if kb > CFG['max_audio_kb'][part]:
                c.add('groesse', 'fehler', rel, 'Audiodatei %s hat %.0f KB, erlaubt sind %d KB (%s).' % (rel, kb, CFG['max_audio_kb'][part], part), [rel])
            if rel[len(CFG['www']) + 1:] not in used:
                c.add('audio-frei', 'hinweis', rel, 'Audiodatei %s ist in keinem Slot eingetragen (audioslots.js).' % rel, [rel])
        if tot > CFG['max_audio_total_kb']:
            c.add('groesse', 'fehler', 'audio-gesamt', 'www/audio belegt %.0f KB, erlaubt sind %d KB.' % (tot, CFG['max_audio_total_kb']), [CFG['audio']])
    c.stats['Audiodateien'] = n


def run(root):
    c = Ctx(root)
    files = img_files(c)
    check_duplicates(c, files)
    check_names(c, [f for f in files if f.startswith(CFG['src_dirs']) or f.startswith(CFG['img'] + '/')])
    reg = registries(c)
    c.stats = {'Bilder': len(files), 'Heldenbilder im Register': len(reg['hero']['files']) if reg['hero'] else 0,
               'Auren-Atlanten': len(reg['au']), 'Turm-Bosse': len(reg['tb']), 'Sprite-Boss-Atlanten': len(reg['sboss']),
               'Quelltexte (js/html/css)': len(www_sources(c))}
    check_refs(c, reg)
    check_unwired_sources(c)
    check_foreign(c)
    check_images(c, reg)
    check_audio(c)
    return c


def load_baseline(c):
    p = c.p(CFG['baseline'])
    if not os.path.isfile(p):
        return set()
    try:
        return set(json.load(open(p, encoding='utf8')).get('ids', []))
    except ValueError:
        return set()


def classify(c, strikt):
    base = set() if strikt else load_baseline(c)
    for f in c.finds:
        f['altlast'] = f['stufe'] == 'fehler' and f['id'] in base
    for sid in sorted(base - {f['id'] for f in c.finds}):   # Altlast ist erledigt: Eintrag kann aus der Baseline
        c.finds.append({'regel': 'baseline', 'stufe': 'hinweis', 'id': 'baseline:' + sid, 'altlast': False, 'pfade': [],
                        'text': 'Altlast erledigt, Eintrag aus %s entfernen: %s' % (CFG['baseline'], sid)})
    neu = [f for f in c.finds if f['stufe'] == 'fehler' and not f['altlast']]
    alt = [f for f in c.finds if f['altlast']]
    warn = [f for f in c.finds if f['stufe'] == 'warnung']
    hint = [f for f in c.finds if f['stufe'] == 'hinweis']
    failed = bool(neu) or (strikt and bool(warn))
    return neu, alt, warn, hint, failed


def by_rule(items):
    out = {}
    for f in items:
        out[f['regel']] = out.get(f['regel'], 0) + 1
    return out


def report(c, neu, alt, warn, hint, voll, failed):
    out = []
    out.append('Asset-Prüfung (%s)' % c.root)
    out.append('  geprüft: ' + ', '.join('%s %d' % (k, v) for k, v in c.stats.items()))
    out.append('  neue Fehler: %d | Altlasten (bekannt): %d | Warnungen: %d | Hinweise: %d' % (len(neu), len(alt), len(warn), len(hint)))

    def block(title, items, limit):
        if not items:
            return
        out.append('')
        out.append(title)
        for f in items[:limit]:
            out.append('  [%s] %s' % (f['regel'], f['text']))
        if len(items) > limit:
            out.append('  … und %d weitere (mit --voll alle)' % (len(items) - limit))

    lim = 10 ** 9 if voll else 12
    block('FEHLER (neu, brechen die Prüfung):', neu, lim)
    block('WARNUNGEN (Herkunft/Lizenz ungeklärt):', warn, lim)
    if alt:
        out.append('')
        out.append('ALTLASTEN (bekannt, in %s; werden weiter gemeldet):' % CFG['baseline'])
        for k, v in sorted(by_rule(alt).items()):
            out.append('  %-10s %d' % (k, v))
        if voll:
            for f in alt:
                out.append('  [%s] %s' % (f['regel'], f['text']))
    if hint:
        out.append('')
        out.append('HINWEISE:')
        for k, v in sorted(by_rule(hint).items()):
            out.append('  %-14s %d' % (k, v))
        if voll:
            for f in hint:
                out.append('  [%s] %s' % (f['regel'], f['text']))
    out.append('')
    out.append('ERGEBNIS: ' + ('FEHLGESCHLAGEN' if failed else 'bestanden'))
    return '\n'.join(out)


# ---------------------------------------------------------------- Selbsttest an Beispiel-Ordnern
def selbsttest():
    n = bad = 0

    def ok(cond, msg):
        nonlocal n, bad
        n += 1
        if not cond:
            bad += 1
            print('FEHLER:', msg)

    tmp = tempfile.mkdtemp(prefix='asset-selbsttest-')
    try:
        def mk(rel, size=(40, 40), kind='sprite', data=None):
            p = os.path.join(tmp, rel)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            if data is not None:
                open(p, 'wb').write(data)
                return
            a = np.zeros((size[1], size[0], 4), np.uint8)
            if kind == 'sprite':
                a[10:30, 10:30] = (200, 40, 40, 255)
            elif kind == 'box':
                a[:] = (0, 0, 0, 255)
            elif kind == 'solid':
                a[:] = (90, 120, 160, 255)
            elif kind == 'full':
                a[:, :] = (200, 40, 40, 255)
                a[0:2, :] = (0, 0, 0, 0)
            Image.fromarray(a, 'RGBA').save(p, 'WEBP' if rel.endswith('.webp') else 'PNG', lossless=True)

        def go():
            c = run(tmp)
            return c, {f['regel'] for f in c.finds}, c.finds

        # sauberer Zustand
        mk('assets/sprites/enemies/goblin.png')
        mk('www/img/hero/hero_01.webp', (30, 30))
        open(os.path.join(tmp, 'www', 'index.html'), 'w').write('<img src="img/hero/hero_01.webp">')
        c, rules, finds = go()
        ok(not [f for f in finds if f['stufe'] == 'fehler'], 'sauberer Baum ohne Fehler: %s' % [f['text'] for f in finds if f['stufe'] == 'fehler'])

        # doppelte Dateien über Ordner
        shutil.copy(os.path.join(tmp, 'assets/sprites/enemies/goblin.png'), os.path.join(tmp, 'assets/sprites/goblin-kopie.png'))
        c, rules, finds = go()
        ok('dup' in rules, 'byte-identische Datei in zwei Ordnern wird gemeldet')
        os.remove(os.path.join(tmp, 'assets/sprites/goblin-kopie.png'))
        ok('dup' not in go()[1], 'nach Löschen keine Doppelten mehr')

        # Dateinamen
        mk('assets/sprites/enemies/Ancient Keeper.png', kind='solid')
        mk('assets/sprites/enemies/furnance-golem.png', (41, 40), kind='solid')
        mk('assets/effects/skills/20261213_213536.png', (42, 40), kind='solid')
        c, rules, finds = go()
        ok(any(f['regel'] == 'name' and 'Ancient Keeper' in f['text'] for f in finds), 'Leerzeichen/Großbuchstaben im Namen werden gemeldet')
        ok(any(f['regel'] == 'typo' and 'furnace' in f['text'] for f in finds), 'Tippfehler „furnance“ wird gemeldet')
        ok(any(f['regel'] == 'opak' and f['stufe'] == 'hinweis' for f in finds), 'Zeitstempel-Name ist ein Hinweis, kein Fehler')
        for f in ('Ancient Keeper.png', 'furnance-golem.png'):
            os.remove(os.path.join(tmp, 'assets/sprites/enemies', f))
        os.remove(os.path.join(tmp, 'assets/effects/skills/20261213_213536.png'))

        # tote Verweise (Quelltext, dynamisch, CSS, Ordner, Register)
        open(os.path.join(tmp, 'www', 'game.js'), 'w').write("a='img/gibt-es-nicht.webp';b='img/bg_'+i+'.png';c='img/tb/'")
        open(os.path.join(tmp, 'www', 'style.css'), 'w').write("@font-face{src:url(fonts/fehlt.woff2)}")
        c, rules, finds = go()
        txt = ' '.join(f['text'] for f in finds if f['regel'] == 'ref')
        ok('gibt-es-nicht.webp' in txt, 'totes Bild im Quelltext wird gemeldet')
        ok('bg_' in txt, 'totes Bildmuster (img/bg_*+i) wird gemeldet')
        ok('img/tb/' in txt, 'toter Ordner wird gemeldet')
        ok('fehlt.woff2' in txt, 'tote Datei in CSS wird gemeldet')
        os.remove(os.path.join(tmp, 'www', 'game.js'))
        os.remove(os.path.join(tmp, 'www', 'style.css'))

        # Audio-Slots: tote Verweise, fremde Dateien, Größen (CLAUDE.md §105)
        for d in ('bgm', 'sfx'):
            os.makedirs(os.path.join(tmp, 'www', 'audio', d), exist_ok=True)
            open(os.path.join(tmp, 'www', 'audio', d, '.gitkeep'), 'w').close()
        ok(not [f for f in go()[2] if f['stufe'] == 'fehler'], 'leere Audio-Slots (.gitkeep) ohne Fehler')
        open(os.path.join(tmp, 'www', 'audioslots.js'), 'w').write("menu:{src:['audio/bgm/menu.ogg']},hit:{src:'audio/sfx/hit.ogg'}")
        txt = ' '.join(f['text'] for f in go()[2] if f['regel'] == 'ref')
        ok('menu.ogg' in txt and 'hit.ogg' in txt, 'toter Audio-Verweis wird gemeldet')
        open(os.path.join(tmp, 'www', 'audioslots.js'), 'w').write("/* Beispiel: 'audio/sfx/bsp.ogg' */\n// 'audio/bgm/bsp2.ogg'\nmenu:{src:['audio/bgm/menu.ogg']},hit:{src:'audio/sfx/hit.ogg'}")
        txt = ' '.join(f['text'] for f in go()[2] if f['regel'] == 'ref')
        ok('menu.ogg' in txt and 'bsp.ogg' not in txt and 'bsp2.ogg' not in txt, 'Beispiele in Kommentaren sind keine Verweise')
        open(os.path.join(tmp, 'www', 'audio', 'bgm', 'menu.ogg'), 'wb').write(b'OggS' + bytes(64))
        open(os.path.join(tmp, 'www', 'audio', 'sfx', 'hit.ogg'), 'wb').write(b'OggS' + bytes(65))
        ok(not [f for f in go()[2] if f['stufe'] == 'fehler'], 'vorhandene Audiodateien: kein Fehler')
        open(os.path.join(tmp, 'www', 'audio', 'sfx', 'notiz.txt'), 'w').write('x')
        open(os.path.join(tmp, 'www', 'audio', 'sfx', 'gross.wav'), 'wb').write(bytes(300 * 1024))
        finds = go()[2]
        ok(any(f['regel'] == 'format' and 'notiz.txt' in f['text'] for f in finds), 'fremde Datei im Audio-Ordner wird gemeldet')
        ok(any(f['regel'] == 'groesse' and 'gross.wav' in f['text'] for f in finds), 'zu große Effekt-Datei wird gemeldet')
        ok(any(f['regel'] == 'audio-frei' and f['stufe'] == 'hinweis' for f in finds), 'nicht eingetragene Audiodatei ist ein Hinweis')
        for f in ('sfx/notiz.txt', 'sfx/gross.wav', 'bgm/menu.ogg', 'sfx/hit.ogg'):
            os.remove(os.path.join(tmp, 'www', 'audio', f))
        os.remove(os.path.join(tmp, 'www', 'audioslots.js'))
        open(os.path.join(tmp, 'www', 'heldsprites.js'), 'w').write('const HSD={"w":30,"h":30,"list":[{"f":"img/hero/hero_01.webp"},{"f":"img/hero/hero_02.webp"}]}')
        c, rules, finds = go()
        ok(any('heldsprites' in f['id'] and 'hero_02' in f['id'] for f in finds), 'Heldenregister mit fehlender Datei wird gemeldet')
        mk('www/img/hero/hero_02.webp', (31, 30))
        c, rules, finds = go()
        ok(any(f['regel'] == 'masse' and 'hero_02' in f['text'] for f in finds), 'falsche Maße gegen das Register werden gemeldet')
        open(os.path.join(tmp, 'www', 'heldsprites.js'), 'w').write('const HSD={"w":30,"h":30,"list":[{"f":"img/hero/hero_01.webp"}]}')
        ok(any(f['regel'] == 'verwaist' and 'hero_02' in f['text'] for f in go()[2]), 'ungenutztes Bild wird als verwaist gemeldet')
        os.remove(os.path.join(tmp, 'www/img/hero/hero_02.webp'))
        os.remove(os.path.join(tmp, 'www', 'heldsprites.js'))
        os.makedirs(os.path.join(tmp, 'assets/turm-bosse'), exist_ok=True)
        open(os.path.join(tmp, 'assets/turm-bosse/bosse.json'), 'w').write('{"_hinweis":"x","geist-nr-1":{"el":"licht"}}')
        ok(any('bosse.json' in f['id'] and 'geist-nr-1' in f['id'] for f in go()[2]), 'bosse.json-Eintrag ohne Quelldatei wird gemeldet')
        os.remove(os.path.join(tmp, 'assets/turm-bosse/bosse.json'))

        # Transparenz, schwarzer Kasten, Format, Größe
        mk('www/img/tb/kasten.webp', kind='box')
        mk('www/img/tb/voll.webp', kind='solid')
        mk('www/img/tb/nurpng.png')
        mk('www/img/tb/leer.webp', kind='sprite')
        a = np.zeros((40, 40, 4), np.uint8)
        Image.fromarray(a, 'RGBA').save(os.path.join(tmp, 'www/img/tb/leer.webp'), 'WEBP', lossless=True)
        c, rules, finds = go()
        ok(any(f['regel'] == 'kasten' and 'kasten.webp' in f['text'] for f in finds), 'schwarzer Kasten wird gemeldet')
        ok(any(f['regel'] == 'alpha' and 'voll.webp' in f['text'] for f in finds), 'nicht freigestelltes Sprite wird gemeldet')
        ok(any(f['regel'] == 'alpha' and 'leer.webp' in f['text'] for f in finds), 'leeres Sprite wird gemeldet')
        ok(any(f['regel'] == 'format' and 'nurpng.png' in f['text'] for f in finds), 'PNG statt WebP im Spiel-Bündel wird gemeldet')
        mk('www/img/tb/gut.webp')
        ok(not any('gut.webp' in f['text'] for f in go()[2] if f['stufe'] == 'fehler'), 'sauberes Sprite wird nicht gemeldet')
        for f in ('kasten.webp', 'voll.webp', 'nurpng.png', 'leer.webp', 'gut.webp'):
            os.remove(os.path.join(tmp, 'www/img/tb', f))

        # Rand zwischen Atlas-Bildern
        a = np.zeros((20, 80, 4), np.uint8)
        a[:, :] = (200, 40, 40, 255)
        a[:, 20:21] = 0
        Image.fromarray(a, 'RGBA').save(os.path.join(tmp, 'www/img/au/atlas.webp') if os.makedirs(os.path.join(tmp, 'www/img/au'), exist_ok=True) is None else '', 'WEBP', lossless=True)
        open(os.path.join(tmp, 'www', 'aurasheets.js'), 'w').write('const AUS={a:{"f":"img/au/atlas.webp","fw":20,"fh":20,"cols":4,"n":4,"ax":1,"ay":1,"cx":1,"cy":1,"hh":1}}')
        ok(any(f['regel'] == 'rand' for f in go()[2]), 'Inhalt auf dem Rand der Atlas-Bilder wird gemeldet')
        os.remove(os.path.join(tmp, 'www/img/au/atlas.webp'))
        os.remove(os.path.join(tmp, 'www', 'aurasheets.js'))

        # Größe: Einzeldatei und Gesamt
        old = dict(CFG)
        CFG['max_file_kb'] = 0
        CFG['max_total_kb'] = 0
        mk('www/img/vil_klein.webp')
        c, rules, finds = go()
        ok(any(f['regel'] == 'groesse' and f['id'] == 'groesse:gesamt' for f in finds), 'Gesamtgrenze von www/img wird gemeldet')
        ok(any(f['regel'] == 'groesse' and 'vil_klein' in f['text'] for f in finds), 'Einzeldatei-Grenze wird gemeldet')
        CFG.update(old)
        os.remove(os.path.join(tmp, 'www/img/vil_klein.webp'))

        # fremde/ungeklärte Dateien
        mk('assets/sprites/weapons/Hedgys_Swordtember_2026_File.png', (46, 40))
        c, rules, finds = go()
        fr = [f for f in finds if f['regel'] == 'freigabe']
        ok(len(fr) == 1 and fr[0]['stufe'] == 'warnung', 'ungeklärte Quelldatei ist eine Warnung')
        neu_, alt_, warn_, hint_, _ = classify(c, False)
        ok(not [f for f in neu_ if f['regel'] == 'freigabe'] and warn_, 'Warnung zählt nicht als neuer Fehler')
        ok(classify(c, True)[4], 'mit --strikt bricht die Warnung')
        shutil.copy(os.path.join(tmp, 'assets/sprites/weapons/Hedgys_Swordtember_2026_File.png'), os.path.join(tmp, 'www/img/waffe.webp'))
        c, rules, finds = go()
        ok(any(f['regel'] == 'freigabe' and f['stufe'] == 'fehler' and 'Inhalt' in f['text'] for f in finds), 'derselbe Inhalt im Spiel-Bündel ist ein Fehler')
        os.remove(os.path.join(tmp, 'www/img/waffe.webp'))
        mk('www/img/swordtember-waffe.webp')
        ok(any(f['regel'] == 'freigabe' and f['stufe'] == 'fehler' and 'Spiel-Bündel' in f['text'] for f in go()[2]), 'fremder Name im Spiel-Bündel ist ein Fehler')
        os.remove(os.path.join(tmp, 'www/img/swordtember-waffe.webp'))
        json.dump({'files': {'assets/sprites/weapons/Hedgys_Swordtember_2026_File.png': {'lizenz': 'CC0', 'quelle': 'Beispiel', 'freigabe': '2026-12-14'}}},
                  open(os.path.join(tmp, 'assets/FREIGABEN.json'), 'w'))
        ok(not [f for f in go()[2] if f['regel'] == 'freigabe'], 'mit vollständiger Freigabe keine Meldung')
        json.dump({'files': {'assets/sprites/weapons/Hedgys_Swordtember_2026_File.png': {'lizenz': 'CC0'}}}, open(os.path.join(tmp, 'assets/FREIGABEN.json'), 'w'))
        ok([f for f in go()[2] if f['regel'] == 'freigabe'], 'unvollständige Freigabe (ohne Quelle/Datum) reicht nicht')
        json.dump({'files': {'assets/sprites/weapons/gibt-es-nicht.png': {'lizenz': 'a', 'quelle': 'b', 'freigabe': 'c'}}}, open(os.path.join(tmp, 'assets/FREIGABEN.json'), 'w'))
        ok(any('tot>' in f['id'] for f in go()[2]), 'Freigabe für fehlende Datei wird gemeldet')

        # Altlast: Baseline unterdrückt nur bekannte Fehler
        os.remove(os.path.join(tmp, 'assets/FREIGABEN.json'))
        mk('assets/sprites/enemies/Alt Name.png', (44, 40), kind='solid')
        c = run(tmp)
        os.makedirs(os.path.join(tmp, 'tools'), exist_ok=True)
        json.dump({'ids': [f['id'] for f in c.finds if f['stufe'] == 'fehler']}, open(os.path.join(tmp, CFG['baseline']), 'w'))
        c = run(tmp)
        neu, alt, warn, hint, failed = classify(c, False)
        ok(not neu and alt and not failed, 'bekannte Altlast bricht nicht, wird aber gezählt')
        mk('assets/sprites/enemies/Neu Name.png', (45, 40), kind='solid')
        c = run(tmp)
        neu, alt, warn, hint, failed = classify(c, False)
        ok(neu and failed, 'neuer Verstoß neben der Altlast bricht')
        ok(classify(c, True)[4], '--strikt zählt auch Altlasten')
        ok(len(report(c, neu, alt, warn, hint, False, failed)) > 50, 'Bericht wird erzeugt')
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print('Selbsttest: %d Prüfungen, %d Fehler' % (n, bad))
    return 1 if bad else 0


def main():
    ap = argparse.ArgumentParser(description='Automatische Asset-Prüfung (Issue #17)')
    ap.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    ap.add_argument('--voll', action='store_true')
    ap.add_argument('--strikt', action='store_true')
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--baseline-schreiben', action='store_true')
    ap.add_argument('--selbsttest', action='store_true')
    a = ap.parse_args()
    if a.selbsttest:
        return selbsttest()
    c = run(a.root)
    if a.baseline_schreiben:
        ids = sorted(f['id'] for f in c.finds if f['stufe'] == 'fehler')
        os.makedirs(os.path.dirname(c.p(CFG['baseline'])), exist_ok=True)
        with open(c.p(CFG['baseline']), 'w', encoding='utf8') as fh:
            json.dump({'_hinweis': 'Bekannte Altlasten der Asset-Prüfung (tools/asset-check.py). Nur Fehler, die schon vor der Prüfung da waren. '
                                   'Neue Verstöße stehen hier nicht und brechen die Prüfung. Beim Aufräumen Einträge entfernen.', 'ids': ids},
                      fh, ensure_ascii=False, indent=0)
        print('Altlasten festgeschrieben: %d Einträge in %s' % (len(ids), CFG['baseline']))
        return 0
    neu, alt, warn, hint, failed = classify(c, a.strikt)
    if a.json:
        print(json.dumps({'neu': neu, 'altlast': alt, 'warnung': warn, 'hinweis': hint, 'fehlgeschlagen': failed}, ensure_ascii=False, indent=1))
    else:
        print(report(c, neu, alt, warn, hint, a.voll, failed))
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
