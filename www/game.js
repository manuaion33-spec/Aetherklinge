/* Aetherklingen – Spiellogik: Kern, Team, Beschwörung, Kampf */
const $=id=>document.getElementById(id);
const app=$('app');
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));

/* Spielstand */
const SKEY='aetherklingen-v2';
/* ab 0.22: je ein Held aus fünf Rollen (Tank, Krieger, Schütze, Magier, Rolle hex), Start auf Stufe RST_START */
const RST_START=3;
/* Heiler = Held mit Heilkunst (art.t 'heal'). Seit Patch 4.7 ist das nicht mehr eine Rolle (die Gruppe 6 wirkt Flüche), sondern eine Fähigkeit: nur Maris. Sie ersetzt den früheren Heiler auf dem Starthelden-Platz 5. */
const isHealer=h=>!!(h&&h.art&&h.art.t==='heal');
/* Resonanz und Seelenband (bonds.js, §113): Team als reine Eingabe, Werte einmal je Kampf, Auslöser ab Meisterbund einmal je Kampf und Band (geprüft in enemyTurn über bandFlush) */
function bondPlan(ids){return BONDS.plan((ids||[]).map(id=>HEROES[id]).filter(Boolean).map(h=>{const b=bondOf(h);return{id:h.id,el:h.el,role:h.role,heal:isHealer(h),r:save.owned[h.id]?effR(h):h.r,p:b?b.p:-1}}))}
let BTP=null,BTU=null;
function bondApply(u,P){const s=P.unit[u.id];u.bdr=0;u.bt=null;u.btg=0;if(!s)return;if(s.atk)u.atk*=1+s.atk/100;if(s.hp)u.mhp=Math.round(u.mhp*(1+s.hp/100));if(s.def)u.def*=1+s.def/100;if(s.crit)u.crit+=s.crit/100;if(s.gm)u.gm+=s.gm/100;if(s.dr)u.bdr=s.dr/100;if(s.g)u.gauge=Math.max(u.gauge,s.g);
  if(P.bands.some(b=>b.mem.indexOf(u.id)>=0))u.bond=1;const t=[];P.trips.forEach((T,i)=>{if(T.mem.indexOf(u.id)>=0)t.push(i)});if(t.length)u.bt=t}
function bandTrip(h){if(!BTP||!BTU||h.dead||h.hp>=h.mhp*BONDS.CFG.tripAt)return;const C=BONDS.CFG,nh=!!(sd&&sd.rule&&sd.rule.k==='noheal');   /* Dürre: keine Heilung, Leiste bleibt */for(const i of h.bt){if(BTU[i])continue;BTU[i]=1;const T=BTP.trips[i];   /* je Prüfung ein Band (höchste Stufe zuerst), je Held höchstens eine Synergie je Kampf */
    for(const u of heroes)if(!u.dead&&!u.btg&&T.mem.indexOf(u.id)>=0){u.btg=1;if(!nh)u.hp=Math.min(u.mhp,u.hp+Math.round(u.mhp*T.heal/100));u.gauge=Math.max(u.gauge,Math.min(C.gaugeMax,u.gauge+T.gauge));const q=heroPos(u);float(q.x,q.y-100*q.s,T.n+'!','#ff8fd0',14)}
    return}}
/* Auslöser erst nach der Aktion eines Gegners prüfen (vor dem nächsten und am Ende der Gegnerrunde), damit Lebensraub und Schadensberechnung des Gegners unverfälscht bleiben */
function bandFlush(){if(!BTP||!BTU||!BTP.trips.length)return;for(const h of heroes)if(h.bt)bandTrip(h)}
function starters(){const sup=HEROES.find(h=>!h.cat&&isHealer(h));return[0,4,8,12,sup?sup.id:20].filter(id=>HEROES[id])}
const DEF=()=>({dup:{},gems:30,gold:2000,cleared:0,n:5,items:[],iu:0,dust:0,pity:0,seen:{},ess:Object.fromEntries(ELS.map(e=>[e,0])),star:0,books:0,stat:{},dex:{},fdex:{},
  vil:{mine:1,tower:1,hall:1,vault:1,forge:1,t:{}},tower:0,twr:{best:0,ms:{},tsp:0,dn:0,runs:0},wb:{lv:1,hp:0,day:'',n:0},arena:{pts:0,win:0,day:'',n:0,opp:null},login:{day:0,last:''},mis:{},ach:{},
  opt:{auto:false,spd:1},hs:{},evc:{},free:'',bag:{},tals:[],tu:0,gate:SUMMON.GATE.k});
function fresh(){const st=starters(),owned={};st.forEach((id,i)=>owned[id]={lv:1,xp:0,aw:0,at:i,ev:RST_START-1});return{...DEF(),owned,team:st.slice(),rst:RST.VER}}
const BKEY=SKEY+'-bak';
const validSave=s=>s&&typeof s==='object'&&s.owned&&typeof s.owned==='object'&&Object.keys(s.owned).length&&Array.isArray(s.team);
let save,saveNote='';
const IKEY=SKEY+'-imp';
{let raw=null;try{raw=localStorage.getItem(SKEY);save=JSON.parse(raw)}catch(e){save=null}
  {let imp=null,ir=null;try{ir=localStorage.getItem(IKEY);imp=JSON.parse(ir)}catch(e){}
   if(ir){try{localStorage.removeItem(IKEY)}catch(e){}if(validSave(imp)){save=imp;raw=ir;try{localStorage.setItem(SKEY,ir)}catch(e){}saveNote='Dein Spielstand wurde erfolgreich geladen (Stufe '+(imp.cleared||0)+').'}}}
  if(!validSave(save)){let b=null;try{b=JSON.parse(localStorage.getItem(BKEY))}catch(e){}
    if(validSave(b)){save=b;saveNote='Dein Spielstand war beschädigt und wurde aus der automatischen Sicherung wiederhergestellt.'}else save=null}
  else{try{localStorage.setItem(BKEY,raw)}catch(e){}}}
if(!save)save=fresh();
/* reparieren: ungültige Werte und Team-Einträge */
function repairSave(){
if(!save||typeof save!=='object'||Array.isArray(save))save=fresh();
/* ab 0.22: alte Helden (bis 1069) einmal in die 24 Roster-Helden umwandeln, bevor unbekannte ids aussortiert werden */
{const m=RST.migrate(save);if(m&&m.moved)saveNote=`Neuer Helden-Roster: ${m.moved} Helden wurden in die 24 neuen Helden umgewandelt (beste Stufe bleibt). Doppelte gaben ${m.dust} Sternenstaub und ${m.ess} Essenz.`}
/* ab 0.23: ein Tor statt sechs; Sonder-Tickets werden einmalig in Juwelen erstattet */
{const g=gateMigrate(save);if(g)saveNote=(saveNote?saveNote+' ':'')+`Beschwörung neu: nur noch das Aethertor. Deine Sonder-Tickets wurden in ${g} Juwelen umgetauscht.`}
{const d=DEF();for(const k in d){const dv=d[k],v=save[k];if(v==null)continue;if(typeof dv!==typeof v||Array.isArray(dv)!==Array.isArray(v))save[k]=d[k]}}
if(!save.owned||typeof save.owned!=='object'||Array.isArray(save.owned))save.owned={};
for(const id in save.owned){const o=save.owned[id];if(!HEROES[id]||!o||typeof o!=='object'||Array.isArray(o)){delete save.owned[id];continue}
  o.lv=Math.max(1,Math.min(999,Number.isFinite(o.lv)?Math.floor(o.lv):1));if(!Number.isFinite(o.xp)||o.xp<0)o.xp=0;o.aw=Math.max(0,Math.min(5,Number.isFinite(o.aw)?Math.floor(o.aw):0));
  if(o.ev!=null)o.ev=Math.max(0,Math.min(MAXR-1,Number.isFinite(o.ev)?Math.floor(o.ev):0));if(o.kl!=null)o.kl=Math.max(1,Math.min(10,Number.isFinite(o.kl)?Math.floor(o.kl):1));if(o.eq!=null&&!Array.isArray(o.eq))o.eq=[]
  {const mx=RAR[Math.min(MAXR,HEROES[id].r+(o.ev||0))].max;if(o.lv>mx)o.lv=mx}}   /* Block 2 (§120): Level nie über dem Max-Level der Stufe (wie maxLv; 20★ = 340) */
if(!Array.isArray(save.team))save.team=[];
if(Array.isArray(save.items)&&save.items.length>600)save.items.length=600;if(Array.isArray(save.tals)&&save.tals.length>600)save.tals.length=600;
for(const k of['gems','gold','star','books','dust','cleared'])if(!Number.isFinite(save[k])||save[k]<0)save[k]=0;
save.cleared=Math.min(save.cleared,MAXST);
/* Patch 0.13: Turm-Stand und Ausrüstung bis Stufe 14 (alte Spielstände bleiben gültig) */
save.twr=TSO.migrate(TOWER.migrate(save.twr,save.tower),Date.now());if(typeof AETH!=='undefined')AETH.migrate(save.twr);save.tower=save.twr.best;save.items=GEAR.migrate(save.items||[]);for(const id in save.owned){const o=save.owned[id];if(o.eq!=null)o.eq=GEAR.fixEq(o.eq,save.items)}ASC.migrate(save);   /* ab 4.31: o.eq hat fünf Plätze, alte Stände mit zwei werden aufgefüllt */
  if(typeof AEAU!=='undefined')AEAU.fix(save.twr.ae,save.owned);   /* Äther-Auren (aeaura.js): Trage-Schlüssel ohne gekaufte Aura oder Helden fallen weg */
for(const id in save.owned)if(!HEROES[id])delete save.owned[id];
stockMigrate(save);LOAD.fix(save);if(typeof LGB!=='undefined')LGB.fix(save.login);for(const id in save.owned){const o=save.owned[id];if(o&&o.sn)SOUL.fix(o.sn)}   /* Seelenpfad (4.26): Stufen auf ganze Zahlen 0..1000, unbekannte Knoten fallen weg */   /* Lager (Issue #31): alte Spielstände ohne dup bekommen {}, ungültige Einträge und alles über STOCK.cap fallen weg */
save.team=[...new Set(save.team.filter(id=>HEROES[id]&&save.owned[id]))].slice(0,5);
if(!save.team.length)save.team=Object.keys(save.owned).map(Number).slice(0,5);
if(!save.team.length){const f=fresh();save.owned=f.owned;save.team=f.team}
{const d=DEF();for(const k in d)if(save[k]==null)save[k]=d[k];for(const e of ELS)save.ess[e]=save.ess[e]||0;for(const id in save.owned)save.dex[id]=1}
}
repairSave();
let storeN=0,noStore=false,storeFail=0,storeWarned=false;
const store=()=>{if(noStore)return;let j;try{j=JSON.stringify(save)}catch(e){storeFailed(e);return}
  try{localStorage.setItem(SKEY,j);storeFail=0;if(++storeN%15===0)localStorage.setItem(BKEY,j)}
  catch(e){try{localStorage.removeItem(BKEY);localStorage.removeItem(SKEY+'-undo');localStorage.setItem(SKEY,j);storeFail=0}catch(e2){storeFailed(e2)}}};
function storeFailed(e){storeFail++;if(storeFail>=2&&!storeWarned){storeWarned=true;setTimeout(()=>{try{info('Speichern nicht möglich','Der Speicher des Geräts ist voll oder gesperrt'+(e&&e.name?' ('+esc(e.name)+')':'')+'. Dein Fortschritt wird gerade nicht gesichert. Tippe in den Einstellungen auf „Spielstand sichern“ und speichere den Code, bevor du die App schließt.')}catch(x){}},300)}}
window.addEventListener('pagehide',()=>{if(noStore)return;try{localStorage.setItem(BKEY,JSON.stringify(save))}catch(e){}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)store()});
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const weekNo=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5/7+.5714);
const evOf=id=>(save.owned[id]||{}).ev||0;
const fm=h=>formOf(h,evOf(h.id));
const effR=h=>Math.min(MAXR,h.r+evOf(h.id));
const maxLv=h=>RAR[effR(h)].max;
const need=(h,lv)=>Math.round(25*lv*(1+.15*(effR(h)-1)));
const klOf=id=>(save.owned[id]||{}).kl||1;
const soulOn=h=>effR(h)>=5;
const fmt=n=>Math.round(n).toLocaleString('de-DE');
/* Kurzform für Zusatzwerte in engen Kacheln (§109): ab 10.000 „20k“, ab 1 Mio „1,2 Mio“; darunter wie fmt */
const fmtC=n=>{const a=Math.abs(n);return a>=999500?(Math.round(n/1e5)/10).toLocaleString('de-DE')+' Mio':a>=1e4?Math.round(n/1e3).toLocaleString('de-DE')+'k':fmt(n)};
const getItem=u=>u==null?null:save.items.find(x=>x.u===u)||null;
function itemOwner(u){for(const id in save.owned){const e=save.owned[id].eq;if(e&&u!=null&&e.indexOf(u)>=0)return +id}return null}
/* Ausrüstungsfeld eines Helden mit allen Plätzen (legt es bei Bedarf an oder füllt ein altes Feld auf) */
function eqOf(o){if(!Array.isArray(o.eq)||o.eq.length<GEAR.SLOTN)o.eq=GEAR.fixEq(o.eq);return o.eq}
function eqBonus(id){const o=save.owned[id];if(!o||!o.eq)return GEAR.bonus([],null);
  const b=GEAR.bonus(GEAR.worn(o.eq,getItem),HEROES[id]?HEROES[id].el:null);
  if(typeof setBonus==='function'){const sb=setBonus(id);for(const k of['atk','hp','def','crit','gauge'])b[k]+=sb[k]}return b}
function stats(h){const o=save.owned[h.id]||{lv:1,aw:0},ev=o.ev||0,k=(1+.06*(o.lv-1))*RST.grow(ev)*ASC.statMul(ASC.rankOf(o,Math.min(MAXR,h.r+ev))),a=1+.1*o.aw,e=eqBonus(h.id),so=soulOn(h)?soulOf(h).t:'',im=o.imp||{},sn=o.sn||{};
  const HB=hiBonus(Math.min(MAXR,h.r+ev));   /* Stufe 15–20: Zusatz-Krit und Zusatz-Kunstleiste (data.js STAGE_HI) */
  const PB=(o.path&&typeof PATHS!=='undefined'&&PATHS[o.path]&&h.r+ev>=10)?PATHS[o.path].b:{};
  const hp=Math.round(h.hp*k*a*(1+e.hp/100)*(1+(im.hp||0)/100+SOUL.bonus('hp',sn.hp))*(1+(PB.hp||0))),atk=Math.round(h.atk*k*a*(1+e.atk/100)*(1+(im.atk||0)/100+SOUL.bonus('atk',sn.atk))*(1+(PB.atk||0))),def=Math.round(h.def*k*a*(1+e.def/100)*(so==='def'?1.25:1)*(1+(im.def||0)/100+SOUL.bonus('def',sn.def))*(1+(PB.def||0)));
  return{lv:o.lv,aw:o.aw,xp:o.xp||0,hp,atk,def,crit:h.crit+e.crit/100+(so==='crit'?.1:0)+SOUL.bonus('crit',sn.crit)+(PB.crit||0)+(HB?HB.crit:0),gm:1+e.gauge/100+SOUL.bonus('gauge',sn.gauge)+(PB.gm||0)+(HB?HB.gauge:0),
    bhp:hp-Math.round(h.hp*k),batk:atk-Math.round(h.atk*k),bdef:def-Math.round(h.def*k),
    /* Anteil von Ausrüstung + Set (ab 0.21, nur zur Anzeige: dieselben Faktoren wie oben herausgerechnet) */
    ghp:hp-Math.round(hp/(1+e.hp/100)),gatk:atk-Math.round(atk/(1+e.atk/100)),gdef:def-Math.round(def/(1+e.def/100)),gcrit:e.crit,ggm:e.gauge}}
/* Bonus-Anzeige (ab 0.21): Werte, die Ausrüstung und Wächterstein beisteuern. Reine Rechnung, kein DOM. */
function gearInfo(h){const s=stats(h),o=save.owned[h.id]||{},t=typeof getTal==='function'&&o.tal!=null?getTal(o.tal):null,b=eqBonus(h.id);
  return{hp:s.ghp,atk:s.gatk,def:s.gdef,crit:s.gcrit,gauge:s.ggm,heal:b.heal,shld:b.shld,dot:b.dot,spd:b.spd,crd:b.crd,tal:t?{e:t.e,v:t.v}:null}}
/* Vorschau beim Wechsel: Werte mit Teil u im Platz slot, danach unverändert zurück */
function eqPreview(h,slot,u){const o=save.owned[h.id],old=eqOf(o),a=stats(h),t=old.slice();
  for(let i=0;i<t.length;i++)if(t[i]===u)t[i]=null;t[slot]=u;o.eq=t;const b=stats(h);o.eq=old;   /* Das echte Feld wird nur kurz ersetzt und danach als dasselbe Objekt zurückgesetzt (nie verändert) */
  return{hp:b.hp-a.hp,atk:b.atk-a.atk,def:b.def-a.def,crit:Math.round((b.crit-a.crit)*100)}}
const power=h=>{const s=stats(h);return Math.round(s.atk+s.def+s.hp/6)};
const teamPower=()=>save.team.reduce((s,id)=>s+power(HEROES[id]),0);
function updGems(){$('gemN').textContent=fmt(save.gems);$('goldN').textContent=fmt(save.gold)}
function bump(k,n){n=n||1;save.stat[k]=(save.stat[k]||0)+n;if(typeof misBump==='function')misBump(k,n)}
function addXP(id,xp){const h=HEROES[id],o=save.owned[id],max=maxLv(h);let up=0;if(o.lv>=max)return 0;o.xp+=xp;
  while(o.lv<max&&o.xp>=need(h,o.lv)){o.xp-=need(h,o.lv);o.lv++;up++}if(o.lv>=max)o.xp=0;return up}
/* tier (optional): gezogene Stufe. Über der Grundstufe des Helden kommt er gleich entwickelt (ev = Stufe − Grundstufe). */
const tierEv=(h,tier)=>tier?Math.max(0,Math.min(maxEv(h),tier-h.r)):0;   /* Entwicklung einer gezogenen Stufe (Stufe − Grundstufe) */
function gainHero(h,tier){save.dex[h.id]=1;const o=save.owned[h.id],ev=tierEv(h,tier);
  if(!o){save.owned[h.id]={lv:1,xp:0,aw:0,at:++save.n};if(ev)save.owned[h.id].ev=ev;if(save.team.length<5)save.team.push(h.id);return'NEU'}
  const up=ev>(o.ev||0);if(up)o.ev=ev;const pre=up?'Aufstieg · ':'';
  if(o.aw<5){o.aw++;return pre+'Erwacht +1'}if((o.kl||1)<10){o.kl=(o.kl||1)+1;return pre+'Kunst +1'}
  /* Überzähliges Duplikat: ins Lager (Issue #31, zählt zur Kapazität STOCK.cap); ist es voll, wie früher als EP */
  if(stockFree(save)>0){if(!save.dup||typeof save.dup!=='object')save.dup={};save.dup[h.id]=(save.dup[h.id]|0)+1;return pre+'Lager +1'}
  addXP(h.id,need(h,o.lv));return pre+'+EP'}
/* Lager räumen: jedes Duplikat wird zu EP seines Helden (wie früher beim Ziehen). id leer = alle. Gibt die Zahl geräumter Duplikate zurück. */
function stockSpend(id){let n=0;const d=save.dup||{};for(const k of(id==null?Object.keys(d):[String(id)])){const c=d[k]|0,h=HEROES[k],o=save.owned[k];if(!c||!h||!o){continue}for(let i=0;i<c;i++)addXP(+k,need(h,o.lv));n+=c;delete d[k]}return n}

/* Ton */
let ac=null;
function tone(f,d,type,v,f2,delay){if(!Music.ok()||!Music.voice(d+(delay||0)))return;try{ac=Music.ctx();   /* aus/stumm, Freigabe und Stimmen-Budget (§105) */
  const t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v||.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g).connect(Music.sfx());o.start(t);o.stop(t+d+.02)}catch(e){}}
const SFX={hit:()=>tone(180,.12,'square',.05,70),crit:()=>{tone(520,.1,'square',.05,200);tone(260,.2,'sawtooth',.04,60,.05)},
  art:()=>{tone(300,.5,'sawtooth',.04,1200);tone(600,.4,'triangle',.04,1800,.1)},heal:()=>[523,659,784].forEach((f,i)=>tone(f,.25,'sine',.05,0,i*.08)),
  hurt:()=>tone(120,.18,'sawtooth',.05,60),win:()=>[523,659,784,1046].forEach((f,i)=>tone(f,.3,'triangle',.06,0,i*.12)),
  lose:()=>[392,330,262].forEach((f,i)=>tone(f,.4,'triangle',.05,0,i*.18)),tap:()=>tone(700,.05,'sine',.03),
  reveal:r=>tone(300+r*120,.25,r>=4?'sawtooth':'triangle',.04,600+r*200),orb:()=>tone(1200+Math.random()*400,.06,'sine',.018),
  sync:()=>{tone(880,.12,'triangle',.04,1760);tone(1320,.15,'sine',.03,0,.04)},
  ult:()=>{tone(110,1.2,'sawtooth',.05,880);tone(220,1,'square',.03,1760,.3);[523,784,1046,1568].forEach((f,i)=>tone(f,.5,'triangle',.05,0,.9+i*.1))},
  evo:()=>{for(let i=0;i<12;i++)tone(300+i*80,.2,'triangle',.035,0,i*.1);[523,659,784,1046,1318].forEach((f,i)=>tone(f,.7,'sawtooth',.04,0,1.3+i*.09))},
  coin:()=>{tone(1400,.08,'square',.025);tone(1900,.12,'square',.025,0,.06)}};
$('mute').addEventListener('click',()=>{const c=Music.cfg;
  modal(`<h2>Einstellungen</h2><p class="sub">Eigene Musik für Karte, Dorf, Kampf, Bosse, Story und Beschwörung.${window.AE_BUILD?` · App-Version: Build ${window.AE_BUILD}`:''}</p><div class="opts">
    <label class="opt"><span>Ton aus (alles stumm)</span><input type="checkbox" id="oMu" ${c.mute?'checked':''}></label>
    <label class="opt"><span>Gesamtlautstärke <b class="vp" id="oVop">${Math.round(c.vol*100)} %</b></span><input type="range" id="oVo" min="0" max="1" step="0.05" value="${c.vol}"></label>
    <label class="opt"><span>Musik</span><input type="checkbox" id="oM" ${c.music?'checked':''}></label>
    <label class="opt"><span>Lautstärke Musik <b class="vp" id="oMVp">${Math.round(c.mv*100)} %</b></span><input type="range" id="oMV" min="0" max="1" step="0.05" value="${c.mv}"></label>
    <label class="opt"><span>Soundeffekte</span><input type="checkbox" id="oS" ${c.sfx?'checked':''}></label>
    <label class="opt"><span>Lautstärke Effekte <b class="vp" id="oSVp">${Math.round(c.sv*100)} %</b></span><input type="range" id="oSV" min="0" max="1" step="0.05" value="${c.sv}"></label>
    <label class="opt"><span>Heldengrafik</span><select id="oHG">${['Klassisch (gezeichnet)','Illustration'].map((n,i)=>`<option value="${i}" ${(save.opt.hg==null?0:save.opt.hg|0)===i?'selected':''}>${n}</option>`).join('')}</select></label>
    <label class="opt"><span>Helden-Politur</span><select id="oPol">${['Aus','Dezent','Kräftig'].map((n,i)=>`<option value="${i}" ${(save.opt.pol==null?1:save.opt.pol|0)===i?'selected':''}>${n}</option>`).join('')}</select></label>
    <label class="opt"><span>Effekt-Stil</span><select id="oFX">${['Weich','Klar (Pixel)'].map((n,i)=>`<option value="${i}" ${(save.opt.fxs==null?PXS.CFG.def:save.opt.fxs|0)===i?'selected':''}>${n}</option>`).join('')}</select></label>
    <label class="opt"><span>Grafik</span><select id="oQ">${['Hoch','Mittel','Sparsam'].map((n,i)=>`<option value="${i}" ${(save.opt.q|0)===i?'selected':''}>${n}</option>`).join('')}</select></label>
    <label class="opt"><span>Legendäre Szenen</span><select id="oLG"><option value="1" ${save.opt.leg!==0&&save.opt.leg!==2?'selected':''}>Immer</option><option value="2" ${save.opt.leg===2?'selected':''}>Einmal pro Kampf</option><option value="0" ${save.opt.leg===0?'selected':''}>Aus</option></select></label>
    <label class="opt"><span>Auflösung</span><select id="oRS"><option value="0" ${save.opt.rs!==1?'selected':''}>Automatisch</option><option value="1" ${save.opt.rs===1?'selected':''}>Fest (volle Schärfe)</option></select></label>
    <label class="opt"><span>Nach dem Sieg automatisch weiter (3 s)</span><input type="checkbox" id="oAN" ${save.opt.an===1?'checked':''}></label>
    <label class="opt"><span>Pixel-Hintergründe im Kampf</span><input type="checkbox" id="oPB" ${save.opt.pbg!==0?'checked':''}></label>
    <label class="opt"><span>Leistung anzeigen</span><input type="checkbox" id="oPF" ${save.opt.pf?'checked':''}></label>
    <label class="opt"><span>Vibration</span><input type="checkbox" id="oV" ${save.opt.vib!==false?'checked':''}></label></div>
    <div class="acts"><button class="btn alt" data-a="code" type="button">Spielstand sichern</button><button class="btn alt" data-a="tut" type="button">Tipps erneut zeigen</button><button class="btn alt" data-a="upd" type="button">Nach Updates suchen</button><button class="btn alt" data-a="perf" type="button">Leistungsbericht</button><button class="btn alt" data-a="bench" type="button">Gerät testen</button><button class="btn" data-a="x" type="button">Fertig</button></div>`,{perf:()=>openPerf(),bench:()=>{closeModal();runBench(true)},code:()=>openSaveCode(),tut:()=>{save.tut={};store();closeModal();info('Tipps','Die Einführungs-Tipps werden wieder angezeigt.')},upd:()=>{closeModal();checkUpdate(true)}});
  $('oAN').addEventListener('change',e=>{save.opt.an=e.target.checked?1:0;store();if(!e.target.checked)AN.stop('off')});$('oQ').addEventListener('change',e=>{save.opt.q=+e.target.value;save.opt.qMan=1;store();syncQ()});$('oV').addEventListener('change',e=>{save.opt.vib=e.target.checked;store();if(e.target.checked)vib(30)});$('oRS').addEventListener('change',e=>{save.opt.rs=+e.target.value;if(save.opt.rs===1)RS=1;store()});$('oLG').addEventListener('change',e=>{save.opt.leg=+e.target.value;store()});$('oFX').addEventListener('change',e=>{save.opt.fxs=+e.target.value;FXS=save.opt.fxs;fxFlush();store();try{show(view)}catch(_){}});$('oHG').addEventListener('change',e=>{save.opt.hg=+e.target.value;if(save.opt.hg===1)loadArt();PCACHE.clear();store();try{show(view)}catch(_){}});$('oPol').addEventListener('change',e=>{save.opt.pol=+e.target.value;store();HVAR.clear();PCACHE.clear();SPR.clear();onArtReady&&onArtReady()});$('oPB').addEventListener('change',e=>{save.opt.pbg=e.target.checked?1:0;store()});$('oPF').addEventListener('change',e=>{save.opt.pf=e.target.checked;store()});
  $('oMu').addEventListener('change',e=>{Music.mute(e.target.checked);sndMark();if(!e.target.checked){bgm();SFX.tap()}});$('oVo').addEventListener('input',e=>{Music.set('vol',+e.target.value);$('oVop').textContent=Math.round(e.target.value*100)+' %'});$('oVo').addEventListener('change',()=>SFX.tap());
  $('oM').addEventListener('change',e=>{Music.set('music',e.target.checked);if(e.target.checked)bgm()});$('oS').addEventListener('change',e=>Music.set('sfx',e.target.checked));
  $('oMV').addEventListener('input',e=>{Music.set('mv',+e.target.value);$('oMVp').textContent=Math.round(e.target.value*100)+' %'});$('oSV').addEventListener('input',e=>{Music.set('sv',+e.target.value);$('oSVp').textContent=Math.round(e.target.value*100)+' %'});$('oSV').addEventListener('change',()=>SFX.tap())});
/* Hintergrundmusik: Szene und Stimmung (menu, battle, boss) aus audioslots.js; im Kampf Boss-Stimmung nur, solange ein Boss in der aktuellen Welle steht.
   bseq als Kennung: ein neuer Kampf setzt die Boss-Steigerung zurück (§105). */
function bgm(){if(story)return;const B=view==='vBattle'&&sd,o={view:B?'vBattle':view,music:B&&sd.music,kind:B&&sd.kind,bossStage:B&&MODES.isBossStage(sd),bossNow:B&&!!(sd.waves[wave]||[]).some(f=>f&&f.boss)};
  txScene(AUD.sceneOf(o));Music.want(AUD.sceneOf(o),B?bseq:undefined)}
/* Übergänge (transit.js, transit.css, §119): ein Wechsel der Musik-Stimmung zeigt die Deckschicht #tx (nur Deckkraft, pointer-events:none).
   Nie blockierend (kein await), gleiche Stimmung = nichts (kein Flackern beim gleichen Ziel), Sparsam und „weniger Bewegung“ = keine Deckschicht.
   txM ist nur die zuletzt gezeigte Stimmung (Anzeige, nicht im Spielstand). jingle(): Sieg/Niederlage mit Übergang und Musik zugleich. */
let txM=null;const txRM=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
function txRun(k,a,b){const t=$('tx');if(!t||typeof TRX==='undefined')return;const d=TRX.dur(k,a,b,save.opt.q,!!(txRM&&txRM.matches));
  if(!d)return;const K=TRX.KIND[k];t.style.setProperty('--txa',K.a);t.style.setProperty('--txd',d+'s');
  t.className='go '+K.cls;getComputedStyle(t).opacity;t.className='fd '+K.cls}   /* Stil einmal festhalten (kein Layout), dann ausblenden */
let txQ=0;   /* 1 = nächste Stimmung nur merken (Äther-Tor: der Riss ist selbst der Übergang, §91) */
function txScene(sc){const m=AUD.moodOf(sc);if(txQ){txQ=0;txM=m;return}if(m===txM)return;const a=txM;txM=m;if(typeof TRX!=='undefined')txRun(TRX.kindOf(a,m,sc),a,m)}
function txEnter(q){const a=txM;txM='battle';if(q){txQ=1;return}txRun('dark',a,'battle')}   /* neuer Kampf: immer abdunkeln, auch von Kampf zu Kampf; mit Äther-Tor nichts */
function jingle(sc){txScene(sc);Music.want(sc)}
/* Stumm-Anzeige am Einstellungs-Knopf: nur eine Klasse (Abzeichen per CSS, keine Größenänderung) und der Vorlesetext */
function sndMark(){const b=$('mute'),cb=$('oMu');if(cb)cb.checked=!!Music.cfg.mute;if(!b)return;const m=!!Music.cfg.mute;b.classList.toggle('sndoff',m);b.setAttribute('aria-label',m?'Einstellungen (Ton aus)':'Einstellungen')}
sndMark();
document.addEventListener('keydown',e=>{if((e.key==='m'||e.key==='M')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test((e.target&&e.target.tagName)||'')){Music.mute();sndMark();if(!Music.cfg.mute)bgm()}});

/* Dialog */
let mAct={};
function modal(html,acts){$('sheet').innerHTML=html;mAct=acts||{};$('modal').hidden=false;$('sheet').scrollTop=0;($('sheet').querySelector('[data-focus]')||$('sheet').querySelector('button'))?.focus({preventScroll:true});AUN.hook(mAct)}   /* data-focus: sichere Taste zuerst (UI-Paket D, §104) */
const closeModal=()=>{AN.stop('close');$('modal').hidden=true};
$('sheet').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const f=mAct[b.dataset.a];if(f)f(b);else closeModal()});
const info=(t,txt)=>modal(`<h2>${t}</h2><p class="sub">${txt}</p><div class="acts"><button class="btn" data-a="x" type="button">OK</button></div>`);

/* Ansichten */
let view='vHome',stageBack='vMap';
function syncQ(){app.classList.toggle('qlo',(save.opt.q|0)>=2);Music.q(save.opt.q|0)}   /* Audio folgt der Grafikstufe (Sparsam: ohne Hall/Filter, weniger Stimmen, §105) */
function show(v){const chg=view!==v;if(chg&&view==='vSummon'&&gate&&typeof gateFinish==='function')gateFinish();view=v;for(const s of document.querySelectorAll('.view')){s.hidden=s.id!==v;if(s.id===v&&chg&&v!=='vBattle'){s.classList.remove('enter');void s.offsetWidth;s.classList.add('enter')}}
  const nv=v==='vGear'?'vVil':v==='vMap'||v==='vTower'||v==='vEvent'||v==='vHunt'||v==='vArena'||v==='vVortex'||v==='vDungeon'||v==='vTrial'||v==='vWBoss'?'vAdv':v;document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===nv));app.classList.toggle('inbattle',v==='vBattle');syncQ();
  if(v==='vMap'){stageBack='vMap';renderMap()}if(v==='vTeam')renderTeam();if(v==='vSummon')renderSummon();if(v==='vGear')renderGear();if(v==='vAdv')renderAdv();if(v==='vTower'&&typeof TWV!=='undefined')TWV.render();if(v==='vEvent'&&typeof EVV!=='undefined')EVV.render();if(v==='vHunt'&&typeof HTV!=='undefined')HTV.render();if(v==='vArena'&&typeof ARV!=='undefined')ARV.render();if(v==='vVortex'&&typeof VXV!=='undefined')VXV.render();if(v==='vDungeon'&&typeof DGV!=='undefined')DGV.render();if(v==='vTrial'&&typeof TRV!=='undefined')TRV.render();if(v==='vWBoss'&&typeof WBV!=='undefined')WBV.render();if(v==='vVil')renderVil();if(v==='vHome')renderHome();
  bgm();updGems();if(v!=='vBattle'&&typeof warmTeam==='function')warmTeam()}
