/* Mischteam-Simulation (Patch 4.5). Lädt die ECHTEN Daten (Roster, Muster, Skalierung, ultBonus) aus www/ in einen vm-Kontext und rechnet ein
   vereinfachtes Kampfmodell: 4 feste Kernhelden (Tank, Heiler, Ausgewogen, Tempo) + 1 Prüfling; je Rolle werden alle 4 Helden gegen dieselben Gegner gestellt.
   Kalibrierung: erst Gegner-Leben auf ~24 Runden Kampfdauer, dann Gegner-Angriff auf 50 % Siegrate des Vergleichsteams (Angreifer + Magier).
   NICHT modelliert: Anführer-Auren, Betäubung/Verlangsamung, Atk/Def-Buffs (op 'fx'), Elementvorteil bei Gegnern, Ausrüstung. Es ist ein Vergleichswerkzeug, kein Spiel.
   Aufruf: node tools/sim-mischteam.js [www-Ordner] ['{"n":40,"floors":[60,120,200],"smart":1,"cap":1,"er":8,"kl":5,"gear":{"atk":160},"gref":{"atk":160},"rult":1}']
   rult (Block 3, §122): Klassen-Ultra aus ultrarole.js nach jeder Ultra; dazu nur in diesem Modus Schildstatus, Aetherbruch und die Wirkungen atk/dmg/taken.
   Ohne rult rechnet das Werkzeug byte-gleich wie vorher. "rref":1 kalibriert mit Klassen-Ultra (sonst ohne, damit der Zugewinn sichtbar ist). */
