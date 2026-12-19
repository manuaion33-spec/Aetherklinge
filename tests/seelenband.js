/* Tests für Element-Resonanz und Seelenband (ab Patch 4.62, CLAUDE.md §113).
   Ohne Port: Tabellen in bonds.js (Familien, Schwellen 2/3/5, Hybride 3+2, Band-Stufen 5★/10★/14★/17★/20★, Rollen-Kombos, Lore-Anker),
   Deckel über 20.000 Zufallsteams, alter Paar-Bund unverändert, kein Angriffstempo, Quelltext (Anbindung, Schutz-Deckel, Ladereihenfolge, Leitplanken).
   Mit Port (Playwright): echte Werte im Kampf, Synergie-Auslöser einmal je Kampf (14★/17★/20★), Schutz-Deckel in strike(), Nachschläge ≤ 2,
   alter Spielstand, Team-Zeile und Tipp-Fenster auf 360×640, 320×568, 280×520 in Hoch und Sparsam, Kampfvorschau, Legenden-Netz.
   Aufruf: node tests/seelenband.js <www-Ordner> [Port] */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame,seeded,seededInt}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
const G=loadGame(dir,['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','bonds.js'],['BONDS','HEROES','ELEM','bondOf']);
const {BONDS,HEROES,ELEM,bondOf}=G;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const U=(id,r)=>{const h=HEROES[id],b=bondOf(h);return{id,el:h.el,role:h.role,heal:!!(h.art&&h.art.t==='heal'),r,p:b?b.p:-1}};
const P=list=>BONDS.plan(list.map(([id,r])=>U(id,r)));
const fam=(Pl,k)=>Pl.res.find(r=>r.k===k);
const band=(Pl,k)=>Pl.bands.find(b=>b.k===k);

console.log('1) Tabellen');
ok(BONDS.check().length===0,'Selbstprüfung leer '+JSON.stringify(BONDS.check()));
ok(Object.isFrozen(BONDS)&&Object.isFrozen(BONDS.FAM)&&Object.isFrozen(BONDS.BANDS)&&Object.isFrozen(BONDS.TIERS)&&Object.isFrozen(BONDS.CAP),'Tabellen eingefroren');
{const all=Object.keys(ELEM),got=[].concat(...BONDS.FAM.map(f=>f.els));ok(all.length===11&&all.every(e=>got.filter(x=>x===e).length===1)&&got.length===11,'jedes der 11 Elemente in genau einer Familie')}
ok(['Licht','Schatten','Feuer','Wasser/Eis','Erde/Natur','Wind/Blitz'].every(x=>BONDS.FAM.some(f=>f.n===x)),'Familien Licht, Schatten, Feuer, Wasser/Eis, Erde/Natur, Wind/Blitz (+ Äther/Zeit)');
ok(BONDS.RES_AT.join()==='2,3,5','Resonanz-Schwellen 2/3/5');
ok(BONDS.TIERS.map(t=>t.r).join()==='0,5,10,14,17,20'&&BONDS.TIERS.map(t=>t.n).join()==='Grundbund,Funke,Einklang,Meisterbund,Hochbund,Ätherbund','Band-Stufen 5★ Funke, 10★ Einklang, 14★ Meisterbund, 17★ Hochbund, 20★ Ätherbund');
ok([[0,0],[4,0],[5,1],[9,1],[10,2],[13,2],[14,3],[16,3],[17,4],[19,4],[20,5]].every(([r,t])=>BONDS.tierOf(r)===t),'Stufe aus der Entwicklungsstufe (Grenzen 5, 10, 14, 17, 20)');
ok(BONDS.TRIP===3&&BONDS.TIERS.slice(3).every((t,i,a)=>t.heal>0&&t.gauge>0&&(!i||t.heal>a[i-1].heal&&t.gauge>a[i-1].gauge))&&BONDS.TIERS.slice(0,3).every(t=>!t.heal&&!t.gauge),'Synergie erst ab Meisterbund, 17★ und 20★ stärker (Heilung 12/15/18 %, Leiste 20/25/30)');
ok(BONDS.BANDS.every(b=>b.kind==='pair'||Object.values(b.v).every(a=>a[0]===0&&a[1]>0||a[1]===0)),'Rollen-Kombos und Lore-Anker unter 5★ ohne Wirkung');
ok(BONDS.STATS.indexOf('aspd')<0&&BONDS.FAM.concat(BONDS.BANDS).every(x=>Object.keys(x.v).every(k=>BONDS.STATS.indexOf(k)>=0)),'Bänder und Resonanz geben kein Angriffstempo (§110-Deckel unberührt)');
ok(BONDS.CFG.drFloor===.25,'Schutz zusammen höchstens 75 %');

