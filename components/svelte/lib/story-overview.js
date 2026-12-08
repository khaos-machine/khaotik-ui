// The story-wide analyses' closed label maps and the reads the Overview's three panes share.
// Pure. Every map but INCOMPLETE is closed: a value outside it fails its section rather than
// printing raw (khaos.machine docs/designs/2026-10-24-stage3-analysis-display.md, item 4).
// INCOMPLETE is open because the protocol says an unknown name is shown as sent; see it below.

import { namesById } from './analysis-labels.js'

/**
 * A value the engine sends with where it came from.
 * @typedef {{ value: any, source: 'llm' | 'deterministic' | 'derived' | 'none', confidence: string, model?: string, evidence?: readonly { ref: string, citation: string }[] }} Sourced
 */

/**
 * One section's read.
 * @template T
 * @typedef {{ kind: 'loading' } | { kind: 'missing', reason?: string } | { kind: 'failed', message: string } | { kind: 'loaded', data: T }} SectionRead
 */

/** @typedef {{ sceneId: string, name: string, turn: string }} TurnPoint */

/**
 * KSPD go/kspdprotocol/v0.136.1 schemas/KSPD/analysis/structure.schema.json:432 ($defs.act).
 * Indices are zero-based and endIndex is inclusive; fraction is the share of story words.
 * @typedef {{ name: string, startIndex: number, endIndex: number, fraction: number }} StructureAct
 */

/**
 * A place in the story where it turns. KSPD go/kspdprotocol/v0.136.1
 * schemas/KSPD/analysis/structure.schema.json:193 ($defs.inflectionPoint): index is zero-based
 * story order, position the share of the story's words before the scene, and strength only
 * bounded below (:217).
 * @typedef {{ sceneId: string, index: number, position: number, strength: number, contributors: readonly { thread: string, ref: string, weight: number, kind: string }[] }} InflectionPoint
 */

/**
 * KSPD go/kspdprotocol/v0.136.1 schemas/KSPD/analysis/structure.schema.json: a lens's score and p are
 * absent when not scored (:371, :379); names.points is optional (:387). profile is required (:10)
 * and read as optional, so a read without it still renders.
 * A lens carries its beats as used (:330) and, when scored, its excess over the rotation null (:377).
 * As Khaos Engine serves it: the `structure` entry's `analysis` in `GET /v0/stories/{id}/analysis`
 * (Engine 0.4.0). Who named the turns is that entry's `madeBy`, beside it rather than in it.
 * @typedef {{ fit: { outcome: string, reason: string, primary?: string, lenses: readonly { id: string, beats?: readonly { name: string, position: number }[], score?: number, excess?: number, p?: number }[] }, names?: { state: string, points?: readonly TurnPoint[] }, profile?: { scenes: readonly InflectionPoint[] }, acts?: readonly StructureAct[] }} StoryStructure
 */

/**
 * A turn on the story timeline: where it falls (0–1), its height against the story's strongest
 * turn (0–1], the named point it stands for by index, -1 and no name when it is not named, and
 * whether it is one of the big turns the chart names.
 * @typedef {{ sceneId: string, position: number, height: number, point: number, name: string | null, label: boolean }} TimelineTurn
 */

/** How many of the strongest turns the timeline names (operator, 2026-11-10: "Where my big turns are"). */
const BIG_TURNS = 4

/**
 * The structure lenses' names. Open: the lens catalog can grow, so an id missing here is shown as
 * sent rather than failing the timeline.
 * @type {Readonly<Record<string, string>>}
 */
export const LENSES = { 'three-act': 'Three-Act Structure', 'story-spine': 'Story Spine', 'heros-journey': "Hero's Journey", 'save-the-cat': 'Save the Cat' }

/** @param {string} id */
export const lensName = (id) => (Object.hasOwn(LENSES, id) ? LENSES[id] : id)

/**
 * KSPD go/kspdprotocol/v0.136.1 schemas/KSPD/coverage-report.schema.json:391 ($defs.measuredStructure).
 * document is absent when not-measured.
 * @typedef {{ outcome: string, reason: string, document?: string }} MeasuredStructure
 */

/** @typedef {{ logline: Sourced, synopsis: Sourced }} StoryPremise */

