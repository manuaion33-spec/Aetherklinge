/* UI-Paket D (Patch 4.53, CLAUDE.md §104): reine Anzeige-Helfer für Beschwörung und Ausrüstung.
   Kein DOM, kein Spielstand, kein Zufall, keine Uhr. Alle Eingaben sind Zahlen; die Regeln selbst bleiben in rates.js, gear.js, salvage.js.
   Wird nur beim Aufbau der Ansichten aufgerufen, nie im Bild. */
const UID=(()=>{
  const n0=v=>{v=+v;return v>0&&isFinite(v)?Math.floor(v):0};
  /* Anteil 0..1 für eine Leiste (feste Länge, nur die Füllung ändert sich) */
  const frac=(v,max)=>{v=+v;max=+max;if(!(max>0)||!isFinite(v))return 0;return Math.max(0,Math.min(1,v/max))};
  /* Grund, warum ein Zug gesperrt ist; nur abgefragt, wenn gateCan() nein sagt. Reihenfolge wie gateCan: Lager, Gratis-Tag, Juwelen. */
  function gateWhy(room,n,free,used,gems,cost){room=n0(room);n=n0(n)||1;
    if(room<n)return room<1?'Lager voll':`Lager: ${n-room} Pl. fehlen`;
    if(free)return used?'Morgen wieder':'';
    const miss=n0(cost)-n0(gems);return miss>0?`Es fehlen ${miss} Juwelen`:''}
  /* Garantie-Leiste: wie weit der Zähler ist (left = Züge bis zur sicheren Stufe) */
  function pity(count,after){after=n0(after)||1;const c=Math.min(n0(count),after);return{left:Math.max(0,after-c),f:frac(c,after)}}
  /* Lager-Zustand: go (Platz), warn (für ein 10er zu wenig), full (voll) */
  function stock(used,cap,ten){used=n0(used);cap=n0(cap);const fr=Math.max(0,cap-used);
    return{used,cap,free:fr,f:frac(used,cap),st:fr<1?'full':fr<(n0(ten)||10)?'warn':'go'}}
  /* fehlende Menge (0 = genug) */
  const lack=(have,need)=>Math.max(0,n0(need)-n0(have));
  /* Leerer Inventar-Filter: eigener Text statt „Noch keine Ausrüstung“, wenn es Teile gibt */
  const FN=Object.freeze({frei:'freien Teile',an:'angelegten Teile',leg:'Teile ab Legendär',pr:'Prestige-Teile (Stufe 10–14)',ae:'Äther-Teile (Stufe 15–20, nur im Äther ab dem Äther-Tor)'});
  function gearEmpty(filter,total){if(n0(total)<1||!FN[filter])return'Noch keine Ausrüstung. Besiege Gegner oder lass Brom etwas schmieden.';
    return`Keine ${FN[filter]}. Wähle „Alle“, um alle ${n0(total)} Teile zu sehen.`}
  /* Leerzeichen vor „%“ und „★“ fest, damit Kachel-Texte nicht vor dem Zeichen umbrechen */
  const nb=t=>String(t==null?'':t).replace(/ (%|★)/g,'\u00a0$1');
  return Object.freeze({frac,gateWhy,pity,stock,lack,gearEmpty,nb,FN})})();
