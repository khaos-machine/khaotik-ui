import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/svelte'
import { createRawSnippet } from 'svelte'
import fs from 'node:fs'
import path from 'node:path'
import Shell from '@khaos-machine/khaotik-ui/components/svelte/Shell.svelte'

// The data-layer window routes each docked pane to the host's view, and shows one layer at a
// time. A wrong route or a layer left live still renders a plausible window, so only the
// marks each host snippet leaves can tell.

const mark = (text) => createRawSnippet(() => ({ render: () => `<p data-mark="${text}">${text}</p>` }))
const paneMark = createRawSnippet((id) => ({ render: () => `<p data-mark="pane:${id()}">${id()}</p>` }))

const group = (id) => ({ kind: 'group', id: `g-${id}`, panels: [id], active: id })
const row = (...children) => ({ kind: 'split', id: children.map((c) => c.id).join('+'), direction: 'row', fixed: 'start', size: 200, children })
const layout = row(group('table'), row(group('detail'), row(group('inspector'), group('review.queue'))))
const panels = { table: { label: 'Table' }, detail: { label: 'Detail' }, inspector: { label: 'Inspector' }, 'review.queue': { label: 'Queue' } }

const shell = (props = {}) => render(Shell, {
  layout, panels, table: mark('table'), detail: mark('detail'), side: mark('side'), pane: paneMark,
  atlas: mark('atlas'), player: mark('player'), builders: mark('builders'), ...props,
})
const within = (container, selector, text) => container.querySelector(`${selector} [data-mark="${text}"]`)

describe('the data-layer window', () => {
  it('routes table, detail and inspector to their snippets, and any other pane by id', () => {
    const { container } = shell()
    for (const text of ['table', 'detail', 'side', 'pane:review.queue']) expect(within(container, '.ui-shell__data', text), text).not.toBeNull()
  })

  it('shows only the presentation chosen, and the others stay mounted but inert', () => {
    const { container } = shell({ presentation: 'atlas' })
    expect(container.querySelector('.ui-shell__atlas').inert).toBe(false)
    expect(container.querySelector('.ui-shell__data').inert).toBe(true)
    expect(container.querySelector('.ui-shell__player').inert).toBe(true)
  })

  it('lets an open builder cover the window, with the toolbar and every layer inert', () => {
    const { container } = shell({ builderOpen: true })
    expect(container.querySelector('.ui-shell__builders').hidden).toBe(false)
    for (const layer of ['.ui-shell__toolbar', '.ui-shell__data', '.ui-shell__atlas', '.ui-shell__player']) expect(container.querySelector(layer).inert, layer).toBe(true)
  })

  it('keeps the builders hidden while none is open', () => {
    const { container } = shell()
    expect(container.querySelector('.ui-shell__builders').hidden).toBe(true)
  })
})

// khaos-app#617: the Overview is a layer under the toolbar, with the status bar under it too.
describe('the overview layer', () => {
  it('shows the overview alone, with the one status bar under it', () => {
    const { container } = shell({ presentation: 'overview', overview: mark('overview'), budget: { kind: 'none' } })
    expect(within(container, '.ui-shell__overview', 'overview')).not.toBeNull()
    expect(container.querySelector('.ui-shell__overview').hidden).toBe(false)
    expect(container.querySelector('.ui-shell__data').inert).toBe(true)
    expect(container.querySelector('.ui-shell__status').hidden).toBe(false)
    expect(screen.getAllByRole('button', { name: /^Story budget/ })).toHaveLength(1)
  })

  it('hides the status bar over the canvases', () => {
    const { container } = shell({ presentation: 'atlas', overview: mark('overview') })
    expect(container.querySelector('.ui-shell__overview').hidden).toBe(true)
    expect(container.querySelector('.ui-shell__status').hidden).toBe(true)
  })
})

