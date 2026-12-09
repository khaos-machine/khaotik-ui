import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/svelte'
import CharacterDetail from '@khaos-machine/khaotik-ui/components/svelte/CharacterDetail.svelte'
import CharacterSide from '@khaos-machine/khaotik-ui/components/svelte/CharacterSide.svelte'
import CharacterTable from '@khaos-machine/khaotik-ui/components/svelte/CharacterTable.svelte'
import IdentitySide from '@khaos-machine/khaotik-ui/components/svelte/IdentitySide.svelte'
import {
  analysisMark,
  appearanceLabel,
  characterIdentity,
  characterRows,
  coAppearanceBars,
  formatShare,
  linePosition,
  originLabel,
  voiceChoices,
} from '@khaos-machine/khaotik-ui/components/svelte/lib/characters.js'
import { characterItems, characters as engineCharacters, missingPaths, recorder } from './engine-capture.js'
import { ENGINE_OPTIONAL } from './engine-optional.js'

// The Characters destination as data. Moved from Khaos App with its assertions intact
// (catalog app-coverage plan, T2): characters.test.ts, format.test.ts and the analysisMark case.

const voices = [
  { profileId: 'v-bella', name: 'Bella' },
  { profileId: 'v-ryan', name: 'Ryan (Qwen3-TTS-1.7B)' },
  { profileId: 'v-desmond', name: 'Desmond' },
  { profileId: 'v-madison', name: 'Madison' },
]

describe('the voice picker', () => {
  it('puts the same-named voice first and suggests it (audit §3.7)', () => {
    const { items, suggested } = voiceChoices('DESMOND', voices)
    expect(suggested).toBe('v-desmond')
    expect(items[0]?.id).toBe('v-desmond')
    expect(items.map((i) => i.id)).toEqual(['v-desmond', 'v-bella', 'v-ryan', 'v-madison'])
  })

  it('suggests nothing when no voice shares the name, and keeps the listing’s order', () => {
    const { items, suggested } = voiceChoices('FIFTH', voices)
    expect(suggested).toBe('')
    expect(items.map((i) => i.id)).toEqual(['v-bella', 'v-ryan', 'v-desmond', 'v-madison'])
  })

  it('matches the whole name, not a prefix', () => {
    expect(voiceChoices('DES', voices).suggested).toBe('')
  })
})

// Khaos Engine's characters (B3): the `GET /v0/stories/{id}/characters` Rows
// (engine-v0/characters.json) and each `GET /v0/stories/{id}/characters/{characterId}` item
// (engine-v0/character-items.json), as the capture holds them.
const rows = engineCharacters.characters
const items = characterItems
/** @param {string} name */
const item = (name) => {
  const found = items.find((c) => c.name === name)
  if (!found) throw new Error(`no captured character ${name}`)
  return found
}
const madison = item('MADISON')
const madisonRow = /** @type {(typeof rows)[number]} */ (rows.find((r) => r.id === madison.id))
/** CharacterTable with room for every row: jsdom lays nothing out, so none is windowed away. @param {Record<string, unknown>} props */
const renderTable = (props) => {
  const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(rows.length * 40)
  try {
    return render(CharacterTable, { props })
  } finally {
    height.mockRestore()
  }
}

