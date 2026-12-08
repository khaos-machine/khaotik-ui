import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import { createRawSnippet } from 'svelte'
import SectionHeader from '@khaos-machine/khaotik-ui/components/svelte/SectionHeader.svelte'

const trailing = createRawSnippet(() => ({ render: () => '<span>3 jobs</span>' }))

// `title` is optional in SectionHeader's contract. With none there is no heading: an empty h2 is
// announced as a heading with no name (#76). StoryAtlas heads its Connected, Jobs and Committed
// changes sections with an eyebrow alone.
describe('SectionHeader', () => {
  it('draws no heading when given an eyebrow and no title, and still shows the eyebrow and trailing', () => {
    const { container } = render(SectionHeader, { props: { eyebrow: 'Jobs', trailing } })
    expect(screen.queryByRole('heading')).toBeNull()
    expect(container.querySelector('h2')).toBeNull()
    expect(screen.getByText('Jobs')).toBeVisible()
    expect(screen.getByText('3 jobs')).toBeVisible()
  })

  it('heads the section with a level-2 heading named by its title', () => {
    render(SectionHeader, { props: { eyebrow: 'Local engine', title: 'Projects' } })
    expect(screen.getByRole('heading', { level: 2, name: 'Projects' })).toBeVisible()
    expect(screen.getByText('Local engine')).toBeVisible()
  })
})
