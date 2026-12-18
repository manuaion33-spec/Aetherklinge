/* weltinsel.js · Abenteuer-Ausbau Wave C (Patch 4.67, CLAUDE.md §118): Weltbosse mit Taktik-Talismanen und Event-Inseln.
   Reine Daten und Rechnung: kein DOM, kein Spielstand, keine Uhr und kein Math.random (Zufall nur über ein übergebenes rnd).
   Lädt nach jagdwacht.js, vor game.js. Gutschrift, Zähler und Kampfstart macht das Spiel (meta.js); game.js liest die Talismane
   nur über die Art am Helden (h.tal.e) an drei Stellen (Heilung des Gegners, Kette am Rundenende, Element-Malus).

   1) TT  Taktik-Talismane: drei neue Talisman-Arten für den vorhandenen Talisman-Platz (kein neuer Platz, kein neues Feld:
          ein Talisman bleibt {e, r, v, u} in save.tals). Getrennt von Ausrüstung und Heimat-Etagen (§106): sie kommen nur von
          Weltbossen (Wochenziele und seltene Siegfunde), nie aus Schmiede, Turm, Story oder anderen Modi.
          Heilbann: getroffene Gegner heilen weniger. Kettenfenster: ein Teil der Kette bleibt über das Rundenende.
          Elementwandler: ein Teil des Element-Malus (×0,75) fällt weg.
   2) WB  Weltboss-Woche: Schaden aller Weltboss-Versuche der Woche in Boss-Leben (je Versuch höchstens 100 %, gewichtet nach Grad).
          Vier Meilensteine, jeder einmal je Woche, drei davon mit Taktik-Talisman. Siegfunde ab Schwer, höchstens WB.dropWeek je Woche.
          Merker nur im Wochenzähler der Missionen (misState().wc): '#wP' Punkte, '#wM' Meilensteine, '#wT' Siegfunde.
   3) IS  Event-Inseln: jede offene Insel hat eine Regel der Woche (vorhandene Kampfregeln, die zwei Inseln nie dieselbe) und alle
          Inselsiege der Woche füllen den Inselschatz (drei Meilensteine, Essenzen, Sternenstaub, Juwelen). Kein Turm-Material,
          keine Kristall-Wesen, keine Talismane, keine Aufstiegskerne. Merker: '#iP' Punkte, '#iM' Meilensteine.
   Ändern: nur die Zahlen. check() muss leer sein. */
