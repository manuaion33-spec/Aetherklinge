/* Batch-Simulation und Grenzwerte der Beschwörung (Issue #18). Siehe CLAUDE.md §48.
   Rein Logik, kein Browser, feste Zufallsfolgen (wiederholbar). Ändert kein Spielverhalten.
   Aufruf: node tests/beschwoerung-batch.js <www> */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www');
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={SUMMON,GATE:SUMMON.GATE,gateCost,gateCan,gatePool,gatePull,rateTotal,RST,riftKind}',ctx);
const {SUMMON,GATE,gateCost,gateCan,gatePool,gatePull,rateTotal,RST,riftKind}=ctx.X;
/* feste Zufallsfolge (gleiche Bauart wie in tests/tor.js) */
const seeded=seed=>{let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}};
const DAY='2026-12-14',W=SUMMON.weights,TOT=rateTotal(),POOL=gatePool();
/* Chi-Quadrat-Schranken bei p = 0,001 (Tabellenwerte) */
const CHI={13:34.53,31:61.10,39:72.05,45:80.08};
const chi=(obs,exp)=>obs.reduce((a,o,i)=>a+(o-exp[i])*(o-exp[i])/exp[i],0);

console.log('0) Regelwerte nicht abgeschwächt');
ok(SUMMON.ten.std>=3&&SUMMON.pityAfter<=60&&SUMMON.pityMin>=5,'10er-Boden ≥ 3, Garantie spätestens nach 60 Zügen, Mindeststufe der Garantie ≥ 5 (Werte: '+SUMMON.ten.std+', '+SUMMON.pityAfter+', '+SUMMON.pityMin+')');

console.log('1) 10 000 Zehnerzüge, je frischer Spielstand');
{const N=10000,rnd=seeded(18),tiers=new Array(15).fill(0),first9=new Array(15).fill(0),heroes=new Map(),roles=new Map();
 let accOk=true,lenOk=true,floorOk=true,rangeOk=true,poolOk=true,pityOk=true,hi=0,tot9=0;
 for(const h of POOL)heroes.set(h.id,0);
 for(let i=0;i<N;i++){const s={gems:GATE.c10,pity:0,free:''},r=gatePull(s,10,false,DAY,rnd);
   if(!r||r.length!==10){lenOk=false;continue}
   if(s.gems!==0)accOk=false;                                    /* genau 45 abgezogen, nie mehr */
   if(!r.some(x=>x.tier>=SUMMON.ten.std))floorOk=false;          /* 10er-Boden */
   if(!(s.pity>=0&&s.pity<SUMMON.pityAfter))pityOk=false;
   r.forEach((x,k)=>{if(!(Number.isInteger(x.tier)&&x.tier>=1&&(x.tier<=14?!x.rift:x.tier<=20&&x.rift===riftKind(x.tier))))rangeOk=false;   /* 15–20 nur als Sonder-Zug (rates.js SUMMON.RIFT) */
     if(!heroes.has(x.h.id))poolOk=false;else{heroes.set(x.h.id,heroes.get(x.h.id)+1);const g=RST.groupOf(x.h);roles.set(g,(roles.get(g)||0)+1)}
     tiers[x.tier]++;if(k<9){first9[x.tier]++;tot9++}})}
 ok(lenOk,'jeder 10er liefert genau 10 Ergebnisse');
 ok(accOk,'Juwelen-Buchhaltung: bei 45 Juwelen bleibt nach jedem 10er genau 0');
 ok(floorOk,'10er-Boden: in allen 10 000 Zügen mindestens Stufe '+SUMMON.ten.std);
 ok(rangeOk&&poolOk,'alle Stufen ganzzahlig (1–14 regulär, 15–20 nur als Sonder-Zug), alle Helden aus dem Pool der '+POOL.length);
 ok(pityOk,'Garantiezähler nach einem 10er immer im Bereich 0 bis '+(SUMMON.pityAfter-1));
 /* die ersten neun Züge eines 10ers werden vom Boden nicht berührt, Pity (max. 9 Züge) greift nicht: reine Gewichte */
 {const exp=[],obs=[];for(let t=1;t<=14;t++){exp.push(tot9*W[t]/TOT);obs.push(first9[t])}
  ok(Math.min(...exp)>5,'Chi-Quadrat zulässig: kleinste erwartete Zahl '+Math.min(...exp).toFixed(1)+' ≥ 5');
  const c=chi(obs,exp);ok(c<CHI[13],'Stufenverteilung (Züge 1–9) passt zu den Gewichten: χ² '+c.toFixed(1)+' < '+CHI[13])}
 {const p5=([5,6,7,8,9,10,11,12,13,14].reduce((a,t)=>a+first9[t],0))/tot9*100,e5=[5,6,7,8,9,10,11,12,13,14].reduce((a,t)=>a+W[t],0)/TOT*100;
  ok(Math.abs(p5-e5)<.5,'Anteil Stufe ≥5: '+p5.toFixed(2)+' % (erwartet '+e5.toFixed(2)+' %)')}
 {const ids=POOL.map(h=>h.id),obs=ids.map(id=>heroes.get(id)),total=obs.reduce((a,b)=>a+b,0),exp=ids.map(()=>total/ids.length),c=chi(obs,exp);
  ok(total===N*10,'Heldenzahl insgesamt '+total);
  ok(ids.length===46&&c<CHI[45],'Heldenverteilung gleichmäßig über '+ids.length+' Helden: χ² '+c.toFixed(1)+' < '+CHI[45]);
  const rc=RST.GROUPS.map(g=>roles.get(g)||0);   /* Gruppen sind Objekte: nach Identität zählen */
  const ex=RST.GROUPS.map(g=>total*POOL.filter(h=>RST.groupOf(h)===g).length/POOL.length);
  ok(rc.length===10&&rc.every((c,i)=>Math.abs(c-ex[i])/ex[i]<.03),'jede der 10 Rollen bekommt ihren Anteil nach Heldenzahl ('+rc.join(', ')+')')}}

