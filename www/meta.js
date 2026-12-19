/* Aetherklingen – Abenteuer, Dorf, Evolution, Fusion, Missionen, Erfolge, Lexikon, Laden */
const lvBase=()=>Math.max(4,save.cleared);
const regOf=el=>Math.max(0,REGIONS.findIndex(r=>r[1]===el));
const pickA=a=>a[Math.floor(Math.random()*a.length)];
function dayCount(k){if(!save.dun||save.dun.d!==today())save.dun={d:today()};return save.dun[k]||0}
function useDay(k){dayCount(k);save.dun[k]=(save.dun[k]||0)+1}

/* Eigene Kampfstufen */
function customStage(o){const L=Math.max(1,Math.round(o.L)),el=o.el,pool=o.pool||POOL.slice(0,Math.min(7,3+Math.floor(L/12))),waves=[],n=o.n||3;
  for(let w=0;w<n;w++){const lastW=w===n-1;
    if(o.waves){waves.push(o.waves[w]);continue}
    if(lastW&&o.boss){const wv=[{t:o.bossT||pickA(['golem','ritter','drache','titan','hydra']),el,boss:1,named:o.nm?1:0,nm:o.nm}];if(L>=30)wv.push({t:pickA(pool),el});waves.push(wv);continue}
    waves.push(Array.from({length:1+Math.floor(Math.random()*Math.min(4,2+L/25))},()=>({t:pickA(pool),el:o.mixed&&Math.random()<.4?pickA(ELS):el})))}
  const lv=o.lv>0?Math.max(1,Math.round(o.lv)):L;   /* lv: eigene Kampf-Gegnerstufe (Stärke), L bleibt Belohnungsstufe (§121) */
  return{L,lv,ri:o.ri??regOf(el),el,g:growth(lv),boss:!!o.boss,named:false,waves,gems:0,xp:o.xp??Math.round(30+L*8),name:o.title,title:o.title,bannerT:o.title,
    kind:o.kind,back:o.back||'vAdv',music:o.music||'dungeon',...(o.extra||{})}}

/* Abenteuer-Übersicht */
const RANKS=[[0,'Bronze','#c08a5a'],[200,'Silber','#cfd6e2'],[500,'Gold','#ffd34a'],[900,'Platin','#7cf3ff'],[1400,'Aether','#ff8fd0']];
const rankOf=p=>RANKS.filter(r=>p>=r[0]).pop();
/* Weltbosse: Daten und Formeln in MODES (modes.js). „Normal“ = save.wb (bisheriger Weltboss), andere Schwierigkeiten in save.wbs[k]. */
const wbInfo=()=>MODES.wbBoss(save.wb.lv);
const wbPeek=k=>k==='normal'?save.wb:(save.wbs&&save.wbs[k])||{lv:1,hp:0,mhp:0};
const wbState=k=>{if(k==='normal')return save.wb;const W=save.wbs||(save.wbs={});return W[k]||(W[k]={lv:1,hp:0,mhp:0})};
/* Wochenheld nur aus Standard-Helden (Patch 4.59, §110): RST.pool() ist ohne Turm-Helden dieselbe Liste in derselben Reihenfolge (ids 0–45), die Rotation bleibt gleich. */
const evHero=w=>{const P=typeof RST!=='undefined'?RST.pool():HEROES;return P[(w*5+3)%P.length]};
function evInfo(){const w=weekNo();if(!save.evc||save.evc.w!==w)save.evc={w,c:0,got:0};const h=HEROES[(w*5+3)%HEROES.length];   /* ab 0.22: Wochenheld aus dem Roster */
  const left=7-((new Date().getDay()+6)%7);return{h:evHero(w),c:save.evc.c,left}}
function claimables(){let n=0;if(typeof misState==='function'){const m=misState();MISD.forEach((x,i)=>{if((m.dc[x.k]||0)>=x.v&&!m.dcl[i])n++});MISW.forEach((x,i)=>{if((m.wc[x.k]||0)>=x.v&&!m.wcl[i])n++})}
  ACH.forEach((a,i)=>{if(!save.ach[i]&&achVal(a[2])>=a[3])n++});return n}
function updBadges(){const n=claimables();const b=document.querySelector('.nav [data-v="vHome"]');if(b)b.dataset.badge=n||'';
  const qb=k=>document.querySelector(`.hquick [data-q="${k}"]`),hb=k=>document.querySelector(`.hmain [data-sub="${k}"]`);if(qb('mis')){qb('mis').dataset.badge=n||'';qb('login').dataset.badge=lgbOK()?'!':'';hb('summon').dataset.badge=save.free!==today()?'!':'';hb('vil').dataset.badge=BUILD.some(B=>B.rate&&vilAmt(B.k)>=1)?'!':''}
  const vb=document.querySelector('.nav [data-v="vVil"]');if(vb)vb.dataset.badge=BUILD.some(B=>B.rate&&vilAmt(B.k)>=1)?'!':''}
/* Profil-Block (Titel + Teamstärke): gemeinsam für die Abenteuer-Übersicht und das Abenteuer-Kachelmenü */
/* Ressourcen mit Namen (antippbar: menuview.js, openRes) */
/* Untertitel und Hinweis der Kachel „Wochenfest“ */
function festSub(){const w=wkNo3(),dn=save.fest&&save.fest.w===w&&save.fest.done,d=7-((dayNo3()+3)%7);return`${ELEM[festEl()].n}woche · ${dn?'geholt':'noch '+d+' Tag'+(d>1?'e':'')}`}
function festHot(){const w=wkNo3();return!(save.fest&&save.fest.w===w&&save.fest.done)}
function resHTML(){const v=[['gems','Juwelen','<i class="gem"></i>',save.gems],['gold','Gold','<i class="coin"></i>',save.gold],['star','Sternenstaub','✦',save.star],['books','Kunstbücher','📖',save.books]];
  return`<div class="res">${v.map(x=>`<span data-res="${x[0]}">${x[2]}<b>${fmt(x[3])}</b><small>${x[1]}</small></span>`).join('')}</div>
    <div class="essrow">${ELS.map(e=>`<span data-res="e_${e}"><i class="edot" style="--ec:${ELEM[e].c}"></i><b>${save.ess[e]}</b><small>${ESSN[e]}</small></span>`).join('')}</div>`}
function profHTML(){return`<div class="prof"><b>${esc(save.title||'Beschwörer')}</b><small>Teamstärke ${fmt(teamPower())} · ${Object.keys(save.owned).length} Helden · Stufe ${save.cleared}/${MAXST}</small></div>`}
/* Rückweg aus allen Abenteuer-Ansichten: direkt ins Kachelmenü „Abenteuer“ (nicht auf die Übersichtsseite) */
function backToAdv(){closeModal();show('vAdv');openSub('adv')}
function renderAdv(){const wb=wbInfo(),ev=evInfo(),F=save.twr.best+1,rule=TOWER.rule(F),cl=claimables();
  const owned=Object.keys(save.owned).length,seen=Object.keys(save.dex).filter(i=>HEROES[i]&&!HEROES[i].cat).length,seenS=Object.keys(save.dex).filter(i=>SND.isSonder(HEROES[i])).length;
  $('advTop').innerHTML=`<div data-res="all">${profHTML()}</div>${resHTML()}`;
  /* Gruppen im Muster des Abenteuer-Menüs: Überschrift, darunter Kacheln (gleiche Aktionen wie zuvor: data-g, data-wheel) */
  const sec=(id,col,title,sub,tiles)=>`<div class="acard asec" id="${id}" style="--ac:${col}"><div class="ah"><b>${title}</b><small>${sub}</small></div><div class="subg">${tiles}</div></div>`;
  const gt=(a,ic,t,sm,bad,attr)=>`<button class="stile${bad?' hot':''}" ${attr||`data-g="${a}"`} type="button"><i>${ico(ic)}</i><b>${t}</b><small>${sm}</small></button>`;
  const fseen=Object.keys(save.fdex).filter(k=>save.fdex[k]>0).length,loginOK=lgbOK();
  $('advList').innerHTML=
    sec('aMis','#ffd34a','Missionen & Erfolge',cl?`${cl} Belohnung${cl>1?'en':''} abholbar`:'Tägliche und wöchentliche Aufgaben',
      gt('mis','📜','Missionen','Tägliche und wöchentliche Aufgaben',cl>0)+gt('ach','🏆','Erfolge','Titel und Belohnungen')+gt('login','🎁','Login-Bonus',loginOK?'Heute noch abholbar':'Heute geholt',loginOK))+
    sec('aDex','#7cf3ff','Lexikon',`Helden ${seen}/${MODES.NSTD}${seenS?` · Sonder ${seenS}/${SND.list().length}`:''} · Gegner ${fseen}/${Object.keys(FOES).length}`,
      gt('dex','📖','Helden',`${seen}/${MODES.NSTD} entdeckt`)+gt('fdex','👾','Gegner',`${fseen}/${Object.keys(FOES).length} entdeckt`)+gt('wheel','🔮','Elementrad','Stärken und Schwächen',0,'data-wheel="1"'))+
    sec('aSave','#9aa3c4','Spielstand','Sichere deinen Fortschritt als Code, um ihn auf ein anderes Handy mitzunehmen',
      gt('code','💾','Spielstand-Code','Sichern und Laden'));
  updBadges()}
$('advList').addEventListener('click',e=>{
  const b=e.target.closest('[data-g]');if(!b||b.disabled)return;SFX.tap();const g=b.dataset.g;
  ({mis:openMissions,ach:openAch,login:()=>showLogin(false),tower:openTower,dex:openDex,fdex:openFDex,code:openSaveCode})[g]()});

/* Dungeons (Anzeige und Bedienung: dungeonview.js, Bildschirm #vDungeon) */
function setDunEl(e){if(ELS.includes(e)&&WDAY[new Date().getDay()]==='alle'){save.dunEl=e;store()}}
/* Schwierigkeitsgrade (diff.js, §98): Äther-Voraussetzung und Beute-Ebene. Gegnerstufe und Modus-Belohnung stehen in den Modus-Tabellen. */
function aeTeamList(){return(save.team||[]).filter(id=>id!=null&&HEROES[id]&&save.owned[id]).map(id=>{const h=HEROES[id];return{id,n:h.name,er:effR(h),lv:save.owned[id].lv|0,max:maxLv(h)}})}
const aeState=()=>DIFF.aeCheck(aeTeamList());
/* Vor jedem Start eines Äther-Grads: passt das Team nicht, erklärt ein Fenster warum, und der Kampf startet nicht */
function aeGuard(){const s=aeState();if(s.ok)return true;if(typeof DFV!=='undefined')DFV.aeInfo(s);return false}
/* Grad an die Kampfstufe hängen: sd.dt (Anzeige), sd.lootMods (loot.js: Zugewinn und Zusatz-Drops). Einmal beim Start, nie im Bild. */
function diffStage(sd,t,mode){sd.dt=t;sd.lootMods=typeof DIFF!=='undefined'?DIFF.mods(t,mode):null;return sd}
/* Tages-Dungeons (Wave A, Patch 4.65, §116): Tagesregel je Wochentag (abenteuer.js ABT.DR), Rang S und Schnellabschluss.
   Merker nur im Tageszähler save.dun (S_ess, S_glim, S_gold = bester Grad mit S heute + 1, vxf = Fokus der Wirbel-Tore); er verfällt um Mitternacht. */
const dunRule=()=>ABT.ruleOf(new Date().getDay());
function dunPrep(sd){const r=dunRule();sd.dr=r;sd.rule={k:'dun',n:r.n+': '+r.t};return sd}   /* sd.rule k 'dun' wirkt nicht, nur der Name erscheint beim Kampfbeginn */
function dunMark(k,v){dayCount(k);if((v|0)>(save.dun[k]|0))save.dun[k]=v|0}
const dunLeft=k=>Math.max(0,DGV.CFG[k]-dayCount(k));
const dunSOK=(k,d)=>ABT.canSweep(dayCount(ABT.S.keys[k]),d,dunLeft(k));
/* Rang S nach einem echten Sieg (nicht beim Schnellabschluss): kein Held gefallen (auch nicht wiederbelebt: Marke ko an der Kampf-Einheit),
   in der Höhle alle Glimmerlinge */
function dunS(sd,k,d,R){if(sd.sweep)return;if(ABT.isS(k,heroes.filter(h=>h.dead||h.ko).length,sd.glimK)){dunMark(ABT.S.keys[k],(d|0)+1);R.lines.push('<b style="color:#ffe08a">Rang S</b> · Schnellabschluss heute frei')}}
/* Schnellabschluss: dieselbe Belohnung wie ein Sieg dieses Grads (Dungeon-Belohnung, Grund-Gold, EP, Grad-Beute, Sonder-Buffs), ohne die
   zufällige Kampfbeute (Trophäen, Kristall-Chance, Seelenpunkte) und ohne Gold aus Kugeln; verbraucht einen Versuch. Nur mit S heute bis zu diesem Grad. */
function dunSweep(sd,k,d,again){if(!dunSOK(k,d))return;sd.sweep=1;if(k==='glim')sd.glimK=ABT.S.glimAll;
  const Rw={gems:0,gold:winGold(sd),xp:sd.xp,items:[],ess:{},star:0,book:0,lines:[],next:null,back:sd.back};
  sd.win(Rw);lootFinish(Rw,sd.src||sd.kind,sd.lootMods,sd.L,sd.el);TSO.boost(Rw,save.twr.buf,Date.now());winBuff(Rw);
  grant(Rw);const ups=Rw.xp?xpTeam(Rw.xp):[];store();updGems();if(typeof checkAch==='function')checkAch();SFX.coin();
  if(view==='vDungeon'&&typeof DGV!=='undefined')DGV.render();const more=dunSOK(k,d);
  modal(`<h2>⚡ Schnellabschluss</h2><p class="sub">${esc(sd.title)}${Rw.xp?` · +${fmt(Rw.xp)} EP`:''}</p>${rewardHTML(Rw)}${upsHTML(ups)}
    <div class="acts">${more?'<button class="btn" data-a="again" type="button">⚡ Nochmal</button>':''}<button class="btn alt" data-a="back" type="button" data-focus>Zurück</button></div>`,
    {again:()=>{closeModal();again()},back:()=>{closeModal();show('vDungeon')}})}
function runEss(diff,sw){const T=MODES.ESS_DIFF;diff=MODES.dOk(T,diff);const D=T[diff];if(!MODES.dOpen(D,save.cleared)||(D.ae&&!aeGuard()))return;
  const el0=WDAY[new Date().getDay()],el=el0==='alle'?(save.dunEl||'glut'):el0,L=MODES.dL(T,diff,lvBase()),lv=MODES.dLv(T,diff,lvBase());
  const sd=dunPrep(diffStage(customStage({L,lv,el,kind:'ess',boss:true,back:'vDungeon',title:`${ESSN[el]}-Dungeon (${D.n})`}),D.t,'ess'));
  sd.win=R=>{dunS(sd,'ess',diff,R);R.ess[el]=(R.ess[el]||0)+D.ess+Math.floor(Math.random()*3);if(Math.random()<MODES.ESS_X.p){const xe=pickA(ELS);R.ess[xe]=(R.ess[xe]||0)+MODES.ESS_X.n}useDay('ess');bump('dungeon');R.again=dayCount('ess')<5?()=>runEss(diff):null};
  sd.again=()=>runEss(diff);if(sw){dunSweep(sd,'ess',diff,()=>runEss(diff,1));return}startBattle(sd)}
function runGlim(diff,sw){const T=MODES.GLIM_DIFF;diff=MODES.dOk(T,diff===undefined?1:diff);const D=T[diff];if(!MODES.dOpen(D,save.cleared)||(D.ae&&!aeGuard()))return;
  const L=MODES.dL(T,diff,lvBase()),lv=MODES.dLv(T,diff,lvBase()),sd=customStage({L,lv,el:'licht',kind:'glim',back:'vDungeon',title:diff===1?'Glimmerling-Höhle':`Glimmerling-Höhle (${D.n})`,n:2,waves:[[{t:'glim',el:'licht'},{t:'glim',el:'licht'},{t:'glim',el:'licht'}],[{t:'glim',el:'licht'},{t:'glim',el:'licht'},{t:'glim',el:'licht'},{t:'glim',el:'licht'}]],xp:0});
  dunPrep(diffStage(sd,D.t,'glim'));
  sd.win=R=>{dunS(sd,'glim',diff,R);const k=sd.glimK||0;R.bag=R.bag||{};R.bag.kris=(R.bag.kris||0)+Math.ceil(k*D.kr/2);R.xp=k*Math.round((300+L*30)*D.x);R.lines.push(`${k} Glimmerlinge besiegt`);useDay('glim');bump('dungeon');R.again=dayCount('glim')<3?()=>runGlim(diff):null};
  sd.again=()=>runGlim(diff);if(sw){dunSweep(sd,'glim',diff,()=>runGlim(diff,1));return}startBattle(sd)}
function runGold(diff,sw){const T=MODES.GOLD_DIFF;diff=MODES.dOk(T,diff===undefined?1:diff);const D=T[diff];if(!MODES.dOpen(D,save.cleared)||(D.ae&&!aeGuard()))return;
  const L=MODES.dL(T,diff,lvBase()),lv=MODES.dLv(T,diff,lvBase()),sd=diffStage(customStage({L,lv,el:'sturm',kind:'gold',back:'vDungeon',title:diff===1?'Schatzkammer':`Schatzkammer (${D.n})`,pool:['golem','kaefer','ritter'],boss:true,bossT:'golem',mixed:true}),D.t,'gold');dunPrep(sd);
  sd.win=R=>{dunS(sd,'gold',diff,R);R.gold+=Math.round((1500+L*45)*D.g);useDay('gold');bump('dungeon');R.again=dayCount('gold')<3?()=>runGold(diff):null};sd.again=()=>runGold(diff);if(sw){dunSweep(sd,'gold',diff,()=>runGold(diff,1));return}startBattle(sd)}
/* Tages-Dungeons, Slice 2 (dungeon2.js DG2, §129): Funken-Schmelze, Seelen-Refugium, Relikt-Gewölbe. Grade wie die Schatzkammer, Tagesregel (dunPrep),
   Zusatz-Beute und Pity über lootFinish (Quelle = kind). Versuche im Tageszähler save.dun ('funke', 'seele', 'relikt'). Kein Schnellabschluss (das Gimmick braucht den Kampf).
   Kampfzustand nur in sd.dg2; Erträge in save.bag (Funken-Splitter, Ketten-Kerne, Seelen-Kristalle, Bindungs-Essenzen), Kisten mit vorhandenen Belohnungen. */
function runDg2(k,diff){const T=DG2.tab()[k];if(!T)return;diff=MODES.dOk(T,diff===undefined?1:diff);const D=T[diff];if(!MODES.dOpen(D,save.cleared)||(D.ae&&!aeGuard()))return;
  if(dayCount(k)>=DG2.CFG.lim[k])return;const C=DG2.CFG[k],L=MODES.dL(T,diff,lvBase()),lv=MODES.dLv(T,diff,lvBase());
  const sd=dunPrep(diffStage(customStage({L,lv,el:C.el,kind:k,back:'vDungeon',title:diff===1?C.n:`${C.n} (${D.n})`,pool:C.pool,boss:true,bossT:C.boss,mixed:k==='relikt'}),D.t,k));
  sd.dg2=DG2.start(k);sd.win=R=>dg2Win(sd,k,diff,R);sd.again=()=>runDg2(k,diff);startBattle(sd)}
function dg2Win(sd,k,diff,R){const Y=DG2.yields(sd.dg2,diff),S=sd.dg2;R.bag=R.bag||{};for(const m in Y.bag)if(Y.bag[m])R.bag[m]=(R.bag[m]||0)+Y.bag[m];
  if(k==='funke')R.lines.push(`Panzer gebrochen: ${S.brk} · höchste Kette ${S.ch}`);else if(k==='seele')R.lines.push(`Heilungen verhindert: ${S.blk} · Reinigungen: ${S.cl}`);
  else if(k==='relikt'){R.lines.push(`Konter-Treffer: ${S.ko} · Extra-Kisten: ${Y.boxes}/${DG2.CFG.relikt.boxMax}`);
    const band=typeof BLS!=='undefined'?BLS.ofGrade(sd.dt):null,roles=(save.team||[]).filter(id=>id!=null&&HEROES[id]).map(id=>HEROES[id].role).filter(r=>RELIC.ROLES.indexOf(r)>=0);
    for(let i=0;i<Y.boxes;i++){const b=DG2.box(band,diff,sd.L,roles,Math.random);R.gold+=b.gold;R.star+=b.star;
      if(b.relic){lootMake(R,{k:'item',t:RELIC.PRE+b.relic.role,r:b.relic.r,n:1},sd.L,sd.el);const it=R.items[R.items.length-1];R.lines.push(`<b style="color:#ffe08a">Kiste ${i+1}: ${esc(it.n)} ${stars(it.r)}</b>`)}}}
  useDay(k);bump('dungeon');R.again=dayCount(k)<DG2.CFG.lim[k]?()=>runDg2(k,diff):null}
/* Kampf-Rückmeldung (Logik, nicht im Bild): Treffer eines Helden, Rundenende, Treffer eines Gegners, Reinigung */
function dg2Hit(f,r){const e=DG2.hit(sd.dg2,f,r.m,chain);if(!e||e===2)return;const p=foePos(f);
  if(e===1)float(p.x,p.y-110*p.s,'Panzerbruch!','#ffb04a',16);else if(e===3)float(p.x,p.y-110*p.s,'Konter','#9ad8ff',13);else if(e===4){float(p.x,p.y-110*p.s,'Extra-Kiste!','#ffe08a',17);SFX.coin()}}
function dg2Round(){const S=sd.dg2;for(const f of alive(foes)){const o=DG2.round(S,f,turn);if(!o)continue;const p=foePos(f);
    if(o.a==='forge')float(p.x,p.y-110*p.s,'Panzer neu geschmiedet','#ff9a3a',14);
    else if(o.a==='block')float(p.x,p.y-110*p.s,'Heilung verhindert','#c9a0ff',14);
    else if(o.a==='heal'){const g=Math.min(f.mhp-f.hp,Math.round(f.mhp*o.v*WIS.healMul(f.hcut)));if(g>0){f.hp+=g;float(p.x,p.y-110*p.s,'+'+fmt(g),'#8fffc0',15)}}
    else if(o.a==='shift')float(p.x,p.y-110*p.s,'Element: '+ELEM[o.v].n,ELEM[o.v].c,14)}}
function dg2FoeHit(h){if(!h.dead&&DG2.fessel(sd.dg2,Math.random))addSt(h,DG2.CFG.seele.fessel.k,DG2.CFG.seele.fessel.n)}
function dg2Clean(u){DG2.clean(sd.dg2,u&&u.isHero&&!u.dead?debuffN(u):0)}
/* Werkbank: tauscht die Slice-2-Materialien in Vorhandenes (Rezepte DG2.SWAP). Kosten und Gabe laufen über grant. */
function openDg2Swap(){const t0=Date.now(),B=save.bag,fd=typeof vxFeed==='function'?vxFeed():[],M=DG2.MAT;
  const have=Object.keys(M).map(m=>`<span style="white-space:nowrap">${M[m].ic} ${esc(M[m].n)} <b>×${fmt(B[m]||0)}</b></span>`).join('');
  modal(`<h2>Werkbank</h2><p class="sub">Materialien aus Funken-Schmelze und Seelen-Refugium gegen Vorhandenes tauschen.</p><p class="sub" style="display:flex;flex-wrap:wrap;justify-content:center;gap:2px 12px">${have}</p>
    <div class="ilist shx">${DG2.SWAP.map(w=>{const r=DG2.swap(w.k,B,fd.length),c=Object.keys(w.cost).map(m=>`${w.cost[m]} ${M[m].ic}`).join(' + ');
      const why=r.ok?'':r.why==='band'?'Kein Held in einem aktiven Seelenband ab 7★':`fehlt ${r.n} ${M[r.miss].n}`;
      const ic=w.give.bag?BIT[Object.keys(w.give.bag)[0]].ic:'✨';
      return`<div class="arow"><i>${ic}</i><span><b>${esc(w.t)}</b><small>Kosten ${c}${why?' · '+why:' · bereit'}</small></span><button class="btn sm" type="button" data-a="sw" data-k="${w.k}" ${r.ok?'':'disabled'}>Tauschen</button></div>`}).join('')}</div>
    <div class="acts stick"><button class="btn alt" data-a="x" type="button" data-focus>Schließen</button></div>`,
    {sw:b=>{if(Date.now()-t0<300)return;const fd2=typeof vxFeed==='function'?vxFeed():[],r=DG2.swap(b.dataset.k,save.bag,fd2.length);if(!r.ok)return;
      const pay={gems:0,gold:0,star:0,book:0,items:[],ess:{},lines:[],bag:{}};for(const m in r.cost)pay.bag[m]=-r.cost[m];grant(pay);
      const Rw={gems:0,gold:0,star:0,book:0,items:[],ess:{},lines:[]};if(r.give.bag)Rw.bag=Object.assign({},r.give.bag);if(r.give.feed){Rw.sp={};for(const id of fd2)Rw.sp[id]=r.give.feed}
      grant(Rw);store();updGems();SFX.coin();openDg2Swap()},x:closeModal})}
/* Endloser Turm (Patch 0.13): Regeln in tower.js, hier nur Start, Belohnung und Anzeige */
const twMk=sp=>GEAR.make(sp.t,sp.r,sp.L,0,sp.el);
/* twLast: Etage des letzten Turmkampfs (für das Äther-Tor: es öffnet sich nur beim Betreten, nicht bei „Nochmal“ oder innerhalb des Äthers) */
let twLast=0;
function runTower(F,cont,from){const T=save.twr;F=Math.max(1,Math.floor(+F)||T.best+1);if(!(cont&&TOWER.canGo(T,F))&&!TOWER.canStart(T,F))F=T.best+1;const fl=TOWER.floor(F);
  const fromF=cont?twLast:(from|0),AE=typeof AETH!=='undefined'&&AETH.isAe(F),ab=AE?AETH.bossOf(F):null,al=AE?AETH.lab(F):null;twLast=F;
  const sd=customStage({L:fl.L,el:fl.el,kind:'tower',title:AE?AETH.label(F)+(fl.ward?' · Wächter':''):fl.title,boss:fl.boss||!!fl.ward,bossT:fl.ward||fl.bossT,pool:fl.pool,mixed:true,music:fl.boss||fl.ward?'boss':'dungeon',extra:{twF:F}});
  if(fl.ward)sd.hpm=TOWER.CFG.ward.hpm;   /* Etagenwächter: kleinerer Boss, gleiche Regeln (kein Rundenlimit) */
  sd.prs=fl.press;   /* Turmdruck ab Etage 250 (tower.js, §114): null darunter */
  /* Äther ab Etage 6000 (aether.js): Kennzeichnung, Boss der Riege statt des Themen-Bosses, Tor beim Betreten */
  if(AE){AETH.migrate(T);sd.ae=1;sd.bannerT=al.name+' · '+(fl.ward?'Wächter':al.pos);if(ab){const wv=sd.waves[sd.waves.length-1];wv[0].t=ab.k;wv[0].el=ab.el;wv[0].ae=ab.k;sd.aeK=ab.k}
    if(AETH.gateFor(F,fromF)){const first=AETH.seen(T.ae);sd.aeGate=Object.assign({seed:F},AETH.gateText(F,first))}}
  /* Sonder-Monster (tso.js): nur reguläre Etagen; ersetzt den letzten Gegner der zweiten Welle, damit die Plätze gleich bleiben */
  {TSO.migrate(T,Date.now());const sp=T.sp,tk=TSO.roll(sp,F,fl.boss||!!fl.ward,rng(TSO.seedOf(F,sp.t)));
    if(tk){const wv=sd.waves[Math.min(1,sd.waves.length-1)];wv[wv.length-1]={t:fl.pool[(F+sp.n)%fl.pool.length],el:fl.el,elite:1,sp:tk};sd.tsoK=tk}
    store()}
  sd.rule=fl.rule;sd.win=R=>{const o=TOWER.clear(T,F,twMk);save.tower=T.best;R.gems+=o.gems;{const ak=ASC.coreTower(F,o.first,o.boss);if(ak){R.akern=(R.akern||0)+ak}}for(const it of o.items)R.items.push(it);if(o.mats){R.bag=R.bag||{};for(const k in o.mats){R.bag[k]=(R.bag[k]||0)+o.mats[k];const M=tmatOf(k);R.lines.push(`${M.ic} +${o.mats[k]} ${M.n}`)}}
    if(o.base){if(o.base.kris){R.bag=R.bag||{};R.bag.kris=(R.bag.kris||0)+o.base.kris}if(o.base.ess)R.ess[fl.el]=(R.ess[fl.el]||0)+o.base.ess;   /* Basis-Material bis 14★ (Aetherkristall, Essenz des Themen-Elements), Staffelung data.js TMAT_BANDS (§106) */
      R.lines.push(`Turm-Material · ${esc(o.band)}: ${o.base.kris?`${BIT.kris.ic} +${o.base.kris} Aetherkristall`:''}${o.base.kris&&o.base.ess?' · ':''}${o.base.ess?`+${o.base.ess} ${ESSN[fl.el]}`:''}`)}
    {const g=RST.towerGift(T.best,save.dex);if(g){R.hero=g.h;R.heroTier=g.tier;R.lines.push(`✦ ${esc(g.h.name)}, ${esc(g.h.epi)}, schließt sich dir an (${stars(g.tier)})`)}}   /* Turm-Held (§110): einmalig, Merker ist save.dex (setzt gainHero), kein neues Feld */
    if(sd.tsoK){const a=TSO.award(T,sd.tsoK,F,fl.L,Date.now()),t=TSO.T[a.k];if(a.gold)R.gold+=a.gold;
      R.lines.push(`<b style="color:${t.col}">${t.n} besiegt: +${a.p} % ${t.txt} · +${TSO.fmtT(a.added)} (Rest ${TSO.fmtT(a.rest)})${a.gold?` · +${fmt(a.gold)} Gold`:''}</b>`);TSOFX.pulse(a.k,a.added)}
    R.lines.push(`${floorName(F)} bezwungen${o.first?'':' (Wiederholung)'}${o.tsp?` · ◆ +${o.tsp} Turm-Splitter`:''}`);
    if(sd.aeK){const n=AETH.win(T.ae,sd.aeK),b=AETH.get(sd.aeK);R.lines.push(`<b style="color:#b48cff">✦ Äther-Boss ${esc(b.n)}, ${esc(b.tt)} bezwungen · Kreis ${AETH.rom(AETH.rank(F))}${n>1?` · ${fmt(n)}×`:''}</b>`)}
    else if(typeof AETH!=='undefined'&&F===AETH.CFG.from-1)R.lines.push('<b style="color:#7cf3ff">✦ Nächste Etage: Der Äther öffnet sich</b>');
    if(o.ms){R.gems+=o.ms.gems;R.items.push(o.ms.item);R.lines.push(`<b style="color:#ffe08a">Meilenstein ${floorName(F)}: Checkpoint gespeichert · ${GEAR.label(o.ms.tier)}-Teil · ◆ +${o.ms.tsp}</b>`)}
    if(o.cp){R.title='Checkpoint erreicht!';R.next=()=>openTowerCP(F)}else R.next=()=>runTower(F+1,true)};
  sd.again=()=>runTower(F,true);startBattle(sd)}
