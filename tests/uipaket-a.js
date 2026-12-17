/* UI-Paket A (Patch 4.48, CLAUDE.md §99): Startmenü, Story-Karte mit Elementar-Ebenen und Punkt-zu-Punkt-Weg, Lexikon als Kodex, Sparsam.
   Aufruf: node tests/uipaket-a.js <www> [Port]
   Ohne Port: Daten und Bausteine in uia.js (vm), Einbindung und Ladereihenfolge, Quelltext-Regeln (kein DOM/Zufall in uia.js,
   keine Zuteilung in homeRays, Sparsam-Regeln, Animationen nur über transform/opacity), Kodex schreibt nichts in den Spielstand.
   Mit Port (Playwright, 360×640): Startmenü ohne Überlappung, Karte für alle 11 Ebenen, Weg und Knoten, haftender Kopf, Knoten öffnet die Stufe,
   Lexikon mit Reitern, Detailakten ohne Überdeckung, Gegnerbilder erst beim Sichtbarwerden, Elementrad-Beschriftung frei, Sparsam und Hoch. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(W,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`])\/\/.*$/gm,'$1');
const html=rd('index.html'),uiaSrc=rd('uia.js'),css=rd('uia.css'),game=rd('game.js'),meta=rd('meta.js'),w3=rd('world3.js'),guard=rd('guard.js'),style=rd('style.css');

/* 1) Einbindung */
const pos=s=>html.indexOf(s);
ok(pos('href="uia.css"')>pos('href="style.css"')&&pos('href="style.css"')>0,'uia.css wird nach style.css geladen');
ok(pos('src="uia.js"')>pos('src="data.js"')&&pos('src="uia.js"')<pos('src="game.js"'),'uia.js lädt nach data.js und vor game.js');
ok(/id="mapHead"/.test(html)&&/id="rLayer"/.test(html)&&/id="rProg"/.test(html)&&/id="rDanger"/.test(html)&&/id="rName"/.test(html)&&/id="rInfo"/.test(html)&&/id="chron"/.test(html),'Karten-Kopf mit Ebene, Fortschritt, Gegnerstärke; alte Kennungen bleiben');
ok(!/uia|UIA/.test(guard),'kein neuer Zwischenspeicher in guard.js');
ok(!/uia/.test(style),'style.css bleibt unberührt (Kopfleisten-Regel am Ende, §79)');

