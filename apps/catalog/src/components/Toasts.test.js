import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import { tick } from 'svelte'
import Toasts from '@khaos-machine/khaotik-ui/components/svelte/Toasts.svelte'

// The stack renders through BodyPortal (#116, #154). The waits date from Ark's Portal and stay.
const rendered = async (/** @type {any} */ options) => {
  const result = render(Toasts, options)
  await tick()
  await tick()
  return result
}

// Toasts: outcomes over the page that dismiss themselves (Khaos Cloud backfill).

const saved = { id: 't1', tone: 'success', title: 'Project saved' }
const failed = { id: 't2', tone: 'error', title: 'Could not save project', detail: 'repository is read-only' }

describe('Toasts', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('renders each toast as an outcome, a failure as an alert, in one named region', async () => {
    await rendered({ props: { toasts: [saved, failed] } })
    expect(screen.getByRole('region', { name: 'Notifications' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Project saved')
    expect(screen.getByRole('alert')).toHaveTextContent('repository is read-only')
  })

  it('reports a toast once its time runs out, and not before', async () => {
    const ondismiss = vi.fn()
    await rendered({ props: { toasts: [saved], duration: 3000, ondismiss } })
    vi.advanceTimersByTime(2999)
    expect(ondismiss).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(ondismiss).toHaveBeenCalledExactlyOnceWith('t1')
  })

  it('a toast of its own duration overrides the stack, and 0 keeps it', async () => {
    const ondismiss = vi.fn()
    await rendered({ props: { toasts: [{ ...saved, duration: 0 }, { ...failed, duration: 1000 }], duration: 3000, ondismiss } })
    vi.advanceTimersByTime(60_000)
    expect(ondismiss.mock.calls).toEqual([['t2']])
  })

  it('reports the dismiss button', async () => {
    const ondismiss = vi.fn()
    await rendered({ props: { toasts: [failed], duration: 0, ondismiss } })
    await fireEvent.click(screen.getByRole('button', { name: 'Dismiss: Could not save project' }))
    expect(ondismiss).toHaveBeenCalledExactlyOnceWith('t2')
  })

  it('holds the timers while the pointer is over the stack', async () => {
    const ondismiss = vi.fn()
    await rendered({ props: { toasts: [saved], duration: 1000, ondismiss } })
    const region = screen.getByRole('region', { name: 'Notifications' })
    await fireEvent.pointerEnter(region)
    vi.advanceTimersByTime(5000)
    expect(ondismiss).not.toHaveBeenCalled()
    await fireEvent.pointerLeave(region)
    vi.advanceTimersByTime(1000)
    expect(ondismiss).toHaveBeenCalledOnce()
  })

  it('holds the timers while the focus is inside the stack', async () => {
    const ondismiss = vi.fn()
    await rendered({ props: { toasts: [saved], duration: 1000, ondismiss } })
    await fireEvent.focusIn(screen.getByRole('button', { name: 'Dismiss: Project saved' }))
    vi.advanceTimersByTime(5000)
    expect(ondismiss).not.toHaveBeenCalled()
  })
})

// #116, rule 2: an isolated root, such as Shell's Dock, caps any layer rendered inside it,
// so the stack renders through a Portal, outside the component's container.
describe('Toasts renders its stack through a Portal (#116)', () => {
  it('is in document.body, outside the container, while mounted with toasts, and gone after unmount', async () => {
    const { container, unmount } = render(Toasts, { props: { toasts: [saved], duration: 0 } })
    await tick()
    await tick()
    const stack = document.querySelector('.ui-toasts')
    expect(stack, 'the stack is mounted').not.toBeNull()
    expect(document.body.contains(stack)).toBe(true)
    expect(container.contains(stack), 'outside the container').toBe(false)

    unmount()
    await tick()
    await tick()
    expect(document.querySelector('.ui-toasts')).toBeNull()
  })
})
