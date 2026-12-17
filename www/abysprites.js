/* abysprites.js · Abgeleitete Helden-Sprites (ab Patch 4.44, CLAUDE.md §95). Reine Daten, kein DOM, kein Zeichnen.
   Die vier Abyss-Magier (ids 36–39) haben KEINE eigenen Bilddateien: draw.js (heroDerive) baut ihre Sprites einmal beim Start
   aus einem vorhandenen Helden-Bild (src = Index in HSD.list): gespiegelt (flip), Farbton gedreht (rot, sat; Haut bleibt),
   helle graue Flächen in den Abyss-Ton (low), alter Stabkopf entfernt (clr; cx2 = [Radius, kleinster waagrechter Abstand, größter senkrechter Abstand] für breite Stabköpfe wie die Sonne; tip = fester Ansatz am Stab, hang = Kristall hängt am Haken) und durch einen Leerenkristall ersetzt (orb),
   dazu feine leuchtende Raumrisse auf der Robe unterhalb des Halses (Farben cr/cc, Keim seed). heldsprites.js (erzeugt) bleibt unverändert.
   Maße (bh, neck, cy) kommen von der Basis, die waagrechten Mitten (gx, fx) sind gespiegelt. */
const HSDX=(()=>{const F=Object.freeze;
  const D=[
    {src:15,col:1,rot:-35,sat:1.15,low:{h:250,s:.2,v:.9},orb:[200,50,11],clr:25,tip:[189,78],cr:'#5cf0ff',cc:'#9a7cff',seed:11},   /* Zerath (Aether): Schattenmagier, indigoblau */
    {src:23,col:2,rot:-50,sat:1.1,low:{h:200,s:.2,v:.9},orb:[216,71,10],clr:17,gl:42,gs:.3,cx2:[34,-12,40],tip:[217,52],hang:1,cr:'#7cfff0',cc:'#5b3dff',seed:23},    /* Kassia (Zeit): Kapuzenträgerin, die Laterne wird zum Leerenkristall, türkis */
    {src:14,col:3,rot:-18,sat:.95,low:{h:262,s:.22,v:.58},orb:[191,55,12],clr:22,gl:36,cx2:[44,-36,30],cr:'#ffb347',cc:'#8a6cff',seed:14},   /* Brontis (Erde): Sonnenmagier, weiße Robe wird obsidian-violett, Bernstein-Risse */
    {src:20,col:4,rot:75,sat:1.1,low:{h:280,s:.18,v:.92},orb:[201,50,11],clr:18,cr:'#7cf0ff',cc:'#c08cff',seed:20}];  /* Ysolde (Sturm): Stabträgerin, blau wird violett */
  const base=typeof HSD!=='undefined'?HSD:null;
  const list=D.map(d=>{const b=base&&base.list[d.src]||{};return F({src:d.src,flip:1,row:10,col:d.col,rot:d.rot,sat:d.sat,low:F(d.low),orb:F(d.orb),clr:d.clr||d.orb[2]+3,gl:d.gl||0,gs:d.gs||0,cx2:d.cx2?F(d.cx2):null,tip:d.tip?F(d.tip):null,hang:d.hang|0,cr:d.cr,cc:d.cc,seed:d.seed,
    bh:b.bh,neck:b.neck,cy:b.cy,gx:-(b.gx||0),fx:-(b.fx||0)})});
  /* Haut und helle Haare bleiben (Farbton, Sättigung, Helligkeit), damit das Gesicht lesbar bleibt */
  const SKIN=F({h0:5,h1:48,s0:.12,s1:.7,v0:.42});
  /* Leuchten des alten Stabkopfs (gelb/orange, sehr satt, hell): wird im Umkreis gl gelöscht; blondes Haar ist weniger satt */
  const GLOW=F({h0:18,h1:62,s:.62,v:.6});
  return F({from:36,n:list.length,list:F(list),SKIN,GLOW,crackN:6})})();