/* 2) uia.js: rein */
const U=strip(uiaSrc);
ok(!/document|window|localStorage|\bsave\b|Math\.random|Date\.|performance\.|new Map|new Set|setTimeout|requestAnimationFrame/.test(U),'uia.js ohne DOM, Spielstand, Zufall, Uhr und Zwischenspeicher');
const ctx={Math,JSON,Object,Array,Set,growth:L=>1+.06*(L-1)+.00012*(L-1)**2};vm.createContext(ctx);vm.runInContext(uiaSrc+'\nthis.UIA=UIA',ctx);const A=ctx.UIA;
const ELS=['glut','flut','hain','sturm','licht','schatten','frost','erde','zeit','aether','seuche'];
ok(Object.isFrozen(A)&&Object.isFrozen(A.LAYER)&&Object.isFrozen(A.HOME)&&Object.isFrozen(A.MAP),'UIA, Ebenen und Zahlen sind eingefroren');
ok(A.check(ELS).length===0,'jede der 11 Elementar-Ebenen hat einen eigenen Namen und eine eigene Atmosphäre '+JSON.stringify(A.check(ELS)));
ok(A.layer('glut').n==='Vulkan-Ebene'&&A.layer('flut').n==='Meeres-Ebene'&&A.layer('seuche').n==='Sumpf-Ebene','Vulkan, Meere und Sumpf vorhanden');
ok(A.layer('xyz').n&&A.layer('xyz').fx,'unbekanntes Element fällt auf eine Ersatz-Ebene zurück');
/* Geometrie wie bisher (Straße in mapArt bleibt deckungsgleich) */
ok([0,1,7,19].every(i=>Math.abs(A.nx(i)-(50+30*Math.sin(i*.95)))<1e-9&&A.ny(i)===i*80+50)&&A.mapH(20)===20*80+50,'Knoten-Lage und Kartenhöhe wie bisher');
/* Stand einer Region */
const R=(f,c)=>JSON.stringify(A.region(f,c,20));
ok(R(1,0)==='{"done":0,"cur":0,"full":false,"end":0}','Start: kein Knoten geschafft, Knoten 1 ist der nächste');
ok(R(81,87)==='{"done":7,"cur":7,"full":false,"end":7}','Mitte: 7 geschafft, Weg bis zum 8. Knoten');
ok(R(21,40)==='{"done":20,"cur":-1,"full":true,"end":19}','Region geschafft: Weg über alle Knoten, kein nächster');
ok(R(141,87)==='{"done":0,"cur":-1,"full":false,"end":-1}','gesperrte Region: kein Fortschritt');
ok(R(1,19)==='{"done":19,"cur":19,"full":false,"end":19}','letzter Knoten (Wächter) ist der nächste');
const cls=s=>(s.match(/class="(tr\d)"/g)||[]).map(x=>x.slice(7,10)).join();
ok(cls(A.pathSVG(20,A.region(81,87,20)))==='tr0,tr1,tr2,tr3,tr4','Weg: Unterlage, Rest, Leuchten, Gold, fließendes letztes Stück');
ok(cls(A.pathSVG(20,A.region(1,0,20)))==='tr0,tr1','am Anfang nur der gestrichelte Weg');
ok(cls(A.pathSVG(20,A.region(21,40,20)))==='tr0,tr1,tr2,tr3','geschaffte Region: goldener Weg ohne fließendes Stück');
const nh=A.nodesHTML(81,87,20);
ok((nh.match(/<button /g)||[]).length===20&&(nh.match(/class="node done/g)||[]).length===7&&(nh.match(/class="node cur/g)||[]).length===1&&(nh.match(/ disabled/g)||[]).length===12,'20 Knoten: 7 geschafft, 1 nächster, 12 gesperrt');
ok(/data-l="90"[^>]*aria-label="Stufe 90 · Boss · Gegnerstärke ×/.test(nh)&&/data-l="85"[^>]*aria-label="Stufe 85 · Elite · /.test(nh)&&/class="node lock boss"/.test(nh),'Boss und Elite mit Gegnerstärke im Vorlesetext');
ok(A.danger(1)===1&&A.danger(100)===Math.round(ctx.growth(100)*10)/10,'Gegnerstärke wie stageData (growth)');
ok(A.rangeTxt(81,20)===`Gegnerstärke ×${A.danger(81).toFixed(1).replace('.',',')} – ×${A.danger(100).toFixed(1).replace('.',',')}`,'Kopf nennt die Gegnerstärke der Region (mit Komma)');
ok(ELS.every(e=>A.atmoHTML(e).includes('a-'+A.layer(e).fx)&&(A.atmoHTML(e).match(/<i /g)||[]).length===3),'Atmosphäre: drei feste Schichten je Ebene');
const ch=A.cdxHead('f',{h:[3,40],f:[5,10]});
ok((ch.match(/role="tab"/g)||[]).length===3&&/aria-selected="true" class="on" data-a="tf"/.test(ch)&&/3\/40/.test(ch)&&/5\/10/.test(ch)&&/width:50%/.test(ch),'Lexikon-Kopf: drei Reiter, gewählter markiert, Zähler und Balken');
ok(A.pct(1,0)===0&&A.pct(5,4)===100&&A.pct(1,3)===33,'Prozent begrenzt');
const lp=A.lblPos(100,100,100,40,60,22),ls=A.lblPos(100,100,160,100,60,22);ok(Math.abs(lp[0]-100)<1e-9&&Math.abs(lp[1]-10)<1e-9&&lp[2]==='middle'&&ls[2]==='start'&&A.lblPos(100,100,40,100,60,22)[2]==='end','Elementrad: Beschriftung liegt außen auf der Achse vom Mittelpunkt');
ok(/class="cdr"><b>K<\/b><p>T<\/p>/.test(A.cdl([['K','T']])),'Detailzeile: Titel über dem Text');

