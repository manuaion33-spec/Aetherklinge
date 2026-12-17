/* Tests für die Event-Insel-Map (Patch 4.15): Vollbild-Ansicht #vEvent für das Wochen-Event und die zwei offenen Event-Inseln (CLAUDE.md §65).
   Aufruf: node tests/eventmap.js <www> [Port]
   Ohne Port: Quelltext, Daten (Wochen-Event, Inseln, Sperre, Tagesgrenze, Plättchen), Bild und Freigabe.
   Mit Port (Server auf <www>, Playwright): Ansicht öffnen, Start von Wochen-Event und Insel, Tagesgrenze, Sperre, Zurück, alter Spielstand. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const html=src('index.html'),meta=src('meta.js'),game=src('game.js'),css=src('style.css'),evv=src('eventview.js');

/* ── Aufbau: eine Ansicht, keine Karten mehr im Abenteuer-Menü ── */
ok(/<section class="view event" id="vEvent"/.test(html),'Ansicht #vEvent ist vorhanden');
ok(/id="evBot"/.test(html)&&/<h2>EVENT-INSEL<\/h2>/.test(html)&&/data-ev="back"/.test(html),'Titel „EVENT-INSEL“, Zurück-Knopf und Inhaltsfeld (evBot)');
ok(html.indexOf('eventview.js')>html.indexOf('meta.js'),'eventview.js wird nach meta.js geladen');
ok(!/aEvent|aIsl/.test(meta)&&!/aEvent|aIsl/.test(html),'die Karten aEvent und aIsl im Abenteuer-Menü sind entfernt');
ok(!/function islHTML/.test(meta)&&!/islHTML\(/.test(meta),'die alte Listen-Anzeige islHTML ist entfernt');
ok(!/data-g="event"|data-g="isl"/.test(meta)&&!/\bevent:runEvent\b|\bisl:\(\)=>runIsland/.test(meta),'keine Knöpfe und Einträge der alten Karten mehr');
ok(/event:\(\)=>goView\('vEvent'\)/.test(meta),'die Kachel „Event-Insel“ im Untermenü führt direkt in die Map');
ok(/v==='vMap'\|\|v==='vTower'\|\|v==='vEvent'[^?]*\?'vAdv'/.test(game),'die Navigation hebt bei vEvent „Abenteuer“ hervor');
ok(/v==='vEvent'&&typeof EVV!=='undefined'\)EVV\.render\(\)/.test(game),'show() zeichnet die Map beim Öffnen');
ok(/view==='vEvent'[^)]*\)m='map'/.test(game)||/\bvEvent:'map'/.test(src('audioslots.js')),'in der Map läuft die Kartenmusik');   /* ab §105 steht die Zuordnung Ansicht → Musik in audioslots.js (AUD.VIEW) */

/* ── Logik bleibt: Start, Fortschritt und Belohnung stehen weiter in meta.js ── */
for(const f of['runEvent','runIsland','evInfo','islState'])ok(new RegExp('(function '+f+'\\(|const '+f+'=)').test(meta),f+' steht weiter in meta.js');
ok(/save\.evc\.c=Math\.max\(save\.evc\.c,i\+1\)/.test(meta)&&/R\.next=runEvent/.test(meta),'Wochen-Event: Fortschritt und nächste Stufe wie bisher');
ok(/useDay\('isl'\)/.test(meta)&&/MODES\.islMilestone\(i\+1\)/.test(meta)&&/MODES\.islRepeat\(i\)/.test(meta),'Inseln: Tagesgrenze, Meilensteine und Wiederholung wie bisher');
ok(/kind:'event',back:'vEvent'/.test(meta)&&(meta.match(/back:'vEvent'/g)||[]).length===2,'beide Kämpfe kehren nach dem Ende in die Map zurück (back:\'vEvent\')');
ok(/runEvent\(\)/.test(evv)&&/runIsland\(b\.dataset\.i\)/.test(evv)&&/show\('vAdv'\)/.test(evv),'Knöpfe rufen die bekannte Logik auf (Wochen-Event, Insel, Zurück)');
ok(!/save\.(isl|evc)(\.[a-z]+|\[[^\]]*\])?\s*(=[^=]|\+=|-=|\+\+)/.test(evv),'eventview.js verändert den Stand (save.isl, save.evc) nirgends');

