import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import { createRawSnippet } from 'svelte'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import PropertyRow from '@khaos-machine/khaotik-ui/components/svelte/PropertyRow.svelte'
import InspectorSection from '@khaos-machine/khaotik-ui/components/svelte/InspectorSection.svelte'

// PropertyRow and InspectorSection (data-layer plan K6; audit §3.12). The inspector's
// two parts: a label-value row that never wraps, with an optional source column, and a
// named, collapsible section with an optional count.

const LONG = 'INT. DESMOND’S APARTMENT - NIGHT, the living room with the late movie still running'

describe('PropertyRow', () => {
  it('a long value\'s full text is its tooltip and the row\'s accessible description', () => {
    render(PropertyRow, { props: { label: 'Scene', value: LONG } })
    const value = screen.getByText(LONG)
    expect(value).toHaveClass('prop__value')
    expect(value).toHaveAttribute('title', LONG)
    expect(screen.getByRole('group', { name: 'Scene' })).toHaveAccessibleDescription(LONG)
  })

  it('a long label\'s full text is its tooltip and stays the row\'s accessible name (#130)', () => {
    const name = 'stunning diamond engagement ring'
    render(PropertyRow, { props: { label: name, value: 1 } })
    const label = screen.getByText(name)
    expect(label).toHaveClass('prop__label')
    expect(label).toHaveAttribute('title', name)
    expect(screen.getByRole('group', { name })).toBeInTheDocument()
  })

  // Source reads, not renders: jsdom resolves no stylesheets, so a rendered assertion
  // passes whether these rules exist or not (RULES.md, "Testing and delivery").
  // Comments are stripped first in case one names a property under test.
  const rule = (selector) => {
    const source = readFileSync(
      join(import.meta.dirname, '../../../..', 'components/svelte/PropertyRow.svelte'),
      'utf8',
    )
    const m = source.match(new RegExp(`\\.${selector}\\s*\\{([^}]*)\\}`))
    return (m ? m[1] : '').replace(/\/\*[\s\S]*?\*\//g, '')
  }

  it.each(['prop__value', 'prop__label'])('.%s truncates on one line with an ellipsis (#130)', (selector) => {
    const body = rule(selector)
    expect(body).toMatch(/white-space:\s*nowrap/)
    expect(body).toMatch(/overflow:\s*hidden/)
    expect(body).toMatch(/text-overflow:\s*ellipsis/)
  })

  it('the label keeps its tooltip when a control takes the value\'s place (#130)', () => {
    const control = createRawSnippet(() => ({ render: () => '<input aria-label="Co-appearance weight" value="2" />' }))
    render(PropertyRow, { props: { label: 'Co-appearance weight', children: control } })
    expect(screen.getByText('Co-appearance weight')).toHaveAttribute('title', 'Co-appearance weight')
  })

  it('renders its source column only when a source is given', () => {
    const { container, unmount } = render(PropertyRow, { props: { label: 'Voice', value: 'Desmond', source: 'cast' } })
    expect(container.querySelector('.prop__source')).toHaveTextContent('cast')
    unmount()
    const again = render(PropertyRow, { props: { label: 'Voice', value: 'Desmond' } })
    expect(again.container.querySelector('.prop__source')).toBeNull()
  })

  it('draws a control in place of the value when one is given', () => {
    const control = createRawSnippet(() => ({ render: () => '<input aria-label="Temperature" value="0.9" />' }))
    render(PropertyRow, { props: { label: 'Temperature', children: control } })
    expect(screen.getByRole('textbox', { name: 'Temperature' })).toBeInTheDocument()
  })
})

describe('InspectorSection', () => {
  const body = createRawSnippet(() => ({ render: () => '<p>Section body</p>' }))

  it('names itself, shows its count and its body when open', () => {
    render(InspectorSection, { props: { title: 'Aliases', count: 3, children: body } })
    const toggle = screen.getByRole('button', { name: /Aliases/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(toggle).toHaveTextContent('3')
    expect(screen.getByRole('region', { name: 'Aliases' })).toHaveTextContent('Section body')
  })

  it('reports its collapsed state to the host and hides the body when collapsed', async () => {
    const oncollapse = vi.fn()
    render(InspectorSection, { props: { title: 'Aliases', children: body, oncollapse } })
    await fireEvent.click(screen.getByRole('button', { name: /Aliases/ }))
    expect(oncollapse).toHaveBeenCalledWith(true)
    expect(screen.queryByText('Section body')).toBeNull()
  })

  it('opens collapsed when the host says so, and reports opening', async () => {
    const oncollapse = vi.fn()
    render(InspectorSection, { props: { title: 'Provenance', collapsed: true, children: body, oncollapse } })
    expect(screen.queryByText('Section body')).toBeNull()
    await fireEvent.click(screen.getByRole('button', { name: /Provenance/ }))
    expect(oncollapse).toHaveBeenCalledWith(false)
    expect(screen.getByText('Section body')).toBeInTheDocument()
  })

  it('renders no count when none is given', () => {
    const { container } = render(InspectorSection, { props: { title: 'Profile', children: body } })
    expect(container.querySelector('.section__count')).toBeNull()
  })
})
