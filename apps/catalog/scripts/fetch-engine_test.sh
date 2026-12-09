#!/usr/bin/env bash
# Self-check for fetch-engine.sh. Run it directly:
#   apps/catalog/scripts/fetch-engine_test.sh
#
# It never calls Engine. A stub `khaos` on PATH serves canned bodies from a
# temporary directory, prints a line on stderr the way the real CLI's
# newer-server warning does, and records each argv. Every capture is written
# under the same temporary directory through ENGINE_CAPTURE_DIR, so
# src/data/ is never touched.
#
# The assertion that matters most is the byte-identical one: after any
# refusal the committed capture is still there, unchanged, and no staging
# directory is left beside it.
set -uo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT="$SCRIPT_DIR/fetch-engine.sh"

work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
fails=0
SID="story_target"
V="0123456789abcdef0123456789abcdef01234567"

check() { # check <name> <expected> <actual>
  if [ "$2" = "$3" ]; then printf '  ok   %s\n' "$1"
  else printf '  FAIL %s\n       expected: %s\n       actual:   %s\n' "$1" "$2" "$3"; fails=$((fails+1)); fi
}

# ---- the stub CLI ----------------------------------------------------------
mkdir -p "$work/bin"
cat > "$work/bin/khaos" <<'STUB'
#!/usr/bin/env bash
# Stub khaos: answers from $STUB_BODIES/<key>.json, exits $STUB_BODIES/<key>.exit.
printf '%s\n' "$*" >> "$STUB_LOG"
printf 'warning: stub-stderr-line\n' >&2
words=(); skip=0
for a in "$@"; do
  if [ "$skip" = 1 ]; then skip=0; continue; fi
  case "$a" in
    --profile|--story) skip=1 ;;
    --*) ;;
    *) words+=("$a") ;;
  esac
done
case "${#words[@]}" in
  1) key="${words[0]}" ;;
  4) key="${words[0]}-${words[1]}-${words[3]}" ;;
  *) key="${words[0]}-${words[1]}" ;;
esac
if [ ! -f "$STUB_BODIES/$key.json" ]; then
  printf '{"source":"client","outcome":"failed","error":"StubUnknown","exit":1,"message":"stub: no body for %s"}\n' "$key"
  exit 1
fi
cat "$STUB_BODIES/$key.json"
code=0; [ -f "$STUB_BODIES/$key.exit" ] && code="$(cat "$STUB_BODIES/$key.exit")"
exit "$code"
STUB
chmod +x "$work/bin/khaos"

