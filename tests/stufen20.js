/* Test für die Entwicklungsstufen 15–20 (Patch 4.30, CLAUDE.md §80).
   Aufruf: node tests/stufen20.js <www> [Port]
   Ohne Port: Daten und Regeln (Werte, Kosten, Turm-Material, Turbo, Konfiguration, Quelltext-Leitplanken) und Rückwärtsverträglichkeit der Stufen 1–14.
   Mit Port (Playwright): alle Stufen 1–20 in Heldenmenü, Entwicklungsfenster, Legende und Kampf ohne Skriptfehler, Stufen-Vorschau bei 360×640,
   Regenbogen-Glanzwisch nur auf Stufe 18–20, Cache-Grenzen, Turbo im echten Schaden. */
const vm=require('vm'),fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const ctx={console,Math,navigator:{},document:{},window:{},module:{exports:{}}};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','sboss.js','relics.js','gear.js','roster.js','tiers.js','bolt.js','tower.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={STAGE_HI,TMAT,TMAT_DROP,TURBO,MAXR,RAR,evoCost,stagePreview,tmatOf,hiBonus,maxTop,TIER_CFG,TIER_ARMOR,TIER_TOP,TIERS,BOLT,TOWER,RST,SUMMON,EVON}',ctx);
const X=ctx.X,H=X.STAGE_HI;

/* 1) Werte der Stufen 15–20 steigen gleichmäßig; Stufen 1–14 unverändert (Rückwärtsverträglichkeit) */
ok(X.MAXR===20&&X.TIER_TOP===20,'höchste Stufe ist 20 (data.js und tiers.js)');
const L=[15,16,17,18,19,20];
ok(L.every(t=>X.RAR[t]&&X.RAR[t].n&&X.RAR[t].c&&X.RAR[t].max>0),'RAR hat Name, Farbe und Max-Level für 15–20');
ok(L.every((t,i)=>i===0||(H[t].max>H[t-1].max&&H[t].grow>H[t-1].grow&&H[t].crit>H[t-1].crit&&H[t].gauge>H[t-1].gauge)),'Max-Level, Wachstum, Krit und Kunstleiste steigen von Stufe zu Stufe');
ok(X.RAR[15].max>X.RAR[14].max&&H[15].grow>X.RST.grow(13),'Stufe 15 liegt über Stufe 14 (Level und Wachstum)');
ok(new Set(L.map(t=>H[t].n)).size===6&&L.every(t=>X.TIER_CFG[t].n===X.RAR[t].n&&X.TIER_CFG[t].pal.main===X.RAR[t].c),'Namen und Hauptfarben: eine Quelle (TIER_CFG) und gleich in RAR, alle verschieden');
const OLDG=[1,1.375,1.75,2.125,2.5,3.5,4.5,5.5,6.5,7.5,8.5,9.5,10.5,11.5],OLDC=[[4,500,0,0],[8,2000,0,0],[12,4500,0,0],[16,8000,0,0],[20,12500,5,0],[24,18000,10,0],[28,24500,15,1],[32,32000,20,2],[36,40500,25,3],[40,50000,30,4],[44,60500,35,5],[48,72000,40,6],[52,84500,45,7]],OLDM=[0,20,35,50,70,100,120,150,170,190,200,210,220,230,250];
ok(OLDG.every((g,e)=>Math.abs(X.RST.grow(e)-g)<1e-9),'Wachstum der Stufen 1–14 unverändert (RST.grow)');
ok(OLDC.every((c,i)=>{const o=X.evoCost(i+1);return o.ess===c[0]&&o.gold===c[1]&&o.gems===c[2]&&o.kris===c[3]&&o.tn===0&&o.tk===''}),'Kosten der Entwicklung 1→14 unverändert, ohne Turm-Material');
ok(OLDM.every((m,r)=>!r||X.RAR[r].max===m),'Max-Level der Stufen 1–14 unverändert');

