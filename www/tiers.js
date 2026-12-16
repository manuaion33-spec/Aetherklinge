/* tiers.js · Entwicklungsstufen 1–20: DATEN (TIER_CFG) und AUFLÖSUNG (TIERS).
   Hier steht, WAS eine Stufe ist (Name, Farben, Formen, Schichten, Grenzen) und welche Schichten für Stufe, Element und
   Grafikstufe gelten. Gezeichnet wird in tierfx.js, nicht hier.
   Stufen 1–9 behalten ihr bisheriges Aussehen (draw.js); sie stehen nur als legacy-Einträge hier, Namen und Farben
   kommen weiterhin aus RAR in data.js. Prestige-Schichten gibt es für Stufe 10–20 (15–20 setzen die Prisma-Linie von 14 fort: gleiche Formensprache, mehr Elemente, eigene Palette).

   Unterscheidung:  STUFE   = Form (Flügel, Aufbau, Strömungen, Lichtbalken, Krone, Siegel-Zacken, Waffen-Saum) und Metallfarbe.
                    ELEMENT = Farbton von Aura, Flügelspitzen, Strömungen, Siegelkern, Begleitern und Waffen-Saum (aus ELEM[el].c).
   Steigerung: jede Stufe bekommt MEHR und MARKANTERE Formen (Zacken, Sicheln, Balken, Kronenspitzen, Zungen), nicht nur Helligkeit. */

