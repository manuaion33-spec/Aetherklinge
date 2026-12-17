/* Tests für die Jagd-Map (Patch 4.16): Vollbild-Ansicht #vHunt für Bestienjagd und Großjagd (CLAUDE.md §66).
   Aufruf: node tests/jagdmap.js <www> [Port]
   Ohne Port: Quelltext, Daten (Bestienjagd, Großjagd, Tagesgrenzen, Plättchen), Bild und Freigabe.
   Mit Port (Server auf <www>, Playwright): Ansicht öffnen, Auswahl, Start beider Jagden, Tagesgrenze, Zurück, alter Spielstand. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const html=src('index.html'),meta=src('meta.js'),game=src('game.js'),css=src('style.css'),htv=src('huntview.js');

/* ── Aufbau: eine Ansicht für beide Jagden, keine Karten mehr im Abenteuer-Menü ── */
ok(/<section class="view jagd" id="vHunt"/.test(html),'Ansicht #vHunt ist vorhanden');
ok(/id="huBot"/.test(html)&&/<h2>JAGD<\/h2>/.test(html)&&/data-hv="back"/.test(html),'Titel „JAGD“, Zurück-Knopf und Inhaltsfeld (huBot)');
ok(html.indexOf('huntview.js')>html.indexOf('meta.js'),'huntview.js wird nach meta.js geladen');
ok(!/aHunt|aGiant/.test(meta)&&!/aHunt|aGiant/.test(html),'die Karten aHunt und aGiant im Abenteuer-Menü sind entfernt');
ok(!/function huntHTML|function giantHTML|huntHTML\(|giantHTML\(/.test(meta),'die alten Karten-Anzeigen huntHTML und giantHTML sind entfernt');
ok(!/data-g="(hunt|hlist|hpick|giant)"/.test(meta)&&!/\bhunt:runHunt\b|\bgiant:runGiant\b|\bhlist:openHuntList\b|\bhpick:\(\)/.test(meta),'keine Knöpfe und Einträge der alten Karten mehr');
ok(/hunt:\(\)=>goView\('vHunt'\)/.test(meta)&&/subTile\('hunt','🏹','Jagd'/.test(meta),'die Kachel „Jagd“ im Untermenü führt direkt in die Map');
ok(/v==='vMap'\|\|v==='vTower'\|\|v==='vEvent'\|\|v==='vHunt'[^?]*\?'vAdv'/.test(game),'die Navigation hebt bei vHunt „Abenteuer“ hervor');
ok(/v==='vHunt'&&typeof HTV!=='undefined'\)HTV\.render\(\)/.test(game),'show() zeichnet die Map beim Öffnen');
ok(/view==='vHunt'[^)]*\)m='map'/.test(game)||/\bvHunt:'map'/.test(src('audioslots.js')),'in der Map läuft die Kartenmusik');   /* ab §105 steht die Zuordnung Ansicht → Musik in audioslots.js (AUD.VIEW) */

/* ── Logik bleibt: Start, Punkte und Belohnung stehen weiter in meta.js ── */
for(const f of['runHunt','finishHunt','huntInfo','huntPicks','openHuntList','runGiant','finishGiant','ghState'])ok(new RegExp('(function '+f+'\\(|const '+f+'=)').test(meta),f+' steht weiter in meta.js');
ok(/useDay\('hunt'\)/.test(meta)&&/useDay\('giant'\)/.test(meta)&&/hpAbs:hp/.test(meta)&&/hpAbs:MODES\.giantHP\(teamPower\(\)\)/.test(meta),'Tagesgrenzen und Boss-Leben wie bisher');
ok(/kind:'hunt',back:'vHunt',title:'Bestienjagd/.test(meta)&&/kind:'hunt',back:'vHunt',title:'Großjagd/.test(meta),'beide Kämpfe kehren nach dem Ende in die Map zurück (back:\'vHunt\')');
ok(!/show\('vAdv'\)/.test(meta.slice(meta.indexOf('function finishGiant'),meta.indexOf('function openHuntList'))),'die Ergebnisfenster beider Jagden führen nicht mehr ins Abenteuer-Menü');
ok(/runHunt\(\)/.test(htv)&&/runGiant\(\)/.test(htv)&&/openHuntList\(\)/.test(htv)&&/show\('vAdv'\)/.test(htv),'Knöpfe rufen die bekannte Logik auf (Jagd, Großjagd, Bestenliste, Zurück)');
ok(!/save\.(gh|hunt\.(best|ms|w))\s*(=[^=]|\+=|-=|\+\+)/.test(htv)&&/save\.hunt\.sel=/.test(htv),'huntview.js verändert nur die Wahl der Bestie (save.hunt.sel), sonst keinen Stand');

