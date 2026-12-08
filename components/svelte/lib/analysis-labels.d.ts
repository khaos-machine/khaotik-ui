/**
 * @typedef {Object} SceneLabels
 * @property {(label: unknown) => string} scene The scene a label stands for, by the script's own number; the label itself when the analysis does not say.
 * @property {(labels: unknown) => string} scenes A list of labels as "Sc 3, Sc 17".
 * @property {(prose: unknown) => string} said Prose as the engine wrote it, with the request's scene labels turned into the script's numbers. The model cites "S3" inside a sentence as freely as in a scenes list, and there it is the third scene of this character or place, not scene 3.
 */
/** @param {Dict} analysis @returns {SceneLabels} */
export function sceneLabels(analysis: Dict): SceneLabels;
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
export function madeBy(by: unknown): MadeBy | null;
/**
 * A name by id, from one of Khaos Engine's `{id, name}` lists: the `/analysis` body's
 * `characters` for a relationship's ends, or its `places` for a place's connections and readings
 * (`GET /v0/stories/{id}/analysis`, Engine 0.4.0). A lookup by key, so it computes nothing. Null
 * for an id the list does not hold, and for an entry whose `name` is null, which Engine sends
 * when the story no longer holds that id.
 * @param {readonly { id: string, name: string | null }[]} list
 * @returns {(id: unknown) => string | null}
 */
export function namesById(list: readonly {
    id: string;
    name: string | null;
}[]): (id: unknown) => string | null;
/** What the engine's own checks found wrong with an answer, by reading. @param {Dict} analysis @returns {{ reading: string, finding: string }[]} */
export function engineChecks(analysis: Dict): {
    reading: string;
    finding: string;
}[];
export function dict(v: unknown): Dict;
export function str(v: unknown): string;
export function list(v: unknown): unknown[];
export function strs(v: unknown): string[];
export type SceneLabels = {
    /**
     * The scene a label stands for, by the script's own number; the label itself when the analysis does not say.
     */
    scene: (label: unknown) => string;
    /**
     * A list of labels as "Sc 3, Sc 17".
     */
    scenes: (labels: unknown) => string;
    /**
     * Prose as the engine wrote it, with the request's scene labels turned into the script's numbers. The model cites "S3" inside a sentence as freely as in a scenes list, and there it is the third scene of this character or place, not scene 3.
     */
    said: (prose: unknown) => string;
};
export type MadeBy = {
    /**
     * The prompt that made it; null, because Engine does not serve it.
     */
    process: string | null;
    /**
     * The model that made it and the provider it ran on, from `madeBy`; null when `madeBy` names neither.
     */
    model: string | null;
    /**
     * Null, because Engine does not serve it.
     */
    fingerprint: string | null;
};
export type Dict = Record<string, unknown>;
