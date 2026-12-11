/* Aetherklingen – Spiellogik */
{
const $=id=>document.getElementById(id);
const app=$('app');
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

/* Spielstand */
const SKEY='aetherklingen-v2';
function starters(){const want={glut:'aoe',flut:'heal',hain:'guard',sturm:'multi',licht:'single'};
  return Object.entries(want).map(([el,t])=>(HEROES.find(h=>h.el===el&&h.r===3&&h.art.t===t)||HEROES.find(h=>h.el===el&&h.r===3)).id)}
function fresh(){const st=starters(),owned={};st.forEach((id,i)=>owned[id]={lv:1,xp:0,aw:0,at:i});return{gems:30,owned,team:st.slice(),cleared:0,n:5,items:[],iu:0,dust:0,pity:0,seen:{}}}
let save;try{save=JSON.parse(localStorage.getItem(SKEY))}catch(e){}
if(!save||!save.owned||!save.team)save=fresh();
save.items=save.items||[];save.iu=save.iu||0;save.dust=save.dust||0;save.pity=save.pity||0;save.seen=save.seen||{};
const store=()=>{try{localStorage.setItem(SKEY,JSON.stringify(save))}catch(e){}};
const need=(h,lv)=>Math.round(25*lv*(1+.15*(h.r-1)));
const getItem=u=>u==null?null:save.items.find(x=>x.u===u)||null;
function itemOwner(u){for(const id in save.owned){const e=save.owned[id].eq;if(e&&(e[0]===u||e[1]===u))return +id}return null}
function eqBonus(id){const o=save.owned[id],b={atk:0,hp:0,def:0,crit:0,gauge:0};if(!o||!o.eq)return b;
  for(const u of o.eq){const it=getItem(u);if(!it)continue;if(it.t==='duo'){b.atk+=it.v;b.hp+=it.v}else b[it.t]+=it.v}return b}
function stats(h){const o=save.owned[h.id]||{lv:1,aw:0},k=1+.06*(o.lv-1),a=1+.1*o.aw,e=eqBonus(h.id);
  const hp=Math.round(h.hp*k*a*(1+e.hp/100)),atk=Math.round(h.atk*k*a*(1+e.atk/100)),def=Math.round(h.def*k*a*(1+e.def/100));
  return{lv:o.lv,aw:o.aw,xp:o.xp||0,hp,atk,def,crit:h.crit+e.crit/100,gm:1+e.gauge/100,
    bhp:hp-Math.round(h.hp*k),batk:atk-Math.round(h.atk*k),bdef:def-Math.round(h.def*k)}}
const power=h=>{const s=stats(h);return Math.round(s.atk+s.def+s.hp/6)};
function updGems(){$('gemN').textContent=save.gems}

/* Ton */
let ac=null;
function tone(f,d,type,v,f2,delay){if(!Music.cfg.sfx)return;try{ac=Music.ctx();
  const t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v||.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g).connect(Music.sfx());o.start(t);o.stop(t+d+.02)}catch(e){}}
const SFX={hit:()=>tone(180,.12,'square',.05,70),crit:()=>{tone(520,.1,'square',.05,200);tone(260,.2,'sawtooth',.04,60,.05)},
  art:()=>{tone(300,.5,'sawtooth',.04,1200);tone(600,.4,'triangle',.04,1800,.1)},heal:()=>[523,659,784].forEach((f,i)=>tone(f,.25,'sine',.05,0,i*.08)),
  hurt:()=>tone(120,.18,'sawtooth',.05,60),win:()=>[523,659,784,1046].forEach((f,i)=>tone(f,.3,'triangle',.06,0,i*.12)),
  lose:()=>[392,330,262].forEach((f,i)=>tone(f,.4,'triangle',.05,0,i*.18)),tap:()=>tone(700,.05,'sine',.03),
  reveal:r=>tone(300+r*120,.25,r>=4?'sawtooth':'triangle',.04,600+r*200)};
$('mute').addEventListener('click',()=>{const c=Music.cfg;
  modal(`<h2>Klang</h2><p class="sub">Eigene Musik für Karte, Kampf, Bosse, Story und Beschwörung.</p><div class="opts">
    <label class="opt"><span>Musik</span><input type="checkbox" id="oM" ${c.music?'checked':''}></label>
    <label class="opt"><span>Lautstärke Musik</span><input type="range" id="oMV" min="0" max="1" step="0.05" value="${c.mv}"></label>
    <label class="opt"><span>Soundeffekte</span><input type="checkbox" id="oS" ${c.sfx?'checked':''}></label>
    <label class="opt"><span>Lautstärke Effekte</span><input type="range" id="oSV" min="0" max="1" step="0.05" value="${c.sv}"></label></div>
    <div class="acts"><button class="btn" data-a="x" type="button">Fertig</button></div>`);
  $('oM').addEventListener('change',e=>{Music.set('music',e.target.checked);if(e.target.checked)bgm()});$('oS').addEventListener('change',e=>Music.set('sfx',e.target.checked));
  $('oMV').addEventListener('input',e=>Music.set('mv',+e.target.value));$('oSV').addEventListener('input',e=>{Music.set('sv',+e.target.value);SFX.tap()})});
function bgm(){if(story)return;Music.want(view==='vBattle'?(sd&&sd.boss?'boss':'battle'):view==='vSummon'?'mystic':'theme')}

/* Dialog */
let mAct={};
function modal(html,acts){$('sheet').innerHTML=html;mAct=acts||{};$('modal').hidden=false;$('sheet').querySelector('button')?.focus({preventScroll:true})}
const closeModal=()=>{$('modal').hidden=true};
$('sheet').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const f=mAct[b.dataset.a];if(f)f(b);else closeModal()});

/* Ansichten */
let view='vMap';
function show(v){view=v;for(const s of document.querySelectorAll('.view'))s.hidden=s.id!==v;
  document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));app.classList.toggle('inbattle',v==='vBattle');
  if(v==='vMap')renderMap();if(v==='vTeam')renderTeam();if(v==='vSummon')renderSummon();if(v==='vGear')renderGear();bgm()}
