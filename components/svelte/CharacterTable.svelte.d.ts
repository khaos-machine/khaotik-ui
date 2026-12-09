export default CharacterTable;
type CharacterTable = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const CharacterTable: import("svelte").Component<{
    /**
     * Khaos Engine's character Rows (`GET /v0/stories/{id}/characters`, `.characters[]`, Engine 0.11.2).
     */
    characters?: readonly import("./lib/characters.js").CharacterRecord[];
    /**
     * The cast; null while it is unread.
     */
    castings?: readonly import("./lib/characters.js").CharacterCasting[] | null;
    /**
     * The narrator's voice name, or "Not set". The Narrator row is drawn only for a host that casts: without it no Narrator row is drawn; an empty string keeps the row.
     */
    narratorCast?: string;
    /**
     * Each character's voice readiness by id, the narrator's under `@narrator`. A missing one reads as unknown. Without it no Voice column is drawn.
     */
    readiness?: Readonly<Record<string, {
        state: string;
        label: string;
    }>>;
    /**
     * Each character's analysis standing by id. Without it no An column is drawn; an empty map keeps the column.
     */
    standings?: Readonly<Record<string, {
        state: string;
    }>>;
    /**
     * Each character's appearance state by id; a missing one is `none`. Null when the host reads no images.
     */
    appearance?: Readonly<Record<string, string>> | null;
    /**
     * Resolved headshot URLs by character id. With neither this nor `appearance`, no headshot is drawn.
     */
    portraits?: Readonly<Record<string, string>>;
    /**
     * The selected row's id.
     */
    selected?: string;
    /**
     * Narrows the rows by text.
     */
    filter?: string;
    /**
     * Reports a selected row.
     */
    onselect?: (id: string) => void;
    /**
     * The characters' read: a failed or unfinished read is said, never shown as an empty story.
     */
    status?: {
        kind: "loading";
    } | {
        kind: "failed";
        message: string;
    } | {
        kind: "loaded";
    };
    /**
     * Try again after a failed read.
     */
    onretry?: () => void;
}, {}, "">;
type Props = {
    /**
     * Khaos Engine's character Rows (`GET /v0/stories/{id}/characters`, `.characters[]`, Engine 0.11.2).
     */
    characters?: readonly import("./lib/characters.js").CharacterRecord[];
    /**
     * The cast; null while it is unread.
     */
    castings?: readonly import("./lib/characters.js").CharacterCasting[] | null;
    /**
     * The narrator's voice name, or "Not set". The Narrator row is drawn only for a host that casts: without it no Narrator row is drawn; an empty string keeps the row.
     */
    narratorCast?: string;
    /**
     * Each character's voice readiness by id, the narrator's under `@narrator`. A missing one reads as unknown. Without it no Voice column is drawn.
     */
    readiness?: Readonly<Record<string, {
        state: string;
        label: string;
    }>>;
    /**
     * Each character's analysis standing by id. Without it no An column is drawn; an empty map keeps the column.
     */
    standings?: Readonly<Record<string, {
        state: string;
    }>>;
    /**
     * Each character's appearance state by id; a missing one is `none`. Null when the host reads no images.
     */
    appearance?: Readonly<Record<string, string>> | null;
    /**
     * Resolved headshot URLs by character id. With neither this nor `appearance`, no headshot is drawn.
     */
    portraits?: Readonly<Record<string, string>>;
    /**
     * The selected row's id.
     */
    selected?: string;
    /**
     * Narrows the rows by text.
     */
    filter?: string;
    /**
     * Reports a selected row.
     */
    onselect?: (id: string) => void;
    /**
     * The characters' read: a failed or unfinished read is said, never shown as an empty story.
     */
    status?: {
        kind: "loading";
    } | {
        kind: "failed";
        message: string;
    } | {
        kind: "loaded";
    };
    /**
     * Try again after a failed read.
     */
    onretry?: () => void;
};
