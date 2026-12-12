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
  const LIM={slots:6,stackMax:3,mul:{atk:[.5,2],def:[.5,2],gm:[.5,2],dmg:[.5,1.8],taken:[.5,1.5]},crit:[-.2,.5]};
  /* Anführer-Regel (ab Patch 0.7), alle Zahlen an einer Stelle:
     teamShare  Anteil des früheren Element-Bonus, den jetzt das ganze Team bekommt (der Rest ist die Element-Förderung; wer das Element hat, bekommt wie vorher den vollen Wert)
     evPer/evMax  Skalierung mit der Entwicklungsstufe des Anführers: +5 % je Stufe über seiner Grundstufe, höchstens ×1.5
     cap        Obergrenze der Summe je Wert (Anteile): nichts schaukelt sich unbegrenzt hoch
     static     Bedingungen, die für Auren Sinn haben (Aura wird einmal bei Kampfbeginn berechnet, ohne HP und Ziel) */
  const LEAD={teamShare:.5,evPer:.05,evMax:1.5,cap:{atk:.8,hp:.8,def:.8,gauge:.8,crit:.4,dmg:.6,taken:-.5},keys:['atk','hp','def','gauge','crit','dmg','taken'],static:['teamN','er']};
  const LI={};LEAD.keys.forEach((k,i)=>LI[k]=i);const LSUM=new Float64Array(LEAD.keys.length);   // wiederverwendet: keine Zuteilung pro Aufruf
  /* Wirkungsstärke der Künste (ab Patch 0.8): Schaden wächst über die Werte mit der Stufe, Debuffs, Schilde und Heilung hatten feste Stärken.
     pwr = Kunstkraft des Wirkenden aus Stufe und Skill-Level (wie bisher art.p: +18 % je Stufe, +6 % je Skill-Level).
     Bis zur Referenz ref (5★, Skill-Level 1) bleibt alles wie vorher; darüber wachsen die Effekte mit dem Überschuss, jeweils mit Deckel.
       dot    Gift/Brand/Seuche: Schaden je Runde als Vielfaches            mark  Rüstungsbruch/Aetherbruch: Zusatzschaden (base) wächst, Deckel cap
       shield globale Minderung (cut) und Treffer, die ein Schildstatus abfängt   heal  Überschuss über 100 % der Max-HP wird zu Regeneration; Wiederbelebung und Ultra-Heilung wachsen
       buffCap Obergrenze des Angriffs-Buffs (vorher unbegrenzt, bis +146 %) */
  const POW={tier:.18,lvl:.06,ref:1.72,
    dot:{w:.5,max:2.2},mark:{brk:{base:.3,cap:.75},aeth:{base:.2,cap:.5},w:.6},
    shield:{cut:.5,cutW:.07,cutMax:.75,hits:{step:1.2,max:3}},
    heal:{regen:{rounds:2,w:.5,max:.15},revive:{w:.25,max:.6},ult:{base:.3,w:.06,max:.6}},
    buffCap:1.5,
    /* Synergie- und Zustands-Boni, ebenfalls erst über der Referenz:
       debuff  Schaden je Schwächung auf dem Ziel   low  Notfall-Heilung für Ziele unter thr der Max-HP   dur  eigenes Element-Status hält eine Runde länger ab need Überschuss */
    syn:{debuff:{per:.05,cap:.3},low:{thr:.3,w:.1,cap:.25},dur:{need:1.5,n:1}}};
  const pwr=(er,kl)=>(1+POW.tier*((er||1)-1))*(1+POW.lvl*((kl||1)-1));
  const over=pw=>pw>POW.ref?pw-POW.ref:0;
  const dotMul=pw=>Math.min(POW.dot.max,1+POW.dot.w*over(pw));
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
  const STATN={atk:'Angriff',hp:'Max. HP',def:'Verteidigung',gauge:'Kunstladung',crit:'Krit-Chance',dmg:'Schaden',taken:'erlittener Schaden'};
  const ARTN={aoe:'Flächenkunst',single:'Einzelkunst',multi:'Mehrfachkunst',heal:'Heilkunst',guard:'Schutzkunst',buff:'Stärkungskunst'};
  const STN={brand:'brennt',gift:'vergiftet ist',lahm:'gelähmt ist',fluch:'verflucht ist',frier:'eingefroren ist',brk:'gebrochene Rüstung hat',verz:'im Zeitriss steckt',aeth:'Aetherbruch trägt',seuche:'verseucht ist',stun:'betäubt ist'};
  const ROLE_N={atk:'Angreifer',bal:'Allrounder',sup:'Unterstützer',spd:'Flinklinge',tank:'Beschützer'};
  const pc=v=>Math.round(v*100);

  /* ── Auswahl und Bedingungen (Tabellen statt if-Ketten) ── */
  const cmp=(n,c)=>(c.gte==null||n>=c.gte)&&(c.lte==null||n<=c.lte)&&(c.eq==null||n===c.eq);
  const match=(u,f)=>!f||((!f.el||u.el===f.el)&&(!f.w||u.w===f.w)&&(!f.art||(u.art&&u.art.t===f.art))&&(!f.role||u.role===f.role)&&(!f.cat||u.cat===f.cat));
  /* x = Kontext { c: Wirkender, t: Ziel, heroes, foes, turn, chain, mult, rnd } */
  const CONDS={
    hpLt:(v,x)=>x.c.hp<x.c.mhp*v, hpGt:(v,x)=>x.c.hp>x.c.mhp*v,
    tHpLt:(v,x)=>!!x.t&&x.t.hp<x.t.mhp*v, tHpGt:(v,x)=>!!x.t&&x.t.hp>x.t.mhp*v,
    foeAnySt:(v,x)=>!!x.t&&!!x.t.st&&Object.keys(x.t.st).some(k=>x.t.st[k]>0)===v,
    foeSt:(k,x)=>x.t?!!(x.t.st&&x.t.st[k]>0):x.foes.some(f=>f.st&&f.st[k]>0),
    selfSt:(k,x)=>!!(x.c.st&&x.c.st[k]>0),
    el:(v,x)=>!!x.t&&x.t.el===v, weak:(v,x)=>!!x.t&&(x.mult(x.c.el,x.t.el)>1)===v, boss:(v,x)=>!!(x.t&&x.t.boss)===v,
    w:(v,x)=>x.c.w===v, art:(v,x)=>!!x.c.art&&x.c.art.t===v, role:(v,x)=>x.c.role===v,
    foesN:(c,x)=>cmp(x.foes.length,c), turn:(c,x)=>cmp(x.turn|0,c), chain:(c,x)=>cmp(x.chain|0,c), er:(c,x)=>cmp(x.c.er||x.c.r||1,c),
    allyLow:(v,x)=>x.heroes.some(h=>!h.dead&&h.hp<h.mhp*v),
    teamN:(c,x)=>cmp(x.heroes.reduce((n,h)=>n+(match(h,c)?1:0),0),c)};
  /* unbekannte Bedingung = nicht erfüllt (sicher), tests/faehigkeiten.js prüft, dass alle Daten nur bekannte Bedingungen nutzen */
  function ok(b,x){const c=b.if;if(!c)return true;for(const k in c){const f=CONDS[k];if(!f||!f(c[k],x))return false}return true}
  const TG={self:x=>[x.c],team:x=>x.heroes.filter(h=>!h.dead),foeAll:x=>x.foes.filter(f=>!f.dead),foeT:x=>x.t&&!x.t.dead?[x.t]:[],
    foeRand:x=>{const a=x.foes.filter(f=>!f.dead);return a.length?[a[Math.floor((x.rnd||Math.random)()*a.length)]]:[]},
    allyLow:x=>{let b=null,r=2;for(const h of x.heroes)if(!h.dead&&h.hp/h.mhp<r){r=h.hp/h.mhp;b=h}return b?[b]:[]}};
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
  function leadOf(h){let c=leadCache[h.id];if(!c){const leg=legacyLead(h),sp=specOf(h),ex=(sp&&sp.lead)||NONE;
    c=leadCache[h.id]=ex.length||leg.length?Object.freeze([...leg,...ex]):NONE}return c}
  /* Anführer ist der erste besetzte Platz der Aufstellung (normal Platz 1). Wechsel gilt ab dem nächsten Kampf; im Kampf gibt es keinen Wechsel. */
  const leaderId=team=>{if(team)for(let i=0;i<team.length;i++)if(team[i]!=null)return team[i];return null};
  const scaleOf=(b,er)=>{const s=b.sc;return s?Math.min(s.max||2,1+(s.per||0)*Math.max(0,(er|0)-(s.from||1))):1};
  /* Bonus fest in die Werte des Helden einrechnen (v = Bruchteil). Rechenweg wie bisher: gleiche Ergebnisse für die alten Anführer. */
  function bake(u,stat,v){
    if(stat==='atk')u.atk*=1+v;else if(stat==='hp')u.mhp=Math.round(u.mhp*(1+v));else if(stat==='def')u.def*=1+v;
    else if(stat==='gauge')u.gm*=1+v;else if(stat==='crit')u.crit+=v;
    else if(stat==='dmg'||stat==='taken'){const m=u.m0||(u.m0={dmg:1,taken:1});m[stat]*=1+v}}
  /* Anführer-Aura auf einen Helden anwenden (einmal pro Kampf und Held, Marke u.la). B = Heldendaten, ldr = Anführer-Heldendaten, er = Stufe des Anführers, team = Heldendaten des Teams.
     Regel: je Wert werden alle passenden Bausteine (Team-Basis + Förderungen, jeweils mit Stufen-Skalierung) ADDIERT, auf LEAD.cap begrenzt und genau einmal eingerechnet.
     Die Aura hängt nicht an den HP des Anführers: wird er K.O., bleibt sie bis Kampfende. */
  function applyAura(u,B,ldr,er,team,mult){if(!ldr||u.la)return;u.la=1;const bl=leadOf(ldr);if(!bl.length)return;const x={c:u,t:null,heroes:team,foes:NONE,turn:0,chain:0,mult};
    LSUM.fill(0);let any=false;
    for(const b of bl){if(b.t!=='aura'||(b.to&&!match(B,b.to))||!ok(b,x))continue;const i=LI[b.stat];if(i==null)continue;LSUM[i]+=b.v/100*scaleOf(b,er);any=true}
    if(!any)return;
    for(let i=0;i<LSUM.length;i++){let v=LSUM[i];if(!v)continue;const k=LEAD.keys[i],c=LEAD.cap[k];v=c<0?Math.max(c,v):Math.min(c,v);bake(u,k,v)}
    if(u.m0)refresh(u)}

  /* ── Aktive Fähigkeiten: Vorlage der Kunstart + zusätzliche Bausteine ("Twists") des Helden ── */
  function stepsOf(h){const t=h.art&&h.art.t,sh=specOf(h),key=sh&&sh.art?(SHOW[h.id]?'#'+h.id:'@'+h.arch)+t:t;let c=stepCache[key];
    if(!c){const base=ART_TPL[t]||NONE;c=stepCache[key]=sh&&sh.art?Object.freeze({steps:base,bonus:sh.art.bonus||NONE,extra:sh.art.extra||NONE}):Object.freeze({steps:base,bonus:NONE,extra:NONE})}return c}
  /* Zusatzkraft für Schlagbausteine: Summe aller erfüllten Bonus-Bedingungen */
  function bonusK(set,x){let k=0;for(const b of set.bonus)if(ok(b,x))k+=b.k;return k}
  const passivesOf=h=>{const sp=specOf(h);return(sp&&sp.passive)||NONE};

  /* ── Wirkende Effekte auf Einheiten: feste Plätze (LIM.slots), Dauer, Stapelregeln ── */
  const newMods=()=>({atk:1,def:1,gm:1,dmg:1,taken:1,crit:0});
  const MKEY={atk:'atk',def:'def',gauge:'gm',dmg:'dmg',taken:'taken'};
  function refresh(u){const m=u.m||(u.m=newMods()),b=u.m0;m.atk=m.def=m.gm=1;m.crit=0;m.dmg=b?b.dmg:1;m.taken=b?b.taken:1;
    const fx=u.fx;if(fx)for(let i=0;i<fx.length;i++){const s=fx[i];if(s.stat==='crit')m.crit+=s.v/100;else if(MKEY[s.stat])m[MKEY[s.stat]]*=1+s.v/100}
    for(const k in LIM.mul){const r=LIM.mul[k];m[k]=Math.min(r[1],Math.max(r[0],m[k]))}m.crit=Math.min(LIM.crit[1],Math.max(LIM.crit[0],m.crit))}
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
  const FXI={atk:'▲ANG',def:'▲VER',crit:'▲KRT',gauge:'▲KUN',dmg:'▲SCH',taken:'▼SCH'};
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
  const who=f=>!f?'alle Helden':[f.el&&`${ELEM[f.el].n}-Helden`,f.w&&`${(WK[f.w]||{n:f.w}).n}-Träger`,f.art&&`Helden mit ${ARTN[f.art]}`,f.role&&ROLE_N[f.role],f.cat==='sonder'&&'Sonder-Helden'].filter(Boolean).join(' und ');
  const CTX={hpLt:v=>`wenn der Held unter ${pc(v)} % HP hat`,hpGt:v=>`wenn der Held über ${pc(v)} % HP hat`,tHpLt:v=>`wenn das Ziel unter ${pc(v)} % HP hat`,tHpGt:v=>`wenn das Ziel über ${pc(v)} % HP hat`,
    foeAnySt:v=>v?'wenn das Ziel einen Statuseffekt hat':'wenn das Ziel keinen Statuseffekt hat',foeSt:k=>`wenn das Ziel ${STN[k]||k}`,selfSt:k=>`wenn der Held ${STN[k]||k}`,el:v=>`gegen ${ELEM[v].n}-Ziele`,weak:v=>v?'bei Elementvorteil':'ohne Elementvorteil',boss:v=>v?'gegen Bosse':'gegen Nicht-Bosse',
    w:v=>`mit ${(WK[v]||{n:v}).n}`,art:v=>`mit ${ARTN[v]}`,role:v=>ROLE_N[v],foesN:c=>`bei ${c.gte!=null?'mindestens '+c.gte:'höchstens '+c.lte} Gegnern`,turn:c=>`ab Runde ${c.gte}`,
    chain:c=>`ab Kette ${c.gte}`,er:c=>`ab ${c.gte}★`,allyLow:v=>`wenn ein Verbündeter unter ${pc(v)} % HP hat`,teamN:c=>`wenn mindestens ${c.gte||1} ${who({el:c.el,w:c.w,art:c.art,role:c.role}).replace('alle Helden','Helden')} im Team sind`};
  const ifText=b=>b.if?Object.keys(b.if).map(k=>CTX[k]?CTX[k](b.if[k]):'').filter(Boolean).join(', '):'';
  const TGN={self:'den Helden',team:'das Team',foeAll:'alle Gegner',foeT:'das Ziel',foeRand:'zufällige Gegner',allyLow:'den schwächsten Verbündeten'};
  const sign=v=>(v>=0?'+':'')+v;
  function descAura(b){const f=b.sc?` (+${pc(b.sc.per)} % je Stufe ab ${b.sc.from}★, höchstens ×${b.sc.max})`:'',c=ifText(b);
    return `${STATN[b.stat]} ${sign(b.v)} % für ${who(b.to)}${c?', '+c:''}${f}`}
  function descStep(s){const c=ifText(s),tg=TGN[typeof s.to==='string'?s.to:'team']||'das Team';let d;
    if(s.op==='fx')d=`${STATN[s.stat]} ${sign(s.v)} % für ${s.n} Runden (${tg}${s.stack&&s.stack.mode==='add'?', stapelt bis ×'+Math.min(s.stack.max||1,LIM.stackMax):''})`;
    else if(s.op==='status')d=`${s.k==='@el'?'den Elementstatus des Helden':s.k==='brand'?'Brand':s.k==='frier'?'Einfrieren':s.k==='seuche'?'Seuche':s.k==='lahm'?'Lähmung':s.k==='gift'?'Gift':s.k==='fluch'?'Fluch':s.k} für ${s.n} Runden auf ${tg}`;
    else if(s.op==='heal')d=`heilt ${tg} um ${pc(s.base)} %`;else if(s.op==='gauge')d=`Kunstladung ${sign(s.v)} für ${tg}`;else if(s.op==='cleanse')d=`entfernt Statuseffekte von ${tg}`;else d=s.op;
    return d+(c?', '+c:'')}
  const descBonus=(b,t)=>`+${pc(b.k)} % ${t==='heal'?'Heilung':'Kraft'} ${ifText(b)}`;
  /* Strukturierte Zeilen für die Heldenseite: eine Zeile je Baustein (alle Helden, auch mit altem Anführer) */
  const CHIP={atk:['ANG','atk'],hp:['HP','hp'],def:['VER','def'],gauge:['LAD','gauge'],crit:['KRT','crit'],dmg:['SCH','dmg'],taken:['RED','taken']};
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
  function artRows(h){const sp=specOf(h),sh=sp&&sp.art,out=[];if(!sh)return out;
    for(const b of sh.bonus)out.push({chip:h.art.t==='heal'?'HEIL':'KRAFT',cls:'bonus',val:'+'+pc(b.k)+' %',who:'',cond:ifText(b),sc:''});
    for(const t of sh.extra)out.push({chip:t.op==='fx'?(CHIP[t.stat]||['FX'])[0]:t.op==='status'?'STAT':t.op==='heal'?'HEIL':t.op==='gauge'?'LAD':'TWIST',cls:t.op==='fx'?(CHIP[t.stat]||['','atk'])[1]:'twist',val:'',who:descStep({...t,if:undefined}),cond:ifText(t),sc:''});
    for(const t of passivesOf(h))out.push({chip:'RUNDE',cls:'twist',val:'',who:descStep({...t,if:undefined}),cond:'jede Runde',sc:''});return out}
  const leadExtra=h=>((specOf(h)||{}).lead||[]).map(descAura);
  const artExtra=h=>{const sp=specOf(h),s=sp&&sp.art;return s?[...s.bonus.map(b=>descBonus(b,h.art.t)),...s.extra.map(descStep)]:[]};
  const passiveExtra=h=>passivesOf(h).map(s=>`Rundenende: ${descStep(s)}`);

  /* ── Beispiel-Fähigkeiten (11 Helden, alle Elemente, Waffen und Kunstarten) ──
     Zuordnung: die sechs Event-Helden (Glut bis Schatten) und je der erste 5★-Held der fünf neuen Elemente.
     Alles ist Daten: neue Fähigkeiten ergänzen, nicht Code. */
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

  return{LIM,POW,pwr,dotMul,markBonus,shieldCut,shieldHits,healCalc,reviveFrac,ultHeal,buffPow,stateDmg,lowHeal,durBonus,LEAD,leaderId,leadText,leadShort,CONDS,TG,ART_TPL,SHOWCASE,CLK,STATN,ok,match,targets,leadOf,scaleOf,bake,applyAura,stepsOf,bonusK,passivesOf,
    newMods,refresh,addFx,tickFx,clearFx,iconsOf,clock,advance,rtState,rtTick,canCast,cast,autoPick,toSec,
    descAura,descStep,descBonus,leadRows,artRows,leadExtra,artExtra,passiveExtra,install,showIds,isShow:h=>!!specOf(h),isArch:h=>!!(h&&h.arch&&ARCH[h.arch]),ARCH}})();
if(typeof HEROES!=='undefined')ABIL.install(HEROES);
