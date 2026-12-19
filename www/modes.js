/* Spielmodi als Daten + reine Regeln (ab Patch 0.9). Kein DOM, kein Zeichnen, kein Speichern.
   Kampf starten, Belohnung gutschreiben und speichern macht meta.js; hier steht nur, WAS es gibt und WIE es sich berechnet.
   Lädt nach sonder.js: neue Event-Helden bekommen die IDs hinter den Sonder-Helden, alle bisherigen IDs bleiben gleich. */
const MODES=(()=>{
  /* ── Event-Helden der neuen Elemente (wie die sechs alten: 5★, nur auf Event-Inseln) ── */
  const R=rng(909090),pk=a=>a[Math.floor(R()*a.length)];
  const EVD=[['Kryanthe','frost','speer','Eiskrone'],['Terravon','erde','hammer','Bergherz'],['Chronia','zeit','stab','Uhrwerkherz'],
    ['Astralis','aether','bogen','Sternenkrone'],['Morbhild','seuche','sense','Pestsichel']];
  const NEWEV=[];
  for(const [nm,el,w,epi] of EVD){const W=WK[w],ro=ROLE[W.role];
    const h={id:HEROES.length,name:nm,epi,el,r:5,ex:1,w,role:W.role,hp:Math.round(1350*ro[0]),atk:Math.round(165*ro[1]),def:Math.round(72*ro[2]),
      crit:W.role==='spd'?.28:.13,lead:{t:'atk',v:60,el:null,n:'Ruf der Legende'},art:{t:W.art,n:epi.replace(/krone|herz|sichel/,'')+W.an,p:1.9},
      look:{skin:pk(SKIN),hair:pk(HAIRC),hs:pk(HS),acc:'#e8c46a',cape:true,eye:pk(EYE),metal:'gold',gear:'crown',wings:true},nw:'5.1'};
    HEROES.push(h);NEWEV.push(h)}
  const EVALL=HEROES.filter(h=>h.ex);                 /* alte Event-Helden (nur bis roster.js HEROES ersetzt) */
  const regFor=el=>Math.max(0,REGIONS.findIndex(r=>r[1]===el));

  /* ── Wächterprüfungen: eine je Element. Die ersten sechs sind die bisherigen (gleiche Reihenfolge = Spielstände bleiben gültig). ── */
  const TRIAL={tries:3,Lk:1.25,Ladd:15,hpm:1.3,bossWaveMin:60,eliteP:.5,
    first:{gems:50,ess:20},again:{ess:8,gold:2000,goldL:40},recLv:20,heroTier:5};
  const TRIALS=[{el:'hain',reg:0,t:'golem',u:20},{el:'glut',reg:1,t:'drache',u:45},{el:'flut',reg:2,t:'ritter',u:75},{el:'sturm',reg:3,t:'drache',u:110},
    {el:'licht',reg:4,t:'ritter',u:150},{el:'schatten',reg:5,t:'hydra',u:200},
    {el:'frost',t:'titan',u:240},{el:'erde',t:'golem',u:280},{el:'zeit',t:'daemon',u:320},{el:'aether',t:'kraken',u:360},{el:'seuche',t:'hydra',u:400}]
    .map(T=>Object.freeze({...T,reg:T.reg??regFor(T.el)}));
  /* Muster jeder Prüfung als Bausteine (Anzeige im Prüfungsfenster); ausgeführt werden sie vom Kampf über f.trial */
  const MECH=[{k:'rot',ic:'☄',when:'Alle 3 Runden',txt:'Verheerung auf das ganze Team, dazu {st}'},
    {k:'imm',ic:'🛡',when:'Ab 50 % HP',txt:'Schild gegen {imm}: Diese Helden machen nur noch 10 % Schaden'},
    {k:'fin',ic:'⚠',when:'Ab 25 % HP',txt:'Kündigt den Endschlag an (3-facher Schaden). Nur mit Abwehr oder Schild zu überstehen'}];
  const trialL=T=>T.u*TRIAL.Lk+TRIAL.Ladd;
  /* Belohnung als reine Beschreibung; first = noch nie bestanden */
  const trialReward=(T,first)=>first?{hero:'el5',gems:TRIAL.first.gems,ess:{[T.el]:TRIAL.first.ess}}
    :{ess:{[T.el]:TRIAL.again.ess},gold:Math.round(TRIAL.again.gold+trialL(T)*TRIAL.again.goldL)};
  /* Belohnungs-Helden: 5★ dieses Elements, Standard, keine Event- oder Sonder-Helden */
  /* ab 0.22: Roster-Helden des Elements (Belohnung auf Stufe TRIAL.heroTier), sonst alle */
  const trialPool=el=>{const l=HEROES.filter(h=>h.el===el&&!h.cat);return l.length?l:HEROES.filter(h=>!h.cat)};

  /* ── Event-Inseln: eine je Element mit ihrem Event-Helden. Zwei Inseln sind je Woche offen, der Fortschritt bleibt erhalten.
       Meilensteine: Held auf seiner Grundstufe, dann direkt in höheren Entwicklungsstufen (tier = Ziel-Sterne über gainHero). ── */
  const ISL={stages:10,perDay:5,open:2,step:4,Lk:.75,Lmin:12,Lstep:7,bossAt:[5,10],
    ms:[{at:3,gems:15},{at:5,tier:5},{at:8,tier:7},{at:10,tier:9,need:150}]};
  const ISLN={glut:'Phönix-Atoll',flut:'Korallenkrone',hain:'Smaragdinsel',sturm:'Donnerklippe',licht:'Sonneninsel',schatten:'Mondschatten-Insel',
    frost:'Raureif-Insel',erde:'Basaltinsel',zeit:'Uhrwerk-Insel',aether:'Sterneninsel',seuche:'Pestinsel'};
  /* Inselheld: ab 0.22 ein Roster-Held des Elements (Abfrage zur Laufzeit, HEROES wird von roster.js ersetzt) */
  const islHero=el=>typeof RST!=='undefined'?RST.heroForEl(el,0).id:EVALL.find(h=>h.el===el).id;
  const ISLANDS=ELS.map(el=>Object.freeze({k:el,el,n:ISLN[el],get hero(){return islHero(el)}}));
  const islOpen=w=>{const n=ISLANDS.length,a=((w%n)+n)%n;return[ISLANDS[a],ISLANDS[(a+ISL.step)%n]]};
  const islL=(stage,cleared)=>Math.max(ISL.Lmin,cleared*ISL.Lk)+stage*ISL.Lstep;   /* stage ab 0 */
  const islBoss=stage=>ISL.bossAt.includes(stage+1);
  /* Darf die Etappe stage (ab 0) gespielt werden? Gesperrt, wenn ein Meilenstein darauf eine Mindeststufe verlangt */
  const islCanRun=(stage,cleared)=>{if(stage>=ISL.stages)return false;const m=ISL.ms.find(x=>x.at===stage+1);return!m||!m.need||cleared>=m.need};
  /* Meilenstein-Belohnung für das erste Erreichen von Etappe at (ab 1), sonst null */
  const islMilestone=at=>ISL.ms.find(x=>x.at===at)||null;
  const islRepeat=stage=>({gems:stage+1>=ISL.stages?3:1});

  /* ── Weltbosse (ab Patch 0.10): vier Schwierigkeitsgrade mit eigenem Fortschritt. „Normal“ ist der bisherige Weltboss (save.wb), die anderen liegen in save.wbs[k].
       Werte von „Normal“ = bisherige Formeln (gleiche Belohnung wie vorher). ── */
  const WB={tries:3,minL:15,Lk:1.05,Lperlv:6,hpMin:20000,hpK:20,hpPerLv:.25,atkK:1.1,
    gold:{per:8,cap:20000},star:{base:5,cap:15,k:60},kill:{gems:20,star:40,itemR:5,itemMin:50}};
  /* t = Grad der gemeinsamen Leiter (diff.js): Normal = Mittel, Albtraum = Extrem. Ultra und Äther ab Patch 4.47 (§98):
     Lmin = Mindest-Gegnerstufe (Äther ist für Teams aus 20★-Helden auf Max-Level), itemR = Stufe des Sieg-Teils, ae = Äther-Voraussetzung. */
  const WB_DIFF=[{k:'leicht',n:'Leicht',t:'leicht',L:.75,hp:.6,rw:.6,need:0},{k:'normal',n:'Normal',t:'mittel',L:1,hp:1,rw:1,need:0},
    {k:'schwer',n:'Schwer',t:'schwer',L:1.3,hp:1.8,rw:1.8,need:80},{k:'albtraum',n:'Albtraum',t:'extrem',L:1.65,hp:3,rw:3,need:200,tal:1},
    {k:'ultra',n:'Ultra',t:'ultra',L:2.1,hp:5,rw:4.5,need:350,tal:1,itemR:7},
    {k:'aether',n:'Äther',t:'aether',L:2.7,hp:8,rw:7,need:0,tal:2,itemR:9,Lmin:900,ae:1}].map(Object.freeze);
  const WB_BOSSES=[['Aetherdrache Vyrm','drache'],['Koloss Gorran','titan'],['Hydra Sseth','hydra'],['Frostwyrm Kryos','drache','frost'],
    ['Erdkoloss Mahrok','titan','erde'],['Chronodämon Tikkar','daemon','zeit'],['Sternenkrake Ozael','kraken','aether'],['Pesthydra Vashgor','hydra','seuche']];
  const wbDiff=k=>WB_DIFF.find(d=>d.k===k)||WB_DIFF[1];
  const wbBoss=lv=>{const b=WB_BOSSES[((lv-1)%WB_BOSSES.length+WB_BOSSES.length)%WB_BOSSES.length];return{n:b[0],t:b[1],el:b[2]||ELS[(lv*5)%ELS.length],lv}};
  const wbOpen=(d,cleared)=>cleared>=d.need;
  const wbL=(cleared,lv,d)=>{const x=(Math.max(WB.minL,cleared*WB.Lk)+lv*WB.Lperlv)*d.L;return d.Lmin?Math.max(d.Lmin,x):x};
  const wbMHP=(tp,lv,d)=>Math.round(Math.max(WB.hpMin,tp*WB.hpK*(1+lv*WB.hpPerLv))*d.hp);
  /* Belohnung je Versuch (Zeit abgelaufen) und für den Sieg; rw skaliert alles, „Normal“ hat rw 1 */
  const wbReward=(dmg,mhp,d)=>({gold:Math.round(Math.min(WB.gold.cap,dmg/WB.gold.per)*d.rw),star:Math.round((WB.star.base+Math.min(WB.star.cap,Math.floor(dmg/Math.max(1,mhp)*WB.star.k)))*d.rw)});
  const wbKill=d=>({gems:Math.round(WB.kill.gems*d.rw),star:Math.round(WB.kill.star*d.rw),itemR:d.itemR||WB.kill.itemR,tal:d.tal||0});

  /* ── Tages-Dungeon (Essenz) und Wirbel-Tore: Schwierigkeiten als Daten (ab Patch 4.47, §98). Leicht/Mittel/Schwer = exakt die
       bisherigen Zahlen aus meta.js (runEss) und world3.js (runVortex). Gegnerstufe dL = f·B + a, beim Äther mindestens min (B = lvBase()).
       ESS: ess = Grundmenge der Tages-Essenz (+0…2 wie bisher), ESS_X = zweite zufällige Essenz.
       VX: m = Belohnungsfaktor, tal = Bonus für talR, tal2 = Chance auf einen zweiten Talisman (talR(8)), gear = Anzahl Teile,
       gb = Bonus für rollItemR. need = geräumte Story-Stufen, ae = Äther-Voraussetzung (diff.js DIFF.AE). ── */
  /* Gegnerstufen-Ausgleich (§121): Extrem/Ultra/Äther der drei Tages-Dungeons kämpfen auf eigener Gegnerstufe lv = [f, a] → f·B + a
       (bei voller Story B = 600: Extrem 3.000, Ultra 4.500, Äther 5.500; Äther mindestens min). f/a/min bleiben die Belohnungsstufe
       (sd.L: Gold, EP, Beute unverändert); dLv liefert die Kampf-Gegnerstufe (Stärke growth und Anzeige „Lv“). */
  const LV_X=Object.freeze([4.9,60]),LV_U=Object.freeze([7.4,60]),LV_A=Object.freeze([9,100]);
  const ESS_DIFF=[{k:'leicht',n:'Leicht',t:'leicht',f:.5,a:2,ess:4,need:0},{k:'mittel',n:'Mittel',t:'mittel',f:.85,a:8,ess:7,need:0},
    {k:'schwer',n:'Schwer',t:'schwer',f:1.1,a:16,ess:12,need:0},{k:'extrem',n:'Extrem',t:'extrem',f:1.35,a:26,lv:LV_X,ess:16,need:120},
    {k:'ultra',n:'Ultra',t:'ultra',f:1.65,a:40,lv:LV_U,ess:22,need:250},{k:'aether',n:'Äther',t:'aether',f:2.3,a:60,min:900,lv:LV_A,ess:30,need:0,ae:1}].map(Object.freeze);
  const ESS_X=Object.freeze({p:.3,n:2});
  const VX_DIFF=[{k:'leicht',n:'Leicht',t:'leicht',f:.5,a:2,m:1,tal:0,tal2:0,gear:1,gb:0,need:0},{k:'mittel',n:'Mittel',t:'mittel',f:.8,a:6,m:1.7,tal:12,tal2:0,gear:2,gb:4,need:0},
    {k:'schwer',n:'Schwer',t:'schwer',f:1.05,a:12,m:2.6,tal:24,tal2:.5,gear:3,gb:8,need:0},{k:'extrem',n:'Extrem',t:'extrem',f:1.3,a:20,m:3.6,tal:36,tal2:.7,gear:3,gb:12,need:120},
    {k:'ultra',n:'Ultra',t:'ultra',f:1.6,a:32,m:4.8,tal:48,tal2:.9,gear:4,gb:16,need:250},{k:'aether',n:'Äther',t:'aether',f:2.3,a:60,min:900,m:6.5,tal:60,tal2:1,gear:4,gb:20,need:0,ae:1}].map(Object.freeze);
  /* Glimmerling-Höhle und Schatzkammer (Nachtrag 4.47, §98): bisher ohne Grad, ihr bisheriger Wert ist jetzt „Mittel“ (exakt gleich).
       GLIM: Gegnerstufe f·B + a, Erfahrung je Glimmerling ×x, Kristalle ×kr (Mittel: ⌈k/2⌉ wie bisher).
       GOLD: Gegnerstufe f·B + a, Gold (1500 + 45·L) ×g. need/min/ae wie oben. */
  const GLIM_DIFF=[{k:'leicht',n:'Leicht',t:'leicht',f:.7,a:0,x:.7,kr:.5,need:0},{k:'mittel',n:'Mittel',t:'mittel',f:1,a:0,x:1,kr:1,need:0},
    {k:'schwer',n:'Schwer',t:'schwer',f:1.25,a:6,x:1.4,kr:1.5,need:0},{k:'extrem',n:'Extrem',t:'extrem',f:1.5,a:14,lv:LV_X,x:1.9,kr:2,need:120},
    {k:'ultra',n:'Ultra',t:'ultra',f:1.8,a:24,lv:LV_U,x:2.5,kr:2.5,need:250},{k:'aether',n:'Äther',t:'aether',f:2.4,a:50,min:900,lv:LV_A,x:3.4,kr:3.5,need:0,ae:1}].map(Object.freeze);
  const GOLD_DIFF=[{k:'leicht',n:'Leicht',t:'leicht',f:.65,a:2,g:.7,need:0},{k:'mittel',n:'Mittel',t:'mittel',f:.9,a:4,g:1,need:0},
    {k:'schwer',n:'Schwer',t:'schwer',f:1.15,a:10,g:1.4,need:0},{k:'extrem',n:'Extrem',t:'extrem',f:1.4,a:18,lv:LV_X,g:1.9,need:120},
    {k:'ultra',n:'Ultra',t:'ultra',f:1.7,a:30,lv:LV_U,g:2.5,need:250},{k:'aether',n:'Äther',t:'aether',f:2.3,a:60,min:900,lv:LV_A,g:3.4,need:0,ae:1}].map(Object.freeze);
  const dOk=(T,d)=>(d|0)>=0&&(d|0)<T.length?d|0:0;
  const dL=(T,d,B)=>{const D=T[dOk(T,d)],x=D.f*B+D.a;return D.min?Math.max(D.min,x):x};
  const dLv=(T,d,B)=>{const D=T[dOk(T,d)];if(!D.lv)return dL(T,d,B);const x=D.lv[0]*B+D.lv[1];return D.min?Math.max(D.min,x):x};
  const dOpen=(D,cleared)=>!!D&&cleared>=(D.need|0);

  /* ── Großjagden (ab Patch 0.10): Wochen-Riese, spürbar größer als normale Bosse (sz), eigene Bühne (camZ zoomt heraus), Punkte und Beute-Stufen. ── */
  const GIANT={tries:2,par:8,hpMin:60000,hpK:52,Ladd:20,Lk:1.05,camZ:.84,szMax:1.6,
    pts:{dmg:.1,spark:300,chain:60,alive:500,kill:8000,turnLeft:2500},
    ms:[6000,15000,30000,60000],msGems:[8,15,25,40],
    loot:[{ess:4},{ess:8,items:1},{ess:12,items:1,tal:1},{ess:18,items:2,tal:1},{ess:26,items:2,tal:2}]};
  const GIANTS=[{n:'Urtitan Kolgrim',t:'titan',el:'erde',sz:1.5},{n:'Abgrundkrake Thalassa',t:'kraken',el:'flut',sz:1.55},{n:'Weltendrache Ignivar',t:'drache',el:'glut',sz:1.6},
    {n:'Frosthydra Vinterhal',t:'hydra',el:'frost',sz:1.5},{n:'Sternenfresser Nul',t:'daemon',el:'aether',sz:1.45},{n:'Zeitkoloss Aeonar',t:'golem',el:'zeit',sz:1.6},
    {n:'Pestwurm Morrax',t:'drache',el:'seuche',sz:1.55},{n:'Sturmriese Thrymm',t:'titan',el:'sturm',sz:1.5}].map(Object.freeze);
  const giantOf=w=>GIANTS[((w%GIANTS.length)+GIANTS.length)%GIANTS.length];
  const giantL=cleared=>Math.max(20,cleared*GIANT.Lk)+GIANT.Ladd;
  const giantHP=tp=>Math.round(Math.max(GIANT.hpMin,tp*GIANT.hpK));
  /* Bosskämpfe (ab 0.11): kein Runden- oder Zeitlimit. Ein Kampf mit Boss endet nur durch Sieg (alle Gegner besiegt),
     Niederlage (alle Helden gefallen) oder Rückzug. turnCap ist die einzige Stelle, die über ein Limit entscheidet. */
  const BOSS={noLimit:true,hint:'Kein Rundenlimit'};
  const HUNT={par:6};
  const isBossStage=sd=>!!sd&&(!!sd.wb||!!sd.hunt||(sd.waves||[]).some(w=>(w||[]).some(f=>!!f&&!!f.boss)));
  const turnCap=sd=>!sd||(BOSS.noLimit&&isBossStage(sd))?0:Math.max(0,sd.turnLimit|0);
  /* Tempo-Bonus statt Restrunden: Runden unter der Richtzahl par zählen beim Sieg */
  const speedLeft=(turn,par)=>Math.max(0,par-turn+1);
  /* Punkte: Teile einzeln (für die Anzeige) und Summe */
  const giantParts=o=>{const P=GIANT.pts,a=[['Schaden',Math.round(o.dmg*P.dmg)],['Gleichklang ×'+o.sparks,o.sparks*P.spark],['Längste Kette '+o.chain,o.chain*P.chain],['Überlebende Helden '+o.alive,o.alive*P.alive]];
    if(o.killed)a.push(['Riese gefällt!',P.kill+Math.max(0,o.turnsLeft)*P.turnLeft]);return a};
  const giantScore=o=>giantParts(o).reduce((s,p)=>s+p[1],0);
  const giantTier=sc=>GIANT.ms.filter(m=>sc>=m).length;      /* 0 … 4 */
  const giantLoot=tier=>GIANT.loot[Math.max(0,Math.min(GIANT.loot.length-1,tier))];
  /* neue Wochenziele: von bisher erreicht (msDone) bis zur neuen Bestleistung */
  const giantNewMs=(msDone,best)=>{const out=[];for(let i=msDone;i<GIANT.ms.length&&best>=GIANT.ms[i];i++)out.push({i,pts:GIANT.ms[i],gems:GIANT.msGems[i]});return out};

  return{EVD,NEWEV,EVALL,get NSTD(){return HEROES.filter(h=>!h.cat).length},islHero,TRIAL,TRIALS,MECH,trialL,trialReward,trialPool,ISL,ISLANDS,islOpen,islL,islBoss,islCanRun,islMilestone,islRepeat,
    BOSS,HUNT,isBossStage,turnCap,speedLeft,WB,WB_DIFF,WB_BOSSES,ESS_DIFF,ESS_X,VX_DIFF,GLIM_DIFF,GOLD_DIFF,dOk,dL,dLv,dOpen,wbDiff,wbBoss,wbOpen,wbL,wbMHP,wbReward,wbKill,GIANT,GIANTS,giantOf,giantL,giantHP,giantParts,giantScore,giantTier,giantLoot,giantNewMs}})();
