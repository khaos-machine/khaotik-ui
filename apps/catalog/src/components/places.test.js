import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/svelte'
import { createRawSnippet } from 'svelte'
import LocationHeadings from '@khaos-machine/khaotik-ui/components/svelte/LocationHeadings.svelte'
import ObjectDetail from '@khaos-machine/khaotik-ui/components/svelte/ObjectDetail.svelte'
import ObjectSide from '@khaos-machine/khaotik-ui/components/svelte/ObjectSide.svelte'
import ObjectTable from '@khaos-machine/khaotik-ui/components/svelte/ObjectTable.svelte'
import PlaceAnalysis from '@khaos-machine/khaotik-ui/components/svelte/PlaceAnalysis.svelte'
import PlaceDetail from '@khaos-machine/khaotik-ui/components/svelte/PlaceDetail.svelte'
import PlaceSide from '@khaos-machine/khaotik-ui/components/svelte/PlaceSide.svelte'
import PlaceTable from '@khaos-machine/khaotik-ui/components/svelte/PlaceTable.svelte'
import SubjectDesign from '@khaos-machine/khaotik-ui/components/svelte/SubjectDesign.svelte'
import places from '../data/places-destination.json'
import { analysis as engineAnalysis, objects as engineObjects } from '../engine-capture.js'

// Khaos App's Places and Objects panes, moved into the kit (catalog app-coverage plan, T4).
// Each is checked for what it reports and for its empty state; the host's models stay in the
// app. The headings cases are the app's, on the same read, reporting rather than writing.

/** @param {string} locationId @param {string} sceneId @param {number} lineNumber @param {string} lineText */
const occ = (locationId, sceneId, lineNumber, lineText) => ({ locationId, evidence: { sceneId, span: { lineNumber, lineText } } })
const CLUB_1 = occ('location_club', 'scene_3', 139, "INT. VOLSKI'S NIGHT CLUB - NIGHT")
const CLUB_2 = occ('location_club', 'scene_20', 600, 'INT. NIGHT CLUB - NIGHT')
const BAR = occ('location_bar', 'scene_9', 320, 'INT. CLUB BAR - NIGHT')
const BACK = occ('location_back', 'scene_11', 410, 'INT. BACK OF THE CLUB - NIGHT')
const MERGE = { state: 'merged', decisionSeq: 3, canonicalId: 'location_club', retiredId: 'location_nightclub', canonical: CLUB_1.evidence, retired: CLUB_2.evidence, inEffect: true }
const READ = { occurrences: [CLUB_1, BAR, BACK, CLUB_2], decisions: [MERGE] }
const loaded = { kind: 'loaded', read: READ }

/** @param {string} text */
const snippet = (text) => createRawSnippet(() => ({ render: () => `<p>${text}</p>` }))

