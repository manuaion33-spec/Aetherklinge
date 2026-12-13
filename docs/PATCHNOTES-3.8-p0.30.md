# Patch 0.30 – Echte Blitze

**Neu**
- Blitze sehen jetzt aus wie Blitze: ein Hauptkanal mit Seitenästen, heller Kern, farbiger Saum.
- Sie flackern: dreimal kurz hintereinander, jedes Mal mit leicht anderem Weg, danach glüht der Blitz nach.
- **Blitzruf:** Die Axt lädt sich mit kleinen Entladungen rund um den Helden auf. Am Einschlag springen kurze Blitze über den Boden.
- **Stufe 14:** Rote Blitze auf der schwarzen Rüstung sind jetzt verzweigt und wechseln ihren Weg. Der Blitzruf eines Stufe-14-Helden ist rot.
- Kopf und rote Augen bleiben frei, es gibt keine Krone.

**Technik**
- Neue Datei `bolt.js`, feste Puffer, kein Zufallsgenerator des Browsers, keine neuen Objekte im Bild.
- `tests/blitz.js` (184 Prüfungen).

**Nicht geändert:** Kampfwerte, Spielstände, Balance.