/* ── Bildschleife (§36): nur Anzeige beim Öffnen, kein Zeichnen im Bild, kein Canvas, kein Zwischenspeicher ── */
ok(!/requestAnimationFrame|setInterval|getContext|new Image|createElement\('canvas'\)|new Map|new Float32Array/.test(evv),'eventview.js zeichnet nicht im Bild und hält keinen Zwischenspeicher');
ok(!/BILD-SCHLEIFE/.test(evv),'eventview.js liegt außerhalb der Bildschleife');

/* ── Daten: Wochen-Event und Inseln (reine Funktionen) ── */
const ctx={console,Math,Object};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','sboss.js'])vm.runInContext(src(f)+'\n',ctx,{filename:f});
vm.runInContext(evv.replace("if(typeof document!=='undefined')EVV.init();",'')+'\nthis.__V=EVV;this.__M=MODES;this.__H=HEROES',ctx);
const V=ctx.__V,M=ctx.__M,H=ctx.__H;
{const h={epi:'die Zeitpuppenspielerin',el:'zeit',name:'Vireth'};
  const a=V.weekly({h,c:3,left:6});ok(a.label==='Stufe 4'&&!a.done&&a.stages===10&&a.left===6&&a.name==='Vireth'&&a.epi===h.epi,'Wochen-Event bei 3/10: „Stufe 4“');
  const b=V.weekly({h,c:10,left:1});ok(b.label==='Erneut (Erwachen)'&&b.done,'Wochen-Event bei 10/10: „Erneut (Erwachen)“');
  ok(V.weekly({h,c:0,left:7}).label==='Stufe 1','Wochen-Event ganz neu: „Stufe 1“')}
for(const w of[0,1,7,25,51,200]){const L=V.islands({},0,w,0),O=M.islOpen(w);
  ok(L.length===2&&L.every((x,i)=>x.k===O[i].k&&x.n===O[i].n&&x.el===O[i].el),'Woche '+w+': die zwei offenen Inseln wie MODES.islOpen')}
{const w=3,k=M.islOpen(w)[0].k,L=V.islands({[k]:4},500,w,0)[0];
  ok(L.p===4&&!L.done&&L.can&&!L.disabled&&L.label==='Etappe 5'&&L.N===10&&L.need===0,'Insel bei 4/10: „Etappe 5“, spielbar');
  ok(L.ms.length===M.ISL.ms.length&&L.ms.map(x=>x.at).join()==='3,5,8,10','vier Meilenstein-Plättchen (3, 5, 8, 10)');
  ok(L.ms.map(x=>x.on).join()==='true,false,false,false','Plättchen: nur Meilenstein 3 ist erreicht (4/10)');
  ok(L.ms.every((x,i)=>{const m=M.ISL.ms[i];return x.txt===(m.tier?(m.tier>L.hero.r?m.tier+'★':'Held'):'+'+m.gems+'💎')}),'Plättchen zeigen Edelsteine, Sterne oder „Held“ genau nach MODES.ISL.ms')}
{const w=3,k=M.islOpen(w)[0].k,fin=V.islands({[k]:10},0,w,0)[0];ok(fin.done&&fin.label==='Wiederholen'&&fin.can&&!fin.disabled,'Insel bei 10/10: „Wiederholen“ ist immer möglich')}
{const w=3,k=M.islOpen(w)[0].k,ms=M.ISL.ms.find(m=>m.need);
  if(ms){const p=ms.at-1,lo=V.islands({[k]:p},ms.need-1,w,0)[0],hi=V.islands({[k]:p},ms.need,w,0)[0];
    ok(!lo.can&&lo.disabled&&lo.need===ms.need,'vor Meilenstein '+ms.at+' gesperrt: ab Stufe '+ms.need+' (Stufe '+(ms.need-1)+' reicht nicht)');
    ok(hi.can&&!hi.disabled&&hi.need===0,'ab Stufe '+ms.need+' freigeschaltet')}
  else ok(false,'MODES.ISL.ms hat keinen Meilenstein mit Stufenvoraussetzung')}
{const w=3,s0=V.islands({},500,w,0),s4=V.islands({},500,w,4),s5=V.islands({},500,w,5),s9=V.islands({},500,w,9);
  ok(s0[0].left===5&&s4[0].left===1&&s5[0].left===0&&s9[0].left===0,'Rest der Tagesgrenze: 5, 1, 0, nie negativ');
  ok(s0.every(x=>!x.disabled)&&s4.every(x=>!x.disabled)&&s5.every(x=>x.disabled),'bei 5/5 Inselkämpfen sind alle Knöpfe gesperrt')}
{const L=V.islands(undefined,0,0,0);ok(L.length===2&&L.every(x=>x.p===0),'ohne Spielstandfeld (alter Spielstand) beginnen die Inseln bei 0')}

