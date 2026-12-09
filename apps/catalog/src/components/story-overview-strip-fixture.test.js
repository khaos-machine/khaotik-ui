import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, cleanup } from '@testing-library/svelte'
import { fixtures } from '../fixtures.js'

// S12 (#100, #101): the strip's catalog entry shows each state a host can pass, and every example
// renders without a console error or warning.
const strip = fixtures.find((f) => f.id === 'story-overview-strip')
const example = (label) => strip.examples.find((e) => e.label === label)

afterEach(() => vi.restoreAllMocks())

describe('story-overview-strip fixtures', () => {
  it.each([
    ['Coverage reading', 'Coverage: Reading'],
    ["Coverage couldn't read (illustrative)", "Coverage: Couldn't read"],
    ['Budget reading', 'Budget: Reading'],
    ["Budget couldn't read (illustrative)", "Budget: Couldn't read"],
  ])('has a "%s" example that draws %s', (label, name) => {
    const found = example(label)
    expect(found, `no "${label}" example`).toBeTruthy()
    const { container } = render(strip.component, { props: found.props })
    expect(container.querySelector(`[aria-label="${name}"]`)).not.toBeNull()
  })

  it('renders every example with no console error or warning', () => {
    const error = vi.spyOn(console, 'error')
    const warn = vi.spyOn(console, 'warn')
    for (const { props } of strip.examples) {
      render(strip.component, { props })
      cleanup()
    }
    expect(error).not.toHaveBeenCalled()
    expect(warn).not.toHaveBeenCalled()
  })
})
