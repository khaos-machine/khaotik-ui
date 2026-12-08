<script>
  // The story's characters as one picture (operator, 2026-11-14: "Graph in the card"; K,
  // 2026-12-08: "All 27 characters"): every character sits on one ring in Engine's order, all one
  // size, and each read pair is a line between its two, thicker the more evidence scenes it has,
  // on a fixed scale. Choosing a line chooses that pair, as a row in the list does. Names are HTML,
  // as in RubricRadar, so they stay at reading size.
  //
  // Each name sits on its own dot's ray and turns along it (K on Q8: "Radial labels
  // (Recommended)"). A name is one line, cut with an ellipsis at the room its ray leaves in the box
  // (K: "One line, ellipsis"), with the full name as its hover text. Focusing, hovering or choosing
  // a line gives both of its names the gutter's room as well (K: "Focused line only"; "Hover =
  // focus (Recommended)"); a name longer than that stays cut, its full name still on hover (K on
  // Q8). No dot is a tab stop. A line carries no SVG `<title>` (D52; K: "Fix in A4
  // (Recommended)"): its `aria-label` names it.

  import { labelRoom, labelTurn } from '../lib/story-overview.js'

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
  /** The figure's gutter on every side, in percent of the ring's box: a chosen name may run into it. */
  const CHOSEN_ROOM = 6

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
      <span
        class="ui-relationship-graph__name ui-relationship-graph__name--{n.side}"
        class:ui-relationship-graph__name--chosen={marked.has(n.id)}
        class:ui-relationship-graph__name--faded={!!chosen && !marked.has(n.id)}
        style:left={n.side === 'start' ? `${n.labelX}%` : undefined}
        style:right={n.side === 'end' ? `${100 - n.labelX}%` : undefined}
        style:top="{n.labelY}%"
        style:transform="translateY(-50%) rotate({labelTurn(n)}deg)"
        style:max-width="{labelRoom(n) + (marked.has(n.id) ? CHOSEN_ROOM : 0)}%"
        title={n.name}><span class="ui-relationship-graph__text">{n.name}</span></span>
    {/each}
  </div>
</div>

<style>
  /* A square figure; the ring's box sits inside it with a gutter of 6% of the box on every side. */
  .ui-relationship-graph {
    position: relative;
    width: 100%;
    aspect-ratio: 1;
  }
  .ui-relationship-graph__box {
    position: absolute;
    inset: calc(100% * 6 / 112);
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
    stroke-width: 2;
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
  /* A name reads outward from its dot on one line, turned along its ray, cut with an ellipsis at
     its inline max-width. Its hover text is the whole name. */
  .ui-relationship-graph__name {
    position: absolute;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: var(--caption-size);
    line-height: 1.25;
    color: var(--text-secondary);
    pointer-events: auto;
  }
  .ui-relationship-graph__name--start {
    transform-origin: left center;
  }
  /* An end-side name ends at its dot and is cut at its outer end, the left: right to left, with its
     text isolated left to right so "DR." keeps its full stop. */
  .ui-relationship-graph__name--end {
    transform-origin: right center;
    direction: rtl;
  }
  .ui-relationship-graph__text {
    direction: ltr;
    unicode-bidi: isolate;
  }
  /* A focused, hovered or chosen line's names, over the lines they may cross. */
  .ui-relationship-graph__name--chosen {
    background: var(--surface-raised);
    color: var(--text-primary);
    font-weight: var(--label-md-weight);
    pointer-events: none;
  }
  .ui-relationship-graph__name--faded {
    opacity: 0.5;
  }
</style>