/* ── Bild, Größe und Freigabe ── */
const img=path.join(W,'img','event_map.webp');
ok(fs.existsSync(img),'www/img/event_map.webp ist vorhanden');
const kb=fs.existsSync(img)?fs.statSync(img).size/1024:0;
ok(kb>5&&kb<=60,'Hintergrundbild ist klein genug ('+kb.toFixed(1)+' KB, höchstens 60 KB)');
{const b=fs.readFileSync(img);ok(b.slice(0,4).toString()==='RIFF'&&b.slice(8,12).toString()==='WEBP','die Datei ist ein echtes WebP')}
ok(/url\(img\/event_map\.webp\)/.test(css),'style.css verweist auf das Bild (kein Canvas, nur Hintergrund)');
{let tot=0;const walk=d=>{for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?walk(p):tot+=fs.statSync(p).size}};walk(path.join(W,'img'));
  ok(tot/1024<=10240,'www/img bleibt unter 10240 KB ('+(tot/1024).toFixed(0)+' KB)')}
{const fr=path.join(W,'..','assets','FREIGABEN.json');ok(fs.existsSync(fr),'assets/FREIGABEN.json ist vorhanden');
  if(fs.existsSync(fr)){const J=JSON.parse(fs.readFileSync(fr,'utf8')).files||{};
    for(const k of['assets/ui/event-map.jpg','www/img/event_map.webp']){ok(!!J[k]&&J[k].lizenz&&J[k].quelle&&J[k].freigabe,'Freigabe für '+k+' ist eingetragen');ok(fs.existsSync(path.join(W,'..',k)),k+' existiert (Eintrag ohne Datei wäre ein Fehler)')}}}
ok(fs.existsSync(path.join(W,'..','tools','event-map.py')),'tools/event-map.py erzeugt das WebP reproduzierbar');

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)}

