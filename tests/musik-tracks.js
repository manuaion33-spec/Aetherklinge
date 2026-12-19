/* Eigene Musikstücke (CLAUDE.md §126): StoryMusic, HomescreenMusic, EndGameBackround, 1AetherBoss.
   Aufruf: node tests/musik-tracks.js <www> [Port]
   Ohne Port: Dateien (Ogg/Opus, Größe, Länge, Quelle), Slots mit Schleifenpunkten, Szenen-Zuordnung (Startbild, Story, Endgame, Äther-Boss),
     Prüfung der Tabellen mit Gegenproben, Einbindung in game.js/endgameview.js, Leitplanken.
   Mit Port (Server auf <www>, Playwright): echtes Chromium spielt die Dateien, Endgame-Fenster und Äther-Boss-Kampf wechseln die Musik. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const W=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0,ROOT=path.resolve(W,'..');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(W,f),'utf8');
const AUD=require(path.join(W,'audioslots.js'));
const TR={home:'HomescreenMusic.mp3',story:'StoryMusic.mp3',endgame:'EndGameBackround.mp3',aetherboss:'1AetherBoss.mp3'};

/* ---- Dateien ---- */
const probe=f=>{try{return+cp.execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',f],{encoding:'utf8'}).trim()}catch(e){return NaN}};
let tot=0;
for(const k in TR){const B=AUD.BGM[k];ok(B&&B.src.length===1,'Slot '+k+' mit genau einer Datei');if(!B)continue;
  const rel=B.src[0],f=path.join(W,rel),src=path.join(ROOT,'assets','audio',TR[k]);
  ok(/^audio\/bgm\/[a-z0-9_]+\.opus$/.test(rel)&&AUD.okPath(rel)&&AUD.mimeOf(rel)==='audio/ogg; codecs="opus"','Slot '+k+': Pfad und Format ('+rel+')');
  ok(fs.existsSync(src),'Quelle in assets/audio: '+TR[k]);
  if(!fs.existsSync(f)){ok(false,'Datei fehlt: '+rel);continue}
  const b=fs.readFileSync(f),kb=b.length/1024;tot+=b.length;
  ok(b.slice(0,4).toString()==='OggS'&&b.indexOf('OpusHead')>0&&b.indexOf('OpusHead')<200,rel+': Ogg/Opus');
  ok(kb<=3072,rel+': höchstens 3 MB ('+kb.toFixed(0)+' KB)');
  const d=probe(f),ds=probe(src);
  if(d===d){ok(Math.abs(d-ds)<.2,rel+': gleiche Länge wie die Quelle ('+d.toFixed(1)+' / '+ds.toFixed(1)+' s)');
    ok(B.loopEnd<=d-.5&&B.loopStart<(B.loopEnd||d)-2*(B.xf||AUD.CFG.xf),rel+': Schleifenpunkte in der Datei ('+B.loopStart+'–'+(B.loopEnd||'Ende')+' von '+d.toFixed(1)+' s)');
    ok(d<=AUD.CFG.fileMaxSec,rel+': unter der Längengrenze')}
  else console.log('HINWEIS: ffprobe fehlt, Längen nicht geprüft')}
ok(tot<=16384*1024,'www/audio insgesamt höchstens 16 MB ('+(tot/1048576).toFixed(1)+' MB)');

/* ---- Slots, Schleife, Übergänge ---- */
ok(AUD.check().length===0,'Tabellen gültig: '+AUD.check().join(' | '));
for(const k of['menu','battle','boss','victory','defeat'])ok(AUD.BGM[k].src.length===0&&AUD.loopOf(k).man===false,'Stimmungs-Slot '+k+' unverändert (Platzhalter, keine Schleifenpunkte)');
{const L=AUD.loopOf('home');ok(L.man&&L.a===.22&&L.b===129.5&&L.xf===1.6,'home: eigene Schleife .22–129.5, Überblendung 1.6 s');
  ok(AUD.loopOf('endgame').man===false,'endgame ohne Schleifenpunkte: eingebaute Schleife');
  ok(AUD.loopAt(L,NaN,0)===129.5-1.6&&AUD.loopAt(L,120,0)===120-1.6,'Rücksprung = Ende − Überblendung (Ende höchstens die Dateilänge)');
  ok(AUD.loopAt(AUD.loopOf('menu'),100,0)===Infinity&&AUD.loopAt({man:true,a:0,b:0,xf:1},NaN,0)===Infinity,'ohne eigene Schleife bzw. unbekannte Länge: kein Rücksprung');
  ok(AUD.loopAt({man:true,a:5,b:0,xf:1},60,.1)===58.9,'nur loopStart: Ende = Dateiende');
  ok(AUD.fadeTo('battle','aetherboss')===AUD.BGM.aetherboss.fade&&AUD.fadeTo('menu','endgame')===AUD.BGM.endgame.fade&&AUD.fadeTo('menu','village')===AUD.FADE.same,'Übergänge: eigene Ausblendzeit je Slot, sonst Tabelle')}
{/* Gegenproben: kaputte Slots werden gemeldet */
  const vm=require('vm'),SRC=rd('audioslots.js');
  const chk=(a,b)=>{const t=SRC.replace(a,b);if(t===SRC)return['(Ersetzung fehlt)'];const c={};vm.createContext(c);vm.runInContext(t+';this.A=AUD',c);return c.A.check()};
  const H="home:B(['audio/bgm/home.opus'],.75,{loopStart:.22,loopEnd:129.5,xf:1.6,fade:1.4})";
  ok(chk(H,"home:B(['audio/bgm/home.opus'],.75,{loopStart:10,loopEnd:12,xf:1.6})").some(e=>/kürzer/.test(e)),'Gegenprobe: Schleife kürzer als die Überblendung');
  ok(chk(H,"home:B(['audio/bgm/home.opus'],.75,{loopEnd:9999})").some(e=>/außerhalb/.test(e)),'Gegenprobe: Schleifenende außerhalb');
  ok(chk(H,"home:B(['audio/bgm/home.opus'],.75,{loopEnd:100,xf:9})").some(e=>/Überblendung/.test(e)),'Gegenprobe: Überblendung zu lang');
  ok(chk(H,"home:B(['audio/bgm/Home Music.mp3'],.75)").some(e=>/Pfad/.test(e)),'Gegenprobe: ungültiger Dateiname');
  ok(chk("theme:fz({m:'menu',syn:'theme',f:'home'})","theme:fz({m:'menu',syn:'theme',f:'gibtsnicht'})").some(e=>/Datei-Slot gibtsnicht/.test(e)),'Gegenprobe: Szene zeigt auf fehlenden Slot');
  ok(chk("defeat:B([],.85)","defeat:B([],.85,{loopEnd:30})").some(e=>/einmaligem/.test(e)),'Gegenprobe: Schleife bei einmaligem Stück')}

/* ---- Zuordnung ---- */
{const sc=o=>AUD.sceneOf(o);
  ok(AUD.bgmSlot('theme')==='home'&&AUD.bgmSlot(sc({view:'vHome'}))==='home'&&AUD.bgmSlot(sc({view:'vTeam'}))==='home','Startbildschirm und Heim: HomescreenMusic');
  ok(AUD.bgmSlot(sc({view:'vMap'}))==='story'&&AUD.bgmSlot('story')==='story','Story-Karte und Story-Szenen: StoryMusic');
  ok(AUD.bgmSlot(sc({view:'vVil'}))==='menu'&&AUD.bgmSlot(sc({view:'vAdv'}))==='menu'&&AUD.bgmSlot(sc({view:'vTower'}))==='menu','übrige Menüs: Stimmungs-Slot wie bisher');
  ok(AUD.bgmSlot('endgame')==='endgame'&&AUD.moodOf('endgame')==='menu','Endgame-Fenster: EndGameBackround (Menü-Stimmung)');
  const ae={view:'vBattle',kind:'tower',music:'boss',bossStage:true,ae:true};
  ok(sc({...ae,bossNow:true})==='aetherboss'&&AUD.moodOf('aetherboss')==='boss','Äther-Boss-Etage im Turm: 1AetherBoss');
  ok(sc({...ae,bossNow:false})==='towerfight','Äther-Etage vor der Bosswelle: Kampfmusik');
  ok(sc({view:'vBattle',kind:'endgame',music:'boss',bossStage:true,bossNow:true,ae:true})==='aetherboss','Endgame-Kampf und Ultra-Boss: 1AetherBoss');
  ok(sc({view:'vBattle',kind:'endgame',music:'boss',bossStage:true,bossNow:false})==='endgame','Endgame-Wellen vor dem Boss: EndGameBackround');
  ok(sc({view:'vBattle',kind:'tower',music:'boss',bossStage:true,bossNow:true})==='boss'&&sc({view:'vBattle',kind:'wb',music:'boss',bossStage:true,bossNow:true})==='boss','andere Bosse: Boss-Musik wie bisher');
  ok(sc({view:'vBattle',kind:'main',music:'final',bossStage:true,bossNow:true})==='final','Finale unverändert');
  ok(sc({view:'vBattle',kind:'endgame',music:'aetherboss',bossStage:true,bossNow:true})==='aetherboss'&&sc({view:'vBattle',kind:'endgame',music:'aetherboss',bossStage:true,bossNow:false})==='endgame','Riss-Boss (§127): Bosswelle mit 1AetherBoss über sd.music, davor Endgame')}

/* ---- Einbindung ---- */
{const G=rd('game.js'),E=rd('endgameview.js'),M=rd('music.js'),AE=rd('aeultra.js'),MT=rd('meta.js');
  ok(/wv\.some\(f=>f&&f\.ae\)/.test(G),'bgm(): Äther-Boss aus der aktuellen Welle (Gegner mit ae)');
  ok(/ae:b\.k/.test(E)&&/ae:b\.k/.test(AE)&&/wv\[0\]\.ae=ab\.k/.test(MT),'alle Äther-Bosse tragen ae (Endgame, Ultra, Turm)');
  ok(/musicOver\('endgame'\)/.test(E),'Endgame-Fenster fordert die Endgame-Musik an');
  ok(/const closeModal=\(\)=>\{AN\.stop\('close'\);\$\('modal'\)\.hidden=true;if\(mScene\)\{mScene='';bgm\(\)\}\}/.test(G)&&/function show\(v\)\{const chg=view!==v;mScene='';/.test(G),'Schließen oder Ansichtswechsel kehrt zur Musik der Ansicht zurück');
  ok(G.indexOf("let mScene=''")<G.indexOf('function bgm()'),'mScene vor bgm() angelegt');
  ok(/function loopCross\(v\)/.test(M)&&/function loopSeek\(v\)\{if\(v\.sk\)return;/.test(M),'Engine: Überblendung am Schleifenpunkt, Rücksprung nur einmal geplant');
  ok(!/new (Map|Set|WeakMap)/.test(M)&&!/new Audio\(\)/.test(M.replace("probe=new Audio()",'').replace("const el=new Audio()",'')),'Engine: kein neuer Zwischenspeicher, keine weiteren Audio-Elemente');
  ok(/kind:'file',slot,once:!!sc\.once,lp,src/.test(M)&&!/loopOf\(/.test(M.slice(M.indexOf('function tick()'),M.indexOf('function startTimer'))),'Schleife einmal je Stimme berechnet, nicht im Takt')}

/* ---- Leitplanken (gegen efef960, Stand vor diesem Patch) ---- */
{const git=a=>{try{return cp.execSync('git '+a,{cwd:ROOT,encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){return null}};
  const BASE='efef960',has=git('cat-file -t '+BASE);
  if(has&&has.trim()==='commit'){
    const d=git('diff --name-only '+BASE+' -- www/guard.js tests/sim-unabhaengig.js www/roster.js android/app/build.gradle')||'';
    ok(d.trim()==='','guard.js, tests/sim-unabhaengig.js, roster.js und build.gradle unverändert ('+d.trim().replace(/\n/g,', ')+')');
    const g=fs.readFileSync(path.join(ROOT,'android','app','build.gradle'),'utf8');ok(/versionCode 95\b/.test(g)&&/versionName "3\.8\.1"/.test(g),'APK-Version 95 / "3.8.1"');
    const add=(git('diff -U0 '+BASE+' -- www')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).join('\n');
    ok(!/new (Map|Set|WeakMap)/.test(add)&&!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add)&&!/localStorage/.test(add),'kein neuer Zwischenspeicher, kein neues Spielstand-Feld, kein neuer localStorage-Schlüssel')}
  else console.log('HINWEIS: '+BASE+' nicht im Verlauf, Leitplanken nicht geprüft');
  try{const RS=rd('roster.js');ok(/Jin/.test(RS)&&/46/.test(RS),'roster.js enthält Jin')}catch(e){ok(false,'roster.js lesbar')}}

{const h=require('./lib/helfer'),fr=h.ohneFreigabe(['www/audio/bgm/home.opus','www/audio/bgm/story.opus','www/audio/bgm/endgame.opus','www/audio/bgm/aether_boss.opus','www/audio/bgm/x.ogg','www/audio/sfx/home.opus','www/guard.js']);
  ok(h.AUDIO_FREI.length===4&&h.AUDIO_FREI.every(f=>fs.existsSync(path.join(ROOT,f)))&&fr.join()==='www/audio/bgm/x.ogg,www/audio/sfx/home.opus,www/guard.js','Freigabe für ältere Leitplanken-Prüfungen: genau die vier Musikdateien, alles andere fällt weiter auf')}

if(!PORT){console.log('Musik-Tracks (ohne Browser): '+(n-bad)+'/'+n+' Prüfungen bestanden');process.exit(bad?1:0)}

/* ================= Browser ================= */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
  const pg=await (await b.newContext({viewport:{width:360,height:640}})).newPage();const errs=[];
  pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&!/favicon/.test(m.text()))errs.push('console: '+m.text())});
  const bad404=[];pg.on('response',r=>{if(/audio\//.test(r.url())&&r.status()>=400)bad404.push(r.url()+' '+r.status())});
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  await pg.mouse.click(180,320);await pg.waitForTimeout(300);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  const R=await pg.evaluate(async()=>{const o={},w=t=>new Promise(r=>setTimeout(r,t));save.tut=new Proxy({},{get:()=>1});closeModal();
    const until=async(f,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await w(100)}return false};
    show('vHome');await until(()=>Music.state().slot==='home',3000);const p0=Music.state().pos;await w(1200);
    o.home=Music.state();o.homeAdv=o.home.pos-p0;
    show('vMap');await until(()=>Music.state().slot==='story',3000);await w(600);o.story=Music.state();
    save.twr.best=6100;show('vTower');await w(300);o.tower=Music.state().scene;
    EGV.hub();await until(()=>Music.state().slot==='endgame',3000);await w(800);o.eg=Music.state();
    closeModal();await w(200);o.afterClose=Music.state().scene;
    const k=AETH.ROSTER[0].k,el=AETH.ROSTER[0].el;
    const sd=customStage({L:200,lv:200,el,kind:'endgame',title:'Test',boss:true,back:'vTower',music:'boss',n:1,waves:[[{t:k,el,boss:1,ae:k}]]});
    startBattle(sd);await until(()=>Music.state().slot==='aetherboss',4000);await w(800);o.ae=Music.state();
    show('vHome');await until(()=>Music.state().slot==='home',4000);o.back=Music.state();
    return o});
  ok(bad404.length===0,'alle Musikdateien geladen: '+bad404.join(' | '));
  ok(R.home.kind==='file'&&R.home.src==='audio/bgm/home.opus'&&R.home.bad.length===0,'Heim: HomescreenMusic als Datei ('+R.home.kind+' '+R.home.src+')');
  ok(R.homeAdv>.5,'Datei läuft wirklich (Position +'+R.homeAdv.toFixed(2)+' s in 1,2 s)');
  ok(R.story.slot==='story'&&R.story.kind==='file'&&R.story.pos>0,'Story-Karte: StoryMusic läuft');
  ok(R.tower==='tower','Turm-Ansicht: bisherige Turm-Musik');
  ok(R.eg.slot==='endgame'&&R.eg.kind==='file'&&R.eg.pos>0,'Endgame-Fenster: EndGameBackround läuft');
  ok(R.afterClose==='tower','Fenster geschlossen: zurück zur Turm-Musik');
  ok(R.ae.slot==='aetherboss'&&R.ae.kind==='file'&&R.ae.pos>0&&R.ae.mood==='boss','Äther-Boss-Kampf: 1AetherBoss läuft');
  ok(R.back.slot==='home'&&R.back.decks<=2,'zurück ins Heim, höchstens zwei Decks');
  ok(errs.length===0,'keine Fehler: '+errs.slice(0,3).join(' | '));
  await b.close();console.log('Musik-Tracks (mit Browser): '+(n-bad)+'/'+n+' Prüfungen bestanden');process.exit(bad?1:0)})().catch(e=>{console.log('FEHLER: Abbruch',e);process.exit(1)});
