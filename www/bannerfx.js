/* Skill-Einblendung zeichnen (ab Patch 3.6, Issue #23). Siehe CLAUDE.md §41.
   Nur Anzeige: liest die Stufe und die Zahlen aus bannertier.js (BNT.CFG), verändert keinen Spielzustand.
   Je Stufe (Kunst < Meister < Ultra) mehr Schichten, Farbe, Leuchten, Funken, Einschlag und Nachglühen.
   Verläufe liegen in einem kleinen, fest begrenzten Zwischenspeicher (BNG); im Bild entstehen keine neuen Objekte. */
const BNFX=(()=>{
  const CAP=160;                         /* 11 Elemente × (Kunst 1 + Meister 4 + Ultra 5 Arten) = 110 Verläufe bei einer Breite; darüber (Drehen, Größe ändern) wird geleert */
  const BNG=new Map(),FONTS=new Map();
  /* ---- außerhalb des Bildes: Zwischenspeicher füllen (nur bei Fehlgriff, danach nur noch Nachschlagen) ---- */
  function build(c,ti,E,kind,W){
    if(kind===0){const g=c.createLinearGradient(-W,0,W,0);
      if(ti===0){g.addColorStop(0,E.d);g.addColorStop(.5,E.c);g.addColorStop(1,E.d)}
      else if(ti===1){g.addColorStop(0,E.d);g.addColorStop(.3,E.c);g.addColorStop(.5,E.l);g.addColorStop(.7,E.c);g.addColorStop(1,E.d)}
      else{g.addColorStop(0,'#000000');g.addColorStop(.12,E.d);g.addColorStop(.35,E.c);g.addColorStop(.5,E.l);g.addColorStop(.65,E.c);g.addColorStop(.88,E.d);g.addColorStop(1,'#000000')}
      return g}
    if(kind===1){const g=c.createLinearGradient(-W,0,W,0);g.addColorStop(0,E.l+'00');g.addColorStop(.5,E.l);g.addColorStop(1,E.l+'00');return g}
    if(kind===2){const g=c.createLinearGradient(-W,0,W,0);g.addColorStop(0,E.c+'00');g.addColorStop(.5,E.c);g.addColorStop(1,E.c+'00');return g}
    if(kind===3){const g=c.createLinearGradient(-W,0,W,0);g.addColorStop(0,'#ffffff00');g.addColorStop(.5,'#ffffff');g.addColorStop(1,'#ffffff00');return g}
    const g=c.createLinearGradient(0,0,W*.18,0);g.addColorStop(0,'#ffffff00');g.addColorStop(.5,'#ffffffcc');g.addColorStop(1,'#ffffff00');return g}
  function grad(c,ti,ei,E,kind,W){
    const key=((ti*16+ei)*8+kind)*8192+(W|0);let g=BNG.get(key);
    if(g)return g;
    if(BNG.size>=CAP)BNG.clear();
    g=build(c,ti,E,kind,W);BNG.set(key,g);return g}
  function font(sz,w,fam){const key=sz*2+(w===900?1:0);let f=FONTS.get(key);if(f)return f;if(FONTS.size>40)FONTS.clear();f=w+' '+sz+'px '+fam;FONTS.set(key,f);return f}
  /* Untertitel einmal je Einblendung bauen und an der Einblendung merken */
  function sub(cut){
    if(cut.sub)return cut.sub;const h=cut.h;
    return cut.sub=cut.ult?'ULTRA-KUNST · '+h.name:cut.ms?'✦ MEISTERKUNST · '+h.name:cut.leg?'✦ LEGENDÄRE KUNST · '+h.name:cut.sig?'✦ SIGNATUR · '+h.name:h.name}
  const FAM1='Cinzel,serif',FAM2='Nunito,sans-serif';
  /* ---- BILD-SCHLEIFE: keine neuen Objekte, keine Pfeilfunktionen, kein push/map/filter/slice ---- */
  function draw(c,W,H,cut,E,im,q){
    const lo=q>=2,mid=q===1;   /* Grafikstufe (UI-Paket B): Mittel ohne Nachbilder und Farbsaum, Sparsam nur Band, Linien, Name und Saum */
    const cf=BNT.cfg(cut.kind),o=BNT.env(cut.t/cut.d,cf),a=o[0],ga=o[1],ein=o[2],imp=o[3],ip=o[4],
          bh=H*cf.h,ti=cf.i,ei=BNT.elIdx(cut.h.el),tx=W*.46+(1-ein)*W*.5,t=cut.t;
    c.save();
    /* Abdunkeln des Hintergrunds, bei Ultra zusätzlich Kinobalken */
    c.globalAlpha=a*cf.dark;c.fillStyle='#000';c.fillRect(0,0,W,H);
    if(cf.letter){c.globalAlpha=a*.9;const lb=H*.07*ein;c.fillRect(0,0,W,lb);c.fillRect(0,H-lb,W,lb)}
    c.translate(W/2,H*.4);c.rotate(-.12);
    /* Schicht 0 (nur Ultra): dunkler Hof für mehr Kontrast hinter dem Band */
    if(cf.bands>=3){c.globalAlpha=a*.55;c.fillStyle='#000';c.fillRect(-W,-bh*.68,W*2,bh*1.36)}
    /* Schicht 1: Hauptband */
    c.globalAlpha=a;c.fillStyle=grad(c,ti,ei,E,0,W);c.fillRect(-W,-bh/2,W*2,bh);
    /* Schicht 2 (Meister, Ultra): zweites, schmaleres Gegenband und Kernlicht */
    if(cf.bands>=2){c.save();c.rotate(.045);c.globalAlpha=a*.5;c.fillStyle=grad(c,ti,ei,E,2,W);c.fillRect(-W,-bh*.3,W*2,bh*.6);c.restore()}
    if(cf.bands>=3){c.globalAlpha=a*(.55+.35*imp);c.fillStyle=grad(c,ti,ei,E,3,W);c.fillRect(-W,-bh*.07,W*2,bh*.14)}
    /* Tempolinien in einem Zug */
    c.globalAlpha=a;c.strokeStyle=ti===0?'#ffffff66':ti===1?'#ffffff99':'#ffffffcc';c.lineWidth=ti+1.5;c.beginPath();
    for(let i=0;i<cf.lines;i++){const y=-bh/2+((i*53)%100)/100*bh,x=((i*131+t*cf.speed)%(W*2.4))-W*1.2;c.moveTo(x,y);c.lineTo(x+(60+i%5*20)*cf.ll,y)}
    c.stroke();
    /* Lichtstreifen, die über das Band ziehen */
    for(let s=0;s<(lo?0:cf.shine);s++){const p=(cut.t/cut.d*1.6-.15-s*.28);if(p<=0||p>=1)continue;
      c.save();c.translate(-W+p*W*2.1,0);c.globalAlpha=a*.55;c.fillStyle=grad(c,ti,ei,E,4,W);c.fillRect(0,-bh/2,W*.18,bh);c.restore()}
    /* Ränder: Kunst = weiße Linien; Meister/Ultra = zusätzlich Leuchtsäume in der Elementfarbe (Nachglühen bleibt länger stehen) */
    c.globalAlpha=a*.67;c.fillStyle='#ffffff';c.fillRect(-W,-bh/2,W*2,3);c.fillRect(-W,bh/2-3,W*2,3);
    if(cf.glow>0){c.globalAlpha=ga*cf.glow;c.fillStyle=grad(c,ti,ei,E,1,W);const gh=7+ti*5;c.fillRect(-W,-bh/2-gh,W*2,gh);c.fillRect(-W,bh/2,W*2,gh);
      if(ti>=2){c.globalAlpha=ga*.6;c.fillRect(-W,-bh/2-gh*2.4,W*2,gh*.8);c.fillRect(-W,bh/2+gh*1.6,W*2,gh*.8)}}
    /* Figur im Band: Einflug, bei Meister/Ultra mit Nachbildern, bei Ultra pocht sie beim Einschlag */
    if(im&&im.complete){const S=bh*1.55*(1+.06*imp);
      c.save();c.beginPath();c.rect(-W,-bh/2,W*2,bh);c.clip();
      for(let g=(lo||mid)?0:cf.ghost;g>=1;g--){c.globalAlpha=a*.28/g;c.drawImage(im,-W*.95+ein*W*.45-(1-ein)*W*.1*g-g*14,-S*.62,S,S)}
      c.globalAlpha=a;c.drawImage(im,-W*.95+ein*W*.45,-S*.62,S,S);c.restore()}
    /* Funken (feste Zahlenfolge, steigen nach oben) */
    if(cf.sparks>0&&!lo){c.fillStyle=E.l;for(let i=0;i<cf.sparks;i++){
      const sx=(BNT.hash(i,1)-.5)*W*1.5,sy=(BNT.hash(i,2)-.5)*bh*1.2-((t*(40+BNT.hash(i,3)*60))%(bh*.6)),tw=.5+.5*Math.sin(t*9+i*1.7);
      c.globalAlpha=a*tw*.9;const z=1.5+BNT.hash(i,4)*2.5;c.fillRect(sx,sy,z,z)}}
    /* Namensschrift */
    c.globalAlpha=a;c.textAlign='right';const fs=Math.round(Math.min(W/11,bh/4)),fy=bh*.12;c.font=font(fs,900,FAM1);c.lineWidth=cf.sw;c.strokeStyle='#000';
    if(cf.split>0&&!lo&&!mid){const off=cf.split*(1+2*imp)*(1.2-ein*.6);c.fillStyle='#ff3a3a';c.fillText(cut.name,tx-off,fy);c.fillStyle='#3affff';c.fillText(cut.name,tx+off,fy)}
    c.strokeText(cut.name,tx,fy);c.fillStyle='#fff';c.fillText(cut.name,tx,fy);
    c.font=font(Math.round(Math.min(W/24,15)),800,FAM2);const sy=fy+Math.min(W/18,22),st=sub(cut);c.lineWidth=3;c.strokeStyle='#000';c.strokeText(st,tx,sy);c.fillStyle=ti===0?E.l:'#fff';c.fillText(st,tx,sy);
    /* Einschlag: weißer Blitz über dem Band, bei Ultra zusätzlich eine Druckwelle */
    if(imp>0&&!lo){c.globalAlpha=cf.flash*imp;c.fillStyle='#fff';c.fillRect(-W,-bh/2,W*2,bh);
      if(cf.ring){c.globalAlpha=(1-ip)*ga;c.strokeStyle=E.l;c.lineWidth=6*(1-ip)+1;c.beginPath();c.arc(W*.2,0,W*.08+ip*W*.9,0,6.2832);c.stroke()}}
    if(cut.sig){c.strokeStyle='#ffd34a';c.lineWidth=4;c.globalAlpha=a*(lo?.8:.6+.4*Math.sin(t*14));c.strokeRect(-W,-bh/2+2,W*2,bh-4)}
    c.restore()}
  /* ---- ENDE BILD-SCHLEIFE ---- */
  const reset=()=>{BNG.clear();FONTS.clear()};
  return Object.freeze({draw,reset,sub,CAP,get size(){return BNG.size}})
})();
