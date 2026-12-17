/* Tests für Klassen-Relikte und Resonanz (Patch 4.27, CLAUDE.md §77).
   Aufruf: node tests/relikte.js <www> [Port]
   Ohne Port: Daten, Auslösung Kunst → Meister → Ultra, Ladungen, Deckel, Resonanz, Drops, Quelltext (Trennung, keine Zeichenroutine, kein Frame-Loop).
   Mit Port (Server auf <www>, Playwright): echter Kampf je Rolle (alle zehn Relikte wirken wie beschrieben), Resonanz, falsche Rolle, Auswahl-Fenster, alter Spielstand. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const raw=f=>fs.readFileSync(path.join(W,f),'utf8'),src=f=>raw(f).replace(/\/\*[\s\S]*?\*\//g,'');
const ctx={};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','relics.js','gear.js'])vm.runInContext(raw(f)+'\n',ctx,{filename:f});
vm.runInContext('this.RELIC=RELIC;this.GEAR=GEAR;this.ITEMS=ITEMS',ctx);
const R=ctx.RELIC,G=ctx.GEAR,I=ctx.ITEMS;
const ROLES=['tank','atk','bal','mag','spd','hex','alc','flu','ber','aby'];

/* ── Rollen und Teile ── */
const rosterRoles=[...raw('roster.js').matchAll(/role:'(\w+)'/g)].map(m=>m[1]);
ok(R.ROLES.join()===ROLES.join(),'zehn Relikte, je eines für tank, atk, bal, mag, spd, hex, alc, flu, ber, aby');
ok(ROLES.every(r=>rosterRoles.includes(r)),'jede Relikt-Rolle gibt es im Roster ('+[...new Set(rosterRoles)].join(',')+')');
ok(Object.isFrozen(R)&&Object.isFrozen(R.TAB)&&ROLES.every(r=>Object.isFrozen(R.TAB[r])&&Object.isFrozen(R.TAB[r].art)),'Tabelle ist eingefroren');
ok(ROLES.every(r=>I['rl_'+r]&&I['rl_'+r].g===1&&G.NEW['rl_'+r]&&G.NEW['rl_'+r].cls===r&&G.isNew('rl_'+r)),'jede Rolle hat ein Teil rl_<rolle> in ITEMS und GEAR.NEW (neues Teil)');
ok(new Set(ROLES.map(r=>R.TAB[r].n)).size===ROLES.length,'zehn verschiedene Namen: '+ROLES.map(r=>R.TAB[r].n).join(', '));
const sig=r=>['art','ms','ult'].map(k=>R.TAB[r][k].map(e=>e.slice(0,2).join(':')).join('+')).join('|');
ok(new Set(ROLES.map(sig)).size===ROLES.length,'zehn verschiedene Wirkungsketten (jede Rolle hat eine eigene Identität)');
ok(ROLES.every(r=>['art','ms','ult'].every(k=>R.TAB[r][k].length>=1)),'jede Rolle hat Wirkungen bei Kunst, Meisterkunst und Ultra');
ok(R.clsOf('rl_tank')==='tank'&&R.clsOf('rl_xxx')===null&&R.clsOf('atk')===null&&R.clsOf(null)===null&&R.isRelic('rl_ber')&&!R.isRelic('heal'),'clsOf/isRelic erkennen nur Relikte');
{let mx=0,all=true;for(const r of ROLES)for(let rk=1;rk<=14;rk++){const it=G.make('rl_'+r,rk,100,5);mx=Math.max(mx,it.v);if(!(it.v>0&&it.v<=60&&it.t==='rl_'+r&&it.n.length>4))all=false}
  ok(all&&mx<=60,'Teile aller Stufen 1–14: Wert zwischen 1 und 60 % (höchster '+mx+' %)');
  ok(G.make('rl_tank',14,200,1).v>G.make('rl_tank',3,1,1).v,'höhere Stufe und Fundstufe geben ein stärkeres Relikt');}
