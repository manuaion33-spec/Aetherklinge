/* Patch 3.1 / 3.2 – neue Elemente Zeit, Äther, Seuche: Auren, Flügel, Kulissen, Wetter, Karte, Waffen.
   Hängt sich über die Tabellen EX / SCENE / PROPS aus draw.js ein; Kampflogik wird nicht berührt. */
(()=>{
const TAU=Math.PI*2;
const GQn=()=>typeof GQ==='number'?GQ:0;

/* ---------- Hilfsformen ---------- */
function gear(c,x,y,r,n,rot,fill,stroke,hole){
  c.save();c.translate(x,y);c.rotate(rot);c.beginPath();
  const w=TAU/n,r0=r*.8;
  for(let i=0;i<n;i++){const a=i*w;
    c.lineTo(Math.cos(a)*r0,Math.sin(a)*r0);c.lineTo(Math.cos(a+w*.18)*r,Math.sin(a+w*.18)*r);
    c.lineTo(Math.cos(a+w*.5)*r,Math.sin(a+w*.5)*r);c.lineTo(Math.cos(a+w*.68)*r0,Math.sin(a+w*.68)*r0)}
  c.closePath();
  if(hole){c.moveTo(r*hole,0);c.arc(0,0,r*hole,0,TAU,true)}
  if(fill){c.fillStyle=fill;c.fill('evenodd')}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=Math.max(.6,r*.05);c.stroke()}
  c.restore()}
function sandGlass(c,x,y,s,t,col,sand){
  c.save();c.translate(x,y);c.scale(s,s);
  c.fillStyle=col+'44';c.strokeStyle=col;c.lineWidth=1.2;
  poly(c,[[-7,-12],[7,-12],[1.2,0],[7,12],[-7,12],[-1.2,0]]);c.fill();c.stroke();
  const lv=(t*.12)%1;c.fillStyle=sand;
  poly(c,[[-5.5*(1-lv)-.6,-11],[5.5*(1-lv)+.6,-11],[1,-1.5-lv*3],[-1,-1.5-lv*3]]);c.fill();
  poly(c,[[-5.5*lv-1,11],[5.5*lv+1,11],[0,11-lv*9]]);c.fill();
  c.strokeStyle=sand;c.lineWidth=.8;c.beginPath();c.moveTo(0,-1);c.lineTo(0,11-lv*9);c.stroke();
  c.fillStyle=col;c.fillRect(-9,-14,18,2.4);c.fillRect(-9,11.6,18,2.4);
  c.restore()}

/* ---------- Heldenaura ---------- */
EX.aura.zeit=(c,t,k,E)=>{
  c.globalCompositeOperation='lighter';
  const R=36*k;c.save();c.translate(0,-46);c.globalAlpha=.55;c.strokeStyle='#9af5e0';c.lineWidth=1.3;c.beginPath();c.arc(0,0,R,0,TAU);c.stroke();
  c.globalAlpha=.35;c.beginPath();c.arc(0,0,R*.82,0,TAU);c.stroke();
  c.save();c.rotate(t*.35);c.globalAlpha=.8;c.fillStyle='#e8fff8';for(let i=0;i<12;i++){c.rotate(TAU/12);c.fillRect(-.9,-R*.98,1.8,i%3===0?5.5:3)}c.restore();
  c.lineCap='round';c.strokeStyle='#ffffff';c.globalAlpha=.8;c.lineWidth=1.6;c.save();c.rotate(t*.28);c.beginPath();c.moveTo(0,2);c.lineTo(0,-R*.58);c.stroke();c.restore();
  c.lineWidth=1;c.save();c.rotate(t*2.1);c.beginPath();c.moveTo(0,3);c.lineTo(0,-R*.8);c.stroke();c.restore();c.restore();
  for(let i=0;i<10;i++){const q=((t*.32+i*.1)%1),x=Math.sin(i*2.7)*24*k,y=-90*k+q*92*k;c.globalAlpha=Math.sin(q*Math.PI)*.85;c.fillStyle=i%2?'#e8fff8':'#26d9c0';ell(c,x,y,1.4,1.4+q*1.4)}};
EX.aura.aether=(c,t,k,E)=>{
  c.globalCompositeOperation='lighter';
  for(let i=0;i<6;i++){const a=t*1.15+i*1.0472,x=Math.cos(a)*36*k,y=-44+Math.sin(a)*13*k,z=Math.sin(a);if(z<-.4&&i%2)continue;
    c.globalAlpha=.6+.4*z;glow(c,x,y,10*k,'#ff5fc8',.45);star4(c,x,y,(2.6+z*1.2)*k,'#ffeefb')}
  for(let i=0;i<7;i++){const q=((t*.3+i*.143)%1),x=Math.sin(i*2.1+t*.5)*20*k,y=-4-q*74*k;c.globalAlpha=(1-q)*.32;c.fillStyle=i%2?'#c040d8':'#ff8ae0';ell(c,x,y,(7+q*8)*k,(5+q*5)*k)}
  for(let i=0;i<6;i++){const q=((t*.5+i*.17)%1),x=Math.sin(i*3.3+t)*26*k,y=-q*80*k;c.globalAlpha=(1-q)*.9;star4(c,x,y,1.3+q*.7,'#ffffff')}};
EX.aura.seuche=(c,t,k,E)=>{
  c.save();c.globalAlpha=.28;for(let i=0;i<4;i++){const q=((t*.18+i*.25)%1),x=Math.sin(i*2.4+t*.4)*20*k,y=-8-q*66*k;c.fillStyle=i%2?'#2a3410':'#46560c';ell(c,x,y,(10+q*10)*k,(7+q*6)*k)}c.restore();
  c.globalCompositeOperation='lighter';
  for(let i=0;i<10;i++){const q=((t*.4+i*.1)%1),x=Math.sin(i*2.3+t*.7)*26*k,y=-q*80*k,r=(2+i%3*1.2)*k*(1-q*.3);
    c.globalAlpha=(1-q)*.75;c.strokeStyle='#cfe86a';c.lineWidth=1;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();c.fillStyle='#a8d02a';c.globalAlpha=(1-q)*.22;c.fill();
    c.globalAlpha=(1-q)*.9;c.fillStyle='#f4ffd0';ell(c,x-r*.35,y-r*.35,r*.22,r*.22)}};

/* ---------- Flügelfedern (im Flügel-Cache, deshalb ohne Zeitanimation) ---------- */
EX.feather.zeit=(c,i,fl,w,G4,C)=>{
  poly(c,[[4,0],[fl*.35,-w*1.1],[fl*.8,-w*.8],[fl,0],[fl*.8,w*.8],[fl*.35,w*1.1]]);c.fillStyle=G4;c.fill();c.strokeStyle=C[0];c.lineWidth=.7;c.stroke();
  c.strokeStyle=C[0];c.globalAlpha*=.75;c.lineWidth=.6;const cx=fl*.52,r=Math.max(2,w*.55);c.beginPath();c.arc(cx,0,r,0,TAU);c.stroke();
  for(let q=0;q<8;q++){const a=q*TAU/8;c.beginPath();c.moveTo(cx+Math.cos(a)*r,Math.sin(a)*r);c.lineTo(cx+Math.cos(a)*r*1.35,Math.sin(a)*r*1.35);c.stroke()}
  c.beginPath();c.moveTo(cx,0);c.lineTo(cx+r*.6,-r*.3);c.moveTo(cx,0);c.lineTo(cx-r*.1,-r*.8);c.stroke()};
EX.feather.aether=(c,i,fl,w,G4,C,L,t,sz,id)=>{
  c.beginPath();c.moveTo(4,0);c.quadraticCurveTo(fl*.5,-w*1.25,fl,-w*.1);c.quadraticCurveTo(fl*.55,w*.9,4,0);c.fillStyle=G4;c.fill();
  c.strokeStyle='#ffd6f6';c.lineWidth=.7;c.stroke();c.globalAlpha=.95;c.fillStyle='#fff';
  for(let s2=0;s2<4;s2++){const q=hrand(id+i,s2+7);ell(c,fl*(.2+q*.7),(hrand(id+i,s2+9)-.5)*w,.9,.9)}
  star4(c,fl,-w*.1,3,'#ffffff')};
EX.feather.seuche=(c,i,fl,w,G4,C)=>{
  poly(c,[[4,0],[fl*.3,-w*1.3],[fl*.46,-w*.55],[fl*.64,-w*1.15],[fl*.8,-w*.3],[fl,0],[fl*.72,w*.55],[fl*.52,w*.2],[fl*.34,w*.95]]);c.fillStyle=G4;c.fill();
  c.strokeStyle=C[3];c.lineWidth=.8;c.stroke();c.strokeStyle=C[0];c.globalAlpha*=.6;c.lineWidth=.6;c.beginPath();c.moveTo(5,0);c.lineTo(fl*.95,0);
  c.moveTo(fl*.3,0);c.lineTo(fl*.34,-w*.95);c.moveTo(fl*.55,0);c.lineTo(fl*.62,-w*.9);c.stroke()};

/* ---------- Szene hinter dem Helden (ab 5★) ---------- */
EX.hscene.zeit=(c,h,t,sz,C,id)=>{
  c.save();
  const gx=-50-sz*5,gy=-96;
  gear(c,gx,gy,13+sz*2,10,t*.5,lg(c,gx,gy-14,gx,gy+14,['#c9fff0','#26d9c0','#0b5a4e']),'#e8fff8',.32);
  gear(c,gx+17,gy+14,8,8,-t*.8-.2,lg(c,gx,gy,gx+17,gy+22,['#c9fff0','#26d9c0','#0b5a4e']),'#e8fff8',.3);
  sandGlass(c,52+sz*6,-92,1.1+sz*.12,t+id*.3,'#9af5e0','#ffe9a8');
  c.globalCompositeOperation='lighter';glow(c,gx,gy,24,'#26d9c0',.28);
  for(let k=0;k<5+sz*2;k++){const q=(t*.3+hrand(id,k))%1;c.globalAlpha=Math.sin(q*Math.PI)*.8;c.fillStyle='#e8fff8';ell(c,(hrand(id,k+30)-.5)*110,-q*120,1.4,1.4)}
  c.restore()};
EX.hscene.aether=(c,h,t,sz,C,id)=>{
  c.save();
  const px=-50-sz*6,py=-106-sz*4,R=8+sz*1.5;
  c.globalCompositeOperation='lighter';glow(c,px,py,R*3,'#ff5fc8',.3);c.globalCompositeOperation='source-over';
  c.fillStyle=lg(c,px-R,py-R,px+R,py+R,['#ffe0f8','#ff5fc8','#4a1a78']);ell(c,px,py,R,R);
  c.strokeStyle='#ffd6f6';c.lineWidth=1.2;c.beginPath();c.ellipse(px,py,R*2,R*.55,-.35,0,TAU);c.stroke();
  const ma=t*1.3,mx=px+Math.cos(ma)*R*2.2,my=py+Math.sin(ma)*R*.7;c.fillStyle='#fff';ell(c,mx,my,2,2);
  c.globalCompositeOperation='lighter';
  const pts=[[46,-112],[58,-98],[68,-110],[78,-96],[66,-84]];c.strokeStyle='#ffd6f6';c.globalAlpha=.4;c.lineWidth=.7;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
  pts.forEach(([x,y],i)=>{c.globalAlpha=.55+.45*Math.sin(t*2.4+i*1.3);star4(c,x,y,2.2+(i%2),'#fff')});
  const q=(t*.22+hrand(id,3))%1;if(q<.5){const u=q/.5,x=-70+u*130,y=-130+u*70;const g=c.createLinearGradient(x-26,y-14,x,y);g.addColorStop(0,'#ff5fc800');g.addColorStop(1,'#ffffff');c.globalAlpha=Math.sin(u*Math.PI);c.strokeStyle=g;c.lineWidth=2;c.beginPath();c.moveTo(x-26,y-14);c.lineTo(x,y);c.stroke()}
  c.restore()};
EX.hscene.seuche=(c,h,t,sz,C,id)=>{
  c.save();
  for(const sd of[-1,1]){const x=sd*(50+sz*6),y=-76+Math.sin(t*1.2+sd)*5,p=1+.12*Math.sin(t*2.2+sd*2),R=(6+sz)*p;
    c.strokeStyle='#46560c';c.lineWidth=1;c.beginPath();c.moveTo(x,y+R);c.quadraticCurveTo(x+sd*8,y+R+14,x+sd*3,y+R+28);c.stroke();
    c.globalCompositeOperation='lighter';glow(c,x,y,R*2.4,'#a8d02a',.35);c.globalCompositeOperation='source-over';
    c.fillStyle=lg(c,x-R,y-R,x+R,y+R,['#eeffa6','#a8d02a','#2a3410']);ell(c,x,y,R,R);c.strokeStyle='#1a2108';c.lineWidth=.8;c.stroke();
    c.fillStyle='#46560c';ell(c,x-R*.3,y-R*.1,R*.22,R*.22);ell(c,x+R*.35,y+R*.3,R*.16,R*.16);
    const dq=(t*.7+sd*.4)%1;c.globalAlpha=1-dq;c.fillStyle='#a8d02a';ell(c,x+sd*3,y+R+6+dq*34,1.6,2.2+dq);c.globalAlpha=1}
  c.globalCompositeOperation='lighter';for(let k=0;k<6;k++){const q=(t*.25+hrand(id,k))%1;c.globalAlpha=Math.sin(q*Math.PI)*.6;c.fillStyle='#cfe86a';ell(c,(hrand(id,k+30)-.5)*110,-q*110,1.5,1.5)}
  c.restore()};

/* ---------- Kampfkulissen ---------- */
SCENE.zeit=(g,R,W,H,hz,P,m)=>{const S=Math.min(W,H)/420;
  for(let i=0;i<4;i++){const x=W*(.05+i*.3)+R()*W*.08,r=H*(.07+R()*.06);gear(g,x,hz+4,r,12,R()*6,shade(P.mid,-.1),'#00000040')}
  const vx=W*(.25+R()*.5),bw=W*.07,bh=H*.3,top=hz-bh;
  g.beginPath();g.moveTo(vx-bw*1.1,hz+2);g.lineTo(vx-bw*.8,top+bh*.2);g.lineTo(vx-bw*.8,top);g.lineTo(vx+bw*.8,top);g.lineTo(vx+bw*.8,top+bh*.2);g.lineTo(vx+bw*1.1,hz+2);g.closePath();
  g.fillStyle=lg(g,vx-bw,0,vx+bw,0,[shade(P.far,-.25),P.far,shade(P.far,-.4)]);g.fill();
  g.fillStyle=shade(P.far,-.5);g.beginPath();g.moveTo(vx-bw*.95,top);g.lineTo(vx,top-bh*.28);g.lineTo(vx+bw*.95,top);g.closePath();g.fill();
  for(let i=0;i<3;i++){const y=top+bh*(.4+i*.2);g.fillStyle='#ffe9a855';rr(g,vx-bw*.18,y,bw*.36,bh*.1,bw*.18);g.fill()}
  const cr=bw*.62,cy=top+bh*.18;g.save();g.shadowColor='#9af5e0';g.shadowBlur=16;g.fillStyle=lg(g,vx,cy-cr,vx,cy+cr,['#f0fff8','#9af5e0','#26d9c0']);ell(g,vx,cy,cr,cr);g.restore();
  g.strokeStyle='#0b5a4e';g.lineWidth=1.4;g.beginPath();g.arc(vx,cy,cr,0,TAU);g.stroke();
  for(let i=0;i<12;i++){const a=i/12*TAU;g.beginPath();g.moveTo(vx+Math.cos(a)*cr*.82,cy+Math.sin(a)*cr*.82);g.lineTo(vx+Math.cos(a)*cr*.95,cy+Math.sin(a)*cr*.95);g.stroke()}
  g.lineCap='round';g.lineWidth=2;g.beginPath();g.moveTo(vx,cy);g.lineTo(vx+cr*.1,cy-cr*.55);g.stroke();g.lineWidth=1.4;g.beginPath();g.moveTo(vx,cy);g.lineTo(vx+cr*.6,cy+cr*.2);g.stroke();
  m.clock={x:vx,y:cy,r:cr};
  range(g,R,W,hz+1,H*.045,P.mid,.7,'#a8fff0')};
PROPS.zeit=(g,R,W,H,hz,P,m)=>{const S=Math.min(W,H)/420;
  g.save();g.strokeStyle=hexA(P.acc,.2);g.lineWidth=1.4;for(let i=0;i<3;i++){g.beginPath();g.ellipse(W*.5,H*.82,W*(.18+i*.08),H*(.035+i*.012),0,0,TAU);g.stroke()}
  for(let i=0;i<12;i++){const a=i/12*TAU;g.beginPath();g.moveTo(W*.5+Math.cos(a)*W*.18,H*.82+Math.sin(a)*H*.035);g.lineTo(W*.5+Math.cos(a)*W*.26,H*.82+Math.sin(a)*H*.047);g.stroke()}g.restore();
  gear(g,W*.02,H*.93,H*.15,14,.3,lg(g,0,H*.78,0,H,['#4a8a84','#15504c']),'#0c2624',.3);
  gear(g,W*.97,H*.9,H*.11,11,.8,lg(g,0,H*.8,0,H,['#4a8a84','#15504c']),'#0c2624',.3);
  gear(g,W*.09,H*.78,H*.05,8,1.2,lg(g,0,H*.72,0,H*.84,['#9af5e0','#26d9c0']),'#0c2624',.3);
  for(let i=0;i<8;i++){g.fillStyle='#e8fff833';ell(g,R()*W,H*(.65+R()*.3),1.3,1.3)}};

SCENE.aether=(g,R,W,H,hz,P,m)=>{const S=Math.min(W,H)/420;
  for(let i=0;i<5;i++){const x=R()*W,y=hz*(.1+R()*.7),r=W*(.1+R()*.1),col=['#c040d8','#6a2aa8','#ff5fc8'][i%3];const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,hexA(col,.26));q.addColorStop(1,hexA(col,0));g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
  const px=W*(.18+R()*.2),py=hz*.42,pr=H*.085;glow(g,px,py,pr*3,'#ff5fc8',.3);g.fillStyle=lg(g,px-pr,py-pr,px+pr,py+pr,['#ffe0f8','#ff5fc8','#4a1a78']);ell(g,px,py,pr,pr);
  g.strokeStyle='#ffd6f6aa';g.lineWidth=2.2;g.beginPath();g.ellipse(px,py,pr*2.1,pr*.5,-.3,0,TAU);g.stroke();g.lineWidth=1;g.beginPath();g.ellipse(px,py,pr*2.5,pr*.6,-.3,0,TAU);g.stroke();
  for(let i=0;i<3;i++)island(g,W*(.35+i*.22)+R()*W*.06,hz*(.35+R()*.4),(.5+R()*.35)*S*1.5,P);
  for(let i=0;i<9;i++){const x=W*(.04+i*.11)+R()*W*.05,h=H*(.06+R()*.12);crystal(g,x,hz+2,h*.18,h,['#c040d8','#ff5fc8','#8a5aff'][i%3])}
  range(g,R,W,hz+1,H*.04,P.mid,.7,'#d8a0f0')};
PROPS.aether=(g,R,W,H,hz,P,m)=>{const S=Math.min(W,H)/420;
  crystal(g,W*.03,hz+H*.13,W*.05,H*.24,'#ff5fc8');crystal(g,W*.08,hz+H*.12,W*.03,H*.14,'#c040d8');crystal(g,W*.96,hz+H*.12,W*.05,H*.2,'#c040d8');crystal(g,W*.91,hz+H*.13,W*.03,H*.12,'#ff8ae0');
  g.save();g.globalCompositeOperation='lighter';for(let i=0;i<46;i++){const y=H*(.5+R()*.48);g.globalAlpha=.25+R()*.5;star4(g,R()*W,y,.9+R()*1.6,'#ffe0f8')}g.restore();
  g.strokeStyle=hexA(P.acc,.18);g.lineWidth=1.2;for(let i=0;i<3;i++){g.beginPath();g.ellipse(W*.5,H*.82,W*(.16+i*.09),H*(.03+i*.012),0,0,TAU);g.stroke()}};

SCENE.seuche=(g,R,W,H,hz,P,m)=>{const S=Math.min(W,H)/420;
  range(g,R,W,hz+1,H*.07,mixHex(P.mid,P.fog,.25),.7,'#a8c04a');
  for(let i=0;i<7;i++)deadTree(g,R()*W,hz+2,(.45+R()*.6)*S,shade(P.mid,-.45),R);
  for(let i=0;i<4;i++){const x=R()*W,y=hz+H*.015;g.fillStyle=hexA('#a8d02a',.22);g.beginPath();g.ellipse(x,y,W*(.08+R()*.1),H*.012,0,0,TAU);g.fill()}
  g.fillStyle=lg(g,0,hz-H*.06,0,hz+H*.03,[hexA(P.fog,0),hexA(P.fog,.5)]);g.fillRect(0,hz-H*.06,W,H*.09);
  range(g,R,W,hz+1,H*.03,P.mid,.65)};
PROPS.seuche=(g,R,W,H,hz,P,m)=>{const S=Math.min(W,H)/420;
  for(let i=0;i<6;i++){const x=W*(.06+R()*.88),y=H*(.62+R()*.32),rx=W*(.05+R()*.08);g.fillStyle=lg(g,x-rx,y,x+rx,y,['#3a4818aa','#a8d02a66','#3a4818aa']);g.beginPath();g.ellipse(x,y,rx,rx*.2,0,0,TAU);g.fill();
    g.strokeStyle='#eeffa655';g.lineWidth=.8;g.beginPath();g.ellipse(x,y,rx*.55,rx*.12,0,0,TAU);g.stroke()}
  g.save();g.shadowColor='#a8d02a';g.shadowBlur=10;for(let i=0;i<7;i++)mush(g,R()<.5?W*(.02+R()*.1):W*(.88+R()*.1),H*(.82+R()*.14),S*(1.1+R()*.9));g.restore();
  grave(g,W*.07,hz+H*.15,1.5*S,'#3a4818');grave(g,W*.93,hz+H*.14,1.3*S,'#3a4818');
  deadTree(g,W*.02,hz+H*.16,1.7*S,'#161c08',R);deadTree(g,W*.98,hz+H*.15,1.5*S,'#161c08',R)};

/* ---------- lebendige Kulisse ---------- */
EX.anim.zeit=(c,t,W,H,m,P)=>{
  if(GQn()<2){const cx=W*.5,cy=H*.3,r=Math.min(W,H)*.3;c.globalCompositeOperation='lighter';c.strokeStyle=hexA('#9af5e0',.13);c.lineWidth=2;c.beginPath();c.arc(cx,cy,r,0,TAU);c.stroke();
    for(let i=0;i<12;i++){const a=i/12*TAU;c.beginPath();c.moveTo(cx+Math.cos(a)*r*.92,cy+Math.sin(a)*r*.92);c.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);c.stroke()}
    c.strokeStyle=hexA('#e8fff8',.2);c.lineWidth=2.4;c.lineCap='round';c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(t*.06-1.57)*r*.55,cy+Math.sin(t*.06-1.57)*r*.55);c.stroke();
    c.lineWidth=1.6;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(t*.7-1.57)*r*.85,cy+Math.sin(t*.7-1.57)*r*.85);c.stroke()}
  if(m.clock){const a=.35+.15*Math.sin(t*.8);glow(c,m.clock.x,m.clock.y,m.clock.r*3,'#9af5e0',a*.5)}
  c.globalCompositeOperation='lighter';for(let i=0;i<14;i++){const q=(t*.07+i*.071)%1,x=(i*97.3+Math.sin(t*.4+i)*10)%W,y=q*H;c.globalAlpha=Math.sin(q*Math.PI)*.5;c.fillStyle=i%2?'#ffe9a8':'#9af5e0';c.fillRect(x,y,1.4,2.4)}};
