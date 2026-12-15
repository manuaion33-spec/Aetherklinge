/* Tests für Team- & Item-Loadouts (Patch 4.28, CLAUDE.md §78).
   Aufruf: node tests/loadouts.js <www> [Port]
   Ohne Port: Bereinigung, Speichern/Laden, fehlende Helden/Items/Talismane, Übernahme von anderen Helden, Spielstand-Kompatibilität, Quelltext.
   Mit Port (Server auf <www>, Playwright): Fenster, Speichern, Laden, Überschreiben/Löschen mit zweitem Tipp, Relikte, fehlende Teile, 360×640. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const raw=f=>fs.readFileSync(path.join(W,f),'utf8'),src=f=>raw(f).replace(/\/\*[\s\S]*?\*\//g,'');
const ctx={};vm.createContext(ctx);vm.runInContext(raw('loadouts.js')+'\nthis.LOAD=LOAD',ctx,{filename:'loadouts.js'});
const L=ctx.LOAD,J=o=>JSON.parse(JSON.stringify(o));
const mk=()=>({team:[1,2,3],owned:{1:{eq:[10,11],tal:20},2:{eq:[12,null],tal:null},3:{eq:[null,null]},4:{eq:[13,null]},5:{eq:[null,null],tal:21},6:{}},
  items:[10,11,12,13,14].map(u=>({u})),tals:[{u:20},{u:21}]});

/* ── Bereinigung und Spielstand ── */
ok(L.SLOTS===8&&L.TEAM_MAX===5,'8 Plätze, höchstens 5 Teamhelden');
let sv={};ok(L.fix(sv).length===8&&sv.loads.every(x=>x===null),'alter Spielstand ohne Feld: 8 leere Plätze');
sv={loads:[{n:'A',team:[1,1,2]},'x',{team:[]},{team:'a'},null,{team:[1,2,3,4,5,6,7],n:'x'.repeat(40)},{team:[1],eq:{1:[3,'z'],bad:[1,1]},tal:{1:'q'}},{team:[1],eq:{1:[null,null]}},{team:[2]}]};
L.fix(sv);ok(sv.loads.length===8,'zu lange Liste wird auf 8 gekürzt');
ok(JSON.stringify(sv.loads[0].team)==='[1,2]','doppelte Helden fallen weg');
ok(sv.loads[1]===null&&sv.loads[2]===null&&sv.loads[3]===null,'Müll und leere Teams werden zu null');
ok(sv.loads[5].team.length===5&&sv.loads[5].n.length===L.NAME_MAX,'Team auf 5 und Name auf '+L.NAME_MAX+' gekürzt');
ok(JSON.stringify(sv.loads[6].eq)==='{"1":[3,null]}'&&JSON.stringify(sv.loads[6].tal)==='{}','ungültige Items und Talismane fallen weg');
ok(JSON.stringify(sv.loads[7].eq)==='{}','leere Ausrüstung wird nicht gemerkt');
ok(L.clean(null)===null&&L.clean({})===null&&L.clean({team:[-1,1.5]})===null,'clean: ungültige Eingaben ergeben null');
const once=J(sv.loads);L.fix(sv);ok(JSON.stringify(sv.loads)===JSON.stringify(once),'fix ist idempotent');

/* ── Speichern ── */
sv=mk();let e=L.snapshot(sv,'Test');
ok(JSON.stringify(e.team)==='[1,2,3]'&&JSON.stringify(e.eq)==='{"1":[10,11],"2":[12,null]}'&&JSON.stringify(e.tal)==='{"1":20}','snapshot: Team, Ausrüstung und Talisman der Teamhelden (Held 4/5 nicht dabei)');
ok(L.put(sv,0,e)&&sv.loads[0].n==='Test','put legt auf Platz 1 ab');
ok(L.put(sv,8,e)===false&&L.put(sv,-1,e)===false&&L.put(sv,3,null)===false,'put: Platz außerhalb oder leerer Eintrag wird abgelehnt');
ok(L.del(sv,0)&&sv.loads[0]===null&&L.del(sv,9)===false,'del leert den Platz');

