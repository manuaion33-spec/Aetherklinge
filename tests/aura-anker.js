/* Aura und Boden-Siegel sitzen bei ALLEN Helden und Stufen sauber (CLAUDE.md §51, §52).
   Aufruf: node tests/aura-anker.js <www> [Port]   (ohne Port: Daten, Quelltext, reine Rechnung; mit Port zusätzlich im echten Spiel, braucht Playwright). */
const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const hsd=src('heldsprites.js'),draw=src('draw.js'),aur=src('aurafx.js'),lay=src('layout.js'),game=src('game.js');
const HSD=vm.runInNewContext(hsd+';HSD'),HSDX=vm.runInNewContext(hsd+';'+src('abysprites.js')+';HSDX'),NH=HSD.n+HSDX.n;   /* ab 4.44 (§95): 36 Bild-Sprites + 4 abgeleitete Abyss-Magier */

/* ── Daten: jeder der 36 Sprites hat gx und cy, plausibel ── */
ok(HSD.n===36&&HSD.list.length===36,'36 Sprite-Einträge');
HSD.list.forEach((e,i)=>ok(typeof e.gx==='number'&&Math.abs(e.gx)<=40&&e.cy>40&&e.cy<100,'hero_'+(i+1)+': gx '+e.gx+' und cy '+e.cy+' plausibel'));
HSD.list.forEach((e,i)=>ok(typeof e.fx==='number'&&Math.abs(e.fx)<=20,'hero_'+(i+1)+': fx '+e.fx+' (Fußmitte) plausibel'));
ok(HSDX.from===36&&HSDX.n===11&&NH===47,'HSDX: 11 abgeleitete Sprites ab id 36 (4 Abyss, 6 Pack, Jin), zusammen 47');
HSDX.list.forEach((e,j)=>{const b=HSD.list[e.src];ok(e.gx===-(b.gx||0)&&e.fx===-(b.fx||0)&&e.cy===b.cy&&e.bh===b.bh,'abgeleitet '+(36+j)+': gx/fx gespiegelt von hero_'+(e.src+1)+', cy und bh übernommen');
  ok(Math.abs(e.gx)<=40&&e.cy>40&&e.cy<100&&Math.abs(e.fx)<=20,'abgeleitet '+(36+j)+': gx '+e.gx+', cy '+e.cy+', fx '+e.fx+' plausibel')});
ok(HSD.list.some(e=>Math.abs(e.gx)>=15)&&HSD.list.some(e=>Math.abs(e.gx)<=1),'gx streut: es gibt Helden mit Schild/Axt (|gx|≥15) und mittige (≤1), sonst wäre die Messung wertlos');
try{const o=cp.execFileSync('python3',[path.join(__dirname,'..','tools','anker.py'),W,'--pruefen'],{encoding:'utf8'});ok(/stimmen bei allen 36/.test(o),'gx und fx stimmen mit den Bildern überein (tools/anker.py --pruefen)')}
catch(e){ok(false,'gx veraltet gegenüber den Bildern: '+String(e.stdout||e.message).slice(0,100))}

