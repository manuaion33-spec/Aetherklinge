/* Patch 3.1/3.2 – Welt-Erweiterungen:
   · Sammlungs-Suche und Filter
   · Elementrad-Übersicht
   · Wirbel-Tore (täglich wechselnde Dungeons) und Wochenfest
   · Ausrüstungs-Sets (zwei passende Teile = Set-Bonus)                       */

/* ───────── Ausrüstungs-Sets ───────── */
const SETS=[
  {n:'Drachenhort',c:'#ff7a4a',b:{atk:8},d:'ANG +8 %'},
  {n:'Lebensquell',c:'#4ade80',b:{hp:10},d:'HP +10 %'},
  {n:'Bollwerk',c:'#9ab0ff',b:{def:10},d:'VER +10 %'},
  {n:'Falkenauge',c:'#ffe066',b:{crit:4},d:'Krit +4 %'},
  {n:'Aetherstrom',c:'#c58cff',b:{gauge:12},d:'Kunstleiste +12 %'},
  {n:'Zwillingsbund',c:'#ff8fd0',b:{atk:5,hp:5},d:'ANG +5 % und HP +5 %'}];
const setOf=it=>it?(it.s!=null?it.s:(it.u||0)%SETS.length):-1;
/* Aktiver Set-Bonus eines Helden: die Teile auf Platz 1 und 2 aus demselben Set (ab 4.31 gilt das ausdrücklich nur für diese zwei Plätze,
   damit bestehende Stände unverändert bleiben; Platz 3, 4 und Apex zählen für das Set nicht).
   Mit Talisman ×1,5 („Resonanz“). */
function setBonus(id){
  const o=save.owned[id],z={atk:0,hp:0,def:0,crit:0,gauge:0,on:false,s:-1,res:false};
  if(!o||!o.eq)return z;const its=[GEAR.at(o.eq,0,getItem),GEAR.at(o.eq,1,getItem)];
  if(!its[0]||!its[1]||setOf(its[0])!==setOf(its[1]))return z;
  const S=SETS[setOf(its[0])],res=!!getTal(o.tal),m=res?1.5:1;
  for(const k in S.b)z[k]=S.b[k]*m;z.on=true;z.s=setOf(its[0]);z.res=res;return z}
/* Bonus-Text eines Sets; mit Resonanz (Talisman) sind die Zahlen ×1,5 */
function setTxt(S,res){return S.d.replace(/\d+(,\d+)?/g,m=>String(Math.round(parseFloat(m.replace(',','.'))*(res?1.5:1)*10)/10).replace('.',','))}
/* Reine Auskunft für die Set-Karte und das Set-Fenster (kein DOM): Teile auf Platz 1 und 2, deren Sets, aktiver Bonus */
function setInfo(id){const o=save.owned[id],sb=setBonus(id),eq=o?o.eq:null,slots=[];
  for(let i=0;i<GEAR.BASE;i++){const it=GEAR.at(eq,i,getItem);slots.push({slot:i,item:it,set:it?setOf(it):-1})}
  const extra=[];for(let i=GEAR.BASE;i<GEAR.SLOTN;i++)if(GEAR.at(eq,i,getItem))extra.push(i);
  return{on:sb.on,s:sb.s,res:sb.res,slots,extra,have:slots.filter(x=>x.item).length}}
/* Set-Karte der linken Spalte: immer vorhanden und klickbar (data-set), drei Zustände */
function setPill(h){
  const o=save.owned[h.id];if(!o)return'';const I=setInfo(h.id);
  if(I.on){const S=SETS[I.s];return pillHTML({cls:'setp',attrs:'data-set="1"',col:S.c,ic:'✦',title:'Set: '+S.n,sub:setTxt(S,I.res)+(I.res?' · Resonanz':'')})}
  if(I.have===2)return pillHTML({cls:'setp',attrs:'data-set="1"',col:'#3a3f6a',ic:'✦',title:'Kein Set',sub:`${SETS[I.slots[0].set].n} + ${SETS[I.slots[1].set].n}`});
  return pillHTML({cls:'setp',attrs:'data-set="1"',col:'#3a3f6a',ic:'✦',empty:true,title:'Set',sub:'Platz 1 + 2 füllen'})}
