/* Tests für die Turm-Map (Patch 4.14): Vollbild-Ansicht #vTower für den Endlosen Turm (CLAUDE.md §64).
   Aufruf: node tests/turmmap.js <www> [Port]
   Ohne Port: Quelltext, Daten (Meilensteine, Bestleistungen), Bild und Freigabe.
   Mit Port (Server auf <www>, Playwright): Ansicht öffnen, Start, Abholen, Rangliste, Zurück, alter Spielstand. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const html=src('index.html'),meta=src('meta.js'),game=src('game.js'),css=src('style.css'),twv=src('towerview.js');

/* ── Aufbau: eine Ansicht, kein Untermenü mehr ── */
ok(/<section class="view tower" id="vTower"/.test(html),'Ansicht #vTower ist vorhanden');
ok(/id="twMid"/.test(html)&&/id="twBot"/.test(html),'Kopf (twMid) und Fuß (twBot) sind vorhanden');
ok(/<h2>ENDLOSER TURM<\/h2>/.test(html)&&/data-tv="back"/.test(html),'Titel „ENDLOSER TURM“ und Zurück-Knopf');
ok(html.indexOf('towerview.js')>html.indexOf('meta.js'),'towerview.js wird nach meta.js geladen');
ok(!/id="aTower"|card\('aTower'/.test(meta)&&!/aTower/.test(html),'die Karte aTower im Abenteuer-Menü ist entfernt');
ok(/function openTower\(\)\{goView\('vTower'\)\}/.test(meta),'openTower() öffnet die Ansicht statt eines Fensters');
ok(!/twstart|Turm-Übersicht"?>/.test(meta.replace(/Turm-Übersicht/g,'')),'kein altes Turm-Fenster mehr in meta.js');
ok(/tower:openTower/.test(meta),'der Einstieg über die Abenteuer-Kachel (tower) führt in die Ansicht');
ok(/v==='vMap'\|\|v==='vTower'(\|\|v==='vEvent'(\|\|v==='vHunt'(\|\|v==='vArena')?)?)?\?'vAdv'/.test(game),'die Navigation hebt bei vTower „Abenteuer“ hervor');
ok(/v==='vTower'&&typeof TWV!=='undefined'\)TWV\.render\(\)/.test(game),'show() zeichnet die Turm-Map beim Öffnen');

/* ── Logik bleibt unangetastet: nur die Anzeige ruft sie auf ── */
for(const f of['runTower','openTowerCP','claimTowerMs','towerPreview'])ok(new RegExp('function '+f+'\\(').test(meta),f+' steht weiter in meta.js');
ok(!/save\.twr\.[a-z]+\s*(=[^=]|\+=|-=|\+\+)/.test(twv)&&!/T\.[a-z]+\s*(=[^=]|\+=|\+\+)/.test(twv),'towerview.js verändert den Turm-Stand nirgends');
ok(/runTower\(T\.best\+1\)/.test(twv)&&/claimTowerMs/.test(twv)&&/goView\('vTeam'\)/.test(twv)&&/goView\('vGear'/.test(twv)&&/show\('vAdv'\)/.test(twv),'Knöpfe rufen die bekannte Logik auf (Start, Abholen, Team, Ausrüstung, Zurück)');

/* ── Bildschleife (§36): nur Anzeige beim Öffnen, kein Zeichnen im Bild, kein Canvas, kein Zwischenspeicher ── */
ok(!/requestAnimationFrame|setInterval|getContext|new Image|createElement\('canvas'\)|new Map|new Float32Array/.test(twv),'towerview.js zeichnet nicht im Bild und hält keinen Zwischenspeicher');
ok(!/BILD-SCHLEIFE/.test(twv),'towerview.js liegt außerhalb der Bildschleife');

/* ── Daten: Meilensteine und Bestleistungen (reine Funktionen) ── */
const ctx={console,Math,Object};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','sboss.js','gear.js','tower.js'])vm.runInContext(src(f)+'\n',ctx,{filename:f});
vm.runInContext(twv.replace('if(typeof document!==\'undefined\')TWV.init();','')+'\nthis.__V=TWV;this.__T=TOWER',ctx);
const V=ctx.__V,T=ctx.__T;
const st=(best,ms,tsp,runs)=>({best,ms:ms||{},tsp:tsp||0,runs:runs||0,tsp0:0});
{const I=V.info(st(23,{10:1},42,9));ok(I.next===24&&I.best===23&&I.cp===20&&I.nextCp===30&&I.bosses===2&&I.tsp===42&&I.runs===9&&I.every===10,'Kopfdaten: Etage 24, Highscore 23, Checkpoint 20, Boss-Etagen 2');
  ok(JSON.stringify(I.pending)==='[20]','offen ist genau der Meilenstein auf Etage 20')}
{const I=V.info(st(0));ok(I.next===1&&I.cp===0&&I.nextCp===10&&I.pending.length===0&&I.bosses===0,'neuer Spielstand: Etage 1, nichts abholbar')}
{const L=V.milestones(st(23,{10:1}));ok(L[0].F===20&&L[0].state==='open','abholbare Meilensteine stehen zuerst');
  ok(L.filter(m=>m.state==='done').map(m=>m.F).join()==='10','abgeholte erscheinen als „abgeholt“');
  ok(L.filter(m=>m.state==='next').map(m=>m.F).join()==='30,40,50','die drei kommenden Meilensteine folgen dem Checkpoint');
  ok(L.every(m=>m.F%10===0&&m.tier>=1&&m.tsp===T.CFG.tsp.ms),'jeder Eintrag: Etage durch 10 teilbar, Stufe und Splitter aus tower.js');
  ok(L.every(m=>m.tier===T.msTier(m.F)),'die Stufe kommt aus TOWER.msTier, nichts doppelt gerechnet')}
{const ms={};for(let F=10;F<=100;F+=10)ms[F]=1;const L=V.milestones(st(100,ms));
  ok(L.filter(m=>m.state==='done').length===V.CFG.done&&L.filter(m=>m.state==='done').slice(-1)[0].F===100,'bei vielen abgeholten werden nur die letzten '+V.CFG.done+' gezeigt');
  ok(L.filter(m=>m.state==='open').length===0&&L.filter(m=>m.state==='next').map(m=>m.F).join()==='110,120,130','nichts offen, die nächsten drei kommen')}
{const L=V.milestones(st(55,{}));ok(L.filter(m=>m.state==='open').map(m=>m.F).join()==='10,20,30,40,50','mehrere offene Meilensteine in aufsteigender Reihenfolge')}
{const R=V.records(st(23,{10:1,20:1},42,9));const o=Object.fromEntries(R);
  ok(o['Höchste Etage']===23&&o['Letzter Checkpoint']===20&&o['Bezwungene Boss-Etagen']===2&&o['Turm-Splitter']===42&&o['Meilensteine abgeholt']===2&&o['Läufe']===9,'Bestleistungen stimmen mit dem Spielstand überein');
  ok(o['Abschnitt']===T.theme(23).n,'Abschnitt ist das Thema der höchsten Etage');
  ok(R.length===7,'sieben Zeilen in der Rangliste')}
{const o=Object.fromEntries(V.records(st(0)));ok(o['Letzter Checkpoint']==='–'&&o['Abschnitt']==='–','ohne Fortschritt stehen Striche statt Werte')}

/* ── Bild, Größe und Freigabe ── */
const img=path.join(W,'img','tower_map.webp');
ok(fs.existsSync(img),'www/img/tower_map.webp ist vorhanden');
const kb=fs.existsSync(img)?fs.statSync(img).size/1024:0;
ok(kb>5&&kb<=120,'Hintergrundbild ist klein genug ('+kb.toFixed(1)+' KB, höchstens 120 KB)');
{const b=fs.readFileSync(img);ok(b.slice(0,4).toString()==='RIFF'&&b.slice(8,12).toString()==='WEBP','die Datei ist ein echtes WebP')}
ok(/url\(img\/tower_map\.webp\)/.test(css),'style.css verweist auf das Bild (kein Canvas, nur Hintergrund)');
{let tot=0;for(const f of fs.readdirSync(path.join(W,'img')))tot+=fs.statSync(path.join(W,'img',f)).size;ok(tot/1024<=10240,'www/img bleibt unter 10240 KB ('+(tot/1024).toFixed(0)+' KB)')}
{const fr=path.join(W,'..','assets','FREIGABEN.json');ok(fs.existsSync(fr),'assets/FREIGABEN.json ist vorhanden');
  if(fs.existsSync(fr)){const J=JSON.parse(fs.readFileSync(fr,'utf8')).files||{};
    for(const k of['assets/ui/turm-map.jpg','www/img/tower_map.webp']){ok(!!J[k]&&J[k].lizenz&&J[k].quelle&&J[k].freigabe,'Freigabe für '+k+' ist eingetragen');ok(fs.existsSync(path.join(W,'..',k)),k+' existiert (Eintrag ohne Datei wäre ein Fehler)')}}}
ok(fs.existsSync(path.join(W,'..','tools','turm-map.py')),'tools/turm-map.py erzeugt das WebP reproduzierbar');

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)}

