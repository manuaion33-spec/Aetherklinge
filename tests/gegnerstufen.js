/* tests/gegnerstufen.js · Gegnerstufen-Ausgleich (CLAUDE.md §121): Tages-Dungeons Extrem/Ultra/Äther und Story-Kurve bis Region 30.
   Aufruf: node tests/gegnerstufen.js <www> [Port]
   ohne Port: Zielwerte (B = 600: Extrem 3.000, Ultra 4.500, Äther 5.500), Belohnungsstufe unverändert, steigend über alle B,
              Story-Kurve (1–100 unverändert, streng steigend, Region 30 deutlich näher am Turm), Stufen-Nummern und Story-Belohnung unverändert,
              Quelltext (Stärke über lv, Belohnung über L), fmtC bei großen Zahlen.
   mit Port (Server auf <www>): echte Kämpfe auf Lv 3.000 / 4.500 / 5.500 und Story 600: Gegnerwerte endlich, Treffer (strike) endlich und > 0,
              Helden-Werte (stats) unverändert, Anzeige ohne NaN/undefined/Infinity, keine Seitenfehler. */
const fs=require('fs'),path=require('path');
const {loadGame}=require('./lib/helfer');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(dir,f),'utf8');
const G=loadGame(dir,['data.js','abilities.js','rates.js','loot.js','diff.js','sonder.js','modes.js','tower.js'],['MODES','DIFF','TOWER','growth','storyLv','STORY_LV','stageData','MAXST','PER']);
const M=G.MODES,T=G.TOWER;

console.log('1) Tages-Dungeons: Gegnerstufe Extrem/Ultra/Äther');
const TABS=[['Tages-Dungeon',M.ESS_DIFF],['Glimmerling-Höhle',M.GLIM_DIFF],['Schatzkammer',M.GOLD_DIFF]];
/* Belohnungsstufe (sd.L) wie vor §121: f·B + a, Äther mindestens 900 */
const OLD={ess:[[.5,2],[.85,8],[1.1,16],[1.35,26],[1.65,40],[2.3,60]],glim:[[.7,0],[1,0],[1.25,6],[1.5,14],[1.8,24],[2.4,50]],gold:[[.65,2],[.9,4],[1.15,10],[1.4,18],[1.7,30],[2.3,60]]};
const oldL=(k,i,B)=>{const [f,a]=OLD[k][i],x=f*B+a;return i===5?Math.max(900,x):x};
TABS.forEach(([nm,Tb],j)=>{const k=['ess','glim','gold'][j];
  ok(Math.round(M.dLv(Tb,3,600))===3000&&Math.round(M.dLv(Tb,4,600))===4500&&Math.round(M.dLv(Tb,5,600))===5500,nm+': bei voller Story Extrem 3.000, Ultra 4.500, Äther 5.500 ('+[3,4,5].map(i=>M.dLv(Tb,i,600))+')');
  let same=true,mono=true,le=true;for(let B=4;B<=600;B++){for(let i=0;i<6;i++){if(Math.abs(M.dL(Tb,i,B)-oldL(k,i,B))>1e-9)same=false;if(M.dLv(Tb,i,B)<M.dL(Tb,i,B))le=false;if(i<3&&M.dLv(Tb,i,B)!==M.dL(Tb,i,B))same=false;if(i&&!(M.dLv(Tb,i,B)>M.dLv(Tb,i-1,B)))mono=false}}
  ok(same,nm+': Belohnungsstufe (dL) aller Grade und Kampfstufe Leicht–Schwer exakt wie bisher');
  ok(mono,nm+': Kampf-Gegnerstufe steigt mit jedem Grad für jedes B von 4 bis 600');
  ok(le,nm+': Kampfstufe nie unter der Belohnungsstufe');
  ok(M.dLv(Tb,5,4)>=900&&M.dLv(Tb,5,0)>=900,nm+': Äther mindestens Lv 900');
  ok(D_rows(Tb),nm+': DIFF.rowsCheck mit Kampfstufe ohne Fehler')});