/* Set-Fenster: aktueller Zustand, Regel und alle Sets mit ihren Boni (nur Anzeige, die Zahlen kommen aus SETS/setBonus) */
function openSetInfo(h){const I=setInfo(h.id),o=save.owned[h.id],act=I.on?SETS[I.s]:null,sn=i=>i<0?'':SETS[i].n;
  const state=act?`<b style="color:${act.c}">Aktiv: ${act.n}</b><br>${setTxt(act,I.res)}${I.res?' <em>(Resonanz ×1,5 durch den Talisman)</em>':''}`
    :I.have===2?`<b>Kein Set aktiv</b><br>Die Teile gehören zu verschiedenen Sets (${sn(I.slots[0].set)} und ${sn(I.slots[1].set)}).`:`<b>Kein Set aktiv</b><br>Lege auf Ausrüstung 1 und 2 je ein Teil an.`;
  const rows=I.slots.map(x=>`<li><span>${GEAR.SLOTS[x.slot].n}</span><b>${x.item?esc(itemName(x.item)):'leer'}</b><i style="color:${x.item?SETS[x.set].c:'#9aa4c8'}">${x.item?sn(x.set):'–'}</i></li>`).join('');
  const list=SETS.map((S,i)=>{const mine=I.slots.some(x=>x.set===i),a=I.on&&I.s===i;
    return`<div class="setrow${a?' on':''}" style="--sc:${S.c}"><b>${S.n}</b><span>${setTxt(S,a&&I.res)}${a?' · aktiv':mine?' · 1 Teil':''}</span></div>`}).join('');
  modal(`<h2>Set-Boni</h2><p class="sub">${esc(h.name)}</p>
    <div class="setnow">${state}</div>
    <ul class="setslots">${rows}</ul>
    <div class="setlist">${list}</div>
    <p class="sub setrule">Gehören die Teile auf <b>Ausrüstung 1</b> und <b>2</b> zum selben Set, gilt der Bonus. Mit Talisman wirkt er ×1,5 (Resonanz). Ausrüstung 3, 4 und der Apex-Platz zählen nur für die Werte, nicht für das Set.${I.extra.length?` Bei ${esc(h.name)} liegen dort ${I.extra.length} Teil${I.extra.length===1?'':'e'}.`:''}${o&&getTal(o.tal)?'':' Kein Talisman angelegt.'}</p>
    <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`)}
function setLine(it){return it?`Set: ${SETS[setOf(it)].n}`:''}

/* ───────── Sammlungs-Suche ───────── */
const HQ3={q:'',r:'0',w:'0',c:'alle'};
function heroQ(h){
  if(HQ3.q){const t=(h.name+' '+(h.epi||'')).toLowerCase();if(!t.includes(HQ3.q))return false}
  const er=effR(h);if(HQ3.r==='6'?er<6:HQ3.r!=='0'&&er!==+HQ3.r)return false;
  if(HQ3.w!=='0'&&h.w!==HQ3.w)return false;
  if(HQ3.c!=='alle'&&RST.groupOf(h).k!==HQ3.c)return false;return true}   /* ab 0.22: Filter nach den 6 Rollen */
