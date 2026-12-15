/* Flügel-System (Patch 0.21): reine Daten und Regeln für alle Helden und Stufen, kein DOM, kein Zeichnen, kein Spielstand.
   Gezeichnet wird in wingfx.js (WINGFX). Ein Flügelpaar für alle Stufen ab 4 (ersetzt Körperflügel, Element-Fächer,
   Lichtflügel der Stufen 8–9 und die Prestige-Flügel 10–14).
   Leitlinien: elegante, weich gerundete Federn statt Zacken; die Steigerung kommt über Größe, Reihen und Rand-Akzent,
   NICHT über Farbdichte: je mehr Federn, desto blasser die einzelne Feder. Über dem Kopf bleibt frei (Fächer seitlich). */
const WING=(()=>{
  const CFG={
    lim:16,                 /* vorgezeichnete Flügel im LRU (guard.js „Flügel“) */
    res:2,                  /* Auflösung der Vorzeichnung */
    pivX:5,pivY:-44,        /* Rücken-Pivot (Schulterblätter) im Helden-Koordinatensystem, Fußpunkt = 0,0 */
    art:{pivX:9,pivY:-60,k:1.2},   /* Illustration: Figur größer, Schultern höher */
    a0:-0.98,               /* Winkel der obersten Feder (rad, 0 = waagrecht nach außen): seitlich, nicht über den Kopf */
    flap:[.05,.035,0],      /* Flügelschlag je Grafikstufe Hoch/Mittel/Sparsam */
    hz:1.7,                 /* Flügelschlag pro Sekunde */
    ascLen:.025,            /* Aufstieg: +2,5 % Länge je Rang */
    fil:4,                  /* Aufstieg ab Rang IV: feine Lichtfäden an den Schwungfedern */
    capA:.62,               /* Obergrenze Deckkraft einer Feder */
    headX:16,headTop:-112,headBot:-78,   /* Kopf-Freiraum (für Tests): über dem Kopf zeichnet der Flügel nichts */
    from:8,hold:9};          /* ab 0.21 B: neue Flügel ab Stufe 8, ab Stufe 9 bleibt die Form gleich (10–14 steigern über Rüstung und Aura) */   /* Kopf-Freiraum (für Tests): über dem Kopf zeichnet der Flügel nichts */
  /* Stufe → Form. rows Reihen (hinten Schwungfedern, vorne Deckfedern), n Federn je Reihe, len Länge, w Breite,
     a Deckkraft einer Feder, sat Element-Sättigung, tip Elementanteil an der Spitze, edge Stufenmetall am Rand (ab 10),
     arm Flügelbogen, pair2 zweites, kleineres Paar (13–14) */
  const ST={
    4: {rows:1,n:4,len:34,w:6.2,a:.50,sat:.62,tip:.40,edge:0,  arm:0,  pair2:0, spread:1.05,lift:.10},
    5: {rows:1,n:5,len:40,w:6.6,a:.54,sat:.64,tip:.42,edge:0,  arm:.35,pair2:0, spread:1.15,lift:.10},
    6: {rows:2,n:5,len:44,w:6.8,a:.52,sat:.64,tip:.44,edge:0,  arm:.40,pair2:0, spread:1.20,lift:.10},
    7: {rows:2,n:6,len:48,w:7.0,a:.52,sat:.62,tip:.46,edge:0,  arm:.45,pair2:0, spread:1.25,lift:.12},
    8: {rows:2,n:6,len:52,w:7.2,a:.50,sat:.60,tip:.48,edge:0,  arm:.50,pair2:0, spread:1.30,lift:.12},
    9: {rows:2,n:7,len:56,w:7.2,a:.50,sat:.60,tip:.50,edge:0,  arm:.55,pair2:0, spread:1.32,lift:.12},
    10:{rows:2,n:7,len:60,w:7.4,a:.48,sat:.58,tip:.50,edge:.45,arm:.55,pair2:0, spread:1.35,lift:.12},
    11:{rows:3,n:7,len:63,w:7.4,a:.45,sat:.56,tip:.52,edge:.50,arm:.60,pair2:0, spread:1.38,lift:.13},
    12:{rows:3,n:8,len:66,w:7.4,a:.44,sat:.55,tip:.52,edge:.55,arm:.60,pair2:0, spread:1.40,lift:.13},
    13:{rows:3,n:8,len:69,w:7.6,a:.43,sat:.54,tip:.54,edge:.60,arm:.65,pair2:.42,spread:1.42,lift:.14},
    14:{rows:3,n:9,len:72,w:7.6,a:.42,sat:.52,tip:.55,edge:.65,arm:.65,pair2:.48,spread:1.45,lift:.14}};
  const MINR=4,MAXR=PROG.MAX;
  const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  const toHex=v=>'#'+v.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join('');
  const mix=(a,b,k)=>{const A=hex(a),B=hex(b);return toHex(A.map((v,i)=>v+(B[i]-v)*k))};
  const desat=(c,s)=>{const v=hex(c),l=v[0]*.299+v[1]*.587+v[2]*.114;return toHex(v.map(x=>l+(x-l)*s))};
  const PAL0=['#202838','#6a7a9a','#b8c4dc','#ffffff'];
  const palOf=el=>(typeof VFXD!=='undefined'&&VFXD.EL[el])?VFXD.EL[el].pal:PAL0;
  const metalOf=r=>(typeof TIER_CFG!=='undefined'&&TIER_CFG[r]&&TIER_CFG[r].pal)?TIER_CFG[r].pal.main:'#e8ecf4';
  /* Farben einer Stufe und eines Elements: helle, entsättigte Wurzel → Elementton an der Spitze, Rand im Stufenmetall */
  function colors(r,el){const s=ST[r],P=palOf(el),tipC=desat(P[2],s.sat),midC=desat(P[3],s.sat*.8);
    return Object.freeze({root:mix('#f6f7fb',midC,.25),mid:mix('#f2f4fa',midC,.55),tip:mix(midC,tipC,s.tip),
      shaft:mix('#ffffff',P[3],.2),edge:s.edge?desat(mix(metalOf(r),P[2],.25),.8):null,arm:mix('#fff6e0',P[3],.35),shade:desat(P[1],.5)})}
  const TAB=new Map();
  const show=r=>(r|0)>=CFG.from;
  /* Plan für Stufe r (1–14), Element, Aufstiegsrang, Grafikstufe: eingefroren und wiederverwendet (höchstens 11·11·6·3 Einträge) */
  function plan(r,el,asc,gq){r=Math.max(MINR,Math.min(MAXR,r|0));asc=Math.max(0,Math.min(5,asc|0));gq=Math.max(0,Math.min(2,gq|0));
    r=Math.min(CFG.hold,r);const k=r+'|'+el+'|'+asc+'|'+gq;let p=TAB.get(k);if(p)return p;const s=ST[r],fil=asc>=CFG.fil?1:0;
    p=Object.freeze({r,el,asc,gq,rows:s.rows,n:s.n,len:s.len,w:s.w,a:Math.min(CFG.capA,s.a),spread:s.spread,lift:s.lift,arm:s.arm,edge:s.edge,
      pair2:gq>=2?0:s.pair2,fil,scale:1+CFG.ascLen*asc,flap:CFG.flap[gq],col:colors(r,el),
      key:'w'+r+'|'+el+'|'+fil});           /* Bild-Schlüssel ohne Grafikstufe und Rang: ein Bild für alle Varianten */
    TAB.set(k,p);return p}
  /* Länge der Federn je Reihe und Feder (rein, für Zeichnen und Tests) */
  const rowK=(rows,k)=>1-(rows-1-k)*.24;              /* hinten (k=0) längste Schwungfedern, vorne kürzere Deckfedern */
  const ang=(p,i)=>CFG.a0+i*p.spread/Math.max(1,p.n-1);
  const flen=(p,k,i)=>p.len*rowK(p.rows,k)*(1-.32*i/Math.max(1,p.n-1));
  /* Ausdehnung einer Seite (Helden-Koordinaten, rechts, ohne Flügelschlag): für Tests und Layout-Abschätzung */
  function extent(p){let x1=0,y0=0,y1=0;for(let k=0;k<p.rows;k++)for(let i=0;i<p.n;i++){const a=ang(p,i)-p.lift,L=flen(p,k,i)*p.scale;
      x1=Math.max(x1,CFG.pivX+Math.cos(a)*L);y0=Math.min(y0,CFG.pivY+Math.sin(a)*L);y1=Math.max(y1,CFG.pivY+Math.sin(a)*L)}
    return{x1,y0,y1}}
  return{CFG,ST,plan,show,colors,rowK,ang,flen,extent,size:()=>TAB.size}})();
if(typeof module!=='undefined')module.exports=WING;
