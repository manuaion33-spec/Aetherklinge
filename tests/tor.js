/* Tests für das eine Beschwörungstor (ab Patch 0.23). Siehe CLAUDE.md §27.
   Aufruf: node tests/tor.js <www> [Port]   (ohne Port: ohne Browser; mit Port: Tor-Bild, 1×- und 10×-Zug im echten Spiel) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={SUMMON,GATE:SUMMON.GATE,gateCost,gateCan,gatePool,gateHero,gatePull,gateMigrate,GATE_OLD,pullTier,rollWeighted,HEROES,RST,ELS}',ctx);
const {SUMMON,GATE,gateCost,gateCan,gatePool,gateHero,gatePull,gateMigrate,GATE_OLD,pullTier,HEROES:H,RST,ELS}=ctx.X;
const seeded=seed=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}};
const DAY='2026-12-13';

console.log('1) Genau ein Tor');
ok(GATE&&Object.isFrozen(GATE)&&GATE.k==='aether','SUMMON.GATE ist eingefroren und heißt aether');
ok(Object.keys(SUMMON).filter(k=>/^(gate|banner|portal|gates)$/i.test(k)).length===0||Object.keys(SUMMON).filter(k=>/^(banner|portal|gates)$/i.test(k)).length===0,'SUMMON kennt keine Tor-Liste');
ok(SUMMON.myth===undefined&&SUMMON.ten.myth===undefined,'Keine Mythisch-Raten (zweites Tor) mehr');
ok(GATE.c1===5&&GATE.c10===45&&GATE.c10<GATE.c1*10,'Kosten: 1× 5, 10× 45 (10er günstiger)');
const src={};for(const f of['game.js','meta.js','portal3.js','sonder.js','rates.js','index.html','style.css'])src[f]=rd(f);
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/(^|[^:])\/\/.*$/gm,'$1');
for(const f of['game.js','meta.js','portal3.js','sonder.js','index.html']){const t=strip(src[f]);
  for(const [re,name] of [[/\bBANN\b/,'BANN'],[/\bweekWeap\b/,'weekWeap'],[/\bfeatured\b/,'featured'],[/\bsonderInfo\b/,'sonderInfo'],[/(?:id="|\$\(')bannerT/,'bannerT-Chips'],[/save\.banner\b/,'save.banner'],[/save\.bel\b/,'save.bel'],[/save\.stk\b/,'save.stk'],[/save\.spity\b/,'save.spity'],[/save\.sgift\b/,'save.sgift'],[/\bSND\.pull\b/,'SND.pull'],[/\brollHero\b/,'rollHero']])
    ok(!re.test(t),f+': keine Reste von '+name)}
{const t=strip(src['meta.js']);const i0=t.indexOf("k==='summon'"),sum=t.slice(i0,i0+900);
 ok(/subTile\('gate'/.test(sum)&&!/subTile\('(banner|sonder|myth|std)/.test(sum),'Menü „Beschwören“ hat nur die Kachel „gate“')}
{const t=strip(src['portal3.js']);ok(!/\bPORD\b|\bSHOWN\b|swipe|arrow/i.test(t),'portal3.js: keine Tor-Wahl (Pfeile, Wischen, Liste)');
 ok(/GATE_COL/.test(t)&&/pickShow/.test(t)&&/portalRefresh/.test(t),'portal3.js: ein Tor mit Auswahl der Schaufiguren')}
ok(!/id="bannerT"/.test(src['index.html'])&&/id="bInfo"/.test(src['index.html']),'index.html: keine Tor-Chips, dafür die Heldenübersicht');
ok(!/\.bannert|\.tixbar|\.tixn|i\.tix/.test(src['style.css']),'style.css: keine Tor-/Ticket-Regeln mehr');

console.log('2) Pool: nur die 46 Helden, alle Stufen 1–14');
const P=gatePool();ok(P.length===46&&new Set(P.map(h=>h.id)).size===46&&P.every(h=>h.rst),'Pool: genau 46 Roster-Helden');
ok(RST.GROUPS.every((g,i)=>P.filter(h=>RST.groupOf(h)===RST.GROUPS[i]).length>=4),'Pool: mindestens 4 je Rolle');
ok(ELS.length===11&&P.every(h=>ELS.includes(h.el)),'Pool: nur die 11 Elemente');
ok(gateHero(()=>0)===P[0]&&gateHero(()=>1-2**-53)===P[P.length-1]&&gateHero(()=>1)===P[P.length-1],'gateHero: Ränder (0, knapp unter 1, 1)');
{const rnd=seeded(3),seen=new Set(),tiers=new Set();for(let i=0;i<40000;i++){const s={gems:1e9,pity:0},r=gatePull(s,1,false,DAY,rnd);seen.add(r[0].h.id);tiers.add(r[0].tier)}
 ok(seen.size===46,'40 000 Züge erreichen alle 46 Helden ('+seen.size+')');ok(tiers.has(1)&&tiers.has(5)&&tiers.has(8),'Stufen 1, 5, 8 kommen vor')}
{const t=new Set();for(let k=0;k<SUMMON.weights&&0;k++);const W=SUMMON.weights;let all=true;for(let tt=1;tt<=14;tt++)if(!(W[tt]>0))all=false;ok(all,'Alle 14 Stufen haben ein Gewicht')}

console.log('3) Währung: Prüfung, Abzug, fehlende Mittel');
ok(gateCost(1,false)===5&&gateCost(10,false)===45&&gateCost(1,true)===0&&gateCost(10,true)<0&&gateCost(3,false)<0,'gateCost: 1×, 10×, gratis nur 1×, andere Anzahl ungültig');
{const s={gems:4,pity:0},r=gatePull(s,1,false,DAY,seeded(1));ok(r===null&&s.gems===4&&s.pity===0&&!('free'in s),'1× ohne genug Juwelen: null, nichts verändert')}
{const s={gems:44,pity:0};ok(gatePull(s,10,false,DAY,seeded(1))===null&&s.gems===44,'10× mit 44 Juwelen: null')}
{const s={gems:45,pity:0},r=gatePull(s,10,false,DAY,seeded(1));ok(r&&r.length===10&&s.gems===0,'10× mit 45 Juwelen: 10 Ergebnisse, Juwelen 0')}
{const s={gems:7,pity:0};gatePull(s,1,false,DAY,seeded(2));ok(s.gems===2,'1×: genau 5 Juwelen abgezogen')}
for(const bad0 of[NaN,-5,Infinity,undefined,'9'])ok(!gateCan({gems:bad0},1,false,DAY),'Kaputte Juwelen ('+String(bad0)+') verweigert');
ok(!gateCan(null,1,false,DAY)&&gatePull(null,1,false,DAY,seeded(1))===null,'Kein Spielstand: verweigert');
{const s={gems:0,free:'',pity:0};ok(gateCan(s,1,true,DAY),'Gratis-Zug am neuen Tag möglich');const r=gatePull(s,1,true,DAY,seeded(4));
 ok(r&&r.length===1&&s.gems===0&&s.free===DAY,'Gratis-Zug kostet nichts und merkt sich den Tag');
 ok(!gateCan(s,1,true,DAY)&&gatePull(s,1,true,DAY,seeded(4))===null,'Gratis-Zug nur einmal pro Tag');ok(gateCan(s,1,true,'2026-12-14'),'Am nächsten Tag wieder');
 ok(!gateCan({gems:999,free:''},10,true,DAY),'Gratis gilt nicht für den 10er')}

console.log('4) Garantie und 10er-Untergrenze');
{const s={gems:1e6,pity:0},never=()=>0;let hit=-1;for(let i=1;i<=SUMMON.pityAfter+2;i++){const r=gatePull(s,1,false,DAY,never);if(r[0].tier>=SUMMON.pityMin&&hit<0)hit=i}
 ok(hit===SUMMON.pityAfter,'Garantie greift beim Zug '+SUMMON.pityAfter+' (war '+hit+')')}
{const rnd=seeded(5);let good=true;for(let i=0;i<400;i++){const s={gems:45,pity:0},r=gatePull(s,10,false,DAY,rnd);if(!r.some(x=>x.tier>=SUMMON.ten.std))good=false}ok(good,'10er: immer mindestens '+SUMMON.ten.std+'★')}
{const s={gems:1e6,pity:0},p0=s.pity;gatePull(s,1,false,DAY,seeded(6));ok(s.pity>=0&&s.pity<=SUMMON.pityAfter,'Garantiezähler bleibt im Rahmen')}
{const N=60000,rnd=seeded(9);let hi=0;for(let i=0;i<N;i++){const s={pity:-1e9};if(pullTier(s,SUMMON.weights,1,rnd)>=6)hi++}
 const W=SUMMON.weights,e=(W[6]+W[7]+W[8]+W[9]+W[10]+W[11]+W[12]+W[13]+W[14])/1e4,p=hi/N*100;ok(Math.abs(p-e)<.4,'Stufe ≥6: '+p.toFixed(2)+' % (erwartet '+e.toFixed(2)+' %)')}

console.log('5) Alte Spielstände (sechs Tore, Tickets) werden einmal übernommen');
{const s={gems:3,stk:4,spity:2,sgift:1,banner:'x',bel:'y'};const g=gateMigrate(s);
 ok(g===4*GATE.refund&&s.gems===3+g&&s.gate===GATE.k,'Tickets × '+GATE.refund+' als Juwelen erstattet');
 ok(GATE_OLD.every(k=>!(k in s)),'Alle alten Felder entfernt ('+GATE_OLD.join(', ')+')');ok(gateMigrate(s)===0&&s.gems===3+g,'Zweiter Aufruf ändert nichts')}
{const s={gems:5};ok(gateMigrate(s)===0&&s.gems===5&&s.gate===GATE.k,'Ohne Tickets: nichts erstattet, Marke gesetzt')}
{const s={gems:NaN,stk:1e9};const g=gateMigrate(s);ok(g===GATE.cap*GATE.refund&&Number.isFinite(s.gems),'Kaputte Werte: begrenzt statt NaN')}
{const s={stk:-3,gems:2};ok(gateMigrate(s)===0&&s.gems===2,'Negative Tickets: nichts erstattet')}
ok(gateMigrate(null)===0&&gateMigrate(7)===0,'Kein Objekt: 0, kein Fehler');
{const s={gems:10,stk:2};gateMigrate(s);const c=JSON.parse(JSON.stringify(s));ok(c.gate===GATE.k&&c.gems===s.gems&&!('stk'in c),'Spielstand übersteht den JSON-Rundlauf')}

console.log('6) Trennung und Speicher');
{const g=strip(src['rates.js']);ok(!/document|window|getContext|Math\.random\(\)\s*\*[^;]*draw/.test(g.replace(/\(rnd\|\|Math\.random\)/g,'')),'rates.js: nur Logik, kein Zeichencode')}
{const t=strip(src['portal3.js']);const i=t.indexOf('drawAltar'),body=t.slice(i);
 ok(!/Math\.random|new Array|\.map\(|\.filter\(|\{\.\.\./.test(body.slice(0,body.indexOf('portalRefresh',i)>0?undefined:undefined).split('function portalRefresh')[0]||body),'drawAltar: keine Zufallswerte oder Listen im Frame')}
ok(/SHOWHIT/.test(src['portal3.js'])&&/Object\.freeze\(SUMMON\.weights\)/.test(src['rates.js']),'Treffer-Objekte vorab angelegt, Gewichte eingefroren');
{const g=src['game.js'];ok(/gateSig/.test(g)&&/lazyPortraits\(\$\('bInfo'\)\)/.test(g),'Heldenübersicht: baut sich nur bei Änderung neu auf, Bilder lazy')}
{const i=src['index.html'];ok(i.indexOf('rates.js')<i.indexOf('portal3.js')&&i.indexOf('roster.js')<i.indexOf('game.js'),'Ladereihenfolge: rates → portal3, roster → game')}

if(PORT){(async()=>{
  const {chromium,devices}=require('playwright');
  const b=await chromium.launch(),pg=await(await b.newContext({...devices['Pixel 7']})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);
  await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1900);await pg.evaluate(()=>{try{closeModal()}catch(e){}});
  await pg.evaluate(()=>{save.gems=500;save.free='';goView('vSummon')});await pg.waitForTimeout(700);
  const st=await pg.evaluate(()=>({gate:save.gate,chips:document.querySelectorAll('#bannerT').length,btn:['s1','s10','sFree'].map(i=>!!document.getElementById(i)),rows:document.querySelectorAll('#bInfo .grow').length,tiles:document.querySelectorAll('#bInfo .grow button').length,old:['banner','bel','stk','spity','sgift'].filter(k=>k in save)}));
  n++;if(!(st.gate==='aether'&&st.chips===0&&st.btn.every(Boolean)&&st.rows===10&&st.tiles===46&&st.old.length===0)){bad++;console.log('FEHLER: Tor-Bild',JSON.stringify(st))}
  const warte=async()=>{await pg.waitForFunction(()=>!document.getElementById('modal').hidden&&!document.getElementById('s1').disabled,null,{timeout:9000})};
  await pg.evaluate(()=>summon(1,false));await warte();
  const g1=await pg.evaluate(()=>save.gems);n++;if(g1!==495){bad++;console.log('FEHLER: 1× Zug zieht 5 Juwelen ab (Stand',g1,')')}
  await pg.evaluate(()=>closeModal());await pg.waitForTimeout(300);
  await pg.evaluate(()=>summon(10,false));await warte();
  const r10=await pg.evaluate(()=>({g:save.gems,cards:document.querySelectorAll('#sheet .pull').length,txt:document.getElementById('sheet').innerText}));
  n++;if(r10.g!==450){bad++;console.log('FEHLER: 10× Zug zieht 45 Juwelen ab (Stand',r10.g,')')}
  n++;if(r10.cards!==10){bad++;console.log('FEHLER: 10 Karten im Ergebnis (',r10.cards,')')}
  n++;if(!/(Glut|Flut|Hain|Sturm|Licht|Schatten|Frost|Erde|Zeit|Aether|Seuchen) · /.test(r10.txt)){bad++;console.log('FEHLER: Karten zeigen Element und Rolle',r10.txt.slice(0,160))}
  await pg.evaluate(()=>closeModal());
  n++;if(errs.length){bad++;console.log('FEHLER: Seitenfehler',errs.slice(0,2).join(' | '))}
  await b.close();console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Tor-Tests bestanden (mit Browser)`);process.exit(bad?1:0)})()}
else{console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Tor-Tests bestanden (ohne Browser)`);process.exit(bad?1:0)}
