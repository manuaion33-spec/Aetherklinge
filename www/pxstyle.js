/* Effekt-Stil „Klar (Pixel)“ (Patch 0.21): reine Pixel-Regeln auf RGBA-Daten, kein DOM, kein Zeichnen, kein Spielstand.
   Wird einmal beim Vorzeichnen angewendet (Auren-Atlas, Prestige-Bilder, Aufstiegs-Siegel) und landet im jeweiligen Cache.
   Ziel: klare Formen mit harten Kanten, wenigen Farbstufen und dunkler Kontur statt weichem Dunst; der Held bleibt lesbar.
   Der Stil wird über die globale Einstellung FXS gewählt (1 = Klar, 0 = Weich; aus save.opt.fxs in game.js). */
const PXS=(()=>{
  const CFG={
    def:1,              /* Standard ohne Einstellung: Klar */
    aMin:.16,           /* Prestige/Aufstieg: darunter fällt ein Pixel weg (kein Dunst) */
    keep:[.3,.1],       /* Auren: Anteil der behaltenen Pixel (die kräftigsten 30 %) und davon volle Stufe (die kräftigsten 10 %) */
    auMin:[.22,.45],    /* Auren: Grenzen für die Wegfall-Schwelle (Dunst unter .22 fällt immer weg) */
    aMid:[.38,.75],     /* Auren: Grenzen für die Schwelle zur vollen Stufe */
    aLv:[100,185],      /* Deckkraft-Stufen (0–255): blass, kräftig (nie voll deckend: der Held bleibt vorn lesbar) */
    auA:.82,            /* Auren: Deckkraft-Faktor im klaren Stil (kräftigere Farben, dafür etwas blasser gezeichnet) */
    rowMin:.04,         /* Auren: Zeile zählt zum Inhalt ab 4 % der vollsten Zeile (wie tools/auren.py) */
    nbMin:2,            /* Auren: so viele Nachbarn (8er-Umfeld) braucht ein Pixel, sonst gilt es als Krümel */
    tones:4,            /* Farbstufen je Aura: dunkel, mittel, hell, Glanz */
    gamma:.85,          /* Verteilung der Helligkeit auf die Farbstufen */
    ol:[11,15,26],olA:120,   /* dunkle Kontur um kräftige Pixel */
    q:32,               /* Prestige/Aufstieg: Farbstufen je Kanal (Abstand) */
    snap:[128,217,255], /* Prestige/Aufstieg: Deckkraft-Stufen */
    pillarA:.62,partA:.7,sealA:.85,   /* Aufstieg im klaren Stil: weniger Wucht (Faktoren) */
    soft:['aura','streak']};          /* Prestige-Schichten, die im klaren Stil entfallen (weiche Flächen und Lichtbalken) */
  const on=()=>(typeof FXS!=='undefined'?FXS:CFG.def)===1;
  const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  /* Farbstufen aus einer Element-Palette (#rrggbb, dunkel → hell): drei Palettentöne + ein heller Glanz */
  function ramp(pal){const p=pal.map(hex),R=new Uint8Array(CFG.tones*3),L=[p[0],p[1],p[2],p[2].map(v=>Math.round(v+(255-v)*.5))];
    for(let i=0;i<CFG.tones;i++)for(let k=0;k<3;k++)R[i*3+k]=L[Math.min(L.length-1,i)][k];return R}
  /* Aura-Atlas (W×H, Bilder fw×fh): Deckkraft in Stufen, Farbe nach Helligkeit aus der Rampe, Einzelpixel weg, Kontur.
     Nachbarn zählen nur innerhalb desselben Bildes (keine Kontur über Bildgrenzen). Ändert d. */
  /* Schwellen je Atlas: die Effekte sind sehr verschieden dicht (Schleier fast nur blass, Geysire fast nur deckend).
     Behalten werden etwa die kräftigsten keep[0] der Pixel, davon die kräftigsten keep[1] als volle Stufe; Grenzen aus auMin/aMid. */
  function cuts(d){const h=new Uint32Array(256);let t=0;for(let j=3;j<d.length;j+=4){const a=d[j];if(a>5){h[a]++;t++}}
    const at=q=>{let c=0;for(let a=255;a>5;a--){c+=h[a];if(c>=t*q)return a}return 6};
    const k=CFG.keep,lo=CFG.auMin,hi=CFG.aMid;
    const a0=Math.min(lo[1]*255,Math.max(lo[0]*255,at(k[0]))),a1=Math.min(hi[1]*255,Math.max(Math.max(hi[0]*255,a0+20),at(k[1])));
    return[a0,a1]}
  function aura(d,W,H,fw,fh,R){const n=W*H,A=new Uint8Array(n),[a0,a1]=cuts(d),T=CFG.tones;
    for(let i=0;i<n;i++){const a=d[i*4+3];A[i]=a<a0?0:a<a1?1:2}
    /* Nachbarn im 8er-Umfeld, nur im selben Bild: schräge 1-px-Linien bleiben, Einzelpixel und Paare fallen weg */
    const nb=(i,x,y,min)=>{let c=0;const cx=x%fw,cy=y%fh;
      for(let dy=-1;dy<=1;dy++){const yy=cy+dy;if(yy<0||yy>=fh||y+dy>=H)continue;
        for(let dx=-1;dx<=1;dx++){const xx=cx+dx;if((!dx&&!dy)||xx<0||xx>=fw||x+dx>=W)continue;if(A[i+dy*W+dx]>=min)c++}}return c};
    /* blasse Pixel bleiben nur als Saum kräftiger Formen: rein blasse Flächen (Dunst, graue Krümel) fallen weg */
    const keep=new Uint8Array(n);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,v=A[i];
      keep[i]=!v||nb(i,x,y,1)<CFG.nbMin?0:v===2||nb(i,x,y,2)?v:0}
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,j=i*4;
      if(keep[i]){const l=(d[j]*77+d[j+1]*150+d[j+2]*29)>>8,b=Math.min(T-1,(Math.pow(l/255,CFG.gamma)*T)|0);
        d[j]=R[b*3];d[j+1]=R[b*3+1];d[j+2]=R[b*3+2];d[j+3]=CFG.aLv[keep[i]-1]}
      else{A[i]=0;d[j+3]=0}}
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(keep[i])continue;
      let c=0;const cx=x%fw,cy=y%fh;
      if(cx>0&&keep[i-1]===2)c++;if(cx<fw-1&&x<W-1&&keep[i+1]===2)c++;if(cy>0&&keep[i-W]===2)c++;if(cy<fh-1&&y<H-1&&keep[i+W]===2)c++;
      if(c){const j=i*4;d[j]=CFG.ol[0];d[j+1]=CFG.ol[1];d[j+2]=CFG.ol[2];d[j+3]=CFG.olA}}
    return d}
  /* Mitte des sichtbaren Inhalts nach dem Umwandeln (gleiche Regel wie tools/auren.py): waagrecht Alpha-Schwerpunkt,
     senkrecht Mitte der Zeilen mit mindestens rowMin der vollsten Zeile, über alle Bilder des Atlas. Einmal je Atlas. */
  function geo(d,W,H,fw,fh){const cs=new Float64Array(fw),rs=new Float64Array(fh);
    for(let y=0;y<H;y++){const yy=y%fh;for(let x=0;x<W;x++){const a=d[(y*W+x)*4+3];if(a){cs[x%fw]+=a;rs[yy]+=a}}}
    let sx=0,sa=0,mx=0;for(let x=0;x<fw;x++){sx+=cs[x]*x;sa+=cs[x]}for(let y=0;y<fh;y++)if(rs[y]>mx)mx=rs[y];
    if(!sa)return null;let t=-1,b=-1;for(let y=0;y<fh;y++)if(rs[y]>mx*CFG.rowMin){if(t<0)t=y;b=y+1}
    return{cx:sx/sa,cy:(t+b)/2,hh:(b-t)/2}}
  /* Prestige-/Aufstiegsbild: Dunst weg, Deckkraft in Stufen, Farben in Stufen (kein weicher Verlauf). Ändert d. */
  function clean(d){const a0=CFG.aMin*255,S=CFG.snap,q=CFG.q;
    for(let j=0;j<d.length;j+=4){const a=d[j+3];if(!a)continue;if(a<a0){d[j+3]=0;continue}
      let s=S[0];for(let k=1;k<S.length;k++)if(Math.abs(a-S[k])<Math.abs(a-s))s=S[k];d[j+3]=s;
      for(let k=0;k<3;k++){const v=Math.round(d[j+k]/q)*q;d[j+k]=v>255?255:v}}
    return d}
  return{CFG,on,ramp,cuts,aura,geo,clean}})();
if(typeof module!=='undefined')module.exports=PXS;
