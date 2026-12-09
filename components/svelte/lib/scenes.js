// The Scenes destination, as data: Khaos Engine's scene rows and scene item in, the table rows,
// the scene text and the scene's accounts out. Pure. Moved from Khaos App's `src/app/scenes.ts`
// and `sceneDialogueBars` in `src/domain/dashboard.ts` (catalog app-coverage plan, T3).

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
 * A scene: Khaos Engine's `GET /v0/stories/{id}/scenes/{sceneId}` item (Engine 0.11.2), as sent.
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
 * One row of the `/analysis` body's `scenes` (`GET /v0/stories/{id}/analysis`, Engine 0.11.2), as sent.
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
export function sceneRows(scenes, analyses = []) {
  const titles = new Map(analyses.map((a) => [a.sceneId, a.analysis?.title ?? '']))
  return scenes.map((s) => ({
    id: s.id,
    n: s.index === undefined ? null : s.index + 1,
    slugline: s.heading ?? '',
    title: titles.get(s.id) ?? '',
    // The Row carries no setting or time of day.
    setting: '',
    time: '',
    // Engine's speaker and spoken-line counts. A count the Row leaves out is blank, never 0 (D96).
    speakers: s.characters ?? null,
    lines: s.lines ?? null,
    // Engine sends no read count. A host's newer counts reach the table through its `reads` prop.
    read: null,
    reads: 0,
    takes: 0,
  }))
}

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
export function screenplayElements(scene) {
  return [
    { id: `${scene.id}:slugline`, kind: 'slugline', text: scene.heading },
    ...scene.events.flatMap((e) => {
      if (e.kind !== 'dialogue') return [{ id: e.id, kind: e.kind, text: e.text }]
      return [
        ...(e.characterName ? [{ id: `${e.id}:cue`, kind: 'character', text: e.characterName }] : []),
        ...(e.parenthetical ? [{ id: `${e.id}:paren`, kind: 'parenthetical', text: e.parenthetical }] : []),
        { id: e.id, kind: 'dialogue', text: e.text, ...(e.characterId ? { characterId: e.characterId } : {}) },
      ]
    }),
  ]
}

/** @typedef {{ id: string, name: string }} Named */

/**
 * An object the scene names, with Engine's count of its mentions.
 * @typedef {Object} SceneObject
 * @property {string} id
 * @property {string} name
 * @property {number | null} mentions The item's `mentions`, as sent; null when it sends none, never 0.
 */

/**
 * What the Scenes inspector shows of a scene besides its speakers, read from its item.
 * @typedef {Object} SceneAccount
 * @property {number} number The scene's 1-based number.
 * @property {string | null} location The heading's place; null when it names none.
 * @property {string} setting The heading's type and time of day; '' when the item sends neither.
 * @property {number} lines The scene's text lines.
 * @property {Named[]} named The places the scene names besides its heading's own place, matched by `id` (D-10); every place when the heading names none.
 * @property {SceneObject[]} objects The objects the scene names, in Engine's order, each with its mentions.
 */

/** @param {SceneMention} m @returns {Named} */
const named = (m) => ({ id: m.id, name: m.name })

/** @param {SceneMention} m @returns {SceneObject} */
const counted = (m) => ({ id: m.id, name: m.name, mentions: m.mentions ?? null })

/**
 * The scene's accounts, read from its item as sent. Engine sends no silent or mentioned
 * characters and no word count, so none is shown.
 * @param {SceneItem} scene
 * @returns {SceneAccount}
 */
export function sceneAccount(scene) {
  return {
    number: scene.index + 1,
    location: scene.location?.name || null,
    setting: [scene.type, scene.timeOfDay].filter(Boolean).join(' · '),
    lines: scene.textLines,
    named: scene.locations.filter((l) => l.id !== scene.location?.id).map(named),
    objects: scene.objects.map(counted),
  }
}

/**
 * Who speaks in one scene and how many lines each has, most-first: the item's `characters`, as
 * Engine names and counts them. A speaker Engine sent no name for keeps its id.
 * @param {SceneItem} scene
 * @returns {{ label: string, value: number, id: string }[]}
 */
export function sceneDialogueBars(scene) {
  return scene.characters
    .map((c) => ({ label: c.name || c.id, value: c.lines, id: c.id }))
    .sort((a, b) => b.value - a.value)
}
