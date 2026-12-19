/* Aetherklingen – Zeichnungen: Chibi-Helden, Gegner, Hintergründe */
const OL='#1b1226';
const MET={silver:['#ffffff','#aab3c8','#4f5870'],gold:['#fff4b8','#e0ad3a','#7a4f0c'],dark:['#9a98b4','#43405c','#15131e']};
MET.aether=['#ffffff','#f6e7b0','#b0873a'];MET.sol=['#fff8e0','#ffc56a','#a0581a'];MET.celest=['#fff2f6','#ff9ab4','#8a1a3a'];MET.eternal=['#ffffff','#f0fff8','#7a6aff'];MET.cosmic=['#f0e8ff','#9a7aff','#2a1a6a'];MET.holy=['#ffffff','#ffe9a0','#c0902a'];MET.prism=['#ffffff','#e0f4ff','#a07aff'];MET.divine=['#ffffff','#fff6e0','#d8b060'];MET.astral=['#f4fbff','#a8dcff','#3d58b0'];
const GOLD=MET.gold,STEEL=['#ffffff','#c3cbdc','#5c6680'];let WCOL=null,WREF=0,WTH=null;
const WTHP={glut:['lava','floral','vampire'],flut:['aqua','snow','ghost'],hain:['leaf','insect','floral'],sturm:['storm','music','ornate'],licht:['crystal','ornate','delicate'],schatten:['shadow','cosmic','bone'],frost:['snow','crystal','aqua'],erde:['bone','insect','ornate'],zeit:['crystal','ornate','delicate'],aether:['cosmic','crystal','music'],seuche:['bone','insect','vampire']};
const WTHN={lava:'Lava',floral:'Blüte',vampire:'Blutmond',aqua:'Tiefsee',snow:'Frost',ghost:'Geist',leaf:'Wald',insect:'Schwarm',storm:'Sturm',music:'Klang',ornate:'Prunk',crystal:'Kristall',delicate:'Seide',shadow:'Schatten',cosmic:'Kosmos',bone:'Gebein'};
const wTheme=h=>wdna(h).sh;const WPOS=new Map();
const WGEO={schwert:[.42,50],grossschwert:[.5,64],katana:[.55,50],axt:[-.22,52],hammer:[-.18,52],speer:[.12,66],sense:[.15,56],stab:[.05,54],dolche:[2.5,16],schild:[.45,32]};
function mixHex(a,b,p){const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),m=(s)=>Math.round(((x>>s)&255)*(1-p)+((y>>s)&255)*p);return'#'+((1<<24)|(m(16)<<16)|(m(8)<<8)|m(0)).toString(16).slice(1)}
/* Evolutionsformen: gleiche Figur, mit jeder Stufe prächtiger */
function formOf(h,ev){ev=ev||0;if(!ev)return h;const er=Math.min(MAXR,h.r+ev),L={...h.look},top=['halo','crown','winghelm','horns','tiara'];
  L.cape=true;if(er>=4&&!h.rst&&!top.includes(L.gear)&&h.id%4===0)L.gear='winghelm';if(er>=5)L.wings=true;
  if(er>=6){L.metal='aether';L.hair=mixHex(L.hair,'#fff6dc',.28)}
  if(er>=7){L.metal='astral';L.eye=ELEM[h.el].c}
  if(er>=8){L.metal=['sol','celest','eternal','cosmic','holy','prism','divine'][Math.min(6,er-8)];if(L.gear==='horns')L.gear=''}
  if(er>=13)L.hair=mixHex(L.hair,'#ffffff',er>=14?.55:.3);
  const pth=er>=10&&typeof save!=='undefined'&&save&&save.owned&&save.owned[h.id]?save.owned[h.id].path:undefined;
  return{...h,r:er,ev,look:L,path:pth,art:h.rst&&typeof RST!=='undefined'?{...h.art,p:RST.artP(er)}:h.art}}   /* Roster: Kunstkraft wächst mit der Stufe */
function lg(c,x0,y0,x1,y1,st){const g=c.createLinearGradient(x0,y0,x1,y1);st.forEach((s,i)=>g.addColorStop(i/(st.length-1),s));return g}
function shade(h,a){const n=parseInt(h.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const f=a<0?0:255,p=Math.abs(a);
  return`rgb(${Math.round(r+(f-r)*p)},${Math.round(g+(f-g)*p)},${Math.round(b+(f-b)*p)})`}
function F(c,fill,lw){c.fillStyle=fill;c.fill();if(lw!==0){c.lineWidth=lw||1;c.strokeStyle=OL;c.stroke()}}
const EP=(c,x,y,rx,ry,rot)=>{c.beginPath();c.ellipse(x,y,rx,ry,rot||0,0,Math.PI*2)};
const ell=(c,x,y,rx,ry,rot)=>{EP(c,x,y,rx,ry,rot);c.fill()};
function rr(c,x,y,w,h,r){c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h)}
function poly(c,pts){c.beginPath();c.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)c.lineTo(pts[i][0],pts[i][1]);c.closePath()}
function star4(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r,y);c.quadraticCurveTo(x,y,x,y-r);c.fill()}

/* Erweiterungs-Haken für neue Elemente (Patch 3.1, elem3.js) */
const EX={aura:{},feather:{},hscene:{},anim:{},weather:{},mapdeco:{},weapon:{}};
/* Auren ab 4★ */
function flame(c,x,y,w,h,lean){c.beginPath();c.moveTo(x-w,y);c.bezierCurveTo(x-w,y-h*.55,x+lean-w*.4,y-h*.7,x+lean,y-h);c.bezierCurveTo(x+lean+w*.2,y-h*.65,x+w,y-h*.5,x+w,y);c.closePath()}
function drawAura(c,el,t,k){
  const E=ELEM[el];c.save();
  if(EX.aura[el]){EX.aura[el](c,t,k,E);c.restore();return}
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
  else if(el==='frost'){c.globalCompositeOperation='lighter';for(let i=0;i<7;i++){const a=t*1.1+i*.9,rx=34*k,x=Math.cos(a)*rx,y=-42+Math.sin(a)*rx*.55,z=Math.sin(a);c.save();c.translate(x,y);c.rotate(a+1.2);c.globalAlpha=(.55+.35*z)*.9;
      poly(c,[[0,-8*k],[2.6*k,0],[0,8*k],[-2.6*k,0]]);c.fillStyle=lg(c,0,-8,0,8,['#ffffff','#9ad8ff','#3a8ad0']);c.fill();c.restore()}
    for(let i=0;i<8;i++){const q=((t*.5+i*.125)%1),x=Math.sin(i*2.7+t)*22*k,y=-4-q*74*k;c.globalAlpha=(1-q)*.8;star4(c,x,y,1.6+q,'#e8f8ff')}}
  else if(el==='erde'){for(let i=0;i<6;i++){const a=t*.9+i*1.047,rx=36*k,x=Math.cos(a)*rx,y=-40+Math.sin(a)*rx*.5,z=Math.sin(a);if(z<-.5&&i%2)continue;c.save();c.translate(x,y);c.rotate(a*2);c.globalAlpha=.92;const s0=(3.4+i%3)*k;
      poly(c,[[-s0,0],[-s0*.4,-s0*.9],[s0*.8,-s0*.6],[s0,s0*.4],[-s0*.2,s0]]);c.fillStyle=lg(c,0,-s0,0,s0,['#f3d9a6','#b8742a','#5a3414']);c.fill();c.strokeStyle='#2a160a';c.lineWidth=.8;c.stroke();c.restore()}
    for(let i=0;i<9;i++){const q=((t*.4+i*.111)%1),x=Math.sin(i*2.3+t*.6)*26*k,y=-2-q*40*k;c.globalAlpha=(1-q)*.45;c.fillStyle='#d8b078';ell(c,x,y,(2+q*3)*k,(1.4+q*2)*k)}}
  else{for(let i=0;i<7;i++){const p=((t*18+i*13)%64)/64,x=Math.sin(i*2.1+t)*20*k,y=-4-p*70*k;
      c.globalAlpha=(1-p)*.7;c.fillStyle=i%2?'#3a1d78':'#9a68ff';ell(c,x,y,(9+p*8)*k,(7+p*6)*k)}}
  c.restore();
}
function drawWings(c,E,t){const fl=Math.sin(t*2.5)*.08;
  for(const sd of[-1,1]){c.save();c.translate(sd*5,-37);c.scale(sd,1);c.rotate(fl);
    for(let i=5;i>=0;i--){const len=46-i*4.5,a=-1.25+i*.3;c.save();c.rotate(a);EP(c,len/2+5,0,len/2,4.6);F(c,lg(c,0,0,len+8,0,['#ffffff',E.l,E.c]),.8);c.restore()}
    EP(c,9,-3,11,6.5,-.5);F(c,lg(c,0,-9,0,4,['#ffffff',E.l]),.8);c.restore()}}

/* Helden 2.0: jeder Held mit eigenem Körperbau, Outfit, Frisur, Kopfschmuck und Farben */
function hexHsl(h){const r=parseInt(h.slice(1,3),16)/255,g=parseInt(h.slice(3,5),16)/255,b=parseInt(h.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b);let H=0,S=0;const L=(mx+mn)/2;
  if(mx!==mn){const d=mx-mn;S=L>.5?d/(2-mx-mn):d/(mx+mn);H=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;H/=6}return[H*360,S,L]}
function hslHex(H,S,L){H=(((H%360)+360)%360)/360;const f=n=>{const k=(n+H*12)%12,a=S*Math.min(L,1-L),v=L-a*Math.max(-1,Math.min(k-3,9-k,1));return Math.round(v*255).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)}
const hx=c=>c[0]==='#'?c:'#'+c.match(/\d+/g).slice(0,3).map(v=>(+v).toString(16).padStart(2,'0')).join('');
const DNAC=new Map();
function dna(h){if(DNAC.has(h.id))return DNAC.get(h.id);const R=rng(h.id*7919+131),pick=a=>a[Math.floor(R()*a.length)],w=h.w,br=(HEROES[h.id]||h).r;
  const build=h.role==='tank'?pick(['broad','broad','norm']):h.role==='spd'?pick(['slim','slim','norm']):h.role==='sup'?pick(['slim','norm']):pick(['norm','broad','slim','norm']);
  const OUT={stab:['robe','robe','coat'],buch:['robe','coat','coat'],katana:['kimono','kimono','light'],dolche:['ninja','light','ninja'],bogen:['light','coat','light'],armbrust:['coat','light'],
    kette:['light','coat','plate'],chakram:['light','kimono','ninja'],peitsche:['coat','light','ninja'],faecher:['kimono','robe','light'],
    grossschwert:['plate','plate','light'],hammer:['plate','plate','light'],axt:['plate','light'],schild:['plate','plate'],schwert:['plate','light','coat'],speer:['plate','light','kimono'],sense:['coat','robe','plate']};
  const outfit=pick(OUT[w]||['plate','light']),eh=hexHsl(ELEM[h.el].c)[0];
  const c1=hslHex(eh+(R()-.5)*56+(R()<.22?180:0),.42+R()*.38,.3+R()*.17);
  const c2=R()<.45?hslHex(eh+(R()-.5)*30,.6,.58):pick(['#e8c46a','#f0f0f6','#2a2238','#c84444','#3a6ad0','#e8c46a']);
  const pad=outfit==='robe'||outfit==='ninja'?pick(['none','none','round']):outfit==='plate'?pick(['spike','layered','round','spike','wing']):pick(['round','none','fur','layered']);
  const d={build,outfit,c1,c2,pad,bw:{broad:1.17,norm:1,slim:.9}[build],
    eyeS:pick(['round','sharp','calm','round','sharp']),mark:R()<.18?pick(['scar','paint','tattoo']):'none',
    scarf:R()<(outfit==='ninja'?.85:.2),hs2:R()<(br>=4?.8:.5)?pick(br>=4?['mane','flow','flow','mane','braid']:['mane','flow','braid','swept','mohawk','short2']):null,
    gear2:R()<.38?pick(outfit==='robe'?['hat','hat','circlet','feather']:['circlet','bandana','mask','ears','feather','hat']):null,
    brow:R()<.5,emb:Math.floor(R()*4)};
  DNAC.set(h.id,d);return d}

/* Haare */
function hairG(c,H){return lg(c,0,-84,0,-20,[shade(H,.32),H,shade(H,-.4)])}
function hairShine(c,H){c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1.5;c.lineCap='round';c.beginPath();c.arc(0,-57,10,Math.PI*1.18,Math.PI*1.42);c.stroke();c.beginPath();c.arc(0,-57,10,Math.PI*1.58,Math.PI*1.78);c.stroke()}
function backHair(c,L,t,hs){hs=hs||L.hs;const H=L.hair,sw=Math.sin(t*2)*2.2,g=hairG(c,H);
  if(hs==='long'||hs==='flow'){const y1=hs==='flow'?-6:-20,wd=hs==='flow'?23:19;c.beginPath();c.moveTo(-14,-62);c.bezierCurveTo(-wd-3,-50,-wd,-36,-wd+sw,y1);
    for(let i=0;i<=8;i++){const x=-wd+sw+i*(wd*2/8),y=y1-(i%2?5:0)+(hs==='flow'?Math.sin(t*2+i)*1.5:0);c.lineTo(x,y)}c.bezierCurveTo(wd,-36,wd+3,-50,14,-62);c.closePath();F(c,g,1.1);
    c.strokeStyle=hexA(hx(shade(H,-.45)),.6);c.lineWidth=.8;for(const x of[-10,-3,4,11]){c.beginPath();c.moveTo(x*.8,-50);c.quadraticCurveTo(x,-36,x+sw*.5,y1+4);c.stroke()}}
  else if(hs==='wild'||hs==='mane'){const p=[],n=hs==='mane'?16:14;for(let i=0;i<=n;i++){const a=Math.PI*(hs==='mane'?.02:.15)+i/n*Math.PI*(hs==='mane'?.96:.7),r=i%2?17:(hs==='mane'?33:26);p.push([Math.cos(a)*r*1.05+(i%2?0:sw),-52+Math.sin(a)*r*.8+8])}
    p.unshift([-15,-62]);p.push([15,-62]);poly(c,p.reverse());F(c,g,1.1);
    if(hs==='mane'){const p2=[];for(let i=0;i<=8;i++){const a=Math.PI*1.12+i/8*Math.PI*.76,r=i%2?16:34;p2.push([Math.cos(a)*r,-58+Math.sin(a)*r])}poly(c,[[-12,-58],...p2,[12,-58]]);F(c,g,1.1)}}
  else if(hs==='tail'){c.beginPath();c.moveTo(6,-66);c.bezierCurveTo(26,-66,28+sw,-44,20+sw*1.5,-26);c.lineTo(18+sw,-34);c.lineTo(14+sw,-28);
    c.bezierCurveTo(18,-44,16,-56,4,-60);c.closePath();F(c,g,1.1);EP(c,8,-64,3,3);F(c,L.acc,.8)}
  else if(hs==='twin'){for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*12,-64);c.bezierCurveTo(sd*30,-62,sd*(26+sw),-40,sd*(22+sw),-22);
      c.lineTo(sd*(19+sw),-30);c.lineTo(sd*(15+sw),-25);c.bezierCurveTo(sd*18,-42,sd*18,-56,sd*10,-58);c.closePath();F(c,g,1.1);EP(c,sd*13,-63,2.8,2.8);F(c,L.acc,.8)}}
  else if(hs==='spike'){const p=[];for(let i=0;i<=10;i++){const a=Math.PI*.1+i/10*Math.PI*.8,r=i%2?15:22;p.push([Math.cos(a)*r,-52-Math.sin(-a)*r*.4+Math.sin(a)*4])}poly(c,[[-14,-60],...p,[14,-60]]);F(c,g,1.1)}
  else if(hs==='bun'){EP(c,0,-72,6.5,6);F(c,g,1.1)}
  else if(hs==='braid'){c.beginPath();c.moveTo(-14,-60);c.quadraticCurveTo(-17,-48,-13,-44);c.lineTo(13,-44);c.quadraticCurveTo(17,-48,14,-60);c.closePath();F(c,g,1.1);
    for(let i=0;i<6;i++){const y=-46+i*5.5,x=-10-i*.8+Math.sin(t*2+i*.6)*1.2*i/5;EP(c,x,y,3.8-i*.25,3.2,.4);F(c,g,.9)}EP(c,-15,-12,2.4,2.4);F(c,L.acc,.8)}
}
function frontHair(c,L,hs){hs=hs||L.hs;const H=L.hair,g=lg(c,0,-82,0,-46,[shade(H,.42),H,shade(H,-.2)]);
  const bangs=[[13,-50],[11,-56.5],[8.5,-49],[5,-57.5],[2,-50.5],[-1.2,-58],[-4.5,-50],[-7.5,-57],[-10,-49],[-12.5,-56],[-15.5,-48]];
  c.beginPath();c.moveTo(-15.5,-48);
  if(hs==='spike'||hs==='wild'||hs==='mane'){const big=hs==='mane'?1.25:1;for(const p of [[-19,-58],[-14.5,-61],[-18,-70],[-9.5,-67],[-8,-79],[-1.5,-70],[4,-80],[7,-68],[15,-73],[13,-62],[19,-59],[15.5,-48]])c.lineTo(p[0]*(p[1]<-66?big:1),-55+(p[1]+55)*(p[1]<-66?big:1))}
  else if(hs==='mohawk'){c.bezierCurveTo(-17,-62,-11,-68,-4,-69);for(const p of [[-5,-78],[-1,-73],[1,-86],[3,-74],[7,-80],[5,-69]])c.lineTo(p[0],p[1]);c.bezierCurveTo(11,-68,17,-62,15.5,-48)}
  else if(hs==='swept'){c.bezierCurveTo(-18,-64,-10,-72,1,-72);c.bezierCurveTo(12,-72,19,-64,15.5,-48);c.lineTo(14,-46);c.quadraticCurveTo(10,-54,4,-56);c.quadraticCurveTo(-6,-58,-14,-44);c.closePath();F(c,g,1.1);hairSide(c,g);hairShine(c,H);return}
  else{c.bezierCurveTo(-18,-63,-10,-71,0,-71);c.bezierCurveTo(10,-71,18,-63,15.5,-48)}
  const bg=hs==='mohawk'?[[13,-52],[8,-55],[0,-56],[-8,-55],[-13,-52]]:hs==='short2'?[[13,-51],[9,-55],[6,-52],[2,-57],[-2,-52],[-6,-56],[-10,-51],[-14,-54]]:bangs;
  for(const p of bg)c.lineTo(p[0],p[1]);c.closePath();F(c,g,1.1);if(hs!=='mohawk')hairSide(c,g);hairShine(c,H)}
function hairSide(c,g){for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*15.5,-57);c.quadraticCurveTo(sd*18,-46,sd*14.5,-37);c.quadraticCurveTo(sd*13,-46,sd*11.5,-52);c.closePath();F(c,g,1)}}

/* Gesicht */
let BLINK=false,AURAK=1;
function face(c,L,D){D=D||{};
  c.beginPath();c.moveTo(-13.5,-55);c.bezierCurveTo(-13.5,-45,-7,-41,0,-39.5);c.bezierCurveTo(7,-41,13.5,-45,13.5,-55);c.arc(0,-55,13.5,0,Math.PI,true);c.closePath();
  F(c,lg(c,0,-68,0,-40,[shade(L.skin,.15),L.skin]),1.1);
  const eye=L.eye,es=D.eyeS||'round';
  for(const sd of[-1,1]){const ex=sd*5.4,ey=-49.5;
    if(BLINK){c.strokeStyle=OL;c.lineWidth=1.8;c.lineCap='round';c.beginPath();c.moveTo(ex-3.4,ey+.6);c.quadraticCurveTo(ex,ey+2.6,ex+3.4,ey+.6);c.stroke()}
    else{const ry=es==='sharp'?3.5:es==='calm'?3.9:4.3;
      EP(c,ex,ey,3.4,ry);c.fillStyle='#fff';c.fill();
      EP(c,ex+sd*.2,ey+.5,2.6,ry-.6);c.fillStyle=lg(c,0,ey-4,0,ey+4,[shade(eye,-.55),eye,shade(eye,.45)]);c.fill();
      EP(c,ex+sd*.2,ey+.4,1.2,ry*.46);c.fillStyle='#120a18';c.fill();
      c.fillStyle='#fff';ell(c,ex-1,ey-1.6,1.15,1.15);ell(c,ex+1.1,ey+1.6,.55,.55);
      c.strokeStyle=OL;c.lineCap='round';
      if(es==='sharp'){c.lineWidth=2.2;c.beginPath();c.moveTo(ex-sd*3.6,ey-1.5);c.quadraticCurveTo(ex,ey-4.6,ex+sd*4.4,ey-3.6);c.stroke()}
      else if(es==='calm'){c.fillStyle=shade(L.skin,-.08);c.beginPath();c.ellipse(ex,ey,3.6,ry+.2,0,Math.PI,0);c.lineTo(ex+3.6,ey-1);c.lineTo(ex-3.6,ey-1);c.fill();c.lineWidth=1.8;c.beginPath();c.moveTo(ex-3.6,ey-1);c.lineTo(ex+3.6,ey-1.2);c.stroke()}
      else{c.lineWidth=1.8;c.beginPath();c.ellipse(ex,ey,3.7,ry+.2,0,Math.PI*1.08,Math.PI*1.92);c.stroke();c.beginPath();c.moveTo(ex+sd*3.4,ey-2.3);c.lineTo(ex+sd*4.8,ey-3.4);c.stroke()}}
    c.strokeStyle=shade(L.hair,-.35);c.lineWidth=D.brow?1.8:1.3;c.beginPath();if(D.brow||es==='sharp'){c.moveTo(ex-sd*2.6,ey-5.6);c.lineTo(ex+sd*3,ey-7.6)}else{c.moveTo(ex-sd*2.4,ey-6.2);c.lineTo(ex+sd*2.8,ey-7.4)}c.stroke()}
  c.strokeStyle=OL;c.lineWidth=.9;c.beginPath();c.moveTo(-1.6,-43.4);c.quadraticCurveTo(0,-42.6,1.6,-43.4);c.stroke();
  c.fillStyle='#ff8a8a55';ell(c,-8.5,-45,2.4,1.2);ell(c,8.5,-45,2.4,1.2);
  if(D.mark==='scar'){c.strokeStyle='#a0504a';c.lineWidth=1;c.beginPath();c.moveTo(7,-56);c.lineTo(3,-44);c.moveTo(4,-52);c.lineTo(7,-51);c.moveTo(3.5,-48);c.lineTo(6.5,-47);c.stroke()}
  if(D.mark==='paint'||D.mark==='tattoo'){c.strokeStyle=D.mark==='paint'?D.c2:'#3a2a6a';c.lineWidth=1.3;for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*9,-47);c.lineTo(sd*12,-44.5);c.moveTo(sd*9.5,-45);c.lineTo(sd*12.2,-42.6);c.stroke()}}}

/* Kopfschmuck */
/* Hals des gezeichneten Helden im Körperbild (y −36 von 190 Einheiten ab −165): darüber bleibt die Rüstung frei, das Gesicht bleibt lesbar */
const ARM_NECK=(165-36)/190;
/* Ab 0.21 B keine Kronen, Diademe oder Heiligenscheine über dem Kopf (auch nicht bei Grund-Helden mit gear 'crown') */
const NOTOP={crown:1,tiara:1,halo:1};
function gear(c,L,E,M,t,pass,D){D=D||{};const g=NOTOP[L.gear]?'':L.gear,g2=D.gear2,c1=D.c1||E.d,c2=D.c2||GOLD[1];
  if(pass==='back'){if(g==='hood'){EP(c,0,-56,18.5,19);F(c,lg(c,0,-76,0,-38,[E.c,E.d]),1.1)}
    if(g2==='bandana'){const s=Math.sin(t*3)*2;for(const k of[0,1]){c.beginPath();c.moveTo(-12,-60);c.quadraticCurveTo(-22,-58+k*4,-30,-52+k*7+s);c.lineTo(-28,-49+k*7+s);c.quadraticCurveTo(-20,-55+k*4,-12,-57);c.closePath();F(c,lg(c,-30,0,-12,0,[shade(c1,-.3),c1]),.9)}}
    return}
  if(g==='helm'||g==='winghelm'){
    if(g==='winghelm')for(const sd of[-1,1])for(let i=0;i<3;i++){c.save();c.translate(sd*14,-60);c.scale(sd,1);c.rotate(-.9+i*.35);EP(c,9,0,8-i,2.6);F(c,lg(c,0,0,16,0,['#fff',E.l,E.c]),.8);c.restore()}
    c.beginPath();c.moveTo(-15.8,-56);c.bezierCurveTo(-16.5,-68,-9,-73,0,-73);c.bezierCurveTo(9,-73,16.5,-68,15.8,-56);c.quadraticCurveTo(0,-61,-15.8,-56);c.closePath();
    F(c,lg(c,-12,-73,12,-56,M),1.1);c.strokeStyle=GOLD[1];c.lineWidth=1.6;c.beginPath();c.moveTo(-15,-57.2);c.quadraticCurveTo(0,-61.6,15,-57.2);c.stroke();
    poly(c,[[-2.2,-72],[0,-84],[2.2,-72]]);F(c,lg(c,0,-84,0,-72,GOLD),.9);EP(c,0,-64.5,2,2.4);c.fillStyle=E.c;c.fill();
    for(const sd of[-1,1]){poly(c,[[sd*15.8,-57],[sd*16.2,-46],[sd*12.8,-48.5]]);F(c,lg(c,0,-57,0,-46,M),.9)}}
  else if(g==='horns'){const hc=D.c2==='#f0f0f6'||D.c2==='#e8c46a'?['#fff8e8','#d8c8a8','#7a6a50']:['#8a7aa0','#3a2c4a','#140c1a'];for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*6,-66);c.bezierCurveTo(sd*14,-80,sd*27,-80,sd*30,-92);c.bezierCurveTo(sd*31,-80,sd*22,-70,sd*14,-62);c.closePath();
      F(c,lg(c,sd*6,-92,sd*28,-62,hc),1.1);c.strokeStyle='#ffffff55';c.lineWidth=.8;for(let k=0;k<4;k++){const u=.2+k*.18;c.beginPath();c.moveTo(sd*(8+u*16),-68-u*14);c.lineTo(sd*(12+u*14),-65-u*12);c.stroke()}}}
  else if(g==='tiara'){c.strokeStyle=GOLD[1];c.lineWidth=1.8;c.beginPath();c.arc(0,-52,14,Math.PI*1.2,Math.PI*1.8);c.stroke();poly(c,[[-2.5,-63.5],[0,-68],[2.5,-63.5],[0,-61.5]]);F(c,E.c,.8)}
  else if(g==='hood'){c.strokeStyle=OL;c.lineWidth=5.4;c.beginPath();c.arc(0,-55,16,Math.PI*1.02,Math.PI*1.98);c.stroke();c.strokeStyle=E.d;c.lineWidth=3.6;c.stroke()}
  else if(g==='halo'){c.save();c.shadowColor=E.c;c.shadowBlur=10;c.strokeStyle=GOLD[0];c.lineWidth=2.6;c.beginPath();c.ellipse(0,-84+Math.sin(t*2)*1.2,11,3.2,0,0,7);c.stroke();c.restore()}
  else if(g==='crown'){poly(c,[[-9,-66],[-10,-76],[-5,-71],[0,-79],[5,-71],[10,-76],[9,-66]]);F(c,lg(c,0,-79,0,-66,GOLD),1);c.fillStyle=E.c;ell(c,0,-69.5,1.6,1.6);ell(c,-5.5,-68.5,1.2,1.2);ell(c,5.5,-68.5,1.2,1.2)}
  if(!g2)return;const hasTop=g==='helm'||g==='winghelm'||g==='crown'||g==='hood';
  if(g2==='circlet'&&!hasTop){c.strokeStyle=OL;c.lineWidth=3;c.beginPath();c.arc(0,-50,14.5,Math.PI*1.16,Math.PI*1.84);c.stroke();c.strokeStyle=GOLD[1];c.lineWidth=1.8;c.stroke();
    c.save();c.shadowColor=E.c;c.shadowBlur=6;poly(c,[[0,-67.5],[2.4,-64.5],[0,-61.5],[-2.4,-64.5]]);F(c,lg(c,0,-67,0,-62,[E.l,E.c]),.8);c.restore()}
  else if(g2==='bandana'&&!hasTop){c.beginPath();c.arc(0,-55,15,Math.PI*1.12,Math.PI*1.88);c.lineTo(13,-58);c.arc(0,-55,12,Math.PI*1.86,Math.PI*1.14,true);c.closePath();F(c,lg(c,0,-70,0,-60,[shade(c1,.2),c1]),1);
    c.fillStyle=M[1];rr(c,-3.5,-69,7,4.5,1);c.fill()}
  else if(g2==='mask'){c.beginPath();c.moveTo(-13,-47);c.quadraticCurveTo(0,-49.5,13,-47);c.quadraticCurveTo(12,-41,0,-38.5);c.quadraticCurveTo(-12,-41,-13,-47);c.closePath();F(c,lg(c,0,-48,0,-38,[shade(c1,-.1),shade(c1,-.45)]),1);
    c.strokeStyle=hexA(hx(c2),.7);c.lineWidth=.8;c.beginPath();c.moveTo(-11,-45.5);c.quadraticCurveTo(0,-47.8,11,-45.5);c.stroke()}
  else if(g2==='ears'&&!hasTop){for(const sd of[-1,1]){poly(c,[[sd*5,-67],[sd*13,-82],[sd*14,-63]]);F(c,hairG(c,L.hair),1);poly(c,[[sd*7.5,-66],[sd*12.4,-77],[sd*12.4,-65]]);F(c,'#ffb0c0',0)}}
  else if(g2==='feather'){c.save();c.translate(-12,-64);c.rotate(-.7+Math.sin(t*2)*.05);EP(c,0,-12,3.4,13);F(c,lg(c,0,-25,0,1,['#fff',c2,shade(hx(c2),-.3)]),.9);c.strokeStyle='#fff9';c.lineWidth=.6;c.beginPath();c.moveTo(0,0);c.lineTo(0,-24);c.stroke();c.restore()}
  else if(g2==='hat'&&!hasTop&&g!=='halo'){if(D.outfit==='robe'){c.beginPath();c.ellipse(0,-63,22,5,0,0,7);F(c,lg(c,0,-68,0,-58,[shade(c1,.1),shade(c1,-.35)]),1.1);
      c.beginPath();c.moveTo(-12,-64);c.quadraticCurveTo(-4,-80,8,-96);c.quadraticCurveTo(5,-82,12,-64);c.closePath();F(c,lg(c,-12,-96,12,-64,[shade(c1,.25),c1,shade(c1,-.3)]),1.1);
      c.strokeStyle=c2;c.lineWidth=2.2;c.beginPath();c.moveTo(-11.5,-66);c.quadraticCurveTo(0,-69,11.5,-66);c.stroke();c.save();c.shadowColor=E.c;c.shadowBlur=8;c.fillStyle=E.l;star4(c,8,-96,3,E.l);c.restore()}
    else{c.beginPath();c.ellipse(0,-63,24,6,-.05,0,7);F(c,lg(c,0,-69,0,-57,[shade(c1,.1),shade(c1,-.4)]),1.1);rr(c,-11,-77,22,15,6);F(c,lg(c,-11,0,11,0,[shade(c1,.2),c1,shade(c1,-.3)]),1.1);
      rr(c,-11,-67,22,3.4,1);F(c,c2,.7);c.save();c.translate(10,-70);c.rotate(.5);EP(c,0,-6,2.4,8);F(c,'#fff',.7);c.restore()}}}

/* Körper */
function limb(c,x0,y0,x1,y1,w,col){c.lineCap='round';c.strokeStyle=OL;c.lineWidth=w+1.8;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function hand(c,x,y,skin){EP(c,x,y,2.7,2.7);F(c,skin,.9)}
function trimLine(c,col,w){c.strokeStyle=col;c.lineWidth=w||1.1;c.stroke()}
function gem(c,x,y,r,col){c.save();c.shadowColor=col;c.shadowBlur=7;poly(c,[[x,y-r],[x+r*.8,y],[x,y+r],[x-r*.8,y]]);F(c,lg(c,x,y-r,x,y+r,['#fff',col,shade(col,-.4)]),.7);c.restore()}
function coatTails(c,D,t){const s=Math.sin(t*2)*2;for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*7,-24);c.quadraticCurveTo(sd*14,-12,sd*15+s,-1);c.lineTo(sd*9+s,-2);c.quadraticCurveTo(sd*6,-12,sd*2,-22);c.closePath();F(c,lg(c,0,-24,0,0,[D.c1,shade(D.c1,-.45)]),1.1)}}
function drawCape(c,col,t,D,r){const s=Math.sin(t*2)*3,big=r>=5?1.35:1,lin=D?D.c2:GOLD[1];c.save();c.scale(big,1);
  c.beginPath();c.moveTo(-10,-39);c.quadraticCurveTo(-22,-18,-20+s,-1);const n=6;for(let i=0;i<=n;i++){const x=-20+s+i*40/n;c.lineTo(x,i%2?-4:1)}c.quadraticCurveTo(22,-18,10,-39);c.closePath();
  F(c,lg(c,0,-39,0,0,[col,shade(col,-.5)]),1.1);c.strokeStyle=hexA(hx(lin),.8);c.lineWidth=1.3;c.beginPath();c.moveTo(-19+s,-2);for(let i=0;i<=n;i++){const x=-20+s+i*40/n;c.lineTo(x,(i%2?-4:1)-1.6)}c.stroke();c.restore()}
function scarf(c,D,t,pass){const s=Math.sin(t*3),c1=D.c2==='#2a2238'?D.c1:D.c2;
  if(pass==='back'){c.beginPath();c.moveTo(-6,-40);c.bezierCurveTo(-18,-40+s*2,-26,-34-s*3,-36,-30+s*4);c.lineTo(-34,-25+s*4);c.bezierCurveTo(-24,-30-s*2,-16,-35,-5,-36);c.closePath();F(c,lg(c,-36,0,-5,0,[shade(hx(c1),-.35),c1]),1)}
  else{c.beginPath();c.ellipse(0,-39.5,10.5,3.6,0,0,7);F(c,lg(c,0,-43,0,-36,[shade(hx(c1),.2),c1]),1.1);poly(c,[[-6,-38],[-9,-30],[-4,-31]]);F(c,shade(hx(c1),-.2),.9)}}
function legs(c,h,D,M){const o=D.outfit;
  if(o==='robe'){for(const sd of[-1,1]){EP(c,sd*5.5,-1,4.4,2.6);F(c,lg(c,0,-3,0,1,['#4a3a5a','#1a1424']),.9)}return}
  if(o==='kimono'){for(const sd of[-1,1]){EP(c,sd*6,-1.2,4.6,2.4);F(c,'#f4f0e6',.9);c.strokeStyle='#5a3a24';c.lineWidth=1.2;c.beginPath();c.moveTo(sd*2,0);c.lineTo(sd*10,0);c.stroke()}return}
  const pants=o==='ninja'?'#2a2434':o==='coat'?hx(shade(D.c1,-.4)):'#2a2238';limb(c,-4.5,-18,-4.8,-9,4.8,pants);limb(c,4.5,-18,4.8,-9,4.8,pants);
  for(const sd of[-1,1]){const pts=[[sd*1.3,-13],[sd*8,-13],[sd*8.6,-3],[sd*11,-1],[sd*11,.9],[sd*1,.9]];
    if(o==='plate'){poly(c,pts);F(c,lg(c,-10,-13,10,1,M),1);EP(c,sd*4.8,-13.5,3.9,3);F(c,lg(c,0,-16,0,-10,[M[0],M[1]]),.9);c.strokeStyle=GOLD[1];c.lineWidth=.9;c.beginPath();c.moveTo(sd*1.6,-7);c.lineTo(sd*8.3,-7);c.stroke()}
    else if(o==='ninja'){poly(c,pts);F(c,lg(c,0,-13,0,1,['#3a3444','#1a1622']),1);c.strokeStyle='#d8d0c0';c.lineWidth=.8;for(let i=0;i<4;i++){c.beginPath();c.moveTo(sd*1.5,-11+i*2.6);c.lineTo(sd*8.2,-12.4+i*2.6);c.stroke()}}
    else{poly(c,pts);F(c,lg(c,0,-13,0,1,o==='coat'?['#3a3040','#16121c']:['#8a5a34','#4a2e18']),1);rr(c,sd>0?1.2:-8.4,-13.5,7.2,2.8,1);F(c,o==='coat'?M[1]:D.c2,.8)}}}
function lower(c,h,D,E,M,t){const o=D.outfit,sw=Math.sin(t*2),c1=D.c1,c2=D.c2,r=h.r;
  if(o==='robe'){c.beginPath();c.moveTo(-9,-25);c.lineTo(9,-25);c.quadraticCurveTo(13,-12,15+sw,-1);c.quadraticCurveTo(0,1.5,-15+sw,-1);c.quadraticCurveTo(-13,-12,-9,-25);c.closePath();
    F(c,lg(c,-15,0,15,0,[shade(c1,-.3),c1,shade(c1,.12),shade(c1,-.35)]),1.1);c.beginPath();c.moveTo(-14.6+sw,-3.4);c.quadraticCurveTo(0,-1,14.6+sw,-3.4);trimLine(c,c2,2.2);
    poly(c,[[-3,-25],[3,-25],[4.5,-1],[-4.5,-1]]);F(c,lg(c,0,-25,0,-1,[c2,shade(hx(c2),-.3)]),.8);if(r>=3)gem(c,0,-14,2.2,E.c);return}
  if(o==='kimono'){c.beginPath();c.moveTo(-9,-24);c.lineTo(9,-24);c.lineTo(13+sw,-2);c.lineTo(1.5,-2);c.lineTo(0,-10);c.lineTo(-1.5,-2);c.lineTo(-13+sw,-2);c.closePath();F(c,lg(c,-13,0,13,0,[shade(c1,-.35),c1,shade(c1,-.3)]),1.1);
    c.strokeStyle=hexA(hx(shade(c1,-.5)),.7);c.lineWidth=.8;for(const x of[-8,-4,4,8]){c.beginPath();c.moveTo(x*.8,-22);c.lineTo(x*1.3,-3);c.stroke()}return}
  if(o==='coat'){for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*2,-25);c.lineTo(sd*9,-25);c.quadraticCurveTo(sd*12,-14,sd*12+sw,-6);c.lineTo(sd*4+sw,-8);c.closePath();F(c,lg(c,0,-25,0,-6,[c1,shade(c1,-.4)]),1.1);
    c.beginPath();c.moveTo(sd*3,-24);c.lineTo(sd*4.5+sw,-8.5);trimLine(c,c2,1.4)}return}
  const len=o==='light'||o==='ninja'?-12:-8;
  c.beginPath();c.moveTo(-9,-24);c.lineTo(9,-24);c.lineTo(13.5+sw,len-2);c.quadraticCurveTo(0,len+1.5,-13.5+sw,len-2);c.closePath();F(c,lg(c,0,-24,0,len,[c1,shade(c1,-.45)]),1.1);
  c.beginPath();c.moveTo(-12.8+sw,len-3.2);c.quadraticCurveTo(0,len,12.8+sw,len-3.2);trimLine(c,c2,1.2);
  if(o==='plate'){for(const sd of[-1,1])for(let i=0;i<(r>=3?3:2);i++){const y=-23+i*4.2;poly(c,[[sd*1.5,y],[sd*(8.5+i*1.2),y],[sd*(9.5+i*1.3),y+5],[sd*2,y+5]]);F(c,lg(c,0,y,0,y+5,M),.9);if(r>=4){c.beginPath();c.moveTo(sd*2,y+4.6);c.lineTo(sd*(9.4+i*1.3),y+4.6);trimLine(c,GOLD[1],.8)}}}
  else{poly(c,[[-3,-24],[3,-24],[4.2,len],[-4.2,len]]);F(c,c2,.8);if(o==='light'){rr(c,6,-23,5,5,1.5);F(c,'#6a4424',.8)}}}
