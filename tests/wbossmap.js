/* Tests für die Weltboss-Map (Patch 4.23): Vollbild-Ansicht #vWBoss für die vier Weltboss-Schwierigkeiten (CLAUDE.md §73).
   Aufruf: node tests/wbossmap.js <www> [Port]
   Ohne Port: Quelltext, Daten (Sperren, Tagesgrenze, Boss-HP), Bild und Freigabe.
   Mit Port (Server auf <www>, Playwright): Öffnen, Menüeintrag, alte Karte weg, Kampf starten, Rückweg nach Rückzug und Sieg, Tagesgrenze, kleiner Bildschirm. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const html=src('index.html'),meta=src('meta.js'),game=src('game.js'),css=src('style.css'),modes=src('modes.js'),wbv=src('worldbossview.js').replace(/\/\*[\s\S]*?\*\//g,'');
const root=path.resolve(W,'..');

/* ── Aufbau ── */
ok(/<section class="view wboss" id="vWBoss"/.test(html)&&/id="wbBot"/.test(html)&&/data-wbv="back"/.test(html),'Ansicht #vWBoss mit Zurück-Knopf und Feld ist vorhanden');
ok(/worldbossview\.js/.test(html)&&html.indexOf('worldbossview.js')>html.indexOf('trialview.js'),'worldbossview.js ist eingebunden (nach den anderen Ansichten)');
ok(!/card\('aWB'/.test(meta)&&!/function wbHTML/.test(meta)&&!/wb:\(\)=>runWB\(b\.dataset\.wd\)/.test(meta),'die alte Karte „Weltbosse“, ihr Aufbau (wbHTML) und ihr Klick-Zweig stehen nicht mehr im Abenteuer-Menü');
ok(/subTile\('wb'/.test(meta)&&/wb:\(\)=>goView\('vWBoss'\)/.test(meta)&&!/#aWB/.test(meta),'Untermenü „Abenteuer“ hat den Eintrag „Weltboss“ und öffnet die Map');
ok(/\|\|v==='vWBoss'\?'vAdv'/.test(game),'die Navigation hebt bei vWBoss „Abenteuer“ hervor');
ok(/v==='vWBoss'&&typeof WBV!=='undefined'\)WBV\.render\(\)/.test(game),'show() zeichnet die Map beim Öffnen');
ok(/\|\|view==='vWBoss'\)m='map'/.test(game)||/\bvWBoss:'map'/.test(src('audioslots.js')),'in der Map läuft die Kartenmusik');   /* ab §105 steht die Zuordnung Ansicht → Musik in audioslots.js (AUD.VIEW) */
ok(/\.view\.wboss\{[^}]*img\/worldboss_map\.webp/.test(css)&&/\.view\.wboss\[hidden\]\{display:none/.test(css),'Hintergrund per CSS aus img/worldboss_map.webp, versteckt ist wirklich versteckt');
ok(/@media \(max-height:700px\)\{\.view\.wboss/.test(css),'Regeln für kleine Bildschirme sind da');

/* ── Logik bleibt ── */
ok(/const WB=\{tries:3,minL:15,Lk:1\.05,Lperlv:6,hpMin:20000,hpK:20,hpPerLv:\.25,atkK:1\.1,/.test(modes)&&/gold:\{per:8,cap:20000\},star:\{base:5,cap:15,k:60\},kill:\{gems:20,star:40,itemR:5,itemMin:50\}\}/.test(modes),'Weltboss-Werte (3 Versuche, Stärke, HP, Belohnungen) unverändert in modes.js');
ok(/\{k:'leicht',n:'Leicht',t:'leicht',L:\.75,hp:\.6,rw:\.6,need:0\}/.test(modes)&&/\{k:'schwer',n:'Schwer',t:'schwer',L:1\.3,hp:1\.8,rw:1\.8,need:80\}/.test(modes)&&/\{k:'albtraum',n:'Albtraum',t:'extrem',L:1\.65,hp:3,rw:3,need:200,tal:1\}/.test(modes),'die vier alten Schwierigkeiten mit Freischaltung 0 / 0 / 80 / 200 unverändert (ab 4.47 mit Grad t, §98)');
ok(/function runWB\(k\)\{k=k\|\|'normal'/.test(meta)&&/dayCount\('wb'\)>=MODES\.WB\.tries/.test(meta)&&/useDay\('wb'\)/.test(meta)&&/retreat:true/.test(meta)&&/MODES\.wbReward\(Math\.round\(dmgDone\),S\.mhp,d\)/.test(meta)&&/S\.lv\+\+;S\.hp=0;S\.mhp=0/.test(meta),'runWB (Zähler, Rückzug, Belohnung, Sieg erhöht die Stufe) unverändert in meta.js');
ok((meta.match(/back:'vWBoss'/g)||[]).length===1&&/kind:'wb',back:'vWBoss',title:/.test(meta)&&/\{back:\(\)=>\{closeModal\(\);show\('vWBoss'\)\}\}/.test(meta),'einzige Änderung am Kampf: er und das Ende-Fenster kehren in die Map zurück (back:vWBoss)');
ok(!/save\.(dun|wb|wbs|gems|gold)\s*(=[^=]|\+=|-=|\+\+)/.test(wbv)&&!/useDay|store\(\)/.test(wbv),'worldbossview.js verändert keinen Spielstand');
ok(!/requestAnimationFrame|setInterval|getContext|new Image|createElement\('canvas'\)|new Map|new Float32Array/.test(wbv),'worldbossview.js zeichnet nicht im Bild und hält keinen Zwischenspeicher (§36)');

/* ── Daten (reine Funktion) ── */
const ctx={console,Math,Object};vm.createContext(ctx);
vm.runInContext(src('worldbossview.js').replace("if(typeof document!=='undefined')WBV.init();",'')+'\nthis.__W=WBV',ctx);
const V=ctx.__W;
const diffs=[{k:'leicht',n:'Leicht',rw:.6,need:0},{k:'normal',n:'Normal',rw:1,need:0},{k:'schwer',n:'Schwer',rw:1.8,need:80},{k:'albtraum',n:'Albtraum',rw:3,need:200}];
const peek=k=>({leicht:{lv:2,hp:300,mhp:600},normal:{lv:1,hp:0,mhp:0}})[k],bossOf=lv=>({n:'Boss '+lv,el:'glut'});
{const a=V.info(diffs,peek,bossOf,100,2);
  ok(a.items.length===4&&a.left===2&&a.max===3,'vier Schwierigkeiten, Rest 2 von 3');
  ok(a.items[0].pct===50&&a.items[0].lv===2&&a.items[0].boss==='Boss 2'&&a.items[1].pct===100&&a.items[1].lv===1,'Boss-HP in Prozent (300/600 = 50), frischer Boss 100, Stufe und Name kommen aus dem Spielstand');
  ok(a.items[2].open&&a.items[2].can&&!a.items[3].open&&!a.items[3].can,'Schwer ab Stufe 80 frei, Albtraum bei 100 noch gesperrt');
  ok(!V.info(diffs,peek,bossOf,250,0).items.some(x=>x.can),'ohne Rest-Versuche ist nichts anwählbar');
  ok(V.info(diffs,peek,bossOf,250,9).left===3&&V.info(diffs,peek,bossOf,250,-2).left===0,'Rest-Versuche nie negativ, nie über 3');
  ok(V.info(diffs,()=>undefined,bossOf,0,3).items[0].lv===1&&V.info(diffs,()=>undefined,bossOf,0,3).items[0].pct===100,'alter Spielstand ohne save.wbs: Stufe 1, HP 100 %, kein Fehler');
  ok(V.info(diffs,k=>({lv:1,hp:9999,mhp:600}),bossOf,0,3).items[0].pct===100,'HP über dem Höchstwert zeigt höchstens 100 %');
  ok(V.CFG.perDay===3,'3 Versuche pro Tag wie in modes.js')}

/* ── Bild und Freigabe ── */
const img=path.join(root,'www/img/worldboss_map.webp'),srcPng=path.join(root,'assets/ui/worldboss-map.png');
ok(fs.existsSync(img)&&fs.existsSync(srcPng),'Bild (WebP) und Pixel-Quelle (PNG) sind vorhanden');
if(fs.existsSync(img)){const b=fs.readFileSync(img);ok(b.slice(0,4).toString()==='RIFF'&&b.slice(8,12).toString()==='WEBP','das Bild ist ein WebP');ok(b.length<=58*1024,'das Bild ist höchstens 58 KB ('+(b.length/1024).toFixed(1)+' KB)')}
if(fs.existsSync(srcPng)){const b=fs.readFileSync(srcPng);ok(b.readUInt32BE(16)===320&&b.readUInt32BE(20)===180,'Pixel-Quelle ist 320×180')}
{let tot=0;const walk=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())walk(p);else tot+=fs.statSync(p).size}};walk(path.join(root,'www/img'));ok(tot<=10240*1024,'www/img bleibt unter 10240 KB ('+(tot/1024).toFixed(1)+' KB)')}
{const fr=JSON.parse(fs.readFileSync(path.join(root,'assets/FREIGABEN.json'),'utf8')).files||{};
  for(const k of ['assets/ui/worldboss-map.png','www/img/worldboss_map.webp'])ok(fr[k]&&/Eigene Arbeit/.test(fr[k].lizenz)&&/worldboss-map\.py/.test(fr[k].quelle),'Freigabe für '+k+': eigene Arbeit mit Skript als Quelle')}
{const gen=fs.readFileSync(path.join(root,'tools/worldboss-map.py'),'utf8');
  ok(!/Image\.open|urlopen|requests|\.jpg|\.jpeg/.test(gen),'das Skript öffnet kein fremdes Bild und lädt nichts');
  ok(/np\.random\.RandomState\(SEED\)/.test(gen)&&/np\.mgrid/.test(gen),'das Skript ist deterministisch (fester Zufallswert) und berechnet das Bild selbst')}

if(!PORT){console.log(`Weltboss-Map (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const reset=(used,cl=300,wb)=>pg.evaluate(([u,cl,wb])=>{closeModal();const S=__ae.save;S.cleared=cl;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});S.seen=S.seen||{};S.seen['r0.in']=1;S.dun={d:today(),wb:u};S.wb=wb||{lv:1,hp:0,mhp:0};S.wbs={};goView('vWBoss')},[used,cl,wb]);
  /* Abenteuer-Menü: keine Karte mehr, Untermenü hat den Eintrag */
  await pg.evaluate(()=>{closeModal();goView('vAdv')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('aWB')&&!document.querySelector('#vAdv [data-g="wb"]')),'Abenteuer-Liste zeigt keine Weltboss-Karte und keine Angreifen-Knöpfe mehr');
  ok(await pg.evaluate(()=>!document.getElementById('aFest')&&!!document.getElementById('aDex')),'Wochenfest steht im Kachelmenü (nicht mehr in der Übersicht), Lexikon bleibt in der Liste');
  await pg.evaluate(()=>{openSub('adv')});await pg.waitForTimeout(250);
  const tile=await pg.evaluate(()=>{const t=document.querySelector('#sheet [data-a="wb"]');return t?t.innerText:null});
  ok(tile&&/Weltboss/.test(tile)&&/Lv \d+/.test(tile),'Untermenü „Abenteuer“ zeigt „Weltboss“ mit Name und Stufe ('+(tile||'').replace(/\n/g,' ')+')');
  await pg.click('#sheet [data-a="wb"]');await pg.waitForTimeout(500);
  ok(await pg.evaluate(()=>view==='vWBoss'&&document.getElementById('modal').hidden),'Tipp auf den Eintrag öffnet die Map und schließt das Fenster');
  /* Map */
  await reset(1,100,{lv:3,hp:250,mhp:1000});await pg.waitForTimeout(400);
  const v=await pg.evaluate(()=>{const e=document.getElementById('vWBoss'),q=s=>document.querySelector(s).getBoundingClientRect(),btn=[...e.querySelectorAll('[data-wbd]')];
    return{vis:!e.hidden&&getComputedStyle(e).display!=='none',others:[...document.querySelectorAll('.view')].filter(x=>x!==e&&!x.hidden&&getComputedStyle(x).display!=='none').length,txt:e.innerText,bg:getComputedStyle(e).backgroundImage,
      nb:btn.length,dis:btn.filter(x=>x.disabled).length,minH:Math.min(...btn.map(x=>x.getBoundingClientRect().height)),over:btn.filter(x=>{const r=x.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1}).length,
      nav:[...document.querySelectorAll('.nav button.on')].map(x=>x.dataset.v).join(),rows:e.querySelectorAll('.wbrow').length,ae:e.querySelectorAll('.wbrow.ae [data-aei]').length,bar:document.querySelectorAll('#wbBot .wbrow')[1].querySelector('.wbbar i').style.width,botB:q('#wbBot').bottom,navT:q('.nav').top}});
  ok(v.vis&&v.others===0,'die Weltboss-Map ist die einzige sichtbare Ansicht');
  ok(/WELTBOSSE/.test(v.txt)&&/Heute noch 2\/3 Versuche/.test(v.txt)&&/Leicht/.test(v.txt)&&/Normal/.test(v.txt)&&/Schwer/.test(v.txt)&&/Albtraum/.test(v.txt)&&/Ultra/.test(v.txt)&&/Äther/.test(v.txt),'zeigt Titel, alle sechs Schwierigkeiten und „Heute noch 2/3 Versuche“ bei einem gespielten Versuch');
  ok(/worldboss_map\.webp/.test(v.bg),'Hintergrundbild ist das Weltboss-Bild');
  ok(v.rows===6&&v.nb===5&&v.dis===2&&v.ae===1&&/🔒 ab Stufe 200/.test(v.txt)&&/🔒 ab Stufe 350/.test(v.txt),'sechs Zeilen: bei Stufe 100 sind Albtraum und Ultra gesperrt, Äther zeigt „Voraussetzung“ (Team ohne 20★)');
  ok(/Lv 3/.test(v.txt)&&v.bar==='25%','Normal zeigt Stufe 3 und die Boss-HP-Leiste 250/1000 = 25 % ('+v.bar+')');
  ok(v.minH>=44&&v.over===0,'alle Knöpfe mindestens 44 px hoch und nicht seitlich abgeschnitten (kleinster '+v.minH+')');
  ok(v.nav==='vAdv'&&v.botB<=v.navT,'Navigation zeigt „Abenteuer“, das Feld endet über der Navigation ('+Math.round(v.botB)+' ≤ '+Math.round(v.navT)+')');
  /* Kampf, Rückzug, Rückweg */
  await reset(0,300);await pg.waitForTimeout(300);
  await pg.click('#wbBot [data-wbd="normal"]');await pg.waitForTimeout(1800);
  const f=await pg.evaluate(()=>({view,kind:sd&&sd.kind,back:sd&&sd.back,title:sd&&sd.title,n:dayCount('wb'),wb:!!(sd&&sd.wb)}));
  ok(f.view==='vBattle'&&f.kind==='wb'&&f.wb&&f.back==='vWBoss'&&/Weltboss/.test(f.title||'')&&f.n===1,'der Kampf startet, merkt sich die Map als Rückweg und zählt einen Versuch ('+f.title+')');
  await pg.evaluate(()=>{sd.endModal('flee')});await pg.waitForTimeout(500);
  ok(await pg.evaluate(()=>!!document.querySelector('#sheet [data-a="back"]')&&/Rückzug/.test(document.getElementById('sheet').innerText)),'nach dem Rückzug zeigt das Ende-Fenster Schaden und „Zurück“');
  await pg.click('#sheet [data-a="back"]');await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>view==='vWBoss'&&/Heute noch 2\/3/.test(document.getElementById('vWBoss').innerText)),'„Zurück“ im Ende-Fenster führt in die Weltboss-Map, sie zeigt „Heute noch 2/3“');
  /* Sieg erhöht die Boss-Stufe und führt zurück */
  await reset(0,300);await pg.waitForTimeout(300);
  await pg.click('#wbBot [data-wbd="leicht"]');await pg.waitForTimeout(1800);
  await pg.evaluate(()=>{victory()});await pg.waitForTimeout(2800);
  const wb=await pg.evaluate(()=>({lv:__ae.save.wbs.leicht&&__ae.save.wbs.leicht.lv,n:dayCount('wb'),back:!!document.querySelector('#sheet [data-a="back"]')}));
  ok(wb.lv===2&&wb.n===1&&wb.back,'nach dem Sieg ist der Boss „Leicht“ auf Stufe 2, ein Versuch gezählt und „Zurück“ ist da ('+JSON.stringify(wb)+')');
  await pg.click('#sheet [data-a="back"]');await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>view==='vWBoss'&&/Lv 2/.test(document.getElementById('vWBoss').innerText)),'Rückweg nach dem Sieg führt in die Map, sie zeigt den stärkeren Boss (Lv 2)');
  /* Tagesgrenze */
  await reset(3,300);await pg.waitForTimeout(300);
  const d=await pg.evaluate(()=>({nb:document.querySelectorAll('#vWBoss [data-wbd]').length,dis:[...document.querySelectorAll('#vWBoss [data-wbd]')].filter(x=>x.disabled).length,t:document.getElementById('vWBoss').innerText}));
  ok(d.dis===d.nb&&d.nb===5&&/Heute noch 0\/3/.test(d.t),'Tagesgrenze: bei 3/3 sind alle Angriffs-Knöpfe gesperrt (Heute noch 0/3)');
  /* Zurück */
  await pg.click('#vWBoss [data-wbv="back"]');await pg.waitForTimeout(300);ok(await pg.evaluate(()=>view==='vAdv'),'Zurück führt ins Abenteuer-Menü');
  /* alter Spielstand ohne dun/wbs */
  await pg.evaluate(()=>{delete __ae.save.dun;delete __ae.save.wbs;goView('vWBoss')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/Heute noch 3\/3/.test(document.getElementById('vWBoss').innerText)),'alter Spielstand ohne Zähler und ohne wbs: 3/3, kein Fehler');
  /* kleiner Bildschirm */
  const pg2=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();pg2.on('pageerror',e=>errs.push(e.message));
  await pg2.goto('http://localhost:'+PORT+'/index.html');await pg2.waitForTimeout(2000);await pg2.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg2.waitForTimeout(300);
  await pg2.evaluate(()=>{closeModal();__ae.save.cleared=300;goView('vWBoss')});await pg2.waitForTimeout(400);
  const s=await pg2.evaluate(()=>{const e=document.getElementById('vWBoss'),bt=[...e.querySelectorAll('[data-wbd]')].map(x=>x.getBoundingClientRect()),pr=()=>document.getElementById('wbBot').getBoundingClientRect(),l=document.querySelector('#wbBot .wbl');
    const fits=l.scrollHeight<=l.clientHeight+1||getComputedStyle(l).overflowY==='auto';l.scrollTop=l.scrollHeight;const lb=bt.length?e.querySelectorAll('[data-wbd]')[bt.length-1].getBoundingClientRect():null;
    return{minH:Math.min(...bt.map(r=>r.height)),over:bt.filter(r=>r.right>innerWidth+1||r.left<-1).length,panelB:pr().bottom,navT:document.querySelector('.nav').getBoundingClientRect().top,botT:pr().top,topB:document.querySelector('#vWBoss .twtop').getBoundingClientRect().bottom,fits,lastIn:lb.top>=pr().top&&lb.bottom<=pr().bottom+1}});
  ok(s.minH>=44&&s.over===0&&s.panelB<=s.navT,'360×640: Knöpfe mindestens 44 px, nichts seitlich abgeschnitten, das Feld endet über der Navigation ('+Math.round(s.panelB)+' ≤ '+Math.round(s.navT)+')');
  ok(s.fits&&s.lastIn,'360×640: die Liste passt oder scrollt, und der letzte Knopf ist erreichbar');
  ok(s.botT>=s.topB,'360×640: das Feld überlappt die Titelzeile nicht');
  ok(errs.length===0,'keine Seitenfehler ('+errs.slice(0,2).join(' | ')+')');
  await b.close();console.log(`Weltboss-Map: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER:',e.message);process.exit(1)});
