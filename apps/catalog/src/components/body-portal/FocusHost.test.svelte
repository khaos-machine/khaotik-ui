<script>
  // Focus set while BodyPortal's content mounts (#154, F1). `attach` focuses the input
  // from a content attachment; `effect` from a child component's `$effect`; `control`
  // is the attachment form without the primitive. The `effect` child is this same file,
  // rendered in its `effect-child` mode. Used by BodyPortal.test.js.
  import BodyPortal from '@khaos-machine/khaotik-ui/components/svelte/internal/BodyPortal.svelte'
  import Self from './FocusHost.test.svelte'

  /** @type {{mode: 'attach' | 'effect' | 'control' | 'effect-child'}} */
  let { mode } = $props()
  /** @type {HTMLInputElement | undefined} */
  let input = $state()

  $effect(() => {
    if (mode === 'effect-child') input?.focus()
  })
</script>

{#if mode === 'attach'}
  <BodyPortal><input data-focus {@attach (n) => n.focus()} /></BodyPortal>
{:else if mode === 'effect'}
  <BodyPortal><Self mode="effect-child" /></BodyPortal>
{:else if mode === 'control'}
  <input data-focus {@attach (n) => n.focus()} />
{:else}
  <input data-focus bind:this={input} />
{/if}
