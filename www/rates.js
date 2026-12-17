/* rates.js · Beschwörungsraten, zentral und rein als Daten + eine kleine Würfel-Funktion.
   Ändern: nur die Zahlen in SUMMON anpassen. Alle Gewichte sind GANZE Zahlen; die Wahrscheinlichkeit einer Stufe ist
   Gewicht / Summe der Gewichte. Es wird nie mit Kommazahlen verglichen, deshalb gibt es keine Rundungsfehler. */
const SUMMON={
  /* Stufe → Gewicht (das eine Beschwörungstor) */
  weights:{1:360000,2:250000,3:170000,4:110000,5:20000,6:35000,7:22000,8:13000,9:8000,10:4500,11:2500,12:2000,13:1200,14:800},
  pityAfter:60,   // Garantie: so viele Züge ohne Stufe ≥ pityMin, dann ist der nächste Zug mindestens pityMin
  pityMin:5,
  ten:{std:3},         // letzter Zug eines 10ers: mindestens diese Stufe, wenn bis dahin keine kam
  base:5,         // Stufen über 5 werden als entwickelter 5★-Held gezogen (Stufe − 5 Entwicklungen)
  /* Ab Patch 0.23 gibt es genau EIN Beschwörungstor. Kosten in Juwelen, einmal am Tag gratis (nur 1×).
     refund: Juwelen je Sonder-Ticket aus alten Spielständen (früherer Tauschkurs), einmalige Erstattung in gateMigrate. */
  GATE:Object.freeze({k:'aether',n:'Aethertor',t:'Aethertor',c1:5,c10:45,refund:12,cap:9999}),
  /* Sonder-Züge (ab Patch 4.45): Jeder Zug am Tor kann selten einen Lichtbruch (15★–17★) oder einen Riss-Zug (18★–20★) auslösen.
     trigger: Auslöser je Million Züge (ganze Zahl). weights: Stufe → Gewicht innerhalb des Sonder-Zugs (ganze Zahlen, Summe 1.000.000).
     lightMax: bis zu dieser Stufe heißt der Sonder-Zug „Lichtbruch“, darüber „Riss-Zug“. Die regulären Gewichte (oben) bleiben 1–14.
     Wahrscheinlichkeit je Zug = trigger/1e6 · Gewicht/1e6, z. B. 20★: 0,1 % · 2,5 % = 1 zu 40.000.
     Balance 4.55 (CLAUDE.md §106): Auslöser 0,5 % → 0,1 %, damit 15★ (0,044 %) seltener ist als 14★ (0,0799 %) statt fast dreimal so häufig.
     Ab 14★ wird jede Stufe um den Faktor 0,55–0,62 seltener (curve.lo…hi); der Schritt 17★ → 18★ (Lichtbruch → Riss-Zug) ist der steilste
     (curve.edge, 0,44), damit die Grenze sichtbar bleibt. 20★ bleibt 1 zu 40.000. Lichtbruch 86,4 % der Sonder-Züge, Riss-Zug 13,6 %. */
  RIFT:Object.freeze({on:1,trigger:1000,lightMax:17,
    weights:Object.freeze({15:440000,16:265000,17:159000,18:70000,19:41000,20:25000}),
    curve:Object.freeze({from:14,lo:.5,hi:.65,edge:.5}),
    name:Object.freeze({light:'Lichtbruch',rift:'Riss-Zug'})})
};
Object.freeze(SUMMON.weights);
/* Sonder-Zug würfeln: genau EIN Zufallswert je Zug für den Auslöser (ganze Zahl in [0, 1.000.000)), bei Treffer ein zweiter für die Stufe.
   Gibt 0 (kein Sonder-Zug) oder die Stufe 15–20 zurück. Reine Rechnung, kein Spielstand. */
const RIFT_M=1000000;
function riftRoll(rnd,cfg){const C=cfg||SUMMON.RIFT,R=rnd||Math.random;if(!C.on)return 0;
  const roll=Math.min(RIFT_M-1,Math.floor(R()*RIFT_M));if(roll<RIFT_M-(C.trigger|0))return 0;   /* nur die obersten trigger von 1.000.000 öffnen den Riss: rnd()=0 ist nie ein Sonder-Zug */
  return rollWeighted(C.weights,15,R)}
