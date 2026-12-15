/* Zentrale Zahlen der 14-Stufen-Progression (ab Patch 4.12, Schritt 1, CLAUDE.md §62).
   Reine Daten, kein DOM, kein Zeichnen, kein Speicher, kein Zufall, keine Uhr. Geladen VOR data.js.
   Schritt 1 bündelt nur: Jeder Wert steht hier genauso, wie er vorher verstreut im Code stand (siehe tests/progression-identitaet.js).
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
  const CAP=Object.freeze([0,20,35,50,70,100,120,150,170,190,200,210,220,230,250]);

  /* Stufen-Bonus auf die Werte: bis zum Knick (Stufe 5) linear, danach wächst der Wert um tail·at je Stufe (roster.js: grow) */
  const GROW=Object.freeze({knee:5,step:.375,at:2.5,tail:.4});

  /* Kopplung des Stufen-Bonus an das Level (Patch 4.11): auf Level 1 wirkt min, ab Level lv voll (roster.js: gate, growAt) */
  const GATE=Object.freeze({min:.2,lv:40});

  /* Kunstkraft der Roster-Helden: 1 + per·(Stufe−1), höchstens bis Stufe max (roster.js: artP) */
  const ARTP=Object.freeze({per:.18,max:5});

  /* Anführer-Skalierung (zwei Wege, unverändert): Roster-Anführer (roster.js SC) und Pool-/Altanführer (abilities.js LEAD) */
  const LEADER=Object.freeze({roster:Object.freeze({from:1,per:.04,max:1.52}),pool:Object.freeze({per:.05,max:1.5})});

  /* Stärke der Ausrüstung je Stufe (Index = Stufe) (gear.js: MUL) */
  const GEAR_MUL=Object.freeze([0,1,1.25,1.5,1.75,2,2.3,2.6,2.9,3.2,3.7,4.2,4.7,5.2,5.8]);

  /* Beschwörungs-Gewichte je Stufe, ganzzahlig (rates.js: SUMMON.weights). Summe 999 000 */
  const RATES=Object.freeze({1:360000,2:250000,3:170000,4:110000,5:20000,6:35000,7:22000,8:13000,9:8000,10:4500,11:2500,12:2000,13:1200,14:800});

  /* kleine reine Hilfen */
  const clamp=s=>Math.max(MIN,Math.min(MAX,s|0));
  const cap=s=>CAP[clamp(s)];
  const evoCost=er=>({ess:er*COST.essPer,gold:er*er*COST.goldPer,gems:er>=COST.gemsFrom?COST.gemsPer*(er-COST.gemsBase):0,kris:er>=COST.krisFrom?er-COST.krisBase:0});

  return Object.freeze({MIN,MAX,UNLOCK,COST,CAP,GROW,GATE,ARTP,LEADER,GEAR_MUL,RATES,clamp,cap,evoCost});
})();
if(typeof module!=='undefined')module.exports=PROG;
