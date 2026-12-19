/* Äther-Endgame: Anzeige und Bedienung (Block 5, §124; Riss-Boss §127). Regeln in endgamerules.js (EGX), Ultra-Bosse und Auren in aeultraview.js (AEUV).
   Einstieg: Knopf in der Kopfzeile der Turm-Ansicht (erst im Äther) → EGV.hub(). Kämpfe über customStage/startBattle mit den Hooks aus game.js
   (sd.hpc/gc/ugc, sd.bossF/bossPh, sd.bon; Trupp B über asTeam und sd.squad). Kein neues Spielstand-Feld: Tageszähler (useDay), Wochenzähler der Missionen (misState().wc, '#'-Schlüssel).
   Ein laufender Riss-Lauf oder Boss-Rush liegt nur hier im Speicher (RUN/RUSH) und lässt sich in derselben Sitzung fortsetzen.
   Fenster nutzen die vorhandenen Klassen des Ladens (.ilist.shx, shop.css), kein eigenes Stylesheet; gebaut wird nur beim Öffnen und nach einer Aktion. */
const EGV=(()=>{
  const E=s=>typeof esc==='function'?esc(s):String(s),C=EGX.CFG,W=EGX.WK,D=EGX.DK;
  const best=()=>save.twr&&save.twr.best||0;
  const wk=()=>EGX.week(misState().wc);
  const used=k=>dayCount(k);
  const left=k=>EGX.left(k,used(k));
  const ic=n=>`<span class="shxi" aria-hidden="true">${n}</span>`;
  const row=(a,k,dis,c,i,ti,sub,why,out)=>`<button class="irow${out?' out':''}" type="button" data-a="${a}" data-k="${k}"${dis?' disabled':''} style="--rc:${c}">${ic(i)}<span class="shxt"><b style="color:${c}">${E(ti)}</b><small>${sub}</small>${why?`<em class="shxw">${E(why)}</em>`:''}</span></button>`;
  const acts=(back)=>`<div class="acts stick">${back?`<button class="btn alt" data-a="hb" type="button">‹ Endgame</button>`:''}<button class="btn alt" data-a="x" type="button" data-focus>Schließen</button></div>`;
  /* Tipp-Sperre: Knöpfe eines neuen Fensters zählen erst nach kurzer Zeit (unter dem Finger liegt oft schon die nächste Taste) */
  let t0=0;const LOCK=400,fresh=()=>{t0=Date.now()},late=()=>Date.now()-t0>=LOCK;
  const F0=()=>EGX.baseF(best()),lv=()=>EGX.lvOf(best());
  /* gemeinsamer Kampfaufbau: Gegnerstufe = Belohnungsstufe der Rekord-Etage, Kreis X für Äther-Bosse, Druck als Kopie des Turmdrucks */
  function stage(title,waves,P,extra){const L=lv(),fl=typeof TOWER!=='undefined'?TOWER.floor(F0()):{el:'aether'};
    const sd=customStage({L,lv:L,el:fl.el,kind:'endgame',title,boss:true,back:'vTower',music:'boss',n:waves.length,waves,extra:Object.assign({twF:EGX.rankF()},extra||{})});
    sd.ae=1;sd.bannerT=title;sd.prs=P;sd.again=null;return sd}
  /* Trupp B: makeHeroes und buildParty lesen die Aufstellung aus dem Team. Für genau den einen synchronen Aufruf von startBattle (speichert nicht)
     steht dort Trupp B, danach sofort wieder das eigene Team; gespeichert wird so nie ein fremdes Team. EP gehen über sd.squad an Trupp B (xpTeam). */
  const asTeam=(ids,f)=>{const S=save,T0=S.team;S.team=ids.slice(0,5);try{f()}finally{S.team=T0}};
  const pressOf=(h,a,p)=>EGX.press(typeof TOWER!=='undefined'?TOWER.press(F0()):null,h,a,p);
  const bossWave=(b,ultra)=>[{t:b.k,el:b.el,boss:1,ae:b.k,aeu:ultra?1:0}];
  const ers=ids=>ids.map(id=>HEROES[id]?effR(HEROES[id]):0);
  const addR=(R,r)=>{R.star=(R.star||0)+(r.star||0);R.gems=(R.gems||0)+(r.gems||0);if(r.akern)R.akern=(R.akern||0)+r.akern};
  const done=(title,lines,r)=>{if(typeof jingle==='function')jingle('defeat');const Rw={gems:0,gold:0,star:0,book:0,ess:{},items:[],lines:lines||[]};if(r)addR(Rw,r);grant(Rw);store();if(typeof updGems==='function')updGems();
    modal(`<h2>${E(title)}</h2>${rewardHTML(Rw)}<div class="acts"><button class="btn" data-a="hb" type="button" data-focus>‹ Endgame</button><button class="btn alt" data-a="bk" type="button">Zurück</button></div>`,{hb,bk:()=>{closeModal();show('vTower')}})};
  /* ---- Hub ---- */
  let RUN=null,RUSH=null;
  function hub(){const w=wk(),ok=EGX.open(best()),why=ok?'':'Erst den Äther (Etage 6000) erreichen';fresh();if(typeof musicOver==='function')musicOver('endgame');
    const L=(k)=>`heute ${left(k)}/${C.day[k]}`;
    modal(`<h2>Äther-Endgame</h2><p class="sub">Kreis X, Gegnerstufe <b class="nw">Lv ${fmt(lv())}</b> nach deinem Turm-Rekord. Fortschritt je Woche.</p>
      <div class="ilist shx">${row('u','ultra',!ok,'#c9a6ff','✦','Ultra-Bosse','Die sechs Äther-Bosse in Ultra-Fassung','',false)}
        ${row('t','trial',!ok,'#7cf3ff','⚖','Riss-Prüfungen',`Stufen I–V · diese Woche ${w.t}/5 · ${L(D.t)}`,why,w.t>=5)}
        ${row('s','squad',!ok,'#ffd36a','⚔','Doppeltrupp',`Zwei Trupps gegen einen Ultra-Boss · Woche ${w.sW?'besiegt':'best '+w.sB+' %'} · ${L(D.s)}`,why,w.sW)}
        ${row('r','run',!ok,'#1fd8cc','🌀','Riss-Lauf',RUN&&RUN.alive?`Lauf offen: Raum ${RUN.room}/${C.run.rooms} · fortsetzen`:`8 Räume mit Segen · Woche best ${w.rB}/${C.run.rooms} · ${L(D.r)}`,why,w.rW)}
        ${row('b','rush',!ok,'#ff8a6a','☠','Boss-Rush',RUSH&&RUSH.alive?`Rush offen: Boss ${RUSH.i+1}/6 · fortsetzen`:`Sechs Äther-Bosse am Stück · Woche best ${w.bB}/6 · ${L(D.b)}`,why,w.bW)}
        ${row('k','riss',!ok,'#ff5a7a','⬢','Riss-Boss',`${C.riss.ks.map(k=>E(rissName(k))).join(' oder ')} · Woche ${C.riss.ks.map(k=>rissWeek(w,k)).join(' / ')} · ${L(D.k)}`,why,C.riss.ks.every(k=>w[EGX.riss(k).wW]))}
        ${row('a','auren',false,'#e6dcff','✧','Äther-Auren','Kosmetisch, aus den Ultra-Siegen','',false)}</div>${acts(false)}`,
      {u:g(()=>AEUV.open('hub')),t:g(trials),s:g(squad),r:g(()=>RUN&&RUN.alive?runResume():runStart()),b:g(()=>RUSH&&RUSH.alive?rushStage(RUSH.i):rushStart()),k:g(rissPick),a:g(()=>AEUV.auras('hub'))})}
  const g=f=>b=>{if(late())f(b)};
  const hb=()=>hub();
  /* ---- Riss-Prüfungen ---- */
  function trials(){const w=wk(),T=ers(save.team),lf=left(D.t);fresh();
    modal(`<h2>Riss-Prüfungen</h2><p class="sub">Je Stufe ein Äther-Boss der Woche mit einer Kampfregel. Zutritt: jeder Held im Team mit Klassen-Ultra-Stufe I–V (${EGX.trialReq(1)}/${EGX.trialReq(2)}/${EGX.trialReq(3)}/${EGX.trialReq(4)}/${EGX.trialReq(5)}★). Heute ${lf}/${C.day[D.t]}.</p>
      <div class="ilist shx">${[1,2,3,4,5].map(s=>{const t=EGX.trial(s,weekNo()),dn=w.t>=s,op=EGX.trialOpen(w.t,s),tm=EGX.trialTeamOk(T,s);
        const why=dn?'diese Woche bestanden':!op?'Erst Stufe '+EGX.trial(s-1,0).n+' bestehen':!tm?'Alle Helden ab '+t.req+'★':lf<=0?'Heute keine Versuche mehr':'';
        return row('p',s,!!why,t.boss.pal.c,'⚖','Stufe '+t.n+' · '+t.boss.n,E(t.rule.n)+` · ✦ ${C.trial.star*s}${s===5?' · ◆ Kern':''}`,why,dn)}).join('')}</div>${acts(true)}`,
      {p:g(b=>runTrial(+b.dataset.k)),hb})}
  function runTrial(s){const w=wk(),T=EGX.trial(s,weekNo());if(!EGX.trialOpen(w.t,s)||w.t>=s||!EGX.trialTeamOk(ers(save.team),s)||left(D.t)<=0)return;
    closeModal();useDay(D.t);store();
    const sd=stage('Riss-Prüfung '+T.n,[bossWave(T.boss,false)],pressOf(T.hp,T.atk,T.pen));sd.rule=T.rule;
    sd.win=R=>{const m=misState(),first=EGX.week(m.wc).t<s;if(first){m.wc[W.t]=s;addR(R,EGX.trialReward(s,true));R.lines.push(`<b style="color:#7cf3ff">Riss-Prüfung ${T.n} bestanden</b>`)}R.next=()=>{show('vTower');trials()}};
    startBattle(sd)}
  /* ---- Doppeltrupp ---- */
  function squadList(){const A=save.team,L=Array.isArray(save.loads)?save.loads:[];
    return L.map((e,i)=>e&&Array.isArray(e.team)?{i,n:typeof LOAD!=='undefined'?LOAD.label(e,i):'Loadout '+(i+1),ids:EGX.squadB(A,e.team,id=>!!save.owned[id]&&!!HEROES[id])}:null).filter(x=>x&&x.ids.length>=C.squad.min)}
  function squad(){const w=wk(),b=EGX.squadBoss(weekNo()),L=squadList(),lf=left(D.s);fresh();
    modal(`<h2>Doppeltrupp</h2><p class="sub">Ultra-${E(b.n)} mit Leben ×${String(C.squad.hp).replace('.',',')}. Trupp A ist dein Team; fällt es, übernimmt Trupp B (ein Loadout ohne gemeinsame Helden) mit dem verbleibenden Boss-Leben. Heute ${lf}/${C.day[D.s]} · Woche ${w.sW?'besiegt':'best '+w.sB+' %'}.</p>
      <div class="ilist shx">${L.length?L.map(x=>row('q',x.i,lf<=0,'#ffd36a','⚔','Trupp B: '+x.n,x.ids.map(id=>E(HEROES[id].name)).join(', '),lf<=0?'Heute kein Versuch mehr':'',false)).join(''):'<p class="sub">Kein Loadout mit eigenen Helden. Lege im Team-Menü unter „Loadouts“ einen zweiten Trupp an.</p>'}</div>${acts(true)}`,
      {q:g(b=>runSquad(+b.dataset.k)),hb})}
  function runSquad(i){const x=squadList().find(y=>y.i===i),b=EGX.squadBoss(weekNo());if(!x||left(D.s)<=0)return;closeModal();useDay(D.s);store();
    const P=pressOf(1,1,0),mk=(tm,bf,ph)=>{const sd=stage('Doppeltrupp · Trupp '+tm,[bossWave(b,true)],P,{hpm:C.squad.hp});if(tm==='B'){sd.squad=x.ids;sd.bossF=bf;sd.bossPh=ph}sd.retreat=1;return sd};
    const win=R=>{const m=misState();m.wc[W.sW]=1;m.wc[W.sB]=100;addR(R,EGX.squadReward(true,1));R.lines.push(`<b style="color:#ffd36a">Ultra-${E(b.n)} vom Doppeltrupp bezwungen</b>`)};
    const A=mk('A');A.win=win;
    A.endModal=how=>{phase='end';const o=EGX.bossOut(foes);
      modal(`<h2>Trupp B übernimmt</h2><p class="sub">Trupp A ${how==='flee'?'zieht sich zurück':'ist gefallen'}. Ultra-${E(b.n)} hat noch <b>${Math.ceil(o.f*100)} %</b> Leben.</p><div class="acts"><button class="btn" data-a="go" type="button">Trupp B</button><button class="btn alt" data-a="end" type="button" data-focus>Aufgeben</button></div>`,
        {go:()=>{closeModal();const B=mk('B',o.f,o.ph);B.win=win;B.endModal=()=>{phase='end';squadEnd(EGX.bossOut(foes).f,b)};asTeam(x.ids,()=>startBattle(B))},end:()=>squadEnd(o.f,b)})};
    startBattle(A)}
  function squadEnd(rest,b){const fr=Math.max(0,Math.min(1,1-rest)),m=misState(),pc=Math.floor(fr*100);m.wc[W.sB]=Math.max(EGX.week(m.wc).sB,pc);
    done('Doppeltrupp beendet',[`Ultra-${E(b.n)}: ${pc} % Schaden`],EGX.squadReward(false,fr))}
  /* ---- Riss-Lauf ---- */
  function runStart(){if(left(D.r)<=0||!EGX.open(best()))return;useDay(D.r);store();
    RUN={w:weekNo(),n:used(D.r),room:1,bon:EGX.boonFresh(),car:null,alive:true,pend:0};runRoom()}
  function runResume(){if(!RUN||!RUN.alive)return;if(RUN.pend)boonPick();else runRoom()}
  function runRoom(){const r=RUN.room,R0=EGX.room(r),fl=typeof TOWER!=='undefined'?TOWER.floor(F0()):{pool:['golem'],el:'aether'},pool=fl.pool&&fl.pool.length?fl.pool:['golem'];closeModal();
    const waves=R0.boss?[bossWave(EGX.bossOfWeek(RUN.w,5),false)]:[0,1].map(v=>[0,1,2].map(j=>({t:pool[(r*3+v*5+j)%pool.length],el:fl.el,elite:R0.elite&&j===0?1:0})));
    const sd=stage('Riss-Lauf · Raum '+r+'/'+C.run.rooms,waves,pressOf(R0.hp,R0.atk,0));sd.boss=R0.boss;sd.bon=RUN.bon;
    if(RUN.car){sd.hpc=RUN.car.hp;sd.gc=RUN.car.g;sd.ugc=RUN.car.ug}
    sd.retreat=1;sd.endModal=how=>{phase='end';runEnd(false)};
    sd.win=R=>{RUN.car=EGX.carryOf(heroes);const m=misState();m.wc[W.rB]=Math.max(EGX.week(m.wc).rB,r);addR(R,{star:C.run.star,gems:C.run.gems});
      if(r>=C.run.rooms){RUN.alive=false;const first=!EGX.week(m.wc).rW;m.wc[W.rW]=1;addR(R,{gems:C.run.bossGems});R.lines.push(`<b style="color:#1fd8cc">Riss-Lauf geschafft${first?' · erster der Woche':''}</b>`);R.next=()=>{show('vTower');hub()}}
      else{RUN.room=r+1;RUN.pend=1;R.lines.push(`Raum ${r}/${C.run.rooms} geschafft`);R.next=boonPick}};
    startBattle(sd)}
  function boonPick(){if(!RUN||!RUN.alive)return;const B=EGX.boonsFor(RUN.w,RUN.n,RUN.room);fresh();
    modal(`<h2>Segen wählen</h2><p class="sub">Vor Raum ${RUN.room}/${C.run.rooms}. Leben und Leiste bleiben, Gefallene bleiben gefallen.</p>
      <div class="ilist shx">${B.map(b=>row('o',b.k,false,'#1fd8cc','✦',b.n,E(b.txt),'',false)).join('')}</div><div class="acts stick"><button class="btn alt" data-a="hb" type="button">‹ Endgame</button></div>`,
      {o:g(b=>{EGX.boonAdd(RUN.bon,b.dataset.k,RUN.car);RUN.pend=0;if(!EGX.anyAlive(RUN.car)){RUN.alive=false;return runEnd(false)}runRoom()}),hb})}
  function runEnd(won){const r=RUN?RUN.room:0,n=won?r:Math.max(0,r-1);RUN&&(RUN.alive=false);done('Riss-Lauf beendet',[`${n}/${C.run.rooms} Räume`],null)}
  /* ---- Boss-Rush ---- */
  function rushStart(){if(left(D.b)<=0||!EGX.open(best()))return;useDay(D.b);store();RUSH={i:0,car:null,alive:true};rushStage(0)}
  function rushStage(i){const X=EGX.rush(i);if(!X.boss)return;closeModal();
    const sd=stage('Boss-Rush · '+(i+1)+'/6 · '+X.boss.n,[bossWave(X.boss,false)],pressOf(X.hp,X.atk,0));if(RUSH.car){sd.hpc=RUSH.car.hp;sd.gc=RUSH.car.g;sd.ugc=RUSH.car.ug}
    sd.retreat=1;sd.endModal=how=>{phase='end';rushEnd(i)};
    sd.win=R=>{RUSH.car=EGX.healCarry(EGX.carryOf(heroes),C.rush.heal);RUSH.i=i+1;const m=misState();m.wc[W.bB]=Math.max(EGX.week(m.wc).bB,i+1);addR(R,{star:C.rush.star});
      if(X.last){RUSH.alive=false;const first=!EGX.week(m.wc).bW;m.wc[W.bW]=1;addR(R,EGX.rushReward(0,first));addR(R,{gems:C.rush.gems});R.lines.push(`<b style="color:#ff8a6a">Boss-Rush 6/6${first?' · erster der Woche':''}</b>`);R.next=()=>{show('vTower');hub()}}
      else{R.lines.push(`Boss ${i+1}/6 · Team +${Math.round(C.rush.heal*100)} % Leben`);R.next=()=>rushStage(i+1)}};
    startBattle(sd)}
  function rushEnd(i){RUSH&&(RUSH.alive=false);done('Boss-Rush beendet',[`${i}/6 Bosse`],null)}
  /* ---- Riss-Boss (§127): Einzelbild-Sprite-Boss allein, Kreis X, Druck aus EGX.riss; Wertung wie der Doppeltrupp (Anteil Schaden) ---- */
  /* Zwei Riss-Bosse zur Wahl (EGX.CFG.riss.ks): ein gemeinsamer Tagesversuch (D.k), Wochenstand je Boss (EGX.riss(k).wB/wW) */
  const rissName=k=>{k=EGX.rissK(k);return typeof SBOSS!=='undefined'&&SBOSS.has(k)?SBOSS.DEF[k].n:'Riss-Boss'};
  const rissWeek=(w,k)=>{const X=EGX.riss(k);return w[X.wW]?'besiegt':'best '+w[X.wB]+' %'};
  function rissPick(){const w=wk(),lf=left(D.k);fresh();
    modal(`<h2>Riss-Boss</h2><p class="sub">Ein Riss-Boss allein, Kreis X mit Äther-Druck. Ein Versuch am Tag für beide zusammen, die Wertung zählt je Boss und Woche. Heute ${lf}/${C.day[D.k]}.</p>
      <div class="ilist shx">${C.riss.ks.map(k=>{const d=SBOSS.DEF[k],X=EGX.riss(k),dn=!!w[X.wW];
        return row('q',k,lf<=0,'#ff5a7a','⬢',rissName(k),`${E(ELEM[d.el]?ELEM[d.el].n:d.el)} · Woche ${rissWeek(w,k)}${dn?'':` · ✦ ${C.riss.star} · ◆ ${C.riss.gems}`}`,lf<=0?'Heute kein Versuch mehr':'',dn)}).join('')}</div>${acts(true)}`,
      {q:g(b=>runRiss(b.dataset.k)),hb})}
  function runRiss(k){const X=EGX.riss(k),nm=rissName(X.k);if(left(D.k)<=0||!EGX.open(best())||typeof SBOSS==='undefined'||!SBOSS.has(X.k))return;closeModal();useDay(D.k);store();
    const sd=stage('Riss-Boss · '+nm,[[{t:X.k,el:SBOSS.DEF[X.k].el,boss:1,named:1,nm}]],pressOf(X.hp,X.atk,X.pen));sd.retreat=1;sd.music='aetherboss';   /* Bosswelle mit dem Äther-Boss-Stück (AUD.sceneOf) */
    sd.endModal=how=>{phase='end';rissEnd(EGX.bossOut(foes).f,X)};
    sd.win=R=>{const m=misState(),first=!EGX.week(m.wc)[X.wW];m.wc[W[X.wW]]=1;m.wc[W[X.wB]]=100;addR(R,EGX.rissReward(true,1,first));
      R.lines.push(`<b style="color:#ff5a7a">${E(nm)} bezwungen${first?' · erster der Woche':''}</b>`);R.next=()=>{show('vTower');hub()}};
    startBattle(sd)}
  function rissEnd(rest,X){const fr=Math.max(0,Math.min(1,1-rest)),m=misState(),pc=Math.floor(fr*100);m.wc[W[X.wB]]=Math.max(EGX.week(m.wc)[X.wB],pc);
    done('Riss-Boss beendet',[`${E(rissName(X.k))}: ${pc} % Schaden`],EGX.rissReward(false,fr,false))}
  return Object.freeze({hub,trials,runTrial,squad,squadList,runSquad,runStart,runResume,boonPick,rushStart,rushStage,rissPick,runRiss,state:()=>({RUN,RUSH}),LOCK})})();
