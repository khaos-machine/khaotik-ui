/**
 * A scene's row. The table reads Khaos Engine's `GET /v0/stories/{id}/scenes` Row (Engine
 * 0.11.1): `id`, `index`, `heading`, `locationId` and `textLines`. The scene's other surfaces
 * still read the khaosd fields below the Row's until they take Engine's scene item.
 * @typedef {Object} SceneRecord
 * @property {string} id
 * @property {number} [index] 0-based place in the story.
 * @property {string} [heading] The scene heading, as written.
 * @property {string | null} [locationId] Null when the heading names no known location.
 * @property {number} [characters] Engine's count of the scene's speakers. Not shown.
 * @property {number} [lines] Engine's count of the scene's dialogue lines. Not shown: Lines means text lines.
 * @property {number} [textLines] The scene's source text lines, its heading included: the Lines column.
 * @property {unknown} [extraction]
 * @property {string} [slugline] khaosd's heading, read by SceneDetail.
 * @property {Readonly<Record<string, number>>} [dialogue_counts] Lines spoken, by character id.
 * @property {readonly string[]} [nonSpeaking] Characters present, with no lines.
 * @property {readonly string[]} [mentioned] Characters named, not present.
 * @property {readonly string[]} [mentionedObjects]
 * @property {readonly string[]} [mentionedLocations]
 * @property {readonly string[]} [objects] Props in the scene.
 */
/**
 * One Scenes table row.
 * @typedef {Object} SceneRow
 * @property {string} id
 * @property {number | null} n The scene's 1-based number; null when the engine sent no index. Never invented.
 * @property {string} slugline
 * @property {string} title The title the scene's analysis gave it; '' when it has none.
 * @property {string} setting
 * @property {string} time
 * @property {number | null} words The scene's word count; null when the engine sent none. Never invented.
 * @property {number | null} lines The scene's text-line count; null when the engine sent none. Never invented.
 * @property {'ready' | null} read The Read column's mark: ready once the scene has a read; absent, never "missing", before.
 * @property {number} reads
 * @property {number} takes
 */
/**
 * One row of the `/analysis` body's `scenes` (`GET /v0/stories/{id}/analysis`, Engine 0.11.1), as sent.
 * @typedef {Object} SceneAnalysisRow
 * @property {string} sceneId
 * @property {{ title?: string } | null} [analysis] Null until the scene is analysed.
 */
/**
 * The table's rows from Engine's scene Rows. A scene's title is the analysis title of the
 * `/analysis` row whose `sceneId` is its id: a lookup by key, which computes nothing.
 * @param {readonly SceneRecord[]} scenes
 * @param {readonly SceneAnalysisRow[]} [analyses]
 * @returns {SceneRow[]}
 */
export function sceneRows(scenes: readonly SceneRecord[], analyses?: readonly SceneAnalysisRow[]): SceneRow[];
/**
 * One event of a composition segment, as khaosd serves it.
 * @typedef {Object} CompositionEvent
 * @property {string} elementId
 * @property {string} elementType
 * @property {string} [text]
 * @property {string} [characterId]
 * @property {string} [characterName]
 * @property {string} [parenthetical]
 */
/**
 * A composition segment (`/api/dashboard/composition`): a scene, or a section of one.
 * @typedef {Object} CompositionSegment
 * @property {string} kind `scene` or `section`.
 * @property {string} [sceneId]
 * @property {string} [sectionId]
 * @property {string} label The slugline or the section's name.
 * @property {readonly CompositionEvent[]} events
 */
/**
 * One line of a scene's text, in ScreenplayText's element shape.
 * @typedef {Object} ScreenplayLine
 * @property {string} id
 * @property {string} kind
 * @property {string} text
 * @property {string} [characterId] The speaker of a dialogue line, as the composition names them.
 */
/**
 * A scene's text from its composition segment: the slugline, then each element as written,
 * with the speaker's cue and the parenthetical before a line of dialogue. The ids are the
 * engine's element ids (cue and parenthetical lines are suffixed), so selecting a line names a
 * real element.
 * @param {CompositionSegment} segment
 * @returns {ScreenplayLine[]}
 */
export function screenplayElements(segment: CompositionSegment): ScreenplayLine[];
/** @typedef {{ id: string, name: string }} Named */
/**
 * What a scene holds besides its speakers, joined from the ids its row serves (RFC 0102).
 * @typedef {Object} SceneAccount
 * @property {string | null} location The location's name; null when the row names none.
 * @property {Named[]} nonSpeaking Present, no lines.
 * @property {Named[]} mentioned Named, not present.
 * @property {Named[]} named Objects, then places, named but not in the action.
 * @property {Named[]} objects Props in the scene.
 */
