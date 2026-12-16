/* Tests für den Seelenpfad bis 1000 Stufen (Patch 4.26, CLAUDE.md §76).
   Aufruf: node tests/seelenpfad.js <www> [Port]
   Ohne Port: Logik aus soulpath.js (Kurven, Deckel, Kosten, Kauf, Bereinigung), alte Werte unverändert, Quelltext-Prüfungen.
   Mit Port (Server auf <www>, Playwright): Anzeige „n/1000“, Preise, Kaufen (×1, ×10), „Max.“ erst bei 1000/1000, Werte in stats(), alter Spielstand, 360×640. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const raw=f=>fs.readFileSync(path.join(W,f),'utf8'),src=f=>raw(f).replace(/\/\*[\s\S]*?\*\//g,'');
const ctx={};vm.createContext(ctx);vm.runInContext(raw('soulpath.js').replace('const SOUL','this.SOUL'),ctx);const S=ctx.SOUL;
const K=['atk','hp','def','crit','art','gauge'];
const OLD={atk:{step:.04,c:[2,3,4,6,8]},hp:{step:.04,c:[2,3,4,6,8]},def:{step:.04,c:[2,3,4,6,8]},crit:{step:.02,c:[3,5,8]},art:{step:.06,c:[3,5,8]},gauge:{step:.05,c:[3,5,8]}};

/* ── Aufbau ── */
ok(S.MAX===1000,'Maximum ist 1000');
ok(S.nodes.length===6&&K.every((k,i)=>S.nodes[i].k===k),'sechs Knoten in der Reihenfolge Kraft, Vitalität, Bollwerk, Schärfe, Kunstmeister, Aetherfluss');
ok(S.nodes.map(x=>x.n).join()==='Kraft,Vitalität,Bollwerk,Schärfe,Kunstmeister,Aetherfluss','Namen der sechs Knoten');
ok(Object.isFrozen(S)&&Object.isFrozen(S.nodes)&&S.nodes.every(x=>Object.isFrozen(x)&&Object.isFrozen(x.c)),'Tabelle und Modul sind eingefroren');
/* ── alte Werte und Preise unverändert ── */
for(const k of K){const o=OLD[k],L=o.c.length;
  ok(S.nodes.find(x=>x.k===k).L===(k==='atk'||k==='hp'||k==='def'?5:3),k+': alte Obergrenze als Knickpunkt');
  let same=true;for(let i=0;i<=L;i++)if(S.bonus(k,i)!==o.step*i)same=false;
  ok(same,k+': Bonus bis zur alten Obergrenze exakt wie bisher (Schritt '+o.step+' je Stufe)');
  ok(o.c.every((c,i)=>S.cost(k,i)===c),k+': alte Preise ('+o.c.join(',')+') unverändert');
  ok(S.cost(k,L)>o.c[L-1],k+': die erste neue Stufe kostet mehr als die letzte alte');}
/* ── Kurven ── */
for(const k of K){const N=S.find(k);let inc=true,dim=true,cap=true,prevG=Infinity;
  for(let i=1;i<=1000;i++){const a=S.bonus(k,i-1),b=S.bonus(k,i);if(!(b>a))inc=false;if(b>N.cap+1e-9)cap=false;const g=b-a;if(i>N.L+1&&g>prevG+1e-12)dim=false;if(i>N.L)prevG=g}
  ok(inc,k+': der Bonus steigt mit jeder Stufe');ok(dim,k+': der Gewinn je Stufe sinkt nach der alten Obergrenze (abflachend)');
  ok(cap&&Math.abs(S.bonus(k,1000)-N.cap)<1e-9,k+': Deckel '+Math.round(N.cap*100)+' % wird bei 1000/1000 erreicht und nie überschritten');
  ok(S.bonus(k,0)===0,k+': Stufe 0 gibt keinen Bonus');}
