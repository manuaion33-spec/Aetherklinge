/* jagdwacht.js · Abenteuer-Ausbau Wave B (Patch 4.66, CLAUDE.md §117): Jagd-Bosse (Bestienjagd, Großjagd) und Wächterprüfungen I–V.
   Reine Daten und Rechnung: kein DOM, kein Spielstand, keine Uhr und kein Math.random. Lädt nach abenteuer.js, vor game.js.
   Gutschrift, Zähler und Kampfstart macht das Spiel (meta.js); game.js ruft am Rundenende nur tick() auf (sd.hj, Kampfzustand).

   1) HJ  Jagd-Punkte: Der Schaden jeder Runde zählt mit dem Runden-Multiplikator (×1,00 in Runde 1, +0,05 je Runde, +0,10 je
          Breakpoint, höchstens ×1,60) und wird über den Kampf aufsummiert (kumulativ). Breakpoints bei 75 / 50 / 25 % Boss-Leben
          geben Bonuspunkte und heben den Multiplikator für die folgenden Runden. Der Zustand eines Kampfes liegt in einem kleinen
          Objekt am Kampf (start), nicht im Spielstand.
          Beute aus Punkten ist gedeckelt: Gold und Sternenstaub wie bisher (höchstens 30.000 bzw. 30 je Jagd), Essenzen für
          Breakpoints höchstens HJ.cap.essWeek je Woche.
   2) WK  Jagdwoche: Punkte aller Jagden der Woche (Bestienjagd und Großjagd) zählen zusammen; fünf Meilensteine, jeder einmal je Woche.
          Eine Jagd zählt erst ab dem ersten Breakpoint (weekAdd). Merker nur als Schlüssel im Wochenzähler der Missionen (misState().wc, verfällt mit der Woche): '#jP' Punkte (gedeckelt auf
          den letzten Meilenstein), '#jM' erreichte Meilensteine, '#jE' gutgeschriebene Breakpoint-Essenzen.
   3) TR  Wächterprüfungen: nach der bisherigen Prüfung (Grundprüfung, unverändert) die Stufen I–V mit je genau einer Zusatz-Auflage.
          Stand im vorhandenen Feld save.trial[i]: 1 = Grundprüfung bestanden (wie bisher), 1+s = Stufe s bestanden (höchstens 6).
          Jede Stufe gibt beim ersten Sieg ein Siegel (einmalige Belohnung), alle fünf Siegel ergeben das Emblem des Elements.
          Keine Helden, kein Turm-Material: die Heimat-Etagen aus §106 bleiben die Quelle für Entwicklungsmaterial.
   Ändern: nur die Zahlen. check() muss leer sein. */
