/* tests/torriss.js · Sonder-Züge (Lichtbruch / Riss-Zug, 15★–20★) und Tor-Öffnung 7★–20★ (ab Patch 4.45, §96).
   Aufruf: node tests/torriss.js <www> [Port]
   Ohne Port: Konfiguration, Kalkulation mit festem Seed, Garantie, 10er, Aufnahme bis 20★, Tor-Stufen und Takt,
   Sparsam, Zeichner gegen eine Attrappe (Ende, Überspringen, Teilchen-Pool), Quelltext der Bild-Schleife, Ladereihenfolge.
   Mit Port (Playwright, 360×640): echte Beschwörung je Muster, Überspringen, Verlassen der Ansicht, Ergebnis mit Abzeichen,
   Ratentabelle ohne Überlauf, Sparsam, keine Fehler. */
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const {seeded,chi,chiCrit}=require('./lib/helfer.js');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};

const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array,Float32Array,Float64Array,Uint16Array,Uint32Array};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','doorgate.js','doorgatefx.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={SUMMON,gatePull,pullTier,pullTierX,riftRoll,riftKind,riftName,riftPct,riftCheck,tierPct,rollWeighted,RIFT_M,SUMMON_MAX,MAXR,DOOR,DOORFX,RST}',ctx);
const X=ctx.X,{SUMMON,gatePull,riftRoll,riftKind,riftCheck,rollWeighted,DOOR,DOORFX}=X,RIFT=SUMMON.RIFT,DAY='2026-12-17';

console.log('1) Konfiguration SUMMON.RIFT');
{const c=riftCheck();ok(c.ok,'riftCheck meldet keinen Fehler ('+JSON.stringify(c)+')');
 const W=RIFT.weights,ks=Object.keys(W).map(Number).sort((a,b)=>a-b);
 ok(Object.isFrozen(RIFT)&&Object.isFrozen(W),'Tabelle ist eingefroren');
 ok(ks.join()==='15,16,17,18,19,20','Sonder-Stufen genau 15–20');
 ok(ks.every(k=>Number.isInteger(W[k])&&W[k]>0),'ganzzahlige positive Gewichte');
 ok(ks.reduce((a,k)=>a+W[k],0)===1000000,'Gewichte ergeben 1.000.000');
 ok(ks.every((k,i)=>!i||W[k]<W[ks[i-1]]),'jede höhere Stufe ist seltener');
 {const P=[14,15,16,17,18,19,20].map(t=>X.tierPct(t)),q=P.slice(1).map((v,i)=>v/P[i]);   /* Balance 4.55 (§106): stetige Kurve ab 14★ */
  ok(P[1]<P[0],'15★ ist je Zug seltener als 14★ ('+P[1].toFixed(4)+' % < '+P[0].toFixed(4)+' %), kein Sprung mehr');
  ok(q.every(x=>x<1)&&q.every((x,i)=>i===3?x<=RIFT.curve.edge:x>=RIFT.curve.lo&&x<=RIFT.curve.hi),'jeder Schritt 14★ → 20★ seltener, Faktor '+RIFT.curve.lo+'…'+RIFT.curve.hi+', Grenze 17★ → 18★ ≤ '+RIFT.curve.edge+' ('+q.map(x=>x.toFixed(3)).join(' / ')+')');
  ok(q[3]===Math.min(...q),'die Grenze Lichtbruch → Riss-Zug ist der steilste Schritt');
  const L=W[15]+W[16]+W[17];ok(L>=800000&&L<=900000,'Lichtbruch 80–90 % der Sonder-Züge, Riss-Zug 10–20 % ('+L/1e4+' % / '+(1e6-L)/1e4+' %)');
  let tot=0;for(let t=1;t<=20;t++)tot+=X.tierPct(t);ok(Math.abs(tot-100)<1e-9,'alle 20 Stufen je Zug ergeben 100 % ('+tot+')')}
 ok(Number.isInteger(RIFT.trigger)&&RIFT.trigger>0&&RIFT.trigger<=20000,'Auslöser ganzzahlig und selten (≤ 2 %): '+RIFT.trigger+' von 1.000.000');
 const p20=RIFT.trigger/1e6*W[20]/1e6;ok(p20<=1/20000,'20★ höchstens 1 zu 20 000 je Zug (1 zu '+Math.round(1/p20)+')');
 ok(X.SUMMON_MAX===14&&X.MAXR===20,'reguläre Beschwörung endet weiter bei 14★, Höchststufe 20★');
 ok(riftKind(14)===''&&riftKind(15)==='light'&&riftKind(17)==='light'&&riftKind(18)==='rift'&&riftKind(20)==='rift','Lichtbruch 15–17, Riss-Zug 18–20');
 ok(X.riftName(15)==='Lichtbruch'&&X.riftName(19)==='Riss-Zug'&&X.riftName(9)==='','Namen');
 ok(Math.abs(X.riftPct(20)-.0025)<1e-9&&Math.abs(X.riftPct(15)-.044)<1e-9&&X.tierPct(15)===X.riftPct(15),'Anzeige-Prozent aus der Tabelle (20★ 0,0025 %, 15★ 0,044 %)')}