/**
 * KSPD go/kspdprotocol/v0.136.1 schemas/KSPD/coverage-report.schema.json:379, :422.
 * Only name is required in actSummary; absent measures must stay absent.
 * @typedef {{ name: string, percentage?: number, sceneCount?: number, durationMs?: number }} CoverageAct
 */

/**
 * KSPD go/kspdprotocol/v0.136.1 schemas/KSPD/coverage-report.schema.json:61, :450 ($defs.sceneCard).
 * @typedef {{ index?: number, slugline: string, summary: Omit<Sourced, 'value'> & { value: string }, narrativeRole: Omit<Sourced, 'value'> & { value: string }, characters?: readonly string[], durationMs: Omit<Sourced, 'value'> & { value: number } }} CoverageScene
 */

/**
 * The coverage fields these panes render. Optional acts and scenes are schema projections;
 * existing reports without them continue to render their other results.
 * @typedef {Object} StoryCoverage
 * @property {string} [generatedAt]
 * @property {Sourced} logline
 * @property {Sourced} synopsis
 * @property {Sourced} genre
 * @property {Sourced} tone
 * @property {{ verdict: Sourced, dimensions?: readonly { name: string, score: Sourced, summary?: Sourced }[] }} rubric Only verdict is required (:312).
 * @property {{ estimatedRuntimeMs: Sourced, pageCount: Sourced, sceneCount: Sourced, measured?: MeasuredStructure, pacingNotes?: Sourced, acts?: readonly CoverageAct[] }} structure measured is required by KSPD but read as optional, so older reports still render.
 * @property {readonly CoverageScene[]} [scenes]
 * @property {readonly { name: string, importance: Sourced, arcSummary: Sourced, dialogueWeight: Sourced, sceneCount?: number, strengths: Sourced, concerns: Sourced }[]} [characters]
 * @property {{ uniqueLocations?: number, castSize?: number, speakingRoles?: number, complexityTier: Sourced, productionFlags: { containedLocationPct: Sourced, extrasOrCrowdScenes: boolean, actionHeavyScenes: boolean, vfxOrStuntsSignals: boolean, periodSetting: boolean, childRoles: boolean, animalRoles: boolean } }} viability
 * @property {{ strengths: Sourced, concerns: Sourced, notes: Sourced }} assessment strengths and concerns may carry a null value (:280).
 * @property {readonly string[]} [incompleteSections]
 * @property {readonly string[]} [warnings]
 */


/**
 * What the Overview selects: a turning point, a coverage character, a journey or a relationship, by
 * index in the engine's list.
 * @typedef {{ kind: 'turn' | 'character' | 'journey' | 'relationship', index: number }} OverviewSelection
 */

/** @type {Readonly<Record<string, string>>} */
export const OUTCOMES = {
  'author-declared': 'Your structure',
  inferred: 'Fits one structure',
  ambiguous: 'More than one structure fits',
  undetermined: 'No structure fits clearly',
  'insufficient-evidence': 'Not enough to tell',
}

/** The empty verdict is the engine's when no dimension was scored (KSPD coverage-report, source none). */
/** @type {Readonly<Record<string, { text: string, tone: 'success' | 'warning' | 'danger' | 'neutral' }>>} */
export const VERDICTS = { recommend: { text: 'Recommend', tone: 'success' }, consider: { text: 'Consider', tone: 'warning' }, pass: { text: 'Pass', tone: 'danger' }, '': { text: 'No verdict', tone: 'neutral' } }

/**
 * The coverage section names KSPD declares and their labels (RFC 0128, "The names"). Unlike the other
 * maps this one is open: the RFC has a client show a name it does not know exactly as sent and still
 * show the report, so a name missing here is printed as is rather than failing Coverage.
 * @type {Readonly<Record<string, string>>}
 */
export const INCOMPLETE = {
  'scene-analysis': 'Scene analysis',
  'character-analysis': 'Character analysis',
  'location-analysis': 'Location analysis',
  'character-journey': 'Character journeys',
  relationships: 'Relationships',
  'story-structure': 'Story structure',
}

/** An unfinished section's label: the declared one, else the name exactly as sent. @param {string} s */
export const incompleteLabel = (s) => (Object.hasOwn(INCOMPLETE, s) ? INCOMPLETE[s] : s)

