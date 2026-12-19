/* Balance-Patch 4.55 (CLAUDE.md §106): Beschwörungskurve ab 14★ und Staffelung der Entwicklungs-Materialien im Endlosen Turm.
   Aufruf: node tests/turm-material.js <www> [Port]
   Ohne Port (reine Rechnung, unter einer Sekunde):
     1) Ratenkurve je Zug 13★–20★: stetig fallend, 15★ seltener als 14★, Schrittweite, Grenze Lichtbruch → Riss-Zug, Summe 100 %, Anzeige aus einer Quelle.
     2) Material-Pool des Äther-Grads (diff.js): gleichmäßig fallend, Summe 1.000.000.
     3) Fortschrittsmodell: Heimat-Etage je Stufe (Heldenstärke auf Max-Level gegen Gegnerstärke je Etage) und Lage jedes Abschnitts dazu.
     4) Tabelle TMAT_BANDS: Aufbau, Rollen, Mengen, Boss besser als normale Etage, Nebenrolle älterer Materialien, genug Material je Abschnitt.
     5) Würfeln: Chancen über 200.000 Siege je Abschnitt gegen die Tabelle, Wiederholbarkeit, neue Ströme bei Wiederholungen, kein Math.random.
     6) Leitplanken: Android, sim-unabhaengig, guard.js unverändert, kein neuer Zwischenspeicher, kein neues Spielstand-Feld.
   Mit Port (Playwright, 360×640): Siege auf Etage 150, 810, 1500, 4000 und 6000 schreiben Material in Beutel und Essenzen, Checkpoint-Fenster nennt den Abschnitt,
     Ratentabelle zeigt die neue Kurve, keine Seitenfehler. */
const vm=require('vm'),fs=require('fs'),path=require('path'),cp=require('child_process');
const {seeded,chi,chiCrit}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const ctx={console,Math,navigator:{},document:{},window:{},module:{exports:{}}};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','loot.js','diff.js','sonder.js','modes.js','sboss.js','relics.js','gear.js','roster.js','tower.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={SUMMON,tierPct,ratePct,riftPct,riftCheck,rateCheck,TMAT,TMAT_BANDS,TMAT_DROP,tmatBand,tmatSpot,tmatOf,STAGE_HI,RAR,RST,TOWER,DIFF,growth,foeAtkK,evoCost,rng}',ctx);
const X=ctx.X,T=X.TOWER,B=X.TMAT_BANDS,RF=X.SUMMON.RIFT,MCH=1e6;

console.log('1) Beschwörungskurve ab 14★');
{const c=X.riftCheck();ok(c.ok,'riftCheck ohne Warnung (Kurve, Summe, Grenze) '+JSON.stringify(c.warn));
 const p=t=>X.tierPct(t),P=[13,14,15,16,17,18,19,20].map(p);
 ok(P.every((v,i)=>!i||v<P[i-1]),'je Zug 13★ → 20★ streng fallend: '+P.map(v=>v.toFixed(4)).join(' / ')+' %');
 ok(p(15)<p(14)&&p(15)/p(14)>=RF.curve.lo,'15★ ('+p(15).toFixed(4)+' %) seltener als 14★ ('+p(14).toFixed(4)+' %), aber kein neuer Absturz');
 const q=[];for(let t=14;t<20;t++)q.push(p(t+1)/p(t));
 ok(q.every((x,i)=>14+i===RF.lightMax?x<=RF.curve.edge:x>=RF.curve.lo&&x<=RF.curve.hi),'Schritte '+q.map(x=>x.toFixed(2)).join(' / ')+' (Faktor '+RF.curve.lo+'…'+RF.curve.hi+', Grenze ≤ '+RF.curve.edge+')');
 ok(q[RF.lightMax-14]===Math.min(...q),'Grenze 17★ → 18★ (Lichtbruch → Riss-Zug) ist der steilste Schritt, die Gruppen bleiben erkennbar');
 const W=RF.weights,s=Object.values(W).reduce((a,b)=>a+b,0);ok(s===1000000&&Object.values(W).every(Number.isInteger),'Sonder-Gewichte ganzzahlig, Summe 1.000.000');
 ok(RF.trigger===1000&&Math.abs(p(20)-.0025)<1e-12&&Math.abs(p(15)-.044)<1e-12,'Auslöser 0,1 %, 15★ 0,044 %, 20★ unverändert 0,0025 % (1 zu 40.000)');
 let tot=0;for(let t=1;t<=20;t++)tot+=p(t);ok(Math.abs(tot-100)<1e-9,'alle 20 Stufen ergeben je Zug 100 % ('+tot+')');
 ok(JSON.stringify(X.SUMMON.weights)==='{"1":360000,"2":250000,"3":170000,"4":110000,"5":20000,"6":35000,"7":22000,"8":13000,"9":8000,"10":4500,"11":2500,"12":2000,"13":1200,"14":800}','reguläre Gewichte 1★–14★ unverändert');
 const g=rd('game.js'),rr=g.slice(g.indexOf('function rateRows'),g.indexOf('function renderSummon'));
 ok(/tierPct\(r\)/.test(rr)&&!/ratePct|riftPct|trigger\/1e6/.test(rr),'Ratentabelle nutzt nur tierPct (eine Quelle für die Anzeige)')}

