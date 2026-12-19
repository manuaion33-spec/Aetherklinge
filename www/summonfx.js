/* Schatten-Beschwörungen im Pixelstil (rein optisch, ohne Kampflogik). Siehe CLAUDE.md §110.
   Eine Fähigkeit kann eine Beschwörung zeigen: spec.sum je Kunstart (roster.js) → ABIL.summonOf(h,kind) → SUMFX.cast.
   Die Wirkung kommt allein aus den Bausteinen der Fähigkeit (abilities.js); hier wird nur gezeichnet.
   igron     Eisritter Igron: erscheint aus dem Schatten neben dem Helden, stürmt zum Ziel, Eishieb, Frostsplitter.
   vex       Schwarmfürst Vex: erhebt sich hinter dem Helden, ein Schwarm fliegt zu allen Gegnern (höchstens 6).
   marschall Abyss Marschall: steigt aus einem Abgrund-Riss, rammt das rot-goldene Banner in den Boden, Druckwellen unter allen Gegnern.
   Regeln wie §30: Start-Funktion legt die Daten einmal an (Ziele, Lage), das Zeichnen kennt keine Zufallswerte, keine Listen,
   keine neuen Objekte und keine Texte; alles auf dem 3-Pixel-Raster. Sparsam (GQ>=2): nur die Gestalt, die einblendet und
   verblasst (kein Ansturm, kein Schwarm, keine Ringe, keine Splitter). Jede Funktion ist abgesichert. Kein Zwischenspeicher. */