function torso(c,h,D,E,M){const o=D.outfit,c1=D.c1,c2=D.c2,r=h.r;
  const shape=()=>{c.beginPath();c.moveTo(-9.8,-39);c.lineTo(9.8,-39);c.quadraticCurveTo(10.5,-30,7.8,-22.5);c.lineTo(-7.8,-22.5);c.quadraticCurveTo(-10.5,-30,-9.8,-39);c.closePath()};
  shape();
  if(o==='plate'){F(c,lg(c,-9,-39,9,-22,M),1.1);c.beginPath();c.moveTo(-8,-37);c.quadraticCurveTo(0,-33,8,-37);trimLine(c,GOLD[1],1.2);
    c.strokeStyle=hexA('#000000',.25);c.lineWidth=.8;c.beginPath();c.moveTo(0,-36);c.lineTo(0,-24);c.moveTo(-6,-28);c.quadraticCurveTo(0,-26,6,-28);c.stroke();
    if(r>=3){poly(c,[[-3.5,-33],[3.5,-33],[2.5,-23],[-2.5,-23]]);F(c,lg(c,0,-33,0,-23,[c1,shade(c1,-.4)]),.8)}gem(c,0,-31,r>=5?3.2:2.6,E.c)}
  else if(o==='robe'){F(c,lg(c,-9,-39,9,-22,[shade(c1,.15),c1,shade(c1,-.3)]),1.1);c.beginPath();c.moveTo(-7,-39);c.lineTo(0,-28);c.lineTo(7,-39);trimLine(c,c2,2);
    c.beginPath();c.moveTo(-8,-26);c.lineTo(8,-34);trimLine(c,hx(shade(hx(c2),-.2)),2.4);if(r>=4)gem(c,0,-27,2.2,E.c)}
  else if(o==='coat'){F(c,lg(c,-9,-39,9,-22,[shade(c1,.15),c1,shade(c1,-.35)]),1.1);for(const sd of[-1,1]){poly(c,[[sd*1,-38],[sd*7,-39],[sd*4,-30],[sd*1.5,-31]]);F(c,c2,.8)}
    c.fillStyle=GOLD[1];for(let i=0;i<3;i++){ell(c,-2.6,-30+i*2.6,.9,.9);ell(c,2.6,-30+i*2.6,.9,.9)}poly(c,[[-7,-39],[-9,-45],[-3,-40]]);F(c,shade(c1,-.2),.9);poly(c,[[7,-39],[9,-45],[3,-40]]);F(c,shade(c1,-.2),.9)}
  else if(o==='light'){F(c,lg(c,-9,-39,9,-22,['#efe6d8','#c8bca8']),1.1);c.beginPath();c.moveTo(-9.6,-36);c.lineTo(-4,-39);c.lineTo(-3,-23);c.lineTo(-7.8,-23);c.quadraticCurveTo(-10.5,-30,-9.6,-36);c.closePath();F(c,c1,.9);
    c.beginPath();c.moveTo(9.6,-36);c.lineTo(4,-39);c.lineTo(3,-23);c.lineTo(7.8,-23);c.quadraticCurveTo(10.5,-30,9.6,-36);c.closePath();F(c,c1,.9);
    c.beginPath();c.moveTo(-8,-38);c.lineTo(7,-24);trimLine(c,'#6a4424',2.2);if(r>=3)gem(c,2.5,-33,1.8,E.c)}
  else if(o==='kimono'){F(c,lg(c,-9,-39,9,-22,[shade(c1,.15),c1,shade(c1,-.3)]),1.1);c.beginPath();c.moveTo(-6,-39);c.lineTo(4,-25);c.moveTo(6,-39);c.lineTo(-1,-30);trimLine(c,'#f4f0e6',2.4);
    rr(c,-8.6,-27,17.2,4.5,1);F(c,lg(c,0,-27,0,-22.5,[c2,shade(hx(c2),-.35)]),.8);return}
  else{F(c,lg(c,-9,-39,9,-22,['#3a3444','#1c1824']),1.1);c.strokeStyle=hexA(hx(c1),.6);c.lineWidth=.6;for(let i=0;i<4;i++){c.beginPath();c.moveTo(-8,-36+i*3.4);c.lineTo(8,-36+i*3.4);c.stroke()}
    c.beginPath();c.moveTo(-8,-38);c.lineTo(7,-24);trimLine(c,c1,2.4)}
  if(o!=='robe'){rr(c,-8.6,-25,17.2,3,1);F(c,'#3a2a1a',.8);rr(c,-2,-25.6,4,4.2,1);F(c,lg(c,0,-26,0,-21,GOLD),.7)}}
const HANDS={bogen:[[14,-24],[-17,-30]],buch:[[14,-24],[-15,-28]],armbrust:[[7,-27],[-3,-25]],dolche:[[14,-23],[-14,-23]]};
function arms(c,h,L,E,M,pass,D){D=D||dna(h);const hp=HANDS[h.w]||[[14,-24],[-14,-23]],o=D.outfit,bw=D.bw;
  if(pass==='arms'){for(const [i,sd] of [[1,-1],[0,1]]){const [hx0,hy]=hp[i],sx=sd*10*bw,sy=-35,ex=(sx+hx0)/2+sd*2,ey=(sy+hy)/2;
      const up=o==='plate'?hx(shade(D.c1,-.25)):o==='ninja'?'#2a2434':o==='light'?'#efe6d8':D.c1,fo=o==='plate'?M[1]:o==='light'?'#7a4e2c':o==='ninja'?'#3a3444':D.c1;
      limb(c,sx,sy,ex,ey,4.8*Math.min(1.12,bw),up);limb(c,ex,ey,hx0,hy,4.6*Math.min(1.1,bw),fo);
      if(o==='robe'||o==='kimono'){poly(c,[[ex,ey-2],[hx0-sd*1+(hx0-ex)*.1,hy-4],[hx0+(hx0-ex)*.15,hy+4],[ex-sd*2,ey+3]]);F(c,lg(c,ex,ey,hx0,hy,[D.c1,shade(D.c1,-.35)]),1);
        c.beginPath();c.moveTo(hx0-sd*1+(hx0-ex)*.1,hy-4);c.lineTo(hx0+(hx0-ex)*.15,hy+4);trimLine(c,D.c2,1.6)}
      else if(o==='plate'){EP(c,(ex+hx0)/2,(ey+hy)/2,3.4,2.6,Math.atan2(hy-ey,hx0-ex));F(c,lg(c,0,ey-3,0,hy+3,M),.8)}
      else if(o==='coat'){EP(c,hx0-(hx0-ex)*.25,hy-(hy-ey)*.25,3,2.4);F(c,D.c2,.8)}
      hand(c,hx0,hy,L.skin)}}
  else{const pd=D.pad;if(pd==='none'){for(const sd of[-1,1]){EP(c,sd*10*bw,-36.5,5,4,sd*.35);F(c,lg(c,0,-40,0,-32,[shade(D.c1,.15),D.c1]),1)}return hp}
    for(const sd of[-1,1]){const x=sd*11*bw;
      if(pd==='spike'||pd==='wing'){c.beginPath();c.moveTo(sd*6,-40);c.quadraticCurveTo(sd*13*bw,-46,sd*19*bw,-41);
        if(pd==='spike'){c.lineTo(sd*24*bw,-47);c.lineTo(sd*19.5*bw,-37);c.lineTo(sd*24*bw,-36);c.lineTo(sd*17*bw,-31)}else{c.lineTo(sd*27*bw,-44);c.lineTo(sd*22*bw,-39);c.lineTo(sd*26*bw,-35);c.lineTo(sd*17*bw,-31)}
        c.quadraticCurveTo(sd*9,-31,sd*6,-34);c.closePath();F(c,lg(c,sd*6,-46,sd*22,-31,M),1.1);
        c.beginPath();c.moveTo(sd*7,-36.5);c.quadraticCurveTo(sd*13*bw,-41,sd*18.5*bw,-38);trimLine(c,h.r>=4?GOLD[1]:hx(shade(M[1],-.3)),1.3);
        if(h.r>=5)gem(c,sd*12*bw,-39.5,1.9,ELEM[h.el].c)}
      else if(pd==='layered'){for(let k=2;k>=0;k--){EP(c,x+sd*k*1.6,-37+k*2.8,7-k*.6,4.4-k*.4,sd*.45);F(c,lg(c,sd*6,-42,sd*16,-30,M),1);c.beginPath();c.ellipse(x+sd*k*1.6,-37+k*2.8,6.2-k*.6,3.6-k*.4,sd*.45,Math.PI*1.05,Math.PI*1.95);trimLine(c,k?hx(shade(M[1],-.2)):GOLD[1],.9)}}
      else if(pd==='fur'){c.fillStyle='#e8dcc8';c.beginPath();for(let k=0;k<6;k++){const a=Math.PI*(1.05+k*.17);c.moveTo(x+Math.cos(a)*7+4,-37+Math.sin(a)*4.5);c.arc(x+Math.cos(a)*6.5,-37+Math.sin(a)*4,3.4,0,7)}F(c,lg(c,0,-44,0,-32,['#fff8ec','#c8b8a0']),.9)}
      else{EP(c,x,-36.5,6.8,5.2,sd*.35);F(c,lg(c,sd*6,-41,sd*16,-32,M),1.1);c.beginPath();c.ellipse(x,-36.5,4.6,3.2,sd*.35,Math.PI*1.1,Math.PI*1.9);trimLine(c,GOLD[1],1.1)}}}
  return hp}
function wingsOf(h){return h.look.wings}
function heroBody(c,h,t,blink){const L=h.look,E=ELEM[h.el],M=MET[L.metal]||MET.silver,D=dna(h),hs=D.hs2||L.hs;
  WREF=Math.min(2,h.ev||0);WTH=wTheme(h);WB=c.getTransform();WH=h;WCOL=WREF>=2?['#fff6c8','#ffffff',E.l]:WREF>=1?[E.l,'#ffffff',E.c]:null;BLINK=blink;
  if(L.wings&&!(typeof WINGFX!=='undefined'&&WING.show(h.r)))drawWings(c,E,t);
  if(L.cape||h.r>=5)drawCape(c,h.r>=5?D.c1:E.d,t,D,h.r);
  if(D.scarf)scarf(c,D,t,'back');
  gear(c,L,E,M,t,'back',D);backHair(c,L,t,hs);
  c.save();c.scale(D.bw,1);if(D.outfit==='coat')coatTails(c,D,t);legs(c,h,D,M);lower(c,h,D,E,M,t);torso(c,h,D,E,M);c.restore();
  const hp=arms(c,h,L,E,M,'arms',D);
  const back=h.w==='schild'||h.w==='bogen'||h.w==='buch',br=Math.min(5,(HEROES[h.id]||h).r),wk=br>=5?1.55:br>=4?1.35:br>=3?1.2:1.08,wp=()=>{const a=back?hp[1]:hp[0];c.save();c.translate(a[0],a[1]);c.scale(wk,wk);c.translate(-a[0],-a[1]);if(WREF>=1){c.shadowColor=WREF>=2?'#fff1a8':E.c;c.shadowBlur=WREF>=2?14:7}weapon(c,h,E,M,t,hp);c.restore()};if(back)wp();
  arms(c,h,L,E,M,'pads',D);
  if(D.scarf)scarf(c,D,t,'front');
  face(c,L,D);frontHair(c,L,hs);gear(c,L,E,M,t,'front',D);
  if(!back){wp();if(h.w!=='dolche')hand(c,hp[0][0],hp[0][1],L.skin)}
  WCOL=null;WTH=null;BLINK=false}

/* Waffen */
function themedBlade(c,w,len,E){const th=WTH;if(!th)return false;const hw=w/2,ev=WREF,hb=Math.min(hw,3);
  const OUT=(f)=>{c.save();if(ev){c.shadowColor=ev>=2?'#fff1a8':E.c;c.shadowBlur=ev>=2?10:6}f();c.restore()};
  const fillS=(g,lw)=>{c.fillStyle=g;c.fill();c.strokeStyle='#1a1222';c.lineWidth=lw||1;c.stroke()};
  if(th==='lava'){poly(c,[[-hw,0],[-hw*1.1,-len*.5],[-hw*.7,-len+w],[0,-len],[hw*.8,-len+w*1.3],[hw*1.1,-len*.45],[hw,0]]);OUT(()=>fillS(lg(c,-hw,0,hw,0,['#2a1410','#4a2418','#2a1410'])));
    c.strokeStyle='#ff8a2a';c.lineWidth=1.3;c.shadowColor='#ff5a1a';c.shadowBlur=6;c.beginPath();c.moveTo(0,-2);for(let i=1;i<7;i++)c.lineTo((i%2?.35:-.35)*hw,-len*i/7.3);c.stroke();c.shadowBlur=0}
  else if(th==='crystal'||th==='snow'){const ic=th==='snow';poly(c,[[-hw*.6,0],[-hw-hb*.5,-len*.45],[0,-len],[hw+hb*.5,-len*.45],[hw*.6,0]]);OUT(()=>fillS(lg(c,-hw*1.5,0,hw*1.5,0,ic?['#9fc7e8','#ffffff','#7aa7d8']:['#e8d8ff','#ffffff','#c8a8ff'])));
    c.strokeStyle=ic?'#e8f6ff':'#ffffffcc';c.lineWidth=.8;c.beginPath();c.moveTo(0,0);c.lineTo(0,-len);c.moveTo(-hw*1.5,-len*.45);c.lineTo(hw*1.5,-len*.45);c.stroke();if(ic){c.strokeStyle='#d0883a';c.lineWidth=1.4;c.beginPath();c.moveTo(-hw*.6,0);c.lineTo(-hw*1.5,-len*.45);c.lineTo(0,-len);c.lineTo(hw*1.5,-len*.45);c.lineTo(hw*.6,0);c.stroke()}}
  else if(th==='aqua'||th==='ghost'){const g=th==='ghost';c.beginPath();c.moveTo(-hw,0);for(let i=1;i<=6;i++){const y=-len*i/6.6;c.lineTo(-hw+(g?Math.sin(i*1.8)*hw*.35:0),y)}c.quadraticCurveTo(-hw,-len,0,-len);c.quadraticCurveTo(hw,-len,hw,-len*.9);for(let i=6;i>=1;i--)c.lineTo(hw+(g?Math.sin(i*1.8+1)*hw*.35:0),-len*i/6.6);c.lineTo(hw,0);c.closePath();
    OUT(()=>{c.globalAlpha=.88;fillS(lg(c,-hw,0,hw,0,g?['#5ae0e8','#d8ffff','#3aa8c0']:['#2a58d8','#8ac4ff','#1a3aa8']))});c.strokeStyle=g?'#ffffffaa':'#bfe2ff';c.lineWidth=.8;for(let i=1;i<5;i++){const y=-len*i/5.5;c.beginPath();c.moveTo(-hw*.6,y);c.quadraticCurveTo(0,y-3,hw*.6,y);c.stroke()}}
  else if(th==='leaf'||th==='floral'){const fl=th==='floral';c.beginPath();c.moveTo(-hw*.7,0);c.bezierCurveTo(-hw-hb*1.2,-len*.35,-hw*.6-hb*.6,-len*.8,0,-len);c.bezierCurveTo(hw*.6+hb*.6,-len*.8,hw+hb*1.2,-len*.35,hw*.7,0);c.closePath();
    OUT(()=>fillS(lg(c,-hw*2,0,hw*2,0,fl?['#8a1a1a','#ff6a5a','#8a1a1a']:['#3a7a2a','#a8e070','#3a7a2a'])));c.strokeStyle=fl?'#ffd0a0':'#e0ffb0';c.lineWidth=.9;c.beginPath();c.moveTo(0,0);c.lineTo(0,-len*.95);for(let i=1;i<5;i++){const y=-len*i/5.5;c.moveTo(0,y);c.lineTo(-hw*1.1,y-4);c.moveTo(0,y);c.lineTo(hw*1.1,y-4)}c.stroke()}
  else if(th==='insect'){c.beginPath();c.moveTo(-hw,0);for(let i=0;i<5;i++){const y=-len*i/5.4;c.lineTo(-hw*1.15,y-2);c.lineTo(-hw*.8,y-len/5.4)}c.lineTo(-hw*.5,-len*.95);c.lineTo(0,-len);c.lineTo(hw*.5,-len*.95);for(let i=4;i>=0;i--){const y=-len*i/5.4;c.lineTo(hw*.8,y-len/5.4);c.lineTo(hw*1.15,y-2)}c.lineTo(hw,0);c.closePath();
    OUT(()=>fillS(lg(c,-hw,0,hw,0,['#6a8a1a','#d8f070','#5a7a1a'])));c.strokeStyle='#2a3a10';c.lineWidth=.8;for(let i=1;i<5;i++){c.beginPath();c.moveTo(-hw*.8,-len*i/5.4);c.lineTo(hw*.8,-len*i/5.4);c.stroke()}}
  else if(th==='storm'){poly(c,[[-hw,0],[-hw*1.3,-len*.25],[-hw*.2,-len*.35],[-hw*1.1,-len*.6],[0,-len*.68],[-hw*.6,-len],[hw*1.2,-len*.62],[hw*.2,-len*.55],[hw*1.3,-len*.3],[hw*.1,-len*.22],[hw,0]]);OUT(()=>fillS(lg(c,-hw,0,hw,0,['#c8b88a','#fff8d0','#a89868'])))}
  else if(th==='music'){c.beginPath();c.moveTo(-hw,0);c.lineTo(-hw,-len*.75);c.quadraticCurveTo(0,-len*1.05,hw*.9,-len*.82);c.lineTo(hw,0);c.closePath();OUT(()=>fillS(lg(c,-hw,0,hw,0,['#b8883a','#ffe0a0','#8a6020'])));
    c.strokeStyle='#3a5ad8';c.lineWidth=1.6;c.beginPath();c.arc(-hw*1.6,-len*.18,hw*1.1,-1.2,3.6);c.stroke();c.fillStyle='#3a5ad8';ell(c,-hw*1.6,-len*.18+hw*1.1,1.6,1.4)}
  else if(th==='ornate'){poly(c,[[-hw,0],[-hw,-len+w*1.6],[0,-len],[hw,-len+w*1.6],[hw,0]]);OUT(()=>fillS(lg(c,-hw,0,hw,0,['#a8b8d0','#ffffff','#8090a8'])));for(let i=1;i<=4;i++)gem(c,0,-len*i/5.2,Math.max(1.2,hw*.42),'#8ad8ff');c.strokeStyle=GOLD[1];c.lineWidth=.9;c.beginPath();c.moveTo(-hw,-1);c.lineTo(-hw,-len+w*1.6);c.lineTo(0,-len);c.lineTo(hw,-len+w*1.6);c.lineTo(hw,-1);c.stroke()}
  else if(th==='delicate'){poly(c,[[-hw*.7,0],[-hw*.7,-len*.85],[0,-len],[hw*.7,-len*.85],[hw*.7,0]]);OUT(()=>fillS(lg(c,-hw,0,hw,0,['#d8a8d8','#fff0ff','#b888c8'])));c.strokeStyle='#5ae0c0';c.lineWidth=1.1;c.beginPath();for(let i=0;i<=12;i++){const y=-len*.85*i/12,x=Math.sin(i*1.2)*hw*.55;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
  else if(th==='shadow'){poly(c,[[-hw,0],[-hw,-len+w],[0,-len],[hw,-len+w],[hw,0]]);OUT(()=>fillS(lg(c,-hw,0,hw,0,['#0a2a4a','#3ae0c8','#0a1a3a'])));c.fillStyle='#1a3aff';for(let i=1;i<4;i++)ell(c,0,-len*i/4.4,hw*.35,hw*.35)}
  else if(th==='cosmic'){poly(c,[[-hw*.8,0],[-hw*.9,-len*.85],[0,-len],[hw*.9,-len*.85],[hw*.8,0]]);OUT(()=>fillS(lg(c,0,0,0,-len,['#1a1a6a','#5a2ab8','#8a5aff'])));c.fillStyle='#fff';for(let i=0;i<6;i++)c.fillRect(((i*37)%10/10-.5)*hw*1.2,-len*((i*.17+.1)%.85),1.2,1.2);star4(c,0,-len,hw*1.4,'#f0a8ff')}
  else if(th==='bone'){c.beginPath();c.moveTo(-hw*.6,0);c.lineTo(-hw*.7,-len*.75);c.arc(-hw*.5,-len*.86,hw*.9,Math.PI*.6,-Math.PI*.4);c.arc(hw*.5,-len*.88,hw*.9,-Math.PI*.6,Math.PI*.4);c.lineTo(hw*.6,0);c.closePath();OUT(()=>fillS(lg(c,-hw,0,hw,0,['#c8b898','#f4ecd8','#a89878'])));c.strokeStyle='#8a7a5a';c.lineWidth=.7;c.beginPath();c.moveTo(-hw*.2,-len*.3);c.lineTo(hw*.15,-len*.42);c.stroke()}
  else if(th==='vampire'){c.beginPath();c.moveTo(-hw*.8,0);c.quadraticCurveTo(-hw-hb*1.4,-len*.55,hw*.4,-len);c.quadraticCurveTo(-hw*.6,-len*.55,hw*.8,0);c.closePath();OUT(()=>fillS(lg(c,-hw*2,0,hw,0,['#c81a2a','#ffffff','#d8d8e8'])));c.fillStyle='#c81a2a';gem(c,0,-len*.12,hw*.5,'#ff2a3a')}
  else return false;
  if(ev>=2){for(let i=0;i<3;i++){const y=-len*(.25+i*.2),q=w*.6;poly(c,[[hw,y+q],[hw+q*1.2,y-q*.5],[hw,y]]);F(c,lg(c,0,y-q,0,y+q,[E.l,E.c,shade(E.c,-.4)]),.6)}}
  return true}
function blade(c,w,len,E,glow,cols){if(len>12&&themedBlade(c,w,len,E))return;cols=cols||WCOL;poly(c,[[-w/2,0],[-w/2,-len+w],[0,-len],[w/2,-len+w],[w/2,0]]);
  c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=9}F(c,lg(c,-w/2,0,w/2,0,cols||STEEL),1);c.restore();
  c.strokeStyle='#ffffffaa';c.lineWidth=.9;c.beginPath();c.moveTo(0,-2);c.lineTo(0,-len+w+1);c.stroke();
  if(glow){c.strokeStyle=E.c;c.globalAlpha=.7;c.lineWidth=1.2;c.beginPath();c.moveTo(w/2,-1);c.lineTo(w/2,-len+w);c.lineTo(0,-len);c.stroke();c.globalAlpha=1}
  if(WREF>=1&&len>12){c.strokeStyle=GOLD[1];c.lineWidth=1.1;c.beginPath();c.moveTo(-w/2,-1);c.lineTo(-w/2,-len+w);c.lineTo(0,-len);c.lineTo(w/2,-len+w);c.lineTo(w/2,-1);c.stroke();
    c.fillStyle=E.c;for(let i=1;i<=(WREF>=2?4:2);i++){const y=-len*i/((WREF>=2?4:2)+1.2);poly(c,[[0,y-w*.32],[w*.2,y],[0,y+w*.32],[-w*.2,y]]);c.fill()}
    if(WREF>=2){for(const sd of[1])for(let i=0;i<4;i++){const y=-len*(.22+i*.17),q=w*(.55+.12*(3-i));poly(c,[[sd*w*.5,y+q*.9],[sd*(w*.5+q*1.1),y-q*.6],[sd*w*.5,y]]);F(c,lg(c,0,y-q,0,y+q,[E.l,E.c,shade(E.c,-.4)]),.6)}
      gem(c,0,-len*.18,Math.max(1.6,w*.32),E.c);c.strokeStyle='#ffffffcc';c.lineWidth=.7;for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*w*.5,-len*.3);c.quadraticCurveTo(sd*w*1.3,-len*.42,sd*w*.5,-len*.55);c.stroke()}}}}
function guard(c,w,E){const D=WD,G=D?D.met:GOLD,st=D?D.g:0,ac=D?D.acc:E.c,gold=()=>lg(c,0,-w*.6,0,3,G);
  if(st===1){for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*w*.2,0);c.quadraticCurveTo(sd*w*.8,-w*.15,sd*w*.75,-w*.7);c.quadraticCurveTo(sd*w*.55,-w*.25,sd*w*.2,2);c.closePath();F(c,gold(),.8)}}
  else if(st===2){for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*w*.15,0);c.quadraticCurveTo(sd*w*.8,0,sd*w*.7,w*.55);c.quadraticCurveTo(sd*w*.5,w*.15,sd*w*.15,2);c.closePath();F(c,gold(),.8)}}
  else if(st===3){for(const sd of[-1,1]){poly(c,[[sd*w*.2,-1.5],[sd*w*.75,-w*.35],[sd*w*.62,0],[sd*w*.8,w*.3],[sd*w*.2,1.5]]);F(c,gold(),.8)}}
  else if(st===4){c.strokeStyle=G[1];c.lineWidth=1.6;EP(c,0,0,w*.32,w*.32);c.stroke()}
  else if(st===5){for(const sd of[-1,1])for(let i=0;i<3;i++){poly(c,[[sd*w*.15,0],[sd*w*(.45+i*.12),-w*(.5-i*.18)],[sd*w*(.3+i*.1),1]]);F(c,gold(),.6)}}
  if(WREF>=2){for(const sd of[-1,1]){poly(c,[[sd*w*.45,1.5],[sd*w*1.0,4.5],[sd*w*.62,-1]]);F(c,gold(),.7)}poly(c,[[-2.2,1.5],[0,7.5],[2.2,1.5]]);F(c,gold(),.7)}
  rr(c,-w/2,-1.6,w,3.2,1.5);F(c,lg(c,0,-2,0,2,G),.9);
  if(D&&D.br>=5){c.strokeStyle=ac;c.lineWidth=.8;c.beginPath();c.moveTo(-w*.48,0);c.lineTo(w*.48,0);c.stroke()}
  gem(c,0,0,Math.max(1.6,1.6+(D?D.br*.25:0)+(WREF>=2?.6:0)),ac)}
function grip(c,len){const D=WD,G=D?D.met:GOLD,p=D?D.p:0,ac=D?D.acc:'#fff';rr(c,-1.4,1.4,2.8,len,1);F(c,'#3a2418',.8);
  c.strokeStyle=G[1];c.lineWidth=.5;for(let i=0;i<len/2.4;i++){c.beginPath();c.moveTo(-1.4,2+i*2.4);c.lineTo(1.4,3.2+i*2.4);c.stroke()}
  if(p===0){EP(c,0,len+2.2,2,2);F(c,G[1],.8)}else if(p===1){c.strokeStyle=G[1];c.lineWidth=1.2;EP(c,0,len+2.8,2.2,2.2);c.stroke()}
  else if(p===2){poly(c,[[-2,len+1],[2,len+1],[0,len+6]]);F(c,lg(c,0,len,0,len+6,G),.7)}else{gem(c,0,len+2.6,2.4,ac)}}
function shaft(c,y0,y1,w,col){rr(c,-w/2,y1,w,y0-y1,w/2);F(c,lg(c,-w/2,0,w/2,0,col||['#b0804a','#6a4424']),.9)}
/* Meisterwaffen: jede Waffe einzigartig */
const WDC=new Map();let WRANK=null,WD=null,WB=null,WH=null;
function wdna(h){let d=WDC.get(h.id);if(d)return d;
  if(!WRANK){WRANK={};const cnt={};for(const x of HEROES){const k=x.w+'/'+x.el;WRANK[x.id]=cnt[k]=(cnt[k]??-1)+1}}
  const ai=Math.abs(h.id|0),r=WRANK[h.id]??(ai%10),R=rng(ai*977+13),eh=hexHsl(ELEM[h.el].c)[0],P=WTHP[h.el]||WTHP.glut,br=Math.min(5,(HEROES[h.id]||h).r);
  d={r,br,v:r%6,v2:Math.floor(r/6),sh:P[r%3],g:Math.floor(r/3)%6,p:(r+Math.floor(r/3))%4,acc:hslHex(eh+(R()-.5)*70,.8,.6),acc2:hslHex(eh+180+(R()-.5)*60,.7,.62),
    met:[['#fff3b8','#e8c24a','#8a6418'],['#ffffff','#c3cbdc','#5c6680'],['#8a8aa8','#3a3a52','#14141e'],['#ffd8c8','#d88a6a','#7a3a2a'],['#e8fbff','#8ad8f0','#2a6a8a']][(r*7+ai)%5]};
  WDC.set(h.id,d);return d}
function markW(c,L){if(!WB||!WH)return;const m=WB.inverse().multiply(c.getTransform()),b=m.transformPoint({x:0,y:0}),tp=m.transformPoint({x:0,y:-L});
  WPOS.set(WH.id+'|'+WH.r,{x:b.x,y:b.y,ang:Math.atan2(tp.x-b.x,-(tp.y-b.y)),len:Math.hypot(tp.x-b.x,tp.y-b.y),w:WH.w,th:WD?WD.sh:null})}
