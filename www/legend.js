/* Legendäre Kunst (ab 5★), Element Glut: „Phönix-Sturz“
   Fünf Akte: 1 Beschwörung · 2 Erwachen · 3 Entfesselung · 4 Einschlag · 5 Nachklang
   Rein optisch und akustisch. Die Schadenslogik bleibt in doArt() unverändert. */
const LEG=(()=>{
  const R=Math.random;let done=new Set(),NB=null;const stats={snd:0};
  const CRY=['Brennt!','Für die Glut!','Flieg, Phönix!','Asche zu Asche!','Lodere auf!','Im Feuer geboren!','Verbrennt alles!','Nimm meine Flamme!','Erhebe dich!'];
  const BODY=['#ffd060','#ff9a3a','#ffb830'];
  const ok=h=>{try{return !!h&&h.el==='glut'&&h.r>=5&&save.opt.leg!==0&&!(save.opt.leg===2&&done.has(h.id))}catch(e){return false}};
  const reset=()=>{done=new Set()};
  /* Klang: Rauschen durch Filter, dazu die vorhandenen Tonhöhen-Töne */
  function nz(d,v,type,f0,f1,delay,q){if(!Music.cfg.sfx)return;try{const a=Music.ctx(),t=a.currentTime+(delay||0);
    if(!NB){NB=a.createBuffer(1,a.sampleRate,a.sampleRate);const b=NB.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
    const s=a.createBufferSource();s.buffer=NB;s.loop=true;const fl=a.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.setValueAtTime(f0,t);if(f1)fl.frequency.exponentialRampToValueAtTime(f1,t+d);fl.Q.value=q||1;
    const g=a.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+Math.min(.08,d*.3));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl).connect(g).connect(Music.sfx());s.start(t);s.stop(t+d+.05)}catch(e){}}
  const S={
    rumble(){stats.snd++;tone(55,.9,'sawtooth',.07,140);tone(110,.9,'sine',.08,220);nz(.9,.12,'lowpass',200,1400)},
    ignite(){stats.snd++;nz(.55,.16,'highpass',700,3600);tone(880,.5,'sine',.05);tone(1318,.5,'sine',.04,0,.06);tone(1760,.4,'triangle',.03,0,.12)},
    cry(){stats.snd++;tone(1900,.55,'sawtooth',.045,760);tone(2500,.45,'triangle',.035,1100,.06);tone(1700,.5,'sawtooth',.04,640,.42)},
    whoosh(){stats.snd++;nz(1,.14,'bandpass',350,2600,0,.8);tone(300,1,'sawtooth',.03,900)},
    impact(){stats.snd++;tone(150,.7,'sine',.22,32);tone(75,.6,'square',.07,28);nz(.9,.22,'lowpass',1800,160);nz(.3,.14,'highpass',2500,6000)},
    crackle(){stats.snd++;for(let i=0;i<14;i++)nz(.04+R()*.05,.05+R()*.05,'highpass',2000+R()*3000,0,i*.09+R()*.05)}
  };
  const sf=f=>(...a)=>{try{return f(...a)}catch(e){}};
  /* Ablauf */
  async function run(h,T){done.add(h.id);
    const hp=heroPos(h),s=hp.s,fc=foeC(),tp=T&&!T.dead?foePos(T):fc;
    /* Akt 1: Beschwörung */
    sf(()=>{S.rumble();vib(25);camPunch(hp.x,hp.y-70*s,1.35,1.3);fx.push({k:'lg_sigil',x:hp.x,y:hp.y+14*s,s,t:0,d:1.55});tween(h,{oy:-34*s},450)})();await wait(760);
    /* Akt 2: Erwachen */
    sf(()=>{S.ignite();flashW=Math.max(flashW,.25);fx.push({k:'lg_flare',x:hp.x+30*s,y:hp.y-76*s,s,t:0,d:.6});float(Math.max(FW*.3,Math.min(FW*.7,hp.x+70)),hp.y-140*s,CRY[h.id%CRY.length],'#ffcf6a',22);shake=Math.max(shake,5);vib(30)})();await wait(520);
    /* Akt 3: Entfesselung */
    sf(()=>{camPunch(FW*.5,FH*.5,1,.2);S.cry();S.whoosh();fx.push({k:'lg_phoenix',x0:hp.x,y0:hp.y-60*s,tx:tp.x,ty:tp.y-40*tp.s,sc:s,body:BODY[h.id%3],t:0,d:1.25});SKX.main(h,T)})();await wait(1080);
    /* Akt 4: Einschlag */
    sf(()=>{S.impact();flashW=1;shake=Math.max(shake,24);slowmo=.55;vib(90);camPunch(tp.x,tp.y-40*tp.s,1.22,.8);fx.push({k:'lg_ring',x:fc.x,y:fc.y+10*fc.s,s:fc.s,t:0,d:.95});
      for(const f of alive(foes)){const q=foePos(f);fx.push({k:'pillar',x:q.x,y:q.y,col:'#ff6a2a',t:0,d:.8})}})()}
  /* Akt 5: Nachklang */
  const after=sf(h=>{const hp=heroPos(h);S.crackle();fx.push({k:'lg_halo',x:hp.x,y:hp.y-40*hp.s,s:hp.s,t:0,d:1.5});
    for(let i=0;i<Math.round(24*[1,.6,.3][GQ|0]);i++)SKX.spawnAt('glut',hp.x+(R()-.5)*90,hp.y-R()*60,(R()-.5)*30,-40-R()*60,1+R()*.8,1.8+R()*2.2)});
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
  const drawFx=sf((c,f,W,H)=>{const k=Math.max(0,f.t/f.d);if(f.t<0)return;
    if(f.k==='lg_phoenix'){drawPhoenix(c,f,W,H);return}
    c.save();c.globalCompositeOperation='lighter';
    if(f.k==='lg_sigil'){const al=Math.min(1,k/.15)*Math.min(1,(1-k)/.3),s=f.s,rot=f.t*1.6;c.globalAlpha=al*.85;c.save();c.translate(f.x,f.y);c.scale(1,.38);
      for(const [r,w,col] of [[78*s,3,'#ff8a2a'],[56*s,2,'#ffd36a'],[34*s,2,'#fff0b0']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,6.3);c.stroke()}
      c.rotate(rot);c.strokeStyle='#ffb347';c.lineWidth=2;for(let i=0;i<24;i++){const a=i/24*6.283;c.beginPath();c.moveTo(Math.cos(a)*62*s,Math.sin(a)*62*s);c.lineTo(Math.cos(a)*(i%2?72:78)*s,Math.sin(a)*(i%2?72:78)*s);c.stroke()}
      c.rotate(-rot*2);c.strokeStyle='#ffe9a0';for(let t=0;t<2;t++){c.beginPath();for(let i=0;i<3;i++){const a=i*2.094+t*3.1416;c[i?'lineTo':'moveTo'](Math.cos(a)*50*s,Math.sin(a)*50*s)}c.closePath();c.stroke()}
      c.restore();
      const hh=150*s*(.5+.5*Math.min(1,k/.4)),g=c.createLinearGradient(0,f.y,0,f.y-hh);g.addColorStop(0,'#ff7a2acc');g.addColorStop(.6,'#ff4a1a66');g.addColorStop(1,'#ff4a1a00');c.globalAlpha=al*(.7+.3*Math.sin(f.t*25));c.fillStyle=g;c.fillRect(f.x-26*s,f.y-hh,52*s,hh)}
    else if(f.k==='lg_flare'){c.globalAlpha=(1-k)*.9;const g=c.createRadialGradient(f.x,f.y,0,f.x,f.y,70*f.s*(.4+k));g.addColorStop(0,'#ffffffee');g.addColorStop(.3,'#ffd06acc');g.addColorStop(1,'#ff4a0000');c.fillStyle=g;c.fillRect(f.x-90*f.s,f.y-90*f.s,180*f.s,180*f.s);
      c.strokeStyle='#fff3c0';c.lineWidth=2.5;for(let i=0;i<8;i++){const a=i*.785+k*.6,r1=14*f.s,r2=(30+80*k)*f.s*(i%2?.7:1);c.beginPath();c.moveTo(f.x+Math.cos(a)*r1,f.y+Math.sin(a)*r1);c.lineTo(f.x+Math.cos(a)*r2,f.y+Math.sin(a)*r2);c.stroke()}
      c.globalAlpha=(1-k)*.18;c.fillStyle='#ff7a2a';c.fillRect(0,0,W,H)}
    else if(f.k==='lg_ring'){const rx=40+k*W*.46*(f.s>0?1:1),ry=rx*.34;c.globalAlpha=Math.min(1,(1-k)*1.5);c.strokeStyle='#ff8a2a';c.lineWidth=14*(1-k)+3;c.beginPath();c.ellipse(f.x,f.y,rx,ry,0,0,6.3);c.stroke();c.strokeStyle='#fff0b0';c.lineWidth=4*(1-k)+1;c.beginPath();c.ellipse(f.x,f.y,rx*.96,ry*.96,0,0,6.3);c.stroke();
      const n=24;for(let i=0;i<n;i++){const a=i/n*6.283+k*.8,px=f.x+Math.cos(a)*rx,py=f.y+Math.sin(a)*ry,hgt=(40+((i*37)%50))*(1-k)*(.7+.3*Math.sin(f.t*30+i))*f.s;
        const g=c.createLinearGradient(0,py,0,py-hgt);g.addColorStop(0,'#ffd06acc');g.addColorStop(1,'#ff3a0000');c.fillStyle=g;c.beginPath();c.moveTo(px-7*f.s,py);c.quadraticCurveTo(px,py-hgt*.5,px+(i%3-1)*5,py-hgt);c.quadraticCurveTo(px+4,py-hgt*.4,px+7*f.s,py);c.fill()}
      c.globalAlpha=(1-k)*.8;const g2=c.createRadialGradient(f.x,f.y,0,f.x,f.y,rx*.8);g2.addColorStop(0,'#fff6d0');g2.addColorStop(.3,'#ff9a3a88');g2.addColorStop(1,'#ff4a0000');c.fillStyle=g2;c.fillRect(f.x-rx,f.y-rx,rx*2,rx*2)}
    else if(f.k==='lg_halo'){const g=c.createRadialGradient(f.x,f.y,4,f.x,f.y,110*f.s);g.addColorStop(0,'#ffe9a0aa');g.addColorStop(.5,'#ff7a2a55');g.addColorStop(1,'#ff4a0000');c.globalAlpha=Math.sin(Math.min(1,k)*Math.PI)*(.8+.2*Math.sin(f.t*14));c.fillStyle=g;c.fillRect(f.x-120*f.s,f.y-120*f.s,240*f.s,240*f.s)}
    c.restore()});
  return{ok,reset,run,after,drawFx,stats,done:()=>done}
})();
