import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/svelte'
import { objectRows, placeRows, reviewLabel } from '@khaos-machine/khaotik-ui/components/svelte/lib/places.js'
import ObjectDetail from '@khaos-machine/khaotik-ui/components/svelte/ObjectDetail.svelte'
import ObjectTable from '@khaos-machine/khaotik-ui/components/svelte/ObjectTable.svelte'
import PlaceDetail from '@khaos-machine/khaotik-ui/components/svelte/PlaceDetail.svelte'
import PlaceTable from '@khaos-machine/khaotik-ui/components/svelte/PlaceTable.svelte'
import { locationItems, locations, missingPaths, objectItems, objects, recorder } from './engine-capture.js'
import { ENGINE_OPTIONAL } from './engine-optional.js'

// Khaos Engine's `GET /v0/stories/{id}/locations` Rows (engine-v0/locations.json) and each
// place's `GET /v0/stories/{id}/locations/{id}` item (engine-v0/location-items.json), as sent
// (Engine contract plan, B4).
const rows = locations.locations
const items = locationItems

// The captured place compared with khaosd's fixture (plan B4, F3): the one Row named
// "Desmond's Apartment", compared without regard to case.
const apartments = rows.filter((r) => r.name.toLowerCase() === "desmond's apartment")
const apartment = /** @type {(typeof items)[number]} */ (items.find((i) => i.id === apartments[0]?.id))

/** The cell text of every body row, by column label. @param {number} count */
function tableCells(count) {
  const headers = screen.getAllByRole('columnheader').map((h) => h.textContent?.trim() ?? '')
  const body = screen.getAllByRole('row').map((r) => within(r).queryAllByRole('gridcell').map((c) => c.textContent?.trim() ?? '')).filter((c) => c.length)
  expect(body).toHaveLength(count)
  return body.map((cells) => Object.fromEntries(headers.map((h, i) => [h, cells[i]])))
}

/** Renders PlaceTable over `places` with room for every row: jsdom lays nothing out. @param {readonly unknown[]} places */
function renderTable(places) {
  const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(Math.max(places.length, 1) * 40)
  try {
    render(PlaceTable, { props: { places } })
  } finally {
    height.mockRestore()
  }
}

/** Renders ObjectTable over `objects` with room for every row. @param {readonly unknown[]} rows */
function renderObjectTable(rows) {
  const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(Math.max(rows.length, 1) * 40)
  try {
    render(ObjectTable, { props: { objects: rows } })
  } finally {
    height.mockRestore()
  }
}

describe("placeRows reads Engine's location rows", () => {
  it('reads only keys the captured location rows hold', () => {
    const read = recorder()
    placeRows(rows.map((r) => read.wrap(r)))
    // The empty-input guard: a run over nothing records nothing and would pass vacuously.
    expect(rows.length).toBeGreaterThan(0)
    expect(read.paths.size).toBeGreaterThan(0)
    expect(missingPaths(rows, read.paths, 'locations.locations[]', ENGINE_OPTIONAL)).toEqual([])
  })

  it("carries each row's id, name and Engine's scenes count", () => {
    expect(placeRows(rows)).toEqual(rows.map((r) => ({ id: r.id, name: r.name, scenes: r.scenes, origin: '' })))
  })

  // #121, Q1 "Drop never-sent columns": Engine sends no page count and no named-only count.
  it('carries no pages or named key on any captured row', () => {
    for (const r of placeRows(rows)) {
      expect(r, r.id).not.toHaveProperty('pages')
      expect(r, r.id).not.toHaveProperty('named')
    }
  })

  // D75: a count Engine did not send is unknown, not zero. A real 0 stays 0.
  it('keeps an absent scenes count null rather than inventing 0, and a real 0 as 0', () => {
    const { scenes: _s, ...uncounted } = /** @type {(typeof rows)[number]} */ (rows[0])
    expect(placeRows([uncounted])[0]?.scenes).toBeNull()
    expect(placeRows([{ ...uncounted, scenes: 0 }])[0]?.scenes).toBe(0)
  })

  it("never reads khaosd's scene_count, page_count, mentionedSceneIds or origin", () => {
    const [row] = placeRows([{ id: 'l1', name: 'THE BRONX', scenes: 3, scene_count: 9, page_count: 2.5, mentionedSceneIds: ['s1'], origin: 'parsed' }])
    expect(row).toEqual({ id: 'l1', name: 'THE BRONX', scenes: 3, origin: '' })
  })
})