function wgem(c,x,y,r){gem(c,x,y,r,WD?WD.acc:'#fff')}
function weapon(c,h,E,M,t,hp){
  const glow=h.r>=3,[R0,L0]=hp,D=WD=wdna(h),br=D.br,G=D.met,ac=D.acc,big=br>=5?1.32:br>=4?1.16:1,TS=br>=4?[E.c,'#ffffff',E.d]:['#ffffff',mixHex('#c3cbdc',D.acc,.4),mixHex('#5c6680',D.acc,.35)];c.save();
  const stl=(g,lw)=>{c.fillStyle=g;c.fill();c.strokeStyle=OL;c.lineWidth=lw||1;c.stroke()};
  const sg=(f)=>{c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=br>=5?13:9}f();c.restore()};
  switch(h.w){
  case'schwert':c.translate(R0[0],R0[1]);c.rotate(.42);markW(c,50);grip(c,7);blade(c,4.8,48,E,glow);guard(c,12*big,E);break;
  case'grossschwert':c.translate(R0[0],R0[1]);c.rotate(.5);markW(c,62);grip(c,10);blade(c,10,60,E,glow);guard(c,18*big,E);break;
  case'dolche':for(const [p,a,i] of [[R0,2.5,0],[L0,-2.5,1]]){c.save();c.translate(p[0],p[1]);c.rotate(a);if(!i)markW(c,17);grip(c,4);blade(c,3.6,16,E,glow);guard(c,7*big,E);c.restore()}break;
  case'katana':{c.translate(R0[0],R0[1]);c.rotate(.55);markW(c,58);const tint=[STEEL,['#f0faff','#9ad4ff','#3a6aa8'],['#ffe0e0','#e85a5a','#7a1a2a'],['#9a9ab8','#2a2a3a','#0a0a14'],['#fff8d8','#f0c84a','#8a6418'],['#f4e8ff','#b88aff','#4a2a8a']][D.v];
    rr(c,-1.5,1,3,11,1);F(c,'#20141c',.8);c.strokeStyle=G[1];c.lineWidth=.6;for(let i=0;i<4;i++){c.beginPath();c.moveTo(-1.5,2+i*2.6);c.lineTo(1.5,3.3+i*2.6);c.stroke()}
    c.beginPath();c.moveTo(-1.7,-1);c.quadraticCurveTo(-3.5,-30,5,-58);c.quadraticCurveTo(.5,-30,1.7,-1);c.closePath();sg(()=>F(c,lg(c,-2,0,2,0,tint),1));
    c.strokeStyle=ac;c.globalAlpha=.8;c.lineWidth=.8;c.beginPath();for(let i=0;i<=12;i++){const y=-2-i*4.4,x=-1+(-.15*i)+Math.sin(i*1.9+D.r)*.7;i?c.lineTo(x+.6,y):c.moveTo(x,y)}c.stroke();c.globalAlpha=1;
    const ts=(D.v2*3+D.r)%6,tr=4.6*big;c.save();
    if(ts===0){EP(c,0,-.5,tr,1.8);F(c,G[1],.8)}else if(ts===1){for(let i=0;i<5;i++){EP(c,Math.cos(i*1.26)*tr*.6,-.5+Math.sin(i*1.26)*1.2,tr*.45,1.2);F(c,G[1],.6)}}
    else if(ts===2){rr(c,-tr,-2,tr*2,3,.6);F(c,G[1],.8)}else if(ts===3){poly(c,[[-tr,-.5],[0,-2.4],[tr,-.5],[0,1.4]]);F(c,G[1],.8)}
    else if(ts===4){c.strokeStyle=G[1];c.lineWidth=1.4;EP(c,0,-.5,tr,1.9);c.stroke()}else{for(const sd of[-1,1]){poly(c,[[0,-.5],[sd*tr*1.2,-3.5],[sd*tr*.8,.8]]);F(c,G[1],.7)}}
    c.restore();if(br>=3)wgem(c,0,-.5,1.5);break}
  case'axt':{c.translate(R0[0],R0[1]);c.rotate(-.22);markW(c,52);shaft(c,14,-50,2.8,br>=4?[G[0],G[2]]:null);const k=big,v=D.v;const B=(f,g)=>{sg(f);};
    const steel=(x0,y0,x1,y1)=>lg(c,x0,y0,x1,y1,TS);
    if(v===0){c.beginPath();c.moveTo(1,-48);c.bezierCurveTo(11*k,-58,22*k,-50,20*k,-33);c.bezierCurveTo(13,-38,7,-36,1,-34);c.closePath();sg(()=>stl(steel(0,-55,20,-33)));
      c.beginPath();c.moveTo(-1,-47);c.bezierCurveTo(-8*k,-53,-14*k,-47,-13*k,-37);c.bezierCurveTo(-8,-40,-4,-38,-1,-36);c.closePath();stl(steel(-13,-50,0,-37))}
    else if(v===1){c.beginPath();c.moveTo(1,-52);c.bezierCurveTo(18*k,-66,30*k,-44,22*k,-24);c.bezierCurveTo(16,-34,8,-34,1,-32);c.closePath();sg(()=>stl(steel(0,-60,26,-24)))}
    else if(v===2){for(const sd of[-1,1]){c.beginPath();c.moveTo(sd,-50);c.lineTo(sd*16*k,-58);c.lineTo(sd*12*k,-50);c.lineTo(sd*20*k,-44);c.lineTo(sd*12*k,-38);c.lineTo(sd*16*k,-30);c.lineTo(sd,-34);c.closePath();sg(()=>stl(steel(-20,-58,20,-30)))}}
    else if(v===3){const q=Math.min(k,1.12);c.beginPath();c.moveTo(1,-56);c.lineTo(17*q,-58);c.quadraticCurveTo(21*q,-45,17*q,-32);c.lineTo(1,-35);c.closePath();sg(()=>stl(steel(0,-58,18,-32)));c.strokeStyle=ac;c.lineWidth=1;c.beginPath();c.moveTo(15*q,-55);c.quadraticCurveTo(18.5*q,-45,15*q,-35);c.stroke();c.fillStyle=ac;EP(c,8*q,-46,2.2,2.2);c.fill()}
    else if(v===4){for(const sd of[-1,1]){c.beginPath();c.moveTo(sd,-52);c.quadraticCurveTo(sd*24*k,-56,sd*16*k,-30);c.quadraticCurveTo(sd*14*k,-44,sd,-36);c.closePath();sg(()=>stl(steel(-20,-56,20,-30)))}}
    else{c.beginPath();c.moveTo(1,-54);c.lineTo(20*k,-58);for(let i=0;i<5;i++){c.lineTo((20-(i%2)*4)*k,-54+i*5.5)}c.lineTo(1,-32);c.closePath();sg(()=>stl(steel(0,-58,20,-30)))}
    if(br>=3){c.fillStyle=ac;for(let i=0;i<3;i++){c.globalAlpha=.85;poly(c,[[8+i*3,-48+i*3],[9.5+i*3,-46+i*3],[8+i*3,-44+i*3],[6.5+i*3,-46+i*3]]);c.fill()}c.globalAlpha=1}rr(c,-2.6,-52,5.2,19,1.5);F(c,lg(c,0,-52,0,-33,G),.9);wgem(c,0,-43,1.8+br*.25);if(br>=5){poly(c,[[0,-62],[3,-52],[-3,-52]]);F(c,lg(c,0,-62,0,-52,G),.7)}break}
  case'hammer':{c.translate(R0[0],R0[1]);c.rotate(-.18);markW(c,54);shaft(c,14,-44,3,br>=4?[G[0],G[2]]:null);const k=big,v=D.v,mm=br>=4?[E.l,E.c,E.d]:[mixHex(M[0],D.acc,.2),mixHex(M[1],D.acc,.3),M[2]];
    if(v===0){rr(c,-12*k,-56,24*k,13,3);sg(()=>F(c,lg(c,-12,-56,12,-43,mm),1.1));rr(c,-13.5*k,-57,4,15,1.5);F(c,G[1],.9);rr(c,9.5*k,-57,4,15,1.5);F(c,G[1],.9)}
    else if(v===1){EP(c,0,-52,10*k,10*k);sg(()=>F(c,lg(c,-10,-62,10,-42,mm),1.1));for(let i=0;i<6;i++){c.save();c.translate(0,-52);c.rotate(i*1.047);poly(c,[[-2,-8*k],[2,-8*k],[1,-13*k],[-1,-13*k]]);F(c,G[1],.7);c.restore()}}
    else if(v===2){EP(c,0,-52,8.5*k,8.5*k);sg(()=>F(c,lg(c,-9,-61,9,-43,mm),1.1));for(let i=0;i<8;i++){c.save();c.translate(0,-52);c.rotate(i*.785);poly(c,[[-2,-7*k],[2,-7*k],[0,-15*k]]);F(c,lg(c,0,-15,0,-7,STEEL),.6);c.restore()}}
    else if(v===3){poly(c,[[-13*k,-50],[-8*k,-58],[8*k,-58],[13*k,-50],[8*k,-42],[-8*k,-42]]);sg(()=>F(c,lg(c,-13,-58,13,-42,mm),1.1));gem(c,0,-50,4*k,ac)}
    else if(v===4){rr(c,-10*k,-56,20*k,12,3);sg(()=>F(c,lg(c,-10,-56,10,-44,mm),1.1));for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*10*k,-54);c.quadraticCurveTo(sd*22*k,-66,sd*26*k,-58);c.quadraticCurveTo(sd*18*k,-52,sd*10*k,-46);c.closePath();F(c,lg(c,0,-66,0,-46,G),.8)}}
    else{poly(c,[[0,-70*Math.min(1.1,k)],[9*k,-54],[6*k,-42],[-6*k,-42],[-9*k,-54]]);sg(()=>F(c,lg(c,-9,-70,9,-42,[E.l,'#ffffff',E.c]),1.1));c.strokeStyle='#ffffffaa';c.lineWidth=.8;c.beginPath();c.moveTo(0,-68);c.lineTo(0,-43);c.stroke()}
    c.save();c.shadowColor=E.c;c.shadowBlur=glow?10:0;wgem(c,0,-49.5,2.6);c.restore();break}
  case'speer':{c.translate(R0[0],R0[1]);c.rotate(.12);markW(c,84);shaft(c,24,-62,2.4,[G[0],G[2]]);const k=big,v=D.v,st=lg(c,-5,0,5,0,TS);
    if(v===0){poly(c,[[0,-62-22*k],[4.5*k,-70],[2,-62],[-2,-62],[-4.5*k,-70]]);sg(()=>stl(st))}
    else if(v===1){for(const x of[-6*k,0,6*k]){poly(c,[[x,-62-(x?14:20)*k],[x+2,-64],[x-2,-64]]);sg(()=>stl(st))}rr(c,-7*k,-64,14*k,3,1);F(c,lg(c,0,-64,0,-61,G),.8)}
    else if(v===2){poly(c,[[0,-62-24*k],[3*k,-70],[2,-62],[-2,-62],[-3*k,-70]]);sg(()=>stl(st));c.beginPath();c.moveTo(2,-70);c.quadraticCurveTo(18*k,-76,16*k,-60);c.quadraticCurveTo(10,-64,2,-63);c.closePath();sg(()=>stl(st))}
    else if(v===3){c.beginPath();c.moveTo(0,-62-30*k);for(let i=0;i<6;i++){c.lineTo((i%2?3:5)*k,-62-30*k+5+i*4.6*k)}c.lineTo(2,-62);c.lineTo(-2,-62);for(let i=5;i>=0;i--){c.lineTo(-(i%2?3:5)*k,-62-30*k+5+i*4.6*k)}c.closePath();sg(()=>stl(st))}
    else if(v===4){c.beginPath();c.moveTo(-2,-62);c.quadraticCurveTo(-10*k,-76,4*k,-62-30*k);c.quadraticCurveTo(-2,-76,2,-62);c.closePath();sg(()=>stl(st))}
    else{for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*1.5,-62);c.quadraticCurveTo(sd*7*k,-72,sd*3*k,-62-24*k);c.quadraticCurveTo(sd*3,-72,sd*.5,-62);c.closePath();sg(()=>stl(st))}}
    for(const sd of[-1,1]){poly(c,[[sd*2,-63],[sd*8*k,-67],[sd*3,-60]]);F(c,G[1],.8)}wgem(c,0,-62,1.6+br*.2);
    c.strokeStyle=ac;c.lineWidth=2;c.beginPath();c.moveTo(0,-60);c.quadraticCurveTo(-3,-54,-1+Math.sin(t*3)*2,-48);c.stroke();break}
  case'sense':{c.translate(R0[0],R0[1]);c.rotate(.15);markW(c,58);shaft(c,22,-58,2.6,br>=4?[G[0],G[2]]:['#4a3a5a','#1e1626']);const k=big,v=D.v,st=lg(c,-40,-60,0,-48,br>=4?[E.d,E.c,E.l]:[TS[2],TS[1],TS[0]]);
    const crv=(sx,dep,jag)=>{c.beginPath();c.moveTo(1,-56);c.bezierCurveTo(sx*14*k,-66,sx*30*k,-58,sx*40*k,-40-dep);if(jag){for(let i=0;i<5;i++)c.lineTo(sx*(36-i*7)*k,-46-i*1.8+(i%2?3:0))}c.bezierCurveTo(sx*27*k,-51,sx*12*k,-53,1,-49);c.closePath();sg(()=>stl(st))};
    if(v===0)crv(-1,0,0);else if(v===1){crv(-1,0,0);crv(1,6,0)}else if(v===2)crv(-1,0,1);
    else if(v===3){c.beginPath();c.arc(-14*k,-50,18*k,-2.6,.4);c.arc(-10*k,-54,14*k,.4,-2.6,true);c.closePath();sg(()=>stl(st))}
    else if(v===4){crv(-1,-6,0);for(let i=0;i<3;i++){poly(c,[[-10*k-i*9*k,-55-i*1.5],[-12*k-i*9*k,-63-i*2],[-15*k-i*9*k,-54-i*1.5]]);F(c,G[1],.6)}}
    else{crv(-1,4,0);gem(c,-6*k,-53,3.2,ac)}
    c.strokeStyle=ac;c.lineWidth=1.2;c.beginPath();c.moveTo(-34*k,-43);c.bezierCurveTo(-26*k,-52,-12*k,-54,0,-50);c.stroke();rr(c,-3,-58,6,6,1.5);F(c,lg(c,0,-58,0,-52,G),.8);break}
  case'stab':{c.translate(R0[0],R0[1]);c.rotate(.05);markW(c,62);shaft(c,18,-52,2.6,[G[0],G[2]]);const k=big,v=D.v,by=-60+Math.sin(t*3)*1.5;
    const orb=(y,r)=>{c.save();c.shadowColor=E.c;c.shadowBlur=14;poly(c,[[0,y-r],[r*.6,y],[0,y+r],[-r*.6,y]]);F(c,lg(c,0,y-r,0,y+r,[E.l,E.c,E.d]),.8);c.restore()};
    if(v===0){c.strokeStyle=OL;c.lineWidth=3.6;c.beginPath();c.arc(0,-60,7.5*k,0,7);c.stroke();c.strokeStyle=G[1];c.lineWidth=2.2;c.stroke();for(const sd of[-1,1]){c.save();c.translate(sd*7*k,-62);c.scale(sd,1);EP(c,4,-2,5*k,1.8,-.6);F(c,'#fff',.7);c.restore()}orb(by,6*k)}
    else if(v===1){for(const [x,hh,a] of[[0,16,0],[-4,11,-.3],[4,11,.3],[-7,7,-.5],[7,7,.5]]){c.save();c.translate(x*k,-53);c.rotate(a);poly(c,[[-2.4*k,0],[0,-hh*k],[2.4*k,0]]);sg(()=>F(c,lg(c,0,-hh,0,0,[E.l,E.c,E.d]),.8));c.restore()}}
    else if(v===2){c.beginPath();c.arc(0,-60,9*k,.6,Math.PI*2-2.2+.6+Math.PI);c.arc(2*k,-62,7.5*k,Math.PI*2-2.2+.6+Math.PI,.6,true);c.closePath();F(c,lg(c,-9,-70,9,-50,G),.9);orb(by,4.6*k)}
    else if(v===3){c.strokeStyle='#5a3a22';c.lineWidth=2.4;for(const sd of[-1,1]){c.beginPath();c.moveTo(0,-52);c.quadraticCurveTo(sd*10*k,-56,sd*6*k,-68);c.stroke()}c.strokeStyle='#7cd06a';c.lineWidth=1.2;c.beginPath();c.moveTo(-6*k,-66);c.lineTo(-9*k,-70);c.moveTo(6*k,-66);c.lineTo(9*k,-71);c.stroke();orb(by-1,5.4*k)}
    else if(v===4){c.save();c.translate(0,-61);poly(c,Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,rr2=(i%2?4:10)*k;return[Math.cos(a)*rr2,Math.sin(a)*rr2]}));sg(()=>stl(lg(c,0,-10,0,10,G)));c.restore();wgem(c,0,-61,2.6)}
    else{for(let i=0;i<3;i++){c.save();c.translate(0,-61);c.rotate(t*(.8+i*.4)+i);c.scale(1,.38);c.strokeStyle=i===1?ac:G[1];c.lineWidth=1.6;c.beginPath();c.arc(0,0,9*k,0,7);c.stroke();c.restore()}orb(by,5*k)}
    if(br>=4){c.strokeStyle=ac;c.globalAlpha=.7;c.lineWidth=1;c.beginPath();c.moveTo(-1.2,-50);c.lineTo(1.2,-20);c.stroke();c.globalAlpha=1}break}
  case'schild':{c.save();c.translate(R0[0],R0[1]);c.rotate(.45);markW(c,33);grip(c,6);blade(c,4,32,E,glow);guard(c,10*big,E);c.restore();const k=big,v=D.v,sm=br>=4?[E.l,E.c,E.d]:M;
    c.save();c.translate(-16.5,-26);c.scale(k*.92+.08,k*.92+.08);c.translate(16.5,26);
    if(v===0||v===3){c.beginPath();c.moveTo(-27,-42);c.lineTo(-6,-42);c.lineTo(-6,-29);c.quadraticCurveTo(-7,-16,-16.5,-9);c.quadraticCurveTo(-26,-16,-27,-29);c.closePath()}
    else if(v===1||v===4){EP(c,-16.5,-26,11,14)}
    else{poly(c,[[-16.5,-44],[-5,-36],[-6,-18],[-16.5,-8],[-27,-18],[-28,-36]])}
    F(c,lg(c,-27,-42,-6,-9,G),1.2);c.save();c.translate(-16.5,-26);c.scale(.8,.8);c.translate(16.5,26);
    if(v===0||v===3){c.beginPath();c.moveTo(-27,-42);c.lineTo(-6,-42);c.lineTo(-6,-29);c.quadraticCurveTo(-7,-16,-16.5,-9);c.quadraticCurveTo(-26,-16,-27,-29);c.closePath()}else if(v===1||v===4){EP(c,-16.5,-26,11,14)}else{poly(c,[[-16.5,-44],[-5,-36],[-6,-18],[-16.5,-8],[-27,-18],[-28,-36]])}
    F(c,lg(c,0,-42,0,-9,[E.c,E.d]),.8);c.restore();
    const em=(D.v2*2+D.r)%4;c.fillStyle=G[1];if(em===0){rr(c,-18,-38,3,23,1);c.fill();rr(c,-23,-31,13,3,1);c.fill()}else if(em===1){star4(c,-16.5,-26,8,G[1])}else if(em===2){c.strokeStyle=G[1];c.lineWidth=2;c.beginPath();c.arc(-16.5,-26,6,0,7);c.stroke()}else{poly(c,[[-16.5,-36],[-11,-26],[-16.5,-16],[-22,-26]]);c.fill()}
    gem(c,-16.5,-26,2.6+br*.3,ac);if(br>=5)for(const sd of[-1,1]){poly(c,[[-16.5+sd*10,-40],[-16.5+sd*17,-48],[-16.5+sd*13,-36]]);F(c,lg(c,0,-48,0,-36,G),.7)}
    c.restore();break}
  case'bogen':{c.translate(L0[0],L0[1]);c.save();c.rotate(Math.PI/2);markW(c,0);c.restore();const k=big,v=D.v,lim=[G[1],'#ffffff',ac,G[1],'#6a4a2a',E.l][v];
    const half=(sy)=>{c.moveTo(4,sy*30*k);if(v===2){c.quadraticCurveTo(-16*k,sy*20,-8,0)}else{c.quadraticCurveTo(-8,sy*26*k,-6,sy*12);c.quadraticCurveTo(-4,sy*4,-10,sy*-2)}};
    for(const [col,w] of [[OL,4.6],[lim,3]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();half(-1);half(1);c.stroke()}
    if(v===1)for(const sy of[-1,1])for(let i=0;i<4;i++){c.save();c.translate(-2-i*1.5,sy*(26-i*5)*k);c.rotate(sy*-.9);EP(c,-4,0,6,1.8);F(c,'#fff',.6);c.restore()}
    if(v===3)for(const sy of[-1,1]){poly(c,[[4,sy*30*k],[12*k,sy*38*k],[2,sy*24*k]]);F(c,lg(c,0,0,12,0,STEEL),.7)}
    if(v===4)for(const sy of[-1,1])for(let i=0;i<3;i++){c.fillStyle='#6ad05a';EP(c,-6+i,sy*(8+i*7)*k,3,1.6,sy*.6);c.fill()}
    if(v===5)for(const sy of[-1,1]){poly(c,[[4,sy*30*k],[8,sy*22*k],[0,sy*24*k]]);F(c,lg(c,0,0,8,0,[E.l,E.c,E.d]),.6)}
    c.strokeStyle='#ffffffcc';c.lineWidth=.8;c.beginPath();c.moveTo(4,-30*k);c.lineTo(4,30*k);c.stroke();
    if(glow){c.save();c.shadowColor=E.c;c.shadowBlur=8;wgem(c,-6,0,2.6+br*.3);c.restore()}break}
  case'buch':{c.translate(L0[0]-8,L0[1]-14+Math.sin(t*2)*2);markW(c,0);const cov=[E.d,'#2a1a3a','#5a1a1a','#1a3a2a','#1a2a5a',G[2]][D.v];c.save();c.rotate(t*.6);c.strokeStyle=E.c;c.globalAlpha=.55;c.lineWidth=1;
    c.beginPath();c.arc(0,0,15*big,0,7);c.stroke();c.beginPath();c.arc(0,0,11*big,0,7);c.stroke();for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.fillRect(-1,-14*big,2,3)}c.restore();
    poly(c,[[0,2],[-11,-1],[-12,-10],[0,-7]]);F(c,'#f6ecd2',.9);poly(c,[[0,2],[11,-1],[12,-10],[0,-7]]);F(c,'#efe2c0',.9);
    poly(c,[[0,3.2],[-12.5,0],[-11,-1],[0,2],[11,-1],[12.5,0]]);F(c,cov,.8);c.strokeStyle=ac;c.lineWidth=.7;
    for(let i=0;i<3;i++){c.beginPath();c.moveTo(-9,-7+i*2.2);c.lineTo(-2,-5+i*2.2);c.moveTo(2,-5+i*2.2);c.lineTo(9,-7+i*2.2);c.stroke()}
    const sy=(D.v2*3+D.r)%4;c.save();c.translate(0,-15);if(sy===0)star4(c,0,0,4,ac);else if(sy===1){c.strokeStyle=ac;c.lineWidth=1.4;c.beginPath();c.arc(0,0,3.5,.5,5.4);c.stroke()}else if(sy===2){wgem(c,0,0,3)}else{c.strokeStyle=ac;c.lineWidth=1.2;EP(c,0,0,4,1.6);c.stroke();EP(c,0,0,1.6,4);c.stroke()}c.restore();break}
  case'armbrust':{c.translate(R0[0]-6,R0[1]);c.save();c.translate(20,0);c.rotate(Math.PI/2);markW(c,0);c.restore();const v=D.v%4,k=big;rr(c,-6,-2,26,4,1.5);F(c,lg(c,0,-2,0,2,v===1?[G[0],G[2]]:['#b0804a','#5a3a1e']),.9);
    const lc=[M[1],G[1],E.l,'#ffffff'][v];for(const [col,w] of [[OL,4],[lc,2.6]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(16,-14*k);c.quadraticCurveTo(24,0,16,14*k);c.stroke()}
    if(v===1)for(const sy of[-1,1]){poly(c,[[16,sy*14*k],[22,sy*20*k],[13,sy*12*k]]);F(c,lg(c,0,0,20,0,STEEL),.6)}
    if(v===3)for(const sy of[-1,1])for(let i=0;i<3;i++){c.save();c.translate(17,sy*(8+i*3.5)*k);c.rotate(sy*.6);EP(c,4,0,5,1.5);F(c,'#fff',.5);c.restore()}
    c.strokeStyle='#fff';c.lineWidth=.7;c.beginPath();c.moveTo(16,-14*k);c.lineTo(9,0);c.lineTo(16,14*k);c.stroke();
    poly(c,[[9,-.8],[27,-.8],[31,0],[27,.8],[9,.8]]);F(c,E.c,.6);wgem(c,4,0,1.8+br*.25);break}
  /* Patch 3.0: Kettensichel, Chakram, Peitsche, Kriegsfächer */
  case'kette':{c.translate(R0[0],R0[1]);c.rotate(.3);markW(c,46);const k=big,v=D.v,dbl=v>=3;
    rr(c,-1.7,-3,3.4,18,1.3);F(c,lg(c,0,-3,0,15,[G[0],G[2]]),.8);rr(c,-3,-4,6,3,1.2);F(c,lg(c,0,-4,0,-1,G),.7);
    const sick=(sd)=>{c.beginPath();c.moveTo(0,-4);c.bezierCurveTo(-sd*5*k,-20,-sd*3*k,-37*k,sd*11*k,-46*k);c.bezierCurveTo(sd*3*k,-35*k,sd*3.4*k,-19,sd*2.4,-4);c.closePath();sg(()=>stl(lg(c,-4,-42,6,0,TS)))};
    sick(1);if(dbl)sick(-1);
    c.strokeStyle=ac;c.lineWidth=1;c.beginPath();c.moveTo(2.6,-34*k);c.quadraticCurveTo(3.4,-22,2,-8);c.stroke();
    const sw=Math.sin(t*2.6)*.5,pts=[];for(let i=1;i<=7;i++)pts.push([-7.5*i*k+Math.sin(t*3+i*.7)*1.5,13+i*5+sw*i*2.2]);
    c.save();c.lineCap='round';for(const [col,w] of [[OL,3],[G[1],1.5]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(0,13);for(const [x,y] of pts)c.lineTo(x,y);c.stroke()}
    for(const [x,y] of pts){c.fillStyle=G[0];ell(c,x,y,1.9,1.4)}c.restore();
    const [wx,wy]=pts[6];c.save();c.translate(wx,wy);if(v%3===0)poly(c,[[0,-6],[5,0],[0,7],[-5,0]]);else if(v%3===1){c.beginPath();c.arc(0,0,5,0,7)}else poly(c,[[0,-7],[2,-3],[6,-3],[3,1],[5,6],[0,3],[-5,6],[-3,1],[-6,-3],[-2,-3]]);
    sg(()=>stl(lg(c,0,-6,0,7,[E.l,E.c,E.d])));c.restore();wgem(c,0,11,1.5+br*.2);break}
  case'chakram':{c.translate(R0[0]+3,R0[1]-14);markW(c,0);const k=big,v=D.v,r0=13*k;c.rotate(t*(1.6+v*.3));
    c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=br>=5?13:9}
    const nT=[8,6,10,5,7,9][v];for(let i=0;i<nT;i++){c.save();c.rotate(i/nT*6.283);poly(c,[[r0*.9,-2.6],[r0*1.42,0],[r0*.9,2.6]]);F(c,lg(c,r0,0,r0*1.45,0,TS),.7);c.restore()}
    c.beginPath();c.arc(0,0,r0,0,7);c.arc(0,0,r0*.56,0,7,true);c.fillStyle=lg(c,-r0,-r0,r0,r0,TS);c.fill('evenodd');c.strokeStyle=OL;c.lineWidth=1;c.stroke();c.beginPath();c.arc(0,0,r0*.56,0,7);c.stroke();
    c.strokeStyle=ac;c.lineWidth=1.1;c.beginPath();c.arc(0,0,r0*.79,0,7);c.stroke();for(let i=0;i<4;i++){c.save();c.rotate(i*1.571+.4);wgem(c,r0*.79,0,1.6);c.restore()}
    c.restore();break}
  case'peitsche':{c.translate(R0[0],R0[1]);c.rotate(.15);markW(c,56);const k=big,v=D.v;
    rr(c,-1.9,-4,3.8,18,1.4);F(c,lg(c,0,-4,0,14,v%2?[G[0],G[2]]:['#6a4a2a','#2a1a10']),.8);rr(c,-2.8,-5,5.6,3,1.2);F(c,lg(c,0,-5,0,-2,G),.7);
    const N=16,pts=[];for(let i=0;i<=N;i++){const u=i/N;pts.push([Math.sin(u*7-t*5)*(4+u*9)*k+u*u*-10,-4-u*58*k])}
    c.save();c.lineCap='round';c.lineJoin='round';if(glow){c.shadowColor=E.c;c.shadowBlur=8}
    for(const [col,w] of [[OL,3.4],[v%3===0?'#c85a2a':v%3===1?TS[1]:E.c,2]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}c.restore();
    const [tx,ty]=pts[N];poly(c,[[tx,ty-7],[tx+3.4,ty],[tx,ty+2.4],[tx-3.4,ty]]);sg(()=>F(c,lg(c,tx,ty-7,tx,ty+2,[E.l,E.c,E.d]),.7));
    for(let i=3;i<N;i+=4){c.fillStyle=ac;ell(c,pts[i][0],pts[i][1],1.4,1.4)}wgem(c,0,-3,1.5+br*.2);break}
  case'faecher':{c.translate(R0[0],R0[1]-6);c.rotate(.2+Math.sin(t*2)*.05);markW(c,40);const k=big,v=D.v,n=[7,9,6,8,10,7][v],sp=1.7+.1*(v%3);
    c.save();if(glow){c.shadowColor=E.c;c.shadowBlur=br>=5?12:8}
    for(let i=0;i<n;i++){const a=-sp/2+i*sp/(n-1);c.save();c.rotate(a);poly(c,[[-2.6,0],[-4*k,-34*k],[0,-40*k],[4*k,-34*k],[2.6,0]]);F(c,lg(c,0,0,0,-40,i%2?[E.l,E.c,E.d]:TS),.7);c.restore()}
    c.restore();c.strokeStyle=ac;c.lineWidth=1.6;c.beginPath();for(let i=0;i<=24;i++){const a=-sp/2+i*sp/24,x=Math.sin(a)*40*k,y=-Math.cos(a)*40*k;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
    rr(c,-2.8,-4,5.6,10,2);F(c,lg(c,0,-4,0,6,G),.8);wgem(c,0,0,1.8+br*.25);break}
  default:if(EX.weapon&&EX.weapon[h.w])EX.weapon[h.w](c,h,E,M,t,hp,{R0,L0,TS,G,ac,big,br,glow});
  }
  c.restore()}
/* Held komplett */
const SPR=new Map();
function ribbons(c,E,t,k,n){const lite=AURAK<1,SG=lite?7:22;if(lite)n=Math.min(n,2);c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
  for(let i=0;i<n;i++){const ph=t*1.2+i*6.283/n,dir=i%2?1:-1;let px=0,py=0;
    for(let j=0;j<=SG;j++){const u=j/SG,a=ph+dir*u*4.4,r=(14+u*30)*k,x=Math.cos(a)*r,y=-42+Math.sin(a)*r*.6-u*16*k;
      if(j){c.strokeStyle=hexA(E.c,.55*(1-u*.6));c.lineWidth=(9-u*7)*k;c.beginPath();c.moveTo(px,py);c.lineTo(x,y);c.stroke();c.strokeStyle=hexA(E.l,.85*(1-u));c.lineWidth=(3-u*2.2)*k;c.stroke()}px=x;py=y}}
  c.restore()}
/* Stufen 8–10: Sternform, Himmelsform, Ewige Form */
const RBW=['#ff5a5a','#ffb44a','#fff04a','#6aff7a','#4ad8ff','#8a6aff','#ff6ae0'];
function highBack(c,h,E,t){const r=h.r;if(r>=10)return;   /* ab Stufe 10 zeichnet tierfx.js (satte Farben, eigene Formen) */
  c.save();c.globalCompositeOperation='lighter';
  // Sternbild hinter dem Helden
  c.save();c.translate(0,-52);c.rotate(t*.18);const n=r>=10?7:r>=9?6:5,R0=40;const pts=[];for(let i=0;i<n;i++){const a=i/n*6.283,rr=R0+(i%2?6:-4);pts.push([Math.cos(a)*rr,Math.sin(a)*rr])}
  c.strokeStyle=r>=10?'#ffffff':r>=9?'#ffb0c0':'#ffd28a';c.globalAlpha=.45;c.lineWidth=1;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.stroke();
  for(let i=0;i<n;i++){const p=pts[i],tw=.6+.4*Math.sin(t*4+i*1.7);c.globalAlpha=tw;c.fillStyle=r>=10?RBW[i%7]:'#fff';ell(c,p[0],p[1],2.2,2.2);c.globalAlpha=tw*.5;ell(c,p[0],p[1],4.5,4.5)}c.restore();
  if(r>=9){// Lichtflügel
    const fl=Math.sin(t*2)*.06;for(const sd of[-1,1]){c.save();c.translate(sd*6,-44);c.scale(sd,1);c.rotate(fl-.15);
      for(let i=0;i<5;i++){const len=72-i*8,a=-1.05+i*.32;c.save();c.rotate(a);c.globalAlpha=.55;c.fillStyle=lg(c,0,0,len*1.1,0,[r>=10?'#ffffff':'#fff0f4',r>=10?RBW[(i*2)%7]:'#ff8aa8','#ffffff00']);EP(c,len/2+6,0,len/2,5.5);c.fill();c.restore()}c.restore()}}
  if(r>=10){// Regenbogen-Ring
    c.save();c.translate(0,-50);c.rotate(-t*.6);for(let i=0;i<7;i++){c.strokeStyle=RBW[i];c.globalAlpha=.55;c.lineWidth=2;c.beginPath();c.arc(0,0,48,i/7*6.283,(i+1)/7*6.283);c.stroke()}
    for(let i=0;i<14;i++){const a=i/14*6.283+t*.8;c.globalAlpha=.7+.3*Math.sin(t*5+i);c.fillStyle=RBW[i%7];ell(c,Math.cos(a)*52,Math.sin(a)*52,1.6,1.6)}c.restore()}
  c.restore()}
function highFront(c,h,E,t){const r=h.r;if(r>=10)return;c.save();c.globalCompositeOperation='lighter';
  const cols=r>=10?RBW:r>=9?['#ffffff','#ff9ab4','#ffd0dc']:['#ffffff','#ffc56a','#ffe9b0'],n=r>=10?16:r>=9?12:9;
  for(let i=0;i<n;i++){const k=(t*.35+i/n)%1,a=i*2.4+t*.7,x=Math.cos(a)*(22+8*Math.sin(i))*(1-k*.3),y=-20-k*85;c.globalAlpha=(1-k)*.9;c.fillStyle=cols[i%cols.length];
    c.save();c.translate(x,y);c.rotate(t*2+i);poly(c,[[0,-2.6],[.8,-.8],[2.6,0],[.8,.8],[0,2.6],[-.8,.8],[-2.6,0],[-.8,-.8]]);c.fill();c.restore()}
  if(r>=10){const p=.5+.5*Math.sin(t*2.4);c.globalAlpha=.12+.08*p;const g=c.createRadialGradient(0,-45,6,0,-45,64);g.addColorStop(0,'#ffffff00');g.addColorStop(.45,'#ffffff00');g.addColorStop(.72,RBW[Math.floor(t*2)%7]+'88');g.addColorStop(1,'#ffffff00');c.fillStyle=g;ell(c,0,-45,60,66)}
  c.restore()}
/* Stufen 10–14 (Flügel, Aufbauten, Siegel, Begleiter) stehen in tierfx.js */
const ZOD='♈♉♊♋♌♍♎♏♐♑♒♓';
/* Heldenpracht: Element-Flügel, Magiekreis, Element-Kulisse */
const WCOLS={glut:['#fff6c0','#ffb02a','#ff4a12','#a01a08'],flut:['#ffffff','#bfeaff','#5ab4ff','#1a4aaf'],hain:['#f4ffd8','#9af07a','#3ac05a','#0e6a3a'],
  sturm:['#ffffff','#ffeb8a','#e8b030','#8a5a10'],licht:['#ffffff','#fff8e0','#ffe08a','#c09030'],schatten:['#f0e0ff','#a07aff','#4a2aa0','#120a3a'],
  frost:['#ffffff','#d8f4ff','#7fd8ff','#1d5f8a'],erde:['#fff3d0','#e8b86a','#b8742a','#5a3414'],
  zeit:['#f0fff8','#9af5e0','#26d9c0','#0b5a4e'],aether:['#fff0fb','#ffb0ee','#ff5fc8','#6a1a78'],seuche:['#f4ffd0','#cfe86a','#a8d02a','#46560c']};
const hrand=(id,k)=>((Math.sin((id+11)*12.9898+k*78.233)*43758.5453)%1+1)%1;
const WSPR=new Map();
function elemWings(c,h,E,t,sz){const el=h.el,C=WCOLS[el]||WCOLS.licht,id=Math.abs(h.id|0),lowQ=typeof GQ!=='undefined'&&GQ>=1;
  const n=Math.round((lowQ?4:5)+sz*3+hrand(id,1)*2),len=60+hrand(id,2)*10,spread=1.25+hrand(id,3)*.45,lift=.12+hrand(id,4)*.2,curve=(hrand(id,5)-.5)*.5,flap=Math.sin(t*(1.6+hrand(id,6)*.6))*.08;
  const WK=AURAK<1?.66:1,tr=c.getTransform(),q=Math.pow(2,Math.round(Math.log2(Math.max(.25,Math.hypot(tr.a,tr.b)*WK))*2)/2),wkey=id+'|'+el+'|'+sz+'|'+n+'|'+q+'|'+(lowQ?1:0);
  let wcv=WSPR.get(wkey);if(!wcv){if(WSPR.size>60)WSPR.clear();const W0=len+24,H0=len*1.9+24;wcv=document.createElement('canvas');wcv.width=Math.ceil(W0*q);wcv.height=Math.ceil(H0*q);const g0=wcv.getContext('2d');g0.scale(q,q);g0.translate(12,len+12);
    (c=>{const t=0;
    for(let L=(sz>=1&&!lowQ?1:0);L>=0;L--){const k=L?.72:1,GL=len*k,G4=lg(c,0,0,GL,0,el==='schatten'?[C[3],C[2],C[1]]:[C[3],C[2],C[1],C[0]]),G3=el==='hain'?lg(c,0,0,GL,0,[C[2],C[1],C[0]+'00']):G4;
      for(let i=n-1;i>=0;i--){const a=-1.05+i*spread/n+curve*(i/n),fl=len*k*(1-i*.42/n)*(.92+.08*Math.sin(t*3+i));c.save();c.rotate(a);
        const w=(el==='hain'?10:el==='flut'||el==='frost'?5:7)*(.8+sz*.25)*k;c.globalAlpha=(el==='hain'?.55:el==='schatten'?.85:.8)*(L?.6:1);
        if(el==='flut'||el==='frost'){// Eiskristall-Federn
          poly(c,[[4,0],[fl*.55,-w],[fl,0],[fl*.55,w*.6]]);c.fillStyle=G4;c.fill();c.strokeStyle='#ffffffaa';c.lineWidth=.7;c.stroke()}
        else if(el==='hain'){// Feenblätter mit Adern
          c.beginPath();c.moveTo(4,0);c.quadraticCurveTo(fl*.5,-w*1.3,fl,0);c.quadraticCurveTo(fl*.5,w*1.3,4,0);c.fillStyle=G3;c.fill();
          c.strokeStyle=C[0];c.globalAlpha*=.8;c.lineWidth=.6;c.beginPath();c.moveTo(4,0);c.lineTo(fl*.9,0);for(let v=1;v<4;v++){c.moveTo(fl*v/4,0);c.lineTo(fl*v/4+6,-w*.6);c.moveTo(fl*v/4,0);c.lineTo(fl*v/4+6,w*.6)}c.stroke()}
        else if(EX.feather[el]){EX.feather[el](c,i,fl,w,G4,C,L,t,sz,id,lowQ)}
        else if(el==='glut'){// Phönix-Flammenfedern
          const fk=Math.sin(t*9+i*1.7)*3;c.beginPath();c.moveTo(4,0);c.quadraticCurveTo(fl*.45,-w*1.2,fl+fk,-2);c.quadraticCurveTo(fl*.7,w*.2,fl*.82+fk,w*.9);c.quadraticCurveTo(fl*.4,w*1.1,4,0);
          c.fillStyle=G4;c.fill();if(!lowQ&&i%2===0){c.globalCompositeOperation='lighter';c.globalAlpha*=.5;c.fillStyle=C[0];EP(c,fl*.55,0,fl*.3,w*.35);c.fill();c.globalCompositeOperation='source-over'}}
        else{// Federn (Sturm gold, Licht weiß, Schatten Galaxie)
          c.beginPath();c.moveTo(4,0);c.quadraticCurveTo(fl*.5,-w,fl,0);c.quadraticCurveTo(fl*.5,w,4,0);
          c.fillStyle=G4;c.fill();
          c.strokeStyle=el==='schatten'?'#c8b0ff':C[3];c.lineWidth=.7;c.stroke();c.strokeStyle=C[0];c.globalAlpha*=.6;c.beginPath();c.moveTo(6,0);c.lineTo(fl*.85,0);c.stroke();
          if(el==='schatten'){c.globalAlpha=.9;c.fillStyle='#fff';for(let s2=0;s2<3;s2++){const q=hrand(id+i,s2+7);ell(c,fl*(.3+q*.6),(hrand(id+i,s2+9)-.5)*w,.8,.8)}}}
        c.restore()}}
    })(g0);WSPR.set(wkey,wcv)}
  for(const sd of[-1,1]){c.save();c.translate(sd*7,-50);c.scale(sd*WK,WK);c.rotate(flap-lift+Math.sin(t*2.4+sd)*.015);c.drawImage(wcv,-12,-len-12,len+24,len*1.9+24);
    // Flügelbogen (goldener Knochen)
    if(sz>=1){c.strokeStyle=el==='schatten'?'#b89aff':'#ffe08a';c.globalAlpha=.85;c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.35,-len*.55,len*.55,-len*.42);c.stroke()}
    c.restore()}
  if(el==='sturm'&&!lowQ){c.save();c.globalCompositeOperation='lighter';for(const sd of[-1,1]){if(Math.sin(t*5+sd*2)>.3){c.strokeStyle='#fff6a0';c.lineWidth=1.3;c.globalAlpha=.9;c.beginPath();let x=sd*12,y=-60;c.moveTo(x,y);for(let k=0;k<5;k++){x+=sd*(8+hrand(id,k+20)*6);y+=(hrand(id+Math.floor(t*6),k)-.5)*16;c.lineTo(x,y)}c.stroke()}}c.restore()}}
function magicCircle(c,h,E,t,sz){const C=WCOLS[h.el]||WCOLS.licht;c.save();c.scale(1,.32);c.globalCompositeOperation='lighter';const R=32;
  const g=c.createRadialGradient(0,0,4,0,0,R);g.addColorStop(0,hexA(C[1],.35));g.addColorStop(1,hexA(C[2],0));c.fillStyle=g;ell(c,0,0,R,R);
  c.strokeStyle=C[1];c.lineWidth=2.4;c.globalAlpha=.75;c.beginPath();c.arc(0,0,R,0,7);c.stroke();c.lineWidth=1.2;c.beginPath();c.arc(0,0,R*.78,0,7);c.stroke();
  c.save();c.rotate(t*.6);c.globalAlpha=.9;c.fillStyle=C[0];{const NT=AURAK<1?6:12;for(let i=0;i<NT;i++){c.rotate(Math.PI*2/NT);c.fillRect(-1,-R*.9,2,4)}}c.restore();
  if(sz>=1){c.save();c.rotate(-t*.4);c.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI*2/6*2;i?c.lineTo(Math.cos(a)*R*.76,Math.sin(a)*R*.76):c.moveTo(Math.cos(a)*R*.76,Math.sin(a)*R*.76)}c.globalAlpha=.55;c.stroke();c.restore()}
  c.restore()}
function elemScene(c,h,E,t,sz){const el=h.el,C=WCOLS[el]||WCOLS.licht,id=Math.abs(h.id|0);c.save();if(AURAK<1){c.translate(0,-50);c.scale(.7,.7);c.translate(0,50)}
  if(EX.hscene[el]){EX.hscene[el](c,h,t,sz,C,id);c.restore();return}
  if(el==='schatten'){// Mond + Planeten
    const mx=-44-sz*6,my=-108-sz*6;c.fillStyle='#f4e8c8';EP(c,mx,my,7,7);c.fill();c.fillStyle='#1a1030';EP(c,mx+3.5,my-2,6,6);c.fill();
    for(let i=0;i<1+sz;i++){const a=t*.4+i*2.6,x=Math.cos(a)*(50+i*8),y=-60+Math.sin(a)*14;if(Math.sin(a)<-.3)continue;const R=3+i;c.fillStyle=lg(c,x-R,y-R,x+R,y+R,['#fff',['#c8a0ff','#ffd08a','#8ac8ff'][i%3],'#2a1a5a']);ell(c,x,y,R,R);c.strokeStyle='#e0d0ff';c.lineWidth=.7;c.beginPath();c.ellipse(x,y,R*2,R*.55,-.4,0,7);c.stroke()}}
  else if(el==='glut'){// Feuerwirbel an den Seiten
    c.globalCompositeOperation='lighter';for(const sd of[-1,1]){const bx=sd*(50+sz*6);for(let k=0;k<12;k++){const q=(t*.8+k/12)%1,y=-q*(46+sz*14),a=t*6+k*1.9,r=3+q*9,x=bx+Math.cos(a)*r,fs=(1-q)*5+2;c.globalAlpha=Math.sin(q*Math.PI)*.75;
      for(const [kk,col] of[[1,C[2]],[.55,C[1]]]){c.fillStyle=col;c.beginPath();c.moveTo(x-fs*kk,y);c.quadraticCurveTo(x,y-fs*2.4*kk,x+fs*kk,y);c.quadraticCurveTo(x,y+fs*.7*kk,x-fs*kk,y);c.fill()}}}}
  else if(el==='flut'){// Gischt + schwebende Schilde
    c.globalCompositeOperation='lighter';for(const sd of[-1,1]){c.strokeStyle=C[1];c.lineWidth=2.4;c.globalAlpha=.55;c.beginPath();c.moveTo(sd*20,0);c.quadraticCurveTo(sd*(46+sz*6),-10,sd*(40+sz*8),-34-sz*6+Math.sin(t*2)*3);c.stroke();
      for(let k=0;k<4;k++){const q=(t*.7+k/4+(sd>0?.5:0))%1;c.globalAlpha=1-q;c.fillStyle=C[0];ell(c,sd*(30+q*20),-10-q*30,1.5,1.5)}}
    if(sz>=1){c.globalCompositeOperation='source-over';for(const sd of[-1,1]){const x=sd*(54+sz*6),y=-66+Math.sin(t*1.5+sd)*4;c.save();c.translate(x,y);c.globalAlpha=.75;
      poly(c,[[0,-9],[7,-5],[7,4],[0,10],[-7,4],[-7,-5]]);c.fillStyle=lg(c,0,-9,0,10,['#e8f8ff','#5ab4ff','#1a4aaf']);c.fill();c.strokeStyle='#fff';c.lineWidth=.9;c.stroke();c.fillStyle='#fff';c.fillRect(-1,-5,2,10);c.fillRect(-4,-1,8,2);c.restore()}}}
  else if(el==='hain'){// Blüten + Ranken
    for(let k=0;k<4+sz*3;k++){const q=(t*.25+hrand(id,k))%1,x=(hrand(id,k+30)-.5)*110+Math.sin(t+k)*6,y=-120+q*120;c.globalAlpha=Math.sin(q*Math.PI)*.85;c.fillStyle=k%2?'#ffb8d8':'#ff8ac0';c.save();c.translate(x,y);c.rotate(t*2+k);EP(c,0,0,2.6,1.4);c.fill();c.restore()}
    c.globalAlpha=.8;c.strokeStyle=C[2];c.lineWidth=1.6;for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*16,2);for(let k=1;k<=6;k++){c.lineTo(sd*(16+k*6),-k*5+Math.sin(t*1.5+k)*3*sd)}c.stroke();c.fillStyle=C[1];ell(c,sd*40,-22,3,1.6)}}
  else if(el==='sturm'){// Blitzkugeln
    if(sz>=1)for(const sd of[-1,1]){const x=sd*(54+sz*6),y=-70+Math.sin(t*2+sd)*4;c.globalCompositeOperation='lighter';glow(c,x,y,12,'#ffe94a',.5);c.globalCompositeOperation='source-over';c.fillStyle=lg(c,x-7,y-7,x+7,y+7,['#fff6c0','#e8b030','#8a5a10']);ell(c,x,y,7,7);
      c.strokeStyle='#fff';c.lineWidth=1.2;c.beginPath();c.moveTo(x+1,y-5);c.lineTo(x-2,y);c.lineTo(x+2,y);c.lineTo(x-1,y+5);c.stroke()}}
  else if(el==='frost'){// Eiskristalle + Schneefall
    for(const sd of[-1,1]){const x=sd*(52+sz*6),y=-62+Math.sin(t*1.4+sd)*5;c.globalCompositeOperation='lighter';glow(c,x,y,16,'#9ad8ff',.4);c.globalCompositeOperation='source-over';
      poly(c,[[x,y-12],[x+6,y-3],[x+4,y+9],[x,y+13],[x-4,y+9],[x-6,y-3]]);c.fillStyle=lg(c,x,y-12,x,y+13,['#ffffff','#8ad4ff','#2a78c0']);c.fill();c.strokeStyle='#e8f8ff';c.lineWidth=.9;c.stroke()}
    c.globalCompositeOperation='lighter';for(let k=0;k<10+sz*4;k++){const q=(t*.22+hrand(id,k))%1,x=(hrand(id,k+40)-.5)*120+Math.sin(t*1.6+k)*8,y=-130+q*136;c.globalAlpha=Math.sin(q*Math.PI)*.85;star4(c,x,y,1.8+hrand(id,k+60)*1.6,'#f4fcff')}}
  else if(el==='erde'){// schwebende Felsen + Staub
    for(const sd of[-1,1]){const x=sd*(52+sz*6),y=-58+Math.sin(t*1.2+sd*2)*5,s0=8+sz*2;c.save();c.translate(x,y);c.rotate(Math.sin(t+sd)*.15);poly(c,[[-s0,-s0*.2],[-s0*.5,-s0],[s0*.7,-s0*.8],[s0,s0*.2],[s0*.3,s0],[-s0*.6,s0*.7]]);c.fillStyle=lg(c,0,-s0,0,s0,['#f3d9a6','#b8742a','#5a3414']);c.fill();c.strokeStyle='#2a160a';c.lineWidth=1;c.stroke();
      c.strokeStyle='#ffe9a8';c.globalAlpha=.7;c.beginPath();c.moveTo(-s0*.4,-s0*.6);c.lineTo(s0*.3,-s0*.5);c.stroke();c.restore()}
    for(let k=0;k<6+sz*3;k++){const q=(t*.3+hrand(id,k))%1,x=(hrand(id,k+30)-.5)*120,y=-q*50;c.globalAlpha=Math.sin(q*Math.PI)*.6;c.fillStyle='#d8b078';ell(c,x,y,2.4,1.5)}}
  else{// Licht: Lichtstrahlen
    c.globalCompositeOperation='lighter';c.save();c.translate(0,-56);c.rotate(t*.15);for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.globalAlpha=.1;c.fillStyle=lg(c,0,0,0,-80,['#fff6d0','#ffe08a00']);poly(c,[[-2,0],[2,0],[9,-80],[-9,-80]]);c.fill()}c.restore()}
  c.restore()}
