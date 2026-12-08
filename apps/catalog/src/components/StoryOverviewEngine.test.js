import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/svelte'
import userEvent from '@testing-library/user-event'
import StoryOverview from '@khaos-machine/khaotik-ui/components/svelte/StoryOverview.svelte'
import StoryOverviewOutline from '@khaos-machine/khaotik-ui/components/svelte/StoryOverviewOutline.svelte'
import StoryOverviewSide from '@khaos-machine/khaotik-ui/components/svelte/StoryOverviewSide.svelte'
import StoryOverviewStrip from '@khaos-machine/khaotik-ui/components/svelte/StoryOverviewStrip.svelte'
import StoryOverviewScreen from '@khaos-machine/khaotik-ui/components/svelte/StoryOverviewScreen.svelte'
import { journeyLanes, labelRoom, labelTurn, laneNoteShows, relationshipGraph } from '@khaos-machine/khaotik-ui/components/svelte/lib/story-overview.js'
import { namesById } from '@khaos-machine/khaotik-ui/components/svelte/lib/analysis-labels.js'
import { analysis, missingPaths, recorder } from '../engine-capture.js'
import { ENGINE_OPTIONAL } from '../engine-optional.js'

// Khaos Engine's `GET /v0/stories/{id}/analysis` carries the story-wide documents as
// `premise`, `structure` and `coverage`, each `{analysis, madeBy}`. The Overview takes each
// `analysis` as its section's read, and the structure's `madeBy` beside it. The capture is
// src/data/engine-v0/analysis.json (Engine 0.4.0).

const loaded = (data) => ({ kind: 'loaded', data })
const PARTS = /** @type {const} */ (['premise', 'structure', 'coverage'])
// Every switch that draws more of a read, so the run reaches every key the family can read.
const EVERYTHING = { advanced: true, showStructureActs: true, showCoverageActs: true, showSceneEntries: true, showMeasuredStructure: true, showPassStates: true, showEmptyResults: true, showSkippedPairs: true, showEvidenceScenes: true }

/** Opens every folded section, then each panel's detail in turn. */
async function openEverything() {
  const unfold = async () => {
    for (let round = 0; round < 6; round++) {
      const folded = screen.queryAllByRole('button').filter((b) => b.getAttribute('aria-expanded') === 'false' && !/^(Show|Hide) all/.test(b.getAttribute('aria-label') ?? ''))
      if (!folded.length) return
      for (const b of folded) await fireEvent.click(b)
    }
  }
  await unfold()
  for (const name of ['Coverage', 'Characters', 'Production']) {
    const more = screen.queryByRole('button', { name: `Show all: ${name}` })
    if (more) {
      await fireEvent.click(more)
      await unfold()
    }
  }
}

describe('the story overview reads what Engine sends', () => {
  for (const part of PARTS) {
    it(`reads only keys the captured ${part} holds`, async () => {
      const entry = analysis[part]
      // The empty-input guard: a run over nothing records nothing and would pass vacuously.
      expect(entry?.analysis).toBeTruthy()
      const { paths, wrap } = recorder()
      const e = wrap(entry)
      const props = { ...EVERYTHING, [part]: loaded(e.analysis), ...(part === 'structure' ? { structureMadeBy: e.madeBy } : {}) }
      render(StoryOverview, { props })
      await openEverything()
      cleanup()
      render(StoryOverviewOutline, { props: { ...props, showIncompleteCoverage: true, showRunning: true } })
      cleanup()
      render(StoryOverviewStrip, { props })
      cleanup()
      // The side pane reads a selected turn from the structure and a selected character from coverage.
      const selections = part === 'structure' ? entry.analysis.names.points.map((_, index) => ({ kind: 'turn', index })) : part === 'coverage' ? entry.analysis.characters.map((_, index) => ({ kind: 'character', index })) : []
      for (const selected of selections) {
        render(StoryOverviewSide, { props: { ...props, selected } })
        cleanup()
      }
      expect(paths.size).toBeGreaterThan(0)
      expect(missingPaths([entry], paths, `analysis.${part}`, ENGINE_OPTIONAL)).toEqual([])
    })
  }
})

