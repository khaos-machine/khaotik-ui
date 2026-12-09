<script>
  // A host that clears its data and closes an overlay in one update (#154). Each site
  // gets a prop that reads `item`, so a getter re-run after `item = null` throws.
  // Used by stale-getter.test.js.
  import ConfirmDialog from '@khaos-machine/khaotik-ui/components/svelte/ConfirmDialog.svelte'
  import Sheet from '@khaos-machine/khaotik-ui/components/svelte/Sheet.svelte'
  import Toasts from '@khaos-machine/khaotik-ui/components/svelte/Toasts.svelte'
  import Popover from '@khaos-machine/khaotik-ui/components/svelte/Popover.svelte'
  import Menu from '@khaos-machine/khaotik-ui/components/svelte/Menu.svelte'
  import ProviderSetup from '@khaos-machine/khaotik-ui/components/svelte/ProviderSetup.svelte'
  import ContextualDialog from '@khaos-machine/khaotik-ui/components/svelte/internal/ContextualDialog.svelte'
  import ProjectReferencePicker from '@khaos-machine/khaotik-ui/components/svelte/internal/ProjectReferencePicker.svelte'
  import PictureTimelineLane from '@khaos-machine/khaotik-ui/components/svelte/internal/PictureTimelineLane.svelte'

  let { which, providerProps = {} } = $props()
  let item = $state({ name: 'Alice' })
  let show = $state(true)

  /** @param {'item-first' | 'show-first'} order */
  export function close(order) {
    if (order === 'item-first') {
      item = null
      show = false
    } else {
      show = false
      item = null
    }
  }
</script>

{#if show}
  {#if which === 'ConfirmDialog'}<ConfirmDialog open target={item.name} />{/if}
  {#if which === 'Sheet'}<Sheet title="T" target={item.name} />{/if}
  {#if which === 'Toasts'}<Toasts label={item.name} toasts={[{ id: '1', tone: 'info', title: 'x' }]} />{/if}
  {#if which === 'Popover'}<Popover label="P" items={[{ id: 'a', label: item.name }]} />{/if}
  {#if which === 'Menu'}<Menu label="M" items={[{ value: 'a', label: item.name }]} />{/if}
  {#if which === 'ProviderSetup'}<ProviderSetup {...providerProps} notice={item.name} />{/if}
  {#if which === 'ContextualDialog'}<ContextualDialog open target={item.name} />{/if}
  {#if which === 'ProjectReferencePicker'}<ProjectReferencePicker references={[{ id: 'a', label: item.name }]} />{/if}
  {#if which === 'PictureTimelineLane'}<PictureTimelineLane clips={[{ id: 'a', label: item.name, start: 0, duration: 1 }]} />{/if}
{:else}
  <p data-closed>closed</p>
{/if}
