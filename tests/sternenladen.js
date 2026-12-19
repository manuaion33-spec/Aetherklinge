/* Tests für die Wochen-Angebote im Sternenstaub-Laden (ab Patch 4.61, CLAUDE.md §112).
   Ohne Port: Regeln in shopx.js (Angebote, Wochen-Limits, Freischaltungen, Ablehnung, kaputte Zähler alter Spielstände, Uhr-Rücksprung),
   nur vorhandene Belohnungs-Arten, Quelltext der Anbindung (Zähler im Wochenzähler der Missionen, kein neues Feld), Leitplanken.
   Mit Port (Playwright): echte Käufe mit Bestätigung, Mehrfach-Tipp, Limit, Wochenwechsel, Speichern und Neuladen, alter Spielstand ohne
   Zähler, Ablehnung ohne Freischaltung (Story, Turm-Rekord, 14★, Inventar), 6★-Held ohne Turm-Helden, Passform 360×640, 320×568, 280×520, Sparsam.
   Aufruf: node tests/sternenladen.js <www-Ordner> [Port] */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const {loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=s=>s.replace(/\/\*[\s\S]*?\*\//g,'');
const {SHOPX,TMAT}=loadGame(dir,['data.js','shopx.js'],['SHOPX','TMAT']);
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const S=k=>SHOPX.byK(k);
/* Spieler, der alles freigeschaltet hat */
const FULL={week:100,star:1e6,cleared:600,best:9000,ev14:true,items:10,back:false};
/* wie shxBuy: alte Laden-Zähler bei fresh verwerfen, zählen, Woche setzen */
const apply=(wc,b)=>{if(b.fresh)for(const q in wc)if(q.charAt(0)==='$')delete wc[q];wc[b.key]=b.used;wc[SHOPX.CFG.wk]=b.week};

console.log('1) Angebote');
ok(SHOPX.check().length===0,'Selbstprüfung leer '+JSON.stringify(SHOPX.check()));
ok(Object.isFrozen(SHOPX.SLOTS)&&SHOPX.SLOTS.every(s=>Object.isFrozen(s)&&Object.isFrozen(s.give)&&Object.isFrozen(s.need)),'Tabelle eingefroren');
ok(SHOPX.SLOTS.map(s=>s.k).join()==='h6,tm15,akern,item5,kris5,tr3','sechs Wochen-Angebote');
ok(SHOPX.SLOTS.every(s=>s.cap>=1&&s.cap<=3),'jedes Angebot mit Wochen-Limit 1–3');
ok(S('h6').cap===1&&S('tm15').cap===1&&S('akern').cap===1&&S('item5').cap===1&&S('kris5').cap===3&&S('tr3').cap===2,'Limits: 6★-Held, Urgewalt-Kern, Aufstiegskern, Ausrüstung je 1, Kristalle 3, Tränke 2');
ok(S('h6').c===800&&S('tm15').c===400&&S('akern').c===350&&S('item5').c===250&&S('kris5').c===120&&S('tr3').c===100,'Preise in Sternenstaub');
ok(SHOPX.SLOTS.every(s=>Object.keys(s.give).every(g=>SHOPX.GIVE.includes(g))),'nur Belohnungs-Arten von grant (Held, Ausrüstung, Aufstiegskern, Beutel)');
{const M=rd('meta.js'),BIT=M.slice(M.indexOf('const BIT='),M.indexOf('const TAL='));
 const bag=[].concat(...SHOPX.SLOTS.filter(s=>s.give.bag).map(s=>Object.keys(s.give.bag)));
 ok(bag.every(k=>new RegExp('\\b'+k+':\\{n:').test(BIT)||TMAT.some(m=>m.k===k)),'Beutel-Gegenstände gibt es schon (BIT bzw. TMAT): '+bag.join(','));
 ok(/function makeItem\(L,r,uid\)/.test(rd('data.js'))&&/if\(Rw\.hero\)\{Rw\.heroLab=gainHero\(Rw\.hero,Rw\.heroTier\)\}/.test(rd('game.js')),'Ausrüstung über makeItem, Held über grant → gainHero')}
ok(S('h6').give.hero<=SHOPX.CFG.heroMax&&S('h6').give.hero<=14,'Heldenstufe im Bereich der regulären Beschwörung (≤ 14★)');
/* höchste Wochen-Ausgabe, wenn alles gekauft wird */
{const wk=SHOPX.SLOTS.reduce((a,s)=>a+s.c*s.cap,0);ok(wk===800+400+350+250+360+200,'alles kaufen kostet je Woche ✦ '+wk)}

console.log('2) Wochen-Limits und Mehrfach-Kauf');
for(const s of SHOPX.SLOTS){const wc={};let got=0;
  for(let i=0;i<20;i++){const b=SHOPX.buy(s.k,FULL,wc);if(b){apply(wc,b);got++}}
  ok(got===s.cap&&SHOPX.state(s,FULL,wc).left===0&&!SHOPX.state(s,FULL,wc).can,s.k+': 20 Versuche, genau '+s.cap+' Käufe, danach Rest 0')}
{const wc={};const b=SHOPX.buy('kris5',FULL,wc);ok(b&&b.key==='$kris5'&&b.used===1&&b.cost===120&&b.fresh&&b.week===100,'Kauf liefert Schlüssel $kris5, neuen Zählerstand, Preis und Woche');
 ok(SHOPX.buy('kris5',FULL,wc).used===1&&!('$kris5' in wc),'buy verändert nichts (erst das Spiel zählt)')}
{const wc={'$h6':1,'$w':100};ok(SHOPX.state(S('kris5'),FULL,wc).left===3,'Zähler je Angebot getrennt')}
{const wc={b:5,arena:3};ok(SHOPX.SLOTS.every(s=>SHOPX.state(s,FULL,wc).left===s.cap),'Missions-Zähler (b, arena …) zählen nicht als Käufe (Präfix $)')}

console.log('3) Wochenwechsel (leerer Zähler) und alte Spielstände');
{const wc={'$kris5':3,'$h6':1,'$w':100};ok(!SHOPX.state(S('kris5'),FULL,wc).can,'Woche voll');const X1=Object.assign({},FULL,{week:101});
 ok(SHOPX.state(S('kris5'),X1,wc).left===3&&SHOPX.state(S('h6'),X1,wc).left===1,'spätere Woche: dieselben Zähler gelten nicht mehr, Limits wieder voll');
 const b=SHOPX.buy('kris5',X1,wc);ok(b&&b.fresh&&b.week===101&&b.used===1,'Kauf in der späteren Woche: alte Zähler verwerfen (fresh), Woche 101');apply(wc,b);ok(JSON.stringify(wc)==='{"$kris5":1,"$w":101}','danach nur die neuen Zähler');
 ok(SHOPX.state(S('kris5'),FULL,wc).left===2&&SHOPX.state(S('h6'),FULL,wc).left===1,'Uhr zurück auf 100: es gelten die Zähler von 101 (kein neuer Satz Limits)');
 const c=SHOPX.buy('kris5',FULL,wc);ok(c&&!c.fresh&&c.week===101,'Kauf bei zurückgestellter Uhr zählt in Woche 101')}
ok(SHOPX.cnt({'$kris5':3},'kris5',100)===0&&SHOPX.cnt({'$kris5':3,'$w':'100'},'kris5',100)===0,'Zähler ohne gültige Woche gelten nicht');
for(const wc of[undefined,null,'x',5,[],{'$kris5':'3','$w':100},{'$kris5':NaN,'$w':100},{'$kris5':-4,'$w':100},{'$kris5':Infinity,'$w':100},{'$kris5':null,'$w':100}])
  ok(SHOPX.state(S('kris5'),FULL,wc).left===3&&SHOPX.cnt(wc,'kris5',100)===0,'kaputter Zähler '+JSON.stringify(wc)+' zählt 0, nie ein Fehler');
ok(SHOPX.cnt({'$kris5':2.9,'$w':100},'kris5',100)===2&&SHOPX.cnt({'$kris5':99,'$w':100},'kris5',100)===99&&SHOPX.state(S('kris5'),FULL,{'$kris5':99,'$w':100}).left===0,'Bruchzahl abgerundet, Zähler über dem Limit: Rest 0');

console.log('4) Freischaltungen und Ablehnung');
const X=o=>Object.assign({},FULL,o);
{const s=S('h6');ok(SHOPX.state(s,X({cleared:99}),{}).lock==='ab Story-Stufe 100'&&SHOPX.buy('h6',X({cleared:99}),{})===null,'6★-Held: vor Story-Stufe 100 gesperrt');ok(SHOPX.buy('h6',X({cleared:100}),{}),'ab Stufe 100 frei')}
{const f=TMAT.find(m=>m.k==='tm15').floor;ok(f===800,'Kern-Etage Urgewalt-Kern aus TMAT: '+f);
 ok(SHOPX.state(S('tm15'),X({best:f-1}),{}).lock==='ab Turm-Rekord '+f&&SHOPX.buy('tm15',X({best:f-1}),{})===null,'Urgewalt-Kern: unter Turm-Rekord '+f+' gesperrt (Turm-Hürde bleibt)');
 ok(SHOPX.buy('tm15',X({best:f}),{}),'ab Turm-Rekord '+f+' frei');ok(SHOPX.state(S('tm15'),X({best:undefined}),{}).lock!=='','ohne Turm-Stand gesperrt')}
{ok(SHOPX.state(S('akern'),X({ev14:false}),{}).lock==='braucht einen Helden auf 14★'&&SHOPX.buy('akern',X({ev14:false}),{})===null,'Aufstiegskern: ohne 14★-Helden gesperrt')}
{ok(SHOPX.state(S('item5'),X({items:300}),{}).lock==='Inventar voll'&&SHOPX.buy('item5',X({items:300}),{})===null,'Ausrüstung: volles Inventar (300) gesperrt');ok(SHOPX.state(S('item5'),X({cleared:59}),{}).lock==='ab Story-Stufe 60','Ausrüstung: ab Story-Stufe 60');ok(SHOPX.buy('item5',X({items:299}),{}),'299 Teile: frei')}
{ok(SHOPX.state(S('kris5'),X({star:119}),{}).lack===1&&SHOPX.buy('kris5',X({star:119}),{})===null,'zu wenig Sternenstaub: abgelehnt, fehlt ✦ 1');ok(SHOPX.state(S('kris5'),X({star:-50}),{}).lack===120&&SHOPX.state(S('kris5'),X({star:NaN}),{}).lack===120,'negativer oder kaputter Sternenstaub zählt 0')}
{ok(SHOPX.SLOTS.every(s=>SHOPX.state(s,X({back:true}),{}).lock==='Uhr zurückgestellt'&&SHOPX.buy(s.k,X({back:true}),{})===null),'Uhr vor der letzten Login-Abholung: alle Wochen-Angebote gesperrt')}
ok(SHOPX.buy('gibtsnicht',FULL,{})===null&&SHOPX.byK('h5')===null,'unbekanntes Angebot: abgelehnt (alte Angebote bleiben außerhalb)');
ok(SHOPX.state(S('kris5'),{},{}).lack===120&&SHOPX.state(S('tr3'),{star:100},{}).can,'leerer Spielstand-Auszug: kein Fehler');
{const H=[{id:1},{id:46,cat:'turm'},{id:9,ex:1},null,undefined];ok(SHOPX.heroOk(H[0])&&!SHOPX.heroOk(H[1])&&!SHOPX.heroOk(H[2])&&!SHOPX.heroOk(H[3])&&!SHOPX.heroOk(H[4]),'Held: nur Standard-Helden (kein cat wie Jin, kein ex)')}

console.log('4b) Wochenregel (misState aus meta.js, SHOPX.carry/live)');
{const vm=require('vm'),M=rd('meta.js'),a=M.indexOf('const MISK='),b=M.indexOf('\n',M.indexOf('function misState'));
 const C={save:{mis:{}},T:'2026-1-1',W:100,SHOPX,Object,Array,Number};vm.createContext(C);vm.runInContext('const today=()=>T,weekNo=()=>W;'+M.slice(a,b)+';this.misState=misState',C);
 const st=()=>C.misState(),buy=k=>{const m=st(),x=SHOPX.buy(k,Object.assign({},FULL,{week:C.W}),m.wc);if(x){apply(m.wc,x);return 1}return 0},many=k=>{let g=0;for(let i=0;i<10;i++)g+=buy(k);return g};
 C.W=100;ok(many('kris5')===3,'Woche 100: 3 Käufe');C.W=101;ok(many('kris5')===3,'Uhr eine Woche vor (101): neue Woche, 3 Käufe');
 C.W=100;ok(many('kris5')===0,'Uhr zurück auf 100: keine neuen Käufe');C.W=101;ok(many('kris5')===0,'wieder vor auf 101: keine neuen Käufe');
 let tot=0;for(let r=0;r<20;r++){C.W=r%2?101:100;tot+=many('kris5')}ok(tot===0,'20× hin und her zwischen zwei Wochen: 0 weitere Käufe');
 /* Wechsel ohne Kauf (nur Spiel geöffnet) und zurück: Zähler bleiben */
 C.save.mis={};C.W=300;ok(many('kris5')===3,'Woche 300: 3 Käufe');tot=0;for(let r=0;r<10;r++){C.W=301;st();C.W=300;tot+=many('kris5')}ok(tot===0,'10× vor auf 301 ohne Kauf und zurück: 0 weitere Käufe in Woche 300');
 C.W=301;ok(many('kris5')===3,'echte Woche 301 danach: ihre 3 Käufe');
 /* große Sprünge: höchstens ein Satz je neuer, späterer Woche */
 C.save.mis={};C.W=500;many('kris5');tot=0;for(let r=1;r<=10;r++){C.W=500+60*r;tot+=many('kris5');C.W=500;tot+=many('kris5')}ok(tot===30,'10 große Sprünge vor (je in eine neue Woche) und zurück: genau 10 Sätze, zurück nie ('+tot+')');
 C.W=501;ok(many('kris5')===0,'echte nächste Woche: gesperrt, bis die Zeit die letzte Kauf-Woche erreicht (Vorstellen verbraucht künftige Wochen)');
 /* Missionen: wie vor §112 */
 C.save.mis={};C.W=200;let m=st();m.wc.kills=7;m.wcl[0]=1;C.W=201;m=st();ok(!m.wc.kills&&!m.wcl[0],'Missionen: neue Woche leert Fortschritt und Abholungen');
 m.wc.kills=4;C.W=200;m=st();ok(!m.wc.kills&&m.w===200,'Missionen: Uhr zurück leert wie bisher (unverändertes Verhalten)');
 ok(JSON.stringify(SHOPX.carry({'$kris5':2,'$w':5,kills:9}))==='{"$kris5":2,"$w":5}'&&JSON.stringify(SHOPX.carry([]))==='{}'&&JSON.stringify(SHOPX.carry('x'))==='{}','carry: nur Laden-Schlüssel, immer');
 ok(SHOPX.live({'$w':9},5)&&!SHOPX.live({'$w':3},5)&&!SHOPX.live({},5)&&!SHOPX.live({'$w':NaN},5)&&SHOPX.live({'$w':5},5),'live: Zähler gelten bis einschließlich ihrer Woche');
 for(const bad of['x',[],null,5]){C.save.mis={d:C.T,w:C.W,wc:bad,dc:bad};const mm=st();ok(mm.wc&&typeof mm.wc==='object'&&!Array.isArray(mm.wc)&&!Array.isArray(mm.dc),'kaputter Zähler '+JSON.stringify(bad)+' in der laufenden Woche: wird ein Objekt');
   buy('tr3');ok(JSON.parse(JSON.stringify(C.save.mis)).wc['$tr3']===1,'… und der Kauf übersteht das Speichern (JSON)')}}

console.log('5) Quelltext und Leitplanken');
{const M=rd('meta.js'),G=rd('game.js'),I=rd('index.html'),SX=strip(rd('shopx.js'));
 ok(!/document|window|localStorage|Math\.random|Date\.now\(|new Date\(|new (Map|Set|WeakMap)/.test(SX),'shopx.js: kein DOM, kein Zufall, keine Uhr, kein Zwischenspeicher');
 const B=M.slice(M.indexOf('function shxBuy'),M.indexOf('/* Tipp-Sperre'));
 ok(/const m=misState\(\),b=SHOPX\.buy\(k,shxCtx\(\),m\.wc\);if\(!b\)return null/.test(B),'Kauf prüft erneut mit dem Wochenzähler der Missionen');
 ok(/\n\s*save\.star-=b\.cost;m\.wc\[b\.key\]=b\.used;/.test(B)&&B.indexOf('m.wc[b.key]')<B.indexOf('grant(Rw)')&&/grant\(Rw\);store\(\)/.test(B)&&!/await|setTimeout|Promise/.test(B),'abziehen und zählen vor grant, sofort speichern, ohne Unterbrechung');
 ok(/if\(!SHOPX\.heroOk\(h\)\|\|BYR\[5\]\.indexOf\(h\)<0\)return null/.test(B),'Held nur aus BYR (ohne cat): Turm-Helden abgelehnt');
 ok(/BYR\[5\]\.filter\(SHOPX\.heroOk\)/.test(M),'Helden-Auswahl zeigt nur Standard-Helden');
 ok(/function misState\(\)\{const m=save\.mis;if\(m\.d!==today\(\)\)\{m\.d=today\(\);m\.dc=\{\};m\.dcl=\{\}\}if\(m\.w!==weekNo\(\)\)\{const o=m\.wc;m\.w=weekNo\(\);m\.wc=typeof SHOPX!=='undefined'\?SHOPX\.carry\(o\):\{\};m\.wcl=\{\}\}/.test(M),'misState: Wochenwechsel wie bisher, nur Laden-Zähler über SHOPX.carry');
 ok(/if\(b\.fresh\)for\(const q in m\.wc\)if\(q\.charAt\(0\)===SHOPX\.CFG\.key\)delete m\.wc\[q\];/.test(B)&&/\n\s*m\.wc\[SHOPX\.CFG\.wk\]=b\.week;/.test(B),'Kauf: alte Laden-Zähler nur bei späterer Woche verwerfen, Woche merken');
 const SL=strip(rd('shopx.js'));ok(/tapMs:\d+/.test(SL)&&SHOPX.CFG.tapMs>=300&&SHOPX.CFG.tapMs<=800,'Doppeltipp-Sperre als Konstante (tapMs '+SHOPX.CFG.tapMs+' ms)');
 const CF=M.slice(M.indexOf('function shxConfirm'),M.indexOf('function shxHero'));ok(/const t0=performance\.now\(\);shxLock\(\)\}/.test(CF)&&['shxDone','shxFail','shxHero','shxBack'].every(f=>new RegExp('function '+f+'[\\s\\S]*?shxLock\\(\\)').test(M))&&/ok:\(\)=>\{if\(used\|\|performance\.now\(\)-t0<SHOPX\.CFG\.tapMs\)return;used=true;/.test(CF),'jeder Bildschirm im Kaufablauf mit Tipp-Sperre (shxLock), „Kaufen“ zusätzlich zeitgeprüft und einmalig');
 const def=G.slice(G.indexOf('const DEF='),G.indexOf('const DEF=')+3000);ok(!/shop|shx/i.test(def),'kein neues Feld im Standard-Spielstand (DEF)');
 ok(/back:!!\(L&&L\.back\)/.test(M)&&/LGB\.state\(save\.login,today\(\)\)/.test(M),'Uhr-Rücksprung über den Login-Stand (kein eigenes Feld)');
 ok(I.indexOf('shopx.js')>0&&I.indexOf('shopx.js')<I.indexOf('"game.js"'),'shopx.js lädt vor game.js');
 const L=[...I.matchAll(/href="([\w.-]+\.css)"/g)].map(m=>m[1]);ok(L.includes('shop.css')&&L[L.length-1]==='uie.css','shop.css eingebunden, uie.css bleibt das letzte Stylesheet');
 const C=strip(rd('shop.css')),sels=[...C.matchAll(/([^{}@]+)\{[^{}]*\}/g)].map(m=>m[1].trim());
 ok(sels.length>=8&&sels.every(s=>s.split(',').every(x=>/^#sheet \.shx/.test(x.trim()))),'shop.css: jeder Selektor nur im Fenster und mit .shx…');
 ok(!/url\(|animation|transition|@keyframes/.test(C),'shop.css: keine Bilder, keine Animation (Sparsam-fest)');
 ok(/class="ilist shopl"/.test(M)&&!/class="ilist shopl shx/.test(M)&&/class="ilist shx"/.test(M),'bisheriges Angebot unverändert (eigene Liste .shx, keine .lackn)')}
{const files=fs.readdirSync(dir).filter(f=>f.endsWith('.js')),src=files.map(f=>strip(rd(f))).join('\n');
 const names=['SHOPX','MISK','misObj','SHXL','shxLock','shxBack','shxCtx','shxWhy','shxHTML','shxBuy','shxDone','shxFail','shxConfirm','shxHero','shxOpen'];
 const dup=names.filter(nm=>(src.match(new RegExp('\\b(?:const|let|var|function)\\s+'+nm+'\\s*[=(]|,\\s*'+nm+'\\s*=(?!=)','g'))||[]).length!==1);
 ok(!dup.length,'neue globale Namen nur einmal deklariert (kein Konflikt mit anderen Dateien) '+dup.join(','))}
{const E=/^\+\s*save\.star-=b\.cost;m\.wc\[b\.key\]=b\.used;\s*(\/\*[^*]*\*\/)?\s*$/m,G=/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/,src=E.source;
 ok(['heldenseite.js','turm-material.js','uipaket-c.js','uipaket-d.js'].every(f=>fs.readFileSync(path.join(__dirname,f),'utf8').includes("add.replace(/"+src+"/m,'')")),'Leitplanken-Tests: dieselbe enge Ausnahme in allen vier');
 const t=a=>G.test(a.replace(E,''));ok(!t('+  save.star-=b.cost;m.wc[b.key]=b.used;   /* §112 */')&&t('+  save.star-=b.cost;m.wc[b.key]=b.used;save.gems+=9;')&&t('+ save.star-=b.cost;m.wc[b.key]=b.used; /* x */ save.n=1')&&t('+  save.star-=b.cost;m.wc[b.key]=b.used;\n+  save.star-=b.cost;m.wc[b.key]=b.used;')&&t('+save.gems+=5;'),'Ausnahme nur für genau diese eine Zeile (Zusätze und Kopien schlagen an)')}
{let s='';try{s=cp.execSync('git status --porcelain -- img',{cwd:dir,encoding:'utf8'})+cp.execSync('git status --porcelain -- android www/guard.js tests/sim-unabhaengig.js',{cwd:path.join(dir,'..'),encoding:'utf8'})}catch(e){s='?'}s=require('./lib/helfer').ohneFreigabe(s);
 ok(s.trim()==='','www/img, android/, guard.js und sim-unabhaengig unverändert '+s.trim().slice(0,100))}
{const A=fs.readFileSync(path.join(dir,'..','android','app','build.gradle'),'utf8');ok(/versionCode 95/.test(A)&&/versionName "3\.8\.1"/.test(A),'Android 95 / 3.8.1')}

(async()=>{
if(PORT)try{console.log('6) Im Browser');
  const {chromium}=require('playwright');const b=await chromium.launch();
  const open=async(w,h,ctx)=>{const c=ctx||await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});const pg=await c.newPage();pg.errs=[];pg.on('pageerror',e=>pg.errs.push(String(e)));
    await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1300);
    await pg.evaluate(()=>closeModal());return pg};
  const ctx=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1});let pg=await open(360,640,ctx);
  /* Spieler mit allem freigeschaltet */
  const setup=`(()=>{save.star=5000;save.cleared=600;save.twr=save.twr||{};save.twr.best=900;save.login={day:3,last:'2020-1-1'};const id=Object.keys(save.owned)[0];save.owned[id].ev=13;misState().wc={};})()`;
  /* a) Kauf mit Bestätigung, Mehrfach-Tipp, Limit */
  const A=await pg.evaluate(async s=>{eval(s);const W=ms=>new Promise(z=>setTimeout(z,ms)),tm=SHOPX.CFG.tapMs+80;const k0=save.bag.kris||0,st0=save.star;openShop();
    const row=document.querySelector('#sheet [data-a="w"][data-k="kris5"]');const lab=row.getAttribute('aria-label');row.click();
    const conf=/Kaufen\?/.test(document.getElementById('sheet').textContent);const ok1=document.querySelector('#sheet [data-a="ok"]');ok1.click();const early=(save.bag.kris||0)===k0&&/Kaufen\?/.test(document.getElementById('sheet').textContent);
    mAct.ok();const none=(save.bag.kris||0)===k0&&/Kaufen\?/.test(document.getElementById('sheet').textContent);await W(tm);const late=!ok1.disabled;
    const h=mAct;for(let i=0;i<5;i++)h.ok();   /* derselbe Handler fünfmal: der zweite bis fünfte Aufruf findet den Kauf schon gezählt */
    const done=/Gekauft ✓/.test(document.getElementById('sheet').textContent);const one={kris:(save.bag.kris||0)-k0,star:st0-save.star,cnt:misState().wc['$kris5'],early,none,late};
    await W(tm);document.querySelector('#sheet [data-a="back"]').click();await W(tm);
    for(let i=0;i<5;i++){const r=document.querySelector('#sheet [data-a="w"][data-k="kris5"]');if(r.disabled)break;r.click();await W(tm);document.querySelector('#sheet [data-a="ok"]').click();await W(tm);document.querySelector('#sheet [data-a="back"]').click();await W(tm)}
    const r2=document.querySelector('#sheet [data-a="w"][data-k="kris5"]');const raw=JSON.parse(localStorage.getItem('aetherklingen-v2')||'{}');
    return{lab,conf,done,one,total:(save.bag.kris||0)-k0,spent:st0-save.star,dis:r2.disabled,txt:r2.textContent,raw:raw.mis&&raw.mis.wc&&raw.mis.wc['$kris5'],keys:Object.keys(raw).filter(k=>/shop|shx/i.test(k))}},setup);
  ok(A.conf&&A.done,'Zeile → „Kaufen?“ → „Gekauft ✓“');ok(A.one.early&&A.one.none&&A.one.late,'„Kaufen“ zählt erst nach '+SHOPX.CFG.tapMs+' ms: Tipp und Handler-Aufruf davor kaufen nichts, die Taste ist dabei nicht grau');ok(A.one.kris===5&&A.one.star===120&&A.one.cnt===1,'Kauf-Handler fünfmal hintereinander: genau ein Kauf (+5 Kristalle, ✦ 120, Zähler 1) '+JSON.stringify(A.one));
  ok(A.total===15&&A.spent===360&&A.dis&&/noch 0\/3/.test(A.txt)&&/diese Woche gekauft/.test(A.txt),'Limit 3: danach gesperrt mit „noch 0/3 · diese Woche gekauft“ ('+A.total+' Kristalle)');
  ok(/noch 3 von 3 diese Woche/.test(A.lab),'Vorlesetext nennt den Rest ('+A.lab+')');ok(A.raw===3&&A.keys.length===0,'gespeichert im Wochenzähler (mis.wc.$kris5 = 3), kein neues Spielstand-Feld');
  /* a2) echter Doppeltipp mit dem Finger (Touch) auf Zeile und Helden-Kachel */
  for(const [w,h] of[[360,640],[320,568],[280,520]]){const tc=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true,isMobile:true});const tp=await open(w,h,tc);
    await tp.evaluate(s=>{eval(s);openShop()},setup);
    const pt=async k=>{const r=await tp.evaluate(k=>{const e=document.querySelector(`#sheet [data-a="w"][data-k="${k}"]`);e.scrollIntoView({block:'center'});const q=e.getBoundingClientRect();return{x:q.left+q.width*.3,y:q.top+q.height/2}},k);return r};
    const st0=await tp.evaluate(()=>save.star);
    for(const k of['akern','kris5']){const p=await pt(k);await tp.touchscreen.tap(p.x,p.y);await tp.waitForTimeout(80);await tp.touchscreen.tap(p.x,p.y);await tp.waitForTimeout(60);
      const t=await tp.evaluate(()=>document.getElementById('sheet').textContent);ok(/Kaufen\?/.test(t)&&!/Gekauft/.test(t),w+'×'+h+' Doppeltipp auf „'+k+'“: Bestätigung bleibt offen, nichts gekauft');await tp.evaluate(()=>openShop())}
    {const p=await pt('h6');await tp.touchscreen.tap(p.x,p.y);await tp.waitForTimeout(400);
     const q=await tp.evaluate(()=>{const e=document.querySelectorAll('#sheet .dgrid .tile')[5];const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}});
     await tp.touchscreen.tap(q.x,q.y);await tp.waitForTimeout(80);await tp.touchscreen.tap(q.x,q.y);await tp.waitForTimeout(60);
     const t=await tp.evaluate(()=>document.getElementById('sheet').textContent);ok(!/Gekauft/.test(t),w+'×'+h+' Doppeltipp auf eine Helden-Kachel: nichts gekauft');
     await tp.evaluate(()=>{const H=HEROES.find(x=>!x.cat);shxConfirm(SHOPX.byK('h6'),H)})}
    const st1=await tp.evaluate(()=>save.star);ok(st1===st0,w+'×'+h+' nach allen Doppeltipps: kein Sternenstaub ausgegeben');
    /* sechs schnelle Tipps auf dieselbe Stelle über dem 6★-Angebot (Auswahl, Kachel, Bestätigung): nichts gekauft */
    {await tp.evaluate(()=>openShop());await tp.waitForTimeout(SHOPX.CFG.tapMs+80);const p=await pt('h6');const s0=await tp.evaluate(()=>save.star);
     for(let i=0;i<6;i++){await tp.touchscreen.tap(p.x,p.y);await tp.waitForTimeout(80)}const s1=await tp.evaluate(()=>({st:save.star,t:document.getElementById('sheet').textContent}));
     ok(s1.st===s0&&!/Gekauft/.test(s1.t),w+'×'+h+' sechs schnelle Tipps über das 6★-Angebot: nichts gekauft')}
    /* nach dem Kauf mehrfach auf „Kaufen“ weitertippen: nur der eine Wochen-Kauf, kein normales Angebot nebenbei */
    {await tp.evaluate(()=>{openShop()});await tp.waitForTimeout(SHOPX.CFG.tapMs+80);const p=await pt('tr3');await tp.touchscreen.tap(p.x,p.y);await tp.waitForTimeout(SHOPX.CFG.tapMs+80);
     const k=await tp.evaluate(()=>{const e=document.querySelector('#sheet [data-a="ok"]').getBoundingClientRect();return{x:e.left+e.width/2,y:e.top+e.height*.3,books:save.books,ess:Object.values(save.ess).reduce((a,b)=>a+b,0),st:save.star,h:Object.keys(save.owned).length}});
     for(let i=0;i<6;i++){await tp.touchscreen.tap(k.x,k.y);await tp.waitForTimeout(120)}
     const e=await tp.evaluate(()=>({books:save.books,ess:Object.values(save.ess).reduce((a,b)=>a+b,0),st:save.star,h:Object.keys(save.owned).length,tr:misState().wc['$tr3']}));
     ok(e.st===k.st-100&&e.books===k.books&&e.ess===k.ess&&e.h===k.h&&e.tr===1,w+'×'+h+' sechs Tipps auf „Kaufen“: genau ein Trank-Set, kein Kunstbuch, keine Essenzen, kein Held '+JSON.stringify({st:k.st-e.st,b:e.books-k.books,e:e.ess-k.ess}))}
    /* zwölf Tipps (150 ms) auf „Kaufen“, „Weiter einkaufen“ und „Zurück“: danach liegen keine Sofortkauf-Zeilen unter dem Finger */
    for(const [lab,sel] of[['Kaufen','[data-a="ok"]'],['Weiter einkaufen','done'],['Zurück','[data-a="back"]']]){
      await tp.evaluate(()=>{misState().wc={};save.star=5000;openShop()});await tp.waitForTimeout(SHOPX.CFG.tapMs+80);const p=await pt('kris5');await tp.touchscreen.tap(p.x,p.y);await tp.waitForTimeout(SHOPX.CFG.tapMs+80);
      if(sel==='done'){const o=await tp.evaluate(()=>{const e=document.querySelector('#sheet [data-a="ok"]').getBoundingClientRect();return{x:e.left+e.width/2,y:e.top+e.height/2}});await tp.touchscreen.tap(o.x,o.y);await tp.waitForTimeout(SHOPX.CFG.tapMs+80)}
      const k=await tp.evaluate(sel=>{const e=document.querySelector('#sheet '+(sel==='done'?'[data-a="back"]':sel)).getBoundingClientRect();return{x:e.left+e.width/2,y:e.top+e.height/2,books:save.books,gems:save.gems,ess:Object.values(save.ess).reduce((a,b)=>a+b,0),h:Object.keys(save.owned).length,kr:save.bag.kris||0}},sel);
      for(let i=0;i<12;i++){await tp.touchscreen.tap(k.x,k.y);await tp.waitForTimeout(150)}
      const e=await tp.evaluate(()=>({books:save.books,gems:save.gems,ess:Object.values(save.ess).reduce((a,b)=>a+b,0),h:Object.keys(save.owned).length,kr:save.bag.kris||0}));
      ok(e.books===k.books&&e.gems===k.gems&&e.ess===k.ess&&e.h===k.h,w+'×'+h+' zwölf Tipps auf „'+lab+'“: kein Kunstbuch, keine Juwelen, keine Essenzen, kein Held nebenbei '+JSON.stringify({b:e.books-k.books,g:e.gems-k.gems,e:e.ess-k.ess,h:e.h-k.h,kris:e.kr-k.kr}))}
    await tp.evaluate(()=>{const H=HEROES.find(x=>!x.cat);shxConfirm(SHOPX.byK('h6'),H)});
    await tp.waitForTimeout(SHOPX.CFG.tapMs+80);const ok2=await tp.evaluate(()=>{const e=document.querySelector('#sheet [data-a="ok"]');const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,dis:e.disabled,st:save.star}});
    await tp.touchscreen.tap(ok2.x,ok2.y);await tp.waitForTimeout(80);const fin=await tp.evaluate(()=>({t:document.getElementById('sheet').textContent,st:save.star}));
    ok(!ok2.dis&&/Gekauft ✓/.test(fin.t)&&fin.st===ok2.st-800,w+'×'+h+' bewusster Tipp auf „Kaufen“ danach: gekauft');
    ok(!tp.errs.length,w+'×'+h+' Touch: keine Seitenfehler');await tc.close()}
  /* a2b) Tastatur: Enter mehrfach vom Wochen-Angebot aus kauft nichts ohne Bestätigung */
  {const kp=await open(360,640);await kp.evaluate(s=>{eval(s);openShop()},setup);await kp.waitForTimeout(SHOPX.CFG.tapMs+80);
   const s0=await kp.evaluate(()=>{document.querySelector('#sheet [data-k="kris5"]').focus();return{st:save.star,h:Object.keys(save.owned).length}});
   for(let i=0;i<8;i++){await kp.keyboard.press('Enter');await kp.waitForTimeout(SHOPX.CFG.tapMs+80)}
   const s1=await kp.evaluate(()=>({st:save.star,h:Object.keys(save.owned).length}));ok(s1.st===s0.st&&s1.h===s0.h,'Tastatur: 8× Enter vom Wochen-Angebot aus: nichts gekauft (Fokus auf „Zurück“ bzw. „Schließen“)');
   ok(!kp.errs.length,'Tastatur: keine Seitenfehler');await kp.close()}
  /* a3) echte Uhr: zwei Wochen hin und her (Systemzeit gestellt) */
  {const cc=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1});const cp2=await cc.newPage();cp2.errs=[];cp2.on('pageerror',e=>cp2.errs.push(String(e)));
   const sat=new Date(2026,11,12,12),sun=new Date(2026,11,13,12);await cp2.clock.setFixedTime(sat);
   await cp2.goto('http://localhost:'+PORT+'/index.html');await cp2.waitForTimeout(900);await cp2.evaluate(()=>{try{endStory()}catch(e){};closeModal()});await cp2.waitForTimeout(600);
   const many=()=>cp2.evaluate(()=>{save.star=1e5;closeModal();let g=0;for(let i=0;i<10;i++)if(shxBuy('kris5',-1))g++;return{g,w:weekNo(),back:shxCtx().back}});
   const r=[];r.push(await many());await cp2.clock.setFixedTime(sun);r.push(await many());for(let i=0;i<4;i++){await cp2.clock.setFixedTime(i%2?sun:sat);r.push(await many())}
   ok(r[0].w!==r[1].w,'Samstag und Sonntag liegen in verschiedenen Wochen ('+r[0].w+'/'+r[1].w+')');
   ok(r[0].g===3&&r[1].g===3&&r.slice(2).every(x=>x.g===0),'Uhr Samstag ↔ Sonntag viermal hin und her: 3 + 3, danach 0 Käufe '+JSON.stringify(r.map(x=>x.g)));
   /* Wechsel ohne Kauf: Sonntag nur öffnen (misState über updBadges), zurück auf Samstag */
   await cp2.clock.setFixedTime(new Date(2026,11,19,12));await cp2.evaluate(()=>{misState().wc={}});const r2=[];r2.push(await many());
   for(let i=0;i<5;i++){await cp2.clock.setFixedTime(new Date(2026,11,20,12));await cp2.evaluate(()=>{updBadges();misState()});await cp2.clock.setFixedTime(new Date(2026,11,19,12));r2.push(await many())}
   await cp2.clock.setFixedTime(new Date(2026,11,20,12));r2.push(await many());
   ok(r2[0].g===3&&r2.slice(1,6).every(x=>x.g===0)&&r2[6].g===3,'Uhr 5× vor ohne Kauf und zurück: keine weiteren Käufe, die echte nächste Woche hat ihre 3 '+JSON.stringify(r2.map(x=>x.g)));
   ok(!cp2.errs.length,'Uhr-Test: keine Seitenfehler');await cc.close()}
  /* b) Neuladen: Limit bleibt; Wochenwechsel leert */
  await pg.close();pg=await open(360,640,ctx);
  const B=await pg.evaluate(()=>{const a=SHOPX.state(SHOPX.byK('kris5'),shxCtx(),misState().wc).left;save.mis.w=save.mis.w-1;save.mis.wc['$w']=save.mis.wc['$w']-1;   /* letzter Kauf in der Vorwoche */const c=misState().wc['$kris5'],l=SHOPX.state(SHOPX.byK('kris5'),shxCtx(),misState().wc).left;return{a,c,l}});
  ok(B.a===0,'nach Neuladen: Limit bleibt erreicht');ok(B.l===3,'neue Woche (letzter Kauf in der Vorwoche): wieder 3/3');
  /* c) 6★-Held: Auswahl ohne Turm-Helden, Stufe 6, Limit 1 */
  const C=await pg.evaluate(async s=>{eval(s);openShop();document.querySelector('#sheet [data-a="w"][data-k="h6"]').click();await new Promise(z=>setTimeout(z,SHOPX.CFG.tapMs+80));
    const ids=[...document.querySelectorAll('#sheet .dgrid .tile')].map(t=>+t.dataset.h);const anyCat=ids.some(i=>HEROES[i].cat);
    const pick=HEROES.find(h=>!h.cat&&!save.owned[h.id]);document.querySelector(`#sheet .tile[data-h="${pick.id}"]`).click();const conf=/auf 6★/.test(document.getElementById('sheet').textContent);
    await new Promise(z=>setTimeout(z,SHOPX.CFG.tapMs+80));document.querySelector('#sheet [data-a="ok"]').click();const got=save.owned[pick.id],t=document.getElementById('sheet').textContent;
    const jin=HEROES.find(h=>h.cat==='turm');misState().wc={};const st=save.star,rej=shxBuy('h6',jin.id)===null&&save.star===st&&!save.owned[jin.id];
    misState().wc={'$h6':1,'$w':weekNo()};const lim=shxBuy('h6',pick.id)===null;closeModal();
    return{n:ids.length,anyCat,conf,ev:got&&got.ev,six:/★★★★★★/.test(t),rej,lim,std:ids.length===HEROES.filter(h=>!h.cat&&!h.ex).length}},setup);
  ok(C.std&&!C.anyCat,'Helden-Auswahl: alle '+C.n+' Standard-Helden, kein Turm-Held');ok(C.conf&&C.ev===5&&C.six,'gekauft: Held auf 6★ (ev 5), Anzeige mit 6 Sternen');
  ok(C.rej,'Turm-Held (Jin) direkt angefragt: abgelehnt, nichts abgezogen, nicht im Besitz');ok(C.lim,'6★-Held: Limit 1 je Woche');
  /* d) Ablehnung ohne Freischaltung */
  const D=await pg.evaluate(()=>{const o={};misState().wc={};save.star=5000;save.cleared=50;save.twr.best=10;for(const id in save.owned)save.owned[id].ev=0;
    openShop();const row=k=>document.querySelector(`#sheet [data-a="w"][data-k="${k}"]`);
    o.txt={h6:row('h6').textContent,tm15:row('tm15').textContent,akern:row('akern').textContent,item5:row('item5').textContent};o.dis=['h6','tm15','akern','item5'].every(k=>row(k).disabled);o.free=!row('kris5').disabled&&!row('tr3').disabled;
    const st=save.star;o.buy=['h6','tm15','akern','item5'].every(k=>shxBuy(k,0)===null)&&save.star===st;
    shxOpen('tm15');o.fail=/Nicht möglich/.test(document.getElementById('sheet').textContent)&&/Turm-Rekord 800/.test(document.getElementById('sheet').textContent);
    save.cleared=600;save.items.length=0;for(let i=0;i<300;i++)save.items.push(makeItem(60,1,++save.iu));o.inv=shxBuy('item5',0)===null;save.items.length=0;
    const fut=(()=>{const d=new Date();d.setDate(d.getDate()+3);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()})();save.login={day:4,last:fut};o.back=shxBuy('kris5',0)===null&&shxCtx().back;
    save.login={day:4,last:'2020-1-1'};save.star=10;o.lack=shxBuy('kris5',0)===null&&/fehlt ✦ 110/.test((openShop(),document.querySelector('#sheet [data-k="kris5"]').textContent));closeModal();return o});
  ok(D.dis&&D.free,'gesperrte Angebote nicht antippbar, Kristalle und Tränke frei');
  ok(/ab Story-Stufe 100/.test(D.txt.h6)&&/ab Turm-Rekord 800/.test(D.txt.tm15)&&/14★/.test(D.txt.akern)&&/ab Story-Stufe 60/.test(D.txt.item5),'Sperrgründe sichtbar '+JSON.stringify(D.txt));
  ok(D.buy&&D.fail,'direkter Kauf ohne Freischaltung abgelehnt, nichts abgezogen, Fenster „Nicht möglich“ mit Grund');ok(D.inv,'volles Inventar: Ausrüstung abgelehnt');
  ok(D.back,'Uhr vor der letzten Login-Abholung: abgelehnt');ok(D.lack,'zu wenig Sternenstaub: abgelehnt, „fehlt ✦ 110“');
  /* e) alter Spielstand ohne Zähler (mis ohne wc) */
  await pg.close();
  await ctx.addInitScript(()=>{if(sessionStorage.getItem('shxT'))return;sessionStorage.setItem('shxT','1');const raw=JSON.parse(localStorage.getItem('aetherklingen-v2'));raw.mis={d:'2020-1-1',w:1};raw.star=500;localStorage.setItem('aetherklingen-v2',JSON.stringify(raw))});
  pg=await open(360,640,ctx);
  const E=await pg.evaluate(()=>{openShop();const r=document.querySelector('#sheet [data-k="kris5"]');const t=r.textContent;const ok1=shxBuy('kris5',0)!==null;closeModal();return{t,ok1,wc:JSON.stringify(misState().wc)}});
  ok(/noch 3\/3/.test(E.t)&&E.ok1&&JSON.parse(E.wc)['$kris5']===1,'alter Stand ohne Wochenzähler: lädt, Limit voll, Kauf zählt '+E.wc);
  {const c3=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:1});const p3=await open(360,640,c3);
   const F=await p3.evaluate(async()=>{save.mis={d:today(),w:weekNo(),wc:[],dc:'x'};save.star=500;store();const a=shxBuy('kris5',-1)!==null;store();closeModal();return{a}});
   await p3.reload();await p3.waitForTimeout(1500);const G=await p3.evaluate(()=>({wc:JSON.stringify(misState().wc),left:SHOPX.state(SHOPX.byK('kris5'),shxCtx(),misState().wc).left}));
   ok(F.a&&JSON.parse(G.wc)['$kris5']===1&&G.left===2,'laufende Woche mit kaputtem Zähler (Liste): Kauf zählt und übersteht das Neuladen '+G.wc);ok(!p3.errs.length,'kaputter Zähler: keine Seitenfehler');await c3.close()}
  ok(!pg.errs.length,'keine Seitenfehler '+pg.errs.slice(0,2).join(' | '));await pg.close();
  /* f) Passform und Sparsam */
  for(const [w,h] of[[360,640],[320,568],[280,520]])for(const q of[0,2]){const p2=await open(w,h);
    const R=await p2.evaluate(async q=>{save.opt.q=q;syncQ();save.star=150;save.gold=1000;save.cleared=50;misState().wc={'$tr3':2,'$w':weekNo()};openShop();await new Promise(z=>setTimeout(z,120));
      const sh=document.getElementById('sheet'),r=sh.getBoundingClientRect(),rows=[...sh.querySelectorAll('.shx .irow')];
      const out=rows.filter(c=>{const a=c.getBoundingClientRect();return a.left<r.left-0.5||a.right>r.right+0.5}).length;
      const clip=rows.filter(c=>[...c.querySelectorAll('b,small,em')].some(e=>e.scrollWidth>e.clientWidth+1)).length;
      const ov=(a,b)=>{const p=a.getBoundingClientRect(),q=b.getBoundingClientRect();return p.left<q.right-0.5&&q.left<p.right-0.5&&p.top<q.bottom-0.5&&q.top<p.bottom-0.5};
      const olap=rows.filter(c=>{const p=[...c.querySelectorAll('.shxi,.shxt>b,.shxt>small,.shxw')];return p.some((a,i)=>p.some((q,j)=>j>i&&ov(a,q)))}).length;
      const minH=Math.min(...rows.map(c=>c.getBoundingClientRect().height)),maxH=Math.max(...rows.map(c=>c.getBoundingClientRect().height));sh.scrollTop=sh.scrollHeight;await new Promise(z=>setTimeout(z,50));
      const x=sh.querySelector('[data-a="x"]').getBoundingClientRect(),last=rows[rows.length-1].getBoundingClientRect();
      const an=rows.map(c=>getComputedStyle(c).animationName+getComputedStyle(c).transitionDuration).join();
      const old=sh.querySelectorAll('.shopl .irow').length,lackn=[...sh.querySelectorAll('.lackn')].length;
      const ret={n:rows.length,out,clip,olap,minH,maxH,xVis:x.bottom<=innerHeight&&x.top>=0,lastVis:last.bottom<=x.top+1,docX:document.documentElement.scrollWidth>innerWidth,an,old,lackn};
      closeModal();save.opt.q=0;syncQ();return ret},q);
    const tag=w+'×'+h+(q?' Sparsam':'');
    ok(R.n===6&&R.out===0&&R.clip===0&&R.olap===0,tag+': 6 Wochen-Angebote, nichts abgeschnitten oder überlappt ('+JSON.stringify({out:R.out,clip:R.clip,olap:R.olap})+')');
    ok(R.maxH<=96,tag+': kompakte Zeilen (höchstens 96 px, kein Umbruch mitten im Wort: '+Math.round(R.maxH)+' px)');
    ok(R.minH>=44&&R.xVis&&R.lastVis&&!R.docX,tag+': Zeilen ≥ 44 px, letzte Zeile über „Schließen“ erreichbar, kein waagrechtes Scrollen');
    ok(R.old===6&&R.lackn===2,tag+': bisheriges Angebot unverändert (6 Zeilen, 2 „fehlt“-Hinweise)');
    ok(R.an.split(',').every(a=>/^none(0s)+$/.test(a)),tag+': keine Animation, kein Übergang');
    ok(!p2.errs.length,tag+': keine Seitenfehler');await p2.close()}
  await b.close()}catch(e){ok(false,'Browser-Teil abgebrochen: '+String(e&&e.message||e).split('\n')[0])}
console.log(bad?`sternenladen: ${n} Prüfungen, ${bad} Fehler${PORT?'':' (ohne Browser)'}`:`sternenladen: ${n} Prüfungen, 0 Fehler${PORT?'':' (ohne Browser)'}`);process.exit(bad?1:0)})();
