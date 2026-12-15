/* Siehe CLAUDE.md · Prüft die Prestige-Konfiguration (tiers.js) ohne Browser.  Start: node tests/stufen.js [Ordner mit den Skripten, Standard www] */
const vm=require('vm'),fs=require('fs'),path=require('path');
const dir=process.argv[2]||path.join(__dirname,'..','www');
const ctx={Math,console,navigator:{},document:{},window:{}};vm.createContext(ctx);
for(const f of['progression.js','data.js','rates.js','tiers.js'])vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx,{filename:f});
vm.runInContext('this.X={TIERS,TIER_CFG,TIER_QUALITY,RAR,ELEM,ELS,SUMMON,rateCheck,rateTotal}',ctx);
const {TIERS,TIER_CFG,TIER_QUALITY,RAR,ELEM,ELS,SUMMON,rateCheck,rateTotal}=ctx.X;
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('FEHLER:',m)}};

/* 1) Jede Stufe 1–14 hat Name und Farbe, jede Prestige-Stufe Palette, Schichten und Grenzen */
for(let t=1;t<=14;t++){ok(RAR[t]&&RAR[t].n&&RAR[t].c,'RAR['+t+'] unvollständig');ok(!!TIER_CFG[t],'TIER_CFG['+t+'] fehlt')}
for(let t=10;t<=14;t++){const c=TIER_CFG[t];ok(c.n===RAR[t].n,'Name Stufe '+t+' nicht aus einer Quelle');ok(c.pal&&c.pal.main&&c.pal.deep&&c.pal.acc&&c.pal.edge&&c.pal.glow,'Palette '+t);
  ok(Array.isArray(c.layers)&&['seal','aura'].every(l=>c.layers.includes(l)),'Pflicht-Schichten Siegel/Aura '+t);
  /* ab 0.21 B: keine Krone, kein Heiligenschein, keine Zacken-Aufbauten, keine Prestige-Flügel (Flügel bleiben ab 9 gleich, wingfx.js), keine Begleiter, kein Waffen-Saum, keine Lichtsäule */
  ok(['crest','halo','sig','flow','wings','wfx','streak'].every(l=>!c.layers.includes(l)),'keine Krone/Aufbauten/Flügel auf Stufe '+t);
  ok(c.layers.includes('orbit')===(t>=11)&&(t<11||(c.orbit&&c.orbit.n>=2)),'Begleiter-Schicht (orbit) ab Stufe 11 aktiv (Patch 4.13), Stufe 10 ohne');
  ok(c.lim&&c.lim.auraA>0&&c.lim.auraA<=.9,'Aura-Deckkraft '+t);ok(c.lim.orbit>=0&&c.lim.orbit<=6,'Begleiter ≤ 6 (Stufe '+t+')');
  ok(c.wing&&c.wing.n>=5&&c.wing.rows>=1&&c.wing.rows<=3,'Flügel '+t);ok(!!c.sig&&!!c.seal,'Aufbau und Siegel '+t);
  ok(!c.orbit||c.orbit.n<=c.lim.orbit||c.orbit.kind==='arc','Begleiterzahl passt zur Grenze '+t)}
