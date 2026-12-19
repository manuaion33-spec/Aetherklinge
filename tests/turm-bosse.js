/* Tests für die Turm-Bosse aus Bildern (ab Patch 0.16).
   Aufruf: node tests/turm-bosse.js <www-Ordner> [Port]
   Ohne Port: Batch-Werkzeug (Hintergrund freistellen, Zuschneiden, WebP, Registry, Abweichungen, gleiche Ausgabe bei gleicher Eingabe),
   Registry gegen die Bilder in <www>/img/tb (Maße, transparenter Rand), Kampfarten-Vorlagen (Züge, Effekt-Multiplikatoren, '@el'),
   Turm (Boss-Etagen, Etagenwächter, Rotation, kein Checkpoint auf Wächter-Etagen, kein Rundenlimit), Quelltext und Speicher.
   Mit Port (Server auf <www>, Playwright): echte Wächter- und Boss-Etage mit Bild-Boss über viele Runden, Ausholen vor Spezialzügen,
   Ende nur durch Sieg/Niederlage, Bestiarium mit allen Bild-Bossen ohne Leinwand-Porträts, Zwischenspeicher begrenzt.
   Braucht python3 mit Pillow, numpy und scipy (wie das Werkzeug selbst). */
const fs=require('fs'),vm=require('vm'),path=require('path'),os=require('os'),cp=require('child_process');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3],ROOT=path.resolve(__dirname,'..'),TOOL=path.join(ROOT,'tools','turm-bosse.py');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(dir,f),'utf8'),nc=t=>t.replace(/\/\*[\s\S]*?\*\//g,'');
const py=code=>cp.execFileSync('python3',['-c',code],{encoding:'utf8',maxBuffer:1<<24});
function webpSize(b){if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')return null;const ch=b.toString('ascii',12,16);
  if(ch==='VP8L'){const v=b.readUInt32LE(21);return{w:(v&0x3fff)+1,h:((v>>14)&0x3fff)+1}}if(ch==='VP8X')return{w:1+b.readUIntLE(24,3),h:1+b.readUIntLE(27,3)};
  if(ch==='VP8 ')return{w:b.readUInt16LE(26)&0x3fff,h:b.readUInt16LE(28)&0x3fff};return null}

/* 1) Batch-Werkzeug mit Testbildern: schwarzer, weißer und transparenter Hintergrund, Abweichungen, Abschalten */
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'tb-'));const SRC=path.join(tmp,'src'),O1=path.join(tmp,'o1'),O2=path.join(tmp,'o2');fs.mkdirSync(SRC);
py(`
from PIL import Image, ImageDraw
S='${SRC}'
def fig(bg,name,size=(200,200)):
    im=Image.new('RGBA',size,bg);d=ImageDraw.Draw(im)
    d.ellipse((60,30,140,170),fill=(200,40,40,255),outline=(10,0,0,255),width=3)   # Figur mit dunkler Kontur
    d.rectangle((70,170,90,190),fill=(120,20,20,255));d.rectangle((110,170,130,190),fill=(120,20,20,255))  # zwei Füße
    im.save(S+'/'+name+'.png')
fig((0,0,0,255),'shadow-orc')          # deckend schwarz
fig((255,255,255,255),'ice-golem')     # deckend weiß
fig((0,0,0,0),'fire-slime-king')       # schon transparent, königlich
fig((0,0,0,255),'poison-spider',(700,700))   # groß: wird verkleinert
fig((0,0,0,0),'mystery-thing')         # kein bekanntes Wort: Vorgabe
fig((0,0,0,0),'painted-orc')
open(S+'/bosse.json','w').write('{"_hinweis":"x","mystery-thing":{"el":"zeit","arch":"geist","face":1},"painted-orc":{"aktiv":false,"warum":"Stil"}}')
`);
const run=o=>cp.execFileSync('python3',[TOOL,SRC,o],{encoding:'utf8'});
const out1=run(O1),out2=run(O2);
ok(/5 Bosse eingebunden, 1 abgeschaltet, 0 Fehler/.test(out1),'Werkzeug: 5 eingebunden, 1 abgeschaltet ('+out1.split('\n')[0]+')');
ok(fs.readFileSync(path.join(O1,'tbosses.js'),'utf8')===fs.readFileSync(path.join(O2,'tbosses.js'),'utf8'),'Werkzeug: gleiche Registry bei gleicher Eingabe');
const f1=fs.readdirSync(path.join(O1,'img','tb')).sort();ok(f1.length===5&&f1.every(f=>fs.readFileSync(path.join(O1,'img','tb',f)).equals(fs.readFileSync(path.join(O2,'img','tb',f)))),'Werkzeug: gleiche Bilder bei gleicher Eingabe');
const tctx={console,Math,Object};vm.createContext(tctx);vm.runInContext(fs.readFileSync(path.join(O1,'tbosses.js'),'utf8')+';this.__T=TBM',tctx);const TL=tctx.__T.list,tk=k=>TL.find(e=>e.k===k);
ok(Object.isFrozen(tctx.__T)&&Object.isFrozen(TL)&&TL.every(Object.isFrozen),'Registry unveränderlich');
ok(tk('tb_shadow_orc')&&tk('tb_shadow_orc').el==='schatten'&&tk('tb_shadow_orc').arch==='koloss','Dateiname → Element und Kampfart (shadow-orc → Schatten, Koloss)');
ok(tk('tb_ice_golem').el==='frost'&&tk('tb_poison_spider').el==='seuche'&&tk('tb_poison_spider').arch==='spinne','ice → Frost, poison-spider → Seuche/Spinne');
ok(tk('tb_fire_slime_king').royal===1&&tk('tb_fire_slime_king').arch==='schleim'&&tk('tb_fire_slime_king').el==='glut','king → königlich, slime → Schleim, fire → Glut');
ok(tk('tb_mystery_thing').el==='zeit'&&tk('tb_mystery_thing').arch==='geist'&&tk('tb_mystery_thing').face===1,'bosse.json überschreibt Element, Kampfart, Blickrichtung');
ok(!tk('tb_painted_orc')&&!fs.existsSync(path.join(O1,'img','tb','tb_painted_orc.webp')),'"aktiv": false wird nicht eingebunden');
const chk=JSON.parse(py(`
import json
from PIL import Image
r={}
for k in ['tb_shadow_orc','tb_ice_golem','tb_fire_slime_king','tb_poison_spider']:
    im=Image.open('${O1}/img/tb/'+k+'.webp').convert('RGBA');w,h=im.size;px=im.load()
    edge=[px[x,y] for x in range(w) for y in (0,h-1)]+[px[x,y] for y in range(h) for x in (0,w-1)]
    r[k]={'w':w,'h':h,'clear':sum(1 for p in edge if p[3]==0)/len(edge),'mid':px[w//2,h//2],'lossless':open('${O1}/img/tb/'+k+'.webp','rb').read(16)[12:16].decode()}
print(json.dumps(r))`));
for(const k in chk){const c=chk[k],e=tk(k);
  ok(c.clear===1,k+': Bildrand vollständig transparent (kein Kasten)');ok(c.mid[3]===255&&c.mid[0]>150,k+': Figur bleibt erhalten');
  ok(c.w===e.fw&&c.h===e.fh&&Math.max(c.w,c.h)<=256,k+': Registry-Maße = Bild, höchstens 256');ok(c.lossless==='VP8L',k+': verlustfreies WebP');
  ok(e.ay>=e.fh-4&&e.ay<=e.fh&&Math.abs(e.ax-e.fw/2)<=e.fw*.12,k+': Fußpunkt unten mittig (ax '+e.ax+'/'+e.fw+', ay '+e.ay+'/'+e.fh+')')}
