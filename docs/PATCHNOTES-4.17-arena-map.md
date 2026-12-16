# Patch 4.17: Arena-Map

**Neu für Spieler**
- Die Arena hat eine eigene Vollbild-Ansicht vor einem Steintor mit Fallgitter und zwei warm leuchtenden Laternen. Die Karte im Abenteuer-Menü und das alte Fenster sind weg: Ein Tipp auf „Arena“ führt direkt dorthin.
- Oben deine **Rang-Karte** (Rang, Punkte, Siege, Belohnung heute n/5, Sieg +25, Niederlage −10), darunter der **Gegner** mit seinen fünf Helden.
- „KÄMPFEN“ startet den Kampf, „Anderer Gegner“ würfelt einen neuen. Nach dem Kampf und nach einem Sieg kommst du wieder in die Arena zurück.
- Punkte, Belohnungen, Gegner und dein Spielstand sind unverändert.

**Technik**
- `arenaview.js` (nur Anzeige und Bedienung), `#vArena` in `index.html`, Hintergrund `img/arena_map.webp` (19 KB, per CSS), **selbst erzeugt** mit `tools/arena-map.py` (kein Stock-Bild, keine fremde Vorlage), Quelle `assets/ui/arena-map.png`.
- `runArena` gibt nur noch `back:'vArena'` mit, sonst unverändert; neuer Helfer `arenaOpp()` in `meta.js`.
- Nichts im Bild und kein Zwischenspeicher: gezeichnet wird nur beim Öffnen und nach einer Aktion.
- `www/img` belegt nun rund 10165 von 10240 KB (Rest etwa 75 KB).
- `tests/arenamap.js` (Prüfungen mit Browser), in `schnell.sh`. Siehe CLAUDE.md §67.
