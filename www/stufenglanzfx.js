/* Stufen-Glanz 14★–20★ zeichnen (Patch 4.42, CLAUDE.md §93). Daten und Regeln in stufenglanz.js (SGLZ).
   back   leuchtender Rand HINTER dem Bild-Helden (vorgezeichnet aus der Silhouette: Linien, dunkle Kontur, Lichthof, Prisma, Ätherzacken)
   front  Glanzbänder (nur Körper, Kopf ausgenommen), Lauflichter, Funken an Randpunkten (nie auf dem Kopf), Schwebeteilchen, Apex-Stern
   under  Klassen-Aura hinter dem Helden im äußeren Bereich (Schildwall, Klingenkranz, Blutflammen), Gesicht und Oberkörper bleiben frei
   css/tag Kartenrahmen je Stufe und Klasse (Kacheln, Kampfkarten, Beschwörungskarten)
   Vorgezeichnetes liegt im Zwischenspeicher RIMC (je gezeichnetem Bild, eine Stufe/Klasse/Grafikstufe; guard.js „Stufen-Glanz“).
   Es wird aus dem Bild gebaut, das drawHero wirklich zeichnet (heroSharp: Geräte-Pixel), deshalb sind die Breiten Bildschirm-Pixel.
   Vorwärmen vor dem Kampf (warm, aus sharpWarm). Normal überblendet mit dunkler Kontur, kein additives Weiß (§7); nichts über dem Kopf (§24). */