# ---- a good story ----------------------------------------------------------
good_bodies() { # good_bodies <dir>
  local d="$1"; rm -rf "$d"; mkdir -p "$d"
  echo '{"cli":"0.11.1","server":"0.11.1","build":"abc1234"}' > "$d/version.json"
  echo '{"stories":[{"storyId":"story_other","title":"OTHER STORY","capturedAt":"2026-12-01T00:00:00Z","sourceBytes":10},{"storyId":"'"$SID"'","title":"TARGET STORY","capturedAt":"2026-12-02T00:00:00Z","sourceBytes":20}],"truncated":false}' > "$d/story-list.json"
  echo '{"storyId":"'"$SID"'","version":"'"$V"'","title":"TARGET STORY","capturedAt":"2026-12-02T00:00:00Z","counts":{"scenes":2,"characters":1,"locations":1,"events":4,"objects":0}}' > "$d/story-show.json"
  echo '{"version":"'"$V"'","scenes":[{"id":"scene_01","index":0,"heading":"INT. A - DAY"},{"id":"scene_02","index":1,"heading":"EXT. B - NIGHT"}]}' > "$d/story-scenes.json"
  for s in scene_01 scene_02; do
    echo '{"version":"'"$V"'","id":"'"$s"'","heading":"H","events":[],"analysis":{"title":"T"},"analysisState":{"state":"analysed","reasons":[]},"analysisVersion":"'"$V"'"}' > "$d/story-scene-$s.json"
  done
  echo '{"version":"'"$V"'","characters":[{"id":"character_01","name":"ADA","scenes":2,"lines":3}]}' > "$d/story-characters.json"
  echo '{"version":"'"$V"'","id":"character_01","name":"ADA"}' > "$d/story-character-character_01.json"
  echo '{"version":"'"$V"'","locations":[{"id":"location_01","name":"MILL","scenes":2}]}' > "$d/story-locations.json"
  echo '{"version":"'"$V"'","id":"location_01","name":"MILL"}' > "$d/story-location-location_01.json"
  echo '{"version":"'"$V"'","objects":[]}' > "$d/story-objects.json"
  echo '{"version":"'"$V"'","scenes":[{"sceneId":"scene_01","analysis":{"title":"T"}},{"sceneId":"scene_02","analysis":null}],"characters":[{"id":"character_01","analysis":{"summary":"S"}}],"places":[]}' > "$d/analyse-show.json"
  echo '{"version":"'"$V"'","scenes":[],"candidates":[{"id":"c1"}],"relationCandidates":[]}' > "$d/story-candidates.json"
  echo '{"version":"'"$V"'","group":"story","groups":[],"merges":[]}' > "$d/review-list.json"
  echo '{"version":"'"$V"'","schemaVersion":1,"lenses":{"all":{"nodes":[{"id":"scene_01","kind":"scene","label":"H","number":1,"state":"current","reasons":[],"raw":{"scene_count":0,"dialogue_lines":0,"slugline":"H","kind":"","aliases":[]}}],"edges":[]},"character":{"nodes":[],"edges":[]},"location":{"nodes":[],"edges":[]},"scene":{"nodes":[],"edges":[]}},"neighborhoods":{},"locationGroups":[]}' > "$d/story-atlas.json"
  echo '{"version":"'"$V"'","compositions":[{"id":"composition_01","name":"Main","current":true,"scenes":1,"sections":1,"events":2,"durationMs":0}]}' > "$d/story-compositions.json"
  echo '{"version":"'"$V"'","id":"composition_01","name":"Main","current":true,"segments":[{"kind":"section","sectionId":"section_01","level":1,"title":"ACT ONE","events":[]},{"kind":"scene","sceneId":"scene_01","index":0,"heading":"INT. A - DAY","durationMs":0,"events":[{"id":"dialogue_01","kind":"dialogue","startMs":0,"durationMs":0,"timing":"estimated","characterId":"character_01"},{"id":"action_01","kind":"action","startMs":0,"durationMs":0,"timing":"estimated"}]}],"characters":{"character_01":"ADA"}}' > "$d/story-composition-composition_01.json"
}

# A committed capture that every refusal must leave byte-identical.
seed_capture() { # seed_capture <dir>
  rm -rf "$1"; mkdir -p "$1"
  echo '{"engine":"old"}' > "$1/capture.json"
  echo '{"old":true}' > "$1/stale-only-in-old.json"
}
digest() { (cd "$1" && find . -type f | sort | xargs shasum) 2>/dev/null | shasum | cut -d' ' -f1; }

BODIES="$work/bodies"; CAP_PARENT="$work/data"; CAP="$CAP_PARENT/engine-v0"
LOG="$work/argv.log"; OUT="$work/out.txt"
mkdir -p "$CAP_PARENT" "$work/xdg"

run() { # run [args…]: runs the script against the stub; sets RC, output in $OUT
  : > "$LOG"
  PATH="$work/bin:$PATH" STUB_BODIES="$BODIES" STUB_LOG="$LOG" \
    ENGINE_CAPTURE_DIR="$CAP" XDG_CONFIG_HOME="$work/xdg" \
    bash "$SCRIPT" "$@" > "$OUT" 2>&1
  RC=$?
}

# Case 10, checked after every refusal: no staging left, nothing beside the
# target, the committed capture unchanged, and a non-zero exit.
refused() { # refused <case name> <digest before>
  check "$1: exits non-zero" "nonzero" "$([ "$RC" -ne 0 ] && echo nonzero || echo zero)"
  check "$1: capture byte-identical" "$2" "$(digest "$CAP")"
  check "$1: (10) nothing left beside the target" "engine-v0" "$(ls -A "$CAP_PARENT" | tr '\n' ' ' | sed 's/ $//')"
}

