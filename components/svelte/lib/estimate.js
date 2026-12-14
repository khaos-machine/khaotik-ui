// Engine's price estimate as the writer reads it (#191), shared by Alpine's Perform lines and
// Studio. Engine sends money as a decimal string, and a single line costs a fraction of a cent,
// so the figure is cut to two significant figures from the string's own digits. `Number(usd)
// .toFixed(2)`, as lib/budget.js's `dollars` does for a budget, would read "$0.00" for a line
// that costs something.

/** The caption that goes with an estimate wherever one is shown. */
export const ESTIMATE_CAPTION = 'Estimate. Engine charges what the recording uses.'

const DECIMAL = /^(\d+)(?:\.(\d+))?$/

/**
 * A decimal string at two significant figures, rounded half up, with at least two decimals so
 * a whole-cent figure still reads as money: "0.000594" → "0.00059", "0.0392" → "0.039",
 * "1.5" → "1.50". A positive figure never reads as zero. Null for anything but a non-negative
 * plain decimal string (no sign, exponent, or bare point).
 * @param {string | null | undefined} decimal
 * @returns {string | null}
 */
export function twoFigures(decimal) {
  const match = typeof decimal === 'string' ? DECIMAL.exec(decimal) : null
  if (!match) return null
  const digits = match[1] + (match[2] ?? '')
  const point = match[1].length
  const first = digits.search(/[1-9]/)
  if (first === -1) return '0.00'
  const at = (/** @type {number} */ i) => Number(digits[i] ?? '0')
  let kept = at(first) * 10 + at(first + 1) + (at(first + 2) >= 5 ? 1 : 0)
  // The power of ten of the last kept digit.
  let power = point - first - 2
  if (kept === 100) {
    kept = 10
    power += 1
  }
  const places = Math.max(2, -power)
  const whole = String(kept).padEnd(String(kept).length + power + places, '0').padStart(places + 1, '0')
  return `${whole.slice(0, -places)}.${whole.slice(-places)}`
}

/**
 * @typedef {Object} EstimateLabels
 * @property {string} approx The short form, for a control or a cell: "≈$0.00059".
 * @property {string} about The form to read in a sentence or as an accessible name: "About $0.00059".
 * @property {string} words The words form: "estimated 0.00059 dollars".
 */

/**
 * An Engine estimate's labels, or null when there is no figure to show.
 * @param {string | null | undefined} usd The estimate's decimal string, as Engine sends money.
 * @returns {EstimateLabels | null}
 */
export function estimateLabels(usd) {
  const figure = twoFigures(usd)
  if (figure === null) return null
  return { approx: `≈$${figure}`, about: `About $${figure}`, words: `estimated ${figure} dollars` }
}
