/* Wochen-Angebote im Sternenstaub-Laden (ab Patch 4.61, CLAUDE.md §112). Reine Regeln: kein DOM, kein Spielstand-Schreiben, kein Zufall, keine Uhr.
   Höherwertige Angebote nur aus vorhandenen Belohnungs-Arten von grant() (Held mit Stufe, Beutel-Gegenstand, Aufstiegskern, Ausrüstung),
   bezahlt mit Sternenstaub. Jedes Angebot hat ein Wochen-Limit (cap). Gezählt wird im vorhandenen Wochenzähler der Missionen (Objekt wc in
   save.mis, Schlüssel '$'+k): misState() leert ihn zu Wochenbeginn. Kein neues Spielstand-Feld, kein Zwischenspeicher.
   Freischaltungen (need) nutzen die bestehenden Hürden: Story-Fortschritt, Turm-Rekord (Turm-Material erst ab seiner Kern-Etage aus TMAT),
   ein Held auf 14★ (Aufstiegskern), freier Inventarplatz. Helden kommen nur aus dem Belohnungs-Pool BYR (Standard-Helden ohne cat):
   Turm-Helden wie Nachtklinge Jin (§110) gibt es hier nie. */
const SHOPX=(()=>{const F=Object.freeze;
  const CFG=F({key:'$',invMax:300,heroMax:14,tapMs:450});   /* tapMs: „Kaufen“ erst so lange nach dem Öffnen der Bestätigung antippbar (Doppeltipp) */
  /* k Schlüssel, n Name, ic Symbol, c Preis (Sternenstaub), cap Käufe je Woche, give Belohnung, need Freischaltung */
  const SLOTS=F([
    F({k:'h6',n:'6★-Held nach Wahl',ic:'🦸',c:800,cap:1,give:F({hero:6}),need:F({cleared:100})}),
    F({k:'tm15',n:'Urgewalt-Kern',ic:'🔥',c:400,cap:1,give:F({bag:F({tm15:1})}),need:F({tower:'tm15'})}),
    F({k:'akern',n:'Aufstiegskern',ic:'◆',c:350,cap:1,give:F({akern:1}),need:F({ev14:1})}),
    F({k:'item5',n:'Ausrüstung 5★ (Zufall)',ic:'⚔',c:250,cap:1,give:F({item:5}),need:F({cleared:60,inv:1})}),
    F({k:'kris5',n:'5 Aetherkristall-Wesen',ic:'💠',c:120,cap:3,give:F({bag:F({kris:5})}),need:F({})}),
    F({k:'tr3',n:'Trank-Set (je 1 Leben, Kraft, Schutz)',ic:'🧪',c:100,cap:2,give:F({bag:F({tHP:1,tATK:1,tDEF:1})}),need:F({})})]);
  const GIVE=F(['hero','item','akern','bag']),BAGK=F(['kris','tHP','tATK','tDEF','tm15','tm16','tm17','tm18','tm19','tm20']);
  const byK=k=>{for(const s of SLOTS)if(s.k===k)return s;return null};
  /* Zählerstand eines Angebots in dieser Woche; fehlendes oder kaputtes wc (alte Spielstände) zählt 0 */
  const cnt=(wc,k)=>{const v=wc&&typeof wc==='object'?wc[CFG.key+k]:0;return typeof v==='number'&&Number.isFinite(v)&&v>0?Math.floor(v):0};
  /* Kern-Etage eines Turm-Materials aus TMAT (data.js), keine eigene Zahl */
  const floorOf=k=>{if(typeof TMAT==='undefined')return Infinity;for(const m of TMAT)if(m.k===k)return m.floor;return Infinity};
  const num=v=>typeof v==='number'&&Number.isFinite(v)?v:0;
  /* Sperrgrund (Text) oder '' — x = {star, cleared, best, ev14, items, back} aus dem Spielstand */
  function lock(s,x){const N=s.need||{};
    if(x.back)return'Uhr zurückgestellt';
    if(N.cleared&&!(num(x.cleared)>=N.cleared))return`ab Story-Stufe ${N.cleared}`;
    if(N.tower){const f=floorOf(N.tower);if(!(num(x.best)>=f))return`ab Turm-Rekord ${f}`}
    if(N.ev14&&!x.ev14)return'braucht einen Helden auf 14★';
    if(N.inv&&!(num(x.items)<CFG.invMax))return'Inventar voll';return''}
  /* Zustand: used, left (Rest diese Woche), lock (Sperrgrund), lack (fehlender Sternenstaub), can */
  function state(s,x,wc){const used=cnt(wc,s.k),left=used>=s.cap?0:s.cap-used,lk=lock(s,x),st=Math.max(0,num(x.star)),lack=st>=s.c?0:s.c-st;
    return{used,left,lock:lk,lack,can:!lk&&left>0&&!lack}}
  /* Kauf prüfen (verändert nichts): null, wenn nicht möglich, sonst {k,key,cost,give,used (neuer Zählerstand)} */
  function buy(k,x,wc){const s=byK(k);if(!s)return null;const st=state(s,x,wc);if(!st.can)return null;return{k,key:CFG.key+k,cost:s.c,give:s.give,used:st.used+1}}
  /* Held für ein Angebot erlaubt? nur Standard-Helden (ohne cat, ohne ex) */
  const heroOk=h=>!!h&&!h.cat&&!h.ex;
  function check(){const e=[],K={};for(const s of SLOTS){if(K[s.k])e.push('doppelt '+s.k);K[s.k]=1;
      if(!(Number.isInteger(s.c)&&s.c>0))e.push(s.k+': Preis');if(!(Number.isInteger(s.cap)&&s.cap>=1&&s.cap<=5))e.push(s.k+': Limit');
      for(const g in s.give)if(GIVE.indexOf(g)<0)e.push(s.k+': Art '+g);
      if(s.give.bag)for(const b in s.give.bag)if(BAGK.indexOf(b)<0||!(Number.isInteger(s.give.bag[b])&&s.give.bag[b]>0))e.push(s.k+': Beutel '+b);
      if(s.give.hero&&!(Number.isInteger(s.give.hero)&&s.give.hero>=1&&s.give.hero<=CFG.heroMax))e.push(s.k+': Heldenstufe');
      if(s.give.item&&!(Number.isInteger(s.give.item)&&s.give.item>=1&&s.give.item<=14))e.push(s.k+': Ausrüstungsstufe');
      if(s.need.tower&&!Number.isFinite(floorOf(s.need.tower)))e.push(s.k+': Turm-Material unbekannt')}return e}
  return F({CFG,SLOTS,GIVE,BAGK,byK,cnt,floorOf,lock,state,buy,heroOk,check})})();
