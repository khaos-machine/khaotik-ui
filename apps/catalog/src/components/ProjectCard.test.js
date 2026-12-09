import { describe, it, expect, vi, afterEach } from 'vitest'
import { createRawSnippet } from 'svelte'
import { render, screen, fireEvent } from '@testing-library/svelte'
import userEvent from '@testing-library/user-event'
import ProjectCard from '@khaos-machine/khaotik-ui/components/svelte/ProjectCard.svelte'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { storyEntry, story, missingPaths, recorder } from '../engine-capture.js'
import { ENGINE_OPTIONAL } from '../engine-optional.js'

// The card takes Khaos Engine's `GET /v0/stories` entry as `project` (`{storyId, title,
// capturedAt, sourceBytes, extraction}`) and the `GET /v0/stories/{storyId}` body as `summary`
// (story-entry.json and story.json, Engine 0.11.2).

const SOURCE = join(import.meta.dirname, '../../../..', 'components/svelte/ProjectCard.svelte')
const items = (c) => [...c.querySelectorAll('.meta-strip__item')]
const item = (c, icon) => items(c).find((i) => i.querySelector(`.ph-${icon}`))
const reading = (el) => el?.textContent.replace(/\s+/g, ' ').trim() ?? null

afterEach(() => vi.useRealTimers())

describe('ProjectCard reads what Engine sends', () => {
  it('reads only keys the captured entry and story hold', () => {
    // The empty-input guard: a run over nothing records nothing and would pass vacuously.
    expect(storyEntry?.storyId).toBeTruthy()
    expect(story?.counts).toBeTruthy()
    const entry = recorder()
    const summary = recorder()
    const project = entry.wrap(storyEntry)
    // Every prop that makes the card read more: a pending count, a link and a handler.
    render(ProjectCard, { props: { project, summary: summary.wrap(story), href: '/stories/x', onOpen: () => {}, onRemove: () => {} } })
    render(ProjectCard, { props: { project: entry.wrap({ ...storyEntry, extraction: { ...storyEntry.extraction, pending: 3 } }) } })
    expect(entry.paths.size).toBeGreaterThan(0)
    expect(summary.paths.size).toBeGreaterThan(0)
    for (const path of ['storyId', 'title', 'capturedAt', 'sourceBytes', 'extraction.state', 'extraction.pending']) {
      expect(entry.paths, path).toContain(path)
    }
    for (const path of ['counts.characters', 'counts.scenes', 'counts.locations']) {
      expect(summary.paths, path).toContain(path)
    }
    expect(missingPaths([storyEntry], entry.paths, 'story-entry', ENGINE_OPTIONAL)).toEqual([])
    expect(missingPaths([story], summary.paths, 'story', ENGINE_OPTIONAL)).toEqual([])
  })
})

describe('ProjectCard: the counts are the story summary\'s', () => {
  it('reads characters, scenes and locations from summary.counts, characters before merges', () => {
    const { container } = render(ProjectCard, { props: { project: storyEntry, summary: story } })
    expect(items(container).slice(0, 3).map((i) => i.getAttribute('title'))).toEqual([
      '27 characters before merges',
      '57 scenes',
      '26 locations',
    ])
    // The chip keeps its number and icon; its accessible label says what Engine counted.
    expect(reading(item(container, 'users'))).toBe('characters before merges 27')
  })

  it('agrees with itself on singulars', () => {
    const counts = { characters: 1, scenes: 1, locations: 1 }
    const { container } = render(ProjectCard, { props: { project: storyEntry, summary: { ...story, counts } } })
    expect(items(container).slice(0, 3).map((i) => i.getAttribute('title'))).toEqual([
      '1 character before merges',
      '1 scene',
      '1 location',
    ])
  })

  it('omits a count the summary does not carry rather than showing a zero', () => {
    const { container } = render(ProjectCard, { props: { project: storyEntry, summary: { ...story, counts: { characters: 0, scenes: 57, locations: 0 } } } })
    expect(item(container, 'users')).toBeUndefined()
    expect(item(container, 'map-pin')).toBeUndefined()
    expect(item(container, 'film-slate')?.getAttribute('title')).toBe('57 scenes')
    const noScenes = render(ProjectCard, { props: { project: storyEntry, summary: { ...story, counts: { characters: 27 } } } }).container
    expect(item(noScenes, 'film-slate')).toBeUndefined()
  })

  it('with no summary, shows the title, the chip, the recency, the size and the review count, and no count chip', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-08T03:07:26Z'))
    const project = { ...storyEntry, extraction: { ...storyEntry.extraction, pending: 4 } }
    const { container } = render(ProjectCard, { props: { project } })
    expect(container.querySelector('.project__title')?.textContent).toBe('BROKEN IN 4 PLACES')
    expect(container.querySelector('.project__label')?.textContent).toBe('Extracted')
    for (const icon of ['users', 'film-slate', 'map-pin']) expect(item(container, icon), icon).toBeUndefined()
    expect(items(container).map(reading)).toEqual(['captured 3h ago', 'script 112.0 KB', '4 to review'])
  })
})