describe("the story overview shows Engine's documents", () => {
  const reads = { premise: loaded(analysis.premise.analysis), structure: loaded(analysis.structure.analysis), coverage: loaded(analysis.coverage.analysis) }

  it("shows the captured premise's logline and synopsis", async () => {
    render(StoryOverview, { props: reads })
    expect(screen.getByText(analysis.premise.analysis.logline.value)).toBeVisible()
    await fireEvent.click(screen.getByRole('button', { name: /Synopsis/ }))
    // The synopsis runs to paragraphs, and the DOM's text is compared whitespace-collapsed.
    expect(screen.getByRole('region', { name: 'Synopsis' })).toHaveTextContent(analysis.premise.analysis.synopsis.value.replace(/\s+/g, ' ').trim())
  })

  it('shows the captured shape and every turning point Engine named', async () => {
    render(StoryOverview, { props: reads })
    expect(screen.getByText(analysis.structure.analysis.fit.reason)).toBeVisible()
    expect(screen.getByText('No structure fits clearly')).toBeVisible()
    await fireEvent.click(screen.getByRole('button', { name: /Where the story turns/ }))
    const turns = within(screen.getByRole('region', { name: 'Where the story turns' }))
    const points = analysis.structure.analysis.names.points
    expect(points.length).toBeGreaterThan(0)
    for (const p of points) expect(turns.getAllByText(p.turn).length, p.name).toBeGreaterThan(0)
  })

  it("shows the captured coverage's verdict and when it was made", () => {
    render(StoryOverview, { props: reads })
    expect(screen.getByText('Consider')).toBeVisible()
    expect(screen.getByText('Coverage made 8 Dec 2026')).toBeVisible()
    expect(screen.getByRole('group', { name: 'Genre' })).toHaveTextContent(analysis.coverage.analysis.genre.value)
  })

  it("names who named the turns from the structure's madeBy", async () => {
    render(StoryOverview, { props: { ...reads, advanced: true, structureMadeBy: analysis.structure.madeBy } })
    await fireEvent.click(within(screen.getByRole('region', { name: 'Shape' })).getByRole('button', { name: 'Show details' }))
    expect(screen.getByRole('group', { name: 'Turns named by' })).toHaveTextContent('deepseek/deepseek-v4.1-flash')
  })

  // Plan revision 5: before 0.193.0 a Screen host got the row from `_provenance` inside the
  // structure; the Screen passes the structure entry's `madeBy` through, so it keeps it.
  it("passes the structure's madeBy through the Overview screen", async () => {
    render(StoryOverviewScreen, { props: { ...reads, advanced: true, structureMadeBy: analysis.structure.madeBy } })
    await fireEvent.click(within(screen.getByRole('region', { name: 'Shape' })).getByRole('button', { name: 'Show details' }))
    expect(screen.getByRole('group', { name: 'Turns named by' })).toHaveTextContent('deepseek/deepseek-v4.1-flash')
  })

  it('says nothing of who named the turns without a madeBy', async () => {
    render(StoryOverview, { props: { ...reads, advanced: true } })
    await fireEvent.click(within(screen.getByRole('region', { name: 'Shape' })).getByRole('button', { name: 'Show details' }))
    expect(screen.queryByRole('group', { name: 'Turns named by' })).toBeNull()
  })

  it('draws no acts and no unfinished-coverage note when Engine sends neither', async () => {
    render(StoryOverview, { props: { ...reads, showStructureActs: true, showCoverageActs: true } })
    await fireEvent.click(screen.getByRole('button', { name: 'Show all: Coverage' }))
    expect(screen.queryByText('Acts')).toBeNull()
    expect(screen.queryByRole('note')).toBeNull()
  })
})

// Plan revision 5, A4: journeys and relationships as Engine sends them in the same `/analysis`
// body. A journey is `{id, name, analysis, madeBy}`, its `analysis` null until made; a pair is
// `{key, a, b, analysis, madeBy}`, named by id through the body's `characters`. The browser
// counts nothing across these records (frame decision 5), so no stat row is drawn.
const order = analysis.scenes.map((s) => s.sceneId)
const engine = { journeys: loaded(analysis.journeys), relationships: loaded(analysis.relationships), characterList: analysis.characters, sceneOrder: order }
const nameOf = (/** @type {string} */ id) => analysis.characters.find((c) => c.id === id)?.name ?? null
const pairTitle = (/** @type {{ a: string, b: string }} */ p) => `${nameOf(p.a) ?? 'A character no longer in this story'} and ${nameOf(p.b) ?? 'a character no longer in this story'}`
// The 2026-11-14 rule K kept ("Keep the 11-14 rule"): no turning point and one placed scene, no lane.
const NO_LANE = ['CORRECTION OFFICER', 'DR. MITCHELL', 'PARK BYSTANDER', "RAY'S GIRL"]
const ARC_WORDS = { complete: 'complete arc', incomplete: 'unfinished arc', ambiguous: 'unclear arc' }
const laneName = (/** @type {Record<string, any>} */ j) => `${j.name}, ${ARC_WORDS[j.analysis.arc_quality]}`
const GUIDE_JOURNEY = 'Choose a lane to read that journey.'
const GUIDE_PAIR = 'Choose a line to read that relationship.'
const NOTE = "A journey with one scene and no turning point gets no lane. It's still in the list under Show all."
const STAT_ROWS = ['Arcs', 'Journeys read', 'Most turning points', 'Longest journey', 'Pairs read', 'Skipped', 'Characters paired', 'Most connected', 'Most evidence']
const readPairs = analysis.relationships.map((p, index) => ({ p, index })).filter(({ p }) => p.analysis.synthesis)

