/* Tests für den Skill-Effekt „Blitzruf“ (Thorvald, Ultra/Kunst), rein optisch. Siehe CLAUDE.md §28.
   Aufruf: node tests/blitzruf.js <www> [Port]   (ohne Port: Quelltext; mit Port: Effekt im echten Kampf) */
const fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const S=fs.readFileSync(path.join(dir,'skillfx.js'),'utf8');
const fn=(name)=>{const i=S.indexOf('function '+name);if(i<0)return'';let d=0,j=S.indexOf('{',i);const k0=j;for(;j<S.length;j++){if(S[j]==='{')d++;else if(S[j]==='}'){d--;if(!d)break}}return S.slice(k0,j+1)};
ok(/const BLITZRUF=Object\.freeze\(\{4:/.test(S),'BLITZRUF ist eingefroren und nennt Thorvald (id 4)');
ok(/\bBR=Object\.freeze\(/.test(S),'Zahlen stehen in der Konfiguration BR');
ok(!/function boltPath/.test(S),'alte starre Zackenbahn ist entfernt (Blitze kommen aus bolt.js)');ok(/BOLT\.gen\(/.test(fn('callStorm'))&&/BOLT\.show\(/.test(fn('drawCall')),'Blitzruf nutzt die organische Blitz-Engine (erzeugen beim Start, zeigen im Bild)');
for(const f of['drawCall']){const b=fn(f);ok(b.length>50,f+' vorhanden');ok(!/Math\.random|\bR\(\)/.test(b),f+': keine Zufallswerte (Bahn ist fest, Zeichnen gleich bei jedem Bild)')}
{const b=fn('drawCall');ok(!/new Array|\.map\(|\.filter\(|\.slice\(|\{\.\.\./.test(b),'drawCall: keine Listen im Bild');ok(/GQ>=2/.test(b),'drawCall: sparsame Stufe lässt Wolken, Funken und Aufblitzen weg');
  ok(/fu<BR\.flash/.test(b),'Aufblitzen ist zeitlich begrenzt (kein hängendes Weiß)')}
{const b=fn('callStorm');ok(/i<BR\.max/.test(b),'höchstens BR.max Ziele');ok(/fx\.push\(\{k:'sx_call'/.test(b)&&/d:BR\.d/.test(b),'Effekt hat eine feste Dauer (wird vom Bild-Ablauf entfernt)');ok(!/heroAct|dmg|hp-=|\.hp\s*=/.test(b),'keine Kampfwerte im Effekt')}
ok(/else if\(f\.k==='sx_call'\)\{drawCall\(c,f,W,H\)\}/.test(S),'drawFx zeichnet sx_call');
ok(/if\(BLITZRUF\[h\.id\]&&!healSide\)callStorm\(h,T,hp,E\)/.test(S),'main() startet ihn nur für Blitzruf-Helden und nicht bei Heilung/Stärkung');
if(PORT){(async()=>{
  const {chromium,devices}=require('playwright');const b=await chromium.launch(),pg=await(await b.newContext({...devices['Pixel 7']})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.clock.install();await pg.goto('http://localhost:'+PORT+'/index.html');await pg.clock.runFor(1200);await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.clock.runFor(1500);
  await pg.evaluate(()=>{const S=__ae.save;S.owned[4]={lv:60,xp:0,aw:0,at:1,ev:5,kl:3,eq:[]};S.team=[4,1,2,3,5,6];S.cleared=60;S.tut={map:1,tap:1,art:1,target:1,auto:1,summon:1,team:1,adv:1,vil:1,detail:1,intent:1};S.seen.intro=1});
  await pg.reload();await pg.clock.runFor(1500);await pg.evaluate(()=>{try{endStory()}catch(e){}try{closeModal()}catch(e){}__ae.startStage(30)});await pg.clock.runFor(2500);
  const r=await pg.evaluate(async()=>{const hs=__ae.heroes,th=hs.find(x=>x.id===4),o=hs.find(x=>x.id!==4);const cnt=()=>fx.filter(f=>f.k==='sx_call').length,hp0=hs.map(h=>h.hp).join();
    SKX.begin(o,'ult','x');SKX.main(o,null);const a0=cnt();SKX.end();SKX.reset();
    SKX.begin(th,'heal','x');SKX.main(th,null);const a1=cnt();SKX.end();SKX.reset();
    SKX.begin(th,'ult','x');SKX.main(th,null);const a2=cnt(),tg=fx.find(f=>f.k==='sx_call').tg.length;return{a0,a1,a2,tg,al:foes.filter(x=>!x.dead).length,hpSame:hp0===hs.map(h=>h.hp).join()}});
  ok(r.a0===0,'andere Helden lösen den Blitzruf nicht aus');ok(r.a1===0,'Heilung löst ihn nicht aus');ok(r.a2===1,'Thorvald im Ultra: genau ein Effekt');ok(r.tg===Math.min(r.al,6),'ein Blitz je lebendem Gegner ('+r.tg+' von '+r.al+')');ok(r.hpSame,'Lebenspunkte bleiben unverändert');
  await pg.clock.runFor(2500);const left=await pg.evaluate(()=>fx.filter(f=>f.k==='sx_call').length);ok(left===0,'Effekt ist nach seiner Dauer entfernt');
  /* Zeichnen mit allen drei Grafikstufen ohne Fehler und ohne hängenden Zustand */
  for(const q of[0,1,2]){await pg.evaluate(q=>{save.opt.q=q;GQ=q;const th=__ae.heroes.find(x=>x.id===4);SKX.begin(th,'ult','x');SKX.main(th,null)},q);await pg.clock.runFor(700)}
  await pg.clock.runFor(2500);const st=await pg.evaluate(()=>({gc:ctx.globalCompositeOperation,ga:ctx.globalAlpha,d:CD}));ok(st.gc==='source-over'&&st.ga===1&&st.d===0,'Zeichenzustand nach dem Effekt sauber ('+JSON.stringify(st)+')');
  ok(errs.length===0,'keine Seitenfehler '+errs.slice(0,2).join(' | '));
  await b.close();console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Blitzruf-Tests bestanden (mit Browser)`);process.exit(bad?1:0)})()}
else{console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Blitzruf-Tests bestanden (ohne Browser)`);process.exit(bad?1:0)}
