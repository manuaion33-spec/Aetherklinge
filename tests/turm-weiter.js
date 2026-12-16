/* Test: Endloser Turm „Ab Stufe X“ läuft nach dem 1. Kampf auf X+1, X+2 … weiter (Patch 4.35). Siehe CLAUDE.md §86.
   Aufruf: node tests/turm-weiter.js <www> [Port]   (ohne Port: Regeln und Quelltext; mit Port: echte Kämpfe im Browser) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const M=rd('meta.js'),T=rd('tower.js');
console.log('1) Regeln und Quelltext');
const ctx={console,Math};vm.createContext(ctx);vm.runInContext(T+';globalThis.TW=TOWER',ctx);const W=ctx.TW;
const st=b=>({best:b});
ok(W.canStart(st(45),11)&&!W.canStart(st(45),12),'Einstieg: 11 ja (Checkpoint), 12 nein (Ausgangslage des Fehlers)');
ok(W.canGo(st(45),12)&&W.canGo(st(45),13)&&W.canGo(st(45),46)&&W.canGo(st(45),1),'Weiterlaufen: jede Etage bis best+1 erlaubt');
ok(!W.canGo(st(45),47)&&!W.canGo(st(45),200),'nie über die nächste unerreichte Etage hinaus (kein Überspringen)');
ok(W.canGo(st(0),1)&&!W.canGo(st(0),2),'neuer Spielstand: nur Etage 1');
ok(W.canGo(st(45),0)&&W.canGo(st(45),NaN),'ungültige Zahl wird zu Etage 1');
ok(/function runTower\(F,cont(,from)?\)/.test(M)&&/cont&&TOWER\.canGo\(T,F\)/.test(M),'runTower nimmt den Lauf-Schalter und prüft canGo');
ok(/R\.next=\(\)=>runTower\(F\+1,true\)/.test(M)&&/sd\.again=\(\)=>runTower\(F,true\)/.test(M),'„Nächste Etage“ und „Nochmal“ laufen im Lauf');
ok(/runTower\(\+b\.dataset\.f\)/.test(rd('towerview.js')),'Einstieg „Ab Stufe X“ bleibt an die Einstiegsliste gebunden (ohne Lauf-Schalter)');
if(!PORT){console.log(`\nTurm-Weiterlaufen (Quelltext): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const c=await b.newContext({viewport:{width:360,height:640}});const pg=await c.newPage();pg.errs=[];pg.on('pageerror',x=>pg.errs.push(x.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT);
  console.log('2) Echter Lauf');
  const fl=()=>pg.evaluate(()=>{const m=/Etage (\d+)/.exec(sd.title||'');return{F:m?+m[1]:-1,best:__ae.save.twr.best}});
  const win=()=>pg.evaluate(async()=>{const R={gems:0,gold:0,xp:0,items:[],ess:{},star:0,book:0,lines:[]};sd.win(R);if(R.next){const nx=R.next;closeModal();nx()}return !!R.next});
  await pg.evaluate(()=>{const T=__ae.save.twr;T.best=45;closeModal();runTower(11)});await pg.waitForTimeout(900);
  let r=await fl();ok(r.F===11&&r.best===45,'Start „Ab Stufe 11“: Etage 11, Rekord 45 ('+JSON.stringify(r)+')');
  for(const want of [12,13,14]){await win();await pg.waitForTimeout(700);r=await fl();ok(r.F===want&&r.best===45,'nach dem Sieg geht es auf Etage '+want+', nicht auf 46 (jetzt '+r.F+', Rekord '+r.best+')')}
  /* Nochmal auf einer Nicht-Einstiegs-Etage */
  await pg.evaluate(()=>{sd.again()});await pg.waitForTimeout(700);r=await fl();ok(r.F===14,'„Nochmal“ bleibt auf Etage 14 ('+r.F+')');
  /* Checkpoint im Lauf: Etage 20 → Fenster → Weiter 21 */
  await pg.evaluate(()=>{const T=__ae.save.twr;T.best=45;closeModal();runTower(11)});await pg.waitForTimeout(700);
  for(let i=11;i<20;i++){await win();await pg.waitForTimeout(500)}
  r=await fl();ok(r.F===20,'bis zum Checkpoint 20 gelaufen ('+r.F+')');
  await pg.evaluate(()=>{const R={gems:0,gold:0,xp:0,items:[],ess:{},star:0,book:0,lines:[]};sd.win(R);R.next()});await pg.waitForTimeout(500);
  await pg.evaluate(()=>{closeModal();runTower(21)});await pg.waitForTimeout(700);r=await fl();ok(r.F===21&&r.best===45,'nach dem Checkpoint geht es mit 21 weiter ('+r.F+')');
  /* Rekord wird nur beim Überschreiten angehoben */
  await pg.evaluate(()=>{const T=__ae.save.twr;T.best=11;closeModal();runTower(12)});await pg.waitForTimeout(700);
  await win();await pg.waitForTimeout(700);r=await fl();ok(r.F===13&&r.best===12,'Neue Etage 12 bezwungen: Rekord 12, weiter auf 13 (F='+r.F+', best='+r.best+')');
  await win();await pg.waitForTimeout(700);r=await fl();ok(r.F===14&&r.best===13,'und weiter auf 14, Rekord 13 (F='+r.F+', best='+r.best+')');
  /* Rücksprung/Überspringen verhindert */
  await pg.evaluate(()=>{const T=__ae.save.twr;T.best=20;closeModal();runTower(90)});await pg.waitForTimeout(700);r=await fl();ok(r.F===21,'Etage 90 ohne Freischaltung wird nicht geöffnet, es bleibt bei best+1 ('+r.F+')');
  ok(pg.errs.length===0,'keine Konsolenfehler'+(pg.errs.length?': '+pg.errs.slice(0,3).join(' | '):''));
  await b.close();console.log(`\nTurm-Weiterlaufen: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
