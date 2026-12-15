# Patch 4.14: Turm-Map (Endloser Turm)

**Neu für Spieler**
- Der Endlose Turm hat eine eigene Vollbild-Ansicht mit dem Kristallturm als Hintergrund. Das alte Fenster und die Karte im Abenteuer-Menü sind weg: Ein Tipp auf den Turm führt direkt dorthin.
- Oben stehen die aktuelle Ebene, dein Highscore und deine Turm-Splitter. Unten die nächste Etage mit „HERAUSFORDERUNG STARTEN“, dazu „Ab Etage N“, „Team anpassen“ und „Ausrüstung“.
- **Belohnungen:** zeigt die Meilensteine alle 10 Etagen (abholbare zuerst, die letzten abgeholten, die nächsten). Die Zahl am Knopf sagt, wie viele du abholen kannst.
- **Rangliste:** deine persönlichen Bestleistungen im Turm (höchste Etage, letzter Checkpoint, Boss-Etagen, Abschnitt, Splitter, Meilensteine, Läufe). Sie liegt nur auf deinem Gerät.
- Etagen, Bosse, Belohnungen, Splitter und dein Spielstand sind unverändert.

**Technik**
- `towerview.js` (nur Anzeige und Bedienung), `#vTower` in `index.html`, Hintergrund `img/tower_map.webp` (rund 32 KB, per CSS), Werkzeug `tools/turm-map.py`, Freigabe in `assets/FREIGABEN.json`.
- Nichts im Bild und kein Zwischenspeicher: gezeichnet wird nur beim Öffnen und nach einer Aktion.
- `www/img` belegt nun rund 10075 von 10240 KB (Rest etwa 165 KB).
- `tests/turmmap.js` (62 Prüfungen mit Browser), in `schnell.sh`. Siehe CLAUDE.md §64.
