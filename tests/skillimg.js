/* Tests für die Skill-Effektbilder (Patch 4.1, Issue #24). Siehe CLAUDE.md §42.
   Aufruf: node tests/skillimg.js <www> [Port]   (ohne Port: Zuordnung, Atlas, Quelltext; mit Port: echtes Zeichnen und Kämpfe im Browser) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0,root=path.resolve(dir,'..');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
const M=rd('skillimg.js'),F=rd('skillimgfx.js'),R=rd('skillimgs.js'),G=rd('game.js'),S=rd('skillfx.js'),I=rd('index.html');

/* ---- 1. Quelltext, Pipeline und Atlas ---- */
ok(!/document|window|getContext|Math\.random|Image\b/.test(strip(M)),'skillimg.js (Zuordnung) enthält kein DOM, keine Leinwand, keinen Zufall');
ok(/pool:10/.test(M)&&Object.keys({}).length===0,'feste Zahl Plätze (pool:10) in SKIM.CFG');
const i0=F.indexOf('BILD-SCHLEIFE: keine'),i1=F.indexOf('ENDE BILD-SCHLEIFE');ok(i0>0&&i1>i0,'Bild-Schleife in skillimgfx.js ist markiert');
const loop=strip(F.slice(i0,i1));
ok(!/\bnew\b|=>|\.map\(|\.filter\(|\.slice\(|\.push\(|\.concat\(|`|Math\.random|createLinearGradient|createRadialGradient|getImageData|\{\s*[a-z]+\s*:/.test(loop),'Bild-Schleife legt nichts Neues an (kein new, keine Pfeile, keine Objekte, keine Texte, keine Verläufe)');
ok((loop.match(/c\.save\(\)/g)||[]).length===(loop.match(/c\.restore\(\)/g)||[]).length&&/c\.save\(\)/.test(loop),'save/restore sind ausgeglichen');
ok(/new Float32Array\(N\*9\)/.test(F)&&/new Int16Array\(N\)/.test(F)&&/new Uint8Array\(N\)/.test(F),'Plätze liegen in einmal angelegten Typed Arrays');
ok(!/new (Map|Set)\(/.test(strip(F)+strip(M)),'kein eigener Map-/Set-Zwischenspeicher (ein Atlas-Bild)');
ok((strip(F).match(/new Image\(/g)||[]).length===1&&/function load\(\)\{if\(img\|\|fail/.test(F),'das Atlas-Bild wird höchstens einmal angelegt, Fehler merkt sich (kein Dauer-Nachladen)');
ok(/onerror=\(\)=>\{fail=true/.test(F)&&/if\(!nm\|\|fail\)return/.test(F),'Fallback: fehlt der Atlas, bleibt alles ohne Bild und ohne Fehler');
ok(/GQ>=2\)return/.test(F),'Grafik „Sparsam“ zeichnet keine Bilder');
ok(!/\b(hp|mhp|dead|gauge|cd|atk)\s*=[^=]/.test(strip(F)+strip(M)),'Bilder verändern keinen Kampfwert');
ok(!/crown|krone/i.test(M+F),'keine Krone');
ok(I.indexOf('skillimgs.js')<I.indexOf('skillimg.js')&&I.indexOf('skillimg.js')<I.indexOf('skillimgfx.js')&&I.indexOf('skillimgfx.js')<I.indexOf('game.js')&&I.indexOf('bannerfx.js')<I.indexOf('skillimgs.js'),'Ladereihenfolge: skillimgs, skillimg, skillimgfx vor game.js');
ok(/SKIF\.cast\(h,S\.kind,T\)/.test(S)&&/SKIF\.draw\(c,bdt\);SKX\.over/.test(G)&&/bseq\+\+;if\(typeof SKIF!=='undefined'\)SKIF\.reset\(\);sd=d;/.test(G),'eingebunden: Auslösen (SKX.main), Zeichnen (vor SKX.over), Zurücksetzen (Kampfbeginn)');
/* Quellen und Atlas */
const SRC=path.join(root,'assets/effects/skills'),PY=fs.readFileSync(path.join(root,'tools/skillimgs.py'),'utf8');
const pairs=[...PY.matchAll(/\('(\d{8}_\d{6})',\s*'([a-z_]+)'\)/g)].map(m=>[m[1],m[2]]);
ok(pairs.length===15&&new Set(pairs.map(p=>p[0])).size===15&&new Set(pairs.map(p=>p[1])).size===15,'Werkzeug kennt genau 15 verschiedene Quellen und Namen');
ok(pairs.every(p=>fs.existsSync(path.join(SRC,p[0]+'.png'))),'alle 15 Quell-PNGs liegen in assets/effects/skills');
ok(fs.readdirSync(SRC).filter(f=>/\.png$/.test(f)).length===15,'in assets/effects/skills liegen genau die 15 Quellen (keine fremden Bilder)');
const rc={console,Math};vm.createContext(rc);vm.runInContext(R+';globalThis.SKI=SKI',rc);const SKI=rc.SKI;
vm.runInContext(M+';globalThis.SKIM=SKIM',rc);const SK=rc.SKIM;
const names=Object.keys(SKI.it);
ok(names.length===15&&pairs.every(p=>SKI.it[p[1]])&&names.every(x=>SK.IMG[x]),'Registry, Werkzeug und Zuordnung nennen dieselben 15 Bilder');
let inside=true,overlap=false;const rs=names.map(x=>SKI.it[x]);
for(const r of rs){if(r[0]<0||r[1]<0||r[0]+r[2]>SKI.w||r[1]+r[3]>SKI.h)inside=false}
for(let a=0;a<rs.length;a++)for(let b=a+1;b<rs.length;b++){const p=rs[a],q=rs[b];if(p[0]<q[0]+q[2]&&q[0]<p[0]+p[2]&&p[1]<q[1]+q[3]&&q[1]<p[1]+p[3])overlap=true}
ok(inside&&!overlap,'alle Ausschnitte liegen im Atlas und überlappen sich nicht');
const wf=path.join(dir,SKI.f);ok(fs.existsSync(wf),'Atlas-Datei vorhanden: '+SKI.f);
if(fs.existsSync(wf)){const b=fs.readFileSync(wf);const riff=b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP';
  let w=0,h=0,alpha=false;if(b.toString('ascii',12,16)==='VP8X'){alpha=!!(b[20]&0x10);w=1+(b[24]|b[25]<<8|b[26]<<16);h=1+(b[27]|b[28]<<8|b[29]<<16)}
  ok(riff&&alpha,'Atlas ist ein WebP mit Transparenz');ok(w===SKI.w&&h===SKI.h,'Atlas-Maße stimmen mit der Registry ('+w+'×'+h+')');ok(b.length<400*1024,'Atlas unter 400 KB ('+Math.round(b.length/1024)+' KB)')}
ok(Object.isFrozen(SKI)&&Object.isFrozen(SKI.it),'Registry ist eingefroren');

/* ---- 2. Zuordnung ---- */
const ELS=['glut','flut','hain','sturm','licht','schatten','frost','erde','zeit','aether','seuche'];
const hero=(el,w,extra)=>Object.assign({el,w:w||'schwert'},extra||{});
ok(SK.tierOf('art')===0&&SK.tierOf('sig')===0&&SK.tierOf('ms')===1&&SK.tierOf('leg')===1&&SK.tierOf('ult')===2,'Stufen: Kunst/Signatur 0, Meister/Legendär 1, Ultra 2');
ok(SK.tierOf('heal')===-1&&SK.tierOf('buff')===-1&&SK.tierOf('xx')===-1,'Heilung, Stärkung, Unbekanntes: kein Bild');
for(const k of['heal','buff','xx'])ok(SK.pick(hero('glut'),k)===null,'kein Bild bei '+k);
ok(SK.pick(null,'art')===null&&SK.pick(undefined,'ult')===null,'ohne Held kein Bild, kein Fehler');
let mapOk=true,tiers=true;
for(const el of ELS){for(const k of['art','ms','ult']){const nm=SK.pick(hero(el),k);if(el==='hain'||el==='erde'){if(nm!==null)mapOk=false}else if(!nm||!SK.IMG[nm])mapOk=false}}
ok(mapOk,'9 von 11 Elementen haben je Stufe ein gültiges Bild; Hain und Erde (kein passendes Bild) bleiben bei den bestehenden Effekten');
for(const el of Object.keys(SK.STD))ok(SK.STD[el].length===3&&SK.STD[el].every(x=>SK.IMG[x]),'Standard-Zuordnung '+el+': 3 gültige Bilder');
for(const p of[SK.STD,SK.HEX,SK.ABY])for(const el of Object.keys(p))if(p[el].length!==3||!p[el].every(x=>SK.IMG[x]))tiers=false;
ok(tiers,'alle Zuordnungstabellen haben je Element genau 3 gültige Bilder');
/* Alle 15 Bilder werden gebraucht */
const used=new Set();for(const t of[SK.STD,SK.HEX,SK.ABY])for(const el in t)t[el].forEach(x=>used.add(x));for(const el in SK.ALC){const v=SK.ALC[el];(Array.isArray(v)?v:[]).forEach(x=>used.add(x))}
used.add(SK.pick({el:'glut',w:'dolche'},'art'));
ok([...used].length===15&&names.every(x=>used.has(x)),'jedes der 15 Bilder ist mindestens einer Fähigkeit zugeordnet ('+used.size+')');
/* Hexenmeister */
ok(SK.profile(hero('schatten','buch'))==='hex'&&SK.profile(hero('schatten','schwert'))==='std','Profil Hexenmeister = Zauberbuch');
ok(SK.profile(hero('glut','dolche'))==='ass'&&['glut','hain','erde','frost'].every(el=>SK.pick(hero(el,'dolche'),'art')==='klingen_schub'),'Assassine (Dolche): Kunst = Klingenschub in jedem Element');
ok(SK.pick(hero('glut','dolche'),'ms')===SK.STD.glut[1]&&SK.pick(hero('hain','dolche'),'ms')===null,'Assassine: Meister und Ultra wie der Standard');
ok(SK.pick(hero('schatten','buch'),'ms')==='gift_schaedel'&&SK.pick(hero('schatten','schwert'),'ms')==='ruinen_saeule','Hexenmeister: Schatten-Meisterkunst = Giftschädel, andere = Ruinensäule');
ok(SK.pick(hero('seuche','buch'),'ms')==='void_wirbel'&&SK.pick(hero('seuche','buch'),'ult')==='feuer_void_strahl','Hexenmeister Seuche: Void-Wirbel, Feuer-Void-Strahl');
ok(['schatten','seuche','aether','zeit'].every(el=>['art','ms','ult'].some(k=>/void|gift/.test(SK.pick(hero(el,'buch'),k)))),'Hexenmeister bekommt dunkle Seelen-, Gift- und Void-Bilder');
/* Alchemist */
ok(SK.profile(hero('seuche','flasche'))==='alc'&&SK.profile(hero('glut','schwert',{arch:'alchemist'}))==='alc','Profil Alchemist (Flasche oder arch)');
ok(SK.pick(hero('seuche','flasche'),'art')==='gift_schaedel'&&SK.pick(hero('seuche','flasche'),'ms')==='flammen_stoss','Alchemist Seuche: Gift, Gas-Stoß');
ok(SK.pick(hero('glut','flasche'),'ms')==='feuer_wolke'&&SK.pick(hero('frost','flasche'),'ms')==='detonation','Alchemist: Explosion und Reaktion, auch bei anderen Elementen');
/* Abyss-Magier (Riss-Fokus, ab 4.44) */
ok(SK.profile(hero('aether','rissfokus'))==='aby'&&SK.profile(hero('aether','stab'))==='std','Profil Abyss-Magier = Riss-Fokus');
ok(Object.isFrozen(SK.ABY)&&Object.keys(SK.ABY).every(el=>SK.ABY[el].length===3&&SK.ABY[el].every(x=>SK.IMG[x])),'Abyss-Tabelle eingefroren, je Zeile 3 gültige Bilder');
{let ab=true;for(const el of ELS)['art','ms','ult'].forEach((k,t)=>{if(SK.pick(hero(el,'rissfokus'),k)!==(SK.ABY[el]||SK.ABY.std)[t])ab=false});
 ok(ab,'Abyss-Magier: jedes Element bekommt seine Abyss-Zeile (auch Hain und Erde)')}
ok(SK.pick(hero('erde','rissfokus'),'art')==='ruinen_saeule'&&SK.pick(hero('zeit','rissfokus'),'ms')==='kosm_strahl'&&SK.pick(hero('sturm','rissfokus'),'ult')==='feuer_void_strahl','Abyss-Magier: Erde bricht mit der Ruinensäule auf, sonst Leeren-Wirbel, Raumriss-Strahl, Void-Strahl');
ok(['art','ms','ult'].every(k=>/void|kosm|ruinen/.test(SK.pick(hero('aether','rissfokus'),k))),'Abyss-Magier bekommt Leeren- und Raumriss-Bilder');
/* Steigerung */
ok(SK.CFG.size[0]<SK.CFG.size[1]&&SK.CFG.size[1]<SK.CFG.size[2],'Größe wächst Kunst < Meister < Ultra');
ok(SK.CFG.life[0]<SK.CFG.life[1]&&SK.CFG.life[1]<SK.CFG.life[2],'Dauer wächst Kunst < Meister < Ultra');
ok(Object.isFrozen(SK.CFG)&&Object.isFrozen(SK.IMG)&&Object.isFrozen(SK.STD),'Konfiguration und Zuordnung sind eingefroren');
ok(SK.CFG.pool===10&&SK.CFG.maxT===5&&SK.CFG.life.every(l=>l>SK.CFG.fly+.2),'Plätze 10, höchstens 5 Ziele, jede Dauer länger als Flug plus Ausklingen');
/* Kunst < Meister < Ultra: je Element höherer Rang = andere/mehr Bilder */
let diff=true;for(const el of Object.keys(SK.STD)){const r=SK.STD[el];if(new Set(r).size<2)diff=false}
ok(diff,'in jedem Element unterscheiden sich die Stufen (mindestens 2 verschiedene Bilder)');

/* ---- 3. Browser ---- */
async function browser(){
  let pw;try{pw=require('playwright')}catch(e){console.log('(kein Playwright: Browserprüfung übersprungen)');return}
  const b=await pw.chromium.launch();const pg=await(await b.newContext({...pw.devices['Pixel 7'],deviceScaleFactor:1})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1500);
  const A=await pg.evaluate(async()=>{const o={};
    /* a) vor dem Laden: Zeichnen ohne Atlas ist leer und fehlerfrei, Plätze laufen trotzdem ab */
    const cv=document.createElement('canvas');cv.width=300;cv.height=200;const c=cv.getContext('2d');
    SKIF.reset();o.preReady=SKIF.ready();SKIF.spawn(0,10,10,100,100,100,0,0,.5);let thr=false;try{SKIF.draw(c,.1)}catch(e){thr=true}o.preThrow=thr;
    const px=()=>{const d=c.getImageData(0,0,300,200).data;let k=0;for(let i=3;i<d.length;i+=4)if(d[i])k++;return k};o.preDraw=px();SKIF.draw(c,1);o.preLive=SKIF.live;
    /* b) Fallback bei fehlendem Atlas: frische Kopie mit falschem Pfad */
    try{const src=await (await fetch('skillimgfx.js')).text();const mk=new Function('SKIM','SKI','alive','foes','foePos','heroPos',src+';return SKIF');
      const bad=Object.assign({},SKI,{f:'img/sk/gibt-es-nicht.webp'});const F2=mk(SKIM,bad,alive,foes,foePos,heroPos);F2.load();await new Promise(r=>setTimeout(r,600));
      let t2=false;try{F2.spawn(0,1,1,2,2,50,0,0,.3);F2.draw(c,.1);F2.draw(c,1);F2.cast(heroes[0],'art',foes[0])}catch(e){t2=true}o.fbThrow=t2;o.fbReady=F2.ready();o.fbLive=F2.live}catch(e){o.fbErr=String(e)}
    /* c) Atlas laden */
    SKIF.load();for(let i=0;i<60&&!SKIF.ready();i++)await new Promise(r=>setTimeout(r,100));o.ready=SKIF.ready();
    /* d) alle 15 Bilder: sichtbar, kein deckender Kasten, additiv/normal wie vorgesehen */
    const L=SKIM.LIST;o.img=[];
    for(let i=0;i<L.length;i++){for(const tier of[0,2]){c.clearRect(0,0,300,200);SKIF.reset();const kd=SKIM.KIND[SKIM.IMG[L[i]].k],tx=170,ty=110;let x0=30,y0=110,ang=0;if(kd===2){x0=tx-90;y0=ty-110}else if(kd===3)ang=Math.atan2(ty-y0,tx-x0);
        SKIF.spawn(i,x0,y0,tx,kd===1?170:ty,SKIM.CFG.size[tier]*.9,ang,0,SKIM.CFG.life[tier]);SKIF.draw(c,SKIM.CFG.life[tier]*.55);
        const d=c.getImageData(0,0,300,200).data;let x1=999,y1=999,x2=-1,y2=-1,op=0,tot=0;
        for(let y=0;y<200;y++)for(let x=0;x<300;x++){const a=d[(y*300+x)*4+3];if(a>8){tot++;if(x<x1)x1=x;if(x>x2)x2=x;if(y<y1)y1=y;if(y>y2)y2=y}if(a>200)op++}
        const area=Math.max(1,(x2-x1+1)*(y2-y1+1));o.img.push({n:L[i],tier,tot,fill:op/area,w:x2-x1+1,h:y2-y1+1})}}
    SKIF.reset();return o});
  ok(A.preReady===false&&A.preThrow===false&&A.preDraw===0,'ohne geladenen Atlas: nichts gezeichnet, kein Fehler');
  ok(A.preLive===0,'Plätze laufen auch ohne Atlas ab (kein Hängenbleiben)');
  ok(!A.fbErr&&A.fbThrow===false&&A.fbReady===false,'fehlender Atlas: kein Fehler, nichts gezeichnet'+(A.fbErr?(' ('+A.fbErr+')'):''));
  ok(A.ready===true,'Atlas lädt im Browser');
  ok(A.img.every(x=>x.tot>300),'alle 15 Bilder auf beiden Stufen sichtbar ('+A.img.filter(x=>x.tot>300).length+'/30)');
  ok(A.img.every(x=>x.fill<.9),'kein Bild füllt sein Rechteck deckend (kein schwarzer Kasten), größter Wert '+Math.max(...A.img.map(x=>x.fill)).toFixed(2));
  let grow=true;for(let i=0;i<15;i++){const a=A.img[i*2],u=A.img[i*2+1];if(!(u.w>a.w*1.15||u.h>a.h*1.15))grow=false}
  ok(grow,'jedes Bild ist bei Ultra deutlich größer als bei Kunst');
  /* e) Kampf: echte Fähigkeiten lösen Bilder aus, Pool bleibt begrenzt, Ende räumt auf */
  const B=await pg.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),o={};
    const sd=customStage({L:40,el:'glut',kind:'test',title:'Bild',n:1,waves:[[{t:'slime',el:'glut'},{t:'slime',el:'glut'},{t:'slime',el:'glut'}]]});startBattle(sd);await w(800);
    if(typeof story!=='undefined'&&story)endStory();await w(2200);
    const h=heroes[0];h.el='glut';const alv=foes.filter(f=>!f.dead).length;o.foes=alv;
    SKIF.reset();o.artN=SKIF.cast(h,'art',foes[0]);const a1=SKIF.live;SKIF.reset();o.msN=SKIF.cast(h,'ms',foes[0]);SKIF.reset();o.ultN=SKIF.cast(h,'ult',foes[0]);o.ultLive=SKIF.live;
    SKIF.reset();o.healN=SKIF.cast(h,'heal',foes[0]);o.healLive=SKIF.live;
    h.el='hain';SKIF.reset();o.hainN=SKIF.cast(h,'ult',foes[0]);h.el='glut';
    /* Pool-Grenze: 60 Auslösungen hintereinander */
    SKIF.reset();let mx=0;for(let i=0;i<60;i++){SKIF.cast(h,'ult',foes[0]);if(SKIF.live>mx)mx=SKIF.live}o.maxLive=mx;o.N=SKIF.N;
    /* Ablauf: nach der Dauer sind alle Plätze frei */
    const cv=document.createElement('canvas');cv.width=200;cv.height=200;const c=cv.getContext('2d');for(let i=0;i<40;i++)SKIF.draw(c,.1);o.after=SKIF.live;
    /* Zurücksetzen mit Kampfbeginn */
    SKIF.cast(h,'ult',foes[0]);const bf=SKIF.live;startBattle(customStage({L:40,el:'glut',kind:'test',title:'b2',n:1,waves:[[{t:'slime',el:'glut'}]]}));o.beforeReset=bf;o.afterStart=SKIF.live;
    /* Grafik Sparsam */
    const q0=save.opt.q;save.opt.q=2;GQ=2;SKIF.reset();o.sparN=SKIF.cast(h,'ult',foes[0]);o.sparLive=SKIF.live;GQ=q0|0;save.opt.q=q0;
    /* Hexenmeister im Kampf */
    h.w='buch';h.el='schatten';SKIF.reset();SKIF.cast(h,'ms',foes[0]);o.hexLive=SKIF.live;
    return o});
  ok(B.foes>=1&&B.artN===1,'Kunst: genau ein Bild am Ziel');
  ok(B.msN===1,'Meisterkunst: ein Bild am Ziel');
  ok(B.ultN===Math.min(B.foes,5)&&B.ultLive===B.ultN,'Ultra: ein Bild je lebendem Gegner, höchstens 5 ('+B.ultN+' von '+B.foes+')');
  ok(!B.healN&&B.healLive===0,'Heilung: kein Bild');
  ok(!B.hainN,'Hain (kein passendes Bild): kein Bild, bestehender Effekt bleibt');
  ok(B.maxLive<=B.N&&B.N===10,'Pool bleibt bei 60 Auslösungen unter der Grenze ('+B.maxLive+'/'+B.N+')');
  ok(B.after===0,'nach Ablauf der Dauer sind alle Plätze frei');
  ok(B.beforeReset>0&&B.afterStart===0,'Kampfbeginn räumt alle Bilder ab');
  ok(B.sparN===undefined&&B.sparLive===0,'Grafik „Sparsam“: keine Bilder');
  ok(B.hexLive===1,'Hexenmeister (Zauberbuch, Schatten) löst im Kampf sein Bild aus');
  /* f) Alle 46 Helden des Rosters */
  const C=await pg.evaluate(()=>{const o={hex:0,hexOk:0,aby:0,abyOk:0,miss:[],n:HEROES.length};for(const h of HEROES){if(h.w==='buch'){o.hex++;if(SKIM.profile(h)==='hex')o.hexOk++}
      if(h.w==='rissfokus'){o.aby++;if(SKIM.profile(h)==='aby'&&['art','ms','ult'].every((k,t)=>SKIM.pick(h,k)===(SKIM.ABY[h.el]||SKIM.ABY.std)[t]))o.abyOk++}
      for(const k of['art','ms','ult']){const nm=SKIM.pick(h,k),he=(h.el==='hain'||h.el==='erde')&&!(h.w==='dolche'&&k==='art')&&SKIM.profile(h)!=='aby';if(he){if(nm)o.miss.push(h.name+k)}else if(!nm)o.miss.push(h.name+k)}}
    o.noHE=HEROES.filter(h=>(h.el==='hain'||h.el==='erde')&&SKIM.profile(h)!=='aby').length;return o});
  ok(C.n===47,'47 Helden im Roster (24 + 4 Alchemisten + 4 Fluchweber + 4 Berserker + 4 Abyss-Magier + 6 Pack-Helden + Turm-Held Jin)');ok(C.aby===4&&C.abyOk===4,'alle 4 Abyss-Magier haben das Profil Abyss und ihre Abyss-Zeile ('+C.abyOk+'/'+C.aby+')');ok(C.hex===5&&C.hexOk===5,'alle 5 Hexenmeister haben das Profil Hexenmeister ('+C.hexOk+'/'+C.hex+')');
  ok(C.miss.length===0,'jeder Held bekommt auf allen Stufen ein Bild (außer Hain/Erde: '+C.noHE+' Helden bleiben bei den bestehenden Effekten) '+C.miss.slice(0,3).join(','));
  /* g) Zeit je Bild: 10 belegte Plätze */
  const T=await pg.evaluate(()=>{const cv=document.createElement('canvas');cv.width=412;cv.height=640;const c=cv.getContext('2d');let best=1e9;
    const fill=()=>{SKIF.reset();for(let i=0;i<10;i++)SKIF.spawn(i%15,60+i*30,250,200+i*10,350,105,0,0,5)};
    fill();for(let f=0;f<60;f++){SKIF.draw(c,.001);c.getImageData(0,0,1,1)}
    for(let r=0;r<3;r++){fill();const t0=performance.now();for(let f=0;f<200;f++){SKIF.draw(c,.001);c.getImageData(0,0,1,1)}best=Math.min(best,(performance.now()-t0)/200)}
    SKIF.reset();return best});
  ok(T<2,'Zeichnen mit 10 belegten Plätzen (inkl. Rasterung, bester von 3 Läufen) unter 2 ms je Bild ('+T.toFixed(2)+' ms)');
  ok(errs.length===0,'keine Fehler auf der Seite: '+errs.join(' | '));
  await b.close()}
(async()=>{if(PORT)await browser();console.log(`Skill-Effektbilder: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)})();
