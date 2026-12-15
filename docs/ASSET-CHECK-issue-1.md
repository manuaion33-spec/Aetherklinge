# Asset- und Pipeline-Check zu Issue #1 (nur Analyse)

Stand: `main` bei `a416d1a`. Grundlage ist `python3 tools/asset-check.py --voll`. Es wurde nichts am Spiel, an den Assets oder an der Baseline verändert.

## Kurzfazit
- **Neue Fehler: 0. Warnungen: 0.** Bekannte Altlasten: 166 (93 Duplikate, 72 Namen, 1 Tippfehler). Hinweise: 129.
- Alle neuen Bilder sind angebunden und im Spiel-Bündel; der Workflow „APK bauen“ führt die Prüfung vor dem Bauen aus (`.github/workflows/build-apk.yml`, Schritt „Asset-Prüfung“).
- Es gibt **keine Funktionsfehler**. Offen ist Aufräumen: doppelte Ablage der Gegnerbilder, unsaubere Dateinamen, ungenutzte Rohdateien.

## 1. Inventar und Ordnerstruktur
Geprüft wurden 632 Bilder, 36 Heldenbilder im Register, 16 Auren-Atlanten, 158 Turm-Bosse, 3 Sprite-Boss-Atlanten und 61 Quelltexte (js/html/css).

| Ordner | Dateien | Größe | Inhalt |
|---|---|---|---|
| `assets/sprites/enemies` | 158 | 2,7 MB | Gegner-Sprites (Quelle) |
| `assets/turm-bosse` | 161 | 5,8 MB | Turm-Bosse (Quelle, 158 Bilder plus Hilfsdateien) |
| `assets/backgrounds/battle` | 9 | 5,5 MB | Kampf-Hintergründe |
| `assets/auren` | 47 | 54 MB | Auren-Quellbilder (Layer „behind“, „front“, „glow“) |
| `assets/effects` | 18 | 0,75 MB | Einschlag-, Blitz- und Skill-Effekte |
| `assets/portraits/heroes` | 3 | 4,0 MB | Heldenporträts |
| `raw_assets` | 1 | 2,2 MB | Heldenbogen (24 Helden) |
| `www/img` (im Spiel) | 243 | 11 MB | fertig umgewandelte WebP-Bilder |

Quellordner `assets/` insgesamt 72 MB; ins Spiel gelangt nur `www/img` (11 MB).

Auffälligkeiten:
- **Duplikate (93):** 91 Gegnerbilder liegen byte-gleich in `assets/sprites/enemies` und `assets/turm-bosse`. Dazu kommt `assets/portraits/heroes/1797123595497.png` = `raw_assets/heroes_sheet_24.png`.
- **Namen (72):** 41 Gegnerbilder mit Leerzeichen und Großbuchstaben (zum Beispiel `Ancient Grove Keeper.png`), 8 UUID-Namen unter `assets/backgrounds/battle` (`_017ff5bc-….png`), die übrigen Treffer folgen derselben Regel. Zeitstempel-Namen: `assets/effects/skills/20261213_*.png`.
- **Tippfehler (1):** `Furnance Golem.png` (richtig: „Furnace“).
- **Kronen-Regel:** 7 Dateien mit „crown“ im Namen (`thunder_crown_*`, `tb_slime_king_giant_crowned`). Das ist nur ein Hinweis auf die Regel „keine Krone über dem Kopf“, kein Fehler (es sind Effekt- und Gegnerbilder).
- **Große Quelldateien (23):** zum Beispiel `frost_bloom_glow.png` (2,1 MB), `ember_whirlwind_glow.png` (1,6 MB). Bei weiterem Wachstum Git LFS oder ein Archiv erwägen.

## 2. Anbindung in Code und Daten
- **Eingebunden:** Heldenbilder (Register, 36), Auren-Atlanten (16), Turm-Bosse (158, Register `bosse.json`), Sprite-Bosse (3 Atlanten), Hintergründe (`bg_0` bis `bg_11` in `www/img`), Effekte: Skill-Bilder über `tools/skillimgs.py`, Blitz und Einschlag nicht einzeln nachverfolgt.
- **Nicht eingebunden (75 Hinweise „ungenutzt“):** 65 Gegner-Rohdateien in `assets/sprites/enemies` (ihre Kopien in `assets/turm-bosse` sind die genutzten), 8 Hintergründe in `assets/backgrounds/battle` (die genutzten liegen als `bg_*.webp` im Spiel), 2 Heldenbilder in `assets/portraits/heroes`.
- **Tote Verweise:** keine gemeldet. Das Werkzeug prüft Quelltext, CSS, erzeugte Register und `bosse.json`.
- **Ungeklärte oder fremde Dateien:** keine (Freigaben in `assets/FREIGABEN.json`). `Hedgys_Swordtember_2026_File.png` und die ungenutzten `unit_ills_full_*` sind bereits entfernt (Commits `13f7f6f`, `d013dc8`).