function D_rows(Tb){return [4,120,250,600].every(B=>G.DIFF.rowsCheck(Tb,r=>M.dLv(Tb,Tb.indexOf(r),B)).length===0)}
ok(M.VX_DIFF.every(r=>!r.lv)&&M.WB_DIFF.every(r=>!r.lv),'Wirbel-Tore und Weltboss unverändert (kein lv)');
ok(M.ESS_DIFF.map(r=>r.ess).join()==='4,7,12,16,22,30'&&M.GLIM_DIFF.map(r=>r.x+'/'+r.kr).join()==='0.7/0.5,1/1,1.4/1.5,1.9/2,2.5/2.5,3.4/3.5'&&M.GOLD_DIFF.map(r=>r.g).join()==='0.7,1,1.4,1.9,2.5,3.4','Dungeon-Belohnungen (Essenzen, EP-/Kristall-/Gold-Faktor) unverändert');

console.log('2) Story-Kurve');
{const S=G.storyLv,g=G.growth;let id=true,mono=true;for(let s=1;s<=100;s++)if(S(s)!==s)id=false;for(let s=2;s<=G.MAXST;s++)if(!(S(s)>S(s-1)))mono=false;
 ok(id,'Stufe 1–100: Gegnerstufe = Stufen-Nummer (wie bisher)');
 ok(mono,'Gegnerstufe steigt streng über alle 600 Stufen');
 ok(S(581)>=1450&&S(600)>=1550&&S(600)<T.level(511),'Region 30 (581–600): Lv '+S(581)+'–'+S(600)+' (Turm-Etage 511 = '+T.level(511)+')');
 ok(T.level(511)===1839,'Turm-Etage 511 = Gegnerstufe 1.839 (unverändert)');
 ok(g(S(600))/g(600)>4,'Stufe 600: Gegnerstärke ×'+g(S(600)).toFixed(1)+' statt ×'+g(600).toFixed(1));
 let e=[];for(let s=1;s<=G.MAXST;s++){const d=G.stageData(s);if(d.L!==s||d.lv!==S(s)||Math.abs(d.g-g(S(s)))>1e-9||d.xp!==30+s*8||d.ri!==Math.floor((s-1)/G.PER))e.push(s)}
 ok(!e.length,'stageData 1–600: L = Stufen-Nummer, lv/g aus der Kurve, EP 30+8·L wie bisher (Fehler: '+e.slice(0,6)+')');
 ok(G.MAXST===600&&G.STORY_LV.from===100,'600 Stufen, Kurve ab Stufe 100')}

