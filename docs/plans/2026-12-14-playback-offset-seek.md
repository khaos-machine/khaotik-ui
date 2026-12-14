# Plan: playback offset and seek model (#210, #202, #201 first step)

Revision 3, 2026-12-14: resolves the plan review of revision 2 (`9fe7107`): G1 (a seek inside
the pending window was overwritten by the stale offset), K1-K6 and one minor. §10.1 maps each to
its resolution.

Revision 2, 2026-12-14: resolves the red-team audit of `f1b7f9a` (C1, M1-M8, minors 1-8, two
missed mutations) and folds in the designer's binding answers. §10 maps each finding to its
resolution.

## 1. Sources

| Source | Revision |
|---|---|
| khaotik-ui `origin/main` (lib-0.226.0): `lib/playback.js`, `AudioPlayback.svelte`, `apps/catalog/src/playback.test.js`, `apps/catalog/src/components/AudioPlayback.test.js` | `5e7a1d4` |
| #210 KG-2 owner offset, with the kit lead's comment (offset on `play`, applied at metadata; seek on the playing item; no `#t=`) | issue thread read 2026-12-14 |
| #202 KR4 widened (resumeAt, elapsed, seek, media error), with the 2026-12-14 scope comment | issue thread read 2026-12-14 |
| #201 KR3, first step only (Player additive or `ReadLane`) | issue body read 2026-12-14 |
| khaos-home `docs/plans/2026-12-14-alpine114-scenes-and-player-plan.md` (§3 Kit, §5, §6, P2, P4, P2.M `:390-398`, P4.M `:457-464`) | `0470aa7` |
| khaos-home `docs/plans/2026-12-14-alpine-phase2-phase4-design.md` (§B2, §B4.4, §B5, §B6, §E KR3/KR4) | `46f5757` |
| **Designer's answers (binding):** khaos-home `docs/plans/evidence/2026-12-14-playback-offset-design-answers.md` | `4c2bacc` |
| Red-team audit of revision 1 (C1, M1-M8, minors), relayed in the lead's brief | not committed; relayed 2026-12-14 |
| Plan review of revision 2 (G1, K1-K6, minor), relayed in the lead's brief | not committed; relayed 2026-12-14 |
| KP3 review evidence: khaos-home `docs/plans/evidence/2026-12-14-kit-kp3-review/kp3-exact-review-final.txt` (re-entrancy findings 1 and 2) | `a2d89cf` |
| KP3 fix and re-review evidence: khaos-home `docs/plans/evidence/2026-12-14-kit-kp3-fix/`, `docs/plans/evidence/2026-12-14-kit-kp3-rereview/` | `16c75b7`, `d25b884` |
| KP5 native evidence (Chrome 158 and WebKit 26.0): khaos-home `docs/plans/evidence/2026-12-14-kit-kp5-review/native/` | `cca2cde` |

The khaos-home evidence paths above are committed (`git ls-files`, 2026-12-14); each revision is
the last commit touching that path.

Rulings carried (kit lead, quoted in #210): "an explicit offset on the owner's `play`, applied
once metadata has loaded, plus a seek on the playing item. Designed together with #202 so the
two share one model." #202: "Design one offset and seek model shared by the owner and
`AudioPlayback`, not two. It must keep KP3's one-element and re-entrancy guarantees (#187)."
No `#t=` fragments.

Designer's rulings carried (answers note, Q1-Q3):

- **Scrub:** silent during a drag; playhead, stage text and time follow it. On release: playing
  plays on from the release point, paused stays paused there. A cancelled drag is a release. A
  click on the lane is a seek.
- **Refused resume:** copy and placement are Alpine's; the kit only reports `blocked`.
- **Scene with no audio:** tick copy is host-owned, default "Nothing to play."; #201 follow-on.
- The slider's ←/→ step versus §B5's per-line move is a #201 item.

## 2. Problem

Alpine #114 P2 and P4 are gated on the kit:

- **P2 (Player)** plays the story on the shared owner. Pause must resume mid-read, ←/→ must move
  line by line inside one read, a lane click must seek, and a drag must restart from its release
  point. The owner can only start an item at 0 (`lib/playback.js:171`, `:197`) and has no seek.
- **P4 (shared page)** uses one `AudioPlayback`. It must show the current heading and compute
  `resumeAt` from the elapsed time, seek from scene links, and on an expired URL (refresh before
  `urlExpiresAt`, or a 403 mid-stream) swap the URL and resume in place. `AudioPlayback` takes
  only `src`, `label`, `peaks`, `peaksError` (`AudioPlayback.svelte:17`), makes a new element per
  `src` (`:35`) and resets to 0 and paused on every swap (`:26-33`).

## 3. Callers surveyed (none may break)

- **Owner** (`createPlayback`, `play`, `playSequence`): `apps/catalog/src/components/cast/CastWorkspaceFixture.svelte:23,60`;
  `apps/catalog/src/components/perform/PerformTakesFixture.svelte:23,39`; the typed probe
  `scripts/check-consumer.mjs:171-180`; `docs/using-the-library.md:452-458`;
  `apps/catalog/src/playback.test.js`. Outside the kit: none. khaos-alpine pins 0.214.0
  (`package.json:40`), before KP3; khaos-cloud pins 0.190.0 and uses `StoryPlayer`, not the owner
  (grep of `repos/*`, 2026-12-14).
- **`AudioPlayback`**: `AudioDetail.svelte:58`, `CharacterSide.svelte:151`,
  `DialogueComposer.svelte:85`, `TakeList.svelte:177`, `VoiceClonePanel.svelte:161`,
  `VoiceStudio.svelte:370`, `Voices.svelte:392`, `VoiceDesignPanel.svelte:152`, the catalog
  fixture `apps/catalog/src/fixtures.js:2898`. All pass `src`/`label` (some `peaks`,
  `peaksError`); none binds or listens. Outside the kit: none found.

Every addition below is an optional argument, option, prop, callback or new method. Omitting it
gives today's behaviour, except the internal changes in §5.2 (one element per `AudioPlayback`
instance; an emptied `src` releases the element), which no caller can observe through props.
`Player` is not touched by this plan (§5.3).

## 4. The model (one rule, two surfaces)

