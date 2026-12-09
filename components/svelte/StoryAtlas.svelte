<script>
  // The Story Atlas: Khaos Engine's atlas read (`GET /v0/stories/{id}/atlas`, Engine 0.11.2) laid
  // out in five arrangements and four lenses, drawn by StoryAtlasCanvas, with a selection inspector, a connection inspector
  // (StoryAtlasRelationship) and the story's activity. It imports Pixi through the canvas, so it is
  // not in the barrel: a host imports it lazily from story-atlas.js. Moved from Khaos App (catalog
  // app-coverage plan, T7).
  import { fly } from 'svelte/transition'
  import ActivityFeedStatus from './ActivityFeedStatus.svelte'
  import Button from './Button.svelte'
  import EmptyState from './EmptyState.svelte'
  import EventLog from './EventLog.svelte'
  import FilterField from './FilterField.svelte'
  import Menu from './Menu.svelte'
  import MetricCard from './MetricCard.svelte'
  import Portrait from './Portrait.svelte'
  import SectionHeader from './SectionHeader.svelte'
  import StatusPill from './StatusPill.svelte'
  import StoryAtlasCanvas from './StoryAtlasCanvas.svelte'
  import StoryAtlasRelationship from './StoryAtlasRelationship.svelte'
  import { createLayouts } from './lib/atlas/layout.js'
  import { displayLabel, edgeKey, icons, showsState, stateLabel, tones } from './lib/atlas/appearance.js'

  /** @typedef {'all' | 'character' | 'location' | 'scene'} AtlasLens */
  /** @typedef {{ destination: 'characters' | 'places' | 'scenes', select: string }} AtlasReveal */
  /** @typedef {'location-clusters' | 'entity-regions' | 'constellation' | 'scene-spine' | 'neighborhood'} AtlasLayout */

  /**
   * A node of Khaos Engine's atlas (`GET /v0/stories/{id}/atlas`, Engine 0.11.2): a character, a
   * place or a scene. Engine sends no `word_count` or `line_count` in `raw`, because it measures
   * neither.
   * @typedef {Object} AtlasNode
   * @property {string} id The character's, place's or scene's id.
   * @property {'character' | 'location' | 'scene'} kind What the node is.
   * @property {string} label The name, or the scene's heading.
   * @property {number} number A scene's place in the story, from 1; 0 for a character or a place.
   * @property {'current' | 'missing' | 'failed' | 'unknown'} state A scene's extraction; always `unknown` for a character or a place.
   * @property {readonly string[]} reasons Why the state is what it is.
   * @property {{ scene_count: number, dialogue_lines: number, slugline: string, kind: string, aliases: readonly string[] }} raw Engine's measured facts. A character's `scene_count` counts the scenes where it speaks; a place's, the scenes set there. `slugline` is a scene's heading; `kind` is a place's scene type.
   */
  /**
   * A connection between two nodes of Khaos Engine's atlas (`GET /v0/stories/{id}/atlas`, Engine
   * 0.11.2).
   * @typedef {Object} AtlasEdge
   * @property {string} source One end's node id.
   * @property {string} target The other end's node id.
   * @property {string} kind What connects them, as Engine names it.
   * @property {string} evidence Engine's support for it: a scene heading, a count or a fixed phrase.
   */
  /**
   * A place Khaos Engine's atlas clusters by (`GET /v0/stories/{id}/atlas`, Engine 0.11.2).
   * @typedef {Object} AtlasGroup
   * @property {string} id The group's id.
   * @property {string} label The place's name.
   * @property {readonly string[]} memberIds The ids of the nodes in it.
   */
  /** @typedef {{ nodes: readonly AtlasNode[], edges: readonly AtlasEdge[] }} AtlasGraph */

  /**
   * @typedef {Object} Props
   * @property {{ lenses: Record<AtlasLens, AtlasGraph>, neighborhoods: Record<string, AtlasGraph>, locationGroups: readonly AtlasGroup[] } | null} [atlas] Khaos Engine's atlas, `GET /v0/stories/{id}/atlas` (Engine 0.11.2); null until it has been read.
   * @property {Record<string, string>} [portraitUrls] Resolved portrait URLs, keyed by node id.
   * @property {string} [error] Why the atlas could not be read, or ''.
   * @property {boolean} [refreshing] The atlas is being read.
   * @property {() => void} [onRetry] Asks for the atlas again.
   * @property {boolean} [active] Whether the atlas is on screen; the keyboard and renderer wait while it is not.
   * @property {AtlasLens} [lens] The lens shown.
   * @property {AtlasLayout} [initialLayout] The layout the atlas opens in. The layout picker changes it from there.
   * @property {(lens: AtlasLens) => void} [onLensChange] Reports a lens chosen (keys 1 to 4).
   * @property {number} [cameraKey] Changing it returns the camera to the overview.
   * @property {string} [selectedRecordId] The record the host has selected, or ''.
   * @property {(at: AtlasReveal) => void} [onSelectRecord] Reports a node chosen, as the destination that holds it.
   * @property {(at: AtlasReveal) => void} [onReveal] Asks to open a node's record.
   * @property {(characterId: string) => void} [onBuildAppearance] Offered on a character when set.
   * @property {(placeId: string) => void} [onDesignPlace] Offered on a place when set.
   * @property {() => void} [onready] Called once the renderer has started.
   * @property {boolean} [diagnostics] Shows the renderer's diagnostics.
   * @property {boolean} [activityOpen] Shows the activity panel, when `activity` is given.
   * @property {(open: boolean) => void} [onActivityChange] Reports the activity panel opened or closed.
   * @property {() => void} [onOpenActivity] Asks for the activity window.
   * @property {readonly { id: string, type: string, status: string, progress?: { completed: number, total: number }, error?: string }[]} [jobs] The story's jobs.
   * @property {boolean} [jobsStale] The jobs feed is reconnecting.
   * @property {{ kind: 'loading' } | { kind: 'missing' } | { kind: 'failed', message: string } | { kind: 'unsupported' } | { kind: 'loaded' }} [activity] The committed-changes read. Absent, no activity panel is drawn, its jobs included: Khaos Engine serves no activity. `unsupported`: this khaosd cannot read the history a page at a time, with or without a query (#46).
   * @property {readonly any[]} [events] The committed changes, as EventLog takes them.
   * @property {import('./lib/activity.js').ActivityFeed} [activityFeed] Pages the committed changes (#40): `events` are the loaded rows, counts come from the feed's totals. Absent: `events` is the whole log, as before.
   * @property {string} [activityQuery] The khaosd search the loaded changes answer, or ''.
   * @property {(query: string) => void} [onActivityQuery] Reports the search typed. Set, the panel draws a search field.
   * @property {() => void} [onActivityLoadOlder] With `activityFeed`: asks for the next older page, or retries a failed one.
   * @property {() => void} [onActivityRefresh] With `activityFeed`: retries a failed read of newer changes.
   */

  /** @type {Props} */
  let {
    atlas = null,
    portraitUrls = {},
    error = '',
    refreshing = false,
    onRetry = undefined,
    active = true,
    lens: lensValue = 'all',
    initialLayout = 'location-clusters',
    onLensChange = undefined,
    cameraKey = 0,
    selectedRecordId = '',
    onSelectRecord = undefined,
    onReveal = undefined,
    onBuildAppearance = undefined,
    onDesignPlace = undefined,
    onready = undefined,
    diagnostics = false,
    activityOpen = false,
    onActivityChange = undefined,
    onOpenActivity = undefined,
    jobs = [],
    jobsStale = false,
    activity = undefined,
    events = [],
    activityFeed = undefined,
    activityQuery = '',
    onActivityQuery = undefined,
    onActivityLoadOlder = undefined,
    onActivityRefresh = undefined,
  } = $props()

  const LAYOUT_VARIANT = {
    'location-clusters': 'D',
    'entity-regions': 'E',
    constellation: 'A',
    'scene-spine': 'B',
    neighborhood: 'C',
  }
  // svelte-ignore state_referenced_locally
  let variant = $state(LAYOUT_VARIANT[initialLayout] ?? 'D')
  const kind = $derived(lensValue)
  let selectedId = $derived(selectedRecordId)
  let graphAnchor = $derived(selectedRecordId)
  let hoveredId = $state('')
  let selectedEdgeKey = $state('')
  const variants = [
    { value: 'D', label: 'Location clusters' },
    { value: 'E', label: 'Entity regions' },
    { value: 'A', label: 'Constellation' },
    { value: 'B', label: 'Scene spine' },
    { value: 'C', label: 'Neighborhood' },
  ]
  /** @type {AtlasLens[]} */
  const lensKeys = ['all', 'character', 'location', 'scene']
  // An atlas with no nodes is empty (A5): a length read on one list. It is checked before any
  // layout, because an empty atlas must never reach createLayouts.
  const hasNodes = $derived(!!atlas && atlas.lenses.all.nodes.length > 0)
  const layouts = $derived(hasNodes && atlas ? createLayouts(atlas) : null)
  const nodes = $derived(layouts?.nodes ?? [])
  const selected = $derived(nodes.find((n) => n.id === selectedId))
  const hovered = $derived(nodes.find((n) => n.id === hoveredId))
  const related = $derived(layouts?.neighbors(selectedId) ?? new Set())
  const graph = $derived(
    layouts
      ? layouts.withSequence(kind === 'all' ? layouts.layout(variant, graphAnchor) : kind === 'scene' ? layouts.sequenceLayout() : layouts.contributionLayout(kind))
      : null,
  )
  const selectedEdge = $derived(graph?.edges.find((edge) => edgeKey(edge) === selectedEdgeKey) ?? null)
  const edgeSource = $derived(nodes.find((n) => n.id === selectedEdge?.source))
  const edgeTarget = $derived(nodes.find((n) => n.id === selectedEdge?.target))

  // khaos-engine #196: a "Shared scenes" edge's evidence says "{n} shared scenes" but counts only
  // the scenes where both characters speak, so it is not shown. This goes when #196 ships.
  /** @param {AtlasEdge} edge */
  const sharesEvidence = (edge) => edge.kind !== 'Shared scenes'

  /** @param {{ kind: string }} node @returns {AtlasReveal['destination']} */
  const destinationOf = (node) => (node.kind === 'character' ? 'characters' : node.kind === 'location' ? 'places' : 'scenes')

  /** @param {string} id */
  function select(id) {
    selectedId = id
    graphAnchor = id
    selectedEdgeKey = ''
    const node = nodes.find((n) => n.id === id)
    if (node) onSelectRecord?.({ destination: destinationOf(node), select: id })
  }
  /** @param {AtlasLens} value */
  function lens(value) {
    onLensChange?.(value)
    selectedEdgeKey = ''
  }
  function clear() {
    selectedId = ''
    selectedEdgeKey = ''
  }
  /** @param {KeyboardEvent} event */
  function key(event) {
    if (!active) return
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (event.key === 'Escape') {
      clear()
      onActivityChange?.(false)
    }
    if (event.target instanceof HTMLElement && event.target.closest('input,textarea,button,summary,[role=radiogroup]')) return
    const index = ['1', '2', '3', '4'].indexOf(event.key)
    if (index >= 0) lens(lensKeys[index])
  }
  const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
