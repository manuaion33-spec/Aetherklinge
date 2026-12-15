# Patch 4.24: Abenteuer-Navigation

**Neu für Spieler**
- **„‹ Zurück“ bringt dich ins Abenteuer-Menü.** In der Event-Insel und in allen anderen Abenteuer-Ansichten (Endloser Turm, Jagd, Arena, Wirbel-Tore, Dungeons, Wächterprüfungen, Weltbosse) öffnet „Zurück“ jetzt direkt die Kacheln mit Story-Karte, Dungeons, Wirbel-Tore, Endlosem Turm, Weltboss, Arena, Event-Insel, Wächterprüfungen und Jagd. Vorher landete man auf der Übersichtsseite mit Missionen, Wochenfest, Lexikon und Spielstand. Mit „Schließen“ kommst du weiterhin dorthin.
- **Dein Titel steht oben in der Mitte.** Das Abenteuer-Menü zeigt oben mittig deinen gewählten Titel (z. B. „Schlachtenmeister“) mit Teamstärke, Helden und Stufe, darunter die Abenteuer.
- **Passt auf kleine Handys.** Auf Bildschirmen mit wenig Höhe (z. B. 360×640) sind die Kacheln kompakter. Das ganze Menü samt „Schließen“ ist ohne Scrollen sichtbar.

**Technik**
- `backToAdv()` in `meta.js`, `profHTML()` als gemeinsame Quelle für Übersicht und Kachelmenü, kompakte Kacheln per CSS. Keine Änderung an Regeln, Zählern oder Spielstand.
- Test: `tests/abenteuernav.js` (34 Prüfungen mit Browser). CLAUDE.md §74.
