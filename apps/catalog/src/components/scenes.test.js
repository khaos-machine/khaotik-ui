import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/svelte'
import { createRawSnippet } from 'svelte'
import SceneAnalysis from '@khaos-machine/khaotik-ui/components/svelte/SceneAnalysis.svelte'
import SceneDetail from '@khaos-machine/khaotik-ui/components/svelte/SceneDetail.svelte'
import SceneSide from '@khaos-machine/khaotik-ui/components/svelte/SceneSide.svelte'
import SceneTable from '@khaos-machine/khaotik-ui/components/svelte/SceneTable.svelte'
import destination from '../data/scenes-destination.json'
import { analysis as engineAnalysis, sceneItems, scenes as engineScenes } from '../engine-capture.js'

// Khaos App's Scenes panes, moved into the kit (catalog app-coverage plan, T3). Each is checked
// for what it reports and for its empty state; the host's models stay in the app. The
// SceneAnalysis cases are fed the analysis Khaos Engine serves rather than its view.

// Engine's first captured scene analysis (`GET /v0/stories/{id}/analysis`, `scenes[0]`), as sent.
const engineScene = engineAnalysis.scenes[0]
// Engine's scene Rows (`GET /v0/stories/{id}/scenes`), as sent.
const engineRows = engineScenes.scenes
const artifact = engineScene.analysis
// The first captured scene with a suggestion the guards rejected, as sent.
const rejectedScene = /** @type {typeof engineScene} */ (
  engineAnalysis.scenes.find((s) => s.analysis._pending_suggestions.some((p) => p.outcome === 'rejected'))
)
const rejection = rejectedScene.analysis._pending_suggestions.find((p) => p.outcome === 'rejected')

describe('SceneAnalysis', () => {
  it('renders a served suggestion with its reason and no control to decide it', () => {
    render(SceneAnalysis, { props: { analysis: rejectedScene.analysis, standing: rejectedScene.state } })
    const section = /** @type {HTMLElement} */ (document.querySelector('[data-ui-id^="story.analysis.suggestions"]'))
    expect(within(section).getAllByText(/** @type {string} */ (rejection?.reason)).length).toBeGreaterThan(0)
    expect(within(section).getAllByText('rejected').length).toBeGreaterThan(0)
    expect(within(section).queryAllByRole('button').filter((b) => !b.getAttribute('aria-expanded'))).toEqual([])
  })

  it('keeps a stale analysis visible, marked stale with what changed', () => {
    render(SceneAnalysis, { props: { analysis: artifact, standing: { state: 'stale', reasons: ['stage 1 story data changed'], details: ['a Stage 1 record changed'] } } })
    expect(screen.getByText('stage 1 story data changed')).toBeTruthy()
    expect(screen.getByText('a Stage 1 record changed')).toBeTruthy()
    expect(screen.getByText('Eviction and a Call for Help')).toBeTruthy()
  })

  it("draws the captured analysis's themes and plot beats, Engine's {text} objects (#79)", () => {
    render(SceneAnalysis, { props: { analysis: engineScene.analysis, madeBy: engineScene.madeBy } })
    // The Themes row is a group named Themes, and so is the token list inside it.
    const themes = within(screen.getAllByRole('group', { name: 'Themes' }).at(-1) ?? document.body)
    for (const t of engineScene.analysis.narrative.themes) expect(themes.getByText(t.text)).toBeTruthy()
    const beats = /** @type {HTMLElement} */ (document.querySelector('[data-ui-id^="story.analysis.beats"]'))
    expect(within(beats).getAllByRole('listitem').map((li) => li.textContent)).toEqual(engineScene.analysis.narrative.plot_beats.map((b) => b.text))
  })

  it("says who made it from Engine's madeBy: the model and provider, and no row Engine does not serve", () => {
    render(SceneAnalysis, { props: { analysis: engineScene.analysis, madeBy: engineScene.madeBy } })
    const made = within(/** @type {HTMLElement} */ (document.querySelector('[data-ui-id^="story.analysis.provenance"]')))
    expect(made.getByText('deepseek/deepseek-v4.1-flash · Fireworks')).toBeTruthy()
    for (const label of ['Process', 'Stage 1 data', 'Fingerprint']) expect(made.queryByText(label)).toBeNull()
    expect(made.queryByText(engineScene.madeBy.run)).toBeNull()
  })

  it('draws no Made by section without madeBy', () => {
    render(SceneAnalysis, { props: { analysis: engineScene.analysis } })
    expect(screen.getByText('Eviction and a Call for Help')).toBeTruthy()
    expect(document.querySelector('[data-ui-id^="story.analysis.provenance"]')).toBeNull()
    expect(screen.queryByText('Made by')).toBeNull()
  })

  it("shows the engine's refusal where there is no analysis", () => {
    render(SceneAnalysis, { props: { analysis: null, standing: { state: 'none', reasons: [], details: [], refusal: 'scene 2 is not analysed: …' } } })
    expect(screen.getByText('scene 2 is not analysed: …')).toBeTruthy()
  })

  it("draws every captured scene's analysis", () => {
    for (const entry of engineAnalysis.scenes) {
      const { unmount } = render(SceneAnalysis, { props: { analysis: entry.analysis, madeBy: entry.madeBy } })
      expect(screen.getByRole('heading', { name: entry.analysis.title })).toBeTruthy()
      unmount()
    }
  })
})

