/* Stufen-Glanz 14★–20★ und Klassen-Handschrift Tank, Krieger, Berserker (Patch 4.42, CLAUDE.md §93),
   Magier, Hexenmeister, Fluchweber (Block 2, CLAUDE.md §94).
   Aufruf: node tests/stufenglanz.js <www> [port]
   Ohne Port: Daten (Stufen-Leiter, Klassen, Pläne, Grafikstufen), Quelltext (Bild-Schleife, Einbindung, Speicher, Ladereihenfolge).
   Mit Port (Playwright, 360×640): Rand, Glanz und Funkeln je Stufe gegen dasselbe Bild ohne Glanz gemessen, nichts über dem Kopf,
   Klassen-Aura lässt Gesicht und Oberkörper frei, Figur nicht abgedunkelt oder verdeckt (Block 2), eigene Handschrift je Klasse,
   Karten (Team, Kampf mit Block 1 und Block 2), Heldenseite (freie Spalte), Zwischenspeicher, Zeit, Grafikstufen. */
const fs=require('fs'),vm=require('vm'),W=process.argv[2]||'www',PORT=process.argv[3];let ok_=0,bad=0;
const ok=(c,n)=>{if(c){ok_++}else{bad++;console.log('✗ '+n)}};
const src=n=>fs.readFileSync(W+'/'+n,'utf8');
const strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:'"\\])\/\/[^\n]*/g,'$1');
const sb={Math,Object,Array,Number,String,JSON,parseInt};vm.createContext(sb);
vm.runInContext(src('stufenaura.js').replace(/\bconst STAUR=/,'var STAUR='),sb);
vm.runInContext(src('stufenglanz.js').replace(/\bconst SGLZ=/,'var SGLZ='),sb);
const G=sb.SGLZ,S=sb.STAUR,R=[14,15,16,17,18,19,20];

/* ── 1. Stufen-Leiter: jede Stufe bringt eine NEUE Form, einmal eingeschaltet bleibt sie ── */
ok(G&&G.MINR===14&&G.MAXR===20&&Object.isFrozen(G.LADDER),'Daten: Stufen 14 bis 20, eingefroren');
ok(R.every(r=>G.LADDER[r]&&Object.isFrozen(G.LADDER[r].rim)&&Object.isFrozen(G.LADDER[r].card)),'jede Stufe hat eingefrorene Bausteine');
const NUM=[['rim','w'],['rim','glow'],['rim','lines'],['rim','run'],['rim','prism'],['rim','spike'],['sheen','n'],['sheen','cross'],
  ['spark','n'],['spark','z'],['spark','pts'],['spark','x'],['spark','prism'],['spark','mote'],['spark','flare'],['motif','lv'],
  ['card','bw'],['card','glow'],['card','ring'],['card','gems'],['card','halo'],['card','pulse'],['card','crest']];
/* neue Formen: Schalter oder Anzahl, die eine sichtbar andere Gestalt ergibt (nicht nur Größe oder Helligkeit) */
const FORM=[['rim','lines'],['rim','run'],['rim','prism'],['sheen','n'],['sheen','cross'],['spark','pts'],['spark','x'],['spark','prism'],['spark','flare'],
  ['card','ring'],['card','gems'],['card','halo'],['card','pulse'],['card','crest']];
const on=(r,[a,b])=>a==='rim'&&b==='glow'?(G.LADDER[r].rim.glow>0?1:0):a==='rim'&&b==='spike'?(G.LADDER[r].rim.spike>0?1:0):a==='spark'&&b==='mote'?(G.LADDER[r].spark.mote>0?1:0):G.LADDER[r][a][b];
for(let i=1;i<R.length;i++){const p=R[i-1],r=R[i];
  const down=NUM.filter(([a,b])=>G.LADDER[r][a][b]<G.LADDER[p][a][b]).map(x=>x.join('.'));
  ok(!down.length,r+'★: keine Form fällt gegenüber '+p+'★ weg ('+down.join(',')+')');
  const neu=FORM.concat([['rim','glow'],['rim','spike'],['spark','mote']]).filter(k=>on(r,k)>on(p,k)).map(x=>x.join('.'));
  ok(neu.length>=1,r+'★: mindestens eine neue Form ('+neu.join(',')+')');
  ok(G.score(r)>G.score(p),r+'★: Wertung steigt ('+G.score(p).toFixed(2)+' → '+G.score(r).toFixed(2)+')');
  ok(G.LADDER[r].motif.lv===G.LADDER[p].motif.lv+1,r+'★: Klassen-Aura eine Ausbaustufe höher')}
ok(new Set(R.map(r=>JSON.stringify(G.LADDER[r]))).size===7,'alle sieben Stufen sind verschieden');
ok(R.every(r=>G.LADDER[r].sheen.prism===0),'kein Regenbogen-Glanz auf der Figur (den zeichnet ARMFX ab 18)');
ok(R.every(r=>G.LADDER[r].spark.n<=14&&G.LADDER[r].spark.mote<=8&&G.LADDER[r].rim.lines<=3&&G.LADDER[r].sheen.n+G.LADDER[r].sheen.cross<=4),'Mengen gedeckelt (Funken ≤ 14, Teilchen ≤ 8, Linien ≤ 3, Bänder ≤ 4)');
ok(R.every(r=>typeof G.LADDER[r].n==='string'&&G.LADDER[r].neu.length>8),'jede Stufe hat Namen und Text für das Evolutionsfenster');
ok(G.clampR(13)===0&&G.clampR(5)===0&&G.clampR(25)===20&&G.clampR(17)===17&&G.plan(13,'tank',0)===null,'unter 14 nichts, über 20 gilt 20');

