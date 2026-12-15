/* tiers.js · Entwicklungsstufen 1–14: DATEN (TIER_CFG) und AUFLÖSUNG (TIERS).
   Hier steht, WAS eine Stufe ist (Name, Farben, Formen, Schichten, Grenzen) und welche Schichten für Stufe, Element und
   Grafikstufe gelten. Gezeichnet wird in tierfx.js, nicht hier.
   Stufen 1–9 behalten ihr bisheriges Aussehen (draw.js); sie stehen nur als legacy-Einträge hier, Namen und Farben
   kommen weiterhin aus RAR in data.js. Prestige-Schichten gibt es für Stufe 10–14.

   Unterscheidung:  STUFE   = Form (Flügel, Aufbau, Strömungen, Lichtbalken, Krone, Siegel-Zacken, Waffen-Saum) und Metallfarbe.
                    ELEMENT = Farbton von Aura, Flügelspitzen, Strömungen, Siegelkern, Begleitern und Waffen-Saum (aus ELEM[el].c).
   Steigerung: jede Stufe bekommt MEHR und MARKANTERE Formen (Zacken, Sicheln, Balken, Kronenspitzen, Zungen), nicht nur Helligkeit. */

/* Grafikstufe (save.opt.q: 0 Hoch, 1 Mittel, 2 Sparsam) → erlaubte Schichten */
const TIER_QUALITY=[
  {layers:['seal','aura','orbit'],pulse:1},   // Hoch: alles, mit Bewegung und Begleitern (ab Stufe 11)
  {layers:['seal','aura'],        pulse:1},   // Mittel: ohne Begleiter
  {layers:['seal'],                                                          pulse:0}    // Sparsam: nur Siegel, ohne Bewegung
];

/* Waffen-Veredelung je Entwicklungsstufe (Index = Anzahl Entwicklungen ev = Stufe − 1). Stufe 1–9: 0,1,2,3,3,4,4,5,5; Stufe 10–14: 6 bis 10.
   Die Zeichnung (draw.js) kennt ab 1 und ab 2 eigene Formen (unverändert); ab 3 wachsen Leuchten und Edelstein weiter, gedeckelt. Reine Zahlen, kein neuer Cache-Eintrag. */
const WEAPON_REF=Object.freeze([0,1,2,3,3,4,4,5,5,6,7,8,9,10]);
const weaponRef=ev=>WEAPON_REF[Math.max(0,Math.min(13,ev|0))];

