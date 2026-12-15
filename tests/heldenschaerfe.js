/* Tests für die Schärfe der eigenen Helden im Kampf (Patch 3.2, Issue #2). Siehe CLAUDE.md §38.
   Aufruf: node tests/heldenschaerfe.js <www> [Port]   (ohne Port: Quelltext; mit Port: Messung im echten Spiel) */
const fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
const body=(src,sig)=>{const i=src.indexOf(sig);if(i<0)return'';let d=0,j=src.indexOf('{',i);const k=j;for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'){d--;if(!d)break}}return src.slice(k,j+1)};
const D=rd('draw.js'),G=rd('game.js'),GU=rd('guard.js'),AN=rd('animfx.js');

/* ---- 1. Quelltext ---- */
ok(/edge:Object\.freeze\(\{lo:[.\d]+,hi:[.\d]+\}\)/.test(D)&&/sharp:Object\.freeze\(\{amt:/.test(D),'Randstraffung und Schärfung stehen eingefroren in HSCFG');
ok(/near:2,nearPct:\.03/.test(D)&&/Pose-Maßstab: vorhandenes Bild in der Nähe/.test(D),'Nachbarsuche für Pose-Maßstab in heroSharp');
ok(/function hsFinish\(O,w,h\)/.test(D),'Nachbearbeitung hsFinish vorhanden');
ok(!/\bnew\b|\.push\(|\.map\(|\.slice\(|=>/.test(body(strip(D),'function hsFinish')),'hsFinish legt nichts Neues an (feste Puffer, nur Schleifen)');
ok(/if\(!raw\)hsFinish\(O,w,h\)/.test(D),'Nachbearbeitung nur beim Bauen (nicht im Bild), roh abrufbar für Tests');
ok(/if\(t>0&&!\(dd&&SP\)\)c\.scale\(/.test(D),'Bild-Helden atmen ohne Skalierung (kein Nachverkleinern)');
ok(/HSCFG=Object\.freeze\(\{[^}]*lobes:3/.test(D),'alle Zahlen stehen in der eingefrorenen Konfiguration HSCFG (Lanczos-3)');
ok(/function heroSharp\(/.test(D)&&/function hsResample\(/.test(D)&&/function hsKernel\(/.test(D),'Verkleinern mit eigener Lanczos-Rechnung');
ok(/\['Helden scharf',\(\)=>HSC,/.test(GU),'Zwischenspeicher „Helden scharf“ ist in guard.js angemeldet');
ok(/HSC\.size>HSCFG\.lim/.test(D)&&/HSC\.delete\(HSC\.keys\(\)\.next\(\)\.value\)/.test(D),'LRU mit fester Obergrenze');
ok(/new Float32Array\(N\)/.test(D)&&/hsbInit/.test(D),'Arbeitspuffer sind feste Float32Array (einmal angelegt)');
ok(/if\(w>=im\.naturalWidth/.test(D),'kein Hochskalieren');
const dh=strip(body(D,'function drawHero('));
const spb=dh.slice(dh.indexOf('if(SP){'),dh.indexOf('else if(isArt)'));ok(spb.length>100&&!/document\.createElement|new ImageData|getImageData|new Float32Array/.test(spb),'Bild-Helden-Zweig von drawHero erzeugt im Bild keine Leinwände/Puffer');
ok(/heroSharp\(h\.id,dw\*s\*dd\)/.test(dh)&&/Math\.round\(dx\/q\)\*q/.test(dh),'Bild-Helden: 1:1 auf ganzen Geräte-Pixeln');
ok(/dd=SP&&c\.canvas&&c\.canvas\._d\|\|0/.test(dh),'nur Zeichenflächen mit bekannter Pixeldichte (aus fit) nutzen den scharfen Weg');
ok(/c\._d=d;/.test(G),'fit() merkt die Pixeldichte der Zeichenfläche');
ok(/function sharpWarm\(/.test(G)&&/buildParty\(\);sharpWarm\(\);(?:[^;]*BBFX[^;]*;)?spawnWave\(\)/.test(G),'scharfe Bilder werden vor dem ersten Kampfbild erzeugt');
ok(/dq=c\.canvas\._d\|\|0/.test(G)&&/ANIM\.apply\(c,h,time,p\.s,dq\)/.test(G),'Kampf: Fußpunkt und Pose auf ganzen Geräte-Pixeln');
ok(/Math\.round\(sc\*24\)\/24/.test(G)&&/e\.cv\._d=q/.test(G),'Ebenen-Zwischenspeicher (Spar-Modus) feiner abgestuft und mit Pixeldichte');
ok(/function apply\(c,u,time,sc,dq\)/.test(AN),'ANIM.apply kann die Verschiebung runden');
/* Leitplanken: nichts Neues über dem Kopf */
ok(!/crown|krone|Krone/.test(strip(body(D,'function heroSharp(')+body(D,'function hsResample('))),'Schärfe-Code zeichnet nichts dazu (keine Krone)');

/* ---- 2. Im echten Spiel ---- */
(async()=>{
if(PORT){try{
  const {chromium}=require('playwright');const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:2.75,isMobile:true,hasTouch:true}),pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2200);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  /* A. Zahlen gegen eine unabhängige Lanczos-Rechnung (doppelte Genauigkeit, direkte Faltung) */
  const A=await pg.evaluate(()=>{const o=[],W=184;
    const lz=x=>{x=Math.abs(x);if(x<1e-9)return 1;if(x>=3)return 0;const p=Math.PI*x;return 3*Math.sin(p)*Math.sin(p/3)/(p*p)};
    for(const id of [0,9,18]){const im=HSPR.IMG.get(id),nw=im.naturalWidth,nh=im.naturalHeight,h=Math.round(W*nh/nw);
      const c0=document.createElement('canvas');c0.width=nw;c0.height=nh;const g0=c0.getContext('2d');g0.drawImage(im,0,0);const S=g0.getImageData(0,0,nw,nh).data;
      const sc=nw/W,sy=nh/h,fx=Math.max(1,sc),fy=Math.max(1,sy);
      const sh=hsResample(im,W,h,true),G=sh.getContext('2d').getImageData(0,0,sh.width,sh.height).data;
      /* getrennte Rechnung mit Float64 */
      const T=new Float64Array(W*nh*4);
      for(let y=0;y<nh;y++)for(let x=0;x<W;x++){const c=(x+.5)*sc-.5;let a=Math.max(0,Math.ceil(c-3*fx)),z=Math.min(nw-1,Math.floor(c+3*fx)),ws=0,r=0,g=0,bl=0,al=0;for(let k=a;k<=z;k++){const w=lz((k-c)/fx),q=(y*nw+k)*4,A_=S[q+3]/255;ws+=w;r+=S[q]*A_*w;g+=S[q+1]*A_*w;bl+=S[q+2]*A_*w;al+=S[q+3]*w}const o_=(y*W+x)*4;T[o_]=r/ws;T[o_+1]=g/ws;T[o_+2]=bl/ws;T[o_+3]=al/ws}
      let mse=0,cnt=0,hfS=0,hfN=0;const R=new Float64Array(W*h*4);
      for(let y=0;y<h;y++)for(let x=0;x<W;x++){const c=(y+.5)*sy-.5;let a=Math.max(0,Math.ceil(c-3*fy)),z=Math.min(nh-1,Math.floor(c+3*fy)),ws=0,r=0,g=0,bl=0,al=0;for(let k=a;k<=z;k++){const w=lz((k-c)/fy),q=(k*W+x)*4;ws+=w;r+=T[q]*w;g+=T[q+1]*w;bl+=T[q+2]*w;al+=T[q+3]*w}
        const o_=(y*W+x)*4;R[o_]=r/ws;R[o_+1]=g/ws;R[o_+2]=bl/ws;R[o_+3]=Math.max(0,Math.min(255,al/ws))}
      for(let i=0;i<W*h;i++){const o_=i*4,a=G[o_+3]/255;const pr=G[o_]*a,pg=G[o_+1]*a,pb=G[o_+2]*a;mse+=((pr-R[o_])**2+(pg-R[o_+1])**2+(pb-R[o_+2])**2)/3;cnt++}
      /* Vergleich mit dem Browser-Weg (alter Zustand): Hochfrequenz-Energie */
      const old=document.createElement('canvas');old.width=W;old.height=h;old.getContext('2d').drawImage(im,0,0,W,h);
      const hf=(cv)=>{const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data,w=cv.width;let e=0;for(let y=0;y<cv.height-1;y++)for(let x=0;x<w-1;x++){const i=(y*w+x)*4;if(d[i+3]<200)continue;const L=k=>(d[k]*.3+d[k+1]*.59+d[k+2]*.11)*d[k+3]/255,l=L(i);e+=(L(i+4)-l)**2+(L(i+w*4)-l)**2}return e};
      /* Silhouette und mittlere Farbe bleiben gleich (nichts weg, nichts dazu) */
      const area=d=>{let s=0;for(let i=3;i<d.length;i+=4)s+=d[i]/255;return s};
      const aN=area(G),aO=area(S)*(W*h)/(nw*nh);
      o.push({id,mse:+(mse/cnt).toFixed(2),hfNeu:Math.round(hf(heroSharp(id,W))),hfAlt:Math.round(hf(old)),areaRatio:+(aN/aO).toFixed(3)})}
    return o});
  for(const r of A){ok(r.mse<8,'Held '+r.id+': Abstand zur unabhängigen Lanczos-Rechnung klein ('+r.mse+')');ok(r.hfNeu>=r.hfAlt*1.05,'Held '+r.id+': mehr Detailschärfe als der Browser-Weg (+'+Math.round((r.hfNeu/r.hfAlt-1)*100)+' %)');ok(Math.abs(r.areaRatio-1)<.02,'Held '+r.id+': Silhouette unverändert (Flächenverhältnis '+r.areaRatio+')')}
  /* B. Echter Kampf: Größe 1:1, ganze Pixel, Zwischenspeicher, keine Zuteilung */
  const B=await pg.evaluate(async()=>{const A=__ae,S=A.save;S.cleared=10;A.startStage(3);await new Promise(r=>setTimeout(r,2500));
    const P=CanvasRenderingContext2D.prototype,od=P.drawImage,rec=[];let made=0,idata=0;
    P.drawImage=function(im,...a){if(im&&im.width&&HSC&&[...HSC.values()].includes(im)){const t=this.getTransform(),k=Math.hypot(t.a,t.b);rec.push({cw:im.width,dw:a[2]*k,ox:t.e,oy:t.f,dx:a[0]*k,dy:a[1]*k})}return od.call(this,im,...a)};
    const ohr=window.hsResample;window.hsResample=function(...a){made++;return ohr.apply(this,a)};
    await new Promise(r=>setTimeout(r,1500));const mb=made,m1=made;heroSharp(1,252);const spy=made>m1;P.drawImage=od;window.hsResample=ohr;
    const off=v=>Math.abs(v-Math.round(v));
    const res={spy,made:mb,n:rec.length,scale:Math.max(...rec.map(r=>Math.abs(r.dw/r.cw-1))),ox:Math.max(...rec.map(r=>off(r.ox))),oyc:Math.max(...rec.map(r=>off(r.oy))),size:HSC.size,lim:HSCFG.lim,
      dev:Math.max(...rec.map(r=>Math.max(off(r.ox+r.dx),off(r.oy+r.dy)))),reg:!!GUARD.defs.find(d=>d.name==='Helden scharf')};
    /* Zwischenspeicher: viele Größen, bleibt unter der Grenze */
    for(let i=0;i<120;i++)heroSharp(i%24,60+(i%40)*4);res.sizeAfter=HSC.size;
    /* kein Hochskalieren */res.up=heroSharp(0,400);
    /* Pose-Maßstab (±2 %): nächstes vorhandenes Bild, keine Neuberechnung; weit entfernte Größe: neues Bild */
    {HSC.clear();const a=heroSharp(1,184),m0=made;const b2=heroSharp(1,188.5),c2=heroSharp(1,179.5);res.near=!!a&&a===b2&&a===c2&&made===m0;res.far=heroSharp(1,220)!==a}
    return res});
  ok(B.n>=60,'scharfe Helden-Bilder im Kampf gezeichnet ('+B.n+' Zeichnungen)');
  ok(B.scale<.05,'Zeichengröße 1:1 zur vorbereiteten Größe, in der Pose höchstens 5 % daneben (größte Abweichung '+(B.scale*100).toFixed(1)+' %)');
  ok(B.ox<.06&&B.oyc<.06,'Fußpunkt auf ganzen Geräte-Pixeln (Abweichung x '+B.ox.toFixed(3)+', y '+B.oyc.toFixed(3)+')');
  ok(B.made===0,'während des Kampfes wird kein Heldenbild neu verkleinert (Treffer im Zwischenspeicher, '+B.made+' Neuberechnungen)');
  ok(B.spy,'Messfühler für Neuberechnungen funktioniert (neue Größe zählt)');
  ok(B.size<=B.lim&&B.sizeAfter<=B.lim,'Zwischenspeicher bleibt unter der Grenze ('+B.sizeAfter+'/'+B.lim+')');
  ok(B.near,'Pose-Verformung (±2 %) nimmt das vorhandene Bild ohne Neuberechnung');
  ok(B.far,'deutlich andere Größe bekommt ein eigenes Bild');
  ok(B.up===null,'kein Hochskalieren (Zielgröße über dem Original gibt null zurück)');
  ok(B.reg,'in guard.js angemeldet');
  /* D. Nachbearbeitung (Rand straffen, Innenkanten schärfen) an allen Helden-Sprites (HSD.n, heute 36), roh gegen fertig */
  const Dm=await pg.evaluate(()=>{const W=184,o=[];
    const st=cv=>{const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data,w=cv.width,h=cv.height;let nz=0,semi=0,sil=0,gs=[],mean=[0,0,0],mc=0;
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=(y*w+x)*4,a=d[i+3];if(a>0)nz++;if(a>10&&a<245)semi++;if(a>=128)sil++;
        if(a>=250&&d[i-w*4+3]>=250&&d[i+w*4+3]>=250&&d[i-4+3]>=250&&d[i+4+3]>=250){const L=k=>d[k]*.3+d[k+1]*.59+d[k+2]*.11;gs.push(Math.hypot(L(i+4)-L(i-4),L(i+w*4)-L(i-w*4))/2);mean[0]+=d[i];mean[1]+=d[i+1];mean[2]+=d[i+2];mc++}}
      gs.sort((a,b)=>a-b);return{semi:semi/nz,sil,g95:gs[Math.floor(gs.length*.95)],mean:mean.map(v=>v/mc)}};
    for(let id=0;id<HSD.n;id++){const im=HSPR.IMG.get(id),h=Math.round(W*im.naturalHeight/im.naturalWidth),a=hsResample(im,W,h,true),f=hsResample(im,W,h),A=a.getContext('2d').getImageData(0,0,W,h).data,F=f.getContext('2d').getImageData(0,0,W,h).data;
      let mx=0,ds=[0,0,0],dn=0;for(let i=0;i<W*h;i++){const o=i*4;if(A[o+3]>=250&&F[o+3]>=250){dn++;for(let c=0;c<3;c++){mx=Math.max(mx,Math.abs(F[o+c]-A[o+c]));ds[c]+=F[o+c]-A[o+c]}}}
      const sa=st(a),sf=st(f);o.push({id,semi:sf.semi/Math.max(1e-9,sa.semi),sil:sf.sil/sa.sil,g95:sf.g95/sa.g95,dm:Math.max(...ds.map(v=>Math.abs(v/dn))),mx})}
    return{o,cfg:HSCFG.sharp.lim,eqEdge:HSCFG.edge.lo+HSCFG.edge.hi}});
  ok(Dm.o.every(r=>r.semi<.8),'Nachbearbeitung: weniger halbdurchsichtige Randpixel (schlechtester Held '+Math.max(...Dm.o.map(r=>r.semi)).toFixed(2)+' des Rohwerts)');
  ok(Dm.o.every(r=>r.g95>1.08),'Nachbearbeitung: Innenkanten schärfer (kleinster Gewinn '+Math.min(...Dm.o.map(r=>r.g95)).toFixed(2)+'×)');
  ok(Dm.o.every(r=>Math.abs(r.sil-1)<.02),'Nachbearbeitung: Silhouette (Deckkraft ab 50 %) bleibt innerhalb 2 % (größte Abweichung '+(Math.max(...Dm.o.map(r=>Math.abs(r.sil-1)))*100).toFixed(2)+' %)');
  ok(Dm.o.every(r=>r.dm<3),'Nachbearbeitung: mittlere Farbe unverändert (größte Verschiebung '+Math.max(...Dm.o.map(r=>r.dm)).toFixed(2)+')');
  ok(Dm.o.every(r=>r.mx<=Dm.cfg+1),'Nachbearbeitung: kein Überschwingen über die Grenze '+Dm.cfg+' (größte Änderung '+Math.max(...Dm.o.map(r=>r.mx))+')');
  ok(Math.abs(Dm.eqEdge-1)<.001,'Randkurve symmetrisch um 50 % (Fläche bleibt)');
  /* C. Spar-Modus (Ebenen-Zwischenspeicher): zeichnet ohne Fehler, Pixeldichte gesetzt */
  const C=await pg.evaluate(async()=>{FXSLOT=.05;await new Promise(r=>setTimeout(r,1200));const e=[...HLC.values()];const r={n:e.length,d:e.every(x=>x.cv._d>0),w:e.every(x=>x.cv.width>0)};FXSLOT=0;return r});
  ok(C.n>=1&&C.d&&C.w,'Spar-Modus: Heldenebenen mit Pixeldichte ('+C.n+' Ebenen)');
  ok(errs.length===0,'keine Seitenfehler: '+errs.slice(0,2).join(' | '));
  await b.close()}catch(e){ok(false,'Browserprobe: '+e.message)}}
console.log(bad?`${bad} von ${n} Prüfungen fehlgeschlagen`:`Alle ${n} Heldenschärfe-Tests bestanden`+(PORT?' (mit Browser)':''));process.exit(bad?1:0)})();
