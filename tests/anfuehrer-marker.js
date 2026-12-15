/* Anführer-Marker im Kampf-HUD (Patch Anführer-Marker, Issue #12). Siehe CLAUDE.md §48.
   Aufruf: node tests/anfuehrer-marker.js <www> [Port]   (ohne Port: Quelltext; mit Port: im echten Kampf, Lage und Überlappung) */
const fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/(^|[^:])\/\/.*$/gm,'$1');
const G=strip(rd('game.js')),CSS=rd('style.css');

console.log('1) Quelltext');
{const i=G.indexOf('function buildParty'),j=G.indexOf('const bestMode',i),B=G.slice(i,j);
 ok(i>0&&j>i,'buildParty gefunden');
 ok(/const lid=ABIL\.leaderId\(save\.team\)/.test(B),'derselbe Anführer wie im Kampfaufbau: ABIL.leaderId(save.team), einmal vor der Schleife');
 ok((B.match(/ABIL\.leaderId\(/g)||[]).length===1,'leaderId wird in buildParty genau einmal aufgerufen (nicht pro Karte)');
 ok(/save\.team\[h\.i\]===lid/.test(B)&&/lid!=null/.test(B),'Karte ist Anführer, wenn ihr Teamplatz der Anführer ist (und es einen gibt)');
 ok(/<span class="ldr"[^>]*>★<\/span>/.test(B),'Marker ist ein kleines Abzeichen „★“');
 ok(!/[👑♛♚]/u.test(B),'keine Krone im Marker (visuelle Leitplanke)');
 ok(/\(Anführer\)/.test(B),'Vorlesetext der Karte nennt den Anführer');
 ok(/class="card\$\{h\.er>=10\?' tp'\+h\.er:''\}\$\{isL\?' isl':''\}"/.test(B),'Karte bekommt zusätzlich die Klasse „isl“ nur beim Anführer');
 const sc=G.slice(G.indexOf('function syncCards'),G.indexOf('function syncCards')+900);ok(!/\.ldr|leaderId/.test(sc),'syncCards (läuft oft) berührt den Marker nicht')}
{const m=CSS.match(/#party \.card \.ldr\{[^}]*\}/);ok(!!m,'CSS-Regel für den Marker vorhanden');const r=m?m[0]:'';
 ok(/position:absolute/.test(r)&&/left:\d+px/.test(r)&&/top:\d+px/.test(r)&&!/right:/.test(r),'Marker sitzt links und absolut (Status und Aufstieg bleiben rechts)');
 const top=+(/top:(\d+)px/.exec(r)||[0,0])[1];ok(top>=18,'Marker beginnt unter dem „Lv“-Feld (top '+top+' px)');
 ok(!/animation|transition|filter|backdrop/.test(r),'keine Animation, kein Filter: keine Zusatzkosten beim Zeichnen');
 ok(/pointer-events:none/.test(r),'Marker fängt keine Berührung ab (Karte bleibt tippbar)');
 ok(!/(^|[^#a-z-])\.card \.ldr/.test(CSS.replace(/#party \.card \.ldr/g,'')),'Regel gilt nur im Kampf (#party), nicht für andere Kartenlisten')}
{const idx=[...CSS.matchAll(/\.ldr\b/g)].length;ok(idx===1,'Klasse „ldr“ kommt in style.css genau einmal vor ('+idx+')')}

if(PORT){(async()=>{
  const {chromium,devices}=require('playwright');
  const b=await chromium.launch(),pg=await(await b.newContext({...devices['Pixel 7']})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(900);
  await pg.evaluate(()=>{try{endStory()}catch(e){}});await pg.waitForTimeout(1900);await pg.evaluate(()=>{try{closeModal()}catch(e){}});
  const R=await pg.evaluate(()=>{
    const out={},P=HEROES.filter(h=>h.rst),ids=[P[0],P[5],P[10],P[15],P[20]].map(h=>h.id);
    for(const id of ids)if(!save.owned[id])gainHero(HEROES[id],0);
    const mk=()=>customStage({L:40,el:'glut',kind:'test',title:'Marker-Test',n:1,waves:[[{t:'slime',el:'glut'}]]});
    const info=()=>{const cards=[...document.querySelectorAll('#party .card')],m=[...document.querySelectorAll('#party .ldr')];
      return{cards:cards.length,marks:m.length,parent:m[0]?m[0].parentElement.id:null,labels:cards.map(c=>/\(Anführer\)/.test(c.getAttribute('aria-label'))),isl:cards.map(c=>c.classList.contains('isl')),txt:m[0]?m[0].textContent:''}};
    save.team=ids.slice();startBattle(mk());out.a=info();out.aLead=ABIL.leaderId(save.team);out.aIds=save.team.slice();
    /* Anführer wechselt mit dem Tausch auf Platz 1 */
    save.team=[ids[2],ids[0],ids[1],ids[3],ids[4]];startBattle(mk());out.b=info();
    /* kleineres Team */
    save.team=[ids[3],ids[4]];startBattle(mk());out.c=info();
    /* Lage: Zusatz-Abzeichen und Status einsetzen, dann nachmessen */
    save.team=ids.slice();startBattle(mk());
    const card=document.getElementById('c-0');const asc=document.createElement('span');asc.className='ascb';asc.textContent='◆◆◆◆◆';card.appendChild(asc);card.querySelector('.sts').textContent='🔥💧⚡';
    const r=e=>{const q=e.getBoundingClientRect();return{x:q.left,y:q.top,w:q.width,h:q.height,r:q.right,b:q.bottom}};
    const L=card.querySelector('.ldr');out.geo={card:r(card),ldr:L?r(L):null,lv:r(card.querySelector('.lv')),sts:r(card.querySelector('.sts')),asc:r(asc),nm:r(card.querySelector('.nm')),img:r(card.querySelector('img'))};
    out.hit=L?document.elementFromPoint(L.getBoundingClientRect().left+7,L.getBoundingClientRect().top+7)===card||card.contains(document.elementFromPoint(L.getBoundingClientRect().left+7,L.getBoundingClientRect().top+7)):false;
    return out});
  const a=R.a;ok(a.cards===5&&a.marks===1,'Spiel: 5 Karten, genau ein Marker ('+a.marks+')');
  ok(a.parent==='c-0'&&a.txt==='★','Spiel: Marker sitzt auf der Karte von Platz 1 und zeigt ★');
  ok(a.isl.filter(Boolean).length===1&&a.isl[0]&&a.labels.filter(Boolean).length===1&&a.labels[0],'Spiel: nur die erste Karte trägt „isl“ und „(Anführer)“');
  ok(R.aLead===R.aIds[0],'Spiel: ABIL.leaderId liefert den Helden auf Platz 1');
  ok(R.b.marks===1&&R.b.parent==='c-0'&&R.b.isl[0]&&R.b.cards===5,'Spiel: anderer Held auf Platz 1 → Marker wieder genau einmal, auf Platz 1');
  ok(R.c.cards===2&&R.c.marks===1&&R.c.parent==='c-0','Spiel: Team mit 2 Helden: ein Marker auf Platz 1');
  const g=R.geo;ok(!!g.ldr,'Spiel: Marker im Kampf messbar');
  if(g.ldr){const inter=(p,q)=>p.x<q.r&&q.x<p.r&&p.y<q.b&&q.y<p.b;
    ok(g.ldr.x>=g.card.x&&g.ldr.r<=g.card.r&&g.ldr.y>=g.card.y&&g.ldr.b<=g.card.b,'Spiel: Marker liegt vollständig in der Karte (nicht abgeschnitten)');
    ok(!inter(g.ldr,g.lv),'Spiel: Marker überdeckt das „Lv“-Feld nicht (Lv: '+Math.round(g.lv.x)+'–'+Math.round(g.lv.r)+' × '+Math.round(g.lv.y)+'–'+Math.round(g.lv.b)+', Marker: '+Math.round(g.ldr.y)+'–'+Math.round(g.ldr.b)+')');
    ok(!inter(g.ldr,g.sts)&&!inter(g.ldr,g.asc),'Spiel: Marker überdeckt weder Status noch Aufstiegs-Abzeichen (auch mit 5 Rauten und 3 Zeichen)');
    ok(g.ldr.y+g.ldr.h<=g.img.b,'Spiel: Marker liegt im Porträt, nicht über dem Namen');
    ok(!inter(g.ldr,g.nm),'Spiel: Marker überdeckt den Namen nicht');
    ok(g.ldr.w>=12&&g.ldr.h>=12&&g.ldr.w<=22,'Spiel: Marker gut sichtbar und nicht zu groß ('+g.ldr.w.toFixed(1)+' × '+g.ldr.h.toFixed(1)+' px)');
    ok(R.hit,'Spiel: Berührung am Marker geht an die Karte (Tippen bleibt möglich)')}
  ok(errs.length===0,'Spiel: keine Seitenfehler'+(errs.length?' ('+errs[0]+')':''));
  await b.close();console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Marker-Tests bestanden (mit Browser)`);process.exit(bad?1:0)})()}
else{console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Marker-Tests bestanden (ohne Browser)`);process.exit(bad?1:0)}
