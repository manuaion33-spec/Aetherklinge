# Aetherklingen – Regeln für die Weiterarbeit

Dieses Spiel läuft als Web-Bundle (`www/`) in einer Android-WebView. Alles wird aus Code gezeichnet.
Diese Regeln gelten für jede Änderung. Sie sind aus gemessenen Problemen entstanden (siehe `tests/`).

## 1. Arbeit pro Bild
- Ruhige Ansichten (Start, Dorf, Portal, Team) zeichnen mit 30 fps (`ambStep` in `flow.js`). Neue ruhige Ansichten dort eintragen.
- Listen-Ansichten bauen nur neu, wenn sich Spielstand oder Filter geändert haben (`dirtyWrap` in `flow.js`).
  Wer eine Ansicht von etwas **außerhalb des Spielstands** abhängig macht (Filter, Datum, Bildgröße), muss das als `extra` angeben, sonst zeigt sie Veraltetes.
- Lange Listen mit `fillChunked` einfügen, nie mit einem einzigen `innerHTML` über hunderte Kacheln.
- Fenster mit Auswahl (z. B. Fusion) einmal aufbauen und bei Auswahl nur Klassen und Zahlen ändern (`fillChunked` mit `after` für später eingefügte Kacheln), nicht das ganze Fenster neu.
- Porträts nie für alle Kacheln sofort erzeugen: `PXL` als Platzhalter, `data-p`/`data-e` setzen, `lazyPortraits` erzeugt sie, wenn sie sichtbar werden.

## 2. Vorladen statt Ruckeln
- Alles Schwere (Porträts, Hintergründe, Sprites) vor dem Kampf im Leerlauf erzeugen (`warmTeam`, `warmStageArt`), nicht erst im Kampf.
- Hintergründe (`pbImg`) und Illustrationen (`loadArt`) werden erst bei Bedarf geladen.

## 3. Speicher (Android)
- Jeder neue Zwischenspeicher (`Map`/Cache) wird in `guard.js` mit Obergrenze eingetragen.
- Porträts sind WebP-Datenstrings (13 KB statt 88 KB als PNG). Keine großen Datenstrings ohne Grenze halten.

## 4. Spielregeln getrennt von Darstellung
- **Zeichenfunktionen (`draw*`) verändern keinen Spielzustand** (kein Gold, keine Leiste, keine HP, keine Belohnung).
  Spiellogik pro Bild gehört in `stepBattle` bzw. in die Kampf-Funktionen, nicht in `drawBattle`.
- Optische Zähler (Schütteln, Kamera, Effekte, Partikel) dürfen im Zeichner laufen.
- Prüfung: `tests/sim-unabhaengig.js` spielt dieselben Kämpfe mit und ohne Zeichnen. Beide müssen identisch enden.

## 5. Keine doppelte Logik, keine Zahlen verstreut
- Gleiche Berechnung an mehreren Stellen? In eine Funktion ziehen.
- Neue Schwellen und Größen (Grenzen, Zeiten, Blockgrößen) als benannte Konstante, wie `FLOW` in `flow.js` oder `GUARD` in `guard.js`.
- Kampf-Balance (Schaden, Werte, Raten) nur in eigenen, ausdrücklich dafür vorgesehenen Patches ändern.

## 6. Reihenfolge der Skripte
`data, abilities, story, rates, sonder, modes, roster, heldsprites, tbosses, sboss, gear, tower, ascend, village, vfxdata, pxstyle, aurasheets, auradata, tiers, wings, draw, elem3, sbossfx, villagefx, ascendfx, aurafx, wingfx, bolt, armorfx, layout, sonderfx, music, animfx, bossbar, bossbarfx, game, sfx2, skillfx, atkfx, vfx, legend, meta, world3, portal3, tierfx, guard, flow`.
`requestAnimationFrame(loop)` kann laufen, bevor spätere Skripte geladen sind: in `game.js` nur mit `typeof … === 'function'` auf spätere Dateien zugreifen.
Neue Dateien in `index.html`, im Bau-Skript und im Workflow eintragen.

## 7. Beschwörungsraten und Entwicklungsstufen (ab Patch 0.3)
- **Raten stehen nur in `rates.js`** (`SUMMON.weights`, ganze Zahlen, kein Fließkomma). `rollWeighted` würfelt über ganzzahlige Summen,
  `pullTier` enthält die Garantie. `rateCheck()` meldet, wenn die Summe nicht 1.000.000 ist. Raten nie an anderer Stelle nachbauen.
- **Stufen 1–14:** Name und Hauptfarbe kommen aus `TIER_CFG` (`tiers.js`) und werden in `RAR` übernommen. Eine Quelle.
- **Prestige-Stufen 10–14:** Daten und Auflösung (welche Schichten für Stufe, Element, Grafikstufe) in `tiers.js`, Zeichnen nur in `tierfx.js`.
  Schichten: `under` (dunkle Aura-Fläche, Boden-Lichtbalken `streak`, Bodensiegel mit Zacken), `mid` (Signature-Aufbau, Strömungs-Sicheln `flow`, Flügel, Heiligenschein, Krone/Wappen `crest`, hinter der Figur), `over` (Begleiter, nur Grafikstufe Hoch),
  `weapon` (Waffen-Saum `wfx`, Zungen entlang der Klinge; Hook in `weaponFx` für `h.r>=10`, ersetzt dort das alte Waffenglühen). `P.w` in `WPOS` ist der Waffentyp als Text, keine Breite.
  Hooks in `drawHero` nur für `h.r>=10`. Die alten Rückschichten (`highBack`/`highFront`) zeichnen ab Stufe 10 nichts mehr. Stufen 1–9 bleiben unberührt.
- **Unterscheidung:** Stufe = Form und Metallfarbe (Flügelart, Aufbau, Siegel, Heiligenschein), Element = Farbton von Aura, Flügelspitzen, Siegelkern und Begleitern.
  Jede Stufe hat einen eigenen Aufbau und ein eigenes Siegel (`tests/stufen.js` prüft, dass sie paarweise verschieden sind).
  Höhere Stufen bekommen **mehr und markantere Formen** statt nur Helligkeit: Siegel-Zacken (12: 6, 13: 16, 14: 24), Sicheln (2 → 5), Lichtbalken (0 → 11), Waffen-Zungen (2 → 6), eigene Krone/Wappen ab 11 und ein Spitzenstern an der Klinge ab 12. Scharfe Kanten (Splitter, Spitzfedern), keine weichen Lichtflecken.
- Alles Vorgezeichnete liegt im Cache `TSPR` (LRU, Limit `TLIM`, bei `GUARD` mit 8 MB und mindestens 40 Einträgen angemeldet, `TLIM` 160). Im Bild nur `drawImage`, nichts neu berechnen.
- **Kein additives Weiß** (`globalCompositeOperation='lighter'`) für Stufe 10–14: normal überblenden, dunkle Kontur (`pal.edge`), satte Farben. Höchstens 6 Begleiter.
  Prüfung: `tests/stufen.js`, `tests/raten.js`, `tests/faehigkeiten.js`.
- **Dämpfung (ab 0.20):** `TIER_CFG[t].soft` (`a` Deckkraft, `sat` Sättigung, 10: 0,7 → 14: 0,78) wirkt auf alle Prestige-Schichten (`p.sa` im Zeichnen, Entsättigen einmal beim Erzeugen in `tget(key,make,p.sat)`) und auf die Karten-Kacheln (`softHex` in `css()`). Steigerung über Formen, nicht über Farbdichte.
- Farben für `hexA()` immer als `#rrggbb` liefern (`hslHex`), nie als `hsl(...)`: `hexA` schneidet auf 7 Zeichen ab.

## 9. Fähigkeiten aus Bausteinen (ab Patch 0.4)
Anführer und aktive Künste nutzen **einen** Kern: `abilities.js` (`ABIL`, reine Daten + Rechnung, keine Zeichenfunktionen, kein DOM).
- **Daten statt Sonderfälle:** Ein Anführer ist eine Liste von Auren `{t:'aura',stat,v,to:{el,w,art,role},if:{…},sc:{from,per,max}}`. Eine Kunst ist die Vorlage ihrer Art (`ART_TPL`) plus Twists des Helden (`bonus` für mehr Schlagkraft bei erfüllter Bedingung, `extra` für Zusatzbausteine).
  Alte `h.lead`-Werte werden unverändert als erster Baustein übernommen. Neue Fähigkeit = neuer Eintrag in `SHOWCASE` (oder später in einer Datentabelle), kein neuer Code in `game.js`.
- **Bausteine (`op`):** `dmg` (foeT/foeAll/foeRand), `status`, `fx` (Wert-Effekt mit Dauer), `heal`, `gauge`, `shield`, `tbuff`. **Bedingungen (`if`):** `ABIL.CONDS` (hpLt, hpGt, tHpLt, tHpGt, foeSt, selfSt, el, weak, boss, w, art, role, foesN, turn, chain, er, allyLow, teamN). Unbekannte Bedingung = nie erfüllt.
- **Limits:** `ABIL.LIM` (6 Plätze je Einheit, höchstens 3 Stapel, Werte begrenzt). Stapelregeln je Effekt: `refresh` (Dauer erneuern), `replace` (Wert ersetzen), `add` (begrenzt stapeln).
- **Kampfeinbindung:** `makeHeroes` ruft `ABIL.applyAura` auf; `strike`/`gain` lesen nur `u.m` (fertig berechnete Faktoren, keine Allokation); `doArt` ruft `runArt/runStep` in `game.js` (Ausführung, Anzeige); Rundenende ruft `ABIL.tickFx`. Regeln und Zeichnen bleiben getrennt.
- **Echtzeit:** `ABIL.clock/advance/rtState/rtTick/canCast/cast/autoPick` sind der geprüfte, bildraten-unabhängige Takt (fester Schritt 1/30 s, Pause, Obergrenze für große dt). Das Spiel selbst bleibt rundenbasiert; der Takt ist die Grundlage für einen späteren Echtzeitmodus.
- **Tests:** `tests/faehigkeiten.js <www>` (ohne Browser), `tests/kampf-aequivalenz.js` (gleicher Kampf, gleicher Seed, alter gegen neuer Stand muss identisch enden).

## 10. Sonder-Kategorie (ab Patch 0.5)
Ungewöhnliche Waffen und neue Helden-Archetypen sind eine **eigene Kategorie** (`h.cat==='sonder'`, `h.arch`), die getrennt beschworen wird.
- **Daten und Regeln nur in `sonder.js`** (`SND`, ohne DOM, ohne Zeichnen): 6 Waffen (`SND.WEAPONS`, hängen sich in `WEAP`/`WK`/`WNEW['5.0']` ein, `sonder:1`), 6 Archetypen (`SND.ARCH`), 198 Helden (ids ab 866, eigener Zufallsstrom `rng(505050)`, die ids 0–865 bleiben unverändert),
  Tickets (`stk`), Kosten, Tausch (`exchange`), Willkommensgeschenk (`gift`), Raten (`SND.weights`, ganze Zahlen, Summe 1.000.000), eigene Garantie (`spity`), `pull(s,n,rnd)` (prüft Bestand, zieht ab, würfelt; `null` bei fehlenden Mitteln).
  Alle Zahlen stehen in `SND.cfg` und `SND.weights`, nirgends sonst.
- **Aufnehmen ins Inventar und Speichern macht das Spiel** (`summon()` in `game.js` ruft `gainHero`, danach `store`). `sonder.js` verändert nie `owned`.
- **Die Standard-Beschwörung bleibt unberührt:** `BYR` (Pools), Wochenwaffe (`WSTD`), Arena, Seelenbund (`bondOf`) und das Standard-Lexikon schließen Sonder-Helden über `h.cat` aus. `NH` (866) ist die Zahl der Standard-Helden, nicht `HEROES.length`.
  Wer eine neue Liste über `HEROES` baut, muss entscheiden, ob Sonder-Helden dazugehören (`SND.matches(h,'standard'|'sonder'|archetyp)`).
- **Fähigkeiten der Archetypen sind Bausteine** in `ABIL.ARCH` (`abilities.js`), keine Sonderfälle in `game.js`. Neuer Archetyp = Eintrag in `SND.ARCH` + Eintrag in `ABIL.ARCH`. `k:'@el'` bei `status` heißt „Status des eigenen Elements“. Bedingung `foeAnySt` = das Ziel hat irgendeinen Status.
- **Zeichnen der Waffen nur in `sonderfx.js`** (`EX.weapon.*`). Wichtig: `glow` ist auch eine globale Funktion; beim Entpacken von `X` den Wert als `gl=X.glow` nehmen, sonst wird die Funktion verdeckt.
- **Anzeige:** Sonderportal = sechster Reiter in `BANN` (`cur:'stk'`, Ticket-Symbol statt Juwel), Ticket-Leiste und Archetyp-Chips in `sonderInfo()`, Kategorie-Filter `#hqC`, „S“-Kennzeichen auf Kacheln, Lexikon-Chip „Sonder“. Keine Berechnung im Bildschirm-Loop.
- **Prüfung:** `tests/sonder.js <www>` (ohne Browser: Kategorie, Waffen, Bausteine, Tickets, Tausch, Pools, Garantie, Spielstand), dazu `tests/faehigkeiten.js`.
- **Balance:** Sonder-Helden nutzen dieselbe Werteformel wie Standard-Helden nach Rolle und Stufe. Wirkung und Zahlen der Archetyp-Bausteine nur in eigenen Balance-Patches ändern.

