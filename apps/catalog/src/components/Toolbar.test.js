import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/svelte'
import { createRawSnippet, tick } from 'svelte'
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
    const start = source.indexOf('@container ui-toolbar-phone (max-width: 599px)')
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

// Above a phone, too, things give way in one order (#87, D-15 AC7; K: "In #87, before 0.213.0
// (Recommended)"): commands into More, the filter to its floor, the marked message, and only then
// the title below 96px, by the shortfall alone. Once compact, the row's need beside the title is
// measured into `--toolbar-row-rest`, which the compact basis and the title's floor read.
describe('the give-way order at every width', () => {
  const source = () => fs.readFileSync(path.resolve(import.meta.dirname, '../../../../components/svelte/Toolbar.svelte'), 'utf8')
  const style = () => { const s = source(); return s.slice(s.indexOf('<style>') + 7, s.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, '') }
  const rulesOf = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selectors, body]) => ({
    selectors: selectors.split(',').map((x) => x.trim()),
    declarations: Object.fromEntries(body.split(';').map((d) => d.split(':')).filter((d) => d.length > 1).map(([p, ...v]) => [p.trim(), v.join(':').trim()])),
  }))
  // Each `@container` block, by its condition, and what is left outside every one of them.
  const blocks = () => {
    const css = style()
    const found = {}
    let outside = ''
    let from = 0
    for (let at = css.indexOf('@container'); at >= 0; at = css.indexOf('@container', from)) {
      outside += css.slice(from, at)
      const open = css.indexOf('{', at)
      let depth = 0
      let end = open
      for (; end < css.length; end += 1) {
        if (css[end] === '{') depth += 1
        if (css[end] === '}' && --depth === 0) break
      }
      found[css.slice(at + '@container'.length, open).trim()] = css.slice(open + 1, end)
      from = end + 1
    }
    return { found, outside: outside + css.slice(from) }
  }
  const declarations = (css, selector) => rulesOf(css).filter((r) => r.selectors.includes(selector)).map((r) => r.declarations)

  const fake = (props) => {
    const { container, rerender } = render(Toolbar, { props })
    const row = /** @type {HTMLElement} */ (container.querySelector('.toolbar__main'))
    return { container, rerender, row }
  }
  const remeasure = async (rerender, props, title) => {
    await rerender({ ...props, title })
    await new Promise((r) => setTimeout(r))
  }

  it('measures the row\'s rest once the row is compact', async () => {
    const props = { ...base, filter: '' }
    const { container, rerender, row } = fake(props)
    Object.defineProperty(row, 'scrollWidth', { get: () => 1000 + 150 * row.querySelectorAll('.toolbar__button').length })
    Object.defineProperty(row, 'clientWidth', { get: () => 900 })
    await remeasure(rerender, props, 'B4P')
    expect(container.querySelector('.toolbar')).toHaveClass('toolbar--compact')
    expect(row.style.getPropertyValue('--toolbar-row-rest')).not.toBe('')
  })

  it('measures no row rest while the row fits', async () => {
    const props = { ...base, filter: '' }
    const { container, rerender, row } = fake(props)
    Object.defineProperty(row, 'scrollWidth', { get: () => 1000 + 150 * row.querySelectorAll('.toolbar__button').length })
    Object.defineProperty(row, 'clientWidth', { get: () => 1400 })
    await remeasure(rerender, props, 'B4P')
    expect(container.querySelector('.toolbar')).not.toHaveClass('toolbar--compact')
    expect(row.style.getPropertyValue('--toolbar-row-rest')).toBe('')
  })

  it('lets the status give way at every width, not only on a phone', () => {
    const { outside } = blocks()
    expect(declarations(outside, '.toolbar__status'), 'the status gives way, down to its floor, outside every @container').toContainEqual(expect.objectContaining({ flex: '0 100 auto', 'min-width': 'var(--toolbar-status-floor, auto)' }))
    expect(declarations(outside, '.toolbar__status > :global([data-toolbar-message])'), 'the marked message truncates outside every @container').toEqual([
      { 'flex-shrink': '1', 'min-width': '0', overflow: 'hidden', 'text-overflow': 'ellipsis', 'white-space': 'nowrap' },
    ])
  })

  it('gives the compact row a basis and the title a floor above 600px', () => {
    const wide = blocks().found['(min-width: 600px)']
    expect(wide, 'no @container (min-width: 600px) block').toBeDefined()
    expect(declarations(wide, '.toolbar--compact > .toolbar__main')).toEqual([{ 'flex-basis': 'calc(var(--toolbar-row-rest, 0px) + 2 * var(--spacing-2xl))' }])
    expect(declarations(wide, '.toolbar--compact .toolbar__title')).toEqual([{ 'min-width': 'min(calc(2 * var(--spacing-2xl)), calc(100% - var(--toolbar-row-rest, 0px)))' }])
  })

  // #168 (KD2): every control in the row is 28px tall outside the phone row (product,
  // khaotik-ui#168, comment 7570431434). One rule, in the desktop block; never outside every
  // @container, and never in the phone block, whose 44px targets stay.
  const twentyEight = ['.toolbar__button', '.toolbar__toggle', '.toolbar__filter', '.toolbar :global(.ui-segmented)', '.toolbar :global(.switcher__fit)', '.toolbar :global(.ui-command-menu__trigger)']
  it('makes every control in the row 28px tall above 600px, and not outside it or in the phone row', () => {
    const { found, outside } = blocks()
    const tall = (css) => rulesOf(css).filter((r) => r.declarations.height === '28px')
    expect(tall(found['(min-width: 600px)'])).toEqual([{ selectors: twentyEight, declarations: { 'box-sizing': 'border-box', height: '28px' } }])
    expect(tall(outside)).toEqual([])
    const phone = Object.entries(found).filter(([condition]) => condition.endsWith('(max-width: 599px)') && condition !== 'ui-toolbar (max-width: 599px)')
    expect(phone, 'one phone block').toHaveLength(1)
    expect(tall(phone[0][1])).toEqual([])
  })

  // #169 (K's Q1 ruling, "Also off by default (Recommended)"): the phone row is the host's opt-in.
  // A container name switches it: the phone block is named `ui-toolbar-phone`, which only a toolbar
  // with `phone` carries. Below 600px a toolbar without it gets the desktop rules, in a narrow block
  // that holds exactly the 600px block's rules and sits before the phone block.
  describe('the phone layout is the host\'s opt-in', () => {
    it('marks the root toolbar--phone only with phone', async () => {
      const { container, rerender } = render(Toolbar, { props: base })
      const root = () => container.querySelector('.toolbar')
      expect(root()).not.toHaveClass('toolbar--phone')
      await rerender({ ...base, phone: false })
      expect(root()).not.toHaveClass('toolbar--phone')
      await rerender({ ...base, phone: true })
      expect(root()).toHaveClass('toolbar--phone')
    })

    it('names the container ui-toolbar, ui-toolbar-phone with phone, and the phone block by that name', () => {
      const { found, outside } = blocks()
      const rules = rulesOf(outside)
      const named = rules.findIndex((r) => r.selectors.length === 1 && r.selectors[0] === '.toolbar' && r.declarations['container-name'] === 'ui-toolbar')
      const phone = rules.findIndex((r) => r.selectors.length === 1 && r.selectors[0] === '.toolbar--phone' && r.declarations['container-name'] === 'ui-toolbar-phone')
      expect(named, '.toolbar names its container ui-toolbar').toBeGreaterThanOrEqual(0)
      expect(phone, '.toolbar--phone renames it ui-toolbar-phone, after .toolbar').toBeGreaterThan(named)
      expect(Object.keys(found)).toContain('ui-toolbar-phone (max-width: 599px)')
      expect(Object.keys(found)).not.toContain('(max-width: 599px)')
    })

    it('gives a toolbar without phone the desktop rules below 600px, before the phone block', () => {
      const { found } = blocks()
      const narrow = found['ui-toolbar (max-width: 599px)']
      expect(narrow, 'no @container ui-toolbar (max-width: 599px) block').toBeDefined()
      expect(rulesOf(narrow)).toEqual(rulesOf(found['(min-width: 600px)']))
      expect(rulesOf(found['(min-width: 600px)'])).toEqual(rulesOf(narrow))
      const css = style()
      const at = css.indexOf('@container ui-toolbar (max-width: 599px)')
      expect(at).toBeGreaterThanOrEqual(0)
      expect(at).toBeLessThan(css.indexOf('@container ui-toolbar-phone (max-width: 599px)'))
    })
  })
})