/** The header cells' text, in order. */
const headerCells = () => screen.getAllByRole('columnheader').map((h) => h.textContent?.trim() ?? '')

describe('SceneTable', () => {
  // D-6: Read is drawn only when the host passes `reads`, as CharacterTable draws Voice only
  // with `readiness`. #121 and D-1: no Words column, and Speakers sits before Lines.
  it('draws #, Scene, Speakers, Lines and An, and no Read column, without reads', () => {
    render(SceneTable, { props: { scenes: destination.scenes } })
    expect(screen.getByRole('grid', { name: 'Scenes' })).toBeInTheDocument()
    expect(headerCells()).toEqual(['#', 'Scene', 'Speakers', 'Lines', 'An'])
  })

  it('draws the Read column before An when the host passes reads, even an empty map', () => {
    render(SceneTable, { props: { scenes: destination.scenes, reads: {} } })
    expect(headerCells()).toEqual(['#', 'Scene', 'Speakers', 'Lines', 'Read', 'An'])
  })

  it('is a table that says so for a story with no scenes', () => {
    render(SceneTable, { props: { scenes: [] } })
    expect(screen.getByText('This story has no scenes.')).toBeInTheDocument()
  })

  // B1 (#78): Khaos Engine's scene Rows (engine-v0/scenes.json) and the `/analysis` scene rows.
  // Each row is found by its # cell, because headings repeat in the capture.
  it("shows Engine's lines under Lines, its characters under Speakers, and the heading under the title, for every captured row", () => {
    // jsdom lays nothing out; give the body room for every row, so none is windowed away.
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(engineRows.length * 40)
    try {
      render(SceneTable, { props: { scenes: engineRows, analysisScenes: engineAnalysis.scenes } })
    } finally {
      height.mockRestore()
    }
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent?.trim() ?? '')
    const at = (/** @type {string} */ label) => headers.findIndex((h) => h.startsWith(label))
    const [numberAt, sceneAt, speakersAt, linesAt] = [at('#'), at('Scene'), at('Speakers'), at('Lines')]
    expect(headers).not.toContain('Words')
    const body = screen.getAllByRole('row').map((r) => within(r).queryAllByRole('gridcell').map((c) => c.textContent?.trim() ?? '')).filter((c) => c.length)
    expect(body).toHaveLength(engineRows.length)
    for (const cells of body) {
      const row = engineRows[Number(cells[numberAt]) - 1]
      const title = engineAnalysis.scenes.find((a) => a.sceneId === row?.id)?.analysis?.title
      expect(cells[linesAt], row?.id).toBe(String(row?.lines))
      expect(cells[speakersAt], row?.id).toBe(String(row?.characters))
      expect(cells[sceneAt], row?.id).toContain(String(title))
      expect(cells[sceneAt], row?.id).toContain(String(row?.heading))
    }
  })

  // Engine sends no read count, so the host's `reads` is the only way a Read mark appears: a
  // listed count above 0 marks the row ready, a listed 0 and an unlisted row stay absent.
  it("marks a row Read only from the host's reads, and leaves the others absent", () => {
    const [read, zero, unlisted] = engineRows
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(engineRows.length * 40)
    try {
      render(SceneTable, { props: { scenes: engineRows, reads: { [String(read?.id)]: 2, [String(zero?.id)]: 0 } } })
    } finally {
      height.mockRestore()
    }
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent?.trim() ?? '')
    const readAt = headers.findIndex((h) => h.startsWith('Read'))
    const numberAt = headers.findIndex((h) => h.startsWith('#'))
    const rowOf = (/** @type {number} */ n) =>
      /** @type {HTMLElement} */ (screen.getAllByRole('row').find((r) => within(r).queryAllByRole('gridcell')[numberAt]?.textContent?.trim() === String(n)))
    const readCell = (/** @type {number} */ n) => within(rowOf(n)).getAllByRole('gridcell')[readAt]
    expect(readCell(Number(read?.index) + 1)?.querySelector('[data-state="ready"]')?.textContent?.trim()).toBe('2 reads')
    expect(readCell(Number(zero?.index) + 1)?.querySelector('[data-state]')).toBeNull()
    expect(readCell(Number(unlisted?.index) + 1)?.querySelector('[data-state]')).toBeNull()
  })

  // #77, D75: an absent count draws a blank cell, never "0"; a real 0 draws "0".
  it('draws blank Speakers and Lines cells for a scene with no counts, and 0 for a real zero', () => {
    const scenes = [
      { id: 'scn_a', index: 0, heading: 'INT. UNCOUNTED - DAY', textLines: 7 },
      { id: 'scn_b', index: 1, heading: 'INT. EMPTY - DAY', characters: 0, lines: 0, textLines: 7 },
    ]
    // jsdom lays nothing out, so the table measures a 0px body and renders no rows; give it one.
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(480)
    try {
      render(SceneTable, { props: { scenes } })
    } finally {
      height.mockRestore()
    }
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent?.trim() ?? '')
    const speakersAt = headers.findIndex((h) => h.startsWith('Speakers'))
    const linesAt = headers.findIndex((h) => h.startsWith('Lines'))
    expect(speakersAt).toBeGreaterThan(-1)
    expect(linesAt).toBeGreaterThan(-1)
    /** @param {string} slugline */
    const cellsOf = (slugline) =>
      within(/** @type {HTMLElement} */ (screen.getByText(slugline).closest('[role="row"]'))).getAllByRole('gridcell').map((c) => c.textContent?.trim())
    const uncounted = cellsOf('INT. UNCOUNTED - DAY')
    expect([uncounted[speakersAt], uncounted[linesAt]]).toEqual(['', ''])
    const zero = cellsOf('INT. EMPTY - DAY')
    expect([zero[speakersAt], zero[linesAt]]).toEqual(['0', '0'])
  })
})

