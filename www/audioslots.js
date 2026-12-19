/* Aetherklingen – Audio-Slots und Audio-Regeln (CLAUDE.md §105).
   Reine Daten und Rechnung: kein DOM, kein Web Audio, kein Spielstand, kein Math.random, keine Uhr (Zeiten kommen vom Aufrufer).
   Die Engine (music.js, Music) und die Klangbibliothek (sfx2.js) lesen nur hier, welche Szene welche Stimmung hat,
   welche Datei einen Slot füllt, wie oft ein Klang kommen darf und was „Sparsam“ weglässt.

   Eigene Musik oder Klänge einsetzen (siehe assets/audio/LIESMICH.md):
     1. Datei nach www/audio/bgm/ bzw. www/audio/sfx/ legen (Kleinbuchstaben, z. B. menu.ogg, hit.ogg),
     2. den Pfad im passenden Slot unten bei src eintragen (mehrere Formate möglich, das erste abspielbare gewinnt),
     3. fertig: fehlt die Datei, lädt sie nicht oder kann das Gerät das Format nicht, spielt der Platzhalter (Live-Synthese) weiter. */
const AUD=(()=>{
  const fz=Object.freeze;
  /* ---- Stimmungen ---- */
  const MOODS=fz(['menu','battle','boss']);
  /* Szene = was das Spiel anfordert (bgm(), Story, Sieg/Niederlage). m = Stimmung, syn = Platzhalter-Stück in music.js.
     jingle = kurzes Stück ohne Schleife (Sieg, Niederlage), gehört zu keiner Stimmung.
     f = Datei-Slot dieser Szene, wenn er anders heißt als die Szene (mehrere Szenen teilen sich eine Datei und laufen beim Wechsel nahtlos weiter). */
  const SCENE=fz({
    theme:fz({m:'menu',syn:'theme',f:'home'}),home:fz({m:'menu',syn:'home'}),map:fz({m:'menu',syn:'map'}),storymap:fz({m:'menu',syn:'map',f:'story'}),village:fz({m:'menu',syn:'village'}),
    mystic:fz({m:'menu',syn:'mystic'}),tower:fz({m:'menu',syn:'tower'}),story:fz({m:'menu',syn:'story'}),endgame:fz({m:'menu',syn:'tower'}),
    battle:fz({m:'battle',syn:'battle'}),arena:fz({m:'battle',syn:'arena'}),dungeon:fz({m:'battle',syn:'dungeon'}),towerfight:fz({m:'battle',syn:'towerfight'}),
    boss:fz({m:'boss',syn:'boss'}),final:fz({m:'boss',syn:'final'}),aetherboss:fz({m:'boss',syn:'final'}),
    victory:fz({m:'jingle',syn:'victory',once:1}),defeat:fz({m:'jingle',syn:'defeat',once:1})
  });
  const DEF_SCENE='theme';
  /* Ansicht → Szene außerhalb des Kampfes (eine Stelle statt verstreuter Vergleiche in bgm()) */
  const VIEW=fz({vSummon:'mystic',vMap:'storymap',vAdv:'map',vEvent:'map',vHunt:'map',vArena:'map',vVortex:'map',vDungeon:'map',vTrial:'map',vWBoss:'map',
    vTower:'tower',vVil:'village',vGear:'village',vHome:'home'});
  /* Datei-Slots für Hintergrundmusik. Auflösung: Slot der Szene (f, sonst ihr Name, z. B. 'arena'), dann ihre Stimmung ('battle').
     src leer = Platzhalter-Synthese. vol = Lautstärke der Datei (0..1). Dateien laufen als Stream (kein Dekodieren in den Speicher).
     Schleife (optional, Sekunden in der Datei): loopStart = Rücksprungpunkt, loopEnd = Ende der Schleife (0 = Dateiende),
     xf = Überblendung am Schleifenpunkt (0 = CFG.xf). Ohne loopStart/loopEnd läuft die Datei in der eingebauten Schleife des Audio-Elements.
     fade = eigene Ein-/Ausblendzeit beim Szenenwechsel zu diesem Slot (0 = Tabelle FADE). */
  const B=(src,vol,o)=>{o=o||{};return fz({src:fz(src),vol,loopStart:o.loopStart||0,loopEnd:o.loopEnd||0,xf:o.xf||0,fade:o.fade||0})};
  const BGM=fz({
    menu:B([],.8),
    battle:B([],.85),
    boss:B([],.9),
    victory:B([],.9),
    defeat:B([],.85),
    /* eigene Stücke (Quellen in assets/audio/, umgewandelt nach Opus 96 kbit/s). Schleifenpunkte: Ende vor dem Ausklang, Anfang nach der Stille. */
    home:B(['audio/bgm/home.opus'],.75,{loopStart:.22,loopEnd:129.5,xf:1.6,fade:1.4}),          /* Startbildschirm, Heim (HomescreenMusic) */
    story:B(['audio/bgm/story.opus'],.75,{loopEnd:165.8,xf:2,fade:1.4}),                       /* Story-Karte und Story-Szenen (StoryMusic) */
    endgame:B(['audio/bgm/endgame.opus'],.8,{xf:1.5,fade:1.6}),                                /* Äther-Endgame (EndGameBackround) */
    aetherboss:B(['audio/bgm/aether_boss.opus'],.85,{loopEnd:235.5,xf:1.5,fade:1.2})           /* Äther-Bosse im Kampf (1AetherBoss) */
  });
  /* ---- Soundeffekte: Kanäle ----
     max = gleichzeitig klingende Ereignisse, burst = Ereignisse je Fenster win (ms), vol = Pegel des Kanals, share = Anteil am Stimmen-Budget.
     ui = Menü, hit = Angriffe und Treffer-Rückmeldung, skill = Fähigkeiten, imp = Einschläge einer Fähigkeit (je Ziel gestaffelt, Blitz/Meteor),
     boss = Boss-Aktionen, fx = Ereignisse und Belohnungen. Einschläge haben einen eigenen Kanal, damit der lange Klang der Fähigkeit sie nicht verdrängt. */
  const CAT=fz({
    ui:fz({max:2,burst:3,win:150,vol:.85,share:.5,d:.12}),
    hit:fz({max:6,burst:5,win:180,vol:1,share:.7,d:.2}),
    skill:fz({max:3,burst:3,win:260,vol:1,share:1,d:.8}),
    imp:fz({max:6,burst:2,win:85,vol:1,share:.8,d:.35}),
    boss:fz({max:2,burst:2,win:400,vol:1,share:1,d:1}),
    fx:fz({max:4,burst:4,win:260,vol:.95,share:.85,d:.4})
  });
  const CATS=fz(Object.keys(CAT));
  /* ---- Soundeffekte: Slots ----
     c = Kanal, d = ungefähre Dauer (s, für die Begrenzung), gap = Mindestabstand desselben Klangs (ms), duck = Musik kurz absenken (0..1),
     src = eigene Datei (kurz, höchstens CFG.sfxMaxSec, wird einmal dekodiert). Leer = Platzhalter-Synthese aus sfx2.js/game.js.
     Ein Klang, der hier fehlt, läuft im Kanal fx. */
  const S=(c,d,gap,duck,src)=>fz({c,d,gap:gap||0,duck:duck||0,src:src||''});   /* eigene Datei: S('hit',.12,30,0,'audio/sfx/hit.ogg') */
  const SFX=fz({
    ui:S('ui',.08,60),tap:S('ui',.06,60),back:S('ui',.08,60),page:S('ui',.22,120),open:S('ui',.16,80),close:S('ui',.12,80),deny:S('ui',.26,120),
    swap:S('ui',.08,60),equip:S('ui',.1,80),
    hit:S('hit',.12,30),hitW:S('hit',.2,35),crit:S('hit',.25,40),hurt:S('hit',.18,40),dodge:S('hit',.16,60),counter:S('hit',.18,60),
    guard:S('hit',.14,80),die:S('hit',.35,60),down:S('hit',.5,120),status:S('hit',.4,70),chain:S('hit',.3,120),sync:S('hit',.2,90),orb:S('hit',.06,90),
    art:S('skill',.55,90,.18),master:S('skill',.7,120,.25),heal:S('skill',.42,120),shield:S('skill',.4,120),buff:S('skill',.33,120),
    ult:S('skill',1.6,300,.45),bolt:S('imp',.35,60),meteor:S('imp',.45,80,.2),thunder:S('skill',2.6,250,.35),
    boss:S('boss',1.2,500,.3),rage:S('boss',.8,500,.3),alarm:S('boss',.5,400,.2),bossSkill:S('boss',.8,250,.3),bossPhase:S('boss',1.2,400,.4),
    go:S('fx',.5,300),wave:S('fx',.35,300),win:S('fx',.7,500),lose:S('fx',.9,500),coin:S('fx',.14,70),gem:S('fx',.3,90),claim:S('fx',.35,150),
    levelUp:S('fx',.6,200),reveal:S('fx',.3,60),summonCharge:S('fx',1.4,500),summonPop:S('fx',.9,300),evo:S('fx',2,500),fuse:S('fx',.9,400)
  });
  const SKEYS=fz(Object.keys(SFX));
  const SIDX=(()=>{const o={};for(let i=0;i<SKEYS.length;i++)o[SKEYS[i]]=i;return fz(o)})();
  /* ---- Grafik-/Leistungsstufe (save.opt.q: 0 Hoch, 1 Mittel, 2 Sparsam) ----
     rev/dly = Hall/Echo, filt = Filter in den Instrumenten, arp/drone = Begleitschichten, lite = Schlagzeug ohne Becken/Hi-Hat,
     boost = höchste Boss-Steigerung, voices = gleichzeitige Klang-Stimmen, catMul = Anteil der Kanal-Grenzen, ahead/tick = Planungsfenster (s) und Takt (ms). */
  const Q=fz([
    fz({n:'Hoch',rev:1,dly:1,filt:1,arp:1,drone:1,lite:0,boost:3,voices:40,catMul:1,ahead:.9,tick:90}),
    fz({n:'Mittel',rev:1,dly:0,filt:1,arp:1,drone:1,lite:0,boost:2,voices:28,catMul:1,ahead:.9,tick:90}),
    fz({n:'Sparsam',rev:0,dly:0,filt:0,arp:0,drone:0,lite:1,boost:1,voices:14,catMul:.5,ahead:.6,tick:130})
  ]);
  const qOf=q=>Q[Math.max(0,Math.min(Q.length-1,q|0))];
  /* ---- Stil der Platzhalter-Stücke je Stimmung (music.js wendet ihn einmal beim Laden an) ----
     bpm = Tempo-Faktor, min = kleinstes Tempo, calm = Schlagzeug/Begleitung beruhigen, wet = Hall-Anteil (mindestens/höchstens), pad/vol = Pegel. */
  const STYLE=fz({
    menu:fz({bpm:.78,min:62,calm:1,wetMin:.74,pad:1.7,vol:.9}),
    battle:fz({bpm:.92,min:96,calm:0,wetMax:.5,pad:1.15,vol:1}),
    boss:fz({bpm:.86,min:92,calm:0,wetMax:.55,pad:1.35,vol:1})
  });
  /* ---- Übergänge (s) ---- */
  const FADE=fz({same:1,menu_battle:.6,battle_menu:.9,to_boss:1.2,boss_battle:.9,boss_menu:1,to_jingle:.35,from_jingle:.8,def:.9,kill:.04});
  /* fadeTo: Übergang von Stimmung a zur Szene k; ein Slot mit eigenem fade gewinnt (Ausnahme: Jingles bleiben kurz) */
  function fadeTo(a,k){k=sceneKey(k);const m=SCENE[k].m,sl=bgmSlot(k),f=sl&&BGM[sl].fade;return f&&m!=='jingle'&&a!=='jingle'?f:fadeOf(a,m)}
  function fadeOf(a,b){if(!a)return .5;if(b==='jingle')return FADE.to_jingle;if(a==='jingle')return FADE.from_jingle;if(a===b)return FADE.same;
    if(b==='boss')return FADE.to_boss;const k=a+'_'+b;return FADE[k]||FADE.def}
  /* ---- Allgemeine Grenzen ---- */
  const CFG=fz({xf:1.5,xfMin:.05,xfMax:4,loopLead:.12,sfxMaxSec:3,sfxMaxBytes:4<<20,fileMaxSec:600,boostMax:3,duckMin:.4,duckRel:.25,ring:8,voiceRing:64,
    cfgKey:'aether-audio',vol:fz({mv:.6,sv:.8,vol:1})});
  /* ---- Gespeicherte Einstellungen (localStorage, nicht im Spielstand): nur bekannte Schlüssel, Werte begrenzt ---- */
  const c01=(v,d)=>{v=+v;return v===v&&isFinite(v)?Math.max(0,Math.min(1,v)):d};
  function fixCfg(o){o=o&&typeof o==='object'?o:{};return{music:o.music!==false,sfx:o.sfx!==false,mute:o.mute===true,
    mv:c01(o.mv,CFG.vol.mv),sv:c01(o.sv,CFG.vol.sv),vol:c01(o.vol,CFG.vol.vol)}}
  /* ---- Szene im Kampf und außerhalb (ersetzt die Vergleiche in bgm()) ----
     o = {view, story, music (sd.music), kind (sd.kind), bossStage (irgendeine Welle hat einen Boss), bossNow (aktuelle Welle hat einen Boss)}.
     Boss-Stimmung nur, solange ein Boss in der aktuellen Welle steht; die Wellen davor laufen mit Kampfmusik. */
  function sceneOf(o){o=o||{};
    if(o.view!=='vBattle')return VIEW[o.view]||DEF_SCENE;
    const mu=o.music,ex=SCENE[mu]&&mu!=='dungeon'?mu:'';
    /* Äther-Boss (o.ae: ein Gegner der aktuellen Welle ist ein Äther-Boss) hat Vorrang vor jeder anderen Boss-Musik; Endgame-Wellen davor laufen mit Endgame-Musik */
    if(o.ae&&o.bossNow)return 'aetherboss';
    const base=o.kind==='endgame'?'endgame':o.kind==='arena'?'arena':o.kind==='tower'?'towerfight':ex&&SCENE[ex].m==='battle'?ex:mu==='dungeon'?'dungeon':'battle';
    /* Bosswelle: ausdrücklich gewünschte Boss-Szene (sd.music 'final' oder 'aetherboss', z. B. Riss-Boss §127), sonst 'boss' */
    if(o.bossStage)return o.bossNow?(ex&&SCENE[ex].m==='boss'?ex:'boss'):base;
    if(ex&&SCENE[ex].m!=='battle')return ex;   /* ausdrücklich gewünschte Stimmung ohne Boss-Kennzeichen (z. B. 'boss' in Heldengeschichten) */
    return base}
  const sceneKey=k=>SCENE[k]?k:DEF_SCENE;
  const moodOf=k=>SCENE[sceneKey(k)].m;
  /* ---- Datei für eine Szene: erste abspielbare Datei aus Szene, dann Stimmung. canPlay(mime) wie HTMLMediaElement.canPlayType. ---- */
  const MIME=fz({ogg:'audio/ogg; codecs="vorbis"',opus:'audio/ogg; codecs="opus"',oga:'audio/ogg',m4a:'audio/mp4; codecs="mp4a.40.2"',aac:'audio/aac',
    mp3:'audio/mpeg',wav:'audio/wav',webm:'audio/webm; codecs="opus"'});
  const mimeOf=src=>{const m=/\.([a-z0-9]+)(?:[?#].*)?$/.exec(String(src||'').toLowerCase());return m&&MIME[m[1]]||''};
  const okPath=src=>typeof src==='string'&&/^audio\/[a-z0-9_\/.-]+$/.test(src)&&src.indexOf('..')<0;
  function pickSrc(list,canPlay){if(!list||!list.length)return '';for(let i=0;i<list.length;i++){const s=list[i],m=mimeOf(s);if(!okPath(s)||!m)continue;
      let r='';try{r=canPlay?canPlay(m):'maybe'}catch(e){r=''}if(r==='probably'||r==='maybe')return s}return ''}
  function bgmSlot(scene){const k=sceneKey(scene),f=SCENE[k].f;return f&&BGM[f]?f:BGM[k]?k:BGM[SCENE[k].m]?SCENE[k].m:''}
  /* Schleife eines Slots: man = eigene Schleife (Rücksprung mit Überblendung), a = Anfang, b = Ende (0 = Dateiende), xf = Überblendung */
  const LOOP0=fz({man:false,a:0,b:0,xf:0});
  function loopOf(slot){const s=BGM[slot];if(!s||!(s.loopStart>0||s.loopEnd>0))return LOOP0;return{man:true,a:s.loopStart,b:s.loopEnd,xf:s.xf||CFG.xf}}
  /* loopAt: ab welcher Position (s) der Rücksprung starten muss, damit die Überblendung am Schleifenende fertig ist. dur = Dateilänge (NaN, solange unbekannt).
     Ergebnis Infinity = noch nicht bekannt bzw. keine eigene Schleife. lead = Takt der Prüfung (s), damit der Punkt nicht verpasst wird. */
  function loopAt(L,dur,lead){if(!L||!L.man)return Infinity;let b=L.b>0?L.b:dur;if(!(b>0))return Infinity;if(dur>0)b=Math.min(b,dur);
    return Math.max(L.a+CFG.xfMin,b-L.xf-(lead||0))}
  function bgmSrc(scene,canPlay,bad){const k=bgmSlot(scene);if(!k||(bad&&bad[k]))return '';return pickSrc(BGM[k].src,canPlay)}
  function sfxSrc(key,canPlay){const s=SFX[key];return s&&s.src?pickSrc([s.src],canPlay):''}
  const slotOf=key=>SFX[key]||null;
  const catOf=key=>SFX[key]?SFX[key].c:'fx';
  /* ---- Begrenzung (Sound-Spam): fester Zustand, keine Listen im Betrieb ---- */
  function newState(){const R=CFG.ring,n=CATS.length;return{end:new Float64Array(n*R),start:new Float64Array(n*R).fill(-1e9),wi:new Uint8Array(n),
    last:new Float64Array(SKEYS.length).fill(-1e9),drop:new Uint32Array(n),pass:new Uint32Array(n),vEnd:new Float64Array(CFG.voiceRing),vi:0,
    gs:-1,gk:-1,gp:-1e9}}   /* gs/gk/gp: Platz, Klang und vorheriger Zeitpunkt des letzten Durchlasses (für ungate) */
  const catIdx=c=>{const i=CATS.indexOf(c);return i<0?CATS.indexOf('fx'):i};
  /* gate: darf der Klang key jetzt (now in ms) starten? Ja → Zustand wird fortgeschrieben, Rückgabe 1. Nein → Zählt als verworfen, Rückgabe 0. */
  function gate(st,key,now,q){const s=SFX[key],c=s?s.c:'fx',ci=catIdx(c),C=CAT[c]||CAT.fx,P=qOf(q),R=CFG.ring,b=ci*R;
    const max=Math.max(1,Math.round(C.max*P.catMul)),burst=Math.max(1,Math.round(C.burst*P.catMul));
    if(s){const ki=SIDX[key];if(now-st.last[ki]<s.gap){st.drop[ci]++;return 0}}
    let act=0,rec=0;for(let i=0;i<R;i++){if(st.end[b+i]>now)act++;if(now-st.start[b+i]<C.win)rec++}
    if(act>=max||rec>=burst){st.drop[ci]++;return 0}
    const w=st.wi[ci];st.start[b+w]=now;st.end[b+w]=now+((s?s.d:C.d)*1000);st.wi[ci]=(w+1)%R;
    st.gs=b+w;st.gk=s?SIDX[key]:-1;st.gp=s?st.last[st.gk]:-1e9;if(s)st.last[st.gk]=now;st.pass[ci]++;return 1}
  /* ungate: Durchlass zurücknehmen (gs/gk/gp aus gate), wenn der Klang stumm blieb (z. B. eigene Sperre der Klangfunktion):
     der Kanal-Platz wird frei und der Mindestabstand gilt wie vorher. Stand und Platz kommen vom Aufrufer (geschachtelte Klänge). */
  function ungate(st,slot,k,prev){if(slot<0)return;const ci=(slot/CFG.ring)|0;st.start[slot]=-1e9;st.end[slot]=0;if(st.pass[ci])st.pass[ci]--;if(k>=0)st.last[k]=prev}
  /* voice: Stimmen-Budget für einzelne Töne. dur in s, share = Anteil des Kanals (niedrige Kanäle bekommen nicht alle Stimmen). */
  function voice(st,now,dur,share,q){const P=qOf(q),N=CFG.voiceRing,lim=Math.max(2,Math.floor(Math.min(N,P.voices)*(share||1)));let act=0;
    for(let i=0;i<N;i++)if(st.vEnd[i]>now)act++;
    if(act>=lim)return 0;
    /* ältesten (oder freien) Platz überschreiben */
    let j=st.vi;for(let i=0;i<N;i++){const k=(st.vi+i)%N;if(st.vEnd[k]<=now){j=k;break}}
    st.vEnd[j]=now+Math.max(.02,dur||.1)*1000;st.vi=(j+1)%N;return 1}
  function active(st,now){let a=0;for(let i=0;i<CFG.voiceRing;i++)if(st.vEnd[i]>now)a++;return a}
  /* Boss-Steigerung je Ereignis: Wut/Phase 2 = 2, Phasen-Angriff i (0..2) = i+1; nie über die Grenze der Grafikstufe. */
  const boostOf=(lv,q)=>Math.max(0,Math.min(qOf(q).boost,CFG.boostMax,lv|0));
  /* Prüfung der Tabellen (für Tests) */
  function check(){const e=[];
    for(const k in SCENE){const s=SCENE[k];if(s.m!=='jingle'&&MOODS.indexOf(s.m)<0)e.push('Szene '+k+': unbekannte Stimmung');}
    for(const m of MOODS)if(!Object.keys(SCENE).some(k=>SCENE[k].m===m))e.push('Stimmung '+m+' ohne Szene');
    for(const m of MOODS)if(!BGM[m])e.push('Stimmung '+m+' ohne Datei-Slot');
    for(const k in BGM){const b=BGM[k];if(!SCENE[k]&&MOODS.indexOf(k)<0&&!Object.keys(SCENE).some(s=>SCENE[s].f===k))e.push('BGM-Slot '+k+' ohne Szene/Stimmung');if(!(b.vol>0&&b.vol<=1))e.push('BGM '+k+': vol');
      for(const s of b.src)if(!okPath(s)||!mimeOf(s))e.push('BGM '+k+': Pfad/Format '+s);
      if(!(b.loopStart>=0&&b.loopEnd>=0&&b.loopStart<=CFG.fileMaxSec&&b.loopEnd<=CFG.fileMaxSec))e.push('BGM '+k+': Schleife außerhalb');
      if(b.loopEnd>0&&!(b.loopEnd-b.loopStart>=2*(b.xf||CFG.xf)+1))e.push('BGM '+k+': Schleife kürzer als die Überblendung');
      if(b.xf&&!(b.xf>=CFG.xfMin&&b.xf<=CFG.xfMax))e.push('BGM '+k+': Überblendung');
      if(b.fade&&!(b.fade>0&&b.fade<=CFG.xfMax))e.push('BGM '+k+': Ausblendzeit');
      if((b.loopStart||b.loopEnd||b.xf)&&SCENE[k]&&SCENE[k].once)e.push('BGM '+k+': Schleife bei einmaligem Stück')}
    for(const k in SCENE){const f=SCENE[k].f;if(f&&!BGM[f])e.push('Szene '+k+': Datei-Slot '+f+' fehlt')}
    for(const k of SKEYS){const s=SFX[k];if(!CAT[s.c])e.push('SFX '+k+': Kanal');if(!(s.d>0&&s.d<=4))e.push('SFX '+k+': Dauer');if(s.gap<0||s.gap>2000)e.push('SFX '+k+': Abstand');
      if(s.duck<0||s.duck>1-CFG.duckMin+1e-9)e.push('SFX '+k+': Absenken');if(s.src&&(!okPath(s.src)||!mimeOf(s.src)))e.push('SFX '+k+': Pfad/Format')}
    for(const c of CATS){const C=CAT[c];if(!(C.max>=1&&C.burst>=1&&C.win>0&&C.vol>0&&C.vol<=1&&C.share>0&&C.share<=1))e.push('Kanal '+c)}
    for(let i=1;i<Q.length;i++){const a=Q[i-1],b=Q[i];if(b.voices>a.voices||b.rev>a.rev||b.dly>a.dly||b.filt>a.filt||b.boost>a.boost||b.catMul>a.catMul)e.push('Stufe '+b.n+' ist nicht sparsamer als '+a.n)}
    if(Q[2].rev||Q[2].dly||Q[2].filt||Q[2].arp||Q[2].drone)e.push('Sparsam: keine Filterketten, kein Hall/Echo, keine Begleitschichten');
    return e}
  return fz({MOODS,SCENE,DEF_SCENE,VIEW,BGM,CAT,CATS,SFX,SKEYS,Q,qOf,STYLE,FADE,fadeOf,fadeTo,CFG,fixCfg,sceneOf,sceneKey,moodOf,MIME,mimeOf,okPath,pickSrc,
    bgmSlot,bgmSrc,loopOf,loopAt,sfxSrc,slotOf,catOf,newState,gate,ungate,voice,active,boostOf,check})
})();
if(typeof module!=='undefined')module.exports=AUD;
