export default SceneDetail;
type SceneDetail = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const SceneDetail: import("svelte").Component<{
    /**
     * The selected scene: Khaos Engine's `GET /v0/stories/{id}/scenes/{sceneId}` item (Engine 0.11.1), as sent; null when none is selected. Its heading and events are the screenplay, and its events quote the analysis's evidence.
     */
    scene?: import("./lib/scenes.js").SceneItem | null;
    /**
     * The scene's raw text, shown when the item has no events.
     */
    sceneText?: {
        kind: "none";
    } | {
        kind: "loading";
    } | {
        kind: "failed";
        message: string;
    } | {
        kind: "text";
        text: string;
    };
    /**
     * The selected line's id: an event's `id`.
     */
    selectedLine?: string;
    /**
     * Reports a selected line.
     */
    onselectline?: (elementId: string) => void;
    /**
     * The scene's analysis: Khaos Engine's `/analysis` read, the scene's `scenes[]` entry's `analysis`, as `SceneAnalysis` takes it.
     */
    analysis?: Record<string, unknown> | null;
    /**
     * The same entry's `madeBy`, passed to `SceneAnalysis`.
     */
    madeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
    /**
     * Characters, objects and places, for the analysis's suggestions.
     */
    names?: readonly {
        id: string;
        name: string;
    }[];
    /**
     * The analysis's standing.
     */
    standing?: import("./lib/types.js").SceneStanding | undefined;
    /**
     * A read of this scene is open or opening: the Read view is offered.
     */
    readOpen?: boolean;
    /**
     * The read is opening: the Read view opens itself.
     */
    readOpening?: boolean;
    /**
     * The host's read timeline.
     */
    read?: import("svelte").Snippet | undefined;
}, {}, "">;
type Props = {
    /**
     * The selected scene: Khaos Engine's `GET /v0/stories/{id}/scenes/{sceneId}` item (Engine 0.11.1), as sent; null when none is selected. Its heading and events are the screenplay, and its events quote the analysis's evidence.
     */
    scene?: import("./lib/scenes.js").SceneItem | null;
    /**
     * The scene's raw text, shown when the item has no events.
     */
    sceneText?: {
        kind: "none";
    } | {
        kind: "loading";
    } | {
        kind: "failed";
        message: string;
    } | {
        kind: "text";
        text: string;
    };
    /**
     * The selected line's id: an event's `id`.
     */
    selectedLine?: string;
    /**
     * Reports a selected line.
     */
    onselectline?: (elementId: string) => void;
    /**
     * The scene's analysis: Khaos Engine's `/analysis` read, the scene's `scenes[]` entry's `analysis`, as `SceneAnalysis` takes it.
     */
    analysis?: Record<string, unknown> | null;
    /**
     * The same entry's `madeBy`, passed to `SceneAnalysis`.
     */
    madeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
    /**
     * Characters, objects and places, for the analysis's suggestions.
     */
    names?: readonly {
        id: string;
        name: string;
    }[];
    /**
     * The analysis's standing.
     */
    standing?: import("./lib/types.js").SceneStanding | undefined;
    /**
     * A read of this scene is open or opening: the Read view is offered.
     */
    readOpen?: boolean;
    /**
     * The read is opening: the Read view opens itself.
     */
    readOpening?: boolean;
    /**
     * The host's read timeline.
     */
    read?: import("svelte").Snippet | undefined;
};
