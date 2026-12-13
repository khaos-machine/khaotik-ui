# Perform Lines Kit release 1 implementation plan

**Goal:** Supply the four Kit contracts needed by Alpine Perform's listen-and-choose slice, without adopting them in an app.
**Architecture:** Extend `DataTable` and the existing `createPlayback` owner; add thin controlled `TransportStrip` and `TakeStack` compositions. Hosts own identities, order, URL freshness, words, and actions; the Kit owns reusable presentation, media lifecycle, and local keyboard mechanics.
**Tech stack:** Existing Svelte 5, JavaScript/JSDoc, generated TypeScript declarations, Vitest/testing-library, semantic tokens and Phosphor icons. No new dependency.

## Authority, baseline, and boundaries

- Work items: khaotik-ui **KP2 #186, KP3 #187, KP4 #188, KP5 #189**, release 1 only; downstream target is khaos-alpine #107 slice A, desktop/tablet web, not phone.
- Definition: khaos-home `docs/plans/2026-12-13-alpine-perform-lines-plan.md` at **1458489fa29a5cfd3b0f5d1620e3d2eee0b104a7**, especially §§1–6, A.7, §§11–16. The supplied `approved-plan.md` matches that committed file's blob **5ae28717ad7a2aa3fa956760c5e59fa0cf0945ed**. Its embedded “uncommitted” drafting header is historical; the cited commit is the approved artifact.
- Definition sources carried by that plan: `docs/plans/evidence/2026-12-13-alpine-perform-lines/design.md` rev 2 and `product-signoff.md` at Home `067dda4`; product addendum at `04b9fea`; `design-open-items.md` at `16ce4b9`, with product's quoted wording winning. Read design §§3–4, 9–12, 14 for these parts. **Latest approved §6 wins** the design's older scroll-stop, optional-follow, and broader inventory proposals.
- Filed acceptance: parent job `kit-perform-kp.VXAmk5/{KP2,KP3,KP4,KP5}.md`, `issue-plan.json`, `filed-issues.jsonl` (uncommitted dispatch evidence). Read back all four live issues on 2026-12-13: OPEN, acceptance matches the supplied files. The sections below map that acceptance to checks rather than redefine product intent.
- Kit inspected at **796d32c3d754e48bbfa39bce5a39c8dda2be0384**, tree **a87c32067a054652d6aa50b39c27f263fbd5ea06**, clean branch `docs/perform-release1-kit-plan`, own Treehouse Kit3. Manifest says 0.219.0; GitHub `lib-0.219.0` is a published, non-draft release. This is source/release metadata evidence, not a new npm-byte verification.
- Execution guidance: native Home `.pi/agents/planner.md`; Home root `/Users/k/Projects/khaos-home` for canonical roles and `clean-architecture`, `kiss`, `svelte-core-bestpractices`; Kit `AGENTS.md`, `RULES.md`, `TOOLS.md`, subtree guide, Svelte skill and designer change guide. Child roles own implementation. Parent dispatches red-team/plan-review and independent implementation review; this artifact claims none of those verdicts.
- Relayed start order: **“start build track now”**, red-first, independent reviewer on exact head before each PR, green CI merge, max two actual machine-wide heavy jobs. This is execution of accepted definition, not another product/design approval checkpoint. Changed intent/scope or interaction goes through the lead to its existing owner, not a new workflow.
- **No direct K release confirmation received here: hold every tag/publish.** Parent owns review dispatch, release consent, release execution and safe lease return. The planning task writes only this new document, commits and normally pushes its branch; no PR.

Out: KP1, KP6/7/8, standalone KP9, KP10/11/12, #179, a new phase, Engine/provider work, real customer media, paid calls, Alpine adoption. Caption is a prop on KP4/KP5. No multi-select, new legacy busy/closed-role semantics, pinned Mark redesign, scroll-stop behavior, autoplay, take writes or Engine decoding.

## Source facts and read set

All Kit references in this section are at the baseline above; builders re-read on their actual base.

