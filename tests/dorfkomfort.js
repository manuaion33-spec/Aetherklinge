/* Test: Dorf-Komfort (Patch 4.36): „Alles einsammeln“, Reihenfolge der Leiste, „bereit: X“ am Gebäude. Siehe CLAUDE.md §87.
   Aufruf: node tests/dorfkomfort.js <www> [Port] */
const fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const M=rd('meta.js'),V=rd('villagefx.js'),C=rd('style.css');
console.log('1) Quelltext');
ok(/function collectAll\(\)\{[^]*?collect\(B\.k\)/.test(M)&&/function vilReady\(\)/.test(M),'Alles einsammeln ruft die vorhandene collect(k) je Gebäude auf');
ok(/<i class="gem"><\/i>\$\{fmt\(save\.gems\)\}<\/span><span><i class="coin"><\/i>\$\{fmt\(save\.gold\)\}/.test(M),'Leiste: Juwelen, dann Gold, dann Essenzen und Staub');
ok(M.indexOf('class="gem"')<M.indexOf('class="coin"',M.indexOf("$('vilBar').innerHTML")),'Reihenfolge im Quelltext: Juwelen vor Gold');
ok(/data-a="all"/.test(M)&&/\$\('vilBar'\)\.addEventListener\('click'/.test(M),'Ein Zuhörer an der Leiste (kein neuer je Neuaufbau)');
ok(!/save\.vil\.(all|ready|alles)/.test(M)&&!/vil\.\w+=\{/.test(M.slice(M.indexOf('function collectAll'),M.indexOf('function collectAll')+400)),'kein neues Feld in save.vil');
ok(/RLAB\[i\]=q>=1\?'bereit: '/.test(V)&&/if\(RDYN\[i\]!==q\)/.test(V),'„bereit: X“ wird nur bei geänderter Menge neu gebaut (keine Zeichenkette je Bild)');
ok(/RLAB\[i\]\)\{const o=L\.r\[i\];[^}]*c\.(strokeText|fillText)\(RLAB\[i\],o\.lx,o\.ly\+1\d(\.\d)?\)/.test(V),'„bereit: X“ unter dem Namen gezeichnet (seit §102 als Plakette)');
ok(/\.vilbar \.vcol\{/.test(C),'Stil der Schaltfläche vorhanden');
ok(C.indexOf('.vilbar .vcol')<C.indexOf('/* Kopfleiste der Heldenansicht (Patch 4.29)'),'CSS vor dem letzten Block (Kopfleisten-Regel bleibt zuletzt)');
if(!PORT){console.log(`\nDorf-Komfort (Quelltext): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const c=await b.newContext({viewport:{width:360,height:640}});const pg=await c.newPage();pg.errs=[];pg.on('pageerror',x=>pg.errs.push(x.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT);
  console.log('2) Im Spiel (360×640)');
  await pg.evaluate(()=>{const S=__ae.save;S.vil.mine=3;S.vil.tower=4;S.vil.vault=5;S.vil.hall=2;const n=Date.now();for(const k of['mine','tower','vault','hall'])S.vil.t[k]=n-5*3.6e6;S.dust=7;S.gems=100;S.gold=1000;goView('vVil')});await pg.waitForTimeout(1200);
  const keys0=await pg.evaluate(()=>{const v=__ae.save.vil;return JSON.stringify(Object.keys(v).sort())+JSON.stringify(Object.keys(v.t).sort())});   /* nach dem ersten Dorf-Aufbau (renderVil legt die Zeitstempel an, wie bisher) */
  let r=await pg.evaluate(()=>{const bar=document.getElementById('vilBar'),sp=[...bar.querySelectorAll('span')].map(x=>x.innerHTML.includes('class="gem"')?'gem':x.innerHTML.includes('class="coin"')?'coin':x.textContent.startsWith('Staub')?'dust':'ess'),btn=bar.querySelector('.vcol'),rc=bar.getBoundingClientRect(),nav=document.querySelector('.nav').getBoundingClientRect();
    return{sp,btn:btn&&btn.textContent.trim(),dis:btn&&btn.disabled,bot:rc.bottom,navTop:nav.top,w:rc.width,sw:bar.scrollWidth,ready:vilReady(),badge:document.querySelector('.nav [data-v="vVil"]').dataset.badge}});
  ok(r.sp[0]==='gem'&&r.sp[1]==='coin'&&r.sp[2]==='ess'&&r.sp[r.sp.length-1]==='dust','Reihenfolge in der Leiste: '+r.sp.join(','));
  ok(r.ready===4&&/Alles einsammeln \(4\)/.test(r.btn)&&!r.dis,'Schaltfläche zeigt 4 bereite Gebäude ('+r.btn+')');
  ok(r.badge==='!','Tab-Abzeichen „!“ solange etwas bereit ist');
  ok(r.bot<=r.navTop+1&&r.sw<=r.w+1,'Leiste überlappt die untere Navigation nicht und läuft nicht über ('+Math.round(r.bot)+' ≤ '+Math.round(r.navTop)+')');
  const before=await pg.evaluate(()=>{const S=__ae.save;return{g:S.gems,gold:S.gold,ess:Object.values(S.ess).reduce((a,b)=>a+b,0),m:S.mis&&S.mis.p?JSON.stringify(S.mis.p):''}});
  await pg.evaluate(()=>document.querySelector('#vilBar .vcol').click());await pg.waitForTimeout(500);
  const after=await pg.evaluate(()=>{const S=__ae.save;return{g:S.gems,gold:S.gold,ess:Object.values(S.ess).reduce((a,b)=>a+b,0),ready:vilReady(),modal:!document.getElementById('modal').hidden,txt:document.getElementById('modal').textContent,btn:document.querySelector('#vilBar .vcol').textContent.trim(),dis:document.querySelector('#vilBar .vcol').disabled,badge:document.querySelector('.nav [data-v="vVil"]').dataset.badge,keys:JSON.stringify(Object.keys(S.vil).sort())+JSON.stringify(Object.keys(S.vil.t).sort())}});
  ok(after.g>before.g&&after.gold>before.gold&&after.ess>before.ess,'Juwelen, Gold und Essenzen steigen ('+before.g+'→'+after.g+', '+before.gold+'→'+after.gold+', '+before.ess+'→'+after.ess+')');
  ok(after.ready===0&&after.dis&&after.btn==='Alles einsammeln','danach nichts mehr bereit, Schaltfläche gesperrt');
  ok(after.badge==='','Tab-Abzeichen verschwindet ('+after.badge+')');
  ok(after.modal&&/Alles eingesammelt/.test(after.txt)&&/Juwelen/.test(after.txt),'Rückmeldung nennt die Mengen');
  ok(after.keys===keys0,'save.vil unverändert in seinen Feldern (abwärtskompatibel)');
  await pg.evaluate(()=>closeModal());
  /* zweites Antippen ohne Bereites tut nichts */
  const g2=await pg.evaluate(()=>{const g=__ae.save.gems;document.querySelector('#vilBar .vcol').click();return g===__ae.save.gems&&document.getElementById('modal').hidden});ok(g2,'gesperrte Schaltfläche tut nichts');
  /* einzelnes Gebäude bleibt bedienbar */
  await pg.evaluate(()=>{const S=__ae.save;S.vil.t.vault=Date.now()-3*3.6e6;renderVil();openBuilding('vault')});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>/bereit/.test(document.getElementById('modal').textContent)&&!!document.querySelector('#modal [data-a="col"]')),'Einzel-Fenster eines Gebäudes bleibt (Einsammeln, Ausbauen)');
  await pg.evaluate(()=>closeModal());
  /* Beschriftung im Bild: Text bei Bereitem */
  const lab=await pg.evaluate(()=>{const S=__ae.save;S.vil.t.mine=Date.now()-6*3.6e6;S.vil.t.vault=Date.now()-6*3.6e6;renderVil();return typeof VILFX!=='undefined'});
  ok(lab,'Dorf-Zeichnung vorhanden');await pg.waitForTimeout(1200);
  ok(pg.errs.length===0,'keine Konsolenfehler'+(pg.errs.length?': '+pg.errs.slice(0,3).join(' | '):''));
  await b.close();console.log(`\nDorf-Komfort: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