$('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.sub&&typeof openSub==='function'){SFX.tap();openSub(b.dataset.sub)}else show(b.dataset.v)});

/* Karte */
let mapReg=Math.min(REGIONS.length-1,Math.floor(save.cleared/PER));
function renderMap(){
  const [nm,el]=REGIONS[mapReg],first=mapReg*PER+1,T=THEME[el],LY=UIA.layer(el),Rg=UIA.region(first,save.cleared,PER);
  const done=Rg.done;
  $('rName').textContent=nm;$('shards').textContent=`Splitter ${Math.min(25,Math.floor(save.cleared/PER))}/25 · Wächter: ${REGIONS[mapReg][2]}`;$('rInfo').textContent=`${ELEM[el].n} · Stufe ${first}–${first+PER-1} · ${done}/${PER} geschafft`;
  /* Ebenen-Kopf (UI-Paket A, §99): Name der Elementar-Ebene, Region n/N, Fortschritt und Gegnerstärke */
  const mh=$('mapHead');if(mh){mh.style.setProperty('--ec',ELEM[el].c);mh.style.setProperty('--el',ELEM[el].l);mh.dataset.fx=LY.fx;
    $('rLayer').textContent=`${LY.n} · Region ${mapReg+1}/${REGIONS.length}`;$('rProg').firstElementChild.style.width=UIA.pct(done,PER)+'%';$('rProg').title=UIA.rangeTxt(first,PER);$('rDanger').textContent=UIA.rangeTxt(first,PER)}
  $('rPrev').disabled=mapReg===0;$('rNext').disabled=mapReg===REGIONS.length-1;
  const H=UIA.mapH(PER),xs=UIA.nx;
  const path=$('path');path.style.height=H+'px';path.style.setProperty('--pg',`linear-gradient(${T[1]},${T[0]} 60%,#05060c)`);path.style.setProperty('--ec',ELEM[el].c);path.style.setProperty('--el',ELEM[el].l);path.dataset.fx=LY.fx;
  const PW=path.clientWidth||340,pts2=Array.from({length:PER},(_,i)=>[xs(i)/100*PW,UIA.ny(i)]),PC={hain:'leaf',glut:'ember',flut:'bubble',sturm:'spark',licht:'glint',schatten:'wisp',frost:'glint',erde:'leaf',zeit:'glint',aether:'spark',seuche:'wisp'}[el],RN=rng(mapReg*31+7);
  const lid=save.team[0],lh=lid!=null&&HEROES[lid]?{...HEROES[lid],ev:(save.owned[lid]||{}).ev||0}:null,ci=Math.min(PER-1,Math.max(0,save.cleared+1-first)),RG=REGIONS[mapReg];
  const deco=`<img class="mapart" src="${mapArt(el,mapReg,PW,H,pts2)}" alt="">`+UIA.atmoHTML(el)+Array.from({length:18},(_,i)=>`<i class="mp ${PC}" style="left:${(RN()*100).toFixed(1)}%;top:${(RN()*H)|0}px;animation-delay:-${(RN()*8).toFixed(1)}s;animation-duration:${(5+RN()*5).toFixed(1)}s"></i>`).join('')+
    `<div class="mcloud" style="top:${H*.2|0}px"></div><div class="mcloud c2" style="top:${H*.62|0}px"></div>`+
    `<img class="mboss" src="${mapFoeURL(RG[4],el)}" alt="Wächter ${esc(RG[2])}" style="left:${xs(PER-1)+(xs(PER-1)>50?-30:30)}%;top:${UIA.ny(PER-1)}px">`+
    (lh&&Rg.cur>=0?`<img class="mlead" src="${portraitURL(lh,true)}" alt="" style="left:${xs(ci)+(xs(ci)>50?-19:19)}%;top:${UIA.ny(ci)}px">`:'');
  path.innerHTML=deco+UIA.pathSVG(PER,Rg)+UIA.nodesHTML(first,save.cleared,PER);
  const cur=path.querySelector('.node.cur');if(cur)requestAnimationFrame(()=>cur.scrollIntoView({block:'center'}));
}
$('rPrev').addEventListener('click',()=>{if(mapReg>0){mapReg--;renderMap();$('vMap').scrollTop=0}});
$('rNext').addEventListener('click',()=>{if(mapReg<REGIONS.length-1){mapReg++;renderMap();$('vMap').scrollTop=0}});
$('path').addEventListener('click',e=>{const b=e.target.closest('.node');if(!b||b.disabled)return;stageInfo(+b.dataset.l)});
const foeList=waves=>`<div class="waves">${waves.map((w,i)=>`<div><b>Welle ${i+1}</b>${w.map(f=>`<span style="display:flex;align-items:center;gap:5px"><i class="edot" style="--ec:${ELEM[f.hero?f.hero.el:f.el].c}"></i>${esc(f.hero?f.hero.name:f.named?f.nm:f.t==='glim'?FOES.glim.n:ELEM[f.el].n+FOES[f.t].n)}${f.boss?' ★':''}</span>`).join('')}</div>`).join('')}</div>`;
/* Kampfvorschau: wer führt und was das Team bekommt (aus den Bausteinen, einmal beim Öffnen) */
function leadLine(){const id=ABIL.leaderId(save.team),h=id!=null?HEROES[id]:null,t=h?ABIL.leadShort(h):'';return t?`<p><b>Anführer ${esc(h.name)}:</b> ${esc(t)}</p>`:''}
function prepHTML(sd){const cnt={};for(const w of sd.waves)for(const f of w){const e=f.hero?f.hero.el:f.el;cnt[e]=(cnt[e]||0)+(f.boss?3:1)}
  const tot=Object.values(cnt).reduce((a,b)=>a+b,0),main=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]);
  const good=save.team.map(id=>HEROES[id]).filter(h=>main.some(e=>BEATS[h.el]===e)).map(h=>h.name),bad=save.team.map(id=>HEROES[id]).filter(h=>main.some(e=>BEATS[e]===h.el&&!PAIRED[e])).map(h=>h.name);
  const allEl=ELS.filter(e=>cnt[e]);const strongEl=[...new Set(main.map(e=>Object.keys(BEATS).find(k=>BEATS[k]===e)))];
  return`<div class="prep">${sd.field?`<p><b style="color:${ELEM[sd.field].l}">${ELEM[sd.field].n}feld:</b> ${ELEM[sd.field].n}-Angriffe (auch die der Gegner) machen 20 % mehr Schaden.</p>`:''}
    ${leadLine()}${typeof BNDV!=='undefined'?BNDV.line():''}
    <p><b>Gegner:</b> ${allEl.map(e=>`<i class="edot" style="--ec:${ELEM[e].c}"></i>${ELEM[e].n} ${Math.round(cnt[e]/tot*100)} %`).join(' · ')}</p>
    <p><b>Stark hier:</b> ${strongEl.map(e=>`<i class="edot" style="--ec:${ELEM[e].c}"></i>${ELEM[e].n}`).join(', ')}${good.length?` · aus deinem Team: <b style="color:#9fff9a">${good.map(esc).join(', ')}</b>`:' · niemand aus deinem Team'}</p>
    ${bad.length?`<p><b style="color:#ff9a8a">Im Nachteil:</b> ${bad.map(esc).join(', ')}</p>`:''}</div>`}
function stageInfo(L){const sd=stageData(L),first=L>save.cleared;warmStageArt(sd);
  modal(`<h2>Stufe ${L}</h2><p class="sub">${esc(sd.name)}${sd.boss?' · Bosskampf':sd.elite?' · Elitegegner':''} · Gegnerstufe ${fmt(sd.lv||L)} · Gegnerstärke ×${sd.g.toFixed(1).replace('.',',')}</p>
    ${foeList(sd.waves)}${prepHTML(sd)}<p class="sub">${first?`Erstsieg: <b style="color:#fff">${sd.gems}</b> Juwelen · `:''}${sd.xp} EP pro Held · Gold und Essenzen</p>
    <div class="acts"><button class="btn" data-a="go" type="button">Kämpfen</button><button class="btn alt" data-a="x" type="button">Zurück</button></div>`,
    {go:()=>{closeModal();startStage(L)}})}

/* Team und Sammlung */
let filt='alle',sortBy='r';
/* Porträt sofort, wenn schon erzeugt; sonst Platzhalter und erst beim Sichtbarwerden erzeugen (lazyPortraits). */
const tileImg=(h,ev)=>{const e=ev===undefined?evOf(h.id):ev,f=ev===undefined?fm(h):formOf(h,ev);return portraitCached(f)?`<img src="${portraitURL(f)}" alt="">`:`<img src="${PXL}" data-p="${h.id}" data-e="${e}" alt="">`};   /* ev: feste Form (Beschwör-Übersicht zeigt die Grundform), sonst die beste des Besitzes */
/* Kartenrahmen Stufe 14–20 mit Klassen-Handschrift (stufenglanzfx.js, §93); immer erstes Kind der Karte */
const gzTag=(er,h)=>typeof SGLFX!=='undefined'?SGLFX.tag(er,h):'';
const tileHTML=(h,extra)=>{const o=save.owned[h.id],ti=save.team.indexOf(h.id),er=effR(h);
  return`<button class="tile${er>=7?' r7':''}${er>=8?' r'+er:''}" type="button" data-h="${h.id}" style="--rc:${RAR[er].c}">${gzTag(er,h)}${tileImg(h)}${roTag(h)}<i class="ubel" style="--ec:${ELEM[h.el].c}"></i><span class="lv">Lv ${o.lv}</span>
    ${ti===0?'<span class="tm ld">Anf.</span>':ti>0?'<span class="tm">Team</span>':''}${SND.isSonder(h)?'<span class="sb" title="'+esc(SND.archName(h))+'">S</span>':''}<span class="st">${stars(er)}</span><span class="tn">${esc(h.name)}</span>${extra||''}</button>`};
function renderTeam(){
  renderFormation();
  $('pow').innerHTML='Stärke <b>'+fmt(teamPower())+'</b>';if(typeof BNDV!=='undefined')BNDV.bar();
  const ids=Object.keys(save.owned).map(Number);{const so=SND.owned(save);$('colN').textContent=`${ids.length-so}/${STOCK.cap}`+(so?` · Sonder ${so}/${SND.list().length}`:'')+` · Lager ${stockUsed(save)} / ${STOCK.cap}`;{const dn=stockDup(save),b=$('stockBtn');b.hidden=!dn;if(dn)b.textContent=`Lager räumen (${fmt(dn)})`}}
  $('chips').innerHTML=['alle',...ELS].map(e=>`<button type="button" data-f="${e}" class="${filt===e?'on':''}">${e==='alle'?'Alle':`<i class="edot" style="--ec:${ELEM[e].c}"></i>${ELEM[e].n}`}</button>`).join('');
  let list=ids.map(id=>HEROES[id]).filter(h=>(filt==='alle'||h.el===filt)&&(typeof heroQ!=='function'||heroQ(h)));
  const so={r:(a,b)=>effR(b)-effR(a)||save.owned[b.id].lv-save.owned[a.id].lv,lv:(a,b)=>save.owned[b.id].lv-save.owned[a.id].lv||effR(b)-effR(a),
    el:(a,b)=>ELS.indexOf(a.el)-ELS.indexOf(b.el)||effR(b)-effR(a),new:(a,b)=>(save.owned[b.id].at||0)-(save.owned[a.id].at||0)}[sortBy];
  list.sort(so);if(!list.length)$('grid').innerHTML='<p class="mut">Keine Helden gefunden.</p>';else fillChunked($('grid'),list.map(h=>tileHTML(h)),{viewport:true});
}
$('chips').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(b){filt=b.dataset.f;renderTeam()}});
$('sort').addEventListener('change',e=>{sortBy=e.target.value;renderTeam()});
$('stockBtn').addEventListener('click',()=>{const n=stockSpend();store();renderTeam();if(n)info('Lager geräumt',`${fmt(n)} Duplikate wurden zu EP deiner Helden. Lager: ${stockUsed(save)} / ${STOCK.cap}.`)});
for(const id of['grid'])$(id).addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(b)openDetail(HEROES[+b.dataset.h])});

/* Heldendetail */
let detAA=0,det=null,detPick=false,reModal=false,detForm=null,evoFx=null,detBand='lead',detTop=0,detFreeL=0,detFreeR=0;   /* detFreeL/R: freie Spalte zwischen linker Leiste und Aktionen (CSS-px, nur beim Messen gelesen) */
function openDetail(h){if(!save.owned[h.id])return;det=h;detPick=false;detForm=null;evoFx=null;detBand='lead';reModal=!$('modal').hidden;$('modal').hidden=true;$('detail').hidden=false;renderDetail();$('dBack').focus({preventScroll:true})}
/* Anzeige der Fähigkeits-Bausteine: eine Zeile je Baustein (Chip · Wert · Ziel · Bedingung) */
function abRows(rows,head){if(!rows.length)return'';return `<div class="abh">${head}</div>`+rows.map(r=>`<div class="abr${r.extra?' ex':''}${r.grp?' g-'+r.grp:''}"><i class="abc c-${r.cls}">${r.chip}</i>${r.val?`<b>${r.val}</b>`:''}<span>${r.who}</span>${r.cond?`<em>${r.cond}</em>`:''}${r.sc?`<small>${r.sc}</small>`:''}</div>`).join('')}
function renderDetail(){if(det&&typeof AEAU!=='undefined')detAA=AEAU.on(save.twr.ae,det.id);
  const h=det,s=stats(h),er=effR(h),E=ELEM[h.el],max=maxLv(h),ti=save.team.indexOf(h.id),nx=s.lv>=max?null:need(h,s.lv),ev=evOf(h.id),mx=maxEv(h),kl=klOf(h.id);
  {const rk=1+Math.floor(save.cleared/4),rp=(save.cleared%4)/4,own=Object.keys(save.owned).length;
  $('dHud').innerHTML=`<div class="hp1"><div class="ht">Abenteurer</div><div class="hr"><span class="hl">Rang</span><b>${rk}</b><span class="hl">Splitter</span><b>${Math.floor(save.cleared/PER)}</b></div>
    <div class="hbar"><span class="hb o">EP</span><i><u style="width:${Math.round(rp*100)}%"></u></i></div><div class="hbar"><span class="hb g">Helden</span><i><u class="g" style="width:${Math.round(own/HEROES.length*100)}%"></u></i><em>${own}/${HEROES.length}</em></div></div>
    <div class="hcrest" style="--ec:${E.c};--ed:${E.d}"><span>${E.n}</span><small>${save.owned[h.id]&&save.owned[h.id].path&&er>=10?PATHS[save.owned[h.id].path].t:rn(er)}</small></div>
    <div class="hp1 r"><div class="ht">${esc(REGIONS[Math.min(REGIONS.length-1,Math.floor(save.cleared/PER))][0])}</div><div class="hres"><i class="rg"></i><b>${fmt(save.gems)}</b></div><div class="hres"><i class="ro"></i><b>${fmt(save.gold)}</b></div><div class="hres"><i class="rs"></i><b>${fmt(save.star)}</b></div></div>`}
  $('dNo').textContent='Nr. '+String(h.id+1).padStart(3,'0');$('dStars').textContent=stars(er);$('dStars').style.color=RAR[er].c;
  $('dEl').style.setProperty('--ec',E.c);$('dName').textContent=h.epi?`${h.epi} ${h.name}`:h.name;
  /* Werte-Kachel (§109): Zeile 1 Name + Zusatzwerte (Kurzform, nie umbrechend; reicht der Platz nicht, entfallen sie nach Rang data-p), Zeile 2 Wert.
     Rang: 1 allgemeiner Bonus (gelb), 2 Ausrüstung (grün), 3 Wächterstein (grün, bleibt immer). Die volle Angabe steht im Tooltip und erscheint beim Antippen (detStatTip). */
  const gi=gearInfo(h),tl=(k,v,b,cls,g,gt,tg)=>{const bx=b>0?'+'+fmtC(b):'',gx=g?gt||'+'+fmtC(g):'',tx=tg?'−'+tg+' %':'',
      tt=[k+': '+String(v).replace(/<[^>]*>/g,'')].concat(bx?['Bonus +'+fmt(b)]:[],gx?['Ausrüstung '+(gt||'+'+fmt(g))]:[],tx?['Wächterstein −'+tg+' % Schaden']:[]).join(' · '),
      cs=(bx?`<b data-p="1">${bx}</b>`:'')+(gx?`<b class="eqb" data-p="2">${gx}</b>`:'')+(tx?`<b class="eqb gd" data-p="3">${tx}</b>`:'');
    return`<div class="st ${cls||''}" title="${esc(tt)}"><span class="kr"><i class="kl">${k}</i>${cs?`<span class="kx">${cs}</span>`:''}</span><span class="v">${v}</span></div>`},
    tg=gi.tal&&gi.tal.e==='guard'?gi.tal.v:0;
  $('dStats').innerHTML=tl('Typ',SND.isSonder(h)?SND.archName(h):roTag(h)+((typeof RST!=='undefined'&&RST.groupOf(h))?RST.groupOf(h).kurz:ROLEN[h.role]),0,'gold')+tl('Lv.',`${s.lv}<small>/${max}</small>`)+tl('Nächstes',nx?fmt(nx-s.xp):'– –')+tl('Kraft',fmt(power(h)),0,'pw')+
    tl('HP',fmt(s.hp),s.bhp-gi.hp,'',gi.hp)+tl('Ang',fmt(s.atk),s.batk-gi.atk,'',gi.atk)+tl('Ver',fmt(s.def),s.bdef-gi.def,'',gi.def,'',tg)+tl('Krit',Math.round(s.crit*100)+' %',0,'',gi.crit,gi.crit?`+${gi.crit} %`:'');
  const wth=['schwert','grossschwert','dolche','schild'].includes(h.w)?WTHN[wTheme(h)]+'-':'';
  /* Alle fünf Ausrüstungsplätze im selben Kartenschema (Bild, Titel, Kurzzeile); der Apex-Platz hat goldenen Rahmen und das Kürzel APEX */
  const eqp=i=>{const sl=GEAR.SLOTS[i],it=GEAR.at(save.owned[h.id].eq,i,getItem);
    return pillHTML({attrs:`data-eq="${i}"`,cls:sl.apex?'apx':'',col:it?(RAR[it.r]?RAR[it.r].c:'#9ab0ff'):sl.apex?'#e8c46a':'#3a3f6a',img:it?itemURL(it):null,empty:!it,ic:!it&&sl.apex?'◆':'',
      title:it?itemName(it):sl.n,sub:it?itemDesc(it):sl.apex?`Ab Stufe ${GEAR.APEX_R}`:'Leer',badge:sl.apex?'<em class="apxt">APEX</em>':''})};
  $('dSide').innerHTML=pillHTML({tag:'div',col:E.c,ic:WK[h.w].n[0],title:wth+WK[h.w].n,sub:'⏱ '+TEMPN(h.w)})+eqp(0)+eqp(1)+eqp(2)+eqp(3)+eqp(4)+(typeof setPill==='function'?setPill(h):'')+talPill(h)+
    pillHTML({tag:'div',col:'#c58cff',ic:s.aw,title:'Erwachen',sub:'◆'.repeat(s.aw)+'◇'.repeat(5-s.aw)});
  let act='';
  if(detPick){act+=`<div class="slotpick">${save.team.map((id,i)=>`<button type="button" data-slot="${i}" aria-label="Platz ${i+1} ersetzen"><img src="${portraitURL(fm(HEROES[id]))}" alt="">Platz ${i+1}</button>`).join('')}
    ${save.team.length<5?'<button type="button" data-slot="add" style="height:72px;font-size:22px">+</button>':''}</div><button class="go" type="button" data-d="cancel">Abbrechen</button>`}
  else{act+=`<div class="dacth"><span class="tag">${ti===0?'Anführer':'Aktionen'}</span><button class="dtog" type="button" data-d="tog" aria-expanded="${!actFold}" aria-label="Aktionen ${actFold?'aufklappen':'zuklappen'}"><i></i></button></div><div class="dbtns">`;
    if(ti<0)act+=`<button class="go" type="button" data-d="pick">Ins Team</button>`;
    else{if(ti>0)act+=`<button class="go" type="button" data-d="lead">Zum Anführer</button>`;
      if(save.team.length>1)act+=`<button class="go" type="button" data-d="rm">Aus dem Team</button>`}
    if(ev<mx)act+=`<button class="go evo${s.lv>=max?' rdy':''}" type="button" data-d="evo">Evolution</button>`;
    if(er>=ASC.NEED_ER){const ar=ASC.rankOf(save.owned[h.id],er);act+=`<button class="go asc${ar<ASC.MAX&&s.lv>=max?' rdy':''}" type="button" data-d="asc">${ar>=ASC.MAX?'◆ Apex':'◆ Aufstieg'}</button>`}
    act+=`<button class="go" type="button" data-d="fuse">Fusion</button>`;if(save.books>0&&kl<10)act+=`<button class="go" type="button" data-d="book">📖 Kunst +1 (${save.books})</button>`;
    if(h.r>=5)act+=`<button class="go" type="button" data-d="hs">Geschichte ${(save.hs[h.id]||0)}/3</button>`}
  if(!detPick)act+=detExtra(h)+'</div>';
  $('dAct').classList.toggle('fold',actFold&&!detPick);$('dAct').innerHTML=act;
  renderDetBands();renderDetForms();detMeasure();detKick();detWarmNear()
}
/* Reaktionszeit (Patch 3.1, CLAUDE.md §37): Reiter und Formleiste ändern nur ihren eigenen Teil, nicht das ganze Menü. */
function renderDetBands(){const h=det,er=effR(h),kl=klOf(h.id);
  const so=soulOf(h),bd=bondOf(h),ult=er>=6,son=soulOn(h);
  const BD={lead:{l:'Anführer',c:'lead',n:h.lead?esc(h.lead.n):h.leadN?esc(h.leadN):'–',get d(){return abRows(ABIL.leadRows(h),'Anführer-Bonus: gilt den ganzen Kampf, wenn dieser Held an Platz 1 steht')||leadDesc(h)}},
    art:{l:isSig(h)?'✦ Signatur':'Kunst',c:'art2',n:esc(ABIL.nameOf(h,isSig(h)?'sig':'art')||(isSig(h)?SIGN[h.el]:h.art.n)),get x(){return `<div class="bmeta">${a2Tog(h)}<span class="bv">Stufe ${kl}/10</span></div>`},
      get d(){return `${a2On(h)?'Kunst II „'+art2(h.art).n+'“: '+artDesc({...h,art:art2(h.art)}):artDesc0(h)}${abRows(ABIL.artRows(h),'Twists dieser Kunst')}${isSig(h)?' · Signatur: +10 % Kraft, eigene Animation':''}${kl>1?` · Kraft +${(kl-1)*6} %`:''}${er>=5?' · belegt Gegner mit Statuseffekten · <b>✦ Meisterkunst</b> bei 200 %: ×1,6 und Team ANG/KRIT ↑':''}`}},
    ult:{l:'Ultra',c:'ult',n:ult?esc(ABIL.nameOf(h,'ult')||ULTN[h.el]):'ab 6★',off:!ult,get d(){return ult?'Riesenangriff auf alle Gegner, heilt das Team um 30 % und erhöht 3 Runden lang die Krit-Chance'+ABIL.ultExtra(h).map(s=>' · '+ABIL.descStep(s)).join('')+(typeof ULTR!=='undefined'&&ULTR.of(h,er)?' · Klassen-Ultra „'+esc(ULTR.label(h,er))+'“: '+ULTR.steps(h,er).map(s=>ABIL.descStep(s)).join(', '):''):'Wird mit der Aetherform freigeschaltet'}},
    soul:{l:'Seelenband',c:'soul',n:esc(so.n),off:!son,get x(){return son?'':'<div class="bmeta"><span class="bv">ab 5★</span></div>'},
      get d(){return `${so.d}${bd?` · <b>Bund:</b> ${bd.n} mit ${esc(HEROES[bd.p].name)} (${(()=>{const P=HEROES[bd.p],t=BONDS.tierOf(Math.min(effR(h),save.owned[bd.p]?effR(P):P.r)),T=BONDS.TIERS[t];return`${T.n}: +${BONDS.BANDS[0].v.atk[t]} % ANG und HP`})()}, wenn beide im Team sind)${save.owned[bd.p]?'':' – noch nicht gefunden'}`:''}`}}};
  if(er>=ASC.NEED_ER){const ar=ASC.rankOf(save.owned[h.id],er);BD.asc={l:'Aufstieg',c:'ascb',n:ar?ASC.label(ar).replace('Aufstieg ',''):'bereit',d:ar?`<b>${ASC.label(ar)}</b>: ${ASC.rows(ar).join(' · ')}`:'Dieser Held hat Stufe 14 erreicht und kann mit Aufstiegskernen in 5 Rängen weiter wachsen. Tippe auf „◆ Aufstieg“.'}}
  if(!BD[detBand])detBand='lead';const bs=BD[detBand];
  $('dBands').innerHTML=`<div class="btabs">${Object.keys(BD).map(k=>{const b=BD[k];return`<button type="button" class="btab${k===detBand?' on':''}${b.off?' off':''}" data-bt="${k}"><span class="bl ${b.c}">${b.l}</span><span class="bn">${b.n}</span></button>`}).join('')}</div><div class="bpanel">${bs.x||''}${bs.d}</div>`;
}
/* Kurzvorschau neben den Sternen: ab Stufe 15 Symbol und Menge des Turm-Materials, Etagen-Schwelle, ✓ wenn erreicht, ⚡ auf Stufe 20 (Turbo). Der volle Text steht im Tooltip und im Entwicklungsfenster. Nur Text aus data.js stagePreview, eine Zeile, damit die Leiste nicht höher wird. */
/* Anzeigename einer Turm-Etage: ab 6000 „Äther-Tor“ bzw. „Äther Ebene k · n/10“ (aether.js), sonst „Etage N“ (f = Zahlenformat). nur=1: ohne Fortschritt. Nur Anzeige, die Nummer bleibt intern. */
function floorName(F,f,nur){const a=typeof AETH!=='undefined'?(nur?AETH.ebene(F):AETH.label(F)):null;return a||('Etage '+(f?f(F):F))}
function stageHint(er,have){const P=stagePreview(er);if(!P)return'';const st=er<=have?'erreicht':er===have+1?'nächste':'später';
  return`<small class="fprev" title="${st}: ${P.need}× ${esc(P.matN)}, Turm ab ${floorName(P.floor,fmt,1)}${er===TURBO.er?', Turbo':''}">${er<=have?'✓ ':''}${P.ic} ${P.need}× · ${floorName(P.floor,fmt,1)}${er===TURBO.er?' ⚡':''}</small>`}
function renderDetForms(){const h=det,ev=evOf(h.id),mx=maxEv(h);
  const cur=detForm??ev;
  $('dForms').innerHTML=mx?`<button type="button" data-f="-1" aria-label="Vorherige Form" ${cur<=0?'disabled':''}>‹</button><span><b style="color:${RAR[h.r+cur].c}">${stars(h.r+cur)}${stageHint(h.r+cur,h.r+ev)}</b><em title="${cur>ev?'Vorschau · ':''}${rn(h.r+cur)} · ${EVON[h.r+cur]||'Grundform'}">${cur>ev?'Vorschau · ':''}${rn(h.r+cur)} · ${EVON[h.r+cur]||'Grundform'}</em></span><button type="button" data-f="1" aria-label="Nächste Form" ${cur>=mx?'disabled':''}>›</button>`:'';
  detTipHide();if(!detFormRaf)detFormRaf=requestAnimationFrame(()=>{detFormRaf=0;for(const e of $('dForms').querySelectorAll('span b,span em'))fitLine(e)})   /* einpassen im nächsten Bild: der Tipp selbst erzwingt kein Layout (§37) */
}
function detMeasure(){if(detMeasureRaf)return;detMeasureRaf=requestAnimationFrame(()=>{detMeasureRaf=0;const dv=$('detail');dv.style.setProperty('--bh',$('dBands').offsetHeight+8+'px');detTop=$('dStats').getBoundingClientRect().bottom-dv.getBoundingClientRect().top;dv.style.setProperty('--dt',detTop+'px');detFitVals();fitSide()});}
/* Werte-Kacheln (§109): eine zu lange Zahl wird kleiner statt abgeschnitten (höchstens bis HDET.vMin); passen die Zusatzwerte nicht nebeneinander,
   entfallen sie nach Rang (data-p, kleinster zuerst), der letzte bleibt. Nur beim Aufbau: erst alle zurücksetzen, dann einmal lesen, dann schreiben. */
const HDET=Object.freeze({vMin:8,lineMin:7.5,chipGap:2,sideMin:3,tipMs:3200});
function detFitVals(){const S=$('dStats'),vs=S.querySelectorAll('.st .v'),xs=S.querySelectorAll('.st .kx'),q=[],o=[];
  for(const v of vs)v.style.fontSize='';for(const b of S.querySelectorAll('.kx b'))b.classList.remove('hd');const tp=$('dStTip');if(tp)tp.hidden=true;
  for(const v of vs)q.push(v.scrollWidth>v.clientWidth+.5?[v.clientWidth/v.scrollWidth,parseFloat(getComputedStyle(v).fontSize)]:null);
  for(const x of xs){const c=[...x.children].map(b=>[b,b.scrollWidth,+b.dataset.p||0]).sort((a,b)=>a[2]-b[2]),av=x.clientWidth,hide=[];let sum=c.reduce((t,e)=>t+e[1],0)+HDET.chipGap*(c.length-1);
    for(let i=0;i<c.length-1&&sum>av+.5;i++){hide.push(c[i][0]);sum-=c[i][1]+HDET.chipGap}o.push(hide)}
  vs.forEach((v,i)=>{if(q[i])v.style.fontSize=Math.max(HDET.vMin,Math.floor(q[i][1]*q[i][0]*10)/10-.2)+'px'});for(const h of o)for(const b of h)b.classList.add('hd')}
/* Antippen einer Werte-Kachel zeigt ihre volle Angabe (der Tooltip erscheint auf Touch-Geräten nicht). Nur Anzeige. */
function detStatTip(t){let e=$('dStTip');if(!e){e=document.createElement('div');e.id='dStTip';e.className='dstip';e.setAttribute('role','status');e.hidden=true;$('detail').appendChild(e)}
  clearTimeout(detStatTip.t);if(!e.hidden&&e.textContent===t.title){e.hidden=true;return}e.textContent=t.title;e.hidden=false;detStatTip.t=setTimeout(()=>{e.hidden=true},HDET.tipMs)}
function detTipHide(){const e=$('dStTip');if(e){e.hidden=true;clearTimeout(detStatTip.t)}}
/* Eine Textzeile mit fester Breite: zu langer Text wird kleiner statt gekürzt (bis HDET.lineMin). Nur beim Aufbau der Formleiste. */
function fitLine(e){e.style.fontSize='';if(e.scrollWidth>e.clientWidth+.5){const f=parseFloat(getComputedStyle(e).fontSize);e.style.fontSize=Math.max(HDET.lineMin,Math.floor(f*e.clientWidth/e.scrollWidth*10)/10-.2)+'px'}}
/* Scroll-Spalte: unten nur ausgeblendet, solange noch etwas folgt */
function sideEnd(){const sd=$('dSide');sd.classList.toggle('dend',sd.scrollTop+sd.clientHeight>=sd.scrollHeight-1)}
/* Gleiche Größe für jeden Helden (§109): die Reiterleiste hält immer Platz für alle Reiter frei (uie.css), damit ist der Platz für jeden Helden gleich.
   Reicht auch d1 nicht, scrollt die Spalte (Kartenhöhe bleibt); sie zeigt dabei mindestens HDET.sideMin Karten, auch wenn sie dann unter die Reiter reicht. */
function fitSide(){const sd=$('dSide'),bd=$('dBands');if(!sd||!bd||$('detail').hidden)return;sd.classList.remove('dscr');sd.style.maxHeight='';const room=bd.getBoundingClientRect().top-sd.getBoundingClientRect().top-2;
  for(const c of['','d2','d1']){sd.classList.remove('d2','d1');if(c)sd.classList.add(c);if(sd.getBoundingClientRect().height<=room)break}
  if(sd.getBoundingClientRect().height>room){const k=sd.firstElementChild,mn=k?HDET.sideMin*k.getBoundingClientRect().height:0;sd.classList.add('dscr');sd.style.maxHeight=Math.floor(Math.max(room,mn))+'px';sd.scrollTop=0;sideEnd()}
  for(const b of $('dAct').querySelectorAll('.go'))if(!b.title&&b.scrollWidth>b.clientWidth+.5)b.title=b.textContent.replace(/\s+/g,' ').trim();   /* gekürzte Knöpfe: voller Text im Tooltip */
  if(sd.classList.contains('d1'))for(const e of sd.children)e.title=e.textContent.replace(/\s+/g,' ').trim();
  const L0=$('detail').getBoundingClientRect().left;detFreeL=sd.getBoundingClientRect().right-L0;detFreeR=$('dAct').getBoundingClientRect().left-L0}   /* freie Spalte für die Klassen-Aura (§93), nur beim Aufbau gemessen */
let detMeasureRaf=0,detWarmT=0,detFormRaf=0;
/* Zeichnet die Heldenseite im nächsten Bild sofort neu (sie läuft sonst mit 30 Bildern/s) */
function detKick(){if(typeof detStep==='function')detStep(-1)}
/* Maße der Nachbarformen im Leerlauf holen, damit der nächste Formwechsel nichts mehr messen muss (höchstens 2, LRU in HLAY) */
function detWarmNear(){clearTimeout(detWarmT);const h=det;if(!h||typeof HLAY==='undefined')return;detWarmT=setTimeout(()=>{if(det!==h)return;const c=detForm??evOf(h.id),mx=maxEv(h);for(const e of[c+1,c-1]){if(e<0||e>mx)continue;try{HLAY.box(formOf(h,e))}catch(x){}}if(typeof SGLFX!=='undefined'&&heroSprite(h))for(const e of[c,c+1,c-1]){if(e>=0&&e<=mx)SGLFX.warm(formOf(h,e),heroSprite(h))}},180)}   /* Stufen-Glanz der Nachbarformen vorwärmen (§93) */
$('dForms').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b||!det)return;detForm=Math.max(0,Math.min(maxEv(det),(detForm??evOf(det.id))+ +b.dataset.f));renderDetForms();detKick();detWarmNear();SFX.tap()});
/* Aktionen ein-/ausklappen (ab 4.31): nur Anzeige-Zustand, wird nicht gespeichert; gilt für alle Helden, bis die App neu startet */
let actFold=false;
function toggleAct(){actFold=!actFold;const a=$('dAct'),t=a.querySelector('.dtog');a.classList.toggle('fold',actFold);if(t){t.setAttribute('aria-expanded',String(!actFold));t.setAttribute('aria-label','Aktionen '+(actFold?'aufklappen':'zuklappen'))}}
const setClean=v=>{$('detail').classList.toggle('clean',v);$('dEye').setAttribute('aria-pressed',v)};
$('dEye').addEventListener('click',()=>{detTipHide();setClean(!$('detail').classList.contains('clean'))});$('dcv').addEventListener('click',()=>{if($('detail').classList.contains('clean'))setClean(false)});
$('dBack').addEventListener('click',()=>{setClean(false);$('detail').hidden=true;det=null;evoFx=null;$('detail').classList.remove('evoing');if(reModal){$('modal').hidden=false;reModal=false}if(view==='vTeam')renderTeam()});
$('dStats').addEventListener('click',e=>{const t=e.target.closest('.st');if(t&&t.title)detStatTip(t)});$('dSide').addEventListener('scroll',sideEnd,{passive:true});   /* §109: volle Angabe einer Werte-Kachel */
$('dSide').addEventListener('click',e=>{const b=e.target.closest('[data-eq]');if(b&&det)return equipPick(det,+b.dataset.eq);const st=e.target.closest('[data-set]');if(st&&det)openSetInfo(det)});
/* Einheitliche Karte der linken Spalte im Heldenmenü (ab 4.31): Waffe, Ausrüstungsplätze, Apex, Set, Talisman und Erwachen laufen alle hier durch.
   Bild oder Badge links, Titel, Kurzzeile; fehlt ein Text oder steht „undefined“ darin, kommt der Ersatztext. Kein Zugriff auf den Spielstand. */
const txt=(v,fb)=>{const s=v==null?'':String(v);return s.trim()&&!BADTXT.test(s)?s:fb};
function pillHTML(p){const tg=p.tag||'button';
  return`<${tg} class="pill${p.cls?' '+p.cls:''}"${tg==='button'?' type="button"':''}${p.attrs?' '+p.attrs:''} style="--ec:${p.col||'#3a3f6a'}">${p.img?`<img src="${p.img}" alt="">`:`<i${p.empty?' class="empty"':''}>${p.ic==null?'':p.ic}</i>`}<span><b>${esc(txt(p.title,'–'))}</b><small>${esc(txt(p.sub,''))}</small></span>${p.badge||''}</${tg}>`}
const itemRow=it=>{const ow=itemOwner(it.u);return`<button class="irow" type="button" data-a="eq" data-u="${it.u}" style="--rc:${RAR[it.r].c}"><img src="${itemURL(it)}" alt="">
  <span><b>${esc(itemName(it))}</b><small>${itemDesc(it)} · Stufe ${it.L}</small></span>${ow!=null?`<em>bei ${esc(HEROES[ow].name)}</em>`:''}</button>`};