ok(chk.tb_shadow_orc.w<100&&chk.tb_shadow_orc.h<180,'Zuschneiden auf die Figur');
fs.rmSync(tmp,{recursive:true,force:true});

/* 2) Spiel-Daten mit echter Registry */
const ctx={console,Math};vm.createContext(ctx);
const ELST=(src('game.js').match(/const ELST=(\{[^}]*\})/)||[])[1];ok(!!ELST,'ELST in game.js gefunden');
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','tbosses.js','sboss.js','relics.js','gear.js','tower.js','vfxdata.js'])vm.runInContext(src(f)+'\n',ctx,{filename:f});
vm.runInContext('const ELST='+ELST+';this.__S=SBOSS;this.__F=FOES;this.__L=FLORE;this.__E=ELS;this.__M=MODES;this.__T=TOWER;this.__B=TBM;this.__V=VFXD',ctx);
const S=ctx.__S,FO=ctx.__F,FL=ctx.__L,ELS=ctx.__E,M=ctx.__M,TW=ctx.__T,TB=ctx.__B,V=ctx.__V;
const STATUS=['brand','gift','lahm','fluch','brk','frier','verz','aeth','seuche'];
ok(TB.dir==='img/tb/'&&TB.list.length>=100,'Registry mit '+TB.list.length+' Bild-Bossen');
ok(S.TB.length===TB.list.length&&S.KEYS.length===S.HAND.length+S.RISS.length+S.TB.length&&S.HAND.join()==='greif,wgeist,rotritter'&&S.RISS.join()==='risskoloss,risslich','Alle Registry-Einträge eingebunden, gezeichnete Sprite-Bosse unverändert, zwei Riss-Bosse (§127)');
ok(ELS.every(el=>S.byEl(el).length>0),'Jedes der 11 Elemente hat Bild-Bosse ('+ELS.map(el=>el+' '+S.byEl(el).length).join(', ')+')');
ok(new Set(S.TB.map(k=>S.DEF[k].n)).size===S.TB.length,'Alle Namen verschieden');
const imgDir=path.join(dir,'img','tb');const files=new Set(fs.existsSync(imgDir)?fs.readdirSync(imgDir):[]);
ok(files.size===TB.list.length,'Genau ein Bild je Registry-Eintrag ('+files.size+')');
let sz=0,big=0;for(const e of TB.list){const f=path.join(imgDir,e.k+'.webp');if(!fs.existsSync(f)){ok(false,e.k+': Bild fehlt');continue}
  const b=fs.readFileSync(f),w=webpSize(b);sz+=b.length;big=Math.max(big,w.w*w.h*4);ok(w&&w.w===e.fw&&w.h===e.fh,e.k+': WebP-Maße wie Registry');
  ok(e.ax>=0&&e.ax<=e.fw&&e.ay>0&&e.ay<=e.fh,e.k+': Fußpunkt im Bild')}
