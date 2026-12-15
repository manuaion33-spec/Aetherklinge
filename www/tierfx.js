/* tierfx.js · Prestige-Stufen 10–20: RENDERING (Zeichen-Schichten, Cache, Beschwörungs-Enthüllung, Klang, Karten-CSS).
   Daten und Auflösung (welche Schichten gelten) stehen in tiers.js. Hier steht nur, wie gezeichnet wird.
   Schichten (hinten → vorne):
     under  Aura (dunkle, satte Kontrastfläche), Boden-Lichtbalken, Bodensiegel mit Zacken
     mid    Signature-Aufbau (pro Stufe eigene Form), Strömungs-Sicheln, Flügel (spitze Federn/Kristalle), Heiligenschein, Krone/Wappen
     over   Begleiter (Planeten, Kristalle, Goldring, Relikt-Schilde)
     weapon Waffen-Saum (Flammen-/Energiezungen entlang der Klinge, Spitzenstern) – ersetzt für Stufe 10+ das alte Waffenglühen
   Alles wird normal überblendet (kein additives Weiß) und trägt eine dunkle Kontur: satte Farben statt Überstrahlen.
   Stufe bestimmt die FORM und die Metallfarbe, das ELEMENT bestimmt Farbton von Aura, Flügelspitzen, Siegelkern und Begleitern.
   Leitplanken: Siegel, Aura, Flügel, Aufbau, Ring, Kennzeichen und Begleiter sind vorab gezeichnete Bilder in einem Cache mit
   festem Eintrags-Limit (LRU, bei GUARD angemeldet). Pro Bild kostet eine Schicht ein drawImage, nichts wird im Bild neu berechnet. */

const TSPR=new Map(),TLIM=160;       // LRU: zuletzt benutztes wandert nach hinten, am Limit fliegt das älteste raus
/* Sättigung eines vorgezeichneten Bildes einmal beim Erzeugen dämpfen (sat < 1), nie pro Bild */
/* Effekt-Stil „Klar“ (PXS): Dunst weg, Deckkraft und Farben in Stufen; ebenfalls nur beim Erzeugen */
const tpx=()=>typeof PXS!=='undefined'&&PXS.on();
function tdesat(cv,sat){const px=tpx();if((!(sat<1)&&!px)||!cv||!cv.getContext)return cv;
  try{const g=cv.getContext('2d'),d=g.getImageData(0,0,cv.width,cv.height),a=d.data;
    if(sat<1)for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const l=a[i]*.299+a[i+1]*.587+a[i+2]*.114;a[i]=l+(a[i]-l)*sat;a[i+1]=l+(a[i+1]-l)*sat;a[i+2]=l+(a[i+2]-l)*sat}
    if(px)PXS.clean(a);
    g.putImageData(d,0,0)}catch(e){}return cv}
function tget(key,make,sat,arg){let v=TSPR.get(key);if(v){TSPR.delete(key);TSPR.set(key,v);return v}
  v=tdesat(make(arg),sat);TSPR.set(key,v);if(TSPR.size>TLIM)TSPR.delete(TSPR.keys().next().value);return v}
const tcv=(w,h)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv};