console.log('2) Element-Resonanz');
{let p=P([[1,5],[6,5]]);ok(fam(p,'feuer').cnt===2&&fam(p,'feuer').t===0&&p.unit[1].atk>=5,'2 Feuer: Schwelle 2');
 p=P([[1,5],[6,5],[13,5]]);ok(fam(p,'feuer').t===1,'3 Feuer: Schwelle 3');
 p=P([[1,5],[6,5],[13,5],[24,5]]);ok(fam(p,'feuer').t===1,'4 Feuer: weiter Schwelle 3');
 p=P([[1,5],[6,5],[13,5],[24,5],[32,5]]);ok(fam(p,'feuer').t===2&&p.unit[32].atk===18,'5 Feuer: volle Resonanz (Angriff +18 %)');
 p=P([[1,1],[6,1],[24,1],[12,1],[20,1]]);const b=BONDS.badges(p);ok(fam(p,'feuer').t===1&&fam(p,'wasser').t===0&&b.res.length===2&&b.res[0].txt==='3/5 Feuer'&&b.res[1].txt==='2/5 Wasser/Eis','Hybrid 3+2: beide Resonanzen aktiv, „3/5 Feuer“ zuerst');
 ok(p.unit[12].hp===6&&p.unit[1].atk===10&&p.unit[1].hp===0,'Hybrid: jede Familie wirkt nur auf ihre Helden');
 p=P([[1,1],[6,1],[12,1],[20,1],[3,1]]);ok(p.res.filter(r=>r.t>=0).length===2,'2+2+1: zwei Resonanzen');
 p=P([[0,1],[10,1],[12,1],[20,1],[30,1]]);ok(fam(p,'wasser').cnt===5&&fam(p,'wasser').t===2,'Frost und Flut zählen zusammen (Wasser/Eis, Mono-Team)');
 p=P([[2,1],[7,1],[17,1],[33,1],[41,1]]);ok(fam(p,'natur').t===2&&p.unit[2].dr===8&&p.unit[2].def===25,'Erde/Natur mit 5: Verteidigung +25 %, Schaden −8 %');
 p=P([[3,1],[14,1],[22,1],[42,1],[4,1]]);ok(fam(p,'licht').t===1&&p.unit[4].hp===0,'4 Licht: Schwelle 3, Sturm-Held nicht betroffen');
 p=P([[3,1]]);ok(p.res.every(r=>r.t<0)&&!BONDS.badges(p).res.length,'ein Held: keine Resonanz')}

console.log('3) Seelenband-Stufen');
{let p=P([[0,3],[1,3]]);const s=p.unit[0];ok(band(p,'pair')&&band(p,'pair').tier===0&&s.atk===15&&s.hp===15&&!s.g&&!p.trips.length,'Paar-Bund unter 5★: wie bisher +15 % Angriff und Leben, sonst nichts');
 ok(['def','crit','gm','dr'].every(k=>s[k]===0),'alter Paar-Bund ohne weitere Werte (gleiche Rechnung wie vor 4.62)');
 p=P([[0,20],[1,9]]);ok(band(p,'pair').tier===1,'niedrigste Stufe zählt (20★ + 9★ = Funke)');
 p=P([[0,10],[1,12]]);ok(band(p,'pair').tier===2&&p.unit[0].g===10&&!p.trips.length,'Einklang: Startleiste, kein Auslöser');
 p=P([[0,14],[1,14]]);ok(band(p,'pair').tier===3&&p.trips.length===1&&p.trips[0].heal===12,'Meisterbund 14★: Auslöser (Heilung 12 %)');
 p=P([[0,17],[1,18]]);ok(band(p,'pair').tier===4&&p.trips[0].heal===15&&p.trips[0].gauge===25&&p.unit[0].atk===25,'Hochbund 17★: Heilung 15 %, Leiste 25, Angriff +25 %');
 p=P([[0,20],[1,20]]);ok(band(p,'pair').tier===5&&p.trips[0].heal===18&&p.trips[0].gauge===30&&p.unit[0].atk===28,'Ätherbund 20★: Heilung 18 %, Leiste 30, Angriff +28 %');
 const v=BONDS.BANDS;ok(v.every(b=>Object.values(b.v).every(a=>a.length===6&&a.every((x,i)=>!i||x>=a[i-1]))),'alle Band-Werte steigen über die 6 Stufen');
 ok(v.every(b=>Object.keys(b.v).every(k=>b.v[k][5]<=BONDS.CAP[k])),'auch 20★ bleibt je Band unter dem Deckel')}

