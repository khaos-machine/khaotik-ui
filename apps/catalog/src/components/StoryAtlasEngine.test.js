import { describe, it, expect } from 'vitest'
import { render, cleanup, screen, within } from '@testing-library/svelte'
import StoryAtlas from '@khaos-machine/khaotik-ui/components/svelte/StoryAtlas.svelte'
import { createLayouts } from '@khaos-machine/khaotik-ui/components/svelte/lib/atlas/layout.js'
import { atlas, missingPaths, recorder } from '../engine-capture.js'
import { ENGINE_OPTIONAL } from '../engine-optional.js'

// Khaos Engine's `GET /v0/stories/{id}/atlas`, captured as src/data/engine-v0/atlas.json
// (Engine 0.11.1). jsdom runs StoryAtlas, its inspector and `lib/atlas/layout.js`; it does not
// run Pixi, so `pixi-atlas.js`'s reads are not recorded here (the helpers in `appearance.js` that
// feed it are tested on captured nodes instead).

const VARIANTS = ['A', 'B', 'C', 'D', 'E']
const LENSES = ['character', 'location']
const firstOf = (kind) => atlas.lenses.all.nodes.find((n) => n.kind === kind)

describe('the Story Atlas reads what Engine sends', () => {
  it('reads only keys the captured atlas holds', () => {
    // The empty-input guard: a run over nothing records nothing and would pass vacuously.
    const picks = ['scene', 'character', 'location'].map(firstOf)
    expect(picks.every(Boolean)).toBe(true)
    const { paths, wrap } = recorder()
    const wrapped = wrap(atlas)
    // F6: the cards render only for a selected node, so each kind is selected in turn.
    for (const node of picks) {
      for (const lens of ['all', ...LENSES, 'scene']) {
        render(StoryAtlas, { props: { atlas: wrapped, lens, selectedRecordId: node.id } })
        cleanup()
      }
    }
    const layouts = createLayouts(wrapped)
    for (const v of VARIANTS) layouts.withSequence(layouts.layout(v, picks[0].id))
    layouts.withSequence(layouts.sequenceLayout())
    for (const kind of LENSES) layouts.contributionLayout(kind)
    expect(paths.size).toBeGreaterThan(0)
    expect(missingPaths([atlas], paths, 'atlas', ENGINE_OPTIONAL)).toEqual([])
  })
})

describe("every arrangement lays out Engine's atlas (M8)", () => {
  const layouts = createLayouts(atlas)
  it.each(VARIANTS)('arrangement %s', (variant) => {
    const graph = layouts.withSequence(layouts.layout(variant, firstOf('character').id))
    expect(graph.nodes.length).toBeGreaterThan(0)
    expect(graph.nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y))).toBe(true)
  })
  it('the scene sequence', () => {
    expect(layouts.withSequence(layouts.sequenceLayout()).nodes).toHaveLength(atlas.lenses.scene.nodes.length)
  })
  it.each(LENSES)('the %s lens', (kind) => {
    expect(layouts.contributionLayout(kind).nodes).toHaveLength(atlas.lenses[kind].nodes.length)
  })
})

const inspector = () => screen.getByRole('complementary', { name: 'Atlas selection' })

describe('no undefined cards (A1)', () => {
  it.each(['scene', 'character', 'location'])('a captured %s renders no "undefined" or "NaN"', (kind) => {
    const node = firstOf(kind)
    expect(node).toBeTruthy()
    render(StoryAtlas, { props: { atlas, selectedRecordId: node.id } })
    expect(inspector().textContent).not.toMatch(/undefined|NaN/)
  })
  it('a captured scene renders no Words or Lines card', () => {
    const node = firstOf('scene')
    expect(node).toBeTruthy()
    render(StoryAtlas, { props: { atlas, selectedRecordId: node.id } })
    const cards = within(inspector())
    expect(cards.queryByText('Words')).toBeNull()
    expect(cards.queryByText('Lines')).toBeNull()
  })
})

describe('speaking scenes (A2)', () => {
  it('labels a captured character\'s card "Speaking scenes"', () => {
    const node = firstOf('character')
    expect(node).toBeTruthy()
    render(StoryAtlas, { props: { atlas, selectedRecordId: node.id } })
    const cards = within(inspector())
    expect(cards.getByText('Speaking scenes')).toBeInTheDocument()
    expect(cards.queryByText('Scenes')).toBeNull()
  })
  it('keeps "Scenes" on a captured place\'s card', () => {
    const node = firstOf('location')
    expect(node).toBeTruthy()
    render(StoryAtlas, { props: { atlas, selectedRecordId: node.id } })
    const cards = within(inspector())
    expect(cards.getByText('Scenes')).toBeInTheDocument()
    expect(cards.queryByText('Speaking scenes')).toBeNull()
  })
})

describe('reasons (A4)', () => {
  it('a captured node with no reasons renders no paragraph', () => {
    const node = firstOf('character')
    expect(node?.reasons).toEqual([])
    render(StoryAtlas, { props: { atlas, selectedRecordId: node.id } })
    expect(inspector().querySelectorAll('p')).toHaveLength(0)
  })
})