ok(sz<4e6,'Alle Bilder zusammen '+(sz/1e6).toFixed(1)+' MB (< 4 MB)');
const edges=JSON.parse(py(`
import json,os
from PIL import Image
d='${imgDir}';bad=[]
for f in sorted(os.listdir(d)):
    im=Image.open(d+'/'+f).convert('RGBA');w,h=im.size;px=im.load()
    edge=[px[x,y] for x in range(w) for y in (0,h-1)]+[px[x,y] for y in range(h) for x in (0,w-1)]
    op=sum(1 for p in edge if p[3]>200 and (max(p[:3])<46 or min(p[:3])>209))   # deckend schwarz oder weiß = Rest eines Hintergrunds
    if op/len(edge)>0.02: bad.append([f,op])
print(json.dumps(bad))`));
ok(edges.length===0,'Kein Bild mit deckendem Rand (schwarzer/weißer Kasten): '+JSON.stringify(edges.slice(0,5)));

/* 3) Kampfarten und Züge */
const KINDS=['atk','skill','strong','guard'],PROC=['idle','lunge','move','windup','jump'];
for(const k of S.TB){const d=S.DEF[k],e=TB.list.find(x=>x.k===k),mv=d.moves;
  ok(ELS.includes(d.el)&&d.el===e.el&&S.ARCH[d.arch]&&d.arch===e.arch,k+': Element und Kampfart aus der Registry');
  ok(FO[k]&&FO[k].nf===d.n&&FO[k].tb===1&&FL[k]&&FL[k].length>20,k+': Gegner und Lexikon-Text eingehängt');
  ok(Object.isFrozen(d)&&Object.isFrozen(mv)&&Object.values(mv).every(Object.isFrozen),k+': Daten unveränderlich');
  ok(KINDS.every(x=>Object.values(mv).some(m=>m.k===x)),k+': vier Zugarten');
  ok(d.cycle.concat(d.rage).every(x=>mv[x])&&KINDS.every(x=>d.cycle.some(c=>mv[c].k===x)),k+': Zugfolge und Wut-Muster nutzen die Züge');
  ok(d.spr.single===1&&d.spr.src===TB.dir+k+'.webp'&&Object.keys(d.spr.anim).join()==='idle'&&d.spr.anim.idle.n===1,k+': Einzelbild mit Ruhebild');
  ok(Object.values(mv).every(m=>m.seq.every(a=>PROC.includes(a))),k+': nur prozedurale Bewegungen');
  ok(Object.values(mv).filter(m=>m.k==='skill'||m.k==='strong').every(m=>m.seq[0]==='windup')&&Object.values(mv).filter(m=>m.k==='atk'||m.k==='guard').every(m=>m.seq[0]!=='windup'),k+': Ausholen nur vor Spezialzügen');
  ok(d.spr.h*d.spr.fw/d.spr.fh<=S.TBC.maxW+1&&d.spr.h>=40,k+': Bühnengröße begrenzt ('+d.spr.h+')');
  ok(S.ARCH[d.arch].fb&&FO[d.fb],k+': Ersatzfigur vorhanden');
  for(const mk in mv){const lo=S.plan(k,mk,10),hi=S.plan(k,mk,600),m=mv[mk];
    ok(lo&&hi&&hi.pw>=lo.pw&&hi.mul===lo.mul,k+'/'+mk+': Kraft wächst mit der Stufe');
    if(m.st)ok(STATUS.includes(lo.st)&&lo.st!=='@el',k+'/'+mk+': Status aufgelöst ('+lo.st+')');
    if(m.st==='@el')ok(lo.st===(ctx.__S.elSt(d.el)),k+'/'+mk+': Status des eigenen Elements');
    if(m.shield)ok(lo.cut>=.5&&hi.cut<=.75&&hi.cut>=lo.cut,k+'/'+mk+': Schild −50 % bis −75 %');
    ok(lo.heal<=.2&&hi.heal<=.2,k+'/'+mk+': Heilung höchstens 20 %');
    ok(V.TYPE[m.fx],k+'/'+mk+': Effekt-Typ der Matrix')}}
