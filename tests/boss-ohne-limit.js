/* Bosskämpfe ohne Runden- oder Zeitlimit (ab Patch 0.11).
   Aufruf:  node tests/boss-ohne-limit.js <www-Ordner> [Port]
   Teil 1 braucht keinen Browser (Regel, Tempo-Bonus, Quelltext).
   Teil 2 läuft nur mit Port (Server im Ordner www, Playwright): echte lange Bosskämpfe. Umgebung RUNDEN (Standard 40). */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const ctx={console,Math};vm.createContext(ctx);
for(const f of['progression.js','data.js','abilities.js','rates.js','sonder.js','modes.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8')+'\n',ctx,{filename:f});
vm.runInContext('this.__M=MODES',ctx);
const M=ctx.__M;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(dir,f),'utf8');

/* 1) Die Regel: ein Kampf mit Boss hat nie ein Limit */
const boss=[{t:'drache',el:'glut',boss:1}],mob=[{t:'slime',el:'glut'}];
ok(M.BOSS.noLimit===true,'Regel „kein Limit für Bosse“ ist an');
ok(M.turnCap({waves:[boss],wb:true,turnLimit:3})===0,'Weltboss: kein Limit, auch wenn eine alte Zahl mitkommt');
ok(M.turnCap({waves:[boss],hunt:true,turnLimit:6})===0,'Bestienjagd: kein Limit');
ok(M.turnCap({waves:[boss],hunt:true,turnLimit:8})===0,'Großjagd: kein Limit');
ok(M.turnCap({waves:[mob,mob,boss],turnLimit:10})===0,'Boss in einer späteren Welle (Hauptstufe, Prüfung, Insel): kein Limit');
ok(M.turnCap({waves:[mob,mob]})===0,'normale Stufe ohne Limit bleibt ohne Limit');
ok(M.turnCap({waves:[mob],turnLimit:5})===5,'normaler Kampf mit Limit behält sein Limit');
ok(M.turnCap({waves:[mob],turnLimit:-3})===0&&M.turnCap(null)===0,'ungültige Werte ergeben kein Limit');
ok(M.isBossStage({waves:[mob]})===false&&M.isBossStage({waves:[mob,boss]})===true,'Boss-Erkennung über die Wellen');

/* 2) Tempo-Bonus statt Restrunden */
ok(M.speedLeft(1,8)===8&&M.speedLeft(8,8)===1&&M.speedLeft(9,8)===0&&M.speedLeft(200,8)===0,'Tempo-Bonus fällt bis 0 und wird nie negativ');
for(let t=1;t<300;t++)ok(M.speedLeft(t+1,6)<=M.speedLeft(t,6),'Tempo-Bonus fällt nicht steigend (Runde '+t+')');
ok(M.GIANT.par===8&&M.HUNT.par===6,'Richtzahlen: Großjagd 8, Bestienjagd 6 (wie die alten Limits)');
ok(!('turns' in M.WB)&&!('turns' in M.GIANT),'keine Rundenzahl mehr in den Weltboss- und Großjagd-Daten');
const b0={dmg:100000,sparks:3,chain:8,alive:4,killed:true};
ok(M.giantScore({...b0,turnsLeft:M.speedLeft(3,M.GIANT.par)})>M.giantScore({...b0,turnsLeft:M.speedLeft(30,M.GIANT.par)}),'schneller Sieg gibt mehr Punkte');
ok(M.giantScore({...b0,turnsLeft:M.speedLeft(500,M.GIANT.par)})===M.giantScore({...b0,turnsLeft:0}),'sehr langer Kampf: Sieg zählt trotzdem voll, nur ohne Tempo-Bonus');

