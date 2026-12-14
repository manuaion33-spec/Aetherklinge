/* Boss-Lebensleiste, Regeln (ab Patch 3.4, Issue #4). Siehe CLAUDE.md §40.
   REINE Rechnung: kein DOM, kein Zeichnen, kein Spielzustand wird verändert. Die Anzeige steht in bossbarfx.js (BBFX). */
const BBAR=(()=>{
  const CFG=Object.freeze({
    rows:3,        /* höchstens so viele Bosse gleichzeitig (feste Zeilen) */
    pctMax:99,     /* verletzter Boss zeigt höchstens 99 %, unverletzter 100 % */
    pctMin:1,      /* lebender Boss zeigt mindestens 1 % */
    phaseAt:.5,    /* Phasenwechsel bei dieser Lebensanteil-Schwelle (wie Wut/Erzürnen im Kampf) */
    eps:.0005      /* Änderungen unter diesem Lebensanteil gelten als gleich (kein Neuschreiben) */
  });
  const frac=(hp,mhp)=>mhp>0&&hp>0?(hp>=mhp?1:hp/mhp):0;
  /* Prozentzahl: ganzzahlig, lebend nie 0, verletzt nie 100, tot genau 0 */
  const pct=(hp,mhp)=>{if(!(mhp>0)||!(hp>0))return 0;if(hp>=mhp)return 100;const p=Math.ceil(hp/mhp*100);return p<CFG.pctMin?CFG.pctMin:p>CFG.pctMax?CFG.pctMax:p};
  const alive=f=>!!f&&!!f.boss&&!f.dead&&!f.fled&&f.hp>0;
  /* Phase 2 ab Wut/Erzürnen (im Kampf gesetzt) oder unter der Schwelle */
  const phase=f=>(f.rage||f.ph2||(f.mhp>0&&f.hp>0&&f.hp<=f.mhp*CFG.phaseAt))?2:1;
  /* feste Zeilen, einmal angelegt (keine neuen Objekte im Bild) */
  const ROWS=[];for(let i=0;i<CFG.rows;i++)ROWS.push({f:null,pct:0,fr:0,ph:1,alive:false});
  /* Bosse des aktuellen Kampfes in die Zeilen schreiben; Rückgabe: Anzahl Zeilen. Tote Bosse bleiben stehen (0 %), bis die Welle wechselt. */
  function collect(foes){let n=0,any=false;
    for(let i=0;i<foes.length&&n<CFG.rows;i++){const f=foes[i];if(!f||!f.boss||f.fled)continue;
      const r=ROWS[n++],a=alive(f);r.f=f;r.pct=pct(f.hp,f.mhp);r.fr=frac(f.hp,f.mhp);r.ph=phase(f);r.alive=a;if(a)any=true}
    for(let k=n;k<CFG.rows;k++)ROWS[k].f=null;
    COL.n=n;COL.any=any;return n}
  const COL={n:0,any:false};
  /* Leiste sichtbar: mindestens ein lebender Boss und der Kampf ist nicht zu Ende */
  const visible=over=>COL.any&&!over;
  return Object.freeze({CFG,ROWS,COL,frac,pct,alive,phase,collect,visible})
})();
