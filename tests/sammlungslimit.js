/* Tests für das Lager-Limit 1.000 (Patch 4.10, Issue #31). Siehe CLAUDE.md §60.
   Aufruf: node tests/sammlungslimit.js <www> [Port]   (ohne Port: Regeln, Migration, Quelltext; mit Port: echtes Spiel im Browser)
   Alles deterministisch (keine Zufallswerte). */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
let ERRS=[];const R=rd('rates.js'),G=rd('game.js'),I=rd('index.html');

/* ---- 1. Quelltext: eine Stelle für die Zahl ---- */
ok((strip(R).match(/cap:1000\b/g)||[]).length===1&&/const STOCK=Object\.freeze\(\{cap:1000\}\)/.test(R),'die Kapazität 1000 steht genau einmal, eingefroren: STOCK.cap in rates.js');
ok(!/\b1000\b/.test(strip(G).replace(/\*1000|1000\*|\/1000|,1000\b|1000\)/g,'')) || !/stock|Lager/i.test(strip(G).split('\n').filter(l=>/\b1000\b/.test(l)).join('\n')),'game.js enthält keine zweite 1000 für das Lager');
ok(/stockUsed\(save\)\} \/ \$\{STOCK\.cap\}/.test(G),'Anzeige liest STOCK.cap (nie eine feste Zahl)');
ok(/gateCan[^]*?stockRoom\(s,n\)/.test(R),'gateCan prüft den Lagerplatz (Einzel und Zehner laufen beide darüber)');
ok(/stockMigrate\(save\)/.test(G)&&/dup:\{\}/.test(G),'Spielstand: Standard dup:{} und Migration beim Laden/Importieren (repairSave)');
ok(!/document|window|localStorage|Math\.random/.test(strip(R).split('const STOCK')[1].split('function gateCan')[0]),'Lager-Regeln: kein DOM, kein Speicher, kein Zufall');
ok(/id="stockBtn"/.test(I),'Knopf „Lager räumen“ in der Sammlung');

/* ---- 2. Regeln ---- */
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array,Number};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={STOCK,stockDup,stockUsed,stockFree,stockRoom,stockMigrate,gateCan}',ctx);
const {STOCK,stockDup,stockUsed,stockFree,stockRoom,stockMigrate,gateCan}=ctx.X;
const owned=k=>{const o={};for(let i=0;i<k;i++)o[i]={lv:1,xp:0,aw:0};return o};
const mk=(heroes,dup,gems)=>({owned:owned(heroes),dup:dup||{},gems:gems==null?9999:gems,free:''});
ok(STOCK.cap===1000&&Object.isFrozen(STOCK),'Kapazität 1000, eingefroren');
{const s=mk(36,{});ok(stockUsed(s)===36&&stockFree(s)===964&&stockDup(s)===0,'frisch: 36 Helden belegen 36 Plätze, 964 frei');
 s.dup={0:10,5:4};ok(stockDup(s)===14&&stockUsed(s)===50,'Duplikate zählen mit (36 + 14 = 50)');
 ok(stockUsed({})===0&&stockUsed(null)===0&&stockUsed({owned:{}})===0&&stockFree(undefined)===1000,'leerer oder fehlender Spielstand: 0 belegt');}
/* Grenze 999 → 1000 → 1001 */
{const at=u=>mk(36,{0:u-36});
 ok(gateCan(at(998),1,false,'d')&&gateCan(at(999),1,false,'d'),'bei 998 und 999 belegten Plätzen ist ein Einzelzug erlaubt (999 → 1000)');
 ok(!gateCan(at(1000),1,false,'d'),'bei 1000 belegten Plätzen ist der Einzelzug gesperrt');
 {const s=mk(36,{0:965});ok(stockUsed(s)===1001&&!gateCan(s,1,false,'d')&&stockFree(s)===0,'1001 (kann nur durch fremde Daten entstehen) ist gesperrt, frei = 0 statt negativ');}
 ok(gateCan(at(990),10,false,'d')&&!gateCan(at(991),10,false,'d'),'Zehner braucht zehn freie Plätze: bei 990 erlaubt, bei 991 gesperrt');
 ok(gateCan(at(999),1,false,'d')&&!gateCan(at(999),10,false,'d'),'bei 999: Einzel ja, Zehner nein (nachvollziehbar: es fehlen Plätze)');
 ok(!gateCan(at(1000),1,true,'d')&&gateCan(at(999),1,true,'d'),'der Gratis-Zug braucht ebenfalls einen freien Platz');
 ok(gateCan(mk(36,{},9999),10,false,'d')&&!gateCan(mk(36,{},44),10,false,'d')&&gateCan(mk(36,{},45),10,false,'d'),'Juwelen-Prüfung bleibt wie vorher (45 für ein Zehner)');
 ok(stockRoom(at(990),10)&&!stockRoom(at(991),10)&&stockRoom(at(1000),0),'stockRoom: n freie Plätze, n = 0 immer');}
