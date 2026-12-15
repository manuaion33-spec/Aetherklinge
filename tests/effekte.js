/* Effekt-Matrix (ab Patch 0.12): 11 Elemente × 4 Effekt-Typen × 5 Stufen, Pools mit festen Budgets.
   Aufruf: node tests/effekte.js <www-Ordner>   – braucht keinen Browser (Zeichnen wird mit einer Attrappe geprüft). */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www');
const src=f=>fs.readFileSync(path.join(dir,f),'utf8');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
/* Umgebung: Daten + Zeichenteil ohne Browser. GQ = Grafikstufe. */
const ctx={console,Math:Object.create(Math),GQ:0};vm.createContext(ctx);
vm.runInContext(src('progression.js')+'\n'+src('data.js')+'\n'+src('vfxdata.js')+'\n'+src('vfx.js')+'\nthis.__D=VFXD;this.__V=VFX;this.__E=ELS;',ctx);
const D=ctx.__D,V=ctx.__V,ELS=ctx.__E;
const HEX=/^#[0-9a-f]{6}$/i;

/* 1) Zuordnung: alle 11 Elemente und 4 Effekt-Typen */
ok(D.TYPES.join()==='dmg,heal,debuff,shield','vier Effekt-Typen');
ok(D.ELK.length===11&&ELS.every(e=>D.EL[e]),'alle 11 Spiel-Elemente haben ein Muster');
ok(D.ELK.every(e=>ELS.includes(e)),'keine Muster für unbekannte Elemente');
const uniq=k=>new Set(D.ELK.map(e=>D.EL[e][k])).size===D.ELK.length;
ok(uniq('px'),'jedes Element hat eine eigene Pixel-Form');
ok(uniq('mv'),'jedes Element hat ein eigenes Bewegungsmuster');
ok(uniq('glyph'),'jedes Element hat eine eigene Glyphe');
ok(new Set(D.ELK.map(e=>D.EL[e].pal.join())).size===11,'jedes Element hat eine eigene Palette');
for(const e of D.ELK){const P=D.EL[e].pal;ok(P.length===4&&P.every(c=>HEX.test(c)),e+': vier Farben als #rrggbb');
  const lum=c=>{const v=parseInt(c.slice(1),16);return .3*(v>>16)+.59*((v>>8)&255)+.11*(v&255)};ok(lum(P[0])<lum(P[3]),e+': Palette von dunkel nach hell')}
const T=D.TYPE;ok(new Set(D.TYPES.map(t=>T[t].dir)).size===4,'jeder Effekt-Typ hat eine eigene Richtung');
ok(new Set(D.TYPES.map(t=>T[t].ring)).size===4,'jeder Effekt-Typ hat eine eigene Ring-Art');
ok(T.heal.grav<0&&T.debuff.grav>0&&T.dmg.phases.includes('impact')&&T.shield.phases.includes('frame'),'Grundformen: Heilung steigt, Schwächung fällt, Schaden schlägt ein, Schild rahmt');
let plans=0;for(const t of D.TYPES)for(const e of D.ELK)for(let l=1;l<=D.MAXLV;l++){const p=D.plan(t,e,l);if(p&&p.type===t&&p.el===e&&p.lvl===l)plans++}
ok(plans===4*11*5,'Plan für jede Kombination aus Typ, Element und Stufe ('+plans+')');
ok(D.plan('dmg','unbekannt',3).el==='licht'&&D.plan('dmg','glut',99).lvl===5&&D.plan('dmg','glut',-2).lvl===1,'ungültige Eingaben werden sicher abgefangen');
ok(D.typeOfStatus('brand',false)==='debuff'&&D.typeOfStatus('shld',true)==='shield'&&D.typeOfStatus('reg',true)==='heal'&&D.typeOfStatus('kont',true)===null,'Status → Effekt-Typ');