$('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)show(b.dataset.v)});

/* Karte */
let mapReg=Math.min(REGIONS.length-1,Math.floor(save.cleared/PER));
function renderMap(){
  const [nm,el]=REGIONS[mapReg],first=mapReg*PER+1,T=THEME[el];
  const done=Math.max(0,Math.min(PER,save.cleared-first+1));
  $('rName').textContent=nm;$('shards').textContent=`Splitter ${Math.floor(save.cleared/PER)}/25 · Wächter: ${REGIONS[mapReg][2]}`;$('rInfo').textContent=`${ELEM[el].n} · Stufe ${first}–${first+PER-1} · ${done}/${PER} geschafft`;
  $('rPrev').disabled=mapReg===0;$('rNext').disabled=mapReg===REGIONS.length-1;
  const step=80,H=PER*step+50,xs=i=>50+30*Math.sin(i*.95);
  const path=$('path');path.style.height=H+'px';path.style.setProperty('--pg',`linear-gradient(${T[1]},${T[0]} 60%,#05060c)`);
  const pts=Array.from({length:PER},(_,i)=>`${xs(i)},${i*step+50}`).join(' ');
  path.innerHTML=`<svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#e8c46a88" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`+
    Array.from({length:PER},(_,i)=>{const L=first+i,st=L<=save.cleared?'done':L===save.cleared+1?'cur':'',lock=L>save.cleared+1;
      return`<button class="node ${st} ${L%10===0?'boss':L%10===5?'elite':''}" type="button" data-l="${L}" ${lock?'disabled':''} style="left:${xs(i)}%;top:${i*step+50}px" aria-label="Stufe ${L}">${L}</button>`}).join('');
  const cur=path.querySelector('.node.cur');if(cur)requestAnimationFrame(()=>cur.scrollIntoView({block:'center'}));
}
$('rPrev').addEventListener('click',()=>{if(mapReg>0){mapReg--;renderMap();$('vMap').scrollTop=0}});
$('rNext').addEventListener('click',()=>{if(mapReg<REGIONS.length-1){mapReg++;renderMap();$('vMap').scrollTop=0}});
$('path').addEventListener('click',e=>{const b=e.target.closest('.node');if(!b||b.disabled)return;stageInfo(+b.dataset.l)});
function stageInfo(L){const sd=stageData(L),first=L>save.cleared;
  modal(`<h2>Stufe ${L}</h2><p class="sub">${esc(sd.name)}${sd.boss?' · Bosskampf':sd.elite?' · Elitegegner':''} · Gegnerstärke ×${sd.g.toFixed(1)}</p>
    <div class="waves">${sd.waves.map((w,i)=>`<div><b>Welle ${i+1}</b>${w.map(f=>`<span style="display:flex;align-items:center;gap:5px"><i class="edot" style="--ec:${ELEM[f.el].c}"></i>${esc(ELEM[f.el].n+FOES[f.t].n)}${f.boss?' ★':''}</span>`).join('')}</div>`).join('')}</div>
    <p class="sub">${first?`Erstsieg: <b style="color:#fff">${sd.gems}</b> Juwelen · `:''}${sd.xp} EP pro Held</p>
    <div class="acts"><button class="btn" data-a="go" type="button">Kämpfen</button><button class="btn alt" data-a="x" type="button">Zurück</button></div>`,
    {go:()=>{closeModal();startStage(L)}})}

/* Team und Sammlung */
let filt='alle',sortBy='r';
const tileHTML=(h,extra)=>{const o=save.owned[h.id],ti=save.team.indexOf(h.id);
  return`<button class="tile" type="button" data-h="${h.id}" style="--rc:${RAR[h.r].c}"><img src="${portraitURL(h)}" alt=""><span class="lv">Lv ${o.lv}</span>
    ${ti===0?'<span class="tm ld">Anf.</span>':ti>0?'<span class="tm">Team</span>':''}<span class="st">${stars(h.r)}</span><span class="tn">${esc(h.name)}</span>${extra||''}</button>`};
function renderTeam(){
  $('slots').innerHTML=Array.from({length:5},(_,i)=>{const id=save.team[i];return id==null?'<div class="tile empty" aria-label="Freier Platz">+</div>':tileHTML(HEROES[id])}).join('');
  $('pow').textContent='Stärke '+save.team.reduce((s,id)=>s+power(HEROES[id]),0);
  const ids=Object.keys(save.owned).map(Number);$('colN').textContent=`${ids.length}/${HEROES.length}`;
  $('chips').innerHTML=['alle',...ELS].map(e=>`<button type="button" data-f="${e}" class="${filt===e?'on':''}">${e==='alle'?'Alle':`<i class="edot" style="--ec:${ELEM[e].c}"></i>${ELEM[e].n}`}</button>`).join('');
  let list=ids.map(id=>HEROES[id]).filter(h=>filt==='alle'||h.el===filt);
  const so={r:(a,b)=>b.r-a.r||save.owned[b.id].lv-save.owned[a.id].lv,lv:(a,b)=>save.owned[b.id].lv-save.owned[a.id].lv||b.r-a.r,
    el:(a,b)=>ELS.indexOf(a.el)-ELS.indexOf(b.el)||b.r-a.r,new:(a,b)=>(save.owned[b.id].at||0)-(save.owned[a.id].at||0)}[sortBy];
  list.sort(so);$('grid').innerHTML=list.map(h=>tileHTML(h)).join('')||'<p class="mut">Keine Helden mit diesem Element.</p>';
}
$('chips').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){filt=b.dataset.f;renderTeam()}});
$('sort').addEventListener('change',e=>{sortBy=e.target.value;renderTeam()});
for(const id of['slots','grid'])$(id).addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(b)openDetail(HEROES[+b.dataset.h])});

