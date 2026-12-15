# Patch 4.23: Weltboss-Map

**Neu für Spieler**
- Die Weltbosse haben eine eigene Vollbild-Ansicht vor einem düsteren Ödland unter einem verfinsterten Mond, mit glühenden Erdspalten und der Silhouette eines gewaltigen Kolosses am Horizont. Du findest sie im Untermenü **Abenteuer → Weltboss**. Die alte Karte in der Abenteuer-Liste ist weg.
- Oben steht, wie viele Versuche heute noch frei sind (von 3, für alle Schwierigkeiten zusammen). Darunter die vier Schwierigkeiten Leicht, Normal, Schwer und Albtraum mit Bossname, Stufe, Belohnung, einer **HP-Leiste des Bosses** und dem Knopf **Angreifen**. Gesperrte Schwierigkeiten zeigen die nötige Stufe.
- Nach dem Kampf, dem Rückzug oder der Niederlage kommst du in die Weltboss-Map zurück. HP, Belohnungen, Tagesgrenze und dein Spielstand sind unverändert. Das Wochenfest bleibt in der Abenteuer-Liste.

**Technik**
- `www/worldbossview.js` (nur Anzeige, reine Datenfunktion `WBV.info`); `runWB` gibt `back:'vWBoss'` mit, das Ende-Fenster führt zurück in die Map. `wbHTML()` und die Karte `aWB` sind entfernt, das Wochenfest hängt jetzt vor dem Lexikon. Keine Änderung an Regeln oder Belohnungen.
- Das Hintergrundbild wird komplett von `tools/worldboss-map.py` berechnet (eigene Arbeit, keine Vorlage), 960×540 WebP, verlustfrei, 22 KB.
- Test: `tests/wbossmap.js` (55 Prüfungen mit Browser). CLAUDE.md §73.
