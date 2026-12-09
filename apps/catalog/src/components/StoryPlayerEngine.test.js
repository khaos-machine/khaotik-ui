import { describe, it, expect, vi } from 'vitest'
import { createRawSnippet } from 'svelte'
import { render, cleanup, screen, within, fireEvent } from '@testing-library/svelte'
import StoryPlayer from '@khaos-machine/khaotik-ui/components/svelte/StoryPlayer.svelte'
import Player from '@khaos-machine/khaotik-ui/components/svelte/Player.svelte'
import { buildTimeline } from '@khaos-machine/khaotik-ui/components/svelte/lib/timeline.js'
import { compositionItems, compositions, missingPaths, recorder, sceneItems } from '../engine-capture.js'
import { ENGINE_OPTIONAL } from '../engine-optional.js'
import { timedComposition, timedCompositionDurationMs } from '../fixtures.js'

// Khaos Engine's composition read, `GET /v0/stories/{id}/compositions/{id}`, captured as
// src/data/engine-v0/composition-items.json (Engine 0.11.2), with its list row
// (compositions.json) and the Scene items' events (scene-items.json) that carry each beat's
// words. The capture is UNTIMED: its story predates engine.capture.v4, so every event lasts 0.
// The timed state comes from `timedComposition` (fixtures.js), a D62 row declared there: the
// captured segments with their event times replaced.

const item = compositionItems[0]
const row = compositions.compositions.find((c) => c.id === item?.id)
const sceneEvents = sceneItems.flatMap((s) => s.events)
const NOTHING = 'This composition has nothing to play yet.'
/** Whole seconds as m:ss, for the expected strings. */
const at = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/** A D62 segment built from a captured one, declared: its events' times replaced. */
const placed = (segment, times) => ({
  ...segment,
  events: segment.events.map((e, i) => ({ ...e, startMs: times[i][0], durationMs: times[i][1] })),
  ...(segment.kind === 'scene' ? { durationMs: times.reduce((sum, [, d]) => sum + d, 0) } : {}),
})
const capturedScene = (n) => item.segments.filter((s) => s.kind === 'scene')[n]
const capturedSection = item.segments.find((s) => s.kind === 'section')
const firstDialogue = () => {
  for (const s of item.segments) for (const e of s.events) if (e.kind === 'dialogue') return { scene: s, event: e }
  return null
}

describe('the capture holds what these tests read', () => {
  it('has one composition, with scenes, a section, dialogue, action and transition, and its list row', () => {
    expect(item).toBeTruthy()
    expect(row).toBeTruthy()
    const kinds = new Set(item.segments.flatMap((s) => s.events.map((e) => e.kind)))
    expect([...kinds].sort()).toEqual(['action', 'dialogue', 'transition'])
    expect(capturedSection).toBeTruthy()
    expect(firstDialogue()).toBeTruthy()
    expect(timedComposition.segments.filter((s) => s.kind === 'scene')).toHaveLength(3)
  })
})

