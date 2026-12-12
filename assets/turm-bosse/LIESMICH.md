# Turm-Bosse aus Bildern

Jedes Bild in diesem Ordner wird zu einem Boss im Endlosen Turm (Patch 0.16).

## Neue Bosse hinzufügen (z. B. 100 weitere)
1. PNG- oder WebP-Dateien hier ablegen. Der Dateiname bestimmt Element und Kampfart, z. B. `fire-demon.png`, `ice-spider-queen.png`.
   - Element-Wörter: shadow/dark/undead/cursed → Schatten, fire/flame/lava → Glut, storm/electric/thunder → Sturm,
     poison/toxic/plague → Seuche, water/sea/tide → Flut, ice/frost/snow/crystal → Frost, earth/stone/rock → Erde,
     light/holy/sun/golden → Licht, nature/forest/green → Hain, time/clock → Zeit, aether/arcane/cosmic/star → Äther.
   - Kampfart aus dem Tierwort (orc, golem, dragon, spider, slime, wraith, harpy, skeleton, imp, cultist …).
   - king/queen/lord/boss/alpha/elder/giant/mother → königlich (größer, etwas stärker).
   - Schwarzer oder weißer Hintergrund wird automatisch transparent gemacht.
2. Wenn etwas nicht passt, in `bosse.json` einen Eintrag ergänzen:
   `"datei-ohne-endung": {"el": "zeit", "arch": "geist", "face": 1}`.
   `face: 1` = das Bild schaut nach rechts (wird gespiegelt), `"aktiv": false` = nicht einbinden.
3. Werkzeug laufen lassen: `python3 tools/turm-bosse.py assets/turm-bosse www`
   (braucht Python 3 mit Pillow, numpy und scipy). Es schreibt `www/img/tb/*.webp` und `www/tbosses.js`
   und meldet, wie viele Bosse je Element es gibt.
4. Prüfen: `node tests/turm-bosse.js www` (ohne Browser) und mit laufendem Server auf `www`:
   `node tests/turm-bosse.js www 8080`.

Kampfarten: koloss, drache, flieger, schlange, bestie, kobold, zauberer, spinne, skelett, geist, schleim.
Am Kampfcode muss nichts geändert werden.
