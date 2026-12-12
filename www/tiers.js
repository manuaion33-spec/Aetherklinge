/* tiers.js · Entwicklungsstufen 1–14: DATEN (TIER_CFG) und AUFLÖSUNG (TIERS).
   Hier steht, WAS eine Stufe ist (Name, Farben, Formen, Schichten, Grenzen) und welche Schichten für Stufe, Element und
   Grafikstufe gelten. Gezeichnet wird in tierfx.js, nicht hier.
   Stufen 1–9 behalten ihr bisheriges Aussehen (draw.js); sie stehen nur als legacy-Einträge hier, Namen und Farben
   kommen weiterhin aus RAR in data.js. Prestige-Schichten gibt es für Stufe 10–14.

   Unterscheidung:  STUFE   = Form (Flügel, Signature-Aufbau, Siegel, Heiligenschein) und Metallfarbe der Palette.
                    ELEMENT = Farbton von Aura, Flügelspitzen, Siegel-Innenring und Begleitern (aus ELEM[el].c). */

/* Grafikstufe (save.opt.q: 0 Hoch, 1 Mittel, 2 Sparsam) → erlaubte Schichten */
const TIER_QUALITY=[
  {layers:['seal','aura','sig','wings','halo','mark','orbit'],pulse:1},   // Hoch: alles, mit Bewegung
  {layers:['seal','aura','sig','wings','halo','mark'],        pulse:1},   // Mittel: ohne Begleiter
  {layers:['seal','wings'],                                   pulse:0}    // Sparsam: Siegel und Flügel, ohne Bewegung
];

const TIER_CFG={
  1:{legacy:1},2:{legacy:1},3:{legacy:1},4:{legacy:1},5:{legacy:1},6:{legacy:1},7:{legacy:1},8:{legacy:1},9:{legacy:1},
  /* main = Metall/Hauptfarbe · deep = dunkle Fläche (Kontrast) · acc = Akzent · edge = feine Kontrastkante · glow = Leuchtfarbe */
  10:{n:'Ewig',        pal:{main:'#c9d6ea',deep:'#1d2c52',acc:'#59b8ff',edge:'#0b1226',glow:'#7fc8ff'},
      layers:['seal','aura','sig','wings'],
      seal:'ticks', sig:'blades',  halo:null,     wing:{kind:'feather',n:5,len:60,w:6.5,rows:1,spread:1.45,lift:.2}, orbit:null,
      lim:{auraA:.7,orbit:0}},
  11:{n:'Kosmisch',    pal:{main:'#6b5cff',deep:'#10124a',acc:'#35e0ff',edge:'#03041a',glow:'#4a6bff'},
      layers:['seal','aura','sig','wings','orbit'],
      seal:'stars', sig:'stars',   halo:null,     wing:{kind:'feather',n:6,len:72,w:7.5,rows:2,spread:1.5,lift:.2},  orbit:{kind:'planets',n:3},
      lim:{auraA:.75,orbit:3}},
  12:{n:'Transzendent',pal:{main:'#a050f0',deep:'#2e0b66',acc:'#ffd978',edge:'#12032c',glow:'#c07bff'},
      layers:['seal','aura','sig','wings','halo','orbit'],
      seal:'hex',   sig:'crystals',halo:'single', wing:{kind:'crystal',n:5,len:78,w:8,rows:2,spread:1.45,lift:.2},   orbit:{kind:'gems',n:4},
      lim:{auraA:.75,orbit:4}},
  13:{n:'Unendlich',   pal:{main:'#f0a820',deep:'#5a2e00',acc:'#fff1b8',edge:'#1f0e00',glow:'#ffb83a'},
      layers:['seal','aura','sig','wings','halo','orbit'],
      seal:'double',sig:'sun',     halo:'double', wing:{kind:'feather',n:7,len:84,w:7.5,rows:2,spread:1.55,lift:.2}, orbit:{kind:'arc',n:2},
      lim:{auraA:.8,orbit:2}},
  14:{n:'Allmächtig',  pal:{main:'#e8ecff',deep:'#221c64',acc:'#ff9ad9',edge:'#0a0a28',glow:'#b7c4ff',opal:['#ff6fb5','#6fd8ff','#ffe36f','#a98aff']},
      layers:['seal','aura','sig','wings','mark','orbit'],
      seal:'prism', sig:'zodiac',  halo:null,     wing:{kind:'feather',n:8,len:96,w:8.5,rows:3,spread:1.7,lift:.25}, orbit:{kind:'shields',n:3},
      lim:{auraA:.85,orbit:3}}
};

/* ── Auflösung ── */
const hexRGB=h=>{h=h.replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]};
const lumOf=h=>{const [r,g,b]=hexRGB(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};

const TIERS=(()=>{
  const PL={},LIM=200;let n=0;   // PL[stufe][element][grafikstufe] = Plan; harter Eintrags-Deckel
  const NONE=Object.freeze({tier:0,active:false,layers:[]});
  /* Kontrast Held ↔ Prestige-Farbe: nahe Farben bekommen eine kräftigere Kontrastkante, helle Paletten eine dunkle Kante,
     dunkle Paletten eine helle (so bleiben Helden aller Elemente lesbar). */
  function contrast(pal,elColor){
    const lp=lumOf(pal.main),le=lumOf(elColor||'#888888'),d=Math.abs(lp-le),light=lp>.35,low=d<.18;
    return{edgeCol:light?pal.edge:'#e9f6ff',edgeA:low?.9:.65,glowMul:low?.65:1,kind:light?'d':'l'}}
  function build(er,el,gq){
    const cfg=TIER_CFG[er],Q=TIER_QUALITY[Math.max(0,Math.min(2,gq|0))],ec=(typeof ELEM!=='undefined'&&ELEM[el])?ELEM[el].c:'#888888';
    const layers=cfg.layers.filter(l=>Q.layers.includes(l));
    return Object.freeze({tier:er,active:layers.length>0,pal:cfg.pal,seal:cfg.seal,sig:cfg.sig,halo:cfg.halo,wing:cfg.wing,orbit:cfg.orbit,layers,
      auraA:cfg.lim.auraA,pulse:Q.pulse,gq:gq|0,el,con:contrast(cfg.pal,ec)})}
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
