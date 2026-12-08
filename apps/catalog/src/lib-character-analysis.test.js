import { describe, expect, it } from 'vitest'
import { characterAnalysisView } from '@khaos-machine/khaotik-ui/components/svelte/lib/character-analysis.js'
import { analysis, missingPaths, recorder } from './engine-capture.js'
import { ENGINE_OPTIONAL } from './engine-optional.js'

// Khaos Engine's `GET /v0/stories/{id}/analysis`, `characters[]`: each entry carries the
// character's `analysis` and, beside it, `madeBy`. The capture is src/data/engine-v0/analysis.json.
const entries = analysis.characters
/** @param {string} name */
const character = (name) => {
  const entry = entries.find((c) => c.name === name)
  if (!entry) throw new Error(`no captured character ${name}`)
  return entry
}
const madison = character('MADISON')
const desmond = character('DESMOND')

describe('characterAnalysisView reads what Engine sends', () => {
  it('reads only keys the captured character analyses hold', () => {
    const { paths, wrap } = recorder()
    let ran = 0
    for (const entry of entries) {
      if (!entry?.analysis) continue
      const e = wrap(entry)
      characterAnalysisView(e.analysis, e.madeBy)
      ran += 1
    }
    // The empty-input guard: a run over nothing records nothing and would pass vacuously.
    expect(ran).toBeGreaterThan(0)
    expect(paths.size).toBeGreaterThan(0)
    expect(missingPaths(entries, paths, 'analysis.characters[]', ENGINE_OPTIONAL)).toEqual([])
  })

  it('names the model and provider from madeBy, and nothing Engine does not serve', () => {
    expect(characterAnalysisView(madison.analysis, madison.madeBy)?.madeBy).toEqual({
      process: null,
      model: 'deepseek/deepseek-v4.1-flash · Parasail',
      fingerprint: null,
    })
  })

  it('says who made it only when madeBy is given', () => {
    expect(characterAnalysisView(madison.analysis)?.madeBy).toBeNull()
    expect(characterAnalysisView(madison.analysis, null)?.madeBy).toBeNull()
    expect(characterAnalysisView(madison.analysis, { run: madison.madeBy.run })?.madeBy?.model).toBeNull()
  })
})

describe('characterAnalysisView', () => {
  const view = characterAnalysisView(desmond.analysis, desmond.madeBy)

  it("cites scenes by the script's number, not the request's label", () => {
    // S2 is the second scene Desmond is in, and scene 6 of the script.
    expect(view?.want.scenes).toBe('Sc 6, Sc 19, Sc 26, Sc 49, Sc 54')
    const m = characterAnalysisView(madison.analysis)
    expect(m?.arc.end.scenes).toBe('Sc 54')
    expect(m?.arc.turns[0]).toEqual({ scene: 'Sc 2', kind: 'decision', change: madison.analysis.story.arc.turns[0].change })
    expect(m?.voiceProfile?.auditionLines[0]).toEqual({ line: 'Shit! I thought I had two more days. Damn it!', scene: 'Sc 1' })
  })

  it("turns a scene label inside a sentence into the script's number too", () => {
    expect(characterAnalysisView(madison.analysis)?.relationships[0]).toMatchObject({
      name: 'JASON',
      basis: 'recurring',
      scenes: 'Sc 1, Sc 2',
      development: expect.stringContaining('she needs him (Sc 1).'),
    })
  })

  // D62: every label Madison's captured prose cites is in her `_scenes`, so the label the
  // analysis does not explain is made by leaving S2 out of her captured `_scenes`; the prose is
  // her first relationship's, as captured.
  it('leaves a label the analysis does not explain as written', () => {
    const { S2: _, ...scenes } = madison.analysis._scenes
    const development = characterAnalysisView({ ...madison.analysis, _scenes: scenes })?.relationships[0].development
    expect(development).toContain('she needs him (Sc 1).')
    expect(development).toContain('knocks him out with the empty can (S2).')
  })

  // D62: every captured relationship carries a name, so the one without is Madison's first
  // with its name removed.
  it('keeps the label only when no name was stored', () => {
    const { name: _, ...unnamed } = madison.analysis.story.relationships[0]
    const v = characterAnalysisView({ ...madison.analysis, story: { ...madison.analysis.story, relationships: [unnamed] } })
    expect(v?.relationships[0].name).toBe('C1')
  })

  it('says who each tie line means, who settled it, and shows the line', () => {
    expect(view?.ties.map((t) => [t.tie, t.people.map((p) => [p.who, p.decidedBy])])).toEqual([
      ['brother', [['Cannot tell', 'Analysis']]],
      ['friend', [['FIFTH', 'Decision model 0.97'], ['JETTA', 'Decision model 0.66']]],
    ])
    expect(view?.ties[1].people[0].lines[0]).toEqual({ scene: 'Sc 12', speaker: 'DESMOND', wording: 'my friend', text: "And he's not just my friend. He's your fucking brother. " })
    expect(characterAnalysisView(character('MRS. PEACLE').analysis)?.ties[0].people[0]).toMatchObject({ who: 'Never brought on: Mr. Peacle', decidedBy: 'Analysis' })
  })

  it('shows what the script does not state as nothing', () => {
    expect(view?.demographics).toEqual({ gender: 'male', age: '' })
    expect(view?.voiceProfile?.accent).toBe('')
    expect(characterAnalysisView(character('FIFTH').analysis)?.demographics.age).toBe('thirty two')
  })

  it("carries the engine's own findings", () => {
    expect(view?.review).toEqual(desmond.analysis._response_review.ties.map((finding) => ({ reading: 'ties', finding })))
    expect(view?.review[0]).toEqual({ reading: 'ties', finding: 'P1 L1: assigned 0 times' })
  })

  it('is null for no analysis and for one in the shape the engine no longer writes', () => {
    expect(characterAnalysisView(null)).toBeNull()
    expect(characterAnalysisView({ name: 'FIONA', analysis: { profile: {} } })).toBeNull()
  })

  // D62: every captured character speaks, so the one who never does is Madison's analysis
  // with no voice reading.
  it('reads a character who never speaks', () => {
    const silent = characterAnalysisView({ ...madison.analysis, casting: { ...madison.analysis.casting, voice: null, voice_profile: null } })
    expect(silent?.voice).toBeNull()
    expect(silent?.voiceProfile).toBeNull()
  })
})
