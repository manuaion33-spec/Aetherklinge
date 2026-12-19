/* Tests für den Abenteuer-Ausbau Wave B (Patch 4.66, CLAUDE.md §117): Jagd-Bosse (kumulative Punkte über Runden-Multiplikatoren,
   Breakpoints, gedeckelte Beute, Jagdwoche) und Wächterprüfungen I–V (je eine Zusatz-Auflage, Siegel und Embleme).
   Ohne Port: Regeln in jagdwacht.js, Heimat-Etagen (§106), Jin außerhalb aller Pools, Quelltext (Hooks ohne Namen, Ladereihenfolge,
   Stylesheet) und Leitplanken gegen 76aafac.
   Mit Port (Playwright): echte Jagd mit Rundenende (Multiplikator, Breakpoints), Wertung und Jagdwoche, Wochen-Deckel, Wochenwechsel,
   Großjagd, Prüfungsstufen im Kampf (Regel und Boss-Auflage), Siegel und Emblem, alte Spielstände, Ansichten und Fenster auf
   360×640 und 320×568 in Hoch und Sparsam.
   Aufruf: node tests/abenteuer-b.js <www-Ordner> [Port] */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3],BASE='76aafac';
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
const X=loadGame(dir,['data.js','abilities.js','story.js','rates.js','loot.js','diff.js','sonder.js','modes.js','roster.js','tower.js','bonds.js','shopx.js','abenteuer.js','jagdwacht.js'],['JGW','HEROES','MODES','TRULES','TMAT_BANDS','SHOPX','RST']);
const {JGW,HEROES,MODES,TRULES,SHOPX}=X;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};

console.log('1) Jagd-Punkte: Runden-Multiplikator und Breakpoints');
ok(JGW.check().length===0,'Selbstprüfung leer '+JSON.stringify(JGW.check()));
ok(Object.isFrozen(JGW)&&Object.isFrozen(JGW.HJ)&&Object.isFrozen(JGW.HJ.cap)&&Object.isFrozen(JGW.WK)&&Object.isFrozen(JGW.TR)&&Object.isFrozen(JGW.TR.ST[0]),'Tabellen eingefroren');
{let mono=1;for(let t=1;t<200;t++)for(let b=0;b<=3;b++){if(JGW.mul(t+1,b)<JGW.mul(t,b)||JGW.mul(t,b+1)<JGW.mul(t,b))mono=0}
  ok(mono,'Multiplikator fällt nie (mehr Runden, mehr Breakpoints)');
  ok(JGW.mul(1,0)===1&&JGW.mul(2,0)===1.05&&JGW.mul(3,1)===1.2&&JGW.mul(9999,3)===1.6&&JGW.mul(-5,-1)===1,'×1,00 in Runde 1, +0,05 je Runde, +0,10 je Breakpoint, höchstens ×1,60, ungültige Werte = Start')}
{const s=JGW.start('hunt');JGW.tick(s,50000,1,1);ok(s.p===5000&&s.bp===0&&s.bpP===0,'Runde 1 ohne Breakpoint: Punkte = Schaden / 10 wie bisher');
  JGW.tick(s,80000,2,.8);ok(s.p===5000+Math.round(30000*1.05*.1)&&s.bp===0,'Runde 2: Schaden dieser Runde ×1,05, aufsummiert');
  const n1=JGW.tick(s,120000,3,.74);ok(n1===1&&s.bp===1&&s.bpP===1000,'Breakpoint 75 %: +1.000 Punkte, gemeldet');
  ok(JGW.mul(4,1)===s.m&&s.m===1.25,'Breakpoint hebt den Multiplikator der folgenden Runden');
  const p3=s.p;JGW.tick(s,0,4,.7);ok(s.p===p3&&s.last===120000,'gesunkener Gesamtschaden (Zähler zurückgesetzt) gibt keine negativen Punkte');
  const n3=JGW.tick(s,200000,5,0);ok(n3===2&&s.bp===3&&s.bpP===6000,'Boss besiegt: alle restlichen Breakpoints auf einmal (2.000 + 3.000)');
  JGW.tick(s,300000,6,.9);ok(s.bp===3&&s.min===0,'Heilung des Bosses nimmt keinen Breakpoint zurück');
  ok(JGW.tick(null,1,1,1)===0,'ohne Zustand: nichts')}
{const g=JGW.start('giant');JGW.tick(g,1,1,.2);ok(g.md==='giant'&&g.bpP===800+1600+2400,'Großjagd: eigene Breakpoint-Punkte');ok(JGW.start('x').md==='hunt','unbekannte Art = Bestienjagd')}
{const s=JGW.start('hunt');for(let t=1;t<=600;t++)JGW.tick(s,t*1e6,t,1-t/600);ok(isFinite(s.p)&&s.m<=1.6&&s.p<=Math.round(600e6*1.6*.1),'600 Runden: Punkte endlich, Multiplikator gedeckelt');
  ok(/^Schaden ×Ø\d,\d\d$/.test(JGW.dmgPart(s)[0])&&JGW.dmgPart(s)[1]===s.p&&JGW.bpPart(s)[0]==='Breakpoints 3/3'&&JGW.bpPart(s)[1]===s.bpP,'Ergebniszeilen „Schaden ×Ø…“ und „Breakpoints n/3“');
  ok(/^Jagd ×1,60 · [\d.]+$/.test(JGW.mText(s))&&JGW.bpText(s)==='Breakpoint 25 %','Schwebetexte am Rundenende')}
{const L=JGW.loot(1e9,3,0);ok(L.gold===30000&&L.star===30&&L.ess===9,'Beute je Jagd gedeckelt: 30.000 Gold, 30 Sternenstaub, 9 Breakpoint-Essenzen');
  ok(JGW.loot(10000,1,0).gold===20000&&JGW.loot(10000,1,0).star===5&&JGW.loot(10000,1,0).ess===2,'unter dem Deckel wie bisher (2 Gold je Punkt, 1 Sternenstaub je 2.000)');
  ok(JGW.loot(5000,3,115).ess===5&&JGW.loot(5000,3,120).ess===0&&JGW.loot(5000,3,999).ess===0,'Breakpoint-Essenzen höchstens 120 je Woche');
  ok(JGW.loot(-5,-2,'x').gold===0&&JGW.loot(NaN,9,0).ess===9,'ungültige Werte: nichts Negatives, höchstens drei Breakpoints')}

