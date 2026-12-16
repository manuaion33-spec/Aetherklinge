# Patch 4.19: Wirbel-Tor-Map

**Neu für Spieler**
- Die drei täglichen Wirbel-Tore haben eine eigene Vollbild-Ansicht vor einem Sturmhimmel mit aufreißendem Wirbel, Blitzen und Ruinen. Du findest sie im Untermenü **Abenteuer → Wirbel-Tore**. Die alte Karte in der Abenteuer-Liste ist weg.
- Oben die Wochenfest-Zeile (Festbonus ×1,25), darunter die drei Tore des Tages mit Element, Rest-Versuchen (n/3) und den Knöpfen Leicht, Mittel und Schwer. Ein Tor mit 3/3 ist gesperrt.
- Nach dem Kampf kommst du in die Wirbel-Tor-Map zurück. Belohnungen, Tagesgrenzen und dein Spielstand sind unverändert. Das Wochenfest mit dem Festwächter bleibt in der Abenteuer-Liste.

**Technik**
- `www/vortexview.js` (nur Anzeige, reine Datenfunktion `VXV.info`), `runVortex` gibt nur `back:'vVortex'` mit. Keine Änderung an Regeln oder Belohnungen.
- Das Hintergrundbild wird komplett von `tools/wirbel-map.py` berechnet (eigene Arbeit, keine Vorlage), 960×540 WebP, verlustfrei.
- Test: `tests/vortexmap.js` (51 Prüfungen mit Browser). CLAUDE.md §69.
