/* abysprites.js · Abgeleitete Helden-Sprites (ab Patch 4.44, CLAUDE.md §95). Reine Daten, kein DOM, kein Zeichnen.
   Die vier Abyss-Magier (ids 36–39) haben KEINE eigenen Bilddateien: draw.js (heroDerive) baut ihre Sprites einmal beim Start
   aus einem vorhandenen Helden-Bild (src = Index in HSD.list): gespiegelt (flip), Farbton gedreht (rot, sat; Haut bleibt),
   helle graue Flächen in den Abyss-Ton (low), alter Stabkopf entfernt (clr; cx2 = [Radius, kleinster waagrechter Abstand, größter senkrechter Abstand] für breite Stabköpfe wie die Sonne; tip = fester Ansatz am Stab, hang = Kristall hängt am Haken) und durch einen Leerenkristall ersetzt (orb),
   dazu feine leuchtende Raumrisse auf der Robe unterhalb des Halses (Farben cr/cc, Keim seed). heldsprites.js (erzeugt) bleibt unverändert.
   Maße (bh, neck, cy) kommen von der Basis, die waagrechten Mitten (gx, fx) sind gespiegelt. */
const HSDX=(()=>{const F=Object.freeze,SC=.8;   /* SC: Maßstab der umgefärbten Sprites (40–45) */
  const D=[
    {src:15,col:1,rot:-35,sat:1.15,low:{h:250,s:.2,v:.9},orb:[200,50,11],clr:25,tip:[189,78],cr:'#5cf0ff',cc:'#9a7cff',seed:11},   /* Zerath (Aether): Schattenmagier, indigoblau */
    {src:23,col:2,rot:-50,sat:1.1,low:{h:200,s:.2,v:.9},orb:[216,71,10],clr:17,gl:42,gs:.3,cx2:[34,-12,40],tip:[217,52],hang:1,cr:'#7cfff0',cc:'#5b3dff',seed:23},    /* Kassia (Zeit): Kapuzenträgerin, die Laterne wird zum Leerenkristall, türkis */
    {src:14,col:3,rot:-18,sat:.95,low:{h:262,s:.22,v:.58},orb:[191,55,12],clr:22,gl:36,cx2:[44,-36,30],cr:'#ffb347',cc:'#8a6cff',seed:14},   /* Brontis (Erde): Sonnenmagier, weiße Robe wird obsidian-violett, Bernstein-Risse */
    {src:20,col:4,rot:75,sat:1.1,low:{h:280,s:.18,v:.92},orb:[201,50,11],clr:18,cr:'#7cf0ff',cc:'#c08cff',seed:20}];  /* Ysolde (Sturm): Stabträgerin, blau wird violett */
  /* 2er-Packs P1–P3 (ab 4.57, CLAUDE.md §108), ids 40–45: nur umgefärbt, kein Stabkopf, kein Kristall (kein orb). heroDerive nimmt dafür heroTint:
     spiegeln, Farbton um hc auf ht zusammenziehen (Faktor hk, Haut bleibt), helle graue Flächen in den Ton low, Helligkeit val, ein Motiv mo nur auf der Figur unterhalb des Halses
     (Farben m1/m2, Keim seed) und verkleinern auf sc (Speicher: 46 Sprites passen so in das unveränderte Budget „Helden-Sprites“ in guard.js). */
  const T=[
    {src:22,col:1,hc:60,ht:82,hk:.5,sat:1.05,val:.92,low:{h:78,s:.2,v:.78},mo:'spore',m1:'#c8f03a',m2:'#5f7a14',seed:40},   /* Hexenmeister × Seuche: Seuchen-Sporen, gelbgrün */
    {src:12,col:2,hc:215,ht:30,hk:.3,sat:.9,val:.82,low:{h:30,s:.16,v:.84},mo:'quake',m1:'#ffb45a',m2:'#5a3518',seed:41},   /* Magier × Erde: Bebenrisse, Ocker */
    {src:8,col:3,hc:240,ht:44,hk:.3,sat:1,val:1.05,low:{h:44,s:.1,v:1},mo:'prism',m1:'#fff3c0',m2:'#9fd8ff',seed:42},   /* Schütze × Licht: Prisma-Glanzpunkte, Gold */
    {src:7,col:4,hc:130,ht:195,hk:.35,sat:.95,val:1,low:{h:200,s:.12,v:.96},mo:'rime',m1:'#e8fbff',m2:'#5fc8f0',seed:43},   /* Krieger × Frost: Reif an der Rüstung, Eiscyan */
    {src:2,col:5,hc:105,ht:174,hk:.35,sat:1,val:.95,low:{h:172,s:.12,v:.9},mo:'clock',m1:'#7ff5e0',m2:'#0e5a50',seed:44},   /* Tank × Zeit: Zeiger und Zifferblatt-Bögen, Türkis */
    {src:18,col:6,hc:210,ht:125,hk:.45,sat:1,val:.95,low:{h:110,s:.14,v:.86},mo:'thorn',m1:'#8ff07a',m2:'#1f5a22',seed:45}];  /* Assassine × Hain: Dornenranken, Grün */
  /* Turm-Einzelheld Nachtklinge Jin (ab 4.59, CLAUDE.md §110), id 46: Basis Nyx (16), gespiegelt, Indigo-Schwarz (Haut bleibt). Eigene Felder:
     dg  Reliktdolch des Abgrunds: Klingen-Pixel (Farbton h0–h1, satt und hell, ab Zeile y0) werden blutrot (c1), ihr heller Kern (v ab core) gold (c2)
     eye blaue Augen ab Stufe from als Laufzeit-Überlagerung in drawHero (Mitten p, Radien r, Farbe c, Glanz l, Leuchtgröße g); darunter bleiben die roten Augen der Basis (geschützt im Umkreis pr)
     sc  eigener kleiner Maßstab: Jin passt so in den freien Rest des unveränderten Budgets „Helden-Sprites“ (guard.js, 2 GB), siehe §110. */
  const J=[{src:16,col:1,hc:275,ht:236,hk:.3,sat:.95,val:.8,low:{h:236,s:.14,v:.7},mo:'prism',m1:'#ffd36a',m2:'#c81828',seed:46,sc:.58,
    dg:{y0:126,h0:250,h1:330,s:.45,v:.6,core:.82,c1:'#c81828',c2:'#ffd36a'},eye:{from:14,p:[[167,85],[149,83.5]],r:[2.2,2.8],pr:5,c:'#3fb8ff',l:'#e8fbff',g:3.2}}];
  const base=typeof HSD!=='undefined'?HSD:null;
  const list=D.map(d=>{const b=base&&base.list[d.src]||{};return F({src:d.src,flip:1,row:10,col:d.col,rot:d.rot,sat:d.sat,low:F(d.low),orb:F(d.orb),clr:d.clr||d.orb[2]+3,gl:d.gl||0,gs:d.gs||0,cx2:d.cx2?F(d.cx2):null,tip:d.tip?F(d.tip):null,hang:d.hang|0,cr:d.cr,cc:d.cc,seed:d.seed,
    bh:b.bh,neck:b.neck,cy:b.cy,gx:-(b.gx||0),fx:-(b.fx||0)})}).concat(T.map(d=>{const b=base&&base.list[d.src]||{};return F({src:d.src,flip:1,row:11,col:d.col,hc:d.hc,ht:d.ht,hk:d.hk,sat:d.sat,val:d.val,low:F(d.low),orb:null,mo:d.mo,m1:d.m1,m2:d.m2,seed:d.seed,sc:SC,
    bh:b.bh,neck:b.neck,cy:b.cy,gx:-(b.gx||0),fx:-(b.fx||0)})})).concat(J.map(d=>{const b=base&&base.list[d.src]||{},e=d.eye;return F({src:d.src,flip:1,row:12,col:d.col,hc:d.hc,ht:d.ht,hk:d.hk,sat:d.sat,val:d.val,low:F(d.low),orb:null,mo:d.mo,m1:d.m1,m2:d.m2,seed:d.seed,sc:d.sc,
    dg:F(d.dg),eye:F({from:e.from,p:F(e.p.map(F)),r:F(e.r),pr:e.pr,c:e.c,l:e.l,g:e.g}),bh:b.bh,neck:b.neck,cy:b.cy,gx:-(b.gx||0),fx:-(b.fx||0)})}));
  /* Haut und helle Haare bleiben (Farbton, Sättigung, Helligkeit), damit das Gesicht lesbar bleibt */
  const SKIN=F({h0:5,h1:48,s0:.12,s1:.7,v0:.42});
  /* Leuchten des alten Stabkopfs (gelb/orange, sehr satt, hell): wird im Umkreis gl gelöscht; blondes Haar ist weniger satt */
  const GLOW=F({h0:18,h1:62,s:.62,v:.6});
  return F({from:36,n:list.length,list:F(list),SKIN,GLOW,crackN:6,moN:9})})();