/* Art eines Sonder-Zugs: 'light' (Lichtbruch, 15–17), 'rift' (Riss-Zug, 18–20) oder '' (regulär) */
const riftKind=t=>t>SUMMON.RIFT.lightMax?'rift':t>=15?'light':'';
const riftName=t=>{const k=riftKind(t);return k?SUMMON.RIFT.name[k]:''};
/* Wahrscheinlichkeit einer Sonder-Stufe je Zug in Prozent (nur Anzeige) */
const riftPct=t=>{const C=SUMMON.RIFT,s=rateTotal(C.weights);return C.on&&s?(C.trigger/RIFT_M)*((C.weights[t]|0)/s)*100:0};
/* Wahrscheinlichkeit einer Stufe 1–20 je Zug in Prozent (nur Anzeige und Prüfung, nie zum Würfeln): regulär = Gewicht/Summe · (1 − Auslöser), Sonder-Stufe = riftPct */
const tierPct=t=>t>=15?riftPct(t):ratePct(t)*(SUMMON.RIFT.on?1-SUMMON.RIFT.trigger/RIFT_M:1);
/* Prüfung der Sonder-Zug-Einstellungen: Summe, Auslöser, streng fallend ab 16, nur Stufen 15–20, dazu die Kurve ab curve.from (14★):
   jede Stufe seltener als die vorige, Schritt zwischen curve.lo und curve.hi, Schritt Lichtbruch → Riss-Zug höchstens curve.edge und der steilste.
   Verglichen wird ganzzahlig über Kreuz (Gewicht · Auslöser · Summen), Zahlen bleiben unter 2^53. */
function riftCheck(){const C=SUMMON.RIFT,w=C.weights,s=rateTotal(w),warn=[];
  if(s!==RIFT_M)warn.push('Sonder-Summe '+s+' statt 1.000.000');
  if(!(C.trigger>0&&C.trigger<RIFT_M&&Number.isInteger(C.trigger)))warn.push('Auslöser ungültig');
  for(const k in w){const t=+k;if(t<15||t>20||!Number.isInteger(w[k]))warn.push('Stufe '+k+' gehört nicht in den Sonder-Zug')}
  for(let t=15;t<20;t++)if((w[t+1]|0)>=(w[t]|0))warn.push('Sonder-Stufe '+(t+1)+' nicht seltener als '+t);
  const K=C.curve,sr=rateTotal(SUMMON.weights);
  if(C.on&&K&&sr>0){const sc=t=>t>=15?C.trigger*(w[t]|0)*sr:(SUMMON.weights[t]|0)*(RIFT_M-C.trigger)*s;   /* gemeinsamer Nenner RIFT_M·s·sr */
    let edge=1;for(let t=K.from;t<20;t++){const a=sc(t),b=sc(t+1),q=a?b/a:1;
      if(!(b<a))warn.push('Stufe '+(t+1)+' nicht seltener als '+t+' (je Zug)');
      if(t===C.lightMax){edge=q;if(q>K.edge)warn.push('Grenze Lichtbruch → Riss-Zug zu flach ('+q.toFixed(3)+')')}
      else if(q<K.lo||q>K.hi)warn.push('Schritt '+t+'★ → '+(t+1)+'★ = '+q.toFixed(3)+' außerhalb '+K.lo+'…'+K.hi)}
    for(let t=K.from;t<20;t++)if(t!==C.lightMax&&sc(t+1)/sc(t)<edge)warn.push('Schritt '+t+'★ → '+(t+1)+'★ steiler als die Grenze Lichtbruch → Riss-Zug')}
  return{total:s,ok:!warn.length,warn}}
/* ── Das eine Tor: reine Regeln (kein DOM, kein Zeichnen). Das Spiel nimmt die Helden auf (gainHero) und speichert. ── */
/* Kosten eines Vorgangs: n = 1 oder 10; gratis nur als 1×. -1 = nicht erlaubt. */
function gateCost(n,free){if(free)return n===1?0:-1;return n===1?SUMMON.GATE.c1:n===10?SUMMON.GATE.c10:-1}
/* ── Lager (Issue #31): die EINE Stelle für die Kapazität. Das Lager fasst höchstens STOCK.cap Einheiten: jeder besessene Held
   (ein Eintrag je Held) und jedes Duplikat, das im Lager liegt (s.dup[id] = Anzahl). Reine Regeln, kein DOM. ── */
