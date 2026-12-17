/* Das Beschwörungstor (ab Patch 0.23 nur noch eines): Auf dem Torbild stehen drei Helden aus dem Pool,
   je aus einer anderen Rolle, im Wochenwechsel. Ein Tipp auf einen Helden öffnet seinen Lexikon-Eintrag. */
let SHOW=[],SHOWU=[],SHOWL=[],SHOWKEY='';
const SHOWHIT=[{x0:0,x1:0,y0:0,y1:0,h:null},{x0:0,x1:0,y0:0,y1:0,h:null},{x0:0,x1:0,y0:0,y1:0,h:null}];   /* feste Trefferflächen, im Bild nur überschrieben */
const APOS=[{x:.5,y:.93,s:1,a:1},{x:.22,y:.88,s:.72,a:.95},{x:.78,y:.88,s:.72,a:.95}],ADRAW=[1,2,0];
const GATE_COL='#e8c46a';
const portalCol=()=>GATE_COL;   /* eine Farbe für das eine Tor (game.js nutzt sie im Ruhezustand des Altars) */
function pickShow(){const W=weekNo(),n=RST.GROUPS.length;return[0,2,4].map(g=>{const l=RST.byGroup((g+W)%n);return l[W%l.length]})}   /* Klassen nicht mehr fest 4 Helden groß (§107) */
function portalRefresh(){const key=String(weekNo());if(key!==SHOWKEY){SHOWKEY=key;SHOW=pickShow();SHOWU=SHOW.map((h,k)=>({...h,i:k}));SHOWL=SHOW.map(h=>RST.groupOf(h).kurz+' · '+ELEM[h.el].n);
  for(let k=0;k<3;k++)SHOWHIT[k].h=null}}   /* Zeichen-Objekte einmal je Woche, nicht pro Bild */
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
  const G=SUMMON.GATE,pc=GATE_COL;
  /* BILD-SCHLEIFE: keine neuen Objekte */
  const order=SHOW,pos=APOS,s0=altarLay(W,H,order,pos).s;
  for(let j=0;j<3;j++){const k=ADRAW[j],h=SHOWU[k],T=SHOWHIT[k];if(!h){T.h=null;continue}const p=pos[k];
    c.save();c.globalAlpha=p.a;
    drawHero(c,h,W*p.x,H*p.y,s0*p.s,GQ>=2?0:time+k*.8);   /* Sparsam: Standbild ohne Atmen und Waffen-Teilchen (§104) */c.restore();
    const hw=70*p.s*H/260,hh=124*p.s*s0;T.x0=W*p.x-hw;T.x1=W*p.x+hw;T.y0=H*p.y-hh;T.y1=H*p.y;T.h=order[k]}
  /* BILD-SCHLEIFE Ende */
  /* Titel */
  c.save();c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='rgba(8,6,20,.62)';c.fillRect(0,0,W,30);c.fillStyle=hexA(pc,.9);c.fillRect(0,29,W,1.5);
  c.font='800 15px "Cinzel", Georgia, serif';c.fillStyle='#ffe9a8';c.fillText(G.t,W/2,15);
  /* Namensleiste unter dem besten Helden */
  if(order[0]){const h=order[0];c.fillStyle='rgba(8,6,20,.7)';c.fillRect(0,H-26,W,26);
    c.font='800 12px Nunito, sans-serif';c.fillStyle=ELEM[h.el].c;c.fillText(SHOWL[0],W/2,H-19);c.fillStyle='#fff';c.fillText(h.name,W/2,H-7)}
  for(const k of [1,2]){const h=order[k];if(!h)continue;c.font='800 10.5px Nunito, sans-serif';c.fillStyle='#e9eef8';c.globalAlpha=.9;c.fillText(h.name,W*pos[k].x,H-7)}
  c.globalAlpha=1;
  c.restore()};
/* Bedienung: Tipp auf einen Helden */
{const el=document.getElementById('altar');let sx=0,sy=0;
  el.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY});
  el.addEventListener('pointerup',e=>{
    const r=el.getBoundingClientRect();
    if(Math.abs(e.clientX-sx)>10||Math.abs(e.clientY-sy)>10||gate)return;
    const x=e.clientX-r.left,y=e.clientY-r.top;
    for(let i=SHOWHIT.length-1;i>=0;i--){const k=SHOWHIT[i];if(k.h&&x>=k.x0&&x<=k.x1&&y>=k.y0&&y<=k.y1){SFX.tap();showDex(k.h);return}}})}