console.log('2) Material-Pool des Äther-Grads');
{const m=X.DIFF.MOD.aether.drops.find(d=>d.k==='mat'),r=m.r,ks=[15,16,17,18,19,20],v=ks.map(k=>r[k]);
 ok(v.reduce((a,b)=>a+b,0)===1000000,'Pool-Summe 1.000.000');
 const q=v.slice(1).map((x,i)=>x/v[i]);ok(q.every(x=>x>=.5&&x<=.7),'gleichmäßig fallend, jeder Schritt 0,5…0,7 ('+q.map(x=>x.toFixed(2)).join(' / ')+')');
 ok(q[2]===Math.min(...q),'Grenze 17★ → 18★ ist auch hier der steilste Schritt')}

console.log('3) Fortschrittsmodell');
/* Heldenstärke einer Stufe auf Max-Level (Level- und Stufen-Wachstum wie stats()) gegen Gegnerstärke einer Etage (Leben × √Angriffsfaktor wie mkFoe).
   Dazwischen wächst die Ausbau-Stärke (Ausrüstung, Seelenpfad, Aufstieg …) geometrisch; Anker: 10★ ist auf Etage 100 zu Hause, 20★ im Äther (6000). */
const Pw=t=>(1+.06*(X.RAR[t].max-1))*X.RST.grow(t-1),idx=F=>{const g=X.growth(T.level(F)),p=T.press?T.press(F):null;return g*Math.sqrt(X.foeAtkK(g))*(p?p.hp*Math.sqrt(p.atk):1)};   /* seit §114 mit Turmdruck (Leben × √Angriff ab Etage 250) */
const k0=idx(100)/Pw(10),A=Math.pow((idx(6000)/Pw(20))/k0,1/10),home=t=>{const want=k0*Math.pow(A,t-10)*Pw(t);let lo=1,hi=1e5;while(lo<hi){const m=(lo+hi)>>1;if(idx(m)<want)lo=m+1;else hi=m}return lo};
const H={};for(let t=9;t<=20;t++)H[t]=home(t);
console.log('   Heimat-Etagen: '+Object.keys(H).map(t=>t+'★ '+H[t]).join(', '));
ok(Object.keys(H).every((t,i,a)=>!i||H[t]>H[a[i-1]]),'Heimat-Etage steigt mit der Stufe');
ok(H[10]===100&&Math.abs(H[20]-6000)<=2,'Anker: 10★ auf Etage 100, 20★ auf Etage 6000');
{const core=k=>X.tmatSpot(k).core,rare=k=>X.tmatSpot(k).rare;
 for(let t=15;t<=20;t++){const k='tm'+t;
  ok(core(k)>=.9*H[t-1]&&core(k)<=H[t],t+'★-Material wird Kern zwischen der Heimat von '+(t-1)+'★ und '+t+'★ (Etage '+core(k)+', Heimat '+H[t-1]+'–'+H[t]+'): nicht zu früh, keine Wand');
  ok(rare(k)>=H[t-2],t+'★-Material fällt frühestens ab der Heimat von '+(t-2)+'★ (Etage '+rare(k)+' ≥ '+H[t-2]+'): kein Horten weit vor der Stufe')}
 /* Basis-Material bis 14★: Kern-Abschnitt beginnt spätestens an der Heimat seiner Stufe, Vorboten nie vor der Heimat der Stufe darunter */
 for(const b of B)for(const e of b.m)if(e.k==='kris'&&e.st<=14){
  if(e.ro==='kern')ok(b.from<=1.1*H[e.st],'Kristalle für '+e.st+'★ sind Kern ab Etage '+b.from+' (Heimat '+H[e.st]+', höchstens 10 % später)');
  if(e.ro==='selten')ok(b.from>=Math.min(1,H[e.st-1])&&X.tmatBand(H[e.st-1]).from<=b.from+1&&b.from<H[e.st],'Vorbote für '+e.st+'★ ab Etage '+b.from+' (vor der Heimat '+H[e.st]+')')}
 /* Jeder Abschnitt: seine Stufen haben ihre Heimat im Abschnitt oder kurz dahinter */
 B.forEach((b,i)=>{const to=i+1<B.length?B[i+1].from:Infinity,ks=b.m.filter(e=>e.ro==='kern').map(e=>e.st),hi=Math.max(...ks);
  ok(H[Math.min(20,hi)]>=b.from,b.n+' (ab '+b.from+'): Heimat der höchsten Kern-Stufe '+hi+'★ ('+H[Math.min(20,hi)]+') liegt nicht vor dem Abschnitt')})}