/* Heldendetail */
let det=null,detPick=false,reModal=false;
function openDetail(h){det=h;detPick=false;reModal=!$('modal').hidden;$('modal').hidden=true;$('detail').hidden=false;renderDetail();$('dBack').focus({preventScroll:true})}
function renderDetail(){
  const h=det,s=stats(h),E=ELEM[h.el],max=RAR[h.r].max,ti=save.team.indexOf(h.id),nx=s.lv>=max?null:need(h,s.lv);
  $('dNo').textContent='Held Nr. '+String(h.id+1).padStart(3,'0');$('dStars').textContent=stars(h.r);
  $('dEl').style.setProperty('--ec',E.c);$('dName').textContent=h.epi?`${h.epi} ${h.name}`:h.name;
  const pl=(k,v,b,cls)=>`<div class="pl"><span class="k">${k}</span><span class="v ${cls||''}">${v}</span>${b?`<span class="b">+${b}</span>`:''}</div>`;
  $('dSide').innerHTML=pl('TYP',ROLEN[h.role],0,'gold')+pl('Lv.',`${s.lv}/${max}`)+pl('Nächstes',nx?`${nx-s.xp} EP`:'– – –')+
    `<div class="xpbar"><i style="width:${nx?Math.round(s.xp/nx*100):100}%"></i></div>`+
    pl('HP',s.hp,s.bhp)+pl('ANG',s.atk,s.batk)+pl('VER',s.def,s.bdef)+pl('KRIT',Math.round(s.crit*100)+' %')+
    `<div class="sk" style="--ec:${E.c}"><i>${WK[h.w].n[0]}</i>${WK[h.w].n}</div>`+
    [0,1].map(i=>{const it=getItem((save.owned[h.id].eq||[])[i]);return`<button class="sk eqs" type="button" data-eq="${i}" style="--ec:${it?RAR[it.r].c:'#3a3f6a'}">${it?`<img src="${itemURL(it)}" alt=""><span>${esc(it.n)}<small>${itemDesc(it)}</small></span>`:'<i>+</i>Ausrüstung anlegen'}</button>`}).join('')+
    `<div class="sk" style="--ec:#c58cff"><i>${s.aw}</i>Erwachen ${'◆'.repeat(s.aw)}${'◇'.repeat(5-s.aw)}</div>`;
  let act=`<span class="tag">Stärke<b>${power(h)}</b></span>`;
  if(detPick){act+=`<div class="slotpick">${save.team.map((id,i)=>`<button type="button" data-slot="${i}" aria-label="Platz ${i+1} ersetzen"><img src="${portraitURL(HEROES[id])}" alt="">Platz ${i+1}</button>`).join('')}
    ${save.team.length<5?'<button type="button" data-slot="add" style="height:72px;font-size:22px">+</button>':''}</div><button class="go" type="button" data-d="cancel">Abbrechen</button>`}
  else if(ti<0)act+=`<button class="go" type="button" data-d="pick">Ins Team</button>`;
  else{act+=ti>0?`<button class="go" type="button" data-d="lead">Zum Anführer</button>`:`<span class="tag">Anführer</span>`;
    if(save.team.length>1)act+=`<button class="go" type="button" data-d="rm">Aus dem Team</button>`}
  $('dAct').innerHTML=act;
  $('dBands').innerHTML=`<div class="band"><div class="bh"><span class="bl lead">Anführer</span><span class="bn">${h.lead?esc(h.lead.n):'–'}</span></div><div class="bd">${leadDesc(h)}</div></div>
    <div class="band"><div class="bh"><span class="bl art2">Kunst</span><span class="bn">${esc(h.art.n)}</span><span class="bv">Stufe ${h.r*2}</span></div><div class="bd">${artDesc(h)}</div></div>`;
  requestAnimationFrame(()=>$('detail').style.setProperty('--bh',$('dBands').offsetHeight+12+'px'));
}
$('dBack').addEventListener('click',()=>{$('detail').hidden=true;det=null;if(reModal){$('modal').hidden=false;reModal=false}if(view==='vTeam')renderTeam()});
$('dSide').addEventListener('click',e=>{const b=e.target.closest('[data-eq]');if(b&&det)equipPick(det,+b.dataset.eq)});
const itemRow=it=>{const ow=itemOwner(it.u);return`<button class="irow" type="button" data-a="eq" data-u="${it.u}" style="--rc:${RAR[it.r].c}"><img src="${itemURL(it)}" alt="">
  <span><b>${esc(it.n)}</b><small>${itemDesc(it)} · Stufe ${it.L}</small></span>${ow!=null?`<em>bei ${esc(HEROES[ow].name)}</em>`:''}</button>`};
