/* Äther ab Ebene 6000 (Patch 4.40, CLAUDE.md §91): Zeichnen.
   Regeln stehen in aether.js (AETH). Hier nur Anzeige, kein Spielzustand, kein Math.random (eigener xorshift), keine Bilder (www/img unberührt):
   · Dimensionsriss beim Übergang in den Äther (gateStart, gateStep, gateDraw, gateSkip): drei Phasen, etwa 2,7 s Echtzeit, per Antippen abkürzbar.
     Die Uhr läuft in gateStep (aus stepBattle, Echtzeit): der Kampf geht auch ohne Zeichnen weiter (tests/sim-unabhaengig.js).
     Phase 1 (0–0,6 s) Bruch: gezackter Raumriss wächst von der Mitte, Energie-Fäden und Mikro-Funken ziehen zur Bruchlinie.
     Phase 2 (0,6–1,8 s) Aufweiten: Spalt öffnet sich zur Linse mit Indigo-/Violett-Kern (Nebel, Sterne in drei Tiefen), Cyan-Bruchkanten mit
       Nebenrissen, Gold-/Weiß-Entladungen laufen die Ränder entlang, Äther-Teilchen steigen auf, ein Schockwellen-Ring.
     Phase 3 (1,8–2,7 s) Impuls: Lichtsäule und Blitz aus dem Kern, Sterne strecken sich, der Riss weitet sich über das Feld und blendet in den Kampf über.
   · Äther-Schimmer der Riege-Bosse (mark): Halo, gebrochener Ring, Funken, je Boss ein eigenes Zeichen; Körper über body() (vorhandene Zeichnung, Äther-Farben).
   · Äther-Stoß beim Phasen-Angriff eines Riege-Bosses (burst, fxDraw): Ringe, Riss, Splitter; 4 feste Plätze.
   · Äther-Tönung des Kampffelds ab Ebene 6000 (tint).
   Alle Puffer werden einmal beim Laden angelegt (Float32Array/Float64Array/Int32Array), auch Uhr und Zähler: im Bild werden nur Zahlen in feste
   Felder geschrieben. Leuchtpunkte sind 5 kleine vorgezeichnete Leinwände (je 64×64, fest, nicht im Wächter).
   Zwischen „BILD-SCHLEIFE“ und „ENDE BILD-SCHLEIFE“ keine neuen Objekte, Listen, Funktionen, Verläufe oder Zeichenketten (CLAUDE.md §36). */
