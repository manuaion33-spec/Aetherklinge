/* Entwicklungs-Auren aus Sprite-Sheets (Patch 0.20).
   node tests/auren.js <www> [Port]
   ohne Port: Stufen-Zuordnung 5–14, 11 Elemente, Zentrierung (Mitte/halbe Höhe je Atlas), Prestige-Dämpfung 10–14, Frame-Slicing und Schleife, Atlanten (Maße, Transparenz, keine Kästen/Linien),
              Umfärben (Farbverlauf je Element), Grafikstufen, Überladung, Quelltext (Trennung, Bild-Schleife, Cache, Reihenfolge).
   mit Port (Server auf <www>): Aura liegt mittig auf der Körpermitte, Kampf und Heldenseite mit Auren, alle Elemente × Stufen, Cache bleibt im Limit, keine Fehler. */
const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const W=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');

/* --- Regeln laden (ohne Browser) --- */
const ctx={console,Math,Object,Uint8ClampedArray,Map,Set};vm.createContext(ctx);
vm.runInContext(src('vfxdata.js')+'\n'+src('aurasheets.js')+'\n'+src('auradata.js')+'\n'+src('aurafx.js')+'\n;this.AUS=AUS;this.AURA=AURA;this.AURFX=AURFX;this.VFXD=VFXD',ctx);
const {AUS,AURA,AURFX,VFXD}=ctx;
const ELS=['glut','flut','hain','sturm','licht','schatten','frost','erde','zeit','aether','seuche'];

/* Stufen-Zuordnung */
ok(JSON.stringify(AURA.ELS)===JSON.stringify(ELS),'11 Elemente in fester Reihenfolge');
for(let r=0;r<5;r++)for(const e of ELS)ok(AURA.layers(r,e,0,0).length===0,'keine Aura unter Stufe 5 ('+r+' '+e+')');
const base=[5,6,7,8].map(r=>AURA.layers(r,'glut',0,0));
ok(base.every(L=>L.length===1),'Stufe 5–8: genau eine ruhige Schicht');
ok(new Set(base.map(L=>L[0].sheet)).size===4,'Stufe 5–8: jede Stufe eigenes Sheet ('+base.map(L=>L[0].sheet).join(', ')+')');
ok(base.every(L=>['runic_seal','pulse_waves','moonveil_orbit','astral_gyroscope'].includes(L[0].sheet)),'Basis aus Siegel, Wellen, Orbit, Gyroskop');
for(const e of ELS){
  for(let r=5;r<=8;r++)ok(AURA.layers(r,e,0,0)[0].sheet===base[r-5][0].sheet,'Basis gleich für alle Elemente '+e+' '+r);
  for(let r=9;r<=14;r++){const L=AURA.layers(r,e,0,0);ok(L.length>=1&&L.length<=2,'höchstens 2 Schichten '+e+' '+r);
    ok(L[L.length-1].sheet===AURA.EL[e],'Hauptschicht = Element-Aura '+e+' '+r)}
  ok(AURA.layers(20,e,0,0)===AURA.layers(14,e,0,0),'über 14 bleibt 14 ('+e+')')}
ok(new Set(ELS.map(e=>AURA.EL[e])).size===11,'jedes Element hat ein eigenes Sheet');
for(const e of ELS){const s=AURA.EL[e];ok(AUS[s],'Sheet vorhanden '+s);ok(AURA.OWN[s]===e||(e==='zeit'&&!AURA.OWN[s]),'Zuordnung OWN '+e)}
{const last=r=>{const L=AURA.layers(r,'flut',0,0);return L[L.length-1]};
  for(let r=10;r<=14;r++){ok(last(r).sz>=last(r-1).sz&&last(r).a>=last(r-1).a,'Stufe '+r+': Hauptschicht wächst');
    ok(AURA.layers(r,'flut',0,0).length===2,'Stufe '+r+': Element-Aura + ruhige Zweitschicht')}
  ok(AURA.layers(13,'flut',0,0)[0].sheet==='starfall_cascade'&&AURA.layers(14,'flut',0,0)[0].sheet==='starfall_cascade','13–14: Sternenfall dahinter')}
