import { describe, expect, it } from 'vitest'
import { sceneAnalysisView, suggestionWords } from '@khaos-machine/khaotik-ui/components/svelte/lib/scene-analysis.js'
import { analysis, missingPaths, recorder } from './engine-capture.js'
import { ENGINE_OPTIONAL } from './engine-optional.js'

// Khaos Engine's `GET /v0/stories/{id}/analysis`, `scenes[]`: each entry carries the scene's
// `analysis` and, beside it, `madeBy`. The capture is src/data/engine-v0/analysis.json.
const entries = analysis.scenes
const first = entries[0]

const lookup = {
  names: [{ id: 'object_lock', name: 'lock' }],
  lines: new Map([['action_1', 'There is a chain and lock on the door.']]),
}
const noLookup = { names: [], lines: new Map() }

describe('sceneAnalysisView reads what Engine sends', () => {
  it('reads only keys the captured scene analyses hold', () => {
    const { paths, wrap } = recorder()
    let ran = 0
    for (const entry of entries) {
      if (!entry?.analysis) continue
      const e = wrap(entry)
      sceneAnalysisView(e.analysis, noLookup, e.madeBy)
      ran += 1
    }
    // The empty-input guard: a run over nothing records nothing and would pass vacuously.
    expect(ran).toBeGreaterThan(0)
    expect(paths.size).toBeGreaterThan(0)
    expect(missingPaths(entries, paths, 'analysis.scenes[]', ENGINE_OPTIONAL)).toEqual([])
  })

  it("takes every scene's themes and plot beats as the text of Engine's objects", () => {
    for (const entry of entries) {
      const v = sceneAnalysisView(entry.analysis, noLookup, entry.madeBy)
      expect(v?.themes, entry.sceneId).toEqual(entry.analysis.narrative.themes.map((t) => t.text))
      expect(v?.beats, entry.sceneId).toEqual(entry.analysis.narrative.plot_beats.map((b) => b.text))
    }
    expect(sceneAnalysisView(first.analysis, noLookup, first.madeBy)?.themes).toEqual(['eviction', 'isolation', 'need for help'])
  })

  it('names the model and provider from madeBy, and nothing Engine does not serve', () => {
    expect(sceneAnalysisView(first.analysis, noLookup, first.madeBy)?.provenance).toEqual({
      process: null,
      model: 'deepseek/deepseek-v4.1-flash · Fireworks',
      storyDataChange: null,
      fingerprint: null,
    })
  })

  it('says who made it only when madeBy is given', () => {
    expect(sceneAnalysisView(first.analysis, noLookup)?.provenance).toBeNull()
    expect(sceneAnalysisView(first.analysis, noLookup, null)?.provenance).toBeNull()
  })

  it('has no model when madeBy names neither a model nor a provider', () => {
    expect(sceneAnalysisView(first.analysis, noLookup, { run: first.madeBy.run })?.provenance?.model).toBeNull()
  })

  it('shows the rest of the captured body', () => {
    const v = sceneAnalysisView(first.analysis, noLookup, first.madeBy)
    expect(v).toMatchObject({ title: 'Eviction and a Call for Help', tone: first.analysis.narrative.emotional_tone, role: first.analysis.narrative.story_role })
    expect(v?.speakers.length).toBe(first.analysis.speaking_characters.length)
    expect(v?.interactions.length).toBe(first.analysis.character_interactions.length)
    expect(v?.arcMoments.length).toBe(first.analysis.arc_moments.length)
    expect(v?.suggestions.length).toBe(first.analysis._pending_suggestions.length)
  })

  it('is absent when the engine sends no analysis', () => {
    expect(sceneAnalysisView(undefined, lookup)).toBeNull()
  })
})

// The guards' reviews of the model's suggestions, as Engine keeps them under
// `_pending_suggestions`, trimmed to two that show each outcome.
const reviewed = {
  ...first.analysis,
  _pending_suggestions: [
    { record_id: 'appear_1', suggestion: 'bind', bind_to: 'object_lock', evidence_event_ids: ['action_1'], kind: 'object appearance', outcome: 'accepted' },
    { record_id: 'ref_2', suggestion: 'new', bind_to: '', evidence_event_ids: ['action_9'], kind: 'reference', outcome: 'rejected', reason: 'evidence outside this scene' },
  ],
}

describe('sceneAnalysisView suggestions', () => {
  it('lists every reviewed suggestion with its outcome and reason, and its evidence line', () => {
    const [accepted, rejected] = sceneAnalysisView(reviewed, lookup)?.suggestions ?? []
    expect(accepted).toMatchObject({ recordId: 'appear_1', kind: 'object appearance', words: 'bind to lock', outcome: 'accepted', reason: '' })
    expect(accepted.evidence).toEqual(['There is a chain and lock on the door.'])
    expect(rejected).toMatchObject({ recordId: 'ref_2', words: 'new', outcome: 'rejected', reason: 'evidence outside this scene' })
    // An event the scene does not hold is named by its id, never dropped.
    expect(rejected.evidence).toEqual(['action_9'])
  })
})

describe('suggestionWords', () => {
  it('words each closed suggestion, and a bind by its target', () => {
    expect(suggestionWords('bind', 'object_x', [])).toBe('bind to object_x')
    expect(suggestionWords('not_present', '', [])).toBe('not present')
    expect(suggestionWords('cannot_tell', '', [])).toBe('cannot tell from this scene')
  })
})

describe('the key recorder', () => {
  it('records full paths with indices collapsed, and no length, method or prototype member', () => {
    const { paths, wrap } = recorder()
    const r = wrap({ a: { list: [{ text: 'x' }], values: 1 }, b: 2 })
    void r.a.list.map((/** @type {{ text: string }} */ x) => x.text)
    void r.a.list.length
    void r.a.values
    void ('b' in r)
    void r.toString
    void Object.keys(r.a)
    expect([...paths].sort()).toEqual(['a', 'a.list', 'a.list[].text', 'a.values', 'b'])
  })

  it('reports a path no item holds, and one an Engine-cited entry excuses', () => {
    const items = [{ a: { b: [{ c: 1 }] } }]
    expect(missingPaths(items, ['a.b[].c', 'a.b[].d', 'a.x'], 'k', [{ record: 'k', key: 'a.x', source: 'x.rs:1' }])).toEqual(['a.b[].d'])
  })

  it('lists only Engine-cited optional keys', () => {
    for (const o of ENGINE_OPTIONAL) expect(o.source, `${o.record} ${o.key}`).toMatch(/\.rs:\d+/)
  })
})
