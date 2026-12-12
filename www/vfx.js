/* Effekt-Matrix – Zeichenteil (ab Patch 0.12). Siehe vfxdata.js für Muster und Stufen.
   - Die Kampflogik ruft nur VFX.emit(typ, element, stufe, quelle, ziel): das schreibt in einen festen Ereignis-Ring, sonst nichts.
   - step/draw laufen im Zeichner, verändern keinen Spielzustand und benutzen nie Math.random (eigener Zufall), damit Kämpfe gleich ausgehen.
   - Alle Teilchen, Formen und Quellen liegen in Pools fester Größe, die einmal beim Laden angelegt werden: im Bild keine neuen Objekte. */
const VFX=(()=>{
  const B=VFXD.BUDGET,NEV=B.events,NP=B.pool[0],NS=B.shapes[0],NE=B.emitters[0];
  const T_DMG=0,T_HEAL=1,T_DEB=2,T_SHD=3,TIX={dmg:T_DMG,heal:T_HEAL,debuff:T_DEB,shield:T_SHD};
  const MV={flicker:0,wave:1,drift:2,zigzag:3,radiate:4,swirl:5,shatter:6,fall:7,orbit:8,spiral:9,bubble:10};
  const PX={ember:0,drop:1,leaf:2,spark:3,mote:4,wisp:5,flake:6,rock:7,tick:8,star:9,bubble:10};
  /* Formen: Druckwelle, Puls-Ring, Glyphe, Schutzrahmen, Krone */
  const S_WAVE=0,S_PULSE=1,S_GLYPH=2,S_FRAME=3,S_CROWN=4;
  /* Pools – einmal angelegt, danach nur wiederverwendet */
  const EV=[],PP=[],SH=[],EM=[];
  for(let i=0;i<NEV;i++)EV.push({on:0,t:0,el:'licht',lv:1,src:null,tgt:null});
  for(let i=0;i<NP;i++)PP.push({x:0,y:0,vx:0,vy:0,l:0,L:1,c:0,sz:2,mv:0,px:0,g:0,ph:0,ox:0,oy:0,pal:null});
  for(let i=0;i<NS;i++)SH.push({k:0,x:0,y:0,s:1,t:0,d:1,r0:0,r1:1,n:12,pal:null,el:'licht',lv:1,ty:0,ph:0});
  for(let i=0;i<NE;i++)EM.push({on:0,p:null,ty:0,x0:0,y0:0,x1:0,y1:0,s:1,t:0,dur:1,acc:0,f:0});
  let evHead=0,evN=0,nP=0,nS=0,nE=0;
  const ST={emitted:0,dropEv:0,dropEm:0,dropP:0,dropS:0,peakP:0,peakS:0,peakE:0,started:0};
  /* Eigener Zufall (xorshift32): verbraucht nie den Spiel-Zufall */
  let seed=0x2f6b3a91;
  const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
  const qual=()=>typeof GQ==='number'?Math.max(0,Math.min(2,GQ|0)):0;
  /* Glyphen als kleine Pixelbilder (9×9), je Element einmal vorgezeichnet; '#' hell, '+' mittel */
  const GLY={
    flame:  ['....#....','...##+...','..#++#...','..#+#+#..','.#++#++#.','.#+###+#.','.#+#+#+#.','..#+++#..','...###...'],
    wave:   ['.........','..##.....','.#++#..#.','#+..+##+.','#.....+#.','.##.....#','#++#..##.','+..+##+..','.........'],
    leaf:   ['......##.','....##+#.','...#++#..','..#+#+#..','.#+#++#..','.#+++#...','#+##.....','#........','.........'],
    bolt:   ['.....##..','....#+#..','...#+#...','..#+####.','.####+#..','...#+#...','..#+#....','..##.....','.#.......'],
    sun:    ['....#....','.#..#..#.','..#+++#..','..+###+..','##+###+##','..+###+..','..#+++#..','.#..#..#.','....#....'],
    eye:    ['.........','..#####..','.#+++++#.','#++###++#','#+#.#.#+#','#++###++#','.#+++++#.','..#####..','.........'],
    crystal:['....#....','...#+#...','..#+#+#..','.#+.#.+#.','#+..#..+#','.#+.#.+#.','..#+#+#..','...#+#...','....#....'],
    rune:   ['#########','#+.....+#','#.#...#.#','#..#.#..#','#...#...#','#..#.#..#','#.#...#.#','#+.....+#','#########'],
    clock:  ['..#####..','.#+...+#.','#+..#..+#','#...#...#','#...###.#','#.......#','#+.....+#','.#+...+#.','..#####..'],
    star:   ['....#....','....#....','...#+#...','####+####','.#+++++#.','..#+#+#..','.#+#.#+#.','.#.....#.','#.......#'],
    spore:  ['..#...#..','.#+#.#+#.','..#.#.#..','...#+#...','.#+###+#.','...#+#...','..#.#.#..','.#+#.#+#.','..#...#..']};
  const VGLY=new Map();
  function glyphOf(el){let cv=VGLY.get(el);if(cv)return cv;
    if(typeof document==='undefined')return null;const E=VFXD.EL[el]||VFXD.EL.licht,G=GLY[E.glyph]||GLY.star;
    cv=document.createElement('canvas');cv.width=cv.height=11;const g=cv.getContext('2d');
    for(let y=0;y<9;y++)for(let x=0;x<9;x++){const ch=G[y][x];if(ch==='.')continue;g.fillStyle=E.pal[0];g.fillRect(x,y,3,3)}
    for(let y=0;y<9;y++)for(let x=0;x<9;x++){const ch=G[y][x];if(ch==='.')continue;g.fillStyle=ch==='#'?E.pal[3]:E.pal[2];g.fillRect(x+1,y+1,1,1)}
    VGLY.set(el,cv);return cv}
  /* Kampflogik → Ereignis (keine Rechnung, kein Zufall, keine neuen Objekte) */
  function emit(type,el,lv,src,tgt){const ti=TIX[type];if(ti===undefined)return false;
    const s=EV[evHead];if(s.on)ST.dropEv++;s.on=1;s.t=ti;s.el=VFXD.EL[el]?el:'licht';s.lv=lv|0;s.src=src||null;s.tgt=tgt||null;
    evHead=(evHead+1)%NEV;if(evN<NEV)evN++;ST.emitted++;return true}
  function reset(){for(let i=0;i<NEV;i++){EV[i].on=0;EV[i].src=EV[i].tgt=null}for(let i=0;i<NE;i++){EM[i].on=0;EM[i].p=null}evHead=evN=nP=nS=nE=0;
    for(const k of VFXD.ELK)glyphOf(k)}
  /* Position einer Einheit (Helden links, Gegner rechts); ohne Spielfunktionen (Test) gelten u.x/u.y */
  let PXo=0,PYo=0,PSo=1;
  function posOf(u){PXo=0;PYo=0;PSo=1;if(!u)return false;
    if(u.at){PXo=u.at[0];PYo=u.at[1];PSo=u.at[2]||1;return true}
    if(u.isHero&&typeof heroPos==='function'){const q=heroPos(u);PXo=q.x;PYo=q.y;PSo=q.s}
    else if(!u.isHero&&typeof foePos==='function'){const q=foePos(u);PXo=q.x;PYo=q.y;PSo=q.s}
    else{PXo=u.x||0;PYo=u.y||0;PSo=u.s||1}return true}

  /* ===== BILD-SCHLEIFE: ab hier keine neuen Objekte, keine Pfeilfunktionen, kein push/filter/map ===== */
  function startEmitters(){const cap=B.emitters[qual()];
    while(evN>0){const i=(evHead-evN+NEV)%NEV,s=EV[i];evN--;if(!s.on)continue;s.on=0;
      if(nE>=cap){ST.dropEm++;s.src=s.tgt=null;continue}
      const p=VFXD.plan(s.t===T_DMG?'dmg':s.t===T_HEAL?'heal':s.t===T_DEB?'debuff':'shield',s.el,s.lv);
      const e=EM[nE];
      if(!posOf(s.tgt||s.src)){s.src=s.tgt=null;continue}
      e.x1=PXo;e.y1=PYo;e.s=PSo;
      if(s.src&&s.src!==s.tgt&&posOf(s.src)){e.x0=PXo;e.y0=PYo}else{e.x0=e.x1;e.y0=e.y1}
      e.on=1;e.p=p;e.ty=s.t;e.t=0;e.dur=p.life+(p.second?.3:0)+(p.crown?.15:0);e.acc=0;e.f=0;nE++;ST.started++;
      s.src=s.tgt=null}
    if(nE>ST.peakE)ST.peakE=nE}
  function addP(x,y,vx,vy,L,p,ci,s){const cap=B.pool[qual()];if(nP>=cap){ST.dropP++;return}
    const q=PP[nP++];q.x=x;q.y=y;q.vx=vx;q.vy=vy;q.l=L;q.L=L;q.c=ci;q.sz=Math.max(2,Math.min(7,Math.round(p.pxSize*(.75+s*.4))));
    q.mv=MV[p.mv]|0;q.px=PX[p.px]|0;q.g=p.grav;q.ph=rnd()*6.283;q.ox=x;q.oy=y;q.pal=p.pal;if(nP>ST.peakP)ST.peakP=nP}
  function addS(k,x,y,s,d,r0,r1,n,p,ty){const cap=B.shapes[qual()];if(nS>=cap){ST.dropS++;return}
    const o=SH[nS++];o.k=k;o.x=x;o.y=y;o.s=s;o.t=0;o.d=d;o.r0=r0;o.r1=r1;o.n=n;o.pal=p.pal;o.el=p.el;o.lv=p.lvl;o.ty=ty;o.ph=rnd()*6.283;if(nS>ST.peakS)ST.peakS=nS}
  /* Ein Ablauf-Schritt je Quelle: Phasen nach Anteil der Laufzeit */
  const F_IMP=1,F_GLY=2,F_SEC=4,F_CRW=8,F_RNG=16;
  function runEmitter(e,dt){const p=e.p,s=e.s,q=qual(),N=VFXD.countFor(p,q),u=e.t/e.dur,hy=e.y1-46*s;
    if(e.ty===T_DMG){
      if(u<.3){e.acc+=N*.45/(.3*e.dur)*dt;while(e.acc>=1){e.acc--;const k=rnd()*.9,x=e.x0+(e.x1-e.x0)*k,y=e.y0-40*s+(hy-(e.y0-40*s))*k,a=Math.atan2(hy-y,e.x1-x),v=220+rnd()*160;
        addP(x+(rnd()-.5)*18*s,y+(rnd()-.5)*18*s,Math.cos(a)*v,Math.sin(a)*v,.25+rnd()*.25,p,1+((rnd()*3)|0),s)}}
      if(u>=.3&&!(e.f&F_IMP)){e.f|=F_IMP;for(let r=0;r<p.rings;r++)addS(S_WAVE,e.x1,hy,s,.38+r*.1,6,(46+r*18)*s,12+p.lvl*4,p,e.ty);
        const n=Math.round((N*.55+p.shards)*VFXD.BUDGET.qMul[q]);for(let i=0;i<n;i++){const a=rnd()*6.283,v=90+rnd()*(150+p.lvl*30);addP(e.x1,hy,Math.cos(a)*v,Math.sin(a)*v-60,.35+rnd()*.35,p,(rnd()*4)|0,s)}
        if(p.glyphN)addS(S_GLYPH,e.x1,hy-30*s,s*(1+.25*(p.glyphN-1)),.5,0,0,0,p,e.ty)}
      if(p.second&&u>=.62&&!(e.f&F_SEC)){e.f|=F_SEC;addS(S_WAVE,e.x1,hy,s*1.2,.42,10,70*s,16+p.lvl*4,p,e.ty);for(let i=0;i<Math.round(p.shards*.6);i++){const a=rnd()*6.283,v=80+rnd()*120;addP(e.x1,hy,Math.cos(a)*v,Math.sin(a)*v-40,.4,p,3,s)}}
      if(p.crown&&u>=.72&&!(e.f&F_CRW)){e.f|=F_CRW;addS(S_CROWN,e.x1,hy,s,.55,0,90*s,8,p,e.ty)}}
    else if(e.ty===T_HEAL){
      if(!(e.f&F_RNG)){e.f|=F_RNG;for(let r=0;r<p.rings;r++)addS(S_PULSE,e.x1,e.y1,s,.55+r*.12,8*s,(40+r*14)*s,10+p.lvl*3,p,e.ty)}
      if(u<.7){e.acc+=N/(.7*e.dur)*dt;while(e.acc>=1){e.acc--;addP(e.x1+(rnd()-.5)*44*s,e.y1-rnd()*16*s,(rnd()-.5)*20,-40-rnd()*60,.6+rnd()*.5,p,1+((rnd()*3)|0),s)}}
      if(p.glyphN&&u>=.12&&!(e.f&F_GLY)){e.f|=F_GLY;addS(S_GLYPH,e.x1,e.y1-104*s,s*(.9+.2*(p.glyphN-1)),.7,0,0,0,p,e.ty)}
      if(p.second&&u>=.5&&!(e.f&F_SEC)){e.f|=F_SEC;addS(S_PULSE,e.x1,e.y1,s*1.15,.6,10*s,60*s,14+p.lvl*3,p,e.ty)}
      if(p.crown&&u>=.3&&!(e.f&F_CRW)){e.f|=F_CRW;addS(S_CROWN,e.x1,e.y1-118*s,s,.8,0,24*s,10,p,e.ty)}}
    else if(e.ty===T_SHD){
      if(!(e.f&F_RNG)){e.f|=F_RNG;for(let r=0;r<Math.min(2,p.rings);r++)addS(S_FRAME,e.x1,e.y1-50*s,s*(1-r*.14),e.dur,0,0,0,p,e.ty)}
      if(u>=.15&&u<.8){e.acc+=N*.8/(.65*e.dur)*dt;while(e.acc>=1){e.acc--;const a=rnd()*6.283,R=(52+rnd()*14)*s,x=e.x1+Math.cos(a)*R,y=e.y1-50*s+Math.sin(a)*R*1.25;
        addP(x,y,(e.x1-x)*2.4,(e.y1-50*s-y)*2.4,.32+rnd()*.15,p,2+((rnd()*2)|0),s)}}
      if(p.glyphN&&!(e.f&F_GLY)){e.f|=F_GLY;addS(S_GLYPH,e.x1,e.y1-112*s,s*.8,e.dur*.9,0,0,0,p,e.ty)}
      if(p.second&&u>=.55&&!(e.f&F_SEC)){e.f|=F_SEC;addS(S_FRAME,e.x1,e.y1-50*s,s*1.12,.35,1,0,0,p,e.ty)}
      if(p.crown&&!(e.f&F_CRW)){e.f|=F_CRW;addS(S_CROWN,e.x1,e.y1-50*s,s,e.dur,0,64*s,4,p,e.ty)}}
    else{ /* Schwächung */
      if(!(e.f&F_GLY)){e.f|=F_GLY;addS(S_GLYPH,e.x1,hy-56*s,s*(.9+.2*Math.max(0,p.glyphN-1)),e.dur,0,0,0,p,e.ty);for(let r=0;r<p.rings;r++)addS(S_PULSE,e.x1,hy-56*s,s*.6,.5+r*.15,4*s,(22+r*8)*s,8+p.lvl*2,p,e.ty)}
      if(u>=.1&&u<.8){e.acc+=N/(.7*e.dur)*dt;while(e.acc>=1){e.acc--;addP(e.x1+(rnd()-.5)*50*s,hy-30*s+(rnd()-.5)*20*s,(rnd()-.5)*16,30+rnd()*50,.5+rnd()*.4,p,(rnd()*3)|0,s)}}
      if(p.second&&u>=.5&&!(e.f&F_SEC)){e.f|=F_SEC;addS(S_PULSE,e.x1,hy-56*s,s*.7,.5,4*s,34*s,12+p.lvl*2,p,e.ty)}
      if(p.crown&&u>=.2&&!(e.f&F_CRW)){e.f|=F_CRW;addS(S_CROWN,e.x1,hy-10*s,s,.7,0,40*s,6,p,e.ty)}}}
  function step(dt){if(!(dt>0))return;if(dt>.1)dt=.1;startEmitters();
    for(let i=0;i<nE;i++){const e=EM[i];e.t+=dt;runEmitter(e,dt);if(e.t>=e.dur){e.on=0;e.p=null;const z=EM[nE-1];EM[nE-1]=e;EM[i]=z;nE--;i--}}
    for(let i=0;i<nP;i++){const q=PP[i];q.l-=dt;if(q.l<=0){PP[i]=PP[nP-1];PP[nP-1]=q;nP--;i--;continue}
      const age=q.L-q.l;let vx=q.vx,vy=q.vy;
      switch(q.mv){case 0:vy-=70*dt;q.x+=Math.sin(q.ph+age*22)*22*dt;break;
        case 1:q.x+=Math.sin(q.ph+age*8)*44*dt;break;
        case 2:vx+=Math.sin(q.ph+age*3)*40*dt;vx*=1-dt*.8;vy*=1-dt*.8;break;
        case 3:q.x+=((((age*14)|0)&1)?1:-1)*90*dt;break;
        case 4:break;
        case 5:{const c=Math.cos(4*dt),s=Math.sin(4*dt),nx=vx*c-vy*s;vy=vx*s+vy*c;vx=nx;break}
        case 6:vy+=240*dt;vx*=1-dt*1.2;break;
        case 7:vy+=380*dt;break;
        case 8:{const c=Math.cos(7*dt),s=Math.sin(7*dt),nx=vx*c-vy*s;vy=vx*s+vy*c;vx=nx;vx*=1-dt*.6;vy*=1-dt*.6;break}
        case 9:{const c=Math.cos(3*dt),s=Math.sin(3*dt),nx=(vx*c-vy*s)*(1+dt*.6);vy=(vx*s+vy*c)*(1+dt*.6);vx=nx;break}
        case 10:vy-=40*dt;q.x+=Math.sin(q.ph+age*6)*26*dt;vx*=1-dt*1.5;break}
      vy+=q.g*110*dt;vx*=1-dt*1.1;vy*=1-dt*.4;q.vx=vx;q.vy=vy;q.x+=vx*dt;q.y+=vy*dt}
    for(let i=0;i<nS;i++){const o=SH[i];o.t+=dt;if(o.t>=o.d){SH[i]=SH[nS-1];SH[nS-1]=o;nS--;i--}}}
  /* Zeichnen: nur fillRect/drawImage, Farben stehen fertig in der Palette */
  function drawP(c){for(let i=0;i<nP;i++){const q=PP[i],u=q.l/q.L,age=q.L-q.l,al=Math.min(1,age/.06)*Math.min(1,u/.4);if(al<=.02)continue;
      const x=q.x|0,y=q.y|0,z=q.sz,P=q.pal;c.globalAlpha=al;c.fillStyle=P[q.c];
      switch(q.px){case 0:c.fillRect(x,y,z,z);c.fillStyle=P[3];c.fillRect(x+(z>>1),y-z,Math.max(1,z>>1),Math.max(1,z>>1));break;
        case 1:c.fillRect(x,y,z,z+(z>>1)+1);c.fillStyle=P[3];c.fillRect(x,y,1,1);break;
        case 2:c.fillRect(x,y,z,z);c.fillRect(x+z,y-z,z,z);c.fillStyle=P[0];c.fillRect(x+z-1,y,1,1);break;
        case 3:if((((age*20)|0)&1)===0)c.fillRect(x-z,y,z*3,Math.max(1,z>>1));else c.fillRect(x,y-z,Math.max(1,z>>1),z*3);break;
        case 4:c.fillRect(x,y,z,z);break;
        case 5:c.globalAlpha=al*.65;c.fillRect(x,y,z,z);c.globalAlpha=al*.3;c.fillRect((x-q.vx*.03)|0,(y-q.vy*.03)|0,z,z);break;
        case 6:c.fillRect(x-z,y,z*3,Math.max(1,z>>1));c.fillRect(x,y-z,Math.max(1,z>>1),z*3);break;
        case 7:c.fillRect(x,y,z+1,z+1);c.fillStyle=P[3];c.fillRect(x,y,Math.max(1,z>>1),1);break;
        case 8:c.fillRect(x,y,z,z);c.fillStyle=P[3];c.fillRect(x+z+1,y+(z>>1),1,1);break;
        case 9:c.fillRect(x-z,y,z*3,1);c.fillRect(x,y-z,1,z*3);c.fillRect(x,y,z,z);break;
        case 10:{const w=Math.max(1,z>>1);c.fillRect(x,y,z+2,w);c.fillRect(x,y+z+2-w,z+2,w);c.fillRect(x,y,w,z+2);c.fillRect(x+z+2-w,y,w,z+2);break}}}}
  function ringPx(c,x,y,r,ry,n,sz,rot){for(let i=0;i<n;i++){const a=rot+i*6.283/n;c.fillRect((x+Math.cos(a)*r-sz*.5)|0,(y+Math.sin(a)*r*ry-sz*.5)|0,sz,sz)}}
  function drawS(c){for(let i=0;i<nS;i++){const o=SH[i],k=o.t/o.d,P=o.pal,sz=Math.max(2,Math.round(2+o.lv*.5));
      if(o.k===S_WAVE){const r=o.r0+(o.r1-o.r0)*(1-Math.pow(1-k,2));c.globalAlpha=Math.max(0,1-k);c.fillStyle=P[2];ringPx(c,o.x,o.y,r,.62,o.n,sz,o.ph);c.fillStyle=P[3];ringPx(c,o.x,o.y,r*.82,.62,o.n>>1,sz-1,o.ph+.2)}
      else if(o.k===S_PULSE){const r=o.r0+(o.r1-o.r0)*k;c.globalAlpha=Math.max(0,.85*(1-k));c.fillStyle=P[3];ringPx(c,o.x,o.y,r,o.ty===T_HEAL?.4:1,o.n,sz,o.ph+k*1.5)}
      else if(o.k===S_GLYPH){const g=glyphOf(o.el);if(!g)continue;const pop=k<.15?.6+k/.15*.5:1.1-.1*Math.min(1,(k-.15)/.3),w=(30*o.s*pop)|0;
        c.globalAlpha=Math.max(0,Math.min(1,(1-k)*2.2))*(o.ty===T_DEB?.75+.25*Math.sin(o.t*12):1);c.imageSmoothingEnabled=false;c.drawImage(g,(o.x-w/2)|0,(o.y-w/2)|0,w,w);c.imageSmoothingEnabled=true}
      else if(o.k===S_FRAME){const w=(58*o.s)|0,h=(78*o.s)|0,x=(o.x-w/2)|0,y=(o.y-h/2)|0,t=Math.max(2,(3*o.s)|0),fl=o.r0?1-k:Math.min(1,k*6)*Math.min(1,(1-k)*3);
        c.globalAlpha=fl*(.7+.2*Math.sin(o.t*10));c.fillStyle=P[2];c.fillRect(x,y,w,t);c.fillRect(x,y+h-t,w,t);c.fillRect(x,y,t,h);c.fillRect(x+w-t,y,t,h);
        c.fillStyle=P[3];c.fillRect(x-t,y-t,t*3,t*3);c.fillRect(x+w-t*2,y-t,t*3,t*3);c.fillRect(x-t,y+h-t*2,t*3,t*3);c.fillRect(x+w-t*2,y+h-t*2,t*3,t*3);
        c.globalAlpha=fl*.14;c.fillStyle=P[1];c.fillRect(x+t,y+t,w-t*2,h-t*2)}
      else{c.globalAlpha=Math.max(0,1-k);c.fillStyle=P[3];
        if(o.ty===T_DMG){for(let j=0;j<o.n;j++){const a=o.ph+j*6.283/o.n,L=o.r1*Math.min(1,k*3);for(let d=8;d<L;d+=sz*2)c.fillRect((o.x+Math.cos(a)*d)|0,(o.y+Math.sin(a)*d*.7)|0,sz,sz)}}
        else if(o.ty===T_HEAL){c.fillStyle=P[2];ringPx(c,o.x,o.y,o.r1,.35,o.n+6,sz,o.ph+o.t*2);c.fillStyle=P[3];ringPx(c,o.x,o.y-3,o.r1*.7,.35,o.n,sz,-o.ph-o.t*2)}
        else if(o.ty===T_SHD){for(let j=0;j<o.n;j++){const a=o.ph+o.t*2.4+j*6.283/o.n,x=(o.x+Math.cos(a)*o.r1)|0,y=(o.y+Math.sin(a)*o.r1*1.2)|0;c.fillStyle=P[3];c.fillRect(x-sz,y-sz,sz*2+1,sz*2+1);c.fillStyle=P[1];c.fillRect(x-1,y-1,2,2)}}
        else{for(let j=0;j<o.n;j++){const x=(o.x-o.r1+j*o.r1*2/(o.n-1))|0,L=(o.r1*1.6*Math.min(1,k*2.5))|0;c.fillStyle=j&1?P[2]:P[1];for(let d=0;d<L;d+=sz*2)c.fillRect(x,(o.y-o.r1+d)|0,sz,sz)}}}}}
  function draw(c,dt){step(dt);if(!nP&&!nS)return;c.save();c.globalCompositeOperation='source-over';drawS(c);drawP(c);c.globalAlpha=1;c.restore()}
  /* ===== ENDE BILD-SCHLEIFE ===== */

  const stats=()=>({events:evN,emitters:nE,particles:nP,shapes:nS,cap:{pool:B.pool[qual()],shapes:B.shapes[qual()],emitters:B.emitters[qual()],events:NEV},
    poolLen:[PP.length,SH.length,EM.length,EV.length],...ST,glyphs:VGLY.size});
  const resetStats=()=>{for(const k in ST)ST[k]=0};
  return{emit,reset,step,draw,stats,resetStats,glyphOf,VGLY,_pools:{PP,SH,EM,EV}}})();
