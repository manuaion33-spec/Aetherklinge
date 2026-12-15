/* Zentrale Zahlen der 14-Stufen-Progression (ab Patch 4.12, CLAUDE.md §62; Schritt 2 = Patch 4.13, §63 hat die Kurven geglättet).
   Reine Daten, kein DOM, kein Zeichnen, kein Speicher, kein Zufall, keine Uhr. Geladen VOR data.js.
   Schritt 1 bündelte die Zahlen unverändert, Schritt 2 hat sie geglättet (Begründung und Vorher/Nachher: CLAUDE.md §63, Prüfung: tests/progression.js).
   Wer eine Stufen-Zahl ändern will, ändert sie ausschließlich hier. "Stufe" meint die Entwicklungsstufe 1 bis 14 (er = r + ev). */
const PROG=(()=>{
  const MIN=1,MAX=14;

  /* Ab welcher Stufe etwas gilt (Spiellogik; rein optische Schwellen bleiben in tiers.js, draw.js, wings.js, vfxdata.js) */
  const UNLOCK=Object.freeze({
    meister:5,    /* Meister-Kunst (Leiste bis 200), Seelenband, Elementwirkung an der Kunstleiste */
    ultra:6,      /* Ultra-Kunst mit eigener Leiste */
    prestige:10,  /* Evolutions-Pfad (Seelenpfad) */
    aufstieg:14   /* Aufstieg Rang I–V (ascend.js: NEED_ER) */
  });

  /* Kosten einer Stufe (evoCost): Edelsteine ab 5, Kristalle ab 7 */
  const COST=Object.freeze({essPer:4,goldPer:500,gemsFrom:5,gemsPer:5,gemsBase:4,krisFrom:7,krisBase:6});

  /* Level-Kappen je Stufe (Index = Stufe, 0 ist leer) */
  const CAP=Object.freeze([0,20,35,50,70,100,125,150,175,195,210,225,240,250,260]);   /* streng steigend, nie unter dem alten Wert (alte Spielstände laden ohne Kappen-Bruch) */

  /* Stufen-Bonus auf die Werte (roster.js: grow): bis zur Stufe knee linear (+step je Stufe), danach sanft beschleunigt und wieder abflachend:
     at + step·t + (qn/qd)·t² mit t = Stufe − knee. Fixpunkte grow(1)=1, grow(5)=2,5, grow(14)=11,5 (vorher: Knick auf +40 % bei Stufe 6). */
  const GROW=Object.freeze({knee:5,step:.375,at:2.5,qn:5,qd:72});

  /* Kopplung des Stufen-Bonus an das Level (Patch 4.11): auf Level 1 wirkt min, ab Level lv voll (roster.js: gate, growAt) */
  const GATE=Object.freeze({min:.2,lv:40});

  /* Kunstkraft der Roster-Helden (roster.js: artP): 1 + per·(Stufe−1) bis Stufe max, danach +tail je Stufe (Stufe 14 = 2,26) */
  const ARTP=Object.freeze({per:.18,max:5,tail:.06});

  /* Effekt-Deckel über der Referenz-Kunstkraft (abilities.js POW): DoT-Gewicht und Deckel, Fluch-Stapel */
  const DOT=Object.freeze({w:.35,max:2.2});
  const CURSE=Object.freeze({cap:5,step:1.6,bonusMax:2});

  /* Anführer-Skalierung, EINE Quelle: +per je Stufe über der Grundstufe (from), Deckel max (Stufe 14 = ×1,52). Roster-Anführer starten bei Stufe 1,
     Pool-/Altanführer bei ihrer eigenen Grundstufe (abilities.js: LEAD.evPer/evMax) */
  const LEADER=Object.freeze({from:1,per:.04,max:1.52});

  /* Stärke der Ausrüstung je Stufe (Index = Stufe) (gear.js: MUL) */
  /* Stufe 1–5 wie bisher 1+0,25·(Stufe−1); ab 5 quadratisch 2+0,25·t+0,01914·t² (t = Stufe−5) bis 5,8: Schritte fallen von +13,5 % auf +11 %, höchstens ±3,3 % vom alten Wert.
     Gespeicherte Items behalten ihren Wert (value() wird nur beim Erzeugen und Aufwerten gerechnet). */
  const GEAR_MUL=Object.freeze([0,1,1.25,1.5,1.75,2,2.269,2.577,2.922,3.306,3.728,4.189,4.688,5.225,5.8]);

  /* Beschwörungs-Gewichte je Stufe, ganzzahlig, streng fallend, Summe genau 1 000 000 (rates.js: SUMMON.weights). Stufe 5 hat jetzt 6,28 % (vorher 2 %), Stufe ≥ 6 zusammen 7,22 % (vorher 8,91 %) */
  const RATES=Object.freeze({1:340000,2:240000,3:170000,4:115000,5:62840,6:32000,7:18000,8:10000,9:5600,10:3100,11:1700,12:950,13:520,14:290});

  /* kleine reine Hilfen */
  const clamp=s=>Math.max(MIN,Math.min(MAX,s|0));
  const cap=s=>CAP[clamp(s)];
  const evoCost=er=>({ess:er*COST.essPer,gold:er*er*COST.goldPer,gems:er>=COST.gemsFrom?COST.gemsPer*(er-COST.gemsBase):0,kris:er>=COST.krisFrom?er-COST.krisBase:0});

  return Object.freeze({MIN,MAX,UNLOCK,COST,CAP,GROW,GATE,ARTP,DOT,CURSE,LEADER,GEAR_MUL,RATES,clamp,cap,evoCost});
})();
if(typeof module!=='undefined')module.exports=PROG;
