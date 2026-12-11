/* Aetherklingen – Zeichnungen: Chibi-Helden, Gegner, Hintergründe */
const OL='#1b1226';
const MET={silver:['#ffffff','#aab3c8','#4f5870'],gold:['#fff4b8','#e0ad3a','#7a4f0c'],dark:['#9a98b4','#43405c','#15131e']};
MET.aether=['#ffffff','#f6e7b0','#b0873a'];MET.astral=['#f4fbff','#a8dcff','#3d58b0'];
const GOLD=MET.gold,STEEL=['#ffffff','#c3cbdc','#5c6680'];let WCOL=null;
function mixHex(a,b,p){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),m=(s)=>Math.round(((x>>s)&255)*(1-p)+((y>>s)&255)*p);return'#'+((1<<24)|(m(16)<<16)|(m(8)<<8)|m(0)).toString(16).slice(1)}
/* Evolutionsformen: gleiche Figur, mit jeder Stufe prächtiger */
function formOf(h,ev){ev=ev||0;if(!ev)return h;const er=Math.min(7,h.r+ev),L={...h.look},top=['halo','crown','winghelm','horns','tiara'];
  L.cape=true;if(er>=4&&!top.includes(L.gear))L.gear=['winghelm','horns','tiara','crown'][h.id%4];if(er>=5)L.wings=true;
  if(er>=6){L.metal='aether';L.hair=mixHex(L.hair,'#fff6dc',.28);L.gear=h.id%2?'halo':'crown'}
  if(er>=7){L.metal='astral';L.eye=ELEM[h.el].c}
  return{...h,r:er,ev,look:L}}
function lg(c,x0,y0,x1,y1,st){const g=c.createLinearGradient(x0,y0,x1,y1);st.forEach((s,i)=>g.addColorStop(i/(st.length-1),s));return g}
function shade(h,a){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const f=a<0?0:255,p=Math.abs(a);
  return`rgb(${Math.round(r+(f-r)*p)},${Math.round(g+(f-g)*p)},${Math.round(b+(f-b)*p)})`}
function F(c,fill,lw){c.fillStyle=fill;c.fill();if(lw!==0){c.lineWidth=lw||1;c.strokeStyle=OL;c.stroke()}}
const EP=(c,x,y,rx,ry,rot)=>{c.beginPath();c.ellipse(x,y,rx,ry,rot||0,0,Math.PI*2)};
const ell=(c,x,y,rx,ry,rot)=>{EP(c,x,y,rx,ry,rot);c.fill()};
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
function poly(c,pts){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath()}
function star4(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r,y);c.quadraticCurveTo(x,y,x,y-r);c.fill()}

