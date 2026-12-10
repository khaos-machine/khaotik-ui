import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { render } from '@testing-library/svelte'
import { createRawSnippet } from 'svelte'
import Shell from '@khaos-machine/khaotik-ui/components/svelte/Shell.svelte'
import Toolbar from '@khaos-machine/khaotik-ui/components/svelte/Toolbar.svelte'
import StatusBar from '@khaos-machine/khaotik-ui/components/svelte/StatusBar.svelte'

// Recorded at 0.212.0 for #87 and #89, which add only optional props. A deliberate change to
// these bars updates the snapshot and says so in its commit.
//
// The record is the toolbar and the two status footers, as element lists: formatting, comment
// anchors and Svelte's scoped hashes cannot turn it red; an element added, removed or moved can.
// Values made by a counter ($props.id(), Ark's radio groups: their ids, the references to them and
// the radios' `name`) are renamed id1, id2, … in order of first appearance, wherever they appear in
// an attribute value, so the record does not depend on which tests ran before it, and the
// references between elements are still recorded. A counter-made value is one that differs in the
// same case's second render, element for element; a fixed id (`toolbar-why-…`) is the same in both
// renders and stays raw.

const mark = (text) => createRawSnippet(() => ({ render: () => `<p data-mark="${text}">${text}</p>` }))

const all = (root) => [root, ...root.querySelectorAll('*')]

/** The attribute values of `root` that differ in `twin`, the same elements from a second render. */
const counterMade = (root, twin) => {
  const mine = all(root)
  const theirs = all(twin)
  expect(theirs.map((el) => el.tagName), 'the second render has the same elements').toEqual(mine.map((el) => el.tagName))
  return mine.flatMap((el, i) => [...el.attributes].filter((a) => theirs[i].getAttribute(a.name) !== a.value).map((a) => a.value))
}

// Each element under (and including) root: depth, tag, sorted attributes with Svelte's scoped
// hashes stripped, and its own non-whitespace text. `made` lists the counter-made values.
const elements = (root, made) => {
  // Numbered by first appearance; replaced longest first, so a value that holds another (c1 in
  // c10, an id in its label's id) is renamed whole.
  const names = [...new Set(made)].map((value, i) => [value, `id${i + 1}`]).sort(([a], [b]) => b.length - a.length)
  const named = (value) => names.reduce((v, [made, n]) => v.split(made).join(n), value)
  return all(root).map((el) => {
    let depth = 0
    for (let p = el; p !== root; p = p.parentElement) depth += 1
    const attrs = [...el.attributes].map((a) => `${a.name}="${named(a.value.replace(/\s?svelte-[a-z0-9]+/g, '').trim())}"`).sort().join(' ')
    const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).filter(Boolean).join(' ')
    return `${'  '.repeat(depth)}${el.tagName.toLowerCase()} ${attrs}${text ? ` "${text}"` : ''}`
  }).join('\n')
}

/** Renders twice; records the first render's `selectors`, each found once, in order. */
const record = (Component, props, selectors) => {
  const { container } = render(Component, props)
  const again = render(Component, props).container
  return selectors.map((selector) => {
    const found = container.querySelectorAll(selector)
    expect(found, selector).toHaveLength(1)
    return elements(found[0], counterMade(found[0], again.querySelector(selector)))
  }).join('\n\n')
}

const modes = [{ value: 'overview', label: 'Overview' }, { value: 'data', label: 'Data' }, { value: 'atlas', label: 'Atlas' }]
const workspaces = [{ value: 'story', label: 'Story' }, { value: 'review', label: 'Review' }]
const commands = [
  { id: 'character.new', label: 'New Character', icon: 'user-plus' },
  { id: 'scene.read', label: 'Read scene', icon: 'play', disabledReason: 'DESMOND has no voice' },
]
const engine = { state: 'ready', label: 'Engine ready' }
const result = { text: 'Saved DESMOND' }
const data = { title: 'BROKEN IN 4 PLACES', modes, workspaces, commands, engine, result, presentation: 'data', table: mark('table') }

describe('the toolbar and status bars, recorded before #87 and #89', () => {
  it('matches the recorded element list: Toolbar alone', () => {
    const status = createRawSnippet(() => ({
      render: () => '<span><span data-toolbar-message>Story update failed</span><button type="button">Retry</button></span>',
    }))
    expect(record(Toolbar, { title: 'BROKEN IN 4 PLACES', modes, mode: 'data', commands, status }, ['.toolbar'])).toMatchSnapshot()
  })

  it('matches the recorded element list: Shell, Data, idle', () => {
    expect(record(Shell, data, ['.toolbar', '.ui-shell__status footer'])).toMatchSnapshot()
  })

  it('matches the recorded element list: Shell, Data, failed', () => {
    expect(record(Shell, { ...data, snapshotError: 'khaosd is not running.', onRetrySnapshot: () => {} }, ['.toolbar'])).toMatchSnapshot()
  })

  it('matches the recorded element list: Shell, Atlas, a job running', () => {
    const jobs = [{ id: 'render', label: 'Rendering scene 3', progress: { completed: 2, total: 5 }, elapsedMs: 65000 }]
    expect(record(Shell, { presentation: 'atlas', atlas: mark('atlas'), jobs }, ['.ui-shell__canvas-status footer'])).toMatchSnapshot()
  })
})