/* ── 2. Klassen-Handschrift (Block 1: Tank, Krieger, Berserker; Block 2: Magier, Hexenmeister, Fluchweber; ab 4.44: Abyss-Magier) ── */
const K1=['tank','atk','ber'],K2=['mag','hex','flu'],K3=['aby'],K=K1.concat(K2,K3),KB=K2.concat(K3);   /* KB: Klassen mit eigenem Rand-Muster */
ok(K.every(k=>G.CLS[k]&&G.CLS[k].motif)&&G.CLS.base&&!G.CLS.base.motif&&Object.keys(G.CLS).length===8,'sieben Klassen mit eigener Aura, Standard ohne Aura');
for(const f of['motif','spark','sheen','card','n2'])ok(new Set(K.concat('base').map(k=>G.CLS[k][f])).size===8,'Klassen unterscheiden sich in '+f);
{const ks=Object.keys(G.CLS.tank).sort().join();ok(K.concat('base').every(k=>Object.keys(G.CLS[k]).sort().join()===ks&&Object.isFrozen(G.CLS[k])&&Object.isFrozen(G.CLS[k].rim)),'alle Klassen mit denselben Feldern, eingefroren')}
ok(K.every(k=>G.CLS[k].n.length===7&&G.CLS[k].n.every((v,i,a)=>!i||v>=a[i-1])),'Zahl der Formen steigt mit der Ausbaustufe');
ok(['tank','atk'].concat(K2).every(k=>G.CLS[k].n[6]<=6),'höchstens 6 Begleiter (Schilde, Klingen, Kristalle, Dornen, Fäden, §7)');
ok(G.CLS.ber.beat===1&&K.filter(k=>k!=='ber').every(k=>G.CLS[k].beat===0),'nur der Berserker pulsiert im Herzschlag');
ok(K.every(k=>G.kindOf({role:k})===k)&&G.kindOf({role:'alc'})==='base'&&G.kindOf({role:'sch'})==='base'&&G.kindOf(null)==='base','Klasse aus der Rolle (ohne eigene Handschrift: Standard)');
/* Block 2: eigene Rand-Charakteristik, leiserer Glanz, eigene Glanzbewegung */
ok(K1.concat('base').every(k=>G.CLS[k].rim.m===''&&G.CLS[k].sa===1&&G.CLS[k].drift===0&&G.CLS[k].pm===0),'Block 1 und Standard unverändert (kein Rand-Muster, voller Glanz)');
ok(G.CLS.mag.rim.m==='notch'&&G.CLS.hex.rim.m==='shadow'&&G.CLS.flu.rim.m==='wave','Rand je Klasse: Runen-Kerben (Magier), Schattensaum (Hexenmeister), genähte Wogen (Fluchweber)');
/* Abyss-Magier (ab 4.44): Risse am Rand, Splitter-Funken, gebrochener Glanz, Riss-Aura; jede Form gehört nur ihm */
{const A=G.CLS.aby,oth=K.concat('base').filter(k=>k!=='aby');
 ok(A.rim.m==='crack'&&A.spark==='shard'&&A.sheen==='fracture'&&A.motif==='rift'&&A.card==='rift'&&A.n2==='Dimensionsbruch','Abyss-Magier: Riss-Rand, Splitter-Funken, gebrochener Glanz, Riss-Aura, Riss-Karte');
 ok(oth.every(k=>G.CLS[k].rim.m!=='crack'&&G.CLS[k].spark!=='shard'&&G.CLS[k].sheen!=='fracture'&&G.CLS[k].motif!=='rift'&&G.CLS[k].card!=='rift'),'Abyss-Formen (crack, shard, fracture, rift) nutzt keine andere Klasse');
 ok(new Set(KB.map(k=>G.CLS[k].rim.m)).size===KB.length&&KB.every(k=>G.CLS[k].rim.m),'jede Klasse mit Rand-Muster hat ihr eigenes');
 ok(A.drift===0&&A.beat===0&&A.n[6]<=6,'Abyss-Magier: keine schwebenden Funken, kein Herzschlag, höchstens 6 Begleiter');
 ok(G.kindOf({role:'aby'})==='aby'&&G.ROLE.aby==='aby','Rolle aby → Klasse aby')}
ok(KB.every(k=>G.CLS[k].sa>0&&G.CLS[k].sa<1&&G.CLS[k].pm>0&&G.CLS[k].pm<=.5),'Block 2 und Abyss: leiserer Glanz (Figur bleibt lesbar) und klassengetöntes Prisma');
ok(G.CLS.mag.sheen==='rise'&&G.CLS.hex.sheen==='sink'&&G.CLS.flu.sheen==='wave'&&G.CLS.flu.drift>0&&G.CLS.mag.drift===0&&G.CLS.hex.drift===0,'Glanz: steigt (Magier), sinkt ein (Hexenmeister), wogt mit schwebenden Funken (Fluchweber)');
{const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return .3*v[0]+.59*v[1]+.11*v[2]};
  const pm=G.plan(17,'mag',0).col,ph=G.plan(17,'hex',0).col,pf=G.plan(17,'flu',0).col,pa=G.plan(17,'aby',0).col;
  ok(lum(ph.deep)<60&&lum(ph.ca)>120,'Hexenmeister: dunkler Schatten, aber helles Akzentlicht für die Kontur ('+ph.deep+' / '+ph.ca+')');
  ok(lum(pm.core)>lum(ph.core)&&lum(pm.core)>150,'Magier heller und kühler als der Hexenmeister ('+pm.core+' / '+ph.core+')');
  ok(new Set([pm.ca,ph.ca,pf.ca,pa.ca]).size===4&&new Set([pm.core,ph.core,pf.core,pa.core]).size===4,'Block-2-Klassen und Abyss in eigenen Farben')}
{const hx=/^#[0-9a-f]{6}$/;let good=true,same=true,gq=true;
  for(const r of R)for(const k of K.concat('base'))for(let q=0;q<3;q++){const p=G.plan(r,k,q);
    for(const c in p.col)if(!hx.test(p.col[c]))good=false;if(G.plan(r,k,q)!==p)same=false;if(!Object.isFrozen(p)||!Object.isFrozen(p.rim))same=false;
    if(q===2&&(p.rim.glow||p.rim.run||p.rim.spike||p.spark.n||p.sheen.n||p.motif.ext))gq=false;
    if(q===1&&(p.spark.n>G.plan(r,k,0).spark.n||p.spark.mote||p.sheen.cross||p.motif.ext>3))gq=false}
  ok(good,'alle Farben #rrggbb (für hexA und CSS)');ok(same,'Pläne eingefroren und nur einmal gebaut');ok(gq,'Grafikstufe Mittel weniger, Sparsam nur Rand');
  ok(R.every(r=>G.plan(r,'tank',0).col.main===S.COL[r][0]),'Stufenfarbe aus STAUR.COL (eine Quelle)')}
ok(/Bollwerk/.test(G.neuText(16,{role:'tank'}))&&/Klinge/.test(G.neuText(17,{role:'atk'}))&&/Blutrausch/.test(G.neuText(20,{role:'ber'}))&&G.neuText(13,{role:'ber'})==='','Text für das Evolutionsfenster je Klasse');
ok(/Arkanum/.test(G.neuText(15,{role:'mag'}))&&/Höllensiegel/.test(G.neuText(18,{role:'hex'}))&&/Fluchgespinst/.test(G.neuText(20,{role:'flu'}))&&G.neuText(13,{role:'hex'})==='','Text für das Evolutionsfenster: Magier, Hexenmeister, Fluchweber');
ok(/Dimensionsbruch-Aura Stufe 1/.test(G.neuText(14,{role:'aby'}))&&/Dimensionsbruch-Aura Stufe 7/.test(G.neuText(20,{role:'aby'}))&&G.neuText(13,{role:'aby'})==='','Text für das Evolutionsfenster: Abyss-Magier');
{let n=0;for(const r of R)for(const k of K.concat('base'))for(let q=0;q<3;q++)if(G.plan(r,k,q))n++;ok(n===168&&G.size()===168,'feste Plan-Tabelle: 7 Stufen × 8 Klassen × 3 Grafikstufen ('+G.size()+')')}
{let fine=true;for(let i=0;i<200;i++){const v=G.rnd(i,3),b=G.beat(i*.013);if(!(v>=0&&v<1)||G.rnd(i,3)!==v||!(b>=0&&b<1.7))fine=false}ok(fine,'feste Zahlenfolge und Herzschlag ohne Zufall')}