/* Auren ab 4★ */
function flame(c,x,y,w,h,lean){c.beginPath();c.moveTo(x-w,y);c.bezierCurveTo(x-w,y-h*.55,x+lean-w*.4,y-h*.7,x+lean,y-h);c.bezierCurveTo(x+lean+w*.2,y-h*.65,x+w,y-h*.5,x+w,y);c.closePath()}
function drawAura(c,el,t,k){
  const E=ELEM[el];c.save();
  if(el==='glut'){for(const [col,sc] of [[['#ff3a1a00','#ff4a1acc','#ffb04a'],1],[['#ffd24a00','#ffd24add','#fff6c0'],.62]])
      for(let i=0;i<7;i++){const d=i-3,h=(48+14*Math.sin(t*7+i*1.9))*k*sc*(1-Math.abs(d)/5.5),x=d*9*sc;
        flame(c,x,-6,7*sc,h,Math.sin(t*4+i)*7);c.fillStyle=lg(c,0,-6-h,0,-6,col);c.fill()}}
  else if(el==='flut'){c.lineCap='round';for(let i=0;i<4;i++){const a=t*1.6+i*1.57,r=(30+i*5)*k;
      c.strokeStyle='#123f86aa';c.lineWidth=6*k;c.beginPath();c.ellipse(0,-40,r,r*.8,0,a,a+2);c.stroke();
      c.strokeStyle='#7fd0ffdd';c.lineWidth=3*k;c.stroke();c.strokeStyle='#ffffffcc';c.lineWidth=1;c.stroke();
      c.fillStyle='#bfe8ff';ell(c,Math.cos(a+2)*r,-40+Math.sin(a+2)*r*.8,2*k,2*k)}}
  else if(el==='hain'){c.strokeStyle='#8af07a88';c.lineWidth=3*k;c.lineCap='round';
      for(let i=0;i<2;i++){c.beginPath();c.ellipse(0,-40,34*k,24*k,.3*i,t*1.2+i*3,t*1.2+i*3+2.4);c.stroke()}
      for(let i=0;i<8;i++){const a=t*1.1+i*.785,x=Math.cos(a)*34*k,y=-40+Math.sin(a)*24*k;
        EP(c,x,y,5*k,2.2*k,a+1);F(c,i%2?'#46c463':'#a6f06a',.7)}}
  else if(el==='sturm'){const R=rng(Math.floor(t*12)*31+7);c.lineCap='round';c.lineJoin='miter';
      for(let i=0;i<4*k;i++){const a=R()*6.28;let x=Math.cos(a)*16,y=-40+Math.sin(a)*20;const pts=[[x,y]];
        for(let j=0;j<4;j++){x+=Math.cos(a)*9*k+(R()-.5)*12;y+=Math.sin(a)*9*k+(R()-.5)*12;pts.push([x,y])}
        for(const [col,w] of [['#f2cf3599',5],['#fff6b8',2.2],['#fff',1]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();pts.forEach((p,j)=>j?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()}}}
  else if(el==='licht'){c.translate(0,-42);c.rotate(t*.3);
      for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.fillStyle=lg(c,0,0,0,-52*k,['#fffbe0cc','#ffe7a300']);c.beginPath();c.moveTo(-3,0);c.lineTo(0,-54*k);c.lineTo(3,0);c.fill()}
      }
  else{for(let i=0;i<7;i++){const p=((t*18+i*13)%64)/64,x=Math.sin(i*2.1+t)*20*k,y=-4-p*70*k;
      c.globalAlpha=(1-p)*.7;c.fillStyle=i%2?'#3a1d78':'#9a68ff';ell(c,x,y,(9+p*8)*k,(7+p*6)*k)}}
  c.restore();
}
function drawWings(c,E,t){const fl=Math.sin(t*2.5)*.08;
  for(const sd of[-1,1]){c.save();c.translate(sd*5,-37);c.scale(sd,1);c.rotate(fl);
    for(let i=5;i>=0;i--){const len=46-i*4.5,a=-1.25+i*.3;c.save();c.rotate(a);EP(c,len/2+5,0,len/2,4.6);F(c,lg(c,0,0,len+8,0,['#ffffff',E.l,E.c]),.8);c.restore()}
    EP(c,9,-3,11,6.5,-.5);F(c,lg(c,0,-9,0,4,['#ffffff',E.l]),.8);c.restore()}}
function drawCape(c,col,t){const s=Math.sin(t*2)*3;c.beginPath();c.moveTo(-10,-39);c.quadraticCurveTo(-21,-18,-19+s,-1);
  c.lineTo(-10+s,-4);c.lineTo(-3+s,0);c.lineTo(4+s,-4);c.lineTo(12+s,0);c.lineTo(19+s,-2);c.quadraticCurveTo(21,-18,10,-39);c.closePath();
  F(c,lg(c,0,-39,0,0,[col,shade(col,-.45)]),1.1)}

/* Haare */
function backHair(c,L,t){const H=L.hair,sw=Math.sin(t*2)*2.2,g=lg(c,0,-72,0,-20,[shade(H,.2),H,shade(H,-.35)]);
  if(L.hs==='long'){c.beginPath();c.moveTo(-14,-62);c.bezierCurveTo(-22,-50,-18,-36,-19+sw,-20);c.lineTo(-13+sw,-24);c.lineTo(-8+sw,-19);c.lineTo(-2+sw,-23);
    c.lineTo(3+sw,-18);c.lineTo(9+sw,-23);c.lineTo(14+sw,-19);c.lineTo(19+sw,-21);c.bezierCurveTo(18,-36,22,-50,14,-62);c.closePath();F(c,g,1.1)}
  else if(L.hs==='wild'){const p=[];for(let i=0;i<=14;i++){const a=Math.PI*.15+i/14*Math.PI*.7,r=i%2?17:26;p.push([Math.cos(a)*r*(i%2?1:1.1)+(i%2?0:sw),-50+Math.sin(a)*r+6])}
    p.unshift([-15,-62]);p.push([15,-62]);poly(c,p.reverse());F(c,g,1.1)}
  else if(L.hs==='tail'){c.beginPath();c.moveTo(6,-66);c.bezierCurveTo(26,-66,28+sw,-44,20+sw*1.5,-26);c.lineTo(18+sw,-34);c.lineTo(14+sw,-28);
    c.bezierCurveTo(18,-44,16,-56,4,-60);c.closePath();F(c,g,1.1);EP(c,8,-64,3,3);F(c,L.acc,.8)}
  else if(L.hs==='twin'){for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*12,-64);c.bezierCurveTo(sd*30,-62,sd*(26+sw),-40,sd*(22+sw),-22);
      c.lineTo(sd*(19+sw),-30);c.lineTo(sd*(15+sw),-25);c.bezierCurveTo(sd*18,-42,sd*18,-56,sd*10,-58);c.closePath();F(c,g,1.1);EP(c,sd*13,-63,2.8,2.8);F(c,L.acc,.8)}}
  else if(L.hs==='spike'){const p=[];for(let i=0;i<=10;i++){const a=Math.PI*.1+i/10*Math.PI*.8;const r=i%2?15:22;p.push([Math.cos(a)*r,-52-Math.sin(-a)*r*.4+Math.sin(a)*4])}
    poly(c,[[-14,-60],...p,[14,-60]]);F(c,g,1.1)}
  else if(L.hs==='bun'){EP(c,0,-72,6.5,6);F(c,g,1.1)}
}
function frontHair(c,L){const H=L.hair,g=lg(c,0,-72,0,-48,[shade(H,.4),H,shade(H,-.2)]);
  const bangs=[[13,-50],[11,-56.5],[8.5,-49],[5,-57.5],[2,-50.5],[-1.2,-58],[-4.5,-50],[-7.5,-57],[-10,-49],[-12.5,-56],[-15.5,-48]];
  c.beginPath();c.moveTo(-15.5,-48);
  if(L.hs==='spike'||L.hs==='wild'){for(const p of [[-19,-58],[-14.5,-61],[-18,-70],[-9.5,-67],[-8,-79],[-1.5,-70],[4,-80],[7,-68],[15,-73],[13,-62],[19,-59],[15.5,-48]])c.lineTo(p[0],p[1])}
  else{c.bezierCurveTo(-18,-63,-10,-71,0,-71);c.bezierCurveTo(10,-71,18,-63,15.5,-48)}
  for(const p of bangs)c.lineTo(p[0],p[1]);c.closePath();F(c,g,1.1);
  for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*15.5,-57);c.quadraticCurveTo(sd*18,-46,sd*14.5,-37);c.quadraticCurveTo(sd*13,-46,sd*11.5,-52);c.closePath();F(c,g,1)}
  c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=1.5;c.lineCap='round';
  c.beginPath();c.arc(0,-57,10,Math.PI*1.18,Math.PI*1.42);c.stroke();c.beginPath();c.arc(0,-57,10,Math.PI*1.58,Math.PI*1.78);c.stroke();
}
function face(c,L){
  c.beginPath();c.moveTo(-13.5,-55);c.bezierCurveTo(-13.5,-45,-7,-41,0,-39.5);c.bezierCurveTo(7,-41,13.5,-45,13.5,-55);c.arc(0,-55,13.5,0,Math.PI,true);c.closePath();
  F(c,lg(c,0,-68,0,-40,[shade(L.skin,.15),L.skin]),1.1);
  const eye=L.eye;
  for(const sd of[-1,1]){const ex=sd*5.4,ey=-49.5;
    EP(c,ex,ey,3.4,4.3);c.fillStyle='#fff';c.fill();
    EP(c,ex+sd*.2,ey+.5,2.6,3.7);c.fillStyle=lg(c,0,ey-4,0,ey+4,[shade(eye,-.55),eye,shade(eye,.45)]);c.fill();
    EP(c,ex+sd*.2,ey+.4,1.2,2);c.fillStyle='#120a18';c.fill();
    c.fillStyle='#fff';ell(c,ex-1,ey-1.7,1.15,1.15);ell(c,ex+1.1,ey+1.8,.55,.55);
    c.strokeStyle=OL;c.lineWidth=1.8;c.lineCap='round';c.beginPath();c.ellipse(ex,ey,3.7,4.5,0,Math.PI*1.08,Math.PI*1.92);c.stroke();
    c.beginPath();c.moveTo(ex+sd*3.4,ey-2.3);c.lineTo(ex+sd*4.8,ey-3.4);c.stroke();
    c.strokeStyle=shade(L.hair,-.35);c.lineWidth=1.3;c.beginPath();c.moveTo(ex-sd*2.4,ey-6.2);c.lineTo(ex+sd*2.8,ey-7.4);c.stroke()}
  c.strokeStyle=OL;c.lineWidth=.9;c.beginPath();c.moveTo(-1.6,-43.4);c.quadraticCurveTo(0,-42.6,1.6,-43.4);c.stroke();
  c.fillStyle='#ff8a8a55';ell(c,-8.5,-45,2.4,1.2);ell(c,8.5,-45,2.4,1.2);
}
function gear(c,L,E,M,t,pass){
  const g=L.gear;
  if(pass==='back'){if(g==='hood'){EP(c,0,-56,18.5,19);F(c,lg(c,0,-76,0,-38,[E.c,E.d]),1.1)}return}
  if(g==='helm'||g==='winghelm'){
    if(g==='winghelm')for(const sd of[-1,1])for(let i=0;i<3;i++){c.save();c.translate(sd*14,-60);c.scale(sd,1);c.rotate(-.9+i*.35);EP(c,9,0,8-i,2.6);F(c,lg(c,0,0,16,0,['#fff',E.l,E.c]),.8);c.restore()}
    c.beginPath();c.moveTo(-15.8,-56);c.bezierCurveTo(-16.5,-68,-9,-73,0,-73);c.bezierCurveTo(9,-73,16.5,-68,15.8,-56);c.quadraticCurveTo(0,-61,-15.8,-56);c.closePath();
    F(c,lg(c,-12,-73,12,-56,M),1.1);c.strokeStyle=GOLD[1];c.lineWidth=1.6;c.beginPath();c.moveTo(-15,-57.2);c.quadraticCurveTo(0,-61.6,15,-57.2);c.stroke();
    poly(c,[[-2.2,-72],[0,-84],[2.2,-72]]);F(c,lg(c,0,-84,0,-72,GOLD),.9);EP(c,0,-64.5,2,2.4);c.fillStyle=E.c;c.fill();
    for(const sd of[-1,1]){poly(c,[[sd*15.8,-57],[sd*16.2,-46],[sd*12.8,-48.5]]);F(c,lg(c,0,-57,0,-46,M),.9)}}
  else if(g==='horns'){for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*8,-66);c.bezierCurveTo(sd*16,-74,sd*24,-72,sd*25,-84);c.bezierCurveTo(sd*20,-76,sd*15,-70,sd*12,-63);c.closePath();
      F(c,lg(c,0,-84,0,-63,['#5a4a6a','#2a2036','#120c18']),1)}}
  else if(g==='tiara'){c.strokeStyle=GOLD[1];c.lineWidth=1.8;c.beginPath();c.arc(0,-52,14,Math.PI*1.2,Math.PI*1.8);c.stroke();
    poly(c,[[-2.5,-63.5],[0,-68],[2.5,-63.5],[0,-61.5]]);F(c,E.c,.8)}
  else if(g==='hood'){c.strokeStyle=OL;c.lineWidth=5.4;c.beginPath();c.arc(0,-55,16,Math.PI*1.02,Math.PI*1.98);c.stroke();c.strokeStyle=E.d;c.lineWidth=3.6;c.stroke()}
  else if(g==='halo'){c.save();c.shadowColor=E.c;c.shadowBlur=10;c.strokeStyle=GOLD[0];c.lineWidth=2.6;c.beginPath();c.ellipse(0,-82+Math.sin(t*2)*1.2,11,3.2,0,0,7);c.stroke();c.restore()}
  else if(g==='crown'){poly(c,[[-9,-66],[-10,-76],[-5,-71],[0,-79],[5,-71],[10,-76],[9,-66]]);F(c,lg(c,0,-79,0,-66,GOLD),1);
    c.fillStyle=E.c;ell(c,0,-69.5,1.6,1.6);ell(c,-5.5,-68.5,1.2,1.2);ell(c,5.5,-68.5,1.2,1.2)}
}

