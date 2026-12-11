import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/svelte'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import DataTable from '@khaos-machine/khaotik-ui/components/svelte/DataTable.svelte'

const source = (name) => readFileSync(join(import.meta.dirname, '../../../../components/svelte', name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const rows = Array.from({ length: 1000 }, (_, i) => ({ id: String(i), name: `Line ${i}` }))
const columns = [{ key: 'name', label: 'Name', width: '1fr', value: (row) => row.name }]

function pointer(coarse) {
  const media = Object.assign(new EventTarget(), { matches: coarse, media: '(pointer: coarse)' })
  vi.stubGlobal('matchMedia', () => media)
  return (matches) => {
    media.matches = matches
    media.dispatchEvent(new Event('change'))
  }
}
afterEach(() => vi.unstubAllGlobals())

describe('C1 effective geometry (#174)', () => {
  it.each([false, true])('uses the same fine/coarse row height for CSS, window, offsets, total and PageDown (%s)', async (coarse) => {
    pointer(coarse)
    const h = coarse ? 32 : 24
    const onselect = vi.fn()
    const { container } = render(DataTable, { props: { rows, columns, selected: '0', onselect, viewportHeight: 320, overscan: 0, pinned: [{ id: 'narrator', name: 'Narrator' }] } })
    expect(screen.getByRole('grid').style.getPropertyValue('--table-row')).toBe(`${h}px`)
    expect(container.querySelector('.table__spacer')).toHaveStyle({ height: `${1000 * h}px` })
    expect(container.querySelectorAll('[data-item]')).toHaveLength(Math.ceil(320 / h))
    const body = container.querySelector('[data-body]')
    body.scrollTop = 100 * h
    await fireEvent.scroll(body)
    expect(container.querySelector('[data-item]')).toHaveAttribute('data-item', '100')
    expect(container.querySelector('.table__window')).toHaveStyle({ transform: `translateY(${100 * h}px)` })
    await fireEvent.keyDown(screen.getByRole('grid'), { key: 'PageDown' })
    expect(onselect).toHaveBeenLastCalledWith(String(Math.floor(320 / h) - 1))
    expect(container.querySelector('[data-pinned]')).toHaveAttribute('aria-rowindex', '1')
  })

  it('updates geometry when the pointer changes, retaining an explicitly taller image row', async () => {
    const change = pointer(false)
    const { container, rerender } = render(DataTable, { props: { rows, columns, viewportHeight: 320, overscan: 0 } })
    const body = container.querySelector('[data-body]')
    change(true)
    await fireEvent.scroll(body)
    expect(screen.getByRole('grid').style.getPropertyValue('--table-row')).toBe('32px')
    expect(container.querySelector('.table__spacer')).toHaveStyle({ height: '32000px' })
    expect(container.querySelectorAll('[data-item]')).toHaveLength(10)
    change(false)
    await fireEvent.scroll(body)
    expect(screen.getByRole('grid').style.getPropertyValue('--table-row')).toBe('24px')
    expect(container.querySelector('.table__spacer')).toHaveStyle({ height: '24000px' })
    expect(container.querySelectorAll('[data-item]')).toHaveLength(14)
    await rerender({ rowHeight: 48 })
    expect(screen.getByRole('grid').style.getPropertyValue('--table-row')).toBe('48px')
    change(false)
    await fireEvent.scroll(screen.getByRole('grid').querySelector('[data-body]'))
    expect(screen.getByRole('grid').style.getPropertyValue('--table-row')).toBe('48px')
  })

  it('estimates wrapped offscreen rows with coarse geometry, not 24px', () => {
    pointer(true)
    const { container } = render(DataTable, { props: { rows, columns, viewportHeight: 320, wrap: true, overscan: 0 } })
    expect(container.querySelector('.table__spacer')).toHaveStyle({ height: '32000px' })
    expect(container.querySelectorAll('[data-item]')).toHaveLength(10)
  })

  it('PropertyRow keeps fine minimum24 and has a coarse minimum32 rule', () => {
    const css = source('PropertyRow.svelte').split('<style>')[1]
    expect(css).toMatch(/\.prop\s*\{[^}]*min-height:\s*24px/)
    expect(css).toMatch(/@media\s*\(pointer:\s*coarse\)\s*\{\s*\.prop\s*\{[^}]*min-height:\s*32px/)
  })

  it.each(['BarChart.svelte', 'MeasureTable.svelte', 'TimeChart.svelte', 'ModelsPane.svelte', 'PictureTimingReview.svelte'])('%s has a coarse table-row minimum without shrinking taller content', (name) => {
    expect(source(name).split('<style>')[1]).toMatch(/@media\s*\(pointer:\s*coarse\)\s*\{[^}]*\btr\s*\{[^}]*height:\s*32px/)
  })

  it('the decorative busy glyph cannot push a full-cell button below its clipped cell', () => {
    const css = source('DataTable.svelte').split('<style>')[1]
    expect(css).toMatch(/\.table__busy\s*\{[^}]*position:\s*absolute/)
    expect(css).toMatch(/\.table__busy\s*\{[^}]*pointer-events:\s*none/)
  })

  it('cell glyph controls fill the cell rather than inheriting standalone 28px controls', () => {
    const css = source('DataTable.svelte').split('<style>')[1]
    expect(css).toMatch(/\.table__cell[^{}]*:has\([^}]*button[^}]*\)\s*\{[^}]*padding:\s*0/)
    expect(css).toMatch(/\.table__cell\s*:global\(button\)\s*\{[^}]*width:\s*100%[^}]*height:\s*100%/)
    // The table ancestor must beat Button's scoped class + data-variant rule, not just a native button.
    expect(css).toMatch(/\.table\s+\.table__cell\s*:global\(button\)\s*\{[^}]*height:\s*100%/)
    // Rounded standalone corners leave part of the rectangular cell without a hit target.
    expect(css).toMatch(/\.table\s+\.table__cell\s*:global\(button\)\s*\{[^}]*border-radius:\s*0/)
  })
})
