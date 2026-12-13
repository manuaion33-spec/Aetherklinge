/* Angriffs-Effekte im Pixelstil (rein optisch, ohne Kampflogik). Siehe CLAUDE.md §30.
   Standardangriffe je Waffe: Ansturm (Schwert/Schild), Doppelhieb (Breitschwert/Axt), Dolchwirbel (Dolche), Zaubergeschoss (Stab).
   Dazu: Kritischer Treffer, Sternenfall (Flächenmagie), Heilkreis (Heiler), Eiswirbel (Frost-Skills).
   Alles auf ein 3-Pixel-Raster gerastert. Die Start-Funktionen legen die Daten einmal an, das Zeichnen (draw) kennt keine Zufallswerte
   und keine Listen. GQ>=2 (sparsam) lässt Funken und Beiwerk weg. Jede Funktion ist abgesichert. */
const ATKFX=(()=>{
  const P=3,snap=v=>Math.round(v/P)*P;
  const CFG=Object.freeze({dash:.34,two:.42,flurry:.46,missile:.3,crit:.5,star:Object.freeze({d:1.25,max:6,n:3,gap:.1,t0:.25,fall:.28}),holy:Object.freeze({d:1.15,max:6}),vortex:Object.freeze({d:1.3,max:4,n:22,t0:.15})});
  const KINDS=Object.freeze({sx_atk:1,sx_missile:1,sx_crit:1,sx_star:1,sx_holy:1,sx_vortex:1});
  const STYLE=Object.freeze({schild:'dash',schwert:'dash',grossschwert:'two',axt:'two',dolche:'flurry',stab:'missile'});
  const FL=Object.freeze([[-36,-30,30,26],[34,-34,-30,22],[-40,6,36,-8],[-24,-40,22,36],[30,-24,-28,30],[-38,-18,40,12],[0,-42,0,40]]);
  const ICE=Object.freeze(['#ffffff','#bfeaff','#6ad0ff','#3a8aff']),HOLY=Object.freeze(['#fff6b0','#ffe23a','#8fffc0','#ffffff']);
  const safe=f=>(...a)=>{try{return f(...a)}catch(e){return false}};
  const has=k=>KINDS[k]===1;
  const cl=v=>v<0?0:v>1?1:v;
  const L=(c,x0,y0,x1,y1,pp,w,col)=>{if(pp<=0)return;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(snap(x0),snap(y0));c.lineTo(snap(x0+(x1-x0)*pp),snap(y0+(y1-y0)*pp));c.stroke()};
  const Q=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(snap(x),snap(y),w,h)};
  /* ---- Start (einmal je Effekt) ---- */
  const atk=safe((h,f,p,y,crit,E)=>{const st=STYLE[h.w];if(!st)return false;
    if(st==='missile'){const q=heroPos(h);fx.push({k:'sx_missile',x0:q.x+22*q.s,y0:q.y-70*q.s,x:p.x,y,s:p.s*(crit?1.3:1),col:E.c,l:E.l,t:0,d:CFG.missile});return true}
    fx.push({k:'sx_atk',w:st,heavy:h.w==='axt'?1:0,x:p.x,y,s:p.s*(crit?1.55:1.3),col:E.c,l:E.l,t:0,d:CFG[st==='dash'?'dash':st==='two'?'two':'flurry']});return true});
  const crit=safe((f,p,E)=>{for(let i=fx.length-1;i>=0&&i>=fx.length-4;i--)if(fx[i].k==='sx_crit'&&fx[i].t<.05&&Math.abs(fx[i].x-p.x)<2)return;fx.push({k:'sx_crit',x:p.x,y:p.y-(f.r||34)*.7*p.s,s:p.s,col:E.c,l:E.l,t:0,d:CFG.crit})});
  const star=safe((h,T,E)=>{const C=CFG.star,al=T&&!T.dead?[T]:alive(foes),tg=[];
    for(let i=0;i<al.length&&i<C.max;i++){const q=foePos(al[i]);tg.push({x:q.x,y:q.y-(al[i].r||34)*.5*q.s,gy:q.y,s:q.s})}
    if(tg.length)fx.push({k:'sx_star',tg,col:E.c,l:E.l,t:0,d:C.d})});
  const holy=safe((h,E)=>{const al=alive(heroes),tg=[];for(let i=0;i<al.length&&i<CFG.holy.max;i++){const q=heroPos(al[i]);tg.push({x:q.x,y:q.y,s:q.s})}
    if(tg.length)fx.push({k:'sx_holy',tg,l:E.l,t:0,d:CFG.holy.d})});
  const vortex=safe((h,T,E)=>{const C=CFG.vortex,al=T&&!T.dead?[T]:alive(foes),tg=[];
    for(let i=0;i<al.length&&i<C.max;i++){const q=foePos(al[i]);tg.push({x:q.x,y:q.y,s:q.s,ph:i*1.7})}
    if(tg.length)fx.push({k:'sx_vortex',tg,t:0,d:C.d})});
  /* ---- Zeichnen ---- */
  function drawAtk(c,f){const k=cl(f.t/f.d),al=1-k*k;c.translate(f.x,f.y);c.scale(f.s,f.s);c.lineCap='butt';c.lineJoin='miter';c.globalAlpha=al;
    if(f.w==='dash'){const ru=cl(k/.35);
      for(let i=0;i<3;i++){const x1=-100+ru*78,y=-9+i*7;c.globalAlpha=al*(1-ru*.5);Q(c,x1-64*(1-k*.4),y,64*(1-k*.4),P,i%2?f.l:'#fff')}
      c.globalAlpha=al;const p1=cl((k-.12)/.25);L(c,-54,10,34,-10,p1,P*4,f.col);L(c,-54,10,34,-10,p1,P*1.5,'#fff');
      const p2=cl((k-.3)/.3);L(c,-30,-42,10,-14,p2,P*3,f.col);L(c,10,-14,34,22,cl((k-.42)/.2),P*3,f.col);L(c,-30,-42,10,-14,p2,P,'#fff');L(c,10,-14,34,22,cl((k-.42)/.2),P,'#fff');
      if(k>.3&&GQ<2){const e=(k-.3)/.7;for(let i=0;i<6;i++)Q(c,Math.cos(i*1.047)*e*36,Math.sin(i*1.047)*e*26,P,P,i%2?f.l:'#fff')}}
    else if(f.w==='two'){const W1=P*(f.heavy?6:4);
      L(c,-62,-50,62,42,cl(k/.3),W1,f.col);L(c,-62,-50,62,42,cl(k/.3),P*1.6,'#fff');
      L(c,-62,46,64,-40,cl((k-.14)/.3),W1,f.col);L(c,-62,46,64,-40,cl((k-.14)/.3),P*1.6,'#fff');
      if(f.heavy)L(c,0,-66,0,40,cl((k-.3)/.2),P*5,f.l);
      if(k>.3&&k<.62){c.globalAlpha=1-(k-.3)/.32;Q(c,-P*3,-P*3,P*6,P*6,'#fff')}}
    else{for(let i=0;i<7;i++){const s0=i*.06,pp=cl((k-s0)/.1),a=cl(1-(k-s0-.1)/.25);if(pp>0&&a>0){const d=FL[i];c.globalAlpha=a;L(c,d[0],d[1],d[2],d[3],pp,P*2.4,f.col);L(c,d[0],d[1],d[2],d[3],pp,P*1,'#fff')}}
      if(k>.35&&GQ<2){c.globalAlpha=al;const e=(k-.35)/.65;for(let i=0;i<8;i++)Q(c,Math.cos(i*.785)*e*40,Math.sin(i*.785)*e*28,P,P,i%2?f.l:'#fff')}}}
  function drawMissile(c,f){const k=cl(f.t/f.d),e=cl(k/.7);
    if(e<1){const hx=f.x0+(f.x-f.x0)*e,hy=f.y0+(f.y-f.y0)*e-Math.sin(e*Math.PI)*14*f.s;
      for(let q=6;q>=1;q--){const ee=Math.max(0,e-q*.07);c.globalAlpha=1-q/8;Q(c,f.x0+(f.x-f.x0)*ee,f.y0+(f.y-f.y0)*ee-Math.sin(ee*Math.PI)*14*f.s,P*(5.4-q*.55),P*(5.4-q*.55),q<3?f.l:f.col)}
      c.globalAlpha=1;Q(c,hx-P*3,hy-P*3,P*6,P*6,f.col);Q(c,hx-P*2,hy-P*2,P*4,P*4,f.l);Q(c,hx-P,hy-P,P*2,P*2,'#fff')}
    else{const u=(k-.7)/.3;c.globalAlpha=1-u;c.strokeStyle=f.l;c.lineWidth=P;c.beginPath();c.ellipse(snap(f.x),snap(f.y),(6+u*26)*f.s,(5+u*21)*f.s,0,0,6.3);c.stroke();
      if(GQ<2)for(let i=0;i<6;i++)Q(c,f.x+Math.cos(i*1.047)*u*34*f.s,f.y+Math.sin(i*1.047)*u*34*f.s,P,P,i%2?f.col:'#fff')}}
  function drawCrit(c,f){const k=cl(f.t/f.d),e=1-Math.pow(1-k,3),al=1-k*k;c.translate(f.x,f.y);c.scale(f.s,f.s);c.lineCap='butt';c.globalAlpha=al;
    for(let i=0;i<8;i++){const a=i*.785,ln=(i%2?.62:1)*(16+e*60)*(1-k*.4),r0=6+e*8;
      L(c,Math.cos(a)*r0,Math.sin(a)*r0,Math.cos(a)*ln,Math.sin(a)*ln,1,P*(i%2?2:3),i%2?f.col:'#ffd23a');L(c,Math.cos(a)*r0,Math.sin(a)*r0,Math.cos(a)*ln*.8,Math.sin(a)*ln*.8,1,P*(i%2?.8:1.4),'#fff')}
    if(GQ<2)for(let i=0;i<12;i++){const a=i*.5236;Q(c,Math.cos(a)*e*46,Math.sin(a)*e*34,P,P,i%2?f.l:'#fff')}
    const r=snap((10*(1-k)+3)*1);c.globalAlpha=Math.min(1,al*1.4);Q(c,-r,-r,r*2,r*2,'#fff')}
  function star4(c,x,y,sz,col){Q(c,x-sz,y-P/2,sz*2,P,col);Q(c,x-P/2,y-sz,P,sz*2,col);Q(c,x-P,y-P,P*2,P*2,'#fff')}
  function drawStar(c,f){const C=CFG.star,t=f.t;
    for(let i=0;i<f.tg.length;i++){const T=f.tg[i];
      for(let j=0;j<C.n;j++){const st=C.t0+i*C.gap+j*.07,u=t-st;if(u<0)continue;
        const ox=(j-1)*20*T.s;
        if(u<C.fall){const k=u/C.fall,sx=T.x+ox+(1-k)*70*T.s,sy=T.y-(1-k)*170*T.s;
          for(let q=4;q>=1;q--){const kk=Math.max(0,k-q*.06);c.globalAlpha=1-q/5;Q(c,T.x+ox+(1-kk)*70*T.s,T.y-(1-kk)*170*T.s,P,P,q<3?f.l:f.col)}
          c.globalAlpha=1;star4(c,sx,sy,P*3,j%2?f.col:f.l)}
        else if(u<C.fall+.4){const e=(u-C.fall)/.4;c.globalAlpha=1-e;star4(c,T.x+ox,T.y,P*(2+e*2),f.l);
          if(GQ<2)for(let q=0;q<6;q++)Q(c,T.x+ox+Math.cos(q*1.047)*e*30*T.s,T.y+Math.sin(q*1.047)*e*22*T.s,P,P,q%2?f.col:'#fff');
          if(j===1){c.strokeStyle=f.col;c.lineWidth=P;c.beginPath();c.ellipse(snap(T.x),snap(T.gy),(8+e*48)*T.s,(3+e*17)*T.s,0,0,6.3);c.stroke()}}}}}
  function drawHoly(c,f){const k=cl(f.t/f.d),al=Math.sin(k*Math.PI);
    for(let i=0;i<f.tg.length;i++){const T=f.tg[i],e=cl(k*1.3-i*.06);
      c.globalCompositeOperation='lighter';c.globalAlpha=al*.55;const g=c.createLinearGradient(0,T.y-120*T.s,0,T.y);g.addColorStop(0,f.l+'00');g.addColorStop(1,f.l+'cc');c.fillStyle=g;c.fillRect(T.x-16*T.s,T.y-120*T.s,32*T.s,120*T.s);c.globalCompositeOperation='source-over';
      c.globalAlpha=1-e;c.strokeStyle='#fff6b0';c.lineWidth=P;c.beginPath();c.ellipse(snap(T.x),snap(T.y+4*T.s),(10+e*56)*T.s,(4+e*20)*T.s,0,0,6.3);c.stroke();
      c.globalAlpha=al;for(let j=0;j<3;j++){const cy=T.y-e*96*T.s-j*14*T.s,cx=T.x+(j-1)*15*T.s,s=P*(2+(j%2));Q(c,cx-s/2,cy-s*1.5,s,s*3,HOLY[j%2]);Q(c,cx-s*1.5,cy-s/2,s*3,s,HOLY[j%2])}
      if(GQ<2)for(let j=0;j<5;j++)Q(c,T.x+(j-2)*9*T.s,T.y-((k*70+j*19)%90)*T.s,P,P,HOLY[(j+2)%4])}}
  function drawVortex(c,f){const C=CFG.vortex,k=cl(f.t/f.d),env=Math.pow(Math.sin(cl((f.t-C.t0)/(f.d-C.t0))*Math.PI),.6);if(!(env>0))return;
    for(let i=0;i<f.tg.length;i++){const T=f.tg[i],H=100*T.s;
      c.globalAlpha=env*.35;c.strokeStyle=ICE[2];c.lineWidth=P;for(let r=0;r<3;r++){c.beginPath();c.ellipse(snap(T.x),snap(T.y-H*(.2+r*.3)),(10+r*14)*T.s,(4+r*5)*T.s,0,0,6.3);c.stroke()}
      c.globalAlpha=env*.6;c.beginPath();c.ellipse(snap(T.x),snap(T.y+4*T.s),(36+k*16)*T.s,(12+k*5)*T.s,0,0,6.3);c.strokeStyle=ICE[1];c.stroke();
      for(let j=0;j<C.n;j++){const ph=j/C.n,a=f.t*7+ph*18+T.ph,r=(8+ph*38)*T.s,near=Math.sin(a)>0;c.globalAlpha=env*(near?1:.6);
        Q(c,T.x+Math.cos(a)*r,T.y-ph*H+Math.sin(a)*r*.35,near?P*2:P,near?P*2:P,ICE[j%4])}}}
  const draw=safe((c,f)=>{switch(f.k){case'sx_atk':drawAtk(c,f);break;case'sx_missile':drawMissile(c,f);break;case'sx_crit':drawCrit(c,f);break;case'sx_star':drawStar(c,f);break;case'sx_holy':drawHoly(c,f);break;case'sx_vortex':drawVortex(c,f);break}return true});
  return{has,draw,atk,crit,star,holy,vortex,CFG,STYLE};
})();
