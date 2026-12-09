<script>
  // BodyPortal as the only, first or last node of an `{#if}` branch, or as the only node
  // of each item in a keyed `{#each}`, with in-place host siblings on both sides (#154).
  // Used by BodyPortal.test.js.
  import BodyPortal from '@khaos-machine/khaotik-ui/components/svelte/internal/BodyPortal.svelte'

  /** @type {{shape: 'only' | 'first' | 'last' | 'each', onpick?: () => void}} */
  let { shape, onpick = undefined } = $props()
  let show = $state(true)
  let items = $state([1, 2, 3])

  export function hide() {
    show = false
  }

  /** @param {number[]} next */
  export function reorder(next) {
    items = next
  }
</script>

<div data-host><span data-sibling="left">left</span>
  {#if shape === 'only' && show}<BodyPortal><button type="button" data-item="m" onclick={() => onpick?.()}>m</button></BodyPortal>{/if}
  {#if shape === 'first' && show}<BodyPortal><b data-item="m">m</b></BodyPortal><span data-stay>s</span>{/if}
  {#if shape === 'last' && show}<span data-stay>s</span><BodyPortal><b data-item="m">m</b></BodyPortal>{/if}
  {#if shape === 'each'}{#each items as n (n)}<BodyPortal><b data-item={n}>{n}</b></BodyPortal>{/each}{/if}
<span data-sibling="right">right</span></div>