/* 2) Stufen: höhere Kunst und Entwicklungsstufe = reichere Muster */
ok(D.level(1,'art')===1&&D.level(14,'leg')===5&&D.level(14,'ult')===5,'Stufe 1 für Grundkunst, Stufe 5 für Ultra/Legendär auf hoher Stufe');
const KO=['art','sig','ult'];
for(const k of KO)for(let er=1;er<14;er++)ok(D.level(er+1,k)>=D.level(er,k),'Stufe steigt nicht fallend mit der Entwicklungsstufe ('+k+' '+er+')');
for(let er=1;er<=14;er++)ok(D.level(er,'art')<=D.level(er,'sig')&&D.level(er,'sig')<=D.level(er,'ult'),'Kunst ≤ Signatur ≤ Ultra (Stufe '+er+')');
ok(D.level(5,'art')>D.level(4,'art')&&D.level(11,'art')>D.level(10,'art'),'Sprünge bei 5★, 8★ und 11★');
const F=['count','phases','rings','shards','glyphN','second','crown','pxSize','life'];
for(const t of D.TYPES)for(const e of D.ELK)for(let l=1;l<D.MAXLV;l++){const a=D.plan(t,e,l),b=D.plan(t,e,l+1);
  ok(F.every(k=>b[k]>=a[k]),`${t}/${e}: Stufe ${l+1} hat nirgends weniger als Stufe ${l}`);
  ok(['phases','rings','shards','glyphN','second','crown','pxSize'].some(k=>b[k]>a[k]),`${t}/${e}: Stufe ${l+1} bringt eine neue Schicht, nicht nur mehr Teilchen`)}
ok(D.plan('dmg','glut',5).phases>D.plan('dmg','glut',1).phases+1,'Stufe 5 hat mindestens zwei Phasen mehr als Stufe 1');
for(let q=0;q<3;q++)ok(D.countFor(D.plan('dmg','glut',5),q)<=D.BUDGET.pool[q],'Teilchen einer Quelle passen ins Budget (Grafikstufe '+q+')');

/* 3) Ablauf: Ereignis → Quelle → Teilchen → alles läuft sauber aus */
const fakeC={globalAlpha:1,fillStyle:'',globalCompositeOperation:'',imageSmoothingEnabled:true,calls:0,fillRect(){this.calls++},drawImage(){this.calls++},save(){},restore(){}};
const U=(x,y)=>({at:[x,y,1]});
const run=(sec,dt)=>{for(let t=0;t<sec;t+=dt)V.draw(fakeC,dt)};
V.reset();V.resetStats();
for(const t of D.TYPES)V.emit(t,'frost',3,U(100,300),U(300,300));
ok(V.stats().events===4,'vier Ereignisse im Ring');
V.step(1/60);let s=V.stats();ok(s.events===0&&s.emitters===4,'Ereignisse werden zu Quellen');
run(.3,1/60);s=V.stats();ok(s.particles>0&&s.shapes>0&&fakeC.calls>0,'Teilchen und Formen entstehen und werden gezeichnet');
run(3,1/60);s=V.stats();ok(s.emitters===0&&s.particles===0&&s.shapes===0,'nach dem Ablauf ist alles wieder frei');
ok(V.emit('falsch','glut',1,U(0,0),U(0,0))===false,'unbekannter Typ wird abgelehnt');
V.emit('dmg','glut',2,null,null);V.step(1/60);ok(V.stats().emitters===0,'Ereignis ohne Einheit startet nichts');
/* Ziel ohne Quelle (Heilung, Schild): startet am Ziel */
V.emit('heal','licht',1,null,U(50,50));V.step(1/60);ok(V.stats().emitters===1,'Heilung ohne Quelle startet am Ziel');run(3,1/60);
/* Große Bildzeit wird begrenzt, null/negativ ändert nichts */
V.emit('dmg','glut',5,U(0,0),U(100,0));V.step(5);ok(V.stats().emitters===1,'eine riesige Bildzeit (5 s) springt nicht über den ganzen Ablauf');V.step(-1);V.step(0);run(3,1/60);

/* 4) Pools und Budgets: nie mehr als erlaubt, keine neuen Objekte */
const ids0=V._pools.PP.slice(),sh0=V._pools.SH.slice(),em0=V._pools.EM.slice();
for(let q=0;q<3;q++){ctx.GQ=q;V.reset();V.resetStats();let maxP=0,maxS=0,maxE=0;
  for(let k=0;k<600;k++){V.emit(D.TYPES[k%4],D.ELK[k%11],5,U(k%300,200),U(300,200));if(k%3===0){V.draw(fakeC,1/60);const t=V.stats();maxP=Math.max(maxP,t.particles);maxS=Math.max(maxS,t.shapes);maxE=Math.max(maxE,t.emitters)}}
  run(4,1/60);const t=V.stats();
  ok(maxP<=D.BUDGET.pool[q]&&t.peakP<=D.BUDGET.pool[q],`Grafikstufe ${q}: Teilchen höchstens ${D.BUDGET.pool[q]} (Spitze ${t.peakP})`);
  ok(maxS<=D.BUDGET.shapes[q]&&t.peakS<=D.BUDGET.shapes[q],`Grafikstufe ${q}: Formen höchstens ${D.BUDGET.shapes[q]} (Spitze ${t.peakS})`);
  ok(maxE<=D.BUDGET.emitters[q],`Grafikstufe ${q}: Quellen höchstens ${D.BUDGET.emitters[q]} (Spitze ${maxE})`);
  ok(t.dropEv+t.dropEm>0,`Grafikstufe ${q}: Überzählige Ereignisse werden verworfen statt gestaut`);
  ok(t.particles===0&&t.shapes===0&&t.emitters===0,`Grafikstufe ${q}: danach alles frei`)}