ok(S.find('crit').cap<=.25&&S.find('art').cap<=1&&S.find('gauge').cap<=.5,'empfindliche Werte gedeckelt: Krit höchstens +25 Punkte, Kunst-Schaden höchstens +100 %, Kunstleiste höchstens +50 %');
ok(S.find('crit').cap<S.find('atk').cap&&S.find('gauge').cap<S.find('atk').cap,'Krit-Chance und Kunstleiste haben kleinere Deckel als Kraft');
ok(S.bonus('xyz',5)===0&&S.bonus('atk',-5)===0&&S.bonus('atk',NaN)===0&&S.bonus('atk','abc')===0&&S.bonus('atk',1e9)===S.bonus('atk',1000)&&S.bonus('atk',undefined)===0,'ungültige Eingaben: unbekannter Knoten, negativ, NaN, Text, zu groß, fehlend');
ok(S.lvl(12.9)===12&&S.lvl('7')===7&&S.lvl(null)===0&&S.lvl(-1)===0&&S.lvl(5000)===1000,'lvl: ganze Zahlen von 0 bis 1000');
ok(S.pct('atk',5)===20&&S.pct('crit',3)===6&&S.pct('atk',1000)===100&&S.pct('gauge',1000)===50,'pct: Prozentpunkte für die Anzeige (Kraft 5 = 20 %, Schärfe 3 = 6 %, Kraft 1000 = 100 %)');
/* ── Kosten ── */
for(const k of K){let st=true,pos=true;for(let i=0;i<1000;i++){const c=S.cost(k,i);if(!(c>0&&Number.isInteger(c)))pos=false;if(i>0&&!(c>S.cost(k,i-1)))st=false}
  ok(pos&&st,k+': Preis je Stufe ist eine ganze Zahl und steigt mit jeder Stufe');
  ok(S.cost(k,1000)===0&&S.cost(k,5000)===0,k+': bei 1000/1000 kein Preis mehr');
  ok(S.total(k,0,1000)===(()=>{let s=0;for(let i=0;i<1000;i++)s+=S.cost(k,i);return s})()&&S.total(k,10,10)===0&&S.total(k,990,2000)===S.total(k,990,1000),k+': total ist die Summe der Einzelpreise');}
ok(S.cost('crit',500)>S.cost('atk',500)&&S.cost('art',999)>S.cost('hp',999),'empfindliche Knoten kosten mehr als Kraft, Vitalität und Bollwerk');
ok(S.cost('atk',5)===9&&S.cost('atk',6)===10&&S.cost('crit',3)===8+2+0,'Beispielpreise: Kraft 6 → 9, 7 → 10; Schärfe 4 → 10 Seelenpunkte');
ok(S.cost('xyz',3)===0,'unbekannter Knoten kostet nichts (und wird nicht gekauft)');
/* ── Kauf ── */
{let r=S.buy('atk',0,100,1);ok(r.bought===1&&r.n===1&&r.sp===98&&r.spent===2,'Kauf: eine Stufe zum Preis 2');
 r=S.buy('atk',0,100,10);ok(r.bought===10&&r.n===10&&r.spent===S.total('atk',0,10)&&r.sp===100-r.spent,'Kauf ×10: genau die Summe der zehn Preise');
 r=S.buy('atk',0,5,10);ok(r.bought===2&&r.n===2&&r.spent===5&&r.sp===0,'zu wenig Punkte: kauft nur ganze Stufen (2+3 = 5), kein Überziehen');
 r=S.buy('atk',0,1,1);ok(r.bought===0&&r.n===0&&r.sp===1&&r.spent===0,'zu wenig Punkte für die erste Stufe: nichts passiert');
 r=S.buy('atk',995,1e9,10);ok(r.bought===5&&r.n===1000,'bei 995 sind ×10 nur noch 5 Stufen, Ende bei 1000');
 r=S.buy('atk',1000,1e9,10);ok(r.bought===0&&r.n===1000&&r.sp===1e9,'bei 1000/1000 wird nichts mehr gekauft');
 r=S.buy('nope',0,1e9,10);ok(r.bought===0,'unbekannter Knoten: nichts gekauft');
 r=S.buy('atk','x',NaN,'y');ok(r.bought===0&&r.n===0&&r.sp===0,'ungültige Eingaben: nichts gekauft, keine NaN-Werte');
 r=S.buy('hp',0,Infinity,1);ok(Number.isFinite(r.sp)||r.sp===Infinity||r.bought===1,'unendliche Punkte stürzen nicht ab');}