EX.anim.aether=(c,t,W,H,m,P)=>{
  c.globalCompositeOperation='lighter';
  if(GQn()<2){for(let i=0;i<3;i++){const y0=H*(.06+i*.07),a=.08+.04*Math.sin(t*.6+i*2),col=['#ff5fc8','#8a5aff','#9af5e0'][i];
    c.fillStyle=lg(c,0,y0,0,y0+H*.3,[hexA(col,0),hexA(col,a),hexA(col,0)]);c.beginPath();c.moveTo(0,y0+Math.sin(t*.5+i)*12);for(let x=0;x<=W;x+=W/12)c.lineTo(x,y0+Math.sin(x*.012+t*.7+i*1.7)*H*.05);for(let x=W;x>=0;x-=W/12)c.lineTo(x,y0+H*.26+Math.sin(x*.01+t*.5+i)*H*.04);c.closePath();c.fill()}}
  for(let i=0;i<16;i++){const x=(i*113.7+Math.sin(t*.4+i)*6)%W,y=H*.04+((i*61)%52)/100*H*.55,a=.25+.75*Math.max(0,Math.sin(t*2+i*1.7));c.globalAlpha=1;star4(c,x,y,1+a*2.2,hexA('#ffffff',a))}
  const q=(t*.17)%1;if(q<.18){const u=q/.18,x=W*(.9-u*.7),y=H*(.05+u*.3);const g=c.createLinearGradient(x+60,y-34,x,y);g.addColorStop(0,'#ff5fc800');g.addColorStop(1,'#ffffff');c.globalAlpha=Math.sin(u*Math.PI);c.strokeStyle=g;c.lineWidth=2.2;c.beginPath();c.moveTo(x+60,y-34);c.lineTo(x,y);c.stroke()}};
