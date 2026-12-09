<script>
  // D119 (#154): the overlay tier's floating layer sits under document.body (D118 rule 2),
  // but its content renders here, in place, so it stays in the host's effect tree and the
  // host's `{#if}` owns its lifetime. Only the DOM moves: `toBody` appends the wrapper to
  // body, and its teardown removes it.
  /** @type {{children?: import('svelte').Snippet}} */
  let { children = undefined } = $props()

  // Focus set while the content mounted (an attachment, or a child's `$effect`) runs
  // before this move, and the move drops it; so it is given back once. The element then
  // receives a second focus and focusin.
  /** @param {HTMLElement} node */
  function toBody(node) {
    const focused = node.contains(document.activeElement) ? /** @type {HTMLElement} */ (document.activeElement) : null
    document.body.appendChild(node)
    if (focused && document.activeElement !== focused) focused.focus()
    return () => node.remove()
  }
</script>

<!-- The two text anchors stay in place, so they are this instance's start and end nodes,
     never the moved wrapper. A keyed `{#each}` move then moves only the anchors; without
     them it pulls the wrapper back into the host, and with one of them the move or the
     removal walk goes wrong. -->
{''}<div class="body-portal" {@attach toBody}>{@render children?.()}</div>{''}

<style>
  /* Paints nothing: the content's position: fixed and z-index resolve as if it were a
     direct child of body. */
  .body-portal {
    display: contents;
  }
</style>
