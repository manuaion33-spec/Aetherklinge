/* doorgatefx.js · Zeichnen der Tor-Öffnung beim Beschwören (ab Patch 4.45). Regeln, Mengen und Takt: doorgate.js (DOOR).
   Nur Anzeige: kein Spielstand, kein Kampfwert. Teilchen liegen in festen Typed Arrays (DOOR.POOL), ihre Lage wird aus der Zeit
   berechnet (keine Integration, kein Zufall). Zwischen „BILD-SCHLEIFE“ und „ENDE BILD-SCHLEIFE“ gilt §36: kein new, keine Pfeile,
   keine Listen-Methoden, keine Texte, keine Verläufe, kein Math.random. Kein shadowBlur, kein Zwischenspeicher. */
const DOORFX=(()=>{
  const N=DOOR.POOL,TAU=Math.PI*2;
  const KD=new Uint8Array(N),PA=new Float32Array(N),PR=new Float32Array(N),PB=new Float32Array(N),PL=new Float32Array(N),PZ=new Float32Array(N),PC=new Uint8Array(N);
  const ST={on:0,t:0,p:null,n:0,best:0,skips:0,fontH:-1,fontL:'',fontS:''};
  /* Start: Plan holen, Teilchen einmal anlegen (Art, Winkel, Weg, Geburt, Lebensdauer, Größe, Farbe). Nicht im Bild. */
  function start(best,q){const p=DOOR.plan(best,q|0);if(!p){reset();return false}
    ST.on=1;ST.t=0;ST.p=p;ST.best=best;ST.skips=0;let j=0;const R=DOOR.rnd;
    for(let i=0;i<p.spark;i++,j++){KD[j]=0;PA[j]=R(j,1);PR[j]=.6+.6*R(j,2);PB[j]=R(j,3)*p.tb;PL[j]=1.1+.8*R(j,4);PZ[j]=1.4+1.2*R(j,5);PC[j]=i%3}
    for(let i=0;i<p.shard;i++,j++){KD[j]=1;PA[j]=TAU*(i/p.shard)+.4*R(j,1);PR[j]=.55+.6*R(j,2);PB[j]=p.tb-.06+.12*R(j,3);PL[j]=.7+.5*R(j,4);PZ[j]=3+3*R(j,5);PC[j]=i%6}
    for(let i=0;i<p.vort;i++,j++){KD[j]=2;PA[j]=TAU*R(j,1);PR[j]=.7+.5*R(j,2);PB[j]=R(j,3)*p.ch*.5;PL[j]=p.tb;PZ[j]=1.6+1.6*R(j,5);PC[j]=i%4}
    for(let i=0;i<p.stars;i++,j++){KD[j]=3;PA[j]=R(j,1)*2-1;PR[j]=R(j,2)*2-1;PB[j]=p.ch+p.hold*R(j,3);PL[j]=1;PZ[j]=.8+1.4*R(j,5);PC[j]=i%6}
    ST.n=j;return true}
  /* Überspringen: erster Tipp springt kurz vor den Durchbruch (1), ein weiterer beendet (2). Nicht aktiv: 0. */
  function skip(){if(!ST.on)return 0;ST.skips++;const p=ST.p;if(ST.t<p.tb-.08){ST.t=p.tb-.08;return 1}ST.t=p.T;return 2}
  function reset(){ST.on=0;ST.t=0;ST.p=null;ST.n=0}
  const left=()=>ST.on?Math.max(0,ST.p.T-ST.t):0;
  const active=()=>!!ST.on;
  /* Schrift nur bei geänderter Höhe neu (selten, nicht je Bild) */
  function fonts(H){if(H===ST.fontH)return;ST.fontH=H;const k=H/260;ST.fontL='800 '+Math.round(15*k)+'px "Cinzel", Georgia, serif';ST.fontS='800 '+Math.round(11*k)+'px Nunito, sans-serif'}

  /* ── BILD-SCHLEIFE ── */
  function glow(c,x,y,r,col,a){c.fillStyle=col;c.globalAlpha=a*.22;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.globalAlpha=a*.7;c.beginPath();c.arc(x,y,r*.42,0,TAU);c.fill()}
  function archPath(c,cx,py,pw,ph){c.beginPath();c.moveTo(cx-pw,py+ph*.5);c.lineTo(cx-pw,py-ph*.2);c.quadraticCurveTo(cx-pw,py-ph*.62,cx,py-ph*.62);c.quadraticCurveTo(cx+pw,py-ph*.62,cx+pw,py-ph*.2);c.lineTo(cx+pw,py+ph*.5);c.closePath()}
  /* Zickzack-Linie von (x0,y0) in Richtung a, Länge L, m Abschnitte, Ausschlag w; feste Folge über (i, salt) */
  function zig(c,x0,y0,a,L,m,w,i,salt){const ca=Math.cos(a),sa=Math.sin(a);c.moveTo(x0,y0);
    for(let s=1;s<=m;s++){const d=L*s/m,o=s<m?(DOOR.rnd(i*31+s,salt)-.5)*w:0;c.lineTo(x0+ca*d-sa*o,y0+sa*d+ca*o)}}
  function ground(c,p,O,cx,gy,rx,ry,t,k){const ch=O[1],sk=p.k;c.save();c.translate(cx,gy);c.scale(1,ry/rx);
    for(let i=0;i<p.rings;i++){const r=rx*(1-i*.13),dir=i%2?-1:1;c.strokeStyle=i===0?p.col.main:p.acc;c.globalAlpha=(.3+.55*ch)*(1-i*.12);c.lineWidth=(i===0?2.4:1.4)*k;
      if(sk==='light'||sk==='rift'||sk==='myth'){const seg=sk==='rift'?7:9;   // gebrochene Ringe: Bögen mit Lücken
        for(let s=0;s<seg;s++){const a0=t*.3*dir+s*TAU/seg;c.beginPath();c.arc(0,0,r,a0,a0+TAU/seg*(sk==='rift'?.62:.78));c.stroke()}}
      else{c.beginPath();c.arc(0,0,r,0,TAU);c.stroke()}}
    c.fillStyle=p.acc;const rr=rx*.93;
    for(let j=0;j<p.runes;j++){const a=j*TAU/p.runes+t*(sk==='wake'?.6:.35),x=Math.cos(a)*rr,y=Math.sin(a)*rr,z=rx*.035*(1+.6*ch);
      c.globalAlpha=(.35+.6*ch)*(.6+.4*Math.sin(t*3+j));c.beginPath();c.moveTo(x,y-z*1.6);c.lineTo(x+z,y);c.lineTo(x,y+z*1.6);c.lineTo(x-z,y);c.closePath();c.fill()}
    if(sk!=='rune'){c.strokeStyle=sk==='myth'?p.col.main:p.col.glow;c.globalAlpha=.25+.5*ch;c.lineWidth=1.2*k;   // Siegellinien im Kreis (ab dem erwachenden Tor)
      const m=sk==='wake'?6:sk==='light'?8:10;c.beginPath();for(let j=0;j<=m;j++){const a=j*TAU/m*(sk==='wake'?2:3)-t*.25,x=Math.cos(a)*rx*.62,y=Math.sin(a)*rx*.62;j?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
    c.restore()}
  /* Hauptzeichner: c ist auf Bildschirmmaße gesetzt (W×H), dt in Sekunden */
  function draw(c,W,H,dt){if(!ST.on)return;const p=ST.p;ST.t+=dt>.1?.1:dt;const t=ST.t,O=DOOR.at(p,t);fonts(H);
    const lo=p.q>=2,hb=lo?.6:O[6];   /* Sparsam (§104): kein Herzschlag-Puls, kein Flackern, keine Strahlen und Druckwellen; Tor, Spalt, Risse und Bodenkreis bleiben */
    const k=H/260,cx=W/2,py=H*.5,pw=62*k,ph=118*k,gY=H*.86,rx=Math.min(W*.44,108*k),ry=rx*.2,act=O[0];
    const amp=p.shake*k*(act===1?.35+.65*O[6]:act===2?.4+.6*O[3]:O[4]),sx=amp*Math.sin(t*53.1),sy=amp*Math.cos(t*41.7)*.6;
    c.save();c.translate(sx,sy);
    /* 1 Abdunkeln (beim mythischen Riss in der Spannung noch tiefer) */
    c.globalAlpha=Math.min(.92,p.dark*O[7]+(p.lens?.18*O[2]*(1-O[5]):0));c.fillStyle=p.col.deep;c.fillRect(-12,-12,W+24,H+24);
    /* 2 Bodenkreis */
    ground(c,p,O,cx,gY,rx,ry,lo?0:t,k);   /* Sparsam: Bodenkreis steht (keine Drehung, kein Runen-Puls) */
    c.globalCompositeOperation='lighter';
    /* 3 Wirbel (Dimensionsriss): ziehen sich zur Tormitte, kreisen in der Spannung, fliegen beim Durchbruch nach außen */
    for(let j=0;j<ST.n;j++){if(KD[j]!==2)continue;const age=t-PB[j];if(age<0)continue;
      const R0=(90+70*PR[j])*k;let rr,a;
      if(t<p.tb){const u=Math.min(1,age/Math.max(.2,p.ch+p.hold-PB[j]));rr=R0*(1-.82*u);a=PA[j]+u*5.5+t*(1.2+2*O[2])}
      else{const u=t-p.tb;rr=R0*.18+u*260*k*PR[j];a=PA[j]+5.5+t*1.2}
      const x=cx+Math.cos(a)*rr,y=py+Math.sin(a)*rr*.62,fa=t<p.tb?Math.min(1,age*2):Math.max(0,1-(t-p.tb)/p.out);
      glow(c,x,y,PZ[j]*2.2*k,PC[j]&1?p.col.glow:p.acc,fa*.9)}
    /* 4 Licht im Spalt und Strahlen */
    c.save();archPath(c,cx,py,pw,ph);c.clip();
    const gap=pw*(.04+.96*O[3]),la=.25+.75*Math.max(O[1]*.5,O[3]);
    c.globalAlpha=la*.32;c.fillStyle=p.col.main;c.fillRect(cx-gap,py-ph,gap*2,ph*2);   /* weiches Licht: breit und schwach, Kern schmal */
    c.globalAlpha=la*.3;c.fillRect(cx-gap*.6,py-ph,gap*1.2,ph*2);
    if(!p.lens){c.globalAlpha=la*.45;c.fillStyle=p.col.glow;c.fillRect(cx-gap*.22,py-ph,gap*.44,ph*2)}
    if(act===1||(act===0&&p.lens)){c.globalAlpha=(.3+.7*hb)*O[1];c.fillStyle=p.col.glow;c.fillRect(cx-1.2*k,py-ph,2.4*k,ph*2)}   /* Naht pulst im Herzschlag */
    /* 5 Leeren-Blick (nur 20★): dunkle Linse mit Sternen, gebrochene Prisma-Kante */
    if(p.lens&&(act>=1)){const lw=pw*(.08+.86*O[3])*(lo?1:1+.04*O[6]),lh=ph*.5;
      c.globalCompositeOperation='source-over';c.globalAlpha=1;c.fillStyle=p.col.deep;c.beginPath();c.ellipse(cx,py,lw,lh,0,0,TAU);c.fill();
      c.globalCompositeOperation='lighter';
      for(let j=0;j<ST.n;j++){if(KD[j]!==3)continue;const age=t-PB[j];if(age<0)continue;const sx2=cx+PA[j]*lw*.9,sy2=py+PR[j]*lh*.9,st=O[5]*22*k;
        c.globalAlpha=Math.min(1,age*2)*(lo?.7:.5+.5*Math.sin(t*4+j));c.strokeStyle=PRISMC[PC[j]];c.lineWidth=PZ[j]*k*.8;c.beginPath();c.moveTo(sx2,sy2);c.lineTo(sx2+PA[j]*st,sy2+PR[j]*st);c.stroke();
        c.fillStyle='#ffffff';c.fillRect(sx2-PZ[j]*.6*k,sy2-PZ[j]*.6*k,PZ[j]*1.2*k,PZ[j]*1.2*k)}
      for(let s=0;s<6;s++){c.strokeStyle=PRISMC[s];c.globalAlpha=.8;c.lineWidth=2.2*k;c.beginPath();c.ellipse(cx,py,lw+1.5*k,lh+1.5*k,0,s*TAU/6+(lo?0:t*.8),s*TAU/6+(lo?0:t*.8)+TAU/7);c.stroke()}
      c.strokeStyle=p.col.main;c.globalAlpha=.9;c.lineWidth=1.2*k;c.beginPath();c.ellipse(cx,py,lw+4*k,lh+4*k,0,0,TAU);c.stroke()}
    c.restore();
    if(p.rays&&!lo){const L=(40+150*O[3]+60*O[4])*k,a0=t*.15,r0=p.lens?pw*(.08+.86*O[3]):0;c.fillStyle=p.col.glow;   // Strahlen fächern aus dem Spalt (beim Leeren-Blick erst ab dessen Rand)
      for(let j=0;j<p.rays;j++){const a=a0+j*TAU/p.rays,w=.035+.02*Math.sin(t*2+j),l=r0+L*(.7+.3*DOOR.rnd(j,9)),ca=Math.cos(a),sa=Math.sin(a);
        c.globalAlpha=(.1+.32*O[3])*(1-.7*O[5]);c.beginPath();c.moveTo(cx+ca*r0,py+sa*r0*.8);c.lineTo(cx+Math.cos(a-w)*l,py+Math.sin(a-w)*l*.8);c.lineTo(cx+Math.cos(a+w)*l,py+Math.sin(a+w)*l*.8);c.closePath();c.fill()}}
    c.globalCompositeOperation='source-over';
    if(p.lens&&O[3]>.02){const lw=pw*(.08+.86*O[3]),lh=ph*.5;c.globalAlpha=.55*O[3];c.fillStyle=p.col.deep;c.beginPath();c.ellipse(cx,py,lw*.8,lh*.8,0,0,TAU);c.fill()}   /* Leere bleibt dunkel unter den Strahlen */
    /* 6 Torflügel: schieben sich auf, Musterlinien je Stufe */
    const wv=pw*(1-.92*O[3]);
    if(wv>.5){c.save();archPath(c,cx,py,pw,ph);c.clip();
      for(let sd=-1;sd<=1;sd+=2){const x0=sd<0?cx-pw:cx+pw-wv;c.globalAlpha=1;c.fillStyle=p.col.door;c.fillRect(x0,py-ph,wv,ph*1.6);
        c.strokeStyle=p.col.edge;c.lineWidth=1.6*k;c.globalAlpha=.55+.4*O[1];c.strokeRect(x0+2*k,py-ph*.6,wv-4*k,ph*1.08);
        const mx=x0+wv*.5;c.strokeStyle=p.acc;c.lineWidth=1.2*k;c.globalAlpha=.35+.6*O[1];
        if(p.panel>=2){c.beginPath();c.moveTo(mx,py-ph*.32);c.lineTo(mx+wv*.28,py-ph*.1);c.lineTo(mx,py+ph*.12);c.lineTo(mx-wv*.28,py-ph*.1);c.closePath();c.stroke()}
        if(p.panel>=3)for(let b=0;b<3;b++){const y=py+ph*(.2+b*.09);c.beginPath();c.moveTo(x0+5*k,y);c.lineTo(x0+wv-5*k,y);c.stroke()}
        if(p.panel>=4){c.strokeStyle=p.col.glow;c.globalAlpha=lo?.7:.5+.5*Math.sin(t*6);c.beginPath();zig(c,mx,py-ph*.5,1.57,ph*.95,5,wv*.4,sd+3,7);c.stroke()}}
      c.restore()}
    /* 7 Risse mit dunklem Kern und hellen Bruchkanten (ab Dimensionsriss), Riss-Blitze (ab 19) */
    if(p.crack){const g=Math.min(1,Math.max(0,(O[1]-.25)/.6)+O[3]),pulse=.7+.3*hb;
      for(let i=0;i<p.crack;i++){const a=i*TAU/p.crack+.3*DOOR.rnd(i,3),L=(55+55*DOOR.rnd(i,4))*k*(g+.4*O[4]);if(L<1)continue;
        c.strokeStyle=p.col.deep;c.globalAlpha=.9;c.lineWidth=3.4*k;c.beginPath();zig(c,cx,py,a,L,6,14*k,i,11);c.stroke();
        c.strokeStyle=i%2?p.col.glow:p.col.edge;c.globalAlpha=(.55+.45*O[4])*pulse;c.lineWidth=1.3*k;c.beginPath();zig(c,cx,py,a,L,6,14*k,i,11);c.stroke()}
      if(p.bolt&&act<=2){const fl=Math.floor(t*14);
        for(let i=0;i<p.bolt;i++){if(Math.sin(t*31+i*7.3)<.35)continue;const a=1.2+.8*DOOR.rnd(fl+i,5),bx=cx+(DOOR.rnd(fl+i,6)-.5)*pw*2.6;
          c.strokeStyle='#ffffff';c.globalAlpha=.9;c.lineWidth=1.6*k;c.beginPath();zig(c,bx,py-ph*.62,a,ph*1.1,7,18*k,fl+i,13);c.stroke();
          c.strokeStyle=p.col.glow;c.globalAlpha=.5;c.lineWidth=4*k;c.stroke()}}}
    /* 8 Gebrochene Lichtkanten am Spalt (ab Lichtbruch) */
    if(p.edge&&O[3]>0){c.strokeStyle=p.col.glow;c.lineWidth=1.4*k;c.globalCompositeOperation='lighter';
      for(let e=0;e<p.edge;e++)for(let sd=-1;sd<=1;sd+=2){const x=cx+sd*(pw*(.04+.96*O[3])-e*3*k);c.globalAlpha=(.6-.15*e)*(1-.6*O[5]);c.beginPath();zig(c,x,py-ph*.6,1.5708,ph*1.08,9,6*k,e*2+(sd>0?1:0),17);c.stroke()}
      c.globalCompositeOperation='source-over'}
    c.globalCompositeOperation='lighter';
    /* 9 Funken (aufsteigend vom Bodenkreis) und Splitter (fliegen beim Durchbruch heraus) */
    for(let j=0;j<ST.n;j++){const kd=KD[j];
      if(kd===0){const ph2=((t-PB[j])/PL[j]);if(ph2<0)continue;const u=ph2-Math.floor(ph2),a=PA[j]*TAU,x=cx+Math.cos(a)*rx*.9*PR[j],y=gY+Math.sin(a)*ry*.9-u*ph*1.1*PR[j];
        c.globalAlpha=Math.sin(u*3.1416)*(.5+.5*O[1]);c.fillStyle=PC[j]===0?'#ffffff':PC[j]===1?p.acc:p.col.main;const z=PZ[j]*k;c.fillRect(x-z*.5,y-z*.5,z,z)}
      else if(kd===1){const u=(t-PB[j])/PL[j];if(u<0||u>1)continue;const d=u*(70+120*PR[j])*k,a=PA[j],x=cx+Math.cos(a)*d,y=py+Math.sin(a)*d*.8+u*u*30*k,z=PZ[j]*k*(1-.4*u),r=t*6+j;
        c.globalAlpha=1-u;c.fillStyle=p.prism?PRISMC[PC[j]]:p.col.glow;c.beginPath();c.moveTo(x+Math.cos(r)*z*1.6,y+Math.sin(r)*z*1.6);c.lineTo(x+Math.cos(r+1.57)*z*.6,y+Math.sin(r+1.57)*z*.6);
        c.lineTo(x-Math.cos(r)*z*1.6,y-Math.sin(r)*z*1.6);c.lineTo(x-Math.cos(r+1.57)*z*.6,y-Math.sin(r+1.57)*z*.6);c.closePath();c.fill()}}
    /* 10 Druckwellen beim Durchbruch */
    if(act>=3&&!lo)for(let w=0;w<p.waves;w++){const u=Math.max(0,O[5]*1.3-w*.18);if(u<=0||u>=1)continue;c.strokeStyle=w?p.acc:p.col.glow;c.globalAlpha=(1-u)*.8;c.lineWidth=(3-w*.6)*k;
      c.beginPath();c.ellipse(cx,py,(20+170*u)*k,(20+170*u)*k*.62,0,0,TAU);c.stroke()}
    c.globalCompositeOperation='source-over';
    /* 11 Name des Musters (ab 13★): nach dem Durchbruch, oben über dem Tor, innerhalb der Fläche */
    if(p.label&&act>=3){c.globalAlpha=Math.min(1,O[5]*3)*(1-Math.max(0,O[5]-.8)*3);c.textAlign='center';c.textBaseline='middle';c.font=ST.fontL;
      c.lineWidth=4*k;c.strokeStyle='#0a0614';c.strokeText(p.label,cx,H*.12);c.fillStyle=p.k==='wake'?p.col.main:p.col.edge;c.fillText(p.label,cx,H*.12);
      if(p.sub){c.font=ST.fontS;c.strokeText(p.sub,cx,H*.12+15*k);c.fillStyle='#ffffff';c.fillText(p.sub,cx,H*.12+15*k)}}
    c.restore();
    /* 12 Blitz beim Durchbruch (Sparsam: keiner, p.flash = 0) */
    if(O[4]>0&&p.flash>0){c.globalAlpha=p.flash*O[4];c.fillStyle='#ffffff';c.fillRect(0,0,W,H)}
    c.globalAlpha=1;
    if(t>=p.T+.4)ST.on=0}   /* Sicherheitsende, falls der Zeitgeber ausbleibt */
  /* ── ENDE BILD-SCHLEIFE ── */
  const PRISMC=DOOR.PRISM;
  return Object.freeze({start,skip,reset,draw,left,active,ST,KD})})();
