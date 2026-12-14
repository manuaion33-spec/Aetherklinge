/* Aetherklingen – Musik-Engine: eigene Kompositionen, live mit Web Audio erzeugt */
const Music=(()=>{
  let ac=null,master,musicBus,sfxBus,rev,dly,noise,cur=null,timer=null;
  let cfg={music:true,sfx:true,mv:.6,sv:.8};
  try{Object.assign(cfg,JSON.parse(localStorage.getItem('aether-audio'))||{})}catch(e){}
  const saveCfg=()=>{try{localStorage.setItem('aether-audio',JSON.stringify(cfg))}catch(e){}};

  function ctx(){
    if(ac)return ac;
    const AC=window.AudioContext||window.webkitAudioContext;try{ac=new AC({latencyHint:'playback'})}catch(e){ac=new AC()}
    master=ac.createDynamicsCompressor();master.threshold.value=-14;master.ratio.value=4;master.connect(ac.destination);
    musicBus=ac.createGain();musicBus.gain.value=cfg.music?cfg.mv*1.1:0;musicBus.connect(master);
    sfxBus=ac.createGain();sfxBus.gain.value=cfg.sfx?cfg.sv:0;sfxBus.connect(master);
    // Hall und Echo: Knoten sofort, das schwere Füllen (Impulsantwort, Rauschen, Faltung) erst in späteren Aufgaben,
    // damit der erste Tipp im Spiel nicht auf die Audio-Einrichtung wartet (CLAUDE.md §37)
    rev=ac.createConvolver();const rg=ac.createGain();rg.gain.value=.32;rev.connect(rg).connect(musicBus);
    dly=ac.createDelay(1);const fb=ac.createGain(),dg=ac.createGain();fb.gain.value=.32;dg.gain.value=.22;dly.connect(fb).connect(dly);dly.connect(dg).connect(musicBus);
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
    const len=Math.round(ac.sampleRate*1.8),ir=ac.createBuffer(2,len,ac.sampleRate),nd=noise.getChannelData(0);
    setTimeout(()=>{for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
      setTimeout(()=>{const d=ir.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6);
        setTimeout(()=>{const d=ir.getChannelData(1);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.6);
          setTimeout(()=>{try{rev.buffer=ir}catch(e){}},0)},0)},0)},0);
    return ac;
  }
  const mf=m=>440*Math.pow(2,(m-69)/12);
  const NOTE={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  function midi(n){const m=/^([A-G])([#b]?)(-?\d)$/.exec(n);return 12*(+m[3]+1)+NOTE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)}
  function chord(c){const m=/^([A-G][#b]?)(m?)$/.exec(c),r=midi(m[1]+'3');return[r,r+(m[2]?3:4),r+7]}

  /* Instrumente */
  function env(g,t,a,peak,d,sus,end,rel){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.linearRampToValueAtTime(peak*sus,t+a+d);
    g.gain.setValueAtTime(peak*sus,Math.max(t+a+d,end));g.gain.linearRampToValueAtTime(0,Math.max(t+a+d,end)+rel)}
  function osc(type,f,t,stop,det){const o=ac.createOscillator();o.type=type;o.frequency.value=f;if(det)o.detune.value=det;o.start(t);o.stop(stop);return o}
  function lead(out,f,t,d,I){const g=ac.createGain(),lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=I.cut||3200;lp.Q.value=2;
    const end=t+d,stop=end+.4;osc(I.type||'square',f,t,stop,-6).connect(lp);osc(I.type2||'sawtooth',f,t,stop,7).connect(lp);
    if(I.vib){const v=ac.createOscillator(),vg=ac.createGain();v.frequency.value=5.5;vg.gain.value=f*.006;v.connect(vg);v.start(t+.12);v.stop(stop)}
    lp.connect(g);env(g,t,.012,I.vol||.09,.12,.7,end-.02,.12);g.connect(out);const s=ac.createGain();s.gain.value=I.wet??.5;g.connect(s);s.connect(dly);s.connect(rev)}
  function pad(out,fs,t,d,I){const g=ac.createGain(),lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=I.padCut||1400;
    fs.forEach((f,i)=>osc('sawtooth',f,t,t+d+.8,i%2?9:-9).connect(lp));
    lp.connect(g);env(g,t,.35,(I.padVol||.022)*1.6,.3,.85,t+d-.2,.6);g.connect(out);g.connect(rev)}
  function bass(out,f,t,d,I){const g=ac.createGain(),lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(I.bassCut||900,t);lp.frequency.exponentialRampToValueAtTime(220,t+d);
    osc(I.bassType||'sawtooth',f,t,t+d+.1).connect(lp);osc('sine',f/2,t,t+d+.1).connect(lp);lp.connect(g);env(g,t,.008,I.bassVol||.13,.08,.6,t+d-.03,.05);g.connect(out)}
  function bell(out,f,t,I){const g=ac.createGain();osc('sine',f,t,t+1.4).connect(g);const g2=ac.createGain();g2.gain.value=.35;osc('sine',f*2.01,t,t+.8).connect(g2).connect(g);
    g.gain.setValueAtTime(I.bellVol||.035,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.3);g.connect(out);g.connect(rev);g.connect(dly)}
  function piano(out,f,t,I){const g=ac.createGain(),lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(3500,t);lp.frequency.exponentialRampToValueAtTime(900,t+1);
    osc('triangle',f,t,t+2).connect(lp);const o2=ac.createGain();o2.gain.value=.3;osc('sine',f*2,t,t+1.2).connect(o2).connect(lp);
    lp.connect(g);g.gain.setValueAtTime(I.pianoVol||.07,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.9);g.connect(out);g.connect(rev)}
  function nz(out,t,type,fq,vol,dec){const s=ac.createBufferSource();s.buffer=noise;const f=ac.createBiquadFilter();f.type=type;f.frequency.value=fq;const g=ac.createGain();
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dec);s.connect(f).connect(g).connect(out);s.start(t);s.stop(t+dec+.05);return g}
  function kick(out,t,v){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(155,t);o.frequency.exponentialRampToValueAtTime(42,t+.13);
    g.gain.setValueAtTime(v||.42,t);g.gain.exponentialRampToValueAtTime(.0001,t+.3);o.connect(g).connect(out);o.start(t);o.stop(t+.32)}
  function snare(out,t,v){nz(out,t,'bandpass',1900,(v||.22),.16).connect(rev);const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(220,t);o.frequency.exponentialRampToValueAtTime(140,t+.08);
    g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.0001,t+.1);o.connect(g).connect(out);o.start(t);o.stop(t+.12)}
  const hat=(out,t,open,v)=>nz(out,t,'highpass',7500,v||.045,open?.22:.04);
  const crash=(out,t)=>nz(out,t,'highpass',4200,.07,1.4).connect(rev);
  function tom(out,t,f){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.55,t+.2);
    g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.0001,t+.28);o.connect(g).connect(out);o.start(t);o.stop(t+.3)}

  /* Schlagzeug-Muster (16 Schritte je Takt) */
  const DR={
    pop:(o,s,t,bar)=>{if(s===0||s===8||s===10)kick(o,t,.36);if(s===4||s===12)snare(o,t,.18);if(s%2===0)hat(o,t,s===14,.035);if(s===0&&bar===0)crash(o,t)},
    rock:(o,s,t,bar)=>{if(s===0||s===3||s===8||s===11)kick(o,t);if(s===4||s===12)snare(o,t);hat(o,t,s===6||s===14,s%4===0?.05:.03);
      if(s===0&&bar%4===0)crash(o,t);if(bar%8===7&&s>=12)tom(o,t,[220,180,150,120][s-12])},
    metal:(o,s,t,bar)=>{if(s%2===0)kick(o,t,.38);if(s===4||s===12)snare(o,t,.26);if(s%2===0)hat(o,t,false,.04);if(s===0&&bar%2===0)crash(o,t);
      if(bar%4===3&&s>=8&&s%2===0)tom(o,t,[240,200,170,140][(s-8)/2])},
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
  /* Arpeggio-Muster */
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
    boss:{bpm:162,ch:['Dm','Bb','Gm','A','Dm','Bb','C','A'],bass:'gallop',drums:'metal',arp:'stab',I:{type:'sawtooth',type2:'sawtooth',vol:.07,cut:2800,vib:1,bassVol:.14,bassType:'square',padVol:.02,padCut:1600},
      mel:['D5 - - - F5 - - - A5 - - - D6 - C#6 -','D6 - - - Bb5 - - - F5 - - - Bb5 - A5 -','G5 - - - Bb5 - - - D6 - - - G6 - F6 -','E6 - - - C#6 - - - A5 - - - E5 - - -',
        'F6 - - - E6 - D6 - A5 - - - D6 - E6 -','F6 - - - D6 - Bb5 - F5 - - - Bb5 - C6 -','E6 - - - C6 - G5 - E5 - G5 - C6 - E6 -','C#6 - - - - - - - A5 - - - . . . .']},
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
    final:{bpm:172,ch:['Em','C','D','B','Em','C','Am','B'],bass:'gallop',drums:'metal',arp:'up16',I:{type:'sawtooth',type2:'square',vol:.072,cut:3200,vib:1,bassVol:.15,bassType:'square',padVol:.024,padCut:1900,bellVol:.02},
      mel:['E6 - - - B5 - G5 - E5 - G5 - B5 - E6 -','G6 - - - E6 - C6 - G5 - C6 - E6 - G6 -','F#6 - - - D6 - A5 - F#5 - A5 - D6 - F#6 -','D#6 - - - - - B5 - F#5 - - - B5 - D#6 -',
        'E6 - F#6 - G6 - - - F#6 - E6 - B5 - - -','C6 - D6 - E6 - - - G6 - - - E6 - C6 -','A5 - C6 - E6 - - - A6 - G6 - F#6 - E6 -','D#6 - - - - - - - F#6 - - - . . . .']},
    victory:{bpm:132,once:1,ch:['C','F','G','C'],bass:'half',drums:'fanfare',arp:'none',I:{type:'square',type2:'sawtooth',vol:.085,cut:3600,vib:1,padVol:.024},
      mel:['G4 - C5 - E5 - G5 - - - E5 - G5 - - -','A5 - - - F5 - A5 - C6 - - - A5 - - -','B5 - - - G5 - B5 - D6 - - - B5 - - -','C6 - - - - - - - - - - - - - - -']},
    defeat:{bpm:70,once:1,ch:['Am','F','Dm','E'],bass:'whole',drums:'none',arp:'piano8',I:{type:'triangle',type2:'sine',vol:.06,cut:1800,pianoVol:.045,padVol:.016,bassType:'triangle',bassVol:.07},
      mel:['A5 - - - - - G5 - E5 - - - - - - -','F5 - - - - - E5 - C5 - - - - - - -','D5 - - - F5 - - - A5 - - - G5 - F5 -','E5 - - - - - - - - - - - - - - -']}
  };
  /* ruhiger, melodischer und atmosphärischer: langsamer, weicher Schlagzeug, mehr Hall und Flächenklang */
  const CALM={metal:'rock',rock:'pop'};
  for(const k in T){const tr=T[k];if(tr.once)continue;const I=tr.I||{};tr.bpm=Math.max(62,Math.round(tr.bpm*.78));tr.drums=CALM[tr.drums]||tr.drums;if(tr.arp==='stab')tr.arp='piano8';
    tr.I={...I,wet:Math.max(I.wet??.5,.74),padVol:(I.padVol||.02)*1.7,padCut:Math.max(I.padCut||1200,1300),bellVol:(I.bellVol||.018)*1.35,vol:(I.vol||.07)*.9,vib:1}}
  for(const k in T){const tr=T[k];tr.bars=tr.mel.map(b=>b.split(/\s+/));tr.chm=tr.ch.map(chord)}

  function scheduleStep(p,step,t){
    const tr=p.tr,st=60/tr.bpm/4,nb=tr.bars.length,bar=Math.floor(step/16)%nb,s=step%16,c=tr.chm[bar],o=p.out;
    const tok=tr.bars[bar];
    if(tok[s]&&/^[A-G]/.test(tok[s])){let n=1;while(s+n<16&&tok[s+n]==='-')n++;lead(o,mf(midi(tok[s])),t,n*st*.95,tr.I)}
    if(s===0)pad(o,c.map(x=>mf(x+12)),t,st*16,tr.I);
    BS[tr.bass](o,s,t,c,st,tr.I);AR[tr.arp](o,s,t,c,tr.I);DR[tr.drums](o,s,t,bar);
  }
  function play(name){
    if(!ac||!cfg.music){pending=name;return}
    if(cur&&cur.name===name)return;
    const now=ac.currentTime;
    if(cur){const old=cur;old.out.gain.cancelScheduledValues(now);old.out.gain.setValueAtTime(old.out.gain.value,now);old.out.gain.linearRampToValueAtTime(0,now+.9);old.dead=true;setTimeout(()=>{try{old.out.disconnect()}catch(e){}},1500)}
    pending=name;
    if(!T[name]){cur=null;return}
    const out=ac.createGain();out.gain.setValueAtTime(0,now);out.gain.linearRampToValueAtTime(1,now+.6);out.connect(musicBus);
    cur={name,tr:T[name],out,step:0,t:now+.08};
  }
  let pending='theme';
  const AHEAD=.9;
  function tick(){if(!cur||cur.dead||!ac||ac.state!=='running')return;const st=60/cur.tr.bpm/4,end=cur.tr.bars.length*16,now=ac.currentTime;
    if(cur.t<now-.02){const miss=Math.ceil((now+.05-cur.t)/st);cur.t+=miss*st;cur.step=cur.tr.once?cur.step+miss:(cur.step+miss)%end}
    while(cur.t<now+AHEAD){if(cur.tr.once&&cur.step>=end){cur=null;return}scheduleStep(cur,cur.step,cur.t);cur.step=cur.tr.once?cur.step+1:(cur.step+1)%end;cur.t+=st}}
  function unlock(){ctx();if(ac.state==='suspended')ac.resume();if(!timer)timer=setInterval(tick,90);if(!cur&&pending&&cfg.music)play(pending)}
  ['pointerdown','keydown'].forEach(ev=>window.addEventListener(ev,unlock,{passive:true}));
  document.addEventListener('visibilitychange',()=>{if(!ac)return;document.hidden?ac.suspend():ac.resume()});
  function set(k,v){cfg[k]=v;saveCfg();if(!ac)return;const now=ac.currentTime;
    musicBus.gain.setTargetAtTime(cfg.music?cfg.mv*1.1:0,now,.1);sfxBus.gain.setTargetAtTime(cfg.sfx?cfg.sv:0,now,.05);
    if(k==='music'&&v&&!cur&&pending){const p=pending;pending=null;play(p)}}
  return{ctx,play,set,cfg,sfx:()=>(ctx(),sfxBus),want:n=>{pending=n;if(ac&&cfg.music)play(n)}};
})();
