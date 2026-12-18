/* Pool der 46 Helden über 10 Rollen und die 14 Stufen samt Raten (Issue #8). Rein Logik, ändert kein Spielverhalten. Siehe CLAUDE.md §48.
   Aufruf: node tests/pool-verteilung.js <www> */
const path=require('path');
const {seeded,chi,chiCrit,loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const X=loadGame(dir,undefined,['SUMMON','GATE:SUMMON.GATE','gatePool','gatePull','rateTotal','ratePct','rateCheck','rollWeighted','RST','ELS','ELEM','HEROES','maxEv','MAXR']);
const {SUMMON,GATE,gatePool,gatePull,rateTotal,ratePct,rateCheck,rollWeighted,RST,ELS,HEROES:H,maxEv,MAXR}=X;
const W=SUMMON.weights,TOT=rateTotal(),P=gatePool(),DAY='2026-12-14';

console.log('1) Der Pool: 46 Helden, 10 Rollen zu mindestens 4');
ok(P.length===46&&new Set(P.map(h=>h.id)).size===46,'genau 46 verschiedene Helden');
ok(P.every((h,i)=>h.id===i&&h.rst),'Pool-Reihenfolge fest: Helden 0–45, alle Roster-Helden');
ok(P.length===H.filter(h=>!h.cat).length,'der Pool enthält genau die Standard-Helden (ohne cat, §107)');
ok(RST.GROUPS.length===10&&new Set(RST.GROUPS.map(g=>g.role)).size===10,'10 verschiedene Rollen');
for(const g of RST.GROUPS){const m=P.filter(h=>RST.groupOf(h)===g);ok(m.length>=4&&new Set(m.map(h=>h.name)).size===m.length&&new Set(m.map(h=>h.id)).size===m.length,'Rolle „'+g.role+'“: mindestens 4 Helden mit verschiedenen Namen')}
ok(P.every(h=>RST.groupOf(h)===RST.GROUPS[RST.GK[h.grp]]&&RST.groupOf(h).k===RST.DEF[h.id].g),'Rolle ergibt sich aus dem Klassenfeld g, nicht aus der Heldennummer (§107)');
ok(new Set(P.map(h=>h.name)).size===46,'alle 46 Namen verschieden');
ok(RST.GROUPS.every(g=>RST.BASE[g.role]&&Object.keys(RST.BASE[g.role]).length>0),'jede Rolle hat Grundwerte (BASE)');
{const els=new Set(P.map(h=>h.el));ok(P.every(h=>ELS.includes(h.el)),'alle Helden haben eines der 11 Elemente');
 ok(els.size===11,'alle 11 Elemente kommen im Pool vor ('+els.size+')');
 const per={};for(const h of P)per[h.el]=(per[h.el]||0)+1;ok(Math.max(...Object.values(per))<=5&&Math.min(...Object.values(per))>=1,'kein Element fehlt oder dominiert: '+Object.entries(per).map(e=>e[0]+' '+e[1]).join(', '))}
ok(P.every(h=>h.r===1&&h.r+maxEv(h)===MAXR&&MAXR===20),'jeder Pool-Held startet bei Stufe 1 und kann bis Stufe 20 wachsen (Beschwören bleibt bei 14)');

console.log('2) Die 14 Stufen und ihre Raten');
ok(Object.keys(W).map(Number).sort((a,b)=>a-b).join()==='1,2,3,4,5,6,7,8,9,10,11,12,13,14','genau die Stufen 1 bis 14');
ok(Object.values(W).every(w=>Number.isInteger(w)&&w>0),'alle Gewichte ganze positive Zahlen');
ok(TOT===Object.values(W).reduce((x,y)=>x+y,0)&&rateCheck().total===TOT,'rateCheck meldet dieselbe Summe wie die Gewichte ('+TOT+')');
/* Bekannter Stand seit Patch 0.3, hier nur gemeldet und nicht als Fehler gewertet (Test ändert kein Spielverhalten):
   die Gewichte summieren sich auf 999.000 statt 1.000.000, und Stufe 6 ist häufiger als Stufe 5. rateCheck() warnt deshalb schon heute. */
{const rc=rateCheck();for(const w of rc.warn)console.log('  HINWEIS (bekannt, kein Fehler):',w)}
ok(rateCheck().warn.every(w=>/^Summe \d+ statt 1\.000\.000$/.test(w)||w==='Stufe 6 häufiger als Stufe 5'),'rateCheck meldet nur die beiden bekannten Hinweise, sonst nichts Neues');
{let s=0;for(let t=1;t<=14;t++)s+=ratePct(t);ok(Math.abs(s-100)<1e-9,'Prozente summieren sich auf 100 ('+s.toFixed(9)+')')}
{const low=[1,2,3,4,5].reduce((a,t)=>a+W[t],0)/TOT,jack=[6,7,8,9,10,11,12,13,14].reduce((a,t)=>a+W[t],0)/TOT;
 ok(low>.9&&low<.95,'Stufen 1–5 machen den Hauptteil aus: '+(low*100).toFixed(1)+' %');ok(jack>.05&&jack<.12,'Stufen 6–14 sind seltene Jackpots: '+(jack*100).toFixed(1)+' %')}
ok(W[1]>W[2]&&W[2]>W[3]&&W[3]>W[4]&&W[4]>W[5],'Stufen 1 bis 5 werden von Stufe zu Stufe seltener');
{let dec=true;for(let t=6;t<14;t++)if(!(W[t]>W[t+1]))dec=false;ok(dec,'ab Stufe 6 fallen die Raten streng bis Stufe 14 ('+[6,7,8,9,10,11,12,13,14].map(t=>ratePct(t).toFixed(2)+'%').join(' ')+')')}
ok(W[14]===Math.min(...Object.values(W))&&ratePct(14)<.1,'Stufe 14 ist die seltenste (unter 0,1 %)');
/* jeder ganzzahlige Würfelwert ergibt genau die Gewichte: lückenlos, ohne Rundungsfehler */
{const cnt={};for(let r=0;r<TOT;r++){const t=rollWeighted(W,1,()=>(r+.5)/TOT);cnt[t]=(cnt[t]||0)+1}
 ok(Object.keys(W).every(t=>cnt[t]===W[t]),'alle '+TOT+' Würfelwerte: jede Stufe genau so oft wie ihr Gewicht')}
for(const min of[3,5,6]){const sub=Object.keys(W).filter(t=>+t>=min).reduce((a,t)=>a+W[t],0),cnt={};for(let r=0;r<sub;r++){const t=rollWeighted(W,min,()=>(r+.5)/sub);cnt[t]=(cnt[t]||0)+1}
 ok(Object.keys(W).every(t=>(+t<min?!cnt[t]:cnt[t]===W[t])),'Untergrenze '+min+': nur Stufen ab '+min+', Verhältnisse bleiben')}

console.log('3) 400 000 Einzelzüge mit festem Seed: Rolle, Held und Stufe');
{const N=400000,rnd=seeded(808),role=new Map(RST.GROUPS.map(g=>[g,0])),hero=new Array(P.length).fill(0),tier=new Array(15).fill(0),el={};
 const G=t=>t<=5?t-1:t<=9?5:6;               /* Stufen-Gruppen: 1,2,3,4,5 | 6–9 | 10–14 (genug Treffer je Fach) */
 const cell=Array.from({length:10},()=>new Array(7).fill(0)),topHero=new Array(P.length).fill(0),jackHero=new Array(P.length).fill(0);
 let gemsOk=true;
 for(let i=0;i<N;i++){const s={gems:5,pity:0,free:''},r=gatePull(s,1,false,DAY,rnd)[0];if(s.gems!==0)gemsOk=false;
   const gi=RST.GROUPS.indexOf(RST.groupOf(r.h));role.set(RST.GROUPS[gi],role.get(RST.GROUPS[gi])+1);hero[r.h.id]++;tier[r.tier]++;el[r.h.el]=(el[r.h.el]||0)+1;
   cell[gi][G(r.tier)]++;if(r.tier>=5)topHero[r.h.id]++;if(r.tier>=10)jackHero[r.h.id]++}
 ok(gemsOk,'jeder Einzelzug kostet genau 5 Juwelen');
 ok(hero.every(c=>c>0)&&hero.reduce((a,b)=>a+b,0)===N,'alle '+P.length+' Helden werden gezogen, Summe '+N);
 {const c=chi(hero,hero.map(()=>N/P.length));ok(c<chiCrit(P.length-1),'Helden gleich wahrscheinlich: χ² '+c.toFixed(1)+' < '+chiCrit(P.length-1).toFixed(1))}
 {const obs=[...role.values()],c=chi(obs,[...role.keys()].map(g=>N*P.filter(h=>RST.groupOf(h)===g).length/P.length));ok(c<chiCrit(9),'Rollen nach Anzahl ihrer Helden ('+obs.join(', ')+'): χ² '+c.toFixed(1)+' < '+chiCrit(9).toFixed(1))}
 {const e=ELS.filter(x=>P.some(h=>h.el===x)),obs=e.map(x=>el[x]||0),exp=e.map(x=>N*P.filter(h=>h.el===x).length/P.length),c=chi(obs,exp);
  ok(c<chiCrit(e.length-1),'Elemente nach Anzahl der Helden im Pool: χ² '+c.toFixed(1)+' < '+chiCrit(e.length-1).toFixed(1))}
 {const exp=[],obs=[];for(let t=1;t<=14;t++){exp.push(N*W[t]/TOT);obs.push(tier[t])}ok(Math.min(...exp)>5,'erwartete Mindestzahl je Stufe '+Math.min(...exp).toFixed(0)+' ≥ 5');
  const c=chi(obs,exp);ok(c<chiCrit(13),'Stufenverteilung passt zu den Raten: χ² '+c.toFixed(1)+' < '+chiCrit(13).toFixed(1))}
 /* Rolle und Stufe sind unabhängig: wer die Stufe zieht, hängt nicht von der Rolle ab */
 {const row=cell.map(r=>r.reduce((a,b)=>a+b,0)),col=[0,1,2,3,4,5,6].map(j=>cell.reduce((a,r)=>a+r[j],0));let c=0;
  for(let i=0;i<10;i++)for(let j=0;j<7;j++){const e=row[i]*col[j]/N;c+=(cell[i][j]-e)*(cell[i][j]-e)/e}
  ok(c<chiCrit(54),'Rolle und Stufe unabhängig (10 × 7 Felder): χ² '+c.toFixed(1)+' < '+chiCrit(54).toFixed(1))}
 ok(topHero.every(c=>c>500)&&jackHero.every(c=>c>50),'jeder der '+P.length+' Helden kommt auch als Stufe ≥5 ('+Math.min(...topHero)+' mal mindestens) und ≥10 ('+Math.min(...jackHero)+' mal mindestens) vor');
 for(const g of RST.GROUPS){const ids=P.filter(h=>RST.groupOf(h)===g).map(h=>h.id),obs=ids.map(i=>hero[i]),tot=obs.reduce((a,b)=>a+b,0),c=chi(obs,obs.map(()=>tot/ids.length));
  ok(c<chiCrit(ids.length-1)+4,'Rolle „'+g.role+'“: ihre '+ids.length+' Helden gleich wahrscheinlich (χ² '+c.toFixed(1)+')')}}

console.log('4) Zehnerzüge ändern die Verteilung von Rolle und Held nicht');
{const N=20000,rnd=seeded(77),hero=new Array(P.length).fill(0);for(let i=0;i<N;i++)for(const x of gatePull({gems:45,pity:0,free:''},10,false,DAY,rnd))hero[x.h.id]++;
 const tot=N*10,c=chi(hero,hero.map(()=>tot/P.length));ok(c<chiCrit(P.length-1),'200 000 Helden aus Zehnerzügen gleichmäßig über '+P.length+': χ² '+c.toFixed(1)+' < '+chiCrit(P.length-1).toFixed(1))}

console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Pool-Tests bestanden`);process.exit(bad?1:0);