const roy=S.TB.find(k=>S.DEF[k].royal),nor=S.TB.find(k=>!S.DEF[k].royal&&S.DEF[k].arch===S.DEF[roy].arch);
if(roy&&nor)ok(S.DEF[roy].moves.a.mul>S.DEF[nor].moves.a.mul,'Königliche Bosse schlagen etwas härter ('+S.DEF[roy].moves.a.mul+' > '+S.DEF[nor].moves.a.mul+')');
ok(S.plan('greif','hieb',10).mul===1.15&&S.DEF.rotritter.proc.glint===1&&!S.DEF.greif.proc,'Gezeichnete Sprite-Bosse unverändert');

/* 4) Turm: Boss-Etagen, Etagenwächter, Rotation */
const TH=TW.THEMES;let okR=true,okW=true,okC=true,okE=true;const seen=new Set();
for(let F=1;F<=7000;F++){const f=TW.floor(F),T=TW.theme(F);
  if(F<=110&&f.bossT!==T.boss)okR=false;
  if(f.boss&&F>110&&!(S.DEF[f.bossT]&&S.DEF[f.bossT].tb&&S.DEF[f.bossT].el===T.el))okR=false;
  if(f.ward&&(F%10!==5||!S.DEF[f.ward].tb||S.DEF[f.ward].el!==T.el))okW=false;if(F%10===5&&!f.ward)okW=false;if(F%10!==5&&f.ward)okW=false;
  if(f.ward&&(f.cp||f.boss||TW.isCP(F)))okC=false;
  if(f.boss&&f.ward)okE=false;
  if(f.ward)seen.add(f.ward);if(f.boss&&S.DEF[f.bossT]&&S.DEF[f.bossT].tb)seen.add(f.bossT)}
