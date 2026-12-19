/* Tages-Dungeon-Map (Patch 4.21): Bildschirm #vDungeon für Tages-Dungeon, Glimmerling-Höhle und Schatzkammer.
   Nur Anzeige und Bedienung. Die Regeln stehen in meta.js (runEss, runGlim, runGold, setDunEl, dayCount/useDay, WDAY), der
   Tageszähler in save.dun ('ess' 5, 'glim' 3, 'gold' 3) und die Belohnungen in den run-Funktionen. Hier wird nichts berechnet,
   was dort steht, und nichts am Spielstand verändert (die Elementwahl geht über setDunEl).
   Gezeichnet wird nur beim Öffnen und nach einer Aktion (show('vDungeon') → DGV.render), nie im Bild.
   Hintergrund: ein statisches WebP (img/dungeon_map.webp, per CSS), kein Canvas, kein Zwischenspeicher. */
const DGV=(()=>{
  const CFG=Object.freeze({ess:5,glim:3,gold:3,diff:Object.freeze(MODES.ESS_DIFF.map(d=>d.n))});   /* Grade: modes.js ESS_DIFF, GLIM_DIFF, GOLD_DIFF (§98) */
  /* ---- reine Daten (kein DOM, kein save) ---- */
  /* wd = Wochentags-Element ('alle' = freie Wahl), pick = gewähltes Element bei freier Wahl, used = heute gespielte Versuche */
  function info(wd,pick,used){const free=wd==='alle',el=free?(pick||'glut'):wd,left=k=>Math.max(0,CFG[k]-Math.max(0,used[k]|0));
    const e=left('ess'),g=left('glim'),c=left('gold');
    return{free,el,ess:{left:e,max:CFG.ess,full:e===0},glim:{left:g,max:CFG.glim,full:g===0},gold:{left:c,max:CFG.gold,full:c===0},left:e+g+c,total:CFG.ess+CFG.glim+CFG.gold}}
  /* ---- Anzeige ---- */
  const E=s=>typeof esc==='function'?esc(String(s)):String(s);
  /* Seite 2 (§129): Funken-Schmelze, Seelen-Refugium, Relikt-Gewölbe (Regeln dungeon2.js, Start meta.js runDg2). Nur Anzeige, Seite nur im Speicher. */
  let PG='a';
  const K2=Object.freeze(['funke','seele','relikt']);
  const IC2=Object.freeze({funke:['#ff9a3a','✴ Funken-Splitter','Schlackepanzer: Ketten und Mehrfachtreffer brechen ihn, alle 3 Runden neu geschmiedet'],
    seele:['#b48cff','❖ Seelen-Kristalle','Wächter heilen alle 3 Runden, nur ohne Brand, Gift, Seuche, Blutung oder Fluch'],
    relikt:['#e8c46a','🗝 Extra-Kisten','Element wechselt alle 3 Runden. Je 3 Treffer mit Elementvorteil eine Kiste']});
  function info2(used,lim){const o={left:0,total:0};for(const k of K2){const m=lim[k],l=Math.max(0,m-Math.max(0,used[k]|0));o[k]={left:l,max:m,full:l===0};o.left+=l;o.total+=m}return o}
  function render2(bot){const V=info2({funke:dayCount('funke'),seele:dayCount('seele'),relikt:dayCount('relikt')},DG2.CFG.lim),i=MODES.dOk(TAB.ess,DFV.get('dun')),R=dunRule();
    bot.innerHTML=`<div class="dgsum ${UIA.stOf(V.left)}"><b title="Versuche heute">Noch ${V.left}/${V.total} heute</b><button class="btn alt" type="button" data-dgw="1" style="min-height:44px;margin:-6px 0;padding:0 10px;font-size:13px">⚒ Werkbank</button><small>Gimmick im 3-Runden-Takt · Erträge in der Werkbank tauschen</small></div>
      <div class="dgdiff"><button class="dgrul" type="button" data-dgr="1" title="${E('Tagesregel · '+R.n+': '+R.t)}" aria-label="${E('Tagesregel: '+R.n+'. '+R.t)}">⚔ ${E(R.n)}</button>${DFV.chips('dun',TAB.ess,i)}${DFV.hint('ess',TAB.ess[i],null)}</div>
      ${K2.map(k=>{const v=V[k],C=IC2[k];return`<div class="dgcard ${UIA.stOf(v.left)}" style="--ec:${C[0]}"><div class="dgh"><b>${E(DG2.CFG[k].n)}</b>${lvc(k,i,v)}</div>${meta(v,C[1])}
        <small class="dgd">${E(C[2])}</small>
        <div class="dgbtn one">${v.full?`<button class="btn" type="button" data-dg="${k}" data-dd="${i}" disabled>Betreten</button>`:DFV.btn(TAB[k][i],'Betreten',`data-dg="${k}" data-dd="${i}"`)}</div></div>`}).join('')}
`}
  function pgBtn(){const b=$('dgPage');if(!b)return;const on=typeof DG2!=='undefined';b.hidden=!on;b.innerHTML=PG==='a'?'⇄<small style="display:block;font-size:9px;letter-spacing:.5px">GIMMICK</small>':'⇄<small style="display:block;font-size:9px;letter-spacing:.5px">KLASSIK</small>';
    b.setAttribute('aria-label',PG==='a'?'Gimmick-Dungeons zeigen':'Klassische Dungeons zeigen');const h2=b.parentNode&&b.parentNode.querySelector('h2');if(h2)h2.style.paddingRight=on?'0':''}
  function render(){const bot=$('dgBot');if(!bot)return;pgBtn();if(PG==='b'&&typeof DG2!=='undefined'){render2(bot);return}
    const wd=WDAY[new Date().getDay()],V=info(wd,save.dunEl,{ess:dayCount('ess'),glim:dayCount('glim'),gold:dayCount('gold')}),X=ELEM[V.el];
    const i=MODES.dOk(TAB.ess,DFV.get('dun')),R=dunRule();
    bot.innerHTML=`<div class="dgsum ${UIA.stOf(V.left)}"><b>Heute noch ${V.left}/${V.total} Versuche</b>${UIA.att(V.left,V.total)}<small>Die Zähler setzen sich täglich zurück</small></div>
      <div class="dgdiff"><button class="dgrul" type="button" data-dgr="1" title="${E('Tagesregel · '+R.n+': '+R.t)}" aria-label="${E('Tagesregel: '+R.n+'. '+R.t)}">⚔ ${E(R.n)}</button>${DFV.chips('dun',TAB.ess,i)}${DFV.hint('ess',TAB.ess[i],null)}</div>
      <div class="dgcard ${UIA.stOf(V.ess.left)}" style="--ec:${X.c}"><div class="dgh"><b>Tages-Dungeon: ${V.free?'Freie Wahl':E(X.n)}</b>${lvc('ess',i,V.ess)}</div>${meta(V.ess,`<i class="edot" style="--ec:${X.c}"></i>Essenzen`)}
        <small class="dgd">Bringt ${V.free?'Essenzen deiner Wahl':E(ESSN[V.el])+'en'} für Evolutionen</small>
        ${V.free?`<div class="dgchips">${ELS.map(e=>`<button type="button" data-dgel="${e}" class="${V.el===e?'on':''}"><i class="edot" style="--ec:${ELEM[e].c}"></i>${E(ELEM[e].n)}</button>`).join('')}</div>`:''}
        ${go('ess',i,V.ess)}</div>
      <div class="dgcard ${UIA.stOf(V.glim.left)}" style="--ec:#dfe6f0"><div class="dgh"><b>Glimmerling-Höhle</b>${lvc('glim',i,V.glim)}</div>${meta(V.glim,'✦ Viel EP')}
        <small class="dgd">Glänzende Wesen mit riesiger Erfahrung. Sie fliehen nach 3 Runden</small>
        ${go('glim',i,V.glim)}</div>
      <div class="dgcard ${UIA.stOf(V.gold.left)}" style="--ec:#ffd34a"><div class="dgh"><b>Schatzkammer</b>${lvc('gold',i,V.gold)}</div>${meta(V.gold,'<i class="coin"></i>Viel Gold')}
        <small class="dgd">Viel Gold für Evolution, Fusion und das Dorf</small>
        ${go('gold',i,V.gold)}</div>`}
  /* Grade (§98): eine Auswahl für alle drei Dungeons (diffview.js, Schlüssel 'dun'); Gegnerstufe und Belohnung je Dungeon aus modes.js */
  const TAB={get ess(){return MODES.ESS_DIFF},get glim(){return MODES.GLIM_DIFF},get gold(){return MODES.GOLD_DIFF},
    get funke(){return DG2.tab().funke},get seele(){return DG2.tab().seele},get relikt(){return DG2.tab().relikt}};
  const lvc=(k,i,v)=>`<em>Lv ${fmt(Math.round(MODES.dLv(TAB[k],i,lvBase())))} · ${v.left}/${v.max}</em>`;
  /* UI-Paket B Teil 3 (§102): Status-Badge, Belohnungs-Hinweis und Versuchs-Leiste je Karte (nur Anzeige) */
  const stb=v=>v.full?UIA.bdg('done','Erschöpft'):UIA.bdg('go','Bereit');
  const meta=(v,rw)=>`<div class="dgm">${stb(v)}${UIA.bdg('rw',rw)}${UIA.att(v.left,v.max)}</div>`;   /* Spalte neben dem Knopf: die Karte wird nicht höher */
  /* Schnellabschluss (§116): nach dem ersten S des Tages bis zu diesem Grad; der Knopf teilt sich die Zeile mit „Betreten“ (Karte bleibt gleich hoch) */
  function go(k,i,v){const at=`data-dg="${k}" data-dd="${i}"`,sw=!v.full&&dunSOK(k,i);
    return`<div class="dgbtn ${sw?'two':'one'}">${v.full?`<button class="btn" type="button" ${at} disabled>Betreten</button>`:DFV.btn(TAB[k][i],'Betreten',at)}${sw?`<button class="btn dgsw" type="button" data-dgs="${k}" data-dd="${i}" title="Schnellabschluss: Belohnung ohne Kampf, verbraucht einen Versuch">⚡ Schnell</button>`:''}</div>`}
  /* Tagesregel und Rang S erklären (Anzeige, rechnet nichts) */
  function rules(){const R=dunRule(),wd=new Date().getDay(),T=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'],S=k=>{const m=dayCount(ABT.S.keys[k]);return m?TAB.ess[m-1].n:'–'};
    modal(`<h2>Tagesregel: ${E(R.n)}</h2><p class="sub">${E(R.t)}. Gilt heute für Tages-Dungeon, Glimmerling-Höhle und Schatzkammer.</p>
      <div class="dgrl">${ABT.DR.map((r,j)=>`<p class="${j===wd?'on':''}"><b>${T[j]} · ${E(r.n)}</b><small>${E(r.t)}</small></p>`).join('')}</div>
      <p class="sub"><b>Rang S:</b> Sieg ohne gefallenen Helden (Höhle: dazu alle Glimmerlinge). Danach ist der <b>⚡ Schnellabschluss</b> heute bis zu diesem Grad frei: gleiche Belohnung ohne Kampf, ohne zufällige Kampfbeute, ein Versuch.</p>
      <p class="mut">S heute: Tages-Dungeon ${S('ess')} · Höhle ${S('glim')} · Schatzkammer ${S('gold')}</p>
      <div class="acts stick"><button class="btn alt" data-a="close" type="button" data-focus>Schließen</button></div>`,{close:closeModal})}
  function act(b){
    if(b.dataset.dgr){rules();return}
    if(b.dataset.dgp){PG=PG==='a'?'b':'a';render();return}
    if(b.dataset.dgw){openDg2Swap();return}
    if(b.dataset.dgs){const d=+b.dataset.dd,k=b.dataset.dgs;if(k==='ess')runEss(d,1);else if(k==='glim')runGlim(d,1);else if(k==='gold')runGold(d,1);return}
    if(b.dataset.dfc!=null){DFV.set('dun',+b.dataset.dfc);render();return}
    if(b.dataset.dgv==='back'){(typeof backToAdv==='function'?backToAdv():show('vAdv'));return}
    if(b.dataset.dgel){setDunEl(b.dataset.dgel);render();return}
    const g=b.dataset.dg;
    const d=+b.dataset.dd;if(g==='ess')runEss(d);else if(g==='glim')runGlim(d);else if(g==='gold')runGold(d);else if(K2.indexOf(g)>=0)runDg2(g,d)}
  function init(){const v=$('vDungeon');if(!v)return;
    v.addEventListener('click',e=>{const b=e.target.closest('[data-dgv],[data-dgel],[data-dg],[data-dfc],[data-dgr],[data-dgs],[data-dgp],[data-dgw]');if(!b||b.disabled)return;SFX.tap();act(b)})}
  return Object.freeze({CFG,info,info2,render,init,page:p=>{if(p==='a'||p==='b')PG=p;return PG}})})();
if(typeof document!=='undefined')DGV.init();
