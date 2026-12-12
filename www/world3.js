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
/* Aktiver Set-Bonus eines Helden: beide Ausrüstungsteile aus demselben Set.
   Mit Talisman ×1,5 („Resonanz“). */
function setBonus(id){
  const o=save.owned[id],z={atk:0,hp:0,def:0,crit:0,gauge:0,on:false,s:-1,res:false};
  if(!o||!o.eq)return z;const its=o.eq.map(getItem).filter(Boolean);
  if(its.length<2||setOf(its[0])!==setOf(its[1]))return z;
  const S=SETS[setOf(its[0])],res=!!getTal(o.tal),m=res?1.5:1;
  for(const k in S.b)z[k]=S.b[k]*m;z.on=true;z.s=setOf(its[0]);z.res=res;return z}
function setPill(h){
  const o=save.owned[h.id];if(!o)return'';const sb=setBonus(h.id);
  if(sb.on){const S=SETS[sb.s];return`<div class="pill setp" style="--ec:${S.c}"><i>✦</i><span><b>Set: ${S.n}</b><small>${S.d.replace(/\d+(,\d+)?/g,m=>String(Math.round(parseFloat(m.replace(',','.'))*(sb.res?1.5:1)*10)/10).replace('.',','))}${sb.res?' · Resonanz':''}</small></span></div>`}
  const its=(o.eq||[]).map(getItem).filter(Boolean);
  if(its.length===2)return`<div class="pill setp" style="--ec:#3a3f6a"><i>✦</i><span><b>Kein Set</b><small>${SETS[setOf(its[0])].n} + ${SETS[setOf(its[1])].n}</small></span></div>`;
  return''}
function setLine(it){return it?`Set: ${SETS[setOf(it)].n}`:''}

/* ───────── Sammlungs-Suche ───────── */
const HQ3={q:'',r:'0',w:'0',c:'alle'};
function heroQ(h){
  if(HQ3.q){const t=(h.name+' '+(h.epi||'')).toLowerCase();if(!t.includes(HQ3.q))return false}
  const er=effR(h);if(HQ3.r==='6'?er<6:HQ3.r!=='0'&&er!==+HQ3.r)return false;
  if(HQ3.w!=='0'&&h.w!==HQ3.w)return false;
  if(HQ3.c!=='alle'&&!SND.matches(h,HQ3.c))return false;return true}