/* Migration */
{const a=mk(36);delete a.dup;ok(stockMigrate(a)===0&&JSON.stringify(a.dup)==='{}','alter Spielstand ohne dup: bekommt {} , nichts geht verloren');
 const b=mk(36,{0:3,1:2});ok(stockMigrate(b)===0&&b.dup[0]===3&&b.dup[1]===2,'gültiges dup bleibt unverändert');
 const c=mk(36,{0:-4,1:NaN,2:'7',3:null,4:undefined,5:2.9,99:5,x:3});const cut=stockMigrate(c);ok(c.dup[5]===2&&Object.keys(c.dup).length===1,'ungültige Werte (negativ, NaN, Text, null), unbekannte Helden und Freitext-Schlüssel fallen weg, 2,9 wird 2 ('+JSON.stringify(c.dup)+')');
 ok(cut>=8,'entfernte Einheiten werden gezählt ('+cut+')');
 const d=mk(36,{0:5000,1:400});const cd=stockMigrate(d);ok(stockUsed(d)===1000&&cd===(5400+36-1000),'zu viel (36 + 5400): auf genau 1000 gekürzt, gekürzt wird der größte Stapel ('+JSON.stringify(d.dup)+')');
 ok(d.dup[1]===400,'kleinere Stapel bleiben, solange der größte reicht');
 const e=mk(36,{0:600,1:600});stockMigrate(e);ok(stockUsed(e)===1000&&e.dup[0]+e.dup[1]===964&&e.dup[1]===600,'zwei gleich große Stapel: der erste größte wird gekürzt, die Summe passt genau ('+JSON.stringify(e.dup)+')');
 const f=mk(36,{0:7});stockMigrate(f);const j=JSON.stringify(f.dup);stockMigrate(f);ok(JSON.stringify(f.dup)===j,'Migration ist wiederholbar (idempotent)');
 const g={owned:owned(36),dup:[1,2,3]};stockMigrate(g);ok(!Array.isArray(g.dup)&&stockUsed(g)===36,'dup als Liste statt Objekt wird verworfen');
 ok(stockMigrate(null)===0&&stockMigrate(undefined)===0&&stockMigrate('x')===0,'ungültige Spielstände lösen keinen Fehler aus');
 const h={owned:owned(1200),dup:{0:3}};stockMigrate(h);ok(stockDup(h)===0&&Object.keys(h.owned).length===1200,'sind schon die Helden allein über der Kapazität, bleiben alle Helden (es wird nur das Lager geleert)');}