/* Körper */
function limb(c,x0,y0,x1,y1,w,col){c.lineCap='round';c.strokeStyle=OL;c.lineWidth=w+1.8;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function hand(c,x,y,skin){EP(c,x,y,2.7,2.7);F(c,skin,.9)}
function body(c,h,L,E,M,t){
  const sw=Math.sin(t*2)*1;
  limb(c,-4.5,-18,-4.8,-10,4.6,'#2a2238');limb(c,4.5,-18,4.8,-10,4.6,'#2a2238');
  for(const sd of[-1,1]){poly(c,[[sd*1.3,-12],[sd*8,-12],[sd*8.6,-3],[sd*11,-1],[sd*11,.9],[sd*1,.9]]);F(c,lg(c,-10,-12,10,1,M),1);
    EP(c,sd*4.8,-12.5,3.7,2.9);F(c,lg(c,0,-15,0,-10,[M[0],M[1]]),.9)}
  c.beginPath();c.moveTo(-9,-24);c.lineTo(9,-24);c.lineTo(13.5+sw,-10);c.quadraticCurveTo(0,-6.5,-13.5+sw,-10);c.closePath();F(c,lg(c,0,-24,0,-8,[E.c,E.d]),1.1);
  c.strokeStyle=GOLD[1];c.lineWidth=1.1;c.beginPath();c.moveTo(-12.8+sw,-11.2);c.quadraticCurveTo(0,-8,12.8+sw,-11.2);c.stroke();
  poly(c,[[-3,-24],[3,-24],[4.2,-8],[-4.2,-8]]);F(c,L.acc,.8);
  c.beginPath();c.moveTo(-9.8,-39);c.lineTo(9.8,-39);c.quadraticCurveTo(10.5,-30,7.8,-22.5);c.lineTo(-7.8,-22.5);c.quadraticCurveTo(-10.5,-30,-9.8,-39);c.closePath();
  F(c,lg(c,-9,-39,9,-22,M),1.1);
  c.strokeStyle=GOLD[1];c.lineWidth=1.2;c.beginPath();c.moveTo(-8,-37);c.quadraticCurveTo(0,-33,8,-37);c.stroke();
  rr(c,-8.6,-25,17.2,3,1);F(c,'#3a2a1a',.8);rr(c,-2,-25.6,4,4.2,1);F(c,lg(c,0,-26,0,-21,GOLD),.7);
  c.save();c.shadowColor=E.c;c.shadowBlur=7;poly(c,[[0,-34],[2.6,-31],[0,-28],[-2.6,-31]]);F(c,E.c,.8);c.restore();c.fillStyle='#fff';ell(c,-.7,-32,.7,.9);
}
const HANDS={bogen:[[14,-24],[-17,-30]],buch:[[14,-24],[-15,-28]],armbrust:[[7,-27],[-3,-25]],dolche:[[14,-23],[-14,-23]]};
function arms(c,h,L,E,M,pass){const hp=HANDS[h.w]||[[14,-24],[-14,-23]];
  if(pass==='arms'){for(const [i,sd] of [[1,-1],[0,1]]){const [hx,hy]=hp[i],sx=sd*10,sy=-35,ex=(sx+hx)/2+sd*2,ey=(sy+hy)/2;
      limb(c,sx,sy,ex,ey,4.6,E.d);limb(c,ex,ey,hx,hy,4.4,M[1]);hand(c,hx,hy,L.skin)}}
  else{for(const sd of[-1,1]){EP(c,sd*11,-36.5,6.8,5.2,sd*.35);F(c,lg(c,sd*6,-41,sd*16,-32,M),1.1);
      c.strokeStyle=GOLD[1];c.lineWidth=1.1;c.beginPath();c.ellipse(sd*11,-36.5,4.6,3.2,sd*.35,Math.PI*1.1,Math.PI*1.9);c.stroke()}}
  return hp;
}

/* Waffen */
function blade(c,w,len,E,glow,cols){cols=cols||WCOL;poly(c,[[-w/2,0],[-w/2,-len+w],[0,-len],[w/2,-len+w],[w/2,0]]);
  c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=9}F(c,lg(c,-w/2,0,w/2,0,cols||STEEL),1);c.restore();
  c.strokeStyle='#ffffffaa';c.lineWidth=.9;c.beginPath();c.moveTo(0,-2);c.lineTo(0,-len+w+1);c.stroke();
  if(glow){c.strokeStyle=E.c;c.globalAlpha=.7;c.lineWidth=1.2;c.beginPath();c.moveTo(w/2,-1);c.lineTo(w/2,-len+w);c.lineTo(0,-len);c.stroke();c.globalAlpha=1}}
