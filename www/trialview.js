/* Wächterprüfungen-Map (Patch 4.22): Bildschirm #vTrial für die Wächterprüfungen (je Element eine, derzeit elf); die Liste scrollt im Feld.
   Wave B (Patch 4.66, §117): Siegel der Stufen I–V und Embleme aus jagdwacht.js (JGW), Stufenwahl im Prüfungsfenster (trialSheet).
   Nur Anzeige und Bedienung. Die Regeln stehen in modes.js (TRIAL, TRIALS, trialL, trialReward) und meta.js (trialN, openTrial,
   runTrial, dayCount/useDay, save.trial, 3 Versuche pro Tag). Hier wird nichts berechnet, was dort steht, und nichts am Spielstand
   verändert. Ein Tipp auf „Antreten“ öffnet wie bisher das Muster-Fenster (openTrial), von dort startet runTrial.
   Gezeichnet wird nur beim Öffnen und nach einer Aktion (show('vTrial') → TRV.render), nie im Bild.
   Hintergrund: ein statisches WebP (img/trial_map.webp, per CSS), kein Canvas, kein Zwischenspeicher. */
const TRV=(()=>{
  const CFG=Object.freeze({perDay:3});
  /* ---- reine Daten (kein DOM, kein save) ---- */
  /* list = TRIALS, cleared = höchste geschaffte Story-Stufe, done = save.trial (Index → bestanden), left = heutige Rest-Versuche */
  function info(list,cleared,done,left){const d=done||{},l=Math.max(0,Math.min(CFG.perDay,left|0)),
    J=typeof JGW!=='undefined'?JGW:null,
    items=list.map((T,i)=>({i,el:T.el,u:T.u,lock:cleared<T.u,done:!!d[i],can:cleared>=T.u&&l>0,
      seals:J?J.seals(d[i]):0,emb:J?J.emblem(d[i]):false,next:J&&d[i]&&!J.emblem(d[i])&&J.open(T,J.lv(d[i]),d[i],cleared)?J.stage(J.lv(d[i])).n:''}));
    return{items,passed:items.filter(x=>x.done).length,total:items.length,left:l,max:CFG.perDay,
      seals:items.reduce((a,x)=>a+x.seals,0),sealMax:items.length*(J?J.TR.max:0),emb:items.filter(x=>x.emb).length}}
  /* Wave B (§117): Siegel-Kette der Stufen I–V (◆ bestanden, ◇ offen), Emblem nach allen fünf */
  const sealRow=x=>typeof JGW==='undefined'?'':`<em class="trsg" aria-label="Siegel ${x.seals} von ${JGW.TR.max}">${JGW.sealStr(x.seals+1)}</em>${x.emb?'<em class="trem" aria-label="Emblem">🏅</em>':x.next?`<em class="trnx">Stufe ${x.next}</em>`:''}`;
  /* ---- Anzeige ---- */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  function render(){const bot=$('trBot');if(!bot)return;
    const V=info(TRIALS,save.cleared,save.trial,CFG.perDay-dayCount('trial'));
    bot.innerHTML=`<div class="trsum ${UIA.stOf(V.left)}"><b>${V.passed}/${V.total} Prüfungen bestanden${V.sealMax?`<em class="trsgs" aria-label="Siegel ${V.seals} von ${V.sealMax}, Embleme ${V.emb}">◆ ${V.seals}/${V.sealMax}${V.emb?' · 🏅 '+V.emb:''}</em>`:''}</b>${UIA.att(V.left,V.max)}<small>Heute noch ${V.left}/${V.max} Versuche${V.sealMax?`<span class="trsgx"> · Siegel ${V.seals}/${V.sealMax} · Embleme ${V.emb}</span>`:''}</small></div>
      <div class="trl">${V.items.map(x=>{const T=TRIALS[x.i],C=ELEM[x.el].c;
        return`<div class="tri${x.lock?' lock':x.done?' win':x.can?' new':''}" style="--tc:${C}"><i class="edot" style="--ec:${C}"></i><span><b>${E(trialN(T))}</b><small>${x.lock?`🔒 ab Stufe ${x.u}`:x.done?UIA.bdg('win','✔ Bestanden')+sealRow(x):UIA.bdg('new','Neu')+` Erstbelohnung: ${MODES.TRIAL.heroTier}★-Held + ${MODES.TRIAL.first.gems} Juwelen`}</small></span>
          <button class="btn sm${x.done?' alt':''}" type="button" data-tri="${x.i}" ${x.can?'':'disabled'}>${x.done?'Erneut':'Antreten'}</button></div>`}).join('')}</div>`}
  function act(b){
    if(b.dataset.trv==='back'){(typeof backToAdv==='function'?backToAdv():show('vAdv'));return}
    if(b.dataset.tri!=null)openTrial(+b.dataset.tri)}
  function init(){const v=$('vTrial');if(!v)return;
    v.addEventListener('click',e=>{const b=e.target.closest('[data-trv],[data-tri]');if(!b||b.disabled)return;SFX.tap();act(b)})}
  return Object.freeze({CFG,info,render,init})})();
if(typeof document!=='undefined')TRV.init();