/* 2) Beschwören bleibt bei Stufe 14; 15–20 nur über die Entwicklung */
ok(L.every(t=>X.RAR[t].rate===0),'Stufen 15–20 haben keine Beschwörungsrate');
{const w=X.SUMMON.W||X.SUMMON.weights||null,ks=w?Object.keys(w).map(Number):null;
  ok(!w||ks.every(k=>k>=1&&k<=14),'Beschwörungs-Gewichte nur für Stufe 1–14');}
ok(X.maxTop(1)===20&&X.maxTop(14)===20,'jeder Held kann bis Stufe 20 wachsen');
ok(/ev:Math\.min\(tier\[i\]-h\.r\+ev,SUMMON_MAX-h\.r\)/.test(rd('meta.js')),'Arena-Gegner enden wie bisher bei Stufe 14 (kein Preissprung durch die neuen Stufen)');
ok(vm.runInContext('SUMMON_MAX',ctx)===14&&/effR\(H\)<SUMMON_MAX/.test(rd('meta.js'))&&/x>=SUMMON_MAX\)return info\('Sternenfusion'/.test(rd('meta.js')),'Sternenfusion (und Beschwörung) enden bei 14, Stufe 15–20 gibt es nur über die Entwicklung')

/* 3) Kosten 14→20: steigend, mit eigenem Turm-Material je Stufe */
{let prev=null,good=true,mat=true;for(let er=14;er<=19;er++){const c=X.evoCost(er);const q=prev;prev=c;
    if(q&&!(c.ess>q.ess&&c.gold>q.gold&&c.gems>q.gems&&c.kris>q.kris))good=false;
    const t=H[er+1];if(!(c.tk===t.tk&&c.tn===t.tc&&c.tn>0))mat=false}
  ok(good,'Kosten (Essenz, Gold, Juwelen, Kristalle) steigen von 14→15 bis 19→20');ok(mat,'jede Stufe 15–20 verlangt ihr eigenes Turm-Material in der festgelegten Menge');
  const a=X.evoCost(13),b=X.evoCost(14);ok(b.gold>a.gold&&b.ess>a.ess,'der Sprung 14→15 ist teurer als 13→14')}

/* 4) Turm-Material: Etagen-Schwellen, Mengen, Drop nur auf Boss-Etagen */
ok(X.TMAT.length===6&&JSON.stringify(X.TMAT.map(m=>m.floor))==='[800,1500,1500,3000,4000,6000]','Kern-Etagen (Balance 4.55, §106): 800 / 1500 / 1500 / 3000 / 4000 / 6000');
ok(JSON.stringify(X.TMAT.map(m=>m.rare))==='[800,800,1500,3000,3000,4000]','erste seltene Funde: 16★ ab 800, 19★ ab 3000, 20★ ab 4000');
ok(X.TMAT.every((m,i)=>m.st===15+i&&m.k==='tm'+m.st&&m.n&&m.ic&&m.need>0&&m.rare<=m.floor&&(i===0||(m.floor>=X.TMAT[i-1].floor&&m.need>=X.TMAT[i-1].need))),'Material je Stufe: Schlüssel, Name, Symbol, Menge steigt, Kern-Etage fällt nie');
ok(new Set(X.TMAT.map(m=>m.k)).size===6&&X.tmatOf('tm17').st===17&&X.tmatOf('kris')===null,'Schlüssel eindeutig, tmatOf findet Material und sonst nichts');
const T=X.TOWER,D=X.TMAT_DROP,TM=k=>o=>o&&o[k]||0;
ok(T.matsAt(790,true)&&!TM('tm15')(T.matsAt(790,true))&&T.matsAt(795,true)===null&&!TM('tm15')(T.matsAt(100,true)),'unter 800 kein Material der Stufe 15, normale Etagen ohne Zufall: nichts');
ok(TM('tm15')(T.matsAt(800,true))===2&&TM('tm15')(T.matsAt(810,false))===1,'ab Etage 800: Urgewalt-Kern auf jeder Boss-Etage, Erstbesteigung 2, Wiederholung 1');
ok(['tm18','tm19','tm20'].every(k=>!TM(k)(T.matsAt(2990,true,()=>0)))&&TM('tm20')(T.matsAt(6000,true))===2&&TM('tm19')(T.matsAt(9990,false))===1,'Riss-Material erst im Tiefen Turm, Ewigkeitskristall sicher erst im Äther');
ok(D.firstP>100&&D.ward>100,'Erstbesteigung und Etagenwächter verbessern die Chancen');
{const st=T.fresh();st.best=805;const o=T.clear(st,810,sp=>({t:sp.t,r:sp.r,L:sp.L})),o2=T.clear(st,820,sp=>({t:sp.t,r:sp.r,L:sp.L}));
  ok(o.mats&&o.mats.tm15===2&&o.boss&&o.base&&o.base.kris===4&&o.base.ess===8,'clear() meldet Material (Turm-Material und Basis) der Boss-Etage 810');const st2=T.fresh();st2.best=0;const o3=T.clear(st2,3,sp=>({}));ok(o3.mats===null,'clear() auf Etage 3: kein Material der Stufen 15–20');
  ok(o2.mats&&o2.mats.tm15===2,'weitere Boss-Etage: wieder Erstbesteigung');}
