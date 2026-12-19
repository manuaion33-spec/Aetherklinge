/* Äther-Auren zeichnen (Block 4, §123). Regeln und Daten in aeaura.js (AEAU). Rein kosmetisch, verändert nichts am Spielzustand.
   Nur Canvas-Befehle, keine Bilder, kein Zwischenspeicher, keine neuen Objekte im Bildlauf, kein additives Überblenden ('lighter').
   Alles hinter dem Helden, am Boden und seitlich: Gesicht, Oberkörper und der Raum über dem Kopf bleiben frei (nichts über dem Kopf, §24).
   Grafikstufe Sparsam (GQ >= 2): nur der Bodenring, ohne Bewegung. */
const AEAUFX=(()=>{
  const TAU=6.283185307;
  /* BILD-SCHLEIFE: ab hier kein new, keine Pfeilfunktionen, keine Listen-Methoden, keine Texte, keine Verläufe */
  function under(c,u,x,y,s,t,n){
    if(!n||typeof AEAU==='undefined')return;const a=AEAU.at(n);if(!a)return;
    const q=typeof GQ!=='undefined'?GQ:0,A=typeof heroAnchor==='function'?heroAnchor(u):null,R=(A?A.r:58)*s,ax=x+(A?A.fx:0)*s,gy=y-2*s,
      a0=c.globalAlpha,op=c.globalCompositeOperation,lw=c.lineWidth,ph=((u&&u.id)|0)*.7,tt=q>=2?0:t,rx=R*.95,ry=rx*.28;
    c.globalCompositeOperation='source-over';c.lineCap='round';
    /* Bodenring: dunkle Kontur, dann die Hauptfarbe */
    c.globalAlpha=a0*.55;c.strokeStyle=a.d;c.lineWidth=4*s;c.beginPath();c.ellipse(ax,gy,rx,ry,0,0,TAU);c.stroke();
    c.globalAlpha=a0*.85;c.strokeStyle=a.c;c.lineWidth=1.8*s;c.beginPath();c.ellipse(ax,gy,rx,ry,0,0,TAU);c.stroke();
    if(q<2){const m=a.m;c.lineWidth=1.4*s;
      if(m==='web'){   /* Rissgespinst: Fäden quer über den Ring, drehen langsam */
        c.strokeStyle=a.l;c.globalAlpha=a0*.6;c.beginPath();
        for(let j=0;j<6;j++){const b=tt*.25+ph+j*TAU/6,e=b+2.2;c.moveTo(ax+Math.cos(b)*rx,gy+Math.sin(b)*ry);c.lineTo(ax+Math.cos(e)*rx,gy+Math.sin(e)*ry)}c.stroke()}
      else if(m==='ember'){   /* Sternenesse: Funken steigen seitlich auf */
        c.fillStyle=a.l;const z=Math.max(1,Math.round(2*s));
        for(let j=0;j<8;j++){const p=(tt*.45+j*.137+ph)%1,side=j&1?1:-1,px=ax+side*rx*(.78+.18*Math.sin(j*2.3)),py=gy-p*R*.9;c.globalAlpha=a0*Math.sin(p*3.1416)*.9;c.fillRect(Math.round(px),Math.round(py),z,z)}}
      else if(m==='void'){   /* Leerenschlund: dunkle Mulde im Ring, innerer Ring atmet */
        c.globalAlpha=a0*.35;c.fillStyle=a.d;c.beginPath();c.ellipse(ax,gy,rx*.8,ry*.8,0,0,TAU);c.fill();
        const k=.55+.1*Math.sin(tt*2+ph);c.globalAlpha=a0*.7;c.strokeStyle=a.l;c.beginPath();c.ellipse(ax,gy,rx*k,ry*k,0,0,TAU);c.stroke()}
      else if(m==='clock'){   /* Zeitenkreis: zwölf Striche und ein umlaufender Zeiger am Boden */
        c.strokeStyle=a.l;c.globalAlpha=a0*.75;c.beginPath();
        for(let j=0;j<12;j++){const b=j*TAU/12,ca=Math.cos(b),sa=Math.sin(b);c.moveTo(ax+ca*rx*.86,gy+sa*ry*.86);c.lineTo(ax+ca*rx*1.06,gy+sa*ry*1.06)}c.stroke();
        const h=tt*.5+ph;c.globalAlpha=a0*.9;c.strokeStyle=a.c;c.lineWidth=2*s;c.beginPath();c.moveTo(ax,gy);c.lineTo(ax+Math.cos(h)*rx*.8,gy+Math.sin(h)*ry*.8);c.stroke()}
      else if(m==='wind'){   /* Himmelsriss: Windbögen zu beiden Seiten, in Hüfthöhe und tiefer */
        c.strokeStyle=a.l;
        for(let j=0;j<4;j++){const side=j&1?1:-1,hh=.18+.14*(j>>1),w=(tt*.9+j*.25+ph)%1;c.globalAlpha=a0*.7*Math.sin(w*3.1416);c.beginPath();
          c.ellipse(ax+side*rx*.92,gy-R*hh,R*.22,R*.08,0,side>0?-1.2:1.94,side>0?1.2:4.34);c.stroke()}}
      else if(m==='throne'){   /* Kaiserglanz: Doppelring und acht Sterne, die am Boden umlaufen */
        c.globalAlpha=a0*.6;c.strokeStyle=a.l;c.beginPath();c.ellipse(ax,gy,rx*1.12,ry*1.12,0,0,TAU);c.stroke();
        c.fillStyle=a.l;const z=Math.max(1,Math.round(1.6*s));
        for(let j=0;j<8;j++){const b=tt*.35+ph+j*TAU/8,X=Math.round(ax+Math.cos(b)*rx*1.04),Y=Math.round(gy+Math.sin(b)*ry*1.04);c.globalAlpha=a0*(.55+.35*Math.sin(tt*3+j));
          c.fillRect(X-z,Y,z*3,z);c.fillRect(X,Y-z,z,z*3)}}}
    c.globalAlpha=a0;c.globalCompositeOperation=op;c.lineWidth=lw}
  /* ENDE BILD-SCHLEIFE */
  return Object.freeze({under})})();
