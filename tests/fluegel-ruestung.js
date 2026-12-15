/* Tests für Patch 0.21 B: Flügel ab Stufe 8 (ab 9 unverändert), keine Kronen über dem Kopf, keine Nebenkästchen,
   Schimmer-Rüstung 10–13, schwarz leuchtende Rüstung mit roten Blitzen auf 14, Stufen 5–7 unverändert.
   Aufruf: node tests/fluegel-ruestung.js <www-Ordner> [Port]
   Ohne Port: Daten und Quelltext. Mit Port (Server auf <www>, Playwright): echtes Zeichnen, Pixelprüfung, 11 Elemente, Cache-Grenzen. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}else if(process.env.V)console.log('  ok',m)};
const ctx={console,Math,module:{exports:{}}};vm.createContext(ctx);vm.runInContext(rd('progression.js')+'\n'+rd('data.js'),ctx);
vm.runInContext(rd('tiers.js')+'\n;this.__A=TIER_ARMOR;this.__Q=TIER_QUALITY;this.__C=TIER_CFG;',ctx);
vm.runInContext(rd('wings.js')+'\n;this.__W=WING;',ctx);
const A=ctx.__A,W=ctx.__W,C=ctx.__C;

/* 1) Flügel: erst ab Stufe 8, ab 9 dieselbe Form (gleiches Bild) */
{ok(!W.show(5)&&!W.show(7)&&W.show(8)&&W.show(14),'neue Flügel genau ab Stufe 8');
 const k=r=>W.plan(r,'flut',0,0).key;ok(k(8)!==k(9),'Stufe 8 und 9 unterscheiden sich');for(const r of[10,11,12,13,14])ok(k(r)===k(9),'Flügel Stufe '+r+' = Stufe 9');
 const p=W.plan(14,'glut',0,0);ok(p.pair2===0&&!p.edge,'kein zweites Paar, kein Zackenrand auf hohen Stufen');
 for(const el of['glut','flut','hain','sturm','licht','schatten','frost','erde','zeit','aether','seuche'])ok(W.plan(9,el,0,0).col.tip.length===7,'Flügelfarbe für '+el);
 const e=W.extent(W.plan(9,'flut',0,0));ok(e.y0>W.CFG.headTop,'Flügel ragen nicht über den Kopf ('+e.y0.toFixed(1)+')')}
console.log('1) Flügel');

/* 2) Prestige-Schichten: keine Krone, kein Heiligenschein, keine Zacken-Aufbauten, keine Begleiter */
{for(let t=10;t<=14;t++)for(const l of['crest','halo','sig','flow','wings','wfx','streak'])ok(!C[t].layers.includes(l),'Stufe '+t+' ohne '+l);
for(let t=10;t<=14;t++)ok(C[t].layers.includes('orbit')===(t>=11),'Stufe '+t+(t>=11?' mit':' ohne')+' Begleiter-Schicht (Patch 4.13)');
 for(const q of ctx.__Q)ok(!q.layers.some(l=>['crest','halo','wings','sig'].includes(l)),'Grafikstufe ohne Krone/Aufbau')}
console.log('2) Schichten');