ok(/R\.bag\[k\]=\(R\.bag\[k\]\|\|0\)\+o\.mats\[k\]/.test(rd('meta.js'))&&/tmatOf\(k\)/.test(rd('game.js')),'Sieg auf der Boss-Etage legt das Material in die Belohnung (R.bag), die Anzeige kennt es');
ok(/c\.tn\)save\.bag\[c\.tk\]-=c\.tn/.test(rd('meta.js'))&&/tm:\(save\.bag\[c\.tk\]\|\|0\)>=c\.tn/.test(rd('meta.js')),'Entwicklung bucht das Material ab und prüft es');

/* 5) Vorschau-Text: Werte, Material, Etage, Turbo nur auf 20, Regenbogen ab 18 */
{const P=L.map(t=>X.stagePreview(t));ok(P.every((p,i)=>p&&p.name===H[L[i]].n&&p.mat===H[L[i]].tk&&p.floor===X.TMAT[L[i]-15].floor&&p.need===H[L[i]].tc&&p.lines.length>=3),'stagePreview liefert Name, Material, Etage, Menge und Zeilen');
  ok(P.every((p,i)=>/Regenbogen/.test(p.lines.join('|'))===(L[i]>=18))&&P.every((p,i)=>/Turbo/.test(p.lines.join('|'))===(L[i]===20)),'Regenbogen in der Vorschau nur ab 18, Turbo nur auf 20');
  ok(X.stagePreview(14)===null&&X.stagePreview(5)===null,'unter 15 keine Vorschau')}

/* 6) Turbo der Stufe 20 */
ok(X.TURBO.er===20&&X.TURBO.pen>0&&X.TURBO.pen<=.4&&X.TURBO.boss>1&&X.TURBO.boss<=1.25&&X.TURBO.tough<1&&X.TURBO.tough>=.8,'Turbo: Durchschlag höchstens 40 %, Bossschaden höchstens +25 %, Zähigkeit höchstens −20 %');
{const g=rd('game.js'),i=g.indexOf('function strike('),blk=g.slice(i,i+3200);
  ok(/att\.isHero&&att\.er>=TURBO\.er/.test(blk)&&/1-TURBO\.pen/.test(blk)&&/tb&&def\.boss\)d\*=TURBO\.boss/.test(blk)&&/def\.er>=TURBO\.er\)(d|rf)\*=TURBO\.tough/.test(blk),'strike(): Durchschlag, Bossschaden und Zähigkeit nur für Helden ab Stufe 20');
  ok(!/new |=\[\]|=\{/.test(blk.slice(blk.indexOf('const tb='),blk.indexOf('const tb=')+260)),'Turbo legt in strike() keine Objekte an')}