console.log('2) Jagdwoche (Wochenzähler)');
{const K=JGW.WK.keys;ok(Object.values(K).every(k=>/^#/.test(k)),'Schlüssel mit # im Wochenzähler (verfallen mit der Woche)');
  const kept=SHOPX.carry({[K.p]:5,[K.m]:2,[K.e]:9,$w:3,'$kris5':1});ok(!(K.p in kept)&&!(K.m in kept)&&!(K.e in kept)&&kept.$w===3,'Wochenwechsel übernimmt die Jagd-Schlüssel nicht (nur $-Laden-Zähler)');
  let w=JGW.week(0,0,25000);ok(w.p===25000&&w.m===1&&w.hit.length===1&&w.hit[0].at===20000,'erste Jagd über 20.000: erster Meilenstein');
  w=JGW.week(w.p,w.m,1e9);ok(w.p===300000&&w.m===5&&w.hit.length===4,'große Jagd: alle restlichen, Punkte auf den letzten Meilenstein gedeckelt');
  ok(JGW.week(w.p,w.m,1e9).hit.length===0,'jeder Meilenstein einmal je Woche');
  ok(JGW.week('x',-3,NaN).p===0&&JGW.week(undefined,99,10).m===5,'kaputte Zähler: 0 bzw. gedeckelt');
  ok(JGW.weekAdd(2500,0)===0&&JGW.weekAdd(12345.7,1)===12345&&JGW.weekAdd(NaN,3)===0&&JGW.weekAdd(-5,2)===0,'Jagdwoche zählt erst ab dem ersten Breakpoint (sofortiger Rückzug bringt nichts)');
  let tm=0,big=0;for(const m of JGW.WK.ms){if(m.bag)for(const k in m.bag){if(/^tm/.test(k))tm++;if(m.bag[k]>2||!/^(kris|tHP|tATK|tDEF)$/.test(k))big++}}
  ok(!tm&&!big,'Jagdwoche: nur vorhandene Beutel-Gegenstände, kein Turm-Material, höchstens 2 je Art');
  const S=JGW.weekState({[K.p]:70000,[K.m]:2,[K.e]:500});ok(S.p===70000&&S.m===2&&S.next===120000&&S.ess===120&&S.n===5,'Anzeige-Stand aus dem Wochenzähler');
  ok(JGW.weekState(null).p===0&&JGW.weekState([]).m===0,'ohne Zähler: 0')}

console.log('3) Wächterprüfungen I–V');
{const T=JGW.TR;ok(T.ST.length===5&&T.ST.map(s=>s.n).join()==='I,II,III,IV,V','fünf Stufen I–V');
  ok(T.ST.every(s=>!!s.rule!==!!s.boss),'jede Stufe genau eine Zusatz-Auflage (Kampfregel oder Boss-Auflage)');
  ok(T.ST.filter(s=>s.rule).every(s=>TRULES.some(r=>r.k===s.rule)),'Kampfregeln sind vorhandene Turm-Regeln (Zorn, Dürre, Stille)');
  ok(new Set(T.ST.map(s=>s.k)).size===5,'fünf verschiedene Auflagen');
  ok(JGW.rule(1).k==='rage'&&JGW.rule(2).k==='tr'&&JGW.rule(3).k==='noheal'&&JGW.rule(5).k==='noart'&&JGW.rule(0)===null,'Kampfregel je Stufe, Grundprüfung ohne');
  ok(JGW.boss(2).tcd===2&&JGW.boss(4).tim===.75&&JGW.boss(1)===null&&JGW.boss(0)===null,'Boss-Auflagen: Verheerung alle 2 Runden (II), Schild ab 75 % (IV)')}
{const lv=JGW.lv;ok(lv(undefined)===0&&lv(true)===1&&lv(1)===1&&lv(6)===6&&lv(99)===6&&lv(-3)===1&&lv(0)===0&&lv(.5)===1&&lv('x')===1&&lv(NaN)===0&&lv(2.7)===2,'Stand aus save.trial: wie bisher zählt jeder wahre Wert als bestanden (true, 1, -3 = Grundprüfung), 2…6 = Stufen, NaN/0 = offen');
  ok(JGW.seals(1)===0&&JGW.seals(4)===3&&JGW.seals(6)===5&&!JGW.emblem(5)&&JGW.emblem(6),'Siegel = Stufen über der Grundprüfung, Emblem mit allen fünf');
  ok(JGW.sealStr(3)==='◆◆◇◇◇','Siegel-Kette')}
{const T=MODES.TRIALS[0],b=MODES.trialL(T);ok(JGW.L(b,0)===b,'Grundprüfung: Gegnerstufe unverändert');let up=1;for(let s=1;s<=5;s++)if(JGW.L(b,s)<=JGW.L(b,s-1))up=0;ok(up,'jede Stufe stärker als die vorige');
  ok(!JGW.open(T,1,1,T.u+29)&&JGW.open(T,1,1,T.u+30)&&!JGW.open(T,2,1,999)&&JGW.open(T,2,2,999)&&!JGW.open(T,6,6,999)&&JGW.open(T,0,0,T.u),'Freischaltung: vorige Stufe bestanden und Story-Stufe');
  ok(JGW.pick(T,undefined,999)===0&&JGW.pick(T,1,999)===1&&JGW.pick(T,3,999)===3&&JGW.pick(T,6,999)===5&&JGW.pick(T,4,T.u+40)===1,'Vorschlag: nächste Stufe, sonst die höchste offene')}
{const T=MODES.TRIALS[2],A=MODES.TRIAL.again;let inc=1,tm=0,hero=0;for(let s=1;s<=5;s++){const a=JGW.reward(T,s,true,100,A),b=s>1?JGW.reward(T,s-1,true,100,A):null;
    if(b&&(a.gems<b.gems||a.ess[T.el]<b.ess[T.el]))inc=0;for(const k in a.bag||{})if(/^tm/.test(k))tm++;if(a.hero)hero++}
  ok(inc&&!tm&&!hero,'Siegel-Belohnung steigt, kein Turm-Material, kein Held');
  const v=JGW.reward(T,5,true,100,A);ok(v.emblem&&v.star===60&&v.gems===60&&v.seal===5,'Stufe V: Siegel und Emblem (+30 Juwelen, +60 Sternenstaub)');
  const r=JGW.reward(T,3,false,200,A);ok(!r.gems&&r.ess[T.el]===Math.round(8*1.75)&&r.gold===Math.round((2000+200*40)*1.9),'Wiederholung: Essenzen und Gold mit der Stufe, keine Juwelen');
  ok(JSON.stringify(MODES.trialReward(T,true))===JSON.stringify({hero:'el5',gems:50,ess:{[T.el]:20}}),'Grundprüfung: Belohnung unverändert')}

console.log('4) Heimat-Etagen (§106) und Jin');
{const H=X.TMAT_BANDS;ok(Array.isArray(H)&&H.length===8&&H[3].from===800,'Turm-Staffelung unverändert (Abschnitte, Hoher Turm ab 800)');
  const jin=HEROES[46];ok(jin&&jin.cat==='turm','Jin (46) ist Turm-Held');
  ok(MODES.TRIALS.every(T=>MODES.trialPool(T.el).every(h=>!h.cat)),'Prüfungs-Belohnungen ohne Turm-Helden');
  ok(!/hero|cat/.test(strip(rd('jagdwacht.js')).replace(/\bJGW\b/g,'')),'jagdwacht.js vergibt keine Helden')}

console.log('5) Quelltext');
const gitAdd=f=>{try{return cp.execSync('git diff -U0 '+BASE+' -- '+f,{cwd:dir,stdio:['ignore','pipe','ignore']}).toString().split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n')}catch(e){return null}};
{const J=strip(rd('jagdwacht.js'));ok(!/Math\.random|Date|document|window|localStorage|\bsave\b|new Map|new Set|misState/.test(J),'jagdwacht.js: kein Zufall, keine Uhr, kein DOM, kein Spielstand, kein Zwischenspeicher')}
{const G=strip(rd('game.js'));ok(/if\(sd\.hj\)huntRound\(\);\s*if\(shield>0\)shield--;/.test(G),'game.js: Jagd-Punkte am Rundenende, vor dem Rundenzähler');
  ok(/function huntRound\(\)\{if\(typeof JGW==='undefined'\)return;const b=foes\.find\(f=>f\.boss\),n=JGW\.tick\(sd\.hj,dmgDone,turn,b\?b\.hp\/b\.mhp:1\);/.test(G),'huntRound schreibt nur in sd.hj über JGW.tick');
  ok(/if\(d\.trial\)\{f\.trial=1;f\.cdM=f\.cd=d\.tcd\|\|3;f\.tim=d\.tim\|\|\.5\}/.test(G)&&/f\.hp<f\.mhp\*\(f\.tim\|\|\.5\)/.test(G),'Prüfungs-Boss: Verheerung und Schild aus den Daten (ohne Daten wie bisher 3 Runden, 50 %)');
  const GA=gitAdd('game.js');ok(GA===null||!/Rausch|Flanke|Anti-Heal|Burst|Tempo-Fenster|Auflage|role==='|\.role==|Zorn|Dürre|Stille|Eile|Bollwerk/.test(GA),'neue Zeilen in game.js nennen keine Regeln oder Rollen')}
{const M=strip(rd('meta.js'));
  ok(/sd\.hj=JGW\.start\('hunt'\);sd\.endModal=how=>finishHunt\(how,sd\);/.test(M)&&/sd\.hj=JGW\.start\('giant'\);sd\.endModal=how=>finishGiant\(how,sd,g\);/.test(M),'beide Jagden starten den Punkte-Zustand am Kampf');
  ok(/const parts=\[JGW\.dmgPart\(hj\),JGW\.bpPart\(hj\),/.test(M)&&/parts\[0\]=JGW\.dmgPart\(hj\);parts\.splice\(1,0,JGW\.bpPart\(hj\)\);/.test(M),'Wertung: Schaden mit Multiplikator und Breakpoints in beiden Jagden');
  ok(/gold:Lt\.gold,star:Lt\.star/.test(M)&&/gold:Lp\.gold,star:Lp\.star/.test(M)&&!/Math\.min\(30000,sc\*2\)/.test(M),'Gold und Sternenstaub nur über den Deckel in JGW.loot');
  ok(/huntWeek\(Rw,sc,hj\.bp,I\.el\);lootFinish\(Rw,'hunt'/.test(M)&&/huntWeek\(Rw,sc,hj\.bp,g\.el\);lootFinish\(Rw,'giant'/.test(M),'Jagdwoche in beiden Jagden vor der Gutschrift');
  const hw=M.slice(M.indexOf('function huntWeek('),M.indexOf('const ghState='));ok(hw.length>50&&!/save\./.test(hw)&&/m\.wc\[K\.p\]=wk\.p;m\.wc\[K\.m\]=wk\.m;/.test(hw),'huntWeek schreibt nur Schlüssel im Wochenzähler (misState().wc)');
  ok(/function runTrial\(i,s\)\{s=s\|0;const T=TRIALS\[i\];if\(s&&!JGW\.open\(T,s,\(save\.trial\|\|\{\}\)\[i\],save\.cleared\)\)return;/.test(M),'runTrial prüft die Stufe vor dem Versuch');
  ok(/if\(s\)sd\.rule=JGW\.rule\(s\);/.test(M)&&/Object\.assign\(\{t:T\.t,el:T\.el,boss:1,named:1,nm:trialN\(T\),trial:1\},JGW\.boss\(s\)\)/.test(M),'Stufe: Kampfregel und Boss-Auflage aus den Daten');
  ok(/sd\.win=R=>\{const tr=save\.trial\|\|\(save\.trial=\{\}\),first=!tr\[i\],W=MODES\.trialReward\(T,first\);if\(first\)tr\[i\]=1;/.test(M),'Grundprüfung: Gewinn-Zeile unverändert');
  const tw=(M.match(/function trialStageWin\([^]*?\}\}\n/)||[''])[0];ok(/first=JGW\.lv\(tr\[i\]\)===s/.test(tw)&&/if\(first\)\{tr\[i\]=s\+1;/.test(tw)&&!/save\./.test(tw),'Siegel: Stand im vorhandenen save.trial[i] (1+s), nur beim ersten Sieg der Stufe')}
{const H=rd('index.html'),o=s=>H.indexOf(s);ok(o('src="abenteuer.js"')>0&&o('src="abenteuer.js"')<o('src="jagdwacht.js"')&&o('src="jagdwacht.js"')<o('src="game.js"'),'jagdwacht.js nach abenteuer.js, vor game.js');
  ok(o('href="abenteuer.css"')<o('href="jagdwacht.css"')&&o('href="jagdwacht.css"')<o('href="uie.css"')&&H.lastIndexOf('rel="stylesheet"')===H.indexOf('href="uie.css"')-17,'jagdwacht.css vor uie.css (uie.css bleibt letztes Stylesheet)')}
{const C=strip(rd('jagdwacht.css')),sel=C.replace(/@media[^{]*\{/g,'').match(/(^|\})\s*([^{}@]+)\{/g).map(x=>x.replace(/^\}?\s*/,'').replace(/\{$/,'').trim());
  ok(sel.every(s=>s.split(',').every(p=>/^(#app\.qlo )?#(vHunt|vTrial|sheet)\b/.test(p.trim()))),'jagdwacht.css: nur Selektoren der Jagd, der Prüfungen und der Fenster');
  ok(!/@keyframes|animation|transition|url\(|filter:/.test(C),'jagdwacht.css: keine Animation, kein Übergang, keine Bilder');
  ok(/#sheet \.trst button\{min-height:44px/.test(C),'Stufen-Knöpfe mindestens 44 px hoch')}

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
  const pg=await open(360,640);
  {const R=await pg.evaluate(()=>({keys:Object.keys(save).filter(k=>/jgw|jagd|hj|seal|siegel|emb|wave/i.test(k)),hunt:Object.keys(save.hunt||{}),gh:Object.keys(save.gh||{})}));
    ok(R.keys.length===0,'kein neues Feld im Spielstand '+R.keys)}
  /* --- Bestienjagd: echte Runden mit Rundenende, Multiplikator und Breakpoints --- */
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const m=misState();for(const k in m.wc)if(k[0]==='#')delete m.wc[k];
     save.hunt={w:weekNo(),best:[],ms:0};save.opt.auto=true;save.opt.spd=2;save.opt.q=2;runHunt();await W(600);const out={hj:!!sd.hj&&sd.hj.md==='hunt'};
     for(const h of heroes){h.mhp=1e12;h.hp=1e12}const f=foes.find(x=>x.boss);f.mhp=1e9;f.hp=1e9;f.atk=1;
     let t0=Date.now();while(turn<3&&Date.now()-t0<40000)await W(200);out.turn=turn;out.last=sd.hj.last;out.p=sd.hj.p;out.m=sd.hj.m;out.dmg=dmgDone;
     f.hp=f.mhp*.45;t0=Date.now();const tt=turn;while(turn<tt+1&&Date.now()-t0<30000)await W(200);out.turn2=turn;out.bp=sd.hj.bp;out.bpP=sd.hj.bpP;out.m2=sd.hj.m;
     save.opt.auto=false;f.hp=0;f.dead=true;const sc0=0;sd.endModal('win');await W(300);
     const t=document.getElementById('sheet').innerText;out.txt=t;out.wc={p:m.wc['#jP'],m:m.wc['#jM'],e:m.wc['#jE']};out.best=save.hunt.best[0]&&save.hunt.best[0].s;closeModal();return out});
    ok(R.hj,'Bestienjagd startet mit Punkte-Zustand');
    ok(R.turn>=3&&R.last>0&&R.p>0,'echte Runden: Schaden fließt am Rundenende in die Punkte ('+JSON.stringify({t:R.turn,last:R.last,p:R.p})+')');
    ok(R.m>1,'Multiplikator steigt mit den Runden (×'+R.m+')');
    ok(R.bp===2&&R.bpP===3000&&R.m2>R.m,'Boss auf 45 %: Breakpoints 75 % und 50 % am nächsten Rundenende, Multiplikator höher '+JSON.stringify({t:R.turn,bp:R.bp,bpP:R.bpP,m:R.m,m2:R.m2,t2:R.turn2}));
    ok(/Schaden ×Ø\d,\d\d/.test(R.txt)&&/Breakpoints 3\/3/.test(R.txt)&&/Bestie erlegt/.test(R.txt),'Endfenster: Schaden mit Multiplikator, Breakpoints 3/3, Sieg');
    ok(R.wc.p===Math.min(300000,R.best)&&R.wc.e===9&&/Breakpoints 3\/3: \+9/.test(R.txt),'Jagdwoche zählt die Punkte, Breakpoint-Essenzen gutgeschrieben ('+JSON.stringify(R.wc)+')');
    ok(R.wc.m>=1&&/Jagdwoche: 20\.000 Punkte erreicht/.test(R.txt),'Meilenstein der Jagdwoche im Endfenster')}
  /* --- Wochen-Deckel, Wochenwechsel, Rückzug, Großjagd --- */
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const m=misState(),out={};
     m.wc['#jE']=118;m.wc['#jP']=0;m.wc['#jM']=0;out.p0=0;const e0=JSON.stringify(save.ess);save.dun={d:today()};runHunt();await W(500);dmgDone=4e5;const f=foes.find(x=>x.boss);f.hp=0;f.dead=true;sd.endModal('win');await W(200);
     out.e=m.wc['#jE'];out.p1=m.wc['#jP'];out.line=/Breakpoints 3\/3: \+2 /.test(document.getElementById('sheet').innerText);closeModal();
     const g0=save.gold;save.dun={d:today()};runHunt();await W(500);dmgDone=0;sd.endModal('flee');await W(200);out.flee=/Breakpoints 0\/3/.test(document.getElementById('sheet').innerText);out.e2=m.wc['#jE'];out.p2=m.wc['#jP'];closeModal();
     save.dun={d:today()};runGiant();await W(600);out.ghj=sd.hj&&sd.hj.md==='giant';dmgDone=2e5;const gf=foes.find(x=>x.boss);gf.hp=gf.mhp*.4;sd.endModal('flee');await W(200);
     const t=document.getElementById('sheet').innerText;out.g=/Breakpoints 2\/3/.test(t)&&/Schaden ×Ø/.test(t)&&/Beute-Stufe/.test(t);closeModal();
     /* Wochenwechsel: # verfällt, $ bleibt */
     m.wc.$w=5;m.w=-1;const m2=misState();out.wk=!('#jP' in m2.wc)&&!('#jE' in m2.wc)&&m2.wc.$w===5;return out});
    ok(R.e===120&&R.line,'Wochen-Deckel: nur noch 2 Breakpoint-Essenzen bis 120');
    ok(R.flee&&R.e2===120&&R.p2===R.p1&&R.p1>R.p0&&R.p1<300000,'Rückzug ohne Schaden: keine Breakpoints, Deckel bleibt, Jagdwoche zählt nichts ('+[R.p0,R.p1,R.p2]+')');
    ok(R.ghj&&R.g,'Großjagd: Punkte-Zustand, Breakpoints 2/3 nach 60 % Schaden, Beute-Stufe aus der Summe');
    ok(R.wk,'neue Woche: Jagd-Schlüssel verfallen, Laden-Zähler bleiben')}
  /* --- Wächterprüfungen: Stufen im Kampf, Siegel und Emblem --- */
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const out={};save.opt.auto=false;
     save.trial={0:1};save.dun={d:today()};const g0=save.gems;
     runTrial(0,1);await W(500);out.r1=sd.rule&&sd.rule.k==='rage';out.t1=/Stufe I$/.test(sd.title||'');
     const B=()=>foes.find(f=>f.boss)||null;out.L1=Math.round(sd.L);
     sd.win({gems:0,gold:0,star:0,ess:{},lines:[],items:[]});out.lv1=save.trial[0];
     save.dun={d:today()};runTrial(0,2);await W(400);out.r2=sd.rule&&sd.rule.k==='tr';
     /* Boss der letzten Welle direkt erzeugen: Daten der Stufe */
     const bd=sd.waves[sd.waves.length-1][0];out.tcd=bd.tcd===2&&bd.trial===1;
     save.trial[0]=4;save.dun={d:today()};runTrial(0,4);await W(400);out.tim=sd.waves[sd.waves.length-1][0].tim===.75;
     save.dun={d:today()};const R0={gems:0,gold:0,star:0,ess:{},lines:[],items:[]};save.trial[0]=5;runTrial(0,5);await W(400);out.r5=sd.rule.k==='noart';sd.win(R0);
     out.emb=save.trial[0]===6&&R0.star===60&&R0.gems===60&&/Emblem/.test(R0.lines.join());
     const R1={gems:0,gold:0,star:0,ess:{},lines:[],items:[]};save.dun={d:today()};runTrial(0,5);await W(300);sd.win(R1);out.rep=save.trial[0]===6&&!R1.gems&&R1.gold>0&&/erneut/.test(R1.lines.join());
     save.dun={d:today()};save.trial={0:1};const before=save.dun.trial|0;runTrial(0,3);out.locked=(save.dun.trial|0)===before;
     /* Grundprüfung unverändert */
     save.trial={};save.dun={d:today()};runTrial(0);await W(300);out.base=!sd.rule&&!sd.waves[sd.waves.length-1][0].tcd;return out});
    ok(R.r1&&R.t1,'Stufe I: Kampfregel Zorn, Titel mit Stufe');
    ok(R.lv1===2,'Sieg auf Stufe I: Siegel, save.trial[0] = 2');
    ok(R.r2&&R.tcd,'Stufe II: Boss-Auflage Verheerung alle 2 Runden');ok(R.tim,'Stufe IV: Schild ab 75 %');
    ok(R.r5&&R.emb,'Stufe V: Stille, Emblem mit Belohnung');ok(R.rep,'Wiederholung von V: keine Juwelen, Gold und Essenzen');
    ok(R.locked,'gesperrte Stufe: kein Versuch verbraucht');ok(R.base,'Grundprüfung ohne Regel und ohne Boss-Auflage')}
  {const R=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));heroes=[];foes=[];phase='end';closeModal();save.trial={0:1};save.dun={d:today()};
     runTrial(0,2);await W(500);const f=foes.find(x=>x.trial);const o=f?{cdM:f.cdM,tim:f.tim}:null;return o});
    ok(R===null||R.cdM===2,'Prüfungs-Boss im Kampf (falls schon da): Verheerung alle 2 Runden')}
  /* --- alte Spielstände --- */
  {const R=await pg.evaluate(()=>{const m=misState();for(const k of ['#jP','#jM','#jE'])m.wc[k]='kaputt';save.trial={0:true,1:'1',2:99,3:-4};goView('vTrial');const t=document.getElementById('vTrial').textContent;
     goView('vHunt');const h=document.getElementById('vHunt').innerText;openTrial(2);const s=document.getElementById('sheet').innerText;closeModal();openHuntList();const l=document.getElementById('sheet').innerText;closeModal();
     return{t,h,s,l}});
    ok(/4\/11 Prüfungen bestanden/.test(R.t)&&/◆ 5\/55/.test(R.t),'alte/kaputte Werte in save.trial: Ansicht ohne Fehler (true/„1“/-4 = bestanden wie bisher, 99 = alle Siegel)');
    ok(/Jagdwoche 0\/5/.test(R.h)&&/Jagdwoche 0\/5/.test(R.l),'kaputte Wochenzähler: Jagdwoche 0/5');ok(/Stufe V/.test(R.s),'Prüfungsfenster mit allen Siegeln schlägt Stufe V vor')}
  /* --- Ansichten und Fenster: 360×640 und 320×568, Hoch und Sparsam --- */
  for(const [w,h] of [[360,640],[320,568]]){const p=w===360?pg:await open(w,h);
    for(const q of [0,2]){const tag=w+'×'+h+(q?' Sparsam':' Hoch');
      const R=await p.evaluate(async q=>{const W=ms=>new Promise(r=>setTimeout(r,ms));save.opt.q=q;syncQ();const m=misState();m.wc['#jP']=70000;m.wc['#jM']=2;m.wc['#jE']=30;save.hunt={w:weekNo(),best:[{s:42000,d:today()}],ms:2};save.dun={d:today()};
        save.trial={0:6,1:3,2:1};goView('vHunt');await W(700);
        const nav=document.querySelector('.nav').getBoundingClientRect().top,box=e=>e.getBoundingClientRect();
        const out={},bt=[...document.querySelectorAll('#vHunt button')].filter(b=>b.offsetParent);
        out.hBtn=bt.every(b=>b.offsetHeight>=44||b.dataset.hv==='pick'||b.dataset.hv==='back');let mb=0;for(const x of document.querySelectorAll('#vHunt .twbot *'))if(x.offsetParent)mb=Math.max(mb,box(x).bottom);out.hBot=mb<=nav+1;
        const li=document.querySelector('#vHunt [data-hv="list"]');out.wk=/Jagdwoche 2\/5/.test(li.innerText)&&li.scrollWidth<=li.clientWidth+1&&li.offsetHeight>=44;
        out.clip=[...document.querySelectorAll('#vHunt .huc *')].filter(e=>e.offsetParent&&e.children.length===0&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='visible').length;
        goView('vTrial');await W(700);const rows=[...document.querySelectorAll('#vTrial .tri')];out.rows=rows.length;out.rowSeal=rows.filter(r=>r.querySelector('.trsg')).length;
        const sg=document.querySelector('#vTrial .tri .trsg');const r0=box(rows[0]),sb=sg?box(sg):null;out.sealIn=!!sb&&sb.right<=r0.right&&sb.bottom<=r0.bottom;
        out.sum=box(document.querySelector('#vTrial .trsum')).height;out.tBtn=[...document.querySelectorAll('#vTrial [data-tri]')].every(b=>b.offsetHeight>=44);
        const S0=save.trial;save.trial={};for(let i=0;i<11;i++)save.trial[i]=i<6?6:4;goView('vTrial');await W(700);out.sum2=box(document.querySelector('#vTrial .trsum b')).height;save.trial=S0;goView('vTrial');await W(400);
        openTrial(1);await W(300);const rw=document.getElementById('sheet').innerText;closeModal();save.trial[1]=1;openTrial(1);await W(200);document.querySelector('#sheet .trst button[data-s="4"]').click();out.sealTxt=/Siegel IV:/.test(document.getElementById('sheet').innerText)&&!/Wiederholung/.test(document.getElementById('sheet').innerText);out.rec=/empfohlen: Stufe \d+\+/.test(rw);closeModal();save.trial[1]=3;
        openTrial(1);await W(300);const sh=document.getElementById('sheet'),ch=[...sh.querySelectorAll('.trst button')];out.chips=ch.length===6&&ch.every(b=>b.offsetHeight>=44&&b.scrollWidth<=b.clientWidth+1);
        out.on=sh.querySelector('.trst button.on').dataset.s;const acts=box(sh.querySelector('.acts'));out.acts=acts.bottom<=innerHeight+1&&acts.top>=0;
        out.go=[...sh.querySelectorAll('.acts button')].every(b=>b.offsetHeight>=44);
        sh.querySelector('.trst button[data-s="4"]').click();const sh2=document.getElementById('sheet');out.lock=sh2.querySelector('[data-a="go"]').disabled&&/Erst Stufe III bestehen/.test(sh2.innerText);
        out.anim=[...sh2.querySelectorAll('*')].some(e=>getComputedStyle(e).animationName!=='none');closeModal();
        openHuntList();const hl=document.getElementById('sheet');out.list=/Jagdwoche 2\/5/.test(hl.innerText)&&/Breakpoint-Essenzen 30\/120/.test(hl.innerText);const a2=box(hl.querySelector('.acts'));out.lacts=a2.bottom<=innerHeight+1;closeModal();
        out.scrollX=document.documentElement.scrollWidth>innerWidth+1;return out},q);
      ok(R.hBtn&&R.hBot&&R.wk&&!R.clip,tag+': Jagd-Ansicht über der Navigation, Knöpfe ≥ 44 px, „Jagdwoche 2/5“ im Knopf ohne Abschneiden '+JSON.stringify(R));
      ok(R.rows===11&&R.rowSeal===3&&R.sealIn&&R.tBtn,tag+': Prüfungen mit Siegel-Kette in der Zeile, Knöpfe ≥ 44 px '+JSON.stringify({r:R.rows,s:R.rowSeal,i:R.sealIn,b:R.tBtn}));
      ok(R.sum<=40&&R.sum2<=22,tag+': Kopfzeile der Prüfungen einzeilig, auch mit zweistelligen Siegeln ('+R.sum+'/'+R.sum2+' px)');
      ok(R.sealTxt,tag+': gesperrte, noch nie bestandene Stufe zeigt ihr Siegel, nicht die Wiederholung');
      ok(R.chips&&R.on==='3'&&R.acts&&R.go,tag+': Prüfungsfenster mit 6 Stufen-Knöpfen ≥ 44 px, Vorschlag Stufe III (I und II bestanden), Aktionen sichtbar '+JSON.stringify({c:R.chips,on:R.on,a:R.acts,g:R.go}));
      ok(R.lock,tag+': gesperrte Stufe nennt den Grund, „Antreten“ gesperrt');ok(!R.anim,tag+': keine Animation im Prüfungsfenster');
      ok(R.list&&R.lacts,tag+': Bestenliste mit Jagdwoche und Deckel, „Schließen“ sichtbar');ok(!R.scrollX,tag+': kein waagrechtes Scrollen')}}
  ok(pg.errs.length===0,'keine Seitenfehler '+pg.errs.slice(0,3).join(' | '));
  await b.close()}catch(e){bad++;console.log('FEHLER: Browser',e.stack||e)}
console.log((bad?'ABENTEUER-B: '+bad+' FEHLER':'ABENTEUER-B: alles ok')+' ('+n+' Prüfungen)');process.exit(bad?1:0)})();
