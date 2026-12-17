/* Legendäre Kunst (ab 5★), Element Glut: „Phönix-Sturz“
   Fünf Akte: 1 Beschwörung · 2 Erwachen · 3 Entfesselung · 4 Einschlag · 5 Nachklang
   Rein optisch und akustisch. Die Schadenslogik bleibt in doArt() unverändert. */
const LEG=(()=>{
  const R=Math.random;let done=new Set();const stats={snd:0};
  const NAME={glut:'Phönix-Sturz',flut:'Gezeitenthron',hain:'Weltenbaum',sturm:'Donnerdrache',licht:'Himmelsklingen',schatten:'Leere',frost:'Gletscherdrache',erde:'Titanenfaust',zeit:'Zeitenstrom',aether:'Sternenfall',seuche:'Pestwolke'};
  const CRY={glut:['Brennt!','Für die Glut!','Flieg, Phönix!','Asche zu Asche!','Lodere auf!','Im Feuer geboren!','Verbrennt alles!','Nimm meine Flamme!','Erhebe dich!'],
    flut:['Die Flut ruft!','Reißt sie fort!','Im Namen der Gezeiten!','Wogen, erhebt euch!'],hain:['Wurzeln, packt zu!','Wachse, Urwald!','Die Natur erwacht!','Blüht und bindet!'],
    sturm:['Donner, hör mich!','Blitze, zu mir!','Der Himmel bricht!','Sturm, entfessle dich!'],licht:['Licht, richte!','Himmel, öffne dich!','Klingen des Lichts!','Strahlt hinab!'],
    schatten:['Verschlinge sie!','Die Leere ruft.','Dunkelheit, komm!','Nichts bleibt.'],
    frost:['Erstarrt!','Der Winter kommt!','Eis, zerbrich sie!','Stille, kalt und klar.','Gletscher, erwache!'],zeit:['Die Zeit steht still!','Zurück in die Vergangenheit!','Sand der Stunden, rinne!','Jetzt oder nie!'],aether:['Sterne, fallt!','Der Äther ruft!','Kosmos, antworte!','Licht der Leere!'],seuche:['Verfault!','Die Pest kommt!','Atmet das Gift!','Seuche, verschlinge sie!'],erde:['Erde, bebe!','Fels, zermalme sie!','Berge, erhebt euch!','Unerschütterlich!','Titan, schlag zu!']};
  const PAL={zeit:['#26d9c0','#9af5e0','#f0fff8'],aether:['#c040d8','#ff8ae0','#ffeefb'],seuche:['#7a9a1a','#c8e03a','#f4ffc0'],glut:['#ff8a2a','#ffd36a','#fff0b0'],flut:['#2a9aff','#7fe0ff','#e0fbff'],hain:['#3fcf5a','#a8ff8a','#f0ffd8'],sturm:['#ffd02a','#fff08a','#ffffff'],licht:['#ffe08a','#fff6d0','#ffffff'],schatten:['#9a4aff','#d09aff','#f0e0ff'],frost:['#5ac8ff','#bdeeff','#ffffff'],erde:['#c98a4a','#f0c27a','#fff3d0']};
  const BODY=['#ffd060','#ff9a3a','#ffb830'];
  const ok=h=>{try{return !!h&&h.r>=5&&!!NAME[h.el]&&save.opt.leg!==0&&!(save.opt.leg===2&&done.has(h.id))}catch(e){return false}};
  const name=el=>NAME[el]||'';
  const reset=()=>{done=new Set()};
  const nz=noise,T=tone;
  const seq=(fs,d,ty,v,g)=>fs.forEach((f,i)=>T(f,d,ty,v,0,i*g));
  const SND={
    glut:[()=>{T(55,.9,'sawtooth',.07,140);T(110,.9,'sine',.08,220);nz(.9,.12,'lowpass',200,1400)},
      ()=>{nz(.55,.16,'highpass',700,3600);T(880,.5,'sine',.05);T(1318,.5,'sine',.04,0,.06);T(1760,.4,'triangle',.03,0,.12)},
      ()=>{T(1900,.55,'sawtooth',.045,760);T(2500,.45,'triangle',.035,1100,.06);T(1700,.5,'sawtooth',.04,640,.42);nz(1,.14,'bandpass',350,2600,0,.8);T(300,1,'sawtooth',.03,900)},
      ()=>{T(150,.7,'sine',.22,32);T(75,.6,'square',.07,28);nz(.9,.22,'lowpass',1800,160);nz(.3,.14,'highpass',2500,6000)},
      ()=>{for(let i=0;i<14;i++)nz(.04+R()*.05,.05+R()*.05,'highpass',2000+R()*3000,0,i*.09+R()*.05)}],
    flut:[()=>{T(90,1,'sine',.09,180);nz(1,.09,'lowpass',300,1200)},
      ()=>{for(let i=0;i<6;i++)T(500+R()*600,.09,'sine',.035,900,i*.06);nz(.5,.06,'highpass',1500,4000)},
      ()=>{nz(.9,.14,'bandpass',200,1500,0,.8);T(300,1,'sine',.05,700);T(310,1,'sine',.04,720,.05)},
      ()=>{nz(.9,.22,'lowpass',3000,300);T(100,.6,'sine',.2,35);nz(.4,.12,'highpass',2500,6000)},
      ()=>{for(let i=0;i<9;i++)T(1200+R()*800,.06,'sine',.03,700,i*.13+R()*.05)}],
    hain:[()=>{T(70,1,'triangle',.08,120);nz(.9,.08,'bandpass',800,1500,0,.8)},
      ()=>{T(220,.08,'square',.05,110);T(240,.08,'square',.05,120,.12);nz(.4,.07,'highpass',2500,5000,.05)},
      ()=>{T(90,1.1,'sawtooth',.05,260);T(94,1.1,'sawtooth',.04,270,.03);nz(1,.09,'bandpass',500,1800,0,1.2)},
      ()=>{T(120,.5,'sine',.18,40);nz(.7,.2,'bandpass',1500,300);T(300,.2,'square',.04,100)},
      ()=>{for(let i=0;i<10;i++)nz(.05,.04,'bandpass',1800+R()*1500,0,i*.1+R()*.06)}],
    sturm:[()=>{nz(1.3,.14,'lowpass',160,700,0,.7,.2);T(48,1.2,'sine',.09,90);for(let i=0;i<4;i++)nz(.02,.05,'highpass',4000,0,.6+i*.1,1,.002)},
      ()=>{for(let i=0;i<7;i++){T(2400-i*220,.06,'square',.025,300,i*.05);nz(.03,.07,'highpass',4000+R()*3000,0,i*.05,1,.002)}T(300,.5,'sawtooth',.03,1800)},
      ()=>{SFX.bolt();setTimeout(()=>SFX.bolt(),230);setTimeout(()=>SFX.bolt(),470);nz(1.4,.12,'lowpass',300,1000,0,.7,.3);T(200,1.1,'sawtooth',.04,1400)},
      ()=>{SFX.thunder(2)},
      ()=>{for(let i=0;i<14;i++)nz(.025,.05,'highpass',3500+R()*3500,0,i*.09+R()*.06,1,.002);nz(2.2,.08,'lowpass',500,60,.1,.7,.1)}],
    licht:[()=>{[262,330,392,523].forEach(f=>{T(f,1.1,'sine',.04,f*1.01)})},
      ()=>{seq([1046,1318,1568,2093],.5,'sine',.04,.07)},
      ()=>{for(let i=0;i<8;i++){nz(.12,.06,'bandpass',3000,1200,i*.1,2);T(1500-i*80,.1,'triangle',.02,700,i*.1)}},
      ()=>{T(880,.8,'sine',.08,1760);nz(.8,.1,'highpass',4000,9000);seq([523,659,784,1046],.9,'triangle',.05,.04)},
      ()=>{for(let i=0;i<10;i++)T(2000+R()*1500,.12,'sine',.02,0,i*.12)}],
    schatten:[()=>{T(45,1.2,'sine',.1,70);T(47,1.2,'sine',.08,72)},
      ()=>{nz(.6,.1,'bandpass',200,2500,0,3);T(400,.6,'sine',.04,100)},
      ()=>{nz(.9,.1,'bandpass',1800,900,0,4);T(55,1,'sine',.08,40)},
      ()=>{T(200,.5,'sine',.15,30);nz(.7,.2,'lowpass',2000,80);T(60,.8,'sine',.2,25,.35)},
      ()=>{for(let i=0;i<6;i++)nz(.3,.03,'bandpass',900+R()*700,0,i*.2,5)}],
    frost:[()=>{T(1200,1.1,'sine',.04,1800);T(1810,1,'sine',.03,2400,.05);nz(.9,.05,'highpass',3500,7000)},
      ()=>{for(let i=0;i<7;i++)T(1500+R()*1800,.18,'sine',.03,0,i*.05);nz(.4,.08,'highpass',3000,8000)},
      ()=>{nz(1.1,.13,'bandpass',1800,500,0,2.5);T(180,1.1,'sawtooth',.04,60);T(900,.9,'triangle',.03,300,.1)},
      ()=>{T(2400,.15,'square',.06,300);nz(.25,.28,'highpass',2500,9000);T(120,.5,'sine',.22,40);for(let i=0;i<8;i++)T(1800+R()*2200,.1,'triangle',.04,600,i*.03)},
      ()=>{for(let i=0;i<10;i++)T(2400+R()*2200,.15,'sine',.02,0,i*.14+R()*.05)}],
    erde:[()=>{T(48,1.2,'sine',.14,36);nz(1,.1,'lowpass',250,90)},
      ()=>{nz(.5,.14,'lowpass',900,200);T(70,.5,'square',.05,50);T(140,.4,'triangle',.05,90,.1)},
      ()=>{T(60,1.1,'sawtooth',.06,28);nz(1.1,.16,'lowpass',500,80,0,1);T(38,1.2,'sine',.16,30)},
      ()=>{T(90,.6,'sine',.3,24);T(45,.9,'sine',.26,20,.05);nz(.9,.3,'lowpass',2200,100);nz(.5,.18,'bandpass',400,120)},
      ()=>{for(let i=0;i<8;i++){nz(.12,.06,'lowpass',700,150,i*.16+R()*.06);T(60+R()*40,.2,'sine',.05,45,i*.16)}}]
  };
  SND.zeit=[()=>{for(let i=0;i<8;i++)T(1400-i*30,.04,'square',.025,0,i*.11);T(80,1,'sine',.07,120)},
      ()=>{seq([880,1174,1568],.4,'sine',.04,.08);nz(.5,.05,'highpass',3500,7000)},
      ()=>{for(let i=0;i<12;i++)T(2000-i*60,.05,'triangle',.02,0,i*.07);nz(1.1,.08,'bandpass',900,1800,0,1.5)},
      ()=>{T(110,.7,'sine',.2,40);T(60,.8,'square',.06,30);nz(.7,.18,'lowpass',2200,150);seq([1568,1318,1046,784],.3,'sine',.04,.05)},
      ()=>{for(let i=0;i<9;i++)T(1500+R()*800,.08,'sine',.02,0,i*.12)}];
  SND.aether=[()=>{T(60,1.2,'sine',.08,140);T(62,1.2,'sine',.07,144);nz(1,.06,'bandpass',600,3000,0,2)},
      ()=>{seq([1318,1760,2349],.5,'sine',.035,.07);nz(.5,.06,'highpass',4000,8000)},
      ()=>{nz(1,.12,'lowpass',200,2400,0,.8);T(200,1,'sawtooth',.04,1500);T(1500,.8,'sine',.03,300,.2)},
      ()=>{T(90,.8,'sine',.26,22);nz(.9,.24,'lowpass',2600,120);for(let i=0;i<6;i++)T(2400-i*250,.08,'triangle',.03,0,i*.05)},
      ()=>{for(let i=0;i<10;i++)T(2200+R()*1200,.1,'sine',.02,0,i*.11)}];
  SND.seuche=[()=>{T(55,1,'sawtooth',.05,90);nz(1,.09,'bandpass',300,900,0,2)},
      ()=>{for(let i=0;i<7;i++){nz(.06,.07,'bandpass',500+R()*800,0,i*.07,3);T(200+R()*200,.06,'sine',.03,90,i*.07)}},
      ()=>{nz(1.2,.12,'lowpass',500,200,0,1);T(100,1,'sawtooth',.045,60);T(106,1,'sawtooth',.04,62,.03)},
      ()=>{T(80,.7,'sine',.18,30);nz(.8,.2,'lowpass',1500,150);for(let i=0;i<6;i++)nz(.06,.07,'bandpass',600+R()*900,0,i*.1,3)},
      ()=>{for(let i=0;i<8;i++){nz(.07,.05,'bandpass',800+R()*700,0,i*.14,3);T(180+R()*80,.1,'sine',.03,70,i*.14)}}];
  const snd=(el,i)=>{stats.snd++;try{SND[el][i]()}catch(e){}};
  const sf=f=>function(a,b,c,d,e,g,h,i){const d0=typeof CD==='number'?CD:0;try{return f(a,b,c,d,e,g,h,i)}catch(x){if(a&&a.restore&&typeof CD==='number'){while(CD>d0)a.restore();a.globalCompositeOperation='source-over';a.globalAlpha=1;a.shadowBlur=0}}};   /* feste Stelligkeit statt (...a): kein Argument-Array je Aufruf */
  /* Ablauf */
  async function run(h,T){done.add(h.id);const el=h.el,pa=PAL[el],
    hp=heroPos(h),s=hp.s,fc=foeC(),tp=T&&!T.dead?foePos(T):fc;
    /* Akt 1: Beschwörung */
    sf(()=>{snd(el,0);vib(25);camPunch(hp.x,hp.y-70*s,1.35,1.3);fx.push({k:'lg_sigil',el,x:hp.x,y:hp.y+14*s,s,t:0,d:1.55});tween(h,{oy:-34*s},450)})();await wait(760);
    /* Akt 2: Erwachen */
    sf(()=>{snd(el,1);flashW=Math.max(flashW,.25);fx.push({k:'lg_flare',el,x:hp.x+30*s,y:hp.y-76*s,s,t:0,d:.6});const L=CRY[el];float(Math.max(FW*.3,Math.min(FW*.7,hp.x+70)),hp.y-140*s,L[h.id%L.length],pa[1],22);shake=Math.max(shake,5);vib(30)})();await wait(520);
    /* Akt 3: Entfesselung */
    sf(()=>{camPunch(FW*.5,FH*.5,1,.2);snd(el,2);const al=alive(foes),ps=al.map(foePos),base={el,t:0,d:1.3,x0:hp.x,y0:hp.y-50*s,tx:tp.x,ty:tp.y-40*tp.s,sc:s,xs:ps.map(q=>q.x),ys:ps.map(q=>q.y),cx:fc.x,cy:fc.y+10*fc.s,cs:fc.s};
      fx.push(el==='glut'?{...base,k:'lg_phoenix',d:1.25,y0:hp.y-60*s,body:BODY[h.id%3]}:{...base,k:{flut:'lg_serpent',hain:'lg_tree',sturm:'lg_storm',licht:'lg_blades',schatten:'lg_rift',frost:'lg_glacier',erde:'lg_fist',zeit:'lg_clock',aether:'lg_stars',seuche:'lg_plague'}[el]});SKX.main(h,T)})();await wait(1080);
    /* Akt 4: Einschlag */
    sf(()=>{snd(el,3);flashW=el==='schatten'?.55:1;flashC=SKX.tint(el);shake=Math.max(shake,24);slowmo=.55;vib(90);camPunch(tp.x,tp.y-40*tp.s,1.22,.8);fx.push({k:'lg_ring',el,x:fc.x,y:fc.y+10*fc.s,s:fc.s,t:0,d:.95});
      for(const f of alive(foes)){const q=foePos(f);fx.push({k:'pillar',x:q.x,y:q.y,col:pa[0],t:0,d:.8});SKX.burst(el,q.x,q.y-34*q.s,q.s*1.3,1,.7)}})()}
  /* Akt 5: Nachklang */
  const after=sf(h=>{const hp=heroPos(h),el=h.el;snd(el,4);fx.push({k:'lg_halo',el,x:hp.x,y:hp.y-40*hp.s,s:hp.s,t:0,d:1.5});
    for(let i=0;i<Math.round(24*[1,.6,.3][GQ|0]);i++)SKX.spawnAt(el,hp.x+(R()-.5)*90,hp.y-R()*60,(R()-.5)*30,-40-R()*60,1+R()*.8,1.8+R()*2.2)});
  /* Zeichnen */
  const bez=(a,b,c,d,u)=>{const v=1-u;return v*v*v*a+3*v*v*u*b+3*v*u*u*c+u*u*u*d},dbz=(a,b,c,d,u)=>{const v=1-u;return 3*v*v*(b-a)+6*v*u*(c-b)+3*u*u*(d-c)};
  const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
  function drawPhoenix(c,f,W,H){const k=Math.min(1,f.t/f.d),u=ease(k),P1x=f.x0-80,P1y=f.y0-300,P2x=f.tx-240,P2y=Math.max(10,Math.min(f.y0,f.ty)-420);
    const pos=v=>[bez(f.x0,P1x,P2x,f.tx,v),bez(f.y0,P1y,P2y,f.ty,v)],[x,y]=pos(u),ang=Math.atan2(dbz(f.y0,P1y,P2y,f.ty,u),dbz(f.x0,P1x,P2x,f.tx,u)),S=(34+46*Math.sin(k*Math.PI*.9)+20*k)*Math.max(.8,f.sc),fl=Math.sin(f.t*19),al=k>.9?(1-k)/.1:1;
    c.save();c.globalCompositeOperation='lighter';
    for(let j=1;j<=14;j++){const v=Math.max(0,u-j*.028),[tx,ty]=pos(v);c.globalAlpha=al*(1-j/15)*.55;c.fillStyle=j%2?'#ff8a2a':'#ffd36a';c.beginPath();c.arc(tx,ty,S*.34*(1-j/17),0,6.3);c.fill()}
    c.restore();
    for(let i=0,n=Math.round(3*[1,.6,.3][GQ|0]);i<n;i++)SKX.spawnAt('glut',x+(Math.random()-.5)*S,y+(Math.random()-.5)*S*.6,-Math.cos(ang)*60+(Math.random()-.5)*50,-Math.sin(ang)*60+(Math.random()-.5)*50,.6+Math.random()*.5,2+Math.random()*3);
    c.save();c.translate(x,y);c.rotate(ang);c.globalAlpha=al;
    const wing=(m,fa)=>{c.save();c.scale(1,m);c.rotate(fa);const g=c.createRadialGradient(0,0,S*.1,-S*.9,-S*.8,S*1.7);g.addColorStop(0,'#fff6c8');g.addColorStop(.35,f.body);g.addColorStop(.7,'#ff4a1a');g.addColorStop(1,'#a0100000');c.fillStyle=g;c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(-S*.2,-S*1,-S*1.2,-S*1.45,-S*1.95,-S*.95);c.quadraticCurveTo(-S*1.5,-S*.78,-S*1.75,-S*.42);c.quadraticCurveTo(-S*1.15,-S*.4,-S*1.25,-S*.06);c.quadraticCurveTo(-S*.6,-S*.12,-S*.5,S*.06);c.closePath();c.fill();c.restore()};
    c.globalCompositeOperation='lighter';wing(1,-.15+fl*.5);wing(-.7,.1-fl*.35);
    c.globalCompositeOperation='source-over';
    const bg=c.createLinearGradient(-S*.7,0,S*.8,0);bg.addColorStop(0,'#ff5a1a');bg.addColorStop(.6,f.body);bg.addColorStop(1,'#fff3b0');c.fillStyle=bg;c.beginPath();c.ellipse(0,0,S*.78,S*.3,0,0,6.3);c.fill();
    c.beginPath();c.arc(S*.72,-S*.06,S*.23,0,6.3);c.fill();c.fillStyle='#ffe9a0';c.beginPath();c.moveTo(S*.9,-S*.12);c.lineTo(S*1.3,-S*.02);c.lineTo(S*.9,S*.06);c.closePath();c.fill();
    c.fillStyle='#3a0a00';c.beginPath();c.arc(S*.8,-S*.12,S*.045,0,6.3);c.fill();
    c.globalCompositeOperation='lighter';c.fillStyle='#ff7a2a';for(let i=0;i<4;i++){c.beginPath();c.moveTo(S*.6,-S*.2);c.quadraticCurveTo(S*.3-i*S*.17,-S*(.5+i*.12)+fl*S*.06,S*.02-i*S*.2,-S*(.34+i*.08));c.lineTo(S*.55,-S*.12);c.fill()}
    const gl=c.createRadialGradient(0,0,0,0,0,S*1.4);gl.addColorStop(0,'#ffd06a99');gl.addColorStop(1,'#ff5a0000');c.fillStyle=gl;c.fillRect(-S*1.4,-S*1.4,S*2.8,S*2.8);c.restore()}

  const pt=(f,u)=>{const P1x=f.x0-80,P1y=f.y0-220,P2x=f.tx-200,P2y=Math.max(10,Math.min(f.y0,f.ty)-300);return[bez(f.x0,P1x,P2x,f.tx,u),bez(f.y0,P1y,P2y,f.ty,u)]};
  function drawSerpent(c,f,W,H,storm){const k=Math.min(1,f.t/f.d),u=ease(k),al=k>.88?(1-k)/.12:1,pa=PAL[f.el],N=26;c.save();c.globalCompositeOperation='lighter';
    for(let j=N;j>=0;j--){const v=Math.max(0,u-j*.02),[x,y]=pt(f,v),w=storm?Math.sin(f.t*30+j)*5:Math.sin(f.t*9+j*.6)*10,r=(42+18*Math.sin(k*3.14))*(1-j/(N+8));
      const g=c.createRadialGradient(x,y+w,0,x,y+w,r);g.addColorStop(0,pa[2]+'ee');g.addColorStop(.45,pa[1]+'aa');g.addColorStop(1,pa[0]+'00');c.globalAlpha=al*(1-j/(N+4))*.95;c.fillStyle=g;c.beginPath();c.arc(x,y+w,r,0,6.3);c.fill();
      if(j%3===0&&storm){c.strokeStyle=pa[2];c.lineWidth=1.6;c.beginPath();c.moveTo(x,y+w);c.lineTo(x+(R()-.5)*50,y+w+(R()-.5)*50);c.stroke()}}
    const [hx,hy]=pt(f,u),[nx,ny]=pt(f,Math.max(0,u-.03)),a=Math.atan2(hy-ny,hx-nx),S=62;c.globalAlpha=al;c.translate(hx,hy);c.rotate(a);
    c.fillStyle=pa[1];c.beginPath();c.moveTo(-S*.4,-S*.45);c.quadraticCurveTo(S*.5,-S*.6,S*1.1,-S*.1);c.lineTo(S*.7,S*.05);c.lineTo(S*1.1,S*.25);c.quadraticCurveTo(S*.4,S*.5,-S*.4,S*.45);c.closePath();c.fill();
    c.fillStyle=pa[2];c.beginPath();c.arc(S*.25,-S*.15,S*.1,0,6.3);c.fill();c.strokeStyle=pa[0];c.lineWidth=3;for(let i=0;i<3;i++){c.beginPath();c.moveTo(-S*.3,-S*.4);c.quadraticCurveTo(-S*(.7+i*.3),-S*(.9+i*.2),-S*(1+i*.4),-S*(.5+i*.3));c.stroke()}
    c.restore();if(!(R()>.4))SKX.spawnAt(f.el,hx+(R()-.5)*30,hy+(R()-.5)*30,(R()-.5)*80,(R()-.5)*80+(storm?0:40),.5+R()*.4,2+R()*2.5)}
  function bolt(c,x0,y0,x1,y1,seed,w){const pts=[[x0,y0]],n=7;let s=seed;const rnd=()=>{s=(s*9301+49297)%233280;return s/233280-.5};
    for(let i=1;i<n;i++){const u=i/n;pts.push([x0+(x1-x0)*u+rnd()*46,y0+(y1-y0)*u+rnd()*18])}pts.push([x1,y1]);
    for(const [lw,col,al] of [[w*3,'#ffd02a',.35],[w,'#ffffff',1]]){c.globalAlpha=al;c.strokeStyle=col;c.lineWidth=lw;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()}}
  function drawStorm(c,f,W,H){const k=Math.min(1,f.t/f.d),cl=Math.min(1,k*4)*(k>.9?(1-k)/.1:1);c.save();
    c.globalAlpha=cl*.8;const g=c.createLinearGradient(0,0,0,H*.4);g.addColorStop(0,'#101028');g.addColorStop(1,'#10102800');c.fillStyle=g;c.fillRect(0,0,W,H*.4);
    c.globalCompositeOperation='lighter';const fl=Math.floor(f.t*16);
    f.xs.forEach((x,i)=>{if(k>.2+i*.06&&k<.85)bolt(c,x+(i%2?30:-30),0,x,f.ys[i]-20,fl*7+i*31,2.2)});
    c.restore();if(k>.3)drawSerpent(c,{...f,t:f.t-f.d*.28,d:f.d*.72},W,H,true)}
  function drawBlades(c,f,W,H){const k=Math.min(1,f.t/f.d),n=10;c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<n;i++){const dl=.05+i*.055,v=Math.max(0,Math.min(1,(k-dl)/.34));if(v<=0)continue;const ti=i%f.xs.length,tx=f.xs[ti]+((i*37)%50-25),ty=f.ys[ti]-10+((i*17)%20),sx=tx+(i%2?90:-90),sy=-60,e=v*v,x=sx+(tx-sx)*e,y=sy+(ty-sy)*e,a=Math.atan2(ty-sy,tx-sx);
      c.save();c.translate(x,y);c.rotate(a);c.globalAlpha=v<1?1:Math.max(0,1-(k-dl-.34)/.2);const L=104,g=c.createLinearGradient(-L,0,L*.3,0);g.addColorStop(0,'#ffe08a00');g.addColorStop(.5,'#ffe08acc');g.addColorStop(1,'#ffffff');c.fillStyle=g;
      c.beginPath();c.moveTo(L*.7,0);c.lineTo(0,-10);c.lineTo(-L,0);c.lineTo(0,10);c.closePath();c.fill();c.fillStyle='#fff';c.fillRect(-5,-15,8,30);c.restore();
      if(v>=1&&k-dl-.34<.18){const q=(k-dl-.34)/.18;c.globalAlpha=1-q;c.strokeStyle='#fff6d0';c.lineWidth=3*(1-q);c.beginPath();c.ellipse(tx,ty,10+q*34,(10+q*34)*.5,0,0,6.3);c.stroke()}}
    c.restore()}
  function drawRift(c,f,W,H){const k=Math.min(1,f.t/f.d),op=Math.min(1,k*3)*(k>.9?(1-k)/.1:1),rx=16+Math.min(1,k*1.5)*64,ry=50+Math.min(1,k*1.5)*110,x=f.cx,y=f.cy-60*f.cs;c.save();
    c.globalAlpha=op*.55;c.fillStyle='#0a0018';c.fillRect(0,0,W,H);c.globalAlpha=op;
    const g=c.createRadialGradient(x,y,2,x,y,Math.max(rx,ry));g.addColorStop(0,'#000');g.addColorStop(.6,'#1a0033');g.addColorStop(1,'#9a4aff00');c.fillStyle=g;c.beginPath();c.ellipse(x,y,rx,ry,0,0,6.3);c.fill();
    c.globalCompositeOperation='lighter';c.strokeStyle='#d09aff';c.lineWidth=4;c.globalAlpha=op*.9;c.beginPath();c.ellipse(x,y,rx,ry,0,0,6.3);c.stroke();c.strokeStyle='#f0e0ff';c.lineWidth=1.5;c.beginPath();c.ellipse(x,y,rx*.96,ry*.96,0,0,6.3);c.stroke();
    c.strokeStyle='#7a2ad0';c.lineWidth=7;c.lineCap='round';for(let i=0;i<8;i++){const a=i/8*6.283+.4,r0=Math.min(1,k*1.4),ex=x+Math.cos(a)*(rx+160*r0),ey=y+Math.sin(a)*(ry*.8+120*r0)+Math.sin(f.t*5+i)*14;
      c.globalAlpha=op*.7;c.beginPath();c.moveTo(x+Math.cos(a)*rx*.5,y+Math.sin(a)*ry*.5);c.bezierCurveTo(x+Math.cos(a+.6)*rx*1.4,y+Math.sin(a+.6)*ry*1.1,ex-Math.sin(a)*40,ey+Math.cos(a)*40,ex,ey);c.stroke();
      c.lineWidth=2;for(let q=-1;q<=1;q++){c.beginPath();c.moveTo(ex,ey);c.lineTo(ex+Math.cos(a+q*.5)*22,ey+Math.sin(a+q*.5)*22);c.stroke()}c.lineWidth=7}
    c.restore();if(R()>.3)for(let i=0;i<2;i++){const a=R()*6.28,r=140+R()*120;SKX.spawnAt('schatten',x+Math.cos(a)*r,y+Math.sin(a)*r*.7,-Math.cos(a)*r*1.6,-Math.sin(a)*r*1.1,.5,2+R()*2.5)}}
  function drawTree(c,f,W,H){const k=Math.min(1,f.t/f.d),g=ease(Math.min(1,k/.7)),al=k>.86?(1-k)/.14:1,x=f.cx,y=f.cy,Ht=Math.min(H*.6,330)*g;c.save();c.globalAlpha=al;
    c.strokeStyle='#3fcf5a';c.lineCap='round';f.xs.forEach((tx,i)=>{const q=Math.min(1,k/.5);c.lineWidth=6;c.beginPath();for(let j=0;j<=24*q;j++){const u=j/24,px=f.x0+(tx-f.x0)*u,py=f.y0+80+(f.ys[i]-f.y0-80)*u+Math.sin(u*9+i)*16-Math.sin(u*Math.PI)*30;j?c.lineTo(px,py):c.moveTo(px,py)}c.stroke();
      c.lineWidth=2;c.strokeStyle='#a8ff8a';c.stroke();c.strokeStyle='#3fcf5a'});
    const tg=c.createLinearGradient(x-20,0,x+20,0);tg.addColorStop(0,'#4a2a10');tg.addColorStop(.5,'#8a5a2a');tg.addColorStop(1,'#3a1e0a');c.fillStyle=tg;c.beginPath();c.moveTo(x-26,y);c.quadraticCurveTo(x-14,y-Ht*.5,x-9,y-Ht);c.lineTo(x+9,y-Ht);c.quadraticCurveTo(x+14,y-Ht*.5,x+26,y);c.closePath();c.fill();
    c.strokeStyle='#6a4018';c.lineCap='round';for(let i=0;i<6;i++){const sd=i%2?1:-1,hy=y-Ht*(.45+i*.09),len=(60+i*8)*g;c.lineWidth=9-i;c.beginPath();c.moveTo(x,hy);c.quadraticCurveTo(x+sd*len*.5,hy-20,x+sd*len,hy-len*.35);c.stroke()}
    c.globalCompositeOperation='lighter';for(let i=0;i<11;i++){const a=i/11*6.283,r=(70+((i*29)%40))*g,bx=x+Math.cos(a)*r*1.1,by=y-Ht-20+Math.sin(a)*r*.55,rr=(46+((i*13)%20))*g;const gg=c.createRadialGradient(bx,by,0,bx,by,rr);gg.addColorStop(0,'#c8ffa0cc');gg.addColorStop(.6,'#3fcf5a88');gg.addColorStop(1,'#1a8a3a00');c.fillStyle=gg;c.beginPath();c.arc(bx,by,rr,0,6.3);c.fill()}
    c.restore();if(k>.4&&R()>.4)SKX.spawnAt('hain',x+(R()-.5)*220,y-Ht+(R()-.5)*60,(R()-.5)*40,20+R()*40,1+R()*.5,2+R()*2)}
  /* Frost: Gletscherdrache – Eisdrache stürzt heran, Eiszapfen brechen unter den Gegnern hervor */
  function drawGlacier(c,f,W,H){const k=Math.min(1,f.t/f.d),u=ease(Math.min(1,k/.78)),al=k>.9?(1-k)/.1:1,pa=PAL.frost,N=22;c.save();c.globalCompositeOperation='lighter';
    if(GQ<2){c.globalAlpha=Math.min(1,k*3)*al*.25;c.fillStyle='#bfeaff';c.fillRect(0,0,W,H)}
    for(let j=N;j>=0;j--){const v=Math.max(0,u-j*.022),[x,y]=pt(f,v),w=Math.sin(f.t*7+j*.7)*8,r=(30+14*Math.sin(k*3.14))*(1-j/(N+8));
      c.globalAlpha=al*(1-j/(N+3))*.9;const g=c.createRadialGradient(x,y+w,0,x,y+w,r);g.addColorStop(0,'#ffffffee');g.addColorStop(.5,pa[1]+'aa');g.addColorStop(1,pa[0]+'00');c.fillStyle=g;c.beginPath();c.arc(x,y+w,r,0,6.3);c.fill();
      if(j%2===0){c.save();c.translate(x,y+w);c.rotate(j*.5+f.t*2);c.fillStyle=pa[2];c.globalAlpha=al*(1-j/(N+3))*.8;const q=r*.5;c.beginPath();c.moveTo(0,-q);c.lineTo(q*.5,0);c.lineTo(0,q);c.lineTo(-q*.5,0);c.closePath();c.fill();c.restore()}}
    const [hx,hy]=pt(f,u),[nx,ny]=pt(f,Math.max(0,u-.03)),a=Math.atan2(hy-ny,hx-nx),S=58;c.globalAlpha=al;c.save();c.translate(hx,hy);c.rotate(a);
    const hg=c.createLinearGradient(-S*.4,-S*.5,S*1.1,S*.3);hg.addColorStop(0,pa[0]);hg.addColorStop(.55,pa[1]);hg.addColorStop(1,'#ffffff');c.fillStyle=hg;
    c.beginPath();c.moveTo(-S*.4,-S*.45);c.lineTo(S*.3,-S*.62);c.lineTo(S*1.15,-S*.1);c.lineTo(S*.72,S*.04);c.lineTo(S*1.1,S*.28);c.lineTo(S*.2,S*.5);c.lineTo(-S*.4,S*.4);c.closePath();c.fill();
    c.fillStyle=pa[2];for(let i=0;i<4;i++){c.beginPath();c.moveTo(-S*(.1+i*.18),-S*.5);c.lineTo(-S*(.25+i*.2),-S*(1.05+i*.12));c.lineTo(-S*(.02+i*.18),-S*.52);c.closePath();c.fill()}
    c.fillStyle='#e8fbff';c.beginPath();c.arc(S*.32,-S*.2,S*.1,0,6.3);c.fill();c.fillStyle='#1d5f8a';c.beginPath();c.arc(S*.34,-S*.2,S*.04,0,6.3);c.fill();
    c.restore();
    if(k>.62){const q=Math.min(1,(k-.62)/.3);f.xs.forEach((x,i)=>{const y=f.ys[i]+6,hh=(70+((i*23)%40))*q,sp=[-26,0,28];c.globalAlpha=al;
      sp.forEach((o,j)=>{const hj=hh*(j===1?1:.62),bw=13;const g=c.createLinearGradient(0,y,0,y-hj);g.addColorStop(0,pa[0]+'dd');g.addColorStop(1,'#ffffff');c.fillStyle=g;c.beginPath();c.moveTo(x+o-bw,y);c.lineTo(x+o+(j-1)*5,y-hj);c.lineTo(x+o+bw,y);c.closePath();c.fill()})})}
    c.restore();if(R()>.4)SKX.spawnAt('frost',hx+(R()-.5)*40,hy+(R()-.5)*40,(R()-.5)*70,(R()-.5)*50+30,.6+R()*.4,2+R()*2.5)}
  /* Erde: Titanenfaust – eine Felsenfaust schlägt von oben ein, Risse laufen über den Boden */
  function drawClock(c,f,W,H){const k=Math.min(1,f.t/f.d),al=k>.9?(1-k)/.1:1,e=ease(Math.min(1,k/.5)),pa=PAL.zeit,x=f.cx,y=Math.max(110,f.cy-120*f.cs),Rd=Math.min(W*.36,175)*(.5+.5*e);c.save();
    c.globalAlpha=al*.4*Math.min(1,k*4);c.fillStyle='#021a18';c.fillRect(0,0,W,H);
    c.globalCompositeOperation='lighter';c.globalAlpha=al;
    const g=c.createRadialGradient(x,y,Rd*.2,x,y,Rd*1.25);g.addColorStop(0,pa[2]+'44');g.addColorStop(.7,pa[0]+'55');g.addColorStop(1,pa[0]+'00');c.fillStyle=g;c.beginPath();c.arc(x,y,Rd*1.25,0,6.3);c.fill();
    c.strokeStyle=pa[1];c.lineWidth=5;c.beginPath();c.arc(x,y,Rd,0,6.3);c.stroke();c.lineWidth=2;c.strokeStyle=pa[2];c.beginPath();c.arc(x,y,Rd*.9,0,6.3);c.stroke();
    for(let i=0;i<12;i++){const a=i/12*6.283-1.5708;c.lineWidth=i%3?2:4;c.beginPath();c.moveTo(x+Math.cos(a)*Rd*.8,y+Math.sin(a)*Rd*.8);c.lineTo(x+Math.cos(a)*Rd*.9,y+Math.sin(a)*Rd*.9);c.stroke()}
    c.lineCap='round';const back=-e*6.283*2;c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(back*.08-1.5708)*Rd*.5,y+Math.sin(back*.08-1.5708)*Rd*.5);c.stroke();
    c.lineWidth=3;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(back-1.5708)*Rd*.78,y+Math.sin(back-1.5708)*Rd*.78);c.stroke();
    if(k>.35){const q=Math.min(1,(k-.35)/.4);f.xs.forEach((tx,i)=>{const ty=f.ys[i];for(let j=0;j<10;j++){const u=((f.t*1.8+j/10+i*.13)%1)*q,px=x+(tx-x)*u+Math.sin(u*9+j)*6,py=y+(ty-20-y)*u;c.globalAlpha=al*(1-u*.4)*.9;c.fillStyle=j%2?pa[2]:pa[1];c.fillRect(px-1.2,py-1.2,2.4,2.4+u*3)}})}
    if(k>.55){const q=(k-.55)/.45;for(let i=0;i<3;i++){const r=(q*1.1-i*.18)*Rd*1.6;if(r<=0)continue;c.globalAlpha=al*(1-q)*.6;c.strokeStyle=pa[1];c.lineWidth=3;c.beginPath();c.ellipse(f.cx,f.cy+10*f.cs,r,r*.34,0,0,6.3);c.stroke()}}
    c.restore();if(R()>.5)SKX.spawnAt('zeit',x+(R()-.5)*Rd*1.6,y+(R()-.5)*Rd*1.4,(R()-.5)*30,20+R()*50,.7+R()*.5,2+R()*2)}
  function drawStars(c,f,W,H){const k=Math.min(1,f.t/f.d),al=k>.9?(1-k)/.1:1,pa=PAL.aether;c.save();
    c.globalAlpha=al*.55*Math.min(1,k*4);c.fillStyle='#0c0224';c.fillRect(0,0,W,H);c.globalCompositeOperation='lighter';
    for(let i=0;i<26;i++){const x=(i*97.3)%W,y=(i*53.1)%(H*.7),tw=.5+.5*Math.sin(f.t*9+i);c.globalAlpha=al*tw*.8;star4(c,x,y,1+tw*2,i%2?pa[2]:pa[1])}
    const N=14;for(let i=0;i<N;i++){const ti=i%f.xs.length,d=.06+i*.045,v=Math.max(0,Math.min(1,(k-d)/.34));if(v<=0)continue;const tx=f.xs[ti]+((i*29)%44-22),ty=f.ys[ti]-6+((i*11)%16),sx=tx+150+(i%3)*40,sy=-50,e2=v*v,x=sx+(tx-sx)*e2,y=sy+(ty-sy)*e2,a=Math.atan2(ty-sy,tx-sx);
      c.save();c.translate(x,y);c.rotate(a);c.globalAlpha=v<1?al:Math.max(0,al*(1-(k-d-.34)/.18));const L=120;const g=c.createLinearGradient(-L,0,6,0);g.addColorStop(0,pa[0]+'00');g.addColorStop(.6,pa[1]+'cc');g.addColorStop(1,'#ffffff');c.fillStyle=g;
      c.beginPath();c.moveTo(8,0);c.lineTo(-L,-5);c.lineTo(-L,5);c.closePath();c.fill();c.restore();star4(c,x,y,7+(i%3)*2,'#ffffff');
      if(v>=1&&k-d-.34<.2){const q=(k-d-.34)/.2;c.globalAlpha=al*(1-q);c.strokeStyle=pa[2];c.lineWidth=3*(1-q);c.beginPath();c.ellipse(tx,ty,10+q*40,(10+q*40)*.4,0,0,6.3);c.stroke();for(let j=0;j<6;j++){const aa=j*1.047+q;c.beginPath();c.moveTo(tx+Math.cos(aa)*(10+q*20),ty+Math.sin(aa)*(10+q*20)*.5);c.lineTo(tx+Math.cos(aa)*(24+q*46),ty+Math.sin(aa)*(24+q*46)*.5);c.stroke()}}}
    c.restore()}
  function drawPlague(c,f,W,H){const k=Math.min(1,f.t/f.d),al=k>.9?(1-k)/.1:1,e=ease(Math.min(1,k/.55)),pa=PAL.seuche;c.save();
    c.globalAlpha=al*.35*Math.min(1,k*3);c.fillStyle='#0c1404';c.fillRect(0,0,W,H);
    c.globalCompositeOperation='lighter';
    f.xs.forEach((tx,i)=>{const ty=f.ys[i]-30,r=(60+50*e)*Math.max(.8,f.cs);const g=c.createRadialGradient(tx,ty,4,tx,ty,r);g.addColorStop(0,pa[2]+'aa');g.addColorStop(.5,pa[1]+'77');g.addColorStop(1,pa[0]+'00');c.globalAlpha=al*Math.min(1,k*3)*.85;c.fillStyle=g;c.beginPath();c.arc(tx,ty,r,0,6.3);c.fill();
      for(let j=0;j<9;j++){const a=f.t*2.2+j*.7+i,rr=r*(.35+.5*((j*37)%10)/10),bx=tx+Math.cos(a)*rr,by=ty+Math.sin(a)*rr*.6-((f.t*40+j*13)%60);c.globalAlpha=al*.8;c.strokeStyle=pa[2];c.lineWidth=1.3;c.beginPath();c.arc(bx,by,3+((j*5)%5),0,6.3);c.stroke()}});
    const cx=f.x0+(f.cx-f.x0)*e,cy=f.y0+(f.cy-60*f.cs-f.y0)*e;for(let j=0;j<14;j++){const u=((f.t*1.5+j/14)%1),a=j*.9+f.t*3,rr=30+u*120*e;c.globalAlpha=al*(1-u)*.7;c.fillStyle=j%2?pa[1]:pa[2];const px=cx+Math.cos(a)*rr*.9,py=cy+Math.sin(a)*rr*.5;c.beginPath();c.arc(px,py,3+u*5,0,6.3);c.fill()}
    c.restore();if(R()>.4)f.xs.forEach((tx,i)=>SKX.spawnAt('seuche',tx+(R()-.5)*50,f.ys[i]-R()*50,(R()-.5)*30,-30-R()*40,.7+R()*.5,2+R()*2.4))}
  function drawFist(c,f,W,H){const k=Math.min(1,f.t/f.d),pa=PAL.erde,al=k>.9?(1-k)/.1:1,drop=ease(Math.min(1,k/.62)),x=f.cx,gy=f.cy+4*f.cs,Wd=Math.min(W*.34,190)*Math.max(.8,f.cs);
    c.save();c.globalAlpha=al;
    const fy=-Wd*1.4+(gy-Wd*.7+Wd*1.4)*drop;c.globalAlpha=al*Math.min(1,k*5)*.5;c.fillStyle='#000';c.beginPath();c.ellipse(x,gy,Wd*.8*drop,Wd*.18*drop,0,0,6.3);c.fill();
    c.globalAlpha=al;const g=c.createLinearGradient(x-Wd/2,0,x+Wd/2,0);g.addColorStop(0,'#6a4420');g.addColorStop(.5,'#b98a52');g.addColorStop(1,'#4a2c10');c.fillStyle=g;
    c.beginPath();c.moveTo(x-Wd*.38,fy-Wd*.9);c.lineTo(x+Wd*.38,fy-Wd*.9);c.lineTo(x+Wd*.42,fy);c.lineTo(x+Wd*.5,fy+Wd*.35);c.lineTo(x+Wd*.3,fy+Wd*.68);c.lineTo(x-Wd*.3,fy+Wd*.68);c.lineTo(x-Wd*.5,fy+Wd*.35);c.lineTo(x-Wd*.42,fy);c.closePath();c.fill();
    c.strokeStyle='#2a1808';c.lineWidth=3;c.stroke();
    for(let i=0;i<4;i++){const kx=x-Wd*.36+i*Wd*.24;c.fillStyle=i%2?'#c89a60':'#a8783a';c.beginPath();c.ellipse(kx+Wd*.06,fy+Wd*.05,Wd*.11,Wd*.14,0,0,6.3);c.fill();c.stroke()}
    c.strokeStyle='#2a1808';c.lineWidth=2;c.beginPath();c.moveTo(x-Wd*.2,fy-Wd*.6);c.lineTo(x-Wd*.08,fy-Wd*.3);c.lineTo(x-Wd*.18,fy-Wd*.1);c.moveTo(x+Wd*.22,fy-Wd*.5);c.lineTo(x+Wd*.1,fy-Wd*.25);c.stroke();
    c.globalCompositeOperation='lighter';c.fillStyle=pa[1]+'44';c.fillRect(x-Wd*.3,fy-Wd*.9,Wd*.08,Wd*1.5);
    c.globalCompositeOperation='source-over';
    if(k>.6){const q=Math.min(1,(k-.6)/.3);c.strokeStyle='#2a1808';c.lineWidth=4;c.lineCap='round';for(let i=0;i<9;i++){const a=i/9*6.283+.3,L=(80+((i*31)%70))*q*Math.max(.8,f.cs);c.beginPath();c.moveTo(x,gy);let px=x,py=gy;for(let j=1;j<=5;j++){px+=Math.cos(a+Math.sin(i*j)*.35)*L/5;py+=Math.sin(a+Math.sin(i*j)*.35)*L/5*.34;c.lineTo(px,py)}c.stroke()}
      f.xs.forEach((tx,i)=>{const y=f.ys[i]+6,hh=(52+((i*19)%36))*q;c.fillStyle=i%2?'#a8783a':'#8a5a28';c.beginPath();c.moveTo(tx-20,y);c.lineTo(tx-8,y-hh);c.lineTo(tx+6,y-hh*.7);c.lineTo(tx+20,y);c.closePath();c.fill();c.strokeStyle='#2a1808';c.lineWidth=2;c.stroke()})}
    c.restore();if(k>.58&&R()>.3)SKX.spawnAt('erde',x+(R()-.5)*Wd,gy-R()*20,(R()-.5)*160,-90-R()*120,.8+R()*.5,2+R()*3)}
  const drawFx=sf((c,f,W,H)=>{const k=Math.min(1,Math.max(0,f.t/f.d));if(f.t<0)return;const el=f.el||'glut',pa=PAL[el];
    if(f.k==='lg_phoenix'){drawPhoenix(c,f,W,H);return}
    if(f.k==='lg_serpent'){drawSerpent(c,f,W,H,false);return}
    if(f.k==='lg_storm'){drawStorm(c,f,W,H);return}
    if(f.k==='lg_blades'){drawBlades(c,f,W,H);return}
    if(f.k==='lg_rift'){drawRift(c,f,W,H);return}
    if(f.k==='lg_tree'){drawTree(c,f,W,H);return}
    if(f.k==='lg_glacier'){drawGlacier(c,f,W,H);return}
    if(f.k==='lg_fist'){drawFist(c,f,W,H);return}
    if(f.k==='lg_clock'){drawClock(c,f,W,H);return}
    if(f.k==='lg_stars'){drawStars(c,f,W,H);return}
    if(f.k==='lg_plague'){drawPlague(c,f,W,H);return}
    c.save();c.globalCompositeOperation='lighter';
    if(f.k==='lg_sigil'){const al=Math.min(1,k/.15)*Math.min(1,(1-k)/.3),s=f.s,rot=f.t*1.6;c.globalAlpha=al*.85;c.save();c.translate(f.x,f.y);c.scale(1,.38);
      for(const [r,w,col] of [[78*s,3,pa[0]],[56*s,2,pa[1]],[34*s,2,pa[2]]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,6.3);c.stroke()}
      c.rotate(rot);c.strokeStyle=pa[1];c.lineWidth=2;for(let i=0;i<24;i++){const a=i/24*6.283;c.beginPath();c.moveTo(Math.cos(a)*62*s,Math.sin(a)*62*s);c.lineTo(Math.cos(a)*(i%2?72:78)*s,Math.sin(a)*(i%2?72:78)*s);c.stroke()}
      c.rotate(-rot*2);c.strokeStyle=pa[2];const poly=el==='licht'||el==='erde'?4:el==='hain'?5:el==='frost'?6:3;for(let t=0;t<2;t++){c.beginPath();for(let i=0;i<poly;i++){const a=i*6.283/poly+t*3.1416/poly;c[i?'lineTo':'moveTo'](Math.cos(a)*50*s,Math.sin(a)*50*s)}c.closePath();c.stroke()}
      c.restore();
      const hh=150*s*(.5+.5*Math.min(1,k/.4)),g=c.createLinearGradient(0,f.y,0,f.y-hh);g.addColorStop(0,pa[0]+'cc');g.addColorStop(.6,pa[0]+'66');g.addColorStop(1,pa[0]+'00');c.globalAlpha=al*(.7+.3*Math.sin(f.t*25));c.fillStyle=g;c.fillRect(f.x-26*s,f.y-hh,52*s,hh)}
    else if(f.k==='lg_flare'){c.globalAlpha=(1-k)*.9;const g=c.createRadialGradient(f.x,f.y,0,f.x,f.y,70*f.s*(.4+k));g.addColorStop(0,pa[2]+'ee');g.addColorStop(.3,pa[1]+'cc');g.addColorStop(1,pa[0]+'00');c.fillStyle=g;c.fillRect(f.x-90*f.s,f.y-90*f.s,180*f.s,180*f.s);
      c.strokeStyle=pa[2];c.lineWidth=2.5;for(let i=0;i<8;i++){const a=i*.785+k*.6,r1=14*f.s,r2=(30+80*k)*f.s*(i%2?.7:1);c.beginPath();c.moveTo(f.x+Math.cos(a)*r1,f.y+Math.sin(a)*r1);c.lineTo(f.x+Math.cos(a)*r2,f.y+Math.sin(a)*r2);c.stroke()}
      if(GQ<2){c.globalAlpha=(1-k)*.18;c.fillStyle=pa[0];c.fillRect(0,0,W,H)}}
    else if(f.k==='lg_ring'){const inv=el==='schatten',kk=inv?1-k:k,rx=40+kk*W*.46,ry=rx*.34;c.globalAlpha=Math.min(1,(1-k)*1.5);c.strokeStyle=pa[0];c.lineWidth=14*(1-k)+3;c.beginPath();c.ellipse(f.x,f.y,rx,ry,0,0,6.3);c.stroke();c.strokeStyle=pa[2];c.lineWidth=4*(1-k)+1;c.beginPath();c.ellipse(f.x,f.y,rx*.96,ry*.96,0,0,6.3);c.stroke();
      const n=24;
      if(el==='glut'||el==='flut')for(let i=0;i<n;i++){const a=i/n*6.283+k*.8,px=f.x+Math.cos(a)*rx,py=f.y+Math.sin(a)*ry,hgt=(40+((i*37)%50))*(1-k)*(.7+.3*Math.sin(f.t*30+i))*f.s;
        const g=c.createLinearGradient(0,py,0,py-hgt);g.addColorStop(0,pa[1]+'cc');g.addColorStop(1,pa[0]+'00');c.fillStyle=g;c.beginPath();c.moveTo(px-7*f.s,py);if(el==='glut')c.quadraticCurveTo(px,py-hgt*.5,px+(i%3-1)*5,py-hgt);else c.arc(px,py-hgt*.5,hgt*.28,0,6.3);c.quadraticCurveTo(px+4,py-hgt*.4,px+7*f.s,py);c.fill()}
      else if(el==='frost')for(let i=0;i<n;i++){const a=i/n*6.283+k*.5,px=f.x+Math.cos(a)*rx,py=f.y+Math.sin(a)*ry,hgt=(30+((i*37)%46))*(1-k)*f.s;const g=c.createLinearGradient(0,py,0,py-hgt);g.addColorStop(0,pa[0]+'cc');g.addColorStop(1,'#ffffff');c.fillStyle=g;c.beginPath();c.moveTo(px-5*f.s,py);c.lineTo(px,py-hgt);c.lineTo(px+5*f.s,py);c.closePath();c.fill()}
      else if(el==='erde')for(let i=0;i<n;i++){const a=i/n*6.283,px=f.x+Math.cos(a)*rx,py=f.y+Math.sin(a)*ry-((i*13)%20)*(1-k),r2=(6+((i*7)%7))*f.s*(1-k*.6);c.fillStyle=i%2?pa[1]:pa[0];c.beginPath();c.moveTo(px-r2,py);c.lineTo(px-r2*.3,py-r2*1.4);c.lineTo(px+r2*.8,py-r2);c.lineTo(px+r2,py);c.closePath();c.fill()}
      else if(el==='hain')for(let i=0;i<18;i++){const a=i/18*6.283,u=k,px=f.x+Math.cos(a)*rx*u,py=f.y+Math.sin(a)*ry*u-u*60;c.save();c.translate(px,py);c.rotate(a+k*4);c.fillStyle=i%2?pa[1]:pa[0];c.beginPath();c.ellipse(0,0,9,4,0,0,6.3);c.fill();c.restore()}
      else if(el==='sturm'){c.strokeStyle='#fff';c.lineWidth=2.4;for(let i=0;i<12;i++){const a=i/12*6.283+(Math.floor(f.t*20)%3)*.1,r1=rx*.2,r2=rx*(.5+.5*((i*7)%5)/5);c.beginPath();c.moveTo(f.x+Math.cos(a)*r1,f.y+Math.sin(a)*r1*.34);for(let q=1;q<=4;q++){const rr=r1+(r2-r1)*q/4;c.lineTo(f.x+Math.cos(a)*rr+(R()-.5)*18,f.y+Math.sin(a)*rr*.34+(R()-.5)*8)}c.stroke()}}
      else if(el==='licht'){c.strokeStyle=pa[2];c.lineWidth=3;for(let i=0;i<8;i++){const a=i*.785,r2=rx*1.1;c.beginPath();c.moveTo(f.x,f.y);c.lineTo(f.x+Math.cos(a)*r2,f.y+Math.sin(a)*r2*.5);c.stroke()}c.globalAlpha=(1-k)*.8;c.fillStyle=pa[2];c.beginPath();c.ellipse(f.x,f.y,rx*.35,ry*.35,0,0,6.3);c.fill()}
      c.globalAlpha=(1-k)*.8;const g2=c.createRadialGradient(f.x,f.y,0,f.x,f.y,rx*.8);g2.addColorStop(0,pa[2]);g2.addColorStop(.3,pa[0]+'88');g2.addColorStop(1,pa[0]+'00');c.fillStyle=g2;c.fillRect(f.x-rx,f.y-rx,rx*2,rx*2)}
    else if(f.k==='lg_halo'){const g=c.createRadialGradient(f.x,f.y,4,f.x,f.y,110*f.s);g.addColorStop(0,pa[1]+'aa');g.addColorStop(.5,pa[0]+'55');g.addColorStop(1,pa[0]+'00');c.globalAlpha=Math.sin(Math.min(1,k)*Math.PI)*(.8+.2*Math.sin(f.t*14));c.fillStyle=g;c.fillRect(f.x-120*f.s,f.y-120*f.s,240*f.s,240*f.s)}
    c.restore()});
  return{ok,name,reset,run,after,drawFx,stats,done:()=>done}
})();
