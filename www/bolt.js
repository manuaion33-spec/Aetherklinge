/* bolt.js – organische Blitze (Patch 0.30), rein Anzeige, kein Kampfwert.
   Ein Blitz = Hauptkanal (Mittelpunkt-Verschiebung, jede Teilung kleiner) + Seitenäste (Forks) + Zweitäste, gespeichert als Strecken in festen Puffern.
   Flackern: mehrere Wiederentladungen kurz hintereinander, jede variiert den Pfad (Mischung mit dem vorigen), danach Restglühen.
   Zeichnen: Leuchthof (additiv), Farbhülle, heller Kern; Äste dünner. Kein Zufallsgenerator des Browsers, keine neuen Objekte im Bildlauf:
   feste Zahlenfolge je Keim, Float32Array-Puffer, wiederverwendete Zwischenfelder. Slot 0 ist der Sofort-Slot (erzeugen, zeichnen, fertig). */
const BOLT=(()=>{
  const F=Object.freeze;
  const CFG=F({
    slots:24,maxSeg:112,mainLev:5,jit:.2,maxFork:6,forkLev:3,subP:.4,subLev:2,
    fork:F({lenMin:.2,lenMax:.42,ang:.5,down:.25}),
    strike:F({n:3,gap:.05,hold:.035,mix:.5}),         /* Wiederentladungen: Anzahl, Abstand, Leuchtdauer, Pfad-Mischung */
    glowDecay:3.2,                                    /* Restglühen: Zerfall je Sekunde */
    width:F({glow:7,mid:3.6,core:1.7}),lv:F([1,.62,.4]),alpha:F({glow:.4,mid:.9,core:1}),
    arc:F({n:F([4,3,0]),L:60,R:60,T:125,low:3,top:.06,ground:F([30,60])})   /* Entladungen um die ganze Figur: Anzahl je Grafikstufe; L/R/T = Ausdehnung links, rechts, oben vom Fußpunkt (Ersatzmaß, wenn die gemessene Box fehlt), low = Abstand über dem Bodenkreis, top = Zugabe über dem höchsten Punkt (Anteil von T) */
  });
  /* Blitzfarben: [Leuchthof, Hülle, Kern-Vorschlag]. red = Stufe 14; orange…obsidian = Stufe 15–20 (obsidian = schwarze Blitze: heller Violett-Hof additiv als Leuchtkante, Hülle und Kern fast schwarz, normal überdeckt) (tiers.js TIER_ARMOR.bp) */
  const PAL=F({red:F(['#ff2a36','#ff7a80','#ffe0e2']),orange:F(['#ff7a1a','#ffb066','#fff0dc']),mint:F(['#1affb4','#7affd8','#e2fff6']),
    gold:F(['#ffc61a','#ffe27a','#fffbe0']),rose:F(['#ff4ad0','#ff9ae8','#ffe6f8']),azure:F(['#4a8cff','#9ac4ff','#e6f0ff']),obsidian:F(['#b98cff','#07030c','#000000'])});
  const NS=CFG.maxSeg,N0=1<<CFG.mainLev,NF=1<<CFG.forkLev,NU=1<<CFG.subLev,SL=CFG.slots+1;
  const SX=new Float32Array(SL*NS),SY=new Float32Array(SL*NS),EX=new Float32Array(SL*NS),EY=new Float32Array(SL*NS);
  const C0=new Uint16Array(SL),C1=new Uint16Array(SL),C2=new Uint16Array(SL),KS=new Int8Array(SL),SD=new Uint32Array(SL),PA=new Float32Array(SL*4);
  const MX=new Float32Array(SL*(N0+1)),MY=new Float32Array(SL*(N0+1));
  const TX=new Float32Array(N0+1),TY=new Float32Array(N0+1),UX=new Float32Array(NF+1),UY=new Float32Array(NF+1),VX=new Float32Array(NU+1),VY=new Float32Array(NU+1);
  const QX=new Float32Array(8),QY=new Float32Array(8),QDX=new Float32Array(8),QDY=new Float32Array(8),QL=new Float32Array(8);
  let sd=1,cnt=0,base=0,hasBox=false,bx0=0,by0=0,bx1=0,by1=0,head=0;
  const OUT={x:0,y:0};
  /* feste Zahlenfolge (xorshift32) */
  const rnd=()=>{sd^=sd<<13;sd>>>=0;sd^=sd>>>17;sd^=sd<<5;sd>>>=0;return sd/4294967296};
  /* reiner Zufall aus Keim und Zähler, ohne Zustand */
  const rand=(seed,k)=>{let h=(seed^Math.imul(k+1,2654435761))>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;h=Math.imul(h,3266489917)>>>0;h^=h>>>16;return(h>>>0)/4294967296};
  const clampX=x=>hasBox?(x<bx0?bx0:x>bx1?bx1:x):x,clampY=y=>hasBox?(y<by0?by0:y>by1?by1:y):y;
  const push=(a,b,c,d)=>{if(cnt>=NS)return;const i=base+cnt++;SX[i]=clampX(a);SY[i]=clampY(b);EX[i]=clampX(c);EY[i]=clampY(d)};
  /* Mittelpunkt-Verschiebung zwischen zwei Punkten in Puffer X/Y (Länge 2^lev+1), jede Teilung mit halber Streuung */
  function disp(X,Y,x0,y0,x1,y1,lev,jit){const n=1<<lev;X[0]=x0;Y[0]=y0;X[n]=x1;Y[n]=y1;
    for(let s=n>>1;s>=1;s>>=1)for(let i=s;i<n;i+=2*s){const ax=X[i-s],ay=Y[i-s],bx=X[i+s],by=Y[i+s],dx=bx-ax,dy=by-ay,L=Math.sqrt(dx*dx+dy*dy)||1,o=(rnd()-.5)*2*L*jit;
      X[i]=(ax+bx)/2-dy/L*o;Y[i]=(ay+by)/2+dx/L*o}}
  /* Blitz erzeugen: slot, Start, Ziel, Keim, mix (1 = neu, <1 = mit dem alten Hauptkanal mischen), optionaler Kasten (bx1>bx0) */
  function gen(slot,x0,y0,x1,y1,seed,mix,a0,b0,a1,b1){
    sd=(seed>>>0)||1;rnd();rnd();base=slot*NS;cnt=0;hasBox=a1>a0;if(hasBox){bx0=a0;by0=b0;bx1=a1;by1=b1}
    const o=slot*4;PA[o]=x0;PA[o+1]=y0;PA[o+2]=x1;PA[o+3]=y1;SD[slot]=seed>>>0;
    disp(TX,TY,x0,y0,x1,y1,CFG.mainLev,CFG.jit);
    const m=mix>0&&mix<1?mix:1,mo=slot*(N0+1);
    if(m<1)for(let i=1;i<N0;i++){TX[i]=MX[mo+i]*(1-m)+TX[i]*m;TY[i]=MY[mo+i]*(1-m)+TY[i]*m}
    for(let i=0;i<=N0;i++){MX[mo+i]=TX[i];MY[mo+i]=TY[i]}
    for(let i=0;i<N0;i++)push(TX[i],TY[i],TX[i+1],TY[i+1]);
    C0[slot]=cnt;
    const dx=x1-x0,dy=y1-y0,L=Math.sqrt(dx*dx+dy*dy)||1,ux=dx/L,uy=dy/L,nf=2+((rnd()*(CFG.maxFork-1))|0);let nq=0;
    for(let k=0;k<nf;k++){const i=2+((rnd()*(N0-4))|0),sx=TX[i],sy=TY[i],sg=rnd()<.5?-1:1,a=sg*CFG.fork.ang*(.5+rnd()),ca=Math.cos(a),sa=Math.sin(a);
      let fx=ux*ca-uy*sa,fy=ux*sa+uy*ca+CFG.fork.down;const fl=Math.sqrt(fx*fx+fy*fy)||1;fx/=fl;fy/=fl;
      const len=L*(1-i/N0)*(CFG.fork.lenMin+(CFG.fork.lenMax-CFG.fork.lenMin)*rnd());
      disp(UX,UY,sx,sy,sx+fx*len,sy+fy*len,CFG.forkLev,CFG.jit*1.1);
      for(let j=0;j<NF;j++)push(UX[j],UY[j],UX[j+1],UY[j+1]);
      if(nq<8&&rnd()<CFG.subP){const j=NF>>1;QX[nq]=UX[j];QY[nq]=UY[j];QDX[nq]=-fy*sg;QDY[nq]=fx*sg;QL[nq]=len*.45;nq++}}
    C1[slot]=cnt;
    for(let q=0;q<nq;q++){const sx=QX[q],sy=QY[q];disp(VX,VY,sx,sy,sx+QDX[q]*QL[q],sy+QDY[q]*QL[q]+QL[q]*.3,CFG.subLev,CFG.jit*1.2);for(let j=0;j<NU;j++)push(VX[j],VY[j],VX[j+1],VY[j+1])}
    C2[slot]=cnt;KS[slot]=0;hasBox=false;return cnt}
  /* Platz im Ring vergeben (1..slots); überschreibt den ältesten */
  const alloc=()=>{head=head%CFG.slots+1;KS[head]=0;return head};
  /* Punkt im ganzen Figurenumriss: relativ zum Fuß-Mittelpunkt (hx,hy), Figurgröße hs, Ausdehnung l/r/t (gemessene Box, sonst Ersatzmaß); u,v in 0..1.
     v=0 am Bodenkreis, v=1 über Kopf, Helm, Hörnern und Waffe; u von links (Waffe, Flügel) nach rechts. Nichts wird auf Halshöhe abgeschnitten. */
  function bodyPoint(hx,hy,hs,u,v,l,r,t){const A=CFG.arc,L=l>0?l:A.L,R=r>0?r:A.R,T=(t>0?t:A.T)*(1+A.top);OUT.x=hx+(-L+(L+R)*u)*hs;OUT.y=hy-(A.low+(T-A.low)*v)*hs;return OUT}
  /* Hilfsfunktionen für die Zeichnung */
  const snap=(v,s)=>s>0?Math.round(v/s)*s:v;
  function strokeRange(c,a,b,sn){c.beginPath();for(let i=a;i<b;i++){c.moveTo(snap(SX[i],sn),snap(SY[i],sn));c.lineTo(snap(EX[i],sn),snap(EY[i],sn))}c.stroke()}
  /* Zeichnen: Farben (Hof, Hülle, Kern), Helligkeit des Kerns (core) und des Restglühens (glow) 0..1, Breite wk, Raster sn (0 = keins) */
  function draw(c,slot,gc,mc,cc,core,glow,wk,sn){
    if(core<=.01&&glow<=.01)return;const o=slot*NS,e0=o+C0[slot],e1=o+C1[slot],e2=o+C2[slot],lo=typeof GQ!=='undefined'&&GQ>=2,W=CFG.width,A=CFG.alpha,a0=c.globalAlpha,op=c.globalCompositeOperation;
    c.lineJoin='round';c.lineCap='round';
    for(let pass=lo?1:0;pass<3;pass++){
      c.globalCompositeOperation=pass?'source-over':'lighter';
      const k=pass===0?A.glow*glow:pass===1?A.mid*(core>glow*.5?core:glow*.5):A.core*core;if(k<=.01)continue;
      c.globalAlpha=a0*k;c.strokeStyle=pass===0?gc:pass===1?mc:cc;const w=(pass===0?W.glow:pass===1?W.mid:W.core)*wk;
      c.lineWidth=w;strokeRange(c,o,e0,sn);c.lineWidth=w*CFG.lv[1];strokeRange(c,e0,e1,sn);c.lineWidth=w*CFG.lv[2];strokeRange(c,e1,e2,sn)}
    c.globalAlpha=a0;c.globalCompositeOperation=op}
  /* dünne Vorschau des Hauptkanals (kurz vor dem Einschlag) */
  function sketch(c,slot,col,alpha,wk,sn){const o=slot*NS,a0=c.globalAlpha;c.globalAlpha=a0*alpha;c.strokeStyle=col;c.lineWidth=wk;c.lineJoin='round';strokeRange(c,o,o+C0[slot],sn);c.globalAlpha=a0}
  /* Zeitverlauf: age Sekunden seit dem ersten Schlag. Wiederentladungen mit Pfad-Variation, dann Restglühen. fade = zusätzliche Abblendung 0..1 */
  function show(c,slot,age,gc,mc,cc,wk,sn,fade){
    if(age<0)return;const S=CFG.strike,k=Math.min(S.n-1,(age/S.gap)|0);
    if(k>KS[slot]){const o=slot*4;gen(slot,PA[o],PA[o+1],PA[o+2],PA[o+3],(SD[slot]+Math.imul(k+1,40503))>>>0,S.mix);KS[slot]=k}
    const u=age-k*S.gap,last=(S.n-1)*S.gap+S.hold,core=u<S.hold?1-.35*u/S.hold:.65*Math.exp(-(u-S.hold)*14),glow=age<last?1:Math.exp(-(age-last)*CFG.glowDecay),f=fade===undefined?1:fade;
    draw(c,slot,gc,mc,cc,core*f,glow*f,wk,sn)}
  /* Entladung auf einem Sofort-Slot: von (x0,y0) nach (x1,y1), Keim seed; k = Helligkeit */
  function arc(c,x0,y0,x1,y1,seed,gc,mc,cc,k,wk,sn,a,b,d,e){gen(0,x0,y0,x1,y1,seed,1,a,b,d,e);draw(c,0,gc,mc,cc,k,k,wk,sn)}
  const stats=()=>({slots:CFG.slots,seg:cnt,maxSeg:NS,head});
  const info=slot=>({n:C2[slot],main:C0[slot],forks:C1[slot]-C0[slot],sub:C2[slot]-C1[slot]});
  /* Prüfzugriff (nur Tests): Strecken eines Slots */
  const segs=slot=>{const o=slot*NS,n=C2[slot],r=[];for(let i=0;i<n;i++)r.push([SX[o+i],SY[o+i],EX[o+i],EY[o+i]]);return r};
  return{CFG,PAL,gen,alloc,draw,sketch,show,arc,bodyPoint,rand,stats,info,segs,N0,
    reset(){head=0;KS.fill(0);C0.fill(0);C1.fill(0);C2.fill(0)}}
})();
