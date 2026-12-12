/* Beschwörungsportale: Auf dem Portalbild stehen die stärksten Helden, die man dort bekommen kann.
   Wischen oder die Pfeile wechseln das Portal, ein Tipp auf einen Helden öffnet seine Seite. */
let SHOW=[],SHOWKEY='',SHOWHIT=[],portalSwitch=0;
const PORD=['std','rate','el','weap','myth','sonder'];
const heroPow=h=>h.hp*.1+h.atk*2+h.def*1.5;
function portalCol(){
  const b=save.banner;
  return b==='rate'?'#ffd34a':b==='el'?ELEM[save.bel].c:b==='weap'?'#ff8f4a':b==='myth'?hueHex((Math.floor(time*10)*6)%360):b==='sonder'?'#58e0d0':null}
function hueHex(h){const f=n=>{const k=(n+h/30)%12,a=.85*Math.min(.62,1-.62);const v=.62-a*Math.max(-1,Math.min(k-3,Math.min(9-k,1)));return Math.round(v*255).toString(16).padStart(2,'0')};return'#'+f(0)+f(8)+f(4)}
function pickShow(){
  const b=save.banner;let pool;
  if(b==='rate')return featured().f5.slice(0,3);
  if(b==='sonder'){const o=[],seen=new Set();for(const h of SND.list().filter(h=>h.r===5).sort((a,c)=>heroPow(c)-heroPow(a))){if(seen.has(h.arch))continue;seen.add(h.arch);o.push(h);if(o.length===3)break}return o}
  if(b==='el')pool=BYR[5].filter(h=>h.el===save.bel);
  else if(b==='weap'){const k=weekWeap();pool=BYR[5].filter(h=>h.w===k)}
  else pool=BYR[5];
  pool=pool.slice().sort((a,c)=>heroPow(c)-heroPow(a));
  if(b==='std'||b==='myth'){const seen=new Set(),o=[];for(const h of pool){if(seen.has(h.el))continue;seen.add(h.el);o.push(h);if(o.length===3)break}return o}
  if(pool.length<3){const k=b==='weap'?weekWeap():null,more=BYR[4].filter(h=>b==='el'?h.el===save.bel:k?h.w===k:true).sort((a,c)=>heroPow(c)-heroPow(a));pool=pool.concat(more)}
  return pool.slice(0,3)}
function portalRefresh(){
  const key=save.banner+'|'+save.bel+'|'+weekNo();
  if(key!==SHOWKEY){SHOWKEY=key;SHOW=pickShow()}}
function portalMove(d){
  const i=PORD.indexOf(save.banner),n=PORD[(i+d+PORD.length)%PORD.length];
  save.banner=n;store();SFX.tap();portalSwitch=.5;renderSummon()}
const _drawAltar0=drawAltar;
/* Platzierung der drei Helden im Portal (ab Patch 0.6): gemeinsamer Maßstab, keine Figur über Titelleiste, Namensleiste oder Rand.
   Die Mitte ist die größte Figur; Seitenfiguren sind kleiner (pos[k].s). Gerechnet wird nur bei Änderung von Banner, Größe oder Grafik. */
const ALAY={sig:-1,s:1},ALT_H=.58;   // ALT_H: Anteil der Höhe, den eine Bezugsfigur einnimmt
function altarLay(W,H,order,pos){
  const m=HLAY.mode(),q=typeof GQ!=='undefined'?GQ:0,pl=typeof polLv==='function'?polLv():1,a=order[0],b=order[1],c=order[2];
  const sg=HLAY.sig(W,H,m,q*8+pl,a?a.id:-1,a?a.r:0,b?b.id:-1,b?b.r:0,c?c.id:-1,c?c.r:0,0,0);if(sg===ALAY.sig)return ALAY;
  const top=44,R=HLAY.REF[m];let s=H*ALT_H/(R.t+R.b*.3);
  for(let k=0;k<3;k++){const h=order[k];if(!h)continue;const bx=HLAY.box(h),p=pos[k];
    s=Math.min(s,HLAY.maxScale(bx,W*p.x,H*p.y,0,top,W,H,.3)/p.s)}
  ALAY.s=s;ALAY.sig=sg;return ALAY}