console.log('2) Kalkulation mit festem Seed');
{ok(riftRoll(()=>0)===0,'niedrigster Wurf ist nie ein Sonder-Zug');
 const hi=riftRoll(()=>1-2**-53);ok(hi===20,'höchster Wurf öffnet den Riss und trifft 20★ (war '+hi+')');
 ok(riftRoll(()=>.99999,Object.assign({},RIFT,{on:0}))===0,'abgeschaltet (on:0) gibt es keine Sonder-Züge');
 const rnd=seeded(9601),N=4e6;let hit=0;for(let i=0;i<N;i++)if(riftRoll(rnd))hit++;
 const e=N*RIFT.trigger/1e6,z=(hit-e)/Math.sqrt(e*(1-RIFT.trigger/1e6));
 ok(Math.abs(z)<4,'Auslöserate '+(hit/N*100).toFixed(3)+' % (Soll '+(RIFT.trigger/1e4).toFixed(2)+' %, z='+z.toFixed(2)+')');
 const r2=seeded(9602),M=3e6,obs=[0,0,0,0,0,0];for(let i=0;i<M;i++)obs[rollWeighted(RIFT.weights,15,r2)-15]++;
 const exp=[15,16,17,18,19,20].map(t=>M*RIFT.weights[t]/1e6),x2=chi(obs,exp);
 ok(x2<chiCrit(5),'Stufen 15–20 im Sonder-Zug passen zur Tabelle (χ²='+x2.toFixed(1)+' < '+chiCrit(5).toFixed(1)+')');
 ok(obs[5]>0&&obs[5]<obs[4]&&obs[4]<obs[3],'20★ kommt vor und ist am seltensten ('+obs.join('/')+')');
 const a=seeded(77),b=seeded(77),s1={gems:1e9,pity:0,free:''},s2={gems:1e9,pity:0,free:''};let same=true;
 for(let i=0;i<300;i++){const u=gatePull(s1,10,false,DAY,a),v=gatePull(s2,10,false,DAY,b);
  if(u.some((x,k)=>x.tier!==v[k].tier||x.h.id!==v[k].h.id||x.rift!==v[k].rift))same=false}
 ok(same&&s1.pity===s2.pity&&s1.gems===s2.gems,'gleicher Seed, gleiche Züge (3000 Züge)')}

