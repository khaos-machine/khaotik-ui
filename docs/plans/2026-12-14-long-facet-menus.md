# Plan: khaotik-ui #228, long facet menus (formerly #115 K8), revision 3

When a facet has more than 12 options, FacetMenu gets a filter field. In that
filtered variant, accents are grouped under their language, and VoiceBrowser
builds those groups from an accessor the host declares.

- **Issue:** khaos-machine/khaotik-ui#228
- **Base:** `origin/main` `5e7a1d4` (lib-0.226.0)
- **Plan branch:** `docs/228-long-facet-menus-plan`. Revision 1 is `88c750a`; revision 2 is `e3f3efe`.
- **Role:** planner. The plan-reviewer comes next. Nothing here is built.
- **Persistence:** this file, `docs/plans/2026-12-14-long-facet-menus.md`, on the plan branch. The commit SHA is the gate verdict's artifact revision.

## Changes from revision 2

Revision 3 applies the plan review of `e3f3efe` (Majors A and B, Minors
1–5, labelled "PR" below) and the designer's no-match ruling (2026-12-14).

- **PR-A:** one local `openMenu()` does the reset-on-open. Both
  `onOpenChange` and the ↓ handler call it, because zag sends a controlled
  `open = true` through `CONTROLLED.OPEN` without calling `onOpenChange`.
  Red 7 reopens by ↓ and by click.
- **PR-B:** the new layering test uses only the portal-tag clauses, factored
  out of `portalCheck` as `portalTags`, plus `zBearing` false. `portalCheck`
  requires a z-index rule, which FacetFilterList must not have.
- **PR Minors:** red 7 asserts that the active row, the status and a pending
  timer reset; red 2 opens with Space; the CSS acceptance reads "no new
  colour or length literals other than 0"; `FacetGroup` moves to slice 2;
  Any, Clear and the no-match row carry no `aria-selected`.
- **Designer, no-match:** ↓ and ↑ land on the no-match row; Enter and click
  do nothing on it. Reds 8 and 12 test that.

## Changes from revision 1

Revision 2 applies the red team's findings on `88c750a`, the designer's
Q3 follow-up (Q-A, Q-B), and the kit lead's scope decision. The finding
labels (C1, M1–M6, Minor 1–10) appear next to the text that resolves them.

- **C1, Q-A:** Tone takes the filter under the automatic rule, as a flat list.
  There is no opt-out.
- **C1, Q-B:** in the filter field, Space always types and Enter toggles.
- **Minor 10, kit lead:** group headings render only in the filtered variant.
  A short menu given `groups` renders flat.
- Ark Popover facts are confirmed. The Esc `stopPropagation` fallback is
  deleted (Minor 2).
- New or rewritten reds for M1–M6 and Minors 1, 3, 4, 5, 9.
- Corrected precedents (Minor 6). All affected catalog examples are listed
  (Minor 7). A WebKit native check is added (Minor 8).

## Problem

Engine T2 widens the catalog to 144 voices, with about 32 to 37 accents. At
that size Accent becomes a flat checkbox menu of about 35 rows inside a 50vh
popover (`FacetMenu.svelte:64`). Its served values often name no language
("East Coast", "Gulf Coast", "Northwest"), and nothing lets a user narrow the
list. Tone has the same problem at 22 values (Q-A). This has to ship before
T2's catalog reaches Alpine (issue #228, "Why it matters").

## Sources

| Source | Revision | What it settles |
|---|---|---|
| khaos-home `docs/research/evidence/2026-12-13-voice-phases/designer-kit-115-answers.md`, Q3 (lines 145–246) | `f7dca5e` | **The binding contract.** The threshold, grouping, matching, layout, keyboard, touch, semantics, empty state and the kit/Alpine split |
| Same file, "Q3 follow-up (2026-12-14)" | `8bb251b` | **Binding corrections to Q3.** Q-A: Tone follows the >12 rule, flat, with no opt-out. Q-B: Space types in the field; Enter toggles |
| Same file, "Open items for others" (lines 248–262) | `f7dca5e` | API names belong to UI Lead (planner here). The threshold is recommended as a constant |
| Same file, "No-match announcement (2026-12-14)" | `48b61ad` | **Binding.** The no-match row stays a disabled option between Any and Clear, with no `aria-selected`; ↓ and ↑ land on it; Enter and click do nothing on it; the status at zero matches reads `noMatch` alone |
| Plan review of revision 2 | `e3f3efe`, relayed by the kit lead, 2026-12-14 | Majors A (reset on the ↓ open) and B (layering test), Minors 1–5 |
| `docs/plans/2026-12-13-cast-legibility-kit.md` §4, "Not in this release: long facet menus (formerly K8)" | `origin/docs/2026-12-13-cast-legibility-kit` `a8bb911` | K8 was held back for its own plan and red team. §7 sets the native-harness and evidence rules this plan reuses |
| khaos-home `docs/research/evidence/2026-12-13-voice-traits/coverage-picks.tsv` and `rulings.md` | `ec325bf` | 100 picks with 31 distinct served accents across 10 language families (counted below). The catalog is "Approve all 144" |
| Red-team audit of revision 1 | relayed by the kit lead, 2026-12-14 | C1, M1–M6, Minor 1–10, and the confirmed Ark Popover facts below |
| Kit lead scope decision | relayed by the kit lead, 2026-12-14 | Minor 10: no headings in the short menu variant in this release |
| Issue #228 | open, `needs-triage` | Scope and sequencing ("after KP1"; KP1 is merged as `1770b30`) |

**Rulings carried, quoted:**

- Designer Q3: "Type-to-filter appears automatically when a facet has more
  than 12 options."