EX.anim.seuche=(c,t,W,H,m,P)=>{
  c.globalCompositeOperation='source-over';for(let i=0;i<5;i++){const x=((t*(5+i*2)+i*W*.4)%(W*1.5))-W*.25,y=m.hz+H*(.1+i*.12);c.fillStyle=`rgba(150,190,50,${.08+i*.01})`;ell(c,x,y,W*.24,H*.035)}
  c.globalCompositeOperation='lighter';const pu=.5+.5*Math.sin(t*1.4);glow(c,W*.5,m.hz,W*.5,'#a8d02a',.1+.08*pu);
  for(let i=0;i<(GQn()<2?16:8);i++){const q=(t*.12+i*.0625)%1,x=(i*83.1+Math.sin(t*.8+i)*14)%W,y=H*(1-q*.62),r=1.4+(i%3)*.9;c.globalAlpha=Math.sin(q*Math.PI)*.8;
    c.strokeStyle='#cfe86a';c.lineWidth=.9;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke();c.fillStyle='#f4ffd0';ell(c,x-r*.3,y-r*.3,.6,.6)}};

/* ---------- Wetter ---------- */
EX.weather.zeit=(c,t,W,H)=>{for(let i=0;i<30;i++){const k=(t*.12+i*.034)%1,x=(i*61.3+k*30)%W;c.globalAlpha=Math.sin(k*Math.PI)*.8;c.fillStyle=i%3?'#e8fff8':'#ffe9a8';c.fillRect(x,k*H,1.5,3.2)}};
EX.weather.aether=(c,t,W,H)=>{for(let i=0;i<20;i++){const k=(t*.06+i*.05)%1,x=(i*91.7+Math.sin(t*.7+i)*20)%W;c.globalAlpha=Math.sin(k*Math.PI)*.85;star4(c,x,H*(1-k),1.4+(i%3)*.7,i%2?'#ffe0f8':'#ff8ae0')}};
EX.weather.seuche=(c,t,W,H)=>{c.strokeStyle='#cfe86a66';c.lineWidth=1;for(let i=0;i<22;i++){const k=(t*.5+i*.046)%1,x=(i*47.9)%W+k*8;c.beginPath();c.moveTo(x,k*H);c.lineTo(x-1.5,k*H+8);c.stroke()}
  for(let i=0;i<8;i++){const k=(t*.1+i*.125)%1;c.globalAlpha=.55*Math.sin(k*Math.PI);c.fillStyle='#a8d02a';ell(c,(i*113.1+Math.sin(t+i)*16)%W,H*(1-k*.7),2.2,2.2)}};

