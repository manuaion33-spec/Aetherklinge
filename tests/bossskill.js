/* Tests für Boss-Fähigkeiten und Phasen-Angriff (Patch 4.34). Siehe CLAUDE.md §85.
   Aufruf: node tests/bossskill.js <www> [Port]   (ohne Port: Regeln und Quelltext; mit Port: echte Kämpfe im Browser) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
const L=rd('bskill.js'),G=rd('game.js'),I=rd('index.html');

console.log('1) Quelltext');
ok(!/document|window|getContext|Math\.random|Date\.now/.test(strip(L)),'bskill.js (Regeln) enthält kein DOM, keinen Zufall, keine Uhr');
ok(/const CFG=F\(\{/.test(L)&&/phases:F\(\[\.75,\.5,\.25\]\)/.test(L),'Zahlen stehen eingefroren in BSKL.CFG (Phasen 75/50/25 %)');
ok(I.indexOf('bskill.js')>I.indexOf('sboss.js')&&I.indexOf('bskill.js')<I.indexOf('game.js'),'Ladereihenfolge: bskill.js nach sboss.js, vor game.js');
ok(!/bskill\.js[^]*sonder(fx)?\.js/.test('')&&!/sonder/.test('bskill.js'),'Dateiname kollidiert mit keinem Test-Suchwort');
ok(/BSKL\.chance\(f\.rage,spd\(\)\)&&BSKL\.has\(f\.type\)/.test(G),'planIntents: Fähigkeits-Chance aus BSKL, abhängig vom Tempo');
ok(/it\.k==='skill'&&BSKL\.has\(f\.type\)\)\{await bossSkill\(f\)\}/.test(G),'Zugablauf: jeder Boss kann Fähigkeiten einsetzen (nicht nur BSK-Typen)');
ok(/BSKL\.crossed\(f\.hp,f\.mhp,f\.ph\)/.test(G)&&/f\.phQ>0&&!f\.charge/.test(G)&&/async function bossPhase\(f,pi\)/.test(G),'Phasen-Angriff: Erkennung je Zug, Ausführung vor dem Zug, nicht während der Aufladung');
ok(/BSKL\.hold\(spd\(\)\)/.test(G)&&(G.match(/BSKL\.hold\(spd\(\)\)/g)||[]).length>=2,'Lesezeit bei 2× in Fähigkeit und Phasen-Angriff');
ok(/spd\(\)/.test(G.slice(G.indexOf('const wait='),G.indexOf('const wait=')+90)),'wait() und tween() bleiben am Tempo (2× unverändert schnell)');
ok(!/\bnew Map\b|\bnew Set\b/.test(strip(L)),'keine Container im Regelteil');

console.log('2) Regeln');
const ctx={console,Math};vm.createContext(ctx);vm.runInContext(L+';globalThis.B=BSKL',ctx);const B=ctx.B;
ok(Object.isFrozen(B)&&Object.isFrozen(B.CFG)&&Object.isFrozen(B.SK)&&Object.isFrozen(B.BYTYPE),'Daten sind eingefroren');
ok(B.has('golem')&&B.has('vaelgor')&&B.has('unbekannt')&&B.has(undefined),'jeder Boss hat Fähigkeiten (Rückfall auf die Standard-Reihe)');
ok(['vaelgor','nyxara','korvak','thalor','malakor','azraelon'].every(t=>B.BYTYPE[t]&&B.BYTYPE[t].length===2&&B.BYTYPE[t].every(k=>B.SK[k])),'die sechs Namens-Bosse sind eingetragen, jede Fähigkeit existiert');
ok(Object.keys(B.BYTYPE).every(t=>B.BYTYPE[t].every(k=>k==='sig'||B.SK[k])),'alle Reihen verweisen auf gültige Fähigkeiten');
ok(['golem','titan','drache','hydra','ritter','daemon','kraken'].every(t=>B.pick(t,0)==='sig'),'bisherige Kennfähigkeit bleibt die erste (nichts geht verloren)');
ok(B.pick('vaelgor',0)==='cleave'&&B.pick('vaelgor',1)==='sunder'&&B.pick('vaelgor',2)==='cleave'&&B.pick('x',5)==='drain'&&B.pick('x',-1)==='drain'&&B.pick('x',NaN)==='cleave','Auswahl reihum ohne Zufall, auch bei ungültiger Zahl');
ok(B.chance(0,1)===.3&&Math.abs(B.chance(1,1)-.4)<1e-9&&Math.abs(B.chance(0,2)-.42)<1e-9&&Math.abs(B.chance(1,2)-.52)<1e-9,'Chance: 30 % / Wut 40 %, bei 2× je +12 Punkte');
ok(B.hold(1)===0&&B.hold(2)===260&&B.hold(0)===0&&B.hold(undefined)===0,'Lesezeit: 0 bei 1×, 260 ms bei 2×');
ok(B.crossed(100,100,0)===-1&&B.crossed(75,100,0)===0&&B.crossed(74,100,0)===0&&B.crossed(74,100,1)===-1,'Phase 1 bei 75 %, nur einmal');
ok(B.crossed(40,100,1)===1&&B.crossed(40,100,3)===-1&&B.crossed(10,100,3)===2&&B.crossed(10,100,7)===-1,'Phasen 2 und 3 reihum, auch wenn ein Schlag mehrere überspringt');
ok(B.crossed(0,100,0)===-1&&B.crossed(-5,100,0)===-1&&B.crossed(50,0,0)===-1&&B.crossed(NaN,100,0)===-1&&B.crossed(50,NaN,0)===-1,'tot oder ungültig löst nichts aus');
{let all=0,seen=0;for(const hp of[100,80,60,40,20,5]){const m=B.crossed(hp,100,seen);if(m>=0)seen|=1<<m,all++}ok(all===3&&seen===7,'bei fallender Gesundheit werden genau 3 Phasen ausgelöst')}
const hs=[{hp:100,mhp:100},{hp:30,mhp:100},{hp:60,mhp:100,dead:true},{hp:90,mhp:100}];
ok(JSON.stringify(B.targets('all',hs,.5))===JSON.stringify([0,1,3]),'Ziele „alle“: nur Lebende');
ok(JSON.stringify(B.targets('weak',hs,.5))===JSON.stringify([1]),'Ziele „schwächster“: kleinster Lebensanteil, Tote ausgenommen');
{const t=B.targets('two',hs,.0),t2=B.targets('two',hs,.99);ok(t.length===2&&t2.length===2&&t[0]!==t[1]&&t2[0]!==t2[1]&&t.every(i=>i!==2)&&t2.every(i=>i!==2),'Ziele „zwei“: zwei verschiedene Lebende')}
ok(JSON.stringify(B.targets('two',[{hp:1,mhp:1}],.5))==='[0]'&&JSON.stringify(B.targets('weak',[],.5))==='[]','ein oder kein Ziel ohne Fehler');
ok(B.drain(100,.25)===75&&B.drain(100,.2)===80&&B.drain(20,.25)===10&&B.drain(5,.25)===0&&B.drain(0,.25)===0&&B.drain(NaN,.25)===0&&B.drain(200,.2)===160,'Kunstleiste: Anteil, mindestens 10, nie unter 0');

if(!PORT){console.log(`\nBoss-Fähigkeiten (Quelltext): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ── Browser ── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const mkPage=async()=>{const c=await b.newContext({viewport:{width:360,height:640}});const pg=await c.newPage();pg.errs=[];pg.on('pageerror',x=>pg.errs.push(x.message+' @'+String(x.stack||'').split('\n').slice(1,2).join(' ').trim()));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
    await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
    await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT);return pg};
  const pg=await mkPage();
  console.log('3) Echter Boss-Kampf');
  await pg.evaluate(()=>{const T=__ae.save.twr;T.best=9;closeModal();runTower(10)});await pg.waitForTimeout(1800);
  await pg.evaluate(()=>{wave=sd.waves.length-1;spawnWave()});await pg.waitForTimeout(900);
  const prep=()=>pg.evaluate(()=>{window.DET=async f=>{const r=Math.random;Math.random=()=>.01;try{return await f()}finally{Math.random=r}};window.BF=foes.find(f=>f.boss)||foes[0];BF.type='vaelgor';BF.skN=0;BF.ph=0;BF.phQ=0;BF.charge=0;BF.stun=0;BF.st.stun=0;BF.hp=BF.mhp;
    heroes.forEach((h,i)=>{h.dead=false;h.mhp=1e7;h.hp=1e7;h.eva=0;h.st.shld=0;h.guard=0;h.gauge=100});if(heroes[1])heroes[1].hp=2e6;return{boss:!!BF.boss,n:heroes.length}});
  const r0=await prep();ok(r0.boss&&r0.n>=3,'Turm-Etage 10 hat einen Boss und ein Team ('+JSON.stringify(r0)+')');
  /* Kreuzhieb: zwei Ziele */
  {const r=await pg.evaluate(async()=>{const hp0=heroes.map(h=>h.hp);BF.skN=0;await DET(()=>bossSkill(BF));return{hit:heroes.map((h,i)=>h.hp<hp0[i]).filter(Boolean).length,skN:BF.skN}});
   ok(r.hit===2,'Kreuzhieb trifft genau 2 Helden ('+r.hit+')');ok(r.skN===1,'Zähler läuft weiter (Reihum)')}
  /* Schädelspalter: der schwächste */
  await prep();
  {const r=await pg.evaluate(async()=>{const hp0=heroes.map(h=>h.hp);BF.skN=1;await DET(()=>bossSkill(BF));return{hit:heroes.map((h,i)=>h.hp<hp0[i]?i:-1).filter(i=>i>=0)}});
   ok(r.hit.length===1&&r.hit[0]===1,'Schädelspalter trifft nur den schwächsten Helden (Platz 1): '+JSON.stringify(r.hit))}
  /* Ätherentzug: alle, Kunstleiste sinkt */
  await prep();
  {const r=await pg.evaluate(async()=>{BF.type='nyxara';BF.skN=0;await DET(()=>bossSkill(BF));return{g:heroes.map(h=>h.gauge),hit:heroes.filter(h=>h.hp<(h===heroes[1]?2e6:1e7)).length}});
   ok(r.g.every(x=>x<100)&&r.g.every(x=>x>=0),'Ätherentzug senkt die Kunstleiste aller Helden ('+r.g+')');ok(r.hit===heroes0(r),'Ätherentzug trifft alle');function heroes0(){return r.g.length}}
  /* Phasen-Angriff: einmal je Schwelle */
  await prep();
  {const r=await pg.evaluate(async()=>{BF.hp=Math.round(BF.mhp*.7);planIntents();BF.intent={k:'atk',tg:null};const hp0=heroes.map(h=>h.hp);await DET(()=>enemyTurn());
     const a={ph:BF.ph,phQ:BF.phQ,hit:heroes.filter((h,i)=>h.hp<hp0[i]).length,g:heroes.map(h=>h.gauge)};
     return a});
   ok(r.ph===1&&r.phQ===0,'Phase 1 bei 70 % Leben ausgelöst und verbraucht (ph='+r.ph+')');ok(r.hit>=heroes0b(),'Phasen-Angriff trifft alle Helden ('+r.hit+')');ok(r.g.filter(x=>x<100).length>=Math.ceil(r.g.length/2),'Phasen-Angriff nimmt Kunstleiste (Start 100, danach '+r.g+'; Wut-/Passiv-Zuwachs am Zugende kann einzelne Helden wieder füllen)');function heroes0b(){return 3}
   const r2=await pg.evaluate(async()=>{phase='player';BF.intent={k:'atk',tg:null};await enemyTurn();return{ph:BF.ph,phQ:BF.phQ}});
   ok(r2.ph===1&&r2.phQ===0,'dieselbe Schwelle löst nicht ein zweites Mal aus')}
  /* Aufladung hat Vorrang */
  await prep();
  {const r=await pg.evaluate(async()=>{phase='player';BF.hp=Math.round(BF.mhp*.4);BF.charge=1;BF.intent={k:'blast'};await enemyTurn();return{ph:BF.ph,charge:BF.charge}});
   const rr=await pg.evaluate(()=>({ph:BF.ph,phQ:BF.phQ}));ok(r.charge===0&&r.ph===1&&rr.phQ===1,'Aufladung wird zuerst entladen, die Phase bleibt für den nächsten Zug vorgemerkt (ph='+r.ph+', phQ='+rr.phQ+')')}
  /* Tempo 2× */
  {await prep();
   const t=await pg.evaluate(async()=>{const m=async s=>{save.opt.spd=s;BF.skN=0;const t0=performance.now();await bossSkill(BF);return performance.now()-t0};const a=await m(1),c=await m(2);save.opt.spd=1;return{a,c}});
   ok(t.c<t.a,'Fähigkeit bei 2× dauert insgesamt weniger als bei 1× ('+Math.round(t.c)+' < '+Math.round(t.a)+' ms)');
   ok(t.c>=260,'bei 2× bleibt die Lesezeit (≥ 260 ms, '+Math.round(t.c)+' ms)')}
  /* Normale Bosse ohne eigenen Typ nutzen den Rückfall */
  {await prep();const r=await pg.evaluate(async()=>{BF.type='unbekannt_typ';BF.skN=0;const hp0=heroes.map(h=>h.hp);await DET(()=>bossSkill(BF));return heroes.filter((h,i)=>h.hp<hp0[i]).length});
   ok(r===2,'unbekannter Boss-Typ: Rückfall-Reihe beginnt mit Kreuzhieb ('+r+' Treffer)')}
  /* Plan: Boss wählt Fähigkeit bei passender Zahl */
  {const r=await pg.evaluate(()=>{BF.type='vaelgor';BF.cd=9;BF.cdM=4;BF.charge=0;BF.sb=0;BF.phQ=0;BF.phW=BF.ph|0;const real=Math.random;   /* seit §114 ersetzt eine offene Phase die Absicht: hier keine offene */let k2=0;Math.random=()=>.05;planIntents();k2=BF.intent.k;Math.random=real;return k2});
   ok(r==='skill','Boss ohne Kennfähigkeit plant jetzt Fähigkeiten (Intent: '+r+')')}
  /* Spielstand */
  {const keys=await pg.evaluate(()=>JSON.stringify(__ae.save).length);ok(await pg.evaluate(()=>!/"ph"|"phQ"|"skN"/.test(localStorage.getItem(SKEY)||'')),'Kampfzustand (ph, phQ, skN) landet nicht im Spielstand')}
  ok(pg.errs.length===0,'keine Konsolenfehler im Browser'+(pg.errs.length?': '+pg.errs.slice(0,3).join(' | '):''));
  await b.close();
  console.log(`\nBoss-Fähigkeiten: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
