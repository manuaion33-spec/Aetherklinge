# Patch 3.3 – Kanten der Held-Bilder im Kampf (Issue #3)

Baut auf Patch 3.2 (Issue #2, `heroSharp`) auf.

## Ursache
Nach dem scharfen Verkleinern blieben zwei Unterschiede zu den Bild-Gegnern:
- weiche Ränder der Illustrationen: 10,5 % halbdurchsichtige Randpixel (Gegner 0,6 %),
- geringerer Kantenkontrast: 95-%-Gradient 107 gegen 159.
Dazu kam das Atmen mit Skalierung, das das Bild jedes Bild leicht neu verkleinerte.

## Änderungen
- `hsFinish` (`draw.js`): Rand straffen (Smoothstep, symmetrisch um 50 %) und Innenkanten schärfen (nur Pixel mit deckenden Nachbarn, begrenzt). Läuft nur beim Bauen eines Bildes, keine neuen Objekte, feste Puffer.
- Konfiguration eingefroren in `HSCFG.edge` und `HSCFG.sharp`.
- Bild-Helden atmen ohne Skalierung (nur gerundete Verschiebung).
- Unverändert: Chibi-Größe, Fußpunkt, keine Krone, Rüstung bis zum Helm, rote Augen, Kampfwerte.

## Messung (damals 24 Helden, 184 px, headless Chromium)
- Halbdurchsichtige Randpixel: −35 bis −55 %.
- 95-%-Gradient der Innenkanten: +14 bis +20 %.
- Silhouette ±2 %, mittlere Farbe gleich, Überschwingen ≤ 46 je Kanal.
- Zusätzliche Kosten nur beim Bauen (einige Millisekunden je Bild), Cache wie §38 (72 Einträge, in `guard.js`).

## Offen
- Nicht auf einem echten Android-Gerät gemessen.
- Die Zeichenfläche wird auf Handys mit hoher Pixeldichte vom Browser hochskaliert (Grenze 1,75). Das trifft Helden und Gegner gleich und bleibt unverändert (Füllrate).
- Heldenseite, Team und Porträts nutzen weiter den Standardweg ohne `_d`.
- Pose-Verformung bei Angriffen verkleinert kurz nach.

Prüfung: `tests/heldenschaerfe.js`, in `tests/schnell.sh`.

## Nachmessung mit allen heutigen Helden (Doku)
Alle 36 Helden-Sprites (24 Helden plus Alchemisten, Fluchweber, Berserker): halbdurchsichtige Randpixel ×0,46 bis ×0,72 des Rohwerts (Grenze unter 0,8), 95-%-Gradient ×1,13 bis ×1,20 (Grenze über 1,08), Silhouette ×1,000, größte Änderung je Kanal 25 bis 40 (Grenze 46). Keine Code-Änderung nötig. `tests/heldenschaerfe.js` prüft die Kanten jetzt an allen `HSD.n` Sprites statt nur an den ersten 24 (48 Prüfungen mit Browser). Nur im Headless-Browser gemessen, nicht auf einem echten Handy.
