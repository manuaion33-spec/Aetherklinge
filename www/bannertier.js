/* Skill-Einblendung nach Stufe: Kunst < Meisterkunst < Ultra (ab Patch 3.6, Issue #23). Siehe CLAUDE.md §41.
   REINE Rechnung: kein DOM, keine Leinwand, kein Spielzustand, kein Math.random. Alle Zahlen stehen eingefroren in BNT.CFG.
   Das Zeichnen steht in bannerfx.js (BNFX). Hier wird nur entschieden: welche Stufe, wie lange, wie stark, wann der Einschlag kommt. */
const BNT=(()=>{
  /* Stufe je Art der Einblendung (cut.kind aus doCut): Kunst-Stufe 0, Meister-Stufe 1, Ultra-Stufe 2.
     Signatur bleibt Kunst-Stufe (mit goldenem Rahmen), Legendäre Kunst steht auf Meister-Stufe. Unbekanntes fällt auf Kunst zurück. */
  const OF=Object.freeze({art:0,heal:0,buff:0,sig:0,ms:1,leg:1,ult:2});
  const ELS=Object.freeze(['glut','flut','hain','sturm','licht','schatten','frost','erde','zeit','aether','seuche']);
  /* Je Stufe deutlich mehr: Höhe, Schichten, Tempolinien, Leuchtsäume, Lichtstreifen, Nachbilder, Funken, Einschlag, Nachglühen.
     in/out/tail = Anteil der Dauer: einblenden / Band ausblenden / Nachglühen allein (Band ist dann weg). at/aw = Einschlag (Anteil, Breite). */
  const CFG=Object.freeze([
    Object.freeze({i:0,id:'art',n:'KUNST',   h:.30,in:.12,out:.15,tail:0,  bands:1,lines:10,speed:1500,ll:1,  glow:0, shine:0,ghost:0,sparks:0, flash:0,  ring:0,split:0,letter:0,dark:.60,sw:5,at:0,  aw:0}),
    Object.freeze({i:1,id:'ms', n:'MEISTERKUNST',h:.34,in:.10,out:.13,tail:.14,bands:2,lines:16,speed:2100,ll:1.3,glow:.6,shine:1,ghost:1,sparks:6, flash:.30,ring:0,split:0,letter:0,dark:.68,sw:6,at:.50,aw:.14}),
    Object.freeze({i:2,id:'ult',n:'ULTRA-KUNST', h:.44,in:.08,out:.12,tail:.22,bands:3,lines:28,speed:2800,ll:1.7,glow:1, shine:2,ghost:2,sparks:14,flash:.75,ring:1,split:3,letter:1,dark:.80,sw:7,at:.42,aw:.20})
  ]);
  const tierOf=kind=>OF[kind]===undefined?0:OF[kind];
  const cfg=kind=>CFG[tierOf(kind)];
  const elIdx=el=>{const i=ELS.indexOf(el);return i<0?0:i};
  /* Verlauf der Einblendung: gemeinsames Feld, wird überschrieben (keine neuen Objekte). Rückgabe ist immer dasselbe Feld.
     [0] Band-Deckkraft, [1] Leucht-Deckkraft (hält länger, Nachglühen), [2] Einflug 0..1, [3] Einschlag-Stärke 1..0, [4] Fortschritt nach dem Einschlag 0..1 */
  const O=new Float64Array(5);
  function env(k,cf){
    const kk=k<0?0:k>1?1:k,fe=1-cf.tail,fs=fe-cf.out;
    O[0]=kk<cf.in?kk/cf.in:kk<fs?1:kk<fe?(fe-kk)/cf.out:0;
    O[1]=kk<cf.in?kk/cf.in:cf.tail>0?(kk>fe?(1-kk)/cf.tail:1):O[0];
    const e=Math.min(1,kk/.22);O[2]=1-(1-e)*(1-e)*(1-e);
    if(cf.at>0){const d=(kk-cf.at)/cf.aw;O[3]=d<0||d>=1?0:(1-d)*(1-d);O[4]=d<0?0:d>1?1:d}else{O[3]=0;O[4]=0}
    return O}
  /* feste Zahlenfolge für Funken (zustandslos, ganzzahlig): Wert 0..1 */
  const hash=(i,j)=>{let x=(Math.imul(i+1,2654435761)^Math.imul(j+7,2246822519))>>>0;x=Math.imul(x^(x>>>15),2246822519)>>>0;return((x^(x>>>13))>>>0)/4294967296};
  return Object.freeze({CFG,OF,ELS,tierOf,cfg,elIdx,env,hash,O})
})();
