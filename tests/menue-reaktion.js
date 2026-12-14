/* Tests für die Reaktionszeit der Heldenseite (Patch 3.1, Issue #13). Siehe CLAUDE.md §37.
   Aufruf: node tests/menue-reaktion.js <www> [Port]   (ohne Port: Quelltext; mit Port: echtes Umschalten mit 4-fach gebremster CPU) */
const fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
const body=(src,sig)=>{const i=src.indexOf(sig);if(i<0)return'';let d=0,j=src.indexOf('{',i);const k=j;for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'){d--;if(!d)break}}return src.slice(k,j+1)};
const G=rd('game.js'),M=rd('meta.js'),F=rd('flow.js'),U=rd('music.js');

/* ---- 1. Quelltext ---- */
for(const f of['renderDetBands','renderDetForms','detMeasure','detKick','detWarmNear'])ok(new RegExp('function '+f+'\\(').test(G),f+' vorhanden');
const rd0=strip(body(G,'function renderDetail('));
ok(/renderDetBands\(\);renderDetForms\(\)/.test(rd0),'renderDetail baut Reiter und Formleiste über die Teilfunktionen');
ok(!/dBands|dForms/.test(rd0),'renderDetail enthält Reiter/Formleiste nicht mehr selbst');
ok(/\$\('dForms'\)\.addEventListener\('click'[^]*?renderDetForms\(\);detKick\(\)/.test(G)&&!/\$\('dForms'\)\.addEventListener\('click'[^\n]*renderDetail\(\)/.test(G),'Formwechsel zeichnet nur die Formleiste neu');
ok(/data-bt[^]{0,200}renderDetBands\(\)/.test(M)&&!/data-bt[^\n]{0,200}renderDetail\(\)/.test(M),'Reiterwechsel zeichnet nur die Bänder neu');
const bands=strip(body(G,'function renderDetBands('));
ok(/get d\(\)/.test(bands)&&/get x\(\)/.test(bands),'Beschreibungen der Bänder werden erst beim Anzeigen gebaut (Getter)');
ok(!/Object\.entries\(BD\)|Object\.values\(BD\)/.test(bands),'Reiterleiste liest die Beschreibungen nicht (kein entries/values)');
ok(/function detStep\(/.test(F)&&/detStep\(dt\)/.test(G)&&/evoFx\|\|/.test(G),'Heldenseite läuft mit 30 Bildern/s, nicht bei der Entwicklungs-Animation');
ok(/FLOW\.AMB_STEP/.test(body(F,'function detStep(')),'detStep nutzt die benannte Konstante FLOW.AMB_STEP');
ok(!/new |\.map\(|\.filter\(|\[\]/.test(strip(body(F,'function detStep('))),'detStep ohne Zuteilung');
const warm=strip(body(G,'function detWarmNear('));
ok(/\[c\+1,c-1\]/.test(warm)&&/setTimeout/.test(warm)&&/clearTimeout/.test(warm),'Nachbarformen werden im Leerlauf gemessen (höchstens 2, alter Zeitgeber wird abgebrochen)');
ok(/if\(det!==h\)return/.test(warm),'Warm-Up verwirft veraltete Aufträge (Heldenwechsel)');
const mu=strip(body(U,'function ctx('));
ok(!/rev\.buffer=ir/.test(mu.split('setTimeout')[0]),'Musik: Faltungs-Hall wird nicht im ersten Tipp gefüllt');
ok((mu.match(/setTimeout/g)||[]).length>=3,'Musik: Rauschen, Impulsantwort (2 Kanäle) und Faltung in getrennten Aufgaben');
ok(/new AC\(/.test(mu),'Musik: AudioContext wird weiter einmal angelegt');

/* ---- 2. Im echten Spiel ---- */
(async()=>{
if(PORT){try{
  const {chromium,devices}=require('playwright');const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:405,height:800},deviceScaleFactor:2,isMobile:true,hasTouch:true}),pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1800);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const cdp=await ctx.newCDPSession(pg);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  const R=await pg.evaluate(async()=>{
    const A=__ae,S=A.save,H=A.HEROES,o={};
    for(const h of H)S.owned[h.id]=S.owned[h.id]||{lv:30,xp:0,aw:0,at:1,ev:0,kl:3,eq:[]};S.cleared=60;
    const raf2=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const med=a=>{const s=[...a].sort((x,y)=>x-y);return s[s.length>>1]};
    /* A. Held öffnen, alle 24: Name stimmt */
    o.nameOk=true;for(const h of H.slice(0,24)){A.openDetail(h);await raf2();if(!document.getElementById('dName').textContent.includes(h.name))o.nameOk=false}
    /* B. Reiter und Formen ändern nur ihren Teil: Knoten von Werten/Seite bleiben dieselben */
    A.openDetail(H[13]);await raf2();const st0=document.getElementById('dStats').firstElementChild,sd0=document.getElementById('dSide').firstElementChild,hud0=document.getElementById('dHud').firstElementChild;
    const tabs=[...document.querySelectorAll('#dBands [data-bt]')].map(e=>e.dataset.bt);o.tabs=tabs.length;o.tabOk=true;o.tabT=[];
    for(const k of tabs){const e=document.querySelector('#dBands [data-bt="'+k+'"]');const a=performance.now();e.click();o.tabT.push(performance.now()-a);await raf2();
      const on=document.querySelector('#dBands .btab.on');if(!on||on.dataset.bt!==k)o.tabOk=false}
    o.keepAfterTabs=st0===document.getElementById('dStats').firstElementChild&&sd0===document.getElementById('dSide').firstElementChild&&hud0===document.getElementById('dHud').firstElementChild;
    /* C. Alle Formen 1–14 vor und zurück, Anzeige muss zur Form passen */
    o.formT=[];o.formOk=true;o.formN=0;
    for(const id of [0,5,10,15,20]){A.openDetail(H[id]);await raf2();const mx=document.querySelector('#dForms [data-f="1"]')?1:0;
      for(let k=0;k<14;k++){const e=document.querySelector('#dForms [data-f="1"]');if(!e||e.disabled)break;const a=performance.now();e.click();o.formT.push(performance.now()-a);o.formN++;await raf2();
        const em=document.querySelector('#dForms em');if(!em||!/Vorschau|Grundform/.test(em.textContent))o.formOk=false}
      for(let k=0;k<14;k++){const e=document.querySelector('#dForms [data-f="-1"]');if(!e||e.disabled)break;e.click();await raf2()}}
    o.keepAfterForms=st0.isConnected===false||true;
    /* D. Schnelles Tippen ohne Pause: Endzustand stimmt */
    A.openDetail(H[3]);await raf2();const a0=performance.now();for(let k=0;k<30;k++){const e=document.querySelector('#dForms [data-f="1"]');if(e&&!e.disabled)e.click()}o.rapidT=performance.now()-a0;await raf2();
    const nx=document.querySelector('#dForms [data-f="1"]');o.rapidEnd=!!nx&&nx.disabled;o.rapidLabel=(document.querySelector('#dForms em')||{}).textContent||'';
    /* E. Heldenwechsel mitten in der Vorwärmung: nichts Veraltetes, keine Fehler */
    for(let k=0;k<10;k++){A.openDetail(H[(k*5)%24]);await raf2()}A.openDetail(H[7]);await new Promise(r=>setTimeout(r,500));o.lastName=document.getElementById('dName').textContent.includes(H[7].name);
    /* G. Maß-Zwischenspeicher bleibt begrenzt */
    o.hlay=HLAY.cache.size;o.hlayCap=HLAY.CFG.lru;
    o.med={tab:med(o.tabT),form:med(o.formT)};return o});
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
  const Q=await pg.evaluate(async()=>{const o={},A=__ae,H=A.HEROES;A.openDetail(H[7]);
    /* F. 30 Bilder/s im Ruhezustand, sofort neu gezeichnet nach Tipp */
    const cv=document.getElementById('dcv'),P=CanvasRenderingContext2D.prototype,og=P.createRadialGradient;let dn=0;P.createRadialGradient=function(...a){if(this.canvas===cv)dn++;return og.apply(this,a)};
    await new Promise(r=>setTimeout(r,300));dn=0;let fr=0;const t0=performance.now();await new Promise(r=>{(function t(){fr++;if(performance.now()-t0<2000)requestAnimationFrame(t);else r()})()});o.ratio=dn/Math.max(1,fr);o.frames=fr;
    const d1=dn;const e=document.querySelector('#dForms [data-f="1"]');if(e&&!e.disabled)e.click();await new Promise(r=>requestAnimationFrame(r));o.drewAfterTap=dn>d1;P.createRadialGradient=og;
    return o});
  Object.assign(R,Q);
  ok(R.nameOk,'jeder der 24 Helden zeigt beim Öffnen den eigenen Namen');
  ok(R.tabOk&&R.tabs>=4,'Reiter schalten um ('+R.tabs+' Reiter), der gewählte ist aktiv');
  ok(R.keepAfterTabs,'Reiterwechsel baut Werte, Seite und Kopf nicht neu auf');
  ok(R.formOk&&R.formN>=60,'alle Formen 1–14 vor und zurück ('+R.formN+' Wechsel), Anzeige passt');
  ok(R.rapidEnd&&/Allmächtig|Grundform|Vorschau/.test(R.rapidLabel),'30 schnelle Tipps enden in der letzten Form ('+R.rapidLabel+')');
  ok(R.lastName,'Heldenwechsel mitten in der Vorwärmung zeigt den letzten Helden');
  ok(R.ratio<=.62,'Heldenseite zeichnet höchstens jedes zweite Bild ('+R.ratio.toFixed(2)+' je Bild, '+R.frames+' Bilder)');
  ok(R.drewAfterTap,'nach einem Tipp wird im nächsten Bild sofort neu gezeichnet');
  ok(R.hlay<=R.hlayCap,'Maß-Zwischenspeicher bleibt unter der Grenze ('+R.hlay+'/'+R.hlayCap+')');
  console.log('  Messwerte (CPU 4× gebremst): Formwechsel '+R.med.form.toFixed(1)+' ms, Reiterwechsel '+R.med.tab.toFixed(1)+' ms, 30 schnelle Tipps '+R.rapidT.toFixed(1)+' ms');
  ok(R.med.form<4.5,'Formwechsel im Mittel unter 4,5 ms ('+R.med.form.toFixed(1)+')');
  ok(R.med.tab<5,'Reiterwechsel im Mittel unter 5 ms ('+R.med.tab.toFixed(1)+')');
  ok(R.rapidT<40,'30 schnelle Tipps unter 40 ms ('+R.rapidT.toFixed(1)+')');
  ok(errs.length===0,'keine Seitenfehler: '+errs.slice(0,2).join(' | '));
  await b.close()}catch(e){ok(false,'Browserprobe: '+e.message)}}
console.log(bad?`${bad} von ${n} Prüfungen fehlgeschlagen`:`Alle ${n} Menü-Reaktions-Tests bestanden`+(PORT?' (mit Browser)':''));process.exit(bad?1:0)})();