const vm=require('vm'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(process.argv[2]||'www');
function load(root){const ctx={console,Math,JSON,Object,Array,Set,Map,String,Number,Date,Symbol,Uint8Array,Float32Array,Int32Array};ctx.window=ctx;vm.createContext(ctx);
  let src=['data.js','abilities.js','story.js','rates.js','sonder.js','modes.js','roster.js'].map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n;\n');
  src+='\n;this.__x={HEROES,FOES,stageData,mult,ABIL};';vm.runInContext(src,ctx);return ctx.__x}
const {HEROES,ABIL,FOES,stageData,mult}=load(ROOT);
const OPT0=JSON.parse(process.argv[3]||'{}');const ULTR=OPT0.rult?require(path.join(ROOT,'ultrarole.js')):null;let RULT=0;   /* nur Daten: ultrarole.js braucht ABIL nur für spec.ult.extra (Jin), der hier nicht mitspielt */
const OPT=JSON.parse(process.argv[3]||'{}');if(OPT.curse){Object.assign(ABIL.POW.curse,OPT.curse)}   /* Vergleichsläufe: z. B. {"curse":{"per":.3}} */
const N=OPT.n||150,ER=OPT.er||8,KL=OPT.kl||5,CAP=OPT.cap==null?null:OPT.cap;
let seed=12345;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const GOOD={shld:1,reg:1,kont:1,rein:1,wall:1,buff:1};
const dN=t=>{let n=0;for(const k in t.st)if(t.st[k]>0&&!GOOD[k])n++;return n};
const roleHeroes=r=>HEROES.filter(h=>h.role===r);
const SUP='Maris';   /* Heiler des Kernteams: der einzige Held mit Heilkunst (Alchemistin Maris); seit Patch 4.7 gibt es keine Heiler-Rolle mehr */
const core=[roleHeroes('tank')[0],HEROES.find(h=>h.name===SUP),roleHeroes('bal')[0],roleHeroes('spd')[0]];
function growthOf(L){return 1+L*.55}
/* Ausrüstung (Block 2, §120): optional {"gear":{"atk":%,"hp":%,"def":%,"crit":%,"gauge":%}} für alle Helden; "gref" = Ausrüstung, mit der kalibriert wird (Standard = gear).
   So zeigt ein Lauf mit gref = Stufe 14 und gear = Stufe 20, wie viel mehr die Äther-Ausrüstung gegen dieselben Gegner bringt. Ohne beides: keine Ausrüstung, Ergebnis wie vorher. */
const G0={atk:0,hp:0,def:0,crit:0,gauge:0},GEARX=Object.assign({},G0,OPT.gear||{}),GREF=Object.assign({},G0,OPT.gref||OPT.gear||{});let GE=GEARX;
function mkHero(h,g){const K=g*.9*(1+.12*(ER-1)),pw=ABIL.pwr(ER,KL);return{h,id:h.id,isHero:1,role:h.role,el:h.el,w:h.w,art:h.art,c:h,atk:h.atk*K*(1+GE.atk/100),def:h.def*K*.9*(1+GE.def/100),mhp:Math.round(h.hp*K*3*(1+GE.hp/100)),crit:h.crit+GE.crit/100,gauge:0,ug:0,er:ER,kl:KL,gm:1+GE.gauge/100,st:{},sp:{},fx:[],dead:0,dmg:0,pw}}
function mkFoe(d,g,S,A){const B=FOES[d.t],bz=d.boss?3.2:d.elite?1.7:1;return{isHero:0,el:d.el,boss:!!d.boss,atk:B.atk*g*A*(d.boss?1.25:1),def:B.def*g*.9,mhp:Math.round(B.hp*g*S*bz),st:{},sp:{},dead:0,name:d.t}}
let chain,buffT,buffA,critT,shield,turn,heroes,foes,mulUlt;
const alive=a=>a.filter(u=>!u.dead);
function strike(att,def,k){const m=mult(att.el,def.el);const crit=rnd()<(att.crit||.08)+(att.isHero&&critT>0?att.crit:0);
  const cm=att.isHero?Math.min(2.5,1+.08*chain):1,bf=att.isHero&&buffT>0?1+buffA:1,red=att.isHero?100/(100+def.def):att.atk/(att.atk+def.def);
  let d=att.atk*(.9+rnd()*.2)*m*cm*bf*(crit?1.5:1)*k*red;if(!att.isHero&&att.st.sog>0)d*=1-ABIL.sogCut();if(def.st.brk>0)d*=1+ABIL.markBonus('brk',def.sp.brk);if(RULT){if(def.st.aeth>0)d*=1+ABIL.markBonus('aeth',def.sp.aeth);if(att.isHero&&att.ux&&att.ux.left>0)d*=(1+att.ux.atk/100)*(1+att.ux.dmg/100);if(def.isHero&&def.ux&&def.ux.left>0)d*=1+def.ux.taken/100;if(def.isHero&&def.st.shld>0&&!att.isHero){if((def.shc||1)>1)def.shc--;else{def.st.shld=0;def.shc=0}return{d:0,crit,m}}}if(!att.isHero&&shield>0){shield--;return{d:0,crit,m}}return{d,crit,m}}
function hit(h,f,k){const r=strike(h,f,k);const d=Math.min(r.d,f.hp);f.hp-=r.d;h.dmg+=d;chain++;if(f.hp<=0)f.dead=1;return r}
function ctx(h,T){return{c:h.c,t:T,heroes,foes,turn,chain,mult,rnd}}
function gain(h,v){if(h.dead||h.st.fluch)return;h.gauge=Math.min(h.er>=5?200:100,h.gauge+v*h.gm);if(h.er>=6)h.ug=Math.min(100,h.ug+v*h.gm*.32)}
function runStep(h,s,x,p,T,bk){const pw=h.pw;
  const tg=(to)=>RULT&&to==='foeHigh'?(alive(foes).length?[alive(foes).reduce((a,b)=>a.hp>b.hp?a:b)]:[]):to==='foeAll'?alive(foes):to==='foeLow'?(alive(foes).length?[alive(foes).reduce((a,b)=>a.hp<b.hp?a:b)]:[]):[T.dead&&alive(foes).length?alive(foes)[0]:T];
  if(s.op==='dmg'){const n=s.hits?Math.round(s.hits.base+(s.hits.perEr||0)*h.er):1;const L=tg(s.to||'foeT');
    if(s.to==='foeLow'&&s.hits){for(let i=0;i<n;i++){const a=alive(foes);if(!a.length)break;const t=a.reduce((a,b)=>a.hp<b.hp?a:b);hit(h,t,(s.k+bk)*p*ABIL.stateDmg(pw,dN(t)))}}
    else for(let i=0;i<n;i++)for(const t of L){if(t.dead)continue;hit(h,t,(s.k+bk)*p*ABIL.stateDmg(pw,dN(t)))}}
  else if(s.op==='status'){const k=s.k==='@el'?({glut:'brand',seuche:'seuche',frost:'frost'}[h.el]||'brand'):s.k;for(const t of (s.to&&s.to.startsWith('foe')?tg(s.to):[]))if(!t.dead){t.st[k]=Math.max(t.st[k]||0,s.n);t.sp[k]=pw}
    if(s.to==='team'&&(s.k==='shld'||s.k==='kont'))for(const u of alive(heroes)){u.st[s.k]=s.n;if(RULT&&s.k==='shld')u.shc=ABIL.shieldHits(pw)}
    if(RULT&&s.to==='allyLow'&&(s.k==='shld'||s.k==='kont')){const l=alive(heroes);if(l.length){const u=l.reduce((a,b)=>a.hp/a.mhp<b.hp/b.mhp?a:b);u.st[s.k]=s.n;if(s.k==='shld')u.shc=ABIL.shieldHits(pw)}}}
  else if(s.op==='curse'){for(const t of tg(s.to||'foeT'))if(!t.dead){const had=ABIL.curseOf(t);t.st.fluch=Math.max(t.st.fluch||0,ABIL.POW.curse.dur);t.cs=Math.min(ABIL.POW.curse.cap,had+ABIL.curseN(pw,s.n,'art'))}}
  else if(s.op==='pop'){for(const t of tg(s.to||'foeT'))if(!t.dead&&t.st[s.st]>0){t.st[s.st]=0;hit(h,t,(s.k+bk)*p*ABIL.popMul(pw));if(s.then&&!t.dead){t.st[s.then.k]=Math.max(t.st[s.then.k]||0,s.then.n);t.sp[s.then.k]=pw}}}   /* Abyss: Raumriss aufreißen (§95) */
  else if(s.op==='heal'){const hc=s.base+s.per*0;const amt=u=>Math.round(u.mhp*ABIL.healCalc?(ABIL.healCalc(s.base,s.per,h.er,h.kl)):u.mhp*.15);
    const tgt=s.to==='self'?[h]:s.to==='allyLow'?[alive(heroes).reduce((a,b)=>a.hp/a.mhp<b.hp/b.mhp?a:b)]:alive(heroes);if(!tgt[0])return;for(const u of tgt)u.hp=Math.min(u.mhp,u.hp+Math.round(u.mhp*(s.base+(s.per||0)*(pw-1)*5)));
    if(s.cleanse)for(const u of alive(heroes))u.st={}}
  else if(s.op==='shield')shield=Math.max(shield,s.n);
  else if(s.op==='tbuff'){buffT=s.n;buffA=Math.max(buffA,ABIL.buffPow(s.base,s.per,h.er,1+.06*(h.kl-1)))}
  else if(s.op==='gauge'){for(const u of(s.to==='self'?[h]:alive(heroes)))u.gauge=Math.min(u.er>=5?200:100,u.gauge+s.v)}
  else if(s.op==='fx'&&RULT){for(const u of(s.to==='self'?[h]:alive(heroes))){const x=u.ux||(u.ux={atk:0,dmg:0,taken:0,left:0});x[s.stat]=s.v;x.left=Math.max(x.left,s.n)}}
  else if(s.op==='fx'){const tt=s.to==='self'?[h]:alive(heroes);if(s.stat==='atk')for(const u of tt)u.atk*=1;/* Wirkdauer kurz: vernachlässigt */}
  else if(s.op==='cost')h.hp=Math.max(1,h.hp-h.mhp*s.v)}
const CNT={};const cn=(h,k)=>{const c=CNT[h.id]||(CNT[h.id]={art:0,ult:0,atk:0,ulthit:0,ulthitC:0,dmg:0,n:0});c[k]++;return c};
function doArt(h,T){cn(h,'art');const set=ABIL.stepsOf(h.c),x=ctx(h,T),bk=ABIL.bonusK(set,x),p=h.art.p*ABIL.skMul('art',h.kl);for(const s of set.steps)runStep(h,s,x,p,T,bk);for(const s of set.extra)if(ABIL.ok(s,x))runStep(h,s,x,p,T,0)}
let ubSum=0,ubN=0,ubMax=0;
function doUlt(h){cn(h,'ult');const p=h.art.p*ABIL.skMul('ult',h.kl);for(const f of alive(foes)){let b=ABIL.ultBonus(h.c,ctx(h,f));if(CAP!=null)b=Math.min(b,CAP);if(h.role==='flu'){ubSum+=b;ubN++;ubMax=Math.max(ubMax,b)}{const c=cn(h,'ulthit');if((f.st.fluch>0||f.st.gift>0))c.ulthitC++;hit(h,f,p*(1+b));const uc=ABIL.ultCurse(h.c);if(uc){f.st.fluch=Math.max(f.st.fluch||0,ABIL.POW.curse.dur);f.cs=Math.min(ABIL.POW.curse.cap,ABIL.curseOf(f)+uc)}}}
  for(const u of alive(heroes)){u.hp=Math.min(u.mhp,u.hp+Math.round(u.mhp*ABIL.ultHeal(h.pw)));u.st={}}critT=3;
  if(RULT&&alive(foes).length){const p2=h.art.p*ABIL.skMul('ult',h.kl);for(const s of ULTR.steps(h)){const T=alive(foes)[0];if(!T)break;runStep(h,s,ctx(h,T),p2,T,0)}cn(h,'rult')}}
function battle(team,sd,g,S,A){heroes=team.map(h=>mkHero(h,g));for(const u of heroes)u.hp=u.mhp;chain=0;buffT=0;buffA=0;critT=0;shield=0;turn=0;let rounds=0;
  for(const wv of sd.waves){foes=wv.map(d=>mkFoe(d,g,S,A));for(const f of foes)f.hp=f.mhp;
    while(alive(foes).length){turn++;rounds++;if(rounds>400)return{win:0,rounds,left:0};chain=0;
      for(const h of heroes){if(h.dead||!alive(foes).length)continue;const T=alive(foes).reduce((a,b)=>a.hp<b.hp?a:b);
        const cover=()=>{const a=alive(foes);return a.filter(f=>f.st.fluch>0||f.st.gift>0).length/Math.max(1,a.length)};
        if(OPT.smart&&h.role==='flu'&&h.er>=6&&h.ug>=100&&h.gauge>=100&&cover()<.5){h.gauge-=100;doArt(h,T);gain(h,5)}
        else if(h.er>=6&&h.ug>=100){h.ug=0;h.gauge=0;doUlt(h)}
        else if(h.gauge>=100){h.gauge-=100;doArt(h,T);gain(h,5)}
        else{cn(h,'atk');const r=hit(h,T,1);gain(h,22+(r.m>1?10:0)+(r.crit?6:0)+5)}}
      for(const f of alive(foes)){for(const k of['brand','gift','seuche']){if(f.st[k]>0){const d=Math.max(1,Math.round(f.mhp*(f.boss?.02:.05)*ABIL.dotMul(f.sp[k])*ABIL.curseMul(ABIL.curseOf(f))));f.hp-=d;if(f.hp<=0)f.dead=1}}for(const k in f.st)if(k!=='sog'&&f.st[k]>0)f.st[k]--;}
      for(const f of alive(foes)){const al=alive(heroes);if(!al.length)break;const tk=al.filter(u=>u.role==='tank');const t=tk.length&&rnd()<.5?tk[rnd()*tk.length|0]:al[rnd()*al.length|0];
        const r=strike(f,t,f.boss&&rnd()<.3?1.4:1);t.hp-=r.d;if(t.hp<=0)t.dead=1;gain(t,10)}
      for(const f of foes)if(f.st.sog>0)f.st.sog--;   /* Leerensog läuft wie im Spiel erst nach dem Gegnerzug ab (tickSt am Rundenende) */
      if(buffT>0)buffT--;if(critT>0)critT--;if(RULT)for(const u of heroes)if(u.ux&&u.ux.left>0)u.ux.left--;
      if(!alive(heroes).length)return{win:0,rounds,left:0}}}
  return{win:1,rounds,left:alive(heroes).length}}
const FLOORS=OPT.floors||[60,120,200];
function run(L,S,A,slotHeroes){const sd=stageData(L),g=growthOf(L);let out={w:0,r:0,n:0,left:0,share:0};
  for(const sh of slotHeroes){for(let i=0;i<N;i++){const team=[...core,sh];const b=battle(team,sd,g,S,A);const slot=heroes[heroes.length-1],tot=heroes.reduce((a,u)=>a+u.dmg,0)||1;
    out.w+=b.win;out.r+=b.rounds;out.n++;out.left+=b.left;out.share+=slot.dmg/tot}}return{win:out.w/out.n,rounds:out.r/out.n,left:out.left/out.n,share:out.share/out.n}}
function calib(L){const ref=['atk','mag'].flatMap(roleHeroes);const TR=OPT.tr||24;let lo=.05,hi=60;
  for(let i=0;i<14;i++){const S=Math.sqrt(lo*hi);const o=run(L,S,.02,ref.slice(0,4));if(o.rounds<TR)lo=S;else hi=S}const S=Math.sqrt(lo*hi);
  let a=.02,b=40;for(let i=0;i<14;i++){const A=Math.sqrt(a*b);const o=run(L,S,A,ref.slice(0,4));if(o.win>.5)a=A;else b=A}return{S,A:Math.sqrt(a*b)}}
const ROLES=OPT.roles?OPT.roles:OPT.rult?['atk','mag','spd','alc','flu','bal','hex','aby','ber','tank']:['atk','mag','spd','alc','flu','bal','hex','aby'];
const res={};for(const L of FLOORS){GE=GREF;RULT=ULTR&&OPT.rref?1:0;const c=calib(L),S=c.S,A=c.A;GE=GEARX;RULT=ULTR?1:0;res[L]={S:+S.toFixed(2),A:+A.toFixed(2),roles:{}};
  for(const r of ROLES){ubSum=0;ubN=0;ubMax=0;const o=run(L,S,A,roleHeroes(r).filter(h=>h.name!==SUP));res[L].roles[r]={win:+(o.win*100).toFixed(0),rounds:+o.rounds.toFixed(1),left:+o.left.toFixed(2),share:+(o.share*100).toFixed(0),ub:r==='flu'?+(ubSum/Math.max(1,ubN)*100).toFixed(0):undefined,ubMax:r==='flu'?+(ubMax*100).toFixed(0):undefined}}}
if(OPT.dbg){for(const h of HEROES.filter(h=>['flu','mag','alc'].includes(h.role)&&h.id<32)){const c=CNT[h.id];console.log(h.id,h.role,h.name,JSON.stringify(c))}}
if(OPT.json)console.log(JSON.stringify({opt:{N,ER,KL,CAP},res}));
else{console.log('Mischteam-Simulation: je Rolle 4 Helden × '+N+' Kämpfe, Entwicklungsstufe '+ER+', Fähigkeitsstufe '+KL+(CAP!=null?', Deckel '+CAP:'')+(OPT.smart?', Fluchweber spielen Fluch vor Ultra':''));
 for(const L of FLOORS){const v=res[L];console.log('\nEtage '+L+' (Gegner-Leben ×'+v.S+', Gegner-Angriff ×'+v.A+')');for(const r of ROLES){const x=v.roles[r];console.log('  '+r.padEnd(4)+' Siege '+String(x.win).padStart(3)+' %  Runden '+x.rounds.toFixed(1).padStart(5)+'  Überlebende '+x.left.toFixed(2)+'  Schadensanteil '+String(x.share).padStart(2)+' %'+(x.ub!==undefined?'  Ultra-Bonus Ø '+x.ub+' % (größter '+x.ubMax+' %)':''))}}}
