# Cast legibility kit parts (Alpine #115): implementation plan

**Goal:** Give Alpine's Cast pane the kit parts it needs so that no name, trait,
header or subtitle is cut, the Narrator reads as a role under the column header,
voices carry host-declared traits, and the selected candidate is described in full.

**Architecture:** Three opt-in `DataTable` capabilities: a no-truncation mode,
hidden glyph-column labels, and pinned rows in the body. Each leaves the
default path unchanged. `CastTable` and `VoiceBrowser` adopt them, and
`PlayToggle` gains an opt-in wrapping label for CastTable's voice cell.
`VoiceBrowser` takes host-declared trait fields: accessors, not Engine field
names. `FacetMenu` gets an opt-in count summary and an optional host note. One
new host-agnostic part is added, `VoiceProfile`. Hosts own every word of copy,
every value and every source string. The kit owns layout, measurement and
keyboard mechanics.

**Tech stack:** Svelte 5 runes, JavaScript with JSDoc, generated declarations,
Vitest and testing-library, and a canvas 2D context for text metrics (precedent:
`lib/atlas/drawing.js`). Native evidence comes from the existing Python
Playwright and cached Chromium (§7). No new dependency.

**Status:** planner revision 4 for UI Lead (the kit lead), 2026-12-13.
Revision history:

| Revision | Commit | What changed |
|---|---|---|
| 2 | `af04524` | UI Lead's first review |
| 3 | `a315509` | The designer's answers |
| 4 | `65a115a` | The red-team's findings on revision 3 and UI Lead's K8 ruling |
| 5 | this commit | The six conditions of the plan review ("APPROVED WITH CONDITIONS" on rev 4, relayed by the lead) |

**Revision 5: conditions → changes**

| # | Condition | Change | Where |
|---|---|---|---|
| 1 | Harness launch | An explicit `executable_path` to the cached chromium-1255 binary (Chrome for Testing 159.0.8154.6), because the 1.54 driver's own pin is chromium 1181, which is not cached. A step 0 smoke launch is recorded before any red. If it fails, every native-gated part is CANNOT RUN and UI Lead picks another driver before K1. The unverified "which the KP5 builder used" is removed | §7 |
| 2 | Product decisions | `product-arch-decisions.md` added to §0. The replaced C6 and the new C11 are in the acceptance map. The K6 fixture holds labelled, unlabelled and designed voices, and a K6 test shows product's §5 note, as host copy, on the Perceived ethnicity facet. The old Q4 is closed | §0, K6, §5, §9 |
| 3 | Search with `fields` | The bullet moves from K5 to K6 | K5, K6 |
| 4 | Citations | The designer's answers and the red-team's findings are cited at khaos-home `f7dca5e` | §0 |
| 5 | "The common files" | Defined in §4. K7 also lists the export-count mentions and the `taxonomy.js` filing | §4, K7 |
| 6 | The `fill` minimum | It is a px literal computed in JavaScript, never CSS `max()`, because `trackFloor`'s regex (`lib/table.js:150`) parses only a leading `minmax(<n>px` | §3.1 |
| — | Flagged: §3.2 serves no current host | Kept in the plan, and marked "UI Lead decision: keep or defer §3.2", with both options | §3.2 |

Plan-reviewed with conditions (rev 4). Not built. **No #115 code and no heavy work until this plan
has passed review and there is an explicit scheduling decision. Perform (KP2
onward) stays first.**

**API status:** every new name is **provisional, opt-in and documented**:

- `DataTable`: `truncate={false}`, `pinnedPlacement='body'`, `measureRows`;
- `Column`: `fit`, `fitInset`, `labelHidden`;
- `PlayToggle`: `wrapLabel`;
- `VoiceBrowser`: `fields` (`VoiceField`);
- `FacetMenu`: `summary`, `note`;
- `VoiceProfile`: `label`.

JSDoc marks each one "provisional" until a release has been adopted. No default
path changes, except the ones §4 names.

## Red-team findings → fixes (revision 4)

