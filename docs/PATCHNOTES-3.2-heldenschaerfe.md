# Patch 3.2 – Schärfe der eigenen Helden im Kampf (Issue #2)

## Ursache
Die Held-Sprites (267×198 px) wurden im Kampf vom Browser auf etwa 0,7 verkleinert und an Bruchteil-Pixeln platziert. Gegner sind meist Code-Zeichnungen in voller Auflösung und wirken deshalb schärfer. Die Browser-Einstellung `imageSmoothingQuality='high'` ändert in Chromium nichts.

## Änderungen
- Eigenes Lanczos-3-Verkleinern einmal je Held und Größe (`heroSharp`, `draw.js`), LRU `HSC` (72 Einträge, in `guard.js`), Vorwärmen beim Kampfstart (`sharpWarm`).
- Zeichnen 1:1 auf ganzen Gerätepixeln (`c._d`, `drawHeroUnit`, `drawHero`, `ANIM.apply`).
- Lastabwurf-Schicht (`heroLayer`): feinerer Maßstab (1/24), gerundeter Ursprung.
- Körpergröße, Fußpunkt, Silhouette (±2 %), keine Krone, Rüstung und rote Augen unverändert. Keine Kampfwerte geändert.

## Messung (Handy 412×915, Geräte-Pixel-Dichte 2,75, headless Chromium)
- Fehler gegen Gleitkomma-Lanczos-Referenz: vorher 86–152, jetzt ≈3 (−98 %).
- Hochfrequenz-Energie: vorher 10–13 % unter der Referenz, jetzt gleich.
- Erstes Verkleinern je Größe: Median 5 ms (4× gedrosselt ≈ 18 ms), danach Cache (0,0004 ms). 12 Einträge ≈ 1,2 MB.
- Im Kampf keine Neuberechnung und keine neuen Objekte im Bild.

## Offen
- Nicht auf einem echten Android-Gerät gemessen.
- Pose-Verformung (≤ 2 %) verkleinert noch leicht nach.
- Zusammenspiel mit Issue #3 (Grafik-/Schärfe-Anpassung) steht noch aus.

Prüfung: `tests/heldenschaerfe.js`, in `tests/schnell.sh`.

## Nachmessung mit allen heutigen Helden (Doku)
Alle 36 Helden-Sprites (24 Helden plus Alchemisten, Fluchweber, Berserker, jeweils 267×198 px) liegen im Abstand 0,14 bis 1,15 zur Lanczos-Referenz (Grenze 8), ihre Detailschärfe ist ×1,58 bis ×1,74 höher als beim Browser-Weg, die Silhouette weicht höchstens 0,16 % ab. Keine Code-Änderung nötig. Nur im Headless-Browser gemessen, nicht auf einem echten Handy.
