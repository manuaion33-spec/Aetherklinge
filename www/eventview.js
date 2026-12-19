/* Event-Insel-Map (Patch 4.15): Bildschirm #vEvent für das Wochen-Event und die zwei offenen Event-Inseln.
   Nur Anzeige und Bedienung. Die Regeln stehen in modes.js (MODES.ISL, ISLANDS, islOpen, islCanRun, islMilestone),
   der Stand in save.evc (Wochen-Event) und save.isl (Inseln), Start und Belohnung in meta.js (runEvent, runIsland).
   Hier wird nichts berechnet, was dort schon steht, und nichts am Stand verändert.
   Gezeichnet wird nur beim Öffnen und nach einer Aktion (show('vEvent') → EVV.render), nie im Bild.
   Hintergrund: ein statisches WebP (img/event_map.webp, per CSS), kein Canvas, kein Zwischenspeicher.
   Wave C (Patch 4.67, §118): Regel der Woche je Insel (islRule) neben dem Namen, Inselschatz der Woche in der Fußzeile (weltinsel.js). */
const EVV=(()=>{
  const CFG=Object.freeze({
    stages:10     /* Stufen des Wochen-Events (wie in runEvent) */
  });
  /* ---- reine Daten (kein DOM, nur MODES und HEROES) ---- */
  /* Wochen-Event: ev = Ergebnis von evInfo() ({h, c, left}) */
  function weekly(ev){const done=ev.c>=CFG.stages;
    return{epi:ev.h.epi,el:ev.h.el,name:ev.h.name,hero:ev.h,c:ev.c,left:ev.left,stages:CFG.stages,done,label:done?'Erneut (Erwachen)':'Stufe '+(ev.c+1)}}
  /* Meilenstein-Plättchen einer Insel: Held (Stufe ≤ Grundstufe), Sterne oder Edelsteine */
  function chip(m,h,p){return{at:m.at,on:p>=m.at,txt:m.tier?(m.tier>h.r?m.tier+'★':'Held'):'+'+m.gems+'💎'}}
  /* Die zwei offenen Inseln: st = save.isl, cleared = save.cleared, w = Wochennummer, used = heute gespielte Inselkämpfe */
  function islands(st,cleared,w,used){const N=MODES.ISL.stages,left=Math.max(0,MODES.ISL.perDay-used);
    return MODES.islOpen(w).map(I=>{const h=HEROES[I.hero],p=(st&&st[I.k])||0,done=p>=N,can=done||MODES.islCanRun(p,cleared),lk=!can&&MODES.islMilestone(p+1);
      return{k:I.k,n:I.n,el:I.el,hero:h,p,N,done,can,need:lk?lk.need:0,left,
        ms:MODES.ISL.ms.map(m=>chip(m,h,p)),label:done?'Wiederholen':'Etappe '+(p+1),disabled:left<=0||!can}})}
  /* UI-Paket C (§103): Zustand (rein). Wochen-Event: ['new','Läuft'] / ['win','Abgeschlossen'];
     Insel: abgeschlossen vor gesperrt vor „heute erledigt“ vor bereit */
  const wkSt=W=>W.done?['win','Abgeschlossen']:['new','Läuft'];
  const islSt=I=>I.done?['win','Abgeschlossen']:!I.can?['lock','Gesperrt']:I.left<=0?['done','Heute erledigt']:['go','Bereit'];
  /* Fortschritt als Leiste mit fester Breite (inline, keine eigene Zeile, keine zusätzliche Höhe) */
  const pb=(a,b,t)=>`<i class="evpb" role="img" aria-label="${t}: ${a} von ${b}"><s style="width:${Math.round(Math.max(0,Math.min(1,a/b))*100)}%"></s></i>`;
  /* ---- Anzeige ---- */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  const bd=k=>typeof UIA!=='undefined'?UIA.bdg(k[0],k[1]):'';
  const hms=ms=>`<div class="hms">${ms.map(m=>`<span class="${m.on?'on':''}">${m.at}<small>${m.txt}</small></span>`).join('')}</div>`;
  function render(){const bot=$('evBot');if(!bot)return;
    const ev=evInfo(),W=weekly(ev),L=islands(islState(),save.cleared,weekNo(),dayCount('isl')),left=L.length?L[0].left:0,Ec=ELEM[W.el];
    bot.innerHTML=`<div class="evwk ${W.done?'done':'go'}" style="--ec:${Ec.c}"><img class="evh" src="${portraitURL(fm(W.hero))}" alt="">
        <div><b>Event-Insel: ${E(W.epi)} ${bd(wkSt(W))}</b><small>Noch ${W.left} Tag${W.left>1?'e':''} · ${W.c}/${W.stages} Stufen ${pb(W.c,W.stages,'Stufen')}</small>
        <small>Belohnung: ${E(W.name)} (5★, nur hier)</small></div>
        <button class="btn twgo" data-ev="week" type="button">${W.label.toUpperCase()}</button></div>
      ${L.map(I=>{const Ei=ELEM[I.el],S=islSt(I);
        const R=typeof islRule==='function'?islRule(MODES.ISLANDS.find(x=>x.k===I.k)):null;
        return`<div class="islrow ${S[0]}" style="--ec:${Ei.c}"><img class="evh" src="${portraitURL(fm(I.hero))}" alt=""><div><b>${E(I.n)}${R?`<em class="isrl" title="${E(R.n)}">⚑ ${E(R.n.split(':')[0])}</em>`:''} ${bd(S)}</b>
          <small><i class="edot" style="--ec:${Ei.c}"></i>${E(I.hero.name)} · ${Ei.n} · ${I.p}/${I.N} ${pb(I.p,I.N,'Etappen')}</small>
          ${hms(I.ms)}<button class="btn sm" data-ev="isl" data-i="${I.k}" type="button" ${I.disabled?'disabled':''}>${I.label}${I.need?`<small>🔒 ab Stufe ${I.need}</small>`:''}</button></div></div>`}).join('')}
      <p class="small mut evft" title="Die Inseln wechseln wöchentlich, der Fortschritt bleibt. Jede Insel hat eine Regel der Woche; jeder Inselsieg füllt den Inselschatz der Woche.">${typeof UIA!=='undefined'?UIA.att(left,MODES.ISL.perDay)+' ':''}Heute noch ${left}/${MODES.ISL.perDay} Inselkämpfe${typeof WIS!=='undefined'?(T=>` · Inselschatz ${T.m}/${T.n} (${T.p}/${T.max} P.)`)(WIS.islState(misState().wc)):' · die Inseln wechseln wöchentlich, der Fortschritt bleibt'}</p>`}
  function act(a,b){
    if(a==='back'){(typeof backToAdv==='function'?backToAdv():show('vAdv'));return}
    if(a==='week'){runEvent();return}
    if(a==='isl')runIsland(b.dataset.i)}
  function init(){const v=$('vEvent');if(!v)return;
    v.addEventListener('click',e=>{const b=e.target.closest('[data-ev]');if(!b||b.disabled)return;SFX.tap();act(b.dataset.ev,b)})}
  return Object.freeze({CFG,weekly,islands,wkSt,islSt,render,init})})();
if(typeof document!=='undefined')EVV.init();
