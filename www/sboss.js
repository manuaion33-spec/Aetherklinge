/* Sprite-Bosse (Patch 0.14): Greifenritter, Gezeitengeist, Rotmantel-Ritter.
   Reine Daten und Regeln: kein DOM, kein Zeichnen, kein Spielstand, kein Math.random.
   Zeichnen in sbossfx.js (SBR), Ausführung der Züge in game.js (sbossTurn). */
const SBOSS=(()=>{
  const F=o=>Object.freeze(o);
  /* Bilder: fw/fh Einzelbild, ax/ay Fußpunkt im Einzelbild, face 1 = schaut nach rechts (wird für die Gegnerseite gespiegelt),
     h Zielhöhe in Gegner-Einheiten, hover Schwebehöhe. Animationen: Zeile (row) oder Rasterfolge (grid), Bildzahl, Bildrate, Schleife. */
  const DEF=F({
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
      proc:F({breath:.025,breathHz:1.1,lunge:46,tilt:.12}),
      moves:F({
        stoss:F({n:'Klingenstoß',k:'atk',seq:F(['lunge']),mul:1.2,st:'brand',stP:.35,fx:'dmg'}),
        wirbel:F({n:'Mantelwirbel',k:'skill',seq:F(['lunge']),mul:.8,all:1,st:'brand',fx:'debuff'}),
        parade:F({n:'Eisenparade',k:'guard',seq:F(['idle']),shield:1,heal:.04,fx:'shield'}),
        ausfall:F({n:'Todesausfall',k:'strong',seq:F(['lunge']),mul:2,fx:'dmg',heavy:1})}),
      cycle:F(['stoss','wirbel','stoss','parade','ausfall']),rage:F(['ausfall','wirbel','stoss','ausfall','parade'])})
  });
  const KEYS=F(Object.keys(DEF));
  const has=t=>Object.prototype.hasOwnProperty.call(DEF,t);
  /* Zug Nummer n (ab 0), unter 50 % HP das Wut-Muster */
  function moveFor(t,n,rage){const d=DEF[t];if(!d)return null;const L=rage?d.rage:d.cycle,k=L[((n|0)%L.length+L.length)%L.length];return{key:k,m:d.moves[k]}}
  /* Bild einer Animation zum Zeitpunkt dt seit Start; Schleifen wiederholen, sonst bleibt das letzte Bild stehen */
  function frame(t,anim,dt){const d=DEF[t];if(!d)return 0;const a=d.spr.anim[anim]||d.spr.anim.idle;if(a.n<2||!(dt>=0))return 0;const i=Math.floor(dt*a.fps);return a.loop?i%a.n:Math.min(a.n-1,i)}
  /* Quellrechteck eines Bildes im Atlas */
  function src(t,anim,i,o){const d=DEF[t],s=d.spr,a=s.anim[anim]||s.anim.idle;o=o||[0,0,0,0];
    if(a.grid){const c=s.cols;o[0]=(i%c)*s.fw;o[1]=Math.floor(i/c)*s.fh}else{o[0]=i*s.fw;o[1]=a.row*s.fh}o[2]=s.fw;o[3]=s.fh;return o}
  /* Dauer einer Animation in Sekunden (ohne Schleife: ein Durchlauf); prozedurale Bewegung hat feste Dauer */
  const PROC_DUR=F({lunge:.42,idle:.3});
  function dur(t,anim){const d=DEF[t];if(!d)return 0;const a=d.spr.anim[anim];if(!a)return PROC_DUR[anim]||.3;return a.n<2||!a.fps?(PROC_DUR[anim]||.3):a.n/a.fps}
  /* Kraft des Bosses nach Stufe: wie eine Kunst der Entwicklungsstufe er (5★ bis 14★), Skill-Level 1 */
  const erOf=L=>Math.max(5,Math.min(14,5+Math.floor((L||0)/40)));
  function power(L){return typeof ABIL!=='undefined'?ABIL.pwr(erOf(L),1):1}
  /* Fertige Zahlen eines Zuges (für Kampf und Tests): Schaden-Faktor, Status-Kraft, Schild-Abzug, Heilanteil */
  function plan(t,key,L){const d=DEF[t];if(!d)return null;const m=d.moves[key];if(!m)return null;const pw=power(L);
    const cut=m.shield&&typeof ABIL!=='undefined'?ABIL.shieldCut(pw):m.shield?.5:0;
    return F({key,n:m.n,k:m.k,mul:m.mul||0,all:!!m.all,st:m.st||null,stP:m.st?(m.all?1:m.stP||1):0,pw,cut,heal:m.heal?Math.min(.2,m.heal*Math.sqrt(pw/1.72)):0,
      drain:m.drain||0,splash:m.splash||0,heavy:!!m.heavy,ranged:!!m.ranged,fx:m.fx,seq:m.seq})}
  /* VFX-Stufe (1–5): Bosse ab Stufe 3, Spezialzüge +1, Wut +1 */
  function vfxLevel(m,rage){return Math.min(5,3+(m.k==='skill'||m.k==='strong'?1:0)+(rage?1:0))}
  /* Gegner-Daten und Lexikon in die Spieltabellen einhängen (einmal beim Laden) */
  function install(FOES,FLORE){for(const t of KEYS){if(!FOES[t])FOES[t]=Object.assign({},DEF[t].foe);if(FLORE&&!FLORE[t])FLORE[t]=DEF[t].lore}}
  return{DEF,KEYS,has,moveFor,frame,src,dur,erOf,power,plan,vfxLevel,install}})();
if(typeof FOES!=='undefined')SBOSS.install(FOES,typeof FLORE!=='undefined'?FLORE:null);
