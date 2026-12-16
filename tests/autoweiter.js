/* Tests für Auto-Weiter nach 3 Sekunden (Patch 4.18, CLAUDE.md §68).
   Aufruf: node tests/autoweiter.js <www> [Port]
   Ohne Port: Quelltext und reine Logik (autonext.js mit Schein-Uhr und Schein-Zeitgeber, ohne Browser).
   Mit Port (Server auf <www>, Playwright): Countdown, Abbruch, Umschalter, Kette, echter Sieg in der Story. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const html=src('index.html'),game=src('game.js'),css=src('style.css'),ans=src('autonext.js'),ui=src('autonextui.js');

/* ── Aufbau ── */
ok(/autonext\.js/.test(html)&&/autonextui\.js/.test(html),'beide Dateien sind in index.html eingebunden');
ok(html.indexOf('autonextui.js')<html.indexOf('game.js')&&html.indexOf('autonext.js')<html.indexOf('autonextui.js'),'Reihenfolge: Logik, Oberfläche, dann game.js');
ok(!/document|window|getElementById|innerHTML|\bsave\b|localStorage/.test(ans.replace(/\/\*[\s\S]*?\*\//g,'')),'autonext.js (Logik) enthält weder DOM noch Spielstand');
ok(/AUN\.hook\(mAct\)/.test(game)&&/closeModal=\(\)=>\{AN\.stop\(/.test(game),'modal() ruft die Oberfläche, closeModal() bricht den Zeitgeber ab');
ok(/id="oAN"/.test(game)&&/save\.opt\.an=/.test(game),'Einstellung „automatisch weiter“ ist in den Optionen');
ok(!/requestAnimationFrame/.test(ans+ui),'kein Frame-Loop-Aufruf in den neuen Dateien');
ok((ans.match(/setInterval/g)||[]).length<=3&&!/setTimeout/.test(ans),'ein einziger Zeitgeber (Intervall) statt vieler Zeitschalter');
ok(/\.anrow/.test(css),'Stil für die Auto-Weiter-Zeile vorhanden');
ok(!/save\.opt\.an\b/.test(ans),'Spielstand-Feld wird nur in der Oberfläche gelesen');

/* ── Logik mit Schein-Uhr ── */
const ctx={console};vm.createContext(ctx);vm.runInContext(ans+';this.AN=AN',ctx);const AN=ctx.AN;
let now=1000,timers=[];AN._set((f,ms)=>{timers.push({f,ms});return timers.length},()=>{timers=[]},()=>now);
const adv=ms=>{now+=ms;const t=timers[0];if(t)t.f()};
const log=[];const cbs={tick:s=>log.push('t'+s),fire:k=>log.push('f:'+k),stop:w=>log.push('s:'+w)};
ok(AN.CFG.secs===3&&AN.CFG.tickMs===250&&AN.CFG.maxChain===25,'Konstanten: 3 s, 250 ms Takt, Kette 25');
ok(AN.pick({next:()=>1})==='next'&&AN.pick({go:()=>1})===null&&AN.pick({back:()=>1})===null&&AN.pick(null)===null,'nur die Vorwärts-Aktion „next“ zählt; Checkpoint („go“) und Zurück nie');
ok(AN.enabled({an:1})&&!AN.enabled({an:0})&&!AN.enabled({})&&!AN.enabled(null),'eingeschaltet nur bei an===1 (alter Spielstand: aus)');
ok(AN.secsLeft(0,0)===3&&AN.secsLeft(0,1)===3&&AN.secsLeft(0,1000)===2&&AN.secsLeft(0,2000)===1&&AN.secsLeft(0,2999)===1&&AN.secsLeft(0,3000)===0&&AN.secsLeft(0,9e9)===0,'Restzeit 3-2-1-0 ohne Rundungsfehler');
ok(!AN.due(0,2999)&&AN.due(0,3000),'fällig genau ab 3000 ms');
ok(AN.chainOk(0)&&AN.chainOk(24)&&!AN.chainOk(25),'Kette erlaubt bis 24, bei 25 Pause');
ok(AN.arm({an:0},{next:()=>1},cbs)===null&&!AN.active(),'ausgeschaltet: kein Zeitgeber');
ok(AN.arm({an:1},{back:()=>1},cbs)===null&&!AN.active(),'ohne Vorwärts-Aktion: kein Zeitgeber');
log.length=0;ok(AN.arm({an:1},{next:()=>1},cbs)==='next'&&AN.active()&&timers.length===1,'eingeschaltet + next: ein Zeitgeber läuft');
ok(log[0]==='t3','sofort 3 angezeigt');
adv(250);adv(250);ok(!log.includes('f:next')&&AN.active(),'nach 0,5 s noch nicht ausgelöst');
adv(2500);ok(log.includes('f:next')&&!AN.active()&&timers.length===0,'nach 3 s ausgelöst, Zeitgeber beendet');
ok(AN.chain()===1,'Kette zählt einen automatischen Schritt');
ok(!log.some(x=>x.startsWith('s:')),'nach dem Auslösen kein Abbruch-Rückruf (kein doppeltes Ausführen)');
log.length=0;timers=[];now=5000;AN.arm({an:1},{next:()=>1},cbs);adv(1000);AN.stop('user');
ok(log.includes('s:user')&&!AN.active(),'Abbruch durch den Spieler beendet den Zeitgeber und meldet es');
now+=9000;ok(!log.includes('f:next'),'nach Abbruch kommt nie ein Auslösen');
log.length=0;AN.arm({an:1},{next:()=>1},cbs);AN.arm({an:1},{next:()=>1},cbs);ok(log.filter(x=>x==='s:rearm').length===1&&AN.active(),'neues Fenster ersetzt das alte, es läuft genau ein Zeitgeber');
AN.stop('x');
log.length=0;AN.stop('doppelt');ok(log.length===0,'Abbrechen ohne laufenden Zeitgeber ist wirkungslos');
/* Kette bis zur Pause */
AN.manual();ok(AN.chain()===0,'ein manueller Klick setzt die Kette zurück');
let fired=0;for(let i=0;i<30;i++){timers=[];now+=10;if(AN.arm({an:1},{next:()=>1},{fire:()=>fired++}))adv(3000)}
ok(fired===25,'nach 25 automatischen Schritten Pause (gezählt: '+fired+')');
ok(AN.arm({an:1},{next:()=>1},cbs)===null,'in der Pause startet kein Countdown');
AN.manual();ok(AN.arm({an:1},{next:()=>1},cbs)==='next','nach manuellem Weiter läuft es wieder');AN.stop('x');
/* Hintergrund / lange Pause: Auslösen rechnet aus der Uhr, nicht aus Takten */
AN.manual();timers=[];log.length=0;now=100;AN.arm({an:1},{next:()=>1},cbs);now+=60000;timers[0].f();ok(log.includes('f:next'),'nach langem Stillstand (Uhr springt) wird genau einmal ausgelöst');

/* ── Browser ── */
if(!PORT){console.log(`Auto-Weiter (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const open=(an)=>pg.evaluate((an)=>{window.__n=0;__ae.save.opt.an=an;modal('<h2>Sieg!</h2><div class="acts"><button class="btn" data-a="next" type="button">Weiter</button><button class="btn alt" data-a="back" type="button">Zurück</button></div>',{next:()=>{window.__n++;closeModal()},back:()=>closeModal()})},an);
  const st=()=>pg.evaluate(()=>({lab:document.querySelector('#sheet [data-a="next"]')?.textContent,cnt:document.getElementById('anCnt')?.textContent||'',x:(()=>{const e=document.querySelector('#sheet [data-an="x"]');return e?getComputedStyle(e).visibility==='visible':null})(),row:!!document.getElementById('anRow'),hid:document.getElementById('modal').hidden,n:window.__n,act:AN.active()}));
  /* aus: Zeile da, kein Countdown */
  await open(0);await pg.waitForTimeout(300);let s=await st();
  ok(s.row&&s.lab==='Weiter'&&!s.x&&!s.act&&s.cnt==='','aus: Zeile mit Umschalter da, aber kein Countdown');
  await pg.waitForTimeout(3300);s=await st();ok(s.n===0&&!s.hid,'aus: es passiert nichts von allein');
  await pg.evaluate(()=>closeModal());
  /* an: Countdown und Auslösen */
  await open(1);await pg.waitForTimeout(300);s=await st();
  ok(/^Weiter in [123] …$/.test(s.cnt)&&s.lab==='Weiter'&&s.x===true&&s.act,'an: Countdown in der Zeile, Knopf „Weiter“ unverändert, Abbrechen sichtbar ('+s.cnt+')');
  await pg.waitForTimeout(3200);s=await st();ok(s.n===1&&s.hid&&!s.act,'an: nach 3 s wurde „Weiter“ genau einmal ausgelöst, Fenster zu');
  /* Abbrechen-Knopf */
  await open(1);await pg.waitForTimeout(500);await pg.click('[data-an="x"]');await pg.waitForTimeout(3600);s=await st();
  ok(s.n===0&&!s.hid&&s.cnt===''&&!s.x&&!s.act,'Abbrechen: Countdown weg, nichts ausgelöst');
  await pg.evaluate(()=>closeModal());
  /* Berührung im Fenster bricht ab */
  await open(1);await pg.waitForTimeout(500);await pg.mouse.click(206,60);await pg.evaluate(()=>document.getElementById('sheet').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})));await pg.waitForTimeout(3600);s=await st();
  ok(s.n===0&&!s.act,'Berührung im Fenster bricht den Countdown ab');
  await pg.evaluate(()=>closeModal());
  /* Taste */
  await open(1);await pg.waitForTimeout(400);await pg.keyboard.press('ArrowDown');await pg.waitForTimeout(3600);s=await st();ok(s.n===0&&!s.act,'Tastendruck bricht den Countdown ab');
  await pg.evaluate(()=>closeModal());
  /* Fenster schließen / Zurück */
  await open(1);await pg.waitForTimeout(400);await pg.click('#sheet [data-a="back"]');await pg.waitForTimeout(3600);s=await st();ok(s.n===0&&s.hid&&!s.act,'Zurück: kein späteres Auslösen');
  /* Lage der Knöpfe ändert sich beim Abbrechen nicht (sonst rutscht der Finger daneben) */
  await open(1);await pg.waitForTimeout(400);const r1=await pg.evaluate(()=>[...document.querySelectorAll('#sheet .acts .btn')].map(e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height].map(Math.round).join()}).join('|'));
  await pg.evaluate(()=>AN.stop('t'));await pg.waitForTimeout(100);const r2=await pg.evaluate(()=>[...document.querySelectorAll('#sheet .acts .btn')].map(e=>{const r=e.getBoundingClientRect();return[r.x,r.y,r.width,r.height].map(Math.round).join()}).join('|'));
  ok(r1===r2&&r1.length>3,'Knopflage vor und nach dem Abbruch gleich ('+r1+' / '+r2+')');await pg.evaluate(()=>closeModal());
  /* Umschalter im Fenster */
  await open(0);await pg.waitForTimeout(300);await pg.click('[data-an="tg"]');await pg.waitForTimeout(400);s=await st();
  ok(await pg.evaluate(()=>__ae.save.opt.an)===1&&s.act&&/^Weiter in/.test(s.cnt),'Umschalter an: speichert und startet den Countdown sofort');
  await pg.click('[data-an="tg"]');await pg.waitForTimeout(300);s=await st();ok(await pg.evaluate(()=>__ae.save.opt.an)===0&&!s.act&&s.cnt==='','Umschalter aus: speichert und beendet den Countdown');
  await pg.evaluate(()=>closeModal());
  /* manueller Klick: genau einmal, Kette zurück */
  await open(1);await pg.waitForTimeout(500);await pg.click('#sheet [data-a="next"]');await pg.waitForTimeout(3600);s=await st();ok(s.n===1&&s.hid,'manueller Klick auf Weiter: genau einmal, kein zweites Auslösen');
  /* Fenster mit Checkpoint ('go') und ohne Weiter: nie automatisch */
  await pg.evaluate(()=>{window.__g=0;__ae.save.opt.an=1;modal('<h2>CP</h2><div class="acts"><button class="btn" data-a="go" type="button">Weiter</button></div>',{go:()=>{window.__g++;closeModal()}})});
  await pg.waitForTimeout(3600);ok(await pg.evaluate(()=>window.__g===0&&!document.getElementById('anRow')&&!AN.active()),'Checkpoint-Fenster („go“) läuft nie automatisch weiter und hat keine Zeile');
  await pg.evaluate(()=>closeModal());
  /* Einstellungen */
  await pg.evaluate(()=>{__ae.save.opt.an=0;goView('vHome');closeModal();document.getElementById('mute').click()});await pg.waitForTimeout(300);
  const hasOpt=await pg.evaluate(()=>!!document.getElementById('oAN'));
  ok(hasOpt,'Einstellungen haben den Schalter „Nach dem Sieg automatisch weiter“');
  if(hasOpt){await pg.evaluate(()=>{const e=document.getElementById('oAN');e.checked=true;e.dispatchEvent(new Event('change'))});ok(await pg.evaluate(()=>__ae.save.opt.an)===1,'Einstellung speichert an=1');
    await pg.evaluate(()=>{const e=document.getElementById('oAN');e.checked=false;e.dispatchEvent(new Event('change'))});ok(await pg.evaluate(()=>__ae.save.opt.an)===0,'Einstellung speichert an=0');await pg.evaluate(()=>closeModal())}
  /* echter Sieg in der Story: Stufe 1 -> automatisch Stufe 2 */
  await pg.evaluate(()=>{closeModal();__ae.save.seen['r0.in']=1;__ae.save.opt.an=1;__ae.save.cleared=Math.max(__ae.save.cleared,1);startStage(1)});await pg.waitForTimeout(2500);
  await pg.evaluate(()=>{victory()});await pg.waitForTimeout(2600);
  s=await pg.evaluate(()=>({cnt:document.getElementById('anCnt')?.textContent,L:sd&&sd.L,v:view}));
  ok(/^Weiter in \d …$/.test(s.cnt||''),'echter Story-Sieg: Ergebnisfenster zeigt den Countdown ('+s.cnt+')');
  await pg.waitForTimeout(3600);
  s=await pg.evaluate(()=>({L:sd&&sd.L,v:view,hid:document.getElementById('modal').hidden,act:AN.active()}));
  ok(s.L===2&&s.v==='vBattle'&&s.hid&&!s.act,'echter Story-Sieg: nach 3 s startet automatisch Stufe 2 (L='+s.L+', Ansicht '+s.v+')');
  /* Flucht beim nächsten Kampf: Countdown darf nicht nachlaufen */
  await pg.evaluate(()=>{__ae.save.opt.an=0;bseq++;phase='idle';show('vHome')});
  ok(errs.length===0,'keine Seitenfehler ('+errs.slice(0,2).join(' | ')+')');
  await b.close();console.log(`Auto-Weiter: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER:',e.message);process.exit(1)});
