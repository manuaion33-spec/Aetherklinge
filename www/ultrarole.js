/* Klassen-Ultra (Block 3, §122): je Rolle eine eigene Ultra-Handschrift, die nach Treffern und Heilung der Ultra läuft.
   Reine Daten + Regeln: kein DOM, kein Zeichnen, kein Spielstand, kein Zufall, keine Uhr, kein Zwischenspeicher außer der eingefrorenen Plan-Tabelle.
   Ausgeführt wird in game.js (doUlt) mit den vorhandenen Bausteinen (runStep: dmg, status, curse, pop, fx, gauge). Alle Zahlen stehen hier.
   Stufe der Handschrift nach Entwicklungsstufe: I 6–9★, II 10–13★, III 14–16★, IV 17–19★, V 20★ (die Ultra gibt es ab 6★).
   Balance: alles rechnet relativ (Anteil der Ultra-Kraft p über strike(), Zustände, Leiste, Schutz in Prozent), nie feste Zahlen oder Anteile
   an Gegner-HP. Dadurch bleibt das Verhältnis auf Story Lv 1.600, Tages-Dungeons Lv 3.000/4.500/5.500 und Turm 6000+ gleich. */
const ULTR=(()=>{
  const CFG=Object.freeze({
    from:6,                                         /* ab dieser Entwicklungsstufe gibt es die Ultra (bestMode in game.js) */
    tierAt:Object.freeze([6,10,14,17,20]),          /* Beginn der Stufen I–V */
    dmgOne:1.2,                                     /* Deckel: Zusatzschaden der Handschrift auf EIN Ziel, als Vielfaches der Ultra-Kraft (Summe k × Treffer) */
    dmgAll:.5,                                      /* Deckel: Zusatzschaden je Ziel bei Flächen-Bausteinen */
    gaugeMax:30,                                    /* Deckel: Kunstladung aus der Handschrift */
    durMax:3,                                       /* Deckel: Runden für Zustände und Wirkungen */
    fxMax:Object.freeze({atk:16,dmg:30,taken:-15})  /* Deckel der Wirkungen in % (taken: höchstens −15 % erlittener Schaden) */
  });
  const T=(a,i)=>a[i];   /* Wert der Stufe i (0–4) */
  /* Je Rolle: Name, Farbe, Kurzbeschreibung, Bausteine je Stufe (mk(i) liefert die Bausteine der Stufe i). Nur vorhandene Bausteine und Ziele. */
  const DEF={
    tank:{n:'Bollwerk-Schwur',c:'#8fd8ff',d:'weniger Schaden für das Team, Schildstatus für den schwächsten Verbündeten',
      mk:i=>[{op:'status',k:'shld',n:T([2,2,2,2,3],i),to:'allyLow'},
             {op:'fx',stat:'taken',v:T([-8,-9,-11,-13,-15],i),n:2,to:'team',stack:{mode:'replace'},id:'ultr|tank'}]},
    atk:{n:'Klingenbruch',c:'#ff9a5a',d:'bricht die Rüstung aller Gegner, stärkt den Angriff des Teams',
      mk:i=>[{op:'status',k:'brk',n:T([2,2,3,3,3],i),to:'foeAll'},
             {op:'fx',stat:'atk',v:T([8,10,12,14,16],i),n:2,to:'team',stack:{mode:'refresh',max:1},id:'ultr|atk'}]},
    bal:{n:'Sternenhagel',c:'#9fe870',d:'Pfeilhagel auf den stärksten Gegner, markiert ihn mit Aetherbruch',
      mk:i=>[{op:'dmg',k:T([.22,.26,.3,.34,.38],i),to:'foeHigh',hits:{base:3,perEr:0},gap:90,shake:4},
             {op:'status',k:'aeth',n:2,to:'foeHigh'}]},
    mag:{n:'Arkane Nachwelle',c:'#c79bff',d:'zweite Welle auf alle Gegner mit dem Elementstatus',
      mk:i=>[{op:'dmg',k:T([.2,.24,.28,.32,.36],i),to:'foeAll',gap:60,shake:6},
             {op:'status',k:'@el',n:2,to:'foeAll'}]},
    spd:{n:'Schattenexekution',c:'#9ff6ff',d:'Todesstoß auf den schwächsten Gegner, danach Kunstladung',
      mk:i=>[{op:'dmg',k:T([.6,.7,.8,.9,1],i),to:'foeLow',shake:8},
             {op:'gauge',v:T([10,14,18,22,26],i),to:'self'}]},
    hex:{n:'Seelenbann',c:'#b48cff',d:'Fluch-Stapel auf alle Gegner (verstärkt Gift, Brand und Seuche)',
      mk:i=>[{op:'curse',n:T([1,1,2,2,2],i),to:'foeAll'}]},
    alc:{n:'Großmixtur',c:'#7dffb0',d:'Giftnebel auf alle Gegner, Kunstladung für das Team',
      mk:i=>[{op:'status',k:'gift',n:T([2,2,2,3,3],i),to:'foeAll'},
             {op:'gauge',v:T([6,8,10,12,14],i),to:'team'}]},
    flu:{n:'Puppentanz',c:'#d89bff',d:'verflucht alle Gegner, die Puppe schützt den schwächsten Verbündeten',
      mk:i=>[{op:'status',k:'fluch',n:T([2,2,2,2,3],i),to:'foeAll'},
             {op:'status',k:'kont',n:T([2,2,3,3,3],i),to:'allyLow'}]},
    ber:{n:'Blutrausch',c:'#ff5a5a',d:'alle Gegner bluten, der Berserker macht mehr Schaden',
      mk:i=>[{op:'status',k:'blut',n:T([2,2,3,3,3],i),to:'foeAll'},
             {op:'fx',stat:'dmg',v:T([10,15,20,25,30],i),n:2,to:'self',stack:{mode:'refresh',max:1},id:'ultr|ber'}]},
    aby:{n:'Leerenriss',c:'#7f6bff',d:'reißt alle Raumrisse auf (Leerensog), legt neue Risse',
      mk:i=>[{op:'pop',st:'riss',k:T([.3,.34,.38,.42,.46],i),to:'foeAll',then:{k:'sog',n:2},gap:70},
             {op:'status',k:'riss',n:2,to:'foeAll'}]}
  };
  const ROLES=Object.freeze(Object.keys(DEF));
  const fz=s=>{for(const k in s)if(s[k]&&typeof s[k]==='object')Object.freeze(s[k]);return Object.freeze(s)};
  /* Plan-Tabelle: ROLES × 5 Stufen, einmal beim Laden gebaut und eingefroren. Im Kampf nur Nachschlagen. */
  const PLAN=Object.create(null);
  for(const r of ROLES){const D=DEF[r];PLAN[r]=Object.freeze([0,1,2,3,4].map(i=>Object.freeze({role:r,n:D.n,c:D.c,d:D.d,tier:i+1,steps:Object.freeze(D.mk(i).map(fz))})))}
  Object.freeze(PLAN);
  const NONE=Object.freeze([]);
  /* Stufe 0 (keine Ultra) bis 5 aus der Entwicklungsstufe */
  function tier(er){er=+er||0;let t=0;for(let i=0;i<CFG.tierAt.length;i++)if(er>=CFG.tierAt[i])t=i+1;return t}
  /* Eigene Ultra-Erweiterung des Helden (spec.ult.extra, heute nur Nachtklinge Jin, §110) hat Vorrang: dann keine Klassen-Ultra. */
  const own=h=>typeof ABIL!=='undefined'&&ABIL.ultExtra&&ABIL.ultExtra(h).length>0;
  /* Plan für einen Helden, eine Form oder eine Kampf-Einheit (role, er; er kann als zweiter Wert übergeben werden, z. B. effR auf der Heldenseite); null ohne Ultra oder ohne passende Rolle */
  function of(h,er){if(!h)return null;const P=PLAN[h.role],t=tier(er==null?h.er:er);if(!P||!t||own(h))return null;return P[t-1]}
  const steps=(h,er)=>{const p=of(h,er);return p?p.steps:NONE};
  const label=(h,er)=>{const p=of(h,er);return p?p.n+' '+['I','II','III','IV','V'][p.tier-1]:''};
  /* Selbstprüfung: jede Rolle, Stufen nicht fallend, alle Deckel. Leere Liste = in Ordnung. */
  function check(roles){const bad=[];const need=roles||ROLES;
    for(const r of need)if(!PLAN[r])bad.push('Rolle ohne Klassen-Ultra: '+r);
    for(const r of ROLES){const P=PLAN[r];
      for(let i=0;i<5;i++){let one=0;for(const s of P[i].steps){
          if(s.op==='dmg'){const n=s.hits?s.hits.base:1;if(s.to==='foeAll'){if(s.k>CFG.dmgAll)bad.push(r+' Stufe '+(i+1)+': Flächenschaden über dem Deckel')}else one+=s.k*n}
          if(s.op==='pop'&&s.k>CFG.dmgAll)bad.push(r+' Stufe '+(i+1)+': Aufreißen über dem Deckel');
          if(s.op==='gauge'&&s.v>CFG.gaugeMax)bad.push(r+' Stufe '+(i+1)+': Leiste über dem Deckel');
          if((s.op==='status'||s.op==='fx')&&s.n>CFG.durMax)bad.push(r+' Stufe '+(i+1)+': Dauer über dem Deckel');
          if(s.op==='fx'){const m=CFG.fxMax[s.stat];if(m==null||(m<0?s.v<m:s.v>m))bad.push(r+' Stufe '+(i+1)+': Wirkung '+s.stat+' über dem Deckel')}}
        if(one>CFG.dmgOne+1e-9)bad.push(r+' Stufe '+(i+1)+': Einzelschaden über dem Deckel');
        if(i>0){const a=P[i-1].steps,b=P[i].steps;if(a.length!==b.length)bad.push(r+': Stufen mit verschieden vielen Bausteinen');
          else for(let j=0;j<a.length;j++){const x=a[j],y=b[j];for(const k of['k','n','v'])if(typeof x[k]==='number'&&Math.abs(y[k])<Math.abs(x[k]))bad.push(r+' Stufe '+(i+1)+': '+k+' fällt')}}}}
    return bad}
  return Object.freeze({CFG,ROLES,PLAN,tier,of,steps,label,check})})();
if(typeof module!=='undefined')module.exports=ULTR;