/* Grafikstufe (save.opt.q: 0 Hoch, 1 Mittel, 2 Sparsam) → erlaubte Schichten */
const TIER_QUALITY=[
  {layers:['seal','aura'],pulse:1},   // Hoch: alles, mit Bewegung
  {layers:['seal','aura'],        pulse:1},   // Mittel: ohne Begleiter
  {layers:['seal'],                                                          pulse:0}    // Sparsam: nur Siegel, ohne Bewegung
];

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
      seal:'ticks', spikes:0,  sig:'blades',   flow:2, streak:0,  crest:null,      wfx:2, halo:null,     wing:{kind:'feather',n:5,len:60,w:6.5,rows:1,spread:1.45,lift:.2}, orbit:null,
      lim:{auraA:.7,orbit:0},
      soft:{a:.7,sat:.7}},
  11:{n:'Kosmisch',    pal:{main:'#6b5cff',deep:'#10124a',acc:'#35e0ff',edge:'#03041a',glow:'#4a6bff'},
      layers:['seal','aura'],
      seal:'stars', spikes:0,  sig:'burst',    flow:3, streak:5,  crest:'sigil',   wfx:3, halo:null,     wing:{kind:'feather',n:6,len:72,w:7.5,rows:2,spread:1.5,lift:.2},  orbit:{kind:'planets',n:3},
      lim:{auraA:.75,orbit:3},
      soft:{a:.72,sat:.72}},
  12:{n:'Transzendent',pal:{main:'#a050f0',deep:'#2e0b66',acc:'#ffd978',edge:'#12032c',glow:'#c07bff'},
      layers:['seal','aura'],
      seal:'hex',   spikes:6,  sig:'crystals', flow:3, streak:7,  crest:'crystal', wfx:4, halo:'single', wing:{kind:'crystal',n:5,len:78,w:8,rows:2,spread:1.45,lift:.2},   orbit:{kind:'gems',n:4},
      lim:{auraA:.75,orbit:4},
      soft:{a:.74,sat:.74}},
  13:{n:'Unendlich',   pal:{main:'#f0a820',deep:'#5a2e00',acc:'#fff1b8',edge:'#1f0e00',glow:'#ffb83a'},
      layers:['seal','aura'],
      seal:'double',spikes:16, sig:'sun',      flow:4, streak:9,  crest:'gold',    wfx:5, halo:'double', wing:{kind:'feather',n:7,len:84,w:7.5,rows:2,spread:1.55,lift:.2}, orbit:{kind:'arc',n:2},
      lim:{auraA:.8,orbit:2},
      soft:{a:.76,sat:.76}},
  14:{n:'Allmächtig',  pal:{main:'#e8ecff',deep:'#221c64',acc:'#ff9ad9',edge:'#0a0a28',glow:'#b7c4ff',opal:['#ff6fb5','#6fd8ff','#ffe36f','#a98aff']},
      layers:['seal','aura'],
      seal:'prism', spikes:24, sig:'zodiac',   flow:5, streak:11, crest:'crown',   wfx:6, halo:null,     wing:{kind:'feather',n:8,len:96,w:8.5,rows:3,spread:1.7,lift:.25}, orbit:{kind:'shields',n:3},
      lim:{auraA:.85,orbit:3},
      soft:{a:.78,sat:.78}},
  /* 15–20: Prisma-Linie von 14 weitergeführt. Die FORM bleibt (Prismasiegel, Tierkreis, Krone, Strömungen, Opal-Verläufe), gesteigert wird die ANZAHL
     (Zacken, Sicheln, Lichtbalken, Waffenzungen, Schilde, Federn) und die Palette (opal = vier Verlaufsfarben der Stufe). Die Dämpfung steigt langsam,
     damit der Held im Zentrum lesbar bleibt (soft.a höchstens .84). Das Flügelbild ist fest groß vorgezeichnet (len höchstens 100). */
  15:{n:'Urgewaltig',pal:{main:'#ffc89a',deep:'#3a1608',acc:'#ff7a3a',edge:'#140600',glow:'#ff9a52',opal:['#ff7a3a','#ffd06a','#ff5a6a','#ffe9a8']},
      layers:['seal','aura'],
      seal:'prism', spikes:26, sig:'zodiac', flow:6, streak:12, crest:'crown', wfx:7, halo:null, wing:{kind:'feather',n:9,len:97,w:8.5,rows:3,spread:1.72,lift:0.25}, orbit:{kind:'shields',n:4},
      lim:{auraA:0.86,orbit:4},
      soft:{a:0.79,sat:0.79}},
  16:{n:'Gottgleich',pal:{main:'#8affd8',deep:'#0a3a34',acc:'#3affb0',edge:'#021412',glow:'#5affd0',opal:['#3affb0','#6fd8ff','#c8ffe8','#38b8a0']},
      layers:['seal','aura'],
      seal:'prism', spikes:28, sig:'zodiac', flow:6, streak:12, crest:'crown', wfx:8, halo:null, wing:{kind:'feather',n:9,len:98,w:8.5,rows:3,spread:1.74,lift:0.25}, orbit:{kind:'shields',n:4},
      lim:{auraA:0.87,orbit:4},
      soft:{a:0.8,sat:0.8}},
  17:{n:'Schöpferisch',pal:{main:'#ffe27a',deep:'#4a3a06',acc:'#fff6c8',edge:'#1a1400',glow:'#ffe27a',opal:['#ffe27a','#ffb04a','#fff6c8','#ffd23a']},
      layers:['seal','aura'],
      seal:'prism', spikes:30, sig:'zodiac', flow:7, streak:13, crest:'crown', wfx:8, halo:null, wing:{kind:'feather',n:10,len:99,w:8.5,rows:3,spread:1.76,lift:0.26}, orbit:{kind:'shields',n:5},
      lim:{auraA:0.88,orbit:5},
      soft:{a:0.81,sat:0.81}},
  18:{n:'Prismatisch',pal:{main:'#ff9ae8',deep:'#2a1a64',acc:'#6fe8ff',edge:'#0e0828',glow:'#ff9ae8',opal:['#ff6fb5','#6fd8ff','#ffe36f','#9aff8a']},
      layers:['seal','aura'],
      seal:'prism', spikes:32, sig:'zodiac', flow:7, streak:13, crest:'crown', wfx:9, halo:null, wing:{kind:'feather',n:10,len:100,w:8.5,rows:3,spread:1.78,lift:0.26}, orbit:{kind:'shields',n:5},
      lim:{auraA:0.89,orbit:5},
      soft:{a:0.82,sat:0.82}},
  19:{n:'Jenseitig',pal:{main:'#9ad0ff',deep:'#101e5a',acc:'#d8a8ff',edge:'#040a28',glow:'#9ad0ff',opal:['#6fa8ff','#d8a8ff','#6fffe8','#ff9ae8']},
      layers:['seal','aura'],
      seal:'prism', spikes:34, sig:'zodiac', flow:8, streak:13, crest:'crown', wfx:9, halo:null, wing:{kind:'feather',n:11,len:100,w:8.5,rows:3,spread:1.8,lift:0.27}, orbit:{kind:'shields',n:6},
      lim:{auraA:0.9,orbit:6},
      soft:{a:0.83,sat:0.83}},
  20:{n:'Unvergänglich',pal:{main:'#fff2c8',deep:'#2a1650',acc:'#ffe9a0',edge:'#10082a',glow:'#fff2c8',opal:['#ff8ab8','#8ae8ff','#fff08a','#b79aff']},
      layers:['seal','aura'],
      seal:'prism', spikes:36, sig:'zodiac', flow:8, streak:13, crest:'crown', wfx:10, halo:null, wing:{kind:'feather',n:12,len:100,w:8.5,rows:3,spread:1.82,lift:0.28}, orbit:{kind:'shields',n:6},
      lim:{auraA:0.9,orbit:6},
      soft:{a:0.84,sat:0.84}}
};
const TIER_TOP=20;   /* höchste Prestige-Stufe (gleich MAXR in data.js) */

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
  function build(er,el,gq){
    const cfg=TIER_CFG[er],Q=TIER_QUALITY[Math.max(0,Math.min(2,gq|0))],ec=(typeof ELEM!=='undefined'&&ELEM[el])?ELEM[el].c:'#888888';
    const layers=cfg.layers.filter(l=>Q.layers.includes(l)),con=contrast(cfg.pal,ec),N=(gq|0)>=1?128:176,k=er+'|'+el;
    /* keys: Schlüssel der vorgezeichneten Sprites (TSPR), einmal je Plan gebaut, im Bild keine Verkettung (§36) */
    const keys=Object.freeze({a:'a'+k,st:'st'+k,s:'s'+er+'|'+con.kind+'|'+cfg.seal+'|'+N+'|'+el,g:'g'+k,fl:'fl'+k,w:'w'+k,h:'h'+er+'|'+con.kind+'|'+cfg.halo,c:'c'+k,f:'f'+k});
    return Object.freeze({keys,N,tier:er,active:layers.length>0,pal:cfg.pal,seal:cfg.seal,spikes:cfg.spikes,sig:cfg.sig,flow:cfg.flow,streak:cfg.streak,crest:cfg.crest,wfx:cfg.wfx,
      halo:cfg.halo,wing:cfg.wing,orbit:cfg.orbit,layers,auraA:cfg.lim.auraA,sa:cfg.soft?cfg.soft.a:1,sat:cfg.soft?cfg.soft.sat:1,pulse:Q.pulse,gq:gq|0,el,con})}
  return{
    /* Plan für (Stufe, Element, Grafikstufe). Unter Stufe 10 gibt es keine Prestige-Schichten. */
    plan(er,el,gq){if(!(er>=10))return NONE;er=Math.min(TIER_TOP,er|0);const a=PL[er]||(PL[er]={}),b=a[el]||(a[el]=[]);
      let p=b[gq|0];if(!p){if(n>=LIM){for(const k in PL)delete PL[k];n=0;return this.plan(er,el,gq)}p=b[gq|0]=build(er,el,gq);n++}return p},
    cfg(t){return TIER_CFG[Math.max(1,Math.min(TIER_TOP,t|0))]},
    isPrestige:t=>t>=10,
    name(t){const c=TIER_CFG[t];return c&&c.n?c.n:(typeof RAR!=='undefined'&&RAR[t]?RAR[t].n:'')},
    main(t){const c=TIER_CFG[t];return c&&c.pal?c.pal.main:(typeof RAR!=='undefined'&&RAR[t]?RAR[t].c:'#fff')},
    size(){return n}
  }})();

