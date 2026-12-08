import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, cleanup, within } from '@testing-library/svelte'
import StoryOverview from '@khaos-machine/khaotik-ui/components/svelte/StoryOverview.svelte'
import StoryOverviewOutline from '@khaos-machine/khaotik-ui/components/svelte/StoryOverviewOutline.svelte'
import StoryOverviewSide from '@khaos-machine/khaotik-ui/components/svelte/StoryOverviewSide.svelte'
import StoryOverviewStrip from '@khaos-machine/khaotik-ui/components/svelte/StoryOverviewStrip.svelte'
import StoryOverviewScreen from '@khaos-machine/khaotik-ui/components/svelte/StoryOverviewScreen.svelte'
import { analysis, missingPaths, recorder } from '../engine-capture.js'
import { ENGINE_OPTIONAL } from '../engine-optional.js'

// Khaos Engine's `GET /v0/stories/{id}/analysis` carries the story-wide documents as
// `premise`, `structure` and `coverage`, each `{analysis, madeBy}`. The Overview takes each
// `analysis` as its section's read, and the structure's `madeBy` beside it. The capture is
// src/data/engine-v0/analysis.json (Engine 0.4.0).

const loaded = (data) => ({ kind: 'loaded', data })
const PARTS = /** @type {const} */ (['premise', 'structure', 'coverage'])
// Every switch that draws more of a read, so the run reaches every key the family can read.
const EVERYTHING = { advanced: true, showStructureActs: true, showCoverageActs: true, showSceneEntries: true, showMeasuredStructure: true, showPassStates: true, showEmptyResults: true, showSkippedPairs: true, showEvidenceScenes: true }

/** Opens every folded section, then each panel's detail in turn. */
async function openEverything() {
  const unfold = async () => {
    for (let round = 0; round < 6; round++) {
      const folded = screen.queryAllByRole('button').filter((b) => b.getAttribute('aria-expanded') === 'false' && !/^(Show|Hide) all/.test(b.getAttribute('aria-label') ?? ''))
      if (!folded.length) return
      for (const b of folded) await fireEvent.click(b)
    }
  }
  await unfold()
  for (const name of ['Coverage', 'Characters', 'Production']) {
    const more = screen.queryByRole('button', { name: `Show all: ${name}` })
    if (more) {
      await fireEvent.click(more)
      await unfold()
    }
  }
}

describe('the story overview reads what Engine sends', () => {
  for (const part of PARTS) {
    it(`reads only keys the captured ${part} holds`, async () => {
      const entry = analysis[part]
      // The empty-input guard: a run over nothing records nothing and would pass vacuously.
      expect(entry?.analysis).toBeTruthy()
      const { paths, wrap } = recorder()
      const e = wrap(entry)
      const props = { ...EVERYTHING, [part]: loaded(e.analysis), ...(part === 'structure' ? { structureMadeBy: e.madeBy } : {}) }
      render(StoryOverview, { props })
      await openEverything()
      cleanup()
      render(StoryOverviewOutline, { props: { ...props, showIncompleteCoverage: true, showRunning: true } })
      cleanup()
      render(StoryOverviewStrip, { props })
      cleanup()
      // The side pane reads a selected turn from the structure and a selected character from coverage.
      const selections = part === 'structure' ? entry.analysis.names.points.map((_, index) => ({ kind: 'turn', index })) : part === 'coverage' ? entry.analysis.characters.map((_, index) => ({ kind: 'character', index })) : []
      for (const selected of selections) {
        render(StoryOverviewSide, { props: { ...props, selected } })
        cleanup()
      }
      expect(paths.size).toBeGreaterThan(0)
      expect(missingPaths([entry], paths, `analysis.${part}`, ENGINE_OPTIONAL)).toEqual([])
    })
  }
})

describe("the story overview shows Engine's documents", () => {
  const reads = { premise: loaded(analysis.premise.analysis), structure: loaded(analysis.structure.analysis), coverage: loaded(analysis.coverage.analysis) }

  it("shows the captured premise's logline and synopsis", async () => {
    render(StoryOverview, { props: reads })
    expect(screen.getByText(analysis.premise.analysis.logline.value)).toBeVisible()
    await fireEvent.click(screen.getByRole('button', { name: /Synopsis/ }))
    // The synopsis runs to paragraphs, and the DOM's text is compared whitespace-collapsed.
    expect(screen.getByRole('region', { name: 'Synopsis' })).toHaveTextContent(analysis.premise.analysis.synopsis.value.replace(/\s+/g, ' ').trim())
  })

  it('shows the captured shape and every turning point Engine named', async () => {
    render(StoryOverview, { props: reads })
    expect(screen.getByText(analysis.structure.analysis.fit.reason)).toBeVisible()
    expect(screen.getByText('No structure fits clearly')).toBeVisible()
    await fireEvent.click(screen.getByRole('button', { name: /Where the story turns/ }))
    const turns = within(screen.getByRole('region', { name: 'Where the story turns' }))
    const points = analysis.structure.analysis.names.points
    expect(points.length).toBeGreaterThan(0)
    for (const p of points) expect(turns.getAllByText(p.turn).length, p.name).toBeGreaterThan(0)
  })

  it("shows the captured coverage's verdict and when it was made", () => {
    render(StoryOverview, { props: reads })
    expect(screen.getByText('Consider')).toBeVisible()
    expect(screen.getByText('Coverage made 8 Dec 2026')).toBeVisible()
    expect(screen.getByRole('group', { name: 'Genre' })).toHaveTextContent(analysis.coverage.analysis.genre.value)
  })

  it("names who named the turns from the structure's madeBy", async () => {
    render(StoryOverview, { props: { ...reads, advanced: true, structureMadeBy: analysis.structure.madeBy } })
    await fireEvent.click(within(screen.getByRole('region', { name: 'Shape' })).getByRole('button', { name: 'Show details' }))
    expect(screen.getByRole('group', { name: 'Turns named by' })).toHaveTextContent('deepseek/deepseek-v4.1-flash')
  })

  // Plan revision 5: before 0.193.0 a Screen host got the row from `_provenance` inside the
  // structure; the Screen passes the structure entry's `madeBy` through, so it keeps it.
  it("passes the structure's madeBy through the Overview screen", async () => {
    render(StoryOverviewScreen, { props: { ...reads, advanced: true, structureMadeBy: analysis.structure.madeBy } })
    await fireEvent.click(within(screen.getByRole('region', { name: 'Shape' })).getByRole('button', { name: 'Show details' }))
    expect(screen.getByRole('group', { name: 'Turns named by' })).toHaveTextContent('deepseek/deepseek-v4.1-flash')
  })

  it('says nothing of who named the turns without a madeBy', async () => {
    render(StoryOverview, { props: { ...reads, advanced: true } })
    await fireEvent.click(within(screen.getByRole('region', { name: 'Shape' })).getByRole('button', { name: 'Show details' }))
    expect(screen.queryByRole('group', { name: 'Turns named by' })).toBeNull()
  })

  it('draws no acts and no unfinished-coverage note when Engine sends neither', async () => {
    render(StoryOverview, { props: { ...reads, showStructureActs: true, showCoverageActs: true } })
    await fireEvent.click(screen.getByRole('button', { name: 'Show all: Coverage' }))
    expect(screen.queryByText('Acts')).toBeNull()
    expect(screen.queryByRole('note')).toBeNull()
  })
})