function initSearch(){
  const chips=document.getElementById('chips');if(!chips||document.getElementById('hq'))return;
  const d=document.createElement('div');d.className='hsearch';
  d.innerHTML=`<input id="hq" type="search" placeholder="Held suchen …" aria-label="Held suchen" autocomplete="off">
    <select id="hqR" aria-label="Seltenheit"><option value="0">Alle ★</option><option value="1">1 ★</option><option value="2">2 ★</option><option value="3">3 ★</option><option value="4">4 ★</option><option value="5">5 ★</option><option value="6">6 ★ und mehr</option></select>
    <select id="hqW" aria-label="Waffe"><option value="0">Alle Waffen</option>${Object.keys(WK).filter(k=>HEROES.some(h=>h.w===k)).map(k=>`<option value="${k}">${WK[k].n}</option>`).join('')}</select>
    <select id="hqC" aria-label="Rolle"><option value="alle">Alle Rollen</option>${RST.GROUPS.map(g=>`<option value="${g.k}">${g.n}</option>`).join('')}</select>
    <button id="hqWheel" type="button" class="fbtn sm">Elementrad</button>`;
  chips.parentNode.insertBefore(d,chips);
  let tm=0;document.getElementById('hq').addEventListener('input',e=>{HQ3.q=e.target.value.trim().toLowerCase();clearTimeout(tm);tm=setTimeout(()=>renderTeam(),140)});
  document.getElementById('hqR').addEventListener('change',e=>{HQ3.r=e.target.value;renderTeam()});
  document.getElementById('hqW').addEventListener('change',e=>{HQ3.w=e.target.value;renderTeam()});
  document.getElementById('hqC').addEventListener('change',e=>{HQ3.c=e.target.value;renderTeam()});
  document.getElementById('hqWheel').addEventListener('click',openWheel)}

/* ───────── Elementrad ───────── */
function wheelSVG(list,cx,cy,r,w,h,a0,twoWay){
  const P=list.map((e,i)=>{const a=a0+i/list.length*Math.PI*2;return{e,x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r}});let s='';
  P.forEach((p,i)=>{const q=P[(i+1)%P.length];if(twoWay&&P.length===2&&i===1)return;
    const dx=q.x-p.x,dy=q.y-p.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L,off=twoWay?5:0;
    const x1=p.x+ux*20-uy*off,y1=p.y+uy*20+ux*off,x2=q.x-ux*22-uy*off,y2=q.y-uy*22+ux*off;
    s+=`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${ELEM[p.e].c}" stroke-width="2.5" marker-end="url(#ah${p.e})"/>`;
    if(twoWay&&P.length===2)s+=`<line x1="${x2.toFixed(1)}" y1="${(y2+off*2).toFixed(1)}" x2="${x1.toFixed(1)}" y2="${(y1+off*2).toFixed(1)}" stroke="${ELEM[q.e].c}" stroke-width="2.5" marker-end="url(#ah${q.e})"/>`});
  /* Beschriftung außen am Kreis (UI-Paket A, §99): Namen liegen nicht mehr auf den Pfeilen */
  P.forEach(p=>{const E=ELEM[p.e],q=P.length>2?UIA.lblPos(cx,cy,p.x,p.y,r,22):[p.x,p.y+31,'middle'];s+=`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="17" fill="${E.c}" stroke="#fff" stroke-opacity=".75" stroke-width="2"/><circle cx="${(p.x-5).toFixed(1)}" cy="${(p.y-6).toFixed(1)}" r="5" fill="#fff" fill-opacity=".35"/><text x="${q[0].toFixed(1)}" y="${(q[1]+4).toFixed(1)}" text-anchor="${q[2]}" fill="#f3ecd8" font-size="12" font-weight="900" paint-order="stroke" stroke="#0a0818" stroke-width="3">${E.n}</text>`});
  return`<svg viewBox="0 0 ${w} ${h}" class="wheel">${s}</svg>`}
function openWheel(){
  const defs=`<svg width="0" height="0" style="position:absolute"><defs>${ELS.map(e=>`<marker id="ah${e}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${ELEM[e].c}"/></marker>`).join('')}</defs></svg>`;
  const ring=['glut','hain','erde','sturm','flut','frost'];
  /* Reiter „Elementrad“ im Lexikon (Kodex, §99) */
  cdxWrap('w',`${defs}<p class="sub">Ein Pfeil zeigt, wer wen besiegt: <b>stark</b> gegen das nächste Element (×1,5 Schaden), <b>schwach</b> gegen das davor (×0,75).</p>
    <div class="wblock"><h3>Der große Ring</h3>${wheelSVG(ring,150,118,64,300,236,-Math.PI/2)}</div>
    <div class="wblock two"><div><h3>Licht und Schatten</h3><p class="mut">Gegenseitig stark, keine Schwäche.</p>${wheelSVG(['licht','schatten'],110,46,50,220,96,Math.PI,true)}</div>
    <div><h3>Zeit, Äther, Seuche</h3><p class="mut">Ein eigener Dreier-Kreis.</p>${wheelSVG(['zeit','aether','seuche'],110,96,48,220,196,-Math.PI/2)}</div></div>`)}