/* Evolutions-Pfade (ab 10★) */
function pathFx(c,h,t,front){const p=h.path;c.save();if(artOn()){const k=AURAK<1?1.25:1.6;c.translate(0,-62);c.scale(k,k);c.translate(0,62)}
  if(p==='licht'){// Aurora-Seraph: Polarlicht-Bänder + Strahlenkranz
    if(!front){c.globalCompositeOperation='lighter';for(let j=0;j<4;j++){c.beginPath();for(let i=0;i<=20;i++){const x=-80+i*8,y=-70-j*14+Math.sin(i*.5+t*1.6+j)*8-Math.abs(x)*.25;i?c.lineTo(x,y):c.moveTo(x,y)}c.strokeStyle=['#8affd0','#8ad8ff','#d8a0ff','#fff6a0'][j];c.globalAlpha=.35;c.lineWidth=5;c.stroke()}
      c.translate(0,-64);c.rotate(t*.2);for(let i=0;i<16;i++){c.rotate(Math.PI/8);c.globalAlpha=.25;c.fillStyle='#fff6d0';poly(c,[[-1.5,-38],[1.5,-38],[0,-62]]);c.fill()}}
    else{c.globalCompositeOperation='lighter';for(let i=0;i<6;i++){const q=(t*.4+i/6)%1,x=Math.sin(i*2.3+t)*40,y=-q*120;c.globalAlpha=Math.sin(q*Math.PI)*.8;star4(c,x,y,2.5,'#fff')}}}
  else if(p==='chaos'){// Leeren-Herrscher: Leerenranken + schwarze Flammen
    if(!front){for(let j=0;j<6;j++){const sd=j%2?1:-1,ph=t*1.4+j;c.strokeStyle=j%3?'#2a0a4a':'#7a2aff';c.globalAlpha=.75;c.lineWidth=4-j*.4;c.beginPath();c.moveTo(sd*10,-20);
        c.bezierCurveTo(sd*(40+j*6),-30+Math.sin(ph)*14,sd*(30+j*8),-80+Math.cos(ph)*12,sd*(58+j*5),-100-j*6+Math.sin(ph*1.3)*10);c.stroke()}
      const g=c.createRadialGradient(0,-50,6,0,-50,64);g.addColorStop(0,'#00000000');g.addColorStop(.6,'#3a0a6a55');g.addColorStop(1,'#00000000');c.fillStyle=g;ell(c,0,-50,64,70)}
    else{for(let j=0;j<4;j++){const sd=j%2?1:-1,ph=t*1.2+j*1.7;c.strokeStyle=j%2?'#1a0030':'#8a3aff';c.globalAlpha=.55;c.lineWidth=3;c.beginPath();c.moveTo(sd*14,0);c.bezierCurveTo(sd*(36+j*5),-6+Math.sin(ph)*6,sd*(44+j*4),-34+Math.cos(ph)*8,sd*(52+j*6),-58+Math.sin(ph*1.4)*8);c.stroke()}
      for(let i=0;i<8;i++){const q=(t*.7+i/8)%1,x=(i%2?1:-1)*(14+i*4)+Math.sin(t*3+i)*3,y=-q*70;c.globalAlpha=(1-q)*.7;c.fillStyle=i%3?'#1a0030':'#9a4aff';c.beginPath();c.moveTo(x-3,y);c.quadraticCurveTo(x,y-9,x+3,y);c.quadraticCurveTo(x,y+3,x-3,y);c.fill()}}}
  else if(p==='elem'){// Welten-Kaiser: vier kreisende Element-Kugeln
    const cols=[['#fff2a0','#ff5a1a'],['#e4f8ff','#2a7aff'],['#f0ffc8','#2ab04a'],['#ffffff','#e8c020']];
    for(let i=0;i<4;i++){const a=t*.9+i*1.5708,x=Math.cos(a)*54,y=-56+Math.sin(a)*18,behind=Math.sin(a)<0;if(behind===!!front)continue;
      c.globalCompositeOperation='lighter';glow(c,x,y,14,cols[i][1],.55);c.globalCompositeOperation='source-over';c.fillStyle=lg(c,x-6,y-6,x+6,y+6,[cols[i][0],cols[i][1]]);ell(c,x,y,6,6)}
    if(!front){c.strokeStyle='#ffffff55';c.lineWidth=1;c.beginPath();c.ellipse(0,-56,54,18,0,0,7);c.stroke()}}
  else if(p==='zeit'){// Astral-Chronist: Uhrenringe mit Zeigern
    if(!front){c.translate(0,-64);c.strokeStyle='#ffe9a8';c.globalAlpha=.75;c.lineWidth=1.6;c.beginPath();c.arc(0,0,52,0,7);c.stroke();c.lineWidth=1;c.beginPath();c.arc(0,0,44,0,7);c.stroke();
      c.fillStyle='#fff6d0';c.font='bold 7px serif';c.textAlign='center';c.textBaseline='middle';const RN=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
      for(let i=0;i<12;i++){const a=i/12*6.283-Math.PI/2;c.fillText(RN[i],Math.cos(a)*48,Math.sin(a)*48)}
      c.lineCap='round';c.strokeStyle='#ffe08a';c.lineWidth=2.4;c.save();c.rotate(t*.3);c.beginPath();c.moveTo(0,0);c.lineTo(0,-30);c.stroke();c.restore();c.lineWidth=1.4;c.save();c.rotate(t*2.2);c.beginPath();c.moveTo(0,0);c.lineTo(0,-40);c.stroke();c.restore()}
    else{c.globalCompositeOperation='lighter';for(const sd of[-1,1]){c.save();c.translate(sd*60,-90);c.rotate(sd*t*.8);c.strokeStyle='#ffe9a8';c.globalAlpha=.7;c.lineWidth=1.3;for(let i=0;i<8;i++){c.rotate(Math.PI/4);c.strokeRect(-1,-8,2,3)}c.beginPath();c.arc(0,0,5,0,7);c.stroke();c.restore()}}}
  c.restore()}
function heroBack(c,h,E,t){const sz=h.r>=7?2:h.r>=5?1:0,ghost=c.globalAlpha<.35,gq=typeof GQ!=='undefined'?GQ:0;if(ghost)return;if(h.path)pathFx(c,h,t,0);/* ab 0.21 B: Stufe 8+ ohne Seitenszenen, Lichtflügel und Element-Fächer (neue Flügel in wingfx.js) */if(h.r>=3&&h.r<10)magicCircle(c,h,E,t,sz);if(h.r>=5&&h.r<8&&gq<1&&AURAK>=1)elemScene(c,h,E,t,sz);if(h.r>=4&&h.r<8&&!(artOn()&&h.el!=='glut'))elemWings(c,h,E,t,h.r>=7?2:h.r>=5?1:0);if(h.r>=5&&h.r<10)ribbons(c,E,t,(h.r>=7?1.2:1)*AURAK,3);if(h.r>=4&&h.r<10)drawAura(c,h.el,t,(h.r>=7?1.2:h.r>=5?1:.8)*AURAK);
  if(h.r>=6&&h.r<10){c.save();c.translate(0,-50);c.rotate(t*.5);c.strokeStyle=E.c;c.globalAlpha=.55;c.lineWidth=1.3;c.beginPath();c.arc(0,0,30,0,7);c.stroke();
    c.globalAlpha=.35;c.beginPath();c.arc(0,0,25,0,7);c.stroke();c.globalAlpha=.8;for(let i=0;i<8;i++){c.rotate(Math.PI/4);poly(c,[[0,-31.5],[2,-27.5],[0,-23.5],[-2,-27.5]]);c.fillStyle=E.l;c.fill()}c.restore()}}
const FLC={kosmos:['#ffffff','#b48cff','#3a2aff'],heilig:['#ffffff','#fff1a8','#e8b030'],prisma:['#ffffff','#9affff','#ff8aff'],omni:['#ffffff','#ffe9a8','#ffc0e8'],glut:['#fff2a0','#ff8a2a','#ff3d1a'],flut:['#e4f8ff','#4ab4ff','#1a5adf'],hain:['#f0ffc8','#7cf06a','#1f9a4a'],sturm:['#ffffff','#ffe94a','#b48cff'],licht:['#ffffff','#fff1a8','#ffc94a'],schatten:['#f4d0ff','#b05aff','#4a0a8a'],frost:['#ffffff','#bfeaff','#4ab4ff'],erde:['#fff0c0','#e0a050','#8a5020'],zeit:['#f0fff8','#5ee8d0','#0e8a78'],aether:['#fff0fb','#ff8ae0','#a0189a'],seuche:['#f4ffc0','#b8e03a','#4a7a0c']};
function elemFlame(c,P,el,t,ev,seed){const C=FLC[el]||FLC.glut,dx=Math.sin(P.ang),dy=-Math.cos(P.ang),blade=P.len>0,u0=blade?(['stab','speer','hammer','axt','sense'].includes(P.w)?.78:.28):0,n=blade?(ev>=2?12:7):6,amp=ev>=2?1:.72;
  c.save();c.globalCompositeOperation=el==='schatten'?'source-over':'lighter';
  if(el==='sturm'){for(let j=0;j<(ev>=2?3:2);j++){c.strokeStyle=j?C[2]:C[0];c.lineWidth=j?1:1.6;c.globalAlpha=.55+.45*Math.sin(t*23+j*5);c.beginPath();
      for(let i=0;i<=8;i++){const u=u0+(1-u0)*i/8,al=u*P.len,off=(Math.sin(t*40+i*3.7+j*9+seed)*4+(i%2?3:-3))*amp,x=P.x+dx*al-dy*off,y=P.y+dy*al+dx*off;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}
  if(blade){const pw=(P.len/50)*(ev>=2?7:5)*(.9+.1*Math.sin(t*6)),x0=P.x+dx*P.len*u0,y0=P.y+dy*P.len*u0,x1=P.x+dx*P.len*1.08,y1=P.y+dy*P.len*1.08;
    c.globalAlpha=el==='schatten'?.35:.42;c.fillStyle=lg(c,x0,y0,x1,y1,[hexA(C[2],0),C[1],C[0]]);c.beginPath();c.moveTo(x0-dy*pw*.4,y0+dx*pw*.4);
    c.quadraticCurveTo(x0+dx*P.len*.4-dy*pw*1.3,y0+dy*P.len*.4+dx*pw*1.3,x1,y1);c.quadraticCurveTo(x0+dx*P.len*.4+dy*pw*1.3,y0+dy*P.len*.4-dx*pw*1.3,x0+dy*pw*.4,y0-dx*pw*.4);c.closePath();c.fill()}
  for(let i=0;i<n;i++){const u=blade?u0+(1-u0)*((i+.5)/n):1,al=u*P.len,side=(i%2?1:-1)*(P.len/50)*4.5,bx=P.x+dx*al+(blade?-dy*side:Math.cos(i*1.26+t)*12),by=P.y+dy*al+(blade?dx*side:Math.sin(i*1.26+t)*6-8);
    const fl=.6+.4*Math.sin(t*(9+i%3*2)+i*2.1+seed),hgt=(blade?(11+9*Math.sin(u*Math.PI)):12)*fl*amp*(el==='schatten'?1.25:1.6),wid=(blade?4.6:3.6)*amp*(.8+.3*fl);
    const lean=Math.sin(t*3+i)*2;c.globalAlpha=el==='schatten'?.45:.75;
    for(const [k,col] of[[1,C[2]],[.7,C[1]],[.38,C[0]]]){c.fillStyle=col;c.beginPath();c.moveTo(bx-wid*k,by);c.quadraticCurveTo(bx-wid*k*.9,by-hgt*k*.5,bx+lean,by-hgt*k);c.quadraticCurveTo(bx+wid*k*.9,by-hgt*k*.5,bx+wid*k,by);c.quadraticCurveTo(bx,by+wid*k*.8,bx-wid*k,by);c.fill()}}
  c.restore()}
function weaponIdle(c,P,el,t,lv,seed){if(!P.len)return;const C=FLC[el]||FLC.glut,dx=Math.sin(P.ang),dy=-Math.cos(P.ang),L=P.len,pt=(u,o)=>[P.x+dx*u*L-dy*o,P.y+dy*u*L+dx*o],u0=['stab','speer','hammer','axt','sense'].includes(P.w)?.7:.18,bw=L/50*3.2;
  c.save();c.lineCap='round';c.lineJoin='round';
  /* Glanz, der über die Klinge läuft */
  {const q=((t*.45+seed*.13)%1.6);if(q<1){const u=u0+(1-u0)*q,[x,y]=pt(u,0);c.globalCompositeOperation='lighter';c.globalAlpha=Math.sin(q*Math.PI)*.8;c.strokeStyle='#ffffff';c.lineWidth=2.2;const[a1,b1]=pt(u-.04,-bw),[a2,b2]=pt(u+.04,bw);c.beginPath();c.moveTo(a1,b1);c.lineTo(a2,b2);c.stroke();glow(c,x,y,bw*3,C[0],.5)}}
  c.globalCompositeOperation='lighter';
  const th=P.th||'',rnd=(i,k)=>((Math.sin(i*12.9898+k*78.233)*43758.5453)%1+1)%1,tip=pt(1,0);
  const rise=(n,fn)=>{for(let i=0;i<n;i++){const q=(t*(.35+rnd(i,1)*.3)+rnd(i,2))%1;fn(i,q)}};
  if(th==='lava'){rise(5*lv,(i,q)=>{const[x,y]=pt(u0+(1-u0)*rnd(i,3),(rnd(i,4)-.5)*bw*2);c.globalAlpha=1-q;c.fillStyle=q<.4?'#ffe08a':'#ff5a1a';c.fillRect(x+Math.sin(t*3+i)*3-1,y-q*24-1,2,2)});
    const pu=.5+.5*Math.sin(t*4+seed);for(let k=0;k<3;k++){const[x,y]=pt(.35+k*.25,0);glow(c,x,y,bw*2.6*(.7+.3*pu),'#ff6a1a',.35)}}
  else if(th==='snow'){rise(6*lv,(i,q)=>{const a=t*.8+i*1.05,r=bw*(2.5+rnd(i,5)*2),[x,y]=pt(u0+(1-u0)*((i*.18+q*.3)%1),Math.cos(a)*r);c.globalAlpha=.8*Math.sin(q*Math.PI);c.fillStyle='#d8e4f0';c.fillRect(x-1.5,y-1.5,3,3)})}
  else if(th==='crystal'){c.strokeStyle='#d8a8ff';c.lineWidth=1.1;c.globalAlpha=.6+.4*Math.sin(t*17);c.beginPath();for(let i=0;i<=10;i++){const u=u0+(1-u0)*i/10,[x,y]=pt(u,(i%2?1:-1)*bw*(1.3+Math.sin(t*30+i)*.5));i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
    rise(3*lv,(i,q)=>{const[x,y]=pt(.3+.7*rnd(i,6),(rnd(i,7)-.5)*bw*3);c.globalAlpha=Math.sin(q*Math.PI);star4(c,x,y,1+2.5*Math.sin(q*Math.PI),'#fff')})}
  else if(th==='aqua'){rise(5*lv,(i,q)=>{const[x,y]=pt(u0+(1-u0)*rnd(i,8)*.8,(rnd(i,9)-.5)*bw*2.4);c.globalAlpha=(1-q)*.9;c.strokeStyle='#bfe2ff';c.lineWidth=.9;c.beginPath();c.arc(x+Math.sin(t*4+i)*2,y-q*28,1.2+q*2.2,0,7);c.stroke()})}
  else if(th==='ghost'){c.globalCompositeOperation='lighter';rise(4*lv,(i,q)=>{const[x,y]=pt(.35+.65*rnd(i,10),(rnd(i,11)-.5)*bw*2);c.globalAlpha=(1-q)*.6;c.strokeStyle='#7af0ff';c.lineWidth=1.3;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+6,y-q*10,x-6,y-q*18,x+Math.sin(t*2+i)*5,y-q*30-6);c.stroke()})}
  else if(th==='leaf'){rise(5*lv,(i,q)=>{const a=t*1.3+i*2,[x,y]=pt(.75+.3*rnd(i,12),0);c.globalAlpha=.5+.5*Math.sin(t*6+i*3);c.fillStyle='#c8ff8a';const fx=x+Math.cos(a)*bw*4,fy=y-6-q*14+Math.sin(a*1.3)*bw*2;glow(c,fx,fy,4,'#8dff6a',.6);c.fillRect(fx-1,fy-1,2,2)})}
  else if(th==='floral'){c.globalCompositeOperation='source-over';rise(4*lv,(i,q)=>{const[x,y]=pt(.3+.7*rnd(i,13),0);const px=x+q*22+Math.sin(t*2+i)*4,py=y+q*16;c.globalAlpha=1-q;c.fillStyle=i%2?'#ff4a5a':'#ff9a8a';c.save();c.translate(px,py);c.rotate(t*2+i);ell(c,0,0,2.6,1.4);c.restore()})}
  else if(th==='insect'){for(let i=0;i<3*lv;i++){const a=t*(4+i)+i*2,[x,y]=pt(.6+.2*rnd(i,14),0),bx=x+Math.cos(a)*bw*3.5,by=y-4+Math.sin(a*1.7)*bw*2;c.globalAlpha=.9;c.fillStyle='#e8ff8a';c.fillRect(bx-1,by-1,2,2);c.globalAlpha=.35;c.fillStyle='#fff';ell(c,bx-1.5,by-1.5,1.6,1);ell(c,bx+1.5,by-1.5,1.6,1)}}
  else if(th==='storm'){c.globalCompositeOperation='source-over';for(let i=0;i<4;i++){const a=t*.6+i*1.6;c.globalAlpha=.32;c.fillStyle='#5a6a6a';ell(c,tip[0]+Math.cos(a)*bw*2.2,tip[1]-6+Math.sin(a)*3,bw*2.4,bw*1.4)}
    if(Math.sin(t*5+seed*2)>.55){c.globalCompositeOperation='lighter';c.strokeStyle='#fff3a0';c.lineWidth=1.3;c.globalAlpha=1;let[x,y]=pt(.3,0);c.beginPath();c.moveTo(tip[0],tip[1]-8);for(let k=1;k<=5;k++){const[a2,b2]=pt(1-k*.14,(k%2?1:-1)*bw*2.4);c.lineTo(a2,b2)}c.stroke()}}
  else if(th==='music'){c.globalCompositeOperation='source-over';rise(3*lv,(i,q)=>{const[x,y]=pt(.6+.4*rnd(i,15),0);c.globalAlpha=1-q;c.fillStyle='#3a5ad8';c.font='bold '+(7+3*rnd(i,16)|0)+'px serif';c.fillText(i%2?'♪':'♫',x+8+Math.sin(t*2+i)*6,y-q*26)})}
  else if(th==='ornate'){rise(4*lv,(i,q)=>{const[x,y]=pt(.25+.7*((i*.23)%1),0);c.globalAlpha=Math.sin(q*Math.PI);star4(c,x+(i%2?1:-1)*bw*.2,y,1+2*Math.sin(q*Math.PI),'#bfefff')})}
  else if(th==='delicate'){c.strokeStyle='#c88aff';c.lineWidth=1.4*lv;c.globalAlpha=.7;c.beginPath();for(let i=0;i<=24;i++){const u=u0+(1-u0)*(i/24)*1.1,o=Math.sin(u*12-t*4)*bw*2.4;const[x,y]=pt(u,o);(i?c.lineTo(x,y):c.moveTo(x,y))}c.stroke()}
  else if(th==='shadow'){c.globalCompositeOperation='source-over';rise(5*lv,(i,q)=>{const[x,y]=pt(u0+(1-u0)*rnd(i,17),(rnd(i,18)-.5)*bw*3);c.globalAlpha=(1-q)*.55;c.fillStyle=i%3?'#05060c':'#1a2aff';ell(c,x+Math.sin(t+i)*3,y-q*14,2.5+q*4,2+q*3.5)})}
  else if(th==='cosmic'){c.globalCompositeOperation='source-over';const[mx,my]=pt(.6,0);c.globalAlpha=.4;c.fillStyle='#05050f';for(let k=0;k<5;k++){const a=k*1.3+t*.3;ell(c,mx+Math.cos(a)*bw*2.2,my+Math.sin(a)*bw*4,bw*2.4,bw*3)}
    c.globalCompositeOperation='lighter';for(let i=0;i<6*lv;i++){const[x,y]=pt(.2+.85*rnd(i,19),(rnd(i,20)-.5)*bw*8);const tw=.5+.5*Math.sin(t*(3+i%4)+i);c.globalAlpha=tw;star4(c,x,y,.8+tw*1.8,i%2?'#8ab4ff':'#fff')}}
  else if(th==='bone'){c.globalCompositeOperation='source-over';rise(3*lv,(i,q)=>{const[x,y]=pt(.8+.2*rnd(i,21),0);c.globalAlpha=(1-q)*.55;c.strokeStyle='#a85a6a';c.lineWidth=1.4;c.beginPath();c.arc(x+Math.sin(t+i)*5,y-q*24,2+q*4,0,7);c.stroke()})}
  else if(th==='vampire'){c.globalCompositeOperation='source-over';rise(3*lv,(i,q)=>{const[x,y]=pt(.7+.3*rnd(i,22),0),bx=x+6+q*14+Math.sin(t*5+i)*3,by=y-q*22,fl=Math.sin(t*20+i)*1.5;c.globalAlpha=1-q;c.strokeStyle=i%2?'#c81a2a':'#1a0a12';c.lineWidth=1.3;c.beginPath();c.moveTo(bx-3,by-fl);c.lineTo(bx,by+1);c.lineTo(bx+3,by-fl);c.stroke()})}
  c.restore()}
/* Schwebender Edelstein mit Leuchten, einmal pro Farbe vorgerechnet (statt Schatten-Weichzeichner pro Bild) */
const GEMS=new Map();
function gemSpr(col){let cv=GEMS.get(col);if(cv)return cv;if(GEMS.size>80)GEMS.clear();cv=document.createElement('canvas');cv.width=cv.height=96;const g=cv.getContext('2d');g.scale(3,3);g.translate(16,16);
  g.save();g.shadowColor=col;g.shadowBlur=8;poly(g,[[0,-5],[2.2,0],[0,5],[-2.2,0]]);F(g,lg(g,0,-5,0,5,['#ffffff',col,shade(col,-.4)]),.5);g.restore();GEMS.set(col,cv);return cv}
function weaponFx(c,h,E,t){const ev=Math.min(2,h.ev||0),P=WPOS.get(h.id+'|'+h.r);if(!P)return;const br=Math.min(5,(HEROES[h.id]||h).r),low=typeof GQ!=='undefined'&&GQ>=2;
  if(br>=3&&!low)weaponIdle(c,P,h.el,t,ev>=1?1.6:br>=5?1.3:1,h.id%7);
  if(br>=5&&!low){const D=wdna(h),dx=Math.sin(P.ang),dy=-Math.cos(P.ang),L=P.len||20;c.save();
    for(let i=0;i<3;i++){const a=t*1.6+i*2.094,u=.45+.22*i,o=Math.cos(a)*(L/50*9+6),x=P.x+dx*u*L-dy*o,y=P.y+dy*u*L+dx*o+(P.len?0:-12),sc=.75+.25*Math.sin(a);
      c.globalAlpha=Math.sin(a)>-.3?1:.5;c.save();c.translate(x,y);c.rotate(P.ang+Math.sin(t*2+i)*.3);c.scale(sc,sc);c.drawImage(gemSpr(D.acc),-16,-16,32,32);c.restore()}
    c.restore()}
  if(h.r>=10&&typeof TFX!=='undefined'){TFX.weapon(c,h,t,P);return}   /* Stufe 10+: eigener Waffen-Saum (tierfx.js) statt Waffenglühen */
  if(!ev)return;if(!(typeof GQ!=='undefined'&&GQ>=2))elemFlame(c,P,h.r>=11?['kosmos','heilig','prisma','omni'][Math.min(3,h.r-11)]:h.el,t,ev,h.id%7);c.save();c.globalCompositeOperation='lighter';
  const dx=Math.sin(P.ang),dy=-Math.cos(P.ang),n=ev>=2?7:3;
  for(let i=0;i<n;i++){const u=((t*.5+i/n)%1),along=P.len?(.25+.75*u)*P.len:0,orb=P.len?Math.sin(t*3+i*2.4)*5:14,x=P.x+dx*along-dy*orb+(P.len?0:Math.cos(t*2+i*2)*14),y=P.y+dy*along+dx*orb+(P.len?0:Math.sin(t*2+i*2)*14-10);
    star4(c,x,y,(1.2+1.6*Math.sin(u*Math.PI))*(ev>=2?1.4:1),i%2&&ev>=2?'#fff1a8':E.l)}
  if(P.len){const tx=P.x+dx*P.len,ty=P.y+dy*P.len,pu=.5+.5*Math.sin(t*5);glow(c,tx,ty,(ev>=2?16:9)*(.8+.3*pu),ev>=2?'#fff1a8':E.c,ev>=2?.55:.35);
    if(ev>=2)for(let i=0;i<4;i++){const q=(t*.8+i*.25)%1;c.globalAlpha=1-q;c.fillStyle=E.c;ell(c,tx+Math.sin(i*7+t*3)*6,ty-q*22,1.8*(1-q)+.5,1.8*(1-q)+.5)}}
  c.restore()}

/* zwischengespeicherte Sprites (statt Farbverlaeufe in jedem Bild neu aufzubauen) */
const PLC=new Map(),GLC=new Map();
function plateSpr(E,D,shd){const k=E.c+'|'+D.c1+'|'+(shd?1:0);let cv=PLC.get(k);if(cv)return cv;const S=2;cv=document.createElement('canvas');cv.width=cv.height=44*S;const g=cv.getContext('2d');g.scale(S,S);g.translate(22,22);g.lineJoin='round';g.lineCap='round';
  poly(g,[[-9,-4],[-5,-8],[5,-8],[9,-4],[9,4],[5,8],[-5,8],[-9,4]]);if(shd){g.shadowColor=E.c;g.shadowBlur=10}F(g,lg(g,-9,-8,9,8,GOLD),1);g.shadowBlur=0;
  poly(g,[[-6.5,-3],[-3.5,-5.5],[3.5,-5.5],[6.5,-3],[6.5,3],[3.5,5.5],[-3.5,5.5],[-6.5,3]]);F(g,lg(g,-6,-6,6,6,[E.l,D.c1,shade(D.c1,-.4)]),.7);
  g.strokeStyle='#ffffffaa';g.lineWidth=1;g.beginPath();g.moveTo(-4,0);g.lineTo(4,0);g.moveTo(0,-3.5);g.lineTo(0,3.5);g.stroke();if(PLC.size>200)PLC.clear();PLC.set(k,cv);return cv}
function glowSpr(col){let cv=GLC.get(col);if(cv)return cv;const S=2;cv=document.createElement('canvas');cv.width=92*S;cv.height=104*S;const g=cv.getContext('2d');g.scale(S,S);
  const q=g.createRadialGradient(46,52,4,46,52,46);q.addColorStop(0,col+'55');q.addColorStop(1,col+'00');g.fillStyle=q;g.beginPath();g.ellipse(46,52,46,52,0,0,7);g.fill();GLC.set(col,cv);return cv}
function heroFront(c,h,E,t){const L=h.look;weaponFx(c,h,E,t);if(h.path&&c.globalAlpha>=.35)pathFx(c,h,t,1);
  if(h.r>=3)for(let i=0;i<3;i++){const a=t*1.5+i*2.1,k=(Math.sin(t*4+i*2)+1)/2;star4(c,Math.cos(a)*24,-44+Math.sin(a)*28,1.5+k*2.5*Math.min(4,h.r-2)/3,'#fff')}
  /* ab 0.21 B: keine schwebenden Platten mehr neben dem Helden (Nebenkästchen), keine Vorderschicht ab 8 */
  if(h.r>=7&&h.r<10){c.save();c.globalCompositeOperation='lighter';c.drawImage(glowSpr(E.c),-46,-94,92,104);for(let i=0,NP=AURAK<1?5:9;i<NP;i++){const k=((t*.45+i/NP)%1),px=Math.sin(i*2.3+t)*18;c.globalAlpha=1-k;c.fillStyle=i%2?E.l:'#fff';ell(c,px,-6-k*80,1.6,1.6)}c.restore()}}
/* Helden-Bilder (Illustrationen je Element, mit eigener Farbvariante pro Held) */
const HIMG={},HIMGB={},HVAR=new Map();let HIMG_OK=0;
/* Evolutions-Darstellung: wings = Flügel entfalten sich, grade = Rüstung wird kräftiger/heller, rim = Leuchtkontur, shine = Glanz läuft über die Rüstung */
const EVO={wings:1,grade:1,rim:1,shine:1};
/* Die Illustrationen (12 Bilder, rund 5,5 MB entpackt) werden nur geladen, wenn die Heldengrafik „Illustration“ aktiv ist. */
let ART_LOADING=false;
function loadArt(){if(ART_LOADING)return;ART_LOADING=true;
  ['glut','flut','hain','sturm','licht','schatten'].forEach(el=>{const b=new Image();b.src='img/h_'+el+'_b.webp';HIMGB[el]=b;const i=new Image();i.onload=()=>{HIMG_OK++;if(HIMG_OK===6){HVAR.clear();if(typeof PCACHE!=='undefined')PCACHE.clear();if(typeof onArtReady==='function')onArtReady()}};i.src='img/h_'+el+'.webp';HIMG[el]=i});}

const ARTBASE={frost:'schatten',erde:'hain',zeit:'hain',aether:'schatten',seuche:'hain'},ARTTINT={zeit:(H,S,V)=>H>=70&&H<=175?[170+(H-70)*.1,S*.95,Math.min(1,V*1.08)]:[H,S,V],aether:(H,S,V)=>H>=225&&H<=335?[300+(H-280)*.35,S*.95,Math.min(1,V*1.08)]:[H,S,V],seuche:(H,S,V)=>H>=70&&H<=175?[62+(H-70)*.2,S*.9,V*.85]:[H,S,V],frost:(H,S,V)=>H>=225&&H<=335?[205+(H-280)*.22,S*.78,Math.min(1,V*1.12)]:[H,S,V],erde:(H,S,V)=>H>=70&&H<=175?[24+(H-70)*.14,S*.95,V*.88]:[H,S,V]},artEl=el=>ARTBASE[el]||el;
let ARTOFF=false;const hgMode=()=>{try{return save.opt.hg==null?0:save.opt.hg|0}catch(e){return 0}};const artOn=()=>!ARTOFF&&HIMG_OK===6&&hgMode()===1;
const ARTWAIT=()=>hgMode()===1&&HIMG_OK!==6;
function rgb2hsv(r,g,b){const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360}return[h,mx?d/mx:0,mx/255]}
function hsv2rgb(h,s,v){const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let r,g,b;if(h<60)[r,g,b]=[c,x,0];else if(h<120)[r,g,b]=[x,c,0];else if(h<180)[r,g,b]=[0,c,x];else if(h<240)[r,g,b]=[0,x,c];else if(h<300)[r,g,b]=[x,0,c];else[r,g,b]=[c,0,x];return[(r+m)*255,(g+m)*255,(b+m)*255]}
const GRADE=r=>EVO.grade?[[.55,.86],[.55,.86],[.7,.92],[.85,.97],[1,1],[1.12,1.04],[1.18,1.06],[1.25,1.08],[1.28,1.1],[1.3,1.12],[1.32,1.14],[1.34,1.15],[1.36,1.16],[1.38,1.17],[1.4,1.18]][Math.min(14,r)]:[1+(r>=7?.12:0),1+(r>=10?.08:0)];

/* Helden-Politur: Kontur, Kantenlicht, Farbgrading und Glanzlicht, einmal vorgerechnet und gespeichert */
const polLv=()=>{try{const v=save.opt.pol;return v==null?1:v|0}catch(e){return 1}};
function polish(src,el,lv,noOl){const w=src.width,h=src.height,o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d'),E=ELEM[el]||ELEM.licht,ow=Math.max(1,Math.round(h/132*(lv>1?.9:.55)));
  const cvs=()=>{const m=document.createElement('canvas');m.width=w;m.height=h;return m};
  const mask=col=>{const m=cvs(),x=m.getContext('2d');x.drawImage(src,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,w,h);return m};
  if(!noOl){const dk=mask(lv>1?'#04061a':'#0a1030');g.globalAlpha=lv>1?.9:.6;for(const[dx,dy]of[[-1,0],[1,0],[0,-1],[0,1],[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]])g.drawImage(dk,dx*ow,dy*ow);g.globalAlpha=1}
  try{g.filter=lv>1?'contrast(1.1) saturate(1.2) brightness(1.04)':'contrast(1.05) saturate(1.12) brightness(1.02)'}catch(e){}g.drawImage(src,0,0);g.filter='none';
  const rim=(dx,dy,col,a)=>{const m=cvs(),x=m.getContext('2d');x.drawImage(src,0,0);x.globalCompositeOperation='destination-out';x.drawImage(src,dx,dy);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,w,h);g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a;g.drawImage(m,0,0);g.restore()};
  const rimIn=(sx,sy,col,a)=>{const u=h/190,d0=2.7*u,d1=(lv>1?2.6:1.9)*u,m=cvs(),x=m.getContext('2d');x.drawImage(src,sx*d0,sy*d0);x.globalCompositeOperation='destination-out';x.drawImage(src,sx*(d0+d1),sy*(d0+d1));
    x.globalCompositeOperation='destination-in';x.drawImage(src,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,w,h);g.save();g.globalCompositeOperation='lighter';g.globalAlpha=a*1.15;g.drawImage(m,0,0);g.restore()};
  if(noOl){rimIn(1,1,E.l,lv>1?.6:.42);rimIn(-1,-1,E.c,lv>1?.3:.2)}
  else{rim(ow*2.4,ow*2.4,E.l,lv>1?.8:.5);rim(-ow*2.4,-ow*2.4,E.c,lv>1?.35:.2)}
  const gl=cvs(),x=gl.getContext('2d');x.drawImage(src,0,0);x.globalCompositeOperation='source-in';const lg=x.createLinearGradient(w*.15,h*.05,w*.7,h*.6);lg.addColorStop(0,lv>1?'rgba(255,255,255,.3)':'rgba(255,255,255,.18)');lg.addColorStop(.6,'rgba(255,255,255,0)');x.fillStyle=lg;x.fillRect(0,0,w,h);g.drawImage(gl,0,0);
  return o}
function reflOf(v){if(v.refl)return v.refl;const rh=Math.round(v.h*.42),m=document.createElement('canvas');m.width=v.w;m.height=rh;const g=m.getContext('2d');g.translate(0,rh);g.scale(1,-1);g.drawImage(v.cv,0,v.h-rh,v.w,rh,0,0,v.w,rh);g.setTransform(1,0,0,1,0,0);
  g.globalCompositeOperation='destination-in';const f=g.createLinearGradient(0,0,0,rh);f.addColorStop(0,'rgba(0,0,0,1)');f.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=f;g.fillRect(0,0,v.w,rh);v.refl=m;return m}
