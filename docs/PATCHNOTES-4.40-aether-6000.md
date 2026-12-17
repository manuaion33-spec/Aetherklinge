# Patch 4.40 – Der Äther ab Ebene 6000

Ab Etage 6000 führt der Endlose Turm in den **Äther**. Etagen, Themen, Belohnungen und Checkpoints bleiben die des Turms. Neu sind eine eigene Boss-Riege, Äther-Kreise und ein Übergangs-Tor. Keine neuen Bilder (`www/img` unverändert), keine neue Spielstand-Version, `versionCode` unverändert.

## Was neu ist
- **Dimensionsriss beim Betreten (2,7 s, per Antippen abkürzbar):**
  1. **Bruch (0–0,6 s):** Ein gezackter Raumriss reißt auf, Energie-Fäden und Mikro-Funken ziehen zur Bruchlinie.
  2. **Aufweiten (0,6–1,8 s):** Der Spalt öffnet sich mit Indigo-/Violett-Kern (Nebel, Sterne in drei Tiefen) und Cyan-/Türkis-Kanten mit Nebenrissen. Gold-/Weiß-Entladungen laufen die Ränder entlang, dazu aufsteigende Äther-Teilchen und ein Schockwellen-Ring.
  3. **Impuls (1,8–2,7 s):** Lichtsäule, Impuls-Ring und Blitz, dann blendet alles in den Kampf über.

  Das erste Antippen springt in die Ausblendung, das zweite beendet sofort. Flucht, Auto, Tempo und die Heldenkarten bleiben die ganze Zeit bedienbar. Das Tor erscheint nur beim Betreten des Äthers: neuer Einstieg ab Etage 6000 oder Schritt 5999 → 6000. Bei „Nochmal“, „Nächste Etage“ und Checkpoint-„Weiter“ im Äther erscheint es nicht.
- **Sechs Äther-Bosse, reihum auf den Boss-Etagen:**

  | Etage | Boss | Element |
  |---|---|---|
  | 6000 | Ilvarys, die Rissweberin | Äther |
  | 6010 | Kosmarr, der Sternenschmied | Licht |
  | 6020 | Umbrael, Schlund der Leere | Schatten |
  | 6030 | Chronyx, der Zeitenbrecher | Zeit |
  | 6040 | Zephiraal, der Himmelsspalter | Sturm |
  | 6050 | Solvarion, Kaiser des Äthers | Äther |

  Ab 6060 beginnt die Riege von vorn. Jeder Boss hat eine eigene Kennfähigkeit, drei benannte Phasen (75/50/25 %), ein eigenes Zeichen in Äther-Farben und einen Eintrag im Bestiarium.
- **Äther-Kreise:** je 60 Etagen ein Kreis (I ab 6000 … X ab 6540).
  - Höhere Kreise machen nur die Äther-Bosse stärker: Leben bis ×1,36, Angriff bis ×1,18, Phasen-Wucht bis ×1,135.
  - Helden-Werte und globale Deckel bleiben unverändert.
- **Faire Phasen:**
  - Jede Phase kündigt sich an („⚠ Fadenbruch“), bevor der Boss am Zug ist.
  - Der Zusatz einer Phase ist Schaden über Zeit oder Rüstungsbruch, nie Betäubung, für 2 Runden; mit Phasenwacht 1 Runde.
  - Ein zusätzlicher Leisten-Entzug beträgt höchstens 15 %.
  - Die **Phasenwacht** dämpft Schaden, Dauer und Entzug. Das **Ätherturm-Siegel** gilt im Äther weiter (höchstens +10 %).
- **Anzeige:**
  - Turm-Ansicht: Äther-Stil ab 6000 („✦ ÄTHER · KREIS I“), Ankündigung ab 5990 („✦ Äther in N Etagen“), Vorschau auf den Äther-Boss.
  - Kampf: Kampfleiste im Äther-Stil, Tönung mit ferner Rissnarbe, Boss-Vorstellung „— ÄTHER · KREIS I —“ mit Titel.
  - Boss-Leiste mit Name und Titel; Siegzeile mit Kreis und Zahl der Siege.

