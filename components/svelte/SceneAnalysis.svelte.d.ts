export default SceneAnalysis;
type SceneAnalysis = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const SceneAnalysis: import("svelte").Component<{
    /**
     * The scene's analysis: Khaos Engine's `GET /v0/stories/{id}/analysis`, a `scenes[]` entry's `analysis` (Engine 0.4.0); null when there is none.
     */
    analysis?: Record<string, unknown> | null;
    /**
     * What made it: the same entry's `madeBy`. The Made by section shows its model and provider, and is left out without it.
     */
    madeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
    /**
     * Characters, objects and places, to name a suggestion's bind target.
     */
    names?: readonly {
        id: string;
        name: string;
    }[];
    /**
     * The scene's composition events, to quote a suggestion's evidence.
     */
    events?: readonly {
        elementId: string;
        text?: string;
    }[];
    /**
     * The analysis's standing; undefined for a scene the engine has not analysed.
     */
    standing?: import("./lib/types.js").SceneStanding | undefined;
}, {}, "">;
type Props = {
    /**
     * The scene's analysis: Khaos Engine's `GET /v0/stories/{id}/analysis`, a `scenes[]` entry's `analysis` (Engine 0.4.0); null when there is none.
     */
    analysis?: Record<string, unknown> | null;
    /**
     * What made it: the same entry's `madeBy`. The Made by section shows its model and provider, and is left out without it.
     */
    madeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
    /**
     * Characters, objects and places, to name a suggestion's bind target.
     */
    names?: readonly {
        id: string;
        name: string;
    }[];
    /**
     * The scene's composition events, to quote a suggestion's evidence.
     */
    events?: readonly {
        elementId: string;
        text?: string;
    }[];
    /**
     * The analysis's standing; undefined for a scene the engine has not analysed.
     */
    standing?: import("./lib/types.js").SceneStanding | undefined;
};
