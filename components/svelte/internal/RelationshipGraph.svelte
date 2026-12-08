<script>
  // The story's characters as one picture (operator, 2026-11-14: "Graph in the card"; K,
  // 2026-12-08: "All 27 characters"): every character sits on one ring in Engine's order, all one
  // size, and each read pair is a line between its two, thicker the more evidence scenes it has,
  // on a fixed scale. Choosing a line chooses that pair, as a row in the list does. Names are HTML,
  // as in RubricRadar, so they stay at reading size.
  //
  // A name is one line, cut with an ellipsis (K: "One line, ellipsis"), with the full name as its
  // hover text. Focusing, hovering or choosing a line shows both of its names whole (K: "Focused
  // line only"; "Hover = focus (Recommended)"). No dot is a tab stop. A line carries no SVG
  // `<title>` (D52; K: "Fix in A4 (Recommended)"): its `aria-label` names it.

  /**
   * @typedef {Object} Props
   * @property {{ nodes: readonly import('../lib/story-overview.js').GraphNode[], edges: readonly import('../lib/story-overview.js').GraphEdge[] }} graph From `relationshipGraph`.
   * @property {number} [selected] The chosen pair's index in the relationships list, or -1.
   * @property {(index: number) => void} [onselect] Reports a pair chosen.
   */

  /** @type {Props} */
  let { graph, selected = -1, onselect = undefined } = $props()

  /**
   * A line's width is its own evidence scene count on a fixed scale, never against the widest
   * line: every line with CAP scenes or more is drawn at full width (plan revision 5, A4 item 7).
   */
  const CAP = 12
  const width = (/** @type {number} */ scenes) => 0.4 + (1.2 * Math.min(scenes, CAP)) / CAP
  const NODE_RADIUS = 1.2
  /**
   * How far past the ring's box a name may reach on either side, in percent of the box: a name up
   * to 28% wide that starts at 84% ends at 112%. The figure is that much wider than the box, so no
   * name leaves it (product definition, C1).
   */
  const GUTTER = 12
  const SPAN = 100 + 2 * GUTTER
  /** Where a name's slot starts its text, in percent of the slot, which spans the whole figure. @param {import('../lib/story-overview.js').GraphNode} n */
  const lead = (n) => `${((n.side === 'end' ? 100 + GUTTER - n.labelX : n.labelX + GUTTER) / SPAN) * 100}%`

  let focused = $state(-1)
  let hovered = $state(-1)
  const chosen = $derived(graph.edges.find((e) => e.index === selected))
  /** The characters at the ends of the chosen, focused and hovered lines. */
  const marked = $derived(new Set([selected, focused, hovered].flatMap((i) => graph.edges.filter((e) => e.index === i)).flatMap((e) => [e.from.id, e.to.id])))
  /** @param {KeyboardEvent} event @param {number} index */
  function key(event, index) {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onselect?.(index)
  }
</script>