/* 3) Quelltext: nur turnCap entscheidet, Bossmodi setzen kein Limit, Zeichner bleibt sauber */
const G=src('game.js'),ME=src('meta.js');
ok(/sd\.capN=MODES\.turnCap\(d\)/.test(G),'startBattle rechnet das Limit einmal über MODES.turnCap');
ok(/if\(sd\.capN&&turn>sd\.capN\)return timeUp\(\)/.test(G),'Rundenende prüft nur sd.capN');
ok(!/sd\.turnLimit/.test(G),'game.js liest sd.turnLimit nirgends direkt');
ok(!/turnLimit/.test(ME),'meta.js setzt für keinen Modus ein Rundenlimit');
for(const k of['runWB','runGiant','runHunt']){const m=ME.match(new RegExp('function '+k+'\\([^]*?startBattle\\(sd\\)'));ok(m&&/retreat:true/.test(m[0]),k+': Rückzug wertet den Schaden');ok(m&&/sd\.endModal=/.test(m[0]),k+': Ende ohne Sieg hat ein Ergebnisfenster')}
{const i=G.indexOf('function drawBattle('),j=G.indexOf('\nfunction ',i+10),d=i>=0&&j>i?G.slice(i,j):'';ok(d.length>1000&&!/capN|turnCap|timeUp/.test(d),'Zeichner kennt kein Limit')}

console.log(n+' Prüfungen, '+bad+' Fehler (ohne Browser)');

/* 4) Echte lange Bosskämpfe im Browser */
if(!PORT){process.exit(bad?1:0)}
const RUNDEN=+(process.env.RUNDEN||30),PAR=+(process.env.PARALLEL||3);
const {chromium,devices}=require('playwright');
async function fight(b,mode,end){
  const c=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const pg=await c.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  const cdp=await c.newCDPSession(pg);await cdp.send('HeapProfiler.enable');const heapMB=async()=>{await cdp.send('HeapProfiler.collectGarbage');const u=await cdp.send('Runtime.getHeapUsage');return Math.round(u.usedSize/1048576*10)/10};
  await pg.clock.install();await pg.goto('http://localhost:'+PORT+'/index.html');await pg.clock.runFor(1500);
  await pg.evaluate(mode=>{const S=__ae.save,H=__ae.HEROES;try{if(!document.getElementById('story').hidden)endStory()}catch(e){}closeModal();
    const pick=H.filter(h=>h.r>=4&&!h.cat).slice(0,5);S.owned={};pick.forEach((h,i)=>S.owned[h.id]={lv:60,xp:0,aw:1,at:i,ev:1,kl:1,eq:[]});S.team=pick.map(h=>h.id);S.cleared=300;
    S.login={day:1,last:today()};S.tut=new Proxy({},{get:()=>1});S.seen.intro=1;for(let i=0;i<40;i++){S.seen['r'+i+'.in']=1;S.seen['r'+i+'.boss']=1}S.dun={};S.opt.auto=true;S.opt.spd=2;S.opt.q=2;
    /* Niemand fällt von allein: beide Seiten haben riesige Lebenspunkte */
    window.__tough=()=>{for(const u of heroes){if(u.mhp<1e11){u.mhp=1e12;u.hp=1e12}}for(const f of foes){if(f.mhp<1e11){f.mhp=1e12;f.hp=1e12}}};
    const R={wb:()=>runWB('normal'),giant:()=>runGiant(),hunt:()=>runHunt(),main:()=>startStage(PER*3),trial:()=>runTrial(0),
      mob:()=>{const sd=customStage({L:40,el:'glut',kind:'test',title:'Test ohne Boss',n:1,waves:[[{t:'slime',el:'glut'}]],extra:{turnLimit:4}});startBattle(sd)}};
    R[mode]();try{if(foes.length)__tough()}catch(e){}},mode);
  const sizes=()=>pg.evaluate(()=>({turn,phase,fx:fx.length,parts:parts.length,tw:tw.length,orbs:orbs.length,foes:foes.length,
    st:heroes.concat(foes).reduce((a,u)=>a+Object.keys(u.st||{}).length+Object.keys(u.sp||{}).length,0),slots:heroes.concat(foes).reduce((a,u)=>a+((u.fx&&u.fx.length)||0),0),
    wave:document.getElementById('wave').textContent})).then(async o=>(o.heap=await heapMB(),o));
  let early=null,mid=null,last=null;
  for(let i=0;i<4000;i++){await pg.clock.runFor(2000);await pg.evaluate(()=>{closeModal&&document.getElementById('modal').hidden===false&&phase!=='end'&&closeModal();if(typeof __tough==='function'&&phase!=='end')__tough()});
    last=await sizes();if(last.phase==='end')break;if(!early&&last.turn>=5)early=last;if(!mid&&last.turn>=Math.floor(RUNDEN/2))mid=last;if(mode==='mob'?last.turn>6:last.turn>=RUNDEN)break}
  const long=last;
  /* Kampf beenden: Boss besiegt, Team gefallen oder Rückzug */
  let fin=null;
  if(end==='win')await pg.evaluate(()=>{for(const f of foes){f.hp=1;f.mhp=1e12}});
  if(end==='lose')await pg.evaluate(()=>{for(const f of foes){f.atk=1e15}for(const u of heroes){u.mhp=10;u.hp=1;u.guard=0}window.__tough=null});
  if(end==='flee')await pg.evaluate(()=>{document.getElementById('flee').click()});
  if(end==='flee'){await pg.clock.runFor(300);await pg.evaluate(()=>document.querySelector('#modal [data-a="y"]').click())}
  if(end==='win')await pg.evaluate(()=>{window.__tough=null});
  for(let i=0;i<240&&!fin;i++){if(end==='win')await pg.evaluate(()=>{for(const f of foes)if(!f.dead&&f.hp>1)f.hp=1});await pg.clock.runFor(1000);fin=await pg.evaluate(()=>phase==='end'&&!document.getElementById('modal').hidden?document.querySelector('#modal h2').textContent:null)}
  await c.close();return{long,early,mid,fin,errs}}
