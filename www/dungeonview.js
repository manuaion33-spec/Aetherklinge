/* Tages-Dungeon-Map (Patch 4.21): Bildschirm #vDungeon für Tages-Dungeon, Glimmerling-Höhle und Schatzkammer.
   Nur Anzeige und Bedienung. Die Regeln stehen in meta.js (runEss, runGlim, runGold, setDunEl, dayCount/useDay, WDAY), der
   Tageszähler in save.dun ('ess' 5, 'glim' 3, 'gold' 3) und die Belohnungen in den run-Funktionen. Hier wird nichts berechnet,
   was dort steht, und nichts am Spielstand verändert (die Elementwahl geht über setDunEl).
   Gezeichnet wird nur beim Öffnen und nach einer Aktion (show('vDungeon') → DGV.render), nie im Bild.
   Hintergrund: ein statisches WebP (img/dungeon_map.webp, per CSS), kein Canvas, kein Zwischenspeicher. */
const DGV=(()=>{
  const CFG=Object.freeze({ess:5,glim:3,gold:3,diff:Object.freeze(['Leicht','Mittel','Schwer'])});
  /* ---- reine Daten (kein DOM, kein save) ---- */
  /* wd = Wochentags-Element ('alle' = freie Wahl), pick = gewähltes Element bei freier Wahl, used = heute gespielte Versuche */
  function info(wd,pick,used){const free=wd==='alle',el=free?(pick||'glut'):wd,left=k=>Math.max(0,CFG[k]-Math.max(0,used[k]|0));
    const e=left('ess'),g=left('glim'),c=left('gold');
    return{free,el,ess:{left:e,max:CFG.ess,full:e===0},glim:{left:g,max:CFG.glim,full:g===0},gold:{left:c,max:CFG.gold,full:c===0},left:e+g+c,total:CFG.ess+CFG.glim+CFG.gold}}
  /* ---- Anzeige ---- */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  function render(){const bot=$('dgBot');if(!bot)return;
    const wd=WDAY[new Date().getDay()],V=info(wd,save.dunEl,{ess:dayCount('ess'),glim:dayCount('glim'),gold:dayCount('gold')}),X=ELEM[V.el];
    bot.innerHTML=`<div class="dgsum"><b>Heute noch ${V.left}/${V.total} Versuche</b><small>Die Zähler setzen sich täglich zurück</small></div>
      <div class="dgcard" style="--ec:${X.c}"><div class="dgh"><b>Tages-Dungeon: ${V.free?'Freie Wahl':E(X.n)}</b><em>${V.ess.left}/${V.ess.max}</em></div>
        <small class="dgd">Bringt ${V.free?'Essenzen deiner Wahl':E(ESSN[V.el])+'en'} für Evolutionen</small>
        ${V.free?`<div class="dgchips">${ELS.map(e=>`<button type="button" data-dgel="${e}" class="${V.el===e?'on':''}"><i class="edot" style="--ec:${ELEM[e].c}"></i>${E(ELEM[e].n)}</button>`).join('')}</div>`:''}
        <div class="dgbtn">${CFG.diff.map((n,i)=>`<button class="btn${i?' alt':''}" data-dg="ess" data-dd="${i}" type="button" ${V.ess.full?'disabled':''}>${n}</button>`).join('')}</div></div>
      <div class="dgcard" style="--ec:#dfe6f0"><div class="dgh"><b>Glimmerling-Höhle</b><em>${V.glim.left}/${V.glim.max}</em></div>
        <small class="dgd">Glänzende Wesen mit riesiger Erfahrung. Sie fliehen nach 3 Runden</small>
        <div class="dgbtn one"><button class="btn" data-dg="glim" type="button" ${V.glim.full?'disabled':''}>Betreten</button></div></div>
      <div class="dgcard" style="--ec:#ffd34a"><div class="dgh"><b>Schatzkammer</b><em>${V.gold.left}/${V.gold.max}</em></div>
        <small class="dgd">Viel Gold für Evolution, Fusion und das Dorf</small>
        <div class="dgbtn one"><button class="btn" data-dg="gold" type="button" ${V.gold.full?'disabled':''}>Betreten</button></div></div>`}
  function act(b){
    if(b.dataset.dgv==='back'){(typeof backToAdv==='function'?backToAdv():show('vAdv'));return}
    if(b.dataset.dgel){setDunEl(b.dataset.dgel);render();return}
    const g=b.dataset.dg;
    if(g==='ess')runEss(+b.dataset.dd);else if(g==='glim')runGlim();else if(g==='gold')runGold()}
  function init(){const v=$('vDungeon');if(!v)return;
    v.addEventListener('click',e=>{const b=e.target.closest('[data-dgv],[data-dgel],[data-dg]');if(!b||b.disabled)return;SFX.tap();act(b)})}
  return Object.freeze({CFG,info,render,init})})();
if(typeof document!=='undefined')DGV.init();
