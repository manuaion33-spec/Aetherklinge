/* Stufen-Auren 14★–20★ (Patch 4.38, CLAUDE.md §89): reine Daten und Regeln, kein DOM, kein Zeichnen, kein Spielstand.
   Gezeichnet wird nur in stufenaurafx.js (STAURFX). Sie ersetzen die frühere Blitzaura (armorfx.js): alle Schichten liegen am Boden oder im äußeren Bereich
   HINTER dem Helden, nichts läuft über Gesicht oder Oberkörper. Eine Schicht = ein Eintrag; Maße in Einheiten der halben Körperhöhe R (heroAnchor(h).r).
   Arten (k): ring (Ellipse am Boden), seg (rotierende Segmente/Runen am Boden), spark (aufsteigende Funken), orb (Teilchen auf einer Bahn um den Körper),
   arc (feine Kreisbögen um den Körper), glow (breiter Randschein). Farbe c: 0 Haupt, 1 Glanz, 2 Akzent, 3 = Prisma (wandert durch PRISM). */
const STAUR=(()=>{
  const MINR=14,MAXR=20,RK=.85;   /* RK: waagerechter Maßstab der Kreise und Bahnen (die Figur ist deutlich schmaler als hoch) */
  const F=Object.freeze,L=a=>F(a.map(F));
  /* Farben je Stufe: [Haupt, Glanz, Akzent] */
  const COL=F({14:F(['#ff5a3c','#ffc2a8','#ff9a5a']),15:F(['#ff9a2a','#ffe0a8','#ffd23a']),16:F(['#2affc0','#d6fff3','#7affd8']),17:F(['#ffd23a','#fff6c8','#fff0a0']),
    18:F(['#ff6fe0','#ffe6f8','#c79bff']),19:F(['#6fa8ff','#e6f0ff','#b98cff']),20:F(['#ffc61a','#fff8dc','#b98cff'])});
  const PRISM=F(['#ff6f8e','#ffa96f','#ffe36f','#8effa3','#6fe6ff','#8e9cff','#d28eff','#ff8ee6']);
  /* Schichten je Stufe */
  const LAY=F({
    /* 14: ruhiger, glühender Doppelring am Boden, feine aufsteigende Funken außen */
    14:L([{k:'ring',r:.95,w:2.2,a:.55,c:0},{k:'ring',r:.74,w:1.8,a:.85,c:0},{k:'spark',n:8,r:.95,h:1.05,v:.16,z:1.8,a:.95,c:0}]),
    /* 15: kräftigerer Bodenpuls, kompakte äußere Funken-/Energie-Impulse */
    15:L([{k:'ring',r:1,w:2.4,a:.6,c:0,p:1},{k:'ring',r:.76,w:1.8,a:.8,c:1,p:1},{k:'ring',r:.5,w:1.4,a:.5,c:2,p:1},{k:'spark',n:10,r:1,h:.9,v:.3,z:2.2,a:.95,c:2}]),
    /* 16: rotierende Licht-/Runen-Segmente um den Kreis, klarer Randschein */
    16:L([{k:'glow',r:1,w:7,a:.2,c:0},{k:'ring',r:1,w:1.8,a:.8,c:1},{k:'seg',n:8,r:.88,w:3.2,a:.85,c:0,v:.35,s:.55,t:1},{k:'seg',n:5,r:.64,w:2.4,a:.7,c:2,v:-.5,s:.5,t:0}]),
    /* 17: orbitale Licht-/Sternen-Partikel und feine Kreisbögen im äußeren Bereich */
    17:L([{k:'ring',r:.9,w:1.6,a:.5,c:0},{k:'arc',n:3,kx:1.08,ky:1.02,w:1.4,a:.6,c:1,v:.22,s:.9},{k:'orb',n:6,kx:1.1,ky:1.0,v:.4,z:2.6,a:1,c:0}]),
    /* 18: prismatische, irisierende Lichtakzente entlang der äußeren Zone */
    18:L([{k:'ring',r:.92,w:1.8,a:.5,c:3},{k:'arc',n:4,kx:1.06,ky:1,w:1.6,a:.7,c:3,v:-.26,s:.7},{k:'orb',n:7,kx:1.08,ky:.98,v:.3,z:2.2,a:.95,c:3}]),
    /* 19: jenseitiger Äther-Schimmer, ruhige schwebende Partikel am Rand */
    19:L([{k:'glow',r:1.02,w:8,a:.16,c:0},{k:'ring',r:.96,w:1.4,a:.5,c:2},{k:'spark',n:9,r:1.06,h:1.2,v:.09,z:2.2,a:.9,c:2,d:1},{k:'orb',n:4,kx:1.12,ky:1.04,v:.12,z:2,a:.7,c:2}]),
    /* 20: finale Apex-Aura – mehrschichtiger Ring, aufsteigende Apex-Funken, edler klarer Außenschein */
    20:L([{k:'glow',r:1.08,w:10,a:.22,c:0},{k:'glow',r:1.08,w:3,a:.35,c:1},{k:'ring',r:1.04,w:2.4,a:.85,c:1},{k:'seg',n:12,r:.9,w:3.4,a:.9,c:0,v:.22,s:.5,t:1},{k:'ring',r:.74,w:2,a:.8,c:0,p:1},{k:'ring',r:.52,w:1.6,a:.7,c:2},
      {k:'spark',n:14,r:1.04,h:1.3,v:.22,z:2.4,a:1,c:0},{k:'arc',n:2,kx:1.12,ky:1.06,w:1.6,a:.7,c:2,v:.18,s:.8},{k:'orb',n:5,kx:1.14,ky:1.04,v:.3,z:3,a:1,c:2}])});
  const clampR=r=>{r|=0;return r<MINR?0:r>MAXR?MAXR:r};
  const layers=r=>LAY[clampR(r)]||null;
  const color=(r,c,i)=>{r=clampR(r);if(!r)return'#fff';return c===3?PRISM[((i|0)%PRISM.length+PRISM.length)%PRISM.length]:COL[r][c]};
  /* feste Zahl in 0..1 aus Zähler und Salz (kein Zufall, kein Zustand): gleiche Eingabe = gleiche Position */
  const rnd=(i,k)=>{let h=(Math.imul(i+1,2654435761)^Math.imul(k+1,40503))>>>0;h^=h>>>15;h=Math.imul(h,2246822519)>>>0;h^=h>>>13;return(h>>>0)/4294967296};
  /* Phase 0..1 eines Teilchens zur Zeit t */
  const phase=(t,v,i,k)=>{const p=t*v+rnd(i,k);return p-Math.floor(p)};
  return F({MINR,MAXR,RK,COL,PRISM,LAY,clampR,layers,color,rnd,phase})})();