echo "fetch-engine.sh self-test"
[ -f "$SCRIPT" ] || { echo "  FAIL fetch-engine.sh does not exist"; echo "fetch-engine: 1 check(s) failed"; exit 1; }

# ---- 1. a good run writes every file ----------------------------------------
good_bodies "$BODIES"; seed_capture "$CAP"
run "$SID"
check "1: exits 0" "0" "$RC"
expected="analysis.json atlas.json candidates.json capture.json character-items.json characters.json composition-items.json compositions.json location-items.json locations.json object-items.json objects.json review.json scene-items.json scenes.json story-entry.json story.json"
check "1: writes exactly the 17 files" "$expected" "$(ls "$CAP" | sort | tr '\n' ' ' | sed 's/ $//')"
check "1: capture.json.engine is the stub's server" "0.11.1" "$(jq -r '.engine' "$CAP/capture.json")"
check "1: capture.json records cli, build, profile, baseUrl, storyId" \
  '["0.11.1","abc1234","default",null,"story_target"]' \
  "$(jq -c '[.cli, .build, .profile, .baseUrl, .storyId]' "$CAP/capture.json")"
check "1: capture.json has capturedAt" "true" "$(jq '.capturedAt | type == "string"' "$CAP/capture.json")"
check "1: stderr never enters a file" "0" "$(grep -rl 'stub-stderr-line' "$CAP" | wc -l | tr -d ' ')"
check "1: every call carries --json --no-input" "0" "$(grep -cv -e '--json.*--no-input\|--no-input.*--json' "$LOG")"
check "1: one item per scene, in list order" '["scene_01","scene_02"]' "$(jq -c 'map(.id)' "$CAP/scene-items.json")"
check "1: character and location items" '["character_01","location_01"]' \
  "$(jq -cs '[.[0][0].id, .[1][0].id]' "$CAP/character-items.json" "$CAP/location-items.json")"
check "1: atlas.json is story atlas's body" '["scene_01"]' "$(jq -c '[.lenses.all.nodes[].id]' "$CAP/atlas.json")"
check "1: compositions.json is story compositions's body" '["composition_01"]' "$(jq -c '[.compositions[].id]' "$CAP/compositions.json")"
check "1: one composition item per listed composition, in list order" '["composition_01"]' "$(jq -c 'map(.id)' "$CAP/composition-items.json")"
check "1: the composition item is saved as sent" "$(jq -cS . "$BODIES/story-composition-composition_01.json")" "$(jq -cS '.[0]' "$CAP/composition-items.json")"
check "1: an untimed composition (every durationMs 0) is kept, not refused" "0" "$(jq '[.[].segments[].events[].durationMs] | add' "$CAP/composition-items.json")"
check "1: empty objects is kept, not refused" "[]" "$(jq -c '.' "$CAP/object-items.json")"
check "1: summary names the story and its title" "1" "$(grep -c 'TARGET STORY' "$OUT" | awk '{print ($1>0)?1:0}')"
check "1: summary reports the empty objects list" "1" "$(grep -ci 'objects.*empty\|empty.*objects' "$OUT" | awk '{print ($1>0)?1:0}')"
check "1: nothing left beside the target" "engine-v0" "$(ls -A "$CAP_PARENT" | tr '\n' ' ' | sed 's/ $//')"

# ---- 2. a call that exits non-zero ----------------------------------------
good_bodies "$BODIES"; seed_capture "$CAP"; before="$(digest "$CAP")"
echo '{"source":"client","outcome":"failed","error":"RequestIncomplete","exit":1}' > "$BODIES/story-characters.json"
echo 1 > "$BODIES/story-characters.exit"
run "$SID"
refused "2 (non-zero exit)" "$before"
# exit non-zero with a body that has no `outcome`, so only the exit code can catch it
good_bodies "$BODIES"
echo 2 > "$BODIES/story-locations.exit"
run "$SID"
refused "2 (non-zero exit, plain body)" "$before"
check "2: says which call exited non-zero" "1" "$(grep -c 'story locations.*exited 2' "$OUT" | awk '{print ($1>0)?1:0}')"

