/* Boss-Lebensleiste, Anzeige (ab Patch 3.4, Issue #4). Siehe CLAUDE.md §40.
   Schreibt nur ins DOM, rechnet nichts am Spielzustand. Zeilen werden einmal angelegt; geschrieben wird nur bei Änderung. */
const BBFX=(()=>{
  const R=[];let root=null,shown=false,ready=false;
  function mk(t,c){const e=document.createElement(t);if(c)e.className=c;return e}
  function mount(){if(ready)return true;root=document.getElementById('bossBar');if(!root)return false;
    for(let i=0;i<BBAR.CFG.rows;i++){
      const row=mk('div','bb'),dot=mk('i','bbe'),nm=mk('b','bbn'),ph=mk('em','bbph'),pc=mk('span','bbp'),tr=mk('div','bbt'),gh=mk('u','bbg'),fl=mk('u','bbf'),tk=mk('s');
      tr.setAttribute('role','progressbar');tr.setAttribute('aria-valuemin','0');tr.setAttribute('aria-valuemax','100');tr.setAttribute('aria-valuenow','100');
      tr.appendChild(gh);tr.appendChild(fl);tr.appendChild(tk);
      const top=mk('div','bbh');top.appendChild(dot);top.appendChild(nm);top.appendChild(ph);top.appendChild(pc);row.appendChild(top);row.appendChild(tr);root.appendChild(row);
      R.push({row,dot,nm,ph,pc,tr,gh,fl,f:null,pct:-1,fr:-1,p:0,on:false})}
    ready=true;return true}
  /* eine Zeile aktualisieren: nur bei Änderung schreiben */
  function upd(u,s){
    if(!s.f){if(u.on){u.on=false;u.f=null;u.row.classList.remove('on')}return}
    if(u.f!==s.f){u.f=s.f;u.nm.textContent=s.f.aeN||s.f.name.replace('★ ','');u.dot.style.background=s.f.pal?s.f.pal.c:(typeof ELEM!=='undefined'&&ELEM[s.f.el]?ELEM[s.f.el].c:'#fff');u.row.classList.toggle('ae',!!s.f.ae);   /* Äther-Boss: Name mit Titel, eigene Farbe (nur beim Wechsel) */
      u.tr.setAttribute('aria-label',u.nm.textContent);u.pct=-1;u.fr=-1;u.p=0;
      u.row.classList.add('nt');u.row.classList.add('on');u.on=true;void u.row.offsetWidth;   /* neuer Boss: Leiste springt, statt vom alten Wert zu gleiten (nur bei Wechsel) */
      u.fl.style.transform=u.gh.style.transform='scaleX('+s.fr+')';u.fr=s.fr;u.row.classList.remove('nt')}
    else if(!u.on){u.on=true;u.row.classList.add('on')}
    if(s.fr<u.fr-BBAR.CFG.eps||s.fr>u.fr+BBAR.CFG.eps){u.fr=s.fr;const t='scaleX('+s.fr+')';u.fl.style.transform=t;u.gh.style.transform=t}
    if(s.pct!==u.pct){u.pct=s.pct;u.pc.textContent=s.pct+' %';u.tr.setAttribute('aria-valuenow',s.pct)}
    if(s.ph!==u.p){u.p=s.ph;u.row.classList.toggle('p2',s.ph===2);u.ph.textContent=s.ph===2?'PHASE 2':''}}
  /* einmal je Bild: Zustand einsammeln (reine Rechnung) und Änderungen anzeigen */
  function sync(foes,over){if(!ready&&!mount())return;
    BBAR.collect(foes);for(let i=0;i<R.length;i++)upd(R[i],BBAR.ROWS[i]);
    const v=BBAR.visible(over);if(v!==shown){shown=v;root.classList.toggle('on',v)}}
  /* beim Kampfbeginn: alles zurücksetzen */
  function reset(){if(!ready&&!mount())return;shown=false;root.classList.remove('on');for(const u of R){u.f=null;u.pct=-1;u.fr=-1;u.p=0;u.on=false;u.row.classList.remove('on','p2','ae')}}
  return Object.freeze({sync,reset,R})
})();
