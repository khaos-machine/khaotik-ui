import { describe, it, expect, vi } from 'vitest'
import { tick } from 'svelte'
import { render, fireEvent, waitFor } from '@testing-library/svelte'
import ProviderSetup from '@khaos-machine/khaotik-ui/components/svelte/ProviderSetup.svelte'
import { fixtures } from '../fixtures.js'

// #116, rule 2: an isolated root, such as Shell's Dock, caps any layer rendered inside it,
// so the provider dialog renders through a Portal, outside the component's container.
//
// The dialog is host-controlled: it renders while `selectedProviderId` is set, and a
// provider tile reports its id through `onChoose`. The test plays the host. Example 2
// ("Adding a key") carries the providers and the plan; the tiles read the configured
// lists, which example 0 carries, built from the same providers.

const examples = fixtures.find((f) => f.id === 'provider-setup').examples
const { configuredProviders, configuredProviderGroups } = examples[0].props
const flush = async () => {
  await tick()
  await tick()
}

describe('ProviderSetup renders its dialog through a Portal (#116)', () => {
  it('opens from a tile into document.body, outside the container, and is gone after close', async () => {
    const onChoose = vi.fn()
    const { container, rerender } = render(ProviderSetup, {
      props: { ...examples[2].props, configuredProviders, configuredProviderGroups, selectedProviderId: null, onChoose },
    })
    const tile = container.querySelector('button.ui-provider-setup__provider-tile')
    expect(tile, 'a provider tile renders').not.toBeNull()
    await fireEvent.click(tile)
    const id = configuredProviderGroups[0].providers[0].id
    expect(onChoose).toHaveBeenCalledWith(id)

    await rerender({ selectedProviderId: id })
    await flush()
    const backdrop = document.querySelector('.ui-provider-setup__provider-dialog-backdrop')
    expect(backdrop, 'the dialog is open').not.toBeNull()
    expect(document.body.contains(backdrop)).toBe(true)
    expect(container.contains(backdrop), 'outside the container').toBe(false)

    await rerender({ selectedProviderId: null })
    await flush()
    await waitFor(() => expect(document.querySelector('.ui-provider-setup__provider-dialog-backdrop')).toBeNull())
  })
})
