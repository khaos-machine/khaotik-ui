<script module>
  // The extraction chip, one row per `state` of the story-list entry's `extraction`
  // (Khaos Engine, `GET /v0/stories`). The labels are Alpine's, under K's ruling "Alpine's
  // words" (2026-12-08). A Map, so a `state` of `toString` or `constructor` finds nothing and
  // the chip is hidden, rather than rendering a blank, untoned pill off Object.prototype.
  const EXTRACTION_CHIPS = new Map([
    ['notExtracted', { label: 'Not extracted', tone: 'neutral' }],
    ['admitted', { label: 'Queued', tone: 'warning' }],
    ['running', { label: 'Extracting', tone: 'warning' }],
    ['completed', { label: 'Extracted', tone: 'neutral' }],
    ['failed', { label: 'Extraction failed', tone: 'danger' }],
    ['abandoned', { label: 'Extraction stopped', tone: 'danger' }],
  ])

  // An RFC 3339 date-time, as Engine writes `capturedAt`. `Date.parse` alone accepts far more
  // (a bare date, "Dec 8 2026"), and a recency read off one of those is a guess.
  const RFC3339 = /^\d{4}-\d{2}-\d{2}[Tt ]\d{2}:\d{2}:\d{2}(\.\d+)?([Zz]|[+-]\d{2}:\d{2})$/

  // How long ago, in the card's steps, or '' when the time is not one the card can state: not
  // a string, not RFC 3339, or in the future.
  function relativeTime(capturedAt, now) {
    if (typeof capturedAt !== 'string' || !RFC3339.test(capturedAt)) return ''
    const diff = now - Date.parse(capturedAt)
    if (!(diff >= 0)) return ''
    const s = Math.floor(diff / 1000)
    if (s < 60) return 'just now'
    const m = Math.floor(s / 60)
    if (m < 60) return `${m}m ago`
    const h = Math.floor(m / 60)
    if (h < 24) return `${h}h ago`
    const d = Math.floor(h / 24)
    if (d < 30) return `${d}d ago`
    return `${Math.floor(d / 30)}mo ago`
  }
</script>