function guard(c,w,E){rr(c,-w/2,-1.6,w,3.2,1.5);F(c,lg(c,0,-2,0,2,GOLD),.9);EP(c,0,0,1.6,1.6);c.fillStyle=E.c;c.fill()}
function grip(c,len){rr(c,-1.4,1.4,2.8,len,1);F(c,'#3a2418',.8);EP(c,0,len+2.2,2,2);F(c,GOLD[1],.8)}
function shaft(c,y0,y1,w,col){rr(c,-w/2,y1,w,y0-y1,w/2);F(c,lg(c,-w/2,0,w/2,0,col||['#b0804a','#6a4424']),.9)}
function weapon(c,h,E,M,t,hp){
  const glow=h.r>=3,[R0,L0]=hp;c.save();
  switch(h.w){
  case'schwert':c.translate(R0[0],R0[1]);c.rotate(-.38);grip(c,7);blade(c,4.8,48,E,glow);guard(c,12,E);break;
  case'grossschwert':c.translate(R0[0],R0[1]);c.rotate(-.55);grip(c,10);blade(c,10,60,E,glow);
    c.fillStyle=E.c;c.globalAlpha=.55;poly(c,[[-1.5,-6],[1.5,-6],[1.5,-44],[0,-48],[-1.5,-44]]);c.fill();c.globalAlpha=1;guard(c,18,E);break;
  case'katana':c.translate(R0[0],R0[1]);c.rotate(-.75);rr(c,-1.5,1,3,11,1);F(c,'#20141c',.8);
    c.strokeStyle='#c9a24a';c.lineWidth=.6;for(let i=0;i<4;i++){c.beginPath();c.moveTo(-1.5,2+i*2.6);c.lineTo(1.5,3.3+i*2.6);c.stroke()}
    c.beginPath();c.moveTo(-1.7,-1);c.quadraticCurveTo(-3.5,-30,5,-58);c.quadraticCurveTo(.5,-30,1.7,-1);c.closePath();
    c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=9}F(c,lg(c,-2,0,2,0,STEEL),1);c.restore();EP(c,0,-.5,4.4,1.7);F(c,GOLD[1],.8);break;
  case'axt':c.translate(R0[0],R0[1]);c.rotate(-.22);shaft(c,14,-50,2.8);
    c.beginPath();c.moveTo(1,-48);c.bezierCurveTo(11,-58,22,-50,20,-33);c.bezierCurveTo(13,-38,7,-36,1,-34);c.closePath();c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=9}F(c,lg(c,0,-55,20,-33,STEEL),1);c.restore();
    c.beginPath();c.moveTo(-1,-47);c.bezierCurveTo(-8,-53,-14,-47,-13,-37);c.bezierCurveTo(-8,-40,-4,-38,-1,-36);c.closePath();F(c,lg(c,-13,-50,0,-37,STEEL),1);
    rr(c,-2.6,-50,5.2,17,1.5);F(c,lg(c,0,-50,0,-33,GOLD),.9);break;
  case'hammer':c.translate(R0[0],R0[1]);c.rotate(-.18);shaft(c,14,-44,3);rr(c,-12,-56,24,13,3);F(c,lg(c,-12,-56,12,-43,M),1.1);
    rr(c,-13.5,-57,4,15,1.5);F(c,GOLD[1],.9);rr(c,9.5,-57,4,15,1.5);F(c,GOLD[1],.9);c.save();c.shadowColor=E.c;c.shadowBlur=glow?10:0;EP(c,0,-49.5,3,3);F(c,E.c,.8);c.restore();break;
  case'speer':c.translate(R0[0],R0[1]);c.rotate(.12);shaft(c,24,-62,2.4,[GOLD[0],GOLD[2]]);
    poly(c,[[0,-84],[4.5,-70],[2,-62],[-2,-62],[-4.5,-70]]);c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=9}F(c,lg(c,-4,0,4,0,STEEL),1);c.restore();
    poly(c,[[-2,-63],[-8,-67],[-3,-60]]);F(c,GOLD[1],.8);poly(c,[[2,-63],[8,-67],[3,-60]]);F(c,GOLD[1],.8);
    c.strokeStyle=E.c;c.lineWidth=2;c.beginPath();c.moveTo(0,-60);c.quadraticCurveTo(-3,-54,-1+Math.sin(t*3)*2,-48);c.stroke();break;
  case'sense':c.translate(R0[0],R0[1]);c.rotate(.15);shaft(c,22,-58,2.6,['#4a3a5a','#1e1626']);
    c.beginPath();c.moveTo(1,-56);c.bezierCurveTo(-14,-66,-30,-58,-40,-40);c.bezierCurveTo(-27,-51,-12,-53,1,-49);c.closePath();
    c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=11}F(c,lg(c,-40,-60,0,-48,['#5c6680','#c3cbdc','#ffffff']),1);c.restore();
    c.strokeStyle=E.c;c.lineWidth=1.2;c.beginPath();c.moveTo(-36,-42);c.bezierCurveTo(-26,-52,-12,-54,0,-50);c.stroke();break;
  case'stab':c.translate(R0[0],R0[1]);c.rotate(.05);shaft(c,18,-52,2.6,[GOLD[0],GOLD[2]]);
    c.strokeStyle=OL;c.lineWidth=3.6;c.beginPath();c.arc(0,-60,7.5,0,7);c.stroke();c.strokeStyle=GOLD[1];c.lineWidth=2.2;c.stroke();
    for(const sd of[-1,1]){c.save();c.translate(sd*7,-62);c.scale(sd,1);EP(c,4,-2,5,1.8,-.6);F(c,'#fff',.7);c.restore()}
    c.save();c.shadowColor=E.c;c.shadowBlur=14;const by=-60+Math.sin(t*3)*1.5;poly(c,[[0,by-6],[3.6,by],[0,by+6],[-3.6,by]]);F(c,lg(c,0,by-6,0,by+6,[E.l,E.c,E.d]),.8);c.restore();break;
  case'dolche':for(const [p,a] of [[R0,2.5],[L0,-2.5]]){c.save();c.translate(p[0],p[1]);c.rotate(a);grip(c,4);blade(c,3.6,16,E,glow);guard(c,7,E);c.restore()}break;
  case'schild':c.save();c.translate(R0[0],R0[1]);c.rotate(-.5);grip(c,6);blade(c,4,32,E,glow);guard(c,10,E);c.restore();
    c.beginPath();c.moveTo(-27,-42);c.lineTo(-6,-42);c.lineTo(-6,-29);c.quadraticCurveTo(-7,-16,-16.5,-9);c.quadraticCurveTo(-26,-16,-27,-29);c.closePath();F(c,lg(c,-27,-42,-6,-9,M),1.2);
    c.beginPath();c.moveTo(-24,-39);c.lineTo(-9,-39);c.lineTo(-9,-29.5);c.quadraticCurveTo(-10,-19,-16.5,-13);c.quadraticCurveTo(-23,-19,-24,-29.5);c.closePath();F(c,lg(c,0,-39,0,-13,[E.c,E.d]),.8);
    rr(c,-18,-38,3,23,1);F(c,GOLD[1],.7);rr(c,-23,-31,13,3,1);F(c,GOLD[1],.7);break;
  case'bogen':c.translate(L0[0],L0[1]);for(const [col,w] of [[OL,4.6],[GOLD[1],3]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(4,-30);
      c.quadraticCurveTo(-8,-26,-6,-12);c.quadraticCurveTo(-4,-4,-10,2);c.moveTo(4,30);c.quadraticCurveTo(-8,26,-6,12);c.quadraticCurveTo(-4,4,-10,-2);c.stroke()}
    c.strokeStyle='#ffffffcc';c.lineWidth=.8;c.beginPath();c.moveTo(4,-30);c.lineTo(4,30);c.stroke();
    if(glow){c.save();c.shadowColor=E.c;c.shadowBlur=8;EP(c,-6,0,2.4,4);F(c,E.c,.7);c.restore()}break;
  case'buch':{c.translate(L0[0]-8,L0[1]-14+Math.sin(t*2)*2);c.save();c.rotate(t*.6);c.strokeStyle=E.c;c.globalAlpha=.55;c.lineWidth=1;
    c.beginPath();c.arc(0,0,15,0,7);c.stroke();c.beginPath();c.arc(0,0,11,0,7);c.stroke();for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.fillRect(-1,-14,2,3)}c.restore();
    poly(c,[[0,2],[-11,-1],[-12,-10],[0,-7]]);F(c,'#f6ecd2',.9);poly(c,[[0,2],[11,-1],[12,-10],[0,-7]]);F(c,'#efe2c0',.9);
    poly(c,[[0,3.2],[-12.5,0],[-11,-1],[0,2],[11,-1],[12.5,0]]);F(c,E.d,.8);c.strokeStyle=E.c;c.lineWidth=.7;
    for(let i=0;i<3;i++){c.beginPath();c.moveTo(-9,-7+i*2.2);c.lineTo(-2,-5+i*2.2);c.moveTo(2,-5+i*2.2);c.lineTo(9,-7+i*2.2);c.stroke()}break}
  case'armbrust':c.translate(R0[0]-6,R0[1]);rr(c,-6,-2,26,4,1.5);F(c,lg(c,0,-2,0,2,['#b0804a','#5a3a1e']),.9);
    for(const [col,w] of [[OL,4],[M[1],2.6]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(16,-14);c.quadraticCurveTo(24,0,16,14);c.stroke()}
    c.strokeStyle='#fff';c.lineWidth=.7;c.beginPath();c.moveTo(16,-14);c.lineTo(9,0);c.lineTo(16,14);c.stroke();
    poly(c,[[9,-.8],[27,-.8],[31,0],[27,.8],[9,.8]]);F(c,E.c,.6);break;
  }
  c.restore();
}