| Owner/source | Consequence for the smallest complete change |
| --- | --- |
| `components/svelte/DataTable.svelte`: props, `reveal`, `focus`, window, `cellControls`, both row branches; `lib/table.js` | Existing `selected` drives roving navigation; `reveal()` scrolls **and focuses**, and public `focus()` deliberately promises actual focus. Fixed/coarse and measured/wrapped offsets differ. Current following must not call either focus path or select a row. |
| `components/svelte/lib/playback.js`, `playback.d.ts`, `lib/types.js`/`types.d.ts`; `apps/catalog/src/playback.test.js` | Audio is lazy but currently created per play. `active` identity already guards listeners and promises. Stale fulfillment currently pauses its old element: unsafe when that element becomes the new attempt's element. Existing tests assume separate elements and need causal per-play handles on one element, not deleted coverage. |
| `PlayToggle.svelte`/declaration, `Button.svelte`, `StatusPill.svelte`, `RenderMark.svelte` | PlayToggle accepts snapshot/callbacks, no URL/player; it hard-codes “sample” in names and no-media copy. Add optional host play/stop names and host unavailable explanation for takes, preserving existing sample defaults. Button already provides focusable aria-disabled activation guards; its children supply the name. |
| `TakeList.svelte`; `VoiceStudio.svelte`, `SoundStudio.svelte`, `LineInspector.svelte`, `DialogueInspector.svelte`, `SceneReads.svelte` | Legacy TakeList owns per-row AudioPlayback views and has shipped callers; leave its API and consumers intact. TakeStack is additive, not a rename or forced migration. |
| `CastBar.svelte`, `CastTable.svelte`, `CastingSummary.svelte`, `VoiceBrowser.svelte`; `apps/catalog/src/components/cast/CastWorkspaceFixture.svelte` | Preserve sample glyphs and the existing fixture's owner lifecycle, explicit stop on exit, subscribe/unsubscribe/dispose. These are regression readers, not product adoption work. |
| `components/svelte/index.js`, `package.json`, `scripts/build-types.mjs`, `scripts/check-consumer.mjs` | Playback has its own typed export. New components use existing barrel/wildcard paths. Generate declarations; consumer gate exercises named and namespace imports, empty props, prop docs, JS evaluation and a packed fresh consumer. No parallel player entry. |
| `apps/catalog/src/fixtures.js`, `taxonomy.js`, `editor/props-schema.js`, `editor/props-schema.test.js`, `editor/props-typedef-parity.test.js`, `props-optionality.test.js`, `fixtures.test.js` | Fixtures are the actual registry, not `editor/registry.js` (authored documents). Placement scanner expects literal `name`, `section`, `group` before nested example objects. Runtime props schemas derive from JSDoc and glob source. Opaque snapshots/actions may require exact expected-list updates, not a second manifest/parser. |
| `scripts/check-catalog-coverage.sh`, `check-taxonomy.mjs`, `check-export-count.mjs`, `.github/workflows/gates.yml` | A fixture name alone is insufficient: import and mount the real export. Keep scanner-friendly field order. Existing optional-prop guard understands instance exports such as `focus`; do not resurrect #175's false-positive required-prop scan or relax unrelated gates. |

Read applicable `docs/decisions.md` entries D50/D52–D57/D59/D61/D62/D64/D74 and current root invariants. No new token/value or decision-register edit is expected. Do not turn the broad Home constitution's Vue examples into a Vue dependency or invent lint commands absent from this child's configured gates.

## Dependencies and PR order (recommendation)

```mermaid
flowchart LR
  KP2["KP2 #186 current row"] --> R["One release-1 candidate"]
  KP4["KP4 #188 controlled transport"] --> R
  KP3["KP3 #187 existing owner sequence"] --> KP5["KP5 #189 TakeStack + local integration"]
  KP5 --> R
  R --> K["Direct K consent: one lib-* release"]
  K --> A["Alpine A: all four + its other gates"]
```

Prepare KP2, KP4 and KP3 independently; neither KP2 nor KP4 needs a sequence implementation. Recommended landing order **KP2 → KP4 → KP3 → KP5**, with KP3's higher-risk lifecycle work starting alongside ready independent work when capacity permits. KP5's view tests can be prepared against the existing snapshot owner; its final shared-owner sequence proof follows KP3.

Use four narrow product PRs, one per issue. Serialize integration of common `fixtures.js`, consumer probes, docs roster, generated barrel/types, version and changelog; don't dispatch overlapping writers against these global files. Each PR starts from verified merged source, includes the required `package.json`/`package-lock.json` version and `CHANGELOG.md` bump, and is independently green. Choose its next version from actual merged manifests/tags then, not a guessed number here. Unpublished intermediate version bumps do **not** require intermediate tags. After all four admitted parts land, the parent may release the final merged version once, only with direct K confirmation. No secret/intermediate publish and no SemVer condition based on hypothetical broken sources. This sequence has no measured rule tension.

