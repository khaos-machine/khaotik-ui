import { describe, it, expect, vi } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen, fireEvent } from '@testing-library/svelte'
import StoryAtlasToolbar from '@khaos-machine/khaotik-ui/components/svelte/StoryAtlasToolbar.svelte'
import StoryAtlasRelationship from '@khaos-machine/khaotik-ui/components/svelte/StoryAtlasRelationship.svelte'
import StoryAtlas from '@khaos-machine/khaotik-ui/components/svelte/StoryAtlas.svelte'

describe('Story Atlas controls', () => {
  it('reports a lens change and recenter request without owning the graph', async () => {
    const onLensChange = vi.fn(), onRecenter = vi.fn()
    render(StoryAtlasToolbar, { props: { lens: 'all', onLensChange, onRecenter } })
    await fireEvent.click(screen.getByRole('radio', { name: 'Scenes' }))
    expect(onLensChange).toHaveBeenCalledWith('scene')
    await fireEvent.click(screen.getByRole('button', { name: 'Recenter' }))
    expect(onRecenter).toHaveBeenCalledOnce()
  })
  it('prevents recenter while the graph is unavailable', async () => {
    const onRecenter = vi.fn()
    render(StoryAtlasToolbar, { props: { disabled: true, onRecenter } })
    await fireEvent.click(screen.getByRole('button', { name: 'Recenter' }))
    expect(onRecenter).not.toHaveBeenCalled()
    expect(screen.getByRole('group', { name: 'Show in Story Atlas' })).toBeDisabled()
  })
})

describe('Story Atlas relationship disclosure', () => {
  const source = { id: 'source', label: 'DESMOND', kind: 'character' }
  const target = { id: 'target', label: 'MADISON', kind: 'character' }
  it('opens either endpoint and clears the relationship', async () => {
    const onSelectEndpoint = vi.fn(), onClear = vi.fn()
    render(StoryAtlasRelationship, { props: { source, target, label: 'Shared scenes', evidence: 'Supplied scene evidence', onSelectEndpoint, onClear } })
    await fireEvent.click(screen.getByRole('button', { name: 'DESMOND' }))
    await fireEvent.click(screen.getByRole('button', { name: 'MADISON' }))
    expect(onSelectEndpoint.mock.calls).toEqual([['source'], ['target']])
    await fireEvent.click(screen.getByRole('button', { name: 'Clear connection' }))
    expect(onClear).toHaveBeenCalledOnce()
    expect(screen.getByText('Supplied scene evidence')).toBeInTheDocument()
  })
  it('adds no supporting claim when evidence is absent', () => {
    const { container } = render(StoryAtlasRelationship, { props: { source, target, label: 'Speaking appearance' } })
    expect(container.querySelector('p')).toBeNull()
  })
  it('teaches edge selection when no complete connection is selected', () => {
    render(StoryAtlasRelationship, { props: { source } })
    expect(screen.getByText('Explore a connection')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'DESMOND' })).toBeNull()
  })
})

describe('Story Atlas toolbar, as Khaos App uses it', () => {
  it('names the location lens Places, as the app does', () => {
    render(StoryAtlasToolbar, { props: { lens: 'all' } })
    expect(screen.getByRole('radio', { name: 'Places' })).toBeInTheDocument()
  })
  it('draws no Recenter for a host whose canvas has its own', () => {
    render(StoryAtlasToolbar, { props: { lens: 'all', onLensChange: vi.fn() } })
    expect(screen.queryByRole('button', { name: 'Recenter' })).toBeNull()
  })
})

// X3, A6: Engine serves no activity, so a host that passes none gets no panel. The panel's
// copy, including the khaosd-only `unsupported` text, is reachable only from a host that
// passes `activity`.
describe('Story Atlas activity, absent means hidden (A6)', () => {
  it('draws no activity panel when the host opens it without an activity read', () => {
    render(StoryAtlas, { props: { atlas: null, activityOpen: true } })
    expect(screen.queryByRole('complementary', { name: 'Story activity' })).toBeNull()
    expect(screen.queryByText('Reading activity…')).toBeNull()
  })
  it('draws no activity panel, control or khaosd copy with no props', () => {
    const { container } = render(StoryAtlas, { props: {} })
    expect(screen.queryByRole('complementary', { name: 'Story activity' })).toBeNull()
    expect(screen.queryByRole('button', { name: /activity/i })).toBeNull()
    expect(container.textContent).not.toMatch(/khaosd/i)
  })
})

