/* Anzeige von Element-Resonanz und Seelenband (Patch 4.62, CLAUDE.md §113). Regeln in bonds.js (BONDS), Werte im Kampf in game.js (bondApply).
   Nur Anzeige: schreibt nichts in den Spielstand, kein Zwischenspeicher, nichts im Bild. Gebaut nur bei renderTeam, beim Öffnen und in der Kampfvorschau. */
const BNDV=(()=>{
  const T=BONDS.TIERS;
  const nm=id=>{const h=HEROES[id];return h?(save.owned[id]?h.name:'???'):'?'};
  /* Zeile im Team: höchstens zwei Resonanzen (3+2 oder 2+2) und ein Band-Zeichen; feste Höhe, auch ohne Aktives */
  function bar(){const b=$('bndB');if(!b)return;const P=bondPlan(save.team),B=BONDS.badges(P);
    const res=B.res.map(r=>`<i class="bnr" style="--fc:${r.c}">${esc(r.txt)}</i>`).join('');
    const bd=B.bands?`<i class="bnt" data-t="${B.top}" style="--tc:${T[B.top].c}" title="Höchste Stufe: ${esc(T[B.top].n)}">🔗 ${B.bands}</i>`:'';
    b.innerHTML=res||bd?res+bd:'<i class="bn0">Keine Resonanz · kein Band</i>';
    b.setAttribute('aria-label','Resonanz und Seelenband: '+(B.res.map(r=>r.txt).join(', ')||'keine Resonanz')+(B.bands?`, ${B.bands} ${B.bands>1?'Bänder':'Band'} aktiv, höchste Stufe ${T[B.top].n}`:', kein Band aktiv'))}
  /* Startmenü (§115): knappes Signal aus denselben Abzeichen wie die Team-Zeile; Farbpunkt + Zähler je Resonanz, Bänder als Zahl */
  function mini(){const P=bondPlan(save.team),B=BONDS.badges(P);
    const res=B.res.map(r=>`<i class="hbr" style="--fc:${r.c}">${r.cnt}/${BONDS.CFG.team}</i>`).join('');
    const bd=B.bands?`<i class="hbb" style="--tc:${T[B.top].c}">🔗${B.bands}</i>`:'';
    return{html:res||bd?res+bd:'<i class="hb0">–</i>',
      label:(B.res.map(r=>r.txt).join(', ')||'keine Resonanz')+(B.bands?`, ${B.bands} ${B.bands>1?'Bänder':'Band'} aktiv, höchste Stufe ${T[B.top].n}`:', kein Band aktiv')}}
  /* Kampfvorschau: eine Zeile, nur wenn etwas wirkt */
  function line(){const P=bondPlan(save.team),B=BONDS.badges(P);if(!B.res.length&&!B.bands)return'';
    return`<p class="bndp"><b>Resonanz:</b> ${B.res.length?B.res.map(r=>`<span style="color:${r.c}">${esc(r.txt)}</span>`).join(' · '):'keine'}${B.bands?` · <b>Bänder:</b> ${P.bands.map(b=>`${esc(b.n)} <span style="color:${T[b.tier].c}">${T[b.tier].ic} ${esc(T[b.tier].n)}</span>`).join(', ')}`:''}</p>`}
  function resRows(P){const zero=P.res.filter(r=>!r.cnt).map(r=>esc(r.n));return P.res.filter(r=>r.cnt).map(r=>{const f=BONDS.FAM[r.i],on=r.t>=0;
    return`<li class="bnrow${on?' on':''}" style="--fc:${f.c}"><span class="bnh"><b>${esc(f.n)}</b><em>${r.cnt}/${BONDS.CFG.team}</em></span><small>${BONDS.RES_AT.map((n,j)=>`<span class="${r.t===j?'act':''}">${n}: ${esc(BONDS.resTxt(r.i,j))}</span>`).join('')}</small>${f.els.length>1?`<small class="bnel">${f.els.map(e=>ELEM[e]?ELEM[e].n:e).join(', ')}</small>`:''}</li>`}).join('')+(zero.length?`<li class="bnrow"><small class="bnel">Nicht im Team: ${zero.join(', ')}</small></li>`:'')}
  function bandRows(P){const act=P.bands.map(b=>`<li class="bnrow on" style="--fc:${T[b.tier].c}"><span class="bnh"><b>${esc(b.n)}</b><em>${T[b.tier].ic} ${esc(T[b.tier].n)}</em></span><small>${b.mem.map(id=>esc(nm(id))).join(' + ')}${b.to==='team'?' · wirkt aufs ganze Team':''}</small><small><span class="act">${esc(BONDS.bandTxt(b.k,b.tier))}</span></small></li>`).join('');
    const have=Object.create(null);for(const b of P.bands)have[b.k]=1;
    const rest=BONDS.BANDS.filter(b=>!have[b.k]).map(b=>`<li class="bnrow"><span class="bnh"><b>${esc(b.n)}</b><em>${b.kind==='lore'?'Lore':b.kind==='pair'?'Paar':'Rollen'}</em></span><small>${esc(b.d)}</small><small>Funke: ${esc(BONDS.bandTxt(b.k,1))}</small></li>`).join('');
    return{act,rest}}
  /* Tipp-Fenster mit allen Einzelheiten; from='net' führt zurück ins Legenden-Netz */
  function open(from){const P=bondPlan(save.team),R=bandRows(P),C=BONDS.CAP;
    modal(`<h2>Resonanz &amp; Seelenband</h2><p class="sub">Dein Team: ${P.team.length}/${BONDS.CFG.team} Helden · ${P.bands.length} ${P.bands.length===1?'Band':'Bänder'} aktiv</p>
      <div class="bnd"><h3>Element-Resonanz</h3><ul class="bnl">${resRows(P)}</ul>
      <h3>Seelenbänder</h3><ul class="bnl">${R.act||'<li class="bnrow"><small>Noch kein Band in diesem Team.</small></li>'}</ul>
      ${R.rest?`<h3>Weitere Bänder</h3><ul class="bnl">${R.rest}</ul>`:''}
      <p class="sub bnrule">Stufe eines Bands = niedrigste Entwicklungsstufe der Beteiligten: ${T[1].ic} ${T[1].n} ab ${T[1].r}★, ${T[2].ic} ${T[2].n} ab ${T[2].r}★ (Startleiste), ${T.slice(3).map(t=>`${t.ic} ${t.n} ab ${t.r}★`).join(', ')} (1× je Kampf: fällt ein Beteiligter unter ${Math.round(BONDS.CFG.tripAt*100)} % Leben, heilen alle Beteiligten ${T.slice(3).map(t=>t.heal+' %').join(' / ')} und laden ${T.slice(3).map(t=>'+'+t.gauge).join(' / ')} Leiste). Der Seelenbund zweier Partner wirkt auch unter 5★ (+15 %). Resonanz: es zählt die höchste erreichte Schwelle je Familie, zwei Familien (3+2) wirken zugleich.
      Deckel je Held: Angriff, Leben, Verteidigung je +${C.atk} %, Krit +${C.crit} Pkt., Kunstleiste +${C.gm} %, Schadensreduktion ${C.dr} %. Alle Schutzwirkungen zusammen senken erlittenen Schaden höchstens um ${Math.round((1-BONDS.CFG.drFloor)*100)} %.</p></div>
      <div class="acts stick">${from==='net'?'<button class="btn alt" type="button" data-a="net">‹ Legenden-Netz</button>':''}${from==='home'?'<button class="btn alt" type="button" data-a="team">Zum Team</button>':''}<button class="btn alt" type="button" data-a="x" data-focus>Schließen</button></div>`,
      {x:closeModal,net:()=>openNet(),team:()=>goView('vTeam')})}
  {const b=$('bndB');if(b)b.addEventListener('click',()=>open('team'))}
  return Object.freeze({bar,mini,line,open})})();