/* Mengen eines Turm-Materials als Text (data.js tmatSpot, eine Quelle) */
const tmatTxt=k=>{const S=tmatSpot(k);return`Erstbesteigung ${S.b1}, Wiederholung ${S.b2}`};
/* Entwicklungs-Material eines Turm-Abschnitts in einer Zeile (Checkpoint-Fenster, Tooltip der Vorschau): Kern zuerst, dann selten und Nebenrolle */
function tmatLine(F){const B=tmatBand(F),nm=e=>e.k==='ess'?'Essenz':e.k==='kris'?BIT.kris.ic+' Aetherkristall':(tmatOf(e.k).ic+' '+tmatOf(e.k).n),R={kern:'',selten:'selten: ',neben:'neben: '};
  return B.n+' ('+B.st+'): '+['kern','selten','neben'].map(r=>B.m.filter(e=>e.ro===r).map(e=>R[r]+nm(e)+' für '+e.st+'★').join(' · ')).filter(Boolean).join(' · ')}
function towerPreview(F){const fl=TOWER.floor(F),E=ELEM[fl.el];
  if(typeof AETH!=='undefined'&&AETH.isAe(F)){const A=AETH.info(F,save.twr&&save.twr.ae),b=AETH.bossOf(F);   /* Äther ab Etage 6000: Boss der Riege, Kreis, nächster Boss */
    return`<div class="twprev ae" style="--ec:#7cf3ff"><b>${esc(AETH.label(F))}<i>✦ ${esc(A.ring)}</i></b><span>${b?`${esc(b.n)}, ${esc(b.tt)}`:`${fl.ward?'Wächter · ':''}${esc(fl.theme)} · Stufe ${fmt(fl.L)}`}</span><small title="${esc(fl.rule.n)}">Nächster Äther-Boss: ${esc(A.next.n)} · ${esc(A.next.eb.replace(/^Äther /,''))}</small></div>`}
  const P=fl.press;   /* Turmdruck (§114): kurzes Kennzeichen im Kopf, Modifier und Werte als Tooltip */
  return`<div class="twprev" style="--ec:${E.c}"><b${P?` title="${esc(pressLine(P))}"`:''}>Etage ${F}${fl.boss?' · Boss':''}${P?' · '+esc(P.tag):''}</b><span title="Turm-Material · ${esc(tmatLine(F))}">${esc(fl.theme)} · ${E.n} · Gegnerstufe ${fmt(fl.L)}</span><small>${esc(fl.rule.n)}</small></div>`}
/* Turmdruck als Text (Tooltip, Checkpoint): Werte aus tower.js, hier nur formatiert */
function pressLine(P){return`${P.n}: Gegner-Leben ×${P.hp.toFixed(2)}, Angriff ×${P.atk.toFixed(2)}, Durchschlag ${Math.round(P.pen*100)} %, Wundstoß ${(P.wnd*100).toFixed(1)} % LP, Flanke ${Math.round(P.flank*100)} %${P.txt?' · '+P.txt:''} · kein Treffer über ${Math.round(P.cap*100)} % LP`}
/* Turm-Übersicht = Bildschirm vTower (towerview.js, Patch 4.14); das frühere Modal und die Karte im Abenteuer-Bildschirm entfallen */
function openTower(){goView('vTower')}
function openTowerCP(F){const fl=TOWER.floor(F+1);
  modal(`<h2>🏁 Checkpoint ${floorName(F,0,1)}</h2><p class="sub">Gespeichert. Du kannst jederzeit ab ${floorName(F+1,0,1)} wieder einsteigen.</p>${towerPreview(F+1)}
    <p class="mut small tmline" style="margin:6px 0">Turm-Material · ${esc(tmatLine(F+1))}</p>${fl.press?`<p class="mut small tmline" style="margin:6px 0">${esc(pressLine(fl.press))}</p>`:''}<p class="mut" style="margin:6px 0">Passe hier Team und Ausrüstung an, bevor es weitergeht. Der Turm merkt sich deinen Fortschritt.</p>
    <div class="acts"><button class="btn" data-a="go" type="button">Weiter: ${floorName(F+1,0,1)}</button><button class="btn alt" data-a="team" type="button">Team anpassen</button><button class="btn alt" data-a="gear" type="button">Ausrüstung</button><button class="btn alt" data-a="tw" type="button">Turm-Übersicht</button></div>`,
    {go:()=>{closeModal();runTower(F+1,false,F)},team:()=>goView('vTeam'),gear:()=>goView('vGear','#igrid'),tw:()=>{closeModal();openTower()}})}
function claimTowerMs(){const T=save.twr,R={gems:0,gold:0,items:[],ess:{},lines:[]};
  for(const f of TOWER.pendingMs(T)){const d=TOWER.claim(T,f,twMk);if(!d)continue;R.gems+=d.gems;R.items.push(d.item);R.lines.push(`${floorName(f)}: ${GEAR.label(d.tier)} · ◆ +${d.tsp}`)}
  grant(R);store();updGems();modal(`<h2>Meilensteine</h2>${rewardHTML(R)}<ul>${R.lines.map(l=>`<li>${l}</li>`).join('')}</ul><div class="acts"><button class="btn" data-a="tw" type="button">Zum Turm</button></div>`,{tw:()=>{closeModal();openTower()}})}
function runWB(k){k=k||'normal';const d=MODES.wbDiff(k);if(dayCount('wb')>=MODES.WB.tries||!MODES.wbOpen(d,save.cleared))return;if(d.ae&&!aeGuard())return;
  const S=wbState(d.k),w=MODES.wbBoss(S.lv),L=MODES.wbL(save.cleared,S.lv,d);
  if(!S.hp||!S.mhp){S.mhp=MODES.wbMHP(teamPower(),S.lv,d);S.hp=S.mhp}
  useDay('wb');store();const tag=d.k==='normal'?'':` (${d.n})`;
  const sd=customStage({L,el:w.el,kind:'wb',back:'vWBoss',title:`Weltboss · ${w.n}${tag}`,n:1,waves:[[{t:w.t,el:w.el,boss:1,named:1,nm:w.n}]],music:'boss',extra:{wb:true,wbS:S,noRetry:true,retreat:true}});diffStage(sd,d.t||'mittel','wb');
  const rec=()=>{const b=foes.find(f=>f.boss);if(b){S.hp=Math.max(1,Math.round(b.hp))}store()};
  /* Ende ohne Sieg (Team gefallen oder Rückzug): Schaden wird gewertet, HP des Bosses bleiben */
  sd.endModal=how=>{phase='end';rec();const r=MODES.wbReward(Math.round(dmgDone),S.mhp,d),Rw={gems:0,gold:r.gold,star:r.star,items:[],ess:{},book:0,lines:[],xp:0,akern:ASC.coreWB(d.k,false,dmgDone,S.mhp)};wbWeek(Rw,dmgDone,S.mhp,d,false);lootFinish(Rw,'wb',sd.lootMods,L,w.el);grant(Rw);store();updGems();jingle('defeat');
    modal(`<h2>${how==='flee'?'Rückzug':'Team gefallen'}</h2><p class="sub">Du hast ${w.n}${tag} <b style="color:#fff">${fmt(dmg2(dmgDone))}</b> Schaden zugefügt. Verbleibende HP: ${fmt(S.hp)} / ${fmt(S.mhp)}</p>${rewardHTML(Rw)}
      <div class="acts"><button class="btn" data-a="back" type="button">Zurück</button></div>`,{back:()=>{closeModal();show('vWBoss')}})};
  sd.timeUp=()=>sd.endModal('lose');sd.flee=rec;sd.lose=rec;
  sd.win=R=>{wbWeek(R,dmgDone,S.mhp,d,true);const K=MODES.wbKill(d);R.gems+=K.gems;{const ak=ASC.coreWB(d.k,true,0,0);if(ak)R.akern=(R.akern||0)+ak}R.star+=K.star;R.items.push(makeItem(Math.max(MODES.WB.kill.itemMin,save.cleared),K.itemR,0));
    for(let i=0;i<K.tal;i++)(R.tals=R.tals||[]).push(makeTal(talR(20)));R.lines.push(`${w.n} besiegt! Ein stärkerer Weltboss erscheint.`);S.lv++;S.hp=0;S.mhp=0;R.title='Weltboss besiegt!'};
  startBattle(sd)}
const dmg2=x=>Math.round(x);
/* Weltboss-Woche (Wave C, §118): Anteil Boss-Leben je Versuch (gewichtet nach Grad) im Wochenzähler (#wP, #wM), Meilensteine mit
   Taktik-Talismanen, Siegfund ab Schwer höchstens WIS.WB.dropWeek je Woche (#wT). Zähler zuerst, dann Gutschrift (grant danach).
   Juwelen und Sternenstaub der Meilensteine sind feste Gaben (R.fix): lootFinish rechnet sie erst nach dem Grad-Zugewinn dazu. */
function wbWeek(R,dmg,mhp,d,won){const m=misState(),K=WIS.WB.keys,w=weekNo(),wk=WIS.wbWeek(m.wc[K.p],m.wc[K.m],WIS.wbPts(dmg,mhp,d.t||'mittel'));
  m.wc[K.p]=wk.p;m.wc[K.m]=wk.m;
  for(const h of wk.hit){const g=h.give,F=R.fix=R.fix||{};F.gems=(F.gems||0)+(g.gems||0);F.star=(F.star||0)+(g.star||0);if(g.tal){const t=makeTalX(WIS.kindOf(w,h.i),g.tal);(R.tals=R.tals||[]).push(t);R.lines.push(`Weltboss-Woche ${h.at} %: ${TAL[t.e].n} ${'★'.repeat(t.r)}`)}else R.lines.push(`Weltboss-Woche ${h.at} % erreicht`)}
  if(won){const x=WIS.drop(d.t,m.wc[K.t],Math.random);if(x){m.wc[K.t]=WIS.wbState(m.wc).drops+1;const t=makeTalX(x.e,x.r);(R.tals=R.tals||[]).push(t);R.lines.push(`Siegfund: ${TAL[t.e].n} ${'★'.repeat(t.r)}`)}}}
/* Arena-Gegner (Wave A, §116): kuratierte Archetypen statt reiner Zufallslisten (abenteuer.js ABT.AR: Rausch, Flanke, Hybrid 3+2, Anti-Heal).
   Stärke wie bisher (myP, Punkte, Stufen rMin–rMax); der Archetyp verteilt die Werte nur um, das Budget Σ(ANG+VER+LP/6) bleibt gleich (ABT.shape).
   Der Archetyp steht im Namen des Gegners (kein neues Feld im Spielstand). */
function oppTeam(){const pts=save.arena.pts,myP=teamPower(),R=Math.random,rMin=pts>=900?4:pts>=400?3:2,rMax=Math.min(5,rMin+2),A=ABT.AR[Math.floor(R()*ABT.AR.length)%ABT.AR.length];
  /* ab 0.22: Gegner aus dem Roster, Stufe rMin–rMax als Entwicklung (alle Roster-Helden haben Grundstufe 1) */
  const pool=HEROES.filter(h=>!h.ex&&!h.cat),team=ABT.team(pool,A,R),tier=team.map(()=>rMin+Math.floor(R()*(rMax-rMin+1)));
  const base=team.reduce((s,h)=>s+h.atk+h.def+h.hp/6,0),k=myP*(.82+R()*.3+Math.min(.25,pts/4000))/base,ev=pts>=1400?2:pts>=700?1:0;
  const raw=team.map(h=>({h,hp:h.hp*k*1.6,atk:h.atk*k*.95,def:h.def*k}));
  const P=A.fam?BONDS.plan(team.map((h,i)=>({id:h.id,el:h.el,role:h.role,heal:isHealer(h),r:Math.min(tier[i]+ev,SUMMON_MAX),p:-1}))):null,L=ABT.shape(raw,A,P?team.map(h=>P.unit[h.id]):null);   /* Hybrid: Resonanz und Rollen-Bänder der Gegner (bonds.js) */
  return{n:pickA(A.names),pts:Math.max(0,pts+Math.round((R()-.5)*120)),list:L.map((x,i)=>{const h=x.h;return{id:h.id,ev:Math.min(tier[i]-h.r+ev,SUMMON_MAX-h.r),hp:x.hp,atk:x.atk,def:x.def}})}}
function arenaOpp(){if(!save.arena.opp){save.arena.opp=oppTeam();store()}return save.arena.opp}
function openArena(){arenaOpp();goView('vArena')}
function runArena(){const o=save.arena.opp,L=lvBase(),sd=customStage({L,el:HEROES[o.list[0].id].el,kind:'arena',back:'vArena',title:`Arena · ${o.n}`,n:1,waves:[o.list.map(x=>({hero:HEROES[x.id],ev:x.ev,hp:x.hp,atk:x.atk,def:x.def}))],music:'battle',xp:Math.round(20+L*4)});
  ABT.arenaStage(sd,o);   /* Arena-Archetyp (§116): Startleiste (Rausch), Flanke, Anti-Heal; einmal beim Start */
  sd.win=R=>{save.arena.pts+=25;save.arena.win++;bump('arena');if(dayCount('arena')<5){useDay('arena');R.gems+=2}R.gold+=800;save.arena.opp=null;R.lines.push(`+25 Arena-Punkte · Rang ${rankOf(save.arena.pts)[1]}`);R.next=openArena};
  {const w0=sd.win;sd.win=R=>{w0(R);arenaNote(R)}}   /* nach dem Sieg: Hinweis auf Herausforderer-Kiste und Wochen-Kern */
  sd.lose=()=>{save.arena.pts=Math.max(0,save.arena.pts-10);save.arena.opp=null;store()};sd.noRetry=true;startBattle(sd)}
/* Herausforderer-Kiste (täglich ab 3 gewerteten Siegen) und Wochen-Kern (ab 10 Arena-Siegen in der Woche), Werte in ABT.BOX.
   Merker nur in den vorhandenen Zählern: Tageszähler save.dun (arK) und Wochenzähler der Missionen (#arK, verfällt mit der Woche). */
function arenaBox(){const m=misState(),B=ABT.BOX;return{day:ABT.boxState('day',dayCount('arena'),dayCount(B.keys.day)),week:ABT.boxState('week',m.wc.arena|0,m.wc[B.keys.week]|0)}}
function arenaNote(R){const b=arenaBox();if(b.day.ready||b.week.ready)R.lines.push(`<b style="color:#ffe08a">${b.day.ready?'Herausforderer-Kiste':'Wochen-Kern'} bereit</b> · in der Arena abholen`)}
const arenaCore=()=>Object.keys(save.owned).some(id=>HEROES[id]&&effR(HEROES[id])>=ABT.BOX.week.core);
/* Abholen: Zähler zuerst setzen, dann gutschreiben und sofort speichern (kein zweites Abholen durch Doppeltipp oder Neuladen) */
function arenaClaim(k){const S=arenaBox()[k];if(!S||!S.ready)return false;const B=ABT.BOX,G=k==='day'?B.day.give:ABT.weekGive(arenaCore());
  if(k==='day')useDay(B.keys.day);else misState().wc[B.keys.week]=1;
  const Rw={gems:G.gems||0,gold:G.gold||0,star:G.star||0,akern:G.akern||0,book:0,items:[],ess:{},lines:[]};if(G.bag)Rw.bag=Object.assign({},G.bag);
  grant(Rw);store();updGems();SFX.coin();if(view==='vArena'&&typeof ARV!=='undefined')ARV.render();
  modal(`<h2>${k==='day'?'Herausforderer-Kiste':'Wochen-Kern'}</h2><p class="sub">${k==='day'?'Für '+B.day.need+' Arena-Siege heute':'Für '+B.week.need+' Arena-Siege in dieser Woche'}${k==='week'&&!G.akern?' · Aufstiegskern ab einem Helden mit '+B.week.core+'★':''}</p>${rewardHTML(Rw)}
    <div class="acts"><button class="btn" data-a="ok" type="button" data-focus>OK</button></div>`,{ok:closeModal});return true}
function runEvent(){const ev=evInfo(),i=Math.min(9,ev.c),h=ev.h,L=Math.max(12,save.cleared*.75)+i*6,last=i===9;
  const sd=customStage({L,el:h.el,kind:'event',back:'vEvent',title:`Event-Insel · ${i+1}/10`,boss:last||i===4,nm:last?h.name+'s Prüfung':undefined,bossT:last?'drache':undefined,music:last?'boss':'dungeon'});
  sd.win=R=>{if(save.evc.c<10){save.evc.c=Math.max(save.evc.c,i+1);R.gems+=2}if(last){R.hero=h;R.heroTier=5;R.lines.push(`${h.name} schließt sich dir an!`)}if(save.evc.c<10)R.next=runEvent};
  sd.again=runEvent;startBattle(sd)}

/* Helden-Geschichten (5★) */
const RIVT=['ritter','drache','titan','hydra','golem'];
function rivalOf(h){const R=rng(h.id*13+5),pre=EW[ELS[(ELS.indexOf(h.el)+3)%6]];return{name:pre[Math.floor(R()*pre.length)]+(['fürst','klinge','schatten','bestie','tyrann'][Math.floor(R()*5)]),t:RIVT[h.id%5],el:ELS[(ELS.indexOf(h.el)+3)%6]}}
function hsLines(h,ch){const rv=rivalOf(h),E=ELEM[h.el].n,W=WK[h.w].n;return[
  [['hero',`Ich bin ${h.name}. Seit der Himmel zerbrach, trage ich diese ${W} und suche nach einer Antwort.`],['ilara',`Deine Kraft der ${E} ist ungewöhnlich stark. Woher kommt sie?`],['hero',`Von meinem Lehrmeister. Er wurde von einem Wesen namens ${rv.name} entführt.`],['rival',`Noch ein Narr, der mir folgt? Dann komm und fall wie die anderen!`]],
  [['erz',`Die Spur führt ${h.name} tiefer in verlassene Ruinen.`],['rival',`Dein Meister hat mir seine Kraft gegeben. Freiwillig, versteht sich.`],['hero',`Lügner! Er hätte niemals …`],['ilara',`Ruhig bleiben. Er will dich nur aus dem Gleichgewicht bringen. Konzentriere dich auf die ${E}!`]],
  [['hero',`Heute endet es, ${rv.name}. Ich habe gelernt, was mein Meister mir beibringen wollte.`],['rival',`Und was soll das sein?`],['hero',`Dass wahre Stärke nicht genommen wird. Sie wird geteilt.`],['erz',`Ein letztes Mal entfesselt ${h.name} die volle Kraft der ${E}.`]]][ch]}
function openHeroStory(h){const ch=save.hs[h.id]||0,rv=rivalOf(h);
  if(ch>=3)return info('Geschichte abgeschlossen',`${esc(h.name)}s Geschichte ist erzählt. ${esc(rv.name)} ist besiegt.`);
  const rw=['10 Juwelen','2 Kunstbücher','20 Juwelen und Kunst-Stufe +1'][ch];
  modal(`<h2>${esc(h.name)}s Geschichte</h2><p class="sub">Kapitel ${ch+1} von 3 · Gegner: ${esc(rv.name)} · Belohnung: ${rw}</p>
    <div class="acts"><button class="btn" data-a="go" type="button">Kapitel starten</button><button class="btn alt" data-a="x" type="button">Zurück</button></div>`,
    {go:async()=>{closeModal();$('detail').hidden=true;det=null;const fh=fm(h);await playStory(null,regOf(h.el),{lines:hsLines(h,ch),hero:fh,rival:rv,music:'story'});
      const sd=customStage({L:Math.max(20,save.cleared*.9)+ch*12,el:rv.el,kind:'hs',title:`${h.name} · Kapitel ${ch+1}`,boss:true,nm:rv.name,bossT:rv.t,music:'boss',back:'vTeam'});
      sd.win=R=>{save.hs[h.id]=Math.max(save.hs[h.id]||0,ch+1);if(ch===0)R.gems+=10;if(ch===1)R.book+=2;if(ch===2){R.gems+=20;const o=save.owned[h.id];o.kl=Math.min(10,(o.kl||1)+1);R.lines.push('Kunst-Stufe +1')}R.lines.push(`Kapitel ${ch+1} abgeschlossen`)};
      sd.again=()=>openHeroStory(h);startBattle(sd)}})}

/* Evolution */
function openEvo(h){const o=save.owned[h.id],ev=o.ev||0,er=h.r+ev,nx=er+1,c=evoCost(er),max=maxLv(h),ready=o.lv>=max;
  const have={ess:save.ess[h.el]>=c.ess,gold:save.gold>=c.gold,gems:save.gems>=c.gems,kris:(save.bag.kris||0)>=c.kris,tm:(save.bag[c.tk]||0)>=c.tn},ok=ready&&have.ess&&have.gold&&have.gems&&have.kris&&have.tm,TM=c.tn?tmatOf(c.tk):null;
  const gains=[`Max. Level ${RAR[nx].max}`,'Alle Werte +40 %',nx>=5&&er<5?'Seelenband freigeschaltet':'',nx===6?'Ultra-Kunst und Aetherform':'',nx===7?'Erwachte Form mit Elementkörper, Seelenpfad':'',nx===8?'Sternform: Sternbild, Sonnenrüstung, Krone':'',nx===9?'Himmelsform: Lichtflügel, Himmelsrüstung':'',nx===10?'Ewige Form: Regenbogen-Ring und Prismenaura':'',nx===11?'Kosmosform: Galaxie-Flügel, kreisende Planeten, kosmische Klinge':'',nx===12?'Transzendenz: heiliges Mandala, Kristallflügel, schwebende Kristalle':'',nx===13?'Unendliche Form: Sternenflügel, Lichtringe, Dimensionstor':'',nx===14?'Allmacht: Engelsflügel, Tierkreis-Heiligenschein, Reliktschilde':'',nx>=8?'Mehr Seelenpunkte pro Sieg':'',nx===4?'Element-Aura':''].filter(Boolean);
  const SP=stagePreview(nx);if(SP){gains.splice(1,1);for(let i=1;i<SP.lines.length;i++)gains.push(SP.lines[i])}   /* Stufe 15–20: eigene Werte statt „+40 %“ (data.js stagePreview) */
  if(nx>=14&&typeof SGLZ!=='undefined')gains.push(SGLZ.neuText(nx,h));   /* Stufen-Glanz 14–20: was die Zielstufe optisch neu zeigt (stufenglanz.js, §93) */
  modal(`<h2>Evolution</h2><p class="sub">${esc(h.name)} · ${stars(er)} ${rn(er)} → <b style="color:${RAR[nx].c}">${stars(nx)} ${rn(nx)}</b><br>Form: ${EVON[nx]||''}</p>
    <div class="evo2"><img src="${portraitURL(formOf(h,ev),true)}" alt="Jetzt"><span>➜</span><img src="${portraitURL(formOf(h,ev+1),true)}" alt="Danach"></div>
    <ul>${gains.map(g=>`<li><span>${g}</span><span>✓</span></li>`).join('')}</ul>
    <div class="rw cost"><span class="${ready?'':'no'}">Level ${o.lv}/${max}</span><span class="${have.ess?'':'no'}"><i class="edot" style="--ec:${ELEM[h.el].c}"></i>${save.ess[h.el]}/${c.ess} ${ESSN[h.el]}</span>
      <span class="${have.gold?'':'no'}"><i class="coin"></i>${fmt(c.gold)}</span>${c.gems?`<span class="${have.gems?'':'no'}"><i class="gem"></i>${c.gems}</span>`:''}${c.kris?`<span class="${have.kris?'':'no'}">💠 ${save.bag.kris||0}/${c.kris}</span>`:''}${TM?`<span class="${have.tm?'':'no'}">${TM.ic} ${save.bag[c.tk]||0}/${c.tn} ${TM.n}</span>`:''}</div>${TM?`<p class="sub small">${TM.n} fällt im Endlosen Turm ab ${floorName(TM.floor,fmt,1)} auf jeder Boss-Etage (${tmatTxt(TM.k)})${TM.rare<TM.floor?`, selten schon ab ${floorName(TM.rare,fmt,1)}`:''}. Dein Turm-Rekord: ${floorName(save.twr.best,fmt)}.</p>`:''}
    <p class="sub">${ready?'Der Held beginnt danach wieder bei Level 1, ist aber deutlich stärker.':'Erreiche zuerst das Max. Level, zum Beispiel mit Fusion, in der Glimmerling-Höhle oder in der Trainingshalle.'} Essenzen gibt es im Tages-Dungeon und in der Kristallmine.</p>
    <div class="acts"><button class="btn" data-a="go" type="button" ${ok?'':'disabled'}>Entwickeln</button><button class="btn alt" data-a="x" type="button">Zurück</button></div>`,
    {go:()=>{if(!ok)return;save.ess[h.el]-=c.ess;save.gold-=c.gold;save.gems-=c.gems;if(c.kris)save.bag.kris-=c.kris;if(c.tn)save.bag[c.tk]-=c.tn;o.ev=ev+1;o.lv=1;o.xp=0;bump('evos');store();updGems();closeModal();
      detForm=null;evoFx={t:0,from:ev,to:ev+1};$('detail').classList.add('evoing');SFX.evo();renderDetail();checkAch()}})}

/* Aufstieg über Stufe 14 (ascend.js): Regeln dort, hier nur Fenster, Abzug und Speichern */
function openAscend(h){const o=save.owned[h.id],er=effR(h),max=maxLv(h),r=ASC.rankOf(o,er),
    k=ASC.check(o,er,max,{kern:save.akern||0,gold:save.gold,ess:save.ess[h.el]||0}),nx=k.nx;
  const pips=n=>`<span style="letter-spacing:2px;color:#ffe9a8">${'◆'.repeat(n)}<span style="opacity:.3">${'◆'.repeat(ASC.MAX-n)}</span></span>`;
  const cur=r?`<p class="sub"><b>${ASC.label(r)}</b> ${pips(r)}<br>${ASC.rows(r).join('<br>')}</p>`:`<p class="sub">Noch kein Aufstieg ${pips(0)}</p>`;
  const nxt=nx?`<h3 style="margin:6px 0 2px">Nächster Rang: ${ASC.label(nx)}</h3><p class="sub">${ASC.rows(nx).join('<br>')}</p>
    <div class="rw cost"><span class="${k.why==='level'?'no':''}">Level ${o.lv}/${max}</span><span class="${k.have&&!k.have.kern?'no':''}">◆ ${save.akern||0}/${k.c.kern} Kerne</span><span class="${k.have&&!k.have.gold?'no':''}"><i class="coin"></i>${fmt(k.c.gold)}</span><span class="${k.have&&!k.have.ess?'no':''}"><i class="edot" style="--ec:${ELEM[h.el].c}"></i>${save.ess[h.el]||0}/${k.c.ess} ${ESSN[h.el]}</span></div>
    <p class="sub">${k.why==='level'?'Erreiche zuerst das Max. Level. ':''}Aufstiegskerne gibt es auf Turm-Boss-Etagen ab Etage 100, beim Weltboss (ab Schwer), selten im Äther-Grad, für erlegte Bestien, für hohe Großjagd-Wertungen, im Arena-Wochen-Kern, am Tag 30 des Login-Bretts und im Sternenstaub-Laden. Das Level bleibt beim Aufstieg erhalten.</p>`:'<p class="sub">Höchster Rang erreicht.</p>';
  modal(`<h2>◆ Aufstieg</h2>${cur}${nxt}<div class="acts">${nx?`<button class="btn" data-a="go" type="button" ${k.ok?'':'disabled'}>Aufsteigen</button>`:''}<button class="btn alt" data-a="x" type="button">Zurück</button></div>`,
    {go:()=>{const k2=ASC.apply(o,er,max,{kern:save.akern||0,gold:save.gold,ess:save.ess[h.el]||0});if(!k2)return;
      save.akern-=k2.kern;save.gold-=k2.gold;save.ess[h.el]-=k2.ess;o.asc=k2.asc;bump('asc');store();updGems();closeModal();
      if(typeof ASCFX!=='undefined')ASCFX.seal(k2.asc,h.el);SFX.evo();detBand='asc';renderDetail();info('◆ '+ASC.label(k2.asc),`${esc(h.name)} ist aufgestiegen.<br>${ASC.rows(k2.asc).join('<br>')}`)}})}

/* Fusion */
function fodXP(f,h){const o=save.owned[f.id];return Math.round((80+o.lv*12)*f.r*f.r*(1+o.aw*.2)*(f.el===h.el?1.5:1))}
/* Fusion: Fenster einmal aufbauen, Auswahl ändert nur Klassen und die Kostenzeile (keine Porträts neu, Scrollstand bleibt).
   „Alle 1–2★“ wählt nur so viele schwache Helden, wie Gold reicht und bis zum Max. Level gebraucht werden; nochmal tippen hebt die Auswahl auf. */
const FUS={low:2,goldPer:100};
function fusXPtoMax(h){const o=save.owned[h.id],max=maxLv(h);let n=-o.xp;for(let lv=o.lv;lv<max;lv++)n+=need(h,lv);return Math.max(0,n)}
function openFusion(h){const sel=new Set(),o=save.owned[h.id],per=FUS.goldPer*effR(h),
    c=Object.keys(save.owned).map(Number).filter(id=>id!==h.id&&!save.team.includes(id)).map(id=>HEROES[id]).filter(H=>H&&!H.cat).sort((a,b)=>effR(a)-effR(b)||save.owned[a.id].lv-save.owned[b.id].lv);
  const sum=()=>{let xp=0;for(const id of sel)xp+=fodXP(HEROES[id],h);return{xp,cost:sel.size*per}};
  const mark=root=>root.querySelectorAll('.tile').forEach(t=>t.classList.toggle('sel',sel.has(+t.dataset.h)));
  const upd=()=>{const {xp,cost}=sum(),maxed=o.lv>=maxLv(h),rest=fusXPtoMax(h),sh=$('sheet');
    const gr=sh.querySelector('.fgrid');if(gr)mark(gr);
    const g=sh.querySelector('[data-a="go"]');if(g){g.textContent=`Verschmelzen (${sel.size})`;g.disabled=!(sel.size&&save.gold>=cost&&!maxed)}
    const lowN=c.filter(f=>effR(f)<=FUS.low).length,lowSel=c.some(f=>effR(f)<=FUS.low&&sel.has(f.id)),lb=sh.querySelector('[data-a="low"]');
    if(lb){lb.textContent=lowSel?'Auswahl leeren':`Alle 1–2★`;lb.disabled=!lowN||maxed}
    const cr=sh.querySelector('#fusCost');if(cr)cr.innerHTML=`<span>+${fmt(xp)} EP${xp>rest&&rest>0?` <small>(${fmt(rest)} bis Max.)</small>`:''}</span><span class="${save.gold>=cost?'':'no'}"><i class="coin"></i>${fmt(cost)}</span><span>Lv ${o.lv}/${maxLv(h)}</span>`;
    const hint=sh.querySelector('#fusHint');if(hint)hint.textContent=maxed?'Dieser Held hat schon das Max. Level.':!lowN?'Du hast keine freien 1–2★-Helden.':save.gold<cost?`Es fehlen ${fmt(cost-save.gold)} Gold. Wähle weniger Helden ab.`:''};
  const pickLow=()=>{const low=c.filter(f=>effR(f)<=FUS.low);
    if(low.some(f=>sel.has(f.id))){for(const f of low)sel.delete(f.id);return upd()}
    let {xp,cost}=sum();const rest=fusXPtoMax(h);
    for(const f of low){if(xp>=rest||cost+per>save.gold)break;sel.add(f.id);xp+=fodXP(f,h);cost+=per}
    upd();if(save.gold<per&&!low.some(f=>sel.has(f.id)))$('fusHint').textContent=`Zu wenig Gold: jeder Held kostet ${fmt(per)} Gold.`};
  modal(`<h2>Fusion</h2><p class="sub">Wähle Helden, die in ${esc(h.name)} aufgehen. Gleiches Element gibt 50 % mehr EP. Teamhelden sind ausgenommen. Kosten: ${fmt(per)} Gold je Held.</p>
    <div class="grid fgrid"></div>
    <div class="rw cost" id="fusCost"></div><p class="sub" id="fusHint" style="color:#ffb4a0;min-height:1.2em;margin:2px 0"></p>
    <div class="acts"><button class="btn" data-a="go" type="button" disabled>Verschmelzen (0)</button><button class="btn alt" data-a="low" type="button">Alle 1–2★</button><button class="btn alt" data-a="x" type="button">Zurück</button></div>`,
    {t:b=>{const id=+b.dataset.h;sel.has(id)?sel.delete(id):sel.add(id);upd()},
     low:pickLow,
     go:()=>{const {xp,cost}=sum();if(!sel.size||save.gold<cost||o.lv>=maxLv(h))return;save.gold-=cost;for(const id of sel)delete save.owned[id];const up=addXP(h.id,xp);store();updGems();closeModal();renderDetail();
       SFX.heal();tone(400,.6,'triangle',.04,1600);info('Fusion gelungen',`${esc(h.name)} erhält ${fmt(xp)} EP${up?` und steigt um ${up} Level auf`:''}.`)}});
  const grid=$('sheet').querySelector('.fgrid');
  if(!c.length)grid.innerHTML='<p class="mut">Keine freien Helden zum Verschmelzen.</p>';
  else fillChunked(grid,c.map(f=>`<button class="tile" type="button" data-a="t" data-h="${f.id}" style="--rc:${RAR[effR(f)].c}">${gzTag(effR(f),f)}${tileImg(f)}${roTag(f)}<i class="ubel" style="--ec:${ELEM[f.el].c}"></i><span class="lv">Lv ${save.owned[f.id].lv}</span><span class="st">${stars(effR(f))}</span><span class="tn">${esc(f.name)}</span></button>`),{viewport:1,after:mark});
  upd()}
