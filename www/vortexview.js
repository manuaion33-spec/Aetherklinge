/* Wirbel-Tor-Map (Patch 4.19): Bildschirm #vVortex für die drei täglichen Wirbel-Tore.
   Nur Anzeige und Bedienung. Die Regeln stehen in world3.js (VXT, vxToday, festEl, runVortex, VXDIFF), der Tageszähler in
   save.dun ('vx0'..'vx2', je 3 Versuche) und die Belohnungen in runVortex. Hier wird nichts berechnet, was dort steht,
   und nichts am Spielstand verändert.
   Gezeichnet wird nur beim Öffnen und nach einer Aktion (show('vVortex') → VXV.render), nie im Bild.
   Hintergrund: ein statisches WebP (img/wirbel_map.webp, per CSS), kein Canvas, kein Zwischenspeicher. */
const VXV=(()=>{
  const CFG=Object.freeze({perGate:3,bonus:1.25});
  /* ---- reine Daten (kein DOM, kein save) ---- */
  /* gates = vxToday() ({id,n,c,d,el,el2}), fe = festEl() (Element der Festwoche), used = heute gespielte Versuche je Tor */
  function info(gates,fe,used){const g=gates.map((x,i)=>{const u=Math.max(0,used[i]|0),left=Math.max(0,CFG.perGate-u);
    return{id:x.id,n:x.n,c:x.c,d:x.d,el:x.el,el2:x.el2,left,full:left===0,bonus:x.el===fe||x.el2===fe}});
    return{fe,gates:g,left:g.reduce((n,x)=>n+x.left,0),total:CFG.perGate*g.length,bonusMul:CFG.bonus}}
  /* ---- Anzeige ---- */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  function render(){const bot=$('vxBot');if(!bot)return;
    const V=info(vxToday(),festEl(),[0,1,2].map(k=>dayCount('vx'+k))),F=ELEM[V.fe];
    bot.innerHTML=`<div class="vxfest" style="--ec:${F.c}"><b>Wochenfest: ${E(F.n)}woche</b><small>Tore mit ${E(F.n)} geben ×${String(V.bonusMul).replace('.',',')} · heute noch ${V.left}/${V.total} Versuche</small></div>
      <div class="vxdiff">${(()=>{const T=MODES.VX_DIFF,i=MODES.dOk(T,DFV.get('vortex'));return DFV.chips('vortex',T,i)+DFV.hint('vortex',T[i],MODES.dL(T,i,lvBase()))})()}</div>
      ${V.gates.map(g=>`<div class="vxgate${g.bonus?' bon':''} ${UIA.stOf(g.left)}" style="--ec:${g.c}">
        <div class="vxh"><b>${E(g.n)}</b><span><i class="edot" style="--ec:${ELEM[g.el].c}"></i>${E(ELEM[g.el].n)}${g.bonus?' · Festbonus':''}</span><em>${g.left}/${CFG.perGate}</em></div>
        <div class="vxm">${g.full?UIA.bdg('done','Erschöpft'):UIA.bdg('go','Bereit')}${g.bonus?UIA.bdg('bon','×'+String(V.bonusMul).replace('.',',')+' Fest'):''}${UIA.att(g.left,CFG.perGate)}</div>
        <small class="vxd">${E(g.d)}</small>
        <div class="vxbtn one">${(()=>{const T=MODES.VX_DIFF,i=MODES.dOk(T,DFV.get('vortex'));return g.full?`<button class="btn" type="button" data-vx="${g.id}" data-vd="${i}" disabled>Betreten</button>`:DFV.btn(T[i],'Betreten · '+T[i].n,`data-vx="${g.id}" data-vd="${i}"`)})()}</div></div>`).join('')}`}
  function act(b){
    if(b.dataset.dfc!=null){DFV.set('vortex',+b.dataset.dfc);render();return}
    if(b.dataset.vxv==='back'){(typeof backToAdv==='function'?backToAdv():show('vAdv'));return}
    if(b.dataset.vx!=null){runVortex(+b.dataset.vx,+b.dataset.vd)}}
  function init(){const v=$('vVortex');if(!v)return;
    v.addEventListener('click',e=>{const b=e.target.closest('[data-vxv],[data-vx],[data-dfc]');if(!b||b.disabled)return;SFX.tap();act(b)})}
  return Object.freeze({CFG,info,render,init})})();
if(typeof document!=='undefined')VXV.init();