/* ── im echten Spiel ── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const set=(best,ms)=>pg.evaluate(([best,ms])=>{__ae.save.twr={best,ms,tsp:42,dn:0,runs:9};goView('vAdv')},[best,ms]);
  await set(23,{10:1});await pg.waitForTimeout(200);
  const adv=await pg.evaluate(()=>({tower:!!document.getElementById('aTower'),txt:document.getElementById('vAdv').innerText}));
  ok(!adv.tower&&!/Endloser Turm/i.test(adv.txt.replace(/\n/g,' ').replace(/Wächter|Wirbel/g,'')),'Abenteuer-Menü zeigt keine Turm-Karte mehr');
  await pg.evaluate(()=>openTower());await pg.waitForTimeout(400);
  const v=await pg.evaluate(()=>{const e=document.getElementById('vTower'),r=e.getBoundingClientRect(),g=document.querySelector('[data-tv="start"]').getBoundingClientRect();
    return{vis:!e.hidden&&getComputedStyle(e).display!=='none',others:[...document.querySelectorAll('.view')].filter(x=>x!==e&&!x.hidden&&getComputedStyle(x).display!=='none').length,
      txt:e.innerText,bg:getComputedStyle(e).backgroundImage,nav:document.querySelector('nav .on,nav .act,nav [aria-current]')?.innerText||'',h:r.height,gh:g.height,gw:g.width,gb:g.bottom,vh:innerHeight}});
  ok(v.vis&&v.others===0,'die Turm-Map ist die einzige sichtbare Ansicht');
  ok(/ENDLOSER TURM/.test(v.txt)&&/AKTUELLE EBENE\s*24/.test(v.txt)&&/Highscore: Etage 23/.test(v.txt),'zeigt Titel, aktuelle Ebene 24 und Highscore 23');
  ok(/HERAUSFORDERUNG STARTEN/.test(v.txt)&&/Belohnungen \(1\)/.test(v.txt)&&/Rangliste/.test(v.txt)&&/Zurück/.test(v.txt),'zeigt Start, Belohnungen (1), Rangliste und Zurück');
  ok(/tower_map\.webp/.test(v.bg),'das Turm-Bild ist als Hintergrund gesetzt');
  ok(v.gh>=48&&v.gw>=200&&v.gb<=v.vh,'der Start-Knopf ist groß genug (Höhe '+Math.round(v.gh)+', Breite '+Math.round(v.gw)+') und im Bild');
  /* Belohnungen: abholen */
  await pg.click('[data-tv="ms"]');await pg.waitForTimeout(250);
  let m=await pg.evaluate(()=>document.querySelector('.modal,#modal')?.innerText||document.body.innerText);
  ok(/Belohnungen/.test(m)&&/Etage 20/.test(m)&&/abholbar/.test(m)&&/Etage 10/.test(m)&&/abgeholt/.test(m)&&/kommt/.test(m),'Belohnungen: Etage 20 abholbar, 10 abgeholt, weitere kommen');
  const before=await pg.evaluate(()=>({g:__ae.save.gems,t:__ae.save.twr.tsp,ms:Object.keys(__ae.save.twr.ms).length,items:(__ae.save.gear||[]).length}));
  await pg.click('[data-a="claim"]');await pg.waitForTimeout(400);
  const after=await pg.evaluate(()=>({t:__ae.save.twr.tsp,ms:Object.keys(__ae.save.twr.ms).length,txt:document.getElementById('vTower').innerText}));
  ok(after.ms===2&&after.t>before.t,'Abholen markiert Etage 20 als abgeholt und zahlt Turm-Splitter aus ('+before.t+' → '+after.t+')');
  ok(await pg.evaluate(()=>/Meilensteine/.test(document.getElementById('modal')?.innerText||'')),'nach dem Abholen erscheint das bekannte Belohnungsfenster („Meilensteine“)');
  await pg.click('[data-a="tw"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!/Belohnungen \(\d\)/.test(document.getElementById('vTower').innerText)),'nach dem Abholen steht keine Zahl mehr am Knopf');
  /* Rangliste */
  await pg.evaluate(()=>{const o=document.querySelector('[data-a="x"]');if(o)o.click()});
  await pg.click('[data-tv="rank"]');await pg.waitForTimeout(250);
  m=await pg.evaluate(()=>document.body.innerText);
  ok(/Rangliste/.test(m)&&/Höchste Etage\s*23/.test(m)&&/Letzter Checkpoint\s*20/.test(m)&&/Bezwungene Boss-Etagen\s*2/.test(m)&&/Läufe\s*9/.test(m),'Rangliste zeigt die persönlichen Bestleistungen');
  await pg.evaluate(()=>{const o=document.querySelector('[data-a="x"]');if(o)o.click()});await pg.waitForTimeout(200);
  /* Einstiegsknöpfe */
  const ch=await pg.evaluate(()=>[...document.querySelectorAll('[data-tv="from"]')].map(x=>+x.dataset.f));
  ok(ch.length>=1&&ch.every(f=>f<=24)&&!ch.includes(24),'Einstiegsknöpfe „Ab Etage N“ ohne die nächste Etage selbst ('+ch.join(',')+')');
  /* Team und Ausrüstung */
  await pg.click('[data-tv="team"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('vTeam').hidden),'„Team anpassen“ öffnet die Heldenansicht der Aufstellung');
  await pg.evaluate(()=>openTower());await pg.waitForTimeout(250);
  await pg.click('[data-tv="gear"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('vGear').hidden),'„Ausrüstung“ öffnet die Ausrüstung');
  /* Start führt in einen Kampf, mit der Turm-Etage */
  await pg.evaluate(()=>openTower());await pg.waitForTimeout(250);
  await pg.click('[data-tv="start"]');await pg.waitForTimeout(1200);
  const bt=await pg.evaluate(()=>({view:[...document.querySelectorAll('.view')].find(x=>!x.hidden&&getComputedStyle(x).display!=='none')?.id,tw:!!(window.__ae&&__ae.curStage&&__ae.curStage.tower)||/Etage 2[45]/.test(document.body.innerText)}));
  ok(/vBattle|vFight|vBt/.test(bt.view||'')||bt.tw,'„HERAUSFORDERUNG STARTEN“ beginnt einen Kampf auf der nächsten Etage ('+bt.view+')');
  /* Zurück */
  await pg.evaluate(()=>{goView('vAdv');openTower()});await pg.waitForTimeout(250);
  await pg.click('[data-tv="back"]');await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>!document.getElementById('vAdv').hidden&&document.getElementById('vTower').hidden),'Zurück führt ins Abenteuer-Menü');
  /* alter Spielstand ohne twr / mit Lücken */
  const old=await pg.evaluate(()=>{try{__ae.save.twr={best:0,ms:{},tsp:0,dn:0,runs:0};goView('vAdv');openTower();return document.getElementById('vTower').innerText}catch(e){return 'FEHLER '+e.message}});
  ok(/AKTUELLE EBENE\s*1/.test(old)&&/Highscore: Etage 0/.test(old)&&!/NaN|undefined/.test(old),'neuer/leerer Spielstand: Etage 1, Highscore 0, keine NaN-Werte');
  ok(errs.length===0,'keine Seitenfehler '+errs.join('|').slice(0,100));
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