/* ───────── Wirbel-Tore & Wochenfest ───────── */
/* Die Anzeige der Wirbel-Tore ist der Bildschirm vVortex (vortexview.js, Patch 4.19); hier bleiben nur die Regeln (vxToday, runVortex) und das Wochenfest. */
const VXT=[
  {k:'ess',n:'Essenz-Wirbel',c:'#7cf3ff',d:'Essenzen zweier Elemente für Evolutionen'},
  {k:'gold',n:'Gold-Wirbel',c:'#ffd34a',d:'Viel Gold für Aufwertungen'},
  {k:'tal',n:'Talisman-Wirbel',c:'#c58cff',d:'Talismane mit Sonderkräften'},
  {k:'gear',n:'Rüstkammer-Wirbel',c:'#ff8f4a',d:'Ausrüstung aus Sets'},
  {k:'gem',n:'Kristall-Wirbel',c:'#4ae0a6',d:'Beschwörungskristalle'},
  {k:'book',n:'Wissens-Wirbel',c:'#9ab0ff',d:'Bücher für Fähigkeiten'}];
const dayNo3=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const wkNo3=()=>Math.floor((dayNo3()+3)/7);
const festEl=()=>ELS[wkNo3()%ELS.length];
const vxToday=()=>{const d=dayNo3();return[0,1,2].map(k=>({...VXT[(d*3+k)%VXT.length],id:k,el:ELS[(d+k*4)%ELS.length],el2:ELS[(d*2+k*5+1)%ELS.length]}))};
/* Element-Ebenen (Wave A, Patch 4.65, §116): jedes Tor liegt auf der Ebene seines Elements und damit im Band einer Familie (bonds.js).
   Tagesfokus: einmal am Tag eine Familie wählen, dann liegen alle drei Tore auf ihren Ebenen (Merker im Tageszähler save.dun 'vxf' = Familie + 1).
   Ebenen-Beute und Fokus: abenteuer.js (ABT.gates, ABT.loot). Ohne Fokus bleiben die Tore wie bisher (vxToday). */
const vxFocus=()=>dayCount('vxf')-1;
const vxGates=()=>ABT.gates(vxToday(),vxFocus());
function vxSetFocus(i){if(dayCount('vxf')>0||!BONDS.FAM[i])return false;dunMark('vxf',(i|0)+1);store();return true}
/* Seelenband-Futter: Helden des Teams in einem aktiven Seelenband ab der Stufe der Seelenpunkte (wie die Kampfbeute) */
function vxFeed(){const P=bondPlan(save.team),from=LOOT.cfg().BATTLE.sp.from,ids=[];for(const b of P.bands)for(const id of b.mem)if(ids.indexOf(id)<0&&save.owned[id]&&effR(HEROES[id])>=from)ids.push(id);return ids}
/* Schwierigkeiten der Wirbel-Tore: modes.js (MODES.VX_DIFF, §98). Leicht/Mittel/Schwer rechnen exakt wie bisher. */
const VXDIFF=MODES.VX_DIFF.map(d=>d.n);
function runVortex(k,diff){const T=MODES.VX_DIFF;diff=MODES.dOk(T,diff);const D=T[diff];if(!MODES.dOpen(D,save.cleared)||(D.ae&&!aeGuard()))return;
  const g=vxGates()[k],fe=festEl(),L=MODES.dL(T,diff,lvBase()),m=D.m*(g.el===fe||g.el2===fe?1.25:1);
  const sd=diffStage(customStage({L,el:g.el,kind:'vortex',boss:true,mixed:true,title:`${g.n} (${VXDIFF[diff]})`,back:'vVortex'}),D.t,'vortex');
  sd.win=R=>{
    if(g.k==='ess'){R.ess[g.el]=(R.ess[g.el]||0)+Math.round(5*m);R.ess[g.el2]=(R.ess[g.el2]||0)+Math.round(4*m)}
    else if(g.k==='gold')R.gold+=Math.round((2600+L*60)*m);
    else if(g.k==='tal'){(R.tals=R.tals||[]).push(makeTal(talR(D.tal)));if(D.tal2&&Math.random()<D.tal2)R.tals.push(makeTal(talR(8)))}
    else if(g.k==='gear'){const n=D.gear;for(let i=0;i<n;i++)R.items.push(makeItem(L*2,rollItemR(L*2,D.gb),0))}
    else if(g.k==='gem')R.gems+=Math.round(6*m);
    else if(g.k==='book')R.book+=Math.max(1,Math.round(m));
    {const B=ABT.loot(g.band,diff,vxFeed());if(B){for(const e in B.ess)R.ess[e]=(R.ess[e]||0)+B.ess[e];for(const b in B.bag)(R.bag=R.bag||{})[b]=(R.bag[b]||0)+B.bag[b];R.star+=B.star;
      if(B.spN){R.sp=R.sp||{};for(const id in B.sp)R.sp[id]=(R.sp[id]||0)+B.sp[id]}R.lines.push(`${UIA.layer(g.el).n} · Band ${g.bn}${B.spN?` · Seelenpunkte für ${B.spN} Bund-Held${B.spN>1?'en':''}`:''}`)}}   /* Ebenen-Beute (§116) */
    R.gold+=300;useDay('vx'+k);bump('dungeon');
    R.lines.push(`${g.n}: Tor ${k+1} · heute noch ${3-dayCount('vx'+k)}/3`);
    R.again=dayCount('vx'+k)<3?()=>runVortex(k,diff):null};
  sd.again=()=>runVortex(k,diff);startBattle(sd)}
