/* Auto-Weiter (Patch 4.18): reine Logik, kein DOM, kein Spielstand-Zugriff.
   Zustand und Zeitgeber fuer "nach 3 Sekunden automatisch weiter" nach einem Sieg.
   Die Oberflaeche (autonextui.js) liefert nur Rueckrufe; der Zeitgeber ist EIN Intervall (250 ms),
   rechnet aus der Uhrzeit (nicht aus Zaehlern) und laeuft nur, solange ein Ergebnisfenster offen ist. */
const AN=(()=>{
  const CFG=Object.freeze({secs:3,maxChain:25,tickMs:250,keys:Object.freeze(['next'])});
  let timer=0,t0=0,key=null,cb=null,chain=0;
  const st={setI:(typeof setInterval==='function'?setInterval.bind(globalThis):null),clrI:(typeof clearInterval==='function'?clearInterval.bind(globalThis):null),now:()=>Date.now()};
  const enabled=opt=>!!(opt&&opt.an===1);
  const pick=acts=>{if(!acts)return null;for(const k of CFG.keys)if(typeof acts[k]==='function')return k;return null};
  const secsLeft=(a,b)=>{const r=CFG.secs*1000-(b-a);return r<=0?0:Math.ceil(r/1000)};
  const due=(a,b)=>b-a>=CFG.secs*1000;
  const chainOk=n=>n<CFG.maxChain;
  function stop(why){const c=cb,was=timer!==0;if(timer&&st.clrI)st.clrI(timer);timer=0;key=null;cb=null;if(c&&was&&c.stop)c.stop(why||'cancel')}
  function tickAt(now){if(!timer||!cb)return;if(due(t0,now)){const k=key,c=cb;if(st.clrI)st.clrI(timer);timer=0;key=null;cb=null;chain++;if(c.fire)c.fire(k);return}if(cb.tick)cb.tick(secsLeft(t0,now))}
  /* arm: startet den Countdown, wenn eingeschaltet, eine Vorwaerts-Aktion existiert und die Kette nicht zu lang ist */
  function arm(opt,acts,callbacks){stop('rearm');const k=pick(acts);if(!k||!enabled(opt)||!chainOk(chain)||!st.setI)return null;
    key=k;cb=callbacks||{};t0=st.now();timer=st.setI(()=>tickAt(st.now()),CFG.tickMs);if(cb.tick)cb.tick(secsLeft(t0,t0));return k}
  const manual=()=>{chain=0};
  return Object.freeze({CFG,enabled,pick,secsLeft,due,chainOk,arm,stop,manual,tickAt,
    active:()=>timer!==0,chain:()=>chain,
    _t:st,_set:(a,b,c)=>{if(a)st.setI=a;if(b)st.clrI=b;if(c)st.now=c}});
})();
