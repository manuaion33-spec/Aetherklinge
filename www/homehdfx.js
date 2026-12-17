/* homehdfx.js · Großer HD-Homescreen (CLAUDE.md §100): Zeichnen. Daten und Regeln in homehd.js (HHD).
   Alles Schwere (Landschaft, Ätherzitadelle, Himmelskörper, Brüstung, Podest, Vignette) wird einmal in eine feste Leinwand vorgezeichnet,
   im Bild laufen nur die Lebensschichten nach HHD.Q (Hoch) als Pfade, glow und star4. Ändert keinen Spielzustand, kein Math.random. */
const HHDFX=(()=>{
  /* Eine einzige, feste Leinwand zum Vorzeichnen (kein Cache, keine Map): Größe wird an Ort und Stelle über width/height geändert,
     gedeckelt durch HHD.CFG.memMax (3 MB), vor jedem Kampf über drop() auf 1×1 gesetzt. Deshalb wie der Blitz-Pool (§34) nicht in guard.js.
     Das Startbild füllt BGC nicht mehr (dort bis 6 × ≈2,3 MB): unterm Strich sinkt der Speicher. */
  let B=null,BG=null;
  const S={W:-1,H:-1,bd:-1,el:'',ri:-1,q:-1,tod:-1,T:-1,B:-1,x0:-1,x1:-1,px:-1,s:-1,hel:'',ok:-1,rm:-1};   /* Signatur (rm: reduzierte Bewegung backt die Lebensschichten mit) */
  const ST={bakes:0,ms:0,bytes:0,live:0,ops:0,frames:0,drops:0,el:'',q:-1};
  const WIN=new Float32Array(24*4);let NW=0;          /* x,y,w,h der ersten 24 Fenster (nur Hoch) */
  const GLI=new Float32Array(4);let NG=0;            /* zwei höchste Turmspitzen */
  const BAN=new Float32Array(2*4);let NB=0;          /* je Banner x,y,w,L (CSS-Einheiten) */
  const ISL=new Float32Array(2*3);let NI=0;          /* je Insel x,y,w */
  const G={T:0,yH:0,yT:0,Sh:1,cx:0,ra:1};                 /* Bühnen-Geometrie des letzten Vorzeichnens */
  const GEO=HHD.GEO,ELK=Object.keys(HHD.EL),PI=Math.PI,PI2=Math.PI*2;
  /* Dachhöhen in Turmbreiten (für Höhenbegrenzung und Spitzenglanz) */
  const RH=Object.freeze({spike:1.6,dome:1,leaf:1.2,rod:2.4,halo:1,gothic:2.4,ice:1.8,step:.9,clock:1,crystal:1.75,bulb:1.45});
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  /* Helligkeit 0…1 einer #rrggbb-Farbe (nur beim Vorzeichnen) */
  const lum=h=>{const n=parseInt(h.slice(1,7),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255};
  /* feste Tabellen für die Bild-Schleife (einmal beim Laden): Banner-Gewicht je Zeile, Zeilenhöhe, Wappen-Zeile; Winkel für Zahnrad, Sonne, Flocke */
  const BWT=new Float32Array(8),BY=new Float32Array(8),BD=new Float32Array(8),GC=new Float32Array(8),GS=new Float32Array(8),FC=new Float32Array(6),FS=new Float32Array(6);
  for(let j=0;j<8;j++){BWT[j]=Math.pow(j/7,1.2)*GEO.ban.sway;BY[j]=j/7;GC[j]=Math.cos(j*.7854);GS[j]=Math.sin(j*.7854)}
  for(let i=0;i<3;i++){FC[i]=Math.cos(i*1.0472);FS[i]=Math.sin(i*1.0472);FC[i+3]=Math.cos(i*1.0472+.8);FS[i+3]=Math.sin(i*1.0472+.8)}
  const WSP=new Float64Array(24),WPH=new Float64Array(24),STP=new Float64Array(48);   /* Fenster: Takt und Phase (fest); Sterne: Lage (beim Vorzeichnen) */
  for(let i=0;i<24;i++){WSP[i]=.7+(i*.37)%1.6;WPH[i]=1.9*i}
  const BCJ=GEO.ban.crest*7,BCW=Math.pow(GEO.ban.crest,1.2)*GEO.ban.sway;
  function init(){if(B)return;B=document.createElement('canvas');B.width=B.height=1;BG=B.getContext('2d')}

  /* vergleicht ohne Zuteilung und überschreibt S; true = neu vorzeichnen */
  function need(M,W,H,q,el,ri){const bd=HHD.bakeD(window.devicePixelRatio||1,q,W,H),T=Math.round(M.T),Bb=Math.round(M.B),x0=Math.round(M.x0),x1=Math.round(M.x1),
      px=Math.round(M.px),s=Math.round(M.s*100),ok=M.ok?1:0,rm=M.rm?1:0,tod=M.tod|0,hel=M.hel||'';
    if(S.W===W&&S.H===H&&S.bd===bd&&S.el===el&&S.ri===ri&&S.q===q&&S.tod===tod&&S.T===T&&S.B===Bb&&S.x0===x0&&S.x1===x1&&S.px===px&&S.s===s&&S.hel===hel&&S.ok===ok&&S.rm===rm)return false;
    S.W=W;S.H=H;S.bd=bd;S.el=el;S.ri=ri;S.q=q;S.tod=tod;S.T=T;S.B=Bb;S.x0=x0;S.x1=x1;S.px=px;S.s=s;S.hel=hel;S.ok=ok;S.rm=rm;return true}
  function drop(){if(!B)return;B.width=B.height=1;S.W=-1;ST.bytes=4;ST.drops++}
  function flush(){S.W=-1}

  /* ---------- Vorzeichnen (nur hier: Verläufe, Listen, rng, paintScene, range, lg) ---------- */
  function celDraw(g,P,MT,C,x,y,r,T,Sh,W){
    switch(P.cel){
      case 'eclipse':{glow(g,x,y,r*5,P.celC,.5);g.save();g.globalCompositeOperation='lighter';g.strokeStyle=hexA(P.celC,.3);g.lineWidth=1;
        for(let k=0;k<16;k++){const a=k*PI/8+.1,l=r*(1.5+.6*((k*7)%3));g.beginPath();g.moveTo(x+Math.cos(a)*r*1.08,y+Math.sin(a)*r*1.08);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}g.restore();
        g.fillStyle='#0a0204';ell(g,x,y,r,r);g.strokeStyle=P.celC;g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,PI2);g.stroke();
        g.strokeStyle=hexA('#ffffff',.7);g.lineWidth=.8;g.beginPath();g.arc(x,y,r-1.2,-2.3,-.7);g.stroke();
        g.fillStyle=hexA('#2e1a1a',.5);for(let k=0;k<3;k++)ell(g,x-r*(.6+k*1.3),y+r*(1.5+k*.9),r*(1.5+k*.5),r*(.42+k*.1),-.32);break}
      case 'sun':{glow(g,x,y,r*6,P.celC,.6);glow(g,x,y,r*2.2,'#ffffff',.55);g.save();g.globalCompositeOperation='lighter';g.fillStyle=hexA('#ffffff',.35);
        for(let k=0;k<4;k++){const a=k*PI/2+PI/4,l=r*(k%2?3.2:4.2);g.beginPath();g.moveTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.lineTo(x+Math.cos(a+PI/2)*r*.12,y+Math.sin(a+PI/2)*r*.12);g.lineTo(x-Math.cos(a)*l,y-Math.sin(a)*l);g.lineTo(x-Math.cos(a+PI/2)*r*.12,y-Math.sin(a+PI/2)*r*.12);g.closePath();g.fill()}g.restore();
        g.fillStyle='#fffef4';ell(g,x,y,r,r);break}
      case 'canopy':{glow(g,x,y,r*6,P.celC,.6);g.fillStyle='#fffef4';ell(g,x,y,r,r);
        const yy=T+Sh*.02,cr=Math.max(4,Sh*.03);g.strokeStyle=hexA('#123418',.8);g.lineWidth=1.2;
        for(let k=0;k<9;k++){const vx=W*(k+.3)/9,vl=Sh*(.08+.07*((k*5)%3));g.beginPath();g.moveTo(vx,yy);g.quadraticCurveTo(vx+4,yy+vl*.5,vx+1,yy+vl);g.stroke()}
        for(let k=0;k<9;k++){const bx=W*(k+.5)/9+((k*13)%7-3)*2,by=yy+((k*11)%5)*1.2;g.fillStyle=hexA('#123418',.85);ell(g,bx,by,cr*1.4,cr);ell(g,bx-cr,by+cr*.5,cr,cr*.8);ell(g,bx+cr,by+cr*.4,cr,cr*.8);
          g.fillStyle=hexA('#3d6e52',.55);ell(g,bx-cr*.4,by-cr*.35,cr*.6,cr*.4)}break}
      case 'storm':{for(let k=0;k<9;k++){const cx=W*(k+.5)/9+((k*17)%9-4)*3,cy=T+Sh*.25*((k*37)%9)/8,rx=W*(.1+.03*(k%3)),ry=Sh*(.035+.01*(k%2));
          g.fillStyle=hexA('#3a3f78',.8);ell(g,cx,cy,rx,ry);g.fillStyle=hexA('#262a52',.6);ell(g,cx+rx*.2,cy+ry*.3,rx*.8,ry*.6);
          g.strokeStyle=hexA('#b8c0ff',.35);g.lineWidth=1;g.beginPath();g.ellipse(cx,cy,rx,ry,0,.15,PI-.15);g.stroke()}break}
      case 'halo':{g.save();g.globalCompositeOperation='lighter';g.fillStyle=hexA('#ffffff',.25);
        for(let k=0;k<8;k++){const a=k*PI/4+PI/8,l=r*4.2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a-.07)*l,y+Math.sin(a-.07)*l);g.lineTo(x+Math.cos(a+.07)*l,y+Math.sin(a+.07)*l);g.closePath();g.fill()}g.restore();
        glow(g,x,y,r*7,'#ffffff',.7);g.fillStyle=P.celC;ell(g,x,y,r,r);
        g.strokeStyle=MT[1];g.lineWidth=1.5;g.beginPath();g.ellipse(x,y,r*1.9,r*.5,-.12,0,PI2);g.stroke();g.strokeStyle=hexA(MT[0],.7);g.lineWidth=.7;g.beginPath();g.ellipse(x,y,r*1.9,r*.5,-.12,PI+.4,PI2-.4);g.stroke();break}
      case 'moon':{const R=r*1.15;glow(g,x,y,R*3.4,P.celC,.32);g.fillStyle=lg(g,x-R,y-R,x+R,y+R,['#ffffff',P.celC]);ell(g,x,y,R,R);
        g.fillStyle='#00000020';ell(g,x-R*.3,y-R*.2,R*.22,R*.22);ell(g,x+R*.35,y+R*.25,R*.16,R*.16);ell(g,x+R*.1,y-R*.45,R*.1,R*.1);
        g.strokeStyle=hexA('#ffffff',.5);g.lineWidth=.8;g.beginPath();g.arc(x,y,R-.6,-2.6,-1);g.stroke();break}
      case 'aurora':{g.save();g.globalAlpha=.6;glow(g,x,y,r*.7*5,P.celC,.6);g.fillStyle='#fffef4';ell(g,x,y,r*.7,r*.7);g.restore();
        g.save();g.globalCompositeOperation='lighter';
        for(let b=0;b<3;b++){const col=HHD.AUR[b],y0=T+Sh*(.05+.07*b),hh=Sh*.07;g.beginPath();
          for(let k=0;k<=12;k++){const xx=W*k/12,yy=y0+Math.sin(k*.9+b*1.7)*Sh*.025;k?g.lineTo(xx,yy):g.moveTo(xx,yy)}
          for(let k=12;k>=0;k--){const xx=W*k/12,yy=y0+hh+Math.sin(k*.7+b)*Sh*.03;g.lineTo(xx,yy)}g.closePath();
          g.fillStyle=lg(g,0,y0,0,y0+hh+Sh*.03,[hexA(col,0),hexA(col,.12),hexA(col,.02)]);g.fill();
          g.strokeStyle=hexA(col,.07);g.lineWidth=1;g.beginPath();for(let k=0;k<30;k++){const xx=W*(k+.5)/30,yy=y0+Math.sin(xx/W*12*.9+b*1.7)*Sh*.025;g.moveTo(xx,yy+hh*.15);g.lineTo(xx,yy+hh*(.7+.3*((k*7)%3)/2))}g.stroke()}
        g.restore();break}
      case 'dust':{g.globalAlpha=.7;glow(g,x,y,r*4,P.celC,.5);g.fillStyle=P.celC;ell(g,x,y,r*1.6,r*1.6);g.globalAlpha=1;
        g.fillStyle=hexA(P.mote,.15);for(let k=0;k<3;k++)ell(g,W*(.3+.25*k),y+r*(.4+.5*k),W*.45,Math.max(2,Sh*.018));break}
      case 'clock':{glow(g,x,y,r*3,P.celC,.35);g.fillStyle=hexA(P.celC,.12);ell(g,x,y,r,r);g.strokeStyle=P.celC;g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,PI2);g.stroke();
        g.lineWidth=1;g.beginPath();for(let k=0;k<12;k++){const a=k*PI/6,i0=k%3?.85:.72;g.moveTo(x+Math.cos(a)*r*i0,y+Math.sin(a)*r*i0);g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.stroke();
        g.lineWidth=1.6;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(-PI/2-PI/3*2)*r*.5,y+Math.sin(-PI/2-PI/3*2)*r*.5);g.moveTo(x,y);g.lineTo(x+Math.cos(-PI/2+PI/3)*r*.75,y+Math.sin(-PI/2+PI/3)*r*.75);g.stroke();g.lineCap='butt';
        g.fillStyle=MT[1];ell(g,x,y,1.8,1.8);break}
      case 'twin':{const rx=W*.64,ry=T+Sh*.2,rh=Sh*.35;glow(g,rx,ry,rh*.45,'#ff5fc8',.4);glow(g,rx,ry-rh*.25,rh*.2,'#ffffff',.25);
        g.fillStyle='#ff5fc8';g.beginPath();g.moveTo(rx,ry-rh/2);g.lineTo(rx+2,ry);g.lineTo(rx,ry+rh/2);g.lineTo(rx-2,ry);g.closePath();g.fill();
        g.fillStyle='#ffffff';g.beginPath();g.moveTo(rx,ry-rh*.35);g.lineTo(rx+.7,ry);g.lineTo(rx,ry+rh*.35);g.lineTo(rx-.7,ry);g.closePath();g.fill();
        glow(g,x,y,r*3,P.celC,.32);g.fillStyle=lg(g,x-r,y-r,x+r,y+r,['#ffffff',P.celC]);ell(g,x,y,r,r);g.fillStyle='#00000018';ell(g,x+r*.3,y+r*.2,r*.2,r*.2);
        const x2=x+1.6*r,y2=y-.8*r,r2=r*.55;glow(g,x2,y2,r2*3,'#ff5fc8',.3);g.fillStyle=lg(g,x2-r2,y2-r2,x2+r2,y2+r2,['#ffe0f8','#c040c8']);ell(g,x2,y2,r2,r2);break}
      case 'sick':{glow(g,x,y,r*4,'#a8d02a',.35);g.fillStyle='#eeffa6';ell(g,x,y,r,r);g.strokeStyle=hexA('#6a7a30',.5);g.lineWidth=Math.max(1.2,r*.18);g.lineCap='round';
        for(let k=0;k<2;k++){const yy=y-r*.25+k*r*.55;g.beginPath();g.moveTo(x-r*1.6,yy);g.bezierCurveTo(x-r*.6,yy-r*.35,x+r*.3,yy+r*.35,x+r*1.7,yy-r*.1);g.stroke()}g.lineCap='butt';break}}}

  function roofDraw(g,P,MT,kind,x,yt,tw,tips){const rc=P.roofC,lt=mixHex(rc,'#ffffff',.3),dk=mixHex(rc,'#000000',.45),ol=mixHex(P.cit,'#000000',.5);
    const fillR=()=>{g.fillStyle=lg(g,x-tw*.7,0,x+tw*.7,0,[lt,rc,dk]);g.fill();g.strokeStyle=ol;g.lineWidth=.8;g.stroke()};
    let tip=yt-tw;
    switch(kind){
      case 'spike':{g.beginPath();g.moveTo(x-.6*tw,yt);g.lineTo(x,yt-1.6*tw);g.lineTo(x+.6*tw,yt);g.closePath();fillR();
        for(const d of[-1,1]){g.beginPath();g.moveTo(x+d*.6*tw,yt);g.lineTo(x+d*.82*tw,yt-.55*tw);g.lineTo(x+d*.38*tw,yt-.2*tw);g.closePath();fillR()}
        g.strokeStyle=hexA(P.win,.55);g.lineWidth=.8;g.beginPath();g.moveTo(x,yt-1.45*tw);g.lineTo(x-.06*tw,yt-.8*tw);g.lineTo(x+.04*tw,yt-.2*tw);g.stroke();tip=yt-1.6*tw;break}
      case 'dome':{g.beginPath();g.ellipse(x,yt,.55*tw,.5*tw,0,PI,PI2);g.closePath();fillR();g.strokeStyle=hexA('#ffffff',.45);g.lineWidth=.8;g.beginPath();g.ellipse(x,yt,.42*tw,.38*tw,0,PI+.5,PI+1.3);g.stroke();
        g.strokeStyle=MT[1];g.lineWidth=1;g.beginPath();g.moveTo(x,yt-.5*tw);g.lineTo(x,yt-tw);g.stroke();g.fillStyle=MT[0];ell(g,x,yt-.62*tw,1.3,1.3);tip=yt-tw;break}
      case 'leaf':{g.beginPath();g.moveTo(x-.55*tw,yt);g.quadraticCurveTo(x-.5*tw,yt-.7*tw,x,yt-1.2*tw);g.quadraticCurveTo(x+.5*tw,yt-.7*tw,x+.55*tw,yt);g.closePath();fillR();
        g.strokeStyle='#4a7a32';g.lineWidth=1;for(const d of[-1,1]){g.beginPath();g.moveTo(x+d*.5*tw,yt);g.quadraticCurveTo(x+d*.1*tw,yt-.4*tw,x+d*.3*tw,yt-.75*tw);g.stroke();g.fillStyle='#86bc58';ell(g,x+d*.3*tw,yt-.75*tw,1.6,1,d*.6)}tip=yt-1.2*tw;break}
      case 'rod':{g.beginPath();g.moveTo(x-.15*tw,yt);g.lineTo(x,yt-2.4*tw);g.lineTo(x+.15*tw,yt);g.closePath();fillR();g.strokeStyle=MT[1];g.lineWidth=1.2;g.beginPath();g.ellipse(x,yt-1.44*tw,.3*tw,.08*tw,0,0,PI2);g.stroke();
        g.strokeStyle=hexA(P.win,.75);g.lineWidth=.8;g.beginPath();g.moveTo(x,yt-2.4*tw);g.lineTo(x,yt-2.75*tw);g.stroke();tip=yt-2.6*tw;break}
      case 'halo':{g.beginPath();g.ellipse(x,yt,.55*tw,.55*tw,0,PI,PI2);g.closePath();fillR();glow(g,x,yt-.75*tw,tw*.7,MT[0],.35);
        g.strokeStyle=MT[1];g.lineWidth=1.2;g.beginPath();g.ellipse(x,yt-.78*tw,.7*tw,.18*tw,0,0,PI2);g.stroke();tip=yt-.96*tw;break}
      case 'gothic':{for(const d of[-1,1]){g.beginPath();g.moveTo(x+d*.52*tw,yt);g.lineTo(x+d*.4*tw,yt-1.2*tw);g.lineTo(x+d*.28*tw,yt);g.closePath();fillR()}
        g.beginPath();g.moveTo(x-.36*tw,yt);g.lineTo(x,yt-2.4*tw);g.lineTo(x+.36*tw,yt);g.closePath();fillR();
        g.strokeStyle=hexA(P.win,.5);g.lineWidth=.7;g.beginPath();for(let k=1;k<4;k++){const yy=yt-k*.55*tw,w=.36*tw*(1-k*.55/2.4);g.moveTo(x-w,yy);g.lineTo(x-w-.12*tw,yy-.1*tw);g.moveTo(x+w,yy);g.lineTo(x+w+.12*tw,yy-.1*tw)}g.stroke();tip=yt-2.4*tw;break}
      case 'ice':{g.beginPath();g.moveTo(x,yt-1.8*tw);g.lineTo(x+.3*tw,yt-.9*tw);g.lineTo(x,yt);g.lineTo(x-.3*tw,yt-.9*tw);g.closePath();g.fillStyle=rc;g.fill();g.strokeStyle=ol;g.lineWidth=.8;g.stroke();
        g.beginPath();g.moveTo(x,yt-1.8*tw);g.lineTo(x-.3*tw,yt-.9*tw);g.lineTo(x,yt);g.closePath();g.fillStyle=mixHex(rc,'#ffffff',.4);g.fill();
        g.strokeStyle=hexA('#ffffff',.8);g.lineWidth=.7;g.beginPath();g.moveTo(x,yt-1.75*tw);g.lineTo(x,yt-.1*tw);g.stroke();tip=yt-1.8*tw;break}
      case 'step':{let yy=yt;for(const f of[1,.7,.4]){g.beginPath();g.rect(x-.5*f*tw,yy-.3*tw,f*tw,.3*tw);fillR();g.fillStyle=hexA(MT[1],.6);g.fillRect(x-.5*f*tw,yy-.3*tw,f*tw,Math.max(.6,tw*.04));yy-=.3*tw}tip=yy;break}
      case 'clock':{g.beginPath();g.moveTo(x-.55*tw,yt);g.lineTo(x,yt-tw);g.lineTo(x+.55*tw,yt);g.closePath();fillR();
        g.fillStyle=hexA(P.win,.85);ell(g,x,yt+.4*tw,.3*tw,.3*tw);g.strokeStyle=MT[1];g.lineWidth=.9;g.beginPath();g.arc(x,yt+.4*tw,.3*tw,0,PI2);g.stroke();
        g.strokeStyle=ol;g.lineWidth=.8;g.beginPath();g.moveTo(x,yt+.4*tw);g.lineTo(x,yt+.2*tw);g.moveTo(x,yt+.4*tw);g.lineTo(x+.16*tw,yt+.46*tw);g.stroke();tip=yt-tw;break}
      case 'crystal':{g.fillStyle=mixHex(P.cit,'#000000',.2);g.fillRect(x-.4*tw,yt-.08*tw,.8*tw,.08*tw);const yb=yt-.15*tw,yh=yb-1.4*tw;glow(g,x,(yb+yh)/2,tw*1.1,P.cry,.35);
        g.beginPath();g.moveTo(x,yh);g.lineTo(x+.28*tw,yb-.55*tw);g.lineTo(x,yb);g.lineTo(x-.28*tw,yb-.55*tw);g.closePath();g.fillStyle=lg(g,x-.3*tw,0,x+.3*tw,0,[mixHex(P.cry,'#ffffff',.5),P.cry,mixHex(P.cry,'#000000',.35)]);g.fill();
        g.strokeStyle=hexA('#ffffff',.7);g.lineWidth=.6;g.beginPath();g.moveTo(x,yh);g.lineTo(x,yb);g.stroke();tip=yh;break}
      case 'bulb':{g.beginPath();g.moveTo(x-.35*tw,yt);g.bezierCurveTo(x-.7*tw,yt-.4*tw,x-.2*tw,yt-.7*tw,x,yt-1.1*tw);g.bezierCurveTo(x+.2*tw,yt-.7*tw,x+.7*tw,yt-.4*tw,x+.35*tw,yt);g.closePath();fillR();
        g.fillStyle=P.cry;g.beginPath();g.moveTo(x,yt-1.45*tw);g.quadraticCurveTo(x+.12*tw,yt-1.22*tw,x,yt-1.15*tw);g.quadraticCurveTo(x-.12*tw,yt-1.22*tw,x,yt-1.45*tw);g.fill();tip=yt-1.45*tw;break}}
    tips.push(x,tip);return tip}

  function bake(M,W,H,q,el,ri){init();const t0=performance.now(),bd=S.bd;
    B.width=Math.max(1,Math.ceil(W*bd));B.height=Math.max(1,Math.ceil(H*bd));ST.bytes=HHD.bytes(W,H,bd);NW=0;NB=0;NI=0;NG=0;
    if(!(W>=2&&H>=2)){ST.bakes++;return}
    const g=BG;g.setTransform(bd,0,0,bd,0,0);g.lineJoin='round';g.lineCap='butt';g.globalAlpha=1;g.globalCompositeOperation='source-over';
    const ek=HHD.EL[el]?el:'hain',P=HHD.EL[ek],I=HHD.IX[ek],MT=HHD.METAL[P.metal],C=SCN[el]||SCN.hain,LV=HHD.live(q,M.rm),Lq=HHD.layers(LV?q:Math.max(1,q)),tod=M.tod|0;
    const T=M.T,Bt=M.B,Sh=Math.max(1,Bt-T),x0=M.x0,x1=M.x1,cx=(x0+x1)/2,yH=T+Sh*GEO.hor,lite=Sh<GEO.lite,s=M.s;
    const R=rng(ri*977+Math.max(0,ELK.indexOf(ek))*31+11),sn=v=>Math.round(v*bd)/bd;
    /* 1. Landschaft, in die Bühne verschoben */
    const oy=clamp(yH-H*.43,-H*GEO.shiftMax,H*GEO.shiftMax);
    g.fillStyle=C.sky[0];g.fillRect(0,0,W,Math.max(0,oy)+1);
    g.save();g.translate(0,oy);const m=paintScene(g,el,ri,W,H)||{};g.restore();
    if(oy<0){g.fillStyle=P.floor[1];g.fillRect(0,H+oy-1,W,-oy+1)}
    if(m.rocks)for(const r of m.rocks)island(g,r.x,r.y+oy,r.s,C);
    /* 2. Tageszeit */
    const TN=HHD.TINT[tod];if(TN){g.fillStyle=hexA(TN[0],TN[1]*(P.night?.3:1));g.fillRect(0,0,W,H)}
    /* 3. Sterne */
    if(tod===3){for(let i=0;i<24;i++){STP[i*2]=(i*97.3)%W;STP[i*2+1]=(i*41.7)%Math.max(20,yH)}g.fillStyle='#ffffff';g.globalAlpha=.5;for(let i=LV?Lq.stars:0;i<40;i++)ell(g,(i*97.3)%W,(i*41.7)%Math.max(20,yH),1.2,1.2);g.globalAlpha=1}
    /* 3b. Helle Ebenen (Licht, Frost, Flut, Hain …) gedämpft: Himmel und Ferne bekommen einen kühlen, tiefen Schleier,
       damit Zitadelle, Banner und Held Kontrast haben und die Ätherbänder nicht ausbleichen. bl = Helligkeit der Szene (0…1). */
    const bl=(lum(C.sky[1])+lum(C.gr[0])+lum(C.fog))/3*(tod===3?.55:tod===2?.85:1),gr=clamp((bl-.58)*1.15,0,.34),gcol=mixHex(C.mid,'#120c2a',.55);
    G.ra=clamp(1.55-1.1*bl,.42,1);
    if(gr>0){g.fillStyle=lg(g,0,T-8,0,Bt,[hexA(gcol,gr),hexA(gcol,gr*.45),hexA(gcol,gr*.7)]);g.fillRect(0,0,W,H)}
    /* 4. Himmelskörper (nur wenn Sonne/Mond der Landschaft unter der Kopfzeile liegt) */
    let lx=m.sun?m.sun.x:W*.8;
    if(m.sun&&m.sun.y+oy<T-GEO.cel.hide){const r=clamp(Sh*GEO.cel.r,GEO.cel.rMin,GEO.cel.rMax),x=Math.min(W*GEO.cel.x,x1-r-6),y=T+Sh*GEO.cel.y;celDraw(g,P,MT,C,x,y,r,T,Sh,W);lx=x}
    /* 5. Ätherzitadelle */
    const col0=mixHex(P.cit,C.fog,.35),lc=lum(col0),col=lc>.66?mixHex(col0,P.stone[1],clamp((lc-.66)*2.2,0,.58)):col0,cl=mixHex(col,C.hi,.25),cd=mixHex(col,'#000000',lc>.66?.46:.38),base=yH+2,kw=W*GEO.keep.w,kh=Math.max(10,Math.min(Sh*GEO.keep.h,yH-T-4)),lit=lx>=cx?1:-1,tips=[];
    const rh=k=>RH[k]||1,top=T+4;
    /* Äther-Gegenlicht hinter der Zitadelle (dunkle Ebenen kräftiger, helle kaum) */
    {const ga=clamp(.42-.38*bl,.06,.34);glow(g,cx,base-kh*.55,Math.max(kw*2.4,Sh*.42),P.cry,ga);glow(g,cx,base-kh*.2,kw*1.4,P.win,ga*.6)}
    const body=(x,yt,w)=>{const h=base-yt;g.fillStyle=lg(g,x-w/2,0,x+w/2,0,lit>0?[cd,col,cl]:[cl,col,cd]);g.fillRect(sn(x-w/2),sn(yt),w,h);
      g.fillStyle=cd;g.beginPath();g.moveTo(x-w*.62,base);g.lineTo(x-w/2,base-Math.min(h*.18,w*.5));g.lineTo(x+w/2,base-Math.min(h*.18,w*.5));g.lineTo(x+w*.62,base);g.closePath();g.fill();
      if(w>=8){g.strokeStyle=hexA(cd,.45);g.lineWidth=.6;const st=Math.max(4,w*.32);g.beginPath();for(let y=yt+st;y<base-2;y+=st){g.moveTo(x-w/2,sn(y));g.lineTo(x+w/2,sn(y))}g.stroke()}
      g.strokeStyle=hexA(cd,.7);g.lineWidth=.8;g.strokeRect(sn(x-w/2),sn(yt),w,h);g.fillStyle=hexA(C.hi,.22);const rw=Math.max(1,w*.1);g.fillRect(lit>0?x+w/2-rw:x-w/2,yt,rw,h);
      const ch=Math.max(1.5,w*.1);g.fillStyle=cd;g.fillRect(x-w*.6,yt-ch,w*1.2,ch);g.fillStyle=hexA(MT[1],.6);g.fillRect(x-w*.6,yt-ch,w*1.2,Math.max(.6,ch*.3))};
    const win=(x,yt,w,tw,cols,rows)=>{const ww=Math.max(1.5,tw*.14),wh=Math.max(2.5,tw*.22),sx=tw*.3,sy=Sh*.07,a=HHD.WINA[tod]*.7;
      for(let r=0;r<rows;r++){const wy=yt+Math.max(3,tw*.35)+r*sy;if(wy+wh>base-wh*1.2)break;
        for(let c=0;c<cols;c++){const wx=x+(c-(cols-1)/2)*sx-ww/2;g.fillStyle=hexA(mixHex(cd,'#000000',.45),.75);g.fillRect(wx-.5,wy-.8,ww+1,wh+1.3);
          if(LV&&Lq.win&&NW<Lq.win){const o=NW*4;WIN[o]=wx;WIN[o+1]=wy;WIN[o+2]=ww;WIN[o+3]=wh;NW++;g.fillStyle=hexA(P.win,.25)}else g.fillStyle=hexA(P.win,a);
          g.fillRect(wx,wy,ww,wh)}}};
    const tower=(x,w,h)=>{const r=rh(P.roof);h=Math.max(Math.min(h,base-top-r*w),w*1.2);const yt=base-h;body(x,yt,w);win(x,yt,w,w,2,3);roofDraw(g,P,MT,P.roof,x,yt-Math.max(1.5,w*.1),w,tips)};
    const TW=[];for(let i=0;i<GEO.tow.length;i++){const d=GEO.tow[i];const h=kh*d.h*(.9+.2*R());if(i>=2&&(lite||ri%2===1))continue;TW.push([cx+W*d.x,W*d.w,h,i])}
    for(const t of TW)if(t[3]>=2)tower(t[0],t[1],t[2]);
    if(ri%2===1){const xa=cx+W*GEO.tow[0].x,xb=cx+W*GEO.tow[1].x,yb=yH-kh*GEO.bridge.y,th=Math.max(2,Sh*GEO.bridge.th);
      g.beginPath();g.moveTo(xa,yb-th);g.lineTo(xb,yb-th);g.lineTo(xb,yb+th*1.8);g.quadraticCurveTo((xa+xb)/2,yb-th*.4,xa,yb+th*1.8);g.closePath();g.fillStyle=lg(g,0,yb-th,0,yb+th*1.8,[cl,cd]);g.fill();
      g.fillStyle=hexA(MT[1],.6);g.fillRect(xa,yb-th-1,xb-xa,1);g.fillStyle=hexA(P.win,HHD.WINA[tod]);for(let k=0;k<5;k++)ell(g,xa+(xb-xa)*(k+.5)/5,yb-th*.45,Math.max(.8,th*.18),Math.max(.8,th*.18))}
    for(const t of TW)if(t[3]<2)tower(t[0],t[1],t[2]);
    {const rw=kw*.42,r=rh(P.roof),hb=Math.max(kh*.55,Math.min(kh-r*rw,base-top-r*rw-kw*.12)),yt=base-hb;body(cx,yt,kw);
      const mw=Math.max(2,kw/9);g.fillStyle=col;for(let k=0;k<5;k++)g.fillRect(cx-kw*.6+k*(kw*1.2-mw)/4,yt-Math.max(1.5,kw*.1)-mw*.8,mw,mw*.8);
      const ah=Math.min(hb*.32,kw*.42),aw=kw*.28;g.fillStyle=hexA('#000000',.55);g.beginPath();g.moveTo(cx-aw/2,base);g.lineTo(cx-aw/2,base-ah+aw/2);g.arc(cx,base-ah+aw/2,aw/2,PI,PI2);g.lineTo(cx+aw/2,base);g.closePath();g.fill();
      g.fillStyle=hexA(P.win,.3+.4*HHD.WINA[tod]);g.beginPath();g.moveTo(cx-aw*.35,base);g.lineTo(cx-aw*.35,base-ah+aw/2);g.arc(cx,base-ah+aw/2,aw*.35,PI,PI2);g.lineTo(cx+aw*.35,base);g.closePath();g.fill();
      win(cx,yt,kw,kw,3,4);
      if(kw>=26)for(const d of[-1,1]){const tw2=kw*.16,tx=cx+d*kw*.44,ty=yt-Math.max(1.5,kw*.1)-kw*.12;g.fillStyle=lg(g,tx-tw2/2,0,tx+tw2/2,0,lit>0?[cd,col,cl]:[cl,col,cd]);g.fillRect(tx-tw2/2,ty,tw2,kw*.14);roofDraw(g,P,MT,P.roof,tx,ty,tw2*.9,tips)}
      roofDraw(g,P,MT,P.roof,cx,yt-Math.max(1.5,kw*.1)-mw*.8,rw,tips)}
    {const tp=[];for(let i=0;i<tips.length;i+=2)tp.push([tips[i],tips[i+1]]);tp.sort((a,b)=>a[1]-b[1]);NG=Math.min(2,tp.length);for(let i=0;i<NG;i++){GLI[i*2]=tp[i][0];GLI[i*2+1]=tp[i][1]}}
    g.fillStyle=lg(g,0,yH-Sh*.12,0,base+3,[hexA(C.fog,0),hexA(C.fog,.32)]);g.fillRect(0,yH-Sh*.12,W,Sh*.12+5);
    /* 5b. Prachtweg vom Tor zum Podest: Steinbahn, Läufer in Bannerfarbe, Goldkanten, Fugen in Fluchtlinie, Runenpunkte.
       Führt den Blick vom Tor zum Helden und füllt den Boden hoher Bühnen. */
    if(M.ok){const ya=base,yb=M.y+9*s,dy=yb-ya;
      if(dy>24){const ha=Math.max(4,kw*.17),hb=54*s,xa=cx,xb=M.px,X=(f,d)=>xa+(xb-xa)*f+d*(ha+(hb-ha)*f),Y=f=>ya+dy*f;
        const quad=(k,f0,f1)=>{g.beginPath();g.moveTo(X(f0,-k),Y(f0));g.lineTo(X(f0,k),Y(f0));g.lineTo(X(f1,k),Y(f1));g.lineTo(X(f1,-k),Y(f1));g.closePath()};
        const lr=lum(P.cloth),rc=lr>.75?mixHex(P.cloth,MT[2],.4):lr<.3?mixHex(P.cloth,P.rib,.32):P.cloth;
        quad(1,0,1);g.fillStyle=lg(g,0,ya,0,yb,[hexA(P.stone[0],.3),hexA(P.stone[0],.62),hexA(P.stone[0],.78)]);g.fill();
        quad(.56,0,1);g.fillStyle=lg(g,0,ya,0,yb,[hexA(rc,.55),hexA(rc,.9),hexA(rc,.95)]);g.fill();
        g.fillStyle=lg(g,0,ya,0,yb,[hexA('#ffffff',.08),hexA('#000000',.18)]);quad(.56,0,1);g.fill();
        g.lineWidth=1;g.strokeStyle=hexA(MT[1],.8);g.beginPath();for(const k of[-.56,.56]){g.moveTo(X(0,k),ya);g.lineTo(X(1,k),yb)}g.stroke();
        g.strokeStyle=hexA(MT[2],.4);g.beginPath();for(const k of[-1,1]){g.moveTo(X(0,k),ya);g.lineTo(X(1,k),yb)}g.stroke();
        g.strokeStyle=hexA(P.stone[1],.35);g.beginPath();for(let i=1;i<9;i++){const f=Math.pow(i/9,1.6);g.moveTo(X(f,-1),Y(f));g.lineTo(X(f,-.6),Y(f));g.moveTo(X(f,.6),Y(f));g.lineTo(X(f,1),Y(f))}g.stroke();
        g.fillStyle=hexA(MT[1],.5);for(let i=1;i<7;i++){const f=Math.pow(i/7,1.4),w=(ha+(hb-ha)*f)*.09;g.beginPath();g.moveTo(X(f,0),Y(f)-w*.6);g.lineTo(X(f,0)+w,Y(f));g.lineTo(X(f,0),Y(f)+w*.6);g.lineTo(X(f,0)-w,Y(f));g.closePath();g.fill()}
        glow(g,cx,ya+2,ha*3,P.win,.22)}}
    /* 6. Schwebeinseln */
    /* Inseln weichen den Bannern aus (sonst hängt die Insel halb hinter dem Tuch) */
    const bwB=clamp(W*GEO.ban.w,GEO.ban.wMin,GEO.ban.wMax),hasB=W*.5-x0>=bwB+GEO.ban.room,bR=x0+GEO.ban.gap+bwB;
    ISL[2]=clamp(W*GEO.isl[0].w,GEO.islMin,GEO.islMax);ISL[0]=x0+(cx-x0)*GEO.isl[0].fx;if(hasB)ISL[0]=Math.max(ISL[0],bR+ISL[2]*.5+4);ISL[1]=T+Sh*GEO.isl[0].y;NI=1;
    if(!lite){ISL[5]=clamp(W*GEO.isl[1].w,GEO.islMin,GEO.islMax);ISL[3]=x1-(x1-cx)*GEO.isl[1].fx;if(hasB)ISL[3]=Math.min(ISL[3],W-bR-ISL[5]*.5-4);ISL[4]=T+Sh*GEO.isl[1].y;NI=2}
    if(!Lq.isl)for(let i=0;i<NI;i++)islDraw(g,P,I.isl,ISL[i*3],ISL[i*3+1],ISL[i*3+2],0);
    /* 7. Ätherband-Grundlinie (Mittel, Sparsam, reduzierte Bewegung) */
    if(!Lq.rib){g.save();g.lineCap='round';g.strokeStyle=hexA(el==='frost'?HHD.AUR[0]:P.rib,.12);g.lineWidth=Sh*.03;g.beginPath();
      for(let k=0;k<=13;k++){const xx=W*k/13,yy=T+Sh*.16+Math.sin(k*.75)*Sh*.05+Math.sin(k*.3)*Sh*.02;k?g.lineTo(xx,yy):g.moveTo(xx,yy)}g.stroke();g.restore()}
    /* 8. Banner */
    {const bw=clamp(W*GEO.ban.w,GEO.ban.wMin,GEO.ban.wMax);
      if(W*.5-x0>=bw+GEO.ban.room){const bx=x0+GEO.ban.gap,by0=T+Sh*GEO.ban.top,L=Math.min(Sh*GEO.ban.len,bw*4.4);   /* auf hohen Bühnen kein Vorhang */
        for(let j=0;j<2;j++){const X=j?W-bx-bw:bx;BAN[j*4]=X;BAN[j*4+1]=by0;BAN[j*4+2]=bw;BAN[j*4+3]=L;
          if(!Lq.ban)banDraw(g,P,I.glyph,el,X,by0,bw,L,0);
          g.strokeStyle=hexA('#000000',.5);g.lineWidth=3.2;g.beginPath();g.moveTo(X-3,by0);g.lineTo(X+bw+3,by0);g.stroke();
          g.strokeStyle=MT[1];g.lineWidth=2;g.beginPath();g.moveTo(X-3,by0);g.lineTo(X+bw+3,by0);g.stroke();
          g.strokeStyle=hexA(MT[2],.8);g.lineWidth=.6;g.beginPath();g.moveTo(X+bw*.2,by0);g.lineTo(X+bw/2,by0-Math.max(5,bw*.35));g.lineTo(X+bw*.8,by0);g.stroke();
          for(const kx of[X-3,X+bw+3]){g.fillStyle=MT[2];ell(g,kx,by0,2.5,2.5);g.fillStyle=MT[0];ell(g,kx-.7,by0-.7,1,1)}}
        NB=2}}
    /* 9. Terrasse und Brüstung */
    const yT=Bt-Math.max(GEO.bal.hMin,Sh*GEO.bal.h),E=ELEM[M.hel]||ELEM[ek];
    g.fillStyle=lg(g,0,yT,0,H,[P.floor[0],P.floor[1]]);g.fillRect(0,sn(yT),W,H-yT+1);
    g.strokeStyle=hexA(MT[2],.25);g.lineWidth=1;g.beginPath();const kp=(yT-yH)/Math.max(1,H-yH);
    for(let i=0;i<GEO.floor.lines;i++){const xb=W/2+(i-(GEO.floor.lines-1)/2)/((GEO.floor.lines-1)/2)*W*1.1;g.moveTo(W/2+(xb-W/2)*kp,yT);g.lineTo(xb,H)}
    for(let i=1;i<=GEO.floor.rows;i++){const y=sn(yT+(H-yT)*Math.pow(i/GEO.floor.rows,GEO.floor.pow));g.moveTo(0,y);g.lineTo(W,y)}g.stroke();
    if(M.ok)glow(g,M.px,M.y+10*s,95*s,E.c,.16);
    {const hp=Math.max(GEO.bal.postMin,Sh*GEO.bal.post),st=W/GEO.bal.n,gx0=M.ok?M.px-(60*s+GEO.bal.gap):-1e9,gx1=M.ok?M.px+(60*s+GEO.bal.gap):-1e9,yb=yT+2.5,yf=yb+hp;
      const seg=(y,h,c0)=>{g.fillStyle=c0;if(!M.ok){g.fillRect(0,y,W,h);return}if(gx0>0)g.fillRect(0,y,gx0,h);if(gx1<W)g.fillRect(gx1,y,W-gx1,h)};
      seg(yf,3,P.stone[1]);seg(yf,1,hexA(P.stone[0],.6));
      const bw2=Math.max(2.2,st*.36);for(let i=0;i<GEO.bal.n;i++){const x=(i+.5)*st;if(x>gx0-bw2&&x<gx1+bw2)continue;
        g.fillStyle=P.stone[1];g.fillRect(x-bw2*.3,yb,bw2*.6,hp);g.fillStyle=P.stone[0];ell(g,x,yb+hp*.62,bw2*.5,hp*.26);g.fillRect(x-bw2*.22,yb,bw2*.44,hp*.5);
        g.fillStyle=hexA(P.stone[1],.7);ell(g,x+bw2*.18,yb+hp*.66,bw2*.25,hp*.18);g.fillStyle=P.stone[1];g.fillRect(x-bw2*.5,yb,bw2,Math.max(1,hp*.1))}
      seg(yT,2.5,MT[1]);seg(yT,.8,MT[0]);seg(yT+2.5,.8,hexA('#000000',.45));
      if(M.ok){const pw=Math.max(5,st*.6);for(const px of[gx0,gx1]){if(px<0||px>W)continue;g.fillStyle=lg(g,px-pw/2,0,px+pw/2,0,[P.stone[0],P.stone[1]]);g.fillRect(px-pw/2,yT-2,pw,hp+7.5);
          g.fillStyle=MT[1];g.fillRect(px-pw*.6,yT-3.5,pw*1.2,2);ell(g,px,yT-5.5,pw*.32,pw*.32);g.fillStyle=MT[0];ell(g,px-pw*.1,yT-6,pw*.12,pw*.12)}}}
    /* 10. Podest */
    if(M.ok){const x=M.px,y=M.y,hl=ELEM[M.hel]||E;
      glow(g,x,y-60*s,100*s,hl.l,.24);
      const step=(yy,rx,ry,bh)=>{g.fillStyle=shade(P.stone[1],-.25);g.beginPath();g.ellipse(x,yy,rx,ry,0,0,PI);g.lineTo(x-rx,yy+bh);g.ellipse(x,yy+bh,rx,ry,0,PI,0,true);g.closePath();g.fill();
        g.beginPath();g.ellipse(x,yy,rx,ry,0,0,PI);g.lineTo(x-rx,yy+bh);g.ellipse(x,yy+bh,rx,ry,0,PI,0,true);g.closePath();g.fillStyle=lg(g,x-rx,0,x+rx,0,[hexA('#000000',.35),hexA('#ffffff',.06),hexA('#000000',.45)]);g.fill();
        g.fillStyle=lg(g,x,yy-ry,x,yy+ry,[P.stone[0],P.stone[1]]);ell(g,x,yy,rx,ry);
        g.strokeStyle=MT[1];g.lineWidth=1.2;g.beginPath();g.ellipse(x,yy,rx,ry,0,0,PI2);g.stroke();
        g.strokeStyle=hexA(MT[0],.6);g.lineWidth=1;g.beginPath();g.ellipse(x,yy,rx-1,ry-.6,0,PI+.25,PI2-.25);g.stroke()};
      step(y+9*s,60*s,14*s,7*s);step(y,46*s,11*s,9*s);
      g.fillStyle='#0006';ell(g,x,y,26*s,6*s);
      g.strokeStyle=hexA(hl.c,LV?.2:.55);g.lineWidth=1.2;g.beginPath();g.ellipse(x,y,36*s,8.6*s,0,0,PI2);g.stroke();
      g.fillStyle=hexA(hl.l,LV?.25:.6);for(let k=0;k<12;k++){const a=k*PI/6;ell(g,x+Math.cos(a)*36*s,y+Math.sin(a)*8.6*s,1.1*s,1.1*s)}}
    /* 11. Lesbarkeit */
    g.fillStyle=lg(g,0,0,0,T+12,['#05040c8c','#05040c00']);g.fillRect(0,0,W,T+12);
    if(x0>1){g.fillStyle=lg(g,0,0,x0,0,['#05040c4d','#05040c00']);g.fillRect(0,0,x0,H)}
    if(x1<W-1){g.fillStyle=lg(g,x1,0,W,0,['#05040c00','#05040c4d']);g.fillRect(x1,0,W-x1,H)}
    {const vy=T+Sh*GEO.vig.cy,v=g.createRadialGradient(W/2,vy,Math.min(W,2*Sh)*GEO.vig.r0,W/2,vy,Math.hypot(W,H)*GEO.vig.r1);v.addColorStop(0,'#00000000');v.addColorStop(1,hexA('#000000',GEO.vig.a));g.fillStyle=v;g.fillRect(0,0,W,H)}
    /* 12. Abschluss */
    G.T=T;G.yH=yH;G.yT=yT;G.Sh=Sh;G.cx=cx;ST.bakes++;ST.ms=performance.now()-t0;ST.el=el}

  /* BILD-SCHLEIFE: ab hier keine Zuteilung (§36), keine Verläufe, keine Texte, kein Zufall. Auch beim Vorzeichnen benutzt. */
  /* Gemeinsame Zeichner arbeiten in einem örtlichen Maßstab (translate/scale): die Koordinaten sind dann feste Zahlen statt je Bild neu
     berechneter Kommazahlen (weniger Zahlen-Verpackung in V8, gleiche Geometrie). Striche werden in Gerätegröße gezogen. */
  function islDraw(c,P,k,x,y,w,lv){const u=1/w;
    c.save();c.translate(x,y);c.scale(w,w);
    c.beginPath();c.moveTo(-.5,0);c.lineTo(.5,0);c.lineTo(.33,.2);c.lineTo(.13,.5);c.lineTo(-.05,.63);c.lineTo(-.22,.37);c.lineTo(-.4,.17);c.closePath();
    c.fillStyle=P.stone[1];c.fill();c.strokeStyle=hexA(P.stone[0],.5);c.lineWidth=u;c.stroke();
    c.fillStyle=hexA(P.stone[0],.22);c.beginPath();c.moveTo(-.5,0);c.lineTo(-.05,0);c.lineTo(-.12,.3);c.lineTo(-.05,.63);c.lineTo(-.22,.37);c.lineTo(-.4,.17);c.closePath();c.fill();
    c.fillStyle=hexA(P.cry,.9);
    c.beginPath();c.moveTo(-.15,.45);c.lineTo(-.12,.55);c.lineTo(-.15,.7);c.lineTo(-.18,.55);c.closePath();c.fill();
    c.beginPath();c.moveTo(.1,.42);c.lineTo(.125,.58);c.lineTo(.1,.8);c.lineTo(.075,.58);c.closePath();c.fill();
    if(lv){glow(c,-.15,.6,.25,P.cry,.35);glow(c,.1,.66,.25,P.cry,.35)}
    c.fillStyle=P.islC;ell(c,0,0,.5,.12);c.fillStyle=hexA('#ffffff',.18);ell(c,-.08,-.035,.28,.045);
    c.lineWidth=u;
    switch(k){
      case 0:c.strokeStyle='#ff6a1a';c.beginPath();c.moveTo(-.3,.08);c.lineTo(-.22,.2);c.lineTo(-.25,.3);c.moveTo(.05,.08);c.lineTo(0,.25);c.lineTo(.04,.4);c.moveTo(.25,.08);c.lineTo(.2,.18);c.stroke();break;
      case 1:c.strokeStyle=hexA('#ffffff',.5);c.beginPath();c.moveTo(.3,.05);c.lineTo(.31,1.2);c.moveTo(-.32,.05);c.lineTo(-.33,.9);c.stroke();break;
      case 2:c.fillStyle='#17592a';ell(c,-.18,-.08,.13,.11);ell(c,.05,-.12,.13,.12);ell(c,.24,-.06,.12,.1);
        c.fillStyle='#46c463';ell(c,-.2,-.12,.12,.1);ell(c,.03,-.16,.12,.11);ell(c,.22,-.1,.11,.09);break;
      case 3:c.fillStyle=P.stone[0];c.beginPath();c.moveTo(-.25,0);c.lineTo(-.12,-.4);c.lineTo(0,0);c.moveTo(.02,0);c.lineTo(.15,-.3);c.lineTo(.28,0);c.fill();break;
      case 4:c.fillStyle='#e8c46a';c.fillRect(-.2,-.3,.06,.3);c.fillRect(.14,-.3,.06,.3);c.fillRect(-.24,-.33,.48,.04);break;
      case 5:c.fillStyle=P.cry;c.beginPath();c.moveTo(-.2,0);c.lineTo(-.17,-.35);c.lineTo(-.14,0);c.moveTo(-.04,0);c.lineTo(0,-.5);c.lineTo(.04,0);c.moveTo(.14,0);c.lineTo(.18,-.28);c.lineTo(.22,0);c.fill();break;
      case 6:c.fillStyle='#ffffff';c.beginPath();c.moveTo(-.35,0);c.lineTo(-.05,-.35);c.lineTo(.3,0);c.closePath();c.fill();c.fillStyle=hexA('#7fd8ff',.5);c.beginPath();c.moveTo(-.05,-.35);c.lineTo(.3,0);c.lineTo(.05,0);c.closePath();c.fill();break;
      case 7:c.strokeStyle=P.stone[0];c.beginPath();c.moveTo(-.42,.12);c.lineTo(.38,.12);c.moveTo(-.3,.28);c.lineTo(.22,.28);c.stroke();break;
      case 8:c.strokeStyle='#c8b060';c.lineWidth=1.2*u;c.beginPath();c.arc(0,.25,.18,0,6.2832);c.stroke();c.beginPath();
        for(let i=0;i<8;i++){c.moveTo(GC[i]*.06,.25+GS[i]*.06);c.lineTo(GC[i]*.24,.25+GS[i]*.24)}c.stroke();break;
      case 9:glow(c,0,.2,.3,P.cry,.4);c.fillStyle=P.cry;c.beginPath();c.arc(0,.06,.16,0,3.1416);c.closePath();c.fill();break;
      case 10:c.fillStyle='#a8d02a';c.beginPath();c.ellipse(-.15,-.02,.14,.12,0,3.1416,6.2832);c.fill();c.beginPath();c.ellipse(.14,-.02,.1,.09,0,3.1416,6.2832);c.fill();
        c.fillStyle='#ffffff';ell(c,-.18,-.08,.02+.4*u,.02+.4*u);ell(c,-.1,-.1,.015+.4*u,.015+.4*u);ell(c,.14,-.07,.015+.4*u,.015+.4*u);break}
    c.restore()}

  /* Glyphe im Feld −1…1 um (x,y), Radius r; Strichbreite 1,2 in Gerätegröße */
  function glyphDraw(c,k,x,y,r){c.save();c.translate(x,y);c.scale(r,r);c.strokeStyle='#ffffff';c.fillStyle='#ffffff';c.lineWidth=1.2/r;c.beginPath();
    switch(k){
      case 0:c.moveTo(0,-1);c.quadraticCurveTo(.9,.1,0,1);c.quadraticCurveTo(-.9,.1,0,-1);c.closePath();c.fill();break;
      case 1:c.moveTo(-1,-.2);c.quadraticCurveTo(-.5,-.9,0,-.2);c.quadraticCurveTo(.5,.5,1,-.2);c.moveTo(-1,.5);c.quadraticCurveTo(-.5,-.2,0,.5);c.quadraticCurveTo(.5,1.2,1,.5);c.stroke();break;
      case 2:c.moveTo(0,-1);c.quadraticCurveTo(.9,0,0,1);c.quadraticCurveTo(-.9,0,0,-1);c.fill();c.strokeStyle='#000000';c.lineWidth=.6/r;c.beginPath();c.moveTo(0,-.7);c.lineTo(0,.8);c.stroke();break;
      case 3:c.moveTo(.3,-1);c.lineTo(-.4,.1);c.lineTo(0,.1);c.lineTo(-.3,1);c.lineTo(.45,-.15);c.lineTo(.05,-.15);c.closePath();c.fill();break;
      case 4:c.arc(0,0,.45,0,6.2832);c.fill();c.beginPath();for(let i=0;i<8;i++){c.moveTo(GC[i]*.62,GS[i]*.62);c.lineTo(GC[i],GS[i])}c.stroke();break;
      case 5:c.arc(0,0,.85,0,6.2832);c.moveTo(1.05,-.25);c.arc(.35,-.25,.7,0,6.2832);c.fill('evenodd');break;
      case 6:for(let i=0;i<3;i++){const ca=FC[i],sa=FS[i];c.moveTo(-ca,-sa);c.lineTo(ca,sa);
          c.moveTo(ca*.6,sa*.6);c.lineTo(ca*.6+FC[i+3]*.3,sa*.6+FS[i+3]*.3);c.moveTo(-ca*.6,-sa*.6);c.lineTo(-ca*.6-FC[i+3]*.3,-sa*.6-FS[i+3]*.3)}c.stroke();break;
      case 7:c.moveTo(-1,.7);c.lineTo(-.25,-.6);c.lineTo(.2,.1);c.lineTo(.45,-.3);c.lineTo(1,.7);c.closePath();c.fill();break;
      case 8:c.moveTo(-.65,-1);c.lineTo(.65,-1);c.lineTo(0,0);c.closePath();c.moveTo(0,0);c.lineTo(.65,1);c.lineTo(-.65,1);c.closePath();c.fill();break;
      case 9:star4(c,0,0,1,'#ffffff');break;
      case 10:c.moveTo(0,-1);c.quadraticCurveTo(.25,-.2,.6,.25);c.arc(0,.3,.6,0,3.1416);c.quadraticCurveTo(-.25,-.2,0,-1);c.fill();break}
    c.restore()}

  /* Banner mit Schwalbenschwanz, Wappen (wie .hwap) und Glyphe der Ebene; t=0 = vorgezeichnet, ohne Wehen.
     Versatz je Zeile einmal je Aufruf in BD (Anteil der Bannerbreite), Pfade im Bannermaßstab (bw × L), Striche danach in Gerätegröße. */
  function banDraw(c,P,k,el,bx,by,bw,L,t){const MT=HHD.METAL[P.metal],E=ELEM[el]||ELEM.hain,nt=GEO.ban.notch;let j=0;
    for(j=0;j<8;j++)BD[j]=t>0?Math.sin(t*1.7-.6*j)*BWT[j]:0;
    c.save();c.translate(bx,by);c.scale(bw,L);
    c.beginPath();c.moveTo(0,0);for(j=1;j<8;j++)c.lineTo(BD[j],BY[j]);
    c.lineTo(BD[7]+.5,1-nt);for(j=7;j>=0;j--)c.lineTo(1+BD[j],BY[j]);c.closePath();
    c.restore();c.fillStyle=P.cloth;c.fill();c.strokeStyle=hexA('#000000',.5);c.lineWidth=2.8;c.stroke();c.strokeStyle=MT[1];c.lineWidth=1.2;c.stroke();
    c.save();c.translate(bx,by);c.scale(bw,L);
    c.fillStyle=hexA('#000000',.22);c.beginPath();c.moveTo(.62,0);for(j=1;j<7;j++)c.lineTo(.62+BD[j],BY[j]);
    c.lineTo(.62+BD[7],1-nt*.76);c.lineTo(.78+BD[7],1-nt*.44);for(j=6;j>=0;j--)c.lineTo(.78+BD[j],BY[j]);c.closePath();c.fill();
    c.fillStyle=hexA('#ffffff',.1);c.beginPath();c.moveTo(.14,0);for(j=1;j<7;j++)c.lineTo(.14+BD[j],BY[j]);
    for(j=6;j>=0;j--)c.lineTo(.26+BD[j],BY[j]);c.closePath();c.fill();
    c.beginPath();c.moveTo(.1,.06);c.lineTo(.9,.06);c.restore();c.strokeStyle=hexA(MT[1],.55);c.lineWidth=.7;c.stroke();
    const cw=bw*.6,cx=bx+bw*(.5+(t>0?Math.sin(t*1.7-.6*BCJ)*BCW:0)),cy=by+L*GEO.ban.crest;
    c.save();c.translate(cx,cy);c.scale(cw,cw);
    c.beginPath();c.moveTo(0,-.575);c.lineTo(.5,-.391);c.lineTo(.5,.161);c.lineTo(0,.575);c.lineTo(-.5,.161);c.lineTo(-.5,-.391);c.closePath();
    c.fillStyle=E.c;c.fill();c.strokeStyle=MT[1];c.lineWidth=1.2/cw;c.stroke();
    c.beginPath();c.moveTo(0,-.4485);c.lineTo(.39,-.30498);c.lineTo(.39,.12558);c.lineTo(0,.4485);c.lineTo(-.39,.12558);c.lineTo(-.39,-.30498);c.closePath();
    c.strokeStyle=hexA(E.l,.6);c.lineWidth=.8/cw;c.stroke();c.restore();
    glyphDraw(c,k,cx,cy,bw*.2);
    /* Quasten an den Schwalbenschwanz-Spitzen */
    c.fillStyle=MT[2];ell(c,bx+bw*BD[7],by+L+1.5,1.7,2.6);ell(c,bx+bw*(1+BD[7]),by+L+1.5,1.7,2.6);
    c.fillStyle=MT[0];ell(c,bx+bw*BD[7]-.4,by+L+.6,.7,1);ell(c,bx+bw*(1+BD[7])-.4,by+L+.6,.7,1)}

  function ribY(k,y0,r,t,Sh){return y0+Math.sin(k*.75+t*.32+2.4*r)*Sh*.05+Math.sin(k*.3-t*.21)*Sh*.02}

  function back(c,t,el,ri,W,H,q,M){init();if(need(M,W,H,q,el,ri))bake(M,W,H,q,el,ri);
    ST.frames++;ST.q=q;ST.live=0;
    c.drawImage(B,0,0,B.width,B.height,0,0,W,H);ST.ops++;
    if(!HHD.live(q,M.rm))return;
    const P=HHD.EL[el]||HHD.EL.hain,I=HHD.IX[el]||HHD.IX.hain,Lq=HHD.layers(q),T=G.T,Sh=G.Sh,tod=M.tod|0,ra=G.ra;
    c.save();
    if(tod===3&&Lq.stars){c.fillStyle='#ffffff';for(let i=0;i<Lq.stars;i++){c.globalAlpha=.35+.35*Math.sin(t*2+i);ell(c,STP[i*2],STP[i*2+1],1.2,1.2)}c.globalAlpha=1;ST.live++;ST.ops++}
    if(Lq.rib){c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';const n=Lq.ribPts;
      for(let r=0;r<Lq.rib;r++){const col=el==='frost'?HHD.AUR[r]:P.rib,y0=T+Sh*(.16+.15*r);let xa=0,ya=ribY(0,y0,r,t,Sh);c.beginPath();c.moveTo(0,ya);
        for(let k=0;k<n-1;k++){const xb=W*(k+1)/(n-1),yb=ribY(k+1,y0,r,t,Sh);c.quadraticCurveTo(xa,ya,(xa+xb)/2,(ya+yb)/2);xa=xb;ya=yb}
        c.lineTo(W,ya);
        c.strokeStyle=hexA(col,.04*ra);c.lineWidth=Sh*.075*(1-.3*r);c.stroke();
        c.strokeStyle=hexA(col,.09*ra);c.lineWidth=Sh*.035*(1-.3*r);c.stroke();
        c.strokeStyle=hexA(col,.30*ra);c.lineWidth=Math.max(1,Sh*.006);c.stroke()}
      c.globalCompositeOperation='source-over';ST.live++;ST.ops++}
    if(Lq.isl&&NI){for(let i=0;i<NI;i++)islDraw(c,P,I.isl,ISL[i*3],ISL[i*3+1]+Math.sin(t*.5+2.1*i)*Math.max(2,Sh*.015),ISL[i*3+2],1);ST.live++;ST.ops++}
    if(Lq.win&&NW){const wa=HHD.WINA[tod];for(let i=0;i<NW;i++){const o=i*4,a=wa*(.55+.45*Math.sin(t*WSP[i]+WPH[i]));c.fillStyle=hexA(P.win,a);c.fillRect(WIN[o],WIN[o+1],WIN[o+2],WIN[o+3]);
        if(a>.8)glow(c,WIN[o]+WIN[o+2]/2,WIN[o+1]+WIN[o+3]/2,WIN[o+2]*3,P.win,.25)}ST.live++;ST.ops++}
    if(Lq.ban&&NB){for(let j=0;j<NB;j++)banDraw(c,P,I.glyph,el,BAN[j*4],BAN[j*4+1],BAN[j*4+2],BAN[j*4+3],t);ST.live++;ST.ops++}
    c.restore();c.globalCompositeOperation='source-over';c.globalAlpha=1}

  function runes(c,x,y,s,t,side,col){c.fillStyle=col;c.strokeStyle=col;c.lineWidth=Math.max(.8,s);
    for(let k=0;k<12;k++){const a=k*.5236+t*.35,sa=Math.sin(a);if(side<0?sa>=0:sa<0)continue;const px=x+Math.cos(a)*36*s,py=y+sa*8.6*s,m=k%3;
      if(m===0)c.fillRect(px-s,py-.5*s,2*s,s);else if(m===1)ell(c,px,py,1.1*s,1.1*s);else{c.beginPath();c.moveTo(px-1.2*s,py+.6*s);c.lineTo(px,py-.8*s);c.lineTo(px+1.2*s,py+.6*s);c.stroke()}}}

  function under(c,t,ql,M){if(ql>=2||!M.ok)return;const E=ELEM[M.hel]||ELEM.hain,s=M.s,x=M.px,y=M.y,L=HHD.layers(ql);
    c.save();
    if(ql===1){glow(c,x,y-55*s,95*s,E.l,.22);ST.ops++;
      c.globalCompositeOperation='lighter';c.strokeStyle=hexA(E.l,.5);c.lineWidth=2;const k=(t*.5)%1;c.globalAlpha=1-k;c.beginPath();c.ellipse(x,y,(26+40*k)*s,(7+10*k)*s,0,0,7);c.stroke();ST.ops++}
    else{glow(c,x,y-55*s,95*s,E.l,.20+.06*Math.sin(1.1*t));glow(c,x,y,58*s,E.c,.18+.08*Math.sin(1.3*t));ST.ops++;ST.live++;
    c.globalCompositeOperation='lighter';c.strokeStyle=hexA(E.l,.5);c.lineWidth=2;
    for(let i=0;i<L.ring;i++){const k=(t*.5+i*.5)%1;c.globalAlpha=1-k;c.beginPath();c.ellipse(x,y,(26+40*k)*s,(7+10*k)*s,0,0,7);c.stroke()}ST.ops++;ST.live++;
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    if(L.rune){c.strokeStyle=hexA(E.c,.55);c.lineWidth=1.2;c.beginPath();c.ellipse(x,y,36*s,8.6*s,0,Math.PI,2*Math.PI);c.stroke();runes(c,x,y,s,t,-1,hexA(E.l,.8));ST.ops++;ST.live++}}
    c.restore();c.globalCompositeOperation='source-over';c.globalAlpha=1}

  function over(c,t,ql,M){if(ql!==0||!M.ok)return;const E=ELEM[M.hel]||ELEM.hain,P=HHD.EL[M.el]||HHD.EL.hain,I=HHD.IX[M.el]||HHD.IX.hain,L=HHD.layers(0),s=M.s,x=M.px,y=M.y,Sh=G.Sh;
    c.save();
    if(L.rune){c.strokeStyle=hexA(E.c,.55);c.lineWidth=1.2;c.beginPath();c.ellipse(x,y,36*s,8.6*s,0,0,Math.PI);c.stroke();runes(c,x,y,s,t,1,hexA(E.l,.8));ST.ops++;ST.live++}
    if(L.shine){const gg=(t*.45)%1.6;if(gg<1){const th=gg*Math.PI;c.globalCompositeOperation='lighter';c.strokeStyle=hexA('#fff6d0',.85);c.lineWidth=1.5;c.beginPath();c.ellipse(x,y,46*s,11*s,0,th-.18,th+.18);c.stroke();c.globalCompositeOperation='source-over'}ST.ops++}
    if(L.glints&&NG){for(let i=0;i<NG&&i<L.glints;i++){const a=Math.max(0,Math.sin(1.7*t+i));if(a>.02)star4(c,GLI[i*2],GLI[i*2+1],3+2*a,hexA('#ffffff',a))}ST.ops++;ST.live++}
    if(L.motes){const span=(M.x1-M.x0)*.9;c.fillStyle=P.mote;c.strokeStyle=P.mote;c.lineWidth=1;
      for(let i=0;i<L.motes;i++){const f=(i*.618034)%1,u=(t*.05*(1+f)+.29*i)%1,mx=x+(f-.5)*span+Math.sin(.8*t+i)*6,my=y-u*Sh*.85,a=Math.sin(u*Math.PI)*.8;
        if(a<.02)continue;c.globalAlpha=a;
        switch(I.mote){
          case 0:c.fillRect(mx-1,my-1,2,2);break;
          case 1:c.beginPath();c.arc(mx,my,2.5,0,6.2832);c.stroke();c.fillRect(mx-1.2,my-1.3,1,1);break;
          case 2:glow(c,mx,my,6,P.mote,1);ell(c,mx,my,1.1,1.1);break;
          case 3:c.beginPath();c.moveTo(mx-2,my-3);c.lineTo(mx+1,my-1);c.lineTo(mx-1,my+1);c.lineTo(mx+2,my+3);c.stroke();break;
          case 4:ell(c,mx,my,3,1.2,t+i);break;
          case 5:glow(c,mx,my,7,'#9a68ff',1);c.fillStyle=P.mote;ell(c,mx,my,1.2,1.2);break;
          case 6:star4(c,mx,my,2.5,P.mote);break;
          case 7:ell(c,mx,my,1.6,1.2);break;
          case 8:c.beginPath();c.moveTo(mx,my);c.lineTo(mx+Math.cos(t+i)*3,my+Math.sin(t+i)*3);c.moveTo(mx,my);c.lineTo(mx+Math.cos(.1*(t+i))*2,my+Math.sin(.1*(t+i))*2);c.stroke();break;
          case 9:star4(c,mx,my,1+2*Math.abs(Math.sin(t*2+i)),P.mote);break;
          case 10:c.globalAlpha=a*.5;ell(c,mx,my,2,2);c.globalAlpha=a;c.beginPath();c.arc(mx,my,2,0,6.2832);c.stroke();break}}
      c.globalAlpha=1;ST.ops++;ST.live++}
    c.restore();c.globalCompositeOperation='source-over';c.globalAlpha=1}
  /* ENDE BILD-SCHLEIFE */

  return Object.freeze({back,under,over,drop,flush,stats:()=>ST,S})})();