/* Held komplett */
function drawHero(c,h,x,y,s,t){
  const L=h.look,E=ELEM[h.el],M=MET[L.metal];
  c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';c.lineCap='round';
  c.fillStyle='rgba(0,0,0,.35)';ell(c,0,1,20,5);
  c.translate(0,Math.sin(t*2.2+(h.i||0))*1.2);
  WCOL=h.r>=6?[E.l,'#ffffff',E.c]:null;
  if(h.r>=4)drawAura(c,h.el,t,h.r>=7?2:h.r>=6?1.7:h.r>=5?1.45:1);
  if(h.r>=6){c.save();c.translate(0,-50);c.rotate(t*.5);c.strokeStyle=E.c;c.globalAlpha=.55;c.lineWidth=1.3;c.beginPath();c.arc(0,0,30,0,7);c.stroke();
    c.globalAlpha=.35;c.beginPath();c.arc(0,0,25,0,7);c.stroke();c.globalAlpha=.8;for(let i=0;i<8;i++){c.rotate(Math.PI/4);poly(c,[[0,-31.5],[2,-27.5],[0,-23.5],[-2,-27.5]]);c.fillStyle=E.l;c.fill()}c.restore()}
  if(L.wings)drawWings(c,E,t);
  if(L.cape)drawCape(c,E.d,t);
  gear(c,L,E,M,t,'back');backHair(c,L,t);
  body(c,h,L,E,M,t);
  const hp=arms(c,h,L,E,M,'arms');
  if(h.w==='schild'||h.w==='bogen'||h.w==='buch')weapon(c,h,E,M,t,hp);
  arms(c,h,L,E,M,'pads');
  face(c,L);frontHair(c,L);gear(c,L,E,M,t,'front');
  if(!(h.w==='schild'||h.w==='bogen'||h.w==='buch')){weapon(c,h,E,M,t,hp);if(h.w!=='dolche')hand(c,hp[0][0],hp[0][1],L.skin)}
  if(h.r>=3)for(let i=0;i<3;i++){const a=t*1.5+i*2.1,k=(Math.sin(t*4+i*2)+1)/2;star4(c,Math.cos(a)*24,-44+Math.sin(a)*28,1.5+k*2.5*Math.min(4,h.r-2)/3,'#fff')}
  if(h.r>=6)for(const sd of[-1,1]){const fy=-44+Math.sin(t*2.4+sd)*3;c.save();c.translate(sd*22,fy);c.rotate(sd*.4+Math.sin(t*1.7)*.15);
    poly(c,[[0,-7],[4,0],[0,8],[-4,0]]);c.shadowColor=E.c;c.shadowBlur=8;F(c,lg(c,-4,-7,4,8,MET[L.metal]),.8);c.restore()}
  if(h.r>=7){c.save();c.globalCompositeOperation='lighter';const g=c.createRadialGradient(0,-42,4,0,-42,46);g.addColorStop(0,E.c+'55');g.addColorStop(1,E.c+'00');
    c.fillStyle=g;ell(c,0,-42,46,52);for(let i=0;i<9;i++){const k=((t*.45+i/9)%1),px=Math.sin(i*2.3+t)*18;c.globalAlpha=1-k;c.fillStyle=i%2?E.l:'#fff';ell(c,px,-6-k*80,1.6,1.6)}c.restore()}
  WCOL=null;c.restore();
}