/* ── 3. Quelltext ── */
const FX=src('stufenglanzfx.js'),D=src('draw.js'),GM=src('game.js'),MT=src('meta.js'),IX=src('index.html'),GU=src('guard.js'),DA=src('stufenglanz.js');
const a0=FX.indexOf('---- BILD-SCHLEIFE'),a1=FX.indexOf('---- ENDE BILD-SCHLEIFE'),LOOP=strip(FX.slice(a0,a1));
ok(a0>0&&a1>a0,'Bild-Schleife markiert');
ok(!/\bnew\b|=>|\.(push|pop|shift|unshift|splice|map|filter|slice|concat|forEach|reduce|join|split|toFixed)\(/.test(LOOP),'Bild-Schleife: kein new, keine Pfeile, keine Listen-Funktionen');
ok(!/`|'\s*\+|\+\s*'|create(Radial|Linear|Conic)Gradient|createPattern|getImageData|createImageData|Math\.random|performance\.now|Date\.now/.test(LOOP),'Bild-Schleife: keine Texte, Verläufe, Bilddaten, Uhr oder Zufall');
ok(!/lighter/.test(FX)&&!/Math\.random/.test(FX+DA),'kein additives Weiß und kein Zufall (§7)');
ok(/^\s*const RIMC=new Map\(\);/m.test(FX)&&/\['Stufen-Glanz',\(\)=>SGLFX\.RIMC,\d+,\d+\]/.test(GU),'Zwischenspeicher RIMC im Wächter angemeldet');
ok(!/\bconst mult=|\bBEATS\b|\bPAIRED\b/.test(FX+DA),'keine fremden Spiel-Tabellen nachgebaut');
{const sp=D.slice(D.indexOf('if(SP){const K=HSPR.K'),D.indexOf('else if(isArt)')),b=sp.indexOf('SGLFX.back(c,h,im,ix,iy,iw,ih,t)'),i=sp.indexOf('c.drawImage(im,ix,iy,iw,ih)'),
  ar=sp.indexOf('ARMFX.draw(c,h,im,dx,dy,dw,dh,t,(hsdE(h.id)||HSD.list[0]).neck)'),f=sp.indexOf('SGLFX.front(c,h,im,ix,iy,iw,ih,t)'),w=sp.indexOf('WFXR.draw(c,h,t,dx,dy,K)');
  ok(b>0&&b<i&&i<ar&&ar<f&&f<w,'drawHero: Rand vor dem Bild, Glanz nach der Rüstung, vor dem Waffen-Glow');
  ok(/const GZ=t>0&&h\.r>=14&&typeof SGLFX!=='undefined'/.test(sp),'nur ab 14★ und nur bewegt (t>0: Standbilder und Messungen bleiben unberührt)');
  ok(!/new |createElement|=>|\.push\(|Math\.random|getImageData/.test(sp),'Sprite-Zweig ohne Zuteilung (auch in Kommentaren)')}
ok(/STAURFX\.under\(c,h,p\.x,p\.y,p\.s,time\);[^\n]*\n\s*if\(!h\.dead&&typeof SGLFX!=='undefined'\)SGLFX\.under\(c,h,p\.x,p\.y,p\.s,time\)/.test(GM),'Kampf: Klassen-Aura direkt nach der Stufen-Aura');
ok(/STAURFX\.under\(c,fh,x,y,s,time\);[^\n]*\n\s*if\(typeof SGLFX!=='undefined'\)SGLFX\.under\(c,fh,x,y,s,time,/.test(GM),'Heldenseite: Klassen-Aura mit freier Breite');
ok(/function sharpWarm\(\)\{[^\n]*SGLFX\.warm\(h,im\)/.test(GM)&&/buildParty\(\);sharpWarm\(\);/.test(GM),'Vorwärmen vor dem Kampf (sharpWarm)');
ok(/function fxFlush\(\)\{[^\n]*SGLFX\.flush\(\)/.test(GM),'Effektstil leert den Zwischenspeicher');
ok(/const gzTag=\(er,h\)=>/.test(GM)&&/style="--rc:\$\{RAR\[er\]\.c\}">\$\{gzTag\(er,h\)\}\$\{tileImg\(h\)\}/.test(GM),'Team-Kachel: Rahmen als erstes Kind');
ok(/angreifen">\$\{gzTag\(h\.er,h\)\}/.test(GM)&&/class="card\$\{h\.er>=10\?' tp'\+h\.er:''\}\$\{isL\?' isl':''\}"/.test(GM),'Kampfkarte: Rahmen als erstes Kind, Klassen-Attribut unverändert');
ok(/cursor:pointer">\$\{gzTag\(x\.tier,x\.h\)\}/.test(GM)&&/\$\{gzTag\(effR\(f\),f\)\}\$\{tileImg\(f\)\}/.test(MT),'Beschwörung und Fusion: Rahmen');
ok(/SGLZ\.neuText\(nx,h\)/.test(MT),'Evolutionsfenster nennt den neuen Glanz');
ok(!/Grimmar|Hrodgar|Skarn|Valka|Isgrim|Thorvald|Nivara|Orpheon|Morvane|Sibylla|Tamsin|Kalder|Vireth|Zerath|Kassia|Brontis|Ysolde|role===.(ber|atk|mag|hex|flu|aby)./.test(GM)&&!/Blutrausch|Arkanum|Höllensiegel|Fluchgespinst|Dimensionsbruch|kind==='(shield|flame|blade|arcane|sigil|threads|rift)'/.test(GM+MT),'keine Helden-, Rollen- oder Klassen-Namen in game.js/meta.js (Handschrift nur in stufenglanz.js)');
{const o=n=>IX.indexOf('src="'+n+'"');ok(o('stufenaurafx.js')>0&&o('stufenaurafx.js')<o('stufenglanz.js')&&o('stufenglanz.js')<o('stufenglanzfx.js')&&o('stufenglanzfx.js')<o('game.js')&&o('game.js')<o('guard.js'),'Ladereihenfolge: stufenaura → stufenglanz → stufenglanzfx → game → guard')}
ok(!fs.readdirSync(W+'/img').some(f=>/glanz|gz_/i.test(f)),'keine neuen Bilder (alles gezeichnet)');
ok(/const CK=Object\.freeze\(\['tank','atk','ber','mag','hex','flu','aby'\]/.test(FX)&&['mag','hex','flu','aby'].every(k=>FX.includes("k==='"+k+"'"))&&/\.gz\.kaby\.g'\+r\+'::after\{[^\n]*animation:gzr/.test(FX),'Karten-Rahmen für alle sieben Klassen (Abyss mit eigenem Innenpuls gzr)');
ok(['arcane','sigil','threads','rift'].every(k=>LOOP.includes("M.kind==='"+k+"'")),'Klassen-Aura für Magier, Hexenmeister, Fluchweber, Abyss-Magier in der Bild-Schleife');

if(!PORT){console.log('Stufen-Glanz (ohne Browser): '+ok_+'/'+(ok_+bad)+' Prüfungen bestanden');process.exit(bad?1:0)}

/* ── 4. Im Browser ── */
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const pg=await (await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:2})).newPage();const errs=[];pg.on('pageerror',x=>errs.push(x.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2200);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT);
  await pg.waitForFunction(()=>typeof HSPR!=='undefined'&&HSPR.ok>=HSD.n&&HSPR.dv===HSDX.n,null,{timeout:30000}).catch(()=>{});   /* 36 Bilddateien + 4 abgeleitete Abyss-Sprites (§95) */
  ok(await pg.evaluate(()=>HSPR.IMG.size===HEROES.length&&HEROES.length===47),'alle 47 Helden-Sprites bereit (36 Dateien, 11 abgeleitet)');

  /* 4a. Rand/Glanz/Funkeln: gleiches Bild mit und ohne Glanz, über mehrere Zeitpunkte. Abstand zum Fuß in Bildschirm-Pixeln. */
  const A=await pg.evaluate(()=>{const cw=320,ch=300,X=160,Y=270,SC=1.5,T=[.4,1.1,1.9,2.6,3.3];const o={};
    const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const c=cv.getContext('2d',{willReadFrequently:true});
    const shot=(h,t,onx)=>{SGLFX.on=onx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);drawHero(c,h,X,Y,SC,t);SGLFX.on=true;return c.getImageData(0,0,cw,ch).data};
    /* Kopfzone wie beim Bauen (stufenglanzfx make): Hals aus HSD, Kopfmitte = Figur über dem Hals nahe der Mitte; je Spalte alles über dem Hals */
    const head=(base,id)=>{let x0=cw,x1=0,sx=0,sn=0;for(let i=3;i<base.length;i+=4)if(base[i]>=110){const x=((i-3)/4)%cw;if(x<x0)x0=x;if(x>x1)x1=x;sx+=x;sn++}
      const cx=sx/sn,K=HSPR.K*SC,yN=Y+(hsdE(id).neck*HSD.h-HSD.ay)*K;let hx=0,hn=0;
      for(let i=3;i<base.length;i+=4)if(base[i]>=110){const p=(i-3)/4,x=p%cw,y=(p/cw)|0;if(y<yN&&Math.abs(x-cx)<(x1-x0)*.3){hx+=x;hn++}}
      hx=hn?hx/hn:cx;const hh=Math.max(4,Math.min((x1-x0)*.3,(x1-x0)*.17+3)),top=[];
      for(let x=Math.round(hx-hh);x<=Math.round(hx+hh);x++)top.push([x,Math.round(yN)]);return top};
    for(const id of[0,4,32,12,20,28,9,36,38]){o[id]={};for(let r=13;r<=20;r++){const h=Object.assign({},formOf(HEROES[id],r-HEROES[id].r),{i:0});let cov=0,above=0,col=[0,0,0],cn=0;
        const base=shot(h,1,false),HT=head(base,id),pl=SGLZ.plan(Math.max(14,r),h,GQ).rim,band=(pl.lines*pl.w+(pl.lines-1)*pl.gap+.9)*1.7*HSPR.K*SC+3;
        for(const t of T){const off=shot(h,t,false),onp=shot(h,t,true);
          for(let i=0;i<onp.length;i+=4){const d=Math.abs(onp[i]-off[i])+Math.abs(onp[i+1]-off[i+1])+Math.abs(onp[i+2]-off[i+2])+Math.abs(onp[i+3]-off[i+3]);
            if(d>40){cov++;col[0]+=onp[i];col[1]+=onp[i+1];col[2]+=onp[i+2];cn++}}
          /* Kopfzone: jedes neue Pixel muss innerhalb der Randbreite an der Figur liegen (kein Funkeln, kein Lichthof, keine Zacken über dem Kopf) */
          const b2=Math.ceil(band);for(const [x,yN] of HT)for(let y=0;y<yN;y++){const i=(y*cw+x)*4;if(!(onp[i+3]>24&&Math.abs(onp[i+3]-off[i+3])>24))continue;let near=false;
            for(let yy=Math.max(0,y-b2);yy<=y+b2&&!near;yy++)for(let xx=x-b2;xx<=x+b2;xx++){const dx=xx-x,dy=yy-y;if(dx*dx+dy*dy<=band*band&&off[(yy*cw+xx)*4+3]>=60){near=true;break}}
            if(!near)above++}}
        o[id][r]={cov:cov/T.length,above,col:cn?col.map(v=>Math.round(v/cn)):[0,0,0]}}}
    /* gleiche Zeit, zweimal gezeichnet: identisch (keine Uhr, kein Zufall, kalter Speicher zeichnet sofort voll) */
    SGLFX.flush();const h=Object.assign({},formOf(HEROES[33],7),{i:0}),p1=shot(h,1.7,true),p2=shot(h,1.7,true);let diff=0;for(let i=0;i<p1.length;i++)if(p1[i]!==p2[i])diff++;o.det=diff;
    return o});
  for(const id of[0,4,32,12,20,28,9,36,38]){const T=A[id];ok(T[13].cov===0,'#'+id+' 13★: kein Glanz');
    for(let r=14;r<=20;r++){ok(T[r].cov>150,'#'+id+' '+r+'★: Glanz sichtbar ('+Math.round(T[r].cov)+' Pixel)');ok(T[r].above===0,'#'+id+' '+r+'★: über dem Kopf nur der Rand, kein Funkeln, kein Lichthof ('+T[r].above+')')}
    const g=T[20].cov/T[14].cov;ok(g>1.6,'#'+id+': 20★ deutlich mehr Glanz als 14★ (×'+g.toFixed(2)+')');
    for(let r=15;r<=20;r++){const a=T[r-1].col,z=T[r].col,dc=Math.abs(a[0]-z[0])+Math.abs(a[1]-z[1])+Math.abs(a[2]-z[2]),dv=T[r].cov/T[r-1].cov;
      ok(dc>24||dv>1.12,'#'+id+' '+(r-1)+'★ → '+r+'★: sichtbarer Sprung (Farbe Δ'+dc+', Fläche ×'+dv.toFixed(2)+')')}}
  ok(A.det===0,'zweimal gleiche Zeit gezeichnet: identisch ('+A.det+' abweichende Werte)');

  /* 4b. Klassen-Aura allein: zeichnet je Stufe, mehr Formen mit der Stufe, Gesicht und Oberkörper (um die Körpermitte) bleiben frei */
  const M=await pg.evaluate(()=>{const o={};const cv=document.createElement('canvas');cv.width=300;cv.height=320;const c=cv.getContext('2d',{willReadFrequently:true});
    const mx=(x0,y0,w,h)=>{const d=c.getImageData(Math.round(x0),Math.round(y0),w,h).data;let m=0;for(let i=3;i<d.length;i+=4)if(d[i]>m)m=d[i];return m};
    for(const id of[0,1,4,5,32,34,12,13,20,22,28,30,36,37,38,39]){o[id]={};const H=HEROES[id];for(let r=13;r<=20;r++){const u=Object.assign({},formOf(H,r-H.r),{i:0}),A=heroAnchor(u),ax=150+A.x;let any=0,face=0,body=0,px=0;
        for(let k=0;k<10;k++){c.clearRect(0,0,300,320);SGLFX.under(c,u,150,290,1,k*.41);const d=c.getImageData(0,0,300,320).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>30)n++;px+=n;any=Math.max(any,n);
          face=Math.max(face,mx(ax-15,290-94,30,36));body=Math.max(body,mx(ax-22,290-58,44,36))}
        o[id][r]={any,face,body,px:px/10}}}
    return o});
  for(const id of[0,1,4,5,32,34,12,13,20,22,28,30,36,37,38,39]){const T=M[id];ok(T[13].any===0,'#'+id+' 13★: keine Klassen-Aura');
    for(let r=14;r<=20;r++){ok(T[r].any>40,'#'+id+' '+r+'★: Klassen-Aura sichtbar');ok(T[r].face===0&&T[r].body===0,'#'+id+' '+r+'★: Gesicht und Oberkörper frei ('+T[r].face+'/'+T[r].body+')')}
    ok(T[20].px>T[14].px*1.4,'#'+id+': Aura wächst von 14★ bis 20★ (×'+(T[20].px/T[14].px).toFixed(2)+')')}

  /* 4c. Grafikstufen: Sparsam zeichnet nur den Rand (weniger als Hoch), keine Aura */
  const Q=await pg.evaluate(()=>{const o={};const cv=document.createElement('canvas');cv.width=320;cv.height=300;const c=cv.getContext('2d',{willReadFrequently:true});const g0=GQ;
    const cnt=()=>{const d=c.getImageData(0,0,320,300).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>30)n++;return n};
    for(const q of[0,2]){GQ=q;const h=Object.assign({},formOf(HEROES[32],19),{i:0});let a=0,u=0;for(let k=0;k<6;k++){c.clearRect(0,0,320,300);drawHero(c,h,160,270,1.4,k*.5+.3);a+=cnt();c.clearRect(0,0,320,300);SGLFX.under(c,h,160,270,1.4,k*.5);u+=cnt()}o[q]={a,u}}
    GQ=g0;SGLFX.flush();return o});
  ok(Q[2].a<Q[0].a&&Q[2].u===0,'Grafikstufe Sparsam: weniger Glanz, keine Klassen-Aura ('+Q[0].a+' → '+Q[2].a+', Aura '+Q[2].u+')');

  /* 4c2. Sparsam bei Block 2 und Abyss: nur die Randlinie wie bei der Grundklasse (kein Wogen-Schein, keine Kerben-Zacken, kein Schattensaum). Hoch zeigt außen mehr. */
  const QS=await pg.evaluate(()=>{const cw=320,ch=320,cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const c=cv.getContext('2d',{willReadFrequently:true});c.canvas._d=1;const g0=GQ,o={};
    const outer=(u,t)=>{SGLFX.on=false;c.clearRect(0,0,cw,ch);drawHero(c,u,cw/2,ch-20,1,t);const off=c.getImageData(0,0,cw,ch).data;SGLFX.on=true;c.clearRect(0,0,cw,ch);drawHero(c,u,cw/2,ch-20,1,t);
      const d=c.getImageData(0,0,cw,ch).data;let n=0;for(let i=3;i<d.length;i+=4)if(off[i]<20&&d[i]>40)n++;return n};
    for(const id of[12,20,28,36,37,38,39]){o[id]={};for(const q of[0,2]){GQ=q;SGLFX.flush();const f=formOf(HEROES[id],17-HEROES[id].r);let a=0,b=0;
        for(const t of[.4,1.3,2.2]){a+=outer(Object.assign({},f,{i:0}),t);b+=outer(Object.assign({},f,{i:0,role:'base'}),t)}o[id][q]={a,b}}}
    GQ=g0;SGLFX.flush();return o});
  for(const id of[12,20,28,36,37,38,39]){const S=QS[id][2],H=QS[id][0];
    ok(S.a&&S.a<=S.b*1.15,'#'+id+' Sparsam: Rand nicht breiter als die Grundklasse ('+S.a+' / '+S.b+')');
    ok(H.a>S.a*1.2,'#'+id+' Hoch zeigt außen mehr als Sparsam ('+H.a+' / '+S.a+')')}

  /* 4d. Stufe 14 bleibt dunkler als Stufe 9 (schwarze Rüstung, wie tests/helden-sprites.js) */
  const Dk=await pg.evaluate(()=>{const cv=document.createElement('canvas');cv.width=300;cv.height=300;const c=cv.getContext('2d',{willReadFrequently:true}),out=[];
    const mean=()=>{const d=c.getImageData(0,0,300,300).data;let s=0,n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>40){s+=(d[i]+d[i+1]+d[i+2])/3;n++}return n?s/n:0};
    for(const id of[0,9,22,4,32,36]){const m=[];for(const ev of[8,13]){c.clearRect(0,0,300,300);drawHero(c,formOf(HEROES[id],ev),150,220,1.6,.5);m.push(mean())}out.push([id,m[0],m[1]])}return out});
  ok(Dk.every(([,a,z])=>z<a),'Stufe 14 bleibt dunkler als Stufe 9 ('+Dk.map(([i,a,z])=>i+':'+Math.round(a)+'→'+Math.round(z)).join(' ')+')');

  /* 4i. Block 2 verdeckt und dunkelt die Figur nicht ab: im Inneren des Sprites (nur deckende Pixel) bleibt die Helligkeit erhalten
         (höchstens leicht heller) und der Kontrast (Standardabweichung der Helligkeit) bleibt bei mindestens 90 %; Hexenmeister mindestens 95 %. */
  const LU=await pg.evaluate(()=>{const cw=420,ch=340,cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const c=cv.getContext('2d',{willReadFrequently:true});c.canvas._d=1;const out=[];
    const shot=(u,t,v)=>{SGLFX.on=v;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cw,ch);drawHero(c,u,cw/2,ch-20,1.6,t);SGLFX.on=true;return c.getImageData(0,0,cw,ch).data};
    for(const id of[12,13,14,15,20,21,22,23,28,29,30,31,36,37,38,39])for(const r of[14,17,20]){const u=Object.assign({},formOf(HEROES[id],r-HEROES[id].r),{i:0});let md=0,mn=9,mx=-9,sr=9;
      for(const t of[.3,1.2,2.1,2.9]){const A=shot(u,t,false),B=shot(u,t,true);let s0=0,s1=0,q0=0,q1=0,k=0;
        for(let i=0;i<A.length;i+=4){if(A[i+3]<250)continue;const l0=.3*A[i]+.59*A[i+1]+.11*A[i+2],l1=.3*B[i]+.59*B[i+1]+.11*B[i+2];s0+=l0;s1+=l1;q0+=l0*l0;q1+=l1*l1;k++}
        const m0=s0/k,m1=s1/k,d=m1-m0,cr=Math.sqrt(q1/k-m1*m1)/Math.sqrt(q0/k-m0*m0);if(d<mn)mn=d;if(d>mx)mx=d;if(cr<sr)sr=cr}
      out.push({id,r,role:HEROES[id].role,mn,mx,sr})}return out});
  for(const o of LU)ok(o.mn>-1&&o.mx<16&&o.sr>=(o.role==='hex'?.95:.9),'#'+o.id+' '+o.r+'★: Figur nicht abgedunkelt oder verdeckt (Helligkeit '+o.mn.toFixed(1)+'…+'+o.mx.toFixed(1)+', Kontrast ≥ '+(o.sr*100).toFixed(0)+' %)');

  /* 4j. Eigene Handschrift: dieselbe Figur mit der Rolle jeder Klasse gezeichnet. Klassen-Aura (Fläche) und Rand (außerhalb der Figur) unterscheiden sich paarweise. */
  const DI=await pg.evaluate(()=>{const cw=320,ch=320,cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const c=cv.getContext('2d',{willReadFrequently:true});c.canvas._d=1;const KS=['tank','atk','ber','mag','hex','flu','aby'],o={};
    for(const r of[14,17,20]){const base=formOf(HEROES[12],r-HEROES[12].r),M={},MC={},E={};
      for(const k of KS){const u=Object.assign({},base,{i:0,role:k});const m=new Uint8Array(cw*ch),mc=new Float32Array(cw*ch*3),e=new Float32Array(cw*ch*3);
        for(const t of[.4,1.3,2.2]){c.clearRect(0,0,cw,ch);SGLFX.under(c,u,cw/2,ch-20,1,t);let d=c.getImageData(0,0,cw,ch).data;for(let i=0;i<m.length;i++)if(d[i*4+3]>40){m[i]=1;mc[i*3]+=d[i*4];mc[i*3+1]+=d[i*4+1];mc[i*3+2]+=d[i*4+2]}
          SGLFX.on=false;c.clearRect(0,0,cw,ch);drawHero(c,u,cw/2,ch-20,1,t);const off=c.getImageData(0,0,cw,ch).data;SGLFX.on=true;c.clearRect(0,0,cw,ch);drawHero(c,u,cw/2,ch-20,1,t);d=c.getImageData(0,0,cw,ch).data;
          for(let i=0;i<m.length;i++)if(off[i*4+3]<20&&d[i*4+3]>40){e[i*3]+=d[i*4];e[i*3+1]+=d[i*4+1];e[i*3+2]+=d[i*4+2]}}
        M[k]=m;MC[k]=mc;E[k]=e}
      /* Aura: Anteil der gemeinsamen Fläche, an dem beide Klassen dasselbe zeigen (beide da und Farbe ähnlich). Gleicher Ort in anderer Form oder Farbe zählt als verschieden. */
      const pairs=[];for(let a=0;a<KS.length;a++)for(let b=a+1;b<KS.length;b++){const A=M[KS[a]],B=M[KS[b]],CA=MC[KS[a]],CB=MC[KS[b]];let I=0,U=0;for(let i=0;i<A.length;i++){if(A[i]&&B[i]&&Math.abs(CA[i*3]-CB[i*3])+Math.abs(CA[i*3+1]-CB[i*3+1])+Math.abs(CA[i*3+2]-CB[i*3+2])<=270)I++;if(A[i]||B[i])U++}
        const X=E[KS[a]],Y=E[KS[b]];let dd=0,nn=0;for(let i=0;i<X.length;i+=3){const s=X[i]+X[i+1]+X[i+2]+Y[i]+Y[i+1]+Y[i+2];if(!s)continue;nn++;if(Math.abs(X[i]-Y[i])+Math.abs(X[i+1]-Y[i+1])+Math.abs(X[i+2]-Y[i+2])>90)dd++}
        pairs.push({a:KS[a],b:KS[b],iou:U?I/U:1,rim:nn?dd/nn:0})}
      o[r]=pairs}return o});
  for(const r of[14,17,20]){const P=DI[r],bad1=P.filter(p=>p.iou>.4),bad2=P.filter(p=>(['mag','hex','flu','aby'].includes(p.a)||['mag','hex','flu','aby'].includes(p.b))&&p.rim<.12);
    ok(!bad1.length,r+'★: Klassen-Auren paarweise verschieden (gleiche Form und Farbe ≤ 40 % der Fläche: '+(bad1.map(p=>p.a+'/'+p.b+' '+(p.iou*100).toFixed(0)+'%').join(' ')||'alle')+')');
    ok(!bad2.length,r+'★: Rand von Magier, Hexenmeister, Fluchweber, Abyss-Magier unterscheidet sich von jeder anderen Klasse ('+(bad2.map(p=>p.a+'/'+p.b+' '+(p.rim*100).toFixed(0)+'%').join(' ')||'alle')+')')}

  /* 4e. Team-Kacheln 360×640: Rahmen als erstes Kind, deckt die Kachel genau, fängt keine Tipps ab */
  const TM=await pg.evaluate(async()=>{const S=__ae.save,ids=[0,1,4,5,32,33,34,12,20,28,9,36];for(const id of ids){if(!S.owned[id])gainHero(HEROES[id],1)}
    ids.forEach((id,i)=>{const o=S.owned[id];o.ev=Math.min(maxEv(HEROES[id]),13+i);o.lv=maxLv(HEROES[id])});S.owned[9].ev=5;closeModal();show('vTeam');await new Promise(r=>setTimeout(r,700));
    const out=[];for(const id of ids){const t=document.querySelector('#grid .tile[data-h="'+id+'"]');if(!t){out.push({id,miss:1});continue}t.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,60));
      const g=t.querySelector('.gz'),tr=t.getBoundingClientRect(),gr=g&&g.getBoundingClientRect(),lv=t.querySelector('.lv').getBoundingClientRect(),cs=g&&getComputedStyle(g);
      const hit=document.elementFromPoint(tr.left+tr.width/2,tr.top+tr.height*.4);
      out.push({id,er:effR(HEROES[id]),gz:!!g,first:!!g&&t.firstElementChild===g,cls:g?g.className:'',fit:!!g&&Math.abs(gr.left-tr.left-t.clientLeft)<1.5&&Math.abs(gr.width-t.clientWidth)<1.5&&Math.abs(gr.height-t.clientHeight)<1.5,
        pe:cs?cs.pointerEvents:'',z:cs?cs.zIndex:'',shadow:cs?cs.boxShadow!=='none':false,hit:!!hit&&t.contains(hit),lvIn:lv.left>=tr.left&&lv.right<=tr.right,w:tr.width,ow:getComputedStyle(t).boxShadow})}
    return out});
  for(const r of TM){if(r.miss){ok(false,'Kachel #'+r.id+' fehlt');continue}
    if(r.er>=14){ok(r.gz&&r.first&&r.fit,'Kachel #'+r.id+' ('+r.er+'★): Rahmen als erstes Kind, deckt die Kachel');ok(new RegExp('\\bg'+r.er+'\\b').test(r.cls)&&/\bk(tank|atk|ber|mag|hex|flu|aby|base)\b/.test(r.cls),'Kachel #'+r.id+': Stufe und Klasse am Rahmen ('+r.cls+')');
      ok(r.pe==='none'&&r.z==='auto'&&r.shadow,'Kachel #'+r.id+': ohne Tipp-Fang, unter den Abzeichen, mit Ring');ok(r.hit&&r.lvIn,'Kachel #'+r.id+': Tippen trifft die Kachel, Level-Abzeichen sichtbar')}
    else ok(!r.gz,'Kachel #'+r.id+' ('+r.er+'★): kein Rahmen unter 14')}
  {const cls=TM.filter(r=>r.gz).map(r=>r.cls.split(' ').find(x=>/^k/.test(x)));ok(new Set(cls).size>=7&&cls.includes('kaby'),'sieben Klassen-Rahmen in der Team-Liste, auch Abyss ('+[...new Set(cls)].join(',')+')')}
  {const sh=new Set(TM.filter(r=>r.gz).map(r=>r.ow));ok(sh.size>=4,'Außenleuchten je Stufe verschieden ('+sh.size+' Varianten)')}

  /* 4e2. Karten: Klassen-Zeichen liegen innerhalb des Innenrings (Schatten über dem Hintergrund würden sie sonst verdecken), auf jeder Stufe und für alle sechs Klassen */
  const CI=await pg.evaluate(()=>{const box=document.createElement('div');box.style.cssText='position:fixed;left:0;top:0;width:80px;height:110px';document.body.appendChild(box);const out=[];
    const px=v=>{const m=/calc\(100% - ([\d.]+)px\)/.exec(v);if(m)return+m[1];const n=/^([\d.]+)px$/.exec(v.trim());return n?+n[1]:null};
    for(const k of['tank','atk','ber','mag','hex','flu','aby'])for(let r=14;r<=20;r++){box.innerHTML='<i class="gz g'+r+' k'+k+'"></i>';const cs=getComputedStyle(box.firstChild);
      let W=0;for(const m of cs.boxShadow.matchAll(/0px 0px 0px ([\d.]+)px inset/g))W=Math.max(W,+m[1]);
      const X=cs.backgroundPositionX.split(', '),Y=cs.backgroundPositionY.split(', '),Z=cs.backgroundSize.split(', ');let bad=0,n=0;
      for(let i=0;i<Z.length;i++){if(/^100% /.test(Z[i]))continue;   /* volle Breite: weiches Leuchten vom Rand her, darf unter dem Ring beginnen */n++;for(const v of[X[i],Y[i]]){const q=px(v||'');if(q!==null&&q<W)bad++}}
      out.push({k,r,W,n,bad})}
    box.remove();return out});
  {const bad=CI.filter(x=>x.bad),n=CI.reduce((a,x)=>a+x.n,0);ok(!bad.length&&n>100,'Karten: alle '+n+' Klassen-Zeichen liegen innerhalb des Innenrings ('+(bad.map(x=>x.k+x.r+':'+x.bad).join(' ')||'keins verdeckt')+')');
   const ab=CI.filter(x=>x.k==='aby');ok(ab.length===7&&ab.every(x=>x.n>0&&!x.bad&&x.W>0),'Karten Abyss: auf jeder Stufe 14–20 eigene Zeichen innerhalb des Innenrings ('+ab.map(x=>x.r+':'+x.n).join(' ')+')')}

  /* 4f. Kampf 360×640: Karten mit Rahmen, Zustände bleiben sichtbar, keine Neuberechnung im Kampf, Speicher in der Grenze */
  await pg.evaluate(()=>{const S=__ae.save;S.team=[0,4,32,1,33];[[0,20],[4,17],[32,19],[1,15],[33,14]].forEach(([id,r])=>{S.owned[id].ev=r-HEROES[id].r});const T=S.twr;T.best=9;closeModal();runTower(10)});
  await pg.waitForTimeout(2600);
  const BT=await pg.evaluate(async()=>{const o={};const cards=[...document.querySelectorAll('#party .card')];o.n=cards.length;
    o.cards=cards.map(c=>{const g=c.querySelector('.gz'),r=c.getBoundingClientRect(),img=c.querySelector('img').getBoundingClientRect();return{gz:!!g,first:!!g&&c.firstElementChild===g,cls:g?g.className:'',h:Math.round(r.height),
      ins:r.left>=-.5&&r.right<=360.5&&r.bottom<=640.5,imgH:Math.round(img.height),hit:c.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}});
    const c0=cards[0];o.plain=getComputedStyle(c0).borderTopColor;c0.classList.add('ready');o.ready=getComputedStyle(c0).borderTopColor;c0.classList.remove('ready');
    c0.classList.add('ko');o.ko=getComputedStyle(c0,'::after').content;c0.classList.remove('ko');
    const b0=SGLFX.stats().build;await new Promise(r=>setTimeout(r,2000));const s=SGLFX.stats();o.built=s.build-b0;o.cache=s.cache;o.lim=s.lim;o.front=s.front;o.under=s.under;
    o.guard=GUARD.defs.some(d=>d.name==='Stufen-Glanz'&&d.map===SGLFX.RIMC);GUARD.measure();const d=GUARD.defs.find(d=>d.name==='Stufen-Glanz');o.mb=d?d.bytes/1048576:0;o.cap=d?d.mb*GUARD.K:0;
    return o});
  ok(BT.n===5&&BT.cards.every(c=>c.gz&&c.first&&c.ins&&c.hit),'Kampfkarten: alle fünf mit Rahmen, im Bild, Tippen trifft die Karte');
  ok(new Set(BT.cards.map(c=>c.h)).size===1&&new Set(BT.cards.map(c=>c.imgH)).size===1,'Kampfkarten gleich hoch, Porträt unverändert ('+BT.cards.map(c=>c.h).join('/')+')');
  ok(/\bg20\b/.test(BT.cards[0].cls)&&/\bktank\b/.test(BT.cards[0].cls)&&/\bkatk\b/.test(BT.cards[1].cls)&&/\bkber\b/.test(BT.cards[2].cls),'Kampfkarten: Stufe und Klasse ('+BT.cards.map(c=>c.cls.replace('gz ','')).join(' | ')+')');
  ok(BT.ready==='rgb(232, 196, 106)'&&BT.ready!==BT.plain,'bereit-Zustand bleibt auf 20★-Karte sichtbar (Goldrand '+BT.ready+' statt '+BT.plain+')');
  ok(/K\.O\./.test(BT.ko),'K.O.-Anzeige bleibt auf 20★-Karte ('+BT.ko+')');
  ok(BT.built===0&&BT.front>100&&BT.under>100,'Kampf: 2 s ohne Neuberechnung (vorgewärmt), Glanz und Aura laufen ('+BT.built+' neu, '+BT.front+'/'+BT.under+')');
  ok(BT.cache<=BT.lim&&BT.guard&&BT.mb<=BT.cap*1.05+1,'Zwischenspeicher in der Grenze und angemeldet ('+BT.cache+'/'+BT.lim+', '+BT.mb.toFixed(2)+' MB)');

  /* 4f2. Kampf mit Magier, Hexenmeister, Fluchweber (360×640): Karten mit Klassen-Rahmen, gleich hoch, im Bild, keine Neuberechnung */
  await pg.evaluate(()=>{const S=__ae.save;[12,20,28,13,21].forEach(id=>{if(!S.owned[id])gainHero(HEROES[id],1)});S.team=[12,20,28,13,21];
    [[12,20],[20,18],[28,17],[13,15],[21,14]].forEach(([id,r])=>{S.owned[id].ev=r-HEROES[id].r;S.owned[id].lv=maxLv(HEROES[id])});closeModal();runTower(10)});
  await pg.waitForTimeout(2600);
  const B2=await pg.evaluate(async()=>{const o={};const cards=[...document.querySelectorAll('#party .card')];o.n=cards.length;o.ids=heroes.map(h=>h.id);
    o.cards=cards.map(c=>{const g=c.querySelector('.gz'),r=c.getBoundingClientRect(),img=c.querySelector('img').getBoundingClientRect(),lv=c.querySelector('.lv');const lr=lv?lv.getBoundingClientRect():null;
      return{cls:g?g.className:'',first:!!g&&c.firstElementChild===g,h:Math.round(r.height),imgH:Math.round(img.height),ins:r.left>=-.5&&r.right<=360.5&&r.bottom<=640.5,
        hit:c.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),lvIn:!lr||(lr.left>=r.left-.5&&lr.right<=r.right+.5&&lr.top>=r.top-.5)}});
    const b0=SGLFX.stats().build,f0=SGLFX.stats().front;await new Promise(r=>setTimeout(r,1500));const s=SGLFX.stats();o.built=s.build-b0;o.front=s.front-f0;o.cache=s.cache;o.lim=s.lim;return o});
  ok(B2.n===5&&B2.ids.join()==='12,20,28,13,21','Kampf mit Magier, Hexenmeister, Fluchweber gestartet ('+B2.ids.join(',')+')');
  ok(B2.cards.every(c=>c.first&&c.ins&&c.hit&&c.lvIn),'Block-2-Kampfkarten: Rahmen als erstes Kind, im Bild, Tippen trifft, Level-Abzeichen sichtbar');
  ok(new Set(B2.cards.map(c=>c.h)).size===1&&B2.cards[0].h===BT.cards[0].h&&new Set(B2.cards.map(c=>c.imgH)).size===1,'Block-2-Kampfkarten gleich hoch wie Block 1 ('+B2.cards.map(c=>c.h).join('/')+')');
  ok(/\bg20\b/.test(B2.cards[0].cls)&&/\bkmag\b/.test(B2.cards[0].cls)&&/\bg18\b/.test(B2.cards[1].cls)&&/\bkhex\b/.test(B2.cards[1].cls)&&/\bkflu\b/.test(B2.cards[2].cls)&&/\bkmag\b/.test(B2.cards[3].cls)&&/\bkhex\b/.test(B2.cards[4].cls),
    'Block-2-Kampfkarten: Stufe und Klasse ('+B2.cards.map(c=>c.cls.replace('gz ','')).join(' | ')+')');
  ok(B2.built===0&&B2.front>60&&B2.cache<=B2.lim,'Block-2-Kampf ohne Neuberechnung, Glanz läuft, Speicher in der Grenze ('+B2.built+' neu, '+B2.front+' Bilder, '+B2.cache+'/'+B2.lim+')');

  /* 4f3. Kampf mit den vier Abyss-Magiern (360×640): Karten mit Riss-Rahmen, gleich hoch, keine Neuberechnung */
  await pg.evaluate(()=>{const S=__ae.save;[36,37,38,39].forEach(id=>{if(!S.owned[id])gainHero(HEROES[id],1)});S.team=[36,37,38,39,12];
    [[36,20],[37,18],[38,16],[39,14],[12,15]].forEach(([id,r])=>{S.owned[id].ev=r-HEROES[id].r;S.owned[id].lv=maxLv(HEROES[id])});closeModal();runTower(10)});
  await pg.waitForTimeout(2600);
  const B3=await pg.evaluate(async()=>{const o={};const cards=[...document.querySelectorAll('#party .card')];o.n=cards.length;o.ids=heroes.map(h=>h.id);
    o.cards=cards.map(c=>{const g=c.querySelector('.gz'),r=c.getBoundingClientRect(),img=c.querySelector('img').getBoundingClientRect();
      return{cls:g?g.className:'',first:!!g&&c.firstElementChild===g,h:Math.round(r.height),imgH:Math.round(img.height),ins:r.left>=-.5&&r.right<=360.5&&r.bottom<=640.5,hit:c.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))}});
    const b0=SGLFX.stats().build,f0=SGLFX.stats().front,u0=SGLFX.stats().under;await new Promise(r=>setTimeout(r,1500));const s=SGLFX.stats();o.built=s.build-b0;o.front=s.front-f0;o.under=s.under-u0;o.cache=s.cache;o.lim=s.lim;return o});
  ok(B3.n===5&&B3.ids.join()==='36,37,38,39,12','Kampf mit den vier Abyss-Magiern gestartet ('+B3.ids.join(',')+')');
  ok(B3.cards.every(c=>c.first&&c.ins&&c.hit)&&new Set(B3.cards.map(c=>c.h)).size===1&&B3.cards[0].h===BT.cards[0].h&&new Set(B3.cards.map(c=>c.imgH)).size===1,'Abyss-Kampfkarten: Rahmen als erstes Kind, im Bild, gleich hoch wie Block 1 ('+B3.cards.map(c=>c.h).join('/')+')');
  ok([20,18,16,14].every((r,i)=>new RegExp('\\bg'+r+'\\b').test(B3.cards[i].cls)&&/\bkaby\b/.test(B3.cards[i].cls))&&/\bkmag\b/.test(B3.cards[4].cls),'Abyss-Kampfkarten: Stufe und Klasse ('+B3.cards.map(c=>c.cls.replace('gz ','')).join(' | ')+')');
  ok(B3.built===0&&B3.front>60&&B3.under>60&&B3.cache<=B3.lim,'Abyss-Kampf ohne Neuberechnung, Glanz und Aura laufen, Speicher in der Grenze ('+B3.built+' neu, '+B3.front+'/'+B3.under+', '+B3.cache+'/'+B3.lim+')');

  /* 4g. Zeit: Mehrkosten des Glanzes je Held (Stufe 20, Kampfgröße) */
  /*     Bestes von 3 Durchgängen (andere Prozesse auf derselben Maschine verfälschen sonst die Zeit) */
  const P=await pg.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=360;cv.height=300;const c=cv.getContext('2d');c.canvas._d=2;const out={};
    for(const id of[33,12,20,28,36]){const h=Object.assign({},formOf(HEROES[id],19),{i:0}),o={};
      for(const v of[false,true]){SGLFX.on=v;for(let k=0;k<30;k++){drawHero(c,h,180,260,.6,k*.03);SGLFX.under(c,h,180,260,.6,k*.03)}o[v]=1e9;
        for(let run=0;run<3;run++){const t0=performance.now();for(let k=0;k<200;k++){c.clearRect(0,0,360,300);SGLFX.under(c,h,180,260,.6,k*.016);drawHero(c,h,180,260,.6,k*.016)}
          o[v]=Math.min(o[v],(performance.now()-t0)/200);await new Promise(r=>setTimeout(r,20))}}
      SGLFX.on=true;out[id]=o.true-o.false}return out});
  for(const id in P)ok(P[id]<1.2,'Mehrkosten je Held #'+id+' (20★) '+P[id].toFixed(3)+' ms (< 1,2 ms)');

  /* 4h. Heldenseite 360×640: alle Stufen ohne Fehler, Klassen-Aura bleibt in der freien Spalte zwischen Leiste und Knöpfen */
  const HD=await pg.evaluate(async()=>{const out=[];closeModal();let cap=null;const orig=SGLFX.under;
    SGLFX.under=function(c,u,x,y,s,t,wm){if(c===dctx)cap={u,x,y,s,t,wm};return orig(c,u,x,y,s,t,wm)};
    for(const id of[0,4,32,12,20,28,36,38]){const H=HEROES[id];openDetail(H);await new Promise(r=>setTimeout(r,500));
      for(let r=14;r<=20;r+=3){detForm=r-H.r;renderDetForms();detKick();cap=null;await new Promise(r=>setTimeout(r,260));if(!cap){out.push({id,r,miss:1});continue}
        const cv=document.createElement('canvas');cv.width=360;cv.height=640;const c=cv.getContext('2d',{willReadFrequently:true});let L=360,R=0;
        for(let k=0;k<6;k++){c.clearRect(0,0,360,640);orig(c,cap.u,cap.x,cap.y,cap.s,k*.4,cap.wm);const d=c.getImageData(0,0,360,640).data;
          for(let y=0;y<640;y++)for(let x=0;x<360;x++)if(d[(y*360+x)*4+3]>30){if(x<L)L=x;if(x>R)R=x}}
        out.push({id,r,wm:cap.wm,L,R,fl:detFreeL,fr:detFreeR})}}
    SGLFX.under=orig;closeModal();return out});
  for(const r of HD){if(r.miss){ok(false,'Heldenseite #'+r.id+' '+r.r+'★: Klassen-Aura nicht gezeichnet');continue}
    ok(r.wm>0&&r.fl>0&&r.fr>r.fl,'Heldenseite #'+r.id+' '+r.r+'★: freie Spalte gemessen ('+Math.round(r.fl)+'–'+Math.round(r.fr)+')');
    ok(r.L>=r.fl-3&&r.R<=r.fr+3,'Heldenseite #'+r.id+' '+r.r+'★: Klassen-Aura in der freien Spalte ('+r.L+'–'+r.R+')')}

  ok(errs.length===0,'keine Seitenfehler '+errs.join(' | ').slice(0,200));
  await b.close();console.log('Stufen-Glanz (Browser): '+ok_+'/'+(ok_+bad)+' Prüfungen bestanden');process.exit(bad?1:0)})().catch(e=>{console.log('✗ '+e.message);process.exit(1)});
