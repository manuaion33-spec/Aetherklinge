/* Tests für das Kampf-Feedback (Patch 4.9, Issue #10). Siehe CLAUDE.md §59.
   Aufruf: node tests/kampffeedback.js <www> [Port]   (ohne Port: Regeln, Pool, Quelltext; mit Port: echte Kämpfe im Browser)
   Zufall und Uhr sind festgestellt (kein flackernder Test): Regeln bekommen die Zeit übergeben, im Browser steht Math.random auf 0,5. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
const body=(src,sig)=>{const i=src.indexOf(sig);if(i<0)return'';let d=0,j=src.indexOf('{',i);const k=j;for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'){d--;if(!d)break}}return src.slice(k,j+1)};
const L=rd('hitfeed.js'),U=rd('hitfeedfx.js'),G=rd('game.js'),I=rd('index.html'),S=rd('sfx2.js');
const BAD=/\bnew\b|=>|\.map\(|\.filter\(|\.slice\(|\.push\(|\.splice\(|createLinearGradient|createRadialGradient|\blg\(|Math\.random|\{\s*[a-zA-Z]+\s*:/;

/* ---- 1. Quelltext und Aufbau ---- */
ok(!/document|window|getContext|Math\.random|new Date|performance\./.test(strip(L)),'hitfeed.js (Regeln) enthält kein DOM, keinen Zufall und keine Uhr');
ok(/CFG=Object\.freeze\(\{/.test(L)&&/stopMax:\.12/.test(L)&&/shakeMax:22/.test(L)&&/tagGap:\.45/.test(L),'Zahlen stehen eingefroren in HF.CFG (Hit-Stop ≤ 0,12 s, Schütteln ≤ 22, Schlagwort-Abstand 0,45 s)');
{const a=U.indexOf('BILD-SCHLEIFE:'),b=U.indexOf('ENDE BILD-SCHLEIFE');ok(a>0&&b>a&&!BAD.test(strip(U.slice(a,b))),'hitfeedfx.js: markierte Bildschleife ohne neue Objekte, Pfeile, push/map/filter/slice, Verläufe, Zufall');}
ok(/new Float32Array\(N\*6\)/.test(U)&&/new Uint8Array\(N\)/.test(U)&&!/new (?:Map|Set)\(/.test(U),'Effekte liegen in festen Typed Arrays (kein Map, keine Objekte je Effekt)');
ok(!/\.(hp|mhp|dead|atk|def)\s*[-+*]?=[^=]/.test(strip(U)),'Anzeige verändert keinen Kampfwert');
ok(/save\(\)[^]*restore\(\)/.test(body(U,'function draw')),'save/restore sind ausgeglichen');
ok(!/crown|krone/i.test(L+U),'keine Krone');
ok(I.indexOf('hitfeed.js')>I.indexOf('skillimgfx.js')&&I.indexOf('hitfeed.js')<I.indexOf('hitfeedfx.js')&&I.indexOf('hitfeedfx.js')<I.indexOf('game.js'),'Ladereihenfolge: hitfeed.js, hitfeedfx.js vor game.js');
ok(/HFX\.draw\(c,bdt\)/.test(G)&&/HFX\.reset\(\);bseq\+\+;/.test(G),'Zeichnen im Bildablauf, Zurücksetzen mit Kampfbeginn');
{const h=body(G,'function hitFoe'),d=body(G,'function dmgHero'),f=body(G,'function feedHero');
 ok(/HF\.kindOfHit\(r\)/.test(h)&&/HF\.plan\(hk,/.test(h)&&/HF\.stopAdd\(hitstop,pl\.stop\)/.test(h)&&/HF\.shakeAdd\(shake,pl\.shake\)/.test(h)&&/HF\.canTag\(f,hk,time\)/.test(h),'hitFoe: Art, Plan, gedeckelter Hit-Stop/Schütteln und Schlagwort-Regel aus HF');
 ok(!/'KRITISCH!'|'Schwäche!'|'Geblockt!'|'Ausgewichen!'|'Konter!'/.test(h+d+f),'game.js enthält keine Schlagwort-Texte mehr (stehen in HF.TXT)');
 ok(/feedHero\(h,hp,HF\.K\.dodge\)/.test(d)&&/feedHero\(h,hp,HF\.K\.block\)/.test(d)&&/feedHero\(h,hp,HF\.K\.counter\)/.test(d)&&/HF\.K\.hurtcrit/.test(d),'dmgHero: Ausweichen, Block, Konter und Verletzt laufen über HF');
 ok(!/hitstop\s*=\s*Math\.max|shake\s*=\s*Math\.max/.test(d+f)&&!/if\(hs>hitstop\)|if\(sk>shake\)/.test(h),'Treffer-Rückmeldung setzt Hit-Stop und Schütteln nur noch gedeckelt (stopAdd/shakeAdd)');
 ok(/SFX\.dodge\(\)/.test(f)&&/SFX\.counter\(\)/.test(f)&&/dodge\(\)\{/.test(S)&&/counter\(\)\{/.test(S),'Klänge für Ausweichen und Konter');
 ok(!/(?:Isgrim|Kael|Skarn|Valka|Maris|Selene|Gaia|Thorvald)/.test(L+U+f),'keine Heldennamen in den neuen Dateien');}

/* ---- 2. Reine Rechnung ---- */
const ctx={console,Math};vm.createContext(ctx);vm.runInContext(L+';globalThis.HF=HF',ctx);const H=ctx.HF,K=H.K;
ok(Object.keys(K).length===H.N&&Object.values(K).every((v,i)=>v===i),'10 Arten, lückenlos nummeriert');
ok(H.TXT.length===H.N&&H.TCOL.length===H.N&&H.TSZ.length===H.N&&H.NCOL.length===H.N&&Object.values(H.T).every(a=>a.length===H.N),'jede Tabelle hat einen Wert je Art');
ok(H.kindOfHit({crit:false,m:1})===K.hit&&H.kindOfHit({crit:true,m:1})===K.crit&&H.kindOfHit({crit:false,m:1.5})===K.weak&&H.kindOfHit({crit:false,m:.5})===K.resist&&H.kindOfHit({crit:true,m:1.5})===K.critweak&&H.kindOfHit({crit:true,m:.5})===K.crit,'Art eines Treffers: normal, Krit, Schwäche, Resistent, Krit+Schwäche');
const p=(k,bs,bk,c)=>{const o=H.plan(k,bs,bk,c);return{stop:o.stop,shake:o.shake,zoom:o.zoom,punch:o.punch,vib:o.vib,size:o.size,fx:o.fx}};
{const a=p(K.hit,.05,6,0),b=p(K.crit,.05,6,0),c=p(K.critweak,.05,6,0),w=p(K.weak,.05,6,0),r=p(K.resist,.05,6,0);
 ok(a.stop===.05&&b.stop===.05&&w.stop===.05&&r.stop===.05&&a.shake===6&&b.shake===6&&c.stop>b.stop&&c.shake>b.shake,'Hit-Stop und Schütteln folgen den Werten der Fertigkeit (ANIM) unverändert; nur Krit+Schwäche etwas mehr');
 ok(b.size>a.size&&c.size>=b.size&&w.size>a.size&&r.size<a.size,'Zahlen wachsen mit der Art: Resistent < Treffer < Schwäche < Krit ≤ Krit+Schwäche');
 ok(b.zoom>1&&b.punch>0&&c.zoom>b.zoom&&a.zoom===0&&r.zoom===0,'Rückstoß-Zoom nur bei Schwäche und Krit, bei Krit+Schwäche am stärksten');
 ok(b.vib>0&&a.vib===0&&w.vib===0,'Vibration nur bei Krit');
 ok(b.fx===0&&c.fx===0&&w.fx===0&&a.fx===-1&&r.fx===-1,'Stern-Effekt bei Schwäche und Krit, sonst keiner');}
{const b0=p(K.block,9,9,0),d0=p(K.dodge,9,9,0),c0=p(K.counter,9,9,0),h0=p(K.hurt,9,9,0),hc=p(K.hurtcrit,9,9,0);
 ok(b0.stop===T('block','stop')&&d0.stop===0&&d0.shake===0&&c0.stop>0&&hc.stop>h0.stop&&hc.shake>h0.shake,'Block, Ausweichen, Konter, Verletzt haben eigene Werte, unabhängig von der Fertigkeit; Ausweichen ohne Stopp und Wackeln');
 function T(n,w){return H.T[w][K[n]]}
 ok(b0.fx===1&&d0.fx===2&&c0.fx===3&&h0.fx===4&&hc.fx===4,'Effekt-Art: Block Schild, Ausweichen Wischen, Konter Kreuz, Verletzt Krallen');}
{ok(p(K.crit,.05,8,0).stop===p(K.crit,.05,8,100).stop&&p(K.crit,.05,8,0).shake===p(K.crit,.05,8,100).shake,'Hit-Stop und Schütteln hängen nicht von der Kette ab (die Fertigkeit und ihr Budget in animfx.js regeln das)');
 ok(p(K.crit,.09,8,10).size<p(K.crit,.09,8,0).size&&p(K.crit,.09,8,H.CFG.bigChain-1).size===p(K.crit,.09,8,0).size,'ab Kette '+H.CFG.bigChain+' werden Zahlen kleiner (80 %), vorher nicht');
 ok(p(K.hit,.12,13,0).stop<=H.CFG.stopMax&&p(K.critweak,9,99,0).stop===H.CFG.stopMax&&p(K.critweak,9,99,0).shake===H.CFG.shakeMax,'harte Obergrenzen gelten für jede Eingabe');}
ok(H.stopAdd(0,.05)===.05&&H.stopAdd(.08,.05)===.08&&H.stopAdd(.1,.9)===H.CFG.stopMax,'stopAdd: der größere Wert gilt, nie über der Grenze (kein Addieren)');
{let s=0,k=0;for(let i=0;i<5000;i++){s=H.stopAdd(s,.12);k=H.shakeAdd(k,22)}ok(s===.12&&k===22,'5000 Aufrufe bleiben an der Grenze')}
ok(H.shakeAdd(5,3)===5&&H.shakeAdd(5,50)===H.CFG.shakeMax,'shakeAdd: größerer Wert, gedeckelt');
/* Schlagwörter: Priorität und Abstand */
{const u={};
 ok(H.canTag(u,K.crit,10)&&!H.canTag(u,K.crit,10.1),'gleiche Art innerhalb 0,45 s: zweites Schlagwort unterdrückt');
 ok(H.canTag(u,K.critweak,10.2),'stärkere Art (Krit+Schwäche) darf das Krit-Schlagwort ersetzen');
 ok(!H.canTag(u,K.weak,10.3)&&!H.canTag(u,K.crit,10.3),'schwächere Art innerhalb 0,45 s: unterdrückt');
 ok(H.canTag(u,K.crit,10.2+H.CFG.tagGap+.01),'nach 0,45 s wieder erlaubt');
 const v={};ok(!H.canTag(v,K.hit,5)&&!H.canTag(v,K.hurt,5)&&v._ht===undefined,'Arten ohne Schlagwort bekommen nie eins und verbrauchen nichts');
 const w={};H.canTag(w,K.block,1);ok(!H.canTag(w,K.block,1.2)&&H.canTag(w,K.counter,1.2),'Block und Konter am selben Helden: der Konter hat Vorrang');
 H.forget(w);ok(H.canTag(w,K.block,1.2),'forget setzt zurück');
 let shown=0;const x={};for(let i=0;i<40;i++)if(H.canTag(x,K.crit,i*.05))shown++;ok(shown<=Math.ceil(40*.05/H.CFG.tagGap)+1,'40 Krit-Treffer in 2 s: höchstens 5 Schlagwörter statt 40 ('+shown+')');}
ok(Object.isFrozen(H)&&Object.isFrozen(H.CFG)&&Object.isFrozen(H.T)&&Object.isFrozen(H.TXT)&&Object.isFrozen(H.K),'Regeln und Tabellen sind eingefroren');
ok(H.TXT[K.crit]==='KRITISCH!'&&H.TXT[K.weak]==='Schwäche!'&&H.TXT[K.block]==='Geblockt!'&&H.TXT[K.dodge]==='Ausgewichen!'&&H.TXT[K.counter]==='Konter!'&&H.TXT[K.critweak]==='KRITISCH + Schwäche!'&&H.TXT[K.hit]==='','Schlagwörter wie bisher');

/* ---- 3. Pool (Zeichnen in einer Attrappe) ---- */
{const cx={};for(const m of['save','restore','translate','rotate','beginPath','moveTo','lineTo','arc','stroke','fill','closePath'])cx[m]=function(){cx.calls++};cx.calls=0;
 const c2={console,Math,typeof:undefined};vm.createContext(c2);vm.runInContext(U+';globalThis.HFX=HFX',c2);const X=c2.HFX;
 let acc=0;for(let i=0;i<X.N;i++)if(X.spawn(i%5,100,100,'#f00',50))acc++;
 ok(acc===X.N&&X.stats().live===X.N,'alle '+X.N+' Plätze lassen sich belegen');
 ok(!X.spawn(0,1,1,'#fff',40)&&X.stats().dropped===1&&X.stats().live===X.N,'ohne freien Platz wird ausgelassen und gezählt, nie ein neuer Platz');
 ok(!X.spawn(-1,1,1,'#fff',40)&&!X.spawn(5,1,1,'#fff',40),'ungültige Art wird abgelehnt');
 X.draw(cx,.1);ok(cx.calls>0&&X.stats().live===X.N,'Zeichnen nach 0,1 s: alle noch da');
 let t=0;while(t<1&&X.stats().live>0){X.draw(cx,.05);t+=.05}
 ok(X.stats().live===0&&t<=.5,'alle Effekte enden von selbst (spätestens nach 0,5 s)');
 const cs=cx.calls;X.draw(cx,.05);ok(cx.calls===cs,'ohne Effekte: kein Zeichenaufruf');
 ok(X.spawn(1,1,1,'#fff',40)&&X.stats().live===1&&X.stats().spawned===acc+1,'freie Plätze werden wiederverwendet');
 X.reset();ok(X.stats().live===0,'reset leert alle Plätze');
 for(let i=0;i<200;i++){X.spawn(i%5,50,50,'#0f0',40);X.draw(cx,.03)}ok(X.stats().live<=X.N&&X.stats().pool===X.N,'200 Ereignisse mit Zeichnen: Pool bleibt bei '+X.N);}

(async()=>{
if(PORT){try{
  const {chromium}=require('playwright');const b=await chromium.launch(),ctx2=await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:2,isMobile:true,hasTouch:true}),pg=await ctx2.newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2200);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const A=await pg.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),o={};
    runWB('normal');await w(2600);
    const rnd=Math.random;Math.random=()=>.5;const sk=strike;
    try{
      const h=heroes.filter(x=>!x.dead),f=foes[0];f.hp=f.mhp=1e12;f.dead=false;
      const tags=(u)=>fx.filter(q=>q.txt&&/^(KRITISCH|Schwäche|Resistent|Geblockt|Ausgewichen|Konter)/.test(q.txt)).map(q=>q.txt);
      const clear=()=>{fx.length=0;for(const u of[...heroes,...foes]){u._ht=-9;u._hp=-1}hitstop=0;shake=0;chain=0;HFX.reset()};
      const set=(r)=>{strike=function(){return r}};
      /* Krit: viele Treffer hintereinander */
      clear();set({d:10,crit:true,m:1});for(let i=0;i<30;i++)hitFoe(h[0],f,.1,{nofx:true});
      o.critTags=tags();o.stopCrit=hitstop;o.shakeCrit=shake;o.fx1=fx.length;o.hfx1=HFX.stats();
      o.nums=fx.filter(q=>q.txt&&/^\d/.test(q.txt)).length;
      /* Schwäche, Resistent, Krit+Schwäche je auf frischem Ziel */
      clear();set({d:10,crit:false,m:1.5});hitFoe(h[0],f,.1,{nofx:true});hitFoe(h[0],f,.1,{nofx:true});o.weak=tags();
      clear();set({d:10,crit:false,m:.5});hitFoe(h[0],f,.1,{nofx:true});o.resist=tags();
      clear();set({d:10,crit:true,m:1.5});hitFoe(h[0],f,.1,{nofx:true});o.cw=tags();
      clear();set({d:10,crit:true,m:1});hitFoe(h[0],f,.1,{nofx:true});set({d:10,crit:true,m:1.5});hitFoe(h[0],f,.1,{nofx:true});o.upgrade=tags();
      clear();set({d:10,crit:false,m:1});hitFoe(h[0],f,.1,{nofx:true});o.plain=tags();o.plainStop=hitstop;
      /* Block, Ausweichen, Konter, Verletzt */
      clear();const hp0=f.hp;
      h[0].st.shld=1;h[0].shc=1;dmgHero(h[0],{d:5,crit:false},f);h[0].st.shld=1;h[0].shc=1;dmgHero(h[0],{d:5,crit:false},f);o.block=tags();o.blockStop=hitstop;
      clear();h[1].eva=1;dmgHero(h[1],{d:5,crit:false},f);dmgHero(h[1],{d:5,crit:false},f);h[1].eva=0;o.dodge=tags();o.dodgeStop=hitstop;o.dodgeShake=shake;
      clear();h[2].st.shld=1;h[2].shc=1;h[2].st.kont=2;const fh=f.hp;dmgHero(h[2],{d:5,crit:false},f);o.counter=tags();o.counterHit=f.hp<fh;
      clear();const hh=h[3];hh.hp=hh.mhp=1e9;dmgHero(hh,{d:5,crit:true},f);o.hurtcrit=tags();o.hurtStop=hitstop;o.hurtShake=shake;
      clear();dmgHero(hh,{d:5,crit:false},f);o.hurt=tags();o.hurtFx=HFX.stats().spawned>0;
      /* Effekte laufen von selbst ab */
      clear();set({d:10,crit:true,m:1.5});for(let i=0;i<20;i++)hitFoe(h[0],f,.1,{nofx:true});o.live0=HFX.stats();
    }finally{strike=sk;Math.random=rnd}
    await w(1500);o.live1=HFX.stats();o.fxLeft=fx.length;
    return o});
  ok(A.critTags.length===1&&A.critTags[0]==='KRITISCH!','30 Krit-Treffer auf ein Ziel: genau ein Schlagwort („'+A.critTags+'“)');
  ok(A.nums===30,'jede Schadenszahl bleibt sichtbar (30 von 30, nur die Schlagwörter werden gebündelt)');
  ok(A.stopCrit<=.12+1e-9&&A.shakeCrit<=22,'30 Treffer: Hit-Stop '+A.stopCrit.toFixed(3)+' s ≤ 0,12, Schütteln '+A.shakeCrit.toFixed(1)+' ≤ 22');
  ok(A.hfx1.live<=A.hfx1.pool&&A.hfx1.dropped>=0,'Effekt-Pool bleibt in der Grenze ('+JSON.stringify(A.hfx1)+')');
  ok(A.weak.length===1&&A.weak[0]==='Schwäche!','zwei Schwäche-Treffer: ein Schlagwort');
  ok(A.resist.length===1&&A.resist[0]==='Resistent','Resistent erscheint klein, einmal');
  ok(A.cw.length===1&&A.cw[0]==='KRITISCH + Schwäche!','Krit auf Schwäche: ein gemeinsames Schlagwort');
  ok(A.upgrade.length===2&&A.upgrade[0]==='KRITISCH!'&&A.upgrade[1]==='KRITISCH + Schwäche!','stärkere Art ersetzt innerhalb 0,45 s ein schwächeres Schlagwort (Priorität)');
  ok(A.plain.length===0&&A.plainStop>0,'normaler Treffer: kein Schlagwort, aber Hit-Stop');
  ok(A.block.length===1&&A.block[0]==='Geblockt!'&&A.blockStop>0&&A.blockStop<=.12,'zwei Blocks hintereinander: ein Schlagwort, kurzer Stopp');
  ok(A.dodge.length===1&&A.dodge[0]==='Ausgewichen!'&&A.dodgeStop===0&&A.dodgeShake===0,'zwei Ausweichen: ein Schlagwort, kein Stopp, kein Wackeln');
  ok(A.counter.includes('Geblockt!')&&A.counter.includes('Konter!')&&A.counterHit,'Konter: Geblockt! und Konter! (Konter hat Vorrang) und der Gegner wird getroffen');
  ok(A.hurtcrit.includes('KRITISCH!')&&A.hurtStop>0&&A.hurtShake>=9,'Held erleidet Krit: Schlagwort, Stopp und Wackeln');
  ok(A.hurt.length===0&&A.hurtFx,'normaler Schaden am Helden: kein Schlagwort, aber Krallen-Effekt');
  ok(A.live0.live>0&&A.live0.live<=A.live0.pool&&A.live1.live===0,'Effekte laufen von selbst ab (nach 1,5 s: 0 belegt)');
  ok(A.fxLeft<80,'keine Reste im Effektfeld ('+A.fxLeft+')');
  ok(errs.length===0,'keine Seitenfehler: '+errs.join('|'));
  await b.close()}catch(e){ok(false,'Browserprobe: '+e.message)}}
console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
