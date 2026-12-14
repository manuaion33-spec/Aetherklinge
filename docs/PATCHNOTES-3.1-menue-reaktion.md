# Patch 3.1: Reaktionszeit der Heldenseite (Issue #13)

Keine Optik, keine Kampfwerte, keine Inhalte geändert (keine Krone, Helm und rote Augen unberührt).

## Was sich geändert hat
- **Teilweise Neuaufbauten:** Formwechsel (‹ ›) bauen nur die Formleiste, Reiterwechsel (Anführer, Kunst, Ultra, Seelenband, Aufstieg) und Kunst-II-Schalter nur die Bänder neu. Werte, Seitenleiste und Kopf bleiben stehen.
- **Bänder lazy:** Beschreibungstexte (Anführer-Zeilen, Kunst-Twists, Seelenband) werden nur für das angezeigte Band gebaut.
- **Heldenseite mit 30 Bildern/s** (wie die anderen ruhigen Ansichten), bei jedem Tipp im nächsten Bild sofort neu gezeichnet; nicht bei der Entwicklungs-Animation.
- **Nachbarformen vorgemessen:** nach einem Wechsel misst das Spiel im Leerlauf die Formen ±1, der nächste Wechsel muss nichts mehr messen.
- **Erster Tipp im Spiel:** Die Audio-Einrichtung (Hall-Impulsantwort, Rauschen, Faltung) läuft in drei kleinen Aufgaben nach dem Tipp statt davor.

## Gemessen (Headless-Chromium, CPU 4× gebremst, Mittelwert/Spitze)
| | vorher | nachher |
|---|---|---|
| Formwechsel (Handler) | 6,7 ms | 1,7 ms |
| Reiterwechsel (Handler) | 7,5 ms | 2,7 ms |
| 20–30 schnelle Tipps hintereinander | 43,9 ms | 6–8 ms |
| erster Tipp der Sitzung (Audio) | 198 ms | 40 ms |
| Zeichnungen der Heldenseite je Bild (60 Hz) | 1,00 | 0,51 |

Die gemessene Bildzeit im Headless-Browser (≈ 73 ms je Bild bei 4× Bremse) blieb gleich: sie ist dort überwiegend Software-Rasterung und sagt nichts über ein Telefon.

## Neuer Test
`tests/menue-reaktion.js` (19 Prüfungen ohne Browser, 32 mit): alle 24 Helden öffnen, Reiter, alle Formen 1–14 vor und zurück, 30 schnelle Tipps, Heldenwechsel mitten im Vorwärmen, Knoten bleiben bestehen, 30 Bilder/s, Zeitgrenzen. Gegen den alten Stand schlagen 21 Prüfungen fehl.

## Offen
- Nichts davon auf einem echten Android-Gerät gemessen.
- Das erste Öffnen eines Helden, dessen Maße noch nicht gemessen sind, kostet weiter einmal etwa 40–60 ms (4× gebremst, ≈ 10–15 ms ungebremst).
- Der Hall setzt nach dem ersten Tipp etwa 0,2 s später ein.
