/* Tests für den Abenteuer-Ausbau Wave C (Patch 4.67, CLAUDE.md §118): Weltbosse mit Taktik-Talismanen (Heilbann, Kettenfenster,
   Elementwandler; Weltboss-Woche, gedeckelte Siegfunde) und Event-Inseln (Regel der Woche, Inselschatz).
   Ohne Port: Regeln in weltinsel.js, Trennung von Schmiede und anderen Funden, Heimat-Etagen (§106), Jin, Quelltext und Leitplanken
   gegen b75e077.
   Mit Port (Playwright): Talisman-Wirkungen in der echten Kampf-Rechnung, Weltboss-Woche bei Rückzug und Sieg mit Deckel,
   Inselregel und Inselschatz im echten Start, alte Zähler, Ansichten auf 360×640 und 320×568 in Hoch und Sparsam.
   Aufruf: node tests/abenteuer-c.js <www-Ordner> [Port] */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame,seeded}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3],BASE='b75e077';
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
const X=loadGame(dir,['data.js','abilities.js','story.js','rates.js','loot.js','diff.js','sonder.js','modes.js','roster.js','tower.js','bonds.js','shopx.js','abenteuer.js','jagdwacht.js','weltinsel.js'],['WIS','HEROES','MODES','TRULES','TMAT_BANDS','SHOPX','RST','ELS']);
const {WIS,HEROES,MODES,TRULES,SHOPX,RST}=X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};

console.log('1) Taktik-Talismane');
ok(WIS.check().length===0,'Selbstprüfung leer '+JSON.stringify(WIS.check()));
ok(Object.isFrozen(WIS)&&Object.isFrozen(WIS.TT)&&Object.isFrozen(WIS.TT.hban.v)&&Object.isFrozen(WIS.WB)&&Object.isFrozen(WIS.IS),'Tabellen eingefroren');
ok(WIS.KEYS.join()==='hban,kfen,conv','drei Arten: Heilbann, Kettenfenster, Elementwandler');
ok(WIS.val('hban',2)===40&&WIS.val('hban',5)===85&&WIS.val('kfen',3)===30&&WIS.val('conv',5)===100&&WIS.val('conv',9)===100&&WIS.val('conv',0)===25&&WIS.val('x',3)===0,'Werte je Seltenheit 2…5, außerhalb begrenzt');
{const t=WIS.make('kfen',4);ok(t&&t.e==='kfen'&&t.r===4&&t.v===40&&Object.keys(t).join()==='e,r,v'&&WIS.make('boss',4)===null,'ein Taktik-Talisman hat dieselbe Form wie jeder Talisman {e,r,v} (kein neues Feld)')}
{const D=WIS.talDefs(),V=WIS.talVals();ok(WIS.KEYS.every(k=>D[k].n&&D[k].ic&&typeof D[k].s==='function'&&D[k].tx===1&&V[k].length===4),'Einträge für TAL und TALV in der Form der bisherigen');
  ok(D.hban.s(70)==='Getroffene Gegner heilen 70 % weniger (bis Kampfende)'&&D.kfen.s(50)==='50 % der Kette bleiben über das Rundenende'&&D.conv.s(25)==='25 % des Element-Malus fallen weg','Texte nennen die Werte')}
ok(WIS.healMul(.85)===.15000000000000002||Math.abs(WIS.healMul(.85)-.15)<1e-12,'Heilbann: Heilung ×(1 − Wert)');ok(WIS.healMul(undefined)===1&&WIS.healMul(7)===0&&WIS.healMul(-1)===1,'ohne Marke volle Heilung, Grenzen 0…1');
ok(WIS.keep(10,50)===5&&WIS.keep(7,20)===1&&WIS.keep(9,0)===0&&WIS.keep(-3,50)===0&&WIS.keep(40,500)===40,'Kettenfenster: Anteil der Kette, abgerundet, nie mehr als die Kette');
ok(Math.abs(WIS.convMul(.75,100)*.75-1)<1e-12&&Math.abs(WIS.convMul(.75,50)*.75-.875)<1e-12&&WIS.convMul(.75,0)===1,'Elementwandler: Malus ×0,75 wird bei 100 % neutral, bei 50 % ×0,875');
ok(WIS.convMul(1.5,100)===1&&WIS.convMul(1,100)===1&&WIS.convMul(NaN,100)===1,'Elementwandler wirkt nur auf Malus-Treffer');

