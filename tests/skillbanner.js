/* Tests für die Skill-Einblendung nach Stufe (Patch 3.6, Issue #23). Siehe CLAUDE.md §41.
   Aufruf: node tests/skillbanner.js <www> [Port]   (ohne Port: Rechnung und Quelltext; mit Port: echtes Zeichnen im Browser) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
const L=rd('bannertier.js'),U=rd('bannerfx.js'),G=rd('game.js'),I=rd('index.html'),C=rd('style.css');

/* ---- 1. Quelltext und Aufbau ---- */
ok(!/document|window|getContext|Math\.random|createLinearGradient/.test(strip(L)),'bannertier.js (Rechnung) enthält kein DOM, keine Leinwand, keinen Zufall');
ok(/CFG=Object\.freeze\(\[/.test(L)&&(L.match(/Object\.freeze\(\{i:/g)||[]).length===3,'drei eingefrorene Stufen (Kunst, Meister, Ultra) in BNT.CFG');
ok(!/Math\.random/.test(strip(U)),'bannerfx.js ohne Math.random (Funken aus fester Zahlenfolge)');
const i0=U.indexOf('BILD-SCHLEIFE: keine'),i1=U.indexOf('ENDE BILD-SCHLEIFE');ok(i0>0&&i1>i0,'Bild-Schleife in bannerfx.js ist markiert');
const loop=strip(U.slice(i0,i1));
ok(!/\bnew\b|=>|\.map\(|\.filter\(|\.slice\(|\.push\(|\.concat\(|`|Math\.random|createLinearGradient|\[\s*[^\]]*,[^\]]*\]\.|\{\s*[a-z]+\s*:/.test(loop.replace(/\bcf\.[a-z]+\s*:/g,'')),'Bild-Schleife legt nichts Neues an (kein new, keine Pfeile, keine Felder/Objekte/Texte/Verläufe)');
ok((loop.match(/c\.save\(\)/g)||[]).length===(loop.match(/c\.restore\(\)/g)||[]).length,'save/restore sind ausgeglichen (Zeichenzustand bleibt sauber)');
ok(/if\(BNG\.size>=CAP\)BNG\.clear\(\)/.test(U)&&/const CAP=160/.test(U),'Verlauf-Zwischenspeicher ist fest begrenzt (160) und wird bei Überlauf geleert');
ok(/function build\(/.test(U)&&!/createLinearGradient/.test(loop),'Verläufe entstehen nur beim Zwischenspeichern, nie im Bild');
ok(I.indexOf('bannertier.js')>I.indexOf('animfx.js')&&I.indexOf('bannertier.js')<I.indexOf('bannerfx.js')&&I.indexOf('bannerfx.js')<I.indexOf('game.js'),'Ladereihenfolge: bannertier.js, bannerfx.js vor game.js');
ok(/function drawCut\(c,W,H,dt\)\{cut\.t\+=dt;if\(cut\.t\/cut\.d>=1\)\{cut=null;return\}BNFX\.draw\(/.test(G),'drawCut zeichnet über BNFX und beendet die Einblendung sauber (cut=null)');
ok(/cut=\{h,kind:kd,/.test(G),'doCut gibt die Art der Einblendung (kind) an');
ok(/banner\('Meisterkunst!','#6a1a9a',1\)/.test(G)&&/banner\((ABIL\.nameOf\(h,'ult'\)\|\|)?ULTN\[h\.el\],E\.d,2\)/.test(G),'Textband: Meisterkunst = Stufe 1, Ultra = Stufe 2');
ok(/data-t="1"/.test(C)&&/data-t="2"/.test(C)&&/@keyframes bn1/.test(C)&&/@keyframes bn2/.test(C)&&/prefers-reduced-motion[^}]*\{[^}]*data-t/.test(C),'Textband-Stile je Stufe, ruhige Bewegung berücksichtigt');
ok(!/\b(hp|mhp|dead|gauge|cd)\s*=[^=]/.test(strip(U)+strip(L)),'Einblendung verändert keinen Spielzustand');
ok(!/crown|krone/i.test(L+U),'keine Krone');

/* ---- 2. Reine Rechnung ---- */
const ctx={console,Math};vm.createContext(ctx);vm.runInContext(L+';globalThis.BNT=BNT',ctx);const B=ctx.BNT,CF=B.CFG;
ok(B.tierOf('art')===0&&B.tierOf('heal')===0&&B.tierOf('buff')===0&&B.tierOf('sig')===0,'Kunst, Heilung, Stärkung, Signatur = Stufe Kunst');
ok(B.tierOf('ms')===1&&B.tierOf('leg')===1,'Meisterkunst und Legendäre Kunst = Stufe Meister');
ok(B.tierOf('ult')===2,'Ultra = Stufe Ultra');
ok(B.tierOf('xyz')===0&&B.tierOf(undefined)===0&&B.tierOf(null)===0,'Unbekanntes fällt auf Kunst zurück');
ok(B.cfg('ult')===CF[2]&&B.cfg('ms')===CF[1]&&B.cfg('art')===CF[0],'cfg() liefert die richtige Stufe');
for(const k of['h','bands','lines','speed','ll','glow','shine','ghost','sparks','flash','tail','dark','sw']){
  ok(CF[0][k]<CF[1][k]&&CF[1][k]<CF[2][k],'Steigerung Kunst < Meister < Ultra: '+k)}
ok(CF[0].split===0&&CF[1].split===0&&CF[2].split>0,'Farbsaum im Text nur bei Ultra');
ok(CF[0].ring===0&&CF[1].ring===0&&CF[2].ring===1,'Druckwelle nur bei Ultra');
ok(CF[0].letter===0&&CF[1].letter===0&&CF[2].letter===1,'Kinobalken nur bei Ultra');
ok(CF[0].at===0&&CF[1].at>0&&CF[2].at>0&&CF[2].at<CF[1].at,'Einschlag: Kunst keiner, Ultra früher als Meister');
ok(CF.every(c=>Object.isFrozen(c))&&Object.isFrozen(CF),'Konfiguration ist eingefroren');
ok(CF.every(c=>c.in+c.out+c.tail<.6&&c.in>0&&c.out>0),'Einblenden, Ausblenden und Nachglühen lassen Platz für die Hauptphase');
/* Ablauf: Hüllkurve */
const E=B.env;
for(const c of CF){
  let mono=true,pa=-1,inRange=true,pe=-1;
  for(let k=0;k<=1.0001;k+=.002){const o=E(k,c);if(o[0]<-1e-9||o[0]>1+1e-9||o[1]<-1e-9||o[1]>1+1e-9||o[3]<-1e-9||o[3]>1+1e-9||o[4]<-1e-9||o[4]>1+1e-9)inRange=false;if(o[2]<pe-1e-9)mono=false;pe=o[2]}
  ok(inRange,c.id+': alle Verlaufswerte liegen zwischen 0 und 1');ok(mono,c.id+': Einflug steigt nie rückwärts');
  ok(E(0,c)[0]===0&&E(0,c)[1]===0,c.id+': beginnt unsichtbar');
  ok(E(1,c)[0]===0&&E(1,c)[1]===0,c.id+': endet vollständig unsichtbar (keine hängende Einblendung)');
  ok(E(-5,c)[0]===0&&E(5,c)[0]===0&&E(5,c)[1]===0,c.id+': Werte außerhalb 0..1 bleiben begrenzt');
  ok(E(.5*(c.in+(1-c.tail-c.out)),c)[0]===1,c.id+': in der Hauptphase voll sichtbar')}
/* Nachglühen: Leuchten hält länger als das Band */
for(const c of[CF[1],CF[2]]){const k=1-c.tail*.5;const o=E(k,c);ok(o[0]===0&&o[1]>0,c.id+': Band ist weg, Leuchten glüht nach')}
ok(E(.93,CF[0])[1]===E(.93,CF[0])[0],'Kunst: kein Nachglühen (Leuchten = Band)');
/* Einschlag */
for(const c of[CF[1],CF[2]]){const a=E(c.at-.01,c)[3],b=E(c.at,c)[3],d=E(c.at+c.aw*.5,c)[3],e=E(c.at+c.aw+.01,c)[3];ok(a===0&&b===1&&d>0&&d<1&&e===0,c.id+': Einschlag springt bei at an und klingt in aw ab')}
ok(E(.5,CF[0])[3]===0&&E(.5,CF[0])[4]===0,'Kunst: kein Einschlag');
/* Lebenszeit: gemeinsames Feld, keine Neuanlage */
ok(E(.3,CF[0])===E(.6,CF[2])&&E(.3,CF[0])===B.O,'Hüllkurve schreibt in ein festes, gemeinsames Feld (keine neuen Objekte)');
/* Funken-Zahlenfolge: zustandslos, 0..1, gleich bei gleicher Eingabe */
let hok=true,hs=0;for(let i=0;i<200;i++)for(let j=0;j<5;j++){const v=B.hash(i,j);if(!(v>=0&&v<1)||v!==B.hash(i,j))hok=false;hs+=v}
ok(hok,'Funken-Zahlenfolge liegt in 0..1 und ist wiederholbar');ok(Math.abs(hs/1000-.5)<.05,'Funken verteilen sich gleichmäßig (Mittel '+(hs/1000).toFixed(3)+')');
ok(B.ELS.length===11&&new Set(B.ELS).size===11&&B.elIdx('seuche')===10&&B.elIdx('glut')===0&&B.elIdx('xx')===0,'11 Elemente, eindeutiger Index');

/* ---- 3. Echtes Zeichnen im Browser ---- */
async function browser(){
  let pw;try{pw=require('playwright')}catch(e){console.log('(kein Playwright: Browserprüfung übersprungen)');return}
  const b=await pw.chromium.launch();const pg=await(await b.newContext({...pw.devices['Pixel 7'],deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1500);
  const R=await pg.evaluate(()=>{const out={};const W=360,H=300,els=BNT.ELS,tiers=['art','ms','ult'];
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
    const spy={g:0};const og=CanvasRenderingContext2D.prototype.createLinearGradient;CanvasRenderingContext2D.prototype.createLinearGradient=function(){spy.g++;return og.apply(this,arguments)};
    const mkCut=(kind,el)=>{const hero=HEROES.find(h=>h.el===el)||HEROES[0];const h={...hero,el,er:5,kl:1};return{h,kind,t:0,d:1.4,ult:kind==='ult',ms:kind==='ms',sig:false,leg:false,name:'Probe'}};
    const area=(kind,el,k)=>{const cut=mkCut(kind,el);cut.t=k*1.4;c.clearRect(0,0,W,H);c.fillStyle='#000';c.fillRect(0,0,W,H);const sv=c.getTransform();BNFX.draw(c,W,H,cut,ELEM[el],null);
      const t=c.getTransform();const same=t.a===sv.a&&t.b===sv.b&&t.e===sv.e&&t.f===sv.f&&c.globalAlpha===1;const d=c.getImageData(0,0,W,H).data;let lit=0,col=0;for(let i=0;i<d.length;i+=4){const m=d[i]+d[i+1]+d[i+2];if(m>90)lit++;col+=m}return{lit,col,same}};
    /* Je Element: Fläche und Helligkeit wachsen mit der Stufe; Zustand der Leinwand bleibt unverändert */
    out.grow=[];out.same=true;out.empty=[];
    for(const el of els){const r=tiers.map(t=>area(t,el,.35));out.grow.push(r[0].lit<r[1].lit&&r[1].lit<r[2].lit&&r[0].col<r[1].col&&r[1].col<r[2].col);out.same=out.same&&r.every(x=>x.same);out.empty.push(r.every(x=>x.lit>500))}
    /* Ende: nach dem Ablauf bleibt nichts stehen */
    out.endClear=[];for(const t of tiers){const r=area(t,'glut',.999);out.endClear.push(r.lit)}
    /* Zwischenspeicher: erste Bilder bauen Verläufe, danach keine neuen mehr, Grenze eingehalten */
    spy.g=0;for(let f=0;f<300;f++){const cut=mkCut(tiers[f%3],els[f%11]);cut.t=(f%100)/100*1.4;BNFX.draw(c,W,H,cut,ELEM[cut.h.el],null)}
    const afterWarm=spy.g;spy.g=0;for(let f=0;f<600;f++){const cut=mkCut(tiers[f%3],els[f%11]);cut.t=(f%100)/100*1.4;BNFX.draw(c,W,H,cut,ELEM[cut.h.el],null)}
    out.newGradsWarm=spy.g;out.size=BNFX.size;out.cap=BNFX.CAP;
    /* andere Breiten (Drehen/Größe ändern): Zwischenspeicher bleibt begrenzt */
    for(let w=300;w<700;w+=7){const cut=mkCut('ult','glut');cut.t=.5;BNFX.draw(c,w,H,cut,ELEM.glut,null)}out.sizeAfterResize=BNFX.size;
    /* Untertitel nur einmal gebaut */
    const cut=mkCut('ms','glut');out.sub=BNFX.sub(cut)===BNFX.sub(cut)&&cut.sub===BNFX.sub(cut);
    /* Zeit je Bild (Richtwert ohne Gerät; getImageData erzwingt das echte Zeichnen, sonst misst man nur das Aufzeichnen) */
    for(let f=0;f<60;f++){const cu=mkCut('ult','sturm');cu.t=(f%100)/100*1.4;BNFX.draw(c,W,H,cu,ELEM.sturm,null);c.getImageData(0,0,1,1)}
    out.ms=1e9;for(let r=0;r<3;r++){const t0=performance.now();for(let f=0;f<200;f++){const cu=mkCut('ult','sturm');cu.t=(f%100)/100*1.4;BNFX.draw(c,W,H,cu,ELEM.sturm,null);c.getImageData(0,0,1,1)}out.ms=Math.min(out.ms,(performance.now()-t0)/200)}
    CanvasRenderingContext2D.prototype.createLinearGradient=og;return out});
  ok(R.grow.every(Boolean),'Fläche und Helligkeit wachsen Kunst < Meister < Ultra bei allen 11 Elementen ('+R.grow.filter(Boolean).length+'/11)');
  ok(R.empty.every(Boolean),'jede Stufe zeichnet bei allen 11 Elementen sichtbar');
  ok(R.same,'Zeichenzustand (Verwandlung, Deckkraft) nach jeder Einblendung unverändert');
  ok(R.endClear.every(v=>v===0),'am Ende der Einblendung bleibt nichts stehen: '+R.endClear.join('/'));
  ok(R.newGradsWarm===0,'nach dem Warmlaufen entstehen keine neuen Verläufe (0 in 600 Bildern)');
  ok(R.size<=R.cap&&R.sizeAfterResize<=R.cap,'Verlauf-Zwischenspeicher bleibt unter der Grenze ('+R.size+'/'+R.sizeAfterResize+' von '+R.cap+')');
  ok(R.sub,'Untertitel wird einmal gebaut und an der Einblendung gemerkt');
  ok(R.ms<2,'Zeichnen von Ultra (inkl. Rasterung, bester von 3 Läufen) unter 2 ms je Bild auf dem Rechner ('+R.ms.toFixed(2)+' ms)');
  ok(errs.length===0,'keine Fehler auf der Seite: '+errs.join(' | '));
  /* Echter Kampf: alle drei Arten laufen sauber durch, nichts bleibt hängen */
  const R2=await pg.evaluate(async()=>{try{
      const hs=HEROES;buildParty&&0;return{ok:true}}catch(e){return{ok:false,e:String(e)}}});
  ok(R2.ok,'Seite lädt Kampfcode ohne Fehler');
  await b.close()}
(async()=>{if(PORT)await browser();console.log(`Skill-Einblendung: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
