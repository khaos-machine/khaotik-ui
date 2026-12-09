import { describe, it, expect } from 'vitest'
import {
  buildLanes,
  buildTimeline,
  elementAt,
  formatTimecode,
  segmentAt,
} from '@khaos-machine/khaotik-ui/components/svelte/lib/timeline.js'
import { compositionItems, sceneItems } from '../engine-capture.js'

// The composition → timeline projection behind StoryPlayer. Pure maths, so it is tested
// on its own: a wrong start is invisible in a screenshot and obvious here.
//
// The input is Khaos Engine's composition item, `GET /v0/stories/{id}/compositions/{id}`
// (src/data/engine-v0/composition-items.json, Engine 0.11.2). Its events' `startMs` are
// composition-absolute (capture places them back to back from 0), and its segments carry no
// `startMs`. Frame ruling (f): a segment starts at the first event placed at or after it; the
// extent is the greatest event end.
//
// The capture is untimed (every durationMs 0). The timed rows below are D62, declared: captured
// segments, with ids, kinds, headings and speakers as captured, and their event times REPLACED.

const item = compositionItems[0]
const sceneEvents = sceneItems.flatMap((s) => s.events)
const scenes = item.segments.filter((s) => s.kind === 'scene')
const section = item.segments.find((s) => s.kind === 'section')

/** D62: a captured segment with its events' [startMs, durationMs] replaced. */
const placed = (segment, times) => ({
  ...segment,
  events: segment.events.slice(0, times.length).map((e, i) => ({ ...e, startMs: times[i][0], durationMs: times[i][1] })),
  ...(segment.kind === 'scene' ? { durationMs: times.reduce((sum, [, d]) => sum + d, 0) } : {}),
})
/** D62: a captured section, with the given level and title, and no events. */
const sectionOf = (level, title = section.title, events = []) => ({ ...section, sectionId: `${section.sectionId}-${title}-${level}`, level, title, events })

// Two captured scenes, timed back to back: A's two events 0-20 s and 20-31 s, B's 31-56 s.
const A = placed(scenes[0], [[0, 20000], [20000, 11000]])
const B = placed(scenes[1], [[31000, 25000]])

describe('buildTimeline on the captured composition (step 3)', () => {
  it('reads every captured segment: none is unreadable', () => {
    const t = buildTimeline(item.segments, { characters: item.characters, sceneEvents })
    expect(t.unreadable).toEqual([])
    expect(t.segments).toHaveLength(scenes.length)
    expect(t.sections).toHaveLength(item.segments.length - scenes.length)
  })

  it('places an untimed composition at 0 throughout, with an extent of 0', () => {
    const t = buildTimeline(item.segments)
    expect(t.total).toBe(0)
    expect(new Set(t.segments.map((s) => s.start))).toEqual(new Set([0]))
  })

  it("maps each event to a beat field by field: id, kind, the speaker's name and the Scene item's words", () => {
    const t = buildTimeline(item.segments, { characters: item.characters, sceneEvents })
    const beats = t.segments.flatMap((s) => s.events)
    const dialogue = beats.find((b) => b.elementType === 'dialogue')
    const source = item.segments.flatMap((s) => s.events).find((e) => e.id === dialogue.elementId)
    const words = sceneEvents.find((e) => e.id === source.id)
    expect(dialogue).toEqual({
      elementId: source.id,
      elementType: 'dialogue',
      characterName: item.characters[source.characterId],
      text: words.text,
      parenthetical: words.parenthetical ?? null,
      timing: 'estimated',
      start: 0,
      duration: 0,
    })
    // No spread: nothing of Engine's event rides along under its own name.
    expect(Object.keys(dialogue)).not.toContain('id')
    expect(Object.keys(dialogue)).not.toContain('kind')
    expect(Object.keys(dialogue)).not.toContain('characterId')
  })

  it("labels a scene by its heading, and a section by its title, as captured", () => {
    const t = buildTimeline(item.segments)
    expect(t.segments.map((s) => s.label)).toEqual(scenes.map((s) => s.heading))
    expect(t.sections.map((s) => s.label)).toEqual(item.segments.filter((s) => s.kind === 'section').map((s) => s.title))
  })
})

