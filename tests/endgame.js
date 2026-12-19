/* Tests für Endgame-Content XXL, Block 5 (§124): Riss-Prüfungen, Doppeltrupp, Riss-Lauf, Boss-Rush; Riss-Boss mit Koloss und Lich zur Wahl (§127).
   Regeln www/endgamerules.js (EGX), Anzeige und Bedienung www/endgameview.js (EGV), Kampf-Hooks in www/game.js, Einstieg in der Kopfzeile der Turm-Ansicht.
   Aufruf: node tests/endgame.js <www-Ordner> [Port]  – ohne Port Regeln, Zähler, Quelltext und Leitplanken; mit Port echte Kämpfe und Layout. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3],root=path.resolve(dir,'..');
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"\\])\/\/[^\n]*/g,'$1');
const BASE='733a737';   /* letzter Stand vor Block 5 (Äther-Gebiet, §123) */
const X=loadGame(dir,['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','sboss.js','relics.js','gear.js','tower.js','aether.js','aeultra.js','ultrarole.js','endgamerules.js'],['TOWER','AETH','AEU','ULTR','EGX','HEROES','SBOSS']);
const {TOWER,AETH,AEU,ULTR,EGX,HEROES,SBOSS}=X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};

console.log('1) Grundlagen');
ok(EGX.check().length===0,'Selbstprüfung EGX.check() leer'+(EGX.check().length?': '+EGX.check().join(' | '):''));
ok(Object.isFrozen(EGX)&&Object.isFrozen(EGX.CFG)&&Object.isFrozen(EGX.CFG.trial.st)&&Object.isFrozen(EGX.BOONS),'Regeln eingefroren');
ok(!EGX.open(5999)&&EGX.open(AETH.CFG.from)&&EGX.open(9000)&&!EGX.open('x'),'Zutritt erst im Äther (Turm-Rekord ≥ '+AETH.CFG.from+')');
ok(EGX.lvOf(0)===TOWER.level(6000)&&EGX.lvOf(7000)===TOWER.level(7000)&&EGX.lvOf(6500)===AEU.lvOf(6500),'Gegnerstufe = Turm-Rekord, mindestens Etage 6000, wie die Ultra-Bosse (Lv '+EGX.lvOf(6000)+')');
ok(EGX.rankF()===AEU.rankF()&&AETH.rank(EGX.rankF())===AETH.CFG.rankMax,'Äther-Bosse auf Kreis X');
{const seen={};for(let w=0;w<6;w++)seen[EGX.bossOfWeek(w,0).k]=1;ok(Object.keys(seen).length===6&&EGX.bossOfWeek(-1,0)&&EGX.bossOfWeek(6,0)===EGX.bossOfWeek(0,0),'Boss der Woche: alle sechs reihum, auch negative Wochen')}
{const P=TOWER.press(6000),Q=EGX.press(P,1.5,1.2,.5);ok(Q!==P&&Q.hp===P.hp*1.5&&Math.abs(Q.atk-P.atk*1.2)<1e-9&&Q.pen<=EGX.CFG.trial.penMax&&JSON.stringify(TOWER.press(6000))===JSON.stringify(P),'Druck: Kopie des Turmdrucks, Durchschlag gedeckelt, Turmdruck unverändert');
  ok(EGX.press(null,2,2,2)===null,'ohne Turmdruck: nichts')}
ok(EGX.left('egT',0)===3&&EGX.left('egT',5)===0&&EGX.left('egS',0)===1&&EGX.left('nix',0)===0,'Tagesgrenzen: Prüfungen 3, sonst 1');

console.log('2) Riss-Prüfungen');
ok([1,2,3,4,5].every(s=>EGX.trialReq(s)===ULTR.CFG.tierAt[s-1]),'Zutritt I–V = Klassen-Ultra-Stufen ('+ULTR.CFG.tierAt.join('/')+'★)');
ok(EGX.trialTeamOk([20,20,20,20,20],5)&&!EGX.trialTeamOk([20,20,20,20,16],5)&&EGX.trialTeamOk([6],1)&&!EGX.trialTeamOk([],1)&&!EGX.trialTeamOk(null,1),'jeder Held im Team braucht die Stufe');
ok(EGX.trialOpen(0,1)&&!EGX.trialOpen(0,2)&&EGX.trialOpen(2,3)&&!EGX.trialOpen(5,6)&&!EGX.trialOpen(0,0),'Stufen der Reihe nach');
{const T=[1,2,3,4,5].map(s=>EGX.trial(s,7));
  ok(T.every(t=>['rage','noheal','noart'].indexOf(t.rule.k)>=0&&/^\S+: /.test(t.rule.n)),'Kampfregeln nur aus den vorhandenen (rage, noheal, noart), Anzeige „Name: Text“');
  ok(T.every((t,i)=>!i||(t.hp>T[i-1].hp&&t.atk>T[i-1].atk&&t.pen>T[i-1].pen)),'Druck steigt von Stufe zu Stufe');
  ok(T.every(t=>t.boss&&AETH.get(t.boss.k))&&EGX.trial(9,1).s===5&&EGX.trial(-2,1).s===1,'je Stufe ein Äther-Boss, Stufe begrenzt auf I–V')}
{const r=[1,2,3,4,5].map(s=>EGX.trialReward(s,true));ok(r[0].star===40&&r[4].star===200&&r.filter(x=>x.akern).length===1&&r[4].akern===1,'Wochen-Erstsieg: ✦ 40·s, Aufstiegskern nur auf Stufe V');
  ok(['star','gems','akern'].every(k=>EGX.trialReward(3,false)[k]===0),'Wiederholung in derselben Woche: nichts')}