/* ---------- Karte ---------- */
EX.mapdeco.zeit=(g,x,y,q,S,R)=>{if(q<.55){gear(g,x,y-8,6+q*9,10,q*9,lg(g,x,y-20,x,y+4,['#9af5e0','#15504c']),'#0c2624',.3)}
  else if(q<.85){g.fillStyle='#e8f4e0';rr(g,x-3,y-30*(q+.3),6,30*(q+.3),1.4);g.fill();g.fillStyle='#26d9c0';ell(g,x,y-30*(q+.3)-3,6,6)}
  else{g.fillStyle='#9af5e099';ell(g,x,y,12,4)}};
EX.mapdeco.aether=(g,x,y,q,S,R)=>{if(q<.5)crystal(g,x,y,4+q*5,20+q*30,q<.2?'#ff8ae0':'#c040d8');else if(q<.8){g.fillStyle='#ffe0f8';g.save();g.globalCompositeOperation='lighter';star4(g,x,y-14,5,'#ffffff');g.restore()}
  else{g.fillStyle='#8a5aff66';ell(g,x,y,12,4)}};
EX.mapdeco.seuche=(g,x,y,q,S,R)=>{if(q<.35)mush(g,x,y,S*(.9+q));else if(q<.7)deadTree(g,x,y,.6+q*.6,'#2a3410',R);else{g.fillStyle='#a8d02a88';ell(g,x,y,14,4);g.fillStyle='#eeffa688';ell(g,x-3,y-1,4,1.4)}};

