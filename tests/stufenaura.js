/* Stufen-Auren 14★–20★ (4.38, CLAUDE.md §89). Aufruf: node tests/stufenaura.js <www> [port] */
const fs=require('fs'),vm=require('vm'),W=process.argv[2]||'www',PORT=process.argv[3];let ok_=0,bad=0;
const ok=(c,n)=>{if(c){ok_++}else{bad++;console.log('✗ '+n)}};
const src=n=>fs.readFileSync(W+'/'+n,'utf8');
const sb={Math,Object,Array,Number};vm.createContext(sb);
vm.runInContext(src('stufenaura.js').replace(/\bconst STAUR=/,'var STAUR='),sb);
const S=sb.STAUR;
ok(!!S&&S.MINR===14&&S.MAXR===20,'Daten: Stufen 14 bis 20');
const KINDS=['ring','seg','spark','orb','arc','glow'];
for(let r=14;r<=20;r++){const L=S.layers(r);ok(Array.isArray(L)&&L.length>=3,'Stufe '+r+' hat Schichten ('+(L&&L.length)+')');
  ok(L.every(x=>KINDS.includes(x.k)&&x.a>0&&x.a<=1&&Object.isFrozen(x)),'Stufe '+r+': gültige, eingefrorene Schichten');
  ok(S.COL[r]&&S.COL[r].length===3,'Stufe '+r+': drei Farben');
  const cnt=L.reduce((a,x)=>a+(x.n||0),0);ok(cnt<=40,'Stufe '+r+': Teilchenzahl im Rahmen ('+cnt+')')}
ok(S.layers(13)===null&&S.layers(5)===null&&S.layers(0)===null,'unter 14 keine Stufen-Aura');
ok(S.layers(25)===S.layers(20)&&S.layers(99)===S.layers(20),'über 20 gilt Stufe 20');
{const has=(r,k)=>S.layers(r).some(x=>x.k===k),n=r=>S.layers(r).filter(x=>x.k==='ring').length;
 ok(n(14)===2&&!has(14,'seg')&&!has(14,'orb')&&has(14,'spark'),'14: Doppelring und aufsteigende Funken');
 ok(S.layers(15).some(x=>x.k==='ring'&&x.p)&&has(15,'spark'),'15: pulsierender Boden und Funken');
 ok(has(16,'seg')&&has(16,'glow'),'16: rotierende Segmente und Randschein');
 ok(has(17,'orb')&&has(17,'arc'),'17: Orbit-Teilchen und Kreisbögen');
 ok(S.layers(18).some(x=>x.c===3)&&!S.layers(17).some(x=>x.c===3)&&!S.layers(19).some(x=>x.c===3),'18: prismatische Farben nur hier');
 ok(has(19,'glow')&&has(19,'spark')&&S.layers(19).some(x=>x.d),'19: Äther-Schimmer mit schwebenden Teilchen');
 ok(S.layers(20).length>S.layers(19).length&&n(20)>=3&&has(20,'seg')&&has(20,'spark')&&S.layers(20).filter(x=>x.k==='glow').length>=2,'20: Apex-Aura mit mehreren Ringen, Funken und Außenschein');
 ok(new Set([14,15,16,17,18,19,20].map(r=>JSON.stringify(S.layers(r)))).size===7,'alle sieben Stufen sind verschieden')}
