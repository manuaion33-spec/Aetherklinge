/* Test: Zerlegen (Patch 4.37): Staubwert, Rückmeldung, Massen-Zerlegen nach Seltenheit mit Schutz. Siehe CLAUDE.md §88.
   Aufruf: node tests/zerlegen.js <www> [Port]   (ohne Port: Regeln und Quelltext; mit Port: im Browser) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
const L=rd('salvage.js'),G=rd('game.js'),I=rd('index.html'),C=rd('style.css');
console.log('1) Quelltext und Regeln');
ok(!/document|window|Math\.random|Date\.now|localStorage/.test(strip(L)),'salvage.js (Regeln) ohne DOM, Zufall, Uhr, Spielstand');
ok(I.indexOf('salvage.js')>0&&I.indexOf('salvage.js')<I.indexOf('game.js'),'Ladereihenfolge: salvage.js vor game.js');
ok(!/it\.r\*it\.r\*3/.test(G)&&(G.match(/SALV\.dust\(it\)/g)||[]).length>=3,'Staubwert nur noch aus SALV.dust (Auto-Zerlegen, Einzel, Massen)');
ok(/zu '\+SALV\.dust\(it\)\+' Staub zerlegt/.test(G),'Auto-Zerlegen bei vollem Inventar nennt den Staubbetrag');
ok(/dustNote\(dv,1\)/.test(G)&&/id="dustGain"/.test(I),'Einzel-Zerlegen zeigt „+X“ neben dem Staub');
ok(/id="gBulk"/.test(I)&&/\$\('gBulk'\)\.addEventListener/.test(G),'Schaltfläche Massen-Zerlegen vorhanden');
ok(C.indexOf('.bulk{')>0&&C.indexOf('.bulk{')<C.indexOf('/* Kopfleiste der Heldenansicht (Patch 4.29)'),'CSS vor dem letzten Block');
const ctx={console,Math};vm.createContext(ctx);vm.runInContext(L+';globalThis.S=SALV',ctx);const S=ctx.S;
ok(S.dust({r:1})===3&&S.dust({r:2})===12&&S.dust({r:5})===75&&S.dust({r:7})===147&&S.dust({r:14})===588,'Staub je Teil = Seltenheit² × 3');
ok(S.dustTal({r:3})===36,'Talisman = Seltenheit² × 4');
ok(S.dust(null)===0&&S.dust({})===0&&S.dust({r:-2})===0&&S.dust({r:NaN})===0&&S.dust({r:2.9})===12,'ungültig = 0, Kommazahl wird abgerundet');
const items=[{u:1,r:1},{u:2,r:1},{u:3,r:2},{u:4,r:2},{u:5,r:5},{u:6,r:7},null,{u:7,r:1}];const worn=u=>u===4;
const g=S.groups(items,worn);
ok(JSON.stringify(g.map(x=>[x.r,x.n,x.dust]))===JSON.stringify([[7,1,147],[5,1,75],[2,1,12],[1,3,9]]),'Gruppen: absteigend, Getragenes ausgeschlossen, null ignoriert: '+JSON.stringify(g.map(x=>[x.r,x.n,x.dust])));
ok(S.pick(items,worn,{1:true,2:true}).map(x=>x.u).join()==='1,2,3,7','Auswahl nimmt nur gewählte Stufen und nie Getragenes');
ok(S.pick(items,worn,{}).length===0&&S.pick(items,worn,{1:false}).length===0,'ohne Auswahl nichts');
ok(S.total(S.pick(items,worn,{1:true,2:true}))===21,'Summe');
ok(!S.risky({1:true,2:true,4:true})&&S.risky({5:true})&&S.risky({1:true,7:true})&&!S.risky({5:false}),'Legendär+ (ab 5) gilt als riskant');
if(!PORT){console.log(`\nZerlegen (Quelltext): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const c=await b.newContext({viewport:{width:360,height:640}});const pg=await c.newPage();pg.errs=[];pg.on('pageerror',x=>pg.errs.push(x.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT);
  console.log('2) Im Spiel (360×640)');
  const setup=()=>pg.evaluate(()=>{const S=__ae.save;S.items=[];S.dust=100;const mk=(r)=>{const it=makeItem(10,r,++S.iu);S.items.push(it);return it};
    for(let i=0;i<3;i++)mk(1);const a=mk(2),w=mk(2);mk(5);mk(5);mk(7);
    const id=Object.keys(S.owned)[0];S.owned[id].eq=[w.u,null];window.WU=w.u;S.items.forEach(x=>x.u=x.u);store();goView('vGear');return{id,n:S.items.length,keys:JSON.stringify(Object.keys(S).sort())}});
  const s0=await setup();await pg.waitForTimeout(500);
  const open=async()=>{await pg.evaluate(()=>document.getElementById('gBulk').click());await pg.waitForTimeout(250)};
  const rows=()=>pg.evaluate(()=>[...document.querySelectorAll('#sheet .brow')].map(x=>({r:+x.dataset.r,t:x.textContent.replace(/\s+/g,' ').trim(),on:x.classList.contains('on')})));
  const tap=async r=>{await pg.evaluate(r=>document.querySelector(`#sheet .brow[data-r="${r}"]`).click(),r);await pg.waitForTimeout(150)};
  const st=()=>pg.evaluate(()=>({dust:__ae.save.dust,n:__ae.save.items.length,wornIn:__ae.save.items.some(x=>x.u===WU),gain:(()=>{const e=document.getElementById('dustGain');return e.hidden?'':e.textContent.trim()})()}));
  await open();let rw=await rows();
  ok(rw.map(x=>x.r).join()==='7,5,2,1','Zeilen je Seltenheit, hoch zuerst: '+rw.map(x=>x.r));
  ok(/1× · \+12/.test(rw.find(x=>x.r===2).t),'Getragenes Teil zählt nicht mit (Stufe 2: 1 frei von 2)');
  ok(rw.every(x=>!x.on),'nichts ist vorgewählt (Schutz gegen Versehen)');
  const lay=await pg.evaluate(()=>{const sh=document.getElementById('sheet').getBoundingClientRect(),go=document.querySelector('#sheet [data-a="go"]');return{w:sh.width,l:sh.left,r:sh.right,dis:go.disabled,vw:innerWidth,sum:document.querySelector('#sheet .bsum').textContent.trim()}});
  ok(lay.dis&&/Noch nichts gewählt/.test(lay.sum),'Ohne Auswahl ist „Zerlegen“ gesperrt');
  ok(lay.l>=0&&lay.r<=lay.vw,'Fenster passt in 360 Pixel Breite');
  await tap(1);rw=await rows();let sum=await pg.evaluate(()=>document.querySelector('#sheet .bsum').textContent.replace(/\s+/g,' ').trim());
  ok(rw.find(x=>x.r===1).on&&/3 Teile/.test(sum)&&/\+9 Staub/.test(sum)&&/danach 109/.test(sum),'Vorschau Stufe 1: 3 Teile, +9, danach 109 ('+sum+')');
  await pg.evaluate(()=>document.querySelector('#sheet [data-a="go"]').click());await pg.waitForTimeout(400);
  let a=await st();ok(a.dust===109&&a.n===s0.n-3&&a.wornIn,'3 Teile zerlegt, Staub 100→109, getragenes Teil bleibt ('+JSON.stringify(a)+')');
  ok(/\+9/.test(a.gain),'„+9“ neben dem Staub sichtbar ('+a.gain+')');
  ok(await pg.evaluate(()=>/Zerlegt/.test(document.getElementById('modal').textContent)&&/\+9/.test(document.getElementById('modal').textContent)),'Rückmeldungsfenster nennt Menge');
  await pg.evaluate(()=>closeModal());
  /* Schutz Legendär+ */
  await open();await tap(5);const rk=await pg.evaluate(()=>document.querySelector('#sheet .bsum').textContent);ok(/nachgefragt/.test(rk),'Hinweis: Legendär+ wird nachgefragt');
  await pg.evaluate(()=>document.querySelector('#sheet [data-a="go"]').click());await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>/Wirklich zerlegen/.test(document.getElementById('sheet').textContent)),'zweite Bestätigung erscheint');
  a=await st();ok(a.dust===109,'bis zur Bestätigung nichts passiert');
  await pg.evaluate(()=>document.querySelector('#sheet [data-a="back"]').click());await pg.waitForTimeout(250);
  rw=await rows();ok(rw.find(x=>x.r===5).on,'„Zurück“ behält die Auswahl');
  await pg.evaluate(()=>document.querySelector('#sheet [data-a="go"]').click());await pg.waitForTimeout(250);
  await pg.evaluate(()=>document.querySelector('#sheet [data-a="go2"]').click());await pg.waitForTimeout(400);
  a=await st();ok(a.dust===109+150&&a.n===s0.n-5,'2× Stufe 5 zerlegt: +150 ('+JSON.stringify(a)+')');
  await pg.evaluate(()=>closeModal());
  /* Getragenes nie */
  await open();await tap(2);await pg.evaluate(()=>document.querySelector('#sheet [data-a="go"]').click());await pg.waitForTimeout(400);
  a=await st();ok(a.wornIn&&a.dust===109+150+12&&a.n===s0.n-6,'Stufe 2: nur das freie Teil weg, getragenes bleibt ('+JSON.stringify(a)+')');
  await pg.evaluate(()=>closeModal());
  /* Rest */
  const left=await pg.evaluate(()=>__ae.save.items.map(x=>x.r).sort().join());ok(left==='2,7','übrig: das getragene Stufe-2-Teil und Stufe 7 ('+left+')');
  /* Einzel-Zerlegen: Rückmeldung */
  await pg.evaluate(()=>{const S=__ae.save;const it=makeItem(10,3,++S.iu);S.items.push(it);window.SU=it.u;renderGear()});await pg.waitForTimeout(200);
  await pg.evaluate(()=>document.querySelector(`#igrid [data-u="${SU}"]`).click());await pg.waitForTimeout(250);
  const btn=await pg.evaluate(()=>document.querySelector('#sheet [data-a="sal"]').textContent.trim());ok(/\+27 Staub/.test(btn),'Einzel-Fenster zeigt +27 Staub (3²×3): '+btn);
  await pg.evaluate(()=>document.querySelector('#sheet [data-a="sal"]').click());await pg.waitForTimeout(300);
  a=await st();ok(a.dust===109+150+12+27&&/\+27/.test(a.gain),'Einzel-Zerlegen: Gutschrift = Anzeige, „+27“ sichtbar ('+a.dust+', '+a.gain+')');
  const k1=await pg.evaluate(()=>JSON.stringify(Object.keys(__ae.save).sort()));ok(k1===s0.keys,'keine neuen Felder im Spielstand');
  ok(pg.errs.length===0,'keine Konsolenfehler'+(pg.errs.length?': '+pg.errs.slice(0,3).join(' | '):''));
  await b.close();console.log(`\nZerlegen: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
