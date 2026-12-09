import { describe, it, expect } from 'vitest'
import { flushSync, tick } from 'svelte'
import { render, fireEvent } from '@testing-library/svelte'
import StaleHost from './body-portal/StaleHost.test.svelte'
import { fixtures } from '../fixtures.js'

// #154: a host that clears its data and closes an overlay in one update. While the
// overlay's content ran as a separate root effect (Ark `Portal`), that root could
// re-run the host's prop getters after `item = null` and before the host's `{#if}`
// tore it down. The getter threw, Svelte discarded the batch, and the overlay stayed
// open. BodyPortal keeps the content in the host's effect tree, so it cannot.

const examples = fixtures.find((f) => f.id === 'provider-setup').examples
const { configuredProviders, configuredProviderGroups } = examples[0].props
const providerProps = {
  ...examples[2].props,
  configuredProviders,
  configuredProviderGroups,
  selectedProviderId: configuredProviderGroups[0].providers[0].id,
}

const flush = async () => {
  await tick()
  await tick()
}

/** Each site, the selector of its floating layer, and how to open it. */
const SITES = [
  { which: 'ConfirmDialog', selector: '.ui-confirm' },
  { which: 'Sheet', selector: '.sheet' },
  { which: 'Toasts', selector: '.ui-toasts' },
  { which: 'Popover', selector: '.pop__panel', trigger: '[data-ui-id="popover.trigger"]' },
  { which: 'Menu', selector: '.ui-menu__content', trigger: '.ui-menu__trigger' },
  { which: 'ProviderSetup', selector: '.ui-provider-setup__provider-dialog-backdrop' },
  { which: 'ContextualDialog', selector: '.ui-planning-dialog' },
  { which: 'ProjectReferencePicker', selector: '.ui-ref-picker__dialog' },
  { which: 'PictureTimelineLane', selector: '.picture-menu' },
]

describe('an overlay closes when its host clears the data and closes it in one update (#154)', () => {
  for (const { which, selector, trigger } of SITES) {
    for (const order of /** @type {const} */ (['item-first', 'show-first'])) {
      it(`${which}, ${order}`, async () => {
        const { component } = render(StaleHost, { props: { which, providerProps } })
        await flush()
        if (trigger) {
          await fireEvent.click(/** @type {Element} */ (document.querySelector(trigger)))
          await flush()
        }
        expect(document.querySelector(selector), 'the overlay is open').not.toBeNull()

        let thrown = null
        try {
          flushSync(() => component.close(order))
        } catch (error) {
          thrown = error
        }

        expect.soft(thrown, 'closing throws nothing').toBeNull()
        expect.soft(document.querySelector('[data-closed]'), 'show = false committed').not.toBeNull()
        expect.soft(document.querySelector(selector), 'the overlay is gone').toBeNull()
      })
    }
  }
})
