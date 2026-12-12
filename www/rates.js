/* rates.js · Beschwörungsraten, zentral und rein als Daten + eine kleine Würfel-Funktion.
   Ändern: nur die Zahlen in SUMMON anpassen. Alle Gewichte sind GANZE Zahlen; die Wahrscheinlichkeit einer Stufe ist
   Gewicht / Summe der Gewichte. Es wird nie mit Kommazahlen verglichen, deshalb gibt es keine Rundungsfehler. */
const SUMMON={
  /* Stufe → Gewicht (Kristall-, Wochen-, Element- und Waffenportal) */
  weights:{1:360000,2:250000,3:170000,4:110000,5:20000,6:35000,7:22000,8:13000,9:8000,10:4500,11:2500,12:2000,13:1200,14:800},
  /* Mythisches Portal (mindestens Stufe 3), unverändert gegenüber vorher: 70 % / 24 % / 6 % */
  myth:{3:70,4:24,5:6},
  pityAfter:60,   // Garantie: so viele Züge ohne Stufe ≥ pityMin, dann ist der nächste Zug mindestens pityMin
  pityMin:5,
  ten:{std:3,myth:4},  // letzter Zug eines 10ers: mindestens diese Stufe, wenn bis dahin keine kam
  base:5          // Stufen über 5 werden als entwickelter 5★-Held gezogen (Stufe − 5 Entwicklungen)
};

/* Würfeln: ganze Zahl in [0, Summe) ohne Kommavergleich. min = niedrigste erlaubte Stufe (für Garantien):
   dann zählen nur noch die Gewichte ab min, die Verhältnisse bleiben erhalten. */
function rollWeighted(weights,min,rnd){
  let total=0;const tiers=[],cum=[];
  for(const k of Object.keys(weights).map(Number).sort((a,b)=>a-b)){const w=weights[k]|0;if(k>=(min||1)&&w>0){total+=w;tiers.push(k);cum.push(total)}}
  if(!total)return min||1;
  /* floor(zufall * total) kann bei extremem Zufallswert gleich total werden: auf total-1 begrenzen */
  const roll=Math.min(total-1,Math.floor((rnd||Math.random)()*total));
  for(let i=0;i<cum.length;i++)if(roll<cum[i])return tiers[i];
  return tiers[tiers.length-1]}

const rateTotal=(w)=>Object.values(w||SUMMON.weights).reduce((a,b)=>a+(b|0),0);
/* Prozent für die Anzeige (nur Anzeige, nie zum Würfeln): echte Wahrscheinlichkeit = Gewicht / Summe */
const ratePct=(t,w)=>{const W=w||SUMMON.weights,s=rateTotal(W);return s?(W[t]||0)/s*100:0};
/* Prüfung der Einstellungen: Summe und Auffälligkeiten */
function rateCheck(){const s=rateTotal(),w=SUMMON.weights,warn=[];
  if(s!==1000000)warn.push('Summe '+s+' statt 1.000.000');
  for(let t=1;t<14;t++)if((w[t+1]|0)>(w[t]|0)&&t>=5)warn.push('Stufe '+(t+1)+' häufiger als Stufe '+t);
  return{total:s,ok:s===1000000,warn}}

/* Ein Zug mit Garantie. state.pity zählt Züge ohne Stufe ≥ pityMin. Gibt die gezogene Stufe zurück.
   - Normale Stufe nach den Gewichten (min = Untergrenze, z. B. letzter Zug im 10er).
   - Ist die Garantie fällig und die Stufe niedriger als pityMin, wird sie auf pityMin angehoben (nicht höher).
   - Jede Stufe ≥ pityMin setzt den Zähler zurück, auch Jackpots. */
function pullTier(state,weights,min,rnd){
  let t=rollWeighted(weights,min,rnd);
  state.pity=(state.pity|0)+1;
  if(state.pity>=SUMMON.pityAfter&&t<SUMMON.pityMin)t=SUMMON.pityMin;
  if(t>=SUMMON.pityMin)state.pity=0;
  return t}
