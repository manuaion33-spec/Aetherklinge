/* Paketierungsprüfung für den Freunde-Build, Block 6 (§125): Icon, Splash, Android-Paket, Workflow.
   Einzige freigegebene Änderung in android/: dunkler Hintergrund des Android-12-Startbilds (styles.xml, zwei Zeilen).
   Version bleibt 95 / 3.8.1, Icon und Splash-Bilder bleiben unverändert.
   Aufruf: node tests/freunde-apk.js <www-Ordner>  (ohne Browser; Bildprüfung mit python3 + Pillow, sonst übersprungen) */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const dir=path.resolve(process.argv[2]||'www'),root=path.resolve(dir,'..'),A=path.join(root,'android','app');
const RES=path.join(A,'src','main','res'),rd=f=>fs.readFileSync(f,'utf8');
const BASE='1d4d554';   /* letzter Stand vor Block 6 (Endgame XXL, §124) */
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const git=c=>{try{return cp.execSync('git '+c,{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(e){return null}};
const OWN=((git('log --diff-filter=A --format=%H -- tests/freunde-apk.js')||'').trim().split('\n').pop()||'').trim(),END=OWN?' '+OWN:'';
const pngWH=f=>{const b=fs.readFileSync(f);return b.toString('latin1',12,16)==='IHDR'?[b.readUInt32BE(16),b.readUInt32BE(20)]:null};
const DENS={mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4};

console.log('1) Paket und Version');
const G=rd(path.join(A,'build.gradle')),CAP=JSON.parse(rd(path.join(root,'capacitor.config.json'))),STR=rd(path.join(RES,'values','strings.xml')),MAN=rd(path.join(A,'src','main','AndroidManifest.xml'));
ok(/versionCode\s+95\b/.test(G)&&/versionName\s+"3\.8\.1"/.test(G),'versionCode 95 / versionName 3.8.1');
ok(/applicationId "com\.aetherklingen\.game"/.test(G)&&CAP.appId==='com.aetherklingen.game'&&/<string name="package_name">com\.aetherklingen\.game</.test(STR),'eine Paket-ID: build.gradle, capacitor.config.json, strings.xml');
ok(CAP.appName==='Aetherklingen'&&/<string name="app_name">Aetherklingen</.test(STR)&&CAP.webDir==='www','App-Name und Web-Ordner');
ok(/debug\s*\{\s*signingConfig signingConfigs\.fixed/.test(G)&&/storeFile file\('aetherklingen\.keystore'\)/.test(G)&&fs.existsSync(path.join(A,'aetherklingen.keystore')),'fester Schlüssel: Updates lassen sich drüber installieren, der Spielstand bleibt');
ok(/android:icon="@mipmap\/ic_launcher"/.test(MAN)&&/android:theme="@style\/AppTheme\.NoActionBarLaunch"/.test(MAN),'Manifest: Icon und Start-Theme');

console.log('2) Startbild (Splash)');
{const S=rd(path.join(RES,'values','styles.xml')),bg=(CAP.android||{}).backgroundColor,css=rd(path.join(dir,'style.css'));
  const L=(S.match(/<style name="AppTheme\.NoActionBarLaunch"[\s\S]*?<\/style>/)||[''])[0];
  ok(/parent="Theme\.SplashScreen"/.test(L)&&/android:background">@drawable\/splash</.test(L),'Start-Theme über Theme.SplashScreen, Bild für Android bis 11 unverändert');
  const m=L.match(/<item name="windowSplashScreenBackground">(#[0-9a-fA-F]{6})<\/item>/);
  ok(m&&bg&&m[1].toLowerCase()===bg.toLowerCase(),'Android 12+: Startbild-Hintergrund '+(m&&m[1])+' = capacitor backgroundColor '+bg);
  ok(m&&new RegExp('--bg:'+m[1],'i').test(css),'gleiche Farbe wie der Spielhintergrund (--bg in style.css): kein heller Blitz beim Start');
  ok(/<item name="postSplashScreenTheme">@style\/AppTheme\.NoActionBar<\/item>/.test(L)&&/<style name="AppTheme\.NoActionBar"/.test(S),'Theme nach dem Startbild verweist auf das vorhandene Spiel-Theme');
  ok(!/windowSplashScreenAnimatedIcon|windowSplashScreenIconBackgroundColor/.test(S),'kein eigenes Startbild-Icon: Android 12+ zeigt das App-Icon');
  const SPL={mdpi:[320,480],hdpi:[480,800],xhdpi:[720,1280],xxhdpi:[960,1600],xxxhdpi:[1280,1920]};   /* Hochformat; Querformat gedreht */
  for(const o of ['port','land'])for(const d in SPL){const f=path.join(RES,'drawable-'+o+'-'+d,'splash.png'),wh=fs.existsSync(f)&&pngWH(f),e=o==='port'?SPL[d]:[SPL[d][1],SPL[d][0]];
    ok(wh&&wh[0]===e[0]&&wh[1]===e[1],'Splash '+o+'-'+d+' '+(wh?wh.join('×'):'fehlt')+' (erwartet '+e.join('×')+')')}
  ok(fs.existsSync(path.join(RES,'drawable','splash.png')),'Splash ohne Dichte vorhanden')}

console.log('3) App-Icon');
{const AI=rd(path.join(RES,'mipmap-anydpi-v26','ic_launcher.xml')),AR=rd(path.join(RES,'mipmap-anydpi-v26','ic_launcher_round.xml')),C=rd(path.join(RES,'values','ic_launcher_background.xml'));
  for(const x of [AI,AR])ok(/<background android:drawable="@color\/ic_launcher_background"\/>/.test(x)&&/<foreground android:drawable="@mipmap\/ic_launcher_foreground"\/>/.test(x),'adaptives Icon: Farbe + Vordergrund');
  ok(/<color name="ic_launcher_background">#[0-9A-Fa-f]{6}<\/color>/.test(C),'Icon-Hintergrundfarbe als #rrggbb');
  for(const d in DENS){const s=DENS[d];for(const [k,e] of [['ic_launcher',48*s],['ic_launcher_round',48*s],['ic_launcher_foreground',108*s]]){const f=path.join(RES,'mipmap-'+d,k+'.png'),wh=fs.existsSync(f)&&pngWH(f);
    ok(wh&&wh[0]===e&&wh[1]===e,k+' '+d+' '+(wh?wh.join('×'):'fehlt')+' (erwartet '+e+')')}}
  /* Bildprüfung: Vordergrund im sicheren Kreis (66 von 108 dp), Icons deckend mit Inhalt, Splash ohne Löcher */
  const py=`import sys,json,math
from PIL import Image
res=sys.argv[1];out={}
for d in ['mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi']:
  f=Image.open(res+'/mipmap-'+d+'/ic_launcher_foreground.png').convert('RGBA');S=f.size[0];c=(S-1)/2;r=0
  a=f.getchannel('A').load()
  for y in range(S):
    for x in range(S):
      if a[x,y]>24:r=max(r,math.hypot(x-c,y-c))
  i=Image.open(res+'/mipmap-'+d+'/ic_launcher.png').convert('RGBA');ia=i.getchannel('A')
  out[d]={'r':r/S*108,'ic':sum(1 for v in ia.getdata() if v>200)/(i.size[0]*i.size[1]),'cols':len(set(i.convert('RGB').getdata()))}
s=Image.open(res+'/drawable-port-xxxhdpi/splash.png').convert('RGBA');out['splash']={'min':min(s.getchannel('A').getdata()),'cols':len(set(s.resize((160,240)).convert('RGB').getdata()))}
print(json.dumps(out))`;
  let J=null;try{J=JSON.parse(cp.execFileSync('python3',['-c',py,RES],{encoding:'utf8',stdio:['ignore','pipe','ignore']}))}catch(e){console.log('   (python3/Pillow nicht verfügbar, Bildprüfung übersprungen)')}
  if(J){for(const d in DENS){ok(J[d].r<=33.5,'Icon-Vordergrund '+d+' im sicheren Kreis (Radius '+J[d].r.toFixed(1)+' von 33 dp)');ok(J[d].ic>.6&&J[d].cols>20,'Icon '+d+' deckend und mit Inhalt')}
    ok(J.splash.min===255&&J.splash.cols>20,'Splash deckend, kein Platzhalter')}}

console.log('4) Workflow');
{const W=rd(path.join(root,'.github','workflows','build-apk.yml'));
  ok(/branches: \[main, 'patch\/\*\*'\]/.test(W),'Freunde-Build nur auf main (Branches als Vorabversion)');
  ok(/python3 tools\/asset-check\.py/.test(W)&&W.indexOf('asset-check')<W.indexOf('assembleDebug'),'Asset-Prüfung vor dem Bau');
  ok(/npx cap sync android/.test(W)&&/\.\/gradlew assembleDebug/.test(W)&&/Aetherklingen\.apk/.test(W),'cap sync, assembleDebug, Datei Aetherklingen.apk');
  ok(/prerelease: \$\{\{ github\.ref_name != 'main' \}\}/.test(W)&&/make_latest: \$\{\{ github\.ref_name == 'main' \}\}/.test(W),'nur main wird „neueste Version“ für die Freunde');
  const I=rd(path.join(dir,'index.html'));ok(/<script src="data\.js"><\/script>/.test(I),'Einstieg für die Build-Nummer (build.js vor data.js) vorhanden')}

console.log('5) Leitplanken gegen '+BASE);
{const d=git('diff --name-only '+BASE+END+' -- android www/guard.js tests/sim-unabhaengig.js www/roster.js www/img www/audio');
  if(d===null)console.log('   (git nicht verfügbar)');else{const ch=d.trim().split('\n').filter(Boolean);
    ok(ch.length===1&&ch[0]==='android/app/src/main/res/values/styles.xml','in android/ nur styles.xml geändert, sonst nichts '+JSON.stringify(ch));
    const old=git('show '+BASE+':android/app/src/main/res/values/styles.xml'),now=rd(path.join(RES,'values','styles.xml'));
    const rest=now.split('\n').filter(l=>!/windowSplashScreenBackground|postSplashScreenTheme/.test(l)).join('\n');ok(old!==null&&rest===old,'styles.xml: genau die zwei freigegebenen Zeilen dazu, sonst gleich');
    const diff=(git('diff '+BASE+END+' -- android')||'').split('\n').filter(l=>/^[-+][^-+]/.test(l));ok(diff.length===2&&diff.every(l=>l[0]==='+'),'zwei Zeilen hinzugefügt, keine entfernt')}}
{const {loadGame}=require('./lib/helfer');const {HEROES}=loadGame(dir,['data.js','abilities.js','rates.js','sonder.js','modes.js','roster.js'],['HEROES']);const J=HEROES.find(h=>h.id===46);ok(J&&J.name==='Jin'&&J.cat==='turm','Nachtklinge Jin (id 46) unverändert Turm-Held')}
{const mb=(git('merge-base HEAD origin/main')||'').trim(),om=(git('rev-parse origin/main')||'').trim();
  if(!mb||!om)console.log('   (origin/main nicht bekannt, Rebase-Stand nicht geprüft)');else ok(mb===om,'Rebase-Stand: origin/main ist im Branch enthalten (kein Nachziehen nötig)')}

console.log(n+' Prüfungen, '+bad+' Fehler (ohne Browser)');process.exit(bad?1:0);