describe('LocationHeadings', () => {
  it('lists this location’s headings and the heading merged into it', () => {
    render(LocationHeadings, { props: { read: loaded, locationId: 'location_club' } })
    const here = screen.getByRole('group', { name: 'Headings here' })
    expect(within(here).getAllByRole('button').map((b) => b.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      "INT. VOLSKI'S NIGHT CLUB - NIGHT Line 139",
      'INT. NIGHT CLUB - NIGHT Line 600',
    ])
    expect(screen.getByText('Merged into this place')).toBeInTheDocument()
    expect(screen.getByText(`Merged with “INT. VOLSKI'S NIGHT CLUB - NIGHT”`)).toBeInTheDocument()
  })

  it('keeps two headings apart only once both are chosen and it is confirmed, reporting both exactly as read', async () => {
    const onKeepApart = vi.fn(() => true)
    render(LocationHeadings, { props: { read: loaded, locationId: 'location_club', onKeepApart } })
    const act = screen.getByRole('button', { name: 'These are different places' })
    expect(act).toHaveAttribute('aria-disabled', 'true')
    await fireEvent.click(within(screen.getByRole('group', { name: 'Headings here' })).getByRole('button', { name: /VOLSKI/ }))
    await fireEvent.input(screen.getByLabelText('Filter other headings'), { target: { value: 'bar' } })
    const others = screen.getByRole('group', { name: 'Other headings' })
    expect(within(others).getAllByRole('button')).toHaveLength(1)
    await fireEvent.click(within(others).getByRole('button', { name: /CLUB BAR/ }))
    await fireEvent.click(act)
    expect(screen.getByText(/never merged automatically/)).toBeInTheDocument()
    expect(onKeepApart).not.toHaveBeenCalled()
    await fireEvent.click(screen.getByRole('button', { name: 'Keep apart' }))
    await vi.waitFor(() => expect(onKeepApart).toHaveBeenCalledWith(CLUB_1, BAR))
  })

  it('confirms a split, naming the heading, then reports the merge', async () => {
    const onSplit = vi.fn(() => true)
    render(LocationHeadings, { props: { read: loaded, locationId: 'location_club', onSplit } })
    await fireEvent.click(screen.getByRole('button', { name: 'Split INT. NIGHT CLUB - NIGHT' }))
    expect(screen.getByText(/This takes effect now/)).toBeInTheDocument()
    await fireEvent.click(screen.getByRole('button', { name: 'Split' }))
    await vi.waitFor(() => expect(onSplit).toHaveBeenCalledWith(MERGE))
  })

  it('says why the headings could not be read, in the engine’s words', () => {
    render(LocationHeadings, { props: { read: { kind: 'failed', message: 'NOT_V3: no committed v3 story state' } } })
    expect(screen.getByText('NOT_V3: no committed v3 story state')).toBeInTheDocument()
  })

  it('is empty for a place no heading resolves to', () => {
    render(LocationHeadings, { props: { read: { kind: 'loaded', read: { occurrences: [], decisions: [] } }, locationId: 'location_club' } })
    expect(screen.getByText('No headings')).toBeInTheDocument()
  })
})

describe('PlaceTable', () => {
  /** The header cells' text, in order. */
  const headerCells = () => screen.getAllByRole('columnheader').map((h) => h.textContent?.trim() ?? '')

  it('says when a story has no places', () => {
    render(PlaceTable, { props: { places: [] } })
    expect(screen.getByText('This story has no places.')).toBeInTheDocument()
  })

  // #121, Q1 "Drop never-sent columns": Engine sends no page count and no named-only count.
  // #139, D-7: nor a standing for a place, so An is drawn only when the host passes `standings`,
  // as CharacterTable draws Voice only with `readiness`.
  it('has exactly the Name and Sc columns without standings', () => {
    const { container } = render(PlaceTable, { props: { places: [{ id: 'l1', name: 'THE BRONX', scenes: 3 }] } })
    expect(headerCells()).toEqual(['Name', 'Sc'])
    expect(container.querySelector('.mark')).toBeNull()
  })

  it('has exactly the Name, Sc and An columns when the host passes standings, even an empty map', () => {
    render(PlaceTable, { props: { places: [], standings: {} } })
    expect(headerCells()).toEqual(['Name', 'Sc', 'An'])
  })

  it("marks each place's standing the host passes under An", () => {
    const { container } = render(PlaceTable, { props: { places: [{ id: 'l1', name: 'THE BRONX', scenes: 3 }], standings: { l1: { state: 'current' } } } })
    const row = /** @type {HTMLElement} */ (container.querySelector('[data-ui-id="story.places.row.l1"]'))
    const mark = within(row).getAllByRole('gridcell')[headerCells().indexOf('An')]?.querySelector('.mark')
    expect(mark?.getAttribute('data-state')).toBe('ready')
    expect(mark?.textContent?.trim()).toBe('Analysis current')
  })

  it('sorts by An, a place with no standing reading as blank', async () => {
    const places = [{ id: 'l1', name: 'THE BRONX', scenes: 3 }, { id: 'l2', name: 'AIRPORT', scenes: 1 }]
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
    const { container } = render(PlaceTable, { props: { places, standings: { l1: { state: 'current' } } } })
    height.mockRestore()
    const order = () => [...container.querySelectorAll('.table__body [data-ui-id^="story.places.row."]')].map((r) => r.getAttribute('data-ui-id')?.split('.').pop())
    await fireEvent.click(/** @type {HTMLElement} */ (screen.getByRole('columnheader', { name: 'An' }).querySelector('button')))
    expect(order()).toEqual(['l2', 'l1'])
    await fireEvent.click(/** @type {HTMLElement} */ (screen.getByRole('columnheader', { name: 'An' }).querySelector('button')))
    expect(order()).toEqual(['l1', 'l2'])
  })
})

