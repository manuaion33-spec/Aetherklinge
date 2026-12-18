/* abenteuer.js · Abenteuer-Ausbau Wave A (Patch 4.65, CLAUDE.md §116): Wirbel-Tore als Element-Ebenen, Tagesregeln und
   Schnellabschluss der Tages-Dungeons, Arena-Archetypen mit Herausforderer-Kiste und Wochen-Kern.
   Reine Daten und Rechnung: kein DOM, kein Spielstand, keine Uhr und kein Math.random (Zufall nur über ein übergebenes rnd).
   Lädt nach bonds.js (Familien), vor game.js. Gutschrift, Tageszähler und Kampfstart macht das Spiel (meta.js, world3.js);
   game.js liest die Tagesregel nur über unit/heroK/foeK/ward, ohne Klassen- oder Heldennamen.

   Aufteilung:
   1) VX   Wirbel-Tore: jedes Tor liegt auf der Elementar-Ebene seines Elements und damit im Band einer der 7 Familien (BONDS.FAM).
           Das Band gibt zusätzlich zur Tor-Belohnung eine gezielte Ebenen-Beute (Material, Essenzen, Fragmente = Sternenstaub,
           Seelenband-Futter = Seelenpunkte für Helden in einem aktiven Seelenband). Optional einmal am Tag ein Fokus auf eine Familie:
           dann liegen alle drei Tore auf deren Ebenen. Die Ebenen-Beute enthält kein Turm-Material 15★–20★ und höchstens
           2 Kristall-Wesen bzw. 2 Beutel-Gegenstände je Kampf; dazu kommt wie bisher die übliche Kampf- und Grad-Beute
           (der Äther-Grad aus §98 kann Turm-Material geben, die Heimat-Etagen aus §106 bleiben die Hauptquelle).
           Mit Tagesfokus entfällt für diesen Tag der Festbonus (×1,25).
   2) DR   Tagesregel der Tages-Dungeons je Wochentag (Index wie WDAY und Date.getDay). Schutz zählt in den 75-%-Deckel (§113).
   3) S    Rang S = Sieg ohne gefallenen Helden, auch nicht wiederbelebt (Höhle: dazu alle Glimmerlinge). Nach dem ersten S des Tages ist der
           Schnellabschluss für diesen Dungeon bis zu diesem Grad frei (Tageszähler, verfällt um Mitternacht).
   4) AR   Arena-Archetypen (Rausch, Flanke, Hybrid 3+2, Anti-Heal): Aufbau, Werteverteilung bei gleichem Stärke-Budget,
           Kampfregel. Der Archetyp folgt aus dem Namen des Gegners (kein Feld im Spielstand).
   5) BOX  Herausforderer-Kiste (täglich) und Wochen-Kern (wöchentlich).
   Ändern: nur die Zahlen. check() muss leer sein. */
