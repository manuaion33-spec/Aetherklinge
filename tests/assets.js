/* Tests für die automatische Asset-Prüfung (Issue #17).
   Aufruf: node tests/assets.js [www-Ordner]
   Prüft das Prüftool tools/asset-check.py selbst (Selbsttest an Beispiel-Ordnern: doppelte Dateien, Namen, tote Verweise, Register-Maße,
   Transparenz, schwarzer Kasten, Atlas-Ränder, Größen-Grenzen, fremde/ungeklärte Dateien, Freigaben, Altlasten) und führt es auf dem echten
   Repository aus: keine neuen Fehler, Warnungen nur für Herkunft/Lizenz, Einbindung in Pipeline und Schnelltest, Spiel-Bündel frei von
   Prüf- und Referenzdateien. Braucht python3 mit Pillow und numpy. Das Tool arbeitet nur zur Bauzeit; im Spiel (www/) läuft nichts davon,
   darum gibt es hier keinen Bild-Schleifen- oder Zwischenspeicher-Teil. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const ROOT=path.resolve(__dirname,'..'),TOOL=path.join(ROOT,'tools','asset-check.py'),WWW=path.resolve(process.argv[2]||path.join(ROOT,'www'));
let n=0,bad=0;const ok=(c,m)=>{n++;if(!c){bad++;console.log('FEHLER:',m)}};
const rd=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const py=(args)=>cp.spawnSync('python3',['-I',TOOL,...args],{encoding:'utf8',maxBuffer:1<<28,cwd:ROOT});

/* 1) Selbsttest des Tools */
const st=py(['--selbsttest']);
ok(st.status===0,'Selbsttest des Prüftools besteht: '+(st.stdout||'').split('\n').slice(-3).join(' | ')+(st.stderr||'').slice(0,200));
const m=/Selbsttest: (\d+) Prüfungen, (\d+) Fehler/.exec(st.stdout||'');
ok(m&&+m[1]>=30&&+m[2]===0,'Selbsttest deckt mindestens 30 Fälle ab ('+(m?m[1]:'?')+')');

/* 2) Echter Lauf auf dem Repository (--root zeigt auf den Wurzelordner; www liegt immer dort) */
const run=py(['--json']);let R=null;try{R=JSON.parse(run.stdout)}catch(e){ok(false,'Ausgabe ist gültiges JSON: '+(run.stderr||run.stdout||'').slice(0,200))}
if(R){
  ok(run.status===0&&R.fehlgeschlagen===false,'Prüfung auf dem Repository besteht (keine neuen Fehler)');
  ok(R.neu.length===0,'keine neuen Fehler: '+R.neu.slice(0,3).map(f=>f.text).join(' | '));
  ok(R.warnung.every(f=>f.regel==='freigabe'),'Warnungen betreffen nur Herkunft/Lizenz');
  ok(R.altlast.every(f=>f.stufe==='fehler'),'Altlasten sind nur Fehler, keine Warnungen');
  const rules=new Set(R.altlast.map(f=>f.regel));
  ok(['dup','name'].every(r=>rules.has(r))||R.altlast.length===0,'bekannte Altlasten sind Doppelte und Namen');
  const hint=R.hinweis.filter(f=>f.regel==='baseline');
  ok(hint.length===0,'Baseline enthält keine erledigten Einträge (bitte entfernen): '+hint.slice(0,2).map(f=>f.id).join(', '));
}
const strikt=py(['--strikt','--json']);let S=null;try{S=JSON.parse(strikt.stdout)}catch(e){}
ok(S&&S.neu.length>=(R?R.altlast.length:0),'--strikt zählt Altlasten wieder als Fehler');

/* 3) Freigaben: Datei mit fremdem Namen darf nicht im Spiel-Bündel liegen */
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const inWww=walk(WWW).map(f=>path.basename(f).toLowerCase());
ok(!inWww.some(f=>/swordtember|hedgy/.test(f)),'Spiel-Bündel enthält keine Datei mit fremdem Referenznamen');
ok(!inWww.some(f=>/^freigaben\.json$|asset-baseline|asset-check/.test(f)),'Spiel-Bündel enthält keine Prüf- oder Freigabedateien');
ok(!walk(WWW).some(f=>/[\\/](raw_assets|assets)[\\/]/.test(f)),'Spiel-Bündel enthält keine Quellordner');
if(fs.existsSync(path.join(ROOT,'assets','FREIGABEN.json'))){
  const F=JSON.parse(rd('assets/FREIGABEN.json')).files||{};
  ok(Object.values(F).every(e=>e&&e.lizenz&&e.quelle&&e.freigabe),'jede Freigabe nennt Lizenz, Quelle und Datum');
}

/* 4) Quelltext des Tools: nur lesen, kein Netz, Grenzen an einer Stelle */
const T=rd('tools/asset-check.py');
ok(!/import\s+(urllib|requests|socket|http|ftplib|subprocess)/.test(T),'Tool nutzt kein Netzwerk und startet keine Programme');
ok(!/os\.(remove|unlink|rename)|shutil\.(move|copy|rmtree)/.test(T.replace(/def selbsttest[\s\S]*?\ndef main/,'')),'Tool löscht, verschiebt oder kopiert außerhalb des Selbsttests nichts');
ok(/'max_file_kb'/.test(T)&&/'max_total_kb'/.test(T)&&/'bg_size'/.test(T),'Grenzen stehen in der Konfiguration (CFG)');
ok(/baseline_schreiben|baseline-schreiben/.test(T),'Altlasten lassen sich bewusst festschreiben');

/* 5) Einbindung */
const wf=rd('.github/workflows/build-apk.yml');
ok(/asset-check\.py/.test(wf),'Workflow ruft die Asset-Prüfung auf');
ok(wf.indexOf('asset-check.py')<wf.indexOf('cap sync'),'Asset-Prüfung läuft vor dem Bauen der APK');
ok(/pillow/.test(wf)&&/numpy/.test(wf),'Workflow installiert Pillow und numpy für die Prüfung');
ok(/\bassets\b/.test(rd('tests/schnell.sh')),'Schnelltest führt tests/assets.js aus');
ok(/## 35\./.test(rd('CLAUDE.md')),'CLAUDE.md beschreibt die Asset-Prüfung (§35)');
ok(fs.existsSync(path.join(ROOT,'tools','asset-baseline.json')),'Altlasten-Datei vorhanden');

console.log(`${n} Prüfungen, ${bad} Fehler (ohne Browser)`);process.exit(bad?1:0);