// Recorded at 0.213.0 for #162 and #163, which add only optional props: with `ondetails` and none
// of them, the details button and the bars around it are unchanged.
describe('the status bars with ondetails, recorded before #162 and #163', () => {
  const details = { ondetails: () => {}, detailsLabel: 'Runs', detailsIcon: 'clock-counter-clockwise' }
  const jobs = [{ id: 'render', label: 'Rendering scene 3', progress: { completed: 2, total: 5 }, elapsedMs: 65000 }]

  it('matches the recorded element list: Shell, Data, with ondetails', () => {
    expect(record(Shell, { ...data, ...details }, ['.ui-shell__status footer'])).toMatchSnapshot()
  })

  it('matches the recorded element list: Shell, Atlas, a job running, with ondetails', () => {
    expect(record(Shell, { presentation: 'atlas', atlas: mark('atlas'), jobs, ...details }, ['.ui-shell__canvas-status footer'])).toMatchSnapshot()
  })

  it('matches the recorded element list: StatusBar alone, with ondetails and a result with Undo and Dismiss', () => {
    const withActions = { text: 'Saved DESMOND', undo: () => {}, dismiss: () => {} }
    expect(record(StatusBar, { engine, result: withActions, ...details }, ['footer'])).toMatchSnapshot()
  })
})

// Recorded at 0.214.0 for #169, which makes the phone layout the host's opt-in: at a measured
// width, the toolbar and the data, with the root's mode first. Case 1 passes `phone` before Shell
// takes it, so it records the phone layout every narrow Shell had. The width is mocked for
// `.ui-shell` alone, inside this describe, as shell-narrow.test.js does.
describe('Shell at a measured width, recorded before #169', () => {
  const group = (id, panels = [id]) => ({ kind: 'group', id: `g-${id}`, panels, active: panels[0] })
  const layout = { kind: 'split', id: 'root', direction: 'row', fixed: 'start', size: 220, children: [group('source'), {
    kind: 'split', id: 'right', direction: 'row', fixed: 'end', size: 300,
    children: [{ kind: 'split', id: 'middle', direction: 'row', fixed: 'start', size: 420, children: [group('table'), group('detail')] }, group('inspector', ['inspector', 'activity'])],
  }] }
  const panels = { source: { label: 'Story' }, table: { label: 'Table' }, detail: { label: 'Detail' }, inspector: { label: 'Inspector' }, activity: { label: 'Activity' } }
  const sections = [{ id: 'story', label: 'Story', items: [{ id: 'characters', label: 'Characters', icon: 'user' }, { id: 'scenes', label: 'Scenes', icon: 'film-slate' }] }]
  const panes = [{ id: 'source', label: 'Source list', icon: 'sidebar-simple', shown: true }, { id: 'inspector', label: 'Inspector', icon: 'sidebar', shown: true }]
  const narrowCommands = [{ id: 'cast', label: 'Cast voice', icon: 'microphone' }, { id: 'read', label: 'Read scene', icon: 'play', disabledReason: 'DESMOND has no voice' }]
  const props = {
    presentation: 'data', layout, panels, sections, workspaces, destination: 'characters', modes, panes, commands: narrowCommands,
    filter: '', filterLabel: 'Filter characters', hasSelection: false, table: mark('table'), detail: mark('detail'), side: mark('side'),
  }
  let width = 0
  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get() { return this.classList?.contains('ui-shell') ? width : 0 } })
  })
  afterEach(() => {
    delete HTMLElement.prototype.clientWidth
    width = 0
  })
  const measured = (w, extra = {}) => {
    width = w
    const elements = record(Shell, { ...props, ...extra }, ['.toolbar', '.ui-shell__data'])
    return `data-mode="${document.querySelector('.ui-shell').getAttribute('data-mode')}"\n\n${elements}`
  }

  it('matches the recorded element list: Shell at 390, with phone', () => {
    expect(measured(390, { phone: true })).toMatchSnapshot()
  })

  it('matches the recorded element list: Shell at 768', () => {
    expect(measured(768)).toMatchSnapshot()
  })

  it('matches the recorded element list: Shell at 1440', () => {
    expect(measured(1440)).toMatchSnapshot()
  })
})
