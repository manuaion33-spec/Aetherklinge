/* Äther-Ultra-Bosse (Block 4, §123). Reine Regeln: kein DOM, kein Zeichnen, kein Spielstand-Schreiben, kein Zufall, keine Uhr, kein Zwischenspeicher.
   Jeder der sechs Äther-Bosse (aether.js, AETH.ROSTER) hat eine Ultra-Fassung. Sie öffnet sich, sobald der Boss im Turm einmal bezwungen ist
   (save.twr.ae.k[boss] > 0), und wird aus der Turm-Ansicht gestartet (aeultraview.js). Stärke: Gegnerstufe des eigenen Turm-Rekords
   (mindestens Etage 6000), Kreis X (AETH.CFG.rankMax), Turmdruck der Rekord-Etage, dazu Leben ×CFG.hp und Angriff ×CFG.atk.
   Siege zählen im vorhandenen Feld save.twr.ae.k unter 'u:'+Boss (AETH.migrate kennt die Schlüssel), Tageslimit im Tageszähler (save.dun, Schlüssel 'aeu').
   Kein neues Spielstand-Feld. Erstsieg je Ultra-Boss schaltet die passende Äther-Aura im Laden frei (aeaura.js). */
const AEU=(()=>{
  const FZ=Object.freeze;
  const CFG=FZ({
    hp:1.6,          /* Leben gegenüber dem Äther-Boss gleicher Stufe auf Kreis X */
    atk:1.12,        /* Angriff gegenüber dem Äther-Boss gleicher Stufe auf Kreis X */
    day:3,           /* Siege je Tag über alle Ultra-Bosse zusammen (Tageszähler 'aeu') */
    dayK:'aeu',      /* Schlüssel im Tageszähler (save.dun) */
    first:FZ({star:400,akern:1}),                    /* Erstsieg je Ultra-Boss */
    again:FZ({star:120,gold:2500,goldLv:.25}),       /* jeder weitere Sieg: Sternenstaub, Gold 2500 + 0,25 je Gegnerstufe */
    goldMax:20000    /* Deckel für das Gold eines Wiederholungssiegs */
  });
  const A=()=>typeof AETH!=='undefined'?AETH:null;
  const key=k=>'u:'+k;
  const fl=v=>Math.floor(+v)||0;
  /* Etage für Kreis X: AETH.shape liest daraus den Kreis (sd.twF) */
  const rankF=()=>{const a=A();return a?a.CFG.from+a.CFG.ring*(a.CFG.rankMax-1):6540};
  /* Grund-Etage der Stärke: eigener Rekord, mindestens der Beginn des Äthers */
  const baseF=best=>{const a=A();return Math.max(a?a.CFG.from:6000,fl(best))};
  const lvOf=best=>typeof TOWER!=='undefined'?TOWER.level(baseF(best)):1;
  const kOf=ae=>ae&&ae.k&&typeof ae.k==='object'?ae.k:{};
  const wins=(ae,k)=>{const v=+kOf(ae)[key(k)];return v>0&&isFinite(v)?Math.floor(v):0};
  const open=(ae,k)=>{const v=+kOf(ae)[k];return v>0&&isFinite(v)};
  /* Zeilen für die Anzeige: used = heutige Siege (dayCount) */
  function rows(ae,best,used){const a=A();if(!a)return[];const lv=lvOf(best),left=Math.max(0,CFG.day-(fl(used)));
    return a.ROSTER.map(b=>{const o=open(ae,b.k),w=wins(ae,b.k);
      return{k:b.k,n:b.n,tt:b.tt,el:b.el,c:b.pal.c,open:o,wins:w,first:w===0,lv,left,can:o&&left>0,why:!o?'Erst '+b.n+' im Äther-Turm bezwingen':left<=0?'Heute keine Ultra-Kämpfe mehr':''}})}
  /* Kampfdaten für customStage (meta.js baut daraus den Kampf). Ein Boss allein, Gegnerstufe = Belohnungsstufe = lvOf(best). */
  function stage(k,best){const a=A(),b=a&&a.get(k);if(!b)return null;const lv=lvOf(best);
    return{L:lv,lv,el:b.el,F:baseF(best),rankF:rankF(),title:'Ultra · '+b.n,waves:[[{t:b.k,el:b.el,boss:1,ae:b.k,aeu:1}]]}}
  /* Gegner aus mkFoe nach AETH.shape: einmal bei Kampfbeginn, nie im Bild */
  function shape(f){if(!f||!f.ae)return f;const b=A()&&A().get(f.aeK);
    f.aeU=1;f.mhp=Math.round(f.mhp*CFG.hp);f.atk*=CFG.atk;if(b){f.name='★ Ultra-'+b.n;f.aeN='Ultra-'+b.n+', '+b.tt}return f}
  /* Belohnung als Daten (grant() schreibt sie gut) */
  function reward(first,lv){if(first)return{star:CFG.first.star,akern:CFG.first.akern,gold:0};
    return{star:CFG.again.star,akern:0,gold:Math.min(CFG.goldMax,Math.round(CFG.again.gold+CFG.again.goldLv*Math.max(0,fl(lv))))}}
  /* Sieg zählen wie AETH.win (schreibt in das übergebene Objekt, das Spiel speichert): gibt die Zahl der Siege zurück */
  function win(ae,k){const a=A();if(!ae||!a||!a.has(k))return 0;if(!ae.k||typeof ae.k!=='object')ae.k={};const n=wins(ae,k)+1;ae.k[key(k)]=n;return n}
  /* Selbstprüfung: leer = in Ordnung */
  function check(){const bad=[],a=A();if(!a)return['AETH fehlt'];
    if(!(CFG.hp>1&&CFG.hp<=2))bad.push('Leben-Faktor außerhalb 1–2');if(!(CFG.atk>1&&CFG.atk<=1.25))bad.push('Angriffs-Faktor außerhalb 1–1,25');
    if(!(CFG.day>=1&&CFG.day<=5))bad.push('Tageslimit außerhalb 1–5');if(a.rank(rankF())!==a.CFG.rankMax)bad.push('rankF ist nicht Kreis X');
    {const seen={};for(const b of a.ROSTER){if(seen[key(b.k)])bad.push('Schlüssel nicht eindeutig');seen[key(b.k)]=1}}
    const r1=reward(false,1e9);if(r1.gold>CFG.goldMax)bad.push('Gold über dem Deckel');return bad}
  return FZ({CFG,key,rankF,baseF,lvOf,wins,open,rows,stage,shape,reward,win,check})})();
if(typeof module!=='undefined')module.exports=AEU;