/* 3) Rüstungs-Daten: 10–13 Glanz steigt, Deckkraft bleibt niedrig, 14 schwarz mit roter Kante und Blitzen */
{let pa=0,pb=0;for(let t=10;t<=13;t++){const P=A[t];ok(P.a>=pa&&P.band>=pb,'Glanz steigt bis Stufe '+t);ok(P.a<=.25&&P.band<=.6,'Glanz dosiert auf Stufe '+t);pa=P.a;pb=P.band}
 const P=A[14];ok(P.dark>=.4&&P.dark<=.7&&/^#ff/.test(P.red)&&P.bolts>=2&&P.bolts<=4&&P.fps<=12,'Stufe 14: schwarz, rot, 2–4 Blitze');ok(A.head>=.3&&A.head<=.5,'Kopf bleibt frei')}
console.log('3) Rüstung (Daten)');

/* 4) Quelltext: keine Kronen, keine Platten, Hooks, Reihenfolge, Cache, Bild-Schleife ohne neue Objekte */
{const D=rd('draw.js'),AF=rd('armorfx.js'),WF=rd('wingfx.js'),G=rd('guard.js'),I=rd('index.html');
 ok(/const NOTOP=\{crown:1,tiara:1,halo:1\}/.test(D)&&/const g=NOTOP\[L\.gear\]\?'':L\.gear/.test(D),'gear(): Krone, Diadem, Heiligenschein werden nie gezeichnet');
 const fo=D.slice(D.indexOf('function formOf'),D.indexOf('function formOf')+900);ok(!/'crown'|'halo'|'tiara'/.test(fo.replace("top=['halo','crown','winghelm','horns','tiara']",'')),'formOf setzt keine Krone/Heiligenschein');
 const hf=D.slice(D.indexOf('function heroFront'),D.indexOf('function heroFront')+700);ok(!/plateSpr\(/.test(hf)&&!/highFront\(/.test(hf),'keine schwebenden Platten, keine Vorderschicht');
 ok(/WINGFX\.draw\(c,h,t\)/.test(D)&&/ARMFX\.draw\(c,h,/.test(D),'Hooks für Flügel und Rüstung in drawHero/drawArt');
 ok(/h\.r>=5&&h\.r<8&&gq<1&&AURAK>=1\)elemScene/.test(D)&&/h\.r>=4&&h\.r<8&&!\(artOn/.test(D),'Seitenszenen und Element-Fächer nur bis Stufe 7');
 const ord=['tiers.js','wings.js','draw.js','aurafx.js','wingfx.js','armorfx.js','game.js','guard.js'].map(f=>I.indexOf('src="'+f+'"'));ok(ord.every((v,i)=>v>0&&(i===0||v>ord[i-1])),'Ladereihenfolge');
 ok(/WINGFX\.WCACHE/.test(G)&&/ARMFX\.ARMC/.test(G),'Caches in guard.js');
 for(const [f,s] of[['armorfx.js',AF],['wingfx.js',WF]]){const L=s.slice(s.indexOf('---- BILD-SCHLEIFE'),s.indexOf('ENDE BILD-SCHLEIFE'));ok(L.length>100&&!/new |=>|\.push\(|\.map\(|\.filter\(|\.slice\(|Math\.random/.test(L),f+': Bild-Schleife ohne neue Objekte/Zufall')}
 ok(/Math\.min\(CFG\.hold,r\)/.test(rd('wings.js')),'Flügelform ab hold eingefroren')}
console.log('4) Quelltext');

if(!PORT){console.log(`${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0)}

/* 5) Browser: echtes Zeichnen */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({viewport:{width:500,height:800}})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1200);
  const r=await pg.evaluate(async()=>{if(typeof endStory==='function')try{endStory()}catch(e){}
    const formAt=(h,r)=>{for(let ev=0;ev<14;ev++){const f=formOf(h,ev);if(f.r===r)return f}return formOf(h,r-h.r)};
    const S=2,CW=220,CH=260,cv=document.createElement('canvas');cv.width=CW*S;cv.height=CH*S;const c=cv.getContext('2d');
    const draw=(u,t)=>{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);drawHero(c,u,CW*S/2,(CH-20)*S,S,t);return c.getImageData(0,0,cv.width,cv.height).data};
    const px=(d,x0,y0,x1,y1,f)=>{let k=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*cv.width+x)*4;if(f(d[i],d[i+1],d[i+2],d[i+3]))k++}return k};
    const Y=hy=>Math.round((CH-20+hy)*S),X=hx=>Math.round(CW*S/2+hx*S);
    const out={};const h=HEROES.find(x=>x.r===5&&!x.cat&&x.w==='schwert'),warm=[];
    for(const r of[5,7,8,9,10,12,14])warm.push(formAt(h,r));for(const u of warm)draw(u,.5);await new Promise(z=>setTimeout(z,300));
    /* a) über dem Kopf (Krone): Bereich x ±12, y −112…−84 enthält ohne Waffe keine deckenden Pixel einer Krone: Stufe 14 gegen Stufe 9 vergleichen */
    const d9=draw(formAt(h,9),.5),d14=draw(formAt(h,14),.5);out.top9=px(d9,X(-12),Y(-112),X(12),Y(-84),(r,g,b,a)=>a>200);out.top14=px(d14,X(-12),Y(-112),X(12),Y(-84),(r,g,b,a)=>a>200);
    /* b) 14: rote Pixel nur unter dem Hals, Kopfbereich ohne Rot */
    const red=(r,g,b,a)=>a>120&&r>180&&g<90&&b<100;out.redBody=px(d14,X(-40),Y(-36),X(40),Y(10),red);out.redHead=px(d14,X(-20),Y(-80),X(20),Y(-42),red);
    /* c) Glanz: Stufe 12 heller auf dem Körper als Stufe 9 (mittlere Helligkeit unter dem Hals, nur deckende Pixel) */
    const lum=d=>{let s=0,k=0;for(let y=Y(-34);y<Y(-4);y++)for(let x=X(-14);x<X(14);x++){const i=(y*cv.width+x)*4;if(d[i+3]>220){s+=d[i]+d[i+1]+d[i+2];k++}}return k?s/k:0};
    const L9=lum(d9);let L12=0;for(const t of[.1,.6,1.1,1.6,2.1,2.6]){L12=Math.max(L12,lum(draw(formAt(h,12),t)))}out.L9=L9;out.L12=L12;
    /* d) Seiten: keine Nebenkästchen (Platten) – Stufe 7 gegen 8 neben der Figur bei x ±(46…70), y −60…−20 nur Flügel/Aura, keine deckenden Flächen */
    const d7=draw(formAt(h,7),.5),d8=draw(formAt(h,8),.5),side=d=>px(d,X(46),Y(-70),X(76),Y(-20),(r,g,b,a)=>a>235)+px(d,X(-76),Y(-70),X(-46),Y(-20),(r,g,b,a)=>a>235);out.side8=side(d8);
    /* e) 11 Elemente, Rüstung 10–14: Cache bleibt in der Grenze */
    for(const el of Object.keys(ELEM))for(const r of[10,14]){const g=HEROES.find(x=>x.el===el&&x.r===5&&!x.cat);if(g)draw(formAt(g,r),.7)}
    out.arm=ARMFX.stats();out.wing=WINGFX.stats();
    /* f) Zeichenzeit: 5 Stufe-14-Helden */
    const t0=performance.now();for(let i=0;i<60;i++){c.setTransform(1,0,0,1,0,0);for(let k=0;k<5;k++)drawHero(c,formAt(h,14),60+k*80,400,1,i/30)}out.ms=(performance.now()-t0)/60;
    return out});
  ok(r.top14<=r.top9+4,'keine Krone über dem Kopf auf 14 (deckende Pixel '+r.top14+' / Stufe 9: '+r.top9+')');
  ok(r.redBody>20&&r.redHead===0,'Stufe 14: rote Kante/Blitze am Körper ('+r.redBody+'), nicht am Kopf ('+r.redHead+')');
  ok(r.L12>r.L9+3,'Stufe 12 schimmert heller als 9 ('+r.L12.toFixed(0)+' / '+r.L9.toFixed(0)+')');
  ok(r.side8<40,'keine Nebenkästchen neben der Figur auf Stufe 8 ('+r.side8+')');
  ok(r.arm.cache<=r.arm.lim&&r.wing.cache<=r.wing.lim,'Caches in der Grenze (Rüstung '+r.arm.cache+'/'+r.arm.lim+', Flügel '+r.wing.cache+'/'+r.wing.lim+')');
  ok(r.ms<8,'5 Helden auf Stufe 14: '+r.ms.toFixed(2)+' ms je Bild');ok(errs.length===0,'keine Seitenfehler '+errs.slice(0,2));
  console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
