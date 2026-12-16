/* Stufen-Auren 14★–20★ zeichnen (Patch 4.38, CLAUDE.md §89). Regeln und Daten in stufenaura.js (STAUR).
   Nur Zeichenbefehle auf dem Canvas, keine Bilder, keine neuen Objekte im Bildlauf (Zahlen, feste Tabellen, ein Pfad je Schicht).
   Alles hinter dem Helden, am Boden oder im äußeren Bereich: Gesicht und Oberkörper bleiben frei. */
const STAURFX=(()=>{
  const TAU=6.283185307,K=STAUR.RK;
  function under(c,u,x,y,s,t){
    const r=u.r|0;if(r<STAUR.MINR)return;const LS=STAUR.layers(r);if(!LS)return;
    const q=typeof GQ!=='undefined'?GQ:0,A=typeof heroAnchor==='function'?heroAnchor(u):null,R=(A?A.r:58)*s,ax=A?x+A.x*s:x,cy=y-(A?A.y:50)*s,gy=y-2*s,
      a0=c.globalAlpha,op=c.globalCompositeOperation,ph=(u.i|0)*5+((u.id|0)&7);
    c.lineCap='round';
    for(let i=0;i<LS.length;i++){const L=LS[i],k=L.k;if(q>=2&&k!=='ring'&&k!=='glow')continue;
      const col=STAUR.color(r,L.c===3?0:L.c,0);let al=a0*L.a;c.globalCompositeOperation=k==='glow'?'lighter':'source-over';
      if(k==='ring'||k==='glow'){const rx=R*L.r*K,pu=L.p?1+.06*Math.sin(t*3+ph):1;c.globalAlpha=al*(L.p?.8+.2*Math.sin(t*3+ph):1);
        c.strokeStyle=L.c===3?STAUR.color(r,3,((t*1.5)|0)+ph):col;c.lineWidth=L.w*s;c.beginPath();c.ellipse(ax,gy,rx*pu,rx*pu*.28,0,0,TAU);c.stroke()}
      else if(k==='seg'){const n=L.n,rx=R*L.r*K,ry=rx*.28,rot=t*L.v*TAU,sp=TAU/n*L.s;c.globalAlpha=al;c.strokeStyle=col;c.lineWidth=L.w*s;c.beginPath();
        for(let j=0;j<n;j++){const a=rot+j*TAU/n;c.moveTo(ax+Math.cos(a)*rx,gy+Math.sin(a)*ry);c.ellipse(ax,gy,rx,ry,0,a,a+sp)}
        c.stroke();
        if(L.t){c.lineWidth=1.2*s;c.beginPath();for(let j=0;j<n;j++){const a=rot+j*TAU/n+sp*.5,ca=Math.cos(a),sa=Math.sin(a);c.moveTo(ax+ca*rx*1.06,gy+sa*ry*1.06);c.lineTo(ax+ca*rx*1.2,gy+sa*ry*1.2)}c.stroke()}}
      else if(k==='arc'){c.globalAlpha=al;c.lineWidth=L.w*s;const rx=R*L.kx*K,ry=R*L.ky,rot=t*L.v*TAU;
        for(let j=0;j<L.n;j++){c.strokeStyle=L.c===3?STAUR.color(r,3,j+((t*1.2)|0)):col;c.beginPath();const a=rot+j*TAU/L.n;c.ellipse(ax,cy,rx,ry,0,a,a+TAU/L.n*L.s);c.stroke()}}
      else if(k==='spark'){const z=Math.max(1,Math.round(L.z*s));
        for(let j=0;j<L.n;j++){const p=STAUR.phase(t+ph*.37,L.v,j,1),a=(j&1?3.1416:0)+(STAUR.rnd(j,2)-.5)*1.3,rr=R*L.r*K*(.92+.16*STAUR.rnd(j,3)),dr=L.d?Math.sin(t*.8+j*1.7)*R*.04:0,
            px=ax+Math.cos(a)*rr+dr,py=gy+Math.sin(a)*rr*.28-p*L.h*R;c.globalAlpha=al*Math.sin(p*3.1416);
          c.fillStyle=STAUR.color(r,L.c,j);c.fillRect(Math.round(px),Math.round(py),z,z)}}
      else if(k==='orb'){const z=Math.max(1,Math.round(L.z*s)),rx=R*L.kx*K,ry=R*L.ky;
        for(let j=0;j<L.n;j++){const a=t*L.v*TAU+j*TAU/L.n+STAUR.rnd(j,4)*.6,px=ax+Math.cos(a)*rx,py=cy+Math.sin(a)*ry,tw=.7+.3*Math.sin(t*4+j*2);c.globalAlpha=al*tw;
          c.fillStyle=L.c===3?STAUR.color(r,3,j+((t*1.2)|0)):STAUR.color(r,L.c,j);const X=Math.round(px),Y=Math.round(py);c.fillRect(X-z,Y,z*3,z);c.fillRect(X,Y-z,z,z*3)}}
    }
    c.globalAlpha=a0;c.globalCompositeOperation=op}
  return{under}})();
