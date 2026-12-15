/* Kampf-Feedback: Regeln (ab Patch 4.9, Issue #10). Siehe CLAUDE.md §59.
   Reine Rechnung: kein DOM, keine Leinwand, kein Zufall. Sagt nur, WIE STARK und WIE LAUT ein Treffer, Block, Konter,
   Ausweichen oder kritischer Treffer rückgemeldet wird (Hit-Stop, Schütteln, Rückstoß-Zoom, Vibration, Zahlengröße, Schlagwort).
   Gezeichnet wird in hitfeedfx.js (HFX); verdrahtet in game.js (hitFoe, dmgHero). Kampfwerte werden hier nie gelesen oder verändert. */
const HF=(()=>{
  /* Arten. Die Reihenfolge ist die Priorität bei Schlagwörtern: höher gewinnt (siehe canTag). */
  const K=Object.freeze({hit:0,resist:1,hurt:2,weak:3,crit:4,hurtcrit:5,critweak:6,block:7,dodge:8,counter:9}),N=10;
  /* je Art (Index = K): Faktor für Hit-Stop und Schütteln (auf die Werte der Fertigkeit gerechnet), Eigenwerte für Arten ohne Fertigkeit, Zoom, Vibration */
  const CFG=Object.freeze({
    stopMax:.12, shakeMax:22,                 /* harte Obergrenzen (s, Pixel), egal wie viele Treffer zusammenkommen (stopMax = ANIM.CFG.hsMax) */
    tagGap:.45,                               /* Sekunden, in denen ein Ziel nur ein Schlagwort bekommt (außer ein stärkeres) */
    bigChain:8, bigShrink:.8                  /* ab dieser Kette werden Zahlen kleiner, damit nichts zuwuchert */
  });
  const T=Object.freeze({
    /* stop, shake: Faktor auf die Fertigkeits-Werte (Treffer-Arten) oder Eigenwert in s / px (Block, Konter, Verletzt, Ausweichen) */
    stop :[1,   1,   .04, 1,   1,   .065, 1.12, .05, 0,  .06],   /* Treffer-Arten: ANIM.hit kennt Krit schon, daher 1; nur Krit+Schwäche etwas mehr */
    shake:[1,   1,   5,   1,   1,   9,    1.12, 3,   0,  4],
    zoom :[0,   0,   0,   1.03,1.07, 1.05, 1.09, 0,  0,  1.04],
    punch:[0,   0,   0,   .08, .12,  .1,   .14,  0,  0,  .08],
    vib  :[0,   0,   0,   0,   25,   20,   30,   10, 0,  15],
    size :[26,  21,  22,  28,  34,   28,   36,   20, 16, 18],
    fx   :[-1,  -1,  4,   0,   0,    4,    0,    1,  2,  3]       /* HFX-Art: 0 Stern, 1 Schild, 2 Wischen, 3 Kreuz, 4 Krallen, -1 keiner */
  });
  /* Schlagwort je Art (leer = keins), Farbe, Größe. Priorität = Index in K. */
  const TXT=Object.freeze(['','Resistent','','Schwäche!','KRITISCH!','KRITISCH!','KRITISCH + Schwäche!','Geblockt!','Ausgewichen!','Konter!']);
  const TCOL=Object.freeze(['#fff','#9aa3c4','#ff8a8a','#ffb347','#ff6a4a','#ff4a4a','#ff7a3a','#9ad8ff','#c8f0ff','#ffd08a']);
  const TSZ=Object.freeze([0,12,0,14,15,15,15,18,16,15]);
  const NCOL=Object.freeze(['#ffffff','#9aa3c4','#ff8a8a','#ffe066','#ff9a3a','#ff4a4a','#ff9a3a','#9ad8ff','#c8f0ff','#ffd08a']);
  const out={stop:0,shake:0,zoom:1,punch:0,vib:0,size:22,fx:-1};   /* eine wiederverwendete Antwort, nie neu angelegt */

  /* Art eines Treffers auf einen Gegner aus dem Ergebnis von strike() (r.crit, r.m = Elementfaktor) */
  const kindOfHit=r=>r.crit?(r.m>1?K.critweak:K.crit):r.m>1?K.weak:r.m<1?K.resist:K.hit;
  /* Stärke einer Rückmeldung. baseStop/baseShake = Werte der Fertigkeit (ANIM.hit/ANIM.shake); bei Arten ohne Fertigkeit werden sie ignoriert */
  function plan(kind,baseStop,baseShake,chain){
    const k=kind>=0&&kind<N?kind:0,own=k===K.block||k===K.dodge||k===K.counter||k===K.hurt||k===K.hurtcrit;
    out.stop=own?T.stop[k]:baseStop*T.stop[k];if(out.stop>CFG.stopMax)out.stop=CFG.stopMax;
    out.shake=own?T.shake[k]:baseShake*T.shake[k];if(out.shake>CFG.shakeMax)out.shake=CFG.shakeMax;
    out.zoom=T.zoom[k];out.punch=T.punch[k];out.vib=T.vib[k];out.size=T.size[k]*(chain>=CFG.bigChain&&!own?CFG.bigShrink:1);out.fx=T.fx[k];
    return out}
  /* Hit-Stop und Schütteln addieren sich nie: der größere Wert gilt, gedeckelt */
  const stopAdd=(cur,add)=>{const v=add>cur?add:cur;return v>CFG.stopMax?CFG.stopMax:v};
  const shakeAdd=(cur,add)=>{const v=add>cur?add:cur;return v>CFG.shakeMax?CFG.shakeMax:v};
  /* Darf dieses Ziel jetzt ein Schlagwort bekommen? u._ht = Zeit des letzten, u._hp = dessen Priorität. Erlaubt, wenn der Abstand groß genug
     ist oder die neue Art stärker (höherer Index) ist als die letzte. Ohne Schlagwort (leerer Text) gibt es nie eine Erlaubnis. */
  function canTag(u,kind,now){
    if(!TXT[kind])return false;
    const t=u._ht===undefined?-9:u._ht,p=u._hp===undefined?-1:u._hp;
    if(now-t>=CFG.tagGap||kind>p){u._ht=now;u._hp=kind;return true}
    return false}
  const forget=u=>{u._ht=-9;u._hp=-1};
  return Object.freeze({K,CFG,T,TXT,TCOL,TSZ,NCOL,N,kindOfHit,plan,stopAdd,shakeAdd,canTag,forget})
})();