/* ── Bildschleife (§36): nur Anzeige beim Öffnen, kein Zeichnen im Bild, kein Canvas, kein Zwischenspeicher ── */
ok(!/requestAnimationFrame|setInterval|getContext|new Image|createElement\('canvas'\)|new Map|new Float32Array/.test(htv),'huntview.js zeichnet nicht im Bild und hält keinen Zwischenspeicher');
ok(!/BILD-SCHLEIFE/.test(htv),'huntview.js liegt außerhalb der Bildschleife');

/* ── Daten: Bestienjagd und Großjagd (reine Funktionen) ── */
const ctx={console,Math,Object};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','sboss.js'])vm.runInContext(src(f)+'\n',ctx,{filename:f});
vm.runInContext(htv.replace("if(typeof document!=='undefined')HTV.init();",'')+'\nthis.__V=HTV;this.__M=MODES',ctx);
const V=ctx.__V,M=ctx.__M;
const MS=[[10000,5],[25000,10],[50000,20],[100000,30]];
const P=[['Wochenbestie','b1','glut'],['Schleierwolf','b2','flut'],['Zeitdrache','b3','zeit']];
{const I={w:7,n:'Wochenbestie',t:'b1',el:'glut',H:{best:[{s:30000}],ms:2},P,sb:false};
  const a=V.beast(I,1,MS);
  ok(a.left===2&&a.tries===3&&!a.disabled&&a.best===30000&&a.n==='Wochenbestie'&&!a.sb,'Bestienjagd nach 1 von 3: 2 übrig, Bestwert 30000');
  ok(a.ms.length===4&&a.ms.map(x=>x.on).join()==='true,true,false,false'&&a.ms.map(x=>x.at).join()==='10000,25000,50000,100000'&&a.ms[3].gems===30,'vier Plättchen (10000 bis 100000), die ersten zwei erreicht');
  ok(a.picks.length===3&&a.picks[0].wk&&!a.picks[1].wk&&a.picks[0].on&&!a.picks[1].on,'Auswahl: Wochenbestie zuerst und gewählt, dann die Herausforderungen');
  ok(V.beast(I,3,MS).left===0&&V.beast(I,3,MS).disabled&&V.beast(I,9,MS).left===0,'bei 3/3 gesperrt, der Rest wird nie negativ');
  ok(V.beast({...I,H:{best:[],ms:0}},0,MS).best===0&&V.beast({...I,H:{best:[],ms:0}},0,MS).ms.every(x=>!x.on),'ohne Wochenstand: Bestwert 0, kein Plättchen erreicht');
  const c=V.beast({...I,t:'b3',el:'zeit',n:'Zeitdrache',sb:true},0,MS);ok(c.sb&&c.picks[2].on&&!c.picks[0].on,'gewählte Herausforderung: sb gesetzt, die richtige Auswahl leuchtet')}