console.log('3) Züge am Tor: Garantie, 10er, Felder');
{const rnd=seeded(4711),s={gems:1e12,pity:0,free:''},cnt={};let all=0,rifts=0,wrong=0,floor=true,pityOk=true,maxRun=0,run=0,resetOk=true;
 for(let i=0;i<60000;i++){const before=s.pity,r=gatePull(s,10,false,DAY,rnd);if(!r.some(x=>x.tier>=SUMMON.ten.std))floor=false;
  for(const x of r){all++;cnt[x.tier]=(cnt[x.tier]||0)+1;if(x.tier>14){rifts++;if(x.rift!==riftKind(x.tier))wrong++}else if(x.rift)wrong++;
   if(x.tier<SUMMON.pityMin){if(++run>maxRun)maxRun=run}else run=0}
  if(!(s.pity>=0&&s.pity<SUMMON.pityAfter))pityOk=false}
 ok(wrong===0,'Feld rift passt immer zur Stufe (15–20 nur als Sonder-Zug)');
 ok(floor,'10er-Boden bleibt Stufe '+SUMMON.ten.std);
 ok(pityOk&&maxRun<=SUMMON.pityAfter-1,'Garantie hält (längste Strecke ohne ≥'+SUMMON.pityMin+': '+maxRun+')');
 const share=rifts/all,ex=RIFT.trigger/1e6,sd=Math.sqrt(ex*(1-ex)/all);ok(Math.abs(share-ex)<4*sd,'Anteil Sonder-Züge '+(share*100).toFixed(3)+' % von '+all);
 ok((cnt[15]||0)>(cnt[17]||0)&&(cnt[17]||0)>(cnt[19]||0),'15★ häufiger als 17★, 17★ häufiger als 19★ ('+[15,16,17,18,19,20].map(t=>cnt[t]||0).join('/')+')');
 const st={gems:1e9,pity:40,free:''},seq=[.9999999,.5,.5,.5,.5,.5,.5];let k=0;const r=gatePull(st,1,false,DAY,()=>seq[k++%seq.length]);
 ok(r[0].tier>=15&&r[0].rift&&st.pity===0,'ein Sonder-Zug setzt den Garantiezähler zurück (Stufe '+r[0].tier+', Zähler '+st.pity+')');
 const s0={gems:4,pity:0,free:''};ok(gatePull(s0,1,false,DAY,()=>.99999)===null&&s0.gems===4,'ohne genug Juwelen kein Zug, nichts abgezogen');
 const sf={gems:0,pity:0,free:''},rf=gatePull(sf,1,true,DAY,()=>1-2**-53);ok(rf&&rf[0].tier===20&&sf.free===DAY,'auch der Gratis-Zug kann ein Sonder-Zug sein')}