For each outcome below: (1) write the named red witness, (2) run it against unchanged relevant source and seal the tests-only patch externally, (3) implement the bounded owner change, (4) prove green plus causal controls, (5) integrate packaging/fixtures/version and all configured gates, (6) independent exact-head review before PR, then green CI merge. Commit/push only green deliverable source; the red witness is an external patch, not a failing branch commit.

## Outcome 1 — KP2 #186: current follows without taking focus

**First red:** add `current follows offscreen without moving DOM focus or selection` in `apps/catalog/src/components/DataTable.test.js`. Focus a real row (and separately a nested cell control), hold selection there, rerender `current` to a distant row with zero overscan. Assert new current rendered and scroll changed, exactly one `aria-current="true"`, old node still `document.activeElement`, selected id/aria-selected unchanged, no select/open/space callback. Baseline lacks current/reveal behavior. Native geometry below must independently prove actual visibility.

**Mechanism:** optional `current?: string`, default absent, resolves through the existing host `rowKey` and displayed item model; mark independent of selection fill and focus ring. Factor a private scroll-only reveal out of focusful `reveal`, preserving public `focus()` and keyboard behavior. Keep the focused body row/control's actual DOM node mounted when the current window moves away: retain that one row in addition to the viewport, not the whole intervening range, duplicate rows, a focus call after removal, or an unvirtualized table. Track/release retention on genuine focus departure. Keep offsets/ARIA row indices honest for disjoint retained rows, grouping and measured height updates.

The design's “now playing” cue is in the **Play column**. Generic DataTable supplies current row semantics/neutral distinct mark and reveal only, not Engine/line/play vocabulary. The local host's existing cell snippet draws the Play-column cue from current identity; don't hide an inferred audio policy in a generic grid, or add a new Mark column. Preserve pinned-row current semantics without scrolling the body for a pinned current; unknown/filtered current never selects, clears filters or makes a false current mark. Removing current clears its mark without a scroll. Unchanged current does not yank a user's scroll back; the next changed current follows, with no scroll-stop latch/option.

**Checks:** fixed 24px, coarse minimum 32px, explicit taller rows, wrap/subtitle measured rows, sort/group/filter, current coinciding with selected, missing/current removed, pinned rows. Focus both inside and outside the grid remains untouched. Re-run existing focus/navigation, cell-control, pinned, loading/failed, busy, repeated-id and density tests. Targeted source-read check for distinct mark styling, then native browser visibility/focus proof, not jsdom-only CSS claims.

**Write:** `components/svelte/DataTable.svelte`; generated `DataTable.svelte.d.ts`; `apps/catalog/src/components/DataTable.test.js`, `cast-density.test.js`; current examples in `apps/catalog/src/fixtures.js`. `lib/table.js` and generated `table.d.ts` only if the pure window/retention arithmetic genuinely needs a shared helper; otherwise keep it private. Common PR files below apply.

## Outcome 2 — KP4 #188: controlled TransportStrip

**First red:** new `apps/catalog/src/components/TransportStrip.test.js`, `disabled transport stays focusable, explains why, and sends no action`: host label/name and reason visible, Tab reaches it, aria-disabled/describedby correct, click/Space/Enter produce zero callbacks. Initially the component/export is absent; seal that red, then retain the behavioral oracle after creation (a missing import alone is not final behavior proof).

**Mechanism:** new `TransportStrip.svelte` composing Button/Icon and existing status primitives. Host supplies play/stop labels and accessible names, playing/busy state, position text, elapsed display, skipped count, optional status word and caption, disabled reason and explicit callbacks. Use Button children/hidden supplementary text for full host names: Button does not forward an arbitrary aria-label prop. No owner creation, elapsed clock, inferred story order, network work or optimistic play state. Play is neutral, not a second gold primary. Caption is shared in meaning with TakeStack, not a new caption component.

**Checks:** idle/playing/busy, disabled with long reason, no media, zero/nonzero skips, stale status, long position, missing optional props and callbacks; controlled rerender changes all displays without inventing state. Mono elapsed, wrapping reason/caption, both themes, narrow tablet inspector context; no hover-only access.

