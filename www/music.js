/* Aetherklingen – Musik- und Klang-Engine (CLAUDE.md §105).
   Hintergrundmusik in drei Stimmungen (menu, battle, boss), Kanäle für Soundeffekte, Begrenzung, Datei-Slots mit Rückfall,
   Freigabe beim ersten Tipp und „Sparsam“-Profil. Daten und Regeln stehen in audioslots.js (AUD), hier nur Web Audio.
   Platzhalter: eigene Kompositionen, live mit Web Audio erzeugt. Eine Datei im Slot (AUD.BGM) ersetzt sie, ohne Code zu ändern.
   Schutz: genau ein laufendes Stück und höchstens ein ausblendendes; jeder weitere Wechsel schneidet das ausblendende sofort ab. */
const Music=(()=>{
  const noop=()=>{};
  let ac=null,dead=false,master,mix,musicBus,duckG,sfxBus,rev,rg,dly,dg,noise,cur=null,old=null,timer=null,timerMs=0,resuming=false,ranOnce=false,hidden=false;
  let pend=AUD.DEF_SCENE,onceDone='',lastSeq=-1,bint=0,qi=0,Q=AUD.qOf(0),catI=-1,sendRev=false,sendDly=false,sfxLoaded=false,probe=null,filesOff=false,sfxBytes=0;
  const cfg=AUD.fixCfg(null);
  try{Object.assign(cfg,AUD.fixCfg(JSON.parse(localStorage.getItem(AUD.CFG.cfgKey))))}catch(e){}
  const saveCfg=()=>{try{localStorage.setItem(AUD.CFG.cfgKey,JSON.stringify(cfg))}catch(e){}};
  /* Feste Stellen (keine wachsenden Speicher): Kanal-Busse je AUD.CATS, zwei Datei-Decks, ein Puffer je SFX-Slot, Fehlermarke je BGM-Slot */
  const CB={},DK=[null,null],BUF=new Array(AUD.SKEYS.length),BAD={},ST=AUD.newState();
  for(const k in AUD.BGM)BAD[k]=0;
  const pnow=()=>typeof performance!=='undefined'&&performance.now?performance.now():Date.now();

  function ctx(){
    if(ac||dead)return ac;
    const AC=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext);if(!AC){dead=true;return null}
    try{try{ac=new AC({latencyHint:'playback'})}catch(e){ac=new AC()}}catch(e){dead=true;ac=null;return null}
    master=ac.createDynamicsCompressor();master.threshold.value=-14;master.ratio.value=4;master.connect(ac.destination);
    mix=ac.createGain();mix.gain.value=cfg.mute?0:cfg.vol;mix.connect(master);
    musicBus=ac.createGain();musicBus.gain.value=cfg.music?cfg.mv*1.1:0;duckG=ac.createGain();musicBus.connect(duckG);duckG.connect(mix);
    sfxBus=ac.createGain();sfxBus.gain.value=cfg.sfx?cfg.sv:0;sfxBus.connect(mix);
    for(const c of AUD.CATS){const g=ac.createGain();g.gain.value=AUD.CAT[c].vol;g.connect(sfxBus);CB[c]=g}
    // Hall und Echo: Knoten sofort, das schwere Füllen (Impulsantwort, Rauschen, Faltung) erst in späteren Aufgaben,
    // damit der erste Tipp im Spiel nicht auf die Audio-Einrichtung wartet (CLAUDE.md §37). Auf „Sparsam“ hängen sie nicht im Signalweg.
    rev=ac.createConvolver();rg=ac.createGain();rg.gain.value=.32;rev.connect(rg);
    dly=ac.createDelay(1);dly.delayTime.value=.24;const fb=ac.createGain();dg=ac.createGain();fb.gain.value=.3;dg.gain.value=.2;dly.connect(fb);fb.connect(dly);dly.connect(dg);
    sends();
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const len=Math.round(ac.sampleRate*1.8),ir=ac.createBuffer(2,len,ac.sampleRate),nd=noise.getChannelData(0);
    setTimeout(()=>{for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
      setTimeout(()=>{const d=ir.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6);
        setTimeout(()=>{const d=ir.getChannelData(1);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6);
          setTimeout(()=>{try{rev.buffer=ir}catch(e){}},0)},0)},0)},0);
    return ac;
  }
  /* Hall/Echo nur, wenn die Stufe es erlaubt (Sparsam: aus dem Signalweg, der Browser rechnet sie dann nicht) */
  function sends(){if(!ac)return;try{if(Q.rev&&!sendRev){rg.connect(musicBus);sendRev=true}else if(!Q.rev&&sendRev){rg.disconnect();sendRev=false}
    if(Q.dly&&!sendDly){dg.connect(musicBus);sendDly=true}else if(!Q.dly&&sendDly){dg.disconnect();sendDly=false}}catch(e){}}

  const mf=m=>440*Math.pow(2,(m-69)/12);
  const NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  function midi(n){const m=/^([A-G])([#b]?)(-?\d)$/.exec(n);return 12*(+m[3]+1)+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)}
  function chord(c){const m=/^([A-G][#b]?)(m?)$/.exec(c),r=midi(m[1]+'3');return[r,r+(m[2]?3:4),r+7]}

  /* Instrumente (Q = Stufe: ohne Filter und Sends auf „Sparsam“) */
  function env(g,t,a,peak,d,sus,end,rel){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.linearRampToValueAtTime(peak*sus,t+a+d);
    g.gain.setValueAtTime(peak*sus,Math.max(t+a+d,end));g.gain.linearRampToValueAtTime(0,Math.max(t+a+d,end)+rel)}
  function osc(type,f,t,stop,det){const o=ac.createOscillator();o.type=type;o.frequency.value=f;if(det)o.detune.value=det;o.start(t);o.stop(stop);return o}
  function wet(g,I,amt){if(!Q.rev&&!Q.dly)return;const s=ac.createGain();s.gain.value=amt;g.connect(s);if(Q.dly)s.connect(dly);if(Q.rev)s.connect(rev)}
  function lead(out,f,t,d,I){const g=ac.createGain(),end=t+d,stop=end+.4;
    if(Q.filt){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=I.cut||3200;lp.Q.value=2;
      osc(I.type||'square',f,t,stop,-6).connect(lp);osc(I.type2||'sawtooth',f,t,stop,7).connect(lp);
      if(I.vib){const v=ac.createOscillator(),vg=ac.createGain();v.frequency.value=5.5;vg.gain.value=f*.006;v.connect(vg);v.start(t+.12);v.stop(stop)}
      lp.connect(g)}else osc('triangle',f,t,stop).connect(g);
    env(g,t,.012,(I.vol||.09)*(Q.filt?1:.8),.12,.7,end-.02,.12);g.connect(out);wet(g,I,I.wet??.5)}
  function pad(out,fs,t,d,I){const g=ac.createGain();
    if(Q.filt){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=I.padCut||1400;fs.forEach((f,i)=>osc('sawtooth',f,t,t+d+.8,i%2?9:-9).connect(lp));lp.connect(g)}
    else{osc('triangle',fs[0],t,t+d+.8).connect(g);osc('triangle',fs[2],t,t+d+.8).connect(g)}
    env(g,t,.35,(I.padVol||.022)*1.6,.3,.85,t+d-.2,.6);g.connect(out);if(Q.rev)g.connect(rev)}
  function bass(out,f,t,d,I){const g=ac.createGain();
    if(Q.filt){const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(I.bassCut||900,t);lp.frequency.exponentialRampToValueAtTime(220,t+d);
      osc(I.bassType||'sawtooth',f,t,t+d+.1).connect(lp);osc('sine',f/2,t,t+d+.1).connect(lp);lp.connect(g)}else osc('triangle',f,t,t+d+.1).connect(g);
    env(g,t,.008,I.bassVol||.13,.08,.6,t+d-.03,.05);g.connect(out)}
  function drone(out,f,t,d,I){const g=ac.createGain();osc('sine',f,t,t+d+.5).connect(g);osc('triangle',f*1.5,t,t+d+.5,4).connect(g);env(g,t,.5,I.droneVol||.05,.3,.9,t+d-.2,.5);g.connect(out)}
  function bell(out,f,t,I){const g=ac.createGain();osc('sine',f,t,t+1.4).connect(g);const g2=ac.createGain();g2.gain.value=.35;osc('sine',f*2.01,t,t+.8).connect(g2).connect(g);
    g.gain.setValueAtTime(I.bellVol||.035,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.3);g.connect(out);if(Q.rev)g.connect(rev);if(Q.dly)g.connect(dly)}
  function piano(out,f,t,I){const g=ac.createGain(),lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(3500,t);lp.frequency.exponentialRampToValueAtTime(900,t+1);
    osc('triangle',f,t,t+2).connect(lp);const o2=ac.createGain();o2.gain.value=.3;osc('sine',f*2,t,t+1.2).connect(o2).connect(lp);
    lp.connect(g);g.gain.setValueAtTime(I.pianoVol||.07,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.9);g.connect(out);if(Q.rev)g.connect(rev)}
  function nz(out,t,type,fq,vol,dec){const s=ac.createBufferSource();s.buffer=noise;const g=ac.createGain();
    g.gain.setValueAtTime(Q.filt?vol:vol*.45,t);g.gain.exponentialRampToValueAtTime(.0001,t+dec);
    if(Q.filt){const f=ac.createBiquadFilter();f.type=type;f.frequency.value=fq;s.connect(f).connect(g)}else s.connect(g);   /* Sparsam: ohne Filter, leiser */
    g.connect(out);s.start(t);s.stop(t+dec+.05);return g}
  function kick(out,t,v){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(155,t);o.frequency.exponentialRampToValueAtTime(42,t+.13);
    g.gain.setValueAtTime(v||.42,t);g.gain.exponentialRampToValueAtTime(.0001,t+.3);o.connect(g).connect(out);o.start(t);o.stop(t+.32)}
  function snare(out,t,v){const n=nz(out,t,'bandpass',1900,(v||.22),.16);if(Q.rev)n.connect(rev);const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(140,t+.08);
    g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.0001,t+.1);o.connect(g).connect(out);o.start(t);o.stop(t+.12)}
  /* Becken, Hi-Hat und Toms entfallen auf „Sparsam“ (lite): weniger Rauschquellen und Filter je Takt */
  const hat=(out,t,open,v)=>{if(!Q.lite)nz(out,t,'highpass',7500,v||.045,open?.22:.04)};
  const crash=(out,t)=>{if(Q.lite)return;const n=nz(out,t,'highpass',4200,.07,1.4);if(Q.rev)n.connect(rev)};
  function tom(out,t,f){if(Q.lite)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.55,t+.2);
    g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.0001,t+.28);o.connect(g).connect(out);o.start(t);o.stop(t+.3)}

  /* Schlagzeug-Muster (16 Schritte je Takt) */
  const DR={
    pop:(o,s,t,bar)=>{if(s===0||s===8||s===10)kick(o,t,.36);if(s===4||s===12)snare(o,t,.18);if(s%2===0)hat(o,t,s===14,.035);if(s===0&&bar===0)crash(o,t)},
    rock:(o,s,t,bar)=>{if(s===0||s===3||s===8||s===11)kick(o,t);if(s===4||s===12)snare(o,t);hat(o,t,s===6||s===14,s%4===0?.05:.03);
      if(s===0&&bar%4===0)crash(o,t);if(bar%8===7&&s>=12)tom(o,t,[220,180,150,120][s-12])},
    metal:(o,s,t,bar)=>{if(s%2===0)kick(o,t,.38);if(s===4||s===12)snare(o,t,.26);if(s%2===0)hat(o,t,false,.04);if(s===0&&bar%2===0)crash(o,t);
      if(bar%4===3&&s>=8&&s%2===0)tom(o,t,[240,200,170,140][(s-8)/2])},
    /* Kriegstrommeln für Bosse: schwere Schläge, tiefe Toms, wenig Becken */
    war:(o,s,t,bar)=>{if(s===0||s===3||s===8||s===11)kick(o,t,.46);if(s===4||s===12)snare(o,t,.24);if(s===6||s===14)tom(o,t,s===6?118:92);
      if(s%4===2)hat(o,t,false,.022);if(s===0&&bar%4===0)crash(o,t)},
    shaker:(o,s,t)=>{if(s%2===0)hat(o,t,false,s%4===0?.025:.015)},
    fanfare:(o,s,t,bar)=>{if(bar===0&&s===0){crash(o,t);kick(o,t,.5)}if(bar===0&&(s===8||s===12))snare(o,t,.2)},
    none:()=>{}
  };
  /* Bass-Muster */
  const BS={
    drive8:(o,s,t,c,st,I)=>{if(s%2===0)bass(o,mf(c[0]-12+(s%8===6?12:0)),t,st*1.8,I)},
    pulse:(o,s,t,c,st,I)=>{bass(o,mf(c[0]-12+(s%4===2?12:0)),t,st*.9,I)},
    gallop:(o,s,t,c,st,I)=>{if(s%4!==1)bass(o,mf(c[0]-12+(s>=12&&s%4===3?7:0)),t,st*.85,I)},
    whole:(o,s,t,c,st,I)=>{if(s===0)bass(o,mf(c[0]-12),t,st*15,I)},
    half:(o,s,t,c,st,I)=>{if(s===0||s===8)bass(o,mf(c[0]-12+(s===8?7:0)),t,st*7,I)},
    none:()=>{}
  };
  /* Arpeggio-Muster (auf „Sparsam“ aus) */
  const AR={
    up16:(o,s,t,c,I)=>{const n=[0,1,2,1][s%4],oc=s>=8?24:12;bell(o,mf(c[n]+oc),t,I)},
    sparkle:(o,s,t,c,I)=>{const seq=[0,1,2,3,2,1,0,1,2,3,4,3,2,1,2,3],tones=[c[0],c[1],c[2],c[0]+12,c[1]+12];bell(o,mf(tones[seq[s]]+24),t,I)},
    piano8:(o,s,t,c,I)=>{if(s%2===0){const seq=[0,2,1,2,0+12,2,1,2];piano(o,mf(c[seq[s/2]%3]+(seq[s/2]>=12?24:12)),t,I)}},
    stab:(o,s,t,c,I)=>{if(s===0||s===6||s===12)for(const n of c)lead(o,mf(n+12),t,.12,{type:'sawtooth',type2:'square',vol:.028,cut:2400,wet:.2})},
    none:()=>{}
  };

  const T={
    theme:{bpm:112,ch:['D','A','Bm','F#m','G','D','Em','A'],bass:'drive8',drums:'pop',arp:'up16',I:{type:'square',type2:'triangle',vol:.075,cut:3000,vib:1,bellVol:.022,padVol:.02},
      mel:['F#5 - - - E5 - D5 - E5 - F#5 - A5 - - -','E5 - - - C#5 - A4 - C#5 - E5 - A5 - G5 -','F#5 - - - D5 - B4 - D5 - F#5 - B5 - A5 -','A5 - - - F#5 - C#5 - E5 - F#5 - A5 - - -',
        'B5 - - - A5 - G5 - F#5 - G5 - A5 - B5 -','A5 - - - - - F#5 - D5 - E5 - F#5 - - -','G5 - - - F#5 - E5 - B4 - E5 - G5 - F#5 -','E5 - - - - - - - C#5 - D5 - E5 - . .']},
    map:{bpm:104,ch:['C','G','Am','F','C','G','F','G'],bass:'drive8',drums:'pop',arp:'up16',I:{type:'square',type2:'triangle',vol:.07,cut:3000,vib:1,bellVol:.024,padVol:.02,padCut:1500},
      mel:['E5 - - - G5 - C6 - B5 - G5 - E5 - D5 -','D5 - - - G5 - B5 - D6 - B5 - G5 - - -','C6 - - - B5 - A5 - E5 - A5 - C6 - E6 -','A5 - - - C6 - F6 - E6 - C6 - A5 - G5 -','E5 - G5 - C6 - E6 - D6 - C6 - G5 - E5 -','G5 - - - B5 - D6 - G6 - F6 - D6 - B5 -','A5 - C6 - F6 - - - E6 - D6 - C6 - A5 -','G5 - - - B5 - - - D6 - - - . . . .']},
    arena:{bpm:144,ch:['Am','G','F','E','Am','G','F','E'],bass:'gallop',drums:'rock',arp:'stab',I:{type:'sawtooth',type2:'square',vol:.07,cut:3400,vib:1,bassVol:.13,padVol:.018,padCut:1700},
      mel:['A5 - A5 - C6 - E6 - D6 - C6 - A5 - - -','G5 - G5 - B5 - D6 - C6 - B5 - G5 - - -','F5 - A5 - C6 - F6 - E6 - C6 - A5 - F5 -','E5 - G#5 - B5 - E6 - D6 - B5 - G#5 - - -','C6 - - - E6 - - - A6 - G6 - E6 - C6 -','B5 - - - D6 - - - G6 - F6 - D6 - B5 -','A5 - C6 - F6 - A6 - G6 - F6 - C6 - A5 -','B5 - - - G#5 - - - E5 - - - . . . .']},
    tower:{bpm:90,ch:['Dm','Bb','C','A','Dm','Bb','Gm','A'],bass:'half',drums:'shaker',arp:'sparkle',I:{type:'sine',type2:'triangle',vol:.06,cut:2600,vib:1,bellVol:.026,padVol:.024,padCut:1100,bassVol:.08,bassType:'triangle',wet:.8},
      mel:['D6 - - - - - A5 - F5 - - - A5 - - -','Bb5 - - - - - F5 - D5 - - - F5 - - -','C6 - - - - - G5 - E5 - - - G5 - - -','A5 - - - - - E5 - C#5 - - - E5 - - -','F6 - - - E6 - D6 - A5 - - - D6 - - -','D6 - - - C6 - Bb5 - F5 - - - Bb5 - - -','G5 - - - Bb5 - D6 - G6 - - - F6 - D6 -','E6 - - - - - - - C#6 - - - . . . .']},
    battle:{bpm:150,ch:['Am','F','G','E','Am','F','Dm','E'],bass:'pulse',drums:'rock',arp:'stab',I:{type:'sawtooth',type2:'square',vol:.07,cut:3600,bassVol:.12,padVol:.016,padCut:1800},
      mel:['A5 - E5 - A5 - B5 - C6 - B5 - A5 - E5 -','F5 - A5 - C6 - - - A5 - - - G5 - F5 -','G5 - B5 - D6 - - - B5 - G5 - D5 - G5 -','G#5 - - - B5 - - - E6 - - - D6 - B5 -',
        'C6 - - - B5 - A5 - E5 - A5 - C6 - E6 -','F6 - - - E6 - C6 - A5 - C6 - F6 - E6 -','D6 - - - C6 - A5 - F5 - A5 - D6 - C6 -','B5 - - - G#5 - - - E5 - - - . . . .']},
    /* Kampf im Turm: dieselbe Melodie wie die ruhige Turm-Ansicht, aber mit Antrieb (Bass in Achteln, Schlagzeug, Akkord-Stöße) */
    towerfight:{raw:1,bpm:120,ch:['Dm','Bb','C','A','Dm','Bb','Gm','A'],bass:'drive8',drums:'rock',arp:'stab',I:{type:'sawtooth',type2:'square',vol:.062,cut:3000,vib:1,bassVol:.12,padVol:.02,padCut:1500,wet:.45},
      mel:null},
    /* Boss: dunkler (d-Moll mit phrygischem Es-Dur), tiefe Melodie, Kriegstrommeln, Liegeton im Bass, mit Steigerung in den Boss-Phasen */
    boss:{raw:1,bpm:118,ch:['Dm','Bb','Gm','A','Dm','Eb','C','A'],bass:'gallop',drums:'war',arp:'none',I:{type:'sawtooth',type2:'sawtooth',vol:.075,cut:1900,vib:1,oct:-12,bassVol:.15,bassType:'square',bassCut:650,
        padVol:.028,padCut:900,wet:.5,drone:1,droneVol:.055},
      mel:['D5 - - - - - A4 - D5 - F5 - E5 - D5 -','D5 - - - - - Bb4 - D5 - F5 - Bb5 - A5 -','G5 - - - F5 - D5 - Bb4 - D5 - G5 - - -','E5 - - - C#5 - A4 - - - E5 - C#5 - - -',
        'F5 - - - E5 - D5 - A4 - D5 - F5 - A5 -','G5 - - - - - Eb5 - Bb4 - Eb5 - G5 - Bb5 -','G5 - - - E5 - C5 - E5 - G5 - C6 - Bb5 -','A5 - - - - - - - C#5 - - - . . . .']},
    story:{bpm:76,ch:['F','C','Dm','Bb','F','C','Bb','C'],bass:'whole',drums:'none',arp:'piano8',I:{type:'triangle',type2:'sine',vol:.06,cut:2200,vib:1,pianoVol:.05,padVol:.018,padCut:1000,bassVol:.08,bassType:'triangle',wet:.7},
      mel:['A5 - - - - - - - C6 - - - A5 - G5 -','G5 - - - - - - - E5 - - - G5 - - -','F5 - - - - - - - A5 - - - D6 - C6 -','D6 - - - - - - - - - - - . . . .',
        'C6 - - - A5 - - - F5 - - - A5 - - -','G5 - - - E5 - - - C5 - - - E5 - G5 -','F5 - - - D5 - - - F5 - - - Bb5 - A5 -','G5 - - - - - - - - - - - . . . .']},
    mystic:{bpm:88,ch:['Em','C','D','Bm','Em','C','Am','B'],bass:'half',drums:'shaker',arp:'sparkle',I:{type:'sine',type2:'triangle',vol:.06,cut:2600,vib:1,bellVol:.026,padVol:.024,padCut:1100,bassVol:.08,bassType:'triangle',wet:.8},
      mel:['B5 - - - - - - - G5 - - - - - - -','E6 - - - - - - - D6 - - - C6 - - -','D6 - - - - - - - A5 - - - F#5 - - -','B5 - - - - - - - - - - - . . . .',
        'G5 - - - B5 - - - E6 - - - - - - -','G6 - - - - - - - E6 - - - C6 - - -','A5 - - - C6 - - - E6 - - - D6 - C6 -','B5 - - - - - - - D#6 - - - - - - -']},
    home:{bpm:104,ch:['F','C','Dm','Bb','F','Am','Bb','C'],bass:'drive8',drums:'pop',arp:'sparkle',I:{type:'square',type2:'triangle',vol:.07,cut:2900,vib:1,bellVol:.026,padVol:.022,padCut:1400,wet:.6},
      mel:['A5 - - - C6 - A5 - F5 - G5 - A5 - - -','G5 - - - E5 - C5 - E5 - G5 - C6 - - -','A5 - - - F5 - D5 - F5 - A5 - D6 - C6 -','Bb5 - - - - - D6 - C6 - Bb5 - A5 - - -',
        'C6 - - - A5 - F5 - A5 - C6 - F6 - - -','E6 - - - C6 - A5 - E5 - A5 - C6 - E6 -','D6 - - - C6 - Bb5 - F5 - Bb5 - D6 - F6 -','E6 - - - - - - - G5 - A5 - Bb5 - . .']},
    village:{bpm:96,ch:['G','D','Em','C','G','D','C','D'],bass:'half',drums:'shaker',arp:'piano8',I:{type:'triangle',type2:'sine',vol:.065,cut:2600,vib:1,pianoVol:.045,padVol:.018,padCut:1300,bassVol:.08,bassType:'triangle',wet:.55},
      mel:['B5 - - - D6 - B5 - A5 - G5 - - - D5 -','F#5 - - - A5 - - - D6 - - - A5 - - -','G5 - - - B5 - E6 - D6 - B5 - G5 - - -','E5 - - - G5 - C6 - B5 - A5 - G5 - - -',
        'D6 - - - B5 - G5 - B5 - D6 - G6 - - -','F#6 - - - E6 - D6 - A5 - - - F#5 - - -','E6 - - - D6 - C6 - G5 - C6 - E6 - D6 -','D6 - - - - - - - A5 - B5 - C6 - . .']},
    dungeon:{bpm:136,ch:['C#m','A','B','G#','C#m','E','F#m','G#'],bass:'pulse',drums:'rock',arp:'up16',I:{type:'square',type2:'sawtooth',vol:.065,cut:3200,bassVol:.12,padVol:.016,padCut:1500,bellVol:.018},
      mel:['C#6 - - - G#5 - E5 - C#5 - E5 - G#5 - C#6 -','A5 - - - C#6 - E6 - C#6 - A5 - E5 - - -','B5 - - - D#6 - F#6 - D#6 - B5 - F#5 - - -','G#5 - - - B#5 - D#6 - G#6 - - - . . . .',
        'E6 - - - D#6 - C#6 - G#5 - C#6 - E6 - G#6 -','B5 - - - G#5 - E5 - G#5 - B5 - E6 - D#6 -','C#6 - - - A5 - F#5 - A5 - C#6 - F#6 - E6 -','D#6 - - - - - B#5 - G#5 - - - . . . .']},
    final:{bpm:172,ch:['Em','C','D','B','Em','C','Am','B'],bass:'gallop',drums:'metal',arp:'up16',I:{type:'sawtooth',type2:'square',vol:.072,cut:3200,vib:1,bassVol:.15,bassType:'square',padVol:.024,padCut:1900,bellVol:.02,drone:1,droneVol:.045},
      mel:['E6 - - - B5 - G5 - E5 - G5 - B5 - E6 -','G6 - - - E6 - C6 - G5 - C6 - E6 - G6 -','F#6 - - - D6 - A5 - F#5 - A5 - D6 - F#6 -','D#6 - - - - - B5 - F#5 - - - B5 - D#6 -',
        'E6 - F#6 - G6 - - - F#6 - E6 - B5 - - -','C6 - D6 - E6 - - - G6 - - - E6 - C6 -','A5 - C6 - E6 - - - A6 - G6 - F#6 - E6 -','D#6 - - - - - - - F#6 - - - . . . .']},
    victory:{bpm:132,once:1,ch:['C','F','G','C'],bass:'half',drums:'fanfare',arp:'none',I:{type:'square',type2:'sawtooth',vol:.085,cut:3600,vib:1,padVol:.024},
      mel:['G4 - C5 - E5 - G5 - - - E5 - G5 - - -','A5 - - - F5 - A5 - C6 - - - A5 - - -','B5 - - - G5 - B5 - D6 - - - B5 - - -','C6 - - - - - - - - - - - - - - -']},
    defeat:{bpm:70,once:1,ch:['Am','F','Dm','E'],bass:'whole',drums:'none',arp:'piano8',I:{type:'triangle',type2:'sine',vol:.06,cut:1800,pianoVol:.045,padVol:.016,bassType:'triangle',bassVol:.07},
      mel:['A5 - - - - - G5 - E5 - - - - - - -','F5 - - - - - E5 - C5 - - - - - - -','D5 - - - F5 - - - A5 - - - G5 - F5 -','E5 - - - - - - - - - - - - - - -']}
  };
  T.towerfight.mel=T.tower.mel;
  /* Stil je Stimmung (AUD.STYLE): Menü ruhig, melodisch, viel Hall; Kampf mit Antrieb; Boss dunkel und schwer. Einmal beim Laden. */
  const CALM={metal:'rock',rock:'pop'},TM={};
  for(const k in AUD.SCENE)TM[AUD.SCENE[k].syn]=AUD.SCENE[k].m;
  for(const k in T){const tr=T[k];tr.mood=TM[k]||'menu';if(tr.once||tr.raw)continue;const S=AUD.STYLE[tr.mood],I=tr.I||{};
    tr.bpm=Math.max(S.min,Math.round(tr.bpm*S.bpm));
    if(S.calm){tr.drums=CALM[tr.drums]||tr.drums;if(tr.arp==='stab')tr.arp='piano8'}
    const w=I.wet??.5;tr.I={...I,wet:S.wetMin!=null?Math.max(w,S.wetMin):Math.min(w,S.wetMax),padVol:(I.padVol||.02)*S.pad,padCut:Math.max(I.padCut||1200,1300),
      bellVol:(I.bellVol||.018)*(S.calm?1.35:1),vol:(I.vol||.07)*S.vol,vib:1}}
  for(const k in T){const tr=T[k];tr.bars=tr.mel.map(b=>b.split(/\s+/));tr.chm=tr.ch.map(chord)}

  function scheduleStep(p,step,t){
    const tr=p.tr,st=60/tr.bpm/4,nb=tr.bars.length,bar=Math.floor(step/16)%nb,s=step%16,c=tr.chm[bar],o=p.out,I=tr.I;
    const tok=tr.bars[bar];
    if(tok[s]&&/^[A-G]/.test(tok[s])){let n=1;while(s+n<16&&tok[s+n]==='-')n++;lead(o,mf(midi(tok[s])+(I.oct||0)),t,n*st*.95,I)}
    if(s===0){pad(o,c.map(x=>mf(x+12)),t,st*16,I);if(I.drone&&Q.drone)drone(o,mf(c[0]-24),t,st*16,I)}
    BS[tr.bass](o,s,t,c,st,I);if(Q.arp)AR[tr.arp](o,s,t,c,I);DR[tr.drums](o,s,t,bar);
    /* Boss-Phasen: mehr Schläge, Tom-Wirbel, Becken (Stufe über Music.boost, auf „Sparsam“ höchstens 1) */
    if(p.mood==='boss'&&bint>0){if(s===6||s===14)kick(o,t,.3);
      if(bint>=2){if(bar%2===1&&s>=12)tom(o,t,[200,170,140,110][s-12]);if(s===0&&bar%2===0)crash(o,t)}
      if(bint>=3&&s>=8&&s%2===1)kick(o,t,.22)}
  }

  /* ---- Stimmen: cur = läuft, old = blendet aus (höchstens eine) ---- */
  const running=()=>!!ac&&(ac.state==='running'||resuming);
  const musicOn=()=>cfg.music&&!cfg.mute;
  function stop(v){if(!v)return;v.dead=true;clearTimeout(v.tid);try{v.out.disconnect()}catch(e){}
    if(v.deck&&v.deck.v===v){try{v.deck.el.pause()}catch(e){}v.deck.v=null;v.deck.need=0}}
  function fadeOut(v,fd){v.dead=true;const now=ac.currentTime,g=v.out.gain;try{g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(0,now+fd)}catch(e){}
    clearTimeout(v.tid);v.tid=setTimeout(()=>{stop(v);if(old===v)old=null},(fd+.5)*1000)}
  function kill(v){if(!v)return;if(old===v)old=null;v.dead=true;const now=ac.currentTime,g=v.out.gain;
    try{g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(0,now+AUD.FADE.kill)}catch(e){}
    clearTimeout(v.tid);v.tid=setTimeout(()=>stop(v),(AUD.FADE.kill+.04)*1000)}
  function stopAll(){if(!ac)return;if(old)kill(old);if(cur){const v=cur;cur=null;fadeOut(v,.4)}}
  function outGain(fd,vol,exact){const out=ac.createGain(),now=ac.currentTime;out.gain.setValueAtTime(0,now);out.gain.linearRampToValueAtTime(vol,now+(exact?fd:Math.max(.25,fd*.7)));return out}
  function synthVoice(key,fd){const sc=AUD.SCENE[key],out=outGain(fd,1);out.connect(musicBus);return{key,mood:sc.m,kind:'syn',tr:T[sc.syn]||T.theme,out,step:0,t:ac.currentTime+.08,dead:false,tid:0,deck:null}}
  /* Datei-Deck: ein Audio-Element als Stream (kein Dekodieren in den Speicher), höchstens zwei, einmal angelegt */
  function canPlay(m){try{if(!probe)probe=new Audio();return probe.canPlayType(m)}catch(e){return ''}}
  function getDeck(){for(let i=0;i<2;i++){const d=DK[i];if(d&&(!d.v||(d.v.dead&&d.v!==old)))return d}   /* nie das Deck des gerade ausblendenden Stücks */
    for(let i=0;i<2;i++)if(!DK[i]){try{const el=new Audio();el.preload='auto';el.crossOrigin='anonymous';const src=ac.createMediaElementSource(el),g=ac.createGain();src.connect(g);g.connect(musicBus);
      const d={el,g,v:null,need:0,tr:0};
      el.addEventListener('error',()=>{if(d.v&&!d.v.dead)fileFail(d.v)});
      el.addEventListener('ended',()=>{const v=d.v;if(!v||v!==cur)return;if(v.once){cur=null;onceDone=v.key;stop(v)}else if(v.lp.man)loopSeek(v)});   /* eigene Schleife verpasst (z. B. im Hintergrund): Rücksprung */
      DK[i]=d;return d}catch(e){filesOff=true;return null}}
    return null}
  /* at = Startpunkt in der Datei (Schleifen-Rücksprung), exact = Einblenden genau über fd (Überblendung am Schleifenpunkt) */
  function fileVoice(key,fd,src,at,exact){const d=getDeck();if(!d)return null;const slot=AUD.bgmSlot(key),sc=AUD.SCENE[key];
    if(d.v)stop(d.v);   /* Deck eines abgeschnittenen Stücks übernehmen */
    try{d.g.disconnect()}catch(e){}const out=outGain(fd,AUD.BGM[slot].vol,exact);d.g.connect(out);out.connect(musicBus);
    const lp=sc.once?AUD.loopOf(''):AUD.loopOf(slot);   /* einmal je Stimme, nicht je Takt */
    const v={key,mood:sc.m,kind:'file',slot,once:!!sc.once,lp,src,out,deck:d,dead:false,tid:0,sk:0};d.v=v;
    try{d.el.loop=!sc.once&&!lp.man;if(d.el.getAttribute('src')!==src)d.el.src=src;d.el.currentTime=at||0;playDeck(d)}catch(e){fileFail(v);return cur===v?v:null}
    return v}
  /* ---- eigene Schleife (loopStart/loopEnd): kurz vor dem Ende startet das zweite Deck am Rücksprungpunkt, beide werden gegeneinander übergeblendet.
     Ist kein Deck frei (ein Szenenwechsel blendet gerade aus), springt das Deck selbst zurück, mit kurzem Ab- und Aufblenden. ---- */
  let loops=0,seeks=0;
  function loopCross(v){const L=v.lp;if(old){loopSeek(v);return}
    const nv=fileVoice(v.key,L.xf,v.src,L.a,true);if(!nv){loopSeek(v);return}
    nv.mood=v.mood;loops++;cur=nv;fadeOut(v,L.xf);old=v}
  function loopSeek(v){if(v.sk)return;v.sk=1;const d=v.deck,L=v.lp,g=v.out.gain,now=ac.currentTime,vol=AUD.BGM[v.slot].vol,dip=AUD.CFG.xfMin*2;seeks++;   /* sk: Rücksprung läuft, nicht erneut planen */
    try{g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(0,now+dip)}catch(e){}
    clearTimeout(v.tid);v.tid=setTimeout(()=>{v.sk=0;if(v.dead)return;try{d.el.currentTime=L.a;if(d.el.paused)playDeck(d);const t=ac.currentTime;g.setValueAtTime(0,t);g.linearRampToValueAtTime(vol,t+dip*2)}catch(e){}},dip*1000)}
  /* Ablehnung gehört zum Stück, das sie gestartet hat; AbortError (pause()/src-Wechsel während des Ladens) ist kein Dateifehler */
  function playDeck(d){d.need=0;const v=d.v;let p;try{p=d.el.play()}catch(e){d.need=1;return}
    if(p&&p.catch)p.catch(e=>{const n=e&&e.name;if(n==='AbortError'||d.v!==v||!v||v.dead)return;if(n==='NotAllowedError')d.need=1;else fileFail(v)})}
  /* Datei fehlt / Format geht nicht: Slot für diese Sitzung sperren, sofort Platzhalter derselben Szene */
  function fileFail(v){if(!v||v.dead)return;if(v.slot)BAD[v.slot]=1;if(v===cur){stop(v);cur=synthVoice(v.key,.3)}else stop(v)}
  function play(key){
    if(!ac||!running()||!musicOn())return;
    key=AUD.sceneKey(key);if(cur&&cur.key===key&&!cur.dead)return;
    const sc=AUD.SCENE[key],fd=AUD.fadeTo(cur?cur.mood:null,key),src=filesOff?'':AUD.bgmSrc(key,canPlay,BAD);
    /* gleiche Datei (z. B. alle Menüs im Slot „menu“): nahtlos weiterspielen statt neu starten */
    if(src&&cur&&!cur.dead&&cur.kind==='file'&&!cur.once&&!sc.once&&cur.deck.el.getAttribute('src')===src){cur.key=key;cur.mood=sc.m;return}
    if(old)kill(old);
    if(cur){const v=cur;cur=null;fadeOut(v,fd);old=v}
    cur=(src&&fileVoice(key,fd,src))||synthVoice(key,fd)}
  function want(key,seq){key=AUD.sceneKey(key);if(seq!==undefined&&seq!==lastSeq){lastSeq=seq;bint=0}
    if(key!==pend)onceDone='';pend=key;
    if(!musicOn()){stopAll();return}
    if(ac&&running()&&!(key===onceDone))play(key)}

  /* ---- Takt (nur Platzhalter-Stücke werden geplant) ---- */
  function tick(){try{
    if(!ac||ac.state!=='running'||!cur||cur.dead)return;
    if(cur.kind==='file'){const v=cur,d=v.deck,n=pnow();if(d.need&&n-(d.tr||0)>2000){d.tr=n;playDeck(d)}   /* abgelehntes play(): höchstens alle 2 s neu versuchen */
      if(v.lp.man&&!v.sk&&!d.el.paused&&d.el.currentTime>=AUD.loopAt(v.lp,d.el.duration,Q.tick/1000*1.5))loopCross(v);
      return}
    const v=cur,tr=v.tr,st=60/tr.bpm/4,end=tr.bars.length*16,now=ac.currentTime;
    if(v.t<now-.02){const miss=Math.ceil((now+.05-v.t)/st);v.t+=miss*st;v.step=tr.once?v.step+miss:(v.step+miss)%end}
    let guard=64;
    while(v.t<now+Q.ahead&&guard-->0){if(tr.once&&v.step>=end){cur=null;onceDone=v.key;v.dead=true;v.tid=setTimeout(()=>stop(v),2500);return}
      try{scheduleStep(v,v.step,v.t)}catch(e){}v.step=tr.once?v.step+1:(v.step+1)%end;v.t+=st}
  }catch(e){}}
  function startTimer(){if(timer&&timerMs===Q.tick)return;if(timer)clearInterval(timer);timerMs=Q.tick;timer=setInterval(tick,timerMs)}

  /* ---- Freigabe (Autoplay): erster Tipp/Klick/Taste startet bzw. setzt fort, Fehler werden abgefangen ---- */
  function onRun(){if(!ac||ac.state!=='running')return;ranOnce=true;
    if(!sfxLoaded)loadSfx();
    for(const d of DK)if(d&&d.need&&d.v&&!d.v.dead)playDeck(d);
    sync()}
  /* nach Freigabe, Rückkehr aus dem Hintergrund oder geänderten Einstellungen: die zuletzt gewünschte Szene spielen
     (ein Wechsel während des Anhaltens geht nicht verloren, ein beendetes einmaliges Stück startet nicht neu) */
  function sync(){if(!musicOn()||!pend||pend===onceDone)return;if(!cur||cur.dead||cur.key!==pend)play(pend)}
  function unlock(){try{
    if(!ctx())return;startTimer();
    if(cfg.mute||hidden)return;
    if(ac.state==='running'){onRun();return}
    if(resuming)return;resuming=true;let p=null;try{p=ac.resume()}catch(e){p=null}
    const fin=()=>{resuming=false;onRun()};
    if(p&&p.then)p.then(fin,()=>{resuming=false});else fin()
  }catch(e){resuming=false}}
  if(typeof window!=='undefined'){for(const ev of['pointerdown','touchstart','touchend','mousedown','keydown','click'])window.addEventListener(ev,unlock,{passive:true,capture:true})}
  if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{try{hidden=!!document.hidden;if(!ac)return;
    if(hidden){for(const d of DK)if(d&&d.v&&!d.v.dead){try{d.el.pause();d.need=1}catch(e){}}if(ac.state==='running')ac.suspend().catch(noop)}
    else if(ranOnce&&!cfg.mute)ac.resume().then(onRun,noop)}catch(e){}});

  /* ---- Einstellungen ---- */
  function apply(){if(!ac)return;const now=ac.currentTime;try{
    mix.gain.setTargetAtTime(cfg.mute?0:cfg.vol,now,.05);musicBus.gain.setTargetAtTime(cfg.music?cfg.mv*1.1:0,now,.1);sfxBus.gain.setTargetAtTime(cfg.sfx?cfg.sv:0,now,.05)}catch(e){}
    if(!musicOn())stopAll();
    if(cfg.mute){setTimeout(()=>{try{if(cfg.mute&&ac.state==='running')ac.suspend().catch(noop)}catch(e){}},450)}   /* stumm: Audio ganz anhalten (spart Rechenzeit) */
    else if(ac.state!=='running'&&!hidden){unlock()}   /* auch beim ersten Entstummen (Einstellung = Nutzer-Geste) */
    else sync()}
  function set(k,v){if(!(k in cfg))return;cfg[k]=v;Object.assign(cfg,AUD.fixCfg(cfg));saveCfg();apply()}
  function mute(on){set('mute',on===undefined?!cfg.mute:!!on);return cfg.mute}
  function q(level){qi=Math.max(0,Math.min(AUD.Q.length-1,level|0));Q=AUD.qOf(qi);bint=Math.min(bint,Q.boost);sends();if(timer)startTimer()}
  function boost(lv){const b=AUD.boostOf(lv,qi);if(b>bint)bint=b;return bint}
  function duck(depth,dur){if(!ac||!cur||!duckG)return;depth=Math.min(depth,1-AUD.CFG.duckMin);const now=ac.currentTime,g=duckG.gain;
    try{g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(1-depth,now+.04);g.setTargetAtTime(1,now+.04+dur,AUD.CFG.duckRel)}catch(e){}}

  /* ---- Soundeffekte: Freigabe, Begrenzung, Kanal ---- */
  const sfxOk=()=>!!ac&&cfg.sfx&&!cfg.mute&&running();
  /* fire(key): 0 = nicht spielen (aus, gesperrt, begrenzt oder als Datei gespielt). Sonst Marke für done(); bis dahin gehen tone()/noise() in den Kanal des Klangs. */
  /* fire/done umschließen eine Klangfunktion (sfx2.js). Je Ebene (geschachtelte Klänge) merkt ein fester Stapel den Platz aus gate und
     die Zahl der Stimmen; erzeugt die Funktion keine Stimme (eigene Sperre, z. B. tap kurz nach ui), gibt done den Kanal-Platz zurück. */
  const FD=16,FSL=new Int32Array(FD),FK=new Int32Array(FD),FP=new Float64Array(FD),FV=new Float64Array(FD),FC=new Int8Array(FD);let fdep=0,vcnt=0;
  function fire(key){if(!sfxOk())return 0;try{
    if(!AUD.gate(ST,key,pnow(),qi))return 0;
    const s=AUD.slotOf(key),c=s?s.c:'fx';if(s&&s.duck)duck(s.duck,Math.min(1.2,s.d));
    const i=AUD.SKEYS.indexOf(key);if(i>=0&&BUF[i]){const b=ac.createBufferSource();b.buffer=BUF[i];b.connect(CB[c]);b.start();return 0}
    if(fdep>=FD)return 0;
    FSL[fdep]=ST.gs;FK[fdep]=ST.gk;FP[fdep]=ST.gp;FV[fdep]=vcnt;FC[fdep]=catI;fdep++;catI=AUD.CATS.indexOf(c);return fdep}catch(e){return 0}}
  function done(tok){if(!tok||tok!==fdep)return;fdep--;catI=FC[fdep];if(vcnt===FV[fdep])AUD.ungate(ST,FSL[fdep],FK[fdep],FP[fdep])}
  function bus(){return(catI>=0&&CB[AUD.CATS[catI]])||CB.fx||sfxBus}
  function voice(dur){if(!sfxOk())return 0;const r=AUD.voice(ST,pnow(),dur,AUD.CAT[catI>=0?AUD.CATS[catI]:'fx'].share,qi);if(r)vcnt++;return r}
  /* eigene SFX-Dateien: nach der Freigabe einmal laden (nur Slots mit src), Größe und Länge begrenzt; Fehler = Platzhalter bleibt */
  function loadSfx(){sfxLoaded=true;if(typeof fetch!=='function')return;
    AUD.SKEYS.forEach((k,i)=>{const src=AUD.sfxSrc(k,canPlay);if(!src)return;
      fetch(src).then(r=>r.ok?r.arrayBuffer():Promise.reject(0)).then(b=>new Promise((res,rej)=>{const p=ac.decodeAudioData(b,res,rej);if(p&&p.then)p.then(res,rej)}))
        .then(buf=>{const by=buf.length*buf.numberOfChannels*4;if(buf.duration>AUD.CFG.sfxMaxSec||sfxBytes+by>AUD.CFG.sfxMaxBytes)return;sfxBytes+=by;BUF[i]=buf}).catch(noop)})}

  /* ---- Prüf- und Anzeigehilfen ---- */
  function state(){const n=pnow();return{scene:cur?cur.key:'',mood:cur?cur.mood:'',kind:cur?cur.kind:'',want:pend,fading:old?1:0,int:bint,q:qi,mute:cfg.mute,
    run:ac?ac.state:'none',unlocked:ranOnce,voices:AUD.active(ST,n),files:BUF.filter(Boolean).length,bad:Object.keys(BAD).filter(k=>BAD[k]),
    drop:Array.from(ST.drop),pass:Array.from(ST.pass),sends:(sendRev?1:0)+(sendDly?2:0),filesOff,decks:DK.filter(Boolean).length,
    slot:cur&&cur.kind==='file'?cur.slot:'',src:cur&&cur.kind==='file'?cur.src:'',pos:cur&&cur.deck?cur.deck.el.currentTime:0,loops,seeks,
    gain:cur&&cur.out?cur.out.gain.value:0,oldGain:old&&old.out?old.out.gain.value:0}}
  function info(key){const sc=AUD.SCENE[AUD.sceneKey(key)],tr=T[sc.syn];return{mood:sc.m,bpm:tr.bpm,drums:tr.drums,arp:tr.arp,bass:tr.bass,cut:tr.I.cut,oct:tr.I.oct||0,drone:!!tr.I.drone,once:!!tr.once,
    minor:tr.ch.filter(c=>/m$/.test(c)).length/tr.ch.length}}
  return{ctx,play:want,want,set,cfg,sfx:bus,bus,fire,done,voice,ok:sfxOk,lean:()=>!Q.filt,mute,q,boost,duck,state,info,unlock,tracks:()=>Object.keys(T)};
})();
