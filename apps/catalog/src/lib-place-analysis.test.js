import { describe, expect, it } from 'vitest'
import { placeAnalysisView } from '@khaos-machine/khaotik-ui/components/svelte/lib/place-analysis.js'
import { namesById } from '@khaos-machine/khaotik-ui/components/svelte/lib/analysis-labels.js'
import { analysis, locations, missingPaths, recorder } from './engine-capture.js'
import { ENGINE_OPTIONAL } from './engine-optional.js'

// Khaos Engine's `GET /v0/stories/{id}/analysis`, `places[]`: each entry carries the place's
// `analysis` and, beside it, `madeBy`. The capture is src/data/engine-v0/analysis.json.
const entries = analysis.places
/** @param {string} name */
const place = (name) => {
  const entry = entries.find((p) => p.name === name)
  if (!entry) throw new Error(`no captured place ${name}`)
  return entry
}
// Eleven scenes, two connections and eighteen wordings.
const apartment = place("DESMOND'S APARTMENT")
// One scene: its story is that scene's own.
const space = place('INDUSTRIAL ARTIST SPACE')

describe('placeAnalysisView reads what Engine sends', () => {
  it('reads only keys the captured place analyses hold', () => {
    const { paths, wrap } = recorder()
    let ran = 0
    for (const entry of entries) {
      if (!entry?.analysis) continue
      const e = wrap(entry)
      placeAnalysisView(e.analysis, e.madeBy)
      ran += 1
    }
    // The empty-input guard: a run over nothing records nothing and would pass vacuously.
    expect(ran).toBeGreaterThan(0)
    expect(paths.size).toBeGreaterThan(0)
    expect(missingPaths(entries, paths, 'analysis.places[]', ENGINE_OPTIONAL)).toEqual([])
  })

  it("gives Engine's facts: the scenes set here, and its counts largest first", () => {
    expect(placeAnalysisView(apartment.analysis, apartment.madeBy)?.facts).toEqual({
      scenes: 11,
      interiorExterior: 'INT 9 · EXT 1',
      timeOfDay: 'NIGHT 7 · DAY 4',
      parts: [],
      spokenOf: 0,
    })
    for (const entry of entries) {
      expect(placeAnalysisView(entry.analysis, entry.madeBy)?.facts?.scenes, entry.name).toBe(entry.analysis.facts.scenes.length)
    }
    expect(placeAnalysisView(place('AIRPORT').analysis)?.facts?.parts).toEqual(place('AIRPORT').analysis.facts.parts.map((p) => p.name))
  })

  // D62: every captured place carries `facts`, so the record without them is the captured
  // apartment with `facts` removed.
  it('has no facts, rather than a count of 0, when the analysis carries none', () => {
    const { facts: _, ...withoutFacts } = apartment.analysis
    expect(placeAnalysisView(withoutFacts)?.facts).toBeNull()
  })

  it('names the model and provider from madeBy, and nothing Engine does not serve', () => {
    expect(placeAnalysisView(apartment.analysis, apartment.madeBy)?.madeBy).toEqual({
      process: null,
      model: 'deepseek/deepseek-v4.1-flash · Fireworks',
      fingerprint: null,
    })
  })

  it('says who made it only when madeBy is given', () => {
    expect(placeAnalysisView(apartment.analysis)?.madeBy).toBeNull()
    expect(placeAnalysisView(apartment.analysis, null)?.madeBy).toBeNull()
    expect(placeAnalysisView(apartment.analysis, { run: apartment.madeBy.run })?.madeBy?.model).toBeNull()
  })
})

