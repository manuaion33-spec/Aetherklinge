# Patch 2.3: Bild-Schleife und Speichergrenzen (Issue #5)

Keine neuen Inhalte, keine Kampfwerte geändert.

## Was sich geändert hat
- **Weniger Müll pro Bild** im Kampf: Tiefenliste, `fit()`-Ergebnis, Teilchen-, Tween- und Effektlisten werden wiederverwendet bzw. an Ort und Stelle verdichtet; Schriftketten, Farbverläufe und Farbtöne (`hexA`) kommen aus begrenzten Tabellen; Prestige-Schichten holen ihre Bilder über fertige Schlüssel statt Textverkettung; Teilchen in `skillfx.js` aus festem Vorrat; Schutzhüllen ohne Rest-Array.
- **Speicher-Register:** neu angemeldet sind die Pixel-Hintergründe (`PBI`, 6 MB) und die Farbtonliste (`HXC`, höchstens 400 Einträge). Jetzt 30 angemeldete Speicher.
- **Neuer Test** `tests/frame-loop.js` (Quelltext der Schleifen, jeder Speicher angemeldet oder begründet frei, Verdrängung unter Last, Zuteilung je Bild).

## Zahlen (gemessen im Browser, Leerlauf-Kampf)
- Zuteilung ≈ 12,1 → ≈ 11,2 KB je Bild (−7 %), `drawBattle` selbst ≈ 1,8 → ≈ 1,4 KB je Bild.
- Im aktiven Kampf mit vielen Effekten (~42–44 KB je Bild) liegen die Änderungen im Messrauschen.

## Nicht gelöst
- `heroPos/foePos` (≈0,7 KB je Bild), `drawFoeHud`, `drawWeather` und `armorfx` erzeugen noch kleine Objekte; `legend.js` nutzt noch `forEach`-Schließungen. Nur auf einem echten Android-Gerät messen, ob das noch zählt. Nichts davon wurde auf einem Telefon getestet.