describe("PlaceTable draws Engine's location rows", () => {
  it("shows Engine's scenes under Sc for every captured row, and no Pages or Named column", () => {
    renderTable(rows)
    const shown = tableCells(rows.length)
    for (const r of rows) {
      const cells = shown.find((c) => c.Name === r.name)
      expect(cells?.Sc, r.id).toBe(String(r.scenes))
      expect(cells, r.id).not.toHaveProperty('Pages')
      expect(cells, r.id).not.toHaveProperty('Named')
    }
  })

  it('shows a missing scenes count as a blank cell, not 0', () => {
    const { scenes: _s, ...uncounted } = /** @type {(typeof rows)[number]} */ (rows[0])
    renderTable([uncounted])
    expect(tableCells(1)[0]?.Sc).toBe('')
  })
})

describe("PlaceDetail reads Engine's location item", () => {
  it('reads only keys the captured location items hold, over every item', async () => {
    const read = recorder()
    let rendered = 0
    for (const item of items) {
      const place = read.wrap(item)
      const { unmount } = render(PlaceDetail, { props: { place, detail: { kind: 'loaded', analysis: null, graphContext: place.graph_context } } })
      await fireEvent.click(screen.getByRole('radio', { name: 'Cast' }))
      rendered += 1
      unmount()
    }
    // The empty-input guard.
    expect(rendered).toBeGreaterThan(0)
    expect(read.paths.size).toBeGreaterThan(0)
    expect([...read.paths]).toContain('graph_context.characters')
    expect(missingPaths(items, read.paths, 'location-items[]', ENGINE_OPTIONAL)).toEqual([])
  })

  // A guard (plan B4, F1): PlaceDetail already draws `detail.graphContext`. Engine sends the list
  // most scenes first, then by name, and the kit's sort is stable by frequency alone.
  it("draws the cast bars from the captured item's graph_context.characters, less unnamed entries, in Engine's order", async () => {
    expect(apartments).toHaveLength(1)
    const expected = apartment.graph_context.characters.filter((c) => c.name !== '')
    expect(expected.length).toBeGreaterThan(1)
    render(PlaceDetail, { props: { place: apartment, detail: { kind: 'loaded', analysis: null, graphContext: apartment.graph_context } } })
    await fireEvent.click(screen.getByRole('radio', { name: 'Cast' }))
    const drawn = [...document.querySelectorAll('.barchart__row')].map((r) => [r.querySelector('th')?.textContent?.trim(), r.querySelector('.barchart__value')?.textContent?.trim()])
    expect(drawn).toEqual(expected.map((c) => [c.name, String(c.frequency)]))
  })
})

// Frame §2b: Engine serves no heading decisions and no place builder, so without the host's read
// neither view is offered (plan B4, "Hidden").
describe('PlaceDetail hides what Engine does not serve', () => {
  it('offers no Headings or Areas view when the host passes no headings or areas read', () => {
    render(PlaceDetail, { props: { place: apartment } })
    const views = screen.getAllByRole('radio').map((r) => r.getAttribute('value'))
    expect(views).toEqual(['analysis', 'cast', 'images'])
  })

  it('offers the Headings view only with a headings read, and the Areas view only with an areas read', () => {
    const { unmount } = render(PlaceDetail, { props: { place: apartment, headings: { kind: 'loading' } } })
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('value'))).toEqual(['analysis', 'cast', 'headings', 'images'])
    unmount()
    render(PlaceDetail, { props: { place: apartment, areas: { kind: 'loading' } } })
    expect(screen.getAllByRole('radio').map((r) => r.getAttribute('value'))).toEqual(['analysis', 'cast', 'images', 'areas'])
  })

  it('draws each offered view when it is chosen', async () => {
    render(PlaceDetail, { props: { place: apartment, headings: { kind: 'loading' }, areas: { kind: 'loading' } } })
    await fireEvent.click(screen.getByRole('radio', { name: 'Headings' }))
    expect(screen.getByText('Reading the headings…')).toBeInTheDocument()
    await fireEvent.click(screen.getByRole('radio', { name: 'Images' }))
    expect(screen.getByText('Reading images…')).toBeInTheDocument()
    await fireEvent.click(screen.getByRole('radio', { name: 'Areas' }))
    expect(screen.getByText('Reading the areas…')).toBeInTheDocument()
  })

  it('draws the Analysis view when the chosen Headings view is no longer offered', async () => {
    const { rerender } = render(PlaceDetail, { props: { place: apartment, headings: { kind: 'loading' } } })
    await fireEvent.click(screen.getByRole('radio', { name: 'Headings' }))
    expect(screen.getByRole('radio', { name: 'Headings' })).toBeChecked()
    await rerender({ headings: undefined })
    expect(screen.getByRole('radio', { name: 'Analysis' })).toBeChecked()
    expect(screen.getByText('Not analysed yet')).toBeInTheDocument()
  })
})