function equipPick(h,slot){const o=save.owned[h.id],eq=eqOf(o),sl=GEAR.SLOTS[slot],cur=GEAR.at(eq,slot,getItem);   /* eq nur zum Lesen beim Aufbau; Ändern immer über eqOf(o), siehe Handler */
  const mis=it=>RELIC.isRelic(it.t)&&RELIC.clsOf(it.t)!==h.role?1:0;   /* Klassen-Relikt einer anderen Rolle: wirkt hier nicht, steht ganz unten */
  const list=GEAR.pickable(slot,save.items.filter(it=>eq.indexOf(it.u)<0)).sort((a,b)=>mis(a)-mis(b)||(itemOwner(a.u)!=null)-(itemOwner(b.u)!=null)||b.r-a.r||b.v-a.v);
  modal(`<h2>Ausrüstung</h2><p class="sub">${sl.n} von ${esc(h.name)}${cur?` · trägt: ${esc(itemName(cur))}`:''}${sl.apex?`<br>Der Apex-Platz nimmt nur Teile ab Stufe ${GEAR.APEX_R} (${GEAR.label(GEAR.APEX_R)} und Äther-Ausrüstung bis ${GEAR.MAXR}★). Wertet Teile in der Schmiede auf.`:''}</p>
    ${cur?'<div class="acts" style="margin:0 0 10px"><button class="btn alt" data-a="off" type="button">Ablegen</button></div>':''}
    <div class="ilist">${list.map(it=>{const d=eqPreview(h,slot,it.u),f=(v,n,pc)=>v?`<i class="${v>0?'up':'dn'}">${v>0?'+':'−'}${fmt(Math.abs(v))}${pc?' %':''} ${n}</i>`:'';
      return itemRow(it).replace(/<\/button>$/,`<span class="eqd">${f(d.atk,'ANG')}${f(d.hp,'HP')}${f(d.def,'VER')}${f(d.crit,'KRT',1)}${mis(it)?`<i class="dn">wirkt nur bei ${RELIC.TAB[RELIC.clsOf(it.t)].role}</i>`:RELIC.isRelic(it.t)?'<i class="up">passt zu dieser Rolle</i>':''}</span></button>`)}).join('')||`<p class="sub">${sl.apex?'Noch kein freies Teil ab Stufe '+GEAR.APEX_R+'. Werte Ausrüstung in der Schmiede bis Stufe '+GEAR.APEX_R+' auf.':'Noch keine freie Ausrüstung. Gegner lassen sie fallen, und Brom schmiedet sie in der Schmiede im Dorf.'}</p>`}</div>
    <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {off:()=>{eqOf(o)[slot]=null;store();SFX.tap();closeModal();renderDetail()},
     eq:b=>{const u=+b.dataset.u,it=getItem(u);if(!GEAR.fits(slot,it))return;   /* Apex-Regel auch hier, nicht nur in der Liste */
       const ow=itemOwner(u);if(ow!=null){const e=eqOf(save.owned[ow]);e[e.indexOf(u)]=null}eqOf(o)[slot]=u;store();SFX.tap();closeModal();renderDetail()}})}
$('dAct').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||!det)return;const id=det.id,d=b.dataset.d;
  if(d==='tog')return toggleAct();
  if(d==='book'||d==='sp'||d==='imp'||d==='kris'||d==='sf'||d==='path'||d==='lore')return;if(d==='evo')return openEvo(det);if(d==='asc')return openAscend(det);if(d==='fuse')return openFusion(det);if(d==='hs')return openHeroStory(det);
  if(d==='pick'){if(save.team.length<5){save.team.push(id)}else detPick=true}
  else if(d==='cancel')detPick=false;
  else if(d==='lead'){save.team=[id,...save.team.filter(x=>x!==id)]}
  else if(d==='rm'){save.team=save.team.filter(x=>x!==id)}
  else if(b.dataset.slot!=null){if(b.dataset.slot==='add')save.team.push(id);else save.team[+b.dataset.slot]=id;detPick=false}
  store();SFX.tap();renderDetail()});

/* Beschwörung */
const BYR=[null,1,2,3,4,5].map(r=>r&&HEROES.filter(h=>!h.ex&&!h.cat));   /* Roster nach Grundstufe (Belohnungen, Laden). Das Tor zieht über gatePool (rates.js). */
/* Ab Patch 0.23: genau EIN Beschwörungstor (SUMMON.GATE in rates.js). Regeln, Kosten, Würfeln und Pool: gateCan/gatePull (rates.js).
   Hier nur Anzeige und Aufnahme ins Inventar. Die Übersicht der 24 Helden wird einmal gebaut (Signatur), danach nur Zahlen und Knöpfe. */
let gateSig='';
function gateInfo(){const G=RST.GROUPS;
  const own=gatePool().filter(h=>save.owned[h.id]).length;
  return`<p class="mut small c gintro">Alle ${gatePool().length} Helden · jede Entwicklungsstufe von 1★ bis ${stars(14)}, selten durch Lichtbruch oder Riss-Zug bis ${stars(20)} · Doppelte stärken den Helden.<br><b class="gown">Gesammelt: ${own} / ${gatePool().length}</b></p>
    <div class="groster">${(()=>{const LL=G.map((g,gi)=>RST.byGroup(gi)),M=Math.max(4,...LL.map(l=>l.length)),cs=M>4?` style="grid-template-columns:74px repeat(${M},minmax(0,52px))"`:'';return G.map((g,gi)=>{const L=LL[gi];return`<div class="grow"${cs}><span class="gk"><b>${g.kurz}</b><small>${g.d}</small></span>${L.map(h=>`<button type="button" data-h="${h.id}" class="${save.owned[h.id]?'own':''}" title="${esc(h.name)} · ${ELEM[h.el].n}">${tileImg(h,0)}<i class="edot" style="--ec:${ELEM[h.el].c}"></i></button>`).join('')}</div>`}).join('')})()}</div>`}   /* gleiche Spaltenzahl für alle Klassen (bis zu 5 Helden je Klasse, §108) */
/* Ratentabelle: Sonder-Züge 20★–15★ (Lichtbruch/Riss-Zug, rates.js SUMMON.RIFT) über den regulären Stufen 14★–1★. Einmal gebaut. */
const pctTxt=v=>v>=1?v.toFixed(2):v.toFixed(4).replace(/0+$/,'').replace(/\.$/,'');   /* 0.0025 bleibt 0.0025, nicht 0.003 */
function rateRows(){const R=SUMMON.RIFT,row=(r,v,x)=>`<tr${x?' class="rr"':''}><td style="color:${RAR[r].c}">${stars(r)}<br><small>${rn(r)}${x?' · '+x:''}</small></td><td style="white-space:nowrap">${pctTxt(v)} %</td><td>${RAR[r].max}</td></tr>`;
  return(R.on?`<tr class="rh"><td colspan="3">✦ Sonder-Zug: ${pctTxt(R.trigger/1e4)} % je Zug · Lichtbruch ${stars(15)}–${stars(R.lightMax)} · Riss-Zug ${stars(R.lightMax+1)}–${stars(20)}</td></tr>`+[20,19,18,17,16,15].map(r=>row(r,tierPct(r),riftName(r))).join(''):'')
    +[14,13,12,11,10,9,8,7,6,5,4,3,2,1].map(r=>row(r,tierPct(r))).join('')}   /* je Zug: tierPct (rates.js), eine Quelle für alle 20 Stufen */
function renderSummon(){const G=SUMMON.GATE,day=today();
  const sg=Object.keys(save.owned).length+'|'+gatePool().length;if(sg!==gateSig){gateSig=sg;$('bInfo').innerHTML=gateInfo();if(typeof lazyPortraits==='function')lazyPortraits($('bInfo'))}
  $('c1').textContent=G.c1;$('c10').textContent=G.c10;
  /* Gesperrte Knöpfe nennen ihren Grund in der reservierten Zeile (UI-Paket D, §104); die Gratis-Taste bleibt sichtbar (kein Sprung des Ladens) */
  const fr=stockFree(save),c1=gateCan(save,1,false,day),c10=gateCan(save,10,false,day),cF=gateCan(save,1,true,day);
  $('s1').disabled=!c1;$('s10').disabled=!c10;$('sFree').disabled=!cF;$('sFree').hidden=false;
  $('w1').textContent=c1?'':UID.gateWhy(fr,1,false,0,save.gems,G.c1);$('w10').textContent=c10?'':UID.gateWhy(fr,10,false,0,save.gems,G.c10);
  $('wF').textContent=cF?'1× täglich':UID.gateWhy(fr,1,true,save.free===day,0,0)||'Morgen wieder';
  $('starN').textContent=save.star;$('tenMin').textContent=SUMMON.ten.std;
  if(!$('rates').childElementCount)$('rates').innerHTML=rateRows();
  $('pity').innerHTML=pityHTML(fr);if(typeof portalRefresh==='function')portalRefresh()}
/* Garantie und Lager als Leisten fester Länge (UI-Paket D): nur die Füllung und die Zahlen ändern sich, die Zeilenzahl bleibt gleich */
function pityHTML(fr){const P=UID.pity(save.pity|0,SUMMON.pityAfter),K=UID.stock(stockUsed(save),STOCK.cap,10),
    bar=f=>`<span class="udbar" aria-hidden="true"><u style="transform:scaleX(${f.toFixed(3)})"></u></span>`;
  return`<div class="pr go"><span class="plb">Garantie</span>${bar(P.f)}<b>noch ${P.left}</b></div><p class="pt">Spätestens nach ${P.left} weiteren Beschwörungen erhältst du sicher mindestens einen ${SUMMON.pityMin}★-Helden.</p>
    <div class="pr ${K.st}"><span class="plb">Lager</span>${bar(K.f)}<b>${K.used} / ${K.cap}</b>${UIA.bdg(K.st==='go'?'go':'lock',K.st==='go'?'Platz':K.st==='warn'?'Knapp':'Voll')}</div>
    <p class="pt ${K.st}">${fr<1?'Lager voll – räume es im Team-Menü (Sammlung).':fr<10?`Für ein 10er fehlen ${10-fr} Plätze – räume das Lager im Team-Menü.`:`Noch ${fr} Plätze frei.`}</p>`}
$('bInfo').addEventListener('click',e=>{const h=e.target.closest('[data-h]');if(h)showDex(HEROES[+h.dataset.h])});
let altarFlash=0,gate=null,gateTimer=0,gateShow=null;
/* Tor-Öffnung (ab Patch 4.45, doorgate.js/doorgatefx.js): ab 7★ gestaffelt nach der höchsten Stufe des Zugs. Die Helden sind beim Start
   schon aufgenommen und gespeichert; die Animation ist nur Anzeige. gateFinish() beendet sie sofort (Überspringen, Verlassen der Ansicht). */
const doorOn=()=>typeof DOORFX!=='undefined'&&typeof DOOR!=='undefined';
function gateFinish(){if(!gate)return;clearTimeout(gateTimer);gateTimer=0;if(doorOn())DOORFX.reset();const f=gateShow;gateShow=null;if(f)f()}
function gateTap(){if(!gate)return;if(doorOn()&&gate.door){const r=DOORFX.skip();if(r===1){gateCue(false);clearTimeout(gateTimer);gateTimer=setTimeout(gateFinish,doorSafe(DOORFX.left()));return}}gateFinish()}
/* Die Tor-Öffnung endet über ihre eigene Uhr (drawAltar, DOORFX.left()===0); der Zeitgeber ist nur die Rückfallebene, falls nicht gezeichnet wird.
   Großzügig bemessen: bei weniger als 20 Bildern/s läuft die Animations-Uhr langsamer als die echte Zeit (dt wird begrenzt). */
const doorSafe=s=>Math.round(s*2500)+1500;
/* Klänge der Tor-Öffnung nach der Animations-Uhr (nicht mit Verzögerung vorgeplant): Überspringen und Verlassen bringen sie nicht mehr nach.
   play=false: übersprungene Zeitpunkte nur abhaken. Läuft im Bild, aber nur Vergleiche; ein Klang höchstens einmal je Zeitpunkt. */
function gateCue(play){const q=gate&&gate.cue;if(!q)return;const t=DOORFX.ST.t;while(gate.ci<q.length&&t>=q[gate.ci]){if(play){const k=gate.ck[gate.ci];if(k===0)tone(55,.35,'sine',.11,40);else if(k===1)tone(gate.best>=18?70:140,.9,'sawtooth',.06,gate.best>=18?30:70);else tone(40,1.6,'sine',.14,25)}gate.ci++}}
function summon(n,free){if(gate)return;
  const r=gatePull(save,n,!!free,today());if(!r){renderSummon();return}   /* prüft Juwelen bzw. Gratis-Tag, zieht ab, würfelt mit Garantie und Sonder-Zug */
  updGems();const res=r.map(x=>({h:x.h,tier:x.tier,rift:x.rift||'',lab:gainHero(x.h,x.tier)}));
  save.star+=n;bump('summons',n);store();
  const best=Math.max(...res.map(x=>x.tier)),pres=best>=10&&typeof TIERS!=='undefined',q=save.opt.q|0,door=doorOn()&&DOORFX.start(best,q);
  gate={t:0,best,door,pal:pres&&!door?TIERS.cfg(best).pal:null,tier:pres?best:0};altarFlash=.6;SFX.summonCharge();if(best>=5)tone(80,1.2,'sawtooth',.05,40,.6);
  if(door){const P=DOOR.plan(best,q),cue=[],ck=[];if(P.hold)for(let i=0;i<3;i++){cue.push(P.ch+P.hold*(i+.5)/3);ck.push(0)}   /* Herzschläge in der Spannung (20★) */
    if(best>=15){cue.push(P.tb-.05);ck.push(1)}if(P.lens){cue.push(P.tb);ck.push(2)}gate.cue=cue;gate.ck=ck;gate.ci=0}
  $('s1').disabled=$('s10').disabled=$('sFree').disabled=true;
  const rk=res.reduce((a,x)=>x.tier>a.tier?x:a,res[0]).rift,rname=rk?SUMMON.RIFT.name[rk]:'';
  gateShow=()=>{gate=null;altarFlash=1;
    const els=[...new Set(res.map(x=>x.h.el))],grp=[...new Set(res.map(x=>RST.groupOf(x.h).kurz))];
    modal(`<h2>${rname?rname+' · ':''}${best>=5?rn(best)+'!':best>=4?'Großartig!':'Beschwörung'}</h2><p class="sub">Tippe einen Helden an, um ihn dir anzusehen. +${n} Sternenstaub</p>
      <div class="pulls ${n===1?'one':''}">${res.map((x,i)=>`<button class="pull r${x.tier}${x.rift?' sx '+x.rift:''}" type="button" data-a="see" data-h="${x.h.id}" style="--rc:${RAR[x.tier].c};--d:${(i*.2).toFixed(2)}s;padding:0 0 6px;color:inherit;font:inherit;cursor:pointer">${gzTag(x.tier,x.h)}
        <img src="${portraitURL(formOf(x.h,tierEv(x.h,x.tier)))}" alt=""><span class="st">${stars(x.tier)}</span>${x.rift?`<i class="rbadge">${SUMMON.RIFT.name[x.rift]}</i>`:''}<b>${esc(x.h.name)}</b><em><i class="edot" style="--ec:${ELEM[x.h.el].c}"></i>${ELEM[x.h.el].n} · ${RST.groupOf(x.h).kurz}</em><em>${rn(x.tier)} · ${x.lab}</em></button>`).join('')}</div>
      ${n>1?`<p class="sub c">${els.length} Element${els.length>1?'e':''} · Rollen: ${grp.join(', ')}</p>`:''}
      <div class="acts stick"><button class="btn" data-a="x" data-focus type="button">Weiter</button></div>`,{see:b=>openDetail(HEROES[+b.dataset.h])});
    SFX.summonPop(best);res.forEach((x,i)=>setTimeout(()=>{SFX.reveal(x.tier);if(x.tier>=10&&typeof TFX!=='undefined')TFX.sound(x.tier)},i*200+300));renderSummon()};
  gateTimer=setTimeout(gateFinish,door?doorSafe(DOOR.plan(best,q).T):best>=10?3400:best>=5?2600:1900);
}
$('altar').addEventListener('click',()=>{if(gate)gateTap()});   /* Tipp auf das Tor: erst vor den Durchbruch springen, dann enthüllen. click statt pointerup: sonst landet derselbe Tipp auf der gerade erschienenen Ergebniskarte */
$('s1').addEventListener('click',()=>summon(1));$('s10').addEventListener('click',()=>summon(10));$('sFree').addEventListener('click',()=>summon(1,true));
$('shop').addEventListener('click',()=>openShop());

/* Kampf */
const cv=$('cv'),ctx=cv.getContext('2d',{alpha:false});let CD=0;{const P=CanvasRenderingContext2D.prototype,s0=P.save,r0=P.restore;ctx.save=function(){CD++;return s0.call(this)};ctx.restore=function(){if(CD>0)CD--;return r0.call(this)}}
/* Schatten-Budget: Weichzeichner (shadowBlur) sind auf Handys die teuerste Zeichenoperation. Pro Bild sind nur wenige erlaubt, der Radius ist begrenzt. */
let SBN=0;{const d=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'shadowBlur');
  Object.defineProperty(ctx,'shadowBlur',{configurable:true,get(){return d.get.call(this)},set(v){if(v>0){const mx=[14,7,0][(save.opt.q|0)]||0;if(++SBN>mx)v=0;else if(v>12)v=12}d.set.call(this,v)}})}
let FW=360,FH=400;
let RS=1,FXSLOT=0;
const FITR={W:0,H:0,d:1};   /* wiederverwendetes Ergebnis von fit(): Aufrufer entpacken es sofort, nie aufbewahren */
const fitD=()=>Math.min([1.75,1.35,1][save.opt.q|0]*RS,window.devicePixelRatio||1);
/* scharfe Heldenbilder für die Kampfgrößen vor dem ersten Bild erzeugen (CLAUDE.md §38) */
function sharpWarm(){if(typeof heroSharp!=='function'||typeof HSD==='undefined')return;const d=fitD();for(const h of heroes)if(heroSprite(h)){const im=heroSharp(h.id,HSD.w*HSPR.K*heroPos(h).s*d)||heroSprite(h);if(typeof SGLFX!=='undefined')SGLFX.warm(h,im)}}   /* Stufen-Glanz vorwärmen (§93) */
function fit(c){const r=c.getBoundingClientRect();const d=fitD();const w=Math.round(r.width*d),h=Math.round(r.height*d);
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}c._d=d;FITR.W=r.width;FITR.H=r.height;FITR.d=d;return FITR}
let sd=null,wave=0,heroes=[],foes=[],target=null,phase='idle',acting=0,chain=0,shield=0,shieldPw=0,buffT=0,buffA=0,critT=0,turn=1,fx=[],parts=[],tw=[],orbs=[],shake=0,time=0;
let sparkN=0,sparkPop=0,chainMax=0,hitstop=0,cam={z:1,x:0,y:0,tz:1,tx:0,ty:0,hold:0},chainPop=0,lastChain=0,chainCall=null;
let cut=null,intro=0,introName='',flashW=0,flashC='255,255,255',lastHit=0,autoT=0,dmgDone=0,slowmo=0,bseq=0;
let introTag='— BOSS —',introSub='',introCol='#ff9a8a';const AECOL='#2a1260';   /* Zeilen unter dem Boss-Namen (Äther-Bosse: Kreis und Titel, aether.js) */
const spd=()=>save.opt.spd||1;
const wait=ms=>new Promise(r=>setTimeout(r,ms/spd()));
function tween(o,to,ms,step){return new Promise(res=>{const fr={};for(const k in to)fr[k]=o[k];tw.push({o,fr,to,ms:ms/spd(),t:0,res,step})})}
function arcTo(h,tx,ty,ms,jh){const x0=h.ox,y0=h.oy,q={k:0};return tween(q,{k:1},ms,e=>{h.ox=x0+(tx-x0)*e;h.oy=y0+(ty-y0)*e;h.jz=Math.sin(e*Math.PI)*jh})}
function camPunch(x,y,z,hold){cam.tz=z;cam.tx=x;cam.ty=y;cam.hold=hold/spd()}
function vib(ms){try{if(save.opt.vib!==false&&navigator.vibrate)navigator.vibrate(ms)}catch(e){}}
/* UI-Paket B: Rollen-Raute, Lebenspunkte-Text, feste Tabellen und Verläufe für das Kampf-HUD (keine Zuteilung im Bild, §36) */
const roKey=h=>{const g=typeof RST!=='undefined'&&RST.groupOf(h);return g?g.k:''};
const roTag=h=>{const k=roKey(h);return k?'<i class="ubro" data-ro="'+k+'"></i>':''};
const hpTxt=v=>{v=Math.max(0,Math.ceil(v));return v<1e5?fmt(v):v<1e8?fmt(Math.floor(v/1000))+'k':fmt(Math.floor(v/1e6))+'M'};
let FLK='',FLS='#fff';                  /* Vollbild-Blitz: Farbe nur bei Wechsel als Text bauen */
const XN=['','','×2','×3','×4','×5','×6','×7','×8'];
const IMMT={};                          /* Immun-Texte je Element (höchstens 11 Schlüssel), kein Map */
const CHS=[['#fff6d2','#ffd86a','#c9962e'],['#e0f7ff','#7cd8ff','#2a7ac8'],['#ffe8ff','#e070ff','#8a2ad0'],['#fff','#ffe27a','#ff8a1a']];
let CHG=null;                           /* 4 Verläufe der Kette, einmal beim ersten drawChain gebaut */
let INTG=null,INTG_Y=-1;                /* Verlauf der Boss-Vorstellung, neu nur bei geänderter Höhe */
let CHSTR='',SPKV=-1,SPKS='';           /* Ketten- und Gleichklang-Text, neu nur bei geänderter Zahl */
const PQ=()=>[1,.7,.4][save.opt.q|0];
const RANGED={orgel:1,angel:1,glocke:1,bogen:1,armbrust:1,stab:1,buch:1,chakram:1,faecher:1,buechse:1,harfe:1,laterne:1,rissfokus:1};
const alive=a=>a.filter(x=>!x.dead);
const scale=()=>Math.min(FW/350,FH/430);
const HK=.56,FK=.72;// Größe der Figuren im Kampf (Helden / Gegner)
const HSL=[[.30,.64],[.13,.70],[.34,.78],[.15,.85],[.31,.92]];
const heroPos=h=>{const q=HSL[h.i]||HSL[0];return{x:FW*q[0]+h.ox+(h.kx||0),y:FH*q[1]+h.oy-(h.jz||0),s:scale()*HK}};
const FS=[[[.72,.80]],[[.66,.70],[.84,.86]],[[.64,.64],[.86,.76],[.66,.91]],[[.63,.62],[.87,.69],[.65,.83],[.88,.95]],[[.63,.6],[.87,.65],[.66,.77],[.88,.86],[.65,.96]]];
const BSL=[.73,.84],ASL=[[.57,.63],[.92,.66],[.56,.97],[.93,.98]];
function foeSlot(f){const n=foes.length,b=n>1&&foes.some(x=>x.boss);if(b){if(f.boss)return BSL;let k=0;for(const x of foes){if(x===f)break;if(!x.boss)k++}return ASL[k%4]}return(FS[Math.min(5,n)-1]||FS[0])[Math.min(f.i,4)]}
/* Riesen (f.sz>1, Großjagd) rücken je Größenstufe etwas zur Mitte, damit Leiste und Anzeige im Bild bleiben */
const GIANT_X=.16;
function foePos(f){const q=foeSlot(f);return{x:FW*(q[0]-(f.sz-1)*GIANT_X)+f.ox+(f.kx||0),y:FH*q[1]+f.oy,s:scale()*(f.hero?HK:FK*(f.boss?1.55:f.elite?1.3:1.12))*f.sz}}
const PIM=new Map();function pimg(h){const u=portraitURL(h,true);let im=PIM.get(u);if(!im){im=new Image();im.src=u;PIM.set(u,im)}return im}
/* Zustands-Anzeige (Patch 4.8, Issue #9, CLAUDE.md §58): die Tabelle der Zustände, die Reihenfolge und die Marken je Wesen stehen in statusview.js (SV), das Zeichnen in statusviewfx.js (SVFX).
   Hier werden nur die Zähler angemeldet: der Fluch zeigt seine Stapel (☾×3, nur bei laufendem Fluch, Patch 4.7), das Schild seine Treffer, die Wut ihre Stufe. Ohne Helden-Namen. */
const STI=SV.STI;
SV.link('fluch',x=>ABIL.curseOf(x));SV.link('shld',x=>x.shc|0);SV.add('wut','💢','Wut','#ff6a4a',h=>h.wutOn&&h.wut>0?h.wut:0);SV.add('pz','⛨','Schlackepanzer','#ff9a3a',f=>f.pz|0);
const stIcons=x=>SV.text(x);
const GOODST=Object.fromEntries(SV.KEYS.filter(SV.isGood).map(k=>[k,1]));
const ELST={glut:'brand',hain:'gift',sturm:'lahm',flut:'lahm',schatten:'fluch',licht:null,frost:'frier',erde:'brk',zeit:'verz',aether:'aeth',seuche:'seuche'};

function makeHeroes(){const lid=ABIL.leaderId(save.team),ldr=lid!=null?HEROES[lid]:null,ler=ldr?effR(ldr):0,td=save.team.map(id=>HEROES[id]),rule=sd.rule||{},lo=lid!=null?save.owned[lid]:null,lax=lo&&lo.eq?GEAR.apexFx(GEAR.worn(lo.eq,getItem)):GEAR.APX0;   /* lax: Apex-Teil des Anführers (Krone) */
  const BP=bondPlan(save.team);BTP=BP;BTU=BP.trips.map(()=>0);
  heroes=save.team.map((id,i)=>{const B=HEROES[id],b=fm(B),s=stats(B),so=soulOn(B)?soulOf(B).t:'';
    const u={...b,i,lv:s.lv,mhp:s.hp,atk:s.atk,def:s.def,crit:s.crit,gm:s.gm,gauge:0,ug:0,acted:false,dead:false,ox:0,oy:0,jz:0,kx:0,lean:0,hurt:0,koA:0,tr:[],isHero:true,st:{},soul:so,guts:so==='guts',kl:klOf(id),er:effR(B)};
    u.aa=typeof AEAU!=='undefined'?AEAU.on(save.twr.ae,id):0;   /* Äther-Aura (aeaura.js): nur Anzeige, einmal bei Kampfbeginn */
    if(ABIL.wutOf(B)){u.wut=0;u.wutOn=1}{const l=ABIL.lsOf({...B,er:u.er});if(l)u.ls=l}   /* Berserker: Wut und Lebensraub aus den Fähigkeitsdaten */
    u.gx=GEAR.fxOf(eqBonus(id));if(u.gx.spd)u.gauge=Math.max(u.gauge,u.gx.spd);{const eo=save.owned[id];u.rl=RELIC.pick(eo&&eo.eq?GEAR.worn(eo.eq,getItem):null,u.role);u.rc=0;u.rres=0;
      const ax=eo&&eo.eq?GEAR.apexFx(GEAR.worn(eo.eq,getItem)):GEAR.APX0;u.pw=ax.pw;   /* Apex: Phasenwacht */
      if(ax.tw&&sd.kind==='tower'){const p=GEAR.apexTower(sd.twF,ax.tw);if(p){u.atk*=1+p/100;u.mhp=Math.round(u.mhp*(1+p/100))}}}   /* Apex: Ätherturm-Siegel */   /* Klassen-Relikt (relics.js) */   /* Ausrüstungs-Bausteine (gear.js) */
    {const rk=ASC.rankOf(save.owned[id],u.er);ASC.initUnit(u,rk);if(rk){u.kl+=ASC.klBonus(rk);u.gauge=Math.max(u.gauge,ASC.startGauge(rk));u.atk*=ASC.synMul(rk,td.filter(x=>x.id!==id&&x.el===B.el).length)}}   /* Aufstieg über 14 (ascend.js) */
    ABIL.applyAura(u,B,ldr,ler,td,mult,lax.cr?GEAR.APX.crown:1,lax.cr);   /* Anführer-Bonus über den gemeinsamen Fähigkeits-Kern (abilities.js) */
    bondApply(u,BP);   /* Resonanz und Seelenband (bonds.js, §113): einmal je Kampf, ersetzt den alten Paar-Bund (+15 %) */
    if(so==='start')u.gauge=50;{const o=save.owned[id]||{};const T=o.tal!=null?getTal(o.tal):null;if(T){u.tal={e:T.e,v:T.v};if(T.e==='start')u.gauge=Math.max(u.gauge,T.v)}if(o.a2&&u.er>=6)u.art=art2(u.art);u.spa=1+SOUL.bonus('art',(o.sn||{}).art)}if(rule.k==='swift')u.gauge=sd.prs?Math.max(u.gauge,sd.prs.start):100;if(rule.k==='bless')u.dm=B.el===rule.el?1.5:.7;
    if(sd.dr)ABT.unit(u,sd.dr,BP);   /* Tagesregel der Tages-Dungeons (abenteuer.js, §116): Startleiste, Resonanz-Marke; einmal je Kampf */
    if(sd.bon){const q=sd.bon;u.atk*=q.atk;u.def*=q.def;u.mhp=Math.round(u.mhp*q.hp);u.crit+=q.crit;u.gm*=q.gm;u.gauge=Math.max(u.gauge,q.g0);u.ug=Math.max(u.ug,q.ug0)}   /* Lauf-Faktoren aus endgamerules.js (§124): einmal je Kampf */
    u.hp=u.mhp;if(sd.hpc&&sd.hpc[id]!=null){u.hp=Math.round(u.mhp*sd.hpc[id]);if(u.hp<=0){u.hp=0;u.dead=true}}if(sd.gc&&sd.gc[id]!=null)u.gauge=Math.max(u.gauge,sd.gc[id]);if(sd.ugc&&sd.ugc[id]!=null)u.ug=Math.max(u.ug,sd.ugc[id]);   /* Lauf-Werte vom vorigen Kampf (§124): Leben, Leiste, Ultra-Leiste */
    pimg(b);return u});TSO.apply(heroes,save.twr.buf,Date.now());{const rs=RELIC.resonance(heroes);for(const u of heroes)if(u.rl){u.rres=rs[u.role]|0;if(u.rres)u.gauge=Math.max(u.gauge,RELIC.RES.start*u.rres)}}   /* Resonanz: mehrere Helden derselben Rolle mit passendem Relikt */if(typeof ASCFX!=='undefined'){ASCFX.reset();ASCFX.warm(heroes);if(typeof AURFX!=='undefined')AURFX.warm(heroes)}if(typeof WINGFX!=='undefined')WINGFX.warm(heroes)}
function mkFoe(d,i){const g=sd.g;
  if(d.hero){const H=formOf(d.hero,d.ev||0);return{sz:d.sz||1,hero:H,type:'hero',el:H.el,i,r:30,name:H.name,mhp:d.hp,hp:d.hp,atk:d.atk,def:d.def,crit:.1,gauge:d.g0|0,art:H.art,dead:false,alpha:0,ox:0,oy:-24,flash:0,st:{}}}
  const B=FOES[d.t],bz=(d.boss||d.named)&&d.t!=='glim',ez=bz?Math.min(1,.55+.45*(g-1)/3):1,nh=bz?800/B.hp:1,na=bz?90/B.atk:1,m=(d.named?3:d.boss?2.4:d.elite?1.7:1)*nh*ez,metal=d.t==='glim';
  const f={sz:d.sz||1,type:d.t,el:d.el,boss:!!d.boss,named:!!d.named,elite:!!d.elite,i,r:B.r,name:d.named?'★ '+d.nm:(d.boss?'★ ':'')+(metal?B.n:B.nf||ELEM[d.el].n+B.n),
    mhp:metal?B.hp:Math.round(B.hp*g*m),atk:B.atk*(metal?Math.sqrt(g):g)*1.2*(d.named?.8:d.boss?.85:d.elite?1.15:1)*(metal?1:foeAtkK(g))*na*ez,def:B.def*Math.sqrt(g),dead:false,alpha:0,ox:0,oy:-24,flash:0,st:{},metal,flee:metal?3:0};
  if(sd.hpm&&f.boss)f.mhp=Math.round(f.mhp*sd.hpm);if(sd.hpAbs&&f.boss)f.mhp=sd.hpAbs;
  if(d.sp)TSO.shape(f,d.sp);   /* Sonder-Monster im Endlosen Turm (tso.js) */
  if(d.ae&&typeof AETH!=='undefined'){AETH.shape(f,d.ae,sd.twF);if(typeof AEFX!=='undefined')AEFX.body(f);if(d.aeu&&typeof AEU!=='undefined')AEU.shape(f)}   /* Äther-Boss ab Etage 6000 (aether.js): Kreis, Farben, Zeichen; Körper-Verweis einmal hier, nicht im Bild */
  if(typeof SBOSS!=='undefined'&&SBOSS.has(d.t)){f.sb=1;f.sbN=0;f.sbCut=0;f.sbA='idle';f.sbT=0}   /* Sprite-Boss (sboss.js) */
  if(sd.prs&&!metal){f.mhp=Math.round(f.mhp*sd.prs.hp);f.atk*=sd.prs.atk;f.prsA=sd.prs.atk}   /* Turmdruck ab Etage 250 (tower.js press, §114) */
  f.hp=f.mhp;if(sd.wb&&f.boss){const W=sd.wbS||save.wb;f.mhp=W.mhp;f.hp=W.hp||W.mhp;f.atk*=MODES.WB.atkK}
  if(sd.bossF>0&&f.boss){f.hp=Math.max(1,Math.round(f.mhp*Math.min(1,sd.bossF)));f.ph=sd.bossPh|0;f.phW=f.ph}   /* Boss-Stand vom vorigen Trupp (§124): Leben und gezeigte Phasen */
  if(f.boss&&!metal){f.cdM=d.named?3:4;f.cd=f.cdM}
  if(d.trial){f.trial=1;f.cdM=f.cd=d.tcd||3;f.tim=d.tim||.5}   /* Wächterprüfung: Verheerung alle tcd Runden, Elementschild ab tim Leben (Stufen I–V: jagdwacht.js, §117) */
  if(sd.dg2)DG2.foe(sd.dg2,f);   /* Tages-Dungeons Slice 2 (dungeon2.js, §129): Schlackepanzer */
  if(sd.rule&&sd.rule.k==='rage')f.atk*=1.4;return f}
function spawnWave(){foes=sd.waves[wave].map(mkFoe);foes.forEach(f=>tween(f,{alpha:1,oy:0},450));target=foes[0];planIntents();
  const b=foes.find(f=>f.boss);if(b){intro=1.9;introName=b.name.replace('★ ','');introTag=b.aeU?'— ÄTHER-ULTRA —':b.ae?'— ÄTHER · KREIS '+AETH.rom(b.aeR)+' —':'— BOSS —';introSub=b.ae?b.aeT:'';introCol=b.ae?'#7cf3ff':'#ff9a8a';tone(70,1.4,'sawtooth',.05,45)}}
function buildParty(){
  const lid=ABIL.leaderId(save.team);   /* derselbe Anführer wie in makeHeroes: erster belegter Platz im Team */
  $('party').innerHTML=heroes.map(h=>{const isL=lid!=null&&save.team[h.i]===lid;return`<div class="card${h.er>=10?' tp'+h.er:''}${isL?' isl':''}" role="button" tabindex="0" id="c-${h.i}" style="--rc:${RAR[h.er].c}" aria-label="${esc(h.name)}${isL?' (Anführer)':''} angreifen">${gzTag(h.er,h)}
    <img src="${portraitURL(h)}" alt=""><span class="lv">Lv ${h.lv}</span>${isL?'<span class="ldr" title="Anführer">★</span>':''}<span class="sts"></span><span class="nm">${esc(h.name)}</span>${h.asc?`<span class="ascb" title="${ASC.label(h.asc)}">${'◆'.repeat(h.asc)}</span>`:''}
    <div class="bars"><div class="hp"><i></i><em></em></div><div class="gg"><i></i>${h.er>=5?'<b></b>':''}</div>${h.er>=6?'<div class="ug"><i></i></div>':''}</div><button class="art" type="button">KUNST</button></div>`}).join('');
  heroes.forEach(h=>{const el=$('c-'+h.i);
    el.addEventListener('click',e=>{if(el._sw){el._sw=0;return}if(!e.target.closest('.art'))heroAct(h,0)});
    el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();heroAct(h,bestMode(h))}else if(e.key==='ArrowDown'){e.preventDefault();heroGuard(h)}});
    el.addEventListener('pointerdown',e=>{el._py=e.clientY;el._px=e.clientX;el._sw=0});
    el.addEventListener('pointermove',e=>{if(el._py==null)return;const dy=e.clientY-el._py;if(dy>26&&Math.abs(e.clientX-el._px)<dy){el._py=null;el._sw=1;heroGuard(h)}});
    for(const ev of['pointerup','pointercancel','pointerleave'])el.addEventListener(ev,()=>{el._py=null});
    el.querySelector('.art').addEventListener('click',e=>{if(el._sw){el._sw=0;e.stopPropagation();return}heroAct(h,bestMode(h,1))})});
}
const bestMode=(h,min)=>h.er>=6&&h.ug>=100?2:h.er>=5&&h.gauge>=200?3:h.gauge>=100?1:(min||0);
const TEMPO={dolche:0,katana:40,bogen:50,schwert:90,stab:100,speer:110,armbrust:120,buch:120,sense:150,schild:170,axt:190,grossschwert:230,hammer:270,kette:160,chakram:90,peitsche:70,faecher:60,klauen:30,harfe:120,laterne:140,buechse:100,glefe:200,zwillinge:20,anker:260,schirm:170,orgel:130,angel:60,glocke:150,schluessel:110,rissfokus:110};
const TEMPN=w=>{const t=TEMPO[w]||0;return t<=50?'sehr schnell':t<=120?'schnell':t<=190?'mittel':'langsam'};
function heroGuard(h){if(phase!=='player'||h.dead||h.acted)return;h.acted=true;h.guard=1;SFX.guard();const q=heroPos(h);float(q.x,q.y-88*q.s,'Abwehr!','#9ad8ff',16);burst(q.x+18*q.s,q.y-34*q.s,'#9ad8ff',10,90);tone(700,.09,'triangle',.03,900);vib(12);bump('guard');syncCards();after()
}
function syncCards(){for(const h of heroes){const el=$('c-'+h.i);if(!el)continue;
  el.querySelector('.hp i').style.width=Math.max(0,h.hp/h.mhp*100)+'%';el.querySelector('.hp').classList.toggle('low',h.hp/h.mhp<.3);
  const hv=Math.ceil(h.hp);if(el._hpv!==hv){el._hpv=hv;el.querySelector('.hp em').textContent=hpTxt(hv)}   /* Lebenspunkte als Zahl, nur bei Änderung geschrieben */
  el.querySelector('.gg i').style.width=Math.min(100,h.gauge)+'%';const gb=el.querySelector('.gg b');if(gb)gb.style.width=Math.max(0,h.gauge-100)+'%';const u=el.querySelector('.ug i');if(u)u.style.width=Math.min(100,h.ug)+'%';
  const ult=h.er>=6&&h.ug>=100,ms=!ult&&h.er>=5&&h.gauge>=200,ab=el.querySelector('.art');ab.textContent=ult?'ULTRA':ms?'MEISTER':'KUNST';ab.classList.toggle('u',ult);ab.classList.toggle('m',ms);el.classList.toggle('master',ms&&!h.dead);el.classList.toggle('grd',!!h.guard&&!h.dead);el.classList.toggle('ovl',h.ovT>0&&!h.dead);
  el.classList.toggle('ready',(h.gauge>=100||ult)&&!h.dead);el.classList.toggle('done',h.acted&&!h.dead);el.classList.toggle('ko',h.dead);
  SVFX.card(el,h)}

  $('wave').textContent=sd?(sd.capN?`Runde ${Math.min(turn,sd.capN)}/${sd.capN}`:sd.bossOpen?`Runde ${turn} · ${MODES.BOSS.hint}`:`Welle ${wave+1}/${sd.waves.length}`):'';
  $('hint').textContent=phase==='player'?(turn===1&&wave===0&&sd.L<=3&&sd.kind==='main'?'Tippe deine Helden an, um anzugreifen':''):phase==='enemy'?'Gegner greifen an …':'';
  $('bAuto').classList.toggle('on',!!save.opt.auto);$('bAuto').setAttribute('aria-pressed',!!save.opt.auto);$('bSpd').textContent=spd()+'×';$('bSpd').classList.toggle('on',spd()>1);
}
function banner(txt,col,tier){const b=$('banner');b.textContent=txt;b.style.setProperty('--bc',col||'#c9921a');b.dataset.t=tier|0;b.classList.remove('go');void b.offsetWidth;b.classList.add('go')}
const float=(x,y,txt,col,size)=>{let yy=y;for(let i=0;i<3;i++)for(const o of fx)if(o.txt&&o.t<.45&&Math.abs(o.x-x)<54&&Math.abs(o.y-yy)<19)yy-=20;fx.push({x,y:yy,txt,col,size:size||22,t:0})};
function burst(x,y,col,n,sp){n=Math.ceil(n*PQ());for(let i=0;i<n;i++){const a=Math.random()*6.283,v=sp*(.3+Math.random());parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,l:.6+Math.random()*.5,col,r:1.5+Math.random()*2.5})}}
function souls(x,y,col,n){n=Math.ceil(n*PQ());for(let i=0;i<n;i++)parts.push({x:x+(Math.random()-.5)*40,y:y+(Math.random()-.5)*30,vx:(Math.random()-.5)*20,vy:-40-Math.random()*70,l:.7+Math.random()*.6,col,r:1.5+Math.random()*2,fl:1})}
function gain(h,v){if(h.dead||h.st.fluch||h.st.aeth)return;const tk=sd&&sd.prs?sd.prs.gk:1;h.gauge=Math.min(h.er>=5?200:100,h.gauge+v*h.gm*(h.m?h.m.gm:1)*tk);if(h.er>=6)h.ug=Math.min(100,h.ug+v*h.gm*.32*tk)}
/* pw = Kunstkraft des Wirkenden (ABIL.pwr), nur bei Künsten gesetzt; ohne pw gelten die Grundwerte. Kraft und Schildtreffer liegen je Ziel (x.sp, x.shc), Regeln in ABIL.POW. */
function debuffN(x){let n=0;for(const k in x.st)if(x.st[k]>0&&!GOODST[k])n++;return n}
function addSt(x,k,n,pw){if(!k||x.dead||(x.isHero&&(x.soul==='pure'||(x.st.rein>0))&&!GOODST[k])||x.metal)return;const was=x.st[k]>0;x.st[k]=Math.max(x.st[k]||0,n);if(k==='stun'&&typeof ATKFX!=='undefined')ATKFX.stun(x);
  if(pw){const sp=x.sp||(x.sp={});sp[k]=was?Math.max(sp[k]||0,pw):pw}else if(!was&&x.sp)x.sp[k]=0;
  if(k==='shld'){const c=ABIL.shieldHits(pw);x.shc=was?Math.max(x.shc||1,c):c}
  if(!was){const p=x.isHero?heroPos(x):foePos(x);float(p.x,p.y-(x.isHero?90:100)*p.s,STI[k][1]+'!',STI[k][2],15)}}
function strike(att,def,k,elem){
  const m=mult(elem||att.el,def.el),so=att.soul||'',crit=Math.random()<(att.crit||.08)+(att.isHero&&critT>0?att.crit:0)+(att.m?att.m.crit:0);
  const cm=att.isHero?Math.min(2.5,1+.08*chain):1,bf=att.isHero&&buffT>0?1+buffA:1;
  const tb=att.isHero&&att.er>=TURBO.er,PR=!att.isHero&&def.isHero&&sd&&sd.prs?sd.prs:null,dd=(def.m?def.def*def.m.def:def.def)*(tb?1-TURBO.pen:1)*(PR?1-PR.pen:1),red=(!att.isHero&&!att.hero)?att.atk/(att.atk+dd):100/(100+dd);
  let d=att.atk*(.9+Math.random()*.2)*m*cm*bf*(crit?(so==='crit'?1.75:1.5)+(att.gx?att.gx.crd:0):1)*k*red;
  let ps=1,sq=1;if(PR){const a0=att.atk/(att.prsA||1),w=def.mhp*PR.wnd*k;ps=d*(att.hero?a0*100/(100+dd/(1-PR.pen)):a0*a0/(a0+dd/(1-PR.pen)))/(att.atk*red)/(d+w)/PKX;d+=w}   /* Turmdruck: Durchschlag (oben) und Wundstoß gegen hohe VER/LP, beides vor dem Schutz (§114); ps = Anteil des Treffers ohne jeden Druck (Angriffs-Zuschlag und Todeswut prsA, Seiten- und Phasen-Wucht PKX aus foeAttack); Helden-Gegner (Arena, §116) rechnen mit ihrer eigenen Formel 100/(100+VER) */
  if(sd&&sd.field&&(elem||att.el)===sd.field)d*=1.2;if(def.st&&def.st.brk>0)d*=1+ABIL.markBonus('brk',def.sp&&def.sp.brk);if(def.st&&def.st.aeth>0)d*=1+ABIL.markBonus('aeth',def.sp&&def.sp.aeth);let rf=1;if(def.isHero&&def.guard)rf*=.5;if(def.isHero&&def.er>=TURBO.er)rf*=TURBO.tough;if(def.isHero&&def.st&&def.st.wall>0)rf*=.7;if(def.isHero&&def.bdr)rf*=1-def.bdr;if(def.imm&&(elem||att.el)===def.imm)d*=.1;
  if(att.isHero){if(tb&&def.boss)d*=TURBO.boss;if(att.ovT>0)d*=ASC.ovMul(att);const tl=att.tal;if(tl){if(tl.e==='boss'&&def.boss)d*=1+tl.v/100;if(tl.e==='weak'&&m>1)d*=1+tl.v/100;if(tl.e==='crit'&&crit)d*=1+tl.v/150;if(tl.e==='conv'&&m<1)d*=WIS.convMul(m,tl.v)}if(att.dm)d*=att.dm;if(att.wutOn)d*=ABIL.wutMul(att);if(so==='boss'&&def.boss)d*=1.25;if(so==='weak'&&m>1)d*=1.2;if(def.intent&&def.intent.k==='guard'&&phase==='player')d*=def.sbCut?1-def.sbCut:.5}
  else{if(shield>0){const sc=ABIL.shieldCut(shieldPw),sk=PR?(sd.prsShb?Math.min(PR.shk,TOWER.MODS.shb.shk):PR.shk):1;rf*=1-sc*sk;if(PR)sq=(1-sc)/(1-sc*sk)}if(def.tal&&def.tal.e==='guard')rf*=1-def.tal.v/100;if(att.st&&att.st.fluch)rf*=.7;if(att.st&&att.st.sog>0)rf*=1-ABIL.sogCut()}
  if(sd&&sd.dr){if(att.isHero)d*=ABT.heroK(sd.dr,att,turn);else if(def.isHero){d*=ABT.foeK(sd.dr,turn);rf*=1-ABT.ward(sd.dr)}}   /* Tagesregel (§116): Fenster und Fokus nach Runde der Welle; Schutz zählt zum Deckel darunter (nie unter 25 %) */
  if(att.isHero&&def.pzM)d*=DG2.armorK(def);   /* Funken-Schmelze (§129): Panzer 30 %, gebrochen 125 % */
  if(att.m)d*=att.m.atk*att.m.dmg;if(def.m){if(def.isHero)rf*=def.m.taken;else d*=def.m.taken}
  d*=def.isHero?Math.max(BONDS.CFG.drFloor,rf):rf;   /* Schutz zusammen (Band, Resonanz, Schild, Abwehr, Mauer, Talisman, Zähigkeit, Zustände): erlittener Schaden nie unter 25 % (§113) */
  if(PR&&def.mhp>0){const fl=BONDS.CFG.drFloor;d=Math.max(def.shbX>0?0:d*ps*Math.max(fl,rf*sq)/Math.max(fl,rf),Math.min(d,def.mhp*PR.cap))}   /* Turmdruck: der Druck hebt keinen Treffer über 70 % der Max-LP (kein neuer One-Shot); Referenz = derselbe Treffer ohne Druck, auch mit vollem Schild (sq) und mit den Block-Treffern, die Schildbruch genommen hat (shbX: ohne Druck geblockt); ohne Druck bleibt er, wie er war (§114) */
  if(def.metal)d=crit?2:1;
  return{d:Math.max(1,Math.round(d)),m,crit}}
function spawnOrb(x,y,k){const tg=alive(heroes);if(!tg.length)return;const a=Math.random()*6.283;orbs.push({x,y,vx:Math.cos(a)*120,vy:Math.sin(a)*120-60,k,t:0,h:tg[Math.random()*tg.length|0]})}
function killFoe(f,p,col){SFX.die();f.hp=0;f.dead=true;f.cs=0;burst(p.x,p.y-30*p.s,col,30,200);souls(p.x,p.y-30*p.s,col,16);hitstop=Math.max(hitstop,.07);f.die=0;tween(f,{die:1},520);tween(f,{alpha:0},560);if(target===f)target=alive(foes)[0]||null;
  if(!f.fled){bump('kills');save.fdex[f.type]=(save.fdex[f.type]||0)+1;if(f.boss)bump('bosses');for(let i=0;i<(f.boss?6:2);i++)spawnOrb(p.x,p.y-30*p.s,'gc');
    if(f.metal)sd.glimK=(sd.glimK||0)+1}}
/* Berserker (Patch 4.6, Issue #14): Lebensraub und Wut. Zahlen und Deckel stehen in abilities.js (lsOf, wutMul, wutAdd, LIM); hier nur die Wirkung im Kampf. */
function lifesteal(h,d){if(h.dead||(sd.rule&&sd.rule.k==='noheal'))return;const g=Math.min(h.mhp-h.hp,Math.round(d*h.ls));if(g>0){h.hp+=g;const q=heroPos(h);float(q.x+14*q.s,q.y-74*q.s,'+'+fmt(g),'#ff7a9a',12)}}
function gainWut(h){const n=ABIL.wutAdd(h),q=heroPos(h);float(q.x-12*q.s,q.y-98*q.s,'WUT '+n,'#ff6a3a',13)}
function hitFoe(h,f,k,o){o=o||{};
  if(!f||f.dead)return null;const r=strike(h,f,k*(o.sync?1.3:1)),p=foePos(f),E=ELEM[h.el];
  dmgDone+=Math.min(r.d,f.hp);if(h.ls)lifesteal(h,Math.min(r.d,f.hp));f.hp-=r.d;f.flash=ANIM.foeFlash(SKX.kind(),r.crit);chain++;if(chain>chainMax)chainMax=chain;if(sd.dg2)dg2Hit(f,r);   /* Slice 2 (§129): Panzerbruch, Konter, Kisten */
  if(h.tal&&h.tal.e==='hban')f.hcut=Math.max(f.hcut||0,h.tal.v/100);   /* Taktik-Talisman (weltinsel.js, §118): Heilung des Ziels sinkt bis Kampfende */
  if(r.crit&&STUNW[h.w]&&!o.nost&&f.hp>0&&!f.metal&&Math.random()<(f.boss?.15:.35)){addSt(f,'stun',1);f.intent={k:'stun'}}
  if(f.trial&&f.hp>0){if(!f.imm&&f.hp<f.mhp*(f.tim||.5)){f.imm=ELS.find(e=>mult(e,f.el)>1)||ELS[(ELS.indexOf(f.el)+3)%6];banner(`Schild gegen ${ELEM[f.imm].n}!`,ELEM[f.imm].d);burst(p.x,p.y-40*p.s,ELEM[f.imm].c,30,200)}
    if(!f.ends&&f.hp<f.mhp*.25){f.ends=1;f.endPend=1;banner('Endschlag naht!','#5a0010');tone(60,1,'sawtooth',.05,40)}}
  if(f.imm&&h.el===f.imm&&f.hp>0)float(p.x-26,p.y-(f.r*1.6+36)*p.s,'Immun!','#c8c8d8',13);
  if(f.boss&&!f.rage&&f.hp>0&&f.hp<f.mhp*.5){f.rage=1;Music.boost(2);f.atk*=1.3;if(f.cdM){f.cdM=Math.max(2,f.cdM-1);f.cd=Math.min(f.cd,f.cdM)}banner(f.name.replace('★ ','')+' wird wütend!','#8a1020');shake=Math.max(shake,12);tone(90,.8,'sawtooth',.05,60);burst(p.x,p.y-40*p.s,'#ff3a3a',30,220)}const kb=ANIM.kick(SKX.kind(),r.crit)*p.s*(f.boss?.4:1);f.kx=kb;tween(f,{kx:0},240);
  const hk=HF.kindOfHit(r),pl=HF.plan(hk,ANIM.hit(SKX.kind(),r.crit),ANIM.shake(SKX.kind(),r.crit),chain);if(pl.zoom>1)camPunch(p.x,p.y-40*p.s,pl.zoom,pl.punch);if(pl.vib)vib(pl.vib);if(chain>(save.stat.chain||0))save.stat.chain=chain;
  if(!o.nofx&&!SKX.slash(h,f,p,r.crit))fx.push({slash:1,x:p.x,y:p.y-30*p.s,col:E.c,t:0,a:Math.random()*3});burst(p.x,p.y-30*p.s,E.c,r.crit?10:6,140);
  float(p.x+(Math.random()-.5)*34,p.y-(f.r*1.6+20)*p.s,fmt(r.d),HF.NCOL[hk],pl.size);
  if(HF.canTag(f,hk,time))float(p.x,p.y-(f.r*1.6+(r.crit?48:32))*p.s,HF.TXT[hk],HF.TCOL[hk],HF.TSZ[hk]);if(pl.fx>=0)HFX.spawn(pl.fx,p.x,p.y-34*p.s,HF.TCOL[hk],54*p.s);
  if(o.sync){sparkN++;sparkPop=1;for(let i=0;i<2;i++)spawnOrb(p.x,p.y-30*p.s,i&&Math.random()<.5?'hc':'bc');float(p.x,p.y-104*p.s,'Gleichklang!','#7cf3ff',17);fx.push({spark:1,x:p.x,y:p.y-30*p.s,t:0});SFX.sync();bump('sync')}
  SFX.hitW(h.w,r.crit);SKX.hit(f,p,r.crit);hitstop=HF.stopAdd(hitstop,pl.stop);shake=HF.shakeAdd(shake,pl.shake);
  if(!f.metal&&f.hp>0)for(let i=0;i<(r.crit?2:1)+Math.min(3,Math.floor(chain/6));i++)spawnOrb(p.x,p.y-30*p.s,Math.random()<.78?'bc':'hc');
  if(o.st&&f.hp>0&&Math.random()<.4){addSt(f,o.st,2);vfxE('debuff',h,f)}
  if(f.boss&&!f.ph2&&f.hp>0&&f.hp<=f.mhp*.5&&!sd.wb){f.ph2=1;Music.boost(2);f.atk*=1.35;banner(f.name.replace('★ ','')+' erzürnt!','#8a1020');shake=12;burst(p.x,p.y-40*p.s,'#ff3a3a',40,240);
    if(f.named&&foes.length<4){const pool=POOL.slice(0,5),nf=mkFoe({t:pool[Math.random()*pool.length|0],el:f.el},foes.length);nf.mhp=nf.hp=Math.round(nf.mhp*1.3);foes.push(nf);tween(nf,{alpha:1,oy:0},450)}}
  if(f.hp<=0)killFoe(f,p,E.l);
  return r}
const pickTarget=()=>(target&&!target.dead)?target:alive(foes)[0];
async function heroAct(h,mode){
  if(phase!=='player'||h.dead||h.acted)return;
  if(mode===2&&!(h.er>=6&&h.ug>=100))mode=h.gauge>=100?1:0;
  if(mode===3&&!(h.er>=5&&h.gauge>=200))mode=h.gauge>=100?1:0;
  if(mode===1&&h.gauge<100)mode=0;
  if(mode&&sd.rule&&sd.rule.k==='noart'){mode=0;const q=heroPos(h);float(q.x,q.y-90*q.s,'Versiegelt','#c8c8d8',14)}
  h.acted=true;acting++;if(h.wutOn)gainWut(h);syncCards();const hp0=heroPos(h);
  if((h.st.lahm||h.st.frier||h.st.verz)&&Math.random()<.5){float(hp0.x,hp0.y-88*hp0.s,h.st.frier?'Eingefroren!':h.st.verz?'Zeitriss!':'Gelähmt!',h.st.frier?'#9ad8ff':h.st.verz?'#5ee8d0':'#ffe066',15);await wait(260)}
  else if(mode===2){h.ug=0;bump('arts');await doUlt(h)}
  else if(mode===3){h.gauge-=200;bump('arts');bump('master');SFX.master();await doArt(h,1)}
  else if(mode===1){h.gauge-=100;bump('arts');SFX.art();await doArt(h)}
  else{const f=pickTarget();if(f){const fp=foePos(f),b0=heroPos(h),s=b0.s,rg=RANGED[h.w];
    if(rg){ANIM.start(h,1);h.lean=-.12;await tween(h,{ox:14*s},110);const fp2=foePos(f);fx.push({k:'proj',w:h.w,x0:b0.x+24*s,y0:b0.y-44*s,x1:fp2.x,y1:fp2.y-f.r*.9*fp2.s,col:ELEM[h.el].c,t:0,d:.17});h.lean=.1;await wait(160)}
    else{ANIM.start(h,1);h.lean=-.2;await tween(h,{ox:-8*s},90);h.lean=0;h.dash=1;await arcTo(h,fp.x-(f.r*fp.s*.85+24*s)-(b0.x-h.ox),fp.y+3-(b0.y-h.oy),230,40*s);h.dash=0;h.lean=.32;tween(h,{lean:0},200)}
    ANIM.start(h,rg?3:2);if(TEMPO[h.w])await wait(TEMPO[h.w]);
    const now=performance.now(),sync=ANIM.spark(now-lastHit);lastHit=now;
    const tg=pickTarget(),r=hitFoe(h,tg,1,{sync});if(r&&tg&&!tg.dead)fx.push({k:'syncw',f:tg,t:0,d:.38});if(r)gain(h,22+(r.m>1?10:0)+(r.crit?6:0)+(sync?10:0));
    if(r&&h.role==='spd'&&Math.random()<.25&&pickTarget()){await wait(110);const q=heroPos(h);float(q.x,q.y-92*q.s,'Doppelschlag!','#9ff6ff',14);hitFoe(h,pickTarget(),.6,{})}
    {const xa=r?ABIL.aspdHits(h):0;for(let i=0;i<xa&&pickTarget();i++){await wait(ABIL.LIM.aspd.gap);if(!i){const q=heroPos(h);float(q.x,q.y-104*q.s,'Angriffstempo ×'+(xa+1),'#ff5a6a',14)}hitFoe(h,pickTarget(),ABIL.LIM.aspd.k,{})}}   /* Nachschläge aus dem Angriffstempo (§110): fester Deckel LIM.aspd.hits, keine Leiste, keine Zusatzaktion */
    if(rg){await tween(h,{ox:0,lean:0},180)}else{await wait(70);h.dash=1;await arcTo(h,0,0,260,26*s);h.dash=0}}}
  acting--;syncCards();after()}
async function doCut(h,ult,ms){const lgd=!ult&&!ms&&LEG.ok(h),kd=ult?'ult':ms?'ms':lgd?'leg':isSig(h)?'sig':(h.art.t==='heal'?'heal':(h.art.t==='guard'||h.art.t==='buff')?'buff':'art');cut={h,kind:kd,t:0,d:ult?1.7:ms?1.45:lgd?.95:isSig(h)?1.35:h.er>=5?1.05:.85,ult,ms,sig:!ult&&isSig(h),leg:lgd,name:ABIL.nameOf(h,kd)||(ult?ULTN[h.el]:lgd?LEG.name(h.el):isSig(h)?SIGN[h.el]:h.art.n)};SKX.begin(h,kd,cut.name);await wait(cut.d*1000*(ult?.92:.8))}
function foeC(){const al=alive(foes);if(!al.length)return{x:FW*.74,y:FH*.8,s:scale()};let x=0,y=0,s=0;for(const f of al){const p=foePos(f);x+=p.x;y+=p.y;s+=p.s}return{x:x/al.length,y:y/al.length,s:s/al.length}}
function artFx(h,T){const E=ELEM[h.el],hp=heroPos(h),al=alive(foes),tp=T?foePos(T):foeC(),big=h.kl>=10?1.4:1,col=E.c,W=h.w,fc=foeC();
  camPunch(fc.x,fc.y-40*fc.s,1.1,.5);vib(30);
  if(W==='schwert')fx.push({k:'wave',y:fc.y-40*fc.s,col,t:0,d:.5,big});
  else if(W==='grossschwert'||W==='axt')fx.push({k:'drop',x:tp.x,y:tp.y-30*tp.s,col,t:0,d:.45,big});
  else if(W==='katana'){slowmo=.45;fx.push({k:'cut',col,t:0,d:.55,big})}
  else if(W==='speer')for(const f of(h.art.t==='multi'?al:[T]).filter(Boolean)){const p=foePos(f);fx.push({k:'beam',x0:hp.x,y0:hp.y-40*hp.s,x1:p.x,y1:p.y-30*p.s,col,t:0,d:.45,big})}
  else if(W==='bogen'||W==='armbrust')fx.push({k:'rain',col,t:0,d:.7,big,xs:al.map(f=>foePos(f).x),ys:al.map(f=>foePos(f).y-20)});
  else if(W==='hammer'){fx.push({k:'quake',col,t:0,d:.8,big,y:fc.y+6});shake=16}
  else if(W==='sense')fx.push({k:'sickle',col,t:0,d:.6,big,x:fc.x,y:fc.y-40*fc.s});
  else if(W==='stab')fx.push({k:'circle',col,t:0,d:1,big});
  else if(W==='schild')fx.push({k:'dome',col,t:0,d:1,big});
  else if(W==='buch')fx.push({k:'runes',col,t:0,d:1,big});
  else if(W==='kette')fx.push({k:'chain',col,t:0,d:.7,big,x:fc.x,y:fc.y-30*fc.s});
  else if(W==='chakram')fx.push({k:'disc',col,t:0,d:.85,big,x0:hp.x,y0:hp.y-40*hp.s,xs:al.map(f=>foePos(f).x),ys:al.map(f=>foePos(f).y-34*foePos(f).s)});
  else if(W==='peitsche')for(let i=0;i<4;i++)fx.push({k:'lash',col,t:-i*.09,d:.35,big,y:fc.y-60*fc.s+i*22*fc.s,s:fc.s});
  else if(W==='faecher')fx.push({k:'gale',col,t:0,d:.9,big,y:fc.y-30*fc.s});
  else if(W==='glefe')fx.push({k:'sickle',col,t:0,d:.6,big,x:fc.x,y:fc.y-40*fc.s});
  else if(W==='harfe'||W==='orgel')fx.push({k:'runes',col,t:0,d:1,big});
  else if(W==='anker'){fx.push({k:'quake',col,t:0,d:.8,big,y:fc.y+6});shake=14}
  else if(W==='schirm')fx.push({k:'dome',col,t:0,d:1,big});
  else if(W==='glocke')fx.push({k:'circle',col,t:0,d:1,big});
  else if(W==='angel')fx.push({k:'chain',col,t:0,d:.7,big,x:fc.x,y:fc.y-30*fc.s});
  else if(W==='schluessel')for(let i=0;i<3;i++){const f=al[i%al.length];if(f){const p=foePos(f);fx.push({k:'x',x:p.x+(Math.random()-.5)*16,y:p.y-30*p.s,col,t:-i*.09,d:.32,big})}}
  else if(W==='laterne')fx.push({k:'dome',col,t:0,d:1,big});
  else if(W==='buechse')fx.push({k:'rain',col,t:0,d:.7,big,xs:al.map(f=>foePos(f).x),ys:al.map(f=>foePos(f).y-20)});
  else if(W==='klauen'||W==='zwillinge')for(let i=0;i<(W==='klauen'?6:5);i++){const f=al[i%al.length];if(f){const p=foePos(f);fx.push({k:'x',x:p.x+(Math.random()-.5)*20,y:p.y-30*p.s,col,t:-i*.07,d:.3,big})}}
  else if(W==='dolche')for(let i=0;i<4;i++){const f=al[Math.random()*al.length|0];if(f){const p=foePos(f);fx.push({k:'x',x:p.x+(Math.random()-.5)*20,y:p.y-30*p.s,col,t:-i*.08,d:.3,big})}}}
const SIGN={glut:'Phönixflug',flut:'Leviathanflut',hain:'Weltendorn',sturm:'Donnerdrache',licht:'Himmelsklingen',schatten:'Leerenschlund',frost:'Gletscherbruch',erde:'Titanenfaust',zeit:'Zeitenriss',aether:'Sternensturz',seuche:'Pestwind'};
const isSig=h=>(h.ev!=null||h.isHero?h.r:effR(h))>=5;   /* Signatur ab Stufe 5 (wirksame Stufe) */
function sigFx(h){const E=ELEM[h.el],col=E.c,fc=foeC(),al=alive(foes),ps=al.map(foePos);flashW=.7;camPunch(fc.x,fc.y-40*fc.s,...ANIM.cam('sig'));vib(60);shake=14;
  const xs=ps.map(q=>q.x),ys=ps.map(q=>q.y);
  ({glut:()=>fx.push({k:'phoenix',col,l:E.l,t:0,d:1.1,y:fc.y-60*fc.s}),
    flut:()=>{fx.push({k:'tide',col,t:0,d:1}),fx.push({k:'serpent',col,l:E.l,t:.1,d:1.1,x:fc.x,y:fc.y})},
    hain:()=>fx.push({k:'thorns',col,l:E.l,t:0,d:1.1,xs,ys}),
    sturm:()=>fx.push({k:'dragon',col,l:E.l,t:0,d:1.1,xs,ys}),
    licht:()=>fx.push({k:'swords',col,l:E.l,t:0,d:1.1,xs,ys}),
    schatten:()=>fx.push({k:'void',col,l:E.l,t:0,d:1.2,x:fc.x,y:fc.y-40*fc.s}),
    frost:()=>fx.push({k:'swords',col,l:E.l,t:0,d:1.1,xs,ys}),erde:()=>fx.push({k:'thorns',col,l:E.l,t:0,d:1.1,xs,ys}),
    zeit:()=>fx.push({k:'swords',col,l:E.l,t:0,d:1.1,xs,ys}),aether:()=>fx.push({k:'void',col,l:E.l,t:0,d:1.2,x:fc.x,y:fc.y-40*fc.s}),seuche:()=>fx.push({k:'thorns',col,l:E.l,t:0,d:1.1,xs,ys})})[h.el]()}
/* ── Ausführer für Baustein-Künste (Kern: abilities.js). Reihenfolge und Zahlen der alten Kunstarten bleiben erhalten. ── */
function artCtx(h,T){return{c:h,t:T,heroes,foes,turn,chain,mult,rnd:Math.random,kind:artKind}}   /* kind: laufende Kunstart (Bedingung kind, §110) */
async function runArt(h,p,akl,T,st,noheal){
  const set=ABIL.stepsOf(h),x=artCtx(h,T),bk=ABIL.bonusK(set,x);if(typeof SUMFX!=='undefined')SUMFX.cast(h,ABIL.summonOf(h,artKind),T);   /* optische Beschwörung (§110), nur Anzeige */
  for(const s of set.steps)await runStep(h,s,x,p,akl,st,noheal,bk);
  for(const s of set.extra)if(ABIL.ok(s,x))await runStep(h,s,x,p,akl,st,noheal,0)}
/* Effekt-Matrix: die Logik meldet nur Typ, Element, Stufe, Quelle, Ziel (vfx.js zeichnet). artKind = Art der laufenden Kunst */
let artKind='art';
/* Fluch-Stapel (Patch 4.7, Rolle hex): Stapel auf Gegner legen. Stapel addieren sich bis POW.curse.cap, die Dauer wird aufgefrischt; sie zählen nur, solange st.fluch läuft (ABIL.curseOf). Gilt für Kunst, Meisterkunst (artKind) und die Ultra (artKind 'ult'). */
function addCurse(h,u,n,d){if(!u||u.dead||u.isHero)return;const pw=ABIL.pwr(h.er,h.kl),had=ABIL.curseOf(u);addSt(u,'fluch',(d||ABIL.POW.curse.dur),pw);if(!(u.st.fluch>0))return;
  u.cs=Math.min(ABIL.POW.curse.cap,had+ABIL.curseN(pw,n,artKind));const q=foePos(u);float(q.x,q.y-64*q.s,'Fluch ×'+u.cs,'#b48cff',15);vfxE('debuff',h,u)}
const vfxE=(t,h,u)=>{if(typeof VFX!=='undefined')VFX.emit(t,h.el,Math.min(5,VFXD.level(h.er,artKind)+(h.asc?ASC.vfxBonus(h.asc):0)),h,u)};
async function runStep(h,s,x,p,akl,st,noheal,bk){
  const op=s.op;
  if(op==='dmg'){const pw=ABIL.pwr(h.er,h.kl),q=t=>(s.k+bk)*p*ABIL.stateDmg(pw,debuffN(t));
    const many=s.to==='foeAll'||s.to==='foeFlank'||s.to==='foeAdj',n=s.hits?s.hits.base+Math.floor(h.er*s.hits.perEr):1;
    if(s.chain){const l=ABIL.targets(s,x);let k=1;for(let i=0;i<l.length&&i<s.chain.n;i++){const t=l[i];if(t.dead)continue;hitFoe(h,t,q(t)*k,{st});vfxE('dmg',h,t);k*=s.chain.fall;if(s.gap)await wait(s.gap)}}
    else for(let i=0;i<n;i++){const l=ABIL.targets(s,x);if(many){for(const f of l){hitFoe(h,f,q(f),{st,nofx:s.nofx});vfxE('dmg',h,f);if(s.gap)await wait(s.gap)}}
      else{const t=l[0]||x.t;if(!t||t.dead)break;hitFoe(h,t,q(t),{st});vfxE('dmg',h,t);if(n>1){if(s.shake)shake=s.shake;await wait(s.gap||0)}}}}
  else if(op==='cost'){const c=Math.min(h.hp-1,Math.round(h.mhp*s.v));if(c>0){h.hp-=c;const q=heroPos(h);float(q.x,q.y-80*q.s,'−'+fmt(c)+' HP','#ff7a7a',15)}}
  else if(op==='status'){const sk=s.k==='@el'?ELST[h.el]:s.k;if(!sk)return;const pw=ABIL.pwr(h.er,h.kl),dn=s.n+ABIL.durBonus(pw,sk===ELST[h.el]);for(const u of ABIL.targets(s,x)){addSt(u,sk,dn,GOODST[sk]||!h.gx?pw:pw*h.gx.dot);{const vt=VFXD.typeOfStatus(sk,!!GOODST[sk]);if(vt&&(vt==='debuff'?!u.isHero:u.isHero))vfxE(vt,h,u)}if(s.label){const q=heroPos(u);float(q.x,q.y-64*q.s,s.label,'#ffb347',15)}if(s.burst&&u.isHero){const q=heroPos(u);burst(q.x,q.y-25*q.s,s.burst,8,70)}}if(s.shake)shake=s.shake}
  else if(op==='curse'){for(const u of ABIL.targets(s,x))addCurse(h,u,s.n,s.d)}
  /* pop: einen Zustand (s.st) aufreißen. Nur Ziele, die ihn tragen: Zustand entfernen, Zusatzschlag (k·Kunstkraft-Faktor), danach optional ein Folgezustand (then). Allgemein, kein Klassenname. */
  else if(op==='pop'){const pw=ABIL.pwr(h.er,h.kl);for(const t of ABIL.targets(s,x)){if(!t||t.dead||!t.st||!(t.st[s.st]>0))continue;t.st[s.st]=0;if(t.sp)t.sp[s.st]=0;
      hitFoe(h,t,(s.k+bk)*p*ABIL.popMul(pw),{nofx:1});vfxE('dmg',h,t);if(s.then&&!t.dead){const tk=s.then.k;addSt(t,tk,s.then.n+ABIL.durBonus(pw,tk===ELST[h.el]),GOODST[tk]||!h.gx?pw:pw*h.gx.dot)}if(s.gap)await wait(s.gap)}}   /* Folgezustand (then) nach denselben Regeln wie op 'status': Dauer-Synergie, Debuff-Ausrüstung */
  else if(op==='fx'){for(const u of ABIL.targets(s,x)){ABIL.addFx(u,s,h.name||'Kunst');if(u.isHero){const q=heroPos(u);float(q.x,q.y-70*q.s,(ABIL.STATN[s.stat]||s.stat)+(s.v>0?'↑':'↓'),s.v>0?'#ffe08a':'#9ad8ff',13)}}}
  else if(op==='heal'){const tl=s.to?ABIL.targets(s,x):heroes,pw=ABIL.pwr(h.er,h.kl);SFX.heal();
    if(s.cleanse&&sd.dg2)for(const u of tl)if(!u.dead)dg2Clean(u);   /* Seelen-Refugium (§129): Reinigung eines gefesselten Helden zählt */
    for(const u of tl){let rg=0;if(u.dead){if(!s.revive||h.er<s.revive.minEr||noheal)continue;u.dead=false;u.hp=Math.round(u.mhp*ABIL.reviveFrac(s.revive.hp,pw));u.acted=true;if(typeof ATKFX!=='undefined')ATKFX.revive(u)}
      else if(!noheal){const b4=u.hp,hc=ABIL.healCalc(s,h.er,bk+ABIL.lowHeal(pw,u.hp/u.mhp),akl*(h.gx?h.gx.heal:1));u.hp=Math.min(u.mhp,u.hp+Math.round(u.mhp*hc.frac));u.healed=u.hp-b4;rg=hc.reg}
      if(s.cleanse)u.st={};if(rg>0&&!u.dead)addSt(u,'reg',2,0),(u.sp||(u.sp={})).reg=Math.max(u.sp.reg||0,rg);const q=heroPos(u);burst(q.x,q.y-30*q.s,'#8fffc0',12,90);SKX.heal(u);if(!noheal&&!u.dead)vfxE('heal',h,u);float(q.x,q.y-64*q.s,noheal?'Dürre':'+'+(u.healed||''),'#8fffc0',noheal?14:24);u.healed=0}
    if(s.rein)for(const u of alive(heroes))addSt(u,'rein',s.rein)}
  else if(op==='gauge'){for(const u of ABIL.targets(s,x)){u.gauge=Math.min(u.er>=5?200:100,u.gauge+s.v);const q=heroPos(u);float(q.x,q.y-70*q.s,'+'+s.v+' Leiste','#9affd0',12)}}
  else if(op==='shield'){shield=s.n;shieldPw=ABIL.pwr(h.er,h.kl)*(h.gx?h.gx.shld:1);for(const u of alive(heroes))vfxE('shield',h,u)}
  else if(op==='tbuff'){buffT=s.n;buffA=Math.max(buffA,ABIL.buffPow(s.base,s.per,h.er,akl))}}
/* Klassen-Relikte (relics.js, Patch 4.27): Auslösung nach Kunst, Meisterkunst und Ultra. Die Logik liefert nur Beschreibungen (RELIC.cast), hier werden sie mit den vorhandenen Kampfbausteinen angewendet. Nichts im Frame-Loop: nur bei einer Kunst. */
function relicCast(h,kind){if(!h.rl||h.dead)return;const R=RELIC.cast(h.rl,kind,h.rc|0,h.rres|0);h.rc=R.ch;if(!R.list.length)return;
  const hs=alive(heroes),fs=alive(foes),noheal=sd.rule&&sd.rule.k==='noheal',pw=ABIL.pwr(h.er,h.kl),q0=heroPos(h),low=l=>{let b=null,r=9;for(const u of l)if(u.hp/u.mhp<r){r=u.hp/u.mhp;b=u}return b?[b]:[]};
  float(q0.x,q0.y-96*q0.s,RELIC.label(h.rl,kind,R.ch),RELIC.TAB[h.rl.cls].c,13);
  for(const e of R.list){const l=e.to==='self'?[h]:e.to==='team'?hs:e.to==='low'?low(hs):e.to==='foeAll'?fs:e.to==='foeLow'?low(fs):e.to==='foeT'?(()=>{const t=pickTarget();return t&&!t.dead?[t]:[]})():[];
    for(const u of l){if(u.dead)continue;const q=u.isHero?heroPos(u):foePos(u);
      if(e.k==='shld'||e.k==='kont')addSt(u,e.k,e.n,pw);
      else if(e.k==='cleanse'){if(sd.dg2&&u.isHero)dg2Clean(u);for(const k in u.st)if(!GOODST[k])u.st[k]=0}
      else if(e.k==='heal'){if(noheal)continue;const g=Math.min(u.mhp-u.hp,Math.round(u.mhp*e.v));if(g>0){u.hp+=g;float(q.x,q.y-64*q.s,'+'+fmt(g),'#8fffc0',16)}}
      else if(e.k==='gauge'){u.gauge=Math.min(u.er>=5?200:100,u.gauge+e.v)}
      else if(e.k==='fx'){ABIL.addFx(u,{stat:e.stat,v:e.v,n:e.n,id:'rel|'+e.stat},'Relikt');float(q.x,q.y-70*q.s,(ABIL.STATN[e.stat]||e.stat)+'↑','#ffe08a',13)}
      else if(e.k==='burst'){hitFoe(h,u,e.v,{nofx:1});vfxE('dmg',h,u)}
      else if(e.k==='curse')addCurse(h,u,e.n);
      else if(e.k==='status')addSt(u,e.st,e.n,pw)}}}
async function doArt(h,ms){const a=h.art,akl=1+.06*(h.kl-1),p=a.p*ABIL.skMul(ms?'ms':'art',h.kl)*(isSig(h)?1.1:1)*(h.spa||1),T=pickTarget(),st=h.er>=5?ELST[h.el]:null,noheal=sd.rule&&sd.rule.k==='noheal';
  const sig=isSig(h),pm=sig?1.1:1,legPlay=sig&&!ms&&LEG.ok(h);ANIM.start(h,1);await doCut(h,false,ms);if(ms){flashW=.55;const fc=foeC();camPunch(fc.x,fc.y-40*fc.s,...ANIM.cam('ms'));vib(50);shake=Math.max(shake,10)}else if(!sig&&!legPlay&&h.art.t!=='heal'&&h.art.t!=='buff'&&h.art.t!=='guard'){const fc=foeC();camPunch(fc.x,fc.y-40*fc.s,...ANIM.cam('art'))}await arcTo(h,30*heroPos(h).s,0,170,26*heroPos(h).s);ANIM.start(h,3);h.jz=18*heroPos(h).s;if(legPlay){await LEG.run(h,T)}else if(sig){sigFx(h);SKX.main(h,T);await wait(420)}else{artFx(h,T);SKX.main(h,T)}await wait(a.t==='aoe'?260:180);
  artKind=legPlay?'leg':ms?'ms':sig?'sig':'art';await runArt(h,p,akl,T,st,noheal);artKind='art';
  if(ms){buffT=Math.max(buffT,2);buffA=Math.max(buffA,.25);critT=Math.max(critT,2);banner('Meisterkunst!','#6a1a9a',1);for(const x of alive(heroes)){const q=heroPos(x);float(q.x,q.y-76*q.s,'ANG↑ KRIT↑','#ffb0ff',13);souls(q.x,q.y-20*q.s,'#ff9af0',5)}}
  relicCast(h,ms?'ms':'art');
  if(legPlay)LEG.after(h);await arcTo(h,0,0,200,10);h.jz=0;SKX.end();syncCards()}
async function doUlt(h){const p=h.art.p*ABIL.skMul('ult',h.kl),E=ELEM[h.el];SFX.ult();
  ANIM.start(h,1);await doCut(h,true);ANIM.start(h,3);flashW=1;const fc=foeC();camPunch(fc.x,fc.y-40*fc.s,...ANIM.cam('ult'));vib(80);await tween(h,{oy:-40},260);shake=20;
  for(const f of alive(foes)){const q=foePos(f);fx.push({k:'pillar',x:q.x,y:q.y,col:E.c,t:0,d:.8})}SKX.main(h,null);
  artKind='ult';if(typeof SUMFX!=='undefined')SUMFX.cast(h,ABIL.summonOf(h,'ult'),null);await wait(250);for(const f of alive(foes)){hitFoe(h,f,p*(1+ABIL.ultBonus(h,artCtx(h,f))),{st:ELST[h.el],nofx:1});vfxE('dmg',h,f);const uc=ABIL.ultCurse(h);if(uc)addCurse(h,f,uc);await wait(70)}
  if(!(sd.rule&&sd.rule.k==='noheal'))for(const x of alive(heroes)){const b4=x.hp;x.hp=Math.min(x.mhp,x.hp+Math.round(x.mhp*ABIL.ultHeal(ABIL.pwr(h.er,h.kl))));if(sd.dg2)dg2Clean(x);x.st={};const q=heroPos(x);burst(q.x,q.y-30*q.s,E.l,14,100);SKX.heal(x,0,E.l);vfxE('heal',h,x);if(x.hp>b4)float(q.x,q.y-64*q.s,'+'+(x.hp-b4),'#8fffc0',22)}
  for(const s of ABIL.ultExtra(h)){const x=artCtx(h,pickTarget());if(ABIL.ok(s,x))await runStep(h,s,x,p,1,null,sd.rule&&sd.rule.k==='noheal',0)}   /* Ultra-Zusatz aus den Daten (spec.ult.extra, §110), nach Treffern und Heilung */
  {const ru=typeof ULTR!=='undefined'?ULTR.of(h):null;if(ru&&alive(foes).length){const q=heroPos(h);float(q.x,q.y-104*q.s,ULTR.label(h),ru.c,15);for(const s of ru.steps){if(!alive(foes).length)break;await runStep(h,s,artCtx(h,pickTarget()),p,1,null,sd.rule&&sd.rule.k==='noheal',0)}}}   /* Klassen-Ultra je Rolle (ultrarole.js, §122), nach dem Ultra-Zusatz */
  artKind='art';critT=3;banner(ABIL.nameOf(h,'ult')||ULTN[h.el],E.d,2);relicCast(h,'ult');await tween(h,{oy:0},260);SKX.end();syncCards()}
async function after(){
  if(acting>0||phase!=='player')return;
  if(!alive(foes).length){phase='busy';const seq=bseq;await wait(500);if(seq!==bseq)return;
    if(wave<sd.waves.length-1){wave++;bgm();turn=1;chain=0;heroes.forEach(h=>{h.acted=false;h.guard=0});banner(sd.boss&&wave===sd.waves.length-1?'Bosswelle!':'Welle '+(wave+1),'#b0322a');
      await wait(500);if(seq!==bseq)return;spawnWave();phase='player';syncCards()}else victory();return}
  if(alive(heroes).every(h=>h.acted))enemyTurn()}
/* PKX: Anteil des Turmdrucks in der Schlagkraft k (Flanke, Phasen-Wucht), nur während foeAttack gesetzt (§114) */
let PKX=1;
function foeAttack(f,h,k,pk){PKX=pk||1;const r=strike(f,h,k);PKX=1;dmgHero(h,r,f);if(sd.dg2)dg2FoeHit(h);if(Math.random()<(f.boss?.22:.1)*(h.guard?.4:1))addSt(h,ELST[f.el],2)}
async function enemyTurn(){
  phase='enemy';syncCards();const seq=bseq;await wait(350);
  for(const f of alive(foes)){
    if(seq!==bseq)return;bandFlush();if(!alive(heroes).length)break;const fp=foePos(f),roll=Math.random();
    if(f.metal){if(--f.flee<=0){f.fled=true;float(fp.x,fp.y-70*fp.s,'Flieht!','#fff',16);f.dead=true;tween(f,{alpha:0,ox:FW},600);continue}}
    const it=f.intent||{k:'atk'};
    if(f.boss&&!(f.phQ>0)){const pi=BSKL.crossed(f.hp,f.mhp,f.ph);if(pi>=0){f.ph=(f.ph|0)|(1<<pi);f.phQ=pi+1}}   /* eine vorgemerkte Phase (z. B. nach Betäubung) wird nicht von der nächsten überschrieben (§114) */
    if(f.st.stun>0){float(fp.x,fp.y-90*fp.s,'Betäubt','#ffb0ff',15);await wait(180);continue}
    if((f.st.lahm||f.st.frier||f.st.verz)&&Math.random()<.6){float(fp.x,fp.y-90*fp.s,f.st.frier?'Eingefroren':f.st.verz?'Zeitriss':'Gelähmt',f.st.frier?'#9ad8ff':f.st.verz?'#5ee8d0':'#ffe066',14);await wait(150);continue}
    if(f.boss&&f.phQ>0&&!f.charge){const pi=f.phQ-1;f.phQ=0;await bossPhase(f,pi);phMark(f);syncCards();await wait(120);continue}
    if(f.sb&&!f.charge&&f.sbMv){await sbossTurn(f,it);syncCards();await wait(120);continue}
    if(it.k==='guard'&&!f.charge){float(fp.x,fp.y-90*fp.s,'Abwehr','#c8d0e0',14);await wait(120);continue}
    if(f.charge){const ek=f.endK;f.charge=0;f.endK=0;if(f.cdM)f.cd=f.cdM+1;banner(ek?'Endschlag':'Verheerung',ek?'#3a0010':'#6a1020');if(ek){flashW=.8;camPunch(FW*.3,FH*.7,1.12,.6)}await tween(f,{oy:-20},250);await wait(200);
      for(const h of alive(heroes)){foeAttack(f,h,ek?3:1.45);if(f.trial)addSt(h,ELST[f.el]||'fluch',2)}shake=ek?22:14;vib(ek?120:60);await tween(f,{oy:0},250)}
    else if(f.boss&&it.k==='skill'&&BSKL.has(f.type)){await bossSkill(f)}
    else if(f.boss&&it.k==='charge'){f.charge=1;float(fp.x,fp.y-120*fp.s,'⚠ lädt auf!','#ff6b6b',17);tone(140,.5,'sawtooth',.04,300);await wait(380)}
    else if(f.hero&&(f.gauge+=30+Math.random()*20)>=100&&it.k!=='flank'){f.gauge=0;banner(f.art.n,ELEM[f.el].d);await tween(f,{oy:-16},200);for(const h of alive(heroes))foeAttack(f,h,.9);shake=10;await tween(f,{oy:0},200)}
    else if(RANGEDF[f.type]){const tg=alive(heroes),h=it.tg&&!it.tg.dead?it.tg:tg[Math.random()*tg.length|0],hp=heroPos(h),strong=it.k==='strong',fk=it.k==='flank'&&sd.prs;if(strong)float(fp.x,fp.y-90*fp.s,'Wutschlag!','#ff6b6b',16);if(fk)float(fp.x,fp.y-90*fp.s,'Flanke!','#ffb36a',16);
      await tween(f,{ox:-10*fp.s,oy:-6*fp.s},160);fx.push({k:'proj',w:'orb',x0:fp.x-20*fp.s,y0:fp.y-34*fp.s,x1:hp.x,y1:hp.y-34*hp.s,col:ELEM[f.el].c,t:0,d:.22});tone(520,.12,'triangle',.03,260);
      await wait(220);foeAttack(f,h,strong?1.7:fk?sd.prs.flankK:1,fk?sd.prs.flankK:1);await tween(f,{ox:0,oy:0},180)}
    else{const tg=alive(heroes),h=it.tg&&!it.tg.dead?it.tg:tg[Math.random()*tg.length|0],hp=heroPos(h),strong=it.k==='strong',fk=it.k==='flank'&&sd.prs;
      await tween(f,{ox:(hp.x-fp.x)*.62+30*fp.s,oy:(hp.y-fp.y)*.62},210);if(strong)float(fp.x,fp.y-90*fp.s,'Wutschlag!','#ff6b6b',16);if(fk)float(fp.x,fp.y-90*fp.s,'Flanke!','#ffb36a',16);
      foeAttack(f,h,strong?1.7:fk?sd.prs.flankK:1,fk?sd.prs.flankK:1);await tween(f,{ox:0,oy:0},220)}
    syncCards();await wait(120)}
  if(seq!==bseq)return;bandFlush();
  for(const x of[...alive(foes),...alive(heroes)])tickSt(x);for(const hh of alive(heroes)){ABIL.tickFx(hh,1);if(hh.wutOn&&hh.wut>0)hh.gauge=Math.min(hh.er>=5?200:100,hh.gauge+ABIL.wutTempo(hh));{const ae=ASC.tick(hh);if(ae==='start'){const q=heroPos(hh);float(q.x,q.y-96*q.s,'ÜBERLADUNG!',ELEM[hh.el].l,17);hh.gauge=Math.min(hh.er>=5?200:100,hh.gauge+ASC.ovGauge(hh.asc));vfxE('dmg',hh,hh);shake=Math.max(shake,6)}}for(const ps of ABIL.passivesOf(hh))if(ABIL.ok(ps,artCtx(hh,null))&&!(ps.op==='heal'&&sd.rule&&sd.rule.k==='noheal'))await runStep(hh,ps,artCtx(hh,null),1,1,null,false,0)};   /* Dürre (noheal): Heil-Passive setzen aus */
  for(const f of alive(foes)){if(f.cdM&&!f.charge)f.cd=Math.max(1,f.cd-1);if(f.endPend){f.endPend=0;f.charge=1;f.endK=1}}
  for(const h of alive(heroes))if(h.soul==='regen'&&!(sd.rule&&sd.rule.k==='noheal')){h.hp=Math.min(h.mhp,h.hp+Math.round(h.mhp*.05))}
  if(alive(heroes).some(isHealer)&&!(sd.rule&&sd.rule.k==='noheal'))for(const h of alive(heroes)){h.hp=Math.min(h.mhp,h.hp+Math.round(h.mhp*.03));const q=heroPos(h);burst(q.x,q.y-30*q.s,'#8fffc0',4,60)}
  if(!(sd.rule&&sd.rule.k==='noheal'))for(const h of alive(heroes)){if(h.tal&&h.tal.e==='regen'){h.hp=Math.min(h.mhp,h.hp+Math.round(h.mhp*h.tal.v/100));const q=heroPos(h);burst(q.x,q.y-30*q.s,'#8fffc0',4,60)}if(h.lreg>0&&h.hp<h.mhp){h.hp=Math.min(h.mhp,h.hp+Math.round(h.mhp*h.lreg));const q=heroPos(h);burst(q.x,q.y-30*q.s,'#a6ffcf',3,50)}}
  if(!alive(heroes).length)return defeat();
  if(sd.dg2)dg2Round();   /* Slice 2 (§129): Gimmick im 3-Runden-Takt */
  if(sd.hj)huntRound();
  if(shield>0)shield--;if(buffT>0&&--buffT===0)buffA=0;if(critT>0)critT--;turn++;
  if(sd.capN&&turn>sd.capN)return timeUp();
  chain=chainCarry();heroes.forEach(h=>{h.acted=false;h.guard=0});planIntents();phase='player';syncCards();if(!alive(foes).length)after()}
/* Zug eines Sprite-Bosses (sboss.js liefert die Zahlen, hier nur Ablauf, Treffer und Rückmeldung).
   f.sbA/f.sbT sind optische Zähler für den Zeichner (welche Animation seit wann). */
async function sbossTurn(f,it){const P=SBOSS.plan(f.type,f.sbMv,sd.L),seq=bseq,fp=foePos(f),lv=SBOSS.vfxLevel(P,f.rage),col=ELEM[f.el].c;
  f.sbN++;f.sbMv=null;const anim=a=>{f.sbA=a;f.sbT=time};const emit=(t,u)=>{if(typeof VFX!=='undefined')VFX.emit(t,f.el,lv,f,u)};
  if(P.k==='skill'||P.k==='strong'){banner(P.n,ELEM[f.el].d);tone(120,.45,'sawtooth',.045,200)}else float(fp.x,fp.y-118*fp.s,P.n,ELEM[f.el].l||'#fff',15);
  if(P.k==='guard'){anim(P.seq[0]);const hl=Math.round(f.mhp*P.heal*WIS.healMul(f.hcut));if(hl>0){f.hp=Math.min(f.mhp,f.hp+hl);float(fp.x,fp.y-92*fp.s,'+'+fmt(hl),'#8fffc0',17)}
    emit(P.fx,f);if(P.fx!=='shield')emit('shield',f);burst(fp.x,fp.y-50*fp.s,col,10,90);tone(300,.3,'triangle',.04,520);f.sbCut=0;await wait(420);return}
  const al=alive(heroes);if(!al.length)return;const main=it&&it.tg&&!it.tg.dead?it.tg:al[Math.random()*al.length|0],tgs=P.all?al:[main],hp=heroPos(main);
  let i0=0;if(P.seq[0]==='windup'){anim('windup');tone(180,.35,'triangle',.035,90);await wait(Math.round(SBOSS.dur(f.type,'windup')*1000));if(seq!==bseq)return;i0=1}   /* Ausholen vor Spezialzügen */
  if(P.seq.length-i0>1){anim(P.seq[i0]);if(!P.ranged)await tween(f,{ox:(hp.x-fp.x)*.55+30*fp.s,oy:(hp.y-fp.y)*.55},Math.round(Math.min(420,SBOSS.dur(f.type,P.seq[i0])*600)));else await wait(200)}
  if(seq!==bseq)return;const last=P.seq[P.seq.length-1];anim(last);
  if(last==='jump'){await tween(f,{oy:-46*fp.s,ox:(hp.x-fp.x)*.4},300);if(seq!==bseq)return;await tween(f,{oy:(hp.y-fp.y)*.3},140)}
  else await wait(Math.round(Math.min(360,SBOSS.dur(f.type,last)*450)));
  if(seq!==bseq)return;
  if(P.ranged)for(const h of tgs){const q=heroPos(h);fx.push({k:'proj',w:'orb',x0:fp.x-20*fp.s,y0:fp.y-60*fp.s,x1:q.x,y1:q.y-34*q.s,col,t:0,d:.22})}
  if(P.ranged)await wait(200);
  let dealt=0;for(const h of tgs){const h0=h.hp;foeAttack(f,h,P.mul);dealt+=Math.max(0,h0-h.hp);emit('dmg',h);
    if(P.st&&!h.dead&&Math.random()<P.stP){addSt(h,P.st,2,P.pw);emit('debuff',h)}}
  if(P.splash)for(const h of alive(heroes))if(h!==main){const h0=h.hp;foeAttack(f,h,P.mul*P.splash);dealt+=Math.max(0,h0-h.hp)}
  if(P.drain&&dealt>0){const g=Math.round(dealt*P.drain*WIS.healMul(f.hcut));f.hp=Math.min(f.mhp,f.hp+g);float(fp.x,fp.y-92*fp.s,'+'+fmt(g),'#8fffc0',16);emit('heal',f)}
  if(P.heavy){shake=Math.max(shake,20);hitstop=Math.max(hitstop,.08);camPunch(hp.x,hp.y,1.1,.4);vib(80)}else shake=Math.max(shake,8);
  await tween(f,{ox:0,oy:0},230)}
const RANGEDF={magier:1,wisp:1,kristall:1,geist:1};
const STUNW={hammer:1,axt:1,grossschwert:1,schild:1};
/* Lage des Phasen-Hinweises (§114) in Feld-Koordinaten: unter der DOM-Boss-Leiste (8 px Rand, 51 px Zeile + 5 px Abstand wie §101/style.css .bossbar), je Boss eine Zeile */
const PHY=Object.freeze({top:8,row:56,gap:13,line:15,tso:22});   /* tso: Höhe einer Sonder-Buff-Zeile (#tsoHud), der Hinweis rückt darunter */
const INTI={atk:['⚔','#ffd0a0'],strong:['💢','#ff6b6b'],charge:['⚠','#ff6b6b'],skill:['✦','#ff9af0'],guard:['🛡','#c8d0e0'],stun:['💫','#ffb0ff'],flee:['💨','#fff'],blast:['☄','#ff4a4a'],flank:['🗡','#ffb36a'],phase:['⚠','#ffb36a']};
/* Boss-Phase angekündigt, aber noch nicht ausgeführt (§114): vorgemerkt (phQ) oder in stepBattle überschritten (phW ohne ph) */
const phPend=f=>f.phQ>0||!!((f.phW|0)&~(f.ph|0));
/* Hinweis-Text der nächsten auszuführenden Phase (die niedrigste offene, wie enemyTurn), nur bei Ereignissen gebaut; null = keine offen */
function phMark(f){let i=f.phQ>0?f.phQ-1:-1;if(i<0){const q=(f.phW|0)&~(f.ph|0);for(let k=0;k<BSKL.CFG.phases.length;k++)if(q>>k&1){i=k;break}}
  f._phx=i<0?null:'⚠ '+((f.ae&&AETH.phName(f.aeK,i))||BSKL.PHN[i])+(sd.prs&&i<TOWER.PHX.length?' · '+TOWER.PHX[i]:'');
  if(i>=0&&phase==='player'&&!f.charge&&f.intent&&f.intent.k!=='stun')f.intent={k:'phase',tg:null,n:null}}
function planIntents(){const hs=alive(heroes);if(!hs.length)return;const tanks=hs.filter(h=>h.role==='tank');
  for(const f of alive(foes)){const r=Math.random();let k='atk',n=null;
    if(f.st.stun>0)k='stun';else if(f.charge)k='blast';else if(f.metal)k='flee';
    else if(f.boss&&f.cdM&&f.cd<=1){f.charge=1;k='blast'}   /* Aufladung hat Vorrang vor einer offenen Phase (§85) */
    else if(f.boss&&phPend(f)){k='phase';phMark(f)}   /* angekündigte Phase ersetzt den nächsten Zug (enemyTurn führt sie zuerst aus) */
    else if(f.sb&&!(f.cdM&&f.cd<=1)){const mv=SBOSS.moveFor(f.type,f.sbN,f.rage),P=SBOSS.plan(f.type,mv.key,sd.L);f.sbMv=mv.key;k=P.k;f.sbCut=P.k==='guard'?P.cut:0;if(k==='skill'||k==='strong')n='✦ '+P.n}
    else if(f.boss){if(f.cdM&&f.cd<=1){f.charge=1;k='blast'}else k=(r<BSKL.chance(f.rage,spd())&&BSKL.has(f.type))?'skill':r<.58?'strong':'atk'}
    else if(!f.hero)k=r<.13?'guard':r<.3?'strong':'atk';
    let tg=null;if(k==='atk'||k==='strong')tg=tanks.length&&Math.random()<.5?tanks[Math.random()*tanks.length|0]:hs[Math.random()*hs.length|0];
    if(sd.prs&&!f.sb&&k==='atk'&&Math.random()<sd.prs.flank){const fb=TOWER.flankTarget(hs);if(fb){k='flank';tg=fb}}   /* Turmdruck: Flanke auf die Hinterreihe (§114); nur aus Normalangriffen, ein Wutschlag bleibt Wutschlag */
    if(k==='skill'&&!f.sb)n=BSKL.tele(f.type,f.skN|0,BSK[f.type]);else if(k==='flank')n='Flankenstoß';   /* Telegraphing: Name und Ziele der Fähigkeit stehen vorher fest (dieselbe Wahl wie bossSkill) */
    f.intent={k,tg,n}}}
const BSK={golem:['Erdbeben','quake'],titan:['Meteorschauer','meteor'],drache:['Feueratem','breath'],hydra:['Giftregen','acid'],ritter:['Klingensturm','blades'],daemon:['Höllenfeuer','hellfire'],kraken:['Flutwelle','tide']};
async function bossSkill(f){const key=BSKL.pick(f.type,f.skN|0),sg=key==='sig'?BSK[f.type]:null,def=sg?null:BSKL.SK[key],n=sg?sg[0]:def.n,k=sg?sg[1]:def.fx,fp=foePos(f),col=(f.pal||ELEM[f.el]).c,seq=bseq;f.skN=(f.skN|0)+1;banner(n,(f.pal||ELEM[f.el]).d,1);SFX.bossSkill();
  float(fp.x,fp.y-120*fp.s,n,'#ffd27a',17);
  await tween(f,{oy:-18*fp.s,ox:8*fp.s},260);await wait(160);{const hd=BSKL.hold(spd());if(hd>0)await new Promise(r=>setTimeout(r,hd))}if(seq!==bseq)return;const al=alive(heroes),ps=al.map(heroPos),gy=Math.max(...ps.map(p=>p.y)),ti=def?BSKL.targets(def.tg,al,Math.random()):null;camPunch(FW*.3,FH*.7,1.08,.5);
  if(k==='quake'){fx.push({k:'quake',col,t:0,d:.9,big:1.2,y:gy+6,x0:0,span:.45});shake=18}
  else if(k==='meteor'){for(let i=0;i<al.length;i++)fx.push({k:'meteor',x:ps[i].x,y:ps[i].y-20*ps[i].s,col,t:-i*.09,d:.6})}
  else if(k==='breath'){fx.push({k:'breath',x0:fp.x-40*fp.s,y0:fp.y-60*fp.s,col,t:0,d:.9})}
  else if(k==='acid'){fx.push({k:'acid',xs:ps.map(p=>p.x),ys:ps.map(p=>p.y),col:'#9be35a',t:0,d:.9})}
  else if(k==='blades'){const nb=ti?ti.length:al.length;for(let i=0;i<nb;i++){const q=ps[ti?ti[i]:i];fx.push({k:'x',x:q.x,y:q.y-34*q.s,col,t:-i*.07,d:.4,big:def&&def.big||1.4})}}
  else if(k==='hellfire'){for(let i=0;i<al.length;i++)fx.push({k:'pillar',x:ps[i].x,y:ps[i].y,col:'#ff4a2a',t:-i*.06,d:.6});flashW=.5}
  else if(k==='tide'){fx.push({k:'tide',col,t:0,d:1})}
  await wait(380);if(seq!==bseq)return;vib(40);
  for(let i=0;i<al.length;i++){const h=al[i];if(h.dead||(ti&&ti.indexOf(i)<0&&!(def&&def.drain)))continue;foeAttack(f,h,def?def.mul:.8);if(k==='acid')addSt(h,'gift',3);if(k==='hellfire'&&Math.random()<.5)addSt(h,'brand',2);
    if(def){if(def.st&&!h.dead)addSt(h,def.st,def.stT);if(def.drain&&!h.dead){h.gauge=BSKL.drain(h.gauge,def.drain);const q=heroPos(h);float(q.x,q.y-96*q.s,'−Kunstleiste','#b48cff',14)}}}
  shake=Math.max(shake,def&&def.big>1.8?18:14);await tween(f,{oy:0,ox:0},260)}
/* Phasen-Angriff (Patch 4.34): beim Unterschreiten von 75/50/25 % einmal je Boss, trifft alle Helden und nimmt Kunstleiste (Regeln: bskill.js) */
async function bossPhase(f,pi){const fp=foePos(f),seq=bseq,al=alive(heroes),pn=(f.ae&&AETH.phName(f.aeK,pi))||BSKL.PHN[pi]||'Phase';banner(pn,(f.pal||ELEM[f.el]).d,2);SFX.bossPhase(pi);Music.boost(pi+1);float(fp.x,fp.y-120*fp.s,pn,f.ae?'#7cf3ff':'#ff9a5a',18);flashW=.45;
  if(f.ae&&typeof AEFX!=='undefined'){flashC='150,110,255';AEFX.burst(fp.x,fp.y,fp.s,f.aeS)}camPunch(FW*.3,FH*.7,1.1,.55);   /* Äther-Boss: eigener Phasenname, Stoß in Äther-Farben (aether.js, aetherfx.js) */
  await tween(f,{oy:-22*fp.s},240);await wait(160);{const hd=BSKL.hold(spd());if(hd>0)await new Promise(r=>setTimeout(r,hd))}if(seq!==bseq)return;
  const PR=sd.prs;for(const h of al){if(h.dead)continue;foeAttack(f,h,(PR?PR.phK:1)*(f.aeP||1)*BSKL.CFG.phaseMul*(1-(h.pw||0)),PR?PR.phK:1);if(!h.dead){h.gauge=BSKL.drain(h.gauge,BSKL.CFG.phaseDrain);const q=heroPos(h);float(q.x,q.y-96*q.s,'−Kunstleiste','#b48cff',14)}
    if(f.ae&&!h.dead){const x=AETH.phaseFx(f.aeK,h.pw||0);if(x){if(x.st)addSt(h,x.st,x.t);if(x.drain>0)h.gauge=Math.max(0,Math.round(h.gauge*(1-x.drain)))}}}   /* Äther-Zusatz: Zustand oder Entzug, mit Phasenwacht gedämpft */
  if(f.ae){const x=AETH.phaseFx(f.aeK,0);if(x)float(fp.x,fp.y-146*fp.s,x.n,'#c9a6ff',14)}
  if(PR&&pi<TOWER.PHX.length){f.pst=pi+1;   /* Turmdruck: Phasenwechsel mit Haltung (tower.js PHX, §114) */
    if(pi===0){sd.prsShb=1;for(const h of alive(heroes))if(h.st.shld>0&&(h.shc||1)>1){h.shbX=(h.shbX|0)+h.shc-1;h.shc=1}}   /* Schildbruch bis Kampfende: Schild ×0,6, Block-Schilde halten einen Treffer (die genommenen Treffer merkt shbX für den One-Shot-Schutz) */
    else if(pi===1){for(const h of alive(heroes))h.gauge=Math.max(0,Math.round(h.gauge*(1-PR.tmpDrain)));if(f.cdM)f.cd=Math.max(1,f.cd-1)}
    else{f.atk*=PR.wut;f.prsA=(f.prsA||1)*PR.wut}
    float(fp.x,fp.y-(f.ae?164:146)*fp.s,TOWER.PHX[pi],'#ffb36a',15)}
  shake=Math.max(shake,18);vib(70);await tween(f,{oy:0},240)}
function tickSt(x){const p=x.isHero?heroPos(x):foePos(x);
  for(const k of['brand','gift','seuche','blut']){if(x.st[k]>0){const d=Math.max(1,Math.round(x.mhp*(x.isHero?.06:x.boss?.02:.05)*ABIL.dotMul(x.sp&&x.sp[k])*(k==='blut'?1:ABIL.curseMul(ABIL.curseOf(x)))));x.hp-=d;dmgDone+=x.isHero?0:d;float(p.x+12,p.y-50*p.s,d,STI[k][2],17);
    if(x.hp<=0){if(x.isHero){if(x.guts){x.guts=false;x.hp=1;float(p.x,p.y-90*p.s,'Letzter Wille!','#fff',15)}else{x.hp=0;x.dead=true;x.ko=1;SFX.down();float(p.x,p.y-86*p.s,'K.O.','#fff',18)}}else killFoe(x,p,STI[k][2]);break}}}
  if(x.st.reg>0&&!x.dead&&!(sd&&sd.rule&&sd.rule.k==='noheal')){const hh=Math.min(x.mhp-x.hp,Math.round(x.mhp*((x.sp&&x.sp.reg)||0)*WIS.healMul(x.hcut)));if(hh>0){x.hp+=hh;float(p.x-12,p.y-50*p.s,'+'+hh,'#8fffc0',15)}}
  for(const k in x.st)if(x.st[k]>0)x.st[k]--;
  if(!(x.st.fluch>0))x.cs=0}   /* Fluch abgelaufen: Stapel weg */
/* Rückmeldung für Block, Ausweichen, Konter am Helden (Stärke und Häufigkeit: hitfeed.js, Zeichnen: hitfeedfx.js) */
function feedHero(h,hp,k){const pl=HF.plan(k,0,0,0);if(HF.canTag(h,k,time))float(hp.x+(k===HF.K.counter?20*hp.s:0),hp.y-(k===HF.K.counter?104:86)*hp.s,HF.TXT[k],HF.TCOL[k],HF.TSZ[k]);if(pl.fx>=0)HFX.spawn(pl.fx,hp.x,hp.y-40*hp.s,HF.TCOL[k],60*hp.s);hitstop=HF.stopAdd(hitstop,pl.stop);shake=HF.shakeAdd(shake,pl.shake);if(pl.vib)vib(pl.vib);if(k===HF.K.dodge)SFX.dodge();else if(k===HF.K.counter)SFX.counter()}
function dmgHero(h,r,f){const hp=heroPos(h);if(h.eva>0&&Math.random()<h.eva){feedHero(h,hp,HF.K.dodge);return}if(h.st.shld>0){const sn=h.shc||1,sb=!!(sd.prs&&(sd.prs.shb||sd.prsShb));if(sn>1&&!sb)h.shc=sn-1;else{if(sb&&sn>1)h.shbX=(h.shbX|0)+sn-1;h.st.shld=0;h.shc=0}feedHero(h,hp,HF.K.block);burst(hp.x,hp.y-30*hp.s,'#9ad8ff',12,120);tone(900,.08,'triangle',.03,600);
    if(h.st.kont>0&&f&&!f.dead&&!f.hero){feedHero(h,hp,HF.K.counter);const q=foePos(f);HFX.spawn(3,q.x,q.y-34*q.s,HF.TCOL[HF.K.counter],60*q.s);hitFoe(h,f,.6,{})}return}if(h.shbX>0)h.shbX--;h.hp-=r.d;ANIM.start(h,4);if(h.wutOn)gainWut(h);gain(h,h.guard?24:10);if(h.guard){const q=heroPos(h);float(q.x+16*q.s,q.y-60*q.s,'🛡','#9ad8ff',16)}SFX.hurt();const hk=r.crit?HF.K.hurtcrit:HF.K.hurt,pl=HF.plan(hk,0,0,0);shake=HF.shakeAdd(shake,pl.shake);h.hurt=.32;h.kx=-14*hp.s;tween(h,{kx:0},280);hitstop=HF.stopAdd(hitstop,pl.stop);if(pl.vib)vib(pl.vib);HFX.spawn(pl.fx,hp.x,hp.y-40*hp.s,HF.TCOL[hk],56*hp.s);if(HF.canTag(h,hk,time))float(hp.x,hp.y-110*hp.s,HF.TXT[hk],HF.TCOL[hk],HF.TSZ[hk]);
  burst(hp.x,hp.y-30*hp.s,ELEM[f.el].c,10,120);float(hp.x,hp.y-86*hp.s,fmt(r.d),HF.NCOL[hk],pl.size);
  if(h.hp<=0){if(h.guts){h.guts=false;h.hp=1;float(hp.x,hp.y-90*hp.s,'Letzter Wille!','#fff',15)}else{h.hp=0;h.dead=true;h.ko=1;SFX.down();float(hp.x,hp.y-86*hp.s,'K.O.','#fff',18)}}}

async function startStage(L){
  const ri=Math.floor((L-1)/PER),k='r'+ri;
  if(L%PER===1&&!save.seen[k+'.in'])await playStory(k+'.in',ri);
  if(L%PER===0&&!save.seen[k+'.boss'])await playStory(k+'.boss',ri);
  const d=stageData(L);d.kind='main';if(L===MAXST||(d.named&&ri===24))d.music='final';startBattle(d)}
function startBattle(d){if(typeof HHDFX!=='undefined')HHDFX.drop();SFX.go();warmStageArt(d);
  HFX.reset();bseq++;if(typeof SKIF!=='undefined')SKIF.reset();sd=d;sd.capN=MODES.turnCap(d);sd.bossOpen=!sd.capN&&d.waves.length===1&&MODES.isBossStage(d);sd.goldGain=0;wave=0;turn=1;chain=0;shield=0;shieldPw=0;buffT=0;buffA=0;critT=0;acting=0;ANIM.clear();fx=[];parts=[];tw=[];orbs=[];cut=null;SKX.reset();LEG.reset();if(typeof VFX!=='undefined')VFX.reset();if(typeof AEFX!=='undefined')AEFX.reset();artKind='art';intro=0;hitstop=0;cam.z=cam.tz=1;cam.hold=0;chainPop=0;lastChain=0;chainCall=null;flashW=0;dmgDone=0;sparkN=0;sparkPop=0;chainMax=0;slowmo=0;
  story=null;closeModal();makeHeroes();txEnter(!!d.aeGate);show('vBattle');buildParty();sharpWarm();if(typeof BBFX!=='undefined')BBFX.reset();spawnWave();$('stName').textContent=(sd.title||`${sd.L} · ${sd.name}`)+(sd.field?' · '+ELEM[sd.field].n+'feld':'');
  $('vBattle').classList.toggle('ae',!!sd.ae);sd.aeG=0;if(sd.aeGate&&typeof AEFX!=='undefined'){AEFX.gateStart(sd.aeGate);sd.aeG=1}   /* Äther: Kennzeichnung und Dimensionsriss beim Betreten (aether.js, aetherfx.js) */
  phase=sd.aeG?'busy':'player';if(!sd.aeG)startFloats();
  syncCards()}
/* Hinweise zum Kampfbeginn (Banner, Regeln, Feld, Bund); mit Äther-Tor erst, wenn der Riss sich geschlossen hat */
function startFloats(){const seq=bseq;if(!intro)banner(sd.bannerT||('Stufe '+sd.L),sd.ae?AECOL:ELEM[sd.el].d);if(sd.field)setTimeout(()=>{if(seq===bseq)float(FW/2,FH*.24,ELEM[sd.field].n+'feld: '+ELEM[sd.field].n+' +20 %',ELEM[sd.field].l,17)},900);
  if(sd.rule&&sd.rule.k!=='none')setTimeout(()=>{if(seq===bseq)float(FW/2,FH*.2,sd.rule.n.split(':')[0],'#ffe27a',18)},300);
  if(sd.prs)setTimeout(()=>{if(seq===bseq)float(FW/2,FH*.26,sd.prs.tag+(sd.prs.txt?' · '+sd.prs.txt:''),'#ffb36a',15)},700);   /* Turmdruck und Modifier der 250er-Stufe (§114) */
  if(sd.bossOpen)setTimeout(()=>{if(seq===bseq)float(FW/2,FH*.3,MODES.BOSS.hint,'#ffd0a0',15)},1300);
  const bonds=heroes.filter(h=>h.bond);if(bonds.length)setTimeout(()=>{if(seq!==bseq)return;for(const h of bonds){const p=heroPos(h);float(p.x,p.y-100*p.s,'Bund!','#ff8fd0',14)}},700)}
/* Ende des Äther-Tors (aus stepBattle): Kampf freigeben */
function aeGateEnd(){sd.aeG=0;if(phase==='busy')phase='player';startFloats();syncCards()}
function xpTeam(xp,ids){return(ids||save.team).map(id=>{const h=HEROES[id],up=addXP(id,xp),o=save.owned[id];return[h,o.lv,up]})}
/* Sieg-Bausteine für victory() und den Schnellabschluss der Tages-Dungeons (meta.js dunSweep, §116), damit beide gleich rechnen und zeigen:
   Grund-Gold je Gegnerstufe, Zeilen der Sonder-Buffs nach TSO.boost, Liste der Stufenaufstiege. */
const winGold=sd=>Math.round(15+sd.L*2.5);
function winBuff(Rw){if(Rw.xpB)Rw.lines.push(`<b style="color:#ffd23d">★ EP-Buff: +${fmt(Rw.xpB)} EP</b>`);if(Rw.goldB)Rw.lines.push(`<b style="color:#3fe0a0">◉ Gold-Buff: +${fmt(Rw.goldB)} Gold</b>`)}
const upsHTML=ups=>ups.length?`<ul>${ups.map(u=>`<li><span>${esc(u[0].name)} <span style="color:${RAR[effR(u[0])].c}">${stars(effR(u[0]))}</span></span><span>Lv ${u[1]} ${u[2]?'<em>Aufstieg!</em>':u[1]>=maxLv(u[0])?'<span class="mut">Max.</span>':''}</span></li>`).join('')}</ul>`:''
/* Kette am Rundenende: ohne Taktik-Talisman 0 wie bisher, sonst bleibt der größte Anteil eines lebenden Trägers (weltinsel.js, §118) */
function chainCarry(){let v=0;for(const h of heroes)if(!h.dead&&h.tal&&h.tal.e==='kfen'&&h.tal.v>v)v=h.tal.v;return v?WIS.keep(chain,v):0}
/* Jagd-Punkte am Rundenende (jagdwacht.js, §117): Schaden der Runde mit dem Runden-Multiplikator, Breakpoints nach Boss-Leben.
   Schreibt nur in sd.hj (Kampfzustand); die Wertung macht das Ende der Jagd (meta.js). Text entsteht nur hier, nie im Bild. */
function huntRound(){if(typeof JGW==='undefined')return;const b=foes.find(f=>f.boss),n=JGW.tick(sd.hj,dmgDone,turn,b?b.hp/b.mhp:1);
  float(FW/2,FH*.3,JGW.mText(sd.hj),'#ffd36a',14);if(n)float(FW/2,FH*.36,JGW.bpText(sd.hj)+'!','#7ae0ff',17)}
async function victory(){
  phase='end';const seq=bseq;SFX.win();
  if(sd.hunt&&sd.endModal){await wait(900);if(seq===bseq)sd.endModal('win');return}
  for(const h of heroes)if(!h.dead)(async()=>{const q=heroPos(h);for(let i=0;i<8;i++)fx.push({k:'star',x:q.x+(Math.random()-.5)*50,y:q.y-40*q.s-Math.random()*60,col:ELEM[h.el].l,t:-Math.random()*.6,d:.8});for(let i=0;i<2;i++){await tween(h,{oy:-28},170);await tween(h,{oy:0},190)}h.win=1})();
  for(let i=0;i<70;i++)parts.push({x:Math.random()*FW,y:-10-Math.random()*60,vx:(Math.random()-.5)*60,vy:60+Math.random()*80,l:2+Math.random(),col:['#ffe27a','#ff8fd0','#7cf3ff','#8fffc0','#fff'][i%5],r:2.4,conf:1});
  jingle('victory');await wait(1200);if(seq!==bseq)return;
  bump('stages');const Rw={gems:0,gold:sd.goldGain+winGold(sd),xp:sd.xp,items:[],ess:{},star:0,book:0,lines:[],next:null,back:sd.back||stageBack};
  if(sd.kind==='main'){const first=sd.L>save.cleared,S=LOOT.cfg().STORY,rb=LOOT.rbOf('story',sd.lootMods);Rw.gems=(first?sd.gems:0)+(LOOT.hit(S.gem,Math.random)?S.gemN:0);   /* Chancen: loot.js (STORY) */
    const nd=sd.named?S.item.named:sd.boss?S.item.boss:LOOT.hit(S.item.p,Math.random)?1:0;for(let i=0;i<nd;i++)Rw.items.push(makeItem(sd.L,rollItemR(sd.L,(sd.named?S.itemB.named:sd.boss?S.itemB.boss:S.itemB.norm)+rb),0));
    if(LOOT.hit(S.ess,Math.random)||sd.boss)Rw.ess[sd.el]=sd.boss?S.essN.boss:S.essN.norm;if(first)save.cleared=sd.L;mapReg=Math.min(REGIONS.length-1,Math.floor(save.cleared/PER));
    if(sd.named&&first){Rw.lines.push(`<b style="color:#fff">${sd.ri>=25?'Epilog '+(sd.ri-24)+'/'+(REGIONS.length-25):'Splitter '+(sd.ri+1)+'/25'}</b>`);store();await wait(500);await playStory(`r${sd.ri}.win`,sd.ri)}
    const L=sd.L;if(L<MAXST)Rw.next=()=>startStage(L+1);Rw.again=()=>startStage(L)}
  else if(sd.win)sd.win(Rw);
  if(typeof lootFinish==='function')lootFinish(Rw,sd.src||sd.kind,sd.lootMods,sd.L,sd.el);   /* Zugewinn und Zusatz-Drops (loot.js) */
  TSO.boost(Rw,save.twr.buf,Date.now());winBuff(Rw);
  battleLoot(Rw);grant(Rw);const ups=Rw.xp?xpTeam(Rw.xp,sd.squad):[];store();updGems();if(typeof checkAch==='function')checkAch();
  jingle('victory');
  modal(`<h2>${Rw.title||'Sieg!'}</h2><p class="sub">${esc(sd.title||'Stufe '+sd.L)}${Rw.xp?` · +${fmt(Rw.xp)} EP`:''}</p>${rewardHTML(Rw)}<p class="bstat"><span>✦ Gleichklang ×${sparkN}</span><span>⛓ Längste Kette ${chainMax}</span></p>
    ${upsHTML(ups)}
    <div class="acts">${Rw.next?'<button class="btn" data-a="next" type="button">Weiter</button>':''}${Rw.again?'<button class="btn alt" data-a="again" type="button">Nochmal</button>':''}<button class="btn alt" data-a="back" type="button">Zurück</button></div>`,
    {next:()=>{closeModal();Rw.next()},again:()=>{closeModal();Rw.again()},back:()=>{closeModal();show(Rw.back)}})}
function grant(Rw){save.gems+=Rw.gems||0;if(Rw.akern)save.akern=(save.akern||0)+Rw.akern;save.gold+=Rw.gold||0;save.star+=Rw.star||0;save.books+=Rw.book||0;for(const e in Rw.ess)save.ess[e]+=Rw.ess[e];
  for(const it of Rw.items){it.u=++save.iu;if(save.items.length>=300){save.dust+=SALV.dust(it);it.auto=1}else save.items.push(it)}
  if(Rw.bag)for(const k in Rw.bag)save.bag[k]=(save.bag[k]||0)+Rw.bag[k];if(Rw.tals)for(const t of Rw.tals){t.u=++save.tu;save.tals.push(t)}if(Rw.sp)for(const id in Rw.sp){const o=save.owned[id];if(o)o.sp=(o.sp||0)+Rw.sp[id]}
  if(Rw.hero){Rw.heroLab=gainHero(Rw.hero,Rw.heroTier)}}
function rewardHTML(Rw){const chips=[];if(Rw.gems)chips.push(`<span><i class="gem"></i>+${Rw.gems}</span>`);if(Rw.gold)chips.push(`<span><i class="coin"></i>+${fmt(Rw.gold)}</span>`);
  for(const e in Rw.ess)if(Rw.ess[e])chips.push(`<span><i class="edot" style="--ec:${ELEM[e].c}"></i>+${Rw.ess[e]} ${ESSN[e]}</span>`);
  if(Rw.star)chips.push(`<span>✦ +${Rw.star} Sternenstaub</span>`);if(Rw.akern)chips.push(`<span style="color:#ffe9a8">◆ +${Rw.akern} Aufstiegskern${Rw.akern>1?'e':''}</span>`);if(Rw.bag)for(const k in Rw.bag)if(Rw.bag[k]){const B=BIT[k]||tmatOf(k)||(typeof DG2!=='undefined'&&DG2.MAT[k]);if(B)chips.push(`<span>${B.ic} +${Rw.bag[k]} ${B.n}</span>`)};if(Rw.tals)for(const t of Rw.tals)chips.push(`<span style="color:${RAR[t.r].c}">${TAL[t.e].ic} ${esc(TAL[t.e].n)} ${stars(t.r)}</span>`);if(Rw.book)chips.push(`<span>📖 +${Rw.book} Kunstbuch</span>`);
  return(Rw.lines.length?`<p class="sub">${Rw.lines.join(' · ')}</p>`:'')+(chips.length?`<div class="rw">${chips.join('')}</div>`:'')+
    (Rw.hero?`<div class="drops"><div style="--rc:${RAR[Rw.heroTier||Rw.hero.r].c}"><img src="${portraitURL(fm(Rw.hero))}" alt=""><span><b>${esc(Rw.hero.name)}</b><small>${stars(Rw.heroTier||Rw.hero.r)} · ${Rw.heroLab||''}</small></span></div></div>`:'')+
    (Rw.items.length?`<div class="drops">${Rw.items.map(it=>`<div style="--rc:${RAR[it.r].c}"><img src="${itemURL(it)}" alt=""><span><b>${esc(itemName(it))}</b><small>${itemDesc(it)}${it.auto?' · Inventar voll, zu '+SALV.dust(it)+' Staub zerlegt':''}</small></span></div>`).join('')}</div>`:'')}
function defeat(){phase='end';SFX.lose();const back=sd.back||stageBack;
  if(sd.lose)sd.lose();if(sd.endModal)return sd.endModal('lose');   /* eigenes Ende (meta.js) ruft sein jingle selbst, z. B. Sieg-Jingle bei neuem Rekord */
  jingle('defeat');
  modal(`<h2>Niederlage</h2><p class="sub">Dein Team ist gefallen. Levele deine Helden, entwickle sie weiter, beschwöre neue oder nutze Elementvorteile.</p>
    <div class="acts">${sd.noRetry?'':'<button class="btn" data-a="again" type="button">Erneut</button>'}<button class="btn alt" data-a="team" type="button">Team</button><button class="btn alt" data-a="back" type="button">Zurück</button></div>`,
    {again:()=>{closeModal();sd.again?sd.again():startStage(sd.L)},team:()=>{closeModal();show('vTeam')},back:()=>{closeModal();show(back)}})}
function timeUp(){phase='end';if(sd.timeUp)sd.timeUp();else defeat()}
$('flee').addEventListener('click',()=>{if(phase==='end')return show(sd&&sd.back||stageBack);
  const rz=!!(sd.retreat&&sd.endModal);
  modal(`<h2>${rz?'Rückzug?':'Flucht?'}</h2><p class="sub">${rz?'Der Kampf endet, dein bisheriger Schaden wird gewertet.':'Der Kampf endet ohne Belohnung.'}</p><div class="acts"><button class="btn" data-a="y" type="button">${rz?'Zurückziehen':'Fliehen'}</button><button class="btn alt" data-a="x" type="button">Weiterkämpfen</button></div>`,
    {y:()=>{closeModal();bseq++;if(sd.flee)sd.flee();if(rz){phase='end';return sd.endModal('flee')}phase='idle';show(sd.back||stageBack)}})});
$('bAuto').addEventListener('click',()=>{save.opt.auto=!save.opt.auto;store();syncCards()});
$('bSpd').addEventListener('click',()=>{save.opt.spd=spd()===1?2:1;store();syncCards()});
$('vBattle').addEventListener('pointerdown',e=>{if(sd&&sd.aeG&&typeof AEFX!=='undefined'&&!e.target.closest('.bbar'))AEFX.gateSkip()},true);   /* Antippen kürzt den Dimensionsriss ab (die Kopfleiste bleibt bedienbar) */
cv.addEventListener('pointerdown',e=>{if(phase!=='player')return;const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
  for(const f of alive(foes)){const p=foePos(f);if(Math.hypot(x-p.x,y-(p.y-f.r*p.s))<f.r*p.s*1.4+12){target=f;SFX.tap();return}}});
function autoStep(dt){if(!save.opt.auto||phase!=='player'||view!=='vBattle'||!$('modal').hidden)return;autoT-=dt*spd();if(autoT>0)return;
  const h=heroes.find(x=>!x.dead&&!x.acted);if(!h)return;autoT=.42;const md=bestMode(h);
  if(!md&&h.hp<h.mhp*.5&&alive(foes).some(f=>f.charge)){autoT=.3;return heroGuard(h)}heroAct(h,md)}

function drawFx(c,f,W,H){const k=Math.max(0,f.t/f.d),b=f.big||1;if(f.t<0)return;c.save();c.globalAlpha=Math.max(0,1-k*k);
  switch(f.k){
  case'syncw':{if(f.f.dead)break;const p=foePos(f.f),rad=f.f.r*p.s*(1.7-.6*k);c.globalAlpha=.9*(1-k*.6);c.strokeStyle='#7cf3ff';c.lineWidth=3;c.shadowColor='#7cf3ff';c.shadowBlur=GQ<2?10:0;c.beginPath();c.arc(p.x,p.y-f.f.r*p.s,rad,-Math.PI/2,-Math.PI/2+6.283*(1-k));c.stroke();break}
  case'wave':{const x=-60+k*(W+120);c.strokeStyle=f.col;c.lineWidth=10*b;c.shadowColor=f.col;c.shadowBlur=GQ<2?20:0;c.beginPath();c.arc(x,f.y,90*b,-1.1,1.1);c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(x-6,f.y,84*b,-.9,.9);c.stroke();break}
  case'drop':{const y=f.y-200*(1-Math.min(1,k*2.2));c.translate(f.x,y);c.shadowColor=f.col;c.shadowBlur=GQ<2?24:0;poly(c,[[-12*b,-120*b],[12*b,-120*b],[14*b,-10],[0,14*b],[-14*b,-10]]);c.fillStyle=lg(c,-14,0,14,0,['#fff',f.col,'#fff']);c.fill();
    if(k>.45){c.globalAlpha=1-k;c.strokeStyle=f.col;c.lineWidth=4;c.beginPath();c.ellipse(0,20,(k-.45)*260*b,(k-.45)*60*b,0,0,7);c.stroke()}break}
  case'cut':{c.strokeStyle='#fff';c.shadowColor=f.col;c.shadowBlur=GQ<2?30:0;c.lineWidth=(k<.5?k*2:1)*7*b;c.beginPath();c.moveTo(-20,H*.18);c.lineTo(W*Math.min(1,k*2.2)+20,H*.62);c.stroke();
    if(GQ<2){c.globalAlpha=.4*(1-k);c.fillStyle=f.col;c.fillRect(0,0,W,H)}break}
  case'beam':{c.strokeStyle=f.col;c.shadowColor=f.col;c.shadowBlur=GQ<2?22:0;c.lineWidth=12*b*(1-k);c.beginPath();c.moveTo(f.x0,f.y0);c.lineTo(f.x1,f.y1);c.stroke();c.strokeStyle='#fff';c.lineWidth=3;c.stroke();break}
  case'rain':{c.strokeStyle=f.col;c.lineWidth=2.4;c.shadowColor=f.col;c.shadowBlur=GQ<2?8:0;for(let i=0;i<26*b;i++){const j=i%f.xs.length,x=(f.xs[j]||W/2)+((i*37)%70-35),ty=(f.ys&&f.ys[j])||H*.6,q=(k*1.6+i*.05)%1,y=q*(ty+30)-30;c.beginPath();c.moveTo(x-8,y-20);c.lineTo(x,y+8);c.stroke()}break}
  case'quake':{c.strokeStyle=f.col;c.lineWidth=3;c.shadowColor=f.col;c.shadowBlur=GQ<2?12:0;for(let i=0;i<7;i++){c.beginPath();let x=W*((f.x0??.45)+(f.span??.55)*(i+.5)/7),y=f.y||H*.62;c.moveTo(x,y);for(let j=0;j<5;j++){x+=((i*j*13)%17-8)*1.5;y-=H*.06*k*b;c.lineTo(x,y)}c.stroke()}
    for(let i=0;i<10;i++){c.fillStyle='#8a7a6a';ell(c,W*((f.x0??.45)+(f.span??.55)*((i*.13)%1)),(f.y||H*.6)-k*120*Math.abs(Math.sin(i))*b,4,4)}break}
  case'chain':{c.translate(f.x,f.y);c.rotate(k*9);c.shadowColor=f.col;c.shadowBlur=GQ<2?18:0;c.strokeStyle=f.col;c.lineWidth=7;c.globalAlpha*=.6;c.beginPath();c.arc(0,0,96*b,0,5.2);c.stroke();c.globalAlpha=Math.max(0,1-k*k);c.strokeStyle='#fff';c.lineWidth=3;c.setLineDash([7,5]);c.beginPath();c.arc(0,0,96*b,0,5.2);c.stroke();c.setLineDash([]);
    c.save();c.rotate(5.2);c.translate(96*b,0);poly(c,[[0,-12],[10,0],[0,14],[-10,0]]);c.fillStyle='#fff';c.fill();c.restore();break}
  case'disc':{const P=[[f.x0,f.y0],...f.xs.map((x,i)=>[x,f.ys[i]]),[f.x0,f.y0]],n=P.length-1,u=Math.min(.999,k)*n,i=Math.floor(u),q=u-i,x=P[i][0]+(P[i+1][0]-P[i][0])*q,y=P[i][1]+(P[i+1][1]-P[i][1])*q;
    c.globalAlpha=1;c.translate(x,y);c.rotate(k*40);c.shadowColor=f.col;c.shadowBlur=GQ<2?18:0;c.strokeStyle='#fff';c.lineWidth=4;c.beginPath();c.arc(0,0,14*b,0,7);c.stroke();c.strokeStyle=f.col;c.lineWidth=2.4;c.beginPath();c.arc(0,0,9*b,0,7);c.stroke();
    for(let j=0;j<8;j++){c.save();c.rotate(j*.785);poly(c,[[13*b,-2.4],[22*b,0],[13*b,2.4]]);c.fillStyle='#fff';c.fill();c.restore()}break}
  case'lash':{const e=Math.min(1,k*1.6);c.shadowColor=f.col;c.shadowBlur=GQ<2?16:0;c.strokeStyle='#fff';c.lineWidth=4*(1-k)+1;c.beginPath();for(let i=0;i<=24;i++){const u=i/24*e,x=u*W,y=f.y+Math.sin(u*12+k*14)*18*(1-u)*f.s;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
    c.strokeStyle=f.col;c.lineWidth=9*(1-k)+2;c.globalAlpha*=.5;c.stroke();break}
  case'gale':{c.shadowColor=f.col;c.shadowBlur=GQ<2?12:0;for(let i=0;i<6;i++){const x=-80+(k*1.2+i*.08)*(W+160),y=f.y+(i-2.5)*26;c.globalAlpha=.7*(1-k);c.strokeStyle=i%2?f.col:'#fff';c.lineWidth=4;c.beginPath();c.arc(x,y,40*b,-.9,.9);c.stroke()}break}
  case'sickle':{c.translate(f.x||W/2,f.y||H*.4);c.rotate(k*7);c.shadowColor=f.col;c.shadowBlur=GQ<2?26:0;c.fillStyle=f.col;c.beginPath();c.arc(0,0,110*b,-.4,2.2);c.arc(18,-12,95*b,2.2,-.4,true);c.fill();break}
  case'circle':{for(const h of heroes){if(h.dead)continue;const p=heroPos(h);c.save();c.translate(p.x,p.y);c.scale(1,.3);c.rotate(k*4);c.strokeStyle=f.col;c.lineWidth=2.5;c.shadowColor=f.col;c.shadowBlur=GQ<2?14:0;
      c.beginPath();c.arc(0,0,34,0,7);c.stroke();c.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;c.lineTo(Math.cos(a)*34,Math.sin(a)*34)}c.closePath();c.stroke();c.restore();
      c.fillStyle=lg(c,0,p.y-140,0,p.y,[f.col+'00',f.col+'88']);c.fillRect(p.x-12*b,p.y-140*(1-k*.5),24*b,140)}break}
  case'dome':{const al=alive(heroes);if(!al.length)break;const ps=al.map(heroPos),x0=Math.min(...ps.map(q=>q.x)),x1=Math.max(...ps.map(q=>q.x)),y0=Math.min(...ps.map(q=>q.y)),y1=Math.max(...ps.map(q=>q.y)),cx=(x0+x1)/2;
    c.strokeStyle=f.col;c.lineWidth=3;c.shadowColor=f.col;c.shadowBlur=GQ<2?18:0;c.fillStyle=f.col+'22';c.beginPath();c.ellipse(cx,y1+6,(x1-x0)/2+55,(y1-y0+120)*Math.min(1,k*3),0,Math.PI,0);c.fill();c.stroke();
    c.globalAlpha*=.5;c.beginPath();c.ellipse(cx,y1+6,(x1-x0)/2+55,22,0,0,7);c.stroke();break}
  case'proj':{const e=Math.min(1,k),ah=f.w==='bogen'?-40:f.w==='armbrust'?-10:-22,x=f.x0+(f.x1-f.x0)*e,y=f.y0+(f.y1-f.y0)*e+ah*Math.sin(e*Math.PI);c.globalAlpha=1;
    if(f.w==='bogen'||f.w==='armbrust'){const a=Math.atan2((f.y1-f.y0)+ah*Math.PI*Math.cos(e*Math.PI),f.x1-f.x0);c.translate(x,y);c.rotate(a);c.shadowColor=f.col;c.shadowBlur=GQ<2?12:0;
      c.globalAlpha=.45;c.strokeStyle=f.col;c.lineWidth=7;c.beginPath();c.moveTo(-46,0);c.lineTo(-8,0);c.stroke();c.globalAlpha=1;c.strokeStyle='#fff';c.lineWidth=2.2;c.beginPath();c.moveTo(-24,0);c.lineTo(8,0);c.stroke();c.fillStyle='#fff';poly(c,[[13,0],[4,-4.5],[4,4.5]]);c.fill()}
    else if(f.w==='chakram'){c.translate(x,y);c.rotate(k*30);c.shadowColor=f.col;c.shadowBlur=GQ<2?14:0;c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(0,0,11,0,7);c.stroke();c.strokeStyle=f.col;c.lineWidth=2;c.beginPath();c.arc(0,0,7,0,7);c.stroke();
      for(let i=0;i<6;i++){c.save();c.rotate(i*1.047);poly(c,[[10,-2],[17,0],[10,2]]);c.fillStyle='#fff';c.fill();c.restore()}}
    else if(f.w==='faecher'){const a=Math.atan2(f.y1-f.y0,f.x1-f.x0);c.translate(x,y);c.rotate(a);c.shadowColor=f.col;c.shadowBlur=GQ<2?14:0;c.strokeStyle=f.col;c.lineWidth=5;c.globalAlpha=.7;c.beginPath();c.arc(-4,0,16,-1.1,1.1);c.stroke();c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.arc(-4,0,16,-.9,.9);c.stroke()}
    else{c.shadowColor=f.col;c.shadowBlur=GQ<2?18:0;for(let i=4;i>0;i--){const e2=Math.max(0,e-i*.07),x2=f.x0+(f.x1-f.x0)*e2,y2=f.y0+(f.y1-f.y0)*e2+ah*Math.sin(e2*Math.PI);c.globalAlpha=.55-i*.11;c.fillStyle=f.col;ell(c,x2,y2,7-i,7-i)}
      c.globalAlpha=1;c.fillStyle=f.col;ell(c,x,y,9,9);c.fillStyle='#fff';ell(c,x,y,4.5,4.5)}break}
  case'meteor':{const e=Math.min(1,k*1.8),x=f.x+90*(1-e),y=f.y-260*(1-e);c.globalAlpha=1;c.shadowColor=f.col;c.shadowBlur=GQ<2?24:0;
    if(e<1){c.strokeStyle=hexA(f.col,.5);c.lineWidth=12;c.beginPath();c.moveTo(x+50,y-140);c.lineTo(x,y);c.stroke();c.fillStyle=f.col;ell(c,x,y,13,13);c.fillStyle='#fff';ell(c,x,y,6,6)}
    else{const q=(k-.555)/.445;c.globalAlpha=1-q;c.fillStyle=f.col;ell(c,f.x,f.y,40*q+10,(40*q+10)*.4);c.strokeStyle='#fff';c.lineWidth=3;EP(c,f.x,f.y,60*q+10,(60*q+10)*.35);c.stroke()}break}
  case'breath':{const e=Math.min(1,k*1.6);c.globalCompositeOperation='lighter';for(let i=0;i<34;i++){const u=((i*.37+k*2)%1)*e,x=f.x0-u*W*.75,y=f.y0+(H*.7-f.y0)*u*.6+Math.sin(i*2.1+k*9)*u*60,r=6+u*34;
      c.globalAlpha=(1-k)*.5*(1-u*.4);c.fillStyle=i%3?f.col:'#ffe27a';ell(c,x,y,r,r)}break}
  case'acid':{c.strokeStyle=f.col;c.lineWidth=3;c.shadowColor=f.col;c.shadowBlur=GQ<2?10:0;for(let i=0;i<40;i++){const j=i%f.xs.length,x=f.xs[j]+((i*29)%60-30),q=(k*1.4+i*.04)%1,y=q*(f.ys[j]+20)-20;c.beginPath();c.moveTo(x,y-14);c.lineTo(x,y);c.stroke()}
    c.globalAlpha=.5*(1-k);c.fillStyle=f.col;for(let j=0;j<f.xs.length;j++)ell(c,f.xs[j],f.ys[j]+4,30*Math.min(1,k*2),8);break}
  case'tide':{const x=W*(1.1-k*1.4);c.globalAlpha=Math.min(1,(1-k)*2.5);c.fillStyle=lg(c,x,0,x+W*.5,0,['#ffffffcc',hexA(f.col,.8),hexA(f.col,0)]);c.beginPath();c.moveTo(x,H);
    for(let i=0;i<=10;i++){const yy=H*.5-Math.sin(i/10*Math.PI)*H*.12+Math.sin(i+k*12)*8;c.lineTo(x+i*W*.05,yy)}c.lineTo(x+W*.5,H);c.closePath();c.fill();break}
  case'star':{c.globalAlpha=Math.sin(Math.min(1,k)*Math.PI);star4(c,f.x,f.y-k*24,3+7*Math.sin(k*Math.PI),f.col);break}
  case'runes':{for(const h of heroes){if(h.dead)continue;const p=heroPos(h);for(let i=0;i<4;i++){const a=k*8+i*1.57;c.fillStyle=f.col;c.font='900 14px serif';c.textAlign='center';c.fillText('ᚱᚨᛟᛉ'[i],p.x+Math.cos(a)*30,p.y-40-k*30+Math.sin(a)*10)}}break}
  case'x':{c.translate(f.x,f.y);c.strokeStyle=f.col;c.lineWidth=5*(1-k)+1;c.shadowColor=f.col;c.shadowBlur=GQ<2?12:0;const r=30*b*(.5+k);c.beginPath();c.moveTo(-r,-r);c.lineTo(r,r);c.moveTo(r,-r);c.lineTo(-r,r);c.stroke();break}
  case'phoenix':{c.globalCompositeOperation='lighter';const x=-W*.2+k*W*1.4,y=f.y-Math.sin(k*Math.PI)*60,fl=Math.sin(k*30);c.translate(x,y);
    for(let i=0;i<26;i++){const u=i/26;c.globalAlpha=(1-k*.6)*(1-u)*.55;c.fillStyle=i%2?f.col:f.l;ell(c,-u*W*.45,Math.sin(u*9+k*20)*14*u,22*(1-u)+4,14*(1-u)+3)}
    c.globalAlpha=1-k*.5;c.shadowColor=f.col;c.shadowBlur=GQ<2?30:0;c.fillStyle=f.l;
    for(const sg of[-1,1]){c.beginPath();c.moveTo(-10,0);c.quadraticCurveTo(-40,sg*(70+fl*30),-120,sg*(90+fl*40));c.quadraticCurveTo(-60,sg*30,-10,0);c.fill()}
    c.fillStyle='#fff';ell(c,10,0,30,13);c.beginPath();c.moveTo(34,-4);c.lineTo(58,0);c.lineTo(34,6);c.fill();c.fillStyle=f.col;ell(c,22,-3,4,4);break}
  case'serpent':{c.globalCompositeOperation='lighter';const e=Math.min(1,k*1.5),x0=f.x,y0=f.y+20;c.lineCap='round';
    for(let i=0;i<40;i++){const u=i/40;if(u>e)break;const x=x0-110+u*220+Math.sin(u*7+k*6)*30,y=y0-u*230+Math.cos(u*6)*40;c.globalAlpha=(1-k)*(.4+.6*(1-u));c.fillStyle=i%3?f.col:f.l;ell(c,x,y,26*(1-u*.6),20*(1-u*.6))}
    if(e>=1){const x=x0+110+Math.sin(7+k*6)*30,y=y0-230+Math.cos(6)*40;c.globalAlpha=1-k;c.fillStyle='#fff';ell(c,x,y,22,14);c.fillStyle=f.col;ell(c,x+8,y-4,4,4)}break}
  case'thorns':{c.shadowColor=f.col;c.shadowBlur=GQ<2?14:0;for(let j=0;j<f.xs.length;j++)for(let i=0;i<5;i++){const x=f.xs[j]+(i-2)*22,hh=(90+i%2*50)*Math.min(1,k*2.6)*(1-Math.max(0,k-.7)*3);if(hh<=0)continue;
      c.fillStyle=lg(c,x,f.ys[j],x,f.ys[j]-hh,['#3d6b1e',f.col,f.l]);c.beginPath();c.moveTo(x-9,f.ys[j]+6);c.quadraticCurveTo(x-4+Math.sin(i)*12,f.ys[j]-hh*.5,x+(i-2)*6,f.ys[j]-hh);c.quadraticCurveTo(x+6,f.ys[j]-hh*.4,x+9,f.ys[j]+6);c.fill()}
    c.globalAlpha=.5*(1-k);for(let j=0;j<f.xs.length;j++){c.fillStyle=f.l;for(let i=0;i<6;i++)ell(c,f.xs[j]+Math.cos(i+k*5)*40,f.ys[j]-60-k*90+Math.sin(i*2)*20,3,3)}break}
  case'dragon':{c.globalCompositeOperation='lighter';const e=Math.min(1,k*1.6);c.lineCap='round';c.lineJoin='round';
    const pts=[];for(let i=0;i<=30;i++){const u=i/30*e;pts.push([W*(1.05-u*1.1),H*.18+Math.sin(u*10+k*8)*H*.08+u*H*.1])}
    for(const [w,cl,al] of[[26,f.col,.35],[12,f.l,.7],[4,'#fff',1]]){c.globalAlpha=al*(1-k*.7);c.strokeStyle=cl;c.lineWidth=w;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
    const hd=pts[pts.length-1];c.globalAlpha=1-k*.6;c.fillStyle='#fff';ell(c,hd[0],hd[1],18,11);c.strokeStyle=f.l;c.lineWidth=3;c.beginPath();c.moveTo(hd[0]+4,hd[1]-8);c.lineTo(hd[0]+20,hd[1]-24);c.moveTo(hd[0]+10,hd[1]-6);c.lineTo(hd[0]+30,hd[1]-14);c.stroke();
    if(k>.45)for(let j=0;j<f.xs.length;j++){c.globalAlpha=(1-k)*1.6;c.strokeStyle=j%2?'#fff':f.l;c.lineWidth=4;c.beginPath();let x=f.xs[j]+10,y=0;c.moveTo(x,y);while(y<f.ys[j]-30){y+=H*.07;x+=((j*7+y)%23)-11;c.lineTo(x,y)}c.stroke()}break}
  case'swords':{c.shadowColor=f.col;c.shadowBlur=GQ<2?18:0;for(let j=0;j<f.xs.length;j++)for(let i=0;i<4;i++){const d=Math.max(0,Math.min(1,k*2.2-i*.14)),x=f.xs[j]+(i-1.5)*18,y=f.ys[j]-30-(1-d)*H*.7;
      c.save();c.translate(x,y);c.rotate(.08*(i-1.5));c.globalAlpha=d<1?1:Math.max(0,1-(k-.6)*2.5);c.fillStyle=lg(c,-5,0,5,0,[f.l,'#fff',f.l]);poly(c,[[-5,-70],[5,-70],[5,-6],[0,6],[-5,-6]]);c.fill();c.fillStyle='#e8c24a';c.fillRect(-12,-76,24,5);c.fillRect(-2.5,-96,5,20);c.restore();
      if(d>=1&&k<.8){c.globalAlpha=.5*(1-k);c.strokeStyle=f.l;c.lineWidth=2;c.beginPath();c.ellipse(x,f.ys[j]-24,26*(k+.2),7,0,0,7);c.stroke()}}
    if(GQ<2){c.globalAlpha=.25*Math.sin(k*Math.PI);c.fillStyle=f.l;c.fillRect(0,0,W,H)}break}
  case'void':{const r=Math.max(0,Math.sin(Math.min(1,k*1.4)*Math.PI*.5)*90*(1-Math.max(0,k-.8)*5));if(r<1)break;c.globalAlpha=Math.min(1,(1-k)*3);
    c.fillStyle='rgba(10,0,20,.5)';c.fillRect(0,0,W,H);c.translate(f.x,f.y);c.rotate(k*6);
    for(let i=0;i<6;i++){c.rotate(Math.PI/3);c.strokeStyle=i%2?f.col:f.l;c.lineWidth=3;c.shadowColor=f.col;c.shadowBlur=GQ<2?16:0;c.beginPath();c.arc(0,0,r*1.6,0,1.4);c.stroke()}
    {const g=c.createRadialGradient(0,0,0,0,0,Math.max(1,r));g.addColorStop(0,'#000');g.addColorStop(.7,'#1a0430');g.addColorStop(1,hexA(f.col,0));c.fillStyle=g}ell(c,0,0,r,r);
    c.strokeStyle=f.l;c.lineWidth=2;for(let i=0;i<5;i++){const a=i*1.26-k*4;c.beginPath();c.moveTo(Math.cos(a)*r*.4,Math.sin(a)*r*.4);c.quadraticCurveTo(Math.cos(a+.6)*r*1.6,Math.sin(a+.6)*r*1.6,Math.cos(a+1)*r*2.2,Math.sin(a+1)*r*2.2);c.stroke()}break}
  case'pillar':{c.fillStyle=lg(c,f.x-30,0,f.x+30,0,[f.col+'00','#ffffff',f.col+'00']);c.shadowColor=f.col;c.shadowBlur=GQ<2?30:0;c.fillRect(f.x-26*(1-k*.5),0,52*(1-k*.5),f.y+10);break}
  }c.restore()}
function drawCut(c,W,H,dt){cut.t+=dt;if(cut.t/cut.d>=1){cut=null;return}BNFX.draw(c,W,H,cut,ELEM[cut.h.el],pimg(cut.h),GQ)}
function drawFoeUnit(c,f,dt,zi){const p=foePos(f),dz=f.die||0;f.flash=Math.max(0,f.flash-dt);
  if(f.ae&&typeof AEFX!=='undefined')AEFX.mark(c,f,p.x,p.y,p.s*(f.boss?zi:1),time,0);   /* Äther-Boss: Hof und Ring hinter dem Körper */
  if(dz>0&&GQ<2)c.filter=`brightness(${1+dz*2.4})`;
  if(f.hero){c.save();c.globalAlpha=f.alpha;c.translate(p.x,p.y);c.scale(-1,1);if(f.hvs!==f.hero){f.hv=Object.assign(f.hv||{},f.hero);f.hvs=f.hero}f.hv.i=f.i;drawHero(c,f.hv,0,0,p.s*(1+dz*.15),time);
    if(f.flash>0){c.globalAlpha=.5;c.fillStyle='#fff';ell(c,0,-40*p.s,24*p.s,40*p.s)}c.restore()}
  else{const q=f.flash>0&&!dz?Math.min(1,f.flash/.12):0;if(q>0){c.save();c.translate(p.x,p.y);c.scale(1+.09*q,1-.09*q);c.translate(-p.x,-p.y);drawFoe(c,f,p.x,p.y,p.s*(f.boss?zi:1),time);c.restore()}else drawFoe(c,f,p.x,p.y,p.s*(f.boss?zi:1)*(1+dz*.15),time)}
  if(f.sp)TSOFX.mark(c,f,p,time);
  if(f.ae&&typeof AEFX!=='undefined')AEFX.mark(c,f,p.x,p.y,p.s*(f.boss?zi:1),time,1);   /* Äther-Boss: Funken und Zeichen davor */
  c.filter='none'}
const HLC=new Map(),HL={x0:-175,y0:-265,w:350,h:320};
function heroLayer(c,h,s){const tr=c.getTransform(),sc=Math.hypot(tr.a,tr.b)*s,q=Math.max(.5,Math.round(sc*24)/24),key=h.id+'|'+(h.i|0)+'|'+(h.ev||0)+'|'+h.r;let e=HLC.get(key);
  if(!e||e.q!==q){if(!e){if(HLC.size>16)HLC.clear();e={cv:document.createElement('canvas'),t:-9,q:0};HLC.set(key,e)}e.q=q;e.cv.width=Math.ceil(HL.w*q);e.cv.height=Math.ceil(HL.h*q);e.cv._d=q;e.t=-9}
  if(time-e.t>=FXSLOT||e.t>time){const g=e.cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,e.cv.width,e.cv.height);g.setTransform(q,0,0,q,Math.round(-HL.x0*q),Math.round(-HL.y0*q));drawHero(g,h,0,0,1,time);e.t=time}
  c.save();c.scale(s,s);c.drawImage(e.cv,HL.x0,HL.y0,HL.w,HL.h);c.restore()}
function drawHeroUnit(c,h,dt){const p=heroPos(h),dq=c.canvas._d||0;   /* Fußpunkt auf ganze Geräte-Pixel (CLAUDE.md §38) */
  if(h.dash&&GQ===0){h.tr.push({x:p.x,y:p.y});if(h.tr.length>2)h.tr.shift()}else if(h.tr.length)h.tr.shift();
  for(let i=0;i<h.tr.length;i++){const q=h.tr[i];c.save();c.globalAlpha=.1+.07*i;c.globalCompositeOperation='lighter';drawHero(c,h,q.x,q.y,p.s,time);c.restore()}
  if(h.jz>1){c.fillStyle='rgba(0,0,0,.28)';ell(c,p.x,p.y+h.jz,18*p.s*(1-Math.min(.5,h.jz/120)),4.5*p.s)}
  if(shield>0&&!h.dead){c.strokeStyle='#a6ff8a88';c.lineWidth=2;c.beginPath();c.ellipse(p.x,p.y-36*p.s,28*p.s,44*p.s,0,0,7);c.stroke()}
  if((h.gauge>=100||h.ug>=100)&&!h.dead){const col=h.ug>=100&&h.er>=6?'#ffffff':ELEM[h.el].c;c.save();if(GQ<2){c.globalCompositeOperation='lighter';glow(c,p.x,p.y-36*p.s,46*p.s,col,.32+.14*Math.sin(time*5))}   /* Sparsam: nur der Bodenring */
    
    c.strokeStyle=hexA(col,.6);c.lineWidth=2;c.beginPath();c.ellipse(p.x,p.y,24*p.s,7*p.s,0,0,7);c.stroke();c.restore()}
  if(!h.dead&&h.hp<h.mhp*.25){c.save();c.globalAlpha=GQ<2?.25+.2*Math.sin(time*6):.4;c.strokeStyle='#ff3b3b';c.lineWidth=2.5;c.beginPath();c.ellipse(p.x,p.y,22*p.s,6*p.s,0,0,7);c.stroke();c.restore()}
  if(!h.dead&&typeof AURFX!=='undefined')AURFX.under(c,h,p.x,p.y,p.s,time);   /* Entwicklungs-Aura (hinter dem Helden) */
  if(!h.dead&&h.aa&&typeof AEAUFX!=='undefined')AEAUFX.under(c,h,p.x,p.y,p.s,time,h.aa);   /* Äther-Aura, rein kosmetisch (aeaurafx.js) */
  if(!h.dead&&typeof STAURFX!=='undefined')STAURFX.under(c,h,p.x,p.y,p.s,time);   /* Stufen-Aura 14–20 (stufenaurafx.js) */
  if(!h.dead&&typeof SGLFX!=='undefined')SGLFX.under(c,h,p.x,p.y,p.s,time);   /* Klassen-Aura 14–20 (stufenglanzfx.js, §93) */
  if(h.asc&&typeof ASCFX!=='undefined'&&!h.dead){ASCFX.under(c,h,p.x,p.y,p.s,time);if(h.ovT>0&&GQ<1){c.save();c.globalAlpha=.2;c.globalCompositeOperation='lighter';drawHero(c,h,p.x-(7+3*Math.sin(time*9))*p.s,p.y,p.s,time-.1);c.restore()}}   /* Aufstieg: Siegel, Nachbild in Überladung */
  c.save();c.translate(dq?Math.round(p.x*dq)/dq:p.x,dq?Math.round(p.y*dq)/dq:p.y);
  if(h.koA>.01){c.rotate(-h.koA*1.45);c.translate(-h.koA*4*p.s,0);c.globalAlpha=1-.3*h.koA;if(GQ<2)c.filter=`grayscale(${h.koA.toFixed(2)}) brightness(${(1-.35*h.koA).toFixed(2)})`}
  else if(h.hurt>0&&GQ<2)c.filter=ANIM.flt(h)||'sepia(1) saturate(5) hue-rotate(-45deg)';
  if(!h.dead&&h.koA<.01){
    if(h.win&&phase==='end'){c.translate(0,-Math.abs(Math.sin(time*6+h.i))*14*p.s);c.rotate(-.08)}
    else if(h.hp<h.mhp*.25&&!h.acted&&!h.dash){c.translate(0,3*p.s);c.rotate(.13+.02*Math.sin(time*3));if(((time+h.i)%2.2)<.6){c.fillStyle='#bfe8ff';ell(c,-10*p.s,-70*p.s+((time+h.i)%2.2)*30*p.s,2.2*p.s,3.4*p.s)}}
    else if((h.gauge>=100||h.ug>=100)&&!h.acted&&GQ<2)c.translate(0,-Math.abs(Math.sin(time*5+h.i))*4*p.s)}
  if(h.lean)c.rotate(h.lean);
  if(!h.dead&&h.koA<.01)ANIM.apply(c,h,time,p.s,dq);
  AURAK=.6;if(FXSLOT>0)heroLayer(c,h,p.s);else drawHero(c,h,0,0,p.s,time);AURAK=1;c.filter='none';c.restore();
  if(!h.dead&&h.koA<.01&&typeof AURFX!=='undefined')AURFX.over(c,h,p.x,p.y,p.s,time);   /* vorderer Mantelsaum (§52) */
  if(h.ovT>0&&typeof ASCFX!=='undefined')ASCFX.over(c,h,p.x,p.y,p.s,time);
  if(h.guard&&!h.dead){const pu=GQ>=2?.5:.5+.5*Math.sin(time*4);c.save();c.globalCompositeOperation=GQ>=2?'source-over':'lighter';c.translate(p.x-4*p.s,p.y-34*p.s);c.fillStyle='#6eb4ff';c.strokeStyle='#aae1ff';c.lineWidth=2.4;
    c.beginPath();c.arc(0,0,40*p.s,-.95,.95);c.arc(0,0,33*p.s,.95,-.95,true);c.closePath();c.globalAlpha=.12+.06*pu;c.fill();c.globalAlpha=.6+.3*pu;c.stroke();c.globalAlpha=.12+.06*pu;for(let i=-2;i<=2;i++){const a=i*.36;c.beginPath();c.arc(Math.cos(a)*36.5*p.s,Math.sin(a)*36.5*p.s,2.2*p.s,0,7);c.fill()}c.restore()}}
function drawFoeHud(c,f){const p=foePos(f),named=f.boss||f.elite||f.hero,lo=GQ>=2;if(f.ghp==null)f.ghp=f.hp;
  /* UI-Paket B: Leiste mit Goldfassung aus Rechtecken (kein Verlauf, keine Zeichenfolge im Bild, §36); Sparsam ohne Wippen und Pulsieren */
  const w=Math.round(Math.max(40,f.r*1.7*p.s)*(f.boss?1.2:1)),bx=Math.round(p.x-w/2),by=Math.round(p.y+8*p.s),bh=f.boss?9:7;
  c.fillStyle='#000';rr(c,bx-3,by-3,w+6,bh+6,5);c.fill();
  c.fillStyle='#8a6420';rr(c,bx-2,by-2,w+4,bh+4,4);c.fill();
  c.fillStyle='#fff0b8';c.fillRect(bx-1,by-2,w+2,1);c.fillStyle='#3a2606';c.fillRect(bx-1,by+bh+1,w+2,1);
  c.fillStyle='#12060e';c.fillRect(bx-1,by-1,w+2,bh+2);
  c.fillStyle='#ffe9c0';c.fillRect(bx,by,w*Math.max(0,Math.min(1,f.ghp/f.mhp)),bh);
  const fw=w*Math.max(0,Math.min(1,f.hp/f.mhp));
  if(fw>0){c.fillStyle=f.boss?'#c8141e':'#d8501a';c.fillRect(bx,by,fw,bh);c.fillStyle=f.boss?'#ff6a5a':'#ffb040';c.fillRect(bx,by,fw,Math.round(bh*.45));
    c.fillStyle='#ffffffb0';c.fillRect(bx,by+1,fw,1);c.fillStyle='#00000066';c.fillRect(bx,by+bh-1,fw,1)}
  {const tn=f.boss?10:4;c.fillStyle='#000000a0';for(let i=1;i<tn;i++)c.fillRect(Math.round(bx+w*i/tn),by,1,bh)}
  {const jx=bx-10,jy=by+bh/2;c.fillStyle='#000';c.beginPath();c.arc(jx,jy,6.5,0,7);c.fill();c.fillStyle='#b8913a';c.beginPath();c.arc(jx,jy,5.5,0,7);c.fill();
    c.fillStyle=ELEM[f.el].c;c.beginPath();c.arc(jx,jy,4.2,0,7);c.fill();c.fillStyle='#ffffffd0';c.beginPath();c.arc(jx-1.5,jy-1.5,1.3,0,7);c.fill()}
  if(named){c.font='900 11px Nunito,sans-serif';if(f._nmw==null)f._nmw=c.measureText(f.name).width;const pw=Math.round(Math.max(w+4,f._nmw+10)),px=Math.round(p.x-pw/2),py=by+bh+5;
    c.fillStyle='#000000c8';rr(c,px,py,pw,15,4);c.fill();c.strokeStyle='#b8913a80';c.lineWidth=1;rr(c,px+.5,py+.5,pw-1,14,4);c.stroke();
    c.textAlign='center';c.fillStyle=f.boss?'#ffd34a':'#fff';c.fillText(f.name,p.x,py+11.5)}
  SVFX.chips(c,SV.view(f),p.x,by+bh+(named?24:7));
  if(phase==='player'&&f.intent&&!f.charge){const I=INTI[f.intent.k]||INTI.atk,ix=Math.min(FW-15,p.x+f.r*.95*p.s+6),iy=p.y-f.r*2.1*p.s-6+(lo?0:Math.sin(time*4+f.i)*2);
    c.fillStyle='#000';c.beginPath();c.arc(ix,iy,13.5,0,7);c.fill();c.fillStyle='#b8913a';c.beginPath();c.arc(ix,iy,12.5,0,7);c.fill();
    c.fillStyle='#1a1430';c.beginPath();c.arc(ix,iy,10.5,0,7);c.fill();c.strokeStyle=I[1];c.lineWidth=1.5;c.beginPath();c.arc(ix,iy,9.5,0,7);c.stroke();
    c.fillStyle='#ffffff30';ell(c,ix,iy-4.5,6.5,3.2);
    c.font='13px sans-serif';c.textAlign='center';c.fillStyle='#fff';c.fillText(I[0],ix,iy+4.5);
    const tg=f.intent.tg;if(tg&&!tg.dead){if(f._itg!==tg){f._itg=tg;f._itx='→'+tg.name.slice(0,7)}const rt=ix>FW-44,lx=rt?FW-3:ix;
      c.font='900 10px Nunito,sans-serif';c.textAlign=rt?'right':'center';c.lineWidth=3;c.strokeStyle='#000';c.strokeText(f._itx,lx,iy+25);c.fillStyle=I[1];c.fillText(f._itx,lx,iy+25)}
    const tn=f.intent.n;if(tn){c.font='900 10px Nunito,sans-serif';if(f._tnn!==tn){f._tnn=tn;f._tnw=c.measureText(tn).width}const hw=f._tnw/2+3,lx=Math.max(hw,Math.min(FW-hw,ix));c.textAlign='center';c.lineWidth=3;c.strokeStyle='#000';c.strokeText(tn,lx,iy+37);c.fillStyle=I[1];c.fillText(tn,lx,iy+37)}}   /* Telegraphing (§114): Name der schweren Aktion, Text entsteht in planIntents */
  if(f.rage){c.save();c.globalAlpha=lo?.5:.35+.25*Math.sin(time*8);c.strokeStyle='#ff2a2a';c.lineWidth=4;c.beginPath();c.ellipse(p.x,p.y+2,f.r*1.3*p.s,f.r*.38*p.s,0,0,7);c.stroke();c.restore();
    c.font='900 11px Nunito,sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#000';c.strokeText('💢 WUT',bx+w-12,by-7);c.fillStyle='#ff6b6b';c.fillText('💢 WUT',bx+w-12,by-7)}
  if(f.imm){const tx=IMMT[f.imm]||(IMMT[f.imm]='🛡 '+ELEM[f.imm].n+'-immun');c.save();c.font='900 10px Nunito,sans-serif';c.textAlign='left';c.lineWidth=3;c.strokeStyle='#000';c.strokeText(tx,bx,by-(f.rage?20:7));c.fillStyle=ELEM[f.imm].l;c.fillText(tx,bx,by-(f.rage?20:7));c.restore()}
  if(f.charge){const wy=by+bh+(named?40:18),wt=f.endK?'⚠ ENDSCHLAG':'⚠ VERHEERUNG';c.save();c.font='900 15px Nunito,sans-serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#000';c.globalAlpha=lo?1:.65+.35*Math.sin(time*10);c.strokeText(wt,p.x,wy);c.fillStyle=f.endK?'#ff3a5a':'#ff6b6b';c.fillText(wt,p.x,wy);c.globalAlpha=1;
    if(phase==='player'){c.font='800 10px Nunito,sans-serif';c.lineWidth=3;c.strokeText('Karte nach unten wischen = Abwehr',p.x,wy+13);c.fillStyle='#ffd0d0';c.fillText('Karte nach unten wischen = Abwehr',p.x,wy+13)}c.restore()}
  if(!f.charge&&f.boss&&f._phx&&phase==='player'){let ri=0;for(let k=0;k<BBAR.ROWS.length;k++)if(BBAR.ROWS[k].f===f)ri=k;const wy=PHY.top+PHY.row*BBAR.COL.n+PHY.gap+PHY.line*ri+(typeof TSOFX!=='undefined'?TSOFX.rows*PHY.tso:0);   /* Grundlinie */c.save();c.font='900 12px Nunito,sans-serif';if(f._phn!==f._phx){f._phn=f._phx;f._phw=c.measureText(f._phx).width}const hw=f._phw/2+3,px=Math.max(hw,Math.min(FW-hw,p.x));c.textAlign='center';c.lineJoin='round';c.lineWidth=3;c.strokeStyle='#000';c.globalAlpha=lo?1:.75+.25*Math.sin(time*6);c.strokeText(f._phx,px,wy);c.fillStyle=f.ae?'#7cf3ff':'#ffb36a';c.fillText(f._phx,px,wy);c.restore()}   /* angekündigte Phase steht bis zum Boss-Zug fest unter der Boss-Leiste (nicht über anderen Gegnern, nicht unter den Heldenkarten) */
  if(!f.charge&&f.cdM&&!f.dead&&phase!=='end'){const near=f.cd<=2,up=bx+w+26>FW-19&&!f.rage&&!f.imm,tx=up?Math.min(FW-19,bx+w-17):bx+w+26,ty=up?by-14:by+bh/2,pu=near?(lo?.5:.5+.5*Math.sin(time*7)):0;c.save();c.fillStyle='#000000c8';c.lineWidth=2;rr(c,tx-17,ty-10,34,20,10);c.fill();
    c.strokeStyle=near?'#ff5a5a':'#ffb0a0';c.globalAlpha=near?.7+.3*pu:.67;c.stroke();c.globalAlpha=1;
    if(f._cdv!==f.cd){f._cdv=f.cd;f._cdx='☄ '+f.cd}c.font='900 12px Nunito,sans-serif';c.textAlign='center';c.fillStyle=near?'#ff8a8a':'#ffd8d0';c.fillText(f._cdx,tx,ty+4.5);c.restore()}
  if(f===target&&phase==='player'){const pu=lo?.5:.5+.5*Math.sin(time*6);c.save();c.globalAlpha=.5+.4*pu;c.strokeStyle='#ffe27a';c.lineWidth=2.5;c.beginPath();c.ellipse(p.x,p.y+2,f.r*1.15*p.s,f.r*.32*p.s,0,0,7);c.stroke();c.globalAlpha=1;
    const ty=p.y-f.r*2.3*p.s-10+(lo?0:Math.sin(time*6)*3);c.fillStyle='#ffe27a';c.strokeStyle='#3a2300';c.lineWidth=2;c.beginPath();c.moveTo(p.x-9,ty-10);c.lineTo(p.x+9,ty-10);c.lineTo(p.x,ty);c.closePath();c.fill();c.stroke();
    c.strokeStyle='#fff6d2';c.lineWidth=1;c.beginPath();c.moveTo(p.x-6,ty-8.5);c.lineTo(p.x+6,ty-8.5);c.stroke();c.restore()}}
function drawChain(c,W,H,dt){
  if(chain!==lastChain){if(chain>lastChain){chainPop=1;if(chain>=10&&Math.floor(chain/10)>Math.floor(lastChain/10)){chainCall={n:Math.floor(chain/10)*10,t:0,s:'AETHERKETTE ×'+Math.floor(chain/10)*10};SFX.sync()}}lastChain=chain;CHSTR=''+chain}
  chainPop=Math.max(0,chainPop-dt*4);sparkPop=Math.max(0,sparkPop-dt*3);
  /* UI-Paket B: unter sichtbaren Boss-Zeilen beginnen; Verläufe einmal bauen, Texte nur bei geänderter Zahl; Sparsam ohne Leuchten und Aufpoppen */
  const hi=GQ<2;let bo=0;if(typeof BBFX!=='undefined'&&typeof BBAR!=='undefined'&&BBAR.visible(phase==='end'))for(let i=0;i<BBFX.R.length;i++)if(BBFX.R[i].on)bo+=56;
  if(!CHG){CHG=[];for(let i=0;i<4;i++)CHG.push(lg(c,0,-34,0,0,CHS[i]))}
  if(sparkN>0&&phase!=='end'){if(SPKV!==sparkN){SPKV=sparkN;SPKS='✦ GLEICHKLANG ×'+sparkN}c.save();c.translate(W-14,(chain>1?102:58)+bo);if(hi){const sc=1+sparkPop*.4;c.scale(sc,sc)}c.textAlign='right';c.lineJoin='round';c.font='900 13px Nunito,sans-serif';c.lineWidth=4;c.strokeStyle='#00202c';c.strokeText(SPKS,0,0);c.fillStyle=sparkPop>.1?'#ffffff':'#9ff6ff';c.fillText(SPKS,0,0);c.restore()}
  if(chain>1){const sc=hi?1+chainPop*.45:1,big=chain>=10;c.save();c.translate(W-14,60+bo);c.scale(sc,sc);c.textAlign='right';c.lineJoin='round';
    if(CHSTR==='')CHSTR=''+chain;c.font=fontCz(big?46:38);c.lineWidth=7;c.strokeStyle='#241200';c.strokeText(CHSTR,0,0);
    c.fillStyle=CHG[chain>=30?2:chain>=20?1:big?3:0];
    if(big&&hi){c.shadowColor=chain>=20?'#7cf3ff':'#ffb000';c.shadowBlur=GQ<2?18:0}c.fillText(CHSTR,0,0);c.shadowBlur=0;
    c.font='900 13px Nunito,sans-serif';c.lineWidth=4;c.strokeText('KETTE',0,17);c.fillStyle='#ffeab0';c.fillText('KETTE',0,17);c.restore()}
  if(chainCall){chainCall.t+=dt;const k=chainCall.t/1.3;if(k>=1)chainCall=null;else{const a=k<.12?k/.12:k>.75?(1-k)/.25:1,sc=hi?1+(1-Math.min(1,k/.12))*.7:1;
    c.save();c.globalAlpha=a;c.translate(W/2,H*.3);c.scale(sc,sc);c.textAlign='center';c.font=fontCz(Math.round(Math.min(W/12,32)));c.lineWidth=7;c.lineJoin='round';c.strokeStyle='#000';
    c.strokeText(chainCall.s,0,0);c.fillStyle=CHG[1];if(hi){c.shadowColor='#7cf3ff';c.shadowBlur=GQ<2?20:0}c.fillText(chainCall.s,0,0);c.restore()}}}
/* Spiellogik pro Bild, unabhängig vom Zeichnen (Leitplanke: drawBattle verändert keinen Spielzustand):
   Zeitlupe/Hitstop-Zeit und Kugeln einsammeln (Leiste, Heilung, Gold). Wird vor drawBattle aufgerufen. */
let BDT=0;
function stepBattle(dt){const L=fit(cv);FW=L.W;FH=L.H;if(typeof BBFX!=='undefined')BBFX.sync(foes,phase==='end');if(sd.aeG&&typeof AEFX!=='undefined'&&!AEFX.gateStep(dt))aeGateEnd();   /* Uhr des Äther-Tors (Echtzeit) */
  if(phase!=='end')for(let i=0;i<foes.length;i++){const f=foes[i];if(!f.boss||f.dead)continue;const pi=BSKL.crossed(f.hp,f.mhp,(f.ph|0)|(f.phW|0));if(pi>=0){f.phW=(f.phW|0)|(1<<pi);const fp=foePos(f);float(fp.x,fp.y-132*fp.s,'⚠ '+((f.ae&&AETH.phName(f.aeK,pi))||BSKL.PHN[pi]),f.ae?'#7cf3ff':'#ffb36a',15);phMark(f)}}   /* Jeder Boss: die Phase kündigt sich an, bevor er am Zug ist (fair; Text nur beim Überschreiten, §114) */const hs=hitstop>0;BDT=hs?0:dt*spd()*(slowmo>0?.35:1);slowmo=Math.max(0,slowmo-dt);const bdt=BDT;
  for(const o of orbs){o.t+=bdt;if(o.t<.28){o.x+=o.vx*bdt;o.y+=o.vy*bdt;o.vx*=.9;o.vy*=.9}else{const tp=heroPos(o.h),tx=tp.x,ty=tp.y-30*tp.s,dx=tx-o.x,dy=ty-o.y,dd=Math.hypot(dx,dy)||1,v=Math.min(dd,(380+o.t*600)*bdt);
      o.x+=dx/dd*v;o.y+=dy/dd*v;if(dd<10){o.done=1;applyOrb(o)}}}
  orbs=orbs.filter(o=>!o.done&&o.t<3);
}
/* Bild-Schleife ohne neue Objekte (§36): Sortierliste, Schrift-Zeichenfolgen und Feld-Stopps werden wiederverwendet. */
const UQ=[],UP=[];let UN=0;
function uPush(y,f,h){let e=UP[UN];if(!e)e=UP[UN]={y:0,f:null,h:null};e.y=y;e.f=f;e.h=h;UQ[UN++]=e}
const uCmp=(a,b)=>a.y-b.y;
const FNTC=new Map(),FLDS={};
function fontCz(sz){let s=FNTC.get(sz);if(s===undefined){if(FNTC.size>=64)FNTC.clear();s='900 '+sz+'px Cinzel,serif';FNTC.set(sz,s)}return s}
function drawBattle(dt){
  const {W,H,d}=fit(cv);FW=W;FH=H;GQ=save.opt.q|0;FXS=save.opt.fxs==null?PXS.CFG.def:save.opt.fxs|0;const c=ctx;while(CD>0)c.restore();c.globalCompositeOperation='source-over';c.globalAlpha=1;c.shadowBlur=0;c.filter='none';c.setTransform(d,0,0,d,0,0);const bdt=BDT;
  const lo=GQ>=2,sk=lo?0:GQ===1?.6:1;const sx=shake&&sk?(Math.random()-.5)*shake*sk:0,sy=shake&&sk?(Math.random()-.5)*shake*sk:0;shake=Math.max(0,shake-dt*40);   /* Wackeln: Mittel ×.6, Sparsam keines (der Zähler läuft wie bisher ab) */
  if(cam.hold>0)cam.hold-=dt;else cam.tz=sd&&sd.camZ||1;const tz=lo?(sd&&sd.camZ||1):cam.tz,ck=Math.min(1,dt*9);cam.z+=(tz-cam.z)*ck;cam.x+=(cam.tx-cam.x)*ck;cam.y+=(cam.ty-cam.y)*ck;
  const cx=Math.max(0,Math.min(W,cam.x)),cy=Math.max(0,Math.min(H,cam.y));
  c.save();c.translate(sx,sy);if(cam.z>1.001){c.translate(cx,cy);c.scale(cam.z,cam.z);c.translate(-cx,-cy)}
  if(!drawPixBg(c,time,W,H,sd)){BGD=d;drawBg(c,time,sd.el,sd.ri,W,H);BGD=0}if(GQ<2)drawWeather(c,time,sd.el,W,H);
  if(sd.field){const E=ELEM[sd.field];c.save();c.globalCompositeOperation=lo?'source-over':'lighter';c.globalAlpha=lo?.18:.16+.06*Math.sin(time*2);c.fillStyle=lg(c,0,H*.55,0,H,FLDS[sd.field]||(FLDS[sd.field]=[E.c+'00',E.c]));c.fillRect(0,H*.55,W,H*.45);c.restore()}
  if(sd.ae&&typeof AEFX!=='undefined')AEFX.tint(c,W,H,time);   /* Äther-Tönung ab Etage 6000 */
  SKX.under(c,W,H,bdt);
  const zi=lo?1:intro>0?1+.06*Math.sin(Math.min(1,(1.9-intro)/.6)*Math.PI):1;
  for(const h of heroes){h.koA+=((h.dead?1:0)-h.koA)*Math.min(1,dt*7);h.hurt=Math.max(0,h.hurt-dt);ANIM.step(h,bdt)}
  for(const f of foes){if(f.ghp==null)f.ghp=f.hp;f.ghp+=(Math.max(0,f.hp)-f.ghp)*Math.min(1,dt*2.5)}
  UN=0;for(const f of foes)if(f.alpha>.01)uPush(foePos(f).y,f,null);for(const h of heroes)uPush(heroPos(h).y+(h.jz||0),null,h);UQ.length=UN;UQ.sort(uCmp);
  for(let i=0;i<UN;i++){const u=UQ[i];if(u.f)drawFoeUnit(c,u.f,dt,zi);else drawHeroUnit(c,u.h,dt)}
  c.globalAlpha=1;for(const f of foes)if(!f.dead&&f.alpha>.5)drawFoeHud(c,f);
  if(phase==='player'){for(const h of heroes)h.tc=0;for(const f of foes)if(!f.dead&&f.intent&&f.intent.tg&&!f.intent.tg.dead)f.intent.tg.tc=(f.intent.tg.tc|0)+(f.intent.k==='strong'?2:1);
    for(const h of heroes){const n=h.tc;if(!(n>0))continue;const q=heroPos(h),s=q.s;   /* Bedrohung: vier Klammern am Fuß (anders als der volle Ring bei wenig Leben) */
      c.save();c.strokeStyle='#ff5a5a';c.lineWidth=2.5;c.globalAlpha=GQ<2?.75+.2*Math.sin(time*5):.9;
      for(let k=0;k<4;k++){const a=k*Math.PI/2;c.beginPath();c.ellipse(q.x,q.y+2,30*s,9*s,0,a-.35,a+.35);c.stroke()}
      if(n>1){c.font='900 11px Nunito,sans-serif';c.fillStyle='#ffd0c8';c.textAlign='left';c.fillText(XN[Math.min(n,8)],q.x+30*s+3,q.y+6)}
      c.restore()}}
  for(const q of parts){q.x+=q.vx*bdt;q.y+=q.vy*bdt;if(!q.conf&&!q.fl)q.vy+=220*bdt;q.l-=bdt;c.globalAlpha=Math.max(0,Math.min(1,q.l*2));c.fillStyle=q.col;
    if(q.conf){c.save();c.translate(q.x,q.y);c.rotate(q.l*6);c.fillRect(-3,-1.5,6,3);c.restore()}else if(q.fl){c.save();c.globalCompositeOperation='lighter';ell(c,q.x,q.y,q.r,q.r);c.globalAlpha*=.35;ell(c,q.x,q.y,q.r*2.6,q.r*2.6);c.restore()}else ell(c,q.x,q.y,q.r,q.r)}
  {let j=0;for(let i=0;i<parts.length;i++){const q=parts[i];if(q.l>0)parts[j++]=q}parts.length=j}c.globalAlpha=1;
  for(const o of orbs){const col=o.k==='bc'?'#6fc8ff':o.k==='hc'?'#7cff9a':'#ffd34a';if(GQ<2){c.save();c.globalCompositeOperation='lighter';glow(c,o.x,o.y,15,col,.8);c.restore()}c.fillStyle=col;ell(c,o.x,o.y,3.6,3.6);c.fillStyle='#fff';ell(c,o.x-1,o.y-1,1.3,1.3)}
  for(const f of fx){f.t+=bdt;
    if(f.k){if(f.k.charCodeAt(0)===115&&f.k.charCodeAt(1)===120)SKX.drawFx(c,f,W,H);else if(f.k.charCodeAt(0)===108&&f.k.charCodeAt(1)===103&&f.k.charCodeAt(2)===95)LEG.drawFx(c,f,W,H);else drawFx(c,f,W,H);continue}
    if(f.spark){const k=f.t/.4;c.save();c.globalAlpha=Math.max(0,1-k);c.strokeStyle='#7cf3ff';c.lineWidth=3;c.shadowColor='#7cf3ff';c.shadowBlur=GQ<2?14:0;for(let i=0;i<8;i++){const a=i*.785,r1=10+k*30,r2=20+k*50;c.beginPath();c.moveTo(f.x+Math.cos(a)*r1,f.y+Math.sin(a)*r1);c.lineTo(f.x+Math.cos(a)*r2,f.y+Math.sin(a)*r2);c.stroke()}c.restore();continue}
    if(f.slash){const k=f.t/.28;c.save();c.strokeStyle=f.col;c.globalAlpha=Math.max(0,1-k);c.lineWidth=6*(1-k)+1;c.shadowColor=f.col;c.shadowBlur=GQ<2?12:0;c.translate(f.x,f.y);c.rotate(f.a);
      c.beginPath();c.arc(0,0,30+k*16,-1.2,1.2);c.stroke();c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.arc(0,0,26+k*16,-.85,.85);c.stroke();c.restore()}
    else{const k=f.t/.95,pop=f.t<.12?1.75-6.2*f.t:1,y=f.y-30*(1-Math.pow(1-Math.min(1,k*1.5),3));c.save();c.globalAlpha=Math.max(0,1-Math.max(0,(k-.62)/.38));c.translate(f.x,y);c.scale(pop,pop);
      c.font=fontCz(f.size);c.textAlign='center';c.lineJoin='round';c.lineWidth=Math.max(4,f.size*.24);c.strokeStyle='#000';c.strokeText(f.txt,0,0);
      c.fillStyle=f.size>=20?lg(c,0,-f.size*.75,0,0,['#ffffff',f.col]):f.col;c.fillText(f.txt,0,0);c.restore()}}
  {let w=0;for(let i=0;i<fx.length;i++){const f=fx[i];if(f.k?f.t<f.d:f.t<(f.spark?.4:f.slash?.28:.95))fx[w++]=f}fx.length=w}if(typeof ASCFX!=='undefined')ASCFX.frame(c,bdt);ANIM.frame(c,bdt);if(typeof VFX!=='undefined')VFX.draw(c,bdt);HFX.draw(c,bdt);if(typeof AEFX!=='undefined')AEFX.fxDraw(c,bdt);if(typeof SKIF!=='undefined')SKIF.draw(c,bdt);SKX.over(c,W,H,bdt);c.globalAlpha=1;c.restore();
  drawChain(c,W,H,dt);
  if(intro>0&&!sd.aeG){intro-=dt;const a=Math.max(0,Math.min(1,(1.9-intro)/.3,intro/.3)),bh=H*.11*a;c.fillStyle='#000';c.fillRect(0,0,W,bh);c.fillRect(0,H-bh,W,bh);
    c.globalAlpha=a;c.textAlign='center';c.font=fontCz(Math.round(Math.min(W/10,40)));c.lineWidth=6;c.strokeStyle='#000';const ty=H*.22,tx=W/2+(1-a)*80;
    if(!INTG||INTG_Y!==ty){INTG=lg(c,0,ty-30,0,ty,['#fff','#ffd34a']);INTG_Y=ty}   /* Verlauf nur bei geänderter Höhe neu */
    c.fillStyle='#e8c46a';c.fillRect(W*.12,ty-40,W*.76,1);c.fillRect(W*.12,ty+8,W*.76,1);
    c.strokeText(introName,tx,ty);c.fillStyle=INTG;c.fillText(introName,tx,ty);c.font='800 13px Nunito,sans-serif';c.fillStyle=introCol;c.fillText(introTag,W/2,ty+22);if(introSub){c.font='800 12px Nunito,sans-serif';c.lineWidth=4;c.strokeText(introSub,W/2,ty+40);c.fillStyle='#e6dcff';c.fillText(introSub,W/2,ty+40)}c.globalAlpha=1;
    if(intro<=0)banner(sd.bannerT||(sd.named?REGIONS[sd.ri][2]+'!':'Bosskampf!'),sd.ae?AECOL:'#8a1020')}
  if(cut)drawCut(c,W,H,dt);
  if(flashW>0){if(GQ<2){if(flashC!==FLK){FLK=flashC;FLS='rgb('+flashC+')'}c.globalAlpha=Math.min(.62,flashW)*(GQ?.5:1);c.fillStyle=FLS;c.fillRect(0,0,W,H);c.globalAlpha=1}   /* Vollbild-Blitz: Mittel halb, Sparsam keiner */
    flashW=Math.max(0,flashW-dt*1.8);if(flashW<=0)flashC='255,255,255'}
  if(sd.aeG&&typeof AEFX!=='undefined')AEFX.gateDraw(c,W,H,dt)}   /* Dimensionsriss über allem im Feld (die Knöpfe liegen als DOM darüber) */
function applyOrb(o){const h=o.h;if(h.dead)return;if(o.k==='bc')gain(h,3.2);else if(o.k==='hc'){if(!(sd.rule&&sd.rule.k==='noheal'))h.hp=Math.min(h.mhp,h.hp+Math.round(h.mhp*.025))}else{sd.goldGain+=Math.round(4+sd.L/6);SFX.coin()}
  if(o.k!=='gc'&&Math.random()<.3)SFX.orb();syncCards()}

/* Altar und Detail-Bühne */
const altar=$('altar'),actx=altar.getContext('2d');
const GATEC=[null,'#b08a66','#b08a66','#dfe6f0','#ffd34a','rainbow'];
/* Torfarbe je höchster Stufe: 1–5 wie bisher, 6–9 warm abgestuft, 10–14 aus der Prestige-Palette (tiers.js) */
const GATE69={6:'#ff9a4a',7:'#ff7a5a',8:'#ff5a8a',9:'#e85aff'};
/* hexA() in draw.js versteht nur #rrggbb: Regenbogenfarben deshalb als Hex ausgeben (Farbton in 24 Stufen, damit der hexA-Zwischenspeicher klein bleibt) */
function hslHex(h,sa,l){h=((Math.round(h/15)*15)%360+360)%360;sa/=100;l/=100;const k=n=>(n+h/30)%12,a=sa*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1))),x=v=>Math.round(v*255).toString(16).padStart(2,'0');return'#'+x(f(0))+x(f(8))+x(f(4))}
function gateCol(b,t){if(t==null)t=time;if(b>=10&&typeof TIERS!=='undefined')return b===14?hslHex(t*90,70,88):TIERS.main(b);const g=b>=6?GATE69[b]:GATEC[b];return g==='rainbow'?hslHex(t*240,90,65):(g||'#ffd34a')}   /* t: Sparsam übergibt die eingefrorene Zeit (§104) */
function drawAltar(dt){GQ=save.opt.q|0;const {W,H,d}=fit(altar),c=actx;c.setTransform(d,0,0,d,0,0);altarFlash=Math.max(0,altarFlash-dt*.9);
  /* Sparsam (UI-Paket D, §104): Standbild ohne Wackeln, Vollflächen-Blitz, Leuchtschatten, Funken und Drehung; tt ist die eingefrorene Zeit */
  const lo=GQ>=2,tt=lo?0:time;
  const g=c.createRadialGradient(W/2,H*.55,10,W/2,H*.55,W*.7);g.addColorStop(0,'#3a2a6e');g.addColorStop(1,'#0a0818');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.save();if(gate&&gate.best>=5&&!gate.door&&!lo){c.translate((Math.random()-.5)*6,(Math.random()-.5)*6)}
  c.save();c.translate(W/2,H*.5);c.rotate(tt*.2*(gate?4:1));c.strokeStyle='#e8c46a55';c.lineWidth=1.5;for(const r of[60,78,96]){c.beginPath();c.arc(0,0,r*H/260,0,7);c.stroke()}
  for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.fillStyle='#e8c46a88';c.fillRect(-1.5,-96*H/260,3,8)}c.restore();
  const k=H/260,cx=W/2;
  {const pc=gate?gateCol(gate.best,tt):(typeof portalCol==='function'&&portalCol())||ELEM[ELS[Math.floor(tt/2)%ELS.length]].c,py=H*.5,pw=62*k,ph=118*k,pf=gate?1+Math.min(1,gate.t):.55+.1*Math.sin(tt*1.7);
   // Nebel am Boden
   for(let i=0;i<3;i++){const x=cx+Math.sin(tt*.4+i*2)*40*k,y=H*(.84+i*.02);c.fillStyle=hexA(pc,.1);ell(c,x,y,110*k,13*k)}
   // Energiewirbel im Bogen
   c.save();c.beginPath();c.moveTo(cx-pw,py+ph*.5);c.lineTo(cx-pw,py-ph*.2);c.quadraticCurveTo(cx-pw,py-ph*.62,cx,py-ph*.62);c.quadraticCurveTo(cx+pw,py-ph*.62,cx+pw,py-ph*.2);c.lineTo(cx+pw,py+ph*.5);c.closePath();c.clip();
   const g=c.createRadialGradient(cx,py,4,cx,py,ph*.7);g.addColorStop(0,hexA('#ffffff',.55*pf));g.addColorStop(.35,hexA(pc,.5*pf));g.addColorStop(1,hexA(pc,.06));c.fillStyle=g;c.fillRect(cx-pw,py-ph,pw*2,ph*2);
   c.globalCompositeOperation='lighter';c.translate(cx,py);for(let i=0;i<5;i++){c.rotate(tt*(gate?2.4:.7)+i*1.2566);c.strokeStyle=hexA(pc,.35*pf+.1);c.lineWidth=2.2*k;c.beginPath();for(let a=0;a<4.6;a+=.2){const r=a*13*k;a?c.lineTo(Math.cos(a)*r,Math.sin(a)*r*1.5):c.moveTo(0,0)}c.stroke()}c.restore();
   // Steinsäulen und Bogen
   const stone=lg(c,cx-pw-16*k,0,cx-pw+4*k,0,['#2a2440','#6a5f8a','#2a2440']);
   for(const sd of[-1,1]){const x=cx+sd*(pw+8*k);c.fillStyle=lg(c,x-9*k,0,x+9*k,0,['#1a1530','#5a4f7a','#1a1530']);c.fillRect(x-9*k,py-ph*.25,18*k,ph*.78);c.strokeStyle='#e8c46a99';c.lineWidth=1.4;c.strokeRect(x-9*k,py-ph*.25,18*k,ph*.78);
     for(let i=0;i<5;i++){const y=py-ph*.15+i*ph*.14;c.fillStyle=hexA(pc,.35+.55*Math.max(0,Math.sin(tt*2.2+i+sd)));c.font=`bold ${10*k}px serif`;c.textAlign='center';c.fillText('ᚠᚢᚦᚨᚱ'[i],x,y+4*k)}
     c.fillStyle='#e8c46a';c.fillRect(x-12*k,py+ph*.5,24*k,5*k);c.fillRect(x-12*k,py-ph*.27,24*k,4*k)}
   c.strokeStyle='#e8c46a';c.lineWidth=5*k;c.lineCap='round';c.beginPath();c.moveTo(cx-pw-8*k,py-ph*.2);c.quadraticCurveTo(cx-pw-8*k,py-ph*.7,cx,py-ph*.7);c.quadraticCurveTo(cx+pw+8*k,py-ph*.7,cx+pw+8*k,py-ph*.2);c.stroke();
   c.strokeStyle=hexA(pc,.8);c.lineWidth=1.6*k;c.shadowColor=pc;c.shadowBlur=lo?0:14;c.stroke();c.shadowBlur=0;
   c.fillStyle=lg(c,0,py-ph*.78,0,py-ph*.62,['#ffe9a0','#9a6a18']);poly(c,[[cx-9*k,py-ph*.64],[cx,py-ph*.8],[cx+9*k,py-ph*.64],[cx,py-ph*.58]]);c.fill();c.fillStyle=pc;ell(c,cx,py-ph*.68,2.6*k,2.6*k);
   // aufsteigende Funken
   if(!lo){c.save();c.globalCompositeOperation='lighter';for(let i=0;i<18;i++){const u=(time*.25+i*.0556)%1,x=cx+Math.sin(i*5.1+time)*pw*.9,y=py+ph*.5-u*ph*1.1;c.globalAlpha=Math.sin(u*3.14)*.9;c.fillStyle=i%3?pc:'#fff';c.fillRect(x,y,2*k,2*k)}c.restore()}}
  if(gate&&gate.door){gate.t+=dt;DOORFX.draw(c,W,H,dt);gateCue(true);if(DOORFX.left()===0)gateFinish()}   /* Tor-Öffnung 7★–20★ (doorgatefx.js) */
  else if(gate){gate.t+=dt;const gt=gate.t,col=gateCol(gate.best,tt),op=Math.min(1,Math.max(0,(gt-.5)/.9));
    const gw=70*k,gh=110*k,gy=H*.5;c.save();c.shadowColor=col;c.shadowBlur=lo?0:30+op*40;c.fillStyle=col;c.globalAlpha=.25+op*.75;c.fillRect(cx-gw,gy-gh/2,gw*2,gh);c.restore();
    c.fillStyle='#fff';c.globalAlpha=op;c.fillRect(cx-gw*op*.9,gy-gh/2+4,gw*op*1.8,gh-8);c.globalAlpha=1;
    for(const sg of[-1,1]){c.save();c.translate(cx+sg*gw*(1+op*.9),gy);c.fillStyle=lg(c,-gw/2,0,gw/2,0,['#2a2040','#4a3a70','#2a2040']);c.fillRect(sg>0?0:-gw,-gh/2,gw,gh);
      c.strokeStyle=col;c.lineWidth=2;c.strokeRect(sg>0?0:-gw,-gh/2,gw,gh);c.restore()}
    poly(c,[[cx-gw-8,gy-gh/2],[cx,gy-gh/2-30*k],[cx+gw+8,gy-gh/2]]);F(c,lg(c,0,gy-gh/2-30*k,0,gy-gh/2,['#ffe9a0','#7a5410']),1.5);
    if(!lo)for(let i=0;i<16;i++){const a=time*2+i*.4,r=(60+gt*90)*k;star4(c,cx+Math.cos(a)*r,gy+Math.sin(a)*r*.6,3*k,col)}
    if(gate.pal)TFX.altarOverlay(c,W,H,gate,time);
    else if(gate.best>=5&&gt>1.4&&!lo){c.globalAlpha=Math.min(.7,(gt-1.4));c.fillStyle=`hsl(${(time*300)%360},90%,70%)`;c.fillRect(0,0,W,H);c.globalAlpha=1}}
  else{const cy=H*.5+Math.sin(tt*1.5)*4*k,E=ELEM[ELS[Math.floor(tt/2)%ELS.length]];
    c.fillStyle='#e8c46a';ell(c,cx,H*.9,74*k,11*k);c.fillStyle='#7a5410';ell(c,cx,H*.915,64*k,7*k);
    c.save();c.shadowColor=E.c;c.shadowBlur=lo?0:30+altarFlash*60;
    poly(c,[[cx,cy-62*k],[cx+30*k,cy-20*k],[cx+22*k,cy+38*k],[cx,cy+56*k],[cx-22*k,cy+38*k],[cx-30*k,cy-20*k]]);F(c,lg(c,cx-30*k,cy-60*k,cx+30*k,cy+56*k,['#ffffff',E.c,E.d]),1.5);c.restore();
    c.strokeStyle='#ffffff99';c.lineWidth=1.2;c.beginPath();c.moveTo(cx,cy-62*k);c.lineTo(cx,cy+56*k);c.moveTo(cx-30*k,cy-20*k);c.lineTo(cx+30*k,cy-20*k);c.stroke();
    if(!lo)for(let i=0;i<10;i++){const a=time*.8+i*.628,r=(80+Math.sin(time+i)*8)*k;star4(c,cx+Math.cos(a)*r,cy+Math.sin(a)*r*.45,(2+Math.sin(time*3+i)*1.5)*k,'#fff')}}
  c.restore();
  if(altarFlash>0&&!lo){c.fillStyle=`rgba(255,255,255,${altarFlash*.8})`;c.fillRect(0,0,W,H)}}
const dcv=$('dcv'),dctx=dcv.getContext('2d'),DASC={asc:0,el:'glut',i:0,ovT:0,id:0,rst:0};
const DRI={hain:0,glut:1,flut:2,sturm:3,licht:4,schatten:5,frost:6,erde:7,zeit:8,aether:9,seuche:10};
/* Platzierung des Helden auf der Heldenseite (ab Patch 0.6): die ganze Figur (Krone, Flügel, Waffe) passt zwischen Namenszeile/Formenleiste oben und Bänder unten.
   Gerechnet wird nur, wenn sich Held, Form, Größe oder Grafik ändern; im Bildlauf wird verglichen und das letzte Ergebnis benutzt. */
const DLAY={sig:-1,s:1,x:0,y:0};
function detLay(fh,W,H,bh,cln){
  const m=HLAY.mode(),sg=HLAY.sig(fh.id,fh.r,fh.path?fh.path.length:0,W,H,bh,cln?1:0,detTop,m,typeof GQ!=='undefined'?GQ:0,typeof polLv==='function'?polLv():1);
  if(sg===DLAY.sig)return DLAY;
  const top=cln?60:Math.max(detTop||170,170)+8,bottom=H-bh-2,b=HLAY.box(fh);
  HLAY.fit(DLAY,b,0,top,W,bottom,{ref:HLAY.REF[m],bs:.3,gb:HLAY.CFG.ground});DLAY.sig=sg;return DLAY}
function drawDetail(dt){GQ=save.opt.q|0;const {W,H,d}=fit(dcv),c=dctx,h=det,E=ELEM[h.el];c.setTransform(d,0,0,d,0,0);   /* Grafikstufe je Bild neu lesen (nach dem Gerätetest sofort richtig) */
  drawBg(c,time,h.el,DRI[h.el],W,H);
  const g=c.createRadialGradient(W*.6,H*.45,10,W*.6,H*.45,Math.max(W,H)*.75);g.addColorStop(0,hexA(E.c,.4));g.addColorStop(.55,hexA(E.d,.45));g.addColorStop(1,'#07060ed0');c.fillStyle=g;c.fillRect(0,0,W,H);
  if(GQ<2){c.save();c.globalCompositeOperation='lighter';c.translate(W*.6,H*.42);c.rotate(time*.06);for(let i=0;i<16;i++){c.rotate(Math.PI/8);c.fillStyle=i%2?'#ffffff08':'#ffffff12';c.beginPath();c.moveTo(0,0);c.lineTo(-40,-H);c.lineTo(40,-H);c.fill()}c.restore()}
  /* Energiebänder (nur Hoch) */
  if(GQ===0){c.save();c.globalCompositeOperation='lighter';c.lineCap='round';for(let j=0;j<3;j++){const y0=H*(.5+j*.09),a=time*1.2+j*2;c.beginPath();for(let i=0;i<=24;i++){const xx=-20+i*(W+40)/24,yy=y0-i*(H*.018)+Math.sin(i*.5+a)*14;i?c.lineTo(xx,yy):c.moveTo(xx,yy)}
    c.strokeStyle=hexA(j===1?'#ffd27a':E.l,.22);c.lineWidth=j===1?18:10;c.stroke();c.strokeStyle=hexA('#ffffff',.55);c.lineWidth=2;c.stroke()}
  c.font='700 16px serif';c.fillStyle='#ffe2a0';c.globalAlpha=.55;const gl='ᚨᛖᛏᚺᛖᚱᚲᛚᛁᛜᛖᚾ';for(let i=0;i<22;i++){const u=((i/22)+time*.03)%1,xx=-20+u*(W+40),yy=H*.59-u*24*H*.018*1.8+Math.sin(u*12+time*1.2+2)*14;c.fillText(gl[i%gl.length],xx,yy)}c.restore()}
  const cln=$('detail').classList.contains('clean'),bh=cln?0:$('dBands').offsetHeight;
  let ev=detForm??evOf(h.id);if(evoFx){evoFx.t+=dt;ev=evoFx.t<1.5?evoFx.from:evoFx.to}
  const fh=formOf(h,ev),LY=detLay(fh,W,H,bh,cln),s=LY.s,x=LY.x,y=LY.y;
  if(evoFx&&GQ<2){const t=evoFx.t;
    if(t<1.5){for(let i=0;i<24;i++){const a=i*.2618+t*2,r=(1-t/1.5)*Math.max(W,H)*.6+20;c.strokeStyle=E.l;c.globalAlpha=.7;c.lineWidth=2;c.beginPath();c.moveTo(x+Math.cos(a)*r,y-50*s+Math.sin(a)*r);c.lineTo(x+Math.cos(a)*(r+40),y-50*s+Math.sin(a)*(r+40));c.stroke()}c.globalAlpha=1}}
  if(typeof AURFX!=='undefined')AURFX.under(c,fh,x,y,s,time,detForm==null||detForm===evOf(h.id)?ASC.rankOf(save.owned[h.id],effR(h)):0);   /* Entwicklungs-Aura */
  if(typeof AEAUFX!=='undefined'&&typeof AEAU!=='undefined')AEAUFX.under(c,fh,x,y,s,time,detAA);   /* Äther-Aura (kosmetisch), nachgeschlagen in renderDetail, nicht im Bild */
  if(typeof STAURFX!=='undefined')STAURFX.under(c,fh,x,y,s,time);   /* Stufen-Aura 14–20, in der Vorschau mit dem Vorschau-Stern */
  if(typeof SGLFX!=='undefined')SGLFX.under(c,fh,x,y,s,time,cln||!detFreeR?0:Math.max(16,Math.min(x-detFreeL,(actFold?W:detFreeR)-x))/s);   /* Klassen-Aura 14–20 (§93), in die freie Spalte eingepasst */
  if(typeof ASCFX!=='undefined'){const ar=ASC.rankOf(save.owned[h.id],effR(h));if(ar&&(detForm==null||detForm===evOf(h.id))){DASC.asc=ar;DASC.el=h.el;DASC.i=0;DASC.ovT=0;DASC.id=h.id;DASC.rst=fh.rst;if(!ASCFX.SEAL.has('s'+ar+'|'+h.el))ASCFX.seal(ar,h.el);ASCFX.under(c,DASC,x,y,s,time)}}   /* Aufstieg: Siegel auf der Heldenseite */
  drawHero(c,{...fh,i:0},x,y,s,time);
  if(typeof AURFX!=='undefined'&&!evoFx)AURFX.over(c,fh,x,y,s,time,detForm==null||detForm===evOf(h.id)?ASC.rankOf(save.owned[h.id],effR(h)):0);   /* vorderer Mantelsaum (§52) */
  if(evoFx){const t=evoFx.t;if(t<1.5&&GQ<2){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=t/1.5;c.fillStyle=E.l;ell(c,x,y-45*s,34*s*(1+t/3),52*s*(1+t/3));c.restore()}
    const fl=t>=1.5&&t<2.3?1-(t-1.5)/.8:0;if(fl>0){c.globalAlpha=GQ<2?fl:.15;c.fillStyle=GQ<2?'#fff':'#ffd86a';c.fillRect(0,0,W,H);c.globalAlpha=1}   /* Sparsam: kurzer goldener Schimmer statt Weißblitz */
    if(t>=1.5){const a=Math.min(1,(t-1.5)/.4)*(t>4.5?Math.max(0,1-(t-4.5)):1);c.globalAlpha=a;c.textAlign='center';c.font=`900 ${Math.round(Math.min(W/11,34))}px Cinzel,serif`;c.lineWidth=6;c.strokeStyle='#000';
      const er=h.r+evoFx.to,txt=stars(er)+' '+(EVON[er]||'');const ty=H*.24;c.strokeText('Evolution!',W/2,ty);c.fillStyle='#ffe27a';c.fillText('Evolution!',W/2,ty);
      c.font=`900 ${Math.round(Math.min(W/16,22))}px Cinzel,serif`;c.strokeText(txt,W/2,ty+30);c.fillStyle=RAR[er].c;c.fillText(txt,W/2,ty+30);c.globalAlpha=1;
      if(GQ<2)for(let i=0;i<10;i++){const a=t*3+i*.628,r=60+((t-1.5)*80)%60;star4(c,x+Math.cos(a)*r*s/1.2,y-50*s+Math.sin(a)*r*s/1.2,4,'#fff')}}
    if(t>5.5){evoFx=null;$('detail').classList.remove('evoing')}}
  if(GQ<2){c.fillStyle='#fff';for(let i=0;i<14;i++){const px=(i*137+time*12)%W,py=(i*71+time*(10+i))%H;c.globalAlpha=.3+.3*Math.sin(time*2+i);ell(c,px,H-py,1.6,1.6)}c.globalAlpha=1}}

/* Schmiede und Ausrüstung */
let gfilt='alle';
function renderGear(){$('dust').textContent=save.dust;$('gN').textContent=`${save.items.length}/300`;$('tspN').textContent=save.twr.tsp;
  /* UI-Paket D (§104): gesperrte Knöpfe nennen ihren Grund, volles Inventar sperrt das Schmieden (forge() lehnte es schon ab) */
  const full=save.items.length>=300,l1=UID.lack(save.dust,60),l2=UID.lack(save.gems,15);
  $('f1').disabled=full||l1>0;$('f2').disabled=full||l2>0;$('wf1').textContent=full?'Inventar voll':l1?`Es fehlen ${l1} Staub`:'';$('wf2').textContent=full?'Inventar voll':l2?`Es fehlen ${l2} Juwelen`:'';
  $('gBulk').disabled=!save.items.some(it=>itemOwner(it.u)==null);
  $('bromP').src=portraitURL(CAST.brom.h);$('fLv').textContent=save.vil.forge;
  $('gchips').innerHTML=[['alle','Alle'],['frei','Frei'],['an','Angelegt'],['leg','Legendär+'],['pr','Prestige 10–14'],['ae','Äther 15–20']].map(([k,n])=>`<button type="button" data-g="${k}" class="${gfilt===k?'on':''}">${n}</button>`).join('');
  const list=save.items.filter(it=>gfilt==='alle'||(gfilt==='leg'?it.r>=5:gfilt==='pr'?it.r>=10&&!GEAR.isAe(it.r):gfilt==='ae'?GEAR.isAe(it.r):(gfilt==='frei')===(itemOwner(it.u)==null))).sort((a,b)=>b.r-a.r||b.v-a.v);
  $('igrid').innerHTML=list.map(it=>`<button class="tile${it.r>=10?' ipr':''}${GEAR.isAe(it.r)?' iae':''}" type="button" data-u="${it.u}" title="${esc(itemName(it))} · ${GEAR.label(it.r)}" style="--rc:${RAR[it.r].c}"><img src="${itemURL(it)}" alt=""><span class="st">${stars(it.r)} <i class="irn">${rn(it.r)}</i></span>
    <span class="tn">${UID.nb(GEAR.short(it))}</span>${itemOwner(it.u)!=null?'<span class="tm">An</span>':''}</button>`).join('')||`<p class="mut">${UID.gearEmpty(gfilt,save.items.length)}</p>`;
  if(typeof renderTalGear==='function')renderTalGear()}
$('gchips').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(b){gfilt=b.dataset.g;renderGear()}});
$('gBack').addEventListener('click',()=>show('vVil'));
function forge(gem){const L=Math.max(1,save.cleared),fb=(save.vil.forge-1)*3;let r;
  if(save.items.length>=300)return info('Inventar voll','Zerlege zuerst etwas Ausrüstung.');
  if(gem){if(save.gems<15)return;save.gems-=15;r=Math.max(3,rollItemR(L,20+fb))}else{if(save.dust<60)return;save.dust-=60;r=Math.max(2,rollItemR(L,8+fb))}
  const it=makeItem(L+save.vil.forge*5,r,++save.iu);save.items.push(it);store();updGems();renderGear();tone(500,.15,'square',.04,900);tone(900,.3,'triangle',.04,1400,.12);
  modal(`<h2>${r>=4?'Meisterwerk!':'Geschmiedet!'}</h2><img class="bigicon" src="${itemURL(it)}" alt=""><p style="color:${RAR[r].c};font-weight:900;margin:8px 0 2px">${stars(r)} ${esc(itemName(it))}</p><p class="sub">${itemDesc(it)}</p>
    <div class="acts stick"><button class="btn" data-a="x" type="button">Weiter</button></div>`)}
$('f1').addEventListener('click',()=>forge(false));$('f2').addEventListener('click',()=>forge(true));
$('igrid').addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(!b)return;const it=getItem(+b.dataset.u),ow=itemOwner(it.u),dv=SALV.dust(it);
  const ck=GEAR.upCheck(it,TOWER.maxTier(save.twr.best)),up=ck.why==='cap'?null:ck.up,uc=GEAR.upCost(it.r),ud=GEAR.upDust(it.r),canUp=!!up&&!ck.why&&save.twr.tsp>=uc&&save.dust>=ud;   /* über 14 nur bis zur Fundstufe des Turm-Rekords, nur wenn der Wert steigt, nur mit Turm-Splittern (Block 2, §120) */
  modal(`<h2 style="font-size:24px">${esc(itemName(it))}</h2><img class="bigicon" src="${itemURL(it)}" alt=""><p style="color:${RAR[it.r].c};font-weight:900;margin:8px 0 2px">${GEAR.label(it.r)}</p>
    <p class="sub">${itemDesc(it)}<br>Gefunden auf Stufe ${it.L}${ow!=null?` · angelegt bei ${esc(HEROES[ow].name)}`:''}</p>
    ${up?`<p class="upline">Aufwerten auf <b style="color:${RAR[up.r].c}">${GEAR.label(up.r)}</b>: ${GEAR.short(it)} → <b>${GEAR.short(up)}</b><br><small>${ck.why==='tier'?`${up.r}★ erst ab ${floorName(TOWER.tierFrom(up.r),null,true)} (dein Rekord: ${floorName(save.twr.best)}) · ◆ ${uc} Turm-Splitter`:`Kosten: ◆ ${uc} Turm-Splitter (du hast ${save.twr.tsp})${ud?` · ${ud} Aetherstaub`:''}`}</small></p>`:`<p class="upline"><small>${ck.why==='cap'?`Wert am Deckel: über ${GEAR.CLS_R}★ wird dieses Teil nicht stärker.`:'Höchste Stufe erreicht.'}</small></p>`}
    <div class="acts stick">${up?`<button class="btn" data-a="up" type="button" ${canUp?'':'disabled'}>Aufwerten</button>`:''}${ow!=null?'<button class="btn alt" data-a="off" type="button">Ablegen</button>':`<button class="btn alt" data-a="sal" type="button">Zerlegen (+${dv} Staub)</button>`}<button class="btn alt" data-a="x" data-focus type="button">Schließen</button></div>`,
    {up:()=>{if(!canUp)return;save.twr.tsp-=uc;save.dust-=ud;Object.assign(it,GEAR.upgraded(it));store();SFX.tap();closeModal();renderGear();tone(700,.15,'triangle',.04,1200);tone(1100,.25,'sine',.04,1600,.1)},
     off:()=>{const e=save.owned[ow].eq;e[e.indexOf(it.u)]=null;store();closeModal();renderGear()},
     sal:()=>{save.items=save.items.filter(x=>x.u!==it.u);save.dust+=dv;store();closeModal();renderGear();dustNote(dv,1);tone(300,.2,'square',.04,120)}})});
/* Rückmeldung nach dem Zerlegen: „+X“ neben dem Staub (verschwindet nach 4 s), Staubzeile bleibt aktuell */
let dgT=0;function dustNote(d,n){const e=$('dustGain');if(!e)return;e.textContent=` +${fmt(d)}${n>1?` (${n} Teile)`:''}`;e.hidden=false;clearTimeout(dgT);dgT=setTimeout(()=>{e.hidden=true},4000)}
/* Massen-Zerlegen nach Seltenheit: nur freie Teile (nichts Getragenes), Vorschau je Stufe und Summe, Legendär+ nur mit zweiter Bestätigung */
let bulkSel={};
function openBulk(confirm){const worn=u=>itemOwner(u)!=null,gs=SALV.groups(save.items,worn),sel={};for(const g of gs)if(bulkSel[g.r])sel[g.r]=true;bulkSel=sel;
  const list=SALV.pick(save.items,worn,sel),sum=SALV.total(list),risk=SALV.risky(sel);
  const rows=gs.map(g=>`<button type="button" class="brow${sel[g.r]?' on':''}${SALV.prot(g.r)?' prot':''}" data-a="tg" data-r="${g.r}" aria-pressed="${!!sel[g.r]}" style="--rc:${RAR[g.r].c}"><b>${sel[g.r]?'☑':'☐'} ${GEAR.label(g.r)}</b><span>${g.n}× · +${fmt(g.dust)}</span></button>`).join('');
  if(confirm&&list.length){modal(`<h2>Wirklich zerlegen?</h2><p class="sub">${list.length} Teile, darunter <b>Legendär oder höher</b>, werden unwiderruflich zu <b>+${fmt(sum)} Staub</b>.</p><div class="acts"><button class="btn" data-a="go2" type="button">Ja, zerlegen</button><button class="btn alt" data-a="back" data-focus type="button">Zurück</button></div>`,
    {go2:()=>bulkDo(list),back:()=>openBulk(0)});return}
  modal(`<h2>Massen-Zerlegen</h2><p class="sub">Nur Teile, die kein Held trägt. Wähle die Seltenheiten, die weg sollen.</p>
    <div class="bulk">${rows||'<p class="mut">Keine freien Teile.</p>'}</div>
    <p class="bsum" aria-live="polite"><span class="bs1">${list.length?`Auswahl: <b>${list.length} Teile</b> · <b>+${fmt(sum)} Staub</b> (danach ${fmt(save.dust+sum)})`:'Noch nichts gewählt.'}</span><small class="warn">${risk?'Enthält Legendär oder höher: wird noch einmal nachgefragt.':''}</small></p>
    <div class="acts stick"><button class="btn" data-a="go" type="button" ${list.length?'':'disabled'}>Zerlegen</button><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {tg:b=>{const r=+b.dataset.r;bulkSel[r]=!bulkSel[r];openBulk(0)},go:()=>{if(!list.length)return;if(risk)openBulk(1);else bulkDo(list)}})}