## Nebenbei behoben (Anzeige, betrifft alle)
- Turm-Ansicht auf 360×640: Die Knöpfe „Ab Etage …“ brechen bei vierstelligen Etagen nicht mehr in eine zweite Zeile um. Vorher rutschten „Team anpassen“ und „Ausrüstung“ unter die Navigation.
- Kampfleiste: „Runde N · Kein Rundenlimit“ bricht um, statt unter „Auto“ zu laufen; „Flucht“ passt in seinen Knopf.
- Sonder-Buffs (Turm-Sonder-Monster) liegen nicht mehr auf der Boss-Leiste, sondern darunter (eine bis drei Zeilen).

## Spielstand
- Neues Feld `save.twr.ae = {gate, k}`: ob das Tor schon gesehen wurde und die Siege je Äther-Boss.
- Alte Spielstände laden unverändert: Fehlt das Feld oder ist es kaputt, entsteht `{gate:0,k:{}}`.

## Speicher
- Der Riss nutzt nur einmal angelegte Puffer (Typed Arrays, 110 Teilchen, 4 Äther-Stöße) und fünf kleine vorgezeichnete Leuchtpunkte. Im Bild entstehen keine Objekte, Listen, Texte oder Verläufe.
- Gemessen in Chromium:
  - Aufgewärmt fallen etwa 5–10 KB je Bild an, nur durch das Verpacken von Kommazahlen in V8.
  - Im allerersten Riss nach dem Start, bevor V8 den Zeichner übersetzt hat, sind es bis etwa 75 KB je Bild. Das ist kurzlebig, und der Speicher wächst nicht: über 60 Risse bzw. zwölf Kämpfe bleibt er gleich.
- Auf einem echten Android-Gerät ist das nicht gemessen.

## Tests
- Neu: `tests/aether.js` (ohne und mit Browser, in `tests/schnell.sh`). Geprüft werden:
  - Schwelle 6000, Kreise, Riege und Reihenfolge, Stärke, Fähigkeiten, Phasen mit Phasenwacht und Deckeln.
  - Alle drei Phasen des Risses in Echtzeit, Abkürzen und Flucht.
  - Speicher des Risses.
  - Kein Tor bei „Nochmal“ und „Weiter“, alle sechs Bosse im Kampf, Layout bei 360×640, alte Spielstände.
- Angepasst: `tests/turm.js` und `tests/turm-weiter.js` akzeptieren den dritten, optionalen Parameter von `runTower(F,cont,from)`.

## Anzeige „Äther Ebene“ und Boss-Vorschau
- Ab Etage 6000 zeigt das Spiel „Äther Ebene k“ statt der Etagennummer (10 Etagen = 1 Ebene; 6000 = „Äther-Tor“, 6010 = „Äther Ebene 1 · Boss“). Betroffen: Turm-Ansicht, Einstiegsknöpfe, Belohnungen, Rangliste, Kampf-Titel und Banner, Siegfenster, Checkpoint, Abenteuer-Kachel. Etagennummern, Skalierung und Spielstand bleiben unverändert.
- „Nächster Äther-Boss“ zeigt jetzt immer den Boss nach der aktuellen Etage, nicht die aktuelle Ebene selbst.
- Die unteren Knöpfe („Team anpassen“, „Ausrüstung“) bleiben auch bei Ebene 635 und 609401 auf 360×640 über der Navigation: die Äther-Vorschau ist auf drei einzeilige Zeilen begrenzt, die Highscore-Zeile bricht nicht um.
- Tests: `tests/aether.js` (191 Prüfungen), `tests/stufen20.js` angepasst.
- Bekannt, nur Anzeige: Kreise (60 Etagen ab 6000) und Ebenen (10 Etagen ab 6001) laufen versetzt; die Boss-Etage 6060 gehört als „Äther Ebene 6 · Boss“ schon zu Kreis II. Werte und Spielstand sind davon nicht berührt.
