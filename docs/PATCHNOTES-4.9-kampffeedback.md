# Patch 4.9: Kampf-Feedback (Issue #10)

**Neu für Spieler**
- Treffer fühlen sich nach ihrer Art unterschiedlich an: Resistent leise, Schwäche und Krit mit Stern-Effekt und kurzem Kamera-Ruck, Krit auf Schwäche am wuchtigsten („KRITISCH + Schwäche!“).
- Block zeigt ein Schild, Ausweichen einen Luftzug, ein Konter ein Kreuz am Gegner, erlittener Schaden Krallen. Ausweichen und Konter haben eigene Klänge.
- Bei langen Ketten und vielen Treffern hintereinander bleibt alles lesbar: Hit-Stop und Wackeln addieren sich nicht, jedes Ziel zeigt höchstens ein Schlagwort in kurzer Zeit (ein stärkeres ersetzt ein schwächeres). Jede Schadenszahl bleibt sichtbar.
- Schaden, Heilung und alle Kampfwerte sind unverändert.

**Technik**
- `hitfeed.js` (Regeln, kein Zufall, keine Uhr), `hitfeedfx.js` (14 feste Plätze, keine Bilder, nichts Neues im Bild), Aufrufe in `hitFoe`, `dmgHero` und `feedHero`.
- `tests/kampffeedback.js` (67 Prüfungen mit Browser, festgestellter Zufall). Siehe CLAUDE.md §59.