function bulkDo(list){const worn=u=>itemOwner(u)!=null,ids=new Set(),keep=[];let d=0,n=0;
  for(const it of list)if(!worn(it.u)){ids.add(it.u);d+=SALV.dust(it);n++}
  for(const it of save.items)if(!ids.has(it.u))keep.push(it);
  save.items=keep;save.dust+=d;bulkSel={};store();closeModal();renderGear();dustNote(d,n);info('Zerlegt',`${n} Teile · +${fmt(d)} Aetherstaub`);tone(300,.2,'square',.04,120)}
$('gBulk').addEventListener('click',()=>{SFX.tap();openBulk(0)});

/* Story */
let story=null;
const scv=$('scv'),sctx=scv.getContext('2d');
function playStory(key,ri,opt){return new Promise(res=>{opt=opt||{};const lines=opt.lines||storyLines(key);if(!lines||!lines.length)return res();
  if(key)save.seen[key]=1;store();story={lines,i:0,ri:ri||0,res,shown:0,full:'',enter:0,hero:opt.hero,rival:opt.rival};Music.want(opt.music||(/^r24|\.boss$/.test(key||'')?'boss':'story'));$('story').hidden=false;showLine()})}
function showLine(){const [who,txt]=story.lines[story.i],C=CAST[who]||CAST.erz,RG=REGIONS[story.ri];
  story.who=who;story.full=txt;story.shown=0;story.enter=0;
  $('sName').textContent=who==='boss'?`${RG[2]}, ${RG[3]}`:who==='hero'?story.hero.name:who==='rival'?story.rival.name:C.t?`${C.n}, ${C.t}`:C.n;$('sName').hidden=who==='erz';
  $('sBox').classList.toggle('narr',who==='erz');$('sBox').classList.toggle('right',who!=='ilara')}