// Engine's captured place analysis (`GET /v0/stories/{id}/analysis`, `places[]`), as sent:
// DESMOND'S APARTMENT, eleven scenes.
const apartment = /** @type {(typeof engineAnalysis.places)[number]} */ (engineAnalysis.places.find((p) => p.name === "DESMOND'S APARTMENT"))
/** @param {string} label */
const row = (label) => screen.getByRole('group', { name: label }).querySelector('.prop__value')?.textContent

describe('PlaceAnalysis', () => {
  it("draws the captured place's readings and Engine's facts (#80)", () => {
    render(PlaceAnalysis, { props: { analysis: apartment.analysis, madeBy: apartment.madeBy } })
    expect(screen.getByText('Story')).toBeInTheDocument()
    expect(screen.getByText('Mentions')).toBeInTheDocument()
    expect(row('Scenes')).toBe(String(apartment.analysis.facts.scenes.length))
    expect(row('Scenes')).toBe('11')
    expect(row('Interior or exterior')).toBe('INT 9 · EXT 1')
    expect(row('Time of day')).toBe('NIGHT 7 · DAY 4')
  })

  // D62: every captured place carries `facts`, so the record without them is the captured
  // apartment with `facts` removed.
  it('draws no Scenes row, rather than "Scenes 0", for an analysis with no facts', () => {
    const { facts: _, ...withoutFacts } = apartment.analysis
    render(PlaceAnalysis, { props: { analysis: withoutFacts, madeBy: apartment.madeBy } })
    expect(screen.getByText('Story')).toBeInTheDocument()
    for (const label of ['Scenes', 'Interior or exterior', 'Time of day']) expect(screen.queryByRole('group', { name: label })).toBeNull()
  })

  it("says who made it from Engine's madeBy: the model and provider, and no row Engine does not serve", () => {
    render(PlaceAnalysis, { props: { analysis: apartment.analysis, madeBy: apartment.madeBy } })
    const made = within(/** @type {HTMLElement} */ (document.querySelector('[data-ui-id="story.place.analysis.provenance"]')))
    expect(made.getByText('deepseek/deepseek-v4.1-flash · Fireworks')).toBeInTheDocument()
    for (const label of ['Process', 'Fingerprint']) expect(made.queryByText(label)).toBeNull()
    expect(made.queryByText(apartment.madeBy.run)).toBeNull()
  })

  it('draws no Made by section without madeBy, and no connections or engine checks Engine does not serve', () => {
    render(PlaceAnalysis, { props: { analysis: apartment.analysis } })
    expect(screen.getByText('Story')).toBeInTheDocument()
    expect(screen.queryByText('Made by')).toBeNull()
    expect(screen.queryByText('Connections')).toBeNull()
    expect(screen.queryByText('Engine checks')).toBeNull()
  })

  it("draws every captured place's analysis", () => {
    for (const entry of engineAnalysis.places) {
      const { unmount } = render(PlaceAnalysis, { props: { analysis: entry.analysis, madeBy: entry.madeBy } })
      expect(row('Scenes'), entry.name).toBe(String(entry.analysis.facts.scenes.length))
      unmount()
    }
  })

  it('draws nothing for an analysis in a shape the engine no longer writes', () => {
    const { container } = render(PlaceAnalysis, { props: { analysis: { profile: {} } } })
    expect(container.querySelector('.ui-place-analysis')).toBeNull()
  })
})

