/* Klangbibliothek: erweitert SFX um Menü-, Kampf- und Belohnungsklänge.
   Platzhalter: alles wird live aus Tönen und gefiltertem Rauschen erzeugt. Eine Datei im Slot (AUD.SFX[name].src, audioslots.js) ersetzt einen Klang.
   Jeder Klang läuft über Music.fire (CLAUDE.md §105): aus/stumm, Mindestabstand, Kanal-Grenzen (ui, hit, skill, boss, fx), Musik kurz absenken. */
let NZB=null;
function noise(d,v,type,f0,f1,delay,q,atk){if(!Music.ok()||!Music.voice(d+(delay||0)))return;try{const a=Music.ctx(),t=a.currentTime+(delay||0);
  if(!NZB){NZB=a.createBuffer(1,a.sampleRate,a.sampleRate);const b=NZB.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
  const lean=Music.lean(),s=a.createBufferSource();s.buffer=NZB;s.loop=true;if(lean)v*=.45;   /* Sparsam: Rauschen ohne Filter, leiser */
  const g=a.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(atk||Math.min(.06,d*.3)));g.gain.exponentialRampToValueAtTime(.0001,t+d);
  if(lean)s.connect(g);else{const fl=a.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.setValueAtTime(f0,t);if(f1)fl.frequency.exponentialRampToValueAtTime(f1,t+d);fl.Q.value=q||1;s.connect(fl).connect(g)}
  g.connect(Music.sfx());s.start(t);s.stop(t+d+.05)}catch(e){}}