/* ---------- Neue Waffen ---------- */
EX.weapon={};
EX.weapon.klauen=(c,h,E,M,t,hp,X)=>{
  const {R0,L0,TS,G,ac,big,br,glow}=X;
  for(const [p,a,i] of[[R0,.5,0],[L0,-.5,1]]){c.save();c.translate(p[0],p[1]);c.rotate(a);if(!i)markW(c,22*big);
    const k=big;
    rr(c,-4.4,-1,8.8,9,2.4);F(c,lg(c,0,-1,0,8,G),.8);
    rr(c,-5.4,-2.6,10.8,3.6,1.6);F(c,lg(c,0,-3,0,1,[G[0],G[1],G[2]]),.7);
    for(let j=-1;j<=1;j++){c.save();c.rotate(j*.3);
      if(glow){c.shadowColor=E.c;c.shadowBlur=br>=5?12:8}
      c.beginPath();c.moveTo(-2.4,-2);c.quadraticCurveTo(-4.6-j*.6,-13*k,j*1.4+.8,-24*k);c.quadraticCurveTo(2.4+j*.5,-11*k,2.4,-2);c.closePath();
      F(c,lg(c,-3,0,3,0,[TS[2],TS[1],TS[0]]),.8);
      c.strokeStyle=ac;c.globalAlpha=.7;c.lineWidth=.6;c.beginPath();c.moveTo(0,-4);c.quadraticCurveTo(-1.4,-12*k,j*1.2+.6,-21*k);c.stroke();c.globalAlpha=1;c.restore()}
    wgem(c,0,3,1.4+br*.2);c.restore()}};