/* Gegner */
function drawFoe(c,f,x,y,s,t){
  const E=ELEM[f.el];c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=f.alpha;c.lineJoin='round';
  c.fillStyle='rgba(0,0,0,.35)';ell(c,0,4,f.r*.9,6);
  if(f.named&&f.alpha>.5){drawAura(c,f.el,t,1.5)}
  const fl=f.flash>0,body=fl?'#fff':lg(c,0,-f.r*2,0,0,[E.l,E.c,E.d]),eyeY={slime:-22,falke:-30,golem:-53,wisp:-28,drache:-59,pilz:-14,kaefer:-20,ritter:-50,titan:-74,hydra:null}[f.type];
  if(f.type==='slime'){const w=Math.sin(t*3+f.i)*2;c.beginPath();c.moveTo(-26-w,0);c.bezierCurveTo(-28,-30,-10,-40+w,0,-40+w);
    c.bezierCurveTo(10,-40+w,28,-30,26+w,0);c.closePath();F(c,body,1.4);c.fillStyle='#ffffff77';ell(c,-10,-28,6,4)}
  else if(f.type==='falke'){const fw=Math.sin(t*9+f.i)*10;
    for(const sd of[-1,1]){poly(c,[[sd*6,-30],[sd*36,-42-fw],[sd*30,-32-fw*.5],[sd*34,-26-fw*.3],[sd*22,-20]]);F(c,fl?'#fff':lg(c,0,-42,0,-20,[E.c,E.d]),1.2)}
    EP(c,0,-24,12,18);F(c,body,1.3);poly(c,[[-3,-26],[3,-26],[0,-18]]);F(c,'#f2b33a',.8)}
  else if(f.type==='golem'){const st=fl?'#fff':lg(c,0,-62,0,0,['#a9a4b8','#5a5568','#2e2b3a']);
    rr(c,-36,-42,13,30,6);F(c,st,1.3);rr(c,23,-42,13,30,6);F(c,st,1.3);rr(c,-24,-44,48,40,9);F(c,st,1.4);rr(c,-15,-63,30,22,8);F(c,st,1.4);
    c.save();c.strokeStyle=E.c;c.lineWidth=2.2;c.shadowColor=E.c;c.shadowBlur=9;c.beginPath();c.moveTo(-10,-38);c.lineTo(-2,-28);c.lineTo(-8,-16);c.moveTo(12,-34);c.lineTo(6,-22);c.stroke();c.restore()}
  else if(f.type==='wisp'){const k=Math.sin(t*7+f.i)*3;c.save();c.shadowColor=E.c;c.shadowBlur=18;c.beginPath();c.moveTo(0,-56-k);
    c.bezierCurveTo(16,-40,22,-20,14,-8);c.quadraticCurveTo(0,2,-14,-8);c.bezierCurveTo(-22,-20,-12,-38,0,-56-k);F(c,body,1.2);c.restore()}
  else if(f.type==='pilz'){rr(c,-8,-20,16,20,5);F(c,fl?'#fff':lg(c,0,-20,0,0,['#fff5e0','#d9c7a4']),1.2);
    c.beginPath();c.moveTo(-26,-18);c.bezierCurveTo(-26,-44,26,-44,26,-18);c.quadraticCurveTo(0,-12,-26,-18);F(c,body,1.4);
    c.fillStyle='#ffffffcc';ell(c,-12,-30,4,3);ell(c,8,-34,3,2.4);ell(c,16,-24,2.6,2)}
  else if(f.type==='kaefer'){c.strokeStyle=OL;c.lineWidth=2;for(const sd of[-1,1])for(let i=0;i<3;i++){c.beginPath();c.moveTo(sd*14,-14+i*5);c.lineTo(sd*28,-6+i*6);c.stroke()}
    EP(c,0,-38,9,8);F(c,fl?'#fff':E.d,1.2);poly(c,[[0,-44],[-3,-60],[4,-46]]);F(c,lg(c,0,-60,0,-44,GOLD),1);
    EP(c,0,-18,22,18);F(c,body,1.4);c.strokeStyle=OL;c.lineWidth=1.3;c.beginPath();c.moveTo(0,-36);c.lineTo(0,0);c.stroke();c.fillStyle='#ffffff55';ell(c,-10,-26,5,7,.3)}
  else if(f.type==='ritter'){const st=fl?'#fff':lg(c,-20,-70,20,0,MET.dark);
    poly(c,[[-6,-14],[-6,0],[-1,0],[-1,-14]]);F(c,st,1);poly(c,[[6,-14],[6,0],[1,0],[1,-14]]);F(c,st,1);
    c.beginPath();c.moveTo(-16,-44);c.lineTo(16,-44);c.lineTo(12,-14);c.lineTo(-12,-14);c.closePath();F(c,st,1.3);
    EP(c,-17,-43,8,6);F(c,st,1.2);EP(c,17,-43,8,6);F(c,st,1.2);
    c.beginPath();c.moveTo(-11,-46);c.bezierCurveTo(-12,-62,12,-62,11,-46);c.closePath();F(c,st,1.3);
    poly(c,[[-2,-58],[0,-72],[2,-58]]);F(c,E.c,1);
    c.save();c.translate(22,-28);c.rotate(.3);blade(c,4,34,E,true);guard(c,10,E);c.restore()}
  else if(f.type==='titan'){const st=fl?'#fff':lg(c,-30,-90,30,0,MET.dark),gl=E.c;
    for(const sd of[-1,1]){rr(c,sd*16-7,-26,14,26,4);F(c,st,1.3);poly(c,[[sd*9,-2],[sd*26,-2],[sd*27,2],[sd*8,2]]);F(c,st,1.1)}
    c.beginPath();c.moveTo(-26,-66);c.lineTo(26,-66);c.lineTo(20,-24);c.lineTo(-20,-24);c.closePath();F(c,st,1.5);
    for(const sd of[-1,1]){rr(c,sd*34-8,-62,16,40,7);F(c,st,1.3);EP(c,sd*30,-64,14,10);F(c,st,1.4);
      poly(c,[[sd*24,-70],[sd*30,-88],[sd*36,-70]]);F(c,lg(c,0,-88,0,-70,GOLD),1);poly(c,[[sd*34,-68],[sd*44,-82],[sd*42,-64]]);F(c,lg(c,0,-82,0,-64,GOLD),1)}
    EP(c,0,-74,11,10);F(c,st,1.3);for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*7,-80);c.bezierCurveTo(sd*14,-90,sd*22,-88,sd*22,-100);c.bezierCurveTo(sd*16,-92,sd*12,-88,sd*9,-76);F(c,lg(c,0,-100,0,-76,['#5a4a6a','#120c18']),1)}
    c.save();c.shadowColor=gl;c.shadowBlur=16;poly(c,[[0,-56],[6,-46],[0,-36],[-6,-46]]);F(c,gl,1);c.restore();
    c.strokeStyle=gl;c.lineWidth=1.4;c.globalAlpha=f.alpha*.8;c.beginPath();c.moveTo(-18,-60);c.lineTo(-8,-50);c.moveTo(18,-60);c.lineTo(8,-50);c.moveTo(-14,-30);c.lineTo(-4,-38);c.moveTo(14,-30);c.lineTo(4,-38);c.stroke();c.globalAlpha=f.alpha}
  else if(f.type==='glim'){const b=Math.abs(Math.sin(t*6+f.i))*6;c.translate(0,-b);c.beginPath();c.moveTo(-18,0);c.bezierCurveTo(-20,-22,-8,-30,0,-30);c.bezierCurveTo(8,-30,20,-22,18,0);c.closePath();
    c.save();c.shadowColor='#fff';c.shadowBlur=14;F(c,fl?'#fff':lg(c,-18,-30,18,0,['#ffffff','#c8d4ea','#7d8cad']),1.4);c.restore();
    c.fillStyle='#1b1226';ell(c,-6,-15,2.6,3.4);ell(c,6,-15,2.6,3.4);c.fillStyle='#fff';ell(c,-5.2,-16.4,1,1.2);ell(c,6.8,-16.4,1,1.2);
    for(let i=0;i<3;i++)star4(c,Math.cos(t*3+i*2.1)*24,-18+Math.sin(t*3+i*2.1)*14,2.5+Math.sin(t*8+i)*1.2,'#fff')}
  else if(f.type==='hydra'){const sk=fl?'#fff':lg(c,0,-70,0,0,[E.l,E.c,E.d]);
    c.beginPath();c.ellipse(0,-12,34,14,0,0,7);F(c,sk,1.4);c.beginPath();c.ellipse(-6,-22,24,11,0,0,7);F(c,sk,1.3);
    for(let k=-1;k<=1;k++){const sw=Math.sin(t*2.4+k*1.3)*5,hx=k*24+sw,hy=-62+Math.abs(k)*10;
      c.strokeStyle=OL;c.lineWidth=11.5;c.lineCap='round';c.beginPath();c.moveTo(k*8,-24);c.quadraticCurveTo(k*20,-44,hx,hy);c.stroke();
      c.strokeStyle=fl?'#fff':E.c;c.lineWidth=9;c.stroke();
      c.save();c.translate(hx,hy);c.rotate(k*.25);EP(c,0,0,10,8);F(c,sk,1.2);poly(c,[[-6,4],[0,13],[6,4]]);F(c,fl?'#fff':E.d,1);
      poly(c,[[-6,-5],[-11,-15],[-3,-7]]);F(c,'#f3e6c4',.9);poly(c,[[6,-5],[11,-15],[3,-7]]);F(c,'#f3e6c4',.9);
      c.save();c.shadowColor=E.c;c.shadowBlur=8;c.fillStyle=E.l;ell(c,-4,-1,2,2.4);ell(c,4,-1,2,2.4);c.restore();c.restore()}}
  else{const fw=Math.sin(t*3+f.i)*6,wg=fl?'#fff':lg(c,0,-72,0,-24,[E.c,E.d]);
    for(const sd of[-1,1]){poly(c,[[sd*12,-40],[sd*60,-70-fw],[sd*52,-46],[sd*62,-36],[sd*42,-30],[sd*46,-22],[sd*20,-24]]);F(c,wg,1.3)}
    c.beginPath();c.moveTo(16,-10);c.quadraticCurveTo(40,-4,46,-22);c.quadraticCurveTo(38,-10,14,-18);F(c,body,1.2);
    EP(c,0,-26,22,24);F(c,body,1.4);rr(c,-8,-52,16,20,6);F(c,body,1.2);EP(c,0,-58,13,12);F(c,body,1.4);
    for(const sd of[-1,1]){poly(c,[[sd*8,-66],[sd*17,-84],[sd*4,-69]]);F(c,'#f3e6c4',1)}
    c.fillStyle=E.l;c.globalAlpha=f.alpha*.5;ell(c,0,-22,12,15);c.globalAlpha=f.alpha}
  const glowEye=f.type==='golem'||f.type==='drache'||f.type==='ritter'||f.type==='titan';
  if(eyeY!=null){c.save();if(glowEye){c.shadowColor=E.c;c.shadowBlur=10}c.fillStyle=glowEye?E.l:'#1a1226';
  ell(c,-5,eyeY,2.6,3.2);ell(c,5,eyeY,2.6,3.2);if(!glowEye){c.fillStyle='#fff';ell(c,-5.8,eyeY-1.2,1,1);ell(c,4.2,eyeY-1.2,1,1)}c.restore()}
  if(f.named){const cy={titan:-104,hydra:-80,drache:-88,golem:-70,ritter:-76}[f.type]||-80;poly(c,[[-9,cy+8],[-10,cy-2],[-5,cy+3],[0,cy-5],[5,cy+3],[10,cy-2],[9,cy+8]]);F(c,lg(c,0,cy-5,0,cy+8,GOLD),1)}
  c.restore();
}

