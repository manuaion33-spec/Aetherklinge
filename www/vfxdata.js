/* Effekt-Matrix (ab Patch 0.12): reine Daten und Auflösung, kein DOM, kein Zeichnen, kein Zufall.
   4 Effekt-Typen × 11 Elemente × 5 Ausbaustufen. Gezeichnet wird nur in vfx.js.
   Die Kampflogik meldet ein Ereignis (Typ, Element, Stufe, Quelle, Ziel); was daraus wird, steht hier. */
const VFXD=(()=>{
  const TYPES=['dmg','heal','debuff','shield'];
  /* Grundform je Effekt-Typ: Ablauf in Phasen, Richtung, Schwerkraft der Teilchen, Ring-Art */
  const TYPE={
    dmg:   {n:'Schaden', dir:'toTarget',phases:['trail','impact','shards'],ring:'wave', grav:1, at:'tgt'},
    heal:  {n:'Heilung', dir:'up',      phases:['rise','pulse'],           ring:'pulse',grav:-1,at:'tgt'},
    debuff:{n:'Schwächung',dir:'down',  phases:['mark','drip'],            ring:'glyph',grav:1, at:'tgt'},
    shield:{n:'Schild',  dir:'around',  phases:['frame','absorb'],         ring:'frame',grav:0, at:'tgt'}};
  /* Element: Pixel-Palette (dunkel → hell, immer #rrggbb), Pixel-Form, Bewegungsmuster, Zeichen (Glyphe) */
  const EL={
    glut:    {n:'Glut',    pal:['#5a0a00','#d8320a','#ff8a1a','#ffe27a'],px:'ember', mv:'flicker',glyph:'flame'},
    flut:    {n:'Flut',    pal:['#06204a','#1a6ad8','#3ac8ff','#c8f6ff'],px:'drop',  mv:'wave',   glyph:'wave'},
    hain:    {n:'Hain',    pal:['#0a3a12','#2a9a2a','#7ae83a','#e8ffa0'],px:'leaf',  mv:'drift',  glyph:'leaf'},
    sturm:   {n:'Sturm',   pal:['#1a0a4a','#6a3aff','#3af0ff','#ffffff'],px:'spark', mv:'zigzag', glyph:'bolt'},
    licht:   {n:'Licht',   pal:['#6a4a00','#ffc83a','#fff09a','#ffffff'],px:'mote',  mv:'radiate',glyph:'sun'},
    schatten:{n:'Schatten',pal:['#0a0014','#4a0a7a','#a03aff','#ff6ad8'],px:'wisp',  mv:'swirl',  glyph:'eye'},
    frost:   {n:'Frost',   pal:['#0a2a4a','#4aa0e8','#a8e8ff','#ffffff'],px:'flake', mv:'shatter',glyph:'crystal'},
    erde:    {n:'Erde',    pal:['#2a1406','#7a4a1a','#c8902a','#ffe0a0'],px:'rock',  mv:'fall',   glyph:'rune'},
    zeit:    {n:'Zeit',    pal:['#2a1a00','#a07a1a','#ffe9a8','#9af5e0'],px:'tick',  mv:'orbit',  glyph:'clock'},
    aether:  {n:'Aether',  pal:['#14003a','#6a2aff','#ff8af0','#ffffff'],px:'star',  mv:'spiral', glyph:'star'},
    seuche:  {n:'Seuche',  pal:['#142a00','#5a8a0a','#c8f03a','#ff9a3a'],px:'bubble',mv:'bubble', glyph:'spore'}};
  const ELK=Object.keys(EL);
  /* Ausbaustufen 1–5: höhere Stufe = mehr Phasen und Schichten, nicht nur mehr Teilchen */
  const LV=[null,
    {count:10,life:.55,rings:1,glyph:0,shards:0, second:0,crown:0,px:2},
    {count:16,life:.65,rings:1,glyph:1,shards:4, second:0,crown:0,px:2},
    {count:22,life:.75,rings:2,glyph:1,shards:8, second:0,crown:0,px:3},
    {count:28,life:.85,rings:2,glyph:1,shards:12,second:1,crown:0,px:3},
    {count:34,life:.95,rings:3,glyph:2,shards:16,second:1,crown:1,px:4}];
  const MAXLV=LV.length-1;
  /* Stufe aus Kunstart und Entwicklungsstufe (1–14) */
  const KINDLV={art:0,heal:0,buff:0,atk:0,sig:1,ms:1,ult:2,leg:2};
  const tierLv=er=>er>=11?3:er>=8?2:er>=5?1:0;
  const level=(er,kind)=>Math.max(1,Math.min(MAXLV,1+tierLv(er|0)+(KINDLV[kind]|0)));
  /* Feste Budgets je Grafikstufe (Hoch, Mittel, Sparsam) */
  const BUDGET={pool:[320,200,96],shapes:[48,32,16],emitters:[12,8,4],events:32,qMul:[1,.65,.35]};
  /* Status → Effekt-Typ (gute Zustände auf Helden, schlechte auf Gegnern) */
  const STTYPE={shld:'shield',reg:'heal',rein:'shield'};
  const typeOfStatus=(k,good)=>good?(STTYPE[k]||null):'debuff';
  /* Fertiger Plan je Typ, Element und Stufe – einmal beim Laden berechnet, danach nur Nachschlagen */
  const PLAN={};
  for(const t of TYPES)for(const e of ELK)for(let l=1;l<=MAXLV;l++){const T=TYPE[t],E=EL[e],L=LV[l];
    PLAN[t+'|'+e+'|'+l]=Object.freeze({type:t,el:e,lvl:l,phases:T.phases.length+(L.second?1:0)+(L.crown?1:0),dir:T.dir,ring:T.ring,grav:T.grav,
      pal:E.pal,px:E.px,mv:E.mv,glyph:L.glyph?E.glyph:null,glyphN:L.glyph,count:L.count,life:L.life,rings:L.rings,shards:t==='dmg'?L.shards:Math.round(L.shards/2),
      second:L.second,crown:L.crown,pxSize:L.px})}
  const plan=(t,e,l)=>PLAN[t+'|'+(EL[e]?e:'licht')+'|'+Math.max(1,Math.min(MAXLV,l|0))]||null;
  /* Teilchen für eine Grafikstufe (nie über dem Budget) */
  const countFor=(p,q)=>Math.max(2,Math.round(p.count*BUDGET.qMul[q|0]));
  return{TYPES,TYPE,EL,ELK,LV,MAXLV,KINDLV,tierLv,level,BUDGET,STTYPE,typeOfStatus,PLAN,plan,countFor}})();