describe('placeAnalysisView', () => {
  const view = placeAnalysisView(apartment.analysis, apartment.madeBy)

  it("shows the story with scene labels as the script's numbers", () => {
    expect(view?.events[0]).toEqual({ scene: 'Sc 19', what: apartment.analysis.story.events[0].what })
    expect(view?.role).toEqual({ weight: 'main', does: apartment.analysis.story.role.function })
    expect(placeAnalysisView(place("FIFTH'S LOFT").analysis)?.change.kind).toBe('hands')
  })

  it('says what each wording means and who read it', () => {
    expect(view?.mentions.slice(0, 2).map((m) => [m.wording, m.readings[0].means, m.readings[0].decidedBy])).toEqual([
      ['his apartment', 'This place', 'Both readers 0.99'],
      ['his kitchen', 'Part of this place', 'Both readers 1.00'],
    ])
    expect(view?.mentions[0].readings[0].lines).toEqual([{ scene: 'Sc 20', text: apartment.analysis.mentions.wordings[0].lines[0].text }])
  })

  it('names a place elsewhere by the words Engine stores, and another place by what it is', () => {
    const readings = entries.flatMap((e) => placeAnalysisView(e.analysis)?.mentions.flatMap((m) => m.readings) ?? [])
    expect(readings.map((r) => r.means)).toContain('Elsewhere: the park')
    // Engine stores a place the story lists by id alone (`location_id`), so the reading is named
    // by what it is.
    expect(readings.map((r) => r.means)).toContain('Another place')
    expect(readings.every((r) => r.means !== '')).toBe(true)
  })

  // D62: a place the story does not list, Engine keeps by the name the script gives it
  // (khaos-engine `src/analysis/place/names.rs`, `other_place`), and the capture holds no such
  // reading. This is the first captured `other_place` reading with its `location_id` replaced
  // by a `name`: the captured name of the place that id stands for (engine-v0/locations.json).
  it("names another place by the name Engine stores, when it stores one", () => {
    const owner = /** @type {(typeof entries)[number]} */ (entries.find((e) => e.analysis.mentions.wordings?.some((w) => w.readings.some((r) => r.reading === 'other_place'))))
    const wording = owner.analysis.mentions.wordings.find((w) => w.readings.some((r) => r.reading === 'other_place'))
    const captured = wording.readings.find((r) => r.reading === 'other_place')
    const name = locations.locations.find((l) => l.id === captured.location_id)?.name
    expect(name).toBeTruthy()
    const { location_id: _, ...unlisted } = { ...captured, name }
    const named = { ...owner.analysis, mentions: { wordings: [{ ...wording, readings: [unlisted] }] } }
    expect(placeAnalysisView(named)?.mentions[0].readings[0].means).toBe(name)
  })

  // Regression guard (P4): Engine stores a connection's places by id alone (`a`, `b`), so with
  // no place list to name them there are no connections; and a place's checks are in its
  // provenance, which `/analysis` does not serve.
  it('shows no connections without a place list, and no engine checks', () => {
    expect(apartment.analysis.connections.length).toBeGreaterThan(0)
    expect(view?.connections ?? []).toEqual([])
    expect(view).not.toHaveProperty('review')
  })

  // Regression guard (P4): a `location_id` the place list does not hold reads as A2 left it.
  it('reads "Another place" for a location_id the place list does not hold', () => {
    const name = namesById?.(analysis.places.filter((p) => p.id !== 'location_01M99FM0MFRGST1K5WX8RR6NH0')) ?? null
    const owner = entries.find((e) => e.analysis.mentions.wordings?.some((w) => w.readings.some((r) => r.location_id === 'location_01M99FM0MFRGST1K5WX8RR6NH0')))
    const readings = placeAnalysisView(owner?.analysis, null, name)?.mentions.flatMap((m) => m.readings) ?? []
    expect(readings.map((r) => r.means)).toContain('Another place')
  })

  it('takes a one-scene place\'s story as that scene\'s, and no change kind for "none"', () => {
    expect(placeAnalysisView(space.analysis)).toMatchObject({ fromScene: true, change: { kind: '' } })
    expect(view?.fromScene).toBe(false)
  })

  // The shape khaos-tools wrote before 0.66: one flat object with `description`, `atmosphere`…
  it('is null for an analysis in the older shape, and for none', () => {
    expect(placeAnalysisView({ description: 'A loft', atmosphere: 'dark' })).toBeNull()
    expect(placeAnalysisView(null)).toBeNull()
  })
})