function nextLine(){if(!story)return;if(story.shown<story.full.length){story.shown=story.full.length;return}
  story.i++;tone(600,.04,'sine',.02);if(story.i>=story.lines.length)return endStory();showLine()}
function endStory(){const r=story.res;story=null;$('story').hidden=true;bgm();r()}
$('story').addEventListener('click',e=>{if(e.target.closest('#sSkip'))return endStory();nextLine()});
window.addEventListener('keydown',e=>{if(story&&(e.key==='Enter'||e.key===' ')){e.preventDefault();nextLine()}});
function drawStory(dt){const {W,H,d}=fit(scv),c=sctx,RG=REGIONS[story.ri],el=story.hero?story.hero.el:RG[1];c.setTransform(d,0,0,d,0,0);
  story.shown=Math.min(story.full.length,story.shown+dt*55);$('sTxt').textContent=story.full.slice(0,Math.floor(story.shown));story.enter=Math.min(1,story.enter+dt*4);
  drawBg(c,time,el,story.ri,W,H);drawWeather(c,time,el,W,H);c.fillStyle='#0008';c.fillRect(0,0,W,H);
  const bh=$('sBox').offsetHeight,base=H-bh-10,s=Math.min(W/120,(base-40)/105),e=1-(1-story.enter)**3,who=story.who;
  if(who==='erz'){c.fillStyle='#fff';for(let i=0;i<30;i++){c.globalAlpha=.2+.3*Math.sin(time*2+i);ell(c,(i*97)%W,(i*53)%(H*.6),1.5,1.5)}c.globalAlpha=1;return}
  const left=who==='ilara',x=left?W*.34:W*.66,off=(1-e)*(left?-60:60);c.globalAlpha=e;
  if(who==='boss'){const f={type:RG[4],el:RG[1],named:true,alpha:1,flash:0,i:0,r:40};drawFoe(c,f,x+off,base,s*1.3,time)}
  else if(who==='rival'){const f={type:story.rival.t,el:story.rival.el,named:true,alpha:1,flash:0,i:0,r:40};drawFoe(c,f,x+off,base,s*1.2,time)}
  else if(who==='hero')drawHero(c,{...story.hero,i:0},x+off,base,s,time);
  else drawHero(c,{...CAST[who].h,i:0},x+off,base,s,time);c.globalAlpha=1}