/* Jede Stufe hat eigene Formen: Aufbau, Siegel und Hauptfarbe sind paarweise verschieden */
for(const key of['sig','seal']){const v=[10,11,12,13,14].map(t=>TIER_CFG[t][key]);ok(new Set(v).size===5,key+' je Stufe verschieden: '+v)}
ok(new Set([10,11,12,13,14].map(t=>TIER_CFG[t].pal.main)).size===5,'Hauptfarben verschieden');
ok(TIER_CFG[12].wing.kind==='crystal'&&TIER_CFG[11].wing.kind==='feather','Flügelform Stufe 12 Kristall, sonst Federn');
/* Formen-Steigerung: Krone/Wappen ab Stufe 11 je Stufe eigen, Zacken, Strömungen, Lichtbalken und Waffen-Saum steigen mit der Stufe */
const crests=[11,12,13,14].map(t=>TIER_CFG[t].crest);ok(!TIER_CFG[10].crest&&new Set(crests).size===4&&crests.every(Boolean),'Krone/Wappen Stufe 11–14 je eigen: '+crests);
ok([10,11,12,13,14].every(t=>!TIER_CFG[t].layers.includes('crest')),'keine Krone auf Stufe 10–14 (ab 0.21 B)');
const nondec=(key,from)=>{const v=[10,11,12,13,14].map(t=>TIER_CFG[t][key]||0);for(let i=1;i<v.length;i++)ok(v[i]>=v[i-1],key+' steigt mit der Stufe: '+v);return v};
const fl=nondec('flow'),st=nondec('streak'),sp=nondec('spikes'),wf=nondec('wfx');
ok(fl[4]>fl[0]&&st[4]>st[1]&&sp[4]>sp[2]&&wf[4]>wf[0],'Stufe 14 hat jeweils die meisten Formen');ok(!TIER_CFG[10].spikes&&!TIER_CFG[11].spikes&&TIER_CFG[10].streak>0&&TIER_CFG[14].streak>TIER_CFG[10].streak,'Stufe 10 und 11 ohne Siegel-Zacken, Lichtstreifen steigen von Stufe 10 (Patch 4.13)');
ok(TIER_CFG[14].streak<=12&&TIER_CFG[14].flow<=6&&TIER_CFG[14].wfx<=8&&TIER_CFG[14].spikes<=32,'Formen-Obergrenzen (Leistung)');
const expectNames=['Ewig','Kosmisch','Transzendent','Unendlich','Allmächtig'];
for(let i=0;i<5;i++)ok(RAR[10+i].n===expectNames[i],'Name '+(10+i)+': '+RAR[10+i].n);
console.log('1) Namen/Paletten/Grenzen geprüft');

/* 2) Stufen 1–9 bleiben unberührt: keine Prestige-Schichten, Plan inaktiv */
for(let t=1;t<=9;t++)for(const el of ELS)for(let q=0;q<3;q++){const p=TIERS.plan(t,el,q);ok(!p.active&&p.layers.length===0,'Stufe '+t+' darf keine Schichten haben')}
console.log('2) Stufe 1–9 ohne Prestige-Schichten (alle Elemente, alle Grafikstufen)');

/* 3) Grafikstufen: Hoch ⊇ Mittel ⊇ Sparsam, Sparsam nur Siegel, ohne Funken und Bewegung */
for(let t=10;t<=14;t++)for(const el of ELS){const a=TIERS.plan(t,el,0),b=TIERS.plan(t,el,1),c=TIERS.plan(t,el,2);
  ok(b.layers.every(l=>a.layers.includes(l))&&c.layers.every(l=>b.layers.includes(l)),'Schichten Hoch ⊇ Mittel ⊇ Sparsam '+t+el);
  ok(c.layers.join()==='seal'&&c.pulse===0,'Sparsam nur Siegel, ohne Bewegung '+t+el);ok(!b.layers.includes('orbit'),'Mittel ohne Begleiter '+t+el)
  for(const l of['flow','streak','crest','wfx'])if(TIER_CFG[t].layers.includes(l))ok(b.layers.includes(l)&&a.layers.includes(l)&&!c.layers.includes(l),'Schicht '+l+' auf Hoch und Mittel, nicht auf Sparsam '+t+el)}
console.log('3) Grafikstufen Hoch/Mittel/Sparsam gestaffelt');

/* 4) Kontrast: für alle 11 Elemente × 5 Stufen eine Kontrastkante, Leuchten bei ähnlicher Farbe gedämpft */
let low=0;for(let t=10;t<=14;t++)for(const el of ELS){const p=TIERS.plan(t,el,0);ok(p.con&&p.con.edgeCol&&p.con.edgeA>=.6&&p.con.glowMul>0,'Kontrast '+t+el);if(p.con.glowMul<1)low++}
console.log('4) Kontrastkante für',ELS.length,'Elemente ×5 Stufen; gedämpft bei ähnlicher Farbe:',low,'Fälle');

/* 5) Plan-Cache hat festes Limit und gibt gleiche Pläne wieder zurück */
const p1=TIERS.plan(12,'glut',0),p2=TIERS.plan(12,'glut',0);ok(p1===p2,'Plan wird wiederverwendet');
for(let i=0;i<5000;i++)TIERS.plan(10+i%5,ELS[i%ELS.length],i%3);ok(TIERS.size()<=200,'Plan-Cache über Limit: '+TIERS.size());
console.log('5) Plan-Cache begrenzt: höchstens',TIERS.size(),'Einträge');

/* 6) Beschwörungsraten */
const rc=rateCheck();console.log('6) Raten: Summe',rateTotal(SUMMON.weights),'→',JSON.stringify(rc.warn));
console.log(bad?'FEHLER: '+bad:'ALLES OK');process.exit(bad?1:0);