ok(/Aegis-Siegel/.test(G.make('rl_tank',5,10,1).n)&&/Kriegsbanner/.test(G.make('rl_atk',5,10,1).n),'Namen enthalten das Relikt');
ok(/Tank/.test(G.desc(G.make('rl_tank',5,10,1)))&&/Kunst:/.test(G.desc(G.make('rl_tank',5,10,1)))&&/Ultra:/.test(G.desc(G.make('rl_tank',5,10,1)))&&/Resonanz/.test(G.desc(G.make('rl_tank',5,10,1))),'Beschreibung nennt Rolle, Kunst, Ultra und Resonanz');
ok(/^Relikt Tank \+\d+ %$/.test(G.short(G.make('rl_tank',5,10,1))),'Kurztext „Relikt Tank +n %“');
{const b=G.bonus([G.make('rl_tank',5,50,1),G.make('rl_atk',5,50,2)],'glut');ok(Object.values(b).every(v=>v===0),'Relikte geben keine Werte-Boni (nur Kampf-Trigger)')}
ok(G.migrate([G.make('rl_hex',5,10,3),{t:'rl_nope',r:2,L:1,v:3},{t:'rl_flu',r:99,L:'x',v:'y'}]).length===2,'migrate behält gültige Relikte, wirft unbekannte weg und repariert kaputte');
{const rnd=(()=>{let s=12345;return()=>(s=(s*1664525+1013904223)>>>0)/4294967296})();let rel=0,tot=0,low=0;
  for(let i=0;i<4000;i++){const t=G.rollType(2,rnd);if(R.isRelic(t))low++}
  for(let i=0;i<8000;i++){const t=G.rollType(6,rnd);tot++;if(R.isRelic(t))rel++}
  ok(low===0,'unter Stufe 3 fallen keine Relikte');ok(rel/tot>.08&&rel/tot<.35,'ab Stufe 3 sind Relikte ein Teil der Beute, aber nicht die Mehrheit ('+(rel/tot*100).toFixed(1)+' %)')}
/* ── Auslösung ── */
const rel=(role,v)=>({cls:role,v:v==null?30:v,n:R.TAB[role].n});
for(const r of ROLES){const a=R.cast(rel(r),'art',0,0),m=R.cast(rel(r),'ms',1,0),u=R.cast(rel(r),'ult',3,0);
  ok(a.list.length&&m.list.length&&u.list.length,r+': Kunst, Meisterkunst und Ultra lösen Wirkungen aus');
  ok(a.ch===1&&m.ch===2&&u.ch===0,r+': Ladungen Kunst 0→1, Meister 1→2, Ultra →0');}
{const t=rel('tank');ok(R.cast(t,'art',0,0).f===R.cast(t,'art',3,0).f,'Kunst ist unabhängig von Ladungen (Aufbau)');
 ok(R.cast(t,'ms',3,0).f>R.cast(t,'ms',0,0).f&&R.cast(t,'ult',3,0).f>R.cast(t,'ult',0,0).f,'Meisterkunst und Ultra werden mit Ladungen stärker (Verstärkung, Nachbrenner)');
 ok(R.cast(t,'ms',1,0).f>R.cast(t,'art',0,0).f,'nach einer Kunst (1 Ladung) ist die Meisterkunst stärker als die Kunst');
 ok(R.cast(rel('tank',50),'art',0,0).f>R.cast(rel('tank',10),'art',0,0).f,'ein stärkeres Relikt gibt einen größeren Faktor');
 ok(R.cast(t,'art',0,2).f>R.cast(t,'art',0,0).f&&R.cast(t,'art',0,2).f===R.cast(t,'art',0,0).f*1.5,'Resonanz Stufe 2 gibt ×1,5');
 let c=0,seq=[];for(const k of['art','art','art','art','ms','ult']){const x=R.cast(t,k,c,0);c=x.ch;seq.push(c)}
 ok(seq.join()==='1,2,3,3,3,0','Ladungen: 1, 2, 3, bleiben bei höchstens 3, Ultra setzt zurück ('+seq+')');}
{let okc=true,okf=true;for(const r of ROLES)for(const k of['art','ms','ult'])for(const v of[0,60,999,NaN,-5])for(const c of[0,3,99,-2,NaN])for(const rs of[0,2,9,-1]){const x=R.cast(rel(r,v),k,c,rs);
    if(!(x.f<=R.CAPF&&x.ch>=0&&x.ch<=3))okf=false;
    for(const e of x.list){const cap=R.CAP;if((e.k==='heal'&&!(e.v<=cap.heal))||(e.k==='gauge'&&!(e.v<=cap.gauge))||(e.k==='burst'&&!(e.v<=cap.burst))||(e.k==='fx'&&!(e.v<=cap.fx))||(e.k==='shld'&&!(e.n>=1&&e.n<=cap.shld))||(e.k==='curse'&&!(e.n>=1&&e.n<=cap.curse))||(e.k==='status'&&!(e.n>=1&&e.n<=cap.status)))okc=false;
      for(const q of['v','n'])if(q in e&&!Number.isFinite(e[q]))okc=false}}
  ok(okf,'Faktor höchstens '+R.CAPF+' und Ladungen 0..3 bei allen Eingaben, auch kaputten');ok(okc,'jede Wirkung bleibt unter ihrem Deckel, nie NaN (alle Rollen, Arten, Werte, Ladungen, Resonanz)')}
