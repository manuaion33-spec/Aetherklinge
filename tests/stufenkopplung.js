/* Tests für die Kopplung des Stufen-Bonus an das Level (Patch 4.11, Balance Hexenmeister / Storykarte 65, CLAUDE.md §61).
   Gemessen im echten Spiel (Level 2 gegen Karte 65): vorher schaffte jeder Held ab Stufe 6 die Karte, nachher erst ab Stufe 9 (1,9 % der Züge).
   Diese Datei prüft die reine Rechnung (RST.gate/growAt), die Anbindung in stats() und, dass Hexenmeister kein Ausreißer sind.
   Aufruf: node tests/stufenkopplung.js <www> [Port]   (ohne Port: ohne Browser) */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const near=(a,b,e)=>Math.abs(a-b)<=e;
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array,Number};vm.createContext(ctx);
for(const f of['progression.js','data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={HEROES,RST,ABIL}',ctx);const {HEROES:H,RST,ABIL}=ctx.X;
const R=rd('roster.js'),G=rd('game.js');

console.log('1) Die Rechnung (rein, ohne DOM und Zufall)');
ok(Object.isFrozen(RST.GATE)&&RST.GATE.min===.2&&RST.GATE.lv===40,'eine Quelle: RST.GATE = { min 0,2; lv 40 }, eingefroren');
ok(near(RST.gate(1),.2,1e-12)&&RST.gate(40)===1&&RST.gate(41)===1&&RST.gate(999)===1,'Level 1 → 20 %, ab Level 40 voll (100 %)');
ok(near(RST.gate(20),.2+.8*19/39,1e-12),'dazwischen linear (Level 20 = '+RST.gate(20).toFixed(3)+')');
{let prev=-1,mono=true,inr=true;for(let l=1;l<=80;l++){const g=RST.gate(l);if(g<prev)mono=false;if(g<.2||g>1)inr=false;prev=g}ok(mono&&inr,'gate steigt mit dem Level und bleibt zwischen 0,2 und 1')}
ok(RST.gate(0)===.2&&RST.gate(-5)===.2&&RST.gate(NaN)===.2&&RST.gate(undefined)===.2&&near(RST.gate(2.9),RST.gate(2),1e-12),'ungültige Level (0, negativ, NaN, fehlend, Bruch) rechnen wie Level 1 oder 2, kein Fehler');
{let a=true,b=true,c=true,d=true;for(let ev=0;ev<=13;ev++){for(const lv of[1,2,10,39,40,60,100]){const w=RST.growAt(ev,lv),g=RST.grow(ev);if(w>g+1e-12||w<1-1e-12)a=false;if(lv>=40&&!near(w,g,1e-12))b=false;if(ev===0&&!near(w,1,1e-12))c=false}
  for(let ev=1;ev<=13;ev++)if(!(RST.growAt(ev,2)>RST.growAt(ev-1,2)))d=false}
 ok(a,'growAt liegt immer zwischen 1 und grow(ev) (nie stärker als vorher)');ok(b,'ab Level 40 gilt unverändert grow(ev) (Level-60-Helden für Karte 65 bleiben gleich)');
 ok(c,'Stufe 1 (ev 0) ist von der Kopplung unberührt');ok(d,'höhere Stufe bleibt bei gleichem Level immer stärker')}
ok(near(RST.growAt(5,2),1+(RST.grow(5)-1)*(.2+.8/39),1e-12)&&near(RST.grow(5),2.5+.375+5/72,1e-12),'Beispiel: Stufe 6 auf Level 2 hat ×'+RST.growAt(5,2).toFixed(3)+' statt ×'+RST.grow(5).toFixed(2)+' (Patch 4.13: Stufe 6 = ×2,94)');

console.log('2) Anbindung: ein Aufruf in stats(), keine zweite Stelle');
ok(/RST\.growAt\(ev,o\.lv\)/.test(G)&&!/RST\.grow\(/.test(G),'stats() nutzt RST.growAt(ev, Level); RST.grow steht nicht mehr in game.js');
{const strip=s=>s.replace(/\/\*[^]*?\*\//g,'');const seg=strip(R).split('const GATE')[1].split('const artP')[0];
 ok(!/document|window|localStorage|Math\.random|new |=>\s*\{[^}]*\bpush\b/.test(seg),'gate/growAt: kein DOM, kein Speicher, kein Zufall, keine Allokation')}

console.log('3) Hexenmeister auf niedrigem Level (kein Ausreißer, keine Sonderregel)');
{const by=r=>H.filter(h=>h.role===r),max=(r,k)=>Math.max(...by(r).map(h=>h[k]));
 ok(max('hex','atk')<=max('mag','atk'),'Hexenmeister-Angriff ('+max('hex','atk')+') nicht über dem Magier ('+max('mag','atk')+')');
 ok(max('hex','hp')<max('tank','hp')&&max('hex','hp')<=max('ber','hp'),'Hexenmeister-Leben unter Tank und Berserker');
 const k=(ev,lv)=>(1+.06*(lv-1))*RST.growAt(ev,lv);
 ok(k(5,2)<k(0,50)&&k(7,2)<k(0,50),'Stufe 6 bis 8 auf Level 2 hat weniger Wachstum (×'+k(7,2).toFixed(2)+') als Stufe 1 auf Level 50 (×'+k(0,50).toFixed(2)+')');
 ok(k(5,2)<RST.grow(4)*1.06,'Stufe 6 auf Level 2 liegt unter der Stufe 5, die Karte 65 vorher nicht schaffte (×'+k(5,2).toFixed(2)+' < ×'+(RST.grow(4)*1.06).toFixed(2)+')');
 ok(by('hex').every(h=>h.role==='hex'&&!/gateAt|growAt/.test(JSON.stringify(h))),'keine Sonderwerte am Hexenmeister (die Kopplung gilt für alle Rollen)')}

console.log('4) Fluch und DoT bleiben gedeckelt (Grenzwerte festgehalten)');
{const P=ABIL.POW;
 ok(ABIL.curseMul(5)===1+P.curse.per*5&&ABIL.curseMul(99)===ABIL.curseMul(P.curse.cap)&&ABIL.curseMul(-3)===1,'Fluch-Stapel: ×'+ABIL.curseMul(5).toFixed(2)+' bei 5 Stapeln, darüber und darunter geklemmt');
 ok(ABIL.dotMul(99)===P.dot.max&&ABIL.dotMul(0)===1,'DoT-Verstärkung: höchstens ×'+P.dot.max+', ohne Kunstkraft ×1');
 const worst=f=>f*ABIL.dotMul(99)*ABIL.curseMul(5);
 ok(worst(.05)<=.2&&worst(.02)<=.08,'schlimmster Tick: Gegner '+(worst(.05)*100).toFixed(1)+' % und Boss '+(worst(.02)*100).toFixed(1)+' % des Maximal-Lebens (Grenze 20 % und 8 %)')}

if(PORT)(async()=>{
  console.log('5) Im echten Spiel: stats() mit Level und Stufe');
  const {chromium}=require('playwright');const b=await chromium.launch(),pg=await b.newPage({viewport:{width:412,height:839}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  try{await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForFunction(()=>typeof save!=='undefined'&&typeof stats==='function');
   const r=await pg.evaluate(()=>{noStore=true;const h=HEROES[20],A=(lv,ev)=>{save.owned[20]={lv,xp:0,aw:0,at:20,ev,kl:1};const s=stats(h);return{atk:s.atk,hp:s.hp}};
     return{a20:A(2,0),a25:A(2,5),a40:A(40,0),a45:A(40,5),a50:A(50,0),a60:A(60,0),a63:A(60,3)}});
   const rt=(x,y)=>x/y;
   ok(near(rt(r.a25.atk,r.a20.atk),RST.growAt(5,2),.02*RST.growAt(5,2)),'Level 2: Stufe 6 hat ×'+rt(r.a25.atk,r.a20.atk).toFixed(2)+' Angriff gegenüber Stufe 1 (erwartet ×'+RST.growAt(5,2).toFixed(2)+')');
   ok(near(rt(r.a45.atk,r.a40.atk),RST.grow(5),.02*RST.grow(5)),'Level 40: Stufe 6 hat volle ×'+rt(r.a45.atk,r.a40.atk).toFixed(2)+' (unverändert wie vorher)');
   ok(near(rt(r.a63.atk,r.a60.atk),RST.grow(3),.02*RST.grow(3))&&near(rt(r.a63.hp,r.a60.hp),RST.grow(3),.02*RST.grow(3)),'Level 60: Stufe 4 vs 1 wie vorher (×'+rt(r.a63.atk,r.a60.atk).toFixed(2)+')');
   ok(r.a25.atk<r.a50.atk&&r.a25.hp<r.a50.hp,'Stufe 6 auf Level 2 (Angriff '+r.a25.atk+', Leben '+r.a25.hp+') schwächer als Stufe 1 auf Level 50 ('+r.a50.atk+', '+r.a50.hp+')');
   ok(errs.length===0,'keine Seitenfehler: '+errs.slice(0,2).join(' | '))
  }catch(e){ok(false,'Browser-Test abgebrochen: '+e.message)}
  await b.close();console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
else{console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)}
