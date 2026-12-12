/* tierfx.js · Prestige-Stufen 10–14: RENDERING (Zeichen-Schichten, Cache, Beschwörungs-Enthüllung, Klang, Karten-CSS).
   Daten und Auflösung (welche Schichten gelten) stehen in tiers.js. Hier steht nur, wie gezeichnet wird.
   Schichten:  under = Bodensiegel · mid = Aura + Heiligenschein + Kennzeichen (hinter der Figur) · over = Funken.  Das Stufe-14-Kennzeichen sitzt in mid (hinter der Figur).
   Leitplanken: Siegel, Aura, Ring und Kennzeichen sind vorab gezeichnete Bilder in einem Cache mit festem Eintrags-Limit
   (LRU, bei GUARD angemeldet). Pro Bild kostet eine Schicht ein drawImage. Funken sind höchstens 6 kleine Vierecke. */

const TSPR=new Map(),TLIM=44;        // LRU: zuletzt benutztes wandert nach hinten, am Limit fliegt das älteste raus
function tget(key,make){let v=TSPR.get(key);if(v){TSPR.delete(key);TSPR.set(key,v);return v}
  v=make();TSPR.set(key,v);if(TSPR.size>TLIM)TSPR.delete(TSPR.keys().next().value);return v}
const tcv=(w,h)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv};

