// The Places and Objects destinations, as data: Khaos Engine's location and object rows and
// khaosd's headings in, the table rows, an object's review, a place's cast and its headings out.
// Pure. Moved from Khaos App's `src/app/places.ts`, `locationCastBars` in
// `src/app/inspector-projections.ts` and the filters of `src/app/location-headings.svelte.ts`
// (catalog app-coverage plan, T4).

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
 * One Places table row, from Khaos Engine's `GET /v0/stories/{id}/locations` Row (Engine 0.11.2).
 * @typedef {Object} PlaceRow
 * @property {string} id
 * @property {string} name
 * @property {number | null} scenes The scenes set there; null when Engine sent no count. Never invented.
 * @property {string} origin '': Engine's Row carries no origin.
 */

/** @param {readonly PlaceRecord[]} places @returns {PlaceRow[]} */
export function placeRows(places) {
  return places.map((p) => ({
    id: p.id,
    name: p.name,
    scenes: p.scenes ?? null,
    origin: '',
  }))
}

/**
 * An object's row: Khaos Engine's `GET /v0/stories/{id}/objects` Row (Engine 0.11.2), as sent.
 * @typedef {Object} ObjectRecord
 * @property {string} id
 * @property {string} name
 * @property {number} [scenes] The scenes the object appears in.
 * @property {number} [mentions] The times the screenplay mentions it.
 * @property {string} [status] Its review: `pending`, `bound`, `refused`, `unresolved` or a value Engine stored.
 */

/**
 * A scene an object appears in, as its item lists it.
 * @typedef {Object} ObjectSceneRef
 * @property {string} id
 * @property {number} [index] 0-based place in the story.
 * @property {string} [heading]
 */

/**
 * An object's item: Khaos Engine's `GET /v0/stories/{id}/objects/{objectId}` (Engine 0.11.2), as
 * sent. `ObjectDetail` takes it as its `object`.
 * @typedef {Object} ObjectItem
 * @property {string} id
 * @property {string} name
 * @property {readonly ObjectSceneRef[]} [scenes] The scenes it appears in, in Engine's order.
 * @property {readonly string[]} [aliases] Not read.
 * @property {readonly Record<string, unknown>[]} [appearances] Each mention in the screenplay. Not read.
 * @property {string} [status] Its review. Not read.
 * @property {string} [version] The story version read.
 */

/**
 * One Objects table row, from Khaos Engine's `GET /v0/stories/{id}/objects` Row (Engine 0.11.2).
 * @typedef {Object} ObjectRow
 * @property {string} id
 * @property {string} name
 * @property {number | null} scenes The scenes it appears in; null when Engine sent no count. Never invented.
 * @property {number | null} mentions Its mentions; null when Engine sent no count. Never invented.
 * @property {string | null} status Its review, as sent; null when Engine sent none. `reviewLabel` words it.
 */

/** @param {readonly ObjectRecord[]} objects @returns {ObjectRow[]} */
export function objectRows(objects) {
  return objects.map((o) => ({
    id: o.id,
    name: o.name,
    scenes: o.scenes ?? null,
    mentions: o.mentions ?? null,
    status: o.status ?? null,
  }))
}

/** @type {Readonly<Record<string, string>>} */
const REVIEW_LABELS = {
  pending: 'Awaiting review',
  bound: 'Accepted',
  refused: 'Not an object',
  unresolved: 'Left unresolved',
}

/**
 * An object's review status in words (D-5, #128): Engine's four statuses as the Review column
 * says them, any other string as sent, and '' for an absent status or one that is not a string.
 * Own keys only, so a name `Object.prototype` holds, such as `toString`, is shown as sent.
 * @param {unknown} status
 * @returns {string}
 */
export const reviewLabel = (status) => (typeof status === 'string' ? (Object.hasOwn(REVIEW_LABELS, status) ? REVIEW_LABELS[status] : status) : '')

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
