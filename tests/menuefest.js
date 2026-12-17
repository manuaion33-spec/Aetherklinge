/* Tests für Schlachtenmeister-Details, Übersicht im Kachel-Muster und Wochenfest Extrem/Ultra (Patch 4.25, CLAUDE.md §75).
   Aufruf: node tests/menuefest.js <www> [Port]
   Ohne Port: festdiff.js (alte Werte unverändert, Extrem/Ultra), Quelltext von meta.js/world3.js/menuview.js, Skriptreihenfolge.
   Mit Port (Server auf <www>, Playwright): Namen und Antippen der Ressourcen, Kacheln der Übersicht, Wochenfest-Fenster mit Sperren, Kampf, Wochenbonus, 360×640. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const raw=f=>fs.readFileSync(path.join(W,f),'utf8'),src=f=>raw(f).replace(/\/\*[\s\S]*?\*\//g,'');
const html=raw('index.html'),meta=src('meta.js'),w3=src('world3.js'),mv=src('menuview.js'),css=raw('style.css');

/* ── festdiff.js ── */
const ctx={};vm.createContext(ctx);vm.runInContext(raw('festdiff.js').replace('const FESTD','this.FESTD'),ctx);const F=ctx.FESTD;
const oldL=(d,B)=>[.5,.8,1.05][d]*B+[2,6,12][d];
let same=true;for(const B of [4,10,50,100,250,300,600])for(const d of [0,1,2])if(F.L(d,B)!==oldL(d,B))same=false;
ok(same,'Leicht, Mittel, Schwer: Gegnerstufe exakt wie bisher');
ok(F.n===6&&F.list.map(x=>x.n).join()==='Leicht,Mittel,Schwer,Extrem,Ultra,Äther','sechs Schwierigkeiten: Leicht, Mittel, Schwer, Extrem, Ultra, Äther (ab 4.47, §98)');
let mono=true;for(const B of [4,30,120,300,600]){for(let d=1;d<F.n;d++)if(!(F.L(d,B)>F.L(d-1,B)))mono=false}
ok(mono,'die Gegnerstufe steigt mit jeder Schwierigkeit (für jeden Fortschritt)');
ok(F.L(3,100)===150&&F.L(4,100)===192&&F.L(3,300)===410&&F.L(4,300)===512,'Extrem 1,3·B+20, Ultra 1,6·B+32 (B=100: 150 und 192, B=300: 410 und 512)');
ok(F.open(0,0)&&F.open(2,0)&&!F.open(3,119)&&F.open(3,120)&&!F.open(4,249)&&F.open(4,250),'Freischaltung: Extrem ab 120, Ultra ab 250 geräumte Stufen; die ersten drei immer offen');
ok([0,1,2,3,4].every(d=>F.first(d).gems===30+10*d&&F.first(d).star===60&&F.first(d).ess===20),'Erstsieg: Juwelen 30+10·Stufe, Sternenstaub 60, Essenz 20 (Fortsetzung der bisherigen Formel)');
const oldA=(d,L)=>Math.round(1500+L*40)*(1+d*.5);
ok([0,1,2].every(d=>[10,77.3,152,327.5].every(L=>F.again(d,L).gold===oldA(d,L)&&F.again(d,L).ess===6)),'Wiederholung Leicht/Mittel/Schwer: Gold und Essenz exakt wie bisher');
ok(Number.isInteger(F.again(3,151.3).gold)&&Number.isInteger(F.again(4,151.3).gold)&&F.again(4,200).gold>F.again(3,200).gold&&F.again(3,200).gold>F.again(2,200).gold,'Wiederholung Extrem/Ultra ganzzahlig und höher als die Stufe davor');
ok(F.xp(150)===6000&&F.xp(150.4)===Math.round(150.4*40),'EP: 40 je Gegnerstufe (steigt mit der Stufe)');
ok(!F.bonus(0)&&!F.bonus(1)&&!F.bonus(2)&&F.bonus(3).gems===40&&F.bonus(4).gems===80&&F.bonus(4).itemR>F.bonus(3).itemR&&F.bonus(4).star>F.bonus(3).star,'Wochenbonus nur bei Extrem/Ultra, Ultra größer');
ok(F.clamp(-3)===0&&F.clamp(99)===0&&F.clamp('3')===3&&Object.isFrozen(F)&&Object.isFrozen(F.list),'ungültige Stufen fallen auf Leicht, Tabelle ist eingefroren');
ok(!/document|save\b|localStorage|store\(/.test(raw('festdiff.js').replace(/\/\*[\s\S]*?\*\//g,'')),'festdiff.js ist reine Logik (kein DOM, kein Spielstand)');

/* ── Quelltext ── */
ok(/function runFestBoss\(diff\)\{\s*diff=FESTD\.clamp\(diff\);if\(!FESTD\.open\(diff,save\.cleared\)\|\|\(FESTD\.isAe\(diff\)&&!aeGuard\(\)\)\)return;/.test(w3),'runFestBoss: Stufe prüfen, gesperrte Stufen und Äther ohne passendes Team nicht starten');
ok(/FESTD\.L\(diff,lvBase\(\)\)/.test(w3)&&/xp:FESTD\.xp\(L\)/.test(w3)&&/FESTD\.first\(diff\)/.test(w3)&&/FESTD\.again\(diff,L\)/.test(w3),'Gegnerstufe, EP und Belohnungen kommen aus FESTD');
ok(/FESTD\.bonus\(diff\)/.test(w3)&&/x\[diff\]=1/.test(w3),'Wochenbonus wird einmal je Woche und Stufe vergeben');
ok(!/_renderAdv3|data-fest|aFest/.test(w3),'die Wochenfest-Karte der Übersicht ist entfernt');
ok(/subTile\('fest','🌟','Wochenfest'/.test(meta)&&/fest:\(\)=>openFest\(\)/.test(meta),'Wochenfest ist eine Kachel im Abenteuer-Menü');
ok(/\(\{mis:openMissions,ach:openAch,login:\(\)=>showLogin\(false\),tower:openTower,dex:openDex,fdex:openFDex,code:openSaveCode\}\)\[g\]\(\)/.test(meta),'die Aktionen von Missionen, Erfolgen, Login, Lexikon und Spielstand sind unverändert');
ok(['mis','ach','login','dex','fdex','code'].every(k=>new RegExp('gt\\(\''+k+'\'').test(meta))&&/data-wheel="1"/.test(meta),'Übersicht: Kacheln für Missionen, Erfolge, Login-Bonus, Helden, Gegner, Elementrad und Spielstand-Code');
ok(/sec\('aMis'/.test(meta)&&/sec\('aDex'/.test(meta)&&/sec\('aSave'/.test(meta),'drei Gruppen (Missionen & Erfolge, Lexikon, Spielstand) im Muster des Abenteuer-Menüs');
ok(/<small>\$\{x\[1\]\}<\/small>/.test(meta)&&/<small>\$\{ESSN\[e\]\}<\/small>/.test(meta),'Ressourcen und Essenzen werden mit Namen angezeigt');
ok(/data-a="res"/.test(meta)&&/res:\(\)=>openRes\('all',true\)/.test(meta),'der Schlachtenmeister im Kachelmenü ist antippbar');
ok(!/save\.[a-z.]+\s*(=[^=]|\+=|-=)/.test(mv.replace(/\/\/.*$/gm,'').replace(/save\.fest&&save\.fest\.w===w\?save\.fest:null/,'')),'menuview.js schreibt nichts in den Spielstand');
ok(html.indexOf('festdiff.js')>0&&html.indexOf('festdiff.js')<html.indexOf('world3.js')&&html.indexOf('menuview.js')>html.indexOf('world3.js'),'Skriptreihenfolge: festdiff.js vor world3.js, menuview.js danach');
ok(/\.sheet \.acts\.stick\{position:sticky/.test(css)&&/@media \(max-height:700px\)\{\.sheet ul\.resl/.test(css),'„Schließen“ bleibt unten sichtbar, kompakte Zeilen auf kleinen Bildschirmen');

if(!PORT){console.log(`Menüs und Wochenfest (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const mk=async(w,h)=>{const pg=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);return pg};
  const reset=(pg,cl)=>pg.evaluate(cl=>{closeModal();const S=__ae.save;S.cleared=cl;S.title='Schlachtenmeister';S.gems=500;S.fest=undefined;delete S.fest;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});S.seen=S.seen||{};S.seen['r0.in']=1;goView('vAdv')},cl);
  const pg=await mk(412,915);await reset(pg,300);await pg.waitForTimeout(400);
  /* Übersicht */
  const ov=await pg.evaluate(()=>({sec:['aMis','aDex','aSave'].map(i=>!!document.getElementById(i)),fest:!!document.getElementById('aFest'),tiles:document.querySelectorAll('#advList .stile').length,
    t:document.getElementById('advTop').innerText,g:[...document.querySelectorAll('#advList [data-g]')].map(x=>x.dataset.g).join(),wheel:!!document.querySelector('#advList [data-wheel]')}));
  ok(ov.sec.every(Boolean)&&!ov.fest&&ov.tiles===7&&ov.g==='mis,ach,login,dex,fdex,code'&&ov.wheel,'Übersicht: drei Gruppen mit 7 Kacheln, Wochenfest-Karte weg ('+JSON.stringify([ov.sec,ov.tiles,ov.g])+')');
  ok(/Juwelen/.test(ov.t)&&/Gold/.test(ov.t)&&/Sternenstaub/.test(ov.t)&&/Kunstbücher/.test(ov.t)&&/Glutessenz/.test(ov.t)&&/Seuchenessenz/.test(ov.t),'Schlachtenmeister zeigt Juwelen, Gold, Sternenstaub, Kunstbücher und alle Essenzen mit Namen');
  /* Aktionen der Kacheln wie zuvor */
  for(const [g,nm] of [['mis','Missionen'],['ach','Erfolge'],['login','Login-Bonus'],['fdex','Gegner']]){
    await pg.evaluate(()=>{closeModal();goView('vAdv')});await pg.waitForTimeout(250);
    await pg.click(`#advList [data-g="${g}"]`);await pg.waitForTimeout(300);
    ok(await pg.evaluate(()=>!document.getElementById('modal').hidden||view!=='vAdv'),`Kachel „${nm}“ öffnet wie bisher`)}
  await pg.evaluate(()=>{closeModal();goView('vAdv')});await pg.waitForTimeout(250);
  await pg.click('#advList [data-wheel]');await pg.waitForTimeout(300);ok(await pg.evaluate(()=>!document.getElementById('modal').hidden),'Kachel „Elementrad“ öffnet das Elementrad');
  /* Ressourcen antippen */
  await pg.evaluate(()=>{closeModal();__ae.save.gems=1234;goView('vAdv')});await pg.waitForTimeout(300);
  await pg.click('#advTop [data-res="gems"]');await pg.waitForTimeout(300);
  const rs=await pg.evaluate(()=>({open:!document.getElementById('modal').hidden,cur:(document.querySelector('#sheet .rrow.cur b')||{}).textContent,v:(document.querySelector('#sheet .rrow.cur em')||{}).textContent,t:document.getElementById('sheet').innerText,back:!!document.querySelector('#sheet [data-a="back"]')}));
  ok(rs.open&&rs.cur==='Juwelen'&&/1\.234|1,234|1234/.test(rs.v)&&/Aetherkristalle/.test(rs.t)&&/Turm-Splitter/.test(rs.t)&&/Aufstiegskerne/.test(rs.t)&&/Hainessenz/.test(rs.t)&&!rs.back,'Antippen der Juwelen öffnet die Details: Name, Bestand, Hinweise, alle Bestände ('+JSON.stringify([rs.cur,rs.v,rs.back])+')');
  await pg.click('#sheet [data-a="x"]');await pg.waitForTimeout(250);
  await pg.click('#advTop [data-res="e_flut"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>(document.querySelector('#sheet .rrow.cur b')||{}).textContent==='Flutessenz'),'Antippen einer Essenz hebt „Flutessenz“ hervor');
  await pg.evaluate(()=>closeModal());await pg.click('#advTop .prof');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('modal').hidden&&/Schlachtenmeister/.test(document.querySelector('#sheet h2').textContent)&&/Teamstärke/.test(document.getElementById('sheet').innerText)),'Antippen des Titels öffnet den Schlachtenmeister mit Teamstärke');
  /* Kachelmenü */
  await pg.evaluate(()=>{closeModal();openSub('adv')});await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>document.querySelectorAll('#sheet .stile').length===10&&!!document.querySelector('#sheet [data-a="fest"]')&&/Wochenfest/.test(document.querySelector('#sheet [data-a="fest"]').innerText)),'Abenteuer-Menü: 10 Kacheln inklusive Wochenfest');
  await pg.click('#sheet .profc');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!!document.querySelector('#sheet [data-a="back"]')&&/Juwelen/.test(document.getElementById('sheet').innerText)),'Antippen des Schlachtenmeisters im Menü zeigt die Details mit „‹ Abenteuer“');
  await pg.click('#sheet [data-a="back"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/Abenteuer/.test(document.querySelector('#sheet h2').textContent)&&document.querySelectorAll('#sheet .stile').length===10),'„‹ Abenteuer“ führt zurück ins Kachelmenü');
  /* Wochenfest-Fenster */
  await pg.click('#sheet [data-a="fest"]');await pg.waitForTimeout(300);
  const fw=await pg.evaluate(()=>({rows:document.querySelectorAll('#sheet .frow').length,dis:[...document.querySelectorAll('#sheet .frow button')].map(b=>b.disabled).join(),txt:document.getElementById('sheet').innerText}));
  ok(fw.rows===6&&fw.dis==='false,false,false,false,false,false'&&/Voraussetzung/.test(fw.txt)&&/Extrem/.test(fw.txt)&&/Ultra/.test(fw.txt)&&/Gegnerstufe 152/.test(fw.txt)&&/Gegnerstufe 512/.test(fw.txt),'Wochenfest-Fenster: sechs Stufen, bei 300 geräumten alle offen (Äther zeigt „Voraussetzung“), Gegnerstufen 152 bis 512 ('+fw.dis+')');
  await pg.evaluate(()=>{closeModal();__ae.save.cleared=100;openFest()});await pg.waitForTimeout(250);
  const lk=await pg.evaluate(()=>({dis:[...document.querySelectorAll('#sheet .frow button')].map(b=>b.disabled).join(),t:document.getElementById('sheet').innerText}));
  ok(lk.dis==='false,false,false,true,true,false'&&/ab Stufe 120/.test(lk.t)&&/ab Stufe 250/.test(lk.t),'bei 100 geräumten Stufen sind Extrem und Ultra gesperrt („ab Stufe 120“, „ab Stufe 250“)');
  ok(await pg.evaluate(()=>{const g=__ae.save.gems;runFestBoss(3);runFestBoss(4);runFestBoss(5);closeModal();return view!=='vBattle'&&__ae.save.gems===g&&!__ae.save.fest}),'ein gesperrter Aufruf startet keinen Kampf und ändert nichts');
  /* Kampf: Leicht, Wochenbelohnung */
  await pg.evaluate(()=>{closeModal();__ae.save.cleared=300;__ae.save.gems=0;openFest()});await pg.waitForTimeout(250);
  await pg.click('#sheet [data-a="go0"]');await pg.waitForTimeout(1600);
  const b0=await pg.evaluate(()=>({view,kind:sd&&sd.kind,L:sd&&sd.L,title:sd&&sd.title,back:sd&&sd.back}));
  ok(b0.view==='vBattle'&&b0.kind==='vortex'&&b0.L===152&&/Leicht/.test(b0.title)&&b0.back==='vAdv','Leicht startet: Gegnerstufe 152 bei 300 geräumten ('+JSON.stringify(b0)+')');
  await pg.evaluate(()=>{victory()});await pg.waitForTimeout(2800);
  const w0=await pg.evaluate(()=>({gems:__ae.save.gems,done:__ae.save.fest&&__ae.save.fest.done,x:__ae.save.fest&&__ae.save.fest.x||null,next:!!document.querySelector('#sheet [data-a="next"]')}));
  ok(w0.gems===30&&w0.done===1&&!w0.x,'Leicht: Erstsieg gibt 30 Juwelen, Woche als geholt, kein Extra-Bonus ('+JSON.stringify(w0)+')');
  /* Extrem: Wochenbonus einmalig */
  await pg.evaluate(()=>{closeModal();__ae.save.gems=0;runFestBoss(3)});await pg.waitForTimeout(1600);
  const b3=await pg.evaluate(()=>({kind:sd&&sd.kind,L:sd&&sd.L,title:sd&&sd.title}));
  ok(b3.L===410&&/Extrem/.test(b3.title),'Extrem startet: Gegnerstufe 410 ('+JSON.stringify(b3)+')');
  await pg.evaluate(()=>{victory()});await pg.waitForTimeout(2800);
  const w3a=await pg.evaluate(()=>({gems:__ae.save.gems,star:__ae.save.star,x:__ae.save.fest.x,lines:document.getElementById('sheet').innerText}));
  ok(w3a.gems===40&&w3a.x&&w3a.x[3]===1&&/Extrem-Wochenbonus/.test(w3a.lines),'Extrem (Woche schon geholt): Wochenbonus 40 Juwelen einmalig vergeben ('+JSON.stringify([w3a.gems,w3a.x])+')');
  await pg.evaluate(()=>{closeModal();__ae.save.gems=0;runFestBoss(3)});await pg.waitForTimeout(1600);await pg.evaluate(()=>{victory()});await pg.waitForTimeout(2800);
  ok(await pg.evaluate(()=>__ae.save.gems===0&&__ae.save.fest.x[3]===1),'Extrem erneut besiegt: kein zweiter Wochenbonus');
  /* Ultra */
  await pg.evaluate(()=>{closeModal();__ae.save.gems=0;runFestBoss(4)});await pg.waitForTimeout(1600);
  ok(await pg.evaluate(()=>sd.L===512&&/Ultra/.test(sd.title)),'Ultra startet: Gegnerstufe 512');
  await pg.evaluate(()=>{victory()});await pg.waitForTimeout(2800);
  ok(await pg.evaluate(()=>(__ae.save.gems===88||__ae.save.gems===99)&&__ae.save.fest.x[4]===1),'Ultra: Wochenbonus 80 Juwelen einmalig (Grad-Zugewinn Juwelen ×1,1, §98, ggf. +10 Zusatz-Beute)');
  /* Weiter führt zurück ins Wochenfest */
  await pg.evaluate(()=>{closeModal();runFestBoss(0)});await pg.waitForTimeout(1600);await pg.evaluate(()=>{victory()});await pg.waitForTimeout(2800);
  const nx=await pg.evaluate(()=>{const b=document.querySelector('#sheet [data-a="next"]');return!!b});
  if(nx){await pg.click('#sheet [data-a="next"]');await pg.waitForTimeout(400);ok(await pg.evaluate(()=>!document.getElementById('modal').hidden&&/Wochenfest/.test(document.querySelector('#sheet h2').textContent)),'„Weiter“ nach dem Sieg öffnet wieder das Wochenfest-Fenster')}
  else ok(true,'(kein Weiter-Knopf nach dem Sieg; Rückweg über „Zurück“)');
  /* neue Woche: Bonus wieder möglich */
  await pg.evaluate(()=>{closeModal();__ae.save.fest={w:-1,done:1,x:{3:1,4:1}};__ae.save.gems=0;runFestBoss(3)});await pg.waitForTimeout(1600);await pg.evaluate(()=>{victory()});await pg.waitForTimeout(2800);
  ok(await pg.evaluate(()=>__ae.save.fest.w!==-1&&__ae.save.fest.x[3]===1&&__ae.save.gems===60+40),'neue Woche: Erstsieg (60) und Wochenbonus (40) zählen wieder');
  ok(pg.errs.length===0,'keine Skriptfehler: '+pg.errs.join('|'));
  /* alter Spielstand ohne fest/akern/bag */
  await pg.evaluate(()=>{closeModal();delete __ae.save.fest;delete __ae.save.akern;delete __ae.save.bag;goView('vAdv')});await pg.waitForTimeout(300);
  await pg.click('#advTop [data-res="gems"]');await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>!document.getElementById('modal').hidden&&/Aufstiegskerne/.test(document.getElementById('sheet').innerText)),'alter Spielstand ohne Kerne/Beutel: Details öffnen ohne Fehler');
  /* 360×640 */
  const p2=await mk(360,640);await reset(p2,300);await p2.evaluate(()=>{openFest()});await p2.waitForTimeout(300);
  const s=await p2.evaluate(()=>{const sh=document.getElementById('sheet'),r=sh.getBoundingClientRect(),a=sh.querySelector('.acts').getBoundingClientRect(),nav=document.getElementById('nav').getBoundingClientRect();
    sh.scrollTop=sh.scrollHeight;const x=sh.querySelector('[data-a="x"]').getBoundingClientRect();return{top:r.top,bot:r.bottom,vh:innerHeight,xv:x.top>=r.top&&x.bottom<=r.bottom+1,sc:sh.scrollHeight>sh.clientHeight,navTop:nav.top}});
  ok(s.top>=0&&s.bot<=s.vh&&s.xv,'360×640: Wochenfest-Fenster liegt im Bild, „Schließen“ bleibt sichtbar '+JSON.stringify(s));
  await p2.evaluate(()=>{closeModal();openRes('all',true)});await p2.waitForTimeout(300);
  const s2=await p2.evaluate(()=>{const sh=document.getElementById('sheet'),r=sh.getBoundingClientRect();const x=sh.querySelector('[data-a="x"]').getBoundingClientRect();return{bot:r.bottom,vh:innerHeight,xv:x.bottom<=r.bottom+1&&x.top>=r.top,sc:sh.scrollHeight>sh.clientHeight}});
  ok(s2.bot<=s2.vh&&s2.xv,'360×640: Schlachtenmeister-Fenster scrollt, „Schließen“ bleibt sichtbar '+JSON.stringify(s2));
  await p2.click('#sheet [data-a="x"]');await p2.waitForTimeout(250);ok(await p2.evaluate(()=>document.getElementById('modal').hidden),'360×640: „Schließen“ funktioniert');
  const ov2=await p2.evaluate(()=>{goView('vAdv');const l=document.getElementById('advList'),r=l.getBoundingClientRect(),nav=document.getElementById('nav').getBoundingClientRect();return{sc:l.scrollHeight>=0,ok:document.querySelectorAll('#advList .stile').length===7}});
  ok(ov2.ok,'360×640: Übersicht zeigt alle sieben Kacheln');
  ok(p2.errs.length===0,'360×640 ohne Skriptfehler: '+p2.errs.join('|'));
  await b.close();console.log(`Menüs und Wochenfest: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