const STOCK=Object.freeze({cap:1000});
const stockDup=s=>{let n=0;if(s&&s.dup&&typeof s.dup==='object')for(const k in s.dup){const v=s.dup[k];if(Number.isFinite(v)&&v>0)n+=Math.floor(v)}return n};
const stockUsed=s=>(s&&s.owned&&typeof s.owned==='object'?Object.keys(s.owned).length:0)+stockDup(s);
const stockFree=s=>Math.max(0,STOCK.cap-stockUsed(s));
/* Passen n neue Einheiten noch ins Lager? (Einzel: n = 1, Zehner: n = 10; ein Zehner braucht zehn freie Plätze.) */
const stockRoom=(s,n)=>stockFree(s)>=n;
/* Älteren und fremden Spielständen wieder Ordnung geben: dup nur für besessene Helden, ganze Zahlen ≥ 1, Summe nie über die Kapazität
   (zuerst werden die größten Stapel gekürzt). Gibt die Zahl entfernter Einheiten zurück. Alte Spielstände ohne dup bekommen {}. */
function stockMigrate(s){
  if(!s||typeof s!=='object')return 0;
  const src=s.dup&&typeof s.dup==='object'&&!Array.isArray(s.dup)?s.dup:{},out={};let cut=0;
  for(const k in src){const v=src[k],keep=s.owned&&s.owned[k]&&Number.isFinite(v)&&v>=1?Math.floor(v):0;if(keep)out[k]=keep;else if(Number.isFinite(v)&&v>0)cut+=Math.floor(v)}
  s.dup=out;
  const heroes=s.owned&&typeof s.owned==='object'?Object.keys(s.owned).length:0;
  let over=heroes+stockDup(s)-STOCK.cap;
  while(over>0){let big=null;for(const k in out)if(!big||out[k]>out[big])big=k;if(!big)break;const d=Math.min(over,out[big]);out[big]-=d;over-=d;cut+=d;if(!out[big])delete out[big]}
  return cut}
/* Prüft Bestand, Lagerplatz und Gratis-Zug (day = heutiges Datum als Text). Verändert nichts. */
function gateCan(s,n,free,day){const c=gateCost(n,free);if(c<0||!s)return false;
  if(!stockRoom(s,n))return false;
  if(free)return!!day&&s.free!==day;
  return Number.isFinite(s.gems)&&s.gems>=c}
/* Der Pool des Tors: die 24 Roster-Helden, gleich wahrscheinlich; die Stufe ist die Entwicklungsstufe (gainHero). */
const gatePool=()=>typeof RST!=='undefined'?RST.pool():HEROES.filter(h=>!h.ex&&!h.cat);
function gateHero(rnd){const p=gatePool();return p[Math.min(p.length-1,Math.floor((rnd||Math.random)()*p.length))]}
/* Ein Beschwörungsvorgang: prüft, zieht Juwelen ab (bzw. setzt den Gratis-Tag), würfelt mit Garantie und 10er-Untergrenze.
   Gibt [{tier,h}] zurück oder null, wenn die Mittel fehlen (dann bleibt der Spielstand unverändert). */
function gatePull(s,n,free,day,rnd){
  if(!gateCan(s,n,free,day))return null;
  if(free)s.free=day;else s.gems-=gateCost(n,false);
  const res=[];
  for(let i=0;i<n;i++){const min=n===10&&i===n-1&&!res.some(x=>x.tier>=SUMMON.ten.std)?SUMMON.ten.std:1;
    const tier=pullTierX(s,SUMMON.weights,min,rnd);res.push({tier,h:gateHero(rnd),rift:riftKind(tier)})}
  return res}
/* Alte Spielstände (bis 0.22): sechs Tore, Sonder-Tickets. Einmalig: Tickets zu Juwelen erstatten, alte Felder entfernen.
   Gibt die erstatteten Juwelen zurück (0, wenn nichts zu tun war). */
const GATE_OLD=['banner','bel','stk','spity','sgift'];
function gateMigrate(s){if(!s||typeof s!=='object'||s.gate===SUMMON.GATE.k)return 0;
  const t=Math.max(0,Math.min(SUMMON.GATE.cap,Math.floor(Number.isFinite(s.stk)?s.stk:0))),g=t*SUMMON.GATE.refund;
  if(g)s.gems=(Number.isFinite(s.gems)&&s.gems>0?s.gems:0)+g;
  for(const k of GATE_OLD)delete s[k];
  s.gate=SUMMON.GATE.k;return g}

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
/* Ein Zug am Tor: zuerst der Sonder-Zug (Lichtbruch/Riss-Zug, eigener Zufallswert), sonst der reguläre Zug mit Garantie.
   Ein Sonder-Zug zählt als Zug und erfüllt Garantie und 10er-Untergrenze (Stufe ≥ 15). */
function pullTierX(state,weights,min,rnd){const r=riftRoll(rnd);if(r){state.pity=0;return r}return pullTier(state,weights,min,rnd)}