console.log('3) Doppeltrupp');
ok(JSON.stringify(EGX.squadB([1,2,3],[3,4,4,5,null,1,6,7,8,9]))==='[4,5,6,7,8]','Trupp B ohne Helden aus Trupp A, ohne Doppelte, höchstens 5');
ok(JSON.stringify(EGX.squadB([1],[2,3,4],id=>id!==3))==='[2,4]','nur Helden, die es gibt');
ok(EGX.squadB([],[])&&EGX.squadB(null,null).length===0,'leere Eingaben');
ok(EGX.squadBoss(4)===EGX.bossOfWeek(4,3)&&EGX.CFG.squad.hp>1&&EGX.CFG.squad.hp<=3,'Ultra-Boss der Woche, Leben ×'+EGX.CFG.squad.hp);
{const w=EGX.squadReward(true,1),p=EGX.squadReward(false,.6),z=EGX.squadReward(false,7);ok(w.star===100&&w.gems===10&&w.akern===0&&p.star===36&&p.gems===0&&z.star===60,'Belohnung: Sieg ✦ 100 + 10 Juwelen, sonst Anteil am Schaden, gedeckelt')}
{const o=EGX.bossOut([{boss:0,hp:5,mhp:10},{boss:1,hp:30,mhp:120,ph:1,phW:2}]);ok(o.f===.25&&o.ph===3,'Boss-Stand: Anteil Leben und gezeigte Phasen');
  ok(EGX.bossOut([{boss:1,dead:true,hp:4,mhp:10}]).f===0&&EGX.bossOut([]).f===0,'gefallener oder fehlender Boss: 0')}

console.log('4) Riss-Lauf');
{const R=[1,2,3,4,5,6,7,8].map(r=>EGX.room(r));ok(R.filter(x=>x.elite).map(x=>x.r).join()==='4,6'&&R.filter(x=>x.boss).map(x=>x.r).join()==='8','Elite in Raum 4 und 6, Äther-Boss in Raum 8');
  ok(R.every((x,i)=>!i||(x.hp>R[i-1].hp&&x.atk>R[i-1].atk))&&EGX.room(0).r===1&&EGX.room(99).r===8,'Druck steigt je Raum, Raum begrenzt')}
{let okB=true,same=true,all={};for(let w=0;w<20;w++)for(let k=0;k<6;k++)for(let r=1;r<=8;r++){const B=EGX.boonsFor(w,k,r);if(B.length!==3||new Set(B.map(b=>b.k)).size!==3)okB=false;
  if(JSON.stringify(B)!==JSON.stringify(EGX.boonsFor(w,k,r)))same=false;for(const b of B)all[b.k]=1}
  ok(okB,'je Raum drei verschiedene Segen');ok(same,'Segen fest aus Woche, Lauf und Raum (kein Zufall)');ok(Object.keys(all).length===EGX.BOONS.length,'jeder Segen kommt vor')}
{const s=EGX.boonFresh();for(let i=0;i<30;i++)for(const k of ['atk','def','hp','gm','crit','g0'])EGX.boonAdd(s,k);const C=EGX.CFG.boonCap;
  ok(s.atk===C.atk&&s.def===C.def&&s.hp===C.hp&&s.gm===C.gm&&s.crit===C.crit&&s.g0===C.g0,'Segen gedeckelt (×'+C.atk+', Krit +'+C.crit+', Startleiste '+C.g0+')');
  EGX.boonAdd(s,'ult');ok(s.ug0===ULTR.CFG.gaugeMax,'Ultra-Funke: Ladungs-Grenze der Klassen-Ultra ('+ULTR.CFG.gaugeMax+')')}
{const car={hp:{1:.5,2:0,3:.9}};EGX.boonAdd(EGX.boonFresh(),'heal',car);ok(car.hp[1]===.85&&car.hp[2]===0&&car.hp[3]===1,'Quelle heilt nur Lebende, höchstens volles Leben');
  EGX.boonAdd(EGX.boonFresh(),'rev',car);ok(car.hp[2]===.3&&car.hp[1]===.85,'Wiederkehr holt nur Gefallene zurück')}
{const c=EGX.carryOf([{id:4,hp:50,mhp:200,gauge:60,ug:12},{id:7,hp:0,mhp:100,dead:true,gauge:90},{id:null},{id:9,hp:5,mhp:0}]);
  ok(c.hp[4]===.25&&c.g[4]===60&&c.ug[4]===12&&c.hp[7]===0&&c.hp[9]===0&&!(null in c.hp),'Lauf-Werte: Anteil Leben, Leiste, Ultra-Leiste; Gefallene 0');
  ok(EGX.anyAlive(c)&&!EGX.anyAlive({hp:{1:0}})&&!EGX.anyAlive(null),'jemand lebt noch');
  EGX.healCarry(c,.2);ok(Math.abs(c.hp[4]-.45)<1e-9&&c.hp[7]===0,'Heilung zwischen Kämpfen nur für Lebende')}
{const a=EGX.runReward(8,true),b=EGX.runReward(3,false);ok(a.star===120&&a.gems===44&&b.star===45&&b.gems===9&&a.akern===0,'Lauf-Belohnung je Raum, Boss-Bonus nur beim Sieg, kein Kern')}