**Write/create:** `components/svelte/TransportStrip.svelte`, generated `TransportStrip.svelte.d.ts`; `apps/catalog/src/components/TransportStrip.test.js`; register/import in `fixtures.js` under existing `components/media`, barrel `components/svelte/index.js`/generated `index.d.ts`, roster `docs/using-the-library.md`, consumer probe additions in `scripts/check-consumer.mjs`. No taxonomy group addition needed for a generic composition.

## Outcome 3 — KP3 #187: sequence on the one owner

**First red:** `one element across three sequence items and later single play` in `apps/catalog/src/playback.test.js`. Inject a factory spy and reusable fake audio with a **fresh deferred handle for each play call**. Resolve/complete three items then play a single; assert factory count **one**, src order, state ids and callbacks. Baseline has no sequence and cannot meet the lifetime count. Preserve zero elements before a gesture/subscription/import.

**Mechanism:** owner-scoped lazy audio retained across stop/retry/end and src swaps; per-run/attempt identity stays separate from element identity. Invalidate old work before pausing/releasing its source. Detach attempt listeners, clear timers, invalidate pending resolver/play handles on stop, replacement (both directions) and dispose; dispose finally releases references/subscribers. A stale play fulfillment/rejection **must not pause the shared element now owned by B**, change its src/state, advance or invoke B's terminal callback. Repeated item ids use run/attempt identity, never id equality; retain existing same-id single-play toggle semantics, but an explicit single replacing a sequence must cancel that sequence rather than accidentally advance it.

Keep `play(id,url,{label})`, stopped/busy/playing/error/unavailable snapshots, server-safe imports and sample defaults compatible. Add `playSequence(items,{gapMs,gapAfter?,resolveUrl,onadvance,onskip,onend,onerror})`; item carries host id/label, not Engine records, chosen-take policy or cast order. Resolve each next URL just in time, no prefetch. Host owns URL refresh/retry; never store URL in snapshots, logs or persistence. Add host noun/text for safe failures (takes say “line”/“take”, existing callers keep “sample”). Creating the element synchronously at first sequence gesture helps, but awaiting the **first async URL** can still lose Safari activation: no browser-unlock guarantee from construction alone.

Mechanical contract proposal for implementation/tests: zero-based item index; `gapAfter(i)` overrides `gapMs` after a successfully ended item before moving onward, no trailing gap, skipped entries introduce no own gap. `null`/blank URL skips once and reports its item; no fallback media. Busy snapshot names the resolving item, advance reports the successfully started item/index, onend once on natural exhaustion (including empty/all skipped), onerror once on resolver/factory/play/media failure then stop progression. Explicit cancellation is not natural onend/error. Document callback payloads and return promise behavior in JSDoc and consumer probe: sequence settles on terminal/cancellation with errors reported safely, no unhandled rejection. Invalid timing values and synchronous/rejected host resolver failures have explicit tested failure handling; don't expose native error messages/URLs.

**Causal matrix:** exact three-item order + later single and count; skip first/middle/last/all, empty list, null media; exact default/override/zero gap timing with fake timers; stop/replace/dispose during resolution, pending play and gap. Deliver saved old event handlers and old promise resolve/reject **after B has started on the same element**, asserting no additional pause/src/load/play/callback/state mutation. Repeat same id consecutively and across replacements; duplicate ended/error, error then rejected play, final ended then stop: terminal once. Exercise waiting/canplay/progress, finite/unknown durations, subscriptions/cleanup, errors with safe host noun and no URL. Keep prior regression assertions while replacing only their per-element assumptions. Local decoded-audio integration proves real media events and src swaps, not Safari continuity.

**Write:** `components/svelte/lib/playback.js`, `lib/types.js` only for actual shared snapshot changes; generated `playback.d.ts`, `types.d.ts`; `apps/catalog/src/playback.test.js`; playback typed consumer probe in `scripts/check-consumer.mjs`. Existing Cast fixture remains a compatibility caller. Common PR files apply; no new playback module or package export required.

## Outcome 4 — KP5 #189: TakeStack and local physical contract

**First red:** new `apps/catalog/src/components/TakeStack.test.js`, `shared-owner take comparison reports intent without choosing`: three stable host-named takes newest-first; focus/Space starts one, ArrowDown moves without play, Space interrupts via the same owner, Return asks to choose once; rejected/deferred host update leaves Chosen unchanged. Initially absent component/export, then causal control removing keyboard/controlled guard must fail the behavioral assertion.