ok(S.color(18,3,0)!==S.color(18,3,1)&&S.color(14,0)===S.COL[14][0]&&S.color(10,0)==='#fff','Farbe: Prisma wandert, normale Farbe fest');
{let same=true,rng=true;for(let i=0;i<50;i++){if(S.rnd(i,1)!==S.rnd(i,1))same=false;const v=S.rnd(i,2),p=S.phase(3.7,.3,i,1);if(!(v>=0&&v<1&&p>=0&&p<1))rng=false}ok(same&&rng,'Zufallszahl und Phase: fest und in 0..1')}
const FX=src('stufenaurafx.js'),AF=src('armorfx.js'),G=src('game.js');
ok(!/\bnew\b/.test(FX)&&!/\.push\(|\.map\(|\.filter\(|\{\.\.\./.test(FX),'Zeichnung: keine neuen Objekte im Bildlauf');
ok(!/BOLT/.test(AF.slice(AF.indexOf('Stufe 14–20'))),'armorfx: keine Blitze mehr auf der Figur');
ok(/STAURFX\.under\(c,h,p\.x,p\.y,p\.s,time\)/.test(G)&&/STAURFX\.under\(c,fh,x,y,s,time\)/.test(G),'Einbindung: Kampf und Heldenseite');
ok(/stufenaura\.js/.test(src('index.html'))&&/stufenaurafx\.js/.test(src('index.html')),'index.html lädt beide Dateien');
if(!PORT){console.log((bad?'✗ ':'✓ ')+ok_+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)}
(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();
  const TUT={tap:1,art:1,target:1,intent:1,team:1,adv:1,vil:1,auto:1,guard:1,master:1,map:1,summon:1,detail:1};
  const pg=await (await b.newContext({viewport:{width:360,height:640}})).newPage();const errs=[];pg.on('pageerror',x=>errs.push(x.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(2000);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(300);
  await pg.evaluate(t=>{const S=__ae.save;S.tut=Object.assign(S.tut||{},t);S.seen=S.seen||{};S.seen['r0.in']=1;closeModal()},TUT);
  const R=await pg.evaluate(()=>{const o={};const cv=document.createElement('canvas');cv.width=300;cv.height=320;const c=cv.getContext('2d');
    const alpha=(x0,y0,w,h)=>{const d=c.getImageData(x0,y0,w,h).data;let m=0;for(let i=3;i<d.length;i+=4)if(d[i]>m)m=d[i];return m};
    for(let r=13;r<=21;r++){let any=0,face=0,body=0;for(let k=0;k<12;k++){c.clearRect(0,0,300,320);STAURFX.under(c,{r,i:0,id:1},150,290,1,k*.37);any=Math.max(any,alpha(0,0,300,320));
        face=Math.max(face,alpha(135,196,30,36));body=Math.max(body,alpha(125,232,50,36))}   /* Figur (Fuß y=290, Höhe ≈ 100): Kopf und Gesicht y 196–232, Oberkörper y 232–268, Mittelstreifen ±25 */
      o[r]={any,face,body}}
    const t0=performance.now();for(let n=0;n<2000;n++){c.clearRect(0,0,300,320);STAURFX.under(c,{r:20,i:n&3,id:1},150,290,1,n*.016)}o.ms=performance.now()-t0;return o});
  ok(R[13].any===0,'13★: keine Stufen-Aura');
  for(let r=14;r<=21;r++){ok(R[r].any>0,r+'★: zeichnet etwas');ok(R[r].face===0&&R[r].body===0,r+'★: Kopf und Oberkörper bleiben frei ('+R[r].face+'/'+R[r].body+')')}
  ok(R.ms<1500,'2000 Zeichnungen von Stufe 20 in '+Math.round(R.ms)+' ms (< 1500)');
  /* Vorschau 14–20 auf der Heldenseite und im Kampf ohne Fehler */
  const r2=await pg.evaluate(async()=>{const K=HEROES.find(x=>/Nivara/.test(x.name));openDetail(K);let n=0;for(let er=14;er<=20;er++){detForm=er-K.r;renderDetForms();detKick();await new Promise(r=>setTimeout(r,180));n++}closeModal();return n});
  ok(r2===7,'Vorschau 14★–20★ gerendert');
  await pg.evaluate(()=>{const T=__ae.save.twr;T.best=9;closeModal();runTower(10)});await pg.waitForTimeout(1500);
  const r3=await pg.evaluate(async()=>{for(const h of heroes){h.r=20}await new Promise(r=>setTimeout(r,500));return heroes.length});
  ok(r3>=3,'Kampf mit 20★-Helden läuft ('+r3+')');
  ok(errs.length===0,'keine Seitenfehler '+errs.join('|').slice(0,160));
  await b.close();console.log((bad?'✗ ':'✓ ')+ok_+' Prüfungen, '+bad+' Fehler');process.exit(bad?1:0)})().catch(e=>{console.log('✗ '+e.message);process.exit(1)});
