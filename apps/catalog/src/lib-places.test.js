import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/svelte'
import { objectRows, placeRows } from '@khaos-machine/khaotik-ui/components/svelte/lib/places.js'
import ObjectTable from '@khaos-machine/khaotik-ui/components/svelte/ObjectTable.svelte'
import PlaceDetail from '@khaos-machine/khaotik-ui/components/svelte/PlaceDetail.svelte'
import PlaceTable from '@khaos-machine/khaotik-ui/components/svelte/PlaceTable.svelte'
import { locationItems, locations, missingPaths, recorder } from './engine-capture.js'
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

describe('the object rows', () => {
  it('an object says when it is a group, or which group it belongs to, by name', () => {
    const objects = [
      { id: 'o1', name: 'glasses', scene_count: 2, identityKind: 'group', members: ['o2', 'o3'] },
      { id: 'o2', name: 'red glass', scene_count: 1, memberOf: ['o1'] },
      { id: 'o3', name: 'phone', scene_count: 3 },
    ]
    expect(objectRows(objects).map((r) => [r.name, r.scenes, r.group])).toEqual([
      ['glasses', 2, 'group of 2'],
      ['red glass', 1, 'one of glasses'],
      ['phone', 3, ''],
    ])
  })
})