// Plan revision 5, A4 item 8: with the `/analysis` body's `places`, Connections are drawn again
// and each other place is named.
describe('PlaceAnalysis with the place list', () => {
  const placeName = (/** @type {string} */ id) => engineAnalysis.places.find((p) => p.id === id)?.name
  const RELATION = /** @type {Record<string, string>} */ ({ above: 'is above', inside: 'is inside' })
  const placeList = engineAnalysis.places

  it("draws each captured connection with both places' names (P1)", () => {
    let drawn = 0
    for (const entry of engineAnalysis.places.filter((p) => p.analysis.connections?.length)) {
      const { unmount } = render(PlaceAnalysis, { props: { analysis: entry.analysis, madeBy: entry.madeBy, placeList } })
      const section = within(/** @type {HTMLElement} */ (document.querySelector('[data-ui-id="story.place.analysis.connections"]')))
      for (const c of entry.analysis.connections) {
        expect(section.getAllByRole('group', { name: `${placeName(c.a)} ${RELATION[c.relation]} ${placeName(c.b)}` }).length, entry.name).toBeGreaterThan(0)
        drawn += 1
      }
      unmount()
    }
    expect(drawn).toBe(4)
  })

  it("names each captured other_place reading by its place (P2)", () => {
    render(PlaceAnalysis, { props: { analysis: apartment.analysis, madeBy: apartment.madeBy, placeList } })
    const ids = apartment.analysis.mentions.wordings.flatMap((w) => w.readings.filter((r) => r.reading === 'other_place').map((r) => r.location_id))
    expect(ids.length).toBeGreaterThan(0)
    for (const id of ids) expect(screen.getAllByText(/** @type {string} */ (placeName(id))).length).toBeGreaterThan(0)
  })

  // D62: the apartment's first captured connection with `decided_by: "mention"`.
  it('says a connection the mentions imply was decided by Mentions (P3)', () => {
    const analysis = { ...apartment.analysis, connections: [{ ...apartment.analysis.connections[0], decided_by: 'mention' }] }
    render(PlaceAnalysis, { props: { analysis, placeList } })
    expect(screen.getByText(`Mentions ${apartment.analysis.connections[0].probability.toFixed(2)}`)).toBeInTheDocument()
  })

  it('passes the place list through PlaceDetail', () => {
    render(PlaceDetail, { props: { place: { id: apartment.id, name: apartment.name }, detail: { kind: 'loaded', analysis: apartment.analysis, madeBy: apartment.madeBy }, placeList } })
    expect(document.querySelector('[data-ui-id="story.place.analysis.connections"]')).toBeTruthy()
  })
})

describe('PlaceDetail', () => {
  const place = { id: places.focus.id, name: "DESMOND'S APARTMENT", scene_count: 11 }

  it("reports the view chosen, and draws the place's cast from its graph context", async () => {
    const onview = vi.fn()
    render(PlaceDetail, { props: { place, detail: { kind: 'loaded', analysis: null, graphContext: places.focus.graphContext }, onview } })
    await fireEvent.click(screen.getByRole('radio', { name: 'Cast' }))
    expect(onview).toHaveBeenCalledWith('cast')
    const first = /** @type {{ name: string }} */ (places.focus.graphContext.characters[0])
    expect(screen.getByText(first.name)).toBeInTheDocument()
  })

  it("passes the read's madeBy to its analysis", () => {
    render(PlaceDetail, { props: { place: { id: apartment.id, name: apartment.name }, detail: { kind: 'loaded', analysis: apartment.analysis, madeBy: apartment.madeBy } } })
    const made = within(/** @type {HTMLElement} */ (document.querySelector('[data-ui-id="story.place.analysis.provenance"]')))
    expect(made.getByText('deepseek/deepseek-v4.1-flash · Fireworks')).toBeInTheDocument()
  })

  it('draws the analysis with no Made by section when the read carries no madeBy', () => {
    render(PlaceDetail, { props: { place: { id: apartment.id, name: apartment.name }, detail: { kind: 'loaded', analysis: apartment.analysis } } })
    expect(screen.getByText('Story')).toBeInTheDocument()
    expect(screen.queryByText('Made by')).toBeNull()
  })

  it('shows its headings on the Headings view', async () => {
    render(PlaceDetail, { props: { place: { id: 'location_club', name: 'THE CLUB' }, headings: loaded } })
    await fireEvent.click(screen.getByRole('radio', { name: 'Headings' }))
    expect(screen.getByRole('group', { name: 'Headings here' })).toBeInTheDocument()
  })

  it('is empty with no place selected', () => {
    render(PlaceDetail, { props: { place: null } })
    expect(screen.getByText('No place selected')).toBeInTheDocument()
  })
})

