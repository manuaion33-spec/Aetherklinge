/* sonderfx.js · Zeichnung der sechs ungewöhnlichen Waffen der Sonder-Kategorie (nur Darstellung, keine Spielregeln).
   Hängt sich über EX.weapon an draw.js an (wie elem3.js). Die Waffe zeigt von der Hand aus nach oben (−y).
   Kosten: wenige Pfade je Waffe, keine Offscreen-Bilder, Leuchten nur mit glow=true und begrenztem shadowBlur (das Schatten-Budget in game.js greift). */
(()=>{if(typeof EX==='undefined'||!EX.weapon)return;
  const W=EX.weapon;
  const hot=(c,E,glow,br)=>{if(glow){c.shadowColor=E.c;c.shadowBlur=br>=5?12:8}};
  const spark=(c,E,t,x,y,r,n)=>{c.save();c.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const q=(t*.7+i/n)%1;c.globalAlpha=Math.sin(q*Math.PI)*.8;c.fillStyle=E.l;c.beginPath();c.arc(x+Math.sin(t*2+i*2.1)*r,y-q*r*2,1.3,0,6.3);c.fill()}c.restore()};

  /* Sturmanker: Ankerkopf auf langem Schaft, Kette am Griff, Leuchten an den Spitzen */
  W.anker=(c,h,E,M,t,hp,X)=>{const {R0,TS,G,ac,big,br}=X,gl=X.glow;
    c.translate(R0[0],R0[1]);c.rotate(.12);markW(c,44);c.scale(big,big);
    rr(c,-1.8,-34,3.6,46,1.4);F(c,lg(c,-1.8,0,1.8,0,G),.8);
    rr(c,-2.6,2,5.2,7,1.6);F(c,lg(c,-2.6,0,2.6,0,[G[0],G[1],G[0]]),.7);
    c.save();hot(c,E,gl,br);
    c.lineCap='round';c.lineJoin='round';c.strokeStyle=OL;c.lineWidth=6.4;c.beginPath();c.moveTo(-14,-40);c.quadraticCurveTo(-14,-26,0,-26);c.quadraticCurveTo(14,-26,14,-40);c.stroke();
    c.strokeStyle=lg(c,-14,0,14,0,[G[2],G[1],G[2]]);c.lineWidth=4.2;c.stroke();
    for(const s of[-1,1]){poly(c,[[s*14,-40],[s*18.5,-34],[s*11,-33]]);F(c,lg(c,s*10,-34,s*18,-40,[TS[2],TS[1]]),.8)}
    c.restore();
    rr(c,-8,-34,16,3.4,1.4);F(c,lg(c,0,-34,0,-30,G),.8);
    c.strokeStyle=OL;c.lineWidth=4.4;c.beginPath();c.arc(0,-41,3.6,0,6.3);c.stroke();c.strokeStyle=G[2];c.lineWidth=2.4;c.stroke();
    wgem(c,0,-28,1.5+br*.2);
    c.strokeStyle=ac;c.globalAlpha=.8;c.lineWidth=1;c.beginPath();c.moveTo(-9,-27.5);c.lineTo(9,-27.5);c.stroke();c.globalAlpha=1;
    for(let i=0;i<4;i++){c.save();c.translate(Math.sin(t*2+i*.9)*1.6-6-i*.6,10+i*5.2);c.rotate(Math.sin(t*2+i)*.2+(i%2?.8:0));
      c.strokeStyle=OL;c.lineWidth=2.6;c.beginPath();c.ellipse(0,0,2.4,3.4,0,0,6.3);c.stroke();c.strokeStyle=G[1];c.lineWidth=1.3;c.stroke();c.restore()}
    spark(c,E,t,0,-30,10,2)};

  /* Kampfschirm: gewölbter Schirm mit Rippen, Hakengriff, schwingender Saum */
  W.schirm=(c,h,E,M,t,hp,X)=>{const {R0,TS,G,ac,big,br}=X,gl=X.glow;
    c.translate(R0[0],R0[1]);c.rotate(.1);markW(c,48);c.scale(big,big);
    rr(c,-1.3,-30,2.6,40,1);F(c,lg(c,-1.3,0,1.3,0,G),.8);
    c.strokeStyle=OL;c.lineWidth=4;c.lineCap='round';c.beginPath();c.moveTo(0,10);c.quadraticCurveTo(0,17,-5,16);c.quadraticCurveTo(-8,15,-7,11);c.stroke();c.strokeStyle=G[2];c.lineWidth=2;c.stroke();
    const sw=Math.sin(t*2)*.8;
    c.save();hot(c,E,gl,br);
    c.beginPath();c.moveTo(0,-52);c.bezierCurveTo(-10,-48,-21,-40,-24,-26+sw);
    for(let i=0;i<4;i++){const x0=-24+i*12,x1=x0+12;c.quadraticCurveTo(x0+6,-21+sw*(i%2?-1:1),x1,-26-sw*(i%2?-1:1)*.3)}
    c.bezierCurveTo(21,-40,10,-48,0,-52);c.closePath();F(c,lg(c,-24,-52,24,-24,[E.l,E.c,E.d]),1);c.restore();
    c.strokeStyle=ac;c.globalAlpha=.75;c.lineWidth=.9;
    for(const x of[-14,-5,5,14]){c.beginPath();c.moveTo(0,-52);c.quadraticCurveTo(x*.55,-40,x,-26);c.stroke()}
    c.globalAlpha=.5;c.strokeStyle='#fff';c.beginPath();c.moveTo(-3,-49);c.quadraticCurveTo(-13,-42,-17,-31);c.stroke();c.globalAlpha=1;
    poly(c,[[-1.4,-52],[1.4,-52],[0,-58]]);F(c,lg(c,0,-58,0,-52,[G[2],G[1]]),.7);
    wgem(c,0,-30,1.4+br*.2)};

  /* Taschenorgel: Gehäuse mit Pfeifen und Balg, schwebende Noten */
  W.orgel=(c,h,E,M,t,hp,X)=>{const {R0,TS,G,ac,big,br}=X,gl=X.glow;
    c.translate(R0[0]+5,R0[1]-6);c.rotate(.1);markW(c,40);c.scale(big*.78,big*.78);
    const pw=Math.sin(t*3)*.5;
    for(let i=0;i<5;i++){const x=-9+i*4.6,hgt=20+((i*7)%5)*3+pw*(i%2?1:-1);c.save();if(i===2)hot(c,E,gl,br);
      rr(c,x-1.6,-12-hgt,3.2,hgt,1.2);F(c,lg(c,x-1.6,0,x+1.6,0,i%2?G:[G[1],G[2],G[0]]),.8);c.restore();
      c.fillStyle='#1b1226';ell(c,x,-12-hgt+3.2,.9,1.3)}
    rr(c,-12,-12,24,16,3);F(c,lg(c,0,-12,0,4,[G[2],G[1],G[0]]),1);
    c.fillStyle='#f6efe0';for(let i=0;i<6;i++){rr(c,-10+i*3.5,-3,2.6,6,.8);c.fill();c.strokeStyle=OL;c.lineWidth=.5;c.stroke()}
    c.strokeStyle=OL;c.lineWidth=1.1;c.fillStyle=lg(c,0,0,0,10,[G[1],G[0]]);
    for(let i=0;i<4;i++){c.beginPath();c.moveTo(-12,5+i*2.4);c.lineTo(12,5+i*2.4);c.lineTo(10+(i%2)*1.4,7.2+i*2.4);c.lineTo(-10-(i%2)*1.4,7.2+i*2.4);c.closePath();c.fill();c.stroke()}
    wgem(c,0,-8,1.5+br*.2);
    c.save();c.globalCompositeOperation='lighter';
    for(let n=0;n<3;n++){const q=(t*.55+n/3)%1,nx=-14+n*14+Math.sin(t*2+n)*3,ny=-34-q*26;c.globalAlpha=Math.sin(q*Math.PI)*.9;c.fillStyle=n%2?'#fff':E.l;c.strokeStyle=c.fillStyle;c.lineWidth=1;
      c.beginPath();c.ellipse(nx,ny,2,1.5,-.4,0,6.3);c.fill();c.beginPath();c.moveTo(nx+1.7,ny);c.lineTo(nx+1.7,ny-7);c.stroke()}
    c.restore()};

  /* Seelenangel: biegsame Rute, Rolle, Schnur mit leuchtendem Haken und gefangener Seele */
  W.angel=(c,h,E,M,t,hp,X)=>{const {R0,TS,G,ac,big,br}=X,gl=X.glow;
    c.translate(R0[0],R0[1]);c.rotate(.2);markW(c,52);c.scale(big,big);
    const sw=Math.sin(t*1.8),tx=7+sw*1.2,ty=-54;
    rr(c,-2.2,-3,4.4,14,1.8);F(c,lg(c,-2.2,0,2.2,0,[G[0],G[1],G[0]]),.8);
    c.lineCap='round';c.strokeStyle=OL;c.lineWidth=3.6;c.beginPath();c.moveTo(0,-3);c.quadraticCurveTo(1.5,-30,tx,ty);c.stroke();
    c.strokeStyle=lg(c,0,0,0,-54,[G[1],G[2]]);c.lineWidth=1.8;c.stroke();
    c.fillStyle=lg(c,-5,0,5,0,G);c.strokeStyle=OL;c.lineWidth=.9;c.beginPath();c.arc(-5,2,3.6,0,6.3);c.fill();c.stroke();c.strokeStyle=ac;c.lineWidth=.8;c.beginPath();c.arc(-5,2,1.6,0,6.3);c.stroke();
    const hx=tx+13+sw*3,hy=-26+Math.sin(t*2.4)*2.4;
    c.strokeStyle='#e8eef8';c.globalAlpha=.85;c.lineWidth=.7;c.beginPath();c.moveTo(tx,ty);c.quadraticCurveTo(tx+9+sw*2,ty+18,hx,hy);c.stroke();c.globalAlpha=1;
    c.save();hot(c,E,gl,br);c.strokeStyle=G[2];c.lineWidth=1.8;c.beginPath();c.moveTo(hx,hy);c.lineTo(hx,hy+6);c.arc(hx-2.4,hy+6,2.4,0,Math.PI*.95);c.stroke();c.restore();
    c.save();c.globalCompositeOperation='lighter';glow(c,hx-1,hy+11,9+Math.sin(t*5)*1.2,E.c,.7);c.restore();
    c.fillStyle=lg(c,hx-4,hy+8,hx+3,hy+15,['#ffffff',E.l,E.c]);c.beginPath();c.moveTo(hx-1,hy+7);c.quadraticCurveTo(hx-5,hy+13,hx-1,hy+16);c.quadraticCurveTo(hx+3,hy+13,hx-1,hy+7);c.fill();
    c.fillStyle='#1b1226';ell(c,hx-2.2,hy+11,.7,.9);ell(c,hx-.2,hy+11,.7,.9);
    wgem(c,0,6,1.1+br*.15)};

  /* Läutglocke: Bronzeglocke auf Griff, Klöppel schwingt, Schallringe */
  W.glocke=(c,h,E,M,t,hp,X)=>{const {R0,TS,G,ac,big,br}=X,gl=X.glow;
    c.translate(R0[0]+2,R0[1]-2);c.rotate(.08);markW(c,40);c.scale(big*.86,big*.86);
    const sw=Math.sin(t*3.2)*.16;
    rr(c,-1.7,-6,3.4,20,1.4);F(c,lg(c,-1.7,0,1.7,0,G),.8);
    rr(c,-4,12,8,3.4,1.6);F(c,lg(c,0,12,0,15,[G[2],G[0]]),.7);
    c.save();c.translate(0,-8);c.rotate(sw);hot(c,E,gl,br);
    c.beginPath();c.moveTo(-3.4,-12);c.bezierCurveTo(-4,-22,-16,-20,-15,-4);c.quadraticCurveTo(-18,-1,-19,2);c.lineTo(19,2);c.quadraticCurveTo(18,-1,15,-4);c.bezierCurveTo(16,-20,4,-22,3.4,-12);c.closePath();
    F(c,lg(c,-18,-18,18,2,[G[2],G[1],G[0]]),1);c.restore();
    c.save();c.translate(0,-8);c.rotate(sw);
    c.strokeStyle=ac;c.globalAlpha=.85;c.lineWidth=1.1;c.beginPath();c.moveTo(-16,-3);c.quadraticCurveTo(0,-1,16,-3);c.stroke();c.beginPath();c.moveTo(-14,-9);c.quadraticCurveTo(0,-7,14,-9);c.stroke();c.globalAlpha=.5;c.strokeStyle='#fff';c.lineWidth=1.3;c.beginPath();c.moveTo(-9,-16);c.quadraticCurveTo(-13,-10,-13,-5);c.stroke();c.globalAlpha=1;
    rr(c,-1.6,-27,3.2,5,1.2);F(c,lg(c,-1.6,0,1.6,0,G),.7);
    c.rotate(-sw*2.2);c.strokeStyle=OL;c.lineWidth=1.4;c.beginPath();c.moveTo(0,-6);c.lineTo(0,5);c.stroke();c.fillStyle=lg(c,-2.4,3,2.4,8,[G[2],G[0]]);c.beginPath();c.arc(0,6,2.6,0,6.3);c.fill();c.stroke();
    wgem(c,0,-14,1.4+br*.2);c.restore();
    c.save();c.globalCompositeOperation='lighter';c.strokeStyle=E.l;c.lineWidth=1;
    for(let i=0;i<2;i++){const q=(t*.9+i*.5)%1;c.globalAlpha=(1-q)*.55;c.beginPath();c.arc(0,-6,18+q*14,Math.PI*.1,Math.PI*.9);c.stroke()}c.restore()};

  /* Riesenschlüssel: Ring als Knauf, Schaft, großer gezackter Bart oben, leuchtendes Schloss-Siegel */
  W.schluessel=(c,h,E,M,t,hp,X)=>{const {R0,TS,G,ac,big,br}=X,gl=X.glow;
    c.translate(R0[0],R0[1]);c.rotate(.12);markW(c,48);c.scale(big,big);
    c.strokeStyle=OL;c.lineWidth=5.6;c.beginPath();c.arc(0,10,4.8,0,6.3);c.stroke();c.strokeStyle=lg(c,-5,5,5,15,[G[2],G[0]]);c.lineWidth=3.2;c.stroke();
    rr(c,-2,-34,4,42,1.4);F(c,lg(c,-2,0,2,0,G),.8);
    rr(c,-4.4,-8,8.8,3,1.2);F(c,lg(c,0,-8,0,-5,[G[2],G[1]]),.7);
    c.save();hot(c,E,gl,br);
    poly(c,[[2,-34],[16,-34],[16,-30],[11,-30],[11,-27],[16,-27],[16,-23],[10,-23],[10,-19],[16,-19],[16,-15],[2,-15]]);F(c,lg(c,2,-34,16,-15,[TS[2],TS[1],TS[0]]),1);c.restore();
    c.fillStyle=lg(c,-16,0,-2,0,[G[1],G[2]]);poly(c,[[-2,-40],[-9,-40],[-9,-35],[-6,-35],[-6,-30],[-9,-30],[-9,-25],[-2,-25]]);c.fill();c.strokeStyle=OL;c.lineWidth=1;c.stroke();
    c.save();c.translate(0,-38);c.rotate(t*.6);c.fillStyle=G[2];c.strokeStyle=OL;c.lineWidth=.9;poly(c,[[0,-6.4],[2,-2],[6.4,0],[2,2],[0,6.4],[-2,2],[-6.4,0],[-2,-2]]);c.fill();c.stroke();c.restore();
    c.globalAlpha=.85;c.strokeStyle=ac;c.lineWidth=.8;c.beginPath();c.moveTo(0,-30);c.lineTo(0,6);c.stroke();c.globalAlpha=1;
    wgem(c,0,-38,1.6+br*.2);spark(c,E,t,8,-32,9,2)};
})();