/* ── Laden ── */
sv=mk();e=L.snapshot(sv,'T');const before=JSON.stringify(sv);L.plan(sv,e);ok(JSON.stringify(sv)===before,'plan verändert den Spielstand nicht');
sv.team=[5,4];sv.owned[1].eq=[null,null];sv.owned[1].tal=null;sv.owned[2].eq=[14,null];
let r=L.apply(sv,e);
ok(r.ok&&JSON.stringify(sv.team)==='[1,2,3]','laden: Team und Anführer (Platz 1) wie gespeichert');
ok(sv.owned[1].eq[0]===10&&sv.owned[1].eq[1]===11&&sv.owned[2].eq[0]===12&&sv.owned[1].tal===20,'laden: Ausrüstung und Talisman wieder angelegt');
ok(r.lostHeroes===0&&r.lostItems===0&&r.lostTals===0&&!r.leaderLost,'laden: nichts fehlt, Bericht leer');
ok(sv.owned[4].eq[0]===13&&sv.owned[5].tal===21,'laden: fremde Helden behalten ihre Teile');
/* Relikte sind gewöhnliche Items */
sv=mk();sv.items.push({u:30,t:'rl_tank'});sv.owned[3].eq=[30,null];e=L.snapshot(sv,'R');sv.owned[3].eq=[null,null];r=L.apply(sv,e);
ok(r.ok&&sv.owned[3].eq[0]===30,'Relikt (rl_*) wird wie jedes Item gemerkt und angelegt');
/* fehlende Helden */
sv=mk();e=L.snapshot(sv,'F');delete sv.owned[1];r=L.apply(sv,e);
ok(r.ok&&JSON.stringify(sv.team)==='[2,3]'&&r.lostHeroes===1&&r.leaderLost,'fehlender Anführer: Rest wird geladen, Platz 1 rückt auf, Hinweis');
ok(sv.owned[2].eq[0]===12,'fehlender Held: übrige Ausrüstung wird trotzdem gesetzt');
sv=mk();e=L.snapshot(sv,'F');sv.owned={6:{}};sv.team=[6];r=L.apply(sv,e);
ok(r.ok===false&&JSON.stringify(sv.team)==='[6]'&&/Keiner/.test(L.report(r)),'kein Held vorhanden: nichts ändert sich, klare Meldung');
ok(L.apply(mk(),null).ok===false,'leerer Platz: laden tut nichts');
/* fehlende Items und Talismane */
sv=mk();e=L.snapshot(sv,'I');sv.items=sv.items.filter(x=>x.u!==11&&x.u!==12);sv.tals=[];sv.owned[1].eq=[null,null];sv.owned[2].eq=[14,null];sv.owned[1].tal=null;r=L.apply(sv,e);
ok(r.ok&&r.lostItems===2&&r.lostTals===1,'verkaufte Teile werden gezählt (2 Items, 1 Talisman)');
ok(sv.owned[1].eq[0]===10&&sv.owned[1].eq[1]===null&&sv.owned[2].eq[0]===14&&sv.owned[1].tal===null,'verkaufte Teile: Platz bleibt unverändert, vorhandene werden gesetzt');
/* Übernahme von anderen Helden */
sv=mk();e=L.snapshot(sv,'M');sv.owned[1].eq=[null,null];sv.owned[4].eq=[10,null];sv.owned[5].tal=20;sv.owned[1].tal=null;r=L.apply(sv,e);
ok(r.moved===1&&sv.owned[4].eq[0]===null&&sv.owned[1].eq[0]===10,'Item von Held außerhalb des Teams wird übernommen und dort frei');
ok(sv.owned[5].tal===null&&sv.owned[1].tal===20,'Talisman wird übernommen, nie doppelt vergeben');
const worn=u=>Object.values(sv.owned).filter(o=>o.eq&&o.eq.includes(u)).length;ok([10,11,12,13].every(u=>worn(u)<=1),'kein Item gleichzeitig bei zwei Helden');
/* Bericht */
ok(/1 gespeicherter Held fehlt/.test(L.report({ok:true,heroes:2,lostHeroes:1,lostItems:0,lostTals:0})),'Bericht nennt fehlende Helden');
ok(/2 Ausrüstungen nicht mehr vorhanden/.test(L.report({ok:true,heroes:3,lostHeroes:0,lostItems:2,lostTals:0})),'Bericht nennt fehlende Ausrüstung');
ok(Object.isFrozen(L),'LOAD ist eingefroren');