</script>

<svelte:window onkeydown={key} />
<div class="ui-story-atlas" aria-label="Story Atlas" data-ui-id="story.atlas">
  <main class="ui-story-atlas__canvas">
    {#if error}<div class="ui-story-atlas__feedback" role="alert">
        {error}
        <Button onclick={() => onRetry?.()}>Try again</Button>
      </div>{/if}
    {#if hasNodes}
      <StoryAtlasCanvas
        {active}
        {onready}
        portraits={portraitUrls}
        {graph}
        {selectedId}
        {related}
        {variant}
        {kind}
        {cameraKey}
        {selectedEdge}
        {diagnostics}
        onSelectEdge={(edge) => {
          selectedEdgeKey = edgeKey(edge)
          selectedId = ''
        }}
        onSelect={select}
        onHover={(id) => (hoveredId = id)} />
    {:else if refreshing}<div class="ui-story-atlas__empty">
        <EmptyState title="Reading your story…" icon="circle-notch" />
      </div>
    {:else if !error}<div class="ui-story-atlas__empty">
        <EmptyState title="Nothing to map yet" description="The atlas fills in once the script is extracted." icon="graph" />
      </div>{/if}
    {#if hovered && hovered.id !== selectedId}<div class="ui-story-atlas__hover" role="status">
        <b>{displayLabel(hovered)}</b>{#if showsState(hovered)}<span>{stateLabel[hovered.state]}</span>{/if}
      </div>{/if}
  </main>
  {#if selected || selectedEdge}
    <aside class="ui-story-atlas__inspector" aria-label="Atlas selection" data-ui-id="story.atlas.inspector">
      {#key selectedId || `${selectedEdge?.source}:${selectedEdge?.target}`}
        <div in:fly={{ x: 18, duration: reducedMotion() ? 0 : 320 }}>
          {#if selected}
            <Button onclick={clear}>Close details</Button>
            {#if portraitUrls[selected.id]}<div class="ui-story-atlas__portrait"><Portrait src={portraitUrls[selected.id]} name={selected.label} identity={selected.id} aspect="1 / 1" /></div>{/if}
            <SectionHeader eyebrow={selected.kind === 'scene' ? `Scene ${selected.number}` : selected.kind} title={displayLabel(selected)} />
            {#if showsState(selected)}<StatusPill tone={tones[selected.state]} text={stateLabel[selected.state]} />{/if}
            {#each selected.reasons as reason, index (index)}<p>{reason}</p>{/each}
            <!-- Engine measures no word or line count for a scene (A1), so a scene has no cards. -->
            {#if selected.kind !== 'scene'}<div class="ui-story-atlas__metrics" data-ui-id="story.atlas.metrics">
                <MetricCard value={String(selected.raw.scene_count)} label={selected.kind === 'character' ? 'Speaking scenes' : 'Scenes'} />{#if selected.kind === 'character'}<MetricCard value={String(selected.raw.dialogue_lines)} label="Dialogue lines" />{/if}
              </div>{/if}
            <!-- Engine sets a scene's label and slugline both to its heading (m1): shown once. -->
            {#if selected.kind === 'scene' && selected.raw.slugline !== selected.label}<p>{selected.raw.slugline}</p>{/if}
            <div class="ui-story-atlas__actions" data-ui-id="story.atlas.actions">
              {#if selected.kind === 'location' && onDesignPlace}<Button icon="paint-brush" onclick={() => onDesignPlace(selected.id)}>Design place…</Button>{/if}
              {#if selected.kind === 'character' && onBuildAppearance}<Button icon="user-focus" onclick={() => onBuildAppearance(selected.id)}>Build appearance…</Button>{/if}
              <Button variant="primary" onclick={() => onReveal?.({ destination: destinationOf(selected), select: selected.id })}>Open {selected.kind}</Button>
              <Button
                onclick={() => {
                  lens('all')
                  variant = 'C'
                  graphAnchor = selected.id
                }}>Explore connections</Button>
            </div>
            <SectionHeader eyebrow="Connected" />
            <div class="ui-story-atlas__connections">
              {#each atlas?.neighborhoods[selected.id]?.nodes ?? [] as node (node.id)}{#if node.id !== selected.id}<Button
                    icon={portraitUrls[node.id] ? undefined : icons[node.kind]}
                    onclick={() => {
                      lens('all')
                      select(node.id)
                    }}>{#if portraitUrls[node.id]}<span class="ui-story-atlas__connection-portrait"><Portrait src={portraitUrls[node.id]} name={node.label} identity={node.id} aspect="1 / 1" /></span>{/if}{node.kind === 'scene' ? `${node.number}.${node.label ? ` ${node.label}` : ''}` : node.label}</Button>{/if}{/each}
            </div>
          {:else if selectedEdge && edgeSource && edgeTarget}
            <StoryAtlasRelationship
              source={{ id: edgeSource.id, label: displayLabel(edgeSource), kind: edgeSource.kind }}
              target={{ id: edgeTarget.id, label: displayLabel(edgeTarget), kind: edgeTarget.kind }}
              label={selectedEdge.kind}
              evidence={sharesEvidence(selectedEdge) ? selectedEdge.evidence : undefined}
              onSelectEndpoint={select}
              onClear={clear} />
          {/if}
        </div>
      {/key}
    </aside>
  {/if}
  {#if activityOpen && activity}
    <aside class="ui-story-atlas__activity" aria-label="Story activity">
      <SectionHeader title="Activity" />
      <Button onclick={() => onOpenActivity?.()}>Open activity window</Button>
      <Button onclick={() => onActivityChange?.(false)}>Close activity</Button>
      <SectionHeader eyebrow="Jobs" />
      {#if jobsStale}<p role="status">Job feedback disconnected. Reconnecting…</p>{/if}
      {#each jobs as job (job.id)}<p>
          {job.type} · {job.status}{#if job.progress}
            · {job.progress.completed}/{job.progress.total}{/if}{#if job.error}
            · {job.error}{/if}
        </p>{/each}
      <SectionHeader eyebrow="Committed changes" />
      {#if activity.kind === 'failed'}<p role="alert">{activity.message}</p>
      {:else if activity.kind === 'missing'}<EmptyState title="No committed activity yet" />
      {:else if activity.kind === 'loading'}<p role="status">Reading activity…</p>
      {:else if activity.kind === 'unsupported'}<EmptyState title="This khaosd cannot read the story’s history" description="It cannot read the history a page at a time. Update khaosd to see the story’s activity." />
      {:else if activityFeed}
        {#if onActivityQuery}<FilterField label="Search changes" placeholder="Search kinds, actors, decisions, documents…" value={activityQuery} oninput={onActivityQuery} />{/if}
        {#if events.length > 0}<EventLog {events} viewportHeight={240} label="Story changes" />{/if}
        <ActivityFeedStatus
          feed={activityFeed}
          loaded={events.length}
          query={activityQuery}
          onLoadOlder={onActivityLoadOlder}
          onRefresh={onActivityRefresh} />
      {:else}<EventLog {events} viewportHeight={240} label="Story changes" />{/if}
    </aside>
  {/if}
  <div class="ui-story-atlas__arrangement">
    <Menu
      label="Atlas arrangement"
      value={variant}
      items={variants}
      onselect={(/** @type {string} */ value) => {
        variant = value
        lens('all')
        selectedEdgeKey = ''
      }} />
  </div>
</div>

<style>
  .ui-story-atlas {
    /* The inspector's content width, read by the inspector and by the banner that stops short of it. */
    --ui-story-atlas-inspector-inline-size: 290px;
    height: 100dvh;
    position: relative;
    isolation: isolate;
    container-type: inline-size;
    overflow: hidden;
    background: var(--surface-base);
    color: var(--text-primary);
    font: var(--body-md-size) / var(--body-md-line) var(--font-sans);
  }
  .ui-story-atlas__canvas {
    position: absolute;
    inset: 0;
    min-width: 0;
  }
  .ui-story-atlas__inspector {
    position: absolute;
    z-index: 6;
    top: calc(var(--ui-shell-toolbar-height, 0px) + var(--spacing-md));
    right: var(--spacing-md);
    width: var(--ui-story-atlas-inspector-inline-size);
    max-height: calc(100% - 180px);
    overflow: auto;
    padding: var(--spacing-md);
    background: var(--surface-raised);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
  }
  .ui-story-atlas__hover {
    position: absolute;
    z-index: 6;
    left: 50%;
    bottom: 80px;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: var(--spacing-sm);
    padding: var(--spacing-sm);
    background: var(--surface-raised);
    border: 1px solid var(--border-default);
    border-radius: var(--radius-sm);
    pointer-events: none;
    max-width: 70%;
  }
  .ui-story-atlas__hover span {
    color: var(--text-secondary);
  }
  .ui-story-atlas__portrait {
    width: min(160px, 100%);
    margin: 0 auto var(--spacing-md);
  }
  .ui-story-atlas__connection-portrait {
    display: inline-block;
    width: 24px;
    flex: none;
    border-radius: var(--radius-full);
    overflow: hidden;
  }
  .ui-story-atlas__actions,
  .ui-story-atlas__metrics {
    display: flex;
    gap: var(--spacing-xs);
    flex-wrap: wrap;
    margin-block: var(--spacing-md);
  }
  .ui-story-atlas__connections {
    display: grid;
    gap: var(--spacing-xs);
  }
  .ui-story-atlas__arrangement {
    position: absolute;
    bottom: var(--spacing-md);
    left: 50%;
    transform: translateX(-50%);
    z-index: 7;
    background: var(--surface-raised);
    padding: var(--spacing-xs);
    border-radius: var(--radius-sm);
    max-width: calc(100% - 260px);
  }
  .ui-story-atlas__feedback {
    position: absolute;
    /* On the inspector's top line below Shell's toolbar (#118, D-14). Its box, padding included,
       stops --spacing-md short of the inspector's box: the inspector's width, its padding and its
       1px border, and its --spacing-md from the right edge. 65ch measures the text line, so that
       term adds the banner's own inline padding. */
    top: calc(var(--ui-shell-toolbar-height, 0px) + var(--spacing-md));
    left: var(--spacing-md);
    z-index: 9;
    background: var(--surface-raised);
    padding: var(--spacing-sm);
    box-sizing: border-box;
    max-width: min(calc(65ch + 2 * var(--spacing-sm)), calc(100% - var(--ui-story-atlas-inspector-inline-size) - 2 * var(--spacing-md) - 2px - 3 * var(--spacing-md)));
  }
  .ui-story-atlas__empty {
    position: absolute;
    inset: 20%;
    display: grid;
    place-items: center;
  }
  .ui-story-atlas__activity {
    max-height: calc(100% - 180px);
    overflow: auto;
    position: absolute;
    left: var(--spacing-md);
    bottom: 80px;
    width: min(760px, calc(100% - 32px));
    z-index: 8;
    background: var(--surface-raised);
    border: 1px solid var(--border-default);
    padding: var(--spacing-md);
    border-radius: var(--radius-sm);
  }
  /* Phone width: the picker leaves the bottom row to the zoom tools, and the inspector
     becomes a sheet along the bottom with its own Close details. The picker sits below
     Shell's toolbar, which draws over the full-bleed atlas (#118), and the error banner sits
     below the picker, on its left edge, so the picker stays reachable (D-14). */
  @container (max-width: 599px) {
    /* The picker's block size, read by the picker and the banner. A container query never
       matches its own container, so it is set on the root's children that hold them. */
    .ui-story-atlas__canvas,
    .ui-story-atlas__arrangement {
      --ui-story-atlas-bar-block-size: 48px;
    }
    .ui-story-atlas__arrangement {
      box-sizing: border-box;
      block-size: var(--ui-story-atlas-bar-block-size);
      top: calc(var(--ui-shell-toolbar-height, 0px) + var(--spacing-sm));
      bottom: auto;
      left: var(--spacing-sm);
      transform: none;
      max-width: calc(100% - 2 * var(--spacing-sm));
    }
    .ui-story-atlas__feedback {
      top: calc(var(--ui-shell-toolbar-height, 0px) + var(--spacing-sm) + var(--ui-story-atlas-bar-block-size) + var(--spacing-sm));
      left: var(--spacing-sm);
      max-width: calc(100% - 2 * var(--spacing-sm));
    }
    .ui-story-atlas__inspector {
      z-index: 8;
      top: auto;
      left: var(--spacing-sm);
      right: var(--spacing-sm);
      bottom: var(--spacing-sm);
      width: auto;
      max-height: 60%;
    }
    .ui-story-atlas__activity {
      left: var(--spacing-sm);
      width: calc(100% - 2 * var(--spacing-sm));
    }
  }
</style>