describe("the Characters helpers read only keys Engine's characters hold", () => {
  it('characterRows reads only keys the captured Rows hold', () => {
    const { paths, wrap } = recorder()
    characterRows(rows.map((r) => wrap(r)), null)
    // The empty-input guard: a run over nothing records nothing and would pass vacuously.
    expect(rows.length).toBeGreaterThan(0)
    expect(paths.size).toBeGreaterThan(0)
    // #129: the Found column reads the Row's `origin`.
    expect(paths).toContain('origin')
    expect(missingPaths(rows, paths, 'characters.characters[]', ENGINE_OPTIONAL)).toEqual([])
  })

  it('characterIdentity, originLabel and coAppearanceBars read only keys the captured items hold', () => {
    const { paths, wrap } = recorder()
    for (const c of items) {
      const w = wrap(c)
      characterIdentity(w)
      originLabel(w.origin)
      coAppearanceBars(w.graph_context)
    }
    expect(items.length).toBeGreaterThan(0)
    expect(paths).toContain('graph_context.co_characters[].frequency')
    // #126: "Merged in" reads the item's `absorbed`.
    expect(paths).toContain('absorbed')
    expect(missingPaths(items, paths, 'character-items[]', ENGINE_OPTIONAL)).toEqual([])
  })

  it('CharacterTable reads only keys the captured Rows hold', () => {
    const { paths, wrap } = recorder()
    renderTable({ characters: rows.map((r) => wrap(r)) })
    expect(paths).toContain('scenes')
    expect(missingPaths(rows, paths, 'characters.characters[]', ENGINE_OPTIONAL)).toEqual([])
  })

  it('CharacterSide and CharacterDetail read only keys the captured items hold', async () => {
    const { paths, wrap } = recorder()
    for (const c of items) {
      const w = wrap(c)
      const side = render(CharacterSide, { props: { character: w, graphContext: w.graph_context } })
      side.unmount()
      const detail = render(CharacterDetail, { props: { character: w } })
      await fireEvent.click(screen.getByRole('radio', { name: 'Scenes' }))
      detail.unmount()
    }
    expect(paths).toContain('scenes[].heading')
    expect(paths).toContain('aliases')
    expect(missingPaths(items, paths, 'character-items[]', ENGINE_OPTIONAL)).toEqual([])
  })
})

describe("the table rows take Engine's Rows", () => {
  it("carry each captured Row's lines and scenes", () => {
    const shown = characterRows(rows, null)
    expect(shown.map((r) => [r.id, r.name, r.lines, r.scenes])).toEqual(rows.map((r) => [r.id, r.name, r.lines, r.scenes]))
    expect(shown[0]).toMatchObject({ id: madisonRow.id, name: 'MADISON', lines: 153, scenes: 31 })
  })

  it('leave a count Engine did not send blank, never 0 (D96)', () => {
    const [row] = characterRows([{ id: 'c1', name: 'GUARD' }], null)
    expect(row?.lines).toBeNull()
    expect(row?.scenes).toBeNull()
  })

  // #129: the Found column's value.
  it("carry each captured Row's origin, and '' for a Row that sends none", () => {
    expect(characterRows(rows, null).map((r) => r.origin)).toEqual(rows.map((r) => r.origin))
    expect(rows.every((r) => r.origin === 'parsed')).toBe(true)
    // ILLUSTRATIVE (D62, as D74 widened it): a captured Row with `origin: 'person'`; the capture has none.
    expect(characterRows([{ ...madisonRow, origin: 'person' }], null)[0]?.origin).toBe('person')
    expect(characterRows([{ id: 'c1', name: 'GUARD' }], null)[0]?.origin).toBe('')
  })

  it('carry the cast voice, and say when a character is not cast', () => {
    const castings = [{ characterId: madisonRow.id, voiceProfileId: 'v-madison', voiceProfileName: 'Madison' }]
    const shown = characterRows(rows, castings)
    expect(shown[0]?.cast).toBe('Madison')
    expect(shown[1]?.cast).toBe('Not cast')
    expect(characterRows(rows, null)[1]?.cast).toBe('')
  })
})

describe("the Identity rows take Engine's item", () => {
  it('say Lines, and the scenes it is in or named in, and nothing Engine does not send', () => {
    expect(characterIdentity(madison)).toEqual([
      ['Lines', '153'],
      ['In or named in', '31 scenes'],
    ])
  })

  it('say one scene in the singular', () => {
    const one = items.find((c) => c.scenes.length === 1)
    expect(one, 'a captured character in one scene').toBeTruthy()
    expect(characterIdentity(/** @type {typeof madison} */ (one))[1]).toEqual(['In or named in', '1 scene'])
  })

  it('leave out a row whose count Engine did not send', () => {
    expect(characterIdentity({ id: 'c2', name: 'GUARD' })).toEqual([])
  })

  // #126, D-3: the names `absorbed` holds, as sent, in Engine's order, joined with ", ".
  it('say "Merged in" with the absorbed names, last, only when absorbed is a non-empty array', () => {
    // ILLUSTRATIVE (D62, as D74 widened it): Madison's captured item, its `absorbed` holding two
    // captured characters' `{id, name}`. Every captured item's `absorbed` is empty. The pair is not
    // in alphabetical order, so a sort of the names fails this test.
    const absorbed = [item('JASON'), item('DESMOND')].map((c) => ({ id: c.id, name: c.name }))
    expect(characterIdentity({ ...madison, absorbed })).toEqual([
      ['Lines', '153'],
      ['In or named in', '31 scenes'],
      ['Merged in', 'JASON, DESMOND'],
    ])
    expect(madison.absorbed).toEqual([])
    expect(characterIdentity(madison).map(([label]) => label)).not.toContain('Merged in')
    const { absorbed: _absorbed, ...unsent } = madison
    expect(characterIdentity(unsent).map(([label]) => label)).not.toContain('Merged in')
  })
})

