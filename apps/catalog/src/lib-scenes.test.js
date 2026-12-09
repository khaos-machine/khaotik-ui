import { describe, expect, it } from 'vitest'
import { sceneAccount, sceneRows, screenplayElements } from '@khaos-machine/khaotik-ui/components/svelte/lib/scenes.js'
import { analysis, missingPaths, recorder, scenes as engineScenes } from './engine-capture.js'
import { ENGINE_OPTIONAL } from './engine-optional.js'

// Khaos Engine's `GET /v0/stories/{id}/scenes` Rows (engine-v0/scenes.json) and, for each
// scene's title, the `/analysis` body's `scenes` rows (engine-v0/analysis.json).
const rows = engineScenes.scenes
const titled = analysis.scenes

describe("sceneRows reads Engine's scene rows", () => {
  it('reads only keys the captured scene rows and analysis rows hold', () => {
    const scenesRead = recorder()
    const analysisRead = recorder()
    sceneRows(rows.map((r) => scenesRead.wrap(r)), titled.map((a) => analysisRead.wrap(a)))
    // The empty-input guard: a run over nothing records nothing and would pass vacuously.
    expect(rows.length).toBeGreaterThan(0)
    expect(titled.length).toBeGreaterThan(0)
    expect(scenesRead.paths.size).toBeGreaterThan(0)
    expect([...analysisRead.paths]).toContain('sceneId')
    expect(missingPaths(rows, scenesRead.paths, 'scenes.scenes[]', ENGINE_OPTIONAL)).toEqual([])
    expect(missingPaths(titled, analysisRead.paths, 'analysis.scenes[]', ENGINE_OPTIONAL)).toEqual([])
  })

  it('Lines shows textLines for every captured row', () => {
    const shown = sceneRows(rows, titled)
    expect(shown.map((r) => r.lines)).toEqual(rows.map((r) => r.textLines))
    expect(shown.every((r) => typeof r.lines === 'number')).toBe(true)
  })

  it('Words is blank for every captured row', () => {
    expect(sceneRows(rows, titled).every((r) => r.words === null)).toBe(true)
  })

  // OQ-B: Engine's `lines` sums the scene's dialogue lines; Lines means text lines.
  it("never shows Engine's dialogue lines under Lines", () => {
    const [row] = sceneRows([{ id: 'scene_x', index: 0, heading: 'INT. ROOM - DAY', locationId: null, characters: 2, lines: 12, textLines: 30, extraction: 'partial' }])
    expect(row?.lines).not.toBe(12)
    expect(row?.lines).toBe(30)
  })

  it("carries the heading, and the analysis title of the row whose sceneId is the scene's id", () => {
    const shown = sceneRows(rows, titled)
    expect(shown.map((r) => r.slugline)).toEqual(rows.map((r) => r.heading))
    expect(shown[0]).toMatchObject({ id: rows[0]?.id, n: 1, slugline: 'INT. INDUSTRIAL ARTIST SPACE - DAY', title: 'Eviction and a Call for Help' })
    for (const r of shown) expect(r.title, r.id).toBe(titled.find((a) => a.sceneId === r.id)?.analysis?.title)
  })

  it('has no title for a scene no analysis row names, or with no analysis rows', () => {
    const others = titled.filter((a) => a.sceneId !== rows[0]?.id)
    expect(sceneRows(rows, others)[0]?.title).toBe('')
    expect(sceneRows(rows)[0]?.title).toBe('')
  })

  it('has no title for a scene whose analysis row carries no analysis yet', () => {
    expect(sceneRows(rows.slice(0, 1), [{ sceneId: String(rows[0]?.id), analysis: null }])[0]?.title).toBe('')
  })
})

// The data layer's Scenes section (data-layer plan A4; audit §1.6, §3.13). Moved from Khaos App
// with its assertions intact (catalog app-coverage plan, T3).

/** An Engine scene Row (`GET /v0/stories/{id}/scenes`). @param {number} i @param {Record<string, unknown>} [extra] */
const scene = (i, extra = {}) =>
  ({
    id: `scn_${i}`,
    index: i,
    heading: `INT. ROOM ${i} - DAY`,
    locationId: null,
    characters: 0,
    lines: 0,
    textLines: i,
    extraction: 'partial',
    ...extra,
  })

