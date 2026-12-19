/* Tests für das Musik- und Sound-System (CLAUDE.md §105).
   Aufruf: node tests/audio.js <www> [Port]
   Ohne Port: Regeln (audioslots.js), Engine (music.js) und Klangbibliothek (sfx2.js) gegen ein nachgebautes Web Audio in einer vm:
     Freigabe erst bei Nutzer-Interaktion, abgelehnte Freigabe ohne unbehandelte Fehler, Stimmungswechsel menu/battle/boss,
     höchstens zwei Stücke zugleich (eins blendet aus), keine hängenden Knoten nach schnellen Wechseln, einmalige Stücke ohne Wiederholung,
     Datei-Slots mit Rückfall (fehlt, Format, Fehler, Autoplay), SFX-Kanäle und Begrenzung, Stimmen-Budget, Absenken der Musik,
     Stumm/Lautstärke, „Sparsam“ ohne Hall, Echo, Filter und Begleitschichten, Boss-Steigerung, Quelltext und Leitplanken.
   Mit Port (Server auf <www>, Playwright): echtes Chromium mit Autoplay-Sperre auf 360×640 und 320×568. */
const fs=require('fs'),path=require('path'),vm=require('vm'),cp=require('child_process');
const W=path.resolve(process.argv[2]||'www'),PORT=+process.argv[3]||0,ROOT=path.resolve(W,'..');
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(W,f),'utf8');
const strip=t=>t.replace(/\/\*[^]*?\*\//g,'').replace(/(^|[^:'"\\])\/\/[^\n]*/g,'$1');
const SLOTS=rd('audioslots.js'),MUS=rd('music.js'),SX2=rd('sfx2.js'),GAME=rd('game.js'),HTML=rd('index.html');
const unhandled=[];process.on('unhandledRejection',e=>unhandled.push(String(e&&e.message||e)));

/* ================= 1) Regeln (audioslots.js) ================= */
const AUD=require(path.join(W,'audioslots.js'));
ok(AUD.check().length===0,'Tabellen sind gültig: '+AUD.check().join(' | '));
ok(AUD.MOODS.join()==='menu,battle,boss','drei Stimmungen: menu, battle, boss');
for(const m of AUD.MOODS)ok(AUD.BGM[m]&&Array.isArray(AUD.BGM[m].src),'Datei-Slot für Stimmung '+m);
ok(Object.isFrozen(AUD)&&Object.isFrozen(AUD.SCENE)&&Object.isFrozen(AUD.SFX)&&Object.isFrozen(AUD.BGM.menu.src),'Tabellen eingefroren');
{const sc=o=>AUD.sceneOf(o),m=k=>AUD.moodOf(k);
  ok(sc({view:'vHome'})==='home'&&m('home')==='menu','Startbild: Menü-Stimmung');
  ok(sc({view:'vSummon'})==='mystic'&&m('mystic')==='menu','Tor/Beschwörung: Menü-Stimmung');
  ok(sc({view:'vTeam'})==='theme'&&m('theme')==='menu','Team/Vorbereitung: Menü-Stimmung');
  ok(['vAdv','vEvent','vHunt','vArena','vVortex','vDungeon','vTrial','vWBoss'].every(v=>sc({view:v})==='map'),'Abenteuer-Maps: Kartenmusik');
  ok(sc({view:'vMap'})==='storymap'&&m('storymap')==='menu'&&AUD.bgmSlot('storymap')==='story'&&AUD.bgmSlot('story')==='story','Story-Karte und Story-Szenen teilen sich die Story-Musik');
  ok(sc({view:'vTower'})==='tower'&&sc({view:'vVil'})==='village'&&sc({view:'vGear'})==='village','Turm-Ansicht, Dorf, Ausrüstung');
  ok(sc({view:'vBattle',music:'dungeon',kind:'test'})==='dungeon'&&m('dungeon')==='battle','normaler Kampf: Kampf-Stimmung');
  ok(sc({view:'vBattle',kind:'main'})==='battle'&&sc({view:'vBattle',kind:'arena',music:'dungeon'})==='arena'&&m('arena')==='battle','Story-Kampf und Arena: Kampf-Stimmung');
  ok(sc({view:'vBattle',kind:'tower',music:'dungeon'})==='towerfight'&&m('towerfight')==='battle','Turm-Kampf: Kampf-Stimmung (nicht die ruhige Turm-Ansicht)');
  ok(sc({view:'vBattle',kind:'main',bossStage:true,bossNow:false})==='battle','Boss-Stufe vor der Bosswelle: Kampf-Stimmung');
  ok(sc({view:'vBattle',kind:'main',bossStage:true,bossNow:true})==='boss'&&m('boss')==='boss','Bosswelle: Boss-Stimmung');
  ok(sc({view:'vBattle',kind:'tower',music:'boss',bossStage:true,bossNow:false})==='towerfight'&&sc({view:'vBattle',kind:'tower',music:'boss',bossStage:true,bossNow:true})==='boss','Turm-Boss-Etage: erst Kampf, dann Boss');
  ok(sc({view:'vBattle',kind:'main',music:'final',bossStage:true,bossNow:true})==='final'&&m('final')==='boss','Finale: Boss-Stimmung mit eigenem Stück');
  ok(sc({view:'vBattle',kind:'wb',music:'boss',bossStage:true,bossNow:true})==='boss','Weltboss: Boss-Stimmung');
  ok(sc({view:'vBattle',kind:'hs',music:'boss'})==='boss','ausdrücklich gewünschte Boss-Musik ohne Boss-Kennzeichen bleibt');
  ok(AUD.sceneKey('gibtsnicht')==='theme'&&AUD.sceneKey(undefined)==='theme','unbekannte Szene fällt auf das Menü-Thema zurück');
  ok(m('victory')==='jingle'&&AUD.SCENE.victory.once&&AUD.SCENE.defeat.once,'Sieg und Niederlage sind einmalige Stücke')}
{const f=AUD.fixCfg;const d=f(null);
  ok(d.music&&d.sfx&&!d.mute&&d.mv===.6&&d.sv===.8&&d.vol===1,'Grundeinstellung');
  const x=f({music:0,sfx:false,mute:'ja',mv:7,sv:-1,vol:'abc',fremd:1,__proto__:{boese:1}});
  ok(x.music===true&&x.sfx===false&&x.mute===false&&x.mv===1&&x.sv===0&&x.vol===1&&!('fremd' in x)&&Object.keys(x).length===6,'Einstellungen bereinigt (nur bekannte Schlüssel, Werte 0..1)');
  ok(f({mv:NaN,sv:Infinity}).mv===.6&&f({mv:NaN,sv:Infinity}).sv===.8&&f({mute:true}).mute===true,'NaN/Unendlich → Standard, mute nur bei true')}
{const can=m=>/ogg/.test(m)?'probably':/mpeg/.test(m)?'maybe':'';
  ok(AUD.pickSrc(['audio/bgm/a.m4a','audio/bgm/a.ogg'],can)==='audio/bgm/a.ogg','erstes abspielbare Format gewinnt');
  ok(AUD.pickSrc(['audio/bgm/a.m4a'],can)==='','nicht unterstütztes Format → Platzhalter');
  ok(AUD.pickSrc(['audio/../x.ogg','https://x/a.ogg','img/a.ogg','audio/bgm/A b.ogg','audio/bgm/a.txt'],()=>'probably')==='','unsichere oder falsche Pfade werden nie geladen');
  ok(AUD.pickSrc(['audio/bgm/a.ogg'],()=>{throw new Error('x')})==='','canPlayType wirft → Platzhalter');
  ok(AUD.pickSrc([],can)===''&&AUD.pickSrc(null,can)==='','leerer Slot → Platzhalter');
  ok(AUD.bgmSlot('arena')==='battle'&&AUD.bgmSlot('village')==='menu'&&AUD.bgmSlot('home')==='home'&&AUD.bgmSlot('theme')==='home'&&AUD.bgmSlot('final')==='boss'&&AUD.bgmSlot('victory')==='victory','Slot-Auflösung: Szene, dann Stimmung');
  ok(AUD.bgmSrc('village',can,{menu:1})==='','gesperrter Slot (Fehler in dieser Sitzung) → Platzhalter')}
{/* Begrenzung */
  let st=AUD.newState(),p=0;for(let i=0;i<30;i++)p+=AUD.gate(st,'hitW',1000,0);ok(p===1,'30 gleichzeitige Waffentreffer → 1 Klang (Mindestabstand)');
  st=AUD.newState();p=0;for(let i=0;i<40;i++)p+=AUD.gate(st,'hit',1000+i*10,0);const C=AUD.CAT.hit;ok(p<=Math.ceil(400/C.win)*C.burst&&p>=C.burst,'schnelle Treffer: höchstens '+C.burst+' je '+C.win+' ms ('+p+')');
  st=AUD.newState();for(let i=0;i<40;i++)AUD.gate(st,'hit',1000+i*10,0);ok(AUD.gate(st,'bossSkill',1200,0)===1&&AUD.gate(st,'ult',1200,0)===1,'volle Treffer-Kanäle blockieren Boss- und Fähigkeitsklänge nicht');
  st=AUD.newState();let a=0,b=0;const s2=AUD.newState();const HK=['hit','hitW','crit','counter','dodge','hurt'];for(let i=0;i<120;i++){a+=AUD.gate(st,HK[i%6],i*25,0);b+=AUD.gate(s2,HK[i%6],i*25,2)}ok(b<a,'Sparsam: Kanal-Grenzen enger ('+b+' < '+a+')');
  st=AUD.newState();ok(AUD.gate(st,'ult',0,0)===1&&AUD.gate(st,'ult',100,0)===0&&AUD.gate(st,'ult',400,0)===1,'Mindestabstand je Klang');
  st=AUD.newState();AUD.gate(st,'ult',0,0);AUD.gate(st,'ult',100,0);ok(st.drop[AUD.CATS.indexOf('skill')]===1&&st.pass[AUD.CATS.indexOf('skill')]===1,'verworfene Klänge werden gezählt');
  st=AUD.newState();ok(AUD.gate(st,'gibtsnicht',0,0)===1,'unbekannter Klang läuft im Kanal fx');
  st=AUD.newState();let v0=0;for(let i=0;i<200;i++)v0+=AUD.voice(st,0,1,1,0);ok(v0===AUD.Q[0].voices&&AUD.active(st,0)===AUD.Q[0].voices,'Stimmen-Budget Hoch: '+v0);
  st=AUD.newState();let v2=0;for(let i=0;i<200;i++)v2+=AUD.voice(st,0,1,1,2);ok(v2===AUD.Q[2].voices,'Stimmen-Budget Sparsam: '+v2);
  st=AUD.newState();let vu=0;for(let i=0;i<200;i++)vu+=AUD.voice(st,0,1,AUD.CAT.ui.share,0);ok(vu<v0,'Menü-Klänge bekommen nur einen Teil der Stimmen');
  st=AUD.newState();for(let i=0;i<200;i++)AUD.voice(st,0,.1,1,0);ok(AUD.voice(st,200,.1,1,0)===1,'abgelaufene Stimmen werden frei');
  ok(AUD.boostOf(3,0)===3&&AUD.boostOf(3,1)===2&&AUD.boostOf(3,2)===1&&AUD.boostOf(9,0)===3&&AUD.boostOf(-1,0)===0,'Boss-Steigerung je Grafikstufe begrenzt')}
ok(AUD.fadeOf('menu','battle')<AUD.fadeOf('battle','boss')&&AUD.fadeOf('boss','jingle')<=.5&&AUD.fadeOf(null,'menu')>0&&AUD.fadeOf('menu','menu')>0,'weiche Übergänge, zum Boss länger, zum Sieg kurz');
ok(AUD.Q[2].rev===0&&AUD.Q[2].dly===0&&AUD.Q[2].filt===0&&AUD.Q[2].arp===0&&AUD.Q[2].drone===0&&AUD.Q[2].lite===1&&AUD.Q[2].voices<AUD.Q[0].voices,'Sparsam: kein Hall/Echo/Filter, keine Begleitschichten, weniger Stimmen');
ok(AUD.STYLE.battle.bpm>AUD.STYLE.menu.bpm&&AUD.STYLE.menu.calm&&!AUD.STYLE.battle.calm,'Kampf schneller und unruhiger als Menü');

/* ================= 2) Engine gegen nachgebautes Web Audio ================= */
function sandbox(opt){opt=opt||{};
  const clock={ms:0},timers=[];let tid=1;
  const C={made:0,resumes:0,suspends:0,reject:opt.reject||0,nodes:{},nodeList:[],dest:null,ac:null};
  /* AudioParam-Nachbau: Wert zur Kontextzeit aus den geplanten Ereignissen (set, linear, Ziel); cancel entfernt spätere Ereignisse */
  const now=()=>C.ac?C.ac._t:0;
  class P{constructor(v){this.v0=v;this.ev=[]}
    get value(){return this.at(now())}set value(v){this.ev.push(['set',v,now()])}
    at(t){let pv=this.v0,pt=0;for(const e of this.ev){if(e[0]==='set'){if(e[2]>t)break;pv=e[1];pt=e[2]}
        else if(e[0]==='lin'||e[0]==='exp'){if(e[2]<=t){pv=e[1];pt=e[2]}else return pv+(e[1]-pv)*Math.max(0,t-pt)/Math.max(1e-9,e[2]-pt)}
        else if(e[0]==='tgt'){if(e[2]>t)break;pv=e[1]+(pv-e[1])*Math.exp(-(t-e[2])/Math.max(1e-6,e[3]));pt=t}}return pv}
    setValueAtTime(v,t){this.ev.push(['set',v,t]);return this}linearRampToValueAtTime(v,t){this.ev.push(['lin',v,t]);return this}
    exponentialRampToValueAtTime(v,t){this.ev.push(['exp',v,t]);return this}setTargetAtTime(v,t,c){this.ev.push(['tgt',v,t,c]);return this}
    cancelScheduledValues(t){const v=this.at(t);this.ev=this.ev.filter(e=>e[2]<t);this.ev.push(['set',v,t]);return this}
    last(){for(let i=this.ev.length-1;i>=0;i--){const e=this.ev[i];if(e[0]!=='set'||i===this.ev.length-1)return e[1]}return this.v0}
    /* hörbar: jetzt lauter als die Schwelle, oder eine Rampe läuft noch zu einem hörbaren Wert */
    live(){const t=now();return this.at(t)>.001||this.ev.some(e=>e[2]>t&&e[1]>.001)}}
  const node=(type,props)=>{const o={type,outs:new Set(),id:C.nodeList.length,connect(x){this.outs.add(x);if(x&&x.ins)x.ins.add(this);return x},disconnect(){for(const x of this.outs)if(x.ins)x.ins.delete(this);this.outs.clear()},ins:new Set(),...(props||{})};
    C.nodes[type]=(C.nodes[type]||0)+1;C.nodeList.push(o);return o};
  class AC{constructor(){C.made++;C.ac=this;this.state='suspended';this._t=0;this.sampleRate=4000;this.destination=node('dest');C.dest=this.destination}
    get currentTime(){return this._t}
    resume(){C.resumes++;if(C.reject){const e=new Error('nicht erlaubt');e.name='NotAllowedError';return Promise.reject(e)}this.state='running';return Promise.resolve()}
    suspend(){C.suspends++;this.state='suspended';return Promise.resolve()}
    createGain(){return node('gain',{gain:new P(1)})}
    createOscillator(){return node('osc',{frequency:new P(440),detune:new P(0),start(){},stop(){}})}
    createBiquadFilter(){return node('filter',{frequency:new P(350),Q:new P(1)})}
    createBufferSource(){return node('src',{start(){},stop(){}})}
    createBuffer(ch,len,sr){return{numberOfChannels:ch,length:len,sampleRate:sr,duration:len/sr,getChannelData:()=>new Float32Array(len)}}
    createConvolver(){return node('conv')}
    createDelay(){return node('delay',{delayTime:new P(0)})}
    createDynamicsCompressor(){return node('comp',{threshold:new P(0),ratio:new P(1)})}
    createMediaElementSource(el){if(opt.noMES)throw new Error('kein MES');return node('mes',{el})}
    decodeAudioData(b,res){const x=this.createBuffer(1,800,4000);if(res)res(x);return Promise.resolve(x)}}
  const A={made:0,plays:0,can:opt.can||(()=>''),playReject:opt.playReject||''};
  class Au{constructor(){A.made++;(A.all=A.all||[]).push(this);this.l={};this.paused=true;this.at={};this.loop=false;this.currentTime=0;A.last=this}canPlayType(m){return A.can(m)}
    set src(v){this.at.src=v}get src(){return this.at.src||''}getAttribute(k){return k in this.at?this.at[k]:null}
    addEventListener(t,f){(this.l[t]=this.l[t]||[]).push(f)}emit(t){(this.l[t]||[]).forEach(f=>f())}
    play(){A.plays++;if(A.playReject){const e=new Error('p');e.name=A.playReject;return Promise.reject(e)}this.paused=false;return Promise.resolve()}pause(){this.paused=true}}
  const WL={},DL={};
  const win={AudioContext:opt.noAC?undefined:AC,addEventListener:(t,f)=>{(WL[t]=WL[t]||[]).push(f)}};
  const doc={hidden:false,addEventListener:(t,f)=>{(DL[t]=DL[t]||[]).push(f)},getElementById:()=>null};
  const store={};const ls={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)}};
  if(opt.cfg)store['aether-audio']=opt.cfg;
  const ctx={window:win,document:doc,localStorage:ls,Audio:Au,performance:{now:()=>clock.ms},console,Math,JSON,Object,Array,Promise,Float64Array,Float32Array,Uint8Array,Uint32Array,Set,Error,
    fetch:opt.fetch||undefined,
    setTimeout:(f,ms)=>{const id=tid++;timers.push({id,at:clock.ms+(ms||0),f,iv:0});return id},clearTimeout:id=>{const i=timers.findIndex(t=>t.id===id);if(i>=0)timers.splice(i,1)},
    setInterval:(f,ms)=>{const id=tid++;timers.push({id,at:clock.ms+ms,f,iv:ms});return id},clearInterval:id=>{const i=timers.findIndex(t=>t.id===id);if(i>=0)timers.splice(i,1)}};
  ctx.globalThis=ctx;vm.createContext(ctx);
  vm.runInContext(opt.slots||SLOTS,ctx,{filename:'audioslots.js'});vm.runInContext(MUS+'\n;this.Music=Music;this.AUD=AUD;',ctx,{filename:'music.js'});
  if(opt.sfx){/* tone() und SFX aus game.js, dann die Klangbibliothek sfx2.js */
    const a=GAME.indexOf('let ac=null;'),b=GAME.indexOf("$('mute').addEventListener");
    vm.runInContext(GAME.slice(a,b)+'\nthis.SFX=SFX;this.tone=tone;',ctx,{filename:'game-ton.js'});vm.runInContext(SX2,ctx,{filename:'sfx2.js'})}
  const flush=async()=>{for(let i=0;i<6;i++)await new Promise(r=>setImmediate(r))};
  async function advance(ms,step){step=step||10;for(let t=0;t<ms;t+=step){clock.ms+=step;if(C.ac&&C.ac.state==='running')C.ac._t+=step/1000;
      for(;;){timers.sort((x,y)=>x.at-y.at||x.id-y.id);const t0=timers[0];if(!t0||t0.at>clock.ms)break;if(t0.iv){t0.at+=t0.iv}else timers.splice(0,1);try{t0.f()}catch(e){C.err=(C.err||0)+1}}}
    await flush()}
  const gesture=async t=>{for(const f of WL[t||'pointerdown']||[])f();await flush()};
  /* Musik-Ausgänge: Gains, die nach dem Aufbau entstanden und direkt am Musik-Bus hängen */
  const graph=()=>{const L=C.nodeList,mix=L.find(x=>x.type==='gain'&&[...x.outs].some(o=>o.type==='comp'));
    const duck=mix&&L.find(x=>x.type==='gain'&&x.outs.has(mix)&&x.ins.size===1&&[...x.ins][0].type==='gain'&&[...x.ins][0].outs.size===1);
    const bus=duck&&[...duck.ins][0];return{mix,duck,bus}};
  /* Ausgang eines Stücks: Gain am Musik-Bus, das bei 0 beginnt (outGain); Hall/Echo-Rückwege sind keine Stücke */
  const outs=()=>{const g=graph();if(!g.bus)return[];return[...g.bus.ins].filter(x=>x.type==='gain'&&x.gain.ev.length&&x.gain.ev[0][0]==='set'&&x.gain.ev[0][1]===0)};
  const audible=()=>outs().filter(x=>x.gain.live()).length;
  /* spielt = Ziel hörbar (nicht am Ausblenden); weiches Ausblenden = Rampe auf 0, die länger dauert als das Abbrechen */
  const loud=()=>outs().filter(x=>x.gain.last()>.001).length;
  const longFade=()=>{const t=now();return outs().filter(x=>x.gain.last()<=.001&&x.gain.ev.some(e=>e[0]==='lin'&&e[1]<=.001&&e[2]-t>AUD.FADE.kill+.02)).length};
  return{ctx,C,A,clock,timers,advance,gesture,flush,graph,outs,audible,loud,longFade,store,fireDoc:(t)=>{for(const f of DL[t]||[])f()},M:ctx.Music};
}
(async()=>{
{/* Freigabe: kein AudioContext vor der ersten Interaktion, dann läuft die Menü-Musik */
  const S=sandbox();const M=S.M;
  M.want('home');await S.advance(500);
  ok(S.C.made===0&&M.state().run==='none'&&M.state().scene==='','vor dem ersten Tipp: kein AudioContext, keine Musik (kein Autoplay-Fehler)');
  ok(M.fire('tap')===0&&M.ok()===false,'vor dem ersten Tipp: keine Soundeffekte (nichts staut sich bis zur Freigabe)');
  await S.gesture('pointerdown');await S.advance(200);
  ok(S.C.made===1&&S.C.resumes>=1&&M.state().run==='running'&&M.state().unlocked,'erster Tipp: AudioContext angelegt und freigegeben');
  ok(M.state().scene==='home'&&M.state().mood==='menu'&&M.state().kind==='syn','Menü-Musik (Platzhalter) läuft nach der Freigabe');
  ok(S.audible()===1,'genau ein hörbares Stück');
  for(let i=0;i<5;i++)await S.gesture(['pointerdown','click','keydown','touchend','touchstart'][i]);ok(S.C.made===1,'weitere Tipps legen keinen zweiten AudioContext an');
  const tm=S.timers.filter(t=>t.iv).length;ok(tm===1,'genau ein Takt-Zeitgeber ('+tm+')');
  /* Stimmungswechsel */
  M.want('battle',1);await S.advance(50);ok(M.state().mood==='battle'&&M.state().fading===1&&S.audible()===2,'menu → battle: weicher Übergang (ein Stück blendet aus)');
  await S.advance(2000);ok(M.state().fading===0&&S.audible()===1&&S.outs().length===1,'nach dem Übergang nur noch ein Stück, altes abgebaut');
  M.want('boss',1);await S.advance(50);ok(M.state().mood==='boss'&&M.state().scene==='boss','battle → boss');
  await S.advance(2500);ok(S.outs().length===1,'nach dem Boss-Übergang ein Stück');
  /* Schnelle Wechsel: nie mehr als zwei hörbar, nichts bleibt hängen */
  let mx=0,mo=0;const keys=['home','battle','boss','map','arena','final','dungeon','victory','village','towerfight'];
  for(let i=0;i<300;i++){M.want(keys[(i*7)%keys.length],1);await S.advance(i%3?5:40,5);mx=Math.max(mx,S.loud());mo=Math.max(mo,S.longFade(),M.state().fading)}
  ok(mx<=1&&mo<=1,'300 schnelle Wechsel: höchstens ein Stück spielt ('+mx+'), höchstens eins blendet weich aus ('+mo+'), abgebrochene klingen in '+AUD.FADE.kill+' s aus');
  M.want('battle',1);await S.advance(3500);ok(S.outs().length===1&&S.audible()===1&&M.state().scene==='battle','nach schnellen Wechseln: genau ein Stück, keine hängenden Ausgänge ('+S.outs().length+')');
  ok(!S.C.err,'keine Fehler in Zeitgebern');
  /* Planung läuft weiter (kein Hängen): Oszillatoren entstehen fortlaufend */
  const o1=S.C.nodes.osc;await S.advance(2000);ok(S.C.nodes.osc>o1,'Takt plant weiter Noten');
  /* einmalige Stücke */
  M.want('victory',2);await S.advance(12000);ok(M.state().scene===''&&S.audible()===0,'Sieg-Stück endet von selbst');
  await S.gesture('pointerdown');await S.advance(300);ok(M.state().scene==='','Sieg-Stück wird beim nächsten Tipp nicht wiederholt');
  M.want('victory',2);await S.advance(100);ok(M.state().scene==='','erneute Anfrage desselben einmaligen Stücks ohne Szenenwechsel: still');
  M.want('home',3);await S.advance(100);ok(M.state().scene==='home','nach dem Sieg: neue Szene startet');
  /* Stumm, Musik aus, Lautstärke */
  M.mute(true);await S.advance(600);ok(M.cfg.mute&&S.graph().mix.gain.last()===0&&M.state().scene===''&&S.C.ac.state==='suspended','stumm: Gesamtpegel 0, Musik gestoppt, Audio angehalten (spart Rechenzeit)');
  ok(M.fire('hit')===0&&M.voice(.1)===0,'stumm: keine Soundeffekte');
  ok(JSON.parse(S.store['aether-audio']).mute===true,'Stumm wird in den Audio-Einstellungen gespeichert (nicht im Spielstand)');
  M.mute(false);await S.advance(300);ok(!M.cfg.mute&&S.C.ac.state==='running'&&M.state().scene==='home','Ton an: Audio läuft weiter, Musik der aktuellen Szene');
  M.set('music',false);await S.advance(1200);ok(M.state().scene===''&&S.outs().length===0,'Musik aus: Stück gestoppt und abgebaut');
  M.want('battle',4);await S.advance(300);ok(M.state().scene==='','Musik aus: Wechsel startet nichts');
  M.set('music',true);await S.advance(300);ok(M.state().scene==='battle','Musik an: die zuletzt gewünschte Szene läuft');
  M.set('vol',.3);ok(Math.abs(S.graph().mix.gain.last()-.3)<1e-9,'Gesamtlautstärke wirkt auf den Mix');
  M.set('vol',9);ok(M.cfg.vol===1,'Lautstärke begrenzt');M.set('unbekannt',1);ok(!('unbekannt' in M.cfg),'unbekannte Einstellung wird ignoriert');
  /* Sichtbarkeit */
  S.ctx.document.hidden=true;S.fireDoc('visibilitychange');await S.flush();ok(S.C.ac.state==='suspended','App im Hintergrund: Audio angehalten');
  S.ctx.document.hidden=false;S.fireDoc('visibilitychange');await S.advance(100);ok(S.C.ac.state==='running'&&M.state().scene==='battle','zurück: Audio läuft weiter');
  /* Boss-Steigerung */
  M.want('boss',5);await S.advance(1500);M.boost(1);M.boost(3);ok(M.state().int===3,'Boss-Steigerung bis 3 (Hoch)');
  const oB=S.C.nodes.osc;await S.advance(4000);const withB=S.C.nodes.osc-oB;
  M.want('boss',6);ok(M.state().int===0,'neuer Kampf (neue Kennung): Steigerung zurückgesetzt');const oN=S.C.nodes.osc;await S.advance(4000);ok(withB>S.C.nodes.osc-oN,'Steigerung bringt zusätzliche Schläge ('+withB+' > '+(S.C.nodes.osc-oN)+')');
  M.q(2);M.boost(3);ok(M.state().int===1,'Sparsam: Steigerung höchstens 1');M.q(0);
  ok(unhandled.length===0,'keine unbehandelten Promise-Fehler: '+unhandled.join(' | '))}

{/* Eigene Stücke (§126): echte Slots, eigene Schleife mit Überblendung, Rücksprung ohne freies Deck, Szenen- und Boss-Wechsel mit Gain-Fade */
  const S=sandbox({can:m=>/opus/.test(m)?'probably':''});const M=S.M,st=()=>M.state(),cur=()=>S.A.all.find(e=>e.at.src===st().src&&!e.paused&&e.currentTime===st().pos)||S.A.last;
  M.want('theme');await S.gesture();await S.advance(200);
  ok(st().kind==='file'&&st().slot==='home'&&st().src==='audio/bgm/home.opus','Startbild: HomescreenMusic ('+st().src+')');
  const e0=S.A.last;ok(e0.loop===false&&!e0.paused,'eigene Schleifenpunkte: keine eingebaute Schleife, die Engine springt selbst');
  const pl=S.A.plays;M.want('home');await S.advance(100);ok(st().scene==='home'&&st().fading===0&&S.A.plays===pl,'Startbild → Heim: gleiche Datei läuft nahtlos weiter');
  const L=AUD.loopOf('home'),at=AUD.loopAt(L,NaN,AUD.Q[0].tick/1000*1.5);
  ok(at>120&&at<L.b-L.xf,'Rücksprung startet vor dem Schleifenende minus Überblendung ('+at.toFixed(2)+')');
  e0.currentTime=at-.5;await S.advance(300);ok(st().loops===0&&st().decks===1,'vor dem Punkt: kein Rücksprung');
  e0.currentTime=at+.05;await S.advance(120);
  const e1=S.A.last;
  ok(st().loops===1&&st().decks===2&&e1&&e1.at.src==='audio/bgm/home.opus'&&Math.abs(e1.currentTime-L.a)<1e-9&&!e1.paused,'am Schleifenpunkt: zweites Deck startet bei loopStart ('+(e1&&e1.currentTime)+')');
  ok(st().fading===1&&S.loud()===1&&S.longFade()===1,'Überblendung: neues Deck blendet ein, altes blendet aus');
  const t0=S.C.ac._t,nOut=S.outs().find(x=>x.gain.last()>.001),ramp=nOut&&nOut.gain.ev.find(e=>e[0]==='lin');
  ok(ramp&&Math.abs(ramp[2]-t0-L.xf)<.15&&Math.abs(ramp[1]-AUD.BGM.home.vol)<1e-9,'Einblenden genau über xf auf die Slot-Lautstärke');
  await S.advance((L.xf+.7)*1000);ok(st().fading===0&&e0.paused&&!e1.paused&&st().scene==='home','nach der Überblendung: altes Deck angehalten, Szene bleibt');
  ok(S.A.made===3,'keine neuen Audio-Elemente je Schleife (Prüf-Element + 2 Decks) ('+S.A.made+')');
  /* Szenenwechsel zur Story: eigene Ausblendzeit des Slots */
  M.want('storymap');await S.advance(50);ok(st().slot==='story'&&st().fading===1,'Story-Karte: StoryMusic, Überblendung');
  const fo=S.outs().find(x=>x.gain.last()<=.001&&x.gain.ev.some(e=>e[0]==='lin'&&e[1]===0));
  ok(fo&&Math.abs(fo.gain.ev.filter(e=>e[0]==='lin').pop()[2]-S.C.ac._t-AUD.BGM.story.fade)<.1,'Ausblenden über die eigene Ausblendzeit des Ziel-Slots ('+AUD.BGM.story.fade+' s)');
  /* Schleifenpunkt, während ein Szenenwechsel noch ausblendet: kein freies Deck → Rücksprung im selben Deck mit kurzem Ab-/Aufblenden */
  const es=S.A.all.find(e=>e.at.src==='audio/bgm/story.opus');es.currentTime=AUD.loopAt(AUD.loopOf('story'),NaN,.2)+.1;await S.advance(120);
  ok(st().seeks===1&&st().loops===1&&S.A.made===3,'Schleifenpunkt ohne freies Deck: Rücksprung im selben Deck');
  await S.advance(400);ok(Math.abs(es.currentTime-AUD.BGM.story.loopStart)<1e-9&&!es.paused&&st().gain>0,'Rücksprung auf loopStart, danach wieder hörbar');
  await S.advance(2000);M.want('story');await S.advance(100);ok(st().scene==='story'&&st().fading===0,'Story-Karte → Story-Szene: nahtlos');
  es.emit('ended');await S.advance(400);ok(st().seeks===2&&Math.abs(es.currentTime)<1e-9&&!es.paused,'verpasster Punkt (Dateiende): Rücksprung statt Stille');
  /* Endgame ohne Schleifenpunkte: eingebaute Schleife */
  M.want('endgame');await S.advance(100);const eg=S.A.all.find(e=>e.at.src==='audio/bgm/endgame.opus');
  ok(st().slot==='endgame'&&eg&&eg.loop===true,'Endgame: EndGameBackround in der eingebauten Schleife');
  await S.advance(2500);
  /* Boss-Wechsel: Äther-Boss blendet über, Sieg-Jingle bleibt kurz */
  M.want('aetherboss',41);await S.advance(50);ok(st().slot==='aetherboss'&&st().mood==='boss'&&st().fading===1,'Äther-Boss: 1AetherBoss, Überblendung aus dem Endgame');
  const fb=S.outs().find(x=>x.gain.last()<=.001&&x.gain.ev.some(e=>e[0]==='lin'&&e[1]===0&&e[2]>S.C.ac._t));
  ok(fb&&Math.abs(fb.gain.ev.filter(e=>e[0]==='lin').pop()[2]-S.C.ac._t-AUD.BGM.aetherboss.fade)<.1,'Boss-Wechsel: sanftes Ausblenden über '+AUD.BGM.aetherboss.fade+' s');
  ok(AUD.fadeTo('boss','victory')===AUD.FADE.to_jingle&&AUD.fadeTo('jingle','home')===AUD.FADE.from_jingle,'Jingles behalten ihre kurzen Übergänge');
  M.q(2);await S.advance(300);ok(st().slot==='aetherboss'&&st().kind==='file','Sparsam: Dateien laufen unverändert');
  ok(S.A.made<=3&&unhandled.length===0,'höchstens zwei Decks, keine unbehandelten Fehler ('+S.A.made+')')}

{/* Abgelehnte Freigabe (Autoplay-Sperre): kein Fehler, nächster Tipp klappt */
  const S=sandbox({reject:1});const M=S.M;M.want('home');await S.gesture();await S.advance(200);
  ok(S.C.ac.state==='suspended'&&M.state().scene===''&&unhandled.length===0,'abgelehnte Freigabe: still, kein unbehandelter Fehler');
  S.C.reject=0;await S.gesture('click');await S.advance(200);ok(S.C.ac.state==='running'&&M.state().scene==='home','nächste Interaktion gibt frei und startet die Musik')}
{/* Kein Web Audio im Gerät */
  const S=sandbox({noAC:1});const M=S.M;M.want('boss');await S.gesture();await S.advance(200);
  let thr=0;try{M.fire('hit');M.voice(1);M.mute(true);M.mute(false);M.q(2);M.boost(3);M.set('mv',.2);M.state();M.duck(.3,1)}catch(e){thr=1}
  ok(!thr&&M.state().run==='none','ohne Web Audio: kein Laufzeitfehler, alles still')}
{/* gespeicherte Einstellungen kaputt */
  const S=sandbox({cfg:'{kaputt'});ok(S.M.cfg.mv===.6&&S.M.cfg.music===true,'kaputte gespeicherte Einstellungen → Standard');
  const S2=sandbox({cfg:JSON.stringify({mute:true,mv:.2})});await S2.gesture();await S2.advance(200);ok(S2.M.cfg.mute&&S2.M.state().scene===''&&S2.C.ac.state!=='running','gespeichertes Stumm: nach dem Start still (kein Freigeben)')}

{/* Sparsam: ohne Hall, Echo, Filter, Begleitschichten */
  const run=async q=>{const S=sandbox();const M=S.M;M.q(q);M.want('home');await S.gesture();await S.advance(300);const f0=S.C.nodes.filter||0,o0=S.C.nodes.osc,n0=S.C.nodeList.length;
    const conv=S.C.nodeList.find(x=>x.type==='conv'),dl=S.C.nodeList.find(x=>x.type==='delay');const ci=conv.ins.size,di=dl.ins.size;
    await S.advance(6000);return{filt:(S.C.nodes.filter||0)-f0,osc:S.C.nodes.osc-o0,nodes:S.C.nodeList.length-n0,convIn:conv.ins.size-ci,dlyIn:dl.ins.size-di,sends:M.state().sends,S,M}};
  const H=await run(0),L=await run(2);
  ok(H.filt>0&&L.filt===0,'Sparsam: keine Filter in der Musik ('+L.filt+', Hoch '+H.filt+')');
  ok(L.convIn===0&&L.dlyIn<=1&&L.sends===0&&H.sends===3,'Sparsam: Hall und Echo nicht im Signalweg');
  ok(L.nodes*2<H.nodes,'Sparsam: weniger als halb so viele Klang-Knoten ('+L.nodes+' gegen '+H.nodes+')');
  /* Umschalten zur Laufzeit */
  H.M.q(2);ok(H.M.state().sends===0&&H.M.state().q===2,'Umschalten auf Sparsam nimmt Hall/Echo sofort heraus');H.M.q(0);ok(H.M.state().sends===3,'zurück auf Hoch');
  const tmr=H.S.timers.filter(t=>t.iv);H.M.q(2);const tmr2=H.S.timers.filter(t=>t.iv);ok(tmr.length===1&&tmr2.length===1&&tmr2[0].iv===AUD.Q[2].tick,'Sparsam: langsamerer Takt, weiter genau ein Zeitgeber')}

{/* Platzhalter-Stücke: Stimmungen hörbar verschieden */
  const S=sandbox();const M=S.M,I=k=>M.info(k);
  const mn=['home','map','theme','village','mystic','tower','story'].map(I),bt=['battle','arena','dungeon','towerfight'].map(I),bo=['boss','final'].map(I);
  const mxM=Math.max(...mn.map(x=>x.bpm)),mnB=Math.min(...bt.map(x=>x.bpm));
  ok(mnB>mxM,'Kampf-Stücke schneller als alle Menü-Stücke ('+mnB+' > '+mxM+')');
  ok(mn.every(x=>['pop','shaker','none'].includes(x.drums))&&bt.every(x=>['rock','metal'].includes(x.drums)),'Menü mit ruhigem Schlagzeug, Kampf mit treibendem');
  ok(bo.every(x=>x.mood==='boss'&&x.drone&&['war','metal'].includes(x.drums)),'Boss: Liegeton und schwere Trommeln');
  ok(I('boss').cut<I('battle').cut&&I('boss').oct<0&&I('boss').drone&&I('boss').drums==='war'&&I('boss').minor>=I('battle').minor,'Boss dunkler als Kampf (tieferer Filter, tiefere Melodie, Bordun, Kriegstrommeln, nicht weniger Moll: '+I('boss').minor+' / '+I('battle').minor+')');
  ok(M.tracks().length>=15&&AUD.SKEYS.length>40,'alle Szenen haben ein Platzhalter-Stück')}

{/* Datei-Slots: Datei, Rückfall bei Fehler, Format, Autoplay-Sperre */
  const slots=SLOTS.replace("menu:B([],.8)","menu:B(['audio/bgm/menu.ogg'],.8)").replace("boss:B([],.9)","map:B(['audio/bgm/map.ogg'],.8),boss:B([],.9)").replace("hit:S('hit',.12,30)","hit:fz({c:'hit',d:.12,gap:30,duck:0,src:'audio/sfx/hit.ogg'})");
  ok(slots!==SLOTS,'Test-Slots gesetzt');
  let S=sandbox({slots,can:m=>/ogg/.test(m)?'probably':''});let M=S.M;M.want('mystic');await S.gesture();await S.advance(200);
  ok(M.state().kind==='file'&&S.A.last&&S.A.last.at.src==='audio/bgm/menu.ogg'&&!S.A.last.paused&&S.A.last.loop===true,'Datei im Slot: läuft als Stream in Schleife');
  ok(M.state().decks===1,'ein Datei-Deck');
  const el0=S.A.last,pl0=S.A.plays;M.want('village');await S.advance(100);ok(M.state().scene==='village'&&M.state().fading===0&&S.A.plays===pl0&&!el0.paused,'gleiche Datei in der nächsten Menü-Szene: läuft nahtlos weiter (kein Neustart)');
  M.want('map');await S.advance(100);ok(M.state().kind==='file'&&M.state().fading===1&&M.state().decks===2&&S.A.last.at.src==='audio/bgm/map.ogg','andere Datei: zweites Deck, Überblendung');
  M.want('mystic');await S.advance(20);M.want('map');await S.advance(20);M.want('mystic');await S.advance(3000);ok(M.state().decks===2&&S.A.made<=3,'höchstens zwei Decks, keine neuen Audio-Elemente je Wechsel ('+S.A.made+')');
  M.want('battle');await S.advance(1500);ok(M.state().kind==='syn'&&M.state().mood==='battle','Stimmung ohne Datei: Platzhalter');
  M.want('mystic');await S.advance(200);const elM=S.A.all.find(e=>e.at.src==='audio/bgm/menu.ogg'&&!e.paused);ok(!!elM&&M.state().kind==='file','Menü-Datei läuft wieder');elM.emit('error');await S.advance(100);
  ok(M.state().kind==='syn'&&M.state().scene==='mystic'&&M.state().bad.includes('menu'),'Datei fehlt/kaputt: sofort Platzhalter, Slot für die Sitzung gesperrt');
  M.want('battle');await S.advance(1500);M.want('mystic');await S.advance(200);ok(M.state().kind==='syn','gesperrter Slot wird nicht erneut geladen');
  S=sandbox({slots,can:()=>''});M=S.M;M.want('mystic');await S.gesture();await S.advance(200);ok(M.state().kind==='syn'&&S.A.made<=1,'Format nicht unterstützt: Platzhalter, kein Laden');
  S=sandbox({slots,can:()=>'maybe',playReject:'NotAllowedError'});M=S.M;M.want('mystic');await S.gesture();await S.advance(300);
  ok(M.state().kind==='file'&&unhandled.length===0,'Autoplay lehnt play() ab: kein Fehler, Deck wartet');
  const p0=S.A.plays;S.A.playReject='';await S.advance(2500);await S.gesture('click');await S.advance(200);ok(S.A.plays>p0&&!S.A.last.paused,'nächster Versuch/Tipp startet die Datei');
  /* AbortError (pause()/src-Wechsel während des Ladens) ist kein Dateifehler: Slot bleibt nutzbar */
  S=sandbox({slots,can:()=>'maybe',playReject:'AbortError'});M=S.M;M.want('mystic');await S.gesture();await S.advance(300);
  M.want('map');await S.advance(20);M.want('battle');await S.advance(20);M.want('mystic');await S.advance(300);
  ok(M.state().bad.length===0&&M.state().kind==='file'&&unhandled.length===0,'AbortError beim schnellen Wechsel sperrt keinen Slot ('+M.state().bad.join(',')+')');
  S=sandbox({slots,can:()=>'maybe',playReject:'NotSupportedError'});M=S.M;M.want('mystic');await S.gesture();await S.advance(300);ok(M.state().kind==='syn'&&M.state().bad.includes('menu'),'play() scheitert am Format: Platzhalter');
  S=sandbox({slots,can:()=>'maybe',noMES:1});M=S.M;M.want('mystic');await S.gesture();await S.advance(300);ok(M.state().kind==='syn'&&M.state().filesOff,'Audio-Element nicht anschließbar: Platzhalter, keine weiteren Versuche');
  /* SFX-Datei: einmal laden, dann statt Synthese */
  let fetched=0;S=sandbox({slots,sfx:1,can:()=>'maybe',fetch:u=>{fetched++;return Promise.resolve({ok:u==='audio/sfx/hit.ogg',arrayBuffer:()=>Promise.resolve(new ArrayBuffer(8))})}});M=S.M;
  await S.gesture();await S.advance(300);ok(fetched===1&&M.state().files===1,'eigene SFX-Datei wird einmal geladen (nur Slots mit Datei)');
  const s0=S.C.nodes.src||0,o0=S.C.nodes.osc;S.ctx.SFX.hit();ok((S.C.nodes.src||0)===s0+1&&S.C.nodes.osc===o0,'Klang mit Datei spielt die Datei statt der Synthese');
  S=sandbox({slots,sfx:1,can:()=>'maybe',fetch:()=>Promise.resolve({ok:false})});M=S.M;await S.gesture();await S.advance(300);const o1=S.C.nodes.osc||0;S.ctx.SFX.hit();ok(M.state().files===0&&(S.C.nodes.osc||0)>o1,'SFX-Datei fehlt: Platzhalter-Klang');
  ok(unhandled.length===0,'keine unbehandelten Fehler bei Datei-Slots')}

{/* Soundeffekte: Kanäle, Begrenzung, Absenken, Budget */
  const S=sandbox({sfx:1});const M=S.M,X=S.ctx.SFX;M.want('battle');await S.gesture();await S.advance(300);
  const cats={};{const g=S.C.nodeList.filter(x=>x.type==='gain'),sfxBus=g.find(x=>[...x.ins].length>=5&&[...x.ins].every(i=>i.type==='gain'));
    ok(!!sfxBus,'eigener SFX-Bus mit Kanälen');const ch=[...sfxBus.ins];ok(ch.length===AUD.CATS.length,'ein Bus je Kanal ('+ch.length+')');
    for(const k of AUD.SKEYS){if(typeof X[k]!=='function')continue;const before=new Map(ch.map(c=>[c,c.ins.size]));S.clock.ms+=5000;
      try{X[k](k==='hitW'?'schwert':k==='status'?'gift':1,false)}catch(e){cats[k]='Fehler '+e.message;continue}
      const hit=ch.filter(c=>c.ins.size>before.get(c));cats[k]=hit.length===1?ch.indexOf(hit[0]):hit.length?'mehrere':'keiner'}}
  const wrong=AUD.SKEYS.filter(k=>typeof X[k]==='function'&&cats[k]!==AUD.CATS.indexOf(AUD.SFX[k].c));
  ok(wrong.length===0,'jeder Klang landet in seinem Kanal: '+wrong.map(k=>k+'→'+cats[k]).join(', '));
  const fnKeys=Object.keys(X).filter(k=>typeof X[k]==='function');
  ok(fnKeys.every(k=>X[k].__aud),'jeder Klang ist begrenzt (Hülle um alle SFX)');
  ok(fnKeys.filter(k=>!AUD.SFX[k]).length===0,'jeder Klang hat einen Slot: fehlt '+fnKeys.filter(k=>!AUD.SFX[k]).join(','));
  ok(AUD.SKEYS.filter(k=>!X[k]).length===0,'jeder Slot hat einen Klang: tot '+AUD.SKEYS.filter(k=>!X[k]).join(','));
  /* Spam */
  S.clock.ms+=5000;const hc=AUD.CATS.indexOf('hit'),p0=M.state().pass[hc];const one0=(S.C.nodes.osc||0)+(S.C.nodes.src||0);X.hitW('axt',true);const one=(S.C.nodes.osc||0)+(S.C.nodes.src||0)-one0;S.clock.ms+=5000;const p0b=M.state().pass[hc],n50=(S.C.nodes.osc||0)+(S.C.nodes.src||0);for(let i=0;i<50;i++)X.hitW('axt',i%3===0);const made50=(S.C.nodes.osc||0)+(S.C.nodes.src||0)-n50;ok(M.state().pass[hc]-p0b===1&&one>0&&made50<=one,'50 Treffer im selben Moment → ein Klang (Knoten: '+made50+' ≤ '+one+' eines Treffers)');
  S.clock.ms+=5000;const p1=M.state().pass[hc],oh0=S.C.nodes.osc||0;for(let i=0;i<60;i++){X.hit();S.clock.ms+=8}const got=M.state().pass[hc]-p1,oh=(S.C.nodes.osc||0)-oh0;ok(got<=AUD.CAT.hit.burst*4&&got>=AUD.CAT.hit.burst&&oh===got,'Mehrfachtreffer über eine halbe Sekunde: begrenzt ('+got+' von 60, '+oh+' Töne erzeugt)');
  S.clock.ms+=5000;let mxV=0;for(let i=0;i<120;i++){const k=['hitW','crit','status','art','ult','bolt','thunder','bossPhase','coin','die'][i%10];X[k](k==='hitW'?'schwert':k==='status'?'brand':1,true);mxV=Math.max(mxV,M.state().voices);S.clock.ms+=3}
  ok(mxV<=AUD.Q[0].voices,'viele Effekte gleichzeitig: Stimmen ≤ '+AUD.Q[0].voices+' ('+mxV+')');
  /* Absenken der Musik bei starken Fähigkeiten */
  S.clock.ms+=5000;const duck=S.graph().duck;duck.gain.ev.length=0;X.ult();const ev0=0,dv=duck.gain.ev.find(e=>e[0]==='lin');
  ok(dv&&Math.abs(dv[1]-(1-AUD.SFX.ult.duck))<1e-9&&duck.gain.ev.slice(ev0).some(e=>e[0]==='tgt'&&e[1]===1),'Ultra senkt die Musik kurz ab und hebt sie wieder an');
  ok(AUD.SFX.bossPhase.duck>AUD.SFX.art.duck&&AUD.SFX.ult.duck>AUD.SFX.master.duck&&AUD.SFX.master.duck>AUD.SFX.art.duck&&!AUD.SFX.hitW.duck,'stärkere Fähigkeiten/Boss-Aktionen haben stärkere Akzente, Treffer senken nie ab');
  /* Boss-Aktion trotz Treffer-Flut */
  S.clock.ms+=5000;for(let i=0;i<30;i++)X.hit();const bc=AUD.CATS.indexOf('boss'),pb=M.state().pass[bc];X.bossSkill();ok(M.state().pass[bc]===pb+1,'Boss-Fähigkeit klingt auch während einer Treffer-Flut');
  /* Einschläge einer Fähigkeit (Blitzruf/Meteorruf: je Ziel gestaffelt) werden vom langen Ultra-/Donner-Klang nicht verdrängt */
  S.clock.ms+=5000;const ic=AUD.CATS.indexOf('imp'),pi0=M.state().pass[ic];X.ult();X.thunder(2);S.clock.ms+=420;X.thunder(2);
  for(let i=0;i<6;i++){S.clock.ms+=90;X.bolt()}ok(M.state().pass[ic]-pi0===6,'Ultra + Donner, danach 6 Blitz-Einschläge im Abstand 90 ms: alle 6 hörbar ('+(M.state().pass[ic]-pi0)+')');
  S.clock.ms+=5000;const pm0=M.state().pass[ic];X.ult();for(let i=0;i<6;i++){S.clock.ms+=100;X.meteor()}ok(M.state().pass[ic]-pm0===6,'Meteorruf: alle 6 Einschläge hörbar');
  /* stumme Klangfunktion (eigene Sperre) belegt keinen Kanal-Platz: ui → tap (stumm) → open klingt */
  S.clock.ms+=5000;const uc=AUD.CATS.indexOf('ui'),pu0=M.state().pass[uc],du0=M.state().drop[uc],o3=S.C.nodes.osc||0;X.ui();X.tap();X.open();
  ok(M.state().pass[uc]-pu0===2&&M.state().drop[uc]===du0&&(S.C.nodes.osc||0)>o3,'Menü: ui, stummes tap, open → open klingt (stumme Aufrufe geben den Platz zurück)');
  /* Sparsam */
  M.q(2);S.clock.ms+=5000;let mv=0;for(let i=0;i<120;i++){X.thunder(2);X.crit();X.bolt();mv=Math.max(mv,M.state().voices);S.clock.ms+=2}ok(mv<=AUD.Q[2].voices,'Sparsam: höchstens '+AUD.Q[2].voices+' Stimmen ('+mv+')');M.q(0);
  /* Ausschalten */
  M.set('sfx',false);const o2=S.C.nodes.osc;X.crit();S.ctx.tone(440,.1);ok(S.C.nodes.osc===o2,'Effekte aus: keine Töne (auch direkte tone()-Aufrufe)');M.set('sfx',true);
  ok(unhandled.length===0,'keine unbehandelten Fehler')}

{/* Sparsam: Rauschen der Klangbibliothek ohne Filter */
  const S=sandbox({sfx:1});const M=S.M;await S.gesture();await S.advance(200);const X=S.ctx.SFX;
  S.clock.ms+=5000;let f0=S.C.nodes.filter||0;X.thunder(2);const fHi=(S.C.nodes.filter||0)-f0;
  M.q(2);S.clock.ms+=5000;f0=S.C.nodes.filter||0;const n0=S.C.nodes.src||0;X.thunder(2);
  ok(fHi>0&&(S.C.nodes.filter||0)===f0&&(S.C.nodes.src||0)>n0,'Sparsam: Rauschen ohne Filter (Hoch '+fHi+' Filter, Sparsam 0)')}

{/* Hintergrund, Einstellungen und Stumm-Start: die gewünschte Szene gewinnt, beendete Stücke starten nicht neu */
  let S=sandbox();let M=S.M;M.want('battle',1);await S.gesture();await S.advance(300);
  S.ctx.document.hidden=true;S.fireDoc('visibilitychange');await S.flush();M.want('victory',1);await S.advance(200);
  S.ctx.document.hidden=false;S.fireDoc('visibilitychange');await S.advance(300);
  ok(M.state().scene==='victory','Wechsel im Hintergrund geht nicht verloren (Sieg statt Kampf-Schleife: '+M.state().scene+')');
  await S.advance(12000);ok(M.state().scene==='','Sieg-Stück beendet');
  M.set('sv',.5);M.set('vol',.7);M.set('music',true);await S.advance(300);ok(M.state().scene==='','Einstellungen ändern startet das beendete Sieg-Stück nicht neu');
  S=sandbox({cfg:JSON.stringify({music:true,sfx:true,mute:true,mv:.5,sv:.7,vol:1})});M=S.M;M.want('home');await S.gesture();await S.advance(200);
  ok(M.state().scene===''&&M.cfg.mute,'Start stumm: keine Musik');
  M.mute(false);await S.advance(300);ok(S.C.ac.state==='running'&&M.state().scene==='home','Entstummen in den Einstellungen startet sofort (ohne weiteren Tipp)');
  ok(unhandled.length===0,'keine unbehandelten Fehler')}

/* ================= 3) Quelltext und Einbindung ================= */
{const sl=strip(SLOTS),mu=strip(MUS);
  ok(!/document\.|window\.|localStorage|AudioContext|Math\.random|Date\.now|\bsave\./.test(sl),'audioslots.js: rein (kein DOM, kein Web Audio, kein Zufall, keine Uhr, kein Spielstand)');
  ok(!/new (Map|Set|WeakMap)\b/.test(sl+mu+strip(SX2)),'kein neuer Zwischenspeicher (Map/Set) in Audio-Dateien');
  ok(!/\bsave\./.test(mu)&&!/\bsave\./.test(strip(SX2)),'Musik und Klänge schreiben nichts in den Spielstand');
  ok((mu.match(/localStorage\.setItem\(/g)||[]).length===1&&/AUD\.CFG\.cfgKey/.test(mu)&&AUD.CFG.cfgKey==='aether-audio','Einstellungen nur unter dem bisherigen Schlüssel „aether-audio“');
  ok(/new Array\(AUD\.SKEYS\.length\)/.test(mu)&&/DK=\[null,null\]/.test(mu),'feste Stellen: ein Puffer je SFX-Slot, zwei Datei-Decks');
  ok(/sfxMaxBytes/.test(mu)&&/sfxMaxSec/.test(mu),'SFX-Dateien begrenzt (Länge, Speicher)');
  ok(/if\(!Music\.ok\(\)\|\|!Music\.voice\(/.test(GAME)&&/if\(!Music\.ok\(\)\|\|!Music\.voice\(/.test(SX2),'tone() und noise() prüfen Freigabe und Stimmen-Budget');
  ok(/function syncQ\(\)\{[^}]*Music\.q\(save\.opt\.q\|0\)/.test(GAME),'Grafikstufe wird an die Audio-Engine gegeben (syncQ)');
  ok(/wave\+\+;bgm\(\)/.test(GAME),'Wellenwechsel prüft die Stimmung (Bosswelle → Boss-Musik)');
  ok(/const sc=!B&&mScene\?mScene:AUD\.sceneOf\(o\)/.test(GAME)&&/Music\.want\(sc,/.test(GAME),'bgm() nutzt die Szenen-Regel (Fenster-Musik nur außerhalb des Kampfes)');
  ok(/SFX\.bossSkill\(\)/.test(GAME)&&/SFX\.bossPhase\(pi\);Music\.boost\(pi\+1\)/.test(GAME)&&/SFX\.master\(\);await doArt\(h,1\)/.test(GAME),'Boss-Fähigkeit, Boss-Phase und Meisterkunst mit eigenem Akzent');
  ok((GAME.match(/Music\.boost\(2\)/g)||[]).length===2,'Wut und Phase 2 steigern die Boss-Musik');
  const i1=HTML.indexOf('src="audioslots.js"'),i2=HTML.indexOf('src="music.js"'),i3=HTML.indexOf('src="game.js"'),i4=HTML.indexOf('src="sfx2.js"');
  ok(i1>0&&i1<i2&&i2<i3&&i3<i4,'Ladereihenfolge: audioslots, music, game, sfx2');
  ok(/href="audio\.css"/.test(HTML),'audio.css eingebunden');
  const css=rd('audio.css').replace(/\/\*[^]*?\*\//g,'');const sels=[...css.matchAll(/([^{}]+)\{[^}]*\}/g)].map(m=>m[1].trim());ok(/#mute\.sndoff::after\{[^}]*position:absolute[^}]*pointer-events:none/.test(css.replace(/\s+/g,''))&&sels.length>0&&sels.every(x=>/^#mute(\.sndoff::after)?$/.test(x)),'audio.css: nur das Stumm-Abzeichen am Einstellungs-Knopf, absolut gesetzt');
  ok(fs.existsSync(path.join(W,'audio','bgm'))&&fs.existsSync(path.join(W,'audio','sfx'))&&fs.existsSync(path.join(ROOT,'assets','audio','LIESMICH.md')),'Slot-Ordner www/audio/bgm, www/audio/sfx und Anleitung');
  ok(/'audio'/.test(fs.readFileSync(path.join(ROOT,'tools','asset-check.py'),'utf8')),'Asset-Prüfung kennt die Audio-Slots');
  const md=fs.readFileSync(path.join(ROOT,'CLAUDE.md'),'utf8');ok(/## 105\./.test(md)&&/audioslots, music/.test(md),'CLAUDE.md: Abschnitt 105 und Ladereihenfolge');
  ok(/\saudio[\s;]/.test(fs.readFileSync(path.join(ROOT,'tests','schnell.sh'),'utf8')),'Test steht in tests/schnell.sh')}
{/* Leitplanken gegen den Ausgangsstand 3b91fec: nur für diesen Patch (bis zu dem Commit, der tests/audio.js anlegt; vorher der Arbeitsstand),
     damit spätere Patches (Version, android/) diesen Test nicht brechen */
  const git=a=>{try{return cp.execSync('git '+a,{cwd:ROOT,stdio:['ignore','pipe','ignore']}).toString()}catch(e){return null}};
  const BASE='3b91fec',own=((git('log --diff-filter=A --format=%H -- tests/audio.js')||'').trim().split('\n').pop()||'').trim(),END=own?' '+own:'';
  const d=git('diff --name-only '+BASE+END+' -- android tests/sim-unabhaengig.js');
  if(d!==null)ok(d.trim()==='','android/ und tests/sim-unabhaengig.js unverändert ('+BASE+(own?'..'+own.slice(0,7):'..Arbeitsstand')+')');
  const gOld=git('show '+BASE+':android/app/build.gradle'),gNew=own?git('show '+own+':android/app/build.gradle'):(()=>{try{return fs.readFileSync(path.join(ROOT,'android','app','build.gradle'),'utf8')}catch(e){return null}})();
  const ver=g=>g&&(g.match(/versionCode\s+\d+|versionName\s+"[^"]*"/g)||[]).join(' ');
  if(gOld!==null)ok(!!ver(gOld)&&ver(gOld)===ver(gNew),'versionCode und versionName unverändert ('+ver(gNew)+')');
  /* Ergänzungen in www: aus dem Diff und aus den (noch) nicht eingecheckten neuen Dateien */
  const untracked=own?[]:(git('ls-files --others --exclude-standard -- www')||'').split('\n').filter(f=>/\.(js|css|html)$/.test(f));
  const add=(git('diff -U0 '+BASE+END+' -- www')||'').split('\n').filter(l=>/^\+[^+]/.test(l)).concat(untracked.map(f=>fs.readFileSync(path.join(ROOT,f),'utf8'))).join('\n');
  ok(untracked.length>0||own,'neue Dateien werden mitgeprüft ('+untracked.join(', ')+')');
  ok(!/save(\.\w+)+\s*(=[^=]|\+=|-=|\+\+)/.test(add),'keine Zuweisung an den Spielstand in den Änderungen (auch neue Dateien)');
  ok(!/\bnew\s+(Map|WeakMap|Set)\b/.test(add),'kein neuer Map/Set-Zwischenspeicher in den Änderungen (guard.js bleibt unverändert)');
  /* Kampf-Funktionen: geänderte Zeilen dürfen nur Klang/Musik betreffen (Music.*, SFX.*, bgm()), nie Werte */
  const hunks=(git('diff -U0 -W '+BASE+END+' -- www/game.js')||'');let fnBad=[];
  for(const blk of hunks.split(/\n@@/)){const m=blk.match(/^[^\n]*\n[ +-]?\s*function (stepBattle|strike|hitFoe|enemyTurn|doArt|doUlt|startBattle|makeHeroes|heroAct|bossPhase|bossSkill|after|nextWave)\b/);if(!m)continue;
    for(const l of blk.split('\n'))if(/^\+[^+]/.test(l)&&!/Music\.|SFX\.|\bbgm\(\)/.test(l))fnBad.push(m[1])}
  ok(fnBad.length===0,'Kampf-Funktionen: nur Klang-/Musik-Aufrufe geändert'+(fnBad.length?' ('+fnBad.join(',')+')':''));
  ok(!/guard\.js/.test(git('diff --name-only '+BASE+END+' -- www')||''),'guard.js unverändert (kein neuer Cache)')}
ok(unhandled.length===0,'keine unbehandelten Promise-Fehler (gesamt)');

if(!PORT){console.log(`Musik und Sound (ohne Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)}

/* ================= 4) Browser: echtes Chromium mit Autoplay-Sperre ================= */
let chromium;try{({chromium}=require('playwright'))}catch(e){ok(false,'Playwright fehlt');console.log(`${n-bad}/${n}`);process.exit(1)}
const b=await chromium.launch({args:['--autoplay-policy=user-gesture-required']});
for(const [w,h] of [[360,640],[320,568]]){
  const pg=await b.newPage({viewport:{width:w,height:h}});const errs=[];pg.on('pageerror',e=>errs.push(String(e)));pg.on('console',m=>{if(m.type()==='error'&&!/favicon|404/.test(m.text()))errs.push(m.text())});
  await pg.addInitScript(()=>{window.__rej=[];window.addEventListener('unhandledrejection',e=>window.__rej.push(String(e.reason&&e.reason.message||e.reason)))});
  await pg.goto('http://localhost:'+PORT+'/index.html');await pg.waitForTimeout(1500);
  const pre=await pg.evaluate(()=>Music.state());ok(pre.run==='none'&&pre.scene==='','['+w+'] vor der ersten Interaktion: kein Audio gestartet');
  await pg.mouse.click(w/2,h/2);await pg.waitForTimeout(500);await pg.evaluate(()=>{const s=document.getElementById('sSkip');if(s)s.click()});await pg.waitForTimeout(600);
  const post=await pg.evaluate(()=>Music.state());ok(post.run==='running'&&post.unlocked,'['+w+'] erste Interaktion gibt Audio frei ('+post.run+')');
  const geo=()=>pg.evaluate(()=>['.top h1','.top .gems','.top .gold','#mute','.top','main','.nav'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return[s,Math.round(r.x*10)/10,Math.round(r.y*10)/10,Math.round(r.width*10)/10,Math.round(r.height*10)/10].join()}).join('|'));
  const g0=await geo();
  const r=await pg.evaluate(async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={};
    show('vHome');await W(200);o.home=Music.state().mood;show('vSummon');await W(200);o.summon=Music.state().mood;show('vTeam');await W(200);o.team=Music.state().mood;
    const sd=customStage({L:5,el:'glut',kind:'test',title:'T',n:2,waves:[[{t:'golem',el:'erde'}],[{t:'golem',el:'erde',boss:1}]]});startBattle(sd);await W(400);o.b1=Music.state().mood+'/'+Music.state().scene;
    wave=1;bgm();await W(300);o.b2=Music.state().mood;o.fade=Music.state().fading;
    const f=foes[0]||{boss:1};o.int0=Music.state().int;Music.boost(2);o.int1=Music.state().int;
    const ix=k=>AUD.CATS.indexOf(k),st0=Music.state().pass.slice(),hd0=Music.state().drop[ix('hit')];for(let i=0;i<40;i++){SFX.hitW('schwert',i%2===0);SFX.hit()}o.hitPass=Music.state().pass[ix('hit')]-st0[ix('hit')];o.drop=Music.state().drop[ix('hit')]-hd0;
    SFX.bossSkill();SFX.bossPhase(2);SFX.master();SFX.ult();o.bossPass=Music.state().pass[ix('boss')]-st0[ix('boss')];o.skillPass=Music.state().pass[ix('skill')]-st0[ix('skill')];
    for(let i=0;i<100;i++)Music.want(['home','battle','boss','map'][i%4],bseq);await W(1800);o.afterSpam=Music.state();
    __ae.save.opt.q=2;syncQ();await W(50);o.lo=Music.state();o.qlo=document.getElementById('app').classList.contains('qlo');__ae.save.opt.q=0;syncQ();o.hi=Music.state();
    show('vHome');await W(200);return o});
  ok(r.home==='menu'&&r.summon==='menu'&&r.team==='menu','['+w+'] Menü, Tor und Team: Menü-Stimmung');
  ok(r.b1==='battle/dungeon'&&r.b2==='boss'&&r.fade===1,'['+w+'] Kampf: erst Kampf-Stimmung, mit der Bosswelle weicher Wechsel zur Boss-Stimmung ('+r.b1+', '+r.b2+')');
  ok(r.int0===0&&r.int1===2,'['+w+'] Boss-Phase steigert die Musik');
  ok(r.hitPass>=1&&r.hitPass<=AUD.CAT.hit.burst&&r.drop>0,'['+w+'] 80 schnelle Treffer: begrenzt ('+r.hitPass+' gespielt)');
  ok(r.bossPass===2&&r.skillPass===2,'['+w+'] Boss- und Fähigkeitsklänge kommen trotzdem durch');
  ok(r.afterSpam.fading===0&&r.afterSpam.scene==='map','['+w+'] 100 schnelle Wechsel: am Ende genau ein Stück (das zuletzt gewünschte)');
  ok(r.lo.q===2&&r.lo.sends===0&&r.qlo&&r.hi.sends===3,'['+w+'] Sparsam sofort: kein Hall/Echo; zurück auf Hoch');
  /* Stumm-Abzeichen ohne Verschieben */
  await pg.keyboard.press('m');await pg.waitForFunction(()=>Music.state().run==='suspended',null,{timeout:4000}).catch(()=>{});
  const g1=await geo(),m1=await pg.evaluate(()=>{const b=document.getElementById('mute'),a=getComputedStyle(b,'::after');return{mute:Music.cfg.mute,run:Music.state().run,cls:b.classList.contains('sndoff'),pos:a.position,pe:a.pointerEvents,lab:b.getAttribute('aria-label'),
    right:b.getBoundingClientRect().right+5,vw:innerWidth,ov:document.querySelector('.top').scrollWidth>document.querySelector('.top').clientWidth}});
  ok(m1.mute&&m1.cls&&m1.run==='suspended'&&/Ton aus/.test(m1.lab),'['+w+'] Taste M: stumm, Abzeichen und Vorlesetext, Audio angehalten');
  ok(g1===g0,'['+w+'] Stumm-Abzeichen verschiebt nichts in Kopfleiste, Inhalt und Navigation');
  ok(m1.pos==='absolute'&&m1.pe==='none'&&m1.right<=m1.vw&&!m1.ov,'['+w+'] Abzeichen absolut, ohne Tippfläche, nicht abgeschnitten');
  /* Einstellungen: Stumm und Gesamtlautstärke */
  await pg.click('#mute');await pg.waitForTimeout(300);
  const s1=await pg.evaluate(()=>{const mu=document.getElementById('oMu'),vo=document.getElementById('oVo');const sh=document.getElementById('sheet');return{mu:!!mu&&mu.checked,vo:!!vo,w:sh.scrollWidth<=sh.clientWidth+1}});
  ok(s1.mu&&s1.vo&&s1.w,'['+w+'] Einstellungen: „Ton aus“ angehakt, Gesamtlautstärke, nichts läuft seitlich über');
  await pg.click('#oMu');await pg.waitForTimeout(500);
  const s2=await pg.evaluate(()=>({mute:Music.cfg.mute,run:Music.state().run,cls:document.getElementById('mute').classList.contains('sndoff'),scene:Music.state().scene}));
  ok(!s2.mute&&s2.run==='running'&&!s2.cls,'['+w+'] „Ton aus“ abwählen: Ton läuft wieder ('+s2.run+')');
  await pg.evaluate(()=>document.activeElement&&document.activeElement.blur());await pg.keyboard.press('m');await pg.waitForTimeout(200);
  ok(await pg.evaluate(()=>Music.cfg.mute&&document.getElementById('oMu').checked),'['+w+'] Taste M bei offenen Einstellungen: „Ton aus“ zeigt den neuen Stand');
  await pg.keyboard.press('m');await pg.waitForTimeout(400);ok(await pg.evaluate(()=>!Music.cfg.mute&&!document.getElementById('oMu').checked),'['+w+'] Taste M zurück: Häkchen weg');
  await pg.evaluate(()=>{const v=document.getElementById('oVo');v.value='0.4';v.dispatchEvent(new Event('input'))});ok(await pg.evaluate(()=>Music.cfg.vol===.4&&/40/.test(document.getElementById('oVop').textContent)),'['+w+'] Gesamtlautstärke einstellbar');
  await pg.evaluate(()=>{const v=document.getElementById('oVo');v.value='1';v.dispatchEvent(new Event('input'));closeModal()});
  const g2=await geo();ok(g2===g0,'['+w+'] nach dem Wiedereinschalten unverändertes Layout');
  const rej=await pg.evaluate(()=>window.__rej);ok(errs.length===0&&rej.length===0,'['+w+'] keine Seitenfehler und keine unbehandelten Promise-Fehler: '+errs.concat(rej).slice(0,3).join(' | '));
  await pg.close()}
await b.close();
console.log(`Musik und Sound (mit Browser): ${n-bad}/${n} Prüfungen bestanden`);process.exit(bad?1:0)
})().catch(e=>{console.log('FEHLER: Abbruch',e&&e.stack||e);process.exit(1)});