describe("playback reads what Engine sends (step 2)", () => {
  it('reads only keys the captured composition, its characters and the Scene items hold', () => {
    const forItem = recorder()
    const forEvents = recorder()
    let runs = 0
    for (const source of [item, timedComposition]) {
      const wrapped = forItem.wrap(source)
      const words = forEvents.wrap(sceneEvents)
      const opts = { characters: wrapped.characters, sceneEvents: words }
      const timeline = buildTimeline(wrapped.segments, opts)
      render(StoryPlayer, { props: { segments: wrapped.segments, characters: wrapped.characters, sceneEvents: words, durationMs: row.durationMs, currentTime: 1 } })
      cleanup()
      const playing = timeline.segments[0] ?? null
      render(Player, { props: { state: { kind: 'loaded' }, segments: wrapped.segments, timeline, characters: wrapped.characters, sceneEvents: words,
        playingScene: playing, inspected: playing, currentSceneIndex: 0, selectedSceneIndex: 0, focus: playing?.events[0] ?? null } })
      cleanup()
      runs += 1
    }
    expect(runs).toBe(2)
    expect(forItem.paths.size).toBeGreaterThan(0)
    expect(missingPaths(compositionItems, forItem.paths, 'composition', ENGINE_OPTIONAL)).toEqual([])
    expect(forEvents.paths.size).toBeGreaterThan(0)
    expect(missingPaths([sceneEvents], forEvents.paths, 'sceneEvents', ENGINE_OPTIONAL)).toEqual([])
  })

  it('StoryPlayer, on the timed composition, names each beat with its kind and speaker, and no "undefined"', () => {
    const { container } = render(StoryPlayer, { props: { segments: timedComposition.segments, characters: item.characters, sceneEvents } })
    const bars = [...container.querySelectorAll('.player__event')]
    const events = timedComposition.segments.flatMap((s) => s.events)
    expect(bars).toHaveLength(events.length)
    expect(container.textContent).not.toMatch(/undefined|NaN/)
    for (const event of events.filter((e) => e.kind === 'dialogue')) {
      const name = item.characters[event.characterId]
      expect(name).toBeTruthy()
      expect(bars.some((b) => b.textContent.includes('dialogue') && b.textContent.includes(name))).toBe(true)
    }
  })

  it('Player, on the captured composition, lists each beat of a scene with its kind and speaker', () => {
    const { scene } = firstDialogue()
    const timeline = buildTimeline(item.segments, { characters: item.characters, sceneEvents })
    const shown = timeline.segments.find((s) => s.sceneId === scene.sceneId)
    render(Player, { props: { state: { kind: 'loaded' }, segments: item.segments, timeline, characters: item.characters, sceneEvents, inspected: shown, selectedSceneIndex: 0 } })
    const inspector = screen.getByRole('complementary', { name: 'Scene inspector' })
    expect(inspector.textContent).not.toMatch(/undefined|NaN/)
    const beats = within(inspector).getAllByRole('button').filter((b) => b.classList.contains('ui-player__beat'))
    expect(beats).toHaveLength(scene.events.length)
    scene.events.forEach((event, i) => {
      expect(beats[i].querySelector('.ui-player__beat-kind').textContent).toBe(event.kind)
      if (event.kind === 'dialogue') expect(beats[i].textContent).toContain(item.characters[event.characterId])
    })
  })

  it('draws no audio lane and no speaker icon: Engine serves no recordings (a guard)', () => {
    const { container } = render(StoryPlayer, { props: { segments: timedComposition.segments, characters: item.characters, sceneEvents,
      selectedElementId: timedComposition.segments[0].events[0].id } })
    expect(container.querySelector('.player__lane')).not.toBeNull()
    expect(container.querySelector('.player__lane[data-lane="audio"]')).toBeNull()
    expect(container.querySelector('.player__panel')).not.toBeNull()
    expect(container.querySelector('.player__panel .ph-speaker-high')).toBeNull()
  })
})