(async()=>{
if(PORT){try{
  const {chromium}=require('playwright');const b=await chromium.launch(),cx=await b.newContext({viewport:{width:412,height:915},deviceScaleFactor:2,isMobile:true,hasTouch:true}),pg=await cx.newPage();ERRS=[];const errs=ERRS;pg.on('pageerror',e=>errs.push(e.message+' @'+(e.stack||'').split('\n').slice(1,3).join('|')));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2200);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(300);
  const A=await pg.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),o={};
    const ids=Object.keys(save.owned).map(Number),id=ids[0],h=HEROES[id];
    const set=u=>{save.dup={};const d=u-Object.keys(save.owned).length;if(d>0)save.dup[id]=d};
    /* Held am Maximum: Erwachen 5, Kunst 10, damit jedes Duplikat überzählig ist */
    save.owned[id].aw=5;save.owned[id].kl=10;save.gems=99999;
    /* Duplikat ins Lager statt EP */
    set(998);let xp0=save.owned[id].xp,lv0=save.owned[id].lv;o.l1=gainHero(h);o.u1=stockUsed(save);o.l2=gainHero(h);o.u2=stockUsed(save);
    o.l3=gainHero(h);o.u3=stockUsed(save);o.epAfterFull=save.owned[id].lv>lv0||save.owned[id].xp>xp0;
    /* Beschwörung sperren */
    show('vSummon');renderSummon();o.s1full=$('s1').disabled;o.s10full=$('s10').disabled;o.pityFull=$('pity').textContent;
    set(999);renderSummon();o.s1_999=$('s1').disabled;o.s10_999=$('s10').disabled;o.pity999=$('pity').textContent;
    set(990);renderSummon();o.s10_990=$('s10').disabled;set(991);renderSummon();o.s10_991=$('s10').disabled;o.pity991=$('pity').textContent;
    /* summon bei 1000: nichts passiert */
    set(1000);const g1=save.gems,st1=save.star;summon(1,false);o.blockedGems=g1-save.gems;o.blockedUsed=stockUsed(save);o.blockedStar=save.star-st1;
    /* summon(1) bei 999: genau ein Platz, der Zug läuft (der gezogene Held ist zufällig: neu = Platz, Duplikat = Erwachen/Kunst/Lager) */
    set(999);const g0=save.gems,st0=save.star;summon(1,false);await w(50);o.sumUsed=stockUsed(save);o.sumGems=g0-save.gems;o.sumStar=save.star-st0;await w(3500);const mo=document.getElementById('modal');mo.hidden=true;
    /* Anzeige im Team-Menü */
    set(1000);show('vTeam');renderTeam();o.colN=$('colN').textContent;o.btnVis=!$('stockBtn').hidden;o.btnTxt=$('stockBtn').textContent;
    /* Lager räumen */
    const lv1=save.owned[id].lv,xp1=save.owned[id].xp;$('stockBtn').click();await w(80);o.after=stockUsed(save);o.dupAfter=stockDup(save);o.btnHidden=$('stockBtn').hidden;o.gotEp=save.owned[id].lv>lv1||save.owned[id].xp>xp1;
    document.getElementById('modal').hidden=true;
    /* Räumen: ein einzelner Held */
    save.dup={};save.dup[id]=3;o.one=stockSpend(id);o.oneLeft=stockDup(save);o.none=stockSpend(99999);
    return o});
  ok(A.l1==='Lager +1'&&A.u1===999&&A.l2==='Lager +1'&&A.u2===1000,'überzähliges Duplikat geht ins Lager (998 → 999 → 1000), Beschriftung „Lager +1“');
  ok(A.l3==='+EP'&&A.u3===1000&&A.epAfterFull,'ist das Lager voll, gibt ein Duplikat wie früher EP (nie über 1000)');
  ok(A.s1full&&A.s10full,'bei 1000: Einzel- und Zehner-Beschwörung gesperrt');
  ok(/1000 \/ 1000/.test(A.pityFull)&&/voll/.test(A.pityFull),'Hinweis bei vollem Lager: „1000 / 1000 – voll“ ('+A.pityFull+')');
  ok(!A.s1_999&&A.s10_999&&/fehlen 9 Plätze/.test(A.pity999),'bei 999: Einzel möglich, Zehner gesperrt mit Hinweis („fehlen 9 Plätze“)');
  ok(!A.s10_990&&A.s10_991&&/fehlen 1 Plätze/.test(A.pity991),'Zehner: bei 990 möglich, bei 991 gesperrt');
  ok(A.sumUsed<=1000&&A.sumUsed>=999&&A.sumGems===5&&A.sumStar===1,'summon(1) bei 999: der Zug läuft (5 Juwelen), das Lager bleibt bei höchstens 1000 ('+A.sumUsed+')');
  ok(A.blockedGems===0&&A.blockedUsed===1000&&A.blockedStar===0,'summon(1) bei 1000: nichts passiert, keine Juwelen abgezogen, kein Sternenstaub');
  ok(/1000 \/ 1000/.test(A.colN)&&/Lager/.test(A.colN),'Team-Menü zeigt „Lager 1000 / 1000“ ('+A.colN+')');
  ok(/^\d+\/1000( |$)/.test(A.colN)&&!/\/36\b/.test(A.colN),'Sammlungsanzeige zeigt „n/1000“ statt „n/36“ ('+A.colN+')');
  ok(A.btnVis&&/Lager räumen \(\d/.test(A.btnTxt),'Knopf „Lager räumen (n)“ sichtbar, solange Duplikate liegen');
  ok(A.after<1000&&A.dupAfter===0&&A.btnHidden&&A.gotEp,'Lager räumen: Duplikate werden zu EP, Plätze werden frei, Knopf verschwindet');
  ok(A.one===3&&A.oneLeft===0&&A.none===0,'Räumen eines einzelnen Helden, unbekannter Held räumt nichts');
  /* ---- Laden: alter und beschädigter Spielstand ---- */
  const L=await pg.evaluate(async()=>{const o={};const base=JSON.parse(JSON.stringify(save));
    const reload=async(patch)=>{const s=Object.assign({},base,patch);if(patch&&patch.__del)for(const k of patch.__del)delete s[k];delete s.__del;localStorage.setItem(SKEY,JSON.stringify(s));return s};
    const oid=Object.keys(base.owned)[0],o2=Object.keys(base.owned)[1];await reload({dup:{[oid]:99999,[o2]:-5,zz:7},__del:[]});noStore=true;o.heroes=Object.keys(base.owned).length;o.team=base.team.length;return o});
  await pg.reload();await pg.waitForFunction(()=>typeof save!=='undefined'&&typeof renderTeam==='function',null,{timeout:8000});await pg.waitForTimeout(800);
  const B=await pg.evaluate(()=>({used:stockUsed(save),cap:STOCK.cap,keys:Object.keys(save.dup),keysOk:Object.keys(save.dup).every(k=>!!save.owned[k]),heroes:Object.keys(save.owned).length,team:save.team.length}));
  ok(B.used<=B.cap&&B.used===1000&&B.keysOk&&B.keys.length===1,'Spielstand mit dup 99999, −5 und Unsinn wird beim Laden auf 1000 gebracht ('+JSON.stringify(B)+')');
  ok(B.team>0&&B.team===L.team&&B.heroes===L.heroes,'Team und Helden bleiben beim Migrieren erhalten');
  await pg.evaluate(()=>{const s=JSON.parse(localStorage.getItem(SKEY));delete s.dup;localStorage.setItem(SKEY,JSON.stringify(s));noStore=true});
  await pg.reload();await pg.waitForFunction(()=>typeof save!=='undefined'&&typeof renderTeam==='function',null,{timeout:8000});await pg.waitForTimeout(800);
  const C=await pg.evaluate(()=>({dup:JSON.stringify(save.dup),used:stockUsed(save),heroes:Object.keys(save.owned).length}));
  ok(C.dup==='{}'&&C.used===C.heroes,'alter Spielstand ohne dup (vor diesem Patch): lädt mit leerem Lager, nur die Helden belegen Plätze ('+JSON.stringify(C)+')');
  /* ---- große Sammlung rendert sauber ---- */
  const D=await pg.evaluate(async()=>{const o={},t0=performance.now();
    const all=HEROES.filter(h=>!h.cat);let i=0;for(const h of all)if(!save.owned[h.id])save.owned[h.id]={lv:1,xp:0,aw:0,at:++i+100};
    save.dup={};save.dup[all[0].id]=1000-Object.keys(save.owned).length;
    show('vTeam');renderTeam();await new Promise(r=>setTimeout(r,500));
    o.tiles=document.querySelectorAll('#grid [data-h]').length;o.owned=Object.keys(save.owned).length;o.colN=$('colN').textContent;o.ms=performance.now()-t0;
    const sc=document.scrollingElement;o.overflow=document.documentElement.scrollWidth>document.documentElement.clientWidth+1;return o});
  ok(D.tiles===D.owned&&D.colN.indexOf('1000 / 1000')>=0,'volle Sammlung: jeder Held als Kachel ('+D.tiles+'), Anzeige „1000 / 1000“');
  ok(!D.overflow&&D.ms<4000,'Anzeige bleibt im Bildschirm (kein seitliches Scrollen) und baut sich zügig auf ('+Math.round(D.ms)+' ms)');
  ok(errs.length===0,'keine Seitenfehler: '+errs.join('|'));
  await b.close()}catch(e){ok(false,'Browserprobe: '+e.message+(ERRS.length?' | Seitenfehler: '+ERRS.join(' || '):''))}}
console.log(n+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})();
