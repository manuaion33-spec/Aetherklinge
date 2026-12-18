/* 30-Tage-Login-Brett (ab Patch 4.60, CLAUDE.md §111). Reine Regeln: kein DOM, kein Spielstand-Schreiben, kein Zufall, keine Uhr.
   Spielstand: das vorhandene Feld save.login mit {day, last} (kein neues Feld).
     day  = abgeholte Tage im laufenden Zyklus (0–30). Alte 7-Tage-Stände (1–7) laufen auf dem 30er-Brett einfach weiter.
     last = Kalendertag der letzten Abholung im Format von today() ('JJJJ-M-T', lokale Zeit).
   Regeln:
     - höchstens eine Abholung je Kalendertag; verpasste Tage setzen nichts zurück, der nächste Login schaltet den nächsten Tag frei.
     - abholbar nur, wenn heute SPÄTER als last ist (Tageszahl, nicht Textvergleich): eine zurückgestellte Uhr schaltet nichts frei.
     - nach Tag 30 beginnt der nächste Kalendertag wieder bei Tag 1 (neuer Zyklus); bis dahin zeigt das Brett 30/30.
   claim() verändert nichts; meta.js übernimmt day/last, gibt die Belohnung über grant() und speichert sofort. */
const LGB=(()=>{const F=Object.freeze;
  const CFG=F({days:30,ms:F([7,14,21,30]),ahead:366});   /* ahead: so viele Tage darf last höchstens vor heute liegen, sonst gilt es als Uhr-Fehler (heal) */
  /* Belohnung je Tag (Index 0 = Tag 1). Nur vorhandene Arten: gems, gold, star (Sternenstaub), book (Kunstbücher), ess (Anzahl zufälliger Element-Essenzen),
     bag (vorhandene Beutel-Gegenstände: kris Aetherkristall-Wesen, tHP/tATK/tDEF Tränke), akern (Aufstiegskerne), item (Ausrüstung mit Seltenheit, makeItem),
     hero (Held mit dieser Stufe aus dem Belohnungs-Pool BYR: nur Standard-Helden, nie Turm-Helden wie Jin, §110). Meilensteine: Tag 7, 14, 21, 30. */
  const R=F([
    F({gems:5}),F({gold:3000}),F({ess:12}),F({book:2}),F({star:60}),F({bag:F({kris:2})}),F({hero:4,gems:10}),
    F({gold:5000}),F({gems:10}),F({ess:15}),F({bag:F({tHP:1})}),F({star:80}),F({book:3}),F({gems:30,item:5,bag:F({kris:4})}),
    F({gold:8000}),F({ess:18}),F({gems:15}),F({bag:F({tATK:1})}),F({star:100}),F({book:4}),F({hero:5,bag:F({kris:5})}),
    F({gold:12000}),F({ess:20}),F({gems:20}),F({bag:F({tDEF:1})}),F({star:120}),F({book:5}),F({bag:F({kris:6})}),F({gold:15000}),
    F({hero:6,gems:100,akern:1})]);
  const KEYS=F(['gems','gold','star','book','ess','bag','akern','item','hero']),BAGK=F(['kris','tHP','tATK','tDEF']);
  const MSN=F({7:'Heldenruf',14:'Schmiedegabe',21:'Sternenbund',30:'Krone des Zyklus'});
  const isMs=d=>CFG.ms.indexOf(d)>=0;
  /* Kalendertag 'JJJJ-M-T' (wie today()) → fortlaufende Tageszahl; Ungültiges = NaN. Rein rechnerisch (UTC), unabhängig von Sommerzeit. */
  function dayNum(s){if(typeof s!=='string')return NaN;const m=/^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);if(!m)return NaN;const y=+m[1],mo=+m[2],d=+m[3];
    if(mo<1||mo>12||d<1||d>31)return NaN;const t=Date.UTC(y,mo-1,d),c=new Date(t);if(c.getUTCMonth()!==mo-1)return NaN;return Math.round(t/864e5)}
  const okDay=v=>Number.isInteger(v)&&v>=0&&v<=CFG.days;
  /* Reparatur beim Laden (in place, ohne neue Felder): day 0–30, last gültig oder leer, Altlast lastRw (gespeichertes HTML) und Fremdes entfernen. */
  function fix(L){if(!L||typeof L!=='object'||Array.isArray(L))return L;
    const d=typeof L.day==='number'&&Number.isFinite(L.day)?Math.floor(L.day):0;L.day=d<0?0:d>CFG.days?CFG.days:d;
    if(typeof L.last!=='string'||(L.last!==''&&!Number.isFinite(dayNum(L.last))))L.last='';
    for(const k of Object.keys(L))if(k!=='day'&&k!=='last')delete L[k];return L}
  /* Abholtag mehr als CFG.ahead Tage in der Zukunft (Uhr einmal auf 2099, bearbeiteter oder importierter Spielstand): last auf heute setzen.
     day bleibt, heute ist danach nicht abholbar, ab morgen geht es weiter. Normale Uhr-Rücksprünge (bis ein Jahr) bleiben gesperrt. Verändert L, gibt true bei Änderung. */
  function heal(L,t){if(!L||typeof L!=='object')return false;const tn=dayNum(t),ln=dayNum(L.last);if(!Number.isFinite(tn)||!Number.isFinite(ln)||ln-tn<=CFG.ahead)return false;L.last=t;return true}
  /* Zustand für heute t: can = heute abholbar, next = Tag, der als Nächstes abgeholt wird, shown = abgeholte Felder auf dem Brett,
     back = Uhr steht vor der letzten Abholung (Rücksprung), done = Zyklus voll (30/30). */
  function state(L,t){const day=L&&okDay(L.day)?L.day:0,last=L&&typeof L.last==='string'?L.last:'',tn=dayNum(t),ln=dayNum(last);
    const can=Number.isFinite(tn)&&(!Number.isFinite(ln)||tn>ln),back=Number.isFinite(tn)&&Number.isFinite(ln)&&tn<ln;
    const next=day>=CFG.days?1:day+1,shown=can&&day>=CFG.days?0:day;
    return{day,can,back,next,shown,done:day>=CFG.days&&!can,ms:isMs(next),nextMs:CFG.ms.find(m=>m>=(can?next:shown+1))||CFG.ms[0]}}
  /* Abholen (verändert nichts): null, wenn heute nicht abholbar. */
  function claim(L,t){const s=state(L,t);if(!s.can)return null;return{day:s.next,last:t,reward:R[s.next-1],ms:isMs(s.next),cycleEnd:s.next===CFG.days,newCycle:s.next===1&&s.day>=CFG.days}}
  /* Kurzanzeige je Feld: [Art, Menge] und Volltext (ohne DOM) */
  const fmtK=v=>v>=1000?(v%1000?(v/1000).toFixed(1).replace('.',','):v/1000)+'k':String(v);
  const BAGN=F({kris:'Aetherkristall-Wesen',tHP:'Trank des Lebens',tATK:'Trank der Kraft',tDEF:'Trank des Schutzes'});
  function main(r){if(r.hero)return['hero',r.hero+'★'];if(r.item)return['item',r.item+'★'];if(r.akern)return['akern',String(r.akern)];if(r.gems)return['gems',String(r.gems)];
    if(r.gold)return['gold',fmtK(r.gold)];if(r.ess)return['ess',String(r.ess)];if(r.book)return['book',String(r.book)];if(r.star)return['star',String(r.star)];
    if(r.bag){for(const k of BAGK)if(r.bag[k])return['bag_'+k,String(r.bag[k])]}return['gems','0']}
  function text(r){const o=[];if(r.hero)o.push(`${r.hero}★-Held nach Zufall`);if(r.item)o.push(`Ausrüstung ${r.item}★`);if(r.gems)o.push(`${r.gems} Juwelen`);if(r.gold)o.push(`${r.gold} Gold`);
    if(r.ess)o.push(`${r.ess} Essenzen`);if(r.book)o.push(`${r.book} Kunstbücher`);if(r.star)o.push(`${r.star} Sternenstaub`);if(r.bag)for(const k of BAGK)if(r.bag[k])o.push(`${r.bag[k]}× ${BAGN[k]}`);
    if(r.akern)o.push(`${r.akern} Aufstiegskern${r.akern>1?'e':''}`);return o.join(' · ')}
  /* Selbstprüfung der Tabelle (muss leer sein) */
  function check(){const e=[];if(R.length!==CFG.days)e.push('Tage '+R.length);R.forEach((r,i)=>{for(const k in r)if(KEYS.indexOf(k)<0)e.push('Tag '+(i+1)+': '+k);
      if(r.bag)for(const k in r.bag)if(BAGK.indexOf(k)<0||!(r.bag[k]>0))e.push('Tag '+(i+1)+': bag '+k);if(r.hero&&!(r.hero>=1&&r.hero<=14))e.push('Tag '+(i+1)+': Heldenstufe');
      if(r.item&&!(r.item>=1&&r.item<=14))e.push('Tag '+(i+1)+': Ausrüstung')});
    for(const m of CFG.ms)if(!(R[m-1].hero||R[m-1].item))e.push('Meilenstein '+m+' ohne Held/Ausrüstung');
    R.forEach((r,i)=>{if((r.hero||r.item)&&!isMs(i+1))e.push('Tag '+(i+1)+': Held/Ausrüstung nur an Meilensteinen')});return e}
  return F({CFG,R,KEYS,BAGK,MSN,isMs,dayNum,fix,heal,state,claim,main,text,check})})();