| Finding | Fix in revision 4 | Where |
|---|---|---|
| **C1** The font cache is never cleared on font load | `loadingdone` and `fonts.ready` clear the cache **unconditionally**, then recompute once per event batch | §3.2 |
| **C2** PlayToggle's label ellipsizes voice names, and the native check cannot see it | PlayToggle gets an opt-in `wrapLabel`, and CastTable passes it, so PlayToggle is in K4's scope. The native check walks every descendant and every text node, so a self-clipping label fails | K4, §3.3, §7 |
| **C3** The body-pinned Narrator vanishes with zero rows, while loading and on error | The pinned block renders before the status branch in every state. A red test covers the empty, loading and failed states | K3 |
| M1 Header sideways sync turned off for `'body'` | The header always syncs. Only the pinned-row sync depends on the placement | K3 |
| M2 Zero-measure gates are fake green below the cache | The gates count `textTracks` invocations through a `vi.mock` wrapper above the cache, not canvas calls | §3.4, K1, K6 |
| M3 Tabular figures measured as proportional | End-aligned columns are measured with each digit replaced by `0`, and the native check uses `1111` and `8888` counts | §3.1, K4 |
| M4 The splitter is not a subset of the browser's break points | Split after a hyphen only when a letter follows, and only on breaking spaces (NBSP, U+202F and U+2007 excluded). Unit cases for `30-40`, NBSP and `Easy-going` | §3.1 |
| M5 There is no native harness, and CANNOT RUN blocks nothing | The harness is named (Python Playwright 1.54, cached chromium-1255). **CANNOT RUN blocks K1, K3, K4, K6 and K7.** The script and its output are kept as PR evidence with hashes, and the reviewer re-runs it | §7 |
| M6 The performance protocol cannot run and is mis-scaled | Use Alpine's real font stack (system-ui, since Alpine loads no Inter) and 576 rows (144 approved voices × 4 headroom). 10 runs, median and max, measured before any optimizing | §3.6 |
| M7 jsdom geometry checks cannot run as written | Each check names its seam: a pure function (`fitColumns`, `voiceColumns`, `leadWindow`) or the native run | K3, K4, K6 |
| M8 The FacetMenu note inside `role="menu"` is unreachable for assistive technology | The note renders outside `MenuContent` and is referenced by `aria-describedby` on the menu | K6 |
| M9 VoiceProfile's click-focus and scrollbar claims are untrue | A click may focus the overflowing region; text selection is kept, and the ring shows only on `:focus-visible`. A visible scrollbar is **not** guaranteed (macOS overlay scrollbars), and that limit goes back to the designer. Both are tested truthfully | K7 |
| Minor 1 Label in name | Accepted. The accessible name is "Tone: 3 chosen: Bright, Firm, Warm" | K5 |
| Minor 2 The sort arrow is not counted in content width | Accepted. Sortable `fit: 'content'` columns add the arrow's width | §3.1 |
| Minor 3 `document.fonts` is absent in jsdom and SSR | Accepted. The listener effect is guarded | §3.2 |
| Minor 4 The witness disagrees with the trigger | Accepted. At most one recompute per event batch, coalesced in a frame | §3.2 |
| Minor 5 A font load resets row heights after the current row was followed | Accepted. A font-driven track change re-runs KP2's `followCurrent` for a set `current` | §3.4 |
| Minor 6 The kit owns VoiceProfile's label copy | Accepted. A `label` prop carries the host's string | K7 |
| Minor 7 K5 widens search beyond #185 | Accepted. Only ids and URLs are excluded (`id`, `providerId`, `sampleURL`). `provider` and `qualityTier` stay searchable, and the test title is reworded | K5 |
| Minor 8 Hiding a one-value Tone column contradicts K's "always stay" | Accepted. **Tone is always drawn** (K's words win), and the 2-or-more rule applies to the other traits. Noted for product | K6 |
| Minor 9 The widened facet type may break Alpine's TypeScript | Accepted. K6 adds an Alpine `svelte-check` against the packed kit, in the builder's own Alpine lease | K6 |
| Minor 10 Width taken with a classic scrollbar | Accepted. In no-truncation mode `fitColumns` uses the body scroller's `clientWidth` | K1 |
| Minor 11 Padding in jsdom | Accepted. Unparseable padding counts as 0, and the red expects that | K1 |
| Minor 12 Fragile provenance of the designer's answers | Accepted. Cited as uncommitted and relayed. The lead commits them to khaos-home's evidence folder | §0 |
| Scope: K8 | UI Lead (relayed): "do NOT admit K8 to this release; retain as separate follow-up". Cut to a pointer | §4 |

## 0. Authority, inputs and baseline

