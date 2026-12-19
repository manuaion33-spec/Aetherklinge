/* Endgame-Content XXL (Block 5, §124): Riss-Prüfungen, Doppeltrupp, Riss-Lauf, Boss-Rush; Riss-Boss (§127). Reine Regeln: kein DOM, kein Spielstand, kein Zufall, keine Uhr,
   kein Zwischenspeicher. Alles setzt auf vorhandene Stufen auf: Gegnerstufe und Turmdruck der Rekord-Etage (TOWER.level/press, wie die Ultra-Bosse, aeultra.js),
   Kreis X und die Äther-Riege (AETH), die Kampfregeln rage/noheal/noart, die Klassen-Ultra-Stufen (ULTR.CFG.tierAt) und die Kampf-Hooks in game.js
   (sd.squad für die EP, sd.hpc/gc/ugc, sd.bossF/bossPh, sd.bon). Merker nur in vorhandenen Zählern: Tageszähler save.dun (DK), Wochenzähler der Missionen misState().wc (WK, '#'-Schlüssel,
   verfallen mit der Woche). Ein laufender Riss-Lauf oder Boss-Rush lebt nur im Speicher der Ansicht (endgameview.js) und endet mit der App.
   Eintritt: Äther erreicht (Turm-Rekord ≥ AETH.CFG.from). Einstieg über die Kopfzeile der Turm-Ansicht (Äther-Endgame). */
