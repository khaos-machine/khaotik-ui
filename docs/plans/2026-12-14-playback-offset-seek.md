# Plan: playback offset and seek model (#210, #202, #201 first step)

## 1. Sources

| Source | Revision |
|---|---|
| khaotik-ui `origin/main` (lib-0.226.0) | `5e7a1d4` |
| #210 KG-2 owner offset, with the kit lead's comment (offset on `play`, applied at metadata; seek on the playing item; no `#t=`) | issue thread read 2026-12-14 |
| #202 KR4 widened (resumeAt, elapsed, seek, media error), with the 2026-12-14 scope comment | issue thread read 2026-12-14 |
| #201 KR3, first step only (Player additive or `ReadLane`) | issue body read 2026-12-14 |
| khaos-home `docs/plans/2026-12-14-alpine114-scenes-and-player-plan.md` (§3 Kit, §5, §6, P2, P4) | `0470aa7` |
| khaos-home `docs/plans/2026-12-14-alpine-phase2-phase4-design.md` (§B2, §B4.4, §B5, §B6, §E KR3/KR4) | `46f5757` |
| KP3 review evidence: khaos-home `docs/plans/evidence/2026-12-14-kit-kp3-review/`, `-kp3-fix/`, `-kp3-rereview/` | uncommitted evidence dirs in khaos-home, read 2026-12-14 |
| KP5 native evidence (Chrome 158 and WebKit 26.0): `docs/plans/evidence/2026-12-14-kit-kp5-review/native/` | same |

Rulings carried (kit lead, quoted in #210): "an explicit offset on the owner's `play`, applied
once metadata has loaded, plus a seek on the playing item. Designed together with #202 so the
two share one model." #202: "Design one offset and seek model shared by the owner and
`AudioPlayback`, not two. It must keep KP3's one-element and re-entrancy guarantees (#187)."
No `#t=` fragments.

## 2. Problem

Alpine #114 P2 and P4 are gated on the kit:

- **P2 (Player)** plays the story on the shared owner. Pause must resume mid-read, ←/→ must move
  line by line inside one read, and the lane must scrub. The owner can only start an item at 0
  (`lib/playback.js:171`, `:197`), and has no seek.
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
- **`Player`**: `apps/catalog/src/fixtures.js:80`, `player.test.js`, `player-touch.test.js`.
  Outside the kit: none found.

Every addition below is an optional argument, option, prop, callback or new method. Omitting it
gives today's behaviour, except one internal change named in §5.2 (one element per
`AudioPlayback` instance), which no caller can observe through props.

## 4. The model (one rule, two surfaces)

**One rule**, in a new internal module `components/svelte/lib/media-offset.js` (no package
entry, no barrel export, so no export-count or catalog change):

```js
/** Throws RangeError unless value is a finite number >= 0. */
export function checkOffset(value, name)
/**
 * Put `media` at `seconds`. Returns:
 * 'pending' — metadata not loaded (readyState < HAVE_METADATA); the caller re-applies at `loadedmetadata`;
 * 'end'     — duration known and seconds >= duration; media untouched; the caller runs its natural-end path;
 * 'seeked'  — media.currentTime set.
 */
export function applyOffset(media, seconds)
```

