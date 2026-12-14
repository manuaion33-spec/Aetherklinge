# Asset-Prüfung (Issue #17): erster Lauf

Werkzeug `tools/asset-check.py`, Test `tests/assets.js`, Pipeline-Schritt „Asset-Prüfung“ in `.github/workflows/build-apk.yml`, Regeln in `CLAUDE.md` §35.
Stand: `origin/main` (Release v1.0.131) plus dieser Patch. Geprüft: 620 Bilder, 24 Heldenbilder, 16 Auren-Atlanten, 158 Turm-Bosse, 3 Sprite-Boss-Atlanten, 47 Quelltexte.

## Ergebnis des ersten Laufs
- **Neue Fehler: 0.** Das Spiel-Bündel `www/` ist sauber: keine toten Verweise, Maße stimmen mit den Registern, keine schwarzen Kästen, keine fehlende Transparenz, alle Bilder unter 600 KB, `www/img` unter 10 MB.
- **Altlasten (bekannt, in `tools/asset-baseline.json`): 167** {'dup': 93, 'name': 73, 'typo': 1}
- **Warnungen: 1** {'freigabe': 1}: assets/sprites/weapons/Hedgys_Swordtember_2026_File.png
- **Hinweise: 145** {'krone': 7, 'opak': 24, 'ungenutzt': 91, 'quellgroesse': 23}

## Die Funde im Einzelnen
1. **Doppelte Dateien (93):** 92 Gegner-Sprites liegen in `assets/sprites/enemies/` und `assets/turm-bosse/` byte-identisch vor. Dazu `assets/portraits/heroes/1797123595497.png` = `raw_assets/heroes_sheet_24.png` (neuer Fund, in Issue #1 nicht genannt).
2. **Dateinamen (73):** 64 Gegner-Sprites mit Leerzeichen und Großbuchstaben, 8 Hintergründe mit führendem Unterstrich (`_<uuid>.png`), `Hedgys_Swordtember_2026_File.png`.
3. **Tippfehler (1):** `Furnance Golem.png` (richtig: Furnace).
4. **Ungeklärt (Warnung):** `assets/sprites/weapons/Hedgys_Swordtember_2026_File.png`. Kein Eintrag in `assets/FREIGABEN.json`. In `www/` liegt sie nicht, sonst wäre es ein Fehler.
5. **Hinweise:** 24 unsprechende Namen (Zeitstempel, UUID), 91 Rohdateien ohne Einbindung (65 Gegner, 15 Effekte, 8 Hintergründe, 2 Porträts, 1 Waffe), 23 Quelldateien über 1 MB, 7 Namen mit „crown“ (Aura `thunder_crown`, Gegner `slime-king-giant-crowned`; nur Hinweis, die Regel gilt für Helden).

## Aufräumen
Die Altlasten werden mit der Doppelablage (Issue #1, Patch A) abgebaut: Einträge aus `tools/asset-baseline.json` entfernen, sobald sie behoben sind. Die Prüfung meldet erledigte Einträge selbst.
