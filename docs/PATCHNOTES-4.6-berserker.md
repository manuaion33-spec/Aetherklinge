# Patch 4.6 – Berserker (Issue #14)

**Neu: die Klasse Berserker.** Es gibt jetzt **36 Helden in 9 Rollen** (4 je Rolle). Alle Berserker tragen **Doppeläxte** (zwei Beile, nicht wie Kaels Zweihandaxt) und sind in tiefem Blutrot / Karmesin gehalten, mit nur kleinen orangen Akzenten.

## Die vier Berserker
| Held | Element | Kunst |
|---|---|---|
| Grimmar, der Blutschlächter | Glut | *Schlächterhieb*: wuchtiger Einzelhieb mit Blutung, Exekutions-Bonus bei Zielen unter 30 % Leben |
| Hrodgar, der Erdspalter | Erde | *Erdspalter*: Flächenhieb auf alle Gegner mit Blutung |
| Skarn, der Sturmwirbler | Sturm | *Wirbelhieb*: mehrere Hiebe auf die schwächsten Gegner, Blutung |
| Valka, die Kriegsrufende | Schatten | *Kriegsruf*: Hieb mit Blutung und Antrieb für das ganze Team |

## Was der Berserker kann
- **Blutung:** neuer Status (🩸), Schaden über Zeit wie Brand und Gift.
- **Wut (💢):** jede eigene Aktion und jeder erlittene Treffer gibt eine Stufe, höchstens 5 bis 6 je Held (hartes Maximum 8). Je Stufe mehr Schaden (höchstens +60 %) und schnellere Kunstladung.
- **Lebensraub:** ein Teil des verursachten Schadens heilt den Berserker (5 bis 8 %, wächst mit der Stufe, höchstens 25 %).
- **Exekution:** Zusatzschaden gegen angeschlagene Gegner, je Held eigene Schwellen.
- **Ultra:** trifft blutende Gegner härter (Deckel +100 %, heute höchstens +80 %).
- **Anführer:** Blutpakt, Bebenpakt, Sturmrausch und Schlachtruf (Team-Basis plus Bonus für Berserker und für das eigene Element).

## Beschwörung und alte Spielstände
Das eine Tor zieht jetzt aus 36 Helden. Alte Spielstände bleiben gültig, es wird nichts umgewandelt.

## Für Entwickler
- CLAUDE.md §53. Neue Bausteine nur über Daten (`spec.ls`, `spec.wut`, Status `blut`), keine Sonderfälle in `game.js`.
- Sprites sind eine **Übergangslösung** (`tools/berserker.py`: vorhandene Figuren, alte Klingen gelöscht, Äxte im Werkzeug gezeichnet). Grimmar und Hrodgar tragen auf der Thorvald-Figur eine beidhändige Doppelblatt-Axt am langen Schaft: nach vorn geschwungene Blätter mit Rippen-Runen, leuchtender Schneide und einer Hülse mit Ringen und Blutrubin. Eigene Bilder können die Dateien `hero_33–36.webp` ersetzen.
- Neuer Test `tests/berserker.js` (93 Prüfungen, davon 13 im echten Kampf), aufgenommen in `tests/schnell.sh`. Bestehende Tests rechnen mit 36 Helden und 9 Rollen.
