<script>
  // Objects, as a table: Name, Sc, Mentions and Review, from Khaos Engine's object Row. A count
  // Engine did not send is a blank cell, never 0. A story with none says so rather than rendering
  // nothing. Moved from Khaos App (catalog app-coverage plan, T4).
  import DataTable from './DataTable.svelte'
  import { objectRows, reviewLabel } from './lib/places.js'

  /** @typedef {import('./lib/places.js').ObjectRecord} ObjectRecord */
  /** @typedef {import('./lib/places.js').ObjectRow} ObjectRow */

  /**
   * @typedef {Object} Props
   * @property {readonly ObjectRecord[]} [objects] Khaos Engine's object Rows (`GET /v0/stories/{id}/objects`, Engine 0.11.2), as sent.
   * @property {string} [selected] The selected row's id.
   * @property {string} [filter] Narrows the rows by text.
   * @property {(id: string) => void} [onselect] Reports a selected row.
   * @property {{ kind: 'loading' } | { kind: 'failed', message: string } | { kind: 'loaded' }} [status] The objects' read: a failed or unfinished read is said, never shown as an empty story.
   * @property {() => void} [onretry] Try again after a failed read.
   */

  /** @type {Props} */
  let { objects = [], selected = '', filter = '', onselect = undefined, status = { kind: 'loaded' }, onretry = undefined } = $props()

  const columns = [
    { key: 'name', label: 'Name', width: 'minmax(160px, 1fr)', value: (/** @type {ObjectRow} */ r) => r.name },
    { key: 'scenes', label: 'Sc', width: '44px', align: /** @type {const} */ ('end'), value: (/** @type {ObjectRow} */ r) => r.scenes },
    { key: 'mentions', label: 'Mentions', width: '84px', align: /** @type {const} */ ('end'), value: (/** @type {ObjectRow} */ r) => r.mentions },
    { key: 'review', label: 'Review', width: '140px', value: (/** @type {ObjectRow} */ r) => reviewLabel(r.status) },
  ]
</script>

<DataTable
  rows={objectRows(objects)}
  {columns}
  rowKey={(/** @type {ObjectRow} */ r) => r.id}
  label="Objects"
  {selected}
  {filter}
  {onselect}
  {status}
  {onretry}
  loadingLabel="Reading objects…"
  empty="This story has no objects."
  uiId="story.objects" />