// B2: Khaos Engine's scene item (`GET /v0/stories/{id}/scenes/{sceneId}`, engine-v0/scene-items.json),
// as sent. The first is the scene `engineScene` analyses.
const scene = sceneItems[0]
const action = /** @type {typeof scene.events[number]} */ (scene.events.find((e) => e.kind === 'action'))
/** @param {string} text */
const snippet = (text) => createRawSnippet(() => ({ render: () => `<p>${text}</p>` }))
/** @param {string} label */
const valueOf = (label) => screen.getByRole('group', { name: label }).querySelector('.prop__value')?.textContent?.trim()

describe('SceneDetail', () => {
  it("shows the item's heading and events as selectable lines and reports the one chosen", async () => {
    const onselectline = vi.fn()
    render(SceneDetail, { props: { scene, onselectline } })
    expect(screen.getByText(scene.heading)).toBeInTheDocument()
    await fireEvent.click(screen.getByText(action.text))
    expect(onselectline).toHaveBeenCalledWith(action.id)
  })

  it('offers a Read view only while a read is open, and opens it when the read does', () => {
    const { unmount } = render(SceneDetail, { props: { scene } })
    expect(screen.queryByRole('radio', { name: 'Read' })).toBeNull()
    unmount()
    render(SceneDetail, { props: { scene, readOpen: true, readOpening: true, read: snippet('the read timeline') } })
    expect(screen.getByRole('radio', { name: 'Read' })).toBeInTheDocument()
    expect(screen.getByText('the read timeline')).toBeInTheDocument()
  })

  it("passes the analysis's madeBy through to its Analysis view", async () => {
    render(SceneDetail, { props: { scene, analysis: engineScene.analysis, madeBy: engineScene.madeBy } })
    await fireEvent.click(screen.getByRole('radio', { name: 'Analysis' }))
    expect(screen.getByText('deepseek/deepseek-v4.1-flash · Fireworks')).toBeInTheDocument()
  })

  // H-3: Engine's evidence cites the item's event ids, so a quote is the event's words, never its id.
  it("quotes a suggestion's evidence from the item's events", async () => {
    const cited = engineScene.analysis._pending_suggestions.flatMap((p) => p.evidence_event_ids)
    expect(cited.length).toBeGreaterThan(0)
    render(SceneDetail, { props: { scene, analysis: engineScene.analysis } })
    await fireEvent.click(screen.getByRole('radio', { name: 'Analysis' }))
    const quotes = [...document.querySelectorAll('.ui-scene-analysis__evidence')].map((q) => q.textContent)
    expect(quotes.length).toBe(cited.length)
    for (const id of cited) {
      expect(quotes).not.toContain(id)
      expect(quotes).toContain(scene.events.find((e) => e.id === id)?.text)
    }
  })

  it("shows the engine's raw text when the item has no events", () => {
    render(SceneDetail, { props: { scene: { ...scene, events: [] }, sceneText: { kind: 'text', text: 'FADE IN.' } } })
    expect(screen.getByText('FADE IN.')).toBeInTheDocument()
  })

  it('is empty with no scene selected', () => {
    render(SceneDetail, { props: { scene: null } })
    expect(screen.getByText('No scene selected')).toBeInTheDocument()
  })
})

