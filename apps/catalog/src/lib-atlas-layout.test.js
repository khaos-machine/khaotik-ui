// Moved from Khaos App's src/ui/atlas/layout.test.ts (catalog app-coverage plan, T7), assertions unchanged.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as layout from '@khaos-machine/khaotik-ui/components/svelte/lib/atlas/layout.js'
import { atlas as captured } from './engine-capture.js'

const { createLayouts } = layout
const character = {
  id: 'character_a',
  kind: 'character',
  label: 'A',
  number: 0,
  state: 'missing',
  reasons: [],
  raw: {
    scene_count: 0,
    dialogue_lines: 0,
    word_count: 0,
    line_count: 0,
    slugline: '',
    content: '',
    kind: '',
    aliases: [],
  },
}
const empty = { nodes: [], edges: [] }
const atlas = {
  schemaVersion: 1,
  lenses: {
    all: { nodes: [character], edges: [] },
    character: { nodes: [character], edges: [] },
    location: empty,
    scene: empty,
  },
  neighborhoods: { character_a: { nodes: [character], edges: [] } },
  locationGroups: [{ id: 'unplaced', label: 'No linked location', memberIds: ['character_a'] }],
}
describe('Atlas geometry on small stories', () => {
  it('positions an isolated character in every arrangement', () => {
    const layouts = createLayouts(atlas)
    for (const variant of ['A', 'B', 'C', 'D', 'E']) {
      const graph = layouts.layout(variant, character.id)
      expect(graph.nodes).toHaveLength(1)
      expect(
        graph.nodes.every(
          (n) => Number.isFinite(n.x) && Number.isFinite(n.y),
        ),
      ).toBe(true)
      expect(Number.isFinite(graph.width) && graph.width > 0).toBe(true)
    }
  })
  it('keeps an empty lens finite', () => {
    const graph = createLayouts(atlas).contributionLayout('location')
    expect(graph.nodes).toEqual([])
    expect(Number.isFinite(graph.width) && graph.width > 0).toBe(true)
  })
})

// Frame ruling (g): a node's size is its own scene count over a fixed cap, the atlas keeps
// Engine's node order, and labels are kept by that order, never by a measure. Over Khaos Engine's
// captured atlas (src/data/engine-v0/atlas.json, Engine 0.11.1).
const ids = (nodes) => nodes.map((n) => n.id)
const sizes = (a) => Object.fromEntries(createLayouts(a).nodes.map((n) => [n.id, n.size]))
/** The captured atlas with every node's `scene_count` replaced by `count(node, index)`. */
const recount = (count) => {
  const lens = (g) => ({ ...g, nodes: g.nodes.map((n, i) => ({ ...n, raw: { ...n.raw, scene_count: count(n, i) } })) })
  return { ...captured, lenses: Object.fromEntries(Object.entries(captured.lenses).map(([k, g]) => [k, lens(g)])) }
}
/** A D62 node: the first captured node of `kind`, as a new node with `scene_count`. */
const added = (kind, scene_count) => {
  const base = captured.lenses.all.nodes.find((n) => n.kind === kind)
  const node = { ...base, id: `${base.id}_d62`, raw: { ...base.raw, scene_count } }
  const add = (g) => ({ ...g, nodes: [...g.nodes, node] })
  return { ...captured, lenses: { ...captured.lenses, all: add(captured.lenses.all), [kind]: add(captured.lenses[kind]) } }
}
const sizeAt = (kind, scene_count) => sizes(added(kind, scene_count))[`${captured.lenses.all.nodes.find((n) => n.kind === kind).id}_d62`]

describe('a node is sized by its own count, on a fixed cap (g)', () => {
  it("a node's size does not change when another node's count grows", () => {
    const [first, second] = captured.lenses.character.nodes
    const before = sizes(captured)[second.id]
    const after = sizes(recount((n) => (n.id === first.id ? 500 : n.raw.scene_count)))[second.id]
    expect(after).toBe(before)
  })
  it('A12: adding a D62 node at 60 leaves every other size unchanged', () => {
    for (const kind of ['character', 'location']) {
      const before = sizes(captured)
      const after = sizes(added(kind, 60))
      for (const id of Object.keys(before)) expect(after[id]).toBe(before[id])
    }
  })
  it('caps a character at 24 and a place at 12, and starts every kind at 64', () => {
    expect(sizeAt('character', 24)).toBe(210)
    expect(sizeAt('character', 30)).toBe(210)
    expect(sizeAt('location', 12)).toBe(210)
    expect(sizeAt('character', 0)).toBe(64)
    expect(sizeAt('location', 0)).toBe(64)
  })
  it('M6c: nodes at 1, 2, 5 and 11 draw at least 6px apart, in turn, even at the all lens\'s 0.7', () => {
    for (const kind of ['character', 'location']) {
      const at = [1, 2, 5, 11].map((n) => sizeAt(kind, n) * 0.7)
      for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(6)
    }
  })
  it('keeps a scene at 66', () => {
    const scene = captured.lenses.all.nodes.find((n) => n.kind === 'scene')
    expect(sizes(captured)[scene.id]).toBe(66)
  })
})

