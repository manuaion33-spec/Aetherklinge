/* Aetherdorf zeichnen (Patch 0.15). Nur Darstellung: liest Stufen und Bereitschaft, verändert keinen Spielstand.
   Anordnung und Animationstakt kommen aus village.js (VIL). In der Bild-Schleife: nur drawImage/fillRect/ell,
   keine neuen Objekte (Hintergrund, Leuchtbild und Verlauf sind zwischengespeichert, Beschriftungen nur bei Stufenwechsel neu). */
const VILFX=(()=>{
  const IMG=new Map(),LOADING=new Map(),FAILED=new Set();   /* fertige Gebäudebilder (in guard.js angemeldet) */
  const VBG=new Map();                                     /* 'bg' → Leinwand des ruhenden Hintergrunds, 'glow' → Laternenlicht */
  const L=VIL.newLayout(),NS=VIL.SLOTS.length;
  const LAB=new Array(NS).fill(''),LABLV=new Array(NS).fill(-1),RDY=new Array(NS).fill(false),RDYN=new Array(NS).fill(0),RLAB=new Array(NS).fill(''),RLW=new Array(NS).fill(-1);   /* RLW: Breite der „bereit“-Plakette, gemessen nur nach einer Textänderung */   /* RDYN/RLAB: bereite Menge je Gebäude und fertiger Text „bereit: X“ (nur bei Änderung neu gebaut) */
  const st={draws:0,bg:0,loads:0,fallback:0,readyChecks:0};
  let bgSig='',vig=null,vigSig='',rdyT=-1,mfont='',mfS=-1;
  const RDY_EVERY=.5;                                      /* Bereitschaft (Gold, Juwelen …) höchstens 2× pro Sekunde prüfen */

  function img(a){const im=IMG.get(a);if(im)return im;if(LOADING.has(a)||FAILED.has(a))return null;
    const d=VIL.ASSETS[a];if(!d)return null;const x=new Image();LOADING.set(a,x);
    x.onload=()=>{LOADING.delete(a);IMG.set(a,x);st.loads++;bgSig=''};
    x.onerror=()=>{LOADING.delete(a);FAILED.add(a)};x.src=d.src;return null}
  function warm(){for(const a in VIL.ASSETS)img(a)}
  const ready=()=>{for(const a in VIL.ASSETS)if(!IMG.has(a))return false;return true};

  /* Ruhender Hintergrund: Himmel, Mond, Berge, Wiesen, Wege, Dorfplatz mit Brunnen, Bäume, Laternenpfähle, Gebäudeschatten */
  function buildBg(W,H,d){let cv=VBG.get('bg');if(!cv){cv=document.createElement('canvas');VBG.set('bg',cv)}
    cv.width=Math.round(W*d);cv.height=Math.round(H*d);const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);st.bg++;
    const s=L.s,P=[0,0],S=(x,y)=>VIL.toScreen(L,x,y,P);
    c.fillStyle=lg(c,0,0,0,H*.42,['#070618','#241548','#7a3a62','#d8825a']);c.fillRect(0,0,W,H);
    {const mx=W*.8,my=H*.09,g=c.createRadialGradient(mx,my,4,mx,my,70);g.addColorStop(0,'#fff8e0cc');g.addColorStop(.3,'#ffe0a066');g.addColorStop(1,'#ffe0a000');c.fillStyle=g;c.fillRect(mx-80,my-80,160,160);
      c.fillStyle='#fff3cf';ell(c,mx,my,15,15);c.fillStyle='#e0c898';ell(c,mx-4,my-3,3,3);ell(c,mx+4,my+4,2.4,2.4)}
    const hz=L.oy+215*s;                                   /* Horizont knapp hinter den hintersten Gebäuden */
    c.fillStyle='#1a1038';c.beginPath();c.moveTo(0,hz);for(let x=0;x<=W;x+=14)c.lineTo(x,hz-H*(.12+.07*Math.abs(Math.sin(x*.013+1))+.03*Math.sin(x*.05)));c.lineTo(W,hz+20);c.lineTo(0,hz+20);c.fill();
    c.fillStyle='#1c3a34';c.beginPath();c.moveTo(0,hz);for(let x=0;x<=W;x+=10)c.lineTo(x,hz-H*.03+H*.02*Math.sin(x*.02));c.lineTo(W,H);c.lineTo(0,H);c.fill();
    c.fillStyle=lg(c,0,hz,0,H,['#2e5a48','#1d4234','#123026']);c.beginPath();c.moveTo(0,hz+6);for(let x=0;x<=W;x+=10)c.lineTo(x,hz+4+H*.012*Math.sin(x*.035+1));c.lineTo(W,H);c.lineTo(0,H);c.fill();
    /* Wiesenflecken (fester Strom) */
    let z=97531;const r=()=>{z=(z*1103515245+12345)&0x7fffffff;return z/0x7fffffff};
    for(let i=0;i<70;i++){const x=r()*W,y=hz+12+r()*(H-hz-12);c.fillStyle=i%3?'#2b5a44':'#3a6a4e';c.fillRect(x,y,2*s+1,1.4*s+1)}
    /* Wege vom Platz zu jedem Gebäude: dunkler Rand, heller Kern */
    c.lineCap='round';
    for(const [w,col] of [[14,'#3a3026'],[10,'#7a6a52'],[4,'#9a8a6c']]){c.strokeStyle=col;c.lineWidth=w*s;c.beginPath();
      for(const p of VIL.PATHS){S(p[0],p[1]);c.moveTo(P[0],P[1]);const cx=L.ox+p[2]*s,cy=L.oy+p[3]*s;S(p[4],p[5]);c.quadraticCurveTo(cx,cy,P[0],P[1])}c.stroke()}
    /* Dorfplatz mit Pflaster und Brunnen */
    {const pl=VIL.PLAZA;S(pl.x,pl.y);const px=P[0],py=P[1];c.fillStyle='#3a3026';ell(c,px,py+2*s,pl.rx*s+4,pl.ry*s+3);c.fillStyle='#8a7a5e';ell(c,px,py,pl.rx*s,pl.ry*s);
      c.strokeStyle='#6a5a44';c.lineWidth=Math.max(1,s);for(let k=1;k<4;k++){c.beginPath();c.ellipse(px,py,pl.rx*s*k/4,pl.ry*s*k/4,0,0,Math.PI*2);c.stroke()}
      for(let a=0;a<12;a++){const q=a/12*Math.PI*2;c.beginPath();c.moveTo(px+Math.cos(q)*pl.rx*s*.25,py+Math.sin(q)*pl.ry*s*.25);c.lineTo(px+Math.cos(q)*pl.rx*s,py+Math.sin(q)*pl.ry*s);c.stroke()}
      c.fillStyle='#4a4a56';ell(c,px,py,15*s,8*s);c.fillStyle='#6a6a78';ell(c,px,py-5*s,15*s,8*s);c.fillStyle='#2a5a8a';ell(c,px,py-5*s,11*s,5.5*s);
      c.fillStyle='#5a3a1a';c.fillRect(px-12*s,py-26*s,2.4*s,21*s);c.fillRect(px+9.6*s,py-26*s,2.4*s,21*s);c.fillStyle='#7a3a2a';poly(c,[[px-16*s,py-24*s],[px,py-34*s],[px+16*s,py-24*s]]);c.fill()}
    /* Gebäudeschatten auf dem Boden (unter den Bildern) */
    for(let i=0;i<NS;i++){const o=L.r[i],sl=VIL.SLOTS[i];c.fillStyle='#06120e55';ell(c,o.fx+3*s,o.fy-sl.w*s*.22,sl.w*s*.5,sl.w*s*.2)}
    /* Bäume (stehen frei von Gebäuden, Platz und Wegen, daher keine Tiefenfrage) */
    for(const t of VIL.TREES){S(t[0],t[1]);const x=P[0],y=P[1],k=t[2]*s;c.fillStyle='#0a1a14';ell(c,x,y,10*k,5*k);c.fillStyle='#3a2a1a';c.fillRect(x-1.5*k,y-12*k,3*k,12*k);
      c.fillStyle='#153a2c';poly(c,[[x-13*k,y-8*k],[x,y-40*k],[x+13*k,y-8*k]]);c.fill();c.fillStyle='#1c4a38';poly(c,[[x-10*k,y-20*k],[x,y-48*k],[x+10*k,y-20*k]]);c.fill();
      c.fillStyle='#2a6a4a';poly(c,[[x-2*k,y-44*k],[x,y-48*k],[x+6*k,y-26*k]]);c.fill()}
    /* Laternenpfähle am Platz */
    for(const p of VIL.LAMPS){S(p[0],p[1]);c.fillStyle='#2a1a0a';c.fillRect(P[0]-1.2*s,P[1]-22*s,2.4*s,22*s);c.fillStyle='#4a3a2a';c.fillRect(P[0]-3.5*s,P[1]-27*s,7*s,6*s)}
    /* Laternenlicht als kleines Leuchtbild */
    let g=VBG.get('glow');if(!g){g=document.createElement('canvas');g.width=g.height=64;const q=g.getContext('2d'),rg=q.createRadialGradient(32,32,1,32,32,32);
      rg.addColorStop(0,'#ffe0a0ee');rg.addColorStop(.35,'#ffc06a66');rg.addColorStop(1,'#ffc06a00');q.fillStyle=rg;q.fillRect(0,0,64,64);VBG.set('glow',g)}}

  function labels(){for(let i=0;i<NS;i++){const k=VIL.SLOTS[i].k,lv=save.vil[k]|0;if(LABLV[i]!==lv){LABLV[i]=lv;const B=BUILD.find(b=>b.k===k);LAB[i]=`${B?B.n:k} · Lv ${lv}`}}}
  function readiness(t){if(rdyT>=0&&t-rdyT<RDY_EVERY&&t>=rdyT)return;rdyT=t;st.readyChecks++;
    for(let i=0;i<NS;i++){const k=VIL.SLOTS[i].k,v=typeof vilAmt==='function'?vilAmt(k):0,q=Math.floor(v);RDY[i]=v>=1;if(RDYN[i]!==q){RDYN[i]=q;RLAB[i]=q>=1?'bereit: '+(typeof fmt==='function'?fmt(q):q):'';RLW[i]=-1}}}

  /* UI-Paket B Teil 3 (§102): Sparsam (save.opt.q>=2) wirkt sofort im nächsten Bild: Sterne, Wolken, Nebel und Gebäude-Animation stehen, kein Hüpfen des „!“, kein Laternenflackern,
     keine Glühwürmchen, kein pulsierender Bodenring. Plaketten, Ringe und Beschriftungen bleiben. */
  function draw(cv,c){const f=fit(cv),W=f.W,H=f.H,d=f.d;VIL.layout(W,H,L);c.setTransform(d,0,0,d,0,0);const t=time,s=L.s,lo=((save.opt&&save.opt.q)|0)>=2,tm=lo?0:t;st.draws++;
    const sig=W+'|'+H+'|'+d+'|'+(ready()?1:0);if(sig!==bgSig||!VBG.get('bg')){buildBg(W,H,d);bgSig=sig}
    c.drawImage(VBG.get('bg'),0,0,W,H);
    /* Sterne und Wolken */
    for(let i=0;i<46;i++){const x=(i*73.1)%W,y=((i*37.7)%1)*H*.24;c.globalAlpha=lo?.6:.35+.5*Math.sin(t*1.6+i);c.fillStyle='#fff3d0';c.fillRect(x,y,i%5?1.2:2,i%5?1.2:2)}c.globalAlpha=1;
    for(let i=0;i<3;i++){const x=((i*190+tm*5)%(W+260))-130,y=H*.16+i*24;c.fillStyle='#8a6aa840';ell(c,x,y,70,9);ell(c,x+40,y-4,46,7)}
    labels();readiness(t);
    /* goldener Bodenring unter Gebäuden mit Ertrag (unter den Bildern, damit nichts die Fassade überdeckt) */
    for(let i=0;i<NS;i++)if(RDY[i]){const o=L.r[i],sl=VIL.SLOTS[i];c.strokeStyle='#3a2208';c.lineWidth=4*s;c.globalAlpha=.8;c.beginPath();c.ellipse(o.fx,o.fy-sl.w*s*.22,sl.w*s*.52,sl.w*s*.21,0,0,Math.PI*2);c.stroke();
      c.strokeStyle='#ffd04a';c.lineWidth=2*s;c.globalAlpha=lo?.85:.6+.3*Math.sin(t*2.4+i);c.stroke()}c.globalAlpha=1;
    /* Gebäude in Tiefenfolge */
    for(let n=0;n<NS;n++){const i=VIL.ORDER[n],sl=VIL.SLOTS[i],o=L.r[i],a=VIL.ASSETS[sl.a],im=img(sl.a);
      if(im){const fr=VIL.frame(sl.a,tm);c.drawImage(im,fr*a.fw,0,a.fw,a.fh,o.x,o.y,o.w,o.h)}
      else{st.fallback++;if(typeof drawBuilding==='function')drawBuilding(c,sl.k,o.fx,o.fy-4*s,s*1.25,save.vil[sl.k]|0,tm,RDY[i])}
      if(RDY[i]){const bx=o.fx,by=o.y+6*s-(lo?0:4*s*Math.abs(Math.sin(t*3+i)));c.fillStyle='#3a2208';ell(c,bx,by,9*s+1,9*s+1);c.fillStyle='#ffd04a';ell(c,bx,by,8*s,8*s);
        if(mfS!==s){mfS=s;mfont=`900 ${Math.round(12*s)}px Nunito,sans-serif`}c.fillStyle='#3a2208';c.font=mfont;c.textAlign='center';c.fillText('!',bx,by+4.2*s)}}
    /* Beschriftungen über allem */
    c.font='800 12px Nunito,sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#000a';c.fillStyle='#fff';
    for(let i=0;i<NS;i++){const o=L.r[i];c.strokeText(LAB[i],o.lx,o.ly);c.fillText(LAB[i],o.lx,o.ly)}
    /* „bereit: X“ als Plakette (dunkel mit Goldrand), Breite nur nach Textänderung gemessen */
    for(let i=0;i<NS;i++)if(RLAB[i]){const o=L.r[i];if(RLW[i]<0)RLW[i]=c.measureText(RLAB[i]).width;const w=RLW[i]+12,x0=o.lx-w/2,y0=o.ly+4;
      c.fillStyle='#2a1806e6';c.strokeStyle='#ffd04a';c.lineWidth=1.5;c.beginPath();if(c.roundRect)c.roundRect(x0,y0,w,15,7.5);else c.rect(x0,y0,w,15);c.fill();c.stroke();c.fillStyle='#ffe9a8';c.fillText(RLAB[i],o.lx,o.ly+15.5)}
    /* Laternen, Glühwürmchen, Nebel */
    const g=VBG.get('glow'),P=VILP;c.save();c.globalCompositeOperation=lo?'source-over':'lighter';
    for(let i=0;i<VIL.LAMPS.length;i++){const p=VIL.LAMPS[i];VIL.toScreen(L,p[0],p[1]-25,P);c.globalAlpha=lo?.5:.75+.25*Math.sin(t*9+i*2.3);c.drawImage(g,P[0]-22*s,P[1]-22*s,44*s,44*s)}
    c.globalAlpha=1;c.fillStyle='#d8ff9a';
    if(!lo)for(let i=0;i<22;i++){const x=((i*83.3+Math.sin(t*.5+i)*20)%W+W)%W,y=L.oy+L.s*(250+((i*41.7)%1)*380)+Math.sin(t*1.3+i*2)*8;c.globalAlpha=.4+.5*Math.sin(t*2.4+i*1.7);ell(c,x,y,1.8,1.8)}c.restore();
    for(let i=0;i<3;i++){const y=H*(.55+i*.17),x=((tm*10*(1+i*.4)+i*140)%(W+300))-150;c.fillStyle='#9aa0d81e';ell(c,x,y,120,12);ell(c,x+160,y+6,90,9)}
    const vs=W+'|'+H;if(vs!==vigSig){vigSig=vs;vig=c.createRadialGradient(W/2,H*.55,H*.25,W/2,H*.55,H*.8);vig.addColorStop(0,'#0000');vig.addColorStop(1,'#000000a0')}
    c.fillStyle=vig;c.fillRect(0,0,W,H)}
  const VILP=[0,0];
  function hitAt(x,y){return VIL.hit(L,x,y)}
  return{IMG,VBG,L,draw,warm,ready,hitAt,stats:()=>({...st,imgs:IMG.size,bgs:VBG.size,failed:FAILED.size})}})();