/* alle Schichten bleiben dezent: kein Vollton, der den Helden zudeckt */
for(let r=5;r<=14;r++)for(const L of AURA.layers(r,'licht',0,0))ok(L.a>0&&L.a<=.95&&L.sz>=.8&&L.sz<=1.3,'Deckkraft/Größe im Rahmen '+r+' '+L.sheet);
/* Grafikstufen */
for(const e of ELS)for(let r=5;r<=14;r++){const m=AURA.layers(r,e,1,0),l=AURA.layers(r,e,2,0),h=AURA.layers(r,e,0,0);
  ok(m.length===1&&l.length===1,'Mittel/Sparsam: eine Schicht '+e+r);ok(m[0].sheet===h[h.length-1].sheet,'Mittel behält die Hauptschicht '+e+r);
  ok(m[0].fps===AURA.CFG.fpsMid&&l[0].fps===0,'Bildrate Mittel/Sparsam '+e+r);ok(l[0].a<h[h.length-1].a,'Sparsam dezenter '+e+r)}
/* Überladung (Aufstieg IV–V) */
for(const e of ELS){const o=AURA.layers(14,e,0,1),p=AURA.layers(14,e,0,0);ok(o[0].sheet==='seraph_rays'&&o[o.length-1].sheet===p[p.length-1].sheet,'Überladung: Strahlen + Element-Aura '+e)}
ok(Object.isFrozen(AURA.layers(12,'frost',0,0)),'Ergebnis vorab berechnet und eingefroren');
ok(AURA.layers(12,'frost',0,0)===AURA.layers(12,'frost',0,0),'Nachschlagen liefert dasselbe Objekt (keine Zuteilung)');

/* Umfärben */
for(let r=5;r<=14;r++)for(const e of ELS)for(const L of AURA.layers(r,e,0,0)){
  ok(L.tint===(AURA.OWN[L.sheet]!==e),'Umfärben nur ohne eigenes Element '+L.sheet+' '+e);ok(L.key===(L.tint?L.sheet+'|'+e:L.sheet),'Schlüssel '+L.key)}
{const luts=ELS.map(e=>AURFX.lut(e));ok(luts.every(t=>t.length===768),'Farbverlauf 256 Stufen');
  ok(new Set(luts.map(t=>Array.from(t.slice(600,603)).join())).size===11,'jedes Element eigene Farbe');
  for(let i=0;i<11;i++){const t=luts[i],hi=t[255*3]+t[255*3+1]+t[255*3+2],mid=t[128*3]+t[128*3+1]+t[128*3+2],lo=t[0]+t[1]+t[2];
    ok(mid>=lo&&hi>lo,'Verlauf beginnt dunkel '+ELS[i]);
    const p=VFXD.EL[ELS[i]].pal[3],m=AURA.CFG.tintMix,P=[1,3,5].map(k=>255+(parseInt(p.slice(k,k+2),16)-255)*m);ok(Math.abs(t[765]-P[0])<3&&Math.abs(t[766]-P[1])<3&&Math.abs(t[767]-P[2])<3,'hellste Stufe = Palette, gedämpft '+ELS[i])}
  ok(AURFX.lut('glut')===AURFX.lut('glut'),'Farbverlauf gemerkt')}

/* Zentrierung: jede Aura wird mit ihrer Mitte (cx/cy) auf die Körpermitte gelegt, Größe über die halbe Höhe hh */
ok(AURA.CFG.TY>=40&&AURA.CFG.TY<=60&&AURA.CFG.R>=50&&AURA.CFG.R<=80,'Körpermitte und Aura-Radius gesetzt (TY '+AURA.CFG.TY+', R '+AURA.CFG.R+')');
ok(AURA.CFG.tintMix>.5&&AURA.CFG.tintMix<1,'Umfärben gedämpft (tintMix '+AURA.CFG.tintMix+')');
for(const s of Object.keys(AUS)){const d=AUS[s];
  ok(d.cx>d.fw*.4&&d.cx<d.fw*.6,'waagrechte Mitte nahe der Bildmitte '+s+' ('+d.cx+'/'+d.fw+')');
  ok(d.cy>d.fh*.3&&d.cy<d.fh*.7&&d.hh>d.fh*.3&&d.hh<=d.fh*.5+.5,'senkrechte Mitte und halbe Höhe '+s);
  ok(d.cy-d.hh>=-.5&&d.cy+d.hh<=d.fh+.5,'Inhaltsband im Bild '+s)}