// A D62 illustrative atlas: the captured one, with one captured scene's heading blank wherever the
// body carries that node (every lens and every neighbourhood). No captured scene has a blank one.
const blankScene = () => {
  const scene = firstOf('scene')
  const graph = (g) => ({ ...g, nodes: g.nodes.map((n) => (n.id === scene.id ? { ...n, label: '' } : n)) })
  const each = (o) => Object.fromEntries(Object.entries(o).map(([k, g]) => [k, graph(g)]))
  return { scene, data: { ...atlas, lenses: each(atlas.lenses), neighborhoods: each(atlas.neighborhoods) } }
}

describe('a scene with no heading reads "Scene {n}" (m6, A16)', () => {
  it('titles the inspector "Scene {number}"', () => {
    const { scene, data } = blankScene()
    render(StoryAtlas, { props: { atlas: data, selectedRecordId: scene.id } })
    expect(within(inspector()).getByRole('heading', { name: `Scene ${scene.number}` })).toBeInTheDocument()
  })
  it('lists it in a neighbour\'s connections as "{number}." alone', () => {
    const { scene, data } = blankScene()
    const neighbour = atlas.neighborhoods[scene.id].nodes.find((n) => n.id !== scene.id && n.kind !== 'scene')
    expect(neighbour).toBeTruthy()
    render(StoryAtlas, { props: { atlas: data, selectedRecordId: neighbour.id } })
    const entry = within(inspector()).getAllByRole('button').find((b) => b.textContent.trim().startsWith(`${scene.number}.`))
    expect(entry).toBeTruthy()
    expect(entry.textContent.replace(/^\s+/, '')).toBe(`${scene.number}.`)
  })
})

describe("a scene's heading is shown once (m1, A14)", () => {
  it('a captured scene, whose slugline is its label, shows the heading once', () => {
    const node = firstOf('scene')
    expect(node.raw.slugline).toBe(node.label)
    render(StoryAtlas, { props: { atlas, selectedRecordId: node.id } })
    expect(within(inspector()).getAllByText(node.label)).toHaveLength(1)
  })
  it('a D62 scene whose slugline differs from its label shows both', () => {
    const node = firstOf('scene')
    const slugline = `${node.raw.slugline} (CONTINUOUS)`
    const graph = (g) => ({ ...g, nodes: g.nodes.map((n) => (n.id === node.id ? { ...n, raw: { ...n.raw, slugline } } : n)) })
    const data = { ...atlas, lenses: Object.fromEntries(Object.entries(atlas.lenses).map(([k, g]) => [k, graph(g)])) }
    render(StoryAtlas, { props: { atlas: data, selectedRecordId: node.id } })
    expect(within(inspector()).getByText(node.label)).toBeInTheDocument()
    expect(within(inspector()).getByText(slugline)).toBeInTheDocument()
  })
})

// A5 (PA-3, "Use the draft (Recommended)"): an atlas with nothing in it says why, in the product's
// words, never "Atlas nodes" or "Import a screenplay". A D62 atlas: Engine's shape, every list empty.
const noGraph = { nodes: [], edges: [] }
const emptyAtlas = { ...atlas, lenses: { all: noGraph, character: noGraph, location: noGraph, scene: noGraph }, neighborhoods: {}, locationGroups: [] }
const expectEmptyState = (container) => {
  expect(screen.getByText('Nothing to map yet')).toBeInTheDocument()
  expect(screen.getByText('The atlas fills in once the script is extracted.')).toBeInTheDocument()
  expect(container.textContent).not.toMatch(/Atlas nodes|Import a screenplay/)
  expect(container.querySelector('[data-ui-id="story.atlas.canvas"]')).toBeNull()
}

describe('an empty atlas says why (A5)', () => {
  it('an atlas with no nodes shows the empty state, not a canvas', () => {
    const { container } = render(StoryAtlas, { props: { atlas: emptyAtlas } })
    expectEmptyState(container)
  })
  it('no atlas shows the same empty state', () => {
    const { container } = render(StoryAtlas, { props: { atlas: null } })
    expectEmptyState(container)
  })
  it('an atlas with nodes keeps its canvas while it is read again', () => {
    const { container } = render(StoryAtlas, { props: { atlas, refreshing: true } })
    expect(container.querySelector('[data-ui-id="story.atlas.canvas"]')).not.toBeNull()
    expect(screen.queryByText('Reading your story…')).toBeNull()
  })
  it('an empty atlas being read says so, and no empty state', () => {
    render(StoryAtlas, { props: { atlas: emptyAtlas, refreshing: true } })
    expect(screen.getByText('Reading your story…')).toBeInTheDocument()
    expect(screen.queryByText('Nothing to map yet')).toBeNull()
  })
  it('an empty atlas that could not be read shows the error, and no empty state', () => {
    render(StoryAtlas, { props: { atlas: emptyAtlas, error: 'The story could not be read.' } })
    expect(screen.getByRole('alert')).toHaveTextContent('The story could not be read.')
    expect(screen.queryByText('Nothing to map yet')).toBeNull()
  })
})