/** @type {Readonly<Record<string, string>>} */
export const FLAGS = {
  extrasOrCrowdScenes: 'Crowd scenes',
  actionHeavyScenes: 'Action-heavy scenes',
  vfxOrStuntsSignals: 'Effects or stunts',
  periodSetting: 'Period setting',
  childRoles: 'Child roles',
  animalRoles: 'Animal roles',
}

/**
 * What coverage's structure.measured found: the shape outcomes, plus absence (KSPD
 * go/kspdprotocol/v0.136.1 coverage-report.schema.json:391, $defs.measuredStructure). Closed: an
 * outcome outside it fails only the measured block.
 * @type {Readonly<Record<string, string>>}
 */
export const MEASURED = { ...OUTCOMES, 'not-measured': 'Not measured' }

/**
 * The structure's named turns, or null when the engine has not named them. Named with no points is
 * an empty list: points is optional (KSPD analysis/structure.schema.json:387, $defs.names).
 * @param {StoryStructure | null} s
 */
export const namedPoints = (s) => (s?.names?.state === 'named' ? (s.names.points ?? []) : null)

/**
 * The structure's turns in story order, placed by its profile; null when there is no profile to
 * place them by. Heights are relative to the strongest turn because strength has no upper bound.
 * @param {StoryStructure | null} s
 * @returns {TimelineTurn[] | null}
 */
export function timelineTurns(s) {
  const rows = s?.profile?.scenes
  if (!rows) return null
  const named = namedPoints(s) ?? []
  const max = Math.max(...rows.map((r) => r.strength))
  const ordered = [...rows].sort((a, b) => a.position - b.position)
  // Strongest first; a tie goes to the earlier turn, so the same story always names the same four.
  const big = new Set([...ordered].sort((a, b) => b.strength - a.strength).slice(0, BIG_TURNS).map((r) => r.sceneId))
  return ordered.map((r) => {
    const point = named.findIndex((p) => p.sceneId === r.sceneId)
    const name = point === -1 ? null : named[point].name
    return { sceneId: r.sceneId, position: r.position, height: r.strength / max, point, name, label: name !== null && big.has(r.sceneId) }
  })
}

/**
 * The structures whose expected beats the timeline draws: the primary when one fit (RFC 0111 §3.4,
 * inferred); when the fit is ambiguous the protocol names no set, so the top two scored lenses by
 * excess (operator, 2026-11-10: "Top two by excess"); none otherwise, since nothing fit.
 * @param {StoryStructure | null} s
 * @returns {{ id: string, name: string, beats: { name: string, position: number }[] }[]}
 */
export function fittingLenses(s) {
  const lenses = s?.fit.lenses ?? []
  const chosen =
    s?.fit.outcome === 'inferred' ? lenses.filter((l) => l.id === s.fit.primary)
    : s?.fit.outcome === 'ambiguous' ? lenses.filter((l) => l.excess !== undefined).sort((a, b) => /** @type {number} */ (b.excess) - /** @type {number} */ (a.excess)).slice(0, 2)
    : []
  return chosen.map((l) => ({ id: l.id, name: lensName(l.id), beats: [...(l.beats ?? [])].sort((a, b) => a.position - b.position) }))
}

/** The stretch pacing is counted over, and the step it slides by: a fifth of the story, by twentieths. */
const STRETCH = 0.2
const STEP = 0.05

/**
 * Where the story's turns cluster: a density per twentieth of the story (the count within a fifth
 * around it, against the densest), and the busiest and quietest fifth, the earlier on a tie. Null
 * with fewer than two turns, when there is no pacing to speak of.
 * @param {readonly TimelineTurn[] | null} turns
 * @returns {{ density: number[], busy: { from: number, to: number }, quiet: { from: number, to: number } } | null}
 */
export function pacing(turns) {
  if (!turns || turns.length < 2) return null
  const round = (/** @type {number} */ n) => Math.round(n * 100) / 100
  const within = (/** @type {number} */ from, /** @type {number} */ to) => turns.filter((t) => t.position >= from && t.position < to).length
  const counts = Array.from({ length: Math.round(1 / STEP) }, (_, i) => within((i + 0.5) * STEP - STRETCH / 2, (i + 0.5) * STEP + STRETCH / 2))
  const top = Math.max(...counts)
  const windows = Array.from({ length: Math.round((1 - STRETCH) / STEP) + 1 }, (_, i) => ({ from: round(i * STEP), to: round(i * STEP + STRETCH), n: within(i * STEP, i * STEP + STRETCH) }))
  const busy = windows.reduce((a, b) => (b.n > a.n ? b : a))
  const quiet = windows.reduce((a, b) => (b.n < a.n ? b : a))
  return { density: counts.map((c) => c / top), busy: { from: busy.from, to: busy.to }, quiet: { from: quiet.from, to: quiet.to } }
}