/* ── Bereinigung ── */
{const sn={atk:'7',hp:-5,def:1e9,crit:3.9,art:NaN,gauge:4,foo:3,bar:{}};const ch=S.fix(sn);
 ok(sn.atk===7&&sn.hp===0&&sn.def===1000&&sn.crit===3&&sn.art===0&&sn.gauge===4&&!('foo' in sn)&&!('bar' in sn)&&ch>0,'fix: Text, negativ, zu groß, Kommazahl, NaN werden bereinigt, unbekannte Knoten entfallen');
 ok(S.fix({atk:5,hp:3})===0&&S.fix(null)===0&&S.fix(undefined)===0&&S.fix('x')===0,'fix: gültige Werte bleiben unberührt, ungültige Objekte sind kein Fehler');}
/* ── Trennung und Quelltext ── */
const lg=raw('soulpath.js').replace(/\/\*[\s\S]*?\*\//g,'');
ok(!/document|localStorage|window\.|save\b|store\(|innerHTML|getContext/.test(lg),'soulpath.js ist reine Logik (kein DOM, kein Spielstand, kein Zeichnen)');
ok(!/new |\[\s*[^\]k]|\{\s*\w+\s*:|=>\s*\(|`/.test((lg.match(/const bonus=[^\n]*/)||['x['])[0].replace(/by\[k\]|den\[k\]/g,'')),'bonus() legt nichts an (keine Listen, keine Objekte) und eignet sich für den Kampf');
const game=src('game.js'),meta=src('meta.js'),html=raw('index.html');
ok(/SOUL\.bonus\('hp',sn\.hp\)/.test(game)&&/SOUL\.bonus\('atk',sn\.atk\)/.test(game)&&/SOUL\.bonus\('def',sn\.def\)/.test(game),'stats(): Kraft, Vitalität und Bollwerk aus SOUL');
ok(/SOUL\.bonus\('crit',sn\.crit\)/.test(game)&&/SOUL\.bonus\('gauge',sn\.gauge\)/.test(game),'stats(): Schärfe und Aetherfluss aus SOUL');
ok(/u\.spa=1\+SOUL\.bonus\('art',/.test(game),'Kampf: Kunst-Schaden (Kunstmeister) aus SOUL');
ok(!/\.04\*\(sn\.|\.02\*\(sn\.|\.05\*\(sn\.|\.06\*\(\(o\.sn/.test(game),'keine alten Linearformeln mehr in game.js');
ok(/SOUL\.fix\(o\.sn\)/.test(game),'beim Laden werden die Stufen bereinigt (SOUL.fix)');
ok(!/const SPN=/.test(meta)&&/SOUL\.nodes\.map/.test(meta)&&/\$\{SOUL\.MAX\}/.test(meta),'meta.js: Anzeige liest aus SOUL (keine zweite Tabelle), Maximum 1000');
ok(/fin\?'Max\.'/.test(meta)&&/const n=SOUL\.lvl\(o\.sn\[N\.k\]\),fin=n>=SOUL\.MAX/.test(meta),'„Max.“ erst bei 1000/1000');
ok(/function soulBuy\(h,k,times\)\{[\s\S]{0,160}SOUL\.buy\(k,/.test(meta),'Kauf rechnet in SOUL.buy, meta.js schreibt nur den Spielstand');
ok(html.indexOf('soulpath.js')>0&&html.indexOf('soulpath.js')<html.indexOf('meta.js')&&html.indexOf('soulpath.js')<html.indexOf('game.js'),'Skriptreihenfolge: soulpath.js vor game.js und meta.js');

if(!PORT){console.log(`Seelenpfad (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const mk=async(w,h)=>{const pg=await(await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1})).newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(e.message));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);return pg};
  const open=(pg,sp,sn)=>pg.evaluate(([sp,sn])=>{closeModal();const id=__ae.save.team[0],o=__ae.save.owned[id];o.sp=sp;o.sn=sn;window.__id=id;openSP(HEROES[id])},[sp,sn]);
  const rows=pg=>pg.evaluate(()=>[...document.querySelectorAll('#sheet .arow')].map(r=>({n:r.querySelector('b').textContent.replace(/\s+/g,' ').trim(),sm:r.querySelector('small').textContent,b1:r.querySelector('[data-a="buy"]').textContent.trim(),d1:r.querySelector('[data-a="buy"]').disabled,b10:(r.querySelector('[data-a="buy10"]')||{}).textContent,d10:r.querySelector('[data-a="buy10"]')?r.querySelector('[data-a="buy10"]').disabled:null})));
  const pg=await mk(412,915);
  await open(pg,100,{});await pg.waitForTimeout(250);
  let R=await rows(pg);
  ok(R.length===6&&R.map(r=>r.n.split(' ')[0]).join()==='Kraft,Vitalität,Bollwerk,Schärfe,Kunstmeister,Aetherfluss','Fenster zeigt die sechs Knoten ('+R.map(r=>r.n).join(' | ')+')');
  ok(R.every(r=>/\/1000$/.test(r.n)&&/^\D+ 0\/1000$/.test(r.n.replace(/^(\S+)\s/,'$1 '))),'jeder Knoten zeigt „0/1000“');
  ok(R[0].b1==='2 SP'&&R[3].b1==='3 SP'&&/×10 · /.test(R[0].b10)&&/SP$/.test(R[0].b10),'Preis der nächsten Stufe und der ×10-Preis stehen auf den Knöpfen („2 SP“, „×10 · … SP“) ('+R[0].b1+' / '+R[0].b10+')');
  ok(/nächste Stufe \+/.test(R[0].sm)&&/jetzt \+0 %/.test(R[0].sm),'Zeile zeigt „jetzt +0 %“ und den Gewinn der nächsten Stufe ('+R[0].sm+')');
  /* Kaufen ×1 */
  await pg.click('#sheet [data-a="buy"][data-k="atk"]');await pg.waitForTimeout(250);
  let st=await pg.evaluate(()=>{const o=__ae.save.owned[__id];return{sn:o.sn.atk,sp:o.sp}});
  ok(st.sn===1&&st.sp===98,'Kauf ×1: Kraft 1, Seelenpunkte 100 → 98 ('+JSON.stringify(st)+')');
  R=await rows(pg);ok(/^Kraft 1\/1000$/.test(R[0].n)&&/jetzt \+4 %/.test(R[0].sm),'Anzeige nach dem Kauf: „Kraft 1/1000“, +4 %');
  /* Kaufen ×10 */
  const exp10=await pg.evaluate(()=>SOUL.total('hp',0,10));
  await pg.evaluate(()=>{__ae.save.owned[__id].sp=1000;openSP(HEROES[__id])});await pg.waitForTimeout(250);
  await pg.click('#sheet [data-a="buy10"][data-k="hp"]');await pg.waitForTimeout(250);
  st=await pg.evaluate(()=>{const o=__ae.save.owned[__id];return{sn:o.sn.hp,sp:o.sp}});
  ok(st.sn===10&&st.sp===1000-exp10,'Kauf ×10: Vitalität 10, Punkte um die Summe der zehn Preise weniger ('+JSON.stringify(st)+' erwartet '+(1000-exp10)+')');
  /* zu wenig Punkte → gesperrt */
  await open(pg,1,{});await pg.waitForTimeout(250);R=await rows(pg);
  ok(R.every(r=>r.d1&&r.d10),'mit 1 Seelenpunkt sind alle Kauf-Knöpfe gesperrt');
  await open(pg,100000,{atk:1000,hp:999,def:500});await pg.waitForTimeout(250);R=await rows(pg);
  ok(R[0].b1==='Max.'&&R[0].d1&&R[0].b10===undefined&&/Maximum erreicht/.test(R[0].sm)&&/^Kraft 1000\/1000$/.test(R[0].n),'bei 1000/1000: „Max.“ gesperrt, kein ×10, „Maximum erreicht“');
  ok(R[1].b1!=='Max.'&&!R[1].d1&&/×1 · /.test(R[1].b10),'bei 999/1000: noch kein „Max.“, ×10 kauft nur noch 1 („×1 · …“) ('+R[1].b1+' / '+R[1].b10+')');
  await pg.click('#sheet [data-a="buy"][data-k="hp"]');await pg.waitForTimeout(250);R=await rows(pg);
  ok(R[1].b1==='Max.'&&R[1].d1&&/^Vitalität 1000\/1000$/.test(R[1].n),'nach dem letzten Kauf steht „Max.“ bei 1000/1000');
  ok(await pg.evaluate(()=>{const o=__ae.save.owned[__id];o.sp=1e9;openSP(HEROES[__id]);document.querySelector('#sheet [data-a="buy"][data-k="atk"]').disabled=false;document.querySelector('#sheet [data-a="buy"][data-k="atk"]').click();return o.sn.atk===1000&&o.sp===1e9}),'ein Klick bei 1000/1000 ändert nichts (Stufe bleibt 1000, Punkte bleiben)');
  /* Werte in stats(): Deckel, Verhältnis, alter Spielstand */
  const V=await pg.evaluate(()=>{const id=__ae.save.team[0],h=HEROES[id],o=__ae.save.owned[id];o.imp={};const f=sn=>{o.sn=sn;const s=stats(h);return{atk:s.atk,hp:s.hp,def:s.def,crit:s.crit,gm:s.gm}};
    return{z:f({}),old:f({atk:5,hp:5,def:5,crit:3,art:3,gauge:3}),max:f({atk:1000,hp:1000,def:1000,crit:1000,art:1000,gauge:1000})}});
  const r=(a,b)=>a/b;
  ok(Math.abs(r(V.old.atk,V.z.atk)-1.2)<.01&&Math.abs(r(V.old.hp,V.z.hp)-1.2)<.01&&Math.abs(r(V.old.def,V.z.def)-1.2)<.01,'alter Spielstand (5/5/5/3/3/3): ANG, HP, VER genau +20 % wie bisher ('+r(V.old.atk,V.z.atk).toFixed(3)+')');
  ok(Math.abs(V.old.crit-V.z.crit-.06)<1e-9&&Math.abs(V.old.gm-V.z.gm-.15)<1e-9,'alter Spielstand: Krit +6 Punkte, Kunstleiste +15 % wie bisher');
  ok(Math.abs(r(V.max.atk,V.z.atk)-2)<.01&&Math.abs(r(V.max.hp,V.z.hp)-2)<.01&&Math.abs(r(V.max.def,V.z.def)-2)<.01,'alles auf 1000: ANG, HP, VER verdoppeln sich (+100 % Deckel) ('+r(V.max.atk,V.z.atk).toFixed(3)+')');
  ok(Math.abs(V.max.crit-V.z.crit-.2)<1e-9&&Math.abs(V.max.gm-V.z.gm-.5)<1e-9,'alles auf 1000: Krit +20 Punkte, Kunstleiste +50 % (Deckel)');
  ok(await pg.evaluate(()=>{const id=__ae.save.team[0],o=__ae.save.owned[id];o.sn={atk:'7',hp:-5,crit:99999,foo:1};SOUL.fix(o.sn);const s=stats(HEROES[id]);return Number.isFinite(s.atk)&&s.atk>0&&Number.isFinite(s.crit)&&o.sn.crit===1000&&o.sn.hp===0}),'beschädigte Stufen: nach der Bereinigung sind alle Werte endlich und gültig');
  ok(pg.errs.length===0,'keine Skriptfehler: '+pg.errs.join('|'));
  /* 360×640 */
  const p2=await mk(360,640);await open(p2,500,{atk:12,hp:1000,crit:999});await p2.waitForTimeout(300);
  const s=await p2.evaluate(()=>{const sh=document.getElementById('sheet'),r=sh.getBoundingClientRect();sh.scrollTop=sh.scrollHeight;const x=sh.querySelector('[data-a="x"]').getBoundingClientRect();
    const rowsW=[...sh.querySelectorAll('.arow')].map(a=>{const q=a.getBoundingClientRect();return q.right<=r.right+1&&q.left>=r.left-1}).every(Boolean);
    return{top:r.top,bot:r.bottom,vh:innerHeight,xv:x.top>=r.top&&x.bottom<=r.bottom+1,rowsW,sc:sh.scrollHeight>sh.clientHeight}});
  ok(s.top>=0&&s.bot<=s.vh&&s.xv&&s.rowsW,'360×640: Fenster im Bild, alle sechs Zeilen innerhalb der Breite, „Schließen“ nach dem Scrollen sichtbar '+JSON.stringify(s));
  await p2.click('#sheet [data-a="x"]');await p2.waitForTimeout(250);ok(await p2.evaluate(()=>document.getElementById('modal').hidden),'360×640: „Schließen“ funktioniert');
  ok(p2.errs.length===0,'360×640 ohne Skriptfehler: '+p2.errs.join('|'));
  await b.close();console.log(`Seelenpfad: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
