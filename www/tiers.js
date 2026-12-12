/* tiers.js · Entwicklungsstufen 1–14: DATEN (TIER_CFG) und AUFLÖSUNG (TIERS).
   Hier steht, WAS eine Stufe ist (Name, Farben, Schichten, Grenzen) und welche Schichten für Stufe, Element und
   Grafikstufe gelten. Gezeichnet wird in tierfx.js, nicht hier.
   Stufen 1–9 behalten ihr bisheriges Aussehen (draw.js); sie stehen nur als legacy-Einträge hier, Namen und Farben
   kommen weiterhin aus RAR in data.js. Prestige-Schichten gibt es für Stufe 10–14. */

/* Grafikstufe (save.opt.q: 0 Hoch, 1 Mittel, 2 Sparsam) → erlaubte Schichten und Mengen */
const TIER_QUALITY=[
  {layers:['seal','aura','halo','motes','mark'],motes:1,pulse:1},   // Hoch
  {layers:['seal','aura','halo','mark'],        motes:.5,pulse:1},  // Mittel: keine Funken
  {layers:['seal'],                              motes:0,pulse:0}   // Sparsam: nur das Bodensiegel, ohne Bewegung
];

const TIER_CFG={
  1:{legacy:1},2:{legacy:1},3:{legacy:1},4:{legacy:1},5:{legacy:1},6:{legacy:1},7:{legacy:1},8:{legacy:1},9:{legacy:1},
  /* main = Hauptfarbe (Rahmen, Ringe) · deep = dunkle Fläche · acc = Akzent · edge = feine Kontrastkante · glow = Leuchtfarbe */
  10:{n:'Ewig',        pal:{main:'#e6ebf4',deep:'#2a3550',acc:'#8fd0ff',edge:'#10182e',glow:'#cfe8ff'},
      layers:['seal','aura'],           shape:{seal:'ticks',  halo:null},      lim:{motes:0, auraA:.13}},
  11:{n:'Kosmisch',    pal:{main:'#6a74f0',deep:'#14185a',acc:'#6af0ff',edge:'#04061c',glow:'#8a94ff'},
      layers:['seal','aura','motes'],   shape:{seal:'stars',  halo:null},      lim:{motes:6,auraA:.18}},
  12:{n:'Transzendent',pal:{main:'#a862f4',deep:'#34106a',acc:'#ffe9b0',edge:'#160632',glow:'#c898ff'},
      layers:['seal','aura','halo'],    shape:{seal:'hex',    halo:'single', hs:80},   lim:{motes:0, auraA:.17}},
  13:{n:'Unendlich',   pal:{main:'#f2b632',deep:'#6a3e00',acc:'#fff8e6',edge:'#241200',glow:'#ffd870'},
      layers:['seal','aura','halo'],    shape:{seal:'double', halo:'double', hs:84},   lim:{motes:0, auraA:.18}},
  14:{n:'Allmächtig',  pal:{main:'#fbfcff',deep:'#c9d2ea',acc:'#ffd0ec',edge:'#171b36',glow:'#ffffff',opal:['#ffb3d9','#b3e8ff','#fff3b3','#c9b3ff']},
      layers:['seal','aura','halo','motes','mark'], shape:{seal:'prism', halo:'star', hs:128}, lim:{motes:4,auraA:.15}}
};

/* ── Auflösung ── */
const hexRGB=h=>{h=h.replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]};
const lumOf=h=>{const [r,g,b]=hexRGB(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};

const TIERS=(()=>{
  const PL={},LIM=200;let n=0;   // PL[stufe][element][grafikstufe] = Plan; harter Eintrags-Deckel
  const NONE=Object.freeze({tier:0,active:false,layers:[]});
  /* Kontrast Held ↔ Prestige-Farbe: nahe Farben bekommen eine kräftigere Kontrastkante und weniger Leuchten,
     damit Helden aller Elemente lesbar bleiben (helle Palette → dunkle Kante, dunkle Palette → helle Kante). */
  function contrast(pal,elColor){
    const lp=lumOf(pal.main),le=lumOf(elColor||'#888888'),d=Math.abs(lp-le),light=lp>.35;
    const low=d<.18;
    return{edgeCol:light?pal.edge:'#e9f6ff',edgeA:low?.9:.6,glowMul:low?.65:1,kind:light?'d':'l'}}
  function build(er,el,gq){
    const cfg=TIER_CFG[er],Q=TIER_QUALITY[Math.max(0,Math.min(2,gq|0))],ec=(typeof ELEM!=='undefined'&&ELEM[el])?ELEM[el].c:'#888888';
    const layers=cfg.layers.filter(l=>Q.layers.includes(l));
    return Object.freeze({tier:er,active:layers.length>0,pal:cfg.pal,shape:cfg.shape,layers,
      motes:Math.round(cfg.lim.motes*Q.motes),auraA:cfg.lim.auraA,pulse:Q.pulse,gq:gq|0,con:contrast(cfg.pal,ec)})}
  return{
    /* Plan für (Stufe, Element, Grafikstufe). Unter Stufe 10 gibt es keine Prestige-Schichten. */
    plan(er,el,gq){if(!(er>=10))return NONE;er=Math.min(14,er|0);const a=PL[er]||(PL[er]={}),b=a[el]||(a[el]=[]);
      let p=b[gq|0];if(!p){if(n>=LIM){for(const k in PL)delete PL[k];n=0;return this.plan(er,el,gq)}p=b[gq|0]=build(er,el,gq);n++}return p},
    cfg(t){return TIER_CFG[Math.max(1,Math.min(14,t|0))]},
    isPrestige:t=>t>=10,
    name(t){const c=TIER_CFG[t];return c&&c.n?c.n:(typeof RAR!=='undefined'&&RAR[t]?RAR[t].n:'')},
    main(t){const c=TIER_CFG[t];return c&&c.pal?c.pal.main:(typeof RAR!=='undefined'&&RAR[t]?RAR[t].c:'#fff')},
    size(){return n}
  }})();

/* Name und Hauptfarbe der Prestige-Stufen in die gemeinsame Tabelle übernehmen (eine Quelle). Stufe 1–9 bleiben unberührt. */
for(let t=10;t<=14;t++){RAR[t].n=TIER_CFG[t].n;RAR[t].c=TIER_CFG[t].pal.main}
