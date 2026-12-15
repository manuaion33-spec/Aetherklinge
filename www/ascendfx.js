/* Aufstieg (Patch 0.19): nur Zeichnen. Liest u.asc, u.ovT, u.ov und das Element; verändert keinen Spielzustand.
   Siegel und Lichtsäule werden einmal je Rang/Element vorgezeichnet (SEAL, LRU mit festem Limit, in guard.js angemeldet).
   Teilchen in einem festen Pool (Float32Array), angelegt beim Laden. In der Bild-Schleife keine neuen Objekte. */
const ASCFX=(()=>{
  const CFG={lim:16,D:160,PW:48,PH:170,pool:64,spawn:[2,1,0]};
  const SEAL=new Map();
  const ELN=typeof ELS!=='undefined'?ELS.slice():[];
  const P=new Float32Array(CFG.pool*6);let pn=0,pc=0;
  /* ---------- Vorzeichnen (nicht pro Bild) ---------- */
  function poly(g,n,R,rot,step){g.beginPath();for(let i=0;i<=n;i++){const a=rot+i*Math.PI*2*step/n;const x=Math.cos(a)*R,y=Math.sin(a)*R;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
  function buildSeal(r,el){const D=CFG.D,cv=document.createElement('canvas');cv.width=cv.height=D;const g=cv.getContext('2d'),E=ELEM[el],R=D/2-4;
    g.translate(D/2,D/2);g.lineCap='round';g.lineJoin='round';
    const ring=(rad,w,col,a)=>{g.globalAlpha=a;g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.arc(0,0,rad,0,7);g.stroke()};
    /* dunkle Kontur zuerst, dann Farbe: bleibt auf hellem Boden lesbar */
    ring(R,5,'#0b0716',.55);ring(R,2.4,E.c,.95);
    for(let i=0;i<12+4*r;i++){const a=i*Math.PI*2/(12+4*r);g.globalAlpha=.85;g.strokeStyle=E.l;g.lineWidth=1.6;g.beginPath();g.moveTo(Math.cos(a)*(R-3),Math.sin(a)*(R-3));g.lineTo(Math.cos(a)*(R-(i%2?7:11)),Math.sin(a)*(R-(i%2?7:11)));g.stroke()}
    if(r>=2){ring(R*.72,4,'#0b0716',.5);ring(R*.72,1.8,E.l,.9)}
    if(r>=3){g.globalAlpha=.8;g.strokeStyle=E.c;g.lineWidth=2;poly(g,3,R*.7,-Math.PI/2,1);poly(g,3,R*.7,Math.PI/2,1)}
    if(r>=4){g.globalAlpha=.75;g.strokeStyle=E.l;g.lineWidth=1.4;poly(g,12,R*.9,0,5)}
    if(r>=5){for(let i=0;i<5;i++){const a=-Math.PI/2+i*Math.PI*2/5,x=Math.cos(a)*(R+0),y=Math.sin(a)*(R+0);g.save();g.translate(x,y);g.rotate(a+Math.PI/2);g.globalAlpha=1;g.fillStyle='#0b0716';g.beginPath();g.moveTo(0,-9);g.lineTo(6,0);g.lineTo(0,9);g.lineTo(-6,0);g.closePath();g.fill();g.fillStyle=i%2?E.l:'#fff4d8';g.beginPath();g.moveTo(0,-7);g.lineTo(4,0);g.lineTo(0,7);g.lineTo(-4,0);g.closePath();g.fill();g.restore()}
      ring(R*.45,1.4,'#fff4d8',.8)}
    g.globalAlpha=.9;g.fillStyle=E.l;g.beginPath();g.arc(0,0,3+r,0,7);g.fill();
    return cv}
  function buildPillar(el){const cv=document.createElement('canvas');cv.width=CFG.PW;cv.height=CFG.PH;const g=cv.getContext('2d'),E=ELEM[el];
    const gr=g.createLinearGradient(0,0,CFG.PW,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.5,E.l);gr.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=gr;g.fillRect(0,0,CFG.PW,CFG.PH);g.globalCompositeOperation='destination-in';
    const gv=g.createLinearGradient(0,0,0,CFG.PH);gv.addColorStop(0,'rgba(0,0,0,0)');gv.addColorStop(.7,'rgba(0,0,0,.8)');gv.addColorStop(1,'rgba(0,0,0,1)');g.fillStyle=gv;g.fillRect(0,0,CFG.PW,CFG.PH);return cv}
  /* Effekt-Stil „Klar“ (PXS): Siegel und Säule einmal beim Erzeugen in Stufen bringen */
  const px=()=>typeof PXS!=='undefined'&&PXS.on();
  function styl(cv){if(!px())return cv;try{const g=cv.getContext('2d'),d=g.getImageData(0,0,cv.width,cv.height);PXS.clean(d.data);g.putImageData(d,0,0)}catch(e){}return cv}
  /* LRU: zuletzt benutzt nach hinten, Ältestes fliegt bei Überlauf */
  function get(key,mk){let v=SEAL.get(key);if(v){SEAL.delete(key);SEAL.set(key,v);return v}
    v=mk();SEAL.set(key,v);while(SEAL.size>CFG.lim)SEAL.delete(SEAL.keys().next().value);return v}
  const sealKey=['','s1|','s2|','s3|','s4|','s5|'];
  function seal(r,el){return get(sealKey[r]+el,()=>styl(buildSeal(r,el)))}
  function pillar(el){return get('p|'+el,()=>styl(buildPillar(el)))}
  /* Vorwärmen vor dem Kampf (warmTeam), damit im Kampf nichts gezeichnet werden muss */
  function warm(list){for(const u of list)if(u&&u.asc>0){seal(u.asc,u.el);if(u.asc>=4)pillar(u.el)}}
  const gq=()=>typeof GQ!=='undefined'?GQ:0;
  /* ---------- BILD-SCHLEIFE: keine neuen Objekte, keine Pfeilfunktionen, kein push/map/filter/slice ---------- */
  function under(c,u,x,y,s,t){const r=u.asc|0;if(r<1)return;const cv=SEAL.get(sealKey[r]+u.el);if(!cv)return;
    const A=typeof heroAnchor==='function'?heroAnchor(u):null;if(A){x+=A.fx*s;y-=A.fy*s}   /* Siegel auf der Fußmitte (§51) */
    const ov=u.ovT>0,R=(34+4*r)*s,pu=.5+.5*Math.sin(t*(ov?6:2.2)+(u.i|0));
    const k=px();c.save();if(k)c.imageSmoothingEnabled=false;c.translate(x,y);c.scale(1,.36);c.rotate(t*(.25+.06*r)*(u.i%2?-1:1));
    c.globalAlpha=((.5+.08*r)+(ov?.25*pu:.08*pu))*(k?PXS.CFG.sealA:1);c.drawImage(cv,-R,-R,2*R,2*R);c.restore()}
  function over(c,u,x,y,s,t){if(!(u.ovT>0)||u.dead)return;const q=gq();
    if(q<2){const pv=SEAL.get('p|'+u.el);if(pv){const k=px();c.save();if(k)c.imageSmoothingEnabled=false;c.globalCompositeOperation='lighter';c.globalAlpha=(.32+.14*Math.sin(t*7+(u.i|0)))*(k?PXS.CFG.pillarA:1);c.drawImage(pv,x-CFG.PW*.5*s,y-CFG.PH*s,CFG.PW*s,CFG.PH*s);c.restore()}}
    const n=CFG.spawn[q]||0;for(let k=0;k<n;k++){const j=pc*6;pc=(pc+1)%CFG.pool;if(pn<CFG.pool)pn++;
      const a=(t*13.7+k*2.3+(u.i|0))%6.283;P[j]=x+Math.cos(a)*22*s;P[j+1]=y-4*s;P[j+2]=Math.cos(a*3.1)*12*s;P[j+3]=-(40+((t*97+k*31)%40))*s;P[j+4]=.9;P[j+5]=ELN.indexOf(u.el)}}
  /* einmal je Bild nach den Helden: Teilchen bewegen und zeichnen */
  function frame(c,dt){if(!pn)return;let live=0;const pa=px()?PXS.CFG.partA:1;c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<CFG.pool;i++){const j=i*6;if(P[j+4]<=0)continue;P[j+4]-=dt;if(P[j+4]<=0)continue;live++;
      P[j]+=P[j+2]*dt;P[j+1]+=P[j+3]*dt;const e=ELN[P[j+5]|0];c.globalAlpha=Math.min(1,P[j+4]*1.4)*pa;c.fillStyle=e?ELEM[e].l:'#ffffff';c.fillRect(P[j]-1.5,P[j+1]-1.5,3,3)}
    c.restore();if(!live)pn=0}
  /* ---------- ENDE BILD-SCHLEIFE ---------- */
  function reset(){P.fill(0);pn=0;pc=0}
  function stats(){let live=0;for(let i=0;i<CFG.pool;i++)if(P[i*6+4]>0)live++;return{cache:SEAL.size,lim:CFG.lim,pool:CFG.pool,live}}
  return{CFG,SEAL,P,seal,pillar,warm,under,over,frame,reset,stats}})();
