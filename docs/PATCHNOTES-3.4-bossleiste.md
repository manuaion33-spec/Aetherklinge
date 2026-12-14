# Patch 3.4 – Boss-Lebensleiste (Issue #4)

## Neu
- Leiste oben im Kampffeld für jeden lebenden Boss: Name, Elementpunkt, exakte Prozentanzeige, rote Füllung mit weißem Nachlauf, Marke bei 50 %, Hinweis „PHASE 2“ (Wut/Erzürnen).
- Gilt für Hauptstufen, Türme, Wächter, Inseln, Weltboss, Bestienjagd, Großjagd und Sprite-Bosse. Bis zu 3 Bosse gleichzeitig (eigene Zeilen).
- Prozent ganzzahlig aufgerundet: lebend nie 0 %, verletzt nie 100 %.
- Blendet bei Sieg, Niederlage, Rückzug und in Kämpfen ohne Boss aus. Nach dem Tod bleibt „0 %“ kurz stehen.

## Technik
- `bossbar.js` (reine Regeln), `bossbarfx.js` (DOM), Stil in `style.css`, Platz in `index.html`, Aufruf in `stepBattle` und `startBattle`.
- Schreibt nur bei Änderung, feste Zeilen, keine neuen Objekte im Bild, ca. 10 µs je Bild.
- Zusätzlich behoben: Bei Pose-Verformung (Angriff, Treffer) wurde ein Held-Bild neu verkleinert (≈5 ms je Treffer). `heroSharp` nimmt jetzt das nächste vorhandene Bild (±3 %). Der Test „keine Neuberechnung im Kampf“ war deshalb unregelmäßig.
- Fehler in `tests/schnell.sh` behoben: der Eintrag `blitzruf` war durch einen früheren Eingriff zerstört (`blit frame-loopzruf`). `blitzruf`, `frame-loop`, `menue-reaktion` und `heldenschaerfe` laufen jetzt auch ohne Browser.

## Tests
`tests/bossleiste.js` (34 ohne, 50 mit Browser), `tests/heldenschaerfe.js` (48).

## Offen
- Nicht auf echtem Android-Gerät gemessen.
- Beim Wechsel der Auflösungsstufe im Lastabwurf (`RS`) werden die Held-Bilder einmal neu gebaut (≈25 ms gesamt).
- Die kleine Leiste unter dem Boss im Feld bleibt zusätzlich bestehen.