/* ── reine Rechnung: heroAnchor (Begrenzung, Rückfall, Nachschlagen) ── */
const ctx={HSD,HSDX,HSPR:{K:.6},console};vm.createContext(ctx);
const part=draw.slice(draw.indexOf('const HANCH_CFG'),draw.indexOf('const heroSprite=h=>'));
vm.runInContext(part+';this.heroAnchor=heroAnchor;this.CFG=HANCH_CFG',ctx);const A=ctx.heroAnchor,C=ctx.CFG;
ok(A(null)===A({}),'Rückfall ohne Sprite: immer dasselbe feste Objekt (keine Zuteilung)');
ok(A({id:0}).x===0&&A({id:0}).y===C.ty,'Rückfall: Mitte 0 und Körpermitte TY');
ok(A({id:4,rst:1})===A({id:4,rst:1}),'Nachschlagen liefert dasselbe Objekt (kein neues pro Aufruf)');
ok(Object.isFrozen(A({id:4,rst:1})),'Anker ist eingefroren');
for(let i=0;i<NH;i++){const a=A({id:i,rst:1});ok(Math.abs(a.x)<=C.gxMax&&a.y>=C.gyMin&&a.y<=C.gyMax,'hero_'+(i+1)+': Anker in den Grenzen ('+a.x.toFixed(1)+' / '+a.y.toFixed(1)+')')}
ok(A({id:4,rst:1}).x===-C.gxMax&&A({id:0,rst:1}).x>0,'Axt links (Held 5): auf −gxMax begrenzt; Schild links/Schwert rechts (Held 1): rechts');
ok(Math.abs(A({id:0,rst:1}).y-HSD.list[0].cy*.6)<1e-9,'Höhe der Aura = cy · K je Sprite');
for(let j=0;j<HSDX.n;j++){const e=HSDX.list[j],a=A({id:36+j,rst:1}),b=A({id:e.src,rst:1});ok(a!==ctx.heroAnchor({})&&Math.abs(a.y-Math.min(C.gyMax,Math.max(C.gyMin,e.cy*.6)))<1e-9&&Math.abs(a.x+b.x)<1e-9&&a.r===b.r,'abgeleitet '+(36+j)+': Anker aus HSDX (nicht Rückfall), waagrecht gespiegelt zur Basis hero_'+(e.src+1))}
ok(/const hsdE=id=>/.test(draw)&&/const e=hsdE\(h\.id\)/.test(draw),'heroAnchor liest die Maße über hsdE (HSD oder HSDX)');
for(let i=0;i<NH;i++){const a=A({id:i,rst:1});ok(Math.abs(a.fx)<=C.fxMax&&a.fy===C.fy&&a.r>=C.rMin&&a.r<=C.rMax,'hero_'+(i+1)+': Fußmitte, Fußhöhe und Mantelgröße in den Grenzen (fx '+a.fx.toFixed(1)+', r '+a.r.toFixed(1)+')')}
ok(A({}).r===C.r&&A({}).fx===0&&A({}).fy===0,'Rückfall: Mantelgröße C.r, Füße ohne Versatz');
{const r=[...Array(NH).keys()].map(i=>A({id:i,rst:1}).r);ok(Math.max(...r)-Math.min(...r)>=3,'Mantelgröße folgt der Körperhöhe der Sprites (Spanne '+(Math.max(...r)-Math.min(...r)).toFixed(1)+')')}

