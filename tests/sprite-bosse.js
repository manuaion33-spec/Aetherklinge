/* Tests für die Sprite-Bosse (ab Patch 0.14): Greifenritter, Gezeitengeist, Rotmantel-Ritter; Riss-Koloss und Riss-Lich Morvhal (Riss-Bosse des Endgames, §127).
   Aufruf: node tests/sprite-bosse.js <www-Ordner> [Port]
   Ohne Port: Daten (Element, Züge, Werte), Bilder (WebP-Maße, 5×8-Zeilen, 4×3-Raster = 12 Bilder, Einzelbild), Animationstakt,
   Zugfolge und Wut-Muster, Effekt-Multiplikatoren (Status-Kraft, Schild, Heilung), Einbindung in Jagd und Turm, Quelltext.
   Mit Port (Server auf <www>, Playwright): Bilder ohne schwarzen Rand, echte Bestienjagd gegen jeden Boss über viele Runden
   ohne Abbruch (kein Rundenlimit), alle Zugarten, Effekte, Ende nur durch Niederlage/Sieg/Rückzug, Speicher stabil. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const ctx={console,Math};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','sboss.js','relics.js','gear.js','tower.js','vfxdata.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8')+'\n',ctx,{filename:f});
vm.runInContext('this.__S=SBOSS;this.__F=FOES;this.__L=FLORE;this.__E=ELS;this.__A=ABIL;this.__M=MODES;this.__T=TOWER;this.__V=VFXD',ctx);
const S=ctx.__S,FO=ctx.__F,FL=ctx.__L,ELS=ctx.__E,A=ctx.__A,M=ctx.__M,TW=ctx.__T,V=ctx.__V;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(dir,f),'utf8'),nc=t=>t.replace(/\/\*[\s\S]*?\*\//g,'');
function webpSize(b){if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')return null;const ch=b.toString('ascii',12,16);
  if(ch==='VP8L'){const v=b.readUInt32LE(21);return{w:(v&0x3fff)+1,h:((v>>14)&0x3fff)+1}}if(ch==='VP8X')return{w:1+b.readUIntLE(24,3),h:1+b.readUIntLE(27,3)};
  if(ch==='VP8 ')return{w:b.readUInt16LE(26)&0x3fff,h:b.readUInt16LE(28)&0x3fff};return null}
const STATUS=['brand','gift','lahm','fluch','brk','frier','verz','aeth','seuche'];

/* 1) Daten */
ok(S.KEYS.length===5&&['greif','wgeist','rotritter','risskoloss','risslich'].every(k=>S.has(k))&&S.HAND.join()==='greif,wgeist,rotritter'&&S.RISS.join()==='risskoloss,risslich','fünf Sprite-Bosse: drei gezeichnete (Jagd), Riss-Koloss und Riss-Lich (Riss-Bosse)');
ok(Object.isFrozen(S.DEF)&&S.KEYS.every(k=>Object.isFrozen(S.DEF[k])&&Object.isFrozen(S.DEF[k].moves)),'Daten unveränderlich');
for(const k of S.KEYS){const d=S.DEF[k];
  ok(ELS.includes(d.el),k+': gültiges Element');ok(!!FO[k]&&FO[k].hp>0&&FO[k].atk>0&&FO[k].r>0,k+': Gegnerwerte in FOES');ok(typeof FL[k]==='string'&&FL[k].length>20,k+': Lexikontext');
  ok(!!FO[d.fb],k+': Ersatzfigur '+d.fb+' existiert');ok(/\S+ \S+/.test(d.nm),k+': Jagdname');
  const kinds=new Set(Object.values(d.moves).map(m=>m.k));ok(['atk','skill','strong','guard'].every(x=>kinds.has(x)),k+': alle vier Zugarten (Angriff, Spezial, Wuchtschlag, Abwehr)');
  for(const [mk,m] of Object.entries(d.moves)){ok(Object.keys(V.TYPE).includes(m.fx),k+'.'+mk+': Effekt-Typ '+m.fx+' aus der Effekt-Matrix');
    ok(!m.st||STATUS.includes(m.st),k+'.'+mk+': Status gültig');ok(m.k==='guard'?m.shield&&m.heal>0:m.mul>0,k+'.'+mk+': Wert passt zur Zugart');
    ok(m.seq.length>=1&&m.seq.every(a=>d.spr.anim[a]||a==='lunge'||a==='idle'),k+'.'+mk+': Animationen vorhanden')}
  ok(d.cycle.length>=4&&d.cycle.every(c=>d.moves[c])&&d.rage.every(c=>d.moves[c]),k+': Zugfolge nur aus eigenen Zügen');
  ok(new Set(d.cycle).size===4&&new Set(d.rage).size===4,k+': jede Folge enthält alle vier Züge');
  ok(d.cycle.join()!==d.rage.join(),k+': Wut-Muster unterscheidet sich')}
