/* Skill-Effektbilder: Zuordnung und Regeln (ab Patch 4.1, Issue #24). Siehe CLAUDE.md §42.
   REINE Rechnung: kein DOM, keine Leinwand, kein Zufall, kein Spielzustand. Gezeichnet wird in skillimgfx.js (SKIF).
   Welches der 15 Bilder (Atlas www/img/sk/skillfx.webp, Lage in skillimgs.js) zu welcher Fähigkeit gehört, steht NUR hier. */
const SKIM=(()=>{
  /* Art je Bild: c = zentriert am Ziel, g = steht am Boden des Ziels, fd = fliegt schräg von links oben ins Ziel (gespiegelt, Kopf zeigt nach unten rechts),
     fh = fliegt vom Helden zum Ziel (gedreht entlang der Flugbahn). Blend: add = additiv (Schwarz verschwindet, kein Kasten), src = normal (dunkle Bilder). */
  const IMG=Object.freeze({
    kosm_strahl:{k:'fd',b:'add'},     blitz_schlag:{k:'g',b:'add'},      void_wirbel:{k:'c',b:'src'},
    klingen_schub:{k:'fh',b:'src'},   ruinen_saeule:{k:'g',b:'src'},     energie_bogen:{k:'c',b:'add'},
    feuer_wolke:{k:'c',b:'add'},      flammen_stoss:{k:'fh',b:'add'},    energie_kugel:{k:'c',b:'add'},
    detonation:{k:'c',b:'add'},       kuppel_entladung:{k:'g',b:'add'},  feuer_void_strahl:{k:'fd',b:'src'},
    gift_schaedel:{k:'fd',b:'src'},   meteor_schwall:{k:'fd',b:'add'},    sternen_licht:{k:'c',b:'add'}});
  const LIST=Object.freeze(Object.keys(IMG));
  const IDX=Object.freeze(LIST.reduce((o,n,i)=>(o[n]=i,o),{}));
  const KIND=Object.freeze({c:0,g:1,fd:2,fh:3});
  /* Stufe je Art der Einblendung: Kunst/Signatur = 0, Meister/Legendär = 1, Ultra = 2; Heilung und Stärkung bekommen kein Bild (-1) */
  const OF=Object.freeze({art:0,sig:0,ms:1,leg:1,ult:2,heal:-1,buff:-1});
  const CFG=Object.freeze({
    pool:10,                      /* feste Plätze für gleichzeitige Bilder */
    size:Object.freeze([70,105,150]),   /* längste Kante in Einheiten bei Größe 1: Kunst, Meister, Ultra */
    life:Object.freeze([.75,.92,1.15]), /* Dauer je Stufe in Sekunden */
    fly:.30,                      /* Flugzeit der fliegenden Bilder */
    pop:.16,                      /* Aufpoppen der zentrierten Bilder */
    delay:.12,                    /* Verzögerung nach dem Start der Fähigkeit */
    stagger:.09,                  /* Abstand je Ziel bei Ultra auf alle Gegner */
    maxT:5,                       /* höchstens so viele Ziele je Fähigkeit */
    alpha:.95,
    mid:.85                       /* Größenfaktor auf Grafik Mittel; Sparsam zeichnet keine Bilder */
  });
  /* Zuordnung je Profil und Element: [Kunst, Meister, Ultra]. Fehlt ein Element, gibt es dafür kein Bild und der bestehende Effekt bleibt allein (Hain, Erde). */
  const STD=Object.freeze({
    glut:['flammen_stoss','feuer_wolke','meteor_schwall'],   flut:['energie_kugel','energie_bogen','kosm_strahl'],
    sturm:['energie_bogen','blitz_schlag','kuppel_entladung'], licht:['sternen_licht','kosm_strahl','kuppel_entladung'],
    schatten:['void_wirbel','ruinen_saeule','feuer_void_strahl'], frost:['energie_bogen','sternen_licht','energie_kugel'],
    aether:['void_wirbel','sternen_licht','kosm_strahl'],    zeit:['sternen_licht','void_wirbel','kuppel_entladung'],
    seuche:['gift_schaedel','gift_schaedel','ruinen_saeule']});
  /* Hexenmeister (Zauberbuch): dunkle Seelen-, Gift- und Void-Effekte, auch bei anderen Elementen */
  const HEX=Object.freeze(Object.assign({},STD,{
    schatten:['void_wirbel','gift_schaedel','feuer_void_strahl'], seuche:['gift_schaedel','void_wirbel','feuer_void_strahl'],
    aether:['void_wirbel','void_wirbel','feuer_void_strahl'],     zeit:['void_wirbel','sternen_licht','feuer_void_strahl']}));
  /* Alchemist (Gift, Säure, Gas, Reaktion, Explosion): Gas-Stoß, Detonation, Explosion; Gift bleibt grün. Im 24er-Roster gibt es noch keinen Alchemisten. */
  const ALC=Object.freeze({std:['flammen_stoss','detonation','feuer_wolke'],seuche:['gift_schaedel','flammen_stoss','feuer_wolke'],glut:['detonation','feuer_wolke','ruinen_saeule']});
  /* Abyss-Magier (Riss-Fokus, §95): Leeren-Wirbel, Raumriss-Strahl und Void-Strahl in jedem Element; Erde bricht mit der Ruinensäule auf */
  const ABY=Object.freeze({std:['void_wirbel','kosm_strahl','feuer_void_strahl'],erde:['ruinen_saeule','void_wirbel','feuer_void_strahl']});
  /* Assassine (Dolche): Kunst ist ein schneller Klingenschub in jedem Element, Meister und Ultra wie der Standard */
  const profile=h=>h&&h.w==='buch'?'hex':h&&h.w==='rissfokus'?'aby':h&&(h.arch==='alchemist'||h.w==='flasche')?'alc':h&&h.w==='dolche'?'ass':'std';
  const tierOf=kind=>OF[kind]===undefined?-1:OF[kind];
  /* Name des Bildes oder null */
  function pick(h,kind){const t=tierOf(kind);if(t<0||!h)return null;
    const p=profile(h);let row;
    if(p==='ass'&&t===0)return 'klingen_schub';
    if(p==='alc')row=ALC[h.el]||ALC.std;else if(p==='aby')row=ABY[h.el]||ABY.std;else row=(p==='hex'?HEX:STD)[h.el];
    return row?row[t]:null}
  return Object.freeze({IMG,LIST,IDX,KIND,CFG,OF,STD,HEX,ALC,ABY,profile,tierOf,pick})
})();