/** The radar's full-score radius, in percent of its square box; the labels sit outside it. */
export const RADAR_RADIUS = 30
const RADAR_LABEL = 36

/** @typedef {{ name: string, score: number | null, x: number, y: number, spokeX: number, spokeY: number, labelX: number, labelY: number, side: 'start' | 'middle' | 'end' }} RadarSpoke */

/**
 * The coverage rubric as a radar (operator, 2026-11-10: "Radar"): one spoke per dimension,
 * clockwise from the top, a score its tenth of the way out. An unscored dimension
 * (score.source "none") keeps its spoke and has no point. `side` says which way a label reads
 * from its anchor: right of the centre "start", left "end", top and bottom "middle".
 * @param {readonly { name: string, score: { value: number, source: string } }[]} dimensions
 * @returns {RadarSpoke[]}
 */
export function rubricRadar(dimensions) {
  return dimensions.map((d, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / dimensions.length
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    const score = d.score.source === 'none' ? null : d.score.value
    const out = ((score ?? 0) / 10) * RADAR_RADIUS
    return {
      name: d.name,
      score,
      x: 50 + out * cos,
      y: 50 + out * sin,
      spokeX: 50 + RADAR_RADIUS * cos,
      spokeY: 50 + RADAR_RADIUS * sin,
      labelX: 50 + RADAR_LABEL * cos,
      labelY: 50 + RADAR_LABEL * sin,
      side: cos > 0.2 ? 'start' : cos < -0.2 ? 'end' : 'middle',
    }
  })
}

/**
 * An attributed list's items; null is valid and means none (KSPD coverage-report.schema.json:280,
 * $defs.attributedStringList).
 * @param {{ value?: readonly string[] | null } | null | undefined} f
 * @returns {readonly string[]}
 */
export const listItems = (f) => f?.value ?? []

/**
 * Whether the shape reads: its outcome is one the map knows.
 * @param {StoryStructure | null} s
 */
export const shapeReads = (s) => !!s && s.fit.outcome in OUTCOMES

/**
 * Whether the coverage reads: its verdict is one the map knows and its incomplete sections are strings.
 * @param {Record<string, any> | null} r
 */
export const coverageReads = (r) => !!r && r.rubric?.verdict?.value in VERDICTS && (r.incompleteSections ?? []).every((/** @type {unknown} */ s) => typeof s === 'string')

/**
 * The production flags raised, labelled, and the contained-location share; null when a flag is
 * one the map has no label for, or is not a boolean, which fails the Production section only.
 * @param {Record<string, any> | null} r
 * @returns {{ raised: string[], contained: Sourced | undefined } | null}
 */
export function productionFlags(r) {
  const { containedLocationPct, ...rest } = r?.viability?.productionFlags ?? {}
  const keys = Object.keys(rest)
  if (keys.some((k) => !(k in FLAGS) || typeof rest[k] !== 'boolean')) return null
  return { raised: keys.filter((k) => rest[k]).map((k) => FLAGS[k]), contained: containedLocationPct }
}

/**
 * A character as Khaos Engine names it: an entry of the `/analysis` body's `characters`, or a
 * journey entry, which is the character itself (`GET /v0/stories/{id}/analysis`, Engine 0.4.0).
 * `name` is null when the cast no longer holds that id.
 * @typedef {{ id: string, name: string | null }} NamedCharacter
 */

/** A journey's arc quality (KSPD RFC 0118), labelled. @type {Readonly<Record<string, string>>} */
export const ARCS = { complete: 'Complete arc', incomplete: 'Unfinished arc', ambiguous: 'Unclear arc' }

/** @param {{ name: string | null }} c */
export const characterName = (c) => c.name ?? 'a character no longer in this story'

/** A character as a row or heading names them. @param {{ name: string | null }} c */
export const journeyName = (c) => c.name ?? 'A character no longer in this story'

