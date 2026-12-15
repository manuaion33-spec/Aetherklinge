/* Loadout-Anzeige (Patch 4.28, CLAUDE.md §78): nur Liste, Knöpfe und Hinweise. Alle Regeln und Änderungen am Spielstand
   liegen in loadouts.js (LOAD); hier wird nichts berechnet. Keine Bilder, kein Frame-Loop, nur beim Öffnen und Tippen. */
const LOADV=(()=>{
  let armed=null;   /* Zweiter Tipp nötig für Überschreiben/Löschen: z. B. 's3' oder 'd3' */
  const dot=h=>`<i class="edot" style="--ec:${ELEM[h.el].c}"></i>`;
  function sum(e){const hs=e.team.map(id=>HEROES[id]).filter(Boolean),n=Object.values(e.eq).reduce((a,p)=>a+(p[0]!=null)+(p[1]!=null),0)+Object.keys(e.tal).length;
    return`<span class="ldh">${hs.map(dot).join('')}</span> ${hs.length?`Anf. ${esc(hs[0].name)} · ${hs.length} ${hs.length===1?'Held':'Helden'}`:'Helden fehlen'} · ${n} ${n===1?'Teil':'Teile'}`}
  function row(i,e){const a=k=>armed===k+i;
    return`<div class="ldrow${e?'':' ldem'}"><b class="ldn">${i+1}</b><div class="ldt"><span>${e?esc(e.n||'Loadout '+(i+1)):'Leer'}</span><small>${e?sum(e):'Noch nichts gespeichert'}</small></div>
      ${e?`<button type="button" class="btn alt ldb" data-a="l${i}">Laden</button>`:''}
      <button type="button" class="btn ldb${a('s')?' warn':''}" data-a="s${i}">${e?(a('s')?'Sicher?':'Speichern'):'Speichern'}</button>
      ${e?`<button type="button" class="btn alt ldx${a('d')?' warn':''}" data-a="d${i}" aria-label="Loadout ${i+1} löschen">${a('d')?'?':'✕'}</button>`:''}</div>`}
  function open(){LOAD.fix(save);const acts={x:()=>{armed=null;closeModal()}};
    for(let i=0;i<LOAD.SLOTS;i++){
      acts['l'+i]=()=>{armed=null;const r=LOAD.apply(save,save.loads[i]);if(r.ok){store();SFX.tap();renderTeam()}info(r.ok?`Loadout ${i+1} geladen`:'Laden nicht möglich',esc(LOAD.report(r)))};
      acts['s'+i]=()=>{if(save.loads[i]&&armed!=='s'+i){armed='s'+i;open();return}armed=null;LOAD.put(save,i,LOAD.snapshot(save,'Loadout '+(i+1)));store();SFX.tap();open()};
      acts['d'+i]=()=>{if(armed!=='d'+i){armed='d'+i;open();return}armed=null;LOAD.del(save,i);store();open()}}
    modal(`<h2>Loadouts</h2><p class="sub">Merkt Team, Anführer (Platz 1) und Ausrüstung samt Relikten und Talismanen. Fehlendes wird beim Laden übersprungen.</p>
      <div class="ldlist">${save.loads.map((e,i)=>row(i,e)).join('')}</div><div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,acts)}
  return Object.freeze({open})
})();
$('fLoad').addEventListener('click',()=>{SFX.tap();LOADV.open()});