// Plan revision 5, A4 item 8 (K: "Yes, restore in A4"): Engine names a connection's places, and
// an `other_place` reading's place, by id; the `/analysis` body's `places` names them, through
// the one id lookup the Overview's pairs use.
describe('placeAnalysisView names places by id through the place list', () => {
  const name = () => namesById(analysis.places)
  const placeName = (/** @type {string} */ id) => analysis.places.find((p) => p.id === id)?.name
  const RELATION = /** @type {Record<string, string>} */ ({ above: 'is above', inside: 'is inside' })

  it('reads only keys the captured places hold, the connections and readings\' ids included', () => {
    const { paths, wrap } = recorder()
    let ran = 0
    for (const entry of entries) {
      const e = wrap(entry)
      placeAnalysisView(e.analysis, e.madeBy, name())
      ran += 1
    }
    expect(ran).toBeGreaterThan(0)
    for (const path of ['analysis.connections[].a', 'analysis.connections[].b', 'analysis.connections[].relation', 'analysis.connections[].decided_by', 'analysis.mentions.wordings[].readings[].location_id']) {
      expect(paths, path).toContain(path)
    }
    expect(missingPaths(entries, paths, 'analysis.places[]', ENGINE_OPTIONAL)).toEqual([])
  })

  it('restores the captured connections, each "{a} {relation} {b}" by the places\' captured names (P1)', () => {
    const all = entries.flatMap((e) => placeAnalysisView(e.analysis, e.madeBy, name())?.connections ?? [])
    const captured = entries.flatMap((e) => e.analysis.connections ?? [])
    expect(captured).toHaveLength(4)
    expect(all.map((c) => c.sentence)).toEqual(captured.map((c) => `${placeName(c.a)} ${RELATION[c.relation]} ${placeName(c.b)}`))
    expect(all.map((c) => c.sentence)).toContain("ROOFTOP is inside FIFTH'S LOFT")
    expect(all[0].decidedBy).toBe('Decision model 0.88')
    expect(all[0].evidence[0].words).toBe(captured[0].evidence[0].words)
    expect(all[0].evidence[0].scene).toMatch(/^Sc \d+$/)
  })

  it("names every captured other_place reading by its place's captured name (P2)", () => {
    const named = entries.flatMap((e) => (e.analysis.mentions.wordings ?? []).flatMap((w) => w.readings.filter((r) => r.reading === 'other_place')))
    expect(named).toHaveLength(9)
    const means = entries.flatMap((e) => (placeAnalysisView(e.analysis, e.madeBy, name())?.mentions ?? []).flatMap((m) => m.readings.map((r) => r.means)))
    for (const r of named) expect(means).toContain(placeName(r.location_id))
    expect(means).not.toContain('Another place')
  })

  // D62: the first captured connection with `decided_by: "mention"`, as Engine writes a
  // connection the mentions imply (khaos-engine src/analysis/place/connections.rs:248).
  it('reads a connection the mentions imply as "Mentions" (P3)', () => {
    const owner = /** @type {(typeof entries)[number]} */ (entries.find((e) => e.analysis.connections?.length))
    const mentioned = { ...owner.analysis, connections: [{ ...owner.analysis.connections[0], decided_by: 'mention' }] }
    expect(placeAnalysisView(mentioned, null, name())?.connections[0].decidedBy).toBe('Mentions 0.88')
  })

  it('reads an end the place list does not hold as "Another place"', () => {
    const owner = /** @type {(typeof entries)[number]} */ (entries.find((e) => e.analysis.connections?.length))
    const c = owner.analysis.connections[0]
    const partial = namesById(analysis.places.filter((p) => p.id !== c.b))
    expect(placeAnalysisView(owner.analysis, null, partial)?.connections[0].sentence).toBe(`${placeName(c.a)} ${RELATION[c.relation]} Another place`)
  })
})
