/* Entwicklungs-Auren zeichnen (Patch 0.20). Regeln in auradata.js (AURA), Atlas-Maße in aurasheets.js (AUS).
   Alle Schichten liegen HINTER dem Helden, damit die Figur frei bleibt. Umfärben einmal pro Atlas und Element
   (Farbverlauf aus VFXD.EL[el].pal), gemerkt im LRU TINT (Grenze AURA.CFG.lim, in guard.js angemeldet). */
const AURFX=(()=>{
  const IMG=new Map(),TINT=new Map(),PEND=new Set(),LUT={},PR={};
  const px=()=>typeof PXS!=='undefined'&&PXS.on();
  const pramp=el=>PR[el]||(PR[el]=PXS.ramp(typeof VFXD!=='undefined'&&VFXD.EL[el]?VFXD.EL[el].pal:['#202020','#808080','#c0c0c0','#ffffff']));
  const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  function lut(el){if(LUT[el])return LUT[el];
    const p=(typeof VFXD!=='undefined'&&VFXD.EL[el]?VFXD.EL[el].pal:['#202020','#808080','#c0c0c0','#ffffff']).map(hex),T=new Uint8ClampedArray(768);
    for(let i=0;i<256;i++){const l=Math.min(1,i/255*1.12),s=l*2,j=s<1?1:2,f=s<1?s:s-1,A=p[j],B=p[j+1];
      const m=AURA.CFG.tintMix;for(let k=0;k<3;k++){const v=A[k]+(B[k]-A[k])*f;T[i*3+k]=i+(v-i)*m}}
    return LUT[el]=T}
  /* Umfärben (Weich) oder Pixel-Stil (Klar: Stufen, Rampe, Kontur), einmal je Atlas und Element */
  function make(im,el,sheet,p){const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);
    try{const d=x.getImageData(0,0,c.width,c.height),a=d.data;
      if(p){const D=AUS[sheet];PXS.aura(a,c.width,c.height,D.fw,D.fh,pramp(el));c.g=PXS.geo(a,c.width,c.height,D.fw,D.fh)}   /* Klar: Mitte neu gemessen, Größe wie Weich */
      else{const T=lut(el);for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const l=(a[i]*77+a[i+1]*150+a[i+2]*29)>>8;a[i]=T[l*3];a[i+1]=T[l*3+1];a[i+2]=T[l*3+2]}}
      x.putImageData(d,0,0)}catch(e){}   /* ohne Lesezugriff bleibt das Original */
    return c}
  function load(sheet){let im=IMG.get(sheet);if(im)return im;const d=AUS[sheet];if(!d)return null;
    im=new Image();im.onload=()=>{for(const k of [...PEND]){const q=k.split('|');if(q[0]===sheet){PEND.delete(k);if(q[1])fill(sheet,q[1],k,q[2]==='p')}}};
    im.src=d.f;IMG.set(sheet,im);return im}
  const ready=im=>im&&im.complete&&im.naturalWidth>0;
  function fill(sheet,el,key,p){const im=load(sheet);if(!ready(im)){PEND.add(key);return null}
    const c=make(im,el,sheet,p);TINT.set(key,c);while(TINT.size>AURA.CFG.lim)TINT.delete(TINT.keys().next().value);return c}
  /* Quelle für eine Schicht: Original oder umgefärbter Atlas (LRU), sonst null (lädt noch) */
  function src(L){const p=px();if(!p&&!L.tint){const im=load(L.sheet);return ready(im)?im:null}
    const K=p?L.pkey:L.key,c=TINT.get(K);if(c){TINT.delete(K);TINT.set(K,c);return c}
    if(PEND.has(K))return null;return fill(L.sheet,L.el,K,p)}
  function warm(units){const q=typeof GQ!=='undefined'?GQ:0,p=px();for(const L of AURA.need(units,q,[])){const K=p?L.pkey:L.key;(p||L.tint)?(TINT.has(K)||fill(L.sheet,L.el,K,p)):load(L.sheet)}}
  /* ---- BILD-SCHLEIFE ---- */
  function under(c,u,x,y,s,t,ascR){
    const r=u.r|0;if(r<5)return;const q=typeof GQ!=='undefined'?GQ:0,asc=ascR==null?(u.asc|0):ascR;
    const LS=AURA.layers(r,u.el,q,u.ovT>0?1:0);if(!LS.length)return;
    const a0=c.globalAlpha,sm=c.imageSmoothingEnabled,ph=(u.i|0)*5,gs=1+AURA.CFG.ascSz*asc,A=typeof heroAnchor==='function'?heroAnchor(u):null,ax=A?x+A.x*s:x,cy=y-(A?A.y:AURA.CFG.TY)*s;   /* Mitte jeder Schicht = Körpermitte des Helden (Massenmitte und Höhe je Sprite, §51) */
    let fa=1;if(px()){c.imageSmoothingEnabled=false;fa=PXS.CFG.auA}   /* Klar: scharfe Pixel, etwas blasser */
    for(let i=0;i<LS.length;i++){const L=LS[i],S=src(L);if(!S)continue;const d=L.d,f=AURA.frame(t,L.fps,d.n,ph);
      const k=AURA.CFG.R*L.sz*s*gs/d.hh,g=S.g||d;c.globalAlpha=a0*L.a*fa;
      c.drawImage(S,(f%d.cols)*d.fw,((f/d.cols)|0)*d.fh,d.fw,d.fh,ax-g.cx*k,cy-g.cy*k,d.fw*k,d.fh*k)}
    c.globalAlpha=a0;c.imageSmoothingEnabled=sm}
  /* ---- ENDE BILD-SCHLEIFE ---- */
  const stats=()=>({img:IMG.size,tint:TINT.size,pend:PEND.size,lim:AURA.CFG.lim});
  return{IMG,TINT,under,warm,src,stats,make,lut,flush:()=>{TINT.clear();PEND.clear()}}})();
