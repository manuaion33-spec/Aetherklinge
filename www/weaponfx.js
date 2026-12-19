/* Waffen-Glow und Teilchen im Kampf (rein optisch, ohne Kampflogik). Siehe CLAUDE.md §45. Daten in weaponfxdata.js (WFX).
   Wird aus drawHero() im Bild-Helden-Zweig gerufen, im Bildraum des Sprites (dx, dy = linke obere Ecke, K = Einheiten je Bildpixel).
   Kein Zufall, keine Listen: Teilchenstellen folgen aus Zeit, Held-id und Index. Nutzt glow() aus draw.js (GSP, in guard.js angemeldet). */
const WFXR=(()=>{
  const TAU=6.2832;
  const kindOf=h=>h&&WFX.W[h.w]||WFX.DEFAULT;
  /* ---- BILD-SCHLEIFE: keine neuen Objekte, keine Pfeilfunktionen, kein push/map/filter/slice ---- */
  function draw(c,h,t,dx,dy,K){
    if(!h||!(t>0)||c.globalAlpha<.3||typeof WFX==='undefined'||typeof glow!=='function')return;
    const id=h.id|0,an=WFX.A[id];if(!an)return;
    const gn=WFX.G[id]||1;
    const P=WFX.W[h.w]||WFX.DEFAULT,G=P.glow,E=(WFX.C&&WFX.C[id])||ELEM[h.el]||ELEM.aether,gq=typeof GQ!=='undefined'?GQ:0;
    const boost=1+((h.gauge>=100||h.ug>=100)?P.boost.ready:0)+((h.dash||h.jz>1)?P.boost.act:0);
    const pu=1+G.pulse*Math.sin(t*3.1+id*.9),op=c.globalCompositeOperation,a0=c.globalAlpha;
    c.globalCompositeOperation='lighter';
    for(let k=0;k<an.length;k++){const p=an[k],x=dx+p[0]*K,y=dy+p[1]*K;
      glow(c,x,y,G.r*pu*(.85+.15*boost)*(.7+.3*gn),E.c,G.a*gn*boost*(gq>=2?.7:1));
      glow(c,x,y,G.r*.38*pu,E.l,G.a*.9*gn*boost*(gq>=2?.7:1));
      const F=P.fx;if(!F||gq>=WFX.GQ_PART)continue;
      const T=WFX.TYPE[F.t],n=gq>=1?(F.n+1)>>1:F.n,sh=T.shape;c.fillStyle=T.col==='c'?E.c:E.l;c.strokeStyle=c.fillStyle;
      for(let j=0;j<n&&j<WFX.MAXP;j++){
        const hs=Math.sin(id*12.9898+j*78.233+k*37.719)*43758.5453,ph=((t*boost*.85/T.life)+j/n+(hs-Math.floor(hs)))%1;
        const px=x+Math.sin(ph*TAU+j*2.1+k)*T.drift*.5+(((hs*7)%1)-.5)*F.spread,py=y-ph*T.rise*T.life*.9,sz=T.size*(1-ph*.4);
        c.globalAlpha=a0*T.a*Math.sin(ph*3.1416);
        if(sh==='dot')c.fillRect(px-sz*.5,py-sz*.5,sz,sz);
        else if(sh==='ring'){c.lineWidth=.8;c.beginPath();c.arc(px,py,sz*.6,0,TAU);c.stroke()}
        else{c.beginPath();c.moveTo(px,py-sz);c.lineTo(px+sz*.7,py);c.lineTo(px,py+sz);c.lineTo(px-sz*.7,py);c.closePath();c.fill()}}
      c.globalAlpha=a0}
    c.globalCompositeOperation=op;c.globalAlpha=a0}
  /* ---- ENDE BILD-SCHLEIFE ---- */
  return{draw,kindOf}})();
