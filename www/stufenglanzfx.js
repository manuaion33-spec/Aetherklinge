/* Stufen-Glanz 14★–20★ zeichnen (Patch 4.42, CLAUDE.md §93). Daten und Regeln in stufenglanz.js (SGLZ).
   back   leuchtender Rand HINTER dem Bild-Helden (vorgezeichnet aus der Silhouette: Linien, dunkle Kontur, Lichthof, Prisma, Ätherzacken)
   front  Glanzbänder (nur Körper, Kopf ausgenommen), Lauflichter, Funken an Randpunkten (nie auf dem Kopf), Schwebeteilchen, Apex-Stern
   under  Klassen-Aura hinter dem Helden im äußeren Bereich (Schildwall, Klingenkranz, Blutflammen), Gesicht und Oberkörper bleiben frei
   css/tag Kartenrahmen je Stufe und Klasse (Kacheln, Kampfkarten, Beschwörungskarten)
   Vorgezeichnetes liegt im Zwischenspeicher RIMC (je Held und Größenklasse des gezeichneten Bildes, eine Stufe/Klasse/Grafikstufe; guard.js „Stufen-Glanz“).
   Es wird aus dem Bild gebaut, das drawHero wirklich zeichnet (heroSharp: Geräte-Pixel), deshalb sind die Breiten Bildschirm-Pixel.
   Vorwärmen vor dem Kampf (warm, aus sharpWarm). Normal überblendet mit dunkler Kontur, kein additives Weiß (§7); nichts über dem Kopf (§24). */