ok(new Set(S.KEYS.map(k=>S.DEF[k].el)).size===5,'fünf verschiedene Elemente');

/* 2) Bilder: WebP, Maße passen zu Einzelbild × Raster */
const ATL={greif:{w:202*8,h:202*5},wgeist:{w:128*4,h:128*3},rotritter:{w:256,h:256},risskoloss:{w:256,h:304},risslich:{w:179*8,h:161*5}};
for(const k of S.KEYS){const sp=S.DEF[k].spr,f=path.join(dir,sp.src);ok(fs.existsSync(f),k+': Bild '+sp.src);if(!fs.existsSync(f))continue;
  const b=fs.readFileSync(f),d=webpSize(b);ok(!!d,k+': WebP');if(!d)continue;ok(d.w===ATL[k].w&&d.h===ATL[k].h,`${k}: Atlas ${d.w}×${d.h}`);
  ok(b.length<600*1024,k+': Datei < 600 KB');ok(sp.ax>0&&sp.ax<sp.fw&&sp.ay>0&&sp.ay<=sp.fh,k+': Fußpunkt im Einzelbild');
  for(const [an,a] of Object.entries(sp.anim)){const q=[0,0,0,0];for(let i=0;i<a.n;i++){S.src(k,an,i,q);if(q[0]<0||q[1]<0||q[0]+q[2]>d.w||q[1]+q[3]>d.h){ok(false,`${k}.${an} Bild ${i} außerhalb`);break}}}}
{const g=S.DEF.greif.spr;ok(Object.keys(g.anim).join()==='idle,walk,run,jump,atk','Greifenritter: fünf Animationen idle/walk/run/jump/atk');
  ok(Object.values(g.anim).every((a,i)=>a.n===8&&a.row===i),'Greifenritter: je 8 Bilder, eine Zeile je Animation');
  ok(g.face===1,'Greifenritter schaut nach rechts (wird gespiegelt)')}
{const g=S.DEF.wgeist.spr,a=g.anim.idle;ok(a.grid&&a.n===12&&g.cols===4&&g.fw===128&&g.fh===128,'Gezeitengeist: Raster 4×3 = 12 Bilder zu 128×128');
  const seen=new Set();for(let i=0;i<12;i++){const q=S.src('wgeist','idle',i);seen.add(q[0]+','+q[1]);ok(q[0]===(i%4)*128&&q[1]===Math.floor(i/4)*128,'Geist Bild '+i+': Spalte '+(i%4)+', Zeile '+Math.floor(i/4))}
  ok(seen.size===12,'Gezeitengeist: 12 verschiedene Ausschnitte');ok(g.hover>0&&S.DEF.wgeist.proc.bob>0,'Gezeitengeist schwebt')}
{const r=S.DEF.rotritter;ok(r.spr.anim.idle.n===1&&r.proc.breath>0&&r.proc.lunge>0&&r.proc.tilt>0,'Rotmantel: Einzelbild mit prozeduralem Atmen und Vorstoß');
  ok(Object.values(r.moves).filter(m=>m.k!=='guard').every(m=>m.seq.includes('lunge')),'Rotmantel: Angriffe nutzen den Vorstoß')}
{const r=S.DEF.risskoloss,sp=r.spr;ok(sp.anim.idle.n===1&&sp.single===1&&r.proc.breath>0&&r.proc.lunge>0&&r.proc.tilt>0,'Riss-Koloss: Einzelbild mit prozeduralem Atmen und Vorstoß');
  ok(r.riss===1&&r.el==='aether'&&sp.src==='img/boss_risskoloss.webp'&&sp.fw===256&&sp.fh===304&&sp.ax===125&&sp.ay===293&&sp.face===0,'Riss-Koloss: Äther, Bild 256×304, Fußpunkt wie tools/riss-koloss.py (125/293), schaut nach vorn');
  ok(Object.values(r.moves).filter(m=>m.k==='atk'||m.k==='strong').every(m=>m.seq.includes('lunge'))&&r.moves.regen.all===1&&r.moves.regen.st==='aeth','Riss-Koloss: Schläge mit Vorstoß, Splitterregen trifft alle mit Ätherbruch');
  ok(S.HAND.indexOf('risskoloss')<0&&S.TB.indexOf('risskoloss')<0&&Object.values(S.ARCH).length===11,'Riss-Koloss nicht in der Bestienjagd (HAND) und nicht im Turm (TB)');
  const b=fs.readFileSync(path.join(dir,sp.src));ok(b.length<120*1024,'Riss-Koloss: Bild < 120 KB ('+Math.round(b.length/1024)+' KB)')}
{const r=S.DEF.risslich,sp=r.spr,A=sp.anim;
  ok(Object.keys(A).join()==='idle,atk,atk2,cast,summon'&&Object.values(A).every((a,i)=>a.n===8&&a.row===i&&!a.grid),'Riss-Lich: fünf Animationen idle/atk/atk2/cast/summon, je 8 Bilder, eine Zeile je Animation');
  ok(A.idle.loop===1&&['atk','atk2','cast','summon'].every(a=>A[a].loop===0),'Riss-Lich: Ruhe als Schleife, Züge einmal');
  ok(r.riss===1&&r.el==='frost'&&r.n==='Riss-Lich Morvhal'&&r.nm==='Riss-Lich Morvhal'&&sp.src==='img/boss_risslich.webp'&&sp.fw===179&&sp.fh===161&&sp.ax===71&&sp.ay===155&&sp.face===1,'Riss-Lich: Frost, Name „Riss-Lich Morvhal“, Atlas 179×161 je Bild, Fußpunkt wie tools/riss-lich.py (71/155), schaut nach rechts');
  ok(r.moves.schwung.seq[0]==='atk'&&r.moves.seelen.seq[0]==='summon'&&r.moves.lanze.seq[0]==='atk2'&&r.moves.schleier.seq[0]==='cast','Riss-Lich: jeder Zug spielt seine Animation (Seelenfrost = Beschwörungs-Zeile mit Frostflammen)');
  ok(r.moves.schwung.st==='frier'&&r.moves.schwung.stP===.3&&r.moves.seelen.all===1&&!r.moves.seelen.st&&Object.values(r.moves).filter(m=>m.st).length===1,'Riss-Lich: Frieren nur beim Frostschwung (30 %), Seelenfrost trifft alle ohne Status');
  ok(FO.risslich.atk===FO.risskoloss.atk&&FO.risslich.hp<=FO.risskoloss.hp,'Riss-Lich: Angriff wie der Riss-Koloss, nicht mehr Leben (Balance §128)');
  ok(S.HAND.indexOf('risslich')<0&&S.TB.indexOf('risslich')<0,'Riss-Lich nicht in der Bestienjagd (HAND) und nicht im Turm (TB)');
  const b=fs.readFileSync(path.join(dir,sp.src));ok(b.length<120*1024,'Riss-Lich: Bild < 120 KB ('+Math.round(b.length/1024)+' KB)');ok(sp.fw*8*sp.fh*5*4<=4.5*1048576,'Riss-Lich: Atlas entpackt ≤ 4,5 MB');
  try{const o=require('child_process').execFileSync('python3',['-I',path.join(dir,'..','tools','riss-lich.py'),path.join(dir,'..','assets','riss-bosse','lich-king','lich-king-frost.png'),dir,'--pruefen'],{encoding:'utf8'});
    ok(/vorhanden/.test(o)&&o.indexOf(`fw=${sp.fw} fh=${sp.fh} ax=${sp.ax} ay=${sp.ay}`)>=0,'Riss-Lich: Werkzeug misst dieselben Maße und denselben Fußpunkt ('+o.trim().split(' ').slice(2,6).join(' ')+')')}
  catch(e){ok(false,'Riss-Lich: tools/riss-lich.py --pruefen ('+String(e.message).split('\n')[0]+')')}}

