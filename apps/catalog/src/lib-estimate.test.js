import { describe, expect, it } from 'vitest'
import { ESTIMATE_CAPTION, estimateLabels, twoFigures } from '@khaos-machine/khaotik-ui/components/svelte/lib/estimate.js'

// #191 (KP8): Engine's price estimate as a writer reads it, in Alpine's Perform lines and #96's
// Studio. Engine sends money as a decimal string; a fraction of a cent is common, so the figure
// is cut to two significant figures from the string itself. A float with two decimals would read
// "$0.00" for a recording that costs something.

describe('twoFigures', () => {
  it.each([
    ['0.000594', '0.00059'],
    ['0.0392', '0.039'],
    ['0.000595', '0.00060'],
    ['0.0995', '0.10'],
    ['0.1', '0.10'],
    ['1.5', '1.50'],
    ['2', '2.00'],
    ['12.34', '12.00'],
    ['996', '1000.00'],
    ['0.00000000000000000123', '0.0000000000000000012'],
    ['0', '0.00'],
  ])('%s reads as %s', (decimal, text) => {
    expect(twoFigures(decimal)).toBe(text)
  })

  it('never rounds a cost to zero', () => {
    expect(twoFigures('0.000001')).toBe('0.0000010')
  })

  it.each([[null], [undefined], [''], ['abc'], ['-0.5'], ['1e-4'], ['.5'], ['1.'], [0.5]])('has no output for %j', (value) => {
    expect(twoFigures(/** @type {any} */ (value))).toBeNull()
  })
})

describe('estimateLabels', () => {
  it('gives the short, spoken-out and words forms of one figure', () => {
    expect(estimateLabels('0.000594')).toEqual({
      approx: '≈$0.00059',
      about: 'About $0.00059',
      words: 'estimated 0.00059 dollars',
    })
    expect(estimateLabels('0.0392')?.approx).toBe('≈$0.039')
  })

  it('has no output without a figure', () => {
    expect(estimateLabels(null)).toBeNull()
    expect(estimateLabels(undefined)).toBeNull()
    expect(estimateLabels('not a number')).toBeNull()
  })
})

describe('ESTIMATE_CAPTION', () => {
  it('says the figure is an estimate and Engine charges what is used', () => {
    expect(ESTIMATE_CAPTION).toBe('Estimate. Engine charges what the recording uses.')
  })
})