describe('buildTimeline places Engine events (step 3, ruling (f))', () => {
  it("reads a later segment's events at their own absolute startMs, not after the segment's start", () => {
    const t = buildTimeline([A, B])
    expect(t.segments.map((s) => s.start)).toEqual([0, 31])
    expect(t.segments[1].events.map((e) => e.start)).toEqual([31])
    expect(t.segments[0].events.map((e) => [e.start, e.duration])).toEqual([[0, 20], [20, 11]])
    expect(t.total).toBe(56)
  })

  it("draws an eventless section at the next segment's first event", () => {
    const t = buildTimeline([A, sectionOf(1), B])
    expect(t.unreadable).toEqual([])
    expect(t.sections[0].start).toBe(31)
  })

  it('draws a trailing eventless segment at the extent', () => {
    const t = buildTimeline([A, B, sectionOf(1), { ...scenes[2], events: [], durationMs: 0 }])
    expect(t.sections[0].start).toBe(56)
    expect(t.segments[2].start).toBe(56)
  })

  it('takes the extent from the greatest event end, not a segment duration', () => {
    // D62: a scene whose durationMs runs past its last event's end (trailing silence).
    const t = buildTimeline([{ ...A, durationMs: 90000 }])
    expect(t.total).toBe(31)
  })

  it('keeps a scene duration Engine sent, and 0 and null apart', () => {
    const zero = placed(scenes[0], [[0, 0]])
    const unmeasured = { ...placed(scenes[1], [[0, 0]]), durationMs: null }
    const t = buildTimeline([zero, unmeasured])
    expect(t.segments.map((s) => s.duration)).toEqual([0, null])
  })

  it("bounds a section's band at the next same-or-shallower section, or at the extent (a guard)", () => {
    const t = buildTimeline([sectionOf(1, 'ACT I'), sectionOf(2, 'SEQ A'), A, sectionOf(2, 'SEQ B'), B, sectionOf(1, 'ACT II'), placed(scenes[2], [[56000, 4000]])])
    const span = (title) => t.sections.find((s) => s.label === title).span
    expect(t.sections.map((s) => [s.label, s.start])).toEqual([['ACT I', 0], ['SEQ A', 0], ['SEQ B', 31], ['ACT II', 56]])
    expect(span('ACT I')).toBe(56)
    expect(span('SEQ A')).toBe(31)
    expect(span('SEQ B')).toBe(25)
    expect(span('ACT II')).toBe(4)
  })

  it('compares levels as numbers: a level "2" section is not bounded by a level "10" one (m9)', () => {
    const t = buildTimeline([sectionOf('2', 'TWO'), A, sectionOf('10', 'TEN'), B])
    expect(t.sections.map((s) => s.level)).toEqual([2, 10])
    expect(t.sections.find((s) => s.label === 'TWO').span).toBe(56)
  })

  it('reads a null or non-numeric level as 1', () => {
    const t = buildTimeline([sectionOf(null, 'N'), A, sectionOf('act', 'S'), B])
    expect(t.sections.map((s) => s.level)).toEqual([1, 1])
  })

  it('reports a scene whose durationMs key is ABSENT on the loud channel, and does not draw it', () => {
    const { durationMs, ...bare } = A
    const t = buildTimeline([bare, B])
    expect(t.unreadable).toEqual([{ index: 0, key: 'durationMs', kind: 'scene', label: scenes[0].heading, sceneId: scenes[0].sceneId, sectionId: undefined }])
    expect(t.segments.map((s) => s.sceneId)).toEqual([scenes[1].sceneId])
  })

  it('survives empty input', () => {
    expect(buildTimeline([])).toEqual({ total: 0, segments: [], sections: [], unreadable: [] })
    expect(buildTimeline()).toEqual({ total: 0, segments: [], sections: [], unreadable: [] })
    expect(buildTimeline(null)).toEqual({ total: 0, segments: [], sections: [], unreadable: [] })
  })

  it('reports a null row on the loud channel, and draws a scene with no events list as eventless', () => {
    const { events, ...eventless } = B
    const t = buildTimeline([null, eventless])
    expect(t.unreadable).toEqual([{ index: 0, key: 'durationMs', kind: undefined, label: 'A scene no longer in this story', sceneId: undefined, sectionId: undefined }])
    expect(t.segments.map((s) => [s.sceneId, s.events])).toEqual([[scenes[1].sceneId, []]])
  })
})

