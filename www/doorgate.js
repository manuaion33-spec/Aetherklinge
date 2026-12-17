/* doorgate.js · Tor-Öffnung beim Beschwören, 7★–20★ (ab Patch 4.45). Reine Daten und Rechnung: kein DOM, kein Zeichnen,
   kein Zufall, keine Uhr. Gezeichnet wird in doorgatefx.js (DOORFX); game.js startet, überspringt und beendet.
   Drei Akte: ruhiges Tor mit Bodenkreis → aufbrechender Lichtbruch mit Funken und Splittern → mythischer Dimensionsriss mit Leeren-Blick.
   Jede Stufe schaltet etwas dazu (Muster, Ringe, Strahlen, Splitter, Risse, Wirbel), höhere Stufen bekommen neue FORMEN, nicht nur Helligkeit. */
const DOOR=(()=>{
  const F=Object.freeze,MIN=7,MAX=20;
  /* Fünf Muster. Farben #rrggbb (hexA schneidet auf 7 Zeichen). */
  const STAGE=F([
    F({k:'rune',n:'Basis-Rune',from:7,to:12,col:F({main:'#e8c46a',glow:'#fff2c2',deep:'#3a2a10',door:'#2a2140',edge:'#ffd37a'})}),
    F({k:'wake',n:'Erwachendes Tor',from:13,to:14,col:F({main:'#7fe0ff',glow:'#e8fbff',deep:'#0e2a44',door:'#1c2648',edge:'#ffe08a'})}),
    F({k:'light',n:'Lichtbruch',from:15,to:17,col:F({main:'#fff0a0',glow:'#ffffff',deep:'#7a4a10',door:'#2e2448',edge:'#ffd23a'})}),
    F({k:'rift',n:'Dimensionsriss',from:18,to:19,col:F({main:'#8a6cff',glow:'#5cf0ff',deep:'#14072e',door:'#170e30',edge:'#ff5ad0'})}),
    F({k:'myth',n:'Mythischer Riss',from:20,to:20,col:F({main:'#ffd34a',glow:'#ffffff',deep:'#05020e',door:'#0c0620',edge:'#5cf0ff'})})]);
  /* Akzent je Stufe (Runen, Funken): innerhalb eines Musters steigt er, damit auch 7→8 oder 15→16 sichtbar anders ist */
  const ACC=F({7:'#ff9a4a',8:'#ff7a5a',9:'#ff5a8a',10:'#e85aff',11:'#b46aff',12:'#7a8aff',13:'#5cd8ff',14:'#ff5a3c',
    15:'#ffb03a',16:'#2affc0',17:'#ffd23a',18:'#c07aff',19:'#5cf0ff',20:'#ffd34a'});
  const PRISM=F(['#ff5a6a','#ffb03a','#fff06a','#5aff9a','#5ad8ff','#9a7aff']);
  const stageOf=t=>{t|=0;if(t<MIN)return -1;if(t>MAX)t=MAX;for(let i=0;i<STAGE.length;i++)if(t<=STAGE[i].to)return i;return STAGE.length-1};

  /* Mengen je Stufe (Index = Stufe − 7). Jede Spalte steigt nie, und jede Stufe hat mindestens eine Spalte mehr als die vorige. */
  //              7  8  9 10 11 12 13 14 15 16 17 18 19 20
  const RINGS =F([1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 5]);   // Ringe im Bodenkreis
  const RUNES =F([6, 8, 8,10,12,12,14,16,16,18,18,20,22,24]);   // Runenmarken im Bodenkreis
  const SPARK =F([8,10,12,12,14,16,18,20,22,24,26,26,28,32]);   // aufsteigende Funken
  const PANEL =F([1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4]);   // Musterlinien auf den Torflügeln
  const RAYS  =F([0, 0, 2, 2, 3, 3, 5, 6, 8,10,12,12,14,16]);   // Lichtstrahlen aus dem Spalt
  const SHARD =F([0, 0, 0, 0, 0, 0, 0, 0, 6, 8,11,12,14,16]);   // Licht-/Kristallsplitter (ab Lichtbruch)
  const EDGE  =F([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 2, 2, 3]);   // gebrochene Lichtkanten am Spalt
  const CRACK =F([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 7, 9]);   // Riss-Linien (ab Dimensionsriss)
  const BOLT  =F([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 4]);   // Riss-Blitze (ab 19)
  const VORT  =F([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,24,32,40]);   // wirbelnde Teilchen (ab Dimensionsriss)
  const STARS =F([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,36]);   // Sterne im Leeren-Blick (nur 20)
  const WAVES =F([0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3]);   // Druckwellen beim Durchbruch
  const SHAKE =F([0, 0, 0, 0, 0, 0, 1, 1.5, 2, 2.5, 3, 4, 5, 7]);
  const FLASH =F([.08,.09,.1,.12,.14,.16,.2,.25,.3,.34,.4,.46,.52,.72]);
  const DARK  =F([.12,.14,.16,.18,.2,.22,.3,.34,.4,.44,.48,.58,.64,.78]);   // Abdunkeln des Hintergrunds
  /* Zeiten in Sekunden je Muster: aufladen, Spannungs-Pause, öffnen, Ausklang bis zur Enthüllung */
  const TIME=F([F({ch:.9,hold:0,op:.7,out:.7}),F({ch:1.1,hold:0,op:.8,out:.8}),F({ch:1.3,hold:0,op:.9,out:.9}),F({ch:1.5,hold:.3,op:1,out:1}),F({ch:1.7,hold:.9,op:1.1,out:1.4})]);
  /* Grafikstufen: 0 Hoch, 1 Mittel, 2 Sparsam (das Nötigste: Bodenkreis, Torflügel, Spalt, Risse; keine Teilchen, kein Wackeln, gedämpfter Blitz) */
  const Q=F([F({part:1,shake:1,flash:1,stars:1,bolt:1}),F({part:.6,shake:.6,flash:.85,stars:.6,bolt:1}),F({part:0,shake:0,flash:.35,stars:0,bolt:0})]);
  const POOL=160;   // feste Teilchenzahl in doorgatefx.js; die Mengen unten passen immer hinein

  function mk(t,q){const i=t-MIN,s=stageOf(t),S=STAGE[s],T=TIME[s],G=Q[q],pm=G.part;
    const sp=Math.round(SPARK[i]*pm),sh=Math.round(SHARD[i]*(q>=2?.5:pm)),vo=Math.round(VORT[i]*pm),st=Math.round(STARS[i]*G.stars);
    const ch=T.ch,hold=T.hold,op=T.op,out=T.out,tb=ch+hold+op;   // tb: Durchbruch (Tor ganz offen)
    return F({t,q,s,k:S.k,label:t>=13?(t>=15&&t<=17?'LICHTBRUCH':t>=18&&t<=19?'RISS-ZUG':t===20?'MYTHISCHER RISS':'ERWACHENDES TOR'):'',
      sub:t>=15?t+'★':'',col:S.col,acc:ACC[t],prism:t>=15,
      rings:RINGS[i],runes:RUNES[i],panel:PANEL[i],rays:RAYS[i],edge:EDGE[i],crack:CRACK[i],bolt:BOLT[i]*G.bolt,
      spark:sp,shard:sh,vort:vo,stars:st,waves:WAVES[i],lens:t===20?1:0,
      shake:SHAKE[i]*G.shake,flash:FLASH[i]*G.flash,dark:DARK[i],
      ch,hold,op,out,tb,T:tb+out,n:Math.min(POOL,sp+sh+vo+st)})}
  /* Feste Tabelle [Grafikstufe][Stufe]: einmal beim Laden, danach nur Nachschlagen */
  const TAB=F([0,1,2].map(q=>{const o=[];for(let t=MIN;t<=MAX;t++)o[t]=mk(t,q);return F(o)}));
  const plan=(t,q)=>{t|=0;if(t<MIN)return null;if(t>MAX)t=MAX;return TAB[q>2?2:q<0?0:q|0][t]};
  /* Dauer bis zur Enthüllung in Millisekunden. Unter 7★ der bisherige Takt (1,9 s, ab 5★ 2,6 s). */
  const dur=(t,q)=>{const p=plan(t,q);return p?Math.round(p.T*1000):t>=5?2600:1900};
  /* Ablauf zum Zeitpunkt tt (Sekunden seit Start), geschrieben in ein festes Feld (keine Objekte):
     O[0] Akt (0 aufladen, 1 Spannung, 2 öffnen, 3 Ausklang, 4 fertig), O[1] Laden 0..1, O[2] Spannung 0..1, O[3] Öffnen 0..1 (geglättet),
     O[4] Durchbruch-Hülle (springt beim Durchbruch auf 1 und klingt ab), O[5] Ausklang 0..1, O[6] Puls der Spannung (Herzschlag), O[7] Abdunkeln 0..1 */
  const O=new Float64Array(8);
  const cl=v=>v<0?0:v>1?1:v,sm=v=>{v=cl(v);return v*v*(3-2*v)};
  function at(p,tt){if(!p){O.fill(0);O[0]=4;return O}
    const a=p.ch,b=a+p.hold,c=p.tb;
    O[0]=tt<a?0:tt<b?1:tt<c?2:tt<p.T?3:4;
    O[1]=cl(tt/a);O[2]=p.hold?cl((tt-a)/p.hold):tt>=a?1:0;O[3]=sm((tt-b)/p.op);
    const d=tt-c+.12;O[4]=d<0?0:d<.12?d/.12:Math.max(0,1-(d-.12)/(.2+.2*p.out));   /* kurzer Blitz, danach ist der Durchbruch zu sehen */
    O[5]=cl((tt-c)/p.out);
    O[6]=O[0]===1?.5+.5*Math.sin(O[2]*Math.PI*2*3-Math.PI/2):0;   // drei Herzschläge in der Spannungs-Pause
    O[7]=cl(tt/(a*.6))*(1-.6*O[5]);
    return O}
  /* Feste Zahlenfolge für Teilchen und Risse (kein Zufall): gleicher Index, gleicher Wert */
  const rnd=(i,k)=>{let x=((i|0)*374761393+(k|0)*668265263)|0;x=(x^(x>>>13))*1274126177|0;return((x^(x>>>16))>>>0)/4294967296};
  return F({MIN,MAX,STAGE,ACC,PRISM,POOL,Q,TIME,stageOf,plan,dur,at,O,rnd,
    COLS:F({RINGS,RUNES,SPARK,PANEL,RAYS,SHARD,EDGE,CRACK,BOLT,VORT,STARS,WAVES,SHAKE,FLASH,DARK})})})();
