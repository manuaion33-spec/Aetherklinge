/* Sprite-Bosse (Patch 0.14): Greifenritter, Gezeitengeist, Rotmantel-Ritter. Riss-Bosse (§127): Riss-Koloss, Riss-Lich Morvhal. Turm-Bosse aus Bildern (Patch 0.16): Registry TBM (tbosses.js).
   Reine Daten und Regeln: kein DOM, kein Zeichnen, kein Spielstand, kein Math.random.
   Zeichnen in sbossfx.js (SBR), Ausführung der Züge in game.js (sbossTurn). */
const SBOSS=(()=>{
  const F=o=>Object.freeze(o);
  /* Bilder: fw/fh Einzelbild, ax/ay Fußpunkt im Einzelbild, face 1 = schaut nach rechts (wird für die Gegnerseite gespiegelt),
     h Zielhöhe in Gegner-Einheiten, hover Schwebehöhe. Animationen: Zeile (row) oder Rasterfolge (grid), Bildzahl, Bildrate, Schleife. */
  const HAND={
    greif:F({n:'Greifenritter',nm:'Greifenritter Aurex',el:'licht',fb:'ritter',
      foe:F({n:'greifenritter',hp:1000,atk:96,def:40,r:42}),
      lore:'Ritter des Greifenordens. Ihr Schild trägt das Wappen der alten Himmelswache, ihr Sprung reißt den Boden auf.',
      spr:F({src:'img/boss_greif.webp',fw:202,fh:202,ax:108,ay:201,face:1,h:98,hover:0,
        anim:F({idle:F({row:0,n:8,fps:8,loop:1}),walk:F({row:1,n:8,fps:12,loop:1}),run:F({row:2,n:8,fps:14,loop:1}),jump:F({row:3,n:8,fps:11,loop:0}),atk:F({row:4,n:8,fps:14,loop:0})})}),
      moves:F({
        hieb:F({n:'Greifenhieb',k:'atk',seq:F(['walk','atk']),mul:1.15,fx:'dmg'}),
        sturm:F({n:'Greifensturm',k:'skill',seq:F(['run','atk']),mul:.8,all:1,st:'brk',fx:'debuff'}),
        sprung:F({n:'Himmelssturz',k:'strong',seq:F(['jump']),mul:1.9,splash:.45,fx:'dmg',heavy:1}),
        wall:F({n:'Greifenschild',k:'guard',seq:F(['idle']),shield:1,heal:.05,fx:'shield'})}),
      cycle:F(['hieb','sturm','hieb','wall','sprung']),rage:F(['sprung','sturm','hieb','sprung','wall'])}),
    wgeist:F({n:'Gezeitengeist',nm:'Gezeitengeist Nerelith',el:'flut',fb:'wisp',
      foe:F({n:'gezeitengeist',hp:940,atk:92,def:34,r:40}),
      lore:'Ein Geist aus versunkenen Tempeln. Wo er schwebt, steigt das Wasser, und wer zu lange hinsieht, vergisst zu atmen.',
      spr:F({src:'img/boss_geist.webp',fw:128,fh:128,cols:4,ax:62,ay:114,face:0,h:112,hover:12,
        anim:F({idle:F({grid:1,n:12,fps:10,loop:1})})}),
      proc:F({bob:5,bobHz:.9}),
      moves:F({
        welle:F({n:'Gezeitenschlag',k:'atk',seq:F(['idle']),mul:1.1,st:'lahm',stP:.35,fx:'dmg',ranged:1}),
        flut:F({n:'Sintflut',k:'skill',seq:F(['idle']),mul:.75,all:1,st:'lahm',fx:'debuff',ranged:1}),
        nebel:F({n:'Nebelschleier',k:'guard',seq:F(['idle']),shield:1,heal:.08,fx:'heal'}),
        sog:F({n:'Mahlstrom',k:'strong',seq:F(['idle']),mul:1.7,drain:.3,fx:'dmg',ranged:1,heavy:1})}),
      cycle:F(['welle','flut','welle','nebel','sog']),rage:F(['sog','flut','welle','sog','nebel'])}),
    rotritter:F({n:'Rotmantel-Ritter',nm:'Rotmantel Kael',el:'glut',fb:'ritter',
      foe:F({n:'rotmantel-ritter',hp:980,atk:100,def:42,r:42}),
      lore:'Ein Söldnerfürst im roten Mantel. Er kämpft nur für Gold, doch seine Klinge ist schneller als jedes Versprechen.',
      spr:F({src:'img/boss_rotritter.webp',fw:256,fh:256,ax:118,ay:211,face:1,h:140,hover:0,
        anim:F({idle:F({row:0,n:1,fps:0,loop:1})})}),
      proc:F({breath:.025,breathHz:1.1,lunge:46,tilt:.12,glint:1}),
      moves:F({
        stoss:F({n:'Klingenstoß',k:'atk',seq:F(['lunge']),mul:1.2,st:'brand',stP:.35,fx:'dmg'}),
        wirbel:F({n:'Mantelwirbel',k:'skill',seq:F(['lunge']),mul:.8,all:1,st:'brand',fx:'debuff'}),
        parade:F({n:'Eisenparade',k:'guard',seq:F(['idle']),shield:1,heal:.04,fx:'shield'}),
        ausfall:F({n:'Todesausfall',k:'strong',seq:F(['lunge']),mul:2,fx:'dmg',heavy:1})}),
      cycle:F(['stoss','wirbel','stoss','parade','ausfall']),rage:F(['ausfall','wirbel','stoss','ausfall','parade'])})
  };
  /* ---- Riss-Bosse (§127): Einzelbild-Bosse des Äther-Endgames (Riss-Boss im Hub, endgamerules.js). Nicht in der Bestienjagd (HAND) und nicht im Turm (TB).
     Bild aus tools/riss-koloss.py (Fußpunkt ax/ay gibt das Werkzeug aus), Bewegung prozedural wie der Rotmantel-Ritter. ---- */
  const RISS={
    risskoloss:F({n:'Riss-Koloss',nm:'Riss-Koloss Varkhul',el:'aether',fb:'golem',riss:1,
      foe:F({n:'riss-koloss',hp:1200,atk:104,def:46,r:46}),
      lore:'Ein Koloss aus schwarzem Riss-Gestein. Rote und violette Kristalle wachsen aus seinen Schultern, und wo er auftritt, reißt der Äther auf.',
      spr:F({src:'img/boss_risskoloss.webp',fw:256,fh:304,ax:125,ay:293,face:0,h:150,hover:0,single:1,
        anim:F({idle:F({row:0,n:1,fps:0,loop:1})})}),
      proc:F({breath:.018,breathHz:.7,lunge:30,tilt:.06,kb:5}),
      moves:F({
        faust:F({n:'Kristallfaust',k:'atk',seq:F(['lunge']),mul:1.25,st:'aeth',stP:.35,fx:'dmg'}),
        regen:F({n:'Splitterregen',k:'skill',seq:F(['idle']),mul:.8,all:1,st:'aeth',fx:'debuff',ranged:1}),
        panzer:F({n:'Kristallpanzer',k:'guard',seq:F(['idle']),shield:1,heal:.05,fx:'shield'}),
        sturz:F({n:'Rissbruch',k:'strong',seq:F(['lunge']),mul:2,splash:.4,fx:'dmg',heavy:1})}),
      cycle:F(['faust','regen','faust','panzer','sturz']),rage:F(['sturz','regen','faust','sturz','panzer'])}),
    /* Riss-Lich Morvhal: Atlas aus tools/riss-lich.py (Frost-Sheet, 5 Animationen × 8 Bilder, Pixelkunst, schaut nach rechts) */
    risslich:F({n:'Riss-Lich Morvhal',nm:'Riss-Lich Morvhal',el:'frost',fb:'skelett',riss:1,
      foe:F({n:'riss-lich',hp:1100,atk:104,def:40,r:40}),   /* Angriff wie der Riss-Koloss (Balance §128) */
      lore:'Ein Lich im Kapuzenmantel, der mit dem Frost aus dem Äther-Riss stieg. Sein Stab bündelt kaltes Seelenfeuer, und wo er beschwört, gefriert der Boden.',
      spr:F({src:'img/boss_risslich.webp',fw:179,fh:161,ax:71,ay:155,face:1,h:168,hover:0,
        anim:F({idle:F({row:0,n:8,fps:6,loop:1}),atk:F({row:1,n:8,fps:12,loop:0}),atk2:F({row:2,n:8,fps:12,loop:0}),cast:F({row:3,n:8,fps:11,loop:0}),summon:F({row:4,n:8,fps:10,loop:0})})}),
      proc:F({breath:.01,breathHz:.6,kb:5}),
      moves:F({
        schwung:F({n:'Frostschwung',k:'atk',seq:F(['atk']),mul:1.2,st:'frier',stP:.3,fx:'dmg'}),
        seelen:F({n:'Seelenfrost',k:'skill',seq:F(['summon']),mul:.8,all:1,fx:'dmg',ranged:1}),   /* Fläche ohne Frieren; Beschwörungs-Zeile mit Frostflammen (gut sichtbar) */
        schleier:F({n:'Totenschleier',k:'guard',seq:F(['cast']),shield:1,heal:.05,fx:'shield'}),
        lanze:F({n:'Grabeslanze',k:'strong',seq:F(['atk2']),mul:2,splash:.4,fx:'dmg',heavy:1})}),
      cycle:F(['schwung','seelen','schwung','schleier','lanze']),rage:F(['lanze','seelen','schwung','lanze','schleier'])})
  };
  /* ---- Turm-Bosse aus Bildern (Patch 0.16) ----
     Jede Kampfart ist eine Vorlage: Größe, Schweben, prozedurale Bewegung, Ersatzfigur, Verteidigung und 4 Züge.
     '@el' = Status des eigenen Elements (wird im Kampf aufgelöst), S = Wortstamm des Elements (EW in data.js).
     Züge mit 'windup' zeigen vor dem Schlag ein klares Ausholen mit Elementring (sbossfx.js). */
  const SEQ=F({mel:F(['move','lunge']),rng:F(['idle']),cast:F(['windup','idle']),slam:F(['windup','move','lunge']),leap:F(['windup','jump']),still:F(['idle'])});
  const M=(n,k,seq,o)=>Object.assign({n,k,seq},o);
  const ATK=(n,mul,o)=>M(n,'atk',SEQ.mel,Object.assign({mul,fx:'dmg'},o)),SKL=(n,o)=>M(n,'skill',SEQ.cast,Object.assign({mul:.75,all:1,st:'@el',fx:'debuff',ranged:1},o)),
        STR=(n,mul,seq,o)=>M(n,'strong',seq,Object.assign({mul,fx:'dmg',heavy:1},o)),GRD=(n,heal,fx)=>M(n,'guard',SEQ.still,{shield:1,heal,fx:fx||'shield'});
  const PR=o=>F(Object.assign({breath:.022,breathHz:.9,lunge:38,tilt:.1,kb:9},o));
  const ARCH=F({
    koloss:  {h:124,def:42,fb:'golem', proc:PR({lunge:40}),moves:{a:ATK('Hammerfaust',1.2),s:SKL('S·beben',{seq:SEQ.slam,ranged:0}),x:STR('Zermalmen',1.95,SEQ.slam,{splash:.4}),g:GRD('Steinhaut',.05)}},
    drache:  {h:132,def:36,fb:'drache',proc:PR({lunge:28,tilt:.08}),moves:{a:ATK('Klauenhieb',1.15),s:SKL('S·atem',{mul:.85}),x:STR('Drachenzorn',1.9,SEQ.cast,{splash:.45,ranged:1}),g:GRD('Schuppenwall',.06)}},
    flieger: {h:118,def:30,fb:'falke', hover:14,proc:PR({bob:5,bobHz:.8,lunge:44}),moves:{a:ATK('Sturzflug',1.15),s:SKL('S·sturm'),x:STR('Himmelssturz',1.85,SEQ.leap,{splash:.4}),g:GRD('Schwingenschild',.05)}},
    schlange:{h:108,def:34,fb:'echse', proc:PR({lunge:46,tilt:.14}),moves:{a:ATK('Giftbiss',1.1,{st:'@el',stP:.35}),s:SKL('S·odem'),x:STR('Würgegriff',1.8,SEQ.slam,{drain:.25}),g:GRD('Häutung',.08,'heal')}},
    bestie:  {h:100,def:32,fb:'wolf',  proc:PR({lunge:50,tilt:.12}),moves:{a:ATK('Reißzahn',1.2),s:SKL('Schreckensgeheul',{mul:.7}),x:STR('Raubsprung',1.9,SEQ.leap),g:GRD('Lauern',.04)}},
    kobold:  {h:92, def:30,fb:'imp',   proc:PR({lunge:42}),moves:{a:ATK('Hinterlist',1.15,{st:'@el',stP:.3}),s:SKL('S·bombe'),x:STR('Dolchwirbel',1.75,SEQ.slam,{splash:.35}),g:GRD('Ausweichen',.04)}},
    zauberer:{h:108,def:30,fb:'magier',proc:PR({lunge:20,tilt:.06}),moves:{a:M('S·blitz','atk',SEQ.rng,{mul:1.1,ranged:1,st:'@el',stP:.3,fx:'dmg'}),s:SKL('Fluchkreis',{mul:.8}),x:STR('S·zorn',1.8,SEQ.cast,{drain:.3,ranged:1}),g:GRD('Bannkreis',.08,'heal')}},
    spinne:  {h:90, def:38,fb:'kaefer',proc:PR({lunge:40,tilt:.06}),moves:{a:ATK('Stachelbiss',1.1,{st:'@el',stP:.4}),s:SKL('Netzfalle',{mul:.7,st:'lahm'}),x:STR('Giftstachel',1.8,SEQ.slam,{st:'@el',stP:1}),g:GRD('Panzer',.05)}},
    skelett: {h:108,def:34,fb:'skelett',proc:PR({lunge:40}),moves:{a:ATK('Knochenhieb',1.2),s:SKL('S·fluch'),x:STR('Totentanz',1.9,SEQ.slam,{splash:.4}),g:GRD('Knochenwall',.05)}},
    geist:   {h:104,def:28,fb:'geist', hover:12,proc:PR({bob:6,bobHz:.9,lunge:24,tilt:.06}),moves:{a:M('Seelenhauch','atk',SEQ.rng,{mul:1.1,ranged:1,st:'@el',stP:.3,fx:'dmg'}),s:SKL('S·schleier'),x:STR('Seelenraub',1.7,SEQ.cast,{drain:.3,ranged:1}),g:GRD('Entschwinden',.08,'heal')}},
    schleim: {h:92, def:30,fb:'slime', proc:PR({sq:.05,sqHz:1.2,lunge:34,tilt:.04}),moves:{a:ATK('Klatscher',1.15),s:SKL('S·spritzer'),x:STR('Verschlingen',1.75,SEQ.leap,{drain:.3}),g:GRD('Zellteilung',.1,'heal')}}
  });
  const TBC=F({maxW:170,royal:1.15,royalMul:1.08,hp:960,atk:94,r:42,cycle:F(['a','s','a','g','x']),rage:F(['x','s','a','x','g'])});
  const ELLORE=F({glut:'Die Luft flimmert vor Hitze',flut:'Wasser rinnt über den Boden',hain:'Überall wuchern Ranken',sturm:'Funken knistern in der Luft',licht:'Ein kaltes Leuchten erfüllt die Halle',
    schatten:'Das Licht weicht zurück',frost:'Der Boden gefriert',erde:'Der Stein bebt',zeit:'Die Sekunden dehnen sich',aether:'Sternenstaub wirbelt durch die Luft',seuche:'Fäulnis breitet sich aus'});
  const ARCHLORE=F({koloss:'Ein Koloss aus den Tiefen des Turms',drache:'Ein uralter Drache, der eine ganze Etage für sich beansprucht',flieger:'Ein Jäger der oberen Galerien',schlange:'Ein Lauerer in den Spalten des Turms',
    bestie:'Eine Bestie, die die Treppen bewacht',kobold:'Ein listiger Plünderer der Turmkammern',zauberer:'Ein Beschwörer, der die Kräfte des Turms anzapft',spinne:'Ein Netzweber der dunklen Ecken',
    skelett:'Ein ruheloser Wächter vergangener Kriege',geist:'Ein Geist, gefangen zwischen den Etagen',schleim:'Ein wucherndes Wesen aus den Abflüssen des Turms'});
  /* Wortstamm des Elements aus data.js (EW); ohne data.js der Elementname */
  const stems=el=>typeof EW!=='undefined'&&EW[el]?EW[el]:[(typeof ELEM!=='undefined'&&ELEM[el]?ELEM[el].n:el)];
  const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h};
  const fill=(n,el)=>n.replace('S·',stems(el)[0]);
  function nameOf(e,used){const nn=e.noun;if(/[ -]/.test(nn)&&!used.has(nn)){used.add(nn);return nn}
    const S=stems(e.el),h=hash(e.k);for(let i=0;i<S.length;i++){const s=S[(h+i)%S.length],n=/[ -]/.test(nn)?s+' '+nn:s+nn.toLowerCase();if(!used.has(n)){used.add(n);return n}}
    let n=S[h%S.length]+nn.toLowerCase(),j=2;while(used.has(n+' '+j))j++;used.add(n+' '+j);return n+' '+j}
  function tbDef(e,used){const A=ARCH[e.arch],ry=e.royal?TBC.royal:1,nf=nameOf(e,used);
    const h=Math.round(Math.min(A.h*ry,TBC.maxW*e.fh/e.fw)),mv={};
    for(const k in A.moves){const m=A.moves[k],o=Object.assign({},m,{n:fill(m.n,e.el)});if(o.mul&&e.royal)o.mul=Math.round(o.mul*TBC.royalMul*100)/100;if(o.seq)o.seq=F(o.seq.slice());mv[k]=F(o)}
    return F({n:nf,nm:nf,el:e.el,fb:A.fb,tb:1,arch:e.arch,royal:e.royal,file:e.f,
      foe:F({n:e.noun.toLowerCase(),nf,hp:TBC.hp,atk:TBC.atk,def:A.def,r:TBC.r,tb:1}),
      lore:`${ARCHLORE[e.arch]}. ${ELLORE[e.el]}.`,
      spr:F({src:(typeof TBM!=='undefined'?TBM.dir:'img/tb/')+e.k+'.webp',fw:e.fw,fh:e.fh,ax:e.ax,ay:e.ay,face:e.face?1:0,h,hover:A.hover||0,single:1,
        anim:F({idle:F({row:0,n:1,fps:0,loop:1})})}),
      proc:A.proc,moves:F(mv),cycle:TBC.cycle,rage:TBC.rage})}
  const D0=Object.assign({},HAND),TBL=typeof TBM!=='undefined'&&TBM&&TBM.list?TBM.list:[],used=new Set();
  Object.assign(D0,RISS);   /* Riss-Bosse nach den gezeichneten, vor den Turm-Bossen */
  for(const e of TBL)if(ARCH[e.arch]&&!D0[e.k])D0[e.k]=tbDef(e,used);
  const DEF=F(D0);
  const KEYS=F(Object.keys(DEF)),HANDK=F(Object.keys(HAND)),RISSK=F(Object.keys(RISS)),TB=F(KEYS.filter(k=>DEF[k].tb));
  /* Bossvorrat je Element für den Turm: alle Bild-Bosse des Elements in fester Reihenfolge (Registry ist sortiert) */
  const BYEL=(()=>{const o={};for(const k of KEYS){const el=DEF[k].el;(o[el]=o[el]||[]).push(k)}for(const el in o)o[el]=F(o[el].filter(k=>DEF[k].tb));return F(o)})();
  const NONE=F([]);const byEl=el=>BYEL[el]||NONE;
  const has=t=>Object.prototype.hasOwnProperty.call(DEF,t);
  /* Zug Nummer n (ab 0), unter 50 % HP das Wut-Muster */
  function moveFor(t,n,rage){const d=DEF[t];if(!d)return null;const L=rage?d.rage:d.cycle,k=L[((n|0)%L.length+L.length)%L.length];return{key:k,m:d.moves[k]}}
  /* Bild einer Animation zum Zeitpunkt dt seit Start; Schleifen wiederholen, sonst bleibt das letzte Bild stehen */
  function frame(t,anim,dt){const d=DEF[t];if(!d)return 0;const a=d.spr.anim[anim]||d.spr.anim.idle;if(a.n<2||!(dt>=0))return 0;const i=Math.floor(dt*a.fps);return a.loop?i%a.n:Math.min(a.n-1,i)}
  /* Quellrechteck eines Bildes im Atlas */
  function src(t,anim,i,o){const d=DEF[t],s=d.spr,a=s.anim[anim]||s.anim.idle;o=o||[0,0,0,0];
    if(a.grid){const c=s.cols;o[0]=(i%c)*s.fw;o[1]=Math.floor(i/c)*s.fh}else{o[0]=i*s.fw;o[1]=a.row*s.fh}o[2]=s.fw;o[3]=s.fh;return o}
  /* Dauer einer Animation in Sekunden (ohne Schleife: ein Durchlauf); prozedurale Bewegung hat feste Dauer */
  const PROC_DUR=F({lunge:.42,idle:.3,windup:.55,move:.45,jump:.6});
  function dur(t,anim){const d=DEF[t];if(!d)return 0;const a=d.spr.anim[anim];if(!a)return PROC_DUR[anim]||.3;return a.n<2||!a.fps?(PROC_DUR[anim]||.3):a.n/a.fps}
  /* Kraft des Bosses nach Stufe: wie eine Kunst der Entwicklungsstufe er (5★ bis 14★), Skill-Level 1 */
  /* Status des eigenen Elements ('@el'): Tabelle ELST aus game.js, Licht hat keinen eigenen Status → Rüstungsbruch */
  const elSt=el=>(typeof ELST!=='undefined'&&ELST[el])||'brk';
  const erOf=L=>Math.max(5,Math.min(14,5+Math.floor((L||0)/40)));
  function power(L){return typeof ABIL!=='undefined'?ABIL.pwr(erOf(L),1):1}
  /* Fertige Zahlen eines Zuges (für Kampf und Tests): Schaden-Faktor, Status-Kraft, Schild-Abzug, Heilanteil */
  function plan(t,key,L){const d=DEF[t];if(!d)return null;const m=d.moves[key];if(!m)return null;const pw=power(L);
    const cut=m.shield&&typeof ABIL!=='undefined'?ABIL.shieldCut(pw):m.shield?.5:0;
    const st=m.st==='@el'?elSt(d.el):m.st||null;
    return F({key,n:m.n,k:m.k,mul:m.mul||0,all:!!m.all,st,stP:st?(m.all?1:m.stP||1):0,pw,cut,heal:m.heal?Math.min(.2,m.heal*Math.sqrt(pw/1.72)):0,
      drain:m.drain||0,splash:m.splash||0,heavy:!!m.heavy,ranged:!!m.ranged,fx:m.fx,seq:m.seq})}
  /* VFX-Stufe (1–5): Bosse ab Stufe 3, Spezialzüge +1, Wut +1 */
  function vfxLevel(m,rage){return Math.min(5,3+(m.k==='skill'||m.k==='strong'?1:0)+(rage?1:0))}
  /* Gegner-Daten und Lexikon in die Spieltabellen einhängen (einmal beim Laden) */
  function install(FOES,FLORE){for(const t of KEYS){if(!FOES[t])FOES[t]=Object.assign({},DEF[t].foe);if(FLORE&&!FLORE[t])FLORE[t]=DEF[t].lore}}
  return{DEF,KEYS,HAND:HANDK,RISS:RISSK,TB,ARCH,TBC,byEl,elSt,has,moveFor,frame,src,dur,erOf,power,plan,vfxLevel,install}})();
if(typeof FOES!=='undefined')SBOSS.install(FOES,typeof FLORE!=='undefined'?FLORE:null);
