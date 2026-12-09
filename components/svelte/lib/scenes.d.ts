/**
 * A scene's row: Khaos Engine's `GET /v0/stories/{id}/scenes` Row (Engine 0.11.2), as sent. The
 * table reads `id`, `index`, `heading`, `characters` and `lines`.
 * @typedef {Object} SceneRecord
 * @property {string} id
 * @property {number} [index] 0-based place in the story.
 * @property {string} [heading] The scene heading, as written.
 * @property {string | null} [locationId] Null when the heading names no known location.
 * @property {number} [characters] Engine's count of the scene's speakers: the Speakers column.
 * @property {number} [lines] Engine's count of the scene's spoken lines: the Lines column.
 * @property {number} [textLines] The scene's source text lines, its heading included: the inspector's "Text lines".
 * @property {unknown} [extraction]
 */
/**
 * One speaker of a scene item, named as Engine names them.
 * @typedef {Object} SceneSpeaker
 * @property {string} id
 * @property {string} name
 * @property {number} lines The lines they speak in this scene.
 */
/**
 * A place or object a scene item names, with how often: an entry of the `locations` or `objects`
 * of Khaos Engine's `GET /v0/stories/{id}/scenes/{sceneId}` item (Engine 0.11.2), as sent.
 * @typedef {Object} SceneMention
 * @property {string} id
 * @property {string} name
 * @property {number} [mentions] How often the scene names it. An object's count is shown in the inspector's Objects section; a place's is not.
 */
/**
 * One event of a scene item.
 * @typedef {Object} SceneEvent
 * @property {string} id
 * @property {string} kind `action`, `dialogue` or `transition` in the capture; Engine also writes `lyric` and `synopsis`.
 * @property {string} text
 * @property {string} [characterId] A dialogue line's speaker.
 * @property {string} [characterName]
 * @property {string} [parenthetical]
 */
/**
 * A scene: Khaos Engine's `GET /v0/stories/{id}/scenes/{sceneId}` item (Engine 0.11.1), as sent.
 * @typedef {Object} SceneItem
 * @property {string} id
 * @property {number} index 0-based place in the story.
 * @property {string} heading The scene heading, as written.
 * @property {unknown} [type] As the heading writes it; absent when it writes none. Engine types it as any JSON value; the capture holds `INT`, `EXT` and `INT/EXT`.
 * @property {string} [timeOfDay] As the heading writes it; absent when it writes none.
 * @property {{ id: string, name: string } | null} location The heading's place; null when it names none.
 * @property {readonly SceneSpeaker[]} characters Who speaks, in order of first line.
 * @property {readonly SceneMention[]} locations The places the scene names.
 * @property {readonly SceneMention[]} objects The objects the scene names. Engine does not split present from mentioned.
 * @property {readonly SceneEvent[]} events The scene's events, in order.
 * @property {number} textLines The scene's source text lines, its heading included.
 */
/**
 * One Scenes table row, from Khaos Engine's `GET /v0/stories/{id}/scenes` Row (Engine 0.11.2).
 * @typedef {Object} SceneRow
 * @property {string} id
 * @property {number | null} n The scene's 1-based number; null when the engine sent no index. Never invented.
 * @property {string} slugline
 * @property {string} title The title the scene's analysis gave it; '' when it has none.
 * @property {string} setting
 * @property {string} time
 * @property {number | null} speakers The scene's speaker count, the Row's `characters`; null when the engine sent none. Never invented.
 * @property {number | null} lines The scene's spoken-line count, the Row's `lines`; null when the engine sent none. Never invented.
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
 * One line of a scene's text, in ScreenplayText's element shape.
 * @typedef {Object} ScreenplayLine
 * @property {string} id
 * @property {string} kind
 * @property {string} text
 * @property {string} [characterId] The speaker of a dialogue line, as the item names them.
 */
/**
 * A scene's text from its item: the heading, then each event as written, with the speaker's cue
 * and the parenthetical before a line of dialogue. The ids are Engine's event ids (cue and
 * parenthetical lines are suffixed), so selecting a line names a real event.
 * @param {SceneItem} scene
 * @returns {ScreenplayLine[]}
 */
export function screenplayElements(scene: SceneItem): ScreenplayLine[];
/**
 * The scene's accounts, read from its item as sent. Engine sends no silent or mentioned
 * characters and no word count, so none is shown.
 * @param {SceneItem} scene
 * @returns {SceneAccount}
 */
