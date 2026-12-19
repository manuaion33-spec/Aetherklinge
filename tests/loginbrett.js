/* Tests für das 30-Tage-Login-Brett (ab Patch 4.60, CLAUDE.md §111).
   Ohne Port: Regeln in loginboard.js (Tabelle, Meilensteine, Tageswechsel, verpasste Tage, Doppel-Abholung, Uhr-Rücksprung, Tag-30-Neustart,
   Reparatur alter Spielstände), Belohnungs-Arten nur aus vorhandenen IDs, Quelltext der Anbindung, Leitplanken.
   Mit Port (Playwright): echtes Abholen mit Speichern, Neuladen, Mehrfach-Tipp, alter 7-Tage-Spielstand, Tag 30 → Tag 1, Uhr-Rücksprung,
   Helden-Belohnung ohne Turm-Helden, Passform auf 360×640, 320×568, 280×520, Sparsam ohne Animation.
   Aufruf: node tests/loginbrett.js <www-Ordner> [Port] */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
const {LGB}=loadGame(dir,['loginboard.js'],['LGB']);
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
/* Kalendertage im Format von today() ('JJJJ-M-T', ohne führende Nullen) */
const D=(y,m,d)=>{const t=new Date(Date.UTC(y,m-1,d));return t.getUTCFullYear()+'-'+(t.getUTCMonth()+1)+'-'+t.getUTCDate()};
const plus=(s,k)=>{const [y,m,d]=s.split('-').map(Number);return D(y,m,d+k)};
const apply=(L,t)=>{const c=LGB.claim(L,t);if(c){L.day=c.day;L.last=c.last}return c};

console.log('1) Tabelle und Meilensteine');
ok(LGB.check().length===0,'Selbstprüfung der Tabelle leer '+JSON.stringify(LGB.check()));
ok(LGB.R.length===30&&Object.isFrozen(LGB.R)&&LGB.R.every(Object.isFrozen),'30 Tage, eingefroren');
ok(JSON.stringify(LGB.CFG.ms)==='[7,14,21,30]'&&LGB.CFG.ms.every(m=>LGB.MSN[m]),'Meilensteine Tag 7, 14, 21, 30 mit Namen');
ok(LGB.R.every(r=>Object.keys(r).every(k=>LGB.KEYS.includes(k))),'nur bekannte Belohnungs-Arten');
{const G=rd('game.js'),M=rd('meta.js');
 ok(/function grant\(Rw\)\{save\.gems\+=Rw\.gems/.test(G)&&/save\.star\+=Rw\.star/.test(G)&&/save\.books\+=Rw\.book/.test(G)&&/Rw\.bag\)for\(const k in Rw\.bag\)save\.bag\[k\]/.test(G)&&/save\.akern=/.test(G),'grant kennt Juwelen, Gold, Sternenstaub, Bücher, Essenzen, Beutel, Aufstiegskerne (vorhandene Felder)');
 const BIT=M.slice(M.indexOf('const BIT='),M.indexOf('const TAL='));ok(LGB.BAGK.every(k=>new RegExp('\\b'+k+':\\{n:').test(BIT)),'Beutel-Gegenstände (kris, tHP, tATK, tDEF) gibt es schon in BIT');
 ok(/function makeItem\(L,r,uid\)/.test(rd('data.js')),'Ausrüstung über vorhandenes makeItem')}
ok(LGB.R[6].hero===4&&LGB.R[13].item===5&&LGB.R[20].hero===5&&LGB.R[29].hero===6&&LGB.R[29].gems===100,'Meilenstein-Belohnungen: 4★-Held, Ausrüstung 5★, 5★-Held, 6★-Held + 100 Juwelen');
ok(LGB.R.every((r,i)=>!(r.hero||r.item)||LGB.isMs(i+1)),'Helden und Ausrüstung nur an Meilensteinen');