const TIER_CFG={
  1:{legacy:1},2:{legacy:1},3:{legacy:1},4:{legacy:1},5:{legacy:1},6:{legacy:1},7:{legacy:1},8:{legacy:1},9:{legacy:1},
  /* main = Metall/Hauptfarbe · deep = dunkle Fläche (Kontrast) · acc = Akzent · edge = feine Kontrastkante · glow = Leuchtfarbe
     seal = Siegelform · spikes = Zacken am Siegelrand · sig = Signature-Aufbau · flow = Zahl der Strömungs-Sicheln ·
     streak = Zahl der Boden-Lichtbalken · crest = Kronen-/Symbol-Motiv über dem Kopf · wfx = Zungen des Waffen-Saums ·
     wing = Flügelform · halo = Heiligenschein · orbit = Begleiter ·
     soft = Dämpfung: a = Deckkraft-Faktor aller Prestige-Schichten, sat = Sättigung (1 = voll). Steigt leicht mit der Stufe,
            damit Flügel, Spitzen und Flächen nicht wuchtig wirken und der Held im Zentrum lesbar bleibt. */
  10:{n:'Ewig',        pal:{main:'#c9d6ea',deep:'#1d2c52',acc:'#59b8ff',edge:'#0b1226',glow:'#7fc8ff'},
      layers:['seal','aura'],
      seal:'ticks', spikes:0,  sig:'blades',   flow:2, streak:3,  crest:null,      wfx:2, halo:null,     wing:{kind:'feather',n:5,len:60,w:6.5,rows:1,spread:1.45,lift:.2}, orbit:null,
      lim:{auraA:.7,orbit:0},
      soft:{a:.7,sat:.7}},
  11:{n:'Kosmisch',    pal:{main:'#6b5cff',deep:'#10124a',acc:'#35e0ff',edge:'#03041a',glow:'#4a6bff'},
      layers:['seal','aura','orbit'],
      seal:'stars', spikes:0,  sig:'burst',    flow:3, streak:5,  crest:'sigil',   wfx:3, halo:null,     wing:{kind:'feather',n:6,len:69,w:7,rows:2,spread:1.52,lift:.2},  orbit:{kind:'planets',n:2},
      lim:{auraA:.75,orbit:2},
      soft:{a:.72,sat:.72}},
  12:{n:'Transzendent',pal:{main:'#a050f0',deep:'#2e0b66',acc:'#ffd978',edge:'#12032c',glow:'#c07bff'},
      layers:['seal','aura','orbit'],
      seal:'hex',   spikes:8,  sig:'crystals', flow:3, streak:7,  crest:'crystal', wfx:4, halo:'single', wing:{kind:'crystal',n:7,len:78,w:7.5,rows:2,spread:1.58,lift:.2},   orbit:{kind:'gems',n:3},
      lim:{auraA:.75,orbit:3},
      soft:{a:.74,sat:.74}},
  13:{n:'Unendlich',   pal:{main:'#f0a820',deep:'#5a2e00',acc:'#fff1b8',edge:'#1f0e00',glow:'#ffb83a'},
      layers:['seal','aura','orbit'],
      seal:'double',spikes:16, sig:'sun',      flow:4, streak:9,  crest:'gold',    wfx:5, halo:'double', wing:{kind:'feather',n:8,len:87,w:8,rows:2,spread:1.64,lift:.2}, orbit:{kind:'arc',n:3},
      lim:{auraA:.8,orbit:3},
      soft:{a:.76,sat:.76}},
  14:{n:'Allmächtig',  pal:{main:'#e8ecff',deep:'#221c64',acc:'#ff9ad9',edge:'#0a0a28',glow:'#b7c4ff',opal:['#ff6fb5','#6fd8ff','#ffe36f','#a98aff']},
      layers:['seal','aura','orbit'],
      seal:'prism', spikes:24, sig:'zodiac',   flow:5, streak:11, crest:'crown',   wfx:6, halo:'double', wing:{kind:'feather',n:9,len:96,w:8.5,rows:3,spread:1.7,lift:.25}, orbit:{kind:'shields',n:4},
      lim:{auraA:.85,orbit:4},
      soft:{a:.78,sat:.78}}
};

