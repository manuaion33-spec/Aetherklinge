/* Tests für die einheitlichen Slot-Karten, den „undefined“-Fehler und das Set-Fenster (Patch 4.32, CLAUDE.md §82).
   Aufruf: node tests/slotkarten.js <www> [Port]
   Ohne Port: Namen aller Teile (Stufe 1–14, alle Arten), Namens-Reparatur, Wochenfest-Teile der Stufe 6/7, Quelltext.
   Mit Port (Server auf <www>, Playwright): alter Spielstand mit kaputten Namen, Karten mehrerer Helden (gleicher Aufbau, nie „undefined“),
   Set-Karte in drei Zuständen, Set-Fenster (Inhalt, 360×640, ändert nichts), Talisman-Karte, Ausrüstungsplätze weiter bedienbar. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const raw=f=>fs.readFileSync(path.join(W,f),'utf8'),src=f=>raw(f).replace(/\/\*[\s\S]*?\*\//g,'');
const ctx={};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','relics.js','gear.js'])vm.runInContext(raw(f)+'\n',ctx,{filename:f});
vm.runInContext('this.GEAR=GEAR;this.ITEMS=ITEMS;this.makeItem=makeItem;this.itemName=itemName;this.itemName0=itemName0;this.IPRE=IPRE',ctx);
const G=ctx.GEAR,I=ctx.ITEMS,BAD=/\b(undefined|null|NaN)\b/;

/* ── 1. Namen ── */
console.log('1) Namen aller Teile');
{const old=Object.keys(I).filter(k=>!I[k].g);let allOk=true,cnt=0,low=0,hi=0,det='';
 for(let r=1;r<=14;r++)for(const t of old){const nm=ctx.itemName0(t,r);cnt++;if(typeof nm!=='string'||!nm.trim()||BAD.test(nm)){allOk=false;det+=` ${t}${r}:${nm}`}}
 ok(allOk&&cnt===old.length*14,`itemName0: alle alten Teil-Arten × Stufe 1–14 haben einen sauberen Namen (${cnt})${det}`);
 ok(ctx.itemName0('def',1)==='Schlichter Panzerplatte'&&ctx.itemName0('atk',5)==='Legendärer Ring der Kraft','Stufe 1–5: Namen wie bisher (IPRE), unverändert');
 ok(ctx.itemName0('def',6)==='Mythische Panzerplatte'&&ctx.itemName0('def',7)==='Göttliche Panzerplatte'&&ctx.itemName0('atk',6)==='Mythischer Ring der Kraft','Stufe 6 und 7: Namen aus der Stufen-Tabelle mit richtiger Endung (Panzerplatte → -e, Ring → -er)');
 ok(ctx.IPRE.length===5,'IPRE hat weiterhin genau fünf Einträge (der Fehler lag am Zugriff darüber hinaus)');
 let mk=true,mkd='';for(let r=1;r<=14;r++)for(let k=0;k<40;k++){const it=ctx.makeItem(60,r,1);if(!it.n||BAD.test(it.n)||!ctx.ITEMS[it.t]||!Number.isFinite(it.v)){mk=false;mkd+=` r${r}:${it.n}`}}
 ok(mk,'makeItem: Teile der Stufe 1–14 haben nie einen kaputten Namen oder Wert'+mkd);
 ok(ctx.makeItem(80,6,0).n.length>8&&ctx.makeItem(80,7,0).n.length>8,'Wochenfest „Extrem“ (Stufe 6) und „Ultra“ (Stufe 7) liefern Teile mit richtigem Namen')}