# ---- 3. server null refuses before any write -------------------------------
good_bodies "$BODIES"; seed_capture "$CAP"; before="$(digest "$CAP")"
echo '{"cli":"0.9.0","server":null,"build":"abc1234"}' > "$BODIES/version.json"
run "$SID"
refused "3 (server null)" "$before"
check "3: only khaos version was called" "1" "$(wc -l < "$LOG" | tr -d ' ')"
check "3: says the server is unknown and how to sign in" "1" "$(grep 'unknown' "$OUT" | grep -c 'khaos auth login' | awk '{print ($1>0)?1:0}')"

# ---- 4. story-entry.json holds only the target entry ----------------------
good_bodies "$BODIES"; seed_capture "$CAP"
run "$SID"
check "4: entry is the target" "story_target" "$(jq -r '.storyId' "$CAP/story-entry.json")"
check "4: no other story kept anywhere" "0" "$(grep -rl 'story_other\|OTHER STORY' "$CAP" | wc -l | tr -d ' ')"

# ---- 5. a missing story refuses; truncated says so ------------------------
good_bodies "$BODIES"; seed_capture "$CAP"; before="$(digest "$CAP")"
run "story_missing"
refused "5 (missing story)" "$before"
check "5: names the missing story" "1" "$(grep -c 'story_missing' "$OUT" | awk '{print ($1>0)?1:0}')"
check "5: no truncation note when not truncated" "0" "$(grep -ci 'truncated' "$OUT")"
jq '.truncated = true' "$BODIES/story-list.json" > "$work/l" && mv "$work/l" "$BODIES/story-list.json"
run "story_missing"
refused "5 (missing story, truncated)" "$before"
check "5: says the list is truncated" "1" "$(grep -ci 'truncated' "$OUT" | awk '{print ($1>0)?1:0}')"

# ---- 6. a joined scene is saved as the route body --------------------------
good_bodies "$BODIES"; seed_capture "$CAP"
run "$SID"
check "6: no joined member survives" "0" \
  "$(jq '[.[] | (has("analysis"), has("analysisState"), has("analysisVersion"))] | map(select(.)) | length' "$CAP/scene-items.json")"
check "6: the route's own members are kept" '["0123456789abcdef0123456789abcdef01234567","H"]' \
  "$(jq -c '[.[0].version, .[0].heading]' "$CAP/scene-items.json")"

# ---- 7. analysis unavailable refuses --------------------------------------
good_bodies "$BODIES"; seed_capture "$CAP"; before="$(digest "$CAP")"
jq '.analysis = null | .analysisState = {"state":"unavailable","error":"RequestIncomplete"} | .analysisVersion = null' \
  "$BODIES/story-scene-scene_02.json" > "$work/s" && mv "$work/s" "$BODIES/story-scene-scene_02.json"
run "$SID"
refused "7 (analysis unavailable)" "$before"
check "7: names the scene" "1" "$(grep -c 'scene_02' "$OUT" | awk '{print ($1>0)?1:0}')"

# ---- 8. version mismatches refuse -----------------------------------------
good_bodies "$BODIES"; seed_capture "$CAP"; before="$(digest "$CAP")"
jq '.analysisVersion = "ffffffffffffffffffffffffffffffffffffffff"' \
  "$BODIES/story-scene-scene_01.json" > "$work/s" && mv "$work/s" "$BODIES/story-scene-scene_01.json"
run "$SID"
refused "8 (analysisVersion differs)" "$before"
check "8: says the story changed between the scene and analysis reads" "1" "$(grep 'scene_01' "$OUT" | grep -c 'changed between' | awk '{print ($1>0)?1:0}')"
good_bodies "$BODIES"
jq '.version = "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee"' \
  "$BODIES/story-characters.json" > "$work/c" && mv "$work/c" "$BODIES/story-characters.json"