## 3. Rendering, Transparenz und Performance
- Format, Maße gegen die Register, Transparenz, „schwarzer Kasten“ und Ränder zwischen Atlas-Bildern werden geprüft; **keine Meldung als Fehler oder Warnung**.
- 24 Bilder stehen unter dem Hinweis „opak“. Die Meldung betrifft den unsprechenden Namen (8 Hintergründe mit UUID, 16 Skill-Bilder mit Zeitstempel). Ob diese Bilder wirklich vollflächig und ohne Transparenz gedacht sind, habe ich nicht einzeln geprüft.
- Frame-Loop und Cache: `tests/frame-loop.js` und die Regeln aus CLAUDE.md §35 bis §37 (begrenzter LRU-Cache, keine Allokation im Bild) gelten für alle neuen Bilder; die Prüfung läuft in `tests/schnell.sh`.
- Nearest-Neighbour (`2x`, `3x`, `4x`) und die Ebenen „behind“ und „front“ werden über die bestehenden Auren-Werkzeuge gezeichnet. Das ist nur über Tests und Headless-Browser belegt, **nicht auf einem echten Handy geprüft**.

## 4. Build-Check
- Der Workflow „APK bauen“ installiert `pillow` und `numpy`, ruft `python3 tools/asset-check.py` auf und bricht bei **neuen Fehlern** ab. Altlasten stehen in `tools/asset-baseline.json` und bremsen den Bau nicht.
- Stolpersteine: Der Schritt `npx cap sync android` übernimmt den Web-Ordner `www` (davon `www/img`, 11 MB). Dass `assets/` (72 MB) nicht in die APK gelangt, habe ich aus dieser Struktur geschlossen, aber nicht an der gebauten APK nachgemessen. Dateinamen mit Leerzeichen sind für das Bauen unkritisch, erschweren aber Skripte und Verweise.

## 5. Priorisierte Reihenfolge der nächsten Patches
1. **Sofort funktionsfähig:** nichts blockiert. Kein Patch ist nötig, damit das Spiel baut.
2. **Duplikate aufräumen (93):** eine Ablage wählen, entweder die Kopien in `assets/sprites/enemies` entfernen oder den Quellordner umstellen. Danach `tools/asset-baseline.json` neu schreiben (`--baseline-schreiben`). Größter Gewinn für die Wartung.
3. **Dateinamen vereinheitlichen (72 und 1 Tippfehler):** kleinschreiben, Bindestriche, „Furnance“ zu „furnace“, UUID- und Zeitstempel-Namen nach Inhalt benennen. Zusammen mit Punkt 2, weil dieselben Dateien betroffen sind.
4. **Ungenutzte Rohdateien (75):** entweder archivieren oder aus `assets/` entfernen, sobald die Kopien in `assets/turm-bosse` die einzige Quelle sind.
5. **Große Quelldateien (23):** erst bei weiterem Wachstum Git LFS oder ein Archiv einführen.
6. **Echter Handy-Test** der Auren, Effekte und Hintergründe (Ladezeit, Speicher, Transparenz). Das ist die einzige Lücke, die keine Prüfung im Repository schließt.

Aufräum-Patches (2 bis 4) ändern Dateien und Verweise, deshalb jeweils eigener Branch und danach der volle Testlauf (`tests/schnell.sh`) sowie die Asset-Prüfung.

## Nachtrag: Bereinigung der Punkte 2 und 3 (Branch `chore/assets-aufraeumen-2-3`)
- **Duplikate (93 auf 0):** 92 Gegnerbilder entfernt aus `assets/sprites/enemies` (die Kopien in `assets/turm-bosse` sind die Quelle von `tools/turm-bosse.py` und `bosse.json`), dazu `assets/portraits/heroes/1797123595497.png` (identisch mit `raw_assets/heroes_sheet_24.png`, die `tools/helden.py` und `tests/helden-sprites.js` lesen).
- **Dateinamen (72 auf 0):** 64 Gegnerbilder in `assets/sprites/enemies` kleingeschrieben mit Bindestrichen (`Furnance Golem.png` wird zu `furnace-golem.png`), 8 Kampf-Hintergründe nach Inhalt benannt (`wald-runenplatz-rund`, `wald-runenweg`, `wald-runenhuegel`, `wald-runenteiche`, `gruft-truhenhalle-fackeln`, `gruft-saeulenhalle-thron`, `gruft-kuppelhalle`, `kerker-lichtschacht`), 15 Skill-Quellbilder von Zeitstempel auf den Spielnamen umbenannt (`kosm_strahl.png` und so weiter), `tools/skillimgs.py` angepasst. Der erzeugte Atlas `skillfx.webp` und `skillimgs.js` sind byte-gleich wie vorher.
- **Baseline:** `tools/asset-baseline.json` neu geschrieben, 0 Einträge. Spiel-Bündel `www/` unverändert.
- **Stand danach:** neue Fehler 0, Altlasten 0, Warnungen 0, Hinweise 102 (Krone-Regel 6, große Quelldateien 22, ungenutzte Rohdateien 74).

