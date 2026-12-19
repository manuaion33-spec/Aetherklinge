/* abilities.js · Gemeinsamer Fähigkeits-Kern für Anführer-Fähigkeiten und aktive/passive Heldenfähigkeiten (ab Patch 0.4).
   Reine Logik: kein DOM, kein Spielzustand, keine Zeichenaufrufe (siehe CLAUDE.md, Abschnitt 4 und 9). Die Kampf-Anbindung steht in game.js.
   Alles ist DATEN (Bausteine) plus kleine, getrennte Auswertungsfunktionen:
     Baustein (Block) = { t | op, Ziel (to), Bedingung (if), Stärke (v / k), Dauer (n), Stapel (stack), Skalierung (sc) }
     t:'aura'  Anführer-Bonus zu Kampfbeginn   · stat atk|hp|def|gauge|crit|dmg|taken, v in %, to = Filter {el,w,art,role}
     op:...    aktive/passive Wirkung           · dmg | status | fx | heal | gauge | cleanse | shield | tbuff
     on:...    Auslöser: 'aura' (Kampfbeginn), 'cast' (Kunst), 'roundEnd' (Rundenende); Standard je Block siehe unten
   Die bisherigen Felder h.lead und h.art.t werden beim ersten Zugriff in Bausteine übersetzt (LEGACY): gleiche Zahlen wie vorher.
   Neue Fähigkeiten = Einträge in SHOWCASE (oder später in eigener Datentabelle), kein neuer Code pro Held. */

