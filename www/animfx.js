/* animfx.js – Kampf-Choreografie (Patch 0.28), rein Anzeige, kein Kampfwert.
   1) Animationszustände der Helden: Bereitschaft (Atmen), Ausholen, Angriff, Zauber, Rückstoß, Treffer-Blinken.
      Alle Verformungen laufen um den Fuß-Mittelpunkt (0,0) – die Füße bleiben auf dem Boden.
   2) Hit-Stop je Fähigkeitsstufe (Kunst < Meister < Ultra) mit Budget pro Fähigkeit.
   3) Fester Partikel-Pool (Funken, Ringe, Rauch, Trümmer) und eine Zeitleiste für Einschläge in Spielzeit.
   Keine Math.random und keine neuen Objekte im Bildlauf: feste Zahlenfolge, feste Puffer. */
const ANIM=(()=>{
  const F=Object.freeze;
  const CFG=F({
    px:3,
    idle:F({sway:1.1,swayHz:.7,breath:.022,breathHz:1.15}),
    windup:F({d:.16,back:7,squash:.08,lean:-.1,hold:1.2}),
    attack:F({d:.16,lunge:10,stretch:.09,lean:.14}),
    cast:F({d:.3,rise:8,stretch:.08}),
    recoil:F({d:.28,push:9,squash:.1,lean:.09}),
    flash:F({d:.14}),
    spark:F({min:20,max:380}),                       /* Gleichklang-Fenster in ms zwischen zwei Treffern */
    hs:F({hit:.035,crit:.09,art:.05,sig:.075,ms:.08,leg:.1,ult:.12,heal:0,buff:0}),   /* Hit-Stop in s je Treffer */
    hsBudget:F({art:.1,sig:.14,ms:.16,leg:.2,ult:.26}),                               /* Summe je Fähigkeit */
    hsMax:.12,
    shake:F({hit:0,crit:8,art:5,sig:7,ms:9,leg:11,ult:13}),            /* Bildschirmwackeln je Stufe */
    kick:F({hit:8,crit:16,art:11,sig:15,ms:18,leg:20,ult:24}),         /* Rückstoß des Gegners */
    foeFlash:F({hit:.12,crit:.15,art:.15,sig:.18,ms:.2,leg:.22,ult:.24}), /* weißes Blinken des Gegners (s) */
    cam:F({art:F([1.06,.4]),sig:F([1.18,.9]),ms:F([1.12,.6]),leg:F([1.18,1]),ult:F([1.15,.9])}),  /* Kamera: Zoom, Haltezeit */
    power:F({art:1,sig:1.1,ms:1.2,leg:1.3,ult:1.5}),                    /* Einschlag-Größe je Stufe */
    pool:F({n:320,gravity:260,lift:46}),
    later:F({n:24}),
    quality:F([1,.7,.4])                              /* Partikelmenge je Grafikstufe */
  });
  const S=F({idle:0,windup:1,attack:2,cast:3,recoil:4});
  const DUR=F([0,CFG.windup.d,CFG.attack.d,CFG.cast.d,CFG.recoil.d]);
  const FLT=F(['brightness(1.5)','brightness(2)','brightness(2.6)']);
  /* Farbtabellen je Art; Index = Wert 0..n */
  const PAL=F({
    bolt:F(['#ffffff','#e8f0ff','#9ecbff','#ffe46a','#5a7ad8']),
    meteor:F(['#fff2a0','#ffd23a','#ff9a2a','#ff5a1a','#6a2a1a']),
    dark:F(['#f0d8ff','#c070ff','#7a2ac0','#3a1060','#ff5ad0'])
  });
  const PN=F(['bolt','meteor','dark']);
  /* Einschlag-Vorlagen: Ringe, Funken, Rauch, Trümmer (Mengen vor Qualitätsfaktor) */
  const IMP=F({
    bolt:F({pal:0,rings:F([38,62]),sparks:22,speed:250,smoke:4,debris:8,d:.5}),
    meteor:F({pal:1,rings:F([68,104]),sparks:28,speed:280,smoke:12,debris:14,d:.8}),
    dark:F({pal:2,rings:F([58,88]),sparks:20,speed:220,smoke:14,debris:10,d:.75})
  });

  /* ---------- Zustände ---------- */
  const P={x:0,y:0,sx:1,sy:1,r:0,f:0};                /* gemeinsames Ergebnis, wird nur überschrieben */
  const of=u=>u.an||(u.an={s:0,t:0,f:0});
  function start(u,s){const a=of(u);a.s=s;a.t=0;if(s===S.recoil)a.f=CFG.flash.d}
  function step(u,dt){const a=u.an;if(!a)return;if(a.f>0)a.f-=dt;if(a.s===S.idle)return;a.t+=dt;
    if(a.s===S.windup){if(a.t>CFG.windup.hold)a.s=S.idle}else if(a.t>=DUR[a.s]){a.s=S.idle;a.t=0}}
  const sin=Math.sin,PI=Math.PI;
  function pose(u,time){const a=u.an||of(u),i=(u.i|0)*1.7;
    P.x=sin(time*CFG.idle.swayHz*6.283+i)*CFG.idle.sway;P.y=0;P.r=0;
    const br=sin(time*CFG.idle.breathHz*6.283+i)*CFG.idle.breath;P.sy=1+br;P.sx=1-br*.5;P.f=a.f>0?a.f/CFG.flash.d:0;
    const s=a.s;if(s===S.idle)return P;
    if(s===S.windup){const C=CFG.windup,k=Math.min(1,a.t/C.d),e=1-(1-k)*(1-k);P.x-=C.back*e;P.sy*=1-C.squash*e;P.sx*=1+C.squash*e*.6;P.r+=C.lean*e}
    else if(s===S.attack){const C=CFG.attack,k=Math.min(1,a.t/C.d),b=sin(k*PI);P.x+=C.lunge*b;P.sx*=1+C.stretch*b;P.sy*=1-C.stretch*.5*b;P.r+=C.lean*(1-k)}
    else if(s===S.cast){const C=CFG.cast,k=Math.min(1,a.t/C.d),b=sin(k*PI);P.y-=C.rise*b;P.sy*=1+C.stretch*b;P.sx*=1-C.stretch*.5*b}
    else if(s===S.recoil){const C=CFG.recoil,k=Math.min(1,a.t/C.d),m=(1-k)*(1-k);P.x-=C.push*m*(.6+.4*Math.cos(k*9.4));P.sy*=1-C.squash*m;P.sx*=1+C.squash*m;P.r-=C.lean*m}
    return P}
  /* auf die Zeichenfläche anwenden; sc = Figurengröße */
  function apply(c,u,time,sc,dq){pose(u,time);if(dq)c.translate(Math.round(P.x*sc*dq)/dq,Math.round(P.y*sc*dq)/dq);else c.translate(P.x*sc,P.y*sc);if(P.r)c.rotate(P.r);c.scale(P.sx,P.sy)}
  const flash=u=>u.an&&u.an.f>0?u.an.f:0;
  const flt=u=>{const k=flash(u);return k>0?FLT[Math.min(2,(k*3)|0)]:null};

  /* ---------- Hit-Stop ---------- */
  let spent=0;
  const begin=()=>{spent=0};
  function hit(kind,crit){let v=kind&&CFG.hs[kind]!==undefined?CFG.hs[kind]:CFG.hs.hit;if(crit&&v<CFG.hs.crit)v=CFG.hs.crit;
    const b=CFG.hsBudget[kind];if(b!==undefined){v=Math.min(v,Math.max(0,b-spent));spent+=v}
    return Math.min(v,CFG.hsMax)}
  const pick=(T,kind,crit)=>{let v=kind&&T[kind]!==undefined?T[kind]:T.hit;if(crit&&T.crit>v)v=T.crit;return v};
  const shake=(kind,crit)=>pick(CFG.shake,kind,crit),kick=(kind,crit)=>pick(CFG.kick,kind,crit),foeFlash=(kind,crit)=>pick(CFG.foeFlash,kind,crit);
  const cam=kind=>CFG.cam[kind]||CFG.cam.art,power=kind=>CFG.power[kind]||1;
  const spark=ms=>ms>CFG.spark.min&&ms<CFG.spark.max;

  /* ---------- Partikel-Pool ---------- */
  const N=CFG.pool.n,PX=new Float32Array(N),PY=new Float32Array(N),VX=new Float32Array(N),VY=new Float32Array(N),LF=new Float32Array(N),DU=new Float32Array(N),SZ=new Float32Array(N),
    PC=new Uint8Array(N),PK=new Uint8Array(N),PP=new Uint8Array(N);
  let head=0,live=0,peak=0;
  function emit(k,pp,ci,x,y,vx,vy,d,sz){const i=head;head=(head+1)%N;if(LF[i]<=0)live++;
    PK[i]=k;PP[i]=pp;PC[i]=ci;PX[i]=x;PY[i]=y;VX[i]=vx;VY[i]=vy;LF[i]=d;DU[i]=d;SZ[i]=sz;if(live>peak)peak=live}
  const q=()=>CFG.quality[typeof GQ!=='undefined'?GQ|0:0]||1;
  let seed=1234567;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};   /* feste Zahlenfolge statt Math.random */
  function impact(kind,x,y,gy,s,pw){const T=IMP[kind];if(!T)return;pw=pw>0?pw:1;const k=q()*pw,pp=T.pal;
    for(let i=0;i<T.rings.length;i++)emit(1,pp,i?2:1,x,gy,0,0,T.d*(1+i*.25),T.rings[i]*s*(.7+.3*pw));
    const ns=Math.round(T.sparks*k);for(let i=0;i<ns;i++){const a=R()*6.283,v=T.speed*(.4+R()*.8);emit(0,pp,(R()*3)|0,x,y,Math.cos(a)*v*s,Math.sin(a)*v*.7*s-40,T.d*(.5+R()*.6),CFG.px)}
    const nd=Math.round(T.debris*k);for(let i=0;i<nd;i++){const a=-1.57+(R()-.5)*2.2,v=T.speed*(.5+R()*.7);emit(3,pp,2+((R()*2)|0),x,gy,Math.cos(a)*v*s*.8,Math.sin(a)*v*s,T.d*(.9+R()*.6),CFG.px*(1+((R()*2)|0)))}
    if(k>.5*pw){const nm=Math.round(T.smoke*k);for(let i=0;i<nm;i++)emit(2,pp,3,x+(R()-.5)*30*s,gy-4*s,(R()-.5)*30,-CFG.pool.lift*(.5+R()),T.d*1.4,CFG.px*3)}
    return true}
  /* Zeitleiste in Spielzeit: Einschlag nach 'delay' Sekunden, hält bei Hit-Stop mit an */
  const LN=CFG.later.n,LD=new Float32Array(LN),LX=new Float32Array(LN),LY=new Float32Array(LN),LG=new Float32Array(LN),LS=new Float32Array(LN),LP=new Float32Array(LN),LK=new Uint8Array(LN);
  const KN=F(['bolt','meteor','dark']);let lc=0;
  function later(delay,kind,x,y,gy,s,pw){const ki=KN.indexOf(kind);if(ki<0||lc>=LN)return false;
    for(let i=0;i<LN;i++)if(!LK[i]){LK[i]=ki+1;LD[i]=delay;LX[i]=x;LY[i]=y;LG[i]=gy;LS[i]=s;LP[i]=pw>0?pw:1;lc++;return true}return false}
  function clear(){LF.fill(0);LK.fill(0);live=0;lc=0;head=0}
  /* Schritt + Zeichnen in einem Durchlauf; dt = Kampfzeit (steht bei Hit-Stop still) */
  function frame(c,dt){
    if(lc>0)for(let i=0;i<LN;i++)if(LK[i]){LD[i]-=dt;if(LD[i]<=0){const k=LK[i]-1;LK[i]=0;lc--;impact(KN[k],LX[i],LY[i],LG[i],LS[i],LP[i])}}
    if(live<=0)return;
    const g=CFG.pool.gravity;
    for(let i=0;i<N;i++){if(LF[i]<=0)continue;LF[i]-=dt;if(LF[i]<=0){live--;continue}
      const k=PK[i];if(k===1)continue;PX[i]+=VX[i]*dt;PY[i]+=VY[i]*dt;if(k===0||k===3)VY[i]+=g*dt;else VX[i]*=1-dt*1.5}
    const px=CFG.px;c.save();
    for(let pass=0;pass<2;pass++){c.globalCompositeOperation=pass?'lighter':'source-over';
      for(let i=0;i<N;i++){if(LF[i]<=0)continue;const k=PK[i],add=k===0||k===1;if(add!==!!pass)continue;
        const u=1-LF[i]/DU[i],col=PAL[PN[PP[i]]][PC[i]];
        if(k===1){c.globalAlpha=(1-u)*.8;c.strokeStyle=col;c.lineWidth=px;const r=SZ[i]*(1-(1-u)*(1-u));c.beginPath();c.ellipse(PX[i],PY[i],r,r*.32,0,0,6.283);c.stroke();continue}
        const sz=Math.max(px,Math.round(SZ[i]*(k===2?1+u*1.2:1-.5*u)/px)*px);
        c.globalAlpha=k===2?.45*(1-u):1-u*u;c.fillStyle=col;c.fillRect(Math.round(PX[i]/px)*px,Math.round(PY[i]/px)*px,sz,sz)}}
    c.restore();c.globalAlpha=1}
  const stats=()=>({n:N,live,peak,later:lc,laterMax:LN});
  return{CFG,S,start,step,pose,apply,flash,flt,begin,hit,shake,kick,foeFlash,cam,power,spark,impact,later,frame,clear,stats,state:u=>u.an?u.an.s:0,
    reset(){spent=0;peak=0;seed=1234567;clear()}}
})();