ok(okR,'Boss-Etagen: bis 110 die bisherigen Themen-Bosse, danach Bild-Bosse des Themen-Elements');
ok(okW,'Etagenwächter genau auf Etage x5, Bild-Boss des Themen-Elements');ok(okC&&okE,'Wächter-Etagen sind keine Checkpoints und keine Boss-Etagen');
ok(seen.size===S.TB.length,'Alle '+S.TB.length+' Bild-Bosse kommen im Turm vor (bis Etage 7000: '+seen.size+')');
ok(TW.floor(5).title.includes('Wächter')&&TW.floor(10).title.includes('Boss'),'Etagen-Titel');
let diff=true;for(let s=0;s<200;s++){const a=TW.floor(s*10+5).ward,b=TW.floor(s*10+10).bossT;if(a===b)diff=false}ok(diff,'Wächter und Boss eines Abschnitts sind verschieden');
ok(JSON.stringify(TW.floor(1235))===JSON.stringify(TW.floor(1235)),'Rotation deterministisch');
ok(TW.CFG.ward.hpm>0&&TW.CFG.ward.hpm<1&&TW.CFG.ward.at===5,'Wächter mit weniger Boss-HP ('+TW.CFG.ward.hpm+')');
const wsd={kind:'tower',turnLimit:12,waves:[[{t:'imp'}],[{t:'imp'}],[{t:TW.floor(5).ward,el:'glut',boss:1}]]};ok(M.turnCap(wsd)===0&&M.isBossStage(wsd),'Wächter-Etage: kein Rundenlimit');
const bsd={kind:'tower',waves:[[{t:'imp'}],[{t:TW.floor(120).bossT,el:'glut',boss:1}]]};ok(M.turnCap(bsd)===0,'Boss-Etage mit Bild-Boss: kein Rundenlimit');
ok(TW.clear(TW.fresh(),5,()=>({})).gems===TW.clear(TW.fresh(),4,()=>({})).gems,'Wächter-Etage gibt die normale Etagen-Belohnung');

