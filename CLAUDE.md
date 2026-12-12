# Aetherklingen – Regeln für die Weiterarbeit

Dieses Spiel läuft als Web-Bundle (`www/`) in einer Android-WebView. Alles wird aus Code gezeichnet.
Diese Regeln gelten für jede Änderung. Sie sind aus gemessenen Problemen entstanden (siehe `tests/`).

## 1. Arbeit pro Bild
- Ruhige Ansichten (Start, Dorf, Portal, Team) zeichnen mit 30 fps (`ambStep` in `flow.js`). Neue ruhige Ansichten dort eintragen.
- Listen-Ansichten bauen nur neu, wenn sich Spielstand oder Filter geändert haben (`dirtyWrap` in `flow.js`).
  Wer eine Ansicht von etwas **außerhalb des Spielstands** abhängig macht (Filter, Datum, Bildgröße), muss das als `extra` angeben, sonst zeigt sie Veraltetes.
- Lange Listen mit `fillChunked` einfügen, nie mit einem einzigen `innerHTML` über hunderte Kacheln.
- Porträts nie für alle Kacheln sofort erzeugen: `PXL` als Platzhalter, `data-p`/`data-e` setzen, `lazyPortraits` erzeugt sie, wenn sie sichtbar werden.

## 2. Vorladen statt Ruckeln
- Alles Schwere (Porträts, Hintergründe, Sprites) vor dem Kampf im Leerlauf erzeugen (`warmTeam`, `warmStageArt`), nicht erst im Kampf.
- Hintergründe (`pbImg`) und Illustrationen (`loadArt`) werden erst bei Bedarf geladen.

## 3. Speicher (Android)
- Jeder neue Zwischenspeicher (`Map`/Cache) wird in `guard.js` mit Obergrenze eingetragen.
- Porträts sind WebP-Datenstrings (13 KB statt 88 KB als PNG). Keine großen Datenstrings ohne Grenze halten.

## 4. Spielregeln getrennt von Darstellung
- **Zeichenfunktionen (`draw*`) verändern keinen Spielzustand** (kein Gold, keine Leiste, keine HP, keine Belohnung).
  Spiellogik pro Bild gehört in `stepBattle` bzw. in die Kampf-Funktionen, nicht in `drawBattle`.
- Optische Zähler (Schütteln, Kamera, Effekte, Partikel) dürfen im Zeichner laufen.
- Prüfung: `tests/sim-unabhaengig.js` spielt dieselben Kämpfe mit und ohne Zeichnen. Beide müssen identisch enden.

## 5. Keine doppelte Logik, keine Zahlen verstreut
- Gleiche Berechnung an mehreren Stellen? In eine Funktion ziehen.
- Neue Schwellen und Größen (Grenzen, Zeiten, Blockgrößen) als benannte Konstante, wie `FLOW` in `flow.js` oder `GUARD` in `guard.js`.
- Kampf-Balance (Schaden, Werte, Raten) nur in eigenen, ausdrücklich dafür vorgesehenen Patches ändern.

## 6. Reihenfolge der Skripte
`data, story, draw, elem3, music, game, sfx2, skillfx, legend, meta, world3, portal3, guard, flow`.
`requestAnimationFrame(loop)` kann laufen, bevor spätere Skripte geladen sind: in `game.js` nur mit `typeof … === 'function'` auf spätere Dateien zugreifen.
Neue Dateien in `index.html`, im Bau-Skript und im Workflow eintragen.

## 7. Vor jedem Release
Regressionstests (passive Effekte, Signatur-Künste, Homescreen, Tutorial, Story-Figuren, legendäre Künste), Stresstest (0 fehlerhafte Bilder),
`tests/sim-unabhaengig.js`, `tests/dirty-flags.js`. Branch-Builds sind Pre-Releases und erreichen die Freunde nicht.
