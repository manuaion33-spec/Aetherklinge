/* Tests für die Auslagerung der 14-Stufen-Zahlen nach www/progression.js (Patch 4.12, Schritt 1, CLAUDE.md §62).
   Beweis, dass die Auslagerung KEINE Spielwerte ändert: alle Zahlen stehen hier fest (Stand vor der Auslagerung) und müssen genau so aus
   PROG und aus den Dateien kommen, die sie vorher selbst enthielten. Dazu Prüfsummen über Wachstum, Ausrüstung, Kunstkraft und im Browser
   über stats() aller 36 Helden × 14 Stufen × 5 Level. Zusätzlich: keine verstreute Konstante und keine feste Schwelle mehr im Code.
   Aufruf: node tests/progression-identitaet.js <www> [Port]   (ohne Port: ohne Browser) */
const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=s=>s.replace(/\/\*[^]*?\*\//g,'').replace(/(^|[^:])\/\/[^\n]*/g,'$1');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const sha=o=>crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

const ctx={console,Math,JSON,Object,Array,Set,Map,String,Number,Date,Symbol,Int16Array,Uint8Array};ctx.window=ctx;vm.createContext(ctx);
for(const f of['progression.js','data.js','abilities.js','story.js','rates.js','sonder.js','modes.js','roster.js','ascend.js','gear.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={PROG,RST,ABIL,ASC,GEAR,RAR,MAXR,evoCost,rn,SUMMON,maxTop}',ctx);
const {PROG,RST,ABIL,ASC,GEAR,RAR,MAXR,evoCost,rn,SUMMON,maxTop}=ctx.X;

console.log('1) PROG: eine eingefrorene Quelle mit den alten Zahlen');
ok(Object.isFrozen(PROG)&&[PROG.UNLOCK,PROG.COST,PROG.CAP,PROG.GROW,PROG.GATE,PROG.ARTP,PROG.LEADER,PROG.LEADER.roster,PROG.LEADER.pool,PROG.GEAR_MUL,PROG.RATES].every(Object.isFrozen),'PROG und alle Tabellen sind eingefroren');
ok(PROG.MIN===1&&PROG.MAX===14,'Stufen 1 bis 14');
ok(same(PROG.UNLOCK,{meister:5,ultra:6,prestige:10,aufstieg:14}),'Freischalt-Stufen: Meister 5, Ultra 6, Prestige 10, Aufstieg 14');
ok(same(PROG.CAP,[0,20,35,50,70,100,120,150,170,190,200,210,220,230,250]),'Level-Kappen wie vorher');
ok(same(PROG.GROW,{knee:5,step:.375,at:2.5,tail:.4})&&same(PROG.GATE,{min:.2,lv:40})&&same(PROG.ARTP,{per:.18,max:5}),'Wachstum, Kopplung und Kunstkraft-Parameter wie vorher');
ok(same(PROG.LEADER.roster,{from:1,per:.04,max:1.52})&&same(PROG.LEADER.pool,{per:.05,max:1.5}),'Anführer-Skalierung: Roster .04/1,52, Pool .05/1,5 (zwei Wege, unverändert)');
ok(same(PROG.GEAR_MUL,[0,1,1.25,1.5,1.75,2,2.3,2.6,2.9,3.2,3.7,4.2,4.7,5.2,5.8]),'Ausrüstungs-Stärke wie vorher');
ok(same(PROG.RATES,{1:360000,2:250000,3:170000,4:110000,5:20000,6:35000,7:22000,8:13000,9:8000,10:4500,11:2500,12:2000,13:1200,14:800}),'Raten-Gewichte wie vorher');
ok(Object.values(PROG.RATES).reduce((a,b)=>a+b,0)===999000,'Raten-Summe 999 000 (bekannt, wird erst in Schritt 2 angefasst)');

console.log('2) Dieselben Werte kommen aus den Dateien, die sie früher selbst enthielten');
ok(MAXR===14&&GEAR.MAXR===14&&maxTop(1)===14&&maxTop(9)===14,'MAXR und maxTop = 14');
ok(RAR.slice(1).every((r,i)=>r.max===PROG.CAP[i+1])&&RAR.length===15,'RAR[1..14].max = PROG.CAP');
ok(same(RAR.slice(1).map(r=>r.max),[20,35,50,70,100,120,150,170,190,200,210,220,230,250]),'Level-Kappen im Spiel wie vorher');
ok(same(RAR.slice(1).map(r=>r.n),['Gewöhnlich','Ungewöhnlich','Selten','Episch','Legendär','Mythisch','Göttlich','Astral','Himmlisch','Ewig','Kosmisch','Transzendent','Unendlich','Allmächtig'])&&rn(14)==='Allmächtig','Stufen-Namen unverändert');
{let eq=true;for(let er=0;er<=16;er++){const o={ess:er*4,gold:er*er*500,gems:er>=5?5*(er-4):0,kris:er>=7?er-6:0};if(!same(evoCost(er),o))eq=false}ok(eq,'evoCost(0..16) gleicht der alten Formel')}
ok(GEAR.MUL===PROG.GEAR_MUL&&SUMMON.weights===PROG.RATES,'GEAR.MUL und SUMMON.weights sind dieselben Tabellen wie in PROG');
ok(RST.SC===PROG.LEADER.roster&&RST.GATE===PROG.GATE&&ABIL.LEAD.evPer===.05&&ABIL.LEAD.evMax===1.5,'Anführer und Kopplung lesen PROG');
{let eq=true;for(let s=1;s<=14;s++){const g=s<=5?1+.375*(s-1):2.5*(1+.4*(s-5));if(RST.grow(s-1)!==g)eq=false}
 for(const ev of[-3,NaN,undefined,99])if(!Number.isFinite(RST.grow(ev)))eq=false;ok(eq,'grow(0..13) gleicht bis ins letzte Bit der alten Formel, ungültige Werte bleiben endlich')}
{let eq=true;for(let er=-2;er<=20;er++){const a=1+.18*(Math.max(1,Math.min(5,er|0))-1);if(RST.artP(er)!==a)eq=false}ok(eq,'artP(-2..20) gleicht der alten Formel')}
{const h={rst:1,art:{p:9,t:'x'}};ok(RST.artOf(h,7).p===RST.artP(7)&&RST.artOf(h,7).t==='x'&&h.art.p===9,'artOf: Roster-Held bekommt artP(Stufe), das Original bleibt unverändert');
 const o={art:{p:3}};ok(RST.artOf(o,7)===o.art,'artOf: fremde Helden behalten ihre Kunst')}
ok(ASC.MAX===5&&ASC.rankOf({asc:5},13)===0&&ASC.rankOf({asc:5},14)===5,'Aufstieg gilt weiter erst ab Stufe 14');
ok(sha(RST.growAt?(()=>{const o=[];for(let ev=0;ev<14;ev++)for(const lv of[1,2,5,20,39,40,100])o.push([ev,lv,RST.growAt(ev,lv)]);return o})():0)==='d6e23933b70263223f5ac86653e7b36a19e779d1','Prüfsumme growAt (98 Werte) wie vorher');
ok(sha((()=>{const o=[];for(const t of Object.keys(GEAR.CAP))for(let r=1;r<=14;r++)for(const L of[1,50,200])o.push(GEAR.value(t,r,L));return o})())==='9344fd613633567152486432335f1ca640363d83','Prüfsumme Ausrüstungswerte (504 Werte) wie vorher');
ok(sha((()=>{const o=[];for(let er=1;er<=14;er++)for(const kl of[1,5,10])o.push([ABIL.pwr(er,kl),ABIL.dotMul?ABIL.dotMul(er,kl):0]);return o})())==='b69debfaf4858c56416bd526ea405a90a005c123','Prüfsumme Kunstkraft und DoT (42 Werte) wie vorher');

console.log('3) Quelltext: keine verstreute Konstante, keine feste Schwelle im Code');
{const d=strip(rd('data.js')),r=strip(rd('roster.js')),g=strip(rd('gear.js')),ra=strip(rd('rates.js')),ab=strip(rd('abilities.js')),as=strip(rd('ascend.js')),w=strip(rd('wings.js')),ad=strip(rd('auradata.js')),dr=strip(rd('draw.js'));
 ok(!/MAXR\s*=\s*14/.test(d+g+w+ad),'kein "MAXR=14" mehr in data, gear, wings, auradata');
 ok(!/max:\s*\d{2,3}\}/.test(d.split('RAR[6]')[0].split('const RAR')[1]||'')&&!/RAR\[\d+\]=\{[^}]*max:\d/.test(d),'Level-Kappen stehen nicht mehr in data.js');
 ok(!/const MUL=Object\.freeze\(\[/.test(g)&&!/weights:\{\d/.test(ra),'GEAR.MUL und Raten-Gewichte stehen nicht mehr als Zahlenliste in gear.js und rates.js');
 ok(!/\.375|2\.5\*\(1\+|1\.52|\.18\*\(/.test(r),'roster.js: Wachstum, Anführer-Skalierung und Kunstkraft haben keine eigenen Zahlen mehr');
 ok(!/evPer:\.05|evMax:1\.5/.test(ab)&&!/NEED_ER=14/.test(as),'abilities.js und ascend.js lesen ihre Stufen-Zahlen aus PROG');
 ok(!/evoCost=er=>\(\{ess:er\*4/.test(d),'evoCost-Formel steht nur noch in progression.js');
 ok(!/artP/.test(dr)&&/RST\.artOf\(h,er\)/.test(dr),'draw.js enthält keine Kunstkraft-Formel mehr (formOf ruft RST.artOf auf)');
 const gm=strip(rd('game.js')),me=strip(rd('meta.js'));
 ok(!/\ber>=[56]\b/.test(gm+me)&&!/\bnx>=5\b|\bnx===6\b/.test(me),'game.js und meta.js: keine feste Meister-/Ultra-Schwelle (er>=5, er>=6) mehr');
 ok(!/r\+ev>=10|er>=10\?PATHS|if\(er>=10\)/.test(gm+me),'Prestige-Schwelle der Pfade kommt aus PROG.UNLOCK');
 ok(/const UL=PROG\.UNLOCK;/.test(gm)&&(gm.match(/UL\.meister/g)||[]).length>=10&&(gm.match(/UL\.ultra/g)||[]).length>=6,'game.js nutzt UL.meister / UL.ultra an allen Stellen');
 ok(/\ber>=7\b/.test(gm)&&/\ber>=8\b/.test(gm)&&/h\.er>=10\?' tp'/.test(gm),'rein optische Schwellen (Kachel-Klassen 7, 8 und Rahmen 10) bleiben bewusst unverändert im Render-Teil');
}
{const p=strip(rd('progression.js'));ok(!/document|window|localStorage|requestAnimationFrame|Math\.random|new Date|performance\.|getContext|Image\(/.test(p),'progression.js: kein DOM, kein Speicher, kein Zufall, keine Uhr');
 ok(!/\bsave\b/.test(p)&&!/=>\s*\{[^}]*\bpush\b/.test(p),'progression.js: kein Spielstand, keine Listen-Aufbauten');}

console.log('4) Ladereihenfolge');
{const I=rd('index.html'),p=s=>I.indexOf('<script src="'+s+'"');
 ok(p('progression.js')>0&&p('progression.js')<p('data.js')&&p('data.js')<p('abilities.js'),'progression.js lädt vor data.js');
 ok(['gear.js','ascend.js','wings.js','auradata.js','roster.js','rates.js'].every(f=>p(f)>p('progression.js')),'alle Nutzer laden nach progression.js');
 ok(/<script src="progression\.js"><\/script>\s*<script src="data\.js"><\/script>/.test(I),'progression.js steht unmittelbar vor data.js (Build-Nummer wird davor eingefügt)')}

console.log('5) Lader der Tests kennen progression.js');
{const h=rd('../tests/lib/helfer.js');ok(/DEF_FILES=\['progression\.js','data\.js'/.test(h),'tests/lib/helfer.js lädt progression.js zuerst')}

if(PORT)(async()=>{
  console.log('6) Im echten Spiel: stats() aller Helden über alle Stufen und Level');
  const {chromium}=require('playwright'),b=await chromium.launch(),errs=[];
  try{const pg=await b.newPage();pg.on('pageerror',e=>errs.push(String(e)));
   await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1500);
   const rows=await pg.evaluate(()=>{noStore=true;const o=[];for(const h of HEROES){for(let ev=0;ev<14;ev++)for(const lv of[1,2,20,40,100]){save.owned[h.id]={lv,xp:0,aw:0,at:20,ev,kl:1};const s=stats(h);o.push([h.id,ev,lv,s.atk,s.hp,s.def,s.crit,effR(h),maxLv(h)])}}return o});
   ok(rows.length===2520,'2520 Werte (36 Helden × 14 Stufen × 5 Level), gefunden: '+rows.length);
   ok(sha(rows)==='1733883753a8221466a3c1875d999eeda8fa0010','Prüfsumme aller stats()-Werte wie vor der Auslagerung (0 geänderte Werte)');
   const pick=(id,ev,lv)=>rows.find(r=>r[0]===id&&r[1]===ev&&r[2]===lv);
   ok(same(pick(20,5,40),[20,5,40,1005,5027,257,.12,6,120])&&same(pick(20,13,100),[20,13,100,6864,34318,1756,.12,14,250]),'Stichprobe Hexenmeister: Stufe 6 / Level 40 = 1005 Ang, Stufe 14 / Level 100 = 6864 Ang');
   const res=await pg.evaluate(()=>({ul:UL.meister+'/'+UL.ultra+'/'+UL.prestige+'/'+UL.aufstieg,max:MAXR,asc:typeof ASC!=='undefined'?ASC.rankOf({asc:3},13)+'/'+ASC.rankOf({asc:3},14):'-'}));
   ok(res.ul==='5/6/10/14'&&res.max===14&&res.asc==='0/3','Im Spiel: Schwellen 5/6/10/14, MAXR 14, Aufstieg erst ab 14 ('+JSON.stringify(res)+')');
   ok(errs.length===0,'keine Seitenfehler: '+errs.slice(0,2).join(' | '))
  }catch(e){ok(false,'Browser-Test abgebrochen: '+e.message)}
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
else{console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)}
