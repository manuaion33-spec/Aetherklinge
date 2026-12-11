/* Skilleffekt-System (rein optisch, ohne Kampflogik)
   Phase 1: Hintergrund abdunkeln, Wirkenden hervorheben, Skill-Banner
   Phase 2: Haupteffekt je Element (Lichtstrahlen, Aura)
   Phase 3: Partikel mit Ausfaden
   Phase 4: Treffer-Reaktion (Ring, Aufblitzen, leichtes Wackeln)
   Jede Funktion ist abgesichert: ein Fehler hier kann den Kampf nie unterbrechen. */
const SKX=(()=>{
  let S=null,dimV=0,P=[],EM=[];
  const KIND={leg:{n:'LEGENDÄRE KUNST',i:1.6},sig:{n:'SIGNATUR',i:1.25},ult:{n:'ULTRA-KUNST',i:1.5},ms:{n:'MEISTERKUNST',i:1.15},art:{n:'KUNST',i:1},heal:{n:'HEILUNG',i:.9},buff:{n:'STÄRKUNG',i:.9}};
  const PT={glut:'ember',flut:'drop',hain:'leaf',sturm:'spark',licht:'mote',schatten:'wisp'};
  const cap=()=>[90,56,28][GQ|0]||28, rate=()=>[1,.6,.3][GQ|0]*(FXSLOT>0?.7:1);
  const R=Math.random;
  const safe=f=>(...a)=>{try{return f(...a)}catch(e){}};
  function spawn(el,x,y,vx,vy,L,r,kind){if(P.length>=cap())return;const E=ELEM[el]||ELEM.licht;
    P.push({k:kind||PT[el]||'mote',x,y,px:x,py:y,vx,vy,l:L,L,r,ph:R()*6.28,col:R()<.5?E.c:E.l,c2:E.d,rot:R()*6.28,z:0})}
  /* Phase 1 */
  const begin=safe((h,kind,name)=>{S={h,kind,el:h.el,name:name||'',t:0,end:0};EM=[]});
  const end=safe(()=>{if(S)S.end=1});
  const reset=safe(()=>{S=null;dimV=0;P=[];EM=[]});
  /* Phase 2 + 3: Haupteffekt und Partikelquellen */
  const main=safe((h,T)=>{if(!S||S.h!==h)return;const E=ELEM[h.el],K=KIND[S.kind]||KIND.art,hp=heroPos(h),fc=T&&!T.dead?foePos(T):foeC(),
      healSide=S.kind==='heal'||S.kind==='buff',tx=healSide?hp.x:fc.x,ty=(healSide?hp.y:fc.y)-34*(healSide?hp.s:fc.s);
    if(GQ<2)fx.push({k:'sx_rays',x:tx,y:ty,col:E.c,l:E.l,el:h.el,t:0,d:.95,n:Math.round(5*K.i),i:K.i});
    if(h.el==='sturm'&&S.kind!=='leg')SFX.thunder(S.kind==='ult'||S.kind==='sig'?2:1);
    fx.push({k:'sx_aura',x:hp.x,y:hp.y-30*hp.s,s:hp.s,col:E.c,l:E.l,el:h.el,t:0,d:.85,i:K.i});
    EM.push({el:h.el,x0:hp.x,y0:hp.y-40*hp.s,x1:tx,y1:ty,t:0,d:healSide?.9:.75,n:(healSide?34:46)*K.i,k:healSide?'up':'flow',acc:0})});
  /* Phase 4: Treffer */
  const hit=safe((f,p,crit)=>{if(!S||S.end>1)return;const E=ELEM[S.el];fx.push({k:'sx_ring',x:p.x,y:p.y-(f.r||34)*.7*p.s,col:E.c,crit:crit?1:0,t:0,d:crit?.5:.34});
    if(S.el==='sturm'&&S.kind!=='leg')SFX.bolt();f.flash=Math.max(f.flash||0,.16);for(let i=0;i<Math.round((crit?8:5)*rate());i++){const a=R()*6.28,v=80+R()*140;spawn(S.el,p.x,p.y-30*p.s,Math.cos(a)*v,Math.sin(a)*v-30,.5+R()*.35,2+R()*2.4)}
    shake=Math.max(shake,crit?9:4)});
  /* Schlageffekt je Waffe */
  const slash=safe((h,f,p,crit)=>{const E=ELEM[h.el],y=p.y-(f.r||34)*.55*p.s;
    fx.push({k:'sx_hit',w:h.w||'schwert',col:E.c,l:E.l,x:p.x,y,s:p.s*(crit?1.45:1),crit:crit?1:0,a:(R()-.5)*.5,t:0,d:crit?.46:.34,sy:R()<.5?1:-1});
    const n=Math.round((crit?14:8)*rate());for(let i=0;i<n;i++){const a=R()*6.28,v=120+R()*240;spawn(h.el,p.x,y,Math.cos(a)*v,Math.sin(a)*v-50,.28+R()*.3,1.6+R()*2,'chip')}return true});
  const heal=safe((x,amt,col)=>{const q=heroPos(x),E=S?ELEM[S.el]:null;fx.push({k:'sx_col',x:q.x,y:q.y,s:q.s,col:col||'#8fffc0',t:0,d:.8});
    for(let i=0;i<Math.round(9*rate());i++)spawn(S?S.el:'licht',q.x+(R()-.5)*34*q.s,q.y-R()*20*q.s,(R()-.5)*24,-50-R()*70,.8+R()*.5,1.8+R()*2,'mote')});
  /* Zeichnen unter den Einheiten: Abdunkeln + Spotlight */
  const under=safe((c,W,H,dt)=>{
    if(S){S.t+=dt;if(S.end&&(S.end+=dt)>1.4||S.t>6){S.end=2;S=null}}
    const want=S&&!S.end?1:0;dimV+=(want-dimV)*Math.min(1,dt*(want?10:5));if(dimV<.01){dimV=0;return}
    c.save();c.globalAlpha=dimV*.5;c.fillStyle='#04060f';c.fillRect(0,0,W,H);
    c.globalAlpha=dimV;const g=c.createRadialGradient(W/2,H*.55,H*.25,W/2,H*.55,H*.85);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,10,.55)');c.fillStyle=g;c.fillRect(0,0,W,H);
    if(S&&!S.end){const hp=heroPos(S.h),E=ELEM[S.el];c.globalCompositeOperation='lighter';c.globalAlpha=dimV*(.55+.1*Math.sin(S.t*9));
      const sg=c.createRadialGradient(hp.x,hp.y-30*hp.s,4,hp.x,hp.y-30*hp.s,120*hp.s);sg.addColorStop(0,E.l+'cc');sg.addColorStop(.5,E.c+'55');sg.addColorStop(1,E.c+'00');c.fillStyle=sg;c.fillRect(hp.x-140*hp.s,hp.y-170*hp.s,280*hp.s,260*hp.s)}
    c.restore()});
  /* Zeichnen über den Einheiten: Partikel, Skill-Banner */
  const over=safe((c,W,H,dt)=>{
    for(const e of EM){e.t+=dt;if(e.t>e.d)continue;e.acc+=e.n/e.d*dt*rate();while(e.acc>=1){e.acc--;const k=e.t/e.d;
        if(e.k==='up'){const x=e.x1+(R()-.5)*90,y=e.y1+30+R()*30;spawn(e.el,x,y,(R()-.5)*30,-60-R()*90,.9+R()*.5,2+R()*2.4)}
        else{const u=R()*.9,x=e.x0+(e.x1-e.x0)*u+(R()-.5)*26,y=e.y0+(e.y1-e.y0)*u+(R()-.5)*26,a=Math.atan2(e.y1-e.y0,e.x1-e.x0);spawn(e.el,x,y,Math.cos(a)*(120+R()*160)+(R()-.5)*60,Math.sin(a)*(120+R()*160)+(R()-.5)*60-20,.55+R()*.5,2+R()*2.6)}}}
    EM=EM.filter(e=>e.t<e.d+.05);
    if(P.length){c.save();for(const q of P){q.l-=dt;if(q.l<=0)continue;const age=q.L-q.l,u=q.l/q.L,al=Math.min(1,age/.08)*Math.min(1,u/.45);q.z+=dt;q.px=q.x;q.py=q.y;
        switch(q.k){case'ember':q.vy-=90*dt;q.x+=(q.vx+Math.sin(q.z*9+q.ph)*30)*dt;q.y+=q.vy*dt;break;
          case'chip':q.vy+=520*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;break;
          case'drop':q.vy+=420*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;break;
          case'leaf':q.x+=(q.vx+Math.sin(q.z*7+q.ph)*70)*dt;q.y+=(q.vy*.5+Math.cos(q.z*7+q.ph)*40)*dt;q.rot+=dt*5;break;
          case'spark':if(((q.z*30)|0)!==(((q.z-dt)*30)|0)){const a=R()*6.28,v=Math.hypot(q.vx,q.vy);q.vx=Math.cos(a)*v;q.vy=Math.sin(a)*v}q.x+=q.vx*dt;q.y+=q.vy*dt;break;
          default:q.vx*=1-dt*1.5;q.vy*=1-dt*1.2;q.x+=q.vx*dt+Math.sin(q.z*5+q.ph)*18*dt;q.y+=q.vy*dt}
        c.globalAlpha=al;const r=q.r*(.7+.5*u);
        if(q.k==='ember'||q.k==='spark'||q.k==='mote'||q.k==='chip')c.globalCompositeOperation='lighter';else c.globalCompositeOperation='source-over';
        if(q.k==='chip'){c.strokeStyle=q.col;c.lineWidth=2.6;c.beginPath();c.moveTo(q.px-q.vx*.02,q.py-q.vy*.02);c.lineTo(q.x,q.y);c.stroke();c.strokeStyle='#fff';c.lineWidth=1;c.stroke()}
        else if(q.k==='spark'){c.strokeStyle='#fff';c.lineWidth=1.6;c.beginPath();c.moveTo(q.px,q.py);c.lineTo(q.x,q.y);c.stroke();c.strokeStyle=q.col;c.lineWidth=3;c.globalAlpha=al*.45;c.stroke()}
        else if(q.k==='drop'){c.fillStyle=q.col;c.beginPath();c.moveTo(q.x,q.y-r*2.2);c.quadraticCurveTo(q.x+r*1.3,q.y,q.x,q.y+r);c.quadraticCurveTo(q.x-r*1.3,q.y,q.x,q.y-r*2.2);c.fill()}
        else if(q.k==='leaf'){c.save();c.translate(q.x,q.y);c.rotate(q.rot);c.fillStyle=q.col;c.beginPath();c.ellipse(0,0,r*2.1,r*1.1,0,0,6.3);c.fill();c.restore()}
        else if(q.k==='mote'){c.fillStyle=q.col;const tw=.6+.4*Math.sin(q.z*14+q.ph);c.save();c.translate(q.x,q.y);c.globalAlpha=al*tw;c.beginPath();c.moveTo(0,-r*2.4);c.lineTo(r*.5,-r*.5);c.lineTo(r*2.4,0);c.lineTo(r*.5,r*.5);c.lineTo(0,r*2.4);c.lineTo(-r*.5,r*.5);c.lineTo(-r*2.4,0);c.lineTo(-r*.5,-r*.5);c.closePath();c.fill();c.restore()}
        else if(q.k==='wisp'){c.fillStyle=q.c2;c.globalAlpha=al*.55;c.beginPath();c.arc(q.x,q.y,r*2.2,0,6.3);c.fill();c.fillStyle=q.col;c.globalAlpha=al*.8;c.beginPath();c.arc(q.x,q.y,r*.9,0,6.3);c.fill()}
        else{c.fillStyle=q.col;c.beginPath();c.arc(q.x,q.y,r,0,6.3);c.fill();c.globalAlpha=al*.4;c.fillStyle=q.c2;c.beginPath();c.arc(q.x,q.y,r*2,0,6.3);c.fill()}}
      c.restore();P=P.filter(q=>q.l>0)}
    if(S&&!cut&&!S.end&&S.t>.1){const E=ELEM[S.el],K=KIND[S.kind]||KIND.art,hp=heroPos(S.h),a=Math.min(1,(S.t-.1)/.2),hx=hp.x,y=Math.max(40,hp.y-118*hp.s-8);
      c.save();c.globalAlpha=a*.92;c.font='800 10px Nunito,sans-serif';const t1='✦ '+K.n,t2=S.name||'';c.font='900 13px Cinzel,serif';const w=Math.max(c.measureText(t2).width,70)+26;const x=Math.max(w/2+14,Math.min(W-w/2-14,hx));
      c.fillStyle=lg(c,x-w/2,0,x+w/2,0,[E.d+'ee',E.c+'ee',E.d+'ee']);c.strokeStyle='#ffe9a8';c.lineWidth=1.5;c.beginPath();c.moveTo(x-w/2,y-17);c.lineTo(x+w/2,y-17);c.lineTo(x+w/2+8,y);c.lineTo(x+w/2,y+17);c.lineTo(x-w/2,y+17);c.lineTo(x-w/2-8,y);c.closePath();c.fill();c.stroke();
      c.textAlign='center';c.font='800 9px Nunito,sans-serif';c.fillStyle='#fff';c.fillText(t1,x,y-5);c.font='900 13px Cinzel,serif';c.lineWidth=3;c.strokeStyle='#000';c.strokeText(t2,x,y+10);c.fillStyle='#fff';c.fillText(t2,x,y+10);c.restore()}});
  const ln=(c,x0,y0,x1,y1,p,w,col)=>{const x=x0+(x1-x0)*p,y=y0+(y1-y0)*p;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x0,y0);c.lineTo(x,y);c.stroke()};
  function drawHit(c,f,k){const al=Math.max(0,1-k*k),pr=Math.min(1,k/.4),w=f.w;c.save();c.translate(f.x,f.y);c.rotate(f.a);c.scale(f.s,f.s);c.globalCompositeOperation='lighter';c.lineCap='round';
    const arc=(R0,a0,a1,lw,col,flip)=>{c.save();if(flip)c.scale(1,-1);c.strokeStyle=col;c.lineWidth=lw;c.beginPath();c.arc(-8,10,R0,a0,a0+(a1-a0)*pr);c.stroke();c.restore()};
    c.globalAlpha=al;
    if(w==='schwert'||w==='grossschwert'||w==='sense'){const big=w==='grossschwert'?1.35:1,fl=w==='sense'?-1:f.sy;c.save();if(w==='sense')c.scale(-1,1);arc(46*big,-1.5,1.4,(13*(1-k)+3)*big,f.col,fl<0);arc(46*big,-1.5,1.4,(5*(1-k)+1.5)*big,'#fff',fl<0);arc(34*big,-1.2,1.1,3*(1-k),f.l,fl<0);c.restore();
      if(w==='grossschwert'){c.strokeStyle=f.col;c.lineWidth=5*(1-k)+1;c.beginPath();c.ellipse(0,18,14+k*54,(14+k*54)*.4,0,0,6.3);c.stroke()}}
    else if(w==='katana'){ln(c,-70,-46,70,46,pr,9*(1-k)+2,f.col);ln(c,-70,-46,70,46,pr,3*(1-k)+1,'#fff');const p2=Math.max(0,Math.min(1,(k-.12)/.4));ln(c,-62,44,64,-36,p2,9*(1-k)+2,f.col);ln(c,-62,44,64,-36,p2,3*(1-k)+1,'#fff')}
    else if(w==='dolche'){for(let i=0;i<3;i++){const pp=Math.max(0,Math.min(1,(k-i*.07)/.3));ln(c,-34+i*18,-34,6+i*18,28,pp,6*(1-k)+1.5,f.col);ln(c,-34+i*18,-34,6+i*18,28,pp,2*(1-k)+.8,'#fff')}}
    else if(w==='axt'){const g=c.createLinearGradient(0,-90,0,40);g.addColorStop(0,f.col+'00');g.addColorStop(.7,f.col);g.addColorStop(1,'#fff');c.fillStyle=g;const hh=-90+130*pr;c.beginPath();c.moveTo(-5,-90);c.lineTo(5,-90);c.lineTo(22*(1-k),hh);c.lineTo(-22*(1-k),hh);c.closePath();c.fill();
      c.strokeStyle=f.l;c.lineWidth=4*(1-k)+1;c.beginPath();c.ellipse(0,34,10+k*58,(10+k*58)*.35,0,0,6.3);c.stroke()}
    else if(w==='hammer'){c.strokeStyle=f.col;c.lineWidth=10*(1-k)+2;c.beginPath();c.ellipse(0,30,12+k*80,(12+k*80)*.36,0,0,6.3);c.stroke();c.strokeStyle='#fff';c.lineWidth=2.2;
      for(let i=0;i<8;i++){const a=i/8*6.283+.3,L=(30+((i*23)%30))*pr;c.beginPath();c.moveTo(Math.cos(a)*12,30+Math.sin(a)*5);c.lineTo(Math.cos(a)*L+((i*7)%9-4),30+Math.sin(a)*L*.4);c.stroke()}}
    else if(w==='speer'){const g=c.createLinearGradient(-120,0,50,0);g.addColorStop(0,f.col+'00');g.addColorStop(.7,f.col);g.addColorStop(1,'#fff');c.strokeStyle=g;c.lineWidth=9*(1-k)+2;c.beginPath();c.moveTo(-120+60*pr,0);c.lineTo(-120+170*pr,0);c.stroke();c.lineWidth=2;c.beginPath();c.moveTo(-100+60*pr,-8);c.lineTo(-30+90*pr,-8);c.moveTo(-100+60*pr,8);c.lineTo(-30+90*pr,8);c.stroke();
      c.fillStyle='#fff';c.beginPath();c.moveTo(56,0);c.lineTo(36,-9);c.lineTo(36,9);c.closePath();c.fill()}
    else if(w==='bogen'||w==='armbrust'){ln(c,-90,-36,2,-2,pr,3,'#fff');ln(c,-86,-30,2,2,pr,6*(1-k)+1,f.col);c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(-3,-8);c.lineTo(8,0);c.lineTo(-3,8);c.stroke()}
    else if(w==='schild'){c.strokeStyle=f.col;c.lineWidth=12*(1-k)+2;c.beginPath();c.arc(0,0,8+k*48,0,6.3);c.stroke();c.strokeStyle='#fff';c.lineWidth=2;for(let i=0;i<6;i++){const a=i/6*6.283+.5;c.beginPath();c.moveTo(Math.cos(a)*(14+k*40),Math.sin(a)*(14+k*40));c.lineTo(Math.cos(a)*(26+k*58),Math.sin(a)*(26+k*58));c.stroke()}}
    else{c.strokeStyle=f.col;c.lineWidth=3;c.beginPath();c.arc(0,0,10+k*40,0,6.3);c.stroke();c.save();c.rotate(k*3);c.strokeStyle=f.l;c.lineWidth=2;for(let i=0;i<6;i++){const a=i/6*6.283;c.beginPath();c.moveTo(Math.cos(a)*(14+k*20),Math.sin(a)*(14+k*20));c.lineTo(Math.cos(a)*(26+k*40),Math.sin(a)*(26+k*40));c.stroke()}c.restore();
      c.strokeStyle='#fff';c.lineWidth=1.8;c.beginPath();for(let i=0;i<3;i++){const a=i*2.094-1.57+k*2;c[i?'lineTo':'moveTo'](Math.cos(a)*(18+k*16),Math.sin(a)*(18+k*16))}c.closePath();c.stroke()}
    /* Aufblitzen im Treffer */
    const r0=(f.crit?20:14)*(1-k)+4,g2=c.createRadialGradient(0,0,0,0,0,r0*2);g2.addColorStop(0,'#fffffff0');g2.addColorStop(.35,f.l+'bb');g2.addColorStop(1,f.col+'00');c.globalAlpha=al*.85;c.fillStyle=g2;c.beginPath();c.arc(0,0,r0*2,0,6.3);c.fill();
    c.strokeStyle='#fff';c.lineWidth=2;const rays=f.crit?8:4;for(let i=0;i<rays;i++){const a=i*6.283/rays+.4,L=(f.crit?64:36)*Math.min(1,k*3)*(1-k*.6);c.beginPath();c.moveTo(Math.cos(a)*r0*.5,Math.sin(a)*r0*.5);c.lineTo(Math.cos(a)*L,Math.sin(a)*L);c.stroke()}
    c.restore()}
  /* eigene Effekte (fx.k beginnt mit sx_) */
  const drawFx=safe((c,f,W,H)=>{const k=Math.max(0,f.t/f.d);if(f.t<0)return;c.save();
    if(f.k==='sx_rays'){const al=Math.sin(Math.min(1,k)*Math.PI);c.globalCompositeOperation='lighter';c.globalAlpha=al*.4;for(let i=0;i<f.n;i++){const ph=i/f.n,x0=f.x+(ph-.5)*W*.9+Math.sin(f.t*2+i)*14,w=10+(i%3)*8;
        const g=c.createLinearGradient(0,0,0,f.y+20);g.addColorStop(0,f.l+'00');g.addColorStop(.35,f.l+'cc');g.addColorStop(1,f.col+'00');c.fillStyle=g;c.beginPath();c.moveTo(x0-w,0);c.lineTo(x0+w,0);c.lineTo(f.x+(ph-.5)*40+w*.3,f.y+20);c.lineTo(f.x+(ph-.5)*40-w*.3,f.y+20);c.closePath();c.fill()}}
    else if(f.k==='sx_aura'){c.globalCompositeOperation='lighter';for(let j=0;j<2;j++){const kk=Math.max(0,Math.min(1,k*1.4-j*.25));if(kk<=0||kk>=1)continue;c.globalAlpha=(1-kk)*.9;c.strokeStyle=j?f.l:f.col;c.lineWidth=5*(1-kk)+1;
        if(f.el==='sturm'){c.beginPath();for(let a=0;a<=24;a++){const ang=a/24*6.283,r=(26+kk*70*f.i)*f.s*(1+(a%2?.14:0));const px=f.x+Math.cos(ang)*r,py=f.y+Math.sin(ang)*r*.45;a?c.lineTo(px,py):c.moveTo(px,py)}c.closePath();c.stroke()}
        else{c.beginPath();c.ellipse(f.x,f.y+18*f.s,(24+kk*80*f.i)*f.s,(9+kk*26*f.i)*f.s,0,0,6.3);c.stroke()}}
      c.globalAlpha=Math.sin(Math.min(1,k)*Math.PI)*.5;const g=c.createRadialGradient(f.x,f.y,2,f.x,f.y,70*f.s*f.i);g.addColorStop(0,f.l+'cc');g.addColorStop(1,f.col+'00');c.fillStyle=g;c.fillRect(f.x-80*f.s*f.i,f.y-80*f.s*f.i,160*f.s*f.i,160*f.s*f.i)}
    else if(f.k==='sx_hit'){drawHit(c,f,k)}
    else if(f.k==='sx_ring'){c.globalCompositeOperation='lighter';c.globalAlpha=(1-k)*.95;c.strokeStyle=f.col;c.lineWidth=4*(1-k)+1;c.beginPath();c.ellipse(f.x,f.y,10+k*(f.crit?58:38),(10+k*(f.crit?58:38))*.7,0,0,6.3);c.stroke();
      c.globalAlpha=(1-k)*(f.crit?.9:.6);c.fillStyle='#fff';const r=(f.crit?24:15)*(1-k);c.beginPath();c.arc(f.x,f.y,r,0,6.3);c.fill();
      if(f.crit){c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.moveTo(f.x-50*k-8,f.y);c.lineTo(f.x+50*k+8,f.y);c.moveTo(f.x,f.y-34*k-6);c.lineTo(f.x,f.y+34*k+6);c.stroke()}}
    else if(f.k==='sx_col'){c.globalCompositeOperation='lighter';const w=(26+10*k)*f.s,al=Math.sin(Math.min(1,k)*Math.PI);c.globalAlpha=al*.7;const g=c.createLinearGradient(0,f.y-130*f.s,0,f.y);g.addColorStop(0,f.col+'00');g.addColorStop(.6,f.col+'aa');g.addColorStop(1,'#ffffffcc');c.fillStyle=g;c.fillRect(f.x-w/2,f.y-130*f.s,w,130*f.s)}
    c.restore()});
  const spawnAt=safe((el,x,y,vx,vy,L,r)=>spawn(el,x,y,vx,vy,L,r));
  return{begin,end,reset,main,hit,heal,under,over,drawFx,slash,spawnAt,get on(){return!!S}}
})();