const WIS=(()=>{
  const fz=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k in o)fz(o[k])}return o};
  const isN=x=>typeof x==='number'&&x===x&&isFinite(x);
  const num=v=>isN(v)&&v>0?Math.floor(v):0;
  const cr=r=>Math.max(2,Math.min(5,(r|0)||2));

  /* ── 1) Taktik-Talismane (Werte je Seltenheit 2…5) ── */
  const TT=fz({
    hban:{n:'Heilbann',ic:'🩸',v:[40,55,70,85],txt:'Getroffene Gegner heilen {v} % weniger (bis Kampfende)'},
    kfen:{n:'Kettenfenster',ic:'⛓',v:[20,30,40,50],txt:'{v} % der Kette bleiben über das Rundenende'},
    conv:{n:'Elementwandler',ic:'♻',v:[25,50,75,100],txt:'{v} % des Element-Malus fallen weg'}});
  const KEYS=Object.freeze(Object.keys(TT));
  const is=e=>Object.prototype.hasOwnProperty.call(TT,e);
  const val=(e,r)=>is(e)?TT[e].v[cr(r)-2]:0;
  const make=(e,r)=>is(e)?{e,r:cr(r),v:val(e,r)}:null;
  const txt=(e,v)=>is(e)?TT[e].txt.replace('{v}',v):'';
  /* Einträge für die Talisman-Tabellen des Spiels (TAL, TALV), gleiche Form wie die bisherigen */
  const talDefs=()=>{const o={};for(const k of KEYS)o[k]={n:TT[k].n,ic:TT[k].ic,s:v=>txt(k,v),tx:1};return o};
  const talVals=()=>{const o={};for(const k of KEYS)o[k]=TT[k].v.slice();return o};
  /* Kampf-Rechnung (rein): Heilung des Gegners nach Heilbann, Kette nach dem Rundenende, Faktor für einen Malus-Treffer */
  const healMul=cut=>1-Math.max(0,Math.min(1,isN(cut)?cut:0));
  const keep=(chain,v)=>Math.max(0,Math.floor(num(chain)*Math.max(0,Math.min(100,isN(v)?v:0))/100));
  const convMul=(m,v)=>isN(m)&&m>0&&m<1?1+(1-m)*Math.max(0,Math.min(100,isN(v)?v:0))/100/m:1;

  /* ── 2) Weltboss-Woche ── */
  const WB=fz({keys:{p:'#wP',m:'#wM',t:'#wT'},
    wk:{leicht:.5,mittel:1,schwer:1.25,extrem:1.5,ultra:1.75,aether:2},   /* Gewicht je Grad (Grad-Leiter aus diff.js) */
    ms:[{at:100,gems:10,tal:3},{at:300,gems:15,star:30},{at:600,gems:20,tal:4},{at:1000,gems:30,tal:5}],
    drop:{schwer:{p:250000,r:3},extrem:{p:400000,r:4},ultra:{p:600000,r:4},aether:{p:1000000,r:5}},   /* Siegfund: Chance von 1.000.000 */
    dropWeek:2});
  const wbMax=()=>WB.ms[WB.ms.length-1].at;
  /* Punkte eines Versuchs: Anteil Boss-Leben in Prozent (höchstens 100) × Gewicht des Grads */
  const wbPts=(dmg,mhp,t)=>{const f=isN(dmg)&&isN(mhp)&&mhp>0?Math.max(0,Math.min(1,dmg/mhp)):0;return Math.round(Math.floor(f*100)*(WB.wk[t]||0))};
  function track(ms,max,p0,m0,add){const p=Math.min(max,num(p0)+num(add));let m=Math.min(ms.length,num(m0));const hit=[];
    while(m<ms.length&&p>=ms[m].at){hit.push({i:m,at:ms[m].at,give:ms[m]});m++}return{p,m,hit}}
  const wbWeek=(p0,m0,add)=>track(WB.ms,wbMax(),p0,m0,add);
  /* Talisman-Art eines Meilensteins (i = Index in WB.ms): gezählt werden nur die Meilensteine mit Talisman, so gibt es jede Woche
     jede Art genau einmal (drei Talisman-Meilensteine, drei Arten); die Reihenfolge wechselt mit der Woche */
  function kindOf(w,i){let j=0;for(let x=0;x<(i|0)&&x<WB.ms.length;x++)if(WB.ms[x].tal)j++;
    return KEYS[(((w|0)+j)%KEYS.length+KEYS.length)%KEYS.length]}
  /* Siegfund nach einem Sieg: t = Grad, got = Siegfunde dieser Woche; genau ein Zufallswert, wenn ein Fund möglich ist */
  function drop(t,got,rnd){const D=WB.drop[t];if(!D||num(got)>=WB.dropWeek||typeof rnd!=='function')return null;
    return Math.floor(rnd()*1e6)<D.p?{r:D.r,e:KEYS[Math.min(KEYS.length-1,Math.floor(rnd()*KEYS.length))]}:null}
  const wbState=wc=>{const o=wc&&typeof wc==='object'?wc:{},p=Math.min(wbMax(),num(o[WB.keys.p])),m=Math.min(WB.ms.length,num(o[WB.keys.m]));
    return{p,m,n:WB.ms.length,max:wbMax(),next:m<WB.ms.length?WB.ms[m].at:0,drops:Math.min(WB.dropWeek,num(o[WB.keys.t])),dropMax:WB.dropWeek}};

  /* ── 3) Event-Inseln ── */
  const IS=fz({rules:['bless','swift','rage','noheal'],   /* vorhandene Kampfregeln (TRULES); bless = Segen für das Element der Insel */
    keys:{p:'#iP',m:'#iM'},pts:{stage:3,boss:2,again:1},
    ms:[{at:6,gems:5,star:20,ess:10},{at:15,gems:10,star:30,ess:15},{at:25,gems:15,star:40,ess:20}]});
  const isMax=()=>IS.ms[IS.ms.length-1].at;
  /* Regel der Woche für die idx-te offene Insel (0 oder 1): die beiden Inseln liegen zwei Plätze auseinander, also nie gleich */
  const ruleKey=(w,idx)=>IS.rules[(((w|0)+2*(idx|0))%IS.rules.length+IS.rules.length)%IS.rules.length];
  const islPts=(isNew,boss)=>isNew?IS.pts.stage+(boss?IS.pts.boss:0):IS.pts.again;
  const islWeek=(p0,m0,add)=>track(IS.ms,isMax(),p0,m0,add);
  const islState=wc=>{const o=wc&&typeof wc==='object'?wc:{},p=Math.min(isMax(),num(o[IS.keys.p])),m=Math.min(IS.ms.length,num(o[IS.keys.m]));
    return{p,m,n:IS.ms.length,max:isMax(),next:m<IS.ms.length?IS.ms[m].at:0}};

  function check(){const E=[];
    for(const k of KEYS){const v=TT[k].v;if(v.length!==4||v.some((x,i)=>!isN(x)||x<=0||x>100||(i&&x<=v[i-1])))E.push('Werte '+k)}
    if(typeof TAL!=='undefined')for(const k of KEYS)if(TAL[k]&&!TAL[k].tx)E.push('Talisman-Art doppelt '+k);
    if(WB.ms.some((m,i)=>i&&m.at<=WB.ms[i-1].at)||IS.ms.some((m,i)=>i&&m.at<=IS.ms[i-1].at))E.push('Meilensteine steigen nicht');
    for(const m of WB.ms){if(m.tal&&(m.tal<2||m.tal>5))E.push('Talisman-Stufe');for(const k in m)if(!/^(at|gems|star|tal)$/.test(k))E.push('Weltboss-Woche: unbekannte Gabe '+k)}
    for(const m of IS.ms)for(const k in m)if(!/^(at|gems|star|ess)$/.test(k))E.push('Inselschatz: unbekannte Gabe '+k);
    for(const t in WB.drop){const D=WB.drop[t];if(!WB.wk[t]||D.p<0||D.p>1e6||D.r<2||D.r>5)E.push('Siegfund '+t)}
    if(WB.dropWeek<0||WB.dropWeek>3)E.push('Siegfunde je Woche');
    if(IS.rules.length<=2)E.push('Inselregeln: mehr als zwei, damit die zwei Inseln (zwei Plätze auseinander) verschieden sind');
    if(WB.ms.filter(m=>m.tal).length>KEYS.length)E.push('mehr Talisman-Meilensteine als Arten');
    if(typeof TRULES!=='undefined')for(const r of IS.rules)if(!TRULES.some(x=>x.k===r))E.push('unbekannte Regel '+r);
    return E}
  return Object.freeze({TT,KEYS,is,val,make,txt,talDefs,talVals,healMul,keep,convMul,
    WB,wbPts,wbWeek,kindOf,drop,wbState,IS,ruleKey,islPts,islWeek,islState,check})})();