describe('SceneSide', () => {
  it("reads the item: its number, place, setting, text lines, and who speaks, as Engine names them", () => {
    render(SceneSide, { props: { scene } })
    expect(valueOf('Number')).toBe(String(scene.index + 1))
    expect(valueOf('Location')).toBe(scene.location?.name)
    expect(valueOf('Setting')).toBe(`${scene.type} · ${scene.timeOfDay}`)
    // #122, Q2: the inspector keeps the scene's text lines as their own row, "Text lines".
    expect(valueOf('Text lines')).toBe(String(scene.textLines))
    expect(screen.queryByRole('group', { name: 'Lines' })).toBeNull()
    const speakers = within(/** @type {HTMLElement} */ (document.querySelector('[data-ui-id^="story.inspector.speakers"]')))
    for (const c of scene.characters) expect(speakers.getByText(c.name)).toBeInTheDocument()
  })

  // #124, D-2: the objects leave "Also here" for their own "Objects" section, after it, counted;
  // each object is one row, its name and its mentions with their unit, in Engine's order.
  it("draws an Objects section after Also here, counting the item's objects, each with its mentions", () => {
    const item = /** @type {typeof scene} */ (
      // #108, D-10: an item naming a place besides its own, so "Also here" is drawn.
      sceneItems.find((s) => s.locations.some((l) => l.id !== s.location?.id) && s.objects.some((o) => o.mentions === 1) && s.objects.some((o) => o.mentions > 1))
    )
    render(SceneSide, { props: { scene: item } })
    const present = /** @type {HTMLElement} */ (document.querySelector('[data-ui-id="story.inspector.present"]'))
    const objects = /** @type {HTMLElement} */ (document.querySelector('[data-ui-id="story.inspector.objects"]'))
    expect(present.compareDocumentPosition(objects) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(objects).getByRole('button', { name: /Objects/ }).querySelector('.section__count')?.textContent).toBe(String(item.objects.length))
    const rows = within(objects).getAllByRole('group').map((g) => [g.querySelector('.prop__label')?.textContent, g.querySelector('.prop__value')?.textContent])
    expect(rows).toEqual(item.objects.map((o) => [o.name, o.mentions === 1 ? '1 mention' : `${o.mentions} mentions`]))
    expect(rows.map(([, v]) => v)).toEqual(expect.arrayContaining(['1 mention', expect.stringMatching(/^[2-9]\d* mentions$/)]))
    // "Also here" keeps only "Named here", and the read-only "Objects" TokenField is gone.
    expect(within(present).getAllByRole('group').filter((g) => g.classList.contains('prop')).map((g) => g.querySelector('.prop__label')?.textContent)).toEqual(['Named here'])
    expect(screen.queryAllByRole('group', { name: 'Objects' })).toEqual([])
  })

  // #124, D-2: every captured object carries `mentions`, so this item is illustrative (D62/D74):
  // a captured item with its first object's `mentions` removed. No count is shown, never "0".
  it('shows an object with no mentions with no count, never 0', () => {
    const item = /** @type {typeof scene} */ (sceneItems.find((s) => s.objects.length))
    const [first, ...rest] = item.objects
    const { mentions: _m, ...uncounted } = /** @type {typeof first} */ (first)
    render(SceneSide, { props: { scene: /** @type {typeof scene} */ (/** @type {unknown} */ ({ ...item, objects: [uncounted, ...rest] })) } })
    const objects = within(/** @type {HTMLElement} */ (document.querySelector('[data-ui-id="story.inspector.objects"]')))
    const row = objects.getAllByRole('group')[0]
    expect(row?.querySelector('.prop__label')?.textContent).toBe(first?.name)
    expect(row?.querySelector('.prop__value')?.textContent).toBe('')
  })

  // D-2: a 0 Engine sends is a count, and reads "0 mentions".
  it('shows a sent 0 as 0 mentions', () => {
    const item = /** @type {typeof scene} */ (sceneItems.find((s) => s.objects.length))
    const [first] = item.objects
    render(SceneSide, { props: { scene: { ...item, objects: [{ .../** @type {typeof first} */ (first), mentions: 0 }] } } })
    const objects = within(/** @type {HTMLElement} */ (document.querySelector('[data-ui-id="story.inspector.objects"]')))
    expect(objects.getAllByRole('group')[0]?.querySelector('.prop__value')?.textContent).toBe('0 mentions')
  })

  // #108, D-10: "Named here" leaves out the scene's own place, which the Location row shows.
  describe("Named here leaves out the scene's own place", () => {
    const own = /** @param {typeof scene} s */ (s) => s.locations.some((l) => l.id === s.location?.id)
    const ownAndOthers = /** @type {typeof scene} */ (sceneItems.find((s) => own(s) && s.locations.length > 1))
    /** The tokens of "Named here", or null when the section is not drawn. */
    const namedTokens = () => {
      const present = /** @type {HTMLElement | null} */ (document.querySelector('[data-ui-id="story.inspector.present"]'))
      if (!present) return null
      const field = /** @type {HTMLElement} */ (within(present).getAllByRole('group', { name: 'Named here' }).find((g) => g.classList.contains('tokens')))
      return [...field.querySelectorAll('.tokens__token')].map((t) => t.textContent)
    }

    // F2 (H-6): the capture's one item that names places and no objects names only its own place,
    // so neither "Also here" nor "Objects" is drawn.
    it('draws no Also here and no Objects for a captured item whose only place is its own and that names no objects', () => {
      const item = /** @type {typeof scene} */ (sceneItems.find((s) => s.locations.length && !s.objects.length))
      expect(item.locations.map((l) => l.id)).toEqual([item.location?.id])
      render(SceneSide, { props: { scene: item } })
      expect(valueOf('Location')).toBe(item.location?.name)
      expect(namedTokens()).toBeNull()
      expect(screen.queryByText('Also here')).toBeNull()
      expect(screen.queryByText('Named here')).toBeNull()
      expect(document.querySelector('[data-ui-id="story.inspector.objects"]')).toBeNull()
    })

    it('shows only the other places for a captured item naming its own place and others', () => {
      render(SceneSide, { props: { scene: ownAndOthers } })
      expect(namedTokens()).toEqual(ownAndOthers.locations.filter((l) => l.id !== ownAndOthers.location?.id).map((l) => l.name))
      expect(namedTokens()).not.toContain(ownAndOthers.location?.name)
      expect(valueOf('Location')).toBe(ownAndOthers.location?.name)
    })

    // ILLUSTRATIVE (D62, as D74 widened it): no captured heading lacks a place, so the captured
    // item with its `location` set to null. Every place is shown.
    it('shows every place when the heading names none', () => {
      render(SceneSide, { props: { scene: { ...ownAndOthers, location: null } } })
      expect(namedTokens()).toEqual(ownAndOthers.locations.map((l) => l.name))
    })

    // ILLUSTRATIVE (D62, as D74 widened it): no two captured places share a name, so the captured
    // item with its other place renamed to its own place's name. The match is by id, never by name.
    it('keeps another place with the same name as the scene’s own', () => {
      const ownName = /** @type {string} */ (ownAndOthers.location?.name)
      const renamed = { ...ownAndOthers, locations: ownAndOthers.locations.map((l) => (l.id === ownAndOthers.location?.id ? l : { ...l, name: ownName })) }
      render(SceneSide, { props: { scene: renamed } })
      expect(namedTokens()).toEqual(Array(ownAndOthers.locations.length - 1).fill(ownName))
    })
  })

  // D-2: "Also here" is drawn only when the item names places.
  it('leaves Also here out for an item that names objects and no places', () => {
    const item = /** @type {typeof scene} */ (sceneItems.find((s) => s.objects.length && !s.locations.length))
    render(SceneSide, { props: { scene: item } })
    expect(document.querySelector('[data-ui-id="story.inspector.present"]')).toBeNull()
    expect(screen.queryByText('Also here')).toBeNull()
    expect(document.querySelector('[data-ui-id="story.inspector.objects"]')).not.toBeNull()
  })

  it('leaves Also here and Objects out for an item that names no places and no objects', () => {
    const item = /** @type {typeof scene} */ (sceneItems.find((s) => !s.objects.length && !s.locations.length))
    render(SceneSide, { props: { scene: item } })
    expect(document.querySelector('[data-ui-id^="story.inspector.speakers"]')).not.toBeNull()
    expect(document.querySelector('[data-ui-id^="story.inspector.present"]')).toBeNull()
    expect(document.querySelector('[data-ui-id^="story.inspector.objects"]')).toBeNull()
    expect(screen.queryByText('Also here')).toBeNull()
  })

  // B2 review, N1: a heading that names no place draws no Location row.
  it('leaves the Location row out for an item whose heading names no place', () => {
    render(SceneSide, { props: { scene: { ...scene, location: null } } })
    expect(screen.queryByRole('group', { name: 'Location' })).toBeNull()
    expect(screen.getByRole('group', { name: 'Number' })).toBeInTheDocument()
  })

  // Absent means hidden: `type` and `timeOfDay` are optional (`scenes.rs:42-45`).
  it('leaves the Setting row out for an item that sends neither type nor time of day', () => {
    const { type: _t, timeOfDay: _d, ...bare } = scene
    render(SceneSide, { props: { scene: bare } })
    expect(screen.queryByText('Setting')).toBeNull()
  })

  // Engine measures no word count and sends no silent or mentioned characters: nothing is invented.
  it('has no Words, Present, silent or Mentioned row', () => {
    render(SceneSide, { props: { scene } })
    expect(screen.queryByText('Words')).toBeNull()
    expect(screen.queryByText('Present, silent')).toBeNull()
    expect(screen.queryByText('Mentioned')).toBeNull()
  })

  it("shows the host's line inspector in place of the scene while a line is selected", () => {
    render(SceneSide, { props: { scene, line: snippet('the line inspector') } })
    expect(screen.getByText('the line inspector')).toBeInTheDocument()
    expect(screen.queryByText(String(scene.location?.name))).toBeNull()
  })

  it("puts the host's reads under Scene reads, and leaves the section out without them", () => {
    const { unmount } = render(SceneSide, { props: { scene, reads: snippet('the reads') } })
    expect(screen.getByText('the reads')).toBeInTheDocument()
    unmount()
    render(SceneSide, { props: { scene } })
    expect(screen.queryByText('Scene reads')).toBeNull()
  })

  it('shows a real zero text-line count', () => {
    render(SceneSide, { props: { scene: { ...scene, textLines: 0 } } })
    expect(valueOf('Text lines')).toBe('0')
  })

  // #122: a text-line count the item does not carry is never shown as 0.
  it('shows no 0 for Text lines when the item carries no textLines', () => {
    const { textLines: _l, ...uncounted } = scene
    render(SceneSide, { props: { scene: /** @type {typeof scene} */ (/** @type {unknown} */ (uncounted)) } })
    const row = screen.queryByRole('group', { name: 'Text lines' })
    expect(row === null || row.querySelector('.prop__value')?.textContent?.trim() === '').toBe(true)
  })

  it('is empty with nothing selected', () => {
    const { container } = render(SceneSide, { props: { scene: null } })
    expect(container.textContent?.trim()).toBe('')
  })
})