function equipPick(h,slot){const o=save.owned[h.id];o.eq=o.eq||[null,null];const cur=getItem(o.eq[slot]);
  const list=save.items.filter(it=>it.u!==o.eq[0]&&it.u!==o.eq[1]).sort((a,b)=>(itemOwner(a.u)!=null)-(itemOwner(b.u)!=null)||b.r-a.r||b.v-a.v);
  modal(`<h2>Ausrüstung</h2><p class="sub">Platz ${slot+1} von ${esc(h.name)}${cur?` · trägt: ${esc(cur.n)}`:''}</p>
    ${cur?'<div class="acts" style="margin:0 0 10px"><button class="btn alt" data-a="off" type="button">Ablegen</button></div>':''}
    <div class="ilist">${list.map(itemRow).join('')||'<p class="sub">Noch keine freie Ausrüstung. Gegner lassen sie fallen, und Brom schmiedet sie in der Schmiede.</p>'}</div>
    <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {off:()=>{o.eq[slot]=null;store();closeModal();renderDetail()},
     eq:b=>{const u=+b.dataset.u,ow=itemOwner(u);if(ow!=null){const e=save.owned[ow].eq;e[e.indexOf(u)]=null}o.eq[slot]=u;store();SFX.tap();closeModal();renderDetail()}})}
$('dAct').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!det)return;const id=det.id;
  if(b.dataset.d==='pick'){if(save.team.length<5){save.team.push(id)}else detPick=true}
  else if(b.dataset.d==='cancel')detPick=false;
  else if(b.dataset.d==='lead'){save.team=[id,...save.team.filter(x=>x!==id)]}
  else if(b.dataset.d==='rm'){save.team=save.team.filter(x=>x!==id)}
  else if(b.dataset.slot!=null){if(b.dataset.slot==='add')save.team.push(id);else save.team[+b.dataset.slot]=id;detPick=false}
  store();SFX.tap();renderDetail()});

/* Beschwörung */
const BYR=[null,1,2,3,4,5].map(r=>r&&HEROES.filter(h=>h.r===r));
function rollR(min){const x=Math.random()*100;let r=x<2?5:x<10?4:x<32?3:x<62?2:1;if(r<(min||1)){const y=Math.random()*32;r=y<2?5:y<10?4:3}return r}
function renderSummon(){$('rates').innerHTML=[5,4,3,2,1].map(r=>`<tr><td style="color:${RAR[r].c}">${stars(r)}</td><td>${RAR[r].rate} %</td><td>${RAR[r].max}</td></tr>`).join('');
  $('s1').disabled=save.gems<5;$('s10').disabled=save.gems<45;$('pity').textContent=`Garantie: Spätestens nach ${60-save.pity} weiteren Beschwörungen erhältst du sicher einen 5★-Helden.`}
let altarFlash=0;
function summon(n){const cost=n===10?45:5;if(save.gems<cost)return;save.gems-=cost;updGems();
  const res=[];for(let i=0;i<n;i++){let r=rollR(n===10&&i===n-1&&!res.some(x=>x.h.r>=3)?3:1);save.pity++;if(save.pity>=60)r=5;if(r===5)save.pity=0;const h=BYR[r][Math.floor(Math.random()*BYR[r].length)];
    let lab;const o=save.owned[h.id];
    if(!o){save.owned[h.id]={lv:1,xp:0,aw:0,at:++save.n};lab='NEU';if(save.team.length<5)save.team.push(h.id)}
    else if(o.aw<5){o.aw++;lab='Erwacht +1'}else{o.xp+=need(h,o.lv);lab='+EP';while(o.lv<RAR[h.r].max&&o.xp>=need(h,o.lv)){o.xp-=need(h,o.lv);o.lv++}}
    res.push({h,lab})}
  store();altarFlash=1;tone(200,.7,'sawtooth',.04,900);
  $('s1').disabled=$('s10').disabled=true;
  setTimeout(()=>{const best=Math.max(...res.map(x=>x.h.r));
    modal(`<h2>${best>=5?'Legendär!':best>=4?'Großartig!':'Beschwörung'}</h2><p class="sub">Tippe einen Helden an, um ihn dir anzusehen.</p>
      <div class="pulls ${n===1?'one':''}">${res.map((x,i)=>`<button class="pull r${x.h.r}" type="button" data-a="see" data-h="${x.h.id}" style="--rc:${RAR[x.h.r].c};--d:${(i*.2).toFixed(2)}s;padding:0 0 6px;color:inherit;font:inherit;cursor:pointer">
        <img src="${portraitURL(x.h)}" alt=""><span class="st">${stars(x.h.r)}</span><b>${esc(x.h.name)}</b><em>${x.lab}</em></button>`).join('')}</div>
      <div class="acts"><button class="btn" data-a="x" type="button">Weiter</button></div>`,{see:b=>openDetail(HEROES[+b.dataset.h])});
    res.forEach((x,i)=>setTimeout(()=>SFX.reveal(x.h.r),i*200+300));renderSummon()},800);
}
$('s1').addEventListener('click',()=>summon(1));$('s10').addEventListener('click',()=>summon(10));

/* Kampf */
const cv=$('cv'),ctx=cv.getContext('2d');let FW=360,FH=400,DPR=1;
function fit(c){const r=c.getBoundingClientRect();const d=Math.min(2.5,window.devicePixelRatio||1);const w=Math.round(r.width*d),h=Math.round(r.height*d);
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}return{W:r.width,H:r.height,d}}
let sd=null,wave=0,heroes=[],foes=[],target=null,phase='idle',acting=0,chain=0,shield=0,buffT=0,buffA=0,turn=1,fx=[],parts=[],tw=[],shake=0,time=0;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function tween(o,to,ms){return new Promise(res=>{const fr={};for(const k in to)fr[k]=o[k];tw.push({o,fr,to,ms,t:0,res})})}
const alive=a=>a.filter(x=>!x.dead);
const scale=()=>Math.min(FW/330,FH/390);
const heroPos=h=>({x:FW*(h.i+.5)/5+h.ox,y:FH*.95+h.oy,s:scale()*1.02});
function foePos(f){const n=foes.length;let x=n===1?FW/2:FW*(f.i+1)/(n+1),y=FH*(n===1?.5:(f.i%2?.53:.42));return{x:x+f.ox,y:y+f.oy,s:scale()*(f.boss?1.8:f.elite?1.5:1.25)}}

function makeHeroes(){const ld=HEROES[save.team[0]].lead;
  heroes=save.team.map((id,i)=>{const b=HEROES[id],s=stats(b),u={...b,i,lv:s.lv,mhp:s.hp,atk:s.atk,def:s.def,crit:s.crit,gm:s.gm,gauge:0,acted:false,dead:false,ox:0,oy:0,isHero:true};
    if(ld&&(!ld.el||ld.el===b.el)){const v=ld.v/100;if(ld.t==='atk')u.atk*=1+v;if(ld.t==='hp')u.mhp=Math.round(u.mhp*(1+v));if(ld.t==='def')u.def*=1+v;if(ld.t==='gauge')u.gm*=1+v;if(ld.t==='crit')u.crit+=v}
    u.hp=u.mhp;return u})}
function spawnWave(){const g=sd.g;
  foes=sd.waves[wave].map((d,i)=>{const B=FOES[d.t],m=d.named?4.5:d.boss?3:d.elite?1.7:1;
    return{type:d.t,el:d.el,boss:!!d.boss,named:!!d.named,elite:!!d.elite,i,r:B.r,name:d.named?'★ '+d.nm:(d.boss?'★ ':'')+ELEM[d.el].n+B.n,mhp:Math.round(B.hp*g*m),hp:Math.round(B.hp*g*m),
      atk:B.atk*g*1.2*(d.named?1.4:d.boss?1.3:d.elite?1.15:1),def:B.def*Math.sqrt(g),dead:false,alpha:0,ox:0,oy:-24,flash:0}});
  foes.forEach(f=>tween(f,{alpha:1,oy:0},450));target=foes[0];
}
function buildParty(){
  $('party').innerHTML=heroes.map(h=>`<div class="card" role="button" tabindex="0" id="c-${h.i}" style="--rc:${RAR[h.r].c}" aria-label="${esc(h.name)} angreifen">
    <img src="${portraitURL(h)}" alt=""><span class="lv">Lv ${h.lv}</span><span class="nm">${esc(h.name)}</span>
    <div class="bars"><div class="hp"><i></i></div><div class="gg"><i></i></div></div><button class="art" type="button">KUNST</button></div>`).join('');
  heroes.forEach(h=>{const el=$('c-'+h.i);
    el.addEventListener('click',e=>{if(!e.target.closest('.art'))heroAct(h,false)});
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();heroAct(h,h.gauge>=100)}});
    el.querySelector('.art').addEventListener('click',()=>heroAct(h,true))});
}
function syncCards(){for(const h of heroes){const el=$('c-'+h.i);if(!el)continue;
  el.querySelector('.hp i').style.width=Math.max(0,h.hp/h.mhp*100)+'%';el.querySelector('.hp').classList.toggle('low',h.hp/h.mhp<.3);
  el.querySelector('.gg i').style.width=Math.min(100,h.gauge)+'%';
  el.classList.toggle('ready',h.gauge>=100&&!h.dead);el.classList.toggle('done',h.acted&&!h.dead);el.classList.toggle('ko',h.dead)}
  $('chain').textContent='Kette ×'+chain;$('chain').classList.toggle('on',chain>1);
  $('wave').textContent=sd?`Welle ${wave+1}/${sd.waves.length}`:'';
  $('hint').textContent=phase==='player'?(turn===1&&wave===0&&sd.L<=3?'Tippe deine Helden an, um anzugreifen':''):phase==='enemy'?'Gegner greifen an …':'';
}
function banner(txt,col){const b=$('banner');b.textContent=txt;b.style.setProperty('--bc',col||'#c9921a');b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}
const float=(x,y,txt,col,size)=>fx.push({x,y,txt,col,size:size||22,t:0});
function burst(x,y,col,n,sp){for(let i=0;i<n;i++){const a=Math.random()*6.283,v=sp*(.3+Math.random());parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,l:.6+Math.random()*.5,col,r:1.5+Math.random()*2.5})}}
function strike(att,def,k,elem){
  const m=mult(elem||att.el,def.el),crit=Math.random()<(att.crit||.08),cm=att.isHero?Math.min(2,1+.08*chain):1,bf=att.isHero&&buffT>0?1+buffA:1;
  let d=att.atk*(.9+Math.random()*.2)*m*cm*bf*(crit?1.5:1)*k*100/(100+def.def);if(!att.isHero&&shield>0)d*=.5;
  return{d:Math.max(1,Math.round(d)),m,crit}}
function hitFoe(h,f,k){
  if(!f||f.dead)return null;const r=strike(h,f,k),p=foePos(f),E=ELEM[h.el];
  f.hp-=r.d;f.flash=.12;chain++;
  fx.push({slash:1,x:p.x,y:p.y-30*p.s,col:E.c,t:0,a:Math.random()*3});burst(p.x,p.y-30*p.s,E.c,r.crit?18:10,140);
  float(p.x+(Math.random()-.5)*30,p.y-62*p.s,r.d+(r.crit?'!':''),r.m>1?'#ffe066':r.m<1?'#9aa3c4':'#fff',r.crit?30:24);
  if(r.m>1)float(p.x,p.y-84*p.s,'Schwäche!','#ffb347',15);
  r.crit?(SFX.crit(),shake=8):SFX.hit();
  if(f.hp<=0){f.hp=0;f.dead=true;burst(p.x,p.y-30*p.s,E.l,30,200);tween(f,{alpha:0,oy:-14},420);if(target===f)target=alive(foes)[0]||null}
  return r}
const pickTarget=()=>(target&&!target.dead)?target:alive(foes)[0];
async function heroAct(h,useArt){
  if(phase!=='player'||h.dead||h.acted)return;if(useArt&&h.gauge<100)useArt=false;
  h.acted=true;acting++;syncCards();const hp0=heroPos(h);
  if(useArt){h.gauge=0;SFX.art();banner(h.art.n,ELEM[h.el].c);await tween(h,{oy:-18},180);await wait(380);await doArt(h);await tween(h,{oy:0},200)}
  else{const f=pickTarget();if(f){const fp=foePos(f);await tween(h,{ox:(fp.x-hp0.x)*.55,oy:(fp.y-hp0.y)*.55},170);
    const r=hitFoe(h,pickTarget(),1);if(r)h.gauge=Math.min(100,h.gauge+(22+(r.m>1?10:0)+(r.crit?6:0))*h.gm);await tween(h,{ox:0,oy:0},220)}}
  acting--;syncCards();after()}
async function doArt(h){const a=h.art,p=a.p,T=pickTarget();
  if(a.t==='aoe'){for(const f of alive(foes)){hitFoe(h,f,1.3*p);await wait(100)}}
  else if(a.t==='single'){hitFoe(h,T,2.6*p);shake=12}
  else if(a.t==='multi'){for(let i=0;i<3+Math.floor(h.r/2);i++){const al=alive(foes);if(!al.length)break;hitFoe(h,al[Math.random()*al.length|0],.7*p);shake=4;await wait(120)}}
  else if(a.t==='heal'){SFX.heal();for(const x of heroes){if(x.dead){if(h.r<4)continue;x.dead=false;x.hp=Math.round(x.mhp*.2);x.acted=true}
      else x.hp=Math.min(x.mhp,x.hp+Math.round(x.mhp*(.2+.05*h.r)));const q=heroPos(x);burst(q.x,q.y-30*q.s,'#8fffc0',12,90);float(q.x,q.y-64*q.s,'+','#8fffc0',26)}}
  else if(a.t==='guard'){shield=2;for(const x of alive(heroes)){const q=heroPos(x);burst(q.x,q.y-25*q.s,'#a6ff8a',8,70)}hitFoe(h,T,p)}
  else{buffT=2;buffA=Math.max(buffA,.25+.05*h.r);for(const x of alive(heroes)){const q=heroPos(x);float(q.x,q.y-64*q.s,'ANG↑','#ffb347',15)}hitFoe(h,T,.8*p)}
  syncCards()}
async function after(){
  if(acting>0||phase!=='player')return;
  if(!alive(foes).length){phase='busy';await wait(500);
    if(wave<sd.waves.length-1){wave++;turn=1;chain=0;heroes.forEach(h=>h.acted=false);banner(sd.boss&&wave===sd.waves.length-1?'Bosswelle!':'Welle '+(wave+1),'#b0322a');
      await wait(500);spawnWave();phase='player';syncCards()}else victory();return}
  if(alive(heroes).every(h=>h.acted))enemyTurn()}
async function enemyTurn(){
  phase='enemy';syncCards();await wait(350);
  for(const f of alive(foes)){
    if(!alive(heroes).length)break;const roll=Math.random(),fp=foePos(f);
    if(f.boss&&roll<.3){banner('Verheerung','#6a1020');await tween(f,{oy:-20},250);await wait(250);
      for(const h of alive(heroes)){const r=strike(f,h,.7);dmgHero(h,r,f)}shake=12;await tween(f,{oy:0},250)}
    else{const tg=alive(heroes),h=tg[Math.random()*tg.length|0],hp=heroPos(h),strong=roll<.18;
      await tween(f,{ox:(hp.x-fp.x)*.35,oy:(hp.y-fp.y)*.35},200);if(strong)float(fp.x,fp.y-90*fp.s,'Wutschlag!','#ff6b6b',16);
      dmgHero(h,strike(f,h,strong?1.7:1),f);await tween(f,{ox:0,oy:0},220)}
    syncCards();await wait(120)}
  if(!alive(heroes).length)return defeat();
  if(shield>0)shield--;if(buffT>0&&--buffT===0)buffA=0;turn++;chain=0;heroes.forEach(h=>h.acted=false);phase='player';syncCards()}
function dmgHero(h,r,f){const hp=heroPos(h);h.hp-=r.d;h.gauge=Math.min(100,h.gauge+10*h.gm);SFX.hurt();shake=Math.max(shake,r.crit?9:5);
  burst(hp.x,hp.y-30*hp.s,ELEM[f.el].c,10,120);float(hp.x,hp.y-66*hp.s,r.d+(r.crit?'!':''),'#ff6b6b',22);
  if(h.hp<=0){h.hp=0;h.dead=true;float(hp.x,hp.y-86*hp.s,'K.O.','#fff',18)}}

async function startStage(L){
  const ri=Math.floor((L-1)/PER),k='r'+ri;
  if(L%PER===1&&!save.seen[k+'.in'])await playStory(k+'.in',ri);
  if(L%PER===0&&!save.seen[k+'.boss'])await playStory(k+'.boss',ri);
  sd=stageData(L);wave=0;turn=1;chain=0;shield=0;buffT=0;buffA=0;acting=0;fx=[];parts=[];tw=[];
  story=null;makeHeroes();show('vBattle');buildParty();spawnWave();$('stName').textContent=`${L} · ${sd.name}`;
  phase='player';banner(sd.named?REGIONS[ri][2]+'!':sd.boss?'Bosskampf!':'Stufe '+L,ELEM[sd.el].d);syncCards()}
async function victory(){
  phase='end';Music.want('victory');const first=sd.L>save.cleared,drop=Math.random()<.15?1:0,gain=(first?sd.gems:0)+drop,ups=[],drops=[];
  const nd=sd.named?2:sd.boss?1:Math.random()<.45?1:0;
  for(let i=0;i<nd;i++){const it=makeItem(sd.L,rollItemR(sd.L,sd.named?25:sd.boss?12:0),++save.iu);if(save.items.length>=300){save.dust+=it.r*it.r*3;it.auto=1}else save.items.push(it);drops.push(it)}
  if(first)save.cleared=sd.L;save.gems+=gain;
  for(const id of save.team){const h=HEROES[id],o=save.owned[id],max=RAR[h.r].max;let up=0;
    if(o.lv<max){o.xp+=sd.xp;while(o.lv<max&&o.xp>=need(h,o.lv)){o.xp-=need(h,o.lv);o.lv++;up++}if(o.lv>=max)o.xp=0}ups.push([h,o.lv,up])}
  store();updGems();mapReg=Math.min(REGIONS.length-1,Math.floor(save.cleared/PER));
  if(sd.named&&first){await wait(700);await playStory(`r${sd.ri}.win`,sd.ri)}
  const next=sd.L<MAXST;
  Music.want('victory');modal(`<h2>Sieg!</h2><p class="sub">Stufe ${sd.L} gemeistert · +${sd.xp} EP${gain?` · <b style="color:#fff">+${gain}</b> Juwelen`:''}${sd.named&&first?` · <b style="color:#fff">Splitter ${sd.ri+1}/25</b>`:''}</p>
    ${drops.length?`<div class="drops">${drops.map(it=>`<div style="--rc:${RAR[it.r].c}"><img src="${itemURL(it)}" alt=""><span><b>${esc(it.n)}</b><small>${itemDesc(it)}${it.auto?' · Inventar voll, zu Staub zerlegt':''}</small></span></div>`).join('')}</div>`:''}
    <ul>${ups.map(u=>`<li><span>${esc(u[0].name)} <span style="color:${RAR[u[0].r].c}">${stars(u[0].r)}</span></span><span>Lv ${u[1]} ${u[2]?'<em>Aufstieg!</em>':u[1]>=RAR[u[0].r].max?'<span class="mut">Max.</span>':''}</span></li>`).join('')}</ul>
    <div class="acts">${next?'<button class="btn" data-a="next" type="button">Nächste Stufe</button>':''}<button class="btn alt" data-a="again" type="button">Nochmal</button><button class="btn alt" data-a="map" type="button">Karte</button></div>`,
    {next:()=>{closeModal();startStage(sd.L+1)},again:()=>{closeModal();startStage(sd.L)},map:()=>{closeModal();show('vMap')}})}
function defeat(){phase='end';Music.want('defeat');
  modal(`<h2>Niederlage</h2><p class="sub">Dein Team ist gefallen. Levele deine Helden auf früheren Stufen, beschwöre neue oder nutze Elementvorteile.</p>
    <div class="acts"><button class="btn" data-a="again" type="button">Erneut</button><button class="btn alt" data-a="team" type="button">Team</button><button class="btn alt" data-a="map" type="button">Karte</button></div>`,
    {again:()=>{closeModal();startStage(sd.L)},team:()=>{closeModal();show('vTeam')},map:()=>{closeModal();show('vMap')}})}
$('flee').addEventListener('click',()=>{if(phase==='end')return show('vMap');
  modal(`<h2>Flucht?</h2><p class="sub">Der Kampf endet ohne Belohnung.</p><div class="acts"><button class="btn" data-a="y" type="button">Fliehen</button><button class="btn alt" data-a="x" type="button">Weiterkämpfen</button></div>`,
    {y:()=>{closeModal();phase='idle';show('vMap')}})});
cv.addEventListener('pointerdown',e=>{if(phase!=='player')return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  for(const f of alive(foes)){const p=foePos(f);if(Math.hypot(x-p.x,y-(p.y-f.r*p.s))<f.r*p.s*1.4+12){target=f;SFX.tap();return}}});

function drawBattle(dt){
  const {W,H,d}=fit(cv);FW=W;FH=H;const c=ctx;c.setTransform(d,0,0,d,0,0);
  const sx=shake?(Math.random()-.5)*shake:0,sy=shake?(Math.random()-.5)*shake:0;shake=Math.max(0,shake-dt*40);
  c.save();c.translate(sx,sy);drawBg(c,time,sd.el,sd.ri,W,H);
  for(const f of foes){if(f.alpha<=.01)continue;f.flash=Math.max(0,f.flash-dt);const p=foePos(f);drawFoe(c,f,p.x,p.y,p.s,time);
    if(!f.dead){const w=Math.max(44,f.r*1.8*p.s),bx=p.x-w/2,by=p.y+10*p.s;c.fillStyle='#000a';rr(c,bx,by,w,6,3);c.fill();
      c.fillStyle=f.boss?'#ff5a4a':'#ff8a5a';rr(c,bx,by,w*f.hp/f.mhp,6,3);c.fill();c.font='800 12px Nunito,sans-serif';c.textAlign='center';
      c.lineWidth=3;c.strokeStyle='#000a';c.strokeText(f.name,p.x,by+20);c.fillStyle='#fff';c.fillText(f.name,p.x,by+20);c.fillStyle=ELEM[f.el].c;ell(c,bx-7,by+3,4,4);
      if(f===target){const ty=p.y-f.r*2.4*p.s-12+Math.sin(time*6)*3;c.fillStyle='#ffe27a';c.beginPath();c.moveTo(p.x-9,ty-9);c.lineTo(p.x+9,ty-9);c.lineTo(p.x,ty);c.fill()}}}
  for(const h of heroes){const p=heroPos(h);c.globalAlpha=h.dead?.35:1;
    if(shield>0&&!h.dead){c.strokeStyle='#a6ff8a88';c.lineWidth=2;c.beginPath();c.ellipse(p.x,p.y-36*p.s,26*p.s,42*p.s,0,0,7);c.stroke()}
    if(h.gauge>=100&&!h.dead){c.fillStyle=ELEM[h.el].c;c.globalAlpha=.22+.12*Math.sin(time*5);ell(c,p.x,p.y-36*p.s,26*p.s,40*p.s);c.globalAlpha=1}
    drawHero(c,h,p.x,p.y,p.s,time);c.globalAlpha=1}
  for(const q of parts){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=220*dt;q.l-=dt;c.globalAlpha=Math.max(0,Math.min(1,q.l*2));c.fillStyle=q.col;ell(c,q.x,q.y,q.r,q.r)}
  parts=parts.filter(q=>q.l>0);c.globalAlpha=1;
  for(const f of fx){f.t+=dt;
    if(f.slash){const k=f.t/.28;c.strokeStyle=f.col;c.globalAlpha=Math.max(0,1-k);c.lineWidth=5*(1-k)+1;c.save();c.translate(f.x,f.y);c.rotate(f.a);
      c.beginPath();c.arc(0,0,28+k*14,-1.1,1.1);c.stroke();c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(0,0,24+k*14,-.8,.8);c.stroke();c.restore()}
    else{const k=f.t/.9;c.globalAlpha=Math.max(0,1-k*k);c.font=`900 ${f.size}px Cinzel,serif`;c.textAlign='center';c.lineWidth=4;c.strokeStyle='#000';
      const y=f.y-k*30;c.strokeText(f.txt,f.x,y);c.fillStyle=f.col;c.fillText(f.txt,f.x,y)}}
  fx=fx.filter(f=>f.t<(f.slash?.28:.9));c.globalAlpha=1;c.restore()}

/* Altar und Detail-Bühne */
const altar=$('altar'),actx=altar.getContext('2d');
function drawAltar(dt){const {W,H,d}=fit(altar),c=actx;c.setTransform(d,0,0,d,0,0);altarFlash=Math.max(0,altarFlash-dt*.9);
  const g=c.createRadialGradient(W/2,H*.55,10,W/2,H*.55,W*.7);g.addColorStop(0,'#3a2a6e');g.addColorStop(1,'#0a0818');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.save();c.translate(W/2,H*.5);c.rotate(time*.2);c.strokeStyle='#e8c46a55';c.lineWidth=1.5;for(const r of[60,78,96]){c.beginPath();c.arc(0,0,r*H/260,0,7);c.stroke()}
  for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.fillStyle='#e8c46a88';c.fillRect(-1.5,-96*H/260,3,8)}c.restore();
  const k=H/260,cx=W/2,cy=H*.48+Math.sin(time*1.5)*4*k,E=ELEM[ELS[Math.floor(time/2)%6]];
  c.fillStyle='#e8c46a';ell(c,cx,H*.86,70*k,12*k);c.fillStyle='#7a5410';ell(c,cx,H*.88,60*k,8*k);
  c.save();c.shadowColor=E.c;c.shadowBlur=30+altarFlash*60;
  poly(c,[[cx,cy-62*k],[cx+30*k,cy-20*k],[cx+22*k,cy+38*k],[cx,cy+56*k],[cx-22*k,cy+38*k],[cx-30*k,cy-20*k]]);F(c,lg(c,cx-30*k,cy-60*k,cx+30*k,cy+56*k,['#ffffff',E.c,E.d]),1.5);c.restore();
  c.strokeStyle='#ffffff99';c.lineWidth=1.2;c.beginPath();c.moveTo(cx,cy-62*k);c.lineTo(cx,cy+56*k);c.moveTo(cx-30*k,cy-20*k);c.lineTo(cx+30*k,cy-20*k);c.stroke();
  for(let i=0;i<10;i++){const a=time*.8+i*.628,r=(80+Math.sin(time+i)*8)*k;star4(c,cx+Math.cos(a)*r,cy+Math.sin(a)*r*.45,(2+Math.sin(time*3+i)*1.5)*k,'#fff')}
  if(altarFlash>0){c.fillStyle=`rgba(255,255,255,${altarFlash*.8})`;c.fillRect(0,0,W,H)}}
const dcv=$('dcv'),dctx=dcv.getContext('2d');
function drawDetail(){const {W,H,d}=fit(dcv),c=dctx,h=det,E=ELEM[h.el];c.setTransform(d,0,0,d,0,0);
  const g=c.createRadialGradient(W*.62,H*.42,10,W*.62,H*.42,Math.max(W,H)*.8);g.addColorStop(0,E.c);g.addColorStop(.45,E.d);g.addColorStop(1,'#07060e');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.save();c.translate(W*.62,H*.42);c.rotate(time*.08);for(let i=0;i<16;i++){c.rotate(Math.PI/8);c.fillStyle=i%2?'#ffffff10':'#ffffff1c';c.beginPath();c.moveTo(0,0);c.lineTo(-40,-H);c.lineTo(40,-H);c.fill()}c.restore();
  const bh=$('dBands').offsetHeight,avail=H-bh-90,s=Math.min(W/125,avail/108),x=W*.64,y=H-bh-24;
  drawHero(c,{...h,i:0},x,y,s,time);
  c.fillStyle='#fff';for(let i=0;i<14;i++){const px=(i*137+time*12)%W,py=(i*71+time*(10+i))%H;c.globalAlpha=.3+.3*Math.sin(time*2+i);ell(c,px,H-py,1.6,1.6)}c.globalAlpha=1}

/* Schmiede und Ausrüstung */
let gfilt='alle';
function renderGear(){$('dust').textContent=save.dust;$('gN').textContent=`${save.items.length}/300`;$('f1').disabled=save.dust<60;$('f2').disabled=save.gems<15;
  $('bromP').src=portraitURL(CAST.brom.h);
  $('gchips').innerHTML=[['alle','Alle'],['frei','Frei'],['an','Angelegt']].map(([k,n])=>`<button type="button" data-g="${k}" class="${gfilt===k?'on':''}">${n}</button>`).join('');
  const list=save.items.filter(it=>gfilt==='alle'||(gfilt==='frei')===(itemOwner(it.u)==null)).sort((a,b)=>b.r-a.r||b.v-a.v);
  $('igrid').innerHTML=list.map(it=>`<button class="tile" type="button" data-u="${it.u}" style="--rc:${RAR[it.r].c}"><img src="${itemURL(it)}" alt=""><span class="st">${stars(it.r)}</span>
    <span class="tn">${ITEMS[it.t].k} +${it.v} %</span>${itemOwner(it.u)!=null?'<span class="tm">An</span>':''}</button>`).join('')||'<p class="mut">Noch keine Ausrüstung. Besiege Gegner oder lass Brom etwas schmieden.</p>'}
$('gchips').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b){gfilt=b.dataset.g;renderGear()}});
function forge(gem){const L=Math.max(1,save.cleared);let r;
  if(gem){if(save.gems<15)return;save.gems-=15;r=Math.max(3,rollItemR(L,20))}else{if(save.dust<60)return;save.dust-=60;r=Math.max(2,rollItemR(L,8))}
  if(save.items.length>=300){save.dust+=gem?0:60;if(gem)save.gems+=15;return modal('<h2>Inventar voll</h2><p class="sub">Zerlege zuerst etwas Ausrüstung.</p><div class="acts"><button class="btn" data-a="x" type="button">OK</button></div>')}
  const it=makeItem(L,r,++save.iu);save.items.push(it);store();updGems();renderGear();tone(500,.15,'square',.04,900);tone(900,.3,'triangle',.04,1400,.12);
  modal(`<h2>${r>=4?'Meisterwerk!':'Geschmiedet!'}</h2><img class="bigicon" src="${itemURL(it)}" alt=""><p style="color:${RAR[r].c};font-weight:900;margin:8px 0 2px">${stars(r)} ${esc(it.n)}</p><p class="sub">${itemDesc(it)}</p>
    <div class="acts"><button class="btn" data-a="x" type="button">Weiter</button></div>`)}
$('f1').addEventListener('click',()=>forge(false));$('f2').addEventListener('click',()=>forge(true));
$('igrid').addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(!b)return;const it=getItem(+b.dataset.u),ow=itemOwner(it.u),dv=it.r*it.r*3;
  modal(`<h2 style="font-size:24px">${esc(it.n)}</h2><img class="bigicon" src="${itemURL(it)}" alt=""><p style="color:${RAR[it.r].c};font-weight:900;margin:8px 0 2px">${stars(it.r)}</p>
    <p class="sub">${itemDesc(it)}<br>Gefunden auf Stufe ${it.L}${ow!=null?` · angelegt bei ${esc(HEROES[ow].name)}`:''}</p>
    <div class="acts">${ow!=null?'<button class="btn alt" data-a="off" type="button">Ablegen</button>':`<button class="btn alt" data-a="sal" type="button">Zerlegen (+${dv} Staub)</button>`}<button class="btn" data-a="x" type="button">Schließen</button></div>`,
    {off:()=>{const e=save.owned[ow].eq;e[e.indexOf(it.u)]=null;store();closeModal();renderGear()},
     sal:()=>{save.items=save.items.filter(x=>x.u!==it.u);save.dust+=dv;store();closeModal();renderGear();tone(300,.2,'square',.04,120)}})});

/* Story */
let story=null;
const scv=$('scv'),sctx=scv.getContext('2d');
function playStory(key,ri){return new Promise(res=>{const lines=storyLines(key);if(!lines||!lines.length)return res();
  save.seen[key]=1;store();story={lines,i:0,ri:ri||0,res,shown:0,full:'',enter:0};Music.want(/^r24|\.boss$/.test(key)?'boss':'story');$('story').hidden=false;showLine()})}
function showLine(){const [who,txt]=story.lines[story.i],C=CAST[who]||CAST.erz,RG=REGIONS[story.ri];
  story.who=who;story.full=txt;story.shown=0;story.enter=0;
  $('sName').textContent=who==='boss'?`${RG[2]}, ${RG[3]}`:C.t?`${C.n}, ${C.t}`:C.n;$('sName').hidden=who==='erz';
  $('sBox').classList.toggle('narr',who==='erz');$('sBox').classList.toggle('right',who!=='ilara')}
function nextLine(){if(!story)return;if(story.shown<story.full.length){story.shown=story.full.length;return}
  story.i++;tone(600,.04,'sine',.02);if(story.i>=story.lines.length)return endStory();showLine()}
function endStory(){const r=story.res;story=null;$('story').hidden=true;bgm();r()}
$('story').addEventListener('click',e=>{if(e.target.closest('#sSkip'))return endStory();nextLine()});
window.addEventListener('keydown',e=>{if(story&&(e.key==='Enter'||e.key===' ')){e.preventDefault();nextLine()}});
function drawStory(dt){const {W,H,d}=fit(scv),c=sctx,RG=REGIONS[story.ri];c.setTransform(d,0,0,d,0,0);
  story.shown=Math.min(story.full.length,story.shown+dt*55);$('sTxt').textContent=story.full.slice(0,Math.floor(story.shown));story.enter=Math.min(1,story.enter+dt*4);
  drawBg(c,time,RG[1],story.ri,W,H);c.fillStyle='#0008';c.fillRect(0,0,W,H);
  const bh=$('sBox').offsetHeight,base=H-bh-10,s=Math.min(W/120,(base-40)/105),e=1-(1-story.enter)**3,who=story.who;
  if(who==='erz'){c.fillStyle='#fff';for(let i=0;i<30;i++){c.globalAlpha=.2+.3*Math.sin(time*2+i);ell(c,(i*97)%W,(i*53)%(H*.6),1.5,1.5)}c.globalAlpha=1;return}
  const left=who==='ilara',x=left?W*.34:W*.66,off=(1-e)*(left?-60:60);c.globalAlpha=e;
  if(who==='boss'){const f={type:RG[4],el:RG[1],named:true,alpha:1,flash:0,i:0,r:40};drawFoe(c,f,x+off,base,s*1.3,time)}
  else drawHero(c,{...CAST[who].h,i:0},x+off,base,s,time);c.globalAlpha=1}
$('chron').addEventListener('click',()=>{const seen=CHAPTERS.filter(([k])=>save.seen[k]);
  modal(`<h2>Chronik</h2><p class="sub">Erlebte Kapitel noch einmal ansehen. Splitter: ${Math.floor(save.cleared/PER)}/25</p>
    <div class="ilist">${seen.map(([k,n])=>`<button class="irow" type="button" data-a="play" data-k="${k}"><span><b>${esc(n)}</b></span></button>`).join('')}</div>
    <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {play:b=>{const k=b.dataset.k,ri=k==='intro'?0:+k.split('.')[0].slice(1);closeModal();playStory(k,ri)}})});

/* Schleife */
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;
  for(const a of tw){a.t+=dt*1000;const k=Math.min(1,a.t/a.ms),e=1-(1-k)**3;for(const p in a.to)a.o[p]=a.fr[p]+(a.to[p]-a.fr[p])*e;if(k>=1){a.done=1;a.res()}}
  tw=tw.filter(a=>!a.done);
  if(story)drawStory(dt);else if(det)drawDetail();else if(view==='vBattle'&&sd)drawBattle(dt);else if(view==='vSummon')drawAltar(dt);
  requestAnimationFrame(loop)}
updGems();show('vMap');requestAnimationFrame(loop);
if(!save.seen.intro)setTimeout(()=>playStory('intro',0),400);
window.__ae={save,HEROES,startStage,openDetail,summon};
}