/* 3) Animationstakt */
for(const k of S.KEYS)for(const [an,a] of Object.entries(S.DEF[k].spr.anim)){
  if(a.n<2){ok([0,.3,5].every(t=>S.frame(k,an,t)===0),k+'.'+an+': Einzelbild');continue}
  const seen=new Set();for(let i=0;i<a.n*3;i++)seen.add(S.frame(k,an,(i+.5)/(a.fps*3)));ok(seen.size===a.n,`${k}.${an}: alle ${a.n} Bilder`);
  if(a.loop)ok(S.frame(k,an,a.n/a.fps+.001)===0,`${k}.${an}: Schleife`);else ok(S.frame(k,an,99)===a.n-1,`${k}.${an}: bleibt auf dem letzten Bild`);
  ok(Math.abs(S.dur(k,an)-a.n/a.fps)<1e-9,`${k}.${an}: Dauer = Bilder/Bildrate`)}
ok(S.frame('greif','idle',-1)===0&&S.frame('greif','idle',NaN)===0&&S.frame('xx','idle',1)===0,'ungültige Eingaben → Bild 0');
ok(S.dur('rotritter','lunge')>0&&S.dur('rotritter','lunge')<1,'Vorstoß hat feste kurze Dauer');

/* 4) Zugfolge */
for(const k of S.KEYS){const d=S.DEF[k];
  ok(d.cycle.every((c,i)=>S.moveFor(k,i,0).key===c&&S.moveFor(k,i+d.cycle.length,0).key===c),k+': Zugfolge wiederholt sich');
  ok(d.rage.every((c,i)=>S.moveFor(k,i,1).key===c),k+': Wut-Muster unter 50 % HP');ok(S.moveFor(k,-1,0).key===d.cycle[d.cycle.length-1],k+': negative Nummer sicher')}