const SGLFX=(()=>{
  const TAU=6.283185307;
  const CFG=Object.freeze({lim:24,sec:24,ain:110,headK:.17,headW:.45,f0:110,fMin:.75,fMax:1.7,K:.85,W:1.15});   /* W: halbe Breite der Klassen-Aura in R (Rand der äußersten Form, auch im Kampf nicht breiter) */
  const RIMC=new Map();
  const ST={build:0,hit:0,front:0,under:0};
  let on=true,tick=0,SC=null,SG=null,DB=null,BP=null,BS=null,SB=null,SBX=null,BAND=null,RING=null;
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
    const hsd=typeof HSD!=='undefined'&&HSD.list&&HSD.list[id]?HSD.list[id]:null,neckY=Math.round(H*(hsd&&hsd.neck?hsd.neck:.5));
    let hx=0,hn=0;for(let y=y0;y<neckY;y++)for(let x=x0;x<=x1;x++)if(px[(y*W+x)*4+3]>=A&&Math.abs(x-cx)<(x1-x0)*.3){hx+=x;hn++}
    hx=hn?hx/hn:cx;const headHalf=Math.max(4,Math.min((x1-x0)*.3,(x1-x0)*CFG.headK+3));
    const f=Math.max(CFG.fMin,Math.min(CFG.fMax,H/CFG.f0)),R=p.rim,wl=R.w*f,gap=R.gap*f,cont=.9*f,band=R.lines*wl+(R.lines-1)*gap,glow=R.glow*f,sl=R.sl*f;
    const ext=band+cont+Math.max(glow,sl)+1,pad=Math.ceil(ext)+1;
    const ox=x0-pad,oy=y0-pad,cw=x1-x0+1+2*pad,ch=y1-y0+1+2*pad,N=cw*ch;
    /* Abstand zur Figur (Fasen-Abstand 1 / √2, zwei Durchläufe), in festen, nur wachsenden Puffern */
    if(!DB||DB.length<N)DB=new Float32Array(N);const D=DB,INF=1e6;
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const X=x+ox,Y=y+oy;D[y*cw+x]=(X>=0&&Y>=0&&X<W&&Y<H&&px[(Y*W+X)*4+3]>=A)?0:INF}
    const S2=1.41421356;
    for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const i=y*cw+x;let v=D[i];if(!v)continue;
      if(x>0&&D[i-1]+1<v)v=D[i-1]+1;if(y>0){if(D[i-cw]+1<v)v=D[i-cw]+1;if(x>0&&D[i-cw-1]+S2<v)v=D[i-cw-1]+S2;if(x<cw-1&&D[i-cw+1]+S2<v)v=D[i-cw+1]+S2}D[i]=v}
    for(let y=ch-1;y>=0;y--)for(let x=cw-1;x>=0;x--){const i=y*cw+x;let v=D[i];if(!v)continue;
      if(x<cw-1&&D[i+1]+1<v)v=D[i+1]+1;if(y<ch-1){if(D[i+cw]+1<v)v=D[i+cw]+1;if(x<cw-1&&D[i+cw+1]+S2<v)v=D[i+cw+1]+S2;if(x>0&&D[i+cw-1]+S2<v)v=D[i+cw-1]+S2}D[i]=v}
    const cv=document.createElement('canvas');cv.width=cw;cv.height=ch;const g=cv.getContext('2d');if(!g)return null;
    const out=g.createImageData(cw,ch),o=out.data,C=p.col,P=p.prism.map(rgb),cMain=rgb(C.main),cLight=rgb(C.light),cAcc=rgb(C.acc),cCore=rgb(C.core),cEdge=rgb(C.edge),tmp=[0,0,0];
    /* Farbe der Linie i (von innen): 1 Linie = Stufe; 2 = Kern (Klasse) + Stufe; 3 = Akzent + Stufe + hell. Prisma färbt die äußere Linie und den Lichthof nach dem Winkel. */
    const lineCol=(i,ang)=>{const L=R.lines;if(R.prism&&i===L-1)return prismAt(P,ang,tmp);return L===1?cMain:L===2?(i?cMain:cCore):(i===0?cAcc:i===1?cMain:cLight)};
    const ncx=cx-ox,ncy=cy-oy,nhx=hx-ox,nNeck=neckY-oy,spk=R.spike,offs=SGLZ.rnd(id,9);
    for(let y=0;y<ch;y++){const hz=y<nNeck?1:Math.max(0,1-(y-nNeck)/6);   /* Kopfzone: über dem Hals ganz ohne Zacken und Lichthof, darunter auf 6 px weich eingeblendet */
      for(let x=0;x<cw;x++){const i=y*cw+x,d=D[i];if(d<=0||d>ext)continue;const q=i*4;
        const head=hz>0&&Math.abs(x-nhx)<=headHalf+ext?hz:0,lw=1-head*(1-CFG.headW),gw=1-head;
        const ang=(Math.atan2(y-ncy,x-ncx)+Math.PI)/TAU;let col=null,al=0;const dd=d-.5;
        if(dd<band){const k=Math.floor(dd/(wl+gap)),r0=dd-k*(wl+gap);if(r0<wl){col=lineCol(Math.min(k,R.lines-1),ang);al=lw}else{col=cEdge;al=.85*lw}}
        else if(dd<band+cont){col=cEdge;al=.8*lw}
        else{const e=dd-band-cont;
          if(spk&&gw>0){const u=ang*spk+offs,fr=u-Math.floor(u),j=Math.floor(u),L=sl*(.6+.4*SGLZ.rnd(j,id))*Math.max(0,1-Math.abs(fr-.5)*2*2.6);
            if(e<L){col=R.gp?prismAt(P,ang+.5,tmp):cLight;al=(L-e<1.2?.95:.85-.45*e/(sl||1))*gw;if(L-e<1.2)col=cEdge}}
          if(!col&&glow>0&&e<glow&&gw>0){const v=1-e/glow;col=R.gp?prismAt(P,ang,tmp):cMain;al=.42*v*v*gw}}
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
    const SPp=p.spark,hm=2+Math.max(ext*.6,(SPp.z||0)*f*(SPp.x?2.3:1.2)+3*f);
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
  /* Zwischenspeicher je gezeichnetem Bild: sieben Plätze (Stufe 14–20), damit ein Formwechsel auf der Heldenseite nicht neu baut. Ältestes Bild fliegt zuerst. */
  function get(im,id,p){if(!im)return null;const j=p.r-SGLZ.MINR;let S=RIMC.get(im),e=S?S[j]:null;
    if(e&&e.k===p.k&&e.gq===p.gq&&e.id===id){S.u=++tick;ST.hit++;return e}
    e=make(im,id,p);if(!e)return null;
    if(!S){S=[null,null,null,null,null,null,null];RIMC.set(im,S)}S[j]=e;S.u=++tick;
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
    if(S.n&&e.gl&&SBX&&SB.width>=e.cw&&SB.height>=e.ch){const w=e.cw,hh=e.ch,nb=S.n+S.cross,th=S.mode==='throb';let any=0;
      SBX.setTransform(1,0,0,1,0,0);SBX.globalCompositeOperation='source-over';SBX.globalAlpha=1;SBX.clearRect(0,0,w,hh);
      for(let b=0;b<nb;b++){const cr=b>=S.n,ph=((t/S.per)+b/nb*.5+(cr?.5:0)+id*.13)%1,act=S.mode==='h'?.7:.55;if(ph>=act)continue;
        const u=ph/act,env=Math.sin(u*Math.PI);SBX.globalAlpha=env;any=1;
        if(th){const rr=Math.max(2,u*Math.max(e.bw,e.bh)*.8);SBX.setTransform(1,0,0,1,0,0);SBX.drawImage(RING,e.cx-rr,e.cy-rr,rr*2,rr*2)}
        else{const k=cr?-S.shear:S.shear,bw=Math.max(3,S.w*e.bw),run=e.bw*1.5+Math.abs(k)*e.bh,xc=cr?e.bx+e.bw*1.25+Math.abs(k)*e.bh-u*run:e.bx-e.bw*.25+u*run;
          SBX.setTransform(1,0,-k,1,xc+k*e.by,0);SBX.drawImage(BAND,-bw*.5,e.by,bw,e.bh)}}
      if(any){SBX.setTransform(1,0,0,1,0,0);SBX.globalAlpha=1;SBX.globalCompositeOperation='source-in';SBX.drawImage(e.gl,0,0);SBX.globalCompositeOperation='source-over';
        c.globalCompositeOperation='screen';c.globalAlpha=a0*S.a*(th?.65+.35*Math.min(1,SGLZ.beat(t*.9)):1);c.drawImage(SB,0,0,w,hh,X0,Y0,w*sx,hh*sy);c.globalCompositeOperation=op;c.globalAlpha=a0}}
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
      const fill=SP.prism?PR[(j+Math.floor(t*2))&7]:(j%3===0?C.acc:C.light);c.globalAlpha=a0*.95;
      if(shp==='ember'){y-=ph*9*f*sy;star(c,x,y,z*1.15,z*.42,SP.pts>4?6:3,-1.5708,1)}
      else if(shp==='rivet')star(c,x,y,z,z*(SP.pts>4?.4:.62),SP.pts>4?SP.pts:4,0,1);
      else if(shp==='glint')star(c,x,y,z*1.1,z*.22,SP.pts,.785+((j&1)?1.5708:0),2.2);
      else star(c,x,y,z*1.15,z*.36,SP.pts,ph*1.2,1);
      if(z>=2.2*sx){c.lineWidth=.9*sx;c.strokeStyle=C.edge;c.stroke()}c.fillStyle=fill;c.fill();
      if(SP.x){const L=z*2.3;c.globalAlpha=a0*.7*ev;c.lineWidth=Math.max(.6*sx,z*.18);c.strokeStyle=fill;c.beginPath();
        if(shp==='glint'){c.moveTo(x-L,y+L);c.lineTo(x+L,y-L)}else{c.moveTo(x-L,y);c.lineTo(x+L,y);c.moveTo(x,y-L);c.lineTo(x,y+L)}c.stroke()}}
    /* Schwebeteilchen (19+): steigen von Randpunkten auf */
    for(let j=0;j<SP.mote;j++){const ph=(t*.32+SGLZ.rnd(j,5))%1,i=(j*5+1)%m,z=Math.max(1,1.7*f)*sx,bx=P[i*2]+Math.sin(t*1.3+j)*3*f,by=P[i*2+1]-ph*24*f;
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
    c.globalAlpha=a0;c.globalCompositeOperation=op}
  /* ---- ENDE BILD-SCHLEIFE ---- */

  /* ── Karten: Rahmen je Stufe (LADDER.card) und Klasse (CLS.card). Eine <style>-Zeile, nur beim Laden gebaut (kein Bild-Takt).
     Das Element .gz ist das ERSTE Kind der Karte (z-index auto): Porträt darunter, Abzeichen (Lv, Sterne, Anführer, Status) darüber.
     Innenring als Schatten von .gz (14 eine Linie → 15 breiter mit Puls → 16 Dreifachlinie + 2 Edelsteine → 17 vier funkelnde Edelsteine
     → 18 Prisma-Bänder → 19 vier Prisma-Bänder + Außenring → 20 fünf Bänder, Goldlinie, Apex-Ecken). Außenleuchten am Behälter selbst
     (Kachel, Kampfkarte, Beschwörung), weil .tile/.card/.pull überlaufende Teile abschneiden. Nur Deckkraft wird animiert. */
  function tag(er,h){er=SGLZ.clampR(er);if(!er)return'';return'<i class="gz g'+er+' k'+SGLZ.kindOf(h)+'" aria-hidden="true"></i>'}
  const CK=Object.freeze(['tank','atk','ber']);
  function ringOf(r,L,C,PR){const sh=[];let w=0;const band=(px,col)=>{w+=px;sh.push('inset 0 0 0 '+w+'px '+col)};
    if(r>=18){const nb=r===18?3:r===19?4:5;if(r===20)band(1,C.main);for(let i=0;i<nb;i++)band(1,PR[(i*2+(r-18))%PR.length]);band(1,SGLZ.EDGE)}
    else{band(L.bw-(L.ring>2?1:0),C.main);if(L.ring>1)band(1,SGLZ.EDGE);if(r>=16)band(1,C.light+'cc')}
    return sh}
  function css(){if(typeof document==='undefined')return;
    let s='.gz{position:absolute;inset:0;pointer-events:none;border-radius:inherit;background-repeat:no-repeat}'+
      '.gz::before,.gz::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;background-repeat:no-repeat}';
    const gem=(x,y,a,b)=>'radial-gradient(circle at '+x+' '+y+','+a+' 0 1.5px,'+b+' 1.6px 3px,'+SGLZ.EDGE+'cc 3.1px 3.8px,transparent 3.9px)';
    for(let r=SGLZ.MINR;r<=SGLZ.MAXR;r++){const L=SGLZ.LADDER[r].card,B=SGLZ.plan(r,'base',0),C=B.col,PR=B.prism,sh=ringOf(r,L,C,PR);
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
        '.gz.kber.g'+r+'::after{box-shadow:inset 0 0 '+(8+L.glow*.6).toFixed(1)+'px #ff2a3acc;animation:gzb 1.05s linear infinite}';
      /* Apex (20): goldene Innenlinie mit Abstand */
      if(L.crest)s+='.gz.g'+r+'{outline:1px solid '+C.main+';outline-offset:-7px}';
      /* Klassen-Handschrift je Stufe (Hintergrundschichten von .gz, unter dem Innenring) */
      for(const k of CK){const P=SGLZ.plan(r,k,0),M=P.col.motif,A=P.col.acc,lv=P.motif.lv,g=r===20?C.main:M,lay=[],sz=[],pos=[];
        const add=(img,size,at)=>{lay.push(img);sz.push(size);pos.push(at)};
        if(k==='tank'){/* Bollwerk: Eckwinkel (4 Ecken), ab 16 Nieten, ab 18 Doppelwinkel, 20 Gold */
          const t=lv>=4?3:2,len=lv>=2?13:10,lc='linear-gradient('+g+','+g+')';
          const corner=(x,y)=>{add(lc,len+'px '+t+'px',x+' '+y);add(lc,t+'px '+len+'px',x+' '+y)};
          corner('4px','4px');corner('calc(100% - 4px)','4px');corner('4px','calc(100% - 4px)');corner('calc(100% - 4px)','calc(100% - 4px)');
          if(lv>=3){const rv=(x,y)=>add('radial-gradient(circle,'+A+' 0 1.3px,'+SGLZ.EDGE+' 1.4px 2px,transparent 2.1px)','6px 6px',x+' '+y);
            rv('calc(4px + '+(len-2)+'px)','2px');rv('2px','calc(4px + '+(len-2)+'px)');rv('calc(100% - 4px - '+(len-2)+'px)','calc(100% - 2px)');rv('calc(100% - 2px)','calc(100% - 4px - '+(len-2)+'px)')}
          if(lv>=5){const l2=lv>=7?9:7,c2='linear-gradient('+A+','+A+')';add(c2,l2+'px 1px','9px 9px');add(c2,'1px '+l2+'px','9px 9px');add(c2,l2+'px 1px','calc(100% - 9px) calc(100% - 9px)');add(c2,'1px '+l2+'px','calc(100% - 9px) calc(100% - 9px)')}
          if(lv>=6)add('linear-gradient(0deg,'+M+'55,transparent 30%)','100% 100%','0 0')}
        else if(k==='atk'){/* Klinge: Schrägschnitte oben rechts und unten links, ab 17 doppelt, ab 19 Funkenkante, 20 Gold */
          const cut=(deg,o,w,c)=>'linear-gradient('+deg+'deg,transparent 0 '+o+'px,'+c+' '+o+'px '+(o+w)+'px,transparent '+(o+w)+'px)';
          const w=lv>=3?2:1.5;add(cut(45,9,w,g),'100% 100%','0 0');add(cut(225,9,w,g),'100% 100%','0 0');
          if(lv>=4){add(cut(45,14,1,A),'100% 100%','0 0');add(cut(225,14,1,A),'100% 100%','0 0')}
          if(lv>=6){add(cut(45,19,1,C.light+'bb'),'100% 100%','0 0');add(cut(225,19,1,C.light+'bb'),'100% 100%','0 0')}
          if(lv>=2)add('linear-gradient(105deg,transparent 46%,'+M+'33 50%,transparent 54%)','100% 100%','0 0')}
        else{/* Blutrausch: Glut von unten, ab 16 Funken, ab 18 Seitenflammen, Herzschlag im Innenpuls */
          add('linear-gradient(0deg,#ff1e3a'+(lv>=5?'77':'55')+',transparent '+(28+lv*3)+'%)','100% 100%','0 0');
          if(lv>=3){const em=(x,y,z)=>add('radial-gradient(circle,'+A+' 0 '+z+'px,#ff3a2a99 '+(z+.4)+'px '+(z+1.2)+'px,transparent '+(z+1.4)+'px)','8px 8px',x+' '+y);
            em('18%','82%',1.2);em('76%','74%',1.4);em('48%','90%',1);if(lv>=4){em('30%','66%',1);em('88%','88%',1.1)}}
          if(lv>=5){add('linear-gradient(90deg,#ff2a3a88,transparent 9%)','100% 46%','0 100%');add('linear-gradient(270deg,#ff2a3a88,transparent 9%)','100% 46%','0 100%')}
          if(lv>=7)add('linear-gradient(0deg,'+C.main+'66,transparent 12%)','100% 100%','0 0')}
        s+='.gz.k'+k+'.g'+r+'{background-image:'+lay.join(',')+';background-size:'+sz.join(',')+';background-position:'+pos.join(',')+'}'}}
    /* Kampfkarten 14–20: Zustände (bereit, Meisterkunst, Abwehr, K.O.) bleiben sichtbar (tierCss überdeckte sie) */
    for(let r=SGLZ.MINR;r<=SGLZ.MAXR;r++){const c='#party .card[id].tp'+r;
      s+=c+'.ready{border-color:var(--gold);box-shadow:0 0 14px #ffcc4d99}'+c+'.master{border-color:#ff8af0;box-shadow:0 0 16px #ff6ae0aa}'+c+'.grd{border-color:#9ad8ff}'+
        c+'.ko::after{content:"K.O.";display:grid;place-items:center;font:900 20px Cinzel,serif;color:#fff;text-shadow:0 2px 4px #000;background:none;animation:none}'}
    s+='@keyframes gzp{0%,100%{opacity:.15}50%{opacity:.75}}'+
      '@keyframes gzt{0%,100%{opacity:1}45%{opacity:.35}55%{opacity:.35}}'+
      '@keyframes gzb{0%,100%{opacity:.12}8%{opacity:.95}18%{opacity:.3}27%{opacity:.75}40%{opacity:.14}}'+
      '@media(prefers-reduced-motion:reduce){.gz::before,.gz::after{animation:none!important}}';
    let el=document.getElementById('glzCss');if(!el){el=document.createElement('style');el.id='glzCss';document.head.appendChild(el)}el.textContent=s}
  function countE(){let n=0;for(const S of RIMC.values())for(let j=0;j<S.length;j++)if(S[j])n++;return n}
  const stats=()=>({cache:RIMC.size,entries:countE(),lim:CFG.lim,build:ST.build,hit:ST.hit,front:ST.front,under:ST.under,plans:SGLZ.size()});
  return{CFG,RIMC,back,front,under,warm,get,tag,css,stats,flush:()=>RIMC.clear(),set on(v){on=!!v},get on(){return on}}})();
if(typeof document!=='undefined')SGLFX.css();
