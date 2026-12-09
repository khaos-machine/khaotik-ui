import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/svelte'
import { createRawSnippet } from 'svelte'
import fs from 'node:fs'
import path from 'node:path'
import Toolbar from '@khaos-machine/khaotik-ui/components/svelte/Toolbar.svelte'

// Toolbar (data-layer plan K4; audit §1.4, §4.1). The window's one bar: a title, the
// workspace switcher, buttons bound to commands, the filter field, the pane toggles and
// a drag region. Commands are props, the same shape CommandPalette takes; the toolbar
// runs nothing itself, it asks the host with the command's id.

const modes = [
  { value: 'story', label: 'Story' },
  { value: 'review', label: 'Review' },
]
const commands = [
  { id: 'character.cast', label: 'Cast voice', icon: 'microphone' },
  { id: 'scene.read', label: 'Read scene', icon: 'play', disabledReason: 'DESMOND has no voice' },
]
const panes = [
  { id: 'source', label: 'Source list', icon: 'sidebar-simple', shown: true },
  { id: 'inspector', label: 'Inspector', icon: 'sidebar', shown: false },
]

const base = { title: 'BROKEN IN 4 PLACES', modes, mode: 'story', commands, panes, width: 1200 }

describe('command buttons', () => {
  it('a disabled button carries its reason as its accessible description and does not run', async () => {
    const onrun = vi.fn()
    render(Toolbar, { props: { ...base, onrun } })
    const read = screen.getByRole('button', { name: 'Read scene' })
    expect(read).toHaveAttribute('aria-disabled', 'true')
    expect(read).toHaveAccessibleDescription('DESMOND has no voice')
    await fireEvent.click(read)
    expect(onrun).not.toHaveBeenCalled()
  })

  it('an enabled button asks the host to run its command by id', async () => {
    const onrun = vi.fn()
    render(Toolbar, { props: { ...base, onrun } })
    const cast = screen.getByRole('button', { name: 'Cast voice' })
    expect(cast).not.toHaveAttribute('aria-disabled')
    expect(cast).toHaveAttribute('data-command', 'character.cast')
    await fireEvent.click(cast)
    expect(onrun).toHaveBeenCalledWith('character.cast')
  })
})

describe('the drag region', () => {
  it('holds the title and no interactive element', () => {
    const { container } = render(Toolbar, { props: base })
    const regions = container.querySelectorAll('[data-tauri-drag-region]')
    expect(regions.length).toBeGreaterThan(0)
    for (const region of regions) {
      expect(region.querySelector('button, input, select, a, [tabindex]')).toBeNull()
    }
    expect(screen.getByRole('heading', { name: 'BROKEN IN 4 PLACES' }).closest('[data-tauri-drag-region]')).not.toBeNull()
  })
})

