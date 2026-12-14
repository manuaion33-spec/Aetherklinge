# Patch 4.2: Klasse Alchemist (Issue #7)

## Neu
- **Neue Rolle „Alchemist“** mit 4 Helden (jetzt 28 Helden, 7 Rollen). Sie kommen aus dem Aethertor, in jeder Stufe von 1 bis 14.
- **Neue Waffe: Katalysator-Gürtel.** Gürtel mit Phiolen, in der Hand ein Destillierkolben mit Druckdüse.
- **Vesna** (Glut): Brandmischung, ein Flächenschlag, der alle Gegner in Brand setzt.
- **Maris** (Flut): Lebenselixier, Heiltrank mit Reinigung und Regeneration für das Team.
- **Orlok** (Seuche): Ätzsäure, bricht die Rüstung des Ziels und vergiftet es.
- **Iridia** (Aether): Katalysator, stärkt Angriff und Verteidigung des Teams und lädt die Leiste.
- **Eigene Anführerfähigkeit je Alchemist:** Team-Bonus, dazu mehr für Alchemisten und für das eigene Element.

## Unverändert
- Die bisherigen 24 Helden, ihre Werte, Fähigkeiten und Muster.
- Bestehende Spielstände: nichts wird umgewandelt, die Alchemisten kommen hinzu.
- Keine Krone, rote Augen, Fußpunkt und Größe der Figuren.

## Hinweis
Die vier Alchemisten sind vorläufig aus vorhandenen Helden-Bildern abgeleitet (Waffe entfernt, andere Farbe, neue Waffe). Ein eigener Bildbogen kann sie später ersetzen.

## Technik
- Neu: `tools/alchemist.py`, `www/img/hero/hero_25–28.webp`, `tests/alchemist.js`, CLAUDE.md §43.
- Geändert: `roster.js` (7. Rolle, 4 Helden), `abilities.js` (`PATX`, Rollenname), `data.js` (Rolle und Waffe nach dem `WEAP0`-Schnappschuss), `heldsprites.js` (28 Einträge), `guard.js` (28 Sprites), Tests `roster`, `tor`, `modi`, `helden-sprites`.