for(const w of[0,1,7,25,51,200]){const g=M.giantOf(w),G=V.giant(g,{w,best:0,ms:0},0);
  ok(G.n===g.n&&G.t===g.t&&G.el===g.el&&G.sz===g.sz,'Woche '+w+': die Großjagd zeigt den Riesen aus MODES.giantOf')}
{const g=M.giantOf(3),a=V.giant(g,{w:3,best:50000,ms:1},0),b=V.giant(g,{w:3,best:50000,ms:1},1),c=V.giant(g,{w:3,best:0,ms:0},M.GIANT.tries),d=V.giant(g,{w:3,best:0,ms:0},9);
  ok(a.left===M.GIANT.tries&&!a.disabled&&a.best===50000,'Großjagd ungespielt: alle Versuche übrig, Bestwert 50000');
  ok(b.left===M.GIANT.tries-1,'Großjagd nach einem Versuch: einer weniger');
  ok(c.left===0&&c.disabled&&d.left===0,'bei Erreichen der Tagesgrenze gesperrt, der Rest wird nie negativ');
  ok(a.ms.length===M.GIANT.ms.length&&a.ms.map(x=>x.at).join()===M.GIANT.ms.join()&&a.ms.map(x=>x.gems).join()===M.GIANT.msGems.join(),'Plättchen genau nach MODES.GIANT.ms und msGems');
  ok(a.ms.map(x=>x.on).join()==='true'+',false'.repeat(M.GIANT.ms.length-1),'Plättchen: nur der erste Meilenstein ist erreicht (ms=1)');
  ok(V.giant(g,{w:3,ms:0},0).best===0,'ohne Bestwert (alter Spielstand): 0, keine NaN-Werte')}

/* ── Bild, Größe und Freigabe ── */
const img=path.join(W,'img','hunt_map.webp');
ok(fs.existsSync(img),'www/img/hunt_map.webp ist vorhanden');
const kb=fs.existsSync(img)?fs.statSync(img).size/1024:0;
ok(kb>5&&kb<=60,'Hintergrundbild ist klein genug ('+kb.toFixed(1)+' KB, höchstens 60 KB)');
{const b=fs.readFileSync(img);ok(b.slice(0,4).toString()==='RIFF'&&b.slice(8,12).toString()==='WEBP','die Datei ist ein echtes WebP')}
ok(/url\(img\/hunt_map\.webp\)/.test(css),'style.css verweist auf das Bild (kein Canvas, nur Hintergrund)');
{let tot=0;const walk=d=>{for(const f of fs.readdirSync(d)){const p=path.join(d,f);fs.statSync(p).isDirectory()?walk(p):tot+=fs.statSync(p).size}};walk(path.join(W,'img'));
  ok(tot/1024<=10240,'www/img bleibt unter 10240 KB ('+(tot/1024).toFixed(0)+' KB)')}
{const fr=path.join(W,'..','assets','FREIGABEN.json');ok(fs.existsSync(fr),'assets/FREIGABEN.json ist vorhanden');
  if(fs.existsSync(fr)){const J=JSON.parse(fs.readFileSync(fr,'utf8')).files||{};
    for(const k of['assets/ui/hunt-map.jpg','www/img/hunt_map.webp']){ok(!!J[k]&&J[k].lizenz&&J[k].quelle&&J[k].freigabe,'Freigabe für '+k+' ist eingetragen');ok(fs.existsSync(path.join(W,'..',k)),k+' existiert (Eintrag ohne Datei wäre ein Fehler)')}}}
ok(fs.existsSync(path.join(W,'..','tools','hunt-map.py')),'tools/hunt-map.py erzeugt das WebP reproduzierbar');

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)}

