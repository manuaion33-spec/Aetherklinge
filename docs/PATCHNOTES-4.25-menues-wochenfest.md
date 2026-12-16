# Patch 4.25: Schlachtenmeister, Menüs und Wochenfest

**Neu für Spieler**
- **Ressourcen mit Namen.** Juwelen, Gold, Sternenstaub, Kunstbücher und alle Essenzen tragen jetzt ihren Namen. Tippe auf eine Ressource oder auf deinen Titel: Du siehst alle Bestände samt Hinweis, woher sie kommen.
- **Übersicht wie das Abenteuer-Menü.** Missionen & Erfolge, Lexikon (Helden, Gegner, Elementrad) und Spielstand-Code sind jetzt übersichtliche Kacheln.
- **Wochenfest im Abenteuer-Menü.** Eigene Kachel mit allen Schwierigkeiten auf einen Blick.
- **Neue Schwierigkeiten Extrem und Ultra.** Extrem ab 120, Ultra ab 250 geräumten Story-Stufen. Gegner Stufe `1,3·B+20` bzw. `1,6·B+32`, mehr EP, höhere Belohnungen und ein Wochenbonus (einmal je Woche und Stufe): Extrem 40 Juwelen, 60 Sternenstaub, 15 Essenz und ein Gegenstand Seltenheit 6; Ultra 80, 120, 30 und Seltenheit 7.
- Leicht, Mittel und Schwer sind unverändert.

**Technik**
- `festdiff.js` (Zahlen und Formeln), `menuview.js` (Anzeige). Keine Änderung am Spielstandformat: `save.fest.x` ist optional.
- Tests: `tests/menuefest.js` (57 Prüfungen mit Browser). CLAUDE.md §75.
