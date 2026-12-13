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
export function createPlayback({ createAudio }?: {
    createAudio?: () => HTMLAudioElement;
}): {
    readonly state: import("./types.js").PlaybackState;
    play: (id: string, url: string | null | undefined, { label }?: {
        label?: string;
        noun?: string;
    }) => Promise<void>;
    playSequence: <T extends PlaybackItem>(items: readonly T[], options: PlaybackSequenceOptions<T>) => Promise<void>;
    stop: () => void;
    /** @param {(state: import('./types.js').PlaybackState) => void} observer */
    subscribe(observer: (state: import("./types.js").PlaybackState) => void): () => void;
    dispose(): void;
};
/**
 * One entry of a host's ordered sequence. It carries host identity and words only —
 * never a URL, an Engine record, a chosen-take policy or a cast order.
 */
export type PlaybackItem = {
    /**
     * Host identity; the snapshot's `id` while this item is current.
     */
    id: string;
    /**
     * Host name used in safe failure copy; defaults to `id`.
     */
    label?: string;
    /**
     * Host noun used in safe failure copy ("line", "take"); defaults to "sample".
     */
    noun?: string;
};
/**
 * The item a sequence callback reports, with its zero-based position in the list.
 */
export type PlaybackStep<T extends PlaybackItem = PlaybackItem> = {
    item: T;
    index: number;
};
/**
 * A sequence failure: the item it failed on and the same safe copy the snapshot shows.
 */
export type PlaybackFailure<T extends PlaybackItem = PlaybackItem> = {
    item: T;
    index: number;
    error: string;
};
/**
 * How a sequence runs and what it reports. Callbacks run synchronously from the owner.
 */
export type PlaybackSequenceOptions<T extends PlaybackItem = PlaybackItem> = {
    /**
     * Asked for each item's URL just before it plays — never prefetched, never stored. A null or blank URL skips the item; a throw or rejection ends the sequence through `onerror`.
     */
    resolveUrl: (item: T) => Promise<string | null | undefined> | string | null | undefined;
    /**
     * Milliseconds of silence after an item ends naturally and before the next one resolves. Finite and non-negative; default 0. Skipped items add no gap; there is no trailing gap.
     */
    gapMs?: number;
    /**
     * Overrides `gapMs` after item `index` ends; null/undefined falls back to `gapMs`. An invalid value or a throw ends the sequence through `onerror`.
     */
    gapAfter?: (index: number) => number | null | undefined;
    /**
     * An item started playing.
     */
    onadvance?: (step: PlaybackStep<T>) => void;
    /**
     * An item had no media and was skipped.
     */
    onskip?: (step: PlaybackStep<T>) => void;
    /**
     * Called once when the list is exhausted naturally — also for an empty or all-skipped list.
     */
    onend?: () => void;
    /**
     * Called once when resolution, the media factory, play or the media fails; progression stops.
     */
    onerror?: (failure: PlaybackFailure<T>) => void;
};
