/* Tests für die 28 Helden-Sprites (ab Patch 0.22; 25–28 = Alchemisten ab 4.2, Werkzeug tools/alchemist.py): Werkzeug tools/helden.py, Bilder www/img/hero/hero_01–28.webp,
   Maße heldsprites.js (HSD), Zeichnen in draw.js (HSPR, drawHero), Speicher in guard.js.
   Aufruf: node tests/helden-sprites.js <www> [Port]   (braucht python3 mit Pillow, numpy, scipy) */
const fs=require('fs'),vm=require('vm'),path=require('path'),cp=require('child_process'),os=require('os');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0,ROOT=path.resolve(__dirname,'..');
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const py=code=>cp.execFileSync('python3',['-c',code],{encoding:'utf8',maxBuffer:1<<24});
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','heldsprites.js','abysprites.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={HEROES,RST,HSD,HSDX}',ctx);const {HEROES:H,RST,HSD,HSDX}=ctx.X;

console.log('1) Zuordnung');
ok(HSD.n===36&&HSD.list.length===36,'36 Einträge (24 aus dem Bogen, 4 Alchemisten, 4 Fluchweber, 4 Berserker)');
HSD.list.forEach((m,i)=>{ok(m.f==='img/hero/hero_'+String(i+1).padStart(2,'0')+'.webp','Dateiname '+m.f);
  ok(m.row===(i>>2)+1&&m.col===(i&3)+1,'hero_'+(i+1)+': Zeile '+m.row+' Spalte '+m.col);
  ok(RST.groupOf(H[i])===RST.GROUPS[m.row-1],'hero_'+(i+1)+' ('+H[i].name+') gehört zur Rolle der Zeile '+m.row);
  ok(m.neck>.2&&m.neck<.8&&m.bh>100&&m.cy>30,'hero_'+(i+1)+': Hals und Körpermitte plausibel')});
/* ab 4.44 (§95): die vier Abyss-Magier (36–39), ab 4.57 (§108) die sechs Pack-Helden (40–45) werden zur Laufzeit aus vorhandenen Bildern abgeleitet (HSDX), HSD bleibt bei 36 */
ok(HSDX&&HSDX.from===HSD.n&&HSDX.n===11&&HSDX.list.length===11&&HSD.n+HSDX.n===H.length,'HSDX: 11 abgeleitete Sprites ab id '+(HSDX&&HSDX.from)+', zusammen '+(HSD.n+(HSDX?HSDX.n:0))+' = Heldenzahl '+H.length);
HSDX.list.forEach((m,j)=>{const id=HSDX.from+j,b=HSD.list[m.src];
  ok(m.orb?RST.groupOf(H[id])===RST.GROUPS[9]&&RST.GROUPS[9].role==='aby':id>=40&&(id===46?H[id].cat==='turm'&&!!m.dg&&!!m.eye:!H[id].cat)&&m.sc>0&&m.sc<1,'abgeleitet '+id+' ('+H[id].name+') '+(m.orb?'gehört zum Abyss-Magier':id===46?'ist der Turm-Held (umgefärbt mit Reliktdolch und Augen, verkleinert, §110)':'ist ein Pack-Held (umgefärbt, verkleinert, §108)'));
  ok(b&&m.src>=0&&m.src<HSD.n&&m.flip===1,'abgeleitet '+id+': Basis hero_'+(m.src+1)+' vorhanden, gespiegelt');
  ok(m.neck===b.neck&&m.bh===b.bh&&m.cy===b.cy&&m.gx===-(b.gx||0)&&m.fx===-(b.fx||0),'abgeleitet '+id+': Maße von der Basis, waagrechte Mitten gespiegelt');
  ok(m.neck>.2&&m.neck<.8&&m.bh>100&&m.cy>30,'abgeleitet '+id+': Hals und Körpermitte plausibel')});