console.log('5) Boss-Rush');
{const R=[0,1,2,3,4,5].map(i=>EGX.rush(i));ok(R.map(x=>x.boss.k).join()===AETH.ROSTER.map(b=>b.k).join()&&R.filter(x=>x.last).length===1&&R[5].last,'die sechs Äther-Bosse in Reihenfolge, der letzte endet den Rush');
  ok(R.every((x,i)=>!i||(x.hp>R[i-1].hp&&x.atk>R[i-1].atk))&&EGX.rush(17).i===5,'jeder Boss etwas stärker')}
{const r=EGX.rushReward(6,true),q=EGX.rushReward(3,false);ok(r.akern===1&&r.gems===30&&q.akern===0&&q.gems===0&&q.star===90,'Rush-Belohnung: Kern nur beim ersten 6/6 der Woche')}
ok(EGX.CFG.trial.akern+EGX.CFG.rush.akern===2,'höchstens zwei Aufstiegskerne je Woche (Prüfung V, Boss-Rush 6/6)');

console.log('5b) Riss-Boss (§127)');
ok(/named:1,nm\}/.test(rd('endgameview.js'))&&/nm=rissName\(X\.k\)/.test(rd('endgameview.js')),'Riss-Welle gibt den Namen des gewählten Bosses mit (nm, sonst „undefined“)');
{const C=EGX.CFG.riss,L=EGX.riss('risslich'),K=EGX.riss('risskoloss');ok(C.ks.join()==='risskoloss,risslich'&&C.ks.every(k=>SBOSS.has(k)&&SBOSS.RISS.indexOf(k)>=0)&&Object.isFrozen(C.ks)&&Object.isFrozen(C.wk),'zwei Riss-Bosse zur Wahl (Koloss, Lich), beide aus SBOSS.RISS');
  ok(L.k==='risslich'&&L.wB==='lB'&&L.wW==='lW'&&K.wB==='kB'&&K.wW==='kW'&&EGX.riss('quatsch').k==='risskoloss'&&EGX.riss().k==='risskoloss'&&EGX.rissK(7)==='risskoloss','Wahl: unbekannt → Riss-Koloss, Wochen-Schlüssel je Boss');
  ok(L.hp===K.hp&&L.atk===K.atk&&L.pen===K.pen,'gleicher Druck für beide Riss-Bosse');ok(EGX.WK.lB==='#eL'&&EGX.WK.lW==='#eLw','Riss-Lich: Woche in #eL/#eLw');
  {const w=EGX.week({'#eL':250,'#eLw':1,'#eK':30}),z=EGX.week({'#eL':-3,'#eLw':'x'});ok(w.lB===100&&w.lW&&w.kB===30&&!w.kW&&z.lB===0&&!z.lW,'Woche: Riss-Lich getrennt vom Koloss, begrenzt')}
  ok(EGX.check().length===0,'EGX.check ohne Befund '+EGX.check().join(' | '))}
{const X=EGX.riss(),C=EGX.CFG.riss;ok(X.k==='risskoloss'&&SBOSS.has(X.k)&&SBOSS.RISS.indexOf(X.k)>=0&&SBOSS.DEF[X.k].riss===1,'Riss-Boss ist der Riss-Koloss aus SBOSS.RISS');
  ok(SBOSS.HAND.indexOf(X.k)<0&&!AETH.get(X.k),'kein Jagd-Boss, kein Äther-Boss (keine AETH-Formung)');
  ok(X.hp>1&&X.hp<=3&&X.atk>=1&&X.pen>0&&X.pen<=EGX.CFG.trial.penMax&&Object.isFrozen(C),'mehr Druck als der Turm, Durchschlag gedeckelt');
  {const P=TOWER.press(6000),Q=EGX.press(P,X.hp,X.atk,X.pen);ok(Q.hp===P.hp*X.hp&&Q.pen<=EGX.CFG.trial.penMax&&JSON.stringify(TOWER.press(6000))===JSON.stringify(P),'Druck als Kopie des Turmdrucks')}
  {const a=EGX.rissReward(true,1,true),b=EGX.rissReward(true,1,false),c=EGX.rissReward(false,.37,false),d=EGX.rissReward(false,9,false),e=EGX.rissReward(false,-1,false);
    ok(a.star===120&&a.gems===15&&b.star===40&&b.gems===0&&c.star===18&&c.gems===0&&d.star===50&&e.star===0,'Belohnung: Wochen-Erstsieg ✦ 120 + 15 Juwelen, Wiederholung ✦ 40, sonst Anteil am Schaden (gedeckelt)');
    ok([a,b,c,d].every(r=>r.akern===0),'kein Aufstiegskern (Wochen-Deckel bleibt bei Prüfung V und Rush)')}
  {const w=EGX.week({'#eK':250,'#eKw':1}),z=EGX.week({'#eK':-3,'#eKw':'x'});ok(w.kB===100&&w.kW&&z.kB===0&&!z.kW,'Woche: Riss-Boss-Bestwert begrenzt, Sieg-Marke')}
  ok(EGX.left(EGX.DK.k,0)===1&&EGX.left(EGX.DK.k,1)===0&&EGX.WK.kB==='#eK'&&EGX.WK.kW==='#eKw'&&EGX.DK.k==='egK','ein Versuch je Tag (egK), Woche in #eK/#eKw')}

console.log('6) Zähler: nur vorhandene Tages- und Wochenzähler');
ok(Object.values(EGX.WK).every(k=>k.charAt(0)==='#'),'Wochen-Schlüssel beginnen mit „#“ (verfallen mit der Woche, nur „$“ wird weitergetragen)');
{const S=fs.readdirSync(dir).filter(f=>/\.js$/.test(f)&&!/^endgame/.test(f)).map(rd).join('\n');
  ok(!Object.values(EGX.WK).some(k=>S.indexOf("'"+k+"'")>=0)&&!Object.values(EGX.DK).some(k=>S.indexOf("'"+k+"'")>=0),'Schlüssel kollidieren mit keinem anderen Zähler')}
{const w=EGX.week({'#eT':'3','#eS':250,'#eSw':1,'#eR':-2,'#eRw':'x','#eB':99,'#eBw':0});ok(w.t===3&&w.sB===100&&w.sW&&w.rB===0&&!w.rW&&w.bB===6&&!w.bW,'Woche: ungültige Werte begrenzt oder 0');
  const e=EGX.week(undefined);ok(e.t===0&&e.sB===0&&!e.sW&&e.rB===0&&e.bB===0,'leerer Zähler')}
{const SX=loadGame(dir,['shopx.js'],['SHOPX']).SHOPX;const c=SX.carry({'#eT':5,'#eB':6,'$a':1});ok(!('#eT' in c)&&!('#eB' in c)&&c.$a===1,'Wochenwechsel: Endgame-Schlüssel fallen weg')}

