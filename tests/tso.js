/* Tests für die Sonder-Monster im Endlosen Turm (Patch 4.33, CLAUDE.md §84).
   Aufruf: node tests/tso.js <www> [Port]
   Ohne Port: reine Logik (Staffelung, +10-Minuten-Stapeln mit Deckel, Prozent nie herabgestuft, Spielstand-Reparatur, Würfeln mit Abkühlzeit,
   Verteilung, Auszahlung, Buffs auf Kampfwerte und Belohnung) und Quelltext (keine Allokation im Bildtakt, Ladereihenfolge, keine Bilder).
   Mit Port (Server auf <www>, Playwright): echte Etagen mit Sonder-Monster, Sieg und Auszahlung, Buff-Leiste, Countdown, Turm-Ansicht bei 360×640,
   alter Spielstand, Neustart-Persistenz, Ablauf. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const raw=f=>fs.readFileSync(path.join(W,f),'utf8'),src=f=>raw(f).replace(/\/\*[\s\S]*?\*\//g,'');
const ctx={};vm.createContext(ctx);
vm.runInContext(raw('data.js')+'\n'+raw('tower.js')+'\n'+raw('tso.js')+'\nthis.TSO=TSO;this.rng=rng;this.TOWER=TOWER;this.growth=growth;this.foeAtkK=foeAtkK;',ctx,{filename:'tso'});
const TSO=ctx.TSO,rng=ctx.rng,T=TSO.T,MIN=60000;

console.log('1) Staffelung des Prozentwerts');
{const g=F=>TSO.pctOf('gold',F);
 ok(g(1)===25&&g(19)===25&&g(20)===50&&g(49)===50&&g(50)===75&&g(99)===75&&g(100)===100&&g(199)===100&&g(200)===150&&g(299)===150&&g(300)===200,'EP-Buff: Etage 1–19 +25 %, 20–49 +50 %, 50–99 +75 %, 100–199 +100 %, 200–299 +150 %, ab 300 +200 %');
 ok(g(1e9)===200&&g(0)===25&&g(-5)===25&&g(NaN)===25&&g('x')===25&&g(undefined)===25&&g(Infinity)===200&&Number.isFinite(g(1e300)),'Staffelung bleibt bei Unsinn und sehr hohen Etagen endlich (kein NaN, kein Infinity)');
 let mono=true;for(const k of TSO.KEYS){let p=0;for(let F=1;F<=1000;F++){const v=TSO.pctOf(k,F);if(v<p||!Number.isFinite(v))mono=false;p=v}}
 ok(mono,'alle vier Typen: Prozent steigt mit der Etage nie ab');
 ok(TSO.pctOf('aether',1)===15&&TSO.pctOf('aether',50)===25&&TSO.pctOf('aether',150)===35&&TSO.pctOf('wut',1)===10&&TSO.pctOf('wut',50)===15&&TSO.pctOf('wut',150)===25&&TSO.pctOf('glimmer',1)===25&&TSO.pctOf('glimmer',50)===50&&TSO.pctOf('glimmer',150)===75,'Äther-Wächter 15/25/35 %, Wut-Schreiter 10/15/25 %, Glimmer-Koloss 25/50/75 % (Etage 1/50/150)');
 ok(TSO.pctOf('gibtsnicht',10)===0,'unbekannter Typ: 0 %')}

console.log('2) +10 Minuten stapeln (Zeitstempel, Deckel)');
{const now=1e12,buf={};
 const a=TSO.stack(buf,'gold',5,now);
 ok(a.p===25&&buf.gold.u===now+10*MIN&&a.added===10*MIN&&a.rest===10*MIN&&!a.up,'erster Sieg: +25 %, Ablauf in genau 10 Minuten');
 const b=TSO.stack(buf,'gold',5,now+4*MIN);
 ok(buf.gold.u===now+4*MIN+16*MIN&&b.rest===16*MIN&&b.added===10*MIN,'zweiter Sieg nach 4 Minuten: Restzeit 6 + 10 = 16 Minuten');
 ok(TSO.left(buf,'gold',now+4*MIN)===16*MIN&&TSO.pct(buf,'gold',now+4*MIN)===25,'left()/pct() lesen Rest und Prozent');
 let t=now+4*MIN;for(let i=0;i<30;i++)TSO.stack(buf,'gold',5,t);
 ok(TSO.left(buf,'gold',t)===99*MIN&&buf.gold.u===t+99*MIN,'Deckel: Restzeit nie über 99 Minuten, auch nach 30 weiteren Siegen');
 const c=TSO.stack(buf,'gold',5,t);ok(c.added===0&&c.rest===99*MIN,'am Deckel: „hinzugefügt“ = 0, Rest bleibt 99:00');
 const e={};TSO.stack(e,'gold',60,now);const lo=TSO.stack(e,'gold',3,now+MIN);
 ok(e.gold.p===75&&!lo.up&&lo.p===75,'Prozent wird nie herabgestuft: aktiver +75 % bleibt bei einem Sieg auf niedriger Etage (+25 %)');
 const hi=TSO.stack(e,'gold',130,now+2*MIN);ok(e.gold.p===100&&hi.up&&hi.was===75,'stärkeres Monster hebt auf +100 % an (Anzeige „up“)');
 const ex={};TSO.stack(ex,'gold',130,now);const after=TSO.stack(ex,'gold',3,now+11*MIN);
 ok(ex.gold.p===25&&after.rest===10*MIN&&!after.up,'abgelaufener Buff zählt nicht mehr: neuer Sieg beginnt mit dem Wert der neuen Etage und 10 Minuten');
 ok(TSO.left(buf,'gold',buf.gold.u)===0&&TSO.pct(buf,'gold',buf.gold.u)===0&&TSO.mul(buf,'gold',buf.gold.u)===1,'genau zur Ablaufzeit: Buff ist aus (0 Rest, 0 %, Faktor 1)');
 ok(TSO.left(null,'gold',now)===0&&TSO.left({},'gold',now)===0&&TSO.mul(undefined,'wut',now)===1,'leere oder fehlende Buff-Tabelle: kein Buff, kein Fehler');
 const o={};TSO.stack(o,'aether',60,now);TSO.stack(o,'aether',60,now);ok(o.aether.u===now+30*MIN,'Äther-Wächter: 15 Minuten je Sieg, Deckel 30');
 ok(TSO.stack({},'unbekannt',1,now)===null,'unbekannter Typ: kein Buff');
 const two={};TSO.stack(two,'gold',60,now);TSO.stack(two,'wut',60,now);ok(Object.keys(two).length===2&&two.gold.p===75&&two.wut.p===15,'Buffs verschiedener Typen laufen getrennt')}

console.log('3) Spielstand (save.twr.sp und save.twr.buf)');
{const now=1e12;
 const fresh=TSO.migrate({best:3,ms:{},tsp:0,dn:0,runs:0},now);
 ok(fresh.sp&&fresh.sp.t===0&&fresh.sp.since>=TSO.CFG.cooldown&&fresh.sp.n===0&&Object.keys(fresh.buf).length===0&&TSO.KEYS.every(k=>fresh.sp.k[k]===0),'alter Spielstand ohne Felder: sichere Vorgabewerte (sp, buf leer, kein Abkühlen)');
 ok(fresh.best===3,'bestehende Turm-Felder bleiben unberührt');
 const dirty=TSO.migrate({best:1,sp:{t:'x',since:-3,n:NaN,k:{gold:'7',aether:-1,wut:1e99,fremd:5}},buf:{gold:{p:'50',u:now+MIN},aether:{p:-5,u:now+MIN},glimmer:{p:30,u:'bad'},wut:{p:15},fremd:{p:9,u:now},evil:7}},now);
 ok(dirty.sp.t===0&&dirty.sp.since===0&&dirty.sp.n===0&&dirty.sp.k.gold===7&&dirty.sp.k.aether===0&&dirty.sp.k.wut===1e9&&!('fremd' in dirty.sp.k),'kaputte Zähler werden begrenzt oder auf 0 gesetzt, fremde Schlüssel entfernt');
 ok(Object.keys(dirty.buf).join()==='gold'&&dirty.buf.gold.p===50&&dirty.buf.gold.u===now+MIN,'kaputte Buffs (negativ, ohne Zeit, Text, fremd) fallen weg, ein gültiger bleibt');
 const far=TSO.migrate({buf:{gold:{p:100,u:now+10*24*3600*1000}}},now);ok(far.buf.gold.u===now+99*MIN,'Ablaufzeit weit in der Zukunft (verstellte Uhr) wird auf den Deckel gekappt');
 const once=JSON.stringify(TSO.migrate(JSON.parse(JSON.stringify(dirty)),now));ok(once===JSON.stringify(dirty),'migrate ist idempotent');
 ok(TSO.migrate(null,now)===null&&TSO.migrate(7,now)===7,'kein Objekt: unverändert zurück (kein Fehler)');
 const rt=TSO.migrate(JSON.parse(JSON.stringify({buf:{gold:{p:75,u:now+37*MIN}},sp:{t:9,since:1,n:2,k:{gold:2}}})),now);ok(rt.buf.gold.p===75&&rt.buf.gold.u===now+37*MIN&&rt.sp.t===9&&rt.sp.since===1,'Speichern und Laden (JSON) behält Prozent und Ablaufzeitpunkt')}

console.log('4) Würfeln, Abkühlzeit, Verteilung');
{const sp=()=>({t:0,since:99,n:0,k:{}});
 const s0=sp();ok(TSO.roll(s0,10,true,()=>0)===null&&s0.since===100&&s0.t===1,'Boss-, Wächter- und Checkpoint-Etagen: nie ein Sonder-Monster (Zähler läuft trotzdem)');
 const s1=sp();ok(TSO.roll(s1,2,false,()=>0)===null,'Etage 1–2: noch keines (ab Etage 3)');
 const s2=sp();ok(TSO.roll(s2,5,false,()=>0)!==null&&s2.since===0&&s2.n===1,'günstiger Wurf auf einer regulären Etage: Sonder-Monster, Abkühlzeit beginnt');
 let blocked=true;for(let i=0;i<TSO.CFG.cooldown;i++)if(TSO.roll(s2,5,false,()=>0)!==null)blocked=false;
 ok(blocked,`Abkühlzeit: die nächsten ${TSO.CFG.cooldown} Etagen-Starts bringen keines (auch mit bestem Wurf)`);
 ok(TSO.roll(s2,5,false,()=>0)!==null,'danach ist wieder eines möglich');
 const s3=sp();ok(TSO.roll(s3,5,false,()=>.999)===null,'schlechter Wurf: keines');
 const a=TSO.roll(sp(),9,false,rng(TSO.seedOf(9,4))),b=TSO.roll(sp(),9,false,rng(TSO.seedOf(9,4)));ok(a===b,'gleiche Etage + gleicher Wurfzähler = gleiches Ergebnis (nachvollziehbar, kein Math.random)');
 let spawns=0,N=40000;const cnt={gold:0,aether:0,glimmer:0,wut:0},s=sp();
 for(let i=0;i<N;i++){const F=4+(i%37)*3,k=TSO.roll(s,F%10===0?F+1:F,false,rng(TSO.seedOf(F,s.t)));if(k){spawns++;cnt[k]++}}
 const rate=spawns/N;ok(rate>.08&&rate<.12,`Häufigkeit auf regulären Etagen etwa 10 % (selten, aber regelmäßig): ${(rate*100).toFixed(1)} %`);
 const sh=k=>cnt[k]/spawns;ok(Math.abs(sh('gold')-.40)<.04&&Math.abs(sh('aether')-.25)<.04&&Math.abs(sh('glimmer')-.20)<.04&&Math.abs(sh('wut')-.15)<.04,`Verteilung 40/25/20/15 %: ${TSO.KEYS.map(k=>(sh(k)*100).toFixed(0)).join('/')}`);
 ok(TSO.pick(()=>0)==='gold'&&TSO.pick(()=>.999999)==='wut','pick: Randwerte liefern gültige Typen');
 ok(TSO.eligible({since:3},3,false)&&!TSO.eligible({since:2},3,false)&&!TSO.eligible({since:99},2,false)&&!TSO.eligible({since:99},50,true),'eligible: Abkühlzeit, Mindestetage, Spezialetage')}

console.log('5) Kampfwerte und Auszahlung');
{const f={mhp:1000,atk:100,name:'x'};TSO.shape(f,'glimmer');ok(f.sp==='glimmer'&&f.mhp===1500&&Math.abs(f.atk-85)<1e-9&&f.name==='Glimmer-Koloss','Glimmer-Koloss: 1,5× Lebenspunkte, 0,85× Angriff');
 const w={mhp:1000,atk:100};TSO.shape(w,'wut');ok(w.mhp===1000&&w.atk===125&&w.name==='Wut-Schreiter','Wut-Schreiter: 1,25× Angriff');
 const g={mhp:1000,atk:100};TSO.shape(g,'gold');ok(g.mhp===1000&&g.atk===100&&g.name==='Gold-Monster','Gold-Monster: Werte wie ein Elitegegner (Etage bestimmt die Stärke)');
 const u={mhp:5,atk:5};TSO.shape(u,'gibtsnicht');ok(u.sp===undefined&&u.mhp===5,'unbekannter Typ ändert nichts');
 const tw={sp:TSO.migrate({},1e12).sp,buf:{}};const a=TSO.award(tw,'glimmer',30,200,1e12);
 ok(a.gold===12000&&tw.sp.k.glimmer===1&&tw.buf.glimmer.p===25&&a.p===25,'Glimmer-Koloss: Bonus-Gold = Gegnerstufe × 60 (200 → 12.000), Zähler +1, Gold-Buff +25 % auf Etage 30');
 const hi=TSO.award({sp:TSO.migrate({},1).sp,buf:{}},'glimmer',500,9e9,1e12);ok(hi.gold===500000&&Number.isFinite(hi.gold),'Bonus-Gold ist gedeckelt (500.000), auch bei riesiger Stufe');
 const ng=TSO.award({sp:TSO.migrate({},1).sp,buf:{}},'gold',30,200,1e12);ok(ng.gold===0&&ng.p===50,'Goldenes EP-Monster: kein Bonus-Gold, +50 % auf Etage 30');
 ok(TSO.award({sp:TSO.migrate({},1).sp,buf:{}},'x',1,1,1)===null,'unbekannter Typ: keine Auszahlung')}
{const now=1e12,H=()=>[{gm:1,atk:100},{gm:1.12,atk:200}];
 const buf={};TSO.stack(buf,'aether',60,now);TSO.stack(buf,'wut',60,now);const hs=H();TSO.apply(hs,buf,now+MIN);
 ok(Math.abs(hs[0].gm-1.25)<1e-9&&Math.abs(hs[0].atk-115)<1e-9&&Math.abs(hs[1].gm-1.12*1.25)<1e-9&&Math.abs(hs[1].atk-230)<1e-9,'Kampfstart: Kunstleisten-Faktor ×1,25 (Äther-Wächter auf Etage 60: +25 %) und Angriff ×1,15 (Wut-Schreiter) für alle Helden');
 const h2=H();TSO.apply(h2,buf,buf.aether.u+1);ok(h2[0].gm===1&&h2[0].atk===100,'nach Ablauf: keine Wirkung');
 const h3=H();TSO.apply(h3,{},now);TSO.apply(h3,null,now);ok(h3[0].gm===1,'ohne Buffs: unverändert, kein Fehler');
 const eb={};TSO.stack(eb,'gold',60,now);TSO.stack(eb,'glimmer',60,now);const Rw={xp:1000,gold:2000,lines:[]};TSO.boost(Rw,eb,now+MIN);
 ok(Rw.xp===1750&&Rw.xpB===750&&Rw.gold===3000&&Rw.goldB===1000,'Belohnung: +75 % EP (Etage 60) und +50 % Gold');
 const Rz={xp:0,gold:0};TSO.boost(Rz,eb,now);ok(Rz.xp===0&&Rz.gold===0&&Rz.xpB===undefined,'ohne EP oder Gold in der Belohnung: nichts addiert');
 const Rx={xp:1000,gold:10};TSO.boost(Rx,eb,eb.gold.u+1);ok(Rx.xp===1000,'abgelaufener EP-Buff: keine Zusatz-EP');
 const Rr={xp:3,gold:0};const e3={};TSO.stack(e3,'gold',1,now);TSO.boost(Rr,e3,now);ok(Rr.xp===4&&Number.isInteger(Rr.xp),'Rundung: ganze Zahlen (3 EP +25 % → 4)')}
{ok(TSO.fmtT(0)==='00:00'&&TSO.fmtT(1)==='00:01'&&TSO.fmtT(599000)==='09:59'&&TSO.fmtT(600000)==='10:00'&&TSO.fmtT(99*MIN)==='99:00'&&TSO.fmtT(NaN)==='00:00'&&TSO.fmtT(-5)==='00:00'&&TSO.fmtT(undefined)==='00:00','Anzeige MM:SS (auch 99:00, ungültig = 00:00, aufgerundet auf volle Sekunden)');
 const L=TSO.active({gold:{p:50,u:1e12+MIN},wut:{p:15,u:5}},1e12);ok(L.length===1&&L[0].k==='gold'&&L[0].left===MIN,'active(): nur laufende Buffs')}


console.log('5b) Turm-Skalierung bis in sehr hohe Etagen (keine NaN/Infinity)');
{const TW=ctx.TOWER,gr=ctx.growth,ak=ctx.foeAtkK;let fin=true,mono=true,pL=0,det='';
 for(const F of [1,2,9,10,11,50,99,100,101,199,200,201,500,1e3,1e4,1e5,1e6,1e7,1e9]){const L=TW.level(F),g=gr(L),hp=Math.round(800*g*2.4),atk=90*g*1.2*ak(g),def=40*Math.sqrt(g);
   if(![L,g,hp,atk,def].every(Number.isFinite)||L<pL){fin=false;det+=' F'+F}pL=L;if(!(hp>0&&atk>0&&def>0))mono=false}
 ok(fin&&mono,'Gegnerstufe, Wachstum, LP, ANG und VER sind bis Etage 1.000.000.000 endlich, positiv und steigen nie ab'+det);
 ok(TW.level(100)===506&&TW.level(101)===510&&TW.level(200)===906&&TW.level(201)===909,'Stufenkurve unverändert: 6+5·F bis 100, danach +4 bis 200, danach +3');
 ok(TW.level(NaN)===TW.level(1)&&TW.level(-4)===TW.level(1)&&TW.level('x')===TW.level(1)&&TW.level(0)===TW.level(1),'ungültige Etagen zählen als Etage 1');
 let grid=true;for(let F=1;F<=400;F++){const b=TW.isBoss(F),c=TW.isCP(F);if(b!==(F%10===0)||c!==b)grid=false}ok(grid,'Boss- und Checkpoint-Etagen: jede 10. Etage (nur dort kann kein Sonder-Monster erscheinen)');
 ok(TW.cpOf(0)===0&&TW.cpOf(9)===0&&TW.cpOf(10)===10&&TW.cpOf(25)===20,'Checkpoint-Einstieg wie bisher')}

console.log('6) Quelltext');
const lg=src('tso.js'),fx=src('tsofx.js'),game=src('game.js'),meta=src('meta.js'),idx=raw('index.html'),css=raw('style.css'),tv=src('towerview.js');
ok(!/document|canvas|localStorage|\bsave\b|getContext|requestAnimationFrame|Math\.random|Date\.now|setTimeout|setInterval/.test(lg),'tso.js ist reine Logik (kein DOM, kein Spielstand, kein Zufall, keine Uhr: now kommt vom Aufrufer)');
{const i=fx.indexOf('function mark('),j=fx.indexOf('const ICON',i),body=fx.slice(i,j);
 ok(i>0&&j>i,'mark() gefunden');
 ok(!/=>|\bnew\b|\bfunction\b(?!\s*mark)|\bObject\.|\bArray\b|\[\s*\]|\{\s*\w+\s*:|`|\.map\(|\.filter\(|\.slice\(|\.concat\(|\.push\(|createRadialGradient|createLinearGradient|createElement|getImageData/.test(body.replace(/^function mark/,'')),'mark() (Bildtakt) legt keine Objekte, Listen, Funktionen, Verläufe oder Zeichenketten an');
 const sy=fx.slice(fx.indexOf('function sym('),i);ok(!/=>|\bnew\b|\bObject\.|\bArray\b|`|createRadialGradient|createElement/.test(sy.replace(/^function sym/,'')),'sym() (Symbole) legt ebenfalls nichts an: nur Pfade')}
ok(!/requestAnimationFrame/.test(fx)&&/setInterval\(refresh,CFG\.tick\)/.test(fx)&&TSO.CFG.chance>0,'Anzeige wird mit einem Sekunden-Zeitgeber aufgefrischt, nicht im Bildtakt');
{const o=['tower.js','tso.js','tsofx.js','draw.js','game.js','meta.js','towerview.js'].map(f=>idx.indexOf('src="'+f+'"'));ok(o.every((v,i)=>v>0&&(!i||v>o[i-1])),'Ladereihenfolge: tower.js, tso.js, tsofx.js, draw.js, game.js, meta.js, towerview.js')}
ok(/id="tsoHud"/.test(idx)&&!/id="twBuf"/.test(idx),'#tsoHud im Kampf-Feld; die Turm-Chips entstehen in towerview.js');
ok(/TSO\.migrate\(TOWER\.migrate\(save\.twr,save\.tower\),Date\.now\(\)\)/.test(game),'game.js: Spielstand wird nach dem Laden mit TSO.migrate repariert');
ok(/TSO\.apply\(heroes,save\.twr\.buf,Date\.now\(\)\)/.test(game)&&/TSO\.boost\(Rw,save\.twr\.buf,Date\.now\(\)\)/.test(game)&&/if\(d\.sp\)TSO\.shape\(f,d\.sp\)/.test(game)&&/if\(f\.sp\)TSOFX\.mark\(c,f,p,time\)/.test(game),'game.js: Kampfstart (apply), Belohnung (boost), Gegner (shape) und Zeichnen (mark) eingehängt');
ok(/TSO\.roll\(sp,F,fl\.boss\|\|!!fl\.ward,rng\(TSO\.seedOf\(F,sp\.t\)\)\)/.test(meta)&&/TSO\.award\(T,sd\.tsoK,F,fl\.L,Date\.now\(\)\)/.test(meta),'meta.js (runTower): würfeln beim Start, auszahlen nach dem Sieg; Boss-/Wächter-Etagen sind ausgenommen');
ok(/\.tso\.gold\{/.test(css)&&/\.tsohud\{/.test(css)&&/\.twbuf\{/.test(css)&&/@keyframes tsopl/.test(css),'CSS für Buff-Leiste und Turm-Chips');
ok(!fs.readdirSync(path.join(W,'img')).some(f=>/tso|sonder-?monster|goldmonster/i.test(f)),'keine neuen Bilder in www/img (alles prozedural)');

if(!PORT){console.log(`\nTurm-Sonder-Monster (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ── Browser ── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const mkPage=async(init)=>{const c=await b.newContext({viewport:{width:360,height:640}});if(init)await c.addInitScript(init[0],init[1]);const pg=await c.newPage();pg.errs=[];pg.on('pageerror',x=>pg.errs.push(x.message+' @'+String(x.stack||'').split('\n').slice(1,2).join(' ').trim()));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
    await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
    await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT);return pg};
  const pg=await mkPage();
  console.log('7) Echte Etagen');
  const F=await pg.evaluate(()=>{const found={};for(const F of [4,6,7,8,12,13,14,16]){for(let t=0;t<4000;t++){const sp={t,since:99,n:0,k:{}};const k=TSO.roll(sp,F,false,rng(TSO.seedOf(F,t)));if(k&&!found[k])found[k]={F,t}}}return found});
  ok(TSO.KEYS.every(k=>F[k]),'für alle vier Typen gibt es Etagen/Würfe, die es auslösen: '+JSON.stringify(F));
  const start=async(o,buf)=>{await pg.evaluate(([o,buf])=>{const T=__ae.save.twr;T.best=o.F-1;T.sp.t=o.t;T.sp.since=99;T.buf=buf||{};closeModal();runTower(o.F)},[o,buf]);await pg.waitForTimeout(1500)};
  for(const k of TSO.KEYS){await start(F[k]);
    const r=await pg.evaluate(()=>{const wv=sd.waves.map(w=>w.filter(d=>d.sp).map(d=>d.sp)),cnt=sd.waves.reduce((a,w)=>a+w.filter(d=>d.sp).length,0);wave=1;spawnWave();return{k:sd.tsoK,wv,cnt,foes:foes.map(f=>({sp:f.sp||null,name:f.name,elite:f.elite,hp:f.mhp,n:foes.length})),t:__ae.save.twr.sp.t,since:__ae.save.twr.sp.since,twF:sd.twF}});
    ok(r.k===k&&r.cnt===1&&r.wv[1].length===1,`${T[k].n}: genau ein Sonder-Monster, in der zweiten Welle`);
    ok(r.foes.filter(f=>f.sp===k).length===1&&r.foes.find(f=>f.sp===k).name===T[k].s&&r.foes.find(f=>f.sp===k).elite,`${T[k].n}: im Kampf ein Elite-Gegner mit Namen „${T[k].s}“`);
    ok(r.since===0&&r.t===F[k].t+1,'Wurf gezählt, Abkühlzeit gestartet (im Spielstand)')}
  await pg.waitForTimeout(100);
  {const d=await pg.evaluate(()=>{const T=__ae.save.twr,out=[];for(const f of [5,10,15,20,25,30]){const fl=TOWER.floor(f);let t=0;for(;t<5000;t++){const sp={t,since:99,n:0,k:{}};if(TSO.roll(sp,f,false,rng(TSO.seedOf(f,t))))break}
       T.best=f-1;T.sp.t=t;T.sp.since=99;T.buf={};closeModal();runTower(f);out.push([f,fl.boss||!!fl.ward,t<5000,!!sd.tsoK,sd.waves.some(w=>w.some(x=>x.sp))])}return out});
   ok(d.every(r=>r[1]&&r[2]&&!r[3]&&!r[4]),'Etage 5, 10, 15, 20, 25, 30 (Wächter und Bosse): selbst mit einem Wurf, der auf einer regulären Etage ein Sonder-Monster brächte, bleibt es aus: '+JSON.stringify(d.map(r=>r[0]+':'+(r[3]?'JA':'nein'))))}
  console.log('8) Sieg und Auszahlung');
  for(const k of ['gold','glimmer']){await start(F[k]);
    const r=await pg.evaluate(()=>{const Rw={gems:0,gold:100,xp:200,items:[],ess:{},star:0,book:0,lines:[],next:null};sd.win(Rw);const T=__ae.save.twr,e=T.buf;return{lines:Rw.lines.join(' | '),gold:Rw.gold,buf:JSON.parse(JSON.stringify(e)),cnt:T.sp.k}});
    ok(new RegExp(T[k].n+' besiegt').test(r.lines)&&/\+10:00/.test(r.lines)&&/Rest 10:00/.test(r.lines),`${T[k].n}: Sieg meldet den Buff mit „+10:00 (Rest 10:00)“: ${r.lines.split(' | ').find(l=>/besiegt:/.test(l)).replace(/<[^>]+>/g,'')}`);
    ok(r.buf[k]&&r.buf[k].p===TSO.pctOf(k,F[k].F)&&Math.abs(r.buf[k].u-Date.now()-600000)<5000&&r.cnt[k]===1,'Buff im Spielstand: Prozent der Etage, Ablauf in 10 Minuten, Zähler 1');
    if(k==='glimmer')ok(r.gold===100+60*(await pg.evaluate(()=>TOWER.floor(sd.twF).L)),'Glimmer-Koloss: Bonus-Gold = Gegnerstufe × 60 zusätzlich')}
  {await start(F.gold,{});await pg.evaluate(()=>{const Rw={gems:0,gold:0,xp:0,items:[],ess:{},star:0,book:0,lines:[]};sd.win(Rw)});
   const t0=await pg.evaluate(()=>__ae.save.twr.buf.gold.u);
   await start(F.gold,JSON.parse(await pg.evaluate(()=>JSON.stringify(__ae.save.twr.buf))));await pg.evaluate(()=>{const Rw={gems:0,gold:0,xp:0,items:[],ess:{},star:0,book:0,lines:[]};sd.win(Rw)});
   const t1=await pg.evaluate(()=>__ae.save.twr.buf.gold.u);ok(Math.abs((t1-t0)-600000)<8000,`zweiter Sieg über ein goldenes EP-Monster: +10 Minuten auf die Restzeit (Differenz ${Math.round((t1-t0)/1000)} s)`)}
  {await start(F.gold,{gold:{p:100,u:Date.now()+300000}});await pg.evaluate(()=>{const Rw={gems:0,gold:0,xp:0,items:[],ess:{},star:0,book:0,lines:[]};sd.win(Rw)});
   const r=await pg.evaluate(()=>__ae.save.twr.buf.gold);ok(r.p===100&&r.u-Date.now()>890000&&r.u-Date.now()<910000,'aktiver +100 % bleibt bei niedrigerem Monster erhalten, Rest 5:00 + 10:00')}
  console.log('9) Buffs im Kampf, Belohnung, Neustart');
  {await pg.evaluate(()=>{__ae.save.twr.buf={};closeModal();runTower(1)});await pg.waitForTimeout(1200);
   const b0=await pg.evaluate(()=>heroes.map(h=>[h.gm,h.atk]));
   await pg.evaluate(()=>{const T=__ae.save.twr,n=Date.now();T.buf={aether:{p:25,u:n+600000},wut:{p:15,u:n+600000}};closeModal();runTower(1)});await pg.waitForTimeout(1200);
   const b1=await pg.evaluate(()=>heroes.map(h=>[h.gm,h.atk]));
   ok(b1.every((h,i)=>Math.abs(h[0]/b0[i][0]-1.25)<1e-6&&Math.abs(h[1]/b0[i][1]-1.15)<1e-6),'Kampfstart mit Äther-Wächter-Buff (+25 %) und Wut-Buff (+15 %): Kunstleiste ×1,25 und Angriff ×1,15 bei allen Helden')}
  {await pg.evaluate(()=>{const T=__ae.save.twr,n=Date.now();T.buf={gold:{p:50,u:n+600000},glimmer:{p:50,u:n+600000}};closeModal();runTower(1)});await pg.waitForTimeout(1200);
   await pg.evaluate(()=>{phase='end';sd.xp=1000;sd.goldGain=0;victory()});await pg.waitForTimeout(3500);
   const m=await pg.evaluate(()=>({t:document.getElementById('modal').textContent,hidden:document.getElementById('modal').hidden}));
   ok(!m.hidden&&/EP-Buff: \+500 EP/.test(m.t)&&/\+1\.500 EP/.test(m.t),'Siegfenster (echter victory()-Ablauf): „EP-Buff: +500 EP“ und Summe +1.500 EP bei 1.000 Grund-EP und +50 %');
   ok(/Gold-Buff: \+\d/.test(m.t),'Siegfenster zeigt auch den Gold-Buff');await pg.evaluate(()=>closeModal())}
  {const stored=await pg.evaluate(()=>{const n=Date.now();__ae.save.twr.buf={gold:{p:75,u:n+1500000}};store();return localStorage.getItem(SKEY)});
   const pg2=await mkPage([([k,v])=>{try{if(!localStorage.getItem(k))localStorage.setItem(k,v)}catch(e){}},[await pg.evaluate(()=>SKEY),stored]]);
   const r=await pg2.evaluate(()=>({b:__ae.save.twr.buf,sp:!!__ae.save.twr.sp,left:TSO.left(__ae.save.twr.buf,'gold',Date.now())}));
   ok(r.b.gold&&r.b.gold.p===75&&r.left>1450000&&r.left<1500000&&r.sp,'Neustart: gespeicherter Buff läuft weiter (Zeitstempel, nicht Kampfzeit): Rest ~25:00');
   await pg2.waitForTimeout(100);ok(pg2.errs.length===0,'neuer Start ohne Konsolenfehler');await pg2.context().close()}
  {const pg3=await mkPage([([k,v])=>{try{if(!localStorage.getItem(k))localStorage.setItem(k,v)}catch(e){}},['x',''] ]);
   const old=await pg3.evaluate(()=>{const S=JSON.parse(JSON.stringify(__ae.save));S.twr={best:12,ms:{10:1},tsp:3,dn:2,runs:4};S.tut=Object.assign(S.tut||{},{});return{S,key:SKEY}});await pg3.context().close();
   const pg4=await mkPage([([k,v])=>{try{if(!localStorage.getItem(k))localStorage.setItem(k,v)}catch(e){}},[old.key,JSON.stringify(old.S)]]);
   const r=await pg4.evaluate(()=>{const T=__ae.save.twr;show('vTower');TWV.render();return{best:T.best,sp:T.sp,buf:T.buf,ok:!!document.getElementById('twBuf'),errs:0}});
   ok(r.best===12&&r.sp&&r.sp.t===0&&r.sp.since>=3&&Object.keys(r.buf).length===0&&r.ok,'Spielstand von vor diesem Patch (nur best/ms/tsp/dn/runs): Felder sicher ergänzt, Turm öffnet, Bestwert 12 bleibt');
   const bad=await pg4.evaluate(()=>{__ae.save.twr.buf={gold:{p:'x',u:'y'},wut:null,aether:{p:20,u:Date.now()+5000}};__ae.save.twr=TSO.migrate(__ae.save.twr,Date.now());TWV.render();return Object.keys(__ae.save.twr.buf).join()});
   ok(bad==='aether','Spielstand mit kaputtem Buff-Eintrag: nur der gültige bleibt');ok(pg4.errs.length===0,'alter Spielstand ohne Konsolenfehler');await pg4.context().close()}
  console.log('10) Anzeige bei 360×640');
  {await start(F.gold,{});await pg.evaluate(()=>{const n=Date.now();__ae.save.twr.buf={gold:{p:100,u:n+95*60000+5000},aether:{p:35,u:n+25*60000},glimmer:{p:75,u:n+9*60000},wut:{p:25,u:n+61000}};TSOFX.refresh()});await pg.waitForTimeout(200);
   const h=await pg.evaluate(()=>{const el=document.getElementById('tsoHud'),r=el.getBoundingClientRect(),f=document.getElementById('field').getBoundingClientRect(),bar=document.querySelector('.bbar').getBoundingClientRect();
     return{hid:el.hidden,chips:el.children.length,top:r.top,left:r.left,right:r.right,bottom:r.bottom,fl:f.left,fr:f.right,ft:f.top,fb:f.bottom,bb:bar.bottom,txt:el.textContent,sw:document.documentElement.scrollWidth,vw:innerWidth}});
   ok(!h.hid&&h.chips===4,'Kampf: vier Buff-Chips sichtbar (EP, Leiste, Gold, Angriff)');
   ok(/\+100 % EP/.test(h.txt)&&/\+35 % Leiste/.test(h.txt)&&/\+75 % Gold/.test(h.txt)&&/\+25 % ANG/.test(h.txt)&&/95:0\d/.test(h.txt)&&/\d\d:\d\d/.test(h.txt),'Chips: „+100 % EP“ mit Countdown MM:SS (hier 95:0x), „+35 % Leiste“, „+75 % Gold“, „+25 % ANG“');
   ok(h.left>=h.fl&&h.right<=h.fr&&h.top>=h.ft&&h.top>=h.bb-1&&h.bottom<h.fb*.6&&h.sw<=h.vw,`360×640: Chips liegen im Kampf-Feld, unter der Kopfleiste und überlappen nichts (${Math.round(h.left)}–${Math.round(h.right)} px, oben ${Math.round(h.top)}, unten ${Math.round(h.bottom)})`);
   const c1=await pg.evaluate(()=>document.querySelector('#tsoHud .tso.gold em').textContent);await pg.waitForTimeout(2300);const c2=await pg.evaluate(()=>document.querySelector('#tsoHud .tso.gold em').textContent);
   const s=t=>+t.split(':')[0]*60+ +t.split(':')[1];ok(s(c1)-s(c2)>=1&&s(c1)-s(c2)<=4,`Countdown läuft live (${c1} → ${c2})`);
   await pg.evaluate(()=>TSOFX.pulse('gold',600000));const pl=await pg.evaluate(()=>{const e=document.querySelector('#tsoHud .tso.gold');return{c:e.classList.contains('pl'),d:e.dataset.pl}});
   ok(pl.c&&pl.d==='+10:00','Verlängern: „+10:00“ leuchtet am Chip auf');
   await pg.evaluate(()=>{__ae.save.twr.buf={};TSOFX.refresh()});ok(await pg.evaluate(()=>document.getElementById('tsoHud').hidden),'ohne Buffs: Leiste ist weg (nimmt keinen Platz)')}
  {await pg.evaluate(()=>{const n=Date.now();__ae.save.twr.buf={gold:{p:100,u:n+95*60000},aether:{p:35,u:n+25*60000},glimmer:{p:75,u:n+9*60000},wut:{p:25,u:n+61000}};closeModal();show('vTower');TWV.render()});await pg.waitForTimeout(400);
   const t=await pg.evaluate(()=>{const R=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]},lis=[...document.querySelectorAll('#twBuf li')].map(R),lv=R(document.querySelector('.twlv')),hs=document.querySelector('.twhs'),btn=[...document.querySelectorAll('#twBot button')].map(R),nav=document.querySelector('nav,.nav,#nav'),nb=nav?R(nav)[1]:innerHeight;
     return{lis,lv,spl:getComputedStyle(document.querySelector('.twhs span:nth-child(2)')).display,btnMax:Math.max(...btn.map(b=>b[3])),nb,vw:innerWidth,b2:document.getElementById('twMid').classList.contains('b2'),sw:document.documentElement.scrollWidth}});
   const hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
   ok(t.lis.length===4&&t.lis.every(l=>l[0]>=0&&l[2]<=t.vw),'Turm: vier Chips, alle im Bild');
   ok(t.lis.every(l=>!hit(l,t.lv)),'Turm: kein Chip überdeckt die Ebenen-Anzeige');
   ok(t.b2&&t.spl==='none','Turm: bei zwei oder mehr Buffs wird der Splitter-Zähler ausgeblendet (steht in der Rangliste)');
   ok(t.btnMax<=t.nb+1&&t.sw<=t.vw,`Turm: untere Knöpfe enden vor der Navigation (${Math.round(t.btnMax)} ≤ ${Math.round(t.nb)})`);
   await pg.evaluate(()=>{__ae.save.twr.buf={};TWV.render()});const e=await pg.evaluate(()=>({n:document.querySelectorAll('#twBuf li').length,b2:document.getElementById('twMid').classList.contains('b2'),hs:document.querySelector('.twhs').textContent}));
   ok(e.n===0&&!e.b2&&/Turm-Splitter/.test(e.hs),'Turm ohne Buffs: keine Chips, Splitter-Zähler wieder da')}
  {await pg.evaluate(()=>{__ae.save.twr.buf={gold:{p:50,u:Date.now()+1800}};TSOFX.refresh();show('vBattle')});await pg.waitForTimeout(3200);
   ok(await pg.evaluate(()=>document.getElementById('tsoHud').hidden&&TSO.pct(__ae.save.twr.buf,'gold',Date.now())===0),'Ablauf: nach der Restzeit verschwindet die Anzeige von selbst, der Buff wirkt nicht mehr')}
  ok(pg.errs.length===0,'keine Konsolenfehler im Browser'+(pg.errs.length?': '+pg.errs.slice(0,3).join(' | '):''));
  await b.close();
  console.log(`\nTurm-Sonder-Monster: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