describe('originLabel', () => {
  // #125, #143: Alpine's words. `person` is "Added": a person added the character, in review or
  // by hand. Any other value is shown as sent, including a name Object.prototype holds
  // (`toString`), so the lookup is own-key only.
  it.each([
    ['parsed', 'From the script'],
    ['person', 'Added'],
    ['other', 'other'],
    ['toString', 'toString'],
    [undefined, ''],
  ])('says %s as %j', (origin, label) => {
    expect(originLabel(origin)).toBe(label)
  })
})

describe("CharacterTable draws Engine's Rows", () => {
  it('labels the scenes column "In or named in" and shows each Row\'s count under it', () => {
    renderTable({ characters: rows })
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent?.trim())
    expect(headers).toEqual(['Name', 'Lines', 'In or named in', 'Found'])
    const body = screen.getAllByRole('row').map((r) => within(r).queryAllByRole('gridcell').map((c) => c.textContent?.trim() ?? '')).filter((c) => c.length)
    expect(body).toEqual(rows.map((r) => [r.name, String(r.lines), String(r.scenes), 'From the script']))
    expect(body[0]).toEqual(['MADISON', '153', '31', 'From the script'])
  })

  // #139, D-7 and #111, D-8: Engine sends no character standing and no cast, so an Engine-only
  // host gets no An column and no pinned Narrator row.
  it('draws no voice column, no headshot, no An column and no Narrator row without the host passing them', () => {
    const { container } = renderTable({ characters: rows })
    expect(screen.queryByRole('columnheader', { name: 'Voice' })).toBeNull()
    expect(container.querySelector('.ui-character-table__voice')).toBeNull()
    expect(container.querySelector('.ui-character-table__avatar')).toBeNull()
    expect(screen.queryByRole('columnheader', { name: 'An' })).toBeNull()
    expect(container.querySelector('[data-ui-id="story.characters.row.@narrator"]')).toBeNull()
  })
})

describe('CharacterTable draws what a host that reads voices and images passes', () => {
  // A host that reads voices casts, so it passes `narratorCast` and keeps the Narrator row: the
  // count of unknown voices is every Row but Madison's, plus the Narrator's.
  it('draws the Voice column with readiness, and the headshot with portraits', () => {
    const { container } = renderTable({
      characters: rows,
      narratorCast: 'Not set',
      readiness: { [madisonRow.id]: { state: 'ready', label: 'Madison' } },
      appearance: { [madisonRow.id]: 'portrait' },
      portraits: { [madisonRow.id]: 'madison.webp' },
    })
    expect(screen.getByRole('columnheader', { name: 'Voice' })).toBeInTheDocument()
    expect(container.querySelector('.ui-character-table__voice[data-state="ready"]')).not.toBeNull()
    expect(container.querySelectorAll('.ui-character-table__voice[data-state="unknown"]').length).toBe(rows.length)
    const avatar = /** @type {HTMLElement} */ (screen.getByRole('img', { name: 'Selected character headshot' }))
    expect(avatar.querySelector('img')).not.toBeNull()
  })
})

