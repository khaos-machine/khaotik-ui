# Cast legibility kit parts (Alpine #115): implementation plan

**Goal:** Give Alpine's Cast pane the kit parts it needs so that no name, trait,
header or subtitle is cut, the Narrator reads as a role under the column header,
voices carry host-declared traits, and the selected candidate is described in full.

**Architecture:** Three opt-in `DataTable` capabilities (no-truncation mode,
hidden glyph-column labels, pinned rows in the body). Each one leaves the
default path byte-for-byte in behaviour. `CastTable` and `VoiceBrowser` adopt
them. `VoiceBrowser` takes host-declared trait fields (accessors, not Engine
field names). `FacetMenu` gets a count summary. One new host-agnostic part is
added: `VoiceProfile`. Hosts own every word of copy, every value and every
source string. The kit owns layout, measurement and keyboard mechanics.

**Tech stack:** Svelte 5 runes, JavaScript with JSDoc, generated declarations,
Vitest and testing-library, a canvas 2D context for text metrics (precedent:
`lib/atlas/drawing.js`), and the semantic tokens. No new dependency.

**Status:** planner revision 3 for UI Lead (the kit lead), 2026-12-13. It
folds in UI Lead's first review (relayed by the coordinator) and the
designer's answers. Not
red-teamed, not plan-reviewed, not built. **No #115 code and no heavy work
until this plan has passed review and there is an explicit scheduling
decision. Perform (KP2 onward) stays first.**

**API status:** every new name in this plan is **provisional, opt-in and
documented**: `truncate={false}`, column `fit` and `fitInset`, `labelHidden`,
`pinnedPlacement='body'`, `measureRows`, `fields` and `VoiceField`, and
`FacetMenu` `summary` and `note`. JSDoc marks each one "provisional" until a release has been
adopted. No default path changes, except where §4 names the change.

**Revision 2 changes (UI Lead's review):**

- the API names are kept, as provisional;
- `FacetMenu` keeps its public default, and Cast opts in to the count summary;
- the estimates note is a host-supplied option, and the kit infers no
  provenance;
- Alpine owns the profile's motion, and the kit owns its content, overflow and
  keyboard access;
- the budgets are provisional and need a measurement protocol, and zero
  recomputation on virtual scroll is a functional gate;
- one combined release;
- relayed consent is corrected;
- the stale C6 is replaced;
- `VoiceProfile` can be prepared separately from its adoption.

**Revision 3 folds in the designer's answers**
(`/private/tmp/claude-501/s/882258686977/scratchpad/designer-kit-115/answers.md`,
uncommitted scratchpad, read 2026-12-13):

- **Q1:** the profile is a keyboard stop only while it overflows. Its contract
  is in K7.
- **Q2:** floors are fixed to the whole supplied catalog, built in K1, and
  VoiceBrowser passes its full `voices`.
- **The designer's Q3** (long facet menus with type-to-filter and accent
  groups): this is planned as **K8, a separate optional part, with scope pending
  product and UI Lead**. It is not folded into K5 or K6, and it is not in the
  release unless both admit it.

## 0. Authority, inputs and baseline