console.log('7) Quelltext');
{const G=strip(rd('endgamerules.js')),V=rd('endgameview.js'),VS=strip(V),M=rd('game.js'),T=rd('towerview.js'),I=rd('index.html'),U=rd('aeultraview.js');
  ok(!/document|window|Math\.random|Date\b|\bsave\b|localStorage|new (Map|Set|WeakMap)/.test(G),'endgamerules.js: rein (kein DOM, kein Zufall, keine Uhr, kein Spielstand, kein Zwischenspeicher)');
  ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(VS)&&!/new (Map|Set|WeakMap)|localStorage|Math\.random/.test(VS),'endgameview.js: keine Zuweisung an den Spielstand, kein Zwischenspeicher, kein Zufall');
  ok(/useDay\(D\.t\)/.test(V)&&/useDay\(D\.s\)/.test(V)&&/useDay\(D\.r\)/.test(V)&&/useDay\(D\.b\)/.test(V)&&/useDay\(D\.k\)/.test(V)&&/misState\(\)/.test(V),'Tageszähler beim Start, Wochenzähler über misState()');
  ok(/grant\(Rw\)/.test(V)&&!/save\.(star|gems|akern|gold)\b/.test(VS),'Belohnung ohne Sieg über grant(), Sieg über den Kampf (sd.win)');
  ok(/kind:'endgame'/.test(V)&&/twF:EGX\.rankF\(\)/.test(V)&&/TOWER\.press\(F0\(\)\)/.test(V),'eigene Kampfart, Kreis X, Turmdruck der Rekord-Etage');
  ok(!/bTeam|sd\.squad\b/.test(M.slice(M.indexOf('function makeHeroes'),M.indexOf('function mkFoe')))&&/function makeHeroes\(\)\{const lid=ABIL\.leaderId\(save\.team\)/.test(M)&&/const BP=bondPlan\(save\.team\)/.test(M),'game.js: Kopfzeile von makeHeroes, Anführer und Seelenband unverändert');
  ok(/const asTeam=\(ids,f\)=>\{const S=save,T0=S\.team;S\.team=ids\.slice\(0,5\);try\{f\(\)\}finally\{S\.team=T0\}\}/.test(V)&&/asTeam\(x\.ids,\(\)=>startBattle\(B\)\)/.test(V)&&(V.match(/asTeam\(/g)||[]).length===1,'Trupp B nur für den einen Aufruf von startBattle, danach sofort das eigene Team');
  {const sb=M.slice(M.indexOf('function startBattle'));ok(!/store\(\)/.test(sb.slice(0,sb.indexOf('\nfunction ',20))),'startBattle speichert nicht (Tausch wird nie gespeichert)')}
  ok(/if\(sd\.bon\)\{const q=sd\.bon;/.test(M)&&/sd\.hpc&&sd\.hpc\[id\]!=null/.test(M)&&/sd\.gc&&sd\.gc\[id\]!=null/.test(M)&&/sd\.ugc&&sd\.ugc\[id\]!=null/.test(M),'game.js: Segen und Lauf-Werte in makeHeroes');
  ok(/if\(sd\.bossF>0&&f\.boss\)\{f\.hp=Math\.max\(1,Math\.round\(f\.mhp\*Math\.min\(1,sd\.bossF\)\)\);f\.ph=sd\.bossPh\|0;f\.phW=f\.ph\}/.test(M),'game.js: Boss-Leben und Phasen für Trupp B in mkFoe');
  ok(/xpTeam\(Rw\.xp,sd\.squad\)/.test(M)&&/function xpTeam\(xp,ids\)\{return\(ids\|\|save\.team\)/.test(M),'game.js: EP an den Trupp, der gekämpft hat');
  {const dr=M.slice(M.indexOf('function drawBattle'));ok(dr.length>100&&!/sd\.(bon|hpc|gc|ugc|bossF|squad)\b/.test(dr.slice(0,dr.indexOf('\nfunction ',20))),'Zeichner liest keinen Endgame-Hook')}
  ok(/EGV\.hub\(\)/.test(T)&&/AEUV\.open\('hub'\)/.test(V)&&/AEUV\.auras\('hub'\)/.test(V)&&/data-a="hb"/.test(U),'Einstieg: Kopfzeile → Endgame; Ultra-Bosse und Auren mit „‹ Endgame“');
  ok(/id="twUltra"[^>]*hidden/.test(I)&&/aria-label="Äther-Endgame"/.test(I),'Kopfzeilen-Knopf bleibt bis zum Äther verborgen');
  const ord=['aether.js','aeaurafx.js','endgamerules.js','game.js','meta.js','towerview.js','aeultraview.js','endgameview.js'].map(f=>I.indexOf('src="'+f+'"'));
  ok(ord.every((x,i)=>x>0&&(!i||x>ord[i-1])),'Ladereihenfolge: aether … endgame vor game; towerview, aeultraview, endgameview nach meta');
  ok(/LOCK=400/.test(V)&&(V.match(/fresh\(\)/g)||[]).length>=4,'Tipp-Sperre in jedem neuen Fenster')}

console.log('8) Leitplanken gegen '+BASE);
const git=c=>{try{return cp.execSync('git '+c,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){return null}};
const OWN=((git('log --diff-filter=A --format=%H -- tests/endgame.js')||'').trim().split('\n').pop()||'').trim(),END=OWN?' '+OWN:'';
{const d=git('diff --name-only '+BASE+END+' -- android www/guard.js tests/sim-unabhaengig.js www/img www/audio www/roster.js');
  if(d===null)console.log('   (git nicht verfügbar)');else{ok(!d.trim(),'android, guard.js, sim-unabhaengig, www/img, www/audio, roster.js unverändert '+JSON.stringify(d.trim().split('\n').filter(Boolean)));
    const css=(git('diff --name-only --diff-filter=AMD '+BASE+END+' -- "www/*.css"')||'').trim();ok(!css,'kein Stylesheet neu oder geändert (vorhandene Klassen des Ladens)');
    const add=(git('diff -U0 '+BASE+END+' -- www')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/new (Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher');
    ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add),'keine Zuweisung an save.* (kein neues Spielstand-Feld)');
    ok(!/function (stepBattle|strike|hitFoe|enemyTurn|doArt|doUlt)\b/.test(add),'keine Änderung an Kampffunktionen');
    const gadd=(git('diff -U0 '+BASE+END+' -- www/game.js')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/Rausch|Flanke|Anti-Heal|Burst|Tempo-Fenster|Auflage|role==='|\.role==|Zorn|Dürre|Stille|Eile|Bollwerk|Segen|Insel|Weltboss/.test(gadd),'game.js: keine Regel- oder Rollen-Sonderfälle');
    ok(!/\b(mono|monoEl|critNuke|ailment|quartett|paladin)/i.test(add),'geparkte Ideen nicht vorgezogen')}}
{const gr=fs.readFileSync(path.join(root,'android','app','build.gradle'),'utf8');ok(/versionCode\s+95\b/.test(gr)&&/versionName\s+"3\.8\.1"/.test(gr),'versionCode 95 / versionName 3.8.1')}
{const J=HEROES.find(h=>h.id===46);ok(J&&J.name==='Jin'&&J.cat==='turm','Nachtklinge Jin (id 46) unverändert Turm-Held')}

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler (ohne Browser)');process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  for(const [W,H] of [[360,640],[320,568],[280,520]]){
    const pg=await (await b.newContext({viewport:{width:W,height:H}})).newPage();const errs=[];
    pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
    await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1800);
    await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
    const R=await pg.evaluate(async(full)=>{const o={},w=t=>new Promise(r=>setTimeout(r,t));save.tut=new Proxy({},{get:()=>1});closeModal();
      const all=HEROES.filter(h=>!h.cat).slice(0,10).map(h=>h.id);for(const id of all){save.owned[id]={lv:1,xp:0,aw:0,at:id,ev:20-HEROES[id].r,kl:5};save.owned[id].lv=maxLv(HEROES[id])}
      save.team=all.slice(0,5);save.loads[0]={n:'Trupp B',team:all.slice(5,10),eq:{},tal:{}};save.opt.spd=50;
      const rows=()=>[...document.querySelectorAll('#sheet .shx .irow')];
      const lay=()=>{const r=rows(),c=document.querySelector('#sheet .acts.stick [data-a="x"],#sheet .acts.stick [data-a="hb"]'),cr=c&&c.getBoundingClientRect();
        return{n:r.length,h:r.every(x=>x.getBoundingClientRect().height>=44),close:!!cr&&cr.bottom<=innerHeight+1&&cr.height>=40,
          over:[...document.querySelectorAll('#sheet .shx .irow *')].some(x=>x.scrollWidth>x.clientWidth+2&&getComputedStyle(x).overflow!=='visible'),
          wide:document.getElementById('sheet').scrollWidth>document.getElementById('sheet').clientWidth+1}};
      /* gesperrt vor dem Äther */
      save.twr.best=5999;o.pre=EGX.open(save.twr.best);EGV.hub();await w(80);o.preRows=rows().map(x=>[x.dataset.a,x.disabled]);closeModal();
      save.twr.best=6000;goView('vTower');TWV.render();await w(200);document.getElementById('twUltra').click();await w(150);
      o.hub=rows().map(x=>[x.dataset.a,x.disabled]);o.hubLay=lay();
      /* Tipp-Sperre: sofortiger Tipp wird verworfen */
      document.querySelector('#sheet [data-a="t"]').click();await w(50);o.lock=/Äther-Endgame/.test(document.querySelector('#sheet h2').textContent);
      await w(400);document.querySelector('#sheet [data-a="t"]').click();await w(450);o.trRows=rows().map(x=>[x.dataset.k,x.disabled]);o.trLay=lay();
      if(!full)return o;
      const winNow=async()=>{for(const f of foes){f.hp=0;f.dead=true}await victory();await w(250)};
      const loseNow=async()=>{for(const h of heroes){h.hp=0;h.dead=true}defeat();await w(300)};
      /* Riss-Prüfung I */
      const st0=save.star;document.querySelector('#sheet [data-a="p"][data-k="1"]').click();await w(600);
      o.tr={view,kind:sd.kind,rule:sd.rule&&sd.rule.k,n:foes.length,boss:!!foes[0].boss,aeR:foes[0].aeR,aeU:foes[0].aeU|0,lv:sd.lv,prs:!!sd.prs,day:dayCount('egT')};
      await winNow();o.trW={t:misState().wc['#eT'],star:save.star-st0,next:!!document.querySelector('#sheet [data-a="next"]')};
      document.querySelector('#sheet [data-a="next"]').click();await w(450);o.trAfter=rows().map(x=>[x.dataset.k,x.disabled]);closeModal();
      {const vb=view;EGV.runTrial(1);await w(100);o.trAgain=view===vb&&dayCount('egT')===1}
      {const k=save.owned[all[4]].ev;save.owned[all[4]].ev=0;EGV.trials();await w(80);o.trGate=rows().find(x=>x.dataset.k==='2').textContent;save.owned[all[4]].ev=k;closeModal()}
      /* Doppeltrupp */
      EGV.squad();await w(450);o.sq=rows().map(x=>x.textContent);o.sqLay=lay();document.querySelector('#sheet [data-a="q"]').click();await w(600);
      o.sqA={team:heroes.map(h=>h.id).join(),u:foes[0].aeU|0,mhp:foes[0].mhp};for(const f of foes)f.hp=Math.round(f.mhp*.4);await loseNow();
      o.sqMid=document.getElementById('sheet').textContent;document.querySelector('#sheet [data-a="go"]').click();await w(600);
      o.sqB={keep:save.team.join(),cards:document.querySelectorAll('#party .card').length,ldr:document.querySelectorAll('#party .ldr').length,team:heroes.map(h=>h.id).join(),f:foes[0].hp/foes[0].mhp,mhp:foes[0].mhp};
      const xp0=save.owned[all[5]].xp,xpA=save.owned[all[0]].xp;await loseNow();o.sqEnd=document.getElementById('sheet').textContent;o.sB=misState().wc['#eS'];closeModal();
      EGV.squad();await w(80);o.sqDay=rows().every(x=>x.disabled);closeModal();
      /* Riss-Lauf: Leben bleibt, Gefallene bleiben gefallen, Segen wirkt */
      EGV.runStart();await w(600);o.run1={title:sd.title,waves:sd.waves.length,n:foes.length};
      heroes[0].hp=Math.round(heroes[0].mhp*.5);heroes[1].hp=0;heroes[1].dead=true;const g2=heroes[2].gauge=55;
      await winNow();o.run1w={rB:misState().wc['#eR'],next:!!document.querySelector('#sheet [data-a="next"]')};document.querySelector('#sheet [data-a="next"]').click();await w(500);
      o.boons=rows().map(x=>x.dataset.k);o.boonLay=lay();const pick=o.boons.indexOf('atk')>=0?'atk':o.boons.find(k=>k!=='heal'&&k!=='rev')||o.boons[0];o.pick=pick;
      document.querySelector(`#sheet [data-a="o"][data-k="${pick}"]`).click();await w(700);
      o.run2={title:sd.title,hp:heroes.map(h=>Math.round(h.hp/h.mhp*100)),dead:heroes.map(h=>h.dead),g2:heroes[2].gauge>=g2,bon:(()=>{const k=pick==='ult'?'ug0':pick;return!!sd.bon&&sd.bon[k]>EGX.boonFresh()[k]})()};
      /* Fortsetzen über den Hub, dann Niederlage */
      closeModal();EGV.hub();await w(80);o.runOpen=/Lauf offen: Raum 2/.test(document.getElementById('sheet').textContent);closeModal();
      await loseNow();o.runEnd=document.getElementById('sheet').textContent;o.runDead=!EGV.state().RUN.alive;closeModal();
      {const sd0=sd;EGV.runStart();await w(100);o.runDay=sd===sd0&&dayCount('egR')===1&&!EGV.state().RUN.alive;closeModal()}
      /* Boss-Rush: Heilung zwischen den Bossen */
      EGV.rushStart();await w(600);o.ru1={title:sd.title,boss:foes[0].name};for(const h of heroes)h.hp=Math.round(h.mhp*.5);heroes[4].hp=0;heroes[4].dead=true;
      await winNow();document.querySelector('#sheet [data-a="next"]').click();await w(700);
      o.ru2={title:sd.title,hp:heroes.map(h=>Math.round(h.hp/h.mhp*100)),dead:heroes[4].dead};await loseNow();o.ruEnd=document.getElementById('sheet').textContent;o.bB=misState().wc['#eB'];closeModal();
      /* Riss-Boss: Sprite-Boss allein, Teilwertung bei Niederlage, ein Versuch je Tag, Sieg mit Wochen-Erstsieg */
      EGV.runRiss();await w(600);for(let i=0;i<40&&!SBR.ready('risskoloss');i++)await w(50);await w(200);
      o.ri={title:sd.title,t:foes[0].type,sb:foes[0].sb|0,boss:!!foes[0].boss,ae:!!foes[0].ae,n:foes.length,lv:sd.lv,pen:sd.prs&&sd.prs.pen,kind:sd.kind,day:dayCount('egK'),img:SBR.ready('risskoloss'),draws:SBR.stats().draws,nm:foes[0].name,bb:(document.querySelector('.bb .bbn')||{}).textContent||'',mus:AUD.sceneOf({view:'vBattle',music:sd.music,kind:sd.kind,bossStage:true,bossNow:true})};
      foes[0].hp=Math.round(foes[0].mhp*.6);await loseNow();o.riEnd=document.getElementById('sheet').textContent;o.kB=misState().wc['#eK'];closeModal();
      {const sd0=sd;EGV.runRiss();await w(100);o.riDay=sd===sd0&&dayCount('egK')===1;closeModal()}
      save.dun.egK=0;const sR=save.star,gR=save.gems;EGV.runRiss();await w(600);await winNow();
      o.riW={kW:misState().wc['#eKw'],kB:misState().wc['#eK'],star:save.star-sR,gems:save.gems-gR,next:!!document.querySelector('#sheet [data-a="next"]')};
      document.querySelector('#sheet [data-a="next"]').click();await w(450);o.riHub=rows().map(x=>[x.dataset.a,x.classList.contains('out')]).find(r=>r[0]==='k');
      /* Riss-Lich: über das Auswahlfenster, eigener Wochenstand, Hub erst nach beiden Siegen „besiegt“ */
      save.dun.egK=0;await w(450);document.querySelector('#sheet [data-a="k"]').click();await w(450);
      o.pick=[...document.querySelectorAll('#sheet [data-a="q"]')].map(b=>[b.dataset.k,b.classList.contains('out'),b.disabled,b.textContent]);
      document.querySelector('#sheet [data-a="q"][data-k="risslich"]').click();await w(600);for(let i=0;i<40&&!SBR.ready('risslich');i++)await w(50);await w(200);
      o.li={title:sd.title,t:foes[0].type,el:foes[0].el,n:foes.length,nm:foes[0].name,bb:(document.querySelector('.bb .bbn')||{}).textContent||'',img:SBR.ready('risslich'),day:dayCount('egK'),mus:AUD.sceneOf({view:'vBattle',music:sd.music,kind:sd.kind,bossStage:true,bossNow:true})};
      {const sL=save.star;await winNow();o.liW={lW:misState().wc['#eLw'],lB:misState().wc['#eL'],kW:misState().wc['#eKw'],star:save.star-sL}}
      document.querySelector('#sheet [data-a="next"]').click();await w(450);o.liHub=rows().map(x=>[x.dataset.a,x.classList.contains('out')]).find(r=>r[0]==='k');closeModal();
      /* Normaler Kampf danach: keine Reste aus dem Endgame */
      startBattle(customStage({L:30,el:'glut',kind:'test',title:'T',n:1,waves:[[{t:'golem',el:'erde'}]],music:'battle'}));await w(500);
      o.clean={team:heroes.map(h=>h.id).join()===save.team.join(),full:heroes.every(h=>h.hp===h.mhp&&!h.dead),hp:foes[0].hp===foes[0].mhp};
      store();o.keys=Object.keys(save.dun).filter(k=>/^eg/.test(k)).sort().join();o.wc=Object.keys(misState().wc).filter(k=>/^#e/.test(k)).sort().join();
      return o},W===360);
    const tag=W+'×'+H+': ';
    ok(R.pre===false&&R.preRows.filter(r=>r[1]).length===6&&R.preRows.find(r=>r[0]==='a')[1]===false,tag+'vor dem Äther: Endgame-Zeilen gesperrt, Auren offen');
    ok(R.hub.length===7&&R.hub.every(r=>!r[1])&&R.hub.map(r=>r[0]).join()==='u,t,s,r,b,k,a',tag+'Hub über den Kopfzeilen-Knopf: sieben Zeilen (mit Riss-Boss), alle offen');
    ok(R.hubLay.h&&R.hubLay.close&&!R.hubLay.over&&!R.hubLay.wide,tag+'Hub: Zeilen ≥ 44 px, Schließen sichtbar, kein Überlauf '+JSON.stringify(R.hubLay));
    ok(R.lock,tag+'Tipp-Sperre: sofortiger Tipp im neuen Fenster zählt nicht');
    ok(R.trRows.length===5&&!R.trRows[0][1]&&R.trRows.slice(1).every(r=>r[1])&&R.trLay.h&&R.trLay.close&&!R.trLay.over&&!R.trLay.wide,tag+'Prüfungen: nur Stufe I offen, Layout '+JSON.stringify(R.trLay));
    if(W===360){
      ok(R.tr.view==='vBattle'&&R.tr.kind==='endgame'&&R.tr.rule==='rage'&&R.tr.n===1&&R.tr.boss&&R.tr.aeR===10&&!R.tr.aeU&&R.tr.prs&&R.tr.day===1,'Prüfung I: Äther-Boss auf Kreis X mit Regel Zorn und Turmdruck, Tageszähler '+JSON.stringify(R.tr));
      ok(R.trW.t===1&&R.trW.star>=40&&R.trW.next,'Sieg: Woche 1/5, ✦ +'+R.trW.star+', „Weiter“ zurück zu den Prüfungen');
      ok(R.trAfter.length===5&&R.trAfter[0][1]&&!R.trAfter[1][1],'danach: I bestanden, II offen');
      ok(R.trAgain,'bestandene Stufe startet nicht noch einmal');
      ok(/Alle Helden ab 10★/.test(R.trGate),'Zutritt nach Klassen-Ultra-Stufe: „'+R.trGate.slice(-30)+'“');
      ok(R.sq.length===1&&/Trupp B/.test(R.sq[0])&&R.sqLay.h&&!R.sqLay.over,'Doppeltrupp: Loadout als Trupp B');
      ok(R.sqA.u===1&&R.sqB.team!==R.sqA.team&&R.sqB.team.split(',').every(id=>R.sqA.team.split(',').indexOf(id)<0),'Trupp A gegen den Ultra-Boss, dann Trupp B ohne gemeinsame Helden');
      ok(R.sqB.keep===R.sqA.team&&R.sqB.cards===5&&R.sqB.ldr===1,'während Trupp B kämpft, bleibt das gespeicherte Team das eigene; fünf Karten, ein Anführer');
      ok(/Trupp B übernimmt/.test(R.sqMid)&&/40 %/.test(R.sqMid)&&Math.abs(R.sqB.f-.4)<.01&&R.sqB.mhp===R.sqA.mhp,'Trupp B übernimmt mit 40 % Boss-Leben');
      ok(/60 % Schaden/.test(R.sqEnd)&&R.sB===60&&R.sqDay,'ohne Sieg: Anteil gewertet (Woche 60 %), Tagesversuch verbraucht');
      ok(R.run1.title==='Riss-Lauf · Raum 1/8'&&R.run1.waves===2&&R.run1w.rB===1&&R.run1w.next,'Riss-Lauf Raum 1: zwei Wellen, Sieg zählt');
      ok(R.boons.length===3&&R.boonLay.h&&!R.boonLay.over,'drei Segen zur Wahl');
      ok(R.run2.title==='Riss-Lauf · Raum 2/8'&&R.run2.hp[0]===50&&R.run2.dead[1]&&R.run2.hp[2]===100&&R.run2.g2,'Raum 2: Leben und Leiste bleiben, Gefallene bleiben gefallen '+JSON.stringify(R.run2.hp));
      ok(R.run2.bon,'gewählter Segen wirkt im nächsten Raum ('+R.pick+')');
      ok(R.runOpen&&R.runEnd&&/Riss-Lauf beendet/.test(R.runEnd)&&/1\/8 Räume/.test(R.runEnd)&&R.runDead&&R.runDay,'Hub zeigt den offenen Lauf; Niederlage beendet ihn; Tagesgrenze '+JSON.stringify([R.runOpen,R.runEnd.slice(0,40),R.runDead,R.runDay]));
      ok(/1\/6/.test(R.ru1.title)&&/2\/6/.test(R.ru2.title)&&R.ru2.hp[0]===70&&R.ru2.dead&&/1\/6 Bosse/.test(R.ruEnd)&&R.bB===1,'Boss-Rush: +20 % Leben zwischen den Bossen, Gefallene bleiben, Wertung '+JSON.stringify(R.ru2.hp));
      ok(R.ri.t==='risskoloss'&&R.ri.sb===1&&R.ri.boss&&!R.ri.ae&&R.ri.n===1&&R.ri.kind==='endgame'&&R.ri.lv===EGX.lvOf(6000)&&R.ri.pen>0&&R.ri.day===1,'Riss-Boss: Riss-Koloss allein als Sprite-Boss, Kreis X, Druck, Tagesstart gezählt '+JSON.stringify(R.ri));
      ok(R.ri.img&&R.ri.draws>0,'Riss-Koloss-Bild geladen und gezeichnet');
      {const N=SBOSS.DEF.risskoloss.n;ok(R.ri.nm==='★ '+N&&!/undefined/.test(R.ri.nm),'Riss-Boss trägt seinen Namen ('+R.ri.nm+')');ok(R.ri.bb.indexOf(N)>=0&&!/undefined/.test(R.ri.bb),'Boss-Leiste zeigt den Namen ('+R.ri.bb+')')}
      ok(R.ri.mus==='aetherboss','Musik: Äther-Boss-Stück (aether_boss.opus) über sd.music');
      ok(/Riss-Boss beendet/.test(R.riEnd)&&/40 % Schaden/.test(R.riEnd)&&R.kB===40,'Niederlage: Wertung mit Anteil Schaden, Wochen-Bestwert 40 %');
      ok(R.riDay,'zweiter Versuch am selben Tag gesperrt');
      ok(R.riW.kW===1&&R.riW.kB===100&&R.riW.star>=120&&R.riW.gems>=15&&R.riW.next,'Sieg: Wochen-Erstsieg mit ✦ und Juwelen '+JSON.stringify(R.riW));
      ok(R.riHub&&R.riHub[1]===false,'Hub: nach dem Koloss allein noch offen (Lich fehlt)');
      ok(R.pick.length===2&&R.pick[0][0]==='risskoloss'&&R.pick[0][1]&&/besiegt/.test(R.pick[0][3])&&R.pick[1][0]==='risslich'&&!R.pick[1][1]&&!R.pick[1][2]&&/Riss-Lich Morvhal/.test(R.pick[1][3])&&/Frost/.test(R.pick[1][3]),'Auswahl: Koloss besiegt, Riss-Lich Morvhal (Frost) wählbar '+JSON.stringify(R.pick.map(p=>p[3])));
      ok(R.li.t==='risslich'&&R.li.el==='frost'&&R.li.n===1&&R.li.title==='Riss-Boss · Riss-Lich Morvhal'&&R.li.img&&R.li.day===1&&R.li.mus==='aetherboss','Riss-Lich: allein, Frost, Bild geladen, Tagesstart gezählt, Äther-Boss-Musik '+JSON.stringify(R.li));
      ok(R.li.nm==='★ Riss-Lich Morvhal'&&R.li.bb.indexOf('Riss-Lich Morvhal')>=0&&!/undefined/.test(R.li.nm+R.li.bb),'Riss-Lich trägt seinen Namen in Schild und Boss-Leiste ('+R.li.nm+' / '+R.li.bb+')');
      ok(R.liW.lW===1&&R.liW.lB===100&&R.liW.kW===1&&R.liW.star>=120,'Riss-Lich: eigener Wochen-Erstsieg, Koloss-Stand bleibt '+JSON.stringify(R.liW));
      ok(R.liHub&&R.liHub[1]===true,'Hub zeigt den Riss-Boss nach beiden Siegen als besiegt');
      ok(R.clean.team&&R.clean.full&&R.clean.hp,'normaler Kampf danach ohne Endgame-Reste');
      ok(R.keys==='egB,egK,egR,egS,egT'&&R.wc==='#eB,#eK,#eKw,#eL,#eLw,#eR,#eS,#eT','nur Schlüssel in den vorhandenen Zählern ('+R.keys+' / '+R.wc+')')}
    ok(!errs.length,tag+'keine Seitenfehler '+errs.slice(0,3).join(' | '));await pg.context().close()}
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler (mit Browser)');process.exit(bad?1:0)})();
