/* Tests für Waffen-Glow und Teilchen (ab Patch 4.4): Daten (weaponfxdata.js), Zeichner (weaponfx.js), Einbindung in drawHero, Speicher, Bild-Schleife.
   Siehe CLAUDE.md §45. Aufruf: node tests/waffenfx.js <www-Ordner> [Port]   – ohne Port: Daten, Quelltext, Zeichner gegen eine Attrappe; mit Port: im echten Spiel. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=process.argv[3];
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8'),strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const ctx={console,Math,JSON,Object,Array,Set,Map,Int16Array,Uint8Array,Float32Array};vm.createContext(ctx);
for(const f of['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js','weaponfxdata.js'])vm.runInContext(rd(f)+'\n',ctx,{filename:f});
vm.runInContext('this.X={HEROES,WEAP,WEAP0,WK,ELEM,WFX,RST}',ctx);
const {HEROES:H,WEAP,WEAP0,WK,ELEM,WFX,RST}=ctx.X;
const SHOWN=[...new Set(H.map(h=>h.w))].sort();

console.log('1) Daten');
ok(Object.isFrozen(WFX)&&Object.isFrozen(WFX.W)&&Object.isFrozen(WFX.TYPE)&&Object.isFrozen(WFX.A)&&Object.isFrozen(WFX.DEFAULT),'alles eingefroren');
ok(JSON.stringify(Object.keys(WFX.W).sort())===JSON.stringify(SHOWN)&&SHOWN.length===12&&SHOWN.includes('rissfokus'),'genau die 12 im Kampf sichtbaren Waffen haben Daten ('+SHOWN.join(', ')+')');
ok(Object.keys(WFX.W).every(k=>WK[k]),'jede Waffe mit Daten gibt es in WEAP');
ok(WEAP0.length===13&&WEAP.length===33,'WEAP/WEAP0 unverändert (13 Ur-Waffen, 33 gesamt mit Sonder-, Alchemist-, Fluchweber-, Berserker- und Abyss-Waffen)');
ok(WEAP.findIndex(w=>w.k==='rissfokus')>WEAP.findIndex(w=>w.k==='doppelaxt')&&WEAP.findIndex(w=>w.k==='doppelaxt')>=WEAP0.length,'Riss-Fokus steht nach der Doppelaxt, hinter dem Schnappschuss WEAP0');
for(const [k,w] of Object.entries(WFX.W)){const g=w.glow,f=w.fx,b=w.boost;
  ok(g.r>=8&&g.r<=40&&g.a>=.1&&g.a<=.6&&g.pulse>=0&&g.pulse<=.5,k+': Glow-Werte im Rahmen (r '+g.r+', a '+g.a+')');
  ok(f&&WFX.TYPE[f.t]&&f.n>=1&&f.n<=WFX.MAXP&&f.spread>=0&&f.spread<=20,k+': Teilchen-Art '+(f&&f.t)+' vorhanden, Anzahl ≤ '+WFX.MAXP);
  ok(b.ready>=0&&b.ready<=1&&b.act>=0&&b.act<=1.2,k+': Verstärkung im Rahmen');
  ok(w.sheet===null||typeof w.sheet==='string',k+': Bild-Zuordnung leer oder Pfad');
  if(typeof w.sheet==='string')ok(fs.existsSync(path.join(dir,'..',w.sheet))||fs.existsSync(path.join(dir,w.sheet)),k+': eingetragene Bilddatei '+w.sheet+' liegt im Repo')}
for(const [k,t] of Object.entries(WFX.TYPE))ok(t.life>0&&t.size>0&&t.a>0&&t.a<=1&&['dot','ring','dia'].includes(t.shape)&&['c','l'].includes(t.col),'Teilchen-Art '+k+' gültig');
ok(WFX.DEFAULT.fx===null&&WFX.DEFAULT.glow.a<=.3,'Standard für übrige Waffen: nur dezenter Glow, keine Teilchen');
ok(WFX.A.length===H.length&&H.length===47,'ein Ankerpunkt-Eintrag je Held (47)');
WFX.A.forEach((a,i)=>ok(a.length>=1&&a.length<=2&&a.every(p=>p[0]>=0&&p[0]<=267&&p[1]>=0&&p[1]<=198),'Held '+i+': 1–2 Ankerpunkte im Sprite (267×198)'));
ok(Object.isFrozen(WFX.G)&&Object.entries(WFX.G).every(([k,v])=>+k>=0&&+k<H.length&&v>=.3&&v<=1),'Glow-Stärke je Held: nur Ids 0–'+(H.length-1)+', Werte 0,3–1');
{const X=vm.runInContext(rd('heldsprites.js')+'\n'+rd('abysprites.js')+'\nHSDX',vm.createContext({Object,Math}));
 ok(H.filter(h=>h.w==='rissfokus').map(h=>h.id).join()==='36,37,38,39','Riss-Fokus: genau die Abyss-Magier 36–39');
 X.list.forEach((d,j)=>{if(!d.orb)return;const a=WFX.A[X.from+j];ok(a.length===1&&a[0][0]===d.orb[0]&&a[0][1]===d.orb[1],'Held '+(X.from+j)+': Ankerpunkt auf dem Leerenkristall des abgeleiteten Sprites ('+a[0].join(',')+')')})}
ok(H.filter(h=>h.w==='dolche').every(h=>WFX.A[h.id].length===2),'Dolche: je ein Ankerpunkt pro Klinge');

console.log('2) Quelltext');
const R=rd('weaponfx.js'),RS=strip(R),D=rd('draw.js'),IDX=rd('index.html'),GU=rd('guard.js');
ok(!/document|window|getContext|createElement/.test(RS),'weaponfx.js enthält keinen DOM-Code');
ok(!/new (?:Map|Set)\(|Math\.random|Date\.now|performance\.now/.test(RS),'keine eigenen Zwischenspeicher, kein Zufall, keine Uhr (alles aus Zeit, id, Index)');
{const a=R.indexOf('BILD-SCHLEIFE:'),b=R.indexOf('ENDE BILD-SCHLEIFE');ok(a>0&&b>a,'Bild-Schleife markiert');const loop=strip(R.slice(a,b));
 ok(loop.length>300,'Bild-Schleife gefunden');
 ok(!/\bnew\b|=>|\.push\(|\.map\(|\.filter\(|\.slice\(|\.concat\(|Array\.from|\[\.\.\.|\{\.\.\./.test(loop),'Bild-Schleife: keine neuen Objekte, Pfeilfunktionen oder Listenkopien');
 ok(!/=\s*\[[^\]]*,[^\]]*\]|=\s*\{\s*[a-z]+\s*:/.test(loop),'Bild-Schleife: keine Listen- oder Objekt-Literale');
 ok(!/`/.test(loop)&&!/'\s*\+|\+\s*'/.test(loop),'Bild-Schleife: keine Schlüsseltexte')}
ok(IDX.indexOf('weaponfxdata.js')>-1&&IDX.indexOf('weaponfxdata.js')<IDX.indexOf('weaponfx.js')&&IDX.indexOf('weaponfx.js')<IDX.indexOf('game.js'),'Ladereihenfolge: Daten, Zeichner, dann game.js');
ok(/typeof WFXR!=='undefined'\)WFXR\.draw\(c,h,t,dx,dy,K\)/.test(D)&&D.indexOf('WFXR.draw')>D.indexOf('ARMFX.draw(c,h,im'),'drawHero ruft den Zeichner im Bild-Helden-Zweig nach der Rüstung');
ok((D.match(/WFXR\.draw/g)||[]).length===1,'genau eine Aufrufstelle');
ok(/\['Glanz',\(\)=>GSP,/.test(GU),'der Glow nutzt GSP, in guard.js angemeldet (kein neuer Speicher)');

console.log('3) Zeichner gegen eine Attrappe');
const calls={};const mk=()=>{const o={globalAlpha:1,globalCompositeOperation:'source-over',fillStyle:'',strokeStyle:'',lineWidth:1};
  for(const m of['fillRect','beginPath','arc','stroke','fill','moveTo','lineTo','closePath'])o[m]=function(){calls[m]=(calls[m]||0)+1};return o};
const G={n:0,last:null,sum:0};const sb={Math,ELEM,WFX,GQ:0,glow:(c,x,y,r,col,a)=>{G.n++;G.last=[x,y,r,col,a];G.sum+=a}};vm.createContext(sb);vm.runInContext(rd('weaponfx.js')+'\nthis.WFXR=WFXR',sb);
const WF=sb.WFXR,reset=()=>{for(const k in calls)delete calls[k];G.n=0;G.sum=0};
const hero=(i,o)=>({id:i,w:H[i].w,el:H[i].el,gauge:0,ug:0,dash:0,jz:0,...o});
let thrown=0;
for(let q=0;q<3;q++){sb.GQ=q;for(const h of H){reset();const c=mk();try{WF.draw(c,hero(h.id),1.3,-80,-115,.6)}catch(e){thrown++}
  ok(c.globalAlpha===1&&c.globalCompositeOperation==='source-over','GQ '+q+', '+h.name+': Zustand der Zeichenfläche wiederhergestellt');
  ok(G.n>=2*WFX.A[h.id].length,'GQ '+q+', '+h.name+': Glow gezeichnet ('+G.n+')');
  if(q>=2)ok(!(calls.fillRect||calls.arc||calls.fill),'GQ '+q+', '+h.name+': keine Teilchen auf der sparsamen Stufe');
  if(q===0)ok((calls.fillRect||0)+(calls.arc||0)+(calls.fill||0)>=WFX.W[h.w].fx.n*WFX.A[h.id].length*.5,'GQ 0, '+h.name+': Teilchen gezeichnet')}}
ok(thrown===0,'kein Fehler in '+3*H.length+' Aufrufen');
sb.GQ=0;{reset();WF.draw(mk(),hero(12),1.3,0,0,.6);const s12=G.sum;reset();WF.draw(mk(),hero(14),1.3,0,0,.6);const s14=G.sum;ok(s14<s12*.7,'Held 14 (Sonnenstab, eigenes Leuchten): Glow schwächer als Held 12 mit derselben Waffe ('+s14.toFixed(2)+' < '+s12.toFixed(2)+')')}
{reset();let c=mk();WF.draw(c,hero(0),0,0,0,.6);ok(G.n===0,'Zeit 0 (Standbild, Porträt): nichts gezeichnet');
 c=mk();c.globalAlpha=.2;WF.draw(c,hero(0),1,0,0,.6);ok(G.n===0,'fast durchsichtige Figur (Tod, Ausblenden): nichts gezeichnet');
 c=mk();WF.draw(c,{id:99,w:'schild',el:'glut'},1,0,0,.6);ok(G.n===0,'unbekannte id: nichts gezeichnet');
 c=mk();WF.draw(c,null,1,0,0,.6);ok(G.n===0,'kein Held: nichts gezeichnet')}
{reset();WF.draw(mk(),hero(0),1.3,0,0,.6);const base=G.sum;reset();WF.draw(mk(),hero(0,{gauge:100}),1.3,0,0,.6);const rdy=G.sum;reset();WF.draw(mk(),hero(0,{dash:1}),1.3,0,0,.6);const act=G.sum;
 ok(rdy>base*1.1&&act>rdy,'Verstärkung: volle Leiste heller als Ruhe, Angriff am hellsten ('+base.toFixed(2)+' < '+rdy.toFixed(2)+' < '+act.toFixed(2)+')')}
{reset();const a=mk();WF.draw(a,hero(5),2.2,0,0,.6);const c1=JSON.stringify(calls),l1=G.last.join();reset();const b=mk();WF.draw(b,hero(5),2.2,0,0,.6);ok(JSON.stringify(calls)===c1&&G.last.join()===l1,'deterministisch: gleiche Eingabe, gleiche Zeichnung')}
for(const el of Object.keys(ELEM)){reset();WF.draw(mk(),{id:4,w:'axt',el,gauge:0,ug:0},1.1,0,0,.6);ok(G.last[3]===ELEM[el].l||G.last[3]===ELEM[el].c,'Element '+el+': Glow in Elementfarbe')}
{const c=mk(),t0=process.hrtime.bigint();let fr=0;for(let f=0;f<1500;f++)for(let i=0;i<H.length;i++){WF.draw(c,hero(i),f/60,0,0,.6);fr++}
 const ms=Number(process.hrtime.bigint()-t0)/1e6;ok(ms<3750,fr+' Aufrufe ohne Fehler und zügig ('+ms.toFixed(0)+' ms, Attrappe)')}

if(!PORT){console.log(`${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0)}

/* 4) Browser: echtes Zeichnen und echter Kampf */
(async()=>{const {chromium,devices}=require('playwright');const b=await chromium.launch();const pg=await (await b.newContext({...devices['Pixel 7']})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto(`http://localhost:${PORT}/index.html`);await pg.waitForTimeout(1500);
  const r=await pg.evaluate(async()=>{if(typeof endStory==='function')try{endStory()}catch(e){}save.tut=new Proxy({},{get:()=>1});
    const W=ms=>new Promise(z=>setTimeout(z,ms)),out={};for(let i=0;i<100&&(HSPR.ok<HSD.n||HSPR.dv<HSDX.n);i++)await W(100);out.sprites=HSPR.IMG.size;out.nh=HEROES.length;
    const cv=document.createElement('canvas');cv.width=300;cv.height=260;const c=cv.getContext('2d');
    const sum=()=>{const d=c.getImageData(0,0,300,260).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2]+d[i+3];return s};
    const paint=(h,t,q)=>{GQ=q;c.clearRect(0,0,300,260);drawHero(c,h,150,220,1.6,t);return sum()};
    const draw0=WFXR.draw;out.diff=[];
    for(const id of[0,5,9,12,17,22,24,28,32,36]){const h=Object.assign({},HEROES[id],{i:0,tr:[]});const on=paint(h,1.3,0);WFXR.draw=()=>{};const off=paint(h,1.3,0);WFXR.draw=draw0;out.diff.push([id,on-off])}
    {const h=Object.assign({},HEROES[12],{i:0,tr:[]});const q0=paint(h,1.3,0),q2=paint(h,1.3,2);WFXR.draw=()=>{};const o2=paint(h,1.3,2);WFXR.draw=draw0;out.q=[q0,q2,o2]}
    {const h=Object.assign({},HEROES[12],{i:0,tr:[]});WFXR.draw=()=>{};let t0=performance.now();for(let i=0;i<200;i++)paint(h,1+i/60,0);const off=(performance.now()-t0)/200;WFXR.draw=draw0;t0=performance.now();for(let i=0;i<200;i++)paint(h,1+i/60,0);out.cost=[off,(performance.now()-t0)/200]}
    GQ=0;const gsp0=GSP.size;
    for(const h of HEROES)save.owned[h.id]={lv:60,xp:0,aw:0,at:h.id,ev:3,kl:5};
    save.team=[0,5,12,17,28];const sd=customStage({L:20,el:'glut',kind:'test',title:'Test',n:1,waves:[[{t:'golem',el:'erde'},{t:'golem',el:'hain'}]],music:'battle'});startBattle(sd);await W(900);
    out.inBattle=heroes.length;const u=heroes[4];u.hp=Math.round(u.mhp*.5);await doArt(u,false);await W(300);
    out.gsp=[gsp0,GSP.size];out.alive=heroes.some(x=>!x.dead);
    return out});
  console.log('Messung: Kosten je Bild ohne/mit Glow (ms) '+r.cost.map(v=>v.toFixed(2)).join(' → ')+', Glow-Speicher '+r.gsp.join(' → '));
  ok(r.sprites===47&&r.nh===47,'alle 47 Sprites geladen, 11 davon abgeleitet ('+r.sprites+')');
  ok(r.diff.every(d=>d[1]>2000),'echtes Zeichnen: Glow verändert das Bild bei allen geprüften Waffen ('+r.diff.map(d=>d.join(':')).join(' ')+')');
  ok(r.q[1]>r.q[2]&&r.q[0]>r.q[1],'sparsame Stufe: Glow bleibt sichtbar, aber schwächer als die volle Stufe ('+r.q.join(' / ')+')');
  ok(r.cost[1]-r.cost[0]<1.2,'Mehrkosten je Held und Bild unter 1,2 ms ('+r.cost[0].toFixed(2)+' → '+r.cost[1].toFixed(2)+' ms, Software-Zeichnung)');
  ok(r.inBattle===5&&r.alive,'echter Kampf mit 5 Helden und einer Kunst läuft');
  ok(r.gsp[1]<=r.gsp[0]+12&&r.gsp[1]<=120,'Glow-Speicher bleibt klein und begrenzt ('+r.gsp.join(' → ')+')');
  ok(!errs.length,'keine Seitenfehler '+errs.slice(0,3).join(' | '));
  console.log(`${n} Prüfungen, ${bad} Fehler`);await b.close();process.exit(bad?1:0)})();
