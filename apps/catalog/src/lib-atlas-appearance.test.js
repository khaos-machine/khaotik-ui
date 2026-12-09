import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as appearance from '@khaos-machine/khaotik-ui/components/svelte/lib/atlas/appearance.js'
import { atlas } from './engine-capture.js'

const { kindHues, outline } = appearance

// Records the one drawing call an outline makes.
const recorder = () => {
  const calls = []
  const g = new Proxy({}, { get: (_, name) => (...args) => (calls.push([name, ...args]), g) })
  return { g, calls }
}

describe('Atlas node outlines', () => {
  it('draws a character as a circle, a place as a diamond and a scene as a square', () => {
    const shapes = Object.fromEntries(['character', 'location', 'scene'].map((kind) => {
      const { g, calls } = recorder()
      outline(g, kind, 20)
      return [kind, calls[0][0]]
    }))
    expect(shapes).toEqual({ character: 'circle', location: 'poly', scene: 'roundRect' })
  })

  it('tints every kind with its own hue', () => {
    expect(new Set(Object.values(kindHues)).size).toBe(Object.keys(kindHues).length)
  })
})

// Khaos Engine's atlas (src/data/engine-v0/atlas.json, Engine 0.11.2). A character's
// `scene_count` counts only the scenes where it speaks (PA-1, A2).
const captured = (kind) => atlas.lenses.all.nodes.find((n) => n.kind === kind)
const character = captured('character')
const location = captured('location')
const scene = captured('scene')
// D62 illustrative rows, each a captured node with one field set.
const withCount = (node, scene_count) => ({ ...node, raw: { ...node.raw, scene_count } })

describe('the scene-count caption (A2)', () => {
  it('reads "speaking scenes" for a captured character', () => {
    expect(character).toBeTruthy()
    const n = character.raw.scene_count
    expect(appearance.sceneCountCaption(character)).toBe(n === 1 ? '1 speaking scene' : `${n} speaking scenes`)
    expect(appearance.sceneCountCaption(withCount(character, 30))).toBe('30 speaking scenes')
    expect(appearance.sceneCountCaption(withCount(character, 1))).toBe('1 speaking scene')
    expect(appearance.sceneCountCaption(withCount(character, 0))).toBe('0 speaking scenes')
  })
  it('keeps "scenes" for a captured place', () => {
    expect(location).toBeTruthy()
    expect(appearance.sceneCountCaption(withCount(location, 11))).toBe('11 scenes')
    expect(appearance.sceneCountCaption(withCount(location, 1))).toBe('1 scene')
  })
})

describe("a node's accessible title (A2, A3)", () => {
  it('names a captured character\'s speaking scenes, with no unknown state', () => {
    const n = character.raw.scene_count
    expect(appearance.nodeTitle(character)).toBe(`character: ${character.label}. ${n} speaking scene${n === 1 ? '' : 's'}.`)
  })
  it('names a captured place\'s scenes, with no unknown state', () => {
    const n = location.raw.scene_count
    expect(appearance.nodeTitle(location)).toBe(`location: ${location.label}. ${n} scene${n === 1 ? '' : 's'}.`)
  })
  it('names a captured scene by its number and state', () => {
    expect(scene).toBeTruthy()
    expect(appearance.nodeTitle(scene)).toBe(`scene: ${scene.label}. Scene ${scene.number}. Analysis current`)
    expect(appearance.nodeTitle({ ...scene, state: 'unknown' })).toBe(`scene: ${scene.label}. Scene ${scene.number}. State unavailable`)
  })
  it('keeps a character\'s state when it is known (D62)', () => {
    expect(appearance.nodeTitle({ ...character, state: 'failed' })).toMatch(/speaking scenes?\. Analysis failed$/)
  })
})

describe('the canvas takes its caption and title from the helpers', () => {
  const src = readFileSync(join(import.meta.dirname, '../../..', 'components/svelte/lib/atlas/pixi-atlas.js'), 'utf8')
  it("assigns every node's accessible title through nodeTitle", () => {
    // A node's group, as built and as update() refreshes it; a cluster frame's title is not a node's.
    const sites = [...src.matchAll(/\bgroup\.accessibleTitle\s*=\s*([^\n]+)/g)].map((m) => m[1])
    expect(sites).toHaveLength(2)
    for (const rhs of sites) expect(rhs).toMatch(/^nodeTitle\(/)
  })
  it('writes every count caption through sceneCountCaption', () => {
    expect(src).not.toMatch(/'scene' : 'scenes'/)
    expect(src.match(/sceneCountCaption\(/g)).toHaveLength(2)
  })
})

describe('a blank scene label reads "Scene {n}" (m6)', () => {
  it('displayLabel names a D62 scene with no heading by its number', () => {
    expect(appearance.displayLabel({ ...scene, label: '' })).toBe(`Scene ${scene.number}`)
    expect(appearance.displayLabel({ ...scene, label: null })).toBe(`Scene ${scene.number}`)
  })
  it('displayLabel keeps a captured label', () => {
    expect(appearance.displayLabel(scene)).toBe(scene.label)
    expect(appearance.displayLabel(character)).toBe(character.label)
  })
  it('the title names a D62 scene with no heading by its number', () => {
    expect(appearance.nodeTitle({ ...scene, label: '' })).toBe(`scene: Scene ${scene.number}. Scene ${scene.number}. Analysis current`)
  })
  it('the canvas draws each node\'s name through displayLabel', () => {
    const src = readFileSync(join(import.meta.dirname, '../../..', 'components/svelte/lib/atlas/pixi-atlas.js'), 'utf8')
    expect(src).toMatch(/compactLabel\(displayLabel\(r\.node\)/)
    expect(src).toMatch(/text: displayLabel\(node\),/)
    expect(src).not.toMatch(/\bnode\.label\b/)
  })
})

describe("a connection's accessible title (m6)", () => {
  const edge = atlas.lenses.all.edges.find((e) => e.source === scene.id)
  const to = atlas.lenses.all.nodes.find((n) => n.id === edge?.target)
  it('names both ends and the kind', () => {
    expect(to).toBeTruthy()
    expect(appearance.edgeTitle(edge, scene, to)).toBe(`Connection: ${scene.label} to ${to.label}, ${edge.kind}`)
  })
  it('names a D62 scene with no heading "Scene {number}"', () => {
    expect(appearance.edgeTitle(edge, { ...scene, label: '' }, to)).toBe(`Connection: Scene ${scene.number} to ${to.label}, ${edge.kind}`)
  })
  it('the canvas titles every connection through edgeTitle', () => {
    const src = readFileSync(join(import.meta.dirname, '../../..', 'components/svelte/lib/atlas/edges.js'), 'utf8')
    const sites = [...src.matchAll(/accessibleTitle\s*=\s*([^\n]+)/g)].map((m) => m[1])
    expect(sites).toHaveLength(1)
    expect(sites[0]).toMatch(/^edgeTitle\(/)
  })
})
