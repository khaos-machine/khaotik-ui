import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

// Every kit component whose own layers declare a z-index isolates its root box
// (khaos-machine/khaotik-ui#116, after #115).
//
// A z-indexed layer inside a component with no stacking context of its own competes
// with the host's layers: host content at z 1, such as Alpine's Runs drawer, painted
// under StoryAtlas's canvas. Isolating the root paints all of the component's layers
// as one box, at z 0 in the host's context.
//
// jsdom computes no stacking and resolves no stylesheets (RULES.md, "Testing and
// delivery", class 1), so this reads the source. Comments are stripped first, as in
// token-refs.test.js: prose that names `z-index` is not a z-index.
//
// A z-bearing part under internal/ counts toward every component that imports it,
// unless the part is portalled out of that component's box (PORTALLED_PARTS).
//
// Every z-bearing component needs one LAYERING entry, of one of four kinds:
//   root: sel       the unconditional `sel` rule isolates, once, and never
//                   becomes `display: contents`;
//   overlay: true   every own z-index is a literal integer at the overlay tier, >= 20;
//   portalled: [p]  its z comes only from these parts, each portalled;
//   partOf: parent  it renders inside `parent`, whose root isolates.

const LIB = join(import.meta.dirname, '../../..', 'components/svelte')

const read = (file) => readFileSync(join(LIB, file), 'utf8')

const styleOf = (source) => (source.match(/<style>([\s\S]*)<\/style>/)?.[1] ?? '')
  .replace(/\/\*[\s\S]*?\*\//g, '')

const markupOf = (source) => {
  const styleAt = source.indexOf('<style>')
  const end = styleAt === -1 ? source.length : styleAt
  const scriptEnd = source.lastIndexOf('</script>', end)
  const start = scriptEnd === -1 ? 0 : scriptEnd + '</script>'.length
  return source.slice(start, end).replace(/<!--[\s\S]*?-->/g, '')
}

// A selector list split on top-level commas only: `:is(.a, .b)` stays one item.
const selectorList = (sel) => {
  const items = []
  let depth = 0
  let current = ''
  for (const ch of sel) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) { items.push(current.trim()); current = ''; continue }
    current += ch
  }
  items.push(current.trim())
  return items.filter(Boolean)
}

// The depth-0 style rules. At-rule blocks (@media, @container, @supports...) are skipped.
const topRules = (css) => {
  const rules = []
  let i = 0
  while (i < css.length) {
    const open = css.indexOf('{', i)
    if (open === -1) break
    const prelude = css.slice(i, open).trim()
    let depth = 1
    let j = open + 1
    while (j < css.length && depth > 0) {
      if (css[j] === '{') depth++
      if (css[j] === '}') depth--
      j++
    }
    if (!prelude.startsWith('@')) rules.push({ selector: prelude, body: css.slice(open + 1, j - 1) })
    i = j
  }
  return rules
}

// The innermost rules at every depth: D108's reach, from shell.test.js's isolation case.
const allRules = (css) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map((m) => ({ selector: m[1].trim(), body: m[2] }))

const declared = (body, property) => [...body.matchAll(new RegExp(`(?:^|[;\\s])${property}\\s*:\\s*([^;]+)`, 'g'))]
  .map((m) => m[1].trim())

const zValues = (css) => [...css.matchAll(/z-index\s*:\s*([^;}]+)/g)].map((m) => m[1].replace(/!important/, '').trim())

const isLiteralInt = (value) => /^[-+]?\d+$/.test(value)

// True when a z-index can lift a layer: anything but a literal integer <= 0, which
// includes var(), calc() and keywords. Markup that sets z-index counts too.
const zBearing = (source) => {
  if (zValues(styleOf(source)).some((v) => !(isLiteralInt(v) && Number(v) <= 0))) return true
  const markup = markupOf(source)
  return /style="[^"]*z-index/.test(markup) || /style:z-index/.test(markup)
}

