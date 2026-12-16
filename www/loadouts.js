/* Team- & Item-Loadouts (Patch 4.28, CLAUDE.md §78). Reine Logik ohne DOM, ohne Render-Aufrufe und ohne Zufall.
   Ein Loadout merkt sich das Team (Platz 1 = Anführer) und je Teamheld die zwei Ausrüstungsplätze samt Talisman.
   Gespeichert werden nur Zahlen (Helden-IDs und Item-/Talisman-Nummern), keine Werte: Relikte, Ausrüstung und Talismane
   sind gewöhnliche save.items/save.tals-Einträge und gelten damit automatisch. Fehlendes wird beim Laden übersprungen. */
const LOAD=(()=>{
  const SLOTS=8,TEAM_MAX=5,NAME_MAX=14;
  const int=v=>Number.isInteger(v)&&v>=0;
  /* Ausrüstung je Held: Platz für Platz eine Item-Nummer oder null. Gespeichert wird knapp (mindestens zwei Einträge wie bisher,
     leere Plätze am Ende entfallen), gelesen werden bis zu GEAR.SLOTN Plätze: alte Einträge mit zwei Plätzen bleiben gültig. */
  const slotsOf=v=>{const a=[];for(let i=0;i<GEAR.SLOTN;i++)a.push(Array.isArray(v)&&int(v[i])&&a.indexOf(v[i])<0?v[i]:null);
    if(a.every(x=>x==null))return null;let n=a.length;while(n>GEAR.BASE&&a[n-1]==null)n--;return a.slice(0,n)};
  const cleanMap=(m,pair)=>{const o={};if(m&&typeof m==='object')for(const k of Object.keys(m)){const id=+k;if(!int(id))continue;const v=m[k];
    if(pair){const a=slotsOf(v);if(a)o[id]=a}else if(int(v))o[id]=v}return o};
  /* Ein gespeicherter Eintrag, bereinigt (null = ungültig). */
  /* Name bereinigen: Steuerzeichen und spitze Klammern raus, Leerraum zusammenfassen, auf NAME_MAX kürzen. Leer = Standardname. */
  const name=v=>String(v==null?'':v).replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,NAME_MAX).trim();
  const label=(e,i)=>(e&&e.n)||'Loadout '+(i+1);
  function clean(e){if(!e||typeof e!=='object'||!Array.isArray(e.team))return null;
    const team=[...new Set(e.team.filter(int))].slice(0,TEAM_MAX);if(!team.length)return null;
    return{n:name(e.n),team,eq:cleanMap(e.eq,1),tal:cleanMap(e.tal,0)}}
  /* Beim Laden des Spielstands: save.loads auf genau SLOTS Plätze (leer = null). Alte Spielstände ohne Feld bekommen leere Plätze. */
  function fix(sv){const a=Array.isArray(sv.loads)?sv.loads:[];sv.loads=Array.from({length:SLOTS},(_,i)=>clean(a[i]));return sv.loads}
  /* Aktuellen Stand als Eintrag festhalten. */
  function snapshot(sv,name){const team=sv.team.slice(0,TEAM_MAX),eq={},tal={};
    for(const id of team){const o=sv.owned[id];if(!o)continue;const a=slotsOf(o.eq);if(a)eq[id]=a;if(o.tal!=null)tal[id]=o.tal}
    return clean({n:name,team,eq,tal})}
  const has=(list,u)=>list.some(x=>x.u===u);
  const ownerOf=(sv,u,key)=>{for(const id in sv.owned){const o=sv.owned[id];if(key==='eq'?(o.eq&&o.eq.indexOf(u)>=0):o.tal===u)return +id}return null};
  /* Was würde das Laden bewirken? Verändert nichts. */
  function plan(sv,e){e=clean(e);if(!e)return null;
    const team=e.team.filter(id=>sv.owned[id]),lostHeroes=e.team.filter(id=>!sv.owned[id]);
    const eq=[],tal=[];let lostItems=0,lostTals=0;const used=new Set();
    for(const id of team){const p=e.eq[id];if(p)for(let s=0;s<p.length;s++){const u=p[s];if(u==null)continue;const it=sv.items.find(x=>x.u===u);if(it&&GEAR.fits(s,it)&&!used.has(u)){used.add(u);eq.push({id,s,u})}else lostItems++}
      const t=e.tal[id];if(t!=null){if(has(sv.tals||[],t)&&!used.has('t'+t)){used.add('t'+t);tal.push({id,u:t})}else lostTals++}}
    return{team,lostHeroes,eq,tal,lostItems,lostTals,leaderLost:e.team[0]!==team[0],moved:eq.filter(x=>{const o=ownerOf(sv,x.u,'eq');return o!=null&&o!==x.id}).length}}
  /* Laden: setzt Team und Ausrüstung. Gibt einen Bericht zurück; ohne einen einzigen vorhandenen Helden passiert nichts. */
  function apply(sv,e){const p=plan(sv,e);if(!p||!p.team.length)return{ok:false,lostHeroes:p?p.lostHeroes.length:0};
    sv.team=p.team.slice();
    for(const x of p.eq){const o=ownerOf(sv,x.u,'eq');if(o!=null){const a=sv.owned[o].eq;a[a.indexOf(x.u)]=null}
      const h=sv.owned[x.id];if(!Array.isArray(h.eq)||h.eq.length<GEAR.SLOTN)h.eq=GEAR.fixEq(h.eq);h.eq[x.s]=x.u}
    for(const x of p.tal){const o=ownerOf(sv,x.u,'tal');if(o!=null)sv.owned[o].tal=null;sv.owned[x.id].tal=x.u}
    return{ok:true,heroes:p.team.length,lostHeroes:p.lostHeroes.length,lostItems:p.lostItems,lostTals:p.lostTals,leaderLost:p.leaderLost,moved:p.moved}}
  const put=(sv,i,e)=>{if(!(i>=0&&i<SLOTS))return false;fix(sv)[i]=clean(e);return sv.loads[i]!=null};
  /* Umbenennen: nur belegte Plätze; leere Eingabe fällt auf den Standardnamen zurück. */
  const rename=(sv,i,v)=>{if(!(i>=0&&i<SLOTS)||!fix(sv)[i])return false;sv.loads[i].n=name(v);return true};
  const del=(sv,i)=>{if(!(i>=0&&i<SLOTS))return false;fix(sv)[i]=null;return true};
  /* Kurztext zum Bericht nach dem Laden. */
  function report(r){if(!r.ok)return'Keiner der gespeicherten Helden ist noch da. Das Team bleibt unverändert.';
    const t=[`${r.heroes} ${r.heroes===1?'Held':'Helden'} im Team.`];
    if(r.lostHeroes)t.push(`${r.lostHeroes} gespeicherte${r.lostHeroes===1?'r Held fehlt':' Helden fehlen'} und wurde${r.lostHeroes===1?'':'n'} übersprungen.`);
    if(r.leaderLost)t.push('Der gespeicherte Anführer fehlt, Platz 1 übernimmt.');
    if(r.lostItems)t.push(`${r.lostItems} Ausrüstung${r.lostItems===1?'':'en'} nicht mehr vorhanden, der Platz bleibt wie er war.`);
    if(r.lostTals)t.push(`${r.lostTals} Talisman${r.lostTals===1?'':'e'} nicht mehr vorhanden.`);
    if(r.moved)t.push(`${r.moved} Ausrüstung${r.moved===1?'':'en'} von anderen Helden übernommen.`);
    return t.join(' ')}
  return Object.freeze({SLOTS,TEAM_MAX,NAME_MAX,name,label,clean,fix,snapshot,plan,apply,put,rename,del,report})
})();