describe("CharacterSide draws Engine's item", () => {
  it('says "In or named in" in Identity, with the origin as From the script, and no "Named in" row', () => {
    render(CharacterSide, { props: { character: madison, graphContext: madison.graph_context } })
    const identity = within(screen.getByRole('region', { name: /Identity/ }))
    expect(identity.getByRole('group', { name: 'In or named in' })).toHaveTextContent('31 scenes')
    expect(identity.getByText('From the script')).toBeInTheDocument()
    expect(screen.queryByText('Named in')).toBeNull()
    expect(screen.queryByText('Share')).toBeNull()
  })

  it('draws no voice, mention or headshot surface, and none disabled', () => {
    const { container } = render(CharacterSide, { props: { character: madison, graphContext: madison.graph_context } })
    expect(screen.queryByRole('region', { name: /Casting/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Design a voice/ })).toBeNull()
    expect(screen.queryByRole('region', { name: /Mentions/ })).toBeNull()
    expect(container.querySelector('[data-ui-id^="story.inspector.mention"]')).toBeNull()
    expect(container.querySelector('.ui-character-side__portrait')).toBeNull()
    expect(container.querySelectorAll('[disabled], [aria-disabled="true"]')).toHaveLength(0)
  })

  // A guard, not a red (plan B3, F1): CharacterSide already draws the bars. It fails if the key
  // `co_characters` is renamed at lib/characters.js, or the sort's comparator is flipped.
  it("draws the captured item's co_characters as its Appears with bars, in Engine's order", () => {
    const { container } = render(CharacterSide, { props: { character: madison, graphContext: madison.graph_context } })
    const shown = [...container.querySelectorAll('.barchart__label')].map((th) => th.textContent)
    const sent = madison.graph_context.co_characters.filter((c) => c.name !== '').map((c) => c.name)
    expect(sent.length).toBeGreaterThan(1)
    expect(shown).toEqual(sent)
  })

  it("draws Engine's aliases as matched names, and a host's mentions and stranded aliases when it passes them", () => {
    const stranded = { characterId: madison.id, characterName: 'MADISON', alias: 'Madi', mentions: [{ id: 'ref_1', name: 'Madi', sceneId: 's1', lineNumber: 4, lineText: 'Madi, wait.' }] }
    render(CharacterSide, { props: { character: madison, stranded, mentions: { kind: 'loaded', mentions: [] } } })
    const aliases = within(screen.getAllByRole('region', { name: /Aliases/ })[0] ?? document.body)
    expect(aliases.getAllByText('Madi').length).toBeGreaterThan(0)
    expect(screen.getByRole('group', { name: 'Mentions matched through “Madi”' })).toBeInTheDocument()
    expect(screen.getByText(/No line names MADISON through a bound mention yet/)).toBeInTheDocument()
  })

  // The Aliases count is the length of Engine's own `aliases` list, read directly and
  // unfiltered (frame decision 5: no filtering inside a list before counting it).
  it("counts Engine's aliases list as sent, unfiltered", () => {
    const aliasCount = () => document.querySelector('[data-ui-id="story.inspector.aliases"] .section__count')?.textContent
    const { unmount } = render(CharacterSide, { props: { character: madison } })
    expect(aliasCount()).toBe(String(madison.aliases.length))
    unmount()
    render(CharacterSide, { props: { character: { ...madison, aliases: ['MADISON', 'Madi', 'Mads'] } } })
    expect(aliasCount()).toBe('3')
  })

  it('shows no Aliases count for an item with no aliases list, never 0', () => {
    const { aliases: _aliases, ...listless } = madison
    render(CharacterSide, { props: { character: listless } })
    expect(document.querySelector('[data-ui-id="story.inspector.aliases"]')).not.toBeNull()
    expect(document.querySelector('[data-ui-id="story.inspector.aliases"] .section__count')).toBeNull()
  })

  // M-3: the headshot already renders nothing without its prop.
  it('draws no headshot without a portrait', () => {
    const { container } = render(CharacterSide, { props: { character: madison } })
    expect(container.querySelector('.ui-character-side__portrait')).toBeNull()
  })
})