<div class="ui-relationship-graph">
  <div class="ui-relationship-graph__box">
    <svg class="ui-relationship-graph__chart" viewBox="0 0 100 100" role="group" aria-label="Relationship graph">
      {#each graph.edges as e (e.index)}
        <g
          class="ui-relationship-graph__edge"
          class:ui-relationship-graph__edge--chosen={e.index === selected}
          class:ui-relationship-graph__edge--faded={!!chosen && e.index !== selected}
          role="button"
          tabindex="0"
          aria-label="{e.name}: {e.type}"
          aria-pressed={e.index === selected}
          onclick={() => onselect?.(e.index)}
          onkeydown={(event) => key(event, e.index)}
          onfocus={() => (focused = e.index)}
          onblur={() => focused === e.index && (focused = -1)}
          onmouseenter={() => (hovered = e.index)}
          onmouseleave={() => hovered === e.index && (hovered = -1)}
        >
          <line class="ui-relationship-graph__hit" x1={e.from.x} y1={e.from.y} x2={e.to.x} y2={e.to.y} />
          <line class="ui-relationship-graph__line" x1={e.from.x} y1={e.from.y} x2={e.to.x} y2={e.to.y} stroke-width={width(e.scenes)} />
        </g>
      {/each}
      {#each graph.nodes as n (n.id)}
        <circle class="ui-relationship-graph__node" class:ui-relationship-graph__node--chosen={marked.has(n.id)} cx={n.x} cy={n.y} r={NODE_RADIUS} />
      {/each}
    </svg>
    {#each graph.nodes as n (n.id)}
      <span class="ui-relationship-graph__slot ui-relationship-graph__slot--{n.side}" style:top="{n.labelY}%" style:--lead={lead(n)}>
        <span
          class="ui-relationship-graph__name"
          class:ui-relationship-graph__name--chosen={marked.has(n.id)}
          class:ui-relationship-graph__name--faded={!!chosen && !marked.has(n.id)}
          title={n.name}>{n.name}</span>
      </span>
    {/each}
  </div>
</div>

<style>
  .ui-relationship-graph {
    width: 100%;
  }
  /* The ring's square box, narrower than the figure by a gutter each side that a name may run into. */
  .ui-relationship-graph__box {
    position: relative;
    width: calc(100% * 100 / 124);
    margin-inline: auto;
    aspect-ratio: 1;
  }
  .ui-relationship-graph__chart {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .ui-relationship-graph__edge {
    cursor: pointer;
    outline: none;
  }
  .ui-relationship-graph__hit {
    stroke: transparent;
    stroke-width: 3;
  }
  .ui-relationship-graph__line {
    stroke: var(--text-secondary);
    stroke-linecap: round;
    opacity: 0.7;
  }
  .ui-relationship-graph__edge:hover .ui-relationship-graph__line,
  .ui-relationship-graph__edge:focus-visible .ui-relationship-graph__line {
    stroke: var(--text-primary);
    opacity: 1;
  }
  /* The focus ring: the line's hit band drawn in the focus colour around it. */
  .ui-relationship-graph__edge:focus-visible .ui-relationship-graph__hit {
    stroke: var(--border-focus);
  }
  .ui-relationship-graph__edge--chosen .ui-relationship-graph__line {
    stroke: var(--action-primary);
    opacity: 1;
  }
  .ui-relationship-graph__edge--faded .ui-relationship-graph__line {
    opacity: 0.25;
  }
  .ui-relationship-graph__node {
    fill: var(--text-secondary);
  }
  .ui-relationship-graph__node--chosen {
    fill: var(--text-primary);
  }
  /* A name's slot spans the whole figure at its height, with room before the name that gives way
     when a whole name needs it, so a name shown whole moves inward rather than out of the figure. */
  .ui-relationship-graph__slot {
    position: absolute;
    left: -12%;
    right: -12%;
    display: flex;
    transform: translateY(-50%);
    pointer-events: none;
  }
  .ui-relationship-graph__slot::before {
    content: '';
    flex: 0 1 var(--lead);
    min-width: 0;
  }
  .ui-relationship-graph__slot--end {
    flex-direction: row-reverse;
  }
  /* A name reads away from the centre on one line, at most 28% of the ring's box, cut with an
     ellipsis. Its hover text is the whole name. */
  .ui-relationship-graph__name {
    flex: none;
    max-width: calc(28% * 100 / 124);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--caption-size);
    line-height: 1.25;
    color: var(--text-secondary);
    pointer-events: auto;
  }
  .ui-relationship-graph__slot--end .ui-relationship-graph__name {
    text-align: right;
  }
  /* A focused, hovered or chosen line's names, whole and over the lines they may cross. */
  .ui-relationship-graph__name--chosen {
    max-width: none;
    overflow: visible;
    text-overflow: clip;
    background: var(--surface-raised);
    color: var(--text-primary);
    font-weight: var(--label-md-weight);
    pointer-events: none;
  }
  .ui-relationship-graph__name--faded {
    opacity: 0.5;
  }
</style>