/* 5) Quelltext, Einbindung, Speicher */
const sb=nc(src('sboss.js')),fx=src('sbossfx.js'),game=src('game.js'),meta=src('meta.js'),tower=nc(src('tower.js')),guard=src('guard.js'),html=src('index.html');
ok(!/document|window|Math\.random|\bsave\b|localStorage/.test(sb)&&!/document|window|Math\.random|\bsave\b|localStorage/.test(tower),'sboss.js/tower.js: kein DOM, kein Zufall, kein Spielstand');
const body=fx.slice(fx.indexOf('function draw(c,f,x,y,s,t)'),fx.indexOf('/* Kopfhöhe'));
ok(/A==='windup'/.test(body)&&/A==='move'/.test(body)&&/pr\.sq/.test(body)&&/pr\.kb&&f\.flash/.test(body),'Zeichner: Ausholen, Anlauf, Wabern, Rückstoß');
ok(!/\bnew\s|\.push\(|\.map\(|\.filter\(|=>|Math\.random|document\./.test(body),'Bild-Schleife: keine neuen Objekte, kein Zufall, kein DOM');
ok(!/\.(hp|atk|def|mhp|gauge|sbN|sbMv|sbCut)\s*(=[^=]|\+=|-=)/.test(body)&&!/\bsave\./.test(body),'Zeichner verändert keinen Spielzustand');
ok(/if\(P\.seq\[0\]==='windup'\)\{anim\('windup'\)/.test(game),'sbossTurn spielt das Ausholen vor dem Schlag');
ok(/B\.nf\|\|ELEM\[d\.el\]\.n\+B\.n/.test(game),'Gegnername aus der Registry');
ok(/SBOSS\.DEF\[t\]\.spr\.single\)return SBOSS\.DEF\[t\]\.spr\.src/.test(meta)&&/loading="lazy"/.test(meta),'Bestiarium: Bilddatei direkt und erst bei Sicht geladen');
ok(/const HUNT_SB=SBOSS\.HAND\.map/.test(meta),'Bestienjagd bietet weiter nur die gezeichneten Sprite-Bosse');
ok(/bossT:fl\.ward\|\|fl\.bossT/.test(meta)&&/if\(fl\.ward\)sd\.hpm=TOWER\.CFG\.ward\.hpm/.test(meta),'Turm startet Wächter als Boss mit weniger HP');
ok(/\['Sprite-Bosse',\(\)=>SBR\.IMG,(\d+(\.\d+)?),1\]/.test(guard),'Bild-Speicher in guard.js begrenzt');
const mb=+(guard.match(/\['Sprite-Bosse',\(\)=>SBR\.IMG,(\d+(\.\d+)?),1\]/)||[0,0])[1];ok(mb*1048576/big>=8,'Speichergrenze reicht für mindestens 8 Bild-Bosse ('+Math.floor(mb*1048576/big)+')');
const pos=f=>html.indexOf(`<script src="${f}"></script>`);ok(pos('tbosses.js')>0&&pos('tbosses.js')<pos('sboss.js'),'tbosses.js vor sboss.js');
const bw=path.join(ROOT,'..','aether-android','build-www.sh');if(fs.existsSync(bw)){const t=fs.readFileSync(bw,'utf8');ok(/tbosses\.js/.test(t)&&/img\/tb/.test(t),'Bau-Skript kopiert Registry und Bilder')}

async function browser(){let pw;try{pw=require('playwright')}catch(e){console.log('Playwright fehlt, Browser-Teil übersprungen');return}
  const b=await pw.chromium.launch(),errs=[];
  const pg=await b.newPage({viewport:{width:412,height:860}});pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1400);
  await pg.evaluate(()=>{try{if(story)endStory()}catch(e){}for(let i=0;i<3;i++)try{closeModal()}catch(e){}save.seen.intro=1;save.tut=save.tut||{};
    for(const t of['map','summon','team','adv','vil','tap','art','target','intent','auto','detail','guard','master'])save.tut[t]=1;save.opt.spd=2;
    for(const id of save.team)if(save.owned[id])save.owned[id].lv=Math.max(save.owned[id].lv,90)});
  for(const F of[5,120]){
    await pg.evaluate(F=>{save.twr.best=F-1;runTower(F)},F);await pg.waitForTimeout(1500);await pg.evaluate(()=>{for(let i=0;i<3;i++)try{closeModal()}catch(e){}});
    /* bis zur Boss-Welle vorspulen */
    await pg.evaluate(()=>{window.__keep=setInterval(()=>{if(!sd)return;for(const h of heroes){h.hp=h.mhp;h.dead=false}for(const f of foes)if(!f.sb&&!f.dead)f.hp=1;const B=foes.find(f=>f.sb);if(B&&!B.__big){B.__big=1;B.mhp=B.hp=1e9}},40);   /* nur im Test: Boss überlebt, damit viele Runden laufen */
      window.__A=new Set();window.__w=setInterval(()=>{const B=foes&&foes.find(f=>f.sb);if(B&&B.sbA)__A.add(B.sbA)},30);save.opt.auto=true;try{if(typeof setAuto==='function')setAuto(true)}catch(e){}});
    let B=null;for(let i=0;i<60&&!B;i++){await pg.waitForTimeout(500);B=await pg.evaluate(()=>{const f=foes.find(x=>x.sb);return f?{t:f.type,n:f.name,boss:f.boss,mhp:f.mhp}:null})}
    const exp=await pg.evaluate(F=>{const f=TOWER.floor(F);return f.ward||f.bossT},F);
    ok(!!B&&B.t===exp,'Etage '+F+': Bild-Boss '+(B?B.t:'?')+' erscheint ('+exp+')');
    if(!B)continue;
    const s0=await pg.evaluate(()=>({cap:sd.capN,img:SBR.stats(),lbl:document.body.innerText.includes('Kein Rundenlimit')||document.body.innerText.includes('Welle')}));
    ok(s0.cap===0,'Etage '+F+': kein Rundenlimit');ok(B.n.includes(SBOSS_NAME(B.t)),'Etage '+F+': Name aus der Registry ('+B.n+')');
    const t0=await pg.evaluate(()=>turn);let tr=t0,st=Date.now();while(Date.now()-st<60000){await pg.waitForTimeout(1000);tr=await pg.evaluate(()=>turn);if(tr-t0>=10)break}
    const s1=await pg.evaluate(()=>({turn,phase,A:[...__A],img:SBR.stats(),stage:!!sd,vfx:VFX.stats()}));
    ok(s1.turn-t0>=8&&s1.stage&&s1.phase!=='end','Etage '+F+': '+(s1.turn-t0)+' Boss-Runden ohne Abbruch');
    ok(s1.A.includes('windup')&&s1.A.some(a=>a==='lunge'||a==='idle'),'Etage '+F+': Ausholen vor Spezialzügen gespielt ('+s1.A.join(',')+')');
    ok(s1.img.failed===0&&s1.img.draws>s0.img.draws&&s1.img.imgs<=4,'Etage '+F+': Bild gezeichnet, höchstens 4 Boss-Bilder im Speicher');
    ok(s1.vfx.cap&&s1.vfx.cap.pool>0,'Etage '+F+': Effekt-Pool aktiv');
    await pg.evaluate(()=>{clearInterval(__keep);clearInterval(__w);for(const f of foes)f.hp=1});
    let end='';for(let i=0;i<40&&!end;i++){await pg.waitForTimeout(600);end=await pg.evaluate(()=>{const e=document.querySelector('#sheet h2');return e&&!$('modal').hidden?e.textContent:''})}
    ok(/Sieg|Checkpoint|bezwungen|Etage/.test(end),'Etage '+F+': Kampf endet durch Sieg („'+end+'“)');
    await pg.evaluate(()=>{for(let i=0;i<3;i++)try{closeModal()}catch(e){}try{show('vHome')}catch(e){}});await pg.waitForTimeout(400)}
  /* Bestiarium: alle Bild-Bosse mit Bilddatei, keine Leinwand-Porträts, Boss-Speicher wächst nicht */
  const bx=await pg.evaluate(async()=>{const i0=SBR.stats().imgs,f0=FCACHE.size;for(const k of SBOSS.TB)save.fdex[k]=save.fdex[k]||1;openFDex();await new Promise(r=>setTimeout(r,800));
    const imgs=[...document.querySelectorAll('#sheet .irow img')].map(i=>i.getAttribute('src'));return{rows:imgs.length,tb:imgs.filter(s=>s&&s.startsWith('img/tb/')).length,i0,i1:SBR.stats().imgs,f0,f1:FCACHE.size,foes:Object.keys(FOES).length}});
  ok(bx.rows===bx.foes&&bx.tb===S.TB.length,'Bestiarium: '+bx.tb+' Bild-Bosse von '+bx.rows+' Einträgen als Bilddatei');
  ok(bx.i1<=bx.i0+S.HAND.length&&bx.f1-bx.f0<=bx.foes-S.TB.length,'Bestiarium lädt keine Boss-Bilder in den Kampfspeicher, keine Leinwand je Bild-Boss');
  ok(errs.length===0,'keine Seitenfehler '+JSON.stringify(errs.slice(0,3)));
  await b.close()}
function SBOSS_NAME(t){return S.DEF[t].n}
(async()=>{if(PORT)try{await browser()}catch(e){ok(false,'Browser-Teil: '+e.message)}
  console.log(`${n} Prüfungen, ${bad} Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})();
