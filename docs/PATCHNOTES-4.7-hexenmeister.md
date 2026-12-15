# Patch 4.7 – Hexenmeister: Fluch-Stapel

## Neu
- **Hexenmeister statt Heiler:** Selene (Flut), Gaia (Hain), Aurelia (Licht) und Morvane (Aether) wirken keine Heilung mehr. Sie verfluchen Gegner und verstärken Gift, Brand und Seuche.
- **Fluch-Stapel:** Jede Kunst, jede Meisterkunst und jede Ultra legt Fluch-Stapel auf Gegner (höchstens 5). Jeder Stapel macht Gift, Brand und Seuche auf dem Ziel um 15 % stärker, bei 5 Stapeln also um 75 %. Läuft der Fluch aus, sind die Stapel weg. Jede Runde baut außerdem das Passiv einen Stapel auf.
- **Kunst, Meister, Ultra:** Die Kunst legt 1 bis 3 Stapel, die Meisterkunst einen mehr. Die Ultra trifft Ziele mit 3 und mehr Stapeln bis zu +90 % härter und legt selbst noch 1 bis 2 Stapel.
- Neue Kunst-Muster: Seelenfäule, Seelenernte, Dornenfluch, Strafbrand.

## Gut zu wissen
- **Einstieg:** Das Team-Heilen (+3 % HP je Runde) gilt jetzt für jeden Helden mit Heilkunst, heute Maris. Maris steht neu auf dem fünften Starthelden-Platz, neue Spieler starten also weiter mit einem Heiler. Selene kommt wie die anderen Hexenmeister über die Beschwörung.
- **Anzeige:** Unter jedem Gegner steht jetzt „☾×N“ für die Fluch-Stapel. Die Anzeige verschwindet, wenn der Fluch ausläuft oder der Gegner fällt. Die Fähigkeiten-Übersicht nennt die Stapel mit der Zeile FLUCH.
- Alte Spielstände bleiben gültig: alte Heiler werden wie bisher zu den vier Hexenmeistern umgewandelt.
- Der Fluchweber bleibt unverändert. Sein Fluch hat keine Stapel und verstärkt keine DoTs.

## Technik
`op:'curse'`, Bedingung `cursedN`, `POW.curse` (Deckel, Prozent je Stapel, Dauer) in `abilities.js`. `game.js` kennt keinen Hexenmeister-Namen. Siehe CLAUDE.md §55.