describe('the scene rows', () => {
  it('numbers every scene from 1 and keeps all 57 of B4P addressable', () => {
    const rows = sceneRows(Array.from({ length: 57 }, (_, i) => scene(i)))
    expect(rows).toHaveLength(57)
    expect(rows[0]).toMatchObject({ id: 'scn_0', n: 1, slugline: 'INT. ROOM 0 - DAY', words: null, lines: 0 })
    expect(rows[56]?.n).toBe(57)
  })

  // Engine sends no read count, so no row claims a read; the host's newer counts reach the
  // table through SceneTable's `reads`.
  it('leaves the Read mark absent, never "missing", with no read count to read', () => {
    expect(sceneRows([scene(1), scene(2)]).map((r) => [r.read, r.reads, r.takes])).toEqual([[null, 0, 0], [null, 0, 0]])
  })

  it('keeps a scene with no index unnumbered rather than inventing one', () => {
    const { index: _dropped, ...unnumbered } = scene(3)
    expect(sceneRows([unnumbered])[0]?.n).toBeNull()
  })

  // #77, D75: a count the engine did not send is unknown, not zero. A real 0 stays 0.
  it('keeps an absent text-line count null rather than inventing 0', () => {
    const { textLines: _l, ...uncounted } = scene(3)
    expect(sceneRows([uncounted])[0]).toMatchObject({ words: null, lines: null })
  })

  it('keeps a real zero text-line count as 0', () => {
    expect(sceneRows([scene(4, { textLines: 0 })])[0]).toMatchObject({ words: null, lines: 0 })
  })
})

describe('the scene text', () => {
  const segment = {
    kind: 'scene',
    sceneId: 'scn_48',
    label: "INT. DESMOND'S APARTMENT - NIGHT",
    startMs: 0,
    durationMs: 8000,
    events: [
      { elementType: 'action', elementId: 'act_1', text: 'Des is watching a late movie.' },
      { elementType: 'dialogue', elementId: 'dia_1', text: 'Hello', characterId: 'chr_des', characterName: 'DESMOND', parenthetical: '(sleepy)' },
      { elementType: 'transition', elementId: 'tr_1', text: 'JUMP CUT TO:' },
    ],
  }

  it('is the slugline, then each element as written, with a cue and a parenthetical before a line', () => {
    expect(screenplayElements(segment).map((e) => [e.kind, e.text])).toEqual([
      ['slugline', "INT. DESMOND'S APARTMENT - NIGHT"],
      ['action', 'Des is watching a late movie.'],
      ['character', 'DESMOND'],
      ['parenthetical', '(sleepy)'],
      ['dialogue', 'Hello'],
      ['transition', 'JUMP CUT TO:'],
    ])
  })

  it('keeps the engine’s element id on each line, so a selection names a real element', () => {
    const ids = screenplayElements(segment).map((e) => e.id)
    expect(ids).toContain('act_1')
    expect(ids).toContain('dia_1')
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('a scene’s accounts', () => {
  it('joins the ids the row serves to names, and drops one the lists do not hold', () => {
    const s = scene(4, { locationId: 'loc_1', nonSpeaking: ['c2'], mentioned: ['c3', 'gone'], objects: ['o1'], mentionedObjects: ['o2'], mentionedLocations: ['loc_2'] })
    const account = sceneAccount(s, {
      characters: [{ id: 'c2', name: 'JETTA' }, { id: 'c3', name: 'MADISON' }],
      locations: [{ id: 'loc_1', name: "DESMOND'S APARTMENT" }, { id: 'loc_2', name: 'AIRPORT' }],
      objects: [{ id: 'o1', name: 'phone' }, { id: 'o2', name: 'car' }],
    })
    expect(account).toEqual({
      location: "DESMOND'S APARTMENT",
      nonSpeaking: [{ id: 'c2', name: 'JETTA' }],
      mentioned: [{ id: 'c3', name: 'MADISON' }],
      named: [{ id: 'o2', name: 'car' }, { id: 'loc_2', name: 'AIRPORT' }],
      objects: [{ id: 'o1', name: 'phone' }],
    })
  })
})
