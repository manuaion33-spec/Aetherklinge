/* Entwicklungs-Auren aus Sprite-Sheets (Patch 0.20): reine Daten und Regeln.
   Kein DOM, kein Zeichnen, kein Spielstand. Gezeichnet wird nur in aurafx.js (AURFX).
   Atlas-Maße kommen aus aurasheets.js (AUS, erzeugt von tools/auren.py). */
const AURA=(()=>{
  /* Eigene Aura je Element. Das Sheet hat schon die Farben dieses Elements und wird nicht umgefärbt. */
  const EL={glut:'ember_whirlwind',flut:'tidal_veil',hain:'verdant_spiral',sturm:'thunder_crown',licht:'solar_halo',schatten:'shadow_mantle',
    frost:'frost_bloom',erde:'magma_geysers',zeit:'astral_gyroscope',aether:'starlit_nebula',seuche:'jade_dragon_coil'};
  const OWN={ember_whirlwind:'glut',tidal_veil:'flut',verdant_spiral:'hain',thunder_crown:'sturm',solar_halo:'licht',shadow_mantle:'schatten',
    frost_bloom:'frost',magma_geysers:'erde',starlit_nebula:'aether',jade_dragon_coil:'seuche'};   /* Zeit nutzt das Gyroskop umgefärbt */
  const CFG={
    TY:50,               /* Körpermitte (Rumpf) des Helden in Einheiten über dem Fußpunkt: dort liegt die Mitte jeder Aura */
    R:58,                /* Rückfall: halbe Höhe der Aura in Einheiten bei sz 1 (gezeichneter Held ≈ 100 hoch). Roster-Helden: heroAnchor(h).r aus ihrer Körperhöhe (§52) */
    wrapW:.22,wrapA:.5,  /* vorderer Mantelsaum: Breite jedes Randstreifens (Anteil der Aura-Breite) und Deckkraft-Faktor */
    fps:12,fpsMid:8,     /* Bildrate auf Grafik Hoch / Mittel, Sparsam = Standbild */
    lowA:.85,            /* Deckkraft-Faktor auf Sparsam */
    ascSz:.02,           /* je Aufstiegsrang etwas größer */
    tintMix:.75,         /* Umfärben: Anteil der Elementfarbe, der Rest bleibt neutrale Helligkeit (weicher, weniger gesättigt) */
    lim:10,              /* höchstens so viele umgefärbte Atlanten im Speicher (LRU) */
    ovSheet:'seraph_rays',ovA:.5,ovSz:1.3};   /* Überladung (Aufstieg IV–V) */
  /* Stufen-Verlauf, konzentrisch um die Körpermitte: ruhige Kreise und Siegel als Basis (5–8), ab 9 die Element-Aura,
     10–14 Element-Aura + eine blasse, größere Zweitschicht dahinter. Größe (sz) und Deckkraft (a) wachsen langsam,
     damit höhere Stufen mächtiger wirken, ohne den Helden zu erschlagen.
     Höchstens zwei Schichten, beide HINTER dem Helden. Reihenfolge = Zeichenfolge, die letzte ist die Hauptschicht. */
  const STAGES={
    5:[{fx:'runic_seal',a:.7,sz:.86}],
    6:[{fx:'pulse_waves',a:.74,sz:.9}],
    7:[{fx:'moonveil_orbit',a:.76,sz:.94}],
    8:[{fx:'astral_gyroscope',a:.78,sz:.98}],
    9:[{fx:'@el',a:.8,sz:1}],
    10:[{fx:'runic_seal',a:.34,sz:1.1},{fx:'@el',a:.8,sz:1.02}],
    11:[{fx:'moonveil_orbit',a:.36,sz:1.14},{fx:'@el',a:.82,sz:1.04}],
    12:[{fx:'astral_gyroscope',a:.38,sz:1.18},{fx:'@el',a:.84,sz:1.06}],
    13:[{fx:'starfall_cascade',a:.4,sz:1.22},{fx:'@el',a:.86,sz:1.08}],
    14:[{fx:'starfall_cascade',a:.44,sz:1.26},{fx:'@el',a:.88,sz:1.1}]};
  const ELS=Object.keys(EL),MAXR=PROG.MAX;
  const sheetOf=(fx,el)=>fx==='@el'?EL[el]:fx;
  const mk=(sheet,el,a,sz,fps)=>{const tint=OWN[sheet]!==el;return{sheet,el,tint,key:tint?sheet+'|'+el:sheet,pkey:sheet+'|'+el+'|p',a,sz,fps,d:AUS[sheet]}};   /* pkey: Atlas im Stil „Klar“ */
  /* Ergebnis vorab für alle Stufen, Elemente, Grafikstufen und Überladung: im Bild nur Nachschlagen */
  const TAB=[0,1,2].map(q=>[0,1].map(ov=>{const byR=[];for(let r=0;r<=MAXR;r++){const o={};for(const el of ELS){
    let L=(STAGES[r]||[]).map(x=>mk(sheetOf(x.fx,el),el,x.a,x.sz,CFG.fps));
    if(ov&&r>=MAXR){L=L.slice();L[0]=mk(CFG.ovSheet,el,CFG.ovA,CFG.ovSz,CFG.fps)}
    if(q>0&&L.length)L=[L[L.length-1]];             /* Mittel/Sparsam: nur die Hauptschicht */
    if(q===1)L=L.map(x=>({...x,fps:CFG.fpsMid}));
    if(q===2)L=L.map(x=>({...x,fps:0,a:x.a*CFG.lowA}));
    o[el]=Object.freeze(L)}byR.push(o)}return byR}));
  const NONE=Object.freeze([]);
  const layers=(r,el,q,ov)=>{const R=r>MAXR?MAXR:r|0;if(R<5)return NONE;const t=TAB[q>2?2:q<0?0:q|0][ov?1:0][R];return t[el]||t.glut};
  const frame=(t,fps,n,ph)=>{if(!fps)return 0;const f=Math.floor(t*fps+(ph|0))%n;return f<0?f+n:f};
  /* Alle Atlanten, die eine Liste von Helden braucht (zum Vorladen) */
  const need=(units,q,out)=>{for(const u of units){if(!u)continue;for(const L of layers(u.r,u.el,q,0))if(out.indexOf(L)<0)out.push(L);
    if((u.asc|0)>=4)for(const L of layers(MAXR,u.el,q,1))if(out.indexOf(L)<0)out.push(L)}return out};
  return{EL,OWN,CFG,STAGES,ELS,MAXR,layers,frame,need,sheets:()=>Object.keys(AUS)}})();