describe('ObjectTable', () => {
  // #128 (D-5): Engine's object Row draws Name, Sc, Mentions and Review; Named and Group are gone (Q1).
  it('draws exactly the Name, Sc, Mentions and Review columns over the captured rows', () => {
    render(ObjectTable, { props: { objects: engineObjects.objects } })
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent?.trim())).toEqual(['Name', 'Sc', 'Mentions', 'Review'])
  })
})

describe('ObjectDetail', () => {
  it("lists the scenes the object's item names, and reports the view chosen", async () => {
    const onview = vi.fn()
    const object = { id: 'o1', name: 'phone', scenes: [{ id: 's2', index: 1, heading: 'INT. TWO' }] }
    render(ObjectDetail, { props: { object, onview } })
    expect(within(screen.getByRole('grid', { name: 'Scenes with phone' })).getByText('INT. TWO')).toBeInTheDocument()
    await fireEvent.click(screen.getByRole('radio', { name: 'Images' }))
    expect(onview).toHaveBeenCalledWith('images')
  })

  it('says the object is in no scene when its item lists none, and names a scene without a heading by its id', () => {
    const { unmount } = render(ObjectDetail, { props: { object: { id: 'o1', name: 'phone' } } })
    expect(screen.getByText('The engine places phone in no scene.')).toBeInTheDocument()
    unmount()
    render(ObjectDetail, { props: { object: { id: 'o1', name: 'phone', scenes: [{ id: 's2', index: 1 }] } } })
    expect(within(screen.getByRole('grid', { name: 'Scenes with phone' })).getByText('s2')).toBeInTheDocument()
  })

  it('is empty with no object selected', () => {
    render(ObjectDetail, { props: { object: null } })
    expect(screen.getByText('No object selected')).toBeInTheDocument()
  })
})

describe('SubjectDesign', () => {
  it('opens the designer from the chosen sheet and from its action', async () => {
    const ondesign = vi.fn()
    render(SubjectDesign, { props: { kind: 'location', name: 'LOFT', design: { kind: 'chosen', image: { url: 'data:image/png;base64,' } }, ondesign } })
    await fireEvent.click(screen.getByRole('button', { name: 'LOFT selected reference sheet' }))
    await fireEvent.click(screen.getByRole('button', { name: 'Edit place design…' }))
    expect(ondesign).toHaveBeenCalledTimes(2)
  })

  it('says where the design stands', () => {
    render(SubjectDesign, { props: { kind: 'object', design: { kind: 'awaiting' }, activity: 'Drawing 2 of 4…' } })
    expect(screen.getByText('Designs awaiting selection')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Drawing 2 of 4…')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('says why the artwork could not be read', () => {
    render(SubjectDesign, { props: { kind: 'object', design: { kind: 'chosen', image: { url: '', error: 'NOT_FOUND' } } } })
    expect(screen.getByRole('alert')).toHaveTextContent('NOT_FOUND')
  })

  it('is not designed yet, with no design chosen', () => {
    render(SubjectDesign, { props: { kind: 'location', design: { kind: 'none' } } })
    expect(screen.getByText('Not designed')).toBeInTheDocument()
    expect(screen.getByText('No place design chosen')).toBeInTheDocument()
  })
})

describe('PlaceSide and ObjectSide', () => {
  it("put the host's identity section after the design, and the drafted direction after it", () => {
    render(PlaceSide, { props: { selected: true, name: 'LOFT', identity: snippet('the identity'), direction: { spatialDescription: 'A loft over a garage.', lighting: 'North light', fixedFeatures: ['skylight'] } } })
    expect(screen.getByRole('region', { name: 'Place design' })).toBeInTheDocument()
    expect(screen.getByText('the identity')).toBeInTheDocument()
    expect(screen.getByText('A loft over a garage.')).toBeInTheDocument()
    expect(screen.getByText('skylight')).toBeInTheDocument()
  })

  it("name the object's design and its materials", () => {
    render(ObjectSide, { props: { selected: true, name: 'tote', direction: { form: 'A canvas tote.', materials: 'canvas' } } })
    expect(screen.getByRole('region', { name: 'Object design' })).toBeInTheDocument()
    expect(screen.getByText('canvas')).toBeInTheDocument()
  })

  it('are empty with nothing selected', () => {
    const { container } = render(PlaceSide, { props: { selected: false } })
    expect(container.textContent?.trim()).toBe('')
  })
})
