/* Story-Stufen bis zur letzten Stufe (Patch 4.41, Fehler Stufe 541). Siehe CLAUDE.md §92.
   Ursache: Die Geschichte endete bei Region 26 (r26). Stufe 541 ist die erste Stufe von Region 27 (Uhrwerkturm): startStage rief
   playStory('r27.in') → storyLines('r27.in') las STORY.r27 (undefined) → TypeError, bevor Karte und Gegner entstanden.
   Aufruf: node tests/story-stufen.js <www> [Port]
   ohne Port: jede Region hat Einleitung, Boss und Sieg mit gültigen Sprechern; storyLines wirft nie; jede Stufe 1…MAXST hat Wellen mit Gegnern, die es gibt.
   mit Port:  echtes Spiel bei 360×640: Stufen 539–543, 560/561, 580/581, 599/600 starten mit ungesehener Geschichte, Karte und Gegner sind da.
   Ab §103 (Ilara als Bild): ohne Port Bild (transparent, Blick nach rechts, Fuß unten mittig, schlank), Freigabe, Ilara an allen 30 geraden
   Story-Stufen, alte Szenen unverändert, Quelltext; mit Port bei 360×640 und 320×568 jede gerade Story-Stufe: Bild statt alter Figur,
   Lage über dem Textfeld, Sparsam, fehlgeschlagenes Laden ohne Figur, echter Start von Stufe 240. Optional 4. Argument: Ordner für Bildschirmfotos. */
