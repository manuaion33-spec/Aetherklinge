/* Jagd-Map (Patch 4.16): Bildschirm #vHunt für Bestienjagd und Großjagd.
   Nur Anzeige und Bedienung. Die Regeln stehen in modes.js (MODES.BOSS, MODES.GIANT, giantOf, giantHP, giantL),
   der Stand in save.hunt (Bestienjagd) und save.gh (Großjagd), Start und Belohnung in meta.js
   (huntInfo, ghState, runHunt, finishHunt, runGiant, finishGiant, openHuntList).
   Hier wird nichts berechnet, was dort schon steht, und nichts am Stand verändert; nur die Wahl der Bestie
   (save.hunt.sel) wird wie bisher gesetzt.
   Gezeichnet wird nur beim Öffnen und nach einer Aktion (show('vHunt') → HTV.render), nie im Bild.
   Hintergrund: ein statisches WebP (img/hunt_map.webp, per CSS), kein Canvas, kein Zwischenspeicher. */
const HTV=(()=>{
  const CFG=Object.freeze({
    huntTries:3   /* Bestienjagden pro Tag (wie in runHunt) */
  });
  /* ---- reine Daten (kein DOM, nur MODES) ---- */
  /* Bestienjagd: I = Ergebnis von huntInfo() ({w,n,t,el,H,P,sb}), used = heute gespielte Jagden */
  function beast(I,used,ms){const top=I.H.best[0],left=Math.max(0,CFG.huntTries-used);
    return{n:I.n,t:I.t,el:I.el,sb:I.sb,w:I.w,best:top?top.s:0,left,tries:CFG.huntTries,disabled:left<=0,
      picks:I.P.map((p,i)=>({n:p[0],t:p[1],el:p[2],on:p[1]===I.t,wk:!i})),
      ms:ms.map((m,i)=>({at:m[0],gems:m[1],on:I.H.ms>i}))}}
  /* Großjagd: g = MODES.giantOf(w), G = ghState() ({w,best,ms}), used = heute gespielte Großjagden */
  function giant(g,G,used){const T=MODES.GIANT.tries,left=Math.max(0,T-used);
    return{n:g.n,t:g.t,el:g.el,sz:g.sz,best:G.best||0,left,tries:T,disabled:left<=0,
      ms:MODES.GIANT.ms.map((m,i)=>({at:m,gems:MODES.GIANT.msGems[i],on:G.ms>i}))}}
  /* UI-Paket C (§103): Zustand einer Jagd-Karte aus den Rest-Versuchen (rein): ['go','Bereit'] oder ['done','Erschöpft'] */
  const st=left=>left>0?['go','Bereit']:['done','Erschöpft'];
  /* ---- Anzeige ---- */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  const bd=left=>typeof UIA!=='undefined'?UIA.bdg(...st(left)):'',at=(l,m)=>typeof UIA!=='undefined'?UIA.att(l,m):'';
  const hms=ms=>`<div class="hms">${ms.map(m=>`<span class="${m.on?'on':''}">${fmt(m.at)}<small>+${m.gems}💎</small></span>`).join('')}</div>`;
  function render(){const bot=$('huBot');if(!bot)return;
    const I=huntInfo(),B=beast(I,dayCount('hunt'),HUNTMS),w=weekNo(),g=MODES.giantOf(w),G=giant(g,ghState(),dayCount('giant')),
      Eb=ELEM[B.el],Eg=ELEM[G.el],wk=typeof JGW!=='undefined'?JGW.weekState(misState().wc):null;   /* Jagdwoche (Wave B, §117) */
    bot.innerHTML=`<div class="huc ${st(B.left)[0]}" style="--ec:${Eb.c}"><img class="huimg" src="${foeURL(B.t,B.el)}" alt="">
        <div><b>Bestienjagd ${bd(B.left)}</b><small>${B.sb?'Herausforderung':'Diese Woche'}: <span style="color:${Eb.l}">${E(B.n)}</span> · Bestwert ${B.best?fmt(B.best):'–'}</small>
        <div class="hpick">${B.picks.map(p=>`<button type="button" class="${p.on?'on':''}" data-hv="pick" data-hp="${p.wk?'':p.t}" style="--ec:${ELEM[p.el].c}"><i class="edot"></i>${p.wk?'Wochenbestie':E(p.n.split(' ')[0])}</button>`).join('')}</div>
        ${hms(B.ms)}</div>
        <div class="huacts"><button class="btn twgo" data-hv="hunt" type="button" ${B.disabled?'disabled':''}>JAGEN <small>${at(B.left,B.tries)}${B.left}/${B.tries} heute</small></button>
        <button class="btn alt" data-hv="list" type="button">Bestenliste${wk?`<small class="hjwk">Jagdwoche ${wk.m}/${wk.n}</small>`:''}</button></div></div>
      <div class="huc giant ${st(G.left)[0]}" style="--ec:${Eg.c}"><img class="huimg" src="${foeURL(G.t,G.el)}" alt="">
        <div><b>Großjagd ${bd(G.left)}</b><small>Diese Woche: <span style="color:${Eg.l}">${E(G.n)}</span> · Größe ×${G.sz.toFixed(2).replace('.',',')} · Bestwert ${G.best?fmt(G.best):'–'}</small>
        ${hms(G.ms)}</div>
        <div class="huacts"><button class="btn twgo" data-hv="giant" type="button" ${G.disabled?'disabled':''}>JAGEN <small>${at(G.left,G.tries)}${G.left}/${G.tries} heute</small></button></div></div>
      <p class="small mut huft">${MODES.BOSS.hint} · Runden-Multiplikator und Breakpoints bei 75/50/25 % · Beute gedeckelt</p>`}
  function act(a,b){
    if(a==='back'){(typeof backToAdv==='function'?backToAdv():show('vAdv'));return}
    if(a==='pick'){huntInfo();save.hunt.sel=b.dataset.hp||null;store();render();return}
    if(a==='hunt'){runHunt();return}
    if(a==='list'){openHuntList();return}
    if(a==='giant')runGiant()}
  function init(){const v=$('vHunt');if(!v)return;
    v.addEventListener('click',e=>{const b=e.target.closest('[data-hv]');if(!b||b.disabled)return;SFX.tap();act(b.dataset.hv,b)})}
  return Object.freeze({CFG,beast,giant,st,render,init})})();
if(typeof document!=='undefined')HTV.init();
