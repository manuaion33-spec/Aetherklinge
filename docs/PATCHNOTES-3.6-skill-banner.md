# Patch 3.6: Skill-Einblendung Kunst, Meisterkunst, Ultra (Issue #23)

## Neu
- **Drei klar unterscheidbare Stufen** der Einblendung beim Auslösen einer Fähigkeit:
  - **Kunst:** schlicht und lesbar, ein Band, wenige Tempolinien, kurzer Auftritt.
  - **Meisterkunst:** höheres Band mit hellerer Mitte, Gegenband, Leuchtsäume in der Elementfarbe, Lichtstreifen, ein Nachbild der Figur, Funken, ein Einschlag-Blitz bei der Hälfte und Nachglühen nach dem Abgang.
  - **Ultra:** das größte Band mit drei Schichten und dunklem Hof, Kinobalken oben und unten, Farbsaum im Namen, doppelte Lichtstreifen, zwei Nachbilder, mehr Funken, früherer und stärkerer Einschlag mit Druckwelle und langes Nachglühen.
- Das **Textband** („Meisterkunst!“ und der Ultra-Name) ist je Stufe gestaltet (Größe, Verlauf, Ultra mit Farbsaum).
- Alle 11 Elemente nutzen dieselben Verläufe in ihrer eigenen Farbe.
- Untertitel auf hellen Bändern lesbar (dunkler Rand).

## Unverändert
Kampfwerte, Schaden, Ablauf und Wartezeiten der Fähigkeiten; keine Krone, rote Augen und Figurengröße.

## Technik
- Neu: `bannertier.js` (Rechnung, eingefrorene Zahlen je Stufe) und `bannerfx.js` (Zeichnen). `drawCut` in `game.js` ruft nur noch `BNFX.draw`.
- Verläufe in einem fest begrenzten Zwischenspeicher; im Bild entstehen keine neuen Objekte.
- Gemessen ohne Grafikkarte: Kunst 0,22 ms, Meister 0,47 ms, Ultra 0,78 ms je Bild. Nicht auf einem echten Android-Gerät gemessen.
- Test: `tests/skillbanner.js` (77 Prüfungen).