/* 3) Anbindung und Regeln im Spielcode */
const G=strip(game),M=strip(meta),W3=strip(w3);
const SW=/save(\.[a-zA-Z_$][\w$]*|\[[^\]]+\])+\s*(=[^=]|\+=|-=|\+\+|--)|\bdelete\s+save\b|Object\.assign\(\s*save\b/;
const rm=G.slice(G.indexOf('function renderMap(){'),G.indexOf("$('rPrev').addEventListener"));
ok(/UIA\.pathSVG\(PER,Rg\)/.test(rm)&&/UIA\.nodesHTML\(first,save\.cleared,PER\)/.test(rm)&&/UIA\.atmoHTML\(el\)/.test(rm)&&/mapArt\(el,mapReg,PW,H,pts2\)/.test(rm),'renderMap baut Weg, Knoten und Atmosphäre aus uia.js, die gemalte Karte bleibt');
ok(!SW.test(rm),'renderMap schreibt nichts in den Spielstand');
const sq=G.slice(G.indexOf('function syncQ('),G.indexOf('function show(v)'));
ok(/app\.classList\.toggle\('qlo',\(save\.opt\.q\|0\)>=2\)/.test(sq)&&(G.match(/classList\.toggle\('qlo'/g)||[]).length===1,'Sparsam-Klasse an einer Stelle (syncQ)');
ok(/syncQ\(\)/.test(G.slice(G.indexOf('function show(v)'),G.indexOf('function show(v)')+2500))&&/save\.opt\.q=\+e\.target\.value;[^}]*syncQ\(\)/.test(G)&&/save\.opt\.q=\(save\.opt\.q\|0\)\+1;store\(\);syncQ\(\)/.test(G)&&/save\.opt\.q=q;[^\n]*syncQ\(\)/.test(M),'syncQ nach jeder Änderung der Grafikstufe (Ansicht, Einstellung, Gerätetest, automatische Anpassung)');
const hr=M.slice(M.indexOf('function homeRays('),M.indexOf('function drawHome('));
ok(hr.length>50&&!/\bnew\b|=>|create(Linear|Radial)Gradient|\.(push|map|filter|slice|concat)\(|\[|`|'\s*\+|\+\s*'/.test(hr),'homeRays ohne Objekte, Listen, Verläufe und Texte je Bild');
ok(/c\.save\(\)/.test(hr)&&/c\.restore\(\)/.test(hr),'homeRays setzt den Zeichenzustand zurück');
ok(/if\(save\.opt\.q<2\)\{drawWeather\(c,time,el,W,H\);homeRays\(c,W,H,ELEM\[el\]\.l,time\)\}/.test(M),'Lichtstrahlen nur außerhalb von „Sparsam“');
const cdx=M.slice(M.indexOf('function cdxCounts('),M.indexOf('const FCACHE=new Map();'))+M.slice(M.indexOf('const foeImg='),M.indexOf('async function packSave'))+W3.slice(W3.indexOf('function openWheel('),W3.indexOf('const VXT='));
ok(cdx.length>500&&!SW.test(cdx.replace(/dexF=b\.dataset\.f/,'')),'Lexikon schreibt nichts in den Spielstand');
ok(/cdxWrap\('h'/.test(M)&&/cdxWrap\('f'/.test(M)&&/cdxWrap\('w'/.test(W3),'Helden, Gegner und Elementrad sind Reiter eines Fensters');
ok(/img\[data-p\],img\[data-fo\]/.test(M)&&/data-fo="\$\{t\}"/.test(M),'Gegnerbilder werden erst beim Sichtbarwerden gezeichnet');
ok(/\(\{mis:openMissions,ach:openAch,login:\(\)=>showLogin\(false\),tower:openTower,dex:openDex,fdex:openFDex,code:openSaveCode\}\)\[g\]\(\)/.test(M),'Einstiege der Übersicht unverändert');

/* 4) CSS: Sparsam, ruhige Bewegung, nur transform/opacity */
const C=strip(css);
ok(/\.qlo \.atmo \.a2,\.qlo \.atmo \.a3,\.qlo \.mp,\.qlo \.mcloud\{display:none\}/.test(C),'Sparsam: keine Teilchen, keine Blitze, keine Wolken');
ok(/\.qlo \.hnext::after,\.qlo \.hmbar i::after,\.qlo \.node\.cur::before\{display:none\}/.test(C),'Sparsam: kein Glanz-Wischen, kein Ring');
ok(/@media\(prefers-reduced-motion:reduce\)\{[\s\S]*\.atmo \.a2,\.atmo \.a3\{display:none\}/.test(C),'ruhige Bewegung: wie Sparsam');
const kf=[...C.matchAll(/@keyframes (\w+)\{([\s\S]*?\})\}/g)];
ok(kf.length>=8&&kf.every(k=>[...k[2].matchAll(/([a-z-]+):/g)].every(p=>['transform','opacity','stroke-dashoffset'].includes(p[1]))),'Animationen nur über transform, opacity (und den Strich des Wegs)');
ok(!/url\(/.test(C),'keine Bilder: alles aus Verläufen');
ok(!/\.hcrest\b/.test(C)&&/class="hwap"/.test(meta),'Startmenü-Wappen hat eine eigene Klasse (das Wappen der Heldenseite .hcrest bleibt unberührt)');
ok(/\.maphead\{position:sticky/.test(C)&&/\.path\{overflow:clip\}/.test(C)&&/\.atmo\{position:sticky/.test(C),'Kopf und Atmosphäre haften am Bildschirm');

if(!PORT){console.log(`UI-Paket A (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const prep=cl=>pg.evaluate(cl=>{for(let i=0;i<4;i++)try{closeModal()}catch(e){}const S=__ae.save;S.cleared=cl;S.opt.q=0;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});
    S.seen=S.seen||{};for(let r=0;r<REGIONS.length;r++){S.seen['r'+r+'.in']=1;S.seen['r'+r+'.boss']=1}},cl);
  const rect='(e=>{if(!e)return null;const r=e.getBoundingClientRect();return{l:r.left,r:r.right,t:r.top,b:r.bottom,w:r.width,h:r.height}})';
  const over=(a,c)=>a&&c&&a.l<c.r-1&&c.l<a.r-1&&a.t<c.b-1&&c.t<a.b-1;
  try{
  /* Startmenü */
  await prep(87);await pg.evaluate(()=>show('vHome'));await pg.waitForTimeout(700);
  const hm=await pg.evaluate(rect=>{const R=eval(rect),q=s=>[...document.querySelectorAll(s)].map(R);
    const nav=document.querySelector('.nav').getBoundingClientRect();
    return{prof:R(document.getElementById('hProf')),next:R(document.getElementById('hNext')),ban:R(document.getElementById('hBan')),hb:q('#vHome .hbtn'),qb:q('#vHome .qb'),crest:R(document.querySelector('.hwap')),navT:nav.top,
      layer:(document.querySelector('.hlayer')||{}).textContent,want:UIA.layer(REGIONS[Math.floor(__ae.save.cleared/PER)][1]).n,sw:document.documentElement.scrollWidth,
      clip:[...document.querySelectorAll('#hProf b,#hProf span,#hProf em,#vHome .hbtn b,#vHome .qb')].filter(e=>{const c=getComputedStyle(e);return e.scrollWidth>e.clientWidth+1&&c.overflowX!=='visible'&&c.textOverflow!=='ellipsis'}).map(e=>e.textContent)}},rect);
  const all=[hm.prof,hm.ban,hm.next,...hm.hb,...hm.qb];
  ok(all.every(x=>x&&x.t>=0&&x.b<=hm.navT+1&&x.l>=0&&x.r<=360),'Startmenü: Profil, Hinweis, Weiter, 4 Hauptknöpfe und 4 Schnellknöpfe ganz über der Navigation');
  let ov=0;for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)if(over(all[i],all[j]))ov++;
  ok(ov===0,'Startmenü: nichts überlappt ('+ov+')');
  ok(hm.next.h>=44&&hm.hb.every(x=>x.h>=44)&&hm.qb.every(x=>x.h>=44),'Startmenü: Tippflächen mindestens 44 px');
  ok(hm.crest&&hm.crest.w>=30&&hm.layer===hm.want,'Wappen und Ebene der aktuellen Region im Profil ('+hm.layer+')');
  ok(hm.sw<=360,'kein waagrechtes Überlaufen');
  ok(await pg.evaluate(()=>[...document.querySelectorAll('#vHome .hbtn,#vHome .qb')].every(e=>getComputedStyle(e).overflow==='visible')),'Abzeichen (!, Zahl) an Haupt- und Schnellknöpfen werden nicht abgeschnitten');
  ok(hm.clip.length===0,'nichts abgeschnitten '+JSON.stringify(hm.clip));
  const rays=await pg.evaluate(async()=>{let k=0;const f=window.homeRays;window.homeRays=function(a,b,c,d,e){k++;return f(a,b,c,d,e)};await new Promise(r=>setTimeout(r,500));const hi=k;__ae.save.opt.q=2;k=0;await new Promise(r=>setTimeout(r,500));const lo=k;__ae.save.opt.q=0;window.homeRays=f;return[hi,lo]});
  ok(rays[0]>3&&rays[1]===0,'Lichtstrahlen auf Hoch gezeichnet, auf Sparsam nicht ('+rays+')');

  /* Karte: alle 11 Ebenen */
  const seenEl={};
  const regs=await pg.evaluate(()=>REGIONS.map((r,i)=>[i,r[1]]));
  for(const [ri,el] of regs){if(seenEl[el])continue;seenEl[el]=1;
    const m=await pg.evaluate(([ri,el])=>{mapReg=ri;show('vMap');viewForce('renderMap');renderMap();const p=document.getElementById('path'),a=p.querySelector('.atmo');
      return{fx:p.dataset.fx,want:UIA.layer(el).fx,atmo:!!(a&&a.classList.contains('a-'+UIA.layer(el).fx)),layer:document.getElementById('rLayer').textContent,n:UIA.layer(el).n,nodes:p.querySelectorAll('.node').length,a2:a&&getComputedStyle(a.querySelector('.a2')).animationName}},[ri,el]);
    ok(m.fx===m.want&&m.atmo&&m.layer.startsWith(m.n)&&m.nodes===20&&m.a2&&m.a2!=='none','Karte '+el+': '+m.n+', Atmosphäre '+m.fx+', 20 Knoten, bewegt')}
  ok(Object.keys(seenEl).length===11,'alle 11 Elementar-Ebenen geprüft');
  /* Region mit Fortschritt */
  await prep(87);
  const mp=await pg.evaluate(async rect=>{const R=eval(rect);mapReg=4;show('vMap');viewForce('renderMap');renderMap();await new Promise(r=>setTimeout(r,400));const p=document.getElementById('path'),v=document.getElementById('vMap');
    const head=R(document.getElementById('mapHead')),vm=R(v),cur=p.querySelector('.node.cur');
    return{done:p.querySelectorAll('.node.done').length,cur:p.querySelectorAll('.node.cur').length,lock:p.querySelectorAll('.node.lock').length,chk:p.querySelectorAll('.node.done .nk').length,lk:p.querySelectorAll('.node.lock .nk.lk').length,
      tr:[...p.querySelectorAll('.trail polyline')].map(x=>x.getAttribute('class')).join(),st:v.scrollTop,head,vm,curR:R(cur),curL:cur&&cur.dataset.l,
      btn:['rPrev','rNext','chron'].map(i=>R(document.getElementById(i)).h),prog:document.querySelector('#rProg i').style.width,danger:document.getElementById('rDanger').textContent,
      mlead:!!p.querySelector('.mlead'),label:cur&&cur.getAttribute('aria-label')}},rect);
  ok(mp.done===7&&mp.cur===1&&mp.lock===12&&mp.chk===7&&mp.lk===12,'Region 5: 7 geschafft mit Haken, 1 nächster, 12 gesperrt mit Schloss');
  ok(mp.tr==='tr0,tr1,tr2,tr3,tr4','Weg mit goldenem Fortschritt und fließendem letzten Stück');
  ok(mp.st>0&&mp.head.t>=mp.vm.t-1&&mp.head.b<=mp.vm.t+170,'Kopf haftet oben, während der nächste Knoten in der Mitte steht (Höhe '+Math.round(mp.head.h)+' px)');
  ok(mp.curR&&mp.curR.t>=mp.head.b-2&&mp.curR.b<=mp.vm.b,'nächster Knoten sichtbar unter dem Kopf');
  ok(mp.btn.every(h=>h>=44),'Kopf-Knöpfe mindestens 44 px');
  ok(mp.prog==='35%'&&/^Gegnerstärke ×\d+,\d – ×\d+,\d$/.test(mp.danger)&&mp.mlead,'Fortschritt 35 %, Gegnerstärke, Anführer am Weg');
  ok(/Stufe 88 · Gegnerstärke ×\d+,\d · als Nächstes/.test(mp.label),'Vorlesetext des Knotens: '+mp.label);
  await pg.evaluate(()=>document.querySelector('#path .node.cur').click());await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>!document.getElementById('modal').hidden&&/Stufe 88/.test(document.getElementById('sheet').textContent)),'Tippen auf den nächsten Knoten öffnet Stufe 88');
  await pg.evaluate(()=>closeModal());
  ok(await pg.evaluate(()=>{const b=document.querySelector('#path .node.lock');b.click();return document.getElementById('modal').hidden}),'gesperrter Knoten öffnet nichts');
  const dirty=await pg.evaluate(()=>{const a=document.getElementById('rName').textContent;document.getElementById('rNext').click();const b=document.getElementById('rName').textContent;document.getElementById('rPrev').click();return[a,b,document.getElementById('rName').textContent,document.getElementById('rLayer').textContent]});
  ok(dirty[0]!==dirty[1]&&dirty[0]===dirty[2]&&/Region 5\//.test(dirty[3]),'Regionswechsel vor und zurück ('+dirty.join(' | ')+')');

  /* Sparsam */
  const lo=await pg.evaluate(async()=>{__ae.save.opt.q=2;show('vHome');show('vMap');await new Promise(r=>setTimeout(r,200));const g=(s,p)=>{const e=document.querySelector(s);return e?getComputedStyle(e,p||null):null};
    const r={qlo:app.classList.contains('qlo'),a2:g('.atmo .a2').display,a3:g('.atmo .a3').display,a1:g('.atmo .a1').animationName,mp:g('.mp')?g('.mp').display:'none',ring:g('.node.cur','::before').display,tr4:g('.trail .tr4')?g('.trail .tr4').animationName:'none',
      node:g('.node.cur').borderRadius,head:g('#mapHead').position};
    show('vHome');await new Promise(r=>setTimeout(r,100));r.sheen=g('.hnext','::after').display;r.bar=g('.hmbar i','::after').display;r.hnA=g('.hnext').animationName;
    __ae.save.opt.q=0;show('vMap');r.qhi=app.classList.contains('qlo');show('vHome');r.sheenHi=g('.hnext','::after').animationName;return r});
  ok(lo.qlo&&lo.a2==='none'&&lo.a3==='none'&&lo.a1==='none'&&lo.mp==='none'&&lo.ring==='none'&&lo.tr4==='none','Sparsam: keine Teilchen, Blitze, Ringe und kein fließender Weg '+JSON.stringify(lo));
  ok(lo.sheen==='none'&&lo.bar==='none'&&lo.hnA==='none','Sparsam: kein Glanz-Wischen und kein Pulsieren im Startmenü');
  ok(lo.head==='sticky'&&lo.node==='50%','Sparsam: Rahmen, Kopf und Knoten bleiben');
  ok(!lo.qhi&&lo.sheenHi!=='none','Hoch: Klasse wieder entfernt, Glanz läuft');
  const bq=await pg.evaluate(async()=>{const S=__ae.save,raf=window.requestAnimationFrame;let now=1000;S.opt.q=0;S.opt.qMan=0;show('vHome');const before=app.classList.contains('qlo');
    window.requestAnimationFrame=f=>setTimeout(()=>f(now+=60),0);let r=null;try{r=await runBench(false)}finally{window.requestAnimationFrame=raf}
    const after=app.classList.contains('qlo');closeModal();S.opt.q=0;syncQ();return {before,after,q:r&&r.q,opt:S.opt.q}});
  ok(!bq.before&&bq.q===2&&bq.after,'Gerätetest wählt Sparsam: Klasse sofort gesetzt, ohne Ansichtswechsel '+JSON.stringify(bq));

  /* Lexikon */
  await prep(87);await pg.evaluate(()=>{const S=__ae.save;for(const k of Object.keys(FOES).slice(0,25))S.fdex[k]=2;for(let i=0;i<12;i++)S.dex[i]=1;show('vHome');openDex()});await pg.waitForTimeout(500);
  const dx=await pg.evaluate(rect=>{const R=eval(rect),t=[...document.querySelectorAll('#sheet .cdxt [role=tab]')],c=cdxCounts();return{tabs:t.map(x=>x.textContent),sel:t.map(x=>x.getAttribute('aria-selected')).join(),h:t.map(x=>R(x).h),
    c,tiles:document.querySelectorAll('#sheet .dgrid .tile').length,sheet:R(document.getElementById('sheet')),acts:R(document.querySelector('#sheet .acts'))}},rect);
  ok(dx.tabs.length===3&&/^Helden/.test(dx.tabs[0])&&/^Gegner/.test(dx.tabs[1])&&/^Elementrad/.test(dx.tabs[2])&&dx.sel==='true,false,false','Lexikon: drei Reiter, „Helden“ gewählt');
  ok(dx.tabs[0].includes(dx.c.h[0]+'/'+dx.c.h[1])&&dx.tabs[1].includes(dx.c.f[0]+'/'+dx.c.f[1]),'Reiter zeigen Entdeckt/Alle');
  ok(dx.h.every(h=>h>=44),'Reiter mindestens 44 px hoch');
  ok(dx.tiles>0&&dx.sheet.b<=640&&dx.acts.b<=640,'Heldenliste gefüllt, Fenster und Knöpfe passen auf 360×640');
  await pg.evaluate(()=>document.querySelector('#sheet .dgrid .tile:not(.unk)').click());await pg.waitForTimeout(400);
  const det=await pg.evaluate(rect=>{const R=eval(rect),rows=[...document.querySelectorAll('#sheet .cdr')];return{n:rows.length,ok:rows.every(r=>{const b=R(r.querySelector(':scope>b')),p=R(r.querySelector('p'));return b.b<=p.t+1}),
    back:!!document.querySelector('#sheet [data-a="back"]'),sw:document.getElementById('sheet').scrollWidth<=document.getElementById('sheet').clientWidth+1}},rect);
  ok(det.n===4&&det.ok&&det.back&&det.sw,'Heldenakte: vier Abschnitte, Titel über dem Text (keine Überdeckung), Zurück zum Lexikon');
  await pg.click('#sheet [data-a="back"]');await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>document.querySelector('#sheet .cdxt [aria-selected="true"]').textContent.startsWith('Helden')),'Zurück führt in den Reiter „Helden“');
  /* Gegner, Bilder erst beim Sichtbarwerden */
  await pg.evaluate(()=>{FCACHE.clear()});await pg.click('#sheet .cdxt [data-a="tf"]');await pg.waitForTimeout(150);
  const fd=await pg.evaluate(()=>({rows:document.querySelectorAll('#sheet .irow').length,imgs:document.querySelectorAll('#sheet .irow img').length,foes:Object.keys(FOES).length,wait:document.querySelectorAll('#sheet img[data-fo]').length,fc:FCACHE.size,
    btn:document.querySelectorAll('#sheet button.irow').length,known:Object.keys(FOES).filter(k=>__ae.save.fdex[k]>0).length,sel:document.querySelector('#sheet .cdxt [aria-selected="true"]').textContent,foc:(document.activeElement||{}).getAttribute&&document.activeElement.getAttribute('aria-selected')}));
  ok(fd.foc==='true','Reiterwechsel: Fokus bleibt auf dem gewählten Reiter');
  ok(fd.rows===fd.foes&&fd.imgs===fd.foes&&/^Gegner/.test(fd.sel),'Gegner-Reiter: '+fd.rows+' Einträge, je ein Bild');
  ok(fd.btn===fd.known,'nur besiegte Gegner sind antippbar ('+fd.btn+')');
  ok(fd.wait>0&&fd.fc<fd.foes/2,'Gegnerbilder nicht alle beim Öffnen gezeichnet (wartend '+fd.wait+', gezeichnet '+fd.fc+')');
  await pg.evaluate(()=>{const l=document.querySelector('#sheet .ilist');l.scrollTop=l.scrollHeight});await pg.waitForTimeout(1200);
  ok(await pg.evaluate(()=>{const l=document.querySelector('#sheet .ilist'),r=l.getBoundingClientRect();return[...l.querySelectorAll('img')].filter(i=>{const q=i.getBoundingClientRect();return q.bottom>r.top&&q.top<r.bottom}).every(i=>!i.dataset.fo)}),'sichtbare Gegnerbilder werden nach dem Scrollen gezeichnet');
  await pg.evaluate(()=>{const l=document.querySelector('#sheet .ilist');l.scrollTop=0});await pg.waitForTimeout(200);
  await pg.click('#sheet button.irow');await pg.waitForTimeout(300);
  const fo=await pg.evaluate(rect=>{const R=eval(rect),rows=[...document.querySelectorAll('#sheet .cdr')];return{n:rows.length,img:!!document.querySelector('#sheet .cfoe img'),ok:rows.every(r=>R(r.querySelector(':scope>b')).b<=R(r.querySelector('p')).t+1),txt:document.getElementById('sheet').textContent}},rect);
  ok(fo.n>=1&&fo.img&&fo.ok&&/Gegnerakte/.test(fo.txt)&&/besiegt/.test(fo.txt)&&!/undefined/.test(fo.txt),'Gegnerakte mit Bild, Überlieferung und Zahl der Siege');
  await pg.click('#sheet [data-a="back"]');await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>document.querySelector('#sheet .cdxt [aria-selected="true"]').textContent.startsWith('Gegner')),'Zurück führt in den Reiter „Gegner“');
  /* Elementrad */
  await pg.click('#sheet .cdxt [data-a="tw"]');await pg.waitForTimeout(250);
  const wh=await pg.evaluate(()=>{const svgs=[...document.querySelectorAll('#sheet svg.wheel')];let hit=0,out=0;
    for(const s of svgs){const cs=[...s.querySelectorAll('circle[r="17"]')].map(c=>c.getBoundingClientRect()),ts=[...s.querySelectorAll('text')].map(t=>t.getBoundingClientRect()),sb=s.getBoundingClientRect();
      for(const t of ts){if(t.left<sb.left-1||t.right>sb.right+1||t.top<sb.top-1||t.bottom>sb.bottom+1)out++;for(const c of cs)if(t.left<c.right-1&&c.left<t.right-1&&t.top<c.bottom-1&&c.top<t.bottom-1)hit++}}
    return{n:svgs.length,txt:svgs.reduce((a,s)=>a+s.querySelectorAll('text').length,0),hit,out,sel:document.querySelector('#sheet .cdxt [aria-selected="true"]').textContent}});
  ok(wh.n===3&&wh.txt===11&&/^Elementrad/.test(wh.sel),'Elementrad-Reiter: drei Kreise, 11 Elemente');
  ok(wh.hit===0&&wh.out===0,'Elementrad: Beschriftung liegt nicht auf den Kreisen und bleibt im Bild ('+wh.hit+'/'+wh.out+')');
  ok(await pg.evaluate(()=>{closeModal();openWheel();return!!document.querySelector('#sheet .cdxt [aria-selected="true"]')&&document.querySelectorAll('#sheet svg.wheel').length===3}),'openWheel (Sammlung) öffnet den Reiter direkt');
  const cr=await pg.evaluate(()=>{closeModal();const h=HEROES.find(x=>__ae.save.owned[x.id]);openDetail(h);const e=document.querySelector('#dHud .hcrest');const c=e&&getComputedStyle(e);const r=c?{cp:c.clipPath,disp:c.display}:null;if(typeof closeDetail==='function')closeDetail();else $('detail').hidden=true;show('vHome');const w=getComputedStyle(document.querySelector('#hProf .hwap'));return{r,wa:w.animationName}});
  ok(cr.r&&cr.r.cp==='none'&&cr.r.disp!=='grid'&&cr.wa==='none','Wappen der Heldenseite unverändert, Startmenü-Wappen ohne Animation '+JSON.stringify(cr));
  /* Untermenüs */
  const sub=await pg.evaluate(rect=>{const R=eval(rect);closeModal();openSub('heroes');const t=[...document.querySelectorAll('#sheet .stile')].map(R);const s=R(document.getElementById('sheet'));closeModal();return{t,s}},rect);
  ok(sub.t.length>=8&&sub.t.every(x=>x.h>=44&&x.b<=sub.s.b+1),'Untermenü „Helden“: alle Kacheln mindestens 44 px und im Fenster');
  /* Schmale Bildschirme (320 und 360): lange Texte bleiben lesbar statt abgeschnitten */
  for(const [W,H] of [[320,568],[360,640]]){await pg.setViewportSize({width:W,height:H});await prep(87);
    const nr=await pg.evaluate(async()=>{const S=__ae.save,oldT=S.title,out={name:[],word:[],sh:[]};show('vMap');
      for(let i=0;i<REGIONS.length;i++){mapReg=i;renderMap();const n=document.getElementById('rName'),sh=document.getElementById('shards');
        if(n.scrollWidth>n.clientWidth+1)out.name.push(i);const lh=parseFloat(getComputedStyle(n).lineHeight)||20;if(!/\s/.test(n.textContent)&&n.getBoundingClientRect().height>lh*1.5)out.word.push(n.textContent);
        if(sh.scrollWidth>sh.clientWidth+1||getComputedStyle(sh).textOverflow==='ellipsis')out.sh.push(i)}
      S.title='Unbezwingbarer Schlachtenmeister';show('vHome');await new Promise(r=>setTimeout(r,60));const t=document.querySelector('#hProf .hmp1 b');out.tt=[t.scrollWidth<=t.clientWidth+1,getComputedStyle(t).textOverflow,t.textContent];S.title=oldT;
      openDex();await new Promise(r=>setTimeout(r,60));out.tab=[...document.querySelectorAll('#sheet .cdxt button')].map(bt=>{const rg=document.createRange();rg.selectNodeContents(bt.querySelector('b'));const a=rg.getBoundingClientRect(),c=bt.getBoundingClientRect();return a.left>=c.left+2&&a.right<=c.right-2&&rg.getClientRects().length===1});
      const st=document.querySelector('#sheet .acts.stick'),sb=getComputedStyle(st).backgroundImage;out.dots=(sb.match(/radial-gradient/g)||[]).length;closeModal();mapReg=Math.floor(S.cleared/PER);return out});
    ok(!nr.name.length&&!nr.word.length,W+' px: Regionsnamen nie abgeschnitten, ein Wort nie getrennt '+JSON.stringify([nr.name,nr.word]));
    ok(!nr.sh.length,W+' px: Splitter- und Wächterzeile ganz lesbar '+JSON.stringify(nr.sh));
    ok(nr.tt[0]&&nr.tt[1]!=='ellipsis',W+' px: langer Titel im Profil bricht um statt abgeschnitten '+JSON.stringify(nr.tt));
    ok(nr.tab.length===3&&nr.tab.every(Boolean),W+' px: Reiter-Beschriftung einzeilig im Reiter '+JSON.stringify(nr.tab));
    ok(nr.dots===2,W+' px: Aktionsleiste trägt die unteren Eckpunkte ('+nr.dots+')')}
  await pg.setViewportSize({width:360,height:640});
  ok(errs.length===0,'keine Seitenfehler '+JSON.stringify(errs.slice(0,3)));
  }catch(e){ok(false,'Browser-Teil: '+e.message)}
  await b.close();console.log(`UI-Paket A: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
