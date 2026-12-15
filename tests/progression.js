/* Tests für die 14-Stufen-Progression (Patch 4.13, Schritt 2, CLAUDE.md §63): Kurven, Kappen, Effekt-Deckel, Raten, Ausrüstung, Optik 10–14,
   Waffen-Veredelung, Begleiter (orbit) und Verträglichkeit mit alten Spielständen. Die Zahlen stehen in www/progression.js (eine Quelle, Schritt 1, §62).
   Aufruf: node tests/progression.js <www> [Port]   (ohne Port: ohne Browser) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=s=>s.replace(/\/\*[^]*?\*\//g,'').replace(/(^|[^:])\/\/[^\n]*/g,'$1');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),near=(a,b,e)=>Math.abs(a-b)<=(e||1e-9);
const inc=(a,from)=>a.every((v,i)=>i<=(from||0)||v>a[i-1]),noDec=a=>a.every((v,i)=>!i||v>=a[i-1]);

const ctx={console,Math,JSON,Object,Array,Set,Map,String,Number,Date,Symbol,Int16Array,Uint8Array};ctx.window=ctx;vm.createContext(ctx);
for(const f of['progression.js','data.js','abilities.js','story.js','rates.js','sonder.js','modes.js','roster.js','ascend.js','gear.js','tiers.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={PROG,RST,ABIL,ASC,GEAR,RAR,MAXR,evoCost,SUMMON,TIER_CFG,TIER_QUALITY,TIERS,WEAPON_REF,weaponRef,HEROES}',ctx);
const {PROG,RST,ABIL,ASC,GEAR,RAR,MAXR,evoCost,SUMMON,TIER_CFG,TIER_QUALITY,TIERS,WEAPON_REF,weaponRef,HEROES}=ctx.X;
const OLDCAP=[0,20,35,50,70,100,120,150,170,190,200,210,220,230,250],OLDG=s=>s<=5?1+.375*(s-1):2.5*(1+.4*(s-5));

console.log('1) Quelle: PROG eingefroren, Schwellen unverändert');
ok(Object.isFrozen(PROG)&&[PROG.UNLOCK,PROG.COST,PROG.CAP,PROG.GROW,PROG.GATE,PROG.ARTP,PROG.DOT,PROG.CURSE,PROG.LEADER,PROG.GEAR_MUL,PROG.RATES].every(Object.isFrozen),'PROG und alle Tabellen eingefroren');
ok(PROG.MIN===1&&PROG.MAX===14&&same(PROG.UNLOCK,{meister:5,ultra:6,prestige:10,aufstieg:14}),'Stufen 1–14, Freischaltungen 5/6/10/14 unverändert');

console.log('2) Stat-Kurve grow (Option A) und Levelkappen');
{const g=[...Array(14)].map((_,i)=>RST.grow(i));
 ok(g[0]===1&&g[4]===2.5&&g[13]===11.5,'Fixpunkte: Stufe 1 = 1, Stufe 5 = 2,5, Stufe 14 = 11,5 (exakt)');
 ok(inc(g),'grow steigt streng');
 ok(same(g.map(v=>+v.toFixed(3)),[1,1.375,1.75,2.125,2.5,2.944,3.528,4.25,5.111,6.111,7.25,8.528,9.944,11.5]),'Tabelle wie im Entwurf (Stufe 6 = 2,944 statt 3,5)');
 const st=g.map((v,i)=>i?v/g[i-1]-1:0);
 ok(st[5]<st[4]*1.15&&st[5]<.2,'kein Knick mehr bei Stufe 5→6 (+'+(st[5]*100).toFixed(1)+' % statt +40 %)');
 ok(st.slice(7).every((v,i,a)=>!i||v<a[i-1]),'ab Stufe 9 fallen die Schritte gleichmäßig (Stufe 14 ohne Extra-Sprung)');
 ok(g.slice(5,13).every((v,i)=>v<OLDG(i+6)),'Stufe 6 bis 13 sind schwächer als vorher, Stufe 14 gleich (Glättung, bewusst)');
 ok(near(RST.grow(13),OLDG(14))&&near(RST.grow(4),OLDG(5)),'Stufe 5 und 14 bleiben exakt wie vorher');
 for(const ev of[-3,NaN,undefined,99])ok(Number.isFinite(RST.grow(ev)),'grow('+ev+') bleibt endlich')}
ok(same(PROG.CAP,[0,20,35,50,70,100,125,150,175,195,210,225,240,250,260]),'Levelkappen: 20, 35, 50, 70, 100, 125, 150, 175, 195, 210, 225, 240, 250, 260');
ok(inc(PROG.CAP,1)&&PROG.CAP.every((v,i)=>v>=OLDCAP[i]),'Kappen streng steigend und nie unter dem alten Wert (alte Spielstände laden ohne Kappen-Bruch)');
ok(RAR.slice(1).every((r,i)=>r.max===PROG.CAP[i+1])&&MAXR===14,'RAR[n].max = PROG.CAP, MAXR 14');
{const f=l=>(1+.06*(l-1)),fac=s=>RST.grow(s-1)*f(PROG.CAP[s]),r=[...Array(13)].map((_,i)=>fac(i+2)/fac(i+1));
 ok(r.slice(3).every((v,i,a)=>!i||v<a[i-1]),'Faktor bei Kappe: ab Stufe 5 werden die Sprünge von Stufe zu Stufe streng kleiner (×'+r[3].toFixed(2)+' bis ×'+r[12].toFixed(2)+'; Stufe 1–4 wie vorher)');
 ok(r[12]>1.1&&r[12]<1.25,'Stufe 14 hat keinen unmotivierten Extra-Sprung (×'+r[12].toFixed(2)+')')}
ok(near(RST.growAt(5,40),RST.grow(5))&&RST.growAt(0,1)===1&&RST.GATE===PROG.GATE,'Kopplung ans Level (§61) unverändert: ab Level 40 voll');

console.log('3) Kunstkraft artP und Effekt-Deckel');
{const a=[...Array(14)].map((_,i)=>RST.artP(i+1));
 ok(near(a[0],1)&&near(a[4],1.72)&&near(a[13],2.26),'artP: Stufe 1 = 1, Stufe 5 = 1,72, Stufe 14 = 2,26');
 ok(inc(a),'artP steigt streng (vorher ab Stufe 5 flach)');
 ok(near(a[5]-a[4],.06)&&near(a[13]-a[12],.06),'ab Stufe 5 genau +0,06 je Stufe');
 ok(same(a.slice(0,5).map(v=>+v.toFixed(2)),[1,1.18,1.36,1.54,1.72]),'Stufe 1 bis 5 wie vorher (+0,18)');
 ok(RST.artP(0)===1&&Number.isFinite(RST.artP(NaN))&&near(RST.artP(99),2.26),'artP bleibt für ungültige und große Werte begrenzt')}
{const P=ABIL.POW,dm=er=>ABIL.dotMul(ABIL.pwr(er,10));
 ok(P.dot.w===.35&&P.dot.max===2.2,'DoT-Gewicht 0,35, Deckel unverändert 2,2');
 const d=[10,11,12,13,14].map(dm);
 ok(inc(d)&&d[4]>2.19&&d[4]<=2.2+1e-9,'bei kl 10 steigt der DoT von Stufe 10 bis 14 streng und endet knapp unter dem Deckel ('+d.map(v=>v.toFixed(3)).join(' ')+'); vorher war er ab Stufe 11 gedeckelt');
 const dOld=[10,11,12,13,14].map(e=>Math.min(2.2,1+.5*Math.max(0,ABIL.pwr(e,10)-1.72)));ok(dOld[1]===2.2&&dOld[2]===2.2&&dOld[3]===2.2,'Gegenprobe: mit dem alten Gewicht 0,5 war der DoT bei kl 10 ab Stufe 11 flach');
 ok([5,8,10,14].every(e=>[1,5,10].every(k=>ABIL.dotMul(ABIL.pwr(e,k))<=2.2+1e-9)),'der Deckel 2,2 wird nirgends überschritten');
 ok(P.curse.step===1.6&&P.curse.bonusMax===2&&P.curse.cap===5&&P.curse.per===.15,'Fluch: step 1,6, bonusMax 2, cap 5, +15 % je Stapel');
 const cn=er=>ABIL.curseN?ABIL.curseN(ABIL.pwr(er,10),0,'ms'):0;
 ok(cn(14)>=cn(13)&&cn(14)<=PROG.CURSE.cap&&cn(10)<=cn(14),'zusätzliche Fluch-Stapel wachsen mit der Stufe und bleiben unter dem Deckel')}

console.log('4) Anführer, Ausrüstung, Raten');
ok(same(PROG.LEADER,{from:1,per:.04,max:1.52})&&RST.SC===PROG.LEADER&&ABIL.LEAD.evPer===.04&&ABIL.LEAD.evMax===1.52,'Anführer: eine Quelle (+0,04 je Stufe, Deckel 1,52), Roster und Pool lesen sie');
ok(near(Math.min(PROG.LEADER.max,1+PROG.LEADER.per*13),1.52),'Stufe 14 ergibt genau ×1,52');
{const M=GEAR.MUL;ok(M===PROG.GEAR_MUL&&M.length===15&&M[14]===5.8&&M[5]===2&&same(M.slice(1,6),[1,1.25,1.5,1.75,2]),'GEAR.MUL: Stufe 1–5 wie vorher, Stufe 14 = 5,8');
 const q=[...Array(9)].map((_,i)=>M[i+6]/M[i+5]-1);
 ok(inc(M,1)&&q.slice(1).every((v,i,a)=>!i||v<a[i-1])&&q[0]>.13&&q[8]<.115,'ab Stufe 5 streng steigend, die Schritte fallen (+'+(q[0]*100).toFixed(1)+' % bis +'+(q[8]*100).toFixed(1)+' %; der erste liegt wegen der Rundung auf drei Stellen knapp unter dem zweiten)');
 const old=[0,1,1.25,1.5,1.75,2,2.3,2.6,2.9,3.2,3.7,4.2,4.7,5.2,5.8];ok(M.every((v,i)=>!old[i]||Math.abs(v/old[i]-1)<.034),'höchstens ±3,4 % vom alten Wert')}
{const W=PROG.RATES,k=Object.keys(W).map(Number).sort((a,b)=>a-b),v=k.map(x=>W[x]),sum=v.reduce((a,b)=>a+b,0);
 ok(k.length===14&&k[0]===1&&k[13]===14&&sum===1000000,'14 Stufen, Summe genau 1 000 000');
 ok(v.every((x,i)=>!i||x<v[i-1]),'streng fallend von Stufe 1 bis 14 (vorher 5 < 6 > 7)');
 ok(v.every(Number.isInteger)&&SUMMON.weights===W,'ganzzahlig, die Beschwörung liest sie');
 ok(near(W[5]/sum,.06284,1e-5)&&W[5]/sum>.02*2.5,'Stufe 5 hat 6,28 % (vorher 2 %)');
 const hi=v.slice(5).reduce((a,b)=>a+b,0)/sum;ok(hi>.07&&hi<.075,'Stufe ≥ 6 zusammen '+(hi*100).toFixed(2)+' % (vorher 8,91 %)');
 let eg=0;k.forEach((x,i)=>eg+=v[i]/sum*RST.grow(x-1));ok(eg>1.6&&eg<1.7,'Erwartungswert grow je Zug '+eg.toFixed(3)+' (vorher 1,728)');
}

console.log('5) Optik Stufe 10–14 monoton, Begleiter, Waffen-Veredelung');
{const T=[10,11,12,13,14].map(t=>TIER_CFG[t]),w=T.map(c=>c.wing);
 ok(same(w.map(x=>x.n),[5,6,7,8,9])&&same(w.map(x=>x.len),[60,69,78,87,96])&&same(w.map(x=>x.w),[6.5,7,7.5,8,8.5])&&same(w.map(x=>x.spread),[1.45,1.52,1.58,1.64,1.7]),'Flügel: Zahl, Länge, Breite, Spreizung steigen streng');
 ok(same(T.map(c=>c.streak),[3,5,7,9,11])&&same(T.map(c=>c.spikes),[0,0,8,16,24])&&same(T.map(c=>c.flow),[2,3,3,4,5])&&same(T.map(c=>c.wfx),[2,3,4,5,6]),'Streifen, Zacken, Strömungen und Waffen-Zungen steigen (nie fallend)');
 ok(noDec(w.map(x=>x.rows))&&noDec(T.map(c=>c.soft.a))&&noDec(T.map(c=>c.lim.auraA)),'Flügelreihen, Deckkraft und Aura-Grenze fallen nie');
 ok(same(T.map(c=>c.halo),[null,null,'single','double','double']),'Heiligenschein: keiner, keiner, einfach, doppelt, doppelt');
 ok(same(T.map(c=>c.orbit&&c.orbit.n),[null,2,3,3,4])&&same(T.map(c=>c.orbit&&c.orbit.kind),[null,'planets','gems','arc','shields']),'Begleiter: ab Stufe 11 (Planeten 2, Kristalle 3, Ring 3, Schilde 4)');
 ok(T.every(c=>!c.orbit||c.lim.orbit===c.orbit.n),'lim.orbit = Zahl der Begleiter');
 ok(T.map(c=>c.layers.includes('orbit')).join()==='false,true,true,true,true','Schicht orbit aktiv in den Stufen 11–14, nicht in Stufe 10');
 ok(TIER_QUALITY[0].layers.includes('orbit')&&!TIER_QUALITY[1].layers.includes('orbit')&&!TIER_QUALITY[2].layers.includes('orbit'),'Begleiter nur in der Grafikstufe Hoch (Mittel und Sparsam ohne)')}
{const em=['glut','flut','hain','sturm','licht','schatten','frost','erde','zeit','aether','seuche'];let all=true,frozen=true,args=true,cap=true;
 for(const t of[11,12,13,14])for(const el of em){const p=TIERS.plan(t,el,0),o=p.orbit;if(!(o&&p.layers.includes('orbit')&&o.keys.length===Math.min(6,TIER_CFG[t].orbit.n)&&o.cols.length===o.keys.length))all=false;
   if(!Object.isFrozen(o)||!Object.isFrozen(o.keys)||!Object.isFrozen(o.cols)||!Object.isFrozen(o.sz))frozen=false;if(!o.args.every(a=>a.p===p&&a.kind===o.kind&&typeof a.col==='string'))args=false;if(o.keys.length>6)cap=false}
 ok(all,'jede Kombination Stufe 11–14 × 11 Elemente hat einen fertigen Begleiter-Plan');ok(frozen,'Begleiter-Plan eingefroren (Farben, Schlüssel, Größen)');ok(args&&cap,'Sprite-Argumente zeigen auf ihren Plan, höchstens 6 Begleiter');
 ok(TIERS.plan(11,'glut',1).layers.indexOf('orbit')<0&&TIERS.plan(14,'frost',2).layers.indexOf('orbit')<0,'Grafikstufe Mittel/Sparsam: keine Begleiter-Schicht');
 const a=TIERS.plan(12,'licht',0),b=TIERS.plan(12,'licht',0);ok(a===b,'Plan wird gecacht (kein Neubau im Bild)')}
ok(same([...WEAPON_REF],[0,1,2,3,3,4,4,5,5,6,7,8,9,10])&&Object.isFrozen(WEAPON_REF),'Waffen-Veredelung: Stufe 1–9 = 0,1,2,3,3,4,4,5,5; Stufe 10–14 = 6 bis 10');
ok(noDec([...WEAPON_REF])&&weaponRef(0)===0&&weaponRef(1)===1&&weaponRef(2)===2&&weaponRef(99)===10&&weaponRef(-4)===0&&weaponRef(NaN)===0,'monoton, Stufe 1 bis 3 wie vorher (0, 1, 2), Grenzen sicher');

console.log('6) Quelltext: eine Quelle, kein Frame-Loop-Aufbau');
{const t=strip(rd('tiers.js')),f=strip(rd('tierfx.js')),r=strip(rd('roster.js')),a=strip(rd('abilities.js')),d=strip(rd('draw.js')),p=strip(rd('progression.js'));
 const over=f.split('over(c,h,t){')[1].split('weapon(c,h,t,P)')[0];
 ok(!/\[[^\]]*\]|=>|\bnew\b|\.map\(|\.filter\(|\.push\(|\.slice\(|createRadialGradient|createLinearGradient/.test(over.replace(/\[i\]|\[0\]|\[1\]/g,'')),'Begleiter-Zeichnung (over): keine Liste, keine Pfeilfunktion, kein new, keine Verläufe im Bild');
 ok(!/'o'\+o\.kind/.test(over)&&/tget\(o\.keys\[i\],orbMake,p\.sat,o\.args\[i\]\)/.test(over),'Sprite-Schlüssel und -Argumente kommen fertig aus dem Plan');
 ok((d.match(/WREF=weaponRef\(h\.ev\|\|0\)/g)||[]).length===2&&!/WREF=Math\.min\(2/.test(d),'draw.js liest die Waffen-Veredelung (beide Zeichenwege) aus der Tabelle (tiers.js); die Flammen-Stufe weaponFx bleibt bei 0–2');
 ok(!/\.375|1\.52|\.18\*\(|\.06\*\(e-/.test(r)&&!/dot:\{w:\.\d/.test(a)&&!/step:1\.6/.test(a),'Kurven-Zahlen stehen nur in progression.js (roster, abilities)');
 ok(!/document|window|localStorage|Math\.random|new Date|performance\.|getContext|Image\(/.test(p),'progression.js bleibt reine Daten');
 const g=strip(rd('game.js')),m=strip(rd('meta.js'));ok(!/\ber>=[56]\b/.test(g+m)&&!/MAXR\s*=\s*14/.test(strip(rd('data.js'))+strip(rd('gear.js'))),'keine festen Schwellen oder MAXR=14 (Schritt 1 bleibt)')}
ok(/<script src="progression\.js"><\/script>\s*<script src="data\.js"><\/script>/.test(rd('index.html')),'progression.js lädt unmittelbar vor data.js');

console.log('7) Alte Spielstände');
{const ids=Object.keys(HEROES).length,over=[];for(const h of HEROES)for(let s=1;s<=14;s++)if(OLDCAP[s]>PROG.CAP[s])over.push(h.id+'/'+s);ok(over.length===0&&ids>=36,'kein Held kann über seiner Kappe liegen (Kappen nur erhöht, '+ids+' Helden)');
 const sv=JSON.stringify({owned:{20:{lv:250,ev:13,xp:0,aw:0}},bag:{}});ok(JSON.parse(sv).owned[20].lv<=PROG.CAP[14],'Level 250 auf Stufe 14 bleibt gültig (Kappe 260)');
 ok(Object.isFrozen(GEAR)&&typeof GEAR.value==='function','Ausrüstung: value() rechnet nur beim Erzeugen, gespeicherte Items tragen ihren Wert selbst');
 const it={t:'atk',r:9,L:50,v:123,u:1};const copy=JSON.stringify(it);const up=GEAR.upgraded(it);ok(JSON.stringify(it)===copy&&up&&up.v!==123,'ein gespeichertes Item wird nie verändert; nur Aufwerten erzeugt ein neues mit neuer Stärke')}

if(PORT)(async()=>{
  console.log('8) Im echten Spiel');
  const {chromium}=require('playwright'),b=await chromium.launch(),errs=[];
  try{const pg=await b.newPage();pg.on('pageerror',e=>errs.push(String(e)));
   await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1500);
   const r=await pg.evaluate(()=>{noStore=true;const o={};let fin=true,mono=true,capok=true;
     for(const h of HEROES.slice(0,36)){let prev=0;for(let ev=0;ev<14;ev++){save.owned[h.id]={lv:100,xp:0,aw:0,at:20,ev,kl:1};const s=stats(h);if(![s.atk,s.hp,s.def].every(Number.isFinite))fin=false;if(s.atk<prev)mono=false;prev=s.atk;if(maxLv(h)!==PROG.CAP[effR(h)])capok=false}}
     o.fin=fin;o.mono=mono;o.capok=capok;
     const h=HEROES[20];save.owned[20]={lv:260,xp:0,aw:0,at:20,ev:13,kl:1};o.top=stats(h);o.art=RST.artP(14);o.maxLv=maxLv(h);
     save.owned[20]={lv:250,xp:0,aw:0,at:20,ev:13,kl:1};o.lv250=stats(h).atk;
     const f=formOf(h,13);o.formP=f.art&&f.art.p;
     const c=document.createElement('canvas');c.width=300;c.height=300;const x=c.getContext('2d');let thr=null;
     try{for(const ev of[8,9,10,11,12,13]){const hh=formOf(h,ev);drawHero(x,hh,150,250,1,0.5)}}catch(e){thr=String(e)}o.draw=thr;
     o.tsprSize=typeof TSPR!=='undefined'?TSPR.size:-1;o.tlim=typeof TLIM!=='undefined'?TLIM:-1;return o});
   ok(r.fin&&r.mono&&r.capok,'stats() aller Helden: endlich, mit der Stufe steigend (Level 100), Kappe je Stufe = PROG.CAP');
   ok(Number.isFinite(r.top.atk)&&r.top.atk>r.lv250&&r.maxLv===260,'Stufe 14: Level 260 stärker als Level 250, Kappe 260');
   ok(Math.abs(r.formP-r.art)<1e-9&&Math.abs(r.art-2.26)<1e-9,'formOf liefert die neue Kunstkraft 2,26 auf Stufe 14');
   ok(r.draw===null,'Stufen 9–14 zeichnen ohne Fehler (Waffen-Veredelung, Begleiter): '+r.draw);
   ok(r.tlim<=160&&(r.tsprSize<0||r.tsprSize<=r.tlim),'Stufen-Sprite-Cache bleibt unter dem Limit ('+r.tsprSize+' von '+r.tlim+')');
   ok(errs.length===0,'keine Seitenfehler: '+errs.slice(0,2).join(' | '))
  }catch(e){ok(false,'Browser-Test abgebrochen: '+e.message)}
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
else{console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)}
