/* Tests für die Spielmodi (ab Patch 0.9): Wächterprüfungen für alle 11 Elemente, Event-Inseln mit höheren Entwicklungsstufen.
   Aufruf: node tests/modi.js <www-Ordner>   – braucht keinen Browser. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www');
const ctx={console,Math};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8')+'\n',ctx,{filename:f});
vm.runInContext('this.__H=HEROES;this.__M=MODES;this.__E=ELS;this.__R=REGIONS;this.__NH=NH',ctx);
const H=ctx.__H,M=ctx.__M,ELS=ctx.__E,REG=ctx.__R;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};

/* 1) IDs: bestehende Helden unverändert, neue Event-Helden hinten */
ok(ctx.__NH===866,'866 Standard-Helden aus data.js');
ok(H.slice(360,366).every(h=>h.ex&&h.r===5),'alte Event-Helden 360–365 unverändert');
const so=H.filter(h=>h.cat==='sonder');ok(so.length===198&&so[0].id===866&&so[197].id===1063,'Sonder-Helden behalten die IDs 866–1063');
ok(M.NEWEV.length===5&&M.NEWEV.map(h=>h.id).join()==='1064,1065,1066,1067,1068','neue Event-Helden 1064–1068');
ok(H.every((h,i)=>h.id===i),'ID = Position für alle Helden');
const keys=Object.keys(H[360]).sort().join();for(const h of M.NEWEV){ok(Object.keys(h).filter(k=>k!=='nw').sort().join()===keys,'Event-Held '+h.name+' hat dieselben Felder');ok(h.ex===1&&!h.cat&&h.r===5,'Event-Held '+h.name+' ist 5★ Event');ok(h.look&&h.art&&h.lead,'Aussehen/Kunst/Anführer '+h.name)}
ok(M.EVALL.length===11&&ELS.every(e=>M.EVALL.filter(h=>h.el===e).length===1),'genau ein Event-Held je Element');
ok(M.NSTD===H.filter(h=>!h.cat).length&&M.NSTD===871,'Standard-Zahl für das Lexikon (871)');
/* Zweites Laden ergibt dieselben Helden (fester Zufallsstrom) */
{const c2={console,Math};vm.createContext(c2);for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8')+'\n',c2);
 vm.runInContext('this.__H=HEROES',c2);ok(JSON.stringify(c2.__H.slice(1064))===JSON.stringify(H.slice(1064)),'Event-Helden sind deterministisch')}

/* 2) Wächterprüfungen */
const T=M.TRIALS;ok(T.length===11,'11 Wächterprüfungen');
ok(ELS.every(e=>T.filter(t=>t.el===e).length===1),'je Element genau eine Prüfung');
const legacy=[['hain',0,'golem',20],['glut',1,'drache',45],['flut',2,'ritter',75],['sturm',3,'drache',110],['licht',4,'ritter',150],['schatten',5,'hydra',200]];
legacy.forEach(([el,reg,t,u],i)=>ok(T[i].el===el&&T[i].reg===reg&&T[i].t===t&&T[i].u===u,'bisherige Prüfung '+i+' unverändert (Spielstand save.trial['+i+'])'));
for(let i=1;i<T.length;i++)ok(T[i].u>T[i-1].u,'Freischaltung steigt ('+T[i].el+')');
for(const t of T){ok(REG[t.reg]&&REG[t.reg][1]===t.el,'Region passt zum Element '+t.el);ok(Object.isFrozen(t),'Prüfung unveränderlich '+t.el);
  const pool=M.trialPool(t.el);ok(pool.length>0&&pool.every(h=>h.r===5&&h.el===t.el&&!h.ex&&!h.cat),'Belohnungs-Pool '+t.el+' ('+pool.length+')');
  const f=M.trialReward(t,true),a=M.trialReward(t,false);ok(f.hero==='el5'&&f.gems===50&&f.ess[t.el]===20,'Erstbelohnung '+t.el);ok(!a.hero&&a.ess[t.el]===8&&a.gold>2000,'Wiederholung '+t.el);
  ok(M.trialL(t)===t.u*1.25+15,'Gegnerstufe wie bisher '+t.el)}
ok(M.MECH.length===3&&M.MECH.every(m=>m.ic&&m.when&&m.txt),'drei Muster-Bausteine');

