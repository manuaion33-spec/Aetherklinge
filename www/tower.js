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
    maxTierFrom:[[1,4],[20,5],[40,6],[60,7],[80,8],[100,9],[120,10],[140,11],[160,12],[180,13],[200,14],
      /* Äther-Ausrüstung (Block 2, §120): die EINZIGE Quelle für Stufe 15–20, je Äther-Kreis (60 Etagen ab 6000, aether.js) eine Stufe mehr, Kreis VI = Stufe 20 */
      [6000,15],[6060,16],[6120,17],[6180,18],[6240,19],[6300,20]],
    spread:1.6,               /* Breite der Stufen-Verteilung */
    /* Turmdruck (Patch 4.63, §114): ab Etage 250 bis 6000. Hybrid aus flacher, gedeckelter Kurve (lg: logarithmisch, sat: schnell gesättigt)
       und 250er-Meilensteinen (m = Etage/250, höchstens 24). Darüber bleibt alles gleich. Gegnerstufe (level) und Belohnungen sind unberührt. */
    press:Object.freeze({from:250,every:250,end:6000,mMax:24,sh:50,tau:150,
      hp:Object.freeze({flat:.36,step:.01}),        /* Gegner-Leben: ×1,11 auf 397 … ×1,60 auf 6000 */
      atk:Object.freeze({flat:.23,step:.005}),      /* Gegner-Angriff: ×1,07 … ×1,35 */
      pen:Object.freeze({flat:.22,step:.006,cap:.4}),    /* Durchschlag: Anteil der Helden-VER, den Gegnertreffer ignorieren */
      wnd:Object.freeze({flat:.012,step:.0005,cap:.03}), /* Wundstoß: Anteil der Max-LP des Ziels je Treffer (× Schlagkraft), vor dem Schutz */
      flank:Object.freeze({flat:.25,step:.004,cap:.4}),  /* Anteil der Gegnerangriffe, die auf die Hinterreihe zielen */
      flankK:1.25,            /* Wucht eines Flankenstoßes */
      cap:.7,                 /* Kein One-Shot durch den Druck: Durchschlag, Wundstoß und Angriffs-Zuschlag heben einen Treffer höchstens auf 70 % der Max-LP (ein Treffer ohne Druck bleibt, wie er ist) */
      phK:Object.freeze({from:4,per:.015,max:1.25}),     /* Phasen-Angriff wird ab Meilenstein 4 (Etage 1000) stärker */
      wut:1.12,               /* Raserei (dritte Phase): Boss-Angriff */
      tmpDrain:.15,           /* Tempo-Druck (zweite Phase): zusätzlicher Entzug der Kunstleiste */
      one:Object.freeze([Object.freeze(['shb']),Object.freeze(['tmp']),Object.freeze(['fok'])]),     /* Bänder 1–3 (Etage 250–999): ein Modifier */
      two:Object.freeze([Object.freeze(['shb','tmp']),Object.freeze(['pen','wnd']),Object.freeze(['tmp','fok']),Object.freeze(['shb','wnd']),Object.freeze(['pen','tmp']),Object.freeze(['fok','shb'])])   /* ab Band 4: zwei, reihum */
    })
  });
  /* Modifier des Turmdrucks: je 250er-Band eine Kombination (combos), dazu Tempo-Druck immer gegen „Rausch“ */
  const MODS=Object.freeze({
    shb:Object.freeze({n:'Schildbruch',t:'Schilde halten schwächer, Block hält nur einen Treffer',shk:.6}),
    tmp:Object.freeze({n:'Tempo-Druck',t:'Kunstleiste lädt 15 % langsamer, „Rausch“ startet mit 70',gk:.85,start:70}),
    fok:Object.freeze({n:'Fokus',t:'Gegner zielen öfter auf die Hinterreihe',flank:.1}),
    pen:Object.freeze({n:'Panzerbrecher',t:'Durchschlag +8 Punkte',pen:.08}),
    wnd:Object.freeze({n:'Wundstoß',t:'Wundstoß ×1,5',wnd:1.5})});
  /* Boss-Phasen im Turmdruck: Phasenwechsel mit eigener Haltung (Zorn · Schildbruch, Raserei · Tempo-Druck, Letzter Atem · Todeswut) */
  const PHX=Object.freeze(['Schildbruch','Tempo-Druck','Todeswut']);
  /* Hinterreihe/Unterstützer: Rollen, die nicht vorn stehen (Heiler kommen über heal dazu) */
  const BACK=Object.freeze({bal:1,mag:1,hex:1,alc:1,flu:1,aby:1});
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
  /* ---- Turmdruck (§114) ---- */
  const r4=x=>Math.round(x*1e4)/1e4;
  function band(F){F=okF(F);const P=CFG.press;return F<P.from?0:Math.min(P.mMax,Math.floor(F/P.every))}
  const NOMOD=Object.freeze([]);
  function comboOf(m){const P=CFG.press;return m<1?NOMOD:m<=P.one.length?P.one[m-1]:P.two[(m-P.one.length-1)%P.two.length]}
  /* Druck einer Etage oder null (unter 250). Reine Rechnung, gleiche Etage = gleiches Ergebnis. rk = Regel der Etage (für den Gegen-Modifier zu „Rausch“). */
  function press(F,rk){F=okF(F);const m=band(F);if(!m)return null;const P=CFG.press,x=Math.min(F,P.end)-P.from,
      lg=Math.min(1,Math.log(1+x/P.sh)/Math.log(1+(P.end-P.from)/P.sh)),sat=1-Math.exp(-x/P.tau),
      v=(o,s)=>Math.min(o.cap||9,o.flat*s+o.step*m),ks=comboOf(m).slice();
    if(rk==='swift'&&ks.indexOf('tmp')<0)ks.push('tmp');
    let pen=v(P.pen,sat),wnd=v(P.wnd,sat),fl=v(P.flank,sat),shk=1,gk=1,start=100;
    for(const k of ks){const M=MODS[k];if(M.pen)pen+=M.pen;if(M.wnd)wnd*=M.wnd;if(M.flank)fl+=M.flank;if(M.shk)shk=M.shk;if(M.gk){gk=M.gk;start=M.start}}
    const pk=P.phK;
    return Object.freeze({F,m,hp:r4(1+v(P.hp,lg)),atk:r4(1+v(P.atk,lg)),pen:r4(Math.min(P.pen.cap,pen)),wnd:r4(Math.min(P.wnd.cap,wnd)),flank:r4(Math.min(P.flank.cap,fl)),
      flankK:P.flankK,cap:P.cap,shk,gk,start,shb:ks.indexOf('shb')>=0,mods:Object.freeze(ks),
      phK:r4(Math.min(pk.max,1+pk.per*Math.max(0,m-pk.from+1))),wut:P.wut,tmpDrain:P.tmpDrain,
      n:'Turmdruck '+m,tag:'Druck '+m,txt:ks.map(k=>MODS[k].n).join(' · ')})}
  const isBack=h=>!!h&&(BACK[h.role]===1||(h.art&&h.art.t==='heal'));
  /* Flanken-Ziel: der am stärksten angeschlagene Held der Hinterreihe (oder null, wenn dort keiner steht) */
  function flankTarget(hs){let b=null,r=2;for(const h of hs)if(!h.dead&&isBack(h)){const q=h.mhp>0?h.hp/h.mhp:1;if(q<r){r=q;b=h}}return b}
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
  function floor(F){F=okF(F);const T=theme(F),wd=wardOf(F),ru=rule(F);return Object.freeze({F,L:level(F),el:T.el,theme:T.n,pool:T.pool,bossT:isBoss(F)?bossOf(F):T.boss,ward:wd,boss:isBoss(F),cp:isCP(F),rule:ru,press:press(F,ru.k),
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
  /* Erste Etage, ab der Teile der Stufe t fallen können (für Anzeigen wie „Stufe 16 erst ab …“), Infinity wenn nie */
  function tierFrom(t){for(const [f,x] of CFG.maxTierFrom)if(Math.min(GEAR.MAXR,x)>=t)return f;return Infinity}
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
  /* Entwicklungs-Material (Balance 4.55, data.js TMAT_BANDS, CLAUDE.md §106): Abschnitt nach Etage, Kern-Material auf jeder Boss-Etage
     (Erstbesteigung b1, Wiederholung b2), seltene Vorboten und Nebenrollen mit Chance, normale Etagen mit kleiner Chance auf 1 (Wächter mehr).
     rnd: Zufallsstrom (rng) für die Chancen, genau ein Wert je Eintrag mit Chance unter 1.000.000; ohne rnd zählen nur sichere Funde.
     Ergebnis: {Schlüssel: Menge} ('ess' = Essenz des Themen-Elements) oder null, wenn nichts fällt. Kein Spielstand, kein Math.random. */
  const MCH=1000000;
  function matsAt(F,first,rnd){F=okF(F);if(typeof TMAT_BANDS==='undefined')return null;const B=tmatBand(F),boss=isBoss(F),wd=!boss&&!!wardOf(F);let o=null;
    for(const e of B.m){let n=0;
      if(boss){const p=e.pb>=MCH?MCH:first?Math.min(MCH,Math.floor(e.pb*TMAT_DROP.firstP/100)):e.pb;
        if(p>=MCH||(rnd&&Math.min(MCH-1,Math.floor(rnd()*MCH))<p))n=first?e.b1:e.b2}
      else if(e.pn){const p=wd?Math.min(MCH,Math.floor(e.pn*TMAT_DROP.ward/100)):e.pn;if(rnd&&Math.min(MCH-1,Math.floor(rnd()*MCH))<p)n=1}
      if(n){if(!o)o={};o[e.k]=(o[e.k]||0)+n}}
    return o}
  /* Eigener Zufallsstrom des Materials: Etage und Fundzähler vor dem Sieg (wie die Ausrüstung), andere Mischkonstante */
  const matSeed=(F,dn)=>seedOf(F,dn)^0x165667b1;
  /* Sieg auf Etage F: verändert nur den übergebenen Turm-Stand, liefert die Belohnung als Daten */
  function clear(st,F,mk){F=okF(F);const first=F>st.best,boss=isBoss(F),out={F,first,boss,gems:0,tsp:0,items:[],ms:null,mats:null,base:null,band:typeof tmatBand==='function'?tmatBand(F).n:'',cp:isCP(F),next:F+1};
    {const m=matsAt(F,first,rng(matSeed(F,st.dn)));if(m)for(const k in m)if(k==='kris'||k==='ess'){(out.base||(out.base={}))[k]=m[k]}else{(out.mats||(out.mats={}))[k]=m[k]}}   /* mats = Turm-Material 15–20 (TMAT), base = Aetherkristall und Essenz für bis 14★ */
    const roll=minR=>{const rnd=rng(seedOf(F,st.dn));st.dn++;return mk(dropSpec(F,true,rnd,minR))};
    if(first){out.gems=boss?CFG.gems.boss:CFG.gems.floor;st.best=F}
    if(boss){if(first){out.tsp+=CFG.tsp.boss+Math.floor(F/CFG.tsp.per);out.items.push(roll(1))}
      else{out.tsp+=CFG.tsp.replay;const rnd=rng(seedOf(F,st.dn)^0x5bd1e995);if(Math.floor(rnd()*1000)<CFG.replayDrop)out.items.push(roll(1));else st.dn++}}
    if(boss&&!st.ms[F]){st.ms[F]=1;out.ms=claimData(st,F,mk)}
    st.tsp+=out.tsp+(out.ms?out.ms.tsp:0);st.dn++;return out}   /* dn zählt jeden Sieg: auch Wiederholungen normaler Etagen bekommen einen neuen Material-Strom */
  /* Meilenstein-Belohnung: einmal je Checkpoint, garantierte Stufe msTier(F) */
  function claimData(st,F,mk){const rnd=rng(seedOf(F,st.dn)^0x27d4eb2d);st.dn++;const r=msTier(F),t=GEAR.rollType(r,rnd);
    return{F,tier:r,gems:20+Math.floor(F/2),tsp:CFG.tsp.ms,item:mk({t,r,L:itemL(F),el:t==='elem'?theme(F).el:undefined})}}
  function claim(st,F,mk){F=okF(F);if(F>st.best||!isCP(F)||st.ms[F])return null;st.ms[F]=1;const d=claimData(st,F,mk);st.tsp+=d.tsp;return d}
  return Object.freeze({CFG,MODS,PHX,BACK,band,comboOf,press,isBack,flankTarget,THEMES,section,theme,round,bossOf,wardOf,isBoss,isCP,level,rule,floor,fresh,migrate,cpOf,starts,canStart,canGo,pendingMs,matsAt,matSeed,maxTier,tierFrom,msTier,tierWeights,itemL,seedOf,dropSpec,clear,claim})})();