describe('the toolbar\'s three groups', () => {
  const modes = [{ value: 'overview', label: 'Overview' }, { value: 'data', label: 'Data' }]
  const workspaces = [{ value: 'story', label: 'Story' }, { value: 'review', label: 'Review' }]
  const commands = [{ id: 'character.new', label: 'New Character', icon: 'user-plus' }]

  it('puts the workspace switch with the modes, before the commands, and the status last', () => {
    const { container } = shell({ modes, workspaces, commands, presentation: 'data', snapshotError: 'khaosd is not running.' })
    const order = [screen.getByRole('radiogroup', { name: 'Data workspace' }), screen.getByRole('button', { name: 'New Character' }), screen.getByText('Story update failed')]
    for (let i = 1; i < order.length; i += 1) expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING, i).toBeTruthy()
    expect(container.querySelector('.toolbar__status')).toContainElement(screen.getByRole('button', { name: 'Retry' }))
  })

  // Project Settings moved to the foot of the source list (operator, 2026-11-10: "Sidebar foot, both").
  it('draws no settings gear in the toolbar', () => {
    const { container } = shell({ modes, commands, onProjectSettings: vi.fn() })
    expect(container.querySelector('.ui-shell__toolbar [data-ui-id$=".settings"]')).toBeNull()
  })
})