console.log('4) Tabelle TMAT_BANDS');
const want=['Einstieg','Unteres Mittelfeld','Oberes Mittelfeld','Hoher Turm','Sehr hoher Turm','Tiefer Turm'];
ok(want.every(w=>B.some(b=>b.n.indexOf(w)===0))&&B[B.length-1].n==='Äther','die sechs Abschnitte des Auftrags in Reihenfolge, Tiefer Turm mit Abgrund, danach der Äther');
ok(B.every((b,i)=>!i||b.from>B[i-1].from)&&B[0].from===1,'Abschnitte aufsteigend ab Etage 1');
ok(Object.isFrozen(B)&&B.every(b=>Object.isFrozen(b)&&Object.isFrozen(b.m)&&b.m.every(Object.isFrozen))&&Object.isFrozen(X.TMAT_DROP),'Tabelle eingefroren');
const KS=['kris','ess'].concat(X.TMAT.map(m=>m.k));
ok(B.every(b=>b.m.every(e=>KS.includes(e.k)&&['kern','selten','neben'].includes(e.ro)&&Number.isInteger(e.b1)&&Number.isInteger(e.b2)&&e.b1>=e.b2&&e.b2>=1&&Number.isInteger(e.pb)&&e.pb>0&&e.pb<=MCH&&(e.pn==null||(Number.isInteger(e.pn)&&e.pn>0&&e.pn<e.pb)))),'Einträge gültig: bekanntes Material, Rolle, Mengen ganzzahlig (Erstbesteigung ≥ Wiederholung ≥ 1), Chancen ganzzahlig, normale Etage seltener als Boss');
ok(B.every(b=>b.m.every(e=>(e.ro==='kern')===(e.pb===MCH))),'Kern = sicher auf jeder Boss-Etage, selten/neben = mit Chance');
ok(B.every(b=>{const kmax=Math.max(...b.m.filter(e=>e.ro==='kern').map(e=>e.st));return b.m.every(e=>e.ro!=='selten'||e.st>kmax)&&b.m.every(e=>e.ro!=='neben'||e.st<kmax)}),'selten = nächste Stufe (Vorbote), neben = ältere Stufe');
ok(B.filter(b=>b.from>=1500).every(b=>b.m.some(e=>e.ro==='neben'&&/^tm/.test(e.k))&&b.m.some(e=>e.k==='kris')),'ab dem Sehr hohen Turm fallen ältere Materialien weiter in einer Nebenrolle (kein Verpuffen), Kristalle bleiben als Erfahrung nutzbar');
ok(X.TMAT.every(m=>B.some(b=>b.m.some(e=>e.k===m.k&&e.ro==='kern'))),'jedes Turm-Material 15★–20★ ist irgendwo Kern-Material');
ok(B.every(b=>b.m.some(e=>e.ro==='kern'&&e.pn))&&X.TMAT_DROP.firstP>100&&X.TMAT_DROP.ward>100,'jeder Abschnitt hat Kleinfunde auf normalen Etagen; Erstbesteigung und Wächter verbessern Chancen');
/* Lohnt der Abschnitt? (Der Äther ist endlos, gezählt werden seine ersten 2000 Etagen.) Nur Erstbesteigungen der Boss-Etagen im Abschnitt reichen für ein Team aus 5 Helden auf die Kern-Stufe */
B.forEach((b,i)=>{const to=i+1<B.length?B[i+1].from:b.from+2000,bosses=Math.floor((to-1)/10)-Math.floor((b.from-1)/10);
  for(const e of b.m.filter(x=>x.ro==='kern'&&x.k!=='ess')){const need=e.k==='kris'?X.evoCost(e.st-1).kris:X.tmatOf(e.k).need;
    ok(bosses*e.b1>=5*need,b.n+': '+bosses+' Boss-Etagen × '+e.b1+' '+e.k+' reichen für 5 Helden auf '+e.st+'★ ('+5*need+')')}});
