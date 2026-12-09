import { describe, expect, it } from 'vitest'
import { sceneAccount, sceneDialogueBars, sceneRows, screenplayElements } from '@khaos-machine/khaotik-ui/components/svelte/lib/scenes.js'
import { analysis, missingPaths, recorder, sceneItems, scenes as engineScenes } from './engine-capture.js'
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
    // #123 and #122: Speakers reads the Row's `characters`, and Lines its `lines`.
    expect([...scenesRead.paths]).toEqual(expect.arrayContaining(['characters', 'lines']))
    expect([...analysisRead.paths]).toContain('sceneId')
    expect(missingPaths(rows, scenesRead.paths, 'scenes.scenes[]', ENGINE_OPTIONAL)).toEqual([])
    expect(missingPaths(titled, analysisRead.paths, 'analysis.scenes[]', ENGINE_OPTIONAL)).toEqual([])
  })

  // #122, Q2 "Spoken lines": Lines is the Row's `lines`, Engine's count of spoken lines.
  it("Lines is the Row's spoken lines for every captured row", () => {
    const shown = sceneRows(rows, titled)
    expect(shown.map((r) => r.lines)).toEqual(rows.map((r) => r.lines))
    expect(shown.every((r) => typeof r.lines === 'number')).toBe(true)
  })

  // #122: the Row's `lines` is the same measure as the item's "Who speaks": the sum of its speakers' lines.
  it("Lines equals the sum of the scene item's speaker lines, for every captured item", () => {
    const shown = new Map(sceneRows(rows, titled).map((r) => [r.id, r.lines]))
    expect(sceneItems.length).toBeGreaterThan(0)
    for (const item of sceneItems) {
      expect(shown.has(item.id), item.id).toBe(true)
      expect(shown.get(item.id), item.id).toBe(sceneDialogueBars(item).reduce((sum, b) => sum + b.value, 0))
    }
  })

  // #123: Speakers is the Row's `characters`, Engine's count of the scene's speakers.
  it("Speakers is the Row's characters for every captured row", () => {
    const shown = sceneRows(rows, titled)
    expect(shown.map((r) => r.speakers)).toEqual(rows.map((r) => r.characters))
    expect(shown.every((r) => typeof r.speakers === 'number')).toBe(true)
  })

  // #121, Q1 "Drop never-sent columns": Engine sends no word count, so the row has no `words`.
  it('carries no words key on any captured row', () => {
    for (const r of sceneRows(rows, titled)) expect(r, r.id).not.toHaveProperty('words')
  })

  // Q2 supersedes OQ-B: Lines is Engine's spoken lines, never the text lines.
  it("shows Engine's spoken lines under Lines, never its text lines", () => {
    const [row] = sceneRows([{ id: 'scene_x', index: 0, heading: 'INT. ROOM - DAY', locationId: null, characters: 2, lines: 12, textLines: 30, extraction: 'partial' }])
    expect(row?.lines).not.toBe(30)
    expect(row?.lines).toBe(12)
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
    expect(rows[0]).toMatchObject({ id: 'scn_0', n: 1, slugline: 'INT. ROOM 0 - DAY', speakers: 0, lines: 0 })
    expect(rows[0]).not.toHaveProperty('words')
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
  it('keeps an absent spoken-line count null rather than inventing 0', () => {
    const { lines: _l, ...uncounted } = scene(3)
    expect(sceneRows([uncounted])[0]?.lines).toBeNull()
  })

  it('keeps a real zero spoken-line count as 0', () => {
    expect(sceneRows([scene(4, { lines: 0 })])[0]?.lines).toBe(0)
  })

  it('keeps an absent speaker count null rather than inventing 0, and a real 0 as 0', () => {
    const { characters: _c, ...uncounted } = scene(5)
    expect(sceneRows([uncounted])[0]?.speakers).toBeNull()
    expect(sceneRows([scene(6, { characters: 0 })])[0]?.speakers).toBe(0)
  })
})

// B2: Khaos Engine's scene items (`GET /v0/stories/{id}/scenes/{sceneId}`, engine-v0/scene-items.json).
const items = sceneItems