console.log('2) Tageswechsel, verpasste Tage, Doppel-Abholung');
{const L={day:0,last:''},t0=D(2026,1,1);
 ok(LGB.state(L,t0).can&&LGB.state(L,t0).next===1,'neuer Spielstand: Tag 1 abholbar');
 const c1=apply(L,t0);ok(c1&&c1.day===1&&L.day===1&&L.last===t0,'Tag 1 abgeholt');
 ok(LGB.claim(L,t0)===null&&!LGB.state(L,t0).can,'gleicher Kalendertag: kein zweites Mal');
 for(let i=0;i<50;i++)apply(L,t0);ok(L.day===1,'50 weitere Versuche am selben Tag: weiter Tag 1');
 const c2=apply(L,plus(t0,1));ok(c2&&c2.day===2,'nächster Tag: Tag 2');
 const c3=apply(L,plus(t0,9));ok(c3&&c3.day===3&&L.day===3,'8 Tage verpasst: kein Rücksetzen, es folgt Tag 3');
 ok(LGB.claim(L,plus(t0,9))===null,'derselbe Tag nach der Pause: kein zweites Mal');
 ok(apply(L,plus(t0,10)).day===4,'danach Tag 4')}
{const L={day:5,last:'2026-1-31'};ok(apply(L,'2026-2-1').day===6,'Monatswechsel ohne Null-Auffüllung ("2026-1-31" → "2026-2-1")');
 const L2={day:5,last:'2026-12-31'};ok(apply(L2,'2027-1-1').day===6,'Jahreswechsel');const L3={day:5,last:'2028-2-28'};ok(apply(L3,'2028-2-29').day===6&&apply(L3,'2028-3-1').day===7,'Schaltjahr');
 ok(LGB.dayNum('2026-1-9')<LGB.dayNum('2026-1-10'),'Tageszahl statt Textvergleich ("2026-1-9" ist früher als "2026-1-10")')}

console.log('3) Uhr-Rücksprung');
{const L={day:10,last:'2026-6-15'};
 for(const t of['2026-6-14','2026-6-1','2025-12-31','2020-1-1']){const s=LGB.state(L,t);ok(!s.can&&s.back&&LGB.claim(L,t)===null,'Uhr auf '+t+': nichts abholbar, Rücksprung erkannt')}
 ok(L.day===10&&L.last==='2026-6-15','Rücksprung ändert den Stand nicht');
 ok(apply(L,'2026-6-16').day===11,'erst nach dem letzten Abholtag wieder abholbar');
 const L2={day:3,last:'2026-6-15'};apply(L2,'2026-6-20');ok(L2.day===4,'Uhr vor: ein Tag');ok(LGB.claim(L2,'2026-6-16')===null&&LGB.claim(L2,'2026-6-20')===null,'danach zurückgestellt: kein weiterer Tag frei')}
{const L={day:8,last:'2027-6-1'};ok(!LGB.heal(L,'2026-6-15')&&L.last==='2027-6-1'&&LGB.state(L,'2026-6-15').back,'Rücksprung bis ein Jahr: bleibt gesperrt (heal ändert nichts)');
 const L2={day:8,last:'2099-1-1'};ok(LGB.heal(L2,'2026-6-15')&&L2.last==='2026-6-15'&&L2.day===8&&!LGB.state(L2,'2026-6-15').can&&LGB.state(L2,'2026-6-16').can,'Abholtag 2099 (Uhr-Fehler): auf heute begrenzt, heute nichts, ab morgen Tag 9');
 const L3={day:3,last:'9999-12-31'};LGB.fix(L3);ok(LGB.heal(L3,'2026-1-1')&&L3.last==='2026-1-1'&&L3.day===3,'importierter Stand mit 9999-12-31: wird geheilt, Tag bleibt');
 ok(!LGB.heal({day:1,last:''},'2026-1-1')&&!LGB.heal(null,'2026-1-1')&&!LGB.heal({day:1,last:'2026-1-1'},'x'),'heal ohne Wirkung bei leerem Stand, null, ungültiger Uhr')}
