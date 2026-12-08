// What a Stage 2 analysis's labels stand for. The engine's requests number a character's or
// place's scenes S1, S2…; the analysis stores what each stands for under `_scenes`, and cites
// them by label in lists and inside prose. Shared by the character and place analysis views.
// Moved from Khaos App's `src/app/analysis-labels.ts` (catalog app-coverage plan, T2).

/** @typedef {Record<string, unknown>} Dict */

/** @param {unknown} v @returns {Dict} */
export const dict = (v) => (typeof v === 'object' && v !== null && !Array.isArray(v) ? /** @type {Dict} */ (v) : {})
/** @param {unknown} v @returns {string} */
export const str = (v) => (typeof v === 'string' ? v : '')
/** @param {unknown} v @returns {unknown[]} */
export const list = (v) => (Array.isArray(v) ? v : [])
/** @param {unknown} v @returns {string[]} */
export const strs = (v) => /** @type {string[]} */ (list(v).filter((x) => typeof x === 'string'))

/**
 * @typedef {Object} SceneLabels
 * @property {(label: unknown) => string} scene The scene a label stands for, by the script's own number; the label itself when the analysis does not say.
 * @property {(labels: unknown) => string} scenes A list of labels as "Sc 3, Sc 17".
 * @property {(prose: unknown) => string} said Prose as the engine wrote it, with the request's scene labels turned into the script's numbers. The model cites "S3" inside a sentence as freely as in a scenes list, and there it is the third scene of this character or place, not scene 3.
 */

/** @param {Dict} analysis @returns {SceneLabels} */
export function sceneLabels(analysis) {
  const labels = dict(analysis['_scenes'])
  /** @param {unknown} label */
  const scene = (label) => {
    const number = dict(labels[str(label)])['number']
    return typeof number === 'number' ? `Sc ${number}` : str(label)
  }
  return {
    scene,
    scenes: (v) => list(v).map(scene).filter(Boolean).join(', '),
    said: (v) => str(v).replace(/\bS\d+\b/g, (label) => (labels[label] === undefined ? label : scene(label))),
  }
}

/**
 * @typedef {Object} MadeBy
 * @property {string | null} process The prompt that made it; null, because Engine does not serve it.
 * @property {string | null} model The model that made it and the provider it ran on, from `madeBy`; null when `madeBy` names neither.
 * @property {string | null} fingerprint Null, because Engine does not serve it.
 */

/**
 * What made the analysis, from the `madeBy` Khaos Engine serves beside it in each `/analysis`
 * entry (`GET /v0/stories/{id}/analysis`, Engine 0.4.0); null without one. Its `run` and
 * `producer_version` are not shown.
 * @param {unknown} by The entry's `madeBy`.
 * @returns {MadeBy | null}
 */
export function madeBy(by) {
  if (!by) return null
  const d = dict(by)
  return { process: null, model: [str(d['model']), str(d['provider'])].filter(Boolean).join(' · ') || null, fingerprint: null }
}

/**
 * A name by id, from one of Khaos Engine's `{id, name}` lists: the `/analysis` body's
 * `characters` for a relationship's ends, or its `places` for a place's connections and readings
 * (`GET /v0/stories/{id}/analysis`, Engine 0.4.0). A lookup by key, so it computes nothing. Null
 * for an id the list does not hold, and for an entry whose `name` is null, which Engine sends
 * when the story no longer holds that id.
 * @param {readonly { id: string, name: string | null }[]} list
 * @returns {(id: unknown) => string | null}
 */
export function namesById(list) {
  const names = new Map(list.map((e) => [e.id, e.name]))
  return (id) => (typeof id === 'string' ? (names.get(id) ?? null) : null)
}

/** What the engine's own checks found wrong with an answer, by reading. @param {Dict} analysis @returns {{ reading: string, finding: string }[]} */
export function engineChecks(analysis) {
  return Object.entries(dict(analysis['_response_review'])).flatMap(([reading, findings]) => strs(findings).map((finding) => ({ reading, finding })))
}