console.log('2) Namens-Reparatur');
{const mk=(n,t='def',r=7)=>({u:1,t,r,L:50,v:30,n});
 const bads=['undefined Panzerplatte','null Ring','NaN Amulett','',' ',null,undefined,42,{},'Undefined?'];
 const items=bads.map((b,i)=>{const x=mk(b);x.u=i+1;return x});
 const out=ctx.GEAR.migrate(JSON.parse(JSON.stringify(items.map(x=>({...x,n:x.n===undefined?undefined:x.n})))));
 ok(out.length===items.length&&out.every(x=>typeof x.n==='string'&&x.n.trim()&&!BAD.test(x.n)),'migrate: kaputte Namen (undefined, null, NaN, leer, Zahl, Objekt, fehlend) werden aus der Stufen-Tabelle ersetzt');
 ok(out.filter(x=>x.n==='Göttliche Panzerplatte').length>=8,'migrate: der ersetzte Name ist der richtige („Göttliche Panzerplatte“)');
 const good=ctx.GEAR.migrate([{u:5,t:'atk',r:3,L:10,v:9,n:'Feiner Ring der Kraft'},{u:6,t:'hp',r:2,L:5,v:9,n:'Mein eigener Name'}]);
 ok(good[0].n==='Feiner Ring der Kraft'&&good[1].n==='Mein eigener Name','migrate: gute Namen bleiben unverändert');
 ok(ctx.GEAR.migrate([{u:1,t:'gibtsnicht',r:1,L:1,v:1,n:'x'}]).length===0,'migrate: Teile mit unbekannter Art werden weiterhin verworfen');
 const e=ctx.GEAR.migrate([{u:1,t:'elem',r:5,L:9,v:9,n:'undefined Siegel',el:'frost'}]);ok(/Frost|frost/i.test(e[0].n)&&!BAD.test(e[0].n),'migrate: Element-Siegel bekommt den Namen mit seinem Element zurück ('+e[0].n+')');
 const n1=ctx.itemName({n:'undefined Panzerplatte',t:'def',r:7,u:1}),n2=ctx.itemName({n:'Gut',t:'def',r:2}),n3=ctx.itemName({n:null,t:'atk',r:5}),n4=ctx.itemName(null),n5=ctx.itemName({t:'nix',r:1});
 ok(n1==='Göttliche Panzerplatte'&&n2==='Gut'&&n3==='Legendärer Ring der Kraft'&&n4==='Ausrüstung'&&n5==='Ausrüstung','itemName: Anzeigename mit Ersatz (kaputt → Tabelle, gut → unverändert, kein Teil → „Ausrüstung“)');
 const j=JSON.stringify(ctx.GEAR.migrate(JSON.parse(JSON.stringify(out))));ok(j===JSON.stringify(out),'migrate ist idempotent (zweiter Durchlauf ändert nichts)')}

/* ── 3. Quelltext ── */
console.log('3) Quelltext');
const game=src('game.js'),meta=src('meta.js'),w3=src('world3.js'),css=raw('style.css'),data=src('data.js');
ok(!/esc\(it\.n\)|esc\(cur\.n\)/.test(game),'game.js: kein Teilname mehr ungeprüft (alle über itemName)');
ok((game.match(/itemName\(/g)||[]).length>=7,'game.js: itemName wird an allen Anzeigestellen benutzt');
ok(!/IPRE\[r-1\]/.test(data.replace(/function itemName0[\s\S]*?\n/,'')),'data.js: kein ungeschützter Zugriff IPRE[r-1] mehr außerhalb der Namensfunktion');
{const pill=(game+'\n'+meta+'\n'+w3).replace(/function pillHTML[\s\S]*?\n(?=const itemRow)/,'');
 ok(!/class="pill[ "]/.test(pill),'alle Karten der linken Spalte kommen aus pillHTML (kein eigenes class="pill"-HTML in game.js, meta.js, world3.js)')}