let SHDC=null;function softShadow(c,rx,ry,a){if(!SHDC){SHDC=document.createElement('canvas');SHDC.width=64;SHDC.height=16;const g=SHDC.getContext('2d');g.translate(32,8);g.scale(1,.25);const r=g.createRadialGradient(0,0,0,0,0,32);r.addColorStop(0,'rgba(0,0,0,.85)');r.addColorStop(.55,'rgba(0,0,0,.4)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.beginPath();g.arc(0,0,32,0,6.3);g.fill()}
  c.save();c.globalAlpha=a;c.drawImage(SHDC,-rx,1-ry,rx*2,ry*2);c.restore()}
function artVariant(h,body){const id=h.id|0,el=h.el,er=Math.min(MAXR,h.r||1),gr=GRADE(er),key=id+'|'+el+'|'+gr.join(',')+(body?'|b':'')+'|p'+polLv()+(el==='flut'?'|h'+(er>=5?2:er>=3?1:0):'');let v=HVAR.get(key);if(v)return v;
  const ael=artEl(el),im=body&&HIMGB[ael].complete&&HIMGB[ael].naturalWidth?HIMGB[ael]:HIMG[ael],cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;const g=cv.getContext('2d');g.drawImage(im,0,0);
  const ai=Math.abs(id);let dh=id<0?0:((ai*47)%11-5)*7,ds=gr[0]*(1+(((ai*31)%5)-2)*.06),dv=gr[1];const bt=ARTTINT[el];if(bt)dh*=.45
  const fl=el==='flut'&&id>=0,FH=fl?flutHead({id,r:er}):null;
  if(dh||ds!==1||dv!==1||bt||fl){try{const d=g.getImageData(0,0,cv.width,cv.height),p=d.data,cw=cv.width,em=fl?new Uint8Array(cv.width*cv.height):null;
      for(let i=0;i<p.length;i+=4){if(p[i+3]<8)continue;let[H,S,V]=rgb2hsv(p[i],p[i+1],p[i+2]);
        if(fl){const pi=i>>2,x=pi%cw,y=(pi/cw)|0;if(x>=166&&x<=284&&y>=52&&y<=152){const inF=x>186&&x<254&&y>=100;if(H>=8&&H<=42&&S>=(inF?.46:.32)&&V>=.16&&V<=(inF?.64:.68)){if(!inF){p[i+3]=0;em[pi]=1;continue}const c=fHairPx(FH.hc,H,S,V);p[i]=c[0];p[i+1]=c[1];p[i+2]=c[2];continue}if(H>=115&&H<=195&&S>=.4&&y>=96&&y<=134&&x>=186&&x<=256){const c=hsv2rgb(FH.eh,Math.min(1,S*1.05),Math.min(1,V*1.05));p[i]=c[0];p[i+1]=c[1];p[i+2]=c[2];continue}}}
if(S<.14||V<.12)continue;if(H>8&&H<48&&S<.62&&V>.45)continue;// Haut & Linien behalten
        if(bt){const w=bt(H,S,V);H=w[0];S=w[1];V=w[2]}H=(H+dh+360)%360;S=Math.min(1,S*ds);V=Math.min(1,V*dv);const q=hsv2rgb(H,S,V);p[i]=q[0];p[i+1]=q[1];p[i+2]=q[2]}
      if(fl){for(let it=0;it<2;it++){const add=[];for(let y=52;y<=128;y++)for(let x=162;x<=288;x++){const pi=y*cw+x,o=pi*4;if(em[pi]||p[o+3]<8)continue;let near=false;for(let dy=-1;dy<=1&&!near;dy++)for(let dx=-1;dx<=1;dx++)if(em[pi+dy*cw+dx]){near=true;break}if(!near)continue;const[H2,S2,V2]=rgb2hsv(p[o],p[o+1],p[o+2]);const skin=V2>.78&&H2>=8&&H2<=48&&S2<.62;if(!skin&&!(x>186&&x<254&&y>=100))add.push(pi)}for(const pi of add){em[pi]=1;p[pi*4+3]=0}}}
      g.putImageData(d,0,0)}catch(e){/* file:// – Bild unverändert */}}
  if(el==='flut')flutHeadInto(g,{id,r:er});
  let cv2=cv;const plv=polLv();if(plv>0){try{cv2=polish(cv,el,plv)}catch(e){cv2=cv}}
  v={cv:cv2,flip:id>=0&&(ai%2===1),w:cv.width,h:cv.height};if(HVAR.size>400)HVAR.clear();HVAR.set(key,v);return v}
function rimOf(v,col){const k='rim|'+col;if(v[k])return v[k];const pad=24,cv=document.createElement('canvas');cv.width=v.w+pad*2;cv.height=v.h+pad*2;const g=cv.getContext('2d');
  g.shadowColor=col;g.shadowBlur=12;for(let i=0;i<2;i++)g.drawImage(v.cv,pad,pad);g.shadowBlur=0;g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,cv.width,cv.height);g.globalCompositeOperation='destination-out';g.drawImage(v.cv,pad,pad);v[k]={cv,pad};return v[k]}
const RIMC=r=>r>=20?'#fff2c8':r>=19?'#9ad0ff':r>=18?'#ff9ae8':r>=17?'#ffe27a':r>=16?'#8affd8':r>=15?'#ffc89a':r>=14?'#fff6e0':r>=13?'#c8f0ff':r>=12?'#ffe08a':r>=11?'#b48cff':r>=10?'#ffffff':r>=7?'#ffd86a':'#ffe9a8';
let SHC=null;
function drawArt(c,h,t){const er=Math.min(MAXR,h.r||1),v=artVariant(h),H=132,W=H*v.w/v.h,lowQ=typeof GQ!=='undefined'&&GQ>=2,pl=polLv(),hid=Math.abs(h.id|0);c.save();if(v.flip)c.scale(-1,1);
  if(t>0&&!lowQ){c.translate(0,5);c.transform(1,0,Math.sin(t*1.7+hid*.9)*(pl>1?.016:.011),1,0,0);c.translate(0,-5)}
  if(pl>0&&t>0&&!lowQ){c.save();c.globalAlpha=pl>1?.24:.16;const R=reflOf(v);c.drawImage(R,-W/2,5,W,H*.42);c.restore()}
  if(EVO.rim&&er>=5&&!lowQ){const R=rimOf(EVO.wings&&er>=8&&h.el!=='glut'?artVariant(h,true):v,RIMC(er)),k=H/v.h,p=R.pad*k;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=(er>=10?.7:er>=7?.6:.4)*(.75+.25*Math.sin(t*2.4));c.drawImage(R.cv,-W/2-p,-H+5-p,W+p*2,H+p*2);if(er>=10){c.globalAlpha*=.6;c.drawImage(R.cv,-W/2-p*1.6,-H+5-p*1.6,W+p*3.2,H+p*3.2)}c.restore()}
  if(EVO.wings&&h.el!=='glut'&&(er<6||er>=8)){const wa=er>=8?0:er>=5?.7:er>=4?.38:0;if(wa){c.globalAlpha=wa;c.drawImage(v.cv,-W/2,-H+5,W,H);c.globalAlpha=1}const b=artVariant(h,true);c.drawImage(b.cv,-W/2,-H+5,W,H)}
  else c.drawImage(v.cv,-W/2,-H+5,W,H);
  if(er>=10&&typeof ARMFX!=='undefined')ARMFX.draw(c,h,EVO.wings&&er>=8&&h.el!=='glut'?artVariant(h,true).cv:v.cv,-W/2,-H+5,W,H,t);   /* Rüstungs-Schimmer 10–14 (armorfx.js) */
  if(EVO.shine&&er>=5&&!lowQ&&AURAK>=1){const per=er>=10?2.2:er>=7?3:4,q=((t+Math.abs(h.id|0)*.37)%per)/per;if(q<.35){const u=q/.35;if(!SHC)SHC=document.createElement('canvas');const S=SHC;if(S.width!==v.w||S.height!==v.h){S.width=v.w;S.height=v.h}const g=S.getContext('2d');
      g.globalCompositeOperation='source-over';g.clearRect(0,0,v.w,v.h);const x=-v.w*.4+u*v.w*1.8,gr=g.createLinearGradient(x-34,0,x+14,v.h*.5);gr.addColorStop(0,'#ffffff00');gr.addColorStop(.5,er>=10?'#ffffff':'#fff2c8');gr.addColorStop(1,'#ffffff00');g.fillStyle=gr;g.fillRect(0,0,v.w,v.h);
      g.globalCompositeOperation='destination-in';g.drawImage(EVO.wings&&(er<6||er>=8)&&h.el!=='glut'?artVariant(h,true).cv:v.cv,0,0);
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.sin(u*Math.PI)*(er>=10?.45:.32);c.drawImage(S,-W/2,-H+5,W,H);c.restore()}}
  if(er>=5&&!lowQ&&t>0&&AURAK>=1){const n=er>=10?7:er>=7?5:3,col=RIMC(er);c.save();c.globalCompositeOperation='lighter';c.fillStyle=col;
    for(let i=0;i<n;i++){const ph=(t*.32+i/n+hid*.13)%1,a=i*2.4+hid+t*.4,x=Math.cos(a)*W*.44*(.7+.3*Math.sin(i*1.7)),y=-H*.08-ph*H*.85,sz=1.5+(i%3)*.7;c.globalAlpha=Math.sin(ph*Math.PI)*.9;c.beginPath();c.moveTo(x,y-sz*2.4);c.lineTo(x+sz*.5,y-sz*.5);c.lineTo(x+sz*2.4,y);c.lineTo(x+sz*.5,y+sz*.5);c.lineTo(x,y+sz*2.4);c.lineTo(x-sz*.5,y+sz*.5);c.lineTo(x-sz*2.4,y);c.lineTo(x-sz*.5,y-sz*.5);c.closePath();c.fill()}
    if(er>=7&&GQ===0){c.globalAlpha=.45;c.strokeStyle=col;c.lineWidth=1.6;c.setLineDash([6,5]);c.lineDashOffset=-t*18;c.beginPath();c.ellipse(0,3,W*.36,7,0,0,6.3);c.stroke()}
    c.restore()}
  c.restore()}
function reflDrawn(sp,q){if(sp.refl)return sp.refl;const rh=Math.round(55*q),m=document.createElement('canvas');m.width=sp.cv.width;m.height=rh;const g=m.getContext('2d');g.translate(0,rh);g.scale(1,-1);g.drawImage(sp.cv,0,Math.round(165*q)-rh,sp.cv.width,rh,0,0,sp.cv.width,rh);g.setTransform(1,0,0,1,0,0);
  g.globalCompositeOperation='destination-in';const f=g.createLinearGradient(0,0,0,rh);f.addColorStop(0,'rgba(0,0,0,1)');f.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=f;g.fillRect(0,0,m.width,rh);sp.refl=m;return m}

/* Flut-Köpfe: jeder Flut-Held bekommt eigene Haarfarbe, Augenfarbe, Frisur und Kopfschmuck.
   Haare/Augen des Bildes werden umgefärbt, Zusatzhaar (hinten/oben) und Schmuck werden vor der Politur in die Variante gemalt. */
const FHAIR=[[190,.62,.88],[218,.72,.74],[232,.5,.36],[215,.1,.93],[168,.55,.72],[338,.5,.92],[268,.45,.84],[44,.5,.92],[20,.62,.54],[200,.3,.3],[8,.62,.78],[155,.4,.55]],FEYE=[150,205,272,38,356,176],FSTY=['Kurzhaar','Langhaar','Zöpfe','Dutt','Wellenlocken','Strubbel','Pferdeschwanz','Seitenzopf'],FACC=['ohne','Muschelspange','Perlenreif','Flossenohren','Korallenblume','Stirnband','Kristalltiara'];
function flutHead(h){const id=Math.abs(h.id|0),er=Math.min(MAXR,h.r||1);return{hc:FHAIR[(id*7+2)%FHAIR.length],eh:FEYE[(id*5+1)%FEYE.length],st:(id*3+(id>>2))%8,ac:(id*11+3)%7,orn:er>=5?2:er>=3?1:0}}
function fHairPx(hc,H,S,V){const r=V/.42,nv=Math.min(1,hc[2]*Math.pow(r,1.05)),ns=Math.max(0,Math.min(1,hc[1]*(1.18-.28*r))),nh=(hc[0]+(H-18)*.35+360)%360;return hsv2rgb(nh,ns,nv)}
function flutHeadInto(g,h){const k=flutHead(h),[Ht,St,Vt]=k.hc,css=a=>'rgb('+(a[0]|0)+','+(a[1]|0)+','+(a[2]|0)+')',
    light=css(hsv2rgb(Ht,St*.55,Math.min(1,Vt*1.22))),mid=css(hsv2rgb(Ht,St,Vt)),dark=css(hsv2rgb(Ht,Math.min(1,St*1.1),Vt*.56)),OLC=css(hsv2rgb(Ht,.55,Vt*.26)),GOLD='#f2c84a';
  g.save();g.lineJoin='round';g.lineCap='round';
  const HG=(y0,y1)=>{const l=g.createLinearGradient(0,y0,0,y1);l.addColorStop(0,light);l.addColorStop(.3,mid);l.addColorStop(1,dark);return l};
  const fill=(path,y0,y1,lw)=>{path();g.fillStyle=HG(y0,y1);g.fill();g.strokeStyle=OLC;g.lineWidth=lw||1.5;g.stroke()};
  const strand=(x0,y0,x1,y1,bx,by,col,w,al)=>{g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(bx,by,x1,y1);g.strokeStyle=col;g.globalAlpha=al||.5;g.lineWidth=w||1.1;g.stroke();g.globalAlpha=1};
  const mir=(x)=>438-x;
  /* --- hinten (hinter Figur) --- */
  g.globalCompositeOperation='destination-over';g.save();g.translate(3,4);
  if(k.st===1){fill(()=>{g.beginPath();g.moveTo(182,96);g.bezierCurveTo(156,128,152,200,168,252);g.bezierCurveTo(186,268,204,254,212,238);g.lineTo(226,238);g.bezierCurveTo(234,254,252,268,270,252);g.bezierCurveTo(286,200,282,128,256,96);g.closePath()},90,262,1.6);
    for(const dx of[-1,1]){strand(219+dx*44,110,219+dx*50,236,219+dx*64,170,light,1.2,.55);strand(219+dx*36,120,219+dx*38,232,219+dx*48,180,dark,1.1,.5)}}
  if(k.st===2||k.st===4){const tail=(s)=>{const X=x=>s>0?x:mir(x);g.beginPath();g.moveTo(X(180),94);g.bezierCurveTo(X(150),96,X(138),140,X(148),190);g.bezierCurveTo(X(152),214,X(138),232,X(150),254);g.bezierCurveTo(X(170),242,X(178),216,X(172),190);g.bezierCurveTo(X(168),162,X(178),132,X(188),110);g.closePath()};
    for(const s of[1,-1])fill(()=>tail(s),90,254,1.6);for(const s of[1,-1]){const X=x=>s>0?x:mir(x);strand(X(160),110,X(158),236,X(150),170,light,1.2,.55)}}
  if(k.st===6){fill(()=>{g.beginPath();g.moveTo(250,78);g.bezierCurveTo(296,66,318,112,302,162);g.bezierCurveTo(296,192,308,214,296,238);g.bezierCurveTo(280,216,276,192,280,162);g.bezierCurveTo(282,132,266,112,246,102);g.closePath()},70,240,1.6);strand(292,100,292,222,306,160,light,1.2,.55)}
  g.restore();g.globalCompositeOperation='source-over';
  /* --- Frisur, passgenau auf den Schädel (Kopfmitte x=222, Scheitel y≈83, Gesicht x194–250, Augen ab y≈105) --- */
  {let sk=[244,198,160];try{const d=g.getImageData(190,128,60,40).data;let r=0,gg=0,b=0,n=0;for(let q=0;q<d.length;q+=4){const R=d[q],G=d[q+1],B=d[q+2];if(d[q+3]>200&&R>215&&G>160&&G<235&&B>110&&B<200&&R>G+14&&G>B+10){r+=R;gg+=G;b+=B;n++}}if(n>20)sk=[r/n,gg/n,b/n]}catch(e){}
    const skc=(m)=>'rgb('+Math.min(255,sk[0]*m|0)+','+Math.min(255,sk[1]*m|0)+','+Math.min(255,sk[2]*m|0)+')',MX=x=>444-x;
    g.beginPath();g.moveTo(191,107);g.bezierCurveTo(190,94,204,87,222,86);g.bezierCurveTo(240,87,254,94,253,107);g.closePath();const fg=g.createLinearGradient(0,86,0,107);fg.addColorStop(0,skc(1.04));fg.addColorStop(1,skc(.97));g.fillStyle=fg;g.fill();
    /* Augen neu: weiche Haut über den alten Augen, dann saubere Anime-Augen */
    for(const ex of[206,224,241]){const rg=g.createRadialGradient(ex,ex===224?109:112,ex===224?8:11,ex,ex===224?109:112,ex===224?17:21);rg.addColorStop(0,skc(1));rg.addColorStop(1,skc(1).replace('rgb','rgba').replace(')',',0)'));g.fillStyle=rg;g.fillRect(ex-22,96,44,34)}
    {const ec=(l,sat)=>{const q=hsv2rgb(k.eh,sat,l);return 'rgb('+(q[0]|0)+','+(q[1]|0)+','+(q[2]|0)+')'};
     for(const ex of[206,241]){const sdr=ex<222?-1:1;
      g.save();g.beginPath();g.ellipse(ex,112.5,8.8,7.8,0,0,6.3);g.fillStyle='#fdfdff';g.fill();g.clip();
      const ig=g.createLinearGradient(0,105,0,121);ig.addColorStop(0,ec(.5,.95));ig.addColorStop(.55,ec(.9,.85));ig.addColorStop(1,ec(1,.45));g.beginPath();g.ellipse(ex+sdr*.4,113.2,6.2,7.2,0,0,6.3);g.fillStyle=ig;g.fill();
      g.beginPath();g.ellipse(ex+sdr*.4,113.6,2.9,3.6,0,0,6.3);g.fillStyle=ec(.18,.8);g.fill();
      g.beginPath();g.ellipse(ex-1.8*sdr*-1,110.2,2.1,2.4,0,0,6.3);g.fillStyle='#fff';g.fill();g.beginPath();g.arc(ex+2.2*-sdr,116.4,1.1,0,6.3);g.fillStyle='rgba(255,255,255,.85)';g.fill();
      g.restore();
      g.beginPath();g.moveTo(ex-9.3,111.2);g.quadraticCurveTo(ex,103.2,ex+9.3,111.2);g.strokeStyle='#241628';g.lineWidth=2.1;g.stroke();
      g.beginPath();g.moveTo(ex+sdr*8.6,110.6);g.lineTo(ex+sdr*11.4,108.6);g.lineWidth=1.4;g.stroke();
      g.beginPath();g.ellipse(ex,112.5,8.8,7.8,0,.25,Math.PI-.25);g.strokeStyle='rgba(36,22,40,.55)';g.lineWidth=.9;g.stroke()}}
    const brow=(x0,x1)=>{g.beginPath();g.moveTo(x0,104);g.quadraticCurveTo((x0+x1)/2,100.5,x1,103);g.strokeStyle=dark;g.lineWidth=2;g.stroke()};brow(197,214);brow(230,247);
    const HL={blunt:[[176,122],[178,106],[186,100],[194,103],[202,98],[210,102],[218,97],[226,102],[234,97],[242,102],[250,98],[258,103],[266,106],[268,122]],
      part:[[176,124],[180,112],[188,106],[196,102],[206,98],[214,93],[222,88],[230,93],[238,98],[248,102],[256,106],[264,112],[268,124]],
      back:[[176,122],[180,108],[188,98],[198,91],[210,87],[222,86],[234,87],[246,91],[256,98],[264,108],[268,122]],
      wavy:[[176,122],[180,110],[188,104],[196,99],[204,104],[212,106],[220,100],[228,96],[236,102],[244,106],[252,100],[260,102],[266,110],[268,122]],
      spiky:[[176,122],[180,102],[186,106],[194,98],[202,104],[212,96],[222,103],[232,96],[242,104],[250,98],[258,106],[264,102],[268,122]],
      sweep:[[176,124],[182,108],[192,100],[204,98],[216,95],[228,90],[240,88],[252,92],[260,100],[266,110],[268,124]]}[['blunt','part','blunt','back','wavy','spiky','sweep','part'][k.st]];
    const sl=[130,152,142,134,144,130,134,140][k.st];
    const capPath=()=>{g.beginPath();g.moveTo(173,126);g.bezierCurveTo(163,94,180,64,222,62);g.bezierCurveTo(264,64,281,94,271,126);for(let q=HL.length-1;q>=0;q--)g.lineTo(HL[q][0],HL[q][1]);g.closePath()};
    capPath();g.fillStyle=HG(62,126);g.fill();g.strokeStyle=OLC;g.lineWidth=1.6;g.stroke();
    const hy=x=>{for(let q=0;q<HL.length-1;q++){const[a,b]=HL[q],[c,d]=HL[q+1];if(x>=a&&x<=c)return b+(d-b)*(x-a)/(c-a||1)}return 104};
    g.save();capPath();g.clip();
    for(let q=0;q<13;q++){const x=178+q*7.3,yt=66+Math.abs(q-6)*2.6,yb=hy(x)-1,bend=(q-6)*1.8;g.beginPath();g.moveTo(x-(q-6)*1.3,yt);g.quadraticCurveTo(x+bend,(yt+yb)/2,x+(q-6)*.4,yb);g.strokeStyle=q%2?dark:light;g.globalAlpha=q%2?.4:.5;g.lineWidth=1.1;g.stroke()}g.globalAlpha=1;
    g.beginPath();g.moveTo(190,88);g.quadraticCurveTo(222,56,254,88);g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=5;g.lineCap='round';g.stroke();
    g.restore();
    const lock=(x0,y0,x1,y1,w,bend)=>{const mx=(x0+x1)/2,my=(y0+y1)/2,dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,cx=mx+nx*bend,cy=my+ny*bend;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(cx+nx*w,cy+ny*w,x1,y1);g.quadraticCurveTo(cx-nx*w,cy-ny*w,x0,y0);g.closePath();g.fillStyle=HG(Math.min(y0,y1),Math.max(y0,y1));g.fill();g.strokeStyle=OLC;g.lineWidth=1.3;g.stroke();g.beginPath();g.moveTo(x0+(x1-x0)*.1,y0+(y1-y0)*.1);g.quadraticCurveTo(cx-nx*w*.3,cy-ny*w*.3,x0+(x1-x0)*.85,y0+(y1-y0)*.85);g.strokeStyle=light;g.globalAlpha=.5;g.lineWidth=1;g.stroke();g.globalAlpha=1};
    for(const sd of[-1,1]){const X=sd<0?(x=>x):MX;lock(X(181),100,X(175),sl,7,sd<0?-3:3);lock(X(190),106,X(186),sl-12,5.5,sd<0?-2:2)}
    if(k.st===1||k.st===2||k.st===4){for(const sd of[-1,1]){const X=sd<0?(x=>x):MX;lock(X(179),112,X(173),sl+18,6,sd<0?-3:3)}}}
  /* --- oben auf dem Kopf --- */
  if(k.st===3){g.save();g.translate(3,-4);fill(()=>{g.beginPath();g.arc(219,56,15,0,6.3)},40,72,1.6);fill(()=>{g.beginPath();g.ellipse(219,69,17,6,0,0,6.3)},62,76,1.4);strand(212,48,226,60,220,46,light,1.3,.6);g.beginPath();g.moveTo(206,52);g.lineTo(232,60);g.strokeStyle=GOLD;g.lineWidth=2;g.stroke();g.beginPath();g.arc(233,60,2.4,0,6.3);g.fillStyle='#fff';g.fill();g.restore();}
  if(k.st===5){g.save();g.translate(3,6);const sp=[[190,72,178,42],[203,64,199,32],[216,60,219,26],[229,60,243,30],[241,66,260,40],[252,74,271,54]];for(const[x,y,tx,ty]of sp)fill(()=>{g.beginPath();g.moveTo(x-9,y+6);g.quadraticCurveTo((x+tx)/2-4,(y+ty)/2,tx,ty);g.quadraticCurveTo((x+tx)/2+6,(y+ty)/2+6,x+9,y+6);g.closePath()},ty,y+8,1.4);g.restore();}
  if(k.st===4){g.save();g.translate(3,0);for(const s of[-1,1]){const X=x=>s<0?x:mir(x);g.beginPath();g.moveTo(X(180),104);g.bezierCurveTo(X(168),126,X(172),150,X(188),160);g.bezierCurveTo(X(176),150,X(176),128,X(188),108);g.closePath();g.fillStyle=HG(100,160);g.fill();g.strokeStyle=OLC;g.lineWidth=1.3;g.stroke();strand(X(182),110,X(188),156,X(174),134,light,1,.6)}g.restore();}
  if(k.st===7){g.save();g.translate(3,0);const bx=[[256,112],[259,126],[262,140],[264,154],[266,168],[267,182]];for(let t=0;t<bx.length;t++){const[x,y]=bx[t];fill(()=>{g.beginPath();g.ellipse(x,y,8,7.5,.3,0,6.3)},y-8,y+8,1.3);strand(x-4,y-3,x+3,y+4,x,y,light,1,.5)}g.beginPath();g.ellipse(267,191,6,5,0,0,6.3);g.fillStyle='#7ae6ff';g.fill();g.strokeStyle=OLC;g.lineWidth=1.2;g.stroke();g.restore();}
  /* --- Kopfschmuck --- */
  const pearl=(x,y,r)=>{const l=g.createRadialGradient(x-r*.35,y-r*.35,0,x,y,r);l.addColorStop(0,'#fff');l.addColorStop(.6,'#d8e8f8');l.addColorStop(1,'#8fb2d8');g.beginPath();g.arc(x,y,r,0,6.3);g.fillStyle=l;g.fill();g.strokeStyle='#1a2a4a';g.lineWidth=1;g.stroke()};
  const dia=(x,y,w,hh,col)=>{g.beginPath();g.moveTo(x,y-hh);g.lineTo(x+w,y);g.lineTo(x,y+hh);g.lineTo(x-w,y);g.closePath();const l=g.createLinearGradient(x-w,y-hh,x+w,y+hh);l.addColorStop(0,'#fff');l.addColorStop(.5,col);l.addColorStop(1,'#2a5a9a');g.fillStyle=l;g.fill();g.strokeStyle='#14264a';g.lineWidth=1.2;g.stroke()};
  if(k.ac===1){g.save();g.translate(3,14);g.save();g.translate(190,84);g.rotate(-.5);g.beginPath();g.moveTo(0,12);for(let t=0;t<=6;t++){const a=Math.PI+t/6*Math.PI;g.lineTo(Math.cos(a)*12,12+Math.sin(a)*13*(1+.12*(t%2)))}g.closePath();const l=g.createLinearGradient(0,0,0,14);l.addColorStop(0,'#fff4f8');l.addColorStop(1,'#f0a8c4');g.fillStyle=l;g.fill();g.strokeStyle='#5a2a44';g.lineWidth=1.3;g.stroke();g.strokeStyle='#c46a90';g.globalAlpha=.7;g.lineWidth=.9;for(let t=-2;t<=2;t++){g.beginPath();g.moveTo(0,12);g.lineTo(t*5,1)}g.stroke();g.globalAlpha=1;pearl(0,5,2.8);g.restore();g.restore();}
  if(k.ac===2){g.save();g.translate(3,8);g.beginPath();g.moveTo(180,98);g.quadraticCurveTo(219,68,258,102);g.strokeStyle='#1a2a4a';g.lineWidth=4.6;g.stroke();g.strokeStyle=GOLD;g.lineWidth=2.8;g.stroke();pearl(219,78,5);pearl(196,84,2.8);pearl(242,86,2.8);g.restore();}
  if(k.ac===3){g.save();g.translate(3,0);for(const s of[-1,1]){const X=x=>s<0?x:mir(x);g.beginPath();g.moveTo(X(176),118);g.quadraticCurveTo(X(150),104,X(138),78);g.quadraticCurveTo(X(160),84,X(166),100);g.quadraticCurveTo(X(156),104,X(150),124);g.quadraticCurveTo(X(166),118,X(176),128);g.closePath();const l=g.createLinearGradient(X(176),100,X(138),80);l.addColorStop(0,'#8ff0ff');l.addColorStop(1,'#2a8fd0');g.globalAlpha=.9;g.fillStyle=l;g.fill();g.globalAlpha=1;g.strokeStyle='#103a6a';g.lineWidth=1.3;g.stroke();g.strokeStyle='#e8fbff';g.globalAlpha=.7;g.lineWidth=.8;g.beginPath();g.moveTo(X(172),116);g.lineTo(X(142),82);g.moveTo(X(170),120);g.lineTo(X(152),112);g.stroke();g.globalAlpha=1}g.restore();}
  if(k.ac===4){g.save();g.translate(4,12);g.save();g.translate(252,88);for(let t=0;t<5;t++){g.save();g.rotate(t*1.2566);g.beginPath();g.ellipse(0,-7.5,4.8,7.5,0,0,6.3);const l=g.createLinearGradient(0,-14,0,0);l.addColorStop(0,'#ffd0c8');l.addColorStop(1,'#ff6a80');g.fillStyle=l;g.fill();g.strokeStyle='#6a1a3a';g.lineWidth=1.1;g.stroke();g.restore()}g.beginPath();g.arc(0,0,3.6,0,6.3);g.fillStyle=GOLD;g.fill();g.strokeStyle='#6a4a0a';g.lineWidth=1;g.stroke();g.restore();g.restore();}
  if(k.ac===5){g.save();g.translate(3,2);g.beginPath();g.moveTo(179,100);g.quadraticCurveTo(219,86,259,104);g.strokeStyle='#14264a';g.lineWidth=7;g.stroke();const l=g.createLinearGradient(0,86,0,104);l.addColorStop(0,'#7ae6ff');l.addColorStop(1,'#2a78c8');g.strokeStyle=l;g.lineWidth=4.6;g.stroke();g.beginPath();g.moveTo(181,98);g.quadraticCurveTo(219,85,257,101);g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=.9;g.stroke();dia(219,93,5.4,8,'#bff4ff');g.restore();}
  if(k.ac===6){g.save();g.translate(3,12);dia(219,66,5.4,12,'#aef0ff');dia(202,73,3.8,8.5,'#c4f0ff');dia(236,73,3.8,8.5,'#c4f0ff');dia(189,83,2.8,6,'#c4f0ff');dia(249,84,2.8,6,'#c4f0ff');g.beginPath();g.moveTo(186,90);g.quadraticCurveTo(219,70,252,92);g.strokeStyle='#14264a';g.lineWidth=3.6;g.stroke();g.strokeStyle='#e8f0ff';g.lineWidth=2;g.stroke();g.restore();}
  if(k.orn>=1&&k.ac!==5&&k.ac!==6)dia(222,93,3.4,6,'#bff4ff');
  g.restore()}
/* Seelenwaffe: die Meisterwaffe im Zeichenstil schwebt neben dem Bildhelden (verschmilzt beide Grafikarten) */
function soulWeapon(c,h,E,t){if(c.globalAlpha<.35||!h.w)return;const L=h.look||{},M=MET[L.metal]||MET.silver,back=h.w==='schild'||h.w==='bogen'||h.w==='buch',sd=back?-1:1,hid=Math.abs(h.id|0),
    br=Math.min(5,(HEROES[h.id]||h).r),wk=(br>=5?1.55:br>=4?1.35:br>=3?1.2:1.08)*.78,E2=E;
  WH=h;WREF=Math.min(2,h.ev||0);WTH=wTheme(h);WB=c.getTransform();WCOL=WREF>=2?['#fff6c8','#ffffff',E.l]:WREF>=1?[E.l,'#ffffff',E.c]:null;BLINK=false;
  c.save();c.translate(sd*56,-30+Math.sin(t*1.6+hid)*2.4);c.rotate(sd*(back?.08:-.2)+Math.sin(t*1.2+hid)*.035);c.scale(wk,wk);
  c.shadowColor=WREF>=2?'#fff1a8':E.c;c.shadowBlur=WREF>=2?14:8;
  weapon(c,h,E2,M,t,[[0,0],[0,0]]);c.restore()}
/* ── Roster-Sprites (ab 0.22): 24 Bilder aus tools/helden.py, Maße und Fußpunkt in HSD (heldsprites.js).
   Alle Bilder haben dasselbe Format und denselben Fußpunkt, gleicher Maßstab für alle: kein Held springt beim Wechsel.
   Geladen einmal beim Start (rund 0,8 MB), danach nur drawImage. Fehlt ein Bild, zeichnet drawHero die alte Figur. ── */
const HSPR={IMG:new Map(),ok:0,fin:0,dv:0,K:.6};   // dv = fertig abgeleitete Sprites (HSDX)   // K = Spieleinheiten je Bildpixel (Körper etwa 100 Einheiten wie die gezeichneten Helden)
function heroSpritesLoad(){if(HSPR.IMG.size||typeof HSD==='undefined')return;
  const fin=()=>{HSPR.fin++;if(HSPR.fin===HSD.n)setTimeout(heroDeriveAll,0)};   /* fin: geladen oder fehlgeschlagen; ein fehlendes Bild hält die Ableitung nicht auf */
  for(let i=0;i<HSD.n;i++){const im=new Image();im.decoding='async';im.onload=()=>{HSPR.ok++;fin()};im.onerror=fin;im.src=HSD.list[i].f;HSPR.IMG.set(i,im)}}
/* Abgeleitete Sprites (ab 4.44, CLAUDE.md §95): die Abyss-Magier (HSDX, abysprites.js) haben keine Bilddatei. Einmal nach dem Laden der Basis-Bilder
   (nie im Bild): spiegeln, Farbton drehen (Haut bleibt), alten Stabkopf löschen, Leerenkristall und Raumrisse unterhalb des Halses zeichnen, als PNG-Bild
   in HSPR.IMG (ids ab HSDX.from). Schlägt etwas fehl, zählt das Bild trotzdem (HSPR.dv) und drawHero zeichnet für diesen Helden die alte Figur. */
function heroDeriveAll(){
  const X=typeof HSDX!=='undefined'?HSDX:null;if(!X||!X.n){heroSpritesReady();return}
  const done=()=>{HSPR.dv++;if(HSPR.dv===X.n)heroSpritesReady()};
  for(let j=0;j<X.n;j++){let url=null;try{url=heroDerive(X.list[j],X)}catch(e){url=null}
    if(!url){done();continue}
    const im=new Image();im.onload=done;im.onerror=done;im.src=url;HSPR.IMG.set(X.from+j,im)}
  heroOrder(X)}   /* sofort, nicht erst nach dem Dekodieren: sonst könnte der Wächter in der Zwischenzeit die ältesten Einträge (ids 0–5) verdrängen */
/* Reihenfolge in HSPR.IMG: die verkleinerten Pack-Sprites (§108) zuerst. Der Wächter (guard.js, „Helden-Sprites“, 40 bleiben) entfernt bei Speichernot
   die ältesten Einträge; so fallen höchstens die neuen Helden auf die gezeichnete Figur zurück, die bisherigen 40 behalten ihr Bild. Einmal direkt nach dem Anlegen der abgeleiteten Einträge. */
function heroOrder(X){const M=HSPR.IMG,L=[];for(const [k,v] of M){const d=k>=X.from?X.list[k-X.from]:null;if(!(d&&d.sc<1))L.push(k,v)}
  for(let i=0;i<L.length;i+=2){M.delete(L[i]);M.set(L[i],L[i+1])}}
function heroDerive(d,X){if(!d.orb)return heroTint(d,X);   /* 2er-Packs (§108): nur umfärben */
  const b=HSPR.IMG.get(d.src);if(!b||!b.naturalWidth)return null;
  const W=HSD.w,H=HSD.h,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  if(d.flip){g.translate(W,0);g.scale(-1,1)}g.drawImage(b,0,0,W,H);g.setTransform(1,0,0,1,0,0);
  const D=g.getImageData(0,0,W,H),P=D.data,SK=X.SKIN,GL=X.GLOW,L=d.low,ox=d.orb[0],oy=d.orb[1],cr2=d.clr*d.clr,gl2=d.gl*d.gl,E=d.cx2,e2=E?E[0]*E[0]:0;
  for(let i=0;i<P.length;i+=4){if(!P[i+3])continue;
    const px=(i>>2)%W,py=(i>>2)/W|0,ddx=px-ox,ddy=py-oy,d2=ddx*ddx+ddy*ddy;if(d2<cr2){P[i+3]=0;continue}   /* alter Stabkopf weg */
    const r=P[i]/255,gg=P[i+1]/255,bb=P[i+2]/255,mx=Math.max(r,gg,bb),mn=Math.min(r,gg,bb),dl=mx-mn;
    let h=0;if(dl>0){h=mx===r?((gg-bb)/dl)%6:mx===gg?(bb-r)/dl+2:(r-gg)/dl+4;h*=60;if(h<0)h+=360}
    let s=mx?dl/mx:0,v=mx;
    if(E&&d2<e2&&ddx>E[1]&&ddy<E[2]&&!(s<.3&&v>=.28&&v<=.8)&&!(ddx<-12&&h>=SK.h0&&h<=SK.h1&&s>=SK.s0&&s<=SK.s1&&v>=SK.v0)){P[i+3]=0;continue}   /* cx2: alles vom breiten Stabkopf (Sonne: Strahlen, Glanzpunkte, Kontur) weg, nur das matte graue Haar dahinter und blondes Haar nahe am Kopf bleiben */
    if(d2<gl2&&h>=GL.h0-8&&h<=GL.h1&&s>=(d.gs||GL.s)&&v>=(d.gs?.3:GL.v)){P[i+3]=0;continue}   /* gelbes Leuchten des alten Stabkopfs (Sonne, Laterne) weg */
    if(h>=SK.h0&&h<=SK.h1&&s>=SK.s0&&s<=SK.s1&&v>=SK.v0)continue;   /* Haut und Gesicht bleiben */
    if(s<L.s&&v>.18){h=L.h;s=Math.max(s,L.s);v*=L.v}else{h=(h+d.rot+360)%360;s=Math.min(1,s*d.sat)}
    const c=v*s,hp=h/60,x=c*(1-Math.abs(hp%2-1)),m=v-c;let R=0,G=0,B=0;
    if(hp<1){R=c;G=x}else if(hp<2){R=x;G=c}else if(hp<3){G=c;B=x}else if(hp<4){G=x;B=c}else if(hp<5){R=x;B=c}else{R=c;B=x}
    P[i]=(R+m)*255+.5|0;P[i+1]=(G+m)*255+.5|0;P[i+2]=(B+m)*255+.5|0}
  /* Stabspitze unter dem gelöschten Kreis suchen (Mitte der deckenden Pixel einer Zeile) und mit zwei Zinken zum Kristall verbinden */
  let tx=0,tn=0,ty=oy+d.clr+2;   /* erste deckende Zeile unter dem gelöschten Bereich; dort das zusammenhängende Stück, das dem Kristall am nächsten liegt (der Stab, nicht Haar daneben) */
  for(;ty<H-1&&ty<oy+d.clr+40&&!tn;ty++){let bx=-1,bd=1e9;for(let x=ox-d.clr;x<=ox+d.clr;x++)if(x>=0&&x<W&&P[(ty*W+x)*4+3]>128&&Math.abs(x-ox)<bd){bd=Math.abs(x-ox);bx=x}
    if(bx<0)continue;let a=bx,b=bx;while(a>0&&P[(ty*W+a-1)*4+3]>128)a--;while(b<W-1&&P[(ty*W+b+1)*4+3]>128)b++;tx=(a+b)/2;tn=1}
  ty--;if(d.tip){tx=d.tip[0];ty=d.tip[1];tn=1}   /* fester Ansatzpunkt, wo die Suche Haar oder Rauch statt des Stabs treffen würde */
  g.putImageData(D,0,0);
  if(tn&&d.hang){g.save();g.lineCap='round';const r1=d.orb[2]+2;   /* hängt am Haken (Laterne): kurze Kette zur Oberkante */
    for(let q=0;q<2;q++){g.strokeStyle=q?'#3b2a66':'#0b0716';g.lineWidth=q?1.6:3.2;g.beginPath();g.moveTo(tx,ty);g.lineTo(ox,oy-r1+1);g.stroke()}g.restore()}
  else if(tn){g.save();g.lineCap='round';const r1=d.orb[2]+2;
    for(let q=0;q<2;q++){g.strokeStyle=q?'#3b2a66':'#0b0716';g.lineWidth=q?2:4;g.beginPath();g.moveTo(tx,ty+1);g.lineTo(ox,oy+r1);g.stroke();
      g.beginPath();g.moveTo(ox,oy+r1);g.quadraticCurveTo(ox-r1-3,oy+r1*.4,ox-r1*.7,oy-r1*.9);g.moveTo(ox,oy+r1);g.quadraticCurveTo(ox+r1+3,oy+r1*.4,ox+r1*.7,oy-r1*.9);g.stroke()}
    g.restore()}
  /* Raumrisse nur auf der Figur (source-atop) und unterhalb des Halses: Gesicht und Kopf bleiben frei */
  let sd=d.seed*2654435761>>>0;const rn=()=>{sd^=sd<<13;sd>>>=0;sd^=sd>>>17;sd^=sd<<5;sd>>>=0;return sd/4294967296};
  const ny=Math.round(H*d.neck)+6;g.save();g.globalCompositeOperation='source-atop';g.lineCap='round';g.lineJoin='miter';
  for(let k=0;k<X.crackN;k++){let x=HSD.ax-40+rn()*80,y=ny+rn()*(HSD.ay-ny-14);g.beginPath();g.moveTo(x,y);
    for(let q=0;q<5;q++){x+=(rn()-.5)*14;y+=4+rn()*7;if(y>HSD.ay-4)break;g.lineTo(x,y)}
    g.strokeStyle='#0b0716';g.lineWidth=2.6;g.globalAlpha=.85;g.stroke();g.strokeStyle=k&1?d.cc:d.cr;g.lineWidth=1.1;g.globalAlpha=.95;g.stroke()}
  g.restore();
  /* Leerenkristall am Fokus: dunkler Kern, Ring in Risse-Farbe, heller Spalt */
  const r0=d.orb[2];g.save();g.globalAlpha=.35;g.fillStyle=d.cc;g.beginPath();g.arc(ox,oy,r0+3,0,6.2832);g.fill();g.globalAlpha=1;
  g.fillStyle='#0b0716';g.beginPath();g.moveTo(ox,oy-r0-2);g.lineTo(ox+r0*.8,oy);g.lineTo(ox,oy+r0+2);g.lineTo(ox-r0*.8,oy);g.closePath();g.fill();
  g.fillStyle='#1d0f3a';g.beginPath();g.moveTo(ox,oy-r0+1);g.lineTo(ox+r0*.62,oy);g.lineTo(ox,oy+r0-1);g.lineTo(ox-r0*.62,oy);g.closePath();g.fill();
  g.strokeStyle=d.cr;g.lineWidth=1.4;g.beginPath();g.arc(ox,oy,r0*.95,.3,2.9);g.stroke();g.strokeStyle=d.cc;g.beginPath();g.arc(ox,oy,r0*.95,3.4,6);g.stroke();
  g.strokeStyle='#ffffff';g.lineWidth=1;g.beginPath();g.moveTo(ox-1,oy-r0*.55);g.lineTo(ox+1.5,oy-r0*.1);g.lineTo(ox-1,oy+r0*.2);g.lineTo(ox+1,oy+r0*.55);g.stroke();
  g.restore();return cv.toDataURL('image/png')}
/* Umgefärbte Sprites der 2er-Packs (ab 4.57, §108): spiegeln, Farbton drehen (Haut bleibt), helle graue Flächen in den Ton low, Motiv unterhalb des Halses,
   dann auf d.sc verkleinern. Einmal beim Start, nie im Bild. drawHero zeichnet jedes Sprite auf HSD.w×HSD.h Einheiten: Größe und Fußpunkt bleiben gleich. */
function heroTint(d,X){
  const b=HSPR.IMG.get(d.src);if(!b||!b.naturalWidth)return null;
  const W=HSD.w,H=HSD.h,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  if(d.flip){g.translate(W,0);g.scale(-1,1)}g.drawImage(b,0,0,W,H);g.setTransform(1,0,0,1,0,0);
  const D=g.getImageData(0,0,W,H),P=D.data,SK=X.SKIN,L=d.low,vm=d.val||1,DG=d.dg||null,EY=d.eye||null;
  for(let i=0;i<P.length;i+=4){if(!P[i+3])continue;
    const r=P[i]/255,gg=P[i+1]/255,bb=P[i+2]/255,mx=Math.max(r,gg,bb),mn=Math.min(r,gg,bb),dl=mx-mn;
    let h=0;if(dl>0){h=mx===r?((gg-bb)/dl)%6:mx===gg?(bb-r)/dl+2:(r-gg)/dl+4;h*=60;if(h<0)h+=360}
    let s=mx?dl/mx:0,v=mx;
    if(h>=SK.h0&&h<=SK.h1&&s>=SK.s0&&s<=SK.s1&&v>=SK.v0)continue;   /* Haut und Gesicht bleiben */
    const pq=i>>2,px=pq%W,py=(pq-px)/W;
    if(EY){let near=false;for(let k=0;k<EY.p.length;k++){const ex=px-EY.p[k][0],ey=py-EY.p[k][1];if(ex*ex+ey*ey<=EY.pr*EY.pr){near=true;break}}if(near)continue}   /* Augen der Basis bleiben (Jin, §110) */
    if(DG&&py>=DG.y0&&h>=DG.h0&&h<=DG.h1&&s>DG.s&&v>DG.v){const gold=v>=DG.core,cc=gold?DG.c2:DG.c1;   /* Reliktdolch: Klinge blutrot, heller Kern gold, Schattierung bleibt */
      const k=gold?Math.min(1,.55+.45*v):Math.min(1,.35+.75*v);P[i]=parseInt(cc.slice(1,3),16)*k+.5|0;P[i+1]=parseInt(cc.slice(3,5),16)*k+.5|0;P[i+2]=parseInt(cc.slice(5,7),16)*k+.5|0;continue}
    if(s<L.s&&v>.18){h=L.h;s=Math.max(s,L.s);v*=L.v}else{let e=h-d.hc;e-=Math.round(e/360)*360;h=(d.ht+e*d.hk+720)%360;s=Math.min(1,s*d.sat);v*=vm}   /* Farbton um hc auf ht zusammenziehen (hk) */
    const c=v*s,hp=h/60,x=c*(1-Math.abs(hp%2-1)),m=v-c;let R=0,G=0,B=0;
    if(hp<1){R=c;G=x}else if(hp<2){R=x;G=c}else if(hp<3){G=c;B=x}else if(hp<4){G=x;B=c}else if(hp<5){R=x;B=c}else{R=c;B=x}
    P[i]=(R+m)*255+.5|0;P[i+1]=(G+m)*255+.5|0;P[i+2]=(B+m)*255+.5|0}
  g.putImageData(D,0,0);
  /* Motiv nur auf der Figur (source-atop) und unterhalb des Halses: Gesicht und Kopf bleiben frei */
  let sd=d.seed*2654435761>>>0;const rn=()=>{sd^=sd<<13;sd>>>=0;sd^=sd>>>17;sd^=sd<<5;sd>>>=0;return sd/4294967296};
  const ny=Math.round(H*d.neck)+8,y1=HSD.ay-8,O='#0b0716';g.save();g.globalCompositeOperation='source-atop';g.lineCap='round';g.lineJoin='round';
  for(let k=0;k<X.moN;k++){const x=HSD.ax-46+rn()*92,y=ny+rn()*(y1-ny),a=rn()*6.2832,z=.8+rn()*.5,c1=k&1?d.m2:d.m1;
    if(d.mo==='spore'){for(let q=0;q<3;q++){const px=x+(rn()-.5)*10,py=y+(rn()-.5)*8,rr=(1.3+rn()*1.6)*z;g.fillStyle=O;g.beginPath();g.arc(px,py,rr+1,0,6.2832);g.fill();g.fillStyle=q?d.m2:d.m1;g.beginPath();g.arc(px,py,rr,0,6.2832);g.fill()}}
    else if(d.mo==='quake'){let px=x-8,py=y;g.beginPath();g.moveTo(px,py);for(let q=0;q<4;q++){px+=4+rn()*4;py+=(q&1?-1:1)*(2+rn()*3);g.lineTo(px,py)}
      g.strokeStyle=O;g.lineWidth=2.8;g.globalAlpha=.85;g.stroke();g.strokeStyle=c1;g.lineWidth=1.2;g.globalAlpha=.95;g.stroke();g.globalAlpha=1}
    else if(d.mo==='prism'){const rr=3.2*z;g.fillStyle=O;g.globalAlpha=.6;g.beginPath();g.moveTo(x,y-rr-1);g.lineTo(x+rr*.45,y);g.lineTo(x,y+rr+1);g.lineTo(x-rr*.45,y);g.closePath();g.fill();g.globalAlpha=1;
      g.fillStyle=c1;g.beginPath();g.moveTo(x,y-rr);g.lineTo(x+rr*.3,y);g.lineTo(x,y+rr);g.lineTo(x-rr*.3,y);g.closePath();g.fill();g.beginPath();g.moveTo(x-rr*.8,y);g.lineTo(x,y+rr*.22);g.lineTo(x+rr*.8,y);g.lineTo(x,y-rr*.22);g.closePath();g.fill()}
    else if(d.mo==='rime'){const rr=3.6*z;for(let q=0;q<3;q++){const an=a+q*1.0472,cx=Math.cos(an)*rr,cy=Math.sin(an)*rr;g.beginPath();g.moveTo(x-cx,y-cy);g.lineTo(x+cx,y+cy);
        g.strokeStyle=O;g.lineWidth=2.4;g.globalAlpha=.7;g.stroke();g.strokeStyle=c1;g.lineWidth=1;g.globalAlpha=1;g.stroke()}}
    else if(d.mo==='clock'){const rr=4.2*z;g.strokeStyle=O;g.lineWidth=2.6;g.globalAlpha=.75;g.beginPath();g.arc(x,y,rr,a,a+3.6);g.stroke();g.globalAlpha=1;g.strokeStyle=d.m1;g.lineWidth=1.1;g.beginPath();g.arc(x,y,rr,a,a+3.6);g.stroke();
      g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a+1)*rr*.7,y+Math.sin(a+1)*rr*.7);g.stroke();g.fillStyle=d.m1;g.fillRect(x-.8,y-.8,1.6,1.6)}
    else if(d.mo==='thorn'){let px=x-7,py=y+3;g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(x,y-6,x+7,y+2);g.strokeStyle=O;g.lineWidth=2.6;g.globalAlpha=.8;g.stroke();g.globalAlpha=1;g.strokeStyle=d.m2;g.lineWidth=1.3;g.stroke();
      g.fillStyle=d.m1;for(let q=0;q<2;q++){const tx=x-3+q*6,ty=y-2+q;g.beginPath();g.moveTo(tx-1.4,ty);g.lineTo(tx,ty-3.2);g.lineTo(tx+1.4,ty);g.closePath();g.fill()}}}
  g.restore();
  const sc=d.sc||1;if(sc>=1)return cv.toDataURL('image/png');
  const w2=Math.round(W*sc),h2=Math.round(H*sc),c2=document.createElement('canvas');c2.width=w2;c2.height=h2;const g2=c2.getContext('2d');g2.imageSmoothingEnabled=true;g2.imageSmoothingQuality='high';g2.drawImage(cv,0,0,w2,h2);
  return c2.toDataURL('image/png')}