## 11. Große Helden im Menü platzieren (ab Patch 0.6)
Jede Ansicht, die einen Helden groß zeichnet (Heldenseite, Aufstellung, Portal-Altar, Startbild, große Porträts), nutzt **`layout.js` (`HLAY`)**. Keine eigenen Zahlen wie „150 breit, 124 hoch“ in Ansichten.
- **Echte Maße statt Annahmen:** Figuren sind je nach Stufe, Waffe und Grafikart 73–211 Einheiten hoch und bis etwa 230 breit (Flügel, Kronen, lange Waffen). `HLAY.box(h)` misst die Ausdehnung einmal pro Figur, Form, Grafikart, Qualität und Politur mit dem echten Zeichner
  (kleine Probefläche, jeder Zeitpunkt einzeln, dann vereinigt: übereinander gezeichnete blasse Spiegelungen würden sich sonst aufaddieren) und merkt sie sich. Danach nur Nachschlagen. Schwächeres als die Alpha-Schwelle `CFG.thr` (weiches Leuchten, Spiegelung) zählt nicht als Figur.
- **Reine Rechnung getrennt vom Zeichnen:** `fit` (größter Maßstab, mittig, unten verankert), `maxScale` (fester Fußpunkt), `coreScale` (Kopf und Rumpf unter einer Kante), `sig` (Änderungs-Zahl ohne Speicherzuteilung). Kein Zeichnen, kein DOM in der Rechnung.
- **Rechnen nur bei Änderung, nie pro Bild:** Jede Ansicht hat ein kleines Ergebnisobjekt (`DLAY`, `FLAY`, `HLY`, `ALAY`, `PLO`) und rechnet nur neu, wenn sich die `sig` ändert (Held, Form, Größe, Grafikart, Schildhöhe). Bildschirm-Maße (DOM) werden nur beim Neurechnen gelesen.
- **Bezugsfigur `REF`:** Kein Held wird größer als ein Schwertträger in derselben Fläche; nur Figuren mit mehr Ausdehnung werden kleiner. So bleibt die Körpergröße beim Wechsel ähnlich.
- **Speicher:** `HLAY.cache` ist ein LRU mit `CFG.lru` = 96 Einträgen und in `guard.js` angemeldet. Kann nicht gemessen werden, gilt das großzügige Ersatzmaß `FALL`.
- **Neue Ansicht mit großem Helden:** `HLAY.box(formOf(h,ev))` holen, Fläche und Ankerpunkt festlegen, `fit`/`maxScale` rufen, mit `sig` absichern, dann `drawHero`. In `tests/layout-ansichten.js` einen Prüfblock mit der freien Fläche ergänzen.
- **Prüfung:** `tests/layout.js <www>` (reine Rechnung, ohne Browser), `tests/layout-ansichten.js [URL]` (echte Ansichten in beiden Grafikarten: nichts abgeschnitten, nichts pro Bild neu gemessen; braucht Playwright und einen Server auf `www`).

## 12. Anführer-Regel (ab Patch 0.7)
Alle Zahlen stehen in `ABIL.LEAD` (`abilities.js`), die Bausteine in `leadOf(h)`; `game.js` rechnet nichts davon selbst.
- **Wer führt:** der erste besetzte Platz der Aufstellung (`ABIL.leaderId`, normal Platz 1). Wechsel gilt ab dem nächsten Kampf; im Kampf gibt es keinen Wechsel.
- **Wann es greift:** `makeHeroes` ruft `ABIL.applyAura` einmal je Held bei Kampfbeginn (Marke `u.la`: ein zweiter Aufruf ändert nichts). Die Aura ist in die Werte eingerechnet und hängt nicht an HP oder Leben des Anführers: wird er K.O., bleibt sie bis Kampfende. Bedingungen in Auren dürfen nur Dinge nutzen, die bei Kampfbeginn feststehen (`LEAD.static`: `teamN`, `er`); alles andere gehört in Kunst-Bausteine.
- **Team-Basis + Förderung:** Ein Anführer gilt grundsätzlich für das ganze Team (Baustein ohne `to`, `grp:'team'`). Gezielte Förderungen sind zusätzliche Bausteine mit Filter `to:{el,w,art,role,cat}` (`grp:'boost'`).
  Alter Element-Anführer `h.lead={t,v,el}` wird zu Basis (`LEAD.teamShare` = 50 % des Grundwerts) + Förderung (Rest): das Element bekommt wie früher den vollen Wert, alle anderen die Basis.
- **Rechnen:** Je Wert werden alle passenden Bausteine **addiert** (nicht aufmultipliziert), auf `LEAD.cap` begrenzt und genau einmal eingerechnet. Wer neue Bausteine ergänzt, rechnet damit in Summen, nicht in Produkten.
- **Skalierung:** `sc:{from,per,max}` je Baustein, Eingabe ist die wirksame Stufe des Anführers (`effR`). Alte Anführer skalieren ab ihrer Grundstufe mit +5 % je Stufe, höchstens ×1.5; auf der Grundstufe ändert sich nichts.
- **Anzeige:** `leadRows` (Heldenseite und Aufstellung: Team-Zeilen zuerst, dann Förderungen mit Gesamtwert), `leadText` (Lexikon, Langtext), `leadShort` (Kampfvorschau). Alle drei kommen aus denselben Bausteinen, nie eigene Texte pro Held.
- **Prüfung:** `tests/anfuehrer.js <www>` (ohne Browser: Team-weit, Förderung, Nicht-Doppelung, Skalierung, Grenzen, Wechsel/K.O., Anzeige), dazu `tests/faehigkeiten.js`.

## 13. Wirkungsstärke der Künste (ab Patch 0.8)
Schaden, Heilung, Debuffs und Schilde wachsen mit Entwicklungsstufe und Skill-Level. Alle Zahlen stehen in `ABIL.POW` (`abilities.js`), die Rechnung in reinen Funktionen; `game.js` ruft sie nur auf.
- **Kunstkraft:** `ABIL.pwr(er,kl)` = `(1+.18·(er-1))·(1+.06·(kl-1))`. Der Stufenanteil ist derselbe wie `art.p`, der Skill-Anteil derselbe wie `akl`; eine zweite Quelle für die Stärke gibt es nicht.
  Bis zur Referenz `POW.ref` (5★, Skill-Level 1) bleiben alle Werte wie vorher. Darüber wachsen die Effekte mit dem Überschuss, jeweils mit Obergrenze.
- **Schaden** wächst weiter über die Werte (Stufe, Level) und `art.p`/`akl` und ist unverändert.
- **Debuffs:** `dotMul` (Brand/Gift/Seuche, bis ×2,2), `markBonus('brk'|'aeth')` (Rüstungs-/Aetherbruch, Grundwerte +30 %/+20 %, bis +75 %/+50 %). Die Kunstkraft des Wirkenden wird je Ziel gespeichert (`x.sp[k]`, in `addSt(x,k,n,pw)`; nur Künste übergeben `pw`, Gegner und Waffentreffer nutzen die Grundwerte).
- **Schilde:** globaler Schild (`shield`, Kraft `shieldPw`): `shieldCut` (Grundwert −50 %, bis −75 %). Schildstatus `shld`: `shieldHits` (1 bis 3 Treffer, Zähler `h.shc`).
- **Heilung:** `healCalc` begrenzt den Heilanteil wie bisher auf 100 % der Max-HP; der Überschuss wird zu Regeneration (`reg`, 2 Runden, bis 15 % je Runde, in `tickSt`, nicht bei „Dürre“). `reviveFrac` und `ultHeal` wachsen mit der Kunstkraft (Grenzen 60 %). Der Angriffs-Buff hat jetzt eine Obergrenze (`buffCap`, 150 %).
- **Neuer Effekt = Funktion in `ABIL` + Konstanten in `POW`**, nie feste Zahlen im Kampfcode. Nichts davon darf im Zeichner (`draw*`) laufen.
- **Prüfung:** `tests/skalierung.js <www>` (ohne Browser: Grundwerte bis zur Referenz, nicht fallend über Stufen und Skill-Level, Obergrenzen, Heilung/Regeneration, keine Rechnung im Zeichner), dazu `tests/faehigkeiten.js`, `tests/anfuehrer.js` und `tests/kampf-aequivalenz.js` (Grundwerte unverändert).

## 14. Spielmodi als Daten (ab Patch 0.9)
Wächterprüfungen, Event-Inseln, Weltboss-Schwierigkeiten und Großjagden stehen als **Daten und reine Regeln in `modes.js`** (`MODES`, kein DOM, kein Zeichnen, kein Speichern).
`meta.js` startet nur den Kampf (`customStage`/`startBattle`), schreibt die Belohnung in `R` und speichert. Neue Prüfung, Insel oder Boss = neuer Dateneintrag, kein neuer Code.
- **Ladereihenfolge:** `modes.js` kommt **nach `sonder.js`**: die 5 neuen Event-Helden (Frost, Erde, Zeit, Aether, Seuche) bekommen die IDs 1064–1068, alle bisherigen IDs bleiben gleich (eigener Zufallsstrom `rng(909090)`).
  `NH` (866) bleibt die Zahl aus `data.js`; **für Zählungen im Lexikon `MODES.NSTD` und `!h.cat` nutzen**, nie `id<NH`.
- **Wächterprüfungen:** `MODES.TRIALS` (11, eine je Element). Die ersten sechs sind die bisherigen in gleicher Reihenfolge, weil `save.trial[i]` über den Index speichert: neue Prüfungen nur **hinten** anhängen.
  Muster als Bausteine (`MECH`, Anzeige), ausgeführt über `f.trial` im Kampf. Belohnung `trialReward(T,first)`, Belohnungs-Helden `trialPool(el)` (5★, Standard, ohne Event/Sonder).
- **Event-Inseln:** `MODES.ISLANDS` (eine je Element mit ihrem Event-Helden), `islOpen(woche)` = zwei Inseln je Woche, Fortschritt in `save.isl[k]` bleibt über die Wochen. Meilensteine `ISL.ms`: Held auf Grundstufe, später **direkt in höheren Entwicklungsstufen** (`tier`, vergeben über `gainHero(h,tier)`; `R.heroTier` in `grant`). Gesperrte Etappe über `need` (Mindest-Spielstufe).
  Die alte Wochen-Event-Insel (`runEvent`, `save.evc`) bleibt unverändert daneben.
- **Weltbosse (ab 0.10):** `MODES.WB_DIFF` (Leicht, Normal, Schwer, Albtraum) mit Faktoren für Stufe (`L`), HP (`hp`) und Belohnung (`rw`) und Freischaltung (`need`). **Normal ist der bisherige Weltboss** (`save.wb`, Formeln exakt wie vorher), die anderen Grade haben eigenen Fortschritt in `save.wbs[k]`; der Kampf liest den Stand über `sd.wbS`. Versuche pro Tag gelten für alle Grade zusammen. Seit 0.11 ohne Rundenlimit (siehe §15). `WB_BOSSES`: die drei bisherigen zuerst, dann je ein Boss der neuen Elemente.
- **Großjagd (ab 0.10):** `MODES.GIANTS` (Wochen-Riese, `giantOf(woche)`), Größe `sz` (höchstens `GIANT.szMax` = 1,6) wird in `mkFoe` zu `f.sz` und in `foePos` in den Maßstab eingerechnet; Riesen rücken über `GIANT_X` zur Mitte. Die Bühne zoomt über `sd.camZ` heraus (Kamera im Zeichner, optischer Zähler). Punkte `giantParts/giantScore`, Beute-Stufen `giantTier/giantLoot`, Wochenziele einmalig über `giantNewMs` (`save.gh`). Ablauf und Endfenster wie die Bestienjagd (`sd.hunt`, `sd.endModal`).
- **Prüfung:** `tests/modi.js <www>` (ohne Browser: IDs, je Element genau ein Eintrag, alte Prüfungen unverändert, Belohnungen, Wochenwechsel, Meilensteine und Sperren, Weltboss-Grade mit „Normal“ wie bisher, Riesen-Größen, Punkte und Beute, Einbindung).

