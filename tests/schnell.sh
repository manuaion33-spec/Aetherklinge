#!/bin/sh
# Schneller Testlauf (etwa 1–3 Minuten statt 40).
# Aufruf: sh tests/schnell.sh <www-Ordner> [Port]
#  ohne Port: nur die Tests ohne Browser (Regeln, Daten, Quelltext), wenige Sekunden.
#  mit Port (Server auf <www>): zusätzlich kurze Browser-Proben (Arena, Fusion, ein Simulationsvergleich).
# Der volle Lauf (alle Browser-Tests, Stresstest) bleibt Pflicht vor einer Übernahme in main.
W=${1:-www}; P=$2; cd "$(dirname "$0")/.." || exit 1
[ -z "$NODE_PATH" ] && export NODE_PATH=$(npm root -g)
bad=0
run(){ n=$1; shift; out=$(timeout 300 "$@" 2>&1); rc=$?; last=$(echo "$out" | tail -1 | cut -c1-90)
  if [ $rc -ne 0 ]; then bad=$((bad+1)); echo "✗ $n: $last"; echo "$out" | grep -i "fehler" | head -5; else echo "✓ $n: $last"; fi; }
for t in assets faehigkeiten raten stufen sonder layout anfuehrer skalierung modi effekte turm sprite-bosse dorf turm-bosse aufstieg auren stil vielfalt fluegel-ruestung roster roster-klasse packs nachtklinge loginbrett helden-sprites tor skillbanner skillimg alchemist fluchweber hexenmeister berserker statusview mischteam beschwoerung-batch beschwoerung-karte anfuehrer-reset waffenfx blitzruf blitz frame-loop menue-reaktion heldenschaerfe bossleiste meteorruf atkfx anim seed-helfer elementrad pool-verteilung anfuehrer-marker aura-anker kampffeedback sammlungslimit turmmap eventmap jagdmap arenamap autoweiter vortexmap dungeonmap trialmap wbossmap abenteuernav menuefest seelenpfad relikte loadouts kopfleiste heldenseite stufen20 ausruestung slotkarten aetherstrom tso bossskill turm-weiter dorfkomfort zerlegen zerlegen apex stufenaura stufenglanz abyss aether story-stufen torriss turm-material beute schwierigkeit homehd uipaket-a uipaket-b uipaket-b34 uipaket-c uipaket-d audio; do
  [ -f tests/$t.js ] && run $t node tests/$t.js "$W"; done
