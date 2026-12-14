/* Aura und Boden-Siegel sitzen bei ALLEN Helden und Stufen sauber (CLAUDE.md §51).
   Aufruf: node tests/aura-anker.js <www> [Port]   (ohne Port: Daten, Quelltext, reine Rechnung; mit Port zusätzlich im echten Spiel, braucht Playwright). */
const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const W=process.argv[2]||'www',PORT=process.argv[3];
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const hsd=src('heldsprites.js'),draw=src('draw.js'),aur=src('aurafx.js'),lay=src('layout.js'),game=src('game.js');
const HSD=vm.runInNewContext(hsd+';HSD');

/* ── Daten: jeder der 32 Sprites hat gx und cy, plausibel ── */
ok(HSD.n===32&&HSD.list.length===32,'32 Sprite-Einträge');
HSD.list.forEach((e,i)=>ok(typeof e.gx==='number'&&Math.abs(e.gx)<=40&&e.cy>40&&e.cy<100,'hero_'+(i+1)+': gx '+e.gx+' und cy '+e.cy+' plausibel'));
ok(HSD.list.some(e=>Math.abs(e.gx)>=15)&&HSD.list.some(e=>Math.abs(e.gx)<=1),'gx streut: es gibt Helden mit Schild/Axt (|gx|≥15) und mittige (≤1), sonst wäre die Messung wertlos');
try{const o=cp.execFileSync('python3',[path.join(__dirname,'..','tools','anker.py'),W,'--pruefen'],{encoding:'utf8'});ok(/stimmt bei allen 32/.test(o),'gx stimmt mit den Bildern überein (tools/anker.py --pruefen)')}
catch(e){ok(false,'gx veraltet gegenüber den Bildern: '+String(e.stdout||e.message).slice(0,100))}

/* ── reine Rechnung: heroAnchor (Begrenzung, Rückfall, Nachschlagen) ── */
const ctx={HSD,HSPR:{K:.6},console};vm.createContext(ctx);
const part=draw.slice(draw.indexOf('const HANCH_CFG'),draw.indexOf('const heroSprite=h=>'));
vm.runInContext(part+';this.heroAnchor=heroAnchor;this.CFG=HANCH_CFG',ctx);const A=ctx.heroAnchor,C=ctx.CFG;
ok(A(null)===A({}),'Rückfall ohne Sprite: immer dasselbe feste Objekt (keine Zuteilung)');
ok(A({id:0}).x===0&&A({id:0}).y===C.ty,'Rückfall: Mitte 0 und Körpermitte TY');
ok(A({id:4,rst:1})===A({id:4,rst:1}),'Nachschlagen liefert dasselbe Objekt (kein neues pro Aufruf)');
ok(Object.isFrozen(A({id:4,rst:1})),'Anker ist eingefroren');
for(let i=0;i<32;i++){const a=A({id:i,rst:1});ok(Math.abs(a.x)<=C.gxMax&&a.y>=C.gyMin&&a.y<=C.gyMax,'hero_'+(i+1)+': Anker in den Grenzen ('+a.x.toFixed(1)+' / '+a.y.toFixed(1)+')')}
ok(A({id:4,rst:1}).x===-C.gxMax&&A({id:0,rst:1}).x>0,'Axt links (Held 5): auf −gxMax begrenzt; Schild links/Schwert rechts (Held 1): rechts');
ok(Math.abs(A({id:0,rst:1}).y-HSD.list[0].cy*.6)<1e-9,'Höhe der Aura = cy · K je Sprite');