const ABIL=(()=>{
  /* ── Grenzen: nichts darf unbegrenzt stapeln ── */
  const LIM={slots:6,stackMax:3,mul:{atk:[.5,2],def:[.5,2],gm:[.5,2],dmg:[.5,1.8],taken:[.5,1.5]},crit:[-.2,.5],ultMax:1,ls:.25,wut:{max:8,cap:.6},
    /* Angriffstempo (Patch 4.59, §110): eigener Wert statt gm (gm bleibt bei ×2). max = höchstens +200 %; je volle +100 % ein Nachschlag im Normalangriff, höchstens hits,
       jeder mit k der Schlagkraft und ohne Leiste; gap = Pause zwischen den Nachschlägen (ms). Keine Zusatzaktion, keine Schleife: fester Deckel je Angriff. */
    aspd:{max:2,hits:2,k:.55,gap:90}};  /* ultMax: fester Deckel für den Ultra-Bonus (+100 %), siehe ultCap */
  /* Anführer-Regel (ab Patch 0.7), alle Zahlen an einer Stelle:
     teamShare  Anteil des früheren Element-Bonus, den jetzt das ganze Team bekommt (der Rest ist die Element-Förderung; wer das Element hat, bekommt wie vorher den vollen Wert)
     evPer/evMax  Skalierung mit der Entwicklungsstufe des Anführers: +5 % je Stufe über seiner Grundstufe, höchstens ×1.5
     cap        Obergrenze der Summe je Wert (Anteile): nichts schaukelt sich unbegrenzt hoch
     static     Bedingungen, die für Auren Sinn haben (Aura wird einmal bei Kampfbeginn berechnet, ohne HP und Ziel) */
  const LEAD={teamShare:.5,evPer:.05,evMax:1.5,cap:{atk:.8,hp:.8,def:.8,gauge:.8,crit:.4,dmg:.6,taken:-.5,start:.6,regen:.1,eva:.3},keys:['atk','hp','def','gauge','crit','dmg','taken','start','regen','eva'],static:['teamN','er']};
  /* Skill-Kurven (ab Patch 0.21): Schlagkraft je Kunstart und Skill-Level (1–10), eine Quelle für doArt und doUlt.
     Kraft = base · (1 + lv · (Skill-Level − 1)). Auf Skill-Level 1 genau wie vorher (Kunst ×1, Meisterkunst ×1,6, Ultra ×2,4);
     jede Stufe gibt einen festen Anteil des Grundwerts dazu, höhere Kunstarten wachsen schneller: Kunst +10 %, Meister +13 %, Ultra +16 % je Stufe. */
  const SKILL={art:{n:'Kunst',base:1,lv:.10},ms:{n:'Meisterkunst',base:1.6,lv:.13},ult:{n:'Ultra-Kunst',base:2.4,lv:.16},kl:[1,10]};
  const skMul=(kind,kl)=>{const s=SKILL[kind]||SKILL.art,l=Math.max(SKILL.kl[0],Math.min(SKILL.kl[1],(kl|0)||1));return s.base*(1+s.lv*(l-1))};
  const LI={};LEAD.keys.forEach((k,i)=>LI[k]=i);const LSUM=new Float64Array(LEAD.keys.length);   // wiederverwendet: keine Zuteilung pro Aufruf
  /* Wirkungsstärke der Künste (ab Patch 0.8): Schaden wächst über die Werte mit der Stufe, Debuffs, Schilde und Heilung hatten feste Stärken.
     pwr = Kunstkraft des Wirkenden aus Stufe und Skill-Level (wie bisher art.p: +18 % je Stufe, +6 % je Skill-Level).
     Bis zur Referenz ref (5★, Skill-Level 1) bleibt alles wie vorher; darüber wachsen die Effekte mit dem Überschuss, jeweils mit Deckel.
       dot    Gift/Brand/Seuche: Schaden je Runde als Vielfaches            mark  Rüstungsbruch/Aetherbruch: Zusatzschaden (base) wächst, Deckel cap
       shield globale Minderung (cut) und Treffer, die ein Schildstatus abfängt   heal  Überschuss über 100 % der Max-HP wird zu Regeneration; Wiederbelebung und Ultra-Heilung wachsen
       buffCap Obergrenze des Angriffs-Buffs (vorher unbegrenzt, bis +146 %) */
  const POW={tier:.18,lvl:.06,ref:1.72,
    /* Hexenmeister (Patch 4.7): Fluch-Stapel auf einem Ziel verstärken dessen DoT-Schaden (Brand/Gift/Seuche) um per je Stapel, höchstens cap Stapel; Meisterkunst und Legendenkunst legen kind mehr Stapel (die Ultra legt ihre Stapel über spec.ult.curse), über der Referenz kommt ein Stapel je step Überschuss dazu (höchstens +bonusMax). dur = Standarddauer. */
    curse:{cap:5,per:.15,dur:3,step:1.2,bonusMax:2,kind:{art:0,sig:0,ms:1,leg:1,ult:0}},
    dot:{w:.5,max:2.2},mark:{brk:{base:.3,cap:.75},aeth:{base:.2,cap:.5},w:.6},
    shield:{cut:.5,cutW:.07,cutMax:.75,hits:{step:1.2,max:3}},
    heal:{regen:{rounds:2,w:.5,max:.15},revive:{w:.25,max:.6},ult:{base:.3,w:.06,max:.6}},
    buffCap:1.5,
    /* Abyss-Magier (Patch 4.44): Raumriss = Markierung ohne Schaden über Zeit; der Baustein pop reißt sie auf und trifft mit base·(1+w·Überschuss), höchstens cap.
       Leerensog: Gegner im Sog verursachen cut weniger Schaden (fest, ohne Zufall). */
    rift:{base:.6,w:.25,cap:1.2},sog:{cut:.25},
    /* Synergie- und Zustands-Boni, ebenfalls erst über der Referenz:
       debuff  Schaden je Schwächung auf dem Ziel   low  Notfall-Heilung für Ziele unter thr der Max-HP   dur  eigenes Element-Status hält eine Runde länger ab need Überschuss */
    syn:{debuff:{per:.05,cap:.3},low:{thr:.3,w:.1,cap:.25},dur:{need:1.5,n:1}}};
  const pwr=(er,kl)=>(1+POW.tier*((er||1)-1))*(1+POW.lvl*((kl||1)-1));
  const over=pw=>pw>POW.ref?pw-POW.ref:0;
  const curseMul=cs=>1+POW.curse.per*Math.max(0,Math.min(POW.curse.cap,cs|0));
  const curseOf=u=>u&&u.st&&u.st.fluch>0?Math.min(POW.curse.cap,u.cs|0):0;   /* Stapel zählen nur, solange der Fluch läuft */
  const curseN=(pw,n,kind)=>Math.min(POW.curse.cap,(n|0)+Math.min(POW.curse.bonusMax,Math.floor(over(pw)/POW.curse.step))+(POW.curse.kind[kind]||0));
  const dotMul=pw=>Math.min(POW.dot.max,1+POW.dot.w*over(pw));
  const popMul=pw=>Math.min(POW.rift.cap,POW.rift.base*(1+POW.rift.w*over(pw)));   /* Zusatzschlag beim Aufreißen eines Raumrisses (Faktor auf die Schlagkraft) */
  const sogCut=()=>POW.sog.cut;
  const markBonus=(k,pw)=>{const m=POW.mark[k];return m?Math.min(m.cap,m.base*(1+POW.mark.w*over(pw))):0};
  const shieldCut=pw=>Math.min(POW.shield.cutMax,POW.shield.cut+POW.shield.cutW*over(pw));
  const shieldHits=pw=>Math.min(POW.shield.hits.max,1+Math.floor(over(pw)/POW.shield.hits.step));
  /* Heilanteil einer Heilkunst: wie bisher (base + per·Stufe + Bonus) · Skill-Faktor, höchstens 100 % der Max-HP; der Überschuss (over) wird zu Regeneration (reg) für 2 Runden */
  function healCalc(s,er,bk,akl){const f=((s.base||0)+(s.per||0)*er+(bk||0))*akl,R=POW.heal.regen,ov=f>1?f-1:0;return{frac:Math.min(1,f),over:ov,reg:ov>0?Math.min(R.max,R.w*ov):0,rounds:R.rounds}}
  const reviveFrac=(base,pw)=>Math.min(POW.heal.revive.max,base*(1+POW.heal.revive.w*over(pw)));
  const ultHeal=pw=>Math.min(POW.heal.ult.max,POW.heal.ult.base+POW.heal.ult.w*over(pw));
  const buffPow=(base,per,er,akl)=>Math.min(POW.buffCap,(base+per*er)*akl);
  const stateDmg=(pw,n)=>n>0?1+Math.min(POW.syn.debuff.cap,n*POW.syn.debuff.per*over(pw)):1;
  const lowHeal=(pw,frac)=>frac<POW.syn.low.thr?Math.min(POW.syn.low.cap,POW.syn.low.w*over(pw)):0;
  const durBonus=(pw,own)=>own&&over(pw)>=POW.syn.dur.need?POW.syn.dur.n:0;
  const STATN={atk:'Angriff',hp:'Max. HP',def:'Verteidigung',gauge:'Kunstladung',crit:'Krit-Chance',dmg:'Schaden',taken:'erlittener Schaden',start:'Startleiste',regen:'Regeneration je Runde',eva:'Ausweichen',aspd:'Angriffstempo'};
  const ARTN={aoe:'Flächenkunst',single:'Einzelkunst',multi:'Mehrfachkunst',heal:'Heilkunst',guard:'Schutzkunst',buff:'Stärkungskunst'};
  const STN={brand:'brennt',gift:'vergiftet ist',lahm:'gelähmt ist',fluch:'verflucht ist',frier:'eingefroren ist',brk:'gebrochene Rüstung hat',verz:'im Zeitriss steckt',aeth:'Aetherbruch trägt',seuche:'verseucht ist',blut:'blutet',stun:'betäubt ist',riss:'einen Raumriss trägt',sog:'im Leerensog steckt'};
  const ROLE_N={atk:'Angreifer',bal:'Allrounder',sup:'Unterstützer',spd:'Flinklinge',tank:'Beschützer',alc:'Alchemist',flu:'Fluchweber',hex:'Hexenmeister',ber:'Berserker',aby:'Abyss-Magier'};
  const pc=v=>Math.round(v*100);

  /* ── Auswahl und Bedingungen (Tabellen statt if-Ketten) ── */
  const cmp=(n,c)=>(c.gte==null||n>=c.gte)&&(c.lte==null||n<=c.lte)&&(c.eq==null||n===c.eq);
  const match=(u,f)=>!f||((!f.el||u.el===f.el)&&(!f.w||u.w===f.w)&&(!f.art||(u.art&&u.art.t===f.art))&&(!f.role||u.role===f.role)&&(!f.cat||u.cat===f.cat));
  /* x = Kontext { c: Wirkender, t: Ziel, heroes, foes, turn, chain, mult, rnd } */
  const CONDS={
    hpLt:(v,x)=>x.c.hp<x.c.mhp*v, hpGt:(v,x)=>x.c.hp>x.c.mhp*v,
    tHpLt:(v,x)=>!!x.t&&x.t.hp<x.t.mhp*v, tHpGt:(v,x)=>!!x.t&&x.t.hp>x.t.mhp*v,
    foeAnySt:(v,x)=>!!x.t&&!!x.t.st&&Object.keys(x.t.st).some(k=>x.t.st[k]>0)===v,
    cursedN:(c,x)=>cmp(x.t?curseOf(x.t):x.foes.reduce((m,f)=>Math.max(m,curseOf(f)),0),c),
    foeSt:(k,x)=>x.t?!!(x.t.st&&x.t.st[k]>0):x.foes.some(f=>f.st&&f.st[k]>0),
    selfSt:(k,x)=>!!(x.c.st&&x.c.st[k]>0),
    el:(v,x)=>!!x.t&&x.t.el===v, weak:(v,x)=>!!x.t&&(x.mult(x.c.el,x.t.el)>1)===v, boss:(v,x)=>!!(x.t&&x.t.boss)===v,
    w:(v,x)=>x.c.w===v, art:(v,x)=>!!x.c.art&&x.c.art.t===v, role:(v,x)=>x.c.role===v,
    foesN:(c,x)=>cmp(x.foes.length,c), turn:(c,x)=>cmp(x.turn|0,c), chain:(c,x)=>cmp(x.chain|0,c), er:(c,x)=>cmp(x.c.er||x.c.r||1,c),
    allyLow:(v,x)=>x.heroes.some(h=>!h.dead&&h.hp<h.mhp*v),
    teamN:(c,x)=>cmp(x.heroes.reduce((n,h)=>n+(match(h,c)?1:0),0),c),
    /* Kunstart der laufenden Kunst (Patch 4.59, §110): x.kind = artKind aus game.js (art, sig, leg, ms, ult); v = eine Art oder eine Liste. Passive laufen mit 'art'. */
    kind:(v,x)=>typeof v==='string'?x.kind===v:!!v&&v.indexOf(x.kind)>=0};
  /* unbekannte Bedingung = nicht erfüllt (sicher), tests/faehigkeiten.js prüft, dass alle Daten nur bekannte Bedingungen nutzen */
  function ok(b,x){const c=b.if;if(!c)return true;for(const k in c){const f=CONDS[k];if(!f||!f(c[k],x))return false}return true}
  const TG={self:x=>[x.c],team:x=>x.heroes.filter(h=>!h.dead),foeAll:x=>x.foes.filter(f=>!f.dead),foeT:x=>x.t&&!x.t.dead?[x.t]:[],
    foeRand:x=>{const a=x.foes.filter(f=>!f.dead);return a.length?[a[Math.floor((x.rnd||Math.random)()*a.length)]]:[]},
    allyLow:x=>{let b=null,r=2;for(const h of x.heroes)if(!h.dead&&h.hp/h.mhp<r){r=h.hp/h.mhp;b=h}return b?[b]:[]},
    /* Muster (ab 0.21): Reihenfolge der Gegner = Aufstellung von vorn nach hinten */
    foeFront:x=>{for(const f of x.foes)if(!f.dead)return[f];return[]},
    foeBack:x=>{let b=null;for(const f of x.foes)if(!f.dead)b=f;return b?[b]:[]},
    foeFlank:x=>{const a=x.foes.filter(f=>!f.dead);return a.length>1?[a[0],a[a.length-1]]:a},
    foeAdj:x=>{const a=x.foes.filter(f=>!f.dead),i=a.indexOf(x.t);return i<0?[]:[a[i-1],a[i+1]].filter(Boolean)},
    foeLow:x=>{let b=null,r=2;for(const f of x.foes)if(!f.dead&&f.hp/f.mhp<r){r=f.hp/f.mhp;b=f}return b?[b]:[]},
    foeHigh:x=>{let b=null,r=-1;for(const f of x.foes)if(!f.dead&&f.hp>r){r=f.hp;b=f}return b?[b]:[]},
    foeChain:x=>{const a=x.foes.filter(f=>!f.dead),t=x.t&&!x.t.dead?x.t:a[0];return t?[t,...a.filter(f=>f!==t)]:[]}};
  function targets(b,x){const to=b.to||'self',key=typeof to==='string'?to:(to.sel||'team'),l=TG[key](x);return typeof to==='object'?l.filter(u=>match(u,to)):l}

  /* ── Vorlagen für die bisherigen Kunstarten (gleiche Zahlen wie das frühere doArt) ── */
  const ART_TPL={
    aoe:[{op:'dmg',k:1.3,to:'foeAll',nofx:1,gap:90}],
    single:[{op:'dmg',k:2.6,to:'foeT'},{op:'status',k:'brk',n:2,to:'foeT',shake:12}],
    multi:[{op:'dmg',k:.7,to:'foeRand',hits:{base:3,perEr:.5},gap:110,shake:4}],
    heal:[{op:'heal',base:.2,per:.05,revive:{minEr:4,hp:.2},cleanse:1,rein:2}],
    guard:[{op:'shield',n:2},{op:'status',k:'shld',n:2,to:'team',burst:'#a6ff8a'},{op:'status',k:'kont',n:2,to:'team'},{op:'dmg',k:1,to:'foeT'}],
    buff:[{op:'tbuff',base:.25,per:.05,n:2},{op:'status',k:'wall',n:2,to:'team',label:'ANG↑'},{op:'dmg',k:.8,to:'foeT'}]};
  Object.values(ART_TPL).forEach(a=>a.forEach(Object.freeze));

  /* ── Anführer: bisheriges h.lead wird zu einem Aura-Baustein, dazu optionale zusätzliche Bausteine ── */
  const NONE=Object.freeze([]),leadCache=[],stepCache={},SHOW={},ARCH={};
  const specOf=h=>SHOW[h.id]||(h.arch?ARCH[h.arch]:null);
  /* Bisheriges h.lead = {t,v,el,n}: gilt es nur für ein Element (el), wird es zu zwei Bausteinen: Team-Basis (teamShare des Grundwerts) und Element-Förderung (der Rest).
     Das passende Element bekommt damit wie früher den vollen Wert v, alle anderen jetzt zusätzlich die Basis. Ohne el: ein Team-Baustein wie früher. Skalierung mit der Stufe: ab der Grundstufe des Helden. */
  function legacyLead(h){const l=h.lead;if(!l)return NONE;const sc={from:h.r|0,per:LEAD.evPer,max:LEAD.evMax};
    if(l.el){const base=Math.round(l.v/1.4*LEAD.teamShare);
      return[{t:'aura',stat:l.t,v:base,to:null,name:l.n,grp:'team',sc},{t:'aura',stat:l.t,v:l.v-base,to:{el:l.el},name:l.n,grp:'boost',sc}]}
    return[{t:'aura',stat:l.t,v:l.v,to:null,name:l.n,grp:'team',sc}]}
  function leadOf(h){let c=leadCache[h.id];if(!c){const leg=legacyLead(h),sp=specOf(h),ex=(sp&&sp.lead)||poolLead(h);
    c=leadCache[h.id]=ex.length||leg.length?Object.freeze([...leg,...ex]):NONE}return c}
  /* Anführer ist der erste besetzte Platz der Aufstellung (normal Platz 1). Wechsel gilt ab dem nächsten Kampf; im Kampf gibt es keinen Wechsel. */
  const leaderId=team=>{if(team)for(let i=0;i<team.length;i++)if(team[i]!=null)return team[i];return null};
  const scaleOf=(b,er)=>{const s=b.sc;return s?Math.min(s.max||2,1+(s.per||0)*Math.max(0,(er|0)-(s.from||1))):1};
  /* Bonus fest in die Werte des Helden einrechnen (v = Bruchteil). Rechenweg wie bisher: gleiche Ergebnisse für die alten Anführer. */
  function bake(u,stat,v){
    if(stat==='atk')u.atk*=1+v;else if(stat==='hp')u.mhp=Math.round(u.mhp*(1+v));else if(stat==='def')u.def*=1+v;
    else if(stat==='gauge')u.gm*=1+v;else if(stat==='crit')u.crit+=v;
    else if(stat==='dmg'||stat==='taken'){const m=u.m0||(u.m0={dmg:1,taken:1});m[stat]*=1+v}
    else if(stat==='start')u.gauge=Math.max(u.gauge||0,Math.round(v*100));else if(stat==='regen')u.lreg=v;else if(stat==='eva')u.eva=v}
  /* Anführer-Aura auf einen Helden anwenden (einmal pro Kampf und Held, Marke u.la). B = Heldendaten, ldr = Anführer-Heldendaten, er = Stufe des Anführers, team = Heldendaten des Teams.
     Regel: je Wert werden alle passenden Bausteine (Team-Basis + Förderungen, jeweils mit Stufen-Skalierung) ADDIERT, auf LEAD.cap begrenzt und genau einmal eingerechnet.
     Die Aura hängt nicht an den HP des Anführers: wird er K.O., bleibt sie bis Kampfende. */
  function applyAura(u,B,ldr,er,team,mult,am,ac){if(!ldr||u.la)return;u.la=1;const bl=leadOf(ldr);if(!bl.length)return;const x={c:u,t:null,heroes:team,foes:NONE,turn:0,chain:0,mult};
    LSUM.fill(0);let any=false;
    for(const b of bl){if(b.t!=='aura'||(b.to&&!match(B,b.to))||!ok(b,x))continue;const i=LI[b.stat];if(i==null)continue;LSUM[i]+=b.v/100*scaleOf(b,er);any=true}
    if(!any)return;
    for(let i=0;i<LSUM.length;i++){let v=LSUM[i];if(!v)continue;const k=LEAD.keys[i],c=LEAD.cap[k];
      if(am>1)v+=Math.min(ac||0,Math.abs(v)*(am-1))*(v<0?-1:1);   /* Feldherren-Krone (Apex, gear.js): ×am, Zusatz höchstens ac, danach wie immer unter dem Deckel */
      v=c<0?Math.max(c,v):Math.min(c,v);bake(u,k,v)}
    if(u.m0)refresh(u)}

  /* ── Aktive Fähigkeiten: Vorlage der Kunstart + zusätzliche Bausteine ("Twists") des Helden ── */
  /* Kunst-Muster (ab Patch 0.21): jede Kunstart hat mehrere Muster, jeder Held bekommt fest eins (aus seiner Nummer).
     Muster 0 ist die bisherige Vorlage. Die anderen ersetzen die Vorlage durch eigene Bausteine (Flanken, Nachbarn, Ketten, schwächstes Ziel,
     Risiko gegen HP, Leiste, Schutz). Gesamtkraft etwa wie die Vorlage. Neues Muster = neuer Eintrag, kein Code. */
  const PAT={
    aoe:[{n:'Weitschlag',steps:ART_TPL.aoe},
      {n:'Flankensturm',d:'trifft die äußeren Gegner hart, alle anderen leicht',steps:[{op:'dmg',k:1.2,to:'foeFlank',nofx:1,gap:90},{op:'dmg',k:.7,to:'foeAll',nofx:1,gap:60}]},
      {n:'Bebenwelle',d:'Flächenschlag, der alle Gegner mit dem Elementstatus belegt',steps:[{op:'dmg',k:1.1,to:'foeAll',nofx:1,gap:90},{op:'status',k:'@el',n:2,to:'foeAll'}]},
      {n:'Blutsturm',d:'kostet eigene HP, schlägt dafür viel stärker zu',steps:[{op:'cost',v:.12},{op:'dmg',k:1.75,to:'foeAll',nofx:1,gap:90}]},
      {n:'Sogwelle',d:'Flächenschlag, der die Kunstleiste des Teams lädt',steps:[{op:'dmg',k:1.15,to:'foeAll',nofx:1,gap:90},{op:'gauge',v:12,to:'team'}]}],
    single:[{n:'Durchbruch',steps:ART_TPL.single},
      {n:'Kreuzschlag',d:'trifft das Ziel und seine beiden Nachbarn',steps:[{op:'dmg',k:2.1,to:'foeT'},{op:'dmg',k:1,to:'foeAdj'}]},
      {n:'Hinrichtung',d:'viel stärker gegen geschwächte Ziele',steps:[{op:'dmg',k:2.3,to:'foeT'}],bonus:[{if:{tHpLt:.5},k:1}]},
      {n:'Kettenblitz',d:'springt vom Ziel auf die anderen Gegner, jeder Sprung schwächer',steps:[{op:'dmg',k:1.9,to:'foeChain',chain:{n:4,fall:.6},gap:110}]},
      {n:'Schwachstelle',d:'sucht den Gegner mit den wenigsten HP und bricht seine Rüstung',steps:[{op:'dmg',k:2.4,to:'foeLow'},{op:'status',k:'brk',n:2,to:'foeLow',shake:10}]}],
    multi:[{n:'Klingenhagel',steps:ART_TPL.multi},
      {n:'Jagdschwarm',d:'alle Treffer gehen auf den schwächsten Gegner',steps:[{op:'dmg',k:.75,to:'foeLow',hits:{base:3,perEr:.5},gap:110,shake:4}]},
      {n:'Wirbelsturm',d:'mehrere Treffer auf alle Gegner',steps:[{op:'dmg',k:.42,to:'foeAll',hits:{base:2,perEr:.25},nofx:1,gap:120,shake:4}]},
      {n:'Klingenreigen',d:'Mehrfachtreffer, danach Krit-Chance und Leiste für den Helden',steps:[...ART_TPL.multi,{op:'fx',stat:'crit',v:12,n:2,to:'self',stack:{mode:'refresh',max:1}},{op:'gauge',v:10,to:'self'}]},
      {n:'Stoßtrupp',d:'Treffer auf den vordersten Gegner, der den Elementstatus erhält',steps:[{op:'dmg',k:.8,to:'foeFront',hits:{base:3,perEr:.4},gap:100,shake:5},{op:'status',k:'@el',n:2,to:'foeFront'}]}],
    heal:[{n:'Heilwelle',steps:ART_TPL.heal},
      {n:'Schutzsegen',d:'heilt etwas weniger, gibt dem Team dafür einen Treffer-Schild',steps:[{op:'heal',base:.14,per:.04,cleanse:1},{op:'status',k:'shld',n:2,to:'team',burst:'#a6ff8a'}]},
      {n:'Lebensband',d:'heilt das Team und den schwächsten Verbündeten zusätzlich stark',steps:[{op:'heal',base:.1,per:.03,revive:{minEr:4,hp:.2}},{op:'heal',base:.2,per:.04,to:'allyLow'}]},
      {n:'Strafendes Licht',d:'heilt und trifft das Ziel',steps:[{op:'heal',base:.15,per:.04,rein:2},{op:'dmg',k:1,to:'foeT'}]},
      {n:'Aufbruch',d:'heilt und lädt die Kunstleiste des Teams',steps:[{op:'heal',base:.16,per:.04,cleanse:1},{op:'gauge',v:15,to:'team'}]}],
    guard:[{n:'Bollwerk',steps:ART_TPL.guard},
      {n:'Gegenwehr',d:'Schild und Konter, dazu ein Schlag auf alle Gegner',steps:[{op:'shield',n:2},{op:'status',k:'kont',n:2,to:'team'},{op:'dmg',k:.7,to:'foeAll',nofx:1,gap:60}]},
      {n:'Felsenwall',d:'längerer Schild für das Team',steps:[{op:'shield',n:3},{op:'status',k:'shld',n:2,to:'team',burst:'#a6ff8a'},{op:'dmg',k:.8,to:'foeT'}]},
      {n:'Schildbruch',d:'Schild für das Team, bricht die Rüstung des Ziels',steps:[{op:'shield',n:2},{op:'status',k:'shld',n:2,to:'team',burst:'#a6ff8a'},{op:'dmg',k:1.2,to:'foeT'},{op:'status',k:'brk',n:2,to:'foeT'}]}],
    buff:[{n:'Kampfruf',steps:ART_TPL.buff},
      {n:'Kriegstrommel',d:'stärkt den Angriff und lädt die Leiste des Teams',steps:[{op:'tbuff',base:.2,per:.04,n:2},{op:'gauge',v:15,to:'team'},{op:'dmg',k:.8,to:'foeT'}]},
      {n:'Fokusruf',d:'stärkt Angriff und Krit-Chance des Teams',steps:[{op:'tbuff',base:.2,per:.04,n:2},{op:'fx',stat:'crit',v:15,n:2,to:'team',stack:{mode:'refresh',max:1}},{op:'dmg',k:.8,to:'foeT'}]},
      {n:'Blutrausch',d:'kostet eigene HP, gibt dafür einen viel stärkeren Angriffs-Buff',steps:[{op:'cost',v:.1},{op:'tbuff',base:.35,per:.06,n:2},{op:'dmg',k:1.1,to:'foeT'}]}]};
  Object.values(PAT).forEach(l=>l.forEach(p=>{p.steps.forEach(Object.freeze);Object.freeze(p)}));
  /* Alchemisten-Muster (Patch 4.2, Issue #7): nur über spec.pat erreichbar, nie über die Zufallswahl (mixId) – die Auswahl der übrigen Helden bleibt gleich. */
  const PATX={
    aoe:[{n:'Erdspalter',d:'wuchtiger Spaltschlag auf alle Gegner, jeder blutet',steps:[{op:'dmg',k:1.05,to:'foeAll',nofx:1,gap:90,shake:6},{op:'status',k:'blut',n:3,to:'foeAll'}]},{n:'Brandmischung',d:'Flächenschlag, die Mixtur belegt alle Gegner mit dem Elementstatus (Brand, Gift, Frost …)',steps:[{op:'dmg',k:1.05,to:'foeAll',nofx:1,gap:90},{op:'status',k:'@el',n:3,to:'foeAll'}]},{n:'Fluchwelle',d:'Flächenfluch: trifft alle Gegner und verflucht sie, Kraftbonus bei schon verfluchten Zielen',steps:[{op:'dmg',k:.95,to:'foeAll',nofx:1,gap:90},{op:'status',k:'fluch',n:3,to:'foeAll'}]}],
    single:[{n:'Schlächterhieb',d:'schwerer Axthieb auf ein Ziel, es blutet, angeschlagene Ziele werden hart getroffen',steps:[{op:'dmg',k:2.1,to:'foeT',shake:8},{op:'status',k:'blut',n:3,to:'foeT'}]},{n:'Ätzsäure',d:'Säureflasche auf das Ziel: bricht die Rüstung und vergiftet',steps:[{op:'dmg',k:1.9,to:'foeT'},{op:'status',k:'brk',n:3,to:'foeT',shake:6},{op:'status',k:'gift',n:3,to:'foeT'}]},{n:'Verderben',d:'konzentrierter Fluch auf ein Ziel, mit Elementstatus zusätzlich',steps:[{op:'dmg',k:1.9,to:'foeT'},{op:'status',k:'fluch',n:3,to:'foeT'},{op:'status',k:'@el',n:2,to:'foeT'}]}],
    heal:[{n:'Lebenselixier',d:'Heiltrank für das Team, reinigt Schwächungen und gibt Regeneration',steps:[{op:'heal',base:.13,per:.035,cleanse:1},{op:'status',k:'reg',n:3,to:'team',burst:'#8fffc0'}]}],
    /* Fluchweber (Patch 4.3): Flüche liegen auf den Gegnern; spätere Treffer nutzen das über Bonus-Bedingungen (foeSt:'fluch'). */
    multi:[{n:'Wirbelhieb',d:'mehrere schnelle Axthiebe auf schwache Gegner, jeder Treffer lässt bluten',steps:[{op:'dmg',k:.68,to:'foeLow',hits:{base:3,perEr:.4},gap:105,shake:5},{op:'status',k:'blut',n:2,to:'foeLow'}]},{n:'Fadenhagel',d:'mehrere Fadenstiche auf schwache Gegner, jeder Stich vergiftet',steps:[{op:'dmg',k:.7,to:'foeLow',hits:{base:3,perEr:.4},gap:110,shake:4},{op:'status',k:'gift',n:3,to:'foeLow'}]}],
    guard:[{n:'Puppenwacht',d:'die Begleiter-Puppe fängt Schaden ab, alle Gegner werden verflucht und leicht getroffen',steps:[{op:'shield',n:2},{op:'status',k:'shld',n:2,to:'team',burst:'#a6ff8a'},{op:'status',k:'kont',n:2,to:'team'},{op:'status',k:'fluch',n:3,to:'foeAll'},{op:'dmg',k:.6,to:'foeAll',nofx:1,gap:90}]}],
    buff:[{n:'Kriegsruf',d:'treibt das ganze Team an: mehr Angriff, mehr Krit, volle Wucht, danach ein blutiger Hieb',steps:[{op:'cost',v:.05},{op:'tbuff',base:.26,per:.05,n:2},{op:'fx',stat:'crit',v:12,n:2,to:'team',stack:{mode:'refresh',max:1}},{op:'gauge',v:8,to:'team'},{op:'dmg',k:.9,to:'foeT'},{op:'status',k:'blut',n:2,to:'foeT'}]},{n:'Katalysator',d:'stärkt Angriff und Verteidigung des Teams, lädt die Leiste und wirft eine Mixtur',steps:[{op:'tbuff',base:.2,per:.04,n:2},{op:'fx',stat:'def',v:15,n:2,to:'team',stack:{mode:'refresh',max:1}},{op:'gauge',v:10,to:'team'},{op:'dmg',k:.7,to:'foeT'}]}]};
  /* Hexenmeister (Patch 4.7): jedes Muster legt Fluch-Stapel (op:'curse'); die DoTs liefern die Helden selbst (extra/pas). */
  PATX.single.push({n:'Seelenfäule',d:'ein fauliger Fluch zersetzt das Ziel und legt zwei Fluch-Stapel',steps:[{op:'dmg',k:1.7,to:'foeT'},{op:'curse',n:2,to:'foeT'}]},
    {n:'Seelenernte',d:'die Laterne entzieht dem Ziel die Seele: weniger Schaden, dafür drei Fluch-Stapel',steps:[{op:'dmg',k:1.4,to:'foeT'},{op:'curse',n:3,to:'foeT'}]});
  PATX.multi.push({n:'Dornenfluch',d:'drei Dornenstiche auf schwache Gegner, jeder Stich legt einen Fluch-Stapel',steps:[{op:'dmg',k:.7,to:'foeLow',hits:{base:3,perEr:.4},gap:110,shake:4},{op:'curse',n:1,to:'foeLow'}]});
  PATX.aoe.push({n:'Strafbrand',d:'ein Flächenschlag verflucht alle Gegner mit einem Stapel',steps:[{op:'dmg',k:1.0,to:'foeAll',nofx:1,gap:90},{op:'curse',n:1,to:'foeAll'}]});
  /* 2er-Packs P1–P3 (Patch 4.57, §108): nur vorhandene Bausteine, eigene Muster je Held (nur über spec.pat erreichbar). */
  PATX.multi.push({n:'Pestkeim',d:'Seuchenstiche auf den Gegner mit den meisten HP, danach ein Fluch-Stapel, der einen laufenden Fluch auffrischt',steps:[{op:'dmg',k:.62,to:'foeHigh',hits:{base:3,perEr:.4},gap:110,shake:3},{op:'curse',n:1,to:'foeHigh'}]},
    {n:'Dornenkombo',d:'schnelle Dolchstiche vergiften den schwächsten Gegner, ein Dornenstoß beendet die Kombo',steps:[{op:'dmg',k:.55,to:'foeLow',hits:{base:3,perEr:.4},gap:95,shake:4},{op:'status',k:'gift',n:2,to:'foeLow'},{op:'dmg',k:.9,to:'foeLow',shake:7}]});
  PATX.aoe.push({n:'Druckwelle',d:'eine kontrollierte Druckwelle trifft alle Gegner, bricht die Rüstung und lähmt den vordersten',steps:[{op:'dmg',k:.8,to:'foeAll',nofx:1,gap:90,shake:7},{op:'status',k:'brk',n:2,to:'foeAll'},{op:'status',k:'lahm',n:1,to:'foeFront'}]});
  PATX.single.push({n:'Fokusschuss',d:'der Schütze sammelt sich (mehr Krit) und setzt einen einzigen, sehr starken Schuss',steps:[{op:'fx',stat:'crit',v:15,n:1,to:'self',stack:{mode:'refresh',max:1}},{op:'dmg',k:2.5,to:'foeT',shake:9}]},
    {n:'Frostbruch',d:'schwerer Nahkampfhieb, das Ziel erstarrt für zwei Runden; ein schon gefrorenes Ziel trifft er besonders hart',steps:[{op:'dmg',k:2.0,to:'foeT',shake:8},{op:'status',k:'frier',n:2,to:'foeT'}]});
  PATX.guard.push({n:'Zeitschleife',d:'Schild für das Team, der stärkste Gegner gerät in Zeitverzug, das Team gewinnt Leiste',steps:[{op:'shield',n:2},{op:'status',k:'shld',n:2,to:'team',burst:'#7ff5e0'},{op:'status',k:'verz',n:1,to:'foeHigh'},{op:'gauge',v:8,to:'team'}]});
  /* Abyss-Magier (Patch 4.44): Raumrisse (Status riss, kein Schaden über Zeit) werden geöffnet und mit dem Baustein pop aufgerissen (Zusatzschlag);
     Leerensog (Status sog) schwächt die Gegner, Rüstungsbruch kommt durch die Leere. Keine Flüche, keine DoTs: klar getrennt vom Hexenmeister. */
  PATX.single.push({n:'Leerenkollaps',d:'wuchtiger Schlag auf das Ziel; ein Raumriss darauf bricht auf, trifft nach und bricht die Rüstung',steps:[{op:'dmg',k:1.6,to:'foeT',shake:8},{op:'pop',st:'riss',k:1.0,to:'foeT',then:{k:'brk',n:2}}]});
  PATX.aoe.push({n:'Riss-Sturm',d:'Flächenschlag; vorhandene Raumrisse bersten, danach reißen neue auf allen Gegnern auf',steps:[{op:'dmg',k:.9,to:'foeAll',nofx:1,gap:90,shake:6},{op:'pop',st:'riss',k:.55,to:'foeAll'},{op:'status',k:'riss',n:2,to:'foeAll'}]},
    {n:'Leerenstrudel',d:'ein Strudel aus Leere zieht alle Gegner in den Sog (sie verursachen weniger Schaden), Raumrisse bersten dabei',steps:[{op:'dmg',k:.85,to:'foeAll',nofx:1,gap:90,shake:5},{op:'status',k:'sog',n:2,to:'foeAll'},{op:'pop',st:'riss',k:.5,to:'foeAll'}]});
  PATX.multi.push({n:'Splitterhagel',d:'Splitter gebrochenen Lichts treffen mehrmals den schwächsten Gegner und reißen dort einen Raumriss auf',steps:[{op:'dmg',k:.7,to:'foeLow',hits:{base:3,perEr:.4},gap:100,shake:4},{op:'status',k:'riss',n:2,to:'foeLow'}]});
  /* Turm-Einzelheld Nachtklinge Jin (Patch 4.59, §110): eigener Dolch-Stoß, die Beschwörungen (Kunst/Meister) liegen als Twists mit Bedingung kind im Roster-Eintrag. */
  PATX.multi.push({n:'Schattenruf',d:'Dolchstöße aus dem Schatten auf das Ziel, danach erscheint eine Schatten-Beschwörung (Kunst: Eisritter Igron, Meisterkunst: Schwarmfürst Vex)',steps:[{op:'dmg',k:.6,to:'foeT',hits:{base:2,perEr:.15},gap:90,shake:4}]});
  Object.values(PATX).forEach(l=>l.forEach(p=>{p.steps.forEach(Object.freeze);Object.freeze(p)}));
  const mixId=id=>{let v=(id|0)*2654435761>>>0;v^=v>>>15;v=Math.imul(v,2246822519)>>>0;v^=v>>>13;return v>>>0};
  function patOf(h){const t=h.art&&h.art.t,l=PAT[t],sp=specOf(h);if(!l)return null;if(sp&&sp.pat)return(PATX[t]&&PATX[t].find(p=>p.n===sp.pat))||l.find(p=>p.n===sp.pat)||l[0];if(sp&&sp.art)return null;return l[mixId(h.id)%l.length]}
  function stepsOf(h){const t=h.art&&h.art.t,sh=specOf(h),pt=sh&&sh.art&&!sh.pat?null:patOf(h),key=sh&&sh.art?(SHOW[h.id]?'#'+h.id:'@'+h.arch)+t:t+'/'+(pt?pt.n:'');let c=stepCache[key];
    if(!c){const base=ART_TPL[t]||NONE;c=stepCache[key]=sh&&sh.art&&sh.pat&&pt?Object.freeze({steps:pt.steps,bonus:Object.freeze([...(pt.bonus||NONE),...(sh.art.bonus||NONE)]),extra:sh.art.extra||NONE,pat:pt})
      :sh&&sh.art?Object.freeze({steps:base,bonus:sh.art.bonus||NONE,extra:sh.art.extra||NONE})
      :Object.freeze({steps:pt?pt.steps:base,bonus:pt&&pt.bonus?pt.bonus:NONE,extra:NONE,pat:pt})}return c}
  /* Zusatzkraft für Schlagbausteine: Summe aller erfüllten Bonus-Bedingungen */
  function bonusK(set,x){let k=0;for(const b of set.bonus)if(ok(b,x))k+=b.k;return k}
  /* Ultra-Bonus (Patch 4.3): optionales spec.ult={bonus:[...]} – gleiche Bedingungen wie bei Kunst-Boni; Helden ohne ult bekommen 0 (Verhalten unverändert). */
  const ultCap=k=>k>LIM.ultMax?LIM.ultMax:k<0?0:k;  /* Deckel: die Summe aller erfüllten Ultra-Bonus-Bedingungen bleibt bei höchstens +100 % */
  const ultCurse=h=>{const sp=specOf(h),u=sp&&sp.ult;return u&&u.curse|0};
  /* Daten-Hooks je Held (Patch 4.59, §110), alle optional; ohne Eintrag ändert sich nichts:
     ultExtra  Bausteine, die die Ultra nach Treffern und Heilung zusätzlich ausführt (spec.ult.extra)
     nameOf    eigener Name je Kunstart (spec.nm.art | ms | ult; Signatur und Legendäre Kunst nutzen art), sonst ''
     summonOf  Schlüssel der optischen Beschwörung je Kunstart (spec.sum, gleiche Zuordnung), sonst '' */
  const KIND_K=Object.freeze({art:'art',sig:'art',leg:'art',ms:'ms',ult:'ult'});
  const ultExtra=h=>{const sp=specOf(h),u=sp&&sp.ult;return(u&&u.extra)||NONE};
  const nameOf=(h,kind)=>{const sp=specOf(h),n=sp&&sp.nm;return(n&&n[KIND_K[kind]])||''};
  const summonOf=(h,kind)=>{const sp=specOf(h),n=sp&&sp.sum;return(n&&n[KIND_K[kind]])||''};   /* Stapel, die die Ultra zusätzlich auf jeden getroffenen Gegner legt (Hexenmeister) */
  /* Berserker (Patch 4.6, Issue #14): Lebensraub und Wut kommen als Daten (spec.ls, spec.wut). Helden ohne diese Felder: ls 0, wut-Faktor 1 (Verhalten unverändert). */
  const lsOf=h=>{const sp=specOf(h);if(!sp||!sp.ls)return 0;return Math.min(LIM.ls,sp.ls*(1+.05*Math.max(0,(h.er||h.r||1)-1)))};
  const wutOf=h=>{const sp=specOf(h);return(sp&&sp.wut)||null};
  const wutMul=h=>{const w=wutOf(h);return w?1+Math.min(LIM.wut.cap,w.dmg*(h.wut|0)):1};
  const wutAdd=h=>{const w=wutOf(h);if(!w)return 0;h.wut=Math.min(Math.min(LIM.wut.max,w.max),(h.wut|0)+1);return h.wut};
  const wutTempo=h=>{const w=wutOf(h);return w?w.tempo*(h.wut|0):0};
  function ultBonus(h,x){const sp=specOf(h),u=sp&&sp.ult;if(!u)return 0;let k=0;for(const b of u.bonus)if(ok(b,x))k+=b.k;return ultCap(k)}
  const passivesOf=h=>{const sp=specOf(h);return(sp&&sp.passive)||NONE};

  /* ── Wirkende Effekte auf Einheiten: feste Plätze (LIM.slots), Dauer, Stapelregeln ── */
  const newMods=()=>({atk:1,def:1,gm:1,dmg:1,taken:1,crit:0,aspd:0});
  const MKEY={atk:'atk',def:'def',gauge:'gm',dmg:'dmg',taken:'taken'};
  function refresh(u){const m=u.m||(u.m=newMods()),b=u.m0;m.atk=m.def=m.gm=1;m.crit=0;m.aspd=0;m.dmg=b?b.dmg:1;m.taken=b?b.taken:1;
    const fx=u.fx;if(fx)for(let i=0;i<fx.length;i++){const s=fx[i];if(s.stat==='crit')m.crit+=s.v/100;else if(s.stat==='aspd')m.aspd+=s.v/100;else if(MKEY[s.stat])m[MKEY[s.stat]]*=1+s.v/100}
    for(const k in LIM.mul){const r=LIM.mul[k];m[k]=Math.min(r[1],Math.max(r[0],m[k]))}m.crit=Math.min(LIM.crit[1],Math.max(LIM.crit[0],m.crit));m.aspd=Math.min(LIM.aspd.max,Math.max(0,m.aspd))}
  /* Nachschläge aus dem Angriffstempo (§110): je volle +100 % einer, höchstens LIM.aspd.hits. Ohne Angriffstempo 0 (kein Zufall, keine Änderung für andere Helden). */
  const aspdHits=u=>{const m=u&&u.m;if(!m||!(m.aspd>0))return 0;const n=Math.floor(m.aspd+1e-9);return n<0?0:n>LIM.aspd.hits?LIM.aspd.hits:n};
  const DEF_STACK={mode:'refresh',max:1};
  /* e = {stat, v (%), n (Dauer), stack:{mode:'refresh'|'replace'|'add', max}, id?}; src = Name der Quelle (verhindert Doppel von verschiedenen Quellen nicht) */
  function addFx(u,e,src){const fx=u.fx||(u.fx=[]),id=e.id||e.stat+'|'+(src||''),st=e.stack||DEF_STACK;let s=null;
    for(let i=0;i<fx.length;i++)if(fx[i].id===id){s=fx[i];break}
    if(s){if(st.mode==='add'){s.stacks=Math.min(st.max||1,LIM.stackMax,s.stacks+1);s.v=e.v*s.stacks;s.left=e.n}
      else if(st.mode==='replace'){s.v=e.v;s.stacks=1;s.left=e.n}
      else{if(Math.abs(e.v)>Math.abs(s.v))s.v=e.v;s.left=Math.max(s.left,e.n)}}
    else{s={id,stat:e.stat,v:e.v,stacks:1,left:e.n,src:src||''};
      if(fx.length<LIM.slots)fx.push(s);else{let j=0;for(let i=1;i<fx.length;i++)if(fx[i].left<fx[j].left)j=i;fx[j]=s}}
    refresh(u);return s}
  /* Zeit vergehen lassen: amount = 1 Runde (Rundenkampf) oder dt in Sekunden (Echtzeit). Liefert true, wenn etwas auslief. */
  function tickFx(u,amount){const fx=u.fx;if(!fx||!fx.length)return false;let ch=false;
    for(let i=fx.length-1;i>=0;i--){fx[i].left-=amount;if(fx[i].left<=0){fx[i]=fx[fx.length-1];fx.pop();ch=true}}if(ch)refresh(u);return ch}
  const clearFx=u=>{if(u.fx&&u.fx.length){u.fx.length=0;refresh(u)}};
  /* Kurzanzeige für die Heldenkarte: ▲ATK ▼RÜST … */
  const FXI={atk:'▲ANG',def:'▲VER',crit:'▲KRT',gauge:'▲KUN',dmg:'▲SCH',taken:'▼SCH',aspd:'▲TMP'};
  const iconsOf=u=>{const fx=u.fx;if(!fx||!fx.length)return'';let s='';for(const e of fx)s+=' '+(e.stat==='taken'&&e.v>0?'▲SCH':e.stat!=='taken'&&e.v<0?FXI[e.stat].replace('▲','▼'):FXI[e.stat])+(e.stacks>1?'×'+e.stacks:'');return s};

  /* ── Echtzeit-Grundlage: feste Schrittweite, unabhängig von der Bildrate; Pause; Abklingzeit und Energie; Auto/Manuell ── */
  const CLK={STEP:1/30,MAXDT:.25,ROUND:3};    // ROUND: eine Spielrunde entspricht 3 Sekunden Echtzeit (für Dauer-Umrechnung)
  const clock=()=>({acc:0,t:0,paused:false});
  function advance(c,dt,fn){if(c.paused)return 0;c.acc+=Math.min(dt,CLK.MAXDT);let n=0;while(c.acc>=CLK.STEP-1e-9){c.acc-=CLK.STEP;c.t+=CLK.STEP;n++;fn(CLK.STEP)}return n}
  const rtState=(cd,cost,rate)=>({cd:0,cdMax:cd,en:0,cost,rate});
  function rtTick(r,dt){if(r.cd>0)r.cd=Math.max(0,r.cd-dt);r.en=Math.min(r.cost,r.en+r.rate*dt)}
  const canCast=u=>!u.dead&&!!u.rt&&u.rt.cd<=0&&u.rt.en>=u.rt.cost;
  function cast(u){if(!canCast(u))return false;u.rt.cd=u.rt.cdMax;u.rt.en-=u.rt.cost;return true}
  /* Auto-Auslöser: wählt den ersten bereiten Helden (prefer 'lowHp': den mit den wenigsten HP) */
  function autoPick(units,prefer){let b=null;for(const u of units)if(canCast(u)&&(!b||(prefer==='lowHp'&&u.hp/u.mhp<b.hp/b.mhp)))b=u;return b}
  const toSec=n=>n*CLK.ROUND;

  /* ── Beschreibungen (für Detailseite und Lexikon) ── */
  const who=f=>!f?'alle Helden':[f.el&&`${ELEM[f.el].n}-Helden`,f.w&&`${(WK[f.w]||{n:f.w}).n}-Träger`,f.art&&`Helden mit ${ARTN[f.art]}`,f.role&&ROLE_N[f.role],f.cat==='sonder'&&'Sonder-Helden',f.cat==='turm'&&'Turm-Helden'].filter(Boolean).join(' und ');
  const CTX={hpLt:v=>`wenn der Held unter ${pc(v)} % HP hat`,hpGt:v=>`wenn der Held über ${pc(v)} % HP hat`,tHpLt:v=>`wenn das Ziel unter ${pc(v)} % HP hat`,tHpGt:v=>`wenn das Ziel über ${pc(v)} % HP hat`,
    foeAnySt:v=>v?'wenn das Ziel einen Statuseffekt hat':'wenn das Ziel keinen Statuseffekt hat',foeSt:k=>`wenn das Ziel ${STN[k]||k}`,cursedN:c=>`bei mindestens ${c.gte} Fluch-Stapeln auf dem Ziel`,selfSt:k=>`wenn der Held ${STN[k]||k}`,el:v=>`gegen ${ELEM[v].n}-Ziele`,weak:v=>v?'bei Elementvorteil':'ohne Elementvorteil',boss:v=>v?'gegen Bosse':'gegen Nicht-Bosse',
    w:v=>`mit ${(WK[v]||{n:v}).n}`,art:v=>`mit ${ARTN[v]}`,role:v=>ROLE_N[v],foesN:c=>`bei ${c.gte!=null?'mindestens '+c.gte:'höchstens '+c.lte} Gegnern`,turn:c=>`ab Runde ${c.gte}`,
    chain:c=>`ab Kette ${c.gte}`,er:c=>`ab ${c.gte}★`,allyLow:v=>`wenn ein Verbündeter unter ${pc(v)} % HP hat`,teamN:c=>`wenn mindestens ${c.gte||1} ${who({el:c.el,w:c.w,art:c.art,role:c.role}).replace('alle Helden','Helden')} im Team sind`,
    kind:v=>{const l=typeof v==='string'?[v]:v||[];return l.length===1&&l[0]==='ms'?'bei der Meisterkunst':l.length===1&&l[0]==='ult'?'bei der Ultra':'bei Kunst, Signatur und Legendärer Kunst'}};
  const ifText=b=>b.if?Object.keys(b.if).map(k=>CTX[k]?CTX[k](b.if[k]):'').filter(Boolean).join(', '):'';
  const TGN={self:'den Helden',team:'das Team',foeAll:'alle Gegner',foeT:'das Ziel',foeRand:'zufällige Gegner',allyLow:'den schwächsten Verbündeten',foeFront:'den vordersten Gegner',foeBack:'den hintersten Gegner',foeFlank:'die äußeren Gegner',foeAdj:'die Nachbarn des Ziels',foeLow:'den schwächsten Gegner',foeHigh:'den stärksten Gegner',foeChain:'das Ziel, dann springend'};
  const sign=v=>(v>=0?'+':'')+v;
  const STK={brk:'Rüstungsbruch',verz:'Zeitriss',aeth:'Aetherbruch',riss:'Raumriss',sog:'Leerensog',stun:'Betäubung',reg:'Regeneration',shld:'Schildstatus',kont:'Konter',wall:'Bollwerk',rein:'Läuterung'};   /* lesbare Namen für Status ohne eigenen Zweig */
  function descAura(b){const f=b.sc?` (+${pc(b.sc.per)} % je Stufe ab ${b.sc.from}★, höchstens ×${b.sc.max})`:'',c=ifText(b);
    return `${STATN[b.stat]} ${sign(b.v)} % für ${who(b.to)}${c?', '+c:''}${f}`}
  function descStep(s){const c=ifText(s),tg=TGN[typeof s.to==='string'?s.to:'team']||'das Team';let d;
    if(s.op==='fx')d=`${STATN[s.stat]} ${sign(s.v)} % für ${s.n} Runden (${tg}${s.stack&&s.stack.mode==='add'?', stapelt bis ×'+Math.min(s.stack.max||1,LIM.stackMax):''})`;
    else if(s.op==='status')d=`${s.k==='@el'?'den Elementstatus des Helden':s.k==='brand'?'Brand':s.k==='frier'?'Einfrieren':s.k==='seuche'?'Seuche':s.k==='blut'?'Blutung':s.k==='lahm'?'Lähmung':s.k==='gift'?'Gift':s.k==='fluch'?'Fluch':STK[s.k]||s.k} für ${s.n} Runden auf ${tg}`;
    else if(s.op==='pop')d=`reißt den ${STK[s.st]||s.st} auf ${tg} auf: Zusatzschlag ×${(s.k).toFixed(2).replace('.',',')} (wächst mit der Kunstkraft)${s.then?`, danach ${STK[s.then.k]||s.then.k} für ${s.then.n} Runden`:''}`;
    else if(s.op==='curse')d=`${s.n} Fluch-Stapel für ${s.d||POW.curse.dur} Runden auf ${tg} (Gift, Brand und Seuche wirken dort +${pc(POW.curse.per)} % je Stapel, höchstens ${POW.curse.cap} Stapel)`;
    else if(s.op==='heal')d=`heilt ${tg} um ${pc(s.base)} %`;else if(s.op==='gauge')d=`Kunstladung ${sign(s.v)} für ${tg}`;else if(s.op==='cleanse')d=`entfernt Statuseffekte von ${tg}`;
    else if(s.op==='dmg')d=`Schaden ×${(s.k).toFixed(2).replace('.',',')} auf ${tg}${s.hits?` (${s.hits.base}+ Treffer)`:''}${s.chain?` (bis ${s.chain.n} Sprünge, je −${pc(1-s.chain.fall)} %)`:''}`;
    else if(s.op==='cost')d=`kostet ${pc(s.v)} % der eigenen HP`;else if(s.op==='shield')d=`Schild für das Team (${s.n} Runden)`;
    else if(s.op==='tbuff')d=`Angriff des Teams +${pc(s.base)} % (${s.n} Runden)`;else d=s.op;
    return d+(c?', '+c:'')}
  const descBonus=(b,t)=>`+${pc(b.k)} % ${t==='heal'?'Heilung':'Kraft'} ${ifText(b)}`;
  /* Strukturierte Zeilen für die Heldenseite: eine Zeile je Baustein (alle Helden, auch mit altem Anführer) */
  const CHIP={atk:['ANG','atk'],hp:['HP','hp'],def:['VER','def'],gauge:['LAD','gauge'],crit:['KRT','crit'],dmg:['SCH','dmg'],taken:['RED','taken'],start:['STA','gauge'],regen:['REG','hp'],eva:['AUS','crit'],aspd:['TMP','gauge']};
  const scShort=b=>b.sc?`+${pc(b.sc.per)} % je Stufe ab ${b.sc.from}★ (max. ×${b.sc.max})`:'';
  /* Zeilen für Menüs: zuerst was das ganze Team bekommt (grp 'team'), danach die gezielten Förderungen (grp 'boost') mit Gesamtwert für die geförderten Helden. */
  function leadRows(h){const out=[],bl=leadOf(h),team={};
    for(const b of bl)if(b.t==='aura'&&!b.to&&!b.if)team[b.stat]=(team[b.stat]||0)+b.v;
    for(const b of bl){if(b.t!=='aura')continue;const c=CHIP[b.stat]||['?','atk'],boost=!!b.to,tot=boost&&team[b.stat]&&!b.if?team[b.stat]+b.v:0;
      out.push({chip:c[0],cls:c[1],grp:boost?'boost':'team',val:`${sign(b.v)} %`,who:boost?`zusätzlich für ${who(b.to)}`:'für das ganze Team',cond:ifText(b),
        sc:[tot?`gesamt ${sign(tot)} % für diese Helden`:'',scShort(b)].filter(Boolean).join(' · '),extra:boost||!!b.if})}
    return out.sort((a,b)=>(a.grp==='boost')-(b.grp==='boost'))}
  /* Langtext (Lexikon, Aufstellung) und Kurzzeile (Kampfvorschau) aus denselben Bausteinen */
  function leadText(h){const bl=leadOf(h).filter(b=>b.t==='aura');if(!bl.length)return'Keine Anführer-Fähigkeit';
    return bl.map(b=>{const c=ifText(b);return b.to?`${STATN[b.stat]} ${sign(b.v)} % zusätzlich für ${who(b.to)}${c?', '+c:''}`:`${STATN[b.stat]} ${sign(b.v)} % für das ganze Team${c?', '+c:''}`}).join(' · ')}
  function leadShort(h){const bl=leadOf(h).filter(b=>b.t==='aura');if(!bl.length)return'';const p=[],t=bl.filter(b=>!b.to);
    if(t.length)p.push('Team '+t.map(b=>`${STATN[b.stat]} ${sign(b.v)} %`).join(', '));for(const b of bl)if(b.to)p.push(`${who(b.to)} ${sign(b.v)} % ${STATN[b.stat]} mehr`);return p.join(' · ')}
  function artRows(h){const sp=specOf(h),sh=sp&&sp.art,out=[];
    {const pt=patOf(h);if(pt&&(pt.d||sp&&sp.pat)){out.push({chip:'MUSTER',cls:'twist',val:pt.n,who:pt.d||'Grundmuster der Kunstart',cond:'',sc:''});for(const t of pt.steps)out.push({chip:t.op==='dmg'?'SCH':t.op==='heal'?'HEIL':t.op==='cost'?'RISIKO':t.op==='status'?'STAT':t.op==='curse'?'FLUCH':t.op==='pop'?'RISS':t.op==='gauge'?'LAD':t.op==='fx'?(CHIP[t.stat]||['FX'])[0]:'SCHUTZ',cls:t.op==='dmg'||t.op==='pop'?'dmg':'twist',val:'',who:descStep(t),cond:'',sc:''});
      for(const b of pt.bonus||NONE)out.push({chip:'KRAFT',cls:'bonus',val:'+'+pc(b.k)+' %',who:'',cond:ifText(b),sc:''})}if(!sh)return out}
    for(const b of sh.bonus)out.push({chip:h.art.t==='heal'?'HEIL':'KRAFT',cls:'bonus',val:'+'+pc(b.k)+' %',who:'',cond:ifText(b),sc:''});
    for(const t of sh.extra)out.push({chip:t.op==='fx'?(CHIP[t.stat]||['FX'])[0]:t.op==='status'?'STAT':t.op==='curse'?'FLUCH':t.op==='pop'?'RISS':t.op==='heal'?'HEIL':t.op==='gauge'?'LAD':'TWIST',cls:t.op==='fx'?(CHIP[t.stat]||['','atk'])[1]:'twist',val:'',who:descStep({...t,if:undefined}),cond:ifText(t),sc:''});
    for(const t of passivesOf(h))out.push({chip:'RUNDE',cls:'twist',val:'',who:descStep({...t,if:undefined}),cond:'jede Runde',sc:''});
    {const w=wutOf(h);if(w)out.push({chip:'WUT',cls:'dmg',val:'+'+pc(w.dmg)+' % je Stufe',who:`wächst mit jedem eigenen Angriff und jedem erlittenen Treffer (bis ${w.max}), dazu +${w.tempo} Kunstladung je Stufe und Runde`,cond:'im ganzen Kampf',sc:''});const l=lsOf(h);if(l)out.push({chip:'LEBENSRAUB',cls:'hp',val:pc(l)+' %',who:'des verursachten Schadens kommen als Leben zurück',cond:'bei jedem Treffer',sc:''})}return out}
  const leadExtra=h=>((specOf(h)||{}).lead||[]).map(descAura);
  const artExtra=h=>{const sp=specOf(h),s=sp&&sp.art;return s?[...s.bonus.map(b=>descBonus(b,h.art.t)),...s.extra.map(descStep)]:[]};
  const passiveExtra=h=>passivesOf(h).map(s=>`Rundenende: ${descStep(s)}`);

  /* ── Beispiel-Fähigkeiten (11 Helden, alle Elemente, Waffen und Kunstarten) ──
     Zuordnung: die sechs Event-Helden (Glut bis Schatten) und je der erste 5★-Held der fünf neuen Elemente.
     Alles ist Daten: neue Fähigkeiten ergänzen, nicht Code. */
  /* Anführer-Pool (ab Patch 0.21): jeder Held mit Anführer-Fähigkeit bekommt fest einen zusätzlichen Baustein aus diesem Pool (aus seiner Nummer).
     Platzhalter: '@el' eigenes Element, '@el2' Bund-Element (das nächste in der Elementliste), '@w' eigene Waffe, '@role' eigene Rolle, '@art' eigene Kunstart.
     v ist der Wert für einen 5★-Anführer; er wird mit der Grundstufe gerechnet (lvScale) und skaliert mit der Stufe wie alle Auren. Nur statische Bedingungen (LEAD.static). */
  const LPOOL=[
    {n:'Klingenbund',stat:'crit',v:8,to:{w:'@w'}},{n:'Flinker Schritt',stat:'gauge',v:15,to:{role:'spd'}},{n:'Eiserne Reihe',stat:'def',v:15,to:{role:'tank'}},
    {n:'Sippenkraft',stat:'hp',v:14,if:{teamN:{el:'@el',gte:3}}},{n:'Weite Künste',stat:'dmg',v:10,to:{art:'aoe'}},{n:'Ein Schlag',stat:'dmg',v:12,to:{art:'single'}},
    {n:'Schutzgeist',stat:'taken',v:-8,to:{role:'sup'}},{n:'Morgenruf',stat:'start',v:20},{n:'Quellherz',stat:'regen',v:3},{n:'Schattenschritt',stat:'eva',v:8,to:{role:'spd'}},
    {n:'Elementbund',stat:'atk',v:12,to:{el:'@el2'}},{n:'Funkenflug',stat:'gauge',v:10,to:{el:'@el2'}},{n:'Kriegsrat',stat:'atk',v:10,to:{role:'atk'}},
    {n:'Gleichklang',stat:'crit',v:6,if:{teamN:{el:'@el',gte:2}}},{n:'Wachsamkeit',stat:'eva',v:5},{n:'Heilerbund',stat:'start',v:30,to:{art:'heal'}},
    {n:'Steinhaut',stat:'regen',v:3,to:{role:'tank'}},{n:'Waffenbrüder',stat:'atk',v:10,if:{teamN:{w:'@w',gte:2}}},{n:'Künstlerstolz',stat:'dmg',v:10,to:{art:'@art'}},
    {n:'Hagelruf',stat:'crit',v:8,to:{art:'multi'}},{n:'Schildwall',stat:'def',v:12,to:{art:'guard'}},{n:'Allrounder',stat:'hp',v:12,to:{role:'bal'}},
    {n:'Zwillingselement',stat:'taken',v:-6,to:{el:'@el2'}},{n:'Erfahrung',stat:'dmg',v:8,if:{er:{gte:8}}}];
  Object.values(LPOOL).forEach(Object.freeze);
  let POOL_ON=true;   /* nur für Prüfungen der alten Anführer-Werte: setPool(false) */
  function poolLead(h){if(!POOL_ON||!h.lead||!ELEM[h.el])return NONE;const p=LPOOL[mixId(h.id*7+3)%LPOOL.length],els=Object.keys(ELEM),el2=els[(els.indexOf(h.el)+1)%els.length];
    const sub=o=>{if(!o)return null;const r={};for(const k in o){const v=o[k];r[k]=v==='@el'?h.el:v==='@el2'?el2:v==='@w'?h.w:v==='@role'?h.role:v==='@art'?(h.art&&h.art.t):v&&typeof v==='object'?sub(v):v}return r};
    const lvScale=Math.max(.5,Math.min(1.6,.5+.1*(h.r|0))),v=Math.round(p.v*lvScale);if(!v)return NONE;
    const b={t:'aura',stat:p.stat,v,to:sub(p.to),name:p.n,grp:p.to?'boost':'team',sc:{from:h.r|0,per:LEAD.evPer,max:LEAD.evMax},pool:1};if(p.if)b.if=sub(p.if);return[Object.freeze(b)]}
  const SC={from:5,per:.04,max:1.6};
  const SHOWCASE={
    glut:   {name:'Phönixglut',  lead:[{t:'aura',stat:'atk',v:18,to:{el:'glut'},sc:SC},{t:'aura',stat:'atk',v:12,to:{w:'schwert'},if:{teamN:{el:'glut',gte:2}}}],
             art:{bonus:[{if:{foeSt:'brand'},k:.4},{if:{hpLt:.5},k:.3}],extra:[{op:'status',k:'brand',n:2,to:'foeT',if:{weak:true}}]}},
    flut:   {name:'Gezeitenwacht',lead:[{t:'aura',stat:'def',v:20,to:{role:'sup'}},{t:'aura',stat:'hp',v:15,if:{teamN:{el:'flut',gte:3}}}],
             art:{bonus:[{if:{allyLow:.4},k:.15}],extra:[{op:'fx',stat:'def',v:15,n:2,to:'team',stack:{mode:'refresh',max:1}}]}},
    hain:   {name:'Waldpakt',    lead:[{t:'aura',stat:'crit',v:8,to:{w:'bogen'}},{t:'aura',stat:'gauge',v:12,to:{el:'hain'}}],
             art:{bonus:[{if:{boss:true},k:.3}],extra:[{op:'heal',base:.08,to:'allyLow',if:{allyLow:.5}}]}},
    sturm:  {name:'Donnerschritt',lead:[{t:'aura',stat:'gauge',v:20,to:{art:'single'}},{t:'aura',stat:'atk',v:10,sc:SC}],
             art:{bonus:[{if:{chain:{gte:6}},k:.5}],extra:[{op:'gauge',v:25,to:'self',if:{chain:{gte:4}}}]}},
    licht:  {name:'Sonnenschwur',lead:[{t:'aura',stat:'def',v:15},{t:'aura',stat:'taken',v:-8,to:{el:'licht'}}],
             art:{bonus:[],extra:[{op:'fx',stat:'taken',v:-15,n:2,to:'team',stack:{mode:'replace'}}]}},
    schatten:{name:'Mondpakt',   lead:[{t:'aura',stat:'crit',v:10,to:{el:'schatten'}},{t:'aura',stat:'dmg',v:10,to:{art:'multi'}}],
             art:{bonus:[{if:{tHpLt:.4},k:.6}],extra:[{op:'fx',stat:'crit',v:15,n:2,to:'self',stack:{mode:'add',max:3}}]}},
    frost:  {name:'Eiswall',     lead:[{t:'aura',stat:'def',v:20,to:{el:'frost'}},{t:'aura',stat:'taken',v:-10,if:{teamN:{el:'frost',gte:2}}}],
             art:{bonus:[],extra:[{op:'status',k:'frier',n:1,to:'foeT',if:{foesN:{lte:2}}}]}},
    erde:   {name:'Felsenherz',  lead:[{t:'aura',stat:'hp',v:25,to:{el:'erde'}},{t:'aura',stat:'def',v:10}],
             art:{bonus:[],extra:[{op:'fx',stat:'def',v:20,n:3,to:'team',stack:{mode:'add',max:2}}]}},
    zeit:   {name:'Zeitfluss',   lead:[{t:'aura',stat:'gauge',v:25,to:{el:'zeit'}},{t:'aura',stat:'crit',v:5}],
             art:{bonus:[],extra:[{op:'gauge',v:20,to:'team'}]},passive:[{op:'gauge',v:8,to:'self'}]},
    aether: {name:'Sternenband', lead:[{t:'aura',stat:'atk',v:15,to:{art:'aoe'}},{t:'aura',stat:'gauge',v:10}],
             art:{bonus:[{if:{er:{gte:7}},k:.5}],extra:[]}},
    seuche: {name:'Fäulnispakt', lead:[{t:'aura',stat:'dmg',v:15},{t:'aura',stat:'hp',v:10,to:{el:'seuche'}}],
             art:{bonus:[],extra:[{op:'status',k:'seuche',n:3,to:'foeAll',if:{foesN:{gte:3}}}]}}};

  /* ── Archetypen der Sonder-Kategorie (sonder.js): jede Gruppe hat dieselben Bausteine, die Stärke wächst mit der Stufe.
     Muster: Anführer = Team-/Waffen-/Elementbonus mit Bedingung; Kunst = Twist mit Bedingung; '@el' = Statuseffekt des eigenen Elements. ── */
  const SCA={from:3,per:.05,max:1.7};
  Object.assign(ARCH,{
    wachter:   {lead:[{t:'aura',stat:'taken',v:-6,sc:SCA,if:{teamN:{art:'guard',gte:1}}},{t:'aura',stat:'def',v:10,to:{role:'tank'},sc:SCA}],
                art:{bonus:[{if:{hpLt:.5},k:.35}],extra:[{op:'fx',stat:'def',v:15,n:2,to:'self',stack:{mode:'add',max:2}},{op:'status',k:'@el',n:2,to:'foeT',if:{weak:true}}]}},
    schirmherr:{lead:[{t:'aura',stat:'hp',v:10,sc:SCA},{t:'aura',stat:'taken',v:-8,to:{role:'sup'},sc:SCA}],
                art:{bonus:[{if:{allyLow:.4},k:.3}],extra:[{op:'fx',stat:'taken',v:-12,n:2,to:'team',stack:{mode:'replace'}},{op:'heal',base:.06,to:'allyLow',if:{allyLow:.5}}]}},
    klang:     {lead:[{t:'aura',stat:'gauge',v:12,sc:SCA},{t:'aura',stat:'atk',v:8,to:{role:'bal'},if:{teamN:{w:'orgel',gte:2}},sc:SCA}],
                art:{bonus:[],extra:[{op:'gauge',v:15,to:'team'},{op:'fx',stat:'crit',v:8,n:2,to:'team',stack:{mode:'refresh',max:1}}]},passive:[{op:'gauge',v:6,to:'self'}]},
    angler:    {lead:[{t:'aura',stat:'crit',v:8,sc:SCA},{t:'aura',stat:'dmg',v:10,to:{art:'single'},sc:SCA}],
                art:{bonus:[{if:{tHpLt:.35},k:.6},{if:{foeAnySt:true},k:.25}],extra:[{op:'status',k:'@el',n:2,to:'foeT',if:{foeAnySt:false}}]}},
    glockner:  {lead:[{t:'aura',stat:'hp',v:12,to:{role:'sup'},sc:SCA},{t:'aura',stat:'def',v:8,sc:SCA}],
                art:{bonus:[{if:{allyLow:.4},k:.2}],extra:[{op:'fx',stat:'atk',v:10,n:2,to:'team',stack:{mode:'refresh',max:1}},{op:'gauge',v:10,to:'allyLow'}]}},
    brecher:   {lead:[{t:'aura',stat:'crit',v:6,sc:SCA},{t:'aura',stat:'dmg',v:12,to:{w:'schluessel'},sc:SCA}],
                art:{bonus:[{if:{boss:true},k:.4},{if:{foeAnySt:true},k:.25}],extra:[{op:'status',k:'brk',n:2,to:'foeT'}]}}});
  function install(H){const ev={};for(const h of H)if(h.ex)ev[h.el]=h;
    for(const el in SHOWCASE){const h=ev[el]||H.find(x=>x.el===el&&x.r===5&&!x.ex);if(h){SHOW[h.id]=SHOWCASE[el];leadCache[h.id]=undefined}}
    for(const k in stepCache)delete stepCache[k]}
  const showIds=()=>Object.keys(SHOW).map(Number);
  /* Roster (roster.js, ab 0.22): eine Spezifikation je Held-id. Ersetzt alle bisherigen Zuordnungen (SHOWCASE gehörte alten ids). */
  function setSpecs(list){for(const k in SHOW)delete SHOW[k];leadCache.length=0;for(const k in stepCache)delete stepCache[k];list.forEach((sp,id)=>{if(sp)SHOW[id]=sp})}

  const setPool=on=>{POOL_ON=!!on;leadCache.length=0};
  return{SKILL,skMul,curseMul,curseOf,curseN,popMul,sogCut,PAT,patOf,LPOOL,poolLead,setPool,LIM,POW,pwr,dotMul,markBonus,shieldCut,shieldHits,healCalc,reviveFrac,ultHeal,ultBonus,ultCap,ultCurse,ultExtra,nameOf,summonOf,aspdHits,lsOf,wutOf,wutMul,wutAdd,wutTempo,buffPow,stateDmg,lowHeal,durBonus,LEAD,leaderId,leadText,leadShort,CONDS,TG,ART_TPL,SHOWCASE,CLK,STATN,ok,match,targets,leadOf,scaleOf,bake,applyAura,stepsOf,bonusK,passivesOf,
    newMods,refresh,addFx,tickFx,clearFx,iconsOf,clock,advance,rtState,rtTick,canCast,cast,autoPick,toSec,
    descAura,descStep,descBonus,leadRows,artRows,leadExtra,artExtra,passiveExtra,install,setSpecs,showIds,isShow:h=>!!specOf(h),isArch:h=>!!(h&&h.arch&&ARCH[h.arch]),ARCH}})();
if(typeof HEROES!=='undefined')ABIL.install(HEROES);
