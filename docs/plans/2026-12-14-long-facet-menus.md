# Plan: khaotik-ui #228, long facet menus (formerly #115 K8), revision 1

When a facet has more than 12 options, FacetMenu gets a filter field. Accents
are grouped under their language, and VoiceBrowser builds those groups from an
accessor the host declares.

- **Issue:** khaos-machine/khaotik-ui#228
- **Base:** `origin/main` `5e7a1d4` (lib-0.226.0)
- **Plan branch:** `docs/228-long-facet-menus-plan`
- **Role:** planner. The red team and the plan-reviewer come next. Nothing here is built.
- **Persistence:** this file, `docs/plans/2026-12-14-long-facet-menus.md`, on the plan branch. The commit SHA is the gate verdict's artifact revision.

## Problem

Engine T2 widens the catalog to 144 voices, with about 32 to 37 accents. At
that size Accent becomes a flat checkbox menu of about 35 rows inside a 50vh
popover (`FacetMenu.svelte:64`). Its served values often name no language
("East Coast", "Gulf Coast", "Northwest"), and nothing lets a user narrow the
list. This has to ship before T2's catalog reaches Alpine (issue #228, "Why it
matters").

## Sources

| Source | Revision | What it settles |
|---|---|---|
| khaos-home `docs/research/evidence/2026-12-13-voice-phases/designer-kit-115-answers.md`, Q3 (lines 145–246) | `f7dca5e` | **The binding contract.** The threshold, grouping, matching, layout, keyboard, touch, semantics, empty state and the kit/Alpine split |
| Same file, "Open items for others" (lines 248–262) | `f7dca5e` | API names belong to UI Lead (planner here). The threshold is recommended as a constant |
| `docs/plans/2026-12-13-cast-legibility-kit.md` §4, "Not in this release: long facet menus (formerly K8)" | `origin/docs/2026-12-13-cast-legibility-kit` `a8bb911` | K8 was held back for its own plan and red team. §7 sets the native-harness and evidence rules this plan reuses |
| khaos-home `docs/research/evidence/2026-12-13-voice-traits/coverage-picks.tsv` and `rulings.md` | `ec325bf` | 100 picks with 31 distinct served accents across 10 language families (counted below). The catalog is "Approve all 144" |
| Issue #228 | open, `needs-triage` | Scope and sequencing ("after KP1"; KP1 is merged as `1770b30`) |

**Rulings carried, quoted:**

- Designer Q3: "Type-to-filter appears automatically when a facet has more
  than 12 options."
- Designer Q3: "Accents are grouped under their language."
- Designer Q3: "Language and Ethnicity are flat lists."
- K: "Free text" (ethnicity labels).
- Product §2: accent is shown "as Google serves it".

**Evidence limits.**

- Nothing in this plan has been rendered.
- The 144-voice accent counts come from `coverage-picks.tsv`, not from
  Engine's served catalog. T2 has not been served yet.