// The data layer's Objects section (data-layer plan A5; audit §1.8). Moved from Khaos App with
// its assertions intact (catalog app-coverage plan, T4).

describe('Objects, empty', () => {
  it('says it is empty instead of rendering nothing (0 on B4P, audit §1.8)', () => {
    render(ObjectTable, { props: { objects: [], selected: '', filter: '', onselect: () => {} } })
    expect(screen.getByText('This story has no objects.')).toBeInTheDocument()
  })
})

// Khaos Engine's `GET /v0/stories/{id}/objects` Rows (engine-v0/objects.json) and each object's
// `GET /v0/stories/{id}/objects/{objectId}` item (engine-v0/object-items.json), as sent (Engine
// contract plan, B5, as amended for #128).
const objectRecords = objects.objects
const objectItemList = objectItems
/** A captured Row, the illustrative rows' base (D62). */
const objectRecord = /** @type {(typeof objectRecords)[number]} */ (objectRecords[0])

describe("objectRows reads Engine's object rows", () => {
  it('reads only keys the captured object rows hold, mentions and status among them', () => {
    const read = recorder()
    objectRows(objectRecords.map((r) => read.wrap(r)))
    // The empty-input guard: a run over nothing records nothing and would pass vacuously.
    expect(objectRecords.length).toBeGreaterThan(0)
    expect(read.paths.size).toBeGreaterThan(0)
    expect([...read.paths]).toEqual(expect.arrayContaining(['mentions', 'status']))
    expect(missingPaths(objectRecords, read.paths, 'objects.objects[]', ENGINE_OPTIONAL)).toEqual([])
  })

  it("carries each row's id, name, scenes, mentions and status as Engine sent them", () => {
    expect(objectRows(objectRecords)).toEqual(objectRecords.map((r) => ({ id: r.id, name: r.name, scenes: r.scenes, mentions: r.mentions, status: r.status })))
  })

  // #128, Q1 "Drop never-sent columns": Engine's Row carries no named count and no group.
  it('carries no named or group key on any captured row', () => {
    for (const r of objectRows(objectRecords)) {
      expect(r, r.id).not.toHaveProperty('named')
      expect(r, r.id).not.toHaveProperty('group')
    }
  })

  // D75: a count Engine did not send is unknown, not zero. A real 0 stays 0.
  it('keeps an absent scenes or mentions count null rather than inventing 0, and a real 0 as 0', () => {
    const { scenes: _s, mentions: _m, ...uncounted } = objectRecord
    expect(objectRows([uncounted])[0]).toMatchObject({ scenes: null, mentions: null })
    expect(objectRows([{ ...uncounted, scenes: 0, mentions: 0 }])[0]).toMatchObject({ scenes: 0, mentions: 0 })
  })

  it("never reads khaosd's scene_count, mentionedSceneIds, identityKind, members or memberOf", () => {
    const [row] = objectRows([{ id: 'o1', name: 'glasses', scenes: 2, mentions: 3, status: 'bound', scene_count: 9, mentionedSceneIds: ['s1'], identityKind: 'group', members: ['o2'], memberOf: ['o3'] }])
    expect(row).toEqual({ id: 'o1', name: 'glasses', scenes: 2, mentions: 3, status: 'bound' })
  })

  // The Sc label (plan B5): the Row's `scenes` is the number of scenes the object's item lists,
  // the same measure as the scenes it appears in, so the column keeps "Sc".
  it("counts under scenes exactly the scenes the object's item lists, for every captured object", () => {
    expect(objectItemList).toHaveLength(objectRecords.length)
    for (const r of objectRecords) {
      expect(objectItemList.find((i) => i.id === r.id)?.scenes.length, r.id).toBe(r.scenes)
    }
  })
})

