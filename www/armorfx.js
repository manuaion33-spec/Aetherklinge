/* Rüstungs-Schimmer (Patch 0.21 B): nur Zeichnen. Daten in tiers.js (TIER_ARMOR).
   Aus dem fertigen Körperbild (gezeichneter Held: SPR-Sprite, Illustration: artVariant) wird einmal je Bild eine Rüstungsmaske erzeugt:
   alles unter dem Kopf (TIER_ARMOR.head), weich ausgeblendet. Auf Stufe 10–13 liegt darauf ein feiner, eingefärbter Glanz mit wanderndem Streifen,
   auf Stufe 14 eine schwarz leuchtende Schicht mit roter Kante und roten Blitzen.
   Vorgezeichnetes liegt im LRU ARMC (guard.js „Rüstungs-Schimmer“). Im Bild nur drawImage, clip und einfache Pfade, keine neuen Objekte. */
const ARMFX=(()=>{
  const CFG={lim:20,edge:2,glowBlur:3};
  const ARMC=new Map();
  const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const metal=r=>(typeof TIER_CFG!=='undefined'&&TIER_CFG[r]&&TIER_CFG[r].pal)?TIER_CFG[r].pal.main:'#e8ecf4';
  const elc=el=>(typeof VFXD!=='undefined'&&VFXD.EL[el])?VFXD.EL[el].pal[3]:'#ffffff';
  const tint=(r,el,k)=>{const a=hex(metal(r)),b=hex(elc(el));return[0,1,2].map(i=>Math.round(a[i]+(b[i]-a[i])*k))};
  /* Rüstungsmaske und Schichten für ein Körperbild bauen (einmal je Bild, Stufe und Element) */
  function make(src,r,el,hy){const W=src.width,H=src.height,A=TIER_ARMOR,P=A[r];
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
    const t=document.createElement('canvas');t.width=W;t.height=H;const tg=t.getContext('2d');tg.drawImage(src,0,0);
    const d=tg.getImageData(0,0,W,H),px=d.data;let y0=H,y1=0,x0=W,x1=0;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(px[(y*W+x)*4+3]>40){if(y<y0)y0=y;if(y>y1)y1=y;if(x<x0)x0=x;if(x>x1)x1=x}
    if(y1<=y0)return null;
    /* Körper statt Waffenspitze: oberste Zeile mit mindestens einem Viertel der breitesten Zeile */
    {let mx=0;const rc=new Uint16Array(H);for(let y=y0;y<=y1;y++){let n=0;for(let x=x0;x<=x1;x++)if(px[(y*W+x)*4+3]>40)n++;rc[y]=n;if(n>mx)mx=n}for(let y=y0;y<=y1;y++)if(rc[y]>=mx*.25){y0=y;break}}
    const ys=hy>0?Math.max(y0,H*hy):y0+(y1-y0)*A.head,yf=Math.max(1,(y1-y0)*A.feather),wy=y=>y<ys?0:y>ys+yf?1:(y-ys)/yf;
    const out=g.createImageData(W,H),o=out.data,C=r===14?[8,2,10]:tint(r,el,P.mix);
    for(let y=0;y<H;y++){const w=wy(y);if(!w)continue;for(let x=0;x<W;x++){const i=(y*W+x)*4,a=px[i+3];if(a<8)continue;o[i]=C[0];o[i+1]=C[1];o[i+2]=C[2];o[i+3]=Math.round(a*w)}}
    g.putImageData(out,0,0);
    let rim=null;
    if(r===14){rim=document.createElement('canvas');rim.width=W;rim.height=H;const rg=rim.getContext('2d'),ri=rg.createImageData(W,H),q=ri.data,R=hex(P.red),e=CFG.edge;
      for(let y=e;y<H-e;y++){const w=wy(y);if(!w)continue;for(let x=e;x<W-e;x++){const i=(y*W+x)*4;if(px[i+3]<140)continue;
        if(px[((y-e)*W+x)*4+3]<40||px[((y+e)*W+x)*4+3]<40||px[(y*W+x-e)*4+3]<40||px[(y*W+x+e)*4+3]<40){q[i]=R[0];q[i+1]=R[1];q[i+2]=R[2];q[i+3]=Math.round(255*w)}}}
      rg.putImageData(ri,0,0);
      if(typeof rg.filter!=='undefined'){const gl=document.createElement('canvas');gl.width=W;gl.height=H;const gg=gl.getContext('2d');gg.filter='blur('+CFG.glowBlur+'px)';gg.drawImage(rim,0,0);gg.filter='none';gg.drawImage(rim,0,0);rim=gl}}
    t.width=t.height=0;
    return{cv,rim,W,H,bx:x0,by:ys,bw:x1-x0,bh:y1-ys,r}}
  function get(src,r,el,hy){if(!src||!src.width)return null;let m=ARMC.get(src);
    if(m&&m.r===r&&m.el===el){ARMC.delete(src);ARMC.set(src,m);return m.v}
    const v=make(src,r,el,hy);m={r,el,v};ARMC.set(src,m);while(ARMC.size>CFG.lim)ARMC.delete(ARMC.keys().next().value);return v}
  let SD=1;function rnd(){SD^=SD<<13;SD>>>=0;SD^=SD>>>17;SD^=SD<<5;SD>>>=0;return SD/4294967296}
  const tierOf=h=>{const r=h.r|0;return r>=10?Math.min(14,r):0};
  /* Vorladen (Kampfbeginn): nichts zu tun, die Maske braucht das fertige Körperbild; sie entsteht beim ersten Bild und bleibt im LRU. */
  /* ---- BILD-SCHLEIFE ---- */
  /* Über dem Körperbild zeichnen: src = Körperbild, dx..dh = wohin es gezeichnet wurde (aktuelle Transformation),
     hy = Anteil der Bildhöhe, ab dem die Rüstung beginnt (Hals), 0 = selbst messen */
  function draw(c,h,src,dx,dy,dw,dh,t,hy){const r=tierOf(h);if(!r||c.globalAlpha<.35||typeof TIER_ARMOR==='undefined')return;const m=get(src,r,h.el,hy);if(!m)return;
    const P=TIER_ARMOR[r],sx=dw/m.W,sy=dh/m.H,gq=typeof GQ!=='undefined'?GQ:0,a0=c.globalAlpha,op=c.globalCompositeOperation;
    if(r===14){c.globalAlpha=a0*P.dark;c.drawImage(m.cv,dx,dy,dw,dh);
      if(m.rim){c.globalAlpha=a0*P.rim*(.7+.3*Math.sin(t*3.1+(h.id|0)));c.drawImage(m.rim,dx,dy,dw,dh)}}
    else{c.globalCompositeOperation='screen';c.globalAlpha=a0*P.a;c.drawImage(m.cv,dx,dy,dw,dh)}
    /* wandernder Glanzstreifen, nur auf der Rüstung */
    if(gq<2){const ph=((t+(h.id|0)*.37)%P.per)/P.per;if(ph<.5){const u=ph/.5,bx=dx+(m.bx-m.bw*.2+u*m.bw*1.4)*sx,top=dy+m.by*sy,hh=m.bh*sy;
        c.save();c.beginPath();c.moveTo(bx,top);c.lineTo(bx+P.bw,top);c.lineTo(bx+P.bw-hh*.35,top+hh);c.lineTo(bx-hh*.35,top+hh);c.closePath();c.clip();
        c.globalCompositeOperation='screen';c.globalAlpha=a0*P.band*Math.sin(u*Math.PI);
        if(r===14){if(m.rim)c.drawImage(m.rim,dx,dy,dw,dh)}else{c.drawImage(m.cv,dx,dy,dw,dh);c.drawImage(m.cv,dx,dy,dw,dh)}
        c.restore()}}
    c.globalCompositeOperation=op;
    /* Stufe 14: rote Blitze über der Rüstung, Form wechselt P.fps-mal je Sekunde (fester Zufall aus Zeit und Held, eigener xorshift) */
    if(r===14&&gq<2){const fr=Math.floor(t*P.fps),x0=dx+m.bx*sx,y0=dy+m.by*sy,w=m.bw*sx,hh=m.bh*sy;SD=((fr*2654435761+(h.id|0)*97)>>>0)||1;
      c.save();c.beginPath();c.rect(x0,y0,w,hh);c.clip();c.lineCap='round';c.lineJoin='round';
      for(let b=0;b<P.bolts;b++){if(rnd()<.35)continue;let x=x0+w*(.15+.7*rnd()),y=y0+hh*.05*rnd();const steps=4+((rnd()*3)|0);
        c.beginPath();c.moveTo(x,y);for(let i=0;i<steps;i++){x+=(rnd()-.5)*w*.28;y+=hh/steps*(.7+.6*rnd());c.lineTo(x,y)}
        c.globalAlpha=a0*.55;c.strokeStyle=P.red;c.lineWidth=2.4*sx;c.stroke();c.globalAlpha=a0*.9;c.strokeStyle=P.core;c.lineWidth=.8*sx;c.stroke()}
      c.restore()}
    c.globalAlpha=a0}
  /* ---- ENDE BILD-SCHLEIFE ---- */
  const stats=()=>({cache:ARMC.size,lim:CFG.lim});
  return{CFG,ARMC,draw,get,tierOf,stats,flush:()=>ARMC.clear()}})();
