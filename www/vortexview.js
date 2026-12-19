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
    return{id:x.id,n:x.n,c:x.c,d:x.d,el:x.el,el2:x.el2,band:x.band||'',bn:x.bn||'',bc:x.bc||'',left,full:left===0,bonus:typeof ABT!=='undefined'?ABT.fest(x,fe):x.el===fe||x.el2===fe}});
    return{fe,gates:g,left:g.reduce((n,x)=>n+x.left,0),total:CFG.perGate*g.length,bonusMul:CFG.bonus}}
  /* ---- Anzeige ---- */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  function render(){const bot=$('vxBot');if(!bot)return;
    const V=info(vxGates(),festEl(),[0,1,2].map(k=>dayCount('vx'+k))),F=ELEM[V.fe],fo=vxFocus(),FF=fo>=0?BONDS.FAM[fo]:null;
    bot.innerHTML=`<div class="vxfest" style="--ec:${F.c}"><b>Wochenfest: ${E(F.n)}woche</b><button class="vxfoc${FF?' on':''}" type="button" data-vxf="1" style="--fc:${FF?FF.c:'#9aa3c4'}" title="${E(FF?'Tagesfokus: '+FF.n+' (bis morgen)':'Tagesfokus wählen: alle drei Tore auf die Ebenen einer Familie')}">${FF?'◉ '+E(FF.n):'Fokus ›'}</button><small>${FF?'Tagesfokus: heute kein Festbonus':'Tore mit '+E(F.n)+' geben ×'+String(V.bonusMul).replace('.',',')} · heute noch ${V.left}/${V.total} Versuche</small></div>
      <div class="vxdiff">${(()=>{const T=MODES.VX_DIFF,i=MODES.dOk(T,DFV.get('vortex'));return DFV.chips('vortex',T,i)+DFV.hint('vortex',T[i],MODES.dL(T,i,lvBase()))})()}</div>
      ${V.gates.map(g=>`<div class="vxgate${g.bonus?' bon':''} ${UIA.stOf(g.left)}" style="--ec:${g.c}">
        <div class="vxh"><b>${E(g.n)}</b><span title="${E(UIA.layer(g.el).n+' · Band '+g.bn+': '+ABT.lootTxt(g.band)+(g.bonus?' · Festbonus':''))}"><i class="edot" style="--ec:${ELEM[g.el].c}"></i><i class="vxe">${E(ELEM[g.el].n)}</i>${g.band?'<i class="vxs"> · </i><i class="vxg" style="--fc:'+g.bc+'">'+E(GN[ABT.VX.BAND[g.band].g])+'</i>':''}</span><em>${g.left}/${CFG.perGate}</em></div>
        <div class="vxm">${g.full?UIA.bdg('done','Erschöpft'):UIA.bdg('go','Bereit')}${g.bonus?UIA.bdg('bon','×'+String(V.bonusMul).replace('.',',')+' Fest'):''}${UIA.att(g.left,CFG.perGate)}</div>
        <small class="vxd">${E(g.d)}</small>
        <div class="vxbtn one">${(()=>{const T=MODES.VX_DIFF,i=MODES.dOk(T,DFV.get('vortex'));return g.full?`<button class="btn" type="button" data-vx="${g.id}" data-vd="${i}" disabled>Betreten</button>`:DFV.btn(T[i],'Betreten · '+T[i].n,`data-vx="${g.id}" data-vd="${i}"`)})()}</div></div>`).join('')}`}
  /* Ebenen-Beute kurz (Anzeige): Schwerpunkt des Bands mit den echten Namen der Belohnung */
  const GN=Object.freeze({mat:'Material',ess:'Essenzen',frag:'Sternenstaub',feed:'Seelenpunkte'});
  /* Tagesfokus (§116): einmal am Tag eine Familie; gesetzt wird über vxSetFocus (world3.js), hier nur Anzeige */
  function focus(){const fo=vxFocus(),FAM=BONDS.FAM;
    const row=(F,i)=>`<button class="vxfr${fo===i?' on':''}" type="button" data-a="f${i}" style="--fc:${F.c}"${fo>=0?' disabled':''}><b>${E(F.n)}</b><small>${E(F.els.map(e=>UIA.layer(e).n).join(' · '))}</small><em>${E(ABT.lootTxt(F.k))}</em></button>`;
    const acts={close:closeModal};FAM.forEach((F,i)=>{acts['f'+i]=()=>{if(vxSetFocus(i)){closeModal();render()}}});
    modal(`<h2>Tagesfokus der Wirbel-Tore</h2><p class="sub">${fo>=0?'Heute: <b>'+E(FAM[fo].n)+'</b>, ohne Festbonus. Morgen kannst du neu wählen.':'Einmal am Tag: alle drei Tore wechseln auf die Ebenen einer Familie. Tor-Art, Versuche und Grade bleiben. <b>Mit Fokus entfällt heute der Festbonus (×1,25).</b> Ohne Fokus wechseln die Ebenen täglich von selbst.'}</p>
      <div class="vxfl">${FAM.map(row).join('')}</div><p class="mut">Die Ebenen-Beute gibt kein Turm-Material ab 15★ (Hauptquelle bleibt der Endlose Turm, selten der Äther-Grad).</p><div class="acts stick"><button class="btn alt" data-a="close" type="button" data-focus>Schließen</button></div>`,acts)}
  function act(b){
    if(b.dataset.vxf){focus();return}
    if(b.dataset.dfc!=null){DFV.set('vortex',+b.dataset.dfc);render();return}
    if(b.dataset.vxv==='back'){(typeof backToAdv==='function'?backToAdv():show('vAdv'));return}
    if(b.dataset.vx!=null){runVortex(+b.dataset.vx,+b.dataset.vd)}}
  function init(){const v=$('vVortex');if(!v)return;
    v.addEventListener('click',e=>{const b=e.target.closest('[data-vxv],[data-vx],[data-dfc],[data-vxf]');if(!b||b.disabled)return;SFX.tap();act(b)})}
  return Object.freeze({CFG,info,render,init})})();
if(typeof document!=='undefined')VXV.init();
