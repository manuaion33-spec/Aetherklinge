/* tests/schwierigkeit.js · Schwierigkeitsgrade mit Extrem, Ultra und Äther (Patch 4.47, CLAUDE.md §98).
   Aufruf: node tests/schwierigkeit.js <www> [Port]
   ohne Port: Leiter und Beute-Ebenen (diff.js), Andocken an LOOT (sd.lootMods: Zugewinn, Seltenheit, Zusatz-Drops, Anteil je Modus),
              Modus-Tabellen (Weltboss, Tages-Dungeon, Wirbel-Tore, Wochenfest) mit alten Werten für Leicht bis Schwer,
              Äther-Voraussetzung (20★ auf Max-Level), Quelltext (Prüfung vor dem Start, nichts im Zeichnen/Kampfschritt), Ladereihenfolge.
   mit Port (Server auf <www>, 360×640): Grad-Chips, Sperren, Äther-Fenster, Start blockiert/erlaubt, sd.lootMods im echten Kampf,
              Zusatz-Beute beim Sieg, Weltboss/Wirbel/Wochenfest, Sparsam, Layout, keine Seitenfehler. */
const fs=require('fs'),path=require('path');
const {seeded,chi,chiCrit,loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const noCom=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
const G=loadGame(dir,['data.js','abilities.js','rates.js','loot.js','diff.js','sonder.js','modes.js','festdiff.js'],['LOOT','DIFF','MODES','FESTD']);
const {LOOT:L,DIFF:D,MODES:M,FESTD:F}=G;

console.log('1) Leiter und Beute-Ebenen');
ok(D.check().length===0,'DIFF.check() leer: '+D.check().join(', '));
ok(L.check().length===0,'LOOT.check() leer (Standard unverändert)');
ok(D.TIERS.map(t=>t.k).join()==='leicht,mittel,schwer,extrem,ultra,aether','sechs Grade in fester Reihenfolge');
ok(D.TIERS.every(t=>/^#[0-9a-f]{6}$/.test(t.c))&&new Set(D.TIERS.map(t=>t.c)).size===6,'jeder Grad hat eine eigene Farbe (#rrggbb)');
ok(D.TIERS.filter(t=>t.ae).map(t=>t.k).join()==='aether'&&D.isAe('aether')&&!D.isAe('ultra')&&!D.isAe('quatsch'),'nur Äther ist der Äther-Grad');
ok(Object.isFrozen(D)&&Object.isFrozen(D.MOD.aether.drops[0].r)&&Object.isFrozen(D.TIERS[5])&&Object.isFrozen(D.AE),'alles eingefroren (tief)');
for(const k of Object.keys(D.MOD))ok(L.checkMod(D.MOD[k],k).length===0,'Ebene '+k+' besteht LOOT.checkMod');
ok(D.AE.er===20&&D.AE.maxLv===1&&D.AE.minTeam===1,'Äther: 20★, Max-Level, mindestens ein Held');
const MODES4=['ess','glim','gold','vortex','fest','wb'];
for(const m of MODES4){
  ok(['leicht','mittel','schwer'].every(k=>D.mods(k,m)===null),m+': Leicht bis Schwer ohne Ebene (alles wie bisher)');
  ok(['extrem','ultra','aether'].every(k=>{const x=D.mods(k,m);return x&&x.length===2&&x[0]===D.MOD[k]&&x[1].dp===D.MODE_DP[m]&&Object.isFrozen(x)}),m+': Extrem, Ultra, Äther liefern [Grad, Anteil '+D.MODE_DP[m]+' %]');
  ok(D.mods('aether',m)===D.mods('aether',m),m+': fertige Liste (gleiches Objekt, keine Zuteilung beim Start)')}
ok(D.mods('aether','arena')===null&&D.mods('gibtsnicht','wb')===null,'unbekannter Modus oder Grad: keine Ebene');
ok(D.tier('quatsch')===D.TIERS[0],'unbekannter Grad fällt auf Leicht');
ok(['er','maxLv','minTeam'].every(k=>k in D.AE),'Voraussetzung als Daten');

console.log('2) Andocken an LOOT (sd.lootMods)');
for(const m of MODES4){const src=m;
  const gold=k=>L.gainR({gold:1000,xp:1000,gems:100,star:100,ess:{glut:100},book:10},src,D.mods(k,m));
  const a=gold('mittel'),b=gold('extrem'),c=gold('ultra'),d=gold('aether');
  ok(a.gold===1000&&a.xp===1000&&a.ess.glut===100,m+': Mittel = unverändert');
  ok(b.gold===1100&&c.gold===1200&&d.gold===1300&&d.xp===1250&&d.ess.glut===125&&d.book===12,m+': Zugewinn steigt (Gold 110/120/130 %, Äther EP 125 %, Essenz 125 %, Bücher 120 %)');
  ok(L.rbOf(src,D.mods('ultra',m))>L.rbOf(src,D.mods('extrem',m))&&L.rbOf(src,D.mods('aether',m))>L.rbOf(src,D.mods('ultra',m)),m+': Seltenheits-Bonus steigt');
  const o=k=>L.odds(src,D.mods(k,m));
  ok(o('mittel').length===0&&o('extrem').length===3&&o('ultra').length===4&&o('aether').length===6,m+': Zusatz-Drops 0/3/4/6 Arten');
  ok(o('aether').some(x=>x.k==='mat')&&o('aether').some(x=>x.k==='akern')&&!o('ultra').some(x=>x.k==='mat'),m+': Turm-Material und Aufstiegskern nur im Äther')}
{/* Anteil je Modus: Chance = p · dp */
  const it=(m)=>L.odds(m,D.mods('aether',m)).find(x=>x.k==='item').pct;
  ok(Math.abs(it('wb')-45)<1e-9&&Math.abs(it('ess')-27)<1e-9&&Math.abs(it('vortex')-22.5)<1e-9&&Math.abs(it('fest')-9)<1e-9,'Äther-Teil: Weltboss 45 %, Dungeon 27 %, Wirbel 22,5 %, Wochenfest 9 % (Anteil je Modus)')}
{/* ohne Ebene wird kein Zufall verbraucht */let c=0;const r=()=>{c++;return .5};L.roll('ess',D.mods('mittel','ess'),r);L.roll('wb',null,r);
  ok(c===0,'Mittel und ohne Grad: roll verbraucht keinen Zufall (Zufallsfolge wie bisher)')}
{/* Häufigkeit: Äther im Weltboss, 60.000 Siege */
  const rnd=seeded(4747),N=60000,mods=D.mods('aether','wb'),cnt={};for(let i=0;i<N;i++)for(const x of L.roll('wb',mods,rnd))cnt[x.k]=(cnt[x.k]||0)+1;
  const ex=D.MOD.aether.drops.map(d=>d.p/1e6*N),ob=D.MOD.aether.drops.map(d=>cnt[d.k]||0);
  ok(chi(ob,ex)<chiCrit(ex.length),'Äther-Weltboss: Häufigkeit der sechs Zusatz-Drops passt (Chi² '+chi(ob,ex).toFixed(1)+' < '+chiCrit(ex.length).toFixed(1)+')');
  const r1=seeded(9),r2=seeded(9);ok(JSON.stringify(L.roll('wb',mods,r1))===JSON.stringify(L.roll('wb',mods,r2)),'gleicher Seed, gleiche Beute')}
{/* Feinabstimmung bleibt möglich: eine Quelle abschalten wirkt auf den Grad */
  ok(L.use({SRC:{wb:{dp:0}}}).length===0,'LOOT.use: Zusatz-Chancen im Weltboss auf 0');
  ok(L.odds('wb',D.mods('aether','wb')).every(x=>x.pct===0),'… dann fällt auch im Äther-Weltboss nichts extra');L.reset();
  ok(L.odds('wb',D.mods('aether','wb')).length===6&&L.check().length===0,'LOOT.reset stellt den Standard wieder her')}

console.log('3) Modus-Tabellen');
const B=300,lvL=(T)=>r=>M.dL(T,T.indexOf(r),B);
for(const [name,T,lv] of [['Weltboss',M.WB_DIFF,r=>M.wbL(300,1,r)],['Tages-Dungeon',M.ESS_DIFF,lvL(M.ESS_DIFF)],['Glimmerling-Höhle',M.GLIM_DIFF,lvL(M.GLIM_DIFF)],['Schatzkammer',M.GOLD_DIFF,lvL(M.GOLD_DIFF)],['Wirbel-Tore',M.VX_DIFF,lvL(M.VX_DIFF)],['Wochenfest',F.list,r=>F.L(F.list.indexOf(r),B)]]){
  ok(T.map(r=>r.t).join()==='leicht,mittel,schwer,extrem,ultra,aether',name+': alle sechs Grade');
  ok(D.rowsCheck(T,lv).length===0,name+': Reihenfolge, Äther-Kennzeichen und steigende Gegnerstufe ('+D.rowsCheck(T,lv).join()+')');
  ok(T.filter(r=>r.ae).length===1&&T[5].ae&&T[5].need===0,name+': Äther hängt an den Helden, nicht an der Story-Stufe');
  ok(T.every(Object.isFrozen),name+': Zeilen eingefroren')}
for(const B0 of[4,50,300,600]){
  ok([0,1,2].every(i=>M.dL(M.ESS_DIFF,i,B0)===[.5,.85,1.1][i]*B0+[2,8,16][i]),'Tages-Dungeon Leicht–Schwer: Gegnerstufe wie bisher (B='+B0+')');
  ok([0,1,2].every(i=>M.dL(M.VX_DIFF,i,B0)===[.5,.8,1.05][i]*B0+[2,6,12][i]),'Wirbel-Tore Leicht–Schwer: Gegnerstufe wie bisher (B='+B0+')');
  ok([0,1,2].every(i=>F.L(i,B0)===[.5,.8,1.05][i]*B0+[2,6,12][i]),'Wochenfest Leicht–Schwer: Gegnerstufe wie bisher (B='+B0+')');
  ok(M.dL(M.ESS_DIFF,5,B0)>=900&&M.dL(M.VX_DIFF,5,B0)>=900&&F.L(5,B0)>=900,'Äther: Gegnerstufe mindestens 900 (B='+B0+')')}
for(const B0 of[4,50,137,300,600]){
  ok(M.dL(M.GLIM_DIFF,1,B0)===B0&&M.dL(M.GOLD_DIFF,1,B0)===B0*.9+4,'Höhle/Schatzkammer Mittel = bisherige Gegnerstufe (B, 0,9·B+4; B='+B0+')');
  ok(M.dL(M.GLIM_DIFF,5,B0)>=900&&M.dL(M.GOLD_DIFF,5,B0)>=900,'Höhle/Schatzkammer Äther: mindestens 900 (B='+B0+')')}
{const G=M.GLIM_DIFF,O=M.GOLD_DIFF;ok(G[1].x===1&&G[1].kr===1&&O[1].g===1,'Höhle/Schatzkammer Mittel: Erfahrung, Kristalle und Gold ×1 wie bisher');
  ok(G.every((r,i)=>!i||(r.x>G[i-1].x&&r.kr>G[i-1].kr))&&O.every((r,i)=>!i||r.g>O[i-1].g),'Höhle/Schatzkammer: Belohnung steigt mit jedem Grad');
  ok([G,O].every(T=>T[3].need===120&&T[4].need===250&&T[5].min===900),'Höhle/Schatzkammer: Extrem 120, Ultra 250, Äther Mindeststufe 900')}
ok(M.ESS_DIFF.slice(0,3).map(r=>r.ess).join()==='4,7,12'&&M.ESS_X.p===.3&&M.ESS_X.n===2,'Tages-Dungeon: Essenzen 4/7/12 und zweite Essenz 30 % wie bisher');
ok(M.VX_DIFF.slice(0,3).map(r=>[r.m,r.tal,r.tal2,r.gear,r.gb].join()).join('|')==='1,0,0,1,0|1.7,12,0,2,4|2.6,24,0.5,3,8','Wirbel-Tore Leicht–Schwer: Faktor, Talisman, zweiter Talisman, Teile, Bonus wie bisher');
ok(['m','tal','tal2','gear','gb'].every(k=>M.VX_DIFF.every((r,i)=>!i||r[k]>=M.VX_DIFF[i-1][k])),'Wirbel-Tore: Belohnungen fallen nie mit dem Grad');
ok(M.ESS_DIFF.every((r,i)=>!i||r.ess>M.ESS_DIFF[i-1].ess),'Tages-Dungeon: Essenzen steigen mit jedem Grad');
{const N=M.wbDiff('normal');ok(N.t==='mittel'&&M.wbDiff('albtraum').t==='extrem'&&M.wbKill(N).itemR===5&&M.wbKill(M.wbDiff('albtraum')).itemR===5,'Weltboss: Normal = Mittel, Albtraum = Extrem, Sieg-Teil der alten Grade unverändert');
  const U=M.wbDiff('ultra'),A=M.wbDiff('aether');ok(M.wbKill(U).itemR===7&&M.wbKill(A).itemR===9&&M.wbKill(A).tal===2&&M.wbL(0,1,A)===900&&M.wbL(300,1,A)>M.wbL(300,1,U),'Weltboss Ultra/Äther: Teil Stufe 7/9, Äther 2 Talismane, Mindeststufe 900');
  ok(!M.wbOpen(U,349)&&M.wbOpen(U,350)&&M.wbOpen(A,0),'Weltboss: Ultra ab Story-Stufe 350, Äther ohne Story-Sperre')}
ok(!M.dOpen(M.ESS_DIFF[3],119)&&M.dOpen(M.ESS_DIFF[3],120)&&!M.dOpen(M.VX_DIFF[4],249)&&M.dOpen(M.VX_DIFF[4],250)&&!M.dOpen(null,999),'Freischaltung Extrem 120, Ultra 250 (wie Wochenfest)');
ok(M.dOk(M.ESS_DIFF,9)===0&&M.dOk(M.ESS_DIFF,-1)===0&&M.dOk(M.ESS_DIFF,'5')===5,'ungültiger Grad fällt auf Leicht');
ok(F.isAe(5)&&!F.isAe(4)&&F.bonus(5).itemR===9&&F.bonus(5).gems>F.bonus(4).gems,'Wochenfest Äther: eigener Wochenbonus (Teil Stufe 9)');
{const A=loadGame(dir,['ascend.js'],['ASC']).ASC;ok(A.coreWB('ultra',true,0,0)>=3&&A.coreWB('aether',true,0,0)>A.coreWB('ultra',true,0,0),'Aufstiegskerne: Weltboss Ultra und Äther geben mehr als Albtraum')}

console.log('4) Äther-Voraussetzung');
const h=(id,er,lv,max)=>({id,n:'H'+id,er,lv,max});
{const r=D.aeCheck([]);ok(!r.ok&&r.few&&r.n===0,'leeres Team: gesperrt')}
{const r=D.aeCheck([h(1,19,320,325)]);ok(!r.ok&&r.bad[0].why==='er','19★: gesperrt (Stufe)')}
{const r=D.aeCheck([h(1,20,339,340)]);ok(!r.ok&&r.bad[0].why==='lv','20★ auf Lv 339/340: gesperrt (nicht Max-Level)')}
{const r=D.aeCheck([h(1,20,340,340)]);ok(r.ok&&!r.bad.length,'20★ auf Lv 340/340: frei')}
{const r=D.aeCheck([h(1,20,340,340),h(2,20,340,340),h(3,14,250,250),h(4,20,340,340),h(5,20,10,340)]);ok(!r.ok&&r.bad.length===2&&r.bad.map(b=>b.why).join()==='er,lv'&&r.n===5,'ein unpassender Held sperrt das ganze Team (Gründe je Held)')}
{const r=D.aeCheck([h(1,20,340,0)]);ok(!r.ok&&r.bad[0].why==='lv','Max-Level unbekannt (0): gesperrt')}
{const r=D.aeCheck([null,{id:null},h(1,20,340,340)]);ok(r.ok&&r.n===1,'leere Plätze zählen nicht')}
{const r=D.aeCheck('quatsch');ok(!r.ok&&r.few,'ungültige Eingabe: gesperrt')}

console.log('5) Quelltext');
const meta=noCom(rd('meta.js')),w3=noCom(rd('world3.js')),game=noCom(rd('game.js')),dj=noCom(rd('diff.js')),dv=noCom(rd('diffview.js')),html=rd('index.html');
const fn=(s,name)=>{const i=s.indexOf('function '+name+'(');if(i<0)return'';let d=0,j=s.indexOf('{',i);for(let k=j;k<s.length;k++){if(s[k]==='{')d++;else if(s[k]==='}'){d--;if(!d)return s.slice(i,k+1)}}return''};
for(const [s,name,mode] of [[meta,'runEss','ess'],[meta,'runGlim','glim'],[meta,'runGold','gold'],[meta,'runWB','wb'],[w3,'runVortex','vortex'],[w3,'runFestBoss','fest']]){const f=fn(s,name);
  ok(new RegExp("diffStage\\([^;]*'"+mode+"'\\)").test(f),name+': setzt Grad und sd.lootMods über diffStage(…,\''+mode+'\')');
  const g=f.indexOf('aeGuard()'),u=f.search(/useDay\(|startBattle\(|customStage\(/);ok(g>0&&g<u,name+': prüft die Äther-Voraussetzung vor Versuch und Kampf')}
ok(/function diffStage\(sd,t,mode\)\{sd\.dt=t;sd\.lootMods=/.test(meta),'diffStage setzt nur sd.dt und sd.lootMods');
for(const name of['drawBattle','stepBattle'])ok(!/lootMods|DIFF\.|LOOT\.|lootFinish/.test(fn(game,name)),name+': keine Beute- oder Grad-Rechnung');
ok(!/Math\.random|document|save\b|localStorage|Date/.test(dj),'diff.js: kein Zufall, kein DOM, kein Spielstand, keine Uhr');
ok(!/save\.[a-z]+\s*(=[^=]|\+=|-=|\+\+)|store\(|requestAnimationFrame|getContext|new Map|new Image/.test(dv),'diffview.js: ändert keinen Spielstand, zeichnet nicht im Bild, kein Zwischenspeicher');
ok(!/DIFF|DFV/.test(rd('guard.js')),'kein neuer Zwischenspeicher im Wächter');
{const i=f=>html.indexOf('src="'+f+'"');ok(i('loot.js')>0&&i('diff.js')>i('loot.js')&&i('diff.js')<i('modes.js')&&i('diffview.js')>i('meta.js')&&i('diffview.js')<i('dungeonview.js'),'Ladereihenfolge: loot → diff → … modes, meta → diffview → Ansichten')}
ok(/\[data-dfc\]/.test(rd('dungeonview.js'))&&/\[data-dfc\]/.test(rd('vortexview.js'))&&/data-aei/.test(rd('worldbossview.js'))&&/DFV\.aeInfo/.test(rd('menuview.js')),'Ansichten nutzen die Grad-Auswahl und das Äther-Fenster');
ok(/## 98\. Schwierigkeitsgrade/.test(fs.readFileSync(path.join(dir,'..','CLAUDE.md'),'utf8')),'CLAUDE.md §98');

{const it=[];for(const k in D.MOD)for(const d of(D.MOD[k]&&D.MOD[k].drops)||[])if(d.k==='item')it.push(Math.max(...Object.keys(d.r).map(Number)));
 ok(it.length>0&&it.every(r=>r<=14)&&M.WB_DIFF.every(d=>(d.itemR||5)<=14)&&F.list.every(d=>!d.bonus||d.bonus.itemR<=14),'Grade geben Ausrüstung höchstens 14★ (auch Äther-Grad): Äther-Ausrüstung 15–20 nur aus dem Turm (§120)')}
if(!PORT){console.log(`Schwierigkeitsgrade: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

console.log('6) Browser 360×640');
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  /* Team aus fünf Helden; ae=1 → alle 20★ auf Max-Level */
  /* Tipps (Tutorial-Hinweise) können über Knöpfen liegen: Tippen direkt auf das Element */
  const tap=sel=>pg.evaluate(q=>{const e=document.querySelector(q);if(!e)throw new Error('fehlt: '+q);e.click()},sel);
  const setTeam=(ae,cl)=>pg.evaluate(([ae,cl])=>{closeModal();const S=__ae.save;S.cleared=cl;S.seen=S.seen||{};S.seen['r0.in']=1;S.dun={d:today()};S.opt.q=0;
    const ids=[0,4,12,20,32];for(const id of ids){const o=S.owned[id]||(S.owned[id]={lv:1,ev:0});o.ev=ae?20-HEROES[id].r:0;o.lv=ae?maxLv(HEROES[id]):1}S.team=ids.slice()},[ae,cl]);
  const dg=()=>pg.evaluate(()=>{const e=document.getElementById('vDungeon'),c=[...e.querySelectorAll('[data-dfc]')],r=x=>x.getBoundingClientRect();
    return{n:c.length,on:c.findIndex(x=>x.classList.contains('on')),lock:c.map(x=>x.classList.contains('lock')?1:0).join(''),ae:!!e.querySelector('.dfc.ae'),go:!!e.querySelector('[data-dg="ess"]:not([disabled])'),aei:!!e.querySelector('[data-aei]'),
      hint:(e.querySelector('.dfhint')||{}).textContent||'',minH:Math.min(...c.map(x=>r(x).height)),out:c.filter(x=>r(x).right>innerWidth+.5||r(x).left<-.5).length,
      hintOver:(()=>{const h=e.querySelector('.dfhint');return h?r(h).right>innerWidth+.5:1})(),lo:!!e.querySelector('.dfchips.lo'),anim:getComputedStyle(e.querySelector('.dfc.ae')).animationName}});
  await setTeam(0,100);await pg.evaluate(()=>{DFV.set('dun',0);goView('vDungeon')});await pg.waitForTimeout(400);
  let s=await dg();
  ok(s.n===6&&s.on===0&&s.lock==='000111'&&s.ae&&s.go,'Tages-Dungeon bei Story 100: sechs Chips, Extrem/Ultra (Story) und Äther (Team) gesperrt, Leicht wählbar ('+s.lock+')');
  ok(s.minH>=30&&s.out===0&&!s.hintOver,'360×640: Chips mindestens 30 px hoch, nichts ragt über den Rand');
  ok(/^Leicht · Grundbelohnung/.test(s.hint)&&await pg.evaluate(()=>[...document.querySelectorAll('#vDungeon .dgh em')].every(e=>/^Lv [\d.]+ · \d\/\d$/.test(e.textContent))),'Hinweiszeile nennt den Grad, jede Karte ihre Gegnerstufe ('+s.hint+')');
  await tap('#vDungeon [data-dfc="3"]');await pg.waitForTimeout(200);s=await dg();
  ok(s.on===3&&!s.go&&/ab Story-Stufe 120/.test(s.hint)&&await pg.evaluate(()=>[...document.querySelectorAll('#vDungeon .dgbtn button[disabled]')].filter(b=>/ab Stufe 120/.test(b.textContent)).length===3),'Extrem bei Story 100: alle drei Dungeons gesperrt („🔒 ab Stufe 120“), Hinweis „ab Story-Stufe 120“');
  await tap('#vDungeon [data-dfc="5"]');await pg.waitForTimeout(200);s=await dg();
  ok(s.on===5&&!s.go&&s.aei&&/20★ auf Max-Level/.test(s.hint),'Äther mit normalem Team: „Voraussetzung“ statt Betreten, Hinweis „20★ auf Max-Level“');
  await tap('#vDungeon [data-aei]');await pg.waitForTimeout(300);
  const m=await pg.evaluate(()=>{const sh=document.getElementById('sheet'),x=sh.querySelector('[data-a="x"]').getBoundingClientRect();return{open:!document.getElementById('modal').hidden,t:sh.innerText,rows:sh.querySelectorAll('.aer').length,no:sh.querySelectorAll('.aer.no').length,xv:x.bottom<=innerHeight&&x.top>=0}});
  ok(m.open&&/Äther-Schwierigkeit/.test(m.t)&&/20★/.test(m.t)&&/Lv 340/.test(m.t)&&m.rows===5&&m.no===5,'Fenster erklärt die Voraussetzung und zeigt alle fünf Helden mit Grund');
  ok(m.xv,'360×640: „Schließen“ im Äther-Fenster sichtbar');
  await pg.evaluate(()=>{closeModal()});
  const blk=await pg.evaluate(()=>{const c=dayCount('ess');runEss(5);return{v:view,c:dayCount('ess')===c,modal:!document.getElementById('modal').hidden}});
  ok(blk.v==='vDungeon'&&blk.c&&blk.modal,'direkter Aufruf runEss(Äther) mit unpassendem Team: kein Kampf, kein Versuch, Erklärfenster');
  await pg.evaluate(()=>closeModal());
  /* ein Held auf 20★, aber nicht auf Max-Level */
  const one=await pg.evaluate(()=>{const S=__ae.save;for(const id of S.team){S.owned[id].ev=20-HEROES[id].r;S.owned[id].lv=maxLv(HEROES[id])}S.owned[S.team[2]].lv-=1;const r=aeState();return{ok:r.ok,why:r.bad.map(x=>x.why).join(),max:maxLv(HEROES[S.team[0]])}});
  ok(!one.ok&&one.why==='lv'&&one.max===340,'vier auf 20★ Lv 340, einer auf Lv 339: gesperrt (Grund „Max-Level“)');
  /* passendes Team */
  await setTeam(1,100);await pg.evaluate(()=>{goView('vDungeon')});await pg.waitForTimeout(300);s=await dg();
  ok(s.lock==='000110'&&s.go&&!s.aei,'Team aus 20★ auf Max-Level: Äther frei (Extrem/Ultra bleiben an der Story gesperrt)');
  await tap('#vDungeon [data-dg="ess"]');await pg.waitForTimeout(1500);
  const st=await pg.evaluate(()=>({v:view,dt:sd.dt,same:sd.lootMods===DIFF.mods('aether','ess'),L:sd.L,t:sd.title}));
  ok(st.v==='vBattle'&&st.dt==='aether'&&st.same&&st.L>=900&&/Äther/.test(st.t),'Äther-Dungeon startet: sd.dt aether, sd.lootMods = DIFF.mods(aether, ess), Gegnerstufe ≥ 900 ('+st.L+')');
  /* Sieg mit erzwungenen Zusatz-Drops: Math.random nur für die Beute kurz klein */
  await pg.evaluate(()=>{const S=__ae.save;window.__w0={ak:S.akern|0,bag:JSON.stringify(S.bag||{})};window.__R0=Math.random;Math.random=()=>0.00001;victory()});
  await pg.waitForTimeout(2600);
  const win=await pg.evaluate(()=>{Math.random=window.__R0;const S=__ae.save;return{ak:(S.akern|0)-__w0.ak,bag:JSON.stringify(S.bag||{})!==__w0.bag,txt:document.getElementById('sheet').innerText}});
  ok(win.ak>=1&&win.bag&&/Zusatz-Beute/.test(win.txt),'Sieg im Äther: Zusatz-Beute (Aufstiegskern, Turm-Material) wird gutgeschrieben und angezeigt');
  await pg.waitForTimeout(400);await pg.evaluate(()=>{closeModal();show('vDungeon')});await pg.waitForTimeout(600);
  /* Mittel bleibt ohne Ebene */
  await pg.evaluate(()=>{DFV.set('dun',1);goView('vDungeon')});await pg.waitForTimeout(300);await tap('#vDungeon [data-dg="ess"]');await pg.waitForTimeout(1500);
  ok(await pg.evaluate(()=>view==='vBattle'&&sd.dt==='mittel'&&sd.lootMods===null),'Mittel: sd.lootMods ist null (Beute wie bisher)');
  await pg.evaluate(()=>{bseq++;phase='idle';show('vDungeon')});await pg.waitForTimeout(300);
  /* Team wird nach der Freigabe wieder unpassend */
  await pg.evaluate(()=>{const S=__ae.save;S.owned[S.team[1]].ev=0;S.dun={d:today()};DFV.set('dun',5);goView('vDungeon')});await pg.waitForTimeout(300);s=await dg();
  ok(!s.go&&s.aei,'Team wird geändert (ein Held unter 20★): Äther sofort wieder gesperrt');
  /* Glimmerling-Höhle und Schatzkammer */
  await setTeam(0,100);await pg.evaluate(()=>{DFV.set('dun',1);goView('vDungeon')});await pg.waitForTimeout(300);
  const md=await pg.evaluate(()=>({btn:document.querySelectorAll('#vDungeon [data-dg][data-dd="1"]:not([disabled])').length,on:document.querySelector('#vDungeon .dfc.on').textContent}));
  ok(md.btn===3&&md.on==='Mittel','Grundeinstellung Mittel: alle drei Dungeons mit derselben Auswahl');
  await tap('#vDungeon [data-dg="glim"]');await pg.waitForTimeout(1500);
  ok(await pg.evaluate(()=>view==='vBattle'&&sd.kind==='glim'&&sd.dt==='mittel'&&sd.lootMods===null&&sd.L===lvBase()&&sd.title==='Glimmerling-Höhle'),'Höhle Mittel = bisherige Höhle (Stufe, Titel, keine Ebene)');
  await pg.evaluate(()=>{bseq++;phase='idle';show('vDungeon')});await pg.waitForTimeout(200);
  ok(await pg.evaluate(()=>{const g=dayCount('gold'),h=dayCount('glim');runGold(3);runGlim(4);return view==='vDungeon'&&dayCount('gold')===g&&dayCount('glim')===h}),'Story 100: Schatzkammer Extrem und Höhle Ultra starten nicht');
  ok(await pg.evaluate(()=>{const c=dayCount('glim'),c2=dayCount('gold');runGlim(5);const m1=!document.getElementById('modal').hidden&&/Äther-Schwierigkeit/.test(document.getElementById('sheet').innerText);closeModal();runGold(5);const m2=!document.getElementById('modal').hidden;closeModal();return m1&&m2&&view==='vDungeon'&&dayCount('glim')===c&&dayCount('gold')===c2}),'Äther in Höhle/Schatzkammer mit unpassendem Team: Erklärfenster, kein Kampf, kein Versuch');
  await setTeam(0,300);await pg.evaluate(()=>{DFV.set('dun',3);goView('vDungeon')});await pg.waitForTimeout(300);await tap('#vDungeon [data-dg="gold"]');await pg.waitForTimeout(1500);
  ok(await pg.evaluate(()=>view==='vBattle'&&sd.kind==='gold'&&sd.dt==='extrem'&&sd.lootMods===DIFF.mods('extrem','gold')&&Math.abs(sd.L-MODES.dL(MODES.GOLD_DIFF,3,lvBase()))<1e-9&&/Extrem/.test(sd.title)),'Schatzkammer Extrem (Story 300): sd.lootMods (extrem, gold), Gegnerstufe aus GOLD_DIFF');
  const gw=await pg.evaluate(async()=>{const S=__ae.save,g=S.gold,L0=sd.L;victory();await new Promise(r=>setTimeout(r,2600));return{d:S.gold-g,min:Math.round(Math.round((1500+L0*45)*1.9)*1.1),again:!!document.querySelector('#sheet [data-a="again"]')}});
  ok(gw.d>=gw.min&&gw.again,'Sieg in der Schatzkammer Extrem: Gold ×1,9 (Grad) ×1,1 (Zugewinn) mindestens '+gw.min+' ('+gw.d+'), „Nochmal“ da');
  await pg.evaluate(()=>{closeModal();show('vDungeon')});
  await setTeam(1,100);await pg.evaluate(()=>{DFV.set('dun',5);goView('vDungeon')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>document.querySelectorAll('#vDungeon [data-dg][data-dd="5"]:not([disabled])').length===3&&!document.querySelector('#vDungeon [data-aei]')),'passendes Team: Äther in allen drei Dungeons frei');
  await tap('#vDungeon [data-dg="glim"]');await pg.waitForTimeout(1500);
  ok(await pg.evaluate(()=>view==='vBattle'&&sd.kind==='glim'&&sd.dt==='aether'&&sd.lootMods===DIFF.mods('aether','glim')&&sd.L>=900),'Höhle Äther startet: sd.lootMods (aether, glim), Gegnerstufe ≥ 900');
  await pg.evaluate(()=>{bseq++;phase='idle';show('vDungeon')});await pg.waitForTimeout(200);
  /* Tag mit freier Elementwahl (elf Element-Chips): alles bleibt über der Navigation */
  const fr=await pg.evaluate(async()=>{const D0=Date.prototype.getDay,i=WDAY.indexOf('alle');Date.prototype.getDay=function(){return i};goView('vDungeon');await new Promise(r=>setTimeout(r,300));
    const bt=[...document.querySelectorAll('#vDungeon [data-dg]')].map(x=>x.getBoundingClientRect()),r={el:document.querySelectorAll('#vDungeon [data-dgel]').length,maxB:Math.max(...bt.map(x=>x.bottom)),minH:Math.min(...bt.map(x=>x.height)),navT:document.querySelector('.nav').getBoundingClientRect().top};Date.prototype.getDay=D0;goView('vDungeon');return r});
  ok(fr.el===11&&fr.maxB<=fr.navT&&fr.minH>=44,'360×640 an Tagen mit freier Wahl: Knöpfe ≥ 44 px, alles über der Navigation ('+Math.round(fr.maxB)+' ≤ '+Math.round(fr.navT)+')');
  /* Weltboss */
  await setTeam(0,400);await pg.evaluate(()=>{__ae.save.dun={d:today()};goView('vWBoss')});await pg.waitForTimeout(400);
  const wb=await pg.evaluate(()=>{const e=document.getElementById('vWBoss'),rows=[...e.querySelectorAll('.wbrow')],l=e.querySelector('.wbl');l.scrollTop=l.scrollHeight;const a=e.querySelector('.wbrow.ae [data-aei]'),r=a&&a.getBoundingClientRect(),p=document.getElementById('wbBot').getBoundingClientRect();
    return{n:rows.length,ae:!!a,ultra:!!e.querySelector('[data-wbd="ultra"]:not([disabled])'),aeIn:!!r&&r.bottom<=p.bottom+1&&r.right<=innerWidth,h:r&&r.height}});
  ok(wb.n===6&&wb.ultra&&wb.ae&&wb.aeIn&&wb.h>=44,'Weltboss (Story 400): Ultra angreifbar, Äther zeigt „Voraussetzung“ (erreichbar, ≥ 44 px)');
  ok(await pg.evaluate(()=>{const c=dayCount('wb');runWB('aether');const r=view!=='vBattle'&&dayCount('wb')===c&&!document.getElementById('modal').hidden;closeModal();return r}),'runWB(Äther) mit unpassendem Team: kein Kampf, kein Versuch verbraucht');
  await setTeam(1,400);await pg.evaluate(()=>{__ae.save.dun={d:today()};goView('vWBoss')});await pg.waitForTimeout(300);
  await tap('#wbBot [data-wbd="aether"]');await pg.waitForTimeout(1800);
  const wbs=await pg.evaluate(()=>({v:view,dt:sd.dt,same:sd.lootMods===DIFF.mods('aether','wb'),L:sd.L,c:dayCount('wb'),t:sd.title}));
  ok(wbs.v==='vBattle'&&wbs.dt==='aether'&&wbs.same&&wbs.L>=900&&wbs.c===1&&/Äther/.test(wbs.t),'Äther-Weltboss startet mit passendem Team: sd.lootMods gesetzt, ein Versuch gezählt ('+wbs.t+')');
  const ret=await pg.evaluate(()=>{const S=__ae.save,g=S.gold;dmgDone=50000;sd.endModal('flee');return{gold:S.gold-g,txt:document.getElementById('sheet').innerText}});
  ok(ret.gold===Math.round(Math.round(50000/8*7)*1.3)&&/Rückzug/.test(ret.txt),'Rückzug im Äther-Weltboss: Schaden wird gewertet, Gold ×7 (Grad) ×1,3 (Zugewinn) = '+ret.gold);
  await pg.evaluate(()=>{closeModal();show('vWBoss')});await pg.waitForTimeout(200);
  /* Wirbel-Tore */
  await setTeam(0,200);await pg.evaluate(()=>{__ae.save.dun={d:today()};DFV.set('vortex',4);goView('vVortex')});await pg.waitForTimeout(400);
  const vx=await pg.evaluate(()=>{const e=document.getElementById('vVortex');return{chips:e.querySelectorAll('[data-dfc]').length,dis:[...e.querySelectorAll('.vxbtn button')].filter(x=>x.disabled).length,t:e.innerText}});
  ok(vx.chips===6&&vx.dis===3&&/ab Stufe 250/.test(vx.t),'Wirbel-Tore Ultra bei Story 200: alle drei Tore gesperrt („ab Stufe 250“)');
  ok(await pg.evaluate(()=>{runVortex(0,4);runVortex(0,5);closeModal();return view==='vVortex'&&dayCount('vx0')===0}),'runVortex mit gesperrtem Grad: kein Kampf');
  await pg.evaluate(()=>{__ae.save.cleared=300;DFV.set('vortex',3);goView('vVortex')});await pg.waitForTimeout(300);
  await tap('#vVortex [data-vx="0"]');await pg.waitForTimeout(1500);
  ok(await pg.evaluate(()=>view==='vBattle'&&sd.dt==='extrem'&&sd.lootMods===DIFF.mods('extrem','vortex')&&/Extrem/.test(sd.title)),'Wirbel-Tor Extrem startet mit sd.lootMods (extrem, vortex)');
  await pg.evaluate(()=>{bseq++;phase='idle';show('vVortex')});await pg.waitForTimeout(200);
  /* Wochenfest */
  await setTeam(0,300);await pg.evaluate(()=>{openFest()});await pg.waitForTimeout(300);
  const fe=await pg.evaluate(()=>{const sh=document.getElementById('sheet');return{rows:sh.querySelectorAll('.frow').length,ae:!!sh.querySelector('.frow.ae [data-a="ae5"]'),t:sh.innerText}});
  ok(fe.rows===6&&fe.ae&&/Äther/.test(fe.t)&&/Grad-Bonus/.test(fe.t),'Wochenfest: sechs Stufen, Äther mit „Voraussetzung“, Grad-Bonus sichtbar');
  await tap('#sheet [data-a="ae5"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/Äther-Schwierigkeit/.test(document.getElementById('sheet').innerText)),'„Voraussetzung“ im Wochenfest öffnet das Erklärfenster');
  await setTeam(1,300);await pg.evaluate(()=>{runFestBoss(5)});await pg.waitForTimeout(1500);
  ok(await pg.evaluate(()=>view==='vBattle'&&sd.src==='fest'&&sd.dt==='aether'&&sd.lootMods===DIFF.mods('aether','fest')&&sd.L>=900),'Wochenfest Äther startet mit passendem Team (Quelle fest, sd.lootMods)');
  await pg.evaluate(()=>{bseq++;phase='idle';closeModal();show('vAdv')});
  /* Sparsam */
  await pg.evaluate(()=>{__ae.save.opt.q=2;goView('vDungeon')});await pg.waitForTimeout(300);s=await dg();
  ok(s.lo&&s.anim==='none','Sparsam: Äther-Chip ohne Schimmer-Animation');
  await pg.evaluate(()=>{__ae.save.opt.q=0;goView('vDungeon')});await pg.waitForTimeout(300);s=await dg();
  ok(!s.lo&&s.anim==='dfsh','Grafik Hoch: Äther-Chip schimmert');
  ok(errs.length===0,'keine Seitenfehler ('+errs.slice(0,2).join(' | ')+')');
  await b.close();console.log(`Schwierigkeitsgrade: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER:',e.message);process.exit(1)});