console.log('2) Weltboss-Woche');
{const W=WIS.WB;ok(Object.values(W.keys).every(k=>/^#/.test(k)),'Schlüssel mit # im Wochenzähler (verfallen mit der Woche)');
  const kept=SHOPX.carry({[W.keys.p]:5,[W.keys.m]:1,[W.keys.t]:2,[WIS.IS.keys.p]:9,$w:3});ok(Object.keys(kept).join()==='$w','Wochenwechsel übernimmt keine Weltboss- und Insel-Schlüssel');
  ok(WIS.wbPts(500,1000,'mittel')===50&&WIS.wbPts(5000,1000,'mittel')===100&&WIS.wbPts(1000,1000,'aether')===200&&WIS.wbPts(1000,1000,'leicht')===50&&WIS.wbPts(1,0,'mittel')===0&&WIS.wbPts(500,1000,'x')===0,'Punkte: Anteil Boss-Leben (höchstens 100 %) × Gewicht des Grads');
  let up=1;const T=['leicht','mittel','schwer','extrem','ultra','aether'];for(let i=1;i<T.length;i++)if(W.wk[T[i]]<=W.wk[T[i-1]])up=0;ok(up,'höherer Grad zählt mehr');
  let w=WIS.wbWeek(0,0,120);ok(w.p===120&&w.m===1&&w.hit.length===1&&w.hit[0].give.tal===3,'erster Meilenstein (100 %) mit Taktik-Talisman ★3');
  w=WIS.wbWeek(w.p,w.m,1e9);ok(w.p===1000&&w.m===4&&w.hit.length===3&&WIS.wbWeek(w.p,w.m,500).hit.length===0,'alle Meilensteine einmal je Woche, Punkte gedeckelt');
  ok(W.ms.filter(m=>m.tal).length===3&&W.ms.every(m=>Object.keys(m).every(k=>/^(at|gems|star|tal)$/.test(k))),'drei Meilensteine mit Taktik-Talisman, sonst nur Juwelen und Sternenstaub');
  const TI=W.ms.map((m,i)=>m.tal?i:-1).filter(i=>i>=0);let each=1,rot=0;for(let wk=-40;wk<400;wk++){const ks=TI.map(i=>WIS.kindOf(wk,i));if(new Set(ks).size!==3||ks.some(k=>!WIS.KEYS.includes(k)))each=0;if(ks.join()!==TI.map(i=>WIS.kindOf(wk+1,i)).join())rot++}
  ok(TI.length===3&&each,'jede Woche jede Taktik-Art genau einmal über die drei Talisman-Meilensteine (auch negative Wochen)');ok(rot===440,'Reihenfolge wechselt jede Woche');
  const r=seeded(4711);let hit={schwer:0,extrem:0,ultra:0,aether:0,mittel:0,leicht:0};const N=40000;for(const t in hit)for(let i=0;i<N;i++){const x=WIS.drop(t,0,r);if(x){hit[t]++;if(!WIS.KEYS.includes(x.e)||x.r!==W.drop[t].r)hit.bad=1}}
  ok(!hit.mittel&&!hit.leicht,'Siegfund erst ab Schwer');ok(!hit.bad,'Siegfund: Art aus den drei, Stufe aus der Tabelle');
  ok(['schwer','extrem','ultra'].every(t=>Math.abs(hit[t]/N-W.drop[t].p/1e6)<.012)&&hit.aether===N,'Siegfund-Chancen 25 / 40 / 60 / 100 % ('+JSON.stringify(hit)+')');
  ok(WIS.drop('aether',W.dropWeek,()=>0)===null&&WIS.drop('aether',W.dropWeek-1,()=>0)!==null&&WIS.drop('aether',0,null)===null,'höchstens '+W.dropWeek+' Siegfunde je Woche');
  const S=WIS.wbState({[W.keys.p]:250,[W.keys.m]:1,[W.keys.t]:9});ok(S.p===250&&S.m===1&&S.next===300&&S.drops===W.dropWeek&&WIS.wbState(null).p===0&&WIS.wbState({[W.keys.p]:'x'}).p===0,'Anzeige-Stand, kaputte Zähler = 0')}

console.log('3) Event-Inseln');
{const I=WIS.IS;let diff=1,all=new Set();for(let w=-50;w<1000;w++){const a=WIS.ruleKey(w,0),b=WIS.ruleKey(w,1);if(a===b)diff=0;all.add(a);all.add(b)}
  ok(diff,'die zwei offenen Inseln haben nie dieselbe Regel');
  {const src=strip(rd('weltinsel.js'));ok(/if\(IS\.rules\.length<=2\)E\.push/.test(src),'Selbstprüfung verlangt mehr als zwei Regeln (zwei Plätze Abstand)')}ok(all.size===4&&I.rules.every(r=>TRULES.some(t=>t.k===r)),'vier vorhandene Kampfregeln (Segen, Rausch, Zorn, Dürre) reihum');
  ok(WIS.islPts(true,false)===3&&WIS.islPts(true,true)===5&&WIS.islPts(false,true)===1,'Inselschatz: neue Etappe 3, Boss-Etappe 5, Wiederholung 1 Punkt');
  let w=WIS.islWeek(0,0,5);ok(w.m===0&&w.p===5,'unter dem ersten Ziel nichts');w=WIS.islWeek(w.p,w.m,99);ok(w.p===25&&w.m===3&&w.hit.length===3&&WIS.islWeek(w.p,w.m,9).hit.length===0,'drei Ziele, einmal je Woche, gedeckelt');
  ok(I.ms.every(m=>Object.keys(m).every(k=>/^(at|gems|star|ess)$/.test(k))),'Inselschatz: nur Juwelen, Sternenstaub, Essenzen (kein Turm-Material, keine Kristall-Wesen, keine Talismane, keine Kerne)');
  const S=WIS.islState({[I.keys.p]:12,[I.keys.m]:1});ok(S.p===12&&S.m===1&&S.next===15&&S.max===25,'Anzeige-Stand')}

console.log('4) Heimat-Etagen (§106) und Jin');
{const H=X.TMAT_BANDS;ok(Array.isArray(H)&&H.length===8&&H[3].from===800,'Turm-Staffelung unverändert');
  ok(HEROES[46]&&HEROES[46].cat==='turm'&&RST.towerGift(999,{})===null&&RST.towerGift(1000,{})&&RST.towerGift(1000,{}).h.id===46,'Jin bleibt Turm-Geschenk ab Rekord 1000');
  ok(X.ELS.every(el=>!RST.heroForEl(el,0).cat)&&MODES.ISLANDS.every(I=>!HEROES[I.hero].cat),'Insel-Helden ohne Turm-Helden (Jin in keinem Pool)');
  ok(!/hero|bag|tm1|akern|kris/.test(strip(rd('weltinsel.js')).replace(/\bWIS\b/g,'')),'weltinsel.js vergibt keine Helden, kein Material, keine Kerne')}

console.log('5) Quelltext');
const gitAdd=f=>{try{return cp.execSync('git diff -U0 '+BASE+' -- '+f,{cwd:dir,stdio:['ignore','pipe','ignore']}).toString().split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n')}catch(e){return null}};
{const J=strip(rd('weltinsel.js'));ok(!/Math\.random|Date|document|window|localStorage|\bsave\b|new Map|new Set|misState/.test(J),'weltinsel.js: kein Zufall, keine Uhr, kein DOM, kein Spielstand, kein Zwischenspeicher')}
{const G=strip(rd('game.js'));
  ok(/if\(h\.tal&&h\.tal\.e==='hban'\)f\.hcut=Math\.max\(f\.hcut\|\|0,h\.tal\.v\/100\);/.test(G)&&/const hl=Math\.round\(f\.mhp\*P\.heal\*WIS\.healMul\(f\.hcut\)\);/.test(G),'Heilbann: Marke im Treffer, Heilung der Bild-Bosse sinkt');
  ok(/const g=Math\.round\(dealt\*P\.drain\*WIS\.healMul\(f\.hcut\)\);/.test(G)&&/Math\.round\(x\.mhp\*\(\(x\.sp&&x\.sp\.reg\)\|\|0\)\*WIS\.healMul\(x\.hcut\)\)/.test(G)&&(G.match(/WIS\.healMul\(/g)||[]).length===3,'Heilbann auch beim Lebensentzug und bei Regeneration (alle drei Heilstellen der Gegner)');
  ok(/if\(tl\.e==='conv'&&m<1\)d\*=WIS\.convMul\(m,tl\.v\)/.test(G),'Elementwandler nur in der Talisman-Stelle der Schadensrechnung');
  ok(/chain=chainCarry\(\);heroes\.forEach\(h=>\{h\.acted=false;h\.guard=0\}\);planIntents\(\);/.test(G)&&/function chainCarry\(\)\{let v=0;for\(const h of heroes\)if\(!h\.dead&&h\.tal&&h\.tal\.e==='kfen'&&h\.tal\.v>v\)v=h\.tal\.v;return v\?WIS\.keep\(chain,v\):0\}/.test(G),'Kettenfenster am Rundenende, ohne Träger 0 wie bisher');
  ok(/if\(wave<sd\.waves\.length-1\)\{wave\+\+;bgm\(\);turn=1;chain=0;/.test(G),'neue Welle setzt die Kette weiter auf 0');
  const GA=gitAdd('game.js');ok(GA===null||!/Rausch|Flanke|Anti-Heal|Burst|Tempo-Fenster|Auflage|role==='|\.role==|Zorn|Dürre|Stille|Segen|Insel|Weltboss/.test(GA),'neue Zeilen in game.js nennen keine Regeln, Rollen oder Modi')}
{const M=strip(rd('meta.js'));
  ok(/const TALB=Object\.keys\(TAL\);Object\.assign\(TAL,WIS\.talDefs\(\)\);Object\.assign\(TALV,WIS\.talVals\(\)\);/.test(M)&&/const makeTal=r=>\{const e=pickA\(TALB\);return\{e,r,v:TALV\[e\]\[r-2\]\}\};/.test(M),'Schmiede und alle Funde ziehen weiter nur die sieben Grund-Arten');
  ok((M.match(/makeTalX\(/g)||[]).length===2&&(M.match(/function wbWeek\([^]*?\}\}\}\n/)||[''])[0].split('makeTalX(').length===3&&/const makeTalX=\(e,r\)=>WIS\.make\(e,r\);/.test(M),'Taktik-Talismane nur in der Weltboss-Woche (Meilenstein und Siegfund)');
  ok(/wbWeek\(Rw,dmgDone,S\.mhp,d,false\);lootFinish\(Rw,'wb'/.test(M)&&/sd\.win=R=>\{wbWeek\(R,dmgDone,S\.mhp,d,true\);const K=MODES\.wbKill\(d\);/.test(M),'Weltboss-Woche bei Rückzug/Niederlage und beim Sieg, vor dem Zurücksetzen der Boss-HP');
  ok(/LOOT\.gainR\(Rw,src,mods\);if\(Rw\.fix\)\{for\(const k in Rw\.fix\)Rw\[k\]=\(Rw\[k\]\|\|0\)\+Rw\.fix\[k\];delete Rw\.fix\}/.test(M),'feste Gaben (R.fix) erst nach dem Grad-Zugewinn');
  const wb=(M.match(/function wbWeek\([^]*?\}\}\}\n/)||[''])[0];
  ok(/F=R\.fix=R\.fix\|\|\{\};F\.gems=/.test(wb)&&!/R\.gems\s*\+=|R\.star\s*=/.test(wb)&&/m\.wc\[K\.t\]=WIS\.wbState\(m\.wc\)\.drops\+1/.test(wb),'Weltboss-Woche: Juwelen/Sternenstaub als feste Gaben, Siegfund-Zähler aus dem gekappten Stand');ok(wb.length>100&&!/save\./.test(wb)&&/m\.wc\[K\.p\]=wk\.p;m\.wc\[K\.m\]=wk\.m;/.test(wb)&&/m\.wc\[K\.t\]=WIS\.wbState\(m\.wc\)\.drops\+1/.test(wb),'wbWeek schreibt nur Schlüssel im Wochenzähler');
  ok(/sd\.again=\(\)=>runIsland\(k\);sd\.rule=islRule\(I\);startBattle\(sd\)\}/.test(M)&&/islTreasure\(R,I,nw,boss\);/.test(M),'Insel: Regel der Woche beim Start, Inselschatz beim Sieg');
  const it=(M.match(/function islTreasure\([^]*?\}\}\n/)||[''])[0];ok(it.length>50&&!/save\./.test(it),'islTreasure schreibt nur Schlüssel im Wochenzähler');
  ok(/if\(nw\)\{st\[k\]=i\+1;const m=MODES\.islMilestone\(i\+1\);/.test(M)&&/else R\.gems\+=MODES\.islRepeat\(i\)\.gems;/.test(M),'Insel-Fortschritt, Meilensteine und Wiederholung unverändert')}
{const H=rd('index.html'),o=s=>H.indexOf(s);ok(o('src="jagdwacht.js"')>0&&o('src="jagdwacht.js"')<o('src="weltinsel.js"')&&o('src="weltinsel.js"')<o('src="game.js"'),'weltinsel.js nach jagdwacht.js, vor game.js');
  ok(o('href="jagdwacht.css"')<o('href="weltinsel.css"')&&o('href="weltinsel.css"')<o('href="uie.css"')&&H.lastIndexOf('rel="stylesheet"')===H.indexOf('href="uie.css"')-17,'weltinsel.css vor uie.css (uie.css bleibt letztes Stylesheet)')}
{const C=strip(rd('weltinsel.css')),sel=C.replace(/@media[^{]*\{/g,'').match(/(^|\})\s*([^{}@]+)\{/g).map(x=>x.replace(/^\}?\s*/,'').replace(/\{$/,'').trim());
  ok(sel.every(s=>s.split(',').every(p=>/^(#app\.qlo )?#(vWBoss|vEvent|sheet)\b/.test(p.trim()))),'weltinsel.css: nur Selektoren der Weltbosse, der Inseln und der Fenster');
  ok(!/@keyframes|animation|transition|url\(|filter:/.test(C),'weltinsel.css: keine Animation, kein Übergang, keine Bilder')}

console.log('6) Leitplanken gegen '+BASE);
{const git=a=>{try{return cp.execSync('git '+a,{cwd:dir,stdio:['ignore','pipe','ignore']}).toString()}catch(e){return null}};
  const d=git('diff --name-only '+BASE+' -- . ../tests ../android ../tools');
  if(d!==null){const ch=d.trim().split('\n').filter(Boolean);
    ok(!require('./lib/helfer').ohneFreigabe(ch).some(f=>/^android\/|www\/guard\.js$|sim-unabhaengig|www\/img\/|www\/audio\//.test(f)),'android/, guard.js, sim-unabhaengig, Bilder und Klänge unverändert '+JSON.stringify(ch.filter(f=>/android|guard|sim-|img\/|audio\//.test(f))));
    const css=(git('diff --name-only --diff-filter=MD '+BASE+' -- "*.css"')||'').split('\n').filter(Boolean);ok(!css.length,'bestehende Stylesheets unverändert '+JSON.stringify(css));
    const add=(git('diff -U0 '+BASE+' -- .')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/new (Map|Set|WeakMap)\b/.test(add),'kein neuer Zwischenspeicher');
    ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add),'keine Zuweisung an ein Feld des Spielstands (nur vorhandene Zähler)');
    ok(!/HSDX|heldsprites|hero_\d/.test(add),'keine neuen Sprites');
    ok(!/function (stepBattle|strike|hitFoe|enemyTurn|doArt|doUlt|startBattle|makeHeroes|stats|gearInfo|eqBonus|power|runTower|runHunt|runGiant|runArena|runEvent|runIsland|gatePull|gainHero|forge|bulkDo)\b/.test(add),'keine geänderte Kopfzeile geschützter Kampf- und Start-Funktionen')}
  else ok(true,'kein git: Leitplanken übersprungen');
  try{const g=fs.readFileSync(path.join(dir,'..','android','app','build.gradle'),'utf8');ok(/versionCode\s+95\b/.test(g)&&/versionName\s+"3\.8\.1"/.test(g),'versionCode 95 / versionName 3.8.1')}catch(e){ok(true,'build.gradle nicht lesbar (Kopie)')}}

(async()=>{
if(PORT)try{console.log('7) Im Browser');
  const {chromium}=require('playwright');const b=await chromium.launch();
  const open=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});const pg=await c.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(String(e)));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1200);await pg.evaluate(()=>closeModal());
    await pg.evaluate(()=>{save.cleared=450;save.tut=new Proxy({},{get:()=>1});for(let i=0;i<40;i++){save.seen['r'+i+'.in']=1;save.seen['r'+i+'.boss']=1}
      const L=[[0,8],[1,8],[12,8],[8,6],[4,6]];for(const [id,r] of L){if(!save.owned[id])gainHero(HEROES[id],1);save.owned[id].ev=r-HEROES[id].r;save.owned[id].lv=40}save.team=L.map(x=>x[0]);save.dun={d:today()};store()});return pg};
  const pg=await open(360,640);const K0=await pg.evaluate(()=>Object.keys(save).sort().join());
  /* --- Talisman-Tabelle und Trennung --- */
  {const R=await pg.evaluate(()=>{const c={};for(let i=0;i<3000;i++){const t=makeTal(2+i%4);c[t.e]=(c[t.e]||0)+1}return{n:Object.keys(TAL).length,base:TALB.join(),c,chk:WIS.check(),tx:WIS.KEYS.every(k=>TAL[k].tx===1&&TALV[k].length===4)}});
    ok(R.n===10&&R.base==='boss,regen,crit,start,weak,guard,orb'&&R.tx,'10 Talisman-Arten: 7 Grund-Arten und 3 Taktik-Talismane');
    ok(Object.keys(R.c).every(k=>R.base.split(',').includes(k))&&Object.keys(R.c).length===7,'makeTal (Schmiede, Turm, Story, Jagd, Wirbel …) zieht 3.000-mal nur Grund-Arten');ok(R.chk.length===0,'Selbstprüfung im Spiel leer')}
  /* --- Wirkungen in der echten Kampf-Rechnung --- */
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));save.opt.auto=false;save.dun={d:today()};startStage(Math.max(1,save.cleared-5));await W(700);closeModal();
     const h=heroes[0],f=foes[0],out={};const mr=Math.random;Math.random=()=>.5;
     const bad=ELS.find(e=>mult(h.el,e)<1);f.el=bad;out.m=mult(h.el,f.el);
     h.tal=null;const d0=strike(h,f,1).d;h.tal={e:'conv',v:100};const d1=strike(h,f,1).d;h.tal={e:'conv',v:50};const d2=strike(h,f,1).d;
     const good=ELS.find(e=>mult(h.el,e)>1);f.el=good;h.tal=null;const g0=strike(h,f,1).d;h.tal={e:'conv',v:100};const g1=strike(h,f,1).d;Math.random=mr;
     out.r1=d1/d0;out.r2=d2/d0;out.g=g1/g0;out.d0=d0;
     /* Heilbann: Marke durch einen echten Treffer */
     h.tal={e:'hban',v:85};f.hp=f.mhp;f.hcut=0;hitFoe(h,f,.01);out.cut=f.hcut;h.tal=null;const f2=foes[1]||null;if(f2){f2.hcut=0;hitFoe(h,f2,.01);out.cut2=f2.hcut||0}
     /* Kettenfenster */
     chain=10;h.tal={e:'kfen',v:50};out.k1=chainCarry();heroes[1].tal={e:'kfen',v:30};out.k2=chainCarry();h.dead=true;out.k3=chainCarry();h.dead=false;h.tal=null;heroes[1].tal=null;out.k4=chainCarry();chain=0;
     phase='end';return out});
    {const q=1/Math.max(1,R.d0||1);   /* strike() rundet auf ganze Zahlen: ±0,5 je Treffer → Verhältnis-Fehler bis etwa 1,2/d0 (seit §121 sind Story-Gegner zäher, d0 kleiner) */
    ok(R.m===.75&&Math.abs(R.r1-1/.75)<.002+1.2*q&&Math.abs(R.r2-.875/.75)<.01+1.2*q,'Elementwandler in strike(): Malus-Treffer ×1,333 (100 %) bzw. ×1,167 (50 %) '+JSON.stringify(R));}
    ok(Math.abs(R.g-1)<1e-9,'Elementwandler ändert Vorteil-Treffer nicht');
    ok(R.cut===.85&&(R.cut2===undefined||R.cut2===0),'Heilbann: Marke nur am getroffenen Gegner, nur mit Talisman');
    ok(R.k1===5&&R.k2===5&&R.k3===3&&R.k4===0,'Kettenfenster: größter Anteil eines lebenden Trägers, ohne Träger 0')}
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));save.dun={d:today()};huntInfo();save.hunt.sel='wgeist';runHunt();await W(800);closeModal();
     const f=foes.find(x=>x.sb);if(!f)return null;const P=SBOSS.DEF[f.type],mv=Object.keys(P.moves).find(k=>P.moves[k].k==='guard'&&SBOSS.plan(f.type,k,sd.L).heal>0);if(!mv)return{nomv:1};
     const run=async cut=>{f.hp=Math.round(f.mhp*.4);f.hcut=cut;f.sbMv=mv;f.intent={k:'guard'};const h0=f.hp;await sbossTurn(f,f.intent);return f.hp-h0};
     const a=await run(0),c=await run(.85);phase='end';return{a,c,mv}});
    ok(R&&!R.nomv&&R.a>0&&Math.abs(R.c-Math.round(R.a/(1)*.15))<=2,'Heilbann im echten Zug eines Bild-Bosses: Heilung auf 15 % '+JSON.stringify(R))}
  /* --- Weltboss-Woche: Rückzug, Sieg, Siegfund-Deckel --- */
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const m=misState();for(const k in m.wc)if(k[0]==='#')delete m.wc[k];const out={};
     const t0=save.tals.length,g0=save.gems;save.dun={d:today()};runWB('schwer');await W(700);closeModal();const S=sd.wbS;dmgDone=Math.round(S.mhp*.8);sd.endModal('flee');await W(200);
     out.p=m.wc['#wP'];out.m=m.wc['#wM'];out.tals=save.tals.length-t0;const nt=save.tals[save.tals.length-1];out.kind=nt&&nt.e;out.r=nt&&nt.r;out.u=nt&&typeof nt.u==='number';
     out.txt=document.getElementById('sheet').innerText;closeModal();
     const mr=Math.random;Math.random=()=>0;const wins=[];for(let i=0;i<3;i++){save.dun={d:today()};runWB('ultra');await W(500);closeModal();const R0={gems:0,gold:0,star:0,ess:{},lines:[],items:[]};dmgDone=sd.wbS.mhp;sd.win(R0);wins.push(R0.lines.filter(l=>/^Siegfund:/.test(l)).length);phase='end'}
     Math.random=mr;out.wins=wins;out.t=m.wc['#wT'];return out});
    ok(R.p===100&&R.m===1,'Rückzug mit 80 % Schaden auf Schwer: 100 Punkte, erster Meilenstein '+JSON.stringify({p:R.p,m:R.m}));
    ok(R.tals===1&&['hban','kfen','conv'].includes(R.kind)&&R.r===3&&R.u,'Taktik-Talisman ★3 im Spielstand (mit Nummer wie jeder Talisman)');
    ok(/Weltboss-Woche 100 %/.test(R.txt),'Endfenster nennt den Meilenstein');
    ok(R.wins.join()==='1,1,0'&&R.t===2,'Siegfunde auf Ultra höchstens 2 je Woche ('+R.wins+')')}
  {const R=await pg.evaluate(()=>{const mk=f=>Object.assign({gems:0,gold:0,star:0,ess:{},lines:[],items:[],xp:0,book:0},f),md=DIFF.mods('aether','wb');
     const mr0=Math.random,lf=R=>{let x=7;Math.random=()=>(x=(x*16807)%2147483647)/2147483647;lootFinish(R,'wb',md,900,'licht');Math.random=mr0;return R};
     const z=lf(mk({})),a0=lf(mk({fix:{gems:30,star:30}})),b0=lf(mk({gems:30,star:30})),a={gems:a0.gems-z.gems,star:a0.star-z.star,fix:a0.fix},b={gems:b0.gems-z.gems,star:b0.star-z.star};if(!('fix' in a0))delete a.fix;
     const m=misState();m.wc['#wT']=-5;const mr=Math.random;Math.random=()=>0;const R0=mk({});wbWeek(R0,0,1,{t:'aether'},true);Math.random=mr;const t=m.wc['#wT'];m.wc['#wT']=0;
     return{a:[a.gems,a.star,'fix' in a],b:[b.gems,b.star],t,n:(R0.tals||[]).length}});
    ok(R.a[0]===30&&R.a[1]===30&&!R.a[2]&&R.b[0]>30&&R.b[1]>30,'Äther: feste Gaben der Weltboss-Woche ohne Grad-Zugewinn (30/30), normale Beute mit Zugewinn ('+R.b+')');
    ok(R.t===1&&R.n===1,'negativer Siegfund-Zähler (bearbeiteter Spielstand) zählt als 0 und wird 1')}
  /* --- Inseln: Regel der Woche und Inselschatz --- */
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const m=misState(),w=weekNo(),O=MODES.islOpen(w),out={rules:[],ok:[]};
     for(let i=0;i<2;i++){save.dun={d:today()};runIsland(O[i].k);await W(500);closeModal();out.rules.push(sd.rule&&sd.rule.k);out.ok.push(sd.rule&&sd.rule.k===WIS.ruleKey(w,i)&&(sd.rule.k!=='bless'||sd.rule.el===O[i].el));phase='end'}
     m.wc['#iP']=4;m.wc['#iM']=0;save.isl={};save.dun={d:today()};const e0=save.ess[O[0].el]||0;runIsland(O[0].k);await W(400);closeModal();
     const R0={gems:0,gold:0,star:0,ess:{},lines:[],items:[]};sd.win(R0);out.p=m.wc['#iP'];out.mm=m.wc['#iM'];out.ess=R0.ess[O[0].el]||0;out.line=R0.lines.join();phase='end';
     save.isl={[O[1].k]:10};save.dun={d:today()};runIsland(O[1].k);await W(400);closeModal();const R1={gems:0,gold:0,star:0,ess:{},lines:[],items:[]};sd.win(R1);out.p2=m.wc['#iP'];phase='end';
     goView('vEvent');await W(600);out.view=document.getElementById('vEvent').innerText;return out});
    ok(R.ok.every(Boolean)&&R.rules[0]!==R.rules[1],'Insel-Kämpfe starten mit der Regel der Woche, die zwei Inseln verschieden ('+R.rules+')');
    ok(R.p===7&&R.mm===1&&R.ess===10&&/Inselschatz: 6/.test(R.line),'neue Etappe +3 Punkte, erstes Ziel: +10 Essenz der Insel');
    ok(R.p2===8,'Wiederholung +1 Punkt');ok(/Inselschatz 1\/3/.test(R.view)&&/⚑/.test(R.view),'Ansicht zeigt Regel und Inselschatz')}
  /* --- alte und kaputte Zähler --- */
  {const R=await pg.evaluate(()=>{const m=misState();for(const k of ['#wP','#wM','#wT','#iP','#iM'])m.wc[k]='kaputt';goView('vWBoss');const a=document.getElementById('vWBoss').innerText;goView('vEvent');const e=document.getElementById('vEvent').innerText;return{a,e}});
    ok(/Weltboss-Woche 0\/4/.test(R.a)&&/Inselschatz 0\/3/.test(R.e),'kaputte Wochenzähler: 0, keine Fehler')}
  /* --- Ansichten: 360×640 und 320×568, Hoch und Sparsam --- */
  for(const [w,h] of [[360,640],[320,568]]){const p=w===360?pg:await open(w,h);
    for(const q of [0,2]){const tag=w+'×'+h+(q?' Sparsam':' Hoch');
      const R=await p.evaluate(async q=>{const W=ms=>new Promise(r=>setTimeout(r,ms));save.opt.q=q;syncQ();const m=misState();m.wc['#wP']=420;m.wc['#wM']=2;m.wc['#wT']=1;m.wc['#iP']=12;m.wc['#iM']=1;save.dun={d:today()};
        const box=e=>e.getBoundingClientRect(),nav=()=>box(document.querySelector('.nav')).top,out={};
        goView('vWBoss');await W(700);const wk=document.querySelector('#vWBoss .wbwk');out.wk=!!wk&&/Weltboss-Woche 2\/4/.test(wk.innerText)&&box(wk).right<=innerWidth&&[...wk.querySelectorAll('span')].every(s=>box(s).right<=box(wk).right+1);
        out.wbBtn=[...document.querySelectorAll('#vWBoss [data-wbd],#vWBoss [data-aei]')].every(x=>x.offsetHeight>=44);out.rows=document.querySelectorAll('#vWBoss .wbrow').length;
        out.wbScroll=document.getElementById('vWBoss').scrollHeight-document.getElementById('vWBoss').clientHeight;
        goView('vEvent');await W(700);let mb=0;for(const x of document.querySelectorAll('#vEvent .twbot *'))if(x.offsetParent)mb=Math.max(mb,box(x).bottom);out.evBot=mb<=nav()+1;
        out.rl=[...document.querySelectorAll('#vEvent .isrl')].length===2&&[...document.querySelectorAll('#vEvent .isrl')].every(e=>{const B=e.closest('b');return getComputedStyle(B).display==='block'&&box(e).right<=box(e.closest('.islrow')).right+1&&box(e).right<=box(B).right+1&&B.scrollWidth<=B.clientWidth+1&&box(e).height<=22});
        out.evBtn=[...document.querySelectorAll('#vEvent [data-ev]')].filter(x=>x.offsetParent&&x.dataset.ev!=='back').every(x=>x.offsetHeight>=44);out.ft=/Inselschatz 1\/3 \(12\/25 P\.\)/.test(document.querySelector('#vEvent .evft').innerText);
        out.anim=[...document.querySelectorAll('#vEvent .isrl,#vWBoss .wbwk,#vWBoss .wbwk *')].some(e=>getComputedStyle(e).animationName!=='none');
        out.scrollX=document.documentElement.scrollWidth>innerWidth+1;return out},q);
      ok(R.wk&&R.rows===6&&R.wbBtn&&R.wbScroll<=0,tag+': Weltboss-Woche als erste Zeile der Liste, sechs Grade, Knöpfe ≥ 44 px, Ansicht scrollt nicht '+JSON.stringify(R));
      ok(R.evBot&&R.rl&&R.evBtn&&R.ft,tag+': Inseln mit Regel neben dem Namen und Inselschatz in der Fußzeile über der Navigation, Knöpfe ≥ 44 px');
      ok(!R.anim&&!R.scrollX,tag+': keine Animation, kein waagrechtes Scrollen')}}
  {const R=await pg.evaluate(()=>{const t=WIS.make('conv',4);t.u=++save.tu;save.tals.push(t);save.owned[0].tal=t.u;const s=talPill(HEROES[0]);talPick(HEROES[0]);const x=document.getElementById('sheet').innerText;closeModal();save.owned[0].tal=null;save.tals.pop();return{s,x}});
    ok(/Elementwandler/.test(R.s)&&/75 % des Element-Malus fallen weg/.test(R.x),'Heldenseite und Talisman-Wahl zeigen den Taktik-Talisman mit Wirkung')}
  {const K1=await pg.evaluate(()=>Object.keys(save).sort().join()),nw=K1.split(',').filter(k=>!K0.split(',').includes(k)),DF=await pg.evaluate(()=>Object.keys(DEF()).join());
    /* hunt, isl, wbs legt der Code von b75e077 beim ersten Besuch an (huntInfo, runIsland, runWB) */
    ok(nw.every(k=>DF.split(',').includes(k)||/^(hunt|isl|wbs)$/.test(k)),'kein neues Feld im Spielstand (nur die beim ersten Besuch angelegten) '+nw)}
  ok(pg.errs.length===0,'keine Seitenfehler '+pg.errs.slice(0,3).join(' | '));
  await b.close()}catch(e){bad++;console.log('FEHLER: Browser',e.stack||e)}
console.log((bad?'ABENTEUER-C: '+bad+' FEHLER':'ABENTEUER-C: alles ok')+' ('+n+' Prüfungen)');process.exit(bad?1:0)})();