describe('the panel (step 4)', () => {
  const { scene, event } = firstDialogue()
  const timedScene = placed({ ...scene, events: [event] }, [[0, 2000]])
  const panel = (c) => c.querySelector('.player__panel')

  it('P1: a dialogue beat names its speaker from characters', () => {
    const { container } = render(StoryPlayer, { props: { segments: [timedScene], characters: item.characters, selectedElementId: event.id } })
    expect(panel(container).querySelector('strong')?.textContent).toBe(item.characters[event.characterId])
  })

  it.each([['missing from the map', {}], ['mapped to ""', { [event.characterId]: '' }]])(
    'P1: a speaker %s shows no speaker element, never the id or "Unknown"', (_, characters) => {
      const { container } = render(StoryPlayer, { props: { segments: [timedScene], characters, selectedElementId: event.id } })
      expect(panel(container).querySelector('.player__kind')).not.toBeNull()
      expect(panel(container).querySelector('strong')).toBeNull()
      expect(panel(container).textContent).not.toContain(event.characterId)
      expect(panel(container).textContent).not.toContain('Unknown')
    })

  it.each([['no sceneEvents', undefined], ['text ""', [{ ...sceneEvents.find((e) => e.id === event.id), text: '', parenthetical: '' }]]])(
    'P2: with %s there is no text paragraph and no parenthetical', (_, words) => {
      const { container } = render(StoryPlayer, { props: { segments: [timedScene], characters: item.characters, sceneEvents: words, selectedElementId: event.id } })
      expect(panel(container).querySelector('.player__kind')).not.toBeNull()
      expect(panel(container).querySelector('.player__panel-text')).toBeNull()
      expect(panel(container).querySelector('em')).toBeNull()
    })

  it('P7: a partial sceneEvents shows text only for the scene it covers', () => {
    const [a, b] = [capturedScene(0), capturedScene(1)]
    let at = 0
    const timed = [a, b].map((s) => placed(s, s.events.map(() => [(at += 1000) - 1000, 1000])))
    const partial = sceneItems.find((s) => s.id === a.sceneId).events
    for (const [segment, shows] of [[timed[0], true], [timed[1], false]]) {
      for (const beat of segment.events) {
        const words = sceneEvents.find((e) => e.id === beat.id)
        const { container, unmount } = render(StoryPlayer, { props: { segments: timed, characters: item.characters, sceneEvents: partial, selectedElementId: beat.id } })
        const text = panel(container).querySelector('.player__panel-text')
        if (shows && words.text) expect(text?.textContent).toBe(words.text)
        else expect(text).toBeNull()
        if (shows && words.parenthetical) expect(panel(container).querySelector('em')?.textContent).toBe(`(${words.parenthetical})`)
        else expect(panel(container).querySelector('em')).toBeNull()
        unmount()
      }
    }
    // The positive control: the covered scene has words to show.
    expect(partial.some((e) => e.text)).toBe(true)
  })

  it('P8: an estimated beat shows "· estimated" in the panel and its bar title; a set one neither', () => {
    const estimated = placed({ ...scene, events: [{ ...event, timing: 'estimated' }] }, [[12000, 3000]])
    const { container, unmount } = render(StoryPlayer, { props: { segments: [estimated], selectedElementId: event.id } })
    expect(panel(container).querySelector('.player__panel-time').textContent.replace(/\s+/g, ' ').trim()).toBe('0:12 – 0:15 · estimated')
    expect(container.querySelector('.player__event').title).toMatch(/ · estimated$/)
    unmount()
    const set = placed({ ...scene, events: [{ ...event, timing: 'set' }] }, [[12000, 3000]])
    const again = render(StoryPlayer, { props: { segments: [set], selectedElementId: event.id } })
    expect(again.container.textContent).not.toContain('estimated')
  })

  it('timing: a beat with no timing key shows no "· estimated" (a guard)', () => {
    const { timing, ...bare } = event
    expect(timing).toBe('estimated')
    const { container } = render(StoryPlayer, { props: { segments: [placed({ ...scene, events: [bare] }, [[0, 2000]])], selectedElementId: event.id } })
    expect(panel(container).querySelector('.player__panel-time')).not.toBeNull()
    expect(container.textContent).not.toContain('estimated')
  })

  it('P9a: a scene with heading "" and index 4 is labelled and titled "Scene 5"', () => {
    const blank = placed({ ...capturedScene(0), heading: '', index: 4 }, capturedScene(0).events.map((_, i) => [i * 1000, 1000]))
    const { container } = render(StoryPlayer, { props: { segments: [blank] } })
    const block = container.querySelector('.player__segment')
    expect(block.querySelector('.player__segment-label').textContent).toBe('Scene 5')
    expect(block.title).toBe('Scene 5')
  })

  it('P9b: a scene with heading and index null reads "A scene no longer in this story", drawn at its events', () => {
    const lead = placed(capturedScene(0), capturedScene(0).events.map((_, i) => [i * 1000, 1000]))
    const n = lead.events.length
    const gone = placed({ ...capturedScene(1), heading: null, index: null }, capturedScene(1).events.map((_, i) => [(n + i) * 1000, 1000]))
    const { container } = render(StoryPlayer, { props: { segments: [lead, gone], scale: 10 } })
    const block = container.querySelectorAll('.player__segment')[1]
    expect(block.querySelector('.player__segment-label').textContent).toBe('A scene no longer in this story')
    expect(block.title).toBe('A scene no longer in this story')
    expect(Number.parseFloat(block.style.left)).toBe(n * 10)
    expect(container.textContent).not.toMatch(/Scene 1\b|Scene NaN/)
  })

  it('P3, P13: a chosen section shows its label and times, no synopsis and no "no synopsis" line', () => {
    const lead = placed(capturedScene(0), capturedScene(0).events.map((_, i) => [i * 1000, 1000]))
    const n = lead.events.length
    // D62: a synopsis event on the section, as Engine attaches one (0 ms, a seeded estimate).
    const synopsis = { id: 'synopsis_d62', kind: 'synopsis', startMs: n * 1000, durationMs: 0, timing: 'estimated' }
    const section = { ...capturedSection, events: [synopsis] }
    const tail = placed(capturedScene(1), capturedScene(1).events.map((_, i) => [(n + i) * 1000, 1000]))
    const words = [{ id: 'synopsis_d62', kind: 'synopsis', text: 'A synopsis the section carries.' }]
    const { container } = render(StoryPlayer, { props: { segments: [lead, section, tail], sceneEvents: words, selectedSectionId: capturedSection.sectionId } })
    expect(panel(container).textContent).toContain(capturedSection.title)
    expect(panel(container).querySelector('.player__panel-time')).not.toBeNull()
    expect(panel(container).textContent).not.toContain('A synopsis the section carries.')
    expect(panel(container).textContent).not.toContain('There is no synopsis for this section.')
    expect(panel(container).querySelector('.player__panel-text')).toBeNull()
  })

  it('P17: an untitled section has no visible text, and is named "Section at {start}"', () => {
    const lead = placed(capturedScene(0), capturedScene(0).events.map((_, i) => [i * 10000, 10000]))
    const n = lead.events.length
    const tail = placed(capturedScene(1), capturedScene(1).events.map((_, i) => [(n + i) * 10000, 10000]))
    for (const title of ['', null]) {
      const { container, unmount } = render(StoryPlayer, { props: { segments: [lead, { ...capturedSection, title }, tail] } })
      const button = container.querySelector('.player__band-item')
      expect(button.textContent.trim()).toBe('')
      const name = `Section at ${at(n * 10)}`
      expect(button.getAttribute('aria-label')).toBe(name)
      expect(button.title).toBe(name)
      unmount()
    }
  })

  it('P17: a selected untitled section shows its times and no empty label', () => {
    const lead = placed(capturedScene(0), capturedScene(0).events.map((_, i) => [i * 1000, 1000]))
    const { container } = render(StoryPlayer, { props: { segments: [{ ...capturedSection, title: null }, lead], durationMs: 5000, selectedSectionId: capturedSection.sectionId } })
    const shown = container.querySelector('.player__panel')
    expect(shown.querySelector('[data-kind="section"]')).toBeNull()
    expect(shown.querySelector('.player__panel-time').textContent.replace(/\s+/g, ' ').trim()).toBe('0:00 – 0:05')
  })

  it('P17: no section button has an empty accessible name (a DOM test)', () => {
    const lead = placed(capturedScene(0), capturedScene(0).events.map((_, i) => [i * 1000, 1000]))
    const n = lead.events.length
    const tail = placed(capturedScene(1), capturedScene(1).events.map((_, i) => [(n + i) * 1000, 1000]))
    const { container } = render(StoryPlayer, { props: { segments: [{ ...capturedSection, title: null }, lead, capturedSection, tail, { ...capturedSection, sectionId: 'x', title: '' }] } })
    const buttons = [...container.querySelectorAll('.player__band-item')]
    expect(buttons).toHaveLength(3)
    for (const b of buttons) expect((b.getAttribute('aria-label') ?? b.textContent).trim()).not.toBe('')
  })

  it('P14: a timed beat lasting 0 is drawn 4px wide and named "Shorter than the timeline can express."', () => {
    const zero = placed({ ...scene, events: [event, capturedScene(0).events[0]] }, [[0, 2000], [2000, 0]])
    const { container } = render(StoryPlayer, { props: { segments: [zero], scale: 10 } })
    const tick = [...container.querySelectorAll('.player__event')].find((b) => b.style.width !== '20px')
    expect(tick.style.width).toBe('4px')
    expect(tick.textContent).toContain('Shorter than the timeline can express.')
  })

  it('P15: a selected beat lasting 0 shows its start alone', () => {
    const zero = placed({ ...scene, events: [event] }, [[12000, 0]])
    // The lead is another captured scene, so the chosen id is the zero-length beat's alone.
    const withLead = [placed(capturedScene(1), capturedScene(1).events.map((_, i) => [i * 1000, 1000])), zero]
    const { container } = render(StoryPlayer, { props: { segments: withLead, selectedElementId: event.id } })
    expect(panel(container).querySelector('.player__panel-time').textContent.replace(/\s+/g, ' ').trim()).toBe('0:12 · estimated')
  })

  it('P15: a selected set beat lasting 0 shows its start alone, with no "· estimated"', () => {
    const zero = placed({ ...scene, events: [{ ...event, timing: 'set' }] }, [[12000, 0]])
    const withLead = [placed(capturedScene(1), capturedScene(1).events.map((_, i) => [i * 1000, 1000])), zero]
    const { container } = render(StoryPlayer, { props: { segments: withLead, selectedElementId: event.id } })
    expect(panel(container).querySelector('.player__panel-time').textContent.replace(/\s+/g, ' ').trim()).toBe('0:12')
  })

  it('P16: clicking a beat lasting 0 selects it (a guard)', async () => {
    const onSelect = vi.fn()
    const zero = placed({ ...scene, events: [event, capturedScene(0).events[0]] }, [[0, 2000], [2000, 0]])
    const { container } = render(StoryPlayer, { props: { segments: [zero], onSelect } })
    const tick = [...container.querySelectorAll('.player__event')].find((b) => b.style.width === '4px')
    await fireEvent.click(tick)
    expect(onSelect).toHaveBeenCalledWith(capturedScene(0).events[0].id)
  })

  it('P6: with no beat under the playhead, "Nothing under the playhead. Pick a beat to read it." stays (a guard)', () => {
    const gap = placed(capturedScene(0), capturedScene(0).events.map((_, i) => [10000 + i * 1000, 1000]))
    render(StoryPlayer, { props: { segments: [{ ...capturedSection, events: [{ id: 's', kind: 'synopsis', startMs: 0, durationMs: 0, timing: 'estimated' }] }, gap], currentTime: 5 } })
    expect(screen.getByText('Nothing under the playhead. Pick a beat to read it.')).toBeInTheDocument()
  })

  it('the unreadable line names the missing key, with no counts', () => {
    const { durationMs, ...noDuration } = capturedScene(0)
    expect(durationMs).toBe(0)
    const { container } = render(StoryPlayer, { props: { segments: [noDuration, timedComposition.segments[0]] } })
    const line = container.querySelector('.player__unreadable')
    expect(line.textContent).toContain('durationMs')
    expect(line.textContent).not.toMatch(/\d/)
  })
})

