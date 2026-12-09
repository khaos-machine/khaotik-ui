// Test-only. Khaos Engine's committed `/v0` capture (src/data/engine-v0/, written by
// scripts/fetch-engine.sh) and the key recorder the presence tests run the kit's helpers through.
//
// A presence test wraps each captured item in `recorder().wrap`, runs the whole helper over it,
// and then asks `missingPaths` which of the key paths the helper read no captured item of that
// kind holds. A path names the key from the item's root with array indices collapsed to `[]`
// (`analysis.narrative.plot_beats[].text`), so a renamed nested key cannot pass because a key of
// the same name exists somewhere else. Nothing here is imported by the catalog app.

import capture from './data/engine-v0/capture.json'
import storyEntry from './data/engine-v0/story-entry.json'
import story from './data/engine-v0/story.json'
import analysis from './data/engine-v0/analysis.json'
import scenes from './data/engine-v0/scenes.json'
import sceneItems from './data/engine-v0/scene-items.json'
import characters from './data/engine-v0/characters.json'
import characterItems from './data/engine-v0/character-items.json'
import locations from './data/engine-v0/locations.json'
import locationItems from './data/engine-v0/location-items.json'
import objects from './data/engine-v0/objects.json'
import objectItems from './data/engine-v0/object-items.json'
import candidates from './data/engine-v0/candidates.json'
import review from './data/engine-v0/review.json'
import atlas from './data/engine-v0/atlas.json'
import compositions from './data/engine-v0/compositions.json'
import compositionItems from './data/engine-v0/composition-items.json'

export {
  capture,
  storyEntry,
  story,
  analysis,
  scenes,
  sceneItems,
  characters,
  characterItems,
  locations,
  locationItems,
  objects,
  objectItems,
  candidates,
  review,
  atlas,
  compositions,
  compositionItems,
}

/** @param {string | symbol} key */
const isIndex = (key) => typeof key === 'string' && /^(0|[1-9]\d*)$/.test(key)

/**
 * A key the recorder never records: a symbol, any member of `Object.prototype` (`constructor`,
 * `toString`…), and on an array any member of `Array.prototype` (`length`, `map`…). Reading one
 * is how JavaScript walks a value, not a read of Engine's record. `Array.prototype` is consulted
 * only for arrays, so a record key that happens to share a method's name (`values`, `keys`) is
 * still recorded.
 * @param {string | symbol} key
 * @param {boolean} array
 */
const isMachinery = (key, array) => typeof key === 'symbol' || key in Object.prototype || (array && key in Array.prototype)

/**
 * A recorder of the key paths read through the values it wraps.
 *
 * The `get` and `has` traps record; `ownKeys` records nothing, because enumerating reads what is
 * there, and every value handed out is wrapped in turn. Array indices are not recorded: reading
 * an element only extends the path with `[]`.
 * @returns {{ paths: Set<string>, wrap: <T>(value: T) => T }}
 */
export function recorder() {
  /** @type {Set<string>} */
  const paths = new Set()

  /**
   * @param {string} path
   * @param {string | symbol} key
   * @param {boolean} array
   */
  const child = (path, key, array) => (array && isIndex(key) ? `${path}[]` : path ? `${path}.${String(key)}` : String(key))

  /**
   * @param {unknown} value
   * @param {string} path
   * @returns {any}
   */
  const wrap = (value, path) => {
    if (value === null || typeof value !== 'object') return value
    const array = Array.isArray(value)
    return new Proxy(value, {
      get(target, key, receiver) {
        const read = Reflect.get(target, key, receiver)
        if (isMachinery(key, array)) return read
        if (!(array && isIndex(key))) paths.add(child(path, key, array))
        return wrap(read, child(path, key, array))
      },
      has(target, key) {
        if (!isMachinery(key, array) && !(array && isIndex(key))) paths.add(child(path, key, array))
        return Reflect.has(target, key)
      },
    })
  }

  return { paths, wrap: (value) => wrap(value, '') }
}

/**
 * Whether `item` holds the key path, `[]` meaning any element of the array there.
 * @param {unknown} item
 * @param {string} path
 * @returns {boolean}
 */
export function hasPath(item, path) {
  const segments = path.split(/\.|(?=\[\])/).filter(Boolean)
  /** @param {unknown} value @param {number} i @returns {boolean} */
  const walk = (value, i) => {
    if (i === segments.length) return true
    if (value === null || typeof value !== 'object') return false
    const segment = segments[i]
    if (segment === '[]') return Array.isArray(value) && value.some((v) => walk(v, i + 1))
    return Object.hasOwn(value, segment) && walk(/** @type {Record<string, unknown>} */ (value)[segment], i + 1)
  }
  return walk(item, 0)
}

/**
 * The recorded paths no item of the kind holds and `optional` does not excuse (the plan's
 * optional-key rule: (a) present in at least one captured item, or (b) listed for this record
 * with an Engine citation). Sorted, so a failure reads the same every run.
 * @param {readonly unknown[]} items Every captured item of the kind.
 * @param {Iterable<string>} paths What the helper read.
 * @param {string} record The kind, as `engine-optional.js` names it.
 * @param {readonly { record: string, key: string, source: string }[]} optional
 * @returns {string[]}
 */
export function missingPaths(items, paths, record, optional) {
  const excused = new Set(optional.filter((o) => o.record === record).map((o) => o.key))
  return [...paths].filter((p) => !excused.has(p) && !items.some((item) => hasPath(item, p))).sort()
}