/* ── Quelltext: Aura liest den Anker, Boden-Platz im Layout ── */
const loop=aur.slice(aur.indexOf('function under'),aur.indexOf('ENDE BILD-SCHLEIFE'));
ok(/heroAnchor\(u\)/.test(loop)&&/ax-g\.cx\*k/.test(loop)&&/cy=y-\(A\?A\.y:AURA\.CFG\.TY\)\*s/.test(loop),'AURFX.under zentriert auf Massenmitte und Körperhöhe des Sprites');
ok(!/new |\.map\(|\.filter\(|\.push\(|=>/.test(loop),'Bild-Schleife der Aura ohne neue Objekte');
ok(/gb:HLAY\.CFG\.ground/.test(game)&&/ground:19/.test(lay)&&/Math\.max\(b\.b\*bs,o\.gb\|\|0\)/.test(lay),'Heldenseite reserviert Platz für das Boden-Siegel');
{const c2={};vm.createContext(c2);vm.runInContext(lay+';this.L=HLAY',c2);const L=c2.L,o={};
 L.fit(o,{l:50,r:50,t:100,b:6},0,0,400,300,{bs:.3,gb:19,pad:0});ok(Math.abs(o.y+19*o.s-300)<1e-9,'fit: Boden-Siegel (19 Einheiten) liegt ganz in der Fläche, auch bei kleinem b.b');
 L.fit(o,{l:50,r:50,t:100,b:30},0,0,400,300,{bs:1,gb:19,pad:0});ok(Math.abs(o.y+30*o.s-300)<1e-9,'fit: größeres b.b gewinnt (kein doppelter Platz)');
 const r1={},r2={};L.fit(r1,{l:50,r:50,t:100,b:6},0,0,400,300,{bs:.3,pad:0});L.fit(r2,{l:50,r:50,t:100,b:6},0,0,400,300,{bs:.3,gb:0,pad:0});ok(r1.s===r2.s&&r1.y===r2.y,'fit ohne gb verhält sich wie vorher (andere Ansichten unverändert)')}
ok(!/gb:/.test(game.replace(/HLAY\.fit\(DLAY[^;]*;/,'')),'nur die Heldenseite setzt gb (Team, Lexikon, Beschwörung unverändert)');

if(!PORT){console.log(n+' Prüfungen, '+bad+' Fehler (ohne Browser)');process.exit(bad?1:0)}

/* ── im echten Spiel: alle 32 Helden × Stufen 5, 9, 13, 14 ── */
const {chromium,devices}=require('playwright');
(async()=>{
const b=await chromium.launch(),pg=await(await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1})).newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);
await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(2200);await pg.evaluate(()=>{try{closeModal()}catch(e){}});
await pg.waitForFunction(()=>HSPR.ok===HSD.n,null,{timeout:20000}).catch(()=>{});
await pg.waitForTimeout(500);
const R=await pg.evaluate(async()=>{
  const out=[],cv=document.createElement('canvas');cv.width=600;cv.height=520;const c=cv.getContext('2d',{willReadFrequently:true});
  const cen=(draw)=>{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,600,520);draw();const d=c.getImageData(0,0,600,520).data;let sx=0,sa=0,mx=0;
    for(let i=3;i<d.length;i+=4)if(d[i]>mx)mx=d[i];const th=Math.max(20,mx*.35);let t=520,bt=-1;   /* Band: nur kräftige Pixel (blasse Funken am Rand zählen nicht, wie in tools/auren.py) */
    for(let y=0;y<520;y++)for(let x=0;x<600;x++){const a=d[(y*600+x)*4+3];if(a>20){sa+=a;sx+=x*a}if(a>=th){if(y<t)t=y;if(y>bt)bt=y}}
    return sa?{x:sx/sa,y:(t+bt)/2,a:sa}:null};   /* x: Schwerpunkt, y: Mitte des Inhaltsbands */
  const X=300,Y=400;
  /* Auren laden bei erstem Gebrauch: einmal alle Schichten anfordern und warten, dann messen */
  for(let id=0;id<32;id++)for(const ev of[5,9,13,14]){const h=HEROES[id];if(h)AURFX.under(c,{...formOf(h,ev-h.r),i:0},X,Y,1,0,0)}
  await new Promise(r=>setTimeout(r,2500));
  for(let id=0;id<32;id++)for(const ev of[5,9,13,14]){
    const h=HEROES[id];if(!h)continue;const fh={...formOf(h,ev-h.r),i:0};
    /* Figur allein (ohne Aura): Massenmitte; Aura allein: Mitte der Pixel */
    const fig=cen(()=>drawHero(c,fh,X,Y,1,0));
    const au=cen(()=>AURFX.under(c,fh,X,Y,1,0,0));
    out.push({id,ev,name:h.name,rst:!!fh.rst,fig:fig&&{x:fig.x-X,y:Y-fig.y},au:au&&{x:au.x-X,y:Y-au.y},an:heroAnchor(fh)})}
  return out});
const sp=R.filter(r=>r.rst);ok(sp.length>=32*4*.9,'Sprite-Helden in der Prüfmenge ('+sp.length+')');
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

/* Boden-Siegel in der Heldenseite: ganz im Bild, mit und ohne Bänder, alle Grafikarten der Stufen */
const L=[];
for(const [id,ev,cl] of [[0,4,0],[0,13,1],[4,9,0],[31,13,0],[31,13,1],[12,14,1],[20,5,0],[26,13,0]]){
  await pg.evaluate(([id,ev,cl])=>{const h=HEROES[id];if(!save.owned[id])gainHero(h,0);save.owned[id].ev=ev>5?ev-h.r:0;openDetail(h);setClean(!!cl)},[id,ev,cl]);
  await pg.waitForTimeout(1000);try{await pg.getByText('Verstanden').click({timeout:500})}catch(e){}await pg.evaluate(([cl])=>setClean(!!cl),[cl]);await pg.waitForTimeout(700);
  L.push(await pg.evaluate(([id,ev,cl])=>{const H=dcv.clientHeight,bh=cl?0:$('dBands').offsetHeight;return{id,ev,cl,y:DLAY.y,s:DLAY.s,bottom:H-bh-2,ring:19*DLAY.s}},[id,ev,cl]));
  await pg.evaluate(()=>{$('dBack').click()});await pg.waitForTimeout(150)}
for(const r of L)ok(r.y+r.ring<=r.bottom+.5,'hero '+(r.id+1)+' ev'+r.ev+(r.cl?' (sauber)':' (mit Bändern)')+': Boden-Siegel endet über dem unteren Rand ('+(r.y+r.ring).toFixed(0)+' ≤ '+r.bottom+')');
ok(errs.length===0,'keine Seitenfehler '+errs.join('|').slice(0,80));
await b.close();console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
