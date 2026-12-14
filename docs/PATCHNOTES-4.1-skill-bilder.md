# Patch 4.1: 15 Skill-Effektbilder (Issue #24)

## Neu
- **15 neue Effektbilder** (Kometen, Blitzschlag, Void-Wirbel, Klingenschub, Rauchsäule, Energiebogen, Feuerwolke, Flammenstoß, Energiekugel, Detonation, Kuppel-Entladung, Feuer-Void-Strahl, Giftschädel, Meteor, Sternenlicht) laufen bei Fähigkeiten zusätzlich zu den bestehenden Effekten.
- **Je Stufe passend und größer:** Kunst kleine Bilder, Meisterkunst größer und anders, Ultra am größten und auf alle lebenden Gegner (bis zu 5).
- **Hexenmeister (Zauberbuch):** dunkle Seelen-, Gift- und Void-Effekte, auch bei Schatten, Seuche, Äther und Zeit.
- **Assassine (Dolche):** Kunst als schneller Klingenschub in jedem Element.
- **Alchemist:** die Zuordnung (Gift, Gas, Detonation, Explosion) ist vorbereitet; im 24er-Roster gibt es noch keinen Alchemisten.
- Hain und Erde haben kein passendes Bild und behalten ihre bisherigen Effekte.

## Sauber dargestellt
- Kein schwarzer Kasten: die Quellbilder haben echte Transparenz, dunkle Ränder werden bereinigt, helle Bilder laufen additiv, dunkle normal.
- Bei Grafik „Sparsam“ gibt es keine Bilder, bei „Mittel“ kleinere.
- Fehlt der Atlas oder lädt er noch, läuft der Kampf ohne die Bilder weiter.

## Unverändert
Kampfwerte, Schaden und Wartezeiten; keine Krone, rote Augen und Figurengröße.

## Technik
- Neu: `tools/skillimgs.py` (Pipeline), `www/skillimgs.js` (Registry), `www/img/sk/skillfx.webp` (Atlas, ca. 128 KB), `www/skillimg.js` (Zuordnung), `www/skillimgfx.js` (Zeichnen, 10 feste Plätze, keine Neuanlagen im Bild).
- Test: `tests/skillimg.js` (78 Prüfungen). Nicht auf einem echten Android-Gerät gemessen.
