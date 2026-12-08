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

/** @type {readonly { record: string, key: string, source: string }[]} */
export const ENGINE_OPTIONAL = []