if [ -n "$P" ]; then
  run arena node tests/arena.js "$P"
  run fusion node tests/fusion.js "$P"
  run roster-kampf node tests/roster.js "$W" "$P"
  run tor-browser node tests/tor.js "$W" "$P"
  run roster-klasse-browser node tests/roster-klasse.js "$W" "$P"
  run packs-browser node tests/packs.js "$W" "$P"
  run nachtklinge-browser node tests/nachtklinge.js "$W" "$P"
  run loginbrett-browser node tests/loginbrett.js "$W" "$P"
  run blitzruf-browser node tests/blitzruf.js "$W" "$P"
  run meteorruf-browser node tests/meteorruf.js "$W" "$P"
  run atkfx-browser node tests/atkfx.js "$W" "$P"
  run anim-browser node tests/anim.js "$W" "$P"
  run frame-loop-browser node tests/frame-loop.js "$W" "$P"
  run menue-reaktion-browser node tests/menue-reaktion.js "$W" "$P"
  run heldenschaerfe-browser node tests/heldenschaerfe.js "$W" "$P"
  run aura-anker-browser node tests/aura-anker.js "$W" "$P"
  run bossleiste-browser node tests/bossleiste.js "$W" "$P"
  run skillbanner-browser node tests/skillbanner.js "$W" "$P"
  run skillimg-browser node tests/skillimg.js "$W" "$P"
  run alchemist-browser node tests/alchemist.js "$W" "$P"
  run fluchweber-browser node tests/fluchweber.js "$W" "$P"
  run hexenmeister-browser node tests/hexenmeister.js "$W" "$P"
  run berserker-browser node tests/berserker.js "$W" "$P"
  run statusview-browser node tests/statusview.js "$W" "$P"
  run kampffeedback-browser node tests/kampffeedback.js "$W" "$P"
  run sammlungslimit-browser node tests/sammlungslimit.js "$W" "$P"
  run anfuehrer-reset-browser node tests/anfuehrer-reset.js "$W" "$P"
  run anfuehrer-marker-browser node tests/anfuehrer-marker.js "$W" "$P"
  run turmmap-browser node tests/turmmap.js "$W" "$P"
  run eventmap-browser node tests/eventmap.js "$W" "$P"
  run jagdmap-browser node tests/jagdmap.js "$W" "$P"
  run arenamap-browser node tests/arenamap.js "$W" "$P"
  run autoweiter-browser node tests/autoweiter.js "$W" "$P"
  run vortexmap-browser node tests/vortexmap.js "$W" "$P"
  run dungeonmap-browser node tests/dungeonmap.js "$W" "$P"
  run trialmap-browser node tests/trialmap.js "$W" "$P"
  run wbossmap-browser node tests/wbossmap.js "$W" "$P"
  run abenteuernav-browser node tests/abenteuernav.js "$W" "$P"
  run menuefest-browser node tests/menuefest.js "$W" "$P"
  run seelenpfad-browser node tests/seelenpfad.js "$W" "$P"
  run relikte-browser node tests/relikte.js "$W" "$P"
  run loadouts-browser node tests/loadouts.js "$W" "$P"
  run kopfleiste-browser node tests/kopfleiste.js "$W" "$P"
  run heldenseite-browser node tests/heldenseite.js "$W" "$P"
  run stufen20-browser node tests/stufen20.js "$W" "$P"
  run ausruestung-browser node tests/ausruestung.js "$W" "$P"
  run slotkarten-browser node tests/slotkarten.js "$W" "$P"
  run aetherstrom-browser node tests/aetherstrom.js "$W" "$P"
  run tso-browser node tests/tso.js "$W" "$P"
  run bossskill-browser node tests/bossskill.js "$W" "$P"
  run turm-weiter-browser node tests/turm-weiter.js "$W" "$P"
  run dorfkomfort-browser node tests/dorfkomfort.js "$W" "$P"
  run zerlegen-browser node tests/zerlegen.js "$W" "$P"
  run apex-browser node tests/apex.js "$W" "$P"
  run stufenaura-browser node tests/stufenaura.js "$W" "$P"
  run stufenglanz-browser node tests/stufenglanz.js "$W" "$P"
  run torriss-browser node tests/torriss.js "$W" "$P"
  run turm-material-browser node tests/turm-material.js "$W" "$P"
  run abyss-browser node tests/abyss.js "$W" "$P"
  run aether-browser node tests/aether.js "$W" "$P"
  run story-stufen-browser node tests/story-stufen.js "$W" "$P"
  run beute-browser node tests/beute.js "$W" "$P"
  run schwierigkeit-browser node tests/schwierigkeit.js "$W" "$P"
  run uipaket-a-browser node tests/uipaket-a.js "$W" "$P"
  run homehd-browser node tests/homehd.js "$W" "$P"
  run uipaket-b-browser node tests/uipaket-b.js "$W" "$P"
  run uipaket-b34-browser node tests/uipaket-b34.js "$W" "$P"
  run uipaket-c-browser node tests/uipaket-c.js "$W" "$P"
  run uipaket-d-browser node tests/uipaket-d.js "$W" "$P"
  run audio-browser node tests/audio.js "$W" "$P"
  run waffenfx-browser node tests/waffenfx.js "$W" "$P"
  run blitz-browser node tests/blitz.js "$W" "$P"
  run sim-unabhaengig node tests/sim-unabhaengig.js "$P" 5,45
fi
echo "SCHNELL: $bad Fehler"; [ $bad -eq 0 ]