/* Name und Hauptfarbe der Prestige-Stufen in die gemeinsame Tabelle übernehmen (eine Quelle). Stufen 1–9 bleiben unberührt. */
for(let t=10;t<=TIER_TOP;t++){RAR[t].n=TIER_CFG[t].n;RAR[t].c=TIER_CFG[t].pal.main}
/* Rüstungs-Schimmer (ab Patch 0.21 B), nur Daten. Gezeichnet in armorfx.js (ARMFX).
   10–13: feiner Lichtglanz auf der Rüstung (Körper unter dem Kopf), Grundglanz a, wandernder Streifen band, Breite bw, Takt per (s).
          Steigerung über Breite und Takt, die Deckkraft bleibt niedrig (Figur bleibt lesbar). Farbe: Stufenmetall, gemischt mit dem Element.
   14:    schwarz leuchtende Rüstung (dark = Deckkraft des Schwarz), rote Kante (rim) und rote Blitze (bolts je Blitzbild, fps Blitzwechsel).
   15–20: wie 14, aber eigene Kantenfarbe (col), Blitzfarbe (bp = Name in BOLT.PAL), getönter Schwarzton (dc), 4–5 Blitze und eine Helligkeit ba (18/19 unter 1: kein Überstrahlen). Stufe 20 hat schwarze Blitze (bp obsidian) mit violetter Leuchtkante, ba 1, Strichbreite ×1,35 (bwk), weniger Aussetzer (skip .22).
   18–20: zusätzlich ein Regenbogen-Glanzwisch (rb): Farbverlauf von oben nach unten, nur auf der Rüstung, im wandernden Streifen
          (Breite bw, Takt per, Anteil act des Takts, Deckkraft a höchstens .4). Stufe 1–17 haben kein rb. */