const card = (/** @type {string} */ name) => within(screen.getByRole('group', { name }))
const side = (/** @type {string} */ name) => /** @type {HTMLElement} */ (screen.getByRole('group', { name }).querySelector('[aria-live="polite"]'))
const laneButtons = () => within(screen.getByRole('group', { name: 'Journey lanes' })).getAllByRole('button')
const graph = () => /** @type {HTMLElement} */ (document.querySelector('.ui-relationship-graph'))
const edges = () => within(screen.getByRole('group', { name: 'Relationship graph' })).getAllByRole('button')
const labels = () => [...graph().querySelectorAll('.ui-relationship-graph__name')]
const chosenLabels = () => labels().filter((l) => l.classList.contains('ui-relationship-graph__name--chosen')).map((l) => l.textContent)
const fadedLabels = () => labels().filter((l) => l.classList.contains('ui-relationship-graph__name--faded')).map((l) => l.textContent)
/** The card loaded: its figure is drawn and it says nothing of a failed read (red-team M2). */
const journeysLoaded = () => {
  expect(screen.getByRole('group', { name: 'Journey lanes' })).toBeInTheDocument()
  expect(card('Journeys').queryByText(/couldn't read/)).toBeNull()
}
const pairsLoaded = () => {
  expect(screen.getByRole('group', { name: 'Relationship graph' })).toBeInTheDocument()
  expect(card('Relationships').queryByText(/couldn't read/)).toBeNull()
}

describe('the story overview reads the journeys and pairs Engine sends', () => {
  it('reads only keys the captured journeys and pairs hold', async () => {
    const journeys = recorder()
    const pairs = recorder()
    expect(analysis.journeys.filter((j) => j.analysis).length).toBeGreaterThan(0)
    expect(analysis.relationships.filter((p) => p.analysis).length).toBeGreaterThan(0)
    const js = analysis.journeys.map((j) => journeys.wrap(j))
    const ps = analysis.relationships.map((p) => pairs.wrap(p))
    const props = { ...EVERYTHING, journeys: loaded(js), relationships: loaded(ps), characterList: analysis.characters, sceneOrder: order }
    render(StoryOverview, { props })
    await fireEvent.click(screen.getByRole('button', { name: 'Show all: Journeys' }))
    await fireEvent.click(screen.getByRole('button', { name: 'Show all: Relationships' }))
    await fireEvent.click(laneButtons()[0])
    await fireEvent.click(edges()[0])
    cleanup()
    render(StoryOverviewOutline, { props })
    cleanup()
    for (let index = 0; index < js.length; index++) {
      render(StoryOverviewSide, { props: { ...props, selected: { kind: 'journey', index } } })
      cleanup()
    }
    for (let index = 0; index < ps.length; index++) {
      render(StoryOverviewSide, { props: { ...props, selected: { kind: 'relationship', index } } })
      cleanup()
    }
    expect(journeys.paths.size).toBeGreaterThan(0)
    expect(pairs.paths.size).toBeGreaterThan(0)
    expect(missingPaths(analysis.journeys, journeys.paths, 'analysis.journeys[]', ENGINE_OPTIONAL)).toEqual([])
    expect(missingPaths(analysis.relationships, pairs.paths, 'analysis.relationships[]', ENGINE_OPTIONAL)).toEqual([])
  })
})

describe("the Journeys card draws Engine's journeys", () => {
  it('draws 23 lanes in Engine order, each named by its entry and arc, with no number (J1)', () => {
    render(StoryOverview, { props: engine })
    journeysLoaded()
    const expected = analysis.journeys.filter((j) => !NO_LANE.includes(j.name)).map(laneName)
    expect(expected).toHaveLength(23)
    expect(laneButtons().map((b) => b.getAttribute('aria-label'))).toEqual(expected)
    for (const b of laneButtons()) expect(b.getAttribute('aria-label')).not.toMatch(/\d/)
  })

  it('shows no stat row and no unfinished control (J2, R2)', async () => {
    render(StoryOverview, { props: { ...engine, showSkippedPairs: true } })
    journeysLoaded()
    pairsLoaded()
    for (const label of STAT_ROWS) expect(screen.queryByRole('group', { name: label }), label).toBeNull()
    expect(screen.queryByRole('button', { name: /^\d+ unfinished arcs?$/ })).toBeNull()
    expect(screen.queryByTitle(/unfinished lanes/)).toBeNull()
    await fireEvent.click(screen.getByRole('button', { name: 'Show all: Relationships' }))
    const skipped = /** @type {HTMLElement} */ (document.querySelector('[data-ui-id="story.overview.relationships-skipped"]'))
    expect(skipped).toBeTruthy()
    expect(skipped.querySelector('.section__count')).toBeNull()
  })

  it('holds one line of guidance in the live side column until a lane is chosen, and again once cleared (J3)', async () => {
    render(StoryOverview, { props: engine })
    journeysLoaded()
    const column = side('Journeys')
    expect(column).toHaveAttribute('aria-live', 'polite')
    expect(column.textContent?.trim()).toBe(GUIDE_JOURNEY)
    const desmond = screen.getByRole('button', { name: /^DESMOND,/ })
    await fireEvent.click(desmond)
    expect(side('Journeys')).toBe(column)
    expect(within(column).getByRole('heading', { name: 'DESMOND' })).toBeVisible()
    expect(within(column).queryByText(GUIDE_JOURNEY)).toBeNull()
    await fireEvent.click(desmond)
    expect(column.textContent?.trim()).toBe(GUIDE_JOURNEY)
  })

  it('selects the same entry in the rows and the side column when its lane is chosen, and clears both (J4)', async () => {
    render(StoryOverview, { props: engine })
    journeysLoaded()
    const i = analysis.journeys.findIndex((j) => j.name === 'FIFTH')
    const lane = screen.getByRole('button', { name: laneName(analysis.journeys[i]) })
    await fireEvent.click(lane)
    const drawer = within(await (async () => { await fireEvent.click(screen.getByRole('button', { name: 'Show all: Journeys' })); return screen.getByRole('region', { name: 'Journeys' }) })())
    const rows = drawer.getAllByRole('button')
    expect(rows.find((r) => r.getAttribute('aria-current') === 'true')?.getAttribute('aria-label')).toBe('FIFTH')
    expect(within(side('Journeys')).getByRole('heading', { name: 'FIFTH' })).toBeVisible()
    expect(within(side('Journeys')).getByText(analysis.journeys[i].analysis.final_state)).toBeVisible()
    await fireEvent.click(lane)
    expect(rows.some((r) => r.getAttribute('aria-current') === 'true')).toBe(false)
    expect(side('Journeys').textContent?.trim()).toBe(GUIDE_JOURNEY)
  })

  it('keeps the four journeys with no lane in the rows (J6)', async () => {
    render(StoryOverview, { props: engine })
    journeysLoaded()
    await fireEvent.click(screen.getByRole('button', { name: 'Show all: Journeys' }))
    const rows = within(screen.getByRole('region', { name: 'Journeys' })).getAllByRole('button').map((r) => r.getAttribute('aria-label'))
    expect(rows).toEqual(analysis.journeys.map((j) => j.name))
    const drawn = laneButtons().map((b) => b.getAttribute('aria-label'))
    for (const name of NO_LANE) {
      expect(rows).toContain(name)
      expect(drawn.some((l) => l?.startsWith(`${name},`)), name).toBe(false)
    }
  })

  it('names a journey row from its own entry (S1 in the card)', async () => {
    render(StoryOverview, { props: engine })
    journeysLoaded()
    await fireEvent.click(screen.getByRole('button', { name: 'Show all: Journeys' }))
    const first = within(screen.getByRole('region', { name: 'Journeys' })).getAllByRole('button')[0]
    expect(first).toHaveAccessibleName(analysis.journeys[0].name)
    expect(first).toHaveTextContent(`Ends: ${analysis.journeys[0].analysis.final_state}`)
  })

  it('reaches each lane in order with Tab, and chooses it with Enter or Space (J7)', async () => {
    const user = userEvent.setup()
    render(StoryOverview, { props: engine })
    journeysLoaded()
    const expected = laneButtons().map((b) => b.getAttribute('aria-label'))
    const reached = []
    for (let step = 0; step < 80 && reached.length < expected.length; step++) {
      await user.tab()
      const at = document.activeElement
      if (at?.closest('[aria-label="Journey lanes"]')) reached.push(at.getAttribute('aria-label'))
    }
    expect(reached).toEqual(expected)
    const lane = laneButtons()[2]
    lane.focus()
    await user.keyboard('{Enter}')
    expect(lane).toHaveAttribute('aria-pressed', 'true')
    await user.keyboard(' ')
    expect(lane).toHaveAttribute('aria-pressed', 'false')
  })

  it('keys the three line styles with their words, hidden from the accessibility tree, whatever arcs the story holds (J9)', () => {
    // D62: the captured journeys whose arc is complete, so the story holds one arc only.
    const complete = analysis.journeys.filter((j) => j.analysis?.arc_quality === 'complete')
    expect(complete.length).toBeGreaterThan(0)
    for (const journeys of [analysis.journeys, complete]) {
      const { unmount } = render(StoryOverview, { props: { ...engine, journeys: loaded(journeys) } })
      journeysLoaded()
      const key = /** @type {HTMLElement} */ (document.querySelector('.ui-journey-lanes__key'))
      expect(key).toBeTruthy()
      expect(key).toHaveAttribute('aria-hidden', 'true')
      expect([...key.querySelectorAll('.ui-journey-lanes__key-word')].map((w) => w.textContent)).toEqual(['Complete arc', 'Unfinished arc', 'Unclear arc'])
      expect(key.textContent).not.toMatch(/\d/)
      for (const b of laneButtons()) expect(b.getAttribute('title')).toBe(b.getAttribute('aria-label'))
      unmount()
    }
  })

  it("notes once, under the key, why a listed journey has no lane, and not when every one draws (J10)", () => {
    const { unmount } = render(StoryOverview, { props: engine })
    journeysLoaded()
    const notes = card('Journeys').getAllByText(NOTE)
    expect(notes).toHaveLength(1)
    expect(notes[0].textContent).not.toMatch(/\d/)
    expect(notes[0].closest('[aria-hidden="true"]')).toBeNull()
    const key = /** @type {HTMLElement} */ (document.querySelector('.ui-journey-lanes__key'))
    expect(key.compareDocumentPosition(notes[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    unmount()
    // D62: the captured journeys without the four that draw no lane, so every listed one draws.
    render(StoryOverview, { props: { ...engine, journeys: loaded(analysis.journeys.filter((j) => !NO_LANE.includes(j.name))) } })
    journeysLoaded()
    expect(screen.queryByText(NOTE)).toBeNull()
  })

  it('decides the note with a yes or no: a listed journey with no lane, while lanes are drawn (J10)', () => {
    const all = analysis.journeys
    const drawn = all.filter((j) => !NO_LANE.includes(j.name))
    expect(laneNoteShows(all, journeyLanes(all, order))).toBe(true)
    expect(laneNoteShows(drawn, journeyLanes(drawn, order))).toBe(false)
    expect(laneNoteShows(all, [])).toBe(false)
    expect(typeof laneNoteShows(all, journeyLanes(all, order))).toBe('boolean')
  })

  it('draws the journey rows in place of the lanes when none can be drawn (J11)', async () => {
    // D62: the four captured journeys with one scene and no turning point; and, separately, the
    // capture with no `sceneOrder`.
    const flat = analysis.journeys.filter((j) => NO_LANE.includes(j.name))
    for (const props of [{ ...engine, journeys: loaded(flat) }, { ...engine, sceneOrder: [] }]) {
      const listed = props.journeys.data
      const { unmount } = render(StoryOverview, { props })
      const journeysCard = card('Journeys')
      expect(journeysCard.queryByText(/couldn't read/)).toBeNull()
      expect(screen.queryByRole('group', { name: 'Journey lanes' })).toBeNull()
      const rows = journeysCard.getAllByRole('button').filter((b) => b.closest('.ui-story-overview__split-figure'))
      expect(rows.map((r) => r.getAttribute('aria-label'))).toEqual(listed.map((j) => j.name))
      expect(screen.queryByRole('button', { name: /all: Journeys$/ })).toBeNull()
      expect(document.querySelector('.ui-journey-lanes__key')).toBeNull()
      expect(screen.queryByText(NOTE)).toBeNull()
      expect(screen.queryByText(GUIDE_JOURNEY)).toBeNull()
      await fireEvent.click(rows[1])
      expect(within(side('Journeys')).getByRole('heading', { name: listed[1].name })).toBeVisible()
      unmount()
    }
  })
})

describe("the Journeys card with journeys not yet made (D62 rows from the capture)", () => {
  it('gives a journey with no analysis no row and no lane, and keeps the indices of those after it', async () => {
    const journeys = analysis.journeys.map((j, i) => (i === 0 ? { ...j, analysis: null } : j))
    render(StoryOverview, { props: { ...engine, journeys: loaded(journeys) } })
    journeysLoaded()
    expect(screen.queryByRole('button', { name: /^MADISON,/ })).toBeNull()
    const i = journeys.findIndex((j) => j.name === 'DESMOND')
    await fireEvent.click(screen.getByRole('button', { name: laneName(journeys[i]) }))
    await fireEvent.click(screen.getByRole('button', { name: 'Show all: Journeys' }))
    const rows = within(screen.getByRole('region', { name: 'Journeys' })).getAllByRole('button')
    expect(rows.map((r) => r.getAttribute('aria-label'))).not.toContain('MADISON')
    expect(rows.find((r) => r.getAttribute('aria-current') === 'true')?.getAttribute('aria-label')).toBe('DESMOND')
    expect(journeyLanes(journeys, order).find((l) => l.name === 'DESMOND')?.index).toBe(i)
  })

  it('says there are none yet, offers no Show all, and the outline reads Not ready, when none is made (J5)', () => {
    const none = analysis.journeys.map((j) => ({ ...j, analysis: null }))
    const props = { ...engine, journeys: loaded(none) }
    render(StoryOverview, { props })
    expect(card('Journeys').getByText('No character journeys yet.')).toBeVisible()
    expect(screen.queryByRole('button', { name: /all: Journeys$/ })).toBeNull()
    cleanup()
    render(StoryOverviewOutline, { props })
    expect(screen.getByRole('button', { name: 'Journeys' }).closest('.ui-story-outline__row')).toHaveTextContent('Not ready')
  })
})

describe("the Relationships card draws Engine's pairs", () => {
  it('names each pair row from characterList', async () => {
    render(StoryOverview, { props: engine })
    pairsLoaded()
    await fireEvent.click(screen.getByRole('button', { name: 'Show all: Relationships' }))
    const rows = within(screen.getByRole('region', { name: 'Relationships' })).getAllByRole('button')
    expect(rows.map((r) => r.getAttribute('aria-label'))).toEqual(readPairs.map(({ p }) => pairTitle(p)))
    expect(rows.map((r) => r.getAttribute('aria-label'))).toContain('DESMOND and JETTA')
  })

  it('holds one line of guidance in the live side column until a line is chosen, and again once cleared (R9)', async () => {
    render(StoryOverview, { props: engine })
    pairsLoaded()
    const column = side('Relationships')
    expect(column).toHaveAttribute('aria-live', 'polite')
    expect(column.textContent?.trim()).toBe(GUIDE_PAIR)
    const line = screen.getByRole('button', { name: /^DESMOND and JETTA: / })
    await fireEvent.click(line)
    expect(within(column).getByRole('heading', { name: 'DESMOND and JETTA' })).toBeVisible()
    expect(within(column).queryByText(GUIDE_PAIR)).toBeNull()
    await fireEvent.click(line)
    expect(column.textContent?.trim()).toBe(GUIDE_PAIR)
  })

  it('draws a node for every character in characterList order, one size, and an edge for each read pair (R1)', () => {
    render(StoryOverview, { props: engine })
    pairsLoaded()
    const circles = [...graph().querySelectorAll('circle')]
    expect(circles).toHaveLength(27)
    expect(new Set(circles.map((c) => c.getAttribute('r'))).size).toBe(1)
    expect(labels().map((l) => l.textContent)).toEqual(analysis.characters.map((c) => c.name))
    expect(edges()).toHaveLength(16)
    const { nodes, edges: lines } = relationshipGraph(analysis.relationships, analysis.characters)
    const linked = new Set(lines.flatMap((e) => [e.from.id, e.to.id]))
    expect(nodes.filter((n) => !linked.has(n.id))).toHaveLength(19)
    expect(nodes[0]).not.toHaveProperty('pairs')
  })

  it("keeps each edge's width when a pair with more evidence than any other is added", () => {
    const widths = () => Object.fromEntries(edges().map((e) => [e.getAttribute('aria-label'), e.querySelector('.ui-relationship-graph__line')?.getAttribute('stroke-width')]))
    const { unmount } = render(StoryOverview, { props: engine })
    pairsLoaded()
    const before = widths()
    unmount()
    // D62: the captured pair with the most evidence (22 scenes), copied onto two characters with
    // no read pair and given the first 30 captured scenes as evidence.
    const widest = readPairs.map(({ p }) => p).sort((x, y) => y.analysis.synthesis.evidence_scene_ids.length - x.analysis.synthesis.evidence_scene_ids.length)[0]
    expect(widest.analysis.synthesis.evidence_scene_ids).toHaveLength(22)
    const [jason, blaine] = ['JASON', 'BLAINE'].map((n) => /** @type {{ id: string }} */ (analysis.characters.find((c) => c.name === n)).id)
    const added = { ...widest, key: `${jason}__${blaine}`, a: jason, b: blaine, analysis: { synthesis: { ...widest.analysis.synthesis, evidence_scene_ids: order.slice(0, 30) } } }
    render(StoryOverview, { props: { ...engine, relationships: loaded([...analysis.relationships, added]) } })
    pairsLoaded()
    const after = widths()
    expect(Object.keys(after)).toHaveLength(17)
    for (const [name, width] of Object.entries(before)) expect(after[name], name).toBe(width)
  })

  it('draws the lanes and names the pairs on the Overview screen given sceneOrder and characterList', () => {
    render(StoryOverviewScreen, { props: { premise: loaded(analysis.premise.analysis), structure: loaded(analysis.structure.analysis), coverage: loaded(analysis.coverage.analysis), ...engine } })
    journeysLoaded()
    pairsLoaded()
    expect(laneButtons()).toHaveLength(23)
    expect(screen.getByRole('button', { name: /^DESMOND and JETTA: / })).toBeInTheDocument()
  })
})

describe('the Relationships card with ends Engine does not name (D62 rows from the capture)', () => {
  it("draws no edge for a pair whose end characterList lacks, and names that end with the fallback", async () => {
    const guard = /** @type {{ id: string }} */ (analysis.characters.find((c) => c.name === 'GUARD')).id
    const characterList = analysis.characters.filter((c) => c.id !== guard)
    render(StoryOverview, { props: { ...engine, characterList } })
    pairsLoaded()
    const withGuard = readPairs.filter(({ p }) => p.a === guard || p.b === guard)
    expect(withGuard.length).toBeGreaterThan(0)
    expect(edges()).toHaveLength(16 - withGuard.length)
    await fireEvent.click(screen.getByRole('button', { name: 'Show all: Relationships' }))
    expect(within(screen.getByRole('region', { name: 'Relationships' })).getByRole('button', { name: 'MADISON and a character no longer in this story' })).toBeInTheDocument()
  })

  it('renders nothing in the side pane for a relationship without characterList, and still prompts with nothing selected (R8)', () => {
    const { container } = render(StoryOverviewSide, { props: { ...engine, characterList: undefined, selected: { kind: 'relationship', index: readPairs[0].index } } })
    expect(container.textContent?.trim()).toBe('')
    cleanup()
    render(StoryOverviewSide, { props: { ...engine, characterList: undefined } })
    expect(screen.getByText(/^Select a turning point/)).toBeInTheDocument()
  })

  // Regression guard: an Engine pair already fails today's read, and without the list it must
  // keep failing, so the card says it could not read the relationships.
  it("says it couldn't read the relationships without characterList", () => {
    render(StoryOverview, { props: { ...engine, characterList: undefined } })
    expect(card('Relationships').getByText("Khaos couldn't read this story's relationships.")).toBeVisible()
  })
})

describe("the relationship graph's 27 labels (item 9)", () => {
  // Radial labels (K on Q8: "Radial labels (Recommended)"; plan revision 5, A4 item 9, L1 to L11).
  // Each name sits on its own dot's ray, turned along it, cut at the room its ray leaves in the box.
  // The capture's 27, and a D62 row of 40 built from captured entries with new ids.
  const castOf = (/** @type {number} */ n) => Array.from({ length: n }, (_, i) => {
    const c = analysis.characters[i % analysis.characters.length]
    return i < analysis.characters.length ? c : { ...c, id: `d62-cast-${i}` }
  })
  const CASTS = [27, 40]
  const nodesOf = (/** @type {number} */ n) => relationshipGraph(analysis.relationships, castOf(n)).nodes
  const deg = (/** @type {number} */ r) => (r * 180) / Math.PI
  const off = (/** @type {{ labelX: number, labelY: number }} */ n) => Math.hypot(n.labelX - 50, n.labelY - 50)
  // A line box is 13.75px (11px caption × 1.25); at the 300px figure the ring's box is 267.9px.
  const BOX = 267.9
  const LINE = 13.75

  it('sets each name on its own dot\'s ray, the same distance out for every node (L1)', () => {
    for (const N of CASTS) {
      const nodes = nodesOf(N)
      const gaps = nodes.map((n) => Math.hypot(n.labelX - n.x, n.labelY - n.y))
      for (const n of nodes) {
        const a = deg(Math.atan2(n.labelY - 50, n.labelX - 50))
        const d = deg(Math.atan2(n.y - 50, n.x - 50))
        expect(Math.abs(((a - d + 540) % 360) - 180), `${N}: ${n.name}`).toBeLessThanOrEqual(0.5)
      }
      for (const g of gaps) expect(Math.abs(g - gaps[0]), `${N}`).toBeLessThanOrEqual(1e-9)
    }
  })

  it('reads each name away from the centre by the sign of its cosine, turned no more than 90° either way (L2)', () => {
    const nodes = nodesOf(27)
    nodes.forEach((n, i) => {
      const cos = Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / nodes.length)
      expect(n.side, n.name).toBe(cos >= 0 ? 'start' : 'end')
    })
    for (const N of [1, 2, 3, 5, 8, 12, 27, 40]) {
      for (const n of nodesOf(N)) {
        const t = labelTurn(n)
        expect(t, `${N}: ${n.name}`).toBeGreaterThanOrEqual(-90)
        expect(t, `${N}: ${n.name}`).toBeLessThanOrEqual(90)
      }
    }
    const upperLeft = nodes.filter((n) => n.labelX < 50 && n.labelY < 50)
    expect(upperLeft.length).toBeGreaterThan(3)
    for (const n of upperLeft) expect(labelTurn(n), n.name).toBeCloseTo(deg(Math.atan2(n.labelY - 50, n.labelX - 50)) + 180, 9)
  })

  it('keeps both outer corners of a name at its full room inside the box (L7)', () => {
    const half = ((LINE / BOX) * 100) / 2
    for (const N of CASTS) {
      const outside = nodesOf(N).filter((n) => {
        const t = (labelTurn(n) * Math.PI) / 180
        // The name runs from its anchor along its turn, or back along it on the end side.
        const dir = n.side === 'start' ? [Math.cos(t), Math.sin(t)] : [-Math.cos(t), -Math.sin(t)]
        const across = [-Math.sin(t), Math.cos(t)]
        const w = labelRoom(n)
        expect(w, n.name).toBeGreaterThan(0)
        return [0, 1].some((along) => [-1, 1].some((side) => {
          const x = n.labelX + along * w * dir[0] + side * half * across[0]
          const y = n.labelY + along * w * dir[1] + side * half * across[1]
          return x < -1e-9 || x > 100 + 1e-9 || y < -1e-9 || y > 100 + 1e-9
        }))
      })
      expect(outside.map((n) => n.name), `${N}`).toEqual([])
    }
  })

  // These two restate the plan's constants, to guard against drift; the reviewer's L4 and L6
  // measurements are the real checks.
  it('rings the names far enough apart for a line box at the 300px figure (L5)', () => {
    for (const N of CASTS) for (const n of nodesOf(N)) expect(off(n) * (BOX / 100) * Math.sin((2 * Math.PI) / N), `${N}: ${n.name}`).toBeGreaterThanOrEqual(LINE)
  })

  it('starts every name 3 out from its dot (L6)', () => {
    for (const N of CASTS) for (const n of nodesOf(N)) expect(Math.abs(off(n) - Math.hypot(n.x - 50, n.y - 50) - 3), `${N}: ${n.name}`).toBeLessThanOrEqual(1e-9)
  })

  it('turns each rendered name along its ray and cuts it at its room, and a chosen name at 6 more (L2, L3)', async () => {
    render(StoryOverview, { props: engine })
    pairsLoaded()
    const nodes = relationshipGraph(analysis.relationships, analysis.characters).nodes
    const shown = labels()
    expect(shown).toHaveLength(nodes.length)
    shown.forEach((l, i) => {
      expect(l.style.transform, nodes[i].name).toContain(`rotate(${labelTurn(nodes[i])}deg)`)
      expect(l.style.maxWidth, nodes[i].name).toBe(`${labelRoom(nodes[i])}%`)
    })
    await fireEvent.click(screen.getByRole('button', { name: /^DESMOND and JETTA: / }))
    const desmond = nodes.findIndex((n) => n.name === 'DESMOND')
    expect(labels()[desmond].style.maxWidth).toBe(`${labelRoom(nodes[desmond]) + 6}%`)
  })

  // Source reads (SetupProgress.test.js pattern): jsdom resolves no stylesheet.
  describe('the stylesheet', () => {
    const source = readFileSync(join(import.meta.dirname, '../../../../components/svelte/internal/RelationshipGraph.svelte'), 'utf8')
    const css = source.slice(source.indexOf('<style>'))
    const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim(), body: m[2] }))

    it('reads its rules (positive control)', () => {
      expect(rules.some((r) => r.selector === '.ui-relationship-graph__name')).toBe(true)
    })

    it('cuts an end-side name at its outer end, its text isolated so "DR." keeps its full stop (L3)', () => {
      expect(rules.some((r) => /__name--end\b/.test(r.selector) && /direction:\s*rtl/.test(r.body))).toBe(true)
      expect(rules.some((r) => /direction:\s*ltr/.test(r.body) && /unicode-bidi:\s*isolate/.test(r.body))).toBe(true)
    })

    it('draws each line\'s hit band 2 wide (L9)', () => {
      expect(rules.find((r) => r.selector === '.ui-relationship-graph__hit')?.body).toMatch(/stroke-width:\s*2;/)
    })

    it('never shows a chosen name past its room (K on Q8)', () => {
      const chosen = rules.filter((r) => r.selector.includes('--chosen'))
      expect(chosen.length).toBeGreaterThan(0)
      for (const r of chosen) expect(r.body, r.selector).not.toMatch(/max-width:\s*none|overflow:\s*visible|text-overflow:\s*clip/)
    })
  })

  it('carries each full name as its title (R3)', () => {
    render(StoryOverview, { props: engine })
    pairsLoaded()
    for (const l of labels()) expect(l.getAttribute('title')).toBe(l.textContent)
    expect(labels().find((l) => l.textContent === 'CORRECTION OFFICER')).toHaveAttribute('title', 'CORRECTION OFFICER')
  })

  it('marks exactly the focused, hovered or chosen pair\'s two labels, never faded, and makes no dot a tab stop (R4, R10)', async () => {
    render(StoryOverview, { props: engine })
    pairsLoaded()
    const edge = (/** @type {string} */ a, /** @type {string} */ b) => screen.getByRole('button', { name: new RegExp(`^${a} and ${b}: `) })
    await fireEvent.focus(edge('MADISON', 'GUARD'))
    expect(chosenLabels().sort()).toEqual(['GUARD', 'MADISON'])
    await fireEvent.blur(edge('MADISON', 'GUARD'))
    expect(chosenLabels()).toEqual([])
    await fireEvent.click(edge('DESMOND', 'JETTA'))
    await fireEvent.focus(edge('MADISON', 'GUARD'))
    expect(chosenLabels().sort()).toEqual(['DESMOND', 'GUARD', 'JETTA', 'MADISON'])
    for (const name of ['DESMOND', 'GUARD', 'JETTA', 'MADISON']) expect(fadedLabels()).not.toContain(name)
    await fireEvent.blur(edge('MADISON', 'GUARD'))
    await fireEvent.mouseEnter(edge('FIFTH', 'RAY'))
    expect(chosenLabels().sort()).toEqual(['DESMOND', 'FIFTH', 'JETTA', 'RAY'])
    for (const name of ['FIFTH', 'RAY']) expect(fadedLabels()).not.toContain(name)
    await fireEvent.mouseLeave(edge('FIFTH', 'RAY'))
    expect(chosenLabels().sort()).toEqual(['DESMOND', 'JETTA'])
    // Leaving a chosen or focused line keeps its labels.
    await fireEvent.mouseEnter(edge('DESMOND', 'JETTA'))
    await fireEvent.mouseLeave(edge('DESMOND', 'JETTA'))
    expect(chosenLabels().sort()).toEqual(['DESMOND', 'JETTA'])
    await fireEvent.focus(edge('MADISON', 'GUARD'))
    await fireEvent.mouseEnter(edge('MADISON', 'GUARD'))
    await fireEvent.mouseLeave(edge('MADISON', 'GUARD'))
    expect(chosenLabels().sort()).toEqual(['DESMOND', 'GUARD', 'JETTA', 'MADISON'])
    for (const c of graph().querySelectorAll('circle')) expect(c.hasAttribute('tabindex')).toBe(false)
  })

  it('has no <title> element, and names each edge "{pair}: {type}" (R10)', () => {
    render(StoryOverview, { props: engine })
    pairsLoaded()
    expect(graph().querySelectorAll('title')).toHaveLength(0)
    expect(edges().map((e) => e.getAttribute('aria-label'))).toEqual(readPairs.map(({ p }) => `${pairTitle(p)}: ${p.analysis.synthesis.relationship_type}`))
  })
})

describe('the side pane names journeys and pairs by Engine\'s entries', () => {
  it('heads a journey by its own name, and a pair by both names from characterList (S1, S2)', () => {
    const i = analysis.journeys.findIndex((j) => j.name === 'JETTA')
    const { unmount } = render(StoryOverviewSide, { props: { ...engine, selected: { kind: 'journey', index: i } } })
    expect(screen.getByRole('heading', { name: 'JETTA' })).toBeVisible()
    expect(screen.getByText(analysis.journeys[i].analysis.beginning_state)).toBeVisible()
    unmount()
    const pair = readPairs.find(({ p }) => pairTitle(p) === 'DESMOND and JETTA')
    render(StoryOverviewSide, { props: { ...engine, selected: { kind: 'relationship', index: pair?.index } } })
    expect(screen.getByRole('heading', { name: 'DESMOND and JETTA' })).toBeVisible()
  })

  it('names a character the list holds no name for as no longer in this story (S3)', () => {
    // D62: the captured list with JETTA's name null, as Engine sends a character the cast no longer holds.
    const jetta = /** @type {{ id: string }} */ (analysis.characters.find((c) => c.name === 'JETTA')).id
    const characterList = analysis.characters.map((c) => (c.id === jetta ? { ...c, name: null } : c))
    const pair = readPairs.find(({ p }) => p.b === jetta && nameOf(p.a) === 'DESMOND')
    expect(pair).toBeTruthy()
    const { unmount } = render(StoryOverviewSide, { props: { ...engine, characterList, selected: { kind: 'relationship', index: pair?.index } } })
    expect(screen.getByRole('heading', { name: 'DESMOND and a character no longer in this story' })).toBeVisible()
    unmount()
    // D62: JETTA's captured journey with its name null.
    const i = analysis.journeys.findIndex((j) => j.id === jetta)
    const journeys = analysis.journeys.map((j, k) => (k === i ? { ...j, name: null } : j))
    render(StoryOverviewSide, { props: { ...engine, journeys: loaded(journeys), selected: { kind: 'journey', index: i } } })
    expect(screen.getByRole('heading', { name: 'A character no longer in this story' })).toBeVisible()
  })

  it('looks a name up by id, and gives null for a miss or a null name', () => {
    const name = namesById([{ id: 'a', name: 'MAYA' }, { id: 'b', name: null }])
    expect(name('a')).toBe('MAYA')
    expect(name('b')).toBeNull()
    expect(name('c')).toBeNull()
    expect(namesById([])('a')).toBeNull()
  })
})
