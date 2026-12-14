/* Tests für die Boss-Lebensleiste (Patch 3.4, Issue #4). Siehe CLAUDE.md §40.
   Aufruf: node tests/bossleiste.js <www> [Port]   (ohne Port: Regeln und Quelltext; mit Port: echte Kämpfe im Browser) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
const body=(src,sig)=>{const i=src.indexOf(sig);if(i<0)return'';let d=0,j=src.indexOf('{',i);const k=j;for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'){d--;if(!d)break}}return src.slice(k,j+1)};
const L=rd('bossbar.js'),U=rd('bossbarfx.js'),G=rd('game.js'),I=rd('index.html'),C=rd('style.css');

/* ---- 1. Quelltext und Aufbau ---- */
ok(!/document|window|getContext|Math\.random/.test(strip(L)),'bossbar.js (Regeln) enthält kein DOM und keinen Zufall');
ok(/CFG=Object\.freeze\(\{/.test(L)&&/rows:3/.test(L),'Zahlen stehen eingefroren in BBAR.CFG (3 Zeilen)');
for(const f of['collect','pct','phase']){const b=body(strip(L),f==='collect'?'function collect':'const '+f+'=');ok(!/\bnew\b|=>|\.map\(|\.filter\(|\.slice\(|\.push\(/.test(b.replace(/=>\(?\s*$/,'')),f+': keine neuen Objekte oder Listen in der Rechnung')}
ok(!/\bnew\b|\.map\(|\.filter\(|\.slice\(|\.push\(|Math\.random/.test(body(strip(U),'function sync')+body(strip(U),'function upd')),'BBFX.sync/upd legen nichts Neues an');
ok(/if\(s\.pct!==u\.pct\)/.test(U)&&/s\.fr<u\.fr-BBAR\.CFG\.eps/.test(U)&&/if\(s\.ph!==u\.p\)/.test(U)&&/if\(u\.f!==s\.f\)/.test(U),'Zeilen schreiben nur bei Änderung (Prozent, Anteil, Phase, Boss)');
ok(/transform\s*=.*scaleX|scaleX\(/.test(U)&&!/style\.width/.test(U),'Füllung über transform (kein Layout je Änderung)');
ok(I.indexOf('bossbar.js')>I.indexOf('animfx.js')&&I.indexOf('bossbar.js')<I.indexOf('bossbarfx.js')&&I.indexOf('bossbarfx.js')<I.indexOf('game.js'),'Ladereihenfolge: bossbar.js, bossbarfx.js vor game.js');
ok(/id="bossBar"/.test(I)&&I.indexOf('id="bossBar"')>I.indexOf('id="field"')&&I.indexOf('id="bossBar"')<I.indexOf('id="party"'),'Leiste liegt im Kampffeld');
ok(/function stepBattle\(dt\)\{[^]*?BBFX\.sync\(foes,phase==='end'\)/.test(G),'Anzeige wird einmal je Bild abgeglichen (stepBattle)');
ok(/BBFX\.reset\(\);spawnWave\(\)/.test(G),'Kampfbeginn setzt die Leiste zurück');
ok(!/\b(hp|mhp|dead)\s*=[^=]/.test(strip(U)),'Anzeige verändert keinen Spielzustand');
ok(/\.bossbar\{[^}]*pointer-events:none/.test(C)&&/prefers-reduced-motion[^}]*\{[^}]*\.bossbar/.test(C),'Leiste fängt keine Berührungen ab, ruhige Bewegung berücksichtigt');
ok(!/crown|krone/i.test(L+U),'keine Krone');

/* ---- 2. Reine Rechnung ---- */
const ctx={console,Math};vm.createContext(ctx);vm.runInContext(L+';globalThis.BBAR=BBAR',ctx);const B=ctx.BBAR;
const P=B.pct;
ok(P(100,100)===100&&P(1000000,1000000)===100,'voll = 100 %');
ok(P(0,100)===0&&P(-5,100)===0&&P(50,0)===0&&P(NaN,100)===0&&P(50,NaN)===0,'tot, ungültig = 0 %');
ok(P(1,1e9)===1,'lebend zeigt nie 0 % (1 von 1 Milliarde = 1 %)');
ok(P(999999,1000000)===99&&P(99.5,100)===99,'verletzt zeigt nie 100 %');
ok(P(50,100)===50&&P(33,100)===33&&P(1,3)===34&&P(2,3)===67,'Prozent ganzzahlig aufgerundet (1/3 → 34 %)');
let mono=true,prev=-1;for(let h=0;h<=40325;h+=7){const p=P(h,40325);if(p<prev)mono=false;prev=p}
ok(mono,'Prozent steigt mit den Lebenspunkten (nie rückwärts)');
ok(B.frac(50,100)===.5&&B.frac(0,100)===0&&B.frac(200,100)===1&&B.frac(5,0)===0,'Anteil begrenzt auf 0 bis 1');
const mk=(o)=>Object.assign({boss:true,hp:100,mhp:100,dead:false,fled:false,name:'★ X',el:'glut'},o);
ok(B.phase(mk({}))===1&&B.phase(mk({hp:51}))===1&&B.phase(mk({hp:50}))===2&&B.phase(mk({hp:10}))===2,'Phase 2 ab 50 %');
ok(B.phase(mk({rage:1}))===2&&B.phase(mk({ph2:1}))===2,'Phase 2 bei Wut oder Erzürnen (Kampfzustand)');
ok(B.alive(mk({}))&&!B.alive(mk({dead:true}))&&!B.alive(mk({fled:true}))&&!B.alive(mk({hp:0}))&&!B.alive(mk({boss:false})),'lebender Boss erkannt');
const r0=B.ROWS[0],rowsRef=B.ROWS.slice();
let foes=[mk({name:'★ A'}),mk({boss:false,name:'Wicht'})];
ok(B.collect(foes)===1&&B.ROWS[0].f===foes[0]&&B.COL.any,'nur Bosse, kein normaler Gegner');
ok(B.ROWS[1].f===null,'ungenutzte Zeilen leer');
foes=[mk({name:'★ A',hp:0,dead:true}),mk({name:'★ B',hp:30})];
ok(B.collect(foes)===2&&B.ROWS[0].pct===0&&B.ROWS[1].pct===30&&B.COL.any,'toter Boss bleibt mit 0 % stehen, zweiter Boss eigene Zeile');
foes=[mk({hp:0,dead:true})];B.collect(foes);ok(!B.COL.any&&!B.visible(false),'kein lebender Boss: Leiste aus');
foes=[mk({fled:true})];ok(B.collect(foes)===0,'geflohener Gegner zählt nicht');
foes=[mk({}),mk({}),mk({}),mk({}),mk({})];ok(B.collect(foes)===3,'höchstens 3 Zeilen bei 5 Bossen');
ok(B.visible(false)&&!B.visible(true),'Kampfende blendet aus, auch bei lebendem Boss');
ok(B.ROWS[0]===r0&&B.ROWS.every((r,i)=>r===rowsRef[i]),'Zeilen sind feste, wiederverwendete Objekte (Pool)');
foes=[];ok(B.collect(foes)===0&&!B.COL.any,'leeres Feld: keine Zeile');

(async()=>{
if(PORT){try{
  const {chromium}=require('playwright');const b=await chromium.launch(),ctx2=await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:2,isMobile:true,hasTouch:true}),pg=await ctx2.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2200);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const A=await pg.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),o={};
    runWB('normal');await w(2600);const bar=document.getElementById('bossBar'),rows=()=>[...bar.querySelectorAll('.bb.on')],txt=()=>rows().map(r=>r.querySelector('.bbn').textContent+'|'+r.querySelector('.bbp').textContent+'|'+r.querySelector('.bbph').textContent);
    o.on=bar.classList.contains('on');o.t0=txt();o.vals=rows().length;
    const bo=foes.find(f=>f.boss);o.nm=bo.name;
    /* Ruhe: keine DOM-Schreibvorgänge ohne Änderung */
    let rec=0;const mo=new MutationObserver(l=>{rec+=l.length});mo.observe(bar,{subtree:true,childList:true,characterData:true,attributes:true});await w(900);o.idle=rec;
    /* Treffer: genau die Änderungen */
    rec=0;bo.hp=Math.floor(bo.mhp*.62);await w(400);o.hit=rec;o.t1=txt();
    /* Phase */rec=0;bo.hp=Math.round(bo.mhp*.4);bo.rage=1;await w(400);o.t2=txt();o.p2=rows()[0].classList.contains('p2');
    /* zweiter Boss, Boss-Wechsel */
    const b2=Object.assign({},bo,{name:'★ Zweiter',hp:50,mhp:100,dead:false,rage:0,ph2:0});foes.push(b2);await w(300);o.two=txt();
    foes.splice(0,1);await w(300);o.swap=txt();
    foes.splice(0,1);foes.push(bo);await w(200);
    /* mehr als 3 Bosse: höchstens 3 Zeilen */
    for(let i=0;i<4;i++)foes.push(Object.assign({},bo,{name:'★ B'+i,hp:40,mhp:100,dead:false}));await w(300);o.many=rows().length;o.rowsDom=bar.querySelectorAll('.bb').length;
    foes.length=0;foes.push(bo);await w(200);
    /* Tod: 0 %, danach aus */
    bo.hp=0;bo.dead=true;await w(300);o.dead=txt();o.deadOp=+getComputedStyle(bar).opacity;await w(1300);o.afterOp=+getComputedStyle(bar).opacity;o.after=bar.classList.contains('on');
    mo.disconnect();
    /* Kosten je Bild */
    foes.length=0;foes.push(Object.assign({},bo,{hp:5000,dead:false}));const t0=performance.now();for(let i=0;i<5000;i++)BBFX.sync(foes,false);o.us=(performance.now()-t0)/5000*1000;
    return o});
  ok(A.on&&A.vals===1,'Weltboss: Leiste sichtbar mit einer Zeile');
  ok(A.t0[0]===A.nm.replace('★ ','')+'|100 %|','Name ohne Stern und 100 % bei vollen Lebenspunkten ('+A.t0[0]+')');
  ok(A.idle===0,'Ruhe: keine DOM-Schreibvorgänge ohne Änderung ('+A.idle+')');
  ok(A.hit>=1&&A.hit<=4,'Treffer: wenige gezielte Änderungen ('+A.hit+')');
  ok(/\|62 %\|/.test(A.t1[0]),'62 % Lebenspunkte zeigen 62 % ('+A.t1[0]+')');
  ok(/\|40 %\|PHASE 2/.test(A.t2[0])&&A.p2,'Phase 2 mit Hinweis und Farbe ('+A.t2[0]+')');
  ok(A.two.length===2&&/Zweiter\|50 %/.test(A.two[1]),'zweiter Boss bekommt eine eigene Zeile ('+A.two.join(' ; ')+')');
  ok(A.swap.length===1&&/Zweiter\|50 %/.test(A.swap[0]),'Boss-Wechsel: Zeile zeigt den neuen Boss ('+A.swap.join(' ; ')+')');
  ok(A.many===3&&A.rowsDom===3,'höchstens 3 Zeilen im Bild und im DOM ('+A.many+'/'+A.rowsDom+')');
  ok(/\|0 %/.test(A.dead[0])&&A.deadOp>.8,'toter Boss: 0 % bleibt kurz sichtbar (Deckkraft '+A.deadOp.toFixed(2)+')');
  ok(A.after===false&&A.afterOp<.05,'danach blendet die Leiste aus (Deckkraft '+A.afterOp.toFixed(2)+')');
  ok(A.us<40,'Abgleich je Bild unter 40 µs ('+A.us.toFixed(1)+' µs)');
  /* Kampf ohne Boss und Kampfende mit lebendem Boss */
  const B2=await pg.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),o={};
    const sd2=customStage({L:40,el:'glut',kind:'test',title:'ohne Boss',n:1,waves:[[{t:'slime',el:'glut'}]]});startBattle(sd2);await w(1500);const bar=document.getElementById('bossBar');o.noBoss=bar.classList.contains('on');o.rows=bar.querySelectorAll('.bb.on').length;
    runWB('normal');await w(2300);o.boss=bar.classList.contains('on');phase='end';await w(1400);o.end=bar.classList.contains('on');return o});
  ok(B2.noBoss===false&&B2.rows===0,'Kampf ohne Boss: keine Leiste');
  ok(B2.boss===true,'neuer Bosskampf: Leiste wieder sichtbar (Zurücksetzen)');
  ok(B2.end===false,'Kampfende (auch Niederlage/Rückzug) blendet die Leiste aus');
  ok(errs.length===0,'keine Seitenfehler: '+errs.slice(0,2).join(' | '));
  await b.close()}catch(e){ok(false,'Browserprobe: '+e.message)}}
console.log(bad?`${bad} von ${n} Prüfungen fehlgeschlagen`:`Alle ${n} Boss-Leisten-Tests bestanden`+(PORT?' (mit Browser)':''));process.exit(bad?1:0)})();