/**
 * A pair as "A and B", the first capitalised. Engine sends a pair's ends as character ids (`a`,
 * `b`), so each is named through `name`, `namesById` over the body's `characters`.
 * @param {{ a: string, b: string }} pair
 * @param {(id: unknown) => string | null} name
 */
export const pairName = (pair, name) => `${journeyName({ name: name(pair.a) })} and ${characterName({ name: name(pair.b) })}`

/**
 * Whether the journeys read: a list whose every made journey has an arc quality the map knows. A
 * journey Engine has not made yet has a null `analysis`, and is not drawn.
 * @param {unknown} list
 */
export const journeysRead = (list) => Array.isArray(list) && list.every((j) => j?.analysis === null || j?.analysis?.arc_quality in ARCS)

/**
 * Whether the relationships read: a list of pairs, each two character ids and a synthesis or a
 * skip. Its shape only: naming the ends needs the body's `characters` as well.
 * @param {unknown} list
 */
export const relationshipsRead = (list) => Array.isArray(list) && list.every((r) => typeof r?.a === 'string' && typeof r?.b === 'string' && (!!r.analysis?.synthesis !== !!r.analysis?.skip))

/** The relationship graph's ring radius, and the radius each label's height starts from, in percent of its box. */
const GRAPH_RADIUS = 30
const GRAPH_LABEL = 34
/**
 * The least distance between two labels on one side, in percent of the ring's box: a label's line
 * box is 13.75px (11px caption × 1.25), 5.68% of the box at the 300px figure, so 6 clears it at
 * any figure 284px wide or wider. The labels sit inside 2.5 to 97.5, so up to 16 fit on a side at
 * this gap; past that it shrinks to fit (plan revision 5, A4 item 9, amended after build 1b83229).
 */
const LABEL_GAP = 6
const LABEL_TOP = 2.5
const LABEL_BOTTOM = 97.5
/**
 * The disk every edge's hit area lies in, plus margin: each edge is a chord of the radius-30 ring
 * and its hit line is 3 wide, so all of it lies within 31.5 of the centre. A label's inner end
 * sits outside this disk at every height of its line box, whose half is `LABEL_HALF`, so no label
 * covers a hit line.
 */
const LABEL_CLEAR = 32
const LABEL_HALF = 3

/** @typedef {{ id: string, name: string, x: number, y: number, labelX: number, labelY: number, side: 'start' | 'middle' | 'end' }} GraphNode */
/** @typedef {{ index: number, name: string, type: string, from: GraphNode, to: GraphNode, scenes: number }} GraphEdge */

/**
 * Places one side's labels. Spacing: sorted by height, each at least the gap below the one above,
 * then held inside the box from the bottom up. Clearance: each label's `labelX` is then set from
 * its own spaced `labelY`, so its inner end lies outside the clear disk at every height of its
 * line box, on its side of the centre.
 * @param {GraphNode[]} side
 */
function placeLabels(side) {
  const sorted = [...side].sort((a, b) => a.labelY - b.labelY)
  const gap = Math.min(LABEL_GAP, (LABEL_BOTTOM - LABEL_TOP) / Math.max(1, sorted.length - 1))
  let above = -Infinity
  for (const n of sorted) above = n.labelY = Math.max(n.labelY, LABEL_TOP, above + gap)
  let below = Infinity
  for (const n of sorted.reverse()) below = n.labelY = Math.min(n.labelY, LABEL_BOTTOM, below - gap)
  for (const n of sorted) {
    const dy = Math.max(0, Math.abs(n.labelY - 50) - LABEL_HALF)
    n.labelX = 50 + (n.side === 'end' ? -1 : 1) * Math.sqrt(Math.max(0, LABEL_CLEAR ** 2 - dy ** 2))
  }
}

/**
 * The story's characters as a graph (operator, 2026-11-14: "Graph in the card"; K, 2026-12-08:
 * "All 27 characters"): every entry of `characters` is a node on one ring, clockwise from the top
 * in Engine's order, all one size; each read pair is an edge between its two ends, found by id,
 * and its `scenes` is its own evidence scene count. Skipped pairs draw nothing, and a pair with an
 * end the list does not hold draws no edge. A label reads away from the centre, right where its
 * node's cosine is at least 0; the labels on each side are spaced so none overlaps another, then
 * set out from the centre so none covers an edge.
 * `index` is the pair's place in the relationships list, as `OverviewSelection` takes it.
 * @param {readonly Record<string, any>[]} pairs The relationships list, read or skipped.
 * @param {readonly NamedCharacter[]} characters The `/analysis` body's `characters`.
 * @returns {{ nodes: GraphNode[], edges: GraphEdge[] }}
 */