**Mechanism:** additive `TakeStack.svelte` composes **PlayToggle**, Button and status marks, never AudioPlayback or a player instance. Host passes takes already newest-first with stable names/ids (numbering oldest-first is the host's), chosen identity, focused identity/callback, shared snapshot, play/stop/choose/delete callbacks and explicit per-row pending/failed/uncertain words/actions. No date sorting/renumbering, take writes, URL fetch or Engine stale decoding. Duration mono/unknown remains honest; direction or “no direction” and recorded voice visible. Chosen/stale with optional host reason, aria-busy, errors/uncertainty are independent. No Delete without `ondelete`; no invented retry or implicit choose on completion. Caption follows host input regardless of provider.

Add backward-compatible host play/stop accessible-name props to `PlayToggle` and use its existing disabledReason; TakeStack passes full AI-generated names rather than obtaining “Play …'s sample” by string tricks. Preserve existing sample defaults/readers. Use a small controlled semantic grid with row roving and `onspace`/`onopen` (DataTable's existing collection behavior) unless native testing demonstrates a simpler list meets the same navigation contract; don't create an unrelated list framework. Nested action buttons use native focus/activation; row shortcuts ignore interactive/editable targets and modifiers, preventing Space/Return double actions. Play thumbnail is a whole-cell target, stops propagation and doesn't select/choose; keyboard focused row stays visible on movement. Host snapshot never determines chosen/focused identity.

**Checks:** stable order/names on prepend, chosen versus current/focus, pending choose deferral and rejection, stale with/without reason, failed and uncertain host actions, unknown duration/no media, empty/reading/error examples, delete absent/present, no callbacks without host actions, long direction/name/voice wrapping. Native click thumbnail edges, button Tab/Enter/Space, row arrows/Space/Return, scroll/clipping, 24px fine/32px coarse controls, both themes and reduced motion. Retain TakeList and its VoiceStudio/SoundStudio/line/dialogue/scene prototype tests unchanged.

**Write/create:** `components/svelte/TakeStack.svelte`, generated `TakeStack.svelte.d.ts`; `PlayToggle.svelte`/generated declaration; `apps/catalog/src/components/TakeStack.test.js`, `PlayToggle.test.js`; barrel/generated index, `fixtures.js`, `docs/using-the-library.md`, consumer probes. Add `apps/catalog/src/components/perform/PerformRelease1Fixture.svelte` and `apps/catalog/src/components/perform-release1.test.js`: a labelled **Kit-only diagnostic host** mounting real DataTable, TransportStrip, TakeStack and the one playback owner. Register it under a labelled/ordered `screens/storyPerform` taxonomy group in `taxonomy.js`; extend `fixtures.test.js` only for that explicit registration contract. This is not an Alpine screen or API adapter.

Use captured content already in the repo, existing illustrative take shapes and installed local `apps/catalog/public/samples/` audio, explicitly labelled diagnostic/illustrative (D62/D74), never alter captured JSON. Read existing `fixtures.js` take examples as the starting shape. No fabricated customer story or claim of Engine take readiness. Exercise one shared owner across sequence and individual takes, current scrolling without focus/choice loss, host caption/names and stop/dispose. Add exact opaque-schema expectations to `editor/props-schema.test.js` only as genuinely produced by the new JSDoc; leave `props-schema.js`, authored-document `editor/registry.js`, scanner logic and optional-prop guard unchanged.

## Common packaging and verification

Every product PR also touches `package.json`, `package-lock.json`, `CHANGELOG.md` for its normal bump (`npm install --package-lock-only`), and generates only declarations affected by its source (`npm run build-types`, inspect diff). New props have JSDoc descriptions and explicit defaults, including callbacks/snippets. The existing package wildcard/files surface already ships the components; don't add duplicate exports/manifests. Document new components in the existing library roster without stale literal export counts.

Run targeted Vitest from root using the actual workspace command, e.g.:

```sh
npm test --workspace apps/catalog -- src/components/DataTable.test.js
npm test --workspace apps/catalog -- src/components/TransportStrip.test.js
npm test --workspace apps/catalog -- src/playback.test.js
npm test --workspace apps/catalog -- src/components/TakeStack.test.js src/components/PlayToggle.test.js src/components/perform-release1.test.js
```

Then run the configured `.github/workflows/gates.yml` sequence, serially, retaining **each exit** (including sub-gates when a chain stops):