**One rule**, in a new module `components/svelte/lib/media-offset.js`, **created by Slice A**
(§6). It gets no explicit `exports` entry and no barrel export. Like every other `lib/` module
without an entry (for example `lib/scrub.js`), it is reachable through the existing
`./components/svelte/*` wildcard (`package.json:37-40`), whose `types` would map to a
non-existent `lib/media-offset.js.d.ts`. It is not a supported import: it is not documented, not
probed by `check-consumer`, and may change without a version note. Narrowing the wildcard is out
of scope (it would break every `lib/` import a consumer may already make).

```js
/** Throws RangeError unless value is a finite number >= 0. */
export function checkOffset(value, name)
/**
 * Put `media` at `seconds`. Touches nothing but `media.currentTime`, calls no host code. Returns:
 * 'pending' — readyState < HAVE_METADATA; media untouched; the caller keeps the offset and re-applies at `loadedmetadata`;
 * 'end'     — duration known and seconds >= duration; media untouched; the caller runs its natural-end path;
 * 'seeked'  — media.currentTime set.
 */
export function applyOffset(media, seconds)
```

Both surfaces use it, so an offset means the same thing on both: validated, deferred to
metadata, at-or-past-end is a natural end, otherwise a seek. Units follow each surface's existing
convention: the owner speaks milliseconds (`elapsedMs`, `gapMs`), `AudioPlayback` speaks seconds
(its scrubber).

**Not adopted: setting `currentTime` right after `src`, before metadata** (the HTML "default
playback start position", suggested by the red-team, unverified on WebKit). The metadata step in
§4.1 closes the race without depending on that engine behaviour, so the option adds a
WebKit-dependent path and no capability. If a native or device check later shows an audible start
from 0 before `loadedmetadata` runs, that result comes back to the planner, and this option is
evaluated then with a WebKit native check that proves it.

### 4.1 Owner API (additive; `lib/playback.js`, generated `lib/playback.d.ts`)

```ts
play(id, url, { label?, noun?, startMs?: number }): Promise<void>
playSequence(items, { ...existing, startMs?: number }): Promise<void>   // offset for items[0] only
seek(ms: number): boolean                                                // new
```

**The pending offset** lives on the attempt object as `current.offset` (ms, or `null` when none
is pending; `startMs: 0` means none). `attempt()` takes it as a new last argument.

**One metadata step, offset before publish (C1).** The attempt registers exactly one
`loadedmetadata` handler through the existing `on()` wrapper (one handler per event name, because
`current.handlers` is a `Map` keyed by name, `playback.js:130-133`; a second registration would
leave the first listener attached past `release()`, `:91`). Its body, inside the wrapper's
`live()` check:

1. If `current.offset !== null`: take it and set `current.offset = null`, then call
   `applyOffset(media, offset / 1000)`.
   - `'end'`: call `hooks.onended()` and return. No snapshot is published first.
   - `'seeked'`: fall through.
2. `progress()`: publish `durationMs` and `elapsedMs`.

Between the wrapper's `live()` check and step 1's media write and `'end'` call there is no
`update()` and no host code, so that check is fresh for both. Host subscribers see the snapshot
only after the element is already at the offset. A subscriber that then stops, replaces or seeks
acts on an attempt with no pending offset: nothing stale is left to apply to B, to overwrite a
newer seek, or to end a cancelled run.

**`elapsedMs` while an offset is pending (M1)** is the pending offset, in every snapshot the
attempt or its run publishes:

- `progress()` publishes `elapsedMs: current.offset` while it is not `null` (so `durationchange`
  and `timeupdate` at 0 before metadata publish the offset, not 0).
- `play`'s busy update (`playback.js:177`) publishes `elapsedMs: startMs`.
- `from(index)`'s busy update (`:236`) publishes `startMs` for `index === 0` while the first-item
  offset has not been discarded, else 0.
- `after()`'s busy update (`:279`) stays 0: it always announces an item after the first, which
  never carries an offset.
- The `lib/types.js:104` doc becomes: "Measured elapsed time, bounded by a known duration; while
  a requested offset is pending, that offset."

A host's Pause reads `state.elapsedMs` **before** calling `stop()` (stop publishes 0).

**`playSequence` `startMs`** applies to `items[0]` only. If `items[0]` is skipped (no URL), the
offset is discarded; the next item starts at 0. The host slices the list to start mid-story (no
`startIndex`).

**`seek(ms)`**, with no host code before its media write:

1. `checkOffset(ms)` (throws `RangeError`, touching nothing).
2. Read `active` once. If there is no live attempt (stopped, error, unavailable, resolving a URL,
   in a gap, disposed), return `false` and touch nothing.
3. `applyOffset(media, ms / 1000)`:
   - `'pending'`: set `current.offset = ms` (latest wins), publish `elapsedMs: ms`, return `true`.
   - `'seeked'`: set `current.offset = null`, then `progress()`, which now publishes the
     **measured** position (`media.currentTime`, bounded by `durationMs`). Return `true`.
   - `'end'`: set `current.offset = null`, then call the attempt's `hooks.onended()` (kept on the
     attempt as `current.ended`). Return `true`.