(async()=>{const b=await chromium.launch();
  const cases=process.env.NUR==='mob'?[]:[['wb','flee'],['wb','lose'],['giant','win'],['hunt','flee'],['main','win'],['trial','lose']],res=[];
  for(let i=0;i<cases.length;i+=PAR)res.push(...await Promise.all(cases.slice(i,i+PAR).map(([m,e])=>fight(b,m,e))));
  for(let k=0;k<cases.length;k++){const [m,e]=cases[k],r=res[k],L=r.long;
    ok(r.errs.length===0,m+': keine Seitenfehler '+r.errs.slice(0,2).join(' | '));
    ok(L&&L.phase!=='end'&&L.turn>=RUNDEN,m+`: läuft nach ${L&&L.turn} Runden weiter (kein Abbruch durch ein Limit)`);
    ok(r.fin!==null,m+': endet erst durch '+e+' – Fenster „'+r.fin+'“');
    if(m==='wb'||m==='giant'||m==='hunt')ok(L&&/Kein Rundenlimit/.test(L.wave),m+': Anzeige „Kein Rundenlimit“ statt Rundenzähler');
    /* Nichts wächst mit der Rundenzahl */
    const E=r.early||L,Mi=r.mid||L;
    ok(L.st<=E.st+12&&L.slots<=Math.max(E.slots,Mi.slots)+6,m+`: Status und Effekt-Plätze wachsen nicht (${E.st}/${E.slots} → ${L.st}/${L.slots})`);
    ok(L.foes<=4&&L.tw<200&&L.orbs<200,m+`: Gegner, Tweens und Kristalle begrenzt (${L.foes}/${L.tw}/${L.orbs})`);
    ok(!L.heap||L.heap<=Math.max(E.heap,Mi.heap)+40,m+`: Speicher bleibt stabil (${E.heap} → ${Mi.heap} → ${L.heap} MB)`);
    console.log(m.padEnd(6),'Runde',L.turn,'Ende:',r.fin,'| Status/Plätze',E.st+'/'+E.slots,'→',L.st+'/'+L.slots,'| Heap',E.heap,'→',L.heap,'MB |',L.wave)}
  /* Kampf ohne Boss mit Limit: bleibt wie vorgesehen */
  const r=await fight(b,'mob',null);
  ok(r.long&&r.long.phase==='end'&&r.long.turn===5&&r.fin==='Niederlage','Kampf ohne Boss mit Limit 4 endet weiterhin durch das Limit nach Runde 4 (Runde '+(r.long&&r.long.turn)+', „'+r.fin+'“)');
  ok(r.errs.length===0,'mob: keine Seitenfehler');
  console.log('mob    Ende in Runde',r.long&&r.long.turn,'„'+r.fin+'“ | Anzeige',r.long&&r.long.wave);
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
