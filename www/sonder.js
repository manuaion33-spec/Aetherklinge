/* sonder.js · Sonder-Kategorie (ab Patch 0.5): ungewöhnliche Waffen, neue Helden-Archetypen und ihre eigene Beschwörung.
   Reine Daten und Rechenfunktionen: kein DOM, kein Zeichnen, kein Zugriff auf Kampfzustand (Zeichnen: sonderfx.js, Anzeige: game.js/portal3.js).
   Reihenfolge: nach rates.js (nutzt rollWeighted), vor game.js (BYR und Portale lesen die Helden).
   Ändern: nur die Zahlen in SND.cfg und SND.weights. Alle Gewichte sind ganze Zahlen, Summe 1.000.000. */
const SND=(()=>{
  const cfg={
    c1:1, c10:9,          // Kosten in Sonder-Tickets: 1× und 10× (das 10er ist einen Zug günstiger)
    exch:12,              // Tausch: so viele Juwelen kosten ein Sonder-Ticket
    gift:3,               // Willkommens-Tickets, einmalig beim ersten Öffnen des Sonderportals
    pityAfter:20,         // Garantie: so viele Züge ohne Stufe ≥ pityMin, dann ist der nächste Zug mindestens pityMin
    pityMin:5,
    tenMin:4,             // letzter Zug eines 10ers: mindestens diese Stufe, wenn bis dahin keine kam
    base:5,               // Stufen über 5 werden als entwickelter 5★-Held gezogen
    cap:9999              // Obergrenze für Tickets im Spielstand
  };
  /* Stufe → Gewicht. Sonder-Helden gibt es als 3★, 4★ und 5★; höhere Stufen sind entwickelte 5★-Helden. */
  const weights={3:560000,4:300000,5:100000,6:25000,7:10000,8:3500,9:1000,10:500};

  /* ── Ungewöhnliche Waffen: die Kunstart bestimmt die Grundwirkung, die Rolle die Werte ── */
  const WEAPONS=[
    {k:'anker',n:'Sturmanker',role:'tank',art:'aoe',an:'ankerschlag',sonder:1},
    {k:'schirm',n:'Kampfschirm',role:'tank',art:'guard',an:'schirmwall',sonder:1},
    {k:'orgel',n:'Taschenorgel',role:'sup',art:'buff',an:'fuge',sonder:1},
    {k:'angel',n:'Seelenangel',role:'spd',art:'single',an:'fang',sonder:1},
    {k:'glocke',n:'Läutglocke',role:'sup',art:'heal',an:'geläut',sonder:1},
    {k:'schluessel',n:'Riesenschlüssel',role:'bal',art:'single',an:'aufbruch',sonder:1}];

  /* ── Neue Helden-Archetypen: je eine Leitwaffe; die Fähigkeiten stehen als Bausteine in abilities.js (ABIL.ARCH) ── */
  const ARCH={
    wachter:   {n:'Ankerwacht',   w:'anker',      tag:'Hält die Linie',                syl:['Bor','Ank','Kai','Hav','Mol','Tau','Ger','Fel'],epi:['bollwerk','hafen','mole','anker']},
    schirmherr:{n:'Schirmherr',   w:'schirm',     tag:'Schützt die Schwächsten',       syl:['Par','Ombr','Reg','Sol','Tem','Wol','Nim','Cum'],epi:['dach','schutz','schatten','obhut']},
    klang:     {n:'Klangweber',   w:'orgel',      tag:'Beschleunigt das ganze Team',   syl:['Mel','Cant','Lyr','Fug','Har','Sona','Tim','Vox'],epi:['fuge','akkord','weise','chor']},
    angler:    {n:'Seelenangler', w:'angel',      tag:'Holt sich die Verwundeten',     syl:['Pesc','Hami','Rud','Fisk','Nett','Lur','Kod','Reu'],epi:['köder','haken','fang','leine']},
    glockner:  {n:'Glöckner',     w:'glocke',     tag:'Heilt und läutert',             syl:['Bel','Gong','Cam','Dong','Tin','Klan','Caril','Tol'],epi:['geläut','schlag','turm','klang']},
    brecher:   {n:'Schlossbrecher',w:'schluessel',tag:'Öffnet Gegner und Bosse',       syl:['Clav','Sper','Rieg','Lock','Pic','Schlo','Ent','Kra'],epi:['bart','schloss','dietrich','riegel']}};
  const ARCHK=Object.keys(ARCH);

  /* ── Waffen und Helden in die bestehenden Tabellen einhängen (eigener Zufallsstrom: alte Helden-IDs bleiben unverändert) ── */
  for(const w of WEAPONS){if(!WK[w.k]){WEAP.push(w);WK[w.k]=w}}
  WNEW['5.0']=WEAPONS.map(w=>w.k);
  const used=new Set(HEROES.map(h=>h.name)),R=rng(505050),pick=a=>a[Math.floor(R()*a.length)];
  const TIERS=[3,4,5];
  for(const ak of ARCHK){const A=ARCH[ak],W=WK[A.w],ro=ROLE[W.role],v=()=>.95+R()*.1;
    for(const el of ELS)for(const r of TIERS){
      let nm,g=0;do{nm=pick(A.syl)+pick(SY2)+(R()<.3?pick(SY3):'');g++}while(used.has(nm)&&g<400);used.add(nm);
      HEROES.push({id:HEROES.length,name:nm,epi:pick(EW[el])+pick(A.epi),el,r,w:W.k,role:W.role,cat:'sonder',arch:ak,
        hp:Math.round((300+r*180)*ro[0]*v()),atk:Math.round((45+r*22)*ro[1]*v()),def:Math.round((18+r*10)*ro[2]*v()),
        crit:W.role==='spd'?.25:.1,lead:mkLead(R,el,r),art:{t:W.art,n:pick(EW[el])+W.an,p:1+.18*(r-1)},
        look:{skin:pick(SKIN),hair:pick(HAIRC),hs:pick(HS),acc:pick(ACC),cape:R()<.65,eye:pick(EYE),metal:pick(['silver','gold','dark']),
          gear:r>=5?pick(['halo','crown','winghelm','horns','tiara']):pick(['none','none','helm','horns','tiara','hood','winghelm']),wings:r>=4&&R()<.6},nw:'5.0'})}}

  /* ── Kategorie und Filter ── */
  const isSonder=h=>!!h&&h.cat==='sonder';
  const list=()=>HEROES.filter(isSonder);
  const BYS={};for(const h of list())(BYS[h.r]||(BYS[h.r]=[])).push(h);   // einmal vorsortiert: Stufe → Helden
  /* Filterwert: 'alle' | 'standard' | 'sonder' | Archetyp-Schlüssel */
  const matches=(h,f)=>!f||f==='alle'?true:f==='standard'?!isSonder(h):f==='sonder'?isSonder(h):h.arch===f;
  const archName=h=>h&&h.arch&&ARCH[h.arch]?ARCH[h.arch].n:'';
  const owned=s=>Object.keys(s.owned||{}).filter(id=>isSonder(HEROES[id])).length;

  /* ── Tickets: Bestand, Kosten, Abzug, Tausch ── */
  const stock=s=>Math.max(0,Math.min(cfg.cap,Math.floor(Number.isFinite(s.stk)?s.stk:0)));
  const cost=n=>n===10?cfg.c10:cfg.c1*n;
  const canPay=(s,n)=>(n===1||n===10)&&stock(s)>=cost(n);
  function pay(s,n){if(!canPay(s,n))return false;s.stk=stock(s)-cost(n);return true}
  function exchange(s,k){k=k||1;const c=cfg.exch*k;if(!(k>=1)||!Number.isFinite(s.gems)||s.gems<c||stock(s)+k>cfg.cap)return false;s.gems-=c;s.stk=stock(s)+k;return true}
  function gift(s){if(s.sgift)return 0;s.sgift=1;s.stk=Math.min(cfg.cap,stock(s)+cfg.gift);return cfg.gift}

  /* ── Würfeln mit eigener Garantie (s.spity) ── */
  function pullTier(s,min,rnd){
    let t=rollWeighted(weights,min,rnd);
    s.spity=(s.spity|0)+1;
    if(s.spity>=cfg.pityAfter&&t<cfg.pityMin)t=cfg.pityMin;
    if(t>=cfg.pityMin)s.spity=0;
    return t}
  const heroFor=(tier,rnd)=>{const p=typeof RST!=='undefined'?RST.pool():BYS[Math.min(cfg.base,tier)];   /* ab 0.22: Spezial-Banner mit den 24 Roster-Helden */
  return p[Math.min(p.length-1,Math.floor((rnd||Math.random)()*p.length))]};
  /* Ein Beschwörungsvorgang (n = 1 oder 10): prüft den Bestand, zieht Tickets ab, würfelt. Gibt null zurück, wenn die Mittel fehlen.
     Das Aufnehmen der Helden ins Inventar macht das Spiel (gainHero), danach speichern. */
  function pull(s,n,rnd){
    if(!pay(s,n))return null;
    const res=[];
    for(let i=0;i<n;i++){const min=n===10&&i===n-1&&!res.some(x=>x.tier>=cfg.tenMin)?cfg.tenMin:3,tier=pullTier(s,min,rnd);res.push({tier,h:heroFor(tier,rnd)})}
    return res}
  const total=()=>Object.values(weights).reduce((a,b)=>a+(b|0),0);
  const pct=t=>(weights[t]||0)/total()*100;   // nur für die Anzeige
  function check(){const warn=[];if(total()!==1000000)warn.push('Summe '+total()+' statt 1.000.000');
    for(const t of[3,4,5])if(!(BYS[t]&&BYS[t].length))warn.push('Kein Held der Stufe '+t);
    for(const k in weights)if(!Number.isInteger(weights[k]))warn.push('Gewicht '+k+' ist keine ganze Zahl');return{total:total(),ok:!warn.length,warn}}

  return{cfg,weights,WEAPONS,ARCH,ARCHK,isSonder,list,matches,archName,owned,stock,cost,canPay,pay,exchange,gift,pullTier,heroFor,pull,total,pct,check}})();