const TIER_ARMOR=Object.freeze({
  head:.42,feather:.08,                       /* Kopf frei: Rüstung beginnt bei 42 % der Körperhöhe (ohne Waffenspitze), weich ausgeblendet über 8 % */
  10:Object.freeze({a:.14,band:.42,bw:9, per:3.4,mix:.25}),
  11:Object.freeze({a:.17,band:.46,bw:11,per:3.0,mix:.35}),
  12:Object.freeze({a:.20,band:.50,bw:12,per:2.7,mix:.40}),
  13:Object.freeze({a:.23,band:.55,bw:14,per:2.4,mix:.45}),
  14:Object.freeze({a:.10,band:.30,bw:12,per:2.6,mix:0,dark:.58,rim:.85,headMul:1,bolts:4,fps:9,red:'#ff2a36',core:'#ffd0d4',field:Object.freeze({side:.3,top:.1,ground:.04,skip:.25})}),
  15:Object.freeze({a:.10,band:.30,bw:12,per:2.6,mix:0,dark:.6,rim:.85,headMul:1,bolts:4,fps:9,col:'#ff8a2a',bp:'orange',core:'#fff0dc',dc:[20,7,4],field:Object.freeze({side:.3,top:.1,ground:.04,skip:.25})}),
  16:Object.freeze({a:.10,band:.30,bw:12,per:2.6,mix:0,dark:.6,rim:.85,headMul:1,bolts:4,fps:10,col:'#2affc0',bp:'mint',core:'#e2fff6',dc:[3,16,14],field:Object.freeze({side:.3,top:.1,ground:.04,skip:.25})}),
  17:Object.freeze({a:.10,band:.30,bw:12,per:2.6,mix:0,dark:.6,rim:.85,headMul:1,bolts:5,fps:10,col:'#ffd23a',bp:'gold',core:'#fffbe0',dc:[18,14,3],field:Object.freeze({side:.3,top:.1,ground:.04,skip:.25})}),
  18:Object.freeze({a:.10,band:.30,bw:12,per:2.6,mix:0,dark:.62,rim:.85,headMul:1,bolts:5,fps:11,col:'#ff6fe0',bp:'rose',core:'#ffe6f8',dc:[16,5,18],field:Object.freeze({side:.3,top:.1,ground:.04,skip:.3}),ba:.95,rb:Object.freeze({a:.34,bw:16,per:3.4,act:.45})}),
  19:Object.freeze({a:.10,band:.30,bw:12,per:2.6,mix:0,dark:.62,rim:.85,headMul:1,bolts:5,fps:11,col:'#6fa8ff',bp:'azure',core:'#e6f0ff',dc:[5,9,22],field:Object.freeze({side:.3,top:.1,ground:.04,skip:.3}),ba:.9,rb:Object.freeze({a:.36,bw:17,per:3.2,act:.45})}),
  20:Object.freeze({a:.10,band:.30,bw:12,per:2.6,mix:0,dark:.64,rim:.85,headMul:1,bolts:5,fps:12,col:'#fff2c8',bp:'obsidian',core:'#000000',dc:[11,7,20],field:Object.freeze({side:.3,top:.1,ground:.04,skip:.22}),ba:1,bwk:1.35,rb:Object.freeze({a:.38,bw:18,per:3.0,act:.45})})});
if(typeof module!=='undefined')module.exports.TIER_ARMOR=TIER_ARMOR;
