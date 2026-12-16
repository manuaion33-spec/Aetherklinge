/* Weltboss-Map (Patch 4.23): Bildschirm #vWBoss für die vier Weltboss-Schwierigkeiten (Leicht, Normal, Schwer, Albtraum).
   Nur Anzeige und Bedienung. Die Regeln stehen in modes.js (WB, WB_DIFF, wbBoss, wbOpen, wbL, wbMHP, wbReward, wbKill) und meta.js
   (wbState, wbPeek, runWB, dayCount/useDay, save.wb für „Normal“, save.wbs[k] für die anderen, 3 Versuche pro Tag für alle
   Schwierigkeiten zusammen). Hier wird nichts berechnet, was dort steht, und nichts am Spielstand verändert.
   Gezeichnet wird nur beim Öffnen und nach einer Aktion (show('vWBoss') → WBV.render), nie im Bild.
   Hintergrund: ein statisches WebP (img/worldboss_map.webp, per CSS), kein Canvas, kein Zwischenspeicher. */
const WBV=(()=>{
  const CFG=Object.freeze({perDay:3});
  /* ---- reine Daten (kein DOM, kein save) ---- */
  /* diffs = WB_DIFF, peek(k) = Stand des Bosses ({lv,hp,mhp}), bossOf(lv) = wbBoss, cleared = Story-Stufe, left = heutige Rest-Versuche */
  function info(diffs,peek,bossOf,cleared,left){const l=Math.max(0,Math.min(CFG.perDay,left|0)),
    items=diffs.map(d=>{const S=peek(d.k)||{lv:1,hp:0,mhp:0},w=bossOf(S.lv),open=cleared>=d.need;
      return{k:d.k,n:d.n,rw:d.rw,need:d.need,lv:S.lv,boss:w.n,el:w.el,open,pct:S.mhp?Math.max(0,Math.min(100,Math.round((S.hp||S.mhp)/S.mhp*100))):100,can:open&&l>0}});
    return{items,left:l,max:CFG.perDay}}
  /* ---- Anzeige ---- */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  function render(){const bot=$('wbBot');if(!bot)return;
    const V=info(MODES.WB_DIFF,wbPeek,MODES.wbBoss,save.cleared,MODES.WB.tries-dayCount('wb'));
    bot.innerHTML=`<div class="wbsum"><b>Heute noch ${V.left}/${V.max} Versuche</b><small>Für alle Schwierigkeitsgrade zusammen · die HP des Bosses bleiben zwischen den Versuchen erhalten · ${E(MODES.BOSS.hint)}: Kampf bis zum Sieg, zur Niederlage oder zum Rückzug</small></div>
      <div class="wbl">${V.items.map(x=>`<div class="wbrow${x.open?'':' lock'}"><span><b>${E(x.n)}</b><small><i class="edot" style="--ec:${ELEM[x.el].c}"></i>${E(x.boss)} · Lv ${x.lv}${x.open?` · Belohnung ×${String(x.rw).replace('.',',')}`:` · 🔒 ab Stufe ${x.need}`}</small><div class="wbbar"><i style="width:${x.pct}%"></i></div></span>
        <button class="btn sm${x.k==='normal'?'':' alt'}" type="button" data-wbd="${x.k}" ${x.can?'':'disabled'}>Angreifen</button></div>`).join('')}</div>`}
  function act(b){
    if(b.dataset.wbv==='back'){(typeof backToAdv==='function'?backToAdv():show('vAdv'));return}
    if(b.dataset.wbd)runWB(b.dataset.wbd)}
  function init(){const v=$('vWBoss');if(!v)return;
    v.addEventListener('click',e=>{const b=e.target.closest('[data-wbv],[data-wbd]');if(!b||b.disabled)return;SFX.tap();act(b)})}
  return Object.freeze({CFG,info,render,init})})();
if(typeof document!=='undefined')WBV.init();
