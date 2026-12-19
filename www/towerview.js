/* Turm-Map (Patch 4.14): Bildschirm #vTower für den Endlosen Turm.
   Nur Anzeige und Bedienung. Die Regeln stehen in tower.js (TOWER), der Stand in save.twr, Start/Belohnung in meta.js
   (runTower, claimTowerMs). Hier wird nichts berechnet, was dort schon steht, und nichts am Stand verändert.
   Gezeichnet wird nur beim Öffnen und nach einer Aktion (show('vTower') → TWV.render), nie im Bild.
   Hintergrund: ein statisches WebP (img/tower_map.webp, per CSS), kein Canvas, kein Zwischenspeicher. */
const TWV=(()=>{
  const CFG=Object.freeze({
    done:4,      /* wie viele bereits abgeholte Meilensteine in der Übersicht stehen */
    ahead:3,     /* wie viele kommende Meilensteine in der Übersicht stehen */
    chips:6,     /* so viele Einstiegsetagen als Knöpfe */
    hsMax:21     /* längster Äther-Name in der Highscore-Zeile („Äther Ebene 99 · 9/10“); ab Ebene 100 steht nur die Ebene, damit die Zeile nicht umbricht */
  });
  /* ---- reine Daten (kein DOM) ---- */
  function info(T){const ev=TOWER.CFG.every,nx=T.best+1;
    return{best:T.best,next:nx,cp:TOWER.cpOf(T.best),nextCp:Math.ceil(nx/ev)*ev,pending:TOWER.pendingMs(T),starts:TOWER.starts(T),tsp:T.tsp,runs:T.runs,bosses:Math.floor(T.best/ev),every:ev}}
  /* Meilensteine: abholbare zuerst, dann die letzten abgeholten, dann die nächsten. state: open | done | next */
  function milestones(T){const I=info(T),L=[],mk=(F,state)=>({F,state,tier:TOWER.msTier(F),tsp:TOWER.CFG.tsp.ms});
    for(const F of I.pending)L.push(mk(F,'open'));
    const dn=[];for(let F=I.every;F<=T.best;F+=I.every)if(T.ms[F])dn.push(F);
    for(const F of dn.slice(-CFG.done))L.push(mk(F,'done'));
    for(let i=1,F=I.cp;i<=CFG.ahead;i++){F+=I.every;L.push(mk(F,'next'))}
    return L}
  /* Persönliche Bestleistungen (lokale „Rangliste“) aus dem Turm-Stand */
  function records(T){const I=info(T),th=I.best?TOWER.theme(I.best):null;
    return[['Höchste Etage',AX&&I.best>=AX.CFG.from?AX.label(I.best):I.best],['Letzter Checkpoint',AX&&I.cp>=AX.CFG.from?AX.label(I.cp):I.cp||'–'],['Bezwungene Boss-Etagen',I.bosses],['Abschnitt',th?th.n:'–'],['Turm-Splitter',I.tsp],['Meilensteine abgeholt',Object.keys(T.ms).length],['Läufe',I.runs]]}
  /* UI-Paket C (§103): Weg zum nächsten Meilenstein (0..every geschaffte Etagen seit dem letzten Checkpoint), rein */
  function seg(T){const I=info(T);return{done:I.best-I.cp,of:I.every,at:I.nextCp}}
  /* ---- Anzeige ---- */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  const F_=n=>typeof fmt==='function'?fmt(n):String(n);
  const UC=typeof UIA!=='undefined'?UIA:null;
  /* Äther ab Etage 6000 (aether.js, Patch 4.40): Kennzeichnung der Ansicht, Kreis unter der Ebene, Vorschau auf den Äther-Boss */
  function aeInfo(T,F){return typeof AETH!=='undefined'?AETH.info(F,T.ae):null}
  /* Anzeigenamen (nur Anzeige, die Etagennummer bleibt intern): ab 6000 „Äther-Tor“ / „Äther Ebene k“ (aether.js), sonst „Etage N“ */
  const AX=typeof AETH!=='undefined'?AETH:null;
  const FNAME=F=>(AX&&AX.label(F))||'Etage '+F;          /* mit Fortschritt: „Äther Ebene 1 · 3/10“ */
  const FEBENE=F=>(AX&&AX.ebene(F))||'Etage '+F;         /* nur die Ebene: „Äther Ebene 1“ */
  const FSTART=F=>(AX&&AX.short(F))||'Etage '+F;         /* Einstieg: am Anfang einer Ebene nur der Name */
  /* Meilenstein-Leiste im Ebenen-Schild (UI-Paket C): Länge fest, nur die Füllung ändert sich (kein Sprung) */
  function cpBar(T){const S=seg(T);return`<i class="twcp" role="img" aria-label="Meilenstein ${E(FEBENE(S.at))}: ${S.done} von ${S.of} Etagen"><s style="width:${Math.round(S.done/S.of*100)}%"></s></i>`}
  function render(){const mid=$('twMid'),bot=$('twBot');if(!mid||!bot)return;
    const T=save.twr,I=info(T),pm=I.pending.length,A=aeInfo(T,I.next),v=$('vTower'),L=A&&A.on?AX.lab(I.next):null,HB=AX?(AX.label(I.best)&&AX.label(I.best).length>CFG.hsMax?AX.ebene(I.best):AX.label(I.best)):null;
    if(v){v.classList.toggle('ae',!!(A&&A.on));v.classList.toggle('aen',!!(A&&A.near))}
    {const ub=$('twUltra'),UV=typeof AEUV!=='undefined'&&AEUV.reached(),h2=v&&v.querySelector('.twtop h2');if(ub)ub.hidden=!UV;if(h2)h2.style.paddingRight=UV?'0':''}   /* Äther erreicht: Ultra-Bosse und Äther-Auren (aeultraview.js, §123), rechts in der Kopfzeile */
    mid.innerHTML=`<ul class="twbuf" id="twBuf"></ul><div class="twlv">${L?`<small>${L.tor?'ÄTHER':'ÄTHER EBENE'}</small><b>${L.tor?'TOR':F_(L.k)}</b><em class="twae">✦ ${E(L.pos.toUpperCase())} · ${E(A.ring.toUpperCase())}</em>`:`<small>AKTUELLE EBENE</small><b>${F_(I.next)}</b>${A&&A.near?`<em class="twae">✦ Äther in ${A.left} ${A.left===1?'Etage':'Etagen'}</em>`:''}`}${cpBar(T)}</div>
      <div class="twhs"><span>Highscore: ${HB?`<b>${E(HB)}</b>`:`Etage <b>${F_(I.best)}</b>`}</span><span>◆ ${F_(I.tsp)} Turm-Splitter</span></div>`;
    if(typeof TSOFX!=='undefined')TSOFX.refresh();
    const chips=I.starts.filter(f=>f!==I.next).slice(-CFG.chips);
    bot.innerHTML=`${typeof towerPreview==='function'?towerPreview(I.next):''}
      <button class="btn twgo" data-tv="start" type="button">HERAUSFORDERUNG STARTEN<small>${L?E(AX.label(I.next)):`Etage ${F_(I.next)}`}</small></button>
      ${chips.length?`<div class="twstart">${chips.map(f=>`<button class="btn alt sm" data-tv="from" data-f="${f}" type="button">Ab ${E(FSTART(f))}</button>`).join('')}</div>`:''}
      <div class="twrow"><button class="btn alt${pm?' hot':''}" data-tv="ms" type="button">${pm&&UC?UC.bdg('new','Abholbar'):''}Belohnungen${pm?` (${pm})`:''}</button><button class="btn alt" data-tv="rank" type="button">Rangliste</button></div>
      <div class="twrow"><button class="btn alt sm" data-tv="team" type="button">Team anpassen</button><button class="btn alt sm" data-tv="gear" type="button">Ausrüstung</button></div>`}
  function openMs(){const T=save.twr,I=info(T),L=milestones(T),lab={open:'abholbar',done:'abgeholt',next:'kommt'};
    modal(`<h2>Belohnungen</h2><p class="sub">Alle ${I.every} Etagen wartet ein Meilenstein: ein Ausrüstungsteil der höchsten Stufe, die dort fallen kann, dazu Edelsteine und Turm-Splitter.</p>
      <ul class="twms">${L.map(m=>`<li class="${m.state}"><b>${E(FEBENE(m.F))}</b><span>${E(GEAR.label(m.tier))}-Teil · ◆ +${m.tsp}</span><em>${lab[m.state]}</em></li>`).join('')}</ul>
      <div class="acts">${I.pending.length?`<button class="btn" data-a="claim" type="button">Abholen (${I.pending.length})</button>`:''}<button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
      {claim:()=>{claimTowerMs();render()}})}
  function openRank(){const R=records(save.twr);
    modal(`<h2>Rangliste</h2><p class="sub">Deine persönlichen Bestleistungen im Endlosen Turm.</p>
      <ul class="twrk">${R.map(r=>`<li><span>${E(r[0])}</span><b>${typeof r[1]==='number'?F_(r[1]):E(r[1])}</b></li>`).join('')}</ul>
      <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`)}
  function act(a,b){const T=save.twr;
    if(a==='back'){(typeof backToAdv==='function'?backToAdv():show('vAdv'));return}
    if(a==='start'){runTower(T.best+1);return}
    if(a==='from'){runTower(+b.dataset.f);return}
    if(a==='ms'){openMs();return}
    if(a==='rank'){openRank();return}
    if(a==='ultra'){if(typeof EGV!=='undefined')EGV.hub();else if(typeof AEUV!=='undefined')AEUV.open();return}   /* Äther-Endgame (endgameview.js, §124): Ultra-Bosse, Prüfungen, Doppeltrupp, Riss-Lauf, Boss-Rush, Auren */
    if(a==='team'){goView('vTeam');return}
    if(a==='gear')goView('vGear','#igrid')}
  function init(){const v=$('vTower');if(!v)return;
    v.addEventListener('click',e=>{const b=e.target.closest('[data-tv]');if(!b||b.disabled)return;SFX.tap();act(b.dataset.tv,b)})}
  return Object.freeze({CFG,info,milestones,records,seg,render,openMs,openRank,init})})();
if(typeof document!=='undefined')TWV.init();