ok(/pillHTML\(\{tag:'div',col:E\.c/.test(game)&&/pillHTML\(\{tag:'div',col:'#c58cff'/.test(game)&&/pillHTML\(\{attrs:'data-tal/.test(meta)&&/pillHTML\(\{cls:'setp'/.test(w3),'Waffe, Erwachen, Talisman und Set laufen durch pillHTML');
ok(/\$\('dSide'\)\.addEventListener\('click',e=>\{[^}]*\[data-set\][^}]*openSetInfo/.test(game),'Klick auf die Set-Karte öffnet das Set-Fenster');
ok(/function setInfo\(id\)/.test(w3)&&/function openSetInfo\(h\)/.test(w3)&&/function setTxt\(/.test(w3),'world3.js: Auskunft (setInfo), Text (setTxt) und Fenster (openSetInfo) getrennt');
{const si=w3.slice(w3.indexOf('function setInfo'),w3.indexOf('function setPill'));ok(!/document|innerHTML|modal\(|\$\(/.test(si),'setInfo ist reine Logik ohne DOM und ohne Fenster')}
ok(/\.setnow\{/.test(css)&&/\.setrow\.on\{/.test(css)&&/\.setrule\{/.test(css),'CSS für das Set-Fenster vorhanden');
ok(!fs.readdirSync(path.join(W,'img')).some(f=>/setinfo|setfenster/i.test(f)),'keine neuen Bilder in www/img');

if(!PORT){console.log(`\nSlot-Karten (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ── Browser ── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  let pg=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();pg.errs=[];const hook=p=>p.on('pageerror',x=>p.errs.push(x.message+' @'+String(x.stack||'').split('\n').slice(1,2).join(' ').trim()));hook(pg);
  const prep=async()=>{await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
    await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT)};
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await prep();
  console.log('4) Alter Spielstand mit kaputten Namen');
  await pg.evaluate(t=>{const S=JSON.parse(JSON.stringify(__ae.save)),ids=HEROES.filter(h=>!(typeof SND!=='undefined'&&SND.isSonder(h))).slice(0,6).map(h=>h.id);
    ids.forEach(id=>{S.owned[id]=S.owned[id]||{lv:5,xp:0,aw:0,at:++S.n}});
    const mk=(ty,r,n,s)=>{const x=GEAR.make(ty,r,50,++S.iu);x.n=n;if(s!=null)x.s=s;S.items.push(x);return x.u};
    const bad=mk('def',7,'undefined Panzerplatte',2),bad2=mk('atk',6,null,3),bad3=mk('hp',5,'',0),ok1=mk('crit',4,'Prächtige Falkenfeder',0),ok2=mk('gauge',3,'Feiner Aetherkristall',0),ok3=mk('atk',2,'Solider Ring der Kraft',0),ok4=mk('hp',2,'Solides Amulett des Lebens',0),ok5=mk('hp',5,'Legendäres Amulett des Lebens',0);
    S.owned[ids[0]].eq=[ok3,ok4,bad,bad2,null];       /* Platz 3 und 4 kaputt (wie bei Gorm) */
    S.owned[ids[1]].eq=[ok1,null];                 /* alter Stand mit zwei Plätzen */
    S.owned[ids[2]].eq=[null,null,null,null,null];     /* leer */
    S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;
    window.__T={ids,bad,bad2,bad3,ok1,ok2,ok3,ok4,ok5};window.__SJ=JSON.stringify(S)},TUT);
  const T=await pg.evaluate(()=>window.__T),SJ=await pg.evaluate(()=>window.__SJ),SK=await pg.evaluate(()=>SKEY);await pg.close();
  const c2=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1});await c2.addInitScript(([k,v])=>{try{if(!localStorage.getItem(k))localStorage.setItem(k,v)}catch(e){}},[SK,SJ]);
  pg=await c2.newPage();pg.errs=[];hook(pg);await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await prep();
  const nm=await pg.evaluate(T=>[T.bad,T.bad2,T.bad3].map(u=>__ae.save.items.find(x=>x.u===u).n),T);
  ok(nm.every(x=>typeof x==='string'&&x.trim()&&!BAD.test(x)),'beim Laden werden kaputte Namen im Spielstand repariert: '+nm.join(' | '));
  ok(nm[0]==='Göttliche Panzerplatte'&&nm[1]==='Mythischer Ring der Kraft','Reparatur ergibt die richtigen Namen (Stufe 7 Panzerplatte, Stufe 6 Ring der Kraft)');
  ok(await pg.evaluate(T=>__ae.save.items.find(x=>x.u===T.ok3).n==='Solider Ring der Kraft'&&__ae.save.items.find(x=>x.u===T.ok1).n==='Prächtige Falkenfeder',T),'gute Namen bleiben unverändert');
  /* Anzeige selbst ist auch ohne Reparatur sauber (Ersatz in itemName) */
  await pg.evaluate(T=>{__ae.save.items.find(x=>x.u===T.bad).n='undefined Panzerplatte';__ae.save.items.find(x=>x.u===T.bad2).n=null},T);

  console.log('5) Karten mehrerer Helden');
  const CARDS=()=>pg.evaluate(()=>[...document.querySelectorAll('#dSide>*')].map(e=>{const ch=[...e.children].map(c=>c.tagName.toLowerCase()),sp=e.querySelector('span');return{cls:e.className,tag:e.tagName,txt:e.textContent.replace(/\s+/g,' ').trim(),ch:ch.join(','),b:e.querySelector('b')?e.querySelector('b').textContent:null,sm:e.querySelector('small')?e.querySelector('small').textContent:null,sp:!!sp,set:e.dataset.set==='1',eq:e.dataset.eq,tal:e.dataset.tal==='1',h:e.getBoundingClientRect().height}}));
  const shapes=new Set(),rows=[];
  for(let k=0;k<6;k++){await pg.evaluate(([T,k])=>{closeModal();openDetail(HEROES[T.ids[k]])},[T,k]);await pg.waitForTimeout(600);const c=await CARDS();rows.push(c);
    ok(c.length===9,`Held ${k+1}: neun Karten (Waffe, 5 Ausrüstungsplätze, Set, Talisman, Erwachen)`);
    ok(c.every(x=>!BAD.test(x.txt)),`Held ${k+1}: nirgends „undefined“, „null“ oder „NaN“ ${c.filter(x=>BAD.test(x.txt)).map(x=>x.txt).join(' / ')}`);
    ok(c.every(x=>x.sp&&x.b&&x.b.trim().length>0&&x.b!=='–'),`Held ${k+1}: jede Karte hat einen Titel`);
    for(const x of c)shapes.add(x.ch.replace(/,em$/,'').replace(/^img/,'i'))}
  ok(shapes.size===1&&[...shapes][0]==='i,span','alle Karten aller Helden haben denselben Aufbau (Badge/Bild, Text) '+[...shapes].join(' | '));
  {const c=rows[0];ok(/Panzerplatte/.test(c[3].b)&&/Göttliche/.test(c[3].b)&&c[4].b==='Mythischer Ring der Kraft'||/Ring der Kraft/.test(c[4].b),'Gorm-Fall: Platz 3 und 4 zeigen saubere Namen ('+c[3].b+' / '+c[4].b+')');
   ok(c[5].b==='Apex-Platz'&&c[5].sm==='Nur Stufe 14','leerer Apex-Platz: Titel und Hinweis');
   ok(rows[2].slice(1,6).every((x,i)=>x.b===['Ausrüstung 1','Ausrüstung 2','Ausrüstung 3','Ausrüstung 4','Apex-Platz'][i]&&(x.sm==='Leer'||x.sm==='Nur Stufe 14')),'leerer Held: alle fünf Plätze mit Platzname und „Leer“ bzw. „Nur Stufe 14“');
   ok(rows.every(c=>c[7].b==='Talisman'||c[7].tal)&&rows.every(c=>c[7].tal),'Talisman-Karte bei allen Helden vorhanden und klickbar')}
  /* alte Ausrüstungs-Pillen: Schema unverändert für Plätze mit Teil */
  ok(rows[1][1].b==='Prächtige Falkenfeder'&&/Krit/.test(rows[1][1].sm),'Platz 1 mit Teil: Name und Wirkung ('+rows[1][1].b+' · '+rows[1][1].sm+')');

  console.log('6) Set-Karte in drei Zuständen');
  const setCard=()=>pg.evaluate(()=>{const e=document.querySelector('#dSide [data-set]');return e?{b:e.querySelector('b').textContent,sm:e.querySelector('small').textContent,tag:e.tagName,cls:e.className,col:getComputedStyle(e).getPropertyValue('--ec').trim()}:null});
  const setup=async(a,bq,tal)=>{await pg.evaluate(([T,a,bq,tal])=>{const S=__ae.save,o=S.owned[T.ids[3]],f=u=>{const x=S.items.find(i=>i.u===u);return x};closeModal();
      const mk=(ty,r,s)=>{const x=GEAR.make(ty,r,50,++S.iu);x.s=s;S.items.push(x);return x.u};
      o.eq=[a==null?null:mk('atk',5,a),bq==null?null:mk('hp',5,bq),null,null,null];if(tal){const t=S.tals.find(x=>x.u===o.tal)||null;if(!t){const nt={u:++S.iu,e:'guard',v:10,r:3};(S.tals=S.tals||[]).push(nt);o.tal=nt.u}}else o.tal=null;
      openDetail(HEROES[T.ids[3]])},[T,a,bq,tal]);await pg.waitForTimeout(600);return setCard()};
  let sc=await setup(null,null,false);ok(sc&&sc.tag==='BUTTON'&&sc.b==='Set'&&sc.sm==='Platz 1 + 2 füllen','ohne Teile: Karte „Set · Platz 1 + 2 füllen“ ist trotzdem da und ein Button');
  sc=await setup(0,2,false);ok(sc.b==='Kein Set'&&/Drachenhort \+ Bollwerk/.test(sc.sm),'zwei verschiedene Sets: „Kein Set“ mit beiden Namen ('+sc.sm+')');
  sc=await setup(1,1,false);ok(sc.b==='Set: Lebensquell'&&sc.sm==='HP +10 %','gleiches Set: „Set: Lebensquell · HP +10 %“');
  sc=await setup(1,1,true);ok(sc.b==='Set: Lebensquell'&&sc.sm==='HP +15 % · Resonanz','mit Talisman: Resonanz ×1,5 („HP +15 % · Resonanz“)');
  ok((await CARDS()).length===9,'neun Karten auch mit aktivem Set');

  console.log('7) Set-Fenster');
  const before=await pg.evaluate(()=>JSON.stringify(__ae.save.owned));
  await pg.click('#dSide [data-set]');await pg.waitForTimeout(300);
  const sw=await pg.evaluate(()=>{const m=document.getElementById('modal'),box=m.querySelector('.sheet,.mbox,.mcard')||m.firstElementChild,r=(box||m).getBoundingClientRect();const cl=m.querySelector('[data-a="x"]').getBoundingClientRect();
    return{vis:!m.hidden,txt:m.textContent,h:r.height,top:r.top,bottom:r.bottom,closeBottom:cl.bottom,closeTop:cl.top,rows:m.querySelectorAll('.setrow').length,on:m.querySelectorAll('.setrow.on').length,slots:m.querySelectorAll('.setslots li').length,vh:innerHeight,vw:innerWidth,l:r.left,rr:r.right}});
  ok(sw.vis&&/Set-Boni/.test(sw.txt),'Klick auf die Set-Karte öffnet das Fenster „Set-Boni“');
  ok(/Aktiv: Lebensquell/.test(sw.txt)&&/HP \+15 %/.test(sw.txt)&&/Resonanz/.test(sw.txt),'Fenster nennt den aktiven Set-Bonus inklusive Resonanz');
  ok(sw.rows===6&&sw.on===1,'alle sechs Sets sind aufgelistet, genau eines ist als aktiv markiert');
  ok(sw.slots===2&&/Ausrüstung 1/.test(sw.txt)&&/Ausrüstung 2/.test(sw.txt),'Fenster zeigt die Teile auf Ausrüstung 1 und 2 mit ihrem Set');
  ok(/Ausrüstung 3, 4 und der Apex-Platz zählen nur für die Werte/.test(sw.txt)&&/Voraussetzung|Gehören die Teile/.test(sw.txt),'Fenster erklärt die Regel (Platz 1 + 2, Talisman ×1,5, Platz 3/4/Apex zählen nicht)');
  ok(sw.closeBottom<=sw.vh&&sw.closeTop>=0&&sw.l>=0&&sw.rr<=sw.vw,`360×640: das Fenster samt „Schließen“ liegt im Bild (Knopf bis ${Math.round(sw.closeBottom)} von ${sw.vh})`);
  ok(!BAD.test(sw.txt),'Fenster ohne „undefined“');
  await pg.click('#modal [data-a="x"]');await pg.waitForTimeout(250);
  ok(await pg.evaluate(()=>document.getElementById('modal').hidden),'„Schließen“ schließt das Fenster');
  ok(await pg.evaluate(()=>JSON.stringify(__ae.save.owned))===before,'Das Set-Fenster ändert nichts am Spielstand (Helden, Ausrüstung unverändert)');
  /* Zustände im Fenster */
  for(const [a,bq,tal,rx] of [[null,null,false,/Kein Set aktiv[\s\S]*Lege auf Ausrüstung 1 und 2/],[0,2,false,/Kein Set aktiv[\s\S]*verschiedenen Sets/],[1,1,false,/Aktiv: Lebensquell/]]){
    await setup(a,bq,tal);await pg.click('#dSide [data-set]');await pg.waitForTimeout(250);
    ok(await pg.evaluate(rx=>new RegExp(rx.s).test(document.getElementById('modal').textContent),{s:rx.source}),'Fenster-Zustand: '+rx.source.slice(0,40));await pg.evaluate(()=>closeModal())}
  /* Mit Teil auf Platz 3 + 4: zählt nicht fürs Set */
  await pg.evaluate(T=>{const S=__ae.save,o=S.owned[T.ids[3]];closeModal();const mk=(ty,r,s)=>{const x=GEAR.make(ty,r,50,++S.iu);x.s=s;S.items.push(x);return x.u};o.eq=[mk('atk',5,0),mk('hp',5,2),mk('def',5,2),mk('crit',5,2),null];o.tal=null;openDetail(HEROES[T.ids[3]])},T);await pg.waitForTimeout(500);
  ok((await setCard()).b==='Kein Set','zwei gleiche Teile auf Platz 3 und 4 aktivieren kein Set (nur Platz 1 + 2 zählen)');
  await pg.click('#dSide [data-set]');await pg.waitForTimeout(250);ok(await pg.evaluate(()=>/Bei .* liegen dort 2 Teile/.test(document.getElementById('modal').textContent)),'Fenster weist darauf hin, dass die Teile auf Platz 3 und 4 nur für die Werte zählen');await pg.evaluate(()=>closeModal());

  console.log('8) Andere Karten bleiben bedienbar');
  await pg.click('#dSide [data-tal]');await pg.waitForTimeout(250);ok(await pg.evaluate(()=>/Talisman/.test(document.getElementById('modal').textContent)&&!document.getElementById('modal').hidden),'Talisman-Karte öffnet weiter ihre Auswahl');await pg.evaluate(()=>closeModal());
  for(const i of [0,1,2,3,4]){await pg.click('#dSide [data-eq="'+i+'"]');await pg.waitForTimeout(200);ok(await pg.evaluate(i=>!document.getElementById('modal').hidden&&document.getElementById('modal').textContent.indexOf(GEAR.SLOTS[i].n)>=0,i),`${['Ausrüstung 1','Ausrüstung 2','Ausrüstung 3','Ausrüstung 4','Apex-Platz'][i]}: Auswahl öffnet weiter`);await pg.evaluate(()=>closeModal())}
  /* Auswahl-Liste und Beute-Anzeige ohne „undefined“ */
  await pg.click('#dSide [data-eq="2"]');await pg.waitForTimeout(250);ok(await pg.evaluate(()=>!/\b(undefined|null|NaN)\b/.test(document.getElementById('modal').textContent)),'Auswahlliste für Platz 3: ohne „undefined“ (kaputte Namen in der Liste ersetzt)');await pg.evaluate(()=>closeModal());
  const pv=await pg.evaluate(()=>{const o={title:undefined,sub:'undefined',ic:null};const h=pillHTML(o);return{h,t:txt(undefined,'x'),t2:txt('null','y'),t3:txt('NaN %','z'),t4:txt('Gut','q'),t5:txt('  ','r')}});
  ok(/<b>–<\/b>/.test(pv.h)&&/<small><\/small>/.test(pv.h)&&pv.t==='x'&&pv.t2==='y'&&pv.t3==='z'&&pv.t4==='Gut'&&pv.t5==='r','pillHTML/txt: fehlende oder „undefined“-Texte werden durch Ersatztexte ersetzt');
  await pg.evaluate(()=>{show('vGear');renderGear()});await pg.waitForTimeout(300);
  ok(await pg.evaluate(()=>![...document.querySelectorAll('#igrid .tile')].some(e=>/\b(undefined|null|NaN)\b/.test(e.title+e.textContent))),'Schmiede-Ansicht: keine Kachel mit „undefined“');
  ok(pg.errs.length===0,'keine Konsolenfehler im Browser'+(pg.errs.length?': '+pg.errs.slice(0,3).join(' | '):''));
  await b.close();
  console.log(`\nSlot-Karten: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