const parts = (source) => [...source.matchAll(/from\s+['"]\.\/internal\/(\w+)\.svelte['"]/g)].map((m) => m[1])

const partBearing = new Map()
const isBearingPart = (name) => {
  if (!partBearing.has(name)) partBearing.set(name, zBearing(read(`internal/${name}.svelte`)))
  return partBearing.get(name)
}

const components = readdirSync(LIB).filter((f) => f.endsWith('.svelte')).map((f) => f.replace(/\.svelte$/, ''))
const sources = Object.fromEntries(components.map((name) => [name, read(`${name}.svelte`)]))

const computed = components
  .filter((name) => zBearing(sources[name]) || parts(sources[name]).some(isBearingPart))
  .sort()

const PORTALLED_PARTS = ['ContextualDialog', 'ProjectReferencePicker']

const LAYERING = {
  StoryAtlas: { root: '.ui-story-atlas' },
  StoryPlayback: { root: '.ui-story-playback' },
  Player: { root: '.ui-player' },
  StoryPlayer: { root: '.player' },
  Dock: { root: '.dock' },
  ProjectCard: { root: '.project' },
  SegmentedControl: { root: ':global(.ui-segmented)' },
  ShotInspector: { root: '.ui-shot' },
  // D108, #115: the host's dialogs paint above every shell layer. Moved from
  // shell.test.js, 'isolates the shell, once'.
  Shell: { root: '.ui-shell' },

  ConfirmDialog: { overlay: true },
  Menu: { overlay: true },
  Popover: { overlay: true },
  Sheet: { overlay: true },
  Toasts: { overlay: true },
  ProviderSetup: { overlay: true },

  ComposerExportDialog: { portalled: ['ContextualDialog'] },
  PictureTimingReview: { portalled: ['ContextualDialog'] },
  SceneShotPlanner: { portalled: ['ContextualDialog'] },
  ObjectAppearanceWorkbench: { portalled: ['ProjectReferencePicker'] },
  PlaceAppearanceWorkbench: { portalled: ['ContextualDialog', 'ProjectReferencePicker'] },

  StoryAtlasCanvas: { partOf: 'StoryAtlas' },
}

const ofKind = (kind) => Object.entries(LAYERING).filter(([, entry]) => kind in entry)

describe('every z-bearing component has a layering entry (#116)', () => {
  it('the LAYERING keys are exactly the z-bearing components', () => {
    expect(Object.keys(LAYERING).sort()).toEqual(computed)
  })
})

describe('root: the component isolates its root box, once', () => {
  it.each(ofKind('root'))('%s', (name, { root }) => {
    const css = styleOf(sources[name])
    const rules = allRules(css).filter((r) => selectorList(r.selector).includes(root))
    expect(rules.flatMap((r) => declared(r.body, 'isolation')), `isolation on ${root}, at every depth`).toEqual(['isolate'])
    expect(rules.flatMap((r) => declared(r.body, 'display')), `${root} is never display: contents`).not.toContain('contents')
    const isolating = topRules(css)
      .filter((r) => selectorList(r.selector).includes(root) && declared(r.body, 'isolation').includes('isolate'))
      .map((r) => selectorList(r.selector))
    expect(isolating, `the isolate sits in the bare, unconditional ${root} rule`).toEqual([[root]])
  })
})

describe('overlay: every own z-index is at the overlay tier', () => {
  it.each(ofKind('overlay'))('%s', (name) => {
    const values = zValues(styleOf(sources[name]))
    expect(values.length).toBeGreaterThan(0)
    for (const v of values) {
      expect(isLiteralInt(v), `z-index: ${v} is a literal integer`).toBe(true)
      expect(Number(v), `z-index: ${v}`).toBeGreaterThanOrEqual(20)
    }
  })
})

describe('portalled: the z comes only from portalled parts', () => {
  it.each(ofKind('portalled'))('%s', (name, { portalled }) => {
    const source = sources[name]
    expect(zBearing(source), `${name} declares a z-index itself`).toBe(false)
    expect(parts(source).filter(isBearingPart).sort()).toEqual([...portalled].sort())
    for (const part of portalled) expect(PORTALLED_PARTS).toContain(part)
  })
})

describe('PORTALLED_PARTS: every z-indexed class renders inside a bare <Portal>', () => {
  it.each(PORTALLED_PARTS)('%s', (part) => {
    const source = read(`internal/${part}.svelte`)
    expect(source).toMatch(/import\s*\{\s*Portal\s*\}\s*from\s*['"]@ark-ui\/svelte\/portal['"]/)
    const markup = markupOf(source)
    const open = markup.indexOf('<Portal>')
    const close = markup.indexOf('</Portal>', open)
    expect(open, 'a bare <Portal> open tag').toBeGreaterThan(-1)
    expect(close, 'a </Portal> close tag').toBeGreaterThan(open)
    const zRules = allRules(styleOf(source)).filter((r) => declared(r.body, 'z-index').length > 0)
    expect(zRules.length).toBeGreaterThan(0)
    for (const rule of zRules) {
      const classes = [...rule.selector.matchAll(/\.([\w-]+)/g)].map((m) => m[1])
      expect(classes.length, `${rule.selector} names a class`).toBeGreaterThan(0)
      for (const cls of classes) {
        const at = [...markup.matchAll(new RegExp(`(?<![\\w-])${cls}(?![\\w-])`, 'g'))].map((m) => m.index)
        expect(at.length, `${cls} appears in the markup`).toBeGreaterThan(0)
        for (const i of at) {
          expect(i > open && i < close, `${cls} at ${i} renders inside <Portal> (${open}-${close})`).toBe(true)
        }
      }
    }
  })
})

describe('partOf: the component renders inside an isolating parent', () => {
  it.each(ofKind('partOf'))('%s', (name, { partOf }) => {
    expect(sources[partOf]).toMatch(new RegExp(`from\\s+['"]\\./${name}\\.svelte['"]`))
    expect(LAYERING[partOf]).toHaveProperty('root')
  })
})