/* Größe der Hauptschicht: von Stufe 5 bis 14 nie kleiner, Unterschied zwischen Elementen nur über das Sheet, nicht über die Größe */
{const sz=r=>{const L=AURA.layers(r,'hain',0,0);return L[L.length-1].sz};for(let r=6;r<=14;r++)ok(sz(r)>=sz(r-1),'Hauptschicht wächst konzentrisch '+r);
  for(let r=10;r<=14;r++){const L=AURA.layers(r,'hain',0,0);ok(L[0].sz>L[1].sz&&L[0].a<L[1].a,'Zweitschicht '+r+': größer und blasser als die Hauptschicht')}}

/* Prestige-Dämpfung 10–14 (tiers.js): Deckkraft und Sättigung < 1, mit der Stufe leicht steigend */
{const tc={console,Math,Object,RAR:{}};for(let t=1;t<=20;t++)tc.RAR[t]={n:'',c:'#fff'};vm.createContext(tc);
  try{vm.runInContext(src('tiers.js')+';this.TIER_CFG=TIER_CFG;this.TIERS=TIERS;this.softHex=softHex',tc);const C=tc.TIER_CFG;
    for(let t=10;t<=14;t++){const f=C[t].soft;ok(f&&f.a>=.6&&f.a<1&&f.sat>=.6&&f.sat<1,'Stufe '+t+': Dämpfung gesetzt');
      if(t>10)ok(f.a>=C[t-1].soft.a&&f.sat>=C[t-1].soft.sat,'Stufe '+t+': Steigerung bleibt erhalten');
      for(const el of ELS){const pl=tc.TIERS.plan(t,el,0);ok(pl.sa===f.a&&pl.sat===f.sat,'Plan trägt Dämpfung '+t+' '+el)}}
    const g=tc.softHex('#ff0000',.5);ok(g!=='#ff0000'&&parseInt(g.slice(3,5),16)>0,'softHex entsättigt ('+g+')');ok(tc.softHex('#808080',.5)==='#808080','Grau bleibt grau')}
  catch(e){ok(false,'tiers.js laden: '+e.message)}
  const f=src('tierfx.js');const calls=f.match(/tget\(p\.keys\.\w+,\w+,p\.sat,p\)|tget\('o'[^;]*?,p\.sat\)/g)||[];
  ok(calls.length>=10&&calls.every(x=>/,p\.sat(,p)?\)$/.test(x)),'jedes vorgezeichnete Prestige-Bild wird gedämpft ('+calls.length+')');
  ok((f.match(/\*p\.sa\b|globalAlpha=p\.sa\b|a0\*p\.sa/g)||[]).length>=12,'Deckkraft-Dämpfung in allen Schichten');
  ok(/function tget\(key,make,sat,arg\)[\s\S]{0,120}tdesat\(make\(arg\),sat\)/.test(f),'Entsättigen nur beim Erzeugen (Cache), nicht pro Bild');
  ok(/softHex\(P0\[q\],k\)/.test(f),'Karten-Kacheln mit gedämpften Farben')}

/* Frame-Takt und Schleife */
for(const s of Object.keys(AUS)){const d=AUS[s];ok(d.n===16&&d.cols===4,'16 Bilder, 4×4 '+s);
  const seen=new Set();for(let i=0;i<16;i++)seen.add(AURA.frame(i/12+1e-6,12,d.n,0));ok(seen.size===16,'alle 16 Bilder in einer Runde '+s)}
ok(AURA.frame(16/12+1e-6,12,16,0)===0,'Schleife: nach 16 Bildern wieder Bild 0');
ok(AURA.frame(-.5,12,16,0)>=0&&AURA.frame(-.5,12,16,0)<16,'negativer Zeitpunkt bleibt im Bereich');
ok(AURA.frame(3.7,0,16,9)===0,'Bildrate 0 = Standbild');
ok(AURA.frame(0,12,16,5)===5,'Phase verschiebt den Start');