describe("the atlas keeps Engine's node order (g)", () => {
  it.each(['character', 'location'])("the %s lens places its nodes in the lens's order", (kind) => {
    expect(ids(createLayouts(captured).contributionLayout(kind).nodes)).toEqual(ids(captured.lenses[kind].nodes))
  })
  it.each(['character', 'location'])('A13: reversing the %s counts leaves the placement order unchanged', (kind) => {
    const n = captured.lenses[kind].nodes.length
    const reversed = recount((_, i) => n - i)
    const ascending = recount((_, i) => i)
    expect(ids(createLayouts(reversed).contributionLayout(kind).nodes)).toEqual(ids(createLayouts(ascending).contributionLayout(kind).nodes))
  })
  it("the constellation places nodes in lens all's order", () => {
    expect(ids(createLayouts(captured).layout('A').nodes)).toEqual(ids(captured.lenses.all.nodes))
  })
  it("gives each node its index in its lens's nodes", () => {
    const layouts = createLayouts(captured)
    expect(layouts.nodes.map((n) => n.order)).toEqual(captured.lenses.all.nodes.map((_, i) => i))
    expect(layouts.contributionLayout('location').nodes.map((n) => n.order)).toEqual(captured.lenses.location.nodes.map((_, i) => i))
  })
  it('A13a: neither layout.js nor thinLabels compares two nodes by scene_count', () => {
    const root = join(import.meta.dirname, '../../..', 'components/svelte/lib/atlas')
    const layoutSrc = readFileSync(join(root, 'layout.js'), 'utf8')
    const pixi = readFileSync(join(root, 'pixi-atlas.js'), 'utf8')
    const thin = pixi.slice(pixi.indexOf('function thinLabels'), pixi.indexOf('function paintPortrait'))
    expect(thin).toContain('thinLabels')
    // A comparator reads two nodes' counts in one expression; min(scene_count, CAP) reads one.
    for (const line of [...layoutSrc.split('\n'), ...thin.split('\n')]) expect(line.match(/scene_count/g)?.length ?? 0).toBeLessThan(2)
    expect(layoutSrc).not.toMatch(/nodeSize\(b\)\s*-\s*nodeSize\(a\)/)
  })
})

// Boxes in world units, `{l, r, t, b}`; a count sits under its name.
const box = (l, t, w, h) => ({ l, r: l + w, t, b: t + h })
const entry = (order, x, y, { pinned = false, count = true } = {}) => ({
  pinned,
  order,
  nameBox: box(x, y, 60, 16),
  countBox: count ? box(x, y + 16, 90, 14) : null,
})
const overlaps = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t

describe('keepLabels: Engine order first, and a count gives way before its name (g, M7)', () => {
  it('of two colliding unpinned names, the lower order keeps its name', () => {
    const kept = layout.keepLabels([entry(1, 0, 0), entry(0, 10, 0)])
    expect(kept.map((k) => k.name)).toEqual([false, true])
  })
  it('a pinned entry keeps its name and count, whatever its order', () => {
    const kept = layout.keepLabels([entry(0, 0, 0), entry(5, 10, 0, { pinned: true })])
    expect(kept[1]).toEqual({ name: true, count: true })
    expect(kept[0].name).toBe(false)
  })
  it("hides a count, not its name, when only the count collides (9c)", () => {
    // The second name sits clear of the first; its count runs under the first's name row's count.
    const kept = layout.keepLabels([entry(0, 0, 0), entry(1, 70, 0)])
    expect(kept[1]).toEqual({ name: true, count: false })
  })
  it('hides a name only when the name alone collides', () => {
    const kept = layout.keepLabels([entry(0, 0, 0), entry(1, 30, 4)])
    expect(kept[1]).toEqual({ name: false, count: false })
  })
  it('an entry with no count keeps its name when it fits', () => {
    expect(layout.keepLabels([entry(0, 0, 0, { count: false })])).toEqual([{ name: true, count: false }])
  })
  it('A8b: no count without its name, and every hidden name collides with a label kept before it', () => {
    const entries = Array.from({ length: 24 }, (_, i) => entry(i, (i * 37) % 200, Math.floor(i / 3) * 12))
    const kept = layout.keepLabels(entries)
    const rank = entries.map((_, i) => i).sort((a, b) => entries[a].order - entries[b].order)
    for (const [i, k] of kept.entries()) if (k.count) expect(k.name).toBe(true)
    for (const i of rank) {
      if (kept[i].name) continue
      const before = rank.slice(0, rank.indexOf(i)).filter((j) => kept[j].name)
      const boxes = before.flatMap((j) => [entries[j].nameBox, ...(kept[j].count ? [entries[j].countBox] : [])])
      expect(boxes.some((b) => overlaps(entries[i].nameBox, b))).toBe(true)
    }
    expect(kept.some((k) => k.name && !k.count)).toBe(true)
  })
})