<script>
  import MetaStrip from './MetaStrip.svelte'
  import Icon from './Icon.svelte'
  import { identityColor } from './lib/identity.js'
  import { formatBytes } from './lib/bytes.js'

  // The story card. It takes Khaos Engine's story-list entry as `project` and, when the host
  // has it, the story's summary as `summary`: the story's identity (monogram or cover, title),
  // its extraction state, its counts, when it was captured and how big its script is.
  /** @typedef {import('./lib/types.js').Project} Project */

  /**
   * @typedef {Object} Props
   * @property {Readonly<Project>} [project] The story-list entry, Khaos Engine's `GET /v0/stories`: `{ storyId, title, capturedAt, sourceBytes, extraction }`. `extraction.state` names the status chip in Alpine's words (`notExtracted` "Not extracted", `admitted` "Queued", `running` "Extracting", `completed` "Extracted", `failed` "Extraction failed", `abandoned` "Extraction stopped"); with `extraction` null or absent, or a state this build does not know, no chip renders. `extraction.pending` above 0 shows "N to review"; null (no stored view yet) and 0 show nothing. `capturedAt` (RFC 3339) shows as a relative time, and nothing when it is absent, does not parse or lies in the future. `sourceBytes` shows as the script's size, and nothing when it is absent, not a finite number or negative.
   * @property {Readonly<import('./lib/types.js').StorySummary>} [summary] The story's summary, Khaos Engine's `GET /v0/stories/{storyId}`. Its `counts` give the character, scene and location chips; the character count is Engine's before merges are applied, and its chip says so. Omit it and no count chip renders.
   * @property {string} [href] Where the story opens. With it the card is a link: ⌘-click, middle-click and "Copy link" work, Enter follows it, and `onOpen` is not called. Without it the card is a button.
   * @property {string} [cover] Cover art (1x). With a cover the monogram is replaced and a per-story identity tint is laid over the image, so a grid of cards stays scannable when every story shares placeholder art. Without one, the card keeps its monogram.
   * @property {string} [coverSrcset] Optional srcset for higher-density displays. Omitted entirely when empty — an empty srcset is a candidate list browsers can fail to resolve.
   * @property {(event: MouseEvent) => void} [onOpen] Invoked when the card is activated, when it has no `href`; with `href` the link wins and this is never called. A host that routes in-page intercepts its own links. With neither, the card is disabled.
   * @property {(event: MouseEvent) => void} [onRemove] When set, shows **Remove from Recents** and binds its invocation. It removes the story from the host's recent list and never deletes it (project portability plan, D1). Hidden when omitted.
   * @property {string} [removeLabel] Renames the `onRemove` control for a host whose remove is not "Remove from Recents", such as "Delete". Its accessible name becomes "<removeLabel>: <title>".
   * @property {import('svelte').Snippet} [children] The host's content below the footer — what a failed extraction offers (a fix, Report a Problem…), which only the host can choose. Raised above the card's activate overlay so its controls take the click, and outside the `aria-hidden` footer so they are announced. Omit it and the card draws no empty slot.
   */

  /** @type {Props} */
  let {
    project = {},
    summary = undefined,
    href = undefined,
    // Cover art. `cover` is the 1x source; `coverSrcset` is an optional srcset for
    // higher-density displays. With neither, the card keeps its monogram — a consumer with
    // no art must not get a blank hero.
    cover = '',
    coverSrcset = '',
    onOpen = undefined,
    onRemove = undefined,
    removeLabel = '',
    children = undefined,
  } = $props()

  const describeId = $props.id()

  const title = $derived(project.title ?? 'Untitled story')

  // The chip, or null: absent means hidden, never a stand-in such as "Not Parsed".
  const chip = $derived(EXTRACTION_CHIPS.get(project.extraction?.state) ?? null)

  // Engine's count of open review questions, read as sent (frame decision 5). Shown only above
  // 0: null means Engine has no stored view yet, and 0 means there is nothing to review.
  const pending = $derived(project.extraction?.pending)
  const review = $derived(Number.isInteger(pending) && pending > 0 ? `${pending} to review` : '')

  // What the activate element is described by: the chip and the review count. The footer is
  // aria-hidden, so this is how they reach assistive technology.
  const description = $derived([chip?.label, review].filter(Boolean).join(', '))

  // A link with `href`, a button with `onOpen`, and a disabled button with neither.
  const canActivate = $derived(!!href || !!onOpen)

  const relTime = $derived(relativeTime(project.capturedAt, Date.now()))
  const sourceBytes = $derived(project.sourceBytes)
  const size = $derived(Number.isFinite(sourceBytes) && sourceBytes >= 0 ? formatBytes(sourceBytes) : '')

  const counts = $derived(summary?.counts)
  const characters = $derived(counts?.characters)
  const scenes = $derived(counts?.scenes)
  const locations = $derived(counts?.locations)

  // The strip's items. `label` names the glyph and `title` carries the complete phrase — it is
  // what the tooltip shows, and a glyph beside a bare number is legible to nobody who does not
  // already know the glyph. Singular and plural are spelled out because "1 characters" is the
  // kind of thing a reader notices and stops trusting the surface over.
  //
  // Every glyph verified present in `@phosphor-icons/web`. D75 records two that were not —
  // `text-bubble` and `text-format`, 0/0 in both sheets — rendering nothing at all in two
  // shipped cards.
  const plural = (n, one, many) => (n === 1 ? one : many)
  // CHARACTERS LEAD (D76): where a surface lists the story's entities and has a free choice
  // about order, characters come first. Engine counts characters before merges are applied
  // (F9, "Engine's count, relabelled"), so the chip's label says so. A count the summary does
  // not carry is left out, never shown as 0; so are no characters and no locations, rather
  // than leading with an absence.
  const metaItems = $derived([
    ...(Number.isInteger(characters) && characters > 0
      ? [{ text: String(characters), icon: 'users', label: plural(characters, 'character before merges', 'characters before merges'), title: `${characters} ${plural(characters, 'character before merges', 'characters before merges')}`, numeric: true }]
      : []),
    ...(Number.isInteger(scenes)
      ? [{ text: String(scenes), icon: 'film-slate', label: plural(scenes, 'scene', 'scenes'), title: `${scenes} ${plural(scenes, 'scene', 'scenes')}`, numeric: true }]
      : []),
    ...(Number.isInteger(locations) && locations > 0
      ? [{ text: String(locations), icon: 'map-pin', label: plural(locations, 'location', 'locations'), title: `${locations} ${plural(locations, 'location', 'locations')}`, numeric: true }]
      : []),
    ...(relTime ? [{ text: relTime, icon: 'clock', label: 'captured', title: `Captured ${relTime}` }] : []),
    ...(size ? [{ text: size, icon: 'file-text', label: 'script', title: `${size} script` }] : []),
    ...(review ? [{ text: review, title: review, numeric: true }] : []),
  ])

  const monogram = $derived(deriveMonogram(title))

  // The per-story tint over the cover. Keyed on the story's id, never its title:
  // #9 was exactly this bug on Portrait — a colour derived from a label moves whenever the
  // label does, and two stories sharing a title share a colour.
  //
  // Without the tint, one shared placeholder makes every card identical and the launcher
  // stops being scannable — the tint is what keeps a grid of ten stories distinguishable.
  const identity = $derived(identityColor(project.storyId || title))

  function deriveMonogram(t) {
    const words = t.trim().split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w))
    if (words.length === 0) return '·'
    const first = words[0][0] ?? ''
    const second = words.length > 1 ? words[1][0] ?? '' : ''
    return (first + second).toUpperCase()
  }
