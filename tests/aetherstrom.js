/* Tests für das Set „Aetherstrom“ (Kunstleiste +12 %), CLAUDE.md §83.
   Aufruf: node tests/aetherstrom.js <www> [Port]
   Ohne Port: Quelltext (Tabelle, Verrechnung, Reihenfolge). Mit Port (Server auf <www>, Playwright): echte Rechnung in stats()/gain()
   – Wirkung (+0,12 auf den Leisten-Faktor gm), Resonanz ×1,5, Plätze 1+2, Mischung, Addition mit Ausrüstung, Deckel, Statuseffekte. */
const fs=require('fs'),path=require('path');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
const w3=src('world3.js'),game=src('game.js'),gear=src('gear.js');

console.log('1) Quelltext');
ok(/\{n:'Aetherstrom',c:'#c58cff',b:\{gauge:12\},d:'Kunstleiste \+12 %'\}/.test(w3),'SETS: Aetherstrom hat gauge:12 und den Text „Kunstleiste +12 %“ (eine Stelle für Zahl und Text)');
ok(/const SETS=\[[\s\S]*?\];/.test(w3)&&(w3.match(/Aetherstrom/g)||[]).length===1,'Aetherstrom kommt nur einmal in world3.js vor (keine zweite Rechnung)');
ok(/for\(const k of\['atk','hp','def','crit','gauge'\]\)b\[k\]\+=sb\[k\]/.test(game),'eqBonus addiert das Set-Feld gauge zum Ausrüstungs-Feld gauge');
ok(/gm:1\+e\.gauge\/100\+SOUL\.bonus\('gauge',sn\.gauge\)\+\(PB\.gm\|\|0\)\+\(HB\?HB\.gauge:0\)/.test(game),'stats(): gm = 1 + (Ausrüstung+Set)/100 + Seelenpfad + Pfad + Stufe 15–20 (alles addiert)');
ok(/h\.gauge\+v\*h\.gm\*\(h\.m\?h\.m\.gm:1\)/.test(game),'gain(): Zuwachs = Grundwert × gm × Kampf-Modifikator (m.gm), keine Wirkung auf den Startwert');
ok(/h\.ug\+v\*h\.gm\*\.32/.test(game),'gain(): auch die Ultra-Leiste (ab Stufe 6) lädt mit gm');
ok(/const TOTB=Object\.freeze\(\{[^}]*gauge:450/.test(gear),'Summen-Deckel der Ausrüstung (gauge 450) gilt vor dem Set-Bonus');
ok(/const setOf=it=>it\?\(it\.s!=null\?it\.s:\(it\.u\|\|0\)%SETS\.length\):-1;/.test(w3),'Set hängt nur an der Teil-Nummer, nicht an der Stufe: Äther-Teile 15–20 auf Platz 1+2 geben denselben Set-Bonus (§120)');
if(!PORT){console.log(`\nAetherstrom (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const pg=await(await b.newContext({viewport:{width:360,height:640}})).newPage();const errs=[];pg.on('pageerror',x=>errs.push(x.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(t=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT);

  console.log('2) Wirkung in stats()');
  const R=await pg.evaluate(()=>{
    const S=__ae.save,id=HEROES.filter(h=>!(typeof SND!=='undefined'&&SND.isSonder(h)))[0].id,H=HEROES[id];S.owned[id]=S.owned[id]||{lv:5,xp:0,aw:0,at:++S.n};const o=S.owned[id];o.path=null;o.imp=o.imp||{};o.sn=o.sn||{};
    const AET=SETS.findIndex(s=>s.n==='Aetherstrom');
    const mk=(ty,r,s,L)=>{const x=GEAR.make(ty,r,L||50,++S.iu);if(s!=null)x.s=s;S.items.push(x);return x.u};
    const setTal=on=>{if(on){const t={u:++S.iu,e:'guard',v:10,r:3};(S.tals=S.tals||[]).push(t);o.tal=t.u}else o.tal=null};
    const gm=()=>stats(H).gm,sb=()=>setBonus(id),res={AET};
    o.eq=[null,null,null,null,null];setTal(false);res.base=gm();
    const a1=mk('atk',5,AET),a2=mk('hp',5,AET);o.eq=[a1,a2,null,null,null];res.aet=gm();res.sbOn=sb().on;res.sbG=sb().gauge;res.sbS=sb().s;res.dispG=stats(H).ggm;
    setTal(true);res.aetRes=gm();res.sbRes=sb().res;res.sbResG=sb().gauge;res.dispResG=stats(H).ggm;setTal(false);
    const d1=mk('atk',5,0),d2=mk('hp',5,1);o.eq=[a1,d1,null,null,null];res.mix=gm();res.mixOn=sb().on;
    const a3=mk('def',5,AET),a4=mk('crit',5,AET);o.eq=[d1,d2,a3,a4,null];res.p34=gm();res.p34On=sb().on;
    o.eq=[a1,a2,a3,a4,null];res.four=gm();
    o.eq=[a3,a1,null,null,null];res.swap=gm();
    /* mit Ausrüstungs-Leiste: Platz 1 = Aether-Teil mit Leiste (Art 'gauge'), Platz 2 = zweites Teil desselben Sets */
    const g1=mk('gauge',5,AET),g2=mk('gauge',5,AET);o.eq=[g1,g2,null,null,null];
    const gv=getItem(g1).v+getItem(g2).v;res.gearV=gv;res.gearSet=gm();res.gearSetG=stats(H).ggm;
    const n1=mk('gauge',5,0),n2=mk('gauge',5,1);o.eq=[n1,n2,null,null,null];res.gearOnly=gm();res.gearOnlyOn=sb().on;
    /* Deckel: sehr starke Leisten-Teile, Summe der Ausrüstung bleibt ≤ 450, der Set-Bonus kommt danach dazu */
    const big=[];for(let i=0;i<2;i++){const x=GEAR.make('gauge',14,400,++S.iu);x.v=400;x.s=AET;S.items.push(x);big.push(x.u)}
    o.eq=[big[0],big[1],null,null,null];res.capG=stats(H).ggm;res.capGm=gm();
    /* Seelenpfad addiert sich */
    o.eq=[a1,a2,null,null,null];o.sn={gauge:3};res.soul=gm();res.soulBonus=SOUL.bonus('gauge',3);o.sn={};
    /* Stufe 15–20: Zusatz-Leiste der Stufe addiert sich */
    res.HB=(typeof hiBonus==='function'&&hiBonus(15))?hiBonus(15).gauge:null;
    /* Spielstand unverändert gespeichert */
    res.hasTxt=SETS[AET].d;res.id=id;return res});
  const near=(a,b)=>Math.abs(a-b)<1e-9;
  ok(R.AET===4,'Aetherstrom ist Set Nummer 5 (Index 4)');
  ok(near(R.aet-R.base,.12),`zwei Aetherstrom-Teile auf Platz 1 + 2: Leisten-Faktor +0,12 (${R.base.toFixed(3)} → ${R.aet.toFixed(3)})`);
  ok(R.sbOn&&R.sbS===4&&R.sbG===12,'setBonus: aktiv, Set 4, gauge 12');
  ok(R.dispG===12,'Anzeige-Wert (ggm) = 12 (derselbe Bonus wie in der Rechnung)');
  ok(near(R.aetRes-R.base,.18)&&R.sbRes&&R.sbResG===18&&R.dispResG===18,`Resonanz (Talisman): ×1,5 → +18 % (Faktor +0,18)`);
  ok(near(R.mix-R.base,0)&&!R.mixOn,'Teile aus zwei verschiedenen Sets: kein Bonus');
  ok(near(R.p34-R.base,0)&&!R.p34On,'zwei Aetherstrom-Teile auf Platz 3 + 4 zählen nicht (nur Platz 1 + 2)');
  ok(near(R.four-R.aet,0),'vier Aetherstrom-Teile geben nicht mehr als zwei (kein Stapeln, +0,12 bleibt)');
  ok(near(R.swap-R.aet,0),'Reihenfolge der zwei Plätze ist egal');
  ok(near(R.gearSet-R.base,(R.gearV+12)/100)&&R.gearSetG===Math.min(450,R.gearV)+12,`Addition mit Ausrüstungs-Leiste: Faktor = 1 + (Teile ${R.gearV} + Set 12)/100 (${R.gearSet.toFixed(3)})`);
  ok(R.gearOnlyOn===false&&R.gearOnly>R.base,'Leisten-Teile ohne Set wirken weiter nur mit ihrem Teilwert');
  ok(R.capG===450+12&&near(R.capGm-R.base,4.62),`Deckel: Ausrüstung höchstens 450, der Set-Bonus kommt danach dazu (=${R.capG}); kein zweiter Deckel für das Set`);
  ok(near(R.soul-R.aet-R.soulBonus,0),'Seelenpfad „Aetherfluss“ addiert sich zum Set (nicht multipliziert)');
  ok(R.HB==null||R.HB>=0,'Stufe 15–20 liefert nur zusätzliche Leiste (addiert)');
  ok(R.hasTxt==='Kunstleiste +12 %','Anzeigetext des Sets lautet „Kunstleiste +12 %“');

  console.log('3) Wirkung im Kampf (gain)');
  const G=await pg.evaluate(AETid=>{
    const S=__ae.save,id=HEROES.filter(h=>!(typeof SND!=='undefined'&&SND.isSonder(h)))[0].id,o=S.owned[id];const AET=SETS.findIndex(s=>s.n==='Aetherstrom');
    const mk=(ty,s)=>{const x=GEAR.make(ty,5,50,++S.iu);x.s=s;S.items.push(x);return x.u};
    const run=(er,eq,tal)=>{o.eq=eq;o.tal=null;if(tal){const t={u:++S.iu,e:'guard',v:10,r:3};(S.tals=S.tals||[]).push(t);o.tal=t.u}
      S.team=[id];sd={rule:{}};makeHeroes();const h=heroes[0];h.er=er;h.gauge=0;h.ug=0;h.st={};h.dead=false;h.m={gm:1};const r={start:h.gauge,gm:h.gm};
      gain(h,22);r.g1=h.gauge;r.u1=h.ug;h.gauge=0;h.ug=0;h.st={fluch:1};gain(h,22);r.fl=h.gauge;h.st={aeth:1};gain(h,22);r.ae=h.gauge;h.st={};
      h.m={gm:1.5};h.gauge=0;gain(h,22);r.buff=h.gauge;h.m={gm:1};h.gauge=190;gain(h,22);r.cap=h.gauge;h.er=3;h.gauge=95;gain(h,22);r.cap100=h.gauge;return r};
    const none=[null,null,null,null,null],a=[mk('atk',AET),mk('hp',AET),null,null,null];
    return{a0:run(5,none,false),a1:run(5,a,false),a2:run(5,a,true),a6:run(6,a,false),a0_6:run(6,none,false)}},4);
  const A0=G.a0,A1=G.a1,A2=G.a2;
  ok(A1.start===0&&A0.start===0,'Startwert der Kunstleiste bleibt 0: Ätherstrom ändert den Startwert nicht');
  ok(near(A1.gm-A0.gm,.12),`Kampf-Einheit trägt gm +0,12 (${A0.gm.toFixed(3)} → ${A1.gm.toFixed(3)})`);
  ok(near(A1.g1,22*A1.gm)&&near(A0.g1,22*A0.gm),`gain(22): Zuwachs = 22 × gm (${A0.g1.toFixed(2)} → ${A1.g1.toFixed(2)}, also +${(A1.g1-A0.g1).toFixed(2)} je Treffer)`);
  ok(near(A2.gm-A0.gm,.18)&&A2.g1>A1.g1,'mit Talisman (Resonanz) +0,18: mehr Zuwachs als ohne');
  ok(A1.fl===0&&A1.ae===0,'Fluch und Aether-Zustand blockieren den Zuwachs weiter (auch mit Ätherstrom)');
  ok(near(A1.buff,22*A1.gm*1.5),'Kampf-Modifikator (m.gm) wird multipliziert: gm × 1,5 (Set addiert sich in gm, Buffs multiplizieren)');
  ok(A1.cap===200&&A1.cap100===100,'Obergrenzen bleiben: Stufe 5+ höchstens 200 %, darunter 100 %');
  ok(G.a6.u1>G.a0_6.u1&&near(G.a6.u1,22*G.a6.gm*.32),'ab Stufe 6 lädt auch die Ultra-Leiste mit gm (22 × gm × 0,32)');
  ok(errs.length===0,'keine Konsolenfehler'+(errs.length?': '+errs.slice(0,2).join(' | '):''));
  await b.close();
  console.log(`\nAetherstrom: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER im Browserteil:',e.message);process.exit(1)});