export function sceneAccount(scene: SceneItem): SceneAccount;
/**
 * Who speaks in one scene and how many lines each has, most-first: the item's `characters`, as
 * Engine names and counts them. A speaker Engine sent no name for keeps its id.
 * @param {SceneItem} scene
 * @returns {{ label: string, value: number, id: string }[]}
 */
export function sceneDialogueBars(scene: SceneItem): {
    label: string;
    value: number;
    id: string;
}[];
/**
 * A scene's row: Khaos Engine's `GET /v0/stories/{id}/scenes` Row (Engine 0.11.2), as sent. The
 * table reads `id`, `index`, `heading`, `characters` and `lines`.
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
     * Engine's count of the scene's speakers: the Speakers column.
     */
    characters?: number;
    /**
     * Engine's count of the scene's spoken lines: the Lines column.
     */
    lines?: number;
    /**
     * The scene's source text lines, its heading included: the inspector's "Text lines".
     */
    textLines?: number;
    extraction?: unknown;
};
/**
 * One speaker of a scene item, named as Engine names them.
 */
export type SceneSpeaker = {
    id: string;
    name: string;
    /**
     * The lines they speak in this scene.
     */
    lines: number;
};
/**
 * A place or object a scene item names, with how often: an entry of the `locations` or `objects`
 * of Khaos Engine's `GET /v0/stories/{id}/scenes/{sceneId}` item (Engine 0.11.2), as sent.
 */
export type SceneMention = {
    id: string;
    name: string;
    /**
     * How often the scene names it. An object's count is shown in the inspector's Objects section; a place's is not.
     */
    mentions?: number;
};
/**
 * One event of a scene item.
 */
export type SceneEvent = {
    id: string;
    /**
     * `action`, `dialogue` or `transition` in the capture; Engine also writes `lyric` and `synopsis`.
     */
    kind: string;
    text: string;
    /**
     * A dialogue line's speaker.
     */
    characterId?: string;
    characterName?: string;
    parenthetical?: string;
};
/**
 * A scene: Khaos Engine's `GET /v0/stories/{id}/scenes/{sceneId}` item (Engine 0.11.1), as sent.
 */
export type SceneItem = {
    id: string;
    /**
     * 0-based place in the story.
     */
    index: number;
    /**
     * The scene heading, as written.
     */
    heading: string;
    /**
     * As the heading writes it; absent when it writes none. Engine types it as any JSON value; the capture holds `INT`, `EXT` and `INT/EXT`.
     */
    type?: unknown;
    /**
     * As the heading writes it; absent when it writes none.
     */
    timeOfDay?: string;
    /**
     * The heading's place; null when it names none.
     */
    location: {
        id: string;
        name: string;
    } | null;
    /**
     * Who speaks, in order of first line.
     */
    characters: readonly SceneSpeaker[];
    /**
     * The places the scene names.
     */
    locations: readonly SceneMention[];
    /**
     * The objects the scene names. Engine does not split present from mentioned.
     */
    objects: readonly SceneMention[];
    /**
     * The scene's events, in order.
     */
    events: readonly SceneEvent[];
    /**
     * The scene's source text lines, its heading included.
     */
    textLines: number;
};
/**
 * One Scenes table row, from Khaos Engine's `GET /v0/stories/{id}/scenes` Row (Engine 0.11.2).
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
     * The scene's speaker count, the Row's `characters`; null when the engine sent none. Never invented.
     */
    speakers: number | null;
    /**
     * The scene's spoken-line count, the Row's `lines`; null when the engine sent none. Never invented.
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
 * One line of a scene's text, in ScreenplayText's element shape.
 */
export type ScreenplayLine = {
    id: string;
    kind: string;
    text: string;
    /**
     * The speaker of a dialogue line, as the item names them.
     */
    characterId?: string;
};
export type Named = {
    id: string;
    name: string;
};
/**
 * An object the scene names, with Engine's count of its mentions.
 */
export type SceneObject = {
    id: string;
    name: string;
    /**
     * The item's `mentions`, as sent; null when it sends none, never 0.
     */
    mentions: number | null;
};
/**
 * What the Scenes inspector shows of a scene besides its speakers, read from its item.
 */
export type SceneAccount = {
    /**
     * The scene's 1-based number.
     */
    number: number;
    /**
     * The heading's place; null when it names none.
     */
    location: string | null;
    /**
     * The heading's type and time of day; '' when the item sends neither.
     */
    setting: string;
    /**
     * The scene's text lines.
     */
    lines: number;
    /**
     * The places the scene names besides its heading's own place, matched by `id` (D-10); every place when the heading names none.
     */
    named: Named[];
    /**
     * The objects the scene names, in Engine's order, each with its mentions.
     */
    objects: SceneObject[];
};
