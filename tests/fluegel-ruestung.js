/* Tests für Patch 0.21 B: Flügel ab Stufe 8 (ab 9 unverändert), keine Kronen über dem Kopf, keine Nebenkästchen,
   Schimmer-Rüstung 10–13, schwarz leuchtende Rüstung mit roter Kante auf 14, Stufen 5–7 unverändert.
   Stand heute (CLAUDE.md §25/§26, §34, §80, §89, §93): Bild-Helden (Roster, alle h.r=1, Stufe über ev), die schwarze Schicht der Stufe 14
   deckt die ganze Figur samt Kopf und Helm (headMul 1, keine Kante am Hals), keine Blitze mehr auf der Figur (4.38), über dem Kopf nur die Randlinie.
   Aufruf: node tests/fluegel-ruestung.js <www-Ordner> [Port]
   Ohne Port: Daten und Quelltext. Mit Port (Server auf <www>, Playwright): echtes Zeichnen, Pixelprüfung, 11 Elemente, Cache-Grenzen. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}else if(process.env.V)console.log('  ok',m)};
const ctx={console,Math,module:{exports:{}}};vm.createContext(ctx);vm.runInContext(rd('data.js'),ctx);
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
{for(let t=10;t<=14;t++)for(const l of['crest','halo','sig','flow','wings','orbit','wfx','streak'])ok(!C[t].layers.includes(l),'Stufe '+t+' ohne '+l);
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
  await pg.goto(`http://localhost:${PORT}/index.html`);
  /* Bild-Helden (§26) laden asynchron: erst messen, wenn alle Sprites da sind, sonst zeichnet drawHero die alte Figur */
  const spr=await pg.waitForFunction(()=>typeof HSPR!=='undefined'&&typeof HSD!=='undefined'&&HSPR.ok>=HSD.n,null,{timeout:15000}).then(()=>true,()=>false);
  ok(spr,'Helden-Sprites geladen');
  const r=await pg.evaluate(async()=>{if(typeof endStory==='function')try{endStory()}catch(e){}
    const formAt=(h,r)=>{for(let ev=0;ev<14;ev++){const f=formOf(h,ev);if(f.r===r)return f}return formOf(h,r-h.r)};
    const S=2,CW=220,CH=260,cv=document.createElement('canvas');cv.width=CW*S;cv.height=CH*S;const c=cv.getContext('2d');
    const paint=(u,t)=>{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);drawHero(c,u,CW*S/2,(CH-20)*S,S,t)};
    const draw=(u,t)=>{paint(u,t);return c.getImageData(0,0,cv.width,cv.height).data};
    const px=(d,x0,y0,x1,y1,f)=>{let k=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*cv.width+x)*4;if(f(d[i],d[i+1],d[i+2],d[i+3]))k++}return k};
    const Y=hy=>Math.round((CH-20+hy)*S),X=hx=>Math.round(CW*S/2+hx*S);
    /* Schwertträger = Gruppe „Schwert und Schild“ (Tank, RST.GROUPS[0]). Seit dem Roster (§25) haben alle Helden h.r=1, die Stufe kommt über ev. */
    const out={};const h=HEROES.find(x=>!x.cat&&x.w==='schild'),warm=[];if(!h)return{noHero:1};out.id=h.id;
    for(const r of[5,7,8,9,10,12,14,20])warm.push(formAt(h,r));for(const u of warm)draw(u,.5);await new Promise(z=>setTimeout(z,300));
    /* a) über dem Kopf (Krone): Kopfspalte x ±12. Bild-Helden sind verschieden hoch (§11), darum liegt die Zone über der gemessenen Kopf-Oberkante
          der Stufe 9 (28 Einheiten hoch, 3 Einheiten Abstand für die erlaubte Randlinie, §93). Stufe 14 und 20 gegen Stufe 9 vergleichen. */
    const d9=draw(formAt(h,9),.5),d14=draw(formAt(h,14),.5),d20=draw(formAt(h,20),.5);
    let hTop=cv.height;for(let y=0;y<cv.height&&hTop===cv.height;y++)for(let x=X(-12);x<X(12);x++)if(d9[(y*cv.width+x)*4+3]>200){hTop=y;break}
    out.hTop=(hTop-Y(0))/S;const cz=d=>px(d,X(-12),Math.max(0,hTop-28*S),X(12),hTop-3*S,(r,g,b,a)=>a>200);out.top9=cz(d9);out.top14=cz(d14);out.top20=cz(d20);
    /* b) 14, nur die Rüstung (Stufen-Glanz §93 aus, dessen Randlinie ist ebenfalls rot): rote Kante am Körper (neu gegenüber Stufe 9).
          Seit 0.30 (§34, headMul 1) deckt die schwarze Schicht auch Kopf und Helm: der Kopf dunkelt wie der Körper, keine helle Kante am Hals
          (Kopfspalte zwischen Kopf-Oberkante und Hals, nur deckende Pixel). */
    const GZ=typeof SGLFX!=='undefined'?SGLFX:null;let dA;if(GZ)GZ.on=false;try{dA=draw(formAt(h,14),.5)}finally{if(GZ)GZ.on=true}
    const red=(d,i)=>d[i+3]>120&&d[i]>180&&d[i+1]<90&&d[i+2]<100;
    {let k=0;for(let y=Y(-36);y<Y(10);y++)for(let x=X(-40);x<X(40);x++){const i=(y*cv.width+x)*4;if(red(dA,i)&&!red(d9,i))k++}out.redBody=k}
    const yN=Math.round(Y((HSD.list[h.id].neck*HSD.h-HSD.ay)*HSPR.K));
    const lumR=(x0,y0,x1,y1)=>{let a=0,z=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*cv.width+x)*4;if(d9[i+3]>220&&dA[i+3]>220){a+=d9[i]+d9[i+1]+d9[i+2];z+=dA[i]+dA[i+1]+dA[i+2]}}return a?z/a:1};
    out.headR=lumR(X(-12),hTop,X(12),yN);out.bodyR=lumR(X(-14),Y(-34),X(14),Y(-4));
    /* c) Glanz: Stufe 12 heller auf dem Körper als Stufe 9 (mittlere Helligkeit unter dem Hals, nur deckende Pixel) */
    const lum=d=>{let s=0,k=0;for(let y=Y(-34);y<Y(-4);y++)for(let x=X(-14);x<X(14);x++){const i=(y*cv.width+x)*4;if(d[i+3]>220){s+=d[i]+d[i+1]+d[i+2];k++}}return k?s/k:0};
    const L9=lum(d9);let L12=0;for(const t of[.1,.6,1.1,1.6,2.1,2.6]){L12=Math.max(L12,lum(draw(formAt(h,12),t)))}out.L9=L9;out.L12=L12;
    /* d) Seiten: keine Nebenkästchen (Platten) – Stufe 7 gegen 8 neben der Figur bei x ±(46…76), y −70…−20. Bild-Helden reichen mit Schild und Waffe
          selbst dorthin (§11), deshalb zählt nur, was Stufe 8 an deckenden Flächen neu dazubringt; die Flügel (ab 8) müssen dabei sichtbar sein. */
    const d7=draw(formAt(h,7),.5),d8=draw(formAt(h,8),.5),side=d=>px(d,X(46),Y(-70),X(76),Y(-20),(r,g,b,a)=>a>235)+px(d,X(-76),Y(-70),X(-46),Y(-20),(r,g,b,a)=>a>235);
    out.side7=side(d7);out.side8=side(d8);{let k=0;for(let i=3;i<d7.length;i+=4)if(Math.abs(d8[i]-d7[i])>30)k++;out.wing8=k}
    /* e) 11 Elemente, Rüstung 10–14 und 20 (§80), alle Roster-Helden je Element: Cache bleibt in der Grenze */
    let els=0;for(const el of Object.keys(ELEM)){const gs=HEROES.filter(x=>x.el===el&&!x.cat);if(gs.length)els++;for(const g of gs)for(const r of[10,14,20])paint(formAt(g,r),.7)}
    out.els=els;out.nel=Object.keys(ELEM).length;out.arm=ARMFX.stats();out.wing=WINGFX.stats();
    /* f) Zeichenzeit: 5 Stufe-14-Helden. e) hat die LRU über die Grenze gefüllt und viel Müll erzeugt: ein Bild vorweg und kurz warten,
          gemessen wird der eingeschwungene Zustand (nicht das Neubauen der Masken und die Speicherbereinigung danach) */
    /*    Bestes von 3 Durchgängen zu je 60 Bildern: parallel laufende Tests auf derselben Maschine verfälschen sonst die Zeit. */
    paint(formAt(h,14),.01);await new Promise(z=>setTimeout(z,400));paint(formAt(h,14),.02);out.ms=1e9;
    for(let run=0;run<3;run++){const t0=performance.now();for(let i=0;i<60;i++){c.setTransform(1,0,0,1,0,0);for(let k=0;k<5;k++)drawHero(c,formAt(h,14),60+k*80,400,1,i/30)}
      out.ms=Math.min(out.ms,(performance.now()-t0)/60);await new Promise(z=>setTimeout(z,50))}
    return out});
  if(r.noHero){ok(false,'kein Held der Gruppe „Schwert und Schild“ gefunden');console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(1)}
  ok(r.top14<=r.top9+4&&r.top20<=r.top9+4,'keine Krone über dem Kopf auf 14 und 20 (deckende Pixel über der Kopf-Oberkante '+r.hTop+': 14 '+r.top14+', 20 '+r.top20+' / Stufe 9: '+r.top9+')');
  ok(r.redBody>20,'Stufe 14: rote Rüstungskante am Körper ('+r.redBody+' neue rote Pixel)');
  ok(r.headR<.8&&r.headR<=r.bodyR+.1,'Stufe 14: schwarze Schicht deckt Kopf und Helm wie den Körper, keine Kante am Hals (Helligkeit 14/9: Kopf '+r.headR.toFixed(2)+', Körper '+r.bodyR.toFixed(2)+')');
  ok(r.L12>r.L9+3,'Stufe 12 schimmert heller als 9 ('+r.L12.toFixed(0)+' / '+r.L9.toFixed(0)+')');
  ok(r.wing8>100,'Flügel auf Stufe 8 gezeichnet ('+r.wing8+' Pixel anders als Stufe 7)');
  ok(r.side8-r.side7<40,'keine Nebenkästchen neben der Figur auf Stufe 8 (deckende Pixel '+r.side8+' / Stufe 7: '+r.side7+')');
  ok(r.els===r.nel&&r.nel===11,'Rüstung für alle 11 Elemente gezeichnet ('+r.els+'/'+r.nel+')');
  ok(r.arm.cache<=r.arm.lim&&r.wing.cache<=r.wing.lim,'Caches in der Grenze (Rüstung '+r.arm.cache+'/'+r.arm.lim+', Flügel '+r.wing.cache+'/'+r.wing.lim+')');
  ok(r.ms<8,'5 Helden auf Stufe 14: '+r.ms.toFixed(2)+' ms je Bild');ok(errs.length===0,'keine Seitenfehler '+errs.slice(0,2));
  console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