/* Atlanten prüfen (Python + Pillow): Maße, Transparenz, keine deckend dunklen Kästen, keine Trennlinien, Bilder bewegen sich */
{const py=`
import json,sys,numpy as np
from PIL import Image
d=json.loads(sys.argv[1]);out={}
for k,v in d.items():
  im=Image.open(sys.argv[2]+'/'+v['f']).convert('RGBA');a=np.asarray(im).astype(int);A=a[...,3]
  fw,fh=v['fw'],v['fh'];rows=-(-v['n']//v['cols'])
  dark=int(((A>200)&(a[...,:3].max(-1)<40)).sum())
  full_r=int(((A>200).mean(1)>.9).sum());full_c=int(((A>200).mean(0)>.9).sum())
  cells=[A[(i//v['cols'])*fh:(i//v['cols']+1)*fh,(i%v['cols'])*fw:(i%v['cols']+1)*fw] for i in range(v['n'])]
  diff=int(np.abs(cells[0]-cells[v['n']//2]).sum()>0)
  ax=v['ax']>0 and v['ax']<fw and v['ay']>fh*.6 and v['ay']<=fh
  cov=float((A>8).mean())
  out[k]=dict(w=im.width,h=im.height,ok=(im.width==fw*v['cols'] and im.height==fh*rows),dark=dark,fr=full_r,fc=full_c,diff=diff,ax=bool(ax),cov=cov)
print(json.dumps(out))`;
  let R=null;try{R=JSON.parse(cp.execFileSync('python3',['-c',py,JSON.stringify(AUS),W],{encoding:'utf8'}))}catch(e){ok(false,'Atlanten prüfen: '+e.message.split('\n')[0])}
  if(R)for(const k of Object.keys(AUS)){const r=R[k];ok(r.ok,'Atlas-Maße '+k+' '+r.w+'×'+r.h);ok(r.dark===0,'keine deckend dunklen Pixel (Kasten) '+k+': '+r.dark);
    ok(r.fr===0&&r.fc===0,'keine Rahmen-/Trennlinien '+k);ok(r.diff,'Bilder bewegen sich '+k);ok(r.ax,'Fußpunkt im unteren Bereich '+k);ok(r.cov<.75,'kein gefülltes Rechteck '+k+' ('+r.cov.toFixed(2)+')')}}
{let kb=0;for(const s of Object.keys(AUS))kb+=fs.statSync(path.join(W,AUS[s].f)).size/1024;ok(kb<3500,'Atlanten zusammen '+Math.round(kb)+' KB');
  const used=new Set();for(let r=5;r<=14;r++)for(const e of ELS)for(const ov of[0,1])for(const L of AURA.layers(r,e,0,ov))used.add(L.sheet);
  ok(Object.keys(AUS).every(s=>used.has(s)),'jedes Sheet wird genutzt');ok([...used].every(s=>AUS[s]),'jedes genutzte Sheet ist vorhanden')}