drawAltar=function(dt){
  _drawAltar0(dt);
  if(gate)return;
  const {W,H,d}=fit(altar),c=actx;c.setTransform(d,0,0,d,0,0);
  portalSwitch=Math.max(0,portalSwitch-dt);
  const B=BANN[save.banner],pc=portalCol()||'#e8c46a';
  const order=[SHOW[0],SHOW[1],SHOW[2]],pos=[{x:.5,y:.93,s:1,a:1},{x:.22,y:.88,s:.72,a:.95},{x:.78,y:.88,s:.72,a:.95}],s0=altarLay(W,H,order,pos).s;
  SHOWHIT=[];
  for(const k of [1,2,0]){const h=order[k];if(!h)continue;const p=pos[k];
    c.save();c.globalAlpha=Math.min(1,p.a*(1-portalSwitch*1.4));
    drawHero(c,{...h,i:k},W*p.x,H*p.y,s0*p.s,time+k*.8);c.restore();
    const hw=70*p.s*H/260,hh=124*p.s*s0;SHOWHIT.push({x0:W*p.x-hw,x1:W*p.x+hw,y0:H*p.y-hh,y1:H*p.y,h})}
  /* Titel */
  c.save();c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='rgba(8,6,20,.62)';c.fillRect(0,0,W,30);c.fillStyle=hexA(pc,.9);c.fillRect(0,29,W,1.5);
  c.font='800 15px "Cinzel", Georgia, serif';c.fillStyle='#ffe9a8';c.fillText(B.t+(save.banner==='el'?': '+ELEM[save.bel].n:save.banner==='weap'?': '+WK[weekWeap()].n:''),W/2,15);
  /* Namensleiste unter dem besten Helden */
  if(order[0]){const h=order[0];c.fillStyle='rgba(8,6,20,.7)';c.fillRect(0,H-26,W,26);
    c.font='800 12px Nunito, sans-serif';c.fillStyle=RAR[h.r].c;c.fillText(stars(h.r),W/2,H-19);c.fillStyle='#fff';c.fillText(h.name,W/2,H-7)}
  for(const k of [1,2]){const h=order[k];if(!h)continue;c.font='800 10.5px Nunito, sans-serif';c.fillStyle='#e9eef8';c.globalAlpha=.9;c.fillText(h.name,W*pos[k].x,H-7)}
  c.globalAlpha=1;
  /* Pfeile und Punkte */
  for(const sg of[-1,1]){const ax=sg<0?18:W-18,ay=H*.5;c.fillStyle='rgba(8,6,20,.55)';c.beginPath();c.arc(ax,ay,15,0,7);c.fill();c.strokeStyle='#e8c46a';c.lineWidth=1.5;c.stroke();
    c.fillStyle='#ffe9a8';c.font='800 20px Nunito, sans-serif';c.fillText(sg<0?'‹':'›',ax,ay-1)}
  const idx=PORD.indexOf(save.banner);for(let i=0;i<PORD.length;i++){c.fillStyle=i===idx?'#ffe9a8':'rgba(255,255,255,.3)';c.beginPath();c.arc(W/2+(i-(PORD.length-1)/2)*12,38,i===idx?3.4:2.6,0,7);c.fill()}
  c.restore()};
/* Bedienung: Wischen, Pfeile, Heldenfläche */
{const el=document.getElementById('altar');let sx=0,sy=0,st=0;
  el.style.touchAction='pan-y';
  el.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;st=performance.now()});
  el.addEventListener('pointerup',e=>{
    const r=el.getBoundingClientRect(),dx=e.clientX-sx,dy=e.clientY-sy;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4){portalMove(dx<0?1:-1);return}
    if(Math.abs(dx)>10||Math.abs(dy)>10||gate)return;
    const x=e.clientX-r.left,y=e.clientY-r.top;
    if(x<34&&Math.abs(y-r.height*.5)<26){portalMove(-1);return}
    if(x>r.width-34&&Math.abs(y-r.height*.5)<26){portalMove(1);return}
    for(const k of SHOWHIT.slice().reverse()){if(x>=k.x0&&x<=k.x1&&y>=k.y0&&y<=k.y1){SFX.tap();showDex(k.h);return}}})}