// D-5 (#128): the Review words, plain text.
describe('reviewLabel says a review status in words', () => {
  it.each([
    ['pending', 'Awaiting review'],
    ['bound', 'Accepted'],
    ['refused', 'Not an object'],
    ['unresolved', 'Left unresolved'],
  ])('%s is "%s"', (status, words) => {
    expect(reviewLabel(status)).toBe(words)
  })

  it('shows any other string as sent, Object.prototype names included', () => {
    expect(reviewLabel('deferred')).toBe('deferred')
    expect(reviewLabel('toString')).toBe('toString')
    expect(reviewLabel('constructor')).toBe('constructor')
  })

  it('is blank for an absent status or one that is not a string', () => {
    expect(reviewLabel(undefined)).toBe('')
    expect(reviewLabel(null)).toBe('')
    expect(reviewLabel(3)).toBe('')
  })
})

describe("ObjectTable draws Engine's object rows", () => {
  it("shows Engine's scenes under Sc, its mentions under Mentions and \"Awaiting review\" for every captured row", () => {
    renderObjectTable(objectRecords)
    const shown = tableCells(objectRecords.length)
    for (const r of objectRecords) {
      const cells = shown.find((c) => c.Name === r.name)
      expect(cells?.Sc, r.id).toBe(String(r.scenes))
      expect(cells?.Mentions, r.id).toBe(String(r.mentions))
      expect(cells?.Review, r.id).toBe('Awaiting review')
      expect(cells, r.id).not.toHaveProperty('Named')
      expect(cells, r.id).not.toHaveProperty('Group')
    }
  })

  it('shows a missing scenes or mentions count as a blank cell, not 0', () => {
    const { scenes: _s, mentions: _m, ...uncounted } = objectRecord
    renderObjectTable([uncounted])
    expect(tableCells(1)[0]).toMatchObject({ Sc: '', Mentions: '' })
  })

  // ILLUSTRATIVE (D62): every captured row is `pending`, so the other states are captured rows
  // with only `status` replaced or removed.
  it('words every other status, shows an unknown one as sent, and leaves an absent or non-string one blank', () => {
    const { status: _st, ...unreviewed } = objectRecord
    const states = [
      ['bound', 'Accepted'],
      ['refused', 'Not an object'],
      ['unresolved', 'Left unresolved'],
      ['deferred', 'deferred'],
      ['toString', 'toString'],
      [3, ''],
    ]
    const rows = [...states.map(([status], i) => ({ ...objectRecord, id: `${objectRecord.id}-${i}`, name: `${objectRecord.name} ${i}`, status })), { ...unreviewed, id: `${objectRecord.id}-absent`, name: `${objectRecord.name} absent` }]
    renderObjectTable(rows)
    const shown = tableCells(rows.length)
    expect(shown.map((c) => c.Review)).toEqual([...states.map(([, words]) => words), ''])
  })
})

describe("ObjectDetail reads Engine's object item", () => {
  it('reads only keys the captured object items hold, over every item', () => {
    const read = recorder()
    let rendered = 0
    for (const item of objectItemList) {
      const { unmount } = render(ObjectDetail, { props: { object: read.wrap(item) } })
      rendered += 1
      unmount()
    }
    // The empty-input guard.
    expect(rendered).toBeGreaterThan(0)
    expect(read.paths.size).toBeGreaterThan(0)
    expect([...read.paths]).toContain('scenes[].heading')
    expect(missingPaths(objectItemList, read.paths, 'object-items[]', ENGINE_OPTIONAL)).toEqual([])
  })

  it("lists the item's scenes by number and heading, in Engine's order, each once", () => {
    const item = /** @type {(typeof objectItemList)[number]} */ (objectItemList.reduce((most, i) => (i.scenes.length > most.scenes.length ? i : most)))
    expect(item.appearances.length).toBeGreaterThan(item.scenes.length)
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(item.appearances.length * 40)
    try {
      render(ObjectDetail, { props: { object: item } })
    } finally {
      height.mockRestore()
    }
    const grid = screen.getByRole('grid', { name: `Scenes with ${item.name}` })
    const shown = within(grid).getAllByRole('row').map((r) => within(r).queryAllByRole('gridcell').map((c) => c.textContent?.trim() ?? '')).filter((c) => c.length)
    expect(shown).toEqual(item.scenes.map((s) => [String(s.index + 1), s.heading]))
  })
})