EX.weapon.harfe=(c,h,E,M,t,hp,X)=>{
  const {R0,TS,G,ac,big,br,glow}=X;
  c.translate(R0[0]+1,R0[1]-4);c.rotate(.12);markW(c,0);const k=big;
  c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=br>=5?12:8}
  c.beginPath();c.moveTo(0,10*k);c.quadraticCurveTo(-13*k,2*k,-8*k,-22*k);c.quadraticCurveTo(-2*k,-34*k,6*k,-30*k);c.lineTo(5*k,-26*k);c.quadraticCurveTo(-3*k,-28*k,-4*k,-18*k);
  c.quadraticCurveTo(-5*k,-2*k,3*k,10*k);c.closePath();F(c,lg(c,-10*k,0,8*k,0,G),.9);c.restore();
  rr(c,-1,-28*k,4,36*k,1.4);F(c,lg(c,-1,0,3,0,G),.8);
  for(let i=0;i<7;i++){const u=i/6,x=-1+u*(-.5),y0=-27*k+u*3*k,y1=7*k-u*2*k,vib=Math.sin(t*14+i*1.3)*(.4+.3*Math.sin(t*2+i));
    c.strokeStyle=i%2?'#ffffff':E.l;c.globalAlpha=.9;c.lineWidth=.7;c.beginPath();c.moveTo(1.4,y0+i*1.8);c.quadraticCurveTo(1.4+vib*2,(y0+y1)/2,1.4,y1);c.stroke()}
  c.globalAlpha=1;wgem(c,-6.5*k,-12*k,1.6+br*.2);wgem(c,0,10*k,1.4);
  c.globalCompositeOperation='lighter';for(let n=0;n<2;n++){const q=(t*.6+n*.5)%1;c.globalAlpha=Math.sin(q*Math.PI)*.85;c.strokeStyle=E.l;c.lineWidth=1;const nx=10+q*8,ny=-10-q*24;c.beginPath();c.arc(nx,ny,1.6,0,TAU);c.moveTo(nx+1.6,ny);c.lineTo(nx+1.6,ny-6);c.stroke()}};
