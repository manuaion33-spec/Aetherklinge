/* Tests für die Wächterprüfungen-Map (Patch 4.22): Vollbild-Ansicht #vTrial für die elf Wächterprüfungen (CLAUDE.md §72).
   Aufruf: node tests/trialmap.js <www> [Port]
   Ohne Port: Quelltext, Daten (Sperren, Tagesgrenze, bestanden), Bild und Freigabe.
   Mit Port (Server auf <www>, Playwright): Öffnen, Menüeintrag, alte Karte weg, Muster-Fenster, Kampf starten, Rückkehr, Tagesgrenze, kleiner Bildschirm. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const html=src('index.html'),meta=src('meta.js'),game=src('game.js'),css=src('style.css'),modes=src('modes.js'),trv=src('trialview.js').replace(/\/\*[\s\S]*?\*\//g,'');
const root=path.resolve(W,'..');

/* ── Aufbau ── */
ok(/<section class="view trial" id="vTrial"/.test(html)&&/id="trBot"/.test(html)&&/data-trv="back"/.test(html),'Ansicht #vTrial mit Zurück-Knopf und Feld ist vorhanden');
ok(/trialview\.js/.test(html)&&html.indexOf('trialview.js')>html.indexOf('dungeonview.js'),'trialview.js ist eingebunden (nach den anderen Ansichten)');
ok(!/card\('aTrial'/.test(meta)&&!/function trialHTML/.test(meta)&&!/trial:\(\)=>openTrial\(\+b\.dataset\.t\)/.test(meta),'die alte Karte „Wächterprüfungen“, ihr Aufbau (trialHTML) und ihr Klick-Zweig stehen nicht mehr im Abenteuer-Menü');
ok(/subTile\('trial'/.test(meta)&&/trial:\(\)=>goView\('vTrial'\)/.test(meta)&&!/#aTrial/.test(meta),'Untermenü „Abenteuer“ hat den Eintrag „Wächterprüfungen“ und öffnet die Map');
ok(/\|\|v==='vTrial'[^?]*\?'vAdv'/.test(game),'die Navigation hebt bei vTrial „Abenteuer“ hervor');
ok(/v==='vTrial'&&typeof TRV!=='undefined'\)TRV\.render\(\)/.test(game),'show() zeichnet die Map beim Öffnen');
ok(/\|\|view==='vTrial'[^)]*\)m='map'/.test(game)||/\bvTrial:'map'/.test(src('audioslots.js')),'in der Map läuft die Kartenmusik');   /* ab §105 steht die Zuordnung Ansicht → Musik in audioslots.js (AUD.VIEW) */
ok(/\.view\.trial\{[^}]*img\/trial_map\.webp/.test(css)&&/\.view\.trial\[hidden\]\{display:none/.test(css),'Hintergrund per CSS aus img/trial_map.webp, versteckt ist wirklich versteckt');
ok(/@media \(max-height:700px\)\{\.view\.trial/.test(css),'Regeln für kleine Bildschirme sind da');

/* ── Logik bleibt ── */
ok(/const TRIAL=\{tries:3,Lk:1\.25,Ladd:15,hpm:1\.3,bossWaveMin:60,eliteP:\.5,/.test(modes)&&/first:\{gems:50,ess:20\},again:\{ess:8,gold:2000,goldL:40\},recLv:20,heroTier:5\}/.test(modes),'Prüfungswerte (3 Versuche, Stärke, Belohnungen) unverändert in modes.js');
ok((modes.match(/\{el:'[a-z]+',(reg:\d,)?t:'[a-z]+',u:\d+\}/g)||[]).length===11&&/trialReward=\(T,first\)=>first\?\{hero:'el5'/.test(modes),'elf Prüfungen (je Element eine) und trialReward unverändert');
ok(/function openTrial\(i\)\{const T=TRIALS\[i\]/.test(meta)&&/MODES\.MECH\.map\(m=>/.test(meta)&&/function runTrial\(i(,s)?\)/.test(meta)&&/useDay\('trial'\)/.test(meta)&&/MODES\.trialReward\(T,first\)/.test(meta)&&/if\(first\)tr\[i\]=1/.test(meta),'openTrial, runTrial (seit §117 mit Stufe s), Zähler, Belohnung und „bestanden“ unverändert in meta.js');
ok((meta.match(/back:'vTrial'/g)||[]).length===1&&/kind:'trial',back:'vTrial',title:/.test(meta),'einzige Änderung am Kampf: er kehrt in die Map zurück (back:vTrial)');
ok(!/save\.(dun|trial|gems|gold|ess)\s*(=[^=]|\+=|-=|\+\+)/.test(trv)&&!/useDay|store\(\)/.test(trv),'trialview.js verändert keinen Spielstand');
ok(!/requestAnimationFrame|setInterval|getContext|new Image|createElement\('canvas'\)|new Map|new Float32Array/.test(trv),'trialview.js zeichnet nicht im Bild und hält keinen Zwischenspeicher (§36)');

/* ── Daten (reine Funktion) ── */
const ctx={console,Math,Object};vm.createContext(ctx);
vm.runInContext(trv.replace("if(typeof document!=='undefined')TRV.init();",'')+'\nthis.__T=TRV',ctx);
const T=ctx.__T;
const list=[{el:'hain',u:20},{el:'glut',u:45},{el:'flut',u:75},{el:'sturm',u:110},{el:'licht',u:150},{el:'schatten',u:200}];
{const a=T.info(list,50,{0:1},2);
  ok(a.total===6&&a.passed===1&&a.left===2&&a.max===3,'sechs Prüfungen, eine bestanden, Rest 2 von 3');
  ok(!a.items[0].lock&&!a.items[1].lock&&a.items[2].lock&&a.items[5].lock,'gesperrt, solange die Story-Stufe unter u liegt (50: nur die ersten zwei frei)');
  ok(a.items[0].done&&!a.items[1].done&&a.items[0].can&&a.items[1].can&&!a.items[2].can,'Antreten nur bei freier Prüfung mit Versuchen');
  ok(!T.info(list,250,{},0).items.some(x=>x.can),'ohne Rest-Versuche ist nichts anwählbar');
  ok(T.info(list,250,{},9).left===3&&T.info(list,250,{},-2).left===0,'Rest-Versuche nie negativ, nie über 3');
  ok(T.info(list,250,undefined,3).passed===0,'alter Spielstand ohne save.trial: 0 bestanden, kein Fehler');
  ok(T.CFG.perDay===3,'3 Versuche pro Tag wie in modes.js')}

/* ── Bild und Freigabe ── */
const img=path.join(root,'www/img/trial_map.webp'),srcPng=path.join(root,'assets/ui/trial-map.png');
ok(fs.existsSync(img)&&fs.existsSync(srcPng),'Bild (WebP) und Pixel-Quelle (PNG) sind vorhanden');
if(fs.existsSync(img)){const b=fs.readFileSync(img);ok(b.slice(0,4).toString()==='RIFF'&&b.slice(8,12).toString()==='WEBP','das Bild ist ein WebP');ok(b.length<=58*1024,'das Bild ist höchstens 58 KB ('+(b.length/1024).toFixed(1)+' KB)')}
if(fs.existsSync(srcPng)){const b=fs.readFileSync(srcPng);ok(b.readUInt32BE(16)===320&&b.readUInt32BE(20)===180,'Pixel-Quelle ist 320×180')}
{let tot=0;const walk=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,f.name);if(f.isDirectory())walk(p);else tot+=fs.statSync(p).size}};walk(path.join(root,'www/img'));ok(tot<=10240*1024,'www/img bleibt unter 10240 KB ('+(tot/1024).toFixed(1)+' KB)')}
{const fr=JSON.parse(fs.readFileSync(path.join(root,'assets/FREIGABEN.json'),'utf8')).files||{};
  for(const k of ['assets/ui/trial-map.png','www/img/trial_map.webp'])ok(fr[k]&&/Eigene Arbeit/.test(fr[k].lizenz)&&/trial-map\.py/.test(fr[k].quelle),'Freigabe für '+k+': eigene Arbeit mit Skript als Quelle')}
{const gen=fs.readFileSync(path.join(root,'tools/trial-map.py'),'utf8');
  ok(!/Image\.open|urlopen|requests|\.jpg|\.jpeg/.test(gen),'das Skript öffnet kein fremdes Bild und lädt nichts');
  ok(/np\.random\.RandomState\(SEED\)/.test(gen)&&/np\.mgrid/.test(gen),'das Skript ist deterministisch (fester Zufallswert) und berechnet das Bild selbst')}

if(!PORT){console.log(`Wächterprüfungen-Map (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const reset=(used,cl=450,done={})=>pg.evaluate(([u,cl,done])=>{closeModal();const S=__ae.save;S.cleared=cl;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1});S.trial=done;S.seen=S.seen||{};S.seen['r0.in']=1;S.dun={d:today(),trial:u};goView('vTrial')},[used,cl,done]);
  /* Abenteuer-Menü: keine Karte mehr, Untermenü hat den Eintrag */
  await pg.evaluate(()=>{closeModal();goView('vAdv')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('aTrial')&&!document.querySelector('#vAdv [data-g="trial"]')),'Abenteuer-Liste zeigt keine Wächterprüfungen-Karte und keine Antreten-Knöpfe mehr');
  ok(await pg.evaluate(()=>!document.getElementById('aFest')&&!!document.getElementById('aDex')),'Wochenfest steht im Kachelmenü (nicht mehr in der Übersicht), Lexikon bleibt in der Liste');
  await pg.evaluate(()=>{openSub('adv')});await pg.waitForTimeout(250);
  const tile=await pg.evaluate(()=>{const t=document.querySelector('#sheet [data-a="trial"]');return t?t.innerText:null});
  ok(tile&&/Wächterprüfungen/.test(tile)&&/\d+\/11 bestanden/.test(tile),'Untermenü „Abenteuer“ zeigt „Wächterprüfungen“ mit Stand ('+(tile||'').replace(/\n/g,' ')+')');
  await pg.click('#sheet [data-a="trial"]');await pg.waitForTimeout(500);
  ok(await pg.evaluate(()=>view==='vTrial'&&document.getElementById('modal').hidden),'Tipp auf den Eintrag öffnet die Map und schließt das Fenster');
  /* Map */
  await reset(1,450,{0:1});await pg.waitForTimeout(400);
  const v=await pg.evaluate(()=>{const e=document.getElementById('vTrial'),q=s=>document.querySelector(s).getBoundingClientRect(),btn=[...e.querySelectorAll('[data-tri]')];
    return{vis:!e.hidden&&getComputedStyle(e).display!=='none',others:[...document.querySelectorAll('.view')].filter(x=>x!==e&&!x.hidden&&getComputedStyle(x).display!=='none').length,txt:e.innerText,bg:getComputedStyle(e).backgroundImage,
      nb:btn.length,minH:Math.min(...btn.map(x=>x.getBoundingClientRect().height)),over:btn.filter(x=>{const r=x.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1}).length,
      nav:[...document.querySelectorAll('.nav button.on')].map(x=>x.dataset.v).join(),rows:e.querySelectorAll('.tri').length,dis:btn.filter(x=>x.disabled).length,
      erneut:btn.filter(x=>x.innerText==='Erneut').length,botB:q('#trBot').bottom,navT:q('.nav').top}});
  ok(v.vis&&v.others===0,'die Wächterprüfungen-Map ist die einzige sichtbare Ansicht');
  ok(/WÄCHTERPRÜFUNGEN/.test(v.txt)&&/1\/11 Prüfungen bestanden/.test(v.txt)&&/Heute noch 2\/3 Versuche/.test(v.txt)&&/Echo von/.test(v.txt),'zeigt Titel, „1/11 Prüfungen bestanden“ und „Heute noch 2/3 Versuche“ bei einem gespielten Versuch');
  ok(/trial_map\.webp/.test(v.bg),'Hintergrundbild ist das Wächter-Bild');
  ok(v.rows===11&&v.nb===11&&v.dis===0&&v.erneut===1,'elf Prüfungen mit je einem Knopf, eine davon „Erneut“, nichts gesperrt bei Stufe 450');
  ok(v.minH>=44&&v.over===0,'alle Knöpfe mindestens 44 px hoch und nicht seitlich abgeschnitten (kleinster '+v.minH+')');
  ok(v.nav==='vAdv'&&v.botB<=v.navT,'Navigation zeigt „Abenteuer“, das Feld endet über der Navigation ('+Math.round(v.botB)+' ≤ '+Math.round(v.navT)+')');
  /* Sperre nach Story-Stufe */
  await reset(0,50,{});await pg.waitForTimeout(300);
  const lk=await pg.evaluate(()=>{const b=[...document.querySelectorAll('#vTrial [data-tri]')];return{dis:b.filter(x=>x.disabled).length,t:document.getElementById('vTrial').innerText}});
  ok(lk.dis===9&&/🔒 ab Stufe 75/.test(lk.t)&&/🔒 ab Stufe 400/.test(lk.t),'bei Stufe 50 sind neun Prüfungen gesperrt und zeigen „ab Stufe …“');
  /* Muster-Fenster und Kampf */
  await reset(0);await pg.waitForTimeout(300);
  await pg.click('#vTrial [data-tri="0"]');await pg.waitForTimeout(500);
  const mf=await pg.evaluate(()=>({open:!document.getElementById('modal').hidden,t:document.getElementById('sheet').innerText,go:!!document.querySelector('#sheet [data-a="go"]')}));
  ok(mf.open&&mf.go&&/Wächterprüfung/.test(mf.t)&&/Echo von/.test(mf.t),'Tipp auf „Antreten“ öffnet das Muster-Fenster wie bisher (openTrial)');
  await pg.click('#sheet [data-a="go"]');await pg.waitForTimeout(1600);
  const f=await pg.evaluate(()=>({view,kind:sd&&sd.kind,back:sd&&sd.back,title:sd&&sd.title,n:dayCount('trial')}));
  ok(f.view==='vBattle'&&f.kind==='trial'&&f.back==='vTrial'&&/Wächterprüfung/.test(f.title||'')&&f.n===1,'der Kampf startet, merkt sich die Map als Rückweg und zählt einen Versuch ('+f.title+')');
  await pg.evaluate(()=>{bseq++;phase='idle';show(sd.back)});await pg.waitForTimeout(400);
  ok(await pg.evaluate(()=>view==='vTrial'&&/Heute noch 2\/3/.test(document.getElementById('vTrial').innerText)),'Rückkehr nach dem Kampf führt in die Map, sie zeigt „Heute noch 2/3“');
  /* Sieg: bestanden zählt */
  await reset(0);await pg.waitForTimeout(300);
  await pg.click('#vTrial [data-tri="1"]');await pg.waitForTimeout(400);await pg.click('#sheet [data-a="go"]');await pg.waitForTimeout(1600);
  await pg.evaluate(()=>{victory()});await pg.waitForTimeout(2800);
  const wb=await pg.evaluate(()=>({done:!!__ae.save.trial[1],n:dayCount('trial'),back:!!document.querySelector('#sheet [data-a="back"]')}));
  ok(wb.done&&wb.n===1&&wb.back,'nach dem Sieg ist die Prüfung bestanden, ein Versuch gezählt und „Zurück“ ist da ('+JSON.stringify(wb)+')');
  await pg.evaluate(()=>{closeModal();show('vTrial')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/1\/11 Prüfungen bestanden/.test(document.getElementById('vTrial').innerText)),'die Map zeigt nach dem Sieg „1/11 Prüfungen bestanden“');
  /* Tagesgrenze */
  await reset(3);await pg.waitForTimeout(300);
  const d=await pg.evaluate(()=>({dis:[...document.querySelectorAll('#vTrial [data-tri]')].filter(x=>x.disabled).length,t:document.getElementById('vTrial').innerText}));
  ok(d.dis===11&&/Heute noch 0\/3/.test(d.t),'Tagesgrenze: bei 3/3 sind alle Prüfungen gesperrt (Heute noch 0/3)');
  /* Zurück */
  await pg.click('#vTrial [data-trv="back"]');await pg.waitForTimeout(300);ok(await pg.evaluate(()=>view==='vAdv'),'Zurück führt ins Abenteuer-Menü');
  /* alter Spielstand ohne dun/trial */
  await pg.evaluate(()=>{delete __ae.save.dun;delete __ae.save.trial;goView('vTrial')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/0\/11 Prüfungen bestanden/.test(document.getElementById('vTrial').innerText)&&/Heute noch 3\/3/.test(document.getElementById('vTrial').innerText)),'alter Spielstand ohne Zähler: 0/11 und 3/3, kein Fehler');
  /* kleiner Bildschirm */
  const pg2=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();pg2.on('pageerror',e=>errs.push(e.message));
  await pg2.goto('http://localhost:'+PORT+'/index.html');await pg2.waitForTimeout(2000);await pg2.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg2.waitForTimeout(300);
  await pg2.evaluate(()=>{closeModal();__ae.save.cleared=450;goView('vTrial')});await pg2.waitForTimeout(400);
  const s=await pg2.evaluate(()=>{const e=document.getElementById('vTrial'),bt=[...e.querySelectorAll('[data-tri]')].map(x=>x.getBoundingClientRect());const trl=document.querySelector('#trBot .trl'),pr=()=>document.getElementById('trBot').getBoundingClientRect(),first=e.querySelector('[data-tri]').getBoundingClientRect(),sc=getComputedStyle(trl).overflowY==='auto'&&trl.scrollHeight>trl.clientHeight,fv=first.top>=pr().top&&first.bottom<=pr().bottom;trl.scrollTop=trl.scrollHeight;const all=[...e.querySelectorAll('[data-tri]')],lb=all[all.length-1].getBoundingClientRect(),li=lb.top>=pr().top&&lb.bottom<=pr().bottom+1;return{scroll:sc,firstVis:fv,lastIn:li,panelB:pr().bottom,minH:Math.min(...bt.map(r=>r.height)),maxB:0,over:bt.filter(r=>r.right>innerWidth+1||r.left<-1).length,navT:document.querySelector('.nav').getBoundingClientRect().top,botT:document.getElementById('trBot').getBoundingClientRect().top,topB:document.querySelector('#vTrial .twtop').getBoundingClientRect().bottom}});
  ok(s.minH>=44&&s.over===0&&s.panelB<=s.navT,'360×640: Knöpfe mindestens 44 px, nichts seitlich abgeschnitten, das Feld endet über der Navigation ('+Math.round(s.panelB)+' ≤ '+Math.round(s.navT)+')');
  ok(s.scroll&&s.lastIn&&s.firstVis,'360×640: die Liste scrollt im Feld, der erste Knopf ist sichtbar und der letzte nach dem Scrollen auch');
  ok(s.botT>=s.topB,'360×640: das Feld überlappt die Titelzeile nicht');
  ok(errs.length===0,'keine Seitenfehler ('+errs.slice(0,2).join(' | ')+')');
  await b.close();console.log(`Wächterprüfungen-Map: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER:',e.message);process.exit(1)});