ctx.GQ=0;
const p=V.stats().poolLen;ok(p[0]===D.BUDGET.pool[0]&&p[1]===D.BUDGET.shapes[0]&&p[2]===D.BUDGET.emitters[0]&&p[3]===D.BUDGET.events,'Pools haben genau die feste Größe ('+p.join('/')+')');
ok(V._pools.PP.every(o=>ids0.includes(o))&&V._pools.SH.every(o=>sh0.includes(o))&&V._pools.EM.every(o=>em0.includes(o)),'nach 1800 Ereignissen nur dieselben Objekte (wiederverwendet, keine neuen)');
ok(V.VGLY.size===0||V.VGLY.size<=11,'Glyphen-Speicher höchstens 11 Einträge');

/* 5) Trennung von Spiel und Darstellung */
const real=Math.random;let used=0;ctx.Math.random=()=>{used++;return real()};
V.reset();for(let k=0;k<40;k++)V.emit(D.TYPES[k%4],D.ELK[k%11],1+k%5,U(0,0),U(200,0));run(2,1/60);
ok(used===0,'Effekte verbrauchen nie den Spiel-Zufall (Math.random)');
const VS=src('vfx.js'),a=VS.indexOf('BILD-SCHLEIFE: ab hier'),b=VS.indexOf('ENDE BILD-SCHLEIFE'),loop=VS.slice(a,b);
ok(a>0&&b>a,'Bild-Schleife ist markiert');
for(const [re,m] of [[/\bnew\s/,'new'],[/=>/,'Pfeilfunktion'],[/\.push\(/,'push'],[/\.filter\(|\.map\(|\.slice\(|\.concat\(/,'filter/map/slice'],[/Math\.random/,'Math.random'],[/document\./,'DOM']])
  ok(!re.test(loop),'Bild-Schleife ohne '+m);
ok(!/\b(hp|mhp|gauge|gems|gold|save)\s*[+\-*]?=/.test(VS)&&!/\.(hp|mhp|gauge|dead|st)\s*=/.test(VS),'vfx.js verändert keinen Spielzustand');
const DS=src('vfxdata.js');ok(!/document|canvas|Math\.random|fillRect/.test(DS),'vfxdata.js ist reine Daten-Rechnung');
const G=src('game.js');
ok(/VFX\.emit\(t,h\.el,(Math\.min\(5,)?VFXD\.level\(h\.er,artKind\)[^,]*,h,u\)/.test(G),'Kampflogik meldet Typ, Element, Stufe, Quelle, Ziel');
ok((G.match(/vfxE\('dmg'/g)||[]).length>=4&&/vfxE\('heal'/.test(G)&&/vfxE\('shield'/.test(G)&&/typeOfStatus\(sk/.test(G),'alle vier Effekt-Typen werden aus der Logik gemeldet');
{const i=G.indexOf('function drawBattle('),j=G.indexOf('\nfunction ',i+10),d=G.slice(i,j);ok(/VFX\.draw\(c,bdt\)/.test(d)&&!/VFX\.emit|vfxE\(/.test(d),'drawBattle zeichnet nur, meldet nichts')}
ok(/VFX\.reset\(\)/.test(G),'Kampfstart leert die Pools');
const H=src('index.html');ok(H.indexOf('vfxdata.js')>H.indexOf('modes.js')&&H.indexOf('vfx.js')>H.indexOf('skillfx.js')&&H.indexOf('vfx.js')<H.indexOf('guard.js'),'Ladereihenfolge: vfxdata nach modes, vfx nach skillfx und vor guard');
ok(/Effekt-Glyphen',\(\)=>VFX\.VGLY/.test(src('guard.js')),'Glyphen-Speicher ist in guard.js angemeldet');
console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0);