</script>

<div class="project">
  <!-- `href` wins: the link binds no click, so a ⌘-click opens one tab and nothing else. -->
  {#if href}
    <a
      class="project__activate"
      {href}
      aria-label={title}
      aria-describedby={description ? describeId : undefined}
    ></a>
  {:else}
    <button
      class="project__activate"
      type="button"
      aria-label={title}
      aria-describedby={description ? describeId : undefined}
      disabled={!canActivate}
      onclick={onOpen}
    ></button>
  {/if}
  <!-- The chip and the review count reach assistive technology here: the footer below is
       aria-hidden. -->
  {#if description}<span id={describeId} class="visually-hidden">{description}</span>{/if}

  <div
    class="project__cover"
    class:project__cover--art={cover}
    class:project__cover--disabled={!canActivate}
    style:--identity={identity}
    aria-hidden="true"
  >
    {#if cover}
      <img class="project__art" src={cover} srcset={coverSrcset || undefined} alt="" loading="lazy" decoding="async" />
      <span class="project__tint"></span>
    {:else}
      <span class="project__monogram">{monogram}</span>
    {/if}
    <span class="project__scrim"></span>
    <div class="project__overlay">
      <h3 class="project__title">{title}</h3>
    </div>
  </div>

  <div class="project__footer" aria-hidden="true">
    <!-- One fact per row, in a fixed order: status, then meta. A row with nothing to say is
         left out, never reordered. -->
    {#if chip}
      <span class="project__status" data-tone={chip.tone}>
        <span class="project__dot"></span><span class="project__label">{chip.label}</span>
      </span>
    {/if}
    <!-- The counts, the recency, the size and the review count, through `MetaStrip`: a glyph
         plus the number, with the complete phrase — `57 scenes` — reaching a pointer through
         `title`. -->
    <span class="project__meta">
      <MetaStrip items={metaItems} />
    </span>
  </div>

  {#if children}<div class="project__detail">{@render children()}</div>{/if}

  {#if onRemove}
    <div class="project__actions">
      <button
        class="project__action"
        type="button"
        aria-label={removeLabel ? `${removeLabel}: ${title}` : `Remove ${title} from Recents`}
        title={removeLabel || 'Remove from Recents'}
        onclick={onRemove}
      >
        <Icon name="x" />
      </button>
    </div>
  {/if}
</div>

<style>
  .project {
    position: relative;
    isolation: isolate;
    display: flex;
    flex-direction: column;
    background: var(--surface-raised);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-md);
    overflow: hidden;
    transition: border-color 150ms ease;
  }

  .project:hover {
    /* Was `var(--border-strong)`, a token the kit has never defined. An unknown
       custom property makes the declaration invalid at computed-value time, and
       border-color is not inherited — so it resolved to `currentColor` and the
       hover border took the TEXT colour instead of a stronger grey. The kit has
       no strong-border token; emphasis is expressed as a mix over --text-primary
       (SelectableRow:66), so this follows that. */
    border-color: color-mix(in oklab, var(--text-primary) 24%, transparent);
  }

  .project__activate {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    background: none;
    border: 0;
    cursor: pointer;
    /* Must sit ABOVE .project__cover and .project__footer. This element is rendered
       first, so with `z-index: 0` those later siblings (both `z-index: auto`) painted
       over it and swallowed every real click — the card was dead to a mouse anywhere on
       its surface. Programmatic .click() bypasses hit-testing, so tests passed while
       users could not open a project. `.project__delete` is raised to 2 to stay above
       this one. */
    z-index: 1;
    /* The link or button covers the card, so its corners are the card's. */
    border-radius: inherit;
  }

  /* The kit's focus ring (`Button.svelte`), on the link and on the button alike. Drawn
     inside the edge: `.project` clips its overflow, so a ring outside would be cut. */
  .project__activate:focus-visible {
    outline: var(--size-stroke-focus) solid var(--border-focus);
    outline-offset: calc(-1 * var(--size-stroke-focus));
  }

  .project__art {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  /* The identity tint, as a wash rising from the bottom rather than a blend over the
     whole image.
     `color-burn` across the full cover was tried first and was badly wrong: it crushed the
     illustration into a lurid, muddy version of itself — it read as a damaged image, not a
     tinted one. This keeps the top of the artwork untouched and puts the colour where the
     card also needs contrast, so one effect does two jobs instead of fighting itself.

     The wash that replaced the burn was still too much: its bottom stop was
     `--identity` at 88% over black, which is opaque — the lower third of the
     artwork was not tinted, it was COVERED, and with the scrim on top the card
     ended in a solid block of colour. Every stop is translucent now, so the art
     reads the whole way down and the colour sits over it rather than instead of
     it. Identity has to be recognisable at a glance across a grid; it does not
     have to be the loudest thing on the card. */
  .project__tint {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to top,
      color-mix(in oklab, var(--identity) 52%, transparent) 0%,
      color-mix(in oklab, var(--identity) 26%, transparent) 40%,
      transparent 72%
    );
  }

  .project__cover {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    aspect-ratio: 16 / 9;
    background:
      radial-gradient(120% 120% at 20% 0%, color-mix(in oklab, var(--gold-400) 10%, transparent) 0%, transparent 55%),
      linear-gradient(160deg, color-mix(in oklab, var(--text-secondary) 20%, var(--surface-raised)) 0%, var(--surface-base) 100%);
  }

  .project__cover--disabled {
    filter: grayscale(1);
  }

  .project__monogram {
    font-size: 1.9rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    color: color-mix(in oklab, var(--text-primary) 30%, transparent);
  }

  .project__scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(to top, rgb(0 0 0 / 0.62) 0%, rgb(0 0 0 / 0.12) 45%, transparent 70%);
  }

  /* Still lighter than the no-art scrim, because the identity wash adds some of its
     own darkening — but raised from 0.35 now that the wash is translucent. The title
     sits over artwork with its own lettering, and the tint can no longer be relied on
     to hide what is behind it. */
  .project__cover--art .project__scrim {
    background: linear-gradient(to top, rgb(0 0 0 / 0.5) 0%, rgb(0 0 0 / 0.14) 45%, transparent 70%);
  }

  .project__overlay {
    position: absolute;
    inset: auto 0 0;
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2xs);
    padding: var(--spacing-sm);
  }

  .project__title {
    margin: 0;
    font-size: var(--heading-md-size);
    line-height: var(--heading-md-line);
    color: #fff;
    text-shadow: 0 1px 2px rgb(0 0 0 / 0.4);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .project__footer {
    display: flex;
    flex-direction: column;
    gap: var(--spacing-2xs);
    padding: var(--spacing-xs) var(--spacing-sm) var(--spacing-sm);
    border-top: 1px solid var(--border-hairline);
  }

  /* The host's content. Above .project__activate (1), like the
     actions, or the overlay swallows every click on it. No vertical padding:
     a host that renders nothing for this card adds no height. */
  .project__detail {
    position: relative;
    z-index: 2;
    padding: 0 var(--spacing-sm);
  }

  .project__status {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: var(--caption-size);
    line-height: var(--caption-line);
    color: var(--text-secondary);
    min-width: 0;
  }

  /* Targets the LABEL, which needs to be an element for that to be possible.
     This was `.project__status > :last-child` against a bare text node —
     `:last-child` matches elements only, so it selected the 6x6px dot when there
     was no progress span and the progress span when there was. It never once
     reached the label it was written for, and the container had no `overflow`
     either, so a long member still spilled. A cap without a working truncation
     is worse than neither: it reads as solved.

     The rationale here was also wrong — it claimed an over-long label would
     "push the card's meta row apart". `.project__meta` is a COLUMN-flex sibling
     in `.project__footer`, on its own row below, and was never horizontally
     adjacent. */
  /* Every label the chip can show is one of the six in EXTRACTION_CHIPS, and each
     fits; the cap is a guard, so a longer one added later is ellipsised rather
     than allowed to spill out of the card. The cap sits on the label alone: when
     it sat on the whole status row, what sat beside the label took its room and
     ellipsised the label to `Extract…` (design, "The problem"). */
  .project__label {
    max-width: 22ch;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .project__dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--tone-neutral);
  }

  .project__status[data-tone='warning'] .project__dot { background: var(--tone-warning); }
  .project__status[data-tone='danger']  .project__dot { background: var(--tone-danger); }

  .project__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 2px var(--spacing-sm);
    font-size: var(--caption-size);
    color: var(--text-secondary);
    font-variant-numeric: tabular-nums;
  }

  /* One corner, however many actions. Positioning lived on the delete button
     itself while it was the only one; a second button pinned to the same corner
     would have sat on top of it. The row owns the placement now and the buttons
     own only their look. */
  .project__actions {
    position: absolute;
    /* Above .project__activate (1), so these affordances still win in their corner. */
    z-index: 2;
    top: var(--spacing-xs);
    right: var(--spacing-xs);
    display: flex;
    gap: var(--spacing-2xs);
  }

  .project__action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border: 0;
    border-radius: var(--radius-sm);
    background: rgb(0 0 0 / 0.45);
    color: rgb(255 255 255 / 0.85);
    cursor: pointer;
    opacity: 0;
    transition: opacity 150ms ease, background 150ms ease;
  }

  /* Hover reveals for a mouse; focus-visible reveals for a keyboard. Only the
     first existed, so tabbing to delete moved focus onto a fully transparent
     control — reachable, operable, and invisible. */
  .project:hover .project__action,
  .project__action:focus-visible {
    opacity: 1;
  }

  .project__action:hover {
    background: rgb(0 0 0 / 0.65);
  }

</style>