function useBook(h){const o=save.owned[h.id];if(save.books<1||(o.kl||1)>=10)return;save.books--;o.kl=(o.kl||1)+1;store();SFX.art();renderDetail()}

/* Dorf */
const vcv=$('vcv'),vctx=vcv.getContext('2d');
function vilAmt(k){const B=BUILD.find(b=>b.k===k);if(!B.rate)return 0;const lv=save.vil[k],t0=save.vil.t[k]||Date.now(),h=Math.min(12,(Date.now()-t0)/3.6e6);return h*B.rate*lv}
function renderVil(){for(const B of BUILD)if(!save.vil.t[B.k]){save.vil.t[B.k]=Date.now();store()}
  if(typeof VILFX!=='undefined')VILFX.warm();
  {const nr=vilReady(),up=vilUp();$('vilBar').innerHTML=`<div class="vilst">${nr?UIA.bdg('go',nr+' bereit'):UIA.bdg('done','Produktion läuft')}<b class="vilup" title="Ausbau ${up.lv}/${up.max}">Ausbau<i class="ubbar"><s style="width:${up.pct}%"></s></i>${up.lv}/${up.max}</b></div><span><i class="gem"></i>${fmt(save.gems)}</span><span><i class="coin"></i>${fmt(save.gold)}</span>${ELS.map(e=>`<span><i class="edot" style="--ec:${ELEM[e].c}"></i>${save.ess[e]}</span>`).join('')}<span>Staub ${save.dust}</span><button class="btn vcol" data-a="all" type="button" ${nr?'':'disabled'}>Alles einsammeln${nr?` (${nr})`:''}</button>`}updBadges()}
/* Dorf: Ausbau-Fortschritt aller Gebäude (Summe der Stufen, höchstens VIL_MAX je Gebäude) für die Leiste (UI-Paket B Teil 3, §102) */
const VIL_MAX=10;
function vilUp(){let lv=0;for(const B of BUILD)lv+=Math.min(VIL_MAX,save.vil[B.k]|0);const max=BUILD.length*VIL_MAX;return{lv,max,pct:Math.round(lv/max*100)}}
/* Dorf: Anzahl der Gebäude mit mindestens 1 bereiter Einheit und „Alles einsammeln“ (nutzt collect(k), kein neues Feld in save.vil) */
function vilReady(){let n=0;for(const B of BUILD)if(B.rate&&vilAmt(B.k)>=1)n++;return n}
function collectAll(){const out=[];for(const B of BUILD){if(!B.rate)continue;const u=collect(B.k);if(u)out.push(`+${fmt(u)} ${B.u}`)}renderVil();if(out.length)info('Alles eingesammelt',out.join(' · '));return out.length}
$('vilBar').addEventListener('click',e=>{const b=e.target.closest('[data-a="all"]');if(b&&!b.disabled){SFX.tap();collectAll()}});
/* Dorf zeichnen: Anordnung in village.js (VIL), Zeichnen in villagefx.js (VILFX) */
function drawVil(){if(typeof VILFX!=='undefined')VILFX.draw(vcv,vctx)}
vcv.addEventListener('click',e=>{if(typeof VILFX==='undefined')return;const r=vcv.getBoundingClientRect(),k=VILFX.hitAt(e.clientX-r.left,e.clientY-r.top);if(k){SFX.tap();openBuilding(k)}});
function collect(k){const B=BUILD.find(b=>b.k===k),amt=vilAmt(k),u=Math.floor(amt);if(u<1)return false;const lv=save.vil[k];
  if(k==='mine')for(let i=0;i<u;i++){const e=pickA(ELS);save.ess[e]++}
  if(k==='tower')save.gems+=u;if(k==='vault')save.gold+=u;if(k==='hall')for(const id of save.team)addXP(id,u);
  const capped=(Date.now()-(save.vil.t[k]||0))/3.6e6>=12;save.vil.t[k]=capped?Date.now():Date.now()-((amt-u)/(B.rate*lv))*3.6e6;bump('collect');store();updGems();SFX.coin();return u}
function openBuilding(k){const B=BUILD.find(b=>b.k===k),lv=save.vil[k],cost=bCost(lv),amt=vilAmt(k),maxed=lv>=VIL_MAX;
  modal(`<h2>${B.n}</h2><p class="sub">${B.d} · Stufe ${lv}/${VIL_MAX}</p>
    ${B.rate?`<div class="rw"><span>${k==='tower'?amt.toFixed(1):fmt(Math.floor(amt))} ${B.u} bereit</span><span>${k==='tower'?(B.rate*lv).toFixed(2):fmt(B.rate*lv)} ${B.u} pro Stunde</span><span>Lager: 12 Stunden</span></div>`:
      `<div class="rw"><span>Bonus auf Seltenheit beim Schmieden: +${(lv-1)*3}</span></div>`}
    <div class="acts">${B.rate?`<button class="btn" data-a="col" type="button" ${amt>=1?'':'disabled'}>Einsammeln</button>`:'<button class="btn" data-a="open" type="button">Schmiede öffnen</button>'}
      <button class="btn alt" data-a="up" type="button" ${maxed||save.gold<cost?'disabled':''}>${maxed?'Max. Stufe':`Ausbauen · <i class="coin"></i>${fmt(cost)}`}</button><button class="btn alt" data-a="x" type="button">Zurück</button></div>`,
    {col:()=>{const u=collect(k);closeModal();renderVil();if(u)info('Eingesammelt',`+${fmt(u)} ${B.u}${k==='hall'?' für jedes Teammitglied':''}`)},
     open:()=>{closeModal();show('vGear')},
     up:()=>{if(save.gold<cost||maxed)return;if(B.rate)collect(k);save.gold-=cost;save.vil[k]++;store();updGems();tone(400,.3,'square',.04,800);openBuilding(k);renderVil()}})}

/* Login-Bonus */
/* 30-Tage-Login-Brett (Patch 4.60, §111): Regeln in loginboard.js (LGB), hier nur Anzeige, Abholen und Speichern. Spielstand: das Feld save.login mit {day, last} wie bisher. */
let lgbRw='';   /* Belohnung der gerade erfolgten Abholung, wird einmal direkt danach gezeigt (früher als HTML im Spielstand: save.login.lastRw) */
const lgbOK=()=>LGB.state(save.login,today()).can;
const lgbHeal=()=>{if(LGB.heal(save.login,today()))store()};   /* Abholtag weit in der Zukunft (Uhr-Fehler, bearbeiteter Spielstand) auf heute begrenzen, §111 */
function lgbGrant(r){const Rw={gems:r.gems||0,gold:r.gold||0,star:r.star||0,book:r.book||0,ess:{},items:[],lines:[]};
  if(r.ess)for(let i=0;i<r.ess;i++){const e=pickA(ELS);Rw.ess[e]=(Rw.ess[e]||0)+1}if(r.bag){Rw.bag={};for(const k in r.bag)Rw.bag[k]=r.bag[k]}if(r.akern)Rw.akern=r.akern;
  if(r.item)Rw.items.push(makeItem(Math.max(60,save.cleared),r.item,0));
  if(r.hero){Rw.hero=pickA(BYR[Math.min(5,r.hero)]);Rw.heroTier=Math.min(SUMMON_MAX,r.hero)}   /* nur Standard-Helden (BYR ohne cat): kein Turm-Held, Turm-Hürden bleiben (§110) */
  return Rw}
function lgbClaim(){const L=save.login,c=LGB.claim(L,today());if(!c)return false;
  L.day=c.day;L.last=c.last;const Rw=lgbGrant(c.reward);grant(Rw);store();updGems();updBadges();   /* day/last vor grant: ein zweiter Tipp findet den Tag schon abgeholt; store() sofort: Neuladen holt nichts doppelt */
  lgbRw=(c.ms?`<p class="lgbmsg">★ Meilenstein Tag ${c.day}: ${LGB.MSN[c.day]}</p>`:'')+(c.cycleEnd?`<p class="lgbmsg end">✦ Zyklus abgeschlossen: alle 30 Tage abgeholt! Ab morgen beginnt das Brett wieder bei Tag 1.</p>`:'')+(c.newCycle?'<p class="lgbmsg end">✦ Neuer Zyklus: Das Brett beginnt wieder bei Tag 1.</p>':'')+rewardHTML(Rw);
  return true}
function lgbCell(i,st){const d=i+1,r=LGB.R[i],m=LGB.main(r),got=d<=st.shown,now=st.can&&d===st.next,ms=LGB.isMs(d);
  const ic=m[0]==='gems'?'<i class="gem"></i>':m[0]==='gold'?'<i class="coin"></i>':m[0]==='ess'?'<i class="edot" style="--ec:#9a7cff"></i>':
    ({hero:'🦸',item:'⚔',akern:'◆',book:'📖',star:'✦',bag_kris:'💠',bag_tHP:'❤',bag_tATK:'🗡',bag_tDEF:'🛡'})[m[0]]||'✦';
  const lab=`Tag ${d}${ms?' (Meilenstein)':''}: ${esc(LGB.text(r))}${got?' (abgeholt)':now?' (heute abholbar)':''}`;
  return`<div class="lgc${got?' got':now?' now':' fut'}${ms?' ms':''}" role="listitem" data-a="cell" data-d="${d}" title="${lab}" aria-label="${lab}"><b>${d}</b><span class="lgi">${ic}</span><em>${m[1]}</em>${got?'<i class="lgk" aria-hidden="true">✓</i>':''}</div>`}
function showLogin(auto){lgbHeal();const L=save.login,st=LGB.state(L,today());if(auto&&!st.can)return false;const rw=lgbRw;lgbRw='';
  const todayR=st.can?LGB.R[st.next-1]:null,nm=st.nextMs,shown=st.shown;
  const head=st.can?`Heute: <b>Tag ${st.next}</b> · ${esc(LGB.text(todayR))}`:st.back?'Die Geräte-Uhr steht vor deiner letzten Abholung. Abgeholte Tage bleiben abgeholt.':st.done?'Zyklus abgeschlossen (30/30). Morgen beginnt das Brett wieder bei Tag 1.':`Heute abgeholt · morgen Tag ${st.next}`;
  modal(`<h2>${ico('🎁','h')} Login-Brett</h2><p class="sub lgbs">${shown}/${LGB.CFG.days} abgeholt · nächster Meilenstein Tag ${nm} (${esc(LGB.MSN[nm])})</p>${rw}
    <div class="lgb" role="list" aria-label="30-Tage-Login-Brett">${LGB.R.map((r,i)=>lgbCell(i,st)).join('')}</div>
    <p class="lgbh">${head}</p><p class="mut small lgbn">Verpasste Tage verfallen nicht: Jeder neue Kalendertag schaltet den nächsten Tag frei. ★ = Meilenstein (Tag 7, 14, 21, 30).</p>
    <div class="acts stick">${st.can?'<button class="btn" data-a="claim" type="button">Abholen</button>':rw?'<button class="btn" type="button" disabled>Abgeholt ✓</button>':''}<button class="btn ghost" data-a="x" type="button"${st.can?'':' data-focus'}>${st.can?'Später':'OK'}</button></div>`,
    {claim:()=>{lgbClaim();showLogin(false)},   /* nach dem Abholen bleibt die Tastenreihe gleich („Abgeholt ✓“ an der Stelle von „Abholen“): ein schneller zweiter Tipp schließt nichts */
     cell:b=>{const d=+b.dataset.d,h=$('sheet').querySelector('.lgbh');if(h&&d>=1&&d<=LGB.CFG.days)h.innerHTML=`Tag ${d}${LGB.isMs(d)?` ★ ${esc(LGB.MSN[d])}`:''}: ${esc(LGB.text(LGB.R[d-1]))}`}});   /* Antippen eines Feldes zeigt seine Belohnung (Tooltips gibt es auf dem Handy nicht), ohne Neuaufbau */return true}   /* nach dem Abholen dasselbe Fenster neu: Feld abgehakt, Taste weg (Mehrfach-Tipp ohne Wirkung) */

/* Missionen */
/* Wochenzähler: wie bisher bei jedem Wochenwechsel geleert (Missionen unverändert). Die Zähler des Sternenstaub-Ladens ('$…', §112) trägt
   SHOPX.carry immer weiter; ob sie gelten, entscheidet SHOPX.live nach ihrer Woche ('$w'). Kein Zähler als Liste oder Text: eine Liste verlöre beim Speichern ihre Schlüssel. */
const MISK=Object.freeze(['dc','wc','dcl','wcl']);
const misObj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
function misState(){const m=save.mis;if(m.d!==today()){m.d=today();m.dc={};m.dcl={}}if(m.w!==weekNo()){const o=m.wc;m.w=weekNo();m.wc=typeof SHOPX!=='undefined'?SHOPX.carry(o):{};m.wcl={}}for(const q of MISK)if(!misObj(m[q]))m[q]={};return m}
function misBump(k,n){const m=misState();m.dc[k]=(m.dc[k]||0)+n;m.wc[k]=(m.wc[k]||0)+n}
const rwTxt=x=>x.gems?`<i class="gem"></i>${x.gems}`:x.gold?`<i class="coin"></i>${fmt(x.gold)}`:x.ess?`${x.ess} Essenzen`:x.star?`✦ ${x.star}`:x.book?`📖 ${x.book}`:'';
function openMissions(){const m=misState(),row=(x,i,c,cl,w)=>{const v=Math.min(x.v,c[x.k]||0),done=v>=x.v;
    return`<div class="mis ${cl[i]?'cl':''}"><span><b>${x.n}</b><i class="pb"><i style="width:${v/x.v*100}%"></i></i><small>${v}/${x.v} · ${rwTxt(x)}</small></span>${cl[i]?'<em>✓</em>':`<button class="btn sm" data-a="c" data-i="${i}" data-w="${w}" type="button" ${done?'':'disabled'}>Abholen</button>`}</div>`};
  modal(`<h2>Missionen</h2><p class="sub">Täglich neu um Mitternacht, wöchentlich am Montag.</p><h3 class="mh">Heute</h3>${MISD.map((x,i)=>row(x,i,m.dc,m.dcl,0)).join('')}
    <h3 class="mh">Diese Woche</h3>${MISW.map((x,i)=>row(x,i,m.wc,m.wcl,1)).join('')}<div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {c:b=>{const w=+b.dataset.w,i=+b.dataset.i,x=(w?MISW:MISD)[i],cl=w?m.wcl:m.dcl;if(cl[i])return;cl[i]=1;const Rw={gems:x.gems||0,gold:x.gold||0,star:x.star||0,book:x.book||0,ess:{},items:[],lines:[]};
      if(x.ess)for(let j=0;j<x.ess;j++){const e=pickA(ELS);Rw.ess[e]=(Rw.ess[e]||0)+1}grant(Rw);store();updGems();SFX.coin();openMissions();if(view==='vAdv')renderAdv()}})}

/* Erfolge */
function achVal(k){if(k==='cleared')return save.cleared;if(k==='owned')return Object.keys(save.owned).length;if(k==='tower')return save.tower;if(k==='arena')return save.arena.win;
  if(k==='max7')return Object.keys(save.owned).filter(id=>effR(HEROES[id])>=7).length;return save.stat[k]||0}
function checkAch(){updBadges()}
function openAch(){modal(`<h2>Erfolge</h2><p class="sub">Jeder Erfolg bringt Juwelen und einen Titel. Aktueller Titel: <b style="color:#fff">${esc(save.title||'Beschwörer')}</b></p>
  ${ACH.map((a,i)=>{const v=Math.min(a[3],achVal(a[2])),done=v>=a[3];return`<div class="mis ${save.ach[i]?'cl':''}"><span><b>${a[0]}</b><i class="pb"><i style="width:${v/a[3]*100}%"></i></i><small>${a[1]} · ${v}/${a[3]} · <i class="gem"></i>${a[4]}</small></span>
    ${save.ach[i]?`<button class="btn sm alt" data-a="t" data-i="${i}" type="button">Titel</button>`:`<button class="btn sm" data-a="c" data-i="${i}" type="button" ${done?'':'disabled'}>Abholen</button>`}</div>`}).join('')}
  <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
  {c:b=>{const i=+b.dataset.i,a=ACH[i];if(save.ach[i]||achVal(a[2])<a[3])return;save.ach[i]=1;save.gems+=a[4];save.title=a[0];store();updGems();SFX.win();openAch();if(view==='vAdv')renderAdv()},
   t:b=>{save.title=ACH[+b.dataset.i][0];store();openAch();if(view==='vAdv')renderAdv()}})}

/* Lexikon */
let dexF='alle';
/* Porträts erst zeichnen, wenn sie sichtbar werden (566+ Helden auf einmal hängen das Handy) */
const PXL='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
/* Porträts, die sichtbar werden, werden nicht alle auf einmal, sondern mit Zeitbudget pro Bild erzeugt (sonst blockiert ein Bild 0,5 s). */
const LPQ=[];let LPT=0;
function lazyPump(){LPT=0;const t0=performance.now();
  while(LPQ.length){const im=LPQ.shift();if(!im.isConnected||!(im.dataset.p||im.dataset.fo))continue;
    if(im.dataset.fo){const t=im.dataset.fo;delete im.dataset.fo;try{im.src=foeURL(t)}catch(e){}if(performance.now()-t0>=9)break;continue}   /* Gegner-Lexikon (§99): Bild erst beim Sichtbarwerden */
    const h=HEROES[+im.dataset.p],ev=im.dataset.e;delete im.dataset.p;try{im.src=portraitURL(ev!=null&&ev!==''?formOf(h,+ev):h)}catch(e){}
    if(performance.now()-t0>=9)break}
  if(LPQ.length)LPT=requestAnimationFrame(lazyPump)}
function lazyPortraits(root,viewport){if(!root)return;const imgs=[...root.querySelectorAll('img[data-p],img[data-fo]')].filter(im=>!im._o);if(!imgs.length)return;imgs.forEach(im=>{im._o=1});
  /* data-e (Entwicklungsstufe) gesetzt = Porträt der entwickelten Form (Sammlung); sonst Grundform (Lexikon) */
  const load=im=>{LPQ.push(im);if(!LPT)LPT=requestAnimationFrame(lazyPump)};
  if(!('IntersectionObserver' in window)){imgs.forEach(load);return}
  const io=root._io||(root._io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){io.unobserve(e.target);load(e.target)}},{root:viewport?null:root,rootMargin:'160px'}));
  imgs.forEach(im=>io.observe(im))}
/* Lexikon als Kodex (UI-Paket A, §99): ein Fenster mit drei Reitern (Helden, Gegner, Elementrad), Detailansichten mit Zurück.
   Nur Anzeige: ändert nichts am Spielstand, Bilder erst beim Sichtbarwerden (lazyPortraits, data-p / data-fo). */
function cdxCounts(){return{h:[Object.keys(save.dex).filter(i=>HEROES[i]&&!HEROES[i].cat).length,MODES.NSTD],f:[Object.keys(save.fdex).filter(k=>FOES[k]&&save.fdex[k]>0).length,Object.keys(FOES).length]}}
const cdxActs=o=>Object.assign({th:()=>openDex(),tf:()=>openFDex(),tw:()=>openWheel()},o);
const cdxWrap=(tab,body,acts)=>{modal(`<div class="cdx">${UIA.cdxHead(tab,cdxCounts())}${body}</div><div class="acts stick"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,cdxActs(acts));
  /* Fokus bleibt auf dem gewählten Reiter (modal() setzt ihn sonst auf den ersten Knopf = „Helden“) */
  const sel=$('sheet').querySelector('[role=tab][aria-selected=true]');if(sel)try{sel.focus({preventScroll:true})}catch(e){}};
function openDex(){const list=HEROES.filter(h=>dexF==='alle'?!h.cat:dexF==='sonder'?SND.isSonder(h):dexF==='turm'?h.cat==='turm':h.el===dexF&&!h.cat);
  cdxWrap('h',`<p class="sub">${dexF==='sonder'?`Sonder ${Object.keys(save.dex).filter(i=>SND.isSonder(HEROES[i])).length}/${SND.list().length} · `:''}${dexF==='turm'?`Turm-Helden kommen nicht aus dem Tor, sondern einmalig aus dem Endlosen Turm (${HEROES.filter(h=>h.cat==='turm').map(h=>`${esc(h.name)} ab Etage ${(RST.giftOf(h)||{}).from||'?'}`).join(', ')}). `:''}Unbekannte Helden erscheinen als Schatten. Tippe einen entdeckten Helden für seine Akte.</p>
    <div class="chips">${['alle',...ELS,...(HEROES.some(h=>h.cat==='turm')?['turm']:[])].map(e=>`<button type="button" data-a="f" data-f="${e}" class="${dexF===e?'on':''}">${e==='alle'?'Alle':e==='sonder'?'Sonder':e==='turm'?'🗼 Turm':`<i class="edot" style="--ec:${ELEM[e].c}"></i>${ELEM[e].n}`}</button>`).join('')}</div>
    <div class="grid dgrid"></div>`,
    {f:b=>{dexF=b.dataset.f;openDex()},h:b=>{const h=HEROES[+b.dataset.h];if(save.dex[h.id])showDex(h,true)}});
  /* Kacheln in Etappen einfügen, damit das Öffnen nicht ein Bild lang blockiert */
  fillChunked($('sheet').querySelector('.dgrid'),list.map(h=>{const s=save.dex[h.id];return`<button class="tile${s?'':' unk'}" type="button" data-a="h" data-h="${h.id}" style="--rc:${s?RAR[h.r].c:'#333'}"><img src="${PXL}" data-p="${h.id}" alt=""><span class="st">${s?stars(h.r):'?'}</span><span class="tn">${s?esc(h.name):'???'}</span></button>`}))}
function showDex(h,fromDex){const top=formOf(h,maxEv(h)),E=ELEM[h.el],sd=soulOf(h);
  modal(`<div class="cdx det"><span class="cdxk">Kodex · Heldenakte</span><h2>${esc(h.name)}</h2>${h.epi?`<p class="sub">${esc(h.epi)}</p>`:''}
    <div class="cchips"><span style="--ec:${E.c}"><i class="edot" style="--ec:${E.c}"></i>${E.n}</span><span>${WK[h.w].n}</span><span>${SND.isSonder(h)?'Sonder · '+SND.archName(h):ROLEN[h.role]}</span><span><b style="color:${RAR[h.r].c}">${stars(h.r)}</b> bis <b style="color:${RAR[top.r].c}">${stars(top.r)}</b></span>${h.ex?'<span>Event-Held</span>':''}</div>
    <div class="evo2 cevo" style="--ec:${E.c}"><figure><img src="${portraitURL(h,true)}" alt="Grundform"><figcaption>Grundform</figcaption></figure><span>➜</span><figure><img src="${portraitURL(top,true)}" alt="Höchste Form"><figcaption>Höchste Form</figcaption></figure></div>
    ${UIA.cdl([['Kunst: '+esc(h.art.n),artDesc(h)],['Anführer',leadDesc(h)],['Seelenband: '+sd.n,sd.d],['Grundwerte',`HP ${h.hp} · ANG ${h.atk} · VER ${h.def}`]])}</div>
    <div class="acts stick">${save.owned[h.id]?'<button class="btn" data-a="see" type="button">Zum Helden</button>':''}${fromDex?'<button class="btn alt" data-a="back" type="button">‹ Lexikon</button>':''}<button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {see:()=>openDetail(h),back:()=>openDex()})}
const FCACHE=new Map();
function foeURL(t){if(typeof SBOSS!=='undefined'&&SBOSS.has(t)&&SBOSS.DEF[t].spr.single)return SBOSS.DEF[t].spr.src;   /* Bild-Bosse: Bilddatei direkt, keine Leinwand */
  if(FCACHE.has(t))return FCACHE.get(t);const S=150,cv=document.createElement('canvas');cv.width=cv.height=S;const c=cv.getContext('2d'),B=FOES[t],el=t==='glim'?'licht':'schatten';
  const g=c.createRadialGradient(S/2,S/2,4,S/2,S/2,S*.7);g.addColorStop(0,'#3a3a5a');g.addColorStop(1,'#101020');c.fillStyle=g;c.fillRect(0,0,S,S);
  drawFoe(c,{type:t,el,alpha:1,flash:0,i:0,r:B.r},S/2,S*.86,S/(B.r*2.6),1);const u=cv.toDataURL();if(!(typeof SBR!=='undefined'&&SBR.has(t)&&!SBR.ready(t)))FCACHE.set(t,u);return u}   /* Sprite-Boss erst nach dem Laden zwischenspeichern */
/* Gegner: Bilddatei oder schon erzeugtes Porträt sofort, sonst Platzhalter und erst beim Sichtbarwerden zeichnen (data-fo) */
const foeImg=t=>{const u=typeof SBOSS!=='undefined'&&SBOSS.has(t)&&SBOSS.DEF[t].spr.single?SBOSS.DEF[t].spr.src:FCACHE.get(t);return u?`<img src="${u}" alt="" loading="lazy">`:`<img src="${PXL}" data-fo="${t}" alt="">`};
const foeName=t=>FOES[t].nf||FOES[t].n[0].toUpperCase()+FOES[t].n.slice(1);
function openFDex(){
  cdxWrap('f',`<p class="sub">Was du besiegt hast, wird hier festgehalten. Tippe einen Eintrag für die Akte.</p>
  <div class="ilist">${Object.keys(FOES).map(t=>{const k=save.fdex[t]||0;return k?`<button type="button" class="irow fd" data-a="fo" data-t="${t}">${foeImg(t)}<span><b>${esc(foeName(t))}</b><small>${FLORE[t]||''}</small></span><em>${fmt(k)}×</em></button>`:`<div class="irow fd unk">${foeImg(t)}<span><b>???</b><small>Noch nicht besiegt</small></span></div>`}).join('')}</div>`,
  {fo:b=>showFoe(b.dataset.t)});
  lazyPortraits($('sheet').querySelector('.ilist'))}
