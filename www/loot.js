/* loot.js · Beute und Belohnungs-Zugewinn, zentral als Tabellen (Patch 4.46, CLAUDE.md §97).
   Reine Daten und Rechnung: kein DOM, kein Spielstand, kein Math.random (der Zufall kommt als rnd vom Aufrufer), keine Uhr.
   Lädt direkt nach rates.js. Umwandlung in echte Teile, Talismane usw. und das Gutschreiben macht das Spiel (meta.js: lootFinish).

   Ändern: nur die Zahlen in DEF. Chancen sind GANZE Teile von 1.000.000 (wie rates.js, keine Kommazahlen), Pool-Gewichte ganze
   Zahlen, Zugewinne ganze Prozent (100 = unverändert). check() meldet Verstöße; tests/beute.js verlangt eine leere Liste.

   Ebenen (alles wird multipliziert, gerundet wird genau einmal am Ende):
   1. GAIN        global je Belohnungsart (Gold, EP, Juwelen, Sternenstaub, Essenzen, Bücher, Aufstiegskerne)
   2. SRC[quelle] je Kampfquelle: gain (wie 1.), dp (Prozent auf alle Zusatz-Chancen dieser Quelle), rb (Seltenheits-Bonus für
                  Ausrüstung aus dieser Quelle), drops (Zusatz-Drops dieser Quelle)
   3. mods        vom Aufrufer, z. B. später ein Schwierigkeitsgrad: Liste von {gain,dp,rb,drops} in derselben Form wie SRC.
                  Ein Grad (Extrem, Ultra, Äther) dockt so an, ohne diese Datei oder die Modi umzubauen.
   Die Standardwerte ändern nichts am bisherigen Spiel: alle Zugewinne 100, keine Zusatz-Drops. Die bisher fest verdrahteten Chancen
   (Story-Beute, Kampfbeute, Seltenheit von Ausrüstung und Talismanen) stehen jetzt hier und rechnen exakt wie vorher. */
