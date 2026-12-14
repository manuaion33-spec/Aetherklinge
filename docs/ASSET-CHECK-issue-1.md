# Asset- & Pipeline-Check (Issue #1)

Stand: `origin/main` (Release v1.0.131), nur Analyse, kein Spielcode geändert.
Alle Zahlen sind gemessen (Bildgrößen, Transparenz, SHA-1, Quelltext-Suche, Testläufe).

## 1. Inventar der neu hochgeladenen Dateien (192 Dateien, nur Ergänzungen)

| Ordner | Dateien | Format / Größe | Befund |
|---|---|---|---|
| `assets/sprites/enemies/` | 157 PNG | 93 × 200×200, 64 × 48×48, alle RGBA, 0 deckend schwarze Ränder | 64 Namen mit Leerzeichen und Großbuchstaben (`Ancient Grove Keeper.png`), 1 Tippfehler (`Furnance Golem`). 92 der 93 großen sind byte-identisch mit `assets/turm-bosse/` (Doppelablage); neu ist nur `crystal-ghost.png`. 67 Bilder aus `turm-bosse` fehlen hier. Keine Duplikate innerhalb des Ordners. |
| `assets/effects/skills/` | 15 PNG | 96×125 bis 361×122, RGBA, 12–67 % transparent, kein schwarzer Rand | Namen sind Zeitstempel (`20261213_213536.png`). Einzelbilder, keine Sheets. Eine Datei (Rauchschweif + blaue Kugel) enthält zwei Effekte in einem Bild. |
| `assets/backgrounds/battle/` | 8 PNG | alle 1024×1024, Palettenmodus `P`, vollständig deckend, 637–777 KB (5,6 MB gesamt) | Namen sind `_<uuid>.png`. Quadratisch, bisherige Hintergründe sind 128×128 RGB (`www/img/bg_0–11.png`). |
| `assets/portraits/heroes/` | 2 PNG | 864×1152 RGBA (2,1 MB), 1484×1926 RGB (1,9 MB) | Referenzbögen, nicht fürs Spiel gedacht. Name `1797123595497.png` ist eine Zeitmarke. |
| `assets/sprites/weapons/` | 1 PNG | 192×160 RGBA, 22 KB | `Hedgys_Swordtember_2026_File.png`: Name deutet auf fremde Herkunft. **Lizenz klären, bevor sie ins Spiel kommt.** |
| leer (nur `.gitkeep`) | `effects/lightning`, `effects/impacts`, `ui/icons`, `sprites/heroes` (+ die belegten Ordner) | – | Platzhalter. |

## 2. Code- und Datenanbindung

- **Nichts davon wird referenziert.** Suche in `www/`, `tools/`, `tests/`, Workflow und Manifesten nach `sprites/enemies`, `effects/skills`, `backgrounds/battle`, `portraits/heroes`, `Swordtember`: 0 Treffer außerhalb von `assets/`. Die neuen Dateien sind reine Rohdaten.
- Bereits angebunden ist nur `assets/turm-bosse/` (`tools/turm-bosse.py` → `www/tbosses.js` + `www/img/tb/*.webp`) und `assets/auren/` (`tools/auren.py`).
- **Das Boss-Werkzeug verkraftet die neuen Sprites:** Probelauf in einem Temp-Ordner mit allen 157 Dateien: 157 Bosse, 0 Fehler, Schlüssel werden bereinigt (`tb_ancient_grove_keeper`). Offen: Element und Kampfart der 64 kleinen Sprites kommen sonst nur aus dem Namen (viele landen bei `schatten`); dafür braucht es Einträge in `bosse.json`.
- **Fallback-Sicherheit:** Fehlt ein Boss-Bild, zeichnet `drawFoe` die Ersatzfigur (§18/§20). Für Hintergründe (`pbImg`) gibt es kein Ersatzbild, ein fehlendes `img/bg_N.png` bleibt leer. Effekte aus `effects/skills` haben noch keinen Ladeweg.

## 3. Rendering, Transparenz, Leistung