## 15. Bosskämpfe ohne Limit (ab Patch 0.11)
Ein Kampf mit Boss (Weltboss, Bestienjagd, Großjagd, Prüfungen, Inseln, Hauptstufen-Bosse) hat **kein Runden- und kein Zeitlimit**. Er endet nur durch Sieg (alle Gegner besiegt), Niederlage (alle Helden gefallen) oder Rückzug.
- **Eine Stelle entscheidet:** `MODES.turnCap(sd)` (`modes.js`). Für Boss-Stufen (`isBossStage`: `sd.wb`, `sd.hunt` oder ein Gegner mit `boss` in irgendeiner Welle) ist das Ergebnis 0, auch wenn ein `turnLimit` mitkommt. `startBattle` rechnet es einmal in `sd.capN`; das Rundenende prüft nur `sd.capN`. Nie `sd.turnLimit` direkt lesen.
- **Kämpfe ohne Boss** dürfen weiterhin ein `turnLimit` haben (`timeUp` wie bisher).
- **Ergebnis ohne Sieg:** Weltboss, Bestienjagd und Großjagd setzen `retreat:true` und `sd.endModal`: bei Niederlage oder Rückzug wird der Schaden gewertet (Weltboss-HP bleiben, Jagd-Punkte zählen). Der Rückzug-Dialog sagt das.
- **Tempo statt Restrunden:** `MODES.speedLeft(turn,par)` mit `GIANT.par` (8) und `HUNT.par` (6) ersetzt die alten „übrigen Runden“ im Sieg-Bonus.
- **Anzeige:** Einzelne Boss-Begegnungen zeigen „Runde N · Kein Rundenlimit“ (`sd.bossOpen`), mehrwellige Stufen weiter „Welle x/y“.
- **Lange Kämpfe:** Status (`u.st`, `u.sp`) und Effekt-Plätze (`u.fx`) sind begrenzt, Gegner höchstens 4. Neue Listen, die pro Runde wachsen könnten, brauchen eine feste Obergrenze.
- **Prüfung:** `tests/boss-ohne-limit.js <www> [Port]` (ohne Port: Regel, Tempo-Bonus, Quelltext; mit Port und Playwright: 30 echte Runden je Modus ohne Abbruch, Ende nur durch Sieg/Niederlage/Rückzug, Speicher stabil; Kampf ohne Boss mit Limit endet weiter durch das Limit).

## 16. Effekt-Matrix für Künste (ab Patch 0.12)
Element- und typgerechte Pixel-Effekte für Schaden, Heilung, Schwächung und Schilde. **Daten in `vfxdata.js` (`VFXD`), Zeichnen in `vfx.js` (`VFX`).**
- **Matrix:** 4 Effekt-Typen (`TYPE`: Richtung, Phasen, Ring-Art, Schwerkraft) × 11 Elemente (`EL`: Palette mit 4 Farben `#rrggbb` dunkel→hell, Pixel-Form `px`, Bewegung `mv`, Glyphe) × 5 Ausbaustufen (`LV`). Jede Form, Bewegung, Glyphe und Palette gibt es nur einmal. Alle 220 Pläne werden beim Laden berechnet (`PLAN`), danach nur `plan(t,e,l)`.
- **Stufe:** `VFXD.level(er,kind)` = 1 + Entwicklungsstufe (ab 5★/8★/11★ je +1) + Kunstart (Signatur/Meister +1, Ultra/Legendär +2), höchstens 5. Höhere Stufe = **neue Schichten** (Glyphe, zweite Welle, Krone, mehr Ringe, Splitter), nicht nur mehr Teilchen.
- **Logik meldet nur:** `vfxE(typ,held,ziel)` in `game.js` → `VFX.emit(typ,element,stufe,quelle,ziel)`. Das schreibt in einen festen Ereignis-Ring (`BUDGET.events` = 32, Überlauf überschreibt das älteste). Meldestellen: `runStep` (dmg, status, heal, shield), Status aus Kunst-Treffern in `hitFoe` (nur Künste übergeben `o.st`), `doUlt`. `artKind` sagt, welche Kunstart gerade läuft.
- **Zeichnen nur im Zeichner:** `VFX.draw(c,bdt)` in `drawBattle` (nach den alten Effekten, vor `SKX.over`). `step` liest die Ereignisse, startet Quellen und bewegt Teilchen. **Kein Math.random** (eigener xorshift), kein Spielzustand, Positionen über `heroPos`/`foePos` nur beim Start einer Quelle.
- **Pools mit fester Größe** (einmal beim Laden angelegt): Teilchen `BUDGET.pool` (320/200/96 je Grafikstufe), Formen `shapes` (48/32/16), Quellen `emitters` (12/8/4). Was nicht passt, wird verworfen und gezählt (`stats()`), nie gestaut. Zwischen den Markierungen „BILD-SCHLEIFE“ in `vfx.js`: kein `new`, keine Pfeilfunktion, kein `push/filter/map/slice`, kein DOM. Entfernen durch Tauschen mit dem letzten Eintrag.
- **Speicher:** Glyphen (11 kleine Pixelbilder) in `VFX.VGLY`, in `guard.js` als „Effekt-Glyphen“ angemeldet. `VFX.reset()` bei jedem Kampfstart.
- **Neues Element oder neuer Typ:** Eintrag in `VFXD.EL`/`TYPE` (+ Glyphe in `GLY` in `vfx.js`), kein Sonder-Code. `tests/effekte.js` prüft Eindeutigkeit und Vollständigkeit.
- **Prüfung:** `tests/effekte.js <www>` (ohne Browser: Zuordnung aller Elemente und Typen, Stufen-Skalierung, Ablauf bis alles frei ist, Budgets je Grafikstufe, Pools ohne neue Objekte, kein Math.random, Trennung Logik/Zeichnen, Ladereihenfolge).

## 17. Endloser Turm und Ausrüstung bis Stufe 14 (ab Patch 0.13)
Regeln als Daten und reine Funktionen: **`gear.js` (`GEAR`)** für Ausrüstung, **`tower.js` (`TOWER`)** für den Turm. Kein DOM, kein Zeichnen, kein Spielstand, kein Math.random. `meta.js` startet Etagen und schreibt Belohnungen, `game.js` liest die Kampf-Faktoren.
- **Ausrüstungsstufen 1–14** wie die Helden (Name/Farbe aus `RAR`). Stärke `GEAR.MUL[r]`; Stufe 1–5 = `1+0,25·(r−1)` wie bisher, **alte Teile rechnen exakt gleich**. Obergrenzen je Teil `GEAR.CAP`, für alle Teile zusammen `GEAR.TOT`.
- **Neue Teile sind Bausteine** in `GEAR.NEW` (Heilung `heal`, Schild `shld`, Debuff `dot`, Tempo `spd`, Krit-Schaden `crd`, Element `elem`), eingehängt in `ITEMS` mit `g:1`. `makeItem` (Story, Schmiede) würfelt **nur alte Teile** (`!ITEMS[k].g`); neue Teile kommen aus dem Turm. Neues Teil = Eintrag in `GEAR.NEW` + Symbol in `itemURL` (`draw.js`).
- **Kampf:** `makeHeroes` setzt einmal `u.gx=GEAR.fxOf(eqBonus(id))` (ohne neue Teile das gemeinsame `GEAR.NEUTRAL`, keine Zuteilung). Wirkung nur über die bestehenden Multiplikatoren: Heilung als Faktor auf `akl` in `healCalc`, Schild auf `shieldPw`, Debuffs auf `pw` in `addSt`, Krit-Schaden im Krit-Faktor von `strike`, Tempo als Startleiste. Die Grenzen aus `ABIL.POW` gelten weiter.
- **Aufwerten:** `GEAR.upgraded(it)` (neues Objekt, eine Stufe höher, höchstens 14), Kosten `upCost` (Turm-Splitter `save.twr.tsp`) und `upDust`. Das Spiel übernimmt das Ergebnis mit `Object.assign` und speichert.
- **Turm:** Etagen ohne Ende. Thema je 10 Etagen (`TOWER.THEMES`, eins je Element), Gegnerstufe `level(F)` (bis 100 wie bisher `6+5·F`, danach langsamer). **Jede 10. Etage ist Boss-Etage und Checkpoint**; Boss-Etagen laufen über die Bosskampf-Regel (§15, kein Rundenlimit).
- **Checkpoints:** `save.twr={best,ms,tsp,dn,runs}`. Einstieg nur auf Etage 1, nach einem erreichten Checkpoint (11, 21, …) oder am Bestwert+1 (`starts`/`canStart`), kein Direkteinstieg auf Boss-Etagen unter dem Bestwert. Meilenstein (`ms[F]`) einmal je Checkpoint mit garantiertem Teil der höchsten Etagen-Stufe (`maxTier`: 4 → 9 auf Etage 100 → 14 ab Etage 200). Alte Spielstände: `migrate(save.twr, save.tower)`, verpasste Meilensteine sind nachträglich abholbar.
- **Nach dem Sieg** liefert `TOWER.clear(st,F,mk)` die Belohnung als Daten; nach einer Checkpoint-Etage folgt die Checkpoint-Pause (`openTowerCP`: Weiter, Team, Ausrüstung). **Deterministisch:** Zufall nur über `rng(TOWER.seedOf(F, st.dn))`, `dn` zählt mit.
- **Reset:** Jede Etage ist ein eigener Kampf über `startBattle` (setzt Kampfzustand, `VFX.reset()`, Konfetti/Kristalle zurück). Neue Turm-Zustände, die über Etagen hinweg leben, gehören in `save.twr`, nie in Kampfvariablen.
- **Anzeige:** Inventar mit Stufenname auf jeder Kachel, Filter „Legendär+“ (ab 5) und „Prestige 10–14“, Prestige-Rahmen ab 10 (Kachel-Glanz, Zackenkranz im Symbol). Symbole liegen im begrenzten `ICACHE` (Schlüssel Teil+Stufe+Element).
- **Prüfung:** `tests/turm.js <www> [Port]` (ohne Port: Etagen, Bosse, Checkpoints, Belohnungen, Stufen bis 14, Werte, Aufwerten, Bausteine mit Effekt-Grenzen, Spielstand-Reparatur, Quelltext; mit Port: echte Etagen 1–11, Checkpoint-Pause mit Team- und Ausrüstungswechsel, Reset je Etage, Boss-Etage 25 Runden ohne Abbruch, alter Spielstand, Inventar-Filter).

## 18. Sprite-Bosse aus Bildern (ab Patch 0.14)
Bosse aus gelieferten Pixel-Bildern (Greifenritter, Gezeitengeist, Rotmantel-Ritter). **Daten und Zugregeln in `sboss.js` (`SBOSS`), Zeichnen nur in `sbossfx.js` (`SBR`).**
- **Bilder:** WebP in `img/` (`boss_*.webp`). Atlas mit fester Bildgröße `fw×fh`: Zeilen je Animation (`row`, z. B. Greifenritter 5×8) oder Raster (`grid`, `cols`, z. B. Geist 4×3 = 12). Fußpunkt `ax/ay` im Einzelbild, Blickrichtung `face` (1 = schaut nach rechts, wird gespiegelt), Größe `h` auf der Bühne.
  Schwarzer Hintergrund wird **vor** dem Einbinden transparent gemacht (Randfüllung nur, wenn der Rand deckend schwarz ist; halbtransparente Konturen bleiben).
- **Takt:** `SBOSS.frame(t,anim,zeit)` (Schleife oder bleibt auf dem letzten Bild), `dur` = Bilder/Bildrate. Einzelbild-Bosse bewegen sich prozedural (`proc`: Atmen, Schweben, Vorstoß `lunge`, Neigung).
- **Züge sind Daten:** je Boss 4 Züge (Angriff, Spezial, Wuchtschlag, Abwehr) mit `mul`, `all`, `st/stP`, `splash`, `drain`, `heal`, `shield`, Animationsfolge `seq`, Effekt-Typ `fx`. Reihenfolge `cycle`, unter 50 % HP `rage`.
  `SBOSS.plan(t,zug,L)` rechnet die Effekt-Multiplikatoren über `ABIL.pwr`/`ABIL.shieldCut` (Schild −50 % bis −75 %, Heilung höchstens 20 %, Status-Kraft `pw`). Keine eigenen Zahlen im Kampfcode.