- Designer Q3: "Accents are grouped under their language."
- Designer Q3: "Language and Ethnicity are flat lists."
- Designer Q-A: "Tone follows the >12 rule like every other facet. … as a
  **flat** list in alphabetical order. The kit adds **no** per-field
  opt-out." Q3's line "Short menus (Tone, …) stay exactly as they are today"
  is withdrawn for Tone.
- Designer Q-B: "**Space** in the filter field **always types a space**,
  whether or not an option is active." "**Enter** toggles the active option,
  and the popover stays open. Enter does nothing when no option is active."
  "Q3's 'Space or Enter toggles' applies to the **short menu** variant only."
- K: "Free text" (ethnicity labels).
- Product §2: accent is shown "as Google serves it".

**Evidence limits.**

- Nothing in this plan has been rendered.
- The 144-voice accent counts come from `coverage-picks.tsv`, not from
  Engine's served catalog. T2 has not been served yet.
- Alpine's Tone range of 22 comes from the designer's reading of khaos-engine
  `2e51ad3c` `src/voices/mod.rs:27-52` (Q-A). This plan did not re-read it.
- Screen-reader output is measured through Chrome's accessibility tree. A
  real VoiceOver pass is **unverified** (designer Q3, "Unverified until
  rendered").
- Cross-engine behaviour (`RULES.md:61`) is measured in Chrome and in
  Playwright WebKit (Minor 8). Firefox and a real Safari are **unverified**.

## Source facts at `5e7a1d4`

- **FacetMenu** is an Ark `Menu` (`FacetMenu.svelte:40–57`):
  - "Any" is a `MenuItem` (`:47`). Each option is a `MenuCheckboxItem` with
    `closeOnSelect={false}` (`:49`). "Clear" is a `MenuItem` (`:53`).
  - The popup renders through `<BodyPortal>` (`:42`).
  - The content is capped at `var(--available-height, 50vh)`, scrolls, and
    carries `z-index: 40` (`:64`).
  - The `note` renders outside `role="menu"` and is its `aria-describedby`
    (`:45–46`).
- **Facet options** are built by `voiceFacets(fields, voices)`
  (`lib/voice-fields.js:52–54`), over the supplied `voices`, never the
  narrowed ones (`VoiceBrowser.svelte:38`). Values are sorted with
  `localeCompare` (`voice-fields.js:39`). So the stability rule (Q3 decision
  4) **already holds**, and facet order already follows field order (Q3
  decision 5; existing test `VoiceBrowser.test.js:162`).
- **`VoiceField`** is the typedef at `lib/types.js:156–166`.
- **Combobox precedent (Minor 6):** only `CommandPalette.svelte` is a
  combobox that controls a listbox, with the active option given by
  `aria-activedescendant` (`CommandPalette.svelte:74–88`). `Popover.svelte`
  is a `type="search"` input over a listbox, not a combobox. Both set
  `aria-selected` to the **active** row (`Popover.svelte:164`,
  `CommandPalette.svelte:97`); this plan does not copy that (M3). Both put
  their empty line outside the listbox (`Popover.svelte:173`,
  `CommandPalette.svelte:110`); see "No match" for why this plan departs.
- **Matching:** no helper in the kit folds diacritics. `lib/picker.js`
  matches by lowercase only.
- **Ark Popover** ships in the locked `@ark-ui/svelte` 5.24.3
  (`@zag-js/popover` 1.45.0 in `package-lock.json`). No kit component uses
  it yet. The red team confirmed, at those versions:
  - Esc can be prevented: `onEscapeKeyDown` with `preventDefault()`, read
    through `defaultPrevented` (`dismissable-layer.mjs:52-58`). Zag listens
    in the document capture phase, so a field-level `stopPropagation` would
    not stop it (Minor 2).
  - `initialFocusEl` is honoured; zag applies it inside `raf`.
  - Tab from the last tabbable in the content moves on and dismisses.
  - Shift+Tab from the first tabbable moves focus to the trigger and leaves
    the popover open (`proxy-tab-focus.mjs:35-36`). The trigger is excluded
    from outside interaction (Minor 1).
  - The trigger has no `onKeyDown`, so ↓ on it does nothing
    (`popover.connect.mjs:58-89`) (M1).
  - **`onOpenChange` fires only for TOGGLE and OPEN events** (a trigger
    click, a dismissal), per the plan review's reading of
    `popover.machine.mjs:72-89, 282-284`. Setting the controlled `open` to
    `true` goes through `CONTROLLED.OPEN` (`:53-56`, `:67-69`) and does not
    call it (PR-A). This plan did not re-read those lines; red 7's ↓ reopen
    proves the consequence either way.
  - **jsdom:** zag's `getTabbables` finds nothing, because jsdom has no
    layout. So `initialFocusEl` must name the field explicitly for keyboard
    and mouse opens, not rely on auto-focus.
- **Test timing:** Vitest 4's fake timers fake `requestAnimationFrame` by
  default. The existing FacetMenu tests wait two real frames with
  `requestAnimationFrame(() => requestAnimationFrame(resolve))`
  (`FacetMenu.test.js:40`). This plan calls that wait `frames2()`.
- **Layering gate:** `apps/catalog/src/layering.test.js` lists FacetMenu as
  `overlay: true` (`:253`) and checks its own source's z-index values and
  `<BodyPortal>` (`:345-355`) through `portalCheck` (`:323-343`).
  `portalCheck` asserts the `BodyPortal` import and the bare
  `<BodyPortal>…</BodyPortal>` tags (`:324-329`), then **requires at least
  one z-index rule** (`:330-331`). So it cannot be pointed at a file that
  declares no z-index. `zBearing` (`:96-100`) reports whether a source
  declares any z-index above 0. The gate never reads a new `internal/` file
  unless told to (M5, PR-B).
- **Catalog data:** the captured `voices.json` (371 voices) has 7 accents,
  7 language codes and 55 distinct tones. The 55 come from multi-provider
  fixture data (Q-A). The 30 Gemini voices (`traitVoices`,
  `fixtures.js:2443`) have one accent ("American") and 22 tones.
  `castFacets` (`fixtures.js:2460`) is all 55 tones.

## API (additive only)

**`FacetMenu`: new optional props.** Every existing prop keeps its meaning.

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `groups` | `readonly FacetGroup[]` | none | Options under headings, in the order the host gives. When set, it replaces `options`. Headings show only in the filtered variant (Minor 10) |
| `filterLabel` | `string` | `Filter ${label}` | The filter field's accessible name and placeholder (Alpine: "Filter accents") |
| `noMatch` | `string` | `"No options match."` | The line shown when nothing matches, and the status text at zero matches (Alpine: "No accents match.") |
| `matchCount` | `(n: number) => string` | `"1 option"` / `"{n} options"` | The polite status for one or more matches (Alpine: "12 accents") |

- `FacetGroup` is `{ label: string, options: readonly string[] }`. It is a
  new typedef in `lib/types.js`, added in slice 2 with the `groups` prop
  (PR Minor 4).
- **Normalising `groups` (Minor 9).** FacetMenu flattens the groups in the
  given order and keeps each value only the first time it appears. A value
  repeated under a later group is dropped from that group, and a group left
  empty is dropped. The threshold counts these distinct values, never
  headings. So a keyed `{#each}` never sees a duplicate key.
- The threshold is a constant (`LONG_MENU = 12`), not a prop, as the
  designer recommends. There is no per-field opt-out (Q-A).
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
  carries the value, even if that voice's group is blank. A blank first
  group puts the value under `ungrouped` (Q3 split table: "an accent served
  under two languages takes the group of its first voice in catalog order").
- Groups are sorted by `localeCompare`, and the ungrouped heading goes last.
  Values keep `fieldValues`' order inside their group.
- `voiceFacets` gives each value one group, so it never produces a
  duplicate.

**Alpine declares** Accent's `group` as the Language display name, keeps
Language and Ethnicity flat, puts Perceived ethnicity last, and supplies all
the copy. That is Alpine's own change, after this release.

## Behaviour (Q3 as amended by Q-A and Q-B)

Both variants render the same rows and checks, with "Any" first and "Clear"
last (Q3, "Semantics").

**When it applies.** The menu is filtered when it has more than 12 distinct
options: the length of `options`, or the normalised count over `groups`.
With 12 or fewer it stays the Ark menu it is today. Tone is not special:
with 22 or 55 values it is filtered, and flat (Q-A).

**Short menus are untouched (Minor 10).** The Ark Menu branch keeps its
markup at `5e7a1d4`. When a host passes `groups` and the distinct count is
12 or fewer, FacetMenu passes the normalised values to that branch as
`options`, in group order. The result is a flat menu: no `role="group"`, no
heading text, the values in the order the groups give them. In the short
menu, Space and Enter toggle a `menuitemcheckbox`, as today (Q-B). Grouping
in short menus is **deferred** until a host needs it: no host in this
release reaches it, because Alpine's T2 Accent has about 32–37 options.

**The filtered variant** is `internal/FacetFilterList.svelte`, built on Ark
`Popover`. Ark Menu cannot be used: a text field is not a valid `menu` child
(Q3, "Semantics"). Ark Combobox cannot be used either: it anchors its input
as the control outside the popup, while Q3 pins the field inside the
popover, under the trigger button.

- **Structure (Minor 9):**
  - FacetFilterList renders `PopoverRoot`, with a `PopoverTrigger` inside
    it, then `<BodyPortal>` holding `PopoverPositioner` and
    `PopoverContent`. FacetMenu passes it the trigger text, the accessible
    name, `choose()`, and the props. The trigger keeps its class, its
    visible text and its accessible name.
  - `PopoverRoot` is controlled (`open`, `onOpenChange`), with
    `positioning={{ placement: 'bottom-start', gutter: 4 }}` as the menu has.
  - The content has `aria-label={label}`, and the note is its
    `aria-describedby`.
  - Inside the content, in order:
    1. the note;
    2. a pinned `<input type="text" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls aria-activedescendant>`,
       named by `filterLabel`;
    3. a scrolling `role="listbox" aria-multiselectable="true"`, named by
       `label`.
  - The listbox holds:
    - the "Any" option;
    - for each labelled group, one `role="group"` with `aria-labelledby`
      pointing at its heading. An unlabelled group (a flat list, normalised
      as one group labelled `''`) renders its options with **no wrapper**;
    - the "Clear" option.
  - **`aria-selected` follows the checked state, never the active row
    (M3).** A value option is `aria-selected="true"` when it is in
    `values`, otherwise `"false"`. Any, Clear and the no-match row carry
    **no** `aria-selected` (PR Minor 5): they cannot be selected, and
    `"false"` would be read as "not selected". The active row is marked by
    `aria-activedescendant` and a `data-active` attribute for styling.
  - A visually hidden `role="status"` sits in the content from the moment
    it opens. It is empty until typing settles.
  - The field is `type="text"`, not `search`, so Chrome's own Esc clearing
    does not run twice.
  - Option ids are `${uid}-opt-${i}` over the rendered rows. The keyed
    `{#each}` keys on the value, which normalising keeps unique.
- **Layering (M5):** the positioner renders through a bare `<BodyPortal>`,
  as `FacetMenu.svelte:42` does. Ark `Portal` is forbidden (D119, #154). The
  content carries the existing `facet-menu__content` class, so its
  `z-index: 40` comes from FacetMenu's existing `:global` rule. FacetFilterList
  declares no z-index of its own. `layering.test.js` gains a check that
  `internal/FacetFilterList.svelte` imports and renders a bare `<BodyPortal>`
  and declares no z-index (PR-B; see slice 2).
- **Layout:**
  - A modifier class `facet-menu__content--filtered` turns the content into
    a flex column, still capped by `--available-height` and
    `--available-width`. The field does not shrink; the listbox scrolls
    with `min-height: 0` and the content itself does not scroll.
  - Headings are `position: sticky; top: 0` on an opaque
    `--surface-raised`, and reuse the `eyebrow` class.
  - The active row is never hidden under a sticky heading. Rows get a
    `scroll-margin-top` equal to the heading's height, written as a `calc()`
    of the same tokens that set the heading's line height and padding.
  - No new colour or length literals other than 0 (PR Minor 3).
- **Matching:** this is the pure helper `filterFacetGroups(groups, query)` in
  `lib/facet-filter.js`.
  - Both sides are folded the same way, headings included:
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
  - **One open path, `openMenu()` (PR-A).** FacetFilterList has one local
    function that empties the filter text, the active row and the status,
    cancels any pending status timer, and then sets `open = true`. Every
    open goes through it:
    - `onOpenChange(d)` calls `openMenu()` when `d.open` is true, and sets
      `open = false` otherwise. This covers a trigger click, Enter and
      Space;
    - the ↓ handler (below) calls `openMenu()`. Zag does not call
      `onOpenChange` when the controlled `open` becomes true, so a reset
      kept only in `onOpenChange` would never run on a ↓ open.

    The reset is on open, so every close path is covered.
  - **Which element takes focus.** FacetFilterList tracks how the trigger
    was last used, in `pointerType`:
    - the trigger's `pointerdown` sets it to the event's `pointerType`;
    - the trigger's `keydown` sets it to `'keyboard'` (Minor 9), so a touch
      followed by a keyboard open still focuses the field.
  - `initialFocusEl` is `() => pointerType === 'touch' ? contentEl : fieldEl`.
    It names the field explicitly for keyboard and mouse opens, because
    jsdom's `getTabbables` finds nothing. A touch open focuses the content,
    so the on-screen keyboard stays down.
  - Enter or Space on the trigger opens it through the button's own click.
  - **↓ on the trigger (M1).** Ark's trigger has no `keydown` handler, so
    FacetFilterList adds one: when the key is `ArrowDown` and the popover is
    closed, it calls `preventDefault()`, sets `pointerType = 'keyboard'`,
    and calls `openMenu()`. `initialFocusEl` then focuses the field.
- **Keys in the field:**
  - Printable keys type into it, **Space included** (Q-B). Typing clears the
    active row.
  - ↓ and ↑ move the active row over Any, the value options, the no-match
    row when it shows, and Clear. They skip headings, which are not options,
    and they stop at the ends: ↓ on Clear and ↑ on Any change nothing. The
    active row scrolls into view.
  - **Enter** toggles the active value option, or runs Any or Clear. It does
    nothing when no row is active or the no-match row is active. A value
    toggle leaves the popover open
    (Q3 "Keyboard"; the existing `closeOnSelect={false}`).
  - **Esc**, through `onEscapeKeyDown`: when the field has text, it calls
    `preventDefault()`, clears the text, empties the status and cancels its
    timer (Minor 4). When the field is empty, it closes, and Ark restores
    focus to the trigger. There is no `stopPropagation` fallback (Minor 2).
  - **Tab** is Ark's: it closes the popover, and focus moves to the next
    tabbable after the trigger.
  - **Shift+Tab (Minor 1):** the field's `keydown` handler calls
    `preventDefault()`, closes the popover, and focuses the trigger. Without
    it, Ark would move focus to the trigger and leave the popover open.
- **Pointer:** rows prevent default on `pointerdown`, so a tap or click
  never moves focus. A click toggles the row. A click on the no-match row
  does nothing.
- **No match (Minor 3).** When nothing matches, one
  `role="option" aria-disabled="true"` row holds `noMatch`, between Any and
  Clear. This departs from the kit's precedent of an empty line outside the
  listbox, for two reasons:
  - Q3 places the line "in place of the list", with Any and Clear staying
    around it. Outside the listbox it cannot sit between them.
  - A disabled option is valid listbox content, and a screen reader's
    reading cursor reaches it.

  ↓ and ↑ land on it; Enter and click do nothing on it. It carries no
  `aria-selected`. (Designer, "No-match announcement (2026-12-14)": APG
  keeps disabled listbox options focusable.)
- **Status:** 500 ms after the last keystroke, the status text becomes
  `matchCount(n)` when n ≥ 1, or the host's `noMatch` alone, with no count,
  when n is 0 (kit default "No options match.", full stop kept). n is the number of
  matching value options. Each keystroke restarts the 500 ms timer. Nothing
  is announced on open.
- **Touch:** the field and the rows keep the 32px minimum under
  `(pointer: coarse)` (`FacetMenu.svelte:69`).

## The >12 threshold: expected measurements

| Case | Options | Expected variant | Where it is checked |
|---|---|---|---|
| Flat, 12 options | 12 | Menu: `role="menu"`, no combobox | S2 red 1 |
| Flat, 13 options | 13 | Filtered: combobox and listbox, no `role="menu"` | S2 red 1 |
| Flat Tone, 22 options (Alpine's real range, Q-A) | 22 | Filtered, flat: no `role="group"`, options in the given order | S2 red 1 |
| Grouped, 12 options in 3 groups | 12 (headings not counted) | Flat menu: no `role="group"`, no heading text (Minor 10) | S3 red 1 |
| Grouped, 13 options in 3 groups | 13 | Filtered with 3 sticky headings | S3 red 2 |
| Grouped, a value repeated under two groups | distinct values counted | Shown once, under the first group | S3 red 4 |
| FacetMenu "khaosd supplied tones" (`castFacets`) | 55 | Filtered, flat | S2 native |
| FacetMenu "Chosen (illustrative state)" (`castFacets`) | 55 | Filtered, flat; the first tone `aria-selected="true"` | S2 native |
| FacetMenu "Count summary, three chosen (illustrative state)" (`castFacets`) | 55 | Filtered, flat; trigger reads "Tone: 3 chosen" | S2 native |
| FacetMenu "With a host note (illustrative state)" | 2 | Menu, unchanged | S2 native |
| VoiceBrowser "khaosd voices (not Engine V2)": Tone, Accent, Language | 55, 7, 7 | Tone filtered, flat; Accent and Language menus. The default fields declare no `group` | S4 native |
| VoiceBrowser "Host trait fields, Gemini voices (diagnostic traits)": Tone, Gender, Age, Perceived ethnicity | 22, 2, 4, 3 | Tone filtered, flat; the rest unchanged menus | S4 native |
| VoiceBrowser "Long accents, grouped" (new, below) | 16 in 4 groups, plus 2 ungrouped | Filtered, 5 headings, "Other" last | S4 native |
| Engine's 144 catalog, predicted | Accent about 32–37; Language 10; Tone 22 (Q-A) | Accent filtered and grouped; Tone filtered, flat; Language a menu | Alpine's adoption (out of scope) |

**Catalog examples that change variant (Minor 7):** FacetMenu "khaosd
supplied tones", "Chosen (illustrative state)" and "Count summary, three
chosen (illustrative state)"; VoiceBrowser's Tone facet in "khaosd voices
(not Engine V2)" and "Host trait fields, Gemini voices (diagnostic traits)".
No fixture change is needed for them; the native checks confirm each.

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
rules. Tests live in the catalog Vitest suite and use
`@testing-library/user-event` (already a catalog dependency) for keys.

**Timing rules for every FacetMenu red (M6):**

- Focus is asserted only after `await frames2()`, the existing two-frame
  wait, with real timers.
- A test that needs fake timers opens the popover and waits `frames2()`
  first, then calls `vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })`,
  so `requestAnimationFrame` stays real. It restores real timers in
  `afterEach`.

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
  - `" spanish"` gives the Spanish group whole (Minor 5: a non-blank query
    is trimmed);
  - `english` gives the English group whole;
  - `portuguese` gives "Portuguese-Accented English" under English, plus the
    Portuguese group;
  - `coast` gives English, holding only "East Coast".
- A group labelled "Français" holding only "Canadian" is returned whole for
  `francais` (Minor 5: the heading is folded).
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

**Baseline first (M4).** Before any source change, on the parent commit,
add a test `menu variant DOM is unchanged (#228)` to `FacetMenu.test.js`. It
renders a 2-option FacetMenu (`Tone`, `['Firm', 'Warm']`, `values:
['Firm']`), records the trigger's `outerHTML`, opens the menu, waits
`frames2()`, and records the positioner's `outerHTML`. Ids are normalised:
every value of `id`, `for`, `aria-controls`, `aria-labelledby`,
`aria-describedby`, `aria-activedescendant` and `data-ownedby` is replaced
by a stable placeholder in order of first appearance. It compares with
`toMatchFileSnapshot('__snapshots__/facet-menu-short.html')`. Running it on
the parent writes the file; that run's output is kept as evidence, and the
file is committed in slice 2's red commit. The green commit must not touch
the file, and no run may pass `-u` or `--update`. The reviewer checks that
`git log -- <snapshot>` lists only the red commit.

**Red:** add these `FacetMenu.test.js` tests in a new
`describe('long facet menus (#228)')`. Each option list is built in the test
(`Option 01` … `Option NN`, plus named values where a test needs them).

1. **Threshold (C1).**
   - 12 options: `role="menu"` and no combobox.
   - 13 options: a combobox named `Filter Tone` (the default) and a listbox
     named `Tone` with 13 value options plus Any and Clear, and no
     `role="menu"`.
   - 22 options labelled `Tone`, as Alpine's real Tone range (Q-A): the
     filtered variant, no `role="group"`, the options in the given order.
2. **Keyboard and mouse open (M1).** This is the positive control for red
   10.
   - Focus the trigger and press ↓: the keydown's `defaultPrevented` is
     true, the popover opens, and after `frames2()` the combobox has focus.
   - Close, focus the trigger, press Enter: after `frames2()` the combobox
     has focus.
   - Close, focus the trigger, press Space: after `frames2()` the combobox
     has focus (PR Minor 2).
   - Close, then a `pointerdown` with `pointerType: 'mouse'` and a click:
     after `frames2()` the combobox has focus.
3. **Filter and keep choices.**
   - Open by ↓. Type `fir`: only matching options remain, and Any and Clear
     stay.
   - With `values: ['Warm']` hidden by the filter, the trigger's name stays
     `Tone: Warm`.
   - ↓ to an option, then Enter: `onselect(['Warm', <option>])`, and the
     popover stays open.
   - `aria-activedescendant` names the active row's id.
4. **Space types; Enter toggles (Q-B).** With or without an active option,
   Space types into the field and `onselect` is not called. After ↓, Enter
   toggles the option.
5. **`aria-selected` is the checked state (M3).**
   - The listbox has `aria-multiselectable="true"`.
   - With `values: ['Warm']`, Warm is `aria-selected="true"`, every other
     value option is `"false"`, and Any and Clear have no `aria-selected`
     attribute (PR Minor 5).
   - Press ↓ three times: no option's `aria-selected` changes.
6. **Esc, and Shift+Tab (Minor 1, Minor 4).**
   - Type `zzz`, let the status settle (fake timers per the timing rules),
     then Esc: the field is empty, the popover stays open, and the status
     is empty. After another 500 ms it is still empty.
   - Esc when empty closes it, and focus returns to the trigger.
   - Reopen, then Shift+Tab in the field: the popover is closed, and focus
     is on the trigger.
7. **Reset on every open (M2, PR-A, PR Minor 1).** One `it.each` over
   every close path × each reopen (↓ on the trigger; a `pointerdown` with
   `pointerType: 'mouse'` and a click). Open first, then fake timers. Before
   closing, build all four kinds of state:
   - type `fi`, advance 500 ms: the status reads `matchCount(n)`;
   - type `r`, and do not advance: a status timer is pending;
   - press ↓: `aria-activedescendant` names a row.

   Close by the path, reopen, wait `frames2()`, then assert: the field is
   empty, every option shows, the combobox has no `aria-activedescendant`
   (or an empty one) and no row has `data-active`, and the status is empty.
   Advance 500 ms: the status is still empty (the pending timer was
   cancelled). The close paths:
   - Esc twice. The first Esc already clears the text and the status, so
     here the active row is what tells a working reset from a missing one;
   - a `pointerdown` on a button rendered outside the FacetMenu;
   - choosing Any;
   - Tab, with a button rendered after the FacetMenu, through
     `user.tab()`. **If Ark's Tab dismissal does not fire under jsdom**
     (its tabbables come from layout), the builder keeps that output as
     evidence and drops only this case from jsdom. The native keyboard
     check covers Tab-then-reopen unconditionally.

   The ↓ reopen is the case a reset kept only in `onOpenChange` fails.
8. **No match and status (Minor 3, Minor 5, designer).** Open first, then
   fake timers.
   - Type `zzz`: one `aria-disabled` option holds the host's `noMatch`, with
     no `aria-selected`, and Any and Clear remain.
   - Type `zzz`, press ↓ twice: the active descendant is the no-match row;
     Enter does not call `onselect`; ↓ again: the active descendant is
     Clear. A click on the no-match row does not call `onselect`.
   - The status is empty before 500 ms. At 500 ms it reads the host's
     `noMatch` alone.
   - Clear the field, type `w`, advance 400 ms, type `a`, advance 400 ms:
     the status is still empty (the timer restarts). Advance 100 ms: it
     reads `matchCount(n)` for `wa`.
9. **Any and Clear.** Each calls `onselect([])`, closes, and returns focus
   to the trigger, like the existing Clear test at `FacetMenu.test.js:27–42`.
10. **Touch (M6).** A trigger `pointerdown` with `pointerType: 'touch'`,
    then a click, then `frames2()` (the same wait as red 2): the popover is
    open, `document.activeElement` is the popover content element, and it
    is not the combobox.
11. **Keyboard after touch (Minor 9).** A trigger `pointerdown` with
    `pointerType: 'touch'` and no click, then focus the trigger and press ↓,
    then `frames2()`: the combobox has focus.
12. **Arrow ends and the no-match row (Minor 5, designer).**
    - From the field, ↑ makes Any active, and ↑ again keeps Any active.
    - ↓ through to Clear, then ↓ again keeps Clear active.
    - Type `zzz`, ↓ three times (Clear), then ↑: `aria-activedescendant`
      names the no-match row. ↑ lands on it as ↓ does (red 8); skipping it
      in either direction fails.
13. **Check icon (Minor 5).** With `values: ['Warm']`, the Warm row contains
    the `check` Icon and an unchecked row does not. The builder takes the
    selector from `Icon.svelte`'s rendered class.

Plus, in `apps/catalog/src/layering.test.js` (M5, PR-B):

- Factor the first clauses of `portalCheck` (`:324-329`: the `BodyPortal`
  import regex and the bare `<BodyPortal>…</BodyPortal>` tags) into
  `portalTags(source)`, which returns `{ markup, open, close }`.
  `portalCheck` calls it first and keeps its z-index clauses unchanged, so
  every existing layering test runs the same assertions.
- Add a test `FacetMenu's filtered part renders inside a bare <BodyPortal>
  (#228)`: with `source = read('internal/FacetFilterList.svelte')`, it calls
  `portalTags(source)` and asserts `zBearing(source)` is false. It does not
  call `portalCheck`, which requires a z-index rule. On the parent the file
  does not exist, so `read` throws and the test fails.

The existing FacetMenu tests are unchanged and stay green. They use two
options, so they keep the menu variant.

**Mechanism:** see "Behaviour". `FacetMenu.svelte` normalises `options` or
`groups`, then branches on `total > LONG_MENU`:

- the existing Ark Menu branch is untouched and receives the normalised
  values as `options`;
- the new `internal/FacetFilterList.svelte` holds the Popover branch, so that
  FacetMenu stays readable;
- the trigger's text and name, `choose()` and the summary logic stay in
  FacetMenu and are passed down.

If the Popover import fails to resolve, stop and report. Do not substitute
another primitive.

**Files:**

- `components/svelte/FacetMenu.svelte`;
- `components/svelte/internal/FacetFilterList.svelte` (new);
- `components/svelte/lib/types.js` (`FacetGroup`, for the `groups` prop;
  PR Minor 4);
- the generated `.svelte.d.ts` for both components, and `lib/types.d.ts`;
- `apps/catalog/src/components/FacetMenu.test.js`;
- `apps/catalog/src/components/__snapshots__/facet-menu-short.html` (new,
  generated on the parent);
- `apps/catalog/src/layering.test.js`;
- `apps/catalog/src/fixtures.js`: no change to the three `castFacets`
  examples, which now show the filtered variant (C1, Q-A). Add "Long list,
  nothing matches (illustrative state)" only if the catalog's example props
  can preset a query. Otherwise the native check types it.

**Acceptance:**

- All 13 reds, the snapshot test and the layering test are green.
- `npm run check-types` is clean.
- No new token, and no new colour or length literals other than 0
  (PR Minor 3). A source-read test asserts that the new CSS holds no colour
  literal (hex, `rgb`/`hsl` function or named colour) and no length literal
  other than `0`, and reuses the existing `eyebrow` class. The layering test
  above asserts that `FacetFilterList.svelte` declares no `z-index`.
- The snapshot file is unchanged since the red commit.

**Native (harness below):**

- **Keyboard only, on "khaosd supplied tones":**
  - Tab to the trigger, then Enter: `document.activeElement` is the combobox.
  - Type `bri`, then ↓, then Enter: that option is checked, and the popover
    stays open.
  - Type a space: the field's value ends in a space, and no check changes.
  - Esc clears the text. A second Esc closes the popover, and focus is on
    the trigger.
  - ↓ on the trigger reopens it, with an empty field.
  - Type `bri`, then Tab from the field: the popover closes, and focus is on
    the next tabbable after the trigger. ↓ on the trigger reopens it with
    an empty field and all 55 options.
  - Shift+Tab from the field: the popover closes, and focus is on the
    trigger.
- **Pinned field:** scroll the listbox to its end. The field's
  `getBoundingClientRect().top` is unchanged (±0.5px).
- **Fit, at 260, 400, 768, 1024 and 1440px wide, in both themes:**
  - the popover's rect is inside the viewport;
  - there is no horizontal scroll in the listbox;
  - the field and the option text contrast at 4.5:1 or better against
    `--surface-raised`.
- **Layer:** the popover's wrapper is a child of `document.body`, and
  `document.elementFromPoint` at the centre of its first option returns that
  option.
- **Touch:** in a `has_touch` context, tap the trigger. The active element
  is the popover content, not the combobox, and the field and every row are
  at least 32px tall.
- **Accessibility tree:** `aria_snapshot()` of the open popover on "khaosd
  supplied tones" shows:
  - the dialog `Tone`;
  - the combobox `Filter Tone`;
  - the listbox `Tone`, with the options, Any and Clear;
  - the status text after typing settles.
- **Accessibility tree, chosen state (M3):** on "Chosen (illustrative
  state)", the first tone is selected and no other option is; after ↓ twice
  the selected set is unchanged.
- **Variant per example (Minor 7):** "Count summary, three chosen" opens the
  filtered variant and its trigger reads "Tone: 3 chosen"; "With a host
  note" opens a `role="menu"`.

### Slice 3: grouped options

**Red:** add these to the same describe block:

1. **Short grouped renders flat (Minor 10).** 12 options in 3 labelled
   groups: a `role="menu"` with no `role="group"`, no element holding a
   heading's text, and 12 `menuitemcheckbox` in group order.
2. **Long grouped (13 options in 3 groups).**
   - The listbox holds 3 `role="group"` elements, named by heading.
   - The headings are not `option`s.
   - ↓ from Any lands on the first value option, never a heading.
   - Typing a heading's text shows that whole group.
   - Typing text that matches a single option in another group hides every
     heading but that one.
3. **Flat stays flat.** Options without `groups` render no `role="group"`
   in either variant. In the filtered variant the value options are direct
   children of the listbox (no wrapper for the unlabelled group).
4. **Repeated value (Minor 9).** `groups` of `A: [x, y]`, `B: [x, z]` plus 10
   more distinct values in `C` (13 distinct): it renders without throwing,
   `x` appears once, under A, and B holds only `z`. The same groups with
   only `x`, `y`, `z` (3 distinct) render a flat menu of `x`, `y`, `z`.
5. **Source-read:** the heading rule has `position: sticky`, and the option
   rule has `scroll-margin-top`.

**Mechanism:** FacetMenu's normalisation (slice 2) handles labelled groups.
The menu branch is not changed. FacetFilterList renders a `role="group"`
with a sticky heading for each labelled group.

**Files:** `FacetMenu.svelte`, `internal/FacetFilterList.svelte`, the
generated declarations, `FacetMenu.test.js`, and `fixtures.js`.
(`FacetGroup` landed in slice 2.) Add one FacetMenu example, "Grouped,
long (illustrative state)", reusing the slice 4 placeholder values.

**Acceptance:** the reds are green. Slice 2's tests and the snapshot are
unchanged and green.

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
2. **First voice wins.** This tests the pure `voiceFacets` directly.
   - An accent served under two languages sits under the group of the first
     voice in `voices` order.
   - An accent whose first voice has a blank group, and whose second voice
     has "Spanish", sits under `ungrouped`, not "Spanish" (Minor 5).
3. **Options stay stable.** With `facets: { language: ['Spanish'] }`, the
   Accent menu still lists every accent in the catalog.
4. **Copy passes through.** A field's `filterLabel`, `noMatch` and
   `matchCount` reach its FacetMenu: the combobox is named "Filter accents",
   and the no-match line reads "No accents match."
5. **No group means no headings.** A field with `group` where every voice's
   group is blank gets no `groups`; its facet is flat.

The test fixtures are built in the test from captured voices plus labelled
diagnostic values, as the existing K6 tests do. The FacetMenus that test 1
and test 4 open have more than 12 accents, so they render the filtered
variant.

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

- The threshold table's VoiceBrowser rows hold, read from the DOM: which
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

The harness follows kit plan §7.

- **Driver:** Python Playwright. Chrome is
  `chromium.launch(channel='chrome', headless=True)`, with an isolated
  profile, the same launch as khaos-home
  `docs/plans/evidence/2026-12-14-kit-208-review/`. WebKit is
  `webkit.launch(headless=True)`, from the Playwright browser cache.
- **Page:** the catalog dev server in the builder's own Treehouse lease, on
  its own port, never 5173.
- **Themes:** dark is the default. Light is `html[data-theme="light"]`.
- **Widths:** 260, 400, 768, 1024 and 1440px, at 900px tall. Phone layouts
  are out of scope; 260 is the narrow pane.
- **Step 0, a smoke launch** in each engine: record the browser version,
  the driver version and the page title. If either fails, that engine's
  checks are **CANNOT RUN**, which blocks the PR. A WebKit build that needs
  a download is reported to the kit lead, not fetched by the builder.
- **WebKit checks (Minor 8),** on FacetMenu "Grouped, long" at 400 and
  1024px, dark theme:
  - keyboard open puts focus in the field (Tab to the trigger, Enter);
  - the pinned-field measurement from slice 2;
  - the sticky-heading measurement from slice 3, after ↓ moves the active
    row under a heading: the active option's top is at or below the
    heading's bottom (`scroll-margin-top` honoured in an overflow listbox).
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
    the filtered variant, Tone included.** Alpine's Tone (22 values) opens
    it on upgrade, with no change on Alpine's side. There is no per-field
    opt-out (designer Q-A). In the filter field, Space types and Enter
    toggles (Q-B);
  - `groups` on a facet with 12 or fewer options renders a flat menu;
  - Alpine's declaration (`group`, and the copy).
- Reviewer PASS on the gated SHA comes before the PR. The release goes
  through `scripts/release-lib.sh` once `main` is green.

## Acceptance map (Q3 as amended to checks)

| Requirement | Check |
|---|---|
| Filter appears above 12, Tone included and flat (Q-A); short menus as today | S2 red 1, S2 snapshot, S3 red 1, threshold table native |
| Substring match, ignoring case and diacritics; matches the option and its heading; empty groups hide their heading | S1 red, S3 red 2 |
| Accents grouped under language, in the filtered variant; headings are not selectable; values shown verbatim | S3 red 2, S4 red 1 |
| Short grouped menus render flat (kit lead, Minor 10) | S3 red 1 |
| Language and Ethnicity flat | S4 red 1 (no `group` means flat); Alpine declares them |
| Options from the whole catalog | S4 red 3 |
| Perceived ethnicity last | Already met: field order (`VoiceBrowser.test.js:162`); Alpine's declaration |
| Field pinned, headings stick, Any and Clear never filtered | S2 native (pinned), S3 native and WebKit (sticky), S2 red 8 |
| Hidden choices stay chosen; filter resets on open | S2 reds 3 and 7 |
| No-match line, host copy, Any and Clear stay | S2 red 8, S4 red 4 |
| Keyboard: ↓, Enter or Space on the trigger opens into the field; ↓/↑ skip headings, land on the no-match row, and stop at the ends; Space types and Enter toggles and stays open (Q-B); Esc twice; Tab moves on; Shift+Tab returns to the trigger | S2 reds 2, 4, 6, 7, 8 and 12, S3 red 2, S2 native keyboard |
| No-match row: disabled option between Any and Clear, no `aria-selected`; Enter and click do nothing; status reads `noMatch` alone (designer, 2026-12-14) | S2 reds 5, 8 and 12 |
| Touch: no field focus, 32px rows | S2 reds 10 and 11, S2 native touch |
| Not a menu; filter field controls a multi-select listbox; selection is the checked state; groups labelled; active option exposed; polite count | S2 reds 1, 3, 5 and 8, S3 red 2, the accessibility-tree native checks |
| Kit/Alpine split: an ungrouped heading, first voice wins | S4 reds 1 and 2 |

## Risks

1. **Tone changes variant on upgrade.** Alpine's real Tone range is 22
   (Q-A), so Alpine's Tone facet opens the filtered variant on upgrade,
   without any change on Alpine's side. The designer ruled this the
   intended behaviour (Q-A). The CHANGELOG states it.
2. **Ark Popover in jsdom and the ↓ trigger.** The red team confirmed Esc
   prevention, `initialFocusEl`, Tab and Shift+Tab at the locked versions.
   What remains:
   - **↓ on the trigger (M1)** is our handler, not Ark's. It calls
     `openMenu()`, which resets and sets the controlled `open`; zag does not
     call `onOpenChange` on that path (PR-A), so the reset must not move
     back into `onOpenChange` alone (red 7 fails if it does). If the
     popover opens but `initialFocusEl` is not applied on that path, red 2
     fails; stop and report.
   - `initialFocusEl` names its element explicitly, because jsdom finds no
     tabbables. A refactor to rely on auto-focus fails reds 2 and 10.
   - Ark's Tab dismissal may not fire under jsdom (red 7's Tab case). The
     native keyboard check covers it.
   - **Any other failure:** stop and report. Do not substitute another
     primitive or a hand-rolled focus trap.
3. **The no-match row is an option.** It is a disabled `role="option"`,
   which keeps the listbox's children valid and keeps Q3's layout. Some
   screen readers announce it as "dimmed". The status reads `noMatch` at
   zero, and the accessibility-tree check confirms the row is exposed.
4. **The variant flips while open.** If the catalog crosses 12 while a menu
   is open, the branch remounts and the popup closes. This is accepted as
   rare; there is no test for it.
5. **Sticky headings and scroll into view.** An active row can scroll under
   its heading. The `scroll-margin-top` handles it, and the slice 3 native
   and WebKit measurements check it.
6. **Shared files.** `fixtures.js`, `CHANGELOG.md` and the version are
   serialised with any other kit PR in flight.

## Out of scope

- Alpine's adoption: declaring Accent's `group`, the copy, and the facet
  order. That is Alpine's issue.
- Engine data hygiene: case-only duplicate labels, and accents served under
  two languages. The kit shows what it is given.
- **Group headings in the short menu variant.** Deferred until a host needs
  them (kit lead, Minor 10).
- A per-field threshold opt-out (Q-A: add it only when a host shows the
  need, with that case as its test).
- A select-all control on a heading. The Language facet is the "whole
  language" filter (Q3 decision 2).
- Grouping for Language or Ethnicity, a threshold prop, virtualisation (at
  most 79 options at the full range), diacritic folding in VoiceBrowser's
  main search, Home and End keys in the field, clearing the active row on
  Left or Right (Q-B leaves it optional; native caret movement covers it),
  and any phone layout.
- A committed e2e harness. The kit adds no Python or e2e infrastructure
  (kit plan §7).
