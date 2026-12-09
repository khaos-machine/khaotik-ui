import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/svelte'
import { tick } from 'svelte'
import StoryAtlas from '@khaos-machine/khaotik-ui/components/svelte/StoryAtlas.svelte'
import { stateLabel } from '@khaos-machine/khaotik-ui/components/svelte/lib/atlas/appearance.js'
import { atlas } from '../engine-capture.js'

// What StoryAtlas shows from the canvas's callbacks, over Khaos Engine's captured atlas
// (src/data/engine-v0/atlas.json, Engine 0.11.2). Pixi does not run in jsdom, so `createAtlas` is
// mocked at the path StoryAtlasCanvas imports, and its callbacks are driven by hand.
const canvas = vi.hoisted(() => ({ callbacks: /** @type {any} */ (null) }))
vi.mock('@khaos-machine/khaotik-ui/components/svelte/lib/atlas/pixi-atlas.js', () => ({
  createAtlas: vi.fn(async (_host, callbacks) => {
    canvas.callbacks = callbacks
    return { update() {}, setActive() {}, destroy() {}, zoom() {}, fit() {}, focus() {} }
  }),
}))
const { createAtlas } = await import('@khaos-machine/khaotik-ui/components/svelte/lib/atlas/pixi-atlas.js')

beforeEach(() => {
  canvas.callbacks = null
  vi.mocked(createAtlas).mockClear()
})

const firstOf = (kind) => atlas.lenses.all.nodes.find((n) => n.kind === kind)
/** A D62 illustrative atlas: the captured one, with one captured node's fields set. */
const withNode = (id, patch) => {
  const lens = (g) => ({ ...g, nodes: g.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) })
  return { ...atlas, lenses: Object.fromEntries(Object.entries(atlas.lenses).map(([k, g]) => [k, lens(g)])) }
}

/** Renders the atlas, hovers `node` through the canvas's own callback, and returns the chip. */
async function hover(props, node) {
  render(StoryAtlas, { props })
  await tick()
  expect(createAtlas).toHaveBeenCalled()
  canvas.callbacks.onHover(node.id)
  await tick()
  const chip = screen.queryByRole('status')
  expect(chip).not.toBeNull()
  expect(chip.textContent).toContain(node.label)
  return chip
}
const inspector = () => screen.getByRole('complementary', { name: 'Atlas selection' })

describe("a character's or place's unknown state is not shown (A3)", () => {
  it.each(['character', 'location'])('a captured %s shows no state in its hover chip', async (kind) => {
    const node = firstOf(kind)
    expect(node?.state).toBe('unknown')
    const chip = await hover({ atlas }, node)
    expect(chip.textContent).not.toContain(stateLabel.unknown)
  })
  it.each(['character', 'location'])('a captured %s shows no state pill when selected', (kind) => {
    const node = firstOf(kind)
    expect(node?.state).toBe('unknown')
    render(StoryAtlas, { props: { atlas, selectedRecordId: node.id } })
    expect(within(inspector()).queryByText(stateLabel.unknown)).toBeNull()
  })
})

describe('a known state is shown on every kind (A3 guards)', () => {
  const cases = [
    ...['current', 'missing', 'failed', 'unknown'].map((state) => ['scene', state]),
    ...['current', 'failed'].flatMap((state) => [['character', state], ['location', state]]),
  ]
  it.each(cases)('a D62 %s with state %s shows it in its pill and its chip', async (kind, state) => {
    const node = { ...firstOf(kind), state }
    const data = withNode(node.id, { state })
    const chip = await hover({ atlas: data }, node)
    expect(chip.textContent).toContain(stateLabel[state])
    render(StoryAtlas, { props: { atlas: data, selectedRecordId: node.id } })
    expect(within(screen.getAllByRole('complementary', { name: 'Atlas selection' }).at(-1)).getByText(stateLabel[state])).toBeInTheDocument()
  })
})

const edgeOf = (lens, kind) => atlas.lenses[lens].edges.find((e) => (kind ? e.kind === kind : !['Shared scenes', 'Next scene'].includes(e.kind)))
const nameOf = (id) => atlas.lenses.all.nodes.find((n) => n.id === id).label

/** Renders the atlas under `lens`, chooses `edge` through the canvas's own callback, and returns the panel. */
async function choose(lens, edge) {
  render(StoryAtlas, { props: { atlas, lens } })
  await tick()
  expect(createAtlas).toHaveBeenCalled()
  canvas.callbacks.onSelectEdge(edge)
  await tick()
  return within(inspector())
}

describe('a connection shows the evidence Engine sends (C1)', () => {
  it('khaos-engine #196: a captured "Shared scenes" edge shows its label and both ends, with no evidence', async () => {
    const edge = edgeOf('character', 'Shared scenes')
    expect(edge).toBeTruthy()
    const panel = await choose('character', edge)
    expect(panel.getByText('Shared scenes')).toBeInTheDocument()
    expect(panel.getByRole('button', { name: nameOf(edge.source) })).toBeInTheDocument()
    expect(panel.getByRole('button', { name: nameOf(edge.target) })).toBeInTheDocument()
    expect(panel.queryByText(edge.evidence)).toBeNull()
  })
  it.each([
    ['a captured "Next scene" edge', 'scene', 'Next scene'],
    ['a captured relation edge', 'character', undefined],
  ])('khaos-engine #196: %s keeps its evidence as Engine sends it', async (_, lens, kind) => {
    const edge = edgeOf(lens, kind)
    expect(edge).toBeTruthy()
    const panel = await choose(lens, edge)
    expect(panel.getByText(edge.evidence)).toBeInTheDocument()
  })
})

// K's m6 ruling, "Yes, "Scene {n}" (Recommended)", wherever a scene's name shows. A D62 scene: the
// first captured one, with its heading blank.
describe('a scene with no heading reads "Scene {n}" in the chip and a connection (m6)', () => {
  const scene = firstOf('scene')
  const blank = withNode(scene.id, { label: '' })
  it('the hover chip names it "Scene {number}"', async () => {
    render(StoryAtlas, { props: { atlas: blank } })
    await tick()
    canvas.callbacks.onHover(scene.id)
    await tick()
    expect(screen.getByRole('status')).toHaveTextContent(`Scene ${scene.number}`)
  })
  it('a connection names its end "Scene {number}"', async () => {
    const edge = atlas.lenses.scene.edges.find((e) => e.source === scene.id)
    expect(edge).toBeTruthy()
    render(StoryAtlas, { props: { atlas: blank, lens: 'scene' } })
    await tick()
    canvas.callbacks.onSelectEdge(edge)
    await tick()
    expect(within(inspector()).getByRole('button', { name: `Scene ${scene.number}` })).toBeInTheDocument()
  })
})