const ABT=(()=>{
  const fz=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const k in o)fz(o[k])}return o};
  const isN=x=>typeof x==='number'&&x===x&&isFinite(x);
  const FAMS=()=>typeof BONDS!=='undefined'?BONDS.FAM:[];
  const famOf=el=>{const i=typeof BONDS!=='undefined'?BONDS.FAMOF[el]:undefined;return i==null?-1:i};

  /* ── 1) Wirbel-Tore: Ebenen-Bänder ──
     SC = Faktor je Grad (Leicht … Äther). Essenzen, Sternenstaub und Seelenpunkte wachsen mit SC (gerundet),
     Beutel-Gegenstände sind fest und bekommen ab Extrem (Index bagUp) eins mehr.
     g = Schwerpunkt der Beute (Anzeige), ess = Essenzen je Element der Familie, bag = Beutel (BIT), star = Sternenstaub,
     sp = Seelenpunkte je Held in einem aktiven Seelenband (ab sp.from★ wie die Kampfbeute; ohne solchen Helden: Sternenstaub). */
  const VX=fz({perGate:3,SC:[1,1.5,2,2.5,3,4],bagUp:3,maxKris:2,maxBag:2,
    G:{mat:'Material',ess:'Essenzen',frag:'Fragmente',feed:'Seelenband-Futter'},
    BAND:{
      licht:{g:'feed',sp:2,bag:{tHP:1}},
      schatten:{g:'frag',star:5},
      feuer:{g:'mat',bag:{tATK:1},ess:2},
      wasser:{g:'ess',ess:2},
      natur:{g:'mat',bag:{tDEF:1},ess:1},
      wind:{g:'mat',bag:{kris:1},star:2},
      arkan:{g:'feed',sp:1,ess:1}}});
  const BAGN=fz({tHP:'Trank des Lebens',tATK:'Trank der Kraft',tDEF:'Trank des Schutzes',kris:'Aetherkristall-Wesen'});
  const bandOf=el=>{const i=famOf(el);return i<0?null:FAMS()[i]};
  /* Tore des Tages mit Fokus: base = vxToday() (unverändert), fam = Index der Familie oder -1 (kein Fokus).
     Mit Fokus liegen die drei Tore auf den Elementen der Familie (reihum), Tor-Art und Reihenfolge bleiben; foc = Tor im Fokus. */
  function gates(base,fam){const F=FAMS()[fam];return base.map((g,k)=>{const o=Object.assign({},g);
    if(F){const n=F.els.length;o.el=F.els[k%n];o.el2=F.els[(k+1)%n];o.foc=1}
    const b=bandOf(o.el);o.band=b?b.k:'';o.bn=b?b.n:'';o.bc=b?b.c:'#ffffff';return o})}
  /* Festbonus eines Tors (fe = festEl()): ohne Fokus wie vor 4.65 über el/el2. Mit Tagesfokus gibt es heute keinen Festbonus,
     sonst läge er mit dem Fokus auf fast jedem Tor (der Spieler wählt: Fokus-Beute oder Festbonus). */
  const fest=(g,fe)=>!!g&&!!fe&&!g.foc&&(g.el===fe||g.el2===fe);
  const scOf=d=>VX.SC[Math.max(0,Math.min(VX.SC.length-1,d|0))];
  /* Ebenen-Beute eines Siegs (rein): band = Schlüssel der Familie, d = Grad-Index, els = Elemente der Familie,
     feed = Helden-ids in einem aktiven Seelenband ab sp.from★. Ergebnis in der Form der Belohnung (ess, bag, star, sp). */
  function loot(band,d,feed){const B=VX.BAND[band],F=FAMS().find(f=>f.k===band);if(!B||!F)return null;const s=scOf(d),o={ess:{},bag:{},star:0,sp:{},spN:0,g:B.g};
    if(B.ess)for(const e of F.els)o.ess[e]=Math.round(B.ess*s);
    if(B.bag)for(const k in B.bag)o.bag[k]=B.bag[k]+((d|0)>=VX.bagUp?1:0);
    if(B.star)o.star+=Math.round(B.star*s);
    if(B.sp){const n=Math.round(B.sp*s),ids=Array.isArray(feed)?feed:[];if(ids.length){for(const id of ids)o.sp[id]=n;o.spN=ids.length}else o.star+=n}
    return o}
  /* Kurztext der Ebenen-Beute für die Anzeige (ohne Zahlen, die hängen am Grad) */
  function lootTxt(band){const B=VX.BAND[band],F=FAMS().find(f=>f.k===band);if(!B||!F)return'';const p=[];
    if(B.bag)for(const k in B.bag)p.push(BAGN[k]);if(B.ess)p.push(F.els.length>1?'Essenzen '+F.n:'Essenz '+F.n);if(B.star)p.push('Sternenstaub');if(B.sp)p.push('Seelenpunkte');return p.join(' · ')}

  /* ── 2) Tagesregeln der Tages-Dungeons (Index = Wochentag wie WDAY: 0 Sonntag … 6 Samstag) ──
     win = Schadens-Fenster der Helden in Runde a…b jeder Welle (k), fwin = Angriffs-Fenster der Gegner, g0 = Startleiste,
     roles + rk = Rollen-Fokus, res = Schaden für Helden, deren Familie im Team Resonanz hat (mindestens 2), fatk = Gegner-Angriff
     im ganzen Kampf, ward = weniger erlittener Schaden (zählt in den Schutz, nie unter 25 %, §113). */
  const DR=fz([
    {k:'res',n:'Resonanz-Tag',t:'Helden einer Familie mit Resonanz (mind. 2 im Team) machen +20 % Schaden',res:1.2},
    {k:'burst',n:'Burst-Fenster',t:'Runde 1–3 jeder Welle: Helden +30 % Schaden',win:{a:1,b:3,k:1.3}},
    {k:'tempo',n:'Tempo-Fenster',t:'Helden starten mit 50 % Kunstleiste',g0:50},
    {k:'ward',n:'Schutz-Auflage',t:'Gegner +25 % Angriff, Helden nehmen 20 % weniger Schaden (Schutz bis zum 75-%-Deckel)',fatk:1.25,ward:.2},
    {k:'back',n:'Fernkampf-Fokus',t:'Schützen, Magier und Abyss-Magier machen +25 % Schaden',roles:['bal','mag','aby'],rk:1.25},
    {k:'front',n:'Frontlinien-Fokus',t:'Tanks, Krieger und Berserker machen +25 % Schaden',roles:['tank','atk','ber'],rk:1.25},
    {k:'timing',n:'Timing-Auflage',t:'Runde 1–2 jeder Welle: Gegner +30 % Angriff · ab Runde 3: Helden +25 % Schaden',fwin:{a:1,b:2,k:1.3},win:{a:3,b:99,k:1.25}}]);
  const ruleOf=wd=>DR[((wd|0)%7+7)%7];
  /* Kampf-Anbindung (game.js), ohne Zuteilung: unit einmal je Held beim Kampfstart, heroK/foeK/ward je Treffer */
  function unit(u,r,P){if(!r||!u)return;if(r.g0)u.gauge=Math.max(u.gauge,r.g0);
    u.drs=0;if(r.res&&P&&P.res){const i=famOf(u.el);if(i>=0&&P.res[i]&&P.res[i].t>=0)u.drs=1}}
  function heroK(r,u,turn){if(!r)return 1;let k=1;const w=r.win;if(w&&turn>=w.a&&turn<=w.b)k*=w.k;
    if(r.roles&&r.roles.indexOf(u.role)>=0)k*=r.rk;if(r.res&&u.drs)k*=r.res;return k}
  function foeK(r,turn){if(!r)return 1;let k=r.fatk||1;const w=r.fwin;if(w&&turn>=w.a&&turn<=w.b)k*=w.k;return k}
  const ward=r=>r&&r.ward?r.ward:0;

  /* ── 3) Rang S und Schnellabschluss ── */
  const S=fz({glimAll:7,keys:{ess:'S_ess',glim:'S_glim',gold:'S_gold'}});
  /* dead = gefallene Helden am Ende, glimK = besiegte Glimmerlinge (nur Höhle) */
  const isS=(k,dead,glimK)=>(dead|0)===0&&(k!=='glim'||(glimK|0)>=S.glimAll);
  /* mark = bester Grad mit S heute (Index + 1, 0 = noch keins), d = gewünschter Grad, left = übrige Versuche */
  const canSweep=(mark,d,left)=>(mark|0)>0&&(d|0)>=0&&(d|0)<(mark|0)&&(left|0)>0;

  /* ── 4) Arena-Archetypen ──
     roles = bevorzugte Rollen (Aufbau), shape = Werteverteilung (wird danach auf dasselbe Stärke-Budget wie bisher gebracht),
     g0 = Startleiste der Gegner, flank = Anteil der Angriffe auf die Hinterreihe, rule = Kampfregel, fam = [3,2] Aufbau aus zwei Familien
     (deren Resonanz über BONDS.plan in die Werte geht). names: der Archetyp folgt aus dem Namen. */
  const AR=fz([
    {k:'rausch',n:'Rausch',t:'Starten mit 60 % Kunstleiste: die erste Kunst kommt früh',roles:['ber','spd','atk'],shape:{atk:1.12,hp:.92,def:.96},g0:60,
      names:['Die Sturmkrähen','Klingen des Ostens','Rotte der Glutklingen']},
    {k:'flanke',n:'Flanke',t:'Normale Angriffe zielen oft auf die Hinterreihe (Flankenstoß)',roles:['spd','bal','ber'],shape:{atk:1.05,hp:.97,def:.98},flank:.4,
      names:['Die Splitterjäger','Mondwächter','Schattenpfad-Bande']},
    {k:'hybrid',n:'Hybrid 3+2',t:'Drei Helden einer Familie, zwei einer zweiten: ihre Resonanz verschiebt Leben, Angriff oder Verteidigung (gleiches Budget)',fam:[3,2],shape:{atk:1,hp:1,def:1},
      names:['Aetherbund','Haus Valoria','Zwiebund der Ebenen']},
    {k:'antiheal',n:'Anti-Heal',t:'Dürre: in diesem Kampf wirkt keine Heilung',roles:['hex','flu','alc','aby'],shape:{atk:1.04,hp:1,def:.98},rule:'noheal',
      names:['Orden der Glut','Kael der Kühne','Zirkel der Fäulnis']}]);
  const arOf=n=>{for(const a of AR)if(a.names.indexOf(n)>=0)return a;return null};
  const arByK=k=>{for(const a of AR)if(a.k===k)return a;return null};
  const pickN=(l,rnd)=>l[Math.floor(rnd()*l.length)%l.length];
  /* Aufbau (rein mit rnd): pool = Standard-Helden (RST.pool()), a = Archetyp. Liefert 5 Helden.
     Rollen-Archetypen: je Platz ein Held einer bevorzugten Rolle (ohne Doppelte, solange es geht), ein Platz offen.
     Hybrid: Familie A mit mindestens 3 Helden, Familie B mit mindestens 2, B ≠ A. */
  /* Hybrid: nur Familien, deren Resonanz bei n Helden Leben, Angriff oder Verteidigung gibt (shape liest nur diese drei Werte) */
  function statFam(i,n){const F=FAMS()[i],t=BONDS.RES_AT.filter(x=>x<=n).length-1;return t>=0&&['hp','atk','def'].some(k=>F.v[k]&&F.v[k][t]>0)}
  function team(pool,a,rnd){const out=[],take=l=>{const f=l.filter(h=>out.indexOf(h)<0),L=f.length?f:l;const h=pickN(L,rnd);out.push(h);return h};
    if(a.fam){const by=FAMS().map((F,i)=>pool.filter(h=>famOf(h.el)===i)),may=(i,n)=>by[i].length>=n&&statFam(i,n),
        A0=by.map((l,i)=>i).filter(i=>may(i,a.fam[0])),A=A0.length?A0:by.map((l,i)=>i).filter(i=>by[i].length>=a.fam[0]),ia=pickN(A,rnd),
        B0=by.map((l,i)=>i).filter(i=>i!==ia&&may(i,a.fam[1])),B=B0.length?B0:by.map((l,i)=>i).filter(i=>i!==ia&&by[i].length>=a.fam[1]),ib=pickN(B,rnd);
      for(let i=0;i<a.fam[0];i++)take(by[ia]);for(let i=0;i<a.fam[1];i++)take(by[ib]);return out}
    const pref=pool.filter(h=>a.roles.indexOf(h.role)>=0);for(let i=0;i<4;i++)take(pref.length?pref:pool);take(pool);return out}
  /* Werte nach Archetyp und Resonanz verteilen, danach Budget wie bisher: Σ(ANG + VER + LP/6) gleich wie ohne Archetyp.
     list = [{h,hp,atk,def}] (Werte nach der bisherigen Formel), bon = Prozent je Platz aus BONDS.plan ({hp,atk,def}) oder null. */
  function shape(list,a,bon){const sh=a.shape,b0=list.reduce((s,x)=>s+x.atk+x.def+x.hp/6,0);
    const out=list.map((x,i)=>{const p=bon&&bon[i]||null;return{h:x.h,hp:x.hp*sh.hp*(1+(p?p.hp||0:0)/100),atk:x.atk*sh.atk*(1+(p?p.atk||0:0)/100),def:x.def*sh.def*(1+(p?p.def||0:0)/100)}}),
      b1=out.reduce((s,x)=>s+x.atk+x.def+x.hp/6,0),q=b1>0?b0/b1:1;
    return out.map(x=>({h:x.h,hp:Math.round(x.hp*q),atk:Math.round(x.atk*q),def:Math.round(x.def*q)}))}
  /* Kampf-Anbindung (meta.js runArena): Regel, Flanke und Startleiste an die Kampfstufe hängen. Einmal beim Start.
     Anzeige beim Kampfbeginn: Name der Regel (sd.rule, k 'ar' wirkt nicht) bzw. des Drucks (sd.prs.tag) wie im Turm. */
  function arenaStage(sd,o){const a=o&&arOf(o.n);if(!a||!sd)return null;sd.arT=a.k;
    if(a.g0&&sd.waves&&sd.waves[0])for(const d of sd.waves[0])d.g0=a.g0;
    if(a.rule==='noheal')sd.rule={k:'noheal',n:'Anti-Heal: Heilung wirkt nicht'};
    else if(a.flank)sd.prs=prs(a.flank,a.n);
    else sd.rule={k:'ar',n:a.n+': '+a.t};return a}
  /* Neutraler Druck nur mit Flanke (Form wie TOWER.press, §114): keine Mehr-LP, kein Mehr-Angriff, kein Durchschlag, kein Wundstoß.
     Ein Flankenstoß wird durch den Druck-Deckel nie über 70 % der Max-LP gehoben. */
  function prs(fl,tag){const P=typeof TOWER!=='undefined'?TOWER.CFG.press:{flankK:1.25,cap:.7,wut:1.12,tmpDrain:.15};
    return fz({F:0,m:0,hp:1,atk:1,pen:0,wnd:0,flank:fl,flankK:P.flankK,cap:P.cap,shk:1,gk:1,start:100,shb:false,mods:[],phK:1,wut:P.wut,tmpDrain:P.tmpDrain,n:tag,tag,txt:''})}

  /* ── 5) Herausforderer-Kiste (täglich) und Wochen-Kern ──
     day: ab need gewerteten Siegen heute (Arena-Tageszähler, höchstens 5), einmal je Tag.
     week: ab need Arena-Siegen in der Woche (Wochenzähler der Missionen), einmal je Woche; Aufstiegskern nur, wenn ein Held
     14★ hat (wie im Sternenstaub-Laden, §112), sonst der Ersatz. Schlüssel der Zähler: keys (nur Tages-/Wochenzähler). */
  const BOX=fz({keys:{day:'arK',week:'#arK'},
    day:{need:3,give:{gems:10,gold:2500,bag:{kris:1}}},
    week:{need:10,core:14,give:{star:60,gems:20,akern:1},alt:{star:60,gems:20,bag:{kris:3}}}});
  /* won = gewertete Siege heute bzw. Siege in der Woche, got = schon geholt (Zähler > 0) */
  const boxState=(k,won,got)=>{const B=BOX[k];return{need:B.need,won:Math.min(B.need,Math.max(0,won|0)),ready:(won|0)>=B.need&&!got,got:!!got}};
  const weekGive=core=>core?BOX.week.give:BOX.week.alt;

  /* ── Prüfung ── */
  function check(){const e=[],F=FAMS();
    if(F.length!==7)e.push('sieben Familien erwartet');
    for(const f of F){const B=VX.BAND[f.k];if(!B){e.push('Band fehlt: '+f.k);continue}if(!VX.G[B.g])e.push('Schwerpunkt: '+f.k);
      if(B.bag)for(const k in B.bag){if(!BAGN[k])e.push('Beutel unbekannt: '+k);if(/^tm/.test(k))e.push('Turm-Material in den Wirbel-Toren: '+k)}
      for(let d=0;d<VX.SC.length;d++){const o=loot(f.k,d,[1]);let bag=0;for(const k in o.bag)bag+=o.bag[k];
        if((o.bag.kris|0)>VX.maxKris)e.push('zu viele Kristall-Wesen: '+f.k);if(bag>VX.maxBag)e.push('zu viele Beutel: '+f.k)}}
    for(let i=1;i<VX.SC.length;i++)if(!(VX.SC[i]>VX.SC[i-1]))e.push('SC steigt nicht');
    if(DR.length!==7)e.push('sieben Tagesregeln erwartet');const seen={};
    for(const r of DR){if(seen[r.k])e.push('Regel doppelt: '+r.k);seen[r.k]=1;if(!r.n||!r.t)e.push('Regel ohne Text: '+r.k);
      for(const x of[r.res,r.rk,r.fatk,r.win&&r.win.k,r.fwin&&r.fwin.k])if(x!=null&&!(isN(x)&&x>=1&&x<=1.5))e.push('Faktor außerhalb 1…1,5: '+r.k);
      if(r.ward!=null&&!(r.ward>0&&r.ward<=.3))e.push('Schutz zu groß: '+r.k);if(r.g0!=null&&!(r.g0>0&&r.g0<=60))e.push('Startleiste: '+r.k)}
    const nm={};for(const a of AR){if(!a.n||!a.t)e.push('Archetyp ohne Text: '+a.k);for(const n of a.names){if(nm[n])e.push('Name doppelt: '+n);nm[n]=1}
      for(const s of['atk','hp','def'])if(!(a.shape[s]>=.85&&a.shape[s]<=1.15))e.push('Verteilung zu stark: '+a.k);if(a.flank!=null&&!(a.flank>0&&a.flank<=.5))e.push('Flanke: '+a.k)}
    if(AR.length!==4)e.push('vier Archetypen erwartet');
    if(!(BOX.day.need>0&&BOX.day.need<=5))e.push('Kiste: höchstens 5 gewertete Siege am Tag');if(!(BOX.week.need>0))e.push('Wochen-Kern');
    return e}
  return fz({VX,BAGN,DR,S,AR,BOX,famOf,bandOf,gates,fest,scOf,loot,lootTxt,ruleOf,unit,heroK,foeK,ward,isS,canSweep,arOf,arByK,team,shape,arenaStage,prs,boxState,weekGive,check})})();