/* ── Auflösung ── */
const hexRGB=h=>{h=h.replace('#','');if(h.length===3)h=h.replace(/./g,'$&$&');return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]};
/* Farbe zur neutralen Helligkeit hin entsättigen (k = 1 unverändert) */
const softHex=(h,k)=>{const c=hexRGB(h),l=c[0]*.299+c[1]*.587+c[2]*.114;return'#'+c.map(v=>Math.round(l+(v-l)*k).toString(16).padStart(2,'0')).join('')};
const lumOf=h=>{const [r,g,b]=hexRGB(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};

const TIERS=(()=>{
  const PL={},LIM=200;let n=0;   // PL[stufe][element][grafikstufe] = Plan; harter Eintrags-Deckel
  const NONE=Object.freeze({tier:0,active:false,layers:[]});
  /* Kontrast Held ↔ Prestige-Farbe: nahe Farben bekommen eine kräftigere Kontrastkante, helle Paletten eine dunkle Kante,
     dunkle Paletten eine helle (so bleiben Helden aller Elemente lesbar). */
  function contrast(pal,elColor){
    const lp=lumOf(pal.main),le=lumOf(elColor||'#888888'),d=Math.abs(lp-le),light=lp>.35,low=d<.18;
    return{edgeCol:light?pal.edge:'#e9f6ff',edgeA:low?.9:.65,glowMul:low?.65:1,kind:light?'d':'l'}}
  /* Begleiter einmal je Plan vorbereiten (Farben, Cache-Schlüssel, Größen, Sprite-Argumente): im Bild keine Listen, keine Verkettung, keine Pfeilfunktionen (§36) */
  function orbitPlan(o,ec,pal,er){if(!o)return null;const n=Math.min(6,o.n|0),cols=[],keys=[],args=[];
    for(let i=0;i<n;i++){const col=o.kind==='planets'?[ec,pal.acc,'#a98aff'][i%3]:ec;cols.push(col);keys.push('o'+o.kind+'|'+col+'|'+er);args.push({kind:o.kind,col,p:null})}
    return Object.freeze({kind:o.kind,n:n,cols:Object.freeze(cols),keys:Object.freeze(keys),args:Object.freeze(args),sz:Object.freeze(o.kind==='gems'?[11,17]:o.kind==='shields'?[14,17]:[13,15])})}
  function build(er,el,gq){
    const cfg=TIER_CFG[er],Q=TIER_QUALITY[Math.max(0,Math.min(2,gq|0))],ec=(typeof ELEM!=='undefined'&&ELEM[el])?ELEM[el].c:'#888888';
    const layers=cfg.layers.filter(l=>Q.layers.includes(l)),con=contrast(cfg.pal,ec),N=(gq|0)>=1?128:176,k=er+'|'+el;
    /* keys: Schlüssel der vorgezeichneten Sprites (TSPR), einmal je Plan gebaut, im Bild keine Verkettung (§36) */
    const keys=Object.freeze({a:'a'+k,st:'st'+k,s:'s'+er+'|'+con.kind+'|'+cfg.seal+'|'+N+'|'+el,g:'g'+k,fl:'fl'+k,w:'w'+k,h:'h'+er+'|'+con.kind+'|'+cfg.halo,c:'c'+k,f:'f'+k});
    const orbit=orbitPlan(cfg.orbit,ec,cfg.pal,er);
    const plan=Object.freeze({keys,N,tier:er,active:layers.length>0,pal:cfg.pal,seal:cfg.seal,spikes:cfg.spikes,sig:cfg.sig,flow:cfg.flow,streak:cfg.streak,crest:cfg.crest,wfx:cfg.wfx,
      halo:cfg.halo,wing:cfg.wing,orbit,layers,auraA:cfg.lim.auraA,sa:cfg.soft?cfg.soft.a:1,sat:cfg.soft?cfg.soft.sat:1,pulse:Q.pulse,gq:gq|0,el,con});
    if(orbit)for(const a of orbit.args)a.p=plan;
    return plan}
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

/* Name und Hauptfarbe der Prestige-Stufen in die gemeinsame Tabelle übernehmen (eine Quelle). Stufen 1–9 bleiben unberührt. */
for(let t=10;t<=14;t++){RAR[t].n=TIER_CFG[t].n;RAR[t].c=TIER_CFG[t].pal.main}
/* Rüstungs-Schimmer (ab Patch 0.21 B), nur Daten. Gezeichnet in armorfx.js (ARMFX).
   10–13: feiner Lichtglanz auf der Rüstung (Körper unter dem Kopf), Grundglanz a, wandernder Streifen band, Breite bw, Takt per (s).
          Steigerung über Breite und Takt, die Deckkraft bleibt niedrig (Figur bleibt lesbar). Farbe: Stufenmetall, gemischt mit dem Element.
   14:    schwarz leuchtende Rüstung (dark = Deckkraft des Schwarz), rote Kante (rim) und rote Blitze (bolts je Blitzbild, fps Blitzwechsel). */
const TIER_ARMOR=Object.freeze({
  head:.42,feather:.08,                       /* Kopf frei: Rüstung beginnt bei 42 % der Körperhöhe (ohne Waffenspitze), weich ausgeblendet über 8 % */
  10:Object.freeze({a:.14,band:.42,bw:9, per:3.4,mix:.25}),
  11:Object.freeze({a:.17,band:.46,bw:11,per:3.0,mix:.35}),
  12:Object.freeze({a:.20,band:.50,bw:12,per:2.7,mix:.40}),
  13:Object.freeze({a:.23,band:.55,bw:14,per:2.4,mix:.45}),
  14:Object.freeze({a:.10,band:.30,bw:12,per:2.6,mix:0,dark:.58,rim:.85,headMul:1,bolts:4,fps:9,red:'#ff2a36',core:'#ffd0d4',field:Object.freeze({side:.3,top:.1,ground:.04,skip:.25})})});
if(typeof module!=='undefined')module.exports.TIER_ARMOR=TIER_ARMOR;