function showFoe(t){const F=FOES[t],k=save.fdex[t]||0;if(!F||!k)return;
  modal(`<div class="cdx det"><span class="cdxk">Kodex · Gegnerakte</span><h2>${esc(foeName(t))}</h2><p class="sub">${fmt(k)}× besiegt</p>
    <div class="cfoe"><img src="${foeURL(t)}" alt=""></div>
    ${UIA.cdl([['Überlieferung',FLORE[t]||'Über dieses Wesen ist wenig bekannt.'],].concat(F.hp!=null?[['Grundwerte',`HP ${F.hp} · ANG ${F.atk} · VER ${F.def}`]]:[]))}</div>
    <div class="acts stick"><button class="btn alt" data-a="back" type="button">‹ Lexikon</button><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {back:()=>openFDex()})}

/* Spielstand-Code */
async function packSave(){const j=JSON.stringify(save);
  if(window.CompressionStream){try{const z=new Blob([j]).stream().pipeThrough(new CompressionStream('deflate-raw'));const u=new Uint8Array(await new Response(z).arrayBuffer());
    let b='';for(let i=0;i<u.length;i+=8192)b+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return'AK2'+btoa(b)}catch(e){}}
  return btoa(unescape(encodeURIComponent(j)))}
const SAVE_MAX=3e6,UKEY=SKEY+'-undo';
const saveErr=(code)=>{const e=new Error(code);e.code=code;return e};
async function unpackSave(t){t=String(t||'');if(!t.trim())throw saveErr('EMPTY');if(t.length>SAVE_MAX)throw saveErr('TOOBIG');
  t=t.replace(/\s+/g,'');const m=t.match(/AK2[A-Za-z0-9+/=_-]+/);const z=!!m;t=z?m[0].slice(3):t;
  t=t.replace(/-/g,'+').replace(/_/g,'/').replace(/[^A-Za-z0-9+/]/g,'');if(t.length<40)throw saveErr('TRUNC');while(t.length%4)t+='=';
  let bin;try{bin=atob(t)}catch(e){throw saveErr('FORMAT')}
  let txt;
  if(z){if(!window.DecompressionStream)throw saveErr('NOSUPPORT');
    try{const u=Uint8Array.from(bin,c=>c.charCodeAt(0));const d=new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'));txt=await new Response(d).text()}catch(e){throw saveErr('TRUNC')}}
  else{try{txt=decodeURIComponent(escape(bin))}catch(e){throw saveErr('FORMAT')}}
  let o;try{o=JSON.parse(txt)}catch(e){throw saveErr('JSON')}
  if(!o||typeof o!=='object'||Array.isArray(o))throw saveErr('INVALID');return o}
const SAVE_MSG={EMPTY:'Bitte füge zuerst deinen Code in das untere Feld ein.',TOOBIG:'Der eingefügte Text ist viel zu lang für einen Spielstand-Code. Bitte nur den Code einfügen.',
  TRUNC:'Der Code ist unvollständig oder beschädigt. Bitte den ganzen Code kopieren, am besten mit dem Knopf „Kopieren“.',FORMAT:'Das sieht nicht wie ein Spielstand-Code aus. Er besteht nur aus Buchstaben, Ziffern und + / =.',
  JSON:'Der Code lässt sich nicht lesen (beschädigt). Bitte erneut kopieren und einfügen.',NOSUPPORT:'Dieses Gerät kann den Code nicht entpacken. Bitte „Android System WebView“ aktualisieren oder den Code auf einem neueren Gerät laden.',
  INVALID:'Der Code enthält keinen gültigen Spielstand (keine Helden oder kein Team).'};
/* Atomar laden: bei jedem Fehler bleibt der bisherige Stand unverändert, vorher wird eine Rückgängig-Kopie angelegt */
function applySave(s){const prev=save;let undo=null;try{undo=JSON.stringify(prev)}catch(e){}
  try{save=s;repairSave();const j=JSON.stringify(save);if(undo){try{localStorage.setItem(UKEY,undo)}catch(e){}}
    localStorage.setItem(SKEY,j);try{localStorage.setItem(BKEY,j)}catch(e){}try{localStorage.removeItem(IKEY)}catch(e){}
    mapReg=Math.min(REGIONS.length-1,Math.floor(save.cleared/PER));return true}
  catch(e){save=prev;throw e}}
async function openSaveCode(){store();let code='';try{code=await packSave()}catch(e){code=btoa(unescape(encodeURIComponent(JSON.stringify(save))))}
  modal(`<h2>Spielstand-Code</h2><p class="sub">Tippe auf „Kopieren“ und speichere den Code, z.&nbsp;B. in einer Notiz oder als Nachricht an dich selbst. Auf einem anderen Gerät fügst du ihn unten ein. (${code.length} Zeichen · Build ${window.AE_BUILD||'Web'})</p>
    <textarea id="scOut" class="code" readonly>${code}</textarea><div class="acts" style="margin-top:6px"><button class="btn sm" data-a="copy" type="button">Kopieren</button></div>
    <textarea id="scIn" class="code" placeholder="Code hier einfügen …"></textarea>
    <div class="acts"><button class="btn sm alt" data-a="paste" type="button">Einfügen</button><button class="btn alt" data-a="load" type="button">Code laden</button>${(()=>{try{return localStorage.getItem(UKEY)?'<button class="btn sm alt" data-a="undo" type="button">Vorherigen Stand wiederherstellen</button>':''}catch(e){return''}})()}<button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {copy:b=>{const t=$('scOut');t.removeAttribute('readonly');t.select();t.setSelectionRange(0,t.value.length);let ok=false;try{ok=document.execCommand('copy')}catch(e){}t.setAttribute('readonly','');
       const done=()=>b.textContent='Kopiert!';if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(code).then(done,()=>{ok?done():b.textContent='Bitte markieren & kopieren'});else ok?done():b.textContent='Bitte markieren & kopieren'},
     undo:()=>{let p=null;try{p=JSON.parse(localStorage.getItem(UKEY))}catch(e){}
       if(!validSave(p)){info('Nicht möglich','Der vorherige Stand ist nicht mehr lesbar.');return}
       try{applySave(p);try{localStorage.removeItem(UKEY)}catch(e){}closeModal();show('vHome');info('Wiederhergestellt ✔','Der vorherige Spielstand ist wieder aktiv (Stufe '+save.cleared+').')}catch(e){info('Nicht möglich','Dein jetziger Stand blieb unverändert.')}},
     paste:async()=>{try{const t=await navigator.clipboard.readText();if(t)$('scIn').value=t}catch(e){info('Einfügen','Bitte lange in das Feld tippen und „Einfügen“ wählen.')}},
     load:async()=>{const raw=$('scIn').value;let s=null,code='TRUNC';try{s=await unpackSave(raw)}catch(e){code=e&&e.code||'TRUNC';s=null}
       if(s&&!validSave(s)){code='INVALID';s=null}
       if(!s){info('Ungültiger Code',(SAVE_MSG[code]||SAVE_MSG.TRUNC)+(code==='TRUNC'?' (eingefügt: '+raw.replace(/\s+/g,'').length+' Zeichen)':''));return}
       modal(`<h2>Spielstand laden?</h2><p class="sub">Der aktuelle Fortschritt auf diesem Gerät wird ersetzt (Stufe ${s.cleared||0}, ${Object.keys(s.owned).length} Helden).</p><div class="acts"><button class="btn" data-a="y" type="button">Laden</button><button class="btn alt" data-a="x" type="button">Abbrechen</button></div>`,
         {y:()=>{try{applySave(s);closeModal();show('vHome');
           info('Spielstand geladen ✔','Stufe '+save.cleared+' · '+Object.keys(save.owned).length+' Helden · '+fmt(save.gems)+' Juwelen. Viel Spaß! Den vorherigen Stand findest du unter „Spielstand sichern“ → „Vorherigen Stand wiederherstellen“.')}
         catch(e){info('Laden nicht möglich','Dein bisheriger Spielstand blieb unverändert. '+(e&&e.name==='QuotaExceededError'?'Der Speicher des Geräts ist voll.':'Grund: '+esc(String(e&&e.message||e))))}}})}})}

/* Sternenstaub-Laden */
function openShop(){const it=[['h5','5★-Held nach Wahl',300],['h4','4★-Held nach Wahl',120],['book','Kunstbuch (Kunst-Stufe +1)',40],['ess','10 Essenzen nach Wahl',30],['gems','5 Juwelen',50]];
  modal(`<h2>Sternenstaub-Laden</h2><p class="sub">Jede Beschwörung gibt Sternenstaub. Du hast <b class="nw" style="color:#fff">✦ ${save.star}</b> und <b class="nw"><i class="coin"></i>${fmt(save.gold)}</b>.</p>
    <div class="ilist shopl">${it.map(([k,n,c])=>`<button class="irow" type="button" data-a="b" data-k="${k}" ${save.star<c?'disabled':''}><span><b>${n}</b><small>✦ ${c}</small></span>${save.star<c?`<em class="lackn">fehlt ✦ ${UID.lack(save.star,c)}</em>`:''}</button>`).join('')}
      <button class="irow" type="button" data-a="g" ${save.gold<4000?'disabled':''}><span><b>8 Essenzen nach Wahl</b><small><i class="coin"></i>4.000</small></span>${save.gold<4000?`<em class="lackn">fehlt ${fmt(UID.lack(save.gold,4000))}</em>`:''}</button></div>
    ${shxHTML()}${typeof AEUV!=='undefined'?AEUV.shopRow():''}
    <div class="acts stick"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {aeau:()=>AEUV.auras('shop'),w:b=>shxOpen(b.dataset.k),b:b=>{const [k,,c]=it.find(x=>x[0]===b.dataset.k);if(save.star<c)return;
      if(k==='h5'||k==='h4')return pickHero(k==='h5'?5:4,c);if(k==='ess')return pickEss(10,()=>{save.star-=c});
      save.star-=c;if(k==='book')save.books++;if(k==='gems')save.gems+=5;store();updGems();SFX.coin();openShop();renderSummon()},
     g:()=>{if(save.gold<4000)return;pickEss(8,()=>{save.gold-=4000})}})}
/* Wochen-Angebote (Patch 4.61, §112): Regeln in shopx.js (SHOPX), Zähler im Wochenzähler der Missionen (misState().wc, Schlüssel '$'+k).
   Ablauf: Zeile → Bestätigung (beim Helden erst die Wahl) → shxBuy prüft erneut, zieht ab, zählt, vergibt über grant() und speichert in einem Zug. */
function shxCtx(){const L=typeof LGB!=='undefined'?LGB.state(save.login,today()):null;let ev14=false;
  for(const id in save.owned){const h=HEROES[id];if(h&&effR(h)>=14){ev14=true;break}}
  return{week:weekNo(),star:save.star,cleared:save.cleared,best:save.twr&&save.twr.best||0,ev14,items:save.items.length,back:!!(L&&L.back)}}
function shxWhy(s,st){return st.lock||(st.left?'':'diese Woche gekauft')||(st.lack?`fehlt ✦ ${st.lack}`:'')}
function shxHTML(){const x=shxCtx(),wc=misState().wc;
  return`<div class="shxh"><b>Wochen-Angebote</b><small>Limits erneuern sich jede Woche</small></div><div class="ilist shx">${SHOPX.SLOTS.map(s=>{const st=SHOPX.state(s,x,wc),why=shxWhy(s,st);
    const lab=`${s.n}, ✦ ${s.c}, noch ${st.left} von ${s.cap} diese Woche${why?', '+why:''}`;
    return`<button class="irow shxr${st.left?'':' out'}${st.lock?' lk':''}" type="button" data-a="w" data-k="${s.k}" ${st.can?'':'disabled'} aria-label="${esc(lab)}"><span class="shxi" aria-hidden="true">${s.ic}</span><span class="shxt"><b>${s.n}</b><small>✦ ${s.c} · <i class="shxc">noch ${st.left}/${s.cap}</i></small>${why?`<em class="shxw">${why}</em>`:''}</span></button>`}).join('')}</div>`}
function shxBuy(k,hid){const m=misState(),b=SHOPX.buy(k,shxCtx(),m.wc);if(!b)return null;let h=null;
  if(b.give.hero){h=HEROES[hid];if(!SHOPX.heroOk(h)||BYR[5].indexOf(h)<0)return null}   /* nur Standard-Helden: kein Turm-Held (§110) */
  if(b.fresh)for(const q in m.wc)if(q.charAt(0)===SHOPX.CFG.key)delete m.wc[q];   /* Kauf in einer späteren Woche: alte Laden-Zähler verwerfen */
  save.star-=b.cost;m.wc[b.key]=b.used;   /* zuerst abziehen und zählen: ein zweiter Aufruf findet das Limit schon erreicht (Leitplanken-Ausnahme §112) */
  m.wc[SHOPX.CFG.wk]=b.week;   /* Woche der Zähler: bis dahin gelten sie auch bei zurückgestellter Uhr */
  const Rw={gems:0,gold:0,star:0,book:0,ess:{},items:[],lines:[]};
  if(b.give.bag){Rw.bag={};for(const q in b.give.bag)Rw.bag[q]=b.give.bag[q]}if(b.give.akern)Rw.akern=b.give.akern;
  if(b.give.item)Rw.items.push(makeItem(Math.max(60,save.cleared),b.give.item,0));
  if(h){Rw.hero=h;Rw.heroTier=Math.min(SUMMON_MAX,b.give.hero)}
  grant(Rw);store();updGems();renderSummon();return Rw}
/* Tipp-Sperre: im Kaufablauf liegt die nächste Taste oft unter dem Finger. Tipps (und Enter) auf einen Bildschirm des Ablaufs zählen erst
   SHOPX.CFG.tapMs nach dem Öffnen; davor verwirft ein Klick-Filter vor dem Fenster-Handler sie. Unsichtbar (kein Grau-Blitz), gilt nur für genau
   diesen Fensterinhalt (ein neues Fenster ersetzt ihn). */
const SHXL={el:null,t:0};
$('sheet').addEventListener('click',e=>{const sh=$('sheet');if(SHXL.el&&SHXL.el===sh.firstElementChild&&performance.now()<SHXL.t){e.stopPropagation();e.preventDefault()}},true);
function shxLock(){SHXL.el=$('sheet').firstElementChild;SHXL.t=performance.now()+SHOPX.CFG.tapMs}
/* zurück in den Laden: gesperrt, bei den Wochen-Angeboten und mit Fokus auf „Schließen“ (Enter kauft dort nichts) */
function shxBack(){openShop();shxLock();const sh=$('sheet'),hd=sh.querySelector('.shxh'),x=sh.querySelector('[data-a="x"]');
  if(hd)sh.scrollTop+=hd.getBoundingClientRect().top-sh.getBoundingClientRect().top;if(x)x.focus({preventScroll:true})}   /* bei den Wochen-Angeboten: unter dem Finger liegen keine Sofortkauf-Zeilen */
function shxDone(s,Rw){SFX.coin();modal(`<h2>Gekauft ✓</h2><p class="sub">${esc(s.n)} für ✦ ${s.c}. Du hast noch <b class="nw" style="color:#fff">✦ ${save.star}</b>.</p>${rewardHTML(Rw)}
  <div class="acts"><button class="btn" data-a="back" type="button">Weiter einkaufen</button><button class="btn alt" data-a="x" type="button" data-focus>Schließen</button></div>`,{back:shxBack});shxLock()}
function shxFail(s){const st=SHOPX.state(s,shxCtx(),misState().wc);modal(`<h2>Nicht möglich</h2><p class="sub">${esc(s.n)}: ${esc(shxWhy(s,st)||'nicht verfügbar')}.</p><div class="acts"><button class="btn alt" data-a="back" type="button" data-focus>Zurück</button></div>`,{back:shxBack});shxLock()}
function shxConfirm(s,h){const st=SHOPX.state(s,shxCtx(),misState().wc);if(!st.can)return shxFail(s);
  const what=h?`${esc(h.name)} auf ${s.give.hero}★`:esc(s.n);let used=false;   /* der Handler kauft höchstens einmal */
  modal(`<h2>Kaufen?</h2><p class="sub">${what} für <b class="nw" style="color:#fff">✦ ${s.c}</b>. Danach noch ${st.left-1}/${s.cap} diese Woche, du behältst ✦ ${save.star-s.c}.</p>${h&&save.owned[h.id]?'<p class="sub">Besitzt du ihn schon, steigt er auf diese Stufe (falls niedriger) und zählt als Doppelter.</p>':''}
    <div class="acts stick"><button class="btn" data-a="ok" type="button">Kaufen</button><button class="btn alt" data-a="back" type="button" data-focus>Zurück</button></div>`,
    {back:h?()=>shxHero(s):shxBack,ok:()=>{if(used||performance.now()-t0<SHOPX.CFG.tapMs)return;used=true;const Rw=shxBuy(s.k,h?h.id:-1);if(!Rw)return shxFail(s);shxDone(s,Rw)}});
  const t0=performance.now();shxLock()}   /* Zeitprüfung zusätzlich im Handler (auch für Aufrufe ohne Tipp) */
function shxHero(s){const r=s.give.hero;modal(`<h2>${r}★-Held wählen</h2><p class="sub">Wochen-Angebot, kostet ✦ ${s.c}. Nur Helden aus dem Aethertor.</p>
  <div class="grid dgrid pick">${BYR[5].filter(SHOPX.heroOk).map(h=>`<button class="tile" type="button" data-a="p" data-h="${h.id}" style="--rc:${RAR[r].c}"><img src="${PXL}" data-p="${h.id}" alt=""><span class="st pel" style="--ec:${ELEM[h.el].c}"><i class="edot" style="--ec:${ELEM[h.el].c}"></i>${ELEM[h.el].n}</span><span class="tn">${esc(h.name)}</span>${save.owned[h.id]?'<span class="tm">Hast du</span>':''}</button>`).join('')}</div>
  <div class="acts stick"><button class="btn alt" data-a="back" type="button" data-focus>Zurück</button></div>`,
  {back:shxBack,p:b=>shxConfirm(s,HEROES[+b.dataset.h])});shxLock();lazyPortraits($('sheet').querySelector('.dgrid'))}
function shxOpen(k){const s=SHOPX.byK(k);if(!s)return;const st=SHOPX.state(s,shxCtx(),misState().wc);if(!st.can)return shxFail(s);
  if(s.give.hero)return shxHero(s);shxConfirm(s,null)}
function pickHero(r,c){modal(`<h2>${r}★-Held wählen</h2><p class="sub">Kostet ✦ ${c}. Besitzt du ihn schon, erwacht er.</p>
  <div class="grid dgrid pick">${BYR[r].map(h=>`<button class="tile" type="button" data-a="p" data-h="${h.id}" style="--rc:${RAR[r].c}"><img src="${PXL}" data-p="${h.id}" alt=""><span class="st pel" style="--ec:${ELEM[h.el].c}"><i class="edot" style="--ec:${ELEM[h.el].c}"></i>${ELEM[h.el].n}</span><span class="tn">${esc(h.name)}</span>${save.owned[h.id]?'<span class="tm">Hast du</span>':''}</button>`).join('')}</div>
  <div class="acts"><button class="btn alt" data-a="back" type="button">Zurück</button></div>`,
  {back:openShop,p:b=>{if(save.star<c)return;const h=HEROES[+b.dataset.h];save.star-=c;const lab=gainHero(h);store();SFX.reveal(r);renderSummon();
    modal(`<h2>${esc(h.name)}</h2><img class="bigicon" src="${portraitURL(fm(h),true)}" alt=""><p class="sub">${stars(h.r)} · ${lab}</p><div class="acts"><button class="btn" data-a="see" type="button">Ansehen</button><button class="btn alt" data-a="x" type="button">OK</button></div>`,{see:()=>openDetail(h)})}});lazyPortraits($('sheet').querySelector('.dgrid'))}
function pickEss(n,pay){modal(`<h2>Element wählen</h2><p class="sub">${n} Essenzen eines Elements.</p><div class="chips cc">${ELS.map(e=>`<button type="button" data-a="e" data-e="${e}"><i class="edot" style="--ec:${ELEM[e].c}"></i>${ESSN[e]}</button>`).join('')}</div>
  <div class="acts"><button class="btn alt" data-a="back" type="button">Zurück</button></div>`,{back:openShop,e:b=>{pay();save.ess[b.dataset.e]+=n;store();updGems();SFX.coin();openShop()}})}

/* Tutorial (Patch 1.4) */
if(!save.tut){save.tut={};if(save.cleared>10)for(const k of['map','tap','art','target','auto','summon','team','adv','vil','detail'])save.tut[k]=1}
const tipEl=document.createElement('div');tipEl.className='tip';tipEl.hidden=true;
tipEl.innerHTML='<div class="tring"></div><div class="tbox" role="dialog" aria-live="polite"><b>Tipp</b><p></p><button type="button" class="btn">Verstanden</button></div>';app.appendChild(tipEl);
let tipCur=null,tipSel=null;const tipQ=[];
function tip(key,text,sel){if(save.tut[key]||tipCur===key||tipQ.some(q=>q[0]===key))return;tipQ.push([key,text,sel]);if(!tipCur)nextTip()}
function nextTip(){const q=tipQ.shift();if(!q){tipCur=null;tipSel=null;tipEl.hidden=true;return}tipCur=q[0];tipSel=q[2];tipEl.querySelector('p').textContent=q[1];tipEl.hidden=false;placeTip();SFX.tap()}
function placeTip(){if(!tipCur)return;const sel=tipSel,t=sel&&(typeof sel==='function'?sel():document.querySelector(sel)),ring=tipEl.querySelector('.tring'),box=tipEl.querySelector('.tbox'),A=app.getBoundingClientRect();
  if(t&&t.offsetParent){const r=t.getBoundingClientRect();ring.hidden=false;ring.style.cssText=`left:${r.left-A.left-6}px;top:${r.top-A.top-6}px;width:${r.width+12}px;height:${r.height+12}px`;
    const below=r.top-A.top<A.height*.45;box.style.top=below?Math.min(A.height-190,r.bottom-A.top+16)+'px':'auto';box.style.bottom=below?'auto':Math.min(A.height-190,A.bottom-r.top+16)+'px'}
  else{ring.hidden=true;box.style.top='34%';box.style.bottom='auto'}}
tipEl.querySelector('button').addEventListener('click',()=>{save.tut[tipCur]=1;store();nextTip()});
function tutCheck(){const blk=!!(story||!$('modal').hidden||gate);if(tipCur){tipEl.hidden=blk;if(!blk)placeTip();return}if(blk)return;const T=save.tut;
  if(det){if(!T.detail)tip('detail','Hier siehst du alle Werte deines Helden. Erreicht er sein Höchstlevel, kannst du ihn mit Essenzen zur Evolution bringen. Über 👁 blendest du die Tafeln aus.',null);return}
  if(view==='vMap'||view==='vHome'){
    if(save.cleared===0)tip('map',view==='vHome'?'Willkommen in Aetherklingen! Das ist dein Zuhause. Tippe auf „Weiter“, um dein erstes Abenteuer zu beginnen.':'Willkommen in Aetherklingen! Tippe auf Stufe 1, um dein erstes Abenteuer zu beginnen.',view==='vHome'?'#hNext':'.node.cur');
    else if(save.cleared>=1&&!T.summon)tip('summon','Mit Juwelen beschwörst du neue Helden. Je mehr Sterne, desto stärker. Du hast schon genug für eine Beschwörung!','[data-v="vSummon"]');
    else if(save.cleared>=3&&!T.team)tip('team','Im Team-Menü stellst du deine fünf Helden zusammen. Platz 1 ist der Anführer: Seine Fähigkeit stärkt das ganze Team.','[data-v="vTeam"]');
    else if(save.cleared>=6&&!T.adv)tip('adv','Unter „Abenteuer“ findest du die Story-Karte, Dungeons für Essenzen und Gold, den Turm, den Weltboss und die Arena. Login, Missionen, Erfolge und „Mehr“ liegen links und rechts neben deinem Anführer.','[data-v="vAdv"]');
    else if(save.cleared>=10&&!T.vil)tip('vil','Im Dorf produzieren deine Gebäude Juwelen, Gold und Erfahrung, auch wenn du nicht spielst. Tippe sie an, um einzusammeln.','[data-v="vVil"]')}
  else if(view==='vBattle'&&sd&&phase==='player'){
    if(sd.kind==='main'&&sd.L<=3&&!T.tap)tip('tap','Tippe auf die Karte eines Helden, damit er angreift. Greifen mehrere kurz nacheinander an, entsteht eine Aetherkette: Jeder weitere Treffer macht mehr Schaden.','#party');
    else if(heroes.some(h=>h.gauge>=100&&!h.dead&&!h.acted)&&!T.art)tip('art','Die Kunstleiste ist voll! Tippe auf „KUNST“, um die Spezialfähigkeit dieses Helden einzusetzen.',()=>document.querySelector('.card.ready .art'));
    else if(T.tap&&wave>=1&&!T.target)tip('target','Tippe einen Gegner an, um ihn als Ziel zu wählen. Elemente: Glut › Hain › Sturm › Flut › Glut, Licht und Schatten treffen einander hart. Ein Treffer auf die Schwäche macht 1,5-fachen Schaden.',null);
    else if(foes.some(f=>f.intent)&&!T.intent&&(T.tap||save.cleared>10))tip('intent','Neu: Über jedem Gegner siehst du, was er als Nächstes vorhat. ⚔ Angriff (mit Ziel), 💢 Wutschlag, 🛡 Abwehr (nimmt nur halben Schaden), ⚠ lädt Spezialangriff, ✦ Boss-Fähigkeit. Ein rotes Fadenkreuz zeigt, welcher Held bedroht ist.',null);
    else if(foes.some(f=>f.cdM&&!f.dead)&&!T.guard&&(T.tap||save.cleared>10))tip('guard','Bosse zählen herunter: ☄ 3, ☄ 2 … und bei ⚠ VERHEERUNG treffen sie das ganze Team. Wische eine Heldenkarte nach unten, dann wehrt der Held ab: halber Schaden, seltener Statuseffekte und die Kunstleiste lädt schneller.','#party');
    else if(heroes.some(h=>h.gauge>=200&&!h.dead&&!h.acted)&&!T.master)tip('master','Ab 5★ lädt die Kunstleiste doppelt! Bei 200 % wird aus KUNST die MEISTERKUNST: 1,6-fache Wirkung und 2 Runden mehr Angriff und Krit für das ganze Team.',()=>document.querySelector('.card.master .art'));
    else if(T.target&&sd.kind==='main'&&sd.L>=2&&!T.auto)tip('auto','Mit „Auto“ kämpft dein Team von selbst. Mit „1ד schaltest du die Geschwindigkeit um.','#bAuto')}}
setInterval(tutCheck,700);window.addEventListener('resize',placeTip);

/* Update-Anzeige (nur in der App) */
const UPD_API='https://api.github.com/repos/manuaion33-spec/Aetherklinge/releases/latest',UPD_APK='https://github.com/manuaion33-spec/Aetherklinge/releases/latest/download/Aetherklingen.apk';
const appBuild=()=>window.AE_BUILD|0;
async function checkUpdate(manual){if(!appBuild()){if(manual)info('Updates','Die Browser-Version ist immer auf dem neuesten Stand.');return}
  save.upd=save.upd||{};const now=Date.now();
  if(!manual&&save.upd.t&&now-save.upd.t<3*3600e3&&!(save.upd.b>appBuild()))return;
  let d;try{const r=await fetch(UPD_API,{headers:{Accept:'application/vnd.github+json'}});if(!r.ok)throw 0;d=await r.json()}catch(e){if(manual)info('Keine Verbindung','Die Update-Prüfung braucht eine Internetverbindung. Versuch es später noch einmal.');return}
  const nb=+((d.tag_name||'').split('.').pop())||0;save.upd.t=now;save.upd.b=nb;store();
  if(nb>appBuild()){if(!manual&&save.upd.skip===nb)return;showUpdate(nb,d.body||'')}
  else if(manual)info('Alles aktuell','Du hast bereits die neueste Version (Build '+appBuild()+').')}
function showUpdate(nb,body){const m=body.match(/## Was ist neu\s*\n([^\n]+)/),what=m?m[1].trim():'';
  const go=()=>{store();location.href=UPD_APK};
  modal(`<h2>Neue Version!</h2><p class="sub">Build ${nb} ist da (du hast Build ${appBuild()}).</p>${what?`<p class="sub"><b style="color:#ffe27a">Neu:</b> ${esc(what)}</p>`:''}
    <p class="sub small">Nach dem Herunterladen die Datei öffnen und auf „Aktualisieren“ tippen. Dein Spielstand bleibt erhalten.</p>
    <div class="acts"><button class="btn" data-a="dl" type="button">Jetzt herunterladen</button><button class="btn alt" data-a="later" type="button">Später</button></div>`,
    {dl:()=>{closeModal();go()},later:()=>{save.upd.skip=nb;store();closeModal()}})}

/* Patch 1.8/1.9: Talismane, Seelenpfad, Tränke, zweite Kunst, Kristalle */
const BIT={tHP:{n:'Trank des Lebens',ic:'❤',d:'HP eines Helden dauerhaft +1 % (bis +20 %)',s:25},tATK:{n:'Trank der Kraft',ic:'⚔',d:'ANG eines Helden dauerhaft +1 % (bis +20 %)',s:25},
  tDEF:{n:'Trank des Schutzes',ic:'🛡',d:'VER eines Helden dauerhaft +1 % (bis +20 %)',s:25},kris:{n:'Aetherkristall-Wesen',ic:'💠',d:'Gibt einem Helden viel Erfahrung (etwa 2–3 Level)',s:40}};
const TAL={boss:{n:'Drachentöter',ic:'🐲',s:v=>`+${v} % Schaden gegen Bosse`},regen:{n:'Lebensquell',ic:'💚',s:v=>`heilt jede Runde ${v} % HP`},crit:{n:'Klingenherz',ic:'🗡',s:v=>`Krit-Schaden +${v} %`},
  start:{n:'Morgenröte',ic:'🌅',s:v=>`Kunstleiste startet bei ${v} %`},weak:{n:'Elementauge',ic:'🔥',s:v=>`+${v} % Schaden bei Schwächetreffern`},guard:{n:'Wächterstein',ic:'🪨',s:v=>`nimmt ${v} % weniger Schaden`},
  orb:{n:'Kugelseele',ic:'🔮',s:v=>`Aetherkugeln laden ${v} % mehr`}};
const TALV={boss:[10,15,20,30],regen:[2,3,4,6],crit:[15,25,35,50],start:[20,30,40,60],weak:[10,15,20,30],guard:[5,8,12,16],orb:[20,35,50,75]};
const talR=b=>LOOT.talR(b,Math.random);   /* Schwellen in loot.js (LOOT.DEF.TAL_R) */
/* Taktik-Talismane (Wave C, §118): drei weitere Arten aus weltinsel.js für dieselbe Tabelle; Schmiede und alle anderen Funde ziehen
   weiter nur aus den sieben Grund-Arten (TALB), Taktik-Talismane gibt es nur bei Weltbossen (makeTalX). */
const TALB=Object.keys(TAL);Object.assign(TAL,WIS.talDefs());Object.assign(TALV,WIS.talVals());
const makeTal=r=>{const e=pickA(TALB);return{e,r,v:TALV[e][r-2]}};
const makeTalX=(e,r)=>WIS.make(e,r);
const getTal=u=>u==null?null:save.tals.find(t=>t.u===u)||null;
function talOwner(u){for(const id in save.owned)if(save.owned[id].tal===u)return +id;return null}
const ALT2={aoe:'single',single:'aoe',multi:'aoe',heal:'buff',guard:'heal',buff:'guard'},ART2N={single:'Durchbruch',aoe:'Weitschlag',heal:'Lebensquell',guard:'Bollwerk',buff:'Kampfruf'};
const art2=a=>{const t=ALT2[a.t]||'single';return{...a,t,n:ART2N[t],alt:1}};

/* Zugewinn und Zusatz-Drops (loot.js) an einem Belohnungsobjekt: einmal je Kampfende, vor grant. Quelle = sd.src || sd.kind,
   mods = sd.lootMods (später z. B. ein Schwierigkeitsgrad). Standardwerte: nichts ändert sich. Rückgabe: die gezogenen Drops. */
const LOOTN={item:'Ausrüstung',tal:'Talisman',mat:'Turm-Material',trophy:'Trophäe',kris:'Kristall',gems:'Juwelen',gold:'Gold',star:'Sternenstaub',ess:'Essenz',book:'Kunstbuch',akern:'Aufstiegskern'};
function lootMake(Rw,d,L,el){const n=d.n,bag=(k,m)=>{Rw.bag=Rw.bag||{};Rw.bag[k]=(Rw.bag[k]||0)+m};
  switch(d.k){
    case'item':for(let i=0;i<n;i++)Rw.items.push(GEAR.make(d.t||GEAR.rollType(d.r,Math.random),d.r,LOOT.itemL(L),0,el));return`${LOOTN.item} ${GEAR.label(d.r)}${n>1?' ×'+n:''}`;   /* d.t: fester Typ (Relikt-Kiste, §129) */
    case'tal':{Rw.tals=Rw.tals||[];for(let i=0;i<n;i++)Rw.tals.push(makeTal(Math.max(2,Math.min(5,d.r))));return`${LOOTN.tal} ${'★'.repeat(d.r)}${n>1?' ×'+n:''}`}
    case'mat':{const M=TMAT.find(m=>m.st===d.r);if(!M)return'';bag(M.k,n);return`${M.ic} +${n} ${M.n}`}
    case'trophy':for(let i=0;i<n;i++)bag(pickA(['tHP','tATK','tDEF']),1);return`+${n} ${LOOTN.trophy}`;
    case'kris':bag('kris',n);return`+${n} ${LOOTN.kris}`;
    case'gems':case'gold':case'star':case'akern':Rw[d.k]=(Rw[d.k]||0)+n;return`+${fmt(n)} ${LOOTN[d.k]}`;
    case'book':Rw.book=(Rw.book||0)+n;return`+${n} ${LOOTN.book}`;
    case'ess':{const e=ELS.includes(d.el)?d.el:ELS.includes(el)?el:pickA(ELS);Rw.ess[e]=(Rw.ess[e]||0)+n;return`+${n} ${ESSN[e]}`}}
  return''}
function lootFinish(Rw,src,mods,L,el){if(!Rw||typeof LOOT==='undefined')return[];Rw.ess=Rw.ess||{};Rw.items=Rw.items||[];Rw.lines=Rw.lines||[];
  LOOT.gainR(Rw,src,mods);if(Rw.fix){for(const k in Rw.fix)Rw[k]=(Rw[k]||0)+Rw.fix[k];delete Rw.fix}   /* feste Gaben (z. B. Weltboss-Woche, §118) ohne Zugewinn */
  const D=LOOT.roll(src,mods,Math.random),t=[];
  for(const d of D){const s=lootMake(Rw,d,L,el);if(s)t.push(s)}
  if(typeof BLS!=='undefined')blsDungeon(Rw,src,mods,L,el,D,t);
  if(t.length)Rw.lines.push(`<b style="color:#ffe08a">Zusatz-Beute: ${t.join(' · ')}</b>`);return D}
/* Belohnungsstufen, Slice 1 (belohnung.js, §128). Pity-Zähler nur im Wochenzähler der Missionen (misState().wc, '#r…').
   Dungeon-Pity: nur Tages-Dungeons mit Grad-Teilen (Extrem, Ultra, Äther); gilt für Sieg und Schnellabschluss (beide über lootFinish). */
function blsDungeon(Rw,src,mods,L,el,D,t){const K=BLS.KEYS.d[src],P=K&&BLS.poolOf(mods);if(!P)return;const m=misState(),r=BLS.dungeon(src,D.some(d=>d.k==='item'),m.wc[K.m],m.wc[K.p]);
  m.wc[K.m]=r.m;m.wc[K.p]=r.p;if(r.force){const s=lootMake(Rw,{k:'item',r:BLS.pickW(P,Math.random),n:1},L,el);if(s)t.push(s+' (Garantie)')}}
/* Großjagd-Breakpoints (nur B3/B4): 75 % Sternenstaub im Deckel, 50 % Teil-Wurf mit Wochen-Pity, 25 % Auswahl 1 aus 3 im Endfenster.
   Eine offene Auswahl steht bis zur Wahl in '#rgA' (Band-Index + 1); bleibt sie liegen (App beendet), gibt die nächste Großjagd die erste Option. */
const blsPick=(Rw,o)=>{if(o.k==='tal'){Rw.tals=Rw.tals||[];Rw.tals.push(makeTal(o.r))}else if(o.k==='kris'){Rw.bag=Rw.bag||{};Rw.bag.kris=(Rw.bag.kris||0)+o.n}else Rw[o.k]=(Rw[o.k]||0)+o.n};
function blsGiant(Rw,bp,L,el){const m=misState(),K=BLS.KEYS,old=m.wc[K.ga]|0,O=BLS.BANDS[old-1];
  if(O&&BLS.gbpOf(O)){const o=BLS.gbpOf(O).pick[0];blsPick(Rw,o);Rw.lines.push(`Offene Auswahl: ${o.t}`)}m.wc[K.ga]=0;
  const b=BLS.ofProgress(save.cleared,aeState().ok),st=BLS.stage(b,save.cleared),g=BLS.gbpOf(b),out={b,st,pick:null};if(!g)return out;
  if(bp>=1){const a=BLS.starAdd(g,Rw.star);if(a){Rw.star+=a;Rw.lines.push(`Breakpoint 75 %: +${a} Sternenstaub`)}}
  if(bp>=2){const r=BLS.itemRoll(g,m.wc[K.gm],m.wc[K.gp],Math.random);m.wc[K.gm]=r.m;m.wc[K.gp]=r.p;
    if(r.r){const s=lootMake(Rw,{k:'item',r:r.r,n:1},L,el);if(s)Rw.lines.push(`Breakpoint 50 %: ${s}${r.pity?' (Garantie)':''}`)}}
  if(bp>=3){m.wc[K.ga]=BLS.bandI(b.k)+1;out.pick=g.pick}
  return out}
function blsPickHTML(P){return P?`<div class="ilist shx" id="blsP"><p class="sub">Breakpoint 25 %: wähle 1 aus 3</p>${P.map((o,i)=>`<button class="btn alt" type="button" data-a="bp${i}">${o.t}</button>`).join('')}</div>`:''}
/* Kampfbeute nach jedem Sieg. Chancen und Mengen: loot.js (LOOT.cfg().BATTLE), hier nur Ziehen und Eintragen. */
function battleLoot(Rw){Rw.bag=Rw.bag||{};const add=(k,n)=>Rw.bag[k]=(Rw.bag[k]||0)+n,tr=()=>pickA(['tHP','tATK','tDEF']),B=LOOT.cfg().BATTLE,hit=p=>LOOT.hit(p,Math.random);
  if(sd.kind==='main'){const A=B.main;if(sd.boss){if(hit(A.trophyBoss))add(tr(),1);if(!sd.named&&hit(A.talBoss))(Rw.tals=Rw.tals||[]).push(makeTal(talR(A.talBossB)))}
    if(sd.named){(Rw.tals=Rw.tals||[]).push(makeTal(Math.max(A.talNamedMin,talR(A.talNamedB))));add(tr(),1)}if(hit(A.kris))add('kris',1)}
  else{if(hit(B.other.trophy))add(tr(),1);if(hit(B.other.kris))add('kris',1)}
  for(const k in Rw.bag)if(!Rw.bag[k])delete Rw.bag[k];if(!Object.keys(Rw.bag).length)delete Rw.bag;
  const P=B.sp,k=sd.named?P.named:sd.boss?P.boss:P.norm,sp=Object.assign({},Rw.sp);let n=0;for(const id of save.team){const H=HEROES[id];if(H&&effR(H)>=P.from){sp[id]=(sp[id]||0)+k*(effR(H)-(P.from-1));n++}}   /* vorhandene Seelenpunkte (Ebenen-Beute der Wirbel-Tore, §116) werden addiert */
  if(n){Rw.sp=sp;Rw.lines.push(`Seelenpunkte für ${n} Held${n>1?'en':''} ab ${P.from}★`)}}
/* Schmiede: Talismane und Alchemie */
function bestEss(){return ELS.reduce((a,e)=>save.ess[e]>save.ess[a]?e:a,ELS[0])}
function renderTalGear(){const be=bestEss();$('tN').textContent=save.tals.length;$('fT').disabled=save.dust<120||save.ess[be]<3;
  {const ld=UID.lack(save.dust,120),le=UID.lack(save.ess[be],3);$('wfT').textContent=ld?`Es fehlen ${ld} Staub`:le?`Es fehlen ${le} Essenzen`:''}   /* Grund (UI-Paket D, §104) */
  $('tgrid').innerHTML=save.tals.slice().sort((a,b)=>b.r-a.r).map(t=>`<button class="tile tal" type="button" data-t="${t.u}" style="--rc:${RAR[t.r].c}"><span class="tic">${TAL[t.e].ic}</span><span class="st">${stars(t.r)}</span><span class="tn">${UID.nb(TAL[t.e].s(t.v))}</span>${talOwner(t.u)!=null?'<span class="tm">An</span>':''}</button>`).join('')||'<p class="mut">Noch keine Talismane. Wächter-Bosse lassen sie fallen, oder du fertigst hier einen.</p>';
  $('alist').innerHTML=Object.keys(BIT).map(k=>{const B=BIT[k],cost=B.g?`<i class="coin"></i>${fmt(B.g)}`:`✦ ${B.s}`,ok=B.g?save.gold>=B.g:save.star>=B.s;
    const miss=ok?'':`<small class="lackn">fehlt ${B.g?fmt(UID.lack(save.gold,B.g)):'✦ '+UID.lack(save.star,B.s)}</small>`;
    return`<div class="arow"><i>${B.ic}</i><span><b>${B.n} <em>×${save.bag[k]||0}</em></b><small>${B.d}</small></span><button class="btn sm${ok?'':' lack'}" type="button" data-buy="${k}" ${ok?'':'disabled'}>${cost}${miss}</button></div>`}).join('')}
$('alist').addEventListener('click',e=>{const b=e.target.closest('[data-buy]');if(!b||b.disabled)return;const k=b.dataset.buy,B=BIT[k];
  if(B.g){if(save.gold<B.g)return;save.gold-=B.g}else{if(save.star<B.s)return;save.star-=B.s}save.bag[k]=(save.bag[k]||0)+1;store();updGems();SFX.coin();renderTalGear()});
$('fT').addEventListener('click',()=>{const e=bestEss();if(save.dust<120||save.ess[e]<3)return;save.dust-=120;save.ess[e]-=3;const t=makeTal(talR((save.vil.forge-1)*3));t.u=++save.tu;save.tals.push(t);store();renderGear();
  tone(500,.15,'square',.04,900);tone(900,.3,'triangle',.04,1400,.12);
  modal(`<h2>${t.r>=4?'Meisterwerk!':'Talisman gefertigt!'}</h2><div class="talbig" style="--rc:${RAR[t.r].c}">${TAL[t.e].ic}</div><p style="color:${RAR[t.r].c};font-weight:900;margin:8px 0 2px">${stars(t.r)} Talisman: ${TAL[t.e].n}</p><p class="sub">${TAL[t.e].s(t.v)}<br>Verbraucht: 120 Aetherstaub und 3 ${ESSN[e]}en</p><div class="acts"><button class="btn" data-a="x" type="button">Weiter</button></div>`)});
$('tgrid').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const t=getTal(+b.dataset.t),ow=talOwner(t.u),dv=t.r*t.r*4;
  modal(`<h2>Talisman: ${TAL[t.e].n}</h2><div class="talbig" style="--rc:${RAR[t.r].c}">${TAL[t.e].ic}</div><p style="color:${RAR[t.r].c};font-weight:900;margin:8px 0 2px">${stars(t.r)}</p><p class="sub">${TAL[t.e].s(t.v)}${ow!=null?`<br>angelegt bei ${esc(HEROES[ow].name)}`:''}</p>
    <div class="acts stick"><button class="btn alt" data-a="dis" type="button">${ow!=null?'Ablegen und zerlegen':'Zerlegen'} (+${dv} Staub)</button><button class="btn" data-a="x" data-focus type="button">Schließen</button></div>`,
    {dis:()=>{if(ow!=null)save.owned[ow].tal=null;save.tals=save.tals.filter(x=>x.u!==t.u);save.dust+=dv;store();closeModal();renderGear()}})});
/* Detailseite */
function talSlotHTML(h){const t=getTal(save.owned[h.id].tal);return`<button class="sk eqs" type="button" data-tal="1" style="--ec:${t?RAR[t.r].c:'#3a3f6a'}">${t?`<i class="tic">${TAL[t.e].ic}</i><span>${TAL[t.e].n}<small>${TAL[t.e].s(t.v)}</small></span>`:'<i class="empty"></i>Talisman'}</button>`}
function talPill(h){const t=getTal(save.owned[h.id].tal),d=t?TAL[t.e]:null;return pillHTML({attrs:'data-tal="1"',col:t&&RAR[t.r]?RAR[t.r].c:'#3a3f6a',ic:d?d.ic:'',empty:!d,title:d?d.n:'Talisman',sub:d?d.s(t.v):'Leer'})}
function talPick(h){const o=save.owned[h.id],cur=getTal(o.tal),list=save.tals.filter(t=>t.u!==o.tal).sort((a,b)=>(talOwner(a.u)!=null)-(talOwner(b.u)!=null)||b.r-a.r);
  modal(`<h2>Talisman</h2><p class="sub">${esc(h.name)}${cur?` · trägt: ${TAL[cur.e].n} (${TAL[cur.e].s(cur.v)})`:''}</p>${cur?'<div class="acts" style="margin:0 0 10px"><button class="btn alt" data-a="off" type="button">Ablegen</button></div>':''}
    <div class="ilist">${list.map(t=>{const ow=talOwner(t.u);return`<button class="irow" type="button" data-a="eq" data-u="${t.u}" style="--rc:${RAR[t.r].c}"><i class="tic">${TAL[t.e].ic}</i><span><b>${TAL[t.e].n} ${stars(t.r)}</b><small>${TAL[t.e].s(t.v)}</small></span>${ow!=null?`<em>bei ${esc(HEROES[ow].name)}</em>`:''}</button>`}).join('')||'<p class="sub">Noch keine freien Talismane. Wächter-Bosse lassen sie fallen, und in Broms Schmiede kannst du welche fertigen.</p>'}</div>
    <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {off:()=>{o.tal=null;store();closeModal();renderDetail()},eq:b=>{const u=+b.dataset.u,ow=talOwner(u);if(ow!=null)save.owned[ow].tal=null;o.tal=u;store();closeModal();renderDetail()}})}
