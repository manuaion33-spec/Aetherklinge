# Musik und Klänge austauschen (CLAUDE.md §105)

Das Spiel bringt zu jedem Slot einen **Platzhalter** mit (Live-Synthese in `www/music.js` und `www/sfx2.js`).
Eigene Dateien ersetzen ihn, ohne dass Spiel- oder Anzeige-Code geändert werden muss. Alle Slots stehen an einer Stelle: `www/audioslots.js` (`AUD`).

## Ordner

| Ordner | Inhalt |
|---|---|
| `www/audio/bgm/` | Hintergrundmusik (wird mit dem Spiel ausgeliefert) |
| `www/audio/sfx/` | kurze Soundeffekte (wird mit dem Spiel ausgeliefert) |
| `assets/audio/` | Quellen, Projektdateien, unkomprimierte Fassungen (wird **nicht** ausgeliefert) |

Dateinamen: Kleinbuchstaben, Ziffern, `_ . -` (z. B. `menu.ogg`, `boss_phase.ogg`). Die Asset-Prüfung (`python3 tools/asset-check.py`) meldet tote Verweise, falsche Formate, zu große Dateien und Dateien, die in keinem Slot stehen.

## Hintergrundmusik (3 Stimmungen)

`AUD.BGM` in `www/audioslots.js`:

```js
menu:  fz({src:fz(['audio/bgm/menu.ogg','audio/bgm/menu.m4a']),vol:.8}),   // Menüs, Tor, Dorf, Karte, Vorbereitung
battle:fz({src:fz(['audio/bgm/battle.ogg']),vol:.85}),                     // normale Kämpfe
boss:  fz({src:fz(['audio/bgm/boss.ogg']),vol:.9}),                        // Bosskämpfe und Boss-Wellen
victory / defeat                                                           // kurze Stücke ohne Schleife
```

- **Auflösung:** zuerst die Szene, dann ihre Stimmung. Wer der Arena eine eigene Musik geben will, ergänzt `arena:fz({src:fz(['audio/bgm/arena.ogg']),vol:.85})`; alle anderen Kampfszenen nutzen weiter `battle`. Die Szenen und ihre Stimmung stehen in `AUD.SCENE`, die Zuordnung der Ansichten in `AUD.VIEW`.
- **Mehrere Formate:** das erste Format, das das Gerät abspielen kann, gewinnt (`canPlayType`). Empfohlen: OGG/Opus (Android-WebView), als zweites M4A/AAC.
- **Schleife:** Musik läuft als Stream in Schleife (`loop`). Für saubere Übergänge die Datei am Schleifenpunkt schneiden (gleicher Pegel am Anfang und Ende, keine Stille).
- **Lautstärke:** `vol` (0..1) gleicht die Datei an die anderen an. Der Spieler regelt Gesamt, Musik und Effekte in den Einstellungen.
- **Größe:** höchstens 3 MB je Musikstück, 16 MB für `www/audio` insgesamt (Grenzen in `tools/asset-check.py`, `CFG`). Musik wird gestreamt, nicht in den Speicher dekodiert.
- Gleiche Datei in mehreren Menü-Szenen läuft beim Wechsel **nahtlos weiter**; eine andere Datei wird übergeblendet.

## Soundeffekte

`AUD.SFX` in `www/audioslots.js`. Jeder Klang hat einen Kanal (`ui`, `hit`, `skill`, `boss`, `fx`), eine ungefähre Dauer, einen Mindestabstand und ggf. ein Absenken der Musik (`duck`). Eigene Datei als fünfter Wert:

```js
hit:S('hit',.12,30,0,'audio/sfx/hit.ogg'),
ult:S('skill',1.6,300,.45,'audio/sfx/ult.ogg'),
```

- Kurze Klänge (höchstens 3 s, `AUD.CFG.sfxMaxSec`). Sie werden beim ersten Freigeben **einmal** geladen und dekodiert; danach spielt die Datei statt der Synthese. Alle dekodierten Klänge zusammen höchstens 4 MB (`AUD.CFG.sfxMaxBytes`, feste Liste mit einem Platz je Slot); was länger ist oder nicht mehr passt, bleibt beim Platzhalter.
- Kanal-Grenzen (gleichzeitig, je Zeitfenster) und das Stimmen-Budget gelten auch für Dateien. Starke Fähigkeiten senken die Musik kurz ab.
- Höchstens 256 KB je Datei.

## Fehler und Rückfall

- Datei fehlt, lädt nicht oder das Format geht nicht: der Slot wird für die Sitzung gesperrt und der Platzhalter spielt sofort weiter. Es entstehen keine Laufzeitfehler.
- Ohne Nutzer-Interaktion spielt nichts (Autoplay-Sperre). Der erste Tipp, Klick oder Tastendruck startet die Musik.
- „Sparsam“ (Grafikstufe) spielt die Platzhalter ohne Hall, Echo, Filter und Begleitschichten und mit weniger Stimmen; Dateien laufen unverändert.

## Prüfen

```sh
python3 tools/asset-check.py
node tests/audio.js www          # ohne Browser
node tests/audio.js www <Port>   # mit Browser (Server auf www)
```