/* 7) Optik-Konfiguration 15–20: Prisma-Linie mit steigender Anzahl, gedeckelte Dämpfung */
{const C=L.map(t=>X.TIER_CFG[t]);
  ok(C.every(c=>c.seal==='prism'&&c.sig==='zodiac'&&c.crest==='crown'&&c.layers.includes('seal')&&c.layers.includes('aura')&&c.pal.opal.length===4),'15–20 setzen Prismasiegel, Tierkreis und Krone von 14 fort, vier Opalfarben');
  const up=k=>C.every((c,i)=>i===0||c[k]>=C[i-1][k]),upS=C.every((c,i)=>i===0||c.soft.a>=C[i-1].soft.a),A=X.TIER_CFG[14];
  ok(['spikes','flow','streak','wfx'].every(up)&&C[0].spikes>A.spikes&&C[0].flow>=A.flow&&C[0].streak>=A.streak,'Zacken, Sicheln, Lichtbalken und Waffenzungen wachsen und liegen über Stufe 14');
  ok(upS&&C.every(c=>c.soft.a<=.84&&c.soft.sat<=.84&&c.lim.auraA<=.9&&c.lim.orbit<=6&&c.orbit.n<=6&&c.wing.len<=100&&c.wing.n<=12&&c.streak<=13),'Dämpfung höchstens .84, Aura höchstens .9, Begleiter höchstens 6, Flügel im vorgezeichneten Bild');
  const pal=new Set(C.map(c=>c.pal.opal.join()));ok(pal.size===6&&new Set(C.map(c=>c.pal.main)).size===6,'jede Stufe hat ihre eigene Palette');
  const p=X.TIERS.plan(20,'glut',0),q=X.TIERS.plan(25,'glut',0);ok(p===q&&p.tier===20&&X.TIERS.cfg(99)===X.TIER_CFG[20],'Auflösung begrenzt auf Stufe 20 (Plan wird wiederverwendet)')}
{const A=X.TIER_ARMOR,P=L.map(t=>A[t]);
  ok(P.every(p=>p&&p.dark>=.58&&p.dark<=.7&&p.rim>0&&p.bolts>=4&&p.bolts<=6&&Array.isArray(p.dc)&&p.dc.length===3&&p.col&&p.bp&&X.BOLT.PAL[p.bp]&&p.core&&(!p.ba||(p.ba>=.7&&p.ba<=1))&&(!p.bwk||(p.bwk>=1&&p.bwk<=1.5))),'15–20: dunkle Schicht, Kante, Blitzzahl 4–6, Blitzfarbe aus BOLT.PAL');
  ok(P.every((p,i)=>i===0||p.bolts>=P[i-1].bolts)&&A[14].bolts<=P[0].bolts,'Blitzzahl steigt (14 ≤ 15 ≤ … ≤ 20)');
  ok(new Set(P.map(p=>p.bp)).size===6&&!Object.keys(X.BOLT.PAL).includes('undefined'),'jede Stufe hat ihre Blitzfarbe');
  {const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);return .2126*v[0]+.7152*v[1]+.0722*v[2]},O=X.BOLT.PAL[A[20].bp];
    ok(A[20].bp==='obsidian'&&lum(O[1])<.03&&lum(O[2])<.02&&lum(A[20].core)<.02&&lum(O[0])>.2,'Stufe 20: schwarze Blitze (Hülle und Kern fast schwarz) mit heller Leuchtkante');
    ok(L.filter(t=>t<20).every(t=>lum(X.BOLT.PAL[A[t].bp][1])>.15),'Stufe 15–19: Blitze bleiben hell');}
  ok(L.every(t=>!!A[t].rb===(t>=18))&&!A[14].rb&&!A[10].rb,'Regenbogen-Glanzwisch nur auf Stufe 18, 19 und 20');
  ok(L.filter(t=>t>=18).every(t=>{const r=A[t].rb;return r.a>0&&r.a<=.4&&r.per>=2.5&&r.act>0&&r.act<=.5&&r.bw>=12&&r.bw<=24}),'Regenbogen: Deckkraft höchstens .4, fester Takt, aktiver Anteil höchstens die Hälfte');
  ok(Object.isFrozen(A[18])&&Object.isFrozen(A[18].rb)&&Object.isFrozen(X.TURBO)&&Object.isFrozen(H[15])&&Object.isFrozen(X.TMAT),'Tabellen sind eingefroren')}