- **Transparenz:** Gegner-Sprites und Skill-Effekte sind sauber freigestellt (RGBA, kein deckend schwarzer Rand). Das Boss-Werkzeug muss für sie keine Fläche entfernen. Hintergründe sind absichtlich deckend.
- **Hintergründe sind das Speicherrisiko:** 1024×1024 entpackt sind 4 MB je Bild, 8 Bilder = 32 MB, gegen 64 KB je Bild bisher. `pbImg` hat keinen Cache mit Obergrenze in `guard.js`. Vor dem Einbinden verkleinern (z. B. 512×512) und über einen begrenzten Cache laden (CLAUDE.md §3).
- **Seitenverhältnis:** Die neuen Hintergründe sind quadratisch; die Kampfbühne ist breiter. Bodenlinie und Heldenposition müssen pro Bild gemessen werden, sonst stehen Figuren an der Wand (früheres Problem).
- **Skalierung:** Pixel-Art nur mit ganzzahligen Faktoren und `imageSmoothingEnabled=false` skalieren. 48×48-Sprites neben 200×200-Bossen brauchen eine eigene Größenvorgabe.
- **Skill-Effekte:** Es sind Einzelbilder. Ohne Sheet-Takt wirken sie nur als Standbild, Schweif/Treffer lassen sich per `ANIM.impact`/`later` als Ziehen, Wachsen und Ausblenden animieren. Eine Datei mit zwei Effekten sollte vorher getrennt werden.
- **Android:** Die Dateien in `assets/` gelangen nicht in die APK (Capacitor liest nur `www/`). Das hält die APK klein, heißt aber auch: erst durch ein Werkzeug nach `www/img/` (WebP) werden sie wirksam.

## 4. Build-Check (Workflow „APK bauen“)

- Läuft bei Push auf `main` und `patch/**`; baut `www/` per `npx cap sync android`. `assets/`, `raw_assets/` und `docs/` sind nicht Teil des Bundles.
- Keine Fallstricke für die neuen Rohdateien. Das Repository wächst durch `assets/` um rund 15 MB (Hintergründe 5,5 MB, Porträts 4 MB, Sprites 2,7 MB, Effekte 0,75 MB). Die Referenzbögen und die UUID-Hintergründe sind Kandidaten für Git LFS oder ein eigenes Archiv, falls das Repository weiter wächst.
- Zu beachten: Unbekannte Dateien in `www/img/` würden die APK sofort vergrößern. Deshalb jede Umwandlung nur über ein Werkzeug mit Test.

## 5. Zustand heute und Reihenfolge der nächsten Patches

**Läuft:** Schnelle Test-Suite auf `origin/main`: 0 Fehler. Das Boss-Werkzeug erzeugt dieselbe `tbosses.js` wie im Repo (deterministisch).

**Aufräumen:**
1. Doppelte Ablage auflösen: `assets/sprites/enemies/` als eine Quelle, `assets/turm-bosse/` darauf umstellen (oder umgekehrt). Heute liegen 92 Bilder doppelt.
2. Dateinamen vereinheitlichen (kleingeschrieben, `-` statt Leerzeichen, `Furnance` → `Furnace`), Hintergründe und Effekte sprechend benennen.
3. Lizenz von `Hedgys_Swordtember_2026_File.png` klären.

**Reihenfolge der Patches (Vorschlag):**
1. Patch A (Issue #17): automatische Asset-Prüfung als Test (Größe, Transparenz, Namen, Duplikate, Verweise).
2. Patch B: 64 kleine + 1 neuer Gegner über das Boss-Werkzeug einbinden (`bosse.json` mit Element/Kampfart).
3. Patch C: 8 Kampf-Hintergründe als verkleinerte WebP mit gemessener Bodenlinie und begrenztem Cache.
4. Patch D (Issues #24/#6): die 15 Skill-Effekte mit Ladeweg, Elementzuordnung und Animation über `ANIM`.
5. Patch E: Referenzbögen und leere Ordner bereinigen.
