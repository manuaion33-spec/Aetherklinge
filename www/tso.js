/* Sonder-Monster im Endlosen Turm (Patch 4.33, CLAUDE.md §84)
   Daten und reine Regeln: kein DOM, kein Zeichnen, kein Speichern, kein Math.random, nur Date.now() über den Aufrufer (now wird übergeben).
   meta.js würfelt beim Start einer regulären Etage (roll), setzt das Monster in den Kampf und zahlt nach dem Sieg aus (award).
   game.js liest die Buffs beim Kampfstart (apply) und bei EP und Gold (boost). Gezeichnet wird in tsofx.js.
   Vier Typen: Goldenes EP-Monster (gold), Äther-Wächter (aether), Glimmer-Koloss (glimmer), Wut-Schreiter (wut).
   Stand in save.twr: sp = {t,since,n,k:{…}} (Würfe, Etagen seit dem letzten Sonder-Monster, Zähler) und buf = {typ:{p,u}} (Prozent, Ablaufzeit in ms seit 1970). */
const TSO=(()=>{
  const CFG=Object.freeze({
    chance:140,           /* von 1000: Sonder-Monster auf einer regulären Etage (keine Boss-/Wächter-/Checkpoint-Etage) */
    cooldown:3,           /* mindestens so viele Etagen-Starts nach dem letzten Sonder-Monster ohne neues */
    fromF:3,              /* erst ab dieser Etage */
    add:600000,           /* +10 Minuten je Sieg, auf die Restzeit gerechnet */
    cap:5940000           /* Deckel der Restzeit: 99 Minuten */
  });
  /* Staffelung des Prozentwerts nach Etage: [ab Etage, Prozent] */
  const EP=Object.freeze([[1,25],[20,50],[50,75],[100,100],[200,150],[300,200]]);
  const T=Object.freeze({
    gold:Object.freeze({k:'gold',n:'Goldenes EP-Monster',s:'Gold-Monster',kurz:'EP',w:40,col:'#ffd23d',l:'#fff1b0',sym:'star',hpK:1.0,atkK:1,unit:'EP',
      pct:EP,ms:600000,cap:5940000,txt:'erhaltene EP'}),
    aether:Object.freeze({k:'aether',n:'Äther-Wächter',s:'Äther-Wächter',kurz:'Leiste',w:25,col:'#9a7bff',l:'#d9ccff',sym:'rune',hpK:1.0,atkK:1,unit:'Kunstleiste',
      pct:Object.freeze([[1,15],[50,25],[150,35]]),ms:900000,cap:1800000,txt:'schnellerer Aufbau der Kunst-, Meister- und Ultra-Leisten'}),
    glimmer:Object.freeze({k:'glimmer',n:'Glimmer-Koloss',s:'Glimmer-Koloss',kurz:'Gold',w:20,col:'#3fe0a0',l:'#ffd27a',sym:'coin',hpK:1.5,atkK:.85,unit:'Gold',
      pct:Object.freeze([[1,25],[50,50],[150,75]]),ms:600000,cap:1800000,txt:'Gold-Beute',drop:60}),
    wut:Object.freeze({k:'wut',n:'Wut-Schreiter',s:'Wut-Schreiter',kurz:'ANG',w:15,col:'#ff5a3d',l:'#ffd27a',sym:'blade',hpK:1.0,atkK:1.25,unit:'Angriff',
      pct:Object.freeze([[1,10],[50,15],[150,25]]),ms:600000,cap:1800000,txt:'Angriff aller Helden'})});
  const KEYS=Object.freeze(['gold','aether','glimmer','wut']);
  const okN=(v,lo,hi)=>{v=Math.floor(+v);return Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):lo};
  const okF=F=>Math.max(1,Math.floor(+F)||1);
  /* Prozent eines Typs auf Etage F (Staffel; nie NaN) */
  function pctOf(k,F){const t=T[k];if(!t)return 0;F=okF(F);let p=t.pct[0][1];for(const r of t.pct)if(F>=r[0])p=r[1];return p}
  /* ---- Spielstand ---- */
  const fresh=()=>({sp:{t:0,since:99,n:0,k:{gold:0,aether:0,glimmer:0,wut:0}},buf:{}});
  /* Alte und fremde Stände reparieren; Ablaufzeiten über dem Deckel (Uhr verstellt) werden gekappt */
  function migrate(tw,now){if(!tw||typeof tw!=='object')return tw;now=+now||0;
    const s=tw.sp&&typeof tw.sp==='object'?tw.sp:{};const k=s.k&&typeof s.k==='object'?s.k:{};
    const o={t:okN(s.t,0,1e9),since:okN(s.since==null?99:s.since,0,1e9),n:okN(s.n,0,1e9),k:{}};
    for(const x of KEYS)o.k[x]=okN(k[x],0,1e9);tw.sp=o;
    const b=tw.buf&&typeof tw.buf==='object'?tw.buf:{},nb={};
    for(const x of KEYS){const e=b[x];if(!e||typeof e!=='object')continue;const p=okN(e.p,0,1000),u=Math.floor(+e.u);
      if(!(p>0)||!Number.isFinite(u))continue;const hi=now>0?now+T[x].cap:u;nb[x]={p,u:Math.min(u,hi)}}
    tw.buf=nb;return tw}
  /* ---- Buffs ---- */
  const left=(buf,k,now)=>{const e=buf&&buf[k];return e&&e.u>now?e.u-now:0};
  const pct=(buf,k,now)=>left(buf,k,now)>0?buf[k].p:0;
  const mul=(buf,k,now)=>1+pct(buf,k,now)/100;
  /* Sieg über ein Sonder-Monster: Restzeit + Zeitgewinn (Deckel), Prozent nie niedriger als der bisherige (solange aktiv) */
  function stack(buf,k,F,now){const t=T[k];if(!t)return null;const rest=left(buf,k,now),old=rest>0?buf[k].p:0,p=Math.max(old,pctOf(k,F));
    const u=now+Math.min(t.cap,rest+t.ms);buf[k]={p,u};return{k,p,u,added:Math.min(t.cap,rest+t.ms)-rest,rest:Math.min(t.cap,rest+t.ms),was:old,up:old>0&&p>old}}
  /* ---- Spawn ---- */
  /* Reguläre Etage ohne Boss, Wächter und Checkpoint, ab fromF, Abkühlzeit vorbei */
  const eligible=(sp,F,special)=>!special&&okF(F)>=CFG.fromF&&sp.since>=CFG.cooldown;
  function pick(rnd){let tot=0;for(const k of KEYS)tot+=T[k].w;let x=Math.floor(rnd()*tot);for(const k of KEYS){x-=T[k].w;if(x<0)return k}return KEYS[0]}
  /* Wurf beim Etagen-Start: zählt den Wurf und die Etagen seit dem letzten Fund; liefert Typ-Schlüssel oder null.
     rnd kommt vom Aufrufer (rng(seed)), der Zufallsstrom hängt nur von Etage und Wurfzähler ab. */
  const seedOf=(F,t)=>(Math.imul(okF(F),2246822519)^Math.imul((t|0)+1,3266489917))|0;
  function roll(sp,F,special,rnd){sp.t++;const can=eligible(sp,F,special);let r=null;
    if(can&&Math.floor(rnd()*1000)<CFG.chance){r=pick(rnd);sp.since=0;sp.n++}else sp.since=Math.min(1e9,sp.since+1);return r}
  /* Das Sonder-Monster im Kampf: Lebenspunkte und Angriff gegenüber einem Elitegegner */
  function shape(f,k){const t=T[k];if(!t)return;f.sp=k;f.name=t.s;f.mhp=Math.round(f.mhp*t.hpK);f.atk*=t.atkK}
  /* Auszahlung nach dem Sieg: Buff stapeln, Zähler erhöhen, ggf. Bonus-Gold (Glimmer-Koloss) */
  function award(tw,k,F,L,now){if(!T[k])return null;const s=tw.sp;s.k[k]=Math.min(1e9,(s.k[k]|0)+1);const st=stack(tw.buf,k,F,now),t=T[k];
    return{k,n:t.n,p:st.p,added:st.added,rest:st.rest,up:st.up,gold:t.drop?Math.min(500000,Math.round(t.drop*Math.max(1,+L||1))):0}}
  /* Kampfstart: Kunstleiste und Angriff aller Helden (einmal, nicht im Bildtakt) */
  function apply(heroes,buf,now){if(!buf)return;const g=mul(buf,'aether',now),a=mul(buf,'wut',now);if(g===1&&a===1)return;
    for(const u of heroes){if(g!==1)u.gm*=g;if(a!==1)u.atk*=a}}
  /* Belohnung: EP und Gold des Sieges (Rw) mit den aktiven Buffs */
  function boost(Rw,buf,now){if(!Rw||!buf)return;const e=pct(buf,'gold',now),g=pct(buf,'glimmer',now);
    if(e>0&&Rw.xp>0){const x=Math.round(Rw.xp*e/100);Rw.xp+=x;Rw.xpB=x}
    if(g>0&&Rw.gold>0){const x=Math.round(Rw.gold*g/100);Rw.gold+=x;Rw.goldB=x}}
  /* Anzeige: m:ss bzw. mm:ss (bis 99:59) */
  function fmtT(ms){const s=Math.max(0,Math.ceil((+ms||0)/1000)),m=Math.floor(s/60);return(m<10?'0':'')+m+':'+(s%60<10?'0':'')+(s%60)}
  /* Aktive Buffs für die Anzeige (neue Liste, nur beim Zeichnen von Menüs, nie im Bildtakt) */
  function active(buf,now){const L=[];for(const k of KEYS){const r=left(buf,k,now);if(r>0)L.push({k,p:buf[k].p,left:r,t:T[k]})}return L}
  return Object.freeze({CFG,EP,T,KEYS,pctOf,fresh,migrate,left,pct,mul,stack,eligible,pick,seedOf,roll,shape,award,apply,boost,fmtT,active})})();