/* ── Quelltext: Aura liest den Anker, Boden-Platz im Layout ── */
const loop=aur.slice(aur.indexOf('function under'),aur.indexOf('ENDE BILD-SCHLEIFE'));
ok(/heroAnchor\(u\)/.test(loop)&&/ax-g\.cx\*k/.test(loop)&&/cy=y-\(A\?A\.y:AURA\.CFG\.TY\)\*s/.test(loop),'AURFX.under zentriert auf Massenmitte und Körperhöhe des Sprites');
ok(/R=A\?A\.r:AURA\.CFG\.R/.test(loop)&&/k=R\*L\.sz\*s\*gs\/d\.hh/.test(loop),'Mantelgröße aus der Körperhöhe des Sprites (A.r), nicht aus einer festen Zahl');
ok(/imageSmoothingEnabled=true;c\.imageSmoothingQuality='high'/.test(loop)&&!/imageSmoothingEnabled=false/.test(loop),'Aura wird immer weich und hochwertig skaliert (nie grob)');
ok(/imageSmoothingQuality=sq/.test(loop),'Glättungs-Einstellung der Zeichenfläche wird zurückgesetzt');
{const ov=aur.slice(aur.indexOf('function over'),aur.indexOf('ENDE BILD-SCHLEIFE'));
 ok(/q>=2\)return/.test(ov)&&/c\.clip\(\)/.test(ov)&&/AURA\.CFG\.wrapW/.test(ov)&&/AURA\.CFG\.wrapA/.test(ov),'vorderer Mantelsaum: nicht auf Sparsam, auf die Ränder begrenzt, Breite und Deckkraft aus der Konfiguration');
 ok(!/new |\.map\(|\.filter\(|\.push\(|=>/.test(ov),'Mantelsaum ohne neue Objekte im Bild')}
{const ad=src('auradata.js'),m=/R:(\d+)/.exec(ad);ok(m&&+m[1]>=50&&+m[1]<=62,'Rückfall-Radius der Aura eng am Körper (R '+(m&&m[1])+', vorher 66)')}
{const AUS=vm.runInNewContext(src('aurasheets.js')+';AUS');const ks=Object.keys(AUS);ok(ks.length>=16&&ks.every(k=>AUS[k].fh>=160),'alle '+ks.length+' Aura-Atlanten mit mindestens 160 Pixel Bildhöhe (vorher 112, wirkte hochgezogen)')}
{const t=fs.readFileSync(path.join(__dirname,'..','tools','auren.py'),'utf8');ok(/^FH = 160 /m.test(t),'tools/auren.py erzeugt FH 160 (größer sprengt das Limit für www/img)')}
ok(/ASCFX|A\.fx\*s/.test(src('ascendfx.js'))&&/x\+=A\.fx\*s;y-=A\.fy\*s/.test(src('ascendfx.js')),'Aufstiegs-Siegel auf der Fußmitte');
ok(/const GA=heroAnchor\(h\);c\.translate\(GA\.fx,-GA\.fy\)/.test(draw)&&/c\.translate\(-GA\.fx,GA\.fy\)/.test(draw),'drawHero: Schatten und Boden-Siegel auf der Fußmitte');
ok(/AURFX\.over\(c,h,p\.x,p\.y,p\.s,time\)/.test(game)&&/AURFX\.over\(c,fh,x,y,s,time,/.test(game),'Mantelsaum im Kampf und auf der Heldenseite aufgerufen');
ok(!/new |\.map\(|\.filter\(|\.push\(|=>/.test(loop),'Bild-Schleife der Aura ohne neue Objekte');
ok(/gb:HLAY\.CFG\.ground/.test(game)&&/ground:16/.test(lay)&&/Math\.max\(b\.b\*bs,o\.gb\|\|0\)/.test(lay),'Heldenseite reserviert Platz für das Boden-Siegel');
{const c2={};vm.createContext(c2);vm.runInContext(lay+';this.L=HLAY',c2);const L=c2.L,o={};
 L.fit(o,{l:50,r:50,t:100,b:6},0,0,400,300,{bs:.3,gb:19,pad:0});ok(Math.abs(o.y+19*o.s-300)<1e-9,'fit: Boden-Siegel (gb Einheiten) liegt ganz in der Fläche, auch bei kleinem b.b');
 L.fit(o,{l:50,r:50,t:100,b:30},0,0,400,300,{bs:1,gb:19,pad:0});ok(Math.abs(o.y+30*o.s-300)<1e-9,'fit: größeres b.b gewinnt (kein doppelter Platz)');
 const r1={},r2={};L.fit(r1,{l:50,r:50,t:100,b:6},0,0,400,300,{bs:.3,pad:0});L.fit(r2,{l:50,r:50,t:100,b:6},0,0,400,300,{bs:.3,gb:0,pad:0});ok(r1.s===r2.s&&r1.y===r2.y,'fit ohne gb verhält sich wie vorher (andere Ansichten unverändert)')}
ok(!/gb:/.test(game.replace(/HLAY\.fit\(DLAY[^;]*;/,'')),'nur die Heldenseite setzt gb (Team, Lexikon, Beschwörung unverändert)');

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler (ohne Browser)');process.exit(bad?1:0)}

/* ── im echten Spiel: alle 46 Helden × Stufen 5, 9, 13, 14 ── */
const {chromium,devices}=require('playwright');
(async()=>{
const b=await chromium.launch(),pg=await(await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);
await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(2200);await pg.evaluate(()=>{try{closeModal()}catch(e){}});
await pg.waitForFunction(()=>HSPR.ok===HSD.n&&HSPR.dv===HSDX.n,null,{timeout:30000}).catch(()=>{});
await pg.waitForTimeout(500);
const R=await pg.evaluate(async()=>{
  const out=[],cv=document.createElement('canvas');cv.width=600;cv.height=520;const c=cv.getContext('2d',{willReadFrequently:true});
  const cen=(draw)=>{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,600,520);draw();const d=c.getImageData(0,0,600,520).data;let sx=0,sa=0,mx=0;
    for(let i=3;i<d.length;i+=4)if(d[i]>mx)mx=d[i];const th=Math.max(20,mx*.35);let t=520,bt=-1;   /* Band: nur kräftige Pixel (blasse Funken am Rand zählen nicht, wie in tools/auren.py) */
    for(let y=0;y<520;y++)for(let x=0;x<600;x++){const a=d[(y*600+x)*4+3];if(a>20){sa+=a;sx+=x*a}if(a>=th){if(y<t)t=y;if(y>bt)bt=y}}
    return sa?{x:sx/sa,y:(t+bt)/2,a:sa}:null};   /* x: Schwerpunkt, y: Mitte des Inhaltsbands */
  const X=300,Y=400;
  /* Auren laden bei erstem Gebrauch: einmal alle Schichten anfordern und warten, dann messen */
  for(let id=0;id<HEROES.length;id++)for(const ev of[5,9,13,14]){const h=HEROES[id];if(h)AURFX.under(c,{...formOf(h,ev-h.r),i:0},X,Y,1,0,0)}
  await new Promise(r=>setTimeout(r,2500));
  for(let id=0;id<HEROES.length;id++)for(const ev of[5,9,13,14]){
    const h=HEROES[id];if(!h)continue;const fh={...formOf(h,ev-h.r),i:0};
    /* Figur allein (ohne Aura): Massenmitte; Aura allein: Mitte der Pixel */
    const fig=cen(()=>drawHero(c,fh,X,Y,1,0));
    let au=null;for(let k=0;k<20&&!au;k++){au=cen(()=>AURFX.under(c,fh,X,Y,1,0,0));if(!au)await new Promise(r=>setTimeout(r,50))}
    out.push({id,ev,name:h.name,rst:!!fh.rst,fig:fig&&{x:fig.x-X,y:Y-fig.y},au:au&&{x:au.x-X,y:Y-au.y},an:heroAnchor(fh)})}
  return out});
const sp=R.filter(r=>r.rst);ok(sp.length>=47*4*.9&&R.some(r=>r.id===45&&r.rst),'Sprite-Helden in der Prüfmenge ('+sp.length+')');
let worstX=0,worstY=0,nn=0;
for(const r of R){if(!r.fig||!r.au){ok(false,r.name+' ev'+r.ev+': Aura oder Figur leer');continue}
  /* Aura-Mitte folgt dem Anker (x) und der Körperhöhe (y); Streuung der Aura-Sheets selbst ist begrenzt */
  const dx=r.au.x-r.an.x,dy=r.au.y-r.an.y;worstX=Math.max(worstX,Math.abs(dx));worstY=Math.max(worstY,Math.abs(dy));nn++;
  ok(Math.abs(dx)<=6,r.name+' (hero_'+(r.id+1)+') ev'+r.ev+': Aura waagrecht auf dem Anker (Abweichung '+dx.toFixed(1)+')');
  ok(Math.abs(dy)<=16,r.name+' ev'+r.ev+': Aura senkrecht auf der Körpermitte (Abweichung '+dy.toFixed(1)+'; Sheets mit hohen dünnen Spitzen, z. B. Frost, liegen bis 15 höher als ihre Masse)');
  /* Aura gegen die gemalte Figur: nur gegen Sprite-Helden, deren Masse die Figur eindeutig bestimmt */
  if(r.rst&&r.ev===5)ok(Math.abs(r.fig.y-r.an.y)<=14,r.name+': Körpermitte aus den Sprite-Daten passt zur gemalten Figur ('+r.fig.y.toFixed(1)+' gegen '+r.an.y.toFixed(1)+')');
  if(r.rst)ok(Math.abs(r.au.x-r.fig.x)<=11,r.name+' ev'+r.ev+': Aura und Figurenmasse liegen beieinander (Abstand '+(r.au.x-r.fig.x).toFixed(1)+')')}
console.log('  Aura: größte Abweichung waagrecht '+worstX.toFixed(1)+', senkrecht '+worstY.toFixed(1)+' über '+nn+' Fälle');

/* Das Siegel ist golden (Rot≈Grün); die rosa/roten Blitze der Stufe 14 (Rot weit über Grün), die bis an die Füße reichen, zählen nicht zum Ring. Boden-Kreis über alle 36 Helden: Stufe 14 gegen Stufe 9 mit denselben Pixeln der Figur; was dazukommt (Siegel), liegt mittig unter den Füßen */
const G=await pg.evaluate(async()=>{
  const out=[],cv=document.createElement('canvas');cv.width=600;cv.height=520;const c=cv.getContext('2d',{willReadFrequently:true}),X=300,Y=400;
  const grab=(h,ev)=>{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,600,520);drawHero(c,{...formOf(h,ev-h.r),i:0},X,Y,1,0);return c.getImageData(0,0,600,520).data};
  for(let id=0;id<HEROES.length;id++){const h=HEROES[id];if(!h)continue;
    const lo=grab(h,9),hi=grab(h,14);let x0=600,x1=-1,y0=520,y1=-1;
    for(let y=Y-14;y<Y+26;y++)for(let x=0;x<600;x++){const i=(y*600+x)*4+3;if(hi[i]>50&&lo[i]<10&&hi[i-3]-hi[i-2]<40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
    const a=heroAnchor({...formOf(h,9-h.r),i:0});
    out.push({id,name:h.name,rst:!!h.rst,ring:x1<0?null:{cx:(x0+x1)/2-X,cy:Y-(y0+y1)/2,w:x1-x0},fx:a.fx,fy:a.fy})}
  return out});
let gw=0,gh=0;
for(const r of G){if(!r.ring){ok(false,r.name+': kein Boden-Siegel gefunden');continue}
  const dx=r.ring.cx-r.fx,dy=r.ring.cy-(r.fy-2);gw=Math.max(gw,Math.abs(dx));gh=Math.max(gh,Math.abs(dy));
  ok(Math.abs(dx)<=3,r.name+' (hero_'+(r.id+1)+'): Boden-Siegel waagrecht mittig unter den Füßen (Abweichung '+dx.toFixed(1)+')');
  ok(Math.abs(dy)<=4,r.name+': Boden-Siegel senkrecht auf der Fußhöhe (Abweichung '+dy.toFixed(1)+')');
  ok(r.ring.w>=100&&r.ring.w<=130,r.name+': Siegelbreite plausibel ('+r.ring.w+')')}
console.log('  Boden-Siegel: größte Abweichung waagrecht '+gw.toFixed(1)+', senkrecht '+gh.toFixed(1)+' über '+G.length+' Helden');

/* Mantel: Aura-Höhe gegen gemalte Figur (alle 36 × Stufe 5, 9, 13) und vorderer Saum nur an den Rändern, unterhalb der Körpermitte */
const M=await pg.evaluate(async()=>{
  const out=[],cv=document.createElement('canvas');cv.width=600;cv.height=520;const c=cv.getContext('2d',{willReadFrequently:true}),X=300,Y=400;
  const band=(draw,rel)=>{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,600,520);draw();const d=c.getImageData(0,0,600,520).data;let mx=0;for(let i=3;i<d.length;i+=4)if(d[i]>mx)mx=d[i];
    const th=rel?Math.max(20,mx*.35):40;let t=520,b=-1,l=600,r=-1;for(let y=0;y<520;y++)for(let x=0;x<600;x++)if(d[(y*600+x)*4+3]>=th){if(y<t)t=y;if(y>b)b=y;if(x<l)l=x;if(x>r)r=x}return b<0?null:{t,b,l,r,h:b-t+1}};
  for(let id=0;id<HEROES.length;id++)for(const ev of[5,9,13]){const h=HEROES[id],fh={...formOf(h,ev-h.r),i:0};let au0=null;for(let k=0;k<20&&!au0;k++){au0=band(()=>AURFX.under(c,fh,X,Y,1,0,0),true);if(!au0)await new Promise(r=>setTimeout(r,50))}const fig=band(()=>drawHero(c,fh,X,Y,1,0),false),au=au0,ov=band(()=>AURFX.over(c,fh,X,Y,1,0,0),false),an=heroAnchor(fh);
    out.push({id,ev,name:h.name,figH:fig&&fig.h,auH:au&&au.h,ov:ov&&{l:ov.l-X,r:ov.r-X,t:Y-ov.t,b:Y-ov.b},an,auW:au&&[au.l-X,au.r-X]})}
  return out});
let rmax=0,rmin=9;
for(const r of M){if(!r.figH||!r.auH){ok(false,r.name+' ev'+r.ev+': Aura oder Figur leer');continue}
  const q=r.auH/r.figH;rmax=Math.max(rmax,q);rmin=Math.min(rmin,q);
  ok(q>=.7&&q<=1.4,r.name+' ev'+r.ev+': Aura liegt eng am Körper, Höhe '+(q*100).toFixed(0)+' % der Figur (Mantel, nicht weit darüber hinaus)');
  if(r.ov){ok(r.ov.t<=r.an.y+4,r.name+' ev'+r.ev+': Mantelsaum beginnt erst unterhalb der Körpermitte');
    ok(Math.abs(r.ov.l)>=Math.abs(r.auW[0])*.45||r.ov.l===r.ov.r,r.name+' ev'+r.ev+': Mantelsaum nur an den äußeren Rändern');
    /* gleiche Größe wie die Aura dahinter: Saum reicht höchstens so weit hinaus wie die Aura (±12 %) */
    ok(r.ov.r<=r.auW[1]*1.12+2&&r.ov.l>=r.auW[0]*1.12-2,r.name+' ev'+r.ev+': Mantelsaum hat dieselbe Größe wie die Aura (Saum '+r.ov.l+'…'+r.ov.r+', Aura '+r.auW[0]+'…'+r.auW[1]+')')}}
console.log('  Mantel: Aura-Höhe '+(rmin*100).toFixed(0)+' bis '+(rmax*100).toFixed(0)+' % der Figurenhöhe');

/* Boden-Siegel in der Heldenseite: ganz im Bild, mit und ohne Bänder, alle Grafikarten der Stufen */
const L=[];
for(const [id,ev,cl] of [[0,4,0],[0,13,1],[4,9,0],[31,13,0],[31,13,1],[12,14,1],[20,5,0],[26,13,0],[36,13,0],[38,14,1]]){
  await pg.evaluate(([id,ev,cl])=>{const h=HEROES[id];if(!save.owned[id])gainHero(h,0);save.owned[id].ev=ev>5?ev-h.r:0;openDetail(h);setClean(!!cl)},[id,ev,cl]);
  await pg.waitForTimeout(1000);try{await pg.getByText('Verstanden').click({timeout:500})}catch(e){}await pg.evaluate(([cl])=>setClean(!!cl),[cl]);await pg.waitForTimeout(700);
  L.push(await pg.evaluate(([id,ev,cl])=>{const H=dcv.clientHeight,bh=cl?0:$('dBands').offsetHeight;return{id,ev,cl,y:DLAY.y,s:DLAY.s,bottom:H-bh-2,ring:HLAY.CFG.ground*DLAY.s}},[id,ev,cl]));
  await pg.evaluate(()=>{$('dBack').click()});await pg.waitForTimeout(150)}
for(const r of L)ok(r.y+r.ring<=r.bottom+.5,'hero '+(r.id+1)+' ev'+r.ev+(r.cl?' (sauber)':' (mit Bändern)')+': Boden-Siegel endet über dem unteren Rand ('+(r.y+r.ring).toFixed(0)+' ≤ '+r.bottom+')');
ok(errs.length===0,'keine Seitenfehler '+errs.join('|').slice(0,80));
await b.close();console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
