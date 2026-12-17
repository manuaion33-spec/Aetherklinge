/* homehd.js · Großer HD-Homescreen (CLAUDE.md §100): reine Daten und Regeln. Kein DOM, kein Spielstand, kein Zufall, keine Uhr. */
const HHD=(()=>{const F=Object.freeze;
  const METAL=F({gold:F(['#fff3c4','#e8c46a','#b8913a','#6a4a10']),silver:F(['#ffffff','#d8e4f0','#8a9ab0','#2a3448']),
    bronze:F(['#ffe0b0','#d8963a','#8a5a20','#3a2008']),brass:F(['#fff0b0','#c8b060','#8a7a30','#3a3410'])});
  const KINDS=F({roof:F(['spike','dome','leaf','rod','halo','gothic','ice','step','clock','crystal','bulb']),
    cel:F(['eclipse','sun','canopy','storm','halo','moon','aurora','dust','clock','twin','sick']),
    isl:F(['obsidian','coral','grove','peak','marble','shard','berg','mesa','gear','geode','fungus']),
    mote:F(['ember','bubble','firefly','spark','feather','wisp','flake','dust','tick','twinkle','spore']),
    glyph:F(['flame','wave','leaf','bolt','sun','crescent','flake','mountain','hourglass','star4','drop'])});
  /* Elementar-Ebenen (Schlüssel = UIA.LAYER). Felder: cit Zitadelle, roofC Dach, win Fensterlicht, celC Himmelskörper, cry Kristall,
     islC Inseldecke, stone [hell,dunkel], metal (METAL-Schlüssel), cloth Banner, floor [vorn hell, hinten dunkel], rib Ätherband, mote Teilchen,
     roof/cel/isl/mote/glyph Motiv-Art, night 1 = Ebene ist selbst nächtlich (Tageszeit-Tönung ×0,3) */
  const E=(cit,roofC,win,celC,cry,islC,s0,s1,metal,cloth,f0,f1,rib,mote,roof,cel,isl,mot,gly,night)=>F({cit,roofC,win,celC,cry,islC,stone:F([s0,s1]),metal,cloth,floor:F([f0,f1]),rib,mote,roof,cel,isl,moteK:mot,glyph:gly,night});
  const EL=F({
    glut:    E('#2a1412','#5a1a10','#ffb04a','#ff9a4a','#ffd08a','#ff6a1a','#5a3a30','#2a1814','bronze','#8e2410','#4a2a22','#1a0c0a','#ffb36b','#ffb36b','spike','eclipse','obsidian','ember','flame',0),
    flut:    E('#d8e4ee','#2a6ab0','#bfe8ff','#fffef0','#7cf3ff','#3ad0c0','#e0e8f0','#8a9ab0','gold','#123f86','#d8e0e8','#7a8ea8','#bfe9ff','#e4f7ff','dome','sun','coral','bubble','wave',0),
    hain:    E('#c8b890','#3d6e52','#fff0a0','#fff6c8','#d2ffa6','#46c463','#c8bc98','#6a6248','gold','#17592a','#8a9a6a','#3a4a2a','#d6ff9a','#d6ff9a','leaf','canopy','grove','firefly','leaf',0),
    sturm:   E('#3a3c58','#7d6206','#fff6b8','#b8c0ff','#f2cf35','#6a6e90','#6a6c88','#2a2c40','brass','#262a52','#5a5c78','#16182a','#fff4a8','#fff4a8','rod','storm','peak','spark','bolt',1),
    licht:   E('#fff4dc','#e8c46a','#ffffff','#ffffff','#ffe7a3','#f0e6d0','#f8f0e0','#b8a888','gold','#b8862a','#f4ecd8','#b89e70','#ffffff','#fff8d8','halo','halo','marble','feather','sun',0),
    schatten:E('#140c22','#3a1d78','#c9a6ff','#e2d2ff','#9a68ff','#2a2038','#3a3050','#120c1c','silver','#3a1d78','#2a2038','#07040c','#c9a6ff','#e2d2ff','gothic','moon','shard','wisp','crescent',1),
    frost:   E('#e8f4ff','#7fd8ff','#bfeaff','#f0fbff','#f0fbff','#f4fbff','#eef4fa','#8aa4c0','silver','#1d5f8a','#f4fbff','#7a9ab8','#8affd8','#ffffff','ice','aurora','berg','flake','flake',0),
    erde:    E('#a07048','#5a3414','#ffd08a','#fff0c8','#f3d9a6','#b88c54','#c0a07a','#5a4028','bronze','#5a3414','#b88c54','#3a2814','#ffd08a','#e8c48a','step','dust','mesa','dust','mountain',0),
    zeit:    E('#2a5a56','#26d9c0','#c9fff0','#c9fff0','#26d9c0','#4a8a84','#5a8a86','#1a3a38','brass','#0b5a4e','#4a8a84','#0c2624','#9af5e0','#c9fff0','clock','clock','gear','tick','hourglass',0),
    aether:  E('#2a1050','#ff5fc8','#ffd6f6','#ffd6f6','#ff5fc8','#5a3a82','#5a4a7a','#1a1030','gold','#7a1a78','#4a3a72','#0a0618','#ffb0ee','#ffd6f6','crystal','twin','geode','twinkle','star4',1),
    seuche:  E('#3a4014','#a8d02a','#d4ff7a','#eeffa6','#a8d02a','#6a7a30','#6a6a40','#24240e','brass','#46560c','#5a6a2a','#161c08','#eeffa6','#d4ff7a','bulb','sick','fungus','spore','drop',0)});
  const AUR=F(['#8affd8','#8ad0ff','#c8a0ff']);   /* Frost: Polarlicht und Ätherbänder */
  /* Zahlen-Indizes für die Bild-Schleife (keine Textvergleiche im Bild) */
  const IX=F(Object.fromEntries(Object.keys(EL).map(k=>[k,F({roof:KINDS.roof.indexOf(EL[k].roof),cel:KINDS.cel.indexOf(EL[k].cel),
    isl:KINDS.isl.indexOf(EL[k].isl),mote:KINDS.mote.indexOf(EL[k].moteK),glyph:KINDS.glyph.indexOf(EL[k].glyph)})])));
  /* Bühnen-Geometrie: Anteile der Bühnenhöhe Sh (= B−T) bzw. Breite W; x0/x1 = Innenkanten der Knopfspalten */
  const GEO=F({hor:.40,shiftMax:.15,lite:150,
    cel:F({x:.80,y:.18,r:.09,rMin:9,rMax:30,hide:6}),
    keep:F({w:.18,h:.58}),tow:F([F({x:-.17,w:.065,h:.80}),F({x:.17,w:.06,h:.72}),F({x:-.30,w:.055,h:.50}),F({x:.30,w:.055,h:.55})]),
    bridge:F({y:.55,th:.05}),
    isl:F([F({fx:.35,y:.22,w:.10}),F({fx:.30,y:.30,w:.08})]),islMin:24,islMax:46,
    ban:F({gap:4,w:.08,wMin:20,wMax:34,top:.04,len:.55,notch:.12,crest:.30,rows:8,sway:.18,room:70}),
    bal:F({h:.08,hMin:12,post:.06,postMin:8,n:24,gap:10}),
    floor:F({lines:13,rows:6,pow:1.7}),
    pod:F({rx:46,ry:11,h:9,rx2:60,ry2:14,h2:7,ring:36,ringY:8.6,marks:12}),
    shade:F({top:12,topA:.55,side:.30}),vig:F({cy:.55,r0:.42,r1:.62,a:.55}),
    win:F({cols:2,rows:3,kc:3,kr:4})});
  const HERO=F({sMax:1.6,sharp:1.5,sMin:.3,bob:2,bobSpd:1.6,footGap:14,hitMin:26,back:F({y:60,r:100,a:.24})});
  /* Ebenen-Budget je Grafikstufe (Index = save.opt.q): 1 = live im Bild, 0 = vorgezeichnet bzw. aus */
  const Q=F([F({ban:1,isl:1,rib:2,ribPts:14,win:24,stars:24,motes:10,glints:2,aura:2,ring:2,rune:1,shine:1}),
             F({ban:0,isl:0,rib:0,ribPts:0,win:0,stars:0,motes:0,glints:0,aura:1,ring:1,rune:0,shine:0}),
             F({ban:0,isl:0,rib:0,ribPts:0,win:0,stars:0,motes:0,glints:0,aura:0,ring:0,rune:0,shine:0})]);
  const CFG=F({bakeD:F([1.75,1.35,1]),memMax:3*1048576,dStep:.25,dMin:1,loStep:.5});
  /* Tageszeit: exakt die bisherigen Grenzen und Tönungen aus drawHome */
  const tod=hr=>(hr>=21||hr<6)?3:hr>=18?2:hr<9?1:0;
  const TINT=F([null,F(['#ffd8a8',.1]),F(['#ff7a3a',.16]),F(['#0a0f3a',.45])]);
  const WINA=F([.5,.45,.7,.9]);                          /* Fensterlicht je Tageszeit */
  const layers=q=>Q[q<0?0:q>2?2:q|0];
  const live=(q,rm)=>q===0&&!rm;
  function bakeD(dpr,q,W,H){let d=Math.min(dpr||1,CFG.bakeD[q<0?0:q>2?2:q|0]);
    while(d>CFG.dMin&&Math.ceil(W*d)*Math.ceil(H*d)*4>CFG.memMax)d=Math.max(CFG.dMin,d-CFG.dStep);return d}
  const bytes=(W,H,d)=>Math.ceil(W*d)*Math.ceil(H*d)*4;
  const maxS=(bd,K)=>Math.min(HERO.sMax,HERO.sharp/((K||.6)*(bd||1)));   /* höchstens 1,5 Gerätepixel je Bildpixel */
  function check(keys){/* Liste der Verstöße, leer = gut */
    const e=[],hex=/^#[0-9a-f]{6}$/,cols=['roof','cel','isl','moteK','glyph'],seen={};cols.forEach(c=>seen[c]={});
    for(const k of keys){const P=EL[k];if(!P){e.push('keine Ebene: '+k);continue}
      for(const f of ['cit','roofC','win','celC','cry','islC','cloth','rib','mote'])if(!hex.test(P[f]))e.push(k+'.'+f);
      for(const f of ['stone','floor'])P[f].forEach(c=>{if(!hex.test(c))e.push(k+'.'+f)});
      if(!METAL[P.metal])e.push(k+'.metal');
      const KK={roof:'roof',cel:'cel',isl:'isl',moteK:'mote',glyph:'glyph'};
      for(const c of cols){if(KINDS[KK[c]].indexOf(P[c])<0)e.push(k+'.'+c);if(seen[c][P[c]])e.push('doppelt '+c+': '+P[c]);seen[c][P[c]]=1}}
    if(Object.keys(EL).length!==keys.length)e.push('Anzahl Ebenen');
    for(let q=0;q<2;q++)for(const f in Q[0])if(Q[q+1][f]>Q[q][f])e.push('Budget steigt: '+f);
    for(const f in Q[2])if(Q[2][f])e.push('Sparsam nicht leer: '+f);
    return e}
  return F({METAL,KINDS,EL,AUR,IX,GEO,HERO,Q,CFG,tod,TINT,WINA,layers,live,bakeD,bytes,maxS,check})})();
