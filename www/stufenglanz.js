/* Stufen-Glanz 14★–20★ (Patch 4.42, CLAUDE.md §93): reine Daten und Regeln, kein DOM, kein Zeichnen, kein Spielstand, kein Zufall.
   Gezeichnet wird nur in stufenglanzfx.js (SGLFX). Ein wiederverwendbares System aus vier Bausteinen, die mit jeder Stufe NEUE Formen bekommen
   (nicht nur mehr Helligkeit, §7):
     rim    leuchtender Rand um die Figur (außerhalb der Silhouette): Linie → Lichthof → Doppelrand → Lauflicht → Prisma → Ätherzacken → Dreifachrand
     sheen  Glanz über die Figur (Kopf ausgenommen, weiche Kanten): ein Band → breiter → zwei Bänder → drei Bänder → Kreuz (Regenbogen-Glanz ab 18 hat ARMFX)
     spark  Funkeln an Randpunkten der Figur (nie auf dem Kopf): 3 → 14, Kreuzstrahlen ab 16, sechs Zacken ab 17, Prisma ab 18, Schwebeteilchen ab 19, Apex-Stern ab 20
     motif  Klassen-Aura hinter der Figur, nur im äußeren Bereich (Gesicht und Oberkörper bleiben frei): Stufe 1–7 der Klassen-Handschrift
   Farben: Stufe = Farbe (eine Quelle: STAUR.COL, stufenaura.js), Klasse = Form und Bewegung (CLS). Die Handschrift einer Klasse steht nur hier;
   eine neue Klasse = ein Eintrag in CLS (Block 2 und folgende), kein neuer Zeichencode für Daten. Maße des Randes in Pixeln des gezeichneten Bildes
   (≈ Geräte-Pixel, siehe heroSharp), Maße der Klassen-Aura in Einheiten der halben Körperhöhe R (heroAnchor). */