const SUMFX=(()=>{
  const P=3,snap=v=>Math.round(v/P)*P;
  const CFG=Object.freeze({max:6,d:Object.freeze({igron:1.1,vex:1.25,marschall:1.45}),swarm:Object.freeze([12,8,0]),lift:70,sz:Object.freeze([1.7,1.7,1.9])});   /* sz: Größe der Gestalt je Beschwörung (× Maßstab des Helden) */
  const KINDS=Object.freeze({sx_sum:1}),MODE=Object.freeze({igron:0,vex:1,marschall:2});
  /* Gestalten: Rechtecke [x,y,b,h,Farbe] in Rastereinheiten (P), Fußpunkt (0,0), y nach oben negativ. Farbe 0 = Kontur, 1 = Körper, 2 = hell, 3 = Akzent. */
  const IGRON=Object.freeze([[-3,-6,2,6,1],[1,-6,2,6,1],[-4,-14,8,8,1],[-4,-9,8,1,0],[-2,-13,4,3,2],[-3,-19,6,5,2],[-2,-17,4,1,0],[-4,-21,1,3,3],[3,-21,1,3,3],
    [-8,-15,4,8,2],[-7,-13,2,4,3],[5,-25,1,13,3],[4,-12,3,1,2],[5,-25,1,2,2]].map(Object.freeze));
  const VEX=Object.freeze([[-4,-6,8,6,1],[-3,-12,6,6,1],[-2,-17,4,5,1],[-3,-18,6,2,0],[-1,-15,1,1,3],[1,-15,1,1,3],
    [-11,-16,6,2,2],[-13,-14,7,2,2],[-12,-12,5,2,2],[5,-16,6,2,2],[6,-14,7,2,2],[7,-12,5,2,2],[-4,-7,8,1,3]].map(Object.freeze));
  const MARSCH=Object.freeze([[-4,-7,3,7,1],[1,-7,3,7,1],[-5,-17,10,10,1],[-5,-10,10,1,3],[-3,-16,6,4,2],[-6,-18,3,2,3],[3,-18,3,2,3],
    [-3,-23,6,5,1],[-2,-21,4,1,3],[-3,-25,1,2,3],[2,-25,1,2,3],[-8,-17,2,13,0],[7,-30,1,30,2],[8,-30,7,6,3],[8,-28,6,2,2],[8,-24,5,2,3]].map(Object.freeze));
  const FIG=Object.freeze([IGRON,VEX,MARSCH]);
  const PAL=Object.freeze([Object.freeze(['#0b1830','#3a7fd0','#bfeaff','#ffffff']),Object.freeze(['#12081e','#3b2160','#8d5cd0','#7cff6a']),
    Object.freeze(['#0a0612','#241632','#c81828','#ffd36a'])]);
  const safe=f=>function(a,b,c,d,e,g,h,i){try{return f(a,b,c,d,e,g,h,i)}catch(x){return false}};   /* feste Stelligkeit statt (...a) */
  const has=k=>KINDS[k]===1;
  const cl=v=>v<0?0:v>1?1:v;
  /* ---- Start (einmal je Fähigkeit, nicht im Bild) ---- */
  const cast=safe((h,key,T)=>{if(!key||!(key in MODE)||!h)return false;const m=MODE[key],al=alive(foes),tg=[];
    if(m===0){const f=T&&!T.dead?T:al[0];if(f){const q=foePos(f);tg.push({x:q.x,y:q.y-(f.r||34)*.6*q.s,gy:q.y,s:q.s})}}
    else for(let i=0;i<al.length&&i<CFG.max;i++){const q=foePos(al[i]);tg.push({x:q.x,y:q.y-(al[i].r||34)*.55*q.s,gy:q.y,s:q.s})}
    const hp=heroPos(h),sw=CFG.swarm[GQ>=2?2:GQ>=1?1:0];let mx=0;for(let i=0;i<tg.length;i++)mx+=tg[i].x;mx=tg.length?(hp.x+mx/tg.length)/2:hp.x+60*hp.s;
    fx.push({k:'sx_sum',m,hx:hp.x,hy:hp.y,hs:hp.s,mx,tg,n:sw,sd:((h.id|0)*2654435761)>>>0,t:0,d:CFG.d[key]});return true});
  /* BILD-SCHLEIFE: ab hier keine neuen Objekte, Listen, Texte oder Zufallswerte */
  function fig(c,m,x,y,s,a){const F=FIG[m],C=PAL[m],u=P*s,o=Math.max(1,s);c.globalAlpha=a;
    for(let i=0;i<F.length;i++){const r=F[i];c.fillStyle=C[0];c.fillRect(snap(x+r[0]*u)-o,snap(y+r[1]*u)-o,r[2]*u+o*2,r[3]*u+o*2)}
    for(let i=0;i<F.length;i++){const r=F[i];c.fillStyle=C[r[4]];c.fillRect(snap(x+r[0]*u),snap(y+r[1]*u),r[2]*u,r[3]*u)}}
  function ring(c,x,y,rx,ry,col,w){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.ellipse(snap(x),snap(y),rx,ry,0,0,6.2832);c.stroke()}
  function shard(c,x,y,sz,col){c.fillStyle=col;c.fillRect(snap(x)-sz,snap(y)-P/2,sz*2,P);c.fillRect(snap(x)-P/2,snap(y)-sz,P,sz*2)}
  function drawIgron(c,f,k,lo){const T=f.tg.length?f.tg[0]:null,s=f.hs*CFG.sz[0],sx=f.hx+50*f.hs,sy=f.hy;
    if(lo||!T){const a=k<.2?k/.2:k>.7?(1-k)/.3:1;fig(c,0,sx,sy,s,cl(a));return}
    if(k<.2){const e=k/.2;c.globalAlpha=.6*(1-e);c.fillStyle=PAL[0][0];c.fillRect(snap(sx-18*s),snap(sy-80*s*e),snap(36*s),snap(80*s*e));fig(c,0,sx,sy,s,e);return}
    const e=cl((k-.2)/.35),x=sx+(T.x-46*T.s-sx)*e*e,y=sy+(T.gy-sy)*e;
    if(e<1){for(let q=3;q>=1;q--){fig(c,0,x-(T.x-sx)*.07*q,y,s,.18*(4-q)/4)}}
    fig(c,0,x,y,s,k>.8?cl((1-k)/.2):1);
    if(k>.5){const u=cl((k-.5)/.3);c.globalAlpha=1-u;c.lineCap='butt';c.strokeStyle=PAL[0][2];c.lineWidth=P*3;c.beginPath();c.arc(snap(T.x),snap(T.y),(26+u*18)*T.s,-1.9,-1.9+u*2.6);c.stroke();
      c.strokeStyle='#ffffff';c.lineWidth=P;c.beginPath();c.arc(snap(T.x),snap(T.y),(22+u*18)*T.s,-1.8,-1.8+u*2.4);c.stroke();
      for(let q=0;q<7;q++){const an=q*.8976+.3,r=u*38*T.s;shard(c,T.x+Math.cos(an)*r,T.y+Math.sin(an)*r*.8,P*(2-u),q%2?PAL[0][2]:'#ffffff')}
      ring(c,T.x,T.gy,(10+u*44)*T.s,(4+u*15)*T.s,PAL[0][1],P)}}
  function drawVex(c,f,k,lo){const s=f.hs*CFG.sz[1],x=f.hx-30*f.hs,lift=CFG.lift*f.hs*cl(k/.25),y=f.hy-lift*.35,a=k<.2?k/.2:k>.8?(1-k)/.2:1;
    fig(c,1,x,y+Math.sin(f.t*4)*P,s,cl(a));if(lo)return;
    c.globalAlpha=cl(a)*.7;ring(c,x,f.hy,(20+8*Math.sin(f.t*3))*s,7*s,PAL[1][2],P);
    const n=f.n,nt=f.tg.length;if(!nt||n<=0)return;
    for(let i=0;i<n;i++){const ti=i%nt,T=f.tg[ti],st=.22+(i/n)*.25,u=cl((k-st)/.35);if(u<=0||u>=1)continue;
      const j=((f.sd>>>(i%24))&7)-3.5,bx=x+(T.x-x)*u,by=y-60*s+(T.y-(y-60*s))*u-Math.sin(u*3.1416)*(30+j*6)*s+j*4*s,fl=(Math.floor(f.t*16)+i)&1;
      c.globalAlpha=.9;c.fillStyle=PAL[1][0];c.fillRect(snap(bx)-P*2,snap(by)-(fl?P:0),P*4,P);c.fillStyle=PAL[1][2];c.fillRect(snap(bx)-P,snap(by),P*2,P);c.fillStyle=PAL[1][3];c.fillRect(snap(bx),snap(by),P,P)}
    for(let i=0;i<nt;i++){const T=f.tg[i],u=cl((k-.55-i*.03)/.3);if(u<=0||u>=1)continue;c.globalAlpha=1-u;
      ring(c,T.x,T.y,(8+u*26)*T.s,(6+u*18)*T.s,PAL[1][3],P);for(let q=0;q<5;q++){const an=q*1.2566,r=u*26*T.s;c.fillStyle=q%2?PAL[1][2]:PAL[1][3];c.fillRect(snap(T.x+Math.cos(an)*r),snap(T.y+Math.sin(an)*r),P,P)}}}
  function drawMarsch(c,f,k,lo){const s=f.hs*CFG.sz[2],cx=f.mx,gy=f.hy,a=k<.18?k/.18:k>.82?(1-k)/.18:1;
    if(!lo){const u=cl(k/.25);c.globalAlpha=cl(a)*.85;c.fillStyle=PAL[2][0];c.fillRect(snap(cx-(10+u*34)*s),snap(gy-4*s),snap((20+u*68)*s),snap(8*s));
      c.globalAlpha=cl(a);ring(c,cx,gy,(10+u*40)*s,(4+u*12)*s,PAL[2][2],P);ring(c,cx,gy,(6+u*30)*s,(2+u*8)*s,PAL[2][3],P)}
    const dy=lo?0:(1-cl((k-.06)/.24))*40*s;fig(c,2,cx,gy+dy,s,cl(a)*(lo?1:cl((k-.05)/.15)));if(lo)return;
    const v=cl((k-.32)/.12);if(v>0&&v<1){c.globalAlpha=1-v;c.fillStyle=PAL[2][3];c.fillRect(snap(cx+21*s)-P,snap(gy)-P,P*2+v*8,P*2)}
    for(let i=0;i<f.tg.length;i++){const T=f.tg[i],u=cl((k-.4-i*.05)/.38);if(u<=0||u>=1)continue;const al=1-u;
      c.globalAlpha=al;ring(c,T.x,T.gy,(8+u*52)*T.s,(3+u*17)*T.s,PAL[2][2],P*2);ring(c,T.x,T.gy,(4+u*34)*T.s,(2+u*11)*T.s,PAL[2][3],P);
      c.globalAlpha=al*.8;c.fillStyle=PAL[2][2];c.fillRect(snap(T.x)-P,snap(T.y-(1-u)*70*T.s),P*2,snap((1-u)*70*T.s+(T.gy-T.y)));
      for(let q=0;q<6;q++){const an=q*1.0472+.5,r=u*40*T.s;c.fillStyle=q%2?PAL[2][3]:PAL[2][2];c.fillRect(snap(T.x+Math.cos(an)*r),snap(T.gy-Math.abs(Math.sin(an))*r*.7),P,P)}}}
  function draw(c,f){const k=cl(f.t/f.d),lo=typeof GQ!=='undefined'&&GQ>=2;c.lineCap='butt';c.lineJoin='miter';c.globalCompositeOperation='source-over';
    if(f.m===0)drawIgron(c,f,k,lo);else if(f.m===1)drawVex(c,f,k,lo);else drawMarsch(c,f,k,lo);c.globalAlpha=1}
  /* ENDE BILD-SCHLEIFE */
  return Object.freeze({CFG,KINDS,MODE,has,cast,draw:safe(draw)});
})();