const AEFX=(()=>{
  const FZ=Object.freeze;
  const CFG=FZ({
    T:2.7,            /* Gesamtdauer in s (Echtzeit, unabhängig vom Spieltempo und vom Hit-Stop) */
    P1:.6,P2:1.8,     /* Phasengrenzen: Bruch bis 0,6 s, Aufweiten bis 1,8 s, danach Impuls und Übergang */
    open:1.0,         /* Dauer des Aufweitens in s (ab P1) */
    skip:2.3,         /* Antippen springt hierher (weiche Ausblendung), zweites Antippen beendet sofort */
    fadeAt:2.05,      /* ab hier blendet der Riss in den Kampf über */
    dtMax:.05,        /* größter Zeitschritt je Bild (kein Sprung nach Pausen) */
    len:.37,          /* halbe Risslänge (Anteil der Feldhöhe) */
    wid:.16,          /* halbe Rissbreite bei voller Öffnung (Anteil der Feldbreite, höchstens .3 der Höhe) */
    tilt:.16,         /* Neigung der Rissachse in rad */
    cy:.47,           /* Rissmitte (Anteil der Feldhöhe) */
    dim:.62,          /* größte Abdunklung des Kampffelds */
    N:48,SIDE:12,THR:12,SPK:42,STAR:72,NEB:6,RUN:6,ARC:3,PART:110,
    BURST:4,bdur:.95,  /* Äther-Stöße: feste Plätze und Dauer in s (Kampfzeit) */
    spawn:80,         /* aufsteigende Teilchen je s (Phase 2 und 3) */
    lowK:.5           /* Sparsam (GQ>=2): Anteil der Teilchen, Nebenrisse und Sterne */
  });
  /* Farben (#rrggbb): Kern Indigo/Violett, Kanten Cyan/Türkis, Entladung Gold/Weiß */
  const COL=FZ({dim:'#05020e',core:'#0b0624',core2:'#170a3c',rim:'#6b34e8',cy:'#46f4ff',tq:'#1fd8cc',wh:'#ffffff',gd:'#ffd36a',gl:'#fff1c2',vi:'#b48cff',ind:'#3b23a8',flash:'#eee6ff'});
  const TAU=Math.PI*2;
  /* ---- Leuchtpunkte (einmal beim Laden) ---- */
  const GL=[null,null,null,null,null];         /* 0 weiß, 1 cyan, 2 violett, 3 gold, 4 indigo */
  function mkGlow(r,g,b){const s=document.createElement('canvas');s.width=s.height=64;const k=s.getContext('2d'),q=k.createRadialGradient(32,32,0,32,32,32);
    q.addColorStop(0,'rgba('+r+','+g+','+b+',1)');q.addColorStop(.28,'rgba('+r+','+g+','+b+',.55)');q.addColorStop(.62,'rgba('+r+','+g+','+b+',.14)');q.addColorStop(1,'rgba('+r+','+g+','+b+',0)');
    k.fillStyle=q;k.fillRect(0,0,64,64);return s}
  if(typeof document!=='undefined'&&document.createElement){try{GL[0]=mkGlow(255,255,255);GL[1]=mkGlow(70,244,255);GL[2]=mkGlow(150,90,255);GL[3]=mkGlow(255,211,106);GL[4]=mkGlow(70,40,190)}catch(e){}}
  /* ---- Puffer (einmal angelegt) ---- */
  const N=CFG.N;
  const CJ=new Float32Array(N),LJ=new Float32Array(N),RJ=new Float32Array(N),KN=new Float32Array(N);   /* Zacken der Bruchlinie und der beiden Kanten, Stützwerte */
  const XL=new Float32Array(N),YL=new Float32Array(N),XR=new Float32Array(N),YR=new Float32Array(N);   /* Kantenpunkte des aktuellen Bildes */
  const SD=new Float32Array(CFG.SIDE*8);     /* Nebenrisse: Wurzel, Seite, Winkel, Länge, 3 Zacken, Verzögerung */
  const TH=new Float32Array(CFG.THR*6);      /* Energie-Fäden: Winkel, Abstand, Krümmung, Ziel, Verzögerung, Farbe */
  const SK=new Float32Array(CFG.SPK*5);      /* Mikro-Funken: Lage, Abstand, Tempo, Phase, Größe */
  const ST=new Float32Array(CFG.STAR*4);     /* Sterne im Kern: quer, längs, Tiefe, Phase */
  const NB=new Float32Array(CFG.NEB*5);      /* Nebel im Kern: quer, längs, Größe, Farbe, Phase */
  const RN=new Float32Array(CFG.RUN*4);      /* Entladungen: Seite, Start, Tempo, Länge */
  const PA=new Float32Array(CFG.PART*8);     /* Teilchen: x, y, vx, vy, Leben, Dauer, Größe, Farbe */
  const BU=new Float32Array(CFG.BURST*6);   /* Äther-Stöße: x, y, Maßstab, Zeit, Zeichen, Keim */
  /* Zustand in festen Feldern (keine Kommazahlen in Variablen, die je Bild neu geschrieben würden) */
  const S=new Float64Array(12);   /* 0 Zeit t, 1 Teilchen-Takt, 2 Breite, 3 Höhe, 4 Mitte x, 5 Mitte y, 6 halbe Länge, 7 halbe Breite, 8 sin, 9 cos, 10 Schriftgröße */
  const I=new Int32Array(10);     /* 0 läuft, 1 Teilchen, 2 Bilder, 3 Antippen, 4 Phase, 5 Teilchen-Spitze, 6 sparsam, 7 Keim, 8 Stöße gesamt */
  const RS=new Uint32Array(1);    /* xorshift-Zustand */
  function rnd(){let x=RS[0];x^=x<<13;x^=x>>>17;x^=x<<5;RS[0]=x;return RS[0]/4294967296}
  function hash(a,b){let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
  /* Texte entstehen nur in gateStart und layout (nie im Bild) */
  let title='ÄTHER',sub='',font1='900 40px Cinzel, Georgia, serif',font2='800 14px Nunito, sans-serif';
  const clamp=v=>v<0?0:v>1?1:v;
  const eOut=v=>{v=clamp(v);return 1-(1-v)*(1-v)*(1-v)};
  const eIn=v=>{v=clamp(v);return v*v*v};
  const eIO=v=>{v=clamp(v);return v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2};
  /* Kantige Bruchform: Stützwerte alle K Punkte, dazwischen gerade Stücke (Kristallbruch), dazu feines Rauschen */
  function knots(A,K,amp,fine){for(let i=0;i<N;i+=K)KN[i]=(rnd()-.5)*amp;KN[N-1]=(rnd()-.5)*amp;
    for(let i=0;i<N;i++){const j=i-i%K,j2=Math.min(N-1,j+K),f=j2>j?(i-j)/(j2-j):0;A[i]=KN[j]+(KN[j2]-KN[j])*f+(rnd()-.5)*fine}}
  /* Übergang starten (einmal, nicht im Bild): Geometrie aus dem Keim, Texte einmal übernehmen. o = {seed, title, sub} */
  function gateStart(o){o=o||{};const sd=((o.seed|0)||6000)>>>0||1;I[7]=sd;RS[0]=(sd^0x9e3779b9)>>>0||1;
    for(let i=0;i<8;i++)rnd();
    knots(CJ,4,1.05,.12);knots(LJ,3,1.0,.1);knots(RJ,5,1.0,.1);
    for(let k=0;k<5;k++){const i=3+Math.floor(rnd()*(N-6));if(k%2)LJ[i]+=.9+rnd()*.6;else RJ[i]+=.9+rnd()*.6}   /* einzelne scharfe Zähne */
    for(let k=0;k<CFG.SIDE;k++){const o2=k*8,side=k%2?1:-1;SD[o2]=4+Math.floor(rnd()*(N-8));SD[o2+1]=side;SD[o2+2]=(rnd()-.5)*1.2;SD[o2+3]=.45+rnd()*.85;
      SD[o2+4]=(rnd()-.5);SD[o2+5]=(rnd()-.5);SD[o2+6]=(rnd()-.5);SD[o2+7]=rnd()*.45}
    for(let k=0;k<CFG.THR;k++){const o2=k*6;TH[o2]=k/CFG.THR*TAU+rnd()*.4;TH[o2+1]=.75+rnd()*.7;TH[o2+2]=(rnd()-.5)*1.4;TH[o2+3]=-.85+rnd()*1.7;TH[o2+4]=rnd()*.22;TH[o2+5]=k%3}
    for(let k=0;k<CFG.SPK;k++){const o2=k*5;SK[o2]=-.95+rnd()*1.9;SK[o2+1]=(rnd()-.5)*2;SK[o2+2]=.6+rnd()*.9;SK[o2+3]=rnd()*TAU;SK[o2+4]=1+rnd()*2}
    for(let k=0;k<CFG.STAR;k++){const o2=k*4;ST[o2]=(rnd()-.5)*2;ST[o2+1]=(rnd()-.5)*2;ST[o2+2]=k%3===0?.35:k%3===1?.65:1;ST[o2+3]=rnd()*TAU}
    for(let k=0;k<CFG.NEB;k++){const o2=k*5;NB[o2]=(rnd()-.5)*1.1;NB[o2+1]=(rnd()-.5)*1.4;NB[o2+2]=.55+rnd()*.7;NB[o2+3]=k%3;NB[o2+4]=rnd()*TAU}
    for(let k=0;k<CFG.RUN;k++){const o2=k*4;RN[o2]=k%2?1:-1;RN[o2+1]=-1+rnd()*2;RN[o2+2]=(.55+rnd()*.6)*(k%3===1?-1:1);RN[o2+3]=.12+rnd()*.1}
    title=typeof o.title==='string'&&o.title?o.title:'ÄTHER';sub=typeof o.sub==='string'?o.sub:'';
    I[0]=1;I[1]=0;I[2]=0;I[4]=1;I[5]=0;S[0]=0;S[1]=0;S[2]=0;S[3]=0;return true}
  /* Uhr des Übergangs (Echtzeit, aus stepBattle). false = läuft nicht (mehr). */
  function gateStep(dt){if(!I[0])return false;S[0]+=dt>0?(dt>CFG.dtMax?CFG.dtMax:dt):0;if(S[0]>=CFG.T){S[0]=CFG.T;I[0]=0;I[1]=0;return false}I[4]=phaseOf(S[0]);return true}
  /* Antippen: erst in die weiche Ausblendung springen, beim zweiten Mal sofort beenden */
  function gateSkip(){if(!I[0])return false;I[3]++;if(S[0]<CFG.skip)S[0]=CFG.skip;else{S[0]=CFG.T;I[0]=0;I[1]=0}I[4]=phaseOf(S[0]);return true}
  const gateOn=()=>I[0]===1;
  const phaseOf=v=>v<CFG.P1?1:v<CFG.P2?2:3;
  const gatePhase=()=>I[0]?phaseOf(S[0]):0;
  const gateT=()=>S[0];
  function reset(){I[0]=0;I[1]=0;S[0]=0;S[1]=0;for(let k=0;k<CFG.BURST;k++)BU[k*6+3]=9}
  function layout(w,h){S[2]=w;S[3]=h;S[4]=w*.5;S[5]=h*CFG.cy;S[6]=h*CFG.len;S[7]=Math.min(w*CFG.wid,h*.3);S[8]=Math.sin(CFG.tilt);S[9]=Math.cos(CFG.tilt);
    const fs=Math.max(26,Math.min(54,Math.round(Math.min(w,h)*.12)));S[10]=fs;font1='900 '+fs+'px Cinzel, Georgia, serif';font2='800 '+Math.max(11,Math.round(fs*.34))+'px Nunito, sans-serif'}
  /* Körper eines Riege-Bosses: die vorhandene Zeichnung (draw.js) mit Äther-Farben. Einmal je Gegner angelegt, danach nur Nachschlagen. */
  function body(f){const d=f.__aeb;if(d&&d.__of===f)return d;const b=typeof AETH!=='undefined'?AETH.get(f.type):null;if(!b)return f;
    const a=Object.create(f,{type:{value:b.dr},pal:{value:b.pal},named:{value:false},__of:{value:f}});f.__aeb=a;return a}
  /* Äther-Stoß beim Phasen-Angriff (aus bossPhase, nicht im Bild): ältester Platz wird überschrieben */
  function burst(x,y,s,sg){let k=0,best=-1;for(let i=0;i<CFG.BURST;i++){const tt=BU[i*6+3];if(tt>best){best=tt;k=i}}
    const o=k*6;BU[o]=x;BU[o+1]=y;BU[o+2]=s>0?s:1;BU[o+3]=0;BU[o+4]=sg|0;BU[o+5]=(I[8]++)&1023;return k}
  reset();
  /* ---- BILD-SCHLEIFE: keine neuen Objekte, keine Pfeilfunktionen, kein push/map/filter/slice, keine Verläufe ---- */
  /* Kantenpunkte für Öffnung op und Maßstab k (in XL/YL/XR/YR) */
  function edges(op,k,amp){const cx=S[4],cy=S[5],HL=S[6],HW=S[7],sA=S[8],cA=S[9];
    for(let i=0;i<N;i++){const s=-1+2*i/(N-1),px=cx+s*HL*sA,py=cy-s*HL*cA,pr=Math.pow(1-s*s,.62),j=CJ[i]*amp,
      w=HW*op*pr,el=j-(w+LJ[i]*HW*.2*op*pr),er=j+(w+RJ[i]*HW*.2*op*pr);
      XL[i]=cx+(px+el*cA-cx)*k;YL[i]=cy+(py+el*sA-cy)*k;XR[i]=cx+(px+er*cA-cx)*k;YR[i]=cy+(py+er*sA-cy)*k}}
  function glowAt(c,g,x,y,r,a){if(!g||a<=.003||r<=.5)return;c.globalAlpha=a>1?1:a;c.drawImage(g,x-r,y-r,r*2,r*2)}
  /* Linie entlang einer Kante von Index i0 bis i1 (Bruchteile erlaubt) */
  function edgePath(c,X,Y,f0,f1){if(f1<=f0)return;let i=Math.floor(f0);const a=f0-i;const x0=X[i]+(X[Math.min(N-1,i+1)]-X[i])*a,y0=Y[i]+(Y[Math.min(N-1,i+1)]-Y[i])*a;
    c.moveTo(x0,y0);i++;for(;i<=f1&&i<N;i++)c.lineTo(X[i],Y[i]);const j=Math.floor(f1);if(j<N-1){const b=f1-j;c.lineTo(X[j]+(X[j+1]-X[j])*b,Y[j]+(Y[j+1]-Y[j])*b)}}
  function lens(c){c.beginPath();c.moveTo(XL[0],YL[0]);for(let i=1;i<N;i++)c.lineTo(XL[i],YL[i]);for(let i=N-1;i>=0;i--)c.lineTo(XR[i],YR[i]);c.closePath()}
  function spawnPart(){const pn=I[1];if(pn>=CFG.PART)return;const o=pn*8,i=1+Math.floor(rnd()*(N-2)),sd=rnd()<.5;
    PA[o]=(sd?XL[i]:XR[i])+(rnd()-.5)*6;PA[o+1]=(sd?YL[i]:YR[i])+(rnd()-.5)*6;PA[o+2]=(sd?-1:1)*(6+rnd()*22);PA[o+3]=-(28+rnd()*60);
    PA[o+5]=.7+rnd()*.8;PA[o+4]=PA[o+5];PA[o+6]=2+Math.floor(rnd()*2);PA[o+7]=Math.floor(rnd()*3);I[1]=pn+1;if(I[1]>I[5])I[5]=I[1]}
  /* Ein Bild des Übergangs. w/h = Feldgröße in Zeicheneinheiten, dt = Echtzeit in s. Gibt false zurück, wenn nichts (mehr) zu zeichnen ist. */
  function gateDraw(c,w,h,dt){if(!I[0])return false;
    dt=dt>0?(dt>CFG.dtMax?CFG.dtMax:dt):0;I[2]++;
    if(w!==S[2]||h!==S[3])layout(w,h);
    I[6]=typeof GQ!=='undefined'&&GQ>=2?1:0;
    const t=S[0],cx=S[4],cy=S[5],HL=S[6],HW=S[7],sA=S[8],cA=S[9],fs1=S[10],lowQ=I[6];
    const g1=eOut(t/CFG.P1),op=t<CFG.P1?0:eOut((t-CFG.P1)/CFG.open)*(t>CFG.P1+CFG.open?1+.035*Math.sin((t-CFG.P1-CFG.open)*9):1),
      k3=t<1.95?1:1+.9*eIn((t-1.95)/.6),ga=t<CFG.fadeAt?1:1-eIO((t-CFG.fadeAt)/(CFG.T-CFG.fadeAt)),
      dimA=(t<CFG.P1?.32*g1:t<CFG.P2?.32+(CFG.dim-.32)*op:CFG.dim)*ga,
      fl=t<1.8?0:t<1.92?(t-1.8)/.12*.55:.55*(1-eOut((t-1.92)/.55)),amp=HW*.32*(1+.4*op);
    c.save();
    /* Abdunkeln */
    c.globalCompositeOperation='source-over';c.globalAlpha=dimA;c.fillStyle=COL.dim;c.fillRect(0,0,w,h);
    edges(op,k3,amp);
    c.globalCompositeOperation='lighter';
    /* Hof hinter dem Riss */
    glowAt(c,GL[4],cx,cy,HL*(1.05+.5*op)*k3,(.25+.55*op)*ga);
    glowAt(c,GL[2],cx,cy,HL*(.55+.45*op)*k3,(.15+.45*op)*ga);
    /* Phase 1: Energie-Fäden ziehen zur Bruchlinie */
    if(t<.8){c.lineWidth=1.3;c.lineCap='round';
      for(let k=0;k<CFG.THR;k++){const o=k*6,q=eOut((t-TH[o+4])/.5);if(q<=0||q>=1)continue;
        const ti=Math.round((TH[o+3]+1)*.5*(N-1)),tx=(XL[ti]+XR[ti])*.5,ty=(YL[ti]+YR[ti])*.5,R=TH[o+1]*HL,
          sx=cx+Math.cos(TH[o])*R,sy=cy+Math.sin(TH[o])*R*.8,px=sx+(tx-sx)*q,py=sy+(ty-sy)*q,
          mx=(px+tx)*.5+(ty-py)*TH[o+2]*(1-q),my=(py+ty)*.5-(tx-px)*TH[o+2]*(1-q);
        c.globalAlpha=Math.sin(q*Math.PI)*.85;c.strokeStyle=TH[o+5]===0?COL.cy:TH[o+5]===1?COL.vi:COL.gl;
        c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(mx,my,tx,ty);c.stroke();glowAt(c,GL[1],px,py,5,c.globalAlpha*.8)}}
    /* Phase 1: Mikro-Funken laufen zur Linie */
    if(t>.05&&t<.95){const n=lowQ?CFG.SPK>>1:CFG.SPK;
      for(let k=0;k<n;k++){const o=k*5,q=clamp((t-.05)*SK[o+2]/.7),fi=(SK[o]+1)*.5*(N-1),i=Math.floor(fi);if(Math.abs(SK[o])>g1)continue;
        const bx=(XL[i]+XR[i])*.5,by=(YL[i]+YR[i])*.5,off=SK[o+1]*HW*1.3*(1-q)*(1-q),x=bx+off*cA,y=by+off*sA,tw=.5+.5*Math.sin(t*22+SK[o+3]);
        c.globalAlpha=(1-q*.6)*tw*(t>.8?(.95-t)/.15:1);c.fillStyle=k%4===0?COL.gd:k%2?COL.cy:COL.wh;const s=SK[o+4];c.fillRect(x-s*.5,y-s*.5,s,s)}}
    /* Kern (ab Phase 2): Linse mit Nebel und Sternen in drei Tiefen */
    if(op>.01){
      c.globalCompositeOperation='source-over';lens(c);c.globalAlpha=.97*ga;c.fillStyle=COL.core;c.fill();
      c.save();c.clip();
      c.globalAlpha=.55*ga;c.fillStyle=COL.core2;c.fillRect(cx-HW*2*k3,cy-HL*1.1*k3,HW*4*k3,HL*2.2*k3);
      c.globalCompositeOperation='lighter';
      for(let k=0;k<CFG.NEB;k++){const o=k*5,dr=Math.sin(t*.9+NB[o+4])*.08,u=(NB[o]+dr)*HW*op,v=(NB[o+1]-dr)*HL*.8,
          x=cx+(u*cA+v*sA)*k3,y=cy+(u*sA-v*cA)*k3;
        glowAt(c,NB[o+3]===0?GL[2]:NB[o+3]===1?GL[4]:GL[1],x,y,HW*NB[o+2]*(.9+.6*op)*k3,(NB[o+3]===2?.16:.42)*op*ga)}
      /* Tiefe: ferne Helligkeit in der Mitte, langsam pulsierend */
      glowAt(c,GL[2],cx,cy,HW*(.9+.35*Math.sin(t*2.3))*op*k3,.55*op*ga);glowAt(c,GL[0],cx,cy,HW*.38*op*k3,(.22+.12*Math.sin(t*3.1))*op*ga);
      const ns=lowQ?CFG.STAR>>1:CFG.STAR,warp=t>1.85?eIn((t-1.85)/.5):0;c.fillStyle=COL.wh;c.strokeStyle=COL.wh;c.lineWidth=1;
      for(let k=0;k<ns;k++){const o=k*4,z=ST[o+2],zf=1+(t-CFG.P1)*.16/z,u=ST[o]*HW*1.05*op*zf,v=ST[o+1]*HL*.92*zf,
          x=cx+(u*cA+v*sA)*k3,y=cy+(u*sA-v*cA)*k3,tw=.55+.45*Math.sin(t*(3+z*4)+ST[o+3]),s=z<.5?2.6:z<.8?1.6:1;
        c.globalAlpha=(z<.5?.95:.65)*tw*op*ga;c.fillStyle=k%9===0?COL.gd:k%5===0?COL.cy:COL.wh;
        if(warp>0){const dx=(x-cx)*warp*.6/z,dy=(y-cy)*warp*.6/z;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke()}
        else c.fillRect(x-s*.5,y-s*.5,s,s)}
      /* inneres Randlicht */
      c.globalAlpha=.4*op*ga;c.strokeStyle=COL.rim;c.lineWidth=Math.max(4,HW*.22);lens(c);c.stroke();
      if(fl>0){c.globalAlpha=fl*1.2;c.fillStyle=COL.flash;c.fillRect(cx-HW*3*k3,cy-HL*1.2*k3,HW*6*k3,HL*2.4*k3)}
      c.restore();c.globalCompositeOperation='lighter'}
    /* Bruchkanten: Hof, Cyan/Türkis, weiße Haarlinie (Phase 1 eine Linie, die mit g1 wächst) */
    {const f0=(1-g1)*.5*(N-1),f1=(N-1)-f0,ea=ga*(t>2.2?1-eOut((t-2.2)/.4):1);
      for(let pass=0;pass<3;pass++){
        c.lineCap='round';c.lineJoin='round';
        c.lineWidth=pass===0?7+4*op:pass===1?2.4+.6*op:1;c.strokeStyle=pass===0?COL.cy:pass===1?COL.tq:COL.wh;
        c.globalAlpha=(pass===0?.22:pass===1?.95:.9)*ea*(t<CFG.P1?.7+.3*Math.sin(t*40):1);
        c.beginPath();edgePath(c,XL,YL,f0,f1);if(op>.01)edgePath(c,XR,YR,f0,f1);c.stroke()}
      if(t<CFG.P1+.1){glowAt(c,GL[1],XL[Math.round(f0)],YL[Math.round(f0)],10,.8*ea);glowAt(c,GL[1],XL[Math.round(f1)],YL[Math.round(f1)],10,.8*ea)}
      if(t>.48&&t<.72)glowAt(c,GL[0],cx,cy,HL*.5,(1-Math.abs(t-.6)/.12)*.5)}
    /* Nebenrisse an den Kanten */
    if(op>.08){const ns=lowQ?CFG.SIDE>>1:CFG.SIDE;c.lineWidth=1.3;c.strokeStyle=COL.cy;
      for(let k=0;k<ns;k++){const o=k*8,q=eOut((op-SD[o+7])/.55);if(q<=0)continue;const i=SD[o]|0,sd=SD[o+1],X=sd<0?XL:XR,Y=sd<0?YL:YR,
          a=SD[o+2],L=SD[o+3]*HW*1.15*q*k3,dx=cA*sd,dy=sA*sd,ux=dx*Math.cos(a)-dy*Math.sin(a),uy=dx*Math.sin(a)+dy*Math.cos(a);
        c.globalAlpha=.85*ga*(t>2.2?1-eOut((t-2.2)/.4):1);c.beginPath();c.moveTo(X[i],Y[i]);
        for(let m=1;m<=3;m++){const f=m/3,jj=SD[o+3+m]*L*.35;c.lineTo(X[i]+ux*L*f-uy*jj,Y[i]+uy*L*f+ux*jj)}c.stroke()}}
    /* Gold-/Weiß-Entladungen entlang der Ränder und kurze Sprünge über den Spalt */
    if(t>.85&&op>.2){const ea=ga*(t>2.25?1-eOut((t-2.25)/.4):1);
      for(let k=0;k<CFG.RUN;k++){const o=k*4,sd=RN[o],X=sd<0?XL:XR,Y=sd<0?YL:YR;let s=RN[o+1]+RN[o+2]*(t-.85);s=((s+1)%2+2)%2-1;
        const f=(s*.9+1)*.5*(N-1),L=RN[o+3]*(N-1),a=Math.max(0,f-L),b=Math.min(N-1,f);
        c.strokeStyle=COL.gd;c.lineWidth=3.2;c.globalAlpha=.85*ea;c.beginPath();edgePath(c,X,Y,a,b);c.stroke();
        c.strokeStyle=COL.wh;c.lineWidth=1.2;c.globalAlpha=ea;c.beginPath();edgePath(c,X,Y,(a+b)*.5,b);c.stroke();
        const hi=Math.min(N-1,Math.round(b));glowAt(c,GL[3],X[hi],Y[hi],9,.9*ea)}
      const bucket=Math.floor(t/.09);c.lineWidth=1.3;
      for(let k=0;k<CFG.ARC;k++){if(hash(bucket,k+I[7])>.62)continue;const i=4+Math.floor(hash(bucket,k*7+3)*(N-8)),x0=XL[i],y0=YL[i],x1=XR[i],y1=YR[i];
        c.strokeStyle=k%2?COL.wh:COL.gl;c.globalAlpha=.8*ea;c.beginPath();c.moveTo(x0,y0);
        for(let m=1;m<5;m++){const f=m/5,jj=(hash(bucket*5+m,k)-.5)*HW*.35;c.lineTo(x0+(x1-x0)*f-sA*jj*2,y0+(y1-y0)*f+cA*jj)}c.lineTo(x1,y1);c.stroke()}}
    /* Schockwellen-Ring (einmal in Phase 2) und Impuls-Ring (Phase 3) */
    if(t>.72&&t<1.55){const q=(t-.72)/.83,r=HW*.6+q*Math.max(w,h)*.55;c.strokeStyle=COL.cy;c.lineWidth=4*(1-q)+1;c.globalAlpha=.7*(1-q)*(1-q);
      c.beginPath();c.ellipse(cx,cy,r,r*.62,0,0,TAU);c.stroke();c.strokeStyle=COL.wh;c.lineWidth=1;c.globalAlpha*=.8;c.beginPath();c.ellipse(cx,cy,r*.93,r*.58,0,0,TAU);c.stroke()}
    if(t>1.8&&t<2.45){const q=(t-1.8)/.65,r=HW+eOut(q)*Math.max(w,h)*.8;c.strokeStyle=COL.gl;c.lineWidth=5*(1-q)+1;c.globalAlpha=.75*(1-q);
      c.beginPath();c.arc(cx,cy,r,0,TAU);c.stroke()}
    /* Lichtsäule aus dem Kern (Phase 3) */
    if(t>1.78&&t<2.5){const q=clamp((t-1.78)/.72),a=(q<.2?q/.2:1-eOut((q-.2)/.8))*.9,bw=HW*(.5+2.6*eOut(q));
      if(GL[0]){c.globalAlpha=a;c.drawImage(GL[0],cx-bw,cy-HL*1.45,bw*2,HL*2.9);c.globalAlpha=a*.7;c.drawImage(GL[1],cx-bw*1.7,cy-HL*1.2,bw*3.4,HL*2.4)}}
    /* Aufsteigende Äther-Teilchen (Puffer mit fester Größe, Entfernen durch Tauschen mit dem letzten) */
    if(t>.7&&t<2.3&&op>.1){S[1]+=dt*CFG.spawn*(lowQ?CFG.lowK:1);while(S[1]>=1){S[1]-=1;spawnPart()}}
    for(let k=0;k<I[1];k++){const o=k*8;PA[o+4]-=dt;if(PA[o+4]<=0){I[1]--;const l=I[1]*8;if(k<I[1]){for(let m=0;m<8;m++)PA[o+m]=PA[l+m]}k--;continue}
      PA[o]+=PA[o+2]*dt+Math.sin(t*4+k)*.25;PA[o+1]+=PA[o+3]*dt;PA[o+2]*=.985;
      const q=PA[o+4]/PA[o+5],s=PA[o+6];c.globalAlpha=(q<.3?q/.3:1)*.9*ga;c.fillStyle=PA[o+7]===0?COL.vi:PA[o+7]===1?COL.cy:COL.gd;
      c.fillRect(Math.round(PA[o]/2)*2,Math.round(PA[o+1]/2)*2,s,s)}
    /* Blitz über das ganze Feld (Phase 3), weich, ohne die Anzeige dauerhaft zu verdecken */
    if(fl>0){c.globalCompositeOperation='source-over';c.globalAlpha=fl*.42;c.fillStyle=COL.flash;c.fillRect(0,0,w,h)}
    /* Titel über dem Kern */
    if(t>.95&&t<2.4){const q=t<1.25?(t-.95)/.3:t>2.05?1-(t-2.05)/.35:1,a=clamp(q);
      c.globalCompositeOperation='source-over';c.textAlign='center';c.textBaseline='middle';c.font=font1;c.lineJoin='round';
      const ty=cy+fs1*.05,sc=1+.04*(t-.95);c.globalAlpha=a;c.save();c.translate(cx,ty);c.scale(sc,sc);
      c.lineWidth=Math.max(4,fs1*.14);c.strokeStyle=COL.core;c.strokeText(title,0,0);c.fillStyle=COL.gl;c.fillText(title,0,0);
      c.globalCompositeOperation='lighter';c.globalAlpha=a*.35;c.fillStyle=COL.cy;c.fillText(title,0,-1);c.globalCompositeOperation='source-over';
      if(sub){c.font=font2;c.globalAlpha=a*.95;c.lineWidth=4;c.strokeStyle=COL.core;c.strokeText(sub,0,fs1*.78);c.fillStyle=COL.cy;c.fillText(sub,0,fs1*.78)}
      c.restore()}
    c.restore();return true}
  /* ---- Äther-Schimmer der Riege-Bosse: hinten (vor dem Körper, front 0) und vorn (nach dem Körper, front 1).
     x/y = Fußpunkt, s = Maßstab der Figur (foePos().s), Zeichen f.aeS (0–5) und Kreis f.aeR aus aether.js ---- */
  function mark(c,f,x,y,s,t2,front){if(!f)return;const a=(f.alpha==null?1:f.alpha)*(1-(f.die>0?(f.die>1?1:f.die):0));if(a<.05)return;
    const R=(f.r>0?f.r:40)*s,sg=f.aeS|0,rk=f.aeR|0,by=y-R*.95,lo=typeof GQ!=='undefined'&&GQ>=2,rr=rk>1?1+Math.min(.3,(rk-1)*.06):1;
    c.save();c.globalCompositeOperation='lighter';
    if(!front){
      glowAt(c,GL[4],x,by,R*2.5*rr,.55*a);glowAt(c,GL[2],x,by,R*1.6*rr,.32*a*(.8+.2*Math.sin(t2*2.1)));
      /* gebrochener Ring hinter dem Körper (kein Kopfschmuck) */
      const nseg=lo?5:7,rot=t2*.35*(sg%2?-1:1),Rr=R*1.32*rr;c.lineCap='round';
      for(let k=0;k<nseg;k++){const a0=rot+k*TAU/nseg,a1=a0+TAU/nseg*.62;c.strokeStyle=k%3===0?COL.gd:COL.cy;c.lineWidth=k%3===0?2.6:1.8;c.globalAlpha=(.45+.25*Math.sin(t2*3+k))*a;
        c.beginPath();c.ellipse(x,by,Rr,Rr*.42,0,a0,a1);c.stroke()}
      if(sg===2){c.globalCompositeOperation='source-over';c.fillStyle=COL.ind;
        for(let k=0;k<6;k++){const q=((t2*.45+k/6)%1),px=x+Math.sin(k*2.4+t2)*R*.9,py=by-R*.6+q*R*1.9;c.globalAlpha=(1-q)*.6*a;c.fillRect(px-2,py-2,4,4)}
        c.globalCompositeOperation='lighter'}
      if(sg===3){c.strokeStyle=COL.gl;c.lineWidth=2;c.globalAlpha=.55*a;const h1=t2*1.6,h2=t2*.4;
        c.beginPath();c.moveTo(x,by);c.lineTo(x+Math.cos(h1)*Rr*.9,by+Math.sin(h1)*Rr*.38);c.moveTo(x,by);c.lineTo(x+Math.cos(h2)*Rr*.6,by+Math.sin(h2)*Rr*.25);c.stroke();
        c.fillStyle=COL.cy;for(let k=0;k<12;k++){const q=k*TAU/12;c.fillRect(x+Math.cos(q)*Rr-1,by+Math.sin(q)*Rr*.42-1,2,2)}}}
    else{
      const ns=(lo?3:5)+(rk>2?1:0);
      for(let k=0;k<ns;k++){const q=t2*(1.1+k*.13)+k*1.7,px=x+Math.cos(q)*R*1.15*rr,py=by+Math.sin(q*1.3)*R*.9,tw=.5+.5*Math.sin(t2*5+k*2);
        c.globalAlpha=(.35+.5*tw)*a;c.fillStyle=k%2?COL.gl:COL.cy;const z=1.5+tw*2;
        if(sg===1){c.beginPath();c.moveTo(px,py-z*2);c.lineTo(px+z*.6,py);c.lineTo(px,py+z*2);c.lineTo(px-z*.6,py);c.closePath();c.fill();c.beginPath();c.moveTo(px-z*2,py);c.lineTo(px,py+z*.6);c.lineTo(px+z*2,py);c.lineTo(px,py-z*.6);c.closePath();c.fill()}
        else c.fillRect(px-z*.5,py-z*.5,z,z)}
      if(sg===0){c.strokeStyle=COL.vi;c.lineWidth=1;for(let k=0;k<5;k++){const q=k*TAU/5+t2*.3,sx=x+Math.cos(q)*R*1.3,sy=by+Math.sin(q)*R*.55;c.globalAlpha=(.25+.2*Math.sin(t2*2+k))*a;
          c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(x+Math.cos(q+.6)*R*.5,by+Math.sin(q+.6)*R*.3,x,by);c.stroke()}}
      if(sg===4||!lo){const b=Math.floor(t2/.11);if(hash(b,f.i|0)<(sg===4?.75:.3)){const q=hash(b,7)*TAU,x0=x+Math.cos(q)*R*.75,y0=by+Math.sin(q)*R*.8;
          c.strokeStyle=sg===4?COL.cy:COL.wh;c.lineWidth=1.4;c.globalAlpha=.85*a;c.beginPath();c.moveTo(x0,y0);
          for(let m=1;m<4;m++)c.lineTo(x0+Math.cos(q)*m*R*.13+(hash(b,m)-.5)*R*.22,y0+Math.sin(q)*m*R*.13+(hash(b,m+9)-.5)*R*.22);c.stroke()}}
      if(sg===5){c.fillStyle=COL.gd;const z=4+(rk>3?1:0);for(let k=0;k<6;k++){const q=t2*.7+k*TAU/6,px=x+Math.cos(q)*R*1.45*rr,py=by+Math.sin(q)*R*.5*rr;
          c.globalAlpha=(.55+.3*Math.sin(t2*3+k))*a;c.beginPath();c.moveTo(px,py-z);c.lineTo(px+z*.55,py);c.lineTo(px,py+z);c.lineTo(px-z*.55,py);c.closePath();c.fill()}}}
    c.restore()}
  /* ---- Äther-Stöße (Phasen-Angriff): Ringe, senkrechter Riss am Boss, Splitter. dt = Kampfzeit (hält beim Hit-Stop an) ---- */
  function fxDraw(c,dt){let any=0;for(let k=0;k<CFG.BURST;k++){const o=k*6;if(BU[o+3]>=CFG.bdur)continue;BU[o+3]+=dt>0?(dt>CFG.dtMax?CFG.dtMax:dt):0;const q=BU[o+3]/CFG.bdur;if(q>=1)continue;any=1;
      const x=BU[o],y=BU[o+1],s=BU[o+2],sd=BU[o+5],lo=typeof GQ!=='undefined'&&GQ>=2,a=q<.12?q/.12:1-eOut((q-.12)/.88),R=s*40,by=y-R*1.1;
      c.save();c.globalCompositeOperation='lighter';
      glowAt(c,GL[2],x,by,R*(1.6+2.4*q),.6*a);glowAt(c,GL[0],x,by,R*(.5+.5*q),.5*a*(1-q));
      c.lineCap='round';c.strokeStyle=COL.cy;c.lineWidth=3*(1-q)+1;c.globalAlpha=.8*a;c.beginPath();c.ellipse(x,y-4*s,R*(.6+3.2*eOut(q)),R*(.22+1.1*eOut(q)),0,0,TAU);c.stroke();
      c.strokeStyle=COL.vi;c.lineWidth=2;c.globalAlpha=.55*a;c.beginPath();c.ellipse(x,y-4*s,R*(.4+2.2*eOut(q)),R*(.15+.75*eOut(q)),0,0,TAU);c.stroke();
      /* senkrechter Riss durch den Boss */
      const L=R*2.6*(q<.3?eOut(q/.3):1);c.strokeStyle=COL.tq;c.lineWidth=2.4;c.globalAlpha=.9*a;c.beginPath();c.moveTo(x,by-L*.5);
      for(let m=1;m<=6;m++){const f=m/6;c.lineTo(x+(hash(sd,m)-.5)*R*.5,by-L*.5+L*f)}c.stroke();c.strokeStyle=COL.wh;c.lineWidth=1;c.stroke();
      /* Splitter in Gold und Weiß */
      if(!lo){c.fillStyle=COL.gd;for(let m=0;m<10;m++){const an=m*TAU/10+hash(sd,m+20)*.5,rd=R*(.4+2.2*eOut(q))*(.7+.3*hash(sd,m+40)),px=x+Math.cos(an)*rd,py=by+Math.sin(an)*rd*.7,z=2+2*(1-q);
          c.globalAlpha=.9*a;c.fillStyle=m%3?COL.gd:COL.wh;c.fillRect(px-z*.5,py-z*.5,z,z)}}
      c.restore()}
    return any===1}
  /* ---- Tönung des Kampffelds ab Ebene 6000 (hinter den Figuren) ---- */
  function tint(c,w,h,t2){c.save();c.globalCompositeOperation='source-over';c.globalAlpha=.2;c.fillStyle=COL.core2;c.fillRect(0,0,w,h);
    c.globalCompositeOperation='lighter';
    /* ferne Narbe des Risses am Himmel */
    const x0=w*.62,y0=h*.06,L=h*.2,pu=.18+.08*Math.sin(t2*1.3);c.lineWidth=1.4;c.strokeStyle=COL.cy;c.globalAlpha=pu;c.beginPath();c.moveTo(x0,y0);
    for(let i=1;i<=6;i++){const f=i/6;c.lineTo(x0+Math.sin(CFG.tilt)*L*f+(hash(i,11)-.5)*8,y0+L*f)}c.stroke();glowAt(c,GL[2],x0+L*.08,y0+L*.5,L*.6,pu*.8);
    const n=typeof GQ!=='undefined'&&GQ>=2?10:22;c.fillStyle=COL.wh;
    for(let i=0;i<n;i++){const sx=hash(i,3)*w,sy=hash(i,5)*h*.45,tw=.5+.5*Math.sin(t2*(1.2+hash(i,8)*2)+i);c.globalAlpha=.12+.3*tw;c.fillRect(sx,sy,1.5,1.5)}
    c.restore()}
  /* ---- ENDE BILD-SCHLEIFE ---- */
  /* Prüfwerte für Tests und den Leistungsbericht */
  const stats=()=>({on:I[0],t:S[0],phase:I[0]?phaseOf(S[0]):0,pn:I[1],maxPn:I[5],frames:I[2],skips:I[3],pool:CFG.PART,low:I[6],bursts:I[8]});
  return FZ({CFG,COL,GL,gateStart,gateStep,gateDraw,gateSkip,gateOn,gatePhase,gateT,phaseOf,reset,body,mark,burst,fxDraw,tint,stats,
    /* Puffer für die Speicher-Prüfung (fest, einmal angelegt) */
    BUF:FZ({CJ,LJ,RJ,XL,YL,XR,YR,SD,TH,SK,ST,NB,RN,PA,BU,S,I,RS})})})();