/* ── Quelltext ── */
const lg=src('loadouts.js'),lv=src('loadoutview.js'),gm=src('game.js'),ix=raw('index.html');
ok(!/document|localStorage|window\.|\bsave\b|store\(|innerHTML|getContext|setTimeout|Math\.random|requestAnimationFrame/.test(lg),'loadouts.js ist reine Logik (kein DOM, kein Spielstand-Global, kein Zufall)');
ok(!/requestAnimationFrame|setInterval|getContext|drawImage|new Image/.test(lv),'loadoutview.js: kein Frame-Loop, kein Zeichnen, keine Bilder');
ok(/LOAD\.fix\(save\)/.test(gm),'game.js bereinigt save.loads beim Laden des Spielstands');
ok(ix.indexOf('loadouts.js')>0&&ix.indexOf('loadouts.js')<ix.indexOf('game.js')&&ix.indexOf('loadoutview.js')>ix.indexOf('meta.js'),'Skriptreihenfolge: loadouts.js vor game.js, loadoutview.js nach meta.js');
ok(/id="fLoad"/.test(ix),'Knopf „Loadouts“ im Team-Kopf');
ok(!/loads/.test(src('abilities.js'))&&!/LOAD/.test(src('gear.js')),'keine Loadout-Sonderfälle in Fähigkeiten oder Ausrüstung');

if(!PORT){console.log(`Loadouts (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ── Browser ── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();pg.errs=[];pg.on('pageerror',x=>pg.errs.push(x.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(()=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});S.seen=S.seen||{};S.seen['r0.in']=1;
    const ids=HEROES.filter(h=>!(typeof SND!=='undefined'&&SND.isSonder(h))).slice(0,8).map(h=>h.id);ids.forEach(id=>{S.owned[id]=S.owned[id]||{lv:5,xp:0,aw:0,at:++S.n}});S.team=ids.slice(0,3);window.__ids=ids;
    const o=S.owned[ids[0]];const rel=GEAR.make('rl_tank',5,60,++S.iu),it=GEAR.make('atk',4,40,++S.iu);S.items.push(rel,it);o.eq=[rel.u,it.u];window.__rel=rel.u;window.__it=it.u;delete S.loads;closeModal();show('vTeam');renderTeam()});
  await pg.waitForTimeout(400);
  const btn=await pg.evaluate(()=>{const r=document.getElementById('fLoad').getBoundingClientRect(),h=document.querySelector('#vTeam .fhead').getBoundingClientRect();return{w:r.width,right:r.right,fr:h.right,vis:r.width>0&&r.height>0}});
  ok(btn.vis&&btn.right<=btn.fr+1,'Knopf „Loadouts“ sichtbar und im Kopf (360 breit)');
  await pg.click('#fLoad');await pg.waitForTimeout(150);
  ok(await pg.evaluate(()=>document.querySelectorAll('#sheet .ldrow').length)===8,'Fenster zeigt 8 Plätze');
  ok(await pg.evaluate(()=>document.querySelectorAll('#sheet .ldrow.ldem').length)===8,'alter Spielstand ohne Feld: alle Plätze leer');
  const fit=await pg.evaluate(()=>{const s=document.getElementById('sheet').getBoundingClientRect();return[...document.querySelectorAll('#sheet .ldrow')].every(r=>{const q=r.getBoundingClientRect();return q.left>=s.left-1&&q.right<=s.right+1})});
  ok(fit,'alle Zeilen passen in die Breite (360×640)');
  await pg.click('#sheet [data-a="s0"]');await pg.waitForTimeout(100);
  ok(await pg.evaluate(()=>__ae.save.loads[0]&&__ae.save.loads[0].team.length===3&&__ae.save.loads[0].eq[__ids[0]].length===2),'Speichern legt Team und Ausrüstung (inkl. Relikt) auf Platz 1 ab');
  ok(await pg.evaluate(()=>document.querySelectorAll('#sheet .ldrow:not(.ldem)').length)===1&&await pg.evaluate(()=>!!document.querySelector('#sheet [data-a="l0"]')),'Platz 1 zeigt jetzt „Laden“');
  /* Überschreiben braucht zweiten Tipp */
  await pg.evaluate(()=>{__ae.save.team=__ids.slice(3,5);__ae.save.owned[__ids[0]].eq=[null,null]});
  await pg.click('#sheet [data-a="s0"]');await pg.waitForTimeout(80);
  ok(await pg.evaluate(()=>__ae.save.loads[0].team.length===3)&&/Sicher/.test(await pg.evaluate(()=>document.querySelector('#sheet [data-a="s0"]').innerText)),'Überschreiben: erster Tipp fragt nur „Sicher?“');
  /* Laden */
  await pg.click('#sheet [data-a="l0"]');await pg.waitForTimeout(150);
  ok(await pg.evaluate(()=>JSON.stringify(__ae.save.team)===JSON.stringify(__ids.slice(0,3))&&__ae.save.owned[__ids[0]].eq[0]===__rel&&__ae.save.owned[__ids[0]].eq[1]===__it),'Laden stellt Team, Anführer und Ausrüstung samt Relikt wieder her');
  ok(/Loadout 1 geladen/.test(await pg.evaluate(()=>document.getElementById('sheet').innerText)),'Hinweis „Loadout 1 geladen“');
  await pg.evaluate(()=>closeModal());
  /* fehlende Teile */
  await pg.evaluate(()=>{const S=__ae.save;delete S.owned[__ids[2]];S.items=S.items.filter(x=>x.u!==__it);S.owned[__ids[0]].eq=[null,null];S.team=__ids.slice(3,5)});
  await pg.click('#fLoad');await pg.waitForTimeout(100);await pg.click('#sheet [data-a="l0"]');await pg.waitForTimeout(150);
  const t=await pg.evaluate(()=>document.getElementById('sheet').innerText);
  ok(/fehlt/.test(t)&&/nicht mehr vorhanden/.test(t),'fehlender Held und verkaufte Ausrüstung: kurzer Hinweis, kein Absturz');
  ok(await pg.evaluate(()=>JSON.stringify(__ae.save.team)===JSON.stringify(__ids.slice(0,2))&&__ae.save.owned[__ids[0]].eq[0]===__rel),'Teil-Laden: vorhandene Helden und Relikt gesetzt');
  await pg.evaluate(()=>closeModal());
  /* Löschen mit zweitem Tipp */
  await pg.click('#fLoad');await pg.waitForTimeout(100);await pg.click('#sheet [data-a="d0"]');await pg.waitForTimeout(80);
  ok(await pg.evaluate(()=>!!__ae.save.loads[0]),'Löschen: erster Tipp löscht noch nicht');
  await pg.click('#sheet [data-a="d0"]');await pg.waitForTimeout(80);
  ok(await pg.evaluate(()=>__ae.save.loads[0]===null),'Löschen: zweiter Tipp leert den Platz');
  /* alle Plätze füllbar, Spielstand bleibt gültig nach Neuladen */
  for(let i=0;i<8;i++)await pg.click(`#sheet [data-a="s${i}"]`);
  ok(await pg.evaluate(()=>__ae.save.loads.every(x=>x&&x.team.length>0)),'alle 8 Plätze lassen sich belegen');
  const saved=await pg.evaluate(()=>JSON.stringify(__ae.save.loads));await pg.evaluate(()=>closeModal());
  await pg.reload();await pg.waitForTimeout(2000);
  ok(await pg.evaluate(()=>JSON.stringify(__ae.save.loads))===saved,'Loadouts überleben das Neuladen der Seite');
  ok(pg.errs.length===0,'keine Skriptfehler: '+pg.errs.join('|'));
  await b.close();console.log(`Loadouts: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
