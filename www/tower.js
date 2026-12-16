/* Endloser Turm (ab Patch 0.13)
   Daten und reine Regeln: kein DOM, kein Zeichnen, kein Speichern.
   meta.js startet die Etage (customStage/startBattle), schreibt die Belohnung in R und speichert.
   · Etagen ohne Ende, alle 10 Etagen ein Abschnitt mit eigenem Thema (Element, Gegner, Boss).
   · Jede 10. Etage ist Boss-Etage und Checkpoint (Bosskampf ohne Rundenlimit, siehe MODES.turnCap).
   · Checkpoints: Wiedereinstieg ab Etage 11, 21, 31 …; einmalige Meilenstein-Belohnung.
   · Belohnungen deterministisch: der Aufrufer gibt einen Zufallsstrom aus seedOf(F, dn).       */
const TOWER=(()=>{
  const CFG=Object.freeze({
    every:10,                 /* Abschnittslänge = Checkpoint-Abstand */
    ward:{at:5,hpm:.6},       /* Etagenwächter (Patch 0.16): Etage x5 mit Bild-Boss, 60 % Boss-HP, kein Checkpoint */
    lv:{base:6,step:5,soft:[[100,4],[200,3]]},   /* Gegnerstufe: 6+5·F bis 100, danach +4 bis 200, danach +3 */
    itemLMax:600,             /* Fundstufe der Turm-Ausrüstung höchstens wie die letzte Story-Stufe */
    gems:{floor:2,boss:10},   /* Erstbesteigung, wie bisher */
    tsp:{boss:2,per:50,ms:5,replay:1},           /* Turm-Splitter für Aufwertungen */
    replayDrop:350,           /* von 1000: Fundchance beim Wiederholen einer Boss-Etage */
    maxTierFrom:[[1,4],[20,5],[40,6],[60,7],[80,8],[100,9],[120,10],[140,11],[160,12],[180,13],[200,14]],
    spread:1.6                /* Breite der Stufen-Verteilung */
  });
  const THEMES=Object.freeze([
    Object.freeze({el:'glut',n:'Glutkammern',pool:Object.freeze(['imp','echse','falke','magier']),boss:'drache'}),
    Object.freeze({el:'flut',n:'Gezeitengrotte',pool:Object.freeze(['slime','kristall','geist','echse']),boss:'hydra'}),
    Object.freeze({el:'hain',n:'Wurzelhallen',pool:Object.freeze(['pilz','kaefer','wolf','wisp']),boss:'golem'}),
    Object.freeze({el:'sturm',n:'Sturmgalerie',pool:Object.freeze(['falke','wisp','magier','kristall']),boss:'titan'}),
    Object.freeze({el:'licht',n:'Sonnensaal',pool:Object.freeze(['wisp','ritter','magier','kristall']),boss:'greif'}),
    Object.freeze({el:'schatten',n:'Schattenkrypta',pool:Object.freeze(['skelett','geist','imp','mimik']),boss:'hydra'}),
    Object.freeze({el:'frost',n:'Frostspitze',pool:Object.freeze(['kristall','wolf','golem','slime']),boss:'titan'}),
    Object.freeze({el:'erde',n:'Steinherz',pool:Object.freeze(['golem','kaefer','echse','mimik']),boss:'golem'}),
    Object.freeze({el:'zeit',n:'Uhrwerkturm',pool:Object.freeze(['mimik','magier','kristall','skelett']),boss:'ritter'}),
    Object.freeze({el:'aether',n:'Sternenkuppel',pool:Object.freeze(['wisp','magier','geist','kristall']),boss:'drache'}),
    Object.freeze({el:'seuche',n:'Fäulnisgrube',pool:Object.freeze(['pilz','slime','kaefer','skelett']),boss:'hydra'})]);
  const okF=F=>Math.max(1,Math.floor(+F)||1);
  const section=F=>Math.floor((okF(F)-1)/CFG.every);
  const theme=F=>THEMES[section(F)%THEMES.length];
  const isBoss=F=>okF(F)%CFG.every===0;
  const isCP=isBoss;
  function level(F){F=okF(F);const S=CFG.lv;let L=S.base+Math.min(F,S.soft[0][0])*S.step;
    for(let i=0;i<S.soft.length;i++){const from=S.soft[i][0],to=i+1<S.soft.length?S.soft[i+1][0]:Infinity,per=S.soft[i][1];if(F>from)L+=(Math.min(F,to)-from)*per}
    return L}
  /* Regeln wie bisher (towerRule); der Segen gilt dem Element des Abschnitts */
  function rule(F){F=okF(F);if(isBoss(F))return{k:'none',n:'Boss-Etage · Kein Rundenlimit'};const r=towerRule(F);
    if(r.k!=='bless')return r;const el=theme(F).el;return{...r,el,n:`Segen: ${ELEM[el].n}-Helden +50 % Schaden, alle anderen −30 %`}}
  /* Turm-Bosse aus Bildern (Patch 0.16): Vorrat des Themen-Elements (SBOSS.byEl), feste Reihenfolge.
     Runde k = wie oft das Thema schon dran war (alle 110 Etagen). Boss-Etage: in Runde 0 der Themen-Boss wie bisher,
     danach reihum aus dem Vorrat; Etagenwächter auf Etage x5 ebenfalls reihum, versetzt zum Boss. */
  const tbPool=el=>typeof SBOSS!=='undefined'&&SBOSS.byEl?SBOSS.byEl(el):[];
  const round=F=>Math.floor(section(F)/THEMES.length);
  function bossOf(F){const T=theme(F),P=tbPool(T.el),k=round(F);return !P.length||k===0?T.boss:P[(2*k-1)%P.length]}
  function wardOf(F){F=okF(F);if(F%CFG.every!==CFG.ward.at)return null;const P=tbPool(theme(F).el);return P.length?P[(2*round(F))%P.length]:null}
  function floor(F){F=okF(F);const T=theme(F),wd=wardOf(F);return Object.freeze({F,L:level(F),el:T.el,theme:T.n,pool:T.pool,bossT:isBoss(F)?bossOf(F):T.boss,ward:wd,boss:isBoss(F),cp:isCP(F),rule:rule(F),
    title:`Turm · Etage ${F}${isBoss(F)?' · Boss':wd?' · Wächter':''}`})}
  /* Spielstand */
  const fresh=()=>({best:0,ms:{},tsp:0,dn:0,runs:0});
  function migrate(tw,oldBest){const o=tw&&typeof tw==='object'?tw:fresh();
    o.best=Math.max(0,Math.floor(+o.best)||0,Math.floor(+oldBest)||0);if(!o.ms||typeof o.ms!=='object')o.ms={};
    o.tsp=Math.max(0,Math.floor(+o.tsp)||0);o.dn=Math.max(0,Math.floor(+o.dn)||0);o.runs=Math.max(0,Math.floor(+o.runs)||0);
    for(const k of Object.keys(o.ms))if(!(+k>0&&+k%CFG.every===0&&+k<=o.best))delete o.ms[k];return o}
  /* Checkpoints: erreichte 10er-Etagen. Einstieg immer nach einem Checkpoint (0 = Etage 1) */
  const cpOf=best=>Math.floor(Math.max(0,best|0)/CFG.every)*CFG.every;
  function starts(st){const c=cpOf(st.best),L=[];for(let f=0;f<=c;f+=CFG.every)L.push(f+1);if(st.best+1>c+1)L.push(st.best+1);return L}
  const canStart=(st,F)=>starts(st).includes(okF(F));
  /* Weiterlaufen im Lauf (Patch 4.35): nach einem Sieg auf Etage F geht es auf F+1, auch wenn F+1 kein Einstieg ist; nie über die nächste unerreichte Etage hinaus */
  const canGo=(st,F)=>{F=okF(F);return F>=1&&F<=st.best+1};
  const pendingMs=st=>{const L=[];for(let f=CFG.every;f<=st.best;f+=CFG.every)if(!st.ms[f])L.push(f);return L};
  /* Ausrüstungsstufen je Etage */
  function maxTier(F){F=okF(F);let m=1;for(const [f,t] of CFG.maxTierFrom)if(F>=f)m=t;return Math.min(GEAR.MAXR,m)}
  /* Meilenstein-Teil: immer die höchste Stufe, die auf dieser Etage fallen kann */
  const msTier=F=>maxTier(F);
  /* Ganzzahlige Gewichte für Stufe 1..maxTier, Mitte wandert mit der Etage nach oben, Boss eine Stufe höher */
  function tierWeights(F,boss){F=okF(F);const mx=maxTier(F),c=Math.min(mx,1.5+F/18+(boss?1:0)),w={};
    for(let r=1;r<=mx;r++)w[r]=Math.max(1,Math.round(1000*Math.exp(-((r-c)*(r-c))/(2*CFG.spread*CFG.spread))));return w}
  const itemL=F=>Math.min(CFG.itemLMax,level(F));
  /* Zufallsstrom für eine Belohnung: hängt nur von Etage und Fundzähler ab */
  const seedOf=(F,dn)=>(Math.imul(okF(F),2654435761)^Math.imul((dn|0)+1,40503))|0;
  function dropSpec(F,boss,rnd,minR){const r=Math.max(minR||1,rollWeighted(tierWeights(F,boss),1,rnd)),t=GEAR.rollType(r,rnd);
    return{t,r,L:itemL(F),el:t==='elem'?theme(F).el:undefined}}
  /* Turm-Material der Stufen 15–20 (data.js TMAT): auf jeder Boss-Etage ab der Schwelle des Materials, Erstbesteigung mehr als Wiederholung.
     Reine Rechnung ohne Zufall; null, wenn nichts fällt. */
  function matsAt(F,first){F=okF(F);if(typeof TMAT==='undefined'||!isBoss(F))return null;let o=null;
    for(const t of TMAT)if(F>=t.floor){if(!o)o={};o[t.k]=first?TMAT_DROP.first:TMAT_DROP.again}return o}
  /* Sieg auf Etage F: verändert nur den übergebenen Turm-Stand, liefert die Belohnung als Daten */
  function clear(st,F,mk){F=okF(F);const first=F>st.best,boss=isBoss(F),out={F,first,boss,gems:0,tsp:0,items:[],ms:null,mats:matsAt(F,first),cp:isCP(F),next:F+1};
    const roll=minR=>{const rnd=rng(seedOf(F,st.dn));st.dn++;return mk(dropSpec(F,true,rnd,minR))};
    if(first){out.gems=boss?CFG.gems.boss:CFG.gems.floor;st.best=F}
    if(boss){if(first){out.tsp+=CFG.tsp.boss+Math.floor(F/CFG.tsp.per);out.items.push(roll(1))}
      else{out.tsp+=CFG.tsp.replay;const rnd=rng(seedOf(F,st.dn)^0x5bd1e995);if(Math.floor(rnd()*1000)<CFG.replayDrop)out.items.push(roll(1));else st.dn++}}
    if(boss&&!st.ms[F]){st.ms[F]=1;out.ms=claimData(st,F,mk)}
    st.tsp+=out.tsp+(out.ms?out.ms.tsp:0);return out}
  /* Meilenstein-Belohnung: einmal je Checkpoint, garantierte Stufe msTier(F) */
  function claimData(st,F,mk){const rnd=rng(seedOf(F,st.dn)^0x27d4eb2d);st.dn++;const r=msTier(F),t=GEAR.rollType(r,rnd);
    return{F,tier:r,gems:20+Math.floor(F/2),tsp:CFG.tsp.ms,item:mk({t,r,L:itemL(F),el:t==='elem'?theme(F).el:undefined})}}
  function claim(st,F,mk){F=okF(F);if(F>st.best||!isCP(F)||st.ms[F])return null;st.ms[F]=1;const d=claimData(st,F,mk);st.tsp+=d.tsp;return d}
  return Object.freeze({CFG,THEMES,section,theme,round,bossOf,wardOf,isBoss,isCP,level,rule,floor,fresh,migrate,cpOf,starts,canStart,canGo,pendingMs,matsAt,maxTier,msTier,tierWeights,itemL,seedOf,dropSpec,clear,claim})})();