run "$SID"
refused "8 (list version differs)" "$before"
check "8: names both documents and both versions" "1" \
  "$(grep 'characters.json' "$OUT" | grep 'story.json' | grep 'eeeeeeee' | grep -c "$V" | awk '{print ($1>0)?1:0}')"
good_bodies "$BODIES"
jq '.version = "dddddddddddddddddddddddddddddddddddddddd"' \
  "$BODIES/story-location-location_01.json" > "$work/c" && mv "$work/c" "$BODIES/story-location-location_01.json"
run "$SID"
refused "8 (item version differs)" "$before"
check "8: names the item document" "1" "$(grep -c 'location-items.json has version dddd' "$OUT" | awk '{print ($1>0)?1:0}')"

# ---- 9. an empty scenes list refuses --------------------------------------
good_bodies "$BODIES"; seed_capture "$CAP"; before="$(digest "$CAP")"
echo '{"version":"'"$V"'","scenes":[]}' > "$BODIES/story-scenes.json"
run "$SID"
refused "9 (empty scenes)" "$before"
check "9: says the scenes list is empty" "1" "$(grep -c 'scenes list is empty' "$OUT" | awk '{print ($1>0)?1:0}')"
good_bodies "$BODIES"
echo '{"version":"'"$V"'","characters":[]}' > "$BODIES/story-characters.json"
run "$SID"
refused "9 (empty characters)" "$before"
good_bodies "$BODIES"
echo '{"version":"'"$V"'","locations":[]}' > "$BODIES/story-locations.json"
run "$SID"
refused "9 (empty locations)" "$before"

# ---- 9a. an atlas with no nodes in lens all refuses (X3, m2) ----------------
good_bodies "$BODIES"; seed_capture "$CAP"; before="$(digest "$CAP")"
jq '.lenses.all.nodes = []' "$BODIES/story-atlas.json" > "$work/a" && mv "$work/a" "$BODIES/story-atlas.json"
run "$SID"
refused "9a (empty atlas nodes)" "$before"
check "9a: says the atlas has no nodes" "1" "$(grep -c 'atlas.*lenses.all.nodes' "$OUT" | awk '{print ($1>0)?1:0}')"
good_bodies "$BODIES"
jq 'del(.lenses.all.nodes)' "$BODIES/story-atlas.json" > "$work/a" && mv "$work/a" "$BODIES/story-atlas.json"
run "$SID"
refused "9a (atlas nodes absent)" "$before"
good_bodies "$BODIES"
jq '.lenses.all.nodes = {"id":"scene_01"}' "$BODIES/story-atlas.json" > "$work/a" && mv "$work/a" "$BODIES/story-atlas.json"
run "$SID"
refused "9a (atlas nodes not an array)" "$before"

# ---- 11. --profile reaches every call -------------------------------------
good_bodies "$BODIES"; seed_capture "$CAP"
mkdir -p "$work/xdg/khaos/engine"
echo '{"version":1,"profiles":{"dev":{"username":"u","baseUrl":"https://engine.example.test"}}}' > "$work/xdg/khaos/engine/profiles.json"
run "$SID" --profile dev
check "11: exits 0" "0" "$RC"
check "11: every call carries --profile dev" "0" "$(grep -cv -e '--profile dev' "$LOG")"
check "11: calls were made" "1" "$(awk 'END{print (NR>10)?1:0}' "$LOG")"
check "11: capture.json records the profile and its baseUrl" '["dev","https://engine.example.test"]' \
  "$(jq -c '[.profile, .baseUrl]' "$CAP/capture.json")"
rm -rf "$work/xdg/khaos"

