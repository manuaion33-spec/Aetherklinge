# Patch 4.22: Wächterprüfungen-Map

**Neu für Spieler**
- Die Wächterprüfungen haben eine eigene Vollbild-Ansicht vor einem uralten Prüfungs-Korridor mit Säulen, Laternen und einer Wächterstatue vor einem leuchtenden Runentor. Du findest sie im Untermenü **Abenteuer → Wächterprüfungen**. Die alte Karte in der Abenteuer-Liste ist weg.
- Oben steht, wie viele Prüfungen du bestanden hast (z. B. 1/11) und wie viele Versuche heute noch frei sind (von 3). Darunter alle elf Prüfungen („Echo von …“) mit Element, Belohnung und dem Knopf **Antreten** (bzw. **Erneut**). Gesperrte Prüfungen zeigen die nötige Stufe. Die Liste scrollt, wenn sie nicht auf den Bildschirm passt.
- Ein Tipp auf „Antreten“ zeigt wie bisher die Kampfmuster. Nach dem Kampf kommst du in die Wächterprüfungen-Map zurück. Belohnungen, Tagesgrenzen und dein Spielstand sind unverändert.
- Kleine Korrektur: Das Untermenü zählte „x/6 bestanden“, obwohl es elf Prüfungen gibt. Es zeigt jetzt „x/11“.

**Technik**
- `www/trialview.js` (nur Anzeige, reine Datenfunktion `TRV.info`); `runTrial` gibt nur `back:'vTrial'` mit, `trialHTML()` und die Karte `aTrial` sind entfernt. Keine Änderung an Regeln oder Belohnungen.
- Das Hintergrundbild wird komplett von `tools/trial-map.py` berechnet (eigene Arbeit, keine Vorlage), 960×540 WebP, verlustfrei, 24 KB.
- Test: `tests/trialmap.js` (54 Prüfungen mit Browser). CLAUDE.md §72.
