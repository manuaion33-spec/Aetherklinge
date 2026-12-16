/* Tests für die organischen Blitze (bolt.js, Patch 0.30), rein optisch. Siehe CLAUDE.md §34.
   Aufruf: node tests/blitz.js <www> [Port]
   Ohne Port: Quelltext und reine Logik in einer Sandbox (Erzeugen, Flackern, Pool, Pivot, Speicher).
   Mit Port (Playwright, Server auf <www>): Blitzruf und Stufe-14-Rüstung im echten Kampf. */
const fs=require('fs'),path=require('path'),vm=require('vm');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const B=rd('bolt.js'),SK=rd('skillfx.js'),AR=rd('armorfx.js'),IDX=rd('index.html');

/* ---- Quelltext ---- */
ok(/const BOLT=\(\(\)=>\{/.test(B),'BOLT ist ein Modul');
ok(/const CFG=F\(\{/.test(B)&&/Object\.freeze/.test(B),'Zahlen stehen in einer eingefrorenen Konfiguration');
ok(!/Math\.random/.test(B),'bolt.js: kein Math.random (feste Zahlenfolge je Keim)');
ok(/new Float32Array/.test(B)&&/new Uint16Array/.test(B),'feste typisierte Puffer');
{const i=B.indexOf('function gen('),j=B.indexOf('/* Platz im Ring');const g=B.slice(i,j);
  ok(!/\bnew \w|\.push\(|\.map\(|\.filter\(|\.slice\(|\[\s*\]|\{\.\.\./.test(g.replace(/new Float32Array/g,'')),'gen: keine neuen Objekte oder Listen');
  const k=B.slice(B.indexOf('function draw('),B.indexOf('/* dünne Vorschau'));
  ok(!/\bnew \w|\.map\(|\.filter\(|\.slice\(|\{\.\.\./.test(k),'draw: keine neuen Objekte oder Listen')}
ok(IDX.indexOf('bolt.js')>IDX.indexOf('wingfx.js')&&IDX.indexOf('bolt.js')<IDX.indexOf('armorfx.js'),'bolt.js lädt nach wingfx.js und vor armorfx.js');
ok(/BOLT\.gen\(/.test(SK)&&/BOLT\.show\(/.test(SK)&&/BOLT\.sketch\(/.test(SK)&&/BOLT\.bodyPoint\(/.test(SK),'Blitzruf nutzt erzeugen, zeigen, vorzeichnen und Körperpunkte');
ok(!/function boltPath/.test(SK),'die starre Zackenbahn ist entfernt');
ok(/BOLT\.arc\(/.test(AR)&&/BOLT\.PAL\.red/.test(AR)&&!/function rnd\(/.test(AR),'Stufe-14-Rüstung zeichnet organische rote Blitze');
{const i=AR.indexOf('if(P.dark&&gq<2&&typeof BOLT'),blk=AR.slice(i,AR.indexOf('c.globalAlpha=a0}\n  /* ---- ENDE'));
  ok(i>0&&!/\.clip\(|c\.rect\(/.test(blk),'Rüstungsblitze sind nicht mehr auf die Rüstung (ab Hals) geklippt');ok(/m\.ty/.test(blk)&&/F\.top/.test(blk)&&/F\.side/.test(blk)&&/F\.ground/.test(blk),'Blitzfeld reicht von der obersten Figurenzeile (Helm, Hörner, Waffe) bis zum Boden und seitlich über die Figur hinaus');ok(!/BOLT\.arc\([^)]*\.clip/.test(blk)&&/P\.dark&&gq<2/.test(AR),'nur dunkle Stufen 14–20, nicht auf der sparsamen Stufe');
  ok(/headMul:1,/.test(rd('tiers.js'))&&/hm=P\.dark\?\(P.headMul\|\|0\):0/.test(AR)&&/y<ys\?hm:/.test(AR),'Stufe 14: die dunkle Schicht deckt auch Kopf und Helm gleich stark (keine Kante am Hals)');
  const T14=/field:Object\.freeze\(\{side:([\d.]+),top:([\d.]+),ground:([\d.]+),skip:([\d.]+)\}\)/.exec(rd('tiers.js'));ok(T14&&+T14[1]>=.2&&+T14[2]>=.05&&+T14[3]>=0&&+T14[4]<.5,'Blitzfeld ist in TIER_ARMOR[14] eingestellt (Rand seitlich/oben, Aussetzer unter 50 %)')}

/* ---- reine Logik ---- */
const ctx=vm.createContext({GQ:0,Math:Object.assign(Object.create(Math),{random(){throw new Error('Math.random im Blitz')}})});
vm.runInContext(B+';this.BOLT=BOLT',ctx);const BOLT=ctx.BOLT;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const C=BOLT.CFG,N0=BOLT.N0;
/* Erzeugen: Endpunkte, Grenzen, Gabeln */
let forksSeen=0,cap=0,seeds=60;
for(let s=1;s<=seeds;s++){const sl=BOLT.alloc();const cnt=BOLT.gen(sl,100,0,140,200,s*7919,1);const i=BOLT.info(sl),sg=BOLT.segs(sl);
  cap=Math.max(cap,cnt);if(i.forks>0)forksSeen++;
  ok(i.main===N0&&cnt<=C.maxSeg&&cnt===i.main+i.forks+i.sub,'Seed '+s+': Segmente stimmen und bleiben unter der Grenze');
  if(s<=3){ok(Math.hypot(sg[0][0]-100,sg[0][1])<1e-3&&Math.hypot(sg[N0-1][2]-140,sg[N0-1][3]-200)<1e-3,'Hauptkanal beginnt und endet exakt an den Punkten');
    let cont=true;for(let q=0;q<N0-1;q++)if(Math.hypot(sg[q][2]-sg[q+1][0],sg[q][3]-sg[q+1][1])>1e-3)cont=false;ok(cont,'Hauptkanal ist lückenlos')}}
ok(forksSeen>=seeds*.95,'fast jeder Blitz hat Seitenäste ('+forksSeen+'/'+seeds+')');
ok(cap<=C.maxSeg,'höchstens '+C.maxSeg+' Strecken, gemessen '+cap);
{const a=BOLT.alloc(),b=BOLT.alloc();BOLT.gen(a,0,0,50,300,4242,1);BOLT.gen(b,0,0,50,300,4242,1);ok(JSON.stringify(BOLT.segs(a))===JSON.stringify(BOLT.segs(b)),'gleicher Keim = gleicher Blitz');
  const c2=BOLT.alloc();BOLT.gen(c2,0,0,50,300,4243,1);ok(JSON.stringify(BOLT.segs(a))!==JSON.stringify(BOLT.segs(c2)),'anderer Keim = anderer Blitz')}
{const sl=BOLT.alloc();BOLT.gen(sl,0,0,0,400,9,1);const sg=BOLT.segs(sl);let mx=0;for(let q=0;q<N0;q++)mx=Math.max(mx,Math.abs(sg[q][0]));ok(mx>3&&mx<400*.5,'Pfad weicht seitlich aus, aber nicht beliebig weit ('+mx.toFixed(1)+')')}
/* Gabeln: abwärts, nicht länger als ein Teil des Hauptkanals */
{let okf=true;for(let s=1;s<=30;s++){const sl=BOLT.alloc();BOLT.gen(sl,0,0,0,300,s*31,1);const sg=BOLT.segs(sl),i=BOLT.info(sl);for(let q=i.main;q<i.main+i.forks;q++){if(sg[q][3]<-30)okf=false}}ok(okf,'Gabeln laufen nicht nach oben aus dem Blitz heraus')}
/* Kasten: alle Punkte bleiben innen */
{let inside=true;for(let s=1;s<=40;s++){const sl=BOLT.alloc();BOLT.gen(sl,20,10,90,150,s*13,1,0,0,100,160);for(const g of BOLT.segs(sl))for(const v of[g[0],g[2]])if(v<-1e-3||v>100.001)inside=false;for(const g of BOLT.segs(sl))for(const v of[g[1],g[3]])if(v<-1e-3||v>160.001)inside=false}ok(inside,'mit Kasten bleiben alle Punkte innerhalb (Rüstung)')}
/* Flackern: Wiederentladungen ändern den Pfad, Endpunkte bleiben */
{const sl=BOLT.alloc();BOLT.gen(sl,50,0,80,250,777,1);const a=JSON.stringify(BOLT.segs(sl)),pa=BOLT.segs(sl);
  const cv={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){},set lineWidth(v){},set strokeStyle(v){},set globalAlpha(v){},get globalAlpha(){return 1},set globalCompositeOperation(v){},get globalCompositeOperation(){return'source-over'},set lineJoin(v){},set lineCap(v){}};
  BOLT.show(cv,sl,0,'#f00','#f88','#fff',1,0);const s0=JSON.stringify(BOLT.segs(sl));
  BOLT.show(cv,sl,C.strike.gap*1.2,'#f00','#f88','#fff',1,0);const s1=JSON.stringify(BOLT.segs(sl));
  BOLT.show(cv,sl,C.strike.gap*2.2,'#f00','#f88','#fff',1,0);const s2=JSON.stringify(BOLT.segs(sl));
  ok(s0===a,'erster Schlag zeigt den erzeugten Pfad unverändert');ok(s1!==s0&&s2!==s1,'jede Wiederentladung wechselt den Pfad (Flackern)');
  const sg2=BOLT.segs(sl);ok(Math.hypot(sg2[0][0]-50,sg2[0][1])<1e-3&&Math.hypot(sg2[N0-1][2]-80,sg2[N0-1][3]-250)<1e-3,'Wiederentladung trifft weiter dieselben Endpunkte');
  const before=JSON.stringify(BOLT.segs(sl));BOLT.show(cv,sl,C.strike.gap*2.2+.01,'#f00','#f88','#fff',1,0);ok(JSON.stringify(BOLT.segs(sl))===before,'derselbe Schlag erzeugt nicht jedes Bild neu')}
/* Verlauf: Kern flackert kurz, Restglühen klingt monoton ab */
{const log=[];const cv={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){},set lineWidth(v){},set strokeStyle(v){},set globalAlpha(v){log.push(v)},get globalAlpha(){return 1},set globalCompositeOperation(v){},get globalCompositeOperation(){return'source-over'},set lineJoin(v){},set lineCap(v){}};
  const sl=BOLT.alloc();BOLT.gen(sl,0,0,0,200,5,1);const last=(C.strike.n-1)*C.strike.gap+C.strike.hold;
  const glowAt=age=>{log.length=0;BOLT.show(cv,sl,age,'#f00','#f88','#fff',1,0);log.pop();return log.length?Math.max(...log):0};   /* letzter Wert = Zurücksetzen auf die alte Deckkraft */
  let prev=Infinity,mono=true;for(let a=last+.02;a<last+1.2;a+=.1){const g=glowAt(a);if(g>prev+1e-6)mono=false;prev=g}
  ok(mono,'nach dem letzten Schlag klingt das Leuchten stetig ab (Restglühen)');ok(glowAt(last+.6)>0.001&&glowAt(last+.6)<glowAt(last),'Restglühen ist noch sichtbar, aber schwächer');
  const c1=glowAt(0),c2=glowAt(C.strike.hold+.03);ok(c1>c2,'Kern ist im Schlag hell und fällt dann schnell')}
/* Zeichnen und Entladen ohne neue Objekte (Issue #6: keine Zuteilung im Bild) */
for(const nm of['function draw(','function sketch(','function show(','function arc(','function bodyPoint(']){const i=B.indexOf(nm);let g='';if(i>=0){let d=0,j=B.indexOf('{',i);const k=j;for(;j<B.length;j++){if(B[j]==='{')d++;else if(B[j]==='}'){d--;if(!d)break}}g=B.slice(k,j+1)}
  ok(g.length>20&&!/\bnew \w|\.push\(|\.map\(|\.filter\(|\.slice\(|\{\.\.\.|=>/.test(g),nm.replace('function ','').replace('(','')+': keine neuen Objekte, Listen oder Funktionen')}
/* Ring-Pool: nie mehr als slots belegt, Umlauf ohne Fehler */
{const seen=new Set();for(let i=0;i<C.slots*3;i++){const s=BOLT.alloc();ok(s>=1&&s<=C.slots,'Platz im Ring');seen.add(s)}ok(seen.size===C.slots,'der Ring nutzt genau '+C.slots+' Plätze');ok(BOLT.stats().slots===C.slots,'stats meldet die Platzzahl')}
/* Pivot: Körperpunkte decken die ganze Figur ab, vom Bodenkreis bis über den Kopf, nichts endet am Hals */
{const A=C.arc,hs=1.5;let minY=1e9,maxY=-1e9,minX=1e9,maxX=-1e9;for(let u=0;u<=1.0001;u+=.05)for(let v=0;v<=1.0001;v+=.05){const p=BOLT.bodyPoint(200,300,hs,u,v,50,70,110);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x)}
  ok(maxY<=300-A.low*hs+1e-6&&maxY>=300-A.low*hs-1e-6,'tiefster Punkt liegt knapp über dem Bodenkreis (Fuß-Pivot)');
  ok(minY<=300-110*hs&&minY>=300-110*(1+A.top)*hs-1e-6,'höchster Punkt liegt über dem höchsten Punkt der Figur (Kopf, Helm, Hörner, Waffe), mit kleiner Zugabe ('+((300-minY)/hs).toFixed(1)+' Einheiten)');
  ok(Math.abs(minX-(200-50*hs))<1e-6&&Math.abs(maxX-(200+70*hs))<1e-6,'seitlich genau von links bis rechts der gemessenen Box (Waffe, Flügel)');
  const hn=-(110*.55);ok(minY<300+hn*hs,'die Punkte reichen weit über Halshöhe hinaus');
  const d=BOLT.bodyPoint(0,0,1,.5,1);ok(-d.y>=A.T*.99,'Ersatzmaß ohne gemessene Box deckt trotzdem die ganze Höhe ab');
  ok(A.T>=110&&A.L>=50&&A.R>=50,'Ersatzmaß ist größer als eine Standardfigur (Kopf bis Horn, Waffe)');ok(A.n[2]===0&&A.n[0]>=A.n[1],'weniger Entladungen auf schwächeren Grafikstufen, keine auf sparsam')}
/* Zeichnen: Zustand sauber, Strichzahl begrenzt */
{const st={ga:.7,gc:'source-over',strokes:0,beg:0};const cv={save(){},restore(){},beginPath(){st.beg++},moveTo(){},lineTo(){},stroke(){st.strokes++},get globalAlpha(){return st.ga},set globalAlpha(v){st.ga=v},get globalCompositeOperation(){return st.gc},set globalCompositeOperation(v){st.gc=v},set lineWidth(v){},set strokeStyle(v){},set lineJoin(v){},set lineCap(v){}};
  const sl=BOLT.alloc();BOLT.gen(sl,0,0,0,200,31,1);BOLT.draw(cv,sl,'#f00','#f88','#fff',1,1,1,3);ok(st.ga===.7&&st.gc==='source-over','Zeichenzustand nach dem Blitz wie vorher');ok(st.strokes<=9,'höchstens 9 Striche je Blitz ('+st.strokes+')');
  ctx.GQ=2;st.strokes=0;BOLT.draw(cv,sl,'#f00','#f88','#fff',1,1,1,3);ok(st.strokes<=6,'sparsame Stufe lässt den Leuchthof weg ('+st.strokes+')');ctx.GQ=0;
  st.strokes=0;BOLT.draw(cv,sl,'#f00','#f88','#fff',0,0,1,3);ok(st.strokes===0,'bei Helligkeit 0 wird nichts gezeichnet')}
/* Speicher: keine dauerhafte Zuteilung in der Schleife */
{let gc=null;try{require('v8').setFlagsFromString('--expose-gc');gc=vm.runInNewContext('gc')}catch(e){}
  const cv={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},set lineWidth(v){},set strokeStyle(v){},set globalAlpha(v){},get globalAlpha(){return 1},set globalCompositeOperation(v){},get globalCompositeOperation(){return'source-over'},set lineJoin(v){},set lineCap(v){}};
  const run=k=>{for(let i=0;i<k;i++){const sl=BOLT.alloc();BOLT.gen(sl,0,0,30,200,i*977+1,1);BOLT.show(cv,sl,.01+(i%9)*.02,'#f00','#f88','#fff',1,3,1);BOLT.arc(cv,0,0,20,120,i+5,'#f00','#f88','#fff',1,1,3)}};
  run(2000);if(gc){gc();gc()}const h0=process.memoryUsage().heapUsed;run(20000);if(gc){gc();gc()}const h1=process.memoryUsage().heapUsed;
  ok(!gc||h1-h0<2*1024*1024,'20000 Blitze erzeugen und zeichnen: Heap wächst nicht ('+((h1-h0)/1024).toFixed(0)+' KB)');ok(true,'ohne Math.random gelaufen (sonst wäre ein Fehler geworfen)')}

/* ---- Browser ---- */
if(PORT){(async()=>{
  const {chromium,devices}=require('playwright');const b=await chromium.launch(),pg=await(await b.newContext({...devices['Pixel 7']})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.clock.install();await pg.goto('http://localhost:'+PORT+'/index.html');await pg.clock.runFor(1200);await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.clock.runFor(1500);
  await pg.evaluate(()=>{const S=__ae.save;S.owned[4]={lv:60,xp:0,aw:0,at:1,ev:13,kl:3,eq:[]};S.team=[4,1,2,3,5,6];S.cleared=60;S.tut={map:1,tap:1,art:1,target:1,auto:1,summon:1,team:1,adv:1,vil:1,detail:1,intent:1};S.seen.intro=1});
  await pg.reload();await pg.clock.runFor(1500);await pg.evaluate(()=>{try{endStory()}catch(e){}try{closeModal()}catch(e){}__ae.startStage(30)});await pg.clock.runFor(2500);
  const r=await pg.evaluate(async()=>{const th=__ae.heroes.find(x=>x.id===4),hp0=__ae.heroes.map(h=>h.hp).join();SKX.begin(th,'ult','x');SKX.main(th,null);
    const f=fx.find(f=>f.k==='sx_call');return{has:!!f,red:f&&f.red,sl:f&&f.tg.every(t=>t.sl>=1&&t.sl<=BOLT.CFG.slots),n:f&&f.tg.length,hpSame:hp0===__ae.heroes.map(h=>h.hp).join(),er:effR(th)}});
  ok(r.has&&r.sl,'Blitzruf legt je Ziel einen Blitz-Platz an');ok(r.er>=14&&r.red===true,'Stufe-14-Held ruft rote Blitze (Stufe '+r.er+')');ok(r.hpSame,'Lebenspunkte unverändert (rein optisch)');
  /* mehrere Bilder in allen Grafikstufen ohne Fehler und ohne Zustandsleck */
  for(const q of[0,1,2]){await pg.evaluate(q=>{save.opt.q=q;GQ=q;const th=__ae.heroes.find(x=>x.id===4);SKX.begin(th,'ult','x');SKX.main(th,null)},q);for(let i=0;i<20;i++)await pg.clock.runFor(50)}
  await pg.clock.runFor(2500);const st=await pg.evaluate(()=>({gc:ctx.globalCompositeOperation,ga:ctx.globalAlpha,d:CD,fxn:fx.filter(f=>f.k==='sx_call').length,bs:BOLT.stats()}));
  ok(st.gc==='source-over'&&st.ga===1&&st.d===0,'Zeichenzustand sauber ('+JSON.stringify(st)+')');ok(st.fxn===0,'Blitzruf-Effekt ist abgeräumt');ok(st.bs.slots===24,'Pool hat feste Größe');
  /* Stufe 14: die roten Blitze laufen über die ganze Figur, auch über Kopf und Hals hinaus; nichts wird seitlich oder oben abgeschnitten */
  const rr=await pg.evaluate(()=>{const h=__ae.heroes.find(x=>x.id===4);const W=420,H=460,fx=W/2,fy=H-60,mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c},ca=mk(),cb=mk(),ga=ca.getContext('2d'),gb=cb.getContext('2d');let ex=null;
    const red=(d,i)=>d[i+3]>60&&d[i]>190&&d[i]-d[i+1]>70&&d[i]-d[i+2]>60;
    let bt=H,bb=0,bl=W,br=0,n=0,up=0,st=H,sb=0,sl=W,sr=0;const q=GQ;
    try{for(let k=0;k<40;k++){const t=k*.11;GQ=1;ga.clearRect(0,0,W,H);ga.save();drawHero(ga,h,fx,fy,1,t);ga.restore();GQ=2;gb.clearRect(0,0,W,H);gb.save();drawHero(gb,h,fx,fy,1,t);gb.restore();
      const A=ga.getImageData(0,0,W,H).data,B=gb.getImageData(0,0,W,H).data;
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(B[i+3]>60){if(y<st)st=y;if(y>sb)sb=y;if(x<sl)sl=x;if(x>sr)sr=x}
        if(red(A,i)&&!red(B,i)){n++;if(y<bt)bt=y;if(y>bb)bb=y;if(x<bl)bl=x;if(x>br)br=x}}}}catch(e){ex=String(e)}GQ=q;
    return{ex,n,bt,bb,bl,br,st,sb,sl,sr,W,H}});
  ok(!rr.ex,'Stufe-14-Held zeichnet fehlerfrei ('+rr.ex+')');ok(rr.n>300,'es sind rote Blitzpixel vorhanden ('+rr.n+')');
  {const sh=rr.sb-rr.st,sw=rr.sr-rr.sl;
   ok(rr.bt<=rr.st+sh*.08,'Blitze reichen bis ganz nach oben, über Kopf, Helm und Hörner (oberster Blitzpixel '+rr.bt+', Figurenspitze '+rr.st+')');
   ok(rr.bb>=rr.sb-sh*.12,'Blitze reichen bis zum Boden (unterster '+rr.bb+', Figurenfuß '+rr.sb+')');
   ok(rr.bl<=rr.sl+sw*.3&&rr.br>=rr.sr-sw*.3,'Blitze reichen seitlich über die Figur (links '+rr.bl+'/'+rr.sl+', rechts '+rr.br+'/'+rr.sr+')');
   ok(rr.bt<rr.st+sh*.3,'Blitze enden nicht auf Halshöhe (Hals liegt etwa 30 % unter der Spitze)');
   ok(rr.bt>2&&rr.bl>2&&rr.br<rr.W-3&&rr.bb<rr.H-3,'nichts wird am Rand der Zeichenfläche abgeschnitten')}
  /* Blitzruf: Entladungen um die Figur decken die ganze Höhe, nicht nur den Rumpf */
  const sp=await pg.evaluate(()=>{const h=__ae.heroes.find(x=>x.id===4),b=HLAY.box(h);let mn=1e9,mx=-1e9,lx=1e9,rx=-1e9;for(let i=0;i<400;i++){const p=BOLT.bodyPoint(0,0,1,BOLT.rand(i*7+3,1),BOLT.rand(i*7+3,2),b.l,b.r,b.t);mn=Math.min(mn,p.y);mx=Math.max(mx,p.y);lx=Math.min(lx,p.x);rx=Math.max(rx,p.x)}return{top:-mn,low:-mx,l:-lx,r:rx,bt:b.t,bl:b.l,br:b.r}});
  ok(sp.top>=sp.bt*.9,'Blitzruf-Entladungen erreichen mindestens 90 % der gemessenen Figurenhöhe ('+sp.top.toFixed(0)+' von '+sp.bt+')');ok(sp.l>=sp.bl*.85&&sp.r>=sp.br*.85,'und 85 % der Breite nach links und rechts');ok(sp.low<=12,'und beginnen am Bodenkreis');
  ok(errs.length===0,'keine Seitenfehler '+errs.slice(0,2).join(' | '));
  await b.close();console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Blitz-Tests bestanden (mit Browser)`);process.exit(bad?1:0)})()}
else{console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Blitz-Tests bestanden (ohne Browser)`);process.exit(bad?1:0)}
