#!/usr/bin/env bash
# fetch-engine.sh — capture one story's Khaos Engine /v0 read bodies for the
# catalog's key-presence tests.
#
#   bash scripts/fetch-engine.sh STORY-ID [--profile NAME]
#
# Who runs it: K or an agent, per release. Every call is a read, and K ruled on
# 2026-12-08 that agents may run read-only khaos CLI calls against the deployed
# Engine ("Agents may run read-only"; khaos-home wiki/KhaosEngine.md). Writes
# stay K's. Its self-test, fetch-engine_test.sh, uses a stub `khaos`.
#
# It holds no token. It drives the `khaos` CLI, already signed in as whoever
# runs it, with `--json --no-input` (and `--profile NAME` when given) on every
# call. Only stdout is captured; stderr, including the CLI's newer-server
# warning, goes to the terminal and never into a file.
#
# It writes only under src/data/engine-v0/, a set of files no khaosd script
# names (one writer per file). Everything is first written to a staging
# directory beside the target, and engine-v0/ is replaced only after every
# call and every check has passed: a failed run leaves the committed capture
# byte-identical.
#
# ENGINE_CAPTURE_DIR overrides the target directory. It exists for the
# self-test.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/lib.sh"

usage() { printf 'usage: bash scripts/fetch-engine.sh STORY-ID [--profile NAME]\n' >&2; exit 2; }

STORY_ID=""; PROFILE=""
while [ "$#" -gt 0 ]; do
  case "$1" in
    --profile) [ "$#" -ge 2 ] && [ -n "$2" ] || usage; PROFILE="$2"; shift 2 ;;
    -h|--help) usage ;;
    -*) log_err "unknown option: $1"; usage ;;
    *) [ -z "$STORY_ID" ] || usage; STORY_ID="$1"; shift ;;
  esac
done
[ -n "$STORY_ID" ] || usage

require_cmd jq
require_cmd khaos

cd "$SCRIPT_DIR/.."
TARGET="${ENGINE_CAPTURE_DIR:-src/data/engine-v0}"
PARENT="$(dirname "$TARGET")"
[ -d "$PARENT" ] || die "the capture's parent directory does not exist: $PARENT"

PROFILE_ARGS=()
[ -z "$PROFILE" ] || PROFILE_ARGS=(--profile "$PROFILE")

# jq_true [JQ-ARGS…] FILTER FILE — 0 when FILTER is true, 1 when false or null; any jq
# error stops the script rather than reading as "false".
jq_true() {
  local rc=0 args=()
  while [ "$#" -gt 2 ]; do args+=("$1"); shift; done
  jq -e ${args[@]+"${args[@]}"} "$1" "$2" >/dev/null 2>&1 || rc=$?
  case "$rc" in
    0) return 0 ;;
    1) return 1 ;;
    *) die "jq could not evaluate '$1' on $(basename "$2")" ;;
  esac
}

# khaos_json WORDS… — one CLI call; its stdout, a single JSON document, on
# stdout. Refuses a non-zero exit (with --json an error answer is still valid
# JSON, so the exit code is what reports it), an answer that is not JSON, and
# any document with a top-level `outcome` (`preparing`, `prepareFailed`,
# `limited`, the client's failure document): none of those is a read body.
# Messages name only the command, codes and IDs, never story text.
khaos_json() {
  local body rc=0
  body="$(khaos "$@" --json --no-input ${PROFILE_ARGS[@]+"${PROFILE_ARGS[@]}"})" || rc=$?
  if [ "$rc" -ne 0 ]; then
    die "khaos $* exited $rc ($(printf '%s' "$body" | jq -r '.error // .outcome // "no error code"' 2>/dev/null || echo 'unreadable answer'))"
  fi
  printf '%s' "$body" | jq -e . >/dev/null 2>&1 || die "khaos $*: the answer is not JSON"
  if printf '%s' "$body" | jq -e 'type == "object" and has("outcome")' >/dev/null 2>&1; then
    die "khaos $*: answered outcome \"$(printf '%s' "$body" | jq -r '.outcome')\", not a read body; nothing was saved"
  fi
  printf '%s\n' "$body"
}

