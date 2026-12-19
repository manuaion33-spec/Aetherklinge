/* Arena-Map (Patch 4.17): Bildschirm #vArena für die Arena (Gegner suchen, kämpfen).
   Nur Anzeige und Bedienung. Die Regeln stehen in meta.js (RANKS, rankOf, oppTeam, arenaOpp, runArena) und der Stand in
   save.arena ({pts, win, opp}); Sieg +25, Niederlage −10 und die Belohnung (5 pro Tag) sind dort geregelt.
   Hier wird nichts berechnet, was dort schon steht, und nichts am Stand verändert; nur „Anderer Gegner“ würfelt wie bisher
   einen neuen Gegner (save.arena.opp = oppTeam()).
   Gezeichnet wird nur beim Öffnen und nach einer Aktion (show('vArena') → ARV.render), nie im Bild.
   Hintergrund: ein statisches WebP (img/arena_map.webp, per CSS), kein Canvas, kein Zwischenspeicher. */
const ARV=(()=>{
  const CFG=Object.freeze({
    perDay:5,      /* Arena-Belohnungen pro Tag (wie in runArena) */
    win:25,lose:10 /* Punkte bei Sieg und Niederlage (wie in runArena) */
  });
  /* ---- reine Daten (kein DOM, nur das Ergebnis von rankOf() und der Gegner) ---- */
  /* ar = rankOf(pts) ({0:ab,1:Name,2:Farbe}), o = save.arena.opp ({n,pts,list[]}), used = heute gewertete Arena-Kämpfe */
  function info(ar,pts,wins,o,used){const left=Math.max(0,CFG.perDay-used);
    return{rank:ar[1],color:ar[2],pts,wins,left,perDay:CFG.perDay,win:CFG.win,lose:CFG.lose,
      opp:{n:o.n,pts:o.pts,list:o.list.map(x=>({id:x.id,ev:x.ev}))}}}
  /* UI-Paket C (§103): Zustand der Tagesbelohnung (rein): ['go','Belohnung offen'] oder ['done','Belohnung erledigt'] */
  const st=left=>left>0?['go','Belohnung offen']:['done','Belohnung erledigt'];
  /* ---- Anzeige ---- */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  const U=typeof UIA!=='undefined'?UIA:null;
  function render(){const bot=$('arBot');if(!bot)return;
    const o=arenaOpp(),A=info(rankOf(save.arena.pts),save.arena.pts,save.arena.win,o,dayCount('arena'));
    bot.innerHTML=`<div class="arrk ${st(A.left)[0]}" style="--ec:${A.color}"><b>Rang <span style="color:${A.color}">${E(A.rank)}</span>${U?' '+U.bdg(...st(A.left)):''}</b>
        <small>${A.pts} Punkte · ${A.wins} Siege · <span class="arrw">Belohnung heute ${A.left}/${A.perDay}${U?' '+U.att(A.left,A.perDay):''}</span></small><small>Sieg +${A.win} · Niederlage −${A.lose}</small></div>
      <div class="aropp"><small>Gegner</small><b>${E(A.opp.n)}</b><small>${A.opp.pts} Punkte</small>${(()=>{const T=ABT.arOf(A.opp.n);return T?`<button class="arar" type="button" data-ar="ar" title="${E(T.n+': '+T.t)}">${E(T.n)}</button>`:''})()}</div>
      <div class="feat arfeat">${A.opp.list.map(x=>{const h=formOf(HEROES[x.id],x.ev);return`<div style="--rc:${RAR[h.r].c}"><img src="${portraitURL(h)}" alt=""><span>${stars(h.r)}</span>${E(h.name)}</div>`}).join('')}</div>
      ${(()=>{const X=arenaBox(),c=(k,ic,n,S)=>`<button class="arbxb ${S.ready?'go':S.got?'done':''}" type="button" data-ar="${k}"${S.ready?'':' aria-disabled="true"'} title="${E(n+': '+(S.got?'schon geholt':S.ready?'bereit':S.won+'/'+S.need+' Siege'))}">${ic} ${E(n)} <em>${S.got?'✓':S.ready?'Abholen':S.won+'/'+S.need}</em></button>`;
        return`<div class="arbx">${c('day','🎁','Kiste heute',X.day)}${c('week','◆','Wochen-Kern',X.week)}</div>`})()}
      <div class="huacts"><button class="btn twgo" data-ar="go" type="button">KÄMPFEN</button>
        <button class="btn alt" data-ar="new" type="button">Anderer Gegner</button></div>`}
  /* Archetyp erklären, Kisten abholen (Gutschrift in meta.js: arenaClaim; hier wird nichts gerechnet) */
  function arInfo(){const T=ABT.arOf(arenaOpp().n),B=ABT.BOX;
    modal(`<h2>Gegner-Archetypen</h2><div class="dgrl">${ABT.AR.map(a=>`<p class="${T&&T.k===a.k?'on':''}"><b>${E(a.n)}</b><small>${E(a.t)}</small></p>`).join('')}</div>
      <p class="sub">Die Werte des Gegners haben dasselbe Budget wie bisher, der Archetyp verteilt sie anders. Rausch, Flanke und Anti-Heal machen den Kampf dazu taktisch schwerer.</p>
      <p class="sub"><b>🎁 Herausforderer-Kiste:</b> ab ${B.day.need} gewerteten Siegen am Tag. <b>◆ Wochen-Kern:</b> ab ${B.week.need} Arena-Siegen in der Woche (Aufstiegskern ab einem Helden mit ${B.week.core}★).</p>
      <div class="acts stick"><button class="btn alt" data-a="close" type="button" data-focus>Schließen</button></div>`,{close:closeModal})}
  function act(a){
    if(a==='back'){(typeof backToAdv==='function'?backToAdv():show('vAdv'));return}
    if(a==='ar'){arInfo();return}
    if(a==='day'||a==='week'){if(!arenaClaim(a))arInfo();return}
    if(a==='go'){runArena();return}
    if(a==='new'){save.arena.opp=oppTeam();store();render()}}
  function init(){const v=$('vArena');if(!v)return;
    v.addEventListener('click',e=>{const b=e.target.closest('[data-ar]');if(!b||b.disabled)return;SFX.tap();act(b.dataset.ar)})}
  return Object.freeze({CFG,info,st,render,init})})();
if(typeof document!=='undefined')ARV.init();