export function relationshipGraph(pairs, characters) {
  const round = (/** @type {number} */ n) => Math.round(n * 100) / 100
  /** @type {GraphNode[]} */
  const nodes = characters.map((c, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / characters.length
    const cos = Math.cos(a)
    const sin = Math.sin(a)
    return { id: c.id, name: journeyName(c), x: round(50 + GRAPH_RADIUS * cos), y: round(50 + GRAPH_RADIUS * sin), labelX: round(50 + GRAPH_LABEL * cos), labelY: 50 + GRAPH_LABEL * sin, side: cos >= 0 ? 'start' : 'end' }
  })
  for (const side of ['start', 'end']) placeLabels(nodes.filter((n) => n.side === side))
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const name = namesById(characters)
  const edges = pairs.flatMap((p, index) => {
    const from = byId.get(p.a)
    const to = byId.get(p.b)
    if (!p.analysis?.synthesis || !from || !to) return []
    return [{ index, name: pairName(/** @type {{ a: string, b: string }} */ (p), name), type: p.analysis.synthesis.relationship_type, from, to, scenes: p.analysis.synthesis.evidence_scene_ids?.length ?? 0 }]
  })
  return { nodes, edges }
}

/** @typedef {{ index: number, name: string, arc: string, from: number, to: number, points: number[] }} JourneyLane */

/**
 * Each journey as a lane across the story (operator, 2026-11-14: "Story lanes"): from its first
 * evidence scene to its last, as fractions of the story, with a point at each turning point's
 * first scene. Scenes `order` does not hold are left out; a journey not made yet, or with nothing
 * to draw, has no lane. `index` is the entry's place in Engine's list, as `OverviewSelection`
 * takes it, so a lane chooses the same journey as its row.
 * @param {readonly Record<string, any>[]} journeys The `/analysis` body's `journeys`, in Engine's order.
 * @param {readonly string[]} order Every scene id, in story order.
 * @returns {JourneyLane[]}
 */
export function journeyLanes(journeys, order) {
  const at = new Map(order.map((id, i) => [id, order.length > 1 ? i / (order.length - 1) : 0]))
  const place = (/** @type {readonly string[] | undefined} */ ids) => (ids ?? []).map((id) => at.get(id)).filter((p) => p !== undefined)
  return journeys.flatMap((j, index) => {
    const a = j.analysis
    if (!a) return []
    const turns = a.turning_points.map((/** @type {{ evidence_scene_ids: string[] }} */ t) => place(t.evidence_scene_ids)[0]).filter((p) => p !== undefined)
    const all = [...turns, ...place(a.evidence_scene_ids), ...a.relationship_evolution.flatMap((/** @type {{ evidence_scene_ids: string[] }} */ r) => place(r.evidence_scene_ids))]
    const from = Math.min(...all), to = Math.max(...all)
    // Operator, 2026-11-14: a journey with nothing to draw (no turning point, one place or none) is
    // left out of the lanes; the list keeps it.
    if (!turns.length && !(to > from)) return []
    return [{ index, name: journeyName(j), arc: a.arc_quality, from, to, points: turns }]
  })
}

/**
 * Whether the Journeys card says why a listed journey has no lane (K, 2026-12-08: "Yes, a short
 * note"): lanes are drawn, and some journey that is made has none. A yes or no about the kit's own
 * drawing, never a number: it stops at the first such journey, and keeps nothing (frame revision
 * 8, decision 5, "A note on the kit's own drawing may show on a yes-or-no check").
 * @param {readonly Record<string, any>[]} journeys The journeys list, as `journeyLanes` took it.
 * @param {readonly JourneyLane[]} lanes What `journeyLanes` drew from it.
 * @returns {boolean}
 */
export const laneNoteShows = (journeys, lanes) => lanes.length > 0 && journeys.some((j, i) => !!j.analysis && !lanes.some((l) => l.index === i))