describe('keepLabels keeps every pinned label (F1)', () => {
  it('two colliding pinned entries, the selection and the hovered node, both keep name and count', () => {
    const kept = layout.keepLabels([entry(0, 0, 0, { pinned: true }), entry(1, 10, 0, { pinned: true })])
    expect(kept).toEqual([{ name: true, count: true }, { name: true, count: true }])
  })
})

// N2: the labels kept depend on Engine's order and the geometry alone, never on a node's count.
// labelEntries builds keepLabels' input from the canvas's records; here the records are the
// captured character lens, packed tight so the labels collide, with fixed text sizes.
describe("labelEntries orders labels by Engine's order, never by scene_count (g)", () => {
  const nodes = createLayouts(captured).contributionLayout('character').nodes
  const records = (counts) =>
    nodes.map((node, i) => ({
      node: { ...node, raw: { ...node.raw, scene_count: counts[i] } },
      group: { x: (i % 6) * 30, y: Math.floor(i / 6) * 20 },
      label: { y: 0, width: 60, height: 16, visible: true },
      count: { y: 16, width: 90, height: 14, visible: true },
    }))
  const keptFor = (counts, isPinned = () => false) => layout.keepLabels(layout.labelEntries(records(counts), { isPinned, gap: 2 }))
  const captureCounts = nodes.map((n) => n.raw.scene_count)
  it('keeps the same labels when the counts are reversed or permuted', () => {
    const base = keptFor(captureCounts)
    expect(base.some((k) => !k.name)).toBe(true)
    expect(base.some((k) => k.name && !k.count)).toBe(true)
    expect(keptFor(captureCounts.toReversed())).toEqual(base)
    expect(keptFor(captureCounts.map((_, i) => (i * 7) % 31))).toEqual(base)
  })
  it("gives each entry its node's order, and its pin", () => {
    const entries = layout.labelEntries(records(captureCounts), { isPinned: (r) => r.node.id === nodes[3].id, gap: 2 })
    expect(entries.map((e) => e.order)).toEqual(nodes.map((_, i) => i))
    expect(entries.map((e) => e.pinned)).toEqual(nodes.map((_, i) => i === 3))
  })
  it('gives a hidden count no box', () => {
    const r = records(captureCounts).slice(0, 1)
    r[0].count.visible = false
    expect(layout.labelEntries(r, { isPinned: () => false, gap: 2 })[0].countBox).toBeNull()
  })
})

// N2's call site: Pixi does not run in jsdom, so a source read pins that thinLabels hands
// keepLabels only what labelEntries builds, and builds no entry, box or order of its own.
describe('thinLabels builds its entries only through labelEntries (N2)', () => {
  const pixi = readFileSync(join(import.meta.dirname, '../../..', 'components/svelte/lib/atlas/pixi-atlas.js'), 'utf8')
  const thin = pixi.slice(pixi.indexOf('function thinLabels'), pixi.indexOf('function paintPortrait'))
  it('passes keepLabels the entries labelEntries returns', () => {
    expect(thin).toContain('function thinLabels')
    expect(thin).toMatch(/const entries = labelEntries\(shown, /)
    expect(thin.match(/keepLabels\(([^)]*)\)/)?.[1]).toBe('entries')
  })
  it('builds no entry of its own', () => {
    expect(thin).not.toMatch(/\bnameBox\b|\bcountBox\b|\border\s*:|scene_count/)
  })
})