console.log('2) Bilder');
const files=HSD.list.map(m=>path.join(dir,m.f));
const SRC=path.join(ROOT,'raw_assets','heroes_sheet_24.png'),TMP=fs.mkdtempSync(path.join(os.tmpdir(),'hs-'));
if(fs.existsSync(SRC)){cp.execFileSync('python3',[path.join(ROOT,'tools','helden.py'),SRC,TMP,'--masken'],{encoding:'utf8'});cp.execFileSync('python3',['-I',path.join(ROOT,'tools','alchemist.py'),TMP],{encoding:'utf8'});cp.execFileSync('python3',['-I',path.join(ROOT,'tools','fluchweber.py'),TMP],{encoding:'utf8'});cp.execFileSync('python3',['-I',path.join(ROOT,'tools','berserker.py'),TMP],{encoding:'utf8'});cp.execFileSync('python3',['-I',path.join(ROOT,'tools','anker.py'),TMP],{encoding:'utf8'})}   // anker.py schreibt gx (CLAUDE.md §51)
const masks=HSD.list.map((m,i)=>path.join(TMP,'masken','hero_'+String(i+1).padStart(2,'0')+'.png'));
ok(files.every(f=>fs.existsSync(f)),'alle '+files.length+' Dateien vorhanden');
const total=files.reduce((s,f)=>s+fs.statSync(f).size,0);ok(total<1.5e6,'zusammen unter 1,5 MB ('+Math.round(total/1024)+' KB)');
const R=JSON.parse(py(`
import json,sys,os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
out=[]
for f,mf in zip(${JSON.stringify(files)},${JSON.stringify(masks)}):
    im=Image.open(f);a=np.asarray(im.convert('RGBA')).astype(int);al=a[...,3];rgb=a[...,:3]
    L=(rgb[...,0]*299+rgb[...,1]*587+rgb[...,2]*114)//1000;sat=rgb.max(2)-rgb.min(2)
    anyp=al>0;op=(np.asarray(Image.open(mf))>0) if os.path.exists(mf) else (al>127);ys,xs=np.nonzero(op)   # Figur aus der Werkzeug-Maske; der Rest ist Leuchten der Waffen
    ext=~op;edge=op&nd.binary_dilation(ext,iterations=1)
    bright=edge&(L>215)&(sat<25)
    foot=int(ys.max());band=ys>=foot-max(4,(foot-int(ys.min()))//10)
    gal,gk=nd.label(anyp,np.ones((3,3)))
    lab,k=nd.label(op,np.ones((3,3)));sz=nd.sum(op,lab,range(1,k+1)) if k else [0]
    cand=op&(sat<22)&(L>105)&(L<185);gl,gn=nd.label(cand);grey=0
    for i in range(1,gn+1):
        m=gl==i
        if m.sum()>=180 and 110<L[m].mean()<150 and L[m].std()<17: grey+=1
    out.append(dict(fmt=im.format,mode=im.mode,w=im.size[0],h=im.size[1],n=int(op.sum()),border=int(anyp[:2].sum()+anyp[-2:].sum()+anyp[:,:2].sum()+anyp[:,-2:].sum()),
      semi=int(((al>0)&(al<255)).sum()),edgeL=float(L[edge].mean()),bright=float(bright.sum()/max(1,edge.sum())),foot=foot,fx=float(xs[band].mean()),
      glow=int((anyp&~op).sum()),gfar=int(sum(int((gal==j).sum()) for j in range(1,gk+1) if not (op&(gal==j)).any())),top=int(ys.min()),islands=int(k),small=int((np.array(sz)<60).sum()),grey=grey))
print(json.dumps(out))`));
R.forEach((r,i)=>{const t='hero_'+(i+1)+': ';
  ok(r.fmt==='WEBP'&&r.w===HSD.w&&r.h===HSD.h,t+'WebP im einheitlichen Format '+r.w+'×'+r.h);
  ok(r.n>9000,t+'Figur nicht leer ('+r.n+' Pixel)');
  ok(r.border===0,t+'Rand durchsichtig (nichts abgeschnitten)');
  ok(r.semi>0,t+'weiche Kante');
  ok(r.edgeL<120,t+'Kante dunkel (Kontur, kein heller Saum), Helligkeit '+r.edgeL.toFixed(0));
  ok(r.bright<.05,t+'kaum weiße Randpixel, helle Klingenkanten erlaubt ('+(r.bright*100).toFixed(1)+' %)');
  ok(Math.abs(r.foot-HSD.ay)<=1,t+'Fußlinie auf ay ('+r.foot+')');
  ok(Math.abs(r.fx-HSD.ax)<=3,t+'Fußmitte auf ax ('+r.fx.toFixed(1)+')');
  ok(r.small===0,t+'keine Krümel');
  ok(r.glow<.6*r.n&&r.gfar===0,t+'Leuchten nur an der Figur ('+r.glow+' Pixel, '+r.gfar+' ohne Verbindung)');
  ok(r.grey===0,t+'kein eingeschlossener Hintergrund')});
{const tops=R.map(r=>HSD.ay-r.top);ok(Math.max(...tops)-Math.min(...tops)<70,'Figurenhöhen ähnlich (gleicher Maßstab)')}

