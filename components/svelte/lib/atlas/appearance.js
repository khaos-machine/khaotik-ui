// Story Atlas: moved from Khaos App's src/ui/atlas/appearance.js (catalog app-coverage plan, T7).
export const icons = { character: 'user', location: 'map-pin', scene: 'film-slate' }
export const tones = {
  current: 'success',
  stale: 'warning',
  missing: 'neutral',
  failed: 'danger',
  running: 'info',
  unknown: 'neutral',
}
export const stateLabel = {
  current: 'Analysis current',
  stale: 'Analysis stale',
  missing: 'Analysis missing',
  failed: 'Analysis failed',
  running: 'Analysis running',
  unknown: 'State unavailable',
}
export const nodeSize = (node) => node.size ?? 66

/**
 * Whether a node's state is shown (PA-2, A3). Khaos Engine sends `unknown` for every character and
 * place, which says nothing, so it is hidden for those kinds; a scene shows every state.
 */
export const showsState = (node) => node.kind === 'scene' || node.state !== 'unknown'

/**
 * A node's scene count as its caption reads it (PA-1, A2). A character's `scene_count` counts only
 * the scenes where it speaks, so it reads "speaking scenes"; any other kind reads "scenes".
 */
export function sceneCountCaption(node) {
  const n = node.raw.scene_count
  const noun = node.kind === 'character' ? 'speaking scene' : 'scene'
  return `${n} ${noun}${n === 1 ? '' : 's'}`
}

/** A node's name as shown. A scene with no heading reads "Scene {number}" (m6). */
export const displayLabel = (node) => (node.kind === 'scene' && !node.label ? `Scene ${node.number}` : node.label)

/** A connection's accessible title on the canvas: its two ends, named as shown, and its kind. */
export const edgeTitle = (edge, from, to) => `Connection: ${displayLabel(from)} to ${displayLabel(to)}, ${edge.kind}`

/** A node's accessible title on the canvas: what it is, its count or number, and its state when shown. */
export function nodeTitle(node) {
  const measure = node.kind === 'scene' ? `Scene ${node.number}` : sceneCountCaption(node)
  const state = showsState(node) ? ` ${stateLabel[node.state] ?? node.state}` : ''
  return `${node.kind}: ${displayLabel(node)}. ${measure}.${state}`
}
// Each kind's hue, mixed lightly into the node's fill so a type reads at a glance. Not a tone:
// tones carry analysis state, which the selected rim shows.
export const kindHues = { character: '--blue-200', location: '--violet-150', scene: '--orange-450' }
export const kindTint = 0.18

/** Draws a node's outline: a character is a circle, a place a diamond, a scene a square. */
export function outline(g, kind, radius) {
  if (kind === 'scene') {
    const half = radius * 0.75
    return g.roundRect(-half, -half, half * 2, half * 2, half * 0.2)
  }
  if (kind === 'location') {
    const tip = radius * 1.2
    return g.poly([0, -tip, tip, 0, 0, tip, -tip, 0])
  }
  return g.circle(0, 0, radius)
}

export const edgeKey = edge => edge ? `${edge.source}:${edge.target}:${edge.kind}` : ""