$('chron').addEventListener('click',()=>{const seen=CHAPTERS.filter(([k])=>save.seen[k]);
  modal(`<h2>Chronik</h2><p class="sub">Erlebte Kapitel noch einmal ansehen. Splitter: ${Math.min(25,Math.floor(save.cleared/PER))}/25</p>
    <div class="ilist">${seen.map(([k,n])=>`<button class="irow" type="button" data-a="play" data-k="${k}"><span><b>${esc(n)}</b></span></button>`).join('')}</div>
    <div class="acts"><button class="btn alt" data-a="x" type="button">Schließen</button></div>`,
    {play:b=>{const k=b.dataset.k,ri=k==='intro'?0:+k.split('.')[0].slice(1);closeModal();playStory(k,ri)}})});

/* Schleife */
let last=performance.now();
const perf={t:0,n:0,slow:0};
const PF={ring:new Float32Array(240),i:0,n:0,ema:.0167,v:{},win:0,wsum:0,ok:0,cool:0,chg:0,fxOn:0,s50:0,s100:0,smax:0,sp:[],st:[],t0:performance.now()};
function perfTick(raw){if(document.hidden||raw>.5||raw<=0)return;
  PF.ring[PF.i]=raw;PF.i=(PF.i+1)%240;PF.n=Math.min(240,PF.n+1);PF.ema+=(raw-PF.ema)*.08;
  if(raw>.05){PF.s50++;if(raw>.1)PF.s100++;if(raw>PF.smax)PF.smax=raw;const at=performance.now();PF.st.push(at);if(PF.st.length>400)PF.st.splice(0,200);
    PF.sp.push({at,ms:raw*1000,v:view+(story?'+story':det?'+held':''),ph:typeof phase!=='undefined'?phase:'',fx:FXSLOT>0?1:0,rs:RS,q:save.opt.q|0});if(PF.sp.length>12)PF.sp.shift()}
  const k=view+(story?'+story':det?'+held':''),o=PF.v[k]||(PF.v[k]={n:0,s:0,m:0,a:0,b:0});o.n++;o.s+=raw;if(raw>o.m)o.m=raw;if(raw>.033)o.a++;if(raw>.05)o.b++;
  if(view==='vBattle'||det){PF.win++;PF.wsum+=raw;if(PF.cool>0)PF.cool--;
    if(PF.win>=40){const avg=PF.wsum/PF.win;PF.win=0;PF.wsum=0;
      if(save.opt.rs!==1&&PF.cool<=0){if(avg>.027&&RS>.58){RS=Math.max(.58,RS*.86);PF.cool=50;PF.chg++;PF.ok=0}
        else if(avg<.0185&&RS<1){if(++PF.ok>=3){RS=Math.min(1,RS*1.12);PF.ok=0;PF.cool=50;PF.chg++}}else PF.ok=0}}}
  if(view==='vBattle'){if(PF.ema>.03)FXSLOT=Math.min(.1,PF.ema*1.3);else if(PF.ema<.021)FXSLOT=0;if(FXSLOT>0)PF.fxOn++}else FXSLOT=0}
