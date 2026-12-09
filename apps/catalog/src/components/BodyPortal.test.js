import { describe, it, expect, vi, afterEach } from 'vitest'
import { flushSync, tick } from 'svelte'
import { render, fireEvent } from '@testing-library/svelte'
import AnchorHost from './body-portal/AnchorHost.test.svelte'
import FocusHost from './body-portal/FocusHost.test.svelte'
import ConfirmDialog from '@khaos-machine/khaotik-ui/components/svelte/ConfirmDialog.svelte'
import Popover from '@khaos-machine/khaotik-ui/components/svelte/Popover.svelte'

// #154: BodyPortal renders its content in place, in the host's effect tree, and moves
// only the DOM: one wrapper under document.body. Two text anchors inside the primitive
// keep each instance's start and end nodes in place, so a keyed `{#each}` move never
// touches the wrapper.

const flush = async () => {
  await tick()
  await tick()
}

/** The wrapper of each content item that sits directly under `body`, in body order. */
const bodyOrder = () =>
  [...document.body.children]
    .filter((el) => el.querySelector(':scope > [data-item]'))
    .map((el) => el.textContent)
    .join('')
const host = () => /** @type {HTMLElement} */ (document.querySelector('[data-host]'))
const insideHost = () => host().querySelectorAll('[data-item]').length
const leftUnderBody = () => document.querySelectorAll('[data-item]').length

/** @type {HTMLElement | null} */
let bystander = null
const addBystander = () => {
  bystander = document.createElement('aside')
  bystander.setAttribute('data-bystander', '')
  document.body.appendChild(bystander)
}
afterEach(() => {
  bystander?.remove()
  bystander = null
})

/** The bystander and both host siblings survive. */
const survivors = () => ({
  bystander: !!document.querySelector('[data-bystander]'),
  left: !!document.querySelector('[data-sibling="left"]'),
  right: !!document.querySelector('[data-sibling="right"]'),
})
const allSurvive = { bystander: true, left: true, right: true }

describe('BodyPortal: a removal or a keyed move leaves the rest of the DOM alone (#154, Acceptance B)', () => {
  for (const shape of /** @type {const} */ (['only', 'first', 'last'])) {
    it(`B, ${shape}: destroying the branch removes only the wrapper`, async () => {
      const { component } = render(AnchorHost, { props: { shape } })
      await flush()
      addBystander()
      let thrown = null
      try {
        flushSync(() => component.hide())
      } catch (error) {
        thrown = error
      }
      expect.soft(thrown).toBeNull()
      expect.soft(survivors()).toEqual(allSurvive)
      expect.soft(leftUnderBody(), 'no wrapper left under body').toBe(0)
    })
  }

  it('B, keyed reorder: the wrappers keep their body order and stay out of the host', async () => {
    const { component } = render(AnchorHost, { props: { shape: 'each' } })
    await flush()
    expect(bodyOrder()).toBe('123')
    flushSync(() => component.reorder([3, 1, 2]))
    expect.soft(bodyOrder(), 'body order').toBe('123')
    expect.soft(insideHost(), 'wrappers inside the host').toBe(0)
  })

  it('B, keyed move to the end: no wrapper is pulled back into the host', async () => {
    const { component } = render(AnchorHost, { props: { shape: 'each' } })
    await flush()
    flushSync(() => component.reorder([2, 3, 1]))
    expect.soft(bodyOrder(), 'the 3 wrappers under body, in body order').toBe('123')
    expect.soft(insideHost(), 'wrappers inside the host').toBe(0)
  })

  // After the [3,1,2] reorder only: the [2,3,1] move never terminates with the leading
  // anchor alone (plan-review N1), and this case must not hang a mutation run.
  it('B, empty: emptying a reordered list removes only the wrappers', async () => {
    const { component } = render(AnchorHost, { props: { shape: 'each' } })
    await flush()
    flushSync(() => component.reorder([3, 1, 2]))
    addBystander()
    flushSync(() => component.reorder([]))
    expect.soft(survivors()).toEqual(allSurvive)
    expect.soft(leftUnderBody(), 'no wrapper left under body').toBe(0)
  })
})

describe('BodyPortal: the content lives under body and behaves as if in place (#154, Acceptance C)', () => {
  it('C, location: the content is under body, outside the container, and gone after unmount', async () => {
    const { container, unmount } = render(AnchorHost, { props: { shape: 'only' } })
    await flush()
    const item = document.querySelector('[data-item]')
    expect(item).not.toBeNull()
    expect(document.body.contains(item)).toBe(true)
    expect(container.contains(item), 'outside the container').toBe(false)
    unmount()
    expect(document.querySelector('[data-item]'), 'gone after unmount').toBeNull()
  })

  it('C, delegated event: a click inside the content fires its handler once', async () => {
    const onpick = vi.fn()
    render(AnchorHost, { props: { shape: 'only', onpick } })
    await flush()
    await fireEvent.click(/** @type {Element} */ (document.querySelector('[data-item]')))
    expect(onpick).toHaveBeenCalledTimes(1)
  })

  for (const mode of /** @type {const} */ (['attach', 'effect', 'control'])) {
    it(`C, focus (${mode}): focus set while the content mounts survives the move`, async () => {
      render(FocusHost, { props: { mode } })
      await flush()
      expect(document.activeElement?.tagName, 'the focused element').toBe('INPUT')
      expect(document.activeElement).toBe(document.querySelector('[data-focus]'))
    })
  }
})

// Guards, not red-first cases: Ark's Portal passed them too. They prove a kit overlay's
// Ark context and its delegated events survive the move.
describe('BodyPortal at the kit sites (#154, Acceptance C)', () => {
  it('an open ConfirmDialog is a modal alertdialog outside the container, and Confirm reports', async () => {
    const onConfirm = vi.fn()
    const { container } = render(ConfirmDialog, { props: { open: true, target: 'Voice 6', onConfirm } })
    await flush()
    const dialog = /** @type {HTMLElement} */ (document.querySelector('.ui-confirm'))
    expect(dialog.getAttribute('role')).toBe('alertdialog')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(container.contains(dialog), 'outside the container').toBe(false)
    await fireEvent.click(/** @type {Element} */ (document.querySelector('.ui-confirm__confirm')))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('an open Popover option outside the container reports its pick', async () => {
    const onpick = vi.fn()
    const items = [{ id: 'a', label: 'Alice' }, { id: 'b', label: 'Bob' }]
    const { container } = render(Popover, { props: { label: 'Voice', items, onpick } })
    await fireEvent.click(/** @type {Element} */ (document.querySelector('[data-ui-id="popover.trigger"]')))
    await flush()
    const option = /** @type {HTMLElement} */ (document.querySelector('[data-ui-id="popover.option.b"]'))
    expect(container.contains(option), 'outside the container').toBe(false)
    await fireEvent.click(option)
    expect(onpick).toHaveBeenCalledWith('b')
    expect(onpick).toHaveBeenCalledTimes(1)
  })
})
