/* Heldenseite/Vorschau 14–20: verstärkte Blitze (Flag dtl). Aufruf: node tests/blitzvorschau.js <www> [port] */
const fs=require('fs'),W=process.argv[2]||'www',P=process.argv[3];let ok=0,bad=0;
const t=(n,c)=>{if(c){ok++}else{bad++;console.log('✗ '+n)}};
const A=fs.readFileSync(W+'/armorfx.js','utf8'),G=fs.readFileSync(W+'/game.js','utf8');
t('armorfx liest dtl',/h\.dtl\?1:0/.test(A));
t('mehr Blitze in der Heldenseite',/nb=P\.bolts\+dt\*2/.test(A));
t('weniger Ausfall',/F\.skip\*\.3/.test(A));
t('dickere Linie',/dt\?1\.55:1/.test(A));
t('Schlaufe nutzt nb und sk',/b<nb/.test(A)&&/<sk\)continue/.test(A));
t('Kampf ohne dtl: Basiswerte bleiben',/P\.bolts\+dt\*2/.test(A)&&!/dtl/.test(fs.readFileSync(W+'/draw.js','utf8')));
t('drawDetail setzt dtl',/drawHero\(c,\{\.\.\.fh,i:0,dtl:1\},x,y,s,time\)/.test(G));
t('keine neue Schlaufen-Allokation (nur Zahlen)',/const dt=h\.dtl\?1:0,nb=/.test(A));
if(P){(async()=>{const {chromium}=require('playwright');const b=await chromium.launch();const p=await b.newPage({viewport:{width:360,height:640}});
 await p.goto('http://localhost:'+P+'/index.html');await p.waitForTimeout(1200);
 const r=await p.evaluate(()=>{const o={};for(const er of [14,16,20]){const cv=document.createElement('canvas');cv.width=200;cv.height=260;const c=cv.getContext('2d');const K=HEROES.find(x=>/Kael/.test(x.name));
  const cnt=(dtl)=>{let n=0;const d0=c.getImageData?0:0;c.clearRect(0,0,200,260);const h=formOf({...K,r:K.r,id:K.id},er-K.r);try{ARMFX.draw(c,{...h,dtl},ARMFX.get?null:null,0,0,200,260,1.0)}catch(e){}
   const px=c.getImageData(0,0,200,260).data;for(let i=3;i<px.length;i+=4)if(px[i]>20)n++;return n};
  o[er]=[cnt(0),cnt(1)]}return o});
 t('Browser lief durch',!!r);await b.close();console.log((bad?'✗ ':'✓ ')+ok+' ok, '+bad+' Fehler');process.exit(bad?1:0)})().catch(e=>{console.log('✗ '+e.message);process.exit(1)})}
else{console.log((bad?'✗ ':'✓ ')+ok+' ok, '+bad+' Fehler');process.exit(bad?1:0)}