(()=>{
  const R=Math.random;let lastUI=0,lastHit=0;const now=()=>performance.now();
  const seq=(fs,d,type,v,gap,f2)=>fs.forEach((f,i)=>tone(f,d,type,v,f2?f*f2:0,i*gap));
  const old=SFX.tap;
  Object.assign(SFX,{
    ui(){lastUI=now();tone(520,.05,'square',.022,780);tone(1040,.04,'sine',.018,0,.03)},
    tap(){if(now()-lastUI<140)return;tone(700,.05,'sine',.03)},
    back(){lastUI=now();tone(520,.06,'square',.02,330)},
    page(){noise(.22,.045,'bandpass',500,2200,0,.9)},
    open(){tone(420,.14,'sine',.03,840);noise(.14,.03,'highpass',2500,5000)},
    close(){tone(600,.1,'sine',.025,300)},
    deny(){tone(200,.12,'square',.04,150);tone(160,.14,'square',.04,120,.1)},
    gem(){seq([1318,1760,2093],.18,'sine',.035,.05)},
    claim(){seq([523,659,784,1046],.16,'triangle',.04,.06)},
    levelUp(){seq([392,523,659,784,1046],.22,'triangle',.05,.07);noise(.5,.04,'highpass',3000,7000,.2)},
    equip(){noise(.08,.06,'bandpass',2200,900);tone(300,.08,'square',.03,200)},
    swap(){tone(400,.06,'triangle',.035,600)},
    go(){tone(196,.5,'sawtooth',.045,294);tone(392,.5,'square',.03,0,.12);noise(.4,.05,'bandpass',600,1800,.05,.8)},
    wave(){tone(330,.2,'triangle',.04,660);tone(495,.25,'triangle',.04,990,.1)},
    boss(){tone(65,1.2,'sawtooth',.08,45);noise(1,.1,'lowpass',500,120);tone(98,1,'square',.035,70,.2)},
    die(){noise(.35,.1,'lowpass',2200,200);tone(300,.3,'sawtooth',.04,60)},
    down(){tone(260,.5,'triangle',.05,90);noise(.3,.05,'lowpass',900,150)},
    guard(){tone(900,.08,'square',.035,300);noise(.12,.05,'bandpass',1800,3000)},
    shield(){seq([880,1318,1760],.3,'sine',.03,.04)},
    buff(){tone(440,.25,'triangle',.04,880);tone(660,.25,'triangle',.035,1320,.08)},
    alarm(){for(let i=0;i<3;i++)tone(i%2?740:880,.14,'square',.04,0,i*.16)},
    rage(){tone(80,.8,'sawtooth',.08,40);noise(.7,.09,'lowpass',900,150);tone(180,.6,'square',.04,90,.1)},
    chain(n){seq([523,659,784,1046,1318].slice(0,Math.min(5,1+Math.floor((n||1)/2))),.1,'triangle',.04,.04)},
    status(k){if(k==='brand'){noise(.4,.08,'highpass',1500,4000);tone(220,.3,'sawtooth',.03,330)}
      else if(k==='gift'){tone(300,.4,'sine',.05,120);tone(220,.4,'sine',.04,90,.08);noise(.25,.04,'bandpass',700,300)}
      else if(k==='lahm'){tone(1500,.05,'square',.035,300);tone(1100,.05,'square',.03,200,.05);noise(.15,.07,'highpass',3500,7000)}
      else if(k==='fluch'){tone(150,.6,'sine',.06,70);tone(155,.6,'sine',.05,72,.02)}
      else if(k==='stun'){tone(1200,.12,'triangle',.04,400);tone(800,.12,'triangle',.04,300,.1)}
      else if(k==='brk'){noise(.12,.1,'bandpass',1200,400);tone(260,.12,'square',.04,90)}
      else tone(500,.1,'triangle',.03,700)},
    /* Kampf-Rückmeldung (Issue #10): Ausweichen = Luftzug, Konter = scharfer Gegenschlag */
    dodge(){noise(.16,.05,'highpass',2500,7000,0,.8);tone(700,.12,'sine',.025,1500)},
    counter(){tone(330,.12,'square',.05,660);noise(.12,.06,'bandpass',2800,900);tone(990,.1,'triangle',.03,500,.05)},
    /* waffenabhängige Treffer */
    hitW(w,crit){const t=now();if(t-lastHit<35)return;lastHit=t;const v=crit?1.5:1;
      if(w==='schwert'||w==='grossschwert'||w==='katana'||w==='sense'||w==='dolche'){noise(.14,.07*v,'bandpass',w==='dolche'?4200:2600,900,0,1.2);tone(w==='grossschwert'?150:200,.1,'square',.035*v,80)}
      else if(w==='axt'||w==='hammer'||w==='anker'){tone(110,.2,'sine',.14*v,45);noise(.16,.08*v,'lowpass',1600,200)}
      else if(w==='speer'){noise(.1,.06*v,'highpass',2500,6000);tone(240,.1,'triangle',.05*v,100)}
      else if(w==='bogen'||w==='armbrust'){tone(900,.06,'triangle',.04*v,300);noise(.08,.05*v,'bandpass',2000,800)}
      else if(w==='schild'||w==='schirm'){tone(160,.18,'square',.07*v,70);noise(.1,.06*v,'bandpass',900,500)}
      else if(w==='buch'||w==='stab'){tone(700,.2,'sine',.04*v,1400);tone(1050,.18,'triangle',.03*v,500,.04);noise(.12,.03*v,'highpass',3500,6000)}
      else if(w==='kette'){tone(900,.12,'sawtooth',.03*v,300);noise(.12,.07*v,'bandpass',3200,1200);tone(200,.14,'triangle',.07*v,70,.05)}
      else if(w==='chakram'){tone(1400,.16,'sine',.045*v,2400);tone(1800,.12,'triangle',.03*v,900,.03);noise(.09,.06*v,'highpass',4500,8000)}
      else if(w==='peitsche'){noise(.05,.16*v,'highpass',3500,9000,.04,1,.002);tone(500,.1,'sawtooth',.04*v,120)}
      else if(w==='faecher'){noise(.2,.07*v,'bandpass',1500,3500,0,1.5);tone(600,.15,'sine',.03*v,1100)}
      else if(w==='klauen'||w==='zwillinge'){noise(.1,.07*v,'bandpass',w==='klauen'?3800:3000,1200,0,1.2);tone(w==='klauen'?260:320,.07,'sawtooth',.03*v,120)}
      else if(w==='glocke'){tone(660,.5,'sine',.07*v,640);tone(1320,.4,'triangle',.035*v,1300,.02);tone(1980,.3,'sine',.02*v,1960,.05);noise(.04,.05*v,'highpass',4000,9000)}
      else if(w==='orgel'){tone(330,.28,'square',.025*v,330);tone(495,.26,'square',.02*v,495,.03);tone(660,.24,'triangle',.025*v,660,.06)}
      else if(w==='angel'){noise(.06,.1*v,'highpass',3000,8000,.02,1,.002);tone(700,.14,'sine',.04*v,240);tone(1100,.08,'triangle',.025*v,400,.05)}
      else if(w==='schluessel'){tone(1250,.12,'triangle',.05*v,800);tone(180,.1,'square',.045*v,70,.03);noise(.06,.06*v,'bandpass',3000,1200)}
      else if(w==='harfe'||w==='laterne'){tone(880,.3,'sine',.04*v,880);tone(1320,.26,'triangle',.03*v,1320,.04);tone(1760,.2,'sine',.02*v,1760,.08)}
      else if(w==='buechse'){noise(.07,.12*v,'lowpass',2600,300,0,1);tone(200,.12,'square',.06*v,60);tone(1500,.05,'triangle',.03*v,500)}
      else if(w==='glefe'){noise(.14,.07*v,'bandpass',2000,700,0,1.2);tone(170,.1,'triangle',.04*v,80)}
      else{tone(180,.12,'square',.05*v,70)}
      if(crit){tone(520,.1,'square',.05,200);tone(260,.2,'sawtooth',.04,60,.05)}},
    /* Blitzeinschlag: Knistern vorweg, scharfer Knall, Tiefenschlag und rollender Donner */
    bolt(){const R2=Math.random;for(let i=0;i<5;i++)noise(.02,.07,'highpass',4000+R2()*3000,0,i*.03,1,.002);
      noise(.07,.3,'highpass',3500,9000,.14,1,.002);noise(.35,.26,'bandpass',3000,500,.14,.7,.003);tone(90,.35,'sine',.2,35,.15);noise(.9,.12,'lowpass',1400,120,.16,.7,.01)},
    /* Meteoreinschlag: Heulen im Fall, dann dumpfer Knall, Tiefenschlag und Grollen */
    meteor(){noise(.38,.14,'bandpass',2600,500,0,.9,.02);noise(.5,.3,'lowpass',900,60,.36,.8,.003);tone(70,.6,'sine',.3,28,.36);tone(140,.25,'sawtooth',.06,50,.37);noise(.9,.14,'lowpass',500,50,.5,.7,.05)},
    thunder(n){const big=n>=2?1.35:1,R2=Math.random;
      for(let i=0;i<6;i++)noise(.02,.08,'highpass',4000+R2()*3500,0,i*.028,1,.002);
      noise(.09,.42*big,'highpass',3000,10000,.17,1,.002);noise(.45,.34*big,'bandpass',3500,400,.17,.7,.003);
      tone(80,.7,'sine',.34*big,26,.18);tone(48,.9,'sine',.22*big,24,.2);
      noise(2.4,.22*big,'lowpass',1100,70,.2,.7,.02);noise(1.8,.16*big,'lowpass',700,60,.75,.7,.05);noise(1.4,.11*big,'lowpass',450,50,1.25,.7,.08);
      if(big>1){noise(.12,.2,'highpass',2500,8000,.55,1,.002);tone(60,.8,'sine',.16,25,.6)}},
    summonCharge(){tone(120,1.4,'sawtooth',.05,520);tone(240,1.4,'sine',.04,1040);noise(1.4,.06,'bandpass',300,3500,0,.7)},
    summonPop(r){const n=Math.max(1,Math.min(5,r|0));seq([523,659,784,1046,1318,1568].slice(0,n+1),.35,'triangle',.05,.09);if(n>=4){noise(.8,.06,'highpass',2500,8000,.1);tone(80,.6,'sine',.12,40)}},
    evo(){tone(220,1,'sawtooth',.05,880);seq([523,659,784,1046,1568],.4,'triangle',.05,.12);noise(1,.05,'highpass',2000,8000,.3)},
    fuse(){tone(300,.9,'square',.035,900);seq([392,523,784],.3,'triangle',.05,.2);noise(.6,.05,'bandpass',800,4000,0,.8)},
    /* Akzente für stärkere Fähigkeiten und Boss-Aktionen (§105): Meisterkunst heller und breiter als Kunst, Boss tief und metallisch */
    master(){tone(330,.55,'sawtooth',.045,1320);tone(660,.45,'triangle',.04,1980,.08);seq([784,988,1318,1568],.22,'triangle',.035,.06);noise(.5,.04,'highpass',3000,8000,.15)},
    bossSkill(){tone(73,.75,'sawtooth',.075,46);tone(110,.6,'square',.035,82,.04);noise(.6,.09,'lowpass',700,110,.02,.8);tone(1400,.16,'triangle',.025,700,.06)},
    bossPhase(pi){const n=Math.max(1,Math.min(3,(pi|0)+1));tone(55,1.1,'sawtooth',.085,30);noise(1,.12,'lowpass',600,70,0,.8);
      for(let i=0;i<n;i++)tone(220+i*55,.32,'square',.03,440+i*110,.25+i*.18)}
  });
  /* Kanäle und Begrenzung (§105): jeder Klang (auch später ergänzte) läuft über Music.fire; tone()/noise() gehen bis Music.done in seinen Kanal */
  for(const k of Object.keys(SFX)){const f=SFX[k];if(typeof f!=='function'||f.__aud)continue;
    const w=function(a,b){const t=Music.fire(k);if(!t)return;try{return f.call(this,a,b)}finally{Music.done(t)}};w.__aud=1;SFX[k]=w}
  /* globale Menü-Klänge */
  document.addEventListener('click',e=>{const t=e.target;if(!t||!t.closest)return;const b=t.closest('button,.btn,[data-a],.nav button,.hbtn,.bt');if(!b)return;
    if(typeof view!=='undefined'&&view==='vBattle'&&!b.closest('#modal')&&!b.closest('.nav'))return;
    const a=(b.dataset&&b.dataset.a)||'';if(/^(x|close|back|no|cancel)$/.test(a)||b.id==='dClose'||b.classList.contains('back'))SFX.back();else SFX.ui()},true);
  try{const m=document.getElementById('modal');let prev=m.hidden;new MutationObserver(()=>{if(m.hidden!==prev){prev=m.hidden;if(m.hidden)SFX.close();else SFX.open()}}).observe(m,{attributes:true,attributeFilter:['hidden']})}catch(e){}
  /* Ansichtswechsel, Banner und Status ohne Änderung der Spiellogik */
  try{const _show=show;show=function(v){if(v!==view&&v!=='vBattle')SFX.page();return _show.apply(this,arguments)}}catch(e){}
  try{const _banner=banner;banner=function(t,c){try{const s=String(t||'');if(/Verheerung|Endschlag/.test(s))SFX.alarm();else if(/erz.rnt|w.tend|Wut/.test(s))SFX.rage();else if(/Bosswelle|Bosskampf/.test(s))SFX.boss();else if(/^Welle/.test(s))SFX.wave()}catch(e){}return _banner.apply(this,arguments)}}catch(e){}
  try{const _add=addSt;addSt=function(x,k,n){const had=x&&x.st&&x.st[k]>0;const r=_add.apply(this,arguments);try{if(x&&x.st&&x.st[k]>0&&!had)SFX.status(k)}catch(e){}return r}}catch(e){}
})();