// Above 600px, once the message is gone and the title is at 96, the presentations switcher becomes
// its pop-up before the title yields further (#87; K: "Pop-up in #87 (Recommended)", relayed). `fit`
// decides it, measuring the row as if the switcher were segmented, whatever it shows. jsdom lays
// nothing out, so a compact room reads `need` 96 or more against `room` 0, and folds.
describe('the presentations switcher folds before the title goes below its floor', () => {
  const props = { ...base, filter: '' }
  const settle = async () => {
    await tick()
    await Promise.resolve()
  }
  const mount = (roomWidth, extra = {}) => {
    const { container, rerender } = render(Toolbar, { props: { ...props, ...extra } })
    const row = /** @type {HTMLElement} */ (container.querySelector('.toolbar__main'))
    Object.defineProperty(row, 'scrollWidth', { get: () => 1000 + 150 * row.querySelectorAll('.toolbar__button').length })
    Object.defineProperty(row, 'clientWidth', { get: () => roomWidth })
    const switcher = /** @type {HTMLElement} */ (row.querySelector(':scope > .switcher'))
    return { container, rerender, row, switcher }
  }
  // The switcher's width, as a layout would give it: its pop-up is narrower than its segments.
  const sizeSwitcher = (switcher, segmented) => {
    switcher.getBoundingClientRect = () => {
      const width = switcher.querySelector('select') ? 100 : segmented()
      return { left: 0, right: width, width, top: 0, bottom: 32, height: 32, x: 0, y: 0, toJSON() {} }
    }
  }

  it('folds the presentations switcher into its pop-up when the title cannot keep its floor', async () => {
    mount(900)
    await settle()
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup', { name: 'Workspace' })).toBeNull()
  })

  it('keeps the segmented switcher while the row fits', async () => {
    mount(1400)
    await settle()
    expect(screen.queryByRole('combobox', { name: 'Workspace' })).toBeNull()
    expect(screen.getByRole('radiogroup', { name: 'Workspace' })).toBeInTheDocument()
  })

  it('keeps focus in the folded switcher when a workspace is chosen', async () => {
    const { rerender } = mount(900)
    await settle()
    const select = screen.getByRole('combobox', { name: 'Workspace' })
    select.focus()
    // The host answers the choice with the next value, which changes the sizer's text and re-measures.
    await rerender({ ...props, mode: 'review' })
    await settle()
    expect(document.activeElement).toBe(select)
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toBe(select)
  })

  it('measures the folded row at its segmented width', async () => {
    const { rerender, switcher } = mount(900)
    sizeSwitcher(switcher, () => 150)
    await settle()
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toBeInTheDocument()
    const set = vi.spyOn(switcher.style, 'setProperty')
    const remove = vi.spyOn(switcher.style, 'removeProperty')
    await rerender({ ...props, title: 'B4P' })
    await settle()
    // While folded, a measure lays the row out with the segments' width: a spacer of 150 − 100.
    expect(set).toHaveBeenCalledWith('margin-inline-end', '50px')
    expect(remove).toHaveBeenCalledWith('margin-inline-end')
    // The spacer is gone before the measure ends: removed after it was last set.
    const lastSet = Math.max(...set.mock.calls.map((c, i) => (c[0] === 'margin-inline-end' ? set.mock.invocationCallOrder[i] : -1)))
    const lastRemove = Math.max(...remove.mock.calls.map((c, i) => (c[0] === 'margin-inline-end' ? remove.mock.invocationCallOrder[i] : -1)))
    expect(lastRemove).toBeGreaterThan(lastSet)
    expect(screen.getByRole('combobox', { name: 'Workspace' })).toBeInTheDocument()
  })

  it('unfolds to measure the segments again when the modes change while folded', async () => {
    const { rerender, switcher } = mount(900)
    sizeSwitcher(switcher, () => (switcher.textContent.includes('Rehearse') ? 200 : 150))
    await settle()
    const select = screen.getByRole('combobox', { name: 'Workspace' })
    // New labels: the recorded segmented width is stale, so the switcher unfolds once, the segments
    // are measured again, and the row folds again on the new width.
    const relabelled = [{ value: 'story', label: 'Story' }, { value: 'review', label: 'Rehearse' }]
    await rerender({ ...props, modes: relabelled })
    await settle()
    const again = screen.getByRole('combobox', { name: 'Workspace' })
    expect(again).not.toBe(select)
    const set = vi.spyOn(switcher.style, 'setProperty')
    await rerender({ ...props, modes: relabelled, title: 'B4P' })
    await settle()
    expect(set).toHaveBeenCalledWith('margin-inline-end', '100px')
  })
})
