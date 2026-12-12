/* tests/dorf.js <www> [Port]
   Aetherdorf (Patch 0.15): 5 Gebäude-Bilder, Animationstakt der Sheets, Anordnung (Abstände, Ränder, Tiefenfolge),
   Treffer, Trennung Logik/Zeichnen, Speicher. Ohne Port nur Node; mit Port zusätzlich echte Ansicht im Browser (Playwright). */
const fs=require('fs'),path=require('path'),vm=require('vm');
const WWW=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
let ok=0,bad=0;const T=(c,m)=>{if(c)ok++;else{bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(WWW,f),'utf8');

/* WebP-Maße aus dem Dateikopf (VP8L verlustfrei, VP8X erweitert, VP8 verlustbehaftet) */
function webpSize(buf){if(buf.toString('ascii',0,4)!=='RIFF'||buf.toString('ascii',8,12)!=='WEBP')return null;const ch=buf.toString('ascii',12,16);
  if(ch==='VP8L'){const b=buf.readUInt32LE(21);return{w:(b&0x3fff)+1,h:((b>>14)&0x3fff)+1}}
  if(ch==='VP8X')return{w:1+buf.readUIntLE(24,3),h:1+buf.readUIntLE(27,3)};
  if(ch==='VP8 ')return{w:buf.readUInt16LE(26)&0x3fff,h:buf.readUInt16LE(28)&0x3fff};return null}

const ctx={console};vm.createContext(ctx);vm.runInContext(src('village.js')+';this.VIL=VIL',ctx);const VIL=ctx.VIL;
const C=VIL.CFG;

/* 1. Genau 5 Gebäude, passend zu den Spiel-Gebäuden */
const bkeys=[...src('data.js').match(/const BUILD=\[[\s\S]*?\];/)[0].matchAll(/k:'(\w+)'/g)].map(m=>m[1]);
T(VIL.SLOTS.length===5,'genau 5 Gebäude');
T(JSON.stringify(VIL.SLOTS.map(s=>s.k).sort())===JSON.stringify([...bkeys].sort()),'Plätze = BUILD-Schlüssel: '+bkeys);
T(new Set(VIL.SLOTS.map(s=>s.a)).size===5,'jedes Bild nur einmal');
T(Object.keys(VIL.ASSETS).length===5,'genau 5 Bilder eingebunden');
T(Object.isFrozen(VIL.SLOTS)&&VIL.SLOTS.every(Object.isFrozen)&&Object.values(VIL.ASSETS).every(Object.isFrozen),'Daten eingefroren');

/* 2. Bilder: Datei vorhanden, WebP, Maße = Einzelbild × Bildzahl, Fußpunkt im Bild, Speicherbudget */
let decoded=0;
for(const [k,a] of Object.entries(VIL.ASSETS)){const f=path.join(WWW,a.src);T(fs.existsSync(f),'Datei fehlt: '+a.src);if(!fs.existsSync(f))continue;
  const buf=fs.readFileSync(f),d=webpSize(buf);T(!!d,k+': kein WebP');if(!d)continue;
  T(d.w===a.fw*a.n,`${k}: Breite ${d.w} = ${a.fw}×${a.n}`);T(d.h===a.fh,`${k}: Höhe ${d.h} = ${a.fh}`);
  T(a.ax>0&&a.ax<a.fw&&a.ay===a.fh,k+': Fußpunkt im Bild, unten');T(buf.length<700*1024,k+': Datei < 700 KB ('+buf.length+')');
  T(a.n===1?a.fps===0:a.fps>=4&&a.fps<=12,k+': Bildrate passt');decoded+=d.w*d.h*4}
T(decoded<8*1048576,'alle Bilder entpackt < 8 MB ('+(decoded/1048576).toFixed(1)+' MB)');
T(Object.values(VIL.ASSETS).filter(a=>a.n>1).length===2,'zwei animierte Sheets');

/* 3. Animation: jede Phase kommt vor, Endlosschleife, ruhende Bilder bleiben auf 0 */
for(const [k,a] of Object.entries(VIL.ASSETS)){
  if(a.n<2){T([0,.5,3,99].every(t=>VIL.frame(k,t)===0),k+': ruhend');continue}
  const seen=new Set();let prev=-1,mono=true;for(let i=0;i<a.n*4;i++){const t=(i+.5)/(a.fps*4),f=VIL.frame(k,t);seen.add(f);if(f<prev)mono=false;prev=f}
  T(seen.size===a.n,k+': alle '+a.n+' Bilder kommen vor');T(mono,k+': innerhalb eines Umlaufs aufsteigend');
  T(VIL.frame(k,a.n/a.fps+.01)===0&&VIL.frame(k,7*a.n/a.fps+.01)===0,k+': Schleife beginnt wieder bei 0');
  T(VIL.frame(k,1e6)>=0&&VIL.frame(k,1e6)<a.n,k+': große Zeit bleibt im Bereich')}
T(VIL.frame('schmiede',-1)===0&&VIL.frame('schmiede',NaN)===0&&VIL.frame('gibtsnicht',1)===0,'ungültige Eingaben → Bild 0');

/* 4. Anordnung im Entwurfsraum: Abstände, Platz, Ränder, Tiefenfolge, Zonen */
const ck=VIL.check();
T(ck.minGap>=C.gap,'Mindestabstand Grundflächen '+ck.minGap.toFixed(1)+' ≥ '+C.gap);
T(ck.plazaGap>=12,'Platz frei von Grundflächen ('+ck.plazaGap.toFixed(1)+')');
T(ck.inside,'alle Gebäude im Entwurfsraum');T(ck.labelsInside,'Beschriftungen im Entwurfsraum');T(ck.sorted,'Tiefenfolge nach Fußpunkt');
for(let i=0;i<5;i++)for(let j=i+1;j<5;j++){const p=VIL.RECT[i],q=VIL.RECT[j];if(VIL.overlap(p,q,0)){const a=VIL.ORDER.indexOf(i),b=VIL.ORDER.indexOf(j),front=VIL.SLOTS[i].y>VIL.SLOTS[j].y?a:b,back=front===a?b:a;
  T(front>back,`überlappende Bilder ${VIL.SLOTS[i].k}/${VIL.SLOTS[j].k}: vorderes zuletzt`)}}
const zones=VIL.SLOTS.reduce((m,s)=>(m[s.zone]=(m[s.zone]||0)+1,m),{});
T(zones.kern===1&&zones.handwerk>=1&&zones.rand>=1,'Zonen: ein Dorfkern, Handwerk, Randlage '+JSON.stringify(zones));
const kern=VIL.SLOTS.find(s=>s.zone==='kern'),edge=s=>Math.min(s.x-s.w/2,C.DW-(s.x+s.w/2),C.DH-s.y);
T(VIL.SLOTS.every(s=>Math.abs(kern.x-VIL.PLAZA.x)<=Math.abs(s.x-VIL.PLAZA.x)),'Dorfkern steht in der Achse des Platzes');
T(kern.y<VIL.PLAZA.y,'Dorfkern hinter dem Platz');
T(VIL.SLOTS.find(s=>s.k==='forge').zone==='handwerk','Schmiede (Rauch) im Handwerk');
T(VIL.SLOTS.filter(s=>s.zone==='rand').every(s=>edge(s)<edge(kern)&&edge(s)<=70),'Randlage nah am Rand, freier als der Kern');
const pl={x:VIL.PLAZA.x-VIL.PLAZA.rx,y:VIL.PLAZA.y-VIL.PLAZA.ry,w:VIL.PLAZA.rx*2,h:VIL.PLAZA.ry*2};
T(VIL.TREES.length>=8,'Bäume vorhanden ('+VIL.TREES.length+')');
T(VIL.TREES.every(t=>{const r={x:t[0]-12*t[2],y:t[1]-46*t[2],w:24*t[2],h:48*t[2]};return!VIL.RECT.some(q=>VIL.overlap(r,q,0))&&!VIL.overlap(r,pl,0)}),'Bäume verdecken kein Gebäude und nicht den Platz');
T(VIL.PATHS.length===5&&VIL.PATHS.every((p,i)=>p[4]===VIL.SLOTS[i].x),'ein Weg zu jedem Gebäude');

/* 5. Einpassen in echte Bildschirme: nichts abgeschnitten, Hinweiszeile frei, Ergebnis wiederverwendet */
const L=VIL.newLayout();
for(const [W,H] of [[320,400],[360,462],[412,682],[412,860],[560,522],[800,1200],[1280,700]]){const R=VIL.layout(W,H,L);T(R===L,'Ergebnis wird wiederverwendet');
  T(R.s<=C.maxS+1e-9&&R.s>0,`${W}×${H}: Maßstab ${R.s.toFixed(2)}`);
  T(R.r.every(o=>o.x>=-.5&&o.x+o.w<=W+.5&&o.y>=C.top-.5&&o.y+o.h<=H+.5),`${W}×${H}: alle Gebäude sichtbar, Hinweiszeile frei`);
  T(R.r.every(o=>o.ly+4<=H),`${W}×${H}: Beschriftungen sichtbar`);
  /* Treffer: Mitte des unteren Bildteils jedes Gebäudes liefert genau dieses Gebäude */
  VIL.SLOTS.forEach((s,i)=>{const o=R.r[i];T(VIL.hit(R,o.fx,o.fy-o.h*.25)===s.k,`${W}×${H}: Treffer ${s.k}`)});
  const P=VIL.toScreen(R,VIL.PLAZA.x,VIL.PLAZA.y,[0,0]);T(VIL.hit(R,P[0],P[1])===null,`${W}×${H}: Dorfplatz ist kein Gebäude`)}
{const R1=VIL.layout(412,682,L),s1=R1.s;R1.s=-1;VIL.layout(412,682,L);T(L.s===-1,'gleiche Größe → keine Neuberechnung');L.W=0;VIL.layout(412,682,L);T(L.s===s1,'neue Größe → neu gerechnet')}

/* 6. Quelltext: Logik ohne DOM/Zufall/Spielstand, Zeichenschleife ohne neue Objekte, Einbindung */
const nc=t=>t.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"`])\/\/.*$/gm,'$1'),vs=nc(src('village.js')),fx=nc(src('villagefx.js')),html=src('index.html'),meta=src('meta.js'),guard=src('guard.js');
T(!/document|window|Math\.random|\bsave\b|localStorage/.test(vs),'village.js: kein DOM, kein Zufall, kein Spielstand');
T(!/\bsave(\.[\w$]+|\[[^\]]+\])+\s*(=[^=]|\+=|-=|\+\+|--)/.test(fx)&&!/(^|[^.\w])store\(\)/.test(fx),'villagefx.js verändert keinen Spielstand');
const body=fx.slice(fx.indexOf('function draw(cv,c)'),fx.indexOf('const VILP'));
T(body.length>500,'Zeichenfunktion gefunden');
T(!/\bnew\s|\.push\(|\.map\(|\.filter\(|\.slice\(|=>|Math\.random|document\./.test(body),'Bild-Schleife: keine neuen Objekte, kein DOM, kein Zufall');
T((body.match(/createRadialGradient|createLinearGradient/g)||[]).length===1&&/if\(vs!==vigSig\)\{[^}]*createRadialGradient/.test(body),'Verlauf nur bei Größenwechsel neu');
T(/if\(sig!==bgSig\|\|!VBG\.get\('bg'\)\)\{buildBg/.test(body),'Hintergrund nur bei Änderung neu');
const pos=f=>html.indexOf(`<script src="${f}"></script>`);
T(pos('village.js')>pos('tower.js')&&pos('village.js')<pos('draw.js'),'village.js nach tower.js, vor draw.js');
T(pos('villagefx.js')>pos('draw.js')&&pos('villagefx.js')<pos('meta.js')&&pos('villagefx.js')<pos('guard.js'),'villagefx.js nach draw.js, vor meta.js und guard.js');
T(/function drawVil\(\)\{if\(typeof VILFX!=='undefined'\)VILFX\.draw\(vcv,vctx\)\}/.test(meta)&&!/VPOS/.test(meta),'drawVil nutzt VILFX, alte Positionen entfernt');
T(/VILFX\.hitAt\(/.test(meta)&&/VILFX\.warm\(\)/.test(meta),'Tippen und Vorladen über VILFX');
T(/\['Dorf-Gebäude',\(\)=>VILFX\.IMG,\d+(\.\d+)?,5\]/.test(guard)&&/\['Dorf-Hintergrund',\(\)=>VILFX\.VBG,\d+(\.\d+)?,2\]/.test(guard),'Zwischenspeicher in guard.js angemeldet');

async function browser(){let pw;try{pw=require('playwright')}catch(e){console.log('Playwright fehlt, Browser-Teil übersprungen');return}
  const b=await pw.chromium.launch(),pg=await b.newPage({viewport:{width:412,height:860}}),errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  const close=()=>pg.evaluate(()=>{try{if(story)endStory()}catch(e){}for(let i=0;i<4;i++)try{closeModal()}catch(e){}});
  await pg.evaluate(()=>{save.seen=save.seen||{};save.seen.intro=1;save.tut=save.tut||{};save.tut.vil=1});await close();
  await pg.evaluate(()=>show('vVil'));
  const rdy=await pg.waitForFunction(()=>VILFX.ready(),null,{timeout:10000}).then(()=>true,()=>false);T(rdy,'Browser: alle 5 Bilder geladen');
  await pg.waitForTimeout(2500);await close();await pg.waitForTimeout(500);
  const r=await pg.evaluate(()=>{const s0=VILFX.stats(),c=vcv.getContext('2d'),t0=time,fr=new Set();
    for(let i=0;i<300;i++){time=t0+i/30;VILFX.draw(vcv,c);fr.add(VIL.frame('schmiede',time))}
    const s1=VILFX.stats(),g=GUARD.defs.find(d=>d.name==='Dorf-Gebäude'),h=GUARD.defs.find(d=>d.name==='Dorf-Hintergrund');GUARD.measure();
    return{s0,s1,frames:fr.size,g:g&&{n:g.map.size},h:h&&{n:h.map.size},L:{W:VILFX.L.W,H:VILFX.L.H,s:VILFX.L.s},cw:vcv.getBoundingClientRect().width}});
  T(r.s1.imgs===5&&r.s1.failed===0,'Browser: 5 Bilder im Speicher, keine Fehler');
  T(r.s1.bg===r.s0.bg,'Browser: 300 Bilder ohne neuen Hintergrund ('+r.s0.bg+'→'+r.s1.bg+')');
  T(r.s1.bgs<=2,'Browser: höchstens 2 Hintergrund-Leinwände');T(r.s1.fallback===r.s0.fallback,'Browser: kein Ersatzbild mehr nach dem Laden');
  T(r.frames===12,'Browser: Schmiede durchläuft alle 12 Bilder');
  T(r.s1.readyChecks-r.s0.readyChecks<=21,'Browser: Bereitschaft höchstens 2× pro Sekunde geprüft ('+(r.s1.readyChecks-r.s0.readyChecks)+')');
  T(r.g&&r.g.n===5&&r.h&&r.h.n<=2,'Browser: guard kennt Dorf-Gebäude und -Hintergrund');
  T(Math.abs(r.L.W-r.cw)<1,'Browser: Anordnung passt zur Leinwand');
  /* Tippen auf jedes Gebäude öffnet das richtige Fenster */
  for(const k of ['vault','tower','forge','mine','hall']){
    const p=await pg.evaluate(k=>{const i=VIL.SLOTS.findIndex(s=>s.k===k),o=VILFX.L.r[i],rc=vcv.getBoundingClientRect();return{x:rc.left+o.fx,y:rc.top+o.fy-o.h*.3,n:BUILD.find(b=>b.k===k).n}},k);
    await pg.mouse.click(p.x,p.y);await pg.waitForTimeout(250);
    const h2=await pg.evaluate(()=>{const e=document.querySelector('#sheet h2');return e&&e.offsetParent!==null?e.textContent:''});
    T(h2===p.n,`Browser: Tippen auf ${k} öffnet „${p.n}“ (${h2})`);await close();await pg.waitForTimeout(150)}
  /* Ansicht verlassen und wieder öffnen: keine weiteren Bilder, Speicher gleich */
  await pg.evaluate(()=>{show('vHome');show('vVil')});await pg.waitForTimeout(600);
  const s2=await pg.evaluate(()=>VILFX.stats());T(s2.imgs===5&&s2.loads===5,'Browser: Wiederöffnen lädt nichts neu');
  T(errs.length===0,'Browser: keine Seitenfehler '+errs.join(' | '));await b.close()}
(async()=>{if(PORT)await browser();console.log(`${ok+bad} Prüfungen, ${bad} Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})();