Nothing touches media after a publish (the #187 rule).

**A seek supersedes the pending offset (G1).** `readyState` can reach HAVE_METADATA, and
`durationchange` can publish a real `durationMs`, before `loadedmetadata` runs (the HTML spec
queues `durationchange` first; the ordering in real engines is unverified). A host that waits
for `durationMs` and seeks inside that window gets `'seeked'`. Clearing `current.offset` in the
`'seeked'` and `'end'` branches, before any publish or hook, means the later metadata step finds
nothing pending and only publishes the measured position. The seek's own snapshot, and every
snapshot after it, report the seek target, not the stale `startMs`.

**The `'end'` path, publish order (minor 6).** `'end'` (from the metadata step or from `seek`)
calls the attempt's existing natural-end hook, exactly as a native `ended` does. That hook calls
`release()` first, which pauses the element, removes `src`, detaches listeners and nulls `active`.
It then publishes:

- **Single play** (`stop`): one snapshot, `{id: null, state: 'stopped', elapsedMs: 0, durationMs: null, error: null}`.
- **Sequence, last item** (`end()`): the same stopped snapshot, then `onend`.
- **Sequence, more items** (`after(index)`): `gapAfter(index)`, then
  `{id: next, state: 'busy', elapsedMs: 0, durationMs: null}`, then the gap and the next item at 0.
  The existing re-checks (`:273`, `:280`, `:284`) apply unchanged.

No snapshot carries the past-end position. A seek past the end advances the sequence, so **hosts
clamp a seek or `startMs` to `durationMs`** when they mean "the end of this item" (documented in
`docs/using-the-library.md`; minor 5). Under the designer's ruling a drag never seeks mid-drag,
so a drag can only cross the end on release.

**Pause is stop plus resume.** The owner gains no pause: Pause records `state.elapsedMs` and
stops; Play calls `playSequence(slice, { startMs })`. `play` with the active id still toggles
to stop (unchanged); a move inside the playing item is `seek`, not `play`.

**Validation.** An invalid `startMs` or `seek` argument (negative, NaN, ±Infinity, non-number)
throws `RangeError` **synchronously, before any takeover**, as `gapMs` already does
(`playback.js:200`). `play` gets a synchronous validation wrapper around its existing async body;
its declared return type is unchanged.

**What the host does with it** (designer, Q1):

- ←/→, a lane click, a scene link: `seek(ms)` inside the playing item. If it returns `false` or
  the target is in another item, `playSequence(slice, { startMs })`.
- A drag: update the playhead on every move; seek or restart once, on release.

### 4.2 `AudioPlayback` API (additive)

```js
resumeAt?: number                                   // seconds; read untracked, applied once per `src` change
ontime?: (seconds: number) => void                  // from `timeupdate` and `seeked` events only
onmediaerror?: (kind: 'network' | 'source' | 'decode' | 'blocked' | 'unknown') => void
export function seek(seconds: number): boolean      // via bind:this
```

**Element and identity.** One element per instance, created lazily on the first non-empty `src`.
A `token` is incremented by every `src` effect run and by destroy. Each `src` gets its own
`AbortController` for its listeners (as now), and every listener body, every play-promise
settlement and the metadata step first check `t === token` (stale work does nothing). Host
callbacks run **last**, after the state they report is set. Nothing reads or writes component
state or media after a host callback returns, so a host that swaps `src`, seeks or re-renders
inside a callback cannot be overwritten by the code that called it (M2).

**The pending offset** is one plain (non-reactive) instance variable, `pending` (seconds, or
`null` when none). It is set only by a resume swap (step 3 below) and by `seek`'s `'pending'`
branch. It is cleared by the metadata step, by `seek`'s `'seeked'` and `'end'` branches, by a
swap without `resumeAt`, by `src` → `''`, and by destroy.

**The `src` effect.** It tracks `src` only. `resumeAt`, `playing` and the "stopped by an error
while playing" flag are read with `untrack`.

- **`src` became `''` (M5):** abort the listeners, then `pause()`, `removeAttribute('src')`,
  `load()`, and reset the state (0, paused, no error). Pause is disabled because there is no
  clip, and nothing is left playing.
- **New `src` with `resumeAt`** (`wasPlaying` = playing, or stopped by an error while playing):
  1. Abort the old listeners and attach the new ones.
  2. Set `el.src` once.
  3. Set the pending offset to `resumeAt`, the shown time to `resumeAt`, and `playing` to
     `wasPlaying`, so the button does not flip to Play during a resume (minor 7).
  4. If `wasPlaying`, call `el.play()` **immediately after the swap** (M8, matching the owner's
     `playback.js:150-151`).
  5. At `loadedmetadata` (the metadata step): if `pending !== null`, take it, set
     `pending = null`, and call `applyOffset(el, taken)`. It applies **the current pending
     offset**, not `resumeAt`: a `seek` before metadata may have replaced it (`'pending'`) or
     superseded it (`'seeked'`, which leaves nothing pending). `'seeked'` places the clip;
     `'end'` runs the end path below. With nothing pending, the step only records the duration,
     as today.
- **New `src` without `resumeAt`:** today's reset (0, paused), on the same element.
- **The same string again** is not a swap. Svelte reruns the effect only when `src` changes value,
  so an identical "refreshed" URL does nothing. This is documented on the prop: a refresh must
  pass a new URL, and a presigned refresh does (minor 7). Changing `resumeAt` or any other prop
  alone sets nothing.

**Reported time while a resume is pending (M6).** Assigning a new `src` resets the element's
position and may queue a `timeupdate` at 0 (HTML load algorithm, unmeasured). While the offset is
pending (`pending !== null`), `timeupdate` reports `pending` (to the readout and to `ontime`),
not the element's 0. Once `pending` is cleared, it reports the element's measured time.

**`ontime(seconds)`** fires only from the current `src`'s `timeupdate` and `seeked` events, never
synchronously from `seek()`. A host that seeks from `ontime` therefore cannot recurse. The host
derives the heading and its next `resumeAt` from it.

**`seek(seconds)`:** `checkOffset`, then:

- No `src`, or after an error: return `false`.
- Otherwise `applyOffset`:
  - `'pending'` replaces `pending` and the shown time.
  - `'seeked'` sets `pending = null`, then sets the shown time to the measured `el.currentTime`.
  - `'end'` sets `pending = null`, then runs the end path.

  Each returns `true`.

  **After a `'seeked'` inside the pending window (G1, K2).** If the element already reports
  HAVE_METADATA before `loadedmetadata` runs, `seek(1)` writes `currentTime` and clears
  `pending`. From then on nothing reports the old `resumeAt`:
  - the readout shows the measured time at once (`0:01`);
  - `ontime` is not called by `seek()` itself; its next calls come from the element's own
    `seeked` and `timeupdate` events and report the measured time (1);
  - the later `loadedmetadata` finds nothing pending, so it neither moves the element nor
    changes the shown time. The existing scrubber handler named `seek` (`AudioPlayback.svelte:79`) is
  renamed `scrub` and calls `seek`.

**The end path (M4):** `el.pause()`, `el.currentTime = 0`, `playing = false`, shown time 0, the
same state as today's `ended` reset (`:48-51`), but the element is actually paused and rewound,
so a seek past the end cannot leave audio playing.

**Play-promise settlement (M3, M2).** One helper settles both the resume `play()` and `toggle()`'s
`play()` (`:72-73`). Stale (`t !== token`) or `AbortError` results are ignored: no state change,
no callback. A swap or a pause during a pending `play()` rejects it with `AbortError`, and that
is not a failure. Otherwise:

- `NotAllowedError` on a resume: `playing = false`, clip paused at `resumeAt`, Play enabled, then
  `onmediaerror('blocked')`. The designer's copy and placement are Alpine's.
- `NotAllowedError` from `toggle`: `playing = false`, no error state (the listener can tap again),
  no callback.
- Any other rejection: today's error state (disabled, dash), then `onmediaerror('unknown')`.

**`onmediaerror(kind)`:** from the current `src`'s `error` event only, mapped from
`MediaError.code`: 2 → `network`, 4 → `source` (unsupported **or** unreachable: a 403 on load
lands here, and the element cannot tell them apart), 3 → `decode`, anything else → `unknown`. The
error state is set first, the callback runs last. The kit never claims "expired". Alpine's one
silent re-read and retry (design §B2.5, §B4.4) is host policy.

**Destroy:** abort the listeners, bump `token`, `pause()`, `removeAttribute('src')`, `load()`, as
the owner's `release()` does.

### 4.3 Interaction with KP3's binding guarantees

| Guarantee / case | Rule |
|---|---|
| Attempt identity around metadata | The pending offset lives on the attempt; the one metadata handler runs only while `active === current && !disposed` and is removed by `release()`. A stale `loadedmetadata` from an earlier attempt can never seek the element under a newer attempt. |
| Host code around metadata (C1) | The offset is applied, or the `'end'` path entered, before the step's only publish. Subscribers act on an attempt with nothing pending. |
| Identity around seek | `seek` reads `active` once, writes media, then publishes. Nothing touches media after a publish. |
| Seek inside the pending window (G1) | A `'seeked'` or `'end'` seek clears the pending offset before any publish or hook, on both surfaces, so a later metadata step has nothing stale to apply. |
| Natural end from an offset | `'end'` calls the attempt's existing natural-end hook once. It releases first, then publishes in the §4.1 order. `release()` detaches listeners, so a later native `ended` cannot double-advance. |
| Cancel during a pending offset | `stop`/`play`/`playSequence`/`dispose` already call `release()`, which nulls `active` first (`playback.js:87-96`); the pending offset dies with its attempt. |
| Expired URL during a seek | The range request fails, the element fires `error`, and the existing handler (`playback.js:146-149`) releases and reports once. `elapsedMs` keeps the seek target (the error path does not reset it). The host retries with a refreshed URL and `startMs: state.elapsedMs` on the same element. |
| A mid-stream 403 that stalls instead of erroring (minor 8) | **Out of scope for the kit.** The owner shows `busy` on `waiting` (`:143`) and `AudioPlayback` shows loading, as today. The kit adds no stall timeout: a stall has no single right duration, and P4's primary path is the refresh *before* `urlExpiresAt`, which avoids a mid-stream expiry. Native step B3 records whether each engine errors or stalls. If one stalls, the result goes to the kit lead as a new item; no timeout is guessed here. |
| One element | No new element in the owner. `AudioPlayback` moves from one element per `src` to one per instance, the `src`-swap model KP3 uses. |
| Re-entrant host code | The owner's offset path adds no host callback. `AudioPlayback` runs every callback last, behind a per-`src` token. |

## 5. Slices

Each slice is one PR with a version bump and `CHANGELOG.md` entry
(`docs/design/changing-the-kit.md` §4), red test first, all gates
(`TOOLS.md`, "Required validation"), changed-line coverage reported. Native checks reuse the KP3
`native.mjs` approach: `playwright-core` from `repos/khaos-cloud/app/node_modules` (read-only),
installed Chrome and WebKit, a fresh owned profile, a local static server on a free port (never
5173), the bundled `apps/catalog/public/samples/{female,male,neutral}.m4a`, and the script and log
kept in a khaos-home evidence directory, not in the kit. `playbackRate` acceleration is allowed
for sequence runs and stated; it is off for offset precision checks.

### 5.1 Slice A: owner offset and seek (#210); creates `lib/media-offset.js`

**Harness change** (`playback.test.js` `harness()`, `:17-45`): the fake element gains
`readyState` (0) and `paused`. Its `load()` sets `currentTime = 0` and `readyState = 0`, as the
HTML load algorithm does, so a released or swapped element no longer carries the old position.
Tests set `duration` and `readyState = 1` before emitting `loadedmetadata`.

**Failing tests first** (new describe "offsets and seeks on the one owner (#210)"; red because
`startMs` is ignored and `seek` does not exist):

1. `play('a', url, {startMs: 2000})`: before `loadedmetadata`, `currentTime` is 0 and
   `elapsedMs` 2000. After it (duration 4.4, readyState 1), `currentTime` is 2, and the
   metadata snapshot carries `durationMs` 4400 and `elapsedMs` 2000.
2. Stale offset: play A at 2000, play B before A's metadata, replay A's **saved**
   `loadedmetadata` handler: B's `currentTime` untouched, snapshot id `b`.
3. Stop during a pending offset, replay the saved handler: `currentTime` 0, state stopped, no
   failure, and `media[0].listeners()` is 0. This catches a second `loadedmetadata` registration
   overwriting the first in the handler `Map`.
4. Offset at or past duration:
   - Single play: the snapshots after `loadedmetadata` are exactly one,
     `{id: null, state: 'stopped', elapsedMs: 0, durationMs: null, error: null}`. None carries
     the offset. `pause` and `removeAttribute('src')` were called.
   - Sequence `[l1, l2]`: `gapAfter(0)` runs, then exactly one `{id: 'l2', state: 'busy', elapsedMs: 0}`.
     l2 advances after its gap exactly once.
   - A later native `ended` adds nothing.
5. `playSequence` `startMs` reaches `items[0]` only. With `items[0]` skipped, the next item
   starts at 0 and its busy snapshot has `elapsedMs` 0.
6. `seek(3000)` while playing sets `currentTime` 3 and `elapsedMs` 3000 and returns `true`.
   During a gap, a pending `resolveUrl`, stopped and disposed it returns `false` and touches
   nothing. Before metadata it replaces the pending offset (latest wins).
7. Seek, then `error`: one `onerror`, state error, `elapsedMs` 3000, no advance. A retry with
   `startMs: state.elapsedMs` plays on the same element.
8. Re-entrancy on `seek`:
   - (a) A subscriber that stops on the seek's snapshot leaves the element released, and no
     later callback fires.
   - (b) A host replacing playback inside `gapAfter`, reached by a past-end seek, keeps the
     replacement as current (mirrors `playback.test.js:689`).
   - (c) *(missed mutation)* A subscriber that calls `play('b')` on the seek's snapshot: B's
     `src` is set, B's `currentTime` is 0 after B's `loadedmetadata`, and A's 3 s never reach B.
9. `RangeError` synchronously for invalid `startMs` on `play` and `playSequence`, and for
   `seek`. A running sequence is not cancelled by the invalid call.
10. `createAudio` is called once across all of the above in one owner.
11. **C1, a subscriber on the metadata snapshot while an offset is pending.** Sequence
    `[l1, l2]` with `startMs: 2000`; a subscriber acts on the first snapshot after l1's
    `loadedmetadata`:
    - (a) `stop()`: state stopped, no `onend`, no `onadvance` for l2, `resolveUrl` never asked
      for l2.
    - (b) `play('b', urlB)`: B's `currentTime` stays 0 through B's own `loadedmetadata`, `srcs`
      is `[l1, b]`, no `onend`, no `resolveUrl` for l2.
    - (c) `seek(1000)`: `currentTime` is 1 and stays 1 (not overwritten by the 2 s offset).
    - (d) Repeat (a) and (b) with `startMs: 9000` (past the end), where the first snapshot is
      `after()`'s busy one. Same assertions.
12. **M1, `elapsedMs` while pending.** `play('a', url, {startMs: 2000})`; resolve `play()`; emit
    `durationchange` and `timeupdate` with `currentTime` 0 before `loadedmetadata`. Every
    snapshot from `play` to `loadedmetadata` has `elapsedMs` 2000. Inside that window the host
    reads `elapsedMs`, calls `stop()`, then `playSequence([a], {startMs: thatValue})`: the new
    run's snapshots also read 2000, and after metadata `currentTime` is 2. The same check runs
    for `playSequence` while `resolveUrl` is pending.
13. **G1, a seek inside the pending window.** `play('a', url, {startMs: 2000})`; resolve
    `play()`; set `duration = 4.4`.
    1. Set `readyState = 1`.
    2. Emit `durationchange`.
    3. A subscriber, on the first snapshot carrying `durationMs` 4400, calls `seek(1000)` once
       (it returns `true`).
    4. Emit `loadedmetadata`.
    5. Assert `currentTime` stays 1 after `loadedmetadata`, and every snapshot published from
       the seek on reads `elapsedMs` 1000 (the seek's own included).

    Repeat with `playSequence([l1, l2], {startMs: 2000})` on l1, same assertions. A second
    single-play case seeks to 9000 (past 4.4 s) in the same window: the `'end'` path runs once, and the later
    `loadedmetadata` (on the released element) does nothing.

**Evidence limit (K4).** Tests 11 (a), (b), (d) and 8c detect a stale offset write only because
the harness's `load()` resets `readyState` to 0: on the released or swapped element, a stale
`applyOffset` returns `'pending'` and touches nothing. So those four are guarded by the
harness's fidelity to the HTML load algorithm, not by the metadata step's ordering. Test 11c and
test 13 keep the element at HAVE_METADATA with no release between the offset and the seek: they
are the real ordering proof.

**Files:**

- `components/svelte/lib/media-offset.js` (new)
- `components/svelte/lib/playback.js`
- `components/svelte/lib/playback.d.ts`, generated by `npm run build-types`, never hand-edited.
  `media-offset.js` gets no `.d.ts` beyond what `build-types` emits.
- `components/svelte/lib/types.js` (the `elapsedMs` line)
- `scripts/check-consumer.mjs`: probe `startMs` on `play` and `playSequence`, and `seek(): boolean`
- `docs/using-the-library.md`, owner section: offset, seek, pause as stop-and-resume, read
  `elapsedMs` before `stop`, clamp to `durationMs`
- `apps/catalog/src/playback.test.js`
- `package.json`, `CHANGELOG.md`

**Acceptance (reviewer checks):**

- The thirteen tests fail on `5e7a1d4` and pass on the candidate (both runs recorded).
- Changed-line coverage of `lib/playback.js` and `lib/media-offset.js` is reported, with every
  uncovered new line listed.
- Every existing `playback.test.js` and `CastWorkspace`/Perform test passes. The harness's
  `load()` reset must not change any existing assertion; if it does, stop and return to the
  planner.
- `git diff` shows no change to existing parameter names or defaults in `play`/`playSequence`.
  `check-types` and `check-consumer` are green.
- Causal controls, each recorded red:
  - removing the `live()` guard from the metadata handler reds test 2;
  - letting the past-end path skip `release()` reds test 4;
  - registering the offset as a second `on('loadedmetadata', …)` reds test 1 or 3;
  - in the metadata step, taking the offset into a local, calling `progress()`, then
    `applyOffset(taken)` reds test 11;
  - `progress()` publishing the measured position while an offset is pending reds test 12;
  - not clearing `current.offset` in `seek`'s `'seeked'` branch reds test 13 (G1);
  - not clearing it in the `'end'` branch: recorded red or green, with the reason (after
    `'end'`, `release()` detaches the metadata handler, so this control may stay green; the
    clear is kept so no stale offset outlives a seek).
- **Which test 11 sub-case each control reds (K3).** For every control above that reds test 11,
  the builder records which sub-cases, (a), (b), (c) or (d), went red, and which stayed green.
  Per K4 above, the ordering control is expected to red (c), and (a), (b) and (d) may stay
  green; whatever the result, it is recorded as measured.

**Build lease (K6).** The builder works only in a treehouse lease taken from inside
`repos/khaotik-ui` (`AGENTS.md` non-negotiable 13), and commits there (non-negotiable 6):
`treehouse get --lease --lease-holder "builder-210-slice-a" -b feat/210-owner-offset`, based on
`origin/main`. The builder returns only that lease when done, and reports any leftovers.

**Native check (Chrome and WebKit).** One owner; record the created-element count, events and
`currentTime`:

1. `play` with `startMs: 2000` on `female.m4a` (4.46 s): the first `playing` and every
   `timeupdate` report `currentTime >= 1.95` (no start from 0, measured by reported position).
2. `seek(3000)` while playing: the next `timeupdate` is `>= 2.95`.
3. `playSequence([l1, l2], {startMs: 1500, gapMs: 200})`: l1 starts `>= 1.45`, l2 starts below
   0.2.
4. `seek(10000)` mid-sequence: one advance after the gap, one `onend` at the list's end.
5. `stop()` right after `play` with `startMs`: paused, `src` removed, no later seek.
6. Pause and resume: at about 1.5 s read `elapsedMs`, `stop()`, then
   `playSequence([l1], {startMs})`. The first `timeupdate` is within 0.25 s of the recorded
   position.
7. A URL answering 403: one error, state error. Mid-stream 403: the server answers the first
   request with a 206 partial range, then 403 on the next range. Record the `MediaError` code,
   or a stall (`waiting` with no `error` for 10 s), and that at most one error was reported with
   `elapsedMs` kept. If a browser fetches the whole file in one request, record "not
   reproduced", not a pass.
8. Elements created over the run: 1.

### 5.2 Slice B: `AudioPlayback` resumeAt, elapsed, seek, media error (#202)

Builds on Slice A's `lib/media-offset.js`; it does not create or change it (§6).

**Fake element** (`AudioPlayback.test.js`, `FakeAudio` `:9-29`), which gains:

- `readyState`, and `error` (`{code}`);
- `removeAttribute`/`load` that reset `currentTime` and `readyState`;
- `pause()` that sets `paused` and dispatches `pause`;
- `play()` returning a test-controlled deferred that sets `paused = false` and dispatches `play`;
- a log of every `src` assignment;
- a record of each listener added (`type`, handler), so a test can call an old `src`'s saved
  handler directly, as the owner tests do with `savedFor`.

**Failing tests first** (red because none of the props or the export exist and each swap makes a
new element):

1. **One element per instance.** After a `src` rerender, `made.length` is 1. The old `src`'s
   **saved** `error` handler, called after the swap, neither disables the new clip nor calls
   `onmediaerror`. **This changes the existing assertion at `AudioPlayback.test.js:43`** from two
   elements to one; its behavioural claim (the new clip stays playable) is kept.
2. **Resume swap.** A playing clip is rerendered with a new `src` and `resumeAt: 12`:
   - *(missed mutation)* The `src` log holds exactly one new assignment for that change. A
     rerender that changes only `label`, or passes the same `src` string, adds none (this catches
     an effect that tracks `playing`, `error` or `resumeAt`).
   - `play()` was called on the same element **before** `loadedmetadata` (M8).
   - The button reads "Pause …" until `play()` settles (minor 7).
   - After `loadedmetadata`, `currentTime` is 12.

   A paused clip is placed, not played. Without `resumeAt`: reset to 0 and paused, as today.
3. A media error while playing, then a swap with `resumeAt`: `play()` is called.
4. **`ontime`.**
   - It reports seconds on `timeupdate` and on `seeked`.
   - `seek(3)` calls it zero times synchronously.
   - A host `ontime` that calls `seek()` runs once per dispatched event (no recursion, M2).
5. **`seek`.**
   - `seek(3)` sets `currentTime` and returns `true`; before metadata it is applied at
     `loadedmetadata`.
   - Past the duration while playing: the element is paused (`paused === true`, `pause` called),
     `currentTime` is 0, and the button reads "Play …" (M4).
   - With no `src`, or after an error, it returns `false`.
6. **`onmediaerror`.**
   - Codes 2, 3, 4 and none map to `network`, `decode`, `source`, `unknown`.
   - A host that swaps `src` inside `onmediaerror` gets a new clip that is enabled and not
     marked broken (M2).
7. **Play-promise settlement.**
   - A resume `play()` rejected with `NotAllowedError`: `blocked`, Play enabled, paused at
     `resumeAt`.
   - `AbortError`, from a resume or from `toggle`: no error state, no callback (M3).
   - Any other rejection: `unknown` and the error state.
   - A resume promise left pending across a second swap, then resolved or rejected (each case):
     no state change and no callback on the new clip (M2).
8. Changing `resumeAt` without `src` does not seek or set `src`.
9. **`src` → `''` while playing (M5):** `pause`, `removeAttribute('src')` and `load` were called,
   the button is disabled and reads "Play …", and the element is paused.
10. **Pending report (M6):** after a resume swap to `resumeAt: 12`, a `timeupdate` with the
    element at 0 before `loadedmetadata` reports `ontime(12)`, and the readout shows `0:12`.
11. **G1, a seek inside the pending window.** A playing clip is swapped to a new `src` with
    `resumeAt: 12`; set `duration = 30`.
    1. Set `readyState = 1`.
    2. Emit `durationchange`.
    3. The host calls the bound `seek(1)` once (it returns `true`).
    4. Emit `loadedmetadata`.
    5. Assert `currentTime` stays 1 after `loadedmetadata`. Then emit `seeked` and `timeupdate`:
       every `ontime` call after the seek reports 1, and the readout shows `0:01` from the seek
       on (K2).

    A second case seeks from the `ontime` host instead: after step 2, emit `timeupdate` (the
    host's `ontime` receives 12, the pending offset, and calls `seek(1)` once), then steps 4-5.
    It also asserts the metadata step applies `pending`, not `resumeAt` (K1): a case that calls
    `seek(5)` with `readyState = 0` before `loadedmetadata` ends at `currentTime` 5, not 12.

**Files:**

- `components/svelte/AudioPlayback.svelte`: §4.2
- its generated `.svelte.d.ts`
- `apps/catalog/src/fixtures.js`: an `AudioPlayback` example with `resumeAt` on a bundled sample
- `apps/catalog/src/components/AudioPlayback.test.js`
- `scripts/check-consumer.mjs`: the new props, and the `seek` export typed as
  `ReturnType<typeof kit.AudioPlayback>['seek']`. `ComponentExports` does not exist in the
  installed Svelte 5.57.3 (red-team, relayed).
- `package.json`, `CHANGELOG.md`

**Acceptance:**

- The eleven tests red on Slice A's merge commit, green on the candidate.
- Changed-line coverage of `AudioPlayback.svelte` is reported, with every uncovered new line
  listed.
- The eight in-kit callers (§3) compile and their tests pass untouched.
- The generated declaration carries `seek` as a component export. If `build-types`
  (`svelte2tsx` `emitDts`) cannot emit an instance export, stop and return to the planner; do not
  hand-edit a declaration.
- The original defect (a stale `error` marking the next clip broken, `AudioPlayback.svelte:37-40`)
  stays covered by test 1.
- Causal controls, each recorded red:
  - dropping the token check on play settlement reds test 7;
  - calling `onmediaerror` before setting the error state reds test 6;
  - calling `ontime` from `seek()` reds test 4;
  - removing the end path's `pause()` reds test 5;
  - reporting the element's time while pending reds test 10;
  - not clearing `pending` in `seek`'s `'seeked'` branch reds test 11 (G1);
  - applying `resumeAt` instead of `pending` in the metadata step reds test 11's `seek(5)` case
    (K1).

**Build lease (K6).** From inside `repos/khaotik-ui`, after Slice A merges:
`treehouse get --lease --lease-holder "builder-202-slice-b" -b feat/202-audioplayback-resume`,
based on Slice A's merge commit on `origin/main`. Commits land in khaotik-ui only; the builder
returns only that lease and reports any leftovers.

**Native check (Chrome and WebKit):** a scratch harness page outside the repo mounts the
component through the catalog's Vite and Svelte toolchain on a free port (KP5's approach), with
buttons that swap `src` and call `seek`:

1. Play `female.m4a`. At about 1.5 s, swap to the same file under a new query string with
   `resumeAt` from the last `ontime`. Expect: playing continues, every reported `currentTime`
   after the swap is `>= resumeAt - 0.05`, one element. Record whether the button label ever
   reads Play during the swap.
2. `seek(3)`: `ontime` reports `>= 2.95`.
3. 403 on load, and the 206-then-403 mid-stream case: record the `onmediaerror` kind, or a stall
   (no `error` for 10 s while `waiting`), in each browser. This measures what each engine
   exposes; it is not a claim of 403 detection.
4. Playwright's default autoplay policy cannot produce a blocked resume: record it as not
   exercised.

### 5.3 #201 first step: decision

**Extend `Player` additively. No `ReadLane`.** Grounds:

- `Player` already wraps `StoryPlayer` (`Player.svelte:421-439`), and `StoryPlayer` already draws
  a read lane:
  - `waveforms` keyed by scene id, with each recording at its scene's start
    (`StoryPlayer.svelte:86`, `:547-565`);
  - `audioEmphasis` (`:87`);
  - event spans at absolute `startMs` on typed lanes (`:30-35`, `:97`);
  - seek in seconds from the ruler, beats and read blocks (`:331-346`);
  - pointer scrub with `onScrubStart`/`onScrubEnd` (`:107-108`, `:351-369`);
  - `scale` zoom (`:94`).
- `Player` already maps the keys the design names: ←/→ beats, ↑/↓ scenes, Home/End, Space
  (`Player.svelte:230-264`; props `onNextBeat`, `onNextScene`, `onToStart`, `onToEnd`,
  `onTogglePlay`).
- What `Player` lacks is forwarding and host text, all optional props:
  - `waveforms`, `audioEmphasis`;
  - `onScrubStart`/`onScrubEnd`;
  - a per-scene `status` second line;
  - `itemNoun`;
  - a `transport` snippet;
  - `onSceneBreak`;
  - a `none` scene's tick.

  Alpine maps Engine playback segments into the composition-segment shape `Player` takes. Its
  docs say "verbatim" Engine 0.11.2 segments, so #201's own plan amends that wording.
- No external caller of `Player` exists (§3), so even a widened prop set breaks no one.

**All `Player` work, including the scrub forwarding, is #201's follow-on plan** (minor 4: the
forwarding has no consumer until that plan's lane exists). That plan carries these designer
rulings (answers note):

- **Scrub:** forward `onScrubStart`/`onScrubEnd`; the host updates the playhead on every move,
  and seeks or restarts once, on release. A cancelled drag is a release.
- **Slider keys:** the lane slider's ←/→ step (1 s, 10 s with Shift; `StoryPlayer.svelte:371-378`)
  versus §B5's per-line move.
- **`none` tick copy:** host-owned through the segment's `status`, with the kit default "Nothing
  to play." This replaces "Shorter than the timeline can express." (`StoryPlayer.svelte:587-588`)
  for that case only.
- **`durationMs: null` check:** verify whether Engine sends `durationMs: null` for takes-backed
  scenes.

## 6. Order

Slice A, then Slice B. Slice A creates `lib/media-offset.js`, and Slice B builds on Slice A's
merge commit and reuses the module unchanged (minor 3). Alpine P2 needs Slice A plus #201's
follow-on; P4 needs Slice B (and #157).

## 7. Risks and evidence limits

- **iPadOS WebKit is not measured by any kit step (unverified).** Playwright's WebKit on macOS
  is not iPadOS Safari. Unverified on device:
  - (a) that a `currentTime` set at `loadedmetadata` is honoured before audio starts, with no
    audible blip from 0;
  - (b) that `play()` on the reused element after a URL swap, or on a drag's `pointerup`, is
    allowed without a new tap;
  - (c) seek precision on the format Engine serves for reads. That format is unknown here: AAC is
    measured, and MP3 VBR seek drift is a known class, not measured.

  The kit cannot run an iPad. The device evidence is Alpine's P2.M and P4.M, with the steps in
  §7.1 added (M7). A failure there comes back to the kit lead.
- **A 403 is not identifiable from the element.** On load it surfaces as code 4 (indistinguishable
  from an unsupported format); mid-stream it is likely code 2 or a stall, unmeasured until native
  steps A7 and B3. The kit reports the code's kind. The host's single silent retry is the policy.
- **`elapsedMs` during a pending offset** means "requested", not "measured", for that window
  only. A host that treated `elapsedMs > 0` as "started" would misread it; no in-kit caller does
  (§3).
- **`timeupdate` cadence** (about 250 ms) bounds heading and line-change precision on both
  surfaces. This is not a defect; it is stated so no one builds on finer resolution.
- **The `seek` component export is new to the kit** (no instance export exists today). Slice B's
  stop condition covers a declaration generator that cannot emit it.

### 7.1 Device steps for Alpine's manual checks (M7; the lead relays them)

Add to **P2.M** (macOS Safari and iPadOS Safari, mock build, a read-backed scene), recording
pass/fail per step:

1. **Pause and resume:** play; at about 3 s press Space (iPad: tap Pause); press Space again.
   Audio resumes within about 0.5 s of where it paused, with no audible restart from the start of
   the read.
2. **Line moves:** while playing, press → twice and ← once. Each press moves one line, and audio
   continues from that line with no restart from the read's start and no extra tap.
3. **Lane click:** while playing, click (iPad: tap) the lane inside the same read. Playback
   continues from that point.
4. **Drag:** while playing, drag the playhead within the read. It is silent during the drag, and
   on release it plays from the release point with no extra tap. Repeat across a scene boundary
   (release in the next scene). Repeat while paused: it stays paused at the release point.
5. Record the audio format the mock serves for reads.

Add to **P4.M** (iPadOS Safari and macOS Safari, mock build, shared page):

1. **Pause and resume:** Pause at about 3 s, then Play. Audio resumes within about 0.5 s of the
   pause point.
2. **Scene link:** while playing, activate a scene link. Playback continues from that scene's
   start.
3. **URL refresh:** with the mock's `urlExpiresAt` set to expire during playback (the mechanism
   is Alpine's to name), let a refresh happen while playing. Expect: audio continues from the
   same point with no tap, and no audible jump back to 0. If the mock cannot force an expiry
   during playback, record this step as **not exercisable**, never as a pass.
4. **Blocked resume:** if the browser refuses the resume `play()`, the designer's status line
   appears, and Play resumes from the shown time. If a refusal cannot be forced, record this
   path as **not exercisable**, never as a pass.
5. Record the audio format the mock serves for the shared page's recording.

Rules for both lists (K5):

- The recording includes audio. For each resume, line move, click, drag, scene link and refresh,
  the tester listens for the read's opening words: hearing them where the step expects a
  mid-read continuation is a restart from 0, and the step fails.
- A step whose condition cannot be forced is recorded as **not exercisable**, with the reason;
  it never counts as a pass.
- Devices are macOS Safari and iPadOS Safari only. No iPhone and no phone-width step: K ruled
  phone out of scope (§8).

Output: device, OS and browser versions, pass/fail/not exercisable per step, the served audio
format, and the recording with audio, in the slice's PR.

## 8. Out of scope

- A pause on the owner (pause is stop plus resume at an offset), playback rate, preloading or
  cross-item gapless beyond KP3.
- `#t=` media fragments (ruled out in #210).
- Media-error kinds on the owner: Alpine's Player retries once on any failure (§B2.5), so
  `onerror`'s safe copy is enough.
- A stall timeout on either surface (§4.3, minor 8).
- All `Player` work (§5.3), any `ReadLane`, and Alpine's own state, copy and retry logic,
  including the refused-resume copy (designer Q2).
- Narrowing the `./components/svelte/*` wildcard (§4).
- Download controls, phone width (K's scope ruling), VoiceOver behaviour.

## 9. Open questions

None for the designer or K. The three questions in revision 1 are answered in the designer's note
(`4c2bacc`) and carried in §1 and §5.3.

## 10. Red-team findings and resolutions

| Finding | Resolution | Where |
|---|---|---|
| C1 | One metadata step: offset applied (or the `'end'` path entered) before the only publish, with no host code after the `live()` check. One handler per event name. | §4.1 "One metadata step"; tests A3, A11, A8c; controls |
| M1 | `progress()` and the `play`/`from(0)` busy updates report the pending offset; `after()` stays 0 by design. | §4.1 "`elapsedMs` while…"; test A12 |
| M2 | Per-`src` token on every listener, settlement and the metadata step; callbacks run last; `ontime` only from events. | §4.2 "Element and identity", "`ontime`"; tests B4, B6, B7 |
| M3 | `AbortError` and stale settlements ignored for both resume and `toggle`. | §4.2 "Play-promise settlement"; test B7 |
| M4 | The end path pauses and rewinds the element. | §4.2 "The end path"; test B5 |
| M5 | `src` → `''`: pause, remove the attribute, `load()`. | §4.2 "The `src` effect"; test B9 |
| M6 | While pending, `timeupdate` reports `resumeAt`. | §4.2 "Reported time…"; test B10 |
| M7 | Device steps for P2.M and P4.M, relayed to Alpine. | §7.1 |
| M8 | `play()` right after the swap, offset at metadata. | §4.2 "The `src` effect" step 4; test B2 |
| Minor 1 | `ReturnType<typeof kit.AudioPlayback>['seek']`; svelte2tsx stop condition kept. | §5.2 Files, Acceptance |
| Minor 2 | No explicit entry; stated as reachable through the wildcard and unsupported. | §4 |
| Minor 3 | Slice A creates the module; Slice B follows Slice A. | §4, §5.1, §5.2, §6 |
| Minor 4 | Player scrub forwarding moved to #201's follow-on. | §5.3 |
| Minor 5 | Hosts clamp to `durationMs`; documented. | §4.1 "The `'end'` path" |
| Minor 6 | `'end'` publish order specified and asserted. | §4.1; test A4 |
| Minor 7 | `playing` held at the resume intent; an identical URL is not a swap. | §4.2; test B2 |
| Minor 8 | Stall policy out of scope, measured natively. | §4.3; native A7, B3 |
| Missed mutation, owner test 8 | A subscriber calling `play('b')` on the seek's snapshot. | test A8c |
| Missed mutation, Slice B test 2 | Exactly one `src` set per change. | test B2 |

### 10.1 Plan review of revision 2, and resolutions

| Item | Resolution | Where |
|---|---|---|
| G1 (Critical) | On both surfaces, `seek`'s `'seeked'` and `'end'` branches clear the pending offset before any publish, hook or callback; a `'seeked'` seek publishes the measured position. New red tests and causal controls on each surface. | §4.1 `seek(ms)` and "A seek supersedes…"; §4.2 `seek(seconds)`; §4.3; tests A13, B11; controls |
| K1 | The `AudioPlayback` metadata step applies the current pending offset (`pending`), not `resumeAt`. | §4.2 "The pending offset", `src` effect step 5; test B11 `seek(5)` case; control |
| K2 | After a `'seeked'` inside the pending window: the readout shows the measured time at once; `ontime` reports the measured time from the element's next `seeked`/`timeupdate`, never from `seek()`; the later metadata step changes nothing. | §4.2 "After a `'seeked'` inside the pending window"; test B11 |
| K3 | The builder records which test 11 sub-cases each control reds and which stay green. | §5.1 Acceptance |
| K4 | Tests A11 (a), (b), (d) and A8c are guarded only by the harness `load()` `readyState` reset; A11c and A13 are the ordering proof. | §5.1 "Evidence limit (K4)" |
| K5 | Device steps: recording with audio, listen for the read's opening words; P4.M records the served format; mock expiry and blocked resume recorded as not exercisable when they cannot be forced; no iPhone or phone-width step. | §7.1 |
| K6 | Each slice names its treehouse lease and branch in khaotik-ui; changed-line coverage reported with uncovered new lines listed. | §5.1 and §5.2 "Build lease (K6)" and Acceptance |
| Minor (uncommitted evidence) | Each khaos-home evidence path checked with `git ls-files`; all are committed and cited with their last commit. | §1 |