/* Leuchtende Augen (§110): Mitten aus den Sprite-Daten (HSDX eye), umgerechnet auf die Stelle, an der das Bild wirklich liegt (ix,iy,iw,ih über HSD.w×HSD.h).
   BILD-SCHLEIFE: keine neuen Objekte, Listen oder Texte; das Leuchten nutzt glow() (GSP, in guard.js angemeldet). Sparsam (lowQ): nur die flachen Augen, kein Leuchten, kein Pulsieren. */
function heroEyes(c,E,ix,iy,iw,ih,t,lowQ){const sx=iw/HSD.w,sy=ih/HSD.h,P=E.p,pu=lowQ||!(t>0)?1:.82+.18*Math.sin(t*3.3),a0=c.globalAlpha;
  for(let k=0;k<P.length;k++){const x=ix+P[k][0]*sx,y=iy+P[k][1]*sy,r=E.r[k]*sx;
    if(!lowQ&&typeof glow==='function'){const op=c.globalCompositeOperation;c.globalCompositeOperation='lighter';glow(c,x,y,r*E.g*pu,E.c,.6*pu);c.globalCompositeOperation=op}
    c.fillStyle=E.c;c.beginPath();c.ellipse(x,y,r,r*.62,0,0,6.2832);c.fill();c.fillStyle=E.l;c.globalAlpha=a0*.9;c.fillRect(x-r*.35,y-r*.4,r*.6,r*.5);c.globalAlpha=a0}}
function heroSpritesReady(){if(typeof PCACHE!=='undefined')PCACHE.clear();if(typeof HLAY!=='undefined')HLAY.clear();if(typeof onArtReady==='function')onArtReady();
  if(typeof VSIG!=='undefined')for(const k in VSIG)delete VSIG[k]}   // Listen-Ansichten mit Porträts neu aufbauen
/* Anker für Aura und Boden-Schichten (CLAUDE.md §51): x = waagrechte Massenmitte, y = Körpermitte über dem Fußpunkt, in Spieleinheiten.
   Aus den gemessenen Sprite-Daten (HSD gx, cy); ohne Sprite (gezeichnete Helden) bleibt es bei der Mitte und TY. Tabelle wird einmal gebaut, danach nur Nachschlagen. */
const HANCH_CFG={gxMax:12,gyMin:30,gyMax:60,ty:50,fxMax:6,fy:4,rK:1.12,rMin:48,rMax:64,r:58},HANCH_TAB=[],HANCH_ZERO=Object.freeze({x:0,y:HANCH_CFG.ty,fx:0,fy:0,r:HANCH_CFG.r});
const hanchClamp=(v,m)=>v>m?m:v<-m?-m:v;
const hsdE=id=>(typeof HSD!=='undefined'&&HSD.list[id])||(typeof HSDX!=='undefined'&&id>=HSDX.from?HSDX.list[id-HSDX.from]:null)||null;   /* Sprite-Maße auch für abgeleitete Helden (§95) */
function heroAnchor(h){
  if(!h||!h.rst||typeof HSD==='undefined')return HANCH_ZERO;
  let a=HANCH_TAB[h.id];
  if(!a){const e=hsdE(h.id);if(!e)return HANCH_ZERO;const K=HSPR.K,C=HANCH_CFG,cy=(e.cy||C.ty/K)*K,r=(e.bh||165)*K/2*C.rK;
    a=Object.freeze({x:hanchClamp((e.gx||0)*K,C.gxMax),y:cy<C.gyMin?C.gyMin:cy>C.gyMax?C.gyMax:cy,
      fx:hanchClamp((e.fx||0)*K,C.fxMax),fy:C.fy,r:r<C.rMin?C.rMin:r>C.rMax?C.rMax:r});HANCH_TAB[h.id]=a}
  return a}
const heroSprite=h=>{if(!h||!h.rst||typeof HSD==='undefined')return null;const im=HSPR.IMG.get(h.id);return im&&im.complete&&im.naturalWidth?im:null};
heroSpritesLoad();
/* Scharfe Heldenbilder (Patch 3.2, CLAUDE.md §38): Das Bild (267 px) wird im Kampf mit etwa 0,7 verkleinert. Der Browser nimmt dafür einen weichen Filter
   (gemessen: nur etwa die Hälfte der Hochfrequenz-Schärfe einer Lanczos-Verkleinerung) und eine Zeichenstelle mit Bruchteil-Pixeln. Darum: einmal je Größe mit Lanczos-3
   (vormultipliziertes Alpha, feste Puffer) auf die Zielbreite verkleinern (gerundet auf `step` Pixel), im LRU `HSC` merken und dann fast 1:1 auf ganzen Geräte-Pixeln zeichnen.
   Nie hochskalieren (dann bleibt das Original). Erzeugen kostet einmal etwa 5 ms, `heroSharpWarm` holt es im Leerlauf vor dem Kampf. */
const HSC=new Map(),HSCFG=Object.freeze({step:4,min:24,lim:72,lobes:3,maxW:320,maxH:240,maxTaps:72,near:2,nearPct:.03,   /* Pose-Verformung (±2 %) nimmt das nächste vorhandene Bild bis ±near·step statt neu zu rechnen */
  
  edge:Object.freeze({lo:.12,hi:.88}),   /* Randdeckkraft: unter lo → 0, über hi → 1, dazwischen weich (weniger halbdurchsichtige Randpixel) */
  sharp:Object.freeze({amt:.55,lim:46,solid:250})});   /* Schärfen: amt Stärke, lim größte Änderung je Kanal, solid: nur Pixel (samt Nachbarn) mit Deckkraft ≥ solid */
const HSB={src:null,a:null,b:null,kx:null,kw:null,ks:null,kn:null,cv:null,cg:null};   /* feste Arbeitspuffer, einmal angelegt */
function hsbInit(){if(HSB.src)return;const N=HSCFG.maxW*HSCFG.maxH*4;HSB.a=new Float32Array(N);HSB.b=new Float32Array(N);HSB.kw=new Float32Array(HSCFG.maxW*HSCFG.maxTaps);HSB.ks=new Int16Array(HSCFG.maxW);HSB.kn=new Int16Array(HSCFG.maxW);
  HSB.cv=document.createElement('canvas');HSB.cv.width=HSCFG.maxW;HSB.cv.height=HSCFG.maxH;HSB.cg=HSB.cv.getContext('2d',{willReadFrequently:true});HSB.src=1}
const hsLz=x=>{x=Math.abs(x);if(x<1e-6)return 1;if(x>=HSCFG.lobes)return 0;const px=Math.PI*x;return HSCFG.lobes*Math.sin(px)*Math.sin(px/HSCFG.lobes)/(px*px)};
/* Gewichte für eine Richtung: je Zielpunkt Start, Anzahl und normierte Lanczos-Gewichte (Verkleinern: Filter wird um den Faktor gestreckt) */
function hsKernel(sn,dn){const sc=sn/dn,f=Math.max(1,sc),sup=HSCFG.lobes*f,T=HSCFG.maxTaps;
  for(let d=0;d<dn;d++){const c=(d+.5)*sc-.5;let a=Math.max(0,Math.ceil(c-sup)),z=Math.min(sn-1,Math.floor(c+sup));if(z-a+1>T)z=a+T-1;let sum=0;const o=d*T;
    for(let k=a;k<=z;k++){const w=hsLz((k-c)/f);HSB.kw[o+k-a]=w;sum+=w}
    for(let k=a;k<=z;k++)HSB.kw[o+k-a]/=sum;HSB.ks[d]=a;HSB.kn[d]=z-a+1}}
function hsResample(im,w,h,raw){hsbInit();const nw=im.naturalWidth,nh=im.naturalHeight,g=HSB.cg,T=HSCFG.maxTaps,A=HSB.a,B=HSB.b;
  g.clearRect(0,0,HSCFG.maxW,HSCFG.maxH);g.drawImage(im,0,0);const D=g.getImageData(0,0,nw,nh).data;
  for(let i=0,n=nw*nh;i<n;i++){const o=i*4,al=D[o+3]/255;A[o]=D[o]*al;A[o+1]=D[o+1]*al;A[o+2]=D[o+2]*al;A[o+3]=D[o+3]}
  hsKernel(nw,w);   /* waagrecht: A (nw×nh) → B (w×nh) */
  for(let y=0;y<nh;y++)for(let x=0;x<w;x++){const a=HSB.ks[x],n=HSB.kn[x],ko=x*T;let r=0,gg=0,bb=0,aa=0;for(let k=0;k<n;k++){const q=((y*nw)+a+k)*4,wt=HSB.kw[ko+k];r+=A[q]*wt;gg+=A[q+1]*wt;bb+=A[q+2]*wt;aa+=A[q+3]*wt}const o=(y*w+x)*4;B[o]=r;B[o+1]=gg;B[o+2]=bb;B[o+3]=aa}
  hsKernel(nh,h);   /* senkrecht: B (w×nh) → Ergebnis (w×h) */
  const out=new ImageData(w,h),O=out.data;
  for(let y=0;y<h;y++){const a=HSB.ks[y],n=HSB.kn[y],ko=y*T;for(let x=0;x<w;x++){let r=0,gg=0,bb=0,aa=0;for(let k=0;k<n;k++){const q=(((a+k)*w)+x)*4,wt=HSB.kw[ko+k];r+=B[q]*wt;gg+=B[q+1]*wt;bb+=B[q+2]*wt;aa+=B[q+3]*wt}
      const o=(y*w+x)*4;aa=aa<0?0:aa>255?255:aa;if(aa<1){O[o]=O[o+1]=O[o+2]=O[o+3]=0;continue}const k=255/aa;r*=k;gg*=k;bb*=k;
      O[o]=r<0?0:r>255?255:r;O[o+1]=gg<0?0:gg>255?255:gg;O[o+2]=bb<0?0:bb>255?255:bb;O[o+3]=aa}}
  if(!raw)hsFinish(O,w,h);
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').putImageData(out,0,0);return cv}
/* Nachbearbeitung nach dem Verkleinern (nur beim Bauen, nie im Bild): Rand straffen und Innenkanten schärfen.
   Das Verkleinern mischt die weichen Ränder der Illustration (10 % halbdurchsichtige Randpixel gegen 0,6 % bei den Bild-Gegnern). */
function hsFinish(O,w,h){const E=HSCFG.edge,S=HSCFG.sharp,A=HSB.a,n=w*h;
  for(let i=0;i<n;i++){const o=i*4+3,a=O[o]/255;if(a<=0||a>=1)continue;const t=a<=E.lo?0:a>=E.hi?1:(a-E.lo)/(E.hi-E.lo);O[o]=Math.round(t*t*(3-2*t)*255)}   /* Rand straffen (Smoothstep) */
  for(let i=0;i<n*4;i++)A[i]=O[i];   /* Kopie der Farben für den Weichzeichner */
  const sd=S.solid;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,o=i*4;if(A[o+3]<sd||A[o+3-w*4]<sd||A[o+3+w*4]<sd||A[o+3-4]<sd||A[o+3+4]<sd)continue;   /* nur Innenpixel: kein Leuchtrand am Umriss */
    for(let c=0;c<3;c++){const k=o+c,m=(A[k]*4+A[k-4]+A[k+4]+A[k-w*4]+A[k+w*4])/8;let d=(A[k]-m)*S.amt;d=d<-S.lim?-S.lim:d>S.lim?S.lim:d;const v=A[k]+d;O[k]=v<0?0:v>255?255:v}}}
function heroSharp(id,wd){const im=HSPR.IMG.get(id);if(!im||!im.complete||!im.naturalWidth)return null;
  const w=Math.max(HSCFG.min,Math.round(wd/HSCFG.step)*HSCFG.step);if(w>=im.naturalWidth||im.naturalWidth>HSCFG.maxW||im.naturalHeight>HSCFG.maxH)return null;
  const key=id*4096+w;let v=HSC.get(key);if(v){HSC.delete(key);HSC.set(key,v);return v}
  for(let k=1;k<=HSCFG.near&&k*HSCFG.step<=Math.max(HSCFG.step,w*HSCFG.nearPct);k++)for(let sg=-1;sg<=1;sg+=2){const k2=key+sg*k*HSCFG.step;v=HSC.get(k2);if(v){HSC.delete(k2);HSC.set(k2,v);return v}}   /* Pose-Maßstab: vorhandenes Bild in der Nähe */
  v=hsResample(im,w,Math.max(1,Math.round(w*im.naturalHeight/im.naturalWidth)));HSC.set(key,v);while(HSC.size>HSCFG.lim)HSC.delete(HSC.keys().next().value);return v}
function drawHero(c,h,x,y,s,t){const E=ELEM[h.el],D=dna(h),isArt=artOn()&&HIMG[artEl(h.el)],pl=polLv(),lowQ=typeof GQ!=='undefined'&&GQ>=2;
  const SP=heroSprite(h),dd=SP&&c.canvas&&c.canvas._d||0;   /* dd = Pixeldichte der Zeichenfläche (aus fit()), nur für Bild-Helden */
  if(dd){x=Math.round(x*dd)/dd;y=Math.round(y*dd)/dd}   /* Fußpunkt auf ganze Geräte-Pixel */
  c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';c.lineCap='round';
  const GA=heroAnchor(h);c.translate(GA.fx,-GA.fy);   /* Schatten und Boden-Siegel auf die Fußmitte (§51) */
  if(pl>0&&t>0)softShadow(c,(isArt?34:30)*D.bw,7,.8);else{c.fillStyle='rgba(0,0,0,.35)';ell(c,0,1,22*D.bw,5.5)}
  const PR=h.r>=10&&typeof TFX!=='undefined';   // Prestige-Stufen 10–14: zusätzliche Schichten, Figur selbst bleibt unverändert
  if(PR)TFX.under(c,h,t);
  c.translate(-GA.fx,GA.fy);
  const br=Math.sin(t*2.2+(h.i||0));c.translate(0,dd?Math.round(br*1.2*s*dd)/(s*dd):br*1.2);if(t>0&&!(dd&&SP))c.scale(1-br*.006,1+br*.012);   /* Bild-Helden atmen nur über die gerundete Verschiebung: kein Nachverkleinern */
  if(!heroSprite(h))heroBack(c,h,E,t);if(PR)TFX.mid(c,h,t);if(typeof WINGFX!=='undefined')WINGFX.draw(c,h,t);
  const blink=t>0&&((t+(h.id||0)*.37+(h.i||0)*1.3)%3.8)<.13;
  if(SP){const K=HSPR.K,dx=-HSD.ax*K,dy=-HSD.ay*K,dw=HSD.w*K,dh=HSD.h*K,im=dd?heroSharp(h.id,dw*s*dd)||SP:SP;
    let ix=dx,iy=dy,iw=dw,ih=dh;   /* wohin das Bild wirklich gezeichnet wird (Stufen-Glanz liegt pixelgenau darauf) */
    if(im!==SP){const q=1/(s*dd),wd=dw*s*dd,u=Math.abs(wd-im.width)<=HSCFG.step/2+.01?im.width:wd;   /* im Ruhezustand 1:1 auf ganzen Geräte-Pixeln; in der Pose leicht skaliert statt neu berechnet */
      ix=Math.round(dx/q)*q;iy=Math.round(dy/q)*q;iw=u*q;ih=u*im.height/im.width*q}
    const GZ=t>0&&h.r>=14&&typeof SGLFX!=='undefined';   /* Stufen-Glanz 14–20 (stufenglanzfx.js, §93): Leuchtrand hinter, Glanz und Funkeln vor dem Bild */
    if(GZ)SGLFX.back(c,h,im,ix,iy,iw,ih,t);
    c.drawImage(im,ix,iy,iw,ih);
    if(PR&&typeof ARMFX!=='undefined')ARMFX.draw(c,h,im,dx,dy,dw,dh,t,(hsdE(h.id)||HSD.list[0]).neck);
    if(GZ)SGLFX.front(c,h,im,ix,iy,iw,ih,t);
    {const e=h.r>=14?hsdE(h.id):null;if(e&&e.eye&&h.r>=e.eye.from)heroEyes(c,e.eye,ix,iy,iw,ih,t,lowQ)}   /* leuchtende Augen ab Stufe eye.from (Jin, §110), nach Rüstung und Glanz, damit nichts sie abdunkelt */
    if(t>0&&typeof WFXR!=='undefined')WFXR.draw(c,h,t,dx,dy,K)}   /* Waffen-Glow und Teilchen (CLAUDE.md §45) */
  else if(isArt){if(t>0)soulWeapon(c,h,E,t);drawArt(c,h,t);heroFront(c,h,E,t)}
  else{c.save();if(pl>0&&t>0&&!lowQ){c.transform(1,0,Math.sin(t*1.7+Math.abs(h.id|0)*.9)*(pl>1?.016:.011),1,0,0)}
    if(t>0){const tr=c.getTransform(),sc=Math.hypot(tr.a,tr.b),q=Math.pow(2,Math.round(Math.log2(Math.max(.2,sc))*4)/4),key=h.id+'|'+(h.ev||0)+'|'+h.r+'|'+q+'|'+(blink?1:0)+'|'+h.look.metal+'|'+h.look.gear+'|p'+pl;
      let sp=SPR.get(key);if(!sp){if(SPR.size>160)SPR.clear();const cv=document.createElement('canvas');cv.width=Math.ceil(200*q);cv.height=Math.ceil(190*q);const g=cv.getContext('2d');
        g.scale(q,q);g.translate(100,165);g.lineJoin='round';g.lineCap='round';heroBody(g,h,1.2,blink);
        let out=cv;if(pl>0){try{out=polish(cv,h.el,pl,true)}catch(e){out=cv}}sp={cv:out};SPR.set(key,sp)}
      if(pl>0&&!lowQ){c.save();c.globalAlpha=pl>1?.24:.16;c.drawImage(reflDrawn(sp,q),-100,2,200,55);c.restore()}
      c.drawImage(sp.cv,-100,-165,200,190);if(PR&&typeof ARMFX!=='undefined'){const ns=blink?SPR.get(key.replace('|1|'+h.look.metal,'|0|'+h.look.metal)):sp;ARMFX.draw(c,h,(ns||sp).cv,-100,-165,200,190,t,ARM_NECK)}}
    else heroBody(c,h,1.2,false);
    heroFront(c,h,E,t);c.restore()}
  if(PR)TFX.over(c,h,t);
  c.restore()}

/* Gegner */
/* Gegner im Kampf werden mit etwa 12 Bildern pro Sekunde in einen eigenen Puffer gezeichnet und dazwischen
   nur kopiert (statt Verläufe, Schatten und Pfade jedes Bild neu). Die Aura bleibt live. */
const FOEQ=[0,.25,.5];
function drawFoe(c,f,x,y,s,t){
  if(f.__aeb)f=f.__aeb;else if(typeof AETH!=='undefined'&&AETH.has(f.type)&&typeof AEFX!=='undefined')f=AEFX.body(f);   /* Äther-Riege: vorhandener Körper, Äther-Farben (einmal je Gegner angelegt) */
  if(typeof SBR!=='undefined'&&SBR.has(f.type)){if(SBR.draw(c,f,x,y,s,t))return;SBR.warm(f.type);return drawFoeLive(c,SBR.fallback(f),x,y,s,t)}
  if(!(c.canvas&&c.canvas.id==='cv')||f.hp==null||save.opt.fsp===0)return drawFoeLive(c,f,x,y,s,t);
  const tr=c.getTransform(),px=Math.hypot(tr.a,tr.b)*s,q=Math.pow(2,Math.round(Math.log2(Math.max(.3,px))*4)/4),fl=f.flash>0?1:0,HW=110,HU=150,HD=22;
  let S=f.__sc;const need=!S||S.q!==q||S.fl!==fl||S.type!==f.type||S.el!==f.el||(t-S.t0>.083)||(t<S.t0);
  if(need){if(!S){S=f.__sc={cv:document.createElement('canvas'),q:0,fl:-1,t0:-9}}
    const w=Math.ceil(HW*2*q),h=Math.ceil((HU+HD)*q);if(S.cv.width!==w||S.cv.height!==h){S.cv.width=w;S.cv.height=h}
    const g=S.cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.setTransform(q,0,0,q,HW*q,HU*q);
    const fo=Object.create(f);fo.alpha=1;drawFoeLive(g,fo,0,0,1,t,true);S.q=q;S.fl=fl;S.type=f.type;S.el=f.el;S.t0=t}
  c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=f.alpha;
  if(f.named&&f.alpha>.5)drawAura(c,f.el,t,1.5);
  c.drawImage(S.cv,-HW,-HU,HW*2,HU+HD);c.restore()}
function drawFoeLive(c,f,x,y,s,t,noAura){
  const E=f.pal||ELEM[f.el];c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=f.alpha;c.lineJoin='round';
  c.fillStyle='rgba(0,0,0,.35)';ell(c,0,4,f.r*.9,6);
  if(!noAura&&f.named&&f.alpha>.5){drawAura(c,f.el,t,1.5)}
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
  else if(f.type==='skelett'){const bn=fl?'#fff':lg(c,0,-60,0,0,['#fbf6e8','#d8ccb0','#9a8a6a']),sw=Math.sin(t*3+f.i)*1.5;
    for(const sd of[-1,1])limb(c,sd*5,-18,sd*7,0,3,'#e8dcc0');EP(c,0,-19,8,4);F(c,bn,1.1);limb(c,0,-20,0,-40,3,'#e8dcc0');
    for(let i=0;i<3;i++){c.beginPath();c.ellipse(0,-36+i*5,10-i,3,0,Math.PI*.05,Math.PI*.95,true);c.strokeStyle=OL;c.lineWidth=4;c.stroke();c.strokeStyle='#efe6d0';c.lineWidth=2.2;c.stroke()}
    poly(c,[[-9,-22],[9,-22],[11,-8],[6,-11],[2,-6],[-3,-10],[-8,-7]]);F(c,fl?'#fff':lg(c,0,-22,0,-6,[E.c,E.d]),1);
    limb(c,9,-40,16,-30+sw,2.6,'#e8dcc0');EP(c,17,-30,8,9);F(c,fl?'#fff':lg(c,9,-39,25,-21,['#8a6a4a','#5a3a24']),1.2);EP(c,17,-30,2.4,2.4);F(c,GOLD[1],.8);
    EP(c,0,-50,10,9.5);F(c,bn,1.2);rr(c,-6,-44,12,6,2);F(c,bn,1);c.fillStyle='#1a1226';ell(c,-4,-50,3,3.4);ell(c,4,-50,3,3.4);poly(c,[[0,-46],[-1.4,-43.5],[1.4,-43.5]]);c.fill();
    c.save();c.shadowColor=E.c;c.shadowBlur=8;c.fillStyle=E.l;ell(c,-4,-50,1.3,1.3);ell(c,4,-50,1.3,1.3);c.restore();
    limb(c,-9,-40,-16,-28,2.6,'#e8dcc0');c.save();c.translate(-16,-28);c.rotate(-.5);blade(c,3.6,28,E,false,['#d8c8aa','#8a7a5a','#5a4a3a']);guard(c,8,E);c.restore()}
  else if(f.type==='wolf'){const fur=fl?'#fff':lg(c,0,-40,0,0,[E.l,E.c,E.d]),run=Math.sin(t*6+f.i);
    c.beginPath();c.moveTo(18,-24);c.quadraticCurveTo(34,-30+run*3,38,-44+run*3);c.quadraticCurveTo(30,-30,16,-18);c.closePath();F(c,fur,1.2);
    for(const [x,ph] of [[12,0],[-12,1]]){limb(c,x+3,-14,x+3+Math.sin(t*6+ph)*2,0,4.5,E.d);limb(c,x-3,-14,x-3-Math.sin(t*6+ph)*2,0,4.5,E.d)}
    EP(c,0,-20,22,11);F(c,fur,1.3);poly(c,[[-16,-29],[-10,-40],[-5,-30],[1,-39],[4,-29],[10,-36],[11,-26],[-10,-22]]);F(c,fur,1.1);
    c.beginPath();c.moveTo(-14,-34);c.lineTo(-30,-31);c.lineTo(-35,-24);c.lineTo(-24,-20);c.lineTo(-12,-22);c.closePath();F(c,fur,1.2);poly(c,[[-16,-34],[-19,-45],[-11,-35]]);F(c,fur,1);
    poly(c,[[-31,-23.5],[-29,-19.5],[-27.5,-23]]);F(c,'#fff',.6);c.save();c.shadowColor=E.c;c.shadowBlur=8;c.fillStyle=E.l;ell(c,-23,-29,2.2,1.6);c.restore()}
  else if(f.type==='geist'){const k=Math.sin(t*2+f.i)*4;c.translate(0,-6+k);
    c.beginPath();c.moveTo(0,-56);c.bezierCurveTo(18,-56,20,-36,18,-18);for(let i=0;i<=6;i++){const x=18-i*6,y=-6+(i%2?-6:0)+Math.sin(t*4+i)*2;c.lineTo(x,y)}c.bezierCurveTo(-20,-36,-18,-56,0,-56);c.closePath();
    c.save();c.shadowColor=E.l;c.shadowBlur=14;F(c,fl?'#fff':lg(c,0,-56,0,-4,['#ffffffee',hexA(E.l,.8),hexA(E.c,.2)]),1.1);c.restore();
    c.fillStyle='#1a1226';ell(c,-6,-40,3.4,4.6);ell(c,6,-40,3.4,4.6);EP(c,0,-30,3.5,4.5);c.fill();
    c.strokeStyle='#8a8aa0';c.lineWidth=2;for(let i=0;i<5;i++){EP(c,-14+i*2.5,-22+i*4,2,1.4,.6);c.stroke()}}
  else if(f.type==='imp'){const b=Math.sin(t*5+f.i)*3,sk=fl?'#fff':lg(c,0,-44,0,0,[E.l,E.c,E.d]);c.translate(0,-8+b);
    for(const sd of[-1,1]){poly(c,[[sd*6,-26],[sd*24,-40-b],[sd*20,-30],[sd*26,-24],[sd*12,-20]]);F(c,fl?'#fff':lg(c,0,-40,0,-20,['#5a2a4a','#2a1020']),1.1)}
    c.beginPath();c.moveTo(4,-8);c.quadraticCurveTo(16,0,18,-10);c.strokeStyle=OL;c.lineWidth=2.4;c.stroke();poly(c,[[18,-10],[21,-14],[15,-13]]);F(c,E.d,.8);
    limb(c,-3,-10,-4,0,3.4,E.d);limb(c,3,-10,4,0,3.4,E.d);EP(c,0,-18,9,10);F(c,sk,1.2);EP(c,0,-34,11,10);F(c,sk,1.3);
    for(const sd of[-1,1]){poly(c,[[sd*5,-42],[sd*10,-54],[sd*9,-40]]);F(c,'#f3e6c4',.9)}
    c.fillStyle='#ffe066';ell(c,-4,-35,2.4,2);ell(c,4,-35,2.4,2);c.fillStyle='#1a1226';ell(c,-4,-35,.8,1.6);ell(c,4,-35,.8,1.6);
    c.strokeStyle=OL;c.lineWidth=1;c.beginPath();c.moveTo(-4,-29);c.quadraticCurveTo(0,-26,4,-29);c.stroke();
    c.save();c.translate(-10,-20);c.rotate(-.3);shaft(c,12,-28,1.8,['#8a8a9a','#3a3a4a']);c.beginPath();c.moveTo(-5,-36);c.lineTo(-5,-28);c.lineTo(5,-28);c.lineTo(5,-36);c.moveTo(0,-28);c.lineTo(0,-40);
    c.strokeStyle=OL;c.lineWidth=3.4;c.stroke();c.strokeStyle=GOLD[1];c.lineWidth=1.8;c.stroke();c.restore()}
  else if(f.type==='echse'){const sc=fl?'#fff':lg(c,0,-60,0,0,[E.l,E.c,E.d]),sw=Math.sin(t*2.5+f.i);
    c.beginPath();c.moveTo(8,-14);c.quadraticCurveTo(26,-10,30+sw*3,-2);c.quadraticCurveTo(22,-6,6,-8);c.closePath();F(c,sc,1.1);
    limb(c,-4,-16,-6,0,4.5,E.d);limb(c,5,-16,7,0,4.5,E.d);EP(c,0,-26,11,14);F(c,sc,1.3);EP(c,-1,-24,6,10);F(c,fl?'#fff':'#f0e0b0',.9);
    c.beginPath();c.moveTo(-10,-34);c.lineTo(9,-18);c.strokeStyle='#5a3a24';c.lineWidth=3;c.stroke();
    c.beginPath();c.moveTo(-4,-46);c.quadraticCurveTo(8,-50,6,-38);c.lineTo(-16,-36);c.quadraticCurveTo(-18,-42,-4,-46);c.closePath();F(c,sc,1.2);
    poly(c,[[0,-47],[4,-56],[6,-46]]);F(c,E.d,1);poly(c,[[4,-46],[10,-52],[8,-42]]);F(c,E.d,1);c.fillStyle='#ffe066';ell(c,-6,-42,1.8,1.8);c.fillStyle='#1a1226';ell(c,-6,-42,.6,1.6);
    limb(c,-8,-32,-14,-26,3.4,E.d);c.save();c.translate(-14,-26);c.rotate(-1.2);shaft(c,14,-34,2.2);poly(c,[[0,-46],[3.4,-36],[0,-33],[-3.4,-36]]);F(c,lg(c,-3,0,3,0,STEEL),1);c.restore()}
  else if(f.type==='magier'){const k=Math.sin(t*2+f.i)*2,rb=fl?'#fff':lg(c,0,-56,0,0,['#4a3a6a','#2a1e40','#140c22']);
    c.beginPath();c.moveTo(-6,-46);c.lineTo(6,-46);c.quadraticCurveTo(14,-20,16,0);c.lineTo(-16,0);c.quadraticCurveTo(-14,-20,-6,-46);c.closePath();F(c,rb,1.3);
    c.beginPath();c.moveTo(-15.5,-2);c.lineTo(15.5,-2);c.strokeStyle=E.c;c.lineWidth=2;c.stroke();
    c.beginPath();c.moveTo(-12,-40);c.quadraticCurveTo(-13,-58,0,-62);c.quadraticCurveTo(13,-58,12,-40);c.quadraticCurveTo(0,-36,-12,-40);c.closePath();F(c,rb,1.3);
    EP(c,0,-46,7,6);c.fillStyle='#07040c';c.fill();c.save();c.shadowColor=E.c;c.shadowBlur=8;c.fillStyle=E.l;ell(c,-2.6,-47,1.4,1);ell(c,2.6,-47,1.4,1);c.restore();
    limb(c,-6,-36,-16,-30,4,'#2a1e40');const oy=-34+k;glow(c,-20,oy,14,E.c,.6);c.fillStyle='#fff';ell(c,-20,oy,4,4);c.strokeStyle=E.l;c.lineWidth=1;c.beginPath();c.arc(-20,oy,7,t*3,t*3+4);c.stroke()}
  else if(f.type==='kristall'){const k=Math.sin(t*2+f.i)*4;c.translate(0,-10+k);c.save();c.shadowColor=E.c;c.shadowBlur=14;
    for(const [x,y,w,h,a] of [[-14,-14,6,26,-.35],[14,-14,6,24,.35],[0,-20,9,38,0],[-8,-8,5,16,-.7],[9,-8,5,15,.7]]){c.save();c.translate(x,y);c.rotate(a);poly(c,[[-w,0],[-w,-h*.75],[0,-h],[w,-h*.75],[w,0],[0,h*.25]]);
      F(c,fl?'#fff':lg(c,-w,0,w,0,[mixHex(E.c,'#ffffff',.6),E.c,shade(E.c,-.45)]),1.1);c.restore()}
    c.restore();const p=.5+.5*Math.sin(t*4);glow(c,0,-26,16,E.l,.5*p);c.fillStyle='#fff';ell(c,0,-26,3,3);
    for(let i=0;i<3;i++){const a=t*1.5+i*2.1,x=Math.cos(a)*26,y=-26+Math.sin(a)*10;poly(c,[[x,y-4],[x+3,y],[x,y+4],[x-3,y]]);F(c,E.l,.6)}}
  else if(f.type==='mimik'){const o=(Math.sin(t*3+f.i)+1)*.5,wd=fl?'#fff':lg(c,0,-34,0,0,['#a8743a','#6a4420']);
    c.fillStyle='#3a0a14';poly(c,[[-22,-22],[22,-22],[20,-26-o*8],[-18,-30-o*14]]);c.fill();c.fillStyle='#e04a6a';ell(c,-6,-23,9,3);
    rr(c,-24,-22,48,22,4);F(c,wd,1.4);rr(c,-24,-22,48,5,2);F(c,lg(c,0,-22,0,-17,GOLD),1);c.fillStyle='#fff';for(let i=0;i<6;i++){poly(c,[[-20+i*7,-22],[-17+i*7,-27],[-14+i*7,-22]]);c.fill()}
    c.save();c.translate(-24,-24);c.rotate(-.28-o*.35);rr(c,0,-16,48,16,6);F(c,wd,1.4);rr(c,0,-4,48,4,2);F(c,lg(c,0,-4,0,0,GOLD),1);rr(c,20,-10,8,8,2);F(c,GOLD[1],1);
    c.fillStyle='#fff';for(let i=0;i<6;i++){poly(c,[[3+i*7,0],[6+i*7,5],[9+i*7,0]]);c.fill()}c.restore();
    c.save();c.shadowColor=E.c;c.shadowBlur=10;c.fillStyle=E.l;ell(c,-8,-30-o*8,2.4,2.4);ell(c,6,-29-o*6,2.4,2.4);c.restore()}
  else if(f.type==='daemon'){const fw=Math.sin(t*2.5+f.i)*6,sk=fl?'#fff':lg(c,0,-90,0,0,['#7a2030','#4a1020','#1a0610']);
    glow(c,0,-52,60,E.c,.16+.08*Math.sin(t*3));
    for(const sd of[-1,1]){poly(c,[[sd*14,-58],[sd*58,-96-fw],[sd*54,-74],[sd*66,-62],[sd*48,-56],[sd*54,-42],[sd*22,-46]]);F(c,fl?'#fff':lg(c,0,-96,0,-42,['#3a1424','#12040a']),1.4);
      c.strokeStyle=hexA(E.c,.6);c.lineWidth=1.2;c.beginPath();c.moveTo(sd*16,-56);c.lineTo(sd*56,-92-fw);c.moveTo(sd*30,-62);c.lineTo(sd*54,-74);c.stroke()}
    for(const sd of[-1,1]){rr(c,sd*12-7,-30,14,30,5);F(c,sk,1.3);poly(c,[[sd*5,-2],[sd*20,-2],[sd*22,2],[sd*4,2]]);F(c,'#2a1018',1)}
    c.beginPath();c.moveTo(-24,-70);c.lineTo(24,-70);c.lineTo(18,-28);c.lineTo(-18,-28);c.closePath();F(c,sk,1.5);
    c.strokeStyle='#00000055';c.lineWidth=1.2;c.beginPath();c.moveTo(0,-66);c.lineTo(0,-34);c.moveTo(-14,-52);c.quadraticCurveTo(0,-48,14,-52);c.moveTo(-12,-42);c.quadraticCurveTo(0,-38,12,-42);c.stroke();
    for(const sd of[-1,1]){limb(c,sd*24,-66,sd*34,-44,8,'#3a0e18');limb(c,sd*34,-44,sd*30,-26,7,'#3a0e18');for(let i=0;i<3;i++){poly(c,[[sd*(27+i*2),-24],[sd*(28+i*2),-17],[sd*(30+i*2),-24]]);F(c,'#f3e6c4',.6)}}
    EP(c,0,-80,13,12);F(c,sk,1.4);
    for(const sd of[-1,1]){c.beginPath();c.moveTo(sd*8,-88);c.bezierCurveTo(sd*18,-100,sd*30,-96,sd*32,-112);c.bezierCurveTo(sd*26,-100,sd*18,-94,sd*12,-84);c.closePath();F(c,lg(c,0,-112,0,-84,['#f3e6c4','#8a7a5a']),1.2)}
    c.save();c.shadowColor=E.c;c.shadowBlur=12;c.fillStyle='#ffe27a';poly(c,[[-9,-83],[-3,-81],[-4,-78]]);c.fill();poly(c,[[9,-83],[3,-81],[4,-78]]);c.fill();c.restore();
    c.fillStyle='#1a0610';poly(c,[[-6,-74],[6,-74],[0,-70]]);c.fill();c.save();c.shadowColor=E.c;c.shadowBlur=18;poly(c,[[0,-60],[6,-52],[0,-44],[-6,-52]]);F(c,E.c,1);c.restore()}
  else if(f.type==='kraken'){const sk=fl?'#fff':lg(c,0,-90,0,0,[E.l,E.c,E.d]);c.lineCap='round';
    for(let i=0;i<6;i++){const a=i/5,bx=-30+a*60,sw=Math.sin(t*2+i*1.1)*8,ex=bx*1.3+sw*1.5,ey=-2-Math.abs(a-.5)*10;c.strokeStyle=OL;c.lineWidth=12-Math.abs(a-.5)*4;c.beginPath();c.moveTo(bx*.4,-30);c.bezierCurveTo(bx*.8,-14,bx+sw,-6,ex,ey);c.stroke();
      c.strokeStyle=fl?'#fff':E.c;c.lineWidth-=3;c.stroke();c.fillStyle='#ffd8e0';for(let j=1;j<4;j++){const u=j/4;ell(c,bx*.4+(ex-bx*.4)*u,-30+(ey+30)*u,1.4,1.4)}}
    const ra=Math.sin(t*1.6+f.i)*6;c.strokeStyle=OL;c.lineWidth=13;c.beginPath();c.moveTo(-14,-46);c.bezierCurveTo(-40,-50,-50,-80+ra,-30,-100+ra);c.stroke();c.strokeStyle=fl?'#fff':E.c;c.lineWidth=10;c.stroke();
    c.beginPath();c.moveTo(-14,-60);c.bezierCurveTo(-18,-96,18,-96,14,-60);c.quadraticCurveTo(22,-34,0,-28);c.quadraticCurveTo(-22,-34,-14,-60);c.closePath();F(c,sk,1.5);
    c.fillStyle='#ffffff44';ell(c,-6,-76,5,8,.3);c.save();c.shadowColor=E.c;c.shadowBlur=10;c.fillStyle='#ffe066';ell(c,-7,-54,4,5);ell(c,7,-54,4,5);c.fillStyle='#1a1226';ell(c,-7,-54,1.2,4);ell(c,7,-54,1.2,4);c.restore()}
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
  if(f.named){const cy={titan:-104,hydra:-80,drache:-88,golem:-70,ritter:-76,daemon:-118,kraken:-100}[f.type]||-80;poly(c,[[-9,cy+8],[-10,cy-2],[-5,cy+3],[0,cy-5],[5,cy+3],[10,cy-2],[9,cy+8]]);F(c,lg(c,0,cy-5,0,cy+8,GOLD),1)}
  c.restore();
}