const JGW=(()=>{
  const fz=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k in o)fz(o[k])}return o};
  const isN=x=>typeof x==='number'&&x===x&&isFinite(x);
  const r2=x=>Math.round(x*100)/100;
  const de=x=>String(x).replace('.',',');
  const fm=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,'.');

  /* ── 1) Jagd-Punkte ── */
  const HJ=fz({rate:.1,                    /* Punkte je Schadenspunkt (wie bisher: Schaden / 10) */
    m0:1,step:.05,bpAdd:.1,mMax:1.6,        /* Runden-Multiplikator */
    bp:[.75,.5,.25],                        /* Breakpoints: Anteil Boss-Leben */
    pts:{hunt:[1000,2000,3000],giant:[800,1600,2400]},   /* Bonuspunkte je Breakpoint */
    ess:[2,3,4],                            /* Essenzen des Boss-Elements je erreichtem Breakpoint */
    cap:{gold:30000,goldK:2,star:30,starPer:2000,essWeek:120}});
  const mul=(turn,bp)=>r2(Math.min(HJ.mMax,HJ.m0+HJ.step*Math.max(0,(turn|0)-1)+HJ.bpAdd*Math.max(0,bp|0)));
  const start=mode=>({md:mode==='giant'?'giant':'hunt',last:0,w:0,p:0,bp:0,bpP:0,min:1,m:HJ.m0});
  /* Rundenende (und einmal beim Ende des Kampfes): dmg = bisheriger Gesamtschaden, turn = Runde, frac = Boss-Leben 0…1.
     Schreibt nur in s (Kampfzustand). Rückgabe: Zahl der in diesem Schritt erreichten Breakpoints. */
  function tick(s,dmg,turn,frac){if(!s)return 0;const D=isN(dmg)?Math.max(0,dmg):0,d=Math.max(0,D-s.last);s.last=Math.max(s.last,D);
    const m=mul(turn,s.bp);s.m=m;s.w+=d*m;s.p=Math.round(s.w*HJ.rate);
    const f=isN(frac)?Math.max(0,Math.min(1,frac)):1;if(f<s.min)s.min=f;
    const P=HJ.pts[s.md]||HJ.pts.hunt;let n=0;while(s.bp<HJ.bp.length&&s.min<=HJ.bp[s.bp]){s.bpP+=P[s.bp];s.bp++;n++}
    s.m=mul(turn+1,s.bp);return n}
  const avg=s=>s&&s.last>0?r2(s.w/s.last):HJ.m0;
  /* Ergebniszeilen für das Endfenster (gleiche Form wie parts in meta.js) */
  const dmgPart=s=>['Schaden ×Ø'+de(avg(s).toFixed(2)),s?s.p:0];
  const bpPart=s=>['Breakpoints '+(s?s.bp:0)+'/'+HJ.bp.length,s?s.bpP:0];
  const mText=s=>'Jagd ×'+de((s?s.m:HJ.m0).toFixed(2))+' · '+fm(s?s.p+s.bpP:0);
  const bpText=s=>'Breakpoint '+Math.round(HJ.bp[Math.max(0,(s?s.bp:1)-1)]*100)+' %';
  /* Gedeckelte Beute: sc = Punkte, bp = erreichte Breakpoints, essUsed = in dieser Woche schon gutgeschriebene Breakpoint-Essenzen */
  function loot(sc,bp,essUsed){const S=Math.max(0,isN(sc)?sc:0),C=HJ.cap;let e=0;for(let i=0;i<Math.min(HJ.bp.length,Math.max(0,bp|0));i++)e+=HJ.ess[i];
    return{gold:Math.min(C.gold,Math.round(S*C.goldK)),star:Math.min(C.star,Math.floor(S/C.starPer)),ess:Math.max(0,Math.min(e,C.essWeek-Math.max(0,essUsed|0)))}}

  /* ── 2) Jagdwoche ── */
  const WK=fz({keys:{p:'#jP',m:'#jM',e:'#jE'},
    ms:[{at:20000,gems:10,star:30},{at:60000,gems:15,bag:{kris:1}},{at:120000,gems:20,bag:{tHP:1,tATK:1,tDEF:1}},
        {at:200000,gems:25,star:60},{at:300000,gems:40,bag:{kris:2}}]});
  const wkMax=()=>WK.ms[WK.ms.length-1].at;
  /* Eine Jagd zählt für die Jagdwoche erst ab dem ersten Breakpoint (sonst brächte ein sofortiger Rückzug Punkte für Überlebende) */
  const weekAdd=(sc,bp)=>(bp|0)>=1&&isN(sc)&&sc>0?Math.floor(sc):0;
  const num=v=>isN(v)&&v>0?Math.floor(v):0;
  /* p0/m0 = Zählerstand, add = Punkte dieser Jagd. Neuer Stand und die neu erreichten Meilensteine (Index, Ziel, Gabe). */
  function week(p0,m0,add){const p=Math.min(wkMax(),num(p0)+num(add));let m=Math.min(WK.ms.length,num(m0));const hit=[];
    while(m<WK.ms.length&&p>=WK.ms[m].at){hit.push({i:m,at:WK.ms[m].at,give:WK.ms[m]});m++}return{p,m,hit}}
  const weekState=wc=>{const o=wc&&typeof wc==='object'?wc:{},p=Math.min(wkMax(),num(o[WK.keys.p])),m=Math.min(WK.ms.length,num(o[WK.keys.m]));
    return{p,m,n:WK.ms.length,max:wkMax(),next:m<WK.ms.length?WK.ms[m].at:0,ess:Math.min(HJ.cap.essWeek,num(o[WK.keys.e]))}};

  /* ── 3) Wächterprüfungen I–V ── */
  const TR=fz({max:5,need:30,lf:.25,la:10,
    ST:[{n:'I',k:'zorn',t:'Zorn',txt:'Gegner +40 % Angriff',rule:'rage'},
        {n:'II',k:'eile',t:'Eile',txt:'Verheerung schon alle 2 statt 3 Runden',boss:{tcd:2}},
        {n:'III',k:'duerre',t:'Dürre',txt:'Heilung wirkt nicht',rule:'noheal'},
        {n:'IV',k:'bollwerk',t:'Bollwerk',txt:'Elementschild schon ab 75 % Leben',boss:{tim:.75}},
        {n:'V',k:'stille',t:'Stille',txt:'Künste sind versiegelt (Abwehr bleibt)',rule:'noart'}],
    first:[{gems:10,ess:20},{gems:15,ess:25},{gems:20,ess:30,kris:1},{gems:25,ess:35,kris:2},{gems:30,ess:40,kris:2}],
    emblem:{gems:30,star:60},
    again:{essK:.25,goldK:.3}});
  /* Stand aus save.trial[i]: wie bisher zählt jeder wahre Wert als bestanden (1); Zahlen ab 1 sind die Stufe, höchstens 6 */
  const lv=v=>!v?0:typeof v==='number'&&isN(v)&&v>=1?Math.min(TR.max+1,Math.floor(v)):1;
  const seals=v=>Math.max(0,lv(v)-1);
  const emblem=v=>lv(v)>=TR.max+1;
  /* s = 0 Grundprüfung, 1…5 Stufe I–V */
  const L=(base,s)=>{const b=isN(base)?base:0,k=Math.max(0,Math.min(TR.max,s|0));return k?Math.round(b*(1+TR.lf*k)+TR.la*k):b};
  const needOf=(T,s)=>(T&&T.u|0)+TR.need*Math.max(0,s|0);
  const open=(T,s,v,cleared)=>{const k=s|0;if(k<0||k>TR.max||!T)return false;return(cleared|0)>=needOf(T,k)&&(k===0||lv(v)>=k)};
  /* Vorschlag beim Öffnen: die nächste noch nicht bestandene Stufe, sonst die höchste offene */
  function pick(T,v,cleared){let s=Math.min(TR.max,lv(v));while(s>0&&!open(T,s,v,cleared))s--;return s}
  const stage=s=>TR.ST[Math.max(1,Math.min(TR.max,s|0))-1];
  /* Kampfregel der Stufe: vorhandene Turm-Regeln (rage, noheal, noart) oder k 'tr' (wirkt nicht, nur der Name erscheint beim Kampfbeginn) */
  const rule=s=>{if(!(s|0))return null;const S=stage(s);return{k:S.rule||'tr',n:S.t+': '+S.txt}};
  const boss=s=>(s|0)&&stage(s).boss?stage(s).boss:null;
  /* Belohnung als Beschreibung: first = Stufe zum ersten Mal bestanden (Siegel), Lb = Gegnerstufe der Grundprüfung, A = MODES.TRIAL.again.
     Wiederholung: Essenzen und Gold der Grundprüfung ×(1 + essK·s) bzw. ×(1 + goldK·s). */
  function reward(T,s,first,Lb,A){const k=Math.max(1,Math.min(TR.max,s|0)),el=T.el,a=A||{ess:8,gold:2000,goldL:40};
    if(first){const F=TR.first[k-1],o={gems:F.gems,ess:{[el]:F.ess},seal:k,emblem:k===TR.max};if(F.kris)o.bag={kris:F.kris};
      if(k===TR.max){o.gems+=TR.emblem.gems;o.star=TR.emblem.star}return o}
    return{ess:{[el]:Math.round(a.ess*(1+TR.again.essK*k))},gold:Math.round((a.gold+(isN(Lb)?Lb:0)*a.goldL)*(1+TR.again.goldK*k))}}
  /* Anzeige: Siegel-Kette (◆ bestanden, ◇ offen) */
  const sealStr=v=>{const n=seals(v);let o='';for(let i=0;i<TR.max;i++)o+=i<n?'◆':'◇';return o};

  function check(){const E=[];
    for(let t=1;t<30;t++)if(mul(t+1,0)<mul(t,0))E.push('Multiplikator fällt');
    if(mul(999,3)>HJ.mMax||mul(1,0)!==HJ.m0)E.push('Multiplikator-Grenzen');
    for(const k in HJ.pts)if(HJ.pts[k].length!==HJ.bp.length||HJ.pts[k].some((x,i)=>i&&x<HJ.pts[k][i-1]))E.push('Breakpoint-Punkte '+k);
    if(HJ.bp.some((x,i)=>i&&x>=HJ.bp[i-1]))E.push('Breakpoints fallen nicht');
    if(HJ.ess.reduce((a,b)=>a+b,0)>HJ.cap.essWeek)E.push('Essenz-Deckel');
    if(WK.ms.some((m,i)=>i&&m.at<=WK.ms[i-1].at))E.push('Jagdwoche steigt nicht');
    for(const m of WK.ms){if(m.bag)for(const b in m.bag){if(/^tm/.test(b))E.push('kein Turm-Material in der Jagdwoche');if(m.bag[b]>2)E.push('höchstens 2 je Beutel')}}
    if(TR.ST.length!==TR.max||TR.first.length!==TR.max)E.push('fünf Stufen');
    for(const S of TR.ST){if(!!S.rule===!!S.boss)E.push('genau eine Auflage je Stufe '+S.n);
      if(S.rule&&typeof TRULES!=='undefined'&&!TRULES.some(r=>r.k===S.rule))E.push('unbekannte Regel '+S.rule)}
    if(TR.ST.some((S,i)=>TR.ST.findIndex(x=>x.k===S.k)!==i))E.push('Auflagen doppelt');
    for(let i=1;i<TR.max;i++)if(TR.first[i].gems<TR.first[i-1].gems||TR.first[i].ess<TR.first[i-1].ess)E.push('Siegel-Belohnung fällt');
    for(const F of TR.first)if((F.kris|0)>2)E.push('höchstens 2 Kristall-Wesen je Siegel');
    return E}
  return Object.freeze({HJ,mul,start,tick,avg,dmgPart,bpPart,mText,bpText,loot,WK,week,weekAdd,weekState,TR,lv,seals,emblem,L,needOf,open,pick,stage,rule,boss,reward,sealStr,check})})();
