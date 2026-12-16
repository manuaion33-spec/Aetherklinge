/* Loadout-Anzeige (Patch 4.28, CLAUDE.md §78): nur Liste, Knöpfe und Hinweise. Alle Regeln und Änderungen am Spielstand
   liegen in loadouts.js (LOAD); hier wird nichts berechnet. Keine Bilder, kein Frame-Loop, nur beim Öffnen und Tippen. */
const LOADV=(()=>{
  let armed=null;   /* Zweiter Tipp nötig für Überschreiben/Löschen: z. B. 's3' oder 'd3' */
  const dot=h=>`<i class="edot" style="--ec:${ELEM[h.el].c}"></i>`;
  function sum(e){const hs=e.team.map(id=>HEROES[id]).filter(Boolean),n=Object.values(e.eq).reduce((a,p)=>a+p.filter(x=>x!=null).length,0)+Object.keys(e.tal).length;
    return`<span class="ldh">${hs.map(dot).join('')}</span> ${hs.length?`Anf. ${esc(hs[0].name)} · ${hs.length} ${hs.length===1?'Held':'Helden'}`:'Helden fehlen'} · ${n} ${n===1?'Teil':'Teile'}`}
  function row(i,e){const a=k=>armed===k+i;
    return`<div class="ldrow${e?'':' ldem'}"><b class="ldn">${i+1}</b><div class="ldt"><span>${e?esc(LOAD.label(e,i)):'Leer'}</span><small>${e?sum(e):'Noch nichts gespeichert'}</small></div>
<div class="ldbs">      ${e?`<button type="button" class="btn alt ldb" data-a="l${i}">Laden</button>`:''}
        <button type="button" class="btn ldb${a('s')?' warn':''}" data-a="s${i}">${e?(a('s')?'Sicher?':'Speichern'):'Speichern'}</button>
        ${e?`<button type="button" class="btn alt ldx" data-a="r${i}" aria-label="Loadout ${i+1} umbenennen">✎</button>`:''}
        ${e?`<button type="button" class="btn alt ldx${a('d')?' warn':''}" data-a="d${i}" aria-label="Loadout ${i+1} löschen">${a('d')?'?':'✕'}</button>`:''}</div></div>`}
  /* Umbenennen: kleines Fenster mit Eingabe und Kurznamen. Speichern übernimmt LOAD.rename, leer = Standardname. */
  const CHIPS=Object.freeze(['Story','Boss','Turm','Arena','Farmen','Event']);
  function ren(i){const e=save.loads[i];if(!e)return open();
    const done=()=>{LOAD.rename(save,i,$('ldIn').value);store();SFX.tap();open()},acts={ok:done,std:()=>{$('ldIn').value='';done()},x:()=>open()};
    CHIPS.forEach((c,k)=>{acts['c'+k]=()=>{const f=$('ldIn');f.value=LOAD.name(c);f.focus()}});
    modal(`<h2>Loadout ${i+1} umbenennen</h2><p class="sub">Höchstens ${LOAD.NAME_MAX} Zeichen. Leer lassen für „Loadout ${i+1}“.</p>
      <input id="ldIn" class="ldin" type="text" maxlength="${LOAD.NAME_MAX}" autocomplete="off" value="${esc(e.n)}" placeholder="Loadout ${i+1}" aria-label="Name">
      <div class="ldchips">${CHIPS.map((c,k)=>`<button type="button" class="btn alt ldc" data-a="c${k}">${c}</button>`).join('')}</div>
      <div class="acts"><button class="btn" data-a="ok" type="button">Speichern</button><button class="btn alt" data-a="std" type="button">Standard</button><button class="btn alt" data-a="x" type="button">Zurück</button></div>`,acts);
    const f=$('ldIn');f.addEventListener('keydown',k=>{if(k.key==='Enter'){k.preventDefault();done()}});f.focus();f.select()}
  function open(){LOAD.fix(save);const acts={x:()=>{armed=null;closeModal()}};
    for(let i=0;i<LOAD.SLOTS;i++){
      acts['l'+i]=()=>{armed=null;const r=LOAD.apply(save,save.loads[i]);if(r.ok){store();SFX.tap();renderTeam()}info(r.ok?`${esc(LOAD.label(save.loads[i],i))} geladen`:'Laden nicht möglich',esc(LOAD.report(r)))};
      acts['s'+i]=()=>{if(save.loads[i]&&armed!=='s'+i){armed='s'+i;open();return}armed=null;LOAD.put(save,i,LOAD.snapshot(save,save.loads[i]?save.loads[i].n:''));store();SFX.tap();open()};
      acts['r'+i]=()=>{armed=null;ren(i)};
      acts['d'+i]=()=>{if(armed!=='d'+i){armed='d'+i;open();return}armed=null;LOAD.del(save,i);store();open()}}
    modal(`<h2>Loadouts</h2><p class="sub">Merkt Team, Anführer (Platz 1) und Ausrüstung samt Relikten und Talismanen. Fehlendes wird beim Laden übersprungen.</p>
      <div class="ldlist">${save.loads.map((e,i)=>row(i,e)).join('')}</div><div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,acts)}
  return Object.freeze({open})
})();
$('fLoad').addEventListener('click',()=>{SFX.tap();LOADV.open()});
