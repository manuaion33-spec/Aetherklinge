/* Kampf-Lesbarkeit: Zustands-Anzeige (ab Patch 4.8, Issue #9). Siehe CLAUDE.md §58.
   REINE Rechnung: kein DOM, kein Zeichnen, kein Spielzustand wird verändert. Das Zeichnen steht in statusviewfx.js (SVFX).
   Ein Wesen (Held oder Gegner) liefert über SV.view(u) eine Liste kleiner Marken: Schild, Schwächungen, Stärkungen, Stapel.
   Die Liste wird nur neu gebaut, wenn sich der Zustand geändert hat (Unterschrift SV.sig); sonst kommt dieselbe Liste zurück. */
const SV=(()=>{
  const CFG=Object.freeze({
    slots:9,       /* feste Zahl wiederverwendeter Marken je Wesen (Zustände + Effekt-Stapel + Zähler) */
    foeMax:5,      /* Plätze unter einem Gegner (die „+N“-Marke zählt mit): bei Überzahl 4 Marken + „+N“ */
    cardMax:4      /* Plätze an einer Heldenkarte, zwei mal zwei unten auf dem Porträt (die „+N“-Marke zählt mit): bei Überzahl 3 Marken + „+N“ */
  });
  /* Alle Zustände als Daten: g Zeichen, n Name, c Farbe, t Art (s Schild, b Stärkung, d Schwächung). Die Reihenfolge ist die Reihenfolge der Anzeige. */
  const DEF=Object.freeze({
    shld:Object.freeze({g:'🛡',n:'Schild',c:'#9ad8ff',t:'s'}),
    wall:Object.freeze({g:'🧱',n:'Bollwerk',c:'#e8c890',t:'s'}),
    brand:Object.freeze({g:'🔥',n:'Brand',c:'#ff7a3a',t:'d'}),
    gift:Object.freeze({g:'☠',n:'Gift',c:'#7ae05a',t:'d'}),
    seuche:Object.freeze({g:'☣',n:'Seuche',c:'#b8e03a',t:'d'}),
    blut:Object.freeze({g:'🩸',n:'Blutung',c:'#ff3a3a',t:'d'}),
    fluch:Object.freeze({g:'☾',n:'Fluch',c:'#b48cff',t:'d'}),
    lahm:Object.freeze({g:'⚡',n:'Lähmung',c:'#ffe066',t:'d'}),
    stun:Object.freeze({g:'💫',n:'Betäubt',c:'#ffb0ff',t:'d'}),
    brk:Object.freeze({g:'💔',n:'Rüstungsbruch',c:'#ff9a6a',t:'d'}),
    frier:Object.freeze({g:'❄',n:'Eingefroren',c:'#9ad8ff',t:'d'}),
    verz:Object.freeze({g:'⏳',n:'Zeitriss',c:'#5ee8d0',t:'d'}),
    aeth:Object.freeze({g:'✦',n:'Aetherbruch',c:'#ff8ae0',t:'d'}),
    riss:Object.freeze({g:'◈',n:'Raumriss',c:'#8a7cff',t:'d'}),   /* Abyss-Magier: Markierung ohne Schaden über Zeit, der Baustein pop reißt sie auf */
    sog:Object.freeze({g:'🌀',n:'Leerensog',c:'#6a9cff',t:'d'}),   /* Abyss-Magier: Gegner verursachen weniger Schaden (ABIL.sogCut) */
    reg:Object.freeze({g:'♻',n:'Regeneration',c:'#8fffc0',t:'b'}),
    rein:Object.freeze({g:'✚',n:'Läuterung',c:'#8fffc0',t:'b'}),
    kont:Object.freeze({g:'⚔',n:'Konter',c:'#ffd08a',t:'b'})
  });
  const KEYS=Object.freeze(Object.keys(DEF));
  /* Die alte Form STI[k]=[Zeichen,Name,Farbe] bleibt für Schwebetexte erhalten (eine Quelle für beide). */
  const STI=Object.freeze(Object.fromEntries(KEYS.map(k=>[k,Object.freeze([DEF[k].g,DEF[k].n,DEF[k].c])])));
  /* Effekt-Stapel (ABIL.addFx): Kürzel je Wert */
  const FXN=Object.freeze({atk:'A',def:'V',crit:'K',gauge:'L',dmg:'S',taken:'E',aspd:'T'});      /* kurze Kürzel, damit die Marke schmal bleibt */
  const FXT=Object.freeze({atk:'Angriff',def:'Verteidigung',crit:'Krit-Chance',gauge:'Kunstladung',dmg:'Schaden',taken:'Erlittener Schaden',aspd:'Angriffstempo'});
  const FXC=Object.freeze({up:'#8fffc0',down:'#ff9a6a'});
  /* Zähler-Quellen, die das Spiel anmeldet (keine Namen von Helden): link hängt einen Zähler an einen Zustand, add legt eine eigene Marke an. */
  const LN=[],LK=[],ST=[];
  const link=(k,fn)=>{if(!DEF[k]||typeof fn!=='function')return false;const i=LK.indexOf(k);if(i>=0)LN[i]=fn;else{LK.push(k);LN.push(fn)}return true};
  const add=(k,g,n,c,fn)=>{if(typeof fn!=='function')return false;for(let i=0;i<ST.length;i++)if(ST[i].k===k){ST[i]=Object.freeze({k,g,n,c,of:fn});return true}ST.push(Object.freeze({k,g,n,c,of:fn}));return true};
  const mkEntry=()=>({k:'',g:'',c:'#fff',t:'b',n:0,d:0,txt:'',cnt:'',tip:'',w:0,gw:0,cw:0});
  const mkView=()=>{const e=[];for(let i=0;i<CFG.slots;i++)e.push(mkEntry());return{n:0,sig:null,text:'',label:'',e,lay:null,layMax:0,shown:0,more:0,mt:'',mw:0,tw:0}};
  const V=new WeakMap();
  /* Unterschrift: eine Zahl aus allem, was angezeigt wird. Kein neues Objekt, kein Text. */
  const sig=u=>{const st=u&&u.st;if(!st)return 0;let h=17;
    for(let i=0;i<KEYS.length;i++){const v=st[KEYS[i]];h=(h*31+(v>0?(v>9?9:v|0)+1:0))|0}
    for(let i=0;i<LN.length;i++)h=(h*31+(LN[i](u)|0))|0;
    for(let i=0;i<ST.length;i++)h=(h*31+(ST[i].of(u)|0))|0;
    const fx=u.fx;if(fx)for(let i=0;i<fx.length;i++){const e=fx[i];h=(h*31+((e.v>0?1:2)+(e.stacks|0)*3+(e.left|0)*37+(e.stat==='taken'?7:e.stat==='atk'?11:e.stat==='def'?13:e.stat==='crit'?17:e.stat==='gauge'?19:23)))|0}
    return h};
  const put=(v,k,g,c,t,n,d,name)=>{if(v.n>=CFG.slots)return;const e=v.e[v.n++];e.k=k;e.g=g;e.c=c;e.t=t;e.n=n;e.d=d;e.cnt=n>1?'×'+n:'';e.txt=g+e.cnt;e.tip=name+(n>1?' ×'+n:'')+(d>0?' · '+d+(d===1?' Runde':' Runden'):'');return e};
  /* Anzeige-Reihenfolge: Schilde, Schwächungen, Stärkungen, eigene Zähler. Nur beim Neubau aufgerufen (nicht im Bild). */
  const build=(u,v)=>{v.n=0;const st=u.st||{};
    for(const pass of['s','d','b']){
      for(let i=0;i<KEYS.length;i++){const k=KEYS[i],D=DEF[k];if(D.t!==pass||!(st[k]>0))continue;
        const li=LK.indexOf(k),n=li>=0?(LN[li](u)|0):0;put(v,k,D.g,D.c,D.t,n,st[k]|0,D.n)}
      if(pass==='d'||pass==='b'){const fx=u.fx;if(fx)for(let i=0;i<fx.length;i++){const e=fx[i],up=e.v>0,bad=e.stat==='taken'?up:!up;
        if((pass==='d')!==bad)continue;put(v,'fx'+e.stat,(FXN[e.stat]||e.stat)+(up?'▲':'▼'),bad?FXC.down:FXC.up,bad?'d':'b',e.stacks|0,e.left|0,(FXT[e.stat]||e.stat)+(up?' erhöht':' gesenkt'))}}}
    for(let i=0;i<ST.length;i++){const S=ST[i],n=S.of(u)|0;if(n>0)put(v,S.k,S.g,S.c,'k',n,0,S.n)}
    let s='',l='';for(let i=0;i<v.n;i++){const e=v.e[i];s+=e.txt;l+=(i?', ':'')+e.tip}
    v.text=s;v.label=l};
  const view=u=>{let v=V.get(u);if(!v){v=mkView();V.set(u,v)}const s=sig(u);if(s!==v.sig){build(u,v);v.sig=s}return v};
  /* Überzählige Marken bündeln: passen n Marken nicht in max Plätze, werden max-1 gezeigt und der Rest als „+N“ (nie winzig quetschen). */
  const fit=(n,max)=>n<=max?n:max-1;
  /* Art des Verborgenen: enthält es eine Schwächung, wird die „+N“-Marke rot (Gefahr bleibt sichtbar), sonst neutral. */
  const hiddenKind=(v,from)=>{for(let i=from;i<v.n;i++)if(v.e[i].t==='d')return'd';return'x'};
  const text=u=>view(u).text;
  return Object.freeze({CFG,DEF,KEYS,STI,FXN,FXT,link,add,sig,view,fit,hiddenKind,text,count:u=>view(u).n,isGood:k=>!!DEF[k]&&DEF[k].t!=='d'})})();