EX.weapon.laterne=(c,h,E,M,t,hp,X)=>{
  const {R0,TS,G,ac,big,br}=X;
  c.translate(R0[0],R0[1]);c.rotate(.14);markW(c,0);const k=big;
  rr(c,-1.5,-2,3,40,1.2);F(c,lg(c,-1.5,0,1.5,0,G),.8);
  c.strokeStyle=G[1];c.lineWidth=1.8;c.lineCap='round';c.beginPath();c.moveTo(0,-2);c.quadraticCurveTo(8,-6,9,-12);c.stroke();
  c.beginPath();c.moveTo(9,-12);c.lineTo(9,-15);c.stroke();
  c.save();c.translate(9,-17*k);c.rotate(Math.sin(t*1.6)*.06);
  c.fillStyle=lg(c,0,-6,0,0,[G[0],G[2]]);poly(c,[[-5,-6],[5,-6],[3,-9*k],[-3,-9*k]]);c.fill();c.strokeStyle=OL;c.lineWidth=.8;c.stroke();
  const fl=.85+.15*Math.sin(t*9);
  c.save();c.globalCompositeOperation='lighter';glow(c,0,6,16*k*fl,E.c,.55);c.restore();
  poly(c,[[-6,-6],[6,-6],[7,10],[-7,10]]);c.fillStyle=lg(c,0,-6,0,10,['#ffffff',E.l,E.c]);c.fill();c.globalAlpha=.9;c.strokeStyle=G[1];c.lineWidth=1.2;c.stroke();c.globalAlpha=1;
  c.beginPath();c.moveTo(-2.4,-6);c.lineTo(-2.8,10);c.moveTo(2.4,-6);c.lineTo(2.8,10);c.stroke();
  c.fillStyle='#fff';ell(c,0,2,2.2*fl,3.4*fl);
  rr(c,-7,10,14,3,1.4);F(c,lg(c,0,10,0,13,G),.7);wgem(c,0,13+2,1.3);c.restore()};
