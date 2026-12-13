/* Tests für die Angriffs-Effekte (atkfx.js, ab Patch 0.26): Standardangriffe je Waffe, kritischer Treffer, Sternenfall, Heilkreis, Eiswirbel.
   Rein optisch. Siehe CLAUDE.md §30. Aufruf: node tests/atkfx.js <www> [Port]   (ohne Port: Quelltext; mit Port: im echten Kampf) */
const fs=require('fs'),path=require('path');
const dir=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0;let n=0,bad=0;
const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const A=fs.readFileSync(path.join(dir,'atkfx.js'),'utf8'),S=fs.readFileSync(path.join(dir,'skillfx.js'),'utf8'),I=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'');
const fn=(name)=>{const i=A.indexOf('function '+name);if(i<0)return'';let d=0,j=A.indexOf('{',i);const k0=j;for(;j<A.length;j++){if(A[j]==='{')d++;else if(A[j]==='}'){d--;if(!d)break}}return A.slice(k0,j+1)};
ok(I.indexOf('atkfx.js')>I.indexOf('skillfx.js')&&I.indexOf('atkfx.js')<I.indexOf('vfx.js'),'atkfx.js lädt nach skillfx.js');
ok(/const STYLE=Object\.freeze\(\{[^}]*schild:'dash'[^}]*grossschwert:'two'[^}]*axt:'two'[^}]*dolche:'flurry'[^}]*stab:'missile'/.test(A),'Zuordnung Waffe → Effekt (Schild/Schwert: Ansturm, Großschwert/Axt: Doppelhieb, Dolche: Wirbel, Stab: Geschoss)');
ok(/CFG=Object\.freeze\(/.test(A),'Zahlen stehen in der eingefrorenen Konfiguration CFG');
for(const f of['drawAtk','drawMissile','drawCrit','drawStar','drawHoly','drawVortex']){const b=fn(f);ok(b.length>80,f+' vorhanden');ok(!/Math\.random|new Array|\.map\(|\.filter\(|\.slice\(|\{\.\.\./.test(b),f+': keine Zufallswerte, keine Listen im Bild')}
ok(!/document|window|getContext/.test(strip(A)),'atkfx.js enthält keinen DOM-Code');
ok(/GQ<2/.test(fn('drawAtk'))&&/GQ<2/.test(fn('drawCrit'))&&/GQ<2/.test(fn('drawStar')),'sparsame Stufe lässt Beiwerk weg');
ok((A.match(/i<al\.length&&i<C\.max/g)||[]).length===3&&/i<CFG\.holy\.max/.test(A),'Ziele sind je Effekt begrenzt (Sternenfall, Eiswirbel, Dunkelexplosion, Heilkreis)');
for(const f of['drawRevive','drawDark','drawStun']){const b=fn(f);ok(b.length>80,f+' vorhanden');ok(!/Math\.random|new Array|\.map\(|\.filter\(|\.slice\(|\{\.\.\./.test(b),f+': keine Zufallswerte/Listen im Zeichnen')}
ok(/sx_revive/.test(A)&&/sx_dark/.test(A)&&/sx_stun/.test(A),'neue Arten sx_revive/sx_dark/sx_stun stehen in KINDS');
ok(/h\.el==='schatten'&&h\.art&&\(h\.art\.t==='aoe'\|\|S\.kind==='ult'\)\)ATKFX\.dark/.test(S),'Dunkelexplosion hängt an Schatten-Flächenskills');
const G=fs.readFileSync(path.join(dir,'game.js'),'utf8');
ok(/k==='stun'&&typeof ATKFX!=='undefined'\)ATKFX\.stun\(x\)/.test(G)&&/ATKFX\.revive\(u\)/.test(G),'game.js ruft Betäubung und Wiedergeburt nur als Anzeige auf');
ok(/ATKFX\.atk\(h,f,p,y,crit,E\)/.test(S)&&/ATKFX\.crit\(f,p,E\)/.test(S),'skillfx.js ruft Standardangriff und Kritisch auf');
ok(/ATKFX\.has\(f\.k\)\)\{ATKFX\.draw/.test(S),'drawFx reicht die sx_-Arten weiter');
ok(/h\.w==='stab'&&h\.art&&h\.art\.t==='aoe'&&!METEORRUF\[h\.id\]&&h\.el!=='schatten'\)ATKFX\.star/.test(S)&&/h\.el==='frost'\)ATKFX\.vortex/.test(S)&&/S\.kind==='heal'\)ATKFX\.holy/.test(S),'Sternenfall (Flächenmagie ohne Meteorruf), Eiswirbel (Frost), Heilkreis (Heilen)');
if(PORT){(async()=>{
  const {chromium,devices}=require('playwright');const b=await chromium.launch(),pg=await(await b.newContext({...devices['Pixel 7']})).newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
  await pg.clock.install();await pg.goto('http://localhost:'+PORT+'/index.html');await pg.clock.runFor(1200);await pg.evaluate(()=>localStorage.clear());await pg.reload();await pg.clock.runFor(1500);
  await pg.evaluate(()=>{const S=__ae.save;S.owned[0]={lv:60,xp:0,aw:0,at:1,ev:5,kl:3,eq:[]};S.team=[0,1,2,3,5,6];S.cleared=60;S.tut={map:1,tap:1,art:1,target:1,auto:1,summon:1,team:1,adv:1,vil:1,detail:1,intent:1};S.seen.intro=1;S.opt.leg=0});
  await pg.reload();await pg.clock.runFor(1500);await pg.evaluate(()=>{try{endStory()}catch(e){}try{closeModal()}catch(e){}__ae.startStage(30)});await pg.clock.runFor(2500);
  const r=await pg.evaluate(()=>{const out={},h0=__ae.heroes[0],f=foes.find(x=>!x.dead),p=foePos(f),hp0=__ae.heroes.map(h=>h.hp).join()+foes.map(x=>x.hp).join();
    const mk=(w,el,id,t)=>Object.assign({},h0,{w,el,id,art:{t,p:1}});const kinds=()=>fx.map(x=>x.k).filter(k=>/^sx_(atk|missile|crit|star|holy|vortex)$/.test(k));
    const tryW=(w,exp)=>{fx.length=0;SKX.slash(mk(w,'glut',99,'single'),f,p,false);const k=kinds();out[w]=k.join()===exp};
    tryW('schild','sx_atk');tryW('schwert','sx_atk');tryW('grossschwert','sx_atk');tryW('axt','sx_atk');tryW('dolche','sx_atk');tryW('stab','sx_missile');
    fx.length=0;SKX.slash(mk('bogen','glut',99,'single'),f,p,false);out.bogen=kinds().length===0&&fx.some(x=>x.k==='sx_hit');
    const st=(w)=>{fx.length=0;SKX.slash(mk(w,'glut',99,'single'),f,p,false);return fx.find(x=>x.k==='sx_atk')&&fx.find(x=>x.k==='sx_atk').w};out.styles=[st('schild'),st('grossschwert'),st('dolche')].join();
    fx.length=0;SKX.begin(mk('schild','glut',99,'single'),'art','x');SKX.hit(f,p,true);SKX.slash(mk('schild','glut',99,'single'),f,p,true);out.crit=fx.filter(x=>x.k==='sx_crit').length;SKX.end();SKX.reset();
    fx.length=0;{const hh=mk('stab','flut',12,'aoe');SKX.begin(hh,'ult','x');SKX.main(hh,null)};out.star=fx.filter(x=>x.k==='sx_star').length;out.starT=fx.find(x=>x.k==='sx_star')?fx.find(x=>x.k==='sx_star').tg.length:0;SKX.end();SKX.reset();
    fx.length=0;{const hh=mk('stab','glut',13,'aoe');SKX.begin(hh,'ult','x');SKX.main(hh,null)};out.pyra=fx.filter(x=>x.k==='sx_star').length+'/'+fx.filter(x=>x.k==='sx_meteor').length;SKX.end();SKX.reset();
    fx.length=0;{const hh=mk('buch','licht',22,'heal');SKX.begin(hh,'heal','x');SKX.main(hh,null)};out.holy=fx.filter(x=>x.k==='sx_holy').length;SKX.end();SKX.reset();
    fx.length=0;{const hh=mk('bogen','frost',10,'multi');SKX.begin(hh,'ult','x');SKX.main(hh,null)};out.vortex=fx.filter(x=>x.k==='sx_vortex').length;SKX.end();SKX.reset();
    fx.length=0;{const hh=mk('bogen','glut',8,'multi');SKX.begin(hh,'ult','x');SKX.main(hh,null)};out.none=fx.filter(x=>/^sx_(star|holy|vortex)$/.test(x.k)).length;SKX.end();SKX.reset();
    out.hp=hp0===__ae.heroes.map(h=>h.hp).join()+foes.map(x=>x.hp).join();out.al=foes.filter(x=>!x.dead).length;return out});
  for(const w of['schild','schwert','grossschwert','axt','dolche','stab'])ok(r[w]===true,'Standardangriff '+w+' nutzt den neuen Effekt');
  ok(r.bogen===true,'Bogen behält seinen bisherigen Schlag-Effekt');ok(r.styles==='dash,two,flurry','Stile: Ansturm, Doppelhieb, Dolchwirbel ('+r.styles+')');
  ok(r.crit===1,'Kritischer Treffer: genau ein Effekt trotz Doppelaufruf ('+r.crit+')');
  ok(r.star===1&&r.starT===Math.min(r.al,6),'Sternenfall: ein Effekt, ein Ziel je Gegner');ok(r.pyra==='0/1','Pyra bleibt beim Meteorruf, kein Sternenfall ('+r.pyra+')');
  ok(r.holy===1,'Heilung löst den Heilkreis aus');ok(r.vortex===1,'Frost-Skill löst den Eiswirbel aus');ok(r.none===0,'andere Skills lösen keinen Sternenfall/Heilkreis/Eiswirbel aus');ok(r.hp,'Lebenspunkte bleiben unverändert');
  const r2=await pg.evaluate(()=>{const o={},h0=__ae.heroes[0],f=foes.find(x=>!x.dead);const n=k=>fx.filter(x=>x.k===k).length;
    const hp0=__ae.heroes.map(h=>h.hp).join()+foes.map(x=>x.hp).join();
    fx.length=0;ATKFX.revive(h0);o.rev=n('sx_revive');
    fx.length=0;{const hh=Object.assign({},h0,{w:'stab',el:'schatten',id:15,art:{t:'aoe',p:1}});SKX.begin(hh,'ult','x');SKX.main(hh,null)};o.dark=n('sx_dark');o.darkStar=n('sx_star');SKX.end();SKX.reset();
    fx.length=0;{const hh=Object.assign({},h0,{w:'stab',el:'flut',id:12,art:{t:'aoe',p:1}});SKX.begin(hh,'ult','x');SKX.main(hh,null)};o.noDark=n('sx_dark');SKX.end();SKX.reset();
    fx.length=0;f.st=f.st||{};f.st.stun=0;ATKFX.stun(f);ATKFX.stun(f);o.stun=n('sx_stun');
    o.hp=hp0===__ae.heroes.map(h=>h.hp).join()+foes.map(x=>x.hp).join();return o});
  ok(r2.rev===1,'Wiedergeburt: genau ein Effekt');ok(r2.dark===1&&r2.darkStar===0,'Schatten-Fläche: Dunkelexplosion statt Sternenfall ('+r2.dark+'/'+r2.darkStar+')');
  ok(r2.noDark===0,'andere Elemente lösen keine Dunkelexplosion aus');ok(r2.stun===1,'Betäubung: wiederholter Aufruf erneuert nur den vorhandenen Effekt ('+r2.stun+')');ok(r2.hp,'Lebenspunkte bleiben unverändert (nur Anzeige)');
  await pg.clock.runFor(10000);const left2=await pg.evaluate(()=>fx.filter(x=>/^sx_(revive|dark|stun)$/.test(x.k)).length);ok(left2===0,'Wiedergeburt, Dunkelexplosion und Betäubung enden von selbst ('+left2+')');
  await pg.clock.runFor(3000);const left=await pg.evaluate(()=>fx.filter(x=>/^sx_(atk|missile|crit|star|holy|vortex)$/.test(x.k)).length);ok(left===0,'alle neuen Effekte sind nach ihrer Dauer entfernt ('+left+')');
  for(const q of[0,1,2]){await pg.evaluate(q=>{save.opt.q=q;GQ=q;const h0=__ae.heroes[0],f=foes.find(x=>!x.dead),p=foePos(f);for(const w of['schild','grossschwert','dolche','stab'])SKX.slash(Object.assign({},h0,{w,el:'frost'}),f,p,w==='dolche');{const hh=Object.assign({},h0,{w:'stab',el:'frost',id:12,art:{t:'aoe',p:1}});SKX.begin(hh,'ult','x');SKX.main(hh,null)}},q);await pg.clock.runFor(900)}
  await pg.clock.runFor(2500);const st=await pg.evaluate(()=>({gc:ctx.globalCompositeOperation,ga:ctx.globalAlpha,d:CD}));ok(st.gc==='source-over'&&st.ga===1&&st.d===0,'Zeichenzustand nach allen Effekten sauber ('+JSON.stringify(st)+')');
  ok(errs.length===0,'keine Seitenfehler '+errs.slice(0,2).join(' | '));
  await b.close();console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Angriffseffekt-Tests bestanden (mit Browser)`);process.exit(bad?1:0)})()}
else{console.log(bad?`\n${bad} von ${n} Prüfungen FEHLGESCHLAGEN`:`Alle ${n} Angriffseffekt-Tests bestanden (ohne Browser)`);process.exit(bad?1:0)}
