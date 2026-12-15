# Patch 4.12 (Schritt 1): Stufen-Zahlen an einer Stelle

**Für Spieler:** Es ändert sich nichts. Alle Werte, Kappen, Raten und Freischaltungen sind genau wie vorher.

**Hinter den Kulissen:**
- Neue Datei `www/progression.js` bündelt die Zahlen der Stufen 1 bis 14: Level-Kappen, Wachstum, Kunstkraft, Ausrüstungs-Stärke, Raten, Anführer-Skalierung und die Freischalt-Stufen (Meister ab 5, Ultra ab 6, Pfad ab 10, Aufstieg ab 14).
- Die festen Schwellen in `game.js` und `meta.js` lesen jetzt daraus, ebenso `data.js`, `roster.js`, `gear.js`, `rates.js`, `abilities.js`, `ascend.js`, `wings.js`, `auradata.js`.
- Die Kunstkraft-Formel wanderte aus `draw.js` nach `roster.js`.

**Beweis, dass nichts anders ist:** Alle 2520 `stats()`-Werte (36 Helden × 14 Stufen × 5 Level) und alle Kappen, Kosten, Ausrüstungs- und Kunstkraft-Werte sind vor und nach dem Umbau bitgleich. Siehe `tests/progression-identitaet.js`.

**Nächster Schritt (4.13):** Kurven glätten, Raten monoton, Optik-Zahlen 10–14, `tests/progression.js`.