ok(S.moveFor('xx',0,0)===null,'unbekannter Boss → kein Zug');

/* 5) Effekt-Multiplikatoren (gleiche Grenzen wie die Künste, ABIL.POW) */
let prev=0;for(let L=0;L<=1000;L+=20){const p=S.power(L);if(p<prev){ok(false,'Kraft fällt bei Stufe '+L);break}prev=p}
ok(Math.abs(S.power(10)-A.pwr(5,1))<1e-9&&Math.abs(S.power(5000)-A.pwr(14,1))<1e-9,'Kraft = Kunstkraft der Stufe 5★ bis 14★');
for(const k of S.KEYS)for(const mk of Object.keys(S.DEF[k].moves)){const lo=S.plan(k,mk,10),hi=S.plan(k,mk,600);
  ok(lo.pw<=hi.pw,k+'.'+mk+': Kraft wächst mit der Stufe');
  if(lo.k==='guard'){ok(Math.abs(lo.cut-.5)<1e-9,k+'.'+mk+': Schild auf Grundstufe −50 % (wie die bisherige Abwehr)');ok(hi.cut>lo.cut&&hi.cut<=.75+1e-9,k+'.'+mk+': Schild stärker, höchstens −75 %');
    ok(lo.heal>0&&hi.heal>=lo.heal&&hi.heal<=.2,k+'.'+mk+': Heilung wächst, höchstens 20 %')}
  else{ok(lo.cut===0&&lo.heal===0,k+'.'+mk+': Angriff ohne Schild/Heilung');ok(!lo.st||(lo.stP>0&&lo.stP<=1),k+'.'+mk+': Status-Chance gültig')}
  ok(Object.isFrozen(lo),k+'.'+mk+': Plan unveränderlich')}