console.log('3) Quelltext');
{const meta=rd('meta.js'),game=rd('game.js'),dv=rd('dungeonview.js'),uia=rd('uia.js');
 ok(/const lv=o\.lv>0\?[^;]*:L;/.test(meta)&&/g:growth\(lv\)/.test(meta)&&/xp:o\.xp\?\?Math\.round\(30\+L\*8\)/.test(meta),'customStage: Stärke aus lv, EP weiter aus L');
 ok(['Ess','Glim','Gold'].every(k=>{const f=(meta.split('function run'+k+'(')[1]||'').split('\nfunction ')[0];return /lv=MODES\.dLv\(T,diff,lvBase\(\)\)/.test(f)&&/customStage\(\{L,lv,/.test(f)}),'runEss/runGlim/runGold übergeben L (Belohnung) und lv (Stärke)');
 ok(/R\.gold\+=Math\.round\(\(1500\+L\*45\)\*D\.g\)/.test(meta)&&/R\.xp=k\*Math\.round\(\(300\+L\*30\)\*D\.x\)/.test(meta),'Gold der Schatzkammer und EP der Höhle rechnen weiter mit L');
 ok(/MODES\.dLv\(TAB\[k\],i,lvBase\(\)\)/.test(dv),'Dungeon-Map zeigt die Kampf-Gegnerstufe');
 ok(/storyLv\(L\)/.test(uia)&&/Gegnerstufe \$\{fmt\(sd\.lv\|\|L\)\}/.test(game),'Karte und Stufen-Fenster zeigen Stärke der neuen Kurve');
 ok(/winGold=sd=>Math\.round\(15\+sd\.L\*2\.5\)/.test(game)&&/makeItem\(sd\.L,rollItemR\(sd\.L/.test(game),'Story-Gold und -Beute weiter über die Stufen-Nummer');
 const m=game.match(/const fmtC=n=>\{[^\n]*\};/);let fc=null;try{const fmt=x=>Math.round(x).toLocaleString('de-DE');fc=eval('(()=>{'+m[0]+';return fmtC})()')}catch(e){}
 ok(fc&&fc(9.5e6)==='9,5 Mio'&&fc(2.4e8)==='240 Mio'&&fc(52000)==='52k'&&![3e3,4.5e3,5.5e3,1e7,3e9].some(x=>/NaN|undefined|Infinity/.test(fc(x))),'fmtC: große Werte ohne Umbruch-/NaN-Fehler ('+(fc?[fc(9.5e6),fc(2.4e8),fc(3e9)]:'-')+')')}

async function browser(){const {chromium}=require('playwright');const b=await chromium.launch(),pg=await (await b.newContext({viewport:{width:360,height:640}})).newPage(),errs=[];
  pg.on('pageerror',x=>errs.push(x.message));
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1800);
  await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await pg.waitForTimeout(250);
  console.log('4) Echte Kämpfe auf hoher Gegnerstufe');
  let st0=null;
  for(const lv of [3000,4500,5500]){
    const r=await pg.evaluate(async lv=>{try{closeModal();const sd0=customStage({L:600,lv,el:'glut',kind:'ess',boss:true,back:'vDungeon',title:'Probe '+lv});startBattle(sd0);await new Promise(z=>setTimeout(z,700));
      const fs=foes.map(f=>[f.mhp,f.atk,f.def]),h=heroes[0],f=foes[0],s1=strike(h,f,1),s2=strike(f,h,1),hud=document.getElementById('vBattle').textContent;
      return{L:sd.L,lv:sd.lv,g:sd.g,fs,s1:s1&&(s1.d??s1.dmg??s1),s2:s2&&(s2.d??s2.dmg??s2),bad:/NaN|undefined|Infinity/.test(hud),hs:heroes.map(u=>[u.mhp,u.atk,u.def].join()).join('|')}}catch(e){return{err:e.message}}},lv);
    const fin=x=>typeof x==='number'&&isFinite(x)&&x>0;
    ok(!r.err&&r.L===600&&r.lv===lv&&Math.abs(r.g-G.growth(lv))<1e-9,'Lv '+lv+': Kampf läuft auf Stärke ×'+(r.g||0).toFixed(0)+(r.err?' ['+r.err+']':''));
    ok(r.fs&&r.fs.length&&r.fs.every(a=>a.every(fin)),'Lv '+lv+': Gegner-LP/Angriff/Verteidigung endlich ('+(r.fs?r.fs.map(a=>Math.round(a[0])).join(','):'-')+')');
    ok(fin(+r.s1)&&fin(+r.s2),'Lv '+lv+': strike() Held→Gegner '+Math.round(+r.s1)+', Gegner→Held '+Math.round(+r.s2));
    ok(!r.bad,'Lv '+lv+': Kampfanzeige ohne NaN/undefined/Infinity');
    if(st0===null)st0=r.hs;ok(r.hs===st0,'Lv '+lv+': Helden-Werte (stats) hängen nicht von der Gegnerstufe ab')}
  {const r=await pg.evaluate(async()=>{closeModal();const d=stageData(600);d.kind='main';startBattle(d);await new Promise(z=>setTimeout(z,700));return{L:sd.L,lv:sd.lv,ok:foes.every(f=>isFinite(f.mhp)&&isFinite(f.atk))}});
   ok(r.L===600&&r.lv===G.storyLv(600)&&r.ok,'Story 600 im Spiel: L 600, Gegnerstufe '+r.lv+', Gegnerwerte endlich')}
  ok(!errs.length,'keine Seitenfehler'+(errs.length?' ['+errs.slice(0,2)+']':''));
  await b.close()}
(PORT?browser():Promise.resolve()).then(()=>{console.log(`\nGegnerstufen: ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}).catch(e=>{console.log('ABBRUCH',e);process.exit(1)});
