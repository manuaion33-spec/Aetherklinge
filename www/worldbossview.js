/* Weltboss-Map (Patch 4.23): Bildschirm #vWBoss für die vier Weltboss-Schwierigkeiten (Leicht, Normal, Schwer, Albtraum).
   Nur Anzeige und Bedienung. Die Regeln stehen in modes.js (WB, WB_DIFF, wbBoss, wbOpen, wbL, wbMHP, wbReward, wbKill) und meta.js
   (wbState, wbPeek, runWB, dayCount/useDay, save.wb für „Normal“, save.wbs[k] für die anderen, 3 Versuche pro Tag für alle
   Schwierigkeiten zusammen). Hier wird nichts berechnet, was dort steht, und nichts am Spielstand verändert.
   Gezeichnet wird nur beim Öffnen und nach einer Aktion (show('vWBoss') → WBV.render), nie im Bild.
   Hintergrund: ein statisches WebP (img/worldboss_map.webp, per CSS), kein Canvas, kein Zwischenspeicher.
   Wave C (Patch 4.67, §118): erste Zeile der Liste = Weltboss-Woche (weltinsel.js, Wochenzähler), ohne Knopf. */
const WBV=(()=>{
  const CFG=Object.freeze({perDay:3});
  /* ---- reine Daten (kein DOM, kein save) ---- */
  /* diffs = WB_DIFF, peek(k) = Stand des Bosses ({lv,hp,mhp}), bossOf(lv) = wbBoss, cleared = Story-Stufe, left = heutige Rest-Versuche */
  function info(diffs,peek,bossOf,cleared,left){const l=Math.max(0,Math.min(CFG.perDay,left|0)),
    items=diffs.map(d=>{const S=peek(d.k)||{lv:1,hp:0,mhp:0},w=bossOf(S.lv),open=cleared>=d.need;
      return{k:d.k,n:d.n,t:d.t,ae:!!d.ae,rw:d.rw,need:d.need,lv:S.lv,boss:w.n,el:w.el,open,pct:S.mhp?Math.max(0,Math.min(100,Math.round((S.hp||S.mhp)/S.mhp*100))):100,can:open&&l>0}});
    return{items,left:l,max:CFG.perDay}}
  /* ---- Anzeige ---- */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  function render(){const bot=$('wbBot');if(!bot)return;
    const V=info(MODES.WB_DIFF,wbPeek,MODES.wbBoss,save.cleared,MODES.WB.tries-dayCount('wb'));
    bot.innerHTML=`<div class="wbsum ${UIA.stOf(V.left)}"><b>Heute noch ${V.left}/${V.max} Versuche</b>${UIA.att(V.left,V.max)}<small>Für alle Schwierigkeitsgrade zusammen · die HP des Bosses bleiben zwischen den Versuchen erhalten · ${E(MODES.BOSS.hint)}: Kampf bis zum Sieg, zur Niederlage oder zum Rückzug</small></div>
      <div class="wbl">${weekRow()}${V.items.map(x=>{const aeNo=x.ae&&x.open&&!aeState().ok,pk=typeof DFV!=='undefined'?DFV.perkTxt(x.t,'wb'):'',tc=typeof DIFF!=='undefined'?DIFF.tier(x.t).c:'#fff';
        return`<div class="wbrow${x.open&&!aeNo?'':' lock'}${x.ae?' ae':''}${x.can&&!aeNo?' go':''}" style="--tc:${tc}"><span><b>${E(x.n)}${!x.open?UIA.bdg('lock','Gesperrt'):aeNo?UIA.bdg('lock','Voraussetzung'):x.can?UIA.bdg('go','Offen'):UIA.bdg('done','Heute erledigt')}</b><small title="${E(pk)}"><i class="edot" style="--ec:${ELEM[x.el].c}"></i>${E(x.boss)} · Lv ${x.lv}${!x.open?` · 🔒 ab Stufe ${x.need}`:aeNo?` · ✦ nur ${DIFF.AE.er}★ auf Max-Level`:` · Belohnung ×${String(x.rw).replace('.',',')}${pk?' · Zusatz-Beute':''}`}</small><div class="wbbar"><i style="width:${x.pct}%"></i></div></span>
        ${aeNo?'<button class="btn sm alt dfae" type="button" data-aei="1">Voraussetzung</button>':`<button class="btn sm${x.k==='normal'?'':' alt'}" type="button" data-wbd="${x.k}" ${x.can?'':'disabled'}>Angreifen</button>`}</div>`}).join('')}</div>`}
  /* Weltboss-Woche: Anteil Boss-Leben (gewichtet nach Grad), Meilensteine mit Taktik-Talismanen, Siegfunde dieser Woche */
  function weekRow(){if(typeof WIS==='undefined')return'';const W=WIS.wbState(misState().wc),wk=weekNo();
    return`<div class="wbwk" role="group" aria-label="Weltboss-Woche ${W.m} von ${W.n}"><b>Weltboss-Woche ${W.m}/${W.n} <small>${W.p} % Boss-Leben · Siegfunde ${W.drops}/${W.dropMax}</small></b>
      <div class="wbms">${WIS.WB.ms.map((m,i)=>{const t=m.tal?TAL[WIS.kindOf(wk,i)]:null;return`<span class="${W.m>i?'on':''}" title="${m.tal?E(t.n)+' '+'★'.repeat(m.tal)+' · ':''}+${m.gems} Juwelen${m.star?' · +'+m.star+' Sternenstaub':''}">${m.at} %<small>${t?t.ic+m.tal+'★':'+'+m.gems+'💎'}</small></span>`}).join('')}</div></div>`}
  function act(b){
    if(b.dataset.wbv==='back'){(typeof backToAdv==='function'?backToAdv():show('vAdv'));return}
    if(b.dataset.wbd)runWB(b.dataset.wbd)}
  function init(){const v=$('vWBoss');if(!v)return;
    v.addEventListener('click',e=>{const b=e.target.closest('[data-wbv],[data-wbd]');if(!b||b.disabled)return;SFX.tap();act(b)})}
  return Object.freeze({CFG,info,render,init})})();
if(typeof document!=='undefined')WBV.init();