console.log('4) Rollen-Kombos und Lore-Anker');
{let p=P([[16,5],[4,5]]);ok(band(p,'klinge')&&band(p,'klinge').tier===1,'Klingenpakt: Assassine + Krieger');
 p=P([[16,4],[4,20]]);ok(!band(p,'klinge'),'Rollen-Kombo unter 5★ inaktiv');
 p=P([[0,10],[25,12]]);ok(band(p,'bollwerk')&&band(p,'bollwerk').to==='team'&&p.unit[25].dr===6,'Bollwerk: Tank + Heiler (Maris), Schaden −6 % fürs Team auf Einklang');
 p=P([[12,5],[8,5]]);ok(band(p,'sternbogen'),'Sternenbogen: Magier + Schütze');
 p=P([[28,5],[32,5]]);ok(band(p,'fessel'),'Fessel & Klinge: Fluchweber + Berserker');
 p=P([[0,14],[24,14],[31,14]]);ok(band(p,'trias')&&band(p,'trias').tier===3,'Wächter-Trias: Tank + Alchemist + Fluchweber (Meisterbund)');
 p=P([[0,14],[24,14]]);ok(!band(p,'trias'),'Trias braucht alle drei');
 p=P([[46,20],[16,17]]);ok(band(p,'nacht')&&band(p,'nacht').tier===4&&p.unit[46].crit>0,'Schattenzwillinge: Jin + Nyx (17★ = Hochbund)');
 p=P([[16,20],[5,20]]);ok(!band(p,'nacht'),'Nyx ohne Jin: kein Lore-Anker');
 p=P([[46,20],[0,20]]);ok(band(p,'eispakt')&&band(p,'eispakt').mem.join()==='46,0','Eisritter-Pakt: Jin + Frost (Isgrim)');
 p=P([[46,20],[31,20]]);ok(band(p,'eispakt'),'Eisritter-Pakt: Jin + Kontrolle (Fluchweber Vireth)');
 p=P([[46,20],[1,20]]);ok(!band(p,'eispakt'),'Jin + Glut-Tank: kein Eisritter-Pakt');
 ok(bondOf(HEROES[46])===null,'Jin bleibt ohne Paar-Bund (Turm-Held, §110)')}

console.log('5) Deckel und Säuberung');
{const rnd=seeded(4620);let over=0,neg=0,bad2=0,maxs={};for(const k of BONDS.STATS)maxs[k]=0;
 for(let i=0;i<20000;i++){const ids=[];while(ids.length<5){const id=seededInt(rnd,HEROES.length);if(ids.indexOf(id)<0)ids.push(id)}
   const p=P(ids.map(id=>[id,1+seededInt(rnd,20)]));for(const id in p.unit)for(const k of BONDS.STATS){const x=p.unit[id][k];if(x>BONDS.CAP[k])over++;if(x<0)neg++;if(x>maxs[k])maxs[k]=x}
   if(p.trips.some(t=>t.heal>BONDS.TIERS[5].heal))bad2++}
 ok(!over&&!neg&&!bad2,'20.000 Zufallsteams: alle Werte zwischen 0 und Deckel '+JSON.stringify(maxs));
 const top=P([[46,20],[16,20],[30,20],[43,20],[5,20]]);ok(Object.values(top.unit).every(s=>BONDS.STATS.every(k=>s[k]<=BONDS.CAP[k]))&&top.unit[46].gm===BONDS.CAP.gm,'Jin auf 20★ mit allen Bändern: am Deckel, nicht darüber');
 ok(BONDS.plan([U(0,5),U(0,5),U(1,5),null,{id:'x'},U(2,5),U(3,5),U(4,5),U(5,5)]).team.join()==='0,1,2,3,4','Säuberung: doppelte und ungültige Einträge raus, höchstens 5');
 ok(BONDS.plan(null).team.length===0&&BONDS.plan([]).bands.length===0,'leeres Team ohne Fehler')}

