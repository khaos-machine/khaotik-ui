export default SceneTable;
type SceneTable = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const SceneTable: import("svelte").Component<{
    /**
     * Khaos Engine's scene Rows (`GET /v0/stories/{id}/scenes`, `scenes`, Engine 0.11.2), as sent.
     */
    scenes?: readonly import("./lib/scenes.js").SceneRecord[];
    /**
     * The `scenes` of Engine's `GET /v0/stories/{id}/analysis` (Engine 0.11.2), as sent: a scene is titled from the row whose `sceneId` is its id. Without one, the Scene column shows the heading alone.
     */
    analysisScenes?: readonly import("./lib/scenes.js").SceneAnalysisRow[];
    /**
     * Each scene's analysis standing by id.
     */
    standings?: Readonly<Record<string, {
        state: string;
    }>>;
    /**
     * Read counts the host holds, by scene id: a read just made shows at once. Without it no Read column is drawn; an empty map keeps the column.
     */
    reads?: Readonly<Record<string, number>>;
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
     * The scenes' read: a failed or unfinished read is said, never shown as an empty story.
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
     * Khaos Engine's scene Rows (`GET /v0/stories/{id}/scenes`, `scenes`, Engine 0.11.2), as sent.
     */
    scenes?: readonly import("./lib/scenes.js").SceneRecord[];
    /**
     * The `scenes` of Engine's `GET /v0/stories/{id}/analysis` (Engine 0.11.2), as sent: a scene is titled from the row whose `sceneId` is its id. Without one, the Scene column shows the heading alone.
     */
    analysisScenes?: readonly import("./lib/scenes.js").SceneAnalysisRow[];
    /**
     * Each scene's analysis standing by id.
     */
    standings?: Readonly<Record<string, {
        state: string;
    }>>;
    /**
     * Read counts the host holds, by scene id: a read just made shows at once. Without it no Read column is drawn; an empty map keeps the column.
     */
    reads?: Readonly<Record<string, number>>;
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
     * The scenes' read: a failed or unfinished read is said, never shown as an empty story.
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
