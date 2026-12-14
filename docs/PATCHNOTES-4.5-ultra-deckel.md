# Patch 4.5 – Ultra-Bonus-Deckel und Balance-Werkzeug

**Spielerisch ändert sich nichts.** Der Ultra-Bonus der Fluchweber (gegen verfluchte Gegner) ist jetzt fest auf +100 % begrenzt. Heute liegt der höchste mögliche Wert bei +70 %, der Deckel greift also noch nicht.

## Für Entwickler
- `ABIL.ultCap`, `ABIL.LIM.ultMax` (siehe CLAUDE.md §46).
- Neues Werkzeug `tools/sim-mischteam.js`: Vergleich der Rollen im gleichen Team gegen dieselben Gegner, mit den echten Spieldaten.
- Neuer Test `tests/mischteam.js`, aufgenommen in `tests/schnell.sh`.

## Ergebnis der ersten Simulation (Etage 60 / 120 / 200, 160 Kämpfe je Rolle)
Siegrate des Teams mit dem jeweiligen fünften Platz (Vergleich Angreifer + Magier = 50 %):

| Rolle | Siege | Schadensanteil |
|---|---|---|
| Angreifer | 48–56 % | 22–26 % |
| Magier | 40–49 % | 21–23 % |
| Tempo | 50–54 % | 27–31 % |
| Alchemist | 47–52 % | 17–19 % |
| **Fluchweber** | **50–60 %** | **21–23 %** |
| Ausgewogen | 44–59 % | 27–28 % |

Der Fluchweber liegt im Feld, nicht darüber. Der Ultra-Bonus griff im Durchschnitt nur mit 1–5 % (Automatik) bzw. 12–17 % (wenn der Fluch vor dem Ultra gesetzt wird); der größte Einzelwert war +60 %.