// X3, A7: the atlas input is typed from Khaos Engine's definition (`GET /v0/stories/{id}/atlas`),
// not `any[]`, in the declaration a TypeScript host compiles against.
describe('Story Atlas typedefs follow the Engine atlas (A7)', () => {
  const root = join(import.meta.dirname, '../../../..', 'components/svelte')
  const dts = readFileSync(join(root, 'StoryAtlas.svelte.d.ts'), 'utf8')
  const atlasProp = dts.slice(dts.indexOf('atlas?:'), dts.indexOf('portraitUrls?:'))
  it('types the nodes, edges and groups, with no any', () => {
    expect(atlasProp).toMatch(/nodes: readonly/)
    expect(atlasProp).not.toMatch(/\bany\b/)
  })
  it.each([
    'id: string', 'kind: "character" | "location" | "scene"', 'label: string', 'number: number',
    'state: "current" | "missing" | "failed" | "unknown"', 'reasons: readonly string[]',
    'scene_count: number', 'dialogue_lines: number', 'slugline: string', 'aliases: readonly string[]',
    'source: string', 'target: string', 'evidence: string', 'memberIds: readonly string[]',
  ])('declares %s as Engine sends it', (field) => {
    expect(atlasProp).toContain(field)
  })
  it('declares no count Engine does not send', () => {
    expect(atlasProp).not.toMatch(/word_count|line_count/)
  })
  it('cites the Engine atlas read, not the khaosd graph', () => {
    const src = readFileSync(join(root, 'StoryAtlas.svelte'), 'utf8')
    expect(src).not.toMatch(/khaosd's story graph|khaosd's Story Atlas/)
    expect(src).toMatch(/GET \/v0\/stories\/\{id\}\/atlas/)
  })
})