| Input | Revision | Role |
|---|---|---|
| `docs/research/evidence/2026-12-13-voice-phases/cast-legibility-design.md` | khaos-home `fc06ddb` | The designer's definition (D1–D6, §4 widths, §5 semantics, §7 risks) |
| `docs/research/evidence/2026-12-13-voice-phases/product-cast-decisions.md` | khaos-home `fc06ddb` | Product. **It wins any conflict with the design** |
| `docs/research/evidence/2026-12-13-voice-phases/rulings.md` | khaos-home `fc06ddb` | K's rulings, as recorded by a lead (relayed). They override product where they speak |
| `docs/research/evidence/2026-12-13-voice-phases/product-arch-decisions.md` | khaos-home `f7dca5e` (added in `7cc7e3e`) | Product. §2 supersedes product's C6 and §1.7 ethnicity rows. §5 gives the Perceived ethnicity facet note. §7 adds C11 |
| `docs/research/evidence/2026-12-13-voice-phases/designer-kit-115-answers.md` | khaos-home `f7dca5e` | The designer's answers: Q1 (profile keyboard), Q2 (stable floors), Q3 (long menus, not admitted) |
| `docs/research/evidence/2026-12-13-voice-phases/redteam-kit-115-findings.md` | khaos-home `f7dca5e` | The red-team's findings on revision 3 |
| Kit source | `lib-0.219.0` = `origin/main` = `796d32c3d754e48bbfa39bce5a39c8dda2be0384` | Baseline for every citation |
| KP2 (#186), current row | `origin/feat/perform-kp2-current` `c47c852`, not on main | Overlap |

**Rulings carried (quoted, not proposals):**

- K, #81, kept by product: "Narrator: a pinned row with the subtitle 'Action and description'".
- K, #81, sketch: the Narrator comes after the column header.
- K, #94 §2: names are never truncated.
- K, #81: "Play, ✓, Name and Tone always stay."
- Product §2: the drop order is **Pitch → Language → Accent → Age → Gender → Used in this story**.
  The column order is Play, ✓, Name, Tone, Gender, Age, Accent, Language, Pitch, Used. Region,
  Persona and Context are not columns.
- K, `rulings.md` lines 14–15: ethnicity is "Also filter and search", with "Free text" labels, so
  the facet lists the distinct labels in use. It is a profile line, a facet and a search term,
  and **not a column**.
- **Relayed, not consent:** `rulings.md` records "Build and release". UI Lead confirms release
  consent with K directly before any tag.
- UI Lead (relayed): K8 is not admitted to this release.

**Evidence limits:**

- Nothing has been rendered or run.
- Alpine renders `system-ui`. The red-team probed khaos-alpine `origin/main` and found no
  `@font-face`, no fontsource and no Inter. There is also no Inter on this machine.
- The kit's `--font-sans` begins with "Inter" (`tokens/tokens.css:145`), but nothing loads it.

## 1. Source facts (at `796d32c` unless KP2 is named)

| Source | Fact | Consequence |
|---|---|---|
| `DataTable.svelte` cell, header and subtitle CSS | `nowrap`, `overflow: hidden`, `text-overflow: ellipsis`. `wrap` uses `overflow-wrap: anywhere` | The no-truncation mode needs its own class |
| `DataTable.svelte` `variableRows` and `measure` | Measured-row virtualization exists | The no-truncation mode joins `variableRows` |
| `lib/table.js` `trackFloor`, `fitColumns` | The floor is the first px of `minmax`, and drops go by `priority` | Emit `minmax(<floor>px, …)` tracks. Both functions are unchanged |
| `DataTable.svelte` pinned block | Renders above the header in every state, with a hairline | The body placement must keep "every state" (C3) |
| KP2 `DataTable.svelte` | The body holds the status branch (loading, failed or empty) or the spacer. The header sits outside the scroller, with sideways sync on scroll | Pinned rows go before that branch. Header sync stays unconditional (M1) |
| `PlayToggle.svelte` `.play-toggle__label` | `overflow: hidden; text-overflow: ellipsis; white-space: nowrap`, scoped style | CastTable's voice name is cut inside the button (C2). The fix belongs in PlayToggle |
| `CastTable.svelte` | Role `minmax(100px, 1fr)`, Lines and Scenes `48px` end-aligned, Voice cell is PlayToggle with the name as its child, Narrator subtitle hard-coded | Adopt the modes and pass `wrapLabel` |
| `VoiceBrowser.svelte` | Closed five-key fields, fixed `80px` tracks, columns with 1 value, Tone always shown, search over `Object.values(voice)` (#185), text headers on glyph columns | K5 and K6 |
| `FacetMenu.svelte:14,34,37` | Joins every value; `MenuContent` is `role="menu"` | Opt-in summary. The note goes outside the menu (M8) |
| `apps/catalog/src/vitest-setup.js` | `ResizeObserver` is a no-op, so `bind:clientWidth` and `bind:offsetHeight` stay 0 in jsdom | Geometry needs pure seams or the native run (M7) |
| `CharacterTable.svelte:122` | Also passes `pinned` | The `'above'` default must stay |

## 2. Overlap with in-flight kit work

| Item | Overlap | Resolution |
|---|---|---|
| **KP2 #186** (`c47c852`, branch only) | Rewrites the window, pinned tab stops, focus retention and `followCurrent` | **K1, K3 and K4 are based on main after KP2 merges.** K3 adds `lead` to KP2's scroll paths and re-runs its tests with `'body'` |
| **KP1 #192** (multi-select, release 3) | A coarse checkbox column with a visible header, and ranges over the row model | `labelHidden` is opt-in, and the checkbox column declares no `fit`. Pinned rows stay out of `items`. Whether pinned rows can be selected is KP1's decision |
| **KP5 #189** (TakeStack uses PlayToggle) | K4 edits `PlayToggle.svelte` | `wrapLabel` is opt-in, and the default is unchanged. Serialize the PRs on that file |
| **#184** (provenance and glyph names) | Same files | Not in this plan. Serialize |
| **#185** | Search scope | Closed by K5 |

## 3. Cross-cutting specification

### 3.1 Measurement and floors

**What is measured.** For each `fit` column in a `truncate={false}` table:

- its text value and subtitle, over `measureRows` when given, otherwise `rows`
  plus `pinned`;
- its header label, unless the label is hidden.

**Tokens.**

- Split only on breaking whitespace: space, tab, the line breaks and U+2000–U+200A
  except U+2007. U+00A0, U+202F and U+2007 never split.
- Split after a hyphen (`-` or U+2010) only when a letter (`\p{L}`) follows.
  So "Easy-going" gives "Easy-" and "going", while "30-40" stays one token.
- These rules give a subset of the browser's break opportunities, so the floor is
  never narrower than the browser needs. The native check confirms it.

**Widths.**

- **Floor:** the widest token.
- **Content** (for `fit: 'content'`): the widest whole value on one line.
  Sortable columns add the width of " ▾", because a sorted header shows the
  arrow (Minor 2).
- **Tabular figures:** end-aligned columns render `tabular-nums`, which canvas
  cannot set. So their text is measured with every digit replaced by `0`. The
  native check verifies this with counts of `1111` and `8888` (M3).

**Tracks.**

- `fit: 'content'` gives `minmax(F, C)`.
- `fit: 'fill'` gives `minmax(<M>px, 1fr)`, where `M` is computed in
  JavaScript as `Math.max(F, the declared px minimum)` and written as a px
  literal. It is never CSS `max()`, because `trackFloor`'s regex
  (`lib/table.js:150`) parses only a leading `minmax(<n>px`. A unit test
  asserts that `trackFloor` reads every emitted track's minimum.
- Each width adds the cell's inline padding, read from computed style
  (unparseable counts as 0) and `fitInset`, then `Math.ceil` + 1px.
- Columns without `fit` keep their declared `width`.

**Helper.** `textTracks(columns, rows, measure)` in `lib/table.js`, where
`measure` is injected. The component's `measure` is a canvas 2D context whose
`font` is the computed `font` of the grid (cells), the header and the subtitle.
A `Map` cache, keyed by font and text, sits inside the component's measurer.

**No canvas.** With no canvas (SSR, or jsdom without a stub) there are no
tracks: declared widths stand, and nothing throws.

**Letter-spacing** is assumed 0 (`--data-md-track`, `--caption-track`) and
documented in the JSDoc.

### 3.2 Font-load re-measure (C1)

**Decided 2026-12-14 (UI Lead): Option B, defer.** No current host loads a web
font, so this section would be code serving no host, and its re-follow path
(Minor 5) is untested. K1 ships without the font listeners, the cache-clear,
the font-driven re-follow, the font-load red, the native font witness and the
font-load timing row in §3.6. The text below stays as the record of Option A.

**UI Lead decision: keep or defer §3.2.** No current host loads a web font:
Alpine renders system-ui, and the kit ships no `@font-face`. So this section
guards a future host or a future token change, not today's Cast pane.

- **Option A, keep (this plan's default):** build §3.2 in K1 as specified
  below. It costs one guarded effect, one jsdom red, the native font witness
  and the font-load timing in §3.6. It prevents text from spilling into the
  next column on the day a host loads a wider face.
- **Option B, defer:** K1 drops the font listeners, the cache-clear, the
  font-load red, the native font witness and the font-load timing row in §3.6.
  The JSDoc of `truncate` states that floors are measured once per
  `measureRows` and font string change, and that a host loading a web font
  must load it before mounting the table. A follow-up issue records the gap.
  Nothing else in K1–K7 depends on §3.2.

- If `document.fonts` exists, the kit listens for `loadingdone` and for
  `fonts.ready`. The check is guarded, so jsdom and SSR do not throw (Minor 3).
- Each event **clears the cache unconditionally**, then schedules one recompute
  in the next frame. Several events in one frame coalesce into a single
  recompute (Minor 4).
- **No re-measure on:** scroll, sort, selection, focus, current, `rows` changes
  while `measureRows` is unchanged, or a filter.
- **jsdom red:** with the canvas stub, the stub's widths change and a
  `loadingdone` is dispatched on a stubbed `document.fonts`. The tracks must
  change. The baseline (or the "clear only if the font string changes" design)
  leaves the tracks stale, so the red fails as it should.
- **Native witness (§7):**
  - Load a delayed `FontFace` that is wider than system-ui for the grid's family
    (a local font file present on the machine, path and SHA-256 recorded).
  - After the load, every text fits (§3.3's check).
  - The recompute count increases by exactly 1 per coalesced batch.

### 3.3 Wrap rules and the no-clip check

**CSS in no-truncation mode.**

- Cells, headers and subtitles: `white-space: normal; overflow: visible;
  text-overflow: clip; overflow-wrap: normal; word-break: normal`.
- Rows are top-aligned. The minimum row height is 24px on a fine pointer and
  at least 32px on a coarse one (C1). Rows grow to fit their content.
- Full-cell glyph buttons stretch to the row's height.
- `wrap` and the default path are unchanged. With both `wrap` and
  `truncate={false}`, the no-truncation rules win.

**PlayToggle.** It gets an opt-in `wrapLabel` (K4). The label then uses the same
word-boundary rules, and the button grows in height with the cell.

**No-clip check (native, C2).** For every rendered cell, its descendants and
every text node:

- no element with `overflow` hidden or clip has `scrollWidth > clientWidth` or
  `scrollHeight > clientHeight`;
- no element computes `text-overflow: ellipsis`;
- every text node's `Range.getClientRects()` lie within its cell's border box,
  give or take 0.5px.

**Mutation control.** The check runs once against the unchanged PlayToggle
label CSS and must fail. That proves it detects a label that clips itself.

**Order when the pane is too narrow:** fit, wrap, drop columns by `priority`,
then scroll sideways under `--table-floor`.

### 3.4 Virtualization and recompute gates

- `truncate={false}` sets `variableRows`. Rows are measured through the existing
  ResizeObserver path.
- **Width used to fit columns:** in no-truncation mode, `fitColumns` uses the
  body scroller's `clientWidth`, which excludes a classic scrollbar (Minor 10).
  The legacy mode keeps the grid's width.
- **`measureRows`:** `VoiceBrowser` passes its full `voices`, so filtering never
  moves a floor (designer Q2).
- **Functional gates (M2).** The jsdom tests wrap `textTracks` with
  `vi.mock('…/lib/table.js', importOriginal)` in a `vi.fn`. This counts
  recomputes above the cache. The invocation count must be unchanged across:
  - a full virtual scroll;
  - selection, focus and current changes;
  - a `rows` change while `measureRows` is unchanged;
  - a VoiceBrowser query and a facet change.

  Each gate also asserts that the tracks string is unchanged.
- **Causal control:** a deliberately broken build that recomputes on `rows`
  changes must fail the gate.
- **A font load moves the current row (Minor 5).** A font-driven track change
  resets the row heights. If `current` is set and the table is following it,
  the kit calls KP2's `followCurrent` again.

### 3.5 Keyboard and accessibility

- No new grid keys.
- A hidden label stays `role="columnheader"`, with visually hidden text (the
  recipe at `EngineDetails.svelte:170-175`).
- Pinned rows in the body keep their row semantics, selection, focus, busy
  state, KP2's `aria-current` and tab stop. The header is `aria-rowindex` 1,
  pinned rows are k+2, and body rows are `pinned.length + i + 2`.
- Touch: the 32px minimum and full-cell glyph targets stay. Double-tap never
  casts.

### 3.6 Performance (provisional, right-sized)

**Scale.** K approved 144 voices. With 4× headroom the dataset is **576 rows**
× 8 `fit` columns. The CastTable equivalent is 150 roles × 4 = 600 rows × 4
columns.

| Case (median of 10 runs) | Provisional budget |
|---|---|
| First `textTracks` pass, 576 × 8, cold cache | ≤ 16 ms |
| Recompute after a font load (cache cleared), same size | ≤ 16 ms |

**Protocol.**

- **Machine:** named by its model, CPU, RAM, macOS version and the
  chromium-1255 build.
- **Fonts:** Alpine's real stack, which on this machine renders system-ui, with
  no added font. The font-load timing uses the same local `FontFace` as §3.2's
  witness.
- **Dataset:** a deterministic script, labelled diagnostic (D62/D74). It holds
  the 30 captured voices from `voices.json`, index-suffixed to 576 rows, plus
  fixed long values (40-character names, hyphenated tones). Its hash is
  recorded.
- **Runs:** 2 warm-ups, then 10 runs. Report the median, the max and the raw
  values.
- **Measure before optimizing.** Optimize only on a measured miss, then
  re-measure. A change to a number needs UI Lead's agreement.

**Functional gates** (§3.4) block a PR, whatever the timings.

## 4. The parts

Each part is one PR, revertible alone, and follows the same sequence:

1. Run the red witness on the unchanged base and seal it externally.
2. Implement.
3. Get green, plus causal controls.
4. Integrate the generated declarations, fixtures, version and CHANGELOG.
5. Run every gate.
6. Run the native evidence where the part calls for it (§7).
7. Get an independent reviewer PASS on the exact head.
8. Open the PR, then merge on a green `gates / gates`.

Builder and reviewer briefs report coverage of the changed lines.

**"The common files"** means every one of these that the part's change
affects:

- `package.json` and `package-lock.json`: the version bump, made with
  `npm install --package-lock-only`.
- `CHANGELOG.md`: one entry.
- Declarations regenerated by `npm run build-types`, with their diff inspected:
  the component `*.svelte.d.ts`, `lib/*.d.ts` and `index.d.ts`.
- `apps/catalog/src/fixtures.js`: a fixture for any new or changed public
  behaviour, with literal `name`, `section` and `group` before any nested
  example.
- `apps/catalog/src/editor/props-schema.test.js`: only the expectations the new
  JSDoc produces.

A **new export** (K7 only) also needs:

- `components/svelte/index.js`;
- `apps/catalog/src/taxonomy.js` filing in a declared, labelled group, checked
  by `check-taxonomy.mjs`. `VoiceProfile` goes in the existing `storyCast`
  group ("Story · Cast");
- every export-count mention that `check-export-count.mjs` scans (root `*.md`
  and `docs/*.md`, excluding `CHANGELOG.md` and `docs/decisions.md`). The script
  names the files: run it and update each mention it flags, including the
  roster in `docs/using-the-library.md`;
- `scripts/check-consumer.mjs`: probe additions.

### K1: `DataTable` no-truncation mode

**Red 1:** `no-truncation mode floors a fit column at its widest word across
all rows, not the window`.

- Setup: a canvas stub (width = characters × 7), 1,000 rows, `overscan: 0`, a
  240px viewport, and the longest word in row 900.
- Assert: the track starts with `minmax(<7×len + 0 + 1>px`. The padding is 0
  because jsdom resolves no `--spacing-xs` (Minor 11).
- Assert: the grid has the no-truncation class and not `table--wrap`.

**Red 2:** the §3.2 jsdom font-load red.

**Red 3** (source read): the no-truncation selectors set `text-overflow: clip`
and `overflow-wrap: normal`. `overflow-wrap: anywhere` appears only under
`.table--wrap`.

**Mechanism:**

- Props `truncate` (default `true`) and `measureRows`.
- `Column` gains `fit` and `fitInset`.
- `textTracks` follows §3.1.
- Font listeners follow §3.2.
- `fitColumns` takes the scroller's width in this mode.
- `variableRows` includes no-truncation mode.

**Checks:**

- Helper units:
  - hyphen-and-letter splitting, with `30-40`, NBSP and U+202F;
  - whitespace runs;
  - empty, null and numeric values;
  - digits measured as `0` in end-aligned columns;
  - the sort-arrow width added to sortable content columns;
  - header included, and excluded when hidden;
  - caption font used for subtitles;
  - `fitInset` added;
  - the declared minimum kept for `fill` columns;
  - no measurer.
- `fitColumns` over `textTracks` output at stepped widths: a pure test, no DOM
  geometry.
- The §3.4 gates, with their causal control.
- Legacy snapshot: with `truncate` left at its default, `--table-cols` and the
  class list are unchanged on the existing fixtures.
- Regression: the pinned, focus, cell-control, busy, density and KP2 suites.
- Native (§7): the §3.3 no-clip sweep at 260–1440px, the font witness, and the
  §3.6 timings.

**Files:**

- `components/svelte/DataTable.svelte` and `components/svelte/lib/table.js`;
- the generated declarations;
- `DataTable.test.js` and `cast-density.test.js`;
- a `fixtures.js` example on captured data;
- the common files.

**Depends on KP2 merged.**

### K2: glyph columns with a hidden header label

**Red:** `a glyph column hides its header text but keeps its accessible name`.

- `getByRole('columnheader', { name: 'Play' })` finds the header.
- Its text sits in a `.visually-hidden` span.

**Mechanism:**

- `Column` gains `labelHidden`.
- The header renders a visually hidden span, with the style kept local.
- A hidden-label column with sorting enabled keeps the hidden text as its sort
  button's name.
- The label is excluded from measurement.

**Checks:**

- Both header variants.
- `aria-sort` is unchanged.
- A source read confirms the hidden recipe.

**Files:**

- `DataTable.svelte` and `lib/table.js`;
- the generated declarations;
- `DataTable.test.js`;
- the common files.

No code dependency on KP2. It is scheduled after Perform.

### K3: pinned rows under the header

**Red 1:** `pinned rows in the body follow the header, scroll with the body and
keep their keyboard`.

- With `pinnedPlacement: 'body'`, the pinned row comes after the header row and
  inside `[data-body]`.
- Its `aria-rowindex` is 2; the first body row is 3.
- There is no `.table__pinned` element above the header.
- Home, and ↑ from the first body row, ask for the pinned row.
- Sorting or filtering leaves it first and uncounted.

**Red 2 (C3):** `body-pinned rows render with zero rows, while loading and on
failure`.

- Use `rows: []` with each status: loaded (the empty text), loading (the
  loading label) and failed (the alert and Try again).
- In each state the pinned row is inside `[data-body]` and **before** the status
  element.
- Its `aria-rowindex` is 2, it has the only row tab stop, it is selectable by
  click, and Space and Return work on it when selected.
- The same test with the default `'above'` placement passes unchanged, as the
  regression control.

**Mechanism:**

- `pinnedPlacement` takes `'above'` (the default, the legacy path) or `'body'`.
- **`'body'`:** in every status branch, the pinned rows render as a block at the
  top of the scroller, before the loading, failed or empty element or the
  spacer.
- They are never virtualized. Hosts pass only a few, and the JSDoc says so.
- **`lead`** is the block's height, bound with `bind:offsetHeight`. The window
  maths sits in a pure `leadWindow(…, lead)` helper.
- `scrollIntoView`, `reveal` and KP2's `followCurrent` add `lead`.
  `focusPinned` scrolls to the top.
- **Sideways sync (M1):** the header always syncs. Pinned rows sync separately
  only under `'above'`, because under `'body'` they scroll with the body.
- No hairline under `'body'`.

**Checks:**

- **jsdom:**
  - `leadWindow` units, with injected `lead` values (M7);
  - all existing pinned tests unchanged under `'above'`;
  - the KP2 current and retention suites repeated with `'body'`, using
    `viewportHeight` and `lead` injected through the pure helper.
- **Native (§7):**
  - with `lead` > 0, the current body row is visible after following;
  - a wrapped pinned subtitle grows `lead` and the window recomputes;
  - Tab reaches a selected pinned row while the body is scrolled;
  - the header stays aligned while the body scrolls sideways;
  - no hairline at fine 24px or coarse 32px.

**Files:**

- `DataTable.svelte` and `lib/table.js` (`leadWindow`);
- the generated declarations;
- `DataTable.test.js` and `cast-density.test.js`;
- the common files.

**Depends on KP2 merged.**

### K4: `CastTable` (and the `PlayToggle` label) adopt the modes

**Red 1:** `the Narrator is the first row under the header, its subtitle whole`.

- The Narrator follows the header inside `[data-body]`.
- "Action and description" is shown in full.
- The table runs in no-truncation mode.
- Lines and Scenes for the Narrator are empty, not "0", when absent, and show
  their counts when supplied (C8).
- With `roles` holding only the Narrator, the Narrator row still renders above
  "No characters yet…" (C3).

**Red 2 (C2), a source read and a render:** `the voice-cell label wraps and is
never ellipsized`.

- `PlayToggle` with `wrapLabel` renders a label class whose CSS (source read)
  has no `ellipsis`, `nowrap` or `overflow: hidden`.
- CastTable passes `wrapLabel` to every voice cell.
- The default PlayToggle CSS and markup are unchanged (snapshot).

**Mechanism:**

- **CastTable:**
  - passes `truncate={false}` and `pinnedPlacement="body"`;
  - Role is `fit: 'fill'`;
  - Lines and Scenes are `fit: 'content'`, keep priorities 1 and 2 (K: "Scenes
    then Lines drop"), and stay end-aligned with tabular figures;
  - Voice is `fit: 'fill'`, with `fitInset` = the PlayToggle glyph plus its
    gap, read from the CSS;
  - the subtitle is unchanged.
- **PlayToggle:** a new provisional `wrapLabel` prop. The label uses
  `white-space: normal; overflow: visible; text-overflow: clip;
  overflow-wrap: normal`, and the button aligns its content to the start and
  stretches in height.
- Every other PlayToggle consumer (VoiceBrowser, TakeList, and KP5 TakeStack
  once it lands) keeps the default.

**Checks:**

- **jsdom:**
  - column config: `fit`, priorities and `fitInset`;
  - `fitColumns` over the stubbed `textTracks` output at the widths that
    correspond to 260 and 320 (Scenes drops before Lines; a pure test);
  - the existing CastTable, CastWorkspace, cast-fixtures and PlayToggle tests
    stay green.
- **Native (§7):**
  - at 260 and 320 Roles widths, role names wrap at spaces ("YOUNG / WOMAN");
  - "Zubenelgenubi" and a 40-character "{name} ({accent})" are never clipped;
    the §3.3 check covers the label and its text nodes;
  - Lines and Scenes at `1111` and `8888` fit;
  - the mutation control fails against the old label CSS.

**Files:**

- `components/svelte/CastTable.svelte` and `components/svelte/PlayToggle.svelte`;
- the generated declarations;
- `CastTable.test.js` and `PlayToggle.test.js` (create it if it is absent);
- the common files.

**Depends on K1 and K3.**

### K5: facet summary (opt-in) and search scope (#185)

**Red, FacetMenu:** with `summary="count"`:

| Chosen | Visible text | Accessible name |
|---|---|---|
| none | "Tone: Any" | "Tone: Any" |
| Firm | "Tone: Firm" | "Tone: Firm" |
| Firm, Warm | "Tone: Firm, Warm" | "Tone: Firm, Warm" |
| Bright, Firm, Warm | "Tone: 3 chosen" | "Tone: 3 chosen: Bright, Firm, Warm" (Minor 1, label in name) |

Without the prop, the output is unchanged.

**Red, search:** `search covers every descriptive field but never ids or URLs`.

- "test-media" (in `sampleURL`) and an id-only query match nothing.
- The existing `hidden description`, `rare-tag` and `Local` cases still match.
- The test title is reworded from "every supplied field" (Minor 7).

**Mechanism:**

- **FacetMenu:** `summary` takes `'list'` (the default) or `'count'`. The
  trigger wraps.
- **VoiceBrowser:**
  - passes `summary="count"`;
  - search excludes `id`, `providerId` and `sampleURL` only, as #185 and product
    ask.

**Checks:**

- The FacetMenu focus-restore and layering tests are unchanged.
- The default output is unchanged.

**Files:**

- `FacetMenu.svelte` and `VoiceBrowser.svelte`;
- the generated declarations;
- `FacetMenu.test.js` and `VoiceBrowser.test.js`;
- the common files.

No code dependency on KP2.

### K6: `VoiceBrowser` host-declared trait fields

**Red (jsdom):** `host fields set columns, facets and search; one distinct value
draws no column or facet except Tone`.

- **Fixture:** the 30 captured voices from `voices.json`, plus labelled
  diagnostic traits (D62/D74). Accent is uniform, there are two Genders, three
  Age bands, and one uniform Tone variant. For ethnicity the fixture has three
  kinds of voice:
  - **labelled** prebuilt voices, carrying two distinct free-text labels;
  - **unlabelled** prebuilt voices, with no label;
  - **designed** voices, whose label's source is "designed by Khaos".
- **Columns:** the order is Play, ✓, Name, Tone, Gender, Age. There is no
  Accent column and no Accent facet (C4).
- **Tone:** a Tone column is drawn even when every voice has the same tone
  (Minor 8; K: "always stay").
- **Ethnicity (replaced C6):**
  - no column;
  - the Perceived ethnicity facet lists exactly the distinct labels served,
    from both the labelled and the designed voices;
  - unlabelled voices appear under no facet value, and they show when the facet
    has no selection;
  - searching a label finds exactly the voices that carry it.
- **C11:** the host declares the Perceived ethnicity field with product's §5
  note as its `note`: "Labels describe how a voice sounds to a listener, or how
  Khaos designed it. Each voice's details give the source." That exact text is
  the facet's `aria-describedby` target, outside the menu. A second field with
  the generic note keeps its own text, and a field with no `note` shows none.
- **Glyph columns:** Play and "Current voice" are hidden-label column headers.
- **Facet note:** a field's `note` renders outside the menu, and the menu has
  `aria-describedby` pointing to it (M8).
- **Stable floors:** a query and a facet change leave the `textTracks` count
  and the tracks unchanged (§3.4).

**Red (pure, M7):** `voiceColumns(fields, voices, marks)` is a new pure helper
in `components/svelte/lib/voice-fields.js` that produces the column list.
`fitColumns` is run over it, with stubbed `textTracks` floors, at stepped widths.
Columns drop Pitch, then Language, Accent, Age, Gender and Used, while Play, ✓,
Name and Tone stay (C3).

**Mechanism:**

- `fields?: readonly VoiceField[]`. The typedef lives in `lib/types.js`:

  | Property | Purpose |
  |---|---|
  | `key`, `label` | Identity and header |
  | `value(voice)` | Host-formatted value |
  | `source?(voice)` | Profile suffix only |
  | `priority?` | Drop order; 0 never drops; Used is 1 |
  | `column?`, `facet?`, `search?` | Each defaults to true |
  | `note?` | Host copy for the facet |

- **Defaults:** with no `fields`, today's five fields apply. The
  2-or-more-distinct-values rule (over `voices`) applies to every field except
  Tone.
- **Tracks:** trait columns are `fit: 'content'`. Name is `fit: 'fill'`, with a
  minimum of 120. Used is `fit: 'fill'`, with a 120 floor and priority 1.
- **Table props:** `truncate={false}` and `measureRows={voices}`. Play and
  Current are `labelHidden`, and Current is relabelled "Current voice".
- **FacetMenu `note`:**
  - it renders in the popover above `MenuContent`, outside `role="menu"`, as
    plain text with an id;
  - `MenuContent` gets `aria-describedby={id}`;
  - the host supplies the note, and the kit never infers provenance.
- **Search with `fields`** (moved here from K5): it covers the name, the
  description and each field whose `search` is not false.
- **Types:** the `facets` and `onfilter` keys widen to `string` (CHANGELOG).

**Checks:**

- **Values:** a blank cell where a value is missing, and the count stays
  visible. Labels that differ only in case stay distinct (Engine's data
  hygiene).
- **Order:** facets follow field order.
- **Alpine typecheck (Minor 9):** in the builder's own khaos-alpine Treehouse
  lease, `npm pack` the kit and run Alpine's `svelte-check` against it. Report
  any errors from the widened facet type. This counts as one heavy job.
- **Native (§7):** Voices at 400, 444, 768 and 1440px, the §3.3 no-clip sweep,
  and the §3.6 timings at 576 rows.

**Files:**

- `VoiceBrowser.svelte` and `FacetMenu.svelte`;
- `lib/types.js` and `lib/voice-fields.js` (new);
- the generated declarations;
- `VoiceBrowser.test.js` and `FacetMenu.test.js`;
- `fixtures.js`;
- the common files.

**Depends on K1, K2 and K5.**

### K7: `VoiceProfile` part

**Red:** `the profile lists every declared trait in field order with source
suffixes, then the description and footer`.

- The region is named by the host's `label` ("Zubenelgenubi details"). The kit
  has no default copy (Minor 6).
- A trait dropped from the table still gets a line, and so does a
  single-valued trait.
- "Age 40s · from Google's description".
- "Perceived ethnicity {label} · labelled by listening, Dec 2026".
- A missing trait has no line and no "Unknown".
- The description is verbatim.
- The host's footer follows.
- The `note` follows Tone (C7).
- **Tab stop:**
  - fits: no `tabindex`;
  - overflow stub: `tabindex="0"`;
  - overflow ends while focused: focus is kept, and `tabindex` is removed on
    blur;
  - a new `voice` resets `scrollTop` to 0.

**Mechanism:**

- **Props:** `voice`, `fields` (`VoiceField[]`), `label`, `note?`, `footer?`
  and `uiId`.
- **Markup:** `<section aria-label={label}>`, containing:
  - a `<dl>` of field lines, each with " · {source}" when the host supplies a
    source;
  - the description paragraph (at most 70ch, secondary text);
  - the footer.
- **Text:** never clamped.
- **Overflow:** `max-height: var(--voice-profile-max, none); overflow: auto`.
- **Keyboard (designer Q1, truthful, M9):**
  - A `ResizeObserver` toggles `tabindex="0"` while the content overflows.
  - It keeps focus if the overflow ends while focused.
  - It scrolls to the top when the voice changes.
  - Native scroll keys only.
  - An inset focus ring on `:focus-visible` only.
  - **A pointer click on an overflowing profile may give it focus**, which is
    native behaviour. Text selection is not blocked, and no ring shows for a
    mouse click.
  - **The scrollbar's visibility follows the platform setting.** macOS overlay
    scrollbars hide it, and the kit adds no custom scrollbar. This falls short
    of the designer's "kept visible"; see Q1.
- **No motion** (Alpine's). Not a live region. No play control.

**Checks:**

- **States:** no fields (tone only), partial values, a long description, both
  themes.
- **Native (§7):**
  - At 768px with a long description, Tab reaches it and ↓ scrolls it.
  - With a short description, Tab skips it.
  - A mouse click inside it, then drag-selecting text, selects the text, and
    `:focus-visible` does not match.
  - Contrast in both themes.
- **Source read:** 70ch, no transition, the ring only under `:focus-visible`.
- **Packaging:** the new-export list in §4's "common files":
  - the `storyCast` filing in `taxonomy.js`, which `check-taxonomy` checks;
  - every export-count mention flagged by `check-export-count`;
  - the barrel and index;
  - `docs/using-the-library.md`;
  - the consumer probe;
  - `props-schema.test.js` expectations.

**Files:**

- `components/svelte/VoiceProfile.svelte`, new, with its generated declaration;
- `index.js` and `index.d.ts`;
- `VoiceProfile.test.js`;
- `fixtures.js`;
- `apps/catalog/src/taxonomy.js`;
- `docs/using-the-library.md`, and any other export-count mention that
  `check-export-count` flags;
- `scripts/check-consumer.mjs`;
- `props-schema.test.js`;
- the common files.

**Dependencies:** this part can be prepared separately. It needs only the
`VoiceField` typedef, which lands with whichever of K6 and K7 merges first.
Alpine's adoption needs K6 in the same release.

### Not in this release: long facet menus (formerly K8)

UI Lead (relayed): "do NOT admit K8 to this release; retain as separate
follow-up". The designer's contract (khaos-home `f7dca5e`, `designer-kit-115-answers.md` Q3) goes to
its own plan and its own red team when it is admitted.

## 5. Acceptance map

| Criterion | Kit check |
|---|---|
| C1: the Narrator is first below the header with its full subtitle, at 260–1440, including with no characters, while loading and on error | K3 reds 1 and 2, K4 red 1, the native sweep |
| C2: no ellipsis or clipping, including a 40-character name with its accent | K1 red 3, K4 red 2, the §3.3 native check with its mutation control |
| C3: the drop order holds, and Play, ✓, Name and Tone never drop | K6 pure red |
| C4: a trait with one value gets no column or facet (Tone excepted), and still shows in the profile | K6 red, K7 red |
| C5: a curated value shows with its suffix, plus the facet note, reachable by assistive technology | K6 red (`aria-describedby`), K7 red |
| C6, as replaced by `product-arch-decisions.md` §2 (from K's `rulings.md` lines 14–15): "Perceived ethnicity appears in the profile labelled 'Perceived ethnicity' with its source; as a facet listing exactly the distinct labels served; and in search, where searching a label finds the voices carrying it. It is never a table column." The suggestion-input clause is Engine's | K6 red (labelled, unlabelled and designed fixture), K7 red |
| C11 (`product-arch-decisions.md` §7): the Perceived ethnicity facet always shows the §5 note; other facets keep the generic note rule | K6 red (§5 text as host copy, via `aria-describedby`) |
| C7: the profile of a tone-only voice shows Tone and the host's note | K7 red |
| C8: the Narrator's counts show when served, and are empty (never 0) when not | K4 red 1 |
| D2: glyph column headers are hidden but still named | K2 red, K6 red |
| D3: the count summary is opt-in, and search never matches ids or URLs (#185) | K5 reds |

## 6. Scheduling, PR order and release

**Gate:** plan review passed, an explicit scheduling decision, and Perform
first. No #115 code and no heavy job before all three.

```text
K2, K5, K7       no code dependency on KP2
KP2 merged ─> K1 ─> K3 ─> K4
K1 + K2 + K5 ─> K6
K1–K7 merged ─> one #115 release
```

- **One combined release.** A split is revisited only on a concrete, measured
  adoption need that K authorizes.
- Each PR bumps the version from the manifest on main as merged. No version
  number is guessed here.
- **Release consent:** UI Lead confirms with K directly, because the record in
  `rulings.md` is a relay. Then run `scripts/release-lib.sh` on a green main.
- Serialize the shared files: `fixtures.js`, `index.js`, the consumer probes,
  `CHANGELOG.md`, the version, and `PlayToggle.svelte` (KP5).

## 7. Verification and the native harness (M5)

**Gates.** Run targeted Vitest, then the `gates.yml` sequence serially, keeping
each exit code:

1. `npm ci`
2. `npm test --workspace apps/catalog`
3. `npm run check-coverage`
4. `npm run check-export-count`
5. `npm run check-types`
6. `npm run check-icons`
7. `npm run check-citations`
8. `scripts/check-issue-refs.test.sh`
9. `npm run check-issue-refs`

Exit 2 is red.

**Native harness.**

| Item | Setting |
|---|---|
| Driver | Python Playwright 1.54 |
| Browser | Launched with an explicit `executable_path` to the cached Chrome for Testing 159.0.8154.6 binary: `/Users/k/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing` |
| Download | None. No `playwright install` |
| Profile | Isolated |
| Page | The catalog dev server in the builder's own Treehouse lease, on its own port (never 5173) |

**Why the explicit path.** Driver 1.54's own `browsers.json` pins chromium
**1181** (Chrome 139), and that build is not cached. Launching without an
explicit path would try to resolve 1181 and fail.

**Precedent.** kit178 used Node Playwright with `executablePath` pointing at
chromium-1255. The binary's path was confirmed by `find` on 2026-12-13. That a
1.54 driver drives a Chrome 159 binary is **unverified** until step 0 below.

**Step 0, the smoke launch**, before any red of any native-gated part:

1. Launch that binary through the driver.
2. Open `about:blank`, then the catalog page.
3. Record `browser.version`, the driver version, the page title, and the exit
   status and output, in the evidence.

If step 0 fails, **every native-gated part (K1, K3, K4, K6, K7) is CANNOT RUN**.
UI Lead then chooses a different driver, for example Node Playwright as in
kit178, before K1 starts. No builder substitutes a driver on their own.

**Blocking.** The native evidence is required for K1, K3, K4, K6 and K7.
**CANNOT RUN blocks the PR.** It is a red, not a pass. The builder reports it
to the parent, and nothing substitutes jsdom.

**Evidence handling.**

- The script stays outside the kit tree. It is not committed: the kit has no
  Python or e2e infrastructure, and adding some is out of scope.
- The script's SHA-256, its command, its output and any screenshots go in the
  PR evidence.
- The reviewer re-runs the same script on the exact head.
- Regression protection after the merge rests on the jsdom pure and source-read
  tests. That limit is stated in each PR.

**Red evidence**, kept outside the worktree:

- the base SHA;
- source hashes;
- the SHA-256 of the tests-only patch;
- the command;
- the failing output.

## 8. Safety and capacity

- No secret on a command line, no environment printing, and no secret-bearing
  files.
- At most two machine-wide heavy jobs: the Alpine `svelte-check` and the native
  runs each count as one. Run `df` before dispatching.
- Treehouse leases only. Never touch another agent's lease or port 5173.
- No attribution trailers.
- No PR before the reviewer passes it.

## 9. Open questions

| # | Question | For | Default in this plan |
|---|---|---|---|
| Q1 | The designer wanted the profile's scrollbar "kept visible", but macOS overlay scrollbars cannot guarantee that without custom styling. Accept the platform behaviour, or ask for a visible overflow cue? | Designer | Platform behaviour. No custom scrollbar |
| Q2 | Keep Tone always drawn (K's "always stay"), even though product's rule says a column needs 2 or more distinct values? | Product | Tone is always drawn |
| Q3 | Should pinned rows take part in KP1's multi-select? | KP1 owner | Not decided here |
| ~~Q4~~ | **Closed.** Product supplied the Perceived ethnicity note wording (`product-arch-decisions.md` §5). K6 tests it as host copy | — | — |
| Q7 | Keep or defer §3.2 (font-load re-measure)? | UI Lead | **Decided 2026-12-14:** Option B, defer (§3.2) |
| Q5 | Confirm release consent with K | UI Lead, with K directly | No tag until confirmed |
| Q6 | Which local font file should the font-load witness use? It needs a wider face than system-ui | Builder, reporting to UI Lead | Any installed face, with its path and SHA-256 recorded |