describe('ProjectCard: the recency is relative, from capturedAt', () => {
  it.each([
    ['absent', undefined],
    ['empty', ''],
    ['not a date', 'not a date'],
    ['a date with no time', '2026-12-08'],
    ['not a string', 1782347691],
    ['an array holding a date', ['2026-12-08T00:07:26Z']],
    ['an impossible date', '2026-13-45T25:61:61Z'],
    ['in the future', '2026-12-08T03:07:27Z'],
  ])('renders no recency item when capturedAt is %s', (_, capturedAt) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-08T03:07:26Z'))
    const { container } = render(ProjectCard, { props: { project: { ...storyEntry, capturedAt } } })
    expect(item(container, 'clock')).toBeUndefined()
    expect(container.textContent).not.toMatch(/just now|ago/)
  })

  it.each([
    ['2026-12-08T03:06:27Z', 'just now'],
    ['2026-12-08T03:06:26Z', '1m ago'],
    ['2026-12-08T03:02:26Z', '5m ago'],
    ['2026-12-08T00:07:26Z', '3h ago'],
    ['2026-12-06T03:07:26Z', '2d ago'],
    ['2026-08-08T03:07:26Z', '4mo ago'],
    ['2026-12-08T05:07:26+02:00', 'just now'],
  ])('reads %s as "%s", titled "Captured …"', (capturedAt, relative) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-08T03:07:26Z'))
    const { container } = render(ProjectCard, { props: { project: { ...storyEntry, capturedAt } } })
    const recency = item(container, 'clock')
    expect(reading(recency)).toBe(`captured ${relative}`)
    expect(recency.getAttribute('title')).toBe(`Captured ${relative}`)
  })
})

describe('ProjectCard: the source size, from sourceBytes', () => {
  it('shows the captured size as formatBytes reads it, titled "{size} script"', () => {
    const { container } = render(ProjectCard, { props: { project: storyEntry } })
    expect(storyEntry.sourceBytes).toBe(112011)
    const size = item(container, 'file-text')
    expect(reading(size)).toBe('script 112.0 KB')
    expect(size.getAttribute('title')).toBe('112.0 KB script')
  })

  it.each([
    // D62 rows: the captured entry with only `sourceBytes` replaced.
    [999, '999 bytes'],
    [1500000, '1.5 MB'],
    [0, '0 bytes'],
  ])('reads %i as %s', (sourceBytes, size) => {
    const { container } = render(ProjectCard, { props: { project: { ...storyEntry, sourceBytes } } })
    expect(item(container, 'file-text')?.getAttribute('title')).toBe(`${size} script`)
  })

  it.each([['absent', undefined], ['negative', -1], ['not finite', Infinity], ['not a number', '112011'], ['NaN', NaN]])(
    'renders no size item when sourceBytes is %s',
    (_, sourceBytes) => {
      const { container } = render(ProjectCard, { props: { project: { ...storyEntry, sourceBytes } } })
      expect(item(container, 'file-text')).toBeUndefined()
    },
  )
})

