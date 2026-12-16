# Patch 4.15: Event-Insel-Map

**Neu für Spieler**
- Die Event-Inseln haben eine eigene Vollbild-Ansicht mit schwebenden Inseln, leuchtenden Portalen und Nachthimmel. Die beiden Karten im Abenteuer-Menü sind weg: Ein Tipp auf „Event-Insel“ führt direkt dorthin.
- Oben steht das **Wochen-Event** mit dem Helden, den verbleibenden Tagen, dem Fortschritt (c/10) und dem großen Knopf „STUFE n“.
- Darunter die **zwei offenen Inseln** der Woche mit Held, Element, Fortschritt, den Meilensteinen (3, 5, 8, 10), der Sperre („ab Stufe N“) und „Etappe n“ oder „Wiederholen“. „Heute noch n/5 Inselkämpfe“ zeigt, wie viele Kämpfe du heute noch hast.
- Nach einem Kampf kommst du wieder in die Event-Map zurück.
- Fortschritt, Belohnungen, Gegner und dein Spielstand sind unverändert.

**Technik**
- `eventview.js` (nur Anzeige und Bedienung), `#vEvent` in `index.html`, Hintergrund `img/event_map.webp` (28 KB, per CSS), Werkzeug `tools/event-map.py`, Freigabe in `assets/FREIGABEN.json`.
- `runEvent` und `runIsland` geben nur noch `back:'vEvent'` mit, sonst sind sie unverändert.
- Nichts im Bild und kein Zwischenspeicher: gezeichnet wird nur beim Öffnen und nach einer Aktion.
- `www/img` belegt nun rund 10103 von 10240 KB (Rest etwa 137 KB).
- `tests/eventmap.js` (66 Prüfungen mit Browser), in `schnell.sh`. Siehe CLAUDE.md §65.
