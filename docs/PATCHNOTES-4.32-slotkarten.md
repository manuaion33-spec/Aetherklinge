# Patch 4.32 – Einheitliche Slot-Karten, „undefined“-Fehler, Set-Fenster

## Behoben
- **„undefined Panzerplatte“ (z. B. bei Gorm, vierter Platz):** Wochenfest-Teile der Stufe 6/7 („Extrem“/„Ultra“) bekamen keinen Namen. Die Namenstabelle kennt jetzt alle Stufen; bereits gespeicherte kaputte Namen werden beim Laden aus der Tabelle ersetzt. Werte der Teile bleiben unverändert.
- Überall, wo ein Teilname angezeigt wird (Heldenseite, Auswahl, Schmiede, Vorschau), gibt es einen Ersatztext statt „undefined“, „null“ oder „NaN“.

## Neu
- **Alle Karten links gleich aufgebaut** (Waffe, Ausrüstung 1–4, Apex-Platz, Set, Talisman, Erwachen): Bild bzw. Badge, Titel, Zeile darunter. Leere Plätze zeigen Platzname und „Leer“.
- **Set-Karte ist ein Knopf:** Tippen öffnet „Set-Boni“ mit aktivem Bonus (inkl. Resonanz), den Teilen auf Ausrüstung 1 + 2, allen sechs Sets und der Regel dahinter.

## Unverändert
Werte, Set-Regeln, Spielstand-Version, `www/img`, Held-Optik.

## Handy prüfen
- Held mit Wochenfest-Teilen öffnen (kein „undefined“ mehr).
- Set-Karte antippen (Fenster mit „Schließen“ sichtbar, nichts überlappt).
- Alle fünf Ausrüstungsplätze und Talisman weiter anklickbar.
