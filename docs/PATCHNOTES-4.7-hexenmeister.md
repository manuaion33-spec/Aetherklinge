# Patch 4.7 – Hexenmeister: Fluch-Stapel

## Neu
- **Hexenmeister statt Heiler:** Selene (Flut), Gaia (Hain), Aurelia (Licht) und Morvane (Aether) wirken keine Heilung mehr. Sie verfluchen Gegner und verstärken Gift, Brand und Seuche.
- **Fluch-Stapel:** Jede Kunst, jede Meisterkunst und jede Ultra legt Fluch-Stapel auf Gegner (höchstens 5). Jeder Stapel macht Gift, Brand und Seuche auf dem Ziel um 15 % stärker, bei 5 Stapeln also um 75 %. Läuft der Fluch aus, sind die Stapel weg. Jede Runde baut außerdem das Passiv einen Stapel auf.
- **Kunst, Meister, Ultra:** Die Kunst legt 1 bis 3 Stapel, die Meisterkunst einen mehr. Die Ultra trifft Ziele mit 3 und mehr Stapeln bis zu +90 % härter und legt selbst noch 1 bis 2 Stapel.
- Neue Kunst-Muster: Seelenfäule, Seelenernte, Dornenfluch, Strafbrand.

## Gut zu wissen
- Das alte Heiler-Passiv (Team +3 % HP je Runde) gibt es nicht mehr. Der Starthelden-Platz 5 (Selene) heilt das Team daher nicht.
- Alte Spielstände bleiben gültig: alte Heiler werden wie bisher zu den vier Hexenmeistern umgewandelt.
- Der Fluchweber bleibt unverändert. Sein Fluch hat keine Stapel und verstärkt keine DoTs.

## Technik
`op:'curse'`, Bedingung `cursedN`, `POW.curse` (Deckel, Prozent je Stapel, Dauer) in `abilities.js`. `game.js` kennt keinen Hexenmeister-Namen. Siehe CLAUDE.md §55.