/* Boss-Etagen sind klar besser: erwartete Menge je Boss-Sieg mindestens das 20-Fache einer normalen Etage */
B.forEach(b=>{let boss=0,norm=0;for(const e of b.m){boss+=e.b2*e.pb/MCH;norm+=(e.pn||0)/MCH}ok(boss>=20*norm,b.n+': Boss-Wiederholung '+boss.toFixed(2)+' gegen normale Etage '+norm.toFixed(3)+' je Sieg')});

console.log('5) Würfeln');
{const N=200000;
 for(const [F,first] of [[1010,false],[1010,true],[3010,false],[4010,false],[150,true]]){const b=X.tmatBand(F),cnt={},rnd=seeded(F+(first?7:0));
  for(let i=0;i<N;i++){const m=T.matsAt(F,first,rnd)||{};for(const k in m)cnt[k]=(cnt[k]||0)+m[k]}
  for(const e of b.m.filter(x=>x.ro!=='kern')){const p=first?Math.min(MCH,Math.floor(e.pb*X.TMAT_DROP.firstP/100)):e.pb,ex=N*p/MCH,got=(cnt[e.k]||0)-(b.m.filter(x=>x.k===e.k&&x.ro==='kern').reduce((a,x)=>a+(first?x.b1:x.b2)*N,0)),obs=got/(first?e.b1:e.b2);
   ok(Math.abs(obs-ex)<5*Math.sqrt(ex*(1-p/MCH)),'Etage '+F+(first?' (Erstbesteigung)':'')+': '+e.k+' '+e.ro+' '+(obs/N*100).toFixed(2)+' % (Soll '+(p/MCH*100).toFixed(2)+' %)')}}
 /* normale Etagen und Wächter */
 const nrm=(F)=>{const rnd=seeded(F),b=X.tmatBand(F);let hit=0;for(let i=0;i<N;i++){const m=T.matsAt(F,false,rnd);if(m)hit++}return hit/N};
 const e1=X.tmatBand(1011).m.filter(e=>e.pn).reduce((a,e)=>a+e.pn/MCH,0);ok(Math.abs(nrm(1011)-e1)<.004,'normale Etage 1011: Fundrate '+(nrm(1011)*100).toFixed(2)+' % (Soll ≈ '+(e1*100).toFixed(2)+' %)');
 ok(T.matsAt(1011,false)===null&&T.matsAt(1015,true)===null,'ohne Zufallsstrom fällt auf normalen Etagen nichts (nur sichere Funde)')}
{const mk=sp=>({t:sp.t,r:sp.r}),a=T.fresh(),b=T.fresh();a.best=b.best=2000;const ra=[],rb=[];
 for(let i=0;i<40;i++){ra.push(JSON.stringify(T.clear(a,1500+(i%12),mk).mats));rb.push(JSON.stringify(T.clear(b,1500+(i%12),mk).mats))}
 ok(ra.join()===rb.join(),'gleicher Turm-Stand, gleiche Siege, gleiche Funde (deterministisch)');
 const st=T.fresh();st.best=3000;const seen=new Set();for(let i=0;i<300;i++){const o=T.clear(st,1501,mk);seen.add(JSON.stringify(o.mats)+JSON.stringify(o.base))}
 ok(seen.size>1&&st.dn===300,'Wiederholungen einer normalen Etage bekommen neue Ströme (dn zählt jeden Sieg, '+seen.size+' verschiedene Ergebnisse)');
 const s2=T.fresh();s2.best=805;const o=T.clear(s2,810,mk);ok(o.mats.tm15===2&&o.base.kris===4&&o.base.ess===8&&o.band==='Hoher Turm'&&s2.best===810,'Boss-Etage 810 Erstbesteigung: 2 Urgewalt-Kerne, 4 Kristalle, 8 Essenzen, Abschnitt „Hoher Turm“')}
{const src=rd('tower.js'),f=src.slice(src.indexOf('function matsAt'),src.indexOf('function clear'));ok(!/Math\.random|Date\.now|save\./.test(f),'matsAt ohne Math.random, Uhr und Spielstand');
 ok(/rng\(matSeed\(F,st\.dn\)\)/.test(src),'clear würfelt das Material aus dem Etagen-Strom (seedOf, eigene Mischkonstante)');
 ok(JSON.stringify(Object.keys(T.fresh()))==='["best","ms","tsp","dn","runs"]','Turm-Spielstand hat dieselben Felder wie vorher')}

