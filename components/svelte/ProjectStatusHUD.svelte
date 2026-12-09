<script>
  // The data-layer window's status: the status bar, shown only while the window is active and
  // there is a result or a job to show. Moved from Khaos App's src/ui/shell/ProjectStatusHUD.svelte
  // (catalog app-coverage plan, T8).
  import StatusBar from './StatusBar.svelte'

  /**
   * @typedef {Object} Props
   * @property {boolean} [active] The window is in front; a window behind shows no status.
   * @property {import('svelte').ComponentProps<typeof StatusBar>['result']} [result] The last action's result.
   * @property {import('svelte').ComponentProps<typeof StatusBar>['jobs']} [jobs] Running jobs.
   * @property {import('svelte').ComponentProps<typeof StatusBar>['ondetails']} [ondetails] Adds the details icon button, and a click anywhere on the bar outside its controls asks for the same.
   * @property {import('svelte').ComponentProps<typeof StatusBar>['detailsLabel']} [detailsLabel] The details button's accessible name and tooltip.
   * @property {import('svelte').ComponentProps<typeof StatusBar>['detailsIcon']} [detailsIcon] The details button's Phosphor glyph.
   */

  /** @type {Props} */
  let { active = false, result = null, jobs = [], ondetails = undefined, detailsLabel = undefined, detailsIcon = undefined } = $props()
</script>

{#if active && (result || (jobs?.length ?? 0) > 0)}
  <StatusBar {jobs} {result} {ondetails} {detailsLabel} {detailsIcon} />
{/if}