# ---- 1. the Engine version, before anything is written --------------------
#
# `khaos version` exits 0 whatever happens, and prints "server": null when it
# could not learn the server's version (not signed in, or the call failed).
# The read bodies cannot supply it: their `version` is the story's.
VERSION_DOC="$(khaos_json version)"
ENGINE="$(printf '%s' "$VERSION_DOC" | jq -r '.server // empty')"
[ -n "$ENGINE" ] || die "the server's version is unknown (khaos version printed \"server\": null): sign in with \`khaos auth login${PROFILE:+ --profile $PROFILE}\` and run again"

# Engine 0.11.0 is the first whose compositions carry real event times
# (khaos-engine #180). An older server, or a version this cannot read, refuses
# here, before anything is written.
MIN_ENGINE="0.11.0"
if [[ ! "$ENGINE" =~ ^([0-9]+)\.([0-9]+)\.([0-9]+) ]]; then
  die "the server's version \"$ENGINE\" is not MAJOR.MINOR.PATCH; the capture needs Engine $MIN_ENGINE or later"
fi
if (( BASH_REMATCH[1] == 0 && BASH_REMATCH[2] < 11 )); then
  die "the server is Engine $ENGINE; the capture needs Engine $MIN_ENGINE or later"
fi

# The profile's endpoint override, read from the CLI's profiles.json
# (`.profiles[NAME].baseUrl`, khaos-engine src/client/config.rs). null means
# the address compiled into the CLI at `build` for this profile; for `admin`
# that is always the compiled execute-api address, which no file may override.
PROFILE_NAME="${PROFILE:-default}"
CONFIG_BASE="$HOME/.config"
case "${XDG_CONFIG_HOME:-}" in /*) CONFIG_BASE="$XDG_CONFIG_HOME" ;; esac
PROFILES_FILE="$CONFIG_BASE/khaos/engine/profiles.json"
BASE_URL="null"
if [ -f "$PROFILES_FILE" ]; then
  BASE_URL="$(jq -c --arg p "$PROFILE_NAME" '.profiles[$p].baseUrl // null' "$PROFILES_FILE")" \
    || die "cannot read $PROFILES_FILE"
fi

# ---- staging ---------------------------------------------------------------
STAGE="$(mktemp -d "$PARENT/.$(basename "$TARGET").staging.XXXXXX")" || die "cannot create a staging directory in $PARENT"
cleanup() {
  # Restore the previous capture if the swap below was cut off half-way.
  if [ -d "$STAGE.previous" ] && [ ! -e "$TARGET" ]; then mv "$STAGE.previous" "$TARGET"; fi
  rm -rf "$STAGE" "$STAGE.previous"
}
trap cleanup EXIT
RAW="$STAGE/.raw"
mkdir "$RAW"

# save NAME WORDS… — the call's body, byte for byte, as $STAGE/NAME.
save() {
  local name="$1"; shift
  khaos_json "$@" > "$RAW/$name"
  write_json "$STAGE/$name" < "$RAW/$name"
}

# ---- 2. the story's list entry ---------------------------------------------
khaos_json story list > "$RAW/story-list.json"
TRUNCATED="$(jq -r '.truncated == true' "$RAW/story-list.json")"
if ! jq -e --arg id "$STORY_ID" 'any(.stories[]; .storyId == $id)' "$RAW/story-list.json" >/dev/null; then
  msg="story $STORY_ID is not in this profile's story list"
  [ "$TRUNCATED" = "true" ] && msg="$msg; the list is truncated (only the 1,000 newest stories are listed), so it may exist but be older"
  die "$msg"
fi
[ "$TRUNCATED" = "true" ] && log_warn "the story list is truncated (only the 1,000 newest stories are listed); $STORY_ID is among them"
# Privacy: only the target's entry is kept; the other stories' titles are not.
jq --arg id "$STORY_ID" 'first(.stories[] | select(.storyId == $id))' "$RAW/story-list.json" \
  | write_json "$STAGE/story-entry.json"

# ---- 3. the story's summary ------------------------------------------------
save story.json story show "$STORY_ID"
STORY_VERSION="$(jq -r '.version // empty' "$STAGE/story.json")"
[ -n "$STORY_VERSION" ] || die "story.json carries no version"

# ---- 4-7. each kind's list, then each of its items --------------------------
#
# capture_kind LIST-WORD ITEM-WORD REQUIRED: `story LIST-WORD` saved as
# LIST-WORD.json, then `story ITEM-WORD` for each `.LIST-WORD[].id`, saved in
# list order as ITEM-WORD-items.json. An empty list refuses when REQUIRED,
# because it means the wrong story or one never extracted.
capture_kind() {
  local list="$1" item="$2" required="$3" n id
  save "$list.json" story "$list" "$STORY_ID"
  n="$(jq --arg k "$list" '.[$k] | length' "$STAGE/$list.json")"
  if [ "$n" -eq 0 ] && [ "$required" = "required" ]; then
    die "the $list list is empty: the wrong story, or one never extracted"
  fi
  : > "$RAW/$item.ndjson"
  while read -r id; do
    khaos_json story "$item" "$STORY_ID" "$id" > "$RAW/item.json"
    [ "$item" = "scene" ] && route_body "$id" "$RAW/item.json"
    cat "$RAW/item.json" >> "$RAW/$item.ndjson"
  done < <(jq -r --arg k "$list" '.[$k][].id' "$STAGE/$list.json")
  jq -s . "$RAW/$item.ndjson" | write_json "$STAGE/$item-items.json"
}

# route_body SCENE-ID FILE — `story scene --json` is not the route body: the
# CLI joins in `analysis`, `analysisState` and `analysisVersion`, and exits 0
# even when that analysis read failed (khaos-engine docs/cli.md, "Story
# reads"; src/client/commands/scene_analysis.rs). Refuse a failed or
# mismatched analysis read, then strip the three members in place.
route_body() {
  local id="$1" file="$2"
  if jq_true '.analysisState.state == "unavailable"' "$file"; then
    die "scene $id: its analysis read failed ($(jq -r '.analysisState.error // "no code"' "$file")); story scene still exits 0 on that, so the capture refuses"
  fi
  if jq_true '.analysisVersion != null and .analysisVersion != .version' "$file"; then
    die "scene $id: the scene was read at version $(jq -r '.version' "$file") and its analysis at $(jq -r '.analysisVersion' "$file"): the story changed between the two reads; run again"
  fi
  jq -c 'del(.analysis, .analysisState, .analysisVersion)' "$file" > "$file.stripped"
  mv "$file.stripped" "$file"
}

capture_kind scenes scene required
capture_kind characters character required
capture_kind locations location required
capture_kind objects object optional

# ---- 8. compositions (X1) -----------------------------------------------------
#
# `story compositions` (GET /v0/stories/{id}/compositions), then `story
# composition` for each listed id, saved as sent. Each item must carry a
# `segments` list whose every segment has an `events` list, and every event
# must carry `id`, `kind`, `startMs`, `durationMs` and `timing`: those are what
# playback reads. An untimed composition (every durationMs 0) is kept; an
# empty compositions list is reported, not refused.
capture_kind compositions composition optional
while read -r cid; do
  jq_true --arg id "$cid" 'first(.[] | select(.id == $id)) | (.segments | type) == "array" and all(.segments[]; (.events | type) == "array")' "$STAGE/composition-items.json" \
    || die "composition $cid: segments is not a list of segments with an events list"
  jq_true --arg id "$cid" 'first(.[] | select(.id == $id)) | all(.segments[].events[]; has("id") and has("kind") and has("startMs") and has("durationMs"))' "$STAGE/composition-items.json" \
    || die "composition $cid: an event lacks one of id, kind, startMs and durationMs"
  jq_true --arg id "$cid" 'first(.[] | select(.id == $id)) | all(.segments[].events[]; has("timing"))' "$STAGE/composition-items.json" \
    || die "composition $cid: an event lacks timing"
done < <(jq -r '.compositions[].id' "$STAGE/compositions.json")

# ---- 9-11. analysis, candidates, review --------------------------------------
save analysis.json analyse show "$STORY_ID"
save candidates.json story candidates "$STORY_ID"
save review.json review list --story "$STORY_ID"   # the default kind, character

# ---- the story atlas (X3) ------------------------------------------------------
#
# `GET /v0/stories/{id}/atlas`. An atlas whose lens `all` holds no nodes, or no
# node list, is the wrong story or one never extracted: refuse it, as an empty
# scenes list is refused, so the catalog's atlas is never drawn from nothing.
save atlas.json story atlas "$STORY_ID"
jq_true '(.lenses.all.nodes | type) == "array" and (.lenses.all.nodes | length) > 0' "$STAGE/atlas.json" \
  || die "atlas.json: lenses.all.nodes is empty or not a list: the wrong story, or one never extracted"

# ---- one story version -------------------------------------------------------
#
# Every document read at the story's head carries the story's version. One
# that differs means the story changed mid-capture: refuse, naming both
# documents and both versions, rather than loosen the check.
for f in "$STAGE"/*.json; do
  other="$(jq -r --arg v "$STORY_VERSION" '
    (if type == "array" then .[] else . end)
    | select(type == "object" and has("version") and .version != $v)
    | .version' "$f" | head -n 1)"
  [ -z "$other" ] || die "$(basename "$f") has version $other but story.json has $STORY_VERSION: the story changed during the capture; run again"
done

# ---- 1 (written last). capture.json ------------------------------------------
CAPTURED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
printf '%s' "$VERSION_DOC" | jq --arg profile "$PROFILE_NAME" --argjson baseUrl "$BASE_URL" \
  --arg storyId "$STORY_ID" --arg capturedAt "$CAPTURED_AT" '{
    engine: .server, cli: .cli, build: .build,
    profile: $profile, baseUrl: $baseUrl, storyId: $storyId, capturedAt: $capturedAt
  }' | write_json "$STAGE/capture.json"

# ---- replace engine-v0/ --------------------------------------------------------
rm -rf "$RAW"
chmod 755 "$STAGE"
if [ -e "$TARGET" ]; then mv "$TARGET" "$STAGE.previous"; fi
mv "$STAGE" "$TARGET"
rm -rf "$STAGE.previous"

# ---- summary, to paste into the PR -------------------------------------------
count() { jq --arg k "$2" '.[$k] | length' "$TARGET/$1"; }
with_analysis() { jq --arg k "$1" '"\([.[$k][]? | select(.analysis != null)] | length) of \(.[$k] | length)"' -r "$TARGET/analysis.json"; }
empty_note() { [ "$1" -eq 0 ] && printf ' (empty)'; return 0; }
n_obj="$(count objects.json objects)"; n_comp="$(count compositions.json compositions)"; n_cand="$(count candidates.json candidates)"; n_rev="$(count review.json groups)"

cat <<SUMMARY

Engine capture
  engine    $ENGINE (build $(jq -r '.build' "$TARGET/capture.json"), cli $(jq -r '.cli' "$TARGET/capture.json")); profile $PROFILE_NAME; baseUrl $(jq -r '.baseUrl // "built-in"' "$TARGET/capture.json")
  story     $STORY_ID "$(jq -r '.title' "$TARGET/story-entry.json")", captured $(jq -r '.capturedAt' "$TARGET/story-entry.json"); version $STORY_VERSION
  summary   counts.scenes $(jq -r '.counts.scenes // "absent"' "$TARGET/story.json")
  lists     scenes $(count scenes.json scenes), characters $(count characters.json characters), locations $(count locations.json locations), objects $n_obj$(empty_note "$n_obj"), compositions $n_comp$(empty_note "$n_comp"), candidates $n_cand$(empty_note "$n_cand"), review groups $n_rev$(empty_note "$n_rev")
  analysis  scenes $(with_analysis scenes), characters $(with_analysis characters), places $(with_analysis places) carry an analysis
  written   $TARGET/ ($(find "$TARGET" -type f | wc -l | tr -d ' ') files)
SUMMARY