const TFX=(()=>{
  const TAU=Math.PI*2;
  /* Kontur: erst breit in dunkler/heller Kontrastfarbe, dann die Farblinie darüber → lesbar vor jedem Elementton */
  function stroke2(g,path,col,w,con){g.save();g.lineJoin='round';g.lineCap='round';
    g.strokeStyle=con.edgeCol;g.globalAlpha=con.edgeA;g.lineWidth=w+1.8;g.stroke(path);
    g.globalAlpha=1;g.strokeStyle=col;g.lineWidth=w;g.stroke(path);g.restore()}
  const circ=(r,x=0,y=0)=>{const p=new Path2D();p.arc(x,y,r,0,TAU);return p};
  function opalGrad(g,pal,x0,y0,x1,y1){const gr=g.createLinearGradient(x0,y0,x1,y1);pal.opal.forEach((c,i)=>gr.addColorStop(i/(pal.opal.length-1),c));return gr}

  /* ── Bodensiegel: Kreis-Sprite (wird beim Zeichnen flach gedrückt und gedreht) ── */
  function sealSprite(p,N){
    const cv=tcv(N,N),g=cv.getContext('2d'),R=N/2-3;g.translate(N/2,N/2);const pal=p.pal,s=p.shape.seal,con=p.con;
    const mainC=s==='prism'?opalGrad(g,pal,-R,-R,R,R):pal.main;
    const grd=g.createRadialGradient(0,0,R*.1,0,0,R);grd.addColorStop(0,pal.glow+'55');grd.addColorStop(.7,pal.deep+'66');grd.addColorStop(1,pal.deep+'00');
    g.fillStyle=grd;g.beginPath();g.arc(0,0,R,0,TAU);g.fill();
    stroke2(g,circ(R),mainC,2.4,con);stroke2(g,circ(R*.78),pal.acc,1.4,con);
    const P=new Path2D();
    if(s==='ticks'){for(let i=0;i<24;i++){const a=i/24*TAU,r0=R*.84,r1=R*(i%3?.92:.99);P.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);P.lineTo(Math.cos(a)*r1,Math.sin(a)*r1)}
      stroke2(g,P,pal.acc,1.4,con);stroke2(g,circ(R*.46),pal.main,1.2,con)}
    else if(s==='stars'){for(let i=0;i<6;i++){const a=i/6*TAU,x=Math.cos(a)*R*.89,y=Math.sin(a)*R*.89,q=R*.09;
        P.moveTo(x,y-q*1.7);P.lineTo(x+q*.4,y-q*.4);P.lineTo(x+q*1.7,y);P.lineTo(x+q*.4,y+q*.4);P.lineTo(x,y+q*1.7);P.lineTo(x-q*.4,y+q*.4);P.lineTo(x-q*1.7,y);P.lineTo(x-q*.4,y-q*.4);P.closePath()}
      g.fillStyle=pal.acc;g.fill(P);g.strokeStyle=con.edgeCol;g.globalAlpha=con.edgeA;g.lineWidth=1;g.stroke(P);g.globalAlpha=1;
      const Q=new Path2D();for(let i=0;i<3;i++){const a=i/3*TAU;Q.moveTo(Math.cos(a)*R*.6,Math.sin(a)*R*.6);Q.lineTo(Math.cos(a+TAU/3)*R*.6,Math.sin(a+TAU/3)*R*.6)}
      stroke2(g,Q,pal.main,1.2,con)}
    else if(s==='hex'){for(let i=0;i<6;i++){const a=i/6*TAU-Math.PI/2;i?P.lineTo(Math.cos(a)*R*.7,Math.sin(a)*R*.7):P.moveTo(Math.cos(a)*R*.7,Math.sin(a)*R*.7)}P.closePath();
      stroke2(g,P,pal.acc,1.8,con);const Q=new Path2D();for(let i=0;i<6;i++){const a=i/6*TAU-Math.PI/2;Q.moveTo(Math.cos(a)*R*.7,Math.sin(a)*R*.7);Q.lineTo(Math.cos(a)*R*.95,Math.sin(a)*R*.95)}
      stroke2(g,Q,pal.main,1.6,con)}
    else if(s==='double'){stroke2(g,circ(R*.62),pal.acc,1.8,con);stroke2(g,circ(R*.5),pal.main,1.2,con);
      const D=new Path2D();for(let i=0;i<4;i++){const a=i/4*TAU+Math.PI/4,x=Math.cos(a)*R*.88,y=Math.sin(a)*R*.88,q=R*.07;D.moveTo(x,y-q*1.6);D.lineTo(x+q,y);D.lineTo(x,y+q*1.6);D.lineTo(x-q,y);D.closePath()}
      g.fillStyle=pal.acc;g.fill(D);g.strokeStyle=con.edgeCol;g.globalAlpha=con.edgeA;g.lineWidth=1;g.stroke(D);g.globalAlpha=1;
      const T=new Path2D();for(let i=0;i<16;i++){const a=i/16*TAU;T.moveTo(Math.cos(a)*R*.62,Math.sin(a)*R*.62);T.lineTo(Math.cos(a)*R*.5,Math.sin(a)*R*.5)}stroke2(g,T,pal.main,1,con)}
    else{ /* prism: zwei verdrehte Dreiecke (Hexagramm) mit Opal-Linie */
      for(let k=0;k<2;k++){const T=new Path2D();for(let i=0;i<3;i++){const a=i/3*TAU+(k?Math.PI/3:0)-Math.PI/2,x=Math.cos(a)*R*.82,y=Math.sin(a)*R*.82;i?T.lineTo(x,y):T.moveTo(x,y)}T.closePath();
        stroke2(g,T,opalGrad(g,pal,-R,k?R:-R,R,k?-R:R),2,con)}
      stroke2(g,circ(R*.3),pal.main,1.2,con)}
    return cv}

  /* ── Aura: weiche, senkrechte Leuchtsäule hinter der Figur ── */
  function auraSprite(p){
    const cv=tcv(120,200),g=cv.getContext('2d'),gr=g.createRadialGradient(60,120,6,60,110,100),pal=p.pal;
    gr.addColorStop(0,pal.glow+'cc');gr.addColorStop(.45,pal.main+'55');gr.addColorStop(1,pal.deep+'00');
    g.fillStyle=gr;g.fillRect(0,0,120,200);return cv}

  /* ── Heiligenschein: Ring hinter dem Kopf ── */
  function haloSprite(p){
    const N=128,cv=tcv(N,N),g=cv.getContext('2d'),R=58,pal=p.pal,con=p.con,s=p.shape.halo;g.translate(N/2,N/2);
    const col=s==='star'?opalGrad(g,pal,-R,-R,R,R):pal.main;
    stroke2(g,circ(R),col,s==='single'?1.6:2.2,con);
    if(s==='single'){const T=new Path2D();for(let i=0;i<12;i++){const a=i/12*TAU;T.moveTo(Math.cos(a)*R*.9,Math.sin(a)*R*.9);T.lineTo(Math.cos(a)*R*1.0,Math.sin(a)*R*1.0)}stroke2(g,T,pal.acc,1.4,con);
      const D=new Path2D();for(let i=0;i<4;i++){const a=i/4*TAU,x=Math.cos(a)*R,y=Math.sin(a)*R;D.moveTo(x,y-5);D.lineTo(x+3,y);D.lineTo(x,y+5);D.lineTo(x-3,y);D.closePath()}g.fillStyle=pal.acc;g.fill(D)}
    else if(s==='double'){stroke2(g,circ(R*.82),pal.acc,1.4,con);const T=new Path2D();for(let i=0;i<24;i++){const a=i/24*TAU,r0=R*.82,r1=R*(i%2?.9:.96);T.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);T.lineTo(Math.cos(a)*r1,Math.sin(a)*r1)}stroke2(g,T,pal.main,1.1,con)}
    else{stroke2(g,circ(R*.84),pal.acc,1.2,con);const S=new Path2D();for(let i=0;i<8;i++){const a=i/8*TAU-Math.PI/2,r=i%2?R*.5:R*.84;i?S.lineTo(Math.cos(a)*r,Math.sin(a)*r):S.moveTo(Math.cos(a)*r,Math.sin(a)*r)}S.closePath();
      stroke2(g,S,opalGrad(g,pal,R,-R,-R,R),1.4,con)}
    return cv}

  /* ── Stufe-14-Kennzeichen: kleiner Prisma-Rhombus über dem Kopf ── */
  function markSprite(p){
    const cv=tcv(48,64),g=cv.getContext('2d'),pal=p.pal,con=p.con;g.translate(24,32);
    const P=new Path2D();P.moveTo(0,-26);P.lineTo(14,0);P.lineTo(0,26);P.lineTo(-14,0);P.closePath();
    const gr=opalGrad(g,pal,-14,-26,14,26);g.fillStyle=gr;g.fill(P);
    g.save();g.clip(P);const hl=g.createLinearGradient(-14,-26,14,26);hl.addColorStop(0,'#ffffffcc');hl.addColorStop(.5,'#ffffff00');g.fillStyle=hl;g.fillRect(-14,-26,28,52);g.restore();
    const F=new Path2D();F.moveTo(0,-26);F.lineTo(0,26);F.moveTo(-14,0);F.lineTo(14,0);
    g.strokeStyle='#ffffffaa';g.lineWidth=1;g.stroke(F);stroke2(g,P,pal.main,1.6,con);return cv}

  const planOf=h=>TIERS.plan(h.r|0,h.el,typeof GQ==='undefined'?0:GQ);
  const A=(p,l)=>p.active&&p.layers.includes(l);
  const sealQ=(p)=>p.gq>=1?128:192;

  return{
    /* Boden: Siegel, flach gedrückt, langsam drehend (Sparsam: ohne Drehung) */
    under(c,h,t){const p=planOf(h);if(!A(p,'seal'))return;
      const N=sealQ(p),sp=tget('s'+p.tier+'|'+p.con.kind+'|'+p.shape.seal+'|'+N+'|'+h.el,()=>sealSprite(p,N));
      c.save();c.translate(0,2);c.scale(1,.26);c.rotate(p.pulse?t*.35:0);c.globalAlpha=.9;c.drawImage(sp,-56,-56,112,112);c.restore()},
    /* hinter der Figur: Aura (atmet leise) und Heiligenschein (dreht langsam) */
    mid(c,h,t){const p=planOf(h);if(!p.active)return;
      if(A(p,'aura')){const sp=tget('a'+p.tier+'|'+h.el,()=>auraSprite(p)),br=p.pulse?1+Math.sin(t*1.6)*.05:1;
        c.save();c.globalAlpha=p.auraA*p.con.glowMul*(p.pulse?.9+Math.sin(t*1.6)*.1:1);c.drawImage(sp,-48*br,-176*br+8,96*br,160*br);c.restore()}
      if(A(p,'halo')){const sp=tget('h'+p.tier+'|'+p.con.kind+'|'+p.shape.halo,()=>haloSprite(p));
        c.save();c.translate(0,p.tier===14?-62:-64);c.rotate(p.pulse?t*(p.tier===14?.25:-.2):0);c.globalAlpha=.9;const hs=p.shape.hs||72;c.drawImage(sp,-hs/2,-hs/2,hs,hs);c.restore()}
      if(p.tier===14&&A(p,'mark')){const sp=tget('m14',()=>markSprite(p));c.save();c.translate(0,-126+Math.sin(t*1.8)*2);c.globalAlpha=.95;c.drawImage(sp,-11,-15,22,30);c.restore()}},
    /* Vordergrund: wenige Funken */
    over(c,h,t){const p=planOf(h);if(!p.active)return;
      if(p.motes>0&&A(p,'motes')){c.save();c.fillStyle=p.pal.acc;c.strokeStyle=p.con.edgeCol;c.lineWidth=.8;
        for(let i=0;i<p.motes;i++){const a=t*.9+i*TAU/p.motes,x=Math.cos(a)*34,y=-70+Math.sin(a*1.3)*50,q=1.6+Math.sin(t*3+i)*.6;
          c.globalAlpha=.55+.35*Math.sin(t*2.4+i*1.7);c.beginPath();c.moveTo(x,y-q*2);c.lineTo(x+q*.6,y-q*.6);c.lineTo(x+q*2,y);c.lineTo(x+q*.6,y+q*.6);c.lineTo(x,y+q*2);c.lineTo(x-q*.6,y+q*.6);c.lineTo(x-q*2,y);c.lineTo(x-q*.6,y-q*.6);c.closePath();c.fill()}c.restore()}},

    /* Beschwörung: Farbumschlag + Rahmen, der sich zieht (gate.t = Sekunden seit Torstart) */
    altarOverlay(c,W,H,gate,time){const pal=gate.pal;if(!pal)return;const gt=gate.t;
      const wash=Math.min(.55,Math.max(0,(gt-1.2)*.9));
      if(wash>0){const gr=c.createRadialGradient(W/2,H*.5,10,W/2,H*.5,Math.max(W,H)*.7);gr.addColorStop(0,pal.glow);gr.addColorStop(.5,pal.main);gr.addColorStop(1,pal.deep);
        c.save();c.globalAlpha=wash;c.fillStyle=gr;c.fillRect(0,0,W,H);c.restore()}
      const f=Math.min(1,Math.max(0,(gt-1.3)/.9)),m=Math.min(W,H)*.06;   // Rahmen zieht sich von den Ecken aus zu
      if(f>0){c.save();c.lineWidth=3;c.strokeStyle=gate.tier===14?opalGrad(c,pal,0,0,W,H):pal.acc;c.shadowColor=pal.glow;c.shadowBlur=12;
        const w=W-2*m,hh=H-2*m,seg=[[m,m,m+w,m,w],[m+w,m,m+w,m+hh,hh],[m+w,m+hh,m,m+hh,w],[m,m+hh,m,m,hh]];
        c.beginPath();for(const [x0,y0,x1,y1,len] of seg){const u=Math.min(1,f*1.15);c.moveTo(x0,y0);c.lineTo(x0+(x1-x0)*u,y0+(y1-y0)*u)}c.stroke();
        if(f>=1){c.fillStyle=pal.acc;for(const [x,y] of[[m,m],[W-m,m],[W-m,H-m],[m,H-m]]){c.beginPath();c.moveTo(x,y-7);c.lineTo(x+5,y);c.lineTo(x,y+7);c.lineTo(x-5,y);c.closePath();c.fill()}}
        c.restore()}},
    /* Klang-Akzent je Stufe (aus tone() zusammengesetzt, keine Dateien) */
    sound(t){if(typeof tone!=='function')return;
      const seq={10:[[784,.5,'sine',.07,0],[1175,.7,'sine',.06,.12]],
        11:[[392,.8,'triangle',.07,0],[587,.9,'sine',.06,.14],[880,1,'sine',.05,.3]],
        12:[[523,.7,'sine',.07,0],[784,.7,'sine',.06,.12],[1047,.9,'sine',.06,.26],[1568,1.1,'sine',.04,.4]],
        13:[[659,.8,'triangle',.07,0],[988,.8,'sine',.07,.14],[1319,1,'sine',.06,.28],[1976,1.3,'sine',.05,.44],[2637,1.4,'sine',.03,.6]],
        14:[[523,1,'sine',.07,0],[784,1,'sine',.07,.1],[1047,1,'sine',.07,.2],[1319,1,'sine',.06,.3],[1568,1.2,'sine',.06,.42],[2093,1.6,'sine',.05,.56],[3136,1.8,'sine',.03,.72]]}[t]||[];
      for(const [f,d,ty,v,dl] of seq)tone(f,d,ty,v,f,dl)},
    /* Karten-Glanz und Rahmen: aus den Paletten erzeugt, eine einzige <style>-Zeile */
    css(){let s='';for(let t=10;t<=14;t++){const P=TIER_CFG[t].pal;
        const bg=t===14?`linear-gradient(160deg,#4d5294,#272b5c 58%,#3d3170)`:t===13?`linear-gradient(140deg,#ffe6a0,${P.main} 45%,${P.deep})`:t===12?`radial-gradient(circle at 50% 35%,${P.main},${P.deep} 80%)`:t===11?`radial-gradient(circle at 30% 25%,${P.main},${P.deep} 78%)`:`linear-gradient(145deg,${P.main}33,${P.deep})`;
        const bd=t===14?'border-color:transparent;background-image:'+bg+',linear-gradient(120deg,#ffb3d9,#b3e8ff,#fff3b3,#c9b3ff);background-origin:border-box;background-clip:padding-box,border-box':'border-color:'+P.main+';background:'+bg;
        const st='color:'+(t===10||t===14?'#ffffff':P.acc);
        s+=`.tile.r${t}{${bd};box-shadow:inset 0 0 0 1px ${P.edge}aa,0 0 ${t>=13?12:7}px ${P.glow}66;animation:none}`+
           `.tile.r${t} .st{${st};font-weight:900;background:none;-webkit-text-fill-color:currentColor}`+
           `.tile.r${t}::after,.pull.r${t}::after,.card.tp${t}::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;background:linear-gradient(105deg,transparent 40%,${t===14?'#ffffffcc':P.glow+'88'} 50%,transparent 60%);background-size:260% 100%;background-position:130% 0;animation:tsheen ${t>=13?7:9}s ${t}s infinite}`+
           `.pull.r${t}{border-color:${P.main};box-shadow:0 0 ${t>=13?24:16}px ${P.glow};animation:pin .35s var(--d) forwards,trev .9s var(--d) 1}`+
           `.card.tp${t}{border-color:${P.main};box-shadow:0 0 6px ${P.glow}88}`}
      s+='@keyframes tsheen{0%,70%{background-position:130% 0}100%{background-position:-30% 0}}'+
         '@keyframes trev{0%{filter:brightness(3) saturate(.3)}60%{filter:brightness(1.4)}100%{filter:none}}'+
         '.tile,.card{position:relative}'+
         '@media(prefers-reduced-motion:reduce){.tile::after,.pull::after,.card::after{animation:none!important}}';
      let el=document.getElementById('tierCss');if(!el){el=document.createElement('style');el.id='tierCss';document.head.appendChild(el)}el.textContent=s},
    size:()=>TSPR.size
  }})();
TFX.css();