describe('ProjectCard: href makes the card a link', () => {
  it('renders a link, a button or a disabled button, as href and onOpen say', async () => {
    const href = '/stories/story_01M99FM0MF2ZAT3QGAC94YC4YG'

    // href only: a link named by the title, and no button.
    let c = render(ProjectCard, { props: { project: storyEntry, href } }).container
    let link = screen.getByRole('link', { name: 'BROKEN IN 4 PLACES' })
    expect(link.tagName).toBe('A')
    expect(link.classList.contains('project__activate')).toBe(true)
    expect(link.getAttribute('href')).toBe(href)
    expect(c.querySelector('button.project__activate')).toBeNull()
    expect(c.querySelector('.project__cover').classList.contains('project__cover--disabled')).toBe(false)
    c.remove()
    document.body.innerHTML = ''

    // href wins: a click on the link does not call onOpen, and nothing stops the link.
    const prevented = []
    const record = (e) => {
      prevented.push(e.defaultPrevented)
      e.preventDefault() // jsdom does not navigate; stop it trying, after the card has had its turn.
    }
    document.addEventListener('click', record)
    try {
      const onOpen = vi.fn()
      render(ProjectCard, { props: { project: storyEntry, href, onOpen } })
      link = screen.getByRole('link', { name: 'BROKEN IN 4 PLACES' })
      await fireEvent.click(link)
      expect(onOpen).not.toHaveBeenCalled()
      expect(prevented).toEqual([false])

      // Enter on the link follows it (B3): the browser's own activation, not a handler of the card's.
      link.focus()
      await userEvent.setup().keyboard('{Enter}')
      expect(prevented).toEqual([false, false])
      expect(onOpen).not.toHaveBeenCalled()
    } finally {
      document.removeEventListener('click', record)
    }
    document.body.innerHTML = ''

    // onOpen only: an enabled button that calls it.
    const onOpen = vi.fn()
    c = render(ProjectCard, { props: { project: storyEntry, onOpen } }).container
    const button = screen.getByRole('button', { name: 'BROKEN IN 4 PLACES' })
    expect(button).toBeEnabled()
    expect(c.querySelector('a.project__activate')).toBeNull()
    await fireEvent.click(button)
    expect(onOpen).toHaveBeenCalledOnce()
    document.body.innerHTML = ''

    // Neither: a disabled button, and the cover drawn disabled.
    c = render(ProjectCard, { props: { project: storyEntry } }).container
    expect(screen.getByRole('button', { name: 'BROKEN IN 4 PLACES' })).toBeDisabled()
    expect(c.querySelector('.project__cover').classList.contains('project__cover--disabled')).toBe(true)
  })
})

// Source-read: jsdom resolves no stylesheets (RULES.md, "Testing and delivery"), so a rendered
// assertion would pass whether the rule exists or not.
describe('ProjectCard: the activate element has the kit\'s focus ring', () => {
  const style = readFileSync(SOURCE, 'utf8').match(/<style>([\s\S]*)<\/style>/)?.[1] ?? ''
  const rules = [...style.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selectors: m[1].split(',').map((s) => s.trim()),
    body: m[2],
  }))

  it('declares a :focus-visible outline on .project__activate in the stroke and colour tokens', () => {
    // The positive control: the parse found the card's rules at all.
    expect(rules.some((r) => r.selectors.includes('.project__activate'))).toBe(true)
    expect(rules.length).toBeGreaterThan(10)
    const ring = rules.filter((r) => r.selectors.includes('.project__activate:focus-visible'))
    expect(ring).toHaveLength(1)
    const outline = ring[0].body.match(/(?:^|;)\s*outline\s*:\s*([^;]+)/)?.[1] ?? ''
    expect(outline).toContain('var(--size-stroke-focus)')
    expect(outline).toContain('var(--border-focus)')
  })
})