# ---- 12. an outcome body is refused even with exit 0 ----------------------
good_bodies "$BODIES"; seed_capture "$CAP"; before="$(digest "$CAP")"
echo '{"outcome":"preparing","version":"'"$V"'"}' > "$BODIES/analyse-show.json"
run "$SID"
refused "12 (outcome body, exit 0)" "$before"
check "12: names the outcome" "1" "$(grep -c 'preparing' "$OUT" | awk '{print ($1>0)?1:0}')"

# ---- 13. the server must be Engine 0.11.0 or later (X1, M4) ----------------
# Compositions carry real event times from Engine 0.11.0 (khaos-engine #180).
# An older server refuses before any other call, as server null does.
for old in 0.10.9 0.9.1 0.4.0; do
  good_bodies "$BODIES"; seed_capture "$CAP"; before="$(digest "$CAP")"
  echo '{"cli":"0.11.1","server":"'"$old"'","build":"abc1234"}' > "$BODIES/version.json"
  run "$SID"
  refused "13 (server $old)" "$before"
  check "13 ($old): only khaos version was called" "1" "$(wc -l < "$LOG" | tr -d ' ')"
  check "13 ($old): names the server's version and 0.11.0" "1" "$(grep "$old" "$OUT" | grep -c '0\.11\.0' | awk '{print ($1>0)?1:0}')"
done
good_bodies "$BODIES"; seed_capture "$CAP"; before="$(digest "$CAP")"
echo '{"cli":"0.11.1","server":"dev","build":"abc1234"}' > "$BODIES/version.json"
run "$SID"
refused "13 (server version unreadable)" "$before"
check "13 (unreadable): only khaos version was called" "1" "$(wc -l < "$LOG" | tr -d ' ')"
check "13 (unreadable): says the version is not MAJOR.MINOR.PATCH" "1" "$(grep '"dev"' "$OUT" | grep -c 'MAJOR.MINOR.PATCH' | awk '{print ($1>0)?1:0}')"
for ok in 0.11.0 0.12.0 1.0.0 0.11.1-rc.1; do
  good_bodies "$BODIES"; seed_capture "$CAP"
  echo '{"cli":"0.11.1","server":"'"$ok"'","build":"abc1234"}' > "$BODIES/version.json"
  run "$SID"
  check "13: server $ok is accepted" "0" "$RC"
done

# ---- 14. a composition item missing what playback reads refuses (X1) --------
comp_case() { # comp_case <case name> <jq edit on the composition item> <expected message fragment>
  good_bodies "$BODIES"; seed_capture "$CAP"; before="$(digest "$CAP")"
  jq "$2" "$BODIES/story-composition-composition_01.json" > "$work/k" && mv "$work/k" "$BODIES/story-composition-composition_01.json"
  run "$SID"
  refused "14 ($1)" "$before"
  check "14 ($1): says why" "1" "$(grep -c "$3" "$OUT" | awk '{print ($1>0)?1:0}')"
}
comp_case "no segments" 'del(.segments)' 'composition composition_01.*segments'
comp_case "segments not a list" '.segments = {}' 'composition composition_01.*segments'
comp_case "segment events not a list" '.segments[0].events = null' 'composition composition_01.*segments'
for k in id kind startMs durationMs; do
  comp_case "event without $k" "del(.segments[1].events[0].$k)" "composition composition_01.*id, kind, startMs and durationMs"
done
comp_case "event without timing" 'del(.segments[1].events[1].timing)' 'composition composition_01.*timing'

# ---- 15. an empty compositions list is kept and reported, not refused --------
good_bodies "$BODIES"; seed_capture "$CAP"
echo '{"version":"'"$V"'","compositions":[]}' > "$BODIES/story-compositions.json"
run "$SID"
check "15: exits 0" "0" "$RC"
check "15: composition-items.json is an empty list" "[]" "$(jq -c '.' "$CAP/composition-items.json")"
check "15: summary reports the empty compositions list" "1" "$(grep -ci 'compositions 0 (empty)' "$OUT" | awk '{print ($1>0)?1:0}')"

[ "$fails" -eq 0 ] && { echo "fetch-engine: all checks passed"; exit 0; }
echo "fetch-engine: $fails check(s) failed"; exit 1
