/* layout.js · Ausdehnung und Platzierung großer Helden-Darstellungen im Menü (ab Patch 0.6)
   Problem vorher: jede Ansicht (Heldenseite, Aufstellung, Portal, Start, Porträt) rechnete mit eigenen Zahlen wie „150 breit, 124 hoch“.
   Echte Figuren sind je nach Stufe, Waffe und Grafikart 73–211 Einheiten hoch und bis 230 breit: Kronen, Flügel und Waffenspitzen wurden abgeschnitten
   oder rutschten unter Schilder und Knöpfe.
   Hier steht, was alle Ansichten gemeinsam brauchen:
   1) box(h)      – gemessene Ausdehnung einer Figur in Figureneinheiten (links/rechts/oben/unten vom Fußpunkt, plus Kernstreifen für Kopf und Rumpf).
                    Gemessen wird einmal pro Figur und Grafikeinstellung mit dem echten Zeichner (kleine Probefläche), danach nur Nachschlagen. Begrenzter LRU-Speicher.
   2) fit(...)    – reine Rechnung: größter Maßstab und Ankerpunkt, bei dem die Figur in eine Fläche passt (mittig, unten verankert). Kein Zeichnen, kein DOM.
   3) maxScale()  – größter Maßstab für einen festen Ankerpunkt (Aufstellung, Portal).
   Regeln: nur Ausdehnung und Rechnung hier; gezeichnet wird in den Ansichten. Berechnet wird bei Änderungen (Held, Größe, Grafik), nie in jedem Bild.
   Prüfung: tests/layout.js (ohne Browser), tests/layout-ansichten.js (echte Ansichten, misst Abschneiden). */