/* 3) Event-Inseln */
const I=M.ISLANDS;ok(I.length===11&&ELS.every(e=>I.filter(x=>x.el===e).length===1),'eine Insel je Element');
for(const x of I){const h=H[x.hero];ok(h&&h.ex&&h.el===x.el,'Insel '+x.n+' vergibt den Event-Helden ihres Elements');ok(!!x.n,'Insel hat Namen')}
const seen=new Set();for(let w=0;w<200;w++){const o=M.islOpen(w);ok(o.length===2&&o[0]!==o[1],'zwei verschiedene Inseln in Woche '+w);o.forEach(x=>seen.add(x.k));ok(M.islOpen(w)[0]===o[0],'Wochenauswahl deterministisch')}
ok(seen.size===11,'jede Insel kommt regelmäßig');
ok(M.islOpen(-3).length===2,'auch negative Wochenzahl sicher');
for(let s=1;s<M.ISL.stages;s++)ok(M.islL(s,100)>M.islL(s-1,100),'Etappen werden schwerer');
ok(M.islL(0,0)===M.ISL.Lmin,'Mindeststufe auf leerem Spielstand');
const ms=M.ISL.ms;for(let i=1;i<ms.length;i++)ok(ms[i].at>ms[i-1].at,'Meilensteine aufsteigend');
const tiers=ms.filter(m=>m.tier).map(m=>m.tier);ok(tiers.length>=3&&tiers.every((t,i)=>!i||t>tiers[i-1]),'Stufen-Meilensteine steigen ('+tiers+')');
ok(tiers[0]===5&&tiers[tiers.length-1]>=9&&tiers.every(t=>t<=14),'erst Grundstufe, später direkt höhere Stufen bis höchstens 14');
ok(M.islMilestone(5).tier===5&&M.islMilestone(8).tier===7&&M.islMilestone(10).tier===9&&M.islMilestone(4)===null,'Meilenstein-Nachschlag');
ok(M.islCanRun(0,0)&&M.islCanRun(8,0)&&!M.islCanRun(9,149)&&M.islCanRun(9,150)&&!M.islCanRun(10,999),'Sperre der letzten Etappe und Ende');
ok(M.islBoss(4)&&M.islBoss(9)&&!M.islBoss(0),'Boss auf Etappe 5 und 10');
ok(M.islRepeat(9).gems>M.islRepeat(3).gems,'Wiederholung der letzten Etappe lohnt mehr');

/* 3b) Weltbosse: Schwierigkeitsgrade (ab Patch 0.10) */
const D=M.WB_DIFF;ok(D.length===4&&D.map(d=>d.k).join()==='leicht,normal,schwer,albtraum','vier Schwierigkeitsgrade');
for(let i=1;i<D.length;i++){ok(D[i].L>D[i-1].L&&D[i].hp>D[i-1].hp&&D[i].rw>D[i-1].rw,'Grad '+D[i].n+': stärker, mehr HP, mehr Belohnung');ok(D[i].need>=D[i-1].need,'Freischaltung steigt')}
const N=M.wbDiff('normal');ok(N.L===1&&N.hp===1&&N.rw===1&&N.need===0,'Normal = bisheriger Weltboss');ok(M.wbDiff('gibtsnicht')===N,'unbekannter Grad = Normal');
/* Normal rechnet exakt wie vorher */
for(const [cl,lv] of [[0,1],[50,2],[300,7]])ok(M.wbL(cl,lv,N)===Math.max(15,cl*1.05)+lv*6,'Normal: Stufe wie bisher');
for(const [tp,lv] of [[100,1],[5000,3],[80000,9]])ok(M.wbMHP(tp,lv,N)===Math.round(Math.max(20000,tp*20*(1+lv*.25))),'Normal: HP wie bisher');
for(const [dmg,mhp] of [[0,20000],[9999,20000],[500000,30000]]){const r=M.wbReward(dmg,mhp,N);ok(r.gold===Math.min(20000,Math.round(dmg/8))&&r.star===5+Math.min(15,Math.floor(dmg/Math.max(1,mhp)*60)),'Normal: Belohnung wie bisher ('+dmg+')')}
{const k=M.wbKill(N);ok(k.gems===20&&k.star===40&&k.itemR===5&&!k.tal,'Normal: Sieg-Belohnung wie bisher')}
for(let i=1;i<D.length;i++){ok(M.wbReward(10000,50000,D[i]).gold>=M.wbReward(10000,50000,D[i-1]).gold,'mehr Gold auf höherem Grad');ok(M.wbKill(D[i]).gems>M.wbKill(D[i-1]).gems,'mehr Juwelen für den Sieg');ok(M.wbMHP(5000,3,D[i])>M.wbMHP(5000,3,D[i-1]),'mehr HP')}
ok(M.wbKill(D[3]).tal===1,'Albtraum gibt einen Talisman');
ok(M.wbOpen(D[0],0)&&M.wbOpen(N,0)&&!M.wbOpen(D[2],79)&&M.wbOpen(D[2],80)&&!M.wbOpen(D[3],199),'Freischaltung Schwer 80, Albtraum 200');
ok(M.WB_BOSSES.length===8&&M.WB_BOSSES.slice(0,3).map(b=>b[0]).join()==='Aetherdrache Vyrm,Koloss Gorran,Hydra Sseth','acht Weltbosse, die bisherigen drei zuerst');
for(let lv=1;lv<=3;lv++){const w=M.wbBoss(lv);ok(w.el===ELS[(lv*5)%ELS.length]&&w.lv===lv,'bisherige Weltbosse behalten ihr Element (Lv '+lv+')')}
for(let lv=1;lv<=40;lv++){const w=M.wbBoss(lv);ok(!!w.n&&ELS.includes(w.el)&&ctx.__H&&['drache','titan','hydra','daemon','kraken'].includes(w.t),'Weltboss Lv '+lv+' gültig')}
ok(new Set(M.WB_BOSSES.filter(b=>b[2]).map(b=>b[2])).size===5,'neue Weltbosse decken die 5 neuen Elemente ab');

