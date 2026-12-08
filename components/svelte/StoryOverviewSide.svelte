<script>
  // The Overview's inspector pane: the turning point or coverage character selected in
  // StoryOverview. A turn reveals its scene through the host; a character shows coverage's own
  // view of them, as sent.
  import Button from './Button.svelte'
  import EmptyState from './EmptyState.svelte'
  import InspectorSection from './InspectorSection.svelte'
  import PropertyRow from './PropertyRow.svelte'
  import StatusPill from './StatusPill.svelte'
  import { coverageReads, journeyName, journeysRead, namedPoints, pairName, relationshipsRead, shapeReads } from './lib/story-overview.js'
  import { namesById } from './lib/analysis-labels.js'

  /**
   * @typedef {Object} Props
   * @property {import('./lib/story-overview.js').SectionRead<import('./lib/story-overview.js').StoryStructure>} [structure] As StoryOverview takes it.
   * @property {import('./lib/story-overview.js').SectionRead<Record<string, any>>} [coverage] As StoryOverview takes it.
   * @property {import('./lib/story-overview.js').SectionRead<readonly Record<string, any>[]>} [journeys] As StoryOverview takes it.
   * @property {import('./lib/story-overview.js').SectionRead<readonly Record<string, any>[]>} [relationships] As StoryOverview takes it.
   * @property {readonly { id: string, name: string | null }[] | null} [characterList] As StoryOverview takes it: the `/analysis` body's `characters`, which names a pair's ends. A host must pass it for a relationship to show: without it (`undefined` or `null`), a selected relationship shows nothing here.
   * @property {boolean} [advanced] Advanced mode: a relationship's confidence.
   * @property {import('./lib/story-overview.js').OverviewSelection | null} [selected] The selected turn, character, journey or relationship, including skipped pairs.
   * @property {(sceneId: string) => void} [onRevealScene] Asked with any selected evidence scene's id.
   * @property {boolean} [showSkippedPairs] A selected skipped pair shows its reason and weights. Off: nothing is shown for it, as in 0.178.5.
   * @property {boolean} [showEvidenceScenes] Every evidence scene: each journey turning point's and relationship's, and the journey's and relationship's own Evidence scenes. Off: a journey turning point reveals its first scene only.
   */

  /** @type {Props} */
  let { structure = { kind: 'loading' }, coverage = { kind: 'loading' }, journeys = { kind: 'loading' }, relationships = { kind: 'loading' }, characterList = null, advanced = false, selected = null, onRevealScene = undefined, showSkippedPairs = false, showEvidenceScenes = false } = $props()

  const turn = $derived(
    selected?.kind === 'turn' && structure.kind === 'loaded' && shapeReads(structure.data) ? namedPoints(structure.data)?.[selected.index] : undefined,
  )
  const character = $derived(
    selected?.kind === 'character' && coverage.kind === 'loaded' && coverageReads(coverage.data) ? coverage.data.characters?.[selected.index] : undefined,
  )
  // A journey Engine has not made yet (`analysis` null) has nothing to show.
  const journey = $derived(
    selected?.kind === 'journey' && journeys.kind === 'loaded' && journeysRead(journeys.data) && journeys.data[selected.index]?.analysis ? journeys.data[selected.index] : undefined,
  )
  const unnamed = $derived(selected?.kind === 'relationship' && characterList == null)
  const pair = $derived(
    selected?.kind === 'relationship' && !unnamed && relationships.kind === 'loaded' && relationshipsRead(relationships.data) ? relationships.data[selected.index] : undefined,
  )
  const nameOf = $derived(namesById(characterList ?? []))
</script>