- **Kampf:** `mkFoe` setzt `f.sb`; `planIntents` wählt den Zug (`f.sbMv`, Schild `f.sbCut`); `enemyTurn` ruft `sbossTurn` (game.js) für Ablauf, Schaden, Status und `VFX.emit`. `f.sbA/f.sbT` sind nur optische Zähler für den Zeichner.
- **Zeichnen:** `drawFoe` fragt zuerst `SBR.has`; solange das Bild lädt, zeichnet die Ersatzfigur `fb`. Zwischen Laden und Zeichnen keine neuen Objekte (`tests/sprite-bosse.js` prüft den Quelltext). Porträts werden erst nach dem Laden in `FCACHE`/`MFC` gemerkt.
- **Einbindung:** Turm-Thema Licht (Sonnensaal) hat den Greifenritter als Boss, die Bestienjagd bietet neben der Wochenbestie alle Sprite-Bosse zur Wahl (`HUNT_SB`, `save.hunt.sel`). Jagd-Regeln wie §15 (kein Rundenlimit, Wertung bei Niederlage/Rückzug).
- **Speicher:** `SBR.IMG` in `guard.js` („Sprite-Bosse“). Vorladen über `warmStageArt`.
- **Neuer Sprite-Boss:** Bild nach `img/`, Eintrag in `SBOSS.DEF` (Sprite-Maße, Animationen, Züge), Test-Erwartung in `tests/sprite-bosse.js` (`ATL`). Kein neuer Code in `game.js`.
- **Prüfung:** `tests/sprite-bosse.js <www> [Port]` (ohne Port: Daten, WebP-Maße, 8 Bilder je Animation, 4×3-Raster, Takt, Zugfolge, Multiplikatoren, Jagd/Turm ohne Limit, Quelltext; mit Port: transparenter Rand, echte Jagd je Boss über 12+ Runden mit allen Zugarten, Wut-Muster, Status, Ende nur durch Niederlage mit Wertung, Speicher stabil).

## 19. Aetherdorf mit 5 Gebäuden (ab Patch 0.15)
Rein optisch: keine neue Spielmechanik, die Gebäude öffnen dieselben Fenster wie vorher. **Anordnung und Takt in `village.js` (`VIL`), Zeichnen nur in `villagefx.js` (`VILFX`).**
- **Bilder:** `img/vil_*.webp` (Schmiede und Turm als Sheets mit 12 Bildern, Werkstatt/Stall/Schatzhaus als Einzelbilder). Fußpunkt `ax/ay` = Mitte der unteren Spitze der Grundfläche, Bildrate `fps`.
- **Anordnung:** Entwurfsraum 400×640 (`CFG.DW/DH`), Plätze `SLOTS` mit Zone (`kern` Schatzhaus hinter dem Dorfplatz, `handwerk` Schmiede mit Rauch im Osten und Werkstatt im Südwesten, `rand` Ilaras Turm im Westen und Trainingshalle im Südosten).
  Mindestabstand der Grundflächen `CFG.gap`, Isometrie 2:1 (`CFG.depth`), Tiefenfolge nach dem Fußpunkt (weiter unten = weiter vorn). Maßstab passt den Entwurfsraum in den Bildschirm (höchstens `CFG.maxS`), nichts ragt über den Rand.
- **Rechnen nur bei Größenänderung:** `VIL.newLayout()` einmal, Neuberechnung nur, wenn sich die Fläche ändert. In der Bild-Schleife nur `drawImage`/`fillRect`, keine neuen Objekte.
- **Speicher:** `VILFX.IMG` („Dorf-Gebäude“) und `VILFX.VBG` („Dorf-Hintergrund“) in `guard.js`.
- **Neues Gebäude:** Bild nach `img/`, Eintrag in `ASSETS` und `SLOTS`, Abstände und Tiefenfolge prüft `tests/dorf.js`.
- **Prüfung:** `tests/dorf.js <www> [Port]` (ohne Port: Bilder, Takt, Abstände, Ränder, Tiefenfolge, Quelltext; mit Port: echte Ansicht auf Handy- und Tablet-Größe, Treffer, Speicher).

## 20. Turm-Bosse aus Bildern (ab Patch 0.16)
Beliebig viele Boss-Bilder ohne neuen Kampfcode. **Quelle `assets/turm-bosse/` (+ `bosse.json`), Werkzeug `tools/turm-bosse.py`, Registry `tbosses.js` (`TBM`, erzeugt, nicht von Hand ändern), Vorlagen und Züge in `sboss.js`, Zeichnen in `sbossfx.js`.**
- **Werkzeug:** stellt deckend schwarzen/weißen Hintergrund vom Rand her frei (nur mit dem Rand verbundene Pixel), schneidet zu, verkleinert auf höchstens 256, speichert verlustfreies WebP nach `img/tb/<k>.webp`, misst Fußpunkt `ax/ay` (Schwerpunkt des unteren Fünftels). Element, Kampfart (`arch`), Name (`noun`) und `royal` aus dem Dateinamen, Abweichungen aus `bosse.json` (`aktiv:false` schaltet ab). Gleiche Eingabe = gleiche Ausgabe; Bilder ohne Quelle werden entfernt.
- **Vorlagen:** `SBOSS.ARCH` (11 Kampfarten: Größe, Schweben, Bewegung `proc`, Ersatzfigur `fb`, Verteidigung, 4 Züge). `'@el'` = Status des eigenen Elements (`elSt`, aus `ELST`), `S·` = Wortstamm des Elements (`EW`). Spezialzüge beginnen mit `windup` (Ausholen mit Elementring). Werte normal wie die Themen-Bosse (`TBC`: HP/Angriff werden in `mkFoe` ohnehin auf Boss-Maß gebracht), königlich ×1,15 Größe und ×1,08 Schlagkraft.
- **Namen** entstehen beim Laden (Wortstamm + Name, eindeutig), Anzeige über `FOES[k].nf` (Kampf, Bestiarium). Bestienjagd bietet weiter nur die gezeichneten Sprite-Bosse (`SBOSS.HAND`).
- **Turm:** `TOWER.bossOf(F)`: auf Boss-Etagen in Runde 0 (Etage 1–110) der Themen-Boss wie bisher, danach reihum aus `SBOSS.byEl(el)`. `TOWER.wardOf(F)`: **Etagenwächter auf jeder Etage x5** (Bild-Boss des Themen-Elements, `CFG.ward.hpm` = 60 % HP, kein Checkpoint, normale Etagen-Belohnung). Beide laufen über die Bosskampf-Regel (§15).
- **Zeichnen:** neue prozedurale Bewegungen `windup` (zurücklehnen, Ring und 8 Strahlen, Aufladen), `move` (Anlauf), `jump` (Strecken), `sq` (Wabern), `kb` (Rückstoß bei Treffer). Klingen-Glanz nur mit `proc.glint` (Rotmantel). Weiter keine neuen Objekte in der Bild-Schleife.
- **Speicher:** Bilder liegen in `SBR.IMG` (guard, 6 MB ≈ 24 Bild-Bosse). Das Bestiarium zeigt Bild-Bosse als Bilddatei (`foeURL` → `spr.src`, `loading="lazy"`), ohne Leinwand und ohne `SBR`.
- **Neue Bilder:** siehe `assets/turm-bosse/LIESMICH.md`. Neue Kampfart = Eintrag in `KINDS` (Werkzeug) und `SBOSS.ARCH`.
- **Prüfung:** `tests/turm-bosse.js <www> [Port]` (ohne Port: Werkzeug mit Testbildern, Registry gegen Bilder, kein Hintergrund-Rest, Vorlagen/Züge/Multiplikatoren, Turm-Rotation und Wächter, Quelltext; mit Port: echte Wächter- und Boss-Etage, Ausholen, Ende durch Sieg, Bestiarium ohne Kampfspeicher). Braucht python3 mit Pillow/numpy/scipy.

## 21. Aufstieg über Stufe 14 (ab Patch 0.19)
Für jeden Helden, der Entwicklungsstufe 14 erreicht hat: Ränge I–V (Erwacht, Entfesselt, Erhaben, Unsterblich, Apex). **Regeln und Zahlen in `ascend.js` (`ASC`), Zeichnen nur in `ascendfx.js` (`ASCFX`).**
- **Spielstand:** `save.owned[id].asc` (0–5, fehlt = 0) und `save.akern` (Aufstiegskerne). `ASC.migrate` beim Laden repariert ungültige Werte; alte Spielstände laden unverändert. Stufe-14-Helden ohne Rang rechnen exakt wie vorher (`ASC.statMul(0)=1` usw.).
- **Aufsteigen:** `ASC.check/apply` (Stufe 14, Max-Level, Kerne, Gold, Essenz des Elements), Kosten `ASC.COST`. Das Spiel zieht ab und speichert (`openAscend` in `meta.js`); `ascend.js` ändert nie den Spielstand.
- **Boni (`ASC.B`, Index = Rang):** Werte (`stat`, bis +25 % in `stats()`), Kunstkraft über `u.kl` (`kl`, +1 je Rang: wirkt über `ABIL.pwr` auf Schaden, Heilung, Debuffs, Schilde, **alle Grenzen aus `ABIL.POW` gelten weiter**), Startleiste (`gauge`), Element-Synergie (`syn`, je weiterem Teamhelden gleichen Elements, höchstens `synMax`), Effektstufe (`vfx`, +1 auf `VFXD.level`, höchstens 5).
- **Überladung (Rang IV–V):** `ASC.tick(u)` am Rundenende lädt `u.ov`; bei 100 startet sie für `ovDur` Runden (`u.ovT`) mit `ovDmg` mehr Schaden in `strike` und `ovGauge` Leiste. Deterministisch, gefallene Helden laden nicht.
- **Kerne:** `ASC.SRC` und `core*`: Turm-Boss-Etagen ab 100 (Erstbesteigung), Weltboss Schwer/Albtraum (Teilnahme ab 5 % Schaden, mehr beim Sieg), Bestienjagd (Sieg), Großjagd (ab Beute-Stufe 3). Belohnung als `R.akern` über `grant`.
- **Zeichnen:** `ASCFX.under` (Bodensiegel, je Rang mehr Schichten: Ring, Zacken, Innenring, Hexagramm, 12-Stern, Rauten), `over` (Lichtsäule, Teilchen), `frame` (Teilchen einmal je Bild). Siegel und Säulen vorgezeichnet im LRU `ASCFX.SEAL` (`CFG.lim` = 16, in `guard.js` „Aufstieg-Siegel“), Teilchen in einem festen `Float32Array` (`CFG.pool`). Zwischen „BILD-SCHLEIFE“-Markierungen keine neuen Objekte. Nachbild nur in der Überladung und nur auf Grafikstufe Hoch.
- **Anzeige:** Knopf „◆ Aufstieg“/„◆ Apex“ und Reiter „Aufstieg“ auf der Heldenseite (`ASC.rows`), Rang-Abzeichen auf der Kampfkarte, Klasse `ovl` während der Überladung.
- **Balance:** Alle Zahlen nur in `ASC.B`, `ASC.COST`, `ASC.SRC` ändern.
- **Prüfung:** `tests/aufstieg.js <www> [Port]` (ohne Port: Ränge, Kosten, Prüfung, Boni, Überladung, Kerne, Spielstand, Quelltext; mit Port: Heldenseite, 5× aufsteigen, Kampf mit Überladung, Cache und Pool).