function detExtra(h){const o=save.owned[h.id],er=effR(h);let x='';x+=`<button class="go lorebtn" type="button" data-d="lore">📜 Legende ${Math.max(1,er-h.r+1)}/${maxTop(h.r)-h.r+1}${loreNew(h)?' <em>neu</em>':''}</button>`;if(er>=7)x+=`<button class="go sp" type="button" data-d="sp">Seelenpfad · ${o.sp||0} SP</button>`;
  const tc=(save.bag.tHP||0)+(save.bag.tATK||0)+(save.bag.tDEF||0);if(tc)x+=`<button class="go" type="button" data-d="imp">❤ Tränke (${tc})</button>`;
  if(save.bag.kris>0&&o.lv<maxLv(h))x+=`<button class="go" type="button" data-d="kris">💠 Kristall (${save.bag.kris})</button>`;if(er>=10){const pt=o.path&&PATHS[o.path];x+=`<button class="go path" type="button" data-d="path" style="--pc:${pt?pt.c:'#ffe08a'}">${pt?'🌌 '+pt.t:'🌌 Evolutions-Pfad wählen'}</button>`}if(er<MAXR)x+=`<button class="go sf${o.lv>=maxLv(h)?' rdy':''}" type="button" data-d="sf">⭐ Sternenfusion</button>`;return x}
const a2On=h=>effR(h)>=6&&!!save.owned[h.id].a2;
function a2Tog(h){if(effR(h)<6)return'';const o=save.owned[h.id];return`<span class="a2t" title="Kunstwahl"><button type="button" data-a2="0" class="${o.a2?'':'on'}" aria-label="Kunst I">I</button><button type="button" data-a2="1" class="${o.a2?'on':''}" aria-label="Kunst II: ${art2(h.art).n}">II</button></span>`}
$('dBands').addEventListener('click',e=>{const t=e.target.closest('[data-bt]');if(t&&det){detBand=t.dataset.bt;renderDetBands();detMeasure();detKick();SFX.tap();return}const b=e.target.closest('[data-a2]');if(!b||!det)return;save.owned[det.id].a2=b.dataset.a2==='1';store();renderDetBands();detMeasure();detKick();SFX.tap()});
$('dSide').addEventListener('click',e=>{if(e.target.closest('[data-tal]')&&det)talPick(det)});
$('dAct').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b||!det)return;const d=b.dataset.d;if(d==='lore')openLore(det);else if(d==='path')openPath(det);else if(d==='sf')openStarFuse(det);else if(d==='sp')openSP(det);else if(d==='imp')openImp(det);else if(d==='kris')useKris(det)});
function openSP(h){const o=save.owned[h.id];o.sn=o.sn||{};const sp=o.sp||0;
  modal(`<h2>Seelenpfad</h2><p class="sub">${esc(h.name)} · <b style="color:#fff">${fmt(sp)}</b> Seelenpunkte. Jeder Knoten hat bis zu ${SOUL.MAX} Stufen, jede neue Stufe kostet mehr. Helden mit 7★ verdienen Punkte mit jedem Sieg im Team (Boss 2, Wächter 3).</p>
    <div class="ilist">${SOUL.nodes.map(N=>{const n=SOUL.lvl(o.sn[N.k]),fin=n>=SOUL.MAX,c=SOUL.cost(N.k,n),c10=SOUL.total(N.k,n,n+10),k10=Math.min(10,SOUL.MAX-n),nx=Math.round((SOUL.pct(N.k,n+1)-SOUL.pct(N.k,n))*10)/10;
      return`<div class="arow"><i class="sbar" aria-hidden="true"><u style="height:${(n/SOUL.MAX*100).toFixed(1)}%"></u></i><span><b>${N.n} <em>${n}/${SOUL.MAX}</em></b><small>${N.d}: jetzt +${SOUL.pct(N.k,n)} %${fin?' · Maximum erreicht':` · nächste Stufe +${nx} %`}</small></span><span class="sbuy"><button class="btn sm" type="button" data-a="buy" data-k="${N.k}" ${fin||sp<c?'disabled':''}>${fin?'Max.':fmt(c)+' SP'}</button>${fin?'':`<button class="btn sm alt" type="button" data-a="buy10" data-k="${N.k}" ${sp<c10?'disabled':''}>×${k10} · ${fmt(c10)} SP</button>`}</span></div>`}).join('')}</div>
    <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {buy:b=>soulBuy(h,b.dataset.k,1),buy10:b=>soulBuy(h,b.dataset.k,10)})}
/* Kauf im Seelenpfad: Rechnung in SOUL.buy (Logik), hier nur Spielstand schreiben und neu anzeigen */
function soulBuy(h,k,times){const o=save.owned[h.id];o.sn=o.sn||{};const r=SOUL.buy(k,o.sn[k],o.sp||0,times);if(!r.bought)return;o.sp=r.sp;o.sn[k]=r.n;store();SFX.sync();if(det)renderDetail();openSP(h)}
function openImp(h){const o=save.owned[h.id];o.imp=o.imp||{};const rows=[['tHP','hp','HP'],['tATK','atk','ANG'],['tDEF','def','VER']];
  modal(`<h2>Aethertränke</h2><p class="sub">${esc(h.name)} · jeder Trank erhöht einen Wert dauerhaft um 1 %, höchstens um 20 %.</p>
    <div class="ilist">${rows.map(([k,s,n])=>`<div class="arow"><i>${BIT[k].ic}</i><span><b>${BIT[k].n} <em>×${save.bag[k]||0}</em></b><small>${n} jetzt +${o.imp[s]||0} % / 20 %</small></span><button class="btn sm" type="button" data-a="use" data-k="${k}" data-s="${s}" ${!(save.bag[k]>0)||(o.imp[s]||0)>=20?'disabled':''}>Trinken</button></div>`).join('')}</div>
    <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {use:b=>{const k=b.dataset.k,s=b.dataset.s;if(!(save.bag[k]>0)||(o.imp[s]||0)>=20)return;save.bag[k]--;o.imp[s]=(o.imp[s]||0)+1;store();SFX.heal();if(det)renderDetail();openImp(h)}})}
function useKris(h){const o=save.owned[h.id];if(!(save.bag.kris>0)||o.lv>=maxLv(h))return;const lv0=o.lv,xp=Math.round(need(h,o.lv)*2.5);save.bag.kris--;addXP(h.id,xp);store();SFX.sync();if(det)renderDetail();
  info('Aetherkristall-Wesen',`${esc(h.name)} erhält ${fmt(xp)} EP${o.lv>lv0?` und steigt auf Level ${o.lv}!`:'.'}`)}

/* Sternenfusion: zwei Helden gleicher Sterne (Max. Level) ergeben einen neuen Helden mit +1★ */
const sfCost=x=>x*x*800;
function sfTarget(x,el){const r=x+1,base=Math.min(5,r),ev=r-base,pool=HEROES.filter(H=>H.r===base&&H.id<360&&!H.cat);
  const fresh=pool.filter(H=>!save.owned[H.id]),pick=l=>l.length?l[Math.random()*l.length|0]:null;
  return{h:pick(fresh.filter(H=>H.el===el))||pick(fresh)||pick(pool.filter(H=>H.el===el))||pick(pool),ev,r}}