const THEME={hain:['#16352a','#6fae7a','#2b5a3e','#24452a','#d6ff9a'],glut:['#2a0f12','#c4532a','#4a1a17','#341712','#ffb36b'],
  flut:['#071a33','#2f7fb4','#0f3657','#0f2a42','#bfe9ff'],sturm:['#1b1d3a','#7a86c4','#2b2f5c','#24273f','#fff4a8'],
  licht:['#3a2f1a','#e8cf8a','#7a6638','#4a3d22','#ffffff'],schatten:['#0b0716','#4a2a6e','#1c1230','#140d22','#c9a6ff'],
  frost:['#0e2a44','#7fc4e8','#245a82','#183e5a','#e8faff'],erde:['#2a1a0e','#b88850','#5a3a1c','#3a2512','#ffd9a0'],
  zeit:['#06201e','#26d9c0','#0b5a4e','#0f3a36','#c9fff0'],aether:['#12062a','#ff5fc8','#4a1a78','#2a0f4a','#ffd6f6'],seuche:['#1a2108','#a8d02a','#46560c','#2a3410','#eeffa6']};
/* Schlachtfeld-Kulissen (Patch 1.1) */
let GQ=0,BGD=0,FXS=1;   /* FXS: Effekt-Stil 1 = Klar (Pixel), 0 = Weich (pxstyle.js) */
const SCN={
  hain:{sky:['#3f8fd6','#8cc8e8','#d8f0dc'],far:'#86b0b8',mid:'#3d6e52',gr:['#86bc58','#4a7a32','#1d3416'],acc:'#d6ff9a',fog:'#e6fff4',hi:'#fff6c8'},
  glut:{sky:['#1c0608','#6a1810','#ff7a32'],far:'#4a1a18',mid:'#2a0e0c',gr:['#5a3020','#2e1610','#120806'],acc:'#ffb36b',fog:'#ff8a4a',hi:'#ffd08a'},
  flut:{sky:['#2a78cc','#a8dcff','#e8f8ff'],far:'#7fa8c8',mid:'#2f6688',gr:['#ecdcaa','#b49c6a','#5e4c30'],acc:'#bfe9ff',fog:'#e4f7ff',hi:'#ffffff'},
  sturm:{sky:['#10122a','#3a3f78','#9aa0d8'],far:'#4c5288',mid:'#262a52',gr:['#6a6e90','#3a3c58','#16182a'],acc:'#fff4a8',fog:'#b8c0ff',hi:'#fff4a8'},
  licht:{sky:['#d89a48','#f6d890','#fff4dc'],far:'#d4be90',mid:'#b89a64',gr:['#eadcb8','#b89e70','#5e4e32'],acc:'#ffffff',fog:'#fff8e8',hi:'#ffffff'},
  schatten:{sky:['#05030c','#1e1236','#4a2a6e'],far:'#2c1c46',mid:'#160e26',gr:['#33284a','#1a1228','#07040c'],acc:'#c9a6ff',fog:'#7a5aa8',hi:'#e8d8ff'},
  frost:{sky:['#2a5f9a','#8cc8f0','#eefaff'],far:'#a8c8e0',mid:'#6f94b8',gr:['#f4fbff','#c4dcee','#7a9ab8'],acc:'#bfeaff',fog:'#e8f8ff',hi:'#ffffff'},
  erde:{sky:['#a8602c','#e8b070','#f8e2b8'],far:'#a07048',mid:'#6a4628',gr:['#b88c54','#7a5a30','#3a2814'],acc:'#ffd08a',fog:'#f0d0a0',hi:'#fff0c8'},
  zeit:{sky:['#052a2a','#1e8a82','#9af5e0'],far:'#2f8a82',mid:'#15504c',gr:['#4a8a84','#245a56','#0c2624'],acc:'#9af5e0',fog:'#b8fff0',hi:'#e8fff8'},
  aether:{sky:['#0a0420','#4a1a78','#c040c8'],far:'#5a2a88',mid:'#2a1050',gr:['#5a3a82','#2a1850','#0a0618'],acc:'#ffb0ee',fog:'#c47ad8',hi:'#ffe0f8'},
  seuche:{sky:['#2a3a10','#7a9a1a','#d6e68a'],far:'#6a7a2a',mid:'#3a4814',gr:['#6a7a30','#3a4818','#161c08'],acc:'#eeffa6',fog:'#c8dc78',hi:'#f4ffc0'}};
/* hexA: je Farbe eine Tabelle mit 256 Deckkraft-Stufen, im Bild keine Verkettung. Grenze HEXA_MAX Farben (in guard.js angemeldet). */
const HXC=new Map(),HEXA_MAX=400;const hexA=(h,a)=>{const q=Math.round(Math.max(0,Math.min(1,a))*255);let T=HXC.get(h);if(T===undefined){if(HXC.size>=HEXA_MAX)HXC.clear();T=new Array(256);HXC.set(h,T)}let s=T[q];if(s===undefined){s=h.slice(0,7)+q.toString(16).padStart(2,'0');T[q]=s}return s};
const GSP=new Map();
function glow(g,x,y,r,col,a){if(r<=0||a<=0)return;const c7=col.slice(0,7);let s=GSP.get(c7);if(!s){s=document.createElement('canvas');s.width=s.height=128;const k=s.getContext('2d'),q=k.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,c7+'ff');q.addColorStop(1,c7+'00');k.fillStyle=q;k.fillRect(0,0,128,128);if(GSP.size>120)GSP.clear();GSP.set(c7,s)}
  const o=g.globalAlpha;g.globalAlpha=o*Math.min(1,a);g.drawImage(s,x-r,y-r,r*2,r*2);g.globalAlpha=o}
function mdp(R,n,rough){const a=new Array(n+1).fill(0);a[0]=R();a[n]=R();let st=n,amp=1;while(st>1){const h=st/2;for(let i=h;i<n;i+=st)a[i]=(a[i-h]+a[i+h])/2+(R()-.5)*amp;amp*=rough;st=h}return a}
function range(g,R,W,base,hgt,col,rough,lit){const n=64,a=mdp(R,n,rough||.55);let mn=Infinity,mx=-Infinity;for(const v of a){mn=Math.min(mn,v);mx=Math.max(mx,v)}
  g.beginPath();g.moveTo(0,base);for(let i=0;i<=n;i++)g.lineTo(W*i/n,base-hgt*(a[i]-mn)/(mx-mn||1));g.lineTo(W,base);g.closePath();
  g.fillStyle=lg(g,0,base-hgt,0,base,[lit||shade(col,.12),col]);g.fill()}
function cloud(g,x,y,w,col,a,R){g.save();g.globalAlpha=a;g.fillStyle=col;g.beginPath();
  for(let i=0;i<7;i++){const dx=(i/6-.5)*w,r=w*(.15+R()*.12),cy=y-r*.25+R()*r*.3;g.moveTo(x+dx+r*1.3,cy);g.ellipse(x+dx,cy,r*1.3,r*.7,0,0,7)}g.fill();
  if(col==='#ffffff'){g.globalAlpha=a*.5;g.fillStyle='#ffffff';g.beginPath();for(let i=1;i<6;i++){const dx=(i/6-.5)*w,r=w*.12;g.moveTo(x+dx+r,y-r*.5);g.ellipse(x+dx,y-r*.5,r,r*.4,0,0,7)}g.fill()}g.restore()}
function tree(g,x,y,s,col){const lt=mixHex(col,'#fff8c0',.28);g.fillStyle=shade(col,-.55);g.fillRect(x-2*s,y-16*s,4*s,16*s);
  g.beginPath();for(const[dx,dy,r]of[[0,-32,14],[-11,-25,11],[11,-25,11],[-6,-41,10],[7,-40,10]]){g.moveTo(x+dx*s+r*s,y+dy*s);g.arc(x+dx*s,y+dy*s,r*s,0,7)}g.fillStyle=col;g.fill();
  g.fillStyle=lt;g.globalAlpha=.5;ell(g,x-4*s,y-42*s,6*s,4*s);ell(g,x-12*s,y-29*s,4*s,3*s);g.globalAlpha=.35;g.fillStyle=shade(col,-.4);ell(g,x+6*s,y-22*s,9*s,5*s);g.globalAlpha=1}
function pine(g,x,y,s,col){g.fillStyle=shade(col,-.55);g.fillRect(x-1.5*s,y-8*s,3*s,8*s);
  for(let i=0;i<3;i++){const yy=y-6*s-i*11*s,w=(13-i*3)*s;poly(g,[[x-w,yy],[x,yy-18*s],[x+w,yy]]);g.fillStyle=lg(g,x-w,0,x+w,0,[mixHex(col,'#fff8c0',.18),col,shade(col,-.3)]);g.fill()}}
function mush(g,x,y,s){g.fillStyle='#f4ead4';rr(g,x-2.5*s,y-9*s,5*s,9*s,2*s);g.fill();g.beginPath();g.ellipse(x,y-9*s,9*s,6*s,0,Math.PI,0);g.fillStyle=lg(g,0,y-15*s,0,y-9*s,['#ff6a5a','#c42a3a']);g.fill();
  g.fillStyle='#fff';ell(g,x-4*s,y-11*s,1.4*s,1.2*s);ell(g,x+3*s,y-13*s,1.2*s,1*s);ell(g,x+5*s,y-10*s,1*s,.9*s)}
function leaves(g,x,y,w,h,col,R){const dir=x?-1:1;g.fillStyle=col;g.beginPath();for(let i=0;i<18;i++){const k=R(),px=x+dir*k*w,py=y+R()*h*(1-k)+2,r=6+R()*13;g.moveTo(px+r,py);g.arc(px,py,r,0,7)}g.fill();
  g.strokeStyle=col;g.lineWidth=2;for(let i=0;i<5;i++){const px=x+dir*R()*w*.8,l=h*(.6+R()*1.2);g.beginPath();g.moveTo(px,0);g.quadraticCurveTo(px+dir*8,l*.5,px+dir*3,l);g.stroke();g.beginPath();g.arc(px+dir*3,l,3,0,7);g.fill()}}
function column(g,x,y,w,h,col,shd,broken){const top=y-h;g.fillStyle=lg(g,x-w,0,x+w,0,[shd,col,col,shd]);
  if(broken){poly(g,[[x-w,y],[x-w,top+h*.25],[x-w*.3,top+h*.17],[x+w*.2,top+h*.3],[x+w,top+h*.21],[x+w,y]]);g.fill()}
  else{g.fillRect(x-w,top,w*2,h);g.fillStyle=lg(g,0,top-w*.7,0,top,[col,shd]);g.fillRect(x-w*1.4,top-w*.7,w*2.8,w*.7);g.fillRect(x-w*1.2,top,w*2.4,w*.3)}
  g.fillStyle=shd;g.fillRect(x-w*1.35,y-w*.55,w*2.7,w*.55);
  g.strokeStyle=hexA(shd,.55);g.lineWidth=Math.max(.5,w*.13);for(const k of[-.5,0,.5]){g.beginPath();g.moveTo(x+w*k,broken?top+h*.32:top+w*.3);g.lineTo(x+w*k,y-w*.55);g.stroke()}}
function spike(g,x,y,w,h,col,gc,inv){const d=inv?-1:1;poly(g,[[x-w,y],[x-w*.55,y-d*h*.55],[x-w*.1,y-d*h],[x+w*.3,y-d*h*.5],[x+w*.6,y-d*h*.7],[x+w,y]]);
  g.fillStyle=lg(g,x-w,0,x+w,0,[shade(col,.18),col,shade(col,-.45)]);g.fill();
  if(gc){g.save();g.strokeStyle=gc;g.shadowColor=gc;g.shadowBlur=7;g.lineWidth=1.4;g.beginPath();g.moveTo(x-w*.25,y-d*h*.75);g.lineTo(x,y-d*h*.45);g.lineTo(x-w*.15,y-d*h*.12);g.stroke();g.restore()}}
function crystal(g,x,y,w,h,col){poly(g,[[x-w,y],[x-w,y-h*.75],[x,y-h],[x+w,y-h*.75],[x+w,y]]);g.fillStyle=lg(g,x-w,0,x+w,0,[mixHex(col,'#ffffff',.6),col,shade(col,-.45)]);
  g.save();g.shadowColor=col;g.shadowBlur=12;g.fill();g.restore();g.strokeStyle='#ffffff99';g.lineWidth=1;g.beginPath();g.moveTo(x,y-h);g.lineTo(x,y);g.stroke()}
function deadTree(g,x,y,s,col,R){g.strokeStyle=col;g.lineCap='round';
  const br=(x,y,a,l,w,d)=>{const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
    if(d>0){br(x2,y2,a-.35-R()*.45,l*.72,w*.62,d-1);br(x2,y2,a+.3+R()*.45,l*.68,w*.62,d-1)}};br(x,y,-Math.PI/2+(R()-.5)*.2,26*s,4.5*s,4)}
function grave(g,x,y,s,col){g.fillStyle=col;g.beginPath();g.moveTo(x-7*s,y);g.lineTo(x-7*s,y-14*s);g.arc(x,y-14*s,7*s,Math.PI,0);g.lineTo(x+7*s,y);g.fill();
  g.fillStyle=shade(col,-.4);g.fillRect(x-1*s,y-17*s,2*s,9*s);g.fillRect(x-4*s,y-14*s,8*s,2*s)}
function island(c,x,y,s,P){c.save();c.translate(x,y);c.scale(s,s);poly(c,[[-30,0],[30,0],[20,12],[8,30],[-3,38],[-13,22],[-24,10]]);c.fillStyle=lg(c,0,0,0,38,['#6a6e8e','#2a2c44']);c.fill();
  c.fillStyle='#7a9a7a';rr(c,-32,-4,64,7,3);c.fill();c.fillStyle='#5a7a5a';ell(c,-12,-6,8,5);ell(c,10,-7,10,6);
  c.save();c.shadowColor=P.acc;c.shadowBlur=10;c.fillStyle=P.acc;ell(c,-2,32,2.4,2.4);c.restore();c.restore()}

const SCENE={
  hain(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;
    for(let row=0;row<3;row++){const y=hz+1+row*H*.012,s=(.55+row*.28)*S,col=mixHex(P.mid,P.fog,.5-row*.22),n=Math.ceil(W/(20*s))+2;
      for(let i=0;i<n;i++){const x=i*20*s+R()*10*s-row*7,k=.8+R()*.5;R()<.35?pine(g,x,y,s*k,col):tree(g,x,y,s*k,col)}}},
  glut(g,R,W,H,hz,P,m){const vx=W*(.3+R()*.4),vw=W*.45,vh=H*.25,top=hz-vh;m.cr={x:vx,y:top+3,w:vw*.12};
    g.beginPath();g.moveTo(vx-vw,hz+2);g.quadraticCurveTo(vx-vw*.3,hz-vh*.35,vx-vw*.12,top);g.lineTo(vx+vw*.12,top);g.quadraticCurveTo(vx+vw*.3,hz-vh*.35,vx+vw,hz+2);g.closePath();
    g.fillStyle=lg(g,vx-vw,0,vx+vw,0,['#140504',P.far,'#5a2420',P.far,'#100403']);g.fill();
    g.save();g.shadowColor='#ff6a1a';g.shadowBlur=10;g.strokeStyle='#ff8a2a';g.lineCap='round';
    for(let i=0;i<5;i++){let x=vx+(R()-.5)*vw*.2,y=top+3;g.lineWidth=1.2+R()*2.2;g.beginPath();g.moveTo(x,y);while(y<hz){y+=4+R()*6;x+=(R()-.5)*7+(x-vx)*.07;g.lineTo(x,y)}g.stroke()}g.restore();
    g.fillStyle='#ffc24a';ell(g,vx,top+2,vw*.12,3);
    range(g,R,W,hz+1,H*.06,P.mid,.75,'#3a1612')},
  flut(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420,y1=hz+H*.075;m.sea={y0:hz,y1};m.gy=y1;
    g.fillStyle=lg(g,0,hz,0,y1,['#4a9ad8','#2270b0','#3aa0c8']);g.fillRect(0,hz,W,y1-hz);
    g.fillStyle='#ffffff55';for(let i=0;i<40;i++){const y=hz+(y1-hz)*R()**1.5,w=3+R()*18*(y-hz)/(y1-hz+1);g.fillRect(R()*W,y,w,1)}
    range(g,R,W*.5,hz+1,H*.05,mixHex(P.far,P.fog,.3),.6);
    for(let i=0;i<5;i++){const x=R()*W,s=(.45+R()*.5)*S,y=hz+(y1-hz)*(.2+R()*.5);column(g,x,y,7*s,(36+R()*44)*s,'#d8e2e4','#7a8a90',R()<.6);
      g.fillStyle='#ffffff66';g.fillRect(x-10*s,y-1,20*s,1.5)}},
  sturm(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;m.rocks=[];for(let i=0;i<5;i++)m.rocks.push({x:W*(.08+i*.21)+R()*W*.06,y:hz*(.22+R()*.5),s:(.35+R()*.75)*S,p:R()*6});
    for(let i=0;i<7;i++){const x=R()*W,h=H*(.08+R()*.15),w=W*(.014+R()*.02);g.fillStyle=lg(g,x-w,0,x+w,0,[mixHex(P.mid,P.fog,.35),P.mid]);poly(g,[[x-w,hz+2],[x-w*.3,hz-h],[x,hz-h-w*1.6],[x+w*.3,hz-h],[x+w,hz+2]]);g.fill();
      g.save();g.shadowColor=P.acc;g.shadowBlur=9;g.fillStyle=P.acc;ell(g,x,hz-h-w*1.6,1.8,1.8);g.restore()}
    range(g,R,W,hz+1,H*.035,P.mid,.7)},
  licht(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420,tx=W*(.3+R()*.4),tw=130*S,th=58*S,b=hz+1;
    g.fillStyle=mixHex(P.far,P.fog,.2);for(let i=0;i<3;i++)g.fillRect(tx-tw/2-(3-i)*6*S,b-(i+1)*4*S,tw+(3-i)*12*S,4*S);
    const cb=b-12*S;for(let i=0;i<7;i++)column(g,tx-tw/2+tw*(i+.5)/7,cb,5.5*S,th,'#f6ecd6','#c0aa80',false);
    g.fillStyle='#efe2c4';g.fillRect(tx-tw/2-7*S,cb-th-9*S,tw+14*S,9*S);poly(g,[[tx-tw/2-9*S,cb-th-9*S],[tx,cb-th-36*S],[tx+tw/2+9*S,cb-th-9*S]]);
    g.fillStyle=lg(g,0,cb-th-36*S,0,cb-th,['#fff6e0','#d8c49c']);g.fill();g.strokeStyle='#b8a47c';g.lineWidth=1;g.stroke();
    g.save();g.shadowColor='#fff';g.shadowBlur=14;g.fillStyle='#fffbe8';ell(g,tx,cb-th-20*S,4*S,4*S);g.restore();
    for(let i=0;i<6;i++){const x=R()*W;if(Math.abs(x-tx)<tw*.7)continue;column(g,x,hz+2,4*S,(36+R()*30)*S,'#efe4cc','#b8a47c',R()<.5)}},
  schatten(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420,cx=W*(.25+R()*.5),col=mixHex(P.mid,P.far,.35);g.fillStyle=col;
    const tw=[[-62,66,14],[-32,108,16],[0,152,20],[32,98,15],[64,78,13]];g.fillRect(cx-72*S,hz-48*S,144*S,50*S);
    for(let i=-7;i<=7;i++)g.fillRect(cx+i*10*S-3*S,hz-54*S,6*S,7*S);
    for(const[dx,h,w]of tw){const x=cx+dx*S;g.fillRect(x-w/2*S,hz-h*S,w*S,h*S);poly(g,[[x-w/2*S-2*S,hz-h*S],[x,hz-h*S-w*1.9*S],[x+w/2*S+2*S,hz-h*S]]);g.fill()}
    g.save();g.shadowColor='#ffcf6a';g.shadowBlur=6;g.fillStyle='#ffcf6a';for(let i=0;i<14;i++){const t=tw[i%5];g.fillRect(cx+(t[0]+(R()-.5)*t[2]*.5)*S-1*S,hz-(12+R()*(t[1]-24))*S,2.2*S,3.6*S)}g.restore();
    for(let i=0;i<6;i++)deadTree(g,R()*W,hz+2,(.45+R()*.5)*S,shade(col,-.25),R);
    range(g,R,W,hz+1,H*.03,P.mid,.7)},
  frost(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;
    for(let i=0;i<5;i++){const x=W*(.06+i*.22)+R()*W*.06,h=H*(.14+R()*.14),w=h*(.9+R()*.5);
      poly(g,[[x-w,hz+2],[x-w*.25,hz-h*.7],[x,hz-h],[x+w*.3,hz-h*.62],[x+w,hz+2]]);g.fillStyle=lg(g,0,hz-h,0,hz,['#f2fbff',mixHex(P.far,'#ffffff',.3),P.mid]);g.fill();
      poly(g,[[x-w*.25,hz-h*.7],[x,hz-h],[x+w*.3,hz-h*.62],[x+w*.05,hz-h*.5]]);g.fillStyle='#ffffffcc';g.fill();g.strokeStyle='#7a9ab855';g.lineWidth=1;g.beginPath();g.moveTo(x,hz-h);g.lineTo(x+w*.1,hz-h*.2);g.stroke()}
    for(let i=0;i<8;i++){const x=R()*W;pine(g,x,hz+2+R()*H*.02,(.5+R()*.5)*S*1.3,'#6f94a8')}
    range(g,R,W,hz+1,H*.04,P.mid,.7,'#dff2ff')},
  erde(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;
    for(let i=0;i<4;i++){const x=W*(.08+i*.26)+R()*W*.08,h=H*(.12+R()*.14),w=h*(.8+R()*.6),top=hz-h;
      g.beginPath();g.moveTo(x-w,hz+2);g.lineTo(x-w*.85,top+h*.35);g.lineTo(x-w*.7,top+h*.3);g.lineTo(x-w*.62,top);g.lineTo(x+w*.5,top);g.lineTo(x+w*.6,top+h*.32);g.lineTo(x+w*.85,top+h*.4);g.lineTo(x+w,hz+2);g.closePath();
      g.fillStyle=lg(g,x-w,0,x+w,0,[shade(P.mid,.12),P.mid,shade(P.mid,-.3)]);g.fill();g.strokeStyle='#00000030';g.lineWidth=1;
      for(let k=1;k<4;k++){g.beginPath();g.moveTo(x-w*(1-k*.06),top+h*k*.24);g.lineTo(x+w*(1-k*.06),top+h*k*.24);g.stroke()}}
    for(let i=0;i<6;i++){const x=R()*W;spike(g,x,hz+2,(3+R()*4)*S,(30+R()*50)*S,mixHex(P.mid,P.far,.3),null)}
    range(g,R,W,hz+1,H*.045,P.mid,.7,'#c89a60')}};

const PROPS={
  hain(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;tree(g,W*.02,hz+H*.09,2.6*S,'#2f5a36');pine(g,W*.93,hz+H*.05,2*S,'#2a4d32');tree(g,W*1.02,hz+H*.1,2.4*S,'#355f3a');
    for(let i=0;i<5;i++)mush(g,R()<.5?W*(.02+R()*.07):W*(.91+R()*.07),H*(.88+R()*.1),S*(.8+R()*.6));
    leaves(g,0,0,W*.4,H*.1,'#13291a',R);leaves(g,W,0,W*.34,H*.09,'#13291a',R)},
  glut(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;spike(g,W*.03,hz+H*.11,W*.09,H*.2,'#2a1210','#ff7a2a');spike(g,W*.97,hz+H*.1,W*.1,H*.17,'#2a1210','#ff7a2a');
    spike(g,W*.86,hz+H*.05,W*.05,H*.09,'#3a1812');for(let i=0;i<5;i++)spike(g,W*(i/4),-2,W*(.04+R()*.05),H*(.05+R()*.07),'#160806',null,true)},
  flut(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;column(g,W*.03,hz+H*.14,13*S,150*S,'#e2eaec','#7a8a90',true);column(g,W*.96,hz+H*.12,11*S,120*S,'#e2eaec','#7a8a90',false);
    for(let i=0;i<6;i++){const x=R()<.5?W*R()*.12:W*(.88+R()*.12),y=H*(.86+R()*.12);g.strokeStyle=['#2a8a6a','#3aa07a','#1f6a50'][i%3];g.lineWidth=2.5*S;g.lineCap='round';
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+8*S,y-14*S,x-2*S,y-28*S);g.stroke()}
    for(let i=0;i<4;i++){g.fillStyle=['#ffd0c0','#ffe8d0'][i%2];const x=W*(.1+R()*.8),y=H*(.9+R()*.08);g.beginPath();g.arc(x,y,3*S,Math.PI,0);g.fill()}},
  sturm(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;crystal(g,W*.03,hz+H*.12,9*S,70*S,'#8a7aff');crystal(g,W*.07,hz+H*.13,6*S,42*S,'#b0a4ff');
    crystal(g,W*.95,hz+H*.1,10*S,80*S,'#8a7aff');crystal(g,W*.9,hz+H*.11,5*S,36*S,'#fff4a8');spike(g,W*.98,hz+H*.12,W*.06,H*.08,'#2a2c44')},
  licht(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;column(g,W*.03,hz+H*.16,14*S,240*S,'#fbf3e0','#c4ae84',false);column(g,W*.97,hz+H*.16,14*S,240*S,'#fbf3e0','#c4ae84',false);
    g.fillStyle='#ffffff55';for(let i=0;i<14;i++){const x=R()*W,y=hz+H*(.08+R()*.5);ell(g,x,y,2*S,1*S)}},
  schatten(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;deadTree(g,W*.03,hz+H*.12,2*S,'#0c0716',R);deadTree(g,W*.97,hz+H*.1,1.7*S,'#0c0716',R);
    for(let i=0;i<5;i++)grave(g,R()<.5?W*(.04+R()*.1):W*(.86+R()*.1),hz+H*(.06+R()*.1),S*(.8+R()*.5),'#4a3e5e')},
  frost(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;crystal(g,W*.03,hz+H*.12,9*S,78*S,'#8ad4ff');crystal(g,W*.075,hz+H*.13,6*S,46*S,'#d8f4ff');
    crystal(g,W*.95,hz+H*.1,10*S,86*S,'#8ad4ff');crystal(g,W*.9,hz+H*.11,5*S,40*S,'#ffffff');pine(g,W*.98,hz+H*.12,1.9*S,'#7aa0b8');
    g.fillStyle='#ffffffcc';for(let i=0;i<6;i++){const x=R()<.5?W*R()*.14:W*(.86+R()*.14);ell(g,x,H*(.9+R()*.08),(10+R()*16)*S,(3+R()*3)*S)}},
  erde(g,R,W,H,hz,P,m){const S=Math.min(W,H)/420;
    for(const [x,y,w,h] of [[.03,.13,16,22],[.08,.15,10,14],[.95,.11,17,24],[.9,.13,9,13]]){const X=W*x,Y=hz+H*y;poly(g,[[X-w*S,Y],[X-w*.7*S,Y-h*S],[X-w*.1*S,Y-h*1.2*S],[X+w*.6*S,Y-h*.8*S],[X+w*S,Y]]);
      g.fillStyle=lg(g,0,Y-h*S,0,Y,['#a07048','#5a3a1c']);g.fill();g.strokeStyle='#1a0e06';g.lineWidth=1;g.stroke()}
    spike(g,W*.98,hz+H*.12,W*.06,H*.1,'#5a3a1c');for(let i=0;i<5;i++){g.fillStyle='#5a3a1c';ell(g,R()<.5?W*R()*.12:W*(.88+R()*.12),H*(.88+R()*.1),(5+R()*8)*S,(2+R()*3)*S)}}};