/**
 * The scene's accounts, joined from the lists the host holds. An id the lists do not hold is
 * dropped: the join is the host's, the fact the engine's.
 * @param {SceneRecord} scene
 * @param {{ characters: readonly Named[], locations: readonly Named[], objects: readonly Named[] }} lists
 * @returns {SceneAccount}
 */
export function sceneAccount(scene: SceneRecord, lists: {
    characters: readonly Named[];
    locations: readonly Named[];
    objects: readonly Named[];
}): SceneAccount;
/**
 * Who speaks in one scene and how many lines each has, most-first. The counts are the engine's
 * `dialogue_counts`, keyed by character id; a character the list does not hold keeps its id.
 * @param {SceneRecord} scene
 * @param {readonly Named[]} characters
 * @returns {{ label: string, value: number, id: string }[]}
 */
export function sceneDialogueBars(scene: SceneRecord, characters: readonly Named[]): {
    label: string;
    value: number;
    id: string;
}[];
/**
 * A scene's row. The table reads Khaos Engine's `GET /v0/stories/{id}/scenes` Row (Engine
 * 0.11.1): `id`, `index`, `heading`, `locationId` and `textLines`. The scene's other surfaces
 * still read the khaosd fields below the Row's until they take Engine's scene item.
 */
export type SceneRecord = {
    id: string;
    /**
     * 0-based place in the story.
     */
    index?: number;
    /**
     * The scene heading, as written.
     */
    heading?: string;
    /**
     * Null when the heading names no known location.
     */
    locationId?: string | null;
    /**
     * Engine's count of the scene's speakers. Not shown.
     */
    characters?: number;
    /**
     * Engine's count of the scene's dialogue lines. Not shown: Lines means text lines.
     */
    lines?: number;
    /**
     * The scene's source text lines, its heading included: the Lines column.
     */
    textLines?: number;
    extraction?: unknown;
    /**
     * khaosd's heading, read by SceneDetail.
     */
    slugline?: string;
    /**
     * Lines spoken, by character id.
     */
    dialogue_counts?: Readonly<Record<string, number>>;
    /**
     * Characters present, with no lines.
     */
    nonSpeaking?: readonly string[];
    /**
     * Characters named, not present.
     */
    mentioned?: readonly string[];
    mentionedObjects?: readonly string[];
    mentionedLocations?: readonly string[];
    /**
     * Props in the scene.
     */
    objects?: readonly string[];
};
/**
 * One Scenes table row.
 */
export type SceneRow = {
    id: string;
    /**
     * The scene's 1-based number; null when the engine sent no index. Never invented.
     */
    n: number | null;
    slugline: string;
    /**
     * The title the scene's analysis gave it; '' when it has none.
     */
    title: string;
    setting: string;
    time: string;
    /**
     * The scene's word count; null when the engine sent none. Never invented.
     */
    words: number | null;
    /**
     * The scene's text-line count; null when the engine sent none. Never invented.
     */
    lines: number | null;
    /**
     * The Read column's mark: ready once the scene has a read; absent, never "missing", before.
     */
    read: "ready" | null;
    reads: number;
    takes: number;
};
/**
 * One row of the `/analysis` body's `scenes` (`GET /v0/stories/{id}/analysis`, Engine 0.11.1), as sent.
 */
export type SceneAnalysisRow = {
    sceneId: string;
    /**
     * Null until the scene is analysed.
     */
    analysis?: {
        title?: string;
    } | null;
};
/**
 * One event of a composition segment, as khaosd serves it.
 */
export type CompositionEvent = {
    elementId: string;
    elementType: string;
    text?: string;
    characterId?: string;
    characterName?: string;
    parenthetical?: string;
};
/**
 * A composition segment (`/api/dashboard/composition`): a scene, or a section of one.
 */
export type CompositionSegment = {
    /**
     * `scene` or `section`.
     */
    kind: string;
    sceneId?: string;
    sectionId?: string;
    /**
     * The slugline or the section's name.
     */
    label: string;
    events: readonly CompositionEvent[];
};
/**
 * One line of a scene's text, in ScreenplayText's element shape.
 */
export type ScreenplayLine = {
    id: string;
    kind: string;
    text: string;
    /**
     * The speaker of a dialogue line, as the composition names them.
     */
    characterId?: string;
};
export type Named = {
    id: string;
    name: string;
};
/**
 * What a scene holds besides its speakers, joined from the ids its row serves (RFC 0102).
 */
export type SceneAccount = {
    /**
     * The location's name; null when the row names none.
     */
    location: string | null;
    /**
     * Present, no lines.
     */
    nonSpeaking: Named[];
    /**
     * Named, not present.
     */
    mentioned: Named[];
    /**
     * Objects, then places, named but not in the action.
     */
    named: Named[];
    /**
     * Props in the scene.
     */
    objects: Named[];
};