EX.weapon.buechse=(c,h,E,M,t,hp,X)=>{
  const {R0,TS,G,ac,big,br,glow}=X;
  c.translate(R0[0],R0[1]);c.rotate(.55);markW(c,0);const k=big;
  rr(c,-2.8,-6,5.6,16,2);F(c,lg(c,-3,0,3,0,['#7a4a22','#3a2010']),.8);
  rr(c,-1.9,-46*k,3.8,42*k,1.4);F(c,lg(c,-2,0,2,0,TS),.8);
  for(let i=0;i<4;i++){const y=-8-i*9.5*k;rr(c,-3.2,y,6.4,2.4,1);F(c,lg(c,-3,0,3,0,G),.6)}
  rr(c,-3.6,-52*k,7.2,5.4,2);F(c,lg(c,-3.6,0,3.6,0,G),.7);
  c.beginPath();c.moveTo(-.6,-52*k);c.lineTo(0,-55*k);c.lineTo(.6,-52*k);c.fill();
  c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=br>=5?14:10}
  poly(c,[[0,-27*k],[3.6,-23*k],[0,-17*k],[-3.6,-23*k]]);F(c,lg(c,0,-27*k,0,-17*k,[E.l,E.c,E.d]),.8);c.restore();
  c.strokeStyle=ac;c.globalAlpha=.8;c.lineWidth=.7;c.beginPath();c.moveTo(0,-45*k);c.lineTo(0,-6);c.stroke();c.globalAlpha=1;
  wgem(c,0,4,1.6+br*.2);
  c.globalCompositeOperation='lighter';const p=.5+.5*Math.sin(t*3);c.globalAlpha=.4+.3*p;c.fillStyle=E.l;ell(c,0,-55*k,2+p,2+p)};
EX.weapon.glefe=(c,h,E,M,t,hp,X)=>{
  const {R0,TS,G,ac,big,br,glow}=X;
  c.translate(R0[0],R0[1]);c.rotate(.14);markW(c,66*big);const k=big;
  rr(c,-1.8,-4,3.6,32,1.4);F(c,lg(c,-1.8,0,1.8,0,['#6a4a2a','#2a1a10']),.8);
  rr(c,-2.8,-6,5.6,3,1.2);F(c,lg(c,0,-6,0,-3,G),.7);
  rr(c,-2.8,24,5.6,3.4,1.4);F(c,lg(c,0,24,0,27,G),.7);
  rr(c,-1.6,-60*k,3.2,56*k,1.2);F(c,lg(c,-1.6,0,1.6,0,['#6a4a2a','#2a1a10']),.8);
  for(let i=0;i<3;i++){rr(c,-2.4,-16-i*14*k,4.8,2.2,1);F(c,lg(c,0,0,0,3,G),.6)}
  c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=br>=5?13:9}
  c.beginPath();c.moveTo(-2.2,-58*k);c.bezierCurveTo(-4,-70*k,-12*k,-86*k,-3*k,-110*k);c.bezierCurveTo(10*k,-96*k,12*k,-76*k,2.2,-58*k);c.closePath();F(c,lg(c,-8*k,0,8*k,0,[TS[2],TS[1],TS[0]]),.9);c.restore();
  c.strokeStyle=ac;c.globalAlpha=.85;c.lineWidth=.8;c.beginPath();c.moveTo(0,-62*k);c.bezierCurveTo(2,-76*k,2,-92*k,-1*k,-104*k);c.stroke();c.globalAlpha=1;
  wgem(c,0,-58*k,1.8+br*.25)};
EX.weapon.zwillinge=(c,h,E,M,t,hp,X)=>{
  const {R0,L0,TS,G,ac,big,br,glow}=X;
  for(const [p,a,i] of[[R0,.45,0],[L0,-.45,1]]){c.save();c.translate(p[0],p[1]);c.rotate(a);if(!i)markW(c,34*big);const k=big,s=i?-1:1;
    rr(c,-1.3,1,2.6,9,1);F(c,'#20141c',.8);
    rr(c,-5.4,-1.6,10.8,3,1.4);F(c,lg(c,-5,0,5,0,G),.7);
    c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=br>=5?12:8}
    c.beginPath();c.moveTo(-2.2,-1.6);c.bezierCurveTo(-3*s-1.5,-14*k,-4*s,-24*k,3*s,-36*k);c.bezierCurveTo(5*s,-22*k,3.4,-12*k,2.2,-1.6);c.closePath();
    F(c,lg(c,-3,0,3,0,[TS[2],TS[1],TS[0]]),.9);c.restore();
    c.strokeStyle=ac;c.globalAlpha=.85;c.lineWidth=.7;c.beginPath();c.moveTo(0,-4);c.bezierCurveTo(-.5*s,-14*k,0,-24*k,2.4*s,-33*k);c.stroke();c.globalAlpha=1;
    wgem(c,0,-1.4,1.2+br*.18);c.restore()}};
})();