## 23. Entwicklungs-Auren aus Sprite-Sheets (ab Patch 0.20)
Auren hinter dem Helden ab Stufe 5 aus dem Effekt-Pack (17 Effekte). **Quelle `assets/auren/` (`<effekt>_{behind,front,glow}.png`, 8×4 Bilder à 516 px), Werkzeug `tools/auren.py`, Atlas-Maße `aurasheets.js` (`AUS`, erzeugt, nicht von Hand ändern), Regeln `auradata.js` (`AURA`), Zeichnen `aurafx.js` (`AURFX`).**
- **Werkzeug:** legt die Schichten zusammen (hinten voll, vorne `FRONT_A`, Leuchten `GLOW_A`), macht dunkle, trübe Pixel durchsichtig (`DARK`), nimmt jedes 2. Bild (16), schneidet auf die gemeinsame Ausdehnung zu, Höhe 112, 4×4-Atlas als WebP nach `img/au/`. Misst je Atlas die Mitte (`cx` = Alpha-Schwerpunkt waagrecht, `cy` = Mitte des Inhaltsbands, Zeilen ab `ROW_MIN`) und die halbe Höhe `hh`. Bricht ab, wenn deckend schwarze Pixel bleiben. Aufruf `python3 tools/auren.py assets/auren www`.
- **Stufen (`AURA.STAGES`):** 5 Runen-Siegel, 6 Puls-Wellen, 7 Mond-Orbit, 8 Gyroskop (ruhige Basis), ab 9 die Element-Aura (`AURA.EL`, eine je Element), 10–14 Element-Aura + eine ruhige Zweitschicht (Siegel, Orbit, Gyroskop, Sternenfall), die mit der Stufe wächst. Höchstens 2 Schichten, **alle hinter dem Helden**. Überladung (Aufstieg IV–V) ersetzt die Zweitschicht auf 14 durch Seraph-Strahlen.
- **Zentrierung:** Jede Schicht liegt mit ihrer Mitte (`cx/cy`) auf der **Körpermitte** des Helden (`AURA.CFG.TY` Einheiten über dem Fußpunkt), Größe = `CFG.R`·`sz`/`hh` (gleich große Auren, Wachstum konzentrisch um die Mitte). Nie am Fußpunkt `ax/ay` ausrichten: sonst sitzen Kugeln über dem Kopf und Säulen neben dem Helden.
- **Element-Farben ohne doppelte Texturen:** Sheets ohne eigenes Element (`AURA.OWN`) werden einmal je Element umgefärbt (Farbverlauf aus `VFXD.EL[el].pal`, gedämpft mit `CFG.tintMix`, `AURFX.lut`), gemerkt im LRU `AURFX.TINT` (`CFG.lim` = 10). Zeit nutzt das umgefärbte Gyroskop.
- **Grafikstufen:** Hoch = alle Schichten mit 12 fps, Mittel = nur Hauptschicht mit 8 fps, Sparsam = Standbild, etwas blasser. Alles vorab in `TAB` berechnet; im Bild nur `AURA.layers` (eingefroren, keine Zuteilung).
- **Zeichnen:** `AURFX.under` in `drawHeroUnit` (vor `ASCFX.under`) und auf der Heldenseite, zwischen „BILD-SCHLEIFE“-Markierungen keine neuen Objekte. Vorladen über `AURFX.warm(heroes)` in `makeHeroes`. Caches „Auren“ und „Auren-Farben“ in `guard.js`.
- **Neue Aura:** Schichten nach `assets/auren/`, Werkzeug laufen lassen, Eintrag in `STAGES` oder `EL`.
- **Prüfung:** `tests/auren.js <www> [Port]` (ohne Port: Stufen, Elemente, Zentrierungsdaten, Prestige-Dämpfung, Takt, Atlanten mit Pillow, Umfärben, Grafikstufen, Quelltext; mit Port: gemessene Mitte jeder Aura auf der Körpermitte, Kampf mit Stufen 5–14, Held bleibt sichtbar, Zeichenzeit, LRU, Heldenseite).

## 24. Flügel, Rüstung, Skill-Kurven, Vielfalt (ab Patch 0.21)
- **Seit 0.21 gilt für Stufe 10–14 nur noch `seal` + `aura`** (Sparsam: `seal`). Keine Krone, kein Heiligenschein, kein Wappen (`crest`), keine Signature-/Strömungs-/Flügel-/Orbit-/Waffensaum-/Lichtbalken-Schichten mehr; was §7 dazu sagt, ist überholt. Über dem Kopf (`NOTOP` in `draw.js`) wird nichts aufgesetzt.
- **Flügel:** Regeln in `wings.js` (`WING`, ab Stufe `CFG.from` = 8, ab `CFG.hold` = 9 unverändert), Zeichnen in `wingfx.js` (`WINGFX`, LRU `WCACHE` 16, guard „Flügel“). Am Rücken-Pivot, gespiegelte Federn, gedämpfte Element-Farbe.
- **Rüstung:** Daten `TIER_ARMOR` (`tiers.js`), Zeichnen `armorfx.js` (`ARMFX`, LRU `ARMC` 20, guard „Rüstungs-Schimmer“). Ab 10 Schimmer (Maske ab dem Hals, wandernder Glanzstreifen), Stufe 14 schwarz mit rotem Rand und höchstens 3 roten Blitzen (xorshift, im Körperumriss). Stufen 5–7 unverändert.
- **Skill-Kurven:** nur in `ABIL.SKILL`/`ABIL.skMul(kind,kl)`: Kunst 1 +10 %/Level, Meisterkunst 1,6 +13 %, Ultra 2,4 +16 % (Level 1–10). `doArt`/`doUlt` multiplizieren damit; Heil-/Buff-Stärke bleibt bei `akl`/`ABIL.pwr`.
- **Künste-Vielfalt:** `ABIL.PAT` (Muster je Kunstart, Auswahl über die Helden-id, Muster 0 = alte Vorlage; eigene `spec.art` bleibt). Neue Ziele `foeFront/Back/Flank/Adj/Low/High/Chain`, neuer Baustein `cost` (HP-Einsatz, nie tödlich).
- **Anführer-Pool:** `ABIL.LPOOL` (24 Bausteine mit Platzhaltern `@el/@el2/@w/@role/@art`), `poolLead(h)` je Held, neue Werte `start`, `regen`, `eva` mit Grenzen in `LEAD.cap`. `ABIL.setPool(false)` schaltet den Pool für Alt-Vergleiche in Tests ab.
- **Bonus-Anzeige:** `stats()` liefert den Ausrüstungsanteil (`ghp,gatk,gdef,gcrit`), `gearInfo`/`eqPreview` rechnen, die Heldenseite zeigt ihn grün (`.eqb`), die Auswahl Unterschiede (`.eqd`). Wächterstein = „−X % Schaden“ an der Verteidigung.
- **Prüfung:** `tests/vielfalt.js <www> [Port]`, `tests/fluegel-ruestung.js <www> [Port]`. `tests/kampf-aequivalenz.js` weicht seit 0.21 absichtlich ab (Balance-Patch).

## 25. Roster mit 24 Helden (ab Patch 0.22)
**Es gibt genau 24 Helden, 4 je Rolle.** Daten und Regeln in `roster.js` (`RST`, kein DOM, kein Zeichnen). Es lädt nach `modes.js`, ersetzt den Inhalt von `HEROES` (ids 0–23) und meldet die Fähigkeiten über `ABIL.setSpecs` an.
Was §10 (Sonder-Helden, ids ab 866) und §14 (Event-Helden 1064–1068) über Helden-ids sagen, ist überholt: Sonderportal und Inseln vergeben jetzt Roster-Helden.
- **Rollen (`RST.GROUPS`, Zeile im Sprite-Bogen):** 1 Schwert und Schild (Krieger, Tank), 2 Breitschwert & Axt (Krieger, DPS), 3 Bogen & Armbrust (Astral-Schütze), 4 Zauberstab (Magier), 5 Dolch (Assassine), 6 Zauberbuch (Hexenmeister, Heiler).
  `id = Zeile·4 + Spalte` (`RST.groupOf(h) = GROUPS[id>>2]`). Element und Waffe je Held folgen dem Bild. Alle 11 Elemente kommen vor, je Rolle 4 verschiedene Elemente, 4 verschiedene Kunst-Muster und Schwerpunkte.
- **Je Held in `DEF`:** Schwerpunkt `f`, Kunstart `t`, Muster `pat` (aus `ABIL.PAT`), Twists `bonus/extra`, Passiv `pas` (Rundenende), Anführer `lead` (immer Team-Basis + Förderung), Anführer-Name `LN` (gleiche Reihenfolge). Neue Fähigkeit = Datenänderung, kein Code in `game.js`.
- **Stufen:** Jeder Held ist auf jeder Stufe 1–14 ziehbar (`h.r=1`, `ev` = gezogene Stufe − 1). Werte wachsen über `RST.grow(ev)` (Stufe 14 = ×11,5), Kunstkraft über `RST.artP` (in `formOf`).
- **Alte Spielstände:** `RST.migrate(save)` am Anfang von `repairSave` (Marke `save.rst`, einmalig): alter Held → Held gleicher Rolle und gleichen Elements (`RST.oldMap`, Tabelle über alle 1069 alten ids). Der stärkste behält Stufe, Aufstieg, Level, Ausrüstung; Doppelte werden zu Sternenstaub und Essenz. Team, Lexikon und Heldengeschichten werden umgeschrieben.
- **Pools:** alle Beschwörungs-Pools, Spezial-Banner (früher Sonderportal, Tickets bleiben), Prüfungen (`trialPool`), Inseln (`islHero`), Arena (Gegner-Stufe als `ev`) nutzen die 24. `MODES.NSTD` zählt 24.
- **Prüfung:** `tests/roster.js <www> [Port]` (ohne Port: 24 Helden, 4 je Rolle, Waffen, Elemente, Muster, Bausteine, Anführer, Skill-Kurven, Wachstum, Umwandlung, Pools, Quelltext; mit Port: jeder Held führt Kunst, Meisterkunst, Ultra und Passiv im Kampf aus, Ausrüstung wirkt).

## 26. Helden-Sprites (ab Patch 0.22)
Die 24 Helden sind Bilder, nicht mehr gezeichnet. **Quelle `raw_assets/heroes_sheet_24.png` (4 Spalten × 6 Zeilen), Werkzeug `tools/helden.py`, Maße `heldsprites.js` (`HSD`, erzeugt, nicht von Hand ändern), Bilder `www/img/hero/hero_01–24.webp`, Zeichnen in `draw.js` (`HSPR`, `heroSprite`, Zweig in `drawHero`).**
- **Werkzeug:** stellt je Zelle frei (Flut vom Rand über alles außer der leicht verdickten dunklen Kontur, Verdickung je Zelle so klein wie möglich ohne Lücke), entfernt den hellen Sticker-Schein außen, eingeschlossenen grauen Hintergrund (groß, mittelhell, gleichmäßig), Rauschen am Bogenrand und Krümel. Kante leicht geglättet.
  **Leucht-Schicht (0.22.1):** Leuchtende Waffen ohne dunkle Kontur (Klingen, Bögen, Kugeln) bleiben: farbige Pixel, die mit der Figur zusammenhängen, mit Deckkraft nach Farbabstand zum Hintergrund (`GLOW`), Farbe vom grauen Hintergrund gelöst; helle Klingenmitten werden über die geschlossene Leucht-Form gefüllt; zum Zellrand weich auslaufend; lose Krümel fallen weg. `--masken` schreibt zusätzlich die Figur-Masken (nur für Tests).
  Alle 24 haben **dasselbe Format und denselben Fußpunkt** (`ax/ay`, Mitte unten) und **denselben Maßstab** (keine Größenangleichung, damit Körper gleich groß bleiben). Verlustfreies WebP. Gleiche Eingabe = gleiche Ausgabe. Aufruf `python3 tools/helden.py raw_assets/heroes_sheet_24.png www`, danach Bilder und `heldsprites.js` nach `aether/` kopieren.
- **Zeichnen:** `HSPR.K` = 0,6 Spieleinheiten je Bildpixel (Körper etwa 100 Einheiten wie früher). Im Bild nur `drawImage`. Unter dem Sprite keine alten Rückenteile (`heroBack`); Siegel/Aura (`TFX`), Entwicklungs-Auren (`AURFX`), Flügel (`WINGFX`) und Aufstieg bleiben am selben Fußpunkt. Ab Stufe 10 legt `ARMFX.draw` Schimmer bzw. auf 14 Schwarz mit roten Blitzen über das Sprite (Hals aus `HSD.list[id].neck`). Keine Krone.
- **Laden:** einmal beim Start (rund 0,8 MB), Map `HSPR.IMG` in `guard.js` („Helden-Sprites“, 24 bleiben immer). Nach dem Laden werden Porträts (`PCACHE`), Layout-Maße (`HLAY`) und die Ansichts-Signaturen (`VSIG`) verworfen, damit nichts mit der alten Figur stehen bleibt. Fehlt ein Bild, zeichnet `drawHero` die alte Figur.
- **Neuer Bogen:** gleiche Rasterung (4×6, Reihenfolge der Rollen), Werkzeug laufen lassen, `tests/helden-sprites.js` muss grün sein.
- **Prüfung:** `tests/helden-sprites.js <www> [Port]` (ohne Port: Zuordnung Zeile/Spalte → Rolle, Format, Transparenz, Rand, dunkle Kante, Fußpunkt, keine Krümel/Hintergrundreste, Werkzeug deterministisch, Quelltext; mit Port: alle geladen, gleiche Fußlinie im Zeichner und im Layout, Stufe 14 dunkler als 9, Kampf und Heldenseite).