```sh
npm ci
npm test --workspace apps/catalog
npm run check-coverage
npm run check-export-count
npm run check-types
npm run check-icons
npm run check-citations
scripts/check-issue-refs.test.sh
npm run check-issue-refs
```

`check-coverage` is exactly catalog → taxonomy → consumer → compile. Exit 2 is CANNOT RUN/red, never a pass. Consumer includes its configured temporary packed-consumer install/build; that's gate-owned scratch, not permission to create manual/temp/live builds. No root test/lint script or Alpine `just gates` exists here. Do not weaken gates or change unrelated failures; report a real baseline blocker through the parent. Source-read token/CSS tests complement native layout; neither is evidence of the other. Report changed-line test coverage with explicit unmeasured gaps; do not install coverage tooling or assert a percentage never measured.

### Native acceptance and evidence (builder, not this planner)

In the own Treehouse fixture, use known installed read-only Playwright + Chromium, no download, isolated profile and own non-5173 port. Prove **real decoded local audio**, not only a stubbed `play()`: three items across a host-defined boundary, no-media skip, gap, later single, stop/replacement and owner creation count. Capture a focused row/control's node identity before offscreen current movement and after; assert activeElement identical, selected unchanged, actual current bounding rectangle within scroller, wrap measurements settled and DOM bounded to viewport plus the retained focused row. Include native accessible roles/names, aria-current/selected/busy/disabled, Tab and keyboard activation checks. This is native-browser DOM/accessibility evidence, not an unrun VoiceOver claim.

Record short responsive clips/screens for desktop 1440×900, tablet landscape 1024×768, portrait 768×1024 and a 280–320px Takes pane: light/dark, fine/coarse, dense target hit edges, long labels/directions/reason, stale/chosen/pending/unknown and reduced motion. The diagnostic hosts supply fixed synthetic state/media; don't implement responsive Alpine orchestration or KP1 checkboxes. Actual Safari/iPadOS story-order playback from one Space gesture over at least three lines/scene break remains **Alpine A.7's later manual gate by K/tester**, not this task, and does not pause Kit release. Report first-async-URL/gesture uncertainty rather than claim Chromium proves it.

For red evidence, persist outside the worktree (Prettier scans worktrees): baseline full SHA, relevant source hashes, tests-only patch SHA-256, exact test command, assertion and expected failure output/exit. Reviewer independently reconstructs that red on the corresponding source in their own Treehouse lease, then measures green/current behavior on the exact candidate head, including deliberate must-fail controls where green alone is ambiguous. Do not count a shared transcript as independent proof. Final evidence includes candidate full SHA/tree, plan artifact path/revision, changed-file list, all gate exits, scoped native results/artifact hashes, limitations and clean status. Independent reviewer PASS before each PR; parent measures CI `gates / gates` exit on that PR head, re-runs after main changes, and merges on green. No attribution trailers.

## Safety, capacity, handoff

Every execution brief must retain these constraints:

- **A secret never goes on a command line.** GH reads its own credential store. When the actual gate requires GH_TOKEN, supply it only in the starting parent shell environment, never wrapper/`env` argument strings. Never print or persist environment/auth/provider streams. Redact metadata, stdout/stderr and browser console **before persistence**, not afterward; use synthetic controls only, with no sensitive resolved sample URLs.
- Max **two actual machine-wide heavy jobs**, not two claimed labels. Refresh peer status and safe `ps` PID/PPID/PGID ancestry immediately before work, including native cargo/nextest/krapper/CI groups and JS/browser groups. Own heavy work is serial; if both slots occupied, wait. No heavy reservation, test, install, build or browser in this planning task.
- Treehouse only. Don't touch foreign Kit1/2/4, live/manual/temp builds, protected port 5173, PIDs 64999/81982 or profiles. Record/stop only own processes; parent owns safe lease settlement. Don't clean parent scratch. Keep evidence external and redact before storing it.

**Planning status:** source-grounded plan only; no red test, implementation, gate, browser, device pass, review verdict or release claimed. The only planned checkout write is this file. Product/design intent is already accepted; the actual existing engineering gates remain required. Any missing media/device evidence is explicitly bounded above, not an invented Engine capability or hidden shipping claim.

**Leftovers:** own Kit3 lease remains held for the parent's review and safe return; no build output, installs, browser profiles or additional scratch created by this planning work. Parent job evidence remains parent-owned. No measured implementation conflict requires wider scope.