| Input | Revision | Role |
|---|---|---|
| `docs/research/evidence/2026-12-13-voice-phases/cast-legibility-design.md` | khaos-home `fc06ddb` | Designer's definition (D1–D6, §4 widths, §5 semantics, §7 risks) |
| `docs/research/evidence/2026-12-13-voice-phases/product-cast-decisions.md` | khaos-home `fc06ddb` | Product. **It wins any conflict with the design** |
| `docs/research/evidence/2026-12-13-voice-phases/rulings.md` | khaos-home `fc06ddb` | K's rulings. These override product where they speak |
| Kit source | `lib-0.219.0` = `origin/main` = `796d32c3d754e48bbfa39bce5a39c8dda2be0384` (measured 2026-12-13 with `git rev-parse`) | Baseline for every citation below |
| KP2 (#186) current row | `origin/feat/perform-kp2-current` head `c47c852` | Overlap only. It is **not on main**, and `gh pr list --state open` returned no open PR on 2026-12-13 |
| Template | kit `bdac3d5` (`docs/plans/2026-12-13-perform-release1-kit.md`, on branch `docs/perform-release1-kit-keyboard`, not main) | Shape of this plan |

**Rulings carried (quoted, not proposals):**

- K, #81, kept by product: "Narrator: a pinned row with the subtitle 'Action
  and description'". The subtitle stays. Product §1.3 closed the designer's
  "Reads the action lines".
- K, #81, in the sketch: the Narrator row comes after the column header (design §0).
- K, #94 §2: names are never truncated.
- K, #81: "Play, ✓, Name and Tone always stay." These never drop for width.
- Product §2: the drop order, first to last, is **Pitch → Language → Accent → Age → Gender → Used in
  this story**. Columns are drawn left to right as Play, ✓, Name, Tone, Gender, Age,
  Accent, Language, Pitch, Used in this story. A trait column is drawn only with 2 or more
  distinct values. Region, Persona and Context are not columns.
- K, 2026-12-13 (`rulings.md`): ethnicity is "Also filter and search". It is a facet and a search
  term as well as a profile line with its source. Labels are "Free text", so the facet lists the
  distinct labels in use. **This overrides product's profile-only rule (product §1.7, C6).**
  Ethnicity is still not a table column, because K's ruling adds filter and search, not a column.
- **Relayed, not consent:** `rulings.md` records K's "Build and release" for the #115 kit work.
  That record was written by a lead, so this plan treats it as a relay. **UI Lead confirms release
  consent with K directly** before any tag. This plan claims no release authority.
- Product §4: the profile copy is exact. The profile's accessible name is "{name} details". The
  tone-only line, the footer and the source suffixes are the host's strings.

**Evidence limits:** nothing here was rendered or run. Every width is the
designer's estimate. Alpine's font loading is **unverified**: the kit's
`--font-sans` is `"Inter",system-ui,…` (`tokens/tokens.css:145`), and the kit
ships no `@font-face` (a `git grep` for `font-face|woff` in `tokens` and the
catalog returned nothing), so the host loads any web font.

## 1. Source facts that shape the change (at `796d32c`)

| Source | Fact | Consequence |
|---|---|---|
| `DataTable.svelte` style `.table__header, .table__cell` | `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`. `.table__subtitle` also ellipsizes. `.table--wrap .table__cell` uses `overflow-wrap: anywhere`, which breaks inside words | The no-truncation mode needs its own CSS class. Reusing `wrap` would break words, against design D2.2 |
| `DataTable.svelte` `variableRows`, `measure`, `itemOffsets`/`offsetWindow` | Measured-row virtualization already exists for `wrap` and subtitles. Heights reset when `tracks` or `width` change | The no-truncation mode joins `variableRows`, so no new virtualization path is needed |
| `lib/table.js` `trackFloor`, `fitColumns` | The floor is read from the first px of `minmax(Npx, …)`. Columns drop by `priority`, highest first, until the floors fit | Measured floors are emitted as `minmax(<floor>px, …)` tracks. `fitColumns` and `trackFloor` stay unchanged |
| `DataTable.svelte` pinned block | Pinned rows render **above** the header in their own rowgroup with a hairline. `aria-rowindex` is k+1 and the header is `pinned.length + 1`. The keyboard walks into them with `pinnedTarget` | The new placement keeps the pinned rows outside `items`, so sort, filter, count, type-ahead and KP1's row model are untouched, and only changes where they render |
| `CastTable.svelte` | Role `minmax(100px, 1fr)`, Lines/Scenes `48px`, Voice `minmax(120px, 1fr)`. The Narrator subtitle is hard-coded | Adopt the new modes. No subtitle prop is needed (product kept K's words) |
| `VoiceBrowser.svelte` | `fields` is a closed five-key list. Trait tracks are a fixed `80px`. A column shows with **1** value (`field.values.length`) and Tone always shows. Search matches `Object.values(voice)`, which includes `sampleURL` and `id` (#185). The Play and Current headers print text | Host-declared fields, the 2+ rule, measured tracks, hidden glyph labels and a scoped search |
| `FacetMenu.svelte:14,34` | `shown = values.join(', ')`, and the aria-label repeats it | "N chosen" from 3 values. The accessible name keeps the full list |
| `lib/types.js` `Voice` | Fixed optional fields. `gender` is a lowercase enum | Fields read values through host accessors. The `Voice` type is not widened |
| KP2 `c47c852` diff to `DataTable.svelte` | It adds `current`, `focusedKey` retention, a `mounted` index list, absolute rows with `style:top`, `pinnedTabStop` and `gridTabStop` derivations, `followCurrent` over variable rows, and `tabindex="-1"` on the body | The DataTable parts below **must be based on main after KP2 merges**. They edit the same header, pinned, window and tab-stop code |

## 2. Overlap with in-flight kit work

| Item | State, 2026-12-13 | Overlap | Resolution |
|---|---|---|---|
| **KP2 #186**, current row (`c47c852`) | Branch only. No open PR. Kit release 1 | It rewrites the window rendering (absolute rows), pinned tab stops and focus retention. Part K3 moves pinned rows into the body scroller and adds an offset to every `topOf` and scroll call that KP2 introduces (`scrollIntoView`, `followCurrent`). K1 adds variable rows that KP2's `followCurrent` must settle over | **K1 and K3 start from main after KP2 merges.** K2, K5 and K7 do not touch the window code, so they have no code dependency on KP2. Like every part, they still wait for plan review and an explicit scheduling decision, and Perform goes first. K3 re-runs KP2's current-follow and retention tests with pinned rows in the body |
| **KP1 #192**, multi-select | Open. Kit release 3 | It adds a coarse-pointer checkbox column with a **visible** tri-state header control, and ranges "over the row model" | K2's hidden label applies only to a column that opts in, so KP1's header checkbox is unaffected. K3 keeps pinned rows out of `items`, so KP1's ranges and ⌘A are unchanged. KP1 still has to decide whether pinned rows join a selection; this plan does not decide that. KP1's checkbox column declares no `fit`, so it keeps its declared width |
| **#184**, provenance slot and host glyph names | Open | Same files (`VoiceBrowser`, `CastTable`). It covers **row** play-button names, not header labels | Not in this plan. K2's hidden header label is a column header's name and does not touch PlayToggle names. Serialize PRs on shared files |
| **#185**, search matches `sampleURL` | Open | It is part K5 | K5's PR closes #185 |
| #72 and #73 (DataTable scroll and focus of the host selection) | Open, older | None that this plan changes | Untouched |

## 3. Cross-cutting specification (before any build)

UI Lead required these settled first. They apply to K1 and to every adopter.

### 3.1 Text measurement and the word floor

- **What is measured:** for each column that declares `fit` in a table with
  `truncate={false}`, the kit measures the column's text value
  (`col.value(row)`) and its subtitle (`col.subtitle(row)`) over **every row
  supplied for measurement**: `measureRows` when it is given, otherwise `rows`
  plus `pinned`. That is not the window, not `shown`, and not
  only the rendered rows. The header label is measured too, unless the column
  hides it (K2).
- **Word floor:** the widest *token* after splitting at whitespace and **after**
  each hyphen ("Easy-going" → "Easy-", "going"). This set of break points is a
  subset of the browser's line-break opportunities, so the measured floor is
  never narrower than what the browser needs. Any extra break the browser
  allows (after "/", say) only makes the real need smaller.
- **Content width** (for `fit: 'content'` columns): the widest whole value on one
  line, including the header label.
- **Track:** `fit: 'content'` → `minmax(<floor>px, <content>px)`.
  `fit: 'fill'` → `minmax(<max(floor, declared px minimum)>px, 1fr)`. Every
  width adds the cell's inline padding (read from computed style: twice
  `--spacing-xs`) and the column's `fitInset` (px of non-text content such as a
  glyph). It is then rounded up with `Math.ceil`, plus 1px against differences
  between canvas and layout metrics. A column without `fit` keeps its declared
  `width`.
- **How:** a pure helper in `lib/table.js`,
  `textTracks(columns, rows, measure) → Map<key, {floor, content}>`, takes an
  injected `measure(text, font) → px`. The component supplies the measurer: one
  canvas 2D context whose `font` is the **computed** `font` shorthand of the
  grid (cells), of a header cell (headers) and of a subtitle (caption). Results
  are cached in a `Map` keyed by font and text, and the cache is cleared when a
  font string changes.
- **No canvas** (SSR, or jsdom without a stub): the helper returns nothing, the
  declared widths stand, and the no-ellipsis CSS still applies. This must not
  throw (the RULES "module that throws at evaluation" class).
- **Assumption, documented in the JSDoc:** letter-spacing is 0 (`--data-md-track`
  and `--caption-track` are both `0`, `tokens.css:155-156`). A non-zero track is
  added per character only if a token changes. That is not built now.

### 3.2 Native font-load re-measure

- Re-measure once after `document.fonts.ready` resolves and on every
  `document.fonts` `loadingdone` event. Listeners are added in an `$effect` and
  removed on destroy. On re-measure the computed font strings are read again;
  if one has changed, the cache is cleared and tracks are recomputed.
- Re-measure does **not** run on scroll, sort, selection, focus or current
  change. Changing tracks resets the measured row heights (the existing effect
  on `tracks`), so rows re-measure through the existing ResizeObserver path.
- **Native witness (builder):** in the native Chromium harness, register a
  `FontFace` that is wider than the fallback for the grid's family, and delay its
  load. Before the load, assert that the floors match the fallback. After
  `loadingdone`:
  - assert exactly one recompute;
  - assert that every rendered cell, header and subtitle has `scrollWidth <=
    clientWidth` and a computed `text-overflow` other than `ellipsis`;
  - assert that no column jumped while scrolling afterwards.
- Alpine's own font loading stays **unverified** until Alpine's adoption e2e.

### 3.3 Wrap rules (`truncate={false}`)

- Cells, headers and subtitles: `white-space: normal; overflow: visible;
  text-overflow: clip; overflow-wrap: normal; word-break: normal`. Text breaks at
  spaces and hyphens only, never inside a word. `wrap`'s `overflow-wrap:
  anywhere` is not used. Headers wrap too, never ellipsize, and align to the top.
- Rows are top-aligned (`align-items: start`, as in `wrap`). The minimum row
  height is the effective one: 24px fine, at least 32px coarse (C1). A row grows
  to fit its tallest cell.
- Full-cell glyph buttons keep the existing `.table__cell:has(button)` stretch,
  so they fill the grown row's height.
- Order when the pane is too narrow (design D2): fit, then wrap, then drop
  optional columns by `priority` (unchanged `fitColumns`, using the measured
  floors), then scroll sideways under `--table-floor` (unchanged). Nothing
  shrinks below its floor.
- `wrap` and the default path are unchanged. Passing both `wrap` and
  `truncate={false}`: the no-truncation rules win. This is documented and tested.

### 3.4 Interaction with virtualization

- `truncate={false}` sets `variableRows`. Unseen rows use the effective-height
  estimate. Rendered rows are measured by the existing `measure` action and
  batched to one update per frame.
- Floors are global over the supplied rows, so tracks never change while
  scrolling. **This is a functional gate, not a budget:** a test asserts that
  the measure call count and the `tracks` string are unchanged across a virtual
  scroll through the whole list, in jsdom with a counting measurer stub and
  natively. A failure blocks the PR.
- KP2's `followCurrent` already loops until `offsets` settle. K1 adds no second
  scroll path.
- **Floors are stable while filtering (designer Q2).** A new provisional,
  opt-in `DataTable` prop, `measureRows?: readonly any[]`, holds the rows whose
  text sets the floors. It defaults to `rows` plus `pinned`. `VoiceBrowser`
  passes its full, unfiltered `voices`, so typing a search or choosing a facet
  never changes a column's width, drops a column or brings one back. Floors
  change only when `measureRows` changes (a reload, a new voice) or a font
  loads. `CastTable` needs nothing, because it never filters. **Functional
  gate:** a search keystroke and a facet change each make 0 measure calls and
  leave the tracks string unchanged.

### 3.5 Row height, keyboard and accessibility

- Keyboard: no new keys. PageUp and PageDown keep using the effective height for
  their page estimate, as in `wrap`. Home, ↑ and ↓ into pinned rows are
  unchanged by K3, which changes only where pinned rows render.
- Hidden glyph labels (K2) stay `role="columnheader"` and take their accessible
  name from visually hidden text, using the kit's existing `.visually-hidden`
  recipe (`EngineDetails.svelte:170-175`, `clip-path: inset(50%)`).
- The no-truncation mode removes the need for tooltips or titles, and none are
  added.
- Pinned rows in the body (K3): they keep `role="row"`, selection, focus ring,
  busy mark, KP2's `aria-current` and their tab-stop rules. Their
  `aria-rowindex` becomes k+2 (the header is 1). Body rows become
  `pinned.length + i + 2`, the same as today. `aria-rowcount` is unchanged.
- Touch: the 32px minimum, whole-cell glyph hits, and double-tap never casts.
  All of this is existing behaviour, kept by regression tests.

### 3.6 Performance budget (provisional) and how it is measured

The numbers are **provisional**. They become binding only after the
measurement protocol below has produced a baseline that UI Lead accepts.

| Case | Provisional budget (median) |
|---|---|
| First floor computation, 2,200 rows × 8 `fit` columns, cold cache | ≤ 50 ms |
| Re-measure after `loadingdone` (cache cleared), same size | ≤ 50 ms |
The former 8 ms search-keystroke budget is withdrawn. With `measureRows`, a
keystroke makes no measurement at all, which is now a functional gate.

**Functional gates, not budgets** (they block the PR whatever the timings say):

- a virtual scroll through the whole list makes zero measure calls and zero
  track changes (§3.4);
- a search keystroke or a facet change in `VoiceBrowser` makes zero measure
  calls and zero track changes (§3.4);
- the DOM holds the window, the overscan and KP2's one retained row, unchanged
  from today.

**Measurement protocol:**

- **Machine:** the builder names the machine (model, CPU, RAM, macOS version)
  and the Chromium version, and records them with the results.
- **Real fonts:** the grid uses a real loaded web font, Inter, loaded through a
  `FontFace` from a font file already on the machine. The run records the file's
  path and SHA-256, and makes no download. A fallback-only run does not count.
  If no Inter file is present, the builder reports this as CANNOT RUN for the
  budget and does not substitute another font.
- **Scripted dataset:** a committed, deterministic generator script in the test
  tree builds the 2,200-row diagnostic set. It is labelled diagnostic per
  D62/D74: the 30 captured voices from `voices.json` repeated with index
  suffixes, plus a fixed list of long values (40-character names, hyphenated
  tones). The script and its output hash go in the evidence.
- **Repeated runs:** 5 warm-up runs are discarded, then 30 measured runs per
  case, each in a fresh page load for the cold cases. Report the minimum, the
  median, p90 and the maximum, plus the raw values file.
- **Measure before optimizing:** the first implementation is the
  straightforward one. It is measured under this protocol before any
  optimization, such as measuring only distinct strings. An optimization is
  added only when a measured median misses its budget, and it is then
  re-measured. A changed number needs UI Lead's agreement, recorded in the PR.

## 4. The parts

Each part is one PR, reversible by reverting that PR alone, with its own red
witness and evidence. The workflow follows the template (`bdac3d5`, "Dependencies
and PR order"):

1. Write the red witness and run it on the unchanged base.
2. Seal the tests-only patch outside the worktree.
3. Implement.
4. Get green plus causal controls.
5. Integrate the generated declarations, fixtures, `package.json`,
   `package-lock.json` and `CHANGELOG.md` bump.
6. Run all configured gates.
7. Get an independent reviewer PASS on the exact head.
8. Open the PR. It merges on green `gates / gates`.

Every builder and reviewer brief reports coverage of the changed lines, with
uncovered new lines named.

### K1: `DataTable` no-truncation mode

**First red:** in `apps/catalog/src/components/DataTable.test.js`, add
`no-truncation mode floors a fit column at its widest word across all rows, not the window`.
Stub `HTMLCanvasElement.prototype.getContext` with a deterministic measurer
(width = characters × 7). Use 1,000 rows, `overscan: 0` and a 240px viewport.
The longest word sits in row 900, outside the window. Assert:

- the column's track in `--table-cols` starts `minmax(<7×len + padding + 1>px`;
- the grid has the no-truncation class and not `table--wrap`.

The baseline has no `truncate` prop or `fit` column, so the test fails on the
track assertion.

**Second red:** in the source-read test (`cast-density.test.js` pattern,
`readFileSync` of the component with comments stripped), add `no-truncation CSS
never ellipsizes and never breaks inside words`. Assert that the no-truncation
selectors set `text-overflow: clip` and `overflow-wrap: normal` for cells,
headers and subtitles, and that `overflow-wrap: anywhere` appears only under
`.table--wrap`. jsdom cannot see CSS (RULES, "Testing and delivery" class 1),
so this source read is required.

**Mechanism:**

- New `DataTable` prop `truncate?: boolean`, default `true` (the legacy path).
- New `Column` fields in `lib/table.js`: `fit?: 'content' | 'fill'` and
  `fitInset?: number`.
- New pure helper `textTracks` (§3.1).
- Font-load listeners (§3.2).
- New prop `measureRows?: readonly any[]` (§3.4), default `rows` plus `pinned`.
  A test asserts that changing `rows` with `measureRows` unchanged makes 0
  measure calls and leaves the tracks string unchanged.
- `variableRows` includes `!truncate`.
- The class `table--whole` (the name is the builder's choice) carries §3.3's CSS.
- The default path and `wrap` stay byte-identical in output.

**Checks:**

- **Helper unit tests:**
  - hyphen split;
  - whitespace runs;
  - empty, null and numeric values;
  - header included, and excluded for hidden labels;
  - subtitle measured with the caption font;
  - `fitInset` added;
  - the declared px minimum honoured for `fill`;
  - no measurer → no tracks.
- **Component tests:**
  - `fitColumns` drops in priority order using the measured floors;
  - zero measure calls on scroll;
  - a font-change event re-measures once;
  - the legacy `truncate` default renders today's class list and tracks for the
    existing fixtures (snapshot of `--table-cols` before and after);
  - `wrap` and `truncate={false}` together.
- **Regression:** re-run the existing pinned, focus, cell-control, busy,
  loading/failed, density, repeated-id and KP2 tests.
- **Native (builder):**
  - §3.2's font witness;
  - a 260–1440px width sweep over the CastTable and VoiceBrowser fixtures that
    asserts no cell or header overflows (`scrollWidth <= clientWidth`);
  - §3.6's budget.

**Files:** `components/svelte/DataTable.svelte`, `components/svelte/lib/table.js`,
generated `DataTable.svelte.d.ts` and `lib/table.d.ts` (whichever
`build-types` produces), `apps/catalog/src/components/DataTable.test.js`,
`apps/catalog/src/components/cast-density.test.js`, a `truncate={false}` example
in `apps/catalog/src/fixtures.js` (DataTable entry, captured data), and the
common PR files.

### K2: glyph columns with a hidden header label

**First red:** in `DataTable.test.js`, add `a glyph column hides its header text
but keeps its accessible name`. A column with `labelHidden: true` and the label
"Play": `getByRole('columnheader', { name: 'Play' })` exists, and the header's
visible text node is inside a `.visually-hidden` span. The baseline renders a
plain label, so the span assertion fails.

**Mechanism:**

- New `Column` field `labelHidden?: boolean` (`lib/table.js` typedef).
- The header renders `<span class="visually-hidden">{col.label}</span>`, with a
  local `.visually-hidden` style (same recipe as `EngineDetails`).
- No sort button for a hidden-label column. A glyph column is
  `sortable: false` in both adopters today; if a host sets both, the button
  keeps the hidden label as its name.
- Excluded from the K1 header measurement.

**Checks:** sort-button and plain-header variants, `aria-sort` unchanged, and a
source-read check that the hidden recipe sits in DataTable's style block. KP1's
visible header checkbox is unaffected, because that column does not set the flag.

**Files:** `DataTable.svelte`, `lib/table.js`, generated declarations,
`DataTable.test.js`, and the common files. It edits only the header markup, so
it has no code dependency on KP2. It is still scheduled after Perform, under §6.

### K3: pinned rows placed under the header

**First red:** in `DataTable.test.js`, add `pinned rows in the body follow the
header, scroll with the body and keep their keyboard`. With
`pinnedPlacement: 'body'` and one pinned row, assert:

- in DOM order, the pinned row comes after the header row and inside
  `[data-body]`;
- its `aria-rowindex` is 2 and the first body row's is 3;
- there is no `.table__pinned` hairline element above the header;
- Home and ↑ from the first body row ask for the pinned id, as today;
- a sort or filter leaves it first and uncounted.

The baseline renders it above the header, so the DOM-order assertion fails.

**Mechanism:**

- New prop `pinnedPlacement?: 'above' | 'body'`, default `'above'` (the legacy
  path, unchanged).
- With `'body'`, the pinned rows render as a non-virtualized block at the top of
  the scroller, before `.table__spacer`. They are never windowed: hosts pass a
  few. That limit is documented and tested, with a JSDoc note that pinned rows
  are not virtualized.
- The block's measured height (`lead`, via `bind:offsetHeight`) offsets the
  body:
  - the window is computed at `scrollTop - lead`;
  - `scrollIntoView`, `reveal` and KP2's `followCurrent` add `lead` to `topOf(i)`;
  - `focusPinned` scrolls to 0 before focusing.
- Pinned rows keep their selection, focus ring, busy mark, KP2's `aria-current`,
  `pinnedTabStop`, the D1 cell treatment and no hairline.
- The header's and pinned rows' sideways scroll sync applies only to `'above'`.

**Checks:**

- KP2's current-follow and focus-retention tests repeated with `'body'`: the
  current body row is visible with `lead` > 0 and the pinned row offscreen.
- PageDown, End and type-ahead positions with `lead`.
- Wrapped pinned subtitle growth changes `lead` and the window recomputes.
- A pinned row selected while the body is scrolled away from the top.
- Fine 24 / coarse 32.
- Both placements against the existing pinned tests: all existing pinned tests
  stay green **unchanged** for `'above'`.
- **Native:**
  - Tab into a selected pinned row while scrolled;
  - ⌥↑/⌥↓ are host keys, not tested here;
  - a visual check that no hairline sits under the Narrator.

**Files:** `DataTable.svelte`, generated declaration, `DataTable.test.js`,
`cast-density.test.js` (geometry with `lead`), and the common files.
**Depends on KP2 merged.**

### K4: `CastTable` adopts the modes

**First red:** in `CastTable.test.js`, add `the Narrator is the first row under
the header, its subtitle whole`. Assert:

- the Narrator row follows the header inside `[data-body]`;
- the subtitle "Action and description" is in full;
- the grid is in the no-truncation mode;
- the Narrator's Lines and Scenes cells are empty, not "0", when absent;
- the counts show when they are supplied (product C8).

The baseline renders the Narrator above the header.

**Mechanism:**

- Pass `truncate={false}` and `pinnedPlacement="body"`.
- Role: `fit: 'fill'` with the declared min.
- Lines and Scenes: `fit: 'content'`, keeping their `priority` 1 and 2 (K, #81:
  "Scenes then Lines drop"), end-aligned, tabular figures.
- Voice: `fit: 'fill'`, with `fitInset` equal to PlayToggle's glyph plus gap,
  read from its CSS by the builder.
- The subtitle string is unchanged. No new prop: product kept K's words, so the
  designer's D6 subtitle prop is not built.

**Checks:**

- At 260px and 320px fixture widths: Scenes drops before Lines.
- Role names wrap at spaces ("YOUNG / WOMAN").
- The Voice cell is never cut.
- The existing CastTable, CastWorkspace and cast-fixtures tests stay green.

**Files:** `components/svelte/CastTable.svelte`, generated declaration,
`apps/catalog/src/components/CastTable.test.js`, and the common files. A
behaviour change for CastTable's consumer (Alpine), stated in the CHANGELOG.
**Depends on K1 and K3.**

### K5: facet summary and search scope (#185)

**First red, FacetMenu:** in `FacetMenu.test.js`, add `with summary="count",
three or more chosen values read as a count; the accessible name keeps the list;
the default still lists`. With `summary="count"`, assert the trigger's visible
text for each case:

- "Tone: Any";
- "Tone: Firm";
- "Tone: Firm, Warm";
- "Tone: 3 chosen".

For three values, the accessible name is "Tone: Bright, Firm, Warm". Without the
prop, three values still read "Tone: Bright, Firm, Warm", which is the public
default, kept. The baseline has no `summary` prop, so the count assertion fails.

**First red, search:** in `VoiceBrowser.test.js`, add `search never matches
sample URLs, ids or provider fields`. The query "test-media" and an id-only query
match nothing. The existing `hidden description`, `rare-tag` and `Local` cases
still match. The baseline matches `sampleURL`, so it fails (#185).

**Mechanism:**

- **FacetMenu:** a new provisional, opt-in prop `summary?: 'list' | 'count'`,
  default `'list'`, which is today's public behaviour, unchanged. With
  `'count'`, the visible text follows the rule above. `aria-label` is always
  `"{label}: {full list | Any}"`. The trigger text wraps and never ellipsizes.
- **VoiceBrowser (the Cast part) opts in:** it passes `summary="count"` to its
  facets. This is a visible change to VoiceBrowser only, recorded in the
  CHANGELOG.
- **VoiceBrowser, without host fields (the legacy default):** search covers
  `name`, `description`, `tone`, `gender`, `ageRange`, `accent`, `language`,
  `personalityTags` and `tags`. It never covers `id`, `sampleURL`, `provider`,
  `providerId` or `qualityTier`.
- **VoiceBrowser, with host fields (K6):** search covers name, `description` and
  each field whose `search` is not `false`.

**Checks:**

- The existing FacetMenu focus-restore and layering tests stay unchanged, and so
  do the existing VoiceBrowser search cases.
- FacetMenu's default output is unchanged for every consumer.

**Files:** `components/svelte/FacetMenu.svelte`,
`components/svelte/VoiceBrowser.svelte`, generated declarations,
`apps/catalog/src/components/FacetMenu.test.js`,
`apps/catalog/src/components/VoiceBrowser.test.js`, and the common files.
No code dependency on KP2.

### K6: `VoiceBrowser` host-declared trait fields

**First red:** in `VoiceBrowser.test.js`, add `host fields set columns, facets,
search and drop order; one distinct value draws no column or facet`. The
fixture:

- the 30 captured voices from `apps/catalog/src/data/voices.json`, plus labelled
  diagnostic trait values per D62/D74;
- uniform Accent;
- two Gender values;
- three Age bands;
- two free-text ethnicity labels.

Assert:

- the column order is Play, ✓, Name, Tone, Gender, Age;
- there is no Accent column and no Accent facet (C4);
- there is no Ethnicity column, but an Ethnicity facet listing exactly the
  distinct labels in use, and a search for one label finds its voices (K's
  ruling);
- the Play and Current headers are hidden-label columnheaders named "Play" and
  "Current voice";
- with `fitColumns` widths stepped down (stubbed measurer), columns drop in the
  order Pitch, Language, Accent, Age, Gender, Used, and Play, ✓, Name and Tone
  remain (C3);
- a field with `note` shows that note at the top of its facet menu (C5).

The baseline has no `fields` prop, so it fails.

**Mechanism:**

- New prop `fields?: readonly VoiceField[]`. The typedef goes in `lib/types.js`
  so that K7 shares it:

  ```js
  /** @typedef {Object} VoiceField
   * @property {string} key
   * @property {string} label
   * @property {(voice: any) => string | undefined} value  Display value, host-formatted.
   * @property {(voice: any) => string | undefined} [source] Profile suffix text; never shown in the table.
   * @property {number} [priority]  Column drop priority; 0 never drops. "Used in this story" is 1.
   * @property {boolean} [column]  Default true.
   * @property {boolean} [facet]   Default true.
   * @property {boolean} [search]  Default true.
   * @property {string} [note]     Host copy shown at the top of the facet menu.
   */
  ```

- Absent `fields` → today's five keys become the default declarations, with
  their current priorities.
- The facet and column rule is 2 or more distinct non-empty values over the
  supplied `voices`. This applies to **every** field, Tone included (product
  §2). Today Tone shows with one value; that changes.
- Trait tracks are `fit: 'content'`. Name is `fit: 'fill'`, minmax 120 as the
  declared minimum. "Used in this story" is `fit: 'fill'` with its 120px floor
  (design D3) and `priority: 1`.
- The table runs with `truncate={false}` and `measureRows={voices}` (the full
  catalog, designer Q2). A test asserts that a query and a facet change leave
  the tracks string unchanged and make 0 measure calls.
- Play and Current use `labelHidden`, and
  the Current label becomes "Current voice" (design D2).
- `facets` and `onfilter` key types widen from the closed `FacetField` union to
  `string`. This is a type-level change for Alpine's own `FacetField` alias at
  adoption, recorded in the CHANGELOG.
- `FacetMenu` gains an optional, provisional `note?: string` prop, rendered as
  a non-interactive first line of the menu content. VoiceBrowser passes the
  field's `note`. This meets product C5 (`product-cast-decisions.md` §1.1 at
  line 49, and the facet-note copy at §4, "Other states"). **The host supplies
  the text and decides when to show it. The kit never infers provenance:** it
  does not read `source()` to decide, and no `note` means no line.

**Checks:**

- The legacy default (no `fields`) keeps today's facets, except the 2+ column
  rule.
- A voice missing a value: a blank cell, and no match for a set facet. The count
  stays visible ("8 of 30").
- Free-text labels that differ only in case are distinct options. That is data
  hygiene, Engine's, and noted.
- Facet order equals field order.
- Accessible names on hidden headers.
- Native at 400, 444, 768 and 1440 Voices widths, against design §4's estimates.
- No ellipsis anywhere (C2).

**Files:** `components/svelte/VoiceBrowser.svelte`,
`components/svelte/FacetMenu.svelte` (note), `components/svelte/lib/types.js`,
generated declarations, `VoiceBrowser.test.js`, `FacetMenu.test.js`,
`fixtures.js` (a VoiceBrowser example with fields), and the common files.
**Depends on K1, K2 and K5.**

### K7: `VoiceProfile` part

**First red:** new file `apps/catalog/src/components/VoiceProfile.test.js`, test
`the profile lists every declared trait in field order with source suffixes,
then the description and footer`. Assert:

- the region is named "Zubenelgenubi details";
- the lines include a trait dropped from the table and a single-valued trait;
- Age reads "40s · from Google's description";
- Perceived ethnicity reads "{label} · labelled by listening, Dec 2026";
- a voice missing Pitch has no Pitch line and no "Unknown";
- the description is verbatim and uncut;
- the footer is the host's string;
- with `note` (the tone-only case, C7), the note follows Tone;
- there are no tab stops when the content fits;
- with an overflow stub (`scrollHeight` > `clientHeight`), the section has
  `tabindex="0"` and its accessible name;
- when the overflow ends while the section is focused, it keeps focus and loses
  `tabindex` on blur;
- a new `voice` resets `scrollTop` to 0.

The component is initially absent. After it is created, the behavioural
assertions are the oracle: a missing import alone is not proof.

**Mechanism:**

- New `VoiceProfile.svelte`. Props:
  - `voice`;
  - `fields` (the K6 `VoiceField[]`, the same declarations Alpine passes to
    VoiceBrowser);
  - `note?: string`;
  - `footer?: string`;
  - `uiId`.
- It renders a labelled `<section aria-label="{name} details">` holding:
  - a `<dl>` of label and value pairs, with " · {source}" appended when
    `source(voice)` returns text;
  - `voice.description` as a paragraph capped at 70ch, in secondary text;
  - the footer.
- Values wrap at word boundaries and are never clamped.
- Overflow: `max-height: var(--voice-profile-max, none); overflow: auto`. The
  host sets the cap (about 40% of the pane, Alpine's call).
- **Keyboard access to overflow is the kit's** (designer Q1, amending D4 to "no
  tab stops unless it scrolls"):
  - A `ResizeObserver` compares `scrollHeight` with `clientHeight`.
  - **While it overflows:** the section takes `tabindex="0"`, an inset focus
    ring drawn with the kit's focus token, and stays visible in the tab order
    between the host's preceding and following controls. The browser's own
    scroll keys scroll it: arrows, Page Up and Page Down, Home, End and Space.
    No custom keys are added. The platform scrollbar stays visible; there is no
    fade.
  - **While it fits:** no tab stop.
  - **If it stops overflowing while focused:** it keeps focus, and drops out of
    the tab order on blur. Focus is never pulled away.
  - **When the `voice` changes:** it scrolls to the top and decides again
    whether it is a stop. It is not announced.
  - A pointer click inside does not focus it.
  - The cap value and the name string are Alpine's.
- It is not a live region. There is no play control.
- **Motion is Alpine's.** The kit part has no entrance or exit transition.
  Alpine's placement owns the 150ms height change and its reduced-motion
  behaviour.

**Checks:**

- **States:** no fields (tone only), a partial voice, a long description,
  single-valued traits, both themes.
- **Contrast:** secondary text in both themes, natively.
- **Native keyboard, at 768:** with a long description, Tab reaches the
  profile and ↓ scrolls it. With a short description, Tab skips it. A
  screen-reader pass is **unverified** and belongs to Alpine's adoption.
- **Packaging:**
  - a source-read check of the 70ch measure, and that the root has no
    transition;
  - catalog fixture registration under the existing `storyCast` group with
    captured voices;
  - barrel and generated index;
  - `docs/using-the-library.md` roster;
  - consumer probe.

**Files (create or edit):** `components/svelte/VoiceProfile.svelte`, generated
`VoiceProfile.svelte.d.ts`, `components/svelte/index.js` and generated
`index.d.ts`, `apps/catalog/src/components/VoiceProfile.test.js`,
`apps/catalog/src/fixtures.js`, `docs/using-the-library.md`,
`scripts/check-consumer.mjs`, `apps/catalog/src/editor/props-schema.test.js`
(only the expectations its JSDoc produces), and the common files.

**Preparable now, separate from adoption.** K7 depends only on the `VoiceField`
typedef, not on K6's `VoiceBrowser` work. The typedef lands in `lib/types.js`
with whichever of K6 and K7 merges first, and the other part reuses it. K7 does
not touch DataTable, KP2's code or VoiceBrowser. **Adoption dependency:**
Alpine places the profile under its CastBar and passes the same `fields` as it
gives VoiceBrowser. That adoption needs K6 in the same release, and Engine
#313's data before it shows anything beyond Tone.

### K8 (optional; scope pending product and UI Lead): long facet menus

**Status:** not admitted. UI Lead's review keeps the long-menu redesign
separate unless it is explicitly required. The designer argues that it is
required (answers Q3): with K's 144 approved voices, Accent has about 32–37
options on day one, and the full catalog has 79. K8 is built only if product and
UI Lead both admit it. If it is not admitted, nothing in K1–K7 depends on it,
and the menu keeps today's scrolling list.

**First red:** in `FacetMenu.test.js`, add `a menu with more than 12 options
shows a filter field that matches option text and group headings; chosen
options hidden by the filter stay chosen`. Assert:

- with 13 grouped options, a filter field is present;
- typing "spanish" shows every option in the Spanish group;
- a group with no match hides its heading;
- "Any" and "Clear" are never filtered out;
- a chosen option filtered out still appears in the trigger summary and its
  accessible name;
- the filter text resets when the menu reopens;
- with 12 or fewer options, the menu is byte-for-byte today's `menu`.

The baseline has no filter, so it fails.

**Mechanism (designer contract, answers Q3):**

- **Threshold:** a filter field appears automatically above 12 options. The
  threshold is a constant, as the designer recommends; UI Lead may make it a
  prop.
- **Layout:**
  - The field is pinned at the top of the menu, and the list scrolls beneath it
    within the existing height cap.
  - Group headings stay pinned while their group scrolls, and are not
    selectable.
  - "Any" stays at the top and "Clear" at the bottom.
- **Matching:**
  - Substring matching, ignoring case and diacritics, over each option and its
    group heading.
  - With no match, one line of host copy replaces the list.
- **Keyboard:**
  - Opening by keyboard focuses the field.
  - ↑ and ↓ move the active option and skip headings.
  - Space or Enter toggles the option, and the menu stays open.
  - Esc clears the text if there is any; otherwise Esc closes the menu and
    returns focus to the trigger.
  - Tab closes the menu.
- **Touch:** opening by touch does not focus the field. The field and the
  options keep the 32px coarse minimum.
- **Semantics:** the filtered variant is a filter field controlling a
  multi-select list of labelled groups, not an ARIA `menu`. The active option is
  exposed while focus stays in the field. A polite count status (host copy)
  updates after typing settles. Short menus keep today's `menu` semantics.
- **Grouping:** `FacetMenu` takes provisional `groups`, a list of
  `{label, options}` with ungrouped options last under a host label.
  `VoiceField` gains a provisional `group?: (voice) => string | undefined`
  accessor. `VoiceBrowser` derives the groups from the whole catalog, so options
  never narrow to other active facets. An accent served under two languages
  takes the group of its first voice in catalog order, and a test covers that
  case.
- **Copy:** every string is the host's (field label, no-match line, count
  status, ungrouped heading). The kit's defaults are neutral fallbacks.
- **Alpine's part:** Accent declares its group as the Language display name.
  Language and Ethnicity are flat. Perceived ethnicity comes last in field
  order.

**Checks:**

- Both variants in light and dark, at 24px and 32px rows.
- The 768px popover with pinned headings.
- A native keyboard walk: open, type, arrows, toggle, Esc twice, Tab out.
- Touch open without the on-screen keyboard.
- The existing FacetMenu focus-restore and layering tests stay unchanged.

A screen-reader pass of the filtered list is **unverified** until Alpine's
adoption.

**Files:** `components/svelte/FacetMenu.svelte`,
`components/svelte/VoiceBrowser.svelte`, `components/svelte/lib/types.js`
(`VoiceField.group`), generated declarations, `FacetMenu.test.js`,
`VoiceBrowser.test.js`, a long-menu example in `fixtures.js` (captured voices,
labelled diagnostic accents per D62/D74), and the common files.

**Depends on K5 and K6.** If admitted, it joins the single #115 release.

## 5. Acceptance map

Product's C1–C10, as amended by K. Rows not listed belong to Engine or Alpine.

| Criterion | Kit check |
|---|---|
| C1 Narrator first below the header, "Action and description", never cut at 260–1440 | K3 red, K4 red, K1 native sweep |
| C2 No ellipsis for the longest name, including the accent suffix (about 40 characters) | K1 source-read red, K1 native sweep with a 40-character diagnostic name, K6 native |
| C3 Drop order Pitch → Language → Accent → Age → Gender → Used; Play, ✓, Name and Tone never drop | K6 red |
| C4 A one-value trait has no column and no facet, and shows in the profile | K6 red, K7 red |
| C5 A curated value in the table, facet and profile with its suffix; the facet note | K6 red (`note`), K7 red (suffix) |
| C6 **replaced by K's later rulings** (`rulings.md` lines 14–15, "Also filter and search", "Free text"). Product's C6 text ("search for its value finds nothing") is overtaken and is not tested. The new criterion: ethnicity is shown in the profile as "Perceived ethnicity" with its source; it is a facet listing the distinct free-text labels in use; search finds it; it is not a table column | K6 red, K7 red |
| C7 Tone-only profile shows Tone and the host's note | K7 red |
| C8 Narrator counts shown when served, empty (not 0) when absent | K4 red |
| Design D2: glyph headers carry no visible text and keep their names | K2 red, K6 red |
| Design D3: facet summary "3 chosen" (Cast opts in; FacetMenu's default unchanged); search never covers URLs or ids (#185) | K5 reds |

## 6. Scheduling, PR order and release (recommendation)

**Gate before any code:** this plan must pass red-team and plan review, and
there must be an explicit scheduling decision. Perform's kit work goes first.
No #115 code and no heavy job runs before both.

```text
(plan reviewed + scheduling decision; Perform first)
  K2, K5, K7  ── no code dependency on KP2
  KP2 merged ─> K1 ─> K3 ─> K4
  K1 + K2 + K5 ─> K6
  K5 + K6 ─> K8  (only if admitted: scope pending product and UI Lead)
  all of K1–K7 (+ K8 if admitted) merged ─> one #115 release
```

- **One combined #115 release** after all seven parts merge. There is no
  default second adoption cycle. A split is revisited only if a concrete,
  measured adoption need appears and K authorizes it.
- Each part is still its own PR, independently green and revertible. Each PR
  bumps the version from the actual merged manifest at the time. No number is
  guessed here, and unpublished intermediate bumps need no tags.
- **Release consent:** `rulings.md` (`fc06ddb`) records K's "Build and release"
  as a relay, which is not consent. UI Lead confirms with K directly before any
  tag. The release then runs through `scripts/release-lib.sh` after a green
  main, per the kit `AGENTS.md`, "Releases".
- Serialize the shared global files (`fixtures.js`, `index.js`, consumer probes,
  `CHANGELOG.md`, version). Never dispatch two writers against them at once.

## 7. Common verification (every PR)

Run targeted tests, for example
`npm test --workspace apps/catalog -- src/components/DataTable.test.js`. Then
run the `gates.yml` sequence serially, keeping each exit code:

1. `npm ci`
2. `npm test --workspace apps/catalog`
3. `npm run check-coverage`
4. `npm run check-export-count`
5. `npm run check-types`
6. `npm run check-icons`
7. `npm run check-citations`
8. `scripts/check-issue-refs.test.sh`
9. `npm run check-issue-refs`

Exit 2 is red. `npm run build-types` regenerates the declarations; inspect
their diff.

The native evidence comes from the known installed Playwright and Chromium in
the builder's own Treehouse lease, with an own port (not 5173), no download and
an isolated profile. That availability is **unverified** here: Playwright is not
a catalog dependency (`apps/catalog/package.json`). If it is not installed, the
builder reports CANNOT RUN rather than substituting jsdom.

The red evidence is persisted outside the worktree:

- base SHA;
- source hashes;
- the tests-only patch SHA-256;
- the command;
- the failing output.

The reviewer reconstructs the red independently.

## 8. Safety and capacity (carry into every brief)

- No secret on a command line.
- Never print the environment.
- No reading of secret-bearing files.
- At most two machine-wide heavy jobs. Check `df` before dispatch.
- Treehouse leases only. Never touch another agent's lease or port 5173.
- No attribution trailers.
- Builders never open PRs before reviewer PASS.

This planning task wrote only this plan document, on a docs branch in the
planner's own Treehouse lease. No build, issue, code or release was made.

## 9. Settled by UI Lead's first review (relayed through the coordinator)

- The API names are kept, provisional, opt-in and documented.
- FacetMenu keeps its public default, and Cast opts in to the count summary.
- The estimates note is optional and host-supplied, and the kit infers no
  provenance.
- Alpine owns the profile's motion, and the kit owns its content, overflow and
  keyboard access.
- The budgets are provisional and measured under §3.6's protocol.
- There is one combined release.
- Perform goes first, and nothing is built before review and a scheduling
  decision.
- The long-menu redesign stays separate unless it is explicitly required. It
  is planned as optional K8, with scope pending product and UI Lead.

## 10. Open questions

| # | Question | For | Current default in this plan |
|---|---|---|---|
| Q1 | Is K8 (long facet menus) admitted to #115? The designer says it is required (about 35 accents on day one). UI Lead keeps it separate unless it is explicitly required | Product and UI Lead | Planned as optional K8, built only if both admit it |
| Q2 | The facet note's wording ("Some {trait plural} are estimates") reads wrongly for Perceived ethnicity, whose values are labels (designer open item) | Product | The kit renders whatever the host supplies, so no plan change follows |
| — | Perceived ethnicity last in the filter row (designer) | Alpine | No kit change: facets render in field declaration order |
| Q3 | Should KP1 multi-select include pinned (body) rows? | KP1 owner | Not decided here. K3 keeps pinned rows outside the row model |
| Q4 | Who records the named machine and confirms an Inter font file is on it for §3.6? | UI Lead | The builder, at build time. CANNOT RUN if the file is missing |
| Q5 | Does K confirm release consent? | UI Lead, with K directly | No tag until it is confirmed |
