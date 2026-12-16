/* Rüstungs-Schimmer (Patch 0.21 B): nur Zeichnen. Daten in tiers.js (TIER_ARMOR).
   Aus dem fertigen Körperbild (gezeichneter Held: SPR-Sprite, Illustration: artVariant) wird einmal je Bild eine Rüstungsmaske erzeugt:
   alles unter dem Kopf (TIER_ARMOR.head), weich ausgeblendet. Auf Stufe 10–13 liegt darauf ein feiner, eingefärbter Glanz mit wanderndem Streifen,
   ab Stufe 14 eine schwarz leuchtende Schicht mit Kante und Blitzen (14 rot, 15–20 je eigene Farbe, TIER_ARMOR.col/bp/dc).
   Stufe 18–20 tragen zusätzlich einen Regenbogen-Glanzwisch (TIER_ARMOR.rb): ein vorgezeichnetes Farbband in der Form der Rüstung, im Bild nur ein Ausschnitt-drawImage.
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
    const ft=y0;   /* oberste Zeile der ganzen Figur (Hörner, Helm, Waffe), vor der Körper-Auswahl unten */
    /* Körper statt Waffenspitze: oberste Zeile mit mindestens einem Viertel der breitesten Zeile */
    {let mx=0;const rc=new Uint16Array(H);for(let y=y0;y<=y1;y++){let n=0;for(let x=x0;x<=x1;x++)if(px[(y*W+x)*4+3]>40)n++;rc[y]=n;if(n>mx)mx=n}for(let y=y0;y<=y1;y++)if(rc[y]>=mx*.25){y0=y;break}}
    const ys=hy>0?Math.max(y0,H*hy):y0+(y1-y0)*A.head,yf=Math.max(1,(y1-y0)*A.feather),hm=P.dark?(P.headMul||0):0,wy=y=>y<ys?hm:y>ys+yf?1:hm+(1-hm)*(y-ys)/yf;   /* Stufe 14: auch Kopf und Helm sind dunkel (schwächer), ohne harte Kante am Hals */
    const out=g.createImageData(W,H),o=out.data,C=P.dark?(P.dc||[8,2,10]):tint(r,el,P.mix);
    for(let y=0;y<H;y++){const w=wy(y);if(!w)continue;for(let x=0;x<W;x++){const i=(y*W+x)*4,a=px[i+3];if(a<8)continue;o[i]=C[0];o[i+1]=C[1];o[i+2]=C[2];o[i+3]=Math.round(a*w)}}
    g.putImageData(out,0,0);
    let rim=null,rb=null;
    if(P.dark){rim=document.createElement('canvas');rim.width=W;rim.height=H;const rg=rim.getContext('2d'),ri=rg.createImageData(W,H),q=ri.data,R=hex(P.col||P.red),e=CFG.edge;
      for(let y=e;y<H-e;y++){const w=wy(y);if(!w)continue;for(let x=e;x<W-e;x++){const i=(y*W+x)*4;if(px[i+3]<140)continue;
        if(px[((y-e)*W+x)*4+3]<40||px[((y+e)*W+x)*4+3]<40||px[(y*W+x-e)*4+3]<40||px[(y*W+x+e)*4+3]<40){q[i]=R[0];q[i+1]=R[1];q[i+2]=R[2];q[i+3]=Math.round(255*w)}}}
      rg.putImageData(ri,0,0);
      if(typeof rg.filter!=='undefined'){const gl=document.createElement('canvas');gl.width=W;gl.height=H;const gg=gl.getContext('2d');gg.filter='blur('+CFG.glowBlur+'px)';gg.drawImage(rim,0,0);gg.filter='none';gg.drawImage(rim,0,0);rim=gl}}
    /* Regenbogen (Stufe 18–20): Farbverlauf von oben nach unten, auf die Rüstungsform zugeschnitten. Gesättigter als der Elementglanz (HSL 100 %). */
    if(P.rb){rb=document.createElement('canvas');rb.width=W;rb.height=H;const bg=rb.getContext('2d'),gr=bg.createLinearGradient(0,ys,0,y1);
      for(let i=0;i<=6;i++)gr.addColorStop(i/6,'hsl('+(i*50)+',100%,'+(i&1?64:58)+'%)');
      bg.fillStyle=gr;bg.fillRect(0,0,W,H);bg.globalCompositeOperation='destination-in';bg.drawImage(cv,0,0)}
    t.width=t.height=0;
    return{cv,rim,rb,W,H,bx:x0,by:ys,bw:x1-x0,bh:y1-ys,ty:ft,r}}
  function get(src,r,el,hy){if(!src||!src.width)return null;let m=ARMC.get(src);
    if(m&&m.r===r&&m.el===el){ARMC.delete(src);ARMC.set(src,m);return m.v}
    const v=make(src,r,el,hy);m={r,el,v};ARMC.set(src,m);while(ARMC.size>CFG.lim)ARMC.delete(ARMC.keys().next().value);return v}
  const tierOf=h=>{const r=h.r|0;return r>=10?Math.min(20,r):0};
  /* Vorladen (Kampfbeginn): nichts zu tun, die Maske braucht das fertige Körperbild; sie entsteht beim ersten Bild und bleibt im LRU. */
  /* ---- BILD-SCHLEIFE ---- */
  /* Über dem Körperbild zeichnen: src = Körperbild, dx..dh = wohin es gezeichnet wurde (aktuelle Transformation),
     hy = Anteil der Bildhöhe, ab dem die Rüstung beginnt (Hals), 0 = selbst messen */
  function draw(c,h,src,dx,dy,dw,dh,t,hy){const r=tierOf(h);if(!r||c.globalAlpha<.35||typeof TIER_ARMOR==='undefined')return;const m=get(src,r,h.el,hy);if(!m)return;
    const P=TIER_ARMOR[r],sx=dw/m.W,sy=dh/m.H,gq=typeof GQ!=='undefined'?GQ:0,a0=c.globalAlpha,op=c.globalCompositeOperation;
    if(P.dark){c.globalAlpha=a0*P.dark;c.drawImage(m.cv,dx,dy,dw,dh);
      if(m.rim){c.globalAlpha=a0*P.rim*(.7+.3*Math.sin(t*3.1+(h.id|0)));c.drawImage(m.rim,dx,dy,dw,dh)}}
    else{c.globalCompositeOperation='screen';c.globalAlpha=a0*P.a;c.drawImage(m.cv,dx,dy,dw,dh)}
    /* wandernder Glanzstreifen, nur auf der Rüstung */
    if(gq<2){const ph=((t+(h.id|0)*.37)%P.per)/P.per;if(ph<.5){const u=ph/.5,bx=dx+(m.bx-m.bw*.2+u*m.bw*1.4)*sx,top=dy+m.by*sy,hh=m.bh*sy;
        c.save();c.beginPath();c.moveTo(bx,top);c.lineTo(bx+P.bw,top);c.lineTo(bx+P.bw-hh*.35,top+hh);c.lineTo(bx-hh*.35,top+hh);c.closePath();c.clip();
        c.globalCompositeOperation='screen';c.globalAlpha=a0*P.band*Math.sin(u*Math.PI);
        if(P.dark){if(m.rim)c.drawImage(m.rim,dx,dy,dw,dh)}else{c.drawImage(m.cv,dx,dy,dw,dh);c.drawImage(m.cv,dx,dy,dw,dh)}
        c.restore()}}
    /* Regenbogen-Glanzwisch (nur 18–20): eigener Takt, gegenüber dem Streifen oben um eine halbe Periode versetzt, damit beide nie zusammenfallen.
       Nur im aktiven Teil des Takts (act), weich ein- und ausgeblendet, Deckkraft gedeckelt (rb.a). Kein neues Objekt, nur clip und drawImage. */
    if(P.rb&&m.rb&&gq<2){const R=P.rb,ph=((t+(h.id|0)*.29+R.per*.5)%R.per)/R.per;
      if(ph<R.act){const u=ph/R.act,bx=dx+(m.bx-m.bw*.2+u*m.bw*1.4)*sx,top=dy+m.by*sy,hh=m.bh*sy,bw=R.bw*sx;
        c.save();c.beginPath();c.moveTo(bx,top);c.lineTo(bx+bw,top);c.lineTo(bx+bw-hh*.3,top+hh);c.lineTo(bx-hh*.3,top+hh);c.closePath();c.clip();
        c.globalCompositeOperation='screen';c.globalAlpha=a0*R.a*Math.sin(u*Math.PI);c.drawImage(m.rb,dx,dy,dw,dh);c.restore()}}
    c.globalCompositeOperation=op;
    /* Stufe 14–20: Blitze (14 rot, 15–20 je Stufenfarbe) über der ganzen Figur, vom Boden bis über Kopf, Helm und Waffe, seitlich bis über Flügel und Aura.
       Kein Clip auf die Rüstung (der schnitt früher auf Halshöhe ab): nur der Kasten um die Figur (mit Rand) begrenzt die Punkte.
       Form wechselt P.fps-mal je Sekunde (fester Keim aus Zeit und Held, kein Zufall). */
    if(P.dark&&gq<2&&typeof BOLT!=='undefined'){const fr=Math.floor(t*P.fps),F=P.field,fx=dx+m.bx*sx,fw=m.bw*sx,ft=dy+m.ty*sy,fb=dy+(m.by+m.bh)*sy,fh=fb-ft,
        bx0=fx-fw*F.side,bx1=fx+fw*(1+F.side),by0=ft-fh*F.top,by1=fb+fh*F.ground,pal=BOLT.PAL[P.bp||'red']||BOLT.PAL.red;
      const dt=h.dtl?1:0,nb=P.bolts+dt*2,sk=dt?F.skip*.3:F.skip,wkb=.62*sx*(P.bwk||1)*(dt?1.55:1);   /* Heldenseite (dtl): mehr, dickere, seltener ausfallende Blitze */
      for(let b=0;b<nb;b++){const sd=((Math.imul(fr,2654435761)^Math.imul(h.id|0,97)^Math.imul(b+1,40503))>>>0)||1;if(BOLT.rand(sd,7)<sk)continue;
        const ux=BOLT.rand(sd,1),vx=BOLT.rand(sd,2),up=b&1;   /* jeder zweite Blitz läuft von unten nach oben */
        const xa=fx+fw*(.1+.8*ux),xb=fx+fw*(.1+.8*vx),ya=up?fb+fh*F.ground*.5:by0+fh*F.top*.4*BOLT.rand(sd,3),yb=up?by0+fh*F.top*.4*BOLT.rand(sd,4):fb+fh*F.ground*.5;
        BOLT.arc(c,xa,ya,xb,yb,sd,pal[0],pal[1],P.core,P.ba||1,wkb,0,bx0,by0,bx1,by1)}}
    c.globalAlpha=a0}
  /* ---- ENDE BILD-SCHLEIFE ---- */
  const stats=()=>({cache:ARMC.size,lim:CFG.lim});
  return{CFG,ARMC,draw,get,tierOf,stats,flush:()=>ARMC.clear()}})();
