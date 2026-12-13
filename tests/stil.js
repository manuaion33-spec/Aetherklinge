/* Effekt-Stil „Klar (Pixel)“ (Patch 0.21).
   node tests/stil.js <www> [Port] [vorschau.png]
   ohne Port: reine Pixel-Regeln aus pxstyle.js an künstlichen Bildern (Stufen, Farbrampe, Krümel, Dunst, Kontur nur im eigenen Bild,
              Schwellen je Atlas, Mitte nach dem Umwandeln, Prestige-Glätten), Laufzeit, Quelltext (Trennung, Cache, Einstellung, Reihenfolge).
   mit Port (Server auf <www>): Kampf in beiden Stilen ohne Fehler, Umschalten leert die Caches, Klar-Atlanten haben nur feste Deckkraft-Stufen,
              Prestige ohne weiche Flächen, Held bleibt lesbar, Zeichenzeit, Cache-Grenzen. Mit dritter Angabe: Vergleichsbild Weich | Klar (ohne Beschriftung). */
const fs=require('fs'),path=require('path');
const W=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0,OUT=process.argv[4]||'';
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}else if(process.env.V)console.log('ok',m)};
const src=f=>fs.readFileSync(path.join(W,f),'utf8');
const PXS=require(path.join(W,'pxstyle.js')),C=PXS.CFG;

