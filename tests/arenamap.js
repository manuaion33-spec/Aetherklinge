/* Tests für die Arena-Map (Patch 4.17): Vollbild-Ansicht #vArena für die Arena (CLAUDE.md §67).
   Aufruf: node tests/arenamap.js <www> [Port]
   Ohne Port: Quelltext, Daten (Rang, Gegner, Tagesgrenze), Bild und Freigabe.
   Mit Port (Server auf <www>, Playwright): Ansicht öffnen, Gegner wechseln, Kampf starten, Zurück, alter Spielstand, kleiner Bildschirm. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const html=src('index.html'),meta=src('meta.js'),game=src('game.js'),css=src('style.css'),arv=src('arenaview.js');

/* ── Aufbau: eine Ansicht, keine Karte mehr im Abenteuer-Menü ── */
ok(/<section class="view arena" id="vArena"/.test(html),'Ansicht #vArena ist vorhanden');
ok(/id="arBot"/.test(html)&&/<h2>ARENA<\/h2>/.test(html)&&/data-ar="back"/.test(html),'Titel „ARENA“, Zurück-Knopf und Inhaltsfeld (arBot)');
ok(html.indexOf('arenaview.js')>html.indexOf('meta.js'),'arenaview.js wird nach meta.js geladen');
ok(!/aArena/.test(meta)&&!/aArena/.test(html),'die Karte aArena im Abenteuer-Menü ist entfernt');
ok(!/data-g="arena"/.test(meta)&&!/\barena:openArena\b/.test(meta),'kein Knopf und kein Eintrag der alten Karte mehr');
ok(/function openArena\(\)\{arenaOpp\(\);goView\('vArena'\)\}/.test(meta)&&!/modal\(`<h2>Arena<\/h2>/.test(meta),'openArena öffnet direkt die Map (das alte Fenster ist entfernt)');
ok(/arena:\(\)=>\{closeModal\(\);openArena\(\)\}/.test(meta),'die Kachel „Arena“ im Untermenü führt weiter in die Arena');
ok(/\|\|v==='vArena'[^?]*\?'vAdv'/.test(game),'die Navigation hebt bei vArena „Abenteuer“ hervor');
ok(/v==='vArena'&&typeof ARV!=='undefined'\)ARV\.render\(\)/.test(game),'show() zeichnet die Map beim Öffnen');
ok(/\|\|view==='vArena'[^)]*\)m='map'/.test(game)||/\bvArena:'map'/.test(src('audioslots.js')),'in der Map läuft die Kartenmusik');   /* ab §105 steht die Zuordnung Ansicht → Musik in audioslots.js (AUD.VIEW) */

/* ── Logik bleibt: Gegner, Kampf, Punkte und Belohnung stehen weiter in meta.js ── */
for(const f of['oppTeam','runArena','arenaOpp','rankOf'])ok(new RegExp('(function '+f+'\\(|const '+f+'=)').test(meta),f+' steht weiter in meta.js');
ok(/save\.arena\.pts\+=25;save\.arena\.win\+\+;bump\('arena'\)/.test(meta)&&/useDay\('arena'\)/.test(meta)&&/R\.gold\+=800/.test(meta),'Sieg: +25 Punkte, Belohnung und Gold wie bisher');
ok(/save\.arena\.pts=Math\.max\(0,save\.arena\.pts-10\)/.test(meta)&&/sd\.noRetry=true/.test(meta),'Niederlage: −10 Punkte, kein Wiederholen wie bisher');
ok(/kind:'arena',back:'vArena',title:/.test(meta),'der Kampf kehrt nach dem Ende in die Map zurück (back:\'vArena\')');
ok(/R\.next=openArena/.test(meta),'nach einem Sieg führt „Weiter“ in die Arena-Map');
ok(/runArena\(\)/.test(arv)&&/oppTeam\(\)/.test(arv)&&/show\('vAdv'\)/.test(arv),'Knöpfe rufen die bekannte Logik auf (Kämpfen, Anderer Gegner, Zurück)');
ok(!/save\.arena\.(pts|win|day|n)\s*(=[^=]|\+=|-=|\+\+)/.test(arv)&&/save\.arena\.opp=oppTeam\(\)/.test(arv),'arenaview.js verändert nur den Gegner (save.arena.opp), keine Punkte oder Siege');

/* ── Bildschleife (§36): nur Anzeige beim Öffnen, kein Zeichnen im Bild, kein Canvas, kein Zwischenspeicher ── */
ok(!/requestAnimationFrame|setInterval|getContext|new Image|createElement\('canvas'\)|new Map|new Float32Array/.test(arv),'arenaview.js zeichnet nicht im Bild und hält keinen Zwischenspeicher');
ok(!/BILD-SCHLEIFE/.test(arv),'arenaview.js liegt außerhalb der Bildschleife');

/* ── Daten (reine Funktion) ── */
const ctx={console,Math,Object};vm.createContext(ctx);
vm.runInContext(arv.replace("if(typeof document!=='undefined')ARV.init();",'')+'\nthis.__V=ARV',ctx);
const V=ctx.__V;
const opp={n:'Orden der Glut',pts:543,list:[{id:1,ev:0},{id:2,ev:1},{id:3,ev:2},{id:4,ev:0},{id:5,ev:3}]};
{const a=V.info([500,'Gold','#ffd34a'],520,7,opp,2);
  ok(a.rank==='Gold'&&a.color==='#ffd34a'&&a.pts===520&&a.wins===7,'Rang, Farbe, Punkte und Siege kommen unverändert an');
  ok(a.left===3&&a.perDay===5&&a.win===25&&a.lose===10,'Rest der Tagesgrenze 3/5, Sieg +25, Niederlage −10');
  ok(a.opp.n==='Orden der Glut'&&a.opp.pts===543&&a.opp.list.length===5&&a.opp.list[4].ev===3,'Gegner: Name, Punkte und fünf Helden mit Entwicklung')}
ok(V.info([0,'Bronze','#c08a5a'],0,0,opp,0).left===5&&V.info([0,'Bronze','#c08a5a'],0,0,opp,5).left===0&&V.info([0,'Bronze','#c08a5a'],0,0,opp,9).left===0,'Tagesgrenze: 5, 0 und nie negativ');

/* ── Bild, Größe und Freigabe ── */
const img=path.join(W,'img','arena_map.webp');
ok(fs.existsSync(img),'www/img/arena_map.webp ist vorhanden');
const kb=fs.existsSync(img)?fs.statSync(img).size/1024:0;
ok(kb>5&&kb<=45,'Hintergrundbild ist klein genug ('+kb.toFixed(1)+' KB, höchstens 45 KB)');
{const b=fs.readFileSync(img);ok(b.slice(0,4).toString()==='RIFF'&&b.slice(8,12).toString()==='WEBP','die Datei ist ein echtes WebP')}
ok(/url\(img\/arena_map\.webp\)/.test(css),'style.css verweist auf das Bild (kein Canvas, nur Hintergrund)');
{let tot=0;const walk=d=>{for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?walk(p):tot+=fs.statSync(p).size}};walk(path.join(W,'img'));
  ok(tot/1024<=10240,'www/img bleibt unter 10240 KB ('+(tot/1024).toFixed(0)+' KB)')}
{const fr=path.join(W,'..','assets','FREIGABEN.json');ok(fs.existsSync(fr),'assets/FREIGABEN.json ist vorhanden');
  if(fs.existsSync(fr)){const J=JSON.parse(fs.readFileSync(fr,'utf8')).files||{};
    for(const k of['assets/ui/arena-map.png','www/img/arena_map.webp']){ok(!!J[k]&&J[k].lizenz&&J[k].quelle&&J[k].freigabe,'Eintrag für '+k+' ist vorhanden');ok(fs.existsSync(path.join(W,'..',k)),k+' existiert (Eintrag ohne Datei wäre ein Fehler)')}
    ok(/Eigene Arbeit/.test(J['www/img/arena_map.webp'].lizenz)&&/keine fremde Vorlage/.test(J['www/img/arena_map.webp'].lizenz)&&/tools\/arena-map\.py/.test(J['www/img/arena_map.webp'].quelle),'Herkunft: eigene Arbeit, per Skript erzeugt, keine fremde Vorlage')
    ok(!Object.keys(J).some(k=>/arena-map\.jpg/.test(k)),'der Eintrag des verworfenen Stock-Bildes (arena-map.jpg) ist entfernt')}}
ok(fs.existsSync(path.join(W,'..','tools','arena-map.py')),'tools/arena-map.py erzeugt das WebP reproduzierbar');
ok(!fs.existsSync(path.join(W,'..','assets','ui','arena-map.jpg')),'das verworfene Stock-Bild (assets/ui/arena-map.jpg) liegt nicht mehr im Repo');
{const py=fs.readFileSync(path.join(W,'..','tools','arena-map.py'),'utf8');ok(!/Image\.open\(/.test(py)&&/np\.mgrid/.test(py),'der Generator öffnet keine Bilddatei als Vorlage, sondern berechnet das Bild');
  ok(fs.readFileSync(path.join(W,'..','assets','ui','arena-map.png')).slice(1,4).toString()==='PNG'&&fs.readFileSync(path.join(W,'..','assets','ui','arena-map.png')).readUInt32BE(16)===320,'die Quelle assets/ui/arena-map.png ist ein PNG mit 320 Pixel Breite')}

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)}

/* ── im echten Spiel ── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const reset=(o)=>pg.evaluate((o)=>{const S=__ae.save;S.cleared=o.cleared;S.arena.pts=o.pts;S.arena.win=o.win||0;S.arena.opp=null;S.dun={d:today(),arena:o.used||0};openArena()},o);
  /* Abenteuer-Menü: keine Karte mehr */
  await pg.evaluate(()=>goView('vAdv'));await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>!document.getElementById('aArena')&&!/Gegner suchen/.test(document.getElementById('vAdv').innerText)),'Abenteuer-Menü zeigt die Karte „Arena“ nicht mehr');
  /* Map öffnen */
  await reset({cleared:200,pts:520,win:7,used:2});await pg.waitForTimeout(400);
  const v=await pg.evaluate(()=>{const e=document.getElementById('vArena'),q=s=>document.querySelector(s).getBoundingClientRect(),o=__ae.save.arena.opp;
    return{vis:!e.hidden&&getComputedStyle(e).display!=='none',others:[...document.querySelectorAll('.view')].filter(x=>x!==e&&!x.hidden&&getComputedStyle(x).display!=='none').length,txt:e.innerText,bg:getComputedStyle(e).backgroundImage,
      gh:q('[data-ar="go"]').height,gw:q('[data-ar="go"]').width,gn:q('[data-ar="new"]').height,over:[...e.querySelectorAll('button')].filter(x=>{const r=x.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1}).length,
      nav:[...document.querySelectorAll('.nav button.on')].map(x=>x.dataset.v).join(),cards:document.querySelectorAll('.arfeat>div').length,opp:o&&o.n,music:typeof Music!=='undefined'?1:0}});
  ok(v.vis&&v.others===0,'die Arena-Map ist die einzige sichtbare Ansicht');
  ok(/ARENA/.test(v.txt)&&/Rang Gold/.test(v.txt)&&/520 Punkte/.test(v.txt)&&/7 Siege/.test(v.txt)&&/Belohnung heute 3\/5/.test(v.txt)&&/Sieg \+25/.test(v.txt)&&/Niederlage −10/.test(v.txt),'zeigt Titel, Rang Gold, 520 Punkte, 7 Siege, Belohnung 3/5 und Sieg/Niederlage');
  ok(v.opp&&v.txt.includes(v.opp)&&v.cards===5,'zeigt den Gegner und seine fünf Helden');
  ok(/arena_map\.webp/.test(v.bg),'das Arena-Bild ist als Hintergrund gesetzt');
  ok(v.gh>=44&&v.gw>=120&&v.gn>=44&&v.over===0,'Knöpfe sind groß genug (Höhe '+Math.round(v.gh)+', Breite '+Math.round(v.gw)+') und im Bild');
  ok(v.nav==='vAdv','in der Navigation ist „Abenteuer“ aktiv');
  /* Anderer Gegner: bleibt in der Map, Punkte unverändert */
  const before=await pg.evaluate(()=>({o:__ae.save.arena.opp,pts:__ae.save.arena.pts}));
  await pg.click('[data-ar="new"]');await pg.waitForTimeout(250);
  const af=await pg.evaluate(()=>({o:__ae.save.arena.opp,pts:__ae.save.arena.pts,view,cards:document.querySelectorAll('.arfeat>div').length}));
  ok(af.view==='vArena'&&af.o&&af.o!==before.o&&af.pts===before.pts&&af.cards===5,'„Anderer Gegner“ würfelt neu, die Map bleibt offen und die Punkte bleiben');
  /* Kampf starten */
  await reset({cleared:200,pts:520,used:0});await pg.waitForTimeout(300);
  await pg.click('[data-ar="go"]');await pg.waitForTimeout(1500);
  const bt=await pg.evaluate(()=>({view,kind:sd&&sd.kind,back:sd&&sd.back,foes:foes.length}));
  ok(bt.view==='vBattle'&&bt.kind==='arena'&&bt.back==='vArena'&&bt.foes===5,'„KÄMPFEN“ startet den Arena-Kampf gegen 5 Gegner und kehrt in die Map zurück ('+JSON.stringify(bt)+')');
  /* Tagesgrenze erreicht: Anzeige 0/5, Knopf bleibt (Kampf ohne Belohnung ist möglich) */
  await reset({cleared:200,pts:520,used:5});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/Belohnung heute 0\/5/.test(document.getElementById('vArena').innerText)&&!document.querySelector('[data-ar="go"]').disabled),'bei 5/5 steht „Belohnung heute 0/5“, der Kampf bleibt möglich');
  /* Zurück */
  await pg.click('[data-ar="back"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('vAdv').hidden&&document.getElementById('vArena').hidden),'Zurück führt ins Abenteuer-Menü');
  /* alter Spielstand ohne Gegner: wird beim Öffnen angelegt */
  const old=await pg.evaluate(()=>{try{const S=__ae.save;S.arena={pts:0,win:0,day:'',n:0,opp:null};goView('vArena');return{t:document.getElementById('vArena').innerText,o:!!__ae.save.arena.opp}}catch(e){return{t:'FEHLER '+e.message}}});
  ok(old.o&&/Rang Bronze/.test(old.t)&&!/NaN|undefined|FEHLER/.test(old.t),'Spielstand ohne Gegner: Rang Bronze, Gegner wird angelegt, keine NaN-Werte');
  /* kleiner Bildschirm */
  await pg.setViewportSize({width:360,height:640});await pg.waitForTimeout(300);
  const sm=await pg.evaluate(()=>{const e=document.getElementById('vArena'),nav=document.querySelector('nav').getBoundingClientRect(),bt=document.getElementById('arBot').getBoundingClientRect();return{over:[...e.querySelectorAll('button')].filter(x=>{const q=x.getBoundingClientRect();return q.right>innerWidth+1||q.left<-1}).length,bot:Math.round(bt.bottom),top:Math.round(bt.top),nav:Math.round(nav.top),h:[...e.querySelectorAll('[data-ar="go"],[data-ar="new"]')].map(x=>Math.round(x.getBoundingClientRect().height)),cut:[...e.querySelectorAll('[data-ar="go"],[data-ar="new"]')].filter(x=>x.scrollWidth>x.clientWidth+1).length}});
  ok(sm.over===0&&sm.bot<=sm.nav+4,'auf 360×640 liegt nichts außerhalb und das Feld endet über der Navigation ('+sm.bot+' ≤ '+sm.nav+')');
  ok(sm.top>=40&&sm.h.every(x=>x>=40)&&sm.cut===0,'auf 360×640 bleibt Platz unter der Titelzeile, die Knöpfe sind groß genug und nichts ist abgeschnitten ('+sm.top+', '+sm.h.join('/')+')');
  ok(errs.length===0,'keine Seitenfehler '+errs.join('|').slice(0,100));
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
