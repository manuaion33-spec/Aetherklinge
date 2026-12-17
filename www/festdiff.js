/* Wochenfest-Schwierigkeiten (Patch 4.25, CLAUDE.md §75): reine Daten und Formeln, kein DOM, kein Spielstand.
   Leicht, Mittel und Schwer haben exakt die bisherigen Werte (Gegnerstufe, Erstsieg, Wiederholung). Extrem, Ultra und (ab 4.47) Äther setzen sie fort:
   gleiche Formelform, höherer Faktor, Freischaltung über die geräumten Story-Stufen (wie beim Weltboss Schwer/Albtraum) und ein einmaliger Wochen-Bonus. */
const FESTD=(()=>{
  const D=Object.freeze([
    {k:'leicht',n:'Leicht',t:'leicht',f:.5,a:2,need:0},
    {k:'mittel',n:'Mittel',t:'mittel',f:.8,a:6,need:0},
    {k:'schwer',n:'Schwer',t:'schwer',f:1.05,a:12,need:0},
    {k:'extrem',n:'Extrem',t:'extrem',f:1.3,a:20,need:120,bonus:{gems:40,star:60,ess:15,itemR:6}},
    {k:'ultra',n:'Ultra',t:'ultra',f:1.6,a:32,need:250,bonus:{gems:80,star:120,ess:30,itemR:7}},
    /* Äther (Patch 4.47, §98): nur mit einem Team aus 20★-Helden auf Max-Level (diff.js DIFF.AE), Mindest-Gegnerstufe min */
    {k:'aether',n:'Äther',t:'aether',f:2.3,a:60,min:900,need:0,ae:1,bonus:{gems:120,star:180,ess:45,itemR:9}}].map(Object.freeze));
  const ok=d=>(d|0)>=0&&(d|0)<D.length?d|0:0;
  /* Gegnerstufe aus dem Fortschritt B = lvBase(); min nur beim Äther-Grad */
  const L=(d,B)=>{const x=D[ok(d)];return x.min?Math.max(x.min,x.f*B+x.a):x.f*B+x.a};
  const open=(d,cleared)=>cleared>=D[ok(d)].need;
  const isAe=d=>!!D[ok(d)].ae;
  /* Erster Sieg der Woche (gilt für jede Schwierigkeit gleich, Juwelen wachsen mit der Stufe) */
  const first=d=>({gems:30+ok(d)*10,star:60,ess:20});
  /* Wiederholung: Gold ×(1 + 0,5·Stufe); bei Extrem/Ultra ganzzahlig gerundet */
  const again=(d,l)=>{d=ok(d);const g=Math.round(1500+l*40)*(1+d*.5);return{gold:d>2?Math.round(g):g,ess:6}};
  const xp=l=>Math.round(l*40);
  /* Einmaliger Zusatz je Woche und Stufe (nur Extrem/Ultra), sonst null */
  const bonus=d=>D[ok(d)].bonus||null;
  return Object.freeze({list:D,n:D.length,L,open,isAe,first,again,xp,bonus,clamp:ok});
})();
