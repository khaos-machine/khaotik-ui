export default StoryOverview;
type StoryOverview = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const StoryOverview: import("svelte").Component<{
    /**
     * The project's title.
     */
    title?: string;
    /**
     * The `premise` entry's `analysis` in Khaos Engine's `GET /v0/stories/{id}/analysis` (Engine 0.4.0).
     */
    premise?: import("./lib/story-overview.js").SectionRead<import("./lib/story-overview.js").StoryPremise>;
    /**
     * The `structure` entry's `analysis` in the same read (Engine 0.4.0).
     */
    structure?: import("./lib/story-overview.js").SectionRead<import("./lib/story-overview.js").StoryStructure>;
    /**
     * Who named the turns: the `structure` entry's `madeBy` (Engine 0.4.0). Advanced's shape details name its model, and leave it out without one.
     */
    structureMadeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
    /**
     * The `coverage` entry's `analysis` in the same read (Engine 0.4.0).
     */
    coverage?: import("./lib/story-overview.js").SectionRead<Record<string, any>>;
    /**
     * The `journeys` in Khaos Engine's `GET /v0/stories/{id}/analysis`, as sent (Engine 0.4.0): each `{id, name, analysis, madeBy}`, in Engine's order. A journey whose `analysis` is null is not made yet, and gets no row and no lane.
     */
    journeys?: import("./lib/story-overview.js").SectionRead<readonly Record<string, any>[]>;
    /**
     * The `relationships` in the same read, as sent: each pair `{key, a, b, analysis, madeBy}`, read (a synthesis) or skipped, its ends named through `characterList`.
     */
    relationships?: import("./lib/story-overview.js").SectionRead<readonly Record<string, any>[]>;
    /**
     * The `characters` in the same read (Engine 0.4.0): every character, in Engine's order. It names a pair's ends by id and places the relationship graph's nodes. A host must pass it for pairs to render: without it (`undefined` or `null`), the Relationships card says it couldn't read them.
     */
    characterList?: readonly {
        id: string;
        name: string | null;
    }[] | null;
    /**
     * Advanced mode: models, confidence, lens scores and warnings.
     */
    advanced?: boolean;
    /**
     * The selected turn, character, journey or relationship, including skipped pairs.
     */
    selected?: import("./lib/story-overview.js").OverviewSelection | null;
    /**
     * Reports the selected entity's original list index.
     */
    onselect?: (item: import("./lib/story-overview.js").OverviewSelection) => void;
    /**
     * Each section's run action, one click each; the story budget bounds paid runs, so nothing asks first. Journeys and relationships have no action: their run only says when the pass is partial or failed, beside whatever was saved.
     */
    runs?: {
        premise?: {
            kind: "none";
        } | ({
            kind: "offer";
        } & {
            paid: boolean;
            maxCalls?: number;
        }) | {
            kind: "needs-budget";
        } | {
            kind: "running";
            paid?: boolean;
            progress?: string;
        } | {
            kind: "blocked";
            reason: string;
        } | {
            kind: "budget-reached";
            usd?: string;
            spentUsd?: string;
            maxCalls?: number;
        } | {
            kind: "failed";
            message: string;
            offer?: {
                paid: boolean;
                maxCalls?: number;
            };
        } | {
            kind: "done";
            totals?: readonly {
                attempts: number;
                provider: string;
                model: string;
            }[];
            maxCalls?: number;
        };
        structure?: {
            kind: "none";
        } | ({
            kind: "offer";
        } & {
            paid: boolean;
            maxCalls?: number;
        }) | {
            kind: "needs-budget";
        } | {
            kind: "running";
            paid?: boolean;
            progress?: string;
        } | {
            kind: "blocked";
            reason: string;
        } | {
            kind: "budget-reached";
            usd?: string;
            spentUsd?: string;
            maxCalls?: number;
        } | {
            kind: "failed";
            message: string;
            offer?: {
                paid: boolean;
                maxCalls?: number;
            };
        } | {
            kind: "done";
            totals?: readonly {
                attempts: number;
                provider: string;
                model: string;
            }[];
            maxCalls?: number;
        };
        coverage?: {
            kind: "none";
        } | ({
            kind: "offer";
        } & {
            paid: boolean;
            maxCalls?: number;
        }) | {
            kind: "needs-budget";
        } | {
            kind: "running";
            paid?: boolean;
            progress?: string;
        } | {
            kind: "blocked";
            reason: string;
        } | {
            kind: "budget-reached";
            usd?: string;
            spentUsd?: string;
            maxCalls?: number;
        } | {
            kind: "failed";
            message: string;
            offer?: {
                paid: boolean;
                maxCalls?: number;
            };
        } | {
            kind: "done";
            totals?: readonly {
                attempts: number;
                provider: string;
                model: string;
            }[];
            maxCalls?: number;
        };
        journeys?: {
            kind: "none";
        } | {
            kind: "running";
        } | {
            kind: "partial";
        } | {
            kind: "failed";
            message?: string;
        };
        relationships?: {
            kind: "none";
        } | {
            kind: "running";
        } | {
            kind: "partial";
        } | {
            kind: "failed";
            message?: string;
        };
    };
    /**
     * Starts a pass: `structure` (free), `structureNaming`, `coverage` or `premise`.
     */
    onrun?: (pass: "structure" | "structureNaming" | "coverage" | "premise") => void;
    /**
     * Opens this story's budget.
     */
    onsetbudget?: () => void;
    /**
     * Skipped pairs as selectable rows with their reasons, outside Advanced. Off: they are listed only under Advanced's Show details, as in 0.178.5.
     */
    showSkippedPairs?: boolean;
    /**
     * The structure's acts in Shape.
     */
    showStructureActs?: boolean;
    /**
     * Coverage's acts.
     */
    showCoverageActs?: boolean;
    /**
     * Coverage's scene entries.
     */
    showSceneEntries?: boolean;
    /**
     * Coverage's Structure measured section.
     */
    showMeasuredStructure?: boolean;
    /**
     * A partial or failed journeys or relationships pass (`runs.journeys`, `runs.relationships`), and failed turn naming, each said in its section.
     */
    showPassStates?: boolean;
    /**
     * Every scene id in Engine's story order, so the journeys can be drawn across the story: the same read's `scenes[].sceneId`, or `GET /v0/stories/{id}/scenes`. Empty: no lane is drawn, and the Journeys card lists the journeys instead.
     */
    sceneOrder?: readonly string[];
    /**
     * Asked with an evidence scene's id from the chosen journey's or pair's detail in its card.
     */
    onRevealScene?: (sceneId: string) => void;
    /**
     * Every evidence scene in that detail, as StoryOverviewSide takes it. Off: a journey turning point reveals its first scene only.
     */
    showEvidenceScenes?: boolean;
    /**
     * Says when nothing was scored or named: "No dimension was scored.", a lens's "Not scored", "No turning points were named.". Off: those parts draw nothing, or "haven't been named yet", as in 0.178.5.
     */
    showEmptyResults?: boolean;
}, {}, "">;
type Props = {
    /**
     * The project's title.
     */
    title?: string;
    /**
     * The `premise` entry's `analysis` in Khaos Engine's `GET /v0/stories/{id}/analysis` (Engine 0.4.0).
     */
    premise?: import("./lib/story-overview.js").SectionRead<import("./lib/story-overview.js").StoryPremise>;
    /**
     * The `structure` entry's `analysis` in the same read (Engine 0.4.0).
     */
    structure?: import("./lib/story-overview.js").SectionRead<import("./lib/story-overview.js").StoryStructure>;
    /**
     * Who named the turns: the `structure` entry's `madeBy` (Engine 0.4.0). Advanced's shape details name its model, and leave it out without one.
     */
    structureMadeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
    /**
     * The `coverage` entry's `analysis` in the same read (Engine 0.4.0).
     */
    coverage?: import("./lib/story-overview.js").SectionRead<Record<string, any>>;
    /**
     * The `journeys` in Khaos Engine's `GET /v0/stories/{id}/analysis`, as sent (Engine 0.4.0): each `{id, name, analysis, madeBy}`, in Engine's order. A journey whose `analysis` is null is not made yet, and gets no row and no lane.
     */
    journeys?: import("./lib/story-overview.js").SectionRead<readonly Record<string, any>[]>;
    /**
     * The `relationships` in the same read, as sent: each pair `{key, a, b, analysis, madeBy}`, read (a synthesis) or skipped, its ends named through `characterList`.
     */
    relationships?: import("./lib/story-overview.js").SectionRead<readonly Record<string, any>[]>;
    /**
     * The `characters` in the same read (Engine 0.4.0): every character, in Engine's order. It names a pair's ends by id and places the relationship graph's nodes. A host must pass it for pairs to render: without it (`undefined` or `null`), the Relationships card says it couldn't read them.
     */
    characterList?: readonly {
        id: string;
        name: string | null;
    }[] | null;
    /**
     * Advanced mode: models, confidence, lens scores and warnings.
     */
    advanced?: boolean;
    /**
     * The selected turn, character, journey or relationship, including skipped pairs.
     */
    selected?: import("./lib/story-overview.js").OverviewSelection | null;
    /**
     * Reports the selected entity's original list index.
     */
    onselect?: (item: import("./lib/story-overview.js").OverviewSelection) => void;
    /**
     * Each section's run action, one click each; the story budget bounds paid runs, so nothing asks first. Journeys and relationships have no action: their run only says when the pass is partial or failed, beside whatever was saved.
     */
    runs?: {
        premise?: {
            kind: "none";
        } | ({
            kind: "offer";
        } & {
            paid: boolean;
            maxCalls?: number;
        }) | {
            kind: "needs-budget";
        } | {
            kind: "running";
            paid?: boolean;
            progress?: string;
        } | {
            kind: "blocked";
            reason: string;
        } | {
            kind: "budget-reached";
            usd?: string;
            spentUsd?: string;
            maxCalls?: number;
        } | {
            kind: "failed";
            message: string;
            offer?: {
                paid: boolean;
                maxCalls?: number;
            };
        } | {
            kind: "done";
            totals?: readonly {
                attempts: number;
                provider: string;
                model: string;
            }[];
            maxCalls?: number;
        };
        structure?: {
            kind: "none";
        } | ({
            kind: "offer";
        } & {
            paid: boolean;
            maxCalls?: number;
        }) | {
            kind: "needs-budget";
        } | {
            kind: "running";
            paid?: boolean;
            progress?: string;
        } | {
            kind: "blocked";
            reason: string;
        } | {
            kind: "budget-reached";
            usd?: string;
            spentUsd?: string;
            maxCalls?: number;
        } | {
            kind: "failed";
            message: string;
            offer?: {
                paid: boolean;
                maxCalls?: number;
            };
        } | {
            kind: "done";
            totals?: readonly {
                attempts: number;
                provider: string;
                model: string;
            }[];
            maxCalls?: number;
        };
        coverage?: {
            kind: "none";
        } | ({
            kind: "offer";
        } & {
            paid: boolean;
            maxCalls?: number;
        }) | {
            kind: "needs-budget";
        } | {
            kind: "running";
            paid?: boolean;
            progress?: string;
        } | {
            kind: "blocked";
            reason: string;
        } | {
            kind: "budget-reached";
            usd?: string;
            spentUsd?: string;
            maxCalls?: number;
        } | {
            kind: "failed";
            message: string;
            offer?: {
                paid: boolean;
                maxCalls?: number;
            };
        } | {
            kind: "done";
            totals?: readonly {
                attempts: number;
                provider: string;
                model: string;
            }[];
            maxCalls?: number;
        };
        journeys?: {
            kind: "none";
        } | {
            kind: "running";
        } | {
            kind: "partial";
        } | {
            kind: "failed";
            message?: string;
        };
        relationships?: {
            kind: "none";
        } | {
            kind: "running";
        } | {
            kind: "partial";
        } | {
            kind: "failed";
            message?: string;
        };
    };
    /**
     * Starts a pass: `structure` (free), `structureNaming`, `coverage` or `premise`.
     */
    onrun?: (pass: "structure" | "structureNaming" | "coverage" | "premise") => void;
    /**
     * Opens this story's budget.
     */
    onsetbudget?: () => void;
    /**
     * Skipped pairs as selectable rows with their reasons, outside Advanced. Off: they are listed only under Advanced's Show details, as in 0.178.5.
     */
    showSkippedPairs?: boolean;
    /**
     * The structure's acts in Shape.
     */
    showStructureActs?: boolean;
    /**
     * Coverage's acts.
     */
    showCoverageActs?: boolean;
    /**
     * Coverage's scene entries.
     */
    showSceneEntries?: boolean;
    /**
     * Coverage's Structure measured section.
     */
    showMeasuredStructure?: boolean;
    /**
     * A partial or failed journeys or relationships pass (`runs.journeys`, `runs.relationships`), and failed turn naming, each said in its section.
     */
    showPassStates?: boolean;
    /**
     * Every scene id in Engine's story order, so the journeys can be drawn across the story: the same read's `scenes[].sceneId`, or `GET /v0/stories/{id}/scenes`. Empty: no lane is drawn, and the Journeys card lists the journeys instead.
     */
    sceneOrder?: readonly string[];
    /**
     * Asked with an evidence scene's id from the chosen journey's or pair's detail in its card.
     */
    onRevealScene?: (sceneId: string) => void;
    /**
     * Every evidence scene in that detail, as StoryOverviewSide takes it. Off: a journey turning point reveals its first scene only.
     */
    showEvidenceScenes?: boolean;
    /**
     * Says when nothing was scored or named: "No dimension was scored.", a lens's "Not scored", "No turning points were named.". Off: those parts draw nothing, or "haven't been named yet", as in 0.178.5.
     */
    showEmptyResults?: boolean;
};