console.log('3) Werkzeug');
{const src=path.join(ROOT,'raw_assets','heroes_sheet_24.png');ok(fs.existsSync(src),'Bogen raw_assets/heroes_sheet_24.png vorhanden');
  if(fs.existsSync(src)){const tmp=TMP;
    ok(masks.slice(0,24).every(f=>fs.existsSync(f)),'Werkzeug liefert Figur-Masken (--masken) für die 24 Bogen-Helden');
    ok(fs.readFileSync(path.join(tmp,'heldsprites.js'),'utf8')===rd('heldsprites.js'),'Werkzeug (helden.py + alchemist.py + fluchweber.py + berserker.py + anker.py) erzeugt dieselben Maße');
    ok(HSD.list.every(m=>Buffer.compare(fs.readFileSync(path.join(tmp,m.f)),fs.readFileSync(path.join(dir,m.f)))===0),'Werkzeug erzeugt dieselben 36 Bilder (deterministisch)');
    fs.rmSync(tmp,{recursive:true,force:true})}}

console.log('4) Quelltext');
const D=rd('draw.js'),G=rd('guard.js'),I=rd('index.html');
const ord=['roster.js','heldsprites.js','draw.js'].map(f=>I.indexOf('src="'+f+'"'));ok(ord.every((v,i)=>v>0&&(i===0||v>ord[i-1])),'Ladereihenfolge roster → heldsprites → draw');
ok(/\['Helden-Sprites',\(\)=>HSPR\.IMG,9,40\]/.test(G),'Sprites in guard.js angemeldet (9 MB, 40 bleiben immer; guard.js unverändert, die 6 Pack-Sprites sind verkleinert und werden zuerst verdrängt, §108)');
ok(I.indexOf('src="abysprites.js"')>I.indexOf('src="heldsprites.js"')&&I.indexOf('src="abysprites.js"')<I.indexOf('src="draw.js"'),'abysprites.js direkt nach heldsprites.js, vor draw.js');
ok(/const hsdE=id=>/.test(D),'Zugriff hsdE für Sprite-Maße (HSD oder HSDX)');
{const a=D.indexOf('if(SP){const K=HSPR.K'),b=D.indexOf('else if(isArt)',a);const blk=D.slice(a,b);
  ok(a>0&&b>a&&!/new |createElement|=>|\.push\(|Math\.random/.test(blk),'Sprite-Zweig in drawHero ohne neue Objekte')}
ok(/if\(!heroSprite\(h\)\)heroBack\(/.test(D),'alte Rückenteile nicht unter dem Sprite');
ok(/ARMFX\.draw\(c,h,im,dx,dy,dw,dh,t,\(hsdE\(h\.id\)\|\|HSD\.list\[0\]\)\.neck\)/.test(D),'Rüstungs-Schimmer ab Stufe 10 auf dem Sprite');
ok(/heroSpritesReady\(\)\{if\(typeof PCACHE!=='undefined'\)PCACHE\.clear\(\);if\(typeof HLAY!=='undefined'\)HLAY\.clear\(\)/.test(D),'nach dem Laden: Porträts und Layout neu');

if(!PORT){console.log(`${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0)}

(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:412,height:860}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(2000);
  const r=await pg.evaluate(async()=>{const W=ms=>new Promise(z=>setTimeout(z,ms));for(let i=0;i<80&&(HSPR.ok<HSD.n||HSPR.dv<(typeof HSDX!=='undefined'?HSDX.n:0));i++)await W(100);
    const out={n:HSD.n,nx:typeof HSDX!=='undefined'?HSDX.n:0,dv:HSPR.dv,nh:HEROES.length,ok:HSPR.ok,size:HSPR.IMG.size,feet:[],tops:[],dark:[],box:[]};
    const cv=document.createElement('canvas');cv.width=300;cv.height=260;const c=cv.getContext('2d');
    const scan=()=>{const d=c.getImageData(0,0,300,260).data;let lo=-1,hi=999,sum=0,cnt=0;for(let y=0;y<260;y++)for(let x=0;x<300;x++){const a=d[(y*300+x)*4+3];if(a>40){if(y>lo)lo=y;if(y<hi)hi=y;sum+=d[(y*300+x)*4]+d[(y*300+x)*4+1]+d[(y*300+x)*4+2];cnt++}}return{lo,hi,mean:cnt?sum/cnt/3:0}};
    for(const h of HEROES){c.clearRect(0,0,300,260);const f=formOf(h,4);f.r=Math.min(f.r,7);drawHero(c,f,150,220,1.6,0);const s=scan();out.feet.push(s.lo);out.tops.push(s.hi);
      out.box.push(HLAY.box(formOf(h,4)).b)}
    /* Stufe 9 gegen 14 (gleiches Bild, gleiche Zeit): 14 ist dunkler */
    for(const id of[0,9,22]){const m=[];for(const ev of[8,13]){c.clearRect(0,0,300,260);drawHero(c,formOf(HEROES[id],ev),150,220,1.6,0.5);m.push(scan().mean)}out.dark.push(m)}
    /* Kampf und Heldenseite */
    if(typeof endStory==='function')try{endStory()}catch(e){}save.tut=new Proxy({},{get:()=>1});
    for(const h of HEROES)save.owned[h.id]={lv:30,xp:0,aw:0,at:h.id,ev:h.id%14};save.team=[0,5,10,15,20];
    const sd=customStage({L:10,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde'}]],music:'battle'});startBattle(sd);await W(800);
    out.battle=heroes.length;openDetail(HEROES[7]);await W(600);out.detail=!document.getElementById('detail').hidden;
    out.pc=typeof PCACHE!=='undefined'?PCACHE.size:-1;return out});
  ok(r.n===36&&r.nx===11&&r.n+r.nx===r.nh&&r.ok===r.n&&r.dv===r.nx&&r.size===r.nh,'alle '+r.nh+' Sprites geladen ('+r.ok+' Dateien + '+r.dv+' abgeleitete, Map '+r.size+', Helden '+r.nh+')');   /* seit 4.44 (§95) 36 aus HSD + 4 aus HSDX */
  const f0=r.feet[0];ok(r.feet.every(v=>Math.abs(v-f0)<=2),'gleiche Fußlinie für alle '+r.feet.length+' im Zeichner ('+Math.min(...r.feet)+'–'+Math.max(...r.feet)+')');
  ok(r.box.every(v=>v===r.box[0]),'gleicher Fußpunkt im Layout (HLAY)');
  ok(r.dark.every(([a,z])=>z<a),'Stufe 14 dunkler als Stufe 9 (schwarze Rüstung)');
  ok(r.battle===5,'Kampf mit Sprite-Helden');ok(r.detail,'Heldenseite offen');
  ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3).join(' | '));
  console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