- Screen-reader output is measured through Chrome's accessibility tree. A
  real VoiceOver pass is **unverified** (designer Q3, "Unverified until
  rendered").

## Source facts at `5e7a1d4`

- **FacetMenu** is an Ark `Menu` (`FacetMenu.svelte:40–57`):
  - "Any" is a `MenuItem` (`:47`). Each option is a `MenuCheckboxItem` with
    `closeOnSelect={false}` (`:49`). "Clear" is a `MenuItem` (`:53`).
  - The content is capped at `var(--available-height, 50vh)` and scrolls
    (`:64`).
  - The `note` renders outside `role="menu"` and is its `aria-describedby`
    (`:45–46`).
- **Facet options** are built by `voiceFacets(fields, voices)`
  (`lib/voice-fields.js:52–54`), over the supplied `voices`, never the
  narrowed ones (`VoiceBrowser.svelte:38`). Values are sorted with
  `localeCompare` (`voice-fields.js:39`). So the stability rule (Q3 decision
  4) **already holds**, and facet order already follows field order (Q3
  decision 5; existing test `VoiceBrowser.test.js:162`).
- **`VoiceField`** is the typedef at `lib/types.js:156–166`.
- **`Menu.svelte`** already renders labelled groups with
  `MenuItemGroupLabel class="… eyebrow"`, and works around zag's group
  labelling (`Menu.svelte:148–160`). That is the precedent for headings in
  the short (menu) variant.
- **`Popover.svelte`** and **`CommandPalette.svelte`** already use a combobox
  that controls a listbox, with the active option given by
  `aria-activedescendant` (`Popover.svelte:148–156`, `CommandPalette.svelte:74–88`).
  That is the precedent for the filtered variant's semantics. Neither one can
  be reused as it is: Popover is single-pick and traps Tab
  (`Popover.svelte:96–99`).
- **Matching:** no helper in the kit folds diacritics. `lib/picker.js`
  matches by lowercase only.
- **Ark Popover** ships in the locked `@ark-ui/svelte` 5.24.3
  (`@zag-js/popover` 1.45.0 in `package-lock.json`). No kit component uses
  it yet.
- **Catalog data:** the captured `voices.json` (371 voices) has 7 accents
  and 7 language codes, and 55 distinct tones. The 30 Gemini voices
  (`traitVoices`, `fixtures.js:2443`) have one accent ("American") and
  22 tones. The FacetMenu example "khaosd supplied tones" passes all 55
  (`fixtures.js:2809`).

**What the data means for the threshold.** Measured: 55 tones in the
catalog, and 22 in the Gemini set. So Tone crosses 12 in today's data, and
the automatic rule gives Tone the filter too. The designer expected Tone to
stay short. See open question Q-A.

## API (additive only)

**`FacetMenu`: new optional props.** Every existing prop keeps its meaning.

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `groups` | `readonly FacetGroup[]` | none | Options under headings, in the order the host gives. When set, it replaces `options`. The threshold counts options, never headings |
| `filterLabel` | `string` | `Filter ${label}` | The filter field's accessible name and placeholder (Alpine: "Filter accents") |
| `noMatch` | `string` | `"No options match."` | The line shown when nothing matches (Alpine: "No accents match.") |
| `matchCount` | `(n: number) => string` | `"1 option"` / `"{n} options"` | The text of the polite status (Alpine: "12 accents") |

- `FacetGroup` is `{ label: string, options: readonly string[] }`. It is a
  new typedef in `lib/types.js`.
- The threshold is a constant (`LONG_MENU = 12`), not a prop. That follows
  the designer's recommendation.
- The kit defaults are neutral fallbacks only (Q3 split table).

**`VoiceField`: new optional properties.**

| Property | Type | Meaning |
|---|---|---|
| `group` | `(voice) => string \| null \| undefined` | The heading this voice's value sits under. Accent's is the voice's language display name, which Alpine declares |
| `ungrouped` | `string` | The heading for values with no group, placed after every group. Default `"Other"` |
| `filterLabel`, `noMatch`, `matchCount` | as above | Passed through to the field's FacetMenu |

**`voiceFacets`** returns `{ field, values, groups? }`:

- `groups` is present only when the field declares `group` and at least one
  value has a nonblank group.
- A value's group comes from the **first voice in catalog order** that
  carries the value, even if that voice's group is blank (Q3 split table:
  "an accent served under two languages takes the group of its first voice
  in catalog order").
- Groups are sorted by `localeCompare`, and the ungrouped heading goes last.
  Values keep `fieldValues`' order inside their group.

**Alpine declares** Accent's `group` as the Language display name, keeps
Language and Ethnicity flat, puts Perceived ethnicity last, and supplies all
the copy. That is Alpine's own change, after this release.

## Behaviour (Q3, as built)

Both variants render the same rows and checks, with "Any" first and "Clear"
last (Q3, "Semantics").

**When it applies.** The menu is filtered when it has more than 12 options:
the length of `options`, or the sum over `groups`. With 12 or fewer it stays
the Ark menu it is today.

**Headings in both variants.** Q3 decision 2 is unconditional ("Accents are
grouped under their language"), so a short grouped menu shows headings too.
It uses Ark `MenuItemGroup` with `MenuItemGroupLabel`, as `Menu.svelte` does.
A flat menu at or under 12 options renders exactly as it does today.

**The filtered variant** is built on Ark `Popover`. Ark Menu cannot be used:
a text field is not a valid `menu` child (Q3, "Semantics"). Ark Combobox
cannot be used either: it anchors its input as the control outside the
popup, while Q3 pins the field inside the popover, under the trigger
button.

- **Structure:**
  - The trigger keeps its visible text and accessible name.
  - The popover has `aria-label={label}`, and the note is its
    `aria-describedby`.
  - Inside the popover, in order:
    1. the note;
    2. a pinned `<input type="text" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls aria-activedescendant>`,
       named by `filterLabel`;
    3. a scrolling `role="listbox" aria-multiselectable="true"`, named by
       `label`.
  - The listbox holds:
    - the "Any" option;
    - one `role="group"` per heading, with `aria-labelledby` pointing at the
      heading, or the flat options;
    - the "Clear" option.
  - Value options carry `aria-selected`.
  - When nothing matches, one `role="option" aria-disabled="true"` row holds
    `noMatch`, between Any and Clear.
  - A visually hidden `role="status"` sits in the popover from the moment it
    opens. It is empty until typing settles.
  - The field is `type="text"`, not `search`, so Chrome's own Esc clearing
    does not run twice.
- **Layout:**
  - The popover is a flex column capped by `--available-height` and
    `--available-width`, with the same tokens as `.facet-menu__content`. The
    field does not shrink; the listbox scrolls with `min-height: 0`.
  - Headings are `position: sticky; top: 0` on an opaque
    `--surface-raised`. They reuse the `eyebrow` class and Menu's group-label
    rule.
  - The active row is never hidden under a sticky heading. Rows get a
    `scroll-margin-top`.
  - No new design values.
- **Matching:** this is the pure helper `filterFacetGroups(groups, query)` in
  `lib/facet-filter.js`.
  - Both sides are folded the same way:
    `text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()`.
  - The query is trimmed, and a blank query matches everything.
  - An option matches when its own text or its heading contains the query.
  - A group with no matching option is dropped, heading and all.
- **Selection:**
  - Selection uses the existing `choose()`, so chosen options hidden by the
    filter stay chosen. The trigger text and accessible name still report
    them.
  - Any and Clear call `onselect([])`, close the popover, and return focus
    to the trigger, as the menu variant does.
- **Open:**
  - The filter text resets to empty on every open.
  - A keyboard open (Enter, Space, or ↓ on the trigger) or a mouse open
    focuses the field.
  - A touch open, read from the trigger's `pointerdown` `pointerType`,
    focuses the popover content instead, through Ark's `initialFocusEl`, so
    the on-screen keyboard stays down.
- **Keys in the field:**
  - Printable keys type into it. Typing clears the active option.
  - ↓ and ↑ move the active option over Any, the value options and Clear.
    They skip headings and the no-match row, and they stop at the ends, as
    `Popover.svelte` does. The active row scrolls into view.
  - **Space** toggles the active option when there is one; otherwise it
    types a space. This is the plan's reading of the clash between Q3's
    "printable keys type" and "Space or Enter toggles". See Q-B.
  - **Enter** toggles the active option and does nothing when none is
    active. The popover stays open (Q3 "Keyboard"; the existing
    `closeOnSelect={false}`).
  - **Esc**, through Ark's `onEscapeKeyDown`: when the field has text, it
    prevents the close and clears the text. When the field is empty, it
    closes, and Ark restores focus to the trigger.
  - **Tab** closes the popover, and focus moves to the next tabbable after
    the trigger.
- **Pointer:** rows prevent default on `pointerdown`, so a tap or click
  never moves focus. A click toggles the row.
- **Status:** 500 ms after the last keystroke, the status text becomes
  `matchCount(n)`, where n is the number of matching value options. Nothing
  is announced on open.
- **Touch:** the field and the rows keep the 32px minimum under
  `(pointer: coarse)` (`FacetMenu.svelte:69`).

## The >12 threshold: expected measurements

| Case | Options | Expected variant | Where it is checked |
|---|---|---|---|
| Flat, 12 options | 12 | Menu: `role="menu"`, no combobox | Slice 2 red |
| Flat, 13 options | 13 | Filtered: combobox and listbox, no `role="menu"` | Slice 2 red |
| Grouped, 12 options in 3 groups | 12 (headings not counted) | Menu with 3 group labels | Slice 3 red |
| Grouped, 13 options in 3 groups | 13 | Filtered with 3 sticky headings | Slice 3 red |
| Catalog "khaosd supplied tones" | 55 | Filtered, flat | Slice 2 native |
| Catalog VoiceBrowser "khaosd voices": Tone, Accent, Language | 55, 7, 7 | Tone filtered; Accent and Language menus. Accent's default field has no `group`, so it is flat | Slice 4 native |
| Catalog VoiceBrowser "Host trait fields": Tone, Gender, Age, Perceived ethnicity | 22, 2, 4, 3 | Tone filtered; the rest unchanged menus | Slice 4 native |
| Catalog "Long accents, grouped" (new, below) | 16 in 4 groups, plus 2 ungrouped | Filtered, 5 headings, "Other" last | Slice 4 native |
| Engine's 144 catalog, predicted from `coverage-picks.tsv` | Accent about 32–37; Language 10 | Accent filtered and grouped; Language a menu | Alpine's adoption (out of scope) |

**Counted from `coverage-picks.tsv` (`ec325bf`):** 31 distinct accents.

- en-*: 19 accents, including "Portuguese-Accented English" under en-US.
- Spanish (es-419, es-ES): 3.
- French (fr-CA, fr-FR): 2.
- Hindi: 2.
- Arabic, German, Italian, Japanese, Korean and Portuguese: 1 each.

## Slices

All four slices land in **one pull request**, with one commit per slice,
each red then green, and **one release**. Each red is run on the parent
commit and kept as evidence: the base SHA, the SHA-256 of the tests-only
patch, the command and the failing output. Kit plan §7 sets the evidence
rules. Tests live in the catalog Vitest suite.

### Slice 1: the matching helper

**Red:** `apps/catalog/src/facet-filter.test.js`, test `folds case and
diacritics, matches option or heading, and drops empty groups`. The module
does not exist yet, so the test fails. It asserts:

- `quebec` and `QUÉBEC` both match the option "Québec French". `é` in the
  query matches `e` in the text.
- Over the real served strings (English group: "East Coast", "Portuguese-
  Accented English"; Spanish group: "Argentina Spanish", "Castilian
  Spanish", "Mexico Spanish"; Portuguese group: "Brazilian Portuguese"):
  - `spanish` gives the Spanish group whole;
  - `english` gives the English group whole;
  - `portuguese` gives "Portuguese-Accented English" under English, plus the
    Portuguese group;
  - `coast` gives English, holding only "East Coast".
- `zzz` gives `[]`. A blank or whitespace query returns the groups
  unchanged.
- A flat list, passed as one group labelled `''`, matches on option text
  only.

**Files:** `components/svelte/lib/facet-filter.js` (new), its generated
`.d.ts`, and `apps/catalog/src/facet-filter.test.js` (new).

**Acceptance:** the reviewer reads the assertions above in the test, sees
the red output, and sees the green run.

**Native:** none. The helper is pure.

### Slice 2: FacetMenu's filtered variant, flat

**Red:** add `FacetMenu.test.js` tests in a new `describe('long facet menus (#228)')`:

1. **Threshold.** 12 options: `role="menu"` and no combobox. 13 options: a
   combobox named `Filter Tone` (the default) and a listbox named `Tone`
   with 13 value options plus Any and Clear, and no `role="menu"`.
2. **Filter and keep choices.**
   - Open by ↓ on the trigger: the combobox has focus.
   - Type `fir`: only matching options remain, and Any and Clear stay.
   - With `values: ['Warm']` hidden by the filter, the trigger's name stays
     `Tone: Warm`.
   - ↓ to an option, then Enter: `onselect(['Warm', <option>])`, and the
     popover stays open.
   - `aria-activedescendant` names the active option's id.
3. **Space.** With no active option, Space types into the field. After ↓,
   Space toggles the option.
4. **Esc and reset.**
   - Esc with text clears it, and the popover stays open.
   - Esc when empty closes it, and focus returns to the trigger.
   - Reopening shows an empty field and every option.
5. **No match and status.**
   - Type `zzz`: one `aria-disabled` option holds the host's `noMatch`, and
     Any and Clear remain.
   - After 500 ms (fake timers), `role="status"` reads
     `matchCount(0)`. Before then it is empty.
6. **Any and Clear.** Each calls `onselect([])`, closes, and returns focus
   to the trigger, like the existing Clear test at `FacetMenu.test.js:27–42`.
7. **Touch.** A trigger `pointerdown` with `pointerType: 'touch'`, then a
   click: the popover opens and the combobox does **not** have focus.

The existing FacetMenu tests are unchanged and stay green. They use two
options, so they keep the menu variant.

**Mechanism:** see "Behaviour". `FacetMenu.svelte` branches on
`total > LONG_MENU`:

- the existing Ark Menu branch is untouched for flat menus;
- a new `internal/FacetFilterList.svelte` holds the Popover branch, so that
  FacetMenu stays readable;
- the trigger markup, `choose()` and the summary logic stay in FacetMenu and
  are passed down.

If the Popover import fails to resolve, stop and report. Do not substitute
another primitive.

**Files:**

- `components/svelte/FacetMenu.svelte`;
- `components/svelte/internal/FacetFilterList.svelte` (new);
- the generated `.svelte.d.ts` for both;
- `apps/catalog/src/components/FacetMenu.test.js`;
- `apps/catalog/src/fixtures.js`: the "khaosd supplied tones" example now
  shows the filtered variant. Add "Long list, nothing matches (illustrative
  state)" only if the catalog's example props can preset a query. Otherwise
  the native check types it.

**Acceptance:**

- All 7 reds are green.
- `npm run check-types` is clean.
- No new token, colour or size; a source-read test asserts that the new CSS
  uses only `var(--…)` tokens and the existing `eyebrow` class.
- The menu-variant DOM of a 2-option facet is byte-identical to `5e7a1d4`'s
  render, by snapshot.

**Native (harness below), on the FacetMenu "khaosd supplied tones" example:**

- **Keyboard only:**
  - Tab to the trigger, then Enter: `document.activeElement` is the combobox.
  - Type `bri`, then ↓, then Enter: that option is checked, and the popover
    stays open.
  - Esc clears the text. A second Esc closes the popover, and focus is on
    the trigger.
  - ↓ on the trigger reopens it, with an empty field.
  - Tab from the field closes the popover, and focus is on the next
    tabbable after the trigger.
- **Pinned field:** scroll the listbox to its end. The field's
  `getBoundingClientRect().top` is unchanged (±0.5px).
- **Fit, at 260, 400, 768, 1024 and 1440px wide, in both themes:**
  - the popover's rect is inside the viewport;
  - there is no horizontal scroll in the listbox;
  - the field and the option text contrast at 4.5:1 or better against
    `--surface-raised`.
- **Touch:** in a `has_touch` context, tap the trigger. The active element
  is not the combobox, and the field and every row are at least 32px tall.
- **Accessibility tree:** `aria_snapshot()` of the open popover shows:
  - the dialog `Tone`;
  - the combobox `Filter Tone`;
  - the listbox `Tone`, with the options, their selected state, Any and
    Clear;
  - the status text after typing settles.

### Slice 3: grouped options

**Red:** add these to the same describe block:

1. **Short grouped (12 options in 3 groups).** A `role="menu"` with 3
   `role="group"` elements, each named by its heading. The headings are not
   `menuitemcheckbox`.
2. **Long grouped (13 options in 3 groups).**
   - The listbox holds 3 `role="group"` elements, named by heading.
   - The headings are not `option`s.
   - ↓ from Any lands on the first value option, never a heading.
   - Typing a heading's text shows that whole group.
   - Typing text that matches a single option in another group hides every
     heading but that one.
   - A source-read test asserts `position: sticky` on the heading rule.
3. **Flat stays flat.** Options without `groups` render no `role="group"`
   in either variant.

**Mechanism:** FacetMenu normalises `options` into one unlabelled group.
The menu branch renders `MenuItemGroup` with `MenuItemGroupLabel` for each
labelled group, and copies Menu.svelte's `aria-labelledby` handling
(`Menu.svelte:149–157`). The filtered branch renders `role="group"` with
sticky headings.

**Files:** `FacetMenu.svelte`, `internal/FacetFilterList.svelte`,
`lib/types.js` (`FacetGroup`), the generated declarations,
`FacetMenu.test.js`, and `fixtures.js`. Add one FacetMenu example, "Grouped,
long (illustrative state)", reusing the slice 4 placeholder values.

**Acceptance:** the reds are green. Slice 2's tests are unchanged and green.

**Native, on "Grouped, long":**

- **Sticky heading:** scroll until a group's third option reaches the top.
  That group's heading top equals the listbox's content top (±1px), and the
  active option's top is at or below the heading's bottom.
- Both themes: heading contrast is 4.5:1 or better against `--surface-raised`.
- The accessibility tree shows groups named by their headings.
- Repeat the slice 2 widths.

### Slice 4: VoiceBrowser groups and copy

**Red:** add these `VoiceBrowser.test.js` tests:

1. **Groups from the accessor.**
   - Fields declare Accent with
     `group: (v) => ({ 'en-US': 'English', 'es-419': 'Spanish' })[v.language]`.
   - The Accent facet shows groups sorted by name. Values with no group sit
     under `ungrouped` ("Other" by default), last.
   - Language, which declares no `group`, is flat.
2. **First voice wins.** An accent served under two languages sits under
   the group of the first voice in `voices` order. This tests the pure
   `voiceFacets` directly.
3. **Options stay stable.** With `facets: { language: ['Spanish'] }`, the
   Accent menu still lists every accent in the catalog.
4. **Copy passes through.** A field's `filterLabel`, `noMatch` and
   `matchCount` reach its FacetMenu: the combobox is named "Filter accents",
   and the no-match line reads "No accents match."
5. **No group means no headings.** A field with `group` where every voice's
   group is blank gets no `groups`; its facet is flat.

The test fixtures are built in the test from captured voices plus labelled
diagnostic values, as the existing K6 tests do.

**Mechanism:**

- `voiceFacets` computes `groups` as specified under "API".
- `VoiceBrowser.svelte:82` passes `groups`, `filterLabel`, `noMatch` and
  `matchCount` from the field.

**Files:**

- `components/svelte/lib/voice-fields.js`;
- `components/svelte/lib/types.js` (`VoiceField`);
- `components/svelte/VoiceBrowser.svelte`;
- the generated declarations, including `voice-fields.d.ts` and
  `VoiceBrowser.svelte.d.ts`;
- `apps/catalog/src/components/VoiceBrowser.test.js`;
- `apps/catalog/src/fixtures.js`: one VoiceBrowser example, "Long accents,
  grouped (diagnostic traits)". It takes `traitVoices` with a placeholder
  accent per voice, and a placeholder group:
  - 16 values, `Placeholder accent 01` to `16`, spread over
    `Placeholder language A` to `D`;
  - 2 voices with no group, so "Other" shows.
  - This uses D62/D74, a layout threshold that the capture cannot reach. The
    labels say they are placeholders, as `traitVoices` already does
    (`fixtures.js:2449`).

**Acceptance:**

- The reds are green.
- `voiceFacets`' existing tests are green, and its return value is a
  superset of the old one.
- `check-coverage`, `check-types` and `check-export-count` are clean. There
  is no new barrel export, so the count is unchanged.

**Native, on VoiceBrowser "Long accents, grouped" and "Host trait fields":**

- The threshold table's catalog rows hold, read from the DOM: which
  triggers open a combobox and which open a menu.
- **Keyboard only, from the search field:**
  - Tab to the Accent trigger and press Enter.
  - Type `language b`: only group B's heading and options show.
  - ↓, then Enter checks an option. The table's count updates, and the
    trigger reads `Accent: <value>`.
  - Esc, then Esc: focus is on the Accent trigger.
- Repeat slice 2's widths, themes and touch checks in the VoiceBrowser
  context, including the facet row wrapping at 260px.
- The accessibility tree shows "Other" as the last group.

## Native harness

The harness follows kit plan §7, with the browser as briefed: **system
Chrome**.

- **Driver:** Python Playwright, `chromium.launch(channel='chrome', headless=True)`,
  with an isolated profile. The same launch is used in khaos-home
  `docs/plans/evidence/2026-12-14-kit-208-review/`. No download.
- **Page:** the catalog dev server in the builder's own Treehouse lease, on
  its own port, never 5173.
- **Themes:** dark is the default. Light is `html[data-theme="light"]`.
- **Widths:** 260, 400, 768, 1024 and 1440px, at 900px tall. Phone layouts
  are out of scope; 260 is the narrow pane.
- **Step 0, a smoke launch:** record the Chrome version, the driver version
  and the page title. If it fails, the slice is **CANNOT RUN**, which blocks
  the PR.
- **Evidence:** the script stays outside the kit tree. Its SHA-256, the
  command and the output go in the PR evidence, and the reviewer re-runs
  them on the head SHA.

**Limit:** after merge, regressions are caught by the jsdom and source-read
tests only.

## Gates and release

- Run the `gates.yml` sequence serially and keep each exit code. Kit plan §7
  lists it. Exit 2 is red.
- Measure coverage of the changed lines, and report any new line left
  uncovered.
- Bump the minor version, from `main`'s manifest as it stands at merge.
  Add a `CHANGELOG.md` entry with:
  - the new props;
  - **the behaviour change: any facet with more than 12 options now opens
    the filtered variant**, Tone included;
  - Alpine's declaration (`group`, and the copy).
- Reviewer PASS on the gated SHA comes before the PR. The release goes
  through `scripts/release-lib.sh` once `main` is green.

## Acceptance map (Q3 to checks)

| Q3 requirement | Check |
|---|---|
| Filter appears above 12; short menus as today | S2 red 1, S3 red 1, threshold table native |
| Substring match, ignoring case and diacritics; matches the option and its heading; empty groups hide their heading | S1 red, S3 red 2 |
| Accents grouped under language; headings are not selectable; values shown verbatim | S3 reds 1 and 2, S4 red 1 |
| Language and Ethnicity flat | S4 red 1 (no `group` means flat); Alpine declares them |
| Options from the whole catalog | S4 red 3 |
| Perceived ethnicity last | Already met: field order (`VoiceBrowser.test.js:162`); Alpine's declaration |
| Field pinned, headings stick, Any and Clear never filtered | S2 native (pinned), S3 native (sticky), S2 red 5 |
| Hidden choices stay chosen; filter resets on open | S2 reds 2 and 4 |
| No-match line, host copy, Any and Clear stay | S2 red 5, S4 red 4 |
| Keyboard: open into the field, ↓/↑ skip headings, Space/Enter toggle and stay open, Esc twice, Tab moves on | S2 reds 2–4, S3 red 2, S2 native keyboard |
| Touch: no field focus, 32px rows | S2 red 7, S2 native touch |
| Not a menu; filter field controls a multi-select listbox; groups labelled; active option exposed; polite count | S2 reds 1, 2 and 5, S3 red 2, the accessibility-tree native check |
| Kit/Alpine split: an ungrouped heading, first voice wins | S4 reds 1 and 2 |

## Risks

1. **Tone changes variant on upgrade.** Tone has 55 values in the catalog
   and 22 in the Gemini set. Alpine's Tone facet will open the filtered
   variant without any change on Alpine's side. This follows Q3's rule, but
   it contradicts the designer's expectation (Q-A). The CHANGELOG states it.
2. **Ark Popover behaviour has not been measured.** Three behaviours are
   unconfirmed:
   - that `onEscapeKeyDown` can prevent the close;
   - that `initialFocusEl` overrides auto-focus;
   - that a portalled popover moves Tab to the element after the trigger.

   Each is pinned by a red or a native check.
   - **If Esc fails:** handle Esc on the field's `keydown`, with
     `stopPropagation`.
   - **If Tab fails:** on Tab, prevent the default, close, and focus the
     next tabbable after the trigger. Shift+Tab goes back to the trigger.
   - **Any other failure:** stop and report.
3. **The no-match row is an option.** It is a disabled `role="option"`,
   which keeps the listbox's children valid. Some screen readers announce it
   as "dimmed". The accessibility-tree check confirms that it is exposed.
4. **The variant flips while open.** If the catalog crosses 12 while a menu
   is open, the branch remounts and the popup closes. This is accepted as
   rare; there is no test for it.
5. **Sticky headings and scroll into view.** An active row can scroll under
   its heading. The `scroll-margin-top` handles it, and the slice 3 native
   measurement checks it.
6. **Shared files.** `fixtures.js`, `CHANGELOG.md` and the version are
   serialised with any other kit PR in flight.

## Out of scope

- Alpine's adoption: declaring Accent's `group`, the copy, and the facet
  order. That is Alpine's issue.
- Engine data hygiene: case-only duplicate labels, and accents served under
  two languages. The kit shows what it is given.
- A select-all control on a heading. The Language facet is the "whole
  language" filter (Q3 decision 2).
- Grouping for Language or Ethnicity, a threshold prop, virtualisation (at
  most 79 options at the full range), diacritic folding in VoiceBrowser's
  main search, Home and End keys in the field, and any phone layout.
- A committed e2e harness. The kit adds no Python or e2e infrastructure
  (kit plan §7).

## Open questions (designer)

- **Q-A: Tone crosses 12.** Q3 says "Short menus (Tone, Gender, Age, Pitch)
  stay exactly as they are today". The captured data has 22 distinct tones
  in the Gemini set and 55 in the catalog.
  - The plan follows the automatic >12 rule, so Tone gets the filter, flat.
  - If Tone must stay a menu, the threshold needs a per-field opt-out. That
    is a new option, which this plan does not add without a ruling.
- **Q-B: Space in the filter field.** Q3 says both "printable keys type into
  it" and "Space or Enter toggles". Served values contain spaces ("East
  Coast").
  - The plan's reading: Space toggles only while ↓ or ↑ has made an option
    active, typing clears the active option, and otherwise Space types.
  - Slice 2 red 3 encodes this reading. If the designer rules otherwise,
    that red changes before the build.
