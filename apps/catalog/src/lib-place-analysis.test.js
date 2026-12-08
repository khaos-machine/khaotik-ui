import { describe, expect, it } from 'vitest'
import { placeAnalysisView } from '@khaos-machine/khaotik-ui/components/svelte/lib/place-analysis.js'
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

  it('shows no connections and no engine checks: Engine serves neither the names nor the checks', () => {
    // Engine stores a connection's places by id alone (`a`, `b`), and a place's checks in its
    // provenance, which `/analysis` does not serve.
    expect(apartment.analysis.connections.length).toBeGreaterThan(0)
    expect(view).not.toHaveProperty('connections')
    expect(view).not.toHaveProperty('review')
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