/* 3c) Großjagd: größere Bosse, Punkte, Beute */
const GI=M.GIANTS;ok(GI.length>=6&&new Set(GI.map(g=>g.el)).size===GI.length,'Riesen mit verschiedenen Elementen');
for(const g of GI){ok(g.sz>1.3&&g.sz<=M.GIANT.szMax,'Riese '+g.n+' ist spürbar größer, aber begrenzt ('+g.sz+')');ok(['titan','kraken','drache','hydra','daemon','golem'].includes(g.t)&&ELS.includes(g.el),'Riese '+g.n+' hat gültigen Typ/Element');ok(Object.isFrozen(g),'Riese unveränderlich')}
for(let w=0;w<30;w++)ok(M.giantOf(w)===GI[w%GI.length]&&M.giantOf(-w-1),'Riese der Woche '+w);
ok(M.GIANT.camZ<1&&M.GIANT.camZ>=.75,'Bühne zoomt heraus, aber nicht zu weit');
ok(M.giantHP(0)===M.GIANT.hpMin&&M.giantHP(10000)===10000*M.GIANT.hpK,'Riesen-HP mit Mindestwert');
ok(M.giantHP(1000)>=M.GIANT.hpMin,'Riese zäher als die Bestienjagd-Untergrenze');
const base={dmg:100000,sparks:3,chain:8,alive:4,killed:false,turnsLeft:0};
ok(M.giantScore(base)===10000+900+480+2000,'Punkte zählen Schaden, Gleichklang, Kette, Überlebende');
ok(M.giantScore({...base,killed:true,turnsLeft:3})===M.giantScore(base)+8000+3*2500,'Sieg-Bonus mit übrigen Runden');
ok(M.giantParts(base).length===4&&M.giantParts({...base,killed:true,turnsLeft:1}).length===5,'Punkte-Teile für die Anzeige');
ok(M.giantScore({...base,killed:true,turnsLeft:-2})===M.giantScore(base)+8000,'negative Restrunden zählen nicht');
ok(M.giantTier(0)===0&&M.giantTier(6000)===1&&M.giantTier(59999)===3&&M.giantTier(1e9)===4,'Beute-Stufen');
for(let t=1;t<=4;t++){const a=M.giantLoot(t),b=M.giantLoot(t-1);ok(a.ess>b.ess&&(a.items||0)>=(b.items||0)&&(a.tal||0)>=(b.tal||0),'mehr Beute auf Stufe '+t)}
ok(M.giantLoot(99)===M.giantLoot(4)&&M.giantLoot(-1)===M.giantLoot(0),'Beute-Stufe begrenzt');
ok(M.giantNewMs(0,5000).length===0&&M.giantNewMs(0,16000).length===2&&M.giantNewMs(2,16000).length===0&&M.giantNewMs(2,70000).map(m=>m.i).join()==='2,3','Wochenziele nur einmal');

/* 4) Einbindung (Quelltext): Spiel nutzt die Daten, gainHero bekommt die Stufe */
const G=fs.readFileSync(path.join(dir,'game.js'),'utf8'),Me=fs.readFileSync(path.join(dir,'meta.js'),'utf8'),IX=fs.readFileSync(path.join(dir,'index.html'),'utf8');
ok(/gainHero\(Rw\.hero,Rw\.heroTier\)/.test(G),'Belohnung vergibt Helden mit Stufe');
ok(/const TRIALS=MODES\.TRIALS/.test(Me)&&!/h\.id<360/.test(Me),'Prüfungen aus modes.js, kein fester ID-Bereich');
ok(IX.indexOf('sonder.js')<IX.indexOf('modes.js')&&IX.indexOf('modes.js')<IX.indexOf('game.js'),'Ladereihenfolge sonder → modes → game');
ok(/sd\.wbS\|\|save\.wb/.test(G)&&/\*f\.sz\}\}/.test(G)&&/sd&&sd\.camZ\|\|1/.test(G),'Kampf liest Weltboss-Stand, Größe und Bühne aus den Daten');
ok(/wbS:S/.test(Me)&&/sz:g\.sz/.test(Me)&&/camZ:MODES\.GIANT\.camZ/.test(Me),'Abenteuer übergibt Stand, Größe und Zoom');
ok(!/\bNH\b/.test(Me.replace(/\/\*[\s\S]*?\*\//g,'')),'Lexikon zählt nicht mehr über NH');

console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0);
