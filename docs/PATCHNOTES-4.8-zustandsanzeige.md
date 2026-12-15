# Patch 4.8: Zustands-Anzeige im Kampf (Issue #9)

**Neu für Spieler**
- Schilde, Schwächungen, Stärkungen und Stapel erscheinen als größere, kontrastreiche, farbig gerahmte Marken unter jedem Gegner und als 2×2-Raster am unteren Rand jedes Heldenporträts (Gesicht, Name, Level und Anführer-Zeichen bleiben frei).
- Blau ist ein Schild (mit den übrigen Treffern), rot eine Schwächung, grün eine Stärkung, orange ein Zähler (z. B. Wut).
- Der Fluch zeigt seine Stapel (☾×3), die Blutung, das Gift und die anderen Zustände zeigen ihre Marke. Wirkungen auf Angriff, Verteidigung, Krit, Kunstladung und erlittenen Schaden zeigen ▲ oder ▼.
- Viele Zustände werden gebündelt: bis 4 Marken an der Karte, bis 5 am Gegner; sind es mehr, zeigt die letzte Marke „+N“ (rot, wenn sich darunter eine Schwächung verbirgt). Die volle Liste steht in der Beschriftung.
- Wirkungen auf Angriff, Verteidigung, Krit, Kunstladung und Schaden tragen ein kurzes Kürzel (A, V, K, L, S, E) statt eines langen Worts.
- Schaden, Heilung, Dauer und Wirkung der Zustände sind unverändert.

**Technik**
- `statusview.js` (Regeln, eine Tabelle für alle Zustände), `statusviewfx.js` (Zeichnen), Stil in `style.css`, Aufrufe in `drawFoeHud` und `syncCards`.
- Nichts Neues im Bild: die Liste wird nur bei geänderter Unterschrift neu gebaut, Karten schreiben nur dann ins DOM.
- `tests/statusview.js` (74 Prüfungen mit Browser). Siehe CLAUDE.md §58.