{#snippet evidence(/** @type {readonly string[] | undefined} */ ids)}
  {#if ids?.length}
    <div class="ui-story-side__evidence">
      {#each ids as sceneId, i (`${sceneId}:${i}`)}
        <Button variant="secondary" icon="film-slate" onclick={() => onRevealScene?.(sceneId)}>Show in Scenes{ids.length > 1 ? ` · ${i + 1}` : ''}</Button>
      {/each}
    </div>
  {/if}
{/snippet}

{#if turn}
  <InspectorSection title={turn.name} uiId="story.overview.side.turn">
    <p class="ui-story-side__text">{turn.turn}</p>
    <Button variant="secondary" icon="film-slate" onclick={() => onRevealScene?.(turn.sceneId)}>Show in Scenes</Button>
  </InspectorSection>
{:else if character}
  <InspectorSection title={character.name} uiId="story.overview.side.character">
    <PropertyRow label="Importance" value={character.importance?.value} />
    <PropertyRow label="Arc" value={character.arcSummary?.source === 'none' ? 'No answer' : character.arcSummary?.value} />
  </InspectorSection>
  {#each [['Strengths', character.strengths?.value ?? []], ['Concerns', character.concerns?.value ?? []]] as [title, items] (title)}
    {#if items.length}
      <InspectorSection {title} count={items.length}>
        <ul class="ui-story-side__list">{#each items as item, i (i)}<li>{item}</li>{/each}</ul>
      </InspectorSection>
    {/if}
  {/each}
{:else if journey}
  {@const j = journey.analysis}
  <InspectorSection title={journeyName(journey)} uiId="story.overview.side.journey">
    <PropertyRow label="Starts" value={j.beginning_state} />
    <PropertyRow label="Changes" value={j.emotional_progression} />
    <PropertyRow label="Ends" value={j.final_state} />
  </InspectorSection>
  {#if j.turning_points.length}
    <InspectorSection title="Turning points" count={j.turning_points.length}>
      {#each j.turning_points as t, i (i)}
        <p class="ui-story-side__text">{t.description}</p>
        {#if showEvidenceScenes}{@render evidence(t.evidence_scene_ids)}
        {:else if t.evidence_scene_ids?.[0]}<Button variant="secondary" icon="film-slate" onclick={() => onRevealScene?.(t.evidence_scene_ids[0])}>Show in Scenes</Button>{/if}
      {/each}
    </InspectorSection>
  {/if}
  {#if j.relationship_evolution.length}
    <InspectorSection title="Relationships" count={j.relationship_evolution.length}>
      {#each j.relationship_evolution as r, i (i)}
        {#if showEvidenceScenes}
          <p class="ui-story-side__text">{r.counterpart}</p>
          <p class="ui-story-side__text">{r.trajectory}</p>
          {@render evidence(r.evidence_scene_ids)}
        {:else}
          <PropertyRow label={r.counterpart} value={r.trajectory} />
        {/if}
      {/each}
    </InspectorSection>
  {/if}
  <!-- KSPD go/kspdprotocol/v0.136.1 analysis/character-journey.schema.json:83: the journey's own evidence. -->
  {#if showEvidenceScenes && j.evidence_scene_ids?.length}
    <InspectorSection title="Evidence scenes" count={j.evidence_scene_ids.length}>
      {@render evidence(j.evidence_scene_ids)}
    </InspectorSection>
  {/if}
{:else if unnamed}
  <!-- A relationship with no list to name its ends by: nothing, and no prompt either (plan revision 5, A4 item 3). -->
{:else if showSkippedPairs && pair?.analysis.skip}
  <InspectorSection title={pairName(pair, nameOf)} uiId="story.overview.side.relationship">
    <StatusPill text="Skipped" tone="skipped" />
    <p class="ui-story-side__text">{pair.analysis.skip.reason}</p>
    <PropertyRow label="Co-appearance weight" value={pair.analysis.skip.weight} />
    <PropertyRow label="Minimum weight" value={pair.analysis.skip.min_weight} />
  </InspectorSection>
{:else if pair?.analysis.synthesis}
  {@const s = pair.analysis.synthesis}
  <InspectorSection title={pairName(pair, nameOf)} uiId="story.overview.side.relationship">
    <div class="ui-story-side__pills"><StatusPill text={s.relationship_type} />{#if advanced}<StatusPill text="AI · {s.confidence}" />{/if}</div>
    <p class="ui-story-side__text">{s.trajectory}</p>
    <PropertyRow label="Beginning" value={s.relationship_arc.beginning} />
    <PropertyRow label="Middle" value={s.relationship_arc.middle} />
    <PropertyRow label="End" value={s.relationship_arc.end} />
  </InspectorSection>
  {#if s.turning_points.length}
    <InspectorSection title="Turning points" count={s.turning_points.length}>
      {#each s.turning_points as t, i (i)}
        <p class="ui-story-side__text">{t.description}</p>
        <Button variant="secondary" icon="film-slate" onclick={() => onRevealScene?.(t.scene_id)}>Show in Scenes</Button>
      {/each}
    </InspectorSection>
  {/if}
  {#each [['Emotional dynamics', s.emotional_dynamics], ['Conflict patterns', s.conflict_patterns]] as [title, items] (title)}
    {#if items.length}
      <InspectorSection {title} count={items.length}>
        <ul class="ui-story-side__list">{#each items as item, i (i)}<li>{item}</li>{/each}</ul>
      </InspectorSection>
    {/if}
  {/each}
  {#if showEvidenceScenes && s.evidence_scene_ids?.length}
    <InspectorSection title="Evidence scenes" count={s.evidence_scene_ids.length}>
      {@render evidence(s.evidence_scene_ids)}
    </InspectorSection>
  {/if}
{:else}
  <EmptyState title="Select a turning point, a character, a journey or a relationship to see more here." icon="compass" />
{/if}

<style>
  .ui-story-side__evidence {
    display: flex;
    flex-wrap: wrap;
    gap: var(--spacing-xs);
    margin-bottom: var(--spacing-sm);
  }
  .ui-story-side__text {
    margin: 0 0 var(--spacing-sm);
    font-size: var(--body-md-size);
    line-height: 1.5;
  }
  .ui-story-side__pills {
    display: flex;
    gap: var(--spacing-xs);
    margin: 0 0 var(--spacing-xs);
  }
  .ui-story-side__list {
    margin: 0;
    padding-left: var(--spacing-md);
    font-size: var(--body-md-size);
    line-height: 1.5;
  }
</style>