describe('the rest of the bar', () => {
  it('pane toggles say whether their pane is shown and ask the host to toggle it', async () => {
    const ontogglepane = vi.fn()
    render(Toolbar, { props: { ...base, ontogglepane } })
    expect(screen.getByRole('button', { name: 'Source list' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Inspector' })).toHaveAttribute('aria-pressed', 'false')
    await fireEvent.click(screen.getByRole('button', { name: 'Inspector' }))
    expect(ontogglepane).toHaveBeenCalledWith('inspector')
  })

  it('carries the workspace switcher and the filter field', async () => {
    const onfilter = vi.fn()
    render(Toolbar, { props: { ...base, filterLabel: 'Filter characters', onfilter } })
    expect(screen.getByRole('radiogroup', { name: 'Workspace' })).toBeInTheDocument()
    await fireEvent.input(screen.getByRole('searchbox', { name: 'Filter characters' }), { target: { value: 'des' } })
    expect(onfilter).toHaveBeenCalledWith('des')
  })

  it('is a toolbar landmark with automation ids', () => {
    render(Toolbar, { props: base })
    expect(screen.getByRole('toolbar')).toHaveAttribute('data-ui-id', 'toolbar')
    expect(screen.getByRole('button', { name: 'Cast voice' })).toHaveAttribute('data-ui-id', 'toolbar.command.character.cast')
  })
})

it('shows the current context before pane toggles without replacing the project title',()=>{
  const {container}=render(Toolbar,{props:{...base,context:'INT. STUDIO — DAY'}})
  expect(screen.getByRole('heading',{name:base.title})).toBeInTheDocument()
  expect(container.querySelector('.toolbar__context')).toHaveTextContent('INT. STUDIO — DAY')
  expect(container.querySelector('.toolbar__context')?.compareDocumentPosition(screen.getByRole('button',{name:'Source list'})) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})

// khaos-app#617: three groups, and the status group at the trailing edge never clips. jsdom
// lays nothing out, so the overflow is stubbed on the row and a change to the row re-measures.
describe('the status group and the compact row', () => {
  it('draws the settings gear last, behind the status, only when asked to', async () => {
    const onsettings = vi.fn()
    const { container, rerender } = render(Toolbar, { props: { ...base, onsettings, settingsLabel: 'Project Settings…' } })
    const gear = screen.getByRole('button', { name: 'Project Settings…' })
    expect(gear).toHaveAttribute('title', 'Project Settings…')
    expect(container.querySelector('.toolbar__status')?.lastElementChild).toBe(gear)
    // Outside the part that takes the overflow, so a short row never clips it.
    expect(container.querySelector('.toolbar__main')).not.toContainElement(gear)
    await fireEvent.click(gear)
    expect(onsettings).toHaveBeenCalledOnce()
    await rerender({ ...base, onsettings: undefined })
    expect(screen.queryByRole('button', { name: 'Project Settings…' })).toBeNull()
  })

  // A fake layout: the row needs 1000px plus 150px for each command still in it. Short of room,
  // commands move into a named More menu one at a time, from the last, only as far as the row
  // needs: no command is ever a bare icon (operator, 2026-11-10: "i don't know what mic + play
  // buttons are"; "More menu on tablet too", for "Every toolbar, any width").
  it('moves commands into More one at a time from the last, only until the row fits, then turns compact', async () => {
    const onrun = vi.fn()
    const { container, rerender } = render(Toolbar, { props: { ...base, filter: '', onrun } })
    const toolbar = /** @type {HTMLElement} */ (container.querySelector('.toolbar'))
    // Groups one and two take any overflow, so it is measured there; the status sits outside.
    const row = /** @type {HTMLElement} */ (container.querySelector('.toolbar__main'))
    let room = 1200
    Object.defineProperty(row, 'scrollWidth', { get: () => 1000 + 150 * row.querySelectorAll('.toolbar__button').length })
    Object.defineProperty(row, 'clientWidth', { get: () => room })
    const inRow = () => [...row.querySelectorAll('.toolbar__button')].map((b) => b.textContent.trim())
    const more = () => screen.queryByRole('button', { name: 'More' })
    const inMore = () => {
      const menu = more() && container.querySelector(`#${more().getAttribute('popovertarget')}`)
      return menu ? [...menu.querySelectorAll('button')].map((b) => b.querySelector('.ui-command-menu__label').textContent) : []
    }
    const remeasure = async (title) => {
      await rerender({ ...base, filter: '', onrun, title })
      await new Promise((r) => setTimeout(r))
    }

    await remeasure('B4P')
    expect(inRow()).toEqual(['Cast voice'])
    expect(inMore()).toEqual(['Read scene'])
    expect(toolbar).not.toHaveClass('toolbar--compact')

    room = 1000
    await remeasure('BROKEN IN 4 PLACES')
    expect(inRow()).toEqual([])
    expect(inMore()).toEqual(['Cast voice', 'Read scene'])
    await fireEvent.click(within(container.querySelector('[popover]')).getByRole('button', { name: 'Cast voice', hidden: true }))
    expect(onrun).toHaveBeenCalledWith('character.cast')
    expect(toolbar).not.toHaveClass('toolbar--compact')

    room = 900
    await remeasure('B4P')
    expect(toolbar).toHaveClass('toolbar--compact')

    room = 1400
    await remeasure('BROKEN IN 4 PLACES')
    expect(inRow()).toEqual(['Cast voice', 'Read scene'])
    expect(more()).toBeNull()
    expect(toolbar).not.toHaveClass('toolbar--compact')
  })

  it('never draws a command as a bare icon: a command in the row shows its label', () => {
    const source = fs.readFileSync(path.resolve(import.meta.dirname, '../../../../components/svelte/Toolbar.svelte'), 'utf8')
    expect(source).not.toMatch(/toolbar__label--folded/)
  })
})

// The lead (a workspace switch) is where you are, as the switcher is: it keeps its width, so a
// row short of room overflows and moves its commands into More, rather than crushing the lead to a
// scrolling sliver. Measured 2026-11-10 at 768: the Shell's Story/Review sat 29px wide around
// 119 of content, showing "ory" (operator: "Fix the 'ory' chip").
describe('the lead', () => {
  it('renders in a wrapper that keeps its width', () => {
    const lead = createRawSnippet(() => ({ render: () => '<span data-mark="lead">lead</span>' }))
    const { container } = render(Toolbar, { props: { title: 'T', lead } })
    expect(container.querySelector('.toolbar__lead [data-mark="lead"]')).not.toBeNull()
    const source = fs.readFileSync(path.resolve(import.meta.dirname, '../../../../components/svelte/Toolbar.svelte'), 'utf8')
    expect(source.match(/\.toolbar__lead\s*\{([^}]*)\}/)?.[1]).toMatch(/flex:\s*none/)
  })
})

// #87 (D-15): the host's home cell, where you are first. It is drawn before the title, outside
// every drag region (a link there would start a window drag), and keeps its width.
describe('the leading cell', () => {
  const homeLink = createRawSnippet(() => ({ render: () => '<a href="#/home" data-mark="home">Home</a>' }))
  const leadingWrapper = (container) => container.querySelector('.toolbar__leading')

  it('draws the leading snippet in its own wrapper, before the title', () => {
    const { container } = render(Toolbar, { props: { ...base, leading: homeLink } })
    const mark = container.querySelector('.toolbar__leading [data-mark="home"]')
    expect(mark).not.toBeNull()
    const heading = screen.getByRole('heading', { name: 'BROKEN IN 4 PLACES' })
    expect(leadingWrapper(container).compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('draws no leading wrapper without the snippet', () => {
    const { container } = render(Toolbar, { props: base })
    expect(leadingWrapper(container)).toBeNull()
  })

  it('keeps the leading cell outside every drag region', () => {
    const { container } = render(Toolbar, { props: { ...base, leading: homeLink } })
    const wrapper = leadingWrapper(container)
    expect(wrapper).not.toBeNull()
    expect(wrapper.closest('[data-tauri-drag-region]')).toBeNull()
    const link = screen.getByRole('link', { name: 'Home' })
    const regions = container.querySelectorAll('[data-tauri-drag-region]')
    expect(regions.length).toBeGreaterThan(0)
    for (const region of regions) expect(region).not.toContainElement(link)
  })

  // At phone width the row's reserve counts the leading cell and its gap, measured into
  // `--toolbar-leading-reserve`, and the title's floor yields only by what the row is then short
  // (product's phone-fit decision; K: "Title cut 9px sooner (Recommended)").
  const row = (container) => container.querySelector('.toolbar__main')
  const phoneRules = () => {
    const source = fs.readFileSync(path.resolve(import.meta.dirname, '../../../../components/svelte/Toolbar.svelte'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const start = source.indexOf('@container (max-width: 599px)')
    let depth = 0
    let at = source.indexOf('{', start)
    const open = at
    for (; at < source.length; at += 1) {
      if (source[at] === '{') depth += 1
      if (source[at] === '}' && --depth === 0) break
    }
    const block = source.slice(open + 1, at)
    return [...block.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selectors, body]) => ({ selectors: selectors.split(',').map((x) => x.trim()), body }))
  }
  const declaration = (selector, property) =>
    phoneRules().filter((r) => r.selectors.includes(selector)).map((r) => r.body.match(new RegExp(`(?:^|;)\\s*${property}:\\s*([^;]+)`))?.[1]).filter(Boolean)

  it('sets the leading reserve on the row while a leading snippet is drawn', () => {
    const { container } = render(Toolbar, { props: { ...base, leading: homeLink } })
    expect(row(container).style.getPropertyValue('--toolbar-leading-reserve')).not.toBe('')
  })

  it('sets no leading reserve without a leading snippet', () => {
    const { container } = render(Toolbar, { props: base })
    expect(row(container).style.getPropertyValue('--toolbar-leading-reserve')).toBe('')
  })

  it('counts the leading reserve in the phone row\'s flex basis', () => {
    const flex = declaration('.toolbar__main', 'flex')
    expect(flex).toHaveLength(1)
    expect(flex[0]).toContain('var(--toolbar-leading-reserve, 0px)')
    expect(flex[0]).toContain('2 * var(--spacing-2xl)')
    expect(flex[0]).toContain('var(--spacing-lg)')
  })

  it('lets the phone title\'s floor yield only by what the leading reserve and the fade leave short', () => {
    const floor = declaration('.toolbar__title', 'min-width')
    expect(floor).toHaveLength(1)
    expect(floor[0].replace(/\s+/g, ' ')).toMatch(/^min\(\s*calc\(2 \* var\(--spacing-2xl\)\),\s*calc\(100% - var\(--toolbar-leading-reserve, 0px\) - var\(--spacing-lg\)\)\s*\)$/)
  })

  it('gives the leading wrapper a rule that keeps its width', () => {
    const source = fs.readFileSync(path.resolve(import.meta.dirname, '../../../../components/svelte/Toolbar.svelte'), 'utf8')
    const css = source.replace(/\/\*[\s\S]*?\*\//g, '')
    const rule = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].find(([, selectors]) => selectors.split(',').some((s) => s.trim() === '.toolbar__leading'))
    expect(rule?.[2]).toMatch(/flex:\s*none/)
  })
})
