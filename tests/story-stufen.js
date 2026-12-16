/* Story-Stufen bis zur letzten Stufe (Patch 4.41, Fehler Stufe 541). Siehe CLAUDE.md §92.
   Ursache: Die Geschichte endete bei Region 26 (r26). Stufe 541 ist die erste Stufe von Region 27 (Uhrwerkturm): startStage rief
   playStory('r27.in') → storyLines('r27.in') las STORY.r27 (undefined) → TypeError, bevor Karte und Gegner entstanden.
   Aufruf: node tests/story-stufen.js <www> [Port]
   ohne Port: jede Region hat Einleitung, Boss und Sieg mit gültigen Sprechern; storyLines wirft nie; jede Stufe 1…MAXST hat Wellen mit Gegnern, die es gibt.
   mit Port:  echtes Spiel bei 360×640: Stufen 539–543, 560/561, 580/581, 599/600 starten mit ungesehener Geschichte, Karte und Gegner sind da. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER: '+m)}};
const c={console,Math,Object,Array,Number,String,JSON};vm.createContext(c);
vm.runInContext(['data.js','story.js'].map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n')+
 ';this.X={REGIONS,STORY,CAST,CHAPTERS,storyLines,stageData,FOES,MAXST,PER}',c);
const X=c.X;
console.log('1) Geschichte je Region');
{let miss=[],spk=[],empty=[];
 X.REGIONS.forEach((r,i)=>{const s=X.STORY['r'+i];if(!s){miss.push(i);return}
  for(const k of ['in','boss','win']){if(!Array.isArray(s[k])||!s[k].length)empty.push(i+'.'+k);else for(const l of s[k])if((!X.CAST[l[0]]&&l[0]!=='boss')||typeof l[1]!=='string'||!l[1])spk.push(i+'.'+k+':'+l[0])}});
 ok(!miss.length,'jede der '+X.REGIONS.length+' Regionen hat einen Geschichtseintrag (fehlt: '+miss+')');
 ok(!empty.length&&!spk.length,'Einleitung, Boss und Sieg haben Zeilen mit bekannten Sprechern ('+empty.concat(spk)+')');
 ok(X.CHAPTERS.length===1+X.REGIONS.length*3&&X.CHAPTERS.every(([k])=>{try{return !!X.storyLines(k)}catch(e){return false}}),'jedes Kapitel der Liste ist abspielbar');
 let thrown=0;for(const k of ['r27.in','r99.in','r99','xyz','r27.nix','intro'])try{X.storyLines(k)}catch(e){thrown++}
 ok(thrown===0,'storyLines wirft bei unbekannten Schlüsseln nicht (gibt null zurück)');
 ok(X.storyLines('r99.in')==null&&X.storyLines('r27.in').length>=2,'unbekannt = null, Region 27 hat Zeilen')}
console.log('2) Jede Stufe hat Gegner');
{let e=[];for(let L=1;L<=X.MAXST;L++){const d=X.stageData(L);
  if(!d||d.ri!==Math.floor((L-1)/X.PER)||!d.waves.length||d.waves.some(w=>!w.length||w.some(f=>!X.FOES[f.t])))e.push(L)}
 ok(!e.length,'Stufen 1…'+X.MAXST+': jede Welle hat Gegner, alle Gegnerarten existieren (Fehler: '+e.slice(0,8)+')');
 ok(X.MAXST===600&&X.stageData(541).ri===27&&X.stageData(541).waves.length===3,'Stufe 541 ist die erste von Region 27 (Uhrwerkturm)')}
async function browser(){const {chromium}=require('playwright');const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:360,height:640}}),pg=await ctx.newPage(),errs=[];
  pg.on('pageerror',x=>errs.push(x.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1800);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(250);
  console.log('3) Stufen im echten Spiel (360×640)');
  for(const L of [539,540,541,542,543,560,561,580,581,599,600]){
    const r=await pg.evaluate(async L=>{try{const S=__ae.save;S.cleared=Math.max(S.cleared,L-1);S.seen={intro:1};closeModal();
      mapReg=Math.floor((L-1)/PER);stageInfo(L);const info=!document.getElementById('modal').hidden;
      const p=startStage(L);await new Promise(z=>setTimeout(z,500));const story=!!document.getElementById('sSkip')&&document.getElementById('sSkip').offsetParent!==null;
      if(story){document.getElementById('sSkip').click()}await Promise.race([p,new Promise(z=>setTimeout(z,2000))]);await new Promise(z=>setTimeout(z,400));
      const nm=document.getElementById('stName').textContent,v=document.getElementById('vBattle');
      return{info,story,foes:foes.length,phase,vis:!v.hidden,title:nm,L:sd&&sd.L}}catch(e){return{err:e.message}}},L);
    ok(!r.err&&r.info&&r.foes>0&&r.vis&&r.L===L&&r.title.indexOf(String(L))===0&&r.phase==='player','Stufe '+L+(r.story?' (mit Geschichte)':'')+': Karte, Kampf und '+r.foes+' Gegner da'+(r.err?' ['+r.err+']':''));
    await pg.evaluate(()=>{try{closeModal()}catch(e){}})}
  ok(!errs.length,'keine Konsolenfehler'+(errs.length?' ['+errs.slice(0,2)+']':''));
  await b.close()}
(PORT?browser():Promise.resolve()).then(()=>{console.log('\nStory-Stufen: '+(n-bad)+'/'+n+' Prüfungen bestanden');process.exit(bad?1:0)}).catch(e=>{console.log('ABBRUCH',e);process.exit(1)});