function runFestBoss(diff){
  diff=FESTD.clamp(diff);if(!FESTD.open(diff,save.cleared)||(FESTD.isAe(diff)&&!aeGuard()))return;
  const D=FESTD.list[diff],el=festEl(),w=wkNo3(),L=FESTD.L(diff,lvBase()),
    sd=customStage({L,el,kind:'vortex',boss:true,n:3,mixed:false,nm:`Fest-Wächter der ${ELEM[el].n}woche`,bossT:'titan',title:`Festwächter · ${ELEM[el].n}woche (${D.n})`,xp:FESTD.xp(L),back:'vAdv'});
  sd.src='fest';diffStage(sd,D.t,'fest');   /* Beute-Quelle (loot.js): das Wochenfest läuft über kind 'vortex' */
  sd.win=R=>{const f=save.fest&&save.fest.w===w?save.fest:(save.fest={w,done:0});const F=FESTD.first(diff);
    if(!f.done){f.done=1;R.gems+=F.gems;R.star+=F.star;R.ess[el]=(R.ess[el]||0)+F.ess;R.items.push(makeItem(Math.max(80,save.cleared),5,0));(R.tals=R.tals||[]).push(makeTal(Math.max(4,talR(20))));R.lines.push(`Erster Sieg der ${ELEM[el].n}woche!`)}
    else{const A=FESTD.again(diff,L);R.gold+=A.gold;R.ess[el]=(R.ess[el]||0)+A.ess;R.lines.push('Festwächter erneut besiegt')}
    /* Extrem/Ultra: einmaliger Wochen-Bonus je Stufe */
    const B=FESTD.bonus(diff);if(B){const x=f.x||(f.x={});if(!x[diff]){x[diff]=1;R.gems+=B.gems;R.star+=B.star;R.ess[el]=(R.ess[el]||0)+B.ess;R.items.push(makeItem(Math.max(80,save.cleared),B.itemR,0));R.lines.push(`${D.n}-Wochenbonus: ◆ +${B.gems} Juwelen · ✦ +${B.star} Sternenstaub`)}}
    bump('dungeon');R.next=()=>{if(typeof openFest==='function')openFest()};if(view==='vAdv')renderAdv()};
  startBattle(sd)}
/* Das Wochenfest steht im Kachelmenü „Abenteuer“ (menuview.js: openFest); hier bleibt nur das Elementrad. */
document.getElementById('advList').addEventListener('click',e=>{if(e.target.closest('[data-wheel]')){SFX.tap();openWheel()}});
initSearch();
