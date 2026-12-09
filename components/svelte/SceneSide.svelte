<script>
  // The Scenes inspector: the scene's identity, its reads, who speaks, the places it names, and the
  // objects it names with their mentions, all read from Khaos Engine's scene item. A selected line
  // shows here instead, through the host's line inspector passed as the `line` snippet; the
  // scene's reads are the host's, passed as the `reads` snippet. Moved from Khaos App (catalog app-coverage plan, T3).
  import BarChart from './BarChart.svelte'
  import InspectorSection from './InspectorSection.svelte'
  import PropertyRow from './PropertyRow.svelte'
  import TokenField from './TokenField.svelte'
  import { sceneAccount, sceneDialogueBars } from './lib/scenes.js'

  /** @typedef {import('./lib/scenes.js').SceneItem} SceneItem */

  /**
   * @typedef {Object} Props
   * @property {SceneItem | null} [scene] The selected scene: Khaos Engine's `GET /v0/stories/{id}/scenes/{sceneId}` item (Engine 0.11.1), as sent; null when none is selected. It names its own speakers, place, places and objects.
   * @property {import('svelte').Snippet | undefined} [line] The host's line inspector, rendered in place of everything else while a line is selected.
   * @property {import('svelte').Snippet | undefined} [reads] The host's scene reads, under Scene reads; the section is left out without it.
   */

  /** @type {Props} */
  let { scene = null, line = undefined, reads = undefined } = $props()

  const account = $derived(scene ? sceneAccount(scene) : null)
  const speakers = $derived(scene ? sceneDialogueBars(scene) : [])
</script>

{#if line}
  {@render line()}
{:else if scene && account}
  <InspectorSection title="Scene" uiId="story.inspector.scene">
    <PropertyRow label="Number" value={account.number} />
    {#if account.location}<PropertyRow label="Location" value={account.location} />{/if}
    {#if account.setting}<PropertyRow label="Setting" value={account.setting} />{/if}
    <!-- The scene's text lines, the item's `textLines`; the table's Lines are its spoken lines. Engine measures no word count, so there is no Words row. -->
    <PropertyRow label="Text lines" value={account.lines} />
  </InspectorSection>

  {#if reads}
    <InspectorSection title="Scene reads" uiId="story.inspector.reads">
      {#key scene.id}{@render reads()}{/key}
    </InspectorSection>
  {/if}

  <InspectorSection title="Who speaks" count={speakers.length} uiId="story.inspector.speakers">
    <BarChart data={speakers} caption="Lines each character speaks in this scene, as the engine counts them." emptyLabel="The engine measured no dialogue in this scene." />
  </InspectorSection>

  {#if account.named.length}
    <InspectorSection title="Also here" uiId="story.inspector.present">
      <PropertyRow label="Named here"><TokenField tokens={account.named.map((c) => c.name)} label="Named here" readonly /></PropertyRow>
    </InspectorSection>
  {/if}

  <!-- Each object the scene names, in Engine's order, with its mentions; no count when Engine sends none (#124, D-2). -->
  {#if account.objects.length}
    <InspectorSection title="Objects" count={account.objects.length} uiId="story.inspector.objects">
      {#each account.objects as o (o.id)}
        <PropertyRow label={o.name} value={o.mentions === null ? '' : o.mentions === 1 ? '1 mention' : `${o.mentions} mentions`} />
      {/each}
    </InspectorSection>
  {/if}
{/if}
