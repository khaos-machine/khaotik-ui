// Test-only. The keys the kit may read that Khaos Engine sends only sometimes, and that the
// committed capture (src/data/engine-v0/) happens not to hold.
//
// A presence test passes a key the kit reads when (a) at least one captured item of that kind
// holds it, or (b) it is listed here. An entry needs an Engine citation for why the key may be
// absent: a `skip_serializing_if` or an `Option` field in Engine's source, as `file.rs:line`. A
// key with no such citation cannot be listed, so a key Engine never sends (khaosd's `_provenance`
// or `_facts`) can never be excused, and a read cannot be hidden here.
//
// `record` names the kind as the presence test does (for example `analysis.scenes[]`); `key` is
// the key path from that item's root, array indices as `[]`.

// The sources are khaos-engine at the capture's build (capture.json, d4ce4022).
/** @type {readonly { record: string, key: string, source: string }[]} */
export const ENGINE_OPTIONAL = [
  // Acts are sent only for an author-declared or inferred fit; the capture's fit is undetermined.
  { record: 'analysis.structure', key: 'analysis.acts', source: 'src/analysis/structure/naming.rs:38-39, skip_serializing_if Vec::is_empty' },
  { record: 'analysis.coverage', key: 'analysis.incompleteSections', source: 'src/analysis/coverage/report.rs:71-72, skip_serializing_if Vec::is_empty' },
  { record: 'analysis.coverage', key: 'analysis.structure.acts', source: 'src/analysis/coverage/report.rs:113-114, skip_serializing_if Vec::is_empty' },
]
