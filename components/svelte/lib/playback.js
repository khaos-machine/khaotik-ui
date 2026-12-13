/**
 * One entry of a host's ordered sequence. It carries host identity and words only —
 * never a URL, an Engine record, a chosen-take policy or a cast order.
 * @typedef {Object} PlaybackItem
 * @property {string} id Host identity; the snapshot's `id` while this item is current.
 * @property {string} [label] Host name used in safe failure copy; defaults to `id`.
 * @property {string} [noun] Host noun used in safe failure copy ("line", "take"); defaults to "sample".
 */

/**
 * The item a sequence callback reports, with its zero-based position in the list.
 * @template {PlaybackItem} [T=PlaybackItem]
 * @typedef {{item: T, index: number}} PlaybackStep
 */

/**
 * A sequence failure: the item it failed on and the same safe copy the snapshot shows.
 * @template {PlaybackItem} [T=PlaybackItem]
 * @typedef {{item: T, index: number, error: string}} PlaybackFailure
 */

/**
 * How a sequence runs and what it reports. Callbacks run synchronously from the owner.
 * @template {PlaybackItem} [T=PlaybackItem]
 * @typedef {Object} PlaybackSequenceOptions
 * @property {(item: T) => Promise<string | null | undefined> | string | null | undefined} resolveUrl Asked for each item's URL just before it plays — never prefetched, never stored. A null or blank URL skips the item; a throw or rejection ends the sequence through `onerror`.
 * @property {number} [gapMs] Milliseconds of silence after an item ends naturally and before the next one resolves. Finite and non-negative; default 0. Skipped items add no gap; there is no trailing gap.
 * @property {(index: number) => number | null | undefined} [gapAfter] Overrides `gapMs` after item `index` ends; null/undefined falls back to `gapMs`. An invalid value or a throw ends the sequence through `onerror`.
 * @property {(step: PlaybackStep<T>) => void} [onadvance] An item started playing.
 * @property {(step: PlaybackStep<T>) => void} [onskip] An item had no media and was skipped.
 * @property {() => void} [onend] Called once when the list is exhausted naturally — also for an empty or all-skipped list.
 * @property {(failure: PlaybackFailure<T>) => void} [onerror] Called once when resolution, the media factory, play or the media fails; progression stops.
 */

/**
 * Create once per window and share its snapshots/callbacks with every sample glyph.
 * The host stops it on workspace exit and disposes it on window destruction.
 * Audio is created only on play, so importing/creating this owner is server-safe.
 * @param {{ createAudio?: () => HTMLAudioElement }} [options] Optional media factory for deterministic lifecycle tests.
 */
export function createPlayback({ createAudio = () => new Audio() } = {}) {
  /** @type {import('./types.js').PlaybackState} */
  let state = Object.freeze({ id: null, state: 'stopped', elapsedMs: 0, durationMs: null, error: null })
  /** @type {Set<(state: import('./types.js').PlaybackState) => void>} */
  const observers = new Set()
  /** @type {{audio: HTMLAudioElement, started: boolean, handlers: Map<string, () => void>} | null} */
  let active = null
  let disposed = false

  /** @param {Partial<import('./types.js').PlaybackState>} next */
  function update(next) {
    state = Object.freeze({ ...state, ...next })
    for (const observer of observers) observer(state)
  }

  function release() {
    const old = active
    active = null
    if (!old) return
    for (const [name, handler] of old.handlers) old.audio.removeEventListener(name, handler)
    old.audio.pause()
    old.audio.removeAttribute('src')
    old.audio.load()
  }

  function stop() {
    if (disposed) return
    release()
    update({ id: null, state: 'stopped', elapsedMs: 0, durationMs: null, error: null })
  }

  /**
   * Toggle the active voice, or interrupt it before playing another. URL is used only
   * for this attempt; pass the host's refreshed URL again on an explicit retry.
   * @param {string} id
   * @param {string | null | undefined} url
   * @param {{label?: string, noun?: string}} [options] `noun` names the media in failure copy; default "sample".
   */
  async function play(id, url, { label = id } = {}) {
    if (disposed) return
    if (active && state.id === id) { stop(); return }
    release()
    update({ id, state: 'busy', elapsedMs: 0, durationMs: null, error: null })
    if (!url?.trim()) {
      update({ state: 'unavailable', error: `There's no sample of ${label} yet.` })
      return
    }
    /** @type {typeof active} */
    let attempt = null
    try {
      const audio = createAudio()
      attempt = { audio, started: false, handlers: new Map() }
      active = attempt
      const current = attempt
      /** Every saved media callback checks identity separately from the play promise. @param {string} name @param {() => void} action */
      const on = (name, action) => {
        const handler = () => { if (active === current && !disposed) action() }
        current.handlers.set(name, handler)
        audio.addEventListener(name, handler)
      }
      const progress = () => {
        const durationMs = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration * 1000 : null
        const elapsed = Number.isFinite(audio.currentTime) ? Math.max(0, audio.currentTime * 1000) : 0
        update({ durationMs, elapsedMs: durationMs === null ? elapsed : Math.min(elapsed, durationMs) })
      }
      on('loadedmetadata', progress)
      on('durationchange', progress)
      on('timeupdate', progress)
      on('waiting', () => update({ state: 'busy' }))
      on('canplay', () => { if (current.started) update({ state: 'playing' }) })
      on('ended', stop)
      on('error', () => {
        release()
        update({ state: 'error', error: `Couldn't play ${label}'s sample. The sample couldn't be decoded or loaded.` })
      })
      audio.src = url
      await audio.play()
      if (active !== current || disposed) { audio.pause(); return }
      current.started = true
      update({ state: 'playing' })
    } catch (error) {
      if (attempt && active !== attempt || disposed) return
      release()
      const reason = error instanceof Error && error.name === 'NotAllowedError'
        ? 'Playback needs a new play gesture.' : "The sample couldn't be decoded or loaded."
      update({ state: 'error', error: `Couldn't play ${label}'s sample. ${reason}` })
    }
  }

  /**
   * Play `items` in order on the owner's one audio element. A single `play` or another
   * sequence cancels it, as does `stop()`/`dispose()`; cancellation calls neither `onend`
   * nor `onerror`. While it runs the snapshot names the current item: busy while its URL
   * resolves (and during the gap before it), playing once started.
   * @template {PlaybackItem} T
   * @param {readonly T[]} items
   * @param {PlaybackSequenceOptions<T>} options
   * @returns {Promise<void>} Settles when the sequence ends, fails or is cancelled; never rejects.
   * @throws {TypeError | RangeError} Synchronously, for a missing `resolveUrl` or an invalid `gapMs`.
   */
  function playSequence(items, options) {
    void items; void options
    throw new Error('playSequence is not implemented yet (#187)')
  }

  return {
    get state() { return state },
    play,
    playSequence,
    stop,
    /** @param {(state: import('./types.js').PlaybackState) => void} observer */
    subscribe(observer) {
      if (disposed) return () => {}
      observers.add(observer)
      observer(state)
      return () => { observers.delete(observer) }
    },
    dispose() {
      if (disposed) return
      stop()
      disposed = true
      observers.clear()
    },
  }
}
