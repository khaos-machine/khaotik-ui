import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/svelte'
import ProjectCard from '@khaos-machine/khaotik-ui/components/svelte/ProjectCard.svelte'
import { storyEntry } from '../engine-capture.js'

// The status chip reads Khaos Engine's story-list entry, `GET /v0/stories`: its `extraction`,
// `{state, key, pending}` or null (the capture's story-entry.json, Engine 0.11.2). The labels
// are Alpine's, under K's ruling "Alpine's words" (2026-12-08), one row per `state`.
//
// The capture reaches only `completed` with `pending` null. Every other row here is an
// illustrative entry (D62/D74): the captured entry with only `extraction` replaced.

const entry = (extraction) => ({ ...storyEntry, extraction })
const card = (project, props = {}) => render(ProjectCard, { props: { project, ...props } }).container
const text = (c, sel) => c.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() ?? null
const description = (c) => {
  const id = c.querySelector('.project__activate').getAttribute('aria-describedby')
  return id ? text(c, `[id="${id}"]`) : null
}

// [state, label, tone]
const STATES = [
  ['notExtracted', 'Not extracted', 'neutral'],
  ['admitted', 'Queued', 'warning'],
  ['running', 'Extracting', 'warning'],
  ['completed', 'Extracted', 'neutral'],
  ['failed', 'Extraction failed', 'danger'],
  ['abandoned', 'Extraction stopped', 'danger'],
]

describe('ProjectCard: the extraction chip, one row per state', () => {
  it('reads each state, hides the chip for anything else, and offers no extract or retry action', () => {
    // The captured entry, as Engine sent it.
    const captured = card(storyEntry)
    expect(storyEntry.extraction.state).toBe('completed')
    expect(text(captured, '.project__label')).toBe('Extracted')
    expect(captured.querySelector('.project__status').dataset.tone).toBe('neutral')

    // Every state in the table, as an illustrative row. `notExtracted` carries Engine's values for
    // that state, `key: null` and `pending: 0`.
    for (const [state, label, tone] of STATES) {
      const extraction = state === 'notExtracted' ? { state, key: null, pending: 0 } : { ...storyEntry.extraction, state }
      const c = card(entry(extraction))
      expect(text(c, '.project__label'), state).toBe(label)
      expect(c.querySelector('.project__status').dataset.tone, state).toBe(tone)
      expect(c.querySelector('.project__action'), `${state}: no extract or retry action`).toBeNull()
      expect(c.textContent).not.toContain('Not Parsed')
    }

    // Absent means hidden: null, absent, a state this build does not know, and a prototype key.
    const { extraction: _omitted, ...absent } = storyEntry
    for (const [name, project] of [
      ['null', entry(null)],
      ['absent', absent],
      ['unknown', entry({ ...storyEntry.extraction, state: 'reticulating' })],
      ['toString', entry({ ...storyEntry.extraction, state: 'toString' })],
    ]) {
      const c = card(project)
      expect(c.querySelector('.project__status'), name).toBeNull()
      expect(c.querySelector('.project__activate').hasAttribute('aria-describedby'), name).toBe(false)
      expect(c.querySelector('span.visually-hidden[id]'), `${name}: no empty description`).toBeNull()
      const linked = card(project, { href: '/stories/x' })
      expect(linked.querySelector('a.project__activate').hasAttribute('aria-describedby'), `${name}, as a link`).toBe(false)
      expect(c.textContent, name).not.toContain('Not Parsed')
      expect(c.querySelector('.project__action'), name).toBeNull()
    }
  })
})

describe('ProjectCard: "N to review" is Engine\'s pending, read directly', () => {
  it('shows a pending count above 0 in the meta row and the description, and nothing for null or 0', () => {
    const twelve = card(entry({ ...storyEntry.extraction, pending: 12 }))
    const review = [...twelve.querySelectorAll('.project__meta .meta-strip__item')].find((i) => /to review/.test(i.textContent))
    expect(review?.textContent.replace(/\s+/g, ' ').trim()).toBe('12 to review')
    expect(description(twelve)).toBe('Extracted, 12 to review')
    // The link carries the same description as the button.
    const link = card(entry({ ...storyEntry.extraction, pending: 12 }), { href: '/stories/x' })
    expect(link.querySelector('.project__activate').tagName).toBe('A')
    expect(description(link)).toBe('Extracted, 12 to review')

    // The captured `null`: Engine has no stored view yet. Never 0.
    expect(storyEntry.extraction.pending).toBeNull()
    // Only an integer is a count: a string or a fraction is not one Engine sends.
    for (const pending of [null, 0, '12', 1.5]) {
      const c = card(entry({ ...storyEntry.extraction, pending }))
      expect(c.textContent, String(pending)).not.toMatch(/to review/)
      expect(description(c), String(pending)).toBe('Extracted')
    }
  })
})