function starFuseInfo(){const byS={};for(const id in save.owned){const H=HEROES[id],o=save.owned[id];if(o.lv>=maxLv(H)&&effR(H)<SUMMON_MAX)(byS[effR(H)]=byS[effR(H)]||[]).push(H)}
  const rows=Object.keys(byS).map(Number).sort((a,b)=>a-b).map(x=>`<li><span><b style="color:${RAR[x].c}">${stars(x)} ${rn(x)}</b> → <b style="color:${RAR[x+1].c}">${rn(x+1)}</b></span><span>${byS[x].length} bereit</span></li>`).join('');
  modal(`<h2>⭐ Sternenfusion</h2><p class="sub">Verschmilz zwei Helden mit gleich vielen Sternen, beide auf Max. Level. Daraus entsteht ein <b style="color:#fff">neuer Held mit einem Stern mehr</b>, möglichst einer, den du noch nicht hast, im Element des ersten Helden. Bis 14★ möglich.</p>
    ${rows?`<ul>${rows}</ul>`:'<p class="sub">Noch kein Held ist auf Max. Level.</p>'}<p class="sub small">Öffne einen Helden auf Max. Level und tippe auf „⭐ Sternenfusion“.</p>
    <div class="acts"><button class="btn" data-a="team" type="button">Zu den Helden</button><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,{team:()=>goView('vTeam','#grid')})}
function openStarFuse(h){const o=save.owned[h.id],x=effR(h),max=maxLv(h),cost=sfCost(x);
  if(x>=SUMMON_MAX)return info('Sternenfusion',x>=MAXR?'Dieser Held hat bereits die höchste Stufe erreicht.':'Die Sternenfusion reicht bis 14★. Weiter geht es nur über die Evolution (ab Stufe 15 mit Turm-Material).');
  const cand=Object.keys(save.owned).map(Number).filter(id=>id!==h.id&&!save.team.includes(id)).map(id=>HEROES[id]).filter(H=>H&&!H.cat&&effR(H)===x).sort((a,b)=>save.owned[b.id].lv-save.owned[a.id].lv);
  const ready=o.lv>=max;
  modal(`<h2>⭐ Sternenfusion</h2><p class="sub">${esc(h.name)} <b style="color:${RAR[x].c}">${stars(x)} ${rn(x)}</b> + ein zweiter ${rn(x)}-Held → <b style="color:${RAR[x+1].c}">neuer ${stars(x+1)} ${rn(x+1)}-Held</b></p>
    <p class="sub small">Beide Helden müssen auf Max. Level sein und verschwinden. Ausrüstung und Talismane kommen zurück ins Inventar. Helden im Team können nicht als Partner gewählt werden.</p>
    ${ready?'':`<p class="sub" style="color:#ff9a8a">${esc(h.name)} ist erst Level ${o.lv}/${max}.</p>`}
    <div class="ilist">${cand.map(H=>{const so=save.owned[H.id],ok=so.lv>=maxLv(H);return`<button class="irow" type="button" data-a="pick" data-h="${H.id}" ${ok&&ready?'':'disabled'} style="--rc:${RAR[x].c}"><img src="${portraitURL(fm(H))}" alt=""><span><b>${esc(H.name)}</b><small>Lv ${so.lv}/${maxLv(H)} · ${ELEM[H.el].n}</small></span>${ok?'':'<em>noch nicht Max.</em>'}</button>`}).join('')||`<p class="sub">Du hast keinen zweiten ${rn(x)}-Helden außerhalb des Teams.</p>`}</div>
    <p class="sub">Kosten: <i class="coin"></i> ${fmt(cost)}</p><div class="acts"><button class="btn alt" data-a="x" type="button">Zurück</button></div>`,
    {pick:b=>{const p=HEROES[+b.dataset.h];confirmStarFuse(h,p,cost)}})}
function confirmStarFuse(h,p,cost){const x=effR(h);
  modal(`<h2>Wirklich verschmelzen?</h2><div class="evo2"><img src="${portraitURL(fm(h),true)}" alt=""><span>+</span><img src="${portraitURL(fm(p),true)}" alt=""></div>
    <p class="sub">${esc(h.name)} und ${esc(p.name)} verschwinden. Du erhältst einen zufälligen <b style="color:${RAR[x+1].c}">${stars(x+1)} ${rn(x+1)}</b>-Helden, wenn möglich im Element ${ELEM[h.el].n}.</p>
    <p class="sub">Kosten: <i class="coin"></i> ${fmt(cost)}${save.gold<cost?' <b style="color:#ff9a8a">(nicht genug Gold)</b>':''}</p>
    <div class="acts"><button class="btn" data-a="go" type="button" ${save.gold<cost?'disabled':''}>Verschmelzen</button><button class="btn alt" data-a="x" type="button">Abbrechen</button></div>`,{go:()=>doStarFuse(h,p,cost)})}
function doStarFuse(h,p,cost){const x=effR(h);if(save.gold<cost||!save.owned[h.id]||!save.owned[p.id])return;
  const T=sfTarget(x,h.el),slot=save.team.indexOf(h.id);save.gold-=cost;delete save.owned[h.id];delete save.owned[p.id];save.team=save.team.filter(id=>id!==h.id&&id!==p.id);
  let lab;const ex=save.owned[T.h.id];if(ex){ex.ev=Math.max(ex.ev||0,T.ev);lab='Bereits vorhanden: auf '+rn(T.r)+' gehoben'}else{save.owned[T.h.id]={lv:1,xp:0,aw:0,at:++save.n,ev:T.ev};lab='NEU'}
  save.dex[T.h.id]=1;if(slot>=0)save.team.splice(Math.min(slot,save.team.length),0,T.h.id);else if(save.team.length<5)save.team.push(T.h.id);
  if(!save.team.length)save.team=[T.h.id];bump('sfuse');store();updGems();
  $('detail').hidden=true;det=null;evoFx=null;$('detail').classList.remove('evoing','clean');SFX.evo();
  const N=formOf(T.h,T.ev);
  modal(`<h2 class="sfh">Sternenfusion!</h2><div class="sfuse"><img class="a" src="${portraitURL(fm(h),true)}" alt=""><img class="b" src="${portraitURL(fm(p),true)}" alt=""><img class="n" src="${portraitURL(N,true)}" alt="" style="--rc:${RAR[T.r].c}"></div>
    <p style="color:${RAR[T.r].c};font-weight:900;margin:8px 0 2px;font-size:18px">${stars(T.r)} ${rn(T.r)}</p><p class="sub"><b style="color:#fff">${esc(T.h.name)}</b> · ${ELEM[T.h.el].n} · ${ROLEN[T.h.role]} · ${lab}</p>
    <div class="acts"><button class="btn" data-a="see" type="button">Ansehen</button><button class="btn alt" data-a="x" type="button">Weiter</button></div>`,
    {see:()=>{closeModal();openDetail(T.h)},x:()=>{closeModal();if(view==='vTeam')renderTeam()}});if(view==='vTeam')renderTeam()}
function onArtReady(){try{if(view==='vTeam'&&typeof renderTeam==='function')renderTeam();if(typeof renderHome==='function'&&view==='vHome')renderHome()}catch(e){}}
const PATHS={licht:{n:'Pfad des Lichts',t:'Aurora-Seraph',c:'#fff1a8',b:{hp:.2,def:.2},e:'+20 % HP und +20 % Verteidigung · Polarlicht-Bänder und Strahlenkranz'},
  chaos:{n:'Pfad des Chaos',t:'Leeren-Herrscher',c:'#b05aff',b:{atk:.22,crit:.06},e:'+22 % Angriff und +6 % Krit · Leerenranken und schwarze Flammen'},
  elem:{n:'Pfad der Elemente',t:'Welten-Kaiser',c:'#6ad8a0',b:{hp:.12,atk:.12,def:.12},e:'+12 % auf HP, Angriff und Verteidigung · vier kreisende Element-Kugeln'},
  zeit:{n:'Pfad der Zeit',t:'Astral-Chronist',c:'#ffd27a',b:{atk:.1,hp:.1,gm:.3},e:'+10 % HP und Angriff, Kunstleiste lädt 30 % schneller · Uhrenringe mit Zeigern'}};
function openPath(h){const o=save.owned[h.id],cur=o.path,cost=cur?3:0;
  modal(`<h2>🌌 Evolutions-Pfad</h2><p class="sub">Ab 10★ wählt ${esc(h.name)} eine eigene Endform mit Boni und eigenen Effekten.${cur?` Wechsel kostet 💠 ${cost} Aetherkristalle (du hast ${save.bag.kris||0}).`:' Die erste Wahl ist kostenlos.'}</p>
    <div class="ilist">${Object.entries(PATHS).map(([k,p])=>`<button class="irow" type="button" data-a="pp" data-k="${k}" ${k===cur?'disabled':''} style="--rc:${p.c}"><span><b style="color:${p.c}">${p.n} · ${p.t}</b><small>${p.e}</small></span>${k===cur?'<em>aktiv</em>':''}</button>`).join('')}</div>
    <div class="acts"><button class="btn alt" data-a="x" type="button">Zurück</button></div>`,
  {pp:b=>{const k=b.dataset.k;if(cost&&(save.bag.kris||0)<cost)return info('Evolutions-Pfad','Nicht genug Aetherkristalle.');if(cost)save.bag.kris-=cost;o.path=k;store();closeModal();if(det)renderDetail();PCACHE.clear();
    info(PATHS[k].t,`${esc(h.name)} folgt jetzt dem ${PATHS[k].n}. ${PATHS[k].e}.`)}})}
/* Team-Formation: Anführer in der Mitte, vier Helden auf Sockeln */
const FPOS=[[.5,.6,.618,.5],[.25,.315,.008,.25],[.75,.315,.008,.75],[.18,.862,.878,.25],[.82,.862,.878,.75]];// x, Fuß, Tafel-y, Tafel-x
let fMode=null,fSel=null;const fcv=$('fcv'),fctx=fcv.getContext('2d');
function renderFormation(){
  $('fplates').innerHTML=FPOS.map((p,i)=>{const id=save.team[i];
    if(id==null)return`<button class="fplate empty" type="button" data-fs="${i}" style="left:${p[3]*100}%;top:${p[2]*100}%"><b>+ Freier Platz</b><small>Held unten wählen</small></button>`;
    const H=HEROES[id],s=stats(H),er=effR(H),sel=fSel===i;
    return`<button class="fplate${i===0?' lead':''}${sel?' sel':''}" type="button" data-fs="${i}" style="left:${p[3]*100}%;top:${p[2]*100}%;--ec:${ELEM[H.el].c};--rc:${RAR[er].c}">${i===0?'<i class="frib">ANFÜHRER</i>':''}
      <span class="fn"><i class="edot" style="--ec:${ELEM[H.el].c}"></i>${esc(H.name)} <em>${stars(er)}</em></span>
      <span class="fs"><span>Lv <b>${s.lv}</b></span><span>HP <b>${fmt(s.hp)}</b></span></span><span class="fs"><span>ANG <b>${fmt(s.atk)}</b></span><span>VER <b>${fmt(s.def)}</b></span></span></button>`}).join('');
  const L=save.team[0]!=null?HEROES[save.team[0]]:null;
  $('flead').innerHTML=`<div class="band"><div class="bh"><span class="bl lead">Anführer</span><span class="bn">${L&&L.lead?esc(L.lead.n):L&&L.leadN?esc(L.leadN):'–'}</span></div><div class="bd">${L?(abRows(ABIL.leadRows(L),'Team und Förderung')||leadDesc(L)):'Kein Anführer gewählt'}</div></div>`;
  $('fLead').classList.toggle('on',fMode==='lead');$('fSwap').classList.toggle('on',fMode==='swap');
  const hint=$('fhint');hint.hidden=!fMode;hint.textContent=fMode==='lead'?'Tippe den Helden an, der Anführer werden soll':fMode==='swap'?(fSel==null?'Tippe den ersten Helden an':'Tippe den Platz an, mit dem getauscht wird'):''}
$('fLead').addEventListener('click',()=>{fMode=fMode==='lead'?null:'lead';fSel=null;SFX.tap();renderFormation()});
$('fSwap').addEventListener('click',()=>{fMode=fMode==='swap'?null:'swap';fSel=null;SFX.tap();renderFormation()});
function fTap(i){const id=save.team[i];
  if(fMode==='lead'){if(id!=null&&i>0){const T=[...save.team];T[i]=T[0];T[0]=id;save.team=T;store();SFX.coin();fMode=null;renderTeam()}else if(i===0){fMode=null;renderFormation()}return}
  if(fMode==='swap'){if(fSel==null){if(id!=null){fSel=i;SFX.tap();renderFormation()}return}
    const a=save.team[fSel];if(i!==fSel){const T=[0,1,2,3,4].map(k=>save.team[k]);T[i]=a;T[fSel]=id;save.team=T.filter(x=>x!=null);store();SFX.coin()}fSel=null;fMode=null;renderTeam();return}
  if(id!=null)openDetail(HEROES[id]);else{$('grid').scrollIntoView({behavior:'smooth',block:'start'});hToastSafe('Wähle unten einen Helden und tippe auf „Ins Team“.')}}
function hToastSafe(t){if(typeof hToast==='function')hToast(t);else info('Team',t)}
$('fplates').addEventListener('click',e=>{const b=e.target.closest('[data-fs]');if(b)fTap(+b.dataset.fs)});
fcv.addEventListener('click',e=>{const r=fcv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;let best=-1,bd=.2;
  FPOS.forEach((p,i)=>{const d=Math.hypot(x-p[0],(y-(p[1]-.1))*.8);if(d<bd){bd=d;best=i}});if(best>=0)fTap(best)});
function pedestal(c,x,y,R,col,t,on){c.save();c.translate(x,y);c.scale(1,.34);
  c.fillStyle='#0c0a1c';EP(c,0,9,R*1.04,R*1.04);c.fill();
  const g=c.createLinearGradient(0,-R,0,R);g.addColorStop(0,'#5a5478');g.addColorStop(.5,'#2a2640');g.addColorStop(1,'#14122a');c.fillStyle=g;EP(c,0,0,R,R);c.fill();
  c.strokeStyle='#b89a5a';c.lineWidth=3;c.stroke();c.strokeStyle=col;c.globalAlpha=.85;c.lineWidth=2;EP(c,0,0,R*.8,R*.8);c.stroke();
  c.rotate(t*.4);c.globalAlpha=.7;for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.fillStyle=col;c.fillRect(-1.2,-R*.72,2.4,R*.14)}
  if(on){c.globalCompositeOperation='lighter';c.globalAlpha=.5+.3*Math.sin(t*5);c.strokeStyle='#fff6c0';c.lineWidth=4;EP(c,0,0,R*1.02,R*1.02);c.stroke()}
  c.restore()}
/* Platzierung der fünf Helden in der Aufstellung (ab Patch 0.6). Ein gemeinsamer Maßstab für alle Plätze, damit die Körper gleich groß wirken:
   – keine Figur ragt über den Rand (zu nah am Rand wird sie nach innen geschoben, nicht verkleinert),
   – bei den oberen Plätzen bleibt der Kopf (Kernstreifen) unter dem Namensschild darüber.
   Gerechnet wird nur bei Änderung von Team, Form, Größe oder Grafik; die Schildmaße werden dabei einmal aus der Seite gelesen. */
const FREL=[.86,.78,.78,.78,.78],FLAY={sig:-1,s:1,sc:[1,1,1,1,1],x:[0,0,0,0,0],f:[null,null,null,null,null]};
function formLay(W,H){
  const m=HLAY.mode(),q=typeof GQ!=='undefined'?GQ:0,pl=typeof polLv==='function'?polLv():1;let g1=HLAY.sig(W,H,m,q*8+pl,0,0,0,0,0,0,0,0);
  for(let i=0;i<5;i++){const id=save.team[i];g1=HLAY.sig(g1,i,id==null?-1:id,id==null?0:evOf(id),0,0,0,0,0,0,0,0)}
  const sg=g1;if(sg===FLAY.sig)return FLAY;
  const base=Math.min(W/400,H/520),pads=$('fplates').children,cr=fcv.getBoundingClientRect();let s=base;
  for(let i=0;i<5;i++){const id=save.team[i];if(id==null){FLAY.f[i]=null;continue}
    const f=FLAY.f[i]=fm(HEROES[id]),b=HLAY.box(f),rel=FREL[i],ax=FPOS[i][0]*W,ay=FPOS[i][1]*H;
    /* Höhe: Oberkante nicht über den Rand, bei den oberen Plätzen der Kopf unter dem Schild */
    s=Math.min(s,HLAY.maxScale(b,ax,ay,-1e6,2,1e6,H-2,.4)/rel,(W-6)/(b.l+b.r)/rel);
    if(i===1||i===2){const pe=pads[i];if(pe){const r=pe.getBoundingClientRect();s=Math.min(s,HLAY.coreScale(b,ay,r.bottom-cr.top+3)/rel)}}}
  FLAY.s=s;
  for(let i=0;i<5;i++){const f=FLAY.f[i];const sc=FLAY.sc[i]=s*FREL[i];
    if(!f){FLAY.x[i]=FPOS[i][0]*W;continue}
    const b=HLAY.box(f),ax=FPOS[i][0]*W;FLAY.x[i]=Math.max(b.l*sc+3,Math.min(W-b.r*sc-3,ax))}
  FLAY.sig=sg;return FLAY}
function drawFormation(dt){if(!fcv.offsetParent)return;const {W,H,d}=fit(fcv),c=fctx;GQ=save.opt.q|0;c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);
  // Hintergrund: Runenkreis
  const g=c.createRadialGradient(W/2,H*.5,10,W/2,H*.5,Math.max(W,H)*.7);g.addColorStop(0,'#3a2c5a');g.addColorStop(.6,'#1c1534');g.addColorStop(1,'#0c0a1a');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.save();c.translate(W/2,H*.5);c.globalAlpha=.22;c.strokeStyle='#d8b86a';c.lineWidth=2;const RR=Math.min(W,H)*.46;c.rotate(GQ<2?time*.03:0);
  c.beginPath();c.arc(0,0,RR,0,7);c.stroke();c.beginPath();c.arc(0,0,RR*.84,0,7);c.stroke();c.beginPath();for(let i=0;i<=8;i++){const a=i*Math.PI*2/8*3;i?c.lineTo(Math.cos(a)*RR*.84,Math.sin(a)*RR*.84):c.moveTo(Math.cos(a)*RR*.84,Math.sin(a)*RR*.84)}c.stroke();
  c.font='bold 13px serif';c.fillStyle='#d8b86a';c.textAlign='center';for(let i=0;i<16;i++){c.save();c.rotate(i*Math.PI/8);c.fillText('ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊ'[i],0,-RR*.92);c.restore()}c.restore();
  for(let k=0;k<(GQ>=2?0:GQ?13:26);k++){const x=(k*137.5%100)/100*W,y=((k*61.3+time*6)%100)/100*H;c.globalAlpha=.25+.25*Math.sin(time*2+k);c.fillStyle='#ffe9a8';c.fillRect(x,y,1.6,1.6)}c.globalAlpha=1;
  const LY=formLay(W,H),s=LY.s,order=[1,2,0,3,4];
  for(const i of order){const p=FPOS[i],x=LY.x[i],y=p[1]*H,id=save.team[i],on=fSel===i||(fMode==='lead'&&i>0&&id!=null)||(fMode==='swap'&&fSel==null&&id!=null);
    pedestal(c,x,y,(i===0?52:46)*s*1.25,id!=null?ELEM[HEROES[id].el].c:'#6a6a8a',GQ>=2?0:time,on);   /* Sparsam: ruhiges Podest */
    if(id!=null){c.save();drawHero(c,{...LY.f[i],i},x,y,LY.sc[i],time+i*.7);c.restore()}
    else{c.fillStyle='#ffffff40';c.font=`900 ${34*s}px Nunito`;c.textAlign='center';c.fillText('+',x,y-12*s)}}}
/* Heldenlegenden: fortlaufende Lebensgeschichte pro Entwicklungsstufe */
const LORE={
 origin:[
  '{N} wuchs in {R} auf, wo das Element {E} in jedem Stein und jedem Atemzug liegt. Als Kind fand {N} eine zerbrochene Klinge im Geröll – und der Gedanke an den Kampf ließ {N} nie wieder los.',
  'In {R} erzählt man sich, {N} sei in der Nacht geboren, in der {G}, {GT}, zum ersten Mal über das Land wachte. Ob es stimmt, weiß niemand. Doch Furcht hat {N} nie gekannt.',
  '{N} zog einst als Laufbote mit einer Karawane durch die Regionen. Ein Überfall in {R} änderte alles: Mit einer geliehenen Waffe hielt {N} die Angreifer auf, bis Hilfe kam.',
  'Die Ältesten von {R} vertrauten {N} die heilige Waffe ihres Dorfes an, obwohl andere älter und stärker waren. „Die Waffe wählt, nicht wir“, sagten sie nur.',
  '{N} kam als Waise nach {R} und lernte bei {M}, das Element {E} zu lenken. Die ersten Versuche endeten in Asche, Pfützen und zersplittertem Holz – aufgegeben hat {N} trotzdem nie.',
  'Niemand kennt {N2} wahre Herkunft. Eines Morgens stand {N} am Tor von {R} – die Waffe auf dem Rücken, eine Narbe im Gesicht, über die nie gesprochen wird.'],
 grow:[
  'Die ersten Aufträge führten {N} durch die Grenzlande. Jeder Kampf schärfte den Blick, und bald sprachen die Händler den Namen {N} mit Respekt aus.',
  '{M} schickte {N} auf die Pilgerreise zu den sechs Elementschreinen. Am Schrein von {R} hörte {N} zum ersten Mal das leise Singen des Aethers.',
  'Bei einem Turnier in der Himmelsbastion unterlag {N} nur knapp gegen {F}. Seitdem trainiert {N} jeden Morgen vor Sonnenaufgang – mit dem Namen {F} im Kopf.',
  'In einer Sturmnacht verteidigte {N} eine Herberge gegen eine Horde Schattenwesen. Am Morgen lag die Waffe gesprungen im Schlamm, aber alle Gäste lebten.',
  '{N} begann, die Splitter des zerbrochenen Himmels zu sammeln, die über das Land verstreut liegen. Jeder einzelne flüstert von einer Zeit, bevor der Himmel brach.',
  'Der Ruf von {N} drang bis über die Grenzen von {R} hinaus. Junge Kämpfer folgten {N} wie einem Banner, auch wenn {N} das nie gewollt hatte.'],
 trial:[
  'In den Ruinen von {R} kreuzten sich die Wege von {N} und {P}. Aus einem Streit um denselben Splitter wurde ein Bund – {B}, so nennt man die beiden seither.',
  '{N} wurde zur Aetherprüfung gerufen, die nur wenige bestehen. Drei Tage stand {N} im Kreis der Elemente und trat mit leuchtenden Augen wieder heraus. Draußen wartete {P}.',
  'Als {G} vom Splitter vergiftet wurde, gehörte {N} zu den Ersten, die das Unheil spürten. Gemeinsam mit {P} schwor {N}, den Wächter zu retten, nicht zu töten.',
  'Ilara prüfte {N2} Aether mit einem einzigen Blick. „Du trägst mehr in dir, als du ahnst.“ Am selben Abend nahm die Splitterwacht {N} auf – und stellte {P} an {N2} Seite.'],
 arcs:{
  aufstieg:{n:'Aufstieg',t:['Die Belagerung','Die Wahl','Der reine Schlag','Das Lied'],x:[
   'Ein Heer aus Leerenwesen fiel über {R} her. {N} hielt mit einer Handvoll Getreuer den Pass – sieben Tage lang, bis die Verstärkung kam.',
   'Die Fürsten der Regionen boten {N} Land und Titel an. {N} lehnte ab und bat nur um eines: dass die Schreine wieder Tag und Nacht brennen.',
   'Im Kampf gegen {G} erkannte {N}, dass der Wächter nur ein Gefangener des Splitters war. Mit einem einzigen, reinen Schlag durchtrennte {N} den Fluch – nicht das Herz.',
   'Seitdem singen die Barden von {N}, und die Kinder in {R} tragen hölzerne Waffen nach {N2} Vorbild. {N} lacht darüber – und trainiert weiter.']},
  verrat:{n:'Verrat',t:['Der Verrat','Allein','Wiedersehen','Wachsam'],x:[
   '{F}, ein Weggefährte aus alten Tagen, verriet das Lager der Splitterwacht an Morvaths Herolde. In dieser Nacht verlor {N} fast alles.',
   'Verwundet und allein irrte {N} durch {R}. Nur {P} glaubte noch an {N}, folgte der Blutspur und verband die Wunden.',
   'Als {N} und {F} sich wieder gegenüberstanden, zitterte die Klinge kein einziges Mal. Doch {N} ließ {F} am Leben: „Lebe mit dem, was du getan hast.“',
   'Aus dem Schmerz wurde Wachsamkeit. {N} prüft heute jeden neuen Verbündeten – und vertraut trotzdem. Das, sagt {P}, sei die eigentliche Stärke.']},
  opfer:{n:'Opfer',t:['Die Flut','Abschied','Das Opfer','Rückkehr'],x:[
   'Eine Aetherflut drohte {R} zu verschlingen. Die Gelehrten sagten: Nur wer das eigene Licht hergibt, kann sie aufhalten.',
   '{N} verabschiedete sich von {P}, ohne zu sagen, wohin der Weg führte. Nur die Waffe blieb als Pfand zurück.',
   'Im Herzen der Flut gab {N} den eigenen Aether frei. Das Land wurde gerettet – und {N} galt als verloren.',
   'Doch {P} gab nicht auf. Aus Splittern, Gebeten und der zurückgelassenen Waffe rief {P} {N} zurück. Seitdem schimmert {N2} Haut wie Sternenstaub.']},
  fall:{n:'Verderbnis',t:['Der Splitter','Die Stimme','Der Fall','Die Narbe'],x:[
   'Ein Splitter des zerbrochenen Himmels bohrte sich in {N2} Schulter. Anfangs schenkte er nur Kraft – mehr, als je ein Training gegeben hatte.',
   'Die Stimme im Splitter wurde lauter. {N} begann, Verbündete zu meiden, und {P} sah mit Sorge, wie dunkel {N2} Blick geworden war.',
   'In {R} wandte sich {N} gegen die eigene Wacht. Erst als sich {P} ungeschützt vor die Klinge stellte, hielt {N} inne – und riss den Splitter selbst heraus.',
   'Die Narbe leuchtet bis heute. {N} trägt sie als Mahnung: Macht, die man nicht versteht, versteht am Ende einen selbst.']},
  erloesung:{n:'Erlösung',t:['Söldnerjahre','Die Flucht','Vor dem Tor','Vergebung'],x:[
   'Früher diente {N} als Söldner Morvaths Herolden und fragte nie, wessen Dörfer brannten. Bis {N} in {R} ein Kind aus den Trümmern zog.',
   '{N} desertierte und wurde von beiden Seiten gejagt. Nur {P} glaubte an die Reue in {N2} Stimme.',
   'Vor dem Tor von {G} stellte sich {N} den alten Kameraden entgegen. Keiner von ihnen hatte {N} je für etwas anderes kämpfen sehen als für Gold.',
   'Die Leute von {R} haben {N} längst vergeben. {N} selbst hat es noch nicht – und kämpft jeden Tag, um es zu verdienen.']},
  rache:{n:'Rache',t:['Asche','Die Jagd','Das Gesicht','Gerechtigkeit'],x:[
   'Morvaths Schattenheer brannte {N2} Heimat in {R} nieder. Aus der Asche hob {N} nur die alte Waffe der Familie.',
   'Jahrelang jagte {N} die Heerführer der Schatten, einen nach dem anderen. {P} folgte, um zu verhindern, dass {N} selbst zum Schatten wird.',
   'Als der letzte Heerführer vor {N} kniete, erkannte {N} das Gesicht: {F}, verzaubert und ohne eigenen Willen. Die Klinge sank.',
   'Statt Rache wählte {N} Gerechtigkeit und brachte {F} zu den Heilern der Splitterwacht. Der Hass ist fort. Geblieben ist ein Ziel: Morvath selbst.']}},
 legend:'Mit der zehnten Stufe wurde {N} zur Legende. Die Splitter antworten nun auf {N2} Ruf, und an einem Scheideweg aus Licht, Chaos, Elementen und Zeit wartet die Entscheidung, wer {N} am Ende sein wird.',
 path:{licht:'{N} wählte den Pfad des Lichts. Aus der Morgenröte wuchsen Flügel aus Polarlicht – als Aurora-Seraph ist {N} der Schild aller, die nicht mehr kämpfen können.',
  chaos:'{N} wählte den Pfad des Chaos und trank aus der Leere selbst. Die Dunkelheit gehorcht nun – noch. Als Leeren-Herrscher kämpft {N} mit den Waffen des Feindes gegen den Feind.',
  elem:'{N} wählte den Pfad der Elemente und trat in den Kreis der Urkräfte. Als Welten-Kaiser trägt {N} Glut, Flut, Hain und Sturm wie Juwelen in einer Krone.',
  zeit:'{N} wählte den Pfad der Zeit. Im Turm der Astraluhr lernte {N}, Augenblicke zu dehnen – der Astral-Chronist sieht jeden Schlag, bevor er fällt.'},
 high:{11:['Sternenbund','Der Kosmos öffnete sich für {N}. Zwischen Nebeln und kreisenden Welten fand {N} den Namen {P} in die Sternbilder geschrieben – ein Bund, der Zeitalter überdauert.'],
  12:['Heilige Geometrie','Heilige Muster umgeben {N} nun wie eine zweite Rüstung. In den Mandalas des Himmels liest {N} die Geschichte von {G} und versteht endlich, warum die Wächter einst fielen.'],
  13:['Jenseits der Zeit','Für {N} gibt es keinen Anfang und kein Ende mehr. Durch leuchtende Dimensionstore wandert {N} in vergangene Schlachten – und kehrt jedes Mal mit einer Antwort zurück.'],
  14:['Krone der Schöpfung','Am Ende des Weges legte der zerbrochene Himmel {N} die Krone der Schöpfung auf. Doch {N} setzt sich nicht auf den Thron, sondern reicht {P} die Hand: „Niemand wird allein zur Legende.“'],
  15:['Urgewalt','Hinter der Krone wartete keine Ruhe, sondern Kraft. {N} spürte, wie die Urgewalt der ersten Stunde durch die Adern floss, und begriff: Wer sie trägt, muss sie lenken, bevor sie ihn lenkt.'],
  16:['Götterfunke','Die alten Götter schwiegen, doch ihr Funke fand {N}. In {G} flackerte ein Licht auf, das keine Flamme löschen kann, und {P} sah zum ersten Mal, wie {N} gelassen in den Himmel lächelte.'],
  17:['Schöpferhand','Was {N} berührte, nahm Gestalt an. Brücken aus Licht, Wege durch Nebel, ein Stern für jeden, der sich verirrt hatte. „Schöpfen heißt schützen“, sagte {N} und baute weiter.'],
  18:['Prismenlicht','Das Licht brach sich in {N} und zeigte alle Farben der Welt. Wo es über die Rüstung strich, glommen Regenbogen auf, und selbst die Schatten in {G} neigten sich dem Schein zu.'],
  19:['Jenseits der Sterne','Hinter dem letzten Sternbild öffnete sich ein stilles Meer. {N} trat hinaus, ohne sich umzusehen, denn {P} hielt hinter ihm die Tür offen und würde sie niemals schließen.'],
  20:['Das Unvergängliche','Zeitalter vergingen, Namen verblassten, nur {N} blieb. Nicht aus Stolz, sondern als Wächter: Solange jemand zum Turm aufsieht, brennt das Licht von {N}, ungebrochen und unvergänglich.']}};
const ARCK=Object.keys(LORE.arcs);
const gen=n=>/[sxzß]$/i.test(n)?n+'’':n+'s';
function loreCtx(h){const id=Math.abs(h.id|0),hr=k=>((Math.sin((id+3)*91.7+k*37.3)*43758.5453)%1+1)%1;
  const r0=REGIONS.map((r,i)=>[r,i]).filter(x=>x[0][1]===h.el),r1=r0.filter(x=>x[1]<24),regs=r1.length?r1:r0.length?r0:REGIONS.map((r,i)=>[r,i]),rg=regs[Math.floor(hr(1)*regs.length)][0];   /* Elemente ohne Region unter 24 (Frost, Erde, Zeit, Aether, Seuche): spätere Regionen statt Absturz */
  const bd=bondOf(h),P=bd?HEROES[bd.p]:HEROES[(id+7)%HEROES.length];
  const fe=ELS.find(e=>e!==h.el&&mult(e,h.el)>1)||ELS[(ELS.indexOf(h.el)+1)%6],fs=HEROES.filter(x=>x.el===fe&&x.id!==P.id&&x.id<360),F=fs[Math.floor(hr(2)*fs.length)];
  const ms=HEROES.filter(x=>x.el===h.el&&x.r>=5&&x.id!==h.id&&x.id<360),mi=Math.floor(hr(3)*3),M=mi===0?'Ilara':mi===1?'Brom':(ms[Math.floor(hr(4)*ms.length)]||{name:'Ilara'}).name;
  return{arc:ARCK[Math.floor(hr(5)*ARCK.length)],hr,P,F,M,bd,v:{N:h.name,N2:gen(h.name),E:ELEM[h.el].n,R:rg[0],G:rg[2],GT:rg[3],W:WK[h.w].n,P:P.name,F:F?F.name:'Vael',M,B:bd?bd.n:'Weggefährten'}}}
function loreChapters(h){const L=loreCtx(h),fill=t=>t.replace(/\{(\w+)\}/g,(m,k)=>L.v[k]??m),top=maxTop(h.r),pick=(arr,k,used)=>{let i=Math.floor(L.hr(k)*arr.length);for(let n=0;n<arr.length&&used.has(i);n++)i=(i+1)%arr.length;used.add(i);return arr[i]};
  const out=[],used=new Set(),A=LORE.arcs[L.arc],path=(save.owned[h.id]||{}).path;
  for(let s=h.r;s<=top;s++){let t,x;
    if(s===h.r){t='Herkunft';x=pick(LORE.origin,10,new Set())}
    else if(s<=4){t='Wanderjahre';x=pick(LORE.grow,20+s,used)}
    else if(s===5){t='Bewährung';x=pick(LORE.trial,30,new Set())}
    else if(s<=9){t=A.t[s-6];x=A.x[s-6]}
    else if(s===10){t=path?PATHS[path].t:'Legende';x=path?LORE.path[path]:LORE.legend}
    else{t=LORE.high[s][0];x=LORE.high[s][1]}
    out.push({s,t,x:fill(x)})}
  if(L.bd){const both=!!save.owned[h.id]&&!!save.owned[L.P.id];out.splice(1,0,{s:'b',t:'Bund: '+L.v.B,x:fill(LBOND[L.v.B]||LBOND.Waffengefährten),lock:!both})}
  return{L,A,out}}
function openLore(h){const er=effR(h),{L,A,out}=loreChapters(h),lo=save.lore||(save.lore={}),seen=lo[h.id]||0;lo[h.id]=er;store();
  const ownP=save.owned[L.P.id],ownF=L.F&&save.owned[L.F.id];
  modal(`<h2>Legende · ${esc(h.name)}</h2><p class="sub">Schicksal: <b>${A.n}</b> · Heimat: ${esc(L.v.R)}</p>
  <div class="lore">${out.map(c=>{if(c.s==='b')return`<div class="lch bund${c.lock?' lock':''}" style="--lc:#ffd78a"><div class="lh"><b>🤝</b><span>${esc(c.t)}</span></div><p>${c.lock?`🔒 Dieses gemeinsame Kapitel wird enthüllt, sobald du ${esc(L.P.name)} besitzt.`:esc(c.x)}</p></div>`;
    const open=c.s<=er,neu=open&&c.s>seen&&seen>0;return`<div class="lch${open?'':' lock'}" style="--lc:${RAR[c.s].c}"><div class="lh"><b>${stars(c.s)}</b><span>${open?esc(c.t):rn(c.s)}</span>${neu?'<em>neu</em>':''}</div><p>${open?esc(c.x):`🔒 Dieses Kapitel wird mit ${c.s}★ (${rn(c.s)}) enthüllt.`}</p></div>`}).join('')}</div>
  <div class="lconn"><b>Verbindungen</b><span>🤝 ${esc(L.v.B)}: ${esc(L.P.name)} ${ownP?'✔':'<i>(noch nicht gefunden)</i>'}</span><span>⚔ Rivalität: ${esc(L.v.F)} ${ownF?'✔':'<i>(noch nicht gefunden)</i>'}</span><span>🧭 Lehrmeister: ${esc(L.M)}</span><button class="btn sm alt" type="button" data-a="net" style="margin-top:4px">🕸 Legenden-Netz</button></div>
  <div class="acts"><button class="btn alt" type="button" data-a="x">Schließen</button></div>`,{x:()=>{closeModal();if(det)renderDetail()},net:()=>{closeModal();openNet()}})}
const loreNew=h=>{const lo=save.lore||{};return lo[h.id]!=null&&effR(h)>lo[h.id]};
/* Wächterprüfungen: Bosse mit festen Mustern */
const TRIALS=MODES.TRIALS;   /* Daten, Muster und Belohnungen der Wächterprüfungen: modes.js */
const trialN=T=>'Echo von '+REGIONS[T.reg][2];
function openTrial(i){const T=TRIALS[i];trialSheet(i,JGW.pick(T,(save.trial||{})[i],save.cleared))}
/* Prüfungsfenster mit Stufenwahl (Wave B, §117): Grundprüfung und Stufen I–V mit je einer Zusatz-Auflage. Die Wahl lebt nur im Fenster. */
function trialSheet(i,s){const T=TRIALS[i],E=ELEM[T.el],imm=ELEM[ELS.find(e=>mult(e,T.el)>1)||ELS[(ELS.indexOf(T.el)+3)%6]],v=(save.trial||{})[i],lv=JGW.lv(v),
    S=s?JGW.stage(s):null,B=JGW.boss(s)||{},L=JGW.L(MODES.trialL(T),s),can=JGW.open(T,s,v,save.cleared),first=s?lv<=s:!lv,
    left=MODES.TRIAL.tries-dayCount('trial'),W=s?JGW.reward(T,s,first,MODES.trialL(T),MODES.TRIAL.again):null,
    chip=k=>{const o=JGW.open(T,k,v,save.cleared),d=k?lv>k:lv>0;return`<button type="button" class="${k?'':'g0 '}${k===s?'on ':''}${d?'won':o?'go':'lock'}" data-a="st" data-s="${k}" aria-pressed="${k===s}" aria-label="${k?'Stufe '+JGW.stage(k).n:'Grundprüfung'}: ${d?'bestanden':o?'offen':'gesperrt'}">${k?JGW.stage(k).n:'Grund'}<small>${d?'◆':o?'':'🔒'}</small></button>`},
    wtxt=W?(first?`Siegel ${S.n}: +${W.gems} Juwelen · +${W.ess[T.el]} ${E.n}-Essenz${W.bag?' · +'+W.bag.kris+' '+BIT.kris.n:''}${W.emblem?' · Emblem '+E.n+' (+'+W.star+' Sternenstaub)':''}`:`Wiederholung: +${W.ess[T.el]} ${E.n}-Essenz · +${fmt(W.gold)} Gold`)
      :lv?'Wiederholung: Essenzen und Gold':`Erstbelohnung: ${MODES.TRIAL.heroTier}★-Held + ${MODES.TRIAL.first.gems} Juwelen`,
    why=!can?'':left<=0?'Heute keine Versuche mehr':'',go=can&&left>0,
    lockTxt=s&&lv<s?`Erst ${s>1?'Stufe '+JGW.stage(s-1).n:'Grundprüfung'} bestehen`:`🔒 ab Stufe ${JGW.needOf(T,s)}`;
  modal(`<h2>${esc(trialN(T))}</h2><p class="sub">Wächterprüfung · ${E.n} · ${S?'Stufe '+S.n:'Grundprüfung'} · Gegnerstufe ${Math.round(L)} · empfohlen: Stufe ${JGW.L(T.u+MODES.TRIAL.recLv,s)}+</p>
  <div class="trst" role="group" aria-label="Stufe wählen">${[0,1,2,3,4,5].map(chip).join('')}</div>
  <p class="trau">${S?`<b>Zusatz-Auflage: ${S.t}</b> ${S.txt}`:'<b>Grundprüfung</b> ohne Zusatz-Auflage'} <span class="trsg" aria-label="Siegel ${JGW.seals(v)} von ${JGW.TR.max}">${JGW.sealStr(v)}</span>${JGW.emblem(v)?' 🏅':''}</p>
  <ul class="pat">${MODES.MECH.map(m=>`<li><span>${m.ic} ${m.k==='rot'&&B.tcd?'Alle '+B.tcd+' Runden':m.k==='imm'&&B.tim?'Ab '+Math.round(B.tim*100)+' % HP':m.when}</span><span class="mut">${m.txt.replace('{st}',ELST[T.el]?`<b>${STI[ELST[T.el]][1]}</b>`:'<b>Fluch</b>').replace('{imm}',`<b style="color:${imm.l}">${imm.n}</b>`)}</span></li>`).join('')}</ul>
  <p class="small trrw">${wtxt}</p>
  <div class="acts stick"><button class="btn" type="button" data-a="go" ${go?'':'disabled'}>${go?'Antreten':can?why:lockTxt}</button><button class="btn alt" type="button" data-a="x" data-focus>Zurück</button></div>`,{go:()=>{if(!go)return;closeModal();runTrial(i,s)},x:closeModal,st:b=>trialSheet(i,+b.dataset.s)})}
function runTrial(i,s){s=s|0;const T=TRIALS[i];if(s&&!JGW.open(T,s,(save.trial||{})[i],save.cleared))return;
  const L=JGW.L(MODES.trialL(T),s),boss=Object.assign({t:T.t,el:T.el,boss:1,named:1,nm:trialN(T),trial:1},JGW.boss(s));   /* Stufe I–V: Gegnerstufe und Boss-Auflage aus jagdwacht.js (§117) */
  if(dayCount('trial')>=MODES.TRIAL.tries)return;useDay('trial');store();
  const el=T.el,pool=POOL.slice(0,7),mob=()=>({t:pickA(pool),el,elite:Math.random()<MODES.TRIAL.eliteP?1:0});
  const sd=customStage({L,el,kind:'trial',back:'vTrial',title:'Wächterprüfung · '+trialN(T)+(s?' · Stufe '+JGW.stage(s).n:''),n:3,waves:[[mob(),mob(),mob()],[mob(),mob(),{t:pickA(pool),el,elite:1}],L>=MODES.TRIAL.bossWaveMin?[boss,{t:pickA(pool),el,elite:1}]:[boss]],music:'boss',extra:{hpm:MODES.TRIAL.hpm,noRetry:true}});if(s)sd.rule=JGW.rule(s);
  sd.win=R=>{const tr=save.trial||(save.trial={}),first=!tr[i],W=MODES.trialReward(T,first);if(first)tr[i]=1;
    if(s)trialStageWin(R,T,tr,i,s);else{if(W.hero){R.hero=pickA(MODES.trialPool(el));R.heroTier=MODES.TRIAL.heroTier;R.lines.push(`Prüfung bestanden! ${R.hero.name} schließt sich dir an.`);R.title='Prüfung bestanden!'}else R.lines.push('Prüfung erneut bestanden');
    R.gems+=W.gems||0;R.gold+=W.gold||0;for(const e in W.ess)R.ess[e]=(R.ess[e]||0)+W.ess[e]}bump('trial');if(view==='vAdv')renderAdv()};
  startBattle(sd)}
/* Sieg auf Stufe s (I–V): beim ersten Mal Siegel (und mit Stufe V das Emblem), Stand im vorhandenen save.trial[i] (1+s), sonst Wiederholung */
function trialStageWin(R,T,tr,i,s){const S=JGW.stage(s),first=JGW.lv(tr[i])===s,W=JGW.reward(T,s,first,MODES.trialL(T),MODES.TRIAL.again);
  if(first){tr[i]=s+1;R.lines.push(`Siegel ${S.n} errungen · ${trialN(T)}`);if(W.emblem)R.lines.push(`<b>Emblem ${ELEM[T.el].n}</b> · alle fünf Siegel`);R.title=W.emblem?'Emblem errungen!':'Siegel errungen!'}
  else R.lines.push(`Stufe ${S.n} erneut bestanden`);
  R.gems+=W.gems||0;R.gold+=W.gold||0;R.star+=W.star||0;for(const e in W.ess)R.ess[e]=(R.ess[e]||0)+W.ess[e];
  if(W.bag){R.bag=R.bag||{};for(const k in W.bag)R.bag[k]=(R.bag[k]||0)+W.bag[k]}}

/* Event-Inseln (Daten und Regeln: MODES in modes.js). Fortschritt je Insel in save.isl, bleibt über die Wochen erhalten. */
const islState=()=>save.isl||(save.isl={});
/* Anzeige der Event-Inseln: Bildschirm vEvent (eventview.js, Patch 4.15); die Regeln stehen in modes.js, der Start in runIsland. */
function runIsland(k){const I=MODES.ISLANDS.find(x=>x.k===k),N=MODES.ISL.stages;if(!I||!MODES.islOpen(weekNo()).includes(I)||dayCount('isl')>=MODES.ISL.perDay)return;
  const st=islState(),p=st[k]||0,done=p>=N,i=done?N-1:p;if(!done&&!MODES.islCanRun(i,save.cleared))return;
  const h=HEROES[I.hero],boss=MODES.islBoss(i);useDay('isl');store();
  const sd=customStage({L:MODES.islL(i,save.cleared),el:I.el,kind:'event',back:'vEvent',title:`${I.n} · ${done?'Wiederholung':(i+1)+'/'+N}`,boss,nm:boss?h.name+'s Prüfung':undefined,bossT:boss?'drache':undefined,music:boss?'boss':'dungeon'});
  sd.win=R=>{const st=islState(),nw=!done&&(st[k]||0)===i;
    if(nw){st[k]=i+1;const m=MODES.islMilestone(i+1);if(m){if(m.gems)R.gems+=m.gems;if(m.tier){R.hero=h;R.heroTier=m.tier;R.lines.push(m.tier>h.r?`${h.name} steigt direkt auf ${m.tier}★!`:`${h.name} schließt sich dir an!`)}}}
    else R.gems+=MODES.islRepeat(i).gems;
    islTreasure(R,I,nw,boss);if(view==='vAdv')renderAdv()};
  sd.again=()=>runIsland(k);sd.rule=islRule(I);startBattle(sd)}
/* Event-Inseln (Wave C, §118): Regel der Woche je offener Insel (vorhandene Kampfregeln, die zwei Inseln nie gleich) und Inselschatz der Woche
   (Punkte je Inselsieg im Wochenzähler #iP/#iM, drei Meilensteine mit Essenzen der Insel, Sternenstaub und Juwelen). */
function islRule(I){const w=weekNo(),ix=Math.max(0,MODES.islOpen(w).indexOf(I)),k=WIS.ruleKey(w,ix),T=TRULES.find(r=>r.k===k)||TRULES[0];
  return k==='bless'?{k,el:I.el,n:`Segen: ${ELEM[I.el].n} macht +50 % Schaden, alle anderen −30 %`}:{k,n:T.n}}
function islTreasure(R,I,nw,boss){const m=misState(),K=WIS.IS.keys,wk=WIS.islWeek(m.wc[K.p],m.wc[K.m],WIS.islPts(nw,boss));m.wc[K.p]=wk.p;m.wc[K.m]=wk.m;
  for(const h of wk.hit){const g=h.give;R.gems+=g.gems||0;R.star=(R.star||0)+(g.star||0);if(g.ess)R.ess[I.el]=(R.ess[I.el]||0)+g.ess;R.lines.push(`Inselschatz: ${h.at} Punkte erreicht`)}}

/* Jagd-Bosse (Wave B, §117): Punkte über den Runden-Multiplikator und Breakpoints (sd.hj, jagdwacht.js), Wertung beim Ende der Jagd.
   Jagdwoche und Breakpoint-Essenzen nur als Schlüssel im Wochenzähler der Missionen (misState().wc: #jP, #jM, #jE, verfallen mit der Woche). */
function huntEnd(sd,md,killed){const s=sd.hj||JGW.start(md),b=foes.find(f=>f.boss);JGW.tick(s,dmgDone,turn,killed?0:b?b.hp/b.mhp:1);return s}
function huntWeek(Rw,sc,bp,el){const m=misState(),K=JGW.WK.keys,Lt=JGW.loot(sc,bp,m.wc[K.e]),wk=JGW.week(m.wc[K.p],m.wc[K.m],JGW.weekAdd(sc,bp));
  m.wc[K.p]=wk.p;m.wc[K.m]=wk.m;
  if(Lt.ess){m.wc[K.e]=(m.wc[K.e]|0)+Lt.ess;Rw.ess[el]=(Rw.ess[el]||0)+Lt.ess;Rw.lines.push(`Breakpoints ${bp}/${JGW.HJ.bp.length}: +${Lt.ess} ${ELEM[el]?ELEM[el].n:''}-Essenz`)}
  for(const h of wk.hit){const g=h.give;Rw.gems+=g.gems||0;Rw.star+=g.star||0;if(g.bag){Rw.bag=Rw.bag||{};for(const k in g.bag)Rw.bag[k]=(Rw.bag[k]||0)+g.bag[k]}
    Rw.lines.push(`Jagdwoche: ${fmt(h.at)} Punkte erreicht`)}}
/* Großjagd: Daten, Punkte und Beute in MODES (modes.js); Wochenstand in save.gh */
const ghState=()=>{const w=weekNo();let G=save.gh;if(!G||G.w!==w)G=save.gh={w,best:0,ms:0};return G};
function runGiant(){if(dayCount('giant')>=MODES.GIANT.tries)return;const g=MODES.giantOf(weekNo());useDay('giant');store();
  const sd=customStage({L:MODES.giantL(save.cleared),el:g.el,kind:'hunt',back:'vHunt',title:'Großjagd · '+g.n,n:1,waves:[[{t:g.t,el:g.el,boss:1,named:1,nm:g.n,sz:g.sz}]],music:'boss',
    extra:{hunt:true,noRetry:true,retreat:true,hpAbs:MODES.giantHP(teamPower()),camZ:MODES.GIANT.camZ}});
  sd.hj=JGW.start('giant');sd.endModal=how=>finishGiant(how,sd,g);sd.timeUp=()=>finishGiant('time',sd,g);startBattle(sd)}
function finishGiant(how,sd,g){phase='end';const G=ghState(),killed=how==='win',hj=huntEnd(sd,'giant',killed),o={dmg:hj.w,sparks:sparkN,chain:chainMax,alive:heroes.filter(h=>!h.dead).length,killed,turnsLeft:MODES.speedLeft(turn,MODES.GIANT.par)};
  const parts=MODES.giantParts(o);parts[0]=JGW.dmgPart(hj);parts.splice(1,0,JGW.bpPart(hj));   /* Schaden mit Runden-Multiplikator, Breakpoints (jagdwacht.js, §117) */
  const sc=parts.reduce((a,p)=>a+p[1],0),tier=MODES.giantTier(sc),Lt=MODES.giantLoot(tier),Lp=JGW.loot(sc,hj.bp,0),rec=sc>G.best;if(rec)G.best=sc;
  const Rw={gems:0,gold:Lp.gold,star:Lp.star,items:[],ess:{[g.el]:Lt.ess||0},book:0,lines:[],xp:Math.round(200+sd.L*10),akern:ASC.coreGiant(tier)};
  for(let i=0;i<(Lt.items||0);i++)Rw.items.push(makeItem(Math.max(60,save.cleared),rollItemR(save.cleared,tier*3),0));
  if(Lt.tal){Rw.tals=[];for(let i=0;i<Lt.tal;i++)Rw.tals.push(makeTal(talR(10+tier*5)))}
  for(const m of MODES.giantNewMs(G.ms,G.best)){Rw.gems+=m.gems;Rw.lines.push(`Wochenziel ${fmt(m.pts)} Punkte erreicht`);G.ms=m.i+1}
  const B=typeof BLS!=='undefined'?blsGiant(Rw,hj.bp,sd.L,g.el):null;huntWeek(Rw,sc,hj.bp,g.el);lootFinish(Rw,'giant',sd.lootMods,sd.L,g.el);grant(Rw);xpTeam(Rw.xp);bump('hunt');store();updGems();jingle(killed||rec?'victory':'defeat');
  const P=B&&B.pick,t0=Date.now(),A={back:()=>{if(P&&(misState().wc[BLS.KEYS.ga]|0))return;closeModal();show('vHunt')}};
  if(P)P.forEach((o,i)=>A['bp'+i]=()=>{const m=misState();if(Date.now()-t0<450||!(m.wc[BLS.KEYS.ga]|0))return;m.wc[BLS.KEYS.ga]=0;const R2={gems:0,gold:0,star:0,items:[],ess:{},book:0,lines:[]};
    blsPick(R2,o);grant(R2);store();updGems();SFX.coin();const e=$('blsP');if(e)e.innerHTML=`<p class="sub">Gewählt: <b>${o.t}</b></p>`;const k=$('sheet').querySelector('[data-a="back"]');if(k){k.hidden=false;k.focus({preventScroll:true})}});
  modal(`<h2>${killed?'Riese gefällt!':rec?'Neuer Rekord!':how==='flee'?'Rückzug':'Jagd beendet'}</h2><p class="sub">${esc(g.n)} · Beute-Stufe ${tier}/${MODES.GIANT.ms.length}${B?` · Belohnungsstufe ${B.st}/20`:''}</p>
  <ul class="score">${parts.map(p=>`<li><span>${p[0]}</span><b>${fmt(p[1])}</b></li>`).join('')}<li class="tot"><span>Punkte</span><b>${fmt(sc)}</b></li></ul>
  ${rewardHTML(Rw)}${blsPickHTML(P)}
  <div class="acts"><button class="btn" type="button" data-a="back"${P?' hidden':' data-focus'}>Zurück</button></div>`,A)}

/* Bestienjagd: Punktejagd mit Bestenliste */
const BEASTS=[['Panzertitan Grollmaul','titan','sturm'],['Tiefenkrake Ul’thar','kraken','flut'],['Glutdrache Ashkarr','drache','glut'],['Dornenhydra Verdis','hydra','hain'],['Sonnenkoloss Helion','golem','licht'],['Leerenfürst Vaelgor','daemon','schatten']];
const HUNTMS=[[10000,5],[25000,10],[50000,20],[100000,30]];
/* Sprite-Bestien (Patch 0.14): jederzeit wählbar neben der Wochenbestie; Punkte zählen in dieselbe Wochen-Bestenliste */
const HUNT_SB=SBOSS.HAND.map(t=>[SBOSS.DEF[t].nm,t,SBOSS.DEF[t].el]);
function huntPicks(){const w=weekNo();return[BEASTS[w%BEASTS.length],...HUNT_SB]}
function huntInfo(){const w=weekNo(),P=huntPicks();let H=save.hunt;if(!H||H.w!==w)H=save.hunt={w,best:[],ms:0};const b=P.find(p=>p[1]===H.sel)||P[0];return{w,n:b[0],t:b[1],el:b[2],H,P,sb:SBOSS.has(b[1])}}
function runHunt(){if(dayCount('hunt')>=3)return;const I=huntInfo(),L=Math.max(20,save.cleared*1.05)+10;useDay('hunt');store();
  const hp=Math.round(Math.max(30000,teamPower()*34));
  const sd=customStage({L,el:I.el,kind:'hunt',back:'vHunt',title:'Bestienjagd · '+I.n,n:1,waves:[[{t:I.t,el:I.el,boss:1,named:1,nm:I.n}]],music:'boss',extra:{hunt:true,noRetry:true,retreat:true,hpAbs:hp}});
  sd.hj=JGW.start('hunt');sd.endModal=how=>finishHunt(how,sd);sd.timeUp=()=>finishHunt('time',sd);startBattle(sd)}
function finishHunt(how,sd){phase='end';const I=huntInfo(),H=I.H,alive_=heroes.filter(h=>!h.dead).length,killed=how==='win',hj=huntEnd(sd,'hunt',killed);
  const parts=[JGW.dmgPart(hj),JGW.bpPart(hj),['Gleichklang ×'+sparkN,sparkN*300],['Längste Kette '+chainMax,chainMax*60],['Überlebende Helden '+alive_,alive_*500]];
  if(killed)parts.push(['Bestie erlegt!',5000+MODES.speedLeft(turn,MODES.HUNT.par)*2000]);
  const sc=parts.reduce((a,p)=>a+p[1],0),prev=H.best[0]?H.best[0].s:0,rec=sc>prev;
  H.best.push({s:sc,d:today(),n:1});H.best.sort((a,b)=>b.s-a.s);H.best=H.best.slice(0,5);H.best.forEach(x=>{if(x.s!==sc)delete x.n});
  const Lt=JGW.loot(sc,hj.bp,0),Rw={gems:rec?10:0,gold:Lt.gold,star:Lt.star,items:[],ess:{},book:0,lines:[],xp:Math.round(200+sd.L*10),akern:ASC.coreHunt(killed)};
  while(H.ms<HUNTMS.length&&H.best[0].s>=HUNTMS[H.ms][0]){Rw.gems+=HUNTMS[H.ms][1];Rw.lines.push(`Wochenziel ${fmt(HUNTMS[H.ms][0])} Punkte erreicht`);H.ms++}
  huntWeek(Rw,sc,hj.bp,I.el);lootFinish(Rw,'hunt',sd.lootMods,sd.L,I.el);grant(Rw);const ups=xpTeam(Rw.xp);bump('hunt');store();updGems();jingle(killed||rec?'victory':'defeat');
  modal(`<h2>${killed?'Bestie erlegt!':rec?'Neuer Rekord!':how==='flee'?'Rückzug':'Jagd beendet'}</h2><p class="sub">${esc(I.n)}</p>
  <ul class="score">${parts.map(p=>`<li><span>${p[0]}</span><b>${fmt(p[1])}</b></li>`).join('')}<li class="tot"><span>Punkte</span><b>${fmt(sc)}</b></li></ul>
  ${rewardHTML(Rw)}${huntListHTML(H)}
  <div class="acts"><button class="btn" type="button" data-a="back">Zurück</button></div>`,{back:()=>{closeModal();show('vHunt')}})}
/* Jagdwoche und Regeln (Wave B, §117): Punkte aller Jagden der Woche, Meilensteine, Multiplikator, Breakpoints, Beute-Deckel */
function huntWeekHTML(){const W=JGW.weekState(misState().wc),H=JGW.HJ,g=m=>[m.gems?m.gems+'💎':'',m.star?m.star+'✦':'',m.bag?Object.keys(m.bag).map(k=>m.bag[k]+(BIT[k]?BIT[k].ic:'')).join(''):''].filter(Boolean).join(' ');
  return`<div class="hjw"><b>Jagdwoche ${W.m}/${W.n}</b><small>${fmt(W.p)} Punkte aus allen Jagden dieser Woche (zählt ab Breakpoint ${Math.round(H.bp[0]*100)} %)${W.next?' · nächstes Ziel '+fmt(W.next):' · alle Ziele erreicht'}</small>
  <div class="hjbar" role="progressbar" aria-label="Jagdwoche" aria-valuemin="0" aria-valuemax="${W.max}" aria-valuenow="${W.p}"><i style="width:${Math.round(W.p/W.max*100)}%"></i></div>
  <div class="hjms">${JGW.WK.ms.map((m,i)=>`<span class="${W.m>i?'on':''}">${fmt(m.at)}<small>${g(m)}</small></span>`).join('')}</div>
  <p class="small mut">Runden-Multiplikator ×${String(H.m0.toFixed(2)).replace('.',',')} + ${String(H.step).replace('.',',')} je Runde + ${String(H.bpAdd).replace('.',',')} je Breakpoint, höchstens ×${String(H.mMax.toFixed(2)).replace('.',',')} · Breakpoints bei ${H.bp.map(x=>Math.round(x*100)).join(' / ')} % Boss-Leben · Beute je Jagd höchstens ${fmt(H.cap.gold)} Gold und ${H.cap.star} Sternenstaub, Breakpoint-Essenzen ${W.ess}/${H.cap.essWeek} diese Woche</p></div>`}
function huntListHTML(H){return`<div class="hlist"><b>Bestenliste dieser Woche</b>${H.best.length?H.best.map((x,i)=>`<span class="${x.n?'new':''}"><i>${i+1}.</i>${fmt(x.s)} Punkte<small>${x.d}</small></span>`).join(''):'<span class="mut">Noch keine Jagd</span>'}</div>`}
function openHuntList(){const I=huntInfo();modal(`<h2>Bestenliste</h2><p class="sub">${esc(I.n)} · Woche ${I.w%52+1}</p>${huntListHTML(I.H)}${huntWeekHTML()}<div class="acts stick"><button class="btn alt" type="button" data-a="x">Schließen</button></div>`,{x:closeModal})}

/* Legenden-Netz */
const LBOND={Geschwister:'{N} und {P} teilen mehr als nur Blut. Als Kinder versprachen sie einander, nie gegeneinander zu kämpfen – ein Versprechen, das {F} einst auf eine harte Probe stellte. Seit beide wieder vereint sind, kämpfen sie Rücken an Rücken.',
 Rivalen:'Kein Duell zwischen {N} und {P} endete je unentschieden – bis zu jener Nacht in {R}, als beide gemeinsam gegen eine Übermacht standen. Seitdem zählen sie ihre Siege nicht mehr gegeneinander, sondern miteinander.',
 Waffengefährten:'{N} und {P} lernten sich im Lazarett der Splitterwacht kennen, beide verwundet, beide zu stur zum Liegenbleiben. Seither hält jeder dem anderen den Rücken frei, und keiner erinnert sich, wer wem öfter das Leben gerettet hat.',
 Seelenverwandte:'Es heißt, zwischen {N} und {P} sei ein feiner Lichtfaden zu sehen, wenn beide nebeneinander kämpfen. Fällt der eine, steht der andere auf – so war es immer, und so wird es bleiben.'};
function netPairs(){const out=[];for(let k=0;k<180;k++){const a=HEROES[2*k],b=HEROES[2*k+1];if(!a||!b)continue;const oa=!!save.owned[a.id],ob=!!save.owned[b.id];if(oa||ob)out.push({k,a,b,oa,ob,full:oa&&ob,bn:BONDN[k%4]})}return out}
function openNet(){const P=netPairs(),full=P.filter(p=>p.full).length,ln=save.lnet||(save.lnet={}),open=P.filter(p=>p.full&&!ln[p.k]).length;
  const por=(h,o)=>`<img class="${o?'':'sil'}" src="${portraitURL(fm(h))}" alt="">`;
  modal(`<h2>Legenden-Netz</h2><p class="sub">Vollständige Bünde: <b style="color:#fff">${full}</b> / ${netMax()} · Für jeden neuen Bund gibt es 5 Juwelen und ein gemeinsames Legenden-Kapitel.</p>
  ${open?`<button class="btn free" type="button" data-a="claim">${open} Bund${open>1?'-Belohnungen':'-Belohnung'} abholen (+${open*5} 💎)</button>`:''}
  <div class="net">${P.sort((x,y)=>(y.full-x.full)||(x.k-y.k)).map(p=>`<button type="button" class="np${p.full?' full':''}" data-k="${p.k}" style="--ca:${ELEM[p.a.el].c};--cb:${ELEM[p.b.el].c}">
    ${por(p.a,p.oa)}<i class="lnk"></i>${por(p.b,p.ob)}<span><b>${esc(p.oa?p.a.name:'???')} & ${esc(p.ob?p.b.name:'???')}</b><small>${p.bn}${p.full?(ln[p.k]?' · ✔':' · neu!'):' · Partner fehlt'}</small></span></button>`).join('')||'<p class="mut">Sammle Helden, um ihre Bünde zu entdecken.</p>'}</div>
  <div class="acts"><button class="btn" type="button" data-bnd="1">Resonanz &amp; Seelenband</button><button class="btn alt" type="button" data-a="x">Schließen</button></div>`,
  {x:closeModal,claim:()=>{let n=0;for(const p of netPairs())if(p.full&&!ln[p.k]){ln[p.k]=1;n++}save.gems+=n*5;store();updGems();SFX.coin();openNet()}});
  $('sheet').querySelectorAll('.np').forEach(b=>b.addEventListener('click',()=>{const p=P.find(x=>x.k===+b.dataset.k);const h=p.oa?p.a:p.b;closeModal();openLore(h)}));{const bb=$('sheet').querySelector('[data-bnd]');if(bb)bb.addEventListener('click',()=>{if(typeof BNDV!=='undefined')BNDV.open('net')})}}
/* Zahl aller möglichen Bünde (Paare 2k/2k+1 aus Standard-Helden, ohne Turm-Helden), statt der alten festen 180 */
function netMax(){let n=0;for(let k=0;2*k+1<HEROES.length;k++){const a=HEROES[2*k],b=HEROES[2*k+1];if(a&&b&&!a.cat&&!b.cat)n++}return n}
const ICOP={"⚔": "<path d=\"M5 19 17 7M14 4h6v6l-9 9M19 19 7 7M10 4H4v6l9 9\"/><path d=\"M3 21l3-3M21 21l-3-3\"/>", "💎": "<path d=\"M6 4h12l4 6-10 11L2 10z\"/><path d=\"M2 10h20M9 4l-2 6 5 11 5-11-2-6\"/>", "👥": "<circle cx=\"9\" cy=\"8\" r=\"3.2\"/><circle cx=\"17\" cy=\"9\" r=\"2.6\"/><path d=\"M3 20c0-4 3-6 6-6s6 2 6 6M15 14c3-.5 6 1.5 6 5\"/>", "🏘": "<path d=\"M3 12 12 4l9 8M6 10v10h12V10M10 20v-6h4v6\"/>", "🏠": "<path d=\"M3 12 12 4l9 8M6 10v10h12V10M10 20v-6h4v6\"/>", "🎁": "<rect x=\"4\" y=\"9\" width=\"16\" height=\"11\"/><path d=\"M3 6h18v3H3zM12 6v14M12 6c-3-4-6-1-4 0M12 6c3-4 6-1 4 0\"/>", "📜": "<path d=\"M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 0 2 2H8a2 2 0 0 1-2-2zM6 4a2 2 0 0 0-2 2v2h2M10 9h6M10 13h6\"/>", "🏆": "<path d=\"M7 4h10v6a5 5 0 0 1-10 0zM7 6H3c0 3 1 5 4 5M17 6h4c0 3-1 5-4 5M12 15v4M8 20h8\"/>", "☰": "<path d=\"M4 7h16M4 12h16M4 17h16\"/>", "🗺": "<path d=\"M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14\"/>", "⛏": "<path d=\"M13 11 4 20M14 4c4 0 7 2 8 6-2-2-5-2-8-2M14 4c-3 1-5 3-6 6 2-2 4-2 6-2\"/>", "🗼": "<path d=\"M12 3v4M9 21l2-14h2l2 14M8 14h8M7 21h10M10 10h4\"/>", "🐉": "<path d=\"M3 15c2-6 6-9 11-9 3 0 5 1 7 3-2 0-3 1-4 2 1 1 1 3-1 4-2 3-6 4-9 3M10 11l2 1M20 8l1-3\"/>", "🏟": "<path d=\"M3 20h18M5 20V9h14v11M8 20v-8M12 20v-8M16 20v-8M3 9l9-5 9 5\"/>", "🏝": "<path d=\"M12 21V9M12 9c-2-4-6-4-8-2 3-1 5 0 8 2M12 9c2-4 6-4 8-2-3-1-5 0-8 2M12 9c-1-3-1-5 1-6M3 21c3-2 6-2 9 0 3-2 6-2 9 0\"/>", "⚖": "<path d=\"M12 4v16M6 20h12M5 7h14M5 7l-3 8h6zM19 7l-3 8h6z\"/>", "🏹": "<path d=\"M5 4c8 0 15 7 15 15M5 4v0M5 4c0 6 6 12 14 15M3 21 19 5M16 5h3v3\"/>", "🕸": "<circle cx=\"6\" cy=\"6\" r=\"2\"/><circle cx=\"18\" cy=\"7\" r=\"2\"/><circle cx=\"12\" cy=\"18\" r=\"2\"/><circle cx=\"12\" cy=\"11\" r=\"1.5\"/><path d=\"M7.5 7.5 11 10M16.5 8.5 13 10.2M12 12.5V16M7 8l4 9M17 9l-4 8\"/>", "🦋": "<path d=\"M12 7v13M12 12C9 3 3 4 3 8s4 6 9 4M12 12c3-9 9-8 9-4s-4 6-9 4M12 14c-4 1-6 4-5 6 2 1 4-2 5-4M12 14c4 1 6 4 5 6-2 1-4-2-5-4\"/>", "🔗": "<path d=\"M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1\"/>", "⭐": "<path d=\"m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z\"/>", "🌟": "<path d=\"m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8z\"/><path d=\"M12 7v3\"/>", "✦": "<path d=\"M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10 6-1 9-4 10-10z\"/>", "📚": "<path d=\"M4 4h4v16H4zM8 4h4v16H8zM13 6l4-1.5 3.5 14-4 1z\"/>", "📖": "<path d=\"M12 6c-2-2-6-2-9-1v14c3-1 7-1 9 1 2-2 6-2 9-1V5c-3-1-7-1-9 1zM12 6v14\"/>", "👾": "<path d=\"M6 8h12v6l-2 3H8l-2-3zM9 11h.01M15 11h.01M4 10v4M20 10v4M8 17l-1 3M16 17l1 3M9 4l1 4M15 4l-1 4\"/>", "⚒": "<path d=\"M4 20 14 10M12 4l8 8-3 3-8-8zM15 3l6 6\"/>", "🛡": "<path d=\"M12 3 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6zM12 7v11\"/>", "💾": "<path d=\"M12 3 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6zM9 12l2 2 4-4\"/>", "⚙": "<circle cx=\"12\" cy=\"12\" r=\"3.2\"/><path d=\"M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2\"/>", "💠": "<path d=\"M12 2 20 9 12 22 4 9zM4 9h16M12 2l-3 7 3 13 3-13z\"/>", "🔮": "<circle cx=\"12\" cy=\"11\" r=\"7\"/><path d=\"M7 20h10M9 8a4 4 0 0 1 3-2\"/>"};
const ico=(e,cls)=>ICOP[e]?`<svg class="ic ${cls||''}" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="url(#icg)" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICOP[e]}</g></svg>`:e;
(function(){const sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.setAttribute('width','0');sv.setAttribute('height','0');sv.style.position='absolute';sv.innerHTML='<defs><linearGradient id="icg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d0"/><stop offset=".55" stop-color="#e8c46a"/><stop offset="1" stop-color="#b0802a"/></linearGradient></defs>';document.body.prepend(sv);
 document.querySelectorAll('.hbtn i,.qb i,.chron i').forEach(i=>{i.innerHTML=ico(i.textContent.trim())})})();
/* Leistung: Anzeige, Bericht, Geraetetest */
const PFRes=()=>Math.min([1.75,1.35,1][save.opt.q|0]*RS,window.devicePixelRatio||1);
function perfStats(){const n=PF.n;if(!n)return{fps:0,ms:'0',p95:'0',max:'0'};const a=Array.from(PF.ring.slice(0,n)).sort((x,y)=>x-y),avg=a.reduce((s,x)=>s+x,0)/n;
  return{fps:Math.round(1/avg),ms:(avg*1000).toFixed(1),p95:(a[Math.floor(n*.95)]*1000).toFixed(0),max:(a[n-1]*1000).toFixed(0)}}
function perfMin(){const now=performance.now();return PF.st.filter(t=>now-t<60000).length}
function perfAgo(){if(!PF.sp.length)return'–';const s=Math.round((performance.now()-PF.sp[PF.sp.length-1].at)/1000);return s<90?s+' s':Math.round(s/60)+' min'}
function heapTxt(){const m=performance.memory;if(!m||!Number.isFinite(m.usedJSHeapSize)||m.usedJSHeapSize<=0)return'–';return Math.round(m.usedJSHeapSize/1048576)+' MB'+(Number.isFinite(m.jsHeapSizeLimit)&&m.jsHeapSizeLimit>0?' / '+Math.round(m.jsHeapSizeLimit/1048576):'')}
(function(){const el=document.createElement('div');el.id='perfHud';el.hidden=true;const tx=document.createElement('div'),gr=document.createElement('canvas');gr.width=120;gr.height=30;gr.className='pfg';el.appendChild(tx);el.appendChild(gr);document.body.appendChild(el);
  setInterval(()=>{if(!save.opt.pf){el.hidden=true;return}el.hidden=false;const s=perfStats();
    tx.textContent=`${s.fps} fps · ${s.ms} ms (p95 ${s.p95})\n${['Hoch','Mittel','Sparsam'][save.opt.q|0]} · ${PFRes().toFixed(2)}x${save.opt.rs===1?' fest':' auto'}${FXSLOT>0?' · Effekte '+Math.round(1/FXSLOT)+'/s':''}\nRuckler >50 ms: ${PF.s50} (>100: ${PF.s100}) · ${perfMin()}/min · zuletzt ${perfAgo()}\nSpitze ${Math.round(PF.smax*1000)} ms · Heap ${heapTxt()}${typeof guardInfo==='function'?' · Cache '+guardInfo().mb+' MB':''}`;
    const g=gr.getContext('2d');g.clearRect(0,0,120,30);g.fillStyle='#ffffff22';g.fillRect(0,30-Math.round(16.7/60*30),120,1);
    const n=Math.min(120,PF.n);for(let k=0;k<n;k++){const v=PF.ring[(PF.i-n+k+240)%240]*1000,h=Math.max(1,Math.min(30,Math.round(v/60*30)));g.fillStyle=v>100?'#ff3a3a':v>50?'#ff9a3a':v>33?'#ffe03a':'#7dffa0';g.fillRect(120-n+k,30-h,1,h)}},500)})();
function perfReport(){const s=perfStats(),L=[];
  L.push('Aetherklingen Leistungsbericht','Version: Build '+(window.AE_BUILD||'Web'),'Gerät: '+navigator.userAgent,
    `Bildschirm: ${innerWidth}x${innerHeight} · Pixeldichte ${window.devicePixelRatio||1} · Kerne ${navigator.hardwareConcurrency||'?'} · RAM ${navigator.deviceMemory||'?'} GB`,
    `Grafik: ${['Hoch','Mittel','Sparsam'][save.opt.q|0]}${save.opt.qMan?' (manuell)':' (automatisch)'} · Auflösung ${PFRes().toFixed(2)}x (${save.opt.rs===1?'fest':'auto'}) · Tempo ${spd()}x · Auto-Kampf ${save.opt.auto?'an':'aus'}`,
    `Letzte ${PF.n} Bilder: ${s.fps} fps · Ø ${s.ms} ms · p95 ${s.p95} ms · max ${s.max} ms`,'Nach Bildschirm:');
  for(const [k,o] of Object.entries(PF.v))L.push(`  ${k}: ${o.n} Bilder · Ø ${(o.s/o.n*1000).toFixed(1)} ms · max ${(o.m*1000).toFixed(0)} ms · >33 ms: ${Math.round(o.a/o.n*100)} % · >50 ms: ${Math.round(o.b/o.n*100)} %`);
  L.push(`Auflösungs-Anpassungen: ${PF.chg} · Effekt-Zwischenspeicher aktiv in ${PF.fxOn} Bildern`);
  L.push(`Ruckler seit Start (${Math.round((performance.now()-PF.t0)/1000)} s): >50 ms: ${PF.s50} · >100 ms: ${PF.s100} · schlimmste Spitze ${Math.round(PF.smax*1000)} ms · letzte Minute: ${perfMin()}`);
  if(PF.sp.length){L.push('Letzte Ruckler:');for(const q of PF.sp.slice().reverse())L.push(`  vor ${Math.round((performance.now()-q.at)/1000)} s: ${Math.round(q.ms)} ms · ${q.v}${q.ph?' · '+q.ph:''} · Grafik ${['Hoch','Mittel','Sparsam'][q.q]} · Auflösung ${q.rs.toFixed(2)}${q.fx?' · Effekt-Zwischenspeicher':''}`)}
  if(typeof ANIM!=='undefined'){const a=ANIM.stats();L.push(`Choreografie: Partikel-Spitze ${a.peak}/${a.n} · geplante Einschläge ${a.later}/${a.laterMax}`)}
  L.push(`Speicher: Heap ${heapTxt()}`);if(typeof guardReport==='function')L.push(...guardReport());if(typeof flowReport==='function')L.push(flowReport());
  if(save.opt.bench)L.push(`Gerätetest: ${save.opt.bench.ms.toFixed(1)} ms pro Bild → ${['Hoch','Mittel','Sparsam'][save.opt.bench.q]}`);
  return L.join('\n')}
function openPerf(){const txt=perfReport();
  modal(`<h2>Leistungsbericht</h2><p class="sub">Spiele zuerst ein paar Kämpfe (am besten mit Tempo 2× und Auto), dann „Kopieren“ und den Text an mich schicken.</p>
    <textarea id="pfOut" class="code" readonly style="height:210px;font-size:11px">${esc(txt)}</textarea><div class="acts" style="margin-top:6px"><button class="btn sm" data-a="copy" type="button">Kopieren</button><button class="btn sm alt" data-a="reset" type="button">Zähler zurücksetzen</button></div>
    <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {reset:()=>{PF.s50=0;PF.s100=0;PF.smax=0;PF.sp=[];PF.st=[];PF.t0=performance.now();openPerf()},copy:b=>{const t=$('pfOut');t.removeAttribute('readonly');t.select();t.setSelectionRange(0,t.value.length);let ok=false;try{ok=document.execCommand('copy')}catch(e){}t.setAttribute('readonly','');
      const done=()=>b.textContent='Kopiert!';if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,()=>{ok?done():b.textContent='Bitte markieren & kopieren'});else ok?done():b.textContent='Bitte markieren & kopieren'}})}
