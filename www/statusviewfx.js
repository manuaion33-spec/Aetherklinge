/* Kampf-Lesbarkeit: Zustands-Anzeige, Zeichnen (ab Patch 4.8, Issue #9). Siehe CLAUDE.md §58.
   Zeichnet die Marken aus statusview.js (SV). Verändert keinen Spielzustand. Im Bild entstehen keine neuen Listen oder Texte:
   Zeichen und Zähler stehen fertig in der Marke (g, cnt), die Breiten werden nur bei geänderter Unterschrift gemessen,
   und Karten schreiben nur dann ins DOM, wenn sich die Unterschrift geändert hat.
   Lesbarkeit: dunkler Grund, doppelter Rand (schwarz außen, Art-Farbe innen), Zähler mit schwarzer Kontur; überzählige Marken werden zu „+N“ gebündelt (SV.fit). */
const SVFX=(()=>{
  const H=19,PADX=5,GAP=4,R=7,BORDER=2;               /* Markenhöhe, Innenabstand, Abstand, Rundung, Randdicke (Pixel) */
  const FG='13px sans-serif',FN='900 12px Nunito,sans-serif';
  const KC=Object.freeze({s:'#7fd0ff',b:'#5fe88a',d:'#ff5a4a',k:'#ffb060',x:'#aab0d0'});   /* Randfarbe je Art; x = neutrale „+N“-Marke */
  /* Breiten messen: nur wenn sich die Unterschrift (oder die Platzzahl) geändert hat. */
  function lay(v,max,c){if(v.lay===v.sig&&v.layMax===max)return;
    const sh=SV.fit(v.n,max);let tot=0;
    c.font=FG;for(let i=0;i<sh;i++){const e=v.e[i];e.gw=c.measureText(e.g).width}
    c.font=FN;for(let i=0;i<sh;i++){const e=v.e[i];e.cw=e.cnt?c.measureText(e.cnt).width:0;
      const w=PADX*2+e.gw+(e.cw?e.cw+1:0);e.w=w<H+4?H+4:w;tot+=e.w+(i?GAP:0)}
    v.shown=sh;v.more=v.n-sh;v.mt=v.more>0?'+'+v.more:'';v.mk=v.more>0?SV.hiddenKind(v,sh):'x';
    v.mw=v.more>0?PADX*2+c.measureText(v.mt).width:0;if(v.mw>0&&v.mw<H+4)v.mw=H+4;
    v.tw=tot+(v.more>0?GAP+v.mw:0);v.lay=v.sig;v.layMax=max}
  function pill(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.arcTo(x+w,y,x+w,y+r,r);c.lineTo(x+w,y+h-r);c.arcTo(x+w,y+h,x+w-r,y+h,r);c.lineTo(x+r,y+h);c.arcTo(x,y+h,x,y+h-r,r);c.lineTo(x,y+r);c.arcTo(x,y,x+r,y,r);c.closePath()}
  /* Eine Marke: schwarzer Außenrand, dunkler Grund, Rand in Art-Farbe. */
  function badge(c,x,y,w,col){
    c.fillStyle='#000000b0';pill(c,x-1.5,y-1.5,w+3,H+3,R+1.5);c.fill();
    c.fillStyle='#070a1cf5';pill(c,x,y,w,H,R);c.fill();
    c.strokeStyle=col;c.lineWidth=BORDER;pill(c,x+1,y+1,w-2,H-2,R-1);c.stroke()}
  /* Zähler mit schwarzer Kontur, damit er auch auf warmem Hintergrund lesbar bleibt. */
  function num(c,t,x,y){c.font=FN;c.lineWidth=3;c.strokeStyle='#000';c.strokeText(t,x,y);c.fillStyle='#fff';c.fillText(t,x,y)}
  /* Gegner: eine Reihe Marken, mittig um cx, Oberkante y. */
  function chips(c,v,cx,y){if(!v||v.n<1)return 0;lay(v,SV.CFG.foeMax,c);
    let x=cx-v.tw/2;const my=y+H/2+.5;c.save();c.textAlign='left';c.textBaseline='middle';c.lineJoin='round';
    for(let i=0;i<v.shown;i++){const e=v.e[i];
      badge(c,x,y,e.w,e.t==='k'?e.c:KC[e.t]);
      c.font=FG;c.fillStyle='#fff';c.fillText(e.g,x+PADX,my);if(e.cnt)num(c,e.cnt,x+PADX+e.gw+1,my);x+=e.w+GAP}
    if(v.more>0){badge(c,x,y,v.mw,KC[v.mk]);num(c,v.mt,x+PADX,my)}
    c.restore();return H}
  /* Heldenkarte: feste Marken im Element .sts, einmal angelegt (cardMax Plätze, die „+N“-Marke zählt mit).
     DOM-Reihenfolge: zuerst „+N“ (falls nötig), dann die Marken von hinten nach vorn. Der Stil füllt von unten rechts nach links und dann nach oben (zwei mal zwei). */
  const P=new WeakMap();
  function mk(el){let m=P.get(el);if(m)return m;const box=el.querySelector('.sts');if(!box)return null;
    const sp=[];for(let i=0;i<SV.CFG.cardMax;i++){const s=document.createElement('i'),g=document.createElement('u'),n=document.createElement('b');s.hidden=true;s.appendChild(g);s.appendChild(n);box.appendChild(s);sp.push({s,g,n})}
    m={box,sp,sig:null,last:null};P.set(el,m);return m}
  function card(el,u){const m=mk(el);if(!m)return false;const v=SV.view(u);if(m.sig===v.sig&&m.last===v)return false;
    m.sig=v.sig;m.last=v;const mx=SV.CFG.cardMax,sh=SV.fit(v.n,mx),more=v.n-sh,base=more>0?1:0;
    for(let j=0;j<mx;j++){const p=m.sp[j];
      if(j<base){p.s.hidden=false;p.g.textContent='';p.n.textContent='+'+more;p.s.className=SV.hiddenKind(v,sh)==='d'?'svm svx':'svm';p.s.style.borderColor='';p.s.title=''}
      else{const k=sh-1-(j-base);
        if(k>=0){const e=v.e[k];p.s.hidden=false;p.g.textContent=e.g;p.n.textContent=e.cnt;p.s.className='sv'+e.t;p.s.style.borderColor=e.t==='k'?e.c:'';p.s.title=e.tip}
        else if(!p.s.hidden){p.s.hidden=true;p.g.textContent='';p.n.textContent=''}}}
    m.box.setAttribute('aria-label',v.label);m.box.classList.toggle('on',v.n>0);return true}
  return Object.freeze({H,lay,chips,card})})();
