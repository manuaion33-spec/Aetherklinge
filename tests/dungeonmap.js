/* Tests für die Tages-Dungeon-Map (Patch 4.21): Vollbild-Ansicht #vDungeon für Tages-Dungeon, Glimmerling-Höhle und Schatzkammer (CLAUDE.md §71).
   Aufruf: node tests/dungeonmap.js <www> [Port]
   Ohne Port: Quelltext, Daten (Tagesgrenzen, freie Elementwahl), Bild und Freigabe.
   Mit Port (Server auf <www>, Playwright): Öffnen, Menüeintrag, alte Karten weg, Kampf starten, Rückkehr, Tagesgrenze, kleiner Bildschirm. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const html=src('index.html'),meta=src('meta.js'),game=src('game.js'),css=src('style.css'),w3=src('world3.js'),dgv=src('dungeonview.js');
const root=path.resolve(W,'..');

/* ── Aufbau ── */
ok(/<section class="view dungeon" id="vDungeon"/.test(html)&&/id="dgBot"/.test(html)&&/data-dgv="back"/.test(html),'Ansicht #vDungeon mit Zurück-Knopf und Feld ist vorhanden');
ok(/dungeonview\.js/.test(html)&&html.indexOf('dungeonview.js')>html.indexOf('vortexview.js'),'dungeonview.js ist eingebunden (nach den anderen Ansichten)');
ok(!/card\('aDaily'/.test(meta)&&!/card\('aGlim'/.test(meta)&&!/card\('aGold'/.test(meta)&&!/\[data-de\]/.test(meta),'die alten Karten (Tages-Dungeon, Glimmerling-Höhle, Schatzkammer) und ihr Klick-Zweig stehen nicht mehr im Abenteuer-Menü');
ok(!/#aDaily/.test(w3)&&!/_renderAdv3/.test(w3)&&/subTile\('fest'/.test(meta),'das Wochenfest hängt an keiner Karte mehr, sondern ist eine Kachel im Abenteuer-Menü');
ok(/subTile\('dun'/.test(meta)&&/dun:\(\)=>goView\('vDungeon'\)/.test(meta),'Untermenü „Abenteuer“ hat den Eintrag „Dungeons“ und öffnet die Map');
ok(/\|\|v==='vDungeon'[^?]*\?'vAdv'/.test(game),'die Navigation hebt bei vDungeon „Abenteuer“ hervor');
ok(/v==='vDungeon'&&typeof DGV!=='undefined'\)DGV\.render\(\)/.test(game),'show() zeichnet die Map beim Öffnen');
ok(/\|\|view==='vDungeon'[^)]*\)m='map'/.test(game)||/\bvDungeon:'map'/.test(src('audioslots.js')),'in der Map läuft die Kartenmusik');   /* ab §105 steht die Zuordnung Ansicht → Musik in audioslots.js (AUD.VIEW) */
ok(/\.view\.dungeon\{[^}]*img\/dungeon_map\.webp/.test(css)&&/\.view\.dungeon\[hidden\]\{display:none/.test(css),'Hintergrund per CSS aus img/dungeon_map.webp, versteckt ist wirklich versteckt');
ok(/@media \(max-height:700px\)\{\.view\.dungeon/.test(css),'Regeln für kleine Bildschirme sind da');

/* ── Logik bleibt ── */
const MD=require('./lib/helfer').loadGame(W,['data.js','abilities.js','rates.js','sonder.js','modes.js'],['MODES']).MODES,ED=MD.ESS_DIFF;
ok(ED.slice(0,3).map(d=>[d.f,d.a,d.ess,d.need].join()).join('|')==='0.5,2,4,0|0.85,8,7,0|1.1,16,12,0'&&MD.ESS_X.p===.3&&MD.ESS_X.n===2&&[0,1,2].every(i=>MD.dL(ED,i,100)===[.5,.85,1.1][i]*100+[2,8,16][i])&&
  /MODES\.dL\(T,diff,lvBase\(\)\)/.test(meta)&&/R\.ess\[el\]=\(R\.ess\[el\]\|\|0\)\+D\.ess\+Math\.floor\(Math\.random\(\)\*3\)/.test(meta)&&/useDay\('ess'\)/.test(meta)&&/dayCount\('ess'\)<5/.test(meta),'Tages-Dungeon Leicht/Mittel/Schwer (Stärke, Essenzen, 5 pro Tag) unverändert, jetzt als Tabelle ESS_DIFF (§98)');
{const G1=MD.GLIM_DIFF[1],O1=MD.GOLD_DIFF[1];ok(G1.t==='mittel'&&G1.x===1&&G1.kr===1&&MD.dL(MD.GLIM_DIFF,1,137)===137&&O1.g===1&&MD.dL(MD.GOLD_DIFF,1,137)===137*.9+4,'Höhle und Schatzkammer: bisheriger Wert ist „Mittel“ (Stufe B bzw. 0,9·B+4, Belohnung ×1)')}
ok(/R\.xp=k\*Math\.round\(\(300\+L\*30\)\*D\.x\)/.test(meta)&&/Math\.ceil\(k\*D\.kr\/2\)/.test(meta)&&/useDay\('glim'\)/.test(meta)&&/dayCount\('glim'\)<3/.test(meta),'Glimmerling-Höhle (Erfahrung, 3 pro Tag) unverändert');
ok(/R\.gold\+=Math\.round\(\(1500\+L\*45\)\*D\.g\)/.test(meta)&&/useDay\('gold'\)/.test(meta)&&/dayCount\('gold'\)<3/.test(meta),'Schatzkammer (Gold, 3 pro Tag) unverändert');
ok((meta.match(/back:'vDungeon'/g)||[]).length===4&&['runEss','runGlim','runGold','runDg2'].every(f=>new RegExp('function '+f+'\\([^]*?back:\'vDungeon\'').test(meta)),'einzige Änderung an den drei Kämpfen: sie kehren in die Map zurück (back:vDungeon); dazu die Gimmick-Dungeons aus §129 (runDg2)');
ok(/function setDunEl\(e\)\{if\(ELS\.includes\(e\)&&WDAY\[new Date\(\)\.getDay\(\)\]==='alle'\)\{save\.dunEl=e;store\(\)\}\}/.test(meta),'die Elementwahl geht über setDunEl in der Logik, nur bei freier Wahl');
ok(!/save\.(dun|dunEl|gems|gold|ess)\s*(=[^=]|\+=|-=|\+\+)/.test(dgv),'dungeonview.js verändert keinen Spielstand');
ok(!/requestAnimationFrame|setInterval|getContext|new Image|createElement\('canvas'\)|new Map|new Float32Array/.test(dgv),'dungeonview.js zeichnet nicht im Bild und hält keinen Zwischenspeicher (§36)');

/* ── Daten (reine Funktion) ── */
const ctx={console,Math,Object,MODES:MD};vm.createContext(ctx);
vm.runInContext(dgv.replace("if(typeof document!=='undefined')DGV.init();",'')+'\nthis.__D=DGV',ctx);
const D=ctx.__D;
{const a=D.info('alle','frost',{ess:2,glim:3,gold:0});
  ok(a.free&&a.el==='frost'&&a.total===11&&a.left===3+0+3,'freie Wahl: Element frost, 11 Versuche, Rest 6 bei 2/3/0 gespielt');
  ok(a.ess.left===3&&!a.ess.full&&a.glim.left===0&&a.glim.full&&a.gold.left===3,'Rest je Dungeon 3/0/3, voll bei der Grenze');
  const b=D.info('hain','frost',{});
  ok(!b.free&&b.el==='hain'&&b.left===11,'Wochentags-Element gewinnt, die Wahl zählt dann nicht; ohne Zähler 11/11');
  ok(D.info('alle',undefined,{}).el==='glut','ohne Wahl: Glut wie in runEss');
  ok(D.CFG.ess===5&&D.CFG.glim===3&&D.CFG.gold===3&&D.CFG.diff.join()==='Leicht,Mittel,Schwer,Extrem,Ultra,Äther','5 / 3 / 3 Versuche und sechs Schwierigkeiten (ab 4.47, §98) wie in der Logik');
  ok(D.info('glut','',{ess:99,glim:99,gold:99}).left===0&&D.info('glut','',{ess:-4,glim:0,gold:0}).ess.left===5,'Tagesgrenze nie negativ, nie über dem Höchstwert')}

/* ── Bild und Freigabe ── */
const img=path.join(root,'www/img/dungeon_map.webp'),srcPng=path.join(root,'assets/ui/dungeon-map.png');
ok(fs.existsSync(img)&&fs.existsSync(srcPng),'Bild (WebP) und Pixel-Quelle (PNG) sind vorhanden');
if(fs.existsSync(img)){const b=fs.readFileSync(img);ok(b.slice(0,4).toString()==='RIFF'&&b.slice(8,12).toString()==='WEBP','das Bild ist ein WebP');ok(b.length<=58*1024,'das Bild ist höchstens 58 KB ('+(b.length/1024).toFixed(1)+' KB)')}
if(fs.existsSync(srcPng)){const b=fs.readFileSync(srcPng);ok(b.readUInt32BE(16)===320&&b.readUInt32BE(20)===180,'Pixel-Quelle ist 320×180')}
{let tot=0;const walk=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())walk(p);else tot+=fs.statSync(p).size}};walk(path.join(root,'www/img'));ok(tot<=10240*1024,'www/img bleibt unter 10240 KB ('+(tot/1024).toFixed(1)+' KB)')}
{const fr=JSON.parse(fs.readFileSync(path.join(root,'assets/FREIGABEN.json'),'utf8')).files||{};
  for(const k of ['assets/ui/dungeon-map.png','www/img/dungeon_map.webp'])ok(fr[k]&&/Eigene Arbeit/.test(fr[k].lizenz)&&/dungeon-map\.py/.test(fr[k].quelle),'Freigabe für '+k+': eigene Arbeit mit Skript als Quelle')}
{const gen=fs.readFileSync(path.join(root,'tools/dungeon-map.py'),'utf8');
  ok(!/Image\.open|urlopen|requests|\.jpg|\.jpeg/.test(gen),'das Skript öffnet kein fremdes Bild und lädt nichts');
  ok(/np\.random\.RandomState\(SEED\)/.test(gen)&&/np\.mgrid/.test(gen),'das Skript ist deterministisch (fester Zufallswert) und berechnet das Bild selbst')}

if(!PORT){console.log(`Tages-Dungeon-Map (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const reset=(u)=>pg.evaluate((u)=>{closeModal();const S=__ae.save;S.cleared=150;S.seen=S.seen||{};S.seen['r0.in']=1;S.dun={d:today(),ess:u[0],glim:u[1],gold:u[2]};goView('vDungeon')},u);
  /* Abenteuer-Menü: keine Karten mehr, Untermenü hat den Eintrag */
  await pg.evaluate(()=>{closeModal();goView('vAdv')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('aDaily')&&!document.getElementById('aGlim')&&!document.getElementById('aGold')&&!document.querySelector('#vAdv [data-g="ess"],#vAdv [data-g="glim"],#vAdv [data-g="gold"]')),'Abenteuer-Liste zeigt keine Dungeon-Karten und keine Dungeon-Knöpfe mehr');
  ok(await pg.evaluate(()=>!document.getElementById('aFest')&&!!document.getElementById('aDex')),'Wochenfest steht im Kachelmenü (nicht mehr in der Übersicht), Lexikon bleibt in der Liste');
  await pg.evaluate(()=>{openSub('adv')});await pg.waitForTimeout(250);
  const tile=await pg.evaluate(()=>{const t=document.querySelector('#sheet [data-a="dun"]');return t?t.innerText:null});
  ok(tile&&/Dungeons/.test(tile)&&/\d+\/11/.test(tile),'Untermenü „Abenteuer“ zeigt „Dungeons“ mit Rest-Versuchen ('+(tile||'').replace(/\n/g,' ')+')');
  await pg.click('#sheet [data-a="dun"]');await pg.waitForTimeout(500);
  ok(await pg.evaluate(()=>view==='vDungeon'&&document.getElementById('modal').hidden),'Tipp auf den Eintrag öffnet die Map und schließt das Fenster');
  /* Map */
  await reset([1,0,0]);await pg.waitForTimeout(400);
  const v=await pg.evaluate(()=>{const e=document.getElementById('vDungeon'),q=s=>document.querySelector(s).getBoundingClientRect(),btn=[...e.querySelectorAll('[data-dg]')];
    return{vis:!e.hidden&&getComputedStyle(e).display!=='none',others:[...document.querySelectorAll('.view')].filter(x=>x!==e&&!x.hidden&&getComputedStyle(x).display!=='none').length,txt:e.innerText,bg:getComputedStyle(e).backgroundImage,
      nb:btn.length,minH:Math.min(...btn.map(x=>x.getBoundingClientRect().height)),over:btn.filter(x=>{const r=x.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1}).length,
      nav:[...document.querySelectorAll('.nav button.on')].map(x=>x.dataset.v).join(),cards:e.querySelectorAll('.dgcard').length,dis:btn.filter(x=>x.disabled).length,
      chips:e.querySelectorAll('[data-dgel]').length,dfc:e.querySelectorAll('[data-dfc]').length,wd:WDAY[new Date().getDay()],botB:q('#dgBot').bottom,navT:q('.nav').top}});
  ok(v.vis&&v.others===0,'die Dungeon-Map ist die einzige sichtbare Ansicht');
  ok(/TAGES-DUNGEONS/.test(v.txt)&&/Heute noch 10\/11 Versuche/.test(v.txt)&&/Glimmerling-Höhle/.test(v.txt)&&/Schatzkammer/.test(v.txt),'zeigt Titel, alle drei Dungeons und „Heute noch 10/11 Versuche“ bei einem gespielten Versuch');
  ok(/dungeon_map\.webp/.test(v.bg),'Hintergrundbild ist das Dungeon-Bild');
  ok(v.cards===3&&v.nb===3&&v.dis===0&&v.dfc===6,'drei Dungeons: Tages-Dungeon mit sechs Grad-Chips und einem Eingang, dazu zwei Eingänge, nichts gesperrt');
  ok((v.wd==='alle')===(v.chips===11),'Elementwahl (11 Elemente) erscheint genau am Tag der freien Wahl ('+v.wd+', '+v.chips+')');
  ok(v.minH>=44&&v.over===0,'alle Knöpfe mindestens 44 px hoch und im Bild (kleinster '+v.minH+')');
  ok(v.nav==='vAdv'&&v.botB<=v.navT,'Navigation zeigt „Abenteuer“, das Feld endet über der Navigation ('+Math.round(v.botB)+' ≤ '+Math.round(v.navT)+')');
  if(v.wd==='alle'){await pg.click('#vDungeon [data-dgel="frost"]');await pg.waitForTimeout(250);
    ok(await pg.evaluate(()=>__ae.save.dunEl==='frost'&&document.querySelector('#vDungeon [data-dgel="frost"]').classList.contains('on')),'Elementwahl wird gespeichert und hervorgehoben')}
  /* Kämpfe */
  for(const [sel,kind] of [['[data-dg="ess"][data-dd="1"]','ess'],['[data-dg="glim"]','glim'],['[data-dg="gold"]','gold']]){
    await reset([0,0,0]);await pg.waitForTimeout(300);
    await pg.click('#vDungeon '+sel);await pg.waitForTimeout(1500);
    const f=await pg.evaluate(()=>({view,kind:sd&&sd.kind,back:sd&&sd.back,title:sd&&sd.title}));
    ok(f.view==='vBattle'&&f.kind===kind&&f.back==='vDungeon','Tipp startet den Kampf „'+kind+'“ und merkt sich die Map als Rückweg ('+f.title+')');
    await pg.evaluate(()=>{bseq++;phase='idle';show(sd.back)});await pg.waitForTimeout(400);
    ok(await pg.evaluate(()=>view==='vDungeon'),'Rückkehr nach dem Kampf „'+kind+'“ führt in die Dungeon-Map')}
  /* Sieg-Fenster zählt und führt zurück */
  await reset([0,0,0]);await pg.waitForTimeout(300);
  await pg.click('#vDungeon [data-dg="gold"]');await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{victory()});await pg.waitForTimeout(2800);
  const wb=await pg.evaluate(()=>({n:dayCount('gold'),again:!!document.querySelector('#sheet [data-a="again"]')}));
  ok(wb.n===1&&wb.again,'nach dem Sieg zählt die Schatzkammer (1/3) und „Nochmal“ ist da ('+JSON.stringify(wb)+')');
  await pg.evaluate(()=>{closeModal();show('vDungeon')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/Heute noch 10\/11/.test(document.getElementById('vDungeon').innerText)),'die Map zeigt nach dem Sieg „10/11“');
  /* Tagesgrenze */
  await reset([5,3,2]);await pg.waitForTimeout(300);
  const d=await pg.evaluate(()=>{const b=[...document.querySelectorAll('#vDungeon [data-dg]')];return{ess:b.filter(x=>x.dataset.dg==='ess'&&x.disabled).length,glim:b.filter(x=>x.dataset.dg==='glim'&&x.disabled).length,gold:b.filter(x=>x.dataset.dg==='gold'&&x.disabled).length,t:document.getElementById('vDungeon').innerText}});
  ok(d.ess===1&&d.glim===1&&d.gold===0&&/Heute noch 1\/11/.test(d.t),'Tagesgrenze: Tages-Dungeon (5/5) und Höhle (3/3) gesperrt, Schatzkammer nicht (Heute noch 1/11)');
  /* Zurück */
  await pg.click('#vDungeon [data-dgv="back"]');await pg.waitForTimeout(300);ok(await pg.evaluate(()=>view==='vAdv'),'Zurück führt ins Abenteuer-Menü');
  /* alter Spielstand ohne dun */
  await pg.evaluate(()=>{delete __ae.save.dun;goView('vDungeon')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/Heute noch 11\/11/.test(document.getElementById('vDungeon').innerText)),'alter Spielstand ohne Tageszähler: 11/11, kein Fehler');
  /* kleiner Bildschirm */
  const pg2=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();pg2.on('pageerror',e=>errs.push(e.message));
  await pg2.goto('http://localhost:'+PORT+'/index.html');await pg2.waitForTimeout(2000);await pg2.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg2.waitForTimeout(300);
  await pg2.evaluate(()=>{closeModal();__ae.save.cleared=150;goView('vDungeon')});await pg2.waitForTimeout(400);
  const s=await pg2.evaluate(()=>{const e=document.getElementById('vDungeon'),bt=[...e.querySelectorAll('[data-dg]')].map(x=>x.getBoundingClientRect());return{minH:Math.min(...bt.map(r=>r.height)),maxB:Math.max(...bt.map(r=>r.bottom)),over:bt.filter(r=>r.right>innerWidth+1||r.left<-1).length,navT:document.querySelector('.nav').getBoundingClientRect().top,botT:document.getElementById('dgBot').getBoundingClientRect().top,topB:document.querySelector('#vDungeon .twtop').getBoundingClientRect().bottom}});
  ok(s.minH>=44&&s.over===0&&s.maxB<=s.navT,'360×640: Knöpfe mindestens 44 px, nichts abgeschnitten, alles über der Navigation ('+Math.round(s.maxB)+' ≤ '+Math.round(s.navT)+')');
  ok(s.botT>=s.topB,'360×640: das Feld überlappt die Titelzeile nicht');
  ok(errs.length===0,'keine Seitenfehler ('+errs.slice(0,2).join(' | ')+')');
  await b.close();console.log(`Tages-Dungeon-Map: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER:',e.message);process.exit(1)});