describe("the scene item's helpers read Engine's item", () => {
  it('reads only keys the captured scene items hold', () => {
    const read = recorder()
    for (const item of items) {
      const wrapped = read.wrap(item)
      screenplayElements(wrapped)
      sceneAccount(wrapped)
      sceneDialogueBars(wrapped)
    }
    // The empty-input guard: a run over nothing records nothing and would pass vacuously.
    expect(items.length).toBeGreaterThan(0)
    expect(items.some((i) => i.objects.length)).toBe(true)
    expect(read.paths.size).toBeGreaterThan(0)
    // #124: the inspector's Objects section reads each object's `mentions`.
    expect([...read.paths]).toContain('objects[].mentions')
    expect(missingPaths(items, read.paths, 'scene-items[]', ENGINE_OPTIONAL)).toEqual([])
  })
})

describe('the scene text', () => {
  const [item] = items

  it("is the item's heading, then each event as written, with a cue and a parenthetical before a line", () => {
    const withParenthetical = /** @type {typeof item} */ (items.find((s) => s.events.some((e) => e.parenthetical)))
    const event = /** @type {typeof item.events[number]} */ (withParenthetical.events.find((e) => e.parenthetical))
    const lines = screenplayElements(withParenthetical)
    expect(lines[0]).toEqual({ id: `${withParenthetical.id}:slugline`, kind: 'slugline', text: withParenthetical.heading })
    const at = lines.findIndex((l) => l.id === event.id)
    expect(lines.slice(at - 2, at + 1)).toEqual([
      { id: `${event.id}:cue`, kind: 'character', text: event.characterName },
      { id: `${event.id}:paren`, kind: 'parenthetical', text: event.parenthetical },
      { id: event.id, kind: 'dialogue', text: event.text, characterId: event.characterId },
    ])
  })

  // `characterId` and `characterName` are optional on an event (Engine's `Event`, skip_serializing_if);
  // every captured dialogue line carries both, so one is built from a captured line without them.
  it('gives a dialogue line with no speaker no cue and no speaker id', () => {
    const line = /** @type {typeof item.events[number]} */ (item?.events.find((e) => e.kind === 'dialogue'))
    const { characterId: _i, characterName: _n, ...unnamed } = line
    expect(screenplayElements({ ...item, events: [unnamed] }).slice(1)).toStrictEqual([{ id: line.id, kind: 'dialogue', text: line.text }])
  })

  it("keeps Engine's event id and kind on each line, so a selection names a real event", () => {
    const lines = screenplayElements(/** @type {typeof item} */ (item))
    for (const e of item?.events ?? []) expect(lines.find((l) => l.id === e.id), e.id).toMatchObject({ kind: e.kind, text: e.text })
    const ids = lines.map((l) => l.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('a scene’s accounts', () => {
  it("reads the item's number, place, setting, text lines, named places and objects with their mentions, as sent", () => {
    const item = /** @type {typeof items[number]} */ (items.find((s) => s.locations.length && s.objects.length))
    expect(sceneAccount(item)).toEqual({
      number: item.index + 1,
      location: item.location?.name,
      setting: `${item.type} · ${item.timeOfDay}`,
      lines: item.textLines,
      named: item.locations.filter((l) => l.id !== item.location?.id).map((l) => ({ id: l.id, name: l.name })),
      objects: item.objects.map((o) => ({ id: o.id, name: o.name, mentions: o.mentions })),
    })
  })

  // #108, D-10: "Named here" leaves out the scene's own place, matched by id; Location already shows it.
  describe("the places named here leave out the scene's own place", () => {
    const own = /** @param {typeof items[number]} s */ (s) => s.locations.some((l) => l.id === s.location?.id)
    // In the capture, 43 items name only their own place and one names its own place and another.
    const onlyOwn = /** @type {typeof items[number]} */ (items.find((s) => own(s) && s.locations.length === 1))
    const ownAndOthers = /** @type {typeof items[number]} */ (items.find((s) => own(s) && s.locations.length > 1))

    it('has nothing named for a captured item whose only place is its own', () => {
      expect(onlyOwn).toBeTruthy()
      expect(sceneAccount(onlyOwn).named).toEqual([])
    })

    it('keeps only the other places, in Engine’s order, for a captured item naming its own place and others', () => {
      expect(ownAndOthers).toBeTruthy()
      const others = ownAndOthers.locations.filter((l) => l.id !== ownAndOthers.location?.id)
      expect(others.length).toBeGreaterThan(0)
      expect(sceneAccount(ownAndOthers).named).toEqual(others.map((l) => ({ id: l.id, name: l.name })))
    })

    // ILLUSTRATIVE (D62, as D74 widened it): no captured heading lacks a place, so the captured item
    // with its `location` set to null. Nothing is left out.
    it('keeps every place when the heading names none', () => {
      expect(sceneAccount({ ...ownAndOthers, location: null }).named).toEqual(ownAndOthers.locations.map((l) => ({ id: l.id, name: l.name })))
    })

    // ILLUSTRATIVE (D62, as D74 widened it): no two captured places share a name, so the captured
    // item with its other place renamed to its own place's name. The match is by id, never by name.
    it('matches the own place by id, so another place with the same name stays', () => {
      const ownName = /** @type {string} */ (ownAndOthers.location?.name)
      const renamed = { ...ownAndOthers, locations: ownAndOthers.locations.map((l) => (l.id === ownAndOthers.location?.id ? l : { ...l, name: ownName })) }
      const named = sceneAccount(renamed).named
      expect(named.length).toBe(ownAndOthers.locations.length - 1)
      expect(named.every((n) => n.name === ownName && n.id !== ownAndOthers.location?.id)).toBe(true)
    })
  })

  // #124: every captured object carries `mentions`, so one is built from a captured object
  // without it (D62/D74). A count the item does not carry is null, never 0; a sent 0 is kept.
  it("gives an object with no mentions a null count, and keeps a sent 0", () => {
    const item = /** @type {typeof items[number]} */ (items.find((s) => s.objects.length))
    const [first, ...rest] = item.objects
    const { mentions: _m, ...uncounted } = /** @type {typeof first} */ (first)
    expect(sceneAccount({ ...item, objects: [uncounted, ...rest] }).objects[0]).toEqual({ id: first?.id, name: first?.name, mentions: null })
    expect(sceneAccount({ ...item, objects: [{ ...first, mentions: 0 }] }).objects[0]?.mentions).toBe(0)
  })

  // Absent means hidden: `type` and `timeOfDay` are optional (`scenes.rs:42-45`).
  it("shows only the setting the item sends, and none when it sends neither", () => {
    const untyped = /** @type {typeof items[number]} */ (items.find((s) => !('type' in s)))
    expect(sceneAccount(untyped).setting).toBe(untyped.timeOfDay)
    const { type: _t, timeOfDay: _d, ...bare } = /** @type {typeof items[number]} */ (items[0])
    expect(sceneAccount(bare).setting).toBe('')
  })

  it('has no place for a scene whose heading names none', () => {
    expect(sceneAccount({ ...items[0], location: null }).location).toBeNull()
  })
})

describe('who speaks', () => {
  it("is the item's speakers, as Engine names and counts them, most lines first", () => {
    const item = /** @type {typeof items[number]} */ (items.find((s) => s.characters.length > 2))
    const bars = sceneDialogueBars(item)
    expect(bars).toHaveLength(item.characters.length)
    for (const c of item.characters) expect(bars).toContainEqual({ label: c.name, value: c.lines, id: c.id })
    expect(bars.map((b) => b.value)).toEqual([...bars.map((b) => b.value)].sort((a, b) => b - a))
  })

  it('keeps the id of a speaker Engine sent no name for', () => {
    expect(sceneDialogueBars({ ...items[0], characters: [{ id: 'character_x', name: '', lines: 3 }] })).toEqual([{ label: 'character_x', value: 3, id: 'character_x' }])
  })
})
