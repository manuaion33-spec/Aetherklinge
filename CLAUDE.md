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
`data, story, rates, tiers, draw, elem3, music, game, sfx2, skillfx, legend, meta, world3, portal3, tierfx, guard, flow`.
`requestAnimationFrame(loop)` kann laufen, bevor spätere Skripte geladen sind: in `game.js` nur mit `typeof … === 'function'` auf spätere Dateien zugreifen.
Neue Dateien in `index.html`, im Bau-Skript und im Workflow eintragen.

## 7. Beschwörungsraten und Entwicklungsstufen (ab Patch 0.3)
- **Raten stehen nur in `rates.js`** (`SUMMON.weights`, ganze Zahlen, kein Fließkomma). `rollWeighted` würfelt über ganzzahlige Summen,
  `pullTier` enthält die Garantie. `rateCheck()` meldet, wenn die Summe nicht 1.000.000 ist. Raten nie an anderer Stelle nachbauen.
- **Stufen 1–14:** Name und Hauptfarbe kommen aus `TIER_CFG` (`tiers.js`) und werden in `RAR` übernommen. Eine Quelle.
- **Prestige-Stufen 10–14:** Daten und Auflösung (welche Schichten für Stufe, Element, Grafikstufe) in `tiers.js`, Zeichnen nur in `tierfx.js`.
  Schichten: `under` (dunkle Aura-Fläche, Boden-Lichtbalken `streak`, Bodensiegel mit Zacken), `mid` (Signature-Aufbau, Strömungs-Sicheln `flow`, Flügel, Heiligenschein, Krone/Wappen `crest`, hinter der Figur), `over` (Begleiter, nur Grafikstufe Hoch),
  `weapon` (Waffen-Saum `wfx`, Zungen entlang der Klinge; Hook in `weaponFx` für `h.r>=10`, ersetzt dort das alte Waffenglühen). `P.w` in `WPOS` ist der Waffentyp als Text, keine Breite.
  Hooks in `drawHero` nur für `h.r>=10`. Die alten Rückschichten (`highBack`/`highFront`) zeichnen ab Stufe 10 nichts mehr. Stufen 1–9 bleiben unberührt.
- **Unterscheidung:** Stufe = Form und Metallfarbe (Flügelart, Aufbau, Siegel, Heiligenschein), Element = Farbton von Aura, Flügelspitzen, Siegelkern und Begleitern.
  Jede Stufe hat einen eigenen Aufbau und ein eigenes Siegel (`tests/stufen.js` prüft, dass sie paarweise verschieden sind).
  Höhere Stufen bekommen **mehr und markantere Formen** statt nur Helligkeit: Siegel-Zacken (12: 6, 13: 16, 14: 24), Sicheln (2 → 5), Lichtbalken (0 → 11), Waffen-Zungen (2 → 6), eigene Krone/Wappen ab 11 und ein Spitzenstern an der Klinge ab 12. Scharfe Kanten (Splitter, Spitzfedern), keine weichen Lichtflecken.
- Alles Vorgezeichnete liegt im Cache `TSPR` (LRU, Limit `TLIM`, bei `GUARD` mit 8 MB und mindestens 40 Einträgen angemeldet, `TLIM` 160). Im Bild nur `drawImage`, nichts neu berechnen.
- **Kein additives Weiß** (`globalCompositeOperation='lighter'`) für Stufe 10–14: normal überblenden, dunkle Kontur (`pal.edge`), satte Farben. Höchstens 6 Begleiter.
  Prüfung: `tests/stufen.js`, `tests/raten.js`.
- Farben für `hexA()` immer als `#rrggbb` liefern (`hslHex`), nie als `hsl(...)`: `hexA` schneidet auf 7 Zeichen ab.

## 8. Vor jedem Release
Regressionstests (passive Effekte, Signatur-Künste, Homescreen, Tutorial, Story-Figuren, legendäre Künste), Stresstest (0 fehlerhafte Bilder),
`tests/sim-unabhaengig.js` (Kämpfe schwanken von Lauf zu Lauf um wenige Lebenspunkte, auch ohne Änderung am Code: bei einer einzelnen Abweichung bis zu 3× wiederholen, nur eine bleibende Abweichung zählt), `tests/dirty-flags.js`, `tests/stufen.js`, `tests/raten.js`. Branch-Builds sind Pre-Releases und erreichen die Freunde nicht.