const EGX=(()=>{
  const FZ=Object.freeze,A=()=>typeof AETH!=='undefined'?AETH:null,fl=v=>Math.floor(+v)||0,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
  const CFG=FZ({
    day:FZ({egT:3,egS:1,egR:1,egB:1,egK:1}),   /* Starts je Tag (Tageszähler save.dun), gezählt beim Start */
    /* Riss-Prüfungen I–V: je Stufe ein Äther-Boss der Woche auf Kreis X mit einer vorhandenen Kampfregel und mehr Druck.
       Zutritt: jeder Held im Team hat mindestens die Klassen-Ultra-Stufe s (ULTR.CFG.tierAt: 6/10/14/17/20★). */
    trial:FZ({hp:.15,atk:.05,pen:.03,penMax:.4,
      st:FZ([FZ({n:'I',rule:'rage',t:'Zorn',txt:'Gegner +40 % Angriff'}),FZ({n:'II',rule:'noheal',t:'Dürre',txt:'Heilung wirkt nicht'}),FZ({n:'III',rule:'noart',t:'Stille',txt:'Künste versiegelt (Abwehr bleibt)'}),
        FZ({n:'IV',rule:'rage',t:'Zorn',txt:'Gegner +40 % Angriff, mehr Durchschlag'}),FZ({n:'V',rule:'noheal',t:'Dürre',txt:'Keine Heilung, höchster Druck'})]),
      star:40,gems:5,akern:1}),          /* je Stufe einmal je Woche: ✦ 40·s, 5·s Juwelen; Stufe V zusätzlich 1 Aufstiegskern */
    /* Doppeltrupp: Ultra-Boss der Woche mit mehr Leben gegen zwei Trupps nacheinander (Team, dann ein Loadout ohne gemeinsame Helden).
       Fällt Trupp A, übernimmt Trupp B mit dem verbleibenden Boss-Leben und den schon gezeigten Phasen. */
    squad:FZ({hp:2.5,star:100,gems:10,part:60,min:1}),   /* Sieg ✦ 100 + 10 Juwelen; ohne Sieg ✦ 60 × Anteil Schaden; Trupp B braucht ≥ 1 Held */
    /* Riss-Lauf: 8 Räume, Raum 4 und 6 mit Elite, Raum 8 Äther-Boss. Leben, Leiste und Ultra-Leiste bleiben zwischen den Räumen, Gefallene bleiben gefallen.
       Nach jedem Sieg (Raum 1–7) ein Segen aus 3. */
    run:FZ({rooms:8,elite:FZ([4,6]),hp:.08,atk:.04,star:15,gems:3,bossGems:20,choose:3}),
    /* Boss-Rush: die sechs Äther-Bosse nacheinander auf Kreis X, jeder etwas stärker; zwischen den Bossen +20 % Leben, Leiste bleibt. */
    rush:FZ({hp:.1,atk:.03,heal:.2,star:30,gems:30,akern:1}),
    /* Riss-Boss (§127): ein Einzelbild-Sprite-Boss (SBOSS.RISS) allein auf Kreis X mit mehr Druck. Kein Äther-Boss (keine AETH-Formung), keine Kampfregel.
       Wochen-Erstsieg ✦ 120 + 15 Juwelen, Wiederholung ✦ 40; ohne Sieg ✦ 50 × Anteil Schaden. Kein Aufstiegskern (Deckel zwei je Woche bleibt bei Prüfung V und Rush). */
    riss:FZ({k:'risskoloss',ks:FZ(['risskoloss','risslich']),wk:FZ({risskoloss:FZ(['kB','kW']),risslich:FZ(['lB','lW'])}),hp:1.6,atk:1.1,pen:.1,star:120,gems:15,again:40,part:50}),
    boonCap:FZ({atk:1.6,def:1.6,hp:1.6,crit:.25,gm:1.6,g0:60})
  });
  /* Segen des Riss-Laufs: nur Werte (Faktoren), Heilung oder Wiederbelebung der Lauf-Werte. ult nutzt die Ladungs-Grenze der Klassen-Ultra (ULTR.CFG.gaugeMax). */
  const UG=()=>typeof ULTR!=='undefined'?ULTR.CFG.gaugeMax:30;
  const BOONS=FZ([FZ({k:'atk',n:'Klingenglut',txt:'+12 % Angriff'}),FZ({k:'def',n:'Rissharnisch',txt:'+15 % Verteidigung'}),FZ({k:'hp',n:'Lebensader',txt:'+12 % Leben'}),
    FZ({k:'crit',n:'Splitterauge',txt:'+5 Pkt. Krit'}),FZ({k:'gm',n:'Ätherstrom',txt:'+12 % Kunstleiste'}),FZ({k:'g0',n:'Sturmlauf',txt:'+20 Startleiste je Raum'}),
    FZ({k:'heal',n:'Quelle',txt:'alle Lebenden +35 % Leben'}),FZ({k:'rev',n:'Wiederkehr',txt:'Gefallene mit 30 % Leben zurück'}),FZ({k:'ult',n:'Ultra-Funke',txt:'Ultra-Leiste +'+UG()+' (einmal)'})]);
  const BV=FZ({atk:.12,def:.15,hp:.12,crit:.05,gm:.12,g0:20,heal:.35,rev:.3});
  /* ---- Grundlagen ---- */
  const open=best=>{const a=A();return!!a&&fl(best)>=a.CFG.from};
  const baseF=best=>{const a=A();return Math.max(a?a.CFG.from:6000,fl(best))};
  const lvOf=best=>typeof TOWER!=='undefined'?TOWER.level(baseF(best)):1;
  const rankF=()=>{const a=A();return a?a.CFG.from+a.CFG.ring*(a.CFG.rankMax-1):6540};
  const roster=()=>{const a=A();return a?a.ROSTER:[]};
  const bossOfWeek=(w,o)=>{const R=roster();return R.length?R[(((fl(w)+fl(o))%R.length)+R.length)%R.length]:null};
  /* Druck: Kopie des Turmdrucks der Rekord-Etage mit mehr Leben/Angriff/Durchschlag (P = TOWER.press(F), wird nicht verändert) */
  function press(P,hp,atk,pen){if(!P)return null;const o=Object.assign({},P);o.hp=P.hp*(hp||1);o.atk=P.atk*(atk||1);o.pen=Math.min(CFG.trial.penMax,(P.pen||0)+(pen||0));return o}
  const left=(k,used)=>Math.max(0,(CFG.day[k]|0)-fl(used));
  const wkNum=(wc,k)=>{const v=+((wc||{})[k]);return v>0&&isFinite(v)?Math.floor(v):0};
  /* ---- Riss-Prüfungen ---- */
  const trialReq=s=>{const T=typeof ULTR!=='undefined'?ULTR.CFG.tierAt:[6,10,14,17,20];return T[cl(fl(s),1,5)-1]};
  /* ers = Entwicklungsstufen des Teams; Zutritt, wenn jeder Held die Klassen-Ultra-Stufe s hat */
  const trialTeamOk=(ers,s)=>!!ers&&ers.length>0&&ers.every(e=>fl(e)>=trialReq(s));
  const trialOpen=(done,s)=>fl(s)>=1&&fl(s)<=5&&fl(s)<=fl(done)+1;
  function trial(s,w){s=cl(fl(s),1,5);const S=CFG.trial.st[s-1],b=bossOfWeek(w,s);
    return{s,n:S.n,boss:b,rule:{k:S.rule,n:S.t+': '+S.txt},hp:1+CFG.trial.hp*s,atk:1+CFG.trial.atk*s,pen:CFG.trial.pen*s,req:trialReq(s)}}
  const trialReward=(s,first)=>first?{star:CFG.trial.star*s,gems:CFG.trial.gems*s,akern:s===5?CFG.trial.akern:0}:{star:0,gems:0,akern:0};
  /* ---- Doppeltrupp ---- */
  /* Trupp B aus einem Loadout: nur Helden, die es gibt und die nicht in Trupp A stehen (höchstens 5) */
  function squadB(teamA,ids,has){const a={};for(const id of teamA||[])a[id]=1;const out=[];for(const id of ids||[]){if(out.length>=5)break;if(id==null||a[id]||(has&&!has(id))||out.indexOf(id)>=0)continue;out.push(id)}return out}
  const squadBoss=w=>bossOfWeek(w,3);
  function squadReward(won,frac){if(won)return{star:CFG.squad.star,gems:CFG.squad.gems,akern:0};return{star:Math.floor(CFG.squad.part*cl(+frac||0,0,1)),gems:0,akern:0}}
  /* ---- Riss-Lauf ---- */
  function room(r){r=cl(fl(r),1,CFG.run.rooms);return{r,boss:r===CFG.run.rooms,elite:CFG.run.elite.indexOf(r)>=0,hp:1+CFG.run.hp*(r-1),atk:1+CFG.run.atk*(r-1)}}
  /* drei verschiedene Segen je Raum, fest aus Woche, Lauf-Nummer und Raum (kein Zufall) */
  function boonsFor(w,n,r){const out=[],L=BOONS.length;let x=((fl(w)*31+fl(n)*17+fl(r)*7)%L+L)%L,step=[2,5,7][((fl(r)%3)+3)%3];
    for(let i=0;out.length<CFG.run.choose&&i<L*3;i++){const b=BOONS[x];if(out.indexOf(b)<0)out.push(b);x=(x+step)%L}return out}
  const boonFresh=()=>({atk:1,def:1,hp:1,crit:0,gm:1,g0:0,ug0:0});
  /* Segen in die Summe (Faktoren addieren sich, Deckel CFG.boonCap); heal/rev/ult wirken auf die Lauf-Werte (car) */
  function boonAdd(sum,k,car){const C=CFG.boonCap,v=BV[k];
    if(k==='atk'||k==='def'||k==='hp'||k==='gm')sum[k]=Math.min(C[k],sum[k]+v);else if(k==='crit')sum.crit=Math.min(C.crit,sum.crit+v);else if(k==='g0')sum.g0=Math.min(C.g0,sum.g0+v);
    else if(k==='ult')sum.ug0=Math.max(sum.ug0,UG());
    else if(car&&car.hp){for(const id in car.hp){const h=car.hp[id];if(k==='heal'&&h>0)car.hp[id]=Math.min(1,h+v);if(k==='rev'&&!(h>0))car.hp[id]=v}}
    return sum}
  const runReward=(rooms,won)=>({star:CFG.run.star*cl(fl(rooms),0,CFG.run.rooms),gems:CFG.run.gems*cl(fl(rooms),0,CFG.run.rooms)+(won?CFG.run.bossGems:0),akern:0});
  /* ---- Boss-Rush ---- */
  function rush(i){const R=roster();i=cl(fl(i),0,Math.max(0,R.length-1));return{i,boss:R[i]||null,hp:1+CFG.rush.hp*i,atk:1+CFG.rush.atk*i,last:i===R.length-1}}
  const rushReward=(n,first6)=>({star:CFG.rush.star*cl(fl(n),0,roster().length),gems:fl(n)>=roster().length?CFG.rush.gems:0,akern:first6?CFG.rush.akern:0});
  /* ---- Riss-Boss ---- */
  /* Riss-Boss: wählbar aus CFG.riss.ks (unbekannt → erster), Wochen-Schlüssel je Boss in CFG.riss.wk; Druck und Belohnung für alle gleich */
  const rissK=k=>CFG.riss.ks.indexOf(k)>=0?k:CFG.riss.ks[0];
  const riss=k=>{k=rissK(k);const w=CFG.riss.wk[k];return{k,hp:CFG.riss.hp,atk:CFG.riss.atk,pen:CFG.riss.pen,wB:w[0],wW:w[1]}};
  function rissReward(won,frac,first){const R=CFG.riss;if(won)return first?{star:R.star,gems:R.gems,akern:0}:{star:R.again,gems:0,akern:0};
    return{star:Math.floor(R.part*cl(+frac||0,0,1)),gems:0,akern:0}}
  /* ---- Lauf-Werte zwischen zwei Kämpfen ---- */
  /* aus den Kampf-Einheiten: Anteil Leben (Gefallene 0), Leiste, Ultra-Leiste je Held-id */
  function carryOf(units){const o={hp:{},g:{},ug:{}};for(const u of units||[]){if(!u||u.id==null)continue;o.hp[u.id]=u.dead||!(u.mhp>0)?0:cl(u.hp/u.mhp,0,1);o.g[u.id]=cl(+u.gauge||0,0,200);o.ug[u.id]=cl(+u.ug||0,0,200)}return o}
  function healCarry(car,f){if(car&&car.hp)for(const id in car.hp)if(car.hp[id]>0)car.hp[id]=Math.min(1,car.hp[id]+f);return car}
  const anyAlive=car=>!!car&&!!car.hp&&Object.keys(car.hp).some(id=>car.hp[id]>0);
  /* Boss-Stand nach einem Kampf: Anteil Leben und gezeigte Phasen (Bits wie f.ph) */
  function bossOut(foes){for(const f of foes||[])if(f&&f.boss)return{f:f.dead?0:cl(f.hp/f.mhp,0,1),ph:(f.ph|0)|(f.phW|0)};return{f:0,ph:0}}
  /* ---- Woche (Wochenzähler '#'-Schlüssel) ---- */
  const WK=FZ({t:'#eT',sB:'#eS',sW:'#eSw',rB:'#eR',rW:'#eRw',bB:'#eB',bW:'#eBw',kB:'#eK',kW:'#eKw',lB:'#eL',lW:'#eLw'});
  const DK=FZ({t:'egT',s:'egS',r:'egR',b:'egB',k:'egK'});
  const week=wc=>({t:Math.min(5,wkNum(wc,WK.t)),sB:Math.min(100,wkNum(wc,WK.sB)),sW:wkNum(wc,WK.sW)>0,rB:Math.min(CFG.run.rooms,wkNum(wc,WK.rB)),rW:wkNum(wc,WK.rW)>0,bB:Math.min(roster().length,wkNum(wc,WK.bB)),bW:wkNum(wc,WK.bW)>0,kB:Math.min(100,wkNum(wc,WK.kB)),kW:wkNum(wc,WK.kW)>0,lB:Math.min(100,wkNum(wc,WK.lB)),lW:wkNum(wc,WK.lW)>0});
  function check(){const bad=[];if(roster().length!==6)bad.push('sechs Äther-Bosse erwartet');
    if(CFG.trial.st.length!==5)bad.push('fünf Prüfungsstufen');for(const S of CFG.trial.st)if(['rage','noheal','noart'].indexOf(S.rule)<0)bad.push('unbekannte Regel '+S.rule);
    for(let s=1;s<5;s++)if(!(trialReq(s+1)>=trialReq(s)))bad.push('Zutritt fällt');
    {const seen={};for(const b of BOONS){if(seen[b.k])bad.push('Segen doppelt');seen[b.k]=1}}
    for(let r=1;r<=CFG.run.rooms;r++){const B=boonsFor(1,1,r);if(B.length!==CFG.run.choose)bad.push('Raum '+r+': nicht 3 Segen')}
    if(!(CFG.squad.hp>1&&CFG.squad.hp<=3))bad.push('Doppeltrupp-Leben außerhalb 1–3');
    if(CFG.riss.ks[0]!==CFG.riss.k)bad.push('Riss-Boss: Voreinstellung ist nicht der erste');
    for(const k of CFG.riss.ks){if(typeof SBOSS!=='undefined'&&(!SBOSS.has(k)||SBOSS.RISS.indexOf(k)<0))bad.push('Riss-Boss '+k+' fehlt in SBOSS.RISS');
      const w=CFG.riss.wk[k];if(!w||!WK[w[0]]||!WK[w[1]])bad.push('Riss-Boss '+k+' ohne Wochen-Schlüssel')}
    if(!(CFG.riss.hp>=1&&CFG.riss.hp<=3&&CFG.riss.atk>=1&&CFG.riss.pen>=0&&CFG.riss.pen<=CFG.trial.penMax))bad.push('Riss-Boss-Druck außerhalb der Grenzen');return bad}
  return FZ({CFG,BOONS,BV,WK,DK,open,baseF,lvOf,rankF,bossOfWeek,press,left,week,trialReq,trialTeamOk,trialOpen,trial,trialReward,squadB,squadBoss,squadReward,
    room,boonsFor,boonFresh,boonAdd,runReward,rush,rushReward,riss,rissK,rissReward,carryOf,healCarry,anyAlive,bossOut,check})})();
if(typeof module!=='undefined')module.exports=EGX;