// #118: Shell draws the atlas full-bleed under its translucent toolbar on purpose (khaos-app
// 0371458), so the atlas's HUD offsets itself by the toolbar height Shell publishes. jsdom
// resolves no stylesheet, so the variable's name and the offsets are read from source
// (RULES.md, "Testing and delivery", class 1).
describe('Story Atlas HUD clears Shell\'s toolbar (#118)', () => {
  const root = join(import.meta.dirname, '../../../..', 'components/svelte')
  const read = (name) => readFileSync(join(root, name), 'utf8')
  // Each style rule with its declarations as a map, and whether it sits in the phone block.
  const rules = (source) => {
    const style = source.slice(source.indexOf('<style>') + 7, source.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, '')
    const phoneAt = style.indexOf('@container (max-width: 599px)')
    return [...style.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
      phone: phoneAt >= 0 && m.index > phoneAt,
      selectors: m[1].replace(/@container[^{]*$/, '').split(',').map((s) => s.trim()),
      declarations: new Map(m[2].split(';').map((d) => d.split(':')).filter((d) => d.length > 1).map(([p, ...v]) => [p.trim(), v.join(':').trim()])),
    }))
  }
  const decl = (selector, phone, property) =>
    rules(read('StoryAtlas.svelte')).find((r) => r.phone === phone && r.selectors.includes(selector) && r.declarations.has(property))?.declarations.get(property)
  const top = (selector, phone) => decl(selector, phone, 'top')

  it('reads the toolbar height under the name Shell publishes', () => {
    expect(read('Shell.svelte')).toMatch(/style:--ui-shell-toolbar-height=/)
    const reads = [...read('StoryAtlas.svelte').matchAll(/var\((--[\w-]*toolbar-height)\b/g)].map((m) => m[1])
    expect(reads.length).toBeGreaterThan(0)
    expect(new Set(reads)).toEqual(new Set(['--ui-shell-toolbar-height']))
  })
  it('no kit component reads the unpublished --shell-toolbar-height', () => {
    const svelte = readdirSync(root).filter((f) => f.endsWith('.svelte'))
    expect(svelte.length).toBeGreaterThan(0)
    expect(svelte.filter((f) => /--shell-toolbar-height/.test(read(f)))).toEqual([])
  })
  it('puts the phone-width arrangement bar below the toolbar', () => {
    expect(top('.ui-story-atlas__arrangement', true)).toBe('calc(var(--ui-shell-toolbar-height, 0px) + var(--spacing-sm))')
  })
  it('puts the desktop inspector below the toolbar, with no toolbar outside Shell', () => {
    expect(top('.ui-story-atlas__inspector', false)).toBe('calc(var(--ui-shell-toolbar-height, 0px) + var(--spacing-md))')
  })
  // D-14 (khaos-home docs/plans/2026-12-08-khaotik-ui-g-slices-design.md): on the desktop the
  // banner shares the inspector's top line and stops short of it.
  it('puts the desktop error banner on the inspector\'s top line, short of the inspector', () => {
    expect(top('.ui-story-atlas__feedback', false)).toBe('calc(var(--ui-shell-toolbar-height, 0px) + var(--spacing-md))')
    // Short of the inspector's whole box (its width, padding and 1px border) by --spacing-md,
    // counting the banner's own padding.
    expect(decl('.ui-story-atlas__feedback', false, 'box-sizing')).toBe('border-box')
    expect(decl('.ui-story-atlas__feedback', false, 'max-width')).toBe(
      'min(calc(65ch + 2 * var(--spacing-sm)), calc(100% - var(--ui-story-atlas-inspector-inline-size) - 2 * var(--spacing-md) - 2px - 3 * var(--spacing-md)))')
    // 65ch measures the text line; border-box must not shrink it, so the cap adds the banner's inline padding.
    expect(decl('.ui-story-atlas__feedback', false, 'padding')).toBe('var(--spacing-sm)')
    expect(decl('.ui-story-atlas__inspector', false, 'border')).toMatch(/^1px solid /)
    expect(decl('.ui-story-atlas__inspector', false, 'padding')).toBe('var(--spacing-md)')
  })
  it('declares the inspector\'s width once, and the inspector and the banner both read it', () => {
    const declared = rules(read('StoryAtlas.svelte')).filter((r) => r.declarations.has('--ui-story-atlas-inspector-inline-size'))
    expect(declared).toHaveLength(1)
    expect(declared[0].phone).toBe(false)
    expect(declared[0].selectors).toEqual(['.ui-story-atlas'])
    expect(declared[0].declarations.get('--ui-story-atlas-inspector-inline-size')).toBe('290px')
    expect(decl('.ui-story-atlas__inspector', false, 'width')).toBe('var(--ui-story-atlas-inspector-inline-size)')
    expect(read('StoryAtlas.svelte').match(/\b290px\b/g)).toHaveLength(1)
  })
  // D-14: at phone width the banner sits below the arrangement bar, on its left edge, so the bar's
  // trigger stays reachable while an error shows.
  it('puts the phone-width error banner below the arrangement bar, aligned with it', () => {
    expect(top('.ui-story-atlas__feedback', true)).toBe(
      'calc(var(--ui-shell-toolbar-height, 0px) + var(--spacing-sm) + var(--ui-story-atlas-bar-block-size) + var(--spacing-sm))')
    expect(decl('.ui-story-atlas__feedback', true, 'left')).toBe(decl('.ui-story-atlas__arrangement', true, 'left'))
    expect(decl('.ui-story-atlas__feedback', true, 'left')).toBe('var(--spacing-sm)')
    expect(decl('.ui-story-atlas__feedback', true, 'max-width')).toBe('calc(100% - 2 * var(--spacing-sm))')
    // The max width counts the padding (border-box, from the desktop rule), so a long error
    // keeps the same margin on the right.
    expect(decl('.ui-story-atlas__feedback', false, 'box-sizing')).toBe('border-box')
    expect(decl('.ui-story-atlas__feedback', true, 'box-sizing')).toBeUndefined()
  })
  it('declares the phone bar\'s block size once, and the bar and the banner both read it', () => {
    const declared = rules(read('StoryAtlas.svelte')).filter((r) => r.declarations.has('--ui-story-atlas-bar-block-size'))
    expect(declared).toHaveLength(1)
    expect(declared[0].phone).toBe(true)
    // A container query never matches the container itself, so the property sits on the
    // root's children that hold the bar and the banner, never on .ui-story-atlas.
    expect(declared[0].selectors).not.toContain('.ui-story-atlas')
    expect(declared[0].selectors).toEqual(expect.arrayContaining(['.ui-story-atlas__canvas', '.ui-story-atlas__arrangement']))
    expect(decl('.ui-story-atlas__arrangement', true, 'block-size')).toBe('var(--ui-story-atlas-bar-block-size)')
    expect(decl('.ui-story-atlas__arrangement', true, 'box-sizing')).toBe('border-box')
  })
  it('places the error banner by no literal offset', () => {
    const banner = rules(read('StoryAtlas.svelte')).filter((r) => r.selectors.includes('.ui-story-atlas__feedback'))
    expect(banner.map((r) => r.phone)).toEqual([false, true])
    for (const rule of banner) expect(rule.declarations.get('top')).not.toMatch(/^\d/)
    expect(read('StoryAtlas.svelte')).not.toMatch(/top:\s*80px/)
  })
})