## 27. Ein Beschwörungstor (ab Patch 0.23)
**Es gibt genau ein Tor, das „Aethertor“.** Es zieht aus allen 24 Helden, jede Stufe 1–14. Die sechs früheren Tore (Standard, Mythisch, Wochen-Waffe, Element-Banner, Sonderportal mit Tickets) gibt es nicht mehr. Was §7, §10 und §14 über Tor-Reiter (`BANN`), Sonder-Tickets (`stk`), Tausch/Geschenk (`exchange`/`gift`) und eigene Raten sagen, ist überholt.
- **Logik (`rates.js`, kein DOM):** `SUMMON.GATE` (eingefroren: Name, Kosten 1× 5 / 10× 45, Rückerstattung je altem Ticket 12 Juwelen, Obergrenze), `gateCost`, `gateCan`, `gatePool` (= `RST.pool()`), `gateHero`, `gatePull` (prüft, zieht ab oder setzt `save.free`, würfelt mit `pullTier`, 10er mindestens `SUMMON.ten.std`★), `gateMigrate`. Raten und Garantie bleiben §5 (`SUMMON.weights`, `pity`). Eine neue Rate oder ein neuer Preis kommt in `rates.js`, nicht in `game.js`.
- **Spielstand:** `save.gate='aether'` ist die Marke. `gateMigrate(save)` läuft einmal am Anfang von `repairSave`: alte Tickets × 12 werden als Juwelen erstattet, die Felder `banner`, `bel`, `stk`, `spity`, `sgift` werden gelöscht (`GATE_OLD`). `DEF()` kennt sie nicht mehr. Ein neues Feld für „noch ein Tor“ ist verboten; wer mehr Pools will, ändert den Pool hinter diesem einen Tor.
- **Anzeige:** `portal3.js` zeichnet das Tor mit drei Schaufiguren (`pickShow`, wöchentlich, Treffer-Objekte vorab angelegt, kein Wischen, keine Pfeile). Die Seite hat zwei Tasten (1×, 10×), die Gratis-Taste und darunter die Heldenübersicht (`#bInfo`, `.groster`: 6 Rollen × 4 Helden, Bilder lazy über `lazyPortraits`, Neuaufbau nur bei geänderter Signatur `gateSig`). Das Ergebnis zeigt je Karte Element und Rolle, bei 10× eine Zusammenfassung.
- **Menü:** „Beschwören“ hat die Kacheln `gate` und `shop` (Sternenstaub-Laden). `BYR` (Belohnungs-Pool) bleibt für Belohnungen und Laden bestehen.
- **Prüfung:** `tests/tor.js <www> [Port]` (ohne Port: genau ein Tor, keine Reste der alten Tore im Quelltext, Pool = 24, 4 je Rolle, alle 14 Stufen, Kosten/Abzug/fehlende Mittel/Gratis, Garantie, 10er, Migration, Trennung von Logik und Zeichnen; mit Port: Tor-Bild, 1× und 10× im echten Spiel). In `tests/schnell.sh`.

## 28. Skill-Effekt „Blitzruf“ (ab Patch 0.24)
Ein zusätzlicher, **rein optischer** Skill-Effekt in `skillfx.js` für Helden aus der Liste `BLITZRUF` (Thorvald, id 4; weitere ids dort eintragen). Er läuft bei Ultra, Meisterkunst, Signatur und Kunst, nicht bei Heilung/Stärkung und nicht in der Legendären Kunst (die hat `legend.js`).
- **Ablauf (`BR`, alle Zahlen dort):** Himmel dunkelt ab, 7 Pixelwolken, die Axt lädt auf (Leuchtpunkt), dünne Warnzacken, dann schlägt je lebendem Gegner (höchstens `BR.max` = 6) ein Blitz ein, gestaffelt um `BR.gap`; je Einschlag Bodenring, Lichtsäule, Brandfleck, Funken; kurzes Aufblitzen (`BR.flash`, zeitlich begrenzt). Ton und Wackeln über `setTimeout` beim Start (`SFX.thunder`, `SFX.bolt`).
- **Regeln:** Die Zackenbahn (`boltPath`) wird **einmal beim Start** aus einem festen Keim berechnet, im Zeichnen (`drawCall`) gibt es keine Zufallswerte und keine Listen. Alles ist auf ein 3-Pixel-Raster gerastert (`snap`). Sparsame Stufe (`GQ>=2`): keine Wolken, Funken, kein Aufblitzen. Der Effekt ändert keine Kampfwerte und räumt sich nach `BR.d` selbst ab. Die externe Bibliothek „pixelfx“ gibt es nicht (npm: 404); der Effekt ist eigener Code im Spielstil.
- **Prüfung:** `tests/blitzruf.js <www> [Port]` (Quelltext: Konfiguration, keine Zufallswerte, keine Listen im Bild, begrenzte Ziele; mit Port: nur Blitzruf-Helden lösen aus, ein Blitz je Gegner, Lebenspunkte unverändert, Effekt wird entfernt, alle drei Grafikstufen, Zeichenzustand sauber). In `tests/schnell.sh`.

## 29. Skill-Effekt „Meteorruf“ (ab Patch 0.25)
Zweiter **rein optischer** Skill-Effekt in `skillfx.js`, gleiche Bauweise wie §28. Liste `METEORRUF` (Pyra, id 13, Glut-Magierin mit Flächenkunst „Feuersturm“; weitere ids dort eintragen). Läuft bei Ultra, Meisterkunst, Signatur und Kunst, nicht bei Heilung/Stärkung und nicht in der Legendären Kunst.
- **Ablauf (`MR`, alle Zahlen dort):** Himmel glüht dunkelrot, der Stab lädt auf, dann stürzt je lebendem Gegner (höchstens `MR.max` = 6, gestaffelt um `MR.gap`) ein Meteor schräg herab: Schweif aus Rasterquadraten (`MCOL`, gelb → dunkelrot), glühender Kopf. Einschlag: Feuerball, Druckring, Brandfleck, Glut in Bögen, kurzes Aufblitzen (zeitlich begrenzt). Ton `SFX.meteor` (Heulen, Knall, Grollen) und Wackeln über `setTimeout`.
- **Regeln:** wie §28: Zielpunkte einmal beim Start (`callMeteor`), im Zeichnen (`drawMeteor`) nur Rechtecke und Ellipsen auf dem 3-Pixel-Raster, keine Zufallswerte, keine Listen; `GQ>=2` lässt Glut und Aufblitzen weg; keine Kampfwerte; räumt sich nach `MR.d` selbst ab.
- **Prüfung:** `tests/meteorruf.js <www> [Port]`, in `tests/schnell.sh`.

## 30. Angriffs-Effekte (ab Patch 0.26)
Neue Datei `atkfx.js` (`ATKFX`, rein optisch, kein Kampfwert), lädt nach `skillfx.js`. `skillfx.js` ruft sie auf (`slash`, `hit`, `main`, `drawFx`).
- **Standardangriff je Waffe (`STYLE`):** Schwert/Schild → Ansturm (`dash`: Tempostreifen, Stoß, Hieb), Breitschwert und Axt → Doppelhieb (`two`: zwei gekreuzte Hiebe, Axt mit schwerem Mittelschlag), Dolche → Dolchwirbel (`flurry`: sieben schnelle Schnitte), Stab → Zaubergeschoss (`sx_missile`: fliegt vom Zauberer zum Ziel). Andere Waffen (Bogen, Armbrust, Buch, Sense, Katana …) behalten den bisherigen Schlag (`sx_hit`).
- **Kritischer Treffer (`sx_crit`):** acht Pixelstrahlen, Funkenring, weißer Kern; pro Treffer nur einmal (Doppelaufruf aus `slash` und `hit` wird abgefangen).
- **Skills (aus `SKX.main`):** Magier-Flächenkunst (Stab, `art.t==='aoe'`, nicht Meteorruf) → Sternenfall (`sx_star`); Heilung (`kind 'heal'`) → Heilkreis (`sx_holy`, Kreise, Kreuze, Lichtsäule); Frost-Element, alle Kunstarten außer Heilung/Stärkung → Eiswirbel (`sx_vortex`).
- **Regeln:** alle Zahlen in `CFG`; Start-Funktionen legen die Daten einmal an, `draw*` kennt keine Zufallswerte und keine Listen; alles auf dem 3-Pixel-Raster; `GQ>=2` lässt Beiwerk weg; Ziele je Effekt begrenzt (6 bzw. 4); jede Funktion abgesichert; neue Datei steht in `index.html`, `build-www.sh` und §6. Die Bibliothek „pixelfx“ gibt es nicht (npm 404), die Effekte sind eigener Code.
- **Prüfung:** `tests/atkfx.js <www> [Port]` (Quelltext: Zuordnung, Konfiguration, keine Zufallswerte/Listen, Begrenzung; mit Port: jede Waffe, Bogen unverändert, Kritisch einmal, Sternenfall/Heilkreis/Eiswirbel nur bei den richtigen Skills, Pyra bleibt Meteorruf, Lebenspunkte unverändert, Effekte werden entfernt, drei Grafikstufen, Zeichenzustand sauber). In `tests/schnell.sh`.

## 31. Wiedergeburt, Dunkelexplosion, Betäubt (ab Patch 0.27)
Erweiterung von `atkfx.js` (rein optisch, kein Kampfwert). Drei neue Arten in `KINDS`: `sx_revive`, `sx_dark`, `sx_stun`.
- **Wiedergeburt (`ATKFX.revive(u)`):** goldener Runenring am Boden, Lichtsäule, aufsteigende Funken, Ankh-Kreuz, kurzer Blitz. Aufruf nur als Anzeige im Wiederbeleben-Zweig der Heilung in `game.js`.
- **Dunkelexplosion (`ATKFX.dark(h,T,E)`):** Schatten-Element, Flächenkunst oder Ultra (`skillfx.js`, ersetzt dort den Sternenfall). Pixel ziehen sich zusammen, dunkle Kugel mit Violett/Magenta-Ringen, Trümmer mit Schwerkraft, Rauch. Ziele auf `CFG.dark.max` begrenzt, `GQ>=2` lässt Trümmer und Rauch weg.
- **Betäubt (`ATKFX.stun(u)`):** drei kreisende Sterne über dem Kopf, nur solange `u.st.stun>0` und die Einheit lebt; wiederholtes Betäuben erneuert den vorhandenen Effekt (kein Stapeln). Aufruf in `addSt` (`game.js`).
- **Regeln:** wie §30 (Zahlen in `CFG`, keine Zufallswerte/Listen in `draw*`, 3-Pixel-Raster, jede Funktion abgesichert).
- **Prüfung:** `tests/atkfx.js` (jetzt 54 Prüfungen), in `tests/schnell.sh`.

## 32. Kampf-Choreografie (ab Patch 0.28)
Neue Datei `animfx.js` (`ANIM`, rein Anzeige, kein Kampfwert), lädt **vor** `game.js`. Ersetzt den alten Treffer-Zucken-Code der Helden und den einfachen Hit-Stop in `hitFoe`.
- **Zustände (`ANIM.S`):** Bereitschaft (Atmen, leichtes Schwanken), Ausholen (zieht zurück, hält bis der Angriff beginnt), Angriff (Vorstoß, Strecken), Zauber (Sprung, Strecken), Rückstoß (federnd nach hinten) und Treffer-Blinken (`flash`, vorbereitete Filter `FLT`, kein Neubau). Alle Verformungen laufen um den Fußpunkt (0,0): nur der Zauber hebt den Helden an. Auslöser: `ANIM.start(h,zustand)` in `doAttack`/`doArt`/`doUlt` und in `dmgHero`; `ANIM.step(h,bdt)` und `ANIM.apply(c,h,time,s)` laufen in Kampfzeit.
- **Hit-Stop (`ANIM.hit(kind,crit)`):** `CFG.hs` je Stufe (Treffer 0,035, Kritisch 0,09, Kunst 0,05 < Signatur 0,075 < Meister 0,08 < Legendär 0,10 < Ultra 0,12), Höchstwert `hsMax`, **Budget je Fähigkeit** (`hsBudget`, `ANIM.begin()` setzt es zurück) damit Mehrfachtreffer nicht ruckeln. `hitFoe` ruft sie einmal; die Kampfzeit `bdt` steht dabei still, Effekte frieren mit ein.
- **Gleichklang-Fenster:** `ANIM.spark(ms)` (20 bis 380 ms), keine Zahlen mehr in `game.js`.
- **Pool und Zeitleiste:** Feste Puffer `Float32Array`/`Uint8Array` (`CFG.pool.n` = 200, Ring: das älteste wird überschrieben), Arten Funke, Ring, Rauch, Trümmer. `ANIM.impact(kind,x,y,gy,s)` (Vorlagen `IMP`: `bolt`, `meteor`, `dark`), Mengen mal Qualitätsfaktor (`CFG.quality`). `ANIM.later(verzögerung,kind,…)` plant Einschläge in **Spielzeit** (feste Tabelle `CFG.later.n` = 24, keine `setTimeout`): sie halten bei Hit-Stop an und laufen mit Tempo 2×. Blitzruf, Meteorruf und Dunkelexplosion rufen es beim Start. `ANIM.frame(c,bdt)` (Schritt und Zeichnen in einem Durchlauf) steht nach `ASCFX.frame`; `ANIM.clear()` bei Kampfbeginn.
- **Regeln:** kein `Math.random` (feste Zahlenfolge `R`, `reset()` setzt sie zurück), keine neuen Listen oder Objekte in `pose/apply/frame/step/emit`, Zeichenzustand wird mit `save/restore` zurückgesetzt, alles auf dem 3-Pixel-Raster. Die Puffer sind fest und deshalb nicht in `guard.js`.
- **Prüfung:** `tests/anim.js <www> [Port]` (ohne Port: Quelltext und reine Logik mit Zuständen, Fuß-Pivot, Hit-Stop-Stufen und Budget, Pool-Grenzen, Zeitleiste, Determinismus; mit Port: Hit-Stop im echten Kampf, Einschläge aller drei Skills, Rückstoß, Pool endet, Grafikstufen). In `tests/schnell.sh`.