const TFX=(()=>{
  const TAU=Math.PI*2;
  const mixc=(a,b,k)=>{const A=hexRGB(a),B=hexRGB(b);return'#'+[0,1,2].map(i=>Math.round(A[i]+(B[i]-A[i])*k).toString(16).padStart(2,'0')).join('')};
  const rgba=(c,a)=>{const [r,g,b]=hexRGB(c);return`rgba(${r},${g},${b},${a})`};
  const ecol=el=>(typeof ELEM!=='undefined'&&ELEM[el])?ELEM[el].c:'#888888';
  /* Kontur: erst breit in dunkler/heller Kontrastfarbe, dann die Farblinie darüber → lesbar vor jedem Elementton */
  function stroke2(g,path,col,w,con){g.save();g.lineJoin='round';g.lineCap='round';
    g.strokeStyle=con.edgeCol;g.globalAlpha=con.edgeA;g.lineWidth=w+1.8;g.stroke(path);
    g.globalAlpha=1;g.strokeStyle=col;g.lineWidth=w;g.stroke(path);g.restore()}
  const circ=(r,x=0,y=0)=>{const p=new Path2D();p.arc(x,y,r,0,TAU);return p};
  function opalGrad(g,pal,x0,y0,x1,y1){const gr=g.createLinearGradient(x0,y0,x1,y1);pal.opal.forEach((c,i)=>gr.addColorStop(i/(pal.opal.length-1),c));return gr}
  const star4=(g,x,y,q)=>{g.moveTo(x,y-q*1.8);g.lineTo(x+q*.45,y-q*.45);g.lineTo(x+q*1.8,y);g.lineTo(x+q*.45,y+q*.45);g.lineTo(x,y+q*1.8);g.lineTo(x-q*.45,y+q*.45);g.lineTo(x-q*1.8,y);g.lineTo(x-q*.45,y-q*.45);g.closePath()};
  const fillEdge=(g,path,fill,p,w=1.3)=>{g.fillStyle=fill;g.fill(path);g.lineJoin='round';g.strokeStyle=rgba(p.pal.edge,.92);g.lineWidth=w;g.stroke(path)};

  /* ── Bodensiegel: Kreis-Sprite (wird beim Zeichnen flach gedrückt und gedreht). Kern = Elementfarbe, Ringe = Stufe ── */
  function sealSprite(p,N){
    const cv=tcv(N,N),g=cv.getContext('2d'),R0=N/2-3,R=p.spikes?R0*.84:R0,pal=p.pal,s=p.seal,con=p.con,ec=ecol(p.el);g.translate(N/2,N/2);
    const mainC=s==='prism'?opalGrad(g,pal,-R,-R,R,R):pal.main;
    if(p.spikes){ /* Zacken am Siegelrand: Stufe 12 sechs, 13 sechzehn, 14 vierundzwanzig (lang/kurz im Wechsel) */
      const n=p.spikes,Sp=new Path2D();for(let i=0;i<n;i++){const a=i/n*TAU-Math.PI/2,lg=n<16||i%2===0,rt=R*(lg?1.2:1.1),wa=Math.PI/n*(n<16?.45:.62);
        Sp.moveTo(Math.cos(a-wa)*R*.96,Math.sin(a-wa)*R*.96);Sp.lineTo(Math.cos(a)*rt,Math.sin(a)*rt);Sp.lineTo(Math.cos(a+wa)*R*.96,Math.sin(a+wa)*R*.96);Sp.closePath()}
      g.fillStyle=mainC;g.fill(Sp);g.lineJoin='round';g.strokeStyle=rgba(pal.edge,.95);g.lineWidth=1.4;g.stroke(Sp)}
    const grd=g.createRadialGradient(0,0,R*.05,0,0,R);grd.addColorStop(0,rgba(ec,.6));grd.addColorStop(.45,rgba(mixc(ec,pal.deep,.55),.5));grd.addColorStop(1,rgba(pal.deep,0));
    g.fillStyle=grd;g.beginPath();g.arc(0,0,R,0,TAU);g.fill();
    stroke2(g,circ(R),mainC,2.6,con);stroke2(g,circ(R*.78),pal.acc,1.5,con);
    const P=new Path2D();
    if(s==='ticks'){for(let i=0;i<24;i++){const a=i/24*TAU,r0=R*.84,r1=R*(i%3?.92:.99);P.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);P.lineTo(Math.cos(a)*r1,Math.sin(a)*r1)}stroke2(g,P,pal.acc,1.5,con);stroke2(g,circ(R*.55),pal.main,1.3,con)}
    else if(s==='stars'){for(let i=0;i<6;i++){const a=i/6*TAU;star4(P,Math.cos(a)*R*.89,Math.sin(a)*R*.89,R*.075)}
      g.fillStyle=pal.acc;g.fill(P);g.strokeStyle=rgba(pal.edge,.9);g.lineWidth=1;g.stroke(P);
      const Q=new Path2D();for(let i=0;i<3;i++){const a=i/3*TAU;Q.moveTo(Math.cos(a)*R*.6,Math.sin(a)*R*.6);Q.lineTo(Math.cos(a+TAU/3)*R*.6,Math.sin(a+TAU/3)*R*.6)}stroke2(g,Q,pal.main,1.3,con)}
    else if(s==='hex'){for(let i=0;i<6;i++){const a=i/6*TAU-Math.PI/2;i?P.lineTo(Math.cos(a)*R*.7,Math.sin(a)*R*.7):P.moveTo(Math.cos(a)*R*.7,Math.sin(a)*R*.7)}P.closePath();
      stroke2(g,P,pal.acc,2,con);const Q=new Path2D();for(let i=0;i<6;i++){const a=i/6*TAU-Math.PI/2;Q.moveTo(Math.cos(a)*R*.7,Math.sin(a)*R*.7);Q.lineTo(Math.cos(a)*R*.95,Math.sin(a)*R*.95)}stroke2(g,Q,pal.main,1.8,con)}
    else if(s==='double'){stroke2(g,circ(R*.62),pal.acc,1.9,con);stroke2(g,circ(R*.5),pal.main,1.3,con);
      const D=new Path2D();for(let i=0;i<4;i++){const a=i/4*TAU+Math.PI/4,x=Math.cos(a)*R*.88,y=Math.sin(a)*R*.88,q=R*.07;D.moveTo(x,y-q*1.6);D.lineTo(x+q,y);D.lineTo(x,y+q*1.6);D.lineTo(x-q,y);D.closePath()}
      g.fillStyle=pal.acc;g.fill(D);g.strokeStyle=rgba(pal.edge,.9);g.lineWidth=1;g.stroke(D);
      const T=new Path2D();for(let i=0;i<16;i++){const a=i/16*TAU;T.moveTo(Math.cos(a)*R*.62,Math.sin(a)*R*.62);T.lineTo(Math.cos(a)*R*.5,Math.sin(a)*R*.5)}stroke2(g,T,pal.main,1.1,con)}
    else{for(let k=0;k<2;k++){const T=new Path2D();for(let i=0;i<3;i++){const a=i/3*TAU+(k?Math.PI/3:0)-Math.PI/2,x=Math.cos(a)*R*.82,y=Math.sin(a)*R*.82;i?T.lineTo(x,y):T.moveTo(x,y)}T.closePath();
        stroke2(g,T,opalGrad(g,pal,-R,k?R:-R,R,k?-R:R),2.2,con)}}
    /* Element-Kern: macht das Siegel auf einen Blick zum Element gehörig */
    g.fillStyle=rgba(ec,.55);g.beginPath();g.arc(0,0,R*.3,0,TAU);g.fill();stroke2(g,circ(R*.3),ec,2.6,con);return cv}

  /* ── Aura: satte, dunkle Kontrastfläche hinter der Figur (Elementfarbe innen, Stufenfarbe außen). Normal überblendet, kein Weiß. ── */
  function auraSprite(p){
    const cv=tcv(150,220),g=cv.getContext('2d'),pal=p.pal,ec=ecol(p.el),core=mixc(ec,pal.main,.12);
    const gr=g.createRadialGradient(75,120,6,75,112,108);
    gr.addColorStop(0,rgba(core,.9));gr.addColorStop(.32,rgba(mixc(ec,pal.deep,.45),.62));gr.addColorStop(.7,rgba(pal.deep,.5));gr.addColorStop(1,rgba(pal.deep,0));
    g.fillStyle=gr;g.fillRect(0,0,150,220);return cv}

  /* ── Flügel: Federn (10, 11, 13, 14) oder Kristall-Facetten (12). Wurzel = Schulter, Spitzen tragen die Elementfarbe. ── */
  function wingCols(p,i,L){const pal=p.pal,ec=ecol(p.el),t=p.tier;let c0,c1,c2;
    if(t===10){c0='#eef3fb';c1='#8fb4e6';c2=mixc(ec,pal.acc,.3)}
    else if(t===11){c0='#7b6dff';c1='#2c28b4';c2=mixc(ec,pal.acc,.4)}
    else if(t===12){c0='#d9a6ff';c1='#8a3ae0';c2=mixc(ec,pal.acc,.35)}
    else if(t===13){c0='#ffe48a';c1='#f09a18';c2=mixc(ec,'#ffb83a',.35)}
    else{const o=pal.opal;c0=mixc(o[i%4],pal.deep,.15);c1=mixc(o[(i+1)%4],'#6a5cff',.35);c2=mixc(ec,o[(i+2)%4],.5)}
    c1=mixc(c1,ec,.3);c2=mixc(c2,ec,.35);   /* Element tritt zur Mitte und Spitze der Feder hin stärker hervor */
    const k=.28*L;return[mixc(c0,'#000000',k),mixc(c1,'#000000',k),mixc(c2,'#000000',k*.7)]}
  function wingSprite(p){
    const S=1.4,w=p.wing,cv=tcv(Math.ceil(120*S),Math.ceil(156*S)),g=cv.getContext('2d'),pal=p.pal;g.scale(S,S);g.translate(10,108);g.lineJoin='round';
    for(let L=w.rows-1;L>=0;L--){const k=1-L*.18;
      for(let i=0;i<w.n;i++){const len=(w.len-i*w.len/(w.n+2))*k,a=-1.15+i*w.spread/w.n-w.lift,[c0,c1,c2]=wingCols(p,i,L);
        g.save();g.rotate(a);const gr=g.createLinearGradient(0,0,len,0);gr.addColorStop(0,c0);gr.addColorStop(.5,c1);gr.addColorStop(1,c2);
        const P=new Path2D();
        if(w.kind==='crystal'){P.moveTo(4,0);P.lineTo(len*.42,-w.w);P.lineTo(len,0);P.lineTo(len*.42,w.w);P.closePath()}
        else{ /* spitze Schwertfeder: schlanke Wurzel, breiteste Stelle bei 40 %, scharfe Spitze */
          P.moveTo(2,0);P.bezierCurveTo(len*.2,-w.w*1.55,len*.68,-w.w*.95,len,0);P.bezierCurveTo(len*.68,w.w*.95,len*.2,w.w*1.55,2,0);P.closePath()}
        fillEdge(g,P,gr,p,1.6);
        if(w.kind==='crystal'){g.save();g.clip(P);const F=new Path2D();F.moveTo(4,0);F.lineTo(len*.42,-w.w);F.lineTo(len,0);g.fillStyle='rgba(255,255,255,.3)';g.fill(F);g.restore()}
        g.strokeStyle=rgba(pal.acc,.6);g.lineWidth=.8;g.beginPath();g.moveTo(8,0);g.lineTo(len*.9,0);g.stroke();
        g.restore()}}
    return cv}

  /* ── Signature-Aufbau: pro Stufe eine eigene scharfe Form hinter der Figur ── */
  const kite=(r0,r1,wd,f)=>{const P=new Path2D(),m=r0+(r1-r0)*f;P.moveTo(r0,0);P.lineTo(m,-wd);P.lineTo(r1,0);P.lineTo(m,wd);P.closePath();return P};
  const dia=(r,hw,hh)=>{const P=new Path2D();P.moveTo(r-hh,0);P.lineTo(r,-hw);P.lineTo(r+hh,0);P.lineTo(r,hw);P.closePath();return P};
  function sigSprite(p){
    const N=210,S=N/150,cv=tcv(N,N),g=cv.getContext('2d'),pal=p.pal,con=p.con,ec=ecol(p.el);g.scale(S,S);g.translate(75,75);g.lineJoin='round';
    if(p.sig==='blades'){ /* 10: zwei Eisklingen + Platinring */
      stroke2(g,circ(42),pal.main,1.8,con);const T=new Path2D();for(let i=0;i<8;i++){const a=i/8*TAU;T.moveTo(Math.cos(a)*42,Math.sin(a)*42);T.lineTo(Math.cos(a)*50,Math.sin(a)*50)}stroke2(g,T,pal.acc,1.6,con);
      for(const sd of[-1,1]){g.save();g.translate(sd*52,0);const B=new Path2D();B.moveTo(0,-32);B.lineTo(7,-4);B.lineTo(0,32);B.lineTo(-7,-4);B.closePath();
        const gr=g.createLinearGradient(0,-32,0,32);gr.addColorStop(0,'#eef5ff');gr.addColorStop(.5,pal.acc);gr.addColorStop(1,mixc(ec,pal.acc,.4));fillEdge(g,B,gr,p,1.7);
        g.strokeStyle=rgba('#ffffff',.55);g.lineWidth=.9;g.beginPath();g.moveTo(0,-26);g.lineTo(0,26);g.stroke();g.restore()}}
    else if(p.sig==='burst'){ /* 11: Splitterstern – zwölf Kristallsplitter strahlen vom Ring, dazwischen Sterne */
      const nb=g.createRadialGradient(0,0,10,0,0,72);nb.addColorStop(0,rgba(pal.deep,.6));nb.addColorStop(1,rgba(pal.deep,0));g.fillStyle=nb;g.fillRect(-75,-75,150,150);
      for(let i=0;i<12;i++){g.save();g.rotate(i/12*TAU);const lg=i%2===0,r1=lg?72:50,K=kite(24,r1,lg?7.5:5,.34);
        const gr=g.createLinearGradient(24,0,r1,0);gr.addColorStop(0,'#2c28b4');gr.addColorStop(.55,pal.acc);gr.addColorStop(1,lg?'#eafcff':mixc(ec,pal.acc,.5));fillEdge(g,K,gr,p,1.5);
        if(lg){g.strokeStyle=rgba('#ffffff',.5);g.lineWidth=.8;g.beginPath();g.moveTo(28,0);g.lineTo(62,0);g.stroke()}g.restore()}
      stroke2(g,circ(24),pal.main,2,con);stroke2(g,circ(18),pal.acc,1,con);
      const St=new Path2D();for(let i=0;i<6;i++){const a=i/6*TAU+TAU/12;star4(St,Math.cos(a)*40,Math.sin(a)*40,2.7)}
      g.fillStyle='#eafcff';g.fill(St);g.strokeStyle=rgba(pal.edge,.9);g.lineWidth=.9;g.stroke(St)}
    else if(p.sig==='crystals'){ /* 12: zweilagiger Amethyst-Kristallkranz mit Goldring */
      stroke2(g,circ(58),pal.acc,1.2,con);
      for(let k=0;k<6;k++){g.save();g.rotate(k/6*TAU-Math.PI/2);const C=kite(26,72,9,.38);
        const gr=g.createLinearGradient(26,0,72,0);gr.addColorStop(0,'#7a2fd0');gr.addColorStop(.6,'#c07bff');gr.addColorStop(1,mixc(ec,'#ffd978',.45));fillEdge(g,C,gr,p,1.6);
        const F=new Path2D();F.moveTo(26,0);F.lineTo(26+46*.38,-9);F.lineTo(72,0);g.fillStyle='rgba(255,255,255,.3)';g.fill(F);g.strokeStyle=rgba(pal.acc,.8);g.lineWidth=.8;g.beginPath();g.moveTo(30,0);g.lineTo(66,0);g.stroke();g.restore()}
      for(let k=0;k<6;k++){g.save();g.rotate(k/6*TAU-Math.PI/2+TAU/12);const C=kite(26,52,6,.4),gr=g.createLinearGradient(26,0,52,0);gr.addColorStop(0,'#b8860b');gr.addColorStop(1,mixc(ec,'#fff2b0',.4));fillEdge(g,C,gr,p,1.4);g.restore()}
      const H=new Path2D();for(let i=0;i<6;i++){const a=i/6*TAU;i?H.lineTo(Math.cos(a)*26,Math.sin(a)*26):H.moveTo(Math.cos(a)*26,Math.sin(a)*26)}H.closePath();stroke2(g,H,pal.acc,1.8,con)}
    else if(p.sig==='sun'){ /* 13: Sonnenkranz mit Ring aus acht gerahmten Diamanten */
      g.fillStyle=rgba(pal.deep,.6);g.beginPath();g.arc(0,0,28,0,TAU);g.fill();
      for(let i=0;i<16;i++){g.save();g.rotate(i/16*TAU);const long=i%2===0,len=long?72:54,wd=long?6:4.2,Rr=new Path2D();Rr.moveTo(len,0);Rr.lineTo(26,wd);Rr.lineTo(26,-wd);Rr.closePath();
        const gr=g.createLinearGradient(26,0,len,0);gr.addColorStop(0,'#f0a820');gr.addColorStop(1,long?mixc(ec,'#fff1b8',.4):'#ffe48a');fillEdge(g,Rr,gr,p,1.5);g.restore()}
      stroke2(g,circ(28),pal.main,2.2,con);stroke2(g,circ(22),pal.acc,1.2,con);
      for(let i=0;i<8;i++){g.save();g.rotate(i/8*TAU+TAU/16);const D=dia(41,6,10),gr=g.createLinearGradient(31,0,51,0);gr.addColorStop(0,'#fff6cf');gr.addColorStop(1,mixc(ec,'#f0a820',.5));fillEdge(g,D,gr,p,1.5);stroke2(g,D,pal.acc,1.2,con);g.restore()}}
    else{ /* 14: Prisma-Strahlenkranz mit Tierkreis und sechs gerahmten Opal-Diamanten */
      for(let i=0;i<12;i++){g.save();g.rotate(i/12*TAU);const len=i%2?62:76,Rr=new Path2D();Rr.moveTo(len,0);Rr.lineTo(50,4.2);Rr.lineTo(50,-4.2);Rr.closePath();
        const gr=g.createLinearGradient(50,0,len,0);gr.addColorStop(0,pal.opal[i%4]);gr.addColorStop(1,mixc(pal.opal[(i+1)%4],ec,.35));fillEdge(g,Rr,gr,p,1.4);g.restore()}
      g.fillStyle=rgba(pal.deep,.7);g.beginPath();g.arc(0,0,57,0,TAU);g.fill();
      stroke2(g,circ(57),opalGrad(g,pal,-57,-57,57,57),2.6,con);stroke2(g,circ(46),pal.acc,1.1,con);
      g.fillStyle='#fff3d0';g.font='bold 9px serif';g.textAlign='center';g.textBaseline='middle';
      for(let i=0;i<12;i++){g.save();g.rotate(i/12*TAU);g.fillText(ZOD[i],0,-51.5);g.restore()}
      for(let i=0;i<6;i++){g.save();g.rotate(i/6*TAU+TAU/12);const D=dia(66,5.8,9);fillEdge(g,D,opalGrad(g,pal,57,-6,75,6),p,1.5);stroke2(g,D,pal.main,1.3,con);g.restore()}}
    return cv}

  /* ── Heiligenschein (12 einfach, 13 doppelt): Ring hinter dem Kopf ── */
  function haloSprite(p){
    const N=128,cv=tcv(N,N),g=cv.getContext('2d'),R=58,pal=p.pal,con=p.con,s=p.halo;g.translate(N/2,N/2);
    stroke2(g,circ(R),pal.main,s==='single'?2.2:2.8,con);
    if(s==='single'){const T=new Path2D();for(let i=0;i<12;i++){const a=i/12*TAU;T.moveTo(Math.cos(a)*R*.9,Math.sin(a)*R*.9);T.lineTo(Math.cos(a)*R*1.0,Math.sin(a)*R*1.0)}stroke2(g,T,pal.acc,1.8,con);
      const D=new Path2D();for(let i=0;i<4;i++){const a=i/4*TAU,x=Math.cos(a)*R,y=Math.sin(a)*R;D.moveTo(x,y-6);D.lineTo(x+3.6,y);D.lineTo(x,y+6);D.lineTo(x-3.6,y);D.closePath()}g.fillStyle=pal.acc;g.fill(D);g.strokeStyle=rgba(pal.edge,.9);g.lineWidth=1;g.stroke(D)}
    else{stroke2(g,circ(R*.82),pal.acc,1.8,con);const T=new Path2D();for(let i=0;i<24;i++){const a=i/24*TAU,r0=R*.82,r1=R*(i%2?.9:.96);T.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);T.lineTo(Math.cos(a)*r1,Math.sin(a)*r1)}stroke2(g,T,pal.main,1.3,con)}
    return cv}

  /* ── Wappen/Krone über dem Kopf: 11 Sternsiegel · 12 Kristallkrone · 13 Goldwappen mit Hörnern · 14 Prismakrone ── */
  function crestSprite(p){
    const S=1.3,cv=tcv(Math.ceil(96*S),Math.ceil(66*S)),g=cv.getContext('2d'),pal=p.pal,con=p.con,ec=ecol(p.el),k=p.crest;g.scale(S,S);g.translate(48,60);g.lineJoin='round';
    const poly=pts=>{const P=new Path2D();pts.forEach((q,i)=>i?P.lineTo(q[0],q[1]):P.moveTo(q[0],q[1]));P.closePath();return P};
    const band=(w,col)=>{const B=new Path2D();B.rect(-w,-7,w*2,8);fillEdge(g,B,col,p,1.6)};
    if(k==='sigil'){
      stroke2(g,circ(15,0,-26),pal.main,1.6,con);
      const A=new Path2D();star4(A,0,-26,12);const gr=g.createLinearGradient(0,-48,0,-4);gr.addColorStop(0,'#eafcff');gr.addColorStop(1,pal.acc);fillEdge(g,A,gr,p,1.6);
      const B=new Path2D();star4(B,-28,-14,3.6);star4(B,28,-14,3.6);g.fillStyle=pal.acc;g.fill(B);g.strokeStyle=rgba(pal.edge,.9);g.lineWidth=1;g.stroke(B);
      const L=new Path2D();L.moveTo(-22,-1);L.lineTo(22,-1);stroke2(g,L,pal.main,2,con)}
    else if(k==='crystal'){
      for(const [bx,tx,ty,hw] of[[-27,-34,-24,5.5],[27,34,-24,5.5],[-15,-21,-40,7],[15,21,-40,7],[0,0,-56,9]]){
        const P=poly([[bx-hw,-2],[tx-hw*.6,ty*.45],[tx,ty],[tx+hw*.6,ty*.45],[bx+hw,-2]]),gr=g.createLinearGradient(0,ty,0,0);gr.addColorStop(0,'#e3baff');gr.addColorStop(.5,'#a050f0');gr.addColorStop(1,mixc(ec,'#4a1590',.55));
        fillEdge(g,P,gr,p,1.6);g.strokeStyle=rgba('#ffffff',.4);g.lineWidth=.8;g.beginPath();g.moveTo(tx,ty+3);g.lineTo(bx,-4);g.stroke()}
      band(36,pal.acc);g.fillStyle=ec;g.beginPath();g.moveTo(0,-6);g.lineTo(3.2,-3);g.lineTo(0,0);g.lineTo(-3.2,-3);g.closePath();g.fill()}
    else if(k==='gold'){
      for(const sd of[-1,1]){const P=new Path2D();P.moveTo(sd*7,-3);P.quadraticCurveTo(sd*36,-6,sd*40,-46);P.quadraticCurveTo(sd*27,-22,sd*7,-15);P.closePath();
        const gr=g.createLinearGradient(0,-46,0,0);gr.addColorStop(0,'#fff1b8');gr.addColorStop(.5,pal.main);gr.addColorStop(1,'#a05a00');fillEdge(g,P,gr,p,1.6)}
      const M=poly([[0,-54],[11,-31],[0,-8],[-11,-31]]),gm=g.createLinearGradient(0,-54,0,-8);gm.addColorStop(0,'#fff6cf');gm.addColorStop(.5,pal.main);gm.addColorStop(1,'#a05a00');fillEdge(g,M,gm,p,1.8);
      g.fillStyle=rgba('#ffffff',.4);g.fill(poly([[0,-54],[0,-8],[-11,-31]]));
      g.fillStyle=ec;g.fill(poly([[0,-42],[4.5,-31],[0,-20],[-4.5,-31]]));g.strokeStyle=rgba(pal.edge,.9);g.lineWidth=1;g.stroke(poly([[0,-42],[4.5,-31],[0,-20],[-4.5,-31]]));
      band(24,pal.main)}
    else{ /* crown (14) */
      const C=poly([[-40,-1],[-40,-30],[-28,-14],[-18,-42],[-8,-16],[0,-57],[8,-16],[18,-42],[28,-14],[40,-30],[40,-1]]);
      fillEdge(g,C,opalGrad(g,pal,-40,-30,40,0),p,1.8);
      g.fillStyle=rgba('#ffffff',.3);g.fill(poly([[0,-57],[8,-16],[0,-8]]));
      band(40,pal.deep);const Bd=new Path2D();Bd.rect(-40,-7,80,8);stroke2(g,Bd,pal.main,1.5,con);
      [[-40,-30,0],[-18,-42,1],[0,-57,2],[18,-42,3],[40,-30,0]].forEach(([x,y,i])=>{g.fillStyle=pal.opal[i%4];g.beginPath();g.arc(x,y,3.6,0,TAU);g.fill();g.strokeStyle=rgba(pal.edge,.95);g.lineWidth=1.1;g.stroke();g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(x-1,y-1,1,0,TAU);g.fill()});
      const G=poly([[0,-12],[5,-4],[0,3],[-5,-4]]);g.fillStyle='#ffffff';g.fill(G);g.strokeStyle=rgba(pal.edge,.95);g.lineWidth=1.1;g.stroke(G)}
    return cv}

  /* ── Strömungs-Sicheln: geschwungene Energiebögen mit Schweif und Spitzenstern, laufen um die Figur ── */
  function flowSprite(p){
    const U=172,S=1.05,N=Math.ceil(U*S),cv=tcv(N,N),g=cv.getContext('2d'),pal=p.pal,ec=ecol(p.el),n=p.flow,t=p.tier;g.scale(S,S);g.translate(U/2,U/2);g.lineJoin='round';
    for(let i=0;i<n;i++){
      const phi=i/n*TAU+(t%2)*.4,th=Math.min(1.25,TAU/n*.85),R=52+t*1.2+(i%3)*6,T=5+(t-10)*.9,a0=phi-th/2,a1=phi+th/2,rc=2*(R-T)-R*Math.cos(th/2);
      const P=new Path2D();P.arc(0,0,R,a0,a1);P.quadraticCurveTo(Math.cos(phi)*rc,Math.sin(phi)*rc,Math.cos(a0)*R,Math.sin(a0)*R);P.closePath();
      let gr;if(t>=14)gr=opalGrad(g,pal,-R,-R,R,R);
      else{gr=g.createRadialGradient(0,0,R-T-3,0,0,R+1);gr.addColorStop(0,mixc(ec,pal.deep,.4));gr.addColorStop(.55,mixc(pal.main,ec,.4));gr.addColorStop(1,pal.acc)}
      fillEdge(g,P,gr,p,1.5);
      g.strokeStyle=rgba(pal.acc,.75);g.lineWidth=1.3;g.lineCap='round';g.beginPath();g.arc(0,0,R-T*.45,a0-.55,a0-.04);g.stroke();
      const hs=new Path2D();star4(hs,Math.cos(a1)*(R-T*.4),Math.sin(a1)*(R-T*.4),2.3);g.fillStyle='#ffffff';g.fill(hs);g.strokeStyle=rgba(pal.edge,.9);g.lineWidth=.8;g.stroke(hs)}
    return cv}

  /* ── Boden-Lichtbalken: spitze Lichtsäulen im Fächer hinter der Figur, Höhe und Zahl steigen mit der Stufe ── */
  function streakSprite(p){
    const S=1.05,W=190,H=130,cv=tcv(Math.ceil(W*S),Math.ceil(H*S)),g=cv.getContext('2d'),pal=p.pal,ec=ecol(p.el),n=p.streak,t=p.tier;g.scale(S,S);g.translate(W/2,H-4);g.lineJoin='round';
    const mh={11:70,12:86,13:102,14:120}[t]||(t>14?120:80),order=[];for(let i=0;i<n;i++)order.push(i);order.sort((a,b)=>Math.abs(b-(n-1)/2)-Math.abs(a-(n-1)/2));
    for(const i of order){const f=n>1?(i/(n-1))*2-1:0,h=mh*(1-.5*Math.pow(Math.abs(f),1.3)),bw=6.5+(1-Math.abs(f))*2.5+(t-11)*.5;
      g.save();g.translate(f*78,0);g.rotate(f*.14);const P=new Path2D();P.moveTo(-bw,0);P.lineTo(-bw*.55,-h*.7);P.lineTo(0,-h);P.lineTo(bw*.55,-h*.7);P.lineTo(bw,0);P.closePath();
      const gr=g.createLinearGradient(0,0,0,-h);
      if(t>=14){gr.addColorStop(0,mixc(pal.opal[i%4],pal.deep,.35));gr.addColorStop(1,pal.opal[(i+2)%4])}
      else{gr.addColorStop(0,mixc(ec,pal.deep,.5));gr.addColorStop(.6,mixc(pal.main,ec,.4));gr.addColorStop(1,pal.acc)}
      fillEdge(g,P,gr,p,1.5);g.strokeStyle=rgba('#ffffff',.4);g.lineWidth=.9;g.beginPath();g.moveTo(0,-4);g.lineTo(0,-h*.82);g.stroke();g.restore()}
    return cv}

  /* ── Waffen-Saum: eine spitze Flammen-/Energiezunge (wird mehrfach entlang der Klinge gestempelt) ── */
  function tongueSprite(p){
    const W=32,H=100,cv=tcv(W,H),g=cv.getContext('2d'),pal=p.pal,ec=ecol(p.el);g.lineJoin='round';
    const P=new Path2D();P.moveTo(5,H-2);P.bezierCurveTo(1,H*.6,10,H*.42,16,2);P.bezierCurveTo(19,H*.4,31,H*.62,27,H-2);P.closePath();
    const gr=g.createLinearGradient(0,H,0,0);
    if(p.tier>=14){gr.addColorStop(0,pal.opal[0]);gr.addColorStop(.4,pal.opal[1]);gr.addColorStop(.75,pal.opal[2]);gr.addColorStop(1,pal.opal[3])}
    else{gr.addColorStop(0,mixc(ec,pal.deep,.35));gr.addColorStop(.5,mixc(ec,pal.main,.55));gr.addColorStop(1,pal.acc)}
    fillEdge(g,P,gr,p,1.6);
    const Q=new Path2D();Q.moveTo(11,H-6);Q.bezierCurveTo(9,H*.62,14,H*.5,16,H*.24);Q.bezierCurveTo(18,H*.5,23,H*.62,21,H-6);Q.closePath();g.fillStyle=rgba(pal.main,.5);g.fill(Q);return cv}

  /* ── Begleiter: kleine Bilder, die um die Figur kreisen ── */
  function orbSprite(kind,col,p){
    const cv=tcv(40,48),g=cv.getContext('2d'),pal=p.pal;g.translate(20,24);g.lineJoin='round';
    if(kind==='planets'){const gr=g.createRadialGradient(-5,-6,2,0,0,16);gr.addColorStop(0,'#ffffff');gr.addColorStop(.35,col);gr.addColorStop(1,mixc(col,'#000000',.6));
      g.fillStyle=gr;g.beginPath();g.arc(0,0,14,0,TAU);g.fill();g.strokeStyle=rgba(pal.edge,.95);g.lineWidth=1.8;g.stroke()}
    else if(kind==='gems'){const P=new Path2D();P.moveTo(0,-20);P.lineTo(12,0);P.lineTo(0,20);P.lineTo(-12,0);P.closePath();
      const gr=g.createLinearGradient(0,-20,0,20);gr.addColorStop(0,'#e3baff');gr.addColorStop(.5,'#a050f0');gr.addColorStop(1,mixc(col,'#2e0b66',.55));fillEdge(g,P,gr,p,1.8);
      const F=new Path2D();F.moveTo(0,-20);F.lineTo(12,0);F.lineTo(0,0);F.closePath();g.fillStyle='rgba(255,255,255,.35)';g.fill(F)}
    else{const P=new Path2D();P.moveTo(-14,-16);P.lineTo(14,-16);P.lineTo(14,2);P.quadraticCurveTo(10,14,0,20);P.quadraticCurveTo(-10,14,-14,2);P.closePath();
      g.fillStyle=opalGrad(g,pal,-14,-16,14,20);g.fill(P);g.strokeStyle=rgba(pal.edge,.95);g.lineWidth=2;g.stroke(P);
      g.fillStyle=col;g.beginPath();g.arc(0,-2,5,0,TAU);g.fill();g.strokeStyle=rgba(pal.edge,.9);g.lineWidth=1.2;g.stroke()}
    return cv}

  const planOf=h=>TIERS.plan(h.r|0,h.el,typeof GQ==='undefined'?0:GQ),sealMk=p=>sealSprite(p,p.N);
  const A=(p,l)=>p.active&&p.layers.includes(l);
  const SIGROT={blades:0,burst:.12,crystals:.12,sun:.15,zodiac:.1};
  const CRESTW={sigil:40,crystal:52,gold:60,crown:78};

  return{
    /* Boden und Hintergrund: Siegel (flach, langsam drehend) und die dunkle Aura-Fläche */
    under(c,h,t){const p=planOf(h);if(!p.active)return;const sm=c.imageSmoothingEnabled;if(tpx())c.imageSmoothingEnabled=false;
      const pxs=tpx();
      if(A(p,'aura')&&!(pxs&&PXS.CFG.soft.includes('aura'))){const sp=tget(p.keys.a,auraSprite,p.sat,p),br=p.pulse?1+Math.sin(t*1.5)*.04:1;
        c.save();c.globalAlpha=p.auraA*p.sa;c.drawImage(sp,-62*br,-168*br+6,124*br,182*br);c.restore()}
      if(A(p,'streak')&&p.streak&&!(pxs&&PXS.CFG.soft.includes('streak'))){const sp=tget(p.keys.st,streakSprite,p.sat,p),br=p.pulse?1+Math.sin(t*1.7+p.tier)*.05:1;
        c.save();c.translate(0,3);c.scale(1,br);c.globalAlpha=.92*p.sa;c.drawImage(sp,-95,-126,190,130);c.restore()}
      if(A(p,'seal')){const sp=tget(p.keys.s,sealMk,p.sat,p);
        c.save();c.translate(0,2);c.scale(1,.26);c.rotate(p.pulse?t*.35:0);c.globalAlpha=.95*p.sa;c.drawImage(sp,-58,-58,116,116);c.restore()}
      c.imageSmoothingEnabled=sm},
    /* hinter der Figur: Aufbau, Flügel, Heiligenschein, Kennzeichen */
    mid(c,h,t){const p=planOf(h);if(!p.active)return;const sm=c.imageSmoothingEnabled;if(tpx())c.imageSmoothingEnabled=false;
      if(A(p,'sig')){const sp=tget(p.keys.g,sigSprite,p.sat,p),rot=p.pulse?(SIGROT[p.sig]||0)*t:0;
        c.save();c.translate(0,-54+(p.sig==='blades'&&p.pulse?Math.sin(t*1.6)*2:0));c.rotate(rot);c.globalAlpha=.97*p.sa;c.drawImage(sp,-75,-75,150,150);c.restore()}
      if(A(p,'flow')&&p.flow){const sp=tget(p.keys.fl,flowSprite,p.sat,p);
        c.save();c.translate(0,-54);c.rotate(p.pulse?-t*.55:0);c.globalAlpha=.97*p.sa;c.drawImage(sp,-86,-86,172,172);c.restore()}
      if(A(p,'wings')){const sp=tget(p.keys.w,wingSprite,p.sat,p),fl=p.pulse?Math.sin(t*1.8)*.07:0;
        for(const sd of[-1,1]){c.save();c.translate(sd*6,-46);c.scale(sd,1);c.rotate(fl);c.globalAlpha=p.sa;c.drawImage(sp,-10,-108,120,156);c.restore()}}
      if(A(p,'halo')&&p.halo){const sp=tget(p.keys.h,haloSprite,p.sat,p),hs=p.halo==='double'?84:80;
        c.save();c.translate(0,-64);c.rotate(p.pulse?t*(p.tier===13?.2:-.2):0);c.globalAlpha=.95*p.sa;c.drawImage(sp,-hs/2,-hs/2,hs,hs);c.restore()}
      if(A(p,'crest')&&p.crest){const sp=tget(p.keys.c,crestSprite,p.sat,p),w=CRESTW[p.crest]||50,hh=w*66/96;
        c.save();c.translate(0,-112+(p.pulse?Math.sin(t*1.8)*2:0));c.globalAlpha=p.sa;c.drawImage(sp,-w/2,-hh*60/66,w,hh);c.restore()}
      c.imageSmoothingEnabled=sm},
    /* Vordergrund: Begleiter (nur Grafikstufe Hoch) */
    over(c,h,t){const p=planOf(h);if(!A(p,'orbit')||!p.orbit)return;const o=p.orbit,ec=ecol(p.el);
      if(o.kind==='arc'){ /* 13: Goldring um die Hüfte (vordere Hälfte) */
        c.save();c.lineCap='round';for(let i=0;i<o.n;i++){const y=-8-i*5,sw=Math.sin(t*2+i)*.3,rx=40+i*8,ry=9+i*2;
          c.strokeStyle=p.pal.edge;c.globalAlpha=.9*p.sa;c.lineWidth=4.4;c.beginPath();c.ellipse(0,y,rx,ry,0,sw,Math.PI-sw);c.stroke();
          c.strokeStyle=i?p.pal.acc:p.pal.main;c.globalAlpha=p.sa;c.lineWidth=2.4;c.beginPath();c.ellipse(0,y,rx,ry,0,sw,Math.PI-sw);c.stroke()}c.restore();return}
      const cols=o.kind==='planets'?[ec,p.pal.acc,'#a98aff']:[ec,ec,ec,ec],sz=o.kind==='gems'?[11,17]:o.kind==='shields'?[14,17]:[13,15];
      const a0=c.globalAlpha,sm=c.imageSmoothingEnabled;c.globalAlpha=a0*p.sa;if(tpx())c.imageSmoothingEnabled=false;
      for(let i=0;i<Math.min(6,o.n);i++){const col=cols[i%cols.length];let a,x,y;
        if(o.kind==='planets'){a=t*(.9+i*.3)+i*2.1;const rx=46+i*8;x=Math.cos(a)*rx;y=-48+Math.sin(a)*rx*.32;if(Math.sin(a)<0&&i)continue}
        else if(o.kind==='gems'){a=t*.7+i*TAU/o.n;x=Math.cos(a)*44;y=-52+Math.sin(a)*14-6*Math.sin(t*2+i)}
        else{a=t*.6+i*2.094;x=Math.cos(a)*52;y=-48+Math.sin(a)*16;if(Math.sin(a)<-.2)continue}
        const sp=tget('o'+o.kind+'|'+col+'|'+p.tier,()=>orbSprite(o.kind,col,p),p.sat);
        c.drawImage(sp,x-sz[0]/2,y-sz[1]/2,sz[0],sz[1])}
      c.globalAlpha=a0;c.imageSmoothingEnabled=sm},

    /* Waffen-Saum (Stufe 10+): Zungen entlang der Klinge, bei Waffen ohne Klinge ein Fächer, ab Stufe 12 ein Spitzenstern. P = Waffenlage aus draw.js */
    weapon(c,h,t,P){const p=planOf(h);if(!A(p,'wfx')||!p.wfx)return;const n=p.wfx,sp=tget(p.keys.f,tongueSprite,p.sat,p),L=P.len||0,dx=Math.sin(P.ang),dy=-Math.cos(P.ang);
      c.save();if(tpx())c.imageSmoothingEnabled=false;
      if(L){for(let i=0;i<n;i++){const u=.16+.8*(i+.5)/n,side=i%2?1:-1,q=p.pulse?Math.sin(t*5+i*1.9):0,sz=(7.5+p.tier*.7)*(.62+.38*Math.sin(Math.PI*(.12+.88*u)))*(1+q*.14),off=Math.min(7,3+L*.05)*side;
          c.save();c.translate(P.x+dx*L*u-dy*off,P.y+dy*L*u+dx*off);c.rotate(side*.12+(p.pulse?Math.sin(t*3.2+i*1.3)*.2:0));c.globalAlpha=.95*p.sa;c.drawImage(sp,-sz*.3,-sz*2.3,sz*.6,sz*2.3);c.restore()}
        if(p.tier>=12){c.globalAlpha=p.sa;const tx=P.x+dx*L,ty=P.y+dy*L,q=3.2+(p.tier-12)*.8+(p.pulse?Math.sin(t*6)*.6:0);c.beginPath();star4(c,tx,ty,q);c.fillStyle=p.tier>=14?'#ffffff':p.pal.acc;c.fill();c.strokeStyle=rgba(p.pal.edge,.95);c.lineWidth=1;c.stroke()}}
      else{for(let i=0;i<n;i++){const a=(n>1?i/(n-1)-.5:0)*1.7,q=p.pulse?Math.sin(t*5+i*1.9):0,sz=(8+p.tier*.7)*(1-Math.abs(a)*.25)*(1+q*.12);
          c.save();c.translate(P.x,P.y-4);c.rotate(a+(p.pulse?Math.sin(t*3+i)*.1:0));c.globalAlpha=.95*p.sa;c.drawImage(sp,-sz*.3,-sz*2.3,sz*.6,sz*2.3);c.restore()}}
      c.restore()},

    /* Beschwörung: Farbumschlag + Rahmen, der sich zieht (gate.t = Sekunden seit Torstart) */
    altarOverlay(c,W,H,gate,time){const pal=gate.pal;if(!pal)return;const gt=gate.t;
      const wash=Math.min(.5,Math.max(0,(gt-1.2)*.9));
      if(wash>0){const gr=c.createRadialGradient(W/2,H*.5,10,W/2,H*.5,Math.max(W,H)*.7);gr.addColorStop(0,pal.glow);gr.addColorStop(.5,pal.main);gr.addColorStop(1,pal.deep);
        c.save();c.globalAlpha=wash;c.fillStyle=gr;c.fillRect(0,0,W,H);c.restore()}
      const f=Math.min(1,Math.max(0,(gt-1.3)/.9)),m=Math.min(W,H)*.06;   // Rahmen zieht sich von den Ecken aus zu
      if(f>0){c.save();c.lineWidth=3;c.strokeStyle=gate.tier>=14?opalGrad(c,pal,0,0,W,H):pal.acc;c.shadowColor=pal.glow;c.shadowBlur=12;
        const w=W-2*m,hh=H-2*m,seg=[[m,m,m+w,m],[m+w,m,m+w,m+hh],[m+w,m+hh,m,m+hh],[m,m+hh,m,m]];
        c.beginPath();for(const [x0,y0,x1,y1] of seg){const u=Math.min(1,f*1.15);c.moveTo(x0,y0);c.lineTo(x0+(x1-x0)*u,y0+(y1-y0)*u)}c.stroke();
        if(f>=1){c.fillStyle=pal.acc;for(const [x,y] of[[m,m],[W-m,m],[W-m,H-m],[m,H-m]]){c.beginPath();c.moveTo(x,y-7);c.lineTo(x+5,y);c.lineTo(x,y+7);c.lineTo(x-5,y);c.closePath();c.fill()}}
        c.restore()}},
    /* Klang-Akzent je Stufe (aus tone() zusammengesetzt, keine Dateien) */
    /* 15–20: Akkord der Stufe 14 mit je einem zusätzlichen höheren Ton pro Stufe (kleine Tabelle, einmal pro Beschwörungs-Enthüllung gebaut) */
    sound(t){if(typeof tone!=='function')return;const SEQ_HI=q=>{const b=[523,784,1047,1319,1568,2093,3136],o=[];for(let i=0;i<b.length;i++)o.push([b[i]*(1+(q-14)*.02),1+i*.1,'sine',.07-i*.005,i*.1]);for(let i=0;i<q-14;i++)o.push([3136*Math.pow(1.122,i+1),1.6,'sine',.03,.8+i*.08]);return o};
      const seq={10:[[784,.5,'sine',.07,0],[1175,.7,'sine',.06,.12]],
        11:[[392,.8,'triangle',.07,0],[587,.9,'sine',.06,.14],[880,1,'sine',.05,.3]],
        12:[[523,.7,'sine',.07,0],[784,.7,'sine',.06,.12],[1047,.9,'sine',.06,.26],[1568,1.1,'sine',.04,.4]],
        13:[[659,.8,'triangle',.07,0],[988,.8,'sine',.07,.14],[1319,1,'sine',.06,.28],[1976,1.3,'sine',.05,.44],[2637,1.4,'sine',.03,.6]],
        14:[[523,1,'sine',.07,0],[784,1,'sine',.07,.1],[1047,1,'sine',.07,.2],[1319,1,'sine',.06,.3],[1568,1.2,'sine',.06,.42],[2093,1.6,'sine',.05,.56],[3136,1.8,'sine',.03,.72]]}[t]||(t>14?SEQ_HI(t):[]);
      for(const [f,d,ty,v,dl] of seq)tone(f,d,ty,v,f,dl)},
    /* Karten-Glanz und Rahmen: aus den Paletten erzeugt, eine einzige <style>-Zeile. Satte, dunkle Flächen statt heller Verläufe. */
    css(){let s='';for(let t=10;t<=TIER_TOP;t++){const P0=TIER_CFG[t].pal,k=TIER_CFG[t].soft?TIER_CFG[t].soft.sat:1,P={};for(const q in P0)if(typeof P0[q]==='string')P[q]=softHex(P0[q],k);
        const bg=t>=14?`linear-gradient(160deg,${softHex(t===14?'#4d3fb0':P0.deep,k)},${P.deep} 60%,${softHex('#3a1f70',k)})`:t===13?`linear-gradient(145deg,${P.main},${P.deep} 78%)`:t===12?`radial-gradient(circle at 50% 35%,${P.main},${P.deep} 82%)`:t===11?`radial-gradient(circle at 30% 25%,${P.main},${P.deep} 80%)`:`linear-gradient(150deg,${P.acc}88,${P.deep} 72%)`;
        const bd=t>=14?'border-color:transparent;background-image:'+bg+',linear-gradient(120deg,'+(P0.opal).map(c=>softHex(c,k)).join(',')+');background-origin:border-box;background-clip:padding-box,border-box':'border-color:'+P.main+';background:'+bg;
        const st='color:'+(t===10||t>=14?'#ffffff':P.acc);
        s+=`.tile.r${t}{${bd};box-shadow:inset 0 0 0 1px ${P.edge}aa,0 0 ${t>=13?10:6}px ${P.glow}55;animation:none}`+
           `.tile.r${t} .st{${st};font-weight:900;background:none;-webkit-text-fill-color:currentColor}`+
           `.tile.r${t}::after,.pull.r${t}::after,.card.tp${t}::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:linear-gradient(105deg,transparent 40%,${t>=14?'#ffffff77':P.glow+'66'} 50%,transparent 60%);background-size:260% 100%;background-position:130% 0;animation:tsheen ${t>=13?7:9}s ${t}s infinite}`+
           `.pull.r${t}{border-color:${P.main};box-shadow:0 0 ${t>=13?24:16}px ${P.glow};animation:pin .35s var(--d) forwards,trev .9s var(--d) 1}`+
           `.card.tp${t}{border-color:${P.main};box-shadow:0 0 6px ${P.glow}88}`}
      s+='@keyframes tsheen{0%,70%{background-position:130% 0}100%{background-position:-30% 0}}'+
         '@keyframes trev{0%{filter:brightness(3) saturate(.3)}60%{filter:brightness(1.4)}100%{filter:none}}'+
         '@media(prefers-reduced-motion:reduce){.tile::after,.pull::after,.card::after{animation:none!important}}';
      let el=document.getElementById('tierCss');if(!el){el=document.createElement('style');el.id='tierCss';document.head.appendChild(el)}el.textContent=s},
    size:()=>TSPR.size
  }})();
TFX.css();