describe('the input mapping (step 3)', () => {
  const [dialogue] = scenes.flatMap((s) => s.events).filter((e) => e.kind === 'dialogue')
  const scene = { ...placed(scenes[0], [[0, 1000]]), events: [{ ...dialogue, startMs: 0, durationMs: 1000 }] }

  it('names a speaker through the characters prop, and null when the id is missing or named ""', () => {
    const name = (characters) => buildTimeline([scene], { characters }).segments[0].events[0].characterName
    expect(name(item.characters)).toBe(item.characters[dialogue.characterId])
    expect(name({})).toBeNull()
    expect(name({ [dialogue.characterId]: '' })).toBeNull()
    expect(name(undefined)).toBeNull()
  })

  it('looks the words up by event id, null when absent or ""', () => {
    const beat = (words) => buildTimeline([scene], { sceneEvents: words }).segments[0].events[0]
    const found = sceneEvents.find((e) => e.id === dialogue.id)
    expect(beat(sceneEvents).text).toBe(found.text)
    expect(beat([]).text).toBeNull()
    expect(beat([{ ...found, text: '', parenthetical: '' }])).toMatchObject({ text: null, parenthetical: null })
  })

  it('reads timing only as "estimated"', () => {
    const timing = (t) => buildTimeline([{ ...scene, events: [{ ...scene.events[0], timing: t }] }]).segments[0].events[0].timing
    expect(timing('estimated')).toBe('estimated')
    expect(timing('set')).toBeNull()
    expect(timing(undefined)).toBeNull()
  })

  it('labels a scene with heading "" by its index, "Scene {index + 1}" (P9a)', () => {
    expect(buildTimeline([{ ...scene, heading: '', index: 4 }]).segments[0].label).toBe('Scene 5')
  })

  it('labels a scene with heading and index null "A scene no longer in this story" (P9b)', () => {
    expect(buildTimeline([{ ...scene, heading: null, index: null }]).segments[0].label).toBe('A scene no longer in this story')
  })

  it('gives a section with title "" or null no label (P17)', () => {
    const t = buildTimeline([sectionOf(1, ''), sectionOf(1, null), scene])
    expect(t.sections.map((s) => s.label)).toEqual([null, null])
  })
})

describe('lanes', () => {
  it('gives buildLanes no synopsis lane, and a scenes lane of scenes only', () => {
    const synopsis = { id: 'syn_d62', kind: 'synopsis', startMs: 0, durationMs: 0, timing: 'estimated' }
    const rows = buildLanes(buildTimeline([sectionOf(1, 'ACT I', [synopsis]), A, B]))
    const names = rows.map((r) => r.lane)
    expect(names).toContain('action')
    expect(names).not.toContain('synopsis')
    expect(rows.find((r) => r.lane === 'scenes').items).toHaveLength(2)
  })

  it('still gives an unknown element kind its own lane', () => {
    const t = buildTimeline([{ ...A, events: [{ ...A.events[0], kind: 'sound' }] }])
    expect(buildLanes(t).map((r) => r.lane)).toContain('sound')
  })
})

describe('segmentAt / elementAt', () => {
  const t = buildTimeline([A, B])

  it('finds the segment and element under a time', () => {
    expect(segmentAt(t, 10).sceneId).toBe(scenes[0].sceneId)
    expect(elementAt(t, 10).elementId).toBe(A.events[0].id)
    expect(elementAt(t, 25).elementId).toBe(A.events[1].id)
    expect(elementAt(t, 40).elementId).toBe(B.events[0].id)
  })

  it('treats a boundary as belonging to what STARTS there', () => {
    expect(segmentAt(t, 31).sceneId).toBe(scenes[1].sceneId)
    expect(elementAt(t, 20).elementId).toBe(A.events[1].id)
  })

  it('returns null outside the composition', () => {
    expect(segmentAt(t, -1)).toBeNull()
    expect(segmentAt(t, 56)).toBeNull()
    expect(elementAt(t, 999)).toBeNull()
  })

  it('never finds a beat lasting 0: it has no extent (P14)', () => {
    const zero = buildTimeline([placed(scenes[0], [[0, 1000], [1000, 0], [1000, 1000]])])
    expect(elementAt(zero, 1).elementId).toBe(scenes[0].events[2].id)
  })
})

describe('formatTimecode', () => {
  it('uses m:ss for short material', () => {
    expect(formatTimecode(0)).toBe('0:00')
    expect(formatTimecode(596)).toBe('9:56')
  })

  it('grows an hours field only when there are hours', () => {
    expect(formatTimecode(10374)).toBe('2:52:54')
    expect(formatTimecode(3600)).toBe('1:00:00')
    expect(formatTimecode(3599)).toBe('59:59')
  })

  it('floors fractional seconds and clamps below zero', () => {
    expect(formatTimecode(65.9)).toBe('1:05')
    expect(formatTimecode(-5)).toBe('0:00')
    expect(formatTimecode(undefined)).toBe('0:00')
    expect(formatTimecode(null)).toBe('0:00')
  })
})
