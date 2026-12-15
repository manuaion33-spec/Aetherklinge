/* Auto-Weiter (Patch 4.18): Oberflaeche. Haengt an modal() (game.js) und zeigt unter dem Ergebnisfenster
   eine kleine Zeile mit Umschalter und Abbrechen-Knopf. Die Zeit-/Ketten-Logik steckt in autonext.js. */
const AUN=(()=>{
  const sheet=()=>document.getElementById('sheet');
  /* Der Knopf „Weiter“ bleibt unveraendert (Breite/Lage), damit ein Fingerdruck nie unter dem Finger wegrutscht;
     Countdown und Abbrechen stehen in einer Zeile mit fester Hoehe und wechseln nur die Sichtbarkeit. */
  function show(on,left){const c=document.getElementById('anCnt'),x=document.querySelector('#sheet [data-an="x"]');
    if(c){c.textContent=on?`Weiter in ${left} …`:'';c.style.visibility=on?'visible':'hidden'}if(x)x.style.visibility=on?'visible':'hidden'}
  function rowHTML(on,paused){return `<div class="anrow" id="anRow"><label><input type="checkbox" data-an="tg" ${on?'checked':''}> Automatisch weiter nach ${AN.CFG.secs} s</label>`+
    `<span class="ancount" id="anCnt" style="visibility:hidden"></span><button class="btn alt" data-an="x" type="button" style="visibility:hidden">Abbrechen</button>`+
    (paused?`<small>Pause nach ${AN.CFG.maxChain} Kämpfen: Tippe auf Weiter.</small>`:'')+`</div>`}
  function start(acts){const sh=sheet(),k=AN.pick(acts);if(!sh||!k||!sh.querySelector(`[data-a="${k}"]`))return;
    AN.arm(save.opt,acts,{
      tick:n=>show(true,n),
      fire:key=>{show(false);const b=sheet()&&sheet().querySelector(`[data-a="${key}"]`);if(b&&!document.getElementById('modal').hidden)b.click()},
      stop:()=>show(false)})}
  /* wird von modal() nach dem Zeichnen gerufen */
  function hook(acts){AN.stop('modal');const sh=sheet(),k=AN.pick(acts);if(!sh||!k)return;const ac=sh.querySelector('.acts');if(!ac)return;
    ac.insertAdjacentHTML('afterend',rowHTML(AN.enabled(save.opt),!AN.chainOk(AN.chain())));start(acts)}
  function init(){const sh=sheet();if(!sh)return;
    sh.addEventListener('click',e=>{const t=e.target.closest('[data-an]');
      if(t){if(t.dataset.an==='x'){AN.stop('user');return}
        if(t.dataset.an==='tg'){save.opt.an=t.checked?1:0;store();if(t.checked)start(mAct);else AN.stop('off')}return}
      if(e.isTrusted&&e.target.closest('[data-a]')){AN.manual();AN.stop('click')}});
    /* jede andere Beruehrung im Fenster (Lesen, Scrollen) bricht den Countdown ab; die Zeile selbst ausgenommen */
    sh.addEventListener('pointerdown',e=>{if(AN.active()&&!e.target.closest('[data-an],[data-a="next"]'))AN.stop('touch')});
    document.addEventListener('keydown',e=>{if(AN.active()&&e.key!=='Tab')AN.stop('key')});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)AN.stop('hidden')})}
  if(typeof document!=='undefined')init();
  return Object.freeze({hook,start,init});
})();