ok(!LGB.state({day:1,last:''},'kaputt').can&&!LGB.state({day:1,last:''},'2026-13-1').can&&!LGB.state({day:1,last:''},'2026-2-30').can,'ungültiges Datum von der Uhr: nichts abholbar');

console.log('4) Zyklus: Tag 30 → Tag 1');
{const L={day:0,last:''},t0=D(2026,3,1);const got=[];for(let i=0;i<30;i++){const c=apply(L,plus(t0,i));got.push(c.day);if(i===29)ok(c.cycleEnd&&c.ms,'Tag 30: Abschluss und Meilenstein')}
 ok(got.join()===Array.from({length:30},(_,i)=>i+1).join(),'30 Tage hintereinander: Tag 1 bis 30');
 const s=LGB.state(L,plus(t0,29));ok(s.done&&s.shown===30&&!s.can,'am Tag 30 nach dem Abholen: Brett voll (30/30)');
 const s2=LGB.state(L,plus(t0,30));ok(s2.can&&s2.next===1&&s2.shown===0,'nächster Kalendertag: neues Brett, Tag 1 abholbar');
 const c=apply(L,plus(t0,30));ok(c.day===1&&c.newCycle&&!c.cycleEnd&&L.day===1,'Tag 1 im neuen Zyklus');
 const L2={day:30,last:'2026-3-30'};ok(LGB.claim(L2,'2026-3-30')===null,'voller Zyklus am selben Tag: kein Neustart vor dem nächsten Tag');
 ok(LGB.state({day:0,last:''},'2026-1-1').nextMs===7&&LGB.state({day:7,last:'2026-1-1'},'2026-1-1').nextMs===14&&LGB.state({day:29,last:'2026-1-1'},'2026-1-2').nextMs===30,'nächster Meilenstein')}
{let L={day:0,last:''},t=D(2026,1,1),cyc=0;for(let i=0;i<400;i++){const c=apply(L,t);if(c.cycleEnd)cyc++;t=plus(t,1+(i%3===0?2:0))}ok(cyc===13&&L.day===400%30,'400 Abholungen mit Lücken: 13 volle Zyklen, Stand '+L.day)}

console.log('5) Alte Spielstände (Reparatur ohne neues Feld)');
{const L={day:7,last:'2026-1-5',lastRw:'<div>alt</div>'};LGB.fix(L);ok(L.day===7&&L.last==='2026-1-5'&&!('lastRw' in L)&&Object.keys(L).join()==='day,last','alter 7-Tage-Stand: Tag 7 bleibt, gespeichertes HTML (lastRw) fällt weg');
 ok(apply(L,'2026-1-6').day===8,'alter Stand läuft auf dem 30er-Brett mit Tag 8 weiter')}
for(const [inp,want] of[[{day:-3,last:'x'},'0|'],[{day:99,last:'2026-1-1'},'30|2026-1-1'],[{day:'5',last:5},'0|'],[{day:4.7,last:'2026-02-03'},'4|2026-02-03'],[{},'0|'],[{day:NaN,last:null},'0|'],[{day:12,last:'2026-2-30'},'12|']]){
  const L=JSON.parse(JSON.stringify(inp));if(Number.isNaN(inp.day))L.day=NaN;LGB.fix(L);ok(L.day+'|'+L.last===want,'Reparatur '+JSON.stringify(inp)+' → '+L.day+'|'+L.last)}
ok(LGB.fix(null)===null&&LGB.fix('x')==='x','Nicht-Objekte bleiben (repairSave setzt dann den Standard)');
{const L={day:3,last:'2026-1-1'};const a=JSON.stringify(L);LGB.fix(L);LGB.fix(L);ok(JSON.stringify(L)===a,'Reparatur ändert gültige Stände nicht (zweifach)')}