function ground(g,R,W,H,hz,P,el,m){const gy=m.gy||hz,pp=y=>(y-gy)/(H-gy);
  g.fillStyle=lg(g,0,gy,0,H,P.gr);g.fillRect(0,gy,W,H-gy);
  for(let i=0;i<16;i++){const k0=i/16,k1=(i+1)/16,y0=gy+(H-gy)*k0*k0,y1=gy+(H-gy)*k1*k1;g.fillStyle=i%2?'#ffffff05':'#0000000a';g.fillRect(0,y0,W,y1-y0)}
  const vy=gy-(H-gy)*.9,vx=W*.5;
  if(el==='licht'){g.strokeStyle='#a8946c50';g.lineWidth=1;for(let i=-12;i<=12;i++){g.beginPath();g.moveTo(vx+i*W*.06,gy);g.lineTo(vx+i*W*.06*((H-vy)/(gy-vy)),H);g.stroke()}
    for(let i=1;i<12;i++){const y=gy+(H-gy)*(i/12)**1.6;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
    g.fillStyle='#ffffff10';for(let i=0;i<30;i++){const y=gy+(H-gy)*R(),p=pp(y);g.beginPath();g.ellipse(R()*W,y,24*p+4,5*p+1,0,0,7);g.fill()}}
  if(el==='flut'){g.strokeStyle='#8a744a40';g.lineWidth=1.2;for(let i=0;i<24;i++){const y=gy+(H-gy)*R()**1.3;g.beginPath();for(let x=0;x<=W;x+=10)g.lineTo(x,y+Math.sin(x*.05+i)*2*pp(y)+1);g.stroke()}
    g.fillStyle=lg(g,0,gy,0,gy+H*.03,['#00000030','#0000']);g.fillRect(0,gy,W,H*.03)}
  if(el!=='licht'&&el!=='flut')for(let i=0;i<28;i++){const y=gy+(H-gy)*(.05+R()*.95),p=pp(y),x=R()*W,w=(20+R()*40)*p+4;g.fillStyle=R()<.55?'#00000024':'#ffffff10';g.beginPath();g.ellipse(x,y,w,w*.28,0,0,7);g.fill()}
  if(el==='glut'){m.cracks=[];for(let i=0;i<10;i++){let x=R()*W,y=gy+(H-gy)*(.12+R()*.88);const pts=[[x,y]];for(let j=0;j<5;j++){x+=(R()-.3)*30*pp(y)+8;y+=(R()-.5)*8;pts.push([x,y])}m.cracks.push(pts)}
    g.save();g.strokeStyle='#ff6a1a';g.shadowColor='#ff4a0a';g.shadowBlur=8;g.lineWidth=1.6;for(const c of m.cracks){g.beginPath();c.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}g.restore()}
  for(let i=0;i<260;i++){const y=gy+(H-gy)*R()**.8,p=pp(y),x=R()*W,r=(.6+R()*1.8)*(.3+p*1.4);g.fillStyle=R()<.5?hexA(shade(P.gr[1],-.35),.55):hexA(shade(P.gr[0],.25),.4);g.beginPath();g.ellipse(x,y,r*1.6,r*.8,0,0,7);g.fill()}
  if(el==='hain'){g.lineWidth=1;for(let i=0;i<200;i++){const y=gy+(H-gy)*R()**.7,p=pp(y),x=R()*W,h=(2+R()*4)*(.3+p*1.5);g.strokeStyle=R()<.5?'#3d7a2a':'#a6d870';
      g.beginPath();g.moveTo(x-h*.4,y-h);g.lineTo(x,y);g.lineTo(x+h*.4,y-h*.9);g.moveTo(x,y);g.lineTo(x,y-h*1.1);g.stroke()}
    for(let i=0;i<34;i++){const y=gy+(H-gy)*R(),p=pp(y);g.fillStyle=['#ffe27a','#ff9ad0','#ffffff','#9ad0ff'][i%4];ell(g,R()*W,y,1.2+p*2,1.2+p*2)}}
  if(el==='schatten'){for(let i=0;i<40;i++){const y=gy+(H-gy)*R(),p=pp(y);g.fillStyle='#d8c8f022';ell(g,R()*W,y,1+p*1.5,.6+p)}}
  if(el==='frost'){for(let i=0;i<46;i++){const y=gy+(H-gy)*R()**.8,p=pp(y);g.fillStyle=R()<.6?'#ffffff88':'#9ac4e033';g.beginPath();g.ellipse(R()*W,y,(14+R()*40)*p+3,(3+R()*5)*p+1,0,0,7);g.fill()}
    g.strokeStyle='#7aa8d044';g.lineWidth=1;for(let i=0;i<9;i++){let x=R()*W,y=gy+(H-gy)*(.1+R()*.9);g.beginPath();g.moveTo(x,y);for(let j=0;j<5;j++){x+=(R()-.5)*34*pp(y);y+=(R()-.3)*8;g.lineTo(x,y)}g.stroke()}
    g.fillStyle='#fff';for(let i=0;i<50;i++){const y=gy+(H-gy)*R(),p=pp(y);ell(g,R()*W,y,.6+p*.8,.6+p*.8)}}
  if(el==='erde'){g.strokeStyle='#2a160a66';g.lineWidth=1.4;for(let i=0;i<12;i++){let x=R()*W,y=gy+(H-gy)*(.12+R()*.88);g.beginPath();g.moveTo(x,y);for(let j=0;j<6;j++){x+=(R()-.5)*30*pp(y)+4;y+=(R()-.4)*9*pp(y);g.lineTo(x,y)}g.stroke()}
    for(let i=0;i<60;i++){const y=gy+(H-gy)*R()**.8,p=pp(y),r=(1.2+R()*3)*(.4+p);g.fillStyle=R()<.5?'#e8c48a55':'#3a24144a';ell(g,R()*W,y,r*1.5,r)}}
  const q=g.createRadialGradient(W*.52,H*.76,0,W*.52,H*.76,W*.62);q.addColorStop(0,hexA(P.hi,.16));q.addColorStop(1,hexA(P.hi,0));g.fillStyle=q;g.fillRect(0,gy,W,H-gy);
  g.fillStyle=lg(g,0,gy,0,gy+H*.05,[hexA(P.fog,.4),hexA(P.fog,0)]);g.fillRect(0,gy,W,H*.05)}

function paintScene(g,el,ri,W,H){
  const P=SCN[el]||SCN.hain,R=rng(ri*977+el.length*31+5),hz=H*.43,m={hz};
  const night=el==='schatten'||el==='sturm'||el==='aether',dusk=!night&&el!=='glut'&&ri%4===3;
  g.fillStyle=lg(g,0,0,0,hz+8,P.sky);g.fillRect(0,0,W,hz+8);
  if(night){g.fillStyle='#fff';for(let i=0;i<110;i++){const x=R()*W,y=R()*hz*.92,r=R()*1.2+.3;g.globalAlpha=.25+R()*.75;ell(g,x,y,r,r)}g.globalAlpha=1}
  const sx=W*(.6+R()*.28),sy=hz*(el==='licht'?.26:.3);m.sun={x:sx,y:sy};
  if(night){const r=Math.min(W,H)*(el==='schatten'?.11:.065);glow(g,sx,sy,r*3.4,P.hi,.32);g.fillStyle=lg(g,sx-r,sy-r,sx+r,sy+r,['#ffffff',el==='schatten'?'#d8c8f0':'#c8d0ff']);ell(g,sx,sy,r,r);
    g.fillStyle='#00000020';ell(g,sx-r*.3,sy-r*.2,r*.22,r*.22);ell(g,sx+r*.35,sy+r*.25,r*.16,r*.16);ell(g,sx+r*.1,sy-r*.45,r*.1,r*.1);m.moonR=r}
  else if(el==='glut'){glow(g,W*.5,hz,W*.95,'#ff5a1a',.45)}
  else{const r=Math.min(W,H)*.065;glow(g,sx,sy,r*6,P.hi,.6);g.fillStyle='#fffef4';ell(g,sx,sy,r,r)}
  const cc=night?'#8a7aa8':el==='glut'?'#3a1210':el==='erde'?'#e8c898':'#ffffff';
  for(let i=0;i<(el==='licht'?4:6);i++)cloud(g,R()*W,hz*(.1+R()*.55),W*(.14+R()*.16),cc,night?.22:el==='glut'?.55:.6,R);
  range(g,R,W,hz+4,H*(.16+R()*.07),mixHex(P.far,P.sky[P.sky.length-1],.5),.6);
  range(g,R,W,hz+6,H*(.09+R()*.05),P.far,.55);
  g.fillStyle=lg(g,0,hz-H*.09,0,hz+4,[hexA(P.fog,0),hexA(P.fog,.45)]);g.fillRect(0,hz-H*.09,W,H*.09+4);
  SCENE[el](g,R,W,H,hz,P,m);
  ground(g,R,W,H,hz,P,el,m);
  PROPS[el](g,R,W,H,hz,P,m);
  if(dusk){g.save();g.globalCompositeOperation='multiply';g.globalAlpha=.5;g.fillStyle=lg(g,0,0,0,H,['#ff9a7a','#d08ab0','#8a6ab0']);g.fillRect(0,0,W,H);g.restore()}
  if(ri>=12){g.fillStyle=`rgba(8,4,20,${Math.min(.3,(ri-11)*.022)})`;g.fillRect(0,0,W,H)}
  const v=g.createRadialGradient(W/2,H*.6,Math.min(W,H)*.35,W/2,H*.6,Math.max(W,H)*.85);v.addColorStop(0,'#0000');v.addColorStop(1,'#000000b0');g.fillStyle=v;g.fillRect(0,0,W,H);
  g.fillStyle=lg(g,0,H*.9,0,H,['#0000','#00000088']);g.fillRect(0,H*.9,W,H*.1);
  return m}
function animScene(c,t,el,W,H,m){const P=SCN[el]||SCN.hain;c.save();
  if(el==='hain'&&GQ<2){c.globalCompositeOperation='lighter';for(let i=0;i<4;i++){const a=.05+.03*Math.sin(t*.7+i*1.7),x=W*(.05+i*.22);c.fillStyle=lg(c,x,0,x+W*.3,H*.85,[hexA(P.hi,a),hexA(P.hi,0)]);poly(c,[[x,0],[x+W*.08,0],[x+W*.4,H*.86],[x+W*.24,H*.86]]);c.fill()}
    for(let i=0;i<10;i++){const x=((i*71.3+Math.sin(t*.6+i)*30)%W+W)%W,y=m.hz+H*.08+((i*43)%45)/100*H+Math.sin(t*1.3+i*2)*12,a=.5+.5*Math.sin(t*3+i);glow(c,x,y,7,'#d6ff9a',a*.5);c.fillStyle=hexA('#f6ffd0',a);ell(c,x,y,1.3,1.3)}}
  if(el==='glut'&&m.cr){c.globalCompositeOperation='lighter';const pu=.5+.5*Math.sin(t*2.2);glow(c,m.cr.x,m.cr.y,m.cr.w*4.5,'#ff6a1a',.22+.2*pu);
    if(m.cracks){c.strokeStyle=hexA('#ffb24a',.2+.35*pu);c.lineWidth=2.5;for(const cr of m.cracks){c.beginPath();cr.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}}
    c.globalCompositeOperation='source-over';for(let i=0;i<(GQ<2?8:3);i++){const k=(t*.1+i/8)%1,x=m.cr.x+Math.sin(i*3+t*.3)*10+k*40,y=m.cr.y-k*H*.28,r=6+k*44;c.fillStyle=`rgba(46,26,26,${.42*(1-k)})`;ell(c,x,y,r,r*.8)}}
  if(el==='flut'&&m.sea){const {y0,y1}=m.sea;c.globalCompositeOperation='lighter';for(let i=0;i<34;i++){const y=y0+(y1-y0)*((i*37%100)/100)**1.3,p=(y-y0)/(y1-y0),x=((i*53.7+t*(6+p*14))%(W+40))-20,a=.12+.25*Math.max(0,Math.sin(t*2+i));
      c.fillStyle=`rgba(255,255,255,${a})`;c.fillRect(x,y,4+p*14,1+p)}
    c.globalCompositeOperation='source-over';c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=2;c.beginPath();for(let x=0;x<=W;x+=8)c.lineTo(x,y1+1.5+Math.sin(x*.06+t*1.6)*1.6+Math.sin(t*.8)*1.4);c.stroke()}
  if(el==='sturm'&&m.rocks)for(const r of m.rocks)island(c,r.x,r.y+Math.sin(t*.8+r.p)*6*r.s,r.s,P);
  if((el==='licht'||el==='flut'||el==='hain')&&m.sun&&GQ<2&&el!=='hain'){c.save();c.globalCompositeOperation='lighter';c.translate(m.sun.x,m.sun.y);c.rotate(t*.04);
    for(let i=0;i<10;i++){c.rotate(Math.PI/5);c.fillStyle=lg(c,0,0,0,H*.9,[hexA(P.hi,el==='licht'?.07:.05),hexA(P.hi,0)]);poly(c,[[0,0],[-W*.06,H*.9],[W*.06,H*.9]]);c.fill()}c.restore()}
  if(el==='schatten'){if(m.moonR)glow(c,m.sun.x,m.sun.y,m.moonR*(2.4+.3*Math.sin(t*1.2)),'#e8d8ff',.12);
    for(let i=0;i<3;i++){const x=((t*(8+i*5)+i*W*.45)%(W*1.6))-W*.3,y=m.hz+H*(.1+i*.17);c.save();c.translate(x,y);c.scale(1,.22);glow(c,0,0,W*.55,'#8c6ebe',.2);c.restore()}}
  if(el==='frost'&&GQ<2){c.globalCompositeOperation='lighter';for(let i=0;i<3;i++){const y0=H*(.1+i*.07),a=.07+.04*Math.sin(t*.6+i*2);c.fillStyle=lg(c,0,y0,0,y0+H*.3,[hexA(['#8affd8','#8ad0ff','#c8a0ff'][i],0),hexA(['#8affd8','#8ad0ff','#c8a0ff'][i],a),hexA(['#8affd8','#8ad0ff','#c8a0ff'][i],0)]);
      c.beginPath();c.moveTo(0,y0+Math.sin(t*.5+i)*12);for(let x=0;x<=W;x+=W/12)c.lineTo(x,y0+Math.sin(x*.012+t*.7+i*1.7)*H*.05);for(let x=W;x>=0;x-=W/12)c.lineTo(x,y0+H*.26+Math.sin(x*.01+t*.5+i)*H*.04);c.closePath();c.fill()}
    for(let i=0;i<10;i++){const x=(i*113.7+Math.sin(t*.5+i)*8)%W,y=m.hz+H*(.08+((i*37)%50)/100*.5),a=.3+.7*Math.max(0,Math.sin(t*2.2+i*1.9));star4(c,x,y,1+a*2.2,hexA('#ffffff',a))}}
  if(el==='erde'&&GQ<2){c.globalCompositeOperation='source-over';for(let i=0;i<5;i++){const x=((t*(5+i*2)+i*W*.4)%(W*1.5))-W*.25,y=m.hz+H*(.12+i*.11);c.fillStyle=`rgba(220,180,120,${.1+i*.01})`;ell(c,x,y,W*.22,H*.03)}
    for(let i=0;i<7;i++){const x=(i*97.1+t*14)%W,y=m.hz+H*(.1+((i*41)%60)/100*.6)+Math.sin(t+i)*4;c.fillStyle='#e8c48a99';ell(c,x,y,1.6,1.2)}}
  if(EX.anim[el]){c.save();EX.anim[el](c,t,W,H,m,P);c.restore()}
  c.globalCompositeOperation='lighter';const n=GQ===2?6:GQ===1?10:14;
  for(let i=0;i<n;i++){const px=(i*97.3+t*(6+i%5*3))%(W+20)-10,py=H*(.1+((i*53)%70)/100)+Math.sin(t+i)*6,a=.2+.35*Math.abs(Math.sin(t*1.3+i));c.fillStyle=hexA(P.acc,a);ell(c,px,py,1.5,1.5)}
  c.restore()}
const BGC=new Map();

/* Pixel-Art-Hintergründe: 12 Schauplätze, je nach Element, Region und Stufe gewählt */
/* Hintergründe werden erst geladen, wenn eine Stufe sie braucht (pbImg), und vor dem Kampf vorbereitet (warmStageArt). */
/* Hintergrund-Bilder: Map mit Obergrenze (in guard.js angemeldet, ältester zuerst). Das gerade benutzte Bild rückt nach hinten (nur beim Wechsel). */
const PBI=new Map();let PBLAST=-1;
function pbImg(i){let im=PBI.get(i);if(!im){im=new Image();im.src='img/bg_'+i+'.png';PBI.set(i,im);PBLAST=i}
  else if(i!==PBLAST){PBI.delete(i);PBI.set(i,im);PBLAST=i}return im}
const PBG={glut:[4,11,7,0,10,8],flut:[3,6,9,1,2,7],hain:[9,2,8,1,6,3],sturm:[6,8,1,3,5,9],licht:[1,8,6,3,9,2],schatten:[5,10,2,0,8,11],frost:[3,1,3,6,3,8],erde:[8,7,11,1,4,9],zeit:[6,1,3,9,2,8],aether:[6,3,2,10,5,1],seuche:[9,8,2,5,10,11]};
const PBM={0:['#ff7a2a',1],1:['#ffb050',1],2:['#b070ff',0],3:['#6ad0ff',0],4:['#ff8a2a',1],5:['#ff6a3a',1],6:['#5ab0ff',0],7:['#ff4a3a',1],8:['#ffa060',1],9:['#7affd8',0],10:['#ff7a3a',1],11:['#ff8a2a',1]};
function pbgIdx(s){const el=s.el||'glut',L=PBG[el]||PBG.glut,lv=(s.L|0)||1,per=typeof PER==='number'?PER:20,ri=s.ri==null?lv:s.ri,boss=s.named||(s.kind==='main'&&lv%per===0);
  if(boss&&(el==='glut'||el==='schatten'))return el==='glut'?0:10;return L[(ri*2+Math.floor((lv-1)%per/4))%L.length]}
const PBC=new Map();
/* Der statische Teil (Bild, gespiegelter Boden, Abdunkelung) wird einmal pro Szene und Größe gebacken.
   Pro Bild bleibt dann ein Zeichenvorgang statt etwa dreieinhalb Bildschirmflächen. */
function pbgBake(im,i,W,H,d){const cv=document.createElement('canvas');cv.width=Math.max(1,Math.ceil(W*d));cv.height=Math.max(1,Math.ceil(H*d));const c=cv.getContext('2d',{alpha:false});c.scale(d,d);
  const sc=Math.max(W/128,H*.5/128),dw=128*sc,dh=128*sc,x0=(W-dw)/2;c.imageSmoothingEnabled=false;c.drawImage(im,x0,0,dw,dh);
  if(dh<H){const rows=14,sh=rows*sc;let y=dh,k=0;while(y<H-.5){c.save();c.beginPath();c.rect(0,y,W,sh);c.clip();c.translate(0,y+(k%2?0:sh));c.scale(1,k%2?1:-1);c.drawImage(im,0,128-rows,128,rows,x0,0,dw,sh);c.restore();y+=sh;k++}}
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(4,6,16,.34)');g.addColorStop(.45,'rgba(4,6,16,.06)');g.addColorStop(1,'rgba(4,6,16,.3)');c.fillStyle=g;c.fillRect(0,0,W,H);
  if(dh<H){const g2=c.createLinearGradient(0,dh*.9,0,H);g2.addColorStop(0,'rgba(4,6,16,0)');g2.addColorStop(1,'rgba(4,6,16,.38)');c.fillStyle=g2;c.fillRect(0,dh*.9,W,H-dh*.9)}
  return{cv,dh}}
const PBL={i:-1,W:0,H:0,d:0,B:null};   /* zuletzt benutzter Hintergrund: im Bild kein Schlüssel-Text */
function drawPixBg(c,t,W,H,s){if(save.opt.pbg===0||!(W>=2&&H>=2))return false;const i=pbgIdx(s),im=pbImg(i);if(!im.complete||!im.naturalWidth)return false;
  const d=Math.max(.5,(c.canvas.width||W)/W),dq=Math.round(d*100);let B=PBL.B;
  if(PBL.i!==i||PBL.W!==W||PBL.H!==H||PBL.d!==dq||!B){const key=i+'|'+W+'|'+H+'|'+dq;B=PBC.get(key);
    if(!B){if(PBC.size>=5)PBC.clear();B=pbgBake(im,i,W,H,d);PBC.set(key,B)}PBL.i=i;PBL.W=W;PBL.H=H;PBL.d=dq;PBL.B=B}
  c.save();c.imageSmoothingEnabled=false;c.drawImage(B.cv,0,0,W,H);
  const [col,warm]=PBM[i]||['#ffffff',0];
  /* Farbpuls nur über der Szene (oben), nicht über den ganzen Bildschirm */
  if(GQ<2){c.globalCompositeOperation='lighter';c.globalAlpha=.05+.035*Math.sin(t*(warm?7:2.4)+i);c.fillStyle=col;c.fillRect(0,0,W,Math.min(H,B.dh))}
  /* Pixel-Funken, die aufsteigen oder schweben */
  c.globalCompositeOperation='lighter';c.globalAlpha=.8;const n=GQ>=2?0:GQ===1?7:12;for(let k=0;k<n;k++){const u=((t*(.05+(k%4)*.02)+k*.137)%1),x=((k*97+i*31)%100)/100*W+Math.sin(t*1.2+k)*10,y=warm?H*(1-u):H*(.2+((k*53)%60)/100)+Math.sin(t*.9+k*2)*14,sz=2+(k%3);c.fillStyle=k%3?col:'#ffffff';c.globalAlpha=(warm?Math.sin(u*Math.PI):.4+.4*Math.sin(t*2+k))*.8;c.fillRect(Math.round(x/2)*2,Math.round(y/2)*2,sz,sz)}
  c.restore();return true}
function drawBg(c,t,el,ri,W,H){
  if(!(W>=2&&H>=2))return;
  const d=BGD||c.getTransform().a||1,key=el+'|'+ri+'|'+Math.round(W)+'|'+Math.round(H)+'|'+d;let e=BGC.get(key);
  if(!e){if(BGC.size>5)BGC.clear();const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(W*d));cv.height=Math.max(1,Math.round(H*d));
    const g=cv.getContext('2d');g.scale(d,d);g.lineJoin='round';e={cv,m:paintScene(g,el,ri,W,H)};BGC.set(key,e)}
  c.drawImage(e.cv,0,0,W,H);animScene(c,t,el,W,H,e.m);
}

/* Porträts (zwischengespeichert) */
const PCACHE=new Map();const PLO={s:1,x:0,y:0};
const pKey=(h,big)=>h.id+'e'+(h.ev||0)+(big?'b':'')+(artOn()?'A':'D');
const portraitCached=(h,big)=>PCACHE.has(pKey(h,big));
function portraitURL(h,big){const key=pKey(h,big);if(PCACHE.has(key))return PCACHE.get(key);
  const S=big?440:180,cv=document.createElement('canvas');cv.width=cv.height=S;const c=cv.getContext('2d'),E=ELEM[h.el];
  if(!big){const g=c.createRadialGradient(S/2,S*.4,4,S/2,S/2,S*.75);g.addColorStop(0,E.c);g.addColorStop(1,E.d);c.fillStyle=g;c.fillRect(0,0,S,S);
    drawHero(c,{...h,i:0},S/2,S*(artOn()?1.2:1.13),S/(artOn()?92:76),1.2)}
  else if(typeof HLAY!=='undefined'){const b=HLAY.box(h);HLAY.fit(PLO,b,0,0,S,S,{ref:HLAY.REF[HLAY.mode()],bs:.85,pad:.04});drawHero(c,{...h,i:0},PLO.x,PLO.y,PLO.s,1.2)}   /* ganze Figur im Quadrat, nichts abgeschnitten (Patch 0.6) */
  else drawHero(c,{...h,i:0},S/2,S*.93,S/(artOn()?150:118),1.2);
  let u;try{u=cv.toDataURL('image/webp',.9);if(u.slice(5,15)!=='image/webp')u=cv.toDataURL('image/png')}catch(e){const o=ARTOFF;ARTOFF=true;PCACHE.delete(key);u=portraitURL(h,big);ARTOFF=o;return u}PCACHE.set(key,u);return u}

/* Ausrüstungs-Symbole */
const ICACHE=new Map();
function itemURL(it){const key=it.t+it.r+(it.t==='elem'?it.el||'':'');if(ICACHE.has(key))return ICACHE.get(key);
  const S=96,cv=document.createElement('canvas');cv.width=cv.height=S;const c=cv.getContext('2d'),I=ITEMS[it.t],rc=RAR[it.r].c;
  const g=c.createRadialGradient(S/2,S/2,4,S/2,S/2,S*.7);g.addColorStop(0,shade(rc,-.2));g.addColorStop(1,'#0c0f1e');c.fillStyle=g;c.fillRect(0,0,S,S);
  c.translate(S/2,S/2);c.scale(S/48,S/48);c.lineJoin='round';c.lineCap='round';
  if(it.r>=10){/* Prestige-Rahmen: Zackenkranz in Stufenfarbe, mehr Zacken je Stufe, dunkle Kontur */
    const n=6+(it.r-10)*3;c.beginPath();for(let i=0;i<n*2;i++){const a=i/(n*2)*Math.PI*2-Math.PI/2,rr=i%2?19.5:23.5;c.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}c.closePath();
    c.fillStyle=shade(rc,-.55);c.fill();c.lineWidth=1.2;c.strokeStyle=rc;c.stroke();c.beginPath();c.arc(0,0,18.5,0,7);c.fillStyle='#0c0f1e';c.fill();c.strokeStyle=shade(rc,.2);c.lineWidth=.8;c.stroke()}
  if(GEAR.isAe(it.r)){/* Äther-Rahmen (Block 2, §120): Doppelring in Äther-Cyan und Violett um den Zackenkranz, je Stufe über 14 eine Rune (1–6), dunkle Kontur.
      Einmal gezeichnet und wie jedes Symbol im begrenzten ICACHE gemerkt (Schlüssel Teil+Stufe), keine neuen Bilder. */
    const k=it.r-GEAR.CLS_R;c.lineWidth=2.2;c.strokeStyle='#0c0f1e';c.beginPath();c.arc(0,0,22.6,0,7);c.stroke();
    c.lineWidth=1.1;c.strokeStyle='#7cf3ff';c.beginPath();c.arc(0,0,22.6,-2.2,1.0);c.stroke();c.strokeStyle='#c58cff';c.beginPath();c.arc(0,0,22.6,1.0,4.1);c.stroke();
    for(let i=0;i<k;i++){const a=-Math.PI/2+(i-(k-1)/2)*.42;c.save();c.translate(Math.cos(a)*22.6,Math.sin(a)*22.6);c.rotate(a+Math.PI/2);
      poly(c,[[0,-3],[2.2,0],[0,3],[-2.2,0]]);F(c,i%2?'#c58cff':'#7cf3ff',.7);c.restore()}}
  c.save();c.shadowColor=I.c;c.shadowBlur=8;
  if(it.t==='atk'){c.strokeStyle=OL;c.lineWidth=7;c.beginPath();c.arc(0,4,11,0,7);c.stroke();c.strokeStyle=GOLD[1];c.lineWidth=4.5;c.stroke();poly(c,[[0,-16],[6,-8],[0,-2],[-6,-8]]);F(c,lg(c,0,-16,0,-2,['#fff',I.c,shade(I.c,-.5)]),1.2)}
  else if(it.t==='hp'){c.strokeStyle=GOLD[1];c.lineWidth=1.6;c.beginPath();c.moveTo(-12,-18);c.quadraticCurveTo(0,-2,12,-18);c.stroke();
    c.beginPath();c.moveTo(0,16);c.bezierCurveTo(-16,4,-14,-10,-6,-10);c.quadraticCurveTo(-1,-10,0,-5);c.quadraticCurveTo(1,-10,6,-10);c.bezierCurveTo(14,-10,16,4,0,16);F(c,lg(c,0,-10,0,16,['#d6ffe0',I.c,'#166a3a']),1.3)}
  else if(it.t==='def'){c.beginPath();c.moveTo(-14,-16);c.lineTo(14,-16);c.lineTo(14,-2);c.quadraticCurveTo(12,10,0,17);c.quadraticCurveTo(-12,10,-14,-2);c.closePath();F(c,lg(c,-14,-16,14,17,STEEL),1.3);
    rr(c,-2,-13,4,26,1);F(c,GOLD[1],.8);rr(c,-11,-6,22,4,1);F(c,GOLD[1],.8)}
  else if(it.t==='crit'){c.rotate(-.6);c.beginPath();c.moveTo(0,-20);c.bezierCurveTo(10,-10,9,8,0,18);c.bezierCurveTo(-9,8,-10,-10,0,-20);F(c,lg(c,0,-20,0,18,['#fff',I.c,'#a8780a']),1.2);
    c.strokeStyle='#7a5a0a';c.lineWidth=1;c.beginPath();c.moveTo(0,-16);c.lineTo(0,22);c.stroke()}
  else if(it.t==='gauge'){poly(c,[[0,-20],[9,-6],[6,14],[0,20],[-6,14],[-9,-6]]);F(c,lg(c,-9,-20,9,20,['#fff',I.c,'#3a1d78']),1.3);c.strokeStyle='#ffffffaa';c.lineWidth=1;c.beginPath();c.moveTo(0,-20);c.lineTo(0,20);c.stroke()}
  else if(it.t==='heal'){c.beginPath();c.moveTo(-11,-14);c.lineTo(11,-14);c.quadraticCurveTo(11,2,2,4);c.lineTo(2,11);c.lineTo(8,15);c.lineTo(-8,15);c.lineTo(-2,11);c.lineTo(-2,4);c.quadraticCurveTo(-11,2,-11,-14);c.closePath();F(c,lg(c,0,-14,0,15,GOLD),1.2);
    c.beginPath();c.moveTo(-9,-11);c.lineTo(9,-11);c.quadraticCurveTo(8,0,0,1);c.quadraticCurveTo(-8,0,-9,-11);F(c,lg(c,0,-11,0,1,['#e6fff0',I.c,'#167a44']),.8)}
  else if(it.t==='shld'){poly(c,[[0,-18],[15,-9],[15,8],[0,18],[-15,8],[-15,-9]]);F(c,lg(c,-15,-18,15,18,['#e8f6ff',I.c,'#1d4a78']),1.3);
    c.strokeStyle='#ffffffcc';c.lineWidth=1.6;c.beginPath();c.moveTo(0,-10);c.lineTo(0,10);c.moveTo(-6,-4);c.lineTo(0,2);c.lineTo(6,-4);c.moveTo(-5,8);c.lineTo(5,8);c.stroke()}
  else if(it.t==='dot'){c.strokeStyle='#3d5a12';c.lineWidth=4;c.beginPath();c.arc(0,0,12,0,7);c.stroke();c.strokeStyle=I.c;c.lineWidth=2.4;c.stroke();
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2;c.save();c.rotate(a);poly(c,[[12,-2.4],[19,0],[12,2.4]]);F(c,'#e8ffb0',.8);c.restore()}poly(c,[[0,-6],[5,3],[-5,3]]);F(c,'#d4ff7a',.8)}
  else if(it.t==='spd'){c.rotate(-.35);for(let i=0;i<4;i++){c.beginPath();c.moveTo(-14+i*2,14-i*3);c.quadraticCurveTo(-6+i*4,-6-i*3,14-i,-14+i*5);c.quadraticCurveTo(0+i*2,-2,-14+i*2,14-i*3);F(c,lg(c,-14,14,14,-14,['#ffffff',I.c,'#6a8aa8']),.9)}}
  else if(it.t==='crd'){c.rotate(.7);poly(c,[[0,-21],[4,-6],[3,10],[0,13],[-3,10],[-4,-6]]);F(c,lg(c,-4,-21,4,13,STEEL),1.2);c.strokeStyle=I.c;c.lineWidth=1.4;c.beginPath();c.moveTo(0,-17);c.lineTo(0,8);c.stroke();
    rr(c,-8,11,16,3.5,1);F(c,GOLD[1],.9);rr(c,-1.8,14,3.6,7,1);F(c,'#5a2a2a',.8)}
  else if(it.t.indexOf('ap_')===0){poly(c,[[0,-21],[15,0],[0,21],[-15,0]]);F(c,lg(c,-15,-21,15,21,['#fff4d0',I.c,'#5a3a08']),1.3);poly(c,[[0,-9],[6,0],[0,9],[-6,0]]);F(c,lg(c,-6,-9,6,9,['#fff',I.c,'#3a2208']),1)}
  else if(it.t==='elem'){const E=ELEM[it.el]||ELEM.glut,ec=E.c;c.beginPath();c.arc(0,0,15,0,7);F(c,lg(c,-15,-15,15,15,['#fff4d0',GOLD[1],GOLD[2]||'#7a5010']),1.2);
    c.beginPath();c.arc(0,0,10.5,0,7);F(c,lg(c,0,-10,0,10,['#fff',ec,shade(ec,-.5)]),.9);poly(c,[[0,-7],[5,0],[0,7],[-5,0]]);F(c,'#ffffffdd',.6)}
  else{for(const [x,col] of [[-7,'#ff7a4a'],[7,'#4ade80']]){poly(c,[[x,-14],[x+8,-2],[x,12],[x-8,-2]]);F(c,lg(c,x,-14,x,12,['#fff',col,shade(col,-.5)]),1.2)}}
  c.restore();const u=cv.toDataURL('image/png');ICACHE.set(key,u);return u}

/* Wetter je Element */
function drawWeather(c,t,el,W,H){c.save();
  if(el==='glut'){for(let i=0;i<26;i++){const k=(t*.12+i*.037)%1,x=(i*73.7+Math.sin(t+i)*20)%W;c.globalAlpha=.8*(1-k);c.fillStyle=i%3?'#ff8a3a':'#ffd27a';ell(c,x,H*(1-k),1.8,1.8)}}
  else if(el==='flut'){c.strokeStyle='#bfe8ff66';c.lineWidth=1.2;for(let i=0;i<40;i++){const k=(t*1.3+i*.071)%1,x=(i*41.3)%W+k*14;c.beginPath();c.moveTo(x,k*H);c.lineTo(x-4,k*H+14);c.stroke()}}
  else if(el==='hain'){for(let i=0;i<14;i++){const k=(t*.09+i*.071)%1,x=(i*67.9)%W+Math.sin(t*1.5+i)*24;c.save();c.translate(x,k*H);c.rotate(t*2+i);c.globalAlpha=.75;c.fillStyle=i%2?'#6fd36a':'#c6e86a';ell(c,0,0,4,2);c.restore()}}
  else if(el==='sturm'){c.strokeStyle='#fff6b844';c.lineWidth=1;for(let i=0;i<30;i++){const k=(t*1.8+i*.071)%1,x=(i*53.1)%W+k*40;c.beginPath();c.moveTo(x,k*H);c.lineTo(x-10,k*H+18);c.stroke()}
    const fl=Math.sin(t*.9)>.985||Math.sin(t*1.37+1)>.99;if(fl){c.fillStyle='#fffbe03a';c.fillRect(0,0,W,H)}}
  else if(el==='frost'){for(let i=0;i<46;i++){const k=(t*.13+i*.0217)%1,x=(i*61.7)%W+Math.sin(t*1.1+i)*16;c.globalAlpha=.75*Math.sin(k*Math.PI)+.1;c.fillStyle='#ffffff';ell(c,x,k*H,1.2+(i%3)*.7,1.2+(i%3)*.7)}}
  else if(el==='erde'){c.strokeStyle='#e8c48a55';c.lineWidth=1;for(let i=0;i<26;i++){const k=(t*.7+i*.043)%1,y=(i*47.3)%H;c.beginPath();c.moveTo(k*W*1.3-W*.1,y);c.lineTo(k*W*1.3-W*.1+24,y+3);c.stroke()}
    for(let i=0;i<10;i++){const k=(t*.1+i*.1)%1;c.globalAlpha=.6*(1-k);c.fillStyle='#c89a5a';ell(c,(i*83.1)%W+k*40,H*(.9-k*.5),2,1.4)}}
  else if(el==='licht'){for(let i=0;i<18;i++){const x=(i*91.3+t*8)%W,y=(i*57.7+Math.sin(t+i)*12)%(H*.8);c.globalAlpha=.4+.4*Math.sin(t*3+i);star4(c,x,y,2+Math.sin(t*2+i),'#fff8d8')}}
  else if(EX.weather[el]){EX.weather[el](c,t,W,H)}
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

/* Karte 1.3: gemalte Regionskarte */
const MAPC=new Map();
function mapArt(el,ri,W,H,pts){const d=Math.min(2,window.devicePixelRatio||1),key=el+'|'+ri+'|'+W+'|'+H+'|'+d;if(MAPC.has(key))return MAPC.get(key);
  const cv=document.createElement('canvas');cv.width=Math.round(W*d);cv.height=Math.round(H*d);const g=cv.getContext('2d');g.scale(d,d);const P=SCN[el],R=rng(ri*977+13);
  g.fillStyle=lg(g,0,0,0,H,[P.gr[0],P.gr[1],P.gr[2]]);g.fillRect(0,0,W,H);
  for(let i=0;i<60;i++){const x=R()*W,y=R()*H,r=30+R()*90;const rg=g.createRadialGradient(x,y,0,x,y,r);rg.addColorStop(0,R()<.5?'#ffffff12':'#0000001c');rg.addColorStop(1,'#0000');g.fillStyle=rg;g.fillRect(x-r,y-r,r*2,r*2)}
  /* Fluss / Lava / Abgrund quer */
  const riv={hain:'#3a9cd8',glut:'#ff6a1a',flut:'#3ab0e8',sturm:'#141630',licht:'#9ad8ff',schatten:'#0a0414',frost:'#a8dcf0',erde:'#5a3a1c',zeit:'#26d9c0',aether:'#c040d8',seuche:'#7a9a1a'}[el];
  for(let n=0;n<3;n++){const y0=H*(.18+n*.3+R()*.06);g.beginPath();g.moveTo(-10,y0);const ys=[];for(let i=0;i<=8;i++){const yy=y0+Math.sin(i*.9+n)*30+(R()-.5)*14;ys.push(yy);g.lineTo(i*W/8,yy)}
    for(let i=8;i>=0;i--)g.lineTo(i*W/8,ys[i]+16+Math.sin(i)*3);g.closePath();g.save();if(el==='glut'){g.shadowColor='#ff8a3a';g.shadowBlur=18}g.fillStyle=lg(g,0,y0-30,0,y0+40,[riv,shade(riv,-.35)]);g.fill();
    g.strokeStyle=el==='glut'?'#ffd08a':'#ffffff66';g.lineWidth=1.5;g.stroke();g.restore()}
  /* Straße */
  g.lineCap='round';g.lineJoin='round';const road=()=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))};
  road();g.strokeStyle='#00000055';g.lineWidth=30;g.stroke();road();g.strokeStyle={hain:'#c8a46a',glut:'#5a3a2a',flut:'#f4e6c0',sturm:'#8a8eb0',licht:'#fff4d8',schatten:'#5a4a72',frost:'#eef8ff',erde:'#d0a870',zeit:'#e8f4e0',aether:'#f0d0f8',seuche:'#9a9a50'}[el];g.lineWidth=22;g.stroke();
  road();g.strokeStyle='#ffffff22';g.lineWidth=12;g.stroke();
  /* Deko abseits der Straße, nach y sortiert */
  const near=(x,y)=>pts.some(([px,py])=>Math.abs(py-y)<70&&Math.abs(px-x)<W*.17),items=[];
  for(let i=0;i<110;i++){const x=R()*W,y=R()*H;if(!near(x,y))items.push([x,y,R()])}items.sort((a,b)=>a[1]-b[1]);const S=.9;
  for(const [x,y,q] of items){g.fillStyle='#0000002a';ell(g,x,y+1,10,3);
    if(el==='hain'){q<.55?tree(g,x,y,S*(1+q),q<.3?'#2f6a36':'#3f7a3a'):q<.85?pine(g,x,y,S*1.4,'#2a5d32'):mush(g,x,y,S*.9)}
    else if(el==='glut'){q<.6?spike(g,x,y,10+q*14,22+q*30,'#2a1210',q<.3?'#ff7a2a':null):(g.save(),g.shadowColor='#ff7a2a',g.shadowBlur=10,g.fillStyle='#ff8a2a',ell(g,x,y,8+q*6,3+q*2),g.restore())}
    else if(el==='flut'){q<.35?column(g,x,y,5,30+q*40,'#e2eaec','#7a8a90',q<.2):q<.7?(g.fillStyle='#3aa07a',g.beginPath(),g.moveTo(x,y),g.quadraticCurveTo(x+6,y-12,x-2,y-22),g.lineTo(x+1,y),g.fill()):(g.fillStyle='#bfe8ff',ell(g,x,y,14,5),g.fillStyle='#ffffff88',ell(g,x-3,y-1,5,1.5))}
    else if(el==='sturm'){q<.6?crystal(g,x,y,4+q*5,18+q*30,q<.3?'#8a7aff':'#b0a4ff'):spike(g,x,y,12,16+q*10,'#2a2c44')}
    else if(el==='licht'){q<.4?column(g,x,y,5,30+q*50,'#fbf3e0','#c4ae84',q<.15):q<.8?(g.fillStyle='#7aa84a',ell(g,x,y-3,7,4),g.fillStyle='#fff',ell(g,x-2,y-5,1.4,1.4),ell(g,x+3,y-4,1.4,1.4)):(g.fillStyle='#ffffffaa',ell(g,x,y,2,2))}
    else if(el==='frost'){q<.45?crystal(g,x,y,4+q*5,20+q*30,q<.2?'#d8f4ff':'#8ad4ff'):q<.8?pine(g,x,y,S*1.3,'#7aa0b8'):(g.fillStyle='#ffffffcc',ell(g,x,y,12,4))}
    else if(el==='erde'){q<.5?spike(g,x,y,8+q*8,16+q*30,'#5a3a1c',null):(g.fillStyle='#8a6038',ell(g,x,y-2,9+q*6,5+q*3),g.fillStyle='#c89a5a88',ell(g,x-2,y-4,4,2))}
    else if(EX.mapdeco[el]){EX.mapdeco[el](g,x,y,q,S,R)}
    else{q<.5?deadTree(g,x,y,.7+q*.6,'#0c0716',R):grave(g,x,y,.8+q*.5,'#4a3e5e')}}
  const u=cv.toDataURL('image/jpeg',.86);MAPC.set(key,u);return u}
const MFC=new Map();
function mapFoeURL(t,el){const k=t+el;if(MFC.has(k))return MFC.get(k);const S=200,cv=document.createElement('canvas');cv.width=cv.height=S;const c=cv.getContext('2d'),B=FOES[t];
  drawFoe(c,{type:t,el,alpha:1,flash:0,i:0,r:B.r,named:1},S/2,S*.92,S/(B.r*2.7),1);const u=cv.toDataURL();if(!(typeof SBR!=='undefined'&&SBR.has(t)&&!SBR.ready(t)))MFC.set(k,u);return u}