function runBench(manual){return new Promise(res=>{if(window.__benchOn||ARTWAIT())return res(null);window.__benchOn=1;
  const ov=document.createElement('div');ov.style.cssText='position:fixed;inset:0;z-index:90;background:#06050f;display:flex;align-items:center;justify-content:center;color:#ffe9a8;font:800 16px Nunito,sans-serif';
  const cb=document.createElement('canvas');cb.style.cssText='position:absolute;inset:0;width:100%;height:100%';ov.appendChild(cb);
  const tx=document.createElement('div');tx.style.cssText='position:relative;text-shadow:0 2px 0 #000;margin-top:-30vh';tx.textContent='Gerät wird getestet …';ov.appendChild(tx);document.body.appendChild(ov);
  const g=cb.getContext('2d',{alpha:false}),ids=[];for(const el of ELS){const h=HEROES.find(x=>x.r===5&&x.el===el&&!ids.includes(x.id));if(h)ids.push(h.id)}
  const oldQ=save.opt.q,oldGQ=GQ,oldRS=RS,oldA=AURAK,oldF=FXSLOT;save.opt.q=0;RS=1;GQ=0;AURAK=.6;FXSLOT=0;
  const forms=ids.slice(0,5).map(id=>formOf(HEROES[id],2));let n=0,last=0,sum=0,t=0;
  const fin=()=>{const ms=sum/Math.max(1,n-14),q=ms<22?0:ms<38?1:2;save.opt.q=oldQ;RS=oldRS;GQ=oldGQ;AURAK=oldA;FXSLOT=oldF;ov.remove();window.__benchOn=0;
    save.opt.bench={ms,q,at:Date.now()};if(manual||!save.opt.qMan){save.opt.q=q;save.opt.qMan=0}store();if(typeof syncQ==='function')syncQ();
    info('Gerät getestet',`${ms.toFixed(0)} ms pro Bild im Test. Grafik: ${['Hoch','Mittel','Sparsam'][q]}${manual||!save.opt.qMan?' (automatisch gewählt)':''}. Du kannst das jederzeit unter ⚙ ändern.`);res({ms,q})};
  const step=now=>{if(!last){last=now;requestAnimationFrame(step);return}const dt=now-last;last=now;n++;if(n>14)sum+=dt;t+=dt/1000;
    const {W,H,d}=fit(cb);g.setTransform(d,0,0,d,0,0);drawBg(g,t,'flut',1,W,H);const s=W/150;
    forms.forEach((f,i)=>drawHero(g,{...f,i},W*(.18+i*.16),H*(.5+(i%2)*.13),s,t));
    if(n<84)requestAnimationFrame(step);else fin()};requestAnimationFrame(step)})}
