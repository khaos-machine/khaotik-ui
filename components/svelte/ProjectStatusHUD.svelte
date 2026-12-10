<script>
  // The data-layer window's status: the status bar, shown only while the window is active and
  // there is a result or a job to show, or a details toggle to keep (#163, D122). With `ondetails`
  // and nothing running it is the status bar's own row holding only the toggle; it never shows
  // the engine or the budget. Moved from Khaos App's src/ui/shell/ProjectStatusHUD.svelte
  // (catalog app-coverage plan, T8).
  import StatusBar from './StatusBar.svelte'

  /**
   * @typedef {Object} Props
   * @property {boolean} [active] The window is in front; a window behind shows no status.
   * @property {import('svelte').ComponentProps<typeof StatusBar>['result']} [result] The last action's result.
   * @property {import('svelte').ComponentProps<typeof StatusBar>['jobs']} [jobs] Running jobs.
   * @property {() => void} [ondetails] Adds the details icon button, and a click anywhere on the bar outside its controls asks for the same. Keeps the bar, holding only the button, while nothing runs.
   * @property {string} [detailsLabel] The details button's accessible name and tooltip.
   * @property {string} [detailsIcon] The details button's Phosphor glyph.
   * @property {boolean} [detailsExpanded] Whether what the details button opens is open: its `aria-expanded`, and a pressed look when true.
   * @property {string} [detailsControls] The id of what the details button opens: its `aria-controls`.
   * @property {boolean} [detailsText] Shows `detailsLabel` beside the icon, from 600px up.
   * @property {'leading'} [detailsPlacement] `'leading'` makes the details button the bar's first item.
   */

  /** @type {Props} */
  let { active = false, result = null, jobs = [], ondetails = undefined, detailsLabel = undefined, detailsIcon = undefined, detailsExpanded = undefined, detailsControls = undefined, detailsText = undefined, detailsPlacement = undefined } = $props()
</script>

{#if active && (result || (jobs?.length ?? 0) > 0 || ondetails)}
  <StatusBar {jobs} {result} {ondetails} {detailsLabel} {detailsIcon} {detailsExpanded} {detailsControls} {detailsText} {detailsPlacement} />
{/if}