## 35. Asset-Prüfung (ab Issue #17)
`tools/asset-check.py` prüft Bilder und Verweise, **ohne etwas zu ändern**, und läuft im Workflow vor dem Bauen der APK (Schritt „Asset-Prüfung“) und in `tests/schnell.sh` (`tests/assets.js`). Alle Grenzen stehen in `CFG` am Anfang der Datei.
- **Prüft:** byte-identische Dateien über alle Ordner (`dup`), Dateinamen (`name`: Kleinbuchstaben, Ziffern, `_ . -`, kein Leerzeichen; `typo`: bekannte Tippfehler), tote Verweise (`ref`: `img/…` im Quelltext, dynamische Muster wie `'img/bg_'+i+'.png'`, `url(...)` in CSS, Register `heldsprites.js`/`aurasheets.js`/`tbosses.js`, `bosse.json`), Bildformat (`format`: im Spiel nur WebP, PNG nur für `bg_*`/`h_*`), Maße gegen die Register und Atlanten (`masse`), Transparenz (`alpha`), schwarzer Kasten (`kasten`), Inhalt auf dem Rand von Atlas-Bildern (`rand`), Größen (`groesse`: 600 KB je Bild, 10 MB für `www/img`) und fremde Dateien (`freigabe`).
- **Stufen:** `fehler` bricht die Prüfung, `warnung` (ungeklärte Quelldatei außerhalb des Spiels) bricht nur mit `--strikt`, `hinweis` wird gezählt (unsprechende Namen, nicht eingebundene Rohdateien, große Quellen, „crown/krone“ im Namen).
- **Altlasten:** Fehler, die schon vor der Prüfung da waren, stehen in `tools/asset-baseline.json`. Sie bleiben sichtbar (`--voll`), brechen aber nichts; **jeder neue Verstoß bricht**. Beim Aufräumen den Eintrag entfernen (die Prüfung weist darauf hin). Neue Einträge nie von Hand ergänzen, nur bewusst mit `--baseline-schreiben`.
- **Fremde Dateien:** Alles in `assets/sprites/weapons/` und alles mit Namen wie `*swordtember*`/`*hedgy*` braucht einen Eintrag in `assets/FREIGABEN.json` (`lizenz`, `quelle`, `freigabe`). Ohne Freigabe: Warnung in den Quellordnern, **Fehler im Spiel-Bündel `www/`** (auch wenn dieselbe Datei unter anderem Namen dort liegt).
- **Nicht automatisch prüfbar:** „keine Krone über dem Kopf“, Rüstung bis zum Helm und rot leuchtende Augen lassen sich nicht aus Dateien ablesen. Dafür gelten die Bildtests (`tests/helden-sprites.js`, `tests/fluegel-ruestung.js`, `tests/stufen.js`) und der Namenshinweis `krone`.
- **Neue Bilder:** erst `python3 tools/asset-check.py --voll`, dann das jeweilige Werkzeug (`turm-bosse.py`, `auren.py`, `helden.py`), dann erneut prüfen. Neue Ordner mit freigestellten Sprites in `CFG['sprite_dirs']` eintragen.
- **Prüfung:** `node tests/assets.js` (Selbsttest des Tools an Beispiel-Ordnern, echter Lauf, Einbindung); `python3 tools/asset-check.py --selbsttest` allein.

## 36. Bild-Schleife ohne Allokationen, Speicher-Register (ab Patch 2.3, Issue #5)
- **Im Bild (`drawBattle`, `loop`, `skillfx.over`, Hero-/Prestige-Zeichner) keine neuen Listen, Objekte oder Texte:** kein `.filter/.map/.slice`, kein `new Map/Set`, kein `Array.from`, kein Spread, keine Rest-Argumente, keine Schlüsseltexte per `+`.
  Stattdessen: Listen **an Ort und Stelle verdichten** (`fx`, `parts`, `tw`, `EM`, `P`: Schreibzeiger, dann `length=w`), **wiederverwendete Listen** (`UQ/UP` Tiefenliste, `FITR` Ergebnis von `fit()`), **feste Vorräte** (`FREE` für Teilchen in `skillfx.js`), **Tabellen mit Obergrenze** (`HXC` für `hexA`, `FNTC` für Schriftzeichenketten, `FLDS` für Farbverläufe), **fertige Schlüssel einmal je Plan** (`plan.keys` in `tiers.js`, `tget(key,make,sat,arg)` ruft `make(arg)` ohne Schließung).
  Hüllen (`safe`, `sf`) haben **feste Stelligkeit** (`function(a,b,c,d,e,g,h,i)`), kein Rest-Array.
- **Jeder Zwischenspeicher in `guard.js` anmelden** (jetzt 30). Ausnahmen nur mit Begründung in `tests/frame-loop.js` (`FREI`): je Held-ID begrenzt (`DNAC`, `WDC`), gedeckelt (`FNTC` 64), feste Tabelle (`wings.TAB`). Neue `Map` ohne Anmeldung lässt den Test scheitern.
  Große Hintergründe (`PBI`, `PBC`, `BGC`) sind angemeldet; vor neuen 1024²-Bildern (≈4 MB entpackt) Budget prüfen.
- **Bekannt und gewollt:** `heroPos/foePos` liefern je Aufruf ein kleines Objekt (≈0,7 KB je Bild), `legend.js` nutzt noch `forEach`-Schließungen, V8 verpackt Kommazahlen (`sin`, `min`). Das gilt als Restrauschen; nicht mit riskanten Umbauten „wegoptimieren“.
- **Messen:** CDP-Stichprobe `HeapProfiler.startSampling` mit `includeObjectsCollectedByMajorGC/MinorGC`, geteilt durch gezählte Bilder (rAF). Leerlauf-Kampf etwa 11 KB je Bild (vorher 12), die Probe in `tests/frame-loop.js` verlangt unter 40 KB je Bild.
- **Prüfung:** `tests/frame-loop.js <www> [Port]` (ohne Port: Quelltext der Schleifen, Anmeldung aller Speicher; mit Port: Farbtabelle ≤400, Verdrängung bei Überfüllung, kein Speicher über seiner Grenze, Zuteilung je Bild). In `tests/schnell.sh`.

## 37. Reaktionszeit der Heldenseite (ab Patch 3.1, Issue #13)
- **Teile bauen nur sich selbst:** `renderDetail()` ruft `renderDetBands()` (Reiter und Bänder), `renderDetForms()` (Formleiste), `detMeasure()` (Höhen lesen, einmal je Bild über `detMeasureRaf`), `detKick()` und `detWarmNear()`.
  Ein **Formwechsel** (`#dForms`) ruft nur `renderDetForms`, ein **Reiter- oder Kunst-II-Wechsel** (`#dBands`) nur `renderDetBands`. Werte, Seitenleiste und Kopf bleiben dieselben Knoten. Wer neue Elemente an die Heldenseite hängt, entscheidet, zu welchem Teil sie gehören; nie `renderDetail()` für einen Wechsel, der nur einen Teil betrifft.
- **Bänder lazy:** `BD[k].d` und `.x` sind Getter, nur das gewählte Band wird gebaut. Die Reiterleiste liest `l/c/n/off` über `Object.keys`, **nie `Object.entries/values(BD)`** (das würde alle Getter auslösen).
- **30 Bilder/s:** Die Heldenseite zeichnet über `detStep(dt)` (`flow.js`, `FLOW.AMB_STEP`), nicht während der Entwicklungs-Animation (`evoFx`). Jede Änderung ruft `detKick()` (`detStep(-1)`): im nächsten Bild wird sofort gezeichnet. Der Zeichner `drawDetail` bleibt wie er ist.
- **Nachbarformen vorwärmen:** `detWarmNear()` misst im Leerlauf (180 ms nach dem Wechsel) die Maße der Formen ±1 (`HLAY.box`, LRU 96). Alter Zeitgeber wird abgebrochen, `det!==h` verwirft veraltete Aufträge.
- **Audio-Einrichtung nicht im ersten Tipp:** `Music.ctx()` legt Knoten sofort an, füllt Rauschen, Impulsantwort (je Kanal) und Faltung in getrennten `setTimeout`-Aufgaben. Das erste Hallsignal kann dadurch einen Moment ohne Hall klingen. Nichts davon ins Bild oder in einen Tipp-Handler schieben.
- **Messen:** Playwright mit `Emulation.setCPUThrottlingRate` 4, **erst die Einführungsgeschichte überspringen** (`#sSkip`), sonst läuft `drawStory` statt `drawDetail` und man misst die falsche Ansicht. Bildzeiten im Headless-Browser sind überwiegend Software-Rasterung und für Geräte-Aussagen nicht belastbar; Handler-Zeit, Anzahl der Zeichnungen und unveränderte Knoten sind es.
- **Prüfung:** `tests/menue-reaktion.js <www> [Port]` (ohne Port: Quelltext; mit Port: alle 24 Helden, alle Formen 1–14 vor und zurück, 30 schnelle Tipps, Heldenwechsel mitten im Vorwärmen, Knoten bleiben, jedes zweite Bild, sofortiges Zeichnen nach Tipp, Zeitgrenzen bei 4× gebremster CPU). In `tests/schnell.sh`.

## 38. Schärfe der eigenen Helden im Kampf (ab Patch 0.32, Issue #2)
Die Held-Sprites (267×198 px) wurden im Kampf mit dem Standard-Verkleinern des Browsers auf etwa 0,7 gezeichnet und an Bruchteil-Pixeln platziert: weicher als die als Code gezeichneten Gegner. Rein Anzeige, kein Kampfwert, Körpergröße und Fußpunkt bleiben.
- **Verkleinern einmal, scharf:** `heroSharp(id,breite)` (`draw.js`) rechnet das Sprite mit Lanczos-3 (`hsResample`, premultipliziert, in festen `Float32Array`-Puffern `HSB`) auf die tatsächliche Gerätebreite herunter. Breite wird auf Vielfache von `HSCFG.step` (4) gerundet. Nie größer als das Original (dann `null`, das Original wird gezeichnet) und nie über `HSCFG.maxW/maxH`.
- **Pose-Maßstab:** `ANIM.apply` verändert die Größe in Posen um etwa ±2 %. `heroSharp` nimmt dann das nächste vorhandene Bild (`HSCFG.near` = 2 Schritte, höchstens `nearPct` = 3 % Abstand) statt neu zu rechnen; `drawHero` zeichnet es im Ruhezustand 1:1, in der Pose leicht skaliert. Ohne das entstand bei jedem Treffer ein Neuberechnen (≈5 ms).
- **Cache:** `HSC` (LRU, `HSCFG.lim` = 72, in `guard.js` als „Helden scharf“ mit 6 MB angemeldet). Im Bild nur Nachschlagen und `drawImage`. `sharpWarm()` in `startBattle` baut die Bilder der Kampf-Helden im Voraus.
- **Dichte:** `fit(c)` setzt `c._d` (Gerätepixel je Zeichen-Einheit, `fitD()`). Nur Flächen mit `_d` bekommen scharfe Bilder (Menüs, Porträts ohne `_d` bleiben wie bisher). `drawHeroUnit`, `drawHero` und `ANIM.apply(c,h,time,s,dq)` runden den Ursprung und die Pose-Verschiebung auf ganze Gerätepixel.
- **Lastabwurf (`FXSLOT>0`):** `heroLayer` quantisiert den Maßstab auf 1/24 (vorher 1/6), rundet den Ursprung und setzt `_d` auf die Schicht.
- **Rüstungs-Schimmer:** `ARMFX.draw` bekommt das verkleinerte Bild (`im`), sein LRU schlüsselt nach Bild-Identität.
- **Messen:** Vergleich immer mit einer Gleitkomma-Lanczos-Referenz je Kanal (premultipliziert), nicht mit PIL-RGBA (doppeltes Premultiplizieren) und nicht mit `imageSmoothingQuality` (in Chromium gleich wie Standard). Ergebnis: Fehler gegen die Referenz −98 %, Hochfrequenz-Energie gleich der Referenz.
- **Regeln:** keine Krone, Rüstung bis Helm und rote Augen unverändert (Silhouette-Fläche ±2 %). Neue Held-Zeichenwege müssen `heroSharp` nutzen oder `_d` weglassen.
- **Prüfung:** `tests/heldenschaerfe.js <www> [Port]` (ohne Port: Quelltext, Konfiguration, LRU, feste Puffer, kein Hochskalieren; mit Port: unabhängige Referenz, Kampf mit ≈1:1-Maßstab und ganzzahligen Ursprüngen, 0 Neuberechnungen im Kampf, Cache-Grenze, Lastabwurf-Schicht). In `tests/schnell.sh`.