ok(R.cast(null,'art',0,0).list.length===0&&R.cast(rel('tank'),'xyz',0,0).list.length===0&&R.cast({cls:'nope',v:5},'art',0,0).list.length===0,'ungültiges Relikt oder ungültige Art: keine Wirkung, kein Fehler');
/* ── Relikt eines Helden ── */
{const t1=G.make('rl_tank',3,10,1),t2=G.make('rl_tank',9,100,2),a1=G.make('rl_atk',9,100,3);
 ok(R.pick([t1,a1],'tank').v===t1.v&&R.pick([t1,t2],'tank').v===t2.v,'pick: nimmt das beste passende Relikt');
 ok(R.pick([a1,null],'tank')===null&&R.pick([],'tank')===null&&R.pick(null,'tank')===null&&R.pick([t1],'nope')===null,'pick: Relikt einer anderen Rolle, leer, fehlend oder unbekannte Rolle gibt null');
 ok(R.pick([null,t1],'tank').cls==='tank','pick: Lücken in der Liste stören nicht')}
/* ── Resonanz ── */
{const u=(role,dead,has)=>({role,dead:!!dead,rl:has===false?null:{v:10}});
 ok(R.resonance([u('tank'),u('tank')]).tank===1&&R.resonance([u('tank'),u('tank'),u('tank')]).tank===2,'Resonanz: 2 Helden derselben Rolle = Stufe 1, 3 = Stufe 2');
 ok(R.resonance([u('tank'),u('tank'),u('tank'),u('tank'),u('tank')]).tank===R.RES.max,'Resonanz: höchstens Stufe '+R.RES.max+' auch bei 5 Helden');
 ok(R.resonance([u('tank')]).tank===0&&R.resonance([u('tank'),u('atk')]).tank===0,'Resonanz: einer allein oder verschiedene Rollen geben nichts');
 ok(R.resonance([u('tank'),u('tank',true)]).tank===0&&R.resonance([u('tank'),u('tank',false,false)]).tank===0,'Resonanz: gefallene Helden und Helden ohne Relikt zählen nicht');
 ok(R.resonance([u('tank'),u('tank'),u('atk'),u('atk')]).atk===1&&R.resonance([u('tank'),u('tank'),u('atk'),u('atk')]).tank===1,'Resonanz gilt je Rolle getrennt');
 ok(R.resMul(0)===1&&R.resMul(1)===1.25&&R.resMul(2)===1.5&&R.resMul(9)===1.5&&R.resMul(-3)===1,'resMul: 1, 1,25, 1,5 und gedeckelt');
 ok(R.RES.start>0&&R.RES.start*R.RES.max<=20,'Start-Kunstleiste durch Resonanz bleibt klein')}
