/* Skilleffekt-System (rein optisch, ohne Kampflogik)
   Phase 1: Hintergrund abdunkeln, Wirkenden hervorheben, Skill-Banner
   Phase 2: Haupteffekt je Element (Lichtstrahlen, Aura)
   Phase 3: Partikel mit Ausfaden
   Phase 4: Treffer-Reaktion (Ring, Aufblitzen, leichtes Wackeln)
   Jede Funktion ist abgesichert: ein Fehler hier kann den Kampf nie unterbrechen. */
const SKX=(()=>{
  let S=null,dimV=0,P=[],EM=[];const FREE=[];   /* FREE: abgelaufene Partikel-Objekte zur Wiederverwendung (höchstens cap()) */
  const KIND={leg:{n:'LEGENDÄRE KUNST',i:1.6},sig:{n:'SIGNATUR',i:1.25},ult:{n:'ULTRA-KUNST',i:1.5},ms:{n:'MEISTERKUNST',i:1.15},art:{n:'KUNST',i:1},heal:{n:'HEILUNG',i:.9},buff:{n:'STÄRKUNG',i:.9}};
  const PTX={glut:['ember','star','diamond'],flut:['drop','ring','star'],hain:['leaf','star','diamond'],sturm:['spark','star','diamond'],licht:['mote','star','ring'],schatten:['wisp','diamond','star'],frost:['flake','diamond','star'],erde:['rock','diamond','star'],zeit:['mote','ring','star'],aether:['star','diamond','spark'],seuche:['wisp','ring','diamond']};
  const PT={glut:'ember',flut:'drop',hain:'leaf',sturm:'spark',licht:'mote',schatten:'wisp',frost:'flake',erde:'rock',zeit:'mote',aether:'star',seuche:'wisp'};
  const ACC={glut:['#ff3a6a','#ffd23a','#ff7a1a'],flut:['#3affd8','#8a6aff','#2a6aff'],hain:['#ff7ac8','#ffe83a','#5aff7a'],sturm:['#c28aff','#3af0ff','#ffffff'],licht:['#ff9ad8','#7ae8ff','#ffe23a'],schatten:['#ff3ab8','#3affc8','#7a3aff'],frost:['#ff9ae8','#9a8aff','#c8fff0'],erde:['#ff9a2a','#3ad8c8','#ffe28a'],zeit:['#ffe9a8','#9af5e0','#ffffff'],aether:['#ffb0ee','#8a5aff','#ffffff'],seuche:['#eeffa6','#ff9a3a','#4a7a0c']};
  const hexRgb=h=>{const n=parseInt((h||'#ffffff').slice(1,7),16);return((n>>16)&255)+','+((n>>8)&255)+','+(n&255)};
  const cap=()=>[90,56,28][GQ|0]||28, rate=()=>[1,.6,.3][GQ|0]*(FXSLOT>0?.7:1);
  const R=Math.random;
  /* „Blitzruf“: der Himmel donnert herab. Nur für diese Helden (id → Name), rein optisch; Kampfwerte bleiben unberührt. */
  const BLITZRUF=Object.freeze({4:'Blitzruf'}),BR=Object.freeze({px:3,max:6,d:1.2,t0:.42,gap:.09,len:.42,flash:.1,cloud:7,spark:10});
  /* „Meteorruf“: glühende Brocken stürzen schräg vom Himmel auf die Gegner. Nur für diese Helden (id → Name), rein optisch. */
  const METEORRUF=Object.freeze({13:'Meteorruf'}),MR=Object.freeze({px:3,max:6,d:1.45,t0:.4,gap:.1,fall:.4,boom:.6,tail:8,ember:12,dx:-150,dy:-120});
  const MCOL=Object.freeze(['#fff2a0','#ffd23a','#ffb02a','#ff7a1a','#ff5a1a','#d03a0a','#a01a0a','#701008']);
  /* Zackenbahn von oben zum Ziel; fest aus dem Keim berechnet, keine Zufallswerte im Zeichnen */
  const safe=f=>function(a,b,c,d,e,g,h,i){const d0=typeof CD==='number'?CD:0;try{return f(a,b,c,d,e,g,h,i)}catch(x){if(a&&a.restore&&typeof CD==='number'){while(CD>d0)a.restore();a.globalCompositeOperation='source-over';a.globalAlpha=1;a.shadowBlur=0}}};   /* feste Stelligkeit statt (...a): kein Argument-Array je Aufruf */
  function spawn(el,x,y,vx,vy,L,r,kind){if(P.length>=cap())return;const E=ELEM[el]||ELEM.licht;
    const q=FREE.length?FREE.pop():{k:'',x:0,y:0,px:0,py:0,vx:0,vy:0,l:0,L:0,r:0,ph:0,col:'',c2:'',rot:0,z:0};
    q.k=kind||(R()<.3&&PTX[el]?PTX[el][1+(R()<.5?1:0)]:PT[el])||'mote';q.x=x;q.y=y;q.px=x;q.py=y;q.vx=vx;q.vy=vy;q.l=L;q.L=L;q.r=r;q.ph=R()*6.28;
    q.col=R()<.35?E.c:R()<.55?E.l:(ACC[el]||[E.c])[(R()*3)|0];q.c2=E.d;q.rot=R()*6.28;q.z=0;P.push(q)}
  /* Phase 1 */
  const begin=safe((h,kind,name)=>{S={h,kind,el:h.el,name:name||'',t:0,end:0};EM.length=0;ANIM.begin()});
  const end=safe(()=>{if(S)S.end=1});
  const reset=safe(()=>{S=null;dimV=0;for(let i=0;i<P.length;i++)if(FREE.length<cap())FREE.push(P[i]);P.length=0;EM.length=0});
  /* Phase 2 + 3: Haupteffekt und Partikelquellen */
  const main=safe((h,T)=>{if(!S||S.h!==h)return;const E=ELEM[h.el],K=KIND[S.kind]||KIND.art,hp=heroPos(h),fc=T&&!T.dead?foePos(T):foeC(),
      healSide=S.kind==='heal'||S.kind==='buff',tx=healSide?hp.x:fc.x,ty=(healSide?hp.y:fc.y)-34*(healSide?hp.s:fc.s);
    if(GQ<2)fx.push({k:'sx_rays',x:tx,y:ty,col:E.c,l:E.l,el:h.el,t:0,d:.95,n:Math.round(5*K.i),i:K.i});
    if(h.el==='sturm'&&S.kind!=='leg')SFX.thunder(S.kind==='ult'||S.kind==='sig'?2:1);
    fx.push({k:'sx_aura',x:hp.x,y:hp.y-30*hp.s,s:hp.s,col:E.c,l:E.l,el:h.el,t:0,d:.85,i:K.i});
    if(!healSide){flashC=hexRgb(E.l);burst(h.el,hp.x+20*hp.s,hp.y-60*hp.s,hp.s*1.2,K.i>=1.25,.7)}
    EM.push({el:h.el,x0:hp.x,y0:hp.y-40*hp.s,x1:tx,y1:ty,t:0,d:healSide?.9:.75,n:(healSide?34:46)*K.i,k:healSide?'up':'flow',acc:0});
    if(BLITZRUF[h.id]&&!healSide)callStorm(h,T,hp,E);
    if(METEORRUF[h.id]&&!healSide)callMeteor(h,T,hp);
    if(!healSide){if(h.w==='stab'&&h.art&&h.art.t==='aoe'&&!METEORRUF[h.id]&&h.el!=='schatten')ATKFX.star(h,T,E);if(h.el==='schatten'&&h.art&&(h.art.t==='aoe'||S.kind==='ult'))ATKFX.dark(h,T,E);if(h.el==='frost')ATKFX.vortex(h,T,E)}else if(S.kind==='heal')ATKFX.holy(h,E);if(typeof SKIF!=='undefined')SKIF.cast(h,S.kind,T)});
  /* Meteorruf: Himmel glüht rot, der Stab lädt auf, dann schlägt je Gegner ein Meteor ein (gestaffelt) */
  function callMeteor(h,T,hp){const al=T&&!T.dead?[T]:alive(foes),tg=[];
    for(let i=0;i<al.length&&i<MR.max;i++){const q=foePos(al[i]);tg.push({x:q.x,y:q.y-(al[i].r||34)*.5*q.s,gy:q.y,s:q.s,x0:q.x+MR.dx-i*14,y0:MR.dy})}
    if(!tg.length)return;fx.push({k:'sx_meteor',x:hp.x+14*hp.s,y:hp.y-84*hp.s,s:hp.s,tg,t:0,d:MR.d});for(let i=0;i<tg.length;i++)ANIM.later(MR.t0+i*MR.gap+MR.fall,'meteor',tg[i].x,tg[i].y,tg[i].gy,tg[i].s,ANIM.power(S&&S.kind));
    setTimeout(()=>{try{for(let i=0;i<tg.length;i++)setTimeout(()=>{SFX.meteor();shake=Math.max(shake,10)},i*MR.gap*1000)}catch(e){}},(MR.t0)*1000)}
  /* Blitzruf: Wolken sammeln sich, die Axt leuchtet, dann schlägt je Ziel ein Blitz ein (gestaffelt) */
  function callStorm(h,T,hp,E){const al=T&&!T.dead?[T]:alive(foes),tg=[];
    const bb=typeof HLAY!=='undefined'?HLAY.box(h):null;   /* gemessene Ausdehnung der Figur (Kopf, Waffe, Flügel): Entladungen laufen über die ganze Figur */
    for(let i=0;i<al.length&&i<BR.max;i++){const q=foePos(al[i]),yy=q.y-(al[i].r||34)*.5*q.s,sd=(al[i].id|0)+i*7+(h.id|0)*3;const sl=BOLT.alloc();BOLT.gen(sl,q.x+((sd*37)%70-35),-8,q.x,yy,((sd*2654435761)>>>0)||1,1);tg.push({x:q.x,y:yy,gy:q.y,s:q.s,sl})}
    if(!tg.length)return;fx.push({k:'sx_call',x:hp.x,y:hp.y-80*hp.s,s:hp.s,hx:hp.x,hy:hp.y,hs:hp.s,bl:bb?bb.l:0,br:bb?bb.r:0,bt:bb?bb.t:0,sd:((h.id|0)*7919+13)>>>0,red:(typeof effR==='function'?effR(h):h.r)>=14,tg,col:E.c,l:E.l,t:0,d:BR.d});for(let i=0;i<tg.length;i++)ANIM.later(BR.t0+i*BR.gap,'bolt',tg[i].x,tg[i].y,tg[i].gy,tg[i].s,ANIM.power(S&&S.kind));
    setTimeout(()=>{try{SFX.thunder(2);shake=Math.max(shake,12);for(let i=1;i<tg.length;i++)setTimeout(()=>SFX.bolt(),i*BR.gap*1000)}catch(e){}},BR.t0*1000)}

  /* Phase 4: Treffer */
  const hit=safe((f,p,crit)=>{if(!S||S.end>1)return;const E=ELEM[S.el];if(crit)ATKFX.crit(f,p,E);fx.push({k:'sx_ring',x:p.x,y:p.y-(f.r||34)*.7*p.s,col:E.c,crit:crit?1:0,t:0,d:crit?.5:.34});
    if(S.el==='sturm'&&S.kind!=='leg')SFX.bolt();f.flash=Math.max(f.flash||0,.16);for(let i=0;i<Math.round((crit?8:5)*rate());i++){const a=R()*6.28,v=80+R()*140;spawn(S.el,p.x,p.y-30*p.s,Math.cos(a)*v,Math.sin(a)*v-30,.5+R()*.35,2+R()*2.4)}
    shake=Math.max(shake,crit?9:4);burst(S.el,p.x,p.y-(f.r||34)*.7*p.s,p.s,crit)});
  const burst=(el,x,y,s,crit,d)=>{if(GQ>=2&&!crit)return;fx.push({k:'sx_burst',el,x,y,s:s||1,crit:crit?1:0,t:0,d:d||(crit?.62:.46)})};
  /* Schlageffekt je Waffe */
  const slash=safe((h,f,p,crit)=>{const E=ELEM[h.el],y=p.y-(f.r||34)*.55*p.s;
    if(crit)ATKFX.crit(f,p,E);
    if(!ATKFX.atk(h,f,p,y,crit,E))fx.push({k:'sx_hit',w:h.w||'schwert',col:E.c,l:E.l,x:p.x,y,s:p.s*(crit?1.45:1),crit:crit?1:0,a:(R()-.5)*.5,t:0,d:crit?.46:.34,sy:R()<.5?1:-1});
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
    {let j=0;for(let i=0;i<EM.length;i++){const e=EM[i];if(e.t<e.d+.05)EM[j++]=e}EM.length=j}
    if(P.length){c.save();for(const q of P){q.l-=dt;if(q.l<=0)continue;const age=q.L-q.l,u=q.l/q.L,al=Math.min(1,age/.08)*Math.min(1,u/.45);q.z+=dt;q.px=q.x;q.py=q.y;
        switch(q.k){case'ember':q.vy-=90*dt;q.x+=(q.vx+Math.sin(q.z*9+q.ph)*30)*dt;q.y+=q.vy*dt;break;
          case'flake':q.vx*=1-dt*1.2;q.x+=q.vx*dt+Math.sin(q.z*4+q.ph)*26*dt;q.y+=(q.vy*.35+34)*dt;q.rot+=dt*2.2;break;
          case'star':case'diamond':q.vx*=1-dt*1.6;q.vy*=1-dt*1.6;q.x+=q.vx*dt;q.y+=q.vy*dt+14*dt;q.rot+=dt*4;break;
          case'ring':q.vx*=1-dt*2;q.vy*=1-dt*2;q.x+=q.vx*dt;q.y+=q.vy*dt;break;
          case'rock':q.vy+=640*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.rot+=dt*7;break;
          case'chip':q.vy+=520*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;break;
          case'drop':q.vy+=420*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;break;
          case'leaf':q.x+=(q.vx+Math.sin(q.z*7+q.ph)*70)*dt;q.y+=(q.vy*.5+Math.cos(q.z*7+q.ph)*40)*dt;q.rot+=dt*5;break;
          case'spark':if(((q.z*30)|0)!==(((q.z-dt)*30)|0)){const a=R()*6.28,v=Math.hypot(q.vx,q.vy);q.vx=Math.cos(a)*v;q.vy=Math.sin(a)*v}q.x+=q.vx*dt;q.y+=q.vy*dt;break;
          default:q.vx*=1-dt*1.5;q.vy*=1-dt*1.2;q.x+=q.vx*dt+Math.sin(q.z*5+q.ph)*18*dt;q.y+=q.vy*dt}
        c.globalAlpha=al;const r=q.r*(.7+.5*u);
        if(q.k==='ember'||q.k==='spark'||q.k==='mote'||q.k==='chip'||q.k==='star'||q.k==='diamond'||q.k==='ring')c.globalCompositeOperation='lighter';else c.globalCompositeOperation='source-over';
        if(q.k==='chip'){c.strokeStyle=q.col;c.lineWidth=2.6;c.beginPath();c.moveTo(q.px-q.vx*.02,q.py-q.vy*.02);c.lineTo(q.x,q.y);c.stroke();c.strokeStyle='#fff';c.lineWidth=1;c.stroke()}
        else if(q.k==='spark'){c.strokeStyle='#fff';c.lineWidth=1.6;c.beginPath();c.moveTo(q.px,q.py);c.lineTo(q.x,q.y);c.stroke();c.strokeStyle=q.col;c.lineWidth=3;c.globalAlpha=al*.45;c.stroke()}
        else if(q.k==='star'){c.save();c.translate(q.x,q.y);c.rotate(q.rot);c.fillStyle=q.col;c.beginPath();for(let i=0;i<10;i++){const a=i*.6283-1.57,rr=i%2?r*.9:r*2.4;c[i?'lineTo':'moveTo'](Math.cos(a)*rr,Math.sin(a)*rr)}c.closePath();c.fill();c.restore()}
        else if(q.k==='diamond'){c.save();c.translate(q.x,q.y);c.rotate(q.rot);c.fillStyle=q.col;c.beginPath();c.moveTo(0,-r*2.2);c.lineTo(r*1.1,0);c.lineTo(0,r*2.2);c.lineTo(-r*1.1,0);c.closePath();c.fill();c.restore()}
        else if(q.k==='ring'){c.strokeStyle=q.col;c.lineWidth=1.8;c.beginPath();c.arc(q.x,q.y,Math.max(0.5,r*(1.2+(1-u)*2.2)),0,6.3);c.stroke()}
        else if(q.k==='flake'){c.save();c.translate(q.x,q.y);c.rotate(q.rot);c.strokeStyle=q.col;c.lineWidth=1.4;for(let i=0;i<3;i++){c.rotate(1.047);c.beginPath();c.moveTo(-r*2,0);c.lineTo(r*2,0);c.stroke()}c.restore()}
        else if(q.k==='rock'){c.save();c.translate(q.x,q.y);c.rotate(q.rot);c.fillStyle=q.col;c.beginPath();c.moveTo(-r*1.4,r*.6);c.lineTo(-r*.6,-r*1.3);c.lineTo(r*1.2,-r*.8);c.lineTo(r*1.5,r*.7);c.closePath();c.fill();c.strokeStyle=q.c2;c.lineWidth=1.2;c.stroke();c.restore()}
        else if(q.k==='drop'){c.fillStyle=q.col;c.beginPath();c.moveTo(q.x,q.y-r*2.2);c.quadraticCurveTo(q.x+r*1.3,q.y,q.x,q.y+r);c.quadraticCurveTo(q.x-r*1.3,q.y,q.x,q.y-r*2.2);c.fill()}
        else if(q.k==='leaf'){c.save();c.translate(q.x,q.y);c.rotate(q.rot);c.fillStyle=q.col;c.beginPath();c.ellipse(0,0,r*2.1,r*1.1,0,0,6.3);c.fill();c.restore()}
        else if(q.k==='mote'){c.fillStyle=q.col;const tw=.6+.4*Math.sin(q.z*14+q.ph);c.save();c.translate(q.x,q.y);c.globalAlpha=al*tw;c.beginPath();c.moveTo(0,-r*2.4);c.lineTo(r*.5,-r*.5);c.lineTo(r*2.4,0);c.lineTo(r*.5,r*.5);c.lineTo(0,r*2.4);c.lineTo(-r*.5,r*.5);c.lineTo(-r*2.4,0);c.lineTo(-r*.5,-r*.5);c.closePath();c.fill();c.restore()}
        else if(q.k==='wisp'){c.fillStyle=q.c2;c.globalAlpha=al*.55;c.beginPath();c.arc(q.x,q.y,r*2.2,0,6.3);c.fill();c.fillStyle=q.col;c.globalAlpha=al*.8;c.beginPath();c.arc(q.x,q.y,r*.9,0,6.3);c.fill()}
        else{c.fillStyle=q.col;c.beginPath();c.arc(q.x,q.y,r,0,6.3);c.fill();c.globalAlpha=al*.4;c.fillStyle=q.c2;c.beginPath();c.arc(q.x,q.y,r*2,0,6.3);c.fill()}}
      c.restore();{let j=0;for(let i=0;i<P.length;i++){const q=P[i];if(q.l>0)P[j++]=q;else if(FREE.length<cap())FREE.push(q)}P.length=j}}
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
    else if(w==='klauen'){for(let i=0;i<3;i++){const pp=Math.max(0,Math.min(1,(k-i*.05)/.3));ln(c,-30+i*16,-40,-6+i*16,34,pp,5*(1-k)+1.2,f.col);ln(c,-30+i*16,-40,-6+i*16,34,pp,1.8*(1-k)+.6,'#fff')}}
    else if(w==='zwillinge'){ln(c,-52,-40,52,40,pr,7*(1-k)+1.5,f.col);ln(c,-52,-40,52,40,pr,2.4*(1-k)+.8,'#fff');const p2=Math.max(0,Math.min(1,(k-.1)/.35));ln(c,52,-40,-52,40,p2,7*(1-k)+1.5,f.col);ln(c,52,-40,-52,40,p2,2.4*(1-k)+.8,'#fff')}
    else if(w==='anker'){c.strokeStyle=f.col;c.lineWidth=12*(1-k)+2;c.beginPath();c.ellipse(0,30,14+k*70,(14+k*70)*.36,0,0,6.3);c.stroke();ln(c,0,-70,0,30,pr,8*(1-k)+2,f.col);ln(c,0,-70,0,30,pr,2.6*(1-k)+.8,'#fff')}
    else if(w==='schirm'){for(let i=0;i<2;i++){c.strokeStyle=i?'#fff':f.col;c.lineWidth=(9-i*5)*(1-k)+1.4;c.beginPath();c.arc(0,16,34+i*10+k*26,Math.PI*1.08,Math.PI*1.92);c.stroke()}}
    else if(w==='angel'){c.strokeStyle=f.col;c.lineWidth=6*(1-k)+1.4;c.beginPath();c.moveTo(-70,-50);c.quadraticCurveTo(-10,-70+40*pr,10*pr,24*pr);c.stroke();c.strokeStyle='#fff';c.lineWidth=2*(1-k)+.6;c.beginPath();c.moveTo(-70,-50);c.quadraticCurveTo(-10,-70+40*pr,10*pr,24*pr);c.stroke();c.beginPath();c.arc(10*pr,28*pr,6+k*8,0,Math.PI*1.4);c.stroke()}
    else if(w==='schluessel'){ln(c,-44,-44,44,44,pr,8*(1-k)+1.6,f.col);ln(c,44,-44,-44,44,pr,8*(1-k)+1.6,f.col);c.strokeStyle='#fff';c.lineWidth=2.4*(1-k)+.8;c.beginPath();c.arc(0,0,10+k*30,0,6.3*pr);c.stroke()}
    else if(w==='harfe'||w==='laterne'||w==='orgel'||w==='glocke'){for(let i=0;i<3;i++){const r=(10+i*14)+k*40;c.strokeStyle=i?f.col:'#fff';c.lineWidth=(4-i)*(1-k)+.8;c.beginPath();c.arc(0,0,r,0,6.3);c.stroke()}}
    else if(w==='buechse'){c.strokeStyle='#fff';c.lineWidth=2.4*(1-k)+.6;for(let i=0;i<6;i++){const a=i/6*6.283+.4;c.beginPath();c.moveTo(Math.cos(a)*(6+k*10),Math.sin(a)*(6+k*10));c.lineTo(Math.cos(a)*(16+k*34),Math.sin(a)*(16+k*34));c.stroke()}c.strokeStyle=f.col;c.lineWidth=6*(1-k)+1;c.beginPath();c.arc(0,0,6+k*22,0,6.3);c.stroke()}
    else if(w==='glefe'){c.strokeStyle=f.col;c.lineWidth=11*(1-k)+2;c.beginPath();c.arc(-6,14,58,-2.3,-2.3+3.3*pr);c.stroke();c.strokeStyle='#fff';c.lineWidth=3*(1-k)+1;c.beginPath();c.arc(-6,14,58,-2.3,-2.3+3.3*pr);c.stroke()}
    else if(w==='axt'){const g=c.createLinearGradient(0,-90,0,40);g.addColorStop(0,f.col+'00');g.addColorStop(.7,f.col);g.addColorStop(1,'#fff');c.fillStyle=g;const hh=-90+130*pr;c.beginPath();c.moveTo(-5,-90);c.lineTo(5,-90);c.lineTo(22*(1-k),hh);c.lineTo(-22*(1-k),hh);c.closePath();c.fill();
      c.strokeStyle=f.l;c.lineWidth=4*(1-k)+1;c.beginPath();c.ellipse(0,34,10+k*58,(10+k*58)*.35,0,0,6.3);c.stroke()}
    else if(w==='hammer'){c.strokeStyle=f.col;c.lineWidth=10*(1-k)+2;c.beginPath();c.ellipse(0,30,12+k*80,(12+k*80)*.36,0,0,6.3);c.stroke();c.strokeStyle='#fff';c.lineWidth=2.2;
      for(let i=0;i<8;i++){const a=i/8*6.283+.3,L=(30+((i*23)%30))*pr;c.beginPath();c.moveTo(Math.cos(a)*12,30+Math.sin(a)*5);c.lineTo(Math.cos(a)*L+((i*7)%9-4),30+Math.sin(a)*L*.4);c.stroke()}}
    else if(w==='speer'){const g=c.createLinearGradient(-120,0,50,0);g.addColorStop(0,f.col+'00');g.addColorStop(.7,f.col);g.addColorStop(1,'#fff');c.strokeStyle=g;c.lineWidth=9*(1-k)+2;c.beginPath();c.moveTo(-120+60*pr,0);c.lineTo(-120+170*pr,0);c.stroke();c.lineWidth=2;c.beginPath();c.moveTo(-100+60*pr,-8);c.lineTo(-30+90*pr,-8);c.moveTo(-100+60*pr,8);c.lineTo(-30+90*pr,8);c.stroke();
      c.fillStyle='#fff';c.beginPath();c.moveTo(56,0);c.lineTo(36,-9);c.lineTo(36,9);c.closePath();c.fill()}
    else if(w==='bogen'||w==='armbrust'){ln(c,-90,-36,2,-2,pr,3,'#fff');ln(c,-86,-30,2,2,pr,6*(1-k)+1,f.col);c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(-3,-8);c.lineTo(8,0);c.lineTo(-3,8);c.stroke()}
    else if(w==='schild'){c.strokeStyle=f.col;c.lineWidth=12*(1-k)+2;c.beginPath();c.arc(0,0,8+k*48,0,6.3);c.stroke();c.strokeStyle='#fff';c.lineWidth=2;for(let i=0;i<6;i++){const a=i/6*6.283+.5;c.beginPath();c.moveTo(Math.cos(a)*(14+k*40),Math.sin(a)*(14+k*40));c.lineTo(Math.cos(a)*(26+k*58),Math.sin(a)*(26+k*58));c.stroke()}}
    else if(w==='kette'){c.strokeStyle=f.col;c.lineWidth=6*(1-k)+1.5;c.beginPath();for(let i=0;i<=16*pr;i++){const u=i/16,a=-2.4+u*4.4,r=18+u*40;i?c.lineTo(Math.cos(a)*r,Math.sin(a)*r*.7):c.moveTo(Math.cos(a)*r,Math.sin(a)*r*.7)}c.stroke();c.fillStyle='#fff';const ea=-2.4+4.4*pr,er=18+pr*40;c.beginPath();c.arc(Math.cos(ea)*er,Math.sin(ea)*er*.7,5*(1-k)+2,0,6.3);c.fill()}
    else if(w==='chakram'){c.save();c.rotate(k*9);c.strokeStyle=f.col;c.lineWidth=7*(1-k)+2;c.beginPath();c.arc(0,0,14+k*30,0,6.3);c.stroke();c.strokeStyle='#fff';c.lineWidth=2;for(let i=0;i<8;i++){const a=i/8*6.283;c.beginPath();c.moveTo(Math.cos(a)*(14+k*30),Math.sin(a)*(14+k*30));c.lineTo(Math.cos(a)*(24+k*44),Math.sin(a)*(24+k*44));c.stroke()}c.restore()}
    else if(w==='peitsche'){for(let j=0;j<3;j++){const pj=Math.max(0,Math.min(1,(k-j*.06)/.34));c.strokeStyle=j?f.col:'#fff';c.lineWidth=(j?5:2)*(1-k)+1;c.beginPath();for(let i=0;i<=14*pj;i++){const u=i/14,x=-80+u*150,y=Math.sin(u*9+j*1.2)*(16-u*8)+(j-1)*10;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}
    else if(w==='faecher'){for(let i=0;i<5;i++){const a=-.9+i*.45,pp=Math.max(0,Math.min(1,(k-i*.04)/.35)),L=70*pp;c.strokeStyle=i%2?f.col:'#fff';c.lineWidth=(i%2?7:2.5)*(1-k)+1;c.beginPath();c.moveTo(-60+L*.2,Math.sin(a)*20);c.quadraticCurveTo(-60+L*.6,Math.sin(a)*38,-60+L*1.8,Math.sin(a)*54);c.stroke()}}
    else{c.strokeStyle=f.col;c.lineWidth=3;c.beginPath();c.arc(0,0,10+k*40,0,6.3);c.stroke();c.save();c.rotate(k*3);c.strokeStyle=f.l;c.lineWidth=2;for(let i=0;i<6;i++){const a=i/6*6.283;c.beginPath();c.moveTo(Math.cos(a)*(14+k*20),Math.sin(a)*(14+k*20));c.lineTo(Math.cos(a)*(26+k*40),Math.sin(a)*(26+k*40));c.stroke()}c.restore();
      c.strokeStyle='#fff';c.lineWidth=1.8;c.beginPath();for(let i=0;i<3;i++){const a=i*2.094-1.57+k*2;c[i?'lineTo':'moveTo'](Math.cos(a)*(18+k*16),Math.sin(a)*(18+k*16))}c.closePath();c.stroke()}
    /* Aufblitzen im Treffer */
    const r0=(f.crit?20:14)*(1-k)+4,g2=c.createRadialGradient(0,0,0,0,0,r0*2);g2.addColorStop(0,'#fffffff0');g2.addColorStop(.35,f.l+'bb');g2.addColorStop(1,f.col+'00');c.globalAlpha=al*.85;c.fillStyle=g2;c.beginPath();c.arc(0,0,r0*2,0,6.3);c.fill();
    c.strokeStyle='#fff';c.lineWidth=2;const rays=f.crit?8:4;for(let i=0;i<rays;i++){const a=i*6.283/rays+.4,L=(f.crit?64:36)*Math.min(1,k*3)*(1-k*.6);c.beginPath();c.moveTo(Math.cos(a)*r0*.5,Math.sin(a)*r0*.5);c.lineTo(Math.cos(a)*L,Math.sin(a)*L);c.stroke()}
    c.restore()}
  /* Blitzruf zeichnen: alles auf ein 3-Pixel-Raster gerastert (Pixelkunst), nur Rechtecke und Linien, keine Listen im Bild */
  const snap=v=>Math.round(v/BR.px)*BR.px;
  function drawCall(c,f,W,H){const t=f.t,P=BR.px,lo=GQ>=2;
    /* Himmel dunkel + Wolken */
    const dk=Math.min(1,t/.2)*Math.max(0,Math.min(1,(f.d-t)/.3));
    if(dk>0){c.globalAlpha=dk*.5;c.fillStyle='#0a0620';c.fillRect(0,0,W,H*.55);
      if(!lo){c.globalAlpha=dk*.85;for(let i=0;i<BR.cloud;i++){const cx=snap((i+.5)/BR.cloud*W+Math.sin(t*1.5+i)*10),cy=snap(14+(i%3)*14),w=snap(54+(i%4)*14);
        c.fillStyle=i%2?'#2a1a5a':'#1c1040';c.fillRect(cx-w/2,cy,w,P*4);c.fillRect(cx-w/2+P*3,cy-P*2,w-P*6,P*2);c.fillRect(cx-w/2+P*2,cy+P*4,w-P*4,P*2)}}}
    /* Axt lädt auf */
    if(t<BR.t0+.05){const g=Math.min(1,t/BR.t0);c.globalCompositeOperation='lighter';c.fillStyle=f.l;c.globalAlpha=.4+.5*g;const r=snap((6+g*14)*f.s);c.fillRect(snap(f.x)-r/2,snap(f.y)-r/2,r,r);c.fillStyle='#fff';c.globalAlpha=g;c.fillRect(snap(f.x)-P,snap(f.y)-P,P*2,P*2);c.globalCompositeOperation='source-over';
      /* Entladungen von der Axt um die Silhouette (nie über dem Hals); Pfad wechselt 30-mal je Sekunde */
      const na=BOLT.CFG.arc.n[lo?2:GQ|0],fr=(t*30)|0,pc=f.red?BOLT.PAL.red:null;
      for(let k=0;k<na;k++){const ks=(f.sd+Math.imul(fr,40503)+k*977)>>>0,bp=BOLT.bodyPoint(f.hx,f.hy,f.hs,BOLT.rand(ks,1),BOLT.rand(ks,2),f.bl,f.br,f.bt);
        if(BOLT.rand(ks,3)<.3)continue;BOLT.arc(c,snap(f.x),snap(f.y),bp.x,bp.y,ks|1,pc?pc[0]:f.col,pc?pc[1]:f.l,pc?pc[2]:'#fff',g*.8,P*.55,P)}}
    /* Warn-Zacken: dünne Vorschau, kurz vor dem Einschlag */
    for(let i=0;i<f.tg.length;i++){const T=f.tg[i],st=BR.t0+i*BR.gap,u=t-st;
      if(t>st-.16&&u<0)BOLT.sketch(c,T.sl,f.red?BOLT.PAL.red[1]:f.l,.2,P/2,P);
      if(u>=0&&u<BR.len){const a=1-u/BR.len,pc=f.red?BOLT.PAL.red:null;
        /* organischer Blitz: Hauptkanal, Äste, Kern; Wiederentladungen mit wechselndem Pfad, danach Restglühen */
        BOLT.show(c,T.sl,u,pc?pc[0]:f.col,pc?pc[1]:f.l,pc?pc[2]:'#fff',P*.8,P,a);
        /* Lichtsäule am Einschlag */
        c.globalAlpha=a*.55;c.fillStyle='#fff';c.fillRect(snap(T.x)-P*2,snap(T.y-60*T.s),P*4,snap(60*T.s));
        /* Einschlag: Bodenring, Brandfleck, Funken auf Rasterplätzen */
        const e=Math.min(1,u/.25);c.globalAlpha=(1-e*.7)*a;c.strokeStyle=f.l;c.lineWidth=P;c.beginPath();c.ellipse(snap(T.x),snap(T.gy),(12+e*64)*T.s,(5+e*24)*T.s,0,0,6.3);c.stroke();c.globalAlpha=(1-e)*a*.6;c.strokeStyle='#fff';c.lineWidth=P/2;c.beginPath();c.ellipse(snap(T.x),snap(T.gy),(6+e*34)*T.s,(2+e*13)*T.s,0,0,6.3);c.stroke();
        c.globalAlpha=a*.5;c.fillStyle='#120a2a';c.fillRect(snap(T.x)-14*T.s,snap(T.gy)-P,28*T.s,P*2);
        if(!lo&&u<.18){const pc=f.red?BOLT.PAL.red:null,ks=(f.sd+i*131+((u*40)|0))>>>0;for(let k=0;k<2;k++){const dir=k?1:-1,rc=BOLT.CFG.arc.ground;BOLT.arc(c,snap(T.x),snap(T.gy),snap(T.x+dir*(rc[0]+(rc[1]-rc[0])*BOLT.rand(ks,k+4))*T.s),snap(T.gy+(BOLT.rand(ks,k+8)-.3)*10*T.s),(ks+k*17)|0||1,pc?pc[0]:f.col,pc?pc[1]:f.l,pc?pc[2]:'#fff',(1-u/.18)*a,P*.6,P)}}
        if(!lo){c.fillStyle=i%2?f.l:'#fff';c.globalAlpha=a;for(let k2=0;k2<BR.spark;k2++){const an=k2/BR.spark*6.283+i,v=(30+(k2%3)*26)*u*T.s;c.fillRect(snap(T.x+Math.cos(an)*v),snap(T.gy-(T.gy-T.y)*.4+Math.sin(an)*v*.7-u*30),P,P)}}}}
    /* Aufblitzen kurz und hart (zeitlich begrenzt) */
    const fu=t-BR.t0;if(!lo&&fu>=0&&fu<BR.flash){c.globalCompositeOperation='lighter';c.globalAlpha=.7*(1-fu/BR.flash);c.fillStyle='#e8f0ff';c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over'}}
  /* Meteorruf zeichnen: 3-Pixel-Raster, nur Rechtecke und Ellipsen, keine Listen und keine Zufallswerte im Bild */
  function drawMeteor(c,f,W,H){const t=f.t,P=MR.px,lo=GQ>=2;
    const dk=Math.min(1,t/.2)*Math.max(0,Math.min(1,(f.d-t)/.3));
    if(dk>0){c.globalAlpha=dk*.42;c.fillStyle='#2a0600';c.fillRect(0,0,W,H*.55);
      if(!lo){c.globalCompositeOperation='lighter';c.globalAlpha=dk*.22;const g=c.createLinearGradient(0,0,0,H*.5);g.addColorStop(0,'#ff5a1a');g.addColorStop(1,'#ff5a1a00');c.fillStyle=g;c.fillRect(0,0,W,H*.5);c.globalCompositeOperation='source-over'}}
    /* Stab lädt auf */
    if(t<MR.t0+.05){const g=Math.min(1,t/MR.t0),r=snap((6+g*14)*f.s);c.globalCompositeOperation='lighter';c.fillStyle='#ff9a2a';c.globalAlpha=.4+.5*g;c.fillRect(snap(f.x)-r/2,snap(f.y)-r/2,r,r);c.fillStyle='#fff2a0';c.globalAlpha=g;c.fillRect(snap(f.x)-P,snap(f.y)-P,P*2,P*2);c.globalCompositeOperation='source-over'}
    for(let i=0;i<f.tg.length;i++){const T=f.tg[i],st=MR.t0+i*MR.gap,u=t-st;
      /* Fall: Schweif aus Rasterquadraten, Kopf mit glühendem Rand */
      if(u>=0&&u<MR.fall){const k=u/MR.fall;
        for(let q=MR.tail;q>=1;q--){const kk=Math.max(0,k-q*.03),px=snap(T.x0+(T.x-T.x0)*kk),py=snap(T.y0+(T.y-T.y0)*kk),sz=snap(P*(5.4-q*.5)*Math.max(.7,T.s))||P;
          c.globalAlpha=1-q/(MR.tail+2);c.fillStyle=MCOL[Math.min(7,q-1)];c.fillRect(px-sz/2,py-sz/2,sz,sz)}
        const hx=snap(T.x0+(T.x-T.x0)*k),hy=snap(T.y0+(T.y-T.y0)*k),r=P*3*Math.max(.8,T.s);c.globalAlpha=1;
        c.fillStyle='#ff7a1a';c.fillRect(hx-r-P,hy-r-P,r*2+P*2,r*2+P*2);c.fillStyle='#8a3010';c.fillRect(hx-r,hy-r,r*2,r*2);c.fillStyle='#d8581a';c.fillRect(hx-r+P,hy-r+P,r*2-P*2,r*2-P*2);c.fillStyle='#ffe23a';c.fillRect(hx-r,hy-r,P*2,P*2)}
      /* Einschlag: Feuerball, Druckring, Brandfleck, Glut in Bögen */
      const v=u-MR.fall;if(v>=0&&v<MR.boom){const e=v/MR.boom,al=1-e,rr=(14+e*52)*T.s;
        c.globalAlpha=.5*(1-e*e);c.fillStyle='#120804';c.beginPath();c.ellipse(snap(T.x),snap(T.gy),30*T.s,10*T.s,0,0,6.3);c.fill();
        c.globalCompositeOperation='lighter';c.globalAlpha=al*.85;c.fillStyle='#ff5a1a';c.beginPath();c.ellipse(snap(T.x),snap(T.y+8*T.s),rr,rr*.8,0,0,6.3);c.fill();
        c.globalAlpha=al*.9;c.fillStyle='#ffd23a';c.beginPath();c.ellipse(snap(T.x),snap(T.y+8*T.s),rr*.55,rr*.45,0,0,6.3);c.fill();
        if(e<.35){c.globalAlpha=1-e/.35;c.fillStyle='#fff';c.beginPath();c.ellipse(snap(T.x),snap(T.y+8*T.s),rr*.3,rr*.25,0,0,6.3);c.fill()}
        c.globalCompositeOperation='source-over';c.globalAlpha=al;c.strokeStyle='#ffb02a';c.lineWidth=P*1.5;c.beginPath();c.ellipse(snap(T.x),snap(T.gy),(10+e*80)*T.s,(4+e*30)*T.s,0,0,6.3);c.stroke();
        if(!lo){for(let q=0;q<MR.ember;q++){const an=-.4-(q/MR.ember)*2.34,vel=(70+(q%4)*34)*T.s;c.globalAlpha=al;c.fillStyle=q%3?'#ff9a2a':'#ffe23a';
          c.fillRect(snap(T.x+Math.cos(an)*vel*v),snap(T.y+Math.sin(an)*vel*v+280*v*v*T.s),P,P)}}}}
    /* kurzes Aufblitzen beim ersten Einschlag (zeitlich begrenzt) */
    const fu=t-(MR.t0+MR.fall);if(!lo&&fu>=0&&fu<.12){c.globalCompositeOperation='lighter';c.globalAlpha=.5*(1-fu/.12);c.fillStyle='#ffc070';c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over'}}
  /* eigene Effekte (fx.k beginnt mit sx_) */
  const drawFx=safe((c,f,W,H)=>{const k=Math.min(1,Math.max(0,f.t/f.d));if(f.t<0)return;c.save();
    if(ATKFX.has(f.k)){ATKFX.draw(c,f);c.restore();return}
    if(typeof SUMFX!=='undefined'&&SUMFX.has(f.k)){SUMFX.draw(c,f);c.restore();return}   /* Schatten-Beschwörungen (summonfx.js, §110) */
    if(f.k==='sx_burst'){drawBurst(c,f,k);c.restore();return}
    if(f.k==='sx_rays'){const al=Math.sin(Math.min(1,k)*Math.PI);c.globalCompositeOperation='lighter';c.globalAlpha=al*.4;for(let i=0;i<f.n;i++){const ph=i/f.n,x0=f.x+(ph-.5)*W*.9+Math.sin(f.t*2+i)*14,w=10+(i%3)*8;
        const g=c.createLinearGradient(0,0,0,f.y+20);g.addColorStop(0,f.l+'00');g.addColorStop(.35,f.l+'cc');g.addColorStop(1,f.col+'00');c.fillStyle=g;c.beginPath();c.moveTo(x0-w,0);c.lineTo(x0+w,0);c.lineTo(f.x+(ph-.5)*40+w*.3,f.y+20);c.lineTo(f.x+(ph-.5)*40-w*.3,f.y+20);c.closePath();c.fill()}}
    else if(f.k==='sx_aura'){c.globalCompositeOperation='lighter';for(let j=0;j<2;j++){const kk=Math.max(0,Math.min(1,k*1.4-j*.25));if(kk<=0||kk>=1)continue;c.globalAlpha=(1-kk)*.9;c.strokeStyle=j?f.l:f.col;c.lineWidth=5*(1-kk)+1;
        if(f.el==='sturm'){c.beginPath();for(let a=0;a<=24;a++){const ang=a/24*6.283,r=(26+kk*70*f.i)*f.s*(1+(a%2?.14:0));const px=f.x+Math.cos(ang)*r,py=f.y+Math.sin(ang)*r*.45;a?c.lineTo(px,py):c.moveTo(px,py)}c.closePath();c.stroke()}
        else{c.beginPath();c.ellipse(f.x,f.y+18*f.s,(24+kk*80*f.i)*f.s,(9+kk*26*f.i)*f.s,0,0,6.3);c.stroke()}}
      c.globalAlpha=Math.sin(Math.min(1,k)*Math.PI)*.5;const g=c.createRadialGradient(f.x,f.y,2,f.x,f.y,70*f.s*f.i);g.addColorStop(0,f.l+'cc');g.addColorStop(1,f.col+'00');c.fillStyle=g;c.fillRect(f.x-80*f.s*f.i,f.y-80*f.s*f.i,160*f.s*f.i,160*f.s*f.i)}
    else if(f.k==='sx_call'){drawCall(c,f,W,H)}
    else if(f.k==='sx_meteor'){drawMeteor(c,f,W,H)}
    else if(f.k==='sx_hit'){drawHit(c,f,k)}
    else if(f.k==='sx_ring'){c.globalCompositeOperation='lighter';c.globalAlpha=(1-k)*.95;c.strokeStyle=f.col;c.lineWidth=4*(1-k)+1;c.beginPath();c.ellipse(f.x,f.y,10+k*(f.crit?58:38),(10+k*(f.crit?58:38))*.7,0,0,6.3);c.stroke();
      c.globalAlpha=(1-k)*(f.crit?.9:.6);c.fillStyle='#fff';const r=Math.max(0,(f.crit?24:15)*(1-k));c.beginPath();c.arc(f.x,f.y,r,0,6.3);c.fill();
      if(f.crit){c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.moveTo(f.x-50*k-8,f.y);c.lineTo(f.x+50*k+8,f.y);c.moveTo(f.x,f.y-34*k-6);c.lineTo(f.x,f.y+34*k+6);c.stroke()}}
    else if(f.k==='sx_col'){c.globalCompositeOperation='lighter';const w=(26+10*k)*f.s,al=Math.sin(Math.min(1,k)*Math.PI);c.globalAlpha=al*.7;const g=c.createLinearGradient(0,f.y-130*f.s,0,f.y);g.addColorStop(0,f.col+'00');g.addColorStop(.6,f.col+'aa');g.addColorStop(1,'#ffffffcc');c.fillStyle=g;c.fillRect(f.x-w/2,f.y-130*f.s,w,130*f.s)}
    c.restore()});
  const spawnAt=safe((el,x,y,vx,vy,L,r)=>spawn(el,x,y,vx,vy,L,r));
  /* Treffer-Explosion: bunte Sternform, Farbsaum-Ringe und elementare Strahlenform */
  function drawBurst(c,f,k){const E=ELEM[f.el]||ELEM.licht,A=ACC[f.el]||[E.c,E.l,'#fff'],S0=f.s*(f.crit?1.1:.85),al=Math.max(0,1-k*k),e=1-Math.pow(1-k,3),n=f.crit?10:7;
    c.save();c.translate(f.x,f.y);c.globalCompositeOperation='lighter';c.lineCap='round';
    /* Farbsaum: drei versetzte Ringe */
    const R0=(10+e*40)*S0;[[A[0],-3],[A[1],0],[A[2],3]].forEach(([col,o],i)=>{c.globalAlpha=al*.7;c.strokeStyle=col;c.lineWidth=(4*(1-k)+1.2)*S0;c.beginPath();c.arc(o*S0*e,0,Math.max(.5,R0+i*3),0,6.3);c.stroke()});
    /* Kern */
    c.globalAlpha=al*.5;const g=c.createRadialGradient(0,0,0,0,0,R0*.6);g.addColorStop(0,E.l+'cc');g.addColorStop(.4,E.c+'66');g.addColorStop(1,E.c+'00');c.fillStyle=g;c.beginPath();c.arc(0,0,R0*.7,0,6.3);c.fill();
    /* Sternform */
    c.save();c.rotate(k*1.2);c.globalCompositeOperation='source-over';c.fillStyle=A[1];c.globalAlpha=al*.8;c.beginPath();for(let i=0;i<10;i++){const a=i*.6283-1.57,rr=(i%2?10:(20+e*32))*S0*(1-k*.4);c[i?'lineTo':'moveTo'](Math.cos(a)*rr,Math.sin(a)*rr)}c.closePath();c.fill();c.restore();
    /* Elementare Strahlen */
    c.globalCompositeOperation='source-over';
    for(let i=0;i<n;i++){const a=i/n*6.283+(i%2?.12:-.05),L=(34+((i*29)%26))*e*S0,w=(6+((i*13)%4))*S0*(1-k),cx=Math.cos(a),sy=Math.sin(a),col=[E.c,A[0],A[1],A[2]][i%4];c.fillStyle=col;c.strokeStyle=col;c.globalAlpha=al*.85;
      switch(f.el){
        case'glut':c.beginPath();c.moveTo(cx*10*S0-sy*w,sy*10*S0+cx*w);c.quadraticCurveTo(cx*L*.6+sy*w*1.4,sy*L*.6-cx*w*1.4,cx*L,sy*L);c.quadraticCurveTo(cx*L*.6-sy*w*.2,sy*L*.6+cx*w*.2,cx*10*S0+sy*w,sy*10*S0-cx*w);c.fill();break;
        case'flut':c.lineWidth=w*.6+1;c.beginPath();c.arc(cx*L*.5,sy*L*.5,L*.5,a-1.2,a+1.2);c.stroke();break;
        case'hain':c.save();c.translate(cx*L*.8,sy*L*.8);c.rotate(a+k*3);c.beginPath();c.ellipse(0,0,w*1.8+3,w*.8+1.5,0,0,6.3);c.fill();c.restore();break;
        case'sturm':c.lineWidth=w*.4+1;c.beginPath();c.moveTo(cx*8*S0,sy*8*S0);for(let q=1;q<=4;q++){const rr=L*q/4;c.lineTo(cx*rr+(((i*7+q*5)%9)-4)*S0,sy*rr+(((i*5+q*3)%9)-4)*S0)}c.stroke();break;
        case'licht':c.beginPath();c.moveTo(cx*L,sy*L);c.lineTo(cx*L*.3-sy*w*.7,sy*L*.3+cx*w*.7);c.lineTo(cx*6,sy*6);c.lineTo(cx*L*.3+sy*w*.7,sy*L*.3-cx*w*.7);c.closePath();c.fill();break;
        case'schatten':c.lineWidth=w*.5+1;c.beginPath();c.moveTo(cx*10*S0,sy*10*S0);c.quadraticCurveTo(cx*L*.6-sy*24*S0,sy*L*.6+cx*24*S0,cx*L,sy*L);c.stroke();break;
        case'frost':c.lineWidth=w*.4+1;c.beginPath();c.moveTo(cx*8*S0,sy*8*S0);c.lineTo(cx*L,sy*L);c.moveTo(cx*L*.6,sy*L*.6);c.lineTo(cx*L*.6+Math.cos(a+.8)*L*.25,sy*L*.6+Math.sin(a+.8)*L*.25);c.moveTo(cx*L*.6,sy*L*.6);c.lineTo(cx*L*.6+Math.cos(a-.8)*L*.25,sy*L*.6+Math.sin(a-.8)*L*.25);c.stroke();break;
        case'zeit':c.lineWidth=w*.5+1;c.beginPath();c.arc(0,0,L*.7,a-.5,a+.5);c.stroke();c.beginPath();c.moveTo(cx*L*.62,sy*L*.62);c.lineTo(cx*L*.82,sy*L*.82);c.stroke();break;
        case'aether':c.save();c.translate(cx*L*.85,sy*L*.85);c.rotate(a+k*2);c.beginPath();c.moveTo(0,-w-3);c.lineTo(w*.5,0);c.lineTo(0,w+3);c.lineTo(-w*.5,0);c.closePath();c.fill();c.restore();break;
        case'seuche':c.beginPath();c.arc(cx*L*.8,sy*L*.8-k*6,w*.9+1.5,0,6.3);c.fill();c.lineWidth=1;c.beginPath();c.moveTo(cx*10*S0,sy*10*S0);c.lineTo(cx*L*.7,sy*L*.7);c.stroke();break;
        case'erde':c.save();c.translate(cx*L*.85,sy*L*.85);c.rotate(a+k*2);c.beginPath();c.moveTo(-w-2,w);c.lineTo(-w*.3,-w-3);c.lineTo(w+2,-w*.4);c.lineTo(w*.8,w+1);c.closePath();c.fill();c.restore();break;
        default:c.lineWidth=w*.5+1;c.beginPath();c.moveTo(cx*10*S0,sy*10*S0);c.lineTo(cx*L,sy*L);c.stroke()}}
    c.restore()}
  return{kind:()=>S?S.kind:null,tint:el=>hexRgb((ELEM[el]||ELEM.licht).l),burst,begin,end,reset,main,hit,heal,under,over,drawFx,slash,spawnAt,get on(){return!!S}}
})();
