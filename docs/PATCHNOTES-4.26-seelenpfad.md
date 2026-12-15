# Patch 4.26: Seelenpfad bis 1000

**Neu für Spieler**
- **Alle sechs Knoten gehen bis Stufe 1000:** Kraft, Vitalität, Bollwerk, Schärfe, Kunstmeister und Aetherfluss. Die Anzeige zeigt `n/1000`, „Max.“ erscheint erst bei 1000/1000.
- **Steigende Kosten:** Jede neue Stufe kostet mehr Seelenpunkte. Der Preis steht auf dem Knopf; „×10“ kauft die nächsten zehn Stufen auf einmal und zeigt die Summe.
- **Deine bisherigen Stufen bleiben genau gleich stark** (Kraft 5 = +20 %, Schärfe 3 = +6 Punkte Krit-Chance usw.). Danach flachen die Boni ab, damit hohe Stufen nicht ausufern.
- **Deckel bei 1000/1000:** Kraft, Vitalität, Bollwerk je +100 %; Krit-Chance +20 Punkte; Kunst-Schaden +100 %; Kunstleisten-Ladung +50 %.
- Kosten bis zur Höchststufe: 1,8 Mio. Seelenpunkte je Knoten für Kraft, Vitalität, Bollwerk; 3,8 Mio. für Schärfe, Kunstmeister und Aetherfluss. Die frühen Stufen bleiben günstig.

**Technik**
- `soulpath.js` (Zahlen und Formeln), Anzeige in `meta.js`. Keine Änderung am Spielstandformat.
- Tests: `tests/seelenpfad.js`. CLAUDE.md §76.
