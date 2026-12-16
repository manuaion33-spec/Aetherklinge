/* Zerlegen von Ausrüstung (Patch 4.37). Reine Regeln: kein DOM, kein Spielstand, kein Zufall.
   Staubwert, Gruppen je Seltenheit, Auswahl und Schutzregeln für das Massen-Zerlegen. Anzeige und Ausführung: game.js (openBulk). */
const SALV=(()=>{
  const F=Object.freeze;
  const CFG=F({
    itemK:3,          /* Staub je Teil = Seltenheit² × 3 (wie bisher beim Einzel- und Auto-Zerlegen) */
    talK:4,           /* Talisman: Seltenheit² × 4 (wie bisher) */
    protectFrom:5     /* ab dieser Seltenheit (Legendär+) nur mit zweiter Bestätigung */
  });
  const rOf=x=>{const r=x&&x.r;return r>0&&isFinite(r)?Math.floor(r):0};
  const dust=it=>{const r=rOf(it);return r*r*CFG.itemK};
  const dustTal=t=>{const r=rOf(t);return r*r*CFG.talK};
  const prot=r=>r>=CFG.protectFrom;
  /* Gruppen der freien Teile (worn(u) = wird getragen → ausgeschlossen), nach Seltenheit absteigend */
  function groups(items,worn){const m=new Map();
    for(const it of items){if(!it||worn(it.u))continue;const r=rOf(it);let g=m.get(r);if(!g){g={r,n:0,dust:0};m.set(r,g)}g.n++;g.dust+=dust(it)}
    return [...m.values()].sort((a,b)=>b.r-a.r)}
  /* gewählte Teile: sel = Objekt {Seltenheit:true}; getragene sind nie dabei */
  const pick=(items,worn,sel)=>items.filter(it=>it&&!worn(it.u)&&sel[rOf(it)]===true);
  const total=list=>{let d=0;for(const it of list)d+=dust(it);return d};
  const risky=sel=>{for(const k in sel)if(sel[k]===true&&prot(+k))return true;return false};
  return F({CFG,dust,dustTal,prot,groups,pick,total,risky});
})();