function initSearch(){
  const chips=document.getElementById('chips');if(!chips||document.getElementById('hq'))return;
  const d=document.createElement('div');d.className='hsearch';
  d.innerHTML=`<input id="hq" type="search" placeholder="Held suchen …" aria-label="Held suchen" autocomplete="off">
    <select id="hqR" aria-label="Seltenheit"><option value="0">Alle ★</option><option value="1">1 ★</option><option value="2">2 ★</option><option value="3">3 ★</option><option value="4">4 ★</option><option value="5">5 ★</option><option value="6">6 ★ und mehr</option></select>
    <select id="hqW" aria-label="Waffe"><option value="0">Alle Waffen</option>${Object.keys(WK).map(k=>`<option value="${k}">${WK[k].n}</option>`).join('')}</select>
    <select id="hqC" aria-label="Kategorie"><option value="alle">Alle Kategorien</option><option value="standard">Standard</option><option value="sonder">Sonder (alle)</option>${SND.ARCHK.map(k=>`<option value="${k}">Sonder: ${SND.ARCH[k].n}</option>`).join('')}</select>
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
  P.forEach(p=>{const E=ELEM[p.e];s+=`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="17" fill="${E.c}" stroke="#fff" stroke-opacity=".7" stroke-width="2"/><text x="${p.x.toFixed(1)}" y="${(p.y+31).toFixed(1)}" text-anchor="middle" fill="#e9eef8" font-size="11" font-weight="800">${E.n}</text>`});
  return`<svg viewBox="0 0 ${w} ${h}" class="wheel">${s}</svg>`}
function openWheel(){
  const defs=`<svg width="0" height="0" style="position:absolute"><defs>${ELS.map(e=>`<marker id="ah${e}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${ELEM[e].c}"/></marker>`).join('')}</defs></svg>`;
  const ring=['glut','hain','erde','sturm','flut','frost'];
  modal(`${defs}<h2>Elementrad</h2><p class="sub">Ein Pfeil zeigt, wer wen besiegt: <b>stark</b> gegen das nächste Element (×1,5 Schaden), <b>schwach</b> gegen das davor (×0,75).</p>
    <div class="wblock"><h3>Der große Ring</h3>${wheelSVG(ring,150,92,66,300,190,-Math.PI/2)}</div>
    <div class="wblock two"><div><h3>Licht und Schatten</h3><p class="mut">Gegenseitig stark, keine Schwäche.</p>${wheelSVG(['licht','schatten'],110,52,50,220,120,Math.PI,true)}</div>
    <div><h3>Zeit, Äther, Seuche</h3><p class="mut">Ein eigener Dreier-Kreis.</p>${wheelSVG(['zeit','aether','seuche'],110,60,46,220,130,-Math.PI/2)}</div></div>
    <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`)}

/* ───────── Wirbel-Tore & Wochenfest ───────── */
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
const VXDIFF=['Leicht','Mittel','Schwer'];
function runVortex(k,diff){
  const g=vxToday()[k],fe=festEl(),L=[.5,.8,1.05][diff]*lvBase()+[2,6,12][diff],m=[1,1.7,2.6][diff]*(g.el===fe||g.el2===fe?1.25:1);
  const sd=customStage({L,el:g.el,kind:'vortex',boss:true,mixed:true,title:`${g.n} (${VXDIFF[diff]})`});
  sd.win=R=>{
    if(g.k==='ess'){R.ess[g.el]=(R.ess[g.el]||0)+Math.round(5*m);R.ess[g.el2]=(R.ess[g.el2]||0)+Math.round(4*m)}
    else if(g.k==='gold')R.gold+=Math.round((2600+L*60)*m);
    else if(g.k==='tal'){(R.tals=R.tals||[]).push(makeTal(talR(diff*12)));if(diff===2&&Math.random()<.5)R.tals.push(makeTal(talR(8)))}
    else if(g.k==='gear'){const n=1+diff;for(let i=0;i<n;i++)R.items.push(makeItem(L*2,rollItemR(L*2,diff*4),0))}
    else if(g.k==='gem')R.gems+=Math.round(6*m);
    else if(g.k==='book')R.book+=Math.max(1,Math.round(m));
    R.gold+=300;useDay('vx'+k);bump('dungeon');
    R.lines.push(`${g.n}: Tor ${k+1} · heute noch ${3-dayCount('vx'+k)}/3`);
    R.again=dayCount('vx'+k)<3?()=>runVortex(k,diff):null};
  sd.again=()=>runVortex(k,diff);startBattle(sd)}
function runFestBoss(diff){
  diff=diff|0;const el=festEl(),w=wkNo3(),L=[.5,.8,1.05][diff]*lvBase()+[2,6,12][diff],
    sd=customStage({L,el,kind:'vortex',boss:true,n:3,mixed:false,nm:`Fest-Wächter der ${ELEM[el].n}woche`,bossT:'titan',title:`Festwächter · ${ELEM[el].n}woche (${VXDIFF[diff]})`,xp:Math.round(L*40)});
  sd.win=R=>{const f=save.fest&&save.fest.w===w?save.fest:(save.fest={w,done:0});
    if(!f.done){f.done=1;R.gems+=30+diff*10;R.star+=60;R.ess[el]=(R.ess[el]||0)+20;R.items.push(makeItem(Math.max(80,save.cleared),5,0));(R.tals=R.tals||[]).push(makeTal(Math.max(4,talR(20))));R.lines.push(`Erster Sieg der ${ELEM[el].n}woche!`)}
    else{R.gold+=Math.round(1500+L*40)*(1+diff*.5);R.ess[el]=(R.ess[el]||0)+6;R.lines.push('Festwächter erneut besiegt')}
    bump('dungeon');if(view==='vAdv')renderAdv()};
  startBattle(sd)}
const _renderAdv3=renderAdv;
renderAdv=function(){
  _renderAdv3();const l=document.getElementById('advList');if(!l)return;
  const fe=festEl(),E=ELEM[fe],w=wkNo3(),done=save.fest&&save.fest.w===w&&save.fest.done,days=7-((dayNo3()+3)%7);
  const card=(id,col,title,sub,body)=>`<div class="acard" id="${id}" style="--ac:${col}"><div class="ah"><b>${title}</b><small>${sub}</small></div><div class="ab">${body}</div></div>`;
  const vx=vxToday();
  const html=card('aFest',E.c,`Wochenfest: ${E.n}woche`,`Noch ${days} Tag${days>1?'e':''} · Belohnungen der Tore mit ${E.n} ×1,25`,
      `${VXDIFF.map((n,i)=>`<button class="btn sm${i?' alt':''}" data-fest="${i}" type="button">${n}</button>`).join('')}<small class="mut">${done?'Wochenbelohnung geholt, Wiederholung gibt Gold und Essenz':'Erster Sieg: Gold-Ausrüstung, Talisman, Kristalle · Leicht passt zur Stärke deiner Stufe'}</small>`)+
    card('aVx','#b07cff','Wirbel-Tore',`Heute drei Tore, wechseln täglich · jedes Tor 3× am Tag`,
      vx.map(g=>`<div class="vxrow" style="--ec:${g.c}"><span><b>${g.n}</b><small>${g.d} · <i class="edot" style="--ec:${ELEM[g.el].c}"></i>${ELEM[g.el].n}${g.el===fe||g.el2===fe?' · Festbonus':''}</small></span>${VXDIFF.map((n,i)=>`<button class="btn sm${i?' alt':''}" data-vx="${g.id}" data-vd="${i}" type="button" ${dayCount('vx'+g.id)>=3?'disabled':''}>${n}</button>`).join('')}</div>`).join(''));
  const anchor=l.querySelector('#aDaily');if(anchor)anchor.insertAdjacentHTML('beforebegin',html);else l.insertAdjacentHTML('afterbegin',html);
  const dex=l.querySelector('#aDex .ab');if(dex&&!dex.querySelector('[data-wheel]'))dex.insertAdjacentHTML('beforeend','<button class="btn sm alt" data-wheel="1" type="button">Elementrad</button>')};
document.getElementById('advList').addEventListener('click',e=>{
  const v=e.target.closest('[data-vx]');if(v&&!v.disabled){SFX.tap();return runVortex(+v.dataset.vx,+v.dataset.vd)}
  {const f=e.target.closest('[data-fest]');if(f){SFX.tap();return runFestBoss(+f.dataset.fest)}}
  if(e.target.closest('[data-wheel]')){SFX.tap();openWheel()}});
initSearch();