const SGLZ=(()=>{
  const F=Object.freeze,MINR=14,MAXR=20;
  /* Stufen-Leiter. Jede Stufe schaltet mindestens eine neue Form ein; einmal eingeschaltet bleibt sie (tests/stufenglanz.js prüft das).
     rim:   w Linienbreite, glow Lichthof (px, 0 = keiner), lines Zahl der Linien (1–3), gap Abstand zwischen den Linien, run Lauflichter, prism Prisma-Rand,
            spike Ätherzacken (Anzahl rundum), sl Zackenlänge (px), a Deckkraft, beat Stärke des Pulses, gp Lichthof/Zacken im Prisma (nur 18; 19 Äther-Blau, 20 Gold)
     sheen: n Bänder, w Breite (Anteil der Figurbreite), a Deckkraft, per Takt (s), prism (immer 0: Regenbogen auf der Rüstung zeichnet ARMFX ab 18), cross gekreuztes Band
     spark: n Funken, z Größe (px), pts Zacken, x Kreuzstrahlen, prism Prismafarben, mote Schwebeteilchen, flare Apex-Stern an der Waffe
     motif: lv Ausbaustufe der Klassen-Aura (1–7), a Deckkraft
     card:  Rahmen der Karten (CSS): bw Randbreite, glow Leuchtweite, ring Innenring, gems Eckzier (0/2/4), halo Außenring, pulse Pulsen, crest Apex-Ecken
     neu:   kurzer Text, was diese Stufe neu zeigt (Evolutionsfenster) */
  const LADDER=F({
    14:F({n:'Glanz-Erwachen',neu:'Leuchtrand, Glanzband und Funkeln',
      rim:F({w:1.4,glow:0,lines:1,gap:0,run:0,prism:0,spike:0,sl:0,a:.9,beat:.12,gp:0}),sheen:F({n:1,w:.16,a:.34,per:3.8,prism:0,cross:0}),
      spark:F({n:3,z:2.4,pts:4,x:0,prism:0,mote:0,flare:0}),motif:F({lv:1,a:.85}),card:F({bw:2,glow:6,ring:1,gems:0,halo:0,pulse:0,crest:0})}),
    15:F({n:'Lichthof',neu:'Lichthof um die Figur, breiterer Glanz, mehr Funken',
      rim:F({w:1.5,glow:3.5,lines:1,gap:0,run:0,prism:0,spike:0,sl:0,a:.92,beat:.16,gp:0}),sheen:F({n:1,w:.2,a:.4,per:3.4,prism:0,cross:0}),
      spark:F({n:5,z:2.7,pts:4,x:0,prism:0,mote:0,flare:0}),motif:F({lv:2,a:.88}),card:F({bw:2,glow:9,ring:2,gems:0,halo:0,pulse:1,crest:0})}),
    16:F({n:'Doppelrand',neu:'Doppelrand, zwei Glanzbänder, Kreuzfunken',
      rim:F({w:1.5,glow:4,lines:2,gap:1,run:0,prism:0,spike:0,sl:0,a:.94,beat:.18,gp:0}),sheen:F({n:2,w:.2,a:.42,per:3.2,prism:0,cross:0}),
      spark:F({n:7,z:3,pts:4,x:1,prism:0,mote:0,flare:0}),motif:F({lv:3,a:.9}),card:F({bw:3,glow:10,ring:2,gems:2,halo:0,pulse:1,crest:0})}),
    17:F({n:'Lauflicht',neu:'Lauflicht um den Rand, sechszackige Funken',
      rim:F({w:1.6,glow:4.5,lines:2,gap:1,run:1,prism:0,spike:0,sl:0,a:.95,beat:.2,gp:0}),sheen:F({n:2,w:.22,a:.44,per:3,prism:0,cross:0}),
      spark:F({n:9,z:3.2,pts:6,x:1,prism:0,mote:0,flare:0}),motif:F({lv:4,a:.92}),card:F({bw:3,glow:12,ring:2,gems:4,halo:0,pulse:1,crest:0})}),
    18:F({n:'Prisma',neu:'Prisma-Rand, Prismafunken, Prisma-Aura',
      rim:F({w:1.7,glow:5,lines:2,gap:1,run:1,prism:1,spike:0,sl:0,a:.95,beat:.22,gp:1}),sheen:F({n:2,w:.24,a:.46,per:2.9,prism:0,cross:0}),
      spark:F({n:10,z:3.4,pts:6,x:1,prism:1,mote:0,flare:0}),motif:F({lv:5,a:.94}),card:F({bw:3,glow:13,ring:3,gems:4,halo:0,pulse:1,crest:0})}),
    19:F({n:'Ätherzacken',neu:'Ätherzacken am Rand, drei Glanzbänder, Schwebeteilchen',
      rim:F({w:1.7,glow:6,lines:2,gap:1,run:1,prism:1,spike:22,sl:8.5,a:.96,beat:.24,gp:0}),sheen:F({n:3,w:.22,a:.46,per:2.8,prism:0,cross:0}),
      spark:F({n:12,z:3.5,pts:6,x:1,prism:1,mote:6,flare:0}),motif:F({lv:6,a:.96}),card:F({bw:3,glow:14,ring:3,gems:4,halo:1,pulse:1,crest:0})}),
    20:F({n:'Apex',neu:'Dreifachrand, zwei Lauflichter, Kreuzglanz, Apex-Stern',
      rim:F({w:1.8,glow:6.5,lines:3,gap:1,run:2,prism:1,spike:28,sl:9.5,a:1,beat:.28,gp:0}),sheen:F({n:3,w:.24,a:.5,per:2.6,prism:0,cross:1}),
      spark:F({n:14,z:3.8,pts:8,x:1,prism:1,mote:8,flare:1}),motif:F({lv:7,a:1}),card:F({bw:4,glow:16,ring:3,gems:4,halo:2,pulse:1,crest:1})})});
  /* Klassen-Handschrift. motif: Form der Klassen-Aura, n: Zahl der Formen je Ausbaustufe 1–7 (höchstens 6 kreisende Begleiter, §7; Flammen stehen am Boden),
     tint: Klassenfarbe (wird zu mix Anteilen in Rand-Kern, Glanz und Aura gemischt), acc: Klassen-Akzent, spark: Funkenform,
     sa: Deckkraft-Faktor des Glanzes (Block 2 leiser, damit Gesicht, Robe und Konturen lesbar bleiben)
     sheen: Glanzbewegung (h waagrecht, slash steil, throb Puls-Ring nach außen, d schräg, rise steigt waagrecht auf, sink Ring zieht sich zusammen, wave wogt und verwebt),
     shear: Neigung des Glanzbandes, sp: Tempo-Faktor, beat: Herzschlag-Puls (Rand und Aura), card: Kartenrahmen-Motiv, n2: Name der Handschrift,
     pm: Prisma-Farben (18+) zur Klassenfarbe gezogen (0 = reines Prisma; Hexenmeister und Fluchweber gedämpft, damit nichts bunt überladen wirkt),
     rim: Rand-Charakteristik beim Vorzeichnen (m: '' keine, notch helle Runen-Kerben auf der äußeren Linie, shadow dunkler Schattensaum vor dem Lichthof
          und schmale lange Zacken, wave wogender Lichthof und genähte äußere Linie, crack gezackte Raumrisse nach außen mit hellen Bruchkanten und Leeren-Schimmer; n Zahl der Kerben/Stiche/Wellen rundum, a Anteil), drift: seitliches Schweben der Funken (px).
     Block 1: Tank, Krieger, Berserker. Block 2: Magier (arkan, klar, kristallin), Hexenmeister (dunkel, dämonisch-arkan, scharf), Fluchweber (fließend, verwebend, schwebend). Abyss-Magier (§95): Raumrisse, Leere, gebrochenes Licht. */
  const R0=F({m:'',n:0,a:0});
  const CLS=F({
    tank:F({k:'tank',n2:'Bollwerk',motif:'shield',n:F([2,3,4,4,5,6,6]),tint:'#8fb6ff',acc:'#ffd27a',mix:.3,spark:'rivet',sheen:'h',shear:.22,sp:.8,beat:0,card:'wall',pm:0,rim:R0,drift:0,sa:1}),
    atk:F({k:'atk',n2:'Klinge',motif:'blade',n:F([2,3,4,4,5,6,6]),tint:'#e6f0ff',acc:'#ff9a4a',mix:.25,spark:'glint',sheen:'slash',shear:.95,sp:1.35,beat:0,card:'slash',pm:0,rim:R0,drift:0,sa:1}),
    ber:F({k:'ber',n2:'Blutrausch',motif:'flame',n:F([3,4,5,6,7,8,9]),tint:'#ff2a3a',acc:'#ffb03a',mix:.35,spark:'ember',sheen:'throb',shear:0,sp:1,beat:1,card:'rage',pm:0,rim:R0,drift:0,sa:1}),
    /* Magier: Kristalle schweben seitlich (2 → 6), Arkan-Kreis am Boden mit Runen-Kerben, Orbit-Funken, Runensäulen, Hexagramm, Lichtfäden. Klar und kühl. */
    mag:F({k:'mag',n2:'Arkanum',motif:'arcane',n:F([2,2,4,4,4,6,6]),tint:'#bfe6ff',acc:'#d9c8ff',mix:.32,spark:'crystal',sheen:'rise',shear:.3,sp:1.1,beat:0,card:'rune',pm:.22,
      rim:F({m:'notch',n:36,a:.16}),drift:0,sa:.7}),
    /* Hexenmeister: Schattenlache und Höllensiegel am Boden, Dornen steigen seitlich (2 → 6), Siegelrunen, Schattenranken, Dornenkranz. Dunkel mit giftgrünem Akzent. */
    hex:F({k:'hex',n2:'Höllensiegel',motif:'sigil',n:F([2,2,4,4,6,6,6]),tint:'#8a2cff',acc:'#86ff5c',mix:.4,spark:'thorn',sheen:'sink',shear:0,sp:1.5,beat:0,card:'sigil',pm:.5,
      rim:F({m:'shadow',n:0,a:.6}),drift:0,sa:.5}),
    /* Fluchweber: Fluchfäden wogen seitlich (2 → 6), genähter Bodenring, Zopf, Geisterflämmchen, Puppenkreuze mit Fäden, Fluchnetz. Magenta und Geistertürkis. */
    flu:F({k:'flu',n2:'Fluchgespinst',motif:'threads',n:F([2,2,3,4,4,5,6]),tint:'#e05cff',acc:'#7cf0ff',mix:.34,spark:'wisp',sheen:'wave',shear:.55,sp:.9,beat:0,card:'thread',pm:.42,
      rim:F({m:'wave',n:6,a:.2}),drift:5,sa:.6}),
    /* Abyss-Magier (ab 4.44, §95): Raumrisse und Leere. Rand mit gezackten Rissen und Leeren-Schimmer (Risse werden je Stufe mehr und länger), Splitter-Funken
       (ab 17 sechszackig), gebrochenes Glanzband, Aura: Risslinien → Splitter → geöffnete Risse → tiefere Struktur → Leeren-Strudel → Riss-Blitze und Sog → Riss-Rahmen. Indigo und Kalt-Cyan. */
    aby:F({k:'aby',n2:'Dimensionsbruch',motif:'rift',n:F([2,2,2,4,4,4,6]),tint:'#5b3dff',acc:'#5cf0ff',mix:.38,spark:'shard',sheen:'fracture',shear:.7,sp:1.2,beat:0,card:'rift',pm:.38,
      rim:F({m:'crack',n:10,a:.5}),drift:0,sa:.55}),
    /* Standard für alle übrigen Klassen, bis ihr Block eine eigene Handschrift einträgt: Stufen-Leiter ohne Klassen-Aura */
    base:F({k:'base',n2:'Glanz',motif:null,n:F([0,0,0,0,0,0,0]),tint:'#ffffff',acc:'#ffe9a0',mix:0,spark:'star',sheen:'d',shear:.45,sp:1,beat:0,card:'base',pm:0,rim:R0,drift:0,sa:1})});
  const ROLE=F({tank:'tank',atk:'atk',ber:'ber',mag:'mag',hex:'hex',flu:'flu',aby:'aby'});
  /* Gruppe aus der Rolle (Kampf-Einheit, Held, Form) oder aus dem Klassenfeld des Roster-Helden (RST.groupOf, §107) */
  const kindOf=h=>{if(!h)return'base';const r=h.role;if(r&&ROLE[r])return ROLE[r];if(r)return'base';
    if(h.rst&&typeof RST!=='undefined'){const g=RST.groupOf(h);if(g&&ROLE[g.role])return ROLE[g.role]}return'base'};
  const clampR=r=>{r|=0;return r<MINR?0:r>MAXR?MAXR:r};
  const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const mix=(a,b,k)=>{const A=hex(a),B=hex(b);let s='#';for(let i=0;i<3;i++){const v=Math.round(A[i]+(B[i]-A[i])*k);s+=(v<16?'0':'')+v.toString(16)}return s};
  const stageCol=r=>(typeof STAUR!=='undefined'&&STAUR.COL[r])?STAUR.COL[r]:F(['#ffd27a','#fff6d8','#ffb04a']);
  const PRISM=()=>typeof STAUR!=='undefined'?STAUR.PRISM:F(['#ff6f8e','#ffa96f','#ffe36f','#8effa3','#6fe6ff','#8e9cff','#d28eff','#ff8ee6']);
  const EDGE='#0b0716';   /* dunkle Kontur (§7: normal überblenden, dunkle Kante, satte Farben) */
  /* Plan je (Stufe, Klasse, Grafikstufe): alle Zahlen und fertigen Farben, eingefroren, einmal gebaut (feste Tabelle, 7 × 8 × 3 = 168 Einträge). Im Bild nur Nachschlagen. */
  const PL={};let nPl=0;
  function build(r,k,gq){const L=LADDER[r],C=CLS[k],S=stageCol(r),q=gq|0,lo=q>=1,off=q>=2;
    const col=F({main:S[0],light:S[1],acc:S[2],core:mix(S[1],C.tint,C.mix),edge:EDGE,motif:mix(S[0],C.tint,C.mix*.35),motif2:mix(S[2],C.acc,.4),gloss:mix(S[1],C.tint,C.mix*.6),
      ca:mix(C.acc,S[1],.25),deep:mix(EDGE,C.tint,.38)});   /* ca: Klassen-Akzent mit etwas Stufenlicht, deep: dunkle Klassenfarbe (Schatten, Rauch) */
    const rim=L.rim,sh=L.sheen,sp=L.spark,mo=L.motif;
    return F({r,k,gq:q,name:L.n,neu:L.neu,cls:C,col,prism:C.pm?F(PRISM().map(v=>mix(v,C.tint,C.pm))):PRISM(),
      rim:F({w:rim.w,glow:off?0:rim.glow,lines:rim.lines,gap:rim.gap,run:off?0:rim.run,prism:rim.prism,gp:rim.gp,spike:off?0:rim.spike,sl:rim.sl,a:rim.a,beat:off?0:rim.beat}),
      sheen:F({n:off?0:lo?Math.min(1,sh.n):sh.n,w:sh.w,a:sh.a*C.sa,per:sh.per/C.sp,prism:sh.prism,cross:lo?0:sh.cross,shear:C.shear,mode:C.sheen}),
      spark:F({n:off?0:lo?(sp.n+1)>>1:sp.n,z:sp.z,pts:sp.pts,x:sp.x,prism:sp.prism,mote:lo?0:sp.mote,flare:off?0:sp.flare,shape:C.spark}),
      motif:F({kind:C.motif,lv:mo.lv,n:C.n[mo.lv-1]|0,a:mo.a,ext:off?0:lo?Math.min(mo.lv,3):mo.lv,anim:off?0:1,beat:C.beat}),
      card:L.card})}
  function plan(r,h,gq){r=clampR(r);if(!r)return null;const k=typeof h==='string'?(CLS[h]?h:'base'):kindOf(h),q=gq|0;
    const a=PL[r]||(PL[r]={}),b=a[k]||(a[k]=[]);let p=b[q];if(!p){p=b[q]=build(r,k,q);nPl++}return p}
  /* feste Zahl in 0..1 aus Zähler und Salz (kein Zufall, kein Zustand) */
  const rnd=(i,k)=>{let h=(Math.imul(i+1,2654435761)^Math.imul(k+1,40503))>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return(h>>>0)/4294967296};
  /* Herzschlag (Doppelschlag „lub-dub“) in 0..1 für eine Phase 0..1 */
  const beat=ph=>{ph-=Math.floor(ph);const a=(ph-.08)/.055,b=(ph-.27)/.06;return Math.exp(-a*a)+.62*Math.exp(-b*b)};
  /* Wertungszahl einer Stufe (für Tests und Anzeige): Summe der eingeschalteten Formen und Mengen */
  const score=r=>{const L=LADDER[clampR(r)];if(!L)return 0;const R=L.rim,S=L.sheen,P=L.spark;
    return R.lines*2+(R.glow>0)+R.run*2+R.prism*2+(R.spike>0)*2+S.n+S.prism+S.cross+P.n*.25+(P.pts>4)+P.x+P.prism+(P.mote>0)+P.flare*2+L.motif.lv};
  /* Text für das Evolutionsfenster: was die Zielstufe neu zeigt, mit Klassen-Handschrift */
  const neuText=(r,h)=>{r=clampR(r);if(!r)return'';const k=kindOf(h),C=CLS[k];return'Glanz '+r+'★: '+LADDER[r].neu+(C.motif?' · '+C.n2+'-Aura Stufe '+LADDER[r].motif.lv:'')};
  return F({MINR,MAXR,LADDER,CLS,ROLE,EDGE,kindOf,clampR,plan,rnd,beat,score,neuText,mix,size:()=>nPl})})();
if(typeof module!=='undefined')module.exports.SGLZ=SGLZ;