/* 8) Quelltext-Leitplanken: keine Objekte im Bild, Cache-Grenzen, Logik und Anzeige getrennt */
{const AF=rd('armorfx.js'),loop=AF.slice(AF.indexOf('---- BILD-SCHLEIFE'),AF.indexOf('ENDE BILD-SCHLEIFE'));
  ok(/P\.rb&&m\.rb&&gq<2/.test(loop)&&/hsl\(/.test(AF)&&!/hsl\(/.test(loop),'Regenbogen im Bild nur als Ausschnitt eines vorgezeichneten Bildes (Farbverlauf entsteht einmal in make())');
  ok(!/new |\.map\(|\.filter\(|\[\.\.\.|Math\.random|createLinearGradient|createElement|getImageData/.test(loop),'Bild-Schleife von ARMFX: keine Allokation, kein Zufall, keine Verläufe, keine Pixel-Lesung');
  ok(/lim:20/.test(AF)&&/ARMC\.size>CFG\.lim/.test(AF),'Rüstungs-Cache bleibt bei 20 Einträgen (LRU)');
  ok(!/document|innerHTML|save\./.test(rd('data.js').slice(rd('data.js').indexOf('const STAGE_HI'),rd('data.js').indexOf('const EVON'))),'Stufen-Daten ohne DOM und ohne Spielstand (reine Logik)');
  const TF=rd('tierfx.js');ok(/TIER_TOP/.test(TF)&&!/for\(let t=10;t<=14;t\+\+\)/.test(TF)&&/t>=14\?opalGrad/.test(TF)||/t>=14\)gr=opalGrad/.test(TF),'tierfx.js zeichnet 15–20 mit dem Opal-Verlauf der Prisma-Linie');
  ok(/lim=\s*TLIM|TLIM=160/.test(TF)&&/TSPR\.size>TLIM/.test(TF),'Prestige-Cache bleibt bei 160 Einträgen (LRU)');
  const G=rd('guard.js');ok(/ARMFX\.ARMC/.test(G)&&/TSPR/.test(G),'beide Caches sind bei guard.js angemeldet');
  {const M=rd('meta.js');ok([11,12,13,14,15,16,17,18,19,20].every(t=>new RegExp('[ {]'+t+":\\['").test(M.slice(M.indexOf(' high:{'),M.indexOf('const ARCK')))),'Legende hat für jede Stufe 11–20 ein Kapitel (LORE.high), sonst bräche die Heldenlegende ab Stufe 15')}
  ok(/\.fprev/.test(rd('style.css'))&&/function stageHint\(/.test(rd('game.js')),'Vorschau im Heldenmenü: Stil und Funktion vorhanden');
  ok(!fs.readdirSync(path.join(dir,'img')).some(f=>/tm1[5-9]|tm20|stufe/i.test(f)),'keine neuen Bilder in www/img für Stufe 15–20')}

{const S=vm.runInContext('GEAR.STEM',ctx);ok(S.length===20&&[15,16,17,18,19,20].every(t=>S[t-1]===X.STAGE_HI[t].n),'Äther-Ausrüstung 15–20 heißt wie die Stufen (STAGE_HI, eine Quelle, §120)')}
if(!PORT){console.log(`Stufen 15–20 (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ───── Browser ───── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await(await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1800);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(250);
  const setup=()=>pg.evaluate(()=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},{tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1});S.seen=S.seen||{};S.seen['r0.in']=1;closeModal();
    const id=Object.keys(S.owned)[0];window.__id=+id;return +id});
  const id=await setup();
  /* a) Heldenmenü: jede Stufe 1–20 durchklicken, Vorschau-Zeile ab 15, nichts ragt über den Rand */
  const R=await pg.evaluate(async id=>{const S=__ae.save,h=HEROES[id],o=S.owned[id],out={};o.ev=0;openDetail(h);const sleep=ms=>new Promise(r=>setTimeout(r,ms));await sleep(300);
    const mx=maxEv(h);out.mx=mx;out.h0=Math.round(document.getElementById('dForms').getBoundingClientRect().height);out.r=h.r;const rows=[];
    for(let k=0;k<=mx;k++){const nb=document.querySelector('#dForms [data-f="1"]');const sp=document.querySelector('#dForms span');const fp=sp&&sp.querySelector('.fprev');const q=document.getElementById('dForms').getBoundingClientRect();
      rows.push({h:Math.round(q.height),er:h.r+k,txt:sp?sp.textContent:'',fprev:fp?fp.textContent:'',ttl:fp?fp.title:'',right:q.right,left:q.left,vw:innerWidth});if(nb&&!nb.disabled){nb.click();await sleep(120)}}
    return{out,rows,h0:out.h0}},id);
  ok(R.out.mx===19&&R.rows.length===20,'Heldenmenü: 20 Formen durchklickbar (Held mit Grundstufe 1)');
  ok(R.rows.every(r=>r.er<15?r.fprev==='':(r.fprev.includes('×')&&(r.er===20?/Äther-Tor/.test(r.fprev)&&/Turm ab Äther-Tor/.test(r.ttl):/Etage/.test(r.fprev)&&/Turm ab Etage/.test(r.ttl)))),'Vorschau-Zeile erst ab Stufe 15: Menge und Etage sichtbar (Stufe 20: „Äther-Tor“ statt Etage 6.000), Material und Etage im Tooltip');
  ok(R.rows.filter(r=>r.er===20).every(r=>/⚡/.test(r.fprev)&&/Turbo/.test(r.ttl))&&R.rows.filter(r=>r.er<20).every(r=>!/⚡/.test(r.fprev)),'Turbo-Hinweis (⚡) nur auf Stufe 20');
  ok(R.rows.every(r=>r.left>=0&&r.right<=r.vw+.5),'Formleiste bleibt bei 360×640 im Bild');
  ok(R.rows.filter(r=>r.er>=15).every(r=>/erreicht|nächste|später/.test(r.ttl)),'Status erreicht / nächste / später im Tooltip');
  ok(R.rows.filter(r=>r.er>=15).every(r=>r.h<=R.h0+1),'Formleiste wird durch die Vorschau nicht höher ('+R.h0+' → '+Math.max(...R.rows.map(r=>r.h))+' px)');
  /* b) Entwicklungsfenster Stufe 14→20: Kosten, Material, Etage */
  const E=await pg.evaluate(async id=>{const S=__ae.save,h=HEROES[id],o=S.owned[id],sleep=ms=>new Promise(r=>setTimeout(r,ms)),out=[];
    for(let st=14;st<=19;st++){o.ev=st-h.r;o.lv=maxLv(h);S.gold=1e9;S.gems=9999;S.bag=S.bag||{};S.bag.kris=999;for(const e in S.ess)S.ess[e]=9999;const c=evoCost(st);S.bag[c.tk]=0;closeModal();openEvo(h);await sleep(80);
      const m=document.getElementById('modal');const t=m.textContent,btn=m.querySelector('[data-a="go"]');out.push({st,text:t,dis:btn?btn.disabled:null,tk:c.tk,tn:c.tn});
      S.bag[c.tk]=c.tn;closeModal();openEvo(h);await sleep(80);out[out.length-1].enabled=!document.getElementById('modal').querySelector('[data-a="go"]').disabled;closeModal()}
    return out},id);
  ok(E.length===6&&E.every(e=>e.dis===true&&e.enabled===true),'Entwicklung 14→20: ohne das Turm-Material gesperrt, mit der verlangten Menge frei');
  ok(E.every(e=>new RegExp(e.st===19?'ab Äther-Tor':'ab Etage '+(e.st===14?'800':e.st===15||e.st===16?'1\\.500':e.st===17?'3\\.000':'4\\.000')).test(e.text)),'Fenster nennt die Kern-Etage des Materials (Balance 4.55: 800 / 1.500 / 1.500 / 3.000 / 4.000 / Äther-Tor)');
  ok(E.filter(e=>e.st===15||e.st>=18).every(e=>/selten schon ab Etage (800|3\.000|4\.000)/.test(e.text))&&E.filter(e=>e.st===14||e.st===16||e.st===17).every(e=>!/selten schon/.test(e.text)),'Fenster nennt seltene Vorab-Funde nur, wo es sie gibt (16★ ab 800, 19★ ab 3.000, 20★ ab 4.000)');
  const bk=await pg.evaluate(async id=>{const S=__ae.save,h=HEROES[id],o=S.owned[id],sleep=ms=>new Promise(r=>setTimeout(r,ms));o.ev=14-h.r;o.lv=maxLv(h);S.gold=1e9;S.gems=9999;S.bag.kris=999;for(const e in S.ess)S.ess[e]=9999;S.bag.tm15=13;closeModal();openEvo(h);await sleep(80);
      document.querySelector('#modal [data-a="go"]').click();await sleep(300);return{ev:o.ev,lv:o.lv,tm:S.bag.tm15,r:effR(h)}},id);
  ok(bk.r===15&&bk.lv===1&&bk.tm===3,'Entwicklung 14→15 bucht 10 Urgewalt-Kerne ab, Held auf Stufe 15 / Level 1 ('+JSON.stringify(bk)+')');
  /* c) Alle Stufen 1–20: Heldenseite, Legende, Aufstieg ohne Skriptfehler */
  const U=await pg.evaluate(async id0=>{const S=__ae.save,id=+Object.keys(S.owned).find(i=>['glut','flut','hain','sturm','licht','schatten'].includes(HEROES[i].el)),h=HEROES[id],o=S.owned[id],sleep=ms=>new Promise(r=>setTimeout(r,ms)),bad=[];
    for(let st=1;st<=20;st++){try{o.ev=st-h.r;o.lv=Math.min(o.lv||1,maxLv(h));closeModal();openDetail(h);await sleep(120);
      if(typeof openLore==='function'){openLore(h);await sleep(40);closeModal()}if(typeof openAscend==='function'&&st>=14){openAscend(h);await sleep(40);closeModal()}
      const s=stats(h);if(!(s.hp>0&&s.atk>0&&s.def>=0&&s.crit>0&&isFinite(s.gm)))bad.push('Werte '+st)}catch(e){bad.push(st+': '+e.message)}}
    return bad},id);   /* Legende: nur Helden der Elemente mit Regionen (Frost, Erde, Zeit, Aether, Seuche: bestehender Fehler, nicht Teil dieses Patches) */
  ok(U.length===0,'Heldenseite, Legende, Aufstieg und Werte für Stufe 1–20 ohne Fehler '+JSON.stringify(U));
  /* d) Werte steigen mit der Stufe; Krit- und Kunstleisten-Zuschlag 15–20 */
  const V=await pg.evaluate(id=>{const h=HEROES[id],o=__ae.save.owned[id],r=[];for(let st=13;st<=20;st++){o.ev=st-h.r;o.lv=1;const s=stats(h);r.push([st,s.hp,s.atk,s.def,s.crit,s.gm])}return r},id);
  ok(V.every((v,i)=>i===0||(v[1]>V[i-1][1]&&v[2]>V[i-1][2]&&v[3]>V[i-1][3])),'HP, Angriff und Verteidigung wachsen von 13 bis 20 durchgehend');
  ok(V.filter(v=>v[0]>=15).every((v,i,a)=>i===0||(v[4]>a[i-1][4]&&v[5]>a[i-1][5]))&&V[2][4]<V[3][4],'Krit-Chance und Kunstleiste steigen ab Stufe 15');
  /* e) Kampf mit Stufe 18–20 und Regenbogen-Cache */
  const Bt=await pg.evaluate(async id=>{const S=__ae.save,sleep=ms=>new Promise(r=>setTimeout(r,ms)),ids=Object.keys(S.owned).slice(0,3).map(Number);
    ids.forEach((i,k)=>{const o=S.owned[i];o.ev=18+k-HEROES[i].r;o.lv=1});S.team=ids;closeModal();$('detail').hidden=true;
    runFestBoss(0);await sleep(2600);const res={phase:typeof phase!=='undefined'?phase:'?',heroes:heroes.length,er:heroes.map(h=>h.er),arm:ARMFX.stats(),tsp:TSPR.size,rb:[...ARMFX.ARMC.values()].map(m=>({r:m.r,rb:!!(m.v&&m.v.rb)})) };return res},id);
  ok(Bt.heroes>=1&&Bt.er.every(e=>e>=18),'Kampf mit Helden der Stufe 18–20 läuft ('+JSON.stringify(Bt.er)+')');
  ok(Bt.arm.cache<=Bt.arm.lim&&Bt.tsp<=160,'Rüstungs- und Prestige-Cache bleiben in ihren Grenzen ('+Bt.arm.cache+'/'+Bt.arm.lim+', '+Bt.tsp+'/160)');
  ok(Bt.rb.length>0&&Bt.rb.every(m=>m.rb===(m.r>=18)),'Regenbogen-Bild existiert genau für Stufe ≥ 18 ('+JSON.stringify(Bt.rb)+')');
  /* f) Turbo im echten Schaden: gleicher Angreifer, Stufe 19 gegen Stufe 20, gleicher Zufall */
  const Tb=await pg.evaluate(()=>{const rnd=Math.random;Math.random=()=>.99;const out={};
    try{for(const er of[19,20]){const att={isHero:true,er,atk:1000,el:'glut',crit:0,hp:1,mhp:1,st:{},ovT:0,x:0,y:0,dead:false},def={hp:1e9,mhp:1e9,def:4000,el:'frost',boss:true,st:{},isHero:false,dead:false,x:0,y:0};
        out['b'+er]=strike(att,def,1).d;
        out['n'+er]=strike(att,{...def,boss:false},1).d;
        const t={isHero:true,er,hp:1e9,mhp:1e9,def:200,el:'glut',st:{},dead:false,x:0,y:0},a2={isHero:false,hero:false,atk:5000,el:'frost',st:{},x:0,y:0};out['t'+er]=strike(a2,t,1).d}}catch(e){out.err=e.message}finally{Math.random=rnd}return out},{});
  /* Schwarze Blitze der Stufe 20 auf mittlerem Grund: Körper dunkler, Leuchtkante heller als der Grund (bleibt erkennbar) */
  const Dk=await pg.evaluate(()=>{const cv=document.createElement('canvas');cv.width=160;cv.height=120;const c=cv.getContext('2d');c.fillStyle='#303040';c.fillRect(0,0,160,120);const P=TIER_ARMOR[20],pal=BOLT.PAL[P.bp];
    BOLT.arc(c,80,6,80,114,4242,pal[0],pal[1],P.core,P.ba||1,1.2,0);const d=c.getImageData(0,0,160,120).data;let mn=999,mx=0,hi=0,lo=0;for(let i=0;i<d.length;i+=4){const l=(d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722);if(l<mn)mn=l;if(l>mx)mx=l;if(Math.abs(d[i]-48)+Math.abs(d[i+1]-48)+Math.abs(d[i+2]-64)>6){if(l<30)lo++;else if(l>70)hi++}}return{mn,mx,hi,lo}});
  ok(Dk.mn<20&&Dk.hi>40&&Dk.lo>40,'Stufe 20 gerendert: schwarzer Blitzkörper ('+Dk.lo+' Pixel) mit heller Leuchtkante ('+Dk.hi+' Pixel) auf mittlerem Grund, Mindesthelligkeit '+Math.round(Dk.mn));
  ok(!Tb.err&&Tb.b20>Tb.b19*1.3&&Tb.n20>Tb.n19*1.15,'Turbo: Stufe 20 macht gegen einen Boss deutlich mehr Schaden als Stufe 19 (Durchschlag + Bossschaden), auch gegen Nicht-Bosse mehr ('+JSON.stringify(Tb)+')');
  ok(Tb.t20<Tb.t19&&Tb.t20/Tb.t19>.8,'Turbo: Stufe 20 erleidet weniger Schaden, aber höchstens 20 % ('+Tb.t20+' / '+Tb.t19+')');
  ok(errs.length===0,'keine Skriptfehler '+errs.join('|'));
  await b.close();console.log(`Stufen 15–20: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
