import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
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