console.log('6) Quelltext und Leitplanken');
{const B=strip(rd('bonds.js'));ok(!/document|window|localStorage|Math\.random|Date\.now\(|new Date\(|new (Map|Set|WeakMap)|\bsave\b/.test(B),'bonds.js: kein DOM, kein Spielstand, kein Zufall, keine Uhr, kein Zwischenspeicher');
 const V=strip(rd('bondview.js'));ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)|new (Map|Set|WeakMap)|requestAnimationFrame|setInterval/.test(V),'bondview.js: schreibt nichts, kein Zwischenspeicher, nichts im Bild');
 const Gm=rd('game.js');ok((Gm.match(/bondApply\(u,BP\)/g)||[]).length===1&&/const BP=bondPlan\(save\.team\);BTP=BP;BTU=BP\.trips\.map/.test(Gm),'makeHeroes: Plan einmal je Kampf, einmal je Held angewendet');
 ok(!/u\.atk\*=1\.15/.test(Gm),'alter Paar-Bund (+15 %) nur noch über bonds.js');
 ok(/d\*=def\.isHero\?Math\.max\(BONDS\.CFG\.drFloor,rf\):rf;/.test(Gm)&&/if\(def\.isHero&&def\.bdr\)rf\*=1-def\.bdr;/.test(Gm),'strike: Schutz zusammen über rf mit Untergrenze drFloor');
 const st=Gm.slice(Gm.indexOf('function strike('),Gm.indexOf('function spawnOrb'));ok(!/\bd\*=\.5|d\*=TURBO\.tough|d\*=\.7|d\*=1-ABIL\.shieldCut|d\*=1-def\.tal|d\*=1-ABIL\.sogCut/.test(st),'strike: keine Schutzwirkung mehr am Deckel vorbei');
 {const et=Gm.slice(Gm.indexOf('async function enemyTurn'),Gm.indexOf('function tickSt'));const dh=Gm.slice(Gm.indexOf('function dmgHero('),Gm.indexOf('async function startStage'));
  ok((et.match(/bandFlush\(\)/g)||[]).length===2&&!/bandTrip|bandFlush/.test(dh),'Auslöser in der Gegnerrunde (vor jedem Gegner und am Ende), nicht im Treffer selbst (Lebensraub der Gegner unverfälscht)');
  ok(/nh=!!\(sd&&sd\.rule&&sd\.rule\.k==='noheal'\)/.test(Gm)&&/if\(!nh\)u\.hp=/.test(Gm),'Auslöser heilt nicht unter der Regel „Dürre“')}
 const draw=[...Gm.matchAll(/function draw\w*\([^)]*\)\{/g)].map(m=>{const i=m.index;return Gm.slice(i,Gm.indexOf('\nfunction ',i+10))}).join('');ok(!/bondApply|bandTrip|bondPlan|BONDS\./.test(draw),'keine Band-Rechnung in Zeichenfunktionen');
 const H=rd('index.html'),ix=f=>H.indexOf(f);ok(ix('bonds.js')>ix('shopx.js')&&ix('bonds.js')<ix('game.js')&&ix('bondview.js')>ix('meta.js')&&ix('bondview.js')<ix('guard.js'),'Ladereihenfolge: bonds.js vor game.js, bondview.js nach meta.js');
 ok(ix('bonds.css')>ix('shop.css')&&ix('bonds.css')<ix('uie.css')&&H.lastIndexOf('stylesheet')<ix('uie.css')+10,'bonds.css vor uie.css (uie.css bleibt letztes Stylesheet)');
 const C=rd('bonds.css');ok(!/animation|transition|@keyframes|url\(|filter:/.test(C)&&C.split('}').filter(r=>r.trim()).every(r=>/^\s*(\/\*[\s\S]*?\*\/\s*)?(@media[^{]*\{\s*)?(#vTeam|#sheet)/.test(r.trim())||/^\s*\}?\s*$/.test(r)||/^(#vTeam|#sheet)/.test(r.trim())),'bonds.css: nur #vTeam/#sheet, keine Animation, keine Bilder');
 ok(/data-bnd="1"/.test(rd('meta.js'))&&/\$\{netMax\(\)\} Bünde/.test(rd('meta.js'))&&!/\/180 Bünde|\/ 180 ·/.test(rd('meta.js')),'Legenden-Netz: Knopf zu Resonanz & Seelenband, Zähler aus dem Roster statt 180');
 let s='';try{const R=path.join(dir,'..'),o={cwd:R,encoding:'utf8'},F=' -- www/img www/guard.js android tests/sim-unabhaengig.js';s=cp.execSync('git status --porcelain'+F,o);let mb='';try{mb=cp.execSync('git merge-base HEAD origin/main',o).trim()}catch(e){}if(mb)s+=cp.execSync('git diff --name-only '+mb+' HEAD'+F,o)}catch(e){s='?'}s=require('./lib/helfer').ohneFreigabe(s);
 ok(s.trim()==='','www/img, guard.js, android/ und sim-unabhaengig unverändert (Arbeitsstand und gegen origin/main) '+s.trim().slice(0,100));
 const A=fs.readFileSync(path.join(dir,'..','android','app','build.gradle'),'utf8');ok(/versionCode 95/.test(A)&&/versionName "3\.8\.1"/.test(A),'Android 95 / 3.8.1');
 ok(!/lnet|bond[A-Z]\w*:/.test(rd('bondview.js'))&&!/save\.bnd|save\.bond|save\.res/.test(Gm+rd('meta.js')),'kein neues Spielstand-Feld')}

(async()=>{
if(PORT)try{console.log('7) Im Browser');
  const {chromium}=require('playwright');const b=await chromium.launch();
  const open=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});const pg=await c.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(String(e)));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1300);await pg.evaluate(()=>closeModal());return pg};
  /* Team mit gegebenen Stufen anlegen (nur Testaufbau) */
  const setTeam=(pg,list)=>pg.evaluate(L=>{for(const [id,r] of L){if(!save.owned[id])gainHero(HEROES[id],1);save.owned[id].ev=r-HEROES[id].r}save.team=L.map(x=>x[0])},list);
  const pg=await open(360,640);
  {const R=await pg.evaluate(()=>({team:save.team.slice(),k:Object.keys(save).filter(k=>/bnd|bond|reso/i.test(k))}));ok(R.k.length===0,'alter Spielstand lädt, kein neues Feld ('+R.k+')')}
  /* Werte über bondApply und im echten makeHeroes */
  {await setTeam(pg,[[0,3],[1,3]]);const R=await pg.evaluate(()=>{const u={id:0,atk:1000,mhp:1234,def:50,crit:.1,gm:1,gauge:0};bondApply(u,bondPlan(save.team));return{atk:u.atk,mhp:u.mhp,def:u.def,crit:u.crit,gm:u.gm,bdr:u.bdr,bond:u.bond}});
   ok(R.atk===1000*1.15&&R.mhp===Math.round(1234*1.15)&&R.def===50&&R.crit===.1&&R.gm===1&&R.bdr===0&&R.bond===1,'alter Paar-Bund unter 5★: genau ×1,15 wie vor 4.62 '+JSON.stringify(R))}
  await setTeam(pg,[[46,20],[16,17],[30,20],[0,14],[1,20]]);
  {const R=await pg.evaluate(()=>{const P=bondPlan(save.team);const u={id:46,atk:1000,mhp:1000,def:100,crit:.1,gm:1,gauge:0};bondApply(u,P);const s=P.unit[46];return{s,atk:u.atk,mhp:u.mhp,def:u.def,crit:u.crit,gm:u.gm,g:u.gauge,bt:u.bt,trips:P.trips.map(t=>t.k+':'+t.tier)}});
   ok(Math.abs(R.atk-1000*(1+R.s.atk/100))<1e-9&&R.mhp===Math.round(1000*(1+R.s.hp/100))&&Math.abs(R.def-100*(1+R.s.def/100))<1e-9&&Math.abs(R.crit-(.1+R.s.crit/100))<1e-9&&Math.abs(R.gm-(1+R.s.gm/100))<1e-9&&R.g===R.s.g,'bondApply: Werte genau aus dem Plan '+JSON.stringify(R.s));
   ok(R.trips.join()==='fessel:5,eispakt:5,nacht:4,pair:3'&&R.bt.length===3,'Auslöser nach Stufe sortiert (20★, 20★, 17★, 14★): '+R.trips)}
  {const R=await pg.evaluate(async()=>{save.opt.q=0;const d=stageData(1);d.kind='main';startBattle(d);await new Promise(r=>setTimeout(r,400));
     const by=id=>heroes.find(u=>u.id===id),J=by(46),I=by(0),B=by(1);const out={btu:BTU.length,jbt:J.bt&&J.bt.length,ibdr:I.bdr,bond:heroes.filter(u=>u.bond).length};
     /* Synergie-Auslöser: Isgrim (Meisterbund mit Brann) fällt unter 50 % */
     for(const u of heroes){u.st={};u.eva=0}const f=foes[0];I.hp=Math.round(I.mhp*.6);B.hp=Math.round(B.mhp*.3);const b0=B.hp,i0=I.hp,dI=Math.round(I.mhp*.2);dmgHero(I,{d:dI,crit:false},f);out.raw=I.hp===i0-dI&&B.hp===b0;bandFlush();
     out.ihp=I.hp/I.mhp;out.bheal=(B.hp-b0)/B.mhp;out.used=BTU.slice();const i1=I.hp;dmgHero(I,{d:Math.round(I.mhp*.05),crit:false},f);bandFlush();out.second=I.hp<i1;out.used2=BTU.slice();
     /* Jin: höchste Stufe zuerst (Ätherbund 18 %), danach keine zweite Heilung für Jin */
     const K=by(30);J.hp=Math.round(J.mhp*.55);K.hp=Math.round(K.mhp*.4);const k0=K.hp;dmgHero(J,{d:Math.round(J.mhp*.1),crit:false},f);bandFlush();out.jhp=J.hp/J.mhp;out.kheal=(K.hp-k0)/K.mhp;out.used3=BTU.slice();
     const j1=J.hp;dmgHero(J,{d:Math.round(J.mhp*.2),crit:false},f);bandFlush();out.jsecond=J.hp-j1;out.used4=BTU.slice();
     /* Nachschläge (§110): Angriffstempo über Bänder 0, mit +300 % Effekt höchstens 2 */
     /* Regel „Dürre“: Leiste ja, Heilung nein */
     {const d=stageData(1);d.kind='main';d.rule={k:'noheal',n:'Dürre: keine Heilung'};startBattle(d);await new Promise(r=>setTimeout(r,300));const I2=heroes.find(u=>u.id===0),B2=heroes.find(u=>u.id===1);for(const u of heroes){u.st={};u.eva=0;u.gauge=0}I2.hp=Math.round(I2.mhp*.4);const ih=I2.hp,bh=B2.hp;bandFlush();out.nh={i:I2.hp===ih,b:B2.hp===bh,g:I2.gauge===20&&B2.gauge===20,u:BTU.slice()}}
     const J2=heroes.find(u=>u.id===46);out.asp0=ABIL.aspdHits(J2);J2.m=J2.m||{};const m0=J2.m.aspd;J2.m.aspd=9;out.asp9=ABIL.aspdHits(J2);J2.m.aspd=m0;return out});
   ok(R.raw,'Treffer allein heilt nicht (Auslöser erst nach der Gegner-Aktion)');
   ok(R.nh.i&&R.nh.b&&R.nh.g&&R.nh.u.join()==='0,0,0,1','Regel „Dürre“: Meisterbund lädt die Leiste (+20), heilt aber nicht '+JSON.stringify(R.nh));
   ok(R.btu===4&&R.jbt===3&&R.bond===5,'Kampf: 4 Auslöser, Jin in 3 Bändern, alle 5 im Band '+JSON.stringify({btu:R.btu,jbt:R.jbt,bond:R.bond}));
   ok(R.ibdr===0,'Isgrim ohne Schadensreduktion aus Bändern (kein Bollwerk)');
   ok(Math.abs(R.ihp-(.4+.12))<.01&&Math.abs(R.bheal-.12)<.01&&R.used.join()==='0,0,0,1','Meisterbund 14★: unter 50 % heilen beide Partner 12 % '+JSON.stringify(R));
   ok(R.second&&R.used2.join()===R.used.join(),'zweiter Treffer: kein zweiter Auslöser im selben Kampf');
   ok(Math.abs(R.jhp-(.45+.18))<.01&&Math.abs(R.kheal-.18)<.01&&R.used3.join()==='1,0,0,1','Ätherbund 20★: höchste Stufe zuerst, Heilung 18 % für Jin und Kalder');
   ok(R.jsecond<0&&R.used4.join()==='1,1,0,1','danach: Jin wird nicht erneut geheilt (je Held eine Synergie), das nächste Band ist verbraucht '+JSON.stringify({j:R.jsecond,u:R.used4}));
   ok(R.asp0===0&&R.asp9===2,'Angriffstempo: Bänder geben keins, Nachschläge höchstens 2')}
  /* Schutz-Deckel in strike() */
  {const R=await pg.evaluate(()=>{const r0=Math.random;Math.random=()=>.5;const att={atk:1000,el:'glut',crit:0};
     const H=(o)=>Object.assign({isHero:true,def:0,el:'glut',er:1,st:{},m:{atk:1,def:1,gm:1,dmg:1,taken:1,crit:0,aspd:0}},o);
     const s0=shield,p0=shieldPw;shield=0;const base=strike(att,H({}),1).d,guard=strike(att,H({guard:true}),1).d,band=strike(att,H({bdr:.2}),1).d;
     shield=1;shieldPw=99;const all=strike(att,H({guard:true,er:20,st:{wall:2},bdr:.2,m:{atk:1,def:1,gm:1,dmg:1,taken:.5,crit:0,aspd:0}}),1).d;
     const foe=strike({atk:1000,el:'glut',crit:0,isHero:true,er:1},{el:'glut',def:0,st:{},m:{atk:1,def:1,gm:1,dmg:1,taken:1.3,crit:0,aspd:0}},1).d,foe0=strike({atk:1000,el:'glut',crit:0,isHero:true,er:1},{el:'glut',def:0,st:{}},1).d;
     shield=s0;shieldPw=p0;Math.random=r0;return{base,guard,band,all,foe,foe0}});
   ok(R.guard===Math.round(R.base*.5)&&R.band===Math.round(R.base*.8),'einzelne Schutzwirkungen wie bisher (Abwehr ×0,5, Band −20 %) '+JSON.stringify(R));
   ok(R.all===Math.round(R.base*.25),'alles zusammen (Abwehr, Zähigkeit, Mauer, Schild, Band, Effekt): genau 25 % statt weniger');
   ok(R.foe===Math.round(R.foe0*1.3),'Gegner: erlittener Schaden (Effekt ×1,3) unverändert ohne Deckel')}
  /* Team-Zeile und Fenster */
  for(const [w,h] of [[360,640],[320,568],[280,520]])for(const q of [0,2]){const p2=w===360&&!q?pg:await open(w,h);
    const R=await p2.evaluate(async q=>{save.opt.q=q;syncQ();const L=[[46,20],[16,17],[30,20],[0,14],[1,20]];for(const [id,r] of L){if(!save.owned[id])gainHero(HEROES[id],1);save.owned[id].ev=r-HEROES[id].r}save.team=L.map(x=>x[0]);
      show('vTeam');renderTeam();await new Promise(r=>setTimeout(r,800));const bb=$('bndB'),r1=bb.getBoundingClientRect(),txt=bb.textContent,tier=(bb.querySelector('.bnt')||{dataset:{}}).dataset.t,f1=$('formation').getBoundingClientRect().top;
      const inner=[...bb.children].map(c=>c.getBoundingClientRect());const clip=bb.scrollWidth>bb.clientWidth+1||inner.some(x=>x.right>r1.right+1||x.left<r1.left-1);
      const an=[bb,...bb.children].map(e=>getComputedStyle(e).animationName+getComputedStyle(e).transitionDuration).join();
      save.team=[3];renderTeam();await new Promise(r=>setTimeout(r,100));const r0=bb.getBoundingClientRect(),t0=bb.textContent,f0=$('formation').getBoundingClientRect().top;
      save.team=L.map(x=>x[0]);renderTeam();bb.click();await new Promise(r=>setTimeout(r,150));const sh=$('sheet'),sr=sh.getBoundingClientRect(),rows=[...sh.querySelectorAll('.bnrow')];
      const out=rows.filter(e=>{const x=e.getBoundingClientRect();return x.right>sr.right+1||x.left<sr.left-1}).length,wcut=rows.filter(e=>e.scrollWidth>e.clientWidth+1).length;
      const x=sh.querySelector('[data-a="x"]').getBoundingClientRect(),act=sh.querySelectorAll('.bnrow.on').length,title=sh.querySelector('h2').textContent,txtS=sh.textContent;
      const an2=[...sh.querySelectorAll('.bnd *')].some(e=>getComputedStyle(e).animationName!=='none');closeModal();
      return{h:r1.height,h0:r0.height,txt,tier,t0,clip,an,out,wcut,act,title,xVis:x.bottom<=innerHeight+1&&x.top>=0,inView:r1.right<=innerWidth&&r1.left>=0,fdiff:Math.abs(f1-f0),docX:document.documentElement.scrollWidth>innerWidth,an2,
        has17:/Hochbund/.test(txtS),zero:/Nicht im Team: Licht, Erde\/Natur, Wind\/Blitz, Äther\/Zeit/.test(txtS),has20:/Ätherbund/.test(txtS)}},q);
    const tag=w+'×'+h+(q?' Sparsam':' Hoch');
    ok(/2\/5 Schatten/.test(R.txt)&&/2\/5 Wasser\/Eis/.test(R.txt)&&/🔗 4/.test(R.txt)&&R.tier==='5',tag+': Team-Zeile „2/5 Schatten“, „2/5 Wasser/Eis“, Band-Zeichen 🔗 4 in der Farbe des Ätherbunds ('+R.txt+')');
    ok(/Keine Resonanz/.test(R.t0)&&R.h===R.h0&&R.h===26&&R.fdiff<1,tag+': gleiche Höhe mit und ohne Band (26 px), Aufstellung springt nicht '+JSON.stringify({h:R.h,h0:R.h0,f:R.fdiff,t0:R.t0}));
    ok(!R.clip&&R.inView&&!R.docX,tag+': Zeile nicht abgeschnitten, im Bild, kein waagrechtes Scrollen');
    ok(R.an.split(',').every(a=>/^none(0s)+$/.test(a))&&!R.an2,tag+': keine Animation, kein Übergang');
    ok(R.title==='Resonanz & Seelenband'&&R.act===6&&R.zero&&R.out===0&&R.wcut===0&&R.xVis,tag+': Tipp-Fenster mit Resonanzen und Bändern, nichts abgeschnitten, „Schließen“ sichtbar '+JSON.stringify({t:R.title,a:R.act,o:R.out,w:R.wcut,x:R.xVis}));
    ok(R.has17&&R.has20,tag+': Fenster nennt Hochbund (17★) und Ätherbund (20★)');
    ok(!p2.errs.length,tag+': keine Seitenfehler '+p2.errs.slice(0,2));if(p2!==pg)await p2.close()}
  /* Kampfvorschau und Legenden-Netz */
  {const R=await pg.evaluate(async()=>{save.opt.q=0;syncQ();const prep=prepHTML(stageData(1));openNet();await new Promise(r=>setTimeout(r,100));const t=$('sheet').textContent;const bb=$('sheet').querySelector('[data-bnd]');bb.click();await new Promise(r=>setTimeout(r,100));
     const t2=$('sheet').querySelector('h2').textContent,back=!!$('sheet').querySelector('[data-a="net"]');$('sheet').querySelector('[data-a="net"]').click();await new Promise(r=>setTimeout(r,100));const t3=$('sheet').querySelector('h2').textContent;closeModal();
     return{prep:/class="bndp"/.test(prep)&&/Resonanz:/.test(prep)&&/Ätherbund/.test(prep),net:/\/ 23 ·/.test(t),t2,back,t3}});
   ok(R.prep,'Kampfvorschau: eine Zeile mit Resonanz und Bändern');
   ok(R.net&&R.t2==='Resonanz & Seelenband'&&R.back&&R.t3==='Legenden-Netz','Legenden-Netz: 23 mögliche Bünde, Knopf öffnet Resonanz & Seelenband, Zurück ins Netz')}
  /* Heldenseite: Bund-Text mit dem Wert der aktuellen Stufe statt der festen +15 % */
  {const R=await pg.evaluate(async()=>{const t=[];for(const [r0,r1] of [[3,3],[14,20],[20,20]]){for(const [id,r] of [[0,r0],[1,r1]]){if(!save.owned[id])gainHero(HEROES[id],1);save.owned[id].ev=r-HEROES[id].r}save.team=[0,1];openDetail(HEROES[0]);detBand='soul';renderDetBands();await new Promise(r=>setTimeout(r,200));
     t.push((($('dBands').textContent.match(/Bund:[^)]*\)/)||[''])[0]));$('detail').hidden=true}return t});
   ok(/Grundbund: \+15 % ANG und HP/.test(R[0])&&/Meisterbund: \+22 %/.test(R[1])&&/Ätherbund: \+28 %/.test(R[2]),'Heldenseite: Seelenbund mit Stufe und Wert (3★ +15 %, 14★ +22 %, 20★ +28 %) '+JSON.stringify(R))}
  ok(!pg.errs.length,'keine Seitenfehler '+pg.errs.slice(0,2));
  await b.close()}catch(e){ok(false,'Browser-Teil abgebrochen: '+String(e&&e.message||e).split('\n')[0])}
console.log(`seelenband: ${n} Prüfungen, ${bad} Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})();