console.log('2) Ein durchgehender Spielstand: Garantie über Zuggrenzen hinweg');
{const N=10000,rnd=seeded(77),s={gems:GATE.c10*N,pity:0,free:''},start=s.gems;let run=0,maxRun=0,low=0,all=0,floorOk=true;
 for(let i=0;i<N;i++){const r=gatePull(s,10,false,DAY,rnd);
   if(!r.some(x=>x.tier>=SUMMON.ten.std))floorOk=false;
   for(const x of r){all++;if(x.tier<SUMMON.pityMin){run++;low++;if(run>maxRun)maxRun=run}else run=0}}
 ok(s.gems===start-GATE.c10*N&&s.gems===0,'Buchhaltung über '+N+' Zehnerzüge: genau '+GATE.c10*N+' Juwelen abgezogen (Rest '+s.gems+')');
 ok(floorOk,'10er-Boden hält auch mit mitlaufendem Garantiezähler');
 ok(maxRun<=SUMMON.pityAfter-1,'längste Strecke ohne Stufe ≥'+SUMMON.pityMin+': '+maxRun+' Züge (Schranke '+(SUMMON.pityAfter-1)+')');
 ok(all===N*10&&low>0&&low<all,'Stichprobe sinnvoll: '+low+' von '+all+' unter Stufe '+SUMMON.pityMin)}

console.log('3) Garantie mit Gewichten, die nie hochwertig würfeln');
{const s={gems:1e9,pity:0,free:''},never=()=>0;let first=-1,again=-1;
 for(let i=1;i<=SUMMON.pityAfter*2+5;i++){const r=gatePull(s,1,false,DAY,never);if(r[0].tier>=SUMMON.pityMin){if(first<0)first=i;else if(again<0)again=i}}
 ok(first===SUMMON.pityAfter,'erste Garantie genau beim Zug '+SUMMON.pityAfter+' (war '+first+')');
 ok(again===first+SUMMON.pityAfter,'zweite Garantie wieder nach '+SUMMON.pityAfter+' Zügen (Zug '+again+')')}
{const s={gems:100,pity:SUMMON.pityAfter-1,free:''},r=gatePull(s,1,false,DAY,()=>0);
 ok(r[0].tier===SUMMON.pityMin&&s.pity===0,'Zähler auf '+(SUMMON.pityAfter-1)+' → dieser Zug ist die Garantie, Zähler danach 0')}
{const s={gems:100,pity:SUMMON.pityAfter-1,free:''},r=gatePull(s,1,false,DAY,()=>1-2**-53);
 ok(r[0].tier>=14&&s.pity===0,'Garantie-Zug mit höchstem Wurf wird nie herabgesetzt (Stufe '+r[0].tier+', höchster Wurf öffnet den Sonder-Zug)')}

console.log('4) Wiederholbarkeit mit festem Seed');
{const run=seed=>{const rnd=seeded(seed),s={gems:1e6,pity:0,free:''},out=[];for(let i=0;i<200;i++)out.push(gatePull(s,10,false,DAY,rnd).map(x=>x.tier+':'+x.h.id).join(','));return out.join('|')};
 ok(run(5)===run(5),'gleicher Seed → gleiche 200 Zehnerzüge');ok(run(5)!==run(6),'anderer Seed → andere Züge')}