Both the owner and `AudioPlayback` use it, so an offset means the same thing on both: validated,
deferred to metadata, at-or-past-end is a natural end, otherwise a seek. Units follow each
surface's existing convention: the owner speaks milliseconds (`elapsedMs`, `gapMs`), components
speak seconds (`Player` `onSeek`, `AudioPlayback`'s scrubber).

### 4.1 Owner API (additive; `lib/playback.js`, generated `lib/playback.d.ts`)

```ts
play(id, url, { label?, noun?, startMs?: number }): Promise<void>
playSequence(items, { ...existing, startMs?: number }): Promise<void>   // offset for items[0] only
seek(ms: number): boolean                                                // new
```

- `startMs` (default 0): the attempt applies it at `loadedmetadata` through `applyOffset`.
  `play()` is still called immediately after `src` is set, as today, so the first play stays in
  the gesture's call stack. While the offset is pending, the snapshot's `elapsedMs` is the
  requested offset (doc in `lib/types.js:104` updated: "measured elapsed time; while a requested
  offset is pending, that offset"), so a host's playhead does not flash to 0.
- `playSequence` `startMs` applies to `items[0]` only. If `items[0]` is skipped (no URL), the
  offset is discarded; the next item starts at 0. The host slices the list to start mid-story
  (no `startIndex`).
- `seek(ms)`: applies to the live attempt only. Returns `true` when applied or queued (before
  metadata, it replaces the pending offset: latest wins); `false` and touches nothing when there
  is no live attempt (stopped, error, unavailable, resolving a URL, in a gap, disposed). The
  host restarts with `playSequence(slice, { startMs })` on `false`.
- **Pause is stop plus resume.** The owner gains no pause: Pause records `state.elapsedMs` and
  stops; Play calls `playSequence(slice, { startMs })`. `play` with the active id still toggles
  to stop (unchanged); a move inside the playing item is `seek`, not `play`.
- Invalid `startMs` or `seek` argument (negative, NaN, ±Infinity, non-number): `RangeError`
  **synchronously, before any takeover**, as `gapMs` already does (`playback.js:200`). `play`
  gets a synchronous validation wrapper around its existing async body; its declared return type
  is unchanged.

### 4.2 `AudioPlayback` API (additive)

```js
resumeAt?: number                                   // seconds; read untracked, applied once per `src` change
ontime?: (seconds: number) => void                  // on timeupdate and after a seek/resume lands
onmediaerror?: (kind: 'network' | 'source' | 'decode' | 'blocked' | 'unknown') => void
export function seek(seconds: number): boolean      // via bind:this
```

- **`resumeAt`** given with a `src` change: the new clip is placed at `resumeAt` through
  `applyOffset` at `loadedmetadata`, and plays if the old clip was playing **or** was stopped by
  a media error while playing (the 403-mid-stream case). Without `resumeAt`, today's reset (0,
  paused). Changing `resumeAt` alone does nothing (`untrack`).
- **`ontime(seconds)`**: the host derives the heading and its next `resumeAt` from it.
- **`seek(seconds)`**: same rule as the owner: queued before metadata, `'end'` runs the existing
  `ended` reset, returns `false` with no `src` or after an error. The existing scrubber handler
  named `seek` (`AudioPlayback.svelte:79`) is renamed `scrub` so the export can take the name.
- **`onmediaerror(kind)`**: from the current `src`'s `error` event only, mapped from
  `MediaError.code`: 2 → `network`, 4 → `source` (unsupported **or** unreachable: a 403 on load
  lands here; the element cannot tell them apart), 3 → `decode`, anything else → `unknown`. A
  resume's `play()` rejected with `NotAllowedError` → `blocked`; the clip stays paused at
  `resumeAt` with Play **enabled**, so the listener's next tap resumes. Any other resume
  rejection → `unknown` plus the existing error path (disabled, dash). The kit never claims
  "expired"; Alpine's one silent re-read and retry (design §B2.5, §B4.4) is host policy.

### 4.3 Interaction with KP3's binding guarantees

| Guarantee / case | Rule |
|---|---|
| Attempt identity around metadata | The pending offset lives on the attempt object (`current` in `attempt`, `playback.js:121`). The offset handler is registered through the existing `on()` wrapper, so it runs only while `active === current && !disposed` and is removed by `release()`. A stale `loadedmetadata` from an earlier attempt can never seek the shared element under a newer attempt. |
| Identity around seek | `seek` reads `active` once, checks it is live, writes `currentTime`, then publishes the snapshot. Nothing touches media after the snapshot publish, because subscribers may stop or replace (the #187 rule). |
| Natural end from an offset | `'end'` calls the attempt's existing `ended` handler path once: `stop` for a single play, `after(index)` for a sequence (gap, `gapAfter`, next item, all with their existing re-checks). `release()` inside that path detaches listeners, so a later native `ended` cannot double-advance. |
| Cancel during a pending seek | `stop`/`play`/`playSequence`/`dispose` already call `release()`, which nulls `active` first (`playback.js:87-96`); the pending offset dies with its attempt. |
| Seek past the end | As natural end above; the next item starts at 0 after its gap. |
| Expired URL during a seek | The seek's range request fails, the element fires `error`, and the existing handler (`playback.js:146-149`) releases and reports once (`state: 'error'` or `onerror`). `elapsedMs` keeps the seek target (the error path does not reset it), so the host retries with a refreshed URL and `startMs: state.elapsedMs` on the same element. |
| One element | No new element anywhere in the owner. `AudioPlayback` moves from one element per `src` to one per instance (§5.2), the same `src`-swap model KP3 uses. |
| Re-entrant host code | `seek` and the offset path add no host callback of their own; the only host code they can reach is the existing `ended` path and snapshot subscribers, whose re-checks are reused unchanged. |

## 5. Slices

Each slice is one PR with a version bump and `CHANGELOG.md` entry
(`docs/design/changing-the-kit.md` §4), red test first, all gates
(`TOOLS.md`, "Required validation"), changed-line coverage reported. Native checks reuse the KP3
`native.mjs` approach: `playwright-core` from `repos/khaos-cloud/app/node_modules` (read-only),
installed Chrome and WebKit, a fresh owned profile, a local static server on a free port (never
5173), the bundled `apps/catalog/public/samples/{female,male,neutral}.m4a`, and the script and log
kept in a khaos-home evidence directory, not in the kit. `playbackRate` acceleration is allowed
for sequence runs and stated; it is off for offset precision checks.

### 5.1 Slice A: owner offset and seek (#210) plus Player scrub forwarding (#201 fold-in)

**Failing tests first** (`apps/catalog/src/playback.test.js`, new describe "offsets and seeks on
the one owner (#210)", using the existing `harness()`; red because `startMs` is ignored and
`seek` does not exist):

1. `play('a', url, {startMs: 2000})`: before `loadedmetadata` the element's `currentTime` is 0
   and `elapsedMs` is 2000; after it (duration 4.4, readyState 1) `currentTime` is 2.
2. Stale offset: play A at 2000, play B before A's metadata, replay A's **saved**
   `loadedmetadata` handler: B's `currentTime` untouched, snapshot id `b`.
3. Stop during a pending offset, replay the saved handler: `currentTime` 0, state stopped, no
   failure.
4. Offset at or past duration: single play ends stopped; in a sequence the next item advances
   after its gap exactly once; a later native `ended` adds nothing.
5. `playSequence` `startMs` reaches `items[0]` only; with `items[0]` skipped, the next item starts
   at 0.
6. `seek(3000)` while playing sets `currentTime` 3 and `elapsedMs` 3000, returns `true`; during a
   gap, a pending `resolveUrl`, stopped and disposed it returns `false` and touches nothing;
   before metadata it replaces the pending offset.
7. Seek then `error`: one `onerror`, state error, `elapsedMs` 3000, no advance; a retry with
   `startMs: state.elapsedMs` plays on the same element.
8. Re-entrancy: a subscriber that stops on the seek's snapshot leaves the element released and
   no later callback fires; a host replacing playback inside `gapAfter` reached by a past-end
   seek keeps the replacement as current (mirrors `playback.test.js:689`).
9. `RangeError` synchronously for invalid `startMs` on `play` and `playSequence`, and for
   `seek`; a running sequence is not cancelled by the invalid call.
10. `createAudio` is called once across all of the above in one owner.

Plus `apps/catalog/src/components/player.test.js`: a pointer scrub on the timeline reports
`onScrubStart` then `onScrubEnd` through `Player` (red: `Player` drops them;
`Player.svelte:421-439` does not pass them to `StoryPlayer`, which fires them,
`StoryPlayer.svelte:358,368`).

**Files:** `components/svelte/lib/media-offset.js` (new), `components/svelte/lib/playback.js`,
`components/svelte/lib/playback.d.ts` and any `lib/media-offset.d.ts` (generated by
`npm run build-types`, never hand-edited), `components/svelte/lib/types.js` (the `elapsedMs`
line), `components/svelte/Player.svelte` (two optional props forwarded) and its generated
`.svelte.d.ts`, `scripts/check-consumer.mjs` (probe `startMs` on `play` and `playSequence`, and
`seek(): boolean`), `docs/using-the-library.md` (owner section: offset, seek, pause as
stop-and-resume), the two test files, `package.json`, `CHANGELOG.md`.

**Acceptance (reviewer checks):**

- The ten owner tests and the Player test fail on `5e7a1d4` and pass on the candidate (both runs
  recorded).
- Every existing `playback.test.js` and `CastWorkspace`/Perform test passes unchanged.
- `git diff` shows no change to existing parameter names or defaults in `play`/`playSequence`,
  and `check-types` and `check-consumer` are green.
- Causal controls: removing the `live()` guard from the offset handler reds test 2; letting the
  past-end path skip `release()` reds test 4.

**Native check (Chrome and WebKit), one owner, record created-element count, events and
`currentTime`:**

1. `play` with `startMs: 2000` on `female.m4a` (4.46 s): first `playing` and every `timeupdate`
   report `currentTime >= 1.95` (no audible start from 0, measured by reported position).
2. `seek(3000)` while playing: the next `timeupdate` is `>= 2.95`.
3. `playSequence([l1, l2], {startMs: 1500, gapMs: 200})`: l1 starts `>= 1.45`, l2 starts below
   0.2.
4. `seek(10000)` mid-sequence: one advance after the gap, one `onend` at the list's end.
5. `stop()` right after `play` with `startMs`: paused, `src` removed, no later seek.
6. A URL answering 403: one error, state error. Mid-stream 403: the server answers the first
   request with a 206 partial range, then 403 on the next range; record the `MediaError` code and
   that one error was reported with `elapsedMs` kept. If a browser fetches the whole file in one
   request, record "not reproduced", not a pass.
7. Elements created over the run: 1.

### 5.2 Slice B: `AudioPlayback` resumeAt, elapsed, seek, media error (#202)

**Failing tests first** (`apps/catalog/src/components/AudioPlayback.test.js`; `FakeAudio` gains
`readyState`, `error`, `removeAttribute`, `load`; red because none of the props or the export
exist and each swap makes a new element):

1. One element per instance: after a `src` rerender `made.length` is 1, and an `error` from the
   old clip's listeners does not disable the new clip. **This changes the existing assertion at
   `AudioPlayback.test.js:43`** from two elements to one; its behavioural claim (the new clip
   stays playable) is kept.
2. Playing clip, rerender with a new `src` and `resumeAt: 12`: after `loadedmetadata`,
   `currentTime` is 12 and `play()` was called on the same element. A paused clip is placed, not
   played. No `resumeAt`: reset to 0 and paused, as today.
3. A media error while playing, then a swap with `resumeAt`: plays.
4. `ontime` reports seconds on `timeupdate` and after a seek lands.
5. `seek(3)` sets `currentTime`; before metadata it is applied at `loadedmetadata`; past the
   duration it runs the `ended` reset; with no `src` it returns `false`.
6. `onmediaerror`: codes 2, 3, 4 and none map to `network`, `decode`, `source`, `unknown`; the
   old clip's error is never reported.
7. A resume `play()` rejected with `NotAllowedError`: `blocked`, Play enabled, paused at
   `resumeAt`. Any other rejection: `unknown` and the error state.
8. Changing `resumeAt` without `src` does not seek.

**Files:** `components/svelte/AudioPlayback.svelte` (one lazily created element per instance;
per-`src` `AbortController` as now; swap `src` without emptying it; on destroy abort, pause,
`removeAttribute('src')`, `load()`, as the owner's `release()`; the props, callbacks and export
above), its generated `.svelte.d.ts`, `apps/catalog/src/fixtures.js` (an `AudioPlayback` example
with `resumeAt` on a bundled sample), the test file, `scripts/check-consumer.mjs` (the new props
and the `seek` export typed through `ComponentExports`), `package.json`, `CHANGELOG.md`.

**Acceptance:**

- The eight tests red on `5e7a1d4`, green on the candidate.
- The eight in-kit callers (§3) compile and their tests pass untouched.
- The generated declaration carries `seek` as a component export. If `build-types`
  (`svelte2tsx` `emitDts`) cannot emit an instance export, stop and return to the planner; do not
  hand-edit a declaration.
- The comment's original defect (a stale `error` marking the next clip broken,
  `AudioPlayback.svelte:37-40`) stays covered by test 1.

**Native check (Chrome and WebKit):** a scratch harness page outside the repo mounts the
component through the catalog's Vite and Svelte toolchain on a free port (KP5's approach), with
buttons that swap `src` and call `seek`:

1. Play `female.m4a`; at about 1.5 s swap to the same file under a new query string with
   `resumeAt` from the last `ontime`: playing continues, every reported `currentTime` after the
   swap is `>= resumeAt - 0.05`, one element.
2. `seek(3)`: `ontime` reports `>= 2.95`.
3. 403 on load, and the 206-then-403 mid-stream case: record the `onmediaerror` kind in each
   browser. This is the measurement of what each engine exposes, not a claim of 403 detection.
4. A blocked resume cannot be produced by Playwright's default autoplay policy: record it as not
   exercised.

### 5.3 #201 first step: decision

**Extend `Player` additively. No `ReadLane`.** Grounds:

- `Player` already wraps `StoryPlayer` (`Player.svelte:421-439`), and `StoryPlayer` already draws
  a read lane: `waveforms` keyed by scene id with each recording at its scene's start
  (`StoryPlayer.svelte:86`, `:547-565`), `audioEmphasis` (`:87`), event spans at absolute
  `startMs` on typed lanes (`:30-35`, `:97`), seek in seconds from the ruler, beats and read
  blocks (`:331-346`), pointer scrub with `onScrubStart`/`onScrubEnd` (`:107-108`, `:351-369`), and
  `scale` zoom (`:94`).
- `Player` already maps the keys the design names: ←/→ beats, ↑/↓ scenes, Home/End, Space
  (`Player.svelte:230-264`; props `onNextBeat`, `onNextScene`, `onToStart`, `onToEnd`,
  `onTogglePlay`).
- What `Player` lacks is forwarding and host text, all optional props: `waveforms`,
  `audioEmphasis`, `onScrubStart`/`onScrubEnd`, a per-scene `status` second line, `itemNoun`, a
  `transport` snippet, `onSceneBreak`, and a `none` scene's tick. That last one needs copy: a
  `durationMs: 0` scene today announces "Shorter than the timeline can express."
  (`StoryPlayer.svelte:587-588`), which claims a measurement a `none` scene does not have.
  Alpine maps Engine playback segments into the composition-segment shape `Player` takes; its
  docs say "verbatim" Engine 0.11.2 segments, so #201's own plan amends that wording.
- No external caller of `Player` exists (§3), so even a widened prop set breaks no one.

**Folded into this plan:** only what the offset model needs: forwarding `onScrubStart` and
`onScrubEnd` (Slice A), so a host can seek within an item on every move and restart across an
item boundary on release. Everything else listed above is #201's own follow-on plan.

## 6. Order

Slice A and Slice B are independent and may land in either order. Alpine P2 needs Slice A plus
#201's follow-on; P4 needs Slice B (and #157).

## 7. Risks and evidence limits

- **iPadOS WebKit is not measured by any step here (unverified).** Playwright's WebKit on macOS
  is not iPadOS Safari. Unverified on device: (a) that a `currentTime` set at `loadedmetadata` is
  honoured before playback starts, with no audible blip from 0; (b) that `play()` on the reused
  element after a URL swap is allowed without a new gesture (element reuse is the mitigation,
  matching KP3); (c) seek precision on the format Engine serves for reads (unknown here; AAC is
  measured, MP3 VBR seek drift is a known class, not measured). Alpine's manual checks P2.M and
  P4.M are the device evidence; a failure there comes back to the kit lead.
- **A 403 is not identifiable from the element.** On load it surfaces as code 4 (indistinguishable
  from an unsupported format), mid-stream likely as code 2 (unmeasured until Slice A/B native
  step 6/3). The kit reports the code's kind; the host's single silent retry is the policy.
- **`elapsedMs` during a pending offset** changes meaning from "measured" to "requested" for that
  window only. A host that treated `elapsedMs > 0` as "started" would misread it; no in-kit
  caller does (§3).
- **`timeupdate` cadence** (about 250 ms) bounds heading and line-change precision on both
  surfaces. Not a defect; stated so no one builds on finer resolution.
- **The `seek` component export is new to the kit** (no instance export exists today). Slice B's
  stop condition covers a declaration generator that cannot emit it.

## 8. Out of scope

- A pause on the owner (pause is stop plus resume at an offset), playback rate, preloading or
  cross-item gapless beyond KP3.
- `#t=` media fragments (ruled out in #210).
- Media-error kinds on the owner: Alpine's Player retries once on any failure (§B2.5), so
  `onerror`'s safe copy is enough.
- #201's remaining Player work (§5.3), any `ReadLane`, and Alpine's own state, copy and retry
  logic.
- Download controls, phone width (K's scope ruling), VoiceOver behaviour.

## 9. Open questions (designer or K only)

1. **Designer:** while the storyteller drags the lane's playhead, does audio follow each position
   (a seek per move), or pause and resume from the release point? The kit supports both through
   `seek` and `onScrubStart`/`onScrubEnd`; the choice is interaction design.
2. **Designer:** the shared page's copy when the browser refuses the automatic resume after a
   URL refresh (`onmediaerror('blocked')`, Play left enabled at the playhead).
3. **Designer (carried to #201's plan):** the accessible copy for a `none` scene's tick, which
   must not reuse "Shorter than the timeline can express."