/* ── im echten Spiel ── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const reset=(o)=>pg.evaluate((o)=>{const S=__ae.save;S.cleared=o.cleared;S.evc={w:weekNo(),c:o.c,got:0};S.isl=o.isl;S.dun={d:today(),isl:o.used||0};goView('vEvent')},o);
  /* Abenteuer-Menü: keine Karten mehr */
  await pg.evaluate(()=>goView('vAdv'));await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>!document.getElementById('aEvent')&&!document.getElementById('aIsl')&&!/Event-Inseln\b|Zwei Inseln pro Woche/.test(document.getElementById('vAdv').innerText)),'Abenteuer-Menü zeigt weder die Karte „Event-Insel“ noch „Event-Inseln“');
  /* Map öffnen */
  await reset({cleared:200,c:3,isl:{}});await pg.waitForTimeout(400);
  const islN=await pg.evaluate(()=>MODES.islOpen(weekNo()).map(i=>i.n));
  const v=await pg.evaluate(()=>{const e=document.getElementById('vEvent'),g=document.querySelector('[data-ev="week"]').getBoundingClientRect();
    return{vis:!e.hidden&&getComputedStyle(e).display!=='none',others:[...document.querySelectorAll('.view')].filter(x=>x!==e&&!x.hidden&&getComputedStyle(x).display!=='none').length,txt:e.innerText,bg:getComputedStyle(e).backgroundImage,gh:g.height,gw:g.width,over:[...e.querySelectorAll('button')].filter(x=>{const q=x.getBoundingClientRect();return q.right>innerWidth+1||q.left<-1}).length,
      nav:[...document.querySelectorAll('.nav button.on')].map(x=>x.dataset.v).join()}});
  ok(v.vis&&v.others===0,'die Event-Map ist die einzige sichtbare Ansicht');
  ok(/EVENT-INSEL/.test(v.txt)&&/Event-Insel: /.test(v.txt)&&/3\/10 Stufen/.test(v.txt)&&/STUFE 4/.test(v.txt),'zeigt Titel, Wochen-Event (3/10) und „STUFE 4“');
  ok(islN.every(x=>v.txt.includes(x))&&/Etappe 1/.test(v.txt)&&/Heute noch 5\/5 Inselkämpfe/.test(v.txt),'zeigt beide offene Inseln mit „Etappe 1“ und 5/5 Inselkämpfen');
  ok(/event_map\.webp/.test(v.bg),'das Inselbild ist als Hintergrund gesetzt');
  ok(v.gh>=44&&v.gw>=200&&v.over===0,'Knöpfe sind groß genug (Höhe '+Math.round(v.gh)+', Breite '+Math.round(v.gw)+') und im Bild');
  ok(v.nav==='vAdv','in der Navigation ist „Abenteuer“ aktiv');
  /* Wochen-Event starten */
  await pg.click('[data-ev="week"]');await pg.waitForTimeout(1200);
  const bw=await pg.evaluate(()=>({view,kind:sd&&sd.kind,back:sd&&sd.back}));
  ok(bw.view==='vBattle'&&bw.kind==='event'&&bw.back==='vEvent','„STUFE 4“ startet einen Event-Kampf, Rückkehr in die Map ('+JSON.stringify(bw)+')');
  /* Insel starten, Tagesgrenze zählt */
  await reset({cleared:200,c:0,isl:{},used:0});await pg.waitForTimeout(300);
  await pg.click('[data-ev="isl"]');await pg.waitForTimeout(1200);
  const bi=await pg.evaluate(()=>({view,kind:sd&&sd.kind,back:sd&&sd.back,used:dayCount('isl')}));
  ok(bi.view==='vBattle'&&bi.kind==='event'&&bi.back==='vEvent'&&bi.used===1,'„Etappe 1“ startet einen Inselkampf, zählt 1 von 5 und kehrt in die Map zurück ('+JSON.stringify(bi)+')');
  /* Tagesgrenze erreicht: Inselknöpfe gesperrt, Wochen-Event bleibt spielbar */
  await reset({cleared:200,c:0,isl:{},used:5});await pg.waitForTimeout(300);
  const lim=await pg.evaluate(()=>({isl:[...document.querySelectorAll('[data-ev="isl"]')].map(x=>x.disabled),wk:document.querySelector('[data-ev="week"]').disabled,txt:document.getElementById('vEvent').innerText}));
  ok(lim.isl.length===2&&lim.isl.every(Boolean)&&!lim.wk&&/Heute noch 0\/5/.test(lim.txt),'bei 5/5 Inselkämpfen sind die Inseln gesperrt, das Wochen-Event nicht');
  /* Sperre durch Stufe */
  const ms=await pg.evaluate(()=>MODES.ISL.ms.find(m=>m.need));
  const k0=await pg.evaluate(()=>MODES.islOpen(weekNo())[0].k);
  await reset({cleared:ms.need-1,c:0,isl:{[k0]:ms.at-1},used:0});await pg.waitForTimeout(300);
  const lk=await pg.evaluate(()=>({d:document.querySelector('[data-ev="isl"]').disabled,txt:document.getElementById('vEvent').innerText}));
  ok(lk.d&&new RegExp('ab Stufe '+ms.need).test(lk.txt),'gesperrte Etappe zeigt „ab Stufe '+ms.need+'“ und ist nicht antippbar');
  /* Zurück */
  await pg.click('[data-ev="back"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('vAdv').hidden&&document.getElementById('vEvent').hidden),'Zurück führt ins Abenteuer-Menü');
  /* alter Spielstand ohne Felder */
  const old=await pg.evaluate(()=>{try{const S=__ae.save;S.isl=undefined;S.evc=undefined;goView('vEvent');return document.getElementById('vEvent').innerText}catch(e){return 'FEHLER '+e.message}});
  ok(/STUFE 1/.test(old)&&!/NaN|undefined|FEHLER/.test(old),'Spielstand ohne isl/evc: „STUFE 1“, keine NaN-Werte');
  /* kleiner Bildschirm */
  await pg.setViewportSize({width:360,height:640});await pg.waitForTimeout(300);
  const sm=await pg.evaluate(()=>{const e=document.getElementById('vEvent'),nav=document.querySelector('nav').getBoundingClientRect(),bt=document.getElementById('evBot').getBoundingClientRect();return{over:[...e.querySelectorAll('button')].filter(x=>{const q=x.getBoundingClientRect();return q.right>innerWidth+1||q.left<-1}).length,bot:Math.round(bt.bottom),nav:Math.round(nav.top)}});
  ok(sm.over===0&&sm.bot<=sm.nav+4,'auf 360×640 liegt nichts außerhalb und das Feld endet über der Navigation ('+sm.bot+' ≤ '+sm.nav+')');
  ok(errs.length===0,'keine Seitenfehler '+errs.join('|').slice(0,100));
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