console.log('4) Tor-Stufen 7★–20★');
{ok(DOOR.MIN===7&&DOOR.MAX===20&&DOOR.plan(6,0)===null&&DOOR.stageOf(6)===-1,'Tor-Öffnung erst ab 7★');
 const want={7:'rune',12:'rune',13:'wake',14:'wake',15:'light',17:'light',18:'rift',19:'rift',20:'myth'};
 ok(Object.keys(want).every(t=>DOOR.plan(+t,0).k===want[t]),'Muster: 7–12 Basis-Rune, 13–14 Erwachendes Tor, 15–17 Lichtbruch, 18–19 Riss, 20 Mythisch');
 const C=DOOR.COLS,cols=Object.keys(C);ok(cols.every(k=>C[k].length===14&&C[k].every((v,i)=>!i||v>=C[k][i-1])),'keine Mengen-Spalte fällt mit der Stufe');
 let each=true,miss=[];for(let i=1;i<14;i++)if(!cols.some(k=>C[k][i]>C[k][i-1])){each=false;miss.push(i+7)}
 ok(each,'jede Stufe 8–20 hat mindestens eine Menge mehr als die vorige'+(miss.length?' (fehlt: '+miss+')':''));
 const acc=[];for(let t=7;t<=20;t++)acc.push(DOOR.ACC[t]);ok(acc.every((c,i)=>/^#[0-9a-f]{6}$/i.test(c)&&(!i||c!==acc[i-1])),'eigene Akzentfarbe je Stufe, als #rrggbb');
 ok(DOOR.STAGE.every(s=>Object.values(s.col).every(c=>/^#[0-9a-f]{6}$/i.test(c))),'alle Musterfarben als #rrggbb');
 const P=t=>DOOR.plan(t,0);
 ok(P(14).shard===0&&P(15).shard>0&&P(15).prism,'Splitter und Prisma erst ab Lichtbruch (15★)');
 ok(P(17).crack===0&&P(18).crack>0&&P(18).vort>0,'Risse und Wirbel erst ab 18★');
 ok(P(18).bolt===0&&P(19).bolt>0,'Riss-Blitze ab 19★');
 ok(P(19).lens===0&&P(20).lens===1&&P(20).stars>0,'Leeren-Blick mit Sternen nur auf 20★');
 ok(P(20).hold>=.6&&[7,13,15].every(t=>P(t).hold===0),'nur hohe Stufen halten die Spannung an (20★: '+P(20).hold+' s)');
 let mono=true;for(let t=8;t<=20;t++)if(P(t).T<P(t-1).T)mono=false;ok(mono,'Dauer steigt mit der Stufe');
 ok(P(7).T>=1.9&&P(20).T<=6,'Dauer 7★ '+P(7).T+' s bis 20★ '+P(20).T+' s (lesbar, nicht zäh)');
 ok(DOOR.dur(4,0)===1900&&DOOR.dur(6,0)===2600&&DOOR.dur(20,0)===Math.round(P(20).T*1000),'unter 7★ bleibt der alte Takt');
 ok(P(13).label==='ERWACHENDES TOR'&&P(16).label==='LICHTBRUCH'&&P(19).label==='RISS-ZUG'&&P(20).label==='MYTHISCHER RISS'&&P(12).label==='','Schriftzug ab 13★');
 let pool=true;for(let q=0;q<3;q++)for(let t=7;t<=20;t++){const p=DOOR.plan(t,q);if(p.n>DOOR.POOL||p.spark+p.shard+p.vort+p.stars>DOOR.POOL)pool=false}
 ok(pool,'alle Teilchen passen in den festen Pool ('+DOOR.POOL+')')}

console.log('5) Takt (DOOR.at)');
{const p=DOOR.plan(20,0);let last=-1,mono=true,peak=0,peakT=0;
 for(let t=0;t<=p.T+.2;t+=1/120){const O=DOOR.at(p,t);if(O[0]<last)mono=false;last=O[0];if(O[4]>peak){peak=O[4];peakT=t}
  for(let i=0;i<8;i++)if(!(O[i]>=0&&O[i]<=4))mono=false}
 ok(mono,'Akte laufen nur vorwärts, alle Werte endlich');
 ok(Math.abs(peakT-p.tb)<.05&&peak>.95,'Blitz am Durchbruch ('+peakT.toFixed(2)+' s, Durchbruch '+p.tb+' s)');
 ok(DOOR.at(p,p.tb+.7)[4]===0,'Blitz ist nach 0,7 s vorbei: der Leeren-Blick bleibt sichtbar');
 let beats=0,prev=0;for(let t=p.ch;t<p.ch+p.hold;t+=1/240){const v=DOOR.at(p,t)[6];if(prev<.95&&v>=.95)beats++;prev=v}
 ok(beats===3,'drei Herzschläge in der Spannungs-Pause (gezählt: '+beats+')');
 ok(DOOR.at(p,p.T+.01)[0]===4&&DOOR.at(null,0)[0]===4,'danach fertig')}

console.log('6) Sparsam und Mittel');
{let ok2=true,ok1=true;for(let t=7;t<=20;t++){const h=DOOR.plan(t,0),m=DOOR.plan(t,1),s=DOOR.plan(t,2);
  if(s.spark||s.vort||s.stars||s.bolt||s.shake||s.flash>h.flash*.4||s.shard>Math.ceil(h.shard/2))ok2=false;
  if(m.spark>h.spark||m.vort>h.vort||m.stars>h.stars||m.shake>h.shake)ok1=false;
  if(s.T!==h.T||s.crack!==h.crack||s.rings!==h.rings)ok2=false}
 ok(ok2,'Sparsam: keine Teilchen, kein Wackeln, gedämpfter Blitz, gleiche Dauer, Risse und Bodenkreis bleiben');
 ok(ok1,'Mittel: nie mehr als Hoch')}

console.log('7) Zeichner gegen eine Attrappe');
{const calls={};const c=new Proxy({},{get(o,k){if(k in o)return o[k];return(...a)=>{calls[k]=(calls[k]||0)+1;return k==='measureText'?{width:10}:undefined}},set(o,k,v){o[k]=v;return true}});
 const ST=DOORFX.ST;ok(DOORFX.start(6,0)===false&&!DOORFX.active(),'unter 7★ kein Start');
 for(const q of[0,1,2])for(let t=7;t<=20;t++){ok(DOORFX.start(t,q)===true&&ST.n===DOOR.plan(t,q).n,'Start '+t+'★/q'+q+' legt '+ST.n+' Teilchen an');
  let f=0,saves=0;while(DOORFX.active()&&f<2000){const s0=calls.save||0,r0=calls.restore||0;DOORFX.draw(c,332,291,1/60);saves+=(calls.save||0)-s0-((calls.restore||0)-r0);f++}
  if(f>=2000||saves!==0||DOORFX.active())ok(false,'Ende '+t+'★/q'+q+': '+f+' Bilder, save/restore-Bilanz '+saves)}
 ok((calls.fillRect||0)>0&&(calls.arc||0)>0,'zeichnet Flächen und Bögen');
 ok(!calls.createLinearGradient&&!calls.createRadialGradient&&!calls.getImageData,'keine Verläufe, kein Pixel-Lesen');
 DOORFX.start(20,0);const p=DOOR.plan(20,0);DOORFX.draw(c,332,291,.3);
 ok(DOORFX.skip()===1&&Math.abs(ST.t-(p.tb-.08))<1e-9&&Math.abs(DOORFX.left()-(p.T-p.tb+.08))<1e-9,'erster Tipp springt kurz vor den Durchbruch');
 ok(DOORFX.skip()===2&&DOORFX.left()===0,'zweiter Tipp beendet');DOORFX.reset();ok(!DOORFX.active()&&DOORFX.skip()===0&&ST.p===null,'reset räumt auf');
 DOORFX.start(15,0);DOORFX.draw(c,332,291,5);ok(ST.t<=.1+1e-9,'große Zeitsprünge werden auf 0,1 s begrenzt')}

console.log('8) Quelltext');
{const fx=rd('doorgatefx.js'),a=fx.indexOf('BILD-SCHLEIFE ──'),b=fx.lastIndexOf('ENDE BILD-SCHLEIFE');ok(a>0&&b>a,'Markierungen der Bild-Schleife');
 const L=fx.slice(a,b).replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
 for(const [re,m] of[[/\bnew\b/,'new'],[/=>/,'Pfeilfunktion'],[/\.(push|map|filter|slice|forEach|concat|join)\(/,'Listen-Methode'],[/Math\.random/,'Math.random'],[/create(Linear|Radial|Conic)Gradient/,'Verlauf'],[/shadowBlur/,'shadowBlur'],[/`/,'Text-Vorlage'],[/\[\s*\]|\{\s*\}/,'Listen-/Objekt-Literal'],[/'\s*\+|\+\s*'/,'Text-Verkettung']])ok(!re.test(L),'Bild-Schleife ohne '+m);
 const g=rd('doorgate.js');ok(!/Math\.random|Date\.now|performance\.|document\.|window\./.test(g),'doorgate.js: kein Zufall, keine Uhr, kein DOM');
 const r=rd('rates.js');const gj=rd('game.js');ok(/RIFT:Object\.freeze/.test(r)&&!/weights|riftRoll|rollWeighted|pullTier/.test(gj.slice(gj.indexOf('function rateRows'),gj.indexOf('function summon'))+gj.slice(gj.indexOf('function summon'),gj.indexOf("$('altar').addEventListener"))),'Sonder-Zug-Raten nur in rates.js (game.js liest nur Namen und Anzeige)');
 const h=rd('index.html'),i=s=>h.indexOf('src="'+s+'"');ok(i('stufenglanzfx.js')>0&&i('stufenglanzfx.js')<i('doorgate.js')&&i('doorgate.js')<i('doorgatefx.js')&&i('doorgatefx.js')<i('game.js'),'Ladereihenfolge: stufenglanzfx, doorgate, doorgatefx, … game');
 const gm=rd('game.js');ok(/DOORFX\.start\(/.test(gm)&&/gateTap\(\)/.test(gm)&&/view==='vSummon'&&gate&&typeof gateFinish==='function'\)gateFinish\(\)/.test(gm),'game.js startet, überspringt und beendet beim Verlassen');
 ok(!require('./lib/helfer').ohneFreigabe(fs.readdirSync(path.join(dir,'img')).map(f=>'www/img/'+f)).some(f=>/door|riss|rift|tor_/i.test(f.slice(8))),'keine Bilddateien für das Tor (alles gezeichnet; Riss-Koloss-Boss §127 ausgenommen)');
 ok(!/Map\(|new Set/.test(fx+g),'kein Zwischenspeicher (nichts für guard.js)')}

async function browser(){const {chromium}=require('playwright');const B=await chromium.launch();const pg=await B.newPage({viewport:{width:360,height:640},deviceScaleFactor:1});
 const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_FILE|404/.test(m.text()))errs.push(m.text())});
 await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1500);
 await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
 await pg.evaluate(()=>{window.__gp=gatePull;gatePull=function(s,n,f,d){const r=window.__gp(s,n,f,d);if(r&&window.__T){r[0].tier=window.__T;r[0].rift=riftKind(window.__T)}return r}});
 const prep=(T,q)=>pg.evaluate(([T,q])=>{if(typeof closeModal==='function')closeModal();save.gems=99999;save.opt.q=q;window.__T=T;show('vSummon');renderSummon()},[T,q]);
 console.log('9) Browser 360×640: jedes Muster');
 for(const [T,q] of[[7,0],[12,0],[13,0],[15,0],[17,1],[18,0],[19,2],[20,0],[20,2]]){await prep(T,q);await pg.waitForTimeout(150);
  const s=await pg.evaluate(()=>{summon(1);return{on:DOORFX.active(),t:DOORFX.ST.p&&DOORFX.ST.p.t,dur:DOOR.dur(window.__T,save.opt.q|0)}});
  ok(s.on&&s.t===T,T+'★ (q'+q+'): Tor-Öffnung läuft');
  await pg.waitForTimeout(Math.min(1200,s.dur*.4));const mid=await pg.evaluate(()=>{const c=document.getElementById('altar');return{t:DOORFX.ST.t,w:c.width,h:c.height,cw:c.clientWidth}});
  ok(mid.t>.2,T+'★: das Bild läuft ('+mid.t.toFixed(2)+' s)');
  await pg.waitForTimeout(s.dur-Math.min(1200,s.dur*.4)+500);
  const m=await pg.evaluate(()=>{const h=document.querySelector('#sheet h2'),b=document.querySelector('#sheet .pull'),bd=b&&b.querySelector('.rbadge'),nm=b&&b.querySelector('b');
   const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom}};return{h:h&&h.textContent,cls:b&&b.className,bd:bd&&bd.textContent,rb:R(bd),rc:R(b),rn:R(nm),on:DOORFX.active(),gate:!!gate,vw:innerWidth}});
  ok(!m.on&&!m.gate&&m.h,T+'★: danach Ergebnis „'+m.h+'“, Tor aufgeräumt');
  if(T>=15){const nm=T>=18?'Riss-Zug':'Lichtbruch';ok(m.h.startsWith(nm+' · ')&&m.bd===nm&&/\bsx\b/.test(m.cls)&&m.cls.includes(T>=18?'rift':'light'),T+'★: Titel und Abzeichen „'+nm+'“');
   ok(m.rb.l>=m.rc.l-1&&m.rb.r<=m.rc.r+1&&m.rb.b<=m.rn.t+1&&m.rc.r<=m.vw,T+'★: Abzeichen liegt in der Karte über dem Namen, nichts ragt aus dem Bild')}
  else ok(!m.bd&&!/\bsx\b/.test(m.cls),T+'★: kein Sonder-Abzeichen')}
 console.log('10) Überspringen und Verlassen');
 await prep(20,0);await pg.waitForTimeout(150);await pg.evaluate(()=>summon(1));await pg.waitForTimeout(400);
 await pg.click('#altar');await pg.waitForTimeout(80);let s=await pg.evaluate(()=>({t:DOORFX.ST.t,tb:DOORFX.ST.p&&DOORFX.ST.p.tb,on:DOORFX.active()}));
 ok(s.on&&s.t>=s.tb-.1,'erster Tipp springt zum Durchbruch ('+(s.t||0).toFixed(2)+' / '+s.tb+' s)');
 await pg.click('#altar');await pg.waitForTimeout(250);s=await pg.evaluate(()=>({on:DOORFX.active(),gate:!!gate,h:(document.querySelector('#sheet h2')||{}).textContent}));
 ok(!s.on&&!s.gate&&/^Riss-Zug · /.test(s.h||''),'zweiter Tipp zeigt sofort das Ergebnis und fällt nicht auf die Ergebniskarte durch ('+s.h+')');
 await prep(18,0);await pg.waitForTimeout(150);await pg.evaluate(()=>summon(1));await pg.waitForTimeout(500);
 s=await pg.evaluate(()=>{show('vHome');return{on:DOORFX.active(),gate:!!gate,h:(document.querySelector('#sheet h2')||{}).textContent,sd:document.getElementById('s1').disabled}});
 ok(!s.on&&!s.gate&&/Riss-Zug/.test(s.h||''),'Verlassen der Ansicht beendet die Animation, das Ergebnis geht nicht verloren');
 await pg.waitForTimeout(4500);s=await pg.evaluate(()=>({on:DOORFX.active(),gate:!!gate}));ok(!s.on&&!s.gate,'kein später Zeitgeber startet etwas neu');
 console.log('10b) Langsames Gerät und Klänge');
 {const cdp=await pg.context().newCDPSession(pg);await prep(20,0);await pg.waitForTimeout(150);
  await pg.evaluate(()=>{window.__fin=null;window.__tn=0;if(!window.__gf0){window.__gf0=gateFinish;gateFinish=function(){if(window.__fin===null)window.__fin=DOORFX.ST.t;return window.__gf0()}}
   if(!window.__tn0){window.__tn0=tone;tone=function(f,d){if((f===55&&d===.35)||d===.9||(f===40&&d===1.6))window.__tn++;return window.__tn0.apply(this,arguments)}   /* nur die Tor-Klänge (gateCue) zählen, nicht die Enthüllung */}});
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:20});await pg.evaluate(()=>summon(1));
  for(let i=0;i<120;i++){await pg.waitForTimeout(250);if(await pg.evaluate(()=>window.__fin!==null))break}
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});const f=await pg.evaluate(()=>({fin:window.__fin,T:DOOR.plan(20,0).T}));
  ok(f.fin!==null&&f.fin>=f.T-.02,'bei 20-fach gebremster CPU endet die Öffnung erst nach dem letzten Bild der Animation ('+(f.fin==null?'nie':f.fin.toFixed(2))+' / '+f.T+' s)');
  await pg.evaluate(()=>{closeModal();window.__fin=null});await prep(20,0);await pg.waitForTimeout(150);
  await pg.evaluate(()=>{summon(1);window.__tn=0});await pg.waitForTimeout(150);await pg.click('#altar');await pg.waitForTimeout(60);await pg.click('#altar');
  const n0=await pg.evaluate(()=>window.__tn);await pg.waitForTimeout(4500);const n1=await pg.evaluate(()=>window.__tn);
  ok(n1===n0,'nach dem Überspringen kommen keine Tor-Klänge mehr nach ('+(n1-n0)+')');
  await pg.evaluate(()=>{closeModal();window.__tn=0});await prep(20,0);await pg.waitForTimeout(150);await pg.evaluate(()=>{summon(1);window.__tn=0});
  await pg.waitForTimeout(6000);const n2=await pg.evaluate(()=>window.__tn);ok(n2===5,'ohne Überspringen spielen Herzschläge, Durchbruch und Leeren-Blick ('+n2+' Klänge)');
  await pg.evaluate(()=>closeModal())}
 console.log('11) Ratentabelle und Speicher');
 await pg.evaluate(()=>{closeModal();window.__T=0;show('vSummon');renderSummon()});await pg.waitForTimeout(200);
 const t=await pg.evaluate(()=>{const tb=document.querySelector('table.rates'),rows=[...document.querySelectorAll('#rates tr')];const r=tb.getBoundingClientRect();
  return{n:rows.length,h:rows[0]&&rows[0].textContent,r20:rows.find(x=>/20/.test(x.cells[0]&&x.cells[0].textContent)),sw:document.documentElement.scrollWidth,vw:innerWidth,tr:r.right,tw:tb.scrollWidth,tc:tb.clientWidth,txt:rows.map(x=>x.textContent).join('|')}});
 ok(t.n>=21&&/Sonder-Zug/.test(t.h),'Ratentabelle: Kopfzeile Sonder-Zug und Zeilen 20★–1★ ('+t.n+' Zeilen)');
 ok(/Riss-Zug/.test(t.txt)&&/Lichtbruch/.test(t.txt)&&/0[.,]0025/.test(t.txt),'20★ mit 0,0025 % und Namen sichtbar');
 ok(t.sw<=t.vw&&t.tr<=t.vw+1,'nichts ragt seitlich über 360 px ('+t.sw+', Tabelle bis '+Math.round(t.tr)+')');
 const mem=await pg.evaluate(async()=>{const a=[];for(let i=0;i<8;i++){window.__T=20;summon(1);gateTap();gateTap();closeModal();await new Promise(r=>setTimeout(r,30))}return{on:DOORFX.active(),n:DOORFX.ST.n}});
 ok(!mem.on&&mem.n===0,'acht schnelle Sonder-Züge hintereinander: nichts bleibt hängen');
 ok(errs.length===0,'keine Seitenfehler'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 await B.close()}

(async()=>{if(PORT){try{await browser()}catch(e){ok(false,'Browser: '+e.message)}}
 console.log(bad?bad+' von '+n+' Prüfungen FEHLGESCHLAGEN':'Alle '+n+' Tor-Riss-Prüfungen bestanden'+(PORT?' (mit Browser)':' (ohne Browser)'));process.exit(bad?1:0)})();
