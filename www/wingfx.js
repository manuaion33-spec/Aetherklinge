/* Flügel zeichnen (Patch 0.21). Regeln und Zahlen in wings.js (WING).
   Eine Seite wird einmal je Stufe, Element und Stil vorgezeichnet (LRU WCACHE, Grenze WING.CFG.lim, in guard.js angemeldet)
   und für die andere Seite gespiegelt. Im Bild nur drawImage mit leichtem Flügelschlag, keine neuen Objekte. */
const WINGFX=(()=>{
  const C=WING.CFG,WCACHE=new Map();
  const px=()=>typeof PXS!=='undefined'&&PXS.on();
  /* Maße der Vorzeichnung (Helden-Einheiten): Wurzel bei (OX,OY) */
  const OX=14,OY=1;
  function dims(p){const L=p.len*1.02+18;return{w:L+OX,h:L*1.12+OY+16,oy:L*1.12}}
  function hexA(h,a){return'rgba('+parseInt(h.slice(1,3),16)+','+parseInt(h.slice(3,5),16)+','+parseInt(h.slice(5,7),16)+','+a+')'}
  /* eine weiche Feder entlang +x: gerundete Spitze, leicht nach hinten gebogen */
  function feather(g,L,w,bend){g.beginPath();g.moveTo(0,0);
    g.bezierCurveTo(L*.28,-w*1.05,L*.78,-w*.95+bend,L,bend*.6);
    g.bezierCurveTo(L*1.01,w*.38+bend*.6,L*.72,w*.62+bend,L*.32,w*.5);
    g.quadraticCurveTo(L*.1,w*.3,0,0);g.closePath()}
  function make(p){const D=dims(p),S=C.res,cv=document.createElement('canvas');cv.width=Math.ceil(D.w*S);cv.height=Math.ceil(D.h*S);
    const g=cv.getContext('2d');g.scale(S,S);g.translate(OX,D.oy);g.lineCap='round';g.lineJoin='round';const col=p.col,nn=Math.max(1,p.n-1);
    for(let k=0;k<p.rows;k++){const front=k===p.rows-1,ra=k===0&&p.rows>1?.72:front?1:.86;
      for(let i=p.n-1;i>=0;i--){const a=WING.ang(p,i),L=WING.flen(p,k,i),w=p.w*(1-.18*i/nn)*(front?.92:1),bend=w*.35;
        g.save();g.rotate(a);feather(g,L,w,bend);
        const gr=g.createLinearGradient(0,0,L,0);gr.addColorStop(0,hexA(col.root,.0));gr.addColorStop(.18,hexA(col.root,.85));gr.addColorStop(.62,hexA(col.mid,.9));gr.addColorStop(1,hexA(col.tip,.95));
        g.globalAlpha=p.a*ra;g.fillStyle=gr;g.fill();
        g.globalAlpha=p.a*ra*.5;g.strokeStyle=hexA(col.shade,.55);g.lineWidth=.55;g.stroke();          /* zarte Kontur statt harter Kante */
        if(p.edge&&front){g.globalAlpha=p.edge*.55;g.strokeStyle=col.edge;g.lineWidth=.8;g.beginPath();g.moveTo(L*.35,-w*.9);g.bezierCurveTo(L*.7,-w*.95+bend,L*.95,-w*.2+bend,L,bend*.6);g.stroke()}
        g.globalAlpha=p.a*ra*.6;g.strokeStyle=col.shaft;g.lineWidth=.6;g.beginPath();g.moveTo(L*.08,0);g.quadraticCurveTo(L*.5,bend*.35,L*.9,bend*.55);g.stroke();
        if(p.fil&&k===0&&i%2===0){g.globalAlpha=.32;g.strokeStyle=col.shaft;g.lineWidth=.5;g.beginPath();g.moveTo(L*.95,bend*.6);g.quadraticCurveTo(L*1.08,bend,L*1.16,bend*1.4);g.stroke()}
        g.restore()}}
    /* Deckfedern an der Wurzel: weiche Rundung, verbindet Flügel und Rücken */
    g.save();g.rotate(WING.ang(p,0)+.35);g.globalAlpha=p.a*1.05;const cg=g.createLinearGradient(0,-6,0,6);cg.addColorStop(0,hexA(col.root,.95));cg.addColorStop(1,hexA(col.mid,.75));
    g.fillStyle=cg;g.beginPath();g.ellipse(p.len*.16,0,p.len*.18,p.w*.85,0,0,Math.PI*2);g.fill();g.restore();
    /* Flügelbogen: feine, glatte Linie entlang der Vorderkante */
    if(p.arm){const a=WING.ang(p,0),L=WING.flen(p,p.rows-1,0)*.62;g.globalAlpha=p.arm;g.strokeStyle=p.edge?col.edge:col.arm;g.lineWidth=1.1;
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(Math.cos(a-.35)*L*.6,Math.sin(a-.35)*L*.6,Math.cos(a)*L,Math.sin(a)*L);g.stroke()}
    g.globalAlpha=1;
    if(px())try{const d=g.getImageData(0,0,cv.width,cv.height);PXS.clean(d.data);g.putImageData(d,0,0)}catch(e){}
    return{cv,w:D.w,h:D.h,oy:D.oy}}
  function sprite(p){const k=p.key+(px()?'|p':'');let s=WCACHE.get(k);if(s){WCACHE.delete(k);WCACHE.set(k,s);return s}
    s=make(p);WCACHE.set(k,s);while(WCACHE.size>C.lim)WCACHE.delete(WCACHE.keys().next().value);return s}
  const isArt=h=>typeof artOn==='function'&&artOn()&&typeof HIMG!=='undefined'&&typeof artEl==='function'&&!!HIMG[artEl(h.el)];
  function warm(units){const q=typeof GQ!=='undefined'?GQ:0;for(const u of units)if(WING.show(u.r|0,u.look&&u.look.wings))sprite(WING.plan(u.r,u.el,u.asc|0,q))}
  /* ---- BILD-SCHLEIFE ---- */
  /* Helden-Koordinaten (Fußpunkt 0,0), hinter der Figur, nach Aura und Siegel */
  function draw(c,h,t){const r=h.r|0;if(!WING.show(r,h.look&&h.look.wings)||c.globalAlpha<.35)return;
    const q=typeof GQ!=='undefined'?GQ:0,p=WING.plan(r,h.el,h.asc|0,q),s=sprite(p),art=isArt(h);
    const k=p.scale*(art?C.art.k:1),bx=art?C.art.pivX:C.pivX,by=art?C.art.pivY:C.pivY,fl=p.flap?Math.sin(t*C.hz*6.2832+(h.i|0))*p.flap:0;
    const sm=c.imageSmoothingEnabled;if(px())c.imageSmoothingEnabled=false;
    for(let sd=-1;sd<=1;sd+=2){c.save();c.translate(sd*bx,by);c.scale(sd*k,k);c.rotate(fl-p.lift);
      c.drawImage(s.cv,-OX,-s.oy,s.w,s.h);
      if(p.pair2){c.rotate(.95+fl*.5);c.scale(.56,.56);c.globalAlpha*=p.pair2;c.drawImage(s.cv,-OX,-s.oy,s.w,s.h)}
      c.restore()}
    c.imageSmoothingEnabled=sm}
  /* ---- ENDE BILD-SCHLEIFE ---- */
  const stats=()=>({cache:WCACHE.size,lim:C.lim});
  return{WCACHE,draw,warm,sprite,make,stats,flush:()=>WCACHE.clear()}})();
