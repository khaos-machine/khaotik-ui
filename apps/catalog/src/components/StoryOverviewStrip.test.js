import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import StoryOverviewStrip from '@khaos-machine/khaotik-ui/components/svelte/StoryOverviewStrip.svelte'

// The Overview's strip (khaos-app#617): the next step, then up to three figures, each a way in.
// No sentences.
const loaded = { kind: 'loaded', usd: '10.00', spentUsd: '3.20', remainingUsd: '6.80' }

describe('StoryOverviewStrip', () => {
  it('reads the verdict, the spend, the review count and the next step, and opens each', async () => {
    const oncoverage = vi.fn(), onbudget = vi.fn(), onreview = vi.fn(), onnext = vi.fn()
    render(StoryOverviewStrip, { props: { coverage: { verdict: 'consider' }, budget: loaded, review: 7, next: { label: 'Find relationships', icon: 'sparkle' }, oncoverage, onbudget, onreview, onnext } })
    await fireEvent.click(screen.getByRole('button', { name: 'Coverage: Consider' }))
    await fireEvent.click(screen.getByRole('button', { name: 'Budget: $3.20 of $10.00' }))
    await fireEvent.click(screen.getByRole('button', { name: 'Needs review: 7' }))
    await fireEvent.click(screen.getByRole('button', { name: 'Find relationships' }))
    expect([oncoverage, onbudget, onreview, onnext].map((f) => f.mock.calls.length)).toEqual([1, 1, 1, 1])
  })

  // Operator, 2026-11-10: "Figures lead, step beside" — the figures first, the next step a
  // normal-size primary action at the row's end.
  it('leads with the figures and puts the next step last, as the primary action', () => {
    render(StoryOverviewStrip, { props: { coverage: { verdict: 'consider' }, review: 2, next: { label: 'Find relationships' }, oncoverage: () => {}, onreview: () => {} } })
    const buttons = screen.getAllByRole('button')
    expect(buttons[0]).toHaveAccessibleName('Coverage: Consider')
    const last = buttons.at(-1)
    expect(last.textContent.trim()).toBe('Find relationships')
    expect(last.dataset.variant).toBe('primary')
  })

  it('offers Set budget… when the story has none', () => {
    const { container } = render(StoryOverviewStrip, { props: { budget: { kind: 'none' }, onbudget: () => {} } })
    expect(screen.getByRole('button', { name: 'Budget: No budget set' })).toBeTruthy()
    expect(container.textContent).toContain('No budget set')
    expect(container.textContent).toContain('Set budget…')
  })

  it('takes the verdict’s tone, and the warning tone when the budget is spent', () => {
    const { container } = render(StoryOverviewStrip, { props: { coverage: { verdict: 'pass' }, budget: { ...loaded, spentUsd: '10.00', remainingUsd: '0' } } })
    const tones = [...container.querySelectorAll('.metric')].map((m) => m.getAttribute('data-tone'))
    expect(tones.slice(0, 2)).toEqual(['danger', 'warning'])
  })

  it('says coverage is not made yet, and draws no budget, review or next step without them', () => {
    // No handlers either, so the one figure is a group and the strip holds no control (#99).
    const { container } = render(StoryOverviewStrip, { props: {} })
    expect(screen.getByRole('group', { name: 'Coverage: Not made' })).toBeTruthy()
    expect(screen.queryByRole('group', { name: /^Budget/ })).toBeNull()
    expect(container.querySelectorAll('.ui-strip__figure')).toHaveLength(1)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('draws no review figure when nothing needs review', () => {
    const { container } = render(StoryOverviewStrip, { props: { coverage: { verdict: 'pass' }, budget: loaded, review: 0, onreview: () => {} } })
    expect(screen.queryByRole('button', { name: /^Needs review/ })).toBeNull()
    expect(container.textContent).not.toContain('Needs review')
  })

  it('draws the review figure with its count, in the warning tone, from 1', () => {
    const { container } = render(StoryOverviewStrip, { props: { review: 1, onreview: () => {} } })
    const figure = screen.getByRole('button', { name: 'Needs review: 1' })
    expect(figure.textContent).toContain('1')
    expect(figure.classList.contains('ui-strip__figure--none')).toBe(false)
    expect(figure.querySelector('.metric')?.getAttribute('data-tone')).toBe('warning')
    expect(container.textContent).toContain('Needs review')
  })
})

// #99: a figure with a handler is the button it always was: named, in the tab order, and it calls
// its handler. Guards the other side of the no-handler rule below.
describe('StoryOverviewStrip: a figure with a handler', () => {
  it.each([
    ['Coverage: Consider', 'oncoverage'],
    ['Budget: $3.20 of $10.00', 'onbudget'],
    ['Needs review: 7', 'onreview'],
  ])('draws %s as a button that calls %s', async (name, handler) => {
    const open = vi.fn()
    render(StoryOverviewStrip, { props: { coverage: { verdict: 'consider' }, budget: loaded, review: 7, [handler]: open } })
    const button = screen.getByRole('button', { name })
    expect(button.getAttribute('type')).toBe('button')
    expect(button.tabIndex).toBe(0)
    expect(screen.queryByRole('group', { name })).toBeNull()
    expect(button.querySelector(':scope > span')?.getAttribute('aria-hidden')).toBe('true')
    await fireEvent.click(button)
    expect(open).toHaveBeenCalledTimes(1)
  })
})

// #99: a figure with no handler opens nothing, so it is not a control. It draws as a group with the
// same name, out of the tab order (khaos-alpine#18: Coverage while the analysis read is pending).
describe('StoryOverviewStrip: a figure with no handler', () => {
  it.each([
    ['Coverage: Consider', 'oncoverage'],
    ['Budget: $3.20 of $10.00', 'onbudget'],
    ['Needs review: 7', 'onreview'],
  ])('draws %s as a group, not a button, and out of the tab order, without %s', (name, handler) => {
    const handlers = { oncoverage: () => {}, onbudget: () => {}, onreview: () => {} }
    delete handlers[handler]
    render(StoryOverviewStrip, { props: { coverage: { verdict: 'consider' }, budget: loaded, review: 7, ...handlers } })
    expect(screen.queryByRole('button', { name })).toBeNull()
    const group = screen.getByRole('group', { name })
    expect(group.tabIndex).toBe(-1)
    expect(group.querySelector('button, [tabindex]:not([tabindex="-1"])')).toBeNull()
    expect(group.querySelector(':scope > span')?.getAttribute('aria-hidden')).toBe('true')
  })
})

// #100: a budget the strip has not read shows a state word in place of its value, dimmed and
// neutral, named `Budget: {state}` with no ellipsis in the name. StatusBar keeps its own words.
describe('StoryOverviewStrip: a budget not read', () => {
  it('draws a budget being read as Reading…, named Budget: Reading, dimmed and neutral (S6)', () => {
    const { container } = render(StoryOverviewStrip, { props: { budget: { kind: 'reading' } } })
    const figure = screen.getByRole('group', { name: 'Budget: Reading' })
    expect(figure.querySelector('.metric__value')?.textContent?.trim()).toBe('Reading…')
    expect(figure.querySelector('.metric__label')?.textContent?.trim()).toBe('Budget')
    expect(figure.classList.contains('ui-strip__figure--none')).toBe(true)
    expect(figure.querySelector('.metric')?.getAttribute('data-tone')).toBe('neutral')
    expect(screen.queryByRole('group', { name: 'Budget: Budget' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Budget: Budget' })).toBeNull()
    expect(container.querySelector('[aria-label="Budget: Budget"]')).toBeNull()
  })

  it('draws a budget it could not read as Couldn’t read, dimmed, with no message (S7)', () => {
    const { container } = render(StoryOverviewStrip, { props: { budget: { kind: 'failed', message: 'boom' } } })
    const figure = screen.getByRole('group', { name: "Budget: Couldn't read" })
    expect(figure.querySelector('.metric__value')?.textContent?.trim()).toBe("Couldn't read")
    expect(figure.querySelector('.metric__label')?.textContent?.trim()).toBe('Budget')
    expect(figure.classList.contains('ui-strip__figure--none')).toBe(true)
    expect(figure.querySelector('.metric')?.getAttribute('data-tone')).toBe('neutral')
    expect(container.textContent).not.toContain('Budget unavailable')
    expect(container.textContent).not.toContain('boom')
  })

  it.each([
    [{ kind: 'reading' }, 'Budget: Reading'],
    [{ kind: 'failed', message: 'boom' }, "Budget: Couldn't read"],
  ])('is a button by its handler alone, not its state (S9): %o', async (budget, name) => {
    const onbudget = vi.fn()
    const { unmount } = render(StoryOverviewStrip, { props: { budget, onbudget } })
    await fireEvent.click(screen.getByRole('button', { name }))
    expect(onbudget).toHaveBeenCalledTimes(1)
    unmount()
    render(StoryOverviewStrip, { props: { budget } })
    expect(screen.queryByRole('button', { name })).toBeNull()
    expect(screen.getByRole('group', { name }).tabIndex).toBe(-1)
  })

  it('names no figure with a trailing ellipsis (S10)', () => {
    for (const budget of [{ kind: 'reading' }, { kind: 'failed', message: 'boom' }]) {
      const { container, unmount } = render(StoryOverviewStrip, { props: { budget, onbudget: () => {} } })
      const names = [...container.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label'))
      expect(names.length).toBeGreaterThan(1)
      expect(names.filter((n) => n?.endsWith('…'))).toEqual([])
      unmount()
    }
  })
})

// #101: a host can say coverage is being read, or that the read failed, instead of every null
// reading "Not made". Same rule as the budget (#100): a state word, dimmed and neutral.
describe('StoryOverviewStrip: coverage not read', () => {
  it.each([
    [{ kind: 'reading' }, 'Coverage: Reading', 'Reading…'],
    [{ kind: 'failed' }, "Coverage: Couldn't read", "Couldn't read"],
  ])('draws %o as one figure named %s, showing %s, dimmed and neutral (S1, S2, S4)', (coverage, name, shows) => {
    const { container } = render(StoryOverviewStrip, { props: { coverage } })
    expect(container.querySelectorAll('.ui-strip__figure')).toHaveLength(1)
    const figure = screen.getByRole('group', { name })
    expect(figure.querySelector('.metric__value')?.textContent?.trim()).toBe(shows)
    expect(figure.querySelector('.metric__label')?.textContent?.trim()).toBe('Coverage')
    expect(figure.classList.contains('ui-strip__figure--none')).toBe(true)
    expect(figure.querySelector('.metric')?.getAttribute('data-tone')).toBe('neutral')
    expect(container.textContent).not.toContain('Not made')
  })

  it.each([
    [{ kind: 'reading' }, 'Coverage: Reading'],
    [{ kind: 'failed' }, "Coverage: Couldn't read"],
  ])('is a button by its handler alone, not its state (S9): %o', async (coverage, name) => {
    const oncoverage = vi.fn()
    const { unmount } = render(StoryOverviewStrip, { props: { coverage, oncoverage } })
    await fireEvent.click(screen.getByRole('button', { name }))
    expect(oncoverage).toHaveBeenCalledTimes(1)
    unmount()
    render(StoryOverviewStrip, { props: { coverage } })
    expect(screen.queryByRole('button', { name })).toBeNull()
    expect(screen.getByRole('group', { name }).tabIndex).toBe(-1)
  })

  it('keeps null as Not made, dimmed, and a known verdict undimmed in its tone (S5)', () => {
    const { unmount } = render(StoryOverviewStrip, { props: { coverage: null } })
    expect(screen.getByRole('group', { name: 'Coverage: Not made' }).classList.contains('ui-strip__figure--none')).toBe(true)
    unmount()
    render(StoryOverviewStrip, { props: { coverage: { verdict: 'pass' } } })
    const figure = screen.getByRole('group', { name: 'Coverage: Pass' })
    expect(figure.classList.contains('ui-strip__figure--none')).toBe(false)
    expect(figure.querySelector('.metric')?.getAttribute('data-tone')).toBe('danger')
  })

  it('names no figure with a trailing ellipsis (S10)', () => {
    for (const coverage of [{ kind: 'reading' }, { kind: 'failed' }]) {
      const { container, unmount } = render(StoryOverviewStrip, { props: { coverage, budget: { kind: 'reading' } } })
      const names = [...container.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label'))
      expect(names.filter((n) => n?.startsWith('Coverage:'))).toHaveLength(1)
      expect(names.filter((n) => n?.endsWith('…'))).toEqual([])
      unmount()
    }
  })
})
