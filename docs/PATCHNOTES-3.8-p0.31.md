# Patch 0.31 – Blitze über den ganzen Helden

**Behoben**
- Die roten Blitze der Stufe-14-Rüstung endeten auf Halshöhe. Sie waren absichtlich auf die Rüstung begrenzt. Jetzt laufen sie vom Bodenkreis bis über Kopf, Helm und Hörner und seitlich über Waffe und Aura. Jeder zweite Blitz wandert von unten nach oben.
- **Blitzruf:** Die Aufladeblitze an der Axt umspielen jetzt die ganze Figur (Boden bis über den Kopf, links bis rechts), gemessen an der echten Größe des Helden (auch mit Flügeln und Aura).

**Technik**
- Das Blitzfeld steht in `TIER_ARMOR[14].field`, die Figurenspitze wird einmal gemessen.
- `tests/blitz.js` misst jetzt am gezeichneten Helden (198 Prüfungen). Der Test schlägt auf dem alten Stand an (Spitze der Blitze 341 statt 295).

**Nicht geändert:** Kampfwerte, Spielstände, Balance.

**Auch behoben:** Die schwarze Rüstungsschicht der Stufe 14 begann am Hals und ließ unter dem Kopf eine harte Kante. Sie deckt jetzt die ganze Figur, auch Kopf und Helm.