const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0,SHOTS=process.argv[4]||'';let n=0,bad=0;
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
console.log('2b) Ilara, Seherin des Lichts (§103)');
{const {execFileSync}=require('child_process'),root=path.resolve(dir,'..'),I=X.CAST.ilara;
 ok(I&&I.img&&I.img.src==='img/ilara.webp'&&I.img.hu>90&&I.img.hu<140,'CAST.ilara verweist auf img/ilara.webp mit Höhe in Spieleinheiten');
 const f=path.join(dir,'img/ilara.webp'),has=fs.existsSync(f);ok(has&&fs.statSync(f).size<=80*1024,'www/img/ilara.webp vorhanden und schlank ('+(has?Math.round(fs.statSync(f).size/1024):'-')+' KB, höchstens 80)');
 if(has){let m={};try{m=JSON.parse(execFileSync('python3',['-I','-c',`import sys,json
from PIL import Image
import numpy as np
im=Image.open(sys.argv[1]);a=np.array(im.convert('RGBA'))[:,:,3].astype(float);H,W=a.shape
bb=Image.fromarray(a.astype('uint8')).getbbox();ys,xs=np.nonzero(a[H-16:]>128)
top=a[:int(H*.4)];cx=(top*np.arange(W)).sum()/max(1,top.sum())
print(json.dumps(dict(fmt=im.format,mode=im.mode,W=W,H=H,clear=float((a==0).mean()),corner=float(max(a[0,0],a[0,-1],a[-1,0],a[-1,-1])),bottom=int(bb[3]),foot=float(xs.mean()) if len(xs) else -1,topcx=float(cx))))`,f]).toString())}catch(e){m={err:e.message}}
  ok(m.fmt==='WEBP'&&/A/.test(m.mode)&&m.clear>.4&&m.corner===0,'WebP mit transparentem Hintergrund ('+(m.err||Math.round(m.clear*100)+' % durchsichtig')+')');
  ok(m.bottom>=m.H-3&&Math.abs(m.foot-m.W/2)<=m.W*.08,'Fußpunkt unten mittig (Sohle in der untersten Zeile, Füße bei '+Math.round(m.foot)+' von '+m.W+')');
  ok(m.topcx>m.W/2,'Blick nach rechts (Kopf und Stab liegen rechts der Mitte, Schwerpunkt oben '+Math.round(m.topcx)+')')}
 const FR=JSON.parse(fs.readFileSync(path.join(root,'assets/FREIGABEN.json'),'utf8')).files;
 ok(['www/img/ilara.webp','assets/ui/ilara.png'].every(k=>FR[k]&&FR[k].lizenz&&FR[k].quelle&&FR[k].freigabe)&&fs.existsSync(path.join(root,'tools/ilara-bild.js')),'Freigabe in assets/FREIGABEN.json und Werkzeug tools/ilara-bild.js');
 const ev=[];for(let i=0;i<X.REGIONS.length;i++){const S=X.STORY['r'+i];if(!S.boss.concat(S.win).some(l=>l[0]==='ilara'))ev.push((i+1)*X.PER)}
 ok(!ev.length,'Ilara spricht an allen '+X.REGIONS.length+' geraden Story-Stufen 20…'+X.MAXST+' (fehlt: '+ev+')');
 ok(X.STORY.r11.boss.some(l=>l[0]==='ilara'),'Stufe 240 (r11.boss) hat eine Ilara-Zeile');
 let old=null;try{old=execFileSync('git',['-C',root,'show','bd737ac:www/story.js']).toString()}catch(e){}
 if(old){const o={};vm.createContext(o);vm.runInContext(fs.readFileSync(path.join(dir,'data.js'),'utf8')+'\n'+old+';this.S=STORY',o);
  let ch=[];for(const k of Object.keys(o.S)){const A=o.S[k],B=X.STORY[k];const seq=(a,b)=>{let j=0;for(const l of b)if(j<a.length&&a[j][0]===l[0]&&a[j][1]===l[1])j++;return j===a.length};
   if(Array.isArray(A)){if(!seq(A,B))ch.push(k)}else for(const t of Object.keys(A)){const add=B[t].filter(l=>!A[t].some(x=>x[1]===l[1]));if(!seq(A[t],B[t])||add.some(l=>l[0]!=='ilara'))ch.push(k+'.'+t)}}
  ok(!ch.length,'bestehende Szenen unverändert, nur Ilara-Zeilen ergänzt (geändert: '+ch+')')}
 const G=fs.readFileSync(path.join(dir,'game.js'),'utf8'),ds=G.slice(G.indexOf('function drawStory('),G.indexOf('$(\'chron\')')),id=G.slice(G.indexOf('function ilaraDraw('),G.indexOf('ilaraLoad();\n'));
 ok(/who==='ilara'\)\{if\(ILA\.st===1\)ilaraDraw\(/.test(ds)&&ds.indexOf("who==='ilara'")<ds.indexOf('CAST[who].h'),'drawStory zeichnet Ilara als Bild, vor dem alten drawHero-Weg (ohne Bild: keine Figur)');
 ok(id&&!/drawHero|new |lighter|shadowBlur|=>|\.push\(/.test(id),'ilaraDraw: nur Schatten und drawImage, keine alte Figur, kein Glanz, keine Zuteilung');
 ok(/const ILA=\{im:null,st:0\},ILA_WAIT=\d+/.test(G)&&/if\(ILA\.st===0&&lines\.some\(l=>l\[0\]==='ilara'\)\)return ilaraReady\(\)/.test(G),'Bild wird vorgeladen, playStory wartet höchstens ILA_WAIT');
 ok(!/new Map|new Set/.test(G.slice(G.indexOf('const ILA='),G.indexOf('function playStory('))),'kein neuer Zwischenspeicher')}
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
  for(const [w,h] of [[360,640],[320,568]]){const p2=await ctx.browser().newPage({viewport:{width:w,height:h}});p2.on('pageerror',x=>errs.push(x.message));
    await p2.goto('http://localhost:'+PORT+'/index.html');await p2.waitForTimeout(1800);await p2.evaluate(()=>{const s=document.getElementById('sSkip');if(s&&s.offsetParent)s.click()});await p2.waitForTimeout(250);
    console.log('4) Ilara im echten Spiel ('+w+'×'+h+')');
    const ld=await p2.evaluate(()=>({st:ILA.st,w:ILA.im&&ILA.im.naturalWidth}));ok(ld.st===1&&ld.w>0,'Bild geladen ('+ld.w+' px breit)');
    /* Zeichnen beobachten: drawImage mit dem Ilara-Bild und alte Figur (drawHero mit id −1) */
    await p2.evaluate(()=>{window.__IL={img:0,old:0,box:null};const di=sctx.drawImage;sctx.drawImage=function(im,a,b,c2,d){if(im===ILA.im){__IL.img++;__IL.box=[a,b,c2,d]}return di.apply(this,arguments)};
      const dh=window.drawHero;window.drawHero=function(c,hh){if(hh&&hh.id===-1)__IL.old++;return dh.apply(this,arguments)}});
    const run=(key,ri,q,fail)=>p2.evaluate(async([key,ri,q,fail])=>{const S=__ae.save;S.opt.q=q;syncQ();const keep=ILA.st;if(fail)ILA.st=-1;__IL.img=0;__IL.old=0;let il=0,lines=0,box=null,bad=0;
      const p=playStory(key,ri);for(let g=0;g<60&&story;g++){if(story.who==='ilara'){il++;__IL.img=0;story.enter=1;drawStory(.016);   /* nach dem Einschweben messen (vorhandene Bewegung, Versatz −60 im ersten Bild) */
        if(!__IL.img)bad++;box=__IL.box;
        /* drawStory zeichnet in CSS-Pixeln (setTransform mit der Dichte), Fußlinie base = Höhe − Textfeld − 10 wie in drawStory */
        const r=document.getElementById('scv').getBoundingClientRect(),bh=document.getElementById('sBox').offsetHeight;
        if(box)box={x:box[0],y:box[1],w:box[2],h:box[3],W:r.width,base:r.height-bh-10}}
        else drawStory(.016);lines++;story.shown=story.full.length;nextLine()}
      await p;const o={il,lines,img:__IL.img,old:__IL.old,bad,box,qlo:document.getElementById('app').classList.contains('qlo')};ILA.st=keep;S.opt.q=0;syncQ();return o},[key,ri,q,fail]);
    let miss=[],olds=0,pos=[];
    for(let i=0;i<30;i++){for(const t of ['boss','win']){const r=await run('r'+i+'.'+t,i,0,0);if(!r.il)continue;if(r.bad)miss.push((i+1)*20+t);olds+=r.old;
      if(r.box){const B=r.box;if(B.x<-1||B.y<-1||B.x+B.w>B.W+1||Math.abs(B.y+B.h-B.base)>1)pos.push((i+1)*20+t)}}}
    ok(!miss.length,'jede gerade Story-Stufe 20…600: jede Ilara-Zeile zeichnet das Bild (fehlt: '+miss.slice(0,6)+')');
    ok(olds===0,'nie die alte Figur (drawHero mit Ilara): '+olds+'×');
    ok(!pos.length,'Bild ganz im Bild und über dem Textfeld (Fuß auf der Fußlinie) (außerhalb: '+pos.slice(0,6)+')');
    const sp=await run('r11.boss',11,2,0);ok(sp.qlo&&sp.il>0&&!sp.bad&&sp.old===0,'Sparsam: Klasse qlo sofort gesetzt, Ilara als ruhiges Bild ohne alte Figur');
    const fl=await run('r11.win',11,0,1);ok(fl.il>0&&fl.img===0&&fl.old===0,'Laden fehlgeschlagen: keine Figur statt der alten');
    const hs=await p2.evaluate(async()=>{__IL.img=0;__IL.old=0;const p=playStory(null,0,{lines:[['ilara','Probe']],hero:null});drawStory(.016);const r={img:__IL.img,old:__IL.old};endStory();await p;return r});
    ok(hs.img>0&&hs.old===0,'auch ohne Schlüssel (Helden-Geschichten, Chronik): Bild statt alter Figur');
    const st=await p2.evaluate(async()=>{const S=__ae.save;S.cleared=239;S.seen={intro:1};closeModal();__IL.img=0;__IL.old=0;const p=startStage(240);
      await new Promise(z=>setTimeout(z,300));let img=0;for(let g=0;g<20&&story;g++){await new Promise(z=>requestAnimationFrame(z));if(story&&story.who==='ilara')img+=__IL.img;story.shown=story.full.length;nextLine()}
      await Promise.race([p,new Promise(z=>setTimeout(z,2500))]);return{img,old:__IL.old,L:sd&&sd.L}});
    ok(st.img>0&&st.old===0&&st.L===240,'echter Start von Stufe 240: Szene vor dem Boss zeigt Ilara als Bild, danach Kampf');
    if(SHOTS){await p2.evaluate(()=>{closeModal();playStory(null,0,{lines:[['ilara','Ich bin Ilara, Seherin des Lichts. Der Himmel wartet auf dich.']]});story.shown=999});
      await p2.waitForTimeout(400);fs.mkdirSync(SHOTS,{recursive:true});await p2.screenshot({path:path.join(SHOTS,'ilara_'+w+'.png')});await p2.evaluate(()=>{if(story)endStory()})}
    await p2.close()}
  ok(!errs.length,'keine Konsolenfehler'+(errs.length?' ['+errs.slice(0,2)+']':''));
  await b.close()}
(PORT?browser():Promise.resolve()).then(()=>{console.log('\nStory-Stufen: '+(n-bad)+'/'+n+' Prüfungen bestanden');process.exit(bad?1:0)}).catch(e=>{console.log('ABBRUCH',e);process.exit(1)});