const THEME={hain:['#16352a','#6fae7a','#2b5a3e','#24452a','#d6ff9a'],glut:['#2a0f12','#c4532a','#4a1a17','#341712','#ffb36b'],
  flut:['#071a33','#2f7fb4','#0f3657','#0f2a42','#bfe9ff'],sturm:['#1b1d3a','#7a86c4','#2b2f5c','#24273f','#fff4a8'],
  licht:['#3a2f1a','#e8cf8a','#7a6638','#4a3d22','#ffffff'],schatten:['#0b0716','#4a2a6e','#1c1230','#140d22','#c9a6ff']};
function drawBg(c,t,el,ri,W,H){
  const T=THEME[el];c.fillStyle=lg(c,0,0,0,H*.62,[T[0],T[1]]);c.fillRect(0,0,W,H);
  c.fillStyle=T[2];c.beginPath();c.moveTo(0,H*.62);for(let x=0;x<=W;x+=8)c.lineTo(x,H*(.42+.06*Math.sin(x*.012+ri)+.03*Math.sin(x*.041+ri*2)));c.lineTo(W,H*.62);c.fill();
  c.fillStyle=lg(c,0,H*.58,0,H,[T[3],'#05060c']);c.beginPath();c.moveTo(0,H);c.lineTo(0,H*.6);for(let x=0;x<=W;x+=10)c.lineTo(x,H*(.6+.015*Math.sin(x*.03)));c.lineTo(W,H);c.fill();
  if(ri>=6){c.fillStyle='#05030c55';c.fillRect(0,0,W,H)}
  c.fillStyle=T[4];for(let i=0;i<26;i++){const px=(i*97.3+t*(8+i%5*3))%(W+20)-10,py=H*(.1+((i*53)%60)/100)+Math.sin(t+i)*6;
    c.globalAlpha=.25+.35*Math.abs(Math.sin(t*1.3+i));ell(c,px,py,1.6,1.6)}c.globalAlpha=1;
}

/* Porträts (zwischengespeichert) */
const PCACHE=new Map();
function portraitURL(h,big){const key=h.id+'e'+(h.ev||0)+(big?'b':'');if(PCACHE.has(key))return PCACHE.get(key);
  const S=big?440:180,cv=document.createElement('canvas');cv.width=cv.height=S;const c=cv.getContext('2d'),E=ELEM[h.el];
  if(!big){const g=c.createRadialGradient(S/2,S*.4,4,S/2,S/2,S*.75);g.addColorStop(0,E.c);g.addColorStop(1,E.d);c.fillStyle=g;c.fillRect(0,0,S,S);
    drawHero(c,{...h,i:0},S/2,S*1.13,S/76,1.2)}
  else drawHero(c,{...h,i:0},S/2,S*.93,S/118,1.2);
  const u=cv.toDataURL('image/png');PCACHE.set(key,u);return u}

/* Ausrüstungs-Symbole */
const ICACHE=new Map();
function itemURL(it){const key=it.t+it.r;if(ICACHE.has(key))return ICACHE.get(key);
  const S=96,cv=document.createElement('canvas');cv.width=cv.height=S;const c=cv.getContext('2d'),I=ITEMS[it.t],rc=RAR[it.r].c;
  const g=c.createRadialGradient(S/2,S/2,4,S/2,S/2,S*.7);g.addColorStop(0,shade(rc,-.2));g.addColorStop(1,'#0c0f1e');c.fillStyle=g;c.fillRect(0,0,S,S);
  c.translate(S/2,S/2);c.scale(S/48,S/48);c.lineJoin='round';c.lineCap='round';c.save();c.shadowColor=I.c;c.shadowBlur=8;
  if(it.t==='atk'){c.strokeStyle=OL;c.lineWidth=7;c.beginPath();c.arc(0,4,11,0,7);c.stroke();c.strokeStyle=GOLD[1];c.lineWidth=4.5;c.stroke();poly(c,[[0,-16],[6,-8],[0,-2],[-6,-8]]);F(c,lg(c,0,-16,0,-2,['#fff',I.c,shade(I.c,-.5)]),1.2)}
  else if(it.t==='hp'){c.strokeStyle=GOLD[1];c.lineWidth=1.6;c.beginPath();c.moveTo(-12,-18);c.quadraticCurveTo(0,-2,12,-18);c.stroke();
    c.beginPath();c.moveTo(0,16);c.bezierCurveTo(-16,4,-14,-10,-6,-10);c.quadraticCurveTo(-1,-10,0,-5);c.quadraticCurveTo(1,-10,6,-10);c.bezierCurveTo(14,-10,16,4,0,16);F(c,lg(c,0,-10,0,16,['#d6ffe0',I.c,'#166a3a']),1.3)}
  else if(it.t==='def'){c.beginPath();c.moveTo(-14,-16);c.lineTo(14,-16);c.lineTo(14,-2);c.quadraticCurveTo(12,10,0,17);c.quadraticCurveTo(-12,10,-14,-2);c.closePath();F(c,lg(c,-14,-16,14,17,STEEL),1.3);
    rr(c,-2,-13,4,26,1);F(c,GOLD[1],.8);rr(c,-11,-6,22,4,1);F(c,GOLD[1],.8)}
  else if(it.t==='crit'){c.rotate(-.6);c.beginPath();c.moveTo(0,-20);c.bezierCurveTo(10,-10,9,8,0,18);c.bezierCurveTo(-9,8,-10,-10,0,-20);F(c,lg(c,0,-20,0,18,['#fff',I.c,'#a8780a']),1.2);
    c.strokeStyle='#7a5a0a';c.lineWidth=1;c.beginPath();c.moveTo(0,-16);c.lineTo(0,22);c.stroke()}
  else if(it.t==='gauge'){poly(c,[[0,-20],[9,-6],[6,14],[0,20],[-6,14],[-9,-6]]);F(c,lg(c,-9,-20,9,20,['#fff',I.c,'#3a1d78']),1.3);c.strokeStyle='#ffffffaa';c.lineWidth=1;c.beginPath();c.moveTo(0,-20);c.lineTo(0,20);c.stroke()}
  else{for(const [x,col] of [[-7,'#ff7a4a'],[7,'#4ade80']]){poly(c,[[x,-14],[x+8,-2],[x,12],[x-8,-2]]);F(c,lg(c,x,-14,x,12,['#fff',col,shade(col,-.5)]),1.2)}}
  c.restore();const u=cv.toDataURL('image/png');ICACHE.set(key,u);return u}

