export default StoryAtlas;
type StoryAtlas = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const StoryAtlas: import("svelte").Component<{
    /**
     * Khaos Engine's atlas, `GET /v0/stories/{id}/atlas` (Engine 0.11.2); null until it has been read.
     */
    atlas?: {
        lenses: Record<"scene" | "location" | "character" | "all", {
            nodes: readonly {
                /**
                 * The character's, place's or scene's id.
                 */
                id: string;
                /**
                 * What the node is.
                 */
                kind: "character" | "location" | "scene";
                /**
                 * The name, or the scene's heading.
                 */
                label: string;
                /**
                 * A scene's place in the story, from 1; 0 for a character or a place.
                 */
                number: number;
                /**
                 * A scene's extraction; always `unknown` for a character or a place.
                 */
                state: "current" | "missing" | "failed" | "unknown";
                /**
                 * Why the state is what it is.
                 */
                reasons: readonly string[];
                /**
                 * Engine's measured facts. A character's `scene_count` counts the scenes where it speaks; a place's, the scenes set there. `slugline` is a scene's heading; `kind` is a place's scene type.
                 */
                raw: {
                    scene_count: number;
                    dialogue_lines: number;
                    slugline: string;
                    kind: string;
                    aliases: readonly string[];
                };
            }[];
            edges: readonly {
                /**
                 * One end's node id.
                 */
                source: string;
                /**
                 * The other end's node id.
                 */
                target: string;
                /**
                 * What connects them, as Engine names it.
                 */
                kind: string;
                /**
                 * Engine's support for it: a scene heading, a count or a fixed phrase.
                 */
                evidence: string;
            }[];
        }>;
        neighborhoods: Record<string, {
            nodes: readonly {
                /**
                 * The character's, place's or scene's id.
                 */
                id: string;
                /**
                 * What the node is.
                 */
                kind: "character" | "location" | "scene";
                /**
                 * The name, or the scene's heading.
                 */
                label: string;
                /**
                 * A scene's place in the story, from 1; 0 for a character or a place.
                 */
                number: number;
                /**
                 * A scene's extraction; always `unknown` for a character or a place.
                 */
                state: "current" | "missing" | "failed" | "unknown";
                /**
                 * Why the state is what it is.
                 */
                reasons: readonly string[];
                /**
                 * Engine's measured facts. A character's `scene_count` counts the scenes where it speaks; a place's, the scenes set there. `slugline` is a scene's heading; `kind` is a place's scene type.
                 */
                raw: {
                    scene_count: number;
                    dialogue_lines: number;
                    slugline: string;
                    kind: string;
                    aliases: readonly string[];
                };
            }[];
            edges: readonly {
                /**
                 * One end's node id.
                 */
                source: string;
                /**
                 * The other end's node id.
                 */
                target: string;
                /**
                 * What connects them, as Engine names it.
                 */
                kind: string;
                /**
                 * Engine's support for it: a scene heading, a count or a fixed phrase.
                 */
                evidence: string;
            }[];
        }>;
        locationGroups: readonly {
            /**
             * The group's id.
             */
            id: string;
            /**
             * The place's name.
             */
            label: string;
            /**
             * The ids of the nodes in it.
             */
            memberIds: readonly string[];
        }[];
    } | null;
    /**
     * Resolved portrait URLs, keyed by node id.
     */
    portraitUrls?: Record<string, string>;
    /**
     * Why the atlas could not be read, or ''.
     */
    error?: string;
    /**
     * The atlas is being read.
     */
    refreshing?: boolean;
    /**
     * Asks for the atlas again.
     */
    onRetry?: () => void;
    /**
     * Whether the atlas is on screen; the keyboard and renderer wait while it is not.
     */
    active?: boolean;
    /**
     * The lens shown.
     */
    lens?: "scene" | "location" | "character" | "all";
    /**
     * The layout the atlas opens in. The layout picker changes it from there.
     */
    initialLayout?: "location-clusters" | "entity-regions" | "constellation" | "scene-spine" | "neighborhood";
    /**
     * Reports a lens chosen (keys 1 to 4).
     */
    onLensChange?: (lens: "scene" | "location" | "character" | "all") => void;
    /**
     * Changing it returns the camera to the overview.
     */
    cameraKey?: number;
    /**
     * The record the host has selected, or ''.
     */
    selectedRecordId?: string;
    /**
     * Reports a node chosen, as the destination that holds it.
     */
    onSelectRecord?: (at: {
        destination: "characters" | "places" | "scenes";
        select: string;
    }) => void;
    /**
     * Asks to open a node's record.
     */
    onReveal?: (at: {
        destination: "characters" | "places" | "scenes";
        select: string;
    }) => void;
    /**
     * Offered on a character when set.
     */
    onBuildAppearance?: (characterId: string) => void;
    /**
     * Offered on a place when set.
     */
    onDesignPlace?: (placeId: string) => void;
    /**
     * Called once the renderer has started.
     */
    onready?: () => void;
    /**
     * Shows the renderer's diagnostics.
     */
    diagnostics?: boolean;
    /**
     * Shows the activity panel, when `activity` is given.
     */
    activityOpen?: boolean;
    /**
     * Reports the activity panel opened or closed.
     */
    onActivityChange?: (open: boolean) => void;
    /**
     * Asks for the activity window.
     */
    onOpenActivity?: () => void;
    /**
     * The story's jobs.
     */
    jobs?: readonly {
        id: string;
        type: string;
        status: string;
        progress?: {
            completed: number;
            total: number;
        };
        error?: string;
    }[];
    /**
     * The jobs feed is reconnecting.
     */
    jobsStale?: boolean;
    /**
     * The committed-changes read. Absent, no activity panel is drawn, its jobs included: Khaos Engine serves no activity. `unsupported`: this khaosd cannot read the history a page at a time, with or without a query (#46).
     */
    activity?: {
        kind: "loading";
    } | {
        kind: "missing";
    } | {
        kind: "failed";
        message: string;
    } | {
        kind: "unsupported";
    } | {
        kind: "loaded";
    };
    /**
     * The committed changes, as EventLog takes them.
     */
    events?: readonly any[];
    /**
     * Pages the committed changes (#40): `events` are the loaded rows, counts come from the feed's totals. Absent: `events` is the whole log, as before.
     */
    activityFeed?: import("./lib/activity.js").ActivityFeed;
    /**
     * The khaosd search the loaded changes answer, or ''.
     */
    activityQuery?: string;
    /**
     * Reports the search typed. Set, the panel draws a search field.
     */
    onActivityQuery?: (query: string) => void;
    /**
     * With `activityFeed`: asks for the next older page, or retries a failed one.
     */
    onActivityLoadOlder?: () => void;
    /**
     * With `activityFeed`: retries a failed read of newer changes.
     */
    onActivityRefresh?: () => void;
}, {}, "">;
type Props = {
    /**
     * Khaos Engine's atlas, `GET /v0/stories/{id}/atlas` (Engine 0.11.2); null until it has been read.
     */
    atlas?: {
        lenses: Record<"scene" | "location" | "character" | "all", {
            nodes: readonly {
                /**
                 * The character's, place's or scene's id.
                 */
                id: string;
                /**
                 * What the node is.
                 */
                kind: "character" | "location" | "scene";
                /**
                 * The name, or the scene's heading.
                 */
                label: string;
                /**
                 * A scene's place in the story, from 1; 0 for a character or a place.
                 */
                number: number;
                /**
                 * A scene's extraction; always `unknown` for a character or a place.
                 */
                state: "current" | "missing" | "failed" | "unknown";
                /**
                 * Why the state is what it is.
                 */
                reasons: readonly string[];
                /**
                 * Engine's measured facts. A character's `scene_count` counts the scenes where it speaks; a place's, the scenes set there. `slugline` is a scene's heading; `kind` is a place's scene type.
                 */
                raw: {
                    scene_count: number;
                    dialogue_lines: number;
                    slugline: string;
                    kind: string;
                    aliases: readonly string[];
                };
            }[];
            edges: readonly {
                /**
                 * One end's node id.
                 */
                source: string;
                /**
                 * The other end's node id.
                 */
                target: string;
                /**
                 * What connects them, as Engine names it.
                 */
                kind: string;
                /**
                 * Engine's support for it: a scene heading, a count or a fixed phrase.
                 */
                evidence: string;
            }[];
        }>;
        neighborhoods: Record<string, {
            nodes: readonly {
                /**
                 * The character's, place's or scene's id.
                 */
                id: string;
                /**
                 * What the node is.
                 */
                kind: "character" | "location" | "scene";
                /**
                 * The name, or the scene's heading.
                 */
                label: string;
                /**
                 * A scene's place in the story, from 1; 0 for a character or a place.
                 */
                number: number;
                /**
                 * A scene's extraction; always `unknown` for a character or a place.
                 */
                state: "current" | "missing" | "failed" | "unknown";
                /**
                 * Why the state is what it is.
                 */
                reasons: readonly string[];
                /**
                 * Engine's measured facts. A character's `scene_count` counts the scenes where it speaks; a place's, the scenes set there. `slugline` is a scene's heading; `kind` is a place's scene type.
                 */
                raw: {
                    scene_count: number;
                    dialogue_lines: number;
                    slugline: string;
                    kind: string;
                    aliases: readonly string[];
                };
            }[];
            edges: readonly {
                /**
                 * One end's node id.
                 */
                source: string;
                /**
                 * The other end's node id.
                 */
                target: string;
                /**
                 * What connects them, as Engine names it.
                 */
                kind: string;
                /**
                 * Engine's support for it: a scene heading, a count or a fixed phrase.
                 */
                evidence: string;
            }[];
        }>;
        locationGroups: readonly {
            /**
             * The group's id.
             */
            id: string;
            /**
             * The place's name.
             */
            label: string;
            /**
             * The ids of the nodes in it.
             */
            memberIds: readonly string[];
        }[];
    } | null;
    /**
     * Resolved portrait URLs, keyed by node id.
     */
    portraitUrls?: Record<string, string>;
    /**
     * Why the atlas could not be read, or ''.
     */
    error?: string;
    /**
     * The atlas is being read.
     */
    refreshing?: boolean;
    /**
     * Asks for the atlas again.
     */
    onRetry?: () => void;
    /**
     * Whether the atlas is on screen; the keyboard and renderer wait while it is not.
     */
    active?: boolean;
    /**
     * The lens shown.
     */
    lens?: "scene" | "location" | "character" | "all";
    /**
     * The layout the atlas opens in. The layout picker changes it from there.
     */
    initialLayout?: "location-clusters" | "entity-regions" | "constellation" | "scene-spine" | "neighborhood";
    /**
     * Reports a lens chosen (keys 1 to 4).
     */
    onLensChange?: (lens: "scene" | "location" | "character" | "all") => void;
    /**
     * Changing it returns the camera to the overview.
     */
    cameraKey?: number;
    /**
     * The record the host has selected, or ''.
     */
    selectedRecordId?: string;
    /**
     * Reports a node chosen, as the destination that holds it.
     */
    onSelectRecord?: (at: {
        destination: "characters" | "places" | "scenes";
        select: string;
    }) => void;
    /**
     * Asks to open a node's record.
     */
    onReveal?: (at: {
        destination: "characters" | "places" | "scenes";
        select: string;
    }) => void;
    /**
     * Offered on a character when set.
     */
    onBuildAppearance?: (characterId: string) => void;
    /**
     * Offered on a place when set.
     */
    onDesignPlace?: (placeId: string) => void;
    /**
     * Called once the renderer has started.
     */
    onready?: () => void;
    /**
     * Shows the renderer's diagnostics.
     */
    diagnostics?: boolean;
    /**
     * Shows the activity panel, when `activity` is given.
     */
    activityOpen?: boolean;
    /**
     * Reports the activity panel opened or closed.
     */
    onActivityChange?: (open: boolean) => void;
    /**
     * Asks for the activity window.
     */
    onOpenActivity?: () => void;
    /**
     * The story's jobs.
     */
    jobs?: readonly {
        id: string;
        type: string;
        status: string;
        progress?: {
            completed: number;
            total: number;
        };
        error?: string;
    }[];
    /**
     * The jobs feed is reconnecting.
     */
    jobsStale?: boolean;
    /**
     * The committed-changes read. Absent, no activity panel is drawn, its jobs included: Khaos Engine serves no activity. `unsupported`: this khaosd cannot read the history a page at a time, with or without a query (#46).
     */
    activity?: {
        kind: "loading";
    } | {
        kind: "missing";
    } | {
        kind: "failed";
        message: string;
    } | {
        kind: "unsupported";
    } | {
        kind: "loaded";
    };
    /**
     * The committed changes, as EventLog takes them.
     */
    events?: readonly any[];
    /**
     * Pages the committed changes (#40): `events` are the loaded rows, counts come from the feed's totals. Absent: `events` is the whole log, as before.
     */
    activityFeed?: import("./lib/activity.js").ActivityFeed;
    /**
     * The khaosd search the loaded changes answer, or ''.
     */
    activityQuery?: string;
    /**
     * Reports the search typed. Set, the panel draws a search field.
     */
    onActivityQuery?: (query: string) => void;
    /**
     * With `activityFeed`: asks for the next older page, or retries a failed one.
     */
    onActivityLoadOlder?: () => void;
    /**
     * With `activityFeed`: retries a failed read of newer changes.
     */
    onActivityRefresh?: () => void;
};
