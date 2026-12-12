/* Aetherdorf (Patch 0.15): Anordnung der 5 Gebäude als Daten und reine Rechnung.
   Kein DOM, kein Zeichnen, kein Spielstand, kein Math.random. Gezeichnet wird in villagefx.js.
   Alle Maße im Entwurfsraum DW×DH (400×640), der Fußpunkt (Mitte der unteren Spitze der Grundfläche) ist der Anker. */
const VIL=(()=>{
  const CFG=Object.freeze({
    DW:400,DH:640,          /* Entwurfsraum */
    maxS:1.8,               /* größter Maßstab (Tablets) */
    gap:40,                 /* Mindestabstand zwischen zwei Grundflächen */
    depth:.5,               /* Tiefe der Grundfläche = Breite × 0,5 (Isometrie 2:1) */
    top:30,                 /* freie Zeile oben für den Hinweistext (Bildschirm-Pixel) */
    label:14,               /* Abstand Fußpunkt → Beschriftung */
    treeClear:12            /* Abstand der Bäume zu Gebäuden, Platz und Wegen */
  });
  /* Bilder: Einzelbild-Breite/-Höhe, Bildzahl, Bilder pro Sekunde, Fußpunkt im Einzelbild */
  const A=(o)=>Object.freeze(o);
  const ASSETS=Object.freeze({
    schmiede:A({src:'img/vil_schmiede.webp',fw:197,fh:288,n:12,fps:8,ax:98.6,ay:288}),
    turm:    A({src:'img/vil_turm.webp',    fw:146,fh:238,n:12,fps:6,ax:66.5,ay:238}),
    werkstatt:A({src:'img/vil_werkstatt.webp',fw:208,fh:198,n:1,fps:0,ax:104,ay:198}),
    stall:   A({src:'img/vil_stall.webp',   fw:208,fh:185,n:1,fps:0,ax:102,ay:185}),
    tempel:  A({src:'img/vil_tempel.webp',  fw:208,fh:186,n:1,fps:0,ax:103,ay:186})
  });
  /* Plätze: Gebäude-Schlüssel aus BUILD → Bild, Fußpunkt, gezeichnete Breite, Zone.
     Kern: Schatzhaus hinter dem Dorfplatz. Handwerk (Rauch) nach Osten versetzt, Werkstatt im Südwesten.
     Rand: Ilaras Turm im Westen, Stall frei am Südostrand. */
  const S=(o)=>Object.freeze(o);
  const SLOTS=Object.freeze([
    S({k:'vault',a:'tempel',   x:200,y:300,w:124,zone:'kern'},),
    S({k:'tower',a:'turm',     x:72, y:392,w:84, zone:'rand'}),
    S({k:'forge',a:'schmiede', x:326,y:412,w:120,zone:'handwerk'}),
    S({k:'mine', a:'werkstatt',x:100,y:548,w:104,zone:'handwerk'}),
    S({k:'hall', a:'stall',    x:300,y:580,w:108,zone:'rand'})
  ]);
  const PLAZA=Object.freeze({x:200,y:452,rx:58,ry:28});
  const LAMPS=Object.freeze([[136,446],[264,446],[176,486],[224,486]].map(p=>Object.freeze(p)));

  /* Abgeleitete Rechtecke im Entwurfsraum (einmal beim Laden) */
  const rectOf=s=>{const a=ASSETS[s.a],k=s.w/a.fw,h=a.fh*k;return Object.freeze({x:s.x-a.ax*k,y:s.y-h,w:s.w,h,k})};
  const baseOf=s=>Object.freeze({x:s.x-s.w/2,y:s.y-s.w*CFG.depth,w:s.w,h:s.w*CFG.depth});
  const RECT=Object.freeze(SLOTS.map(rectOf)),BASE=Object.freeze(SLOTS.map(baseOf));
  /* Tiefensortierung: weiter hinten (kleineres y) zuerst, bei Gleichstand von links */
  const ORDER=Object.freeze(SLOTS.map((s,i)=>i).sort((i,j)=>SLOTS[i].y-SLOTS[j].y||SLOTS[i].x-SLOTS[j].x));
  const rectGap=(p,q)=>{const dx=Math.max(0,Math.max(p.x,q.x)-Math.min(p.x+p.w,q.x+q.w)),dy=Math.max(0,Math.max(p.y,q.y)-Math.min(p.y+p.h,q.y+q.h));return Math.hypot(dx,dy)};
  const overlap=(p,q,m)=>p.x-m<q.x+q.w&&q.x-m<p.x+p.w&&p.y-m<q.y+q.h&&q.y-m<p.y+p.h;
  /* Wege vom Platz zur Tür (Fußpunkt) jedes Gebäudes: Start, Kontrollpunkt, Ziel */
  const PATHS=Object.freeze(SLOTS.map(s=>{const sx=PLAZA.x+Math.sign(s.x-PLAZA.x)*PLAZA.rx*.6,sy=PLAZA.y+(s.y<PLAZA.y?-PLAZA.ry*.6:PLAZA.ry*.6);
    return Object.freeze([sx,sy,(sx+s.x)/2,(sy+s.y)/2+18,s.x,s.y+2])}));
  /* Bäume: fester Zufallsstrom, nur dort, wo sie kein Gebäude, keinen Platz und keinen Weg verdecken */
  const TREES=(()=>{let z=246813579;const r=()=>{z^=z<<13;z>>>=0;z^=z>>>17;z^=z<<5;z>>>=0;return z/4294967296};const out=[],m=CFG.treeClear;
    const pl={x:PLAZA.x-PLAZA.rx,y:PLAZA.y-PLAZA.ry,w:PLAZA.rx*2,h:PLAZA.ry*2};
    for(let i=0;i<400&&out.length<16;i++){const x=10+r()*(CFG.DW-20),y=228+r()*(CFG.DH-236),sz=.8+r()*.5,t={x:x-12*sz,y:y-46*sz,w:24*sz,h:48*sz};
      if(RECT.some(q=>overlap(t,q,m))||overlap(t,pl,m))continue;
      if(PATHS.some(p=>{for(let u=0;u<=1;u+=.1){const a=1-u,px=a*a*p[0]+2*a*u*p[2]+u*u*p[4],py=a*a*p[1]+2*a*u*p[3]+u*u*p[5];if(Math.abs(px-x)<14+m&&py>t.y&&py<y+8)return true}return false}))continue;
      if(out.some(o=>Math.hypot(o[0]-x,o[1]-y)<26))continue;out.push(Object.freeze([x,y,sz]))}
    return Object.freeze(out.sort((p,q)=>p[1]-q[1]))})();

  /* Bild einer Animation zum Zeitpunkt t (Sekunden), Endlosschleife */
  function frame(a,t){const d=ASSETS[a];if(!d||d.n<2||!(t>=0))return 0;return Math.floor(t*d.fps)%d.n}
  /* Einpassen in eine Leinwand W×H (CSS-Pixel): ein Maßstab, waagrecht mittig, unten verankert.
     Schreibt in ein wiederverwendbares Ergebnis (keine Zuteilung beim Wiederholen). */
  function newLayout(){return{W:0,H:0,s:1,ox:0,oy:0,sig:'',r:SLOTS.map(()=>({x:0,y:0,w:0,h:0,fx:0,fy:0,lx:0,ly:0}))}}
  function layout(W,H,L){L=L||newLayout();if(L.W===W&&L.H===H)return L;
    const s=Math.max(.2,Math.min(CFG.maxS,W/CFG.DW,(H-CFG.top)/CFG.DH)),ox=(W-CFG.DW*s)/2,oy=H-CFG.DH*s;
    L.W=W;L.H=H;L.s=s;L.ox=ox;L.oy=oy;
    for(let i=0;i<SLOTS.length;i++){const q=RECT[i],o=L.r[i],sl=SLOTS[i];o.x=ox+q.x*s;o.y=oy+q.y*s;o.w=q.w*s;o.h=q.h*s;o.fx=ox+sl.x*s;o.fy=oy+sl.y*s;o.lx=o.fx;o.ly=o.fy+CFG.label*s}
    return L}
  const toScreen=(L,x,y,o)=>{o[0]=L.ox+x*L.s;o[1]=L.oy+y*L.s;return o};
  /* Treffer: vorderstes Gebäude zuerst (umgekehrte Tiefenfolge) */
  function hit(L,x,y){for(let j=ORDER.length-1;j>=0;j--){const o=L.r[ORDER[j]];if(x>=o.x&&x<=o.x+o.w&&y>=o.y+o.h*.12&&y<=o.y+o.h)return SLOTS[ORDER[j]].k}return null}
  /* Prüfwerte für Tests */
  function check(){let minGap=1e9;for(let i=0;i<BASE.length;i++)for(let j=i+1;j<BASE.length;j++)minGap=Math.min(minGap,rectGap(BASE[i],BASE[j]));
    const pl={x:PLAZA.x-PLAZA.rx,y:PLAZA.y-PLAZA.ry,w:PLAZA.rx*2,h:PLAZA.ry*2};
    return{minGap,plazaGap:Math.min(...BASE.map(b=>rectGap(b,pl))),inside:RECT.every(q=>q.x>=0&&q.y>=0&&q.x+q.w<=CFG.DW&&q.y+q.h<=CFG.DH),
      labelsInside:SLOTS.every(s=>s.y+CFG.label+8<=CFG.DH),sorted:ORDER.every((i,n)=>n===0||SLOTS[ORDER[n-1]].y<=SLOTS[i].y),trees:TREES.length}}
  return{CFG,ASSETS,SLOTS,PLAZA,LAMPS,RECT,BASE,ORDER,PATHS,TREES,frame,layout,newLayout,toScreen,hit,check,rectGap,overlap}})();