/* --- reine Regeln --- */
{const t=src('pxstyle.js').replace(/\/\*[\s\S]*?\*\//g,'');   /* ohne Kommentare */
  ok(!/document|window|save\.|localStorage|Math\.random|getContext/.test(t),'pxstyle.js ist rein (kein DOM, kein Spielstand, kein Zufall)');
  ok(C.def===1,'Standard ist Klar');ok(C.tones===4&&C.aLv.length===2&&C.aLv[1]<255,'4 Farbstufen, 2 Deckkraft-Stufen, nie voll deckend');
  ok(C.auA>0&&C.auA<1&&C.pillarA<1&&C.partA<1&&C.sealA<1,'Klar zeichnet Auren, Säulen, Teilchen und Siegel gedämpft');
  ok(JSON.stringify(C.soft)===JSON.stringify(['aura','streak']),'weiche Prestige-Flächen und Lichtbalken entfallen im klaren Stil')}
const pal=['#202838','#4060a0','#80b0e0','#ffffff'];
{const R=PXS.ramp(pal);ok(R.length===12&&R[0]===0x20&&R[1]===0x28&&R[2]===0x38,'Rampe beginnt mit dem dunkelsten Palettenton');
  ok(R[9]>=R[6]&&R[10]>=R[7]&&R[11]>=R[8],'Glanzstufe heller als die hellste Palettenstufe');
  ok(PXS.ramp(pal).join()===R.join(),'Rampe deterministisch')}
/* künstlicher Atlas: 2 Bilder à 16×16 nebeneinander */
const FW=16,FH=16,AW=32,AH=16;
function atlas(){const d=new Uint8ClampedArray(AW*AH*4);const set=(x,y,a,v=200)=>{const j=(y*AW+x)*4;d[j]=v;d[j+1]=v;d[j+2]=v;d[j+3]=a};
  for(let y=5;y<10;y++)for(let x=4;x<9;x++)set(x,y,240,230);           /* kräftiges Quadrat */
  for(let x=3;x<10;x++){set(x,4,130,120);set(x,10,130,120)}             /* blasser Saum direkt am Quadrat */
  set(13,2,250,250);                                                    /* einzelner Krümel */
  for(let y=12;y<15;y++)for(let x=10;x<15;x++)set(x,y,130,90);          /* rein blasser Fleck ohne kräftige Form */
  for(let y=6;y<10;y++)for(let x=12;x<16;x++)set(x,y,240,220);          /* kräftige Form am rechten Bildrand von Bild 0 */
  for(let y=6;y<10;y++)for(let x=21;x<25;x++)set(x,y,240,220);          /* Form in Bild 1 */
  return d}
const A=(d,x,y)=>d[(y*AW+x)*4+3],RGB=(d,x,y)=>Array.from(d.slice((y*AW+x)*4,(y*AW+x)*4+3)).join();
{const R=PXS.ramp(pal),d=PXS.aura(atlas(),AW,AH,FW,FH,R);
  const allowed=new Set([0,C.aLv[0],C.aLv[1],C.olA]);let other=0;for(let j=3;j<d.length;j+=4)if(!allowed.has(d[j]))other++;
  ok(!other,'nur feste Deckkraft-Stufen (0, blass, kräftig, Kontur): '+other+' andere');
  const tones=new Set([0,1,2,3].map(i=>[R[i*3],R[i*3+1],R[i*3+2]].join())),ol=C.ol.join();let bc=0;
  for(let y=0;y<AH;y++)for(let x=0;x<AW;x++){const a=A(d,x,y);if(!a)continue;const c=RGB(d,x,y);if(a===C.olA?c!==ol:!tones.has(c))bc++}
  ok(!bc,'Farben nur aus der Rampe, Kontur dunkel: '+bc+' abweichend');
  ok(A(d,6,7)===C.aLv[1],'kräftiges Quadrat bleibt voll');ok(A(d,5,4)===C.aLv[0],'blasser Saum an kräftiger Form bleibt (blass)');
  ok(A(d,13,2)===0,'einzelner Krümel fällt weg');let fog=0;for(let y=12;y<15;y++)for(let x=10;x<15;x++)if(A(d,x,y)&&A(d,x,y)!==C.olA)fog++;ok(!fog,'rein blasser Dunst fällt weg');
  ok(A(d,9,7)===C.olA&&RGB(d,9,7)===ol,'dunkle Kontur neben kräftigen Pixeln');
  ok(A(d,16,7)===0,'keine Kontur über die Bildgrenze ins Nachbarbild');ok(A(d,20,7)===C.olA,'Kontur im Nachbarbild an eigener Form');
  ok(PXS.aura(atlas(),AW,AH,FW,FH,R).join()===d.join(),'Umwandlung deterministisch')}
/* Schwellen je Atlas: blasse Schleier behalten Form, dichte Effekte werden begrenzt */
{const mk=f=>{const d=new Uint8ClampedArray(4000*4);for(let i=0;i<4000;i++)d[i*4+3]=f(i/4000);return d};
  const [s0,s1]=PXS.cuts(mk(u=>20+u*90)),[d0,d1]=PXS.cuts(mk(u=>40+u*215));
  ok(s0>=C.auMin[0]*255-1&&s0<=C.auMin[1]*255+1&&s1>=s0+20,'Schleier: Schwellen tiefer, aber Dunst fällt weg ('+s0.toFixed(0)+'/'+s1.toFixed(0)+')');
  ok(d0===C.auMin[1]*255&&d1===C.aMid[1]*255,'dichter Effekt: Schwellen an der Obergrenze ('+d0+'/'+d1+')');
  const keep=(d,a0)=>{let k=0,t=0;for(let j=3;j<d.length;j+=4)if(d[j]>5){t++;if(d[j]>=a0)k++}return k/t};
  ok(keep(mk(u=>20+u*90),s0)>.2,'Schleier behält sichtbaren Anteil ('+(keep(mk(u=>20+u*90),s0)*100).toFixed(0)+' %)')}
/* Mitte nach dem Umwandeln */
{const d=new Uint8ClampedArray(AW*AH*4);for(let f=0;f<2;f++)for(let y=4;y<12;y++)for(let x=6;x<10;x++)d[((y)*AW+f*FW+x)*4+3]=200;
  const g=PXS.geo(d,AW,AH,FW,FH);ok(g&&Math.abs(g.cx-7.5)<.01&&g.cy===8&&g.hh===4,'Mitte und halbe Höhe gemessen ('+JSON.stringify(g)+')');
  ok(PXS.geo(new Uint8ClampedArray(AW*AH*4),AW,AH,FW,FH)===null,'leerer Atlas: keine Mitte')}
/* Prestige/Aufstieg glätten */
{const d=new Uint8ClampedArray([200,13,100,20, 200,13,100,100, 10,250,129,180, 255,255,255,255]);PXS.clean(d);
  ok(d[3]===0,'Dunst unter aMin fällt weg');ok([d[7],d[11],d[15]].every(a=>C.snap.includes(a)),'Deckkraft auf feste Stufen');
  ok([4,5,6,8,9,10,12,13,14].every(i=>d[i]%C.q===0||d[i]===255),'Farben in Stufen (Abstand '+C.q+')')}
/* Laufzeit: einmal je Atlas und Element, nicht im Bild */
{const w=4*130,h=4*112,d=new Uint8ClampedArray(w*h*4);let s=7;for(let i=0;i<d.length;i++){s=(s*1103515245+12345)&0x7fffffff;d[i]=s>>16&255}
  const t0=Date.now();PXS.aura(d,w,h,130,112,PXS.ramp(pal));PXS.geo(d,w,h,130,112);const ms=Date.now()-t0;ok(ms<400,'Umwandeln eines Atlas '+ms+' ms (einmalig)')}

/* --- Quelltext --- */
{const af=src('aurafx.js'),ad=src('auradata.js'),tf=src('tierfx.js'),as=src('ascendfx.js'),g=src('game.js'),dr=src('draw.js'),ix=src('index.html');
  ok(/pkey:/.test(ad),'eigener Cache-Schlüssel für Klar (pkey)');ok(/PXS\.aura\(/.test(af)&&/c\.g=PXS\.geo\(/.test(af),'Auren: Umwandeln und Mitte einmal beim Erzeugen');
  const loop=af.slice(af.indexOf('BILD-SCHLEIFE'),af.indexOf('ENDE BILD-SCHLEIFE'));
  ok(/sm=c\.imageSmoothingEnabled/.test(loop)&&/c\.imageSmoothingEnabled=sm/.test(loop),'Auren: Glättung wird wiederhergestellt');
  ok(!/new |=>|\.push\(|\.map\(|\.filter\(|\.slice\(|PXS\.aura|PXS\.geo/.test(loop),'Bild-Schleife ohne neue Objekte und ohne Umwandeln');
  ok(/flush:/.test(af)&&/TINT\.clear\(\)/.test(af),'Auren-Cache leerbar');
  ok(/PXS\.clean\(/.test(tf)&&/tpx\(\)/.test(tf),'Prestige: Glätten einmal in tdesat (Cache TSPR)');
  ok((tf.match(/imageSmoothingEnabled=sm/g)||[]).length>=3,'Prestige: Glättung wird wiederhergestellt');
  ok(/PXS\.CFG\.soft\.includes\('aura'\)/.test(tf)&&/PXS\.CFG\.soft\.includes\('streak'\)/.test(tf),'Prestige: weiche Fläche und Lichtbalken entfallen im klaren Stil');
  ok(/styl\(/.test(as)&&/PXS\.CFG\.(pillarA|partA|sealA)/.test(as),'Aufstieg: Siegel/Säulen geglättet, Wucht gedämpft');
  ok(/id="oFX"/.test(g)&&/save\.opt\.fxs=\+e\.target\.value;FXS=save\.opt\.fxs;fxFlush\(\)/.test(g),'Einstellung „Effekt-Stil“ mit Leeren der Caches');
  const fl=g.slice(g.indexOf('function fxFlush'));ok(/TSPR\.clear\(\)/.test(fl)&&/AURFX\.flush\(\)/.test(fl)&&/ASCFX\.SEAL\.clear\(\)/.test(fl)&&/PCACHE\.clear\(\)/.test(fl),'fxFlush leert Prestige, Auren, Siegel, Porträts');
  ok(/FXS=save\.opt\.fxs==null\?PXS\.CFG\.def:save\.opt\.fxs\|0/.test(g),'Stil wird je Bild aus dem Spielstand gelesen (keine Rechnung)');
  ok(/let GQ=0,BGD=0,FXS=1/.test(dr),'FXS in draw.js angelegt');
  const sc=[...ix.matchAll(/<script src="([^"]+)\.js"><\/script>/g)].map(m=>m[1]);
  ok(sc.indexOf('pxstyle')>sc.indexOf('vfxdata')&&sc.indexOf('pxstyle')<sc.indexOf('aurasheets')&&sc.indexOf('pxstyle')<sc.indexOf('tierfx'),'Reihenfolge: pxstyle vor Auren und Prestige')}

/* --- Browser --- */
async function browser(){const {chromium,devices}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({...devices['Pixel 7']})).newPage();
  const errs=[];pg.on('pageerror',e=>{if(!/drawStory/.test(e.stack||''))errs.push(e.message)});
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{if(story)endStory()});await pg.waitForTimeout(600);await pg.evaluate(()=>closeModal());
  /* Kampf mit Stufen 5, 9, 12, 14 und 14 + Apex, beide Stile */
  const r1=await pg.evaluate(async()=>{const want=[5,9,12,14,14],ids=[];
    for(const r of want){const h=HEROES.find(x=>!x.cat&&!ids.includes(x.id)&&(()=>{for(let ev=0;ev<14;ev++){try{if(formOf(x,ev).r===r)return true}catch(e){}}return false})());
      let ev=0;for(;ev<14;ev++){try{if(formOf(h,ev).r===r)break}catch(e){}}save.owned[h.id]={lv:1,xp:0,aw:0,ev};ids.push(h.id)}
    save.owned[ids[4]].asc=5;save.team=ids;store();const out={};
    for(const st of[1,0,1]){save.opt.fxs=st;FXS=st;fxFlush();
      const sd=customStage({L:1,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde',boss:1}]],music:'battle'});startBattle(sd);
      await new Promise(r=>setTimeout(r,2600));
      const cv=document.createElement('canvas');cv.width=cv.height=300;const c=cv.getContext('2d');let t0=performance.now();
      for(let i=0;i<60;i++)for(const u of heroes){if(typeof AURFX!=='undefined')AURFX.under(c,u,150,280,1,i*.03,u.asc|0);if(typeof ASCFX!=='undefined')ASCFX.under(c,u,150,280,1,i*.03);drawHero(c,u,150,280,1,i*.03);if(typeof ASCFX!=='undefined')ASCFX.over(c,u,150,280,1,i*.03)}
      out['s'+st]={ms:(performance.now()-t0)/60/heroes.length,tspr:TSPR.size,tlim:TLIM,au:AURFX.stats(),seal:ASCFX.stats(),rs:heroes.map(u=>u.r).join(),asc:heroes[4].asc|0}}
    return out});
  for(const k of['s0','s1']){const o=r1[k];ok(o.rs==='5,9,12,14,14'&&o.asc===5,k+': Kampf mit Stufen '+o.rs+' und Apex '+o.asc);
    ok(o.ms<4,k+': Zeichnen je Held '+o.ms.toFixed(3)+' ms');ok(o.tspr<=o.tlim,k+': Prestige-Cache '+o.tspr+'/'+o.tlim);
    ok(o.au.tint<=o.au.lim&&o.au.pend===0,k+': Auren-Cache '+o.au.tint+'/'+o.au.lim);ok(o.seal.cache<=o.seal.lim,k+': Siegel-Cache '+o.seal.cache+'/'+o.seal.lim)}
  /* Umschalten über die Einstellung: Caches werden geleert, Klar-Atlanten haben nur feste Deckkraft-Stufen */
  const r2=await pg.evaluate(async aLv=>{$('mute').click();await new Promise(r=>setTimeout(r,300));const sel=document.getElementById('oFX');
    const opts=sel?sel.options.length:0;const before=AURFX.stats().tint+TSPR.size;
    sel.value='0';sel.dispatchEvent(new Event('change'));const afterW=AURFX.stats().tint+TSPR.size,stW=save.opt.fxs;
    sel.value='1';sel.dispatchEvent(new Event('change'));const stK=save.opt.fxs;closeModal();
    const sd=customStage({L:1,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde',boss:1}]],music:'battle'});startBattle(sd);await new Promise(r=>setTimeout(r,2600));
    const al=new Map();let n=0;for(const [k,cv] of AURFX.TINT){if(!k.endsWith('|p'))continue;n++;const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;for(let j=3;j<d.length;j+=4)al.set(d[j],(al.get(d[j])||0)+1)}
    /* Prestige im klaren Stil: Deckkraft nur in wenigen Stufen */
    const pa=new Set();let pn=0;for(const v of TSPR.values()){if(!(v instanceof HTMLCanvasElement)||pn>20)continue;pn++;const d=v.getContext('2d').getImageData(0,0,v.width,v.height).data;for(let j=3;j<d.length;j+=4*7)pa.add(d[j])}
    return{opts,before,afterW,stW,stK,n,al:[...al.keys()].sort((a,b)=>a-b),pa:[...pa].sort((a,b)=>a-b),pn}},PXS.CFG.aLv);
  ok(r2.opts===2,'Einstellung „Effekt-Stil“ mit 2 Möglichkeiten');ok(r2.before>0&&r2.afterW===0&&r2.stW===0&&r2.stK===1,'Umschalten speichert den Stil und leert die Caches ('+r2.before+' → '+r2.afterW+')');
  const allowed=[0,...PXS.CFG.aLv,PXS.CFG.olA];ok(r2.n>=3&&r2.al.every(a=>allowed.includes(a)),'Klar-Atlanten nur mit festen Deckkraft-Stufen ('+r2.n+' Atlanten: '+r2.al.join(',')+')');
  ok(r2.pn>=3&&r2.pa.length<=PXS.CFG.snap.length+1,'Prestige-Bilder mit höchstens '+(PXS.CFG.snap.length+1)+' Deckkraft-Stufen ('+r2.pa.join(',')+')');
  /* Held bleibt lesbar: deckende Figur-Pixel ändern sich durch Aura und Siegel nicht */
  const r3=await pg.evaluate(()=>{const u=heroes[3],cv=document.createElement('canvas');cv.width=cv.height=300;const c=cv.getContext('2d');const px=()=>c.getImageData(130,150,40,90).data;
    c.fillStyle='#000';c.fillRect(0,0,300,300);drawHero(c,{...u,i:0},150,280,1,1);const a=px();
    c.fillRect(0,0,300,300);AURFX.under(c,u,150,280,1,1,0);ASCFX.under(c,u,150,280,1,1);drawHero(c,{...u,i:0},150,280,1,1);const b2=px();
    const c3=document.createElement('canvas').getContext('2d');c3.canvas.width=c3.canvas.height=300;drawHero(c3,{...u,i:0},150,280,1,1);const al=c3.getImageData(130,150,40,90).data;
    let so=0,to=0;for(let i=0;i<a.length;i+=4)if(al[i+3]>=200){to++;if(Math.abs(a[i]-b2[i])+Math.abs(a[i+1]-b2[i+1])+Math.abs(a[i+2]-b2[i+2])<30)so++}return{so,to}});
  ok(r3.to>200&&r3.so/r3.to>.97,'Held bleibt lesbar: '+r3.so+'/'+r3.to+' deckende Figur-Pixel unverändert');
  /* Vergleichsbild Weich | Klar ohne Beschriftung: Zeilen Stufe 8, 10, 12, 14, 14 + Apex; Spalten Glut, Frost, Licht, Schatten */
  if(OUT){const url=await pg.evaluate(async()=>{const els=['glut','frost','licht','schatten'],R=[8,10,12,14,15],CW=170,CH=210,GAP=16;
      const cv=document.createElement('canvas');cv.width=CW*els.length*2+GAP;cv.height=CH*R.length;const c=cv.getContext('2d');c.fillStyle='#0c0f18';c.fillRect(0,0,cv.width,cv.height);
      const forms=[];for(const el of els){const h=HEROES.find(x=>x.el===el&&x.r===5&&!x.cat)||HEROES.find(x=>x.el===el&&!x.cat);
        for(const r0 of R){const r=Math.min(14,r0);let f=null;for(let ev=0;ev<14&&!f;ev++){try{const g=formOf(h,ev);if(g&&g.r===r)f=g}catch(e){}}if(!f)f={...formOf(h,0),r};
          forms.push({...f,i:0,asc:r0===15?5:0,ovT:r0===15?2:0})}}
      for(const st of[0,1]){save.opt.fxs=st;FXS=st;fxFlush();const x0=st?CW*els.length+GAP:0;
        const wc=document.createElement('canvas').getContext('2d');   /* Vorladen auf eigener Fläche, nichts landet im Bild */
        for(const u of forms){AURFX.under(wc,u,0,0,1,0,u.asc);ASCFX.under(wc,u,0,0,1,0);drawHero(wc,u,0,0,1,0)}await new Promise(r=>setTimeout(r,2000));
        c.fillStyle=st?'#141a28':'#10141f';c.fillRect(x0,0,CW*els.length,cv.height);
        forms.forEach((u,k)=>{const col=(k/R.length)|0,row=k%R.length,x=x0+col*CW+CW/2,y=row*CH+CH-22;
          c.save();c.beginPath();c.rect(x0+col*CW,row*CH,CW,CH);c.clip();AURFX.under(c,u,x,y,1,.4,u.asc);ASCFX.under(c,u,x,y,1,.4);drawHero(c,u,x,y,1,.4);ASCFX.over(c,u,x,y,1,.4);c.restore()})}
      save.opt.fxs=null;FXS=PXS.CFG.def;fxFlush();return cv.toDataURL('image/png')});
    fs.writeFileSync(OUT,Buffer.from(url.split(',')[1],'base64'));ok(fs.statSync(OUT).size>50000,'Vergleichsbild geschrieben: '+OUT)}
  ok(!errs.length,'keine Fehler '+errs.join(' | '));await b.close()}

(async()=>{if(PORT)await browser();console.log(`${n} Prüfungen, ${bad} Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})();
