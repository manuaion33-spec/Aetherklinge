# Patch 4.16: Jagd-Map

**Neu für Spieler**
- Bestienjagd und Großjagd haben eine gemeinsame Vollbild-Ansicht mit Burg, Gebirge und Drachen am Abendhimmel. Die beiden Karten im Abenteuer-Menü sind weg: Ein Tipp auf „Jagd“ führt direkt dorthin.
- **Bestienjagd:** Wochenbestie oder Herausforderung wählen, Bestwert und Meilensteine (10.000 bis 100.000) sehen, „JAGEN“ (3 pro Tag) und „Bestenliste“.
- **Großjagd:** der Riese der Woche mit Größe, Bestwert, Meilensteinen und „JAGEN“ (2 pro Tag).
- Beide Jagden zählen ihre Versuche getrennt. Nach einem Kampf und nach dem Ergebnisfenster kommst du wieder in die Jagd-Map zurück.
- Punkte, Belohnungen, Gegner und dein Spielstand sind unverändert.

**Technik**
- `huntview.js` (nur Anzeige und Bedienung), `#vHunt` in `index.html`, Hintergrund `img/hunt_map.webp` (42 KB, per CSS), Werkzeug `tools/hunt-map.py`, Freigabe in `assets/FREIGABEN.json`.
- `runHunt` und `runGiant` geben nur noch `back:'vHunt'` mit, die Ergebnisfenster führen nach `vHunt`; sonst sind sie unverändert. `huntHTML` und `giantHTML` (nur Anzeige) sind entfernt.
- Nichts im Bild und kein Zwischenspeicher: gezeichnet wird nur beim Öffnen und nach einer Aktion.
- `www/img` belegt nun rund 10145 von 10240 KB (Rest etwa 95 KB).
- `tests/jagdmap.js` (Prüfungen mit Browser), in `schnell.sh`. Siehe CLAUDE.md §66.