describe('ProjectCard', () => {
  it('exposes the activate control named by the title (D52)', () => {
    render(ProjectCard, { props: { project: storyEntry, onOpen: () => {} } })
    expect(screen.getByRole('button', { name: 'BROKEN IN 4 PLACES' })).toBeInTheDocument()
  })

  it('names an untitled story', () => {
    const { title: _omitted, ...untitled } = storyEntry
    render(ProjectCard, { props: { project: untitled } })
    expect(screen.getByRole('button', { name: 'Untitled story' })).toBeInTheDocument()
  })

  // D1 of the project portability plan: the launcher removes a recent; it
  // never deletes a project. A person deletes one in the Finder.
  it('offers Remove from Recents as a separate control, and nothing named Delete', async () => {
    const onRemove = vi.fn()
    render(ProjectCard, { props: { project: storyEntry, onRemove } })
    await fireEvent.click(screen.getByRole('button', { name: 'Remove BROKEN IN 4 PLACES from Recents' }))
    expect(onRemove).toHaveBeenCalledTimes(1)
    for (const control of screen.queryAllByRole('button')) {
      expect(control.getAttribute('aria-label') ?? control.textContent).not.toMatch(/delete/i)
    }
  })

  it('does not draw the remove control with a destructive icon', () => {
    const { container } = render(ProjectCard, { props: { project: storyEntry, onRemove: () => {} } })
    const remove = screen.getByRole('button', { name: /from Recents$/ })
    expect(remove.className).not.toMatch(/danger/)
    expect(container.innerHTML).not.toMatch(/ph-trash/)
  })

  it('removeLabel renames the remove control', () => {
    render(ProjectCard, { props: { project: storyEntry, onRemove: () => {}, removeLabel: 'Remove project' } })
    expect(screen.getByRole('button', { name: 'Remove project: BROKEN IN 4 PLACES' })).toBeInTheDocument()
  })

  it('draws no actions row with nothing to offer', () => {
    const { container } = render(ProjectCard, { props: { project: storyEntry } })
    expect(container.querySelector('.project__actions')).toBeNull()
  })
})

// khaos-app's failed extraction offers its fix and Report a Problem… on the card
// itself (onboarding A5). The host's content, below the footer, and reachable above
// the card's activate overlay.
describe('ProjectCard carries the host content below the footer', () => {
  it('renders the host snippet after the status, as a control a pointer can reach', async () => {
    const onReport = vi.fn()
    const children = createRawSnippet(() => ({
      render: () => '<div><button type="button">Report a Problem…</button></div>',
      setup: (node) => node.querySelector('button').addEventListener('click', onReport),
    }))
    const failed = { ...storyEntry, extraction: { ...storyEntry.extraction, state: 'failed' } }
    const { container } = render(ProjectCard, { props: { project: failed, children } })
    const report = screen.getByRole('button', { name: 'Report a Problem…' })
    const status = container.querySelector('.project__status')
    expect(status.compareDocumentPosition(report) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(report.closest('.project__detail')).not.toBeNull()
    expect(report.closest('[aria-hidden="true"]')).toBeNull()
    await fireEvent.click(report)
    expect(onReport).toHaveBeenCalledOnce()
  })

  it('draws no empty slot without one', () => {
    const { container } = render(ProjectCard, { props: { project: storyEntry } })
    expect(container.querySelector('.project__detail')).toBeNull()
  })

  it('raises the slot above the activate overlay, so a click reaches it', () => {
    const css = readFileSync(SOURCE, 'utf8')
    const rule = css.match(/\.project__detail\s*\{[^}]*\}/)?.[0] ?? ''
    expect(rule).toMatch(/position:\s*relative/)
    expect(rule).toMatch(/z-index:\s*2/)
  })
})

describe('ProjectCard caps only the status label, not the status row', () => {
  it('ellipsises the label alone', () => {
    const src = readFileSync(SOURCE, 'utf8')
    const block = (sel) => src.slice(src.indexOf(`${sel} {`), src.indexOf('}', src.indexOf(`${sel} {`)))
    expect(block('.project__label')).toMatch(/max-width:\s*22ch/)
    expect(block('.project__status')).not.toMatch(/max-width/)
  })
})
