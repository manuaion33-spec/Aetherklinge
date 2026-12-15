/* Seelenpfad (Patch 4.26, CLAUDE.md §76): sechs Knoten mit je 1000 Stufen, Kosten und Kurven.
   Reine Logik: kein DOM, kein save, keine Zeichenroutinen. Die Anzeige (meta.js, openSP) und die Werte (game.js, stats) lesen nur von hier.
   Kurve je Knoten: bis zur alten Obergrenze L bleibt es linear (alte Spielstände unverändert: step·n); danach logarithmisch abflachend
   bis zum Deckel `cap` bei Stufe 1000: bonus(n) = step·L + (cap − step·L)·ln(1 + (n−L)/H) / ln(1 + (1000−L)/H).
   Kosten: die alten Preise (c) bleiben, danach steigt jeder Preis streng: c_last + m·lm + ⌊m²/q⌋ mit m = n − c.length + 1. */
const SOUL=(()=>{
  const MAX=1000;
  /* cap = Gesamtbonus bei 1000/1000 (Anteil, 1 = +100 %). Feinjustierung nur hier: step, L, cap, H (Krümmung) sowie lm, q (Kosten). */
  const nodes=Object.freeze([
    Object.freeze({k:'atk',  n:'Kraft',        d:'ANG',                    step:.04,L:5,cap:1.00,H:12,c:Object.freeze([2,3,4,6,8]),lm:1,q:250}),
    Object.freeze({k:'hp',   n:'Vitalität',    d:'HP',                     step:.04,L:5,cap:1.00,H:12,c:Object.freeze([2,3,4,6,8]),lm:1,q:250}),
    Object.freeze({k:'def',  n:'Bollwerk',     d:'VER',                    step:.04,L:5,cap:1.00,H:12,c:Object.freeze([2,3,4,6,8]),lm:1,q:250}),
    Object.freeze({k:'crit', n:'Schärfe',      d:'Krit-Chance',            step:.02,L:3,cap:.20, H:20,c:Object.freeze([3,5,8]),    lm:2,q:120}),
    Object.freeze({k:'art',  n:'Kunstmeister', d:'Kunst-Schaden',          step:.06,L:3,cap:1.00,H:20,c:Object.freeze([3,5,8]),    lm:2,q:120}),
    Object.freeze({k:'gauge',n:'Aetherfluss',  d:'Kunstleiste lädt schneller',step:.05,L:3,cap:.50,H:20,c:Object.freeze([3,5,8]),  lm:2,q:120})
  ]);
  const by={};for(const N of nodes)by[N.k]=N;
  /* Nenner der Kurve einmal je Knoten, damit bonus() im Kampf nur rechnet und nichts anlegt */
  const den={};for(const N of nodes)den[N.k]=Math.log(1+(MAX-N.L)/N.H);
  const lvl=v=>{v=Math.floor(+v);return v>0?(v>MAX?MAX:v):0};
  const bonus=(k,v)=>{const N=by[k];if(!N)return 0;const n=lvl(v);if(n<=N.L)return N.step*n;const b=N.step*N.L;return b+(N.cap-b)*Math.log(1+(n-N.L)/N.H)/den[k]};
  /* Preis der nächsten Stufe, wenn der Knoten auf Stufe n steht (0 bei 1000/1000) */
  const cost=(k,v)=>{const N=by[k],n=lvl(v);if(!N||n>=MAX)return 0;if(n<N.c.length)return N.c[n];const m=n-N.c.length+1;return N.c[N.c.length-1]+m*N.lm+Math.floor(m*m/N.q)};
  const total=(k,from,to)=>{let s=0;const a=lvl(from),b=lvl(to);for(let n=a;n<b;n++)s+=cost(k,n);return s};
  /* Kauf von bis zu `times` Stufen mit sp Punkten: {n, sp, bought, spent}; kauft nur ganze Stufen */
  const buy=(k,v,sp,times)=>{let n=lvl(v),p=Math.max(0,Math.floor(+sp)||0),got=0,spent=0;const t=Math.max(1,times|0);
    while(got<t&&n<MAX){const c=cost(k,n);if(!by[k]||p<c)break;p-=c;spent+=c;n++;got++}
    return{n,sp:p,bought:got,spent}};
  /* Anzeige: Bonus in Prozentpunkten, eine Nachkommastelle */
  const pct=(k,v)=>Math.round(bonus(k,v)*1000)/10;
  /* beschädigte Werte aus alten oder fremden Spielständen bereinigen (nur die sechs Knoten, ganze Zahlen 0..1000) */
  const fix=sn=>{if(!sn||typeof sn!=='object')return 0;let ch=0;for(const k of Object.keys(sn)){if(!by[k]){delete sn[k];ch++;continue}const n=lvl(sn[k]);if(n!==sn[k]){sn[k]=n;ch++}}return ch};
  return Object.freeze({MAX,nodes,find:k=>by[k]||null,lvl,bonus,cost,total,buy,pct,fix});
})();