/* ── im echten Spiel ── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const reset=(o)=>pg.evaluate((o)=>{const S=__ae.save;S.cleared=o.cleared;S.hunt={w:weekNo(),best:o.best||[],ms:o.ms||0};S.gh={w:weekNo(),best:o.gbest||0,ms:0};S.dun={d:today(),hunt:o.h||0,giant:o.g||0};goView('vHunt')},o);
  /* Abenteuer-Menü: keine Karten mehr */
  await pg.evaluate(()=>goView('vAdv'));await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>!document.getElementById('aHunt')&&!document.getElementById('aGiant')&&!/Ein Riese pro Woche|Wöchentliche Punktejagd/.test(document.getElementById('vAdv').innerText)),'Abenteuer-Menü zeigt weder die Karte „Bestienjagd“ noch „Großjagd“');
  /* Map öffnen */
  await reset({cleared:200,best:[{s:30000}],ms:2,gbest:60000});await pg.waitForTimeout(400);
  const names=await pg.evaluate(()=>({b:huntInfo().n,g:MODES.giantOf(weekNo()).n}));
  const v=await pg.evaluate(()=>{const e=document.getElementById('vHunt'),q=s=>document.querySelector(s).getBoundingClientRect();
    return{vis:!e.hidden&&getComputedStyle(e).display!=='none',others:[...document.querySelectorAll('.view')].filter(x=>x!==e&&!x.hidden&&getComputedStyle(x).display!=='none').length,txt:e.innerText,bg:getComputedStyle(e).backgroundImage,
      gh:q('[data-hv="hunt"]').height,gw:q('[data-hv="hunt"]').width,gg:q('[data-hv="giant"]').height,over:[...e.querySelectorAll('button')].filter(x=>{const r=x.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1}).length,
      nav:[...document.querySelectorAll('.nav button.on')].map(x=>x.dataset.v).join(),pick:document.querySelectorAll('[data-hv="pick"]').length}});
  ok(v.vis&&v.others===0,'die Jagd-Map ist die einzige sichtbare Ansicht');
  ok(/JAGD/.test(v.txt)&&/Bestienjagd/.test(v.txt)&&/Großjagd/.test(v.txt)&&v.txt.includes(names.b)&&v.txt.includes(names.g),'zeigt Titel, beide Jagden und beide Gegnernamen');
  ok(/Bestwert 30\.?000/.test(v.txt)&&/Bestwert 60\.?000/.test(v.txt)&&/3\/3 heute/.test(v.txt)&&new RegExp('2/2 heute').test(v.txt),'zeigt Bestwerte (30000 und 60000) und die Tagesversuche (3/3 und 2/2)');
  ok(/hunt_map\.webp/.test(v.bg),'das Burgbild ist als Hintergrund gesetzt');
  ok(v.gh>=44&&v.gw>=120&&v.gg>=44&&v.over===0,'Knöpfe sind groß genug (Höhe '+Math.round(v.gh)+', Breite '+Math.round(v.gw)+') und im Bild');
  ok(v.nav==='vAdv','in der Navigation ist „Abenteuer“ aktiv');
  ok(v.pick>=2,'die Auswahl der Bestie zeigt mehrere Knöpfe ('+v.pick+')');
  /* Auswahl der Bestie bleibt in der Map und wird gespeichert */
  const pk=await pg.evaluate(()=>{const bs=[...document.querySelectorAll('[data-hv="pick"]')];return bs.length>1?bs[1].dataset.hp:null});
  await pg.click('[data-hv="pick"]:nth-child(2)');await pg.waitForTimeout(200);
  const af=await pg.evaluate(()=>({sel:__ae.save.hunt.sel,view,on:document.querySelector('[data-hv="pick"].on')&&document.querySelector('[data-hv="pick"].on').dataset.hp}));
  ok(af.view==='vHunt'&&af.sel===pk&&af.on===pk,'Auswahl wechselt, die Map bleibt offen und save.hunt.sel ist gesetzt ('+JSON.stringify(af)+')');
  await pg.click('[data-hv="pick"]:nth-child(1)');await pg.waitForTimeout(200);
  ok(await pg.evaluate(()=>!__ae.save.hunt.sel),'die Wochenbestie ist wieder gewählt (sel leer)');
  /* Bestenliste: Fenster, die Map bleibt */
  await pg.click('[data-hv="list"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/Bestenliste/.test(document.body.innerText)&&view==='vHunt'),'„Bestenliste“ öffnet das Fenster, die Map bleibt im Hintergrund');
  await pg.evaluate(()=>closeModal());await pg.waitForTimeout(200);
  /* Bestienjagd starten */
  await reset({cleared:200,h:0,g:0});await pg.waitForTimeout(300);
  await pg.click('[data-hv="hunt"]');await pg.waitForTimeout(1200);
  const bh=await pg.evaluate(()=>({view,kind:sd&&sd.kind,back:sd&&sd.back,used:dayCount('hunt')}));
  ok(bh.view==='vBattle'&&bh.kind==='hunt'&&bh.back==='vHunt'&&bh.used===1,'„JAGEN“ startet eine Bestienjagd, zählt 1 von 3 und kehrt in die Map zurück ('+JSON.stringify(bh)+')');
  /* Großjagd starten */
  await reset({cleared:200,h:0,g:0});await pg.waitForTimeout(300);
  await pg.click('[data-hv="giant"]');await pg.waitForTimeout(1200);
  const bg=await pg.evaluate(()=>({view,kind:sd&&sd.kind,back:sd&&sd.back,used:dayCount('giant')}));
  ok(bg.view==='vBattle'&&bg.kind==='hunt'&&bg.back==='vHunt'&&bg.used===1,'„JAGEN“ der Großjagd zählt 1 von 2 und kehrt in die Map zurück ('+JSON.stringify(bg)+')');
  /* Tagesgrenzen: jede Jagd für sich */
  await reset({cleared:200,h:3,g:0});await pg.waitForTimeout(300);
  const l1=await pg.evaluate(()=>({h:document.querySelector('[data-hv="hunt"]').disabled,g:document.querySelector('[data-hv="giant"]').disabled}));
  ok(l1.h&&!l1.g,'bei 3/3 Bestienjagden ist nur die Bestienjagd gesperrt');
  const GT=await pg.evaluate(()=>MODES.GIANT.tries);
  await reset({cleared:200,h:0,g:GT});await pg.waitForTimeout(300);
  const l2=await pg.evaluate(()=>({h:document.querySelector('[data-hv="hunt"]').disabled,g:document.querySelector('[data-hv="giant"]').disabled}));
  ok(!l2.h&&l2.g,'bei Tagesgrenze der Großjagd ist nur die Großjagd gesperrt');
  /* Zurück */
  await pg.click('[data-hv="back"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('vAdv').hidden&&document.getElementById('vHunt').hidden),'Zurück führt ins Abenteuer-Menü');
  /* Kachel im Untermenü */
  /* alter Spielstand ohne Felder */
  const old=await pg.evaluate(()=>{try{const S=__ae.save;S.hunt=undefined;S.gh=undefined;goView('vHunt');return document.getElementById('vHunt').innerText}catch(e){return 'FEHLER '+e.message}});
  ok(/JAGEN/.test(old)&&!/NaN|undefined|FEHLER/.test(old),'Spielstand ohne hunt/gh: „JAGEN“, keine NaN-Werte');
  /* kleiner Bildschirm */
  await pg.setViewportSize({width:360,height:640});await pg.waitForTimeout(300);
  const sm=await pg.evaluate(()=>{const e=document.getElementById('vHunt'),nav=document.querySelector('nav').getBoundingClientRect(),bt=document.getElementById('huBot').getBoundingClientRect();return{over:[...e.querySelectorAll('button')].filter(x=>{const q=x.getBoundingClientRect();return q.right>innerWidth+1||q.left<-1}).length,bot:Math.round(bt.bottom),top:Math.round(bt.top),nav:Math.round(nav.top),h:[...e.querySelectorAll('[data-hv="hunt"],[data-hv="giant"]')].map(x=>Math.round(x.getBoundingClientRect().height))}});
  ok(sm.over===0&&sm.bot<=sm.nav+4,'auf 360×640 liegt nichts außerhalb und das Feld endet über der Navigation ('+sm.bot+' ≤ '+sm.nav+')');
  ok(sm.top>=40&&sm.h.every(x=>x>=40),'auf 360×640 bleibt Platz unter der Titelzeile und die Knöpfe sind noch groß genug ('+sm.top+', '+sm.h.join('/')+')');
  ok(errs.length===0,'keine Seitenfehler '+errs.join('|').slice(0,100));
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