/* ── Trennung und Quelltext ── */
const lg=src('relics.js');
ok(!/document|localStorage|window\.|\bsave\b|store\(|innerHTML|getContext|setTimeout|Math\.random|requestAnimationFrame/.test(lg),'relics.js ist reine Logik (kein DOM, kein Spielstand, kein Zufall, kein Zeichnen)');
const game=src('game.js'),gear=src('gear.js'),html=raw('index.html');
ok(/function relicCast\(h,kind\)\{if\(!h\.rl\|\|h\.dead\)return;const R=RELIC\.cast\(/.test(game),'game.js: relicCast holt die Wirkungen aus RELIC.cast');
ok((game.match(/relicCast\(/g)||[]).length===3,'relicCast wird nur an zwei Stellen aufgerufen (nach Kunst/Meisterkunst und nach der Ultra), sonst nirgends (auch nicht im Frame-Loop)');
ok(/relicCast\(h,ms\?'ms':'art'\)/.test(game)&&/relicCast\(h,'ult'\)/.test(game),'Aufrufe: doArt (Kunst oder Meisterkunst) und doUlt');
ok(/RELIC\.pick\(/.test(game)&&/RELIC\.resonance\(heroes\)/.test(game),'makeHeroes: Relikt und Resonanz');
ok(!/RELIC\./.test(src('draw.js'))&&!/RELIC\./.test(src('vfx.js')),'die Zeichenschicht kennt RELIC nicht');
ok(/RELIC\.gearEntries\(\)/.test(gear)&&/RELIC\.gens\(\)/.test(gear)&&/RELIC\.caps\(\)/.test(gear),'gear.js nimmt die Relikte aus RELIC (keine zweite Tabelle)');
ok(html.indexOf('relics.js')>0&&html.indexOf('relics.js')<html.indexOf('gear.js'),'Skriptreihenfolge: relics.js vor gear.js');

if(!PORT){console.log(`Klassen-Relikte (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const mk=async(w,h)=>{const pg=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);return pg};
  const pg=await mk(412,915);
  await pg.evaluate(()=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});S.seen=S.seen||{};S.seen['r0.in']=1;S.cleared=60});
  const heroOf=(role)=>pg.evaluate(r=>{const h=HEROES.find(x=>x.role===r&&!(typeof SND!=='undefined'&&SND.isSonder(x)));return h?h.id:null},role);
  const setup=(ids,relRole)=>pg.evaluate(([ids,relRole])=>{closeModal();const S=__ae.save;S.team=ids.slice();ids.forEach((id,i)=>{const rr=Array.isArray(relRole)?relRole[i]:relRole;const o=S.owned[id]||(S.owned[id]={lv:30,xp:0,aw:0,at:++S.n});o.lv=30;o.eq=[null,null];if(rr){const it=GEAR.make('rl_'+rr,5,60,++S.iu);S.items.push(it);o.eq=[it.u,null]}});runFestBoss(0)},[ids,relRole]);
  const leave=()=>pg.evaluate(()=>{bseq++;phase='idle';show('vAdv')});
  for(const role of ROLES){
    const id=await heroOf(role);ok(id!=null,role+': es gibt einen Helden dieser Rolle');if(id==null)continue;
    await setup([id],role);await pg.waitForTimeout(1700);
    const res=await pg.evaluate(async()=>{const h=heroes[0],out={rl:h.rl&&h.rl.cls,role:h.role,rc0:h.rc,steps:[]};
      for(const kind of['art','ms','ult']){
        const hs=alive(heroes),fs=alive(foes);hs.forEach(u=>{u.hp=Math.ceil(u.mhp*.5);u.gauge=0;u.st={};u.fx=null});fs.forEach(f=>{f.st={};f.cs=0});h.hp=Math.ceil(h.mhp*.5);
        const fhp=fs.map(f=>f.hp),pre=RELIC.cast(h.rl,kind,h.rc|0,h.rres|0);
        relicCast(h,kind);
        const chk=pre.list.map(e=>{const l=e.to==='self'?[h]:e.to==='team'?alive(heroes):e.to==='low'?[h]:e.to==='foeT'||e.to==='foeAll'||e.to==='foeLow'?foes:[];let okE=false;
          if(e.k==='shld'||e.k==='kont')okE=alive(heroes).some(u=>u.st[e.k]>0);
          else if(e.k==='cleanse')okE=true;
          else if(e.k==='heal')okE=alive(heroes).some(u=>u.hp>Math.ceil(u.mhp*.5));
          else if(e.k==='gauge')okE=alive(heroes).some(u=>u.gauge>0);
          else if(e.k==='fx')okE=alive(heroes).some(u=>u.fx&&u.fx.some(s=>s.id==='rel|'+e.stat));
          else if(e.k==='burst')okE=foes.some((f,i)=>f.hp<fhp[i]||f.dead);
          else if(e.k==='curse')okE=foes.some(f=>f.cs>=1||f.dead);
          else if(e.k==='status')okE=foes.some(f=>f.st[e.st]>0||f.dead);
          return{k:e.k,to:e.to,ok:okE}});
        out.steps.push({kind,rc:h.rc,chk,dead:foes.every(f=>f.dead)});
        if(foes.every(f=>f.dead))break}
      return out});
    ok(res.rl===role&&res.role===role&&res.rc0===0,role+': Relikt wird dem Helden im Kampf zugeordnet ('+JSON.stringify([res.rl,res.role,res.rc0])+')');
    for(const s of res.steps)ok(s.chk.length>0&&s.chk.every(c=>c.ok),role+' '+s.kind+': alle Wirkungen sind im Kampf angekommen ('+s.chk.map(c=>c.k+(c.ok?'✓':'✗')).join(' ')+')');
    ok(res.steps.length===0||res.steps[0].rc===1,role+': nach der Kunst steht eine Ladung');
    await leave();await pg.waitForTimeout(150)}
  /* falsche Rolle: kein Relikt */
  {const tid=await heroOf('tank'),aid=await heroOf('atk');await setup([aid],'tank');await pg.waitForTimeout(1700);
   ok(await pg.evaluate(()=>heroes[0].rl===null),'Tank-Relikt bei einem Krieger: wirkt nicht (rl = null)');
   ok(await pg.evaluate(()=>{const h=heroes[0],g=h.gauge;relicCast(h,'art');return h.gauge===g&&!(h.rc>0)}),'… und löst auch nichts aus');await leave();
   /* Resonanz */
   const t2=await pg.evaluate(()=>HEROES.filter(x=>x.role==='tank'&&!(typeof SND!=='undefined'&&SND.isSonder(x))).slice(0,3).map(x=>x.id));
   ok(t2.length>=3,'mindestens drei Tank-Helden vorhanden');
   await setup(t2.slice(0,2),'tank');await pg.waitForTimeout(1700);
   let rs=await pg.evaluate(()=>heroes.map(h=>({r:h.rres,g:h.gauge,rl:!!h.rl})));ok(rs.every(x=>x.rl&&x.r===1&&x.g>=R.RES.start),'zwei Tanks mit Relikt: Resonanz Stufe 1 und Start-Kunstleiste ('+JSON.stringify(rs)+')');await leave();
   await setup(t2,'tank');await pg.waitForTimeout(1700);
   rs=await pg.evaluate(()=>heroes.map(h=>h.rres));ok(rs.every(x=>x===2),'drei Tanks mit Relikt: Resonanz Stufe 2 ('+rs+')');
   ok(await pg.evaluate(()=>{const h=heroes[0];h.rc=0;const f1=RELIC.cast(h.rl,'art',0,h.rres).f,f0=RELIC.cast(h.rl,'art',0,0).f;return f1>f0}),'Resonanz erhöht den Faktor im Kampf');await leave();
   await setup([t2[0],t2[1],aid],['tank',null,'tank']);await pg.waitForTimeout(1700);
   rs=await pg.evaluate(()=>heroes.map(h=>({role:h.role,r:h.rres,rl:!!h.rl})));ok(rs.filter(x=>x.rl).length===1&&rs.every(x=>x.r===0),'nur ein Tank mit passendem Relikt (das zweite Relikt am Krieger zählt nicht): keine Resonanz ('+JSON.stringify(rs)+')');await leave();
   /* Auswahlfenster */
   const txt=await pg.evaluate(([aid])=>{const S=__ae.save,h=HEROES[aid],o=S.owned[aid];o.eq=[null,null];const a=GEAR.make('rl_atk',5,60,++S.iu),t=GEAR.make('rl_tank',5,60,++S.iu);S.items.push(a,t);equipPick(h,0);return document.getElementById('sheet').innerText},[aid]);
   ok(/passt zu dieser Rolle/.test(txt)&&/wirkt nur bei Tank/.test(txt),'Auswahlfenster: „passt zu dieser Rolle“ und „wirkt nur bei Tank“');
   ok(await pg.evaluate(()=>{const l=[...document.querySelectorAll('#sheet .ilist > *')].map(x=>x.innerText);const i1=l.findIndex(t=>/passt zu dieser Rolle/.test(t)),i2=l.findIndex(t=>/wirkt nur bei/.test(t));return i1>=0&&i2>i1}),'passendes Relikt steht vor dem falschen');
   await pg.evaluate(()=>closeModal())}
  /* alter Spielstand ohne Relikte, keine Fehler */
  await setup([await heroOf('tank')],null);await pg.waitForTimeout(1700);
  ok(await pg.evaluate(()=>{const h=heroes[0];relicCast(h,'art');relicCast(h,'ms');relicCast(h,'ult');return h.rl===null&&!(h.rc>0)}),'Spielstand ohne Relikt: nichts passiert, keine Fehler');await leave();
  ok(pg.errs.length===0,'keine Skriptfehler: '+pg.errs.join('|'));
  await b.close();console.log(`Klassen-Relikte: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