/* Quelltext: Trennung, Bild-Schleife, Cache, Reihenfolge */
{const d=src('auradata.js'),f=src('aurafx.js'),g=src('game.js'),gu=src('guard.js'),ix=src('index.html');
  ok(!/document|window|getContext|Image\(|save\./.test(d),'auradata.js: kein DOM, kein Spielstand');
  const loop=f.slice(f.indexOf('BILD-SCHLEIFE'),f.indexOf('ENDE BILD-SCHLEIFE'));ok(loop.length>100,'Bild-Schleife markiert');
  ok(!/\bnew\b|=>|\.push\(|\.map\(|\.filter\(|\.slice\(|document|Math\.random/.test(loop),'Bild-Schleife ohne neue Objekte/Zufall');
  ok(/AURA\.CFG\.TY/.test(loop)&&/heroAnchor\(u\)/.test(loop)&&/g=S\.g\|\|d/.test(loop)&&/g\.cx\*k/.test(loop)&&/g\.cy\*k/.test(loop)&&/\/d\.hh/.test(loop)&&!/d\.a[xy]/.test(loop),'Zeichnen mittig auf der Körpermitte (cx/cy/hh statt Fußpunkt; Klar mit neu gemessener Mitte S.g, Größe wie Weich)');
  ok(!/save\.|\.hp\s*=|gauge\s*=/.test(f),'aurafx.js ändert keinen Spielzustand');
  ok(/\['Auren',\(\)=>AURFX\.IMG/.test(gu)&&/\['Auren-Farben',\(\)=>AURFX\.TINT/.test(gu),'Caches in guard.js angemeldet');
  ok(/while\(TINT\.size>AURA\.CFG\.lim\)/.test(f),'Umfärb-Cache mit LRU-Grenze');
  const hu=g.slice(g.indexOf('function drawHeroUnit'),g.indexOf('function drawFoeHud'));const ia=hu.indexOf('AURFX.under'),ib=hu.indexOf('drawHero(');
  ok(ia>0&&(ib<0||ia<ib||hu.indexOf('ASCFX.under')>ia),'Kampf: Aura vor (hinter) dem Helden gezeichnet');
  ok(/AURFX\.warm\(heroes\)/.test(g),'Vorladen beim Kampfstart');
  const p=s=>ix.indexOf('<script src="'+s+'"');ok(p('vfxdata.js')<p('aurasheets.js')&&p('aurasheets.js')<p('auradata.js')&&p('auradata.js')<p('ascendfx.js')&&p('ascendfx.js')<p('aurafx.js')&&p('aurafx.js')<p('game.js')&&p('aurafx.js')<p('guard.js'),'Ladereihenfolge')}

async function browser(){const {chromium,devices}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({...devices['Pixel 7']})).newPage();
  const errs=[];pg.on('pageerror',e=>{if(!/drawStory/.test(e.stack||''))errs.push(e.message)});
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{if(story)endStory()});await pg.waitForTimeout(700);await pg.evaluate(()=>closeModal());
  /* Kampf mit fünf Helden auf Stufe 5, 9, 11, 13, 14 */
  const r1=await pg.evaluate(async()=>{const want=[5,9,11,13,14],ids=[];
    for(const r of want){const h=HEROES.find(x=>!x.cat&&!ids.includes(x.id)&&x.r<=r&&(()=>{for(let ev=0;ev<14;ev++){try{if(formOf(x,ev).r===r)return true}catch(e){}}return false})());
      let ev=0;for(;ev<14;ev++){try{if(formOf(h,ev).r===r)break}catch(e){}}save.owned[h.id]={lv:1,xp:0,aw:0,ev};ids.push(h.id)}
    save.team=ids;store();const sd=customStage({L:1,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde',boss:1}]],music:'battle'});startBattle(sd);
    await new Promise(r=>setTimeout(r,2500));return{rs:heroes.map(u=>u.r),st:AURFX.stats(),pend:AURFX.stats().pend,ids}});
  ok(r1.rs.join()==='5,9,11,13,14','Kampf mit Stufen '+r1.rs.join());ok(r1.st.img>=4&&r1.st.pend===0,'Atlanten geladen ('+r1.st.img+')');ok(r1.st.tint<=r1.st.lim,'Umfärb-Cache '+r1.st.tint+'/'+r1.st.lim);
  /* die Aura liegt hinter dem Helden: Mitte der Figur deckt sie nicht zu (Pixel mit und ohne Aura vergleichen) */
  const r2=await pg.evaluate(()=>{const u=heroes[4],cv=document.createElement('canvas');cv.width=cv.height=300;const c=cv.getContext('2d');
    const px=()=>Array.from(c.getImageData(140,160,20,30).data);
    c.fillStyle='#000';c.fillRect(0,0,300,300);drawHero(c,{...u,i:0},150,280,1,1);const a=px();
    c.fillRect(0,0,300,300);AURFX.under(c,u,150,280,1,1,0);drawHero(c,{...u,i:0},150,280,1,1);const b2=px();
    /* Deckkraft der Figur allein (ohne Hintergrund): deckende Pixel dürfen sich nie ändern, halbtransparente Flügel/Schleier lassen die Aura etwas durch */
    const c3=document.createElement('canvas').getContext('2d');c3.canvas.width=c3.canvas.height=300;drawHero(c3,{...u,i:0},150,280,1,1);const al=c3.getImageData(140,160,20,30).data;
    let same=0,tot=0,so=0,to=0;for(let i=0;i<a.length;i+=4){if(a[i+3]&&(a[i]+a[i+1]+a[i+2])>60){tot++;const d=Math.abs(a[i]-b2[i])+Math.abs(a[i+1]-b2[i+1])+Math.abs(a[i+2]-b2[i+2]);
      if(d<30)same++;if(al[i+3]>=200){to++;if(d<30)so++}}}
    let t0=performance.now();for(let i=0;i<500;i++)AURFX.under(c,u,150,280,1,i*.03,0);const ms=(performance.now()-t0)/500;return{same,tot,so,to,ms}});
  ok(r2.to>50&&r2.so/r2.to>.95,'Held bleibt sichtbar: '+r2.so+'/'+r2.to+' deckende Figur-Pixel unverändert');
  ok(r2.tot>20&&r2.same/r2.tot>.8,'Figur insgesamt lesbar: '+r2.same+'/'+r2.tot+' Figur-Pixel unverändert');ok(r2.ms<1.5,'Zeichnen je Held '+r2.ms.toFixed(3)+' ms');
  /* Zentrierung gemessen, in beiden Effekt-Stilen (Weich, Klar): Schwerpunkt waagrecht und Mitte des Inhaltsbands senkrecht über alle 16 Bilder.
     (a) echter Zeichner AURFX.under mit nur einer Schicht (Stufe 5/8/9, ab 10 auf Grafikstufe Mittel = Hauptschicht);
     (b) jede Schicht von 10–14 einzeln nach der Platzierungsregel (Mitte S.g bzw. d, Größe CFG.R·sz/hh). */
  /* Der Speicherwächter (guard.js, „Auren“ 6 MB / „Auren-Farben“ 8 MB je Normalgerät) darf Atlanten jederzeit verdrängen: seit §52 (160 px hoch)
     sind alle 16 Atlanten entpackt rund 22 MB groß und passen nie zugleich hinein; AURFX lädt eine verdrängte Quelle bei Bedarf neu.
     Darum wird vor jeder Messung gewartet, bis genau diese Quelle bereit ist (höchstens 2 s), und dann ohne Unterbrechung gemessen
     (synchron: der Wächter läuft über setInterval und kann dazwischen nicht verdrängen). Bleibt sie aus, zählt die Aura als leer. */
  const rc=await pg.evaluate(async()=>{const out=[],cv=document.createElement('canvas');cv.width=320;cv.height=360;const c=cv.getContext('2d',{willReadFrequently:true});
    const X=160,Y=300,S=1,TY=AURA.CFG.TY,q0=save.opt.q;
    const ready=async L=>{for(let i=0;i<80;i++){const s=AURFX.src(L);if(s)return s;await new Promise(r=>setTimeout(r,25))}return null};
    const meas=draw=>{const acc=new Float32Array(320*360);for(let f=0;f<16;f++){c.clearRect(0,0,320,360);draw(f);const d=c.getImageData(0,0,320,360).data;for(let i=0;i<acc.length;i++)acc[i]+=d[i*4+3]}
      let sx=0,sa=0;const rows=new Float32Array(360);for(let y=0;y<360;y++)for(let x=0;x<320;x++){const a=acc[y*320+x];sx+=a*x;sa+=a;rows[y]+=a}
      if(!sa)return null;let mx=0;for(const v of rows)if(v>mx)mx=v;let t=-1,b=-1;for(let y=0;y<360;y++)if(rows[y]>mx*.04){if(t<0)t=y;b=y}
      return{dx:sx/sa-X,dy:(t+b+1)/2-(Y-TY*S)}};
    for(const st of[0,1]){save.opt.fxs=st;FXS=st;fxFlush();save.opt.q=1;GQ=1;
      for(const el of ELS)for(const r of[5,8,9,12,14])AURFX.under(c,{r,el,i:0,ovT:0},X,Y,S,0,0);
      for(const el of ELS)for(const r of[10,11,12,13,14])for(const L of AURA.layers(r,el,0,0))AURFX.src(L);
      await new Promise(r=>setTimeout(r,1800));
      for(const el of ELS)for(const r of[5,8,9,12,14]){save.opt.q=1;GQ=1;const u={r,el,i:0,ovT:0};
        if(!await ready(AURA.layers(r,el,1,0)[0])){out.push({st,el,r,empty:1});continue}   /* Grafikstufe Mittel: genau diese eine Schicht zeichnet AURFX.under */
        save.opt.q=1;GQ=1;const m=meas(f=>AURFX.under(c,u,X,Y,S,f/AURA.CFG.fpsMid+.001,0));
        out.push(m?{st,el,r,k:'a',...m}:{st,el,r,empty:1})}
      for(const el of ELS)for(const r of[10,11,12,13,14])for(const L of AURA.layers(r,el,0,0)){const Sr=await ready(L);if(!Sr){out.push({st,el,r,empty:1});continue}
        const d=L.d,g=Sr.g||d,k=AURA.CFG.R*L.sz*S/d.hh;
        const m=meas(f=>c.drawImage(Sr,(f%d.cols)*d.fw,((f/d.cols)|0)*d.fh,d.fw,d.fh,X-g.cx*k,Y-TY*S-g.cy*k,d.fw*k,d.fh*k));
        out.push(m?{st,el,r,k:L.sheet,...m}:{st,el,r,empty:1})}}
    save.opt.q=q0;GQ=q0|0;save.opt.fxs=null;FXS=PXS.CFG.def;fxFlush();return out});
  {const empt=rc.filter(o=>o.empty);ok(!empt.length,'jede Aura sichtbar ('+empt.length+' leer: '+empt.slice(0,6).map(o=>o.st+o.el+o.r).join(' ')+')');
    const nm=o=>(o.st?'Klar ':'Weich ')+o.el+o.r+(o.k==='a'?'':'/'+o.k)+':';
    const bx=rc.filter(o=>!o.empty&&Math.abs(o.dx)>3),by=rc.filter(o=>!o.empty&&Math.abs(o.dy)>5);
    ok(rc.length>=2*(55+11*5*2-11),'Zentrierung in beiden Stilen gemessen ('+rc.length+')');
    ok(!bx.length,'waagrecht mittig (±3 px): '+bx.map(o=>nm(o)+o.dx.toFixed(1)).join(' '));
    ok(!by.length,'senkrecht auf der Körpermitte (±5 px): '+by.map(o=>nm(o)+o.dy.toFixed(1)).join(' '))}
  /* alle Elemente × Stufen (Grafikstufe Hoch, mit und ohne Überladung): Cache bleibt im Limit, nichts wirft.
     „Einmal geladen“: je Sheet genau ein Bild (Umfärben je Element legt kein zweites an), jedes der 16 Sheets wird angefordert, keins ist defekt.
     Nach jedem Durchlauf (synchron, vor dem nächsten Wächter-Lauf) stehen alle angeforderten Sheets in AURFX.IMG; danach darf der Wächter verdrängen. */
  const r3=await pg.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=cv.height=200;const c=cv.getContext('2d'),q0=save.opt.q,seen=new Set(),ims=new Map();let mx=0,alien=0;
    save.opt.q=0;GQ=0;
    for(let pass=0;pass<2;pass++){for(const el of ELS)for(let r=5;r<=14;r++)AURFX.under(c,{r,el,i:0,ovT:pass},100,190,1,r*.1,0);
      for(const [k,im] of AURFX.IMG){seen.add(k);ims.set(im,k);if(!AUS[k])alien++}if(AURFX.IMG.size>mx)mx=AURFX.IMG.size;await new Promise(r=>setTimeout(r,800))}
    save.opt.q=q0;GQ=q0|0;for(const [k,im] of AURFX.IMG)ims.set(im,k);
    /* jedes dabei angelegte Bild (auch ein inzwischen verdrängtes oder vom laufenden Kampf neu angefordertes) muss fertig laden; höchstens 2 s warten */
    const done=()=>{for(const im of ims.keys())if(!im.complete)return false;return true};for(let i=0;i<40&&!done();i++)await new Promise(r=>setTimeout(r,50));
    const bad=new Set();for(const [im,k] of ims)if(!(im.complete&&im.naturalWidth>0))bad.add(k);
    return{...AURFX.stats(),seen:[...seen],mx,alien,broken:bad.size,bad:[...bad]}});
  ok(r3.tint<=r3.lim&&r3.tint>=Math.min(r3.lim,5),'LRU hält das Limit ('+r3.tint+'/'+r3.lim+')');
  {const all=Object.keys(AUS),miss=all.filter(s=>!r3.seen.includes(s));
    ok(!miss.length&&!r3.alien&&r3.mx<=all.length&&r3.img<=all.length&&!r3.broken,'alle Atlanten einmal geladen ('+r3.seen.length+'/'+all.length+' angefordert'+(miss.length?', fehlt: '+miss.join(' '):'')+
      ', höchstens '+r3.mx+' Bilder zugleich, '+r3.img+' nach dem Wächter, '+r3.alien+' fremde Schlüssel, '+r3.broken+' defekt'+(r3.broken?': '+r3.bad.join(' '):'')+')')}
  /* Heldenseite zeichnet mit Aura */
  const r4=await pg.evaluate(async id=>{const h=HEROES[id];openDetail(h);await new Promise(r=>setTimeout(r,600));return{open:!!document.querySelector('#dAct'),st:AURFX.stats()}},r1.ids[4]);
  ok(r4.open,'Heldenseite offen');ok(r4.st.tint<=r4.st.lim,'Cache nach Heldenseite '+r4.st.tint);
  ok(!errs.length,'keine Fehler '+errs.join(' | '));await b.close()}

(async()=>{if(PORT)await browser();console.log(`${n} Prüfungen, ${bad} Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})();