console.log('5) Grenzwerte: Juwelen genau auf den Kosten, eins darunter, Gratis-Zug');
{const s={gems:5,pity:0,free:''},r=gatePull(s,1,false,DAY,seeded(1));ok(r&&r.length===1&&s.gems===0,'1× mit genau 5 Juwelen: klappt, Rest 0')}
{const s={gems:4,pity:3,free:''},r=gatePull(s,1,false,DAY,seeded(1));ok(r===null&&s.gems===4&&s.pity===3&&s.free==='','1× mit 4 Juwelen: abgelehnt, Spielstand unverändert (auch Garantiezähler)')}
{const s={gems:45,pity:0,free:''},r=gatePull(s,10,false,DAY,seeded(1));ok(r&&r.length===10&&s.gems===0,'10× mit genau 45 Juwelen: klappt, Rest 0')}
{const s={gems:44,pity:7,free:''},r=gatePull(s,10,false,DAY,seeded(1));ok(r===null&&s.gems===44&&s.pity===7,'10× mit 44 Juwelen: abgelehnt, nichts verändert')}
{const s={gems:50,pity:0,free:''},r=gatePull(s,10,false,DAY,seeded(1));ok(r&&s.gems===5,'10× mit 50 Juwelen: Rest 5')}
for(const bad0 of[0,-1,2,3,9,11,1.5,NaN,'10',null,undefined]){const s={gems:1e6,pity:0,free:''};ok(gatePull(s,bad0,false,DAY,seeded(1))===null&&s.gems===1e6&&s.pity===0,'ungültige Anzahl '+String(bad0)+': abgelehnt, nichts verändert')}
{const s={gems:100,pity:0,free:''},j0=JSON.stringify(s),r=gatePull(s,1,true,DAY,seeded(2));
 ok(r&&r.length===1&&s.gems===100&&s.free===DAY,'Gratis-Zug lässt die Juwelen unberührt (100 bleiben) und merkt sich den Tag');
 const j1=JSON.stringify(s),r2=gatePull(s,1,true,DAY,seeded(2));ok(r2===null&&JSON.stringify(s)===j1,'zweiter Gratis-Zug am selben Tag: abgelehnt, Spielstand bleibt wie er war');
 const r3=gatePull(s,1,false,DAY,seeded(3));ok(r3&&s.gems===95&&s.free===DAY,'bezahlter Zug am selben Tag bleibt erlaubt (Gratis-Marke blockiert nur Gratis)');
 ok(gateCan(s,1,true,'2026-12-15')&&!gateCan(s,1,true,DAY),'am nächsten Tag wieder ein Gratis-Zug, am selben nicht')}
ok(!gateCan({gems:0,free:''},1,true,''),'Gratis ohne Tagesangabe: abgelehnt');
ok(!gateCan({gems:0,free:''},1,true,undefined)&&!gateCan({gems:0,free:''},1,true,null),'Gratis mit fehlendem Tag (undefined, null): abgelehnt');
ok(!gateCan({gems:0,free:''},10,true,DAY),'Gratis gilt nie für den 10er');
{const s={gems:0,pity:0,free:''};ok(!gateCan(s,1,false,DAY),'0 Juwelen: kein bezahlter Zug');ok(gatePull(s,1,false,DAY,seeded(1))===null&&s.gems===0,'0 Juwelen: Zug abgelehnt, keine negativen Juwelen')}
{const s={gems:1e15,pity:0,free:''},r=gatePull(s,10,false,DAY,seeded(1));ok(r&&s.gems===1e15-45,'sehr viele Juwelen (1e15): Abzug exakt 45')}
ok(gateCost(1,false)===5&&gateCost(10,false)===45&&gateCost(1,true)===0&&gateCost(0,false)<0&&gateCost(-1,false)<0,'gateCost: Randwerte 0 und −1 ungültig');

console.log('6) Keine Seiteneffekte auf Daten');
{const w0=JSON.stringify(SUMMON.weights),g0=JSON.stringify(GATE),p0=POOL.map(h=>h.id).join();
 const s={gems:1e6,pity:0,free:''},rnd=seeded(31);for(let i=0;i<500;i++)gatePull(s,10,false,DAY,rnd);
 ok(JSON.stringify(SUMMON.weights)===w0&&JSON.stringify(GATE)===g0,'Gewichte und Tor-Daten nach 5 000 Zügen unverändert');
 ok(gatePool().map(h=>h.id).join()===p0&&gatePool().length===46,'Pool nach 5 000 Zügen unverändert (46 Helden)')}

console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Beschwörungs-Batch-Tests bestanden`);process.exit(bad?1:0);