console.log('6) Quelltext und Leitplanken');
{const M=rd('meta.js'),G=rd('game.js'),I=rd('index.html'),S=strip(rd('loginboard.js'));
 ok(!/document|window|localStorage|Math\.random|Date\.now\(|new Date\(\)/.test(S),'loginboard.js: kein DOM, kein Zufall, keine Uhr');
 ok(/login:\{day:0,last:''\}/.test(G)&&!/lastRw/.test(strip(M)),'Spielstand-Feld unverändert {day,last}, kein lastRw mehr');
 ok(/LOAD\.fix\(save\);if\(typeof LGB!=='undefined'\)LGB\.fix\(save\.login\);/.test(G),'repairSave repariert save.login');
 const cl=M.slice(M.indexOf('function lgbClaim'),M.indexOf('function lgbCell'));
 ok(/LGB\.claim\(L,today\(\)\);if\(!c\)return false;\n?\s*L\.day=c\.day;L\.last=c\.last;const Rw=lgbGrant\(c\.reward\);grant\(Rw\);store\(\)/.test(cl)&&!/await|setTimeout/.test(cl),'Abholen: prüfen, day/last setzen, gutschreiben, sofort speichern (ohne Unterbrechung)');
 ok(/Rw\.hero=pickA\(BYR\[Math\.min\(5,r\.hero\)\]\);Rw\.heroTier=Math\.min\(SUMMON_MAX,r\.hero\)/.test(M)&&/const BYR=\[null,1,2,3,4,5\]\.map\(r=>r&&HEROES\.filter\(h=>!h\.ex&&!h\.cat\)\)/.test(G),'Helden-Belohnung nur aus BYR (ohne Turm-Helden), Stufe höchstens SUMMON_MAX');
 ok(/if\(saveNote\)setTimeout\(\(\)=>modal\([^\n]*\{ok:\(\)=>\{if\(!showLogin\(true\)\)closeModal\(\)\}\}\),300\);else showLogin\(true\)/.test(M),'Start: Spielstand-Hinweis zuerst, danach das Brett (kein Überdecken)');
 ok(/function showLogin\(auto\)\{lgbHeal\(\);/.test(M)&&/const lgbHeal=\(\)=>\{if\(LGB\.heal\(save\.login,today\(\)\)\)store\(\)\}/.test(M),'showLogin heilt einen Abholtag weit in der Zukunft');
 ok(!/const LOGIN=/.test(rd('data.js')),'alte 7-Tage-Tabelle LOGIN entfernt (eine Quelle)');
 ok(I.indexOf('loginboard.js')>0&&I.indexOf('loginboard.js')<I.indexOf('"game.js"'),'loginboard.js lädt vor game.js');
 const L=[...I.matchAll(/href="([\w.-]+\.css)"/g)].map(m=>m[1]);ok(L.includes('login.css')&&L[L.length-1]==='uie.css','login.css eingebunden, uie.css bleibt das letzte Stylesheet');
 const C=strip(rd('login.css')),sels=[...C.matchAll(/([^{}@]+)\{[^{}]*\}/g)].map(m=>m[1].trim()).filter(s=>!/^(50%|from|to)$/.test(s));
 ok(sels.length>=10&&sels.every(s=>s.split(',').every(x=>/^(#app\.qlo )?#sheet \.lg/.test(x.trim()))),'login.css: jeder Selektor nur im Fenster und mit .lg… '+JSON.stringify(sels.filter(s=>!s.split(',').every(x=>/^(#app\.qlo )?#sheet \.lg/.test(x.trim()))).slice(0,3)));
 ok(!/url\(/.test(C)&&/#app\.qlo #sheet \.lgc\.now\{animation:none/.test(C)&&/prefers-reduced-motion:reduce\)\{#sheet \.lgc\.now\{animation:none/.test(C),'Sparsam und reduzierte Bewegung: keine Animation, keine Bilder')}
{let s='';try{s=cp.execSync('git status --porcelain -- img',{cwd:dir,encoding:'utf8'})+cp.execSync('git status --porcelain -- android www/guard.js tests/sim-unabhaengig.js',{cwd:path.join(dir,'..'),encoding:'utf8'})}catch(e){s='?'}s=require('./lib/helfer').ohneFreigabe(s);
 ok(s.trim()==='','www/img, android/, guard.js und sim-unabhaengig unverändert '+s.trim().slice(0,100))}
{const A=fs.readFileSync(path.join(dir,'..','android','app','build.gradle'),'utf8');ok(/versionCode 95/.test(A)&&/versionName "3\.8\.1"/.test(A),'Android 95 / 3.8.1')}

(async()=>{
if(PORT){console.log('7) Im Browser');
  const {chromium}=require('playwright');const b=await chromium.launch();
  const open=async(w,h,ctx)=>{const c=ctx||await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});const pg=await c.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(String(e)));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1300);return pg};
  const ctx=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1});let pg=await open(360,640,ctx);
  /* a) Abholen, Mehrfach-Tipp, Speichern */
  const A=await pg.evaluate(async()=>{closeModal();save.login={day:6,last:'2020-1-1'};const g0=save.gems,o0=Object.keys(save.owned).length;showLogin(false);
    const btn=document.querySelector('#sheet [data-a="claim"]');for(let i=0;i<5;i++)btn.click();await new Promise(z=>setTimeout(z,50));
    const again=document.querySelector('#sheet [data-a="claim"]');for(let i=0;i<5;i++)lgbClaim();
    const raw=JSON.parse(localStorage.getItem('aetherklingen-v2')||'{}');
    const got=[...document.querySelectorAll('#sheet .lgc.got')].length,now=document.querySelectorAll('#sheet .lgc.now').length;
    const newH=Object.keys(save.owned).filter(id=>!(id in {})).length-o0;
    return{day:save.login.day,last:save.login.last===today(),gems:save.gems-g0,again:!!again,raw:raw.login,got,now,cat:Object.keys(save.owned).some(id=>HEROES[id].cat),msg:/Meilenstein Tag 7/.test(document.getElementById('sheet').textContent)}});
  ok(A.day===7&&A.last,'Abholen: Tag 7 (Meilenstein) abgeholt');ok(A.gems===10,'genau einmal gutgeschrieben trotz 5 Tipps und 5 weiterer Aufrufe (+'+A.gems+' Juwelen)');
  ok(!A.again&&A.got===7&&A.now===0,'nach dem Abholen: keine Abholen-Taste, 7 Felder abgehakt, kein Feld „heute“');
  const T=await pg.evaluate(async()=>{closeModal();save.login={day:20,last:'2020-1-1'};showLogin(false);const b1=document.querySelector('#sheet [data-a="claim"]').getBoundingClientRect();
    document.querySelector('#sheet [data-a="claim"]').click();await new Promise(z=>setTimeout(z,30));const d=document.querySelector('#sheet button[disabled]'),r=d&&d.getBoundingClientRect();
    const hit=document.elementFromPoint(b1.left+b1.width/2,b1.top+b1.height/2);const tapped=hit&&hit.closest('button');if(tapped)tapped.click();const open=!document.getElementById('modal').hidden;
    document.querySelector('#sheet .lgc[data-d="30"]').click();const h=document.querySelector('#sheet .lgbh').textContent,cells=document.querySelectorAll('#sheet .lgc').length;
    const li=[...document.querySelectorAll('#sheet .lgc')].every(c=>c.getAttribute('role')==='listitem'&&/^Tag \d+/.test(c.getAttribute('aria-label')));closeModal();
    return{same:!!d&&/Abgeholt/.test(d.textContent)&&!(hit&&hit.closest('[data-a="x"],[data-a="claim"]')),open,h,cells,li,day:save.login.day}});
  if(process.env.DBG)console.log(JSON.stringify(T));ok(T.same&&T.open&&T.day===21,'Doppeltipp: „Abgeholt ✓“ (gesperrt) statt „Abholen“, der zweite Tipp trifft weder OK noch Abholen, das Fenster bleibt offen');
  ok(/^Tag 30 ★ Krone des Zyklus: 6★-Held/.test(T.h)&&T.cells===30,'Antippen eines Feldes zeigt seine Belohnung ('+T.h+')');ok(T.li,'Felder sind Listeneinträge mit Vorlesetext');
  ok(A.raw&&A.raw.day===7&&A.raw.last&&Object.keys(A.raw).join()==='day,last','sofort gespeichert, nur day und last im Spielstand');ok(!A.cat&&A.msg,'Meilenstein-Meldung, Held kein Turm-Held');
  /* b) Neuladen: nichts doppelt, kein Fenster beim Start */
  await pg.close();pg=await open(360,640,ctx);await pg.waitForTimeout(400);
  const B=await pg.evaluate(()=>({day:save.login.day,can:LGB.state(save.login,today()).can,modal:!document.getElementById('modal').hidden&&/Login-Brett/.test(document.getElementById('sheet').textContent),auto:showLogin(true),badge:document.querySelector('.hquick [data-q="login"]')?.dataset.badge||''}));
  ok(B.day===21&&!B.can&&!B.modal&&B.auto===false&&B.badge==='','nach Neuladen: Tag 21 bleibt, nichts abholbar, kein Fenster, kein Abzeichen');
  /* c) Start mit abholbarem Tag: Fenster öffnet, Abzeichen, alter 7-Tage-Stand mit lastRw */
  await pg.close();   /* erst schließen (beim Schließen speichert das Spiel), dann den alten Stand vor dem Laden der Skripte einsetzen */
  await ctx.addInitScript(()=>{if(sessionStorage.getItem('lgbT'))return;sessionStorage.setItem('lgbT','1');const raw=JSON.parse(localStorage.getItem('aetherklingen-v2'));raw.login={day:7,last:'2020-5-1',lastRw:'<b>alt</b>'};localStorage.setItem('aetherklingen-v2',JSON.stringify(raw))});
  pg=await open(360,640,ctx);await pg.waitForTimeout(2500);
  const C=await pg.evaluate(()=>({L:JSON.stringify(save.login),modal:/Login-Brett/.test(document.getElementById('sheet').textContent)&&!document.getElementById('modal').hidden,now:document.querySelector('#sheet .lgc.now b')?.textContent,badge:document.querySelector('.hquick [data-q="login"]')?.dataset.badge}));
  ok(C.L==='{"day":7,"last":"2020-5-1"}','alter Stand geladen: Tag 7 bleibt, lastRw entfernt '+C.L);ok(C.modal&&C.now==='8','beim Start öffnet das Brett mit Tag 8 als „heute“');ok(C.badge==='!','Abzeichen am Login-Knopf');
  /* d) Uhr-Rücksprung, Zyklus-Ende, Neustart */
  const E=await pg.evaluate(async()=>{const o={};closeModal();const fut=(()=>{const d=new Date();d.setDate(d.getDate()+5);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()})();
    save.login={day:12,last:fut};showLogin(false);o.back=!document.querySelector('#sheet [data-a="claim"]')&&/Geräte-Uhr/.test(document.getElementById('sheet').textContent)&&!lgbClaim()&&save.login.day===12;
    closeModal();save.login={day:29,last:'2020-1-1'};const k0=save.akern||0,g0=save.gems,ow=new Set(Object.keys(save.owned));showLogin(false);document.querySelector('#sheet [data-a="claim"]').click();await new Promise(z=>setTimeout(z,50));
    const t=document.getElementById('sheet').textContent;o.end=save.login.day===30&&/Zyklus abgeschlossen/.test(t)&&document.querySelectorAll('#sheet .lgc.got').length===30&&(save.akern||0)===k0+1&&save.gems-g0===100;
    o.hero=Object.keys(save.owned).filter(id=>!ow.has(id)).every(id=>!HEROES[id].cat);o.tier=/★★★★★★/.test(t)||Object.keys(save.owned).length===ow.size;
    closeModal();save.login.last='2020-1-2';showLogin(false);o.reset=document.querySelectorAll('#sheet .lgc.got').length===0&&document.querySelector('#sheet .lgc.now b').textContent==='1';
    document.querySelector('#sheet [data-a="claim"]').click();await new Promise(z=>setTimeout(z,50));o.new=save.login.day===1&&/Neuer Zyklus/.test(document.getElementById('sheet').textContent);closeModal();return o});
  ok(E.back,'Uhr vor der letzten Abholung: Hinweis, keine Taste, nichts abholbar');ok(E.end,'Tag 30: Abschlussmeldung, 30/30, 100 Juwelen und 1 Aufstiegskern');ok(E.hero&&E.tier,'Tag-30-Held: kein Turm-Held, Anzeige mit vergebener Stufe');
  ok(E.reset&&E.new,'nächster Tag: neues Brett, Tag 1, Meldung „Neuer Zyklus“');
  ok(!pg.errs.length,'keine Seitenfehler '+pg.errs.slice(0,2).join(' | '));await pg.close();
  /* e) Passform und Sparsam */
  for(const [w,h] of[[360,640],[320,568],[280,520]])for(const q of[0,2]){const p2=await open(w,h);
    const R=await p2.evaluate(async q=>{closeModal();save.opt.q=q;syncQ();save.login={day:13,last:'2020-1-1'};showLogin(false);await new Promise(z=>setTimeout(z,120));
      const sh=document.getElementById('sheet'),r=sh.getBoundingClientRect(),cells=[...sh.querySelectorAll('.lgc')],btn=sh.querySelector('[data-a="claim"]');
      const out=cells.filter(c=>{const a=c.getBoundingClientRect();return a.left<r.left-0.5||a.right>r.right+0.5}).length;
      const clip=cells.filter(c=>{const e=c.querySelector('em');return e.scrollWidth>e.clientWidth+1||c.scrollWidth>c.clientWidth+1}).length;
      const rows=new Set(cells.map(c=>Math.round(c.getBoundingClientRect().top))).size,minH=Math.min(...cells.map(c=>c.getBoundingClientRect().height));
      const bb=btn.getBoundingClientRect(),nav=document.querySelector('nav,.nav,#nav'),hd=document.querySelector('.top,#top,header');
      const now=sh.querySelector('.lgc.now'),an=getComputedStyle(now).animationName;
      const vis=bb.bottom<=innerHeight&&bb.top>=0&&bb.height>=40,inSheet=r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight+1;
      const docX=document.documentElement.scrollWidth>innerWidth;const ov=(a,b)=>{const p=a.getBoundingClientRect(),q=b.getBoundingClientRect();return p.left<q.right&&q.left<p.right&&p.top<q.bottom&&q.top<p.bottom};
      const kOv=cells.filter(c=>{const k=c.querySelector('.lgk');return k&&(ov(k,c.querySelector('em'))||ov(k,c.querySelector('b')))}).length;const ret={cells:cells.length,out,clip,rows,minH,vis,inSheet,docX,an,kOv};closeModal();save.opt.q=0;syncQ();return ret},q);
    const tag=w+'×'+h+(q?' Sparsam':'');
    ok(R.cells===30&&R.rows===5&&R.out===0&&R.clip===0,tag+': 30 Felder in 5 Reihen, nichts abgeschnitten ('+JSON.stringify(R)+')');
    ok(R.kOv===0,tag+': Haken überdeckt weder Menge noch Tageszahl');
    ok(R.minH>=36&&R.vis&&R.inSheet&&!R.docX,tag+': Felder ≥36 px, Fenster und Abholen-Taste ganz sichtbar, kein waagrechtes Scrollen');
    ok(q?R.an==='none':R.an!=='none',tag+': '+(q?'keine Animation':'ruhiger Schein am heutigen Feld')+' ('+R.an+')');
    ok(!p2.errs.length,tag+': keine Seitenfehler');await p2.close()}
  await b.close()}
console.log(bad?`loginbrett: ${n} Prüfungen, ${bad} Fehler${PORT?'':' (ohne Browser)'}`:`loginbrett: ${n} Prüfungen, 0 Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})();