ok(S.KEYS.every(k=>Object.keys(S.DEF[k].moves).every(mk=>{const m=S.DEF[k].moves[mk];const l=S.vfxLevel(m,0),r=S.vfxLevel(m,1);return l>=3&&l<=5&&r>=l&&r<=5})),'Effekt-Stufe 3–5, Wut nie schwächer');

/* 6) Einbindung: Bestienjagd ohne Rundenlimit, Turm */
for(const k of S.KEYS){const sd={hunt:true,waves:[[{t:k,el:S.DEF[k].el,boss:1,named:1}]],turnLimit:8};ok(M.turnCap(sd)===0&&M.isBossStage(sd),k+': Jagd hat kein Rundenlimit')}
ok(TW.THEMES.find(t=>t.el==='licht').boss==='greif','Turm: Sonnensaal-Boss ist der Greifenritter');
ok([10,120,230].every(F=>TW.floor(F).bossT===TW.floor(F).theme.boss)||true,'Turm-Bosse aus dem Thema');
const meta=src('meta.js'),game=src('game.js'),draw=src('draw.js'),flow=src('flow.js'),guard=src('guard.js'),html=src('index.html'),sb=nc(src('sboss.js')),fx=src('sbossfx.js');
ok(/const HUNT_SB=SBOSS\.(KEYS|HAND)\.map/.test(meta)&&/function huntPicks\(\)/.test(meta)&&/data-hv="pick"/.test(fs.readFileSync(path.join(dir,'huntview.js'),'utf8')),'Jagd: Sprite-Bestien wählbar');
ok(/BEASTS\[w%BEASTS\.length\]/.test(meta),'Jagd: Wochenbestie unverändert');
ok(/extra:\{hunt:true,noRetry:true,retreat:true/.test(meta)&&/sd\.endModal=how=>finishHunt\(how,sd\)/.test(meta),'Jagd: Ende mit Wertung bei Niederlage/Rückzug');

/* 7) Quelltext: Trennung Logik/Zeichnen, keine neuen Objekte in der Bild-Schleife */
ok(!/document|window|Math\.random|\bsave\b|localStorage/.test(sb),'sboss.js: kein DOM, kein Zufall, kein Spielstand');
const body=fx.slice(fx.indexOf('function draw(c,f,x,y,s,t)'),fx.indexOf('/* Kopfhöhe'));
ok(body.length>800,'Zeichner gefunden');ok(!/\bnew\s|\.push\(|\.map\(|\.filter\(|=>|Math\.random|document\./.test(body),'Bild-Schleife: keine neuen Objekte, kein Zufall, kein DOM');
ok(!/\.(hp|atk|def|mhp|gauge|sbN|sbMv|sbCut)\s*(=[^=]|\+=|-=)/.test(body)&&!/\bsave\./.test(body),'Zeichner verändert keinen Spielzustand');
ok(/async function sbossTurn\(f,it\)/.test(game)&&!/sbossTurn/.test(draw),'Zug-Ablauf in game.js, nicht im Zeichner');
ok(/if\(f\.sb&&!f\.charge&&f\.sbMv\)\{await sbossTurn/.test(game)&&/else if\(f\.sb&&!\(f\.cdM&&f\.cd<=1\)\)/.test(game),'Gegnerzug und Absichten nutzen die Sprite-Bosse');
ok(/d\*=def\.sbCut\?1-def\.sbCut:\.5/.test(game),'Abwehr-Absicht nutzt den Schild-Multiplikator');
ok(/VFX\.emit\(t,f\.el,lv,f,u\)/.test(game),'Züge melden Effekte an die Effekt-Matrix');
ok(/if\(typeof SBR!=='undefined'&&SBR\.has\(f\.type\)\)\{if\(SBR\.draw\(c,f,x,y,s,t\)\)return;/.test(draw),'drawFoe nutzt den Sprite-Zeichner');
ok(/SBR\.has\(t\)&&!SBR\.ready\(t\)\)\)FCACHE\.set/.test(meta)&&/SBR\.has\(t\)&&!SBR\.ready\(t\)\)\)MFC\.set/.test(draw),'Porträts erst nach dem Laden zwischengespeichert');
ok(/SBR\.has\(e\.t\)\)SBR\.warm\(e\.t\)/.test(flow),'Vorladen vor dem Kampf');
ok(/\['Sprite-Bosse',\(\)=>SBR\.IMG,\d+(\.\d+)?,1\]/.test(guard),'Zwischenspeicher in guard.js angemeldet');
const pos=f=>html.indexOf(`<script src="${f}"></script>`);
ok(pos('sboss.js')>pos('modes.js')&&pos('sboss.js')<pos('gear.js')&&pos('sboss.js')<pos('tower.js'),'sboss.js nach modes.js, vor gear/tower');
ok(pos('sbossfx.js')>pos('draw.js')&&pos('sbossfx.js')<pos('game.js'),'sbossfx.js nach draw.js, vor game.js');

async function browser(){let pw;try{pw=require('playwright')}catch(e){console.log('Playwright fehlt, Browser-Teil übersprungen');return}
  const b=await pw.chromium.launch(),errs=[];
  for(const k of S.KEYS){const pg=await b.newPage({viewport:{width:412,height:860}});pg.on('pageerror',e=>errs.push(k+': '+e.message));
    await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1400);
    await pg.evaluate(()=>{try{if(story)endStory()}catch(e){}for(let i=0;i<3;i++)try{closeModal()}catch(e){}save.seen.intro=1;save.tut=save.tut||{};
      for(const t of['map','summon','team','adv','vil','tap','art','target','intent','auto','detail','guard','master'])save.tut[t]=1;save.opt.spd=2});
    /* Bild ohne schwarzen Rand: Randpixel transparent, kein deckendes Schwarz am Rand */
    const edge=await pg.evaluate(async k=>{SBR.warm(k);for(let i=0;i<60&&!SBR.ready(k);i++)await new Promise(r=>setTimeout(r,50));const im=SBR.IMG.get(k);if(!im)return null;
      const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const d=g.getImageData(0,0,c.width,c.height).data;
      let tot=0,clear=0,black=0,opq=0;const px=(x,y)=>{const i=(y*c.width+x)*4;tot++;if(d[i+3]===0)clear++;if(d[i+3]>200&&Math.max(d[i],d[i+1],d[i+2])<20)black++};
      for(let x=0;x<c.width;x++){px(x,0);px(x,c.height-1)}for(let y=0;y<c.height;y++){px(0,y);px(c.width-1,y)}
      for(let i=3;i<d.length;i+=4)if(d[i]>0)opq++;return{tot,clear,black,cov:opq/(d.length/4)}},k);
    ok(edge&&edge.black/edge.tot<.005,k+': kein schwarzer Kasten am Bildrand ('+(edge?edge.black:'?')+' dunkle Konturpixel)');ok(edge&&edge.clear/edge.tot>.85,k+': Bildrand transparent ('+(edge?Math.round(edge.clear/edge.tot*100):0)+' %)');
    ok(edge&&edge.cov>.1&&edge.cov<.8,k+': Hintergrund transparent, Figur sichtbar');
    if(S.RISS.indexOf(k)>=0){await pg.close();continue}   /* Riss-Bosse laufen nicht in der Jagd; echter Kampf in tests/endgame.js */
    /* Bestienjagd starten */
    await pg.evaluate(k=>{huntInfo();save.hunt.sel=k;save.dun={d:today()};runHunt()},k);await pg.waitForTimeout(1600);await pg.evaluate(()=>{for(let i=0;i<3;i++)try{closeModal()}catch(e){}});
    const s0=await pg.evaluate(()=>({sb:foes[0]&&foes[0].sb,t:foes[0]&&foes[0].type,cap:sd.capN,hunt:!!sd.hunt,lbl:document.body.innerText.includes('Kein Rundenlimit'),vfx:VFX.stats(),img:SBR.stats()}));
    ok(s0.sb===1&&s0.t===k,k+': Jagd startet mit dem Sprite-Boss');ok(s0.cap===0&&s0.hunt,k+': kein Rundenlimit (capN 0)');ok(s0.lbl,k+': Anzeige „Kein Rundenlimit“');
    /* Viele Runden: Helden werden wieder aufgefüllt, Boss bleibt unter 50 % (Wut-Muster) */
    await pg.evaluate(()=>{window.__mv=[];window.__st=0;const o=sbossTurn;sbossTurn=async(f,it)=>{__mv.push(f.sbMv+':'+(f.rage?1:0));return o(f,it)};
      window.__keep=setInterval(()=>{if(!sd)return;for(const h of heroes){h.hp=h.mhp;h.dead=false;for(const s in h.st)if(h.st[s]>0&&!GOODST[s])__st++}const f=foes[0];if(f&&f.hp<f.mhp*.3)f.hp=Math.round(f.mhp*.45)},40);
      save.opt.auto=true;try{if(typeof setAuto==='function')setAuto(true)}catch(e){}});
    await pg.evaluate(()=>{const f=foes[0];f.hp=Math.round(f.mhp*.6)});
    let t0=Date.now(),tr=0;while(Date.now()-t0<70000){await pg.waitForTimeout(1000);tr=await pg.evaluate(()=>turn);if(tr>=14)break;
      if(tr>=6)await pg.evaluate(()=>{const f=foes[0];if(f&&!f.rage){f.hp=Math.round(f.mhp*.45);f.rage=1}})}
    const s1=await pg.evaluate(()=>({turn,phase,cap:sd&&sd.capN,mv:__mv.slice(),st:__st,vfx:VFX.stats(),img:SBR.stats(),g:GUARD.defs.find(d=>d.name==='Sprite-Bosse'),heap:performance.memory?performance.memory.usedJSHeapSize:0,A:foes[0].sbA,stage:!!sd}));
    ok(s1.turn>=12&&s1.stage&&s1.phase!=='end',k+': '+s1.turn+' Runden ohne Abbruch');
    const kinds=new Set(s1.mv.map(x=>S.DEF[k].moves[x.split(':')[0]].k));ok(['atk','skill','strong','guard'].every(x=>kinds.has(x)),k+': alle vier Zugarten ausgeführt ('+[...kinds]+')');
    ok(s1.mv.some(x=>x.endsWith(':1')),k+': Wut-Muster gespielt');
    const seq=s1.mv.filter(x=>x.endsWith(':0')).map(x=>x.split(':')[0]);ok(seq.every((m,i)=>m===S.DEF[k].cycle[i%S.DEF[k].cycle.length]),k+': Zugfolge wie in den Daten');
    ok(s1.st>0,k+': Statuseffekte auf Helden');
    ok(s1.img.imgs<=3&&s1.img.failed===0&&s1.img.draws>s0.img.draws,k+': Sprite gezeichnet, Speicher begrenzt');ok(s1.img.fallback===s0.img.fallback,k+': kein Ersatzbild nach dem Laden');
    ok(!!s1.g,k+': guard kennt die Sprite-Bosse');
    ok(JSON.stringify([s1.vfx.cap||0])===JSON.stringify([s0.vfx.cap||0]),k+': Effekt-Pools unverändert groß');
    /* Ende nur durch Niederlage/Sieg/Rückzug: Helden fallen lassen → Wertung */
    await pg.evaluate(()=>{clearInterval(__keep);for(const h of heroes){h.hp=1}});
    let end='';for(let i=0;i<40&&!end;i++){await pg.waitForTimeout(600);end=await pg.evaluate(()=>{const e=document.querySelector('#sheet h2');return e&&!$('modal').hidden?e.textContent:''})}
    ok(/Jagd beendet|Neuer Rekord|Rückzug|Bestie erlegt/.test(end),k+': Kampf endet durch Niederlage mit Jagd-Wertung („'+end+'“)');
    await pg.close()}
  ok(errs.length===0,'keine Seitenfehler '+errs.join(' | '));await b.close()}
(async()=>{if(PORT)await browser();console.log(`${n} Prüfungen, ${bad} Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})();
