/* Legenden-Netz und Seelenband (Patch 4.62, CLAUDE.md §113).
   Element-Resonanz (2/3/5 im 5er-Team, Familien von Elementen) und Seelenbänder (Paar-Bund, Rollen-Kombos, Lore-Anker)
   mit Stufen nach der niedrigsten beteiligten Entwicklungsstufe: Funke ab 5★, Einklang ab 10★, Meisterbund ab 14★.
   Reine Daten und Rechnung: kein DOM, kein Spielstand, kein Zufall, keine Uhr, kein Zwischenspeicher.
   Eingabe ist das Team als Liste {id,el,role,heal,r,p} (r = wirksame Stufe, p = Partner-id des Seelenbunds oder -1);
   game.js rechnet daraus einmal beim Kampfstart die Werte (makeHeroes), die Anzeige liest dieselbe Rechnung. */
const BONDS=(()=>{
  const fz=Object.freeze;
  /* Werte: Prozent (atk, hp, def, gm = Kunstleiste, dr = Schadensreduktion), Prozentpunkte (crit), Startleiste (g). */
  const STATS=fz(['atk','hp','def','crit','gm','dr','g']);
  const STATN=fz({atk:'Angriff',hp:'Leben',def:'Verteidigung',crit:'Krit',gm:'Kunstleiste',dr:'Schaden erlitten',g:'Startleiste'});
  /* Obergrenzen je Held für die Summe aus Resonanz und allen Bändern. drFloor: erlittener Schaden fällt durch alle
     Schutzwirkungen zusammen (Band, Resonanz, Schild, Abwehr, Mauer, Talisman, Zähigkeit, Zustände) nie unter 25 % (game.js: strike). */
  const CAP=fz({atk:40,hp:40,def:40,crit:12,gm:30,dr:20,g:30});
  const CFG=fz({team:5,drFloor:.25,tripAt:.5,gaugeMax:100});
  /* Stufen des Seelenbands: Index 0 = unter 5★ (nur der alte Paar-Bund wirkt), 1 Funke 5★, 2 Einklang 10★, 3 Meisterbund 14★, 4 Hochbund 17★, 5 Ätherbund (Vollendung) 20★.
     Ab Meisterbund gibt es den Synergie-Auslöser einmal je Kampf; heal/gauge = Heilung in Prozent der Max-HP und Leiste je Stufe.
     Höhere Stufen bleiben unter denselben Deckeln (CAP, drFloor); Angriffstempo gibt kein Band. */
  const TIERS=fz([fz({n:'Grundbund',r:0,ic:'○',c:'#b9a7d6',heal:0,gauge:0}),fz({n:'Funke',r:5,ic:'✧',c:'#ffd36a',heal:0,gauge:0}),fz({n:'Einklang',r:10,ic:'✦',c:'#8fe0ff',heal:0,gauge:0}),
    fz({n:'Meisterbund',r:14,ic:'❖',c:'#ff8fd0',heal:12,gauge:20}),fz({n:'Hochbund',r:17,ic:'✶',c:'#ffb36a',heal:15,gauge:25}),fz({n:'Ätherbund',r:20,ic:'✺',c:'#d6a8ff',heal:18,gauge:30,alt:'Vollendung'})]);
  const TRIP=3,NT=TIERS.length;
  const tierOf=r=>{let t=0;for(let i=1;i<NT;i++)if(r>=TIERS[i].r)t=i;return t};

  /* Element-Familien: alle 11 Elemente gehören zu genau einer. Schwellen 2/3/5 (Index 0/1/2), es gilt die höchste erreichte. */
  const RES_AT=fz([2,3,5]);
  const FAM=fz([
    fz({k:'licht',n:'Licht',els:fz(['licht']),c:'#ffe9a0',v:fz({hp:fz([4,8,12]),g:fz([0,0,20])})}),
    fz({k:'schatten',n:'Schatten',els:fz(['schatten']),c:'#b48cff',v:fz({crit:fz([3,6,10])})}),
    fz({k:'feuer',n:'Feuer',els:fz(['glut']),c:'#ff7a3a',v:fz({atk:fz([5,10,18])})}),
    fz({k:'wasser',n:'Wasser/Eis',els:fz(['flut','frost']),c:'#6fc4ff',v:fz({hp:fz([6,12,20])})}),
    fz({k:'natur',n:'Erde/Natur',els:fz(['erde','hain','seuche']),c:'#9bd36a',v:fz({def:fz([8,15,25]),dr:fz([0,0,8])})}),
    fz({k:'wind',n:'Wind/Blitz',els:fz(['sturm']),c:'#c8f0ff',v:fz({gm:fz([6,12,20])})}),
    fz({k:'arkan',n:'Äther/Zeit',els:fz(['aether','zeit']),c:'#d6a8ff',v:fz({gm:fz([4,8,14]),atk:fz([0,0,8])})})]);
  const FAMOF=fz(FAM.reduce((o,f,i)=>{for(const e of f.els)o[e]=i;return o},Object.create(null)));

  /* Seelenbänder. v[stat] = Werte für [Grundbund, Funke, Einklang, Meisterbund, Hochbund, Ätherbund]; to: 'mem' (nur die Beteiligten) oder 'team'.
     Paar-Bund = der bisherige Seelenbund (bondOf): unter 5★ unverändert +15 % Angriff und Leben.
     Rollen-Kombos und Lore-Anker wirken erst ab Funke (5★). Einklang gibt den Beteiligten Startleiste,
     ab Meisterbund einmal je Kampf den Synergie-Auslöser (tripAt: erster Beteiligter unter 50 % Leben → alle Beteiligten heilen und laden, Menge nach TIERS). */
  const ROLE=fz({tank:'Tank',atk:'Krieger',bal:'Schütze',mag:'Magier',spd:'Assassine',hex:'Hexenmeister',alc:'Alchemist',flu:'Fluchweber',ber:'Berserker',aby:'Abyss-Magier'});
  const G=fz([0,0,10,15,18,20]);   /* Startleiste der Beteiligten ab Einklang */
  const BANDS=fz([
    fz({k:'pair',kind:'pair',n:'Seelenbund',d:'Bund-Partner im selben Team',to:'mem',v:fz({atk:fz([15,15,18,22,25,28]),hp:fz([15,15,18,22,25,28]),g:G})}),
    fz({k:'klinge',kind:'role',n:'Klingenpakt',d:'Assassine + Krieger',slots:fz([fz({role:fz(['spd'])}),fz({role:fz(['atk'])})]),to:'mem',v:fz({crit:fz([0,3,4,6,7,8]),atk:fz([0,4,6,8,10,12]),g:G})}),
    fz({k:'bollwerk',kind:'role',n:'Bollwerk',d:'Tank + Heiler',slots:fz([fz({role:fz(['tank'])}),fz({heal:1})]),to:'team',v:fz({dr:fz([0,4,6,8,9,10]),g:G})}),
    fz({k:'sternbogen',kind:'role',n:'Sternenbogen',d:'Magier + Schütze',slots:fz([fz({role:fz(['mag'])}),fz({role:fz(['bal'])})]),to:'mem',v:fz({atk:fz([0,5,8,12,14,16]),g:G})}),
    fz({k:'fessel',kind:'role',n:'Fessel & Klinge',d:'Kontrolle (Fluchweber, Hexenmeister, Abyss) + Schaden (Krieger, Berserker, Assassine)',slots:fz([fz({role:fz(['flu','hex','aby'])}),fz({role:fz(['atk','ber','spd'])})]),to:'mem',v:fz({gm:fz([0,5,8,12,14,16]),g:G})}),
    fz({k:'trias',kind:'role',n:'Wächter-Trias',d:'Tank + Alchemist + Fluchweber',slots:fz([fz({role:fz(['tank'])}),fz({role:fz(['alc'])}),fz({role:fz(['flu'])})]),to:'team',v:fz({def:fz([0,8,12,16,18,20]),g:G})}),
    fz({k:'nacht',kind:'lore',n:'Schattenzwillinge',d:'Nachtklinge Jin + Nyx',slots:fz([fz({id:46}),fz({id:16})]),to:'mem',v:fz({atk:fz([0,6,9,12,14,16]),crit:fz([0,4,6,8,9,10]),g:G})}),
    fz({k:'eispakt',kind:'lore',n:'Eisritter-Pakt',d:'Nachtklinge Jin + Frost oder Kontrolle (Fluchweber)',slots:fz([fz({id:46}),fz({el:fz(['frost']),role:fz(['flu'])})]),to:'mem',v:fz({def:fz([0,6,9,12,14,16]),gm:fz([0,6,9,12,14,16]),g:G})})]);

  const isN=x=>typeof x==='number'&&x===x;
  /* Passt ein Held auf einen Platz? Bei mehreren Bedingungen genügt eine (Element ODER Rolle); id muss genau passen. */
  function fits(s,u){if(s.id!=null)return u.id===s.id;if(s.heal)return!!u.heal;
    return(!!s.role&&s.role.indexOf(u.role)>=0)||(!!s.el&&s.el.indexOf(u.el)>=0)}
  /* Team säubern: höchstens 5, nur gültige Einträge, keine doppelten ids */
  function clean(list){const out=[],seen=Object.create(null);for(const u of Array.isArray(list)?list:[]){if(out.length>=CFG.team)break;
    if(!u||!isN(u.id)||seen[u.id])continue;seen[u.id]=1;out.push({id:u.id,el:String(u.el||''),role:String(u.role||''),heal:!!u.heal,r:isN(u.r)?Math.max(0,u.r):0,p:isN(u.p)?u.p:-1})}return out}
  /* Element-Resonanz: Anzahl je Familie, erreichte Schwelle (Index 0–2, -1 = keine) */
  function resonance(team){const n=FAM.map(()=>0);for(const u of team){const f=FAMOF[u.el];if(f!=null)n[f]++}
    return FAM.map((f,i)=>{let t=-1;for(let j=0;j<RES_AT.length;j++)if(n[i]>=RES_AT[j])t=j;return{k:f.k,n:f.n,c:f.c,cnt:n[i],t,i}})}
  /* Beteiligte eines Bands wählen: je Platz der stärkste passende Held, der noch nicht gewählt ist (Plätze in Reihenfolge). */
  function pick(b,team){const mem=[];for(const s of b.slots){let best=null;for(const u of team)if(mem.indexOf(u)<0&&fits(s,u)&&(!best||u.r>best.r))best=u;if(!best)return null;mem.push(best)}return mem}
  function bands(team){const out=[];
    for(const b of BANDS){if(b.kind==='pair'){const done=Object.create(null);for(const u of team){if(u.p<0||done[u.id])continue;const v=team.find(x=>x.id===u.p);if(!v)continue;done[u.id]=done[v.id]=1;
          const t=tierOf(Math.min(u.r,v.r));out.push({k:b.k,n:b.n,d:b.d,to:b.to,tier:t,mem:[u.id,v.id]})}continue}
      const mem=pick(b,team);if(!mem)continue;const t=tierOf(Math.min(...mem.map(u=>u.r)));if(t<1)continue;
      out.push({k:b.k,n:b.n,d:b.d,to:b.to,tier:t,mem:mem.map(u=>u.id)})}return out}
  const BYK=fz(BANDS.reduce((o,b)=>(o[b.k]=b,o),Object.create(null)));
  /* Gesamtplan: Resonanz, Bänder, Werte je Held (gedeckelt), Auslöser (Meisterbund). */
  function plan(list){const team=clean(list),res=resonance(team),bs=bands(team),unit=Object.create(null);
    for(const u of team){const s={};for(const k of STATS)s[k]=0;unit[u.id]=s}
    for(const r of res)if(r.t>=0){const v=FAM[r.i].v;for(const u of team)if(FAMOF[u.el]===r.i)for(const k in v)unit[u.id][k]+=v[k][r.t]}
    for(const b of bs){const v=BYK[b.k].v,ids=b.to==='team'?team.map(u=>u.id):b.mem;for(const id of ids)for(const k in v)unit[id][k]+=v[k][b.tier]}
    for(const id in unit){const s=unit[id];for(const k of STATS)s[k]=Math.max(0,Math.min(CAP[k],s[k]))}
    const trips=bs.filter(b=>b.tier>=TRIP).sort((a,b)=>b.tier-a.tier).map(b=>({k:b.k,n:b.n,tier:b.tier,mem:b.mem,heal:TIERS[b.tier].heal,gauge:TIERS[b.tier].gauge}));
    return{team:team.map(u=>u.id),res,bands:bs,unit,trips}}
  /* Kurz-Anzeige: aktive Resonanzen (stärkste zuerst) und Bänder */
  function badges(P){return{res:P.res.filter(r=>r.t>=0).sort((a,b)=>b.cnt-a.cnt||a.i-b.i).map(r=>({n:r.n,c:r.c,cnt:r.cnt,txt:r.cnt+'/'+CFG.team+' '+r.n})),
    bands:P.bands.length,top:P.bands.reduce((m,b)=>Math.max(m,b.tier),-1)}}
  /* Texte zu Werten */
  function fmtV(k,x){return k==='dr'?'−'+x+' %':k==='g'?'+'+x:k==='crit'?'+'+x+' Pkt.':'+'+x+' %'}
  function effTxt(v,t){const p=[];for(const k of STATS)if(v[k]&&v[k][t])p.push(STATN[k]+' '+fmtV(k,v[k][t]));return p.join(', ')}
  function resTxt(i,t){return effTxt(FAM[i].v,t)}
  function bandTxt(k,t){return effTxt(BYK[k].v,t)+(t>=TRIP?` · 1× je Kampf: Heilung ${TIERS[t].heal} %, Leiste +${TIERS[t].gauge}`:'')}
  /* Prüfung der Tabellen (muss leer sein) */
  function check(){const e=[],seen=Object.create(null);
    for(const f of FAM){for(const el of f.els){if(seen[el])e.push('Element doppelt: '+el);seen[el]=1}
      for(const k in f.v){if(STATS.indexOf(k)<0)e.push('Wert unbekannt: '+f.k+'.'+k);const a=f.v[k];if(a.length!==3)e.push('Resonanz braucht 3 Werte: '+f.k+'.'+k);
        for(let i=1;i<a.length;i++)if(a[i]<a[i-1])e.push('Resonanz fällt: '+f.k+'.'+k);if(a[2]>CAP[k])e.push('über Deckel: '+f.k+'.'+k)}}
    const ks=Object.create(null);for(const b of BANDS){if(ks[b.k])e.push('Band doppelt: '+b.k);ks[b.k]=1;if(b.to!=='mem'&&b.to!=='team')e.push('Ziel: '+b.k);
      if(b.kind!=='pair'&&(!b.slots||b.slots.length<2))e.push('Band braucht 2+ Plätze: '+b.k);
      for(const k in b.v){if(STATS.indexOf(k)<0)e.push('Wert unbekannt: '+b.k+'.'+k);const a=b.v[k];if(a.length!==NT)e.push('Band braucht '+NT+' Werte: '+b.k+'.'+k);
        for(let i=1;i<a.length;i++)if(a[i]<a[i-1])e.push('Band fällt: '+b.k+'.'+k);if(b.kind!=='pair'&&a[0]!==0)e.push('unter 5★ aktiv: '+b.k+'.'+k);if(a[NT-1]>CAP[k])e.push('über Deckel: '+b.k+'.'+k);if(k==='aspd')e.push('Angriffstempo im Band: '+b.k)}}
    for(let i=1;i<NT;i++){if(TIERS[i].r<=TIERS[i-1].r)e.push('Stufen steigen nicht: '+i);if(i>TRIP&&(TIERS[i].heal<TIERS[i-1].heal||TIERS[i].gauge<TIERS[i-1].gauge))e.push('Auslöser fällt: '+i)}
    if(TIERS[NT-1].heal>25||TIERS[NT-1].gauge>CFG.gaugeMax)e.push('Auslöser zu groß')
    for(const k of STATS)if(!isN(CAP[k])||CAP[k]<=0)e.push('Deckel fehlt: '+k);if(!(CFG.drFloor>0&&CFG.drFloor<1))e.push('drFloor');return e}
  return fz({STATS,STATN,CAP,CFG,TIERS,TRIP,tierOf,RES_AT,FAM,FAMOF,ROLE,BANDS,fits,clean,resonance,bands,plan,badges,fmtV,effTxt,resTxt,bandTxt,check})})();
