# Patch 4.21: Tages-Dungeon-Map

**Neu für Spieler**
- Die drei täglichen Dungeons haben eine eigene Vollbild-Ansicht vor einer Gewölbehalle mit leuchtendem Tor, Fackeln und Kristallen. Du findest sie im Untermenü **Abenteuer → Dungeons**. Die drei alten Karten in der Abenteuer-Liste sind weg.
- Oben steht, wie viele Versuche heute noch frei sind (von 11). Darunter: **Tages-Dungeon** (5 pro Tag, Leicht, Mittel, Schwer; an Tagen mit freier Wahl mit Elementwahl), **Glimmerling-Höhle** (3 pro Tag) und **Schatzkammer** (3 pro Tag). Ein Dungeon, dessen Versuche aufgebraucht sind, ist gesperrt.
- Nach dem Kampf kommst du in die Dungeon-Map zurück. Belohnungen, Tagesgrenzen und dein Spielstand sind unverändert. Wochenfest und Weltbosse bleiben in der Abenteuer-Liste.

**Technik**
- `www/dungeonview.js` (nur Anzeige, reine Datenfunktion `DGV.info`), `setDunEl` für die Elementwahl in `meta.js`; die drei Kämpfe geben nur `back:'vDungeon'` mit. Keine Änderung an Regeln oder Belohnungen.
- Das Hintergrundbild wird komplett von `tools/dungeon-map.py` berechnet (eigene Arbeit, keine Vorlage), 960×540 WebP, verlustfrei, 24 KB.
- Test: `tests/dungeonmap.js` (57 Prüfungen mit Browser). CLAUDE.md §71.
