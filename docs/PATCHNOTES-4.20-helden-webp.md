# Patch 4.20: Heldenbilder als verlustfreies WebP

**Für Spieler**
- Die Illustrations-Helden laden etwas schneller und die App wird um rund 634 KB kleiner. Die Bilder sehen genau gleich aus (verlustfrei, Pixel für Pixel geprüft).

**Technik**
- 12 Dateien `www/img/h_<element>[_b].png` → `.webp` (1750 → 1116 KB). Auren, Skill-Atlas, Dorf- und Bossbilder sowie `bg_*.png` bleiben unverändert.
- `tools/helden-webp.py` wandelt um und prüft jede Datei Pixel für Pixel; `draw.js` ändert nur zwei Pfade; die Asset-Prüfung erlaubt PNG nur noch für `bg_*`.
- CLAUDE.md §70.