setTimeout(function chk(){if(save.opt.bench||save.opt.qMan||navigator.webdriver)return;if(story||!$('modal').hidden||view!=='vHome'||det||ARTWAIT()){setTimeout(chk,2500);return}runBench(false)},5000);
/* Homescreen */
const hcv=$('hcv'),hctx=hcv.getContext('2d');let hSayT=0;
const HQ={glut:['Mein Feuer brennt nur für dich!','Heute schmelzen wir ein paar Gegner, ja?','Spürst du die Hitze? Das bin ich.'],
  flut:['Ruhig wie das Meer, stark wie die Flut.','Die Gezeiten sind heute auf unserer Seite.','Ein klarer Kopf gewinnt jeden Kampf.'],
  hain:['Der Wald flüstert: Wir schaffen das!','Wurzeln geben Kraft. Und Mut.','Jeder Baum war einmal ein kleiner Samen.'],
  sturm:['Schneller als der Blitz, sag ich dir!','Ich höre schon den Donner. Los geht’s!','Kein Sturm hält uns auf.'],
  licht:['Das Licht führt uns zu Morvath.','Ich glaube an dich, Beschwörer.','Solange wir zusammen sind, wird es hell.'],
  schatten:['Im Dunkeln sieht man die Sterne besser.','Die Schatten gehorchen mir. Meistens.','Ich bleibe an deiner Seite. Lautlos.'],
  frost:['Kalt? Nur für unsere Gegner.','Jede Schneeflocke ist ein kleines Wunder.','Bleib ruhig. Der Winter hat Geduld.'],
  erde:['Fest wie ein Berg, treu wie der Fels.','Der Boden unter uns hält. Immer.','Geduld, Freund. Steine wachsen langsam.'],
  zeit:['Keine Sorge, wir haben alle Zeit der Welt.','Ich habe diesen Moment schon einmal gesehen.','Jede Sekunde zählt. Nutze sie.'],
  aether:['Die Sterne flüstern deinen Namen.','Zwischen den Welten ist Platz für uns.','Alles ist verbunden. Alles.'],
  seuche:['Keine Angst, ich beiße nur Gegner.','Ein bisschen Fäulnis hat noch keinem geschadet.','Wo ich bin, wächst etwas. Meistens Pilze.']};
const HQA=['Wohin geht die Reise heute?','Morvath wird uns nicht aufhalten!','Noch ein paar Splitter, dann ist der Himmel wieder ganz.','Hast du schon nach dem Dorf gesehen?','Ich bin bereit, wenn du es bist!'];
function hToast(t){const e=$('hToast');e.textContent=t;e.hidden=false;clearTimeout(hToast.t);hToast.t=setTimeout(()=>e.hidden=true,3200)}
function leaderId(){const id=save.team.find(x=>x!=null&&save.owned[x]);return id??+Object.keys(save.owned)[0]}
function hNotes(){const ev=evInfo(),wb=wbInfo(),el=WDAY[new Date().getDay()],m=[];
  m.push(`📢 Event-Insel: ${ev.h.epi} · noch ${ev.left} Tag${ev.left>1?'e':''} · Belohnung: ${ev.h.name} (5★)`);
  m.push(`🐉 Weltboss: ${wb.n} Lv ${wb.lv} wartet auf dich`);
  m.push(`⛏ Tages-Dungeon: ${el==='alle'?'Freie Wahl aller Essenzen':ELEM[el].n+'-Essenzen'}`);
  if(save.free!==today())m.push('💎 Deine Gratis-Beschwörung ist heute noch frei!');
  return m}
let hBanI=0;
/* 5er-Team-Vorschau im Startmenü (§115). Nur Anzeige, gebaut in renderHome (nie im Bild), kein Zwischenspeicher, schreibt nichts.
   Porträts über tileImg/lazyPortraits (PCACHE), Rollen-Stein roTag, Resonanz/Band über BNDV.mini (dieselbe Rechnung wie die Team-Zeile). */
function homeTeam(){const el=$('hTeam');if(!el)return;const T=save.team||[],ld=ABIL.leaderId(T),nm=[];let s='';
  for(let i=0;i<BONDS.CFG.team;i++){const id=T[i],h=id!=null&&save.owned[id]?HEROES[id]:null;
    if(!h){s+='<i class="htm0" aria-hidden="true"></i>';continue}
    const g=RST.groupOf(h),r=effR(h);nm.push(`${h.name} (${r}★, ${g?g.kurz:''}, ${ELEM[h.el].n})${id===ld?' Anführer':''}`);
    s+=`<i class="htm${id===ld?' ld':''}" style="--ec:${ELEM[h.el].c}" aria-hidden="true">${tileImg(h)}${roTag(h)}<em>${r}★</em></i>`}
  const B=typeof BNDV!=='undefined'?BNDV.mini():{html:'',label:''},P=teamPower();
  el.innerHTML=`<button class="htmb" type="button" data-ht="team" aria-label="${esc('Team '+nm.length+' von '+BONDS.CFG.team+': '+(nm.join(', ')||'leer')+'. Antippen öffnet das Team')}">${s}</button>`+
    `<button class="htbd" type="button" data-ht="bnd" title="Teamstärke ${fmt(P)}" aria-label="${esc('Teamstärke '+fmt(P)+'. Resonanz und Seelenband: '+B.label)}"><b>⚔ ${fmtC(P)}</b><span>${B.html}</span></button>`;
  if(typeof lazyPortraits==='function')lazyPortraits(el)}
function renderHome(){const L=Math.min(MAXST,save.cleared+1),pct=Math.round(save.cleared/MAXST*100),R=REGIONS[Math.min(REGIONS.length-1,Math.floor(save.cleared/PER))];
  const LY=UIA.layer(R[1]),E=ELEM[R[1]];   /* Wappen mit Ebene der aktuellen Region (UI-Paket A, §99) */
  const TT=save.title||'Beschwörer',TL=TT.length;$('hProf').dataset.tl=TL>32?3:TL>24?2:TL>17?1:0;   /* §115: lange Titel kleiner statt umbrechen */
  $('hProf').innerHTML=`<i class="hwap" style="--ec:${E.c};--el:${E.l}" aria-hidden="true"><b>${Math.min(REGIONS.length,Math.floor(save.cleared/PER)+1)}</b></i><div class="hpc"><div class="hmp1"><b>${esc(TT)}</b></div>
    <div class="hmbar" title="${esc('Fortschritt '+save.cleared+'/'+MAXST+' · '+R[0]+' · '+LY.n)}"><i style="width:${pct}%"></i><em>Stufe ${save.cleared}/${MAXST} · <small class="hlayer" style="--ec:${E.c}">${LY.n}</small></em></div></div>`;homeTeam();   /* §115: Titel allein in Zeile 1, Ebene im Fortschritt: die Spange bleibt für jeden Titel und jede Ebene einzeilig */
  $('hNext').innerHTML=save.cleared>=MAXST?'★ Alle Stufen geschafft':`▶ Weiter: Stufe ${L}<small>${esc(stageData(L).name)}</small>`;
  $('hNext').disabled=save.cleared>=MAXST;
  const n=hNotes();$('hBan').textContent=n[hBanI%n.length];updBadges();
  if(typeof HHD!=='undefined'){HHS.md=1;HHS.dirty=1;HHS.tod=HHD.tod(new Date().getHours());const k0=Object.keys(save.owned)[0];HHS.id0=k0==null?-1:+k0;HHS.id=-2;
    HHS.rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches?1:0}
  $('vHome').style.setProperty('--hh-ec',E.c)}
setInterval(()=>{if(view==='vHome'&&!story){if(typeof HHD!=='undefined'){const t=HHD.tod(new Date().getHours());if(t!==HHS.tod){HHS.tod=t;HHS.dirty=1}}hBanI++;const n=hNotes(),b=$('hBan');b.classList.remove('roll');void b.offsetWidth;b.classList.add('roll');b.textContent=n[hBanI%n.length]}},4500);
/* Platzierung des Anführers auf dem Startbild (ab Patch 0.6): Fußpunkt bleibt am Boden (by), die Figur passt unter die Titelleiste. */
const HLY={sig:-1,s:1,x:0,y:0};
function homeLay(fh,W,top,by,x0,x1,maxS){x0=x0||0;x1=x1||W;maxS=maxS||0;
  const m=HLAY.mode(),sg=HLAY.sig(fh.id,fh.r,fh.path?fh.path.length:0,W,top,by,m,typeof GQ!=='undefined'?GQ:0,typeof polLv==='function'?polLv():1,x0,x1,maxS);
  if(sg===HLY.sig)return HLY;
  HLAY.fit(HLY,HLAY.box(fh),x0,top+8,x1,by,{ref:HLAY.REF[m],bs:0,maxS:maxS||undefined});HLY.sig=sg;return HLY}
/* Startbild HD (§100): Zustand nur zur Laufzeit. Maße werden nur bei Änderung gelesen (renderHome, Größe, Grafikstufe, RS, Schriften), nie je Bild. */
const HHS={cw:-1,ch:-1,q:-1,rs:-1,dpr:-1,W:0,H:0,d:1,md:1,dirty:1,acc:0,rm:0,tod:0,ri:-1,el:'hain',
  id:-2,id0:0,ev:-1,ao:-1,pl:-1,f:null,hel:'hain',lsig:-1,s:0,x:0,y:0,px:0,ok:0,T:0,B:0,x0:0,x1:0};
const HHIT={x:0,y:0,r:0,id:-1};          /* festes Treffer-Objekt (ersetzt hcv._hero) */
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{HHS.md=1});
function homeMeasure(){const M=HHS,v=$('vHome'),b=$('hBan'),bb=b.offsetParent?b:$('hProf'),lo=v.querySelector('.hlow'),l=v.querySelector('.hrl'),r=v.querySelector('.hrr');
  M.T=bb.offsetTop+bb.offsetHeight;M.B=(lo?lo.offsetTop:M.H*.6)-HHD.HERO.footGap;
  M.x0=l&&l.offsetParent?l.offsetLeft+l.offsetWidth+4:0;M.x1=r&&r.offsetParent?r.offsetLeft-4:M.W;if(M.x1-M.x0<40){M.x0=0;M.x1=M.W}M.md=0;M.lsig=-1}
function homeHero(){const M=HHS,h=HEROES[M.id];if(!h){M.f=null;M.ok=0;return}
  const f=M.ev?formOf(h,M.ev):Object.assign({},h);f.i=0;M.f=f;M.hel=h.el;M.lsig=-1}
/* je Bild: nur Zahlen-Vergleiche; teure Arbeit nur bei Änderung */
function homeCheck(q){const M=HHS,cw=hcv.clientWidth,ch=hcv.clientHeight,dpr=window.devicePixelRatio||1;
  if(cw!==M.cw||ch!==M.ch||q!==M.q||RS!==M.rs||dpr!==M.dpr||M.md){const d=fitD(),w=Math.round(cw*d),h=Math.round(ch*d);   /* nicht fit(): getBoundingClientRect misst während .view.enter das verkleinerte Rechteck */
    if(hcv.width!==w)hcv.width=w;if(hcv.height!==h)hcv.height=h;hcv._d=d;M.W=cw;M.H=ch;M.d=d;M.cw=cw;M.ch=ch;M.q=q;M.rs=RS;M.dpr=dpr;homeMeasure();M.dirty=1}
  const ri=Math.min(REGIONS.length-1,Math.floor(save.cleared/PER));if(ri!==M.ri){M.ri=ri;M.el=REGIONS[ri][1];M.dirty=1}
  let id=-1;const T=save.team;for(let i=0;i<T.length;i++){const x=T[i];if(x!=null&&save.owned[x]){id=x;break}}
  if(id<0)id=M.id0;if(!(id>=0))id=-1;const o=save.owned[id],ev=o?(o.ev||0):0,ao=artOn()?1:0;
  if(id!==M.id||ev!==M.ev||ao!==M.ao){M.id=id;M.ev=ev;M.ao=ao;homeHero();M.dirty=1}
  if(!M.f){M.ok=0;return}
  const pl=typeof polLv==='function'?polLv():1;if(M.lsig>=0&&pl===M.pl)return;M.pl=pl;   /* Platzierung nur nach Messung, Held- oder Politur-Wechsel (Sparsam: keine Rechnung je Bild) */
  const L=homeLay(M.f,M.W,M.T,M.B,M.x0,M.x1,HHD.maxS(Math.min(dpr,HHD.CFG.bakeD[q>2?2:q]),typeof HSPR!=='undefined'?HSPR.K:.6));
  if(L.sig!==M.lsig){M.lsig=L.sig;M.s=L.s;M.x=L.x;M.y=L.y;M.px=L.x+heroAnchor(M.f).fx*L.s;M.ok=L.s>=HHD.HERO.sMin?1:0;M.dirty=1}}
/* Startbild (UI-Paket A, §99): Lichtstrahlen von oben und aufsteigende Lichtteilchen in der Farbe der Ebene.
   Nur Zeichnen: keine Objekte, keine Listen, keine Verläufe je Bild (hexA ist begrenzt zwischengespeichert), nicht auf „Sparsam“. */
function homeRays(c,W,H,col,t){const K=UIA.HOME,cx=W*.5,cy=-H*.18;c.save();c.globalCompositeOperation='lighter';c.fillStyle=hexA(col,K.rayA);
  for(let i=0;i<K.rays;i++){const a=Math.PI*.5+(i-(K.rays-1)/2)*.2+Math.sin(t*K.raySpd+i*1.7)*.05,w=K.rayW*(1+.4*Math.sin(t*.6+i)),L=H*1.25;
    c.globalAlpha=.55+.45*Math.sin(t*.8+i*2.1);c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a-w)*L,cy+Math.sin(a-w)*L);c.lineTo(cx+Math.cos(a+w)*L,cy+Math.sin(a+w)*L);c.closePath();c.fill()}
  c.fillStyle=hexA(col,1);for(let i=0;i<K.motes;i++){const f=(i*.618034)%1,q=(t*K.moteSpd*(1+f)+i*.37)%1,x=W*(.06+.88*f)+Math.sin(t*.9+i)*10,y=H*(.92-q*.8),s=K.moteS*(1+f);
    c.globalAlpha=K.moteA*Math.sin(q*Math.PI);c.fillRect(x-s/2,y-s/2,s,s)}
  c.restore()}
function drawHome(dt){const c=hctx,q=save.opt.q|0;GQ=q;
  if(typeof HHDFX==='undefined')return drawHomeBase(c);
  homeCheck(q);
  if(q>=2&&!HHS.dirty){HHS.acc+=dt;if(HHS.acc<HHD.CFG.loStep)return}   /* Sparsam: Standbild */
  HHS.acc=0;HHS.dirty=0;
  const M=HHS,W=M.W,H=M.H,el=M.el,ql=M.rm?2:q;c.setTransform(M.d,0,0,M.d,0,0);
  HHDFX.back(c,time,el,M.ri,W,H,q,M);
  if(save.opt.q<2){drawWeather(c,time,el,W,H);homeRays(c,W,H,ELEM[el].l,time)}
  if(!M.ok){HHIT.r=0;return}
  HHDFX.under(c,time,ql,M);
  drawHero(c,M.f,M.x,ql<2?M.y+Math.sin(time*HHD.HERO.bobSpd)*HHD.HERO.bob:M.y,M.s,ql<2?time:0);
  HHDFX.over(c,time,ql,M);
  HHIT.x=M.x;HHIT.y=M.y-55*M.s;HHIT.r=Math.max(HHD.HERO.hitMin,55*M.s);HHIT.id=M.id}
function drawHomeBase(c){const {W,H,d}=fit(hcv);c.setTransform(d,0,0,d,0,0);const ri=Math.min(REGIONS.length-1,Math.floor(save.cleared/PER));drawBg(c,time,REGIONS[ri][1],ri,W,H)}
hcv.addEventListener('click',e=>{const H=HHIT;if(!H.r)return;const h=HEROES[H.id];if(!h)return;
  const r=hcv.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;if(Math.hypot(px-H.x,py-H.y)>H.r*1.3)return;
  SFX.tap();const q=Math.random()<.6?pickA(HQ[h.el]):pickA(HQA),b=$('hSay');
  b.innerHTML=`<b>${esc(h.name)}</b>„${esc(q)}“`;b.hidden=false;b.style.top=Math.max($('hBan').offsetTop+$('hBan').offsetHeight+6,H.y-H.r-60)+'px';clearTimeout(hSayT);hSayT=setTimeout(()=>b.hidden=true,3500)});
$('hBan').addEventListener('click',()=>{SFX.tap();openSub('adv')});
$('hTeam').addEventListener('click',e=>{const b=e.target.closest('[data-ht]');if(!b)return;SFX.tap();if(b.dataset.ht==='bnd'&&typeof BNDV!=='undefined')BNDV.open('home');else goView('vTeam')});
$('hNext').addEventListener('click',()=>{if(save.cleared>=MAXST)return;SFX.tap();mapReg=Math.min(REGIONS.length-1,Math.floor(save.cleared/PER));stageInfo(save.cleared+1);stageBack='vHome'});
$('vHome').addEventListener('click',e=>{const b=e.target.closest('[data-sub]');if(b){SFX.tap();return openSub(b.dataset.sub)}
  const q=e.target.closest('[data-q]');if(!q)return;SFX.tap();({login:()=>showLogin(false),mis:openMissions,ach:openAch,more:()=>openSub('more')})[q.dataset.q]()});
function goView(v,sel,tx){closeModal();show(v);if(sel)requestAnimationFrame(()=>{const t=document.querySelector(sel);if(t){t.scrollIntoView({block:'start',behavior:'smooth'});t.classList.remove('flashb');void t.offsetWidth;t.classList.add('flashb')}});if(tx)hToast(tx)}
function subTile(k,ic,t,sm,bad,st){return`<button class="stile${bad?' hot':''}${st?' st-'+st:''}" data-a="${k}" type="button">${st?UIA.bdg(st,st==='go'?'Offen':'Fertig'):''}<i>${ico(ic)}</i><b>${t}</b><small>${sm}</small></button>`}
/* UI-Paket B Teil 4 (§102): Rest-Versuche je Modus für die Status-Badges im Abenteuer-Menü (eine Stelle, dieselben Zähler wie die Ansichten) */
function advLeft(){const dun=Math.max(0,5-dayCount('ess'))+Math.max(0,3-dayCount('glim'))+Math.max(0,3-dayCount('gold')),vx=3*3-[0,1,2].reduce((n,k)=>n+dayCount('vx'+k),0),
    hb=Math.max(0,3-dayCount('hunt')),hg=Math.max(0,MODES.GIANT.tries-dayCount('giant'));
  return{dun,vx:Math.max(0,vx),wb:Math.max(0,MODES.WB.tries-dayCount('wb')),trial:Math.max(0,MODES.TRIAL.tries-dayCount('trial')),hb,hg,hunt:hb+hg}}
function openSub(k){const ev=evInfo(),wb=wbInfo(),F=save.twr.best+1,cl=claimables(),freeOK=save.free!==today(),loginOK=lgbOK();let html='',A={};
  const vilRdy=BUILD.some(B=>B.rate&&vilAmt(B.k)>=1);
  if(k==='adv'){const L=advLeft(),S=UIA.stOf;html=`<button class="profc" data-a="res" type="button" aria-label="Details zum Schlachtenmeister">${profHTML()}<small class="tap">Tippen für Details</small></button><h2>${ico('⚔','h')} Abenteuer</h2><div class="subg adv">`+subTile('map','🗺','Story-Karte',`Stufe ${save.cleared}/${MAXST}`)+subTile('dun','⛏','Dungeons',`Heute ${L.dun}/11 Versuche`,0,S(L.dun))+subTile('vortex','🌀','Wirbel-Tore',`Heute ${L.vx}/9 Versuche`,0,S(L.vx))+subTile('tower','🗼','Endloser Turm',floorName(save.twr.best+1,0,1))+
      subTile('wb','🐉','Weltboss',`${wb.n} Lv ${wb.lv}`,0,S(L.wb))+subTile('arena','🏟','Arena',`Rang ${rankOf(save.arena.pts)[1]}`)+subTile('event','🏝','Event-Insel',`noch ${ev.left} Tag${ev.left>1?'e':''}`)+subTile('trial','⚖','Wächterprüfungen',`${Object.keys(save.trial||{}).length}/${MODES.TRIALS.length} bestanden`,0,S(L.trial))+subTile('hunt','🏹','Jagd',`Bestie ${L.hb}/3 · Riese ${L.hg}/${MODES.GIANT.tries}`,0,S(L.hunt))+subTile('fest','🌟','Wochenfest',festSub(),festHot())+`</div>`;
    A={map:()=>{mapReg=Math.min(REGIONS.length-1,Math.floor(save.cleared/PER));goView('vMap')},dun:()=>goView('vDungeon'),vortex:()=>goView('vVortex'),tower:openTower,wb:()=>goView('vWBoss'),arena:()=>{closeModal();openArena()},event:()=>goView('vEvent'),trial:()=>goView('vTrial'),hunt:()=>goView('vHunt'),fest:()=>openFest(),res:()=>openRes('all',true)}}
  else if(k==='summon'){html=`<h2>${ico('💎','h')} Beschwören</h2><p class="sub">Du hast <b style="color:#fff">${fmt(save.gems)}</b> Juwelen und ✦ ${fmt(save.star)} Sternenstaub.</p><div class="subg">`+
      subTile('gate','💠',SUMMON.GATE.n,`${gatePool().length} Helden · 1–${SUMMON_MAX}★, selten ${MAXR}★`,freeOK)+subTile('shop','✦','Sternenstaub-Laden','Helden nach Wahl')+`</div>`+(freeOK?'<p class="sub c" style="color:#9fff9a">Heute ist noch eine Gratis-Beschwörung frei!</p>':'');
    A={gate:()=>goView('vSummon'),shop:()=>{closeModal();openShop()}}}
  else if(k==='heroes'){const n=Object.keys(save.owned).length;html=`<h2>${ico('👥','h')} Helden</h2><div class="subg">`+subTile('team','⭐','Team','Fünf Helden und Anführer')+subTile('all','📚','Alle Helden',`${n} gesammelt`)+
      subTile('evo','🦋','Evolution','Bis zu 7★ aufsteigen')+subTile('fus','🔗','Fusion','Helden für EP verschmelzen')+subTile('sfus','⭐','Sternenfusion','2 Helden → 1 Held mit +1★')+subTile('dex','📖','Helden-Lexikon',`${Object.keys(save.dex).filter(i=>HEROES[i]&&!HEROES[i].cat).length}/${MODES.NSTD}`)+subTile('fdex','👾','Gegner-Lexikon','Alle Gegnerarten')+subTile('net','🕸','Legenden-Netz',`${netPairs().filter(p=>p.full).length}/${netMax()} Bünde`,netPairs().some(p=>p.full&&!(save.lnet||{})[p.k]))+`</div>`;
    A={team:()=>goView('vTeam'),all:()=>goView('vTeam','#grid'),evo:()=>goView('vTeam','#grid','Tippe einen Helden an und wähle „Evolution“.'),fus:()=>goView('vTeam','#grid','Tippe einen Helden an und wähle „Fusion“.'),sfus:()=>{closeModal();starFuseInfo()},dex:openDex,fdex:openFDex,net:()=>{closeModal();openNet()}}}
  else if(k==='vil'){html=`<h2>${ico('🏘','h')} Dorf</h2><div class="subg">`+subTile('build','🏠','Gebäude',vilRdy?'Bereit zum Einsammeln!':'Produktion läuft',vilRdy)+subTile('forge','⚒','Schmiede','Ausrüstung schmieden')+subTile('gear','🛡','Ausrüstung',`${save.items.length} Teile im Inventar`)+`</div>`;
    A={build:()=>goView('vVil'),forge:()=>goView('vGear'),gear:()=>goView('vGear','#igrid')}}
  else{html=`<h2>${ico('☰','h')} Mehr</h2><div class="subg">`+subTile('mis','📜','Missionen',cl?`${cl} abholbar`:'Täglich und wöchentlich',cl>0)+subTile('ach','🏆','Erfolge','Titel freischalten')+subTile('login','🎁','Login-Bonus',`Brett ${LGB.state(save.login,today()).shown}/${LGB.CFG.days}`,loginOK)+
      subTile('chron','📖','Chronik','Story erneut ansehen')+subTile('opt','⚙','Einstellungen','Musik, Grafik, Tipps')+subTile('code','💾','Spielstand','Code sichern oder laden')+`</div>`;
    A={mis:openMissions,ach:openAch,login:()=>showLogin(false),chron:()=>{closeModal();$('chron').click()},opt:()=>{closeModal();$('mute').click()},code:openSaveCode}}
  modal(html+`<div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,A)}

/* Start */
$('dAct').addEventListener('click',e=>{const b=e.target.closest('[data-d="book"]');if(b&&det)useBook(det)});
if(hgMode()===1)loadArt();updGems();show('vHome');requestAnimationFrame(loop);
setTimeout(async()=>{if(!save.seen.intro)await playStory('intro',0);if(saveNote)setTimeout(()=>modal(`<h2>Spielstand</h2><p class="sub">${saveNote}</p><div class="acts"><button class="btn" data-a="ok" type="button">OK</button></div>`,{ok:()=>{if(!showLogin(true))closeModal()}}),300);else showLogin(true);updBadges();   /* Spielstand-Hinweis zuerst, danach das Login-Brett (sonst überdeckt der Hinweis das Brett vor dem Abholen) */setTimeout(()=>{if($('modal').hidden&&!story)checkUpdate(false)},2500)},400);
setInterval(updBadges,8000);
window.__ae={show,get save(){return save},get heroes(){return heroes},get foes(){return foes},heroAct,get phase(){return phase},get cut(){return cut},HEROES,startStage,openDetail,summon,startBattle,customStage,runGlim,runWB,runArena,openArena,runTower,openEvo,openFusion,openBuilding,openMissions,openAch,openDex,openFDex,openShop,openSaveCode,showLogin,runEvent,openHeroStory,runEss,runGold,runDg2};