const HLAY=(()=>{
  const CFG={
    thr:64,                 // Alpha-Schwelle 0–255: Schwächeres (weiches Leuchten) zählt nicht als Figur
    times:[.4,1.6],         // Messzeitpunkte (Flügelschlag, Schweben): die Vereinigung zählt
    k:.5,                   // Messmaßstab: halbe Größe, vierfach weniger Bildpunkte
    cw:300,ch:240,ax:150,ay:180,   // Probefläche in Pixeln und Fußpunkt darin (deckt ±300 Einheiten breit, 360 hoch, 120 tief)
    core:30,                // halbe Breite des Kernstreifens (Kopf und Rumpf) in Einheiten
    lru:96,                 // höchstens so viele gemessene Figuren im Speicher
    pad:.02,                // Sicherheitsrand als Anteil der Fläche (Schweben, Schütteln)
    gxMax:12,gyMax:10       // größter Versatz von Aura und Boden-Siegel zur Figurenmitte (Einheiten, waagrecht, senkrecht)
  };
  /* Bezugsfigur je Grafikart: ein Schwertträger ohne Prestige. Kein Held wird größer dargestellt als diese Figur in derselben Fläche,
     damit Körper bei Wechsel zwischen Helden etwa gleich groß bleiben; nur Figuren mit mehr Ausdehnung (Flügel, Krone, lange Waffe) werden kleiner. */
  const REF={0:{l:50,r:50,t:107,b:25},1:{l:60,r:76,t:128,b:25}};
  /* Ersatzmaß, wenn nicht gemessen werden kann (kein Zeichner/Leinwand): bewusst großzügig, nie zu klein. */
  const FALL={0:{l:101,r:93,t:176,b:29,ct:150,cb:25},1:{l:116,r:116,t:211,b:29,ct:150,cb:25}};
  const cache=new Map();let mcv=null,mc=null,stat={miss:0,hit:0,fail:0};

  const mode=()=>typeof artOn==='function'&&artOn()?1:0;
  const gq=()=>typeof GQ!=='undefined'?GQ|0:0;
  const pol=()=>typeof polLv==='function'?polLv():1;
  /* Schlüssel: Figur (id), Form (Rang nach Entwicklung, Pfad), Grafikart, Qualität, Politur. Nur bei Änderungen aufgerufen, nicht pro Bild. */
  const key=h=>h.id+'|'+h.r+'|'+(h.path||'')+'|'+mode()+'|'+gq()+'|'+pol();

  function measure(h){
    if(typeof document==='undefined'||typeof drawHero!=='function')return null;
    if(!mcv){mcv=document.createElement('canvas');mcv.width=CFG.cw;mcv.height=CFG.ch;mc=mcv.getContext('2d',{willReadFrequently:true})}
    if(!mc)return null;
    const W=CFG.cw,H=CFG.ch,k=CFG.k,ax=CFG.ax,ay=CFG.ay;
    const th=CFG.thr,c0=Math.floor(ax-CFG.core*k),c1=Math.ceil(ax+CFG.core*k);
    let x0=W,x1=-1,y0=H,y1=-1,cy0=H,cy1=-1;
    /* Jeder Zeitpunkt einzeln auf leerer Fläche, dann vereinigen: übereinander gezeichnete blasse Spiegelungen würden sich sonst aufaddieren und die Schwelle überschreiten. */
    for(const t of CFG.times){
      mc.setTransform(1,0,0,1,0,0);mc.clearRect(0,0,W,H);mc.save();drawHero(mc,{...h,i:0},ax,ay,k,t);mc.restore();
      const d=mc.getImageData(0,0,W,H).data;
      for(let y=0;y<H;y++){const r=y*W*4+3;for(let x=0;x<W;x++){if(d[r+x*4]>th){
        if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
        if(x>=c0&&x<=c1){if(y<cy0)cy0=y;if(y>cy1)cy1=y}}}}}
    if(x1<0)return null;
    const u=v=>v/k;
    return{l:u(ax-x0+1),r:u(x1-ax+1),t:u(ay-y0+1),b:u(y1-ay+1),ct:cy1<0?u(ay-y0+1):u(ay-cy0+1),cb:cy1<0?0:u(cy1-ay+1),
           clip:x0<=0||y0<=0||x1>=W-1||y1>=H-1}}

  /* Ausdehnung einer Figur (Form nach Entwicklung, wie sie gezeichnet wird). Erster Aufruf misst (etwa 5–10 ms), danach Nachschlagen. */
  function box(h){
    const kk=key(h),hit=cache.get(kk);
    if(hit){stat.hit++;cache.delete(kk);cache.set(kk,hit);return hit}
    stat.miss++;let b=null;try{b=measure(h)}catch(e){b=null}
    if(!b){stat.fail++;b=FALL[mode()]}
    cache.set(kk,b);
    while(cache.size>CFG.lru)cache.delete(cache.keys().next().value);
    return b}

  const NO={};
  /* Passt die Figur (Ausdehnung b) in die Fläche x0,y0–x1,y1: größter Maßstab, mittig, unten verankert.
     out = {s,x,y}: Maßstab und Fußpunkt, mit dem drawHero gerufen wird. Optionen o:
       ref   Bezugsfigur: Maßstab wird nicht größer als dieser Wert (Standard: keine Begrenzung)
       va    0 = oben, 1 = unten ausrichten (Standard 1)
       bs    Anteil der Unterkante (Bodensiegel, Schatten), der in die Fläche passen muss (Standard 1)
       maxS  harte Obergrenze für den Maßstab
       pad   Sicherheitsrand als Anteil (Standard CFG.pad) */
  function fit(out,b,x0,y0,x1,y1,o){
    o=o||NO;const pad=o.pad==null?CFG.pad:o.pad,mx=(x1-x0)*pad,my=(y1-y0)*pad;x0+=mx;x1-=mx;y0+=my;y1-=my;
    const w=Math.max(1,x1-x0),h=Math.max(1,y1-y0),bs=o.bs==null?1:o.bs,bb=b.b*bs,bw=Math.max(1,b.l+b.r),bh=Math.max(1,b.t+bb);
    let s=Math.min(w/bw,h/bh);
    const R=o.ref;if(R){const sr=Math.min(w/Math.max(1,R.l+R.r),h/Math.max(1,R.t+R.b*bs));if(sr<s)s=sr}
    if(o.maxS&&s>o.maxS)s=o.maxS;
    const va=o.va==null?1:o.va;
    out.s=s;out.x=(x0+x1)/2-(b.r-b.l)/2*s;out.y=y1-bb*s-(1-va)*(h-bh*s);
    return out}

  /* Größter Maßstab, bei dem eine Figur mit festem Fußpunkt (ax,ay) die Fläche nicht verlässt. */
  function maxScale(b,ax,ay,x0,y0,x1,y1,bs){
    bs=bs==null?1:bs;const q=(a,v)=>v>0?a/v:Infinity;
    return Math.max(0,Math.min(q(ax-x0,b.l),q(x1-ax,b.r),q(ay-y0,b.t),q(y1-ay,b.b*bs)))}

  /* Anker für Hintergrund-Schichten (Aura, Boden-Siegel): Aura und Siegel hängen am Fußpunkt, die Figur ist durch Schild, Schwert
     oder Flügel aber oft einseitig breiter. gx = Mitte der gemessenen Breite relativ zum Fußpunkt (Figureneinheiten, begrenzt auf ±gxMax),
     gy = Mitte der Figurenhöhe minus der festen Körpermitte ty (Einheiten, begrenzt auf ±gyMax). Reine Rechnung, ohne Zeichnen. */
  const gx=b=>{const v=(b.r-b.l)/2;return v>CFG.gxMax?CFG.gxMax:v<-CFG.gxMax?-CFG.gxMax:v};
  const gy=(b,ty)=>{const v=(b.ct>0?b.ct:b.t)/2-ty;return v>CFG.gyMax?CFG.gyMax:v<-CFG.gyMax?-CFG.gyMax:v};

  /* Größter Maßstab, bei dem der Kernstreifen (Kopf, Rumpf, Krone) nicht über die Oberkante yTop hinausragt. */
  const coreScale=(b,ay,yTop)=>{const t=b.ct>0?b.ct:b.t;return Math.max(0,(ay-yTop)/t)};

  /* Schnelle Zahl für „hat sich etwas geändert“ ohne Speicherzuteilung (für den Bildlauf). */
  const mix=(a,v)=>Math.imul(a^(Math.round(v*16)|0),16777619)>>>0;
  const sig=(a,b,c,d,e,f,g,h,i,j,k,l)=>{let x=2166136261;x=mix(x,a);x=mix(x,b);x=mix(x,c);x=mix(x,d);x=mix(x,e);x=mix(x,f);x=mix(x,g);x=mix(x,h);x=mix(x,i);x=mix(x,j);x=mix(x,k);return mix(x,l)};

  const clear=()=>cache.clear();
  return{CFG,REF,FALL,cache,box,fit,gx,gy,maxScale,coreScale,sig,clear,key,mode,stats:()=>({...stat,n:cache.size})}})();