/* Wetter je Element */
function drawWeather(c,t,el,W,H){c.save();
  if(el==='glut'){for(let i=0;i<26;i++){const k=(t*.12+i*.037)%1,x=(i*73.7+Math.sin(t+i)*20)%W;c.globalAlpha=.8*(1-k);c.fillStyle=i%3?'#ff8a3a':'#ffd27a';ell(c,x,H*(1-k),1.8,1.8)}}
  else if(el==='flut'){c.strokeStyle='#bfe8ff66';c.lineWidth=1.2;for(let i=0;i<40;i++){const k=(t*1.3+i*.071)%1,x=(i*41.3)%W+k*14;c.beginPath();c.moveTo(x,k*H);c.lineTo(x-4,k*H+14);c.stroke()}}
  else if(el==='hain'){for(let i=0;i<14;i++){const k=(t*.09+i*.071)%1,x=(i*67.9)%W+Math.sin(t*1.5+i)*24;c.save();c.translate(x,k*H);c.rotate(t*2+i);c.globalAlpha=.75;c.fillStyle=i%2?'#6fd36a':'#c6e86a';ell(c,0,0,4,2);c.restore()}}
  else if(el==='sturm'){c.strokeStyle='#fff6b844';c.lineWidth=1;for(let i=0;i<30;i++){const k=(t*1.8+i*.071)%1,x=(i*53.1)%W+k*40;c.beginPath();c.moveTo(x,k*H);c.lineTo(x-10,k*H+18);c.stroke()}
    const fl=Math.sin(t*.9)>.985||Math.sin(t*1.37+1)>.99;if(fl){c.fillStyle='#fffbe066';c.fillRect(0,0,W,H)}}
  else if(el==='licht'){for(let i=0;i<18;i++){const x=(i*91.3+t*8)%W,y=(i*57.7+Math.sin(t+i)*12)%(H*.8);c.globalAlpha=.4+.4*Math.sin(t*3+i);star4(c,x,y,2+Math.sin(t*2+i),'#fff8d8')}}
  else{for(let i=0;i<8;i++){const x=((i*131+t*14)%(W+160))-80,y=H*(.35+.08*Math.sin(i*1.7));c.globalAlpha=.12;c.fillStyle='#c8b0ff';ell(c,x,y+Math.sin(t+i)*8,70,16)}
    for(let i=0;i<12;i++){const k=(t*.1+i*.083)%1;c.globalAlpha=.6*(1-k);c.fillStyle='#b48cff';ell(c,(i*83.1)%W,H*(1-k*.8),1.5,1.5)}}
  c.restore()}

/* Dorf-Gebäude */
const BCOL={mine:['#7a5a8a','#4a3460'],tower:['#3a5aa8','#25356e'],hall:['#a8462a','#6a2814'],vault:['#c9921a','#7a5410'],forge:['#5a5a6a','#30303c']};
function drawBuilding(c,k,x,y,s,lv,t,ready){c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';const [r1,r2]=BCOL[k],g=1+Math.min(lv,10)*.03;c.scale(g,g);
  c.fillStyle='#0006';ell(c,0,2,34,7);
  if(k==='tower'){rr(c,-12,-70,24,70,3);F(c,lg(c,-12,0,12,0,['#e8dcc0','#b8a888']),1.4);poly(c,[[-16,-70],[0,-96],[16,-70]]);F(c,lg(c,0,-96,0,-70,[r1,r2]),1.4);
    c.save();c.shadowColor='#7cc8ff';c.shadowBlur=14+Math.sin(t*3)*6;c.fillStyle='#bfe8ff';ell(c,0,-104,4,4);c.restore();rr(c,-4,-56,8,12,4);F(c,'#2a3a6a',1);rr(c,-4,-30,8,12,4);F(c,'#2a3a6a',1)}
  else if(k==='mine'){c.beginPath();c.moveTo(-34,0);c.quadraticCurveTo(-30,-44,0,-46);c.quadraticCurveTo(30,-44,34,0);c.closePath();F(c,lg(c,0,-46,0,0,['#8a8296','#4a4456']),1.4);
    c.beginPath();c.moveTo(-12,0);c.lineTo(-12,-18);c.quadraticCurveTo(0,-28,12,-18);c.lineTo(12,0);c.closePath();F(c,'#140e1c',1.2);
    rr(c,-14,-22,28,4,1);F(c,'#7a5430',1);for(const [cx,cy,cl] of [[-22,-14,'#ff6a3d'],[22,-18,'#3a9cff'],[-6,-38,'#46c463'],[10,-34,'#f2cf35']]){c.save();c.shadowColor=cl;c.shadowBlur=8+Math.sin(t*3+cx)*4;poly(c,[[cx,cy-8],[cx+4,cy],[cx,cy+5],[cx-4,cy]]);F(c,cl,1);c.restore()}}
  else{const w=k==='hall'?36:30;rr(c,-w,-34,w*2,34,2);F(c,lg(c,0,-34,0,0,['#efe2c4','#bfae8a']),1.4);
    if(k==='vault'){c.beginPath();c.arc(0,-34,w*.75,Math.PI,0);c.closePath();F(c,lg(c,0,-60,0,-34,['#ffe9a0','#c9921a']),1.4);c.fillStyle='#fff8';ell(c,-8,-48,4,6)}
    else{poly(c,[[-w-6,-34],[0,-60],[w+6,-34]]);F(c,lg(c,0,-60,0,-34,[r1,r2]),1.4)}
    rr(c,-7,-20,14,20,6);F(c,'#3a2418',1.1);for(const sd of[-1,1]){rr(c,sd*20-5,-26,10,9,2);F(c,k==='forge'?'#ffb04a':'#ffe9a8',1)}
    if(k==='forge'){rr(c,14,-74,9,22,1);F(c,'#5a4a4a',1.2);for(let i=0;i<4;i++){const q=(t*.4+i*.25)%1;c.globalAlpha=.5*(1-q);c.fillStyle='#ccc';ell(c,18.5+Math.sin(t+i)*4,-78-q*36,4+q*8,4+q*8)}c.globalAlpha=1}
    if(k==='hall'){c.strokeStyle='#e8c46a';c.lineWidth=2.4;c.beginPath();c.moveTo(-8,-52);c.lineTo(8,-38);c.moveTo(8,-52);c.lineTo(-8,-38);c.stroke()}}
  if(ready){const by=-(k==='tower'?118:k==='forge'?90:70)+Math.sin(t*4)*3;c.save();c.shadowColor='#ffe27a';c.shadowBlur=12;EP(c,0,by,10,10);F(c,'#fff7d6',1.4);c.restore();
    c.fillStyle='#c9921a';c.font='900 13px Nunito,sans-serif';c.textAlign='center';c.fillText('!',0,by+5)}
  c.restore()}