console.log('6) Leitplanken');
{const git=a=>{try{return cp.execSync('git '+a,{cwd:path.join(dir,'..'),encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){return null}};
 const base=git('merge-base HEAD 1b5cf76')?'1b5cf76':null;
 if(base){const ch=(git('diff --name-only '+base+' --')||'').split('\n').filter(Boolean);
  ok(!require('./lib/helfer').ohneFreigabe(ch).some(f=>/^android\//.test(f)),'android/ unverändert');
  ok(!ch.includes('tests/sim-unabhaengig.js')&&!ch.includes('www/guard.js'),'tests/sim-unabhaengig.js und www/guard.js unverändert');
  const cssMD=(git('diff --name-only --diff-filter=MD '+base+' -- "*.css"')||'').split('\n').filter(Boolean);   /* vorhandene Stylesheets; spätere Patches dürfen eigene neue anlegen (z. B. uie.css, §109) */
  ok(!require('./lib/helfer').ohneFreigabe(ch).some(f=>/^www\/(img|audio)\//.test(f))&&!cssMD.length,'keine Bilder, Klänge oder bestehenden Stylesheets geändert (Layout 360×640/320×568 und Sparsam unberührt)');
  const add=(git('diff -U0 '+base+' -- www')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
  ok(!/new (Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher');
  ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add.replace(/^\+\s*save\.star-=b\.cost;m\.wc\[b\.key\]=b\.used;\s*(\/\*[^*]*\*\/)?\s*$/m,'')),   /* einzige Ausnahme: genau diese eine Zeile (Kauf im Sternenstaub-Laden, §112), höchstens mit Kommentar dahinter */
    'keine neue Zuweisung an den Spielstand (Gutschrift über R.bag/R.ess wie bisher)')}
 else console.log('   (kein Git-Stand mit 1b5cf76: Leitplanken übersprungen)');
 const g=rd('../android/app/build.gradle').toString();ok(/versionCode\s+95\b/.test(g)&&/versionName\s+"3\.8\.1"/.test(g),'versionCode 95 / versionName 3.8.1')}

ok(T.maxTier(5999)===14&&T.maxTier(6000)===15&&T.maxTier(6300)===20&&6000>=.99*H[20],'Äther-Ausrüstung (15★+) beginnt erst an der Heimat von 20★ (Etage 6000, Heimat '+H[20]+'): kein Horten vorher (§120)');
if(!PORT){console.log(`\nTurm-Material und Ratenkurve (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1200);
  await pg.evaluate(()=>{try{if(!document.getElementById('story').hidden)endStory()}catch(e){}closeModal()});
  for(const [F,exp] of [[150,'Unteres Mittelfeld'],[810,'Hoher Turm'],[1500,'Sehr hoher Turm'],[4000,'Tiefer Turm · Abgrund'],[6000,'Äther']]){
    const r=await pg.evaluate(([F])=>{const S=__ae.save;S.twr.best=F-1;S.bag=S.bag||{};const b0=JSON.stringify(S.bag),e0=JSON.stringify(S.ess);
      runTower(F);const Rw={gems:0,gold:0,xp:0,items:[],ess:{},star:0,book:0,lines:[],next:null};sd.win(Rw);grant(Rw);closeModal();
      return{lines:Rw.lines.join(' | '),bag:Rw.bag||{},ess:Rw.ess,el:sd.el,b0,b1:JSON.stringify(S.bag),e0,e1:JSON.stringify(S.ess),best:S.twr.best}},[F]);
    const bag=r.bag,tm=Object.keys(bag).filter(k=>/^tm/.test(k));
    ok(r.best===F&&(r.lines.includes('Turm-Material · '+exp)||tm.length>0),'Etage '+F+': Sieg meldet Turm-Material ('+r.lines.slice(0,160)+')');
    if(F===150)ok(bag.kris===3&&r.ess[r.el]===6&&!tm.length,'Etage 150: 3 Kristalle, 6 Essenzen, kein Material 15★+');
    if(F===810)ok(bag.tm15===2&&bag.kris===4&&r.ess[r.el]===8,'Etage 810: 2 Urgewalt-Kerne, 4 Kristalle, 8 Essenzen');
    if(F===1500)ok(bag.tm16===2&&bag.tm17===1,'Etage 1500: 2 Götterfunken, 1 Schöpfungssplitter');
    if(F===4000)ok(bag.tm19===2&&bag.tm18===1,'Etage 4000: 2 Jenseitssterne, 1 Prismenscherbe');
    if(F===6000)ok(bag.tm20===2&&bag.tm19===2,'Etage 6000: 2 Ewigkeitskristalle, 2 Jenseitssterne');
    ok(r.b0!==r.b1||r.e0!==r.e1,'Etage '+F+': Spielstand (Beutel/Essenzen) hat das Material erhalten')}
  const cpTxt=await pg.evaluate(()=>{openTowerCP(800);const t=document.getElementById('modal').innerText;closeModal();return t});
  ok(/Turm-Material · Hoher Turm \(14★–15★\)/.test(cpTxt)&&/selten: .*Götterfunke für 16★/.test(cpTxt),'Checkpoint-Fenster nennt Abschnitt, Kern und Vorboten');
  const rows=await pg.evaluate(()=>{const t=document.createElement('table');t.innerHTML=rateRows();return[...t.querySelectorAll('tr')].map(r=>r.innerText.replace(/\s+/g,' '))});
  ok(rows.some(r=>/0[.,]1 % je Zug/.test(r))&&rows.some(r=>/15★.*0[.,]044 %/.test(r))&&rows.some(r=>/14★.*0[.,]08 %/.test(r))&&rows.some(r=>/20★.*0[.,]0025 %/.test(r)),'Ratentabelle: Sonder-Zug 0,1 %, 15★ 0,044 % unter 14★ 0,08 %, 20★ 0,0025 %');
  ok(!errs.length,'keine Seitenfehler '+errs.join(' | '));
  await b.close();console.log(`\nTurm-Material und Ratenkurve: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