const SGLFX=(()=>{
  const TAU=6.283185307;
  const CFG=Object.freeze({lim:24,sec:24,ain:110,headK:.17,headW:.45,f0:110,fMin:.75,fMax:1.7,K:.85,W:1.15});   /* W: halbe Breite der Klassen-Aura in R (Rand der äußersten Form, auch im Kampf nicht breiter) */
  const RIMC=new Map();
  const ST={build:0,hit:0,front:0,under:0};
  let on=true,tick=0,SC=null,SG=null,DB=null,OB=null,QB=null,BP=null,BS=null,SB=null,SBX=null,BAND=null,RING=null;
  const gq=()=>typeof GQ!=='undefined'?GQ|0:0;
  const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  /* Prisma-Farbe für einen Anteil 0..1 (Verlauf durch STAUR.PRISM), nur beim Bauen */
  function prismAt(P,u,o){u-=Math.floor(u);const n=P.length,x=u*n,i=Math.floor(x)%n,j=(i+1)%n,k=x-Math.floor(x),a=P[i],b=P[j];
    for(let c=0;c<3;c++)o[c]=Math.round(a[c]+(b[c]-a[c])*k);return o}

  /* ── Bauen (einmal je Bild, Stufe, Klasse, Grafikstufe; nie im Bild) ── */
  /* Gemeinsame Hilfsflächen (einmal, wachsen nur beim Bauen): SB Zwischenfläche für die Glanzbänder, BAND weiches Band (Alpha 0→1→0), RING weicher Ring */
  function aux(cw,ch){if(!SB){SB=document.createElement('canvas');SB.width=64;SB.height=64;SBX=SB.getContext('2d')}
    if(SB.width<cw)SB.width=cw;if(SB.height<ch)SB.height=ch;
    if(!BAND){BAND=document.createElement('canvas');BAND.width=64;BAND.height=4;const b=BAND.getContext('2d');if(b){const g=b.createLinearGradient(0,0,64,0);
      g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.3,'rgba(255,255,255,.55)');g.addColorStop(.5,'#ffffff');g.addColorStop(.7,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');b.fillStyle=g;b.fillRect(0,0,64,4)}}
    if(!RING){RING=document.createElement('canvas');RING.width=RING.height=128;const r=RING.getContext('2d');if(r){const g=r.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.7,'rgba(255,255,255,0)');g.addColorStop(.86,'#ffffff');g.addColorStop(1,'rgba(255,255,255,0)');r.fillStyle=g;r.fillRect(0,0,128,128)}}}
  function make(im,id,p){
    const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height;if(!W||!H||typeof document==='undefined')return null;
    if(!SC){SC=document.createElement('canvas');SG=SC.getContext('2d',{willReadFrequently:true})}
    if(!SG)return null;SC.width=W;SC.height=H;SG.clearRect(0,0,W,H);SG.drawImage(im,0,0,W,H);
    let px;try{px=SG.getImageData(0,0,W,H).data}catch(e){return null}
    const A=CFG.ain;let x0=W,x1=-1,y0=H,y1=-1,sx=0,sy=0,sn=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[(y*W+x)*4+3]>=A){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;sx+=x;sy+=y;sn++}
    if(x1<0||sn<20)return null;
    const cx=sx/sn,cy=sy/sn;
    /* Hals und Kopfspalte: Hals aus HSD (Anteil der Bildhöhe), Kopf = mittlere Spalte darüber (gemessen, gedeckelt) */
    const hsd=typeof hsdE==='function'?hsdE(id):typeof HSD!=='undefined'&&HSD.list&&HSD.list[id]?HSD.list[id]:null,neckY=Math.round(H*(hsd&&hsd.neck?hsd.neck:.5));
    let hx=0,hn=0;for(let y=y0;y<neckY;y++)for(let x=x0;x<=x1;x++)if(px[(y*W+x)*4+3]>=A&&Math.abs(x-cx)<(x1-x0)*.3){hx+=x;hn++}
    hx=hn?hx/hn:cx;const headHalf=Math.max(4,Math.min((x1-x0)*.3,(x1-x0)*CFG.headK+3));
    const f=Math.max(CFG.fMin,Math.min(CFG.fMax,H/CFG.f0)),R=p.rim,wl=R.w*f,gap=R.gap*f,cont=.9*f,band=R.lines*wl+(R.lines-1)*gap,glow=R.glow*f,sl=R.sl*f;
    /* Rand-Charakteristik der Klasse (stufenglanz.js CLS.rim): Runen-Kerben, Schattensaum, Wogen und Stiche */
    const RM=p.cls.rim,mod=RM.m,full=p.gq<2,shw=mod==='shadow'&&full?1.7*f:0,slk=mod==='shadow'?1.18:1,spw=mod==='shadow'?3.5:2.6,ntk=mod==='notch'&&full?1.9*f:0,wg=mod==='wave'&&full?Math.max(glow,2.6*f):mod==='crack'&&full?Math.max(glow,3*f)*(p.r>=19?1.7:1):glow,crk=mod==='crack'&&full?(4.2+.6*(p.r-14)+(p.r>=19?2.4:0))*f:0,cN=RM.n+2*(p.r-14)+(p.r>=19?RM.n:0);   /* ab 19 brechen die Risse deutlich weiter aus */   /* crk: Länge der Raumrisse (14 kurz → 20 lang), cN: Zahl der Risse rundum (10 → 22) */   /* ntk: Runen-Kerben stehen nach außen, wg: Wogen-Schein schon ab 14★; Sparsam (gq>=2): nur die Randlinie, ohne Saum, Kerben-Zacken und Schein */
    const ext=band+cont+shw+Math.max(wg*(mod==='wave'?1.25:1),sl*slk,ntk,crk)+1,pad=Math.ceil(ext)+1;
    const ox=x0-pad,oy=y0-pad,cw=x1-x0+1+2*pad,ch=y1-y0+1+2*pad,N=cw*ch;
    /* Abstand zur Figur (Fasen-Abstand 1 / √2, zwei Durchläufe), in festen, nur wachsenden Puffern */
    if(!DB||DB.length<N){DB=new Float32Array(N);OB=new Uint8Array(N);QB=new Int32Array(N)}const D=DB,INF=1e6,O=OB,Q=QB;
    /* Außen = vom Rand her erreichbare durchsichtige Pixel. Eingeschlossene Lücken (zwischen Arm und Körper) zählen als Figur: kein Rand mitten im Körper */
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const X=x+ox,Y=y+oy;O[y*cw+x]=(X>=0&&Y>=0&&X<W&&Y<H&&px[(Y*W+X)*4+3]>=A)?1:0}
    let qh=0,qt=0;for(let x=0;x<cw;x++){const a=x,b=(ch-1)*cw+x;if(!O[a]){O[a]=2;Q[qt++]=a}if(!O[b]){O[b]=2;Q[qt++]=b}}
    for(let y=1;y<ch-1;y++){const a=y*cw,b=y*cw+cw-1;if(!O[a]){O[a]=2;Q[qt++]=a}if(!O[b]){O[b]=2;Q[qt++]=b}}
    while(qh<qt){const i=Q[qh++],x=i%cw;
      if(x>0&&!O[i-1]){O[i-1]=2;Q[qt++]=i-1}if(x<cw-1&&!O[i+1]){O[i+1]=2;Q[qt++]=i+1}
      if(i>=cw&&!O[i-cw]){O[i-cw]=2;Q[qt++]=i-cw}if(i+cw<N&&!O[i+cw]){O[i+cw]=2;Q[qt++]=i+cw}}
    for(let i=0;i<N;i++)D[i]=O[i]===2?INF:0;
    const S2=1.41421356;
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const i=y*cw+x;let v=D[i];if(!v)continue;
      if(x>0&&D[i-1]+1<v)v=D[i-1]+1;if(y>0){if(D[i-cw]+1<v)v=D[i-cw]+1;if(x>0&&D[i-cw-1]+S2<v)v=D[i-cw-1]+S2;if(x<cw-1&&D[i-cw+1]+S2<v)v=D[i-cw+1]+S2}D[i]=v}
    for(let y=ch-1;y>=0;y--)for(let x=cw-1;x>=0;x--){const i=y*cw+x;let v=D[i];if(!v)continue;
      if(x<cw-1&&D[i+1]+1<v)v=D[i+1]+1;if(y<ch-1){if(D[i+cw]+1<v)v=D[i+cw]+1;if(x<cw-1&&D[i+cw+1]+S2<v)v=D[i+cw+1]+S2;if(x>0&&D[i+cw-1]+S2<v)v=D[i+cw-1]+S2}D[i]=v}
    const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const g=cv.getContext('2d');if(!g)return null;
    const out=g.createImageData(cw,ch),o=out.data,C=p.col,P=p.prism.map(rgb),cMain=rgb(C.main),cLight=rgb(C.light),cAcc=rgb(C.acc),cCore=rgb(C.core),cEdge=rgb(C.edge),cDeep=rgb(C.deep),cCa=rgb(C.ca),tmp=[0,0,0];
    /* Farbe der Linie i (von innen): 1 Linie = Stufe; 2 = Kern (Klasse) + Stufe; 3 = Akzent + Stufe + hell. Prisma färbt die äußere Linie und den Lichthof nach dem Winkel. */
    const lineCol=(i,ang)=>{const L=R.lines;if(R.prism&&i===L-1)return prismAt(P,ang,tmp);return L===1?cMain:L===2?(i?cMain:cCore):(i===0?cAcc:i===1?cMain:cLight)};
    const ncx=cx-ox,ncy=cy-oy,nhx=hx-ox,nNeck=neckY-oy,spk=R.spike,offs=SGLZ.rnd(id,9);
    for(let y=0;y<ch;y++){const hz=y<nNeck?1:Math.max(0,1-(y-nNeck)/6);   /* Kopfzone: über dem Hals ganz ohne Zacken und Lichthof, darunter auf 6 px weich eingeblendet */
      for(let x=0;x<cw;x++){const i=y*cw+x,d=D[i];if(d<=0||d>ext)continue;const q=i*4;
        const head=hz>0&&Math.abs(x-nhx)<=headHalf+ext?hz:0,lw=1-head*(1-CFG.headW),gw=1-head;
        const ang=(Math.atan2(y-ncy,x-ncx)+Math.PI)/TAU;let col=null,al=0;const dd=d-.5;
        if(dd<band){const k=Math.floor(dd/(wl+gap)),r0=dd-k*(wl+gap);if(r0<wl){col=lineCol(Math.min(k,R.lines-1),ang);al=lw;
            if(k>=R.lines-1&&RM.n){const u=ang*RM.n+offs,fr=u-Math.floor(u);
              if(mod==='notch'&&fr<RM.a){col=cLight;al=.9*lw}   /* Magier: helle Runen-Kerben in festem Takt */
              else if(mod==='wave'){const v=(ang*RM.n*9+offs)%1;if(v<RM.a){col=cEdge;al=.85*lw}}}}   /* Fluchweber: genähte Linie (Stiche rundum) */
          else{col=cEdge;al=.85*lw}}
        else if(dd<band+cont){col=cEdge;al=.8*lw}
        else if(dd<band+cont+shw){if(gw>0){col=cDeep;al=.62*gw}}   /* Hexenmeister: dunkler Schattensaum direkt am Umriss (nicht am Kopf) */
        else{const e=dd-band-cont-shw;
          if(spk&&gw>0){const u=ang*spk+offs,fr=u-Math.floor(u),j=Math.floor(u),L=sl*slk*(.6+.4*SGLZ.rnd(j,id))*Math.max(0,1-Math.abs(fr-.5)*2*spw);
            if(e<L){col=R.gp?prismAt(P,ang+.5,tmp):cLight;al=(L-e<1.2?.95:.85-.45*e/(sl||1))*gw;if(L-e<1.2)col=cEdge}}
          if(!col&&crk&&gw>0&&e<crk){const u=ang*cN+offs*3,fr=u-Math.floor(u),j=Math.floor(u),L=crk*(.55+.45*SGLZ.rnd(j,id+7));   /* Abyss: gezackter Raumriss nach außen, dunkler Kern, helle Bruchkanten */
            if(e<L){const zz=((e/(1.7*f))|0)&1?1:-1,cc=.07+zz*.022*(e/L),hw=(.05*(1-e/L)+.016)*(p.r>=19?1.35:1),df=Math.abs(fr-cc);if(df<hw){col=df<hw*.5?cEdge:cCa;al=(df<hw*.5?.92:.85)*gw}}}
          if(!col&&ntk&&gw>0&&e<ntk){const u=ang*RM.n+offs,fr=u-Math.floor(u);if(fr<RM.a*.75){col=e>ntk-.8*f?cEdge:cLight;al=.92*gw}}   /* Magier: Runen-Kerben ragen als helle Zacken nach außen */
          const gl=mod==='wave'?wg*(.55+.7*(.5+.5*Math.sin(ang*TAU*RM.n+offs*TAU))):glow;   /* Fluchweber: wogender Lichthof (ab 14★) */
          if(!col&&gl>0&&e<gl&&gw>0){const v=1-e/gl;col=R.gp?prismAt(P,ang,tmp):mod==='shadow'&&e<gl*.35?cCa:mod==='crack'&&e<gl*.5?cDeep:cMain;al=(mod==='notch'?.5*v*v*v:mod==='crack'&&e<gl*.5?.5*v:mod==='crack'&&p.r>=19?.62*v:.42*v*v)*gw}}   /* Abyss: Leeren-Schimmer (dunkles Indigo) direkt am Umriss, außen das Stufenlicht */
        if(col&&al>0){o[q]=col[0];o[q+1]=col[1];o[q+2]=col[2];o[q+3]=Math.round(255*Math.min(1,al))}}}
    g.putImageData(out,0,0);
    /* Glanz-Bild: Silhouette in der Glanzfarbe, Kopf ausgenommen; Maske für die weichen Glanzbänder */
    let gl=null;if(p.sheen.n){aux(cw,ch);gl=document.createElement('canvas');gl.width=cw;gl.height=ch;const gg=gl.getContext('2d');
      if(gg){const go=gg.createImageData(cw,ch),gd=go.data,cG=rgb(C.gloss);
        for(let y=0;y<ch;y++){const Y=y+oy;if(Y<0||Y>=H)continue;const inHead=y<nNeck,hz=inHead?Math.min(1,(nNeck-y)/6):0,cc=cG;
          for(let x=0;x<cw;x++){const X=x+ox;if(X<0||X>=W)continue;const a=px[(Y*W+X)*4+3];if(a<8)continue;const head=hz>0&&Math.abs(x-nhx)<=headHalf+2?hz:0,w=1-head;if(w<=0)continue;
            const q=(y*cw+x)*4;gd[q]=cc[0];gd[q+1]=cc[1];gd[q+2]=cc[2];gd[q+3]=Math.round(a*.9*w)}}
        gg.putImageData(go,0,0)}}
    /* Randpunkte für Funken und Lauflicht: je Winkelsektor der äußerste Randpunkt außerhalb der Kopfzone, in Winkel-Reihenfolge ab der Kopflücke */
    /* Abstand der Funken zur Kopfspalte: größte Ausdehnung eines Funkens samt Strahlen, Lauflicht oder Zacken */
    const SPp=p.spark,hm=2+Math.max(ext*.6,(SPp.z||0)*f*(SPp.x?2.3:1.2)+3*f+(p.cls.drift||0)*f*1.4);   /* schwebende Funken (Fluchweber) brauchen mehr Abstand */
    const SEC=CFG.sec;if(!BP||BP.length<SEC*2){BP=new Float32Array(SEC*2);BS=new Float32Array(SEC)}
    for(let k=0;k<SEC;k++){BS[k]=-1;BP[k*2]=0;BP[k*2+1]=0}
    for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=(y*W+x)*4;if(px[i+3]<A)continue;
      if(px[i+3-4]>=A&&px[i+3+4]>=A&&px[i+3-W*4]>=A&&px[i+3+W*4]>=A)continue;
      if(y<neckY+hm*.5&&Math.abs(x-hx)<headHalf+hm)continue;
      const dx=x-cx,dy=y-cy,dist=dx*dx+dy*dy,k=Math.min(SEC-1,Math.floor((Math.atan2(dy,dx)+Math.PI)/TAU*SEC));
      if(dist>BS[k]){BS[k]=dist;BP[k*2]=x-ox;BP[k*2+1]=y-oy}}
    /* größte Lücke (Kopf) suchen, dahinter beginnen */
    let gapAt=0,gapLen=-1;for(let k=0;k<SEC;k++){if(BS[k]>=0)continue;let n=0;while(n<SEC&&BS[(k+n)%SEC]<0)n++;if(n>gapLen){gapLen=n;gapAt=(k+n)%SEC}}
    let m=0;const pts=new Float32Array(SEC*2);for(let s=0;s<SEC;s++){const k=(gapAt+s)%SEC;if(BS[k]<0)continue;pts[m*2]=BP[k*2];pts[m*2+1]=BP[k*2+1];m++}
    /* Apex-Stern an der Waffe (WFX.A, Sprite-Pixel 267×198 → Bild-Pixel) */
    let fx=-1,fy=-1;if(typeof WFX!=='undefined'&&WFX.A[id]&&typeof HSD!=='undefined')for(const a of WFX.A[id]){const ax=a[0]*W/HSD.w,ay=a[1]*H/HSD.h,fl=9*f*2.4;
      if(ay<neckY+fl&&Math.abs(ax-hx)<headHalf+fl)continue;fx=ax-ox;fy=ay-oy;break}   /* nie über dem Kopf: sonst der nächste Ankerpunkt oder keiner */
    ST.build++;
    return{cv,gl,id,r:p.r,k:p.k,gq:p.gq,W,H,ox,oy,cw,ch,bx:x0-ox,by:y0-oy,bw:x1-x0+1,bh:y1-y0+1,cx:ncx,cy:ncy,neck:nNeck,hx:nhx,hm:headHalf+hm,f,pts,m,fx,fy}}
  /* Zwischenspeicher je Held und Größenklasse: sieben Plätze (Stufe 14–20), damit ein Formwechsel auf der Heldenseite nicht neu baut. Der am längsten nicht gebrauchte Eintrag fliegt zuerst. */
  /* Schlüssel: Held und Größenklasse (Breite in Stufen von 2^(1/3) ≈ 26 %). Rand, Glanz und Randpunkte sind in Bild-Pixeln des Bau-Bildes gespeichert und werden
     beim Zeichnen auf die wirkliche Breite skaliert (sx = dw / e.W): ein Kamera-Zoom oder eine leicht andere Schärfe-Breite baut deshalb nicht neu. */
  const keyOf=(im,id)=>{const w=im.naturalWidth||im.width||1,b=Math.round(Math.log2(w/100)*3);return id*16+(b<0?0:b>15?15:b)};
  function get(im,id,p){if(!im)return null;const j=p.r-SGLZ.MINR,key=keyOf(im,id);let S=RIMC.get(key),e=S?S[j]:null;
    if(e&&e.k===p.k&&e.gq===p.gq&&e.id===id){S.u=++tick;ST.hit++;return e}
    e=make(im,id,p);if(!e)return null;
    if(!S){S=[null,null,null,null,null,null,null];RIMC.set(key,S)}S[j]=e;S.u=++tick;
    while(RIMC.size>CFG.lim){let ok=null,ou=Infinity;for(const [k,v] of RIMC)if(v.u<ou){ou=v.u;ok=k}if(ok===null)break;RIMC.delete(ok)}
    return e}
  /* Vorwärmen (Kampfbeginn, Heldenseite): Rand, Glanz und Randpunkte für das Bild, das gezeichnet wird */
  function warm(h,im){if(!h||!im||(h.r|0)<SGLZ.MINR)return;const p=SGLZ.plan(h.r,h,gq());if(p)get(im,h.id|0,p)}

  /* ---- BILD-SCHLEIFE: keine neuen Objekte, keine Pfeilfunktionen, kein push/map/filter/slice, keine Texte (§36) ---- */
  /* Stern mit n Zacken (ro außen, ri innen), Drehung rot, Streckung st der Zacken entlang der Drehachse (Klingen-Glanz) */
  function star(c,x,y,ro,ri,n,rot,st){c.beginPath();for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,ca=Math.cos(a),sa=Math.sin(a);let r=i&1?ri:ro;
      if(!(i&1)&&st!==1){const ax=Math.abs(Math.cos(i*Math.PI/n));r*=1+(st-1)*ax}
      if(i)c.lineTo(x+ca*r,y+sa*r);else c.moveTo(x+ca*r,y+sa*r)}c.closePath()}
  function back(c,h,im,dx,dy,dw,dh,t){
    if(!on||!h||(h.r|0)<SGLZ.MINR||c.globalAlpha<.3)return;const p=SGLZ.plan(h.r,h,gq());if(!p)return;const e=get(im,h.id|0,p);if(!e)return;
    const sx=dw/e.W,sy=dh/e.H,a0=c.globalAlpha,R=p.rim,ph=(h.id|0)*.37;
    const pu=R.beat?(p.motif.beat?1-R.beat+R.beat*Math.min(1,SGLZ.beat(t*.9+ph)):1-R.beat*.5+R.beat*.5*Math.sin(t*2.4+ph)):1;
    c.globalAlpha=a0*R.a*pu;c.drawImage(e.cv,dx+e.ox*sx,dy+e.oy*sy,e.cw*sx,e.ch*sy);c.globalAlpha=a0}
  function front(c,h,im,dx,dy,dw,dh,t){
    if(!on||!h||(h.r|0)<SGLZ.MINR||c.globalAlpha<.3)return;const p=SGLZ.plan(h.r,h,gq());if(!p)return;const e=get(im,h.id|0,p);if(!e)return;ST.front++;
    const sx=dw/e.W,sy=dh/e.H,X0=dx+e.ox*sx,Y0=dy+e.oy*sy,a0=c.globalAlpha,op=c.globalCompositeOperation,C=p.col,PR=p.prism,id=h.id|0,f=e.f;
    /* Glanzbänder mit weichen Kanten, nur auf dem Körper (das Glanz-Bild hat keinen Kopf): Bänder als Maske in die Zwischenfläche, dann das Glanz-Bild hinein (source-in), einmal auf die Leinwand */
    const S=p.sheen;
    if(S.n&&e.gl&&SBX&&SB.width>=e.cw&&SB.height>=e.ch){const w=e.cw,hh=e.ch,nb=S.n+S.cross,md=S.mode,th=md==='throb'||md==='sink',sk=md==='sink',ri=md==='rise',wv=md==='wave',frc=md==='fracture';let any=0;
      SBX.setTransform(1,0,0,1,0,0);SBX.globalCompositeOperation='source-over';SBX.globalAlpha=1;SBX.clearRect(0,0,w,hh);
      for(let b=0;b<nb;b++){const cr=b>=S.n,ph=((t/S.per)+b/nb*.5+(cr?.5:0)+id*.13)%1,act=md==='h'?.7:ri?.62:sk?.6:.55;if(ph>=act)continue;
        const u=ph/act,env=Math.sin(u*Math.PI);SBX.globalAlpha=env;any=1;
        if(th){const rr=Math.max(2,(sk?1-u*.82:u)*Math.max(e.bw,e.bh)*.8);SBX.setTransform(1,0,0,1,0,0);SBX.drawImage(RING,e.cx-rr,e.cy-rr,rr*2,rr*2)}   /* Puls nach außen, Hexenmeister: zieht sich zusammen */
        else if(ri&&!cr){const bw=Math.max(3,S.w*e.bh*.6),yb=e.by+e.bh*1.08,yc=yb-u*(yb-e.neck-bw*.5);SBX.setTransform(0,1,-1,0,0,yc);SBX.drawImage(BAND,-bw*.5,-(e.bx+e.bw),bw,e.bw)}   /* Magier: waagrechtes Band steigt ruhig bis zum Hals auf, nie über das Gesicht */
        else{const k=wv?(cr?-1:1)*S.shear*Math.sin(t*1.1+b*2.1):cr?-S.shear:S.shear,bw=Math.max(3,S.w*e.bw),run=e.bw*1.5+Math.abs(k)*e.bh,xc=cr?e.bx+e.bw*1.25+Math.abs(k)*e.bh-u*run:e.bx-e.bw*.25+u*run;
          if(frc){const hb=e.bh*.5,sh=bw*(.55+.25*Math.sin(t*3.1+b));SBX.setTransform(1,0,-k,1,xc+k*e.by,0);SBX.drawImage(BAND,-bw*.5,e.by,bw,hb);   /* Abyss: gebrochenes Licht, die untere Hälfte des Bandes ist versetzt */
            SBX.setTransform(1,0,k,1,xc-k*hb+sh-k*(e.by+hb),0);SBX.drawImage(BAND,-bw*.5,e.by+hb,bw,e.bh-hb)}
          else{SBX.setTransform(1,0,-k,1,xc+k*e.by,0);SBX.drawImage(BAND,-bw*.5,e.by,bw,e.bh)}}}
      if(any){SBX.setTransform(1,0,0,1,0,0);SBX.globalAlpha=1;SBX.globalCompositeOperation='source-in';SBX.drawImage(e.gl,0,0);SBX.globalCompositeOperation='source-over';
        c.globalCompositeOperation='screen';c.globalAlpha=a0*S.a*(md==='throb'?.65+.35*Math.min(1,SGLZ.beat(t*.9)):1);c.drawImage(SB,0,0,w,hh,X0,Y0,w*sx,hh*sy);c.globalCompositeOperation=op;c.globalAlpha=a0}}
    const m=e.m;if(m<2)return;const P=e.pts,SP=p.spark,R=p.rim;
    /* Lauflichter: wandern den Rand entlang (offene Kette ohne Kopf), blenden an den Enden aus */
    for(let j=0;j<R.run;j++){const s=(t*.16+j/R.run+id*.07)%1,env=Math.min(1,s*6,(1-s)*6);if(env<=0)continue;
      for(let k=4;k>=0;k--){const v=s*(m-1)-k*.32;if(v<0)continue;const i0=Math.floor(v),i1=Math.min(m-1,i0+1),fr=v-i0,x=X0+(P[i0*2]+(P[i1*2]-P[i0*2])*fr)*sx,y=Y0+(P[i0*2+1]+(P[i1*2+1]-P[i0*2+1])*fr)*sy,
          z=(k?1.6-k*.25:2.8)*f*sx;c.globalAlpha=a0*env*(k?.55-k*.1:1);
        if(!k){star(c,x,y,z*1.35,z*.45,4,t*2,1);c.fillStyle=C.edge;c.fill();star(c,x,y,z,z*.32,4,t*2,1);c.fillStyle=R.prism?PR[(j*3+Math.floor(t*3))&7]:C.light;c.fill()}
        else{c.fillStyle=R.prism?PR[(k+j*2+Math.floor(t*3))&7]:C.main;c.fillRect(x-z*.5,y-z*.5,z,z)}}}
    /* Funken an Randpunkten (Klassenform) */
    const shp=SP.shape,sp=p.cls.sp;
    for(let j=0;j<SP.n;j++){const per=(1.5+SGLZ.rnd(j,2)*1.4)/sp,ph=(t/per+SGLZ.rnd(j,id+3))%1;if(ph>=.42)continue;const ev=Math.sin(ph/.42*Math.PI),i=(j*7+3)%m;
      let x=X0+P[i*2]*sx,y=Y0+P[i*2+1]*sy;const z=SP.z*f*ev*sx;if(z<=0)continue;
      const fill=SP.prism?PR[(j+Math.floor(t*2))&7]:shp==='shard'?((j&1)?C.ca:C.light):shp==='thorn'?((j&1)?C.ca:C.light):shp==='wisp'?((j&1)?C.ca:C.core):(j%3===0?C.acc:C.light);c.globalAlpha=a0*.95;
      if(shp==='ember'){y-=ph*9*f*sy;star(c,x,y,z*1.15,z*.42,SP.pts>4?6:3,-1.5708,1)}
      else if(shp==='crystal')star(c,x,y,z*1.55,z*.5,2,-1.5708,1);   /* Magier: aufrechter Kristall */
      else if(shp==='thorn')star(c,x,y,z*1.6,z*.15,SP.pts>4?5:3,t*.8+j,1);   /* Hexenmeister: scharfe Dornen */
      else if(shp==='shard'){if(SP.pts>4)star(c,x,y,z*1.25,z*.32,6,SGLZ.rnd(j,id)*1.05,1);else star(c,x,y,z*1.7,z*.3,2,SGLZ.rnd(j,id)*3.1416,1)}   /* Abyss: Raumsplitter, ab 17 sechszackig */
      else if(shp==='wisp'){const dr=p.cls.drift*f,wx=Math.sin(t*2.3+j*1.9)*dr,wy=Math.cos(t*1.7+j*1.3)*dr*.4-ph*6*f;x+=wx*sx;y+=wy*sy;   /* Fluchweber: schwebt unruhig, zieht einen Schweif */
        for(let q=2;q>=1;q--){const zq=z*(.62-q*.14);c.globalAlpha=a0*.42/q;c.fillStyle=C.ca;c.fillRect(x-Math.cos(t*2.3+j*1.9)*dr*.35*q*sx-zq*.5,y+q*z*.95-zq*.5,zq,zq)}
        c.globalAlpha=a0*.95;star(c,x,y,z*.95,z*.5,4,.785,1)}
      else if(shp==='rivet')star(c,x,y,z,z*(SP.pts>4?.4:.62),SP.pts>4?SP.pts:4,0,1);
      else if(shp==='glint')star(c,x,y,z*1.1,z*.22,SP.pts,.785+((j&1)?1.5708:0),2.2);
      else star(c,x,y,z*1.15,z*.36,SP.pts,ph*1.2,1);
      if(z>=2.2*sx){c.lineWidth=.9*sx;c.strokeStyle=C.edge;c.stroke()}c.fillStyle=fill;c.fill();
      if(shp==='crystal'){star(c,x,y-z*.15,z*.72,z*.2,2,-1.5708,1);c.fillStyle=C.light;c.fill()}   /* Facette */
      if(SP.x){const L=z*2.3;c.globalAlpha=a0*.7*ev;c.lineWidth=Math.max(.6*sx,z*.18);c.strokeStyle=fill;c.beginPath();
        if(shp==='glint'){c.moveTo(x-L,y+L);c.lineTo(x+L,y-L)}
        else if(shp==='wisp'){const q=L*.5;c.moveTo(x-q,y-q);c.lineTo(x+q,y+q);c.moveTo(x-q,y+q);c.lineTo(x+q,y-q)}   /* Fluch-Stich (X) */
        else if(shp==='thorn'){c.moveTo(x,y-L*.5);c.lineTo(x,y+L*1.15)}   /* Dornen: ein senkrechter Stich, nach unten gezogen */
        else if(shp==='shard'){const q=L*.55;c.moveTo(x-q,y-q*.3);c.lineTo(x-q*.2,y+q*.25);c.lineTo(x+q*.3,y-q*.2);c.lineTo(x+q,y+q*.35)}   /* Abyss: kurzer gezackter Riss durch den Splitter */
        else{c.moveTo(x-L,y);c.lineTo(x+L,y);c.moveTo(x,y-L);c.lineTo(x,y+L)}c.stroke()}}
    /* Schwebeteilchen (19+): steigen von Randpunkten auf; Abyss: Sog-Splitter werden von außen zum Rand gezogen, mit Schweif */
    if(shp==='shard')for(let j=0;j<SP.mote;j++){const ph=(t*.45+SGLZ.rnd(j,5))%1,i=(j*5+1)%m,px=P[i*2],py=P[i*2+1],vx=px-e.cx,vy=py-e.cy,vl=Math.sqrt(vx*vx+vy*vy)||1,ux=vx/vl,uy=vy/vl,dd=(1-ph)*26*f,
        bx=px+ux*dd,by=py+uy*dd;if(by<e.neck+e.hm*.3&&Math.abs(bx-e.hx)<e.hm)continue;const x=X0+bx*sx,y=Y0+by*sy,z=Math.max(1.2,2.4*f)*sx,L=8*f*sx;
      c.globalAlpha=a0*.8*Math.min(1,ph*3);c.lineWidth=Math.max(.8,1.1*f)*sx;c.strokeStyle=C.ca;c.beginPath();c.moveTo(x,y);c.lineTo(x+ux*L,y+uy*L);c.stroke();
      star(c,x,y,z*1.5,z*.4,2,Math.atan2(uy,ux),1);c.fillStyle=SP.prism?PR[(j*2+Math.floor(t*2))&7]:C.light;c.fill()}
    else for(let j=0;j<SP.mote;j++){const ph=(t*.32+SGLZ.rnd(j,5))%1,i=(j*5+1)%m,z=Math.max(1,1.7*f)*sx,bx=P[i*2]+Math.sin(t*1.3+j)*3*f,by=P[i*2+1]-ph*24*f;
      if(by<e.neck+e.hm*.3&&Math.abs(bx-e.hx)<e.hm)continue;const x=X0+bx*sx,y=Y0+by*sy;   /* steigt nie in die Kopfspalte */
      c.globalAlpha=a0*.85*(1-ph);c.fillStyle=SP.prism?PR[(j*2+Math.floor(t*2))&7]:C.light;c.fillRect(x-z*.5,y-z*.5,z,z)}
    /* Apex-Stern an der Waffe (20) */
    if(SP.flare&&e.fx>=0){const ph=(t/2.6+id*.21)%1;if(ph<.28){const ev=Math.sin(ph/.28*Math.PI),x=X0+e.fx*sx,y=Y0+e.fy*sy,z=9*f*ev*sx;
        c.globalAlpha=a0*ev;star(c,x,y,z*1.15,z*.3,8,t,1);c.lineWidth=sx;c.strokeStyle=C.edge;c.stroke();c.fillStyle=C.light;c.fill();
        star(c,x,y,z*.55,z*.18,4,t+.39,1);c.fillStyle=C.acc;c.fill();
        c.globalAlpha=a0*.6*ev;c.lineWidth=Math.max(.7*sx,z*.12);c.strokeStyle=C.light;c.beginPath();c.moveTo(x-z*2.2,y);c.lineTo(x+z*2.2,y);c.moveTo(x,y-z*2.2);c.lineTo(x,y+z*2.2);c.stroke()}}
    c.globalAlpha=a0;c.globalCompositeOperation=op}

  /* Klassen-Aura hinter dem Helden (u = Held/Einheit, x/y Fußpunkt, s Maßstab, wm freie halbe Breite in Einheiten, 0 = frei).
     Alles steht seitlich, hinten oder am Boden; Gesicht und Oberkörper bleiben frei. Ist die freie Breite kleiner (Heldenseite zwischen den Knöpfen),
     wird die ganze Aura um die Körpermitte verkleinert statt abgeschnitten. Maße in R = halbe Körperhöhe (heroAnchor). */
  function shield(c,x,y,hw,hh){c.beginPath();c.moveTo(x-hw,y-hh);c.lineTo(x,y-hh*1.1);c.lineTo(x+hw,y-hh);c.lineTo(x+hw,y-hh*.35);c.quadraticCurveTo(x+hw*.85,y-hh*.08,x,y);c.quadraticCurveTo(x-hw*.85,y-hh*.08,x-hw,y-hh*.35);c.closePath()}
  function blade(c,x,y,L,w,a){const ca=Math.cos(a),sa=Math.sin(a),nx=-sa,ny=ca;c.beginPath();
    c.moveTo(x+ca*L*.55,y+sa*L*.55);c.lineTo(x+ca*L*.3+nx*w,y+sa*L*.3+ny*w);c.lineTo(x-ca*L*.3+nx*w*.85,y-sa*L*.3+ny*w*.85);c.lineTo(x-ca*L*.36,y-sa*L*.36);
    c.lineTo(x-ca*L*.3-nx*w*.85,y-sa*L*.3-ny*w*.85);c.lineTo(x+ca*L*.3-nx*w,y+sa*L*.3-ny*w);c.closePath()}
  function flame(c,x,y,bw,H,sw){c.beginPath();c.moveTo(x-bw,y);c.lineTo(x-bw*.55,y-H*.42);c.lineTo(x-bw*.95,y-H*.52);c.lineTo(x-bw*.2+sw*.5,y-H*.8);c.lineTo(x+sw,y-H);
    c.lineTo(x+bw*.35+sw*.4,y-H*.7);c.lineTo(x+bw*.9,y-H*.56);c.lineTo(x+bw*.5,y-H*.38);c.lineTo(x+bw,y);c.closePath()}
  function diamond(c,x,y,w,L){c.beginPath();c.moveTo(x,y-L);c.lineTo(x+w,y);c.lineTo(x,y+L*.8);c.lineTo(x-w,y);c.closePath()}
  /* Dorn vom Boden (bx,by) nach oben, Spitze um dx nach außen gebogen */
  function thornP(c,bx,by,bw,H,dx){c.beginPath();c.moveTo(bx-bw,by);c.quadraticCurveTo(bx-bw*.3,by-H*.62,bx+dx,by-H);c.quadraticCurveTo(bx+bw*1.1,by-H*.42,bx+bw,by);c.closePath()}
  /* Abyss: gezackte Linie (nS Abschnitte, seitlicher Versatz bis amp, fester Keim sd) und gezackte Riss-Linse (Mitte x,y, halbe Breite w, halbe Höhe h) */
  function zig(c,x0,y0,x1,y1,nS,amp,sd){const dx=x1-x0,dy=y1-y0,L=Math.sqrt(dx*dx+dy*dy)||1,nx=-dy/L,ny=dx/L;c.moveTo(x0,y0);
    for(let k=1;k<nS;k++){const f=k/nS,o=(SGLZ.rnd(k,sd)-.5)*2*amp;c.lineTo(x0+dx*f+nx*o,y0+dy*f+ny*o)}c.lineTo(x1,y1)}
  function lens(c,x,y,w,h,sd){c.beginPath();c.moveTo(x,y-h);
    for(let k=1;k<6;k++){const f=k/6,o=Math.sin(f*Math.PI)*w*(.75+.5*SGLZ.rnd(k,sd));c.lineTo(x-o,y-h+2*h*f)}c.lineTo(x,y+h);
    for(let k=5;k>0;k--){const f=k/6,o=Math.sin(f*Math.PI)*w*(.75+.5*SGLZ.rnd(k+9,sd));c.lineTo(x+o,y-h+2*h*f)}c.closePath()}
  /* Punkt auf einer kubischen Kurve (eine Achse), reine Zahl */
  function bez(u,a,b,d,e){const v=1-u;return v*v*v*a+3*v*v*u*b+3*v*u*u*d+u*u*u*e}
  function under(c,u,x,y,s,t,wm){
    if(!on||!u||(u.r|0)<SGLZ.MINR)return;const p=SGLZ.plan(u.r,u,gq());if(!p)return;const M=p.motif;if(!M.kind||!M.n||!M.ext)return;ST.under++;   /* Sparsam (ext 0): keine Klassen-Aura */
    const A=typeof heroAnchor==='function'?heroAnchor(u):null,R0=(A?A.r:58),fit=wm>0?Math.min(1,wm/(R0*CFG.W)):1,R=R0*s*fit,ax=A?x+A.x*s:x,cy=y-(A?A.y:50)*s,
      gy=y-(A?A.fy:2)*s*.5,K=CFG.K,C=p.col,PR=p.prism,a0=c.globalAlpha,op=c.globalCompositeOperation,lv=M.ext,tm=M.anim?t:0,ph=((u.i|0)*1.7+(u.id|0)*.31),
      bt=M.beat?Math.min(1,SGLZ.beat(tm*.9+ph*.1)):0,n=M.n,lw=Math.max(.8,1.2*s*fit);
    c.globalCompositeOperation='source-over';c.lineJoin='round';
    /* Bodenring (ab Ausbaustufe 2), bei Blutrausch im Herzschlag, ab 5 mit wanderndem Prisma-Bogen */
    if(lv>=2){const rx=R*.92,pu=M.beat?1+.06*bt:1+.025*Math.sin(tm*2.2+ph);c.globalAlpha=a0*M.a*(M.beat?.5+.45*bt:.7);c.lineWidth=lw*2;c.strokeStyle=C.edge;c.beginPath();c.ellipse(ax,gy,rx*pu,rx*pu*.28,0,0,TAU);c.stroke();
      c.lineWidth=lw;c.strokeStyle=C.motif;c.stroke();
      if(lv>=5){const a1=tm*1.3+ph;c.lineWidth=lw*1.4;c.strokeStyle=PR[Math.floor(tm*1.5)&7];c.beginPath();c.ellipse(ax,gy,rx*pu,rx*pu*.28,0,a1,a1+1.4);c.stroke()}}
    if(M.kind==='shield'){
      /* Bollwerk: Ägis (großer Schildumriss hinter der Figur, oben offen, nichts hinter oder über dem Kopf) und kleine Turmschilde auf dem Bodenbogen.
         2 Bodenring, 3 Wabenzellen an den Seiten, 4 Nieten, 5 Prisma-Umriss, 6 zweiter Umriss, 7 Goldkante */
      const aw=R*.92,ah=R*.8,ac=cy-R*.02,top=ac-ah,sy=ac+ah*.22,
        col=lv>=5?PR[Math.floor(tm*1.1+ph)&7]:C.motif,pu=lv>=3?1+.012*Math.sin(tm*1.6+ph):1;
      for(let e=lv>=6?1:0;e>=0;e--){const z=(e?1.1:1)*pu,X=aw*z,Y=ah*z;
        c.beginPath();c.moveTo(ax+X*.5,ac-Y*.96);c.lineTo(ax+X,ac-Y*.92);   /* oben offen: keine Linie hinter dem Kopf */
        c.lineTo(ax+X,ac+Y*.22);c.quadraticCurveTo(ax+X*.92,ac+Y*.78,ax,ac+Y*1.02);c.quadraticCurveTo(ax-X*.92,ac+Y*.78,ax-X,ac+Y*.22);c.lineTo(ax-X,ac-Y*.92);c.lineTo(ax-X*.5,ac-Y*.96);
        if(e){c.globalAlpha=a0*M.a*.45;c.lineWidth=lw*1.4;c.strokeStyle=C.motif2;c.stroke();continue}
        c.globalAlpha=a0*M.a;c.lineWidth=lw*3.4;c.strokeStyle=C.edge;c.stroke();c.lineWidth=lw*1.8;c.strokeStyle=col;c.stroke();
        if(lv>=7){c.lineWidth=lw*.7;c.strokeStyle=C.acc;c.stroke()}}
      if(lv>=3){c.globalAlpha=a0*M.a*.7;c.lineWidth=lw*.9;c.strokeStyle=C.light;const hz=R*.085;
        for(let sd=-1;sd<=1;sd+=2)for(let k=0;k<3;k++){const hx=ax+sd*(aw-hz*1.6-(k&1)*hz*1.5),hy=sy-R*.42+k*hz*1.75;c.beginPath();
          for(let q=0;q<6;q++){const an=q*1.0472+.5236,px=hx+Math.cos(an)*hz,py=hy+Math.sin(an)*hz;if(q)c.lineTo(px,py);else c.moveTo(px,py)}c.closePath();c.stroke()}}
      if(lv>=4){c.globalAlpha=a0*M.a;for(let k=0;k<6;k++){const sd=k&1?-1:1,yy=top+ah*(.15+(k>>1)*.42),z=R*.045;c.beginPath();c.moveTo(ax+sd*aw,yy-z);c.lineTo(ax+sd*aw+z,yy);c.lineTo(ax+sd*aw,yy+z);c.lineTo(ax+sd*aw-z,yy);c.closePath();c.fillStyle=lv>=7?C.acc:C.light;c.fill()}}
      /* kleine Turmschilde auf dem Bodenbogen: paarweise seitlich hinten (Mittelspalte bleibt frei), ein ungerader steht vor den Füßen */
      const rx=R*.98,ry=rx*.28,hw=R*.13,hh=R*.36,pairs=n>>1;
      for(let j=0;j<n;j++){const mid=(n&1)&&j===n-1,side=(j&1)?-1:1,k=pairs>1?(j>>1)/(pairs-1):0,an=mid?1.5708:-(.1+k*.8),ca=Math.cos(an)*side,sa=Math.sin(an),
          sc=.8+.2*Math.abs(ca),bx=ax+ca*rx,by=gy+sa*ry,w=hw*sc,hgt=hh*sc;
        c.globalAlpha=a0*M.a;shield(c,bx,by,w,hgt);c.fillStyle=C.motif;c.fill();c.lineWidth=lw*1.3;c.strokeStyle=C.edge;c.stroke();
        c.beginPath();c.moveTo(bx,by-hgt*.92);c.lineTo(bx,by-hgt*.1);c.lineWidth=lw*.9;c.strokeStyle=lv>=7?C.acc:C.light;c.stroke()}}
    else if(M.kind==='blade'){
      /* Klinge: Klingenkranz, strahlenförmig von der Körpermitte nach außen (nur seitlich), Spitzen nach außen.
         3 schwingt mit Schnittbogen, 4 Funken an den Spitzen, 5 Prisma, 6 Nachbild-Klingen, 7 goldene Schnittbögen */
      const rx=R*.84,ry=R*.7,yc=cy+R*.06,L=R*.52,w=R*.082,sw=lv>=3?Math.sin(tm*1.7+ph)*.09:0,per=Math.ceil(n/2);
      for(let j=0;j<n;j++){const side=j&1?-1:1,slot=j>>1,q=per>1?slot/(per-1):.5,a=-.5+1.15*q+sw*side,ca=Math.cos(a)*side,sa=Math.sin(a),bx=ax+ca*rx,by=yc+sa*ry,ang=Math.atan2(sa,ca);
        if(lv>=6){c.globalAlpha=a0*M.a*.4;blade(c,ax+ca*rx*1.14,yc+sa*ry*1.12,L*.8,w*.9,ang);c.fillStyle=C.motif2;c.fill()}
        const ca2=Math.cos(ang),sa2=Math.sin(ang);c.globalAlpha=a0*M.a;c.lineWidth=lw*2.6;c.strokeStyle=C.edge;c.beginPath();c.moveTo(bx-ca2*L*.33,by-sa2*L*.33);c.lineTo(bx-ca2*L*.56,by-sa2*L*.56);c.stroke();   /* Griff */
        c.lineWidth=lw*1.2;c.strokeStyle=C.motif2;c.stroke();
        blade(c,bx,by,L,w,ang);c.fillStyle=lv>=5?PR[(j*2+Math.floor(tm*1.4))&7]:C.light;c.fill();c.lineWidth=lw*1.3;c.strokeStyle=C.edge;c.stroke();c.lineWidth=lw*.9;c.strokeStyle=C.motif;c.beginPath();c.moveTo(bx-ca2*L*.26,by-sa2*L*.26);c.lineTo(bx+ca2*L*.46,by+sa2*L*.46);c.stroke();
        c.lineWidth=lw*1.8;c.strokeStyle=C.edge;c.beginPath();c.moveTo(bx-ca2*L*.33-sa2*w*1.9,by-sa2*L*.33+ca2*w*1.9);c.lineTo(bx-ca2*L*.33+sa2*w*1.9,by-sa2*L*.33-ca2*w*1.9);c.stroke();
        c.lineWidth=lw*1.1;c.strokeStyle=lv>=7?C.main:C.acc;c.stroke();
        if(lv>=4){const tw=.5+.5*Math.sin(tm*5+j*2.1);if(tw>.45){const z=(tw-.45)*1.8*R*.11;star(c,bx+ca2*L*.56,by+sa2*L*.56,z*1.25,z*.26,4,.785,1);c.fillStyle=C.light;c.fill()}}}
      if(lv>=3){for(let sd=-1;sd<=1;sd+=2){const u2=(tm*.55+(sd>0?0:.5)+ph*.1)%1;if(u2>.4)continue;const e=Math.sin(u2/.4*Math.PI),a1=(sd>0?0:Math.PI)+sd*(-.6+u2*2.4);
          c.globalAlpha=a0*M.a*.75*e;c.lineWidth=lw*(lv>=7?2.2:1.6);c.strokeStyle=lv>=7?C.acc:C.motif2;c.beginPath();c.ellipse(ax,yc,rx*1.12,ry*1.05,0,a1-.35*sd,a1+.35*sd,sd<0);c.stroke()}}}
    else if(M.kind==='flame'){
      /* Blutrausch: Blutflammen auf dem Bodenring, im Herzschlag; 4 Glut steigt auf, 5 Prisma-Kern, 6 zweite Flammenwand, 7 Doppelreihe und roter Kern */
      const rx=R*.9,ry=rx*.28,bw=R*.14,arc=.78,sc=1+.16*bt,rows=lv>=7?2:1;
      for(let row=rows-1;row>=0;row--){const rr=row?.78:1,hm=row?.72:1;
        for(let j=0;j<n;j++){const side=j&1?-1:1,slot=j>>1,per=Math.ceil(n/2),q=per>1?slot/(per-1):.5,a=(-arc+2*arc*q)*(row?.8:1),ca=Math.cos(a)*side,sa=Math.sin(a),bx=ax+ca*rx*rr,by=gy+sa*ry*rr;
          const fl=1+.2*Math.sin(tm*7+j*1.7)+.1*Math.sin(tm*13+j*2.3),H=R*(.46+.07*lv)*fl*sc*hm*(sa<0?.85:1),sw=Math.sin(tm*5+j)*bw*.6;
          if(lv>=6&&!row){c.globalAlpha=a0*M.a*.34;flame(c,bx+ca*R*.1,by-1.5*s*fit,bw*1.25,H*1.22,sw*1.3);c.fillStyle=C.motif2;c.fill()}
          c.globalAlpha=a0*M.a*(row?.8:1);flame(c,bx,by,bw,H,sw);c.fillStyle=C.motif;c.fill();c.lineWidth=lw*1.3;c.strokeStyle=C.edge;c.stroke();
          flame(c,bx,by-.5*s*fit,bw*.5,H*.58,sw*.6);c.fillStyle=lv>=5?PR[(j+Math.floor(tm*2))&7]:C.acc;c.fill();
          if(lv>=4&&!row){for(let k=0;k<2;k++){const e=(tm*.9+SGLZ.rnd(j,k+7))%1,z=Math.max(1,1.8*s*fit);c.globalAlpha=a0*M.a*(1-e);c.fillStyle=k?C.acc:C.light;c.fillRect(bx+Math.sin(tm*2+j+k)*bw-z*.5,by-H*(.6+e*.9)-z*.5,z,z)}}}}}
    else if(M.kind==='arcane'){
      /* Arkanum (Magier): klar, kühl, kontrolliert. 1 Arkan-Kreis am Boden mit Runen-Kerben und zwei schwebenden Kristallen, 2 Kristalle heller,
         3 Orbit-Funken (nur seitlich), 4 Runensäulen, 5 Kristalle im Prisma, 6 Hexagramm im Kreis und Kristall-Höfe, 7 Lichtfäden zum Boden und Goldfacetten */
      const rx=R*.78,ry=rx*.28,rot=tm*.22+ph,per=Math.ceil(n/2);
      c.globalAlpha=a0*M.a*.9;c.lineWidth=lw*2.2;c.strokeStyle=C.edge;c.beginPath();c.ellipse(ax,gy,rx,ry,0,0,TAU);c.stroke();c.lineWidth=lw;c.strokeStyle=C.core;c.stroke();
      c.lineWidth=lw*1.1;c.strokeStyle=C.light;c.beginPath();
      for(let q=0;q<12;q++){const a=rot+q*.5236,ca=Math.cos(a),sa=Math.sin(a);c.moveTo(ax+ca*rx*.86,gy+sa*ry*.86);c.lineTo(ax+ca*rx*1.08,gy+sa*ry*1.08)}c.stroke();
      if(lv>=6){c.globalAlpha=a0*M.a*.75;c.lineWidth=lw;c.strokeStyle=lv>=7?C.acc:C.motif2;
        for(let tr=0;tr<2;tr++){c.beginPath();for(let q=0;q<3;q++){const a=-rot*.6+tr*1.0472+q*2.0944,qx=ax+Math.cos(a)*rx*.8,qy=gy+Math.sin(a)*ry*.8;if(q)c.lineTo(qx,qy);else c.moveTo(qx,qy)}c.closePath();c.stroke()}}
      if(lv>=4){for(let sd=-1;sd<=1;sd+=2){const qx=ax+sd*R*1.02,y0=gy-R*.04,y1=cy-R*.16,tw=.6+.4*Math.sin(tm*1.4+sd+ph),z=R*.032;
          c.globalAlpha=a0*M.a*.6*tw;c.lineWidth=lw*2.4;c.strokeStyle=C.edge;c.beginPath();c.moveTo(qx,y0);c.lineTo(qx,y1);c.stroke();c.lineWidth=lw;c.strokeStyle=C.core;c.stroke();
          c.globalAlpha=a0*M.a*.85*tw;c.fillStyle=C.light;for(let q=0;q<4;q++){const yy=y0+(y1-y0)*(q+.5)/4;c.fillRect(qx-z*1.6,yy-z*.5,z*3.2,z)}}}
      for(let j=0;j<n;j++){const side=j&1?-1:1,slot=j>>1,bob=Math.sin(tm*1.2+j*1.3+ph)*R*.045,qx=ax+side*R*(.82+.08*slot),qy=cy-R*(.34-.36*slot)+bob,L=R*(.2-.025*slot),w=R*.075;
        if(lv>=7){c.globalAlpha=a0*M.a*.38;c.lineWidth=lw;c.strokeStyle=C.light;c.beginPath();c.moveTo(qx,qy+L*.8);c.lineTo(ax+side*rx*(.9+.08*slot),gy);c.stroke()}
        if(lv>=6){c.globalAlpha=a0*M.a*.5;c.lineWidth=lw;c.strokeStyle=C.motif2;c.beginPath();c.ellipse(qx,qy,w*1.7,L*1.12,0,0,TAU);c.stroke()}
        diamond(c,qx,qy,w,L);c.globalAlpha=a0*M.a;c.fillStyle=lv>=5?PR[(j*2+Math.floor(tm*1.2))&7]:lv>=2?C.light:C.core;c.fill();c.lineWidth=lw*1.3;c.strokeStyle=C.edge;c.stroke();
        c.beginPath();c.moveTo(qx,qy-L);c.lineTo(qx+w*.38,qy);c.lineTo(qx,qy+L*.8);c.closePath();c.globalAlpha=a0*M.a*.85;c.fillStyle=lv>=7?C.acc:lv>=2?C.core:C.light;c.fill()}
      if(lv>=3){const no=lv>=6?4:2;for(let q=0;q<no;q++){const a=tm*.9+q*TAU/no+ph,ca=Math.cos(a),ac=Math.abs(ca);if(ac<.6)continue;
          const z=R*.07*(ac-.5)*2;c.globalAlpha=a0*M.a;star(c,ax+ca*R*1.0,cy+Math.sin(a)*R*.42+R*.1,z*1.3,z*.3,4,a,1);c.fillStyle=C.light;c.fill()}}}
    else if(M.kind==='sigil'){
      /* Höllensiegel (Hexenmeister): dunkel, drückend, atmet langsam. 1 Schattenlache und zwei Dornen, 2 Pentagramm am Boden, 3 Siegelrunen seitlich,
         4 Schattenranken, 5 gedämpftes Prisma, 6 zweite Dornenreihe und mehr Ranken und Runen, 7 Dornenkranz am Boden und Goldsiegel.
         Dunkle Flächen nur hinter und neben der Figur; der Leuchtrand liegt darüber, die Kontur bleibt lesbar. */
      const rx=R*.86,ry=rx*.28,rot=-tm*.16+ph,pu=.5+.5*Math.sin(tm*1.3+ph),per=Math.ceil(n/2),hl=lv>=7?C.main:lv>=5?PR[Math.floor(tm*1.2)&7]:C.ca;
      c.globalAlpha=a0*M.a*(.36+.14*pu);c.fillStyle=C.deep;c.beginPath();c.ellipse(ax,gy,rx*1.05,ry*1.2,0,0,TAU);c.fill();
      if(lv>=4){const nt=lv>=6?4:2;for(let j=0;j<nt;j++){const side=j&1?-1:1,k2=j>>1,bx=ax+side*R*(.72+.18*k2),H=R*(.6+.08*lv-.12*k2),sw=Math.sin(tm*1.1+j*2+ph)*R*.08;
          c.globalAlpha=a0*M.a*.45;c.fillStyle=C.deep;c.beginPath();c.moveTo(bx-R*.1,gy);c.quadraticCurveTo(bx-R*.15+sw,gy-H*.5,bx+sw*1.6+side*R*.06,gy-H);c.quadraticCurveTo(bx+R*.12+sw,gy-H*.45,bx+R*.1,gy);c.closePath();c.fill();
          c.globalAlpha=a0*M.a*.6;c.lineWidth=lw;c.strokeStyle=hl;c.stroke()}}
      if(lv>=2){const sr=rx*.72,sry=ry*.72;c.globalAlpha=a0*M.a*(.62+.3*pu);c.lineWidth=lw*2;c.strokeStyle=C.edge;
        c.beginPath();for(let q=0;q<=5;q++){const a=rot+(q*2%5)*1.2566-1.5708,qx=ax+Math.cos(a)*sr,qy=gy+Math.sin(a)*sry;if(q)c.lineTo(qx,qy);else c.moveTo(qx,qy)}c.stroke();
        c.lineWidth=lw;c.strokeStyle=hl;c.stroke();c.beginPath();c.ellipse(ax,gy,sr,sry,0,0,TAU);c.stroke()}
      const rows=lv>=6?2:1;
      for(let row=rows-1;row>=0;row--)for(let j=0;j<n;j++){const side=j&1?-1:1,slot=j>>1,q=per>1?slot/(per-1):0,a=-(.15+.62*q),rr=row?.84:1,ca=Math.cos(a)*side,sa=Math.sin(a),
          bx=ax+ca*rx*rr,by=gy+sa*ry*rr,H=R*(.36+.055*lv)*(row?.68:1)*(1+.08*pu)*(1-.18*q),bw=R*.105*(row?.8:1),ln=side*R*(.14+.02*lv);   /* Neigung: Spitze bleibt in CFG.W */
        thornP(c,bx,by,bw,H,ln);c.globalAlpha=a0*M.a*(row?.75:1);c.fillStyle=row?C.edge:C.deep;c.fill();c.lineWidth=lw*1.3;c.strokeStyle=C.edge;c.stroke();
        c.globalAlpha=a0*M.a*(row?.6:.95);c.lineWidth=lw*.9;c.strokeStyle=hl;c.beginPath();c.moveTo(bx,by-H*.08);c.quadraticCurveTo(bx-bw*.2+side*R*.02,by-H*.6,bx+ln,by-H);c.stroke()}
      if(lv>=3){const nr=lv>=6?4:2;for(let q=0;q<nr;q++){const side=q&1?-1:1,k2=q>>1,qx=ax+side*R*(1-.06*k2),qy=cy+R*(-.05+.4*k2)+Math.sin(tm*1.4+q)*R*.03,rr=R*.085,a=tm*(side>0?.9:-.9)+q;
          c.globalAlpha=a0*M.a;c.lineWidth=lw*2.2;c.strokeStyle=C.edge;c.beginPath();c.arc(qx,qy,rr,0,TAU);c.stroke();c.lineWidth=lw;c.strokeStyle=hl;c.stroke();
          c.beginPath();for(let v=0;v<3;v++){const b=a+v*2.0944,vx=qx+Math.cos(b)*rr*.8,vy=qy+Math.sin(b)*rr*.8;if(v)c.lineTo(vx,vy);else c.moveTo(vx,vy)}c.closePath();c.strokeStyle=lv>=7?C.main:C.light;c.stroke()}}
      if(lv>=7){c.globalAlpha=a0*M.a*.9;c.lineWidth=lw;c.strokeStyle=C.edge;for(let q=0;q<12;q++){const a=Math.PI+.12+q*(Math.PI-.24)/11,ca=Math.cos(a);if(Math.abs(ca)<.4)continue;
          const sa=Math.sin(a),qx=ax+ca*rx*1.14,qy=gy+sa*ry*1.14,hz=R*(.1+.05*Math.sin(tm*2+q));c.beginPath();c.moveTo(qx-R*.03,qy);c.lineTo(qx+ca*R*.03,qy-hz);c.lineTo(qx+R*.03,qy);c.closePath();c.fillStyle=C.deep;c.fill();c.stroke()}}}
    else if(M.kind==='threads'){
      /* Fluchgespinst (Fluchweber): fließend, verwebt, schwebend. 1 Fluchfäden wogen seitlich und enden in einem Knoten, 2 genähter Bodenring (Kreuzstiche),
         3 Zopf (ein zweiter Faden kreuzt jeden), 4 Geisterflämmchen wandern die Fäden hinauf, 5 gedämpftes Prisma, 6 Puppenkreuze mit Fäden, 7 Fluchnetz und Goldknoten */
      const per=Math.ceil(n/2),rx=R*.92,ry=rx*.28,thc=lv>=7?C.main:C.ca;
      if(lv>=2){c.globalAlpha=a0*M.a*.85;c.lineWidth=lw*1.1;c.strokeStyle=thc;c.beginPath();
        for(let q=0;q<10;q++){const a=q*.6283+tm*.12+ph,qx=ax+Math.cos(a)*rx,qy=gy+Math.sin(a)*ry,z=R*.035;c.moveTo(qx-z,qy-z*.6);c.lineTo(qx+z,qy+z*.6);c.moveTo(qx-z,qy+z*.6);c.lineTo(qx+z,qy-z*.6)}c.stroke()}
      if(lv>=7){for(let sd=-1;sd<=1;sd+=2){const wx=ax+sd*R*.56,a1=-1.5708+sd*.18,a2=sd>0?-.12:-Math.PI+.12;c.globalAlpha=a0*M.a*.5;c.lineWidth=lw*.9;c.strokeStyle=C.core;   /* Netz bleibt in der halben Breite CFG.W */
          for(let k=0;k<3;k++){const r=R*(.26+.14*k);c.beginPath();c.arc(wx,gy,r,sd>0?a1:a2,sd>0?a2:a1);c.stroke()}
          c.beginPath();for(let k=0;k<4;k++){const a=a1+(a2-a1)*k/3;c.moveTo(wx,gy);c.lineTo(wx+Math.cos(a)*R*.57,gy+Math.sin(a)*R*.57)}c.stroke()}}
      if(lv>=6){for(let sd=-1;sd<=1;sd+=2){const bx=ax+sd*R*.98,by=cy-R*.5+Math.sin(tm*1.3+sd+ph)*R*.04,tl=Math.sin(tm*1.3+sd+ph)*.12,hw=R*.12;
          c.globalAlpha=a0*M.a*.7;c.lineWidth=lw*.8;c.strokeStyle=C.core;c.beginPath();
          for(let k=-1;k<=1;k++){const sx2=bx+k*hw*.9;c.moveTo(sx2,by+k*hw*tl);c.quadraticCurveTo(sx2+Math.sin(tm*1.7+k)*R*.04,by+(gy-by)*.5,sx2+k*R*.03,gy-ry*.2)}c.stroke();
          c.globalAlpha=a0*M.a;c.lineWidth=lw*3;c.strokeStyle=C.edge;c.beginPath();c.moveTo(bx-hw,by-hw*tl);c.lineTo(bx+hw,by+hw*tl);c.moveTo(bx,by-hw*.7);c.lineTo(bx,by+hw*.7);c.stroke();
          c.lineWidth=lw*1.4;c.strokeStyle=C.motif2;c.stroke()}}
      for(let j=0;j<n;j++){const side=j&1?-1:1,slot=j>>1,q=per>1?slot/(per-1):0,x0=ax+side*R*(.62+.12*q),y0=gy-ry*.3,x3=ax+side*R*(.86+.16*q),y3=cy-R*(.42-.5*q),
          ww=tm*1.6+j*1.7+ph,w1=Math.sin(ww)*R*.17,w2=Math.sin(ww+1.8)*R*.17,x1=x0+side*R*.3,y1=y0+(y3-y0)*.33,x2=x3-side*R*.2,y2=y0+(y3-y0)*.7,col=lv>=5?PR[(j*2+Math.floor(tm*1.1))&7]:C.motif;
        for(let tw=lv>=3?1:0;tw>=0;tw--){const sg=tw?-1:1;c.globalAlpha=a0*M.a*(tw?.7:1);c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(x1+w1*sg,y1,x2+w2*sg,y2,x3,y3);
          c.lineWidth=lw*3.6;c.strokeStyle=C.edge;c.stroke();c.lineWidth=lw*2;c.strokeStyle=tw?C.motif2:col;c.stroke();if(!tw){c.lineWidth=lw*.7;c.strokeStyle=C.core;c.stroke()}}
        if(lv>=4){const uu=(tm*.35+j*.31)%1,fx=bez(uu,x0,x1+w1,x2+w2,x3),fy=bez(uu,y0,y1,y2,y3);c.globalAlpha=a0*M.a*(1-uu)*.9;flame(c,fx,fy+R*.05,R*.045,R*.14,Math.sin(tm*4+j)*R*.02);c.fillStyle=C.ca;c.fill();c.lineWidth=lw*.8;c.strokeStyle=C.edge;c.stroke()}
        const kz=R*.045;c.globalAlpha=a0*M.a;c.beginPath();c.arc(x3,y3,kz,0,TAU);c.fillStyle=thc;c.fill();c.lineWidth=lw*1.2;c.strokeStyle=C.edge;c.stroke();
        c.lineWidth=lw;c.strokeStyle=C.light;c.beginPath();c.moveTo(x3-kz*.6,y3-kz*.6);c.lineTo(x3+kz*.6,y3+kz*.6);c.moveTo(x3-kz*.6,y3+kz*.6);c.lineTo(x3+kz*.6,y3-kz*.6);c.stroke()}}
    else if(M.kind==='rift'){
      /* Dimensionsbruch (Abyss-Magier): dunkle Raumrisse seitlich, Leere am Boden, gebrochenes Licht. 1 feine Risslinien und Leeren-Schimmer am Boden,
         2 kräftigere Risse und schwebende Raumsplitter, 3 geöffnete Risse (dunkle Linse mit hellen Bruchkanten), 4 tiefere Struktur (innerer Riss, Seitenäste),
         5 Leeren-Strudel unter der Figur, Prisma an den Risskanten, 6 Riss-Blitze in den Rissen und Sog-Funken in den Strudel, 7 mehrschichtiger Riss-Rahmen, Gold */
      const per=Math.ceil(n/2),sid=(u.id|0)*13+5,edc=lv>=7?C.main:C.motif;
      if(lv>=5){c.globalAlpha=a0*M.a*.6;c.fillStyle=C.deep;c.beginPath();c.ellipse(ax,gy,R*.86,R*.24,0,0,TAU);c.fill()}   /* Strudel-Grund */
      else{c.globalAlpha=a0*M.a*.75;c.lineWidth=lw*1.1;c.strokeStyle=C.ca;c.beginPath();   /* Leeren-Schimmer am Boden: zerbrochener Ring aus Bruchstücken (keine Fläche) */
        for(let q=0;q<9;q++){const a=q*.698+ph+tm*.08,b=a+.42;c.moveTo(ax+Math.cos(a)*R*.72,gy+Math.sin(a)*R*.2);c.lineTo(ax+Math.cos((a+b)*.5)*R*.76,gy+Math.sin((a+b)*.5)*R*.215);c.lineTo(ax+Math.cos(b)*R*.72,gy+Math.sin(b)*R*.2)}c.stroke()}
      if(lv>=5){for(let k=0;k<3;k++){const a1=tm*(.9+.15*k)+k*2.094+ph;c.globalAlpha=a0*M.a*.85;c.lineWidth=lw*(k?1.3:2);c.strokeStyle=k?C.motif2:PR[(k+Math.floor(tm*1.3))&7];   /* Strudel-Arme drehen sich nach innen */
          c.beginPath();for(let q=0;q<=10;q++){const f=q/10,a=a1+f*3.4,rr=R*(.84-.62*f);if(q)c.lineTo(ax+Math.cos(a)*rr,gy+Math.sin(a)*rr*.27);else c.moveTo(ax+Math.cos(a)*rr,gy+Math.sin(a)*rr*.27)}c.stroke()}
        c.globalAlpha=a0*M.a;c.fillStyle=C.edge;c.beginPath();c.ellipse(ax,gy,R*.14,R*.045,0,0,TAU);c.fill()}
      if(lv>=6){for(let k=0;k<6;k++){const uu=(tm*.45+k/6)%1,a=k*1.0472+uu*3.2+ph,rr=R*.95*(1-uu),z=Math.max(1,R*.03*(1-uu*.5));   /* Sog-Funken ziehen in den Strudel */
          c.globalAlpha=a0*M.a*(1-uu);c.fillStyle=k&1?C.ca:C.light;c.fillRect(ax+Math.cos(a)*rr-z*.5,gy+Math.sin(a)*rr*.27-z*.5,z,z)}}
      for(let j=0;j<n;j++){const side=j&1?-1:1,q=per>1?(j>>1)/(per-1):0,rx=ax+side*R*(.88+.1*q),yc=cy+R*(-.12+.42*q),h=R*(.4-.1*q)*(lv>=6?1.18:1),sd=sid+j*7,wo=R*(.055+.015*Math.min(lv-3,3));   /* ab 19 reißen die Risse weiter auf */
        if(lv>=3){lens(c,rx,yc,wo,h,sd);c.globalAlpha=a0*M.a*.92;c.fillStyle=C.edge;c.fill();c.lineWidth=lw*2.6;c.strokeStyle=C.edge;c.stroke();   /* geöffneter Riss: Blick in die Leere */
          c.lineWidth=lw*1.3;c.strokeStyle=lv>=5&&lv<7?PR[(j*3+Math.floor(tm*1.2))&7]:edc;c.stroke();
          c.globalAlpha=a0*M.a;c.lineWidth=lw;c.strokeStyle=C.light;c.beginPath();   /* gebrochene Lichtkanten: kurze helle Splitter quer aus dem Rand */
          for(let k=0;k<3;k++){const f=.25+.25*k,yy=yc-h+2*h*f,o=Math.sin(f*Math.PI)*wo,dd=R*(.035+.025*SGLZ.rnd(k,sd)),sg=k&1?-1:1;c.moveTo(rx+sg*o,yy);c.lineTo(rx+sg*(o+dd),yy-dd*.5)}c.stroke();
          if(lv>=4){c.globalAlpha=a0*M.a*.9;c.beginPath();zig(c,rx,yc-h*.8,rx,yc+h*.8,6,wo*.4,sd+3);c.lineWidth=lw;c.strokeStyle=C.motif2;c.stroke();   /* innerer Riss */
            c.beginPath();zig(c,rx+side*wo*.6,yc+h*.2,rx+side*(wo+R*.05),yc+h*.55,3,R*.02,sd+5);c.lineWidth=lw*2;c.strokeStyle=C.edge;c.stroke();c.lineWidth=lw*.8;c.strokeStyle=C.ca;c.stroke()}   /* Seitenast nach außen */
          if(lv>=6){const fl=(tm*3.3+j*.37)%1;if(fl<.6){c.globalAlpha=a0*M.a*(1-fl/.6);c.beginPath();zig(c,rx,yc-h*.9,rx,yc+h*.9,7,wo*.7,sd+(Math.floor(tm*8)&15));c.lineWidth=lw*1.2;c.strokeStyle=C.light;c.stroke()}}}   /* Riss-Blitz */
        else{c.beginPath();zig(c,rx,yc-h,rx+side*R*.04,yc+h,6,R*.05,sd);c.globalAlpha=a0*M.a;c.lineWidth=lw*(lv>=2?3:2.2);c.strokeStyle=C.edge;c.stroke();
          c.lineWidth=lw*(lv>=2?1.25:.85);c.strokeStyle=lv>=2?C.motif:C.ca;c.stroke()}}   /* feine Risslinie */
      if(lv>=2){const ns=lv>=4?6:lv>=3?4:2;for(let k=0;k<ns;k++){const side=k&1?-1:1,r1=SGLZ.rnd(k,sid),r2=SGLZ.rnd(k,sid+1),x=ax+side*R*(.5+.42*r1),y=cy-R*.35+R*1.05*r2+Math.sin(tm*1.4+k*1.9)*R*.04,z=R*(.035+.015*r2);   /* schwebende Raumsplitter */
          c.globalAlpha=a0*M.a;diamond(c,x,y,z*.55,z*1.5);c.fillStyle=k%3?C.ca:C.light;c.fill();c.lineWidth=lw*.8;c.strokeStyle=C.edge;c.stroke()}}
      if(lv>=7){for(let ly=0;ly<2;ly++){const sc=ly?.95:1.07,fx=ax,fy=cy+R*.12;c.globalAlpha=a0*M.a*(ly?.7:1);c.beginPath();   /* Riss-Rahmen: zwei gezackte Schichten an den Seiten und unten, nie über dem Kopf */
          let pen=0;for(let q=0;q<=36;q++){const a=q/36*TAU,ca=Math.cos(a),sa=Math.sin(a);if(sa<0&&Math.abs(ca)<.55){pen=0;continue}const o=1+(SGLZ.rnd(q,sid+ly)-.5)*.06,px=fx+ca*R*sc*o,py=fy+sa*R*.92*sc*o;
            if(pen)c.lineTo(px,py);else{c.moveTo(px,py);pen=1}}
          c.lineWidth=lw*(ly?2:3);c.strokeStyle=C.edge;c.stroke();c.lineWidth=lw*(ly?.8:1.3);c.strokeStyle=ly?C.ca:C.main;c.stroke()}}}
    c.globalAlpha=a0;c.globalCompositeOperation=op}
  /* ---- ENDE BILD-SCHLEIFE ---- */

  /* ── Karten: Rahmen je Stufe (LADDER.card) und Klasse (CLS.card). Eine <style>-Zeile, nur beim Laden gebaut (kein Bild-Takt).
     Das Element .gz ist das ERSTE Kind der Karte (z-index auto): Porträt darunter, Abzeichen (Lv, Sterne, Anführer, Status) darüber.
     Innenring als Schatten von .gz (14 eine Linie → 15 breiter mit Puls → 16 Dreifachlinie + 2 Edelsteine → 17 vier funkelnde Edelsteine
     → 18 Prisma-Bänder → 19 vier Prisma-Bänder + Außenring → 20 fünf Bänder, Goldlinie, Apex-Ecken). Außenleuchten am Behälter selbst
     (Kachel, Kampfkarte, Beschwörung), weil .tile/.card/.pull überlaufende Teile abschneiden. Nur Deckkraft wird animiert. */
  function tag(er,h){er=SGLZ.clampR(er);if(!er)return'';return'<i class="gz g'+er+' k'+SGLZ.kindOf(h)+'" aria-hidden="true"></i>'}
  const CK=Object.freeze(['tank','atk','ber','mag','hex','flu','aby']);
  function ringOf(r,L,C,PR){const sh=[];let w=0;const band=(px,col)=>{w+=px;sh.push('inset 0 0 0 '+w+'px '+col)};
    if(r>=18){const nb=r===18?3:r===19?4:5;if(r===20)band(1,C.main);for(let i=0;i<nb;i++)band(1,PR[(i*2+(r-18))%PR.length]);band(1,SGLZ.EDGE)}
    else{band(L.bw-(L.ring>2?1:0),C.main);if(L.ring>1)band(1,SGLZ.EDGE);if(r>=16)band(1,C.light+'cc')}
    sh.w=w;return sh}   /* sh.w: Breite des Innenrings (Klassen-Zeichen liegen innen davon, sonst deckt er sie zu) */
  function css(){if(typeof document==='undefined')return;
    let s='.gz{position:absolute;inset:0;pointer-events:none;border-radius:inherit;background-repeat:no-repeat}'+
      '.gz::before,.gz::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;background-repeat:no-repeat}';
    const gem=(x,y,a,b)=>'radial-gradient(circle at '+x+' '+y+','+a+' 0 1.5px,'+b+' 1.6px 3px,'+SGLZ.EDGE+'cc 3.1px 3.8px,transparent 3.9px)';
    for(let r=SGLZ.MINR;r<=SGLZ.MAXR;r++){const L=SGLZ.LADDER[r].card,B=SGLZ.plan(r,'base',0),C=B.col,PR=B.prism,sh=ringOf(r,L,C,PR),I=sh.w+(L.crest?2:1),Ip=I+'px',Ir='calc(100% - '+I+'px)';   /* I: Abstand der Klassen-Zeichen zum Rand (Innenring + 1, auf 20 hinter der Goldlinie) */
      if(L.pulse)sh.push('inset 0 0 '+(4+L.glow*.45).toFixed(1)+'px '+C.main+'66');
      s+='.gz.g'+r+'{box-shadow:'+sh.join(',')+'}';
      /* Außenleuchten je Stufe, am Behälter (höhere Spezifität als tierCss); 18+ zweifarbig im Prisma, 19+ mit hellem Außenring, 20 mit Goldsaum */
      const out='0 0 '+L.glow+'px '+(r>=18?PR[(r*3)%PR.length]:C.main)+'aa'+(r>=18?',0 0 '+Math.round(L.glow*.6)+'px '+PR[(r*3+4)%PR.length]+'88':'')+
        (L.halo?',0 0 0 1px '+C.light+'dd':'')+(L.halo>1?',0 0 '+(L.glow+6)+'px '+C.acc+'66':'');
      s+='.tile[data-h].r'+r+',.pull[data-h].r'+r+'{box-shadow:'+out+'}';
      s+='#party .card[id].tp'+r+'{box-shadow:'+out+'}';
      /* Edelsteine in den Ecken (::before): 16 zwei, ab 17 vier, die ab 17 funkeln */
      if(L.gems){const a=r>=18?'#ffffff':C.light,b=r>=18?PR[(r+2)%PR.length]:C.main,o='7px',e='calc(100% - 7px)';
        s+='.gz.g'+r+'::before{background-image:'+gem(o,o,a,b)+','+gem(e,e,a,b)+(L.gems>2?','+gem(e,o,a,b)+','+gem(o,e,a,b):'')+
          (L.gems>2?';animation:gzt '+(2.6-(r-17)*.25).toFixed(2)+'s ease-in-out infinite':'')+'}'}
      /* Innenpuls (::after): ab 15, Berserker im Herzschlag */
      if(L.pulse)s+='.gz.g'+r+'::after{box-shadow:inset 0 0 '+(8+L.glow*.6).toFixed(1)+'px '+C.light+'99;opacity:.2;animation:gzp '+(3.2-(r-15)*.22).toFixed(2)+'s ease-in-out infinite}'+
        '.gz.kber.g'+r+'::after{box-shadow:inset 0 0 '+(8+L.glow*.6).toFixed(1)+'px #ff2a3acc;animation:gzb 1.05s linear infinite}'+
        /* Block 2: Magier ruhig und kühl, Hexenmeister atmet langsam und drückend, Fluchweber flackert unruhig */
        '.gz.kmag.g'+r+'::after{box-shadow:inset 0 0 '+(8+L.glow*.6).toFixed(1)+'px '+SGLZ.plan(r,'mag',0).col.core+'aa;animation:gzp '+(3.8-(r-15)*.18).toFixed(2)+'s ease-in-out infinite}'+
        '.gz.khex.g'+r+'::after{box-shadow:inset 0 0 '+(9+L.glow*.55).toFixed(1)+'px '+SGLZ.plan(r,'hex',0).col.deep+'cc,inset 0 0 3px '+SGLZ.plan(r,'hex',0).col.ca+'aa;animation:gzh '+(4.2-(r-15)*.2).toFixed(2)+'s ease-in-out infinite}'+
        '.gz.kaby.g'+r+'::after{box-shadow:inset 0 0 '+(9+L.glow*.55).toFixed(1)+'px '+SGLZ.plan(r,'aby',0).col.deep+'dd,inset 0 0 2px '+SGLZ.plan(r,'aby',0).col.ca+'cc;animation:gzr '+(3.4-(r-15)*.16).toFixed(2)+'s steps(1,end) infinite}'+   /* Abyss: Riss-Aufblitzen in harten Schritten */
        '.gz.kflu.g'+r+'::after{box-shadow:inset 0 0 '+(8+L.glow*.6).toFixed(1)+'px '+SGLZ.plan(r,'flu',0).col.ca+'aa;animation:gzf '+(2.9-(r-15)*.12).toFixed(2)+'s linear infinite}';
      /* Apex (20): goldene Innenlinie mit Abstand */
      if(L.crest)s+='.gz.g'+r+'{outline:1px solid '+C.main+';outline-offset:-7px}';
      /* Klassen-Handschrift je Stufe (Hintergrundschichten von .gz, unter dem Innenring) */
      for(const k of CK){const P=SGLZ.plan(r,k,0),M=P.col.motif,A=P.col.acc,lv=P.motif.lv,g=r===20?C.main:M,lay=[],sz=[],pos=[];
        const add=(img,size,at)=>{lay.push(img);sz.push(size);pos.push(at)};
        if(k==='tank'){/* Bollwerk: Eckwinkel (4 Ecken), ab 16 Nieten, ab 18 Doppelwinkel, 20 Gold */
          const t=lv>=4?3:2,len=lv>=2?13:10,lc='linear-gradient('+g+','+g+')';
          const corner=(x,y)=>{add(lc,len+'px '+t+'px',x+' '+y);add(lc,t+'px '+len+'px',x+' '+y)};
          corner(Ip,Ip);corner(Ir,Ip);corner(Ip,Ir);corner(Ir,Ir);
          if(lv>=3){const rv=(x,y)=>add('radial-gradient(circle,'+A+' 0 1.3px,'+SGLZ.EDGE+' 1.4px 2px,transparent 2.1px)','6px 6px',x+' '+y);
            const J=I+len-2;rv(J+'px',Ip);rv(Ip,J+'px');rv('calc(100% - '+J+'px)',Ir);rv(Ir,'calc(100% - '+J+'px)')}
          if(lv>=5){const l2=lv>=7?9:7,c2='linear-gradient('+A+','+A+')',q=(I+5)+'px',qr='calc(100% - '+(I+5)+'px)';add(c2,l2+'px 1px',q+' '+q);add(c2,'1px '+l2+'px',q+' '+q);add(c2,l2+'px 1px',qr+' '+qr);add(c2,'1px '+l2+'px',qr+' '+qr)}
          if(lv>=6)add('linear-gradient(0deg,'+M+'55,transparent 30%)','100% 100%','0 0')}
        else if(k==='atk'){/* Klinge: Schrägschnitte oben rechts und unten links, ab 17 doppelt, ab 19 Funkenkante, 20 Gold */
          const cut=(deg,o,w,c)=>'linear-gradient('+deg+'deg,transparent 0 '+o+'px,'+c+' '+o+'px '+(o+w)+'px,transparent '+(o+w)+'px)';
          const w=lv>=3?2:1.5,o0=Math.max(9,Math.round(I*1.42+6));add(cut(45,o0,w,g),'100% 100%','0 0');add(cut(225,o0,w,g),'100% 100%','0 0');   /* Schnitt-Linie liegt sichtbar innerhalb des Innenrings */
          if(lv>=4){add(cut(45,o0+5,1,A),'100% 100%','0 0');add(cut(225,o0+5,1,A),'100% 100%','0 0')}
          if(lv>=6){add(cut(45,o0+10,1,C.light+'bb'),'100% 100%','0 0');add(cut(225,o0+10,1,C.light+'bb'),'100% 100%','0 0')}
          if(lv>=2)add('linear-gradient(105deg,transparent 46%,'+M+'33 50%,transparent 54%)','100% 100%','0 0')}
        else if(k==='ber'){/* Blutrausch: Glut von unten, ab 16 Funken, ab 18 Seitenflammen, Herzschlag im Innenpuls */
          add('linear-gradient(0deg,#ff1e3a'+(lv>=5?'77':'55')+',transparent '+(28+lv*3)+'%)','100% 100%','0 0');
          if(lv>=3){const em=(x,y,z)=>add('radial-gradient(circle,'+A+' 0 '+z+'px,#ff3a2a99 '+(z+.4)+'px '+(z+1.2)+'px,transparent '+(z+1.4)+'px)','8px 8px',x+' '+y);
            em('18%','82%',1.2);em('76%','74%',1.4);em('48%','90%',1);if(lv>=4){em('30%','66%',1);em('88%','88%',1.1)}}
          if(lv>=5){add('linear-gradient(90deg,#ff2a3a88,transparent 9%)','100% 46%','0 100%');add('linear-gradient(270deg,#ff2a3a88,transparent 9%)','100% 46%','0 100%')}
          if(lv>=7)add('linear-gradient(0deg,'+C.main+'66,transparent 12%)','100% 100%','0 0')}
        else if(k==='mag'){/* Arkanum: vier Runenpunkte und kühles Licht von oben, ab 15 Arkan-Linien mit Kristallpunkt oben und unten, ab 16 Runenringe in den Ecken, ab 17 Lichtsäulen an den Seiten, ab 18 Prisma-Ringe, ab 19 Lichtquelle unten, 20 Gold */
          const Q=P.col,rc=r===20?C.main:lv>=5?P.prism[(r*3)%8]:Q.core,dot=(x,y)=>add('radial-gradient(circle,'+Q.light+' 0 1.4px,'+SGLZ.EDGE+' 1.5px 2.2px,transparent 2.3px)','7px 7px',x+' '+y);
          dot(Ip,'34%');dot(Ir,'34%');dot(Ip,'66%');dot(Ir,'66%');
          add('radial-gradient(ellipse at 50% 0,'+Q.core+(lv>=4?'77':'55')+',transparent 40%)','100% 100%','0 0');   /* arkanes Licht von oben: kühl, hell, nie dunkel */
          if(lv>=2){const ln='linear-gradient(90deg,transparent,'+g+' 25% 75%,transparent)';add(ln,'76% 1.5px','50% '+(I+1)+'px');add(ln,'76% 1.5px','50% calc(100% - '+(I+1)+'px)');
            const cr='radial-gradient(circle,'+Q.light+' 0 1.6px,'+rc+' 1.7px 2.6px,'+SGLZ.EDGE+' 2.7px 3.3px,transparent 3.4px)';add(cr,'8px 8px','50% '+Ip);add(cr,'8px 8px','50% '+Ir)}
          if(lv>=3){const ring='radial-gradient(circle,transparent 0 3.2px,'+rc+' 3.4px 4.4px,'+SGLZ.EDGE+' 4.5px 5.2px,transparent 5.3px)';
            add(ring,'12px 12px',Ip+' '+Ip);add(ring,'12px 12px',Ir+' '+Ip);add(ring,'12px 12px',Ip+' '+Ir);add(ring,'12px 12px',Ir+' '+Ir)}
          if(lv>=4){add('linear-gradient(90deg,'+Q.core+'44,transparent 10%)','100% 100%','0 0');add('linear-gradient(270deg,'+Q.core+'44,transparent 10%)','100% 100%','0 0')}
          if(lv>=6)add('radial-gradient(ellipse at 50% 100%,'+Q.light+'55,transparent 42%)','100% 100%','0 0')}
        else if(k==='hex'){/* Höllensiegel: dunkle Ecken (nur am Rand, das Porträt bleibt hell) und giftgrüner Grund, ab 15 Dornen in den unteren Ecken, ab 16 Dornenleisten an den Seiten, ab 17 Siegelpunkte, ab 18 Dornen oben, ab 19 Seitenglühen und tiefere Ecken, 20 Gold */
          const Q=P.col,ca=lv>=5?P.prism[(r*5)%8]:Q.ca,tg=r===20?C.main:ca,dk=Q.deep+(lv>=6?'dd':'aa'),vr=lv>=6?'34%':'30%';
          add('radial-gradient(circle at 0 0,'+dk+',transparent '+vr+')','100% 100%','0 0');add('radial-gradient(circle at 100% 0,'+dk+',transparent '+vr+')','100% 100%','0 0');
          add('radial-gradient(circle at 0 100%,'+dk+',transparent '+vr+')','100% 100%','0 0');add('radial-gradient(circle at 100% 100%,'+dk+',transparent '+vr+')','100% 100%','0 0');
          add('linear-gradient(0deg,'+ca+(lv>=2?'66':'44')+',transparent '+(14+lv*1.5)+'%)','100% 100%','0 0');   /* giftgrünes Glühen von unten (nur der Rand, das Porträt bleibt hell) */
          if(lv>=2){const th=lv>=5?14:12;add('linear-gradient(45deg,'+tg+' 0 40%,'+SGLZ.EDGE+' 40% 50%,transparent 51%)',th+'px '+th+'px',Ip+' '+Ir);add('linear-gradient(-45deg,'+tg+' 0 40%,'+SGLZ.EDGE+' 40% 50%,transparent 51%)',th+'px '+th+'px',Ir+' '+Ir)}   /* Dornen in den unteren Ecken (eingerückt um I: Innenring und Rundung würden sie verdecken) */
          if(lv>=3){const fl='conic-gradient(from 250deg at 100% 50%,'+tg+' 0 40deg,transparent 0)',fr='conic-gradient(from 70deg at 0 50%,'+tg+' 0 40deg,transparent 0)',fd=y=>{add(fl,'10px 7px',Ip+' '+y);add(fr,'10px 7px',Ir+' '+y)};fd('46%');fd('60%');fd('74%')}   /* Dornenleiste an beiden Seiten, Spitzen nach innen (nicht hinter Namen und Sternen) */
          if(lv>=4){const sd=x=>add('radial-gradient(circle,'+ca+' 0 1.2px,'+SGLZ.EDGE+' 1.3px 2px,transparent 2.1px)','6px 6px',x);sd(Ip+' 53%');sd(Ir+' 53%');sd(Ip+' 67%');sd(Ir+' 67%')}   /* Siegelpunkte zwischen den Seitendornen */
          if(lv>=5){add('linear-gradient(135deg,'+tg+' 0 40%,'+SGLZ.EDGE+' 40% 50%,transparent 51%)','13px 13px',Ip+' '+Ip);add('linear-gradient(-135deg,'+tg+' 0 40%,'+SGLZ.EDGE+' 40% 50%,transparent 51%)','13px 13px',Ir+' '+Ip)}
          if(lv>=6){add('linear-gradient(90deg,'+ca+'55,transparent 7%)','100% 50%','0 100%');add('linear-gradient(270deg,'+ca+'55,transparent 7%)','100% 50%','0 100%')}}
        else if(k==='flu'){/* Fluchgespinst: Stiche über zwei Ecken und genähte Seitennähte, ab 15 Knoten links und rechts, ab 16 breitere Stiche, ab 17 Kreuzstiche, ab 18 Prisma-Fäden, ab 19 zweite Webrichtung, 20 Gold und Schimmer von unten */
          const Q=P.col,th=lv>=5?P.prism[(r*3+2)%8]:Q.ca,tg=r===20?C.main:th,st='repeating-linear-gradient(45deg,'+tg+' 0 2px,transparent 2px 5px)',sp=lv>=3?17:14;
          add(st,sp+'px '+sp+'px',Ip+' '+Ip);add(st,sp+'px '+sp+'px',Ir+' '+Ir);
          {const sm='repeating-linear-gradient(0deg,'+tg+' 0 3px,transparent 3px 6px)',sw=lv>=3?'2px':'1.5px';add(sm,sw+' 70%',(I+1)+'px 50%');add(sm,sw+' 70%','calc(100% - '+(I+1)+'px) 50%')}   /* genähte Seitennähte */
          add('linear-gradient(0deg,'+Q.ca+'33,transparent 18%)','100% 100%','0 0');
          if(lv>=2){const kn=(x,y)=>add('radial-gradient(circle,'+Q.core+' 0 1.8px,'+SGLZ.EDGE+' 1.9px 2.6px,transparent 2.7px)','7px 7px',x+' '+y);kn(Ip,'35%');kn(Ir,'65%');kn(Ip,'70%');kn(Ir,'30%')}
          if(lv>=4){const xa='linear-gradient(45deg,transparent 42%,'+Q.light+' 42% 58%,transparent 58%)',xb='linear-gradient(-45deg,transparent 42%,'+Q.light+' 42% 58%,transparent 58%)';
            add(xa,'8px 8px',Ir+' '+Ip);add(xb,'8px 8px',Ir+' '+Ip);add(xa,'8px 8px',Ip+' '+Ir);add(xb,'8px 8px',Ip+' '+Ir)}
          if(lv>=6){const s2='repeating-linear-gradient(-45deg,'+Q.motif2+' 0 1.2px,transparent 1.2px 5px)';add(s2,'14px 14px',Ir+' '+Ip);add(s2,'14px 14px',Ip+' '+Ir)}
          if(lv>=7)add('linear-gradient(0deg,'+Q.core+'44,transparent 20%)','100% 100%','0 0')}
        else if(k==='aby'){/* Dimensionsbruch: Leeren-Schimmer an den Seiten und ein feiner Riss oben rechts, ab 15 auch oben links, ab 16 Seitenrisse auf halber Höhe mit hellen Bruchsplittern,
            ab 17 Risse mit Zweitast, ab 18 Prisma-Risse und Leeren-Wirbel oben, ab 19 gezackte Seitenrisse, 20 Gold. Alles innerhalb des Innenrings (I) */
          const Q=P.col,cc=r===20?C.main:lv>=5?P.prism[(r*3+1)%8]:Q.ca,w=lv>=2?1.6:1.1;
          const seg=deg=>'linear-gradient('+deg+'deg,transparent calc(50% - '+w+'px),'+SGLZ.EDGE+' calc(50% - '+w+'px),'+cc+' calc(50% - '+(w*.45).toFixed(2)+'px) calc(50% + '+(w*.45).toFixed(2)+'px),'+SGLZ.EDGE+' calc(50% + '+w+'px),transparent calc(50% + '+w+'px))';
          const at=(rt,o)=>rt?'calc(100% - '+(I+o)+'px)':(I+o)+'px';
          const crack=(rt,bt)=>{const m=a=>{let d=rt?-a:a;if(bt)d=180-d;return d};const len=lv>=4?3:2;
            add(seg(m(45)),'10px 10px',at(rt,0)+' '+at(bt,0));add(seg(m(160)),'6px 10px',at(rt,8)+' '+at(bt,8));if(len>2)add(seg(m(60)),'9px 8px',at(rt,12)+' '+at(bt,16));
            if(lv>=4)add(seg(m(100)),'9px 5px',at(rt,8)+' '+at(bt,3))};
          add('linear-gradient(90deg,'+Q.deep+(lv>=4?'cc':'99')+',transparent 11%)','100% 100%','0 0');add('linear-gradient(270deg,'+Q.deep+(lv>=4?'cc':'99')+',transparent 11%)','100% 100%','0 0');   /* Leeren-Schimmer nur am Rand */
          /* Risse nur oben und an den Seiten: unten liegen Sterne, Name und (im Kampf) die Leisten */
          const side=rt=>{const m=a=>rt?-a:a;add(seg(m(160)),'6px 11px',at(rt,0)+' 40%');add(seg(m(20)),'6px 10px',at(rt,3)+' calc(40% + 10px)');if(lv>=4)add(seg(m(120)),'8px 6px',at(rt,4)+' calc(40% + 4px)')};
          crack(1,0);if(lv>=2)crack(0,0);if(lv>=3){side(0);side(1);
            const sp=(x,y)=>add('radial-gradient(circle,'+Q.light+' 0 1px,'+cc+' 1.1px 1.7px,transparent 1.8px)','5px 5px',x+' '+y);sp(at(0,20),at(0,4));sp(at(1,20),at(1,4));sp(at(0,4),'34%');sp(at(1,4),'56%')}
          if(lv>=5)add('radial-gradient(ellipse at 50% 0,'+Q.edge+'aa 0 9%,'+cc+'88 10% 13%,'+Q.deep+'66 14%,transparent 34%)','100% 100%','0 0');   /* Leeren-Wirbel oben */
          if(lv>=6){const sr=deg=>'repeating-linear-gradient('+deg+'deg,transparent 0 5px,'+cc+' 5px 6.5px,transparent 6.5px 9px)';add(sr(60),'3px 46%',(I+1)+'px 50%');add(sr(120),'3px 46%','calc(100% - '+(I+1)+'px) 50%')}}
        s+='.gz.k'+k+'.g'+r+'{background-image:'+lay.join(',')+';background-size:'+sz.join(',')+';background-position:'+pos.join(',')+'}'}}
    /* Kampfkarten 14–20: Zustände (bereit, Meisterkunst, Abwehr, K.O.) bleiben sichtbar (tierCss überdeckte sie) */
    for(let r=SGLZ.MINR;r<=SGLZ.MAXR;r++){const c='#party .card[id].tp'+r;
      s+=c+'.ready{border-color:var(--gold);box-shadow:0 0 14px #ffcc4d99}'+c+'.master{border-color:#ff8af0;box-shadow:0 0 16px #ff6ae0aa}'+c+'.grd{border-color:#9ad8ff}'+
        c+'.ko::after{content:"K.O.";display:grid;place-items:center;font:900 20px Cinzel,serif;color:#fff;text-shadow:0 2px 4px #000;background:none;animation:none}'}
    s+='@keyframes gzp{0%,100%{opacity:.15}50%{opacity:.75}}'+
      '@keyframes gzt{0%,100%{opacity:1}45%{opacity:.35}55%{opacity:.35}}'+
      '@keyframes gzb{0%,100%{opacity:.12}8%{opacity:.95}18%{opacity:.3}27%{opacity:.75}40%{opacity:.14}}'+
      '@keyframes gzh{0%,100%{opacity:.1}55%{opacity:.62}70%{opacity:.5}}'+
      '@keyframes gzf{0%,100%{opacity:.18}11%{opacity:.62}17%{opacity:.24}33%{opacity:.55}49%{opacity:.14}66%{opacity:.5}81%{opacity:.3}}'+
      '@keyframes gzr{0%{opacity:.2}38%{opacity:.7}41%{opacity:.25}64%{opacity:.55}67%{opacity:.18}}'+
      '@media(prefers-reduced-motion:reduce){.gz::before,.gz::after{animation:none!important}}';
    let el=document.getElementById('glzCss');if(!el){el=document.createElement('style');el.id='glzCss';document.head.appendChild(el)}el.textContent=s}
  function countE(){let n=0;for(const S of RIMC.values())for(let j=0;j<S.length;j++)if(S[j])n++;return n}
  const stats=()=>({cache:RIMC.size,entries:countE(),lim:CFG.lim,build:ST.build,hit:ST.hit,front:ST.front,under:ST.under,plans:SGLZ.size()});
  return{CFG,RIMC,back,front,under,warm,get,tag,css,stats,flush:()=>RIMC.clear(),set on(v){on=!!v},get on(){return on}}})();
if(typeof document!=='undefined')SGLFX.css();