describe('Player (step 4a)', () => {
  const timeline = buildTimeline(timedComposition.segments, { characters: item.characters, sceneEvents })
  const opening = timeline.segments[0]
  const base = { state: { kind: 'loaded' }, segments: timedComposition.segments, timeline, characters: item.characters, sceneEvents,
    playingScene: opening, inspected: opening, currentSceneIndex: 0, selectedSceneIndex: 0, currentTime: 2 }

  it('forwards characters and sceneEvents: the inner timeline names a dialogue beat\'s speaker', () => {
    const { scene, event } = firstDialogue()
    expect(timedComposition.segments.some((s) => s.sceneId === scene.sceneId)).toBe(true)
    const { container } = render(Player, { props: base })
    const dock = container.querySelector('.ui-player__dock')
    expect([...dock.querySelectorAll('.player__event')].some((b) => b.textContent.includes(item.characters[event.characterId]))).toBe(true)
  })

  it('prints durationMs after " / ", and no " / " without it', () => {
    const strip = (c) => c.querySelector('.ui-player__strip-item--time').textContent.replace(/\s+/g, ' ').trim()
    const { container, unmount } = render(Player, { props: { ...base, durationMs: timedCompositionDurationMs } })
    expect(strip(container)).toBe(`0:02 / ${at(timedCompositionDurationMs / 1000)}`)
    unmount()
    const bare = render(Player, { props: base })
    expect(strip(bare.container)).toBe('0:02')
  })

  it('the Scenes pane shows no segment count', () => {
    render(Player, { props: base })
    const nav = screen.getByRole('navigation', { name: 'Scenes' })
    expect(nav.querySelector('.ui-player__pane-count')).toBeNull()
    expect(within(nav).getByRole('heading', { name: 'Scenes' })).toBeInTheDocument()
  })

  it('"N beats" and "Beats · N" still render (a guard)', () => {
    render(Player, { props: base })
    const nav = screen.getByRole('navigation', { name: 'Scenes' })
    expect(nav.textContent).toContain(`${opening.events.length} beats`)
    expect(screen.getByText(`Beats · ${opening.events.length}`)).toBeInTheDocument()
  })
})