// The Data window follows the Overview screen (operator, 2026-11-10: "Match the Overview"): the
// source list hides to a rail and has Project Settings at its foot, and the inspector is there
// only while something is selected.
describe('the Data window\'s panes', () => {
  const source = { kind: 'split', id: 'root', direction: 'row', fixed: 'start', size: 220, children: [group('source'), {
    kind: 'split', id: 'right', direction: 'row', fixed: 'end', size: 300,
    children: [group('table'), { kind: 'group', id: 'g-inspector', panels: ['inspector', 'activity'], active: 'inspector' }],
  }] }
  const sourcePanels = { source: { label: 'Story' }, table: { label: 'Table' }, inspector: { label: 'Inspector' }, activity: { label: 'Activity' } }
  const collapsed = (tree, id) => (tree.id === id ? { ...tree, collapsed: true } : tree.kind === 'split' ? { ...tree, children: tree.children.map((c) => collapsed(c, id)) } : tree)
  const sourcePanes = [{ id: 'source', label: 'Source list', icon: 'sidebar-simple', shown: true }, { id: 'inspector', label: 'Inspector', icon: 'sidebar', shown: true }]
  const data = (props = {}) => shell({ layout: source, panels: sourcePanels, presentation: 'data', ...props })
  const sourcePane = (container) => container.querySelector('[data-ui-id="story.dock.pane.source"]')

  it('puts Project Settings at the foot of the source list', async () => {
    const onProjectSettings = vi.fn()
    const { container } = data({ onProjectSettings })
    const button = screen.getByRole('button', { name: 'Project Settings' })
    expect(sourcePane(container)).toContainElement(button)
    await fireEvent.click(button)
    expect(onProjectSettings).toHaveBeenCalledOnce()
  })

  it('draws no Project Settings without onProjectSettings', () => {
    data()
    expect(screen.queryByRole('button', { name: 'Project Settings' })).toBeNull()
  })

  it('hides the source list from a button at its top', async () => {
    const onTogglePane = vi.fn()
    const { container } = data({ onTogglePane })
    const hide = screen.getByRole('button', { name: 'Hide source list' })
    expect(sourcePane(container)).toContainElement(hide)
    await fireEvent.click(hide)
    expect(onTogglePane).toHaveBeenCalledWith('source')
  })

  it('leaves a rail with Show and Project Settings while the source list is hidden', async () => {
    const onTogglePane = vi.fn()
    const { container } = data({ layout: collapsed(source, 'root'), onTogglePane, onProjectSettings: vi.fn() })
    const rail = container.querySelector('.ui-shell__rail')
    expect(rail).not.toBeNull()
    expect(rail).toContainElement(screen.getByRole('button', { name: 'Project Settings' }))
    await fireEvent.click(screen.getByRole('button', { name: 'Show source list' }))
    expect(onTogglePane).toHaveBeenCalledWith('source')
  })

  it('shows each destination\'s icon on the rail, and goes there on click', async () => {
    const onDestination = vi.fn()
    const sections = [{ id: 'story', label: 'Story', items: [{ id: 'characters', label: 'Characters', icon: 'user' }, { id: 'scenes', label: 'Scenes', icon: 'film-slate' }] }]
    const { container } = data({ layout: collapsed(source, 'root'), sections, destination: 'characters', onDestination })
    const rail = container.querySelector('.ui-shell__rail')
    const scenes = screen.getByRole('button', { name: 'Scenes' })
    expect(rail).toContainElement(scenes)
    await fireEvent.click(scenes)
    expect(onDestination).toHaveBeenCalledWith('scenes')
  })

  it('draws no rail while the source list shows', () => {
    const { container } = data()
    expect(container.querySelector('.ui-shell__rail')).toBeNull()
  })

  // The toggle is in the pane now; the player's composer sidebar still toggles from the toolbar.
  it('drops the toolbar\'s source list toggle in the Data window only', () => {
    const { unmount } = data({ panes: sourcePanes })
    expect(screen.queryByRole('button', { name: 'Source list' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Inspector' })).not.toBeNull()
    unmount()
    shell({ panes: sourcePanes, presentation: 'player' })
    expect(screen.getByRole('button', { name: 'Source list' })).not.toBeNull()
  })

  // khaotik-ui#56: the source column is whatever the split the toolbar's `source` toggle collapses
  // holds, not only a panel named `source` — a Review workspace's column is its own panel.
  describe('when the source column is another panel, in the split `source`', () => {
    const review = { ...source, id: 'source', children: [group('review.kinds'), source.children[1]] }
    const reviewPanels = { ...sourcePanels, 'review.kinds': { label: 'Kinds' } }
    const reviewData = (props = {}) => data({ layout: review, panels: reviewPanels, workspace: 'review', pane: paneMark, ...props })
    const kindsPane = (container) => container.querySelector('[data-ui-id="review.dock.pane.review.kinds"]')

    it('hides the column from a button at its top, around the host\'s own pane', async () => {
      const onTogglePane = vi.fn()
      const { container } = reviewData({ onTogglePane })
      const hide = screen.getByRole('button', { name: 'Hide source list' })
      expect(kindsPane(container)).toContainElement(hide)
      expect(within(container, '[data-ui-id="review.dock.pane.review.kinds"]', 'pane:review.kinds')).not.toBeNull()
      await fireEvent.click(hide)
      expect(onTogglePane).toHaveBeenCalledWith('source')
    })

    it('puts Project Settings at the column\'s foot', () => {
      const { container } = reviewData({ onProjectSettings: vi.fn() })
      expect(kindsPane(container)).toContainElement(screen.getByRole('button', { name: 'Project Settings' }))
    })

    it('leaves a rail with Show and Project Settings while the column is hidden', async () => {
      const onTogglePane = vi.fn()
      const { container } = reviewData({ layout: collapsed(review, 'source'), onTogglePane, onProjectSettings: vi.fn() })
      const rail = container.querySelector('.ui-shell__rail')
      expect(rail).not.toBeNull()
      expect(rail).toContainElement(screen.getByRole('button', { name: 'Project Settings' }))
      await fireEvent.click(screen.getByRole('button', { name: 'Show source list' }))
      expect(onTogglePane).toHaveBeenCalledWith('source')
    })

    it('puts no Hide button on the other panes', () => {
      reviewData()
      expect(screen.getAllByRole('button', { name: 'Hide source list' })).toHaveLength(1)
    })
  })

  it('closes the inspector while nothing is selected', () => {
    const { container } = data({ hasSelection: false })
    expect(within(container, '.ui-shell__data', 'side')).toBeNull()
    expect(within(container, '.ui-shell__data', 'table')).not.toBeNull()
  })

  it('opens the inspector while something is selected, and by default', () => {
    const { container } = data()
    expect(within(container, '.ui-shell__data', 'side')).not.toBeNull()
  })

  it('keeps Activity open while nothing is selected', () => {
    const activity = { ...source, children: [source.children[0], { ...source.children[1], children: [group('table'), { kind: 'group', id: 'g-inspector', panels: ['inspector', 'activity'], active: 'activity' }] }] }
    const { container } = data({ layout: activity, hasSelection: false, pane: paneMark })
    expect(within(container, '.ui-shell__data', 'pane:activity')).not.toBeNull()
  })

  // khaotik-ui#58: the inspector column is the fixed side of the split `inspector`, whichever panel
  // the host docks there — khaos-app's Review docks `review.answer`.
  describe('when the inspector column is another panel, in the split `inspector`', () => {
    const review = { kind: 'split', id: 'source', direction: 'row', fixed: 'start', size: 180, children: [group('review.kinds'), {
      kind: 'split', id: 'inspector', direction: 'row', fixed: 'end', size: 300,
      children: [row(group('review.queue'), group('review.excerpts')), group('review.answer')],
    }] }
    const reviewPanels = { 'review.kinds': { label: 'Kinds' }, 'review.queue': { label: 'Queue' }, 'review.excerpts': { label: 'Occurrences' }, 'review.answer': { label: 'Answer' } }
    const reviewData = (props = {}) => data({ layout: review, panels: reviewPanels, workspace: 'review', pane: paneMark, ...props })

    it('closes the column while nothing is selected', () => {
      const { container } = reviewData({ hasSelection: false })
      expect(within(container, '.ui-shell__data', 'pane:review.answer')).toBeNull()
      expect(within(container, '.ui-shell__data', 'pane:review.queue')).not.toBeNull()
    })

    it('opens it while something is selected', () => {
      const { container } = reviewData()
      expect(within(container, '.ui-shell__data', 'pane:review.answer')).not.toBeNull()
    })

    it('hands the host its own column state back when the panes change', async () => {
      const onLayoutChange = vi.fn()
      reviewData({ hasSelection: false, onLayoutChange })
      await fireEvent.keyDown(screen.getAllByRole('separator')[0], { key: 'ArrowRight' })
      expect(onLayoutChange.mock.calls.at(-1)[0].children[1].collapsed ?? false).toBe(false)
    })
  })

  // The closing is the window's, not the host's layout: a resize while it is closed hands the
  // host its own inspector state back, so the inspector returns with the next selection.
  it('hands the host its own inspector state back when the panes change', async () => {
    const onLayoutChange = vi.fn()
    data({ hasSelection: false, onLayoutChange })
    const gutter = screen.getAllByRole('separator')[0]
    await fireEvent.keyDown(gutter, { key: 'ArrowRight' })
    const next = onLayoutChange.mock.calls.at(-1)[0]
    expect(next.children[1].collapsed ?? false).toBe(false)
  })
})

describe('the status bar\'s story budget', () => {
  it('reaches the status bar, and asks the host to change it', async () => {
    const onchangebudget = vi.fn()
    shell({ budget: { kind: 'none' }, onchangebudget })
    const item = screen.getByRole('button', { name: /^Story budget/ })
    expect(item).toHaveTextContent('No budget set')
    await fireEvent.click(item)
    expect(onchangebudget).toHaveBeenCalledOnce()
  })

  it('forwards budgetName and budgetReads to the status bar (#167)', () => {
    shell({ budget: { kind: 'loaded', usd: '50.00', spentUsd: '3.17', remainingUsd: '46.83' }, budgetName: 'Account budget', budgetReads: 'left' })
    expect(screen.getAllByRole('button', { name: 'Account budget: $46.83 left' })).toHaveLength(1)
  })
})

// #169: Shell's phone opt-in is its toolbar's too.
describe('the phone opt-in', () => {
  it('passes phone to its toolbar', () => {
    const { container, unmount } = shell({ phone: true })
    expect(container.querySelector('.toolbar')).toHaveClass('toolbar--phone')
    unmount()
    const plain = shell()
    expect(plain.container.querySelector('.toolbar')).not.toHaveClass('toolbar--phone')
  })
})

describe('the refusal notice', () => {
  it('sits on its own layer, outside the builders and every presentation, so an open builder cannot hide it', () => {
    const { container } = shell({ builderOpen: true, notice: mark('notice') })
    expect(within(container, '.ui-shell__notice', 'notice')).not.toBeNull()
    for (const layer of ['.ui-shell__data', '.ui-shell__builders', '.ui-shell__player']) expect(container.querySelector(`${layer} [data-mark="notice"]`), layer).toBeNull()
    expect(container.querySelector('.ui-shell__notice').classList.contains('ui-shell__notice--raised')).toBe(false)
  })

  it('clears the status bar in the data presentation', () => {
    const { container } = shell({ notice: mark('notice') })
    expect(container.querySelector('.ui-shell__notice').classList.contains('ui-shell__notice--raised')).toBe(true)
  })

  it('takes no layer when there is nothing to offer', () => {
    const { container } = shell()
    expect(container.querySelector('.ui-shell__notice')).toBeNull()
  })
})

// 100vh is the window: in a shorter host or a catalog frame the window overflowed it, as the
// Player's did (operator, 2026-11-10: "Height reads the window"; for the Shell, "Fix Shell's
// 100vh"). Read as source: jsdom lays nothing out.
describe('the window\'s height', () => {
  it('fills its container, not the window', () => {
    const source = fs.readFileSync(path.resolve(import.meta.dirname, '../../../components/svelte/Shell.svelte'), 'utf8')
    const root = source.match(/\.ui-shell\s*\{([^}]*)\}/)?.[1] ?? ''
    expect(root).toMatch(/height:\s*100%/)
    expect(root).not.toMatch(/100vh/)
  })
})

// #115: the host's `dialogs` drew under StoryAtlas's canvas, tools and arrangement bar, and under
// the toolbar. `.ui-shell` is positioned with no z-index, so it made no stacking context and every
// z-indexed layer inside it competed with the host's dialogs, which render after it. Isolating the
// shell paints all of its layers as one, at z 0 in the host's context, so `dialogs` sit above them.
// The isolation assertion now lives in layering.test.js, in its Shell entry (#116), with every
// other z-indexed component's. This case keeps the other half: dialogs render after the shell.
// jsdom computes no stacking (RULES.md, "Testing and delivery", class 1), so it reads the source.
describe('the host\'s dialogs paint above every shell layer (#115)', () => {
  const source = fs.readFileSync(path.resolve(import.meta.dirname, '../../../components/svelte/Shell.svelte'), 'utf8')
  const markup = source.slice(source.indexOf('</script>'), source.indexOf('<style>')).replace(/<!--[\s\S]*?-->/g, '')

  it('renders dialogs after the shell closes, as its sibling', () => {
    const open = markup.search(/<div\s+class="ui-shell"[\s>]/)
    expect(open, 'no .ui-shell div').toBeGreaterThan(-1)
    // Walk the divs from the shell's opening tag to the one that closes it.
    let depth = 0
    let close = -1
    for (const tag of markup.slice(open).matchAll(/<div[\s>]|<\/div>/g)) {
      depth += tag[0].startsWith('</') ? -1 : 1
      if (depth === 0) { close = open + tag.index; break }
    }
    expect(close, 'the .ui-shell div never closes').toBeGreaterThan(-1)
    const renders = [...markup.matchAll(/\{@render dialogs\?\.\(\)\}/g)].map((m) => m.index)
    expect(renders).toHaveLength(1)
    expect(renders[0]).toBeGreaterThan(close)
  })
})

// #87 (D-15): the host's toolbar cells. The leading cell (the way home) is first, before the title;
// the trailing cells (the budget, the account menu) are last in the status group, after a snapshot
// failure and its Retry, so they keep their place whether a failure shows or clears.
describe('the host\'s toolbar cells (#87)', () => {
  const modes = [{ value: 'overview', label: 'Overview' }, { value: 'data', label: 'Data' }]
  const commands = [{ id: 'character.new', label: 'New Character', icon: 'user-plus' }]
  const home = createRawSnippet(() => ({ render: () => '<a href="#/home" data-mark="home">Home</a>' }))
  const account = mark('account')
  const statusGroup = (container) => container.querySelector('.toolbar__status')
  const follows = (a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING

  it('draws the toolbar leading snippet in the toolbar\'s leading wrapper', () => {
    const { container } = shell({ modes, toolbarLeading: home })
    expect(container.querySelector('.toolbar .toolbar__leading [data-mark="home"]')).not.toBeNull()
  })

  it('puts the leading cell, the title, the presentations, the commands and the status group in that order', () => {
    const { container } = shell({ title: 'BROKEN IN 4 PLACES', modes, commands, presentation: 'data', snapshotError: 'khaosd is not running.', toolbarLeading: home })
    const order = [
      container.querySelector('.toolbar__leading'),
      screen.getByRole('heading', { name: 'BROKEN IN 4 PLACES' }),
      container.querySelector('[data-ui-id="toolbar.workspace"]'),
      screen.getByRole('button', { name: 'New Character' }),
      statusGroup(container),
    ]
    for (const [i, el] of order.entries()) expect(el, i).not.toBeNull()
    for (let i = 1; i < order.length; i += 1) expect(follows(order[i - 1], order[i]), i).toBeTruthy()
  })

  it('draws the failure message, Retry and the trailing cell in the status group, in that order', () => {
    const { container } = shell({ modes, snapshotError: 'khaosd is not running.', toolbarTrailing: account })
    const group = statusGroup(container)
    const order = [screen.getByText('Story update failed'), screen.getByRole('button', { name: 'Retry' }), container.querySelector('[data-mark="account"]')]
    for (const el of order) expect(group).toContainElement(el)
    for (let i = 1; i < order.length; i += 1) expect(follows(order[i - 1], order[i]), i).toBeTruthy()
  })

  it('draws the trailing cell alone in the status group while the snapshot has not failed', () => {
    const { container } = shell({ modes, toolbarTrailing: account })
    const group = statusGroup(container)
    expect(group).not.toBeNull()
    expect(group).toContainElement(container.querySelector('[data-mark="account"]'))
    expect(screen.queryByText('Story update failed')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull()
  })

  it('draws no status group with neither a failure nor a trailing cell', () => {
    const { container } = shell({ modes, toolbarLeading: home })
    expect(statusGroup(container)).toBeNull()
  })
})

// #89 (D-16): a Runs button wherever a status bar shows. Shell forwards StatusBar's details props
// to its own status bar and, through ProjectStatusHUD, to the canvas status. #163 (D122) narrows
// D-16: with ondetails, an idle canvas keeps the status bar's row, holding only the toggle.
describe('Runs from the status bars (#89)', () => {
  const job = { id: 'render', label: 'Rendering scene 3' }
  const runs = () => ({ ondetails: vi.fn(), detailsLabel: 'Runs', detailsIcon: 'list-checks' })
  const details = (container, bar) => container.querySelector(`${bar} [data-ui-id="status.details"]`)

  it('shows a Runs button with its icon in the status bar under Overview and Data, and a click calls ondetails once', async () => {
    for (const presentation of ['overview', 'data']) {
      const props = runs()
      const { container, unmount } = shell({ presentation, overview: mark('overview'), ...props })
      const button = details(container, '.ui-shell__status')
      expect(button, presentation).not.toBeNull()
      expect(button).toHaveAccessibleName('Runs')
      expect(button.querySelector('i.ph-list-checks')).not.toBeNull()
      await fireEvent.click(button)
      expect(props.ondetails, presentation).toHaveBeenCalledOnce()
      unmount()
    }
  })

  it('shows the same button in the canvas status over Atlas and Screenplay with a job and Player with a result, and a click calls ondetails once', async () => {
    const cases = [
      { presentation: 'atlas', jobs: [job] },
      { presentation: 'screenplay', jobs: [job] },
      { presentation: 'player', result: { text: 'Exported scene 3' } },
    ]
    for (const each of cases) {
      const props = runs()
      const { container, unmount } = shell({ screenplay: mark('screenplay'), ...each, ...props })
      const button = details(container, '.ui-shell__canvas-status')
      expect(button, each.presentation).not.toBeNull()
      expect(button).toHaveAccessibleName('Runs')
      expect(button.querySelector('i.ph-list-checks')).not.toBeNull()
      await fireEvent.click(button)
      expect(props.ondetails, each.presentation).toHaveBeenCalledOnce()
      unmount()
    }
  })

  // The D-16 addendum (#163): an idle canvas keeps the status bar's row, and it holds the toggle
  // and nothing else, though Shell is given an engine and a budget for its own status bar.
  it('keeps the toggle alone in the status bar\'s row over an idle Atlas, Player and Screenplay with ondetails', async () => {
    const budget = { kind: 'loaded', usd: '5.00', spentUsd: '1.23', remainingUsd: '3.77' }
    const engine = { state: 'ready', label: 'Engine ready' }
    for (const presentation of ['atlas', 'player', 'screenplay']) {
      const props = runs()
      const { container, unmount } = shell({ presentation, screenplay: mark('screenplay'), engine, budget, ...props })
      const status = container.querySelector('.ui-shell__canvas-status')
      expect(status.querySelectorAll('footer.status'), presentation).toHaveLength(1)
      const controls = status.querySelectorAll('button, a, input, [role="button"]')
      expect(controls, presentation).toHaveLength(1)
      expect(controls[0]).toHaveAccessibleName('Runs')
      for (const item of ['.status__engine', '.status__job', '.status__result', '.status__budget']) expect(status.querySelector(item), `${presentation} ${item}`).toBeNull()
      expect(container.querySelector('.ui-shell').classList.contains('ui-shell--canvas-status'), presentation).toBe(true)
      await fireEvent.click(controls[0])
      expect(props.ondetails, presentation).toHaveBeenCalledOnce()
      unmount()
    }
  })

  it('draws nothing over an idle Atlas, Player or Screenplay without ondetails, and the canvas keeps its full height', () => {
    for (const presentation of ['atlas', 'player', 'screenplay']) {
      const { container, unmount } = shell({ presentation, screenplay: mark('screenplay'), detailsLabel: 'Runs' })
      expect(container.querySelector('.ui-shell__canvas-status').querySelector('*'), presentation).toBeNull()
      expect(container.querySelector('.ui-shell').classList.contains('ui-shell--canvas-status'), presentation).toBe(false)
      unmount()
    }
  })

  it('forwards the toggle props to the status bar and to the canvas status, with a job and idle', () => {
    const toggle = { detailsExpanded: true, detailsControls: 'runs', detailsText: true, detailsPlacement: /** @type {'leading'} */ ('leading') }
    const cases = [
      [{ presentation: 'data' }, '.ui-shell__status'],
      [{ presentation: 'atlas', jobs: [job] }, '.ui-shell__canvas-status'],
      [{ presentation: 'atlas' }, '.ui-shell__canvas-status'],
    ]
    for (const [each, bar] of cases) {
      const { container, unmount } = shell({ ...each, ...runs(), ...toggle })
      const button = details(container, bar)
      const label = `${each.presentation}${each.jobs ? ' with a job' : ''}`
      expect(button, label).not.toBeNull()
      expect(button, label).toHaveAttribute('aria-expanded', 'true')
      expect(button, label).toHaveAttribute('aria-controls', 'runs')
      expect(button.querySelector('.status__details-text'), label).toHaveTextContent('Runs')
      expect(button.parentElement.firstElementChild, label).toBe(button)
      unmount()
    }
  })

  it('makes the screenplay yield the canvas status\'s row, as the atlas and player do', () => {
    const source = fs.readFileSync(path.resolve(import.meta.dirname, '../../../components/svelte/Shell.svelte'), 'utf8')
    const style = source.slice(source.indexOf('<style>') + 7, source.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, '')
    const yields = [...style.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
      .map((m) => ({ selectors: m[1].split(',').map((s) => s.trim()), body: m[2] }))
      .filter((r) => r.selectors.every((s) => s.startsWith('.ui-shell--canvas-status ')) && /(^|;)\s*bottom:\s*24px\s*(;|$)/.test(r.body))
    expect(yields).toHaveLength(1)
    expect(yields[0].selectors.sort()).toEqual(['.ui-shell--canvas-status .ui-shell__atlas', '.ui-shell--canvas-status .ui-shell__player', '.ui-shell--canvas-status .ui-shell__screenplay'])
  })

  it('keeps the idle toggle the same focused node when a job appears over Atlas', async () => {
    const props = { presentation: /** @type {'atlas'} */ ('atlas'), ...runs(), detailsPlacement: /** @type {'leading'} */ ('leading') }
    const { container, rerender } = shell(props)
    const button = details(container, '.ui-shell__canvas-status')
    button.focus()
    expect(document.activeElement).toBe(button)
    await rerender({ ...props, jobs: [job] })
    expect(container.querySelector('.ui-shell__canvas-status .status__job')).not.toBeNull()
    expect(details(container, '.ui-shell__canvas-status')).toBe(button)
    expect(document.activeElement).toBe(button)
  })

  it('draws no details button in either bar without ondetails', () => {
    for (const each of [{ presentation: 'data' }, { presentation: 'atlas', jobs: [job] }]) {
      const { container, unmount } = shell({ ...each, detailsLabel: 'Runs', detailsIcon: 'list-checks' })
      expect(container.querySelector('footer'), each.presentation).not.toBeNull()
      expect(container.querySelector('[data-ui-id="status.details"]'), each.presentation).toBeNull()
      expect(container.querySelector('footer.status--opens'), each.presentation).toBeNull()
      unmount()
    }
  })

  it('falls back to StatusBar\'s own name and glyph when only ondetails is passed', () => {
    for (const [each, bar] of [[{ presentation: 'data' }, '.ui-shell__status'], [{ presentation: 'atlas', jobs: [job] }, '.ui-shell__canvas-status']]) {
      const { container, unmount } = shell({ ...each, ondetails: vi.fn() })
      const button = details(container, bar)
      expect(button, bar).not.toBeNull()
      expect(button).toHaveAccessibleName('Details')
      expect(button.querySelector('i.ph-info')).not.toBeNull()
      unmount()
    }
  })
})
