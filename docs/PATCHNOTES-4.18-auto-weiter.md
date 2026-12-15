# Patch 4.18: Auto-Weiter nach dem Sieg

**Neu für Spieler**
- Neue Einstellung **„Nach dem Sieg automatisch weiter (3 s)“** (Einstellungen oder direkt im Ergebnisfenster). Standardmäßig aus.
- Ist sie an, zählt das Ergebnisfenster nach einem Sieg „Weiter in 3 …“ herunter und geht dann zum nächsten Kampf, genau wie ein Tipp auf „Weiter“.
- **Abbrechen** jederzeit: Knopf „Abbrechen“, eine Berührung im Fenster, eine Taste, Zurück oder Nochmal, oder die App in den Hintergrund legen.
- Es wird nur dort weitergegangen, wo es einen „Weiter“-Knopf gibt (Story, Turm-Etagen, Event-Inseln, Arena). Am **Turm-Checkpoint** hältst du immer an, damit du Team und Ausrüstung anpassen kannst. Nach einer Niederlage und nach Jagden passiert nie etwas von allein.
- Nach 25 automatischen Kämpfen in Folge pausiert Auto-Weiter, bis du einmal selbst auf „Weiter“ tippst.

**Technik**
- `www/autonext.js` (Logik, ohne Bildschirm) und `www/autonextui.js` (Anzeige), `modal()` und `closeModal()` in `game.js` als einzige Anschlussstellen. Kampf-, Belohnungs- und Rückweg-Logik unverändert.
- Ein einziger Zeitgeber, nur solange das Fenster offen ist; Restzeit aus der Uhr. Kein neues Bild, kein Zwischenspeicher, nichts in der Bildschleife.
- Test: `tests/autoweiter.js` (51 Prüfungen mit Browser). CLAUDE.md §68.