function perfCheck(raw){if((RS>.66&&!save.opt.qMan)||view!=='vBattle'||document.hidden||raw>.25)return;perf.t+=raw;perf.n++;
  if(perf.n>=90){const avg=perf.t/perf.n;perf.t=0;perf.n=0;if(avg>1/34&&(save.opt.q|0)<2){if(++perf.slow>=2){perf.slow=0;
    if(save.opt.qMan){if(!perf.hint){perf.hint=1;float(FW/2,FH*.16,'Tipp: ⚙ → Grafik „Mittel“ läuft flüssiger','#ffe28a',13)}}
    else{save.opt.q=(save.opt.q|0)+1;store();syncQ();float(FW/2,FH*.16,'Grafik automatisch angepasst','#c8d0e0',13)}}}else perf.slow=0}}
function loop(now){SBN=0;const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;time+=dt;perfTick(raw);perfCheck(raw);
  const hs=hitstop>0&&view==='vBattle';if(hitstop>0)hitstop-=dt;
  if(!hs)for(const a of tw){a.t+=dt*1000;const k=Math.min(1,a.t/a.ms),e=1-(1-k)**3;for(const p in a.to)a.o[p]=a.fr[p]+(a.to[p]-a.fr[p])*e;if(a.step)a.step(e);if(k>=1){a.done=1;a.res()}}
  {let j=0;for(let i=0;i<tw.length;i++){const a=tw[i];if(!a.done)tw[j++]=a}tw.length=j}
  if(story)drawStory(dt);else if(det){const dd=evoFx||typeof detStep!=='function'?dt:detStep(dt);if(dd>0)drawDetail(dd)}else if(view==='vBattle'&&sd){stepBattle(dt);drawBattle(dt);autoStep(dt)}
  else{const ad=typeof ambStep==='function'?ambStep(dt):dt;if(ad>0){if(view==='vSummon')drawAltar(ad);else if(view==='vVil')drawVil(ad);else if(view==='vHome')drawHome(ad);else if(view==='vTeam'&&typeof drawFormation==='function')drawFormation(ad)}}
  requestAnimationFrame(loop)}

/* Effekt-Stil gewechselt: vorgezeichnete Effekte neu erzeugen (Caches leeren, Kampf-Siegel neu vorwärmen) */
function fxFlush(){if(typeof TSPR!=='undefined')TSPR.clear();if(typeof SGLFX!=='undefined')SGLFX.flush();if(typeof WINGFX!=='undefined')WINGFX.flush();if(typeof ARMFX!=='undefined')ARMFX.flush();if(typeof AURFX!=='undefined')AURFX.flush();if(typeof ASCFX!=='undefined'){ASCFX.SEAL.clear();if(typeof heroes!=='undefined'&&heroes&&heroes.length)ASCFX.warm(heroes)}if(typeof PCACHE!=='undefined')PCACHE.clear()}