describe("CharacterDetail draws Engine's item", () => {
  it("offers no Lines, Images or Recordings view without the host's reads", () => {
    render(CharacterDetail, { props: { character: madison } })
    const views = within(screen.getByRole('radiogroup', { name: 'Character view' }))
    expect(views.getAllByRole('radio').map((r) => r.getAttribute('value'))).toEqual(['scenes', 'analysis'])
    for (const name of ['Lines', 'Images', 'Recordings']) expect(views.queryByRole('radio', { name })).toBeNull()
    expect(views.getByRole('radio', { name: 'Scenes' })).toBeInTheDocument()
    expect(views.getByRole('radio', { name: 'Analysis' })).toBeInTheDocument()
  })

  it("lists the item's scenes by their heading, numbered from their index", () => {
    render(CharacterDetail, { props: { character: madison } })
    const grid = within(screen.getByRole('grid', { name: 'Scenes with MADISON' }))
    expect(grid.getByText(madison.scenes[0]?.heading ?? '')).toBeInTheDocument()
    expect(grid.getAllByText(String((madison.scenes[0]?.index ?? 0) + 1)).length).toBeGreaterThan(0)
  })

  it("offers the views a host passes reads for, and heads a mention's lines with the scene's heading", async () => {
    const scene = madison.scenes[0]
    const mention = { wording: 'Madi', occurrences: [{ referenceId: 'ref_1', sceneId: scene?.id ?? '', lineNumber: 4, lineText: 'Madi, wait.' }] }
    const { rerender } = render(CharacterDetail, {
      props: { character: madison, dialogues: { kind: 'loaded', lines: [] }, images: { kind: 'loaded', rows: [] }, recordings: { kind: 'loaded', recordings: [] } },
    })
    const views = within(screen.getByRole('radiogroup', { name: 'Character view' }))
    expect(views.getAllByRole('radio').map((r) => r.getAttribute('value'))).toEqual(['lines', 'scenes', 'analysis', 'images', 'recordings'])
    await fireEvent.click(views.getByRole('radio', { name: 'Images' }))
    expect(screen.queryByRole('grid', { name: 'Scenes with MADISON' })).toBeNull()
    // jsdom lays nothing out; give the mention lines room, so none is windowed away.
    const height = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
    try {
      await rerender({ character: madison, scenes: madison.scenes, mention })
    } finally {
      height.mockRestore()
    }
    expect(screen.getByText(`S${(scene?.index ?? 0) + 1} · ${scene?.heading}`, { exact: false })).toBeInTheDocument()
  })

  // M-3: Build appearance and the headshot already render nothing without onBuildAppearance.
  it('offers no Build appearance without the host offering it', () => {
    render(CharacterDetail, { props: { character: madison } })
    expect(screen.queryByRole('button', { name: 'Build appearance…' })).toBeNull()
  })
})

describe('IdentitySide', () => {
  it('says a parsed origin as From the script', () => {
    render(IdentitySide, { props: { kind: 'location', item: { id: 'loc_1', name: 'Airport', origin: 'parsed' } } })
    expect(screen.getByText('From the script')).toBeInTheDocument()
    expect(screen.queryByText('parsed')).toBeNull()
  })
})

describe('a line’s position', () => {
  it('counts the speaker’s lines in the same scene, in order, from 1', () => {
    const lines = [
      { element_id: 'a', scene_id: 's1' },
      { element_id: 'b', scene_id: 's2' },
      { element_id: 'c', scene_id: 's2' },
      { element_id: 'd', scene_id: 's2' },
    ]
    expect(linePosition(lines, 'c')).toEqual({ n: 2, of: 3 })
    expect(linePosition(lines, 'gone')).toBeNull()
  })
})

describe('formatShare', () => {
  it('is one decimal and a percent sign, with no space, for every value', () => {
    expect([28.43, 15.1, 14.5, 1.25, 0.9, 0].map(formatShare)).toEqual(['28.4%', '15.1%', '14.5%', '1.3%', '0.9%', '0.0%'])
  })
})

describe('analysisMark', () => {
  it('marks current ready and stale stale, and an absent analysis with nothing', () => {
    expect(analysisMark({ state: 'current' })).toBe('ready')
    expect(analysisMark({ state: 'stale' })).toBe('stale')
    expect(analysisMark({ state: 'none' })).toBeNull()
    expect(analysisMark(undefined)).toBeNull()
  })
})

describe('appearanceLabel', () => {
  it('says each appearance state, and an unknown one as unavailable', () => {
    expect(appearanceLabel('portrait')).toBe('Selected character headshot')
    expect(appearanceLabel('none')).toBe('No appearance yet')
    expect(appearanceLabel('surprise')).toBe('Appearance status unavailable')
    expect(appearanceLabel(undefined)).toBe('Appearance status unavailable')
  })
})

describe('coAppearanceBars', () => {
  it("ranks the engine's co-characters most-first by its own frequency, and drops a nameless one", () => {
    const graph = { co_characters: [{ name: 'JETTA', frequency: 3 }, { name: '', frequency: 9 }, { name: 'DESMOND', frequency: 12 }] }
    expect(coAppearanceBars(graph)).toEqual([
      { label: 'DESMOND', value: 12 },
      { label: 'JETTA', value: 3 },
    ])
  })

  it('is empty when the engine measured none', () => {
    expect(coAppearanceBars(null)).toEqual([])
    expect(coAppearanceBars({})).toEqual([])
  })
})
