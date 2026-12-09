// The Places and Objects destinations, as data: Khaos Engine's location rows and khaosd's
// object rows and headings in, the table rows, a place's cast and its headings out. Pure. Moved
// from Khaos App's `src/app/places.ts`, `locationCastBars` in `src/app/inspector-projections.ts`
// and the filters of `src/app/location-headings.svelte.ts` (catalog app-coverage plan, T4).

import { frequencyBars } from './characters.js'

/**
 * A place's row: Khaos Engine's `GET /v0/stories/{id}/locations` Row (Engine 0.11.1), as sent.
 * @typedef {Object} PlaceRecord
 * @property {string} id
 * @property {string} name
 * @property {number} [scenes] The scenes set there.
 */

/**
 * A place's item: Khaos Engine's `GET /v0/stories/{id}/locations/{id}` (Engine 0.11.1), as sent.
 * `PlaceDetail` takes it as its `place`; the host passes its `graph_context` as the detail
 * read's `graphContext`.
 * @typedef {Object} PlaceItem
 * @property {string} id
 * @property {string} name
 * @property {readonly { id: string, index: number, heading: string }[]} [scenes] The scenes set there. Not read.
 * @property {readonly string[]} [aliases] Not read.
 * @property {readonly Record<string, unknown>[]} [mentions] Where the screenplay names the place. Not read.
 * @property {Record<string, unknown>} [graph_context] Who speaks in the place's scenes: `{scenes, characters}`.
 * @property {string} [version] The story version read.
 */

/**
 * @typedef {Object} PlaceRow
 * @property {string} id
 * @property {string} name
 * @property {number | null} scenes The scenes set there; null when Engine sent no count. Never invented.
 * @property {number | null} pages Null: Engine measures no page count, so the cell is blank (D96).
 * @property {number | null} named Null: Engine sends no count of the scenes that only name the place, so the cell is blank (D96).
 * @property {string} origin '': Engine's Row carries no origin.
 */

/** @param {readonly PlaceRecord[]} places @returns {PlaceRow[]} */
export function placeRows(places) {
  return places.map((p) => ({
    id: p.id,
    name: p.name,
    scenes: p.scenes ?? null,
    // Engine measures no pages and sends no named-only count: blank cells, never 0 (D96).
    pages: null,
    named: null,
    origin: '',
  }))
}

/**
 * The fields of khaosd's object row (`/api/v1/dashboard/objects`) the destination reads.
 * @typedef {Object} ObjectRecord
 * @property {string} id
 * @property {string} name
 * @property {number} [scene_count]
 * @property {readonly string[]} [mentionedSceneIds]
 * @property {'individual' | 'group' | string} [identityKind]
 * @property {readonly string[]} [members] A group's members, by id.
 * @property {readonly string[]} [memberOf] The groups an object belongs to, by id.
 * @property {readonly { sceneId: string }[]} [appearances]
 */

/**
 * @typedef {Object} ObjectRow
 * @property {string} id
 * @property {string} name
 * @property {number} scenes
 * @property {number} named
 * @property {string} group "group of 2", "one of glasses" (RFC 0078 §3.1), or '' for a plain object.
 */

/** @param {readonly ObjectRecord[]} objects @returns {ObjectRow[]} */
export function objectRows(objects) {
  /** @param {string} id */
  const name = (id) => objects.find((o) => o.id === id)?.name ?? id
  return objects.map((o) => ({
    id: o.id,
    name: o.name,
    scenes: o.scene_count ?? 0,
    named: o.mentionedSceneIds?.length ?? 0,
    group: o.identityKind === 'group' ? `group of ${o.members?.length ?? 0}` : o.memberOf?.length ? `one of ${o.memberOf.map(name).join(', ')}` : '',
  }))
}

/**
 * Which characters the engine measured in this place's scenes (`.graph_context.characters` on
 * the place's detail): measured, so it needs no analysis.
 * @param {Record<string, unknown> | null | undefined} graphContext
 */
export const placeCastBars = (graphContext) => frequencyBars(graphContext?.characters)

/**
 * Where a heading sits in the screenplay, as khaosd read it.
 * @typedef {Object} HeadingSpan
 * @property {number} lineNumber
 * @property {string} lineText
 * @property {number} startByte
 * @property {number} endByte
 * @property {string} sourcePhrase
 */

/**
 * One scene's heading and the place the engine resolved it to.
 * @typedef {Object} HeadingOccurrence
 * @property {string} locationId
 * @property {string} sourceHash The screenplay revision it was read from; a declaration sends it back as read.
 * @property {{ sceneId: string, span: HeadingSpan }} evidence
 */

/**
 * A landed decision between two headings: a merge, or a declaration.
 * @typedef {Object} HeadingDecision
 * @property {'merged' | 'declaredSame' | 'declaredDifferent' | 'split'} state
 * @property {number} decisionSeq
 * @property {string} canonicalId
 * @property {string} retiredId
 * @property {string} sourceHash
 * @property {{ sceneId: string, span: HeadingSpan }} canonical
 * @property {{ sceneId: string, span: HeadingSpan }} retired
 * @property {boolean} inEffect
 * @property {number} [mergeSeq] For a split: the merge it undid.
 */

/**
 * The project's headings as khaosd serves them (`/api/v1/locations/headings`).
 * @typedef {Object} HeadingLocations
 * @property {string} sourceHash
 * @property {readonly HeadingOccurrence[]} occurrences
 * @property {readonly HeadingDecision[]} decisions
 */

/**
 * What a place's Headings view shows.
 * @typedef {Object} PlaceHeadings
 * @property {HeadingOccurrence[]} occurrences This place's headings, in scene order.
 * @property {HeadingDecision[]} merges Merges into this place that are in effect: the headings it absorbed.
 * @property {HeadingDecision[]} keptApart Declarations in effect that keep this place apart from another.
 */

/**
 * A screenplay line the place builder cites for an area.
 * @typedef {Object} AreaCitation
 * @property {'space' | 'fixedFeature' | 'dressing' | 'lighting'} field The part of the brief it supports.
 * @property {string} detail The engine's sentence.
 * @property {readonly number[]} [sceneNumbers] The scenes it comes from; absent until the engine sends them.
 */

/**
 * An area of a place, as the place builder prepares it (`preparation.areas[]`).
 * @typedef {Object} PlaceArea
 * @property {string} name
 * @property {{ spatialDescription: string, fixedFeatures: readonly string[], dressing: string, lighting: string, unknowns: readonly string[] }} brief
 * @property {readonly AreaCitation[]} cited
 */

/** @typedef {{ kind: 'loading' } | { kind: 'failed', message: string } | { kind: 'loaded', areas?: readonly PlaceArea[] }} PlaceAreasRead */

/** @param {HeadingLocations} read @param {string} locationId @returns {PlaceHeadings} */
export function headingsFor(read, locationId) {
  const { occurrences, decisions } = read
  return {
    occurrences: occurrences.filter((o) => o.locationId === locationId),
    merges: decisions.filter((d) => d.inEffect && (d.state === 'merged' || d.state === 'declaredSame') && d.canonicalId === locationId),
    keptApart: decisions.filter((d) => d.inEffect && d.state === 'declaredDifferent' && (d.canonicalId === locationId || d.retiredId === locationId)),
  }
}

/** Every heading outside this place: what one of its headings can be kept apart from. @param {HeadingLocations} read @param {string} locationId */
export const headingsOtherThan = (read, locationId) => read.occurrences.filter((o) => o.locationId !== locationId)