describe('nothing to play (step 5, P4)', () => {
  it('the captured, untimed composition shows the line, never "no composition yet"', () => {
    const { container } = render(StoryPlayer, { props: { segments: item.segments, characters: item.characters, sceneEvents } })
    expect(screen.getByText(NOTHING)).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/no composition yet|isn't timed yet/)
    expect(container.querySelector('.player__unreadable')).toBeNull()
  })

  it.each([
    ['no segments', []],
    ['no events', item.segments.map((s) => ({ ...s, events: [] }))],
    ['only synopses at 0', [{ ...capturedSection, events: [{ id: 'syn', kind: 'synopsis', startMs: 0, durationMs: 0, timing: 'estimated' }] }]],
    ['only unmeasured events', [{ ...capturedScene(0), events: capturedScene(0).events.map(({ durationMs, ...e }) => e) }]],
  ])('a D62 composition with %s shows the same line', (_, segments) => {
    const { container } = render(StoryPlayer, { props: { segments } })
    expect(screen.getByText(NOTHING)).toBeInTheDocument()
    expect(container.textContent).not.toMatch(/no composition yet|isn't timed yet/)
  })

  it('a host that passes no composition gets nothing drawn', () => {
    const { container } = render(StoryPlayer, { props: {} })
    expect(container.textContent.trim()).toBe('')
  })

  // #110, D-11: with nothing to play, the playback controls are not drawn; the row stays, because
  // it also holds the host's pane toggles and tools. The panes and tools are a host's, illustrative.
  describe('the transport row with nothing to play (#110, D-11)', () => {
    const panes = [
      { id: 'scenes', label: 'Scenes', icon: 'list-numbers', shown: true, at: /** @type {const} */ ('start') },
      { id: 'inspector', label: 'Inspector', icon: 'sidebar-simple', shown: false },
    ]
    const tools = createRawSnippet(() => ({ render: () => '<button type="button">Split selected shot</button>' }))
    const handlers = {
      onTogglePlay: () => {}, onSeek: () => {}, onStop: () => {}, onScaleChange: () => {},
      onPreviousScene: () => {}, onNextScene: () => {}, onPreviousBeat: () => {}, onNextBeat: () => {},
    }
    const PLAYBACK = ['Go to beginning', 'Previous scene', 'Previous beat', 'Play', 'Pause', 'Stop', 'Next beat', 'Next scene', 'Go to end', 'Timeline zoom, pixels per second']
    /** The playback controls drawn, by accessible name. */
    const playback = () => PLAYBACK.filter((name) => screen.queryByRole(name.startsWith('Timeline') ? 'slider' : 'button', { name }))

    it('the captured, untimed composition draws no playback control, timecode or zoom, and keeps the toggles and tools', () => {
      const { container } = render(StoryPlayer, {
        props: { segments: item.segments, characters: item.characters, sceneEvents, durationMs: row.durationMs, currentTime: 0, panes, tools, ...handlers },
      })
      expect(screen.getByText(NOTHING)).toBeInTheDocument()
      expect(playback()).toEqual([])
      expect(container.querySelector('.player__timecode')).toBeNull()
      expect(container.querySelector('.player__zoom')).toBeNull()
      expect(container.textContent).not.toContain('0:00 / 0:00')
      expect(container.textContent).not.toContain('Zoom')
      const transport = screen.getByRole('group', { name: 'Playback controls' })
      for (const p of panes) expect(within(transport).getByRole('button', { name: p.label })).toHaveAttribute('aria-pressed', String(p.shown))
      expect(within(transport).getByRole('toolbar', { name: 'Selected item tools' })).toContainElement(screen.getByRole('button', { name: 'Split selected shot' }))
    })

    it('an unreadable composition draws no playback control either, and keeps the toggles', () => {
      const { container } = render(StoryPlayer, {
        props: { segments: [{ kind: 'scene', sceneId: 'scn_1', index: 0, heading: 'EXT. STREET', duration: 32, events: [] }], panes, ...handlers },
      })
      expect(container.textContent).toMatch(/could not be read/i)
      expect(playback()).toEqual([])
      expect(container.querySelector('.player__timecode')).toBeNull()
      for (const p of panes) expect(screen.getByRole('button', { name: p.label })).toBeInTheDocument()
    })

    it('a playable composition draws every control as before', () => {
      const { container } = render(StoryPlayer, { props: { segments: timedComposition.segments, durationMs: timedCompositionDurationMs, currentTime: 0, panes, tools, ...handlers } })
      expect(screen.queryByText(NOTHING)).toBeNull()
      expect(playback()).toEqual(PLAYBACK.filter((n) => n !== 'Pause'))
      expect(container.querySelector('.player__timecode')?.textContent).toBe(`0:00 / ${at(timedCompositionDurationMs / 1000)}`)
      expect(screen.getByText('Zoom')).toBeInTheDocument()
      for (const p of panes) expect(screen.getByRole('button', { name: p.label })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Split selected shot' })).toBeInTheDocument()
    })

    // D-11 amended: the row is drawn only when it has something in it; the scene label only names
    // what is playing, so it goes when nothing can play.
    it('draws no Playback controls group with nothing to play, no panes and no tools', () => {
      const { container } = render(StoryPlayer, { props: { segments: item.segments, characters: item.characters, sceneEvents, ...handlers } })
      expect(screen.getByText(NOTHING)).toBeInTheDocument()
      expect(screen.queryByRole('group', { name: 'Playback controls' })).toBeNull()
      expect(container.querySelector('.player__transport')).toBeNull()
      expect(container.querySelector('.player__context')).toBeNull()
    })

    it('holds only the pane toggle with nothing to play and one pane', () => {
      const { container } = render(StoryPlayer, { props: { segments: item.segments, panes: [panes[1]], ...handlers } })
      const transport = screen.getByRole('group', { name: 'Playback controls' })
      expect(within(transport).getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([panes[1]?.label])
      expect(transport.textContent?.trim()).toBe('')
      expect(container.querySelector('.player__context')).toBeNull()
    })

    it("holds only the host's tools with nothing to play and no panes", () => {
      render(StoryPlayer, { props: { segments: item.segments, tools, ...handlers } })
      const transport = screen.getByRole('group', { name: 'Playback controls' })
      expect(within(transport).getAllByRole('button').map((b) => b.textContent)).toEqual(['Split selected shot'])
    })

    it('draws the row and the scene label for a playable composition with no panes and no tools', () => {
      const { container } = render(StoryPlayer, { props: { segments: timedComposition.segments, currentTime: 0, ...handlers } })
      expect(screen.getByRole('group', { name: 'Playback controls' })).toBeInTheDocument()
      expect(container.querySelector('.player__context')).not.toBeNull()
    })
  })
})

describe('printed times (step 6, P10)', () => {
  const segments = timedComposition.segments
  const end = timedCompositionDurationMs / 1000

  it('prints the durationMs prop as the total', () => {
    render(StoryPlayer, { props: { segments, currentTime: 4, durationMs: 90 * 60 * 1000 } })
    expect(screen.getByText('0:04 / 1:30:00')).toBeInTheDocument()
  })

  it('without durationMs: no " / " in the transport, and no right-hand total on the mini timeline', () => {
    const { container } = render(StoryPlayer, { props: { segments, currentTime: 4 } })
    expect(container.querySelector('.player__timecode').textContent.trim()).toBe('0:04')
    const times = [...container.querySelectorAll('.player__mini-times > span')].map((s) => s.textContent)
    expect(times).toEqual(['0:04'])
    // The ruler keeps its extent: placement, never printed.
    expect(container.querySelector('.player__mini-track').getAttribute('aria-valuemax')).toBe(String(end))
  })

  it("a section's printed end is the next bounding section's start, the durationMs prop, or hidden", () => {
    const [a, b, section, c] = segments
    const second = { ...section, sectionId: 'second' }
    const time = (c2) => c2.querySelector('.player__panel .player__panel-time').textContent.replace(/\s+/g, ' ').trim()
    const bounded = render(StoryPlayer, { props: { segments: [section, a, b, second, c], selectedSectionId: section.sectionId } })
    const secondStart = (a.events.length + b.events.length) * 2
    expect(time(bounded.container)).toBe(`0:00 – ${at(secondStart)}`)
    bounded.unmount()
    const last = render(StoryPlayer, { props: { segments, selectedSectionId: section.sectionId, durationMs: 600000 } })
    expect(time(last.container)).toMatch(/ – 10:00$/)
    last.unmount()
    const hidden = render(StoryPlayer, { props: { segments, selectedSectionId: section.sectionId } })
    expect(time(hidden.container)).not.toContain('–')
  })
})