## 39. Kanten der Held-Bilder im Kampf (ab Patch 0.33, Issue #3)
Ergänzt §38. Die Held-Illustrationen haben weiche Ränder (rund 10 % halbdurchsichtige Randpixel gegen 0,6 % bei den Bild-Gegnern) und weniger Kantenkontrast (95-%-Gradient 107 gegen 159). Das Verkleinern allein macht sie nicht knackiger.
- **Nachbearbeitung `hsFinish(O,w,h)` (`draw.js`)** läuft nur beim Bauen eines verkleinerten Bildes (nie im Bild), nach dem Lanczos-Schritt, in den festen Puffern `HSB`:
  1. **Rand straffen:** Deckkraft unter `HSCFG.edge.lo` → 0, über `edge.hi` → 1, dazwischen Smoothstep. Die Kurve ist symmetrisch um 50 % (`lo+hi=1`), die Silhouette bleibt.
  2. **Innenkanten schärfen:** Maskenschärfen (`HSCFG.sharp`: `amt` Stärke, `lim` größte Änderung je Kanal, `solid` Mindestdeckkraft) nur auf Pixeln, die samt allen vier Nachbarn deckend sind. Dadurch entsteht kein Leuchtrand am Umriss und kein Überschwingen über `lim`.
- **Roh abrufbar:** `hsResample(im,w,h,true)` überspringt die Nachbearbeitung (für Referenz-Messungen in Tests).
- **Atmen ohne Skalierung:** Bild-Helden (`dd&&SP`) atmen nur über die auf Geräte-Pixel gerundete Verschiebung; die Skalierung `1-br·.006 / 1+br·.012` hätte das Bild jedes Bild neu verkleinert. Die Pose-Verformung aus `ANIM.apply` (Angriff, Zauber) bleibt.
- **Gemessen** (24 Helden, 184 px breit): halbdurchsichtige Randpixel −35 bis −55 %, 95-%-Gradient +14 bis +20 %, Silhouette (Deckkraft ab 50 %) ±2 %, mittlere Farbe unverändert, größte Änderung ≤ `lim`.
- **Nicht geändert:** Dichte-Grenze der Zeichenfläche (`fitD`: 1,75 / 1,35 / 1 je Grafikstufe, begrenzt durch die Geräte-Pixeldichte). Sie wird vom Browser hochskaliert dargestellt und trifft Helden und Gegner gleich; eine Erhöhung kostet Füllrate auf Android und gehört in einen eigenen Patch mit Gerätemessung.
- **Prüfung:** `tests/heldenschaerfe.js` (jetzt 45 Prüfungen: Konfiguration, keine Zuteilung in `hsFinish`, nur beim Bauen, Randstraffung, Schärfegewinn, Silhouette, Farbe, Überschwingen an allen 24 Helden).

## 40. Boss-Lebensleiste (ab Patch 3.4, Issue #4)
Gut sichtbare Leiste oben im Kampffeld mit exakter Prozentanzeige für jeden lebenden Boss. **Regeln `bossbar.js` (`BBAR`, reine Rechnung, kein DOM), Anzeige `bossbarfx.js` (`BBFX`, nur DOM, rechnet nichts am Spielzustand).** Beide laden nach `animfx.js` und vor `game.js`.
- **Prozent (`BBAR.pct`):** ganzzahlig aufgerundet; lebend nie 0 %, verletzt nie 100 %, tot genau 0 %, ungültige Werte 0 %. Der Anteil für die Füllung kommt aus `BBAR.frac` (0 bis 1).
- **Phasen:** Phase 2 ab Wut/Erzürnen (`f.rage`, `f.ph2`, im Kampf gesetzt) oder bei höchstens 50 % (`CFG.phaseAt`); Hinweis „PHASE 2“, andere Farbe, Marke bei 50 % auf der Leiste.
- **Zeilen:** feste Zeilen `CFG.rows` = 3 (Pool, einmal angelegt, auch im DOM). `BBAR.collect(foes)` füllt sie ohne neue Objekte: nur Gegner mit `boss`, geflohene zählen nicht, tote bleiben mit 0 % stehen, bis die Welle wechselt. Mehr als 3 lebende Bosse: die ersten 3. Neuer Boss in einer Zeile: Leiste springt (`nt`), statt vom alten Wert zu gleiten.
- **Ein-/Ausblenden:** sichtbar nur mit mindestens einem lebenden Boss und solange der Kampf nicht zu Ende ist (`phase==='end'`: Sieg, Niederlage, Rückzug). Nach dem Tod bleibt „0 %“ 0,7 s stehen (CSS-Verzögerung, kein Zeitgeber), dann blendet die Leiste aus. Neuer Kampf: `BBFX.reset()` in `startBattle`.
- **Aktualisieren nur bei Änderung:** `BBFX.sync(foes,over)` läuft einmal je Bild in `stepBattle` (ca. 10 µs) und schreibt nur, wenn sich Prozent, Anteil (über `CFG.eps`), Phase oder Boss geändert haben. Füllung und Nachlauf über `transform:scaleX` (kein Layout), Nachlauf und Gleiten per CSS-Übergang. Zeichenfolgen entstehen nur bei Änderung.
- **Kein Spielzustand:** Kampfwerte, HP und Wut werden nur gelesen. Die Leiste fängt keine Berührungen ab (`pointer-events:none`) und beachtet `prefers-reduced-motion`.
- **Prüfung:** `tests/bossleiste.js <www> [Port]` (ohne Port: Rechnung, Zeilen-Pool, Quelltext; mit Port: Weltboss, Prozent, Phase, zweiter Boss, Wechsel, 3-Zeilen-Grenze, Tod und Ausblenden, Ruhe ohne DOM-Schreibvorgänge, Kampf ohne Boss, Kampfende). In `tests/schnell.sh`.

## 34. Organische Blitze (ab Patch 0.30)
Neue Datei `bolt.js` (`BOLT`, rein Anzeige, kein Kampfwert), lädt nach `wingfx.js` und **vor** `armorfx.js`/`skillfx.js`. Ersetzt die starre Zickzack-Bahn des Blitzrufs und die geraden roten Striche der Stufe-14-Rüstung.
- **Aufbau eines Blitzes (`BOLT.gen`):** Hauptkanal (Mittelpunkt-Verschiebung, jede Teilung mit halber Streuung), 2 bis 6 Seitenäste (Gabeln, leicht nach unten gebogen, `CFG.fork`) und kurze Zweitäste, gespeichert als Strecken in festen Puffern (`CFG.maxSeg` = 112 je Platz). Neuer Blitz = nur anderer Keim (`seed`), derselbe Keim ergibt denselben Blitz.
- **Bewegung (`BOLT.show`):** `CFG.strike` = drei Wiederentladungen kurz hintereinander (Abstand 0,05 s), jede mischt den Hauptkanal mit dem vorigen (`mix`, Pfad springt, Endpunkte bleiben), dazu heller Kern, der schnell abfällt, und Restglühen (`CFG.glowDecay`, stetig abklingend). Der Pfad wird nur beim Wechsel einer Entladung neu erzeugt, nicht jedes Bild.
- **Entladungen um die ganze Figur:** `BOLT.arc` (Sofort-Platz 0) und `BOLT.bodyPoint(hx,hy,hs,u,v,l,r,t)` (Punkt im Figurenumriss relativ zum Fuß-Mittelpunkt: `v`=0 am Bodenkreis, `v`=1 über Kopf, Helm, Hörnern und Waffe, `u` von links nach rechts). `l/r/t` ist die **gemessene Ausdehnung** (`HLAY.box`, §11, inklusive Flügel und Aura); fehlt sie, gilt das Ersatzmaß `CFG.arc.L/R/T`. **Nichts endet auf Halshöhe** (bis 0.30 war die Rumpfhöhe auf 58 Einheiten begrenzt, das schnitt die Blitze am Kinn ab). Der Blitzruf lädt die Axt mit bis zu `CFG.arc.n[GQ]` Entladungen um den Helden auf (Pfad wechselt 30-mal je Sekunde, keine auf sparsamer Stufe) und setzt beim Einschlag zwei kurze Bodenentladungen.
- **Stufe 14:** Rote Variante `BOLT.PAL.red` (Hof, Hülle, Kern). Der Blitzruf eines Stufe-14-Helden ist rot; die Blitze auf der Rüstung (`armorfx.js`) sind organisch und laufen **über die ganze Figur**, vom Bodenkreis bis über Kopf, Helm und Hörner, seitlich über Waffe und Aura. Es gibt **keinen `c.clip` auf die Rüstung** mehr (der schnitt ab dem Hals ab); nur der Kasten um die Figur (`gen(..., a0,b0,a1,b1)`) begrenzt die Punkte. Das Feld kommt aus `TIER_ARMOR[14].field` (`side` Rand seitlich, `top` Zugabe über der obersten Figurenzeile, `ground` unter dem Fuß, `skip` Aussetzer); die oberste Zeile der Figur misst `make` einmal (`m.ty`, im LRU `ARMC`). Jeder zweite Blitz läuft von unten nach oben. Keine Krone.
- **Regeln:** Kein `Math.random` (feste Zahlenfolge je Keim, `BOLT.rand(seed,k)` zustandslos), nur `Float32Array`/`Uint16Array`/`Uint32Array` und wiederverwendete Zwischenfelder, **keine neuen Objekte im Bild**. Ring-Pool mit 24 Plätzen (`BOLT.alloc`, überschreibt den ältesten); weil er fest ist, steht er nicht in `guard.js`. Sparsame Grafikstufe (`GQ>=2`) lässt den Leuchthof weg. Alles auf dem 3-Pixel-Raster (`sn`).
- **Neuer Blitz-Effekt:** Platz holen (`alloc`), mit `gen` erzeugen (beim Start, nicht im Bild), im Bild nur `show`/`sketch`/`arc`. Farben als `#rrggbb`.
- **Prüfung:** `tests/blitz.js <www> [Port]` (ohne Port: Quelltext, Erzeugen, Gabeln, Grenzen, Kasten, Flackern, Restglühen, Ring-Pool, Pivot, Zeichenzustand, Speicher über 20000 Blitze; mit Port: Blitzruf im echten Kampf und die Blitze eines Stufe-14-Helden gegen die Figur gemessen, mit und ohne Blitze gezeichnet, Differenzbild über 40 Bilder: Spitze, Fuß, Seiten, kein Abschneiden am Rand). Dazu `tests/blitzruf.js` und `tests/fluegel-ruestung.js`. In `tests/schnell.sh`.

## 22. Schnelle Tests
`sh tests/schnell.sh <www> [Port]` läuft alle Tests ohne Browser in etwa 10 s, mit Port zusätzlich Arena, Fusion und `sim-unabhaengig` (etwa 40 s). Für kleine Patches reicht das. Die lange Regression (Abschnitt 8) nur vor einer Übernahme nach `main`, wenn viel am Kampf geändert wurde.

## 8. Vor jedem Release
Regressionstests (passive Effekte, Signatur-Künste, Homescreen, Tutorial, Story-Figuren, legendäre Künste), Stresstest (0 fehlerhafte Bilder),
`tests/sim-unabhaengig.js` (Kämpfe schwanken von Lauf zu Lauf um wenige Lebenspunkte, auch ohne Änderung am Code: bei einer einzelnen Abweichung bis zu 3× wiederholen, nur eine bleibende Abweichung zählt), `tests/dirty-flags.js`, `tests/stufen.js`, `tests/raten.js`, `tests/faehigkeiten.js`, `tests/sonder.js`, `tests/layout.js`, `tests/layout-ansichten.js`, `tests/anfuehrer.js`, `tests/skalierung.js`, `tests/modi.js`, `tests/boss-ohne-limit.js`, `tests/effekte.js`, `tests/turm.js`, `tests/sprite-bosse.js`, `tests/dorf.js`, `tests/turm-bosse.js`, `tests/fusion.js`, `tests/arena.js`, `tests/aufstieg.js`, `tests/auren.js`, `tests/stil.js`, `tests/vielfalt.js`, `tests/fluegel-ruestung.js`, `tests/roster.js`, `tests/helden-sprites.js` (schnell: `tests/schnell.sh`). Branch-Builds sind Pre-Releases und erreichen die Freunde nicht.