const LOOT=(()=>{
  const M=1000000;
  const fz=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k in o)fz(o[k])}return o};
  /* Belohnungsarten, auf die ein Zugewinn wirkt (Felder im Belohnungsobjekt R aus victory(); ess ist {element: menge}) */
  const RES=['gold','xp','gems','star','ess','book','akern'];
  /* Zusatz-Drop-Arten. r = Stufe aus einem Pool (item 1–14, tal 2–5, mat 15–20), n = Menge. Neue Art: hier eintragen, in RANGE
     (falls mit Stufe) und in lootMake (meta.js) umwandeln. Spätere Äther-Ausrüstung kommt genau so dazu. */
  const KINDS=['item','tal','mat','trophy','kris','gems','gold','star','ess','book','akern'];
  const RANGE={item:[1,14],tal:[2,5],mat:[15,20]};
  /* Kampfquellen = sd.kind (main = Story). fest: das Wochenfest setzt sd.src. Unbekannte Quellen gelten als 'other'. */
  const SOURCES=['story','ess','glim','gold','vortex','fest','tower','wb','trial','event','arena','hunt','giant','hs','other'];
  const G100={gold:100,xp:100,gems:100,star:100,ess:100,book:100,akern:100};
  const src0=()=>({gain:{...G100},dp:100,rb:0,drops:[]});
  const DEF={
    GAIN:{...G100},
    /* Fundstufe der Zusatz-Ausrüstung: Gegnerstufe des Kampfs, begrenzt (wie die Turm-Ausrüstung, TOWER.CFG.itemLMax) */
    ITEM_L:{min:1,max:600},
    SRC:Object.fromEntries(SOURCES.map(s=>[s,src0()])),
    /* Seltenheit der Ausrüstung (früher fest in rollItemR, data.js): b = min(cap, L/div) + Bonus; x = Zufall·100;
       Stufe r, wenn x < Grundwert + b·k (Reihenfolge von oben), sonst min. Mehr Bonus = seltenere Teile. */
    ITEM_R:{cap:25,div:20,min:1,steps:[[5,1,.2],[4,6,.6],[3,20,1],[2,50,1]]},
    /* Seltenheit der Talismane (früher fest in talR, meta.js): x < Grundwert + b·k, sonst min */
    TAL_R:{min:2,steps:[[5,5,.5],[4,20,1],[3,55,1]]},
    /* Story-Sieg (victory, kind 'main'): Juwel, Ausrüstung (Anzahl und Seltenheits-Bonus je Art des Kampfs), Essenz */
    STORY:{gem:150000,gemN:1,item:{named:2,boss:1,p:450000},itemB:{named:25,boss:12,norm:0},ess:300000,essN:{boss:3,norm:1}},
    /* Kampfbeute nach jedem Sieg (battleLoot): Trophäen (tHP/tATK/tDEF), Kristalle, Talismane; Seelenpunkte für Helden ab 7★ */
    BATTLE:{main:{trophyBoss:500000,talBoss:60000,talBossB:0,talNamedMin:3,talNamedB:10,kris:80000},
      other:{trophy:180000,kris:120000},sp:{named:3,boss:2,norm:1,from:7}}};
  /* Leicht prüfbares Beispiel eines Zusatz-Drops (nicht aktiv): {k:'item',p:200000,r:{5:700000,6:300000}} = 20 % je Sieg ein Teil,
     70 % Stufe 5, 30 % Stufe 6. {k:'gems',p:100000,n:5} = 10 % je Sieg 5 Juwelen. */
  fz(DEF);
  let C=DEF;

  /* ── Prüfung einer Konfiguration (leer = in Ordnung) ── */
  function chkGain(g,where,err){if(!g||typeof g!=='object'){err.push('Zugewinn fehlt '+where);return}
    for(const k in g){if(!RES.includes(k))err.push('unbekannte Belohnung '+where+'.'+k);const v=g[k];if(!Number.isInteger(v)||v<0||v>1000)err.push('Zugewinn '+where+'.'+k+' = '+v)}}
  function chkDrops(L,where,err){if(!Array.isArray(L)){err.push('drops keine Liste '+where);return}
    L.forEach((e,i)=>{const w=where+'['+i+']';
      if(!e||!KINDS.includes(e.k)){err.push('Art '+w+' '+(e&&e.k));return}
      if(!Number.isInteger(e.p)||e.p<0||e.p>M)err.push('Chance '+w+' (ganze Zahl 0…1.000.000)');
      if(e.n!=null&&(!Number.isInteger(e.n)||e.n<1||e.n>1e6))err.push('Menge '+w);
      if(e.el!=null&&typeof e.el!=='string')err.push('Element '+w);
      if(RANGE[e.k]&&!e.r)err.push('Pool fehlt '+w);
      if(e.r){let s=0;for(const t in e.r){const v=e.r[t],R=RANGE[e.k];if(!Number.isInteger(v)||v<0)err.push('Gewicht '+w+'.'+t);s+=v|0;
          if(!R||!Number.isInteger(+t)||+t<R[0]||+t>R[1])err.push('Stufe '+w+'.'+t)}
        if(s<=0)err.push('Pool leer '+w)}})}
  function chkMod(m,where,err){if(!m||typeof m!=='object'){err.push('Ebene fehlt '+where);return}
    if(m.gain!=null)chkGain(m.gain,where+'.gain',err);
    if(m.dp!=null&&(!Number.isInteger(m.dp)||m.dp<0||m.dp>1000))err.push('dp '+where);
    if(m.rb!=null&&(typeof m.rb!=='number'||!isFinite(m.rb)||m.rb<-50||m.rb>100))err.push('rb '+where);
    if(m.drops!=null)chkDrops(m.drops,where+'.drops',err)}
  const isP=v=>Number.isInteger(v)&&v>=0&&v<=M;
  function check(cfg){const c=cfg||C,err=[];
    chkGain(c.GAIN,'GAIN',err);for(const r of RES)if(c.GAIN&&c.GAIN[r]==null)err.push('GAIN.'+r+' fehlt');
    for(const s of SOURCES)if(!c.SRC||!c.SRC[s])err.push('Quelle fehlt '+s);
    for(const s in c.SRC||{}){if(!SOURCES.includes(s))err.push('unbekannte Quelle '+s);chkMod(c.SRC[s],'SRC.'+s,err)}
    for(const [nm,T] of [['ITEM_R',c.ITEM_R],['TAL_R',c.TAL_R]]){if(!T||!Array.isArray(T.steps)){err.push(nm);continue}
      let pr=Infinity,pb=-Infinity;for(const st of T.steps){if(!(st[0]<pr))err.push(nm+': Stufen absteigend');pr=st[0];if(!(st[1]>=pb))err.push(nm+': Grundwerte steigend');pb=st[1];if(!(st[2]>=0))err.push(nm+': k ≥ 0')}
      if(!(T.min<pr))err.push(nm+': min unter der letzten Stufe')}
    if(!c.ITEM_L||!(c.ITEM_L.min>=1&&c.ITEM_L.max>=c.ITEM_L.min))err.push('ITEM_L');
    const S=c.STORY;if(!S||!isP(S.gem)||!isP(S.item.p)||!isP(S.ess))err.push('STORY Chancen');
    const B=c.BATTLE;if(!B||!isP(B.main.trophyBoss)||!isP(B.main.talBoss)||!isP(B.main.kris)||!isP(B.other.trophy)||!isP(B.other.kris))err.push('BATTLE Chancen');
    return err}

  /* Prüfung einer einzelnen Ebene (z. B. eines Schwierigkeitsgrads aus diff.js), leer = in Ordnung */
  const checkMod=(m,where)=>{const err=[];chkMod(m,where||'mod',err);return err};

  /* ── Konfiguration zum Feinabstimmen (nicht gespeichert): use(teil) mischt in die Standardwerte, prüft und schaltet um ── */
  function merge(base,p){const o=JSON.parse(JSON.stringify(base));if(!p)return o;
    for(const k of['GAIN','ITEM_L','ITEM_R','TAL_R','STORY','BATTLE'])if(p[k])o[k]=Object.assign(o[k],JSON.parse(JSON.stringify(p[k])));
    if(p.SRC)for(const s in p.SRC){const q=p.SRC[s],d=o.SRC[s]||src0();if(q.gain)d.gain=Object.assign(d.gain,q.gain);if(q.dp!=null)d.dp=q.dp;if(q.rb!=null)d.rb=q.rb;if(q.drops)d.drops=JSON.parse(JSON.stringify(q.drops));o.SRC[s]=d}
    return o}
  function use(p){const o=merge(DEF,p),err=check(o);if(err.length)return err;C=fz(o);return[]}
  const reset=()=>{C=DEF};
  const cfg=()=>C;

  /* ── Rechnung ── */
  const srcOf=k=>k==='main'?'story':SOURCES.includes(k)?k:'other';
  const hit=(p,rnd)=>Math.min(M-1,Math.floor(rnd()*M))<p;
  /* Gesamter Zugewinn einer Belohnungsart in Prozent (Produkt aller Ebenen, nicht gerundet) */
  function pct(res,src,mods){let f=(C.GAIN[res]==null?100:C.GAIN[res])/100;const S=C.SRC[srcOf(src)];if(S&&S.gain&&S.gain[res]!=null)f*=S.gain[res]/100;
    if(mods)for(const m of mods)if(m&&m.gain&&m.gain[res]!=null)f*=m.gain[res]/100;return f*100}
  const gain=(v,res,src,mods)=>{const p=pct(res,src,mods);return p===100?v:Math.round(v*p/100)};
  /* Belohnungsobjekt an Ort und Stelle skalieren. 100 % lässt jeden Wert exakt so, wie er ist (auch Kommazahlen). */
  function gainR(R,src,mods){if(!R)return R;for(const r of RES){if(r==='ess'){if(R.ess)for(const e in R.ess)R.ess[e]=gain(R.ess[e],'ess',src,mods)}else if(typeof R[r]==='number')R[r]=gain(R[r],r,src,mods)}return R}
  /* Faktor auf Zusatz-Chancen (Prozent → Anteil) und Seltenheits-Bonus aus Quelle und Ebenen */
  function dpOf(src,mods){const S=C.SRC[srcOf(src)];let f=(S?S.dp:100)/100;if(mods)for(const m of mods)if(m&&m.dp!=null)f*=m.dp/100;return f}
  function rbOf(src,mods){const S=C.SRC[srcOf(src)];let b=S?S.rb||0:0;if(mods)for(const m of mods)if(m&&m.rb)b+=m.rb;return b}
  const chanceOf=(e,f)=>Math.max(0,Math.min(M,Math.floor((e.p|0)*f)));
  /* Gewichteter Zug über ganze Zahlen (gleiche Bauart wie rollWeighted in rates.js) */
  function pickW(w,rnd){const ks=Object.keys(w).map(Number).sort((a,b)=>a-b);let s=0;for(const k of ks)s+=Math.max(0,w[k]|0);if(!s)return ks[0]||0;
    let x=Math.min(s-1,Math.floor(rnd()*s));for(const k of ks){x-=Math.max(0,w[k]|0);if(x<0)return k}return ks[ks.length-1]}
  /* Zusatz-Drops eines Siegs: Quelle zuerst, dann jede Ebene. Je Eintrag genau ein Zufallswert für die Chance und bei Treffer
     einer für die Stufe. Ergebnis: Liste {k,r,n,el} (leer, wenn nichts fällt). */
  function rollList(L,f,rnd,out){if(L)for(const e of L){if(!hit(chanceOf(e,f),rnd))continue;out.push({k:e.k,r:e.r?pickW(e.r,rnd):0,n:Math.max(1,e.n|0),el:e.el||''})}}
  function roll(src,mods,rnd){const out=[],f=dpOf(src,mods),S=C.SRC[srcOf(src)];rollList(S&&S.drops,f,rnd,out);if(mods)for(const m of mods)if(m)rollList(m.drops,f,rnd,out);return out}
  /* Anzeige und Prüfung: wirksame Chancen in Prozent je Eintrag (nicht gezogen) */
  function odds(src,mods){const f=dpOf(src,mods),S=C.SRC[srcOf(src)],L=[...(S&&S.drops||[])];if(mods)for(const m of mods)if(m&&m.drops)L.push(...m.drops);
    return L.map(e=>({k:e.k,n:Math.max(1,e.n|0),pct:chanceOf(e,f)/M*100,r:e.r||null}))}
  /* Seltenheit (gleiche Formeln wie früher in rollItemR/talR, jetzt aus der Tabelle) */
  function stepR(T,b,rnd){const x=rnd()*100;for(const s of T.steps)if(x<s[1]+b*s[2])return s[0];return T.min}
  const itemR=(L,bonus,rnd)=>stepR(C.ITEM_R,Math.min(C.ITEM_R.cap,L/C.ITEM_R.div)+(bonus||0),rnd);
  const talR=(b,rnd)=>stepR(C.TAL_R,b,rnd);
  const itemL=L=>Math.max(C.ITEM_L.min,Math.min(C.ITEM_L.max,Math.round(+L||0)));

  return Object.freeze({M,RES,KINDS,RANGE,SOURCES,DEF,cfg,use,reset,check,checkMod,srcOf,hit,pct,gain,gainR,dpOf,rbOf,chanceOf,pickW,roll,odds,itemR,talR,itemL})})();
