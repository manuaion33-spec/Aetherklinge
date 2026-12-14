# Patch 3.5 – Realistische Blitze (Issue #6)

Der Inhalt entspricht den bereits geprüften Patches 0.30 und 0.31 (`patch/0.30`, `patch/0.31`), hier auf den Issue-Stapel (#17, #5, #13, #2, #3, #4) übertragen.

## Neu
- `www/bolt.js` (`BOLT`): organische Blitze mit Hauptkanal, Gabeln, Zweitästen, hellem Kern und Leuchthof; kurzes Flackern (drei Wiederentladungen), wechselnder Pfad, Restglühen.
- Blitzruf (`skillfx.js`): echte Blitze statt starrer Zackenbahn, Entladungen von der Axt um die ganze Figur, Bodenentladungen beim Einschlag.
- Stufe 14 (`armorfx.js`, `tiers.js`): rote Blitze laufen über die ganze Figur vom Bodenkreis bis über Kopf, Helm und Waffe; die schwarze Schicht deckt auch Kopf und Helm (keine Kante unter dem Kopf, kein Abschneiden am Hals).
- Keine Krone, Rüstung bis zum Helm, rote Augen und Fußpunkt unverändert.

## Technik
- Feste Puffer (Ring-Pool mit 24 Plätzen, Typed Arrays), kein `Math.random` (zustandsloser Zufall je Keim), keine neuen Objekte im Bild, Raster 3 px.
- Anpassung an diesen Stapel: der Einschlag nutzt `ANIM.later(..., s)` ohne Stärkestufe, da die Stärken-Tabelle (Patch 0.29) nicht im Stapel liegt; der allokationsfreie `safe`-Umschlag aus #5 bleibt.
- Tests: `tests/blitz.js` (187 ohne, 199 mit Browser), `tests/blitzruf.js` (14 / 22). Neu: Zeichnen, Entladen und Pivot-Punkt (`draw`, `sketch`, `show`, `arc`, `bodyPoint`) legen nichts Neues an.

## Offen
- Nicht auf echtem Android-Gerät gemessen.
- `tests/menue-reaktion.js` („Reiterwechsel im Mittel unter 5 ms“) schlug unter Last einmal mit 7,3 ms fehl; im Einzellauf grün. Kein Bezug zu den Blitzen.
- Patch 0.29 (Kampf-Gefühl je Stufe, `ANIM.power`) liegt nicht im Stapel; beim späteren Zusammenführen den Stärkeparameter im Blitzruf wieder anhängen.
