/**
 * A suggestion in words; a bind names its target, by name when the story holds it.
 * @param {string} suggestion
 * @param {string} bindTo
 * @param {ViewLookup['names']} names
 */
export function suggestionWords(suggestion: string, bindTo: string, names: ViewLookup["names"]): string;
/**
 * @param {Record<string, unknown> | undefined | null} analysis The entry's `analysis`.
 * @param {ViewLookup} lookup
 * @param {AnalysisMadeBy | Record<string, unknown> | null} [madeBy] The entry's `madeBy`.
 * @returns {SceneAnalysisView | null}
 */
export function sceneAnalysisView(analysis: Record<string, unknown> | undefined | null, lookup: ViewLookup, madeBy?: AnalysisMadeBy | Record<string, unknown> | null): SceneAnalysisView | null;
export type Interaction = {
    from: string;
    to: string;
    type: string;
    valence: string;
    significance: string;
    description: string;
};
export type ArcMoment = {
    character: string;
    type: string;
    milestone: string;
    shift: string;
    description: string;
};
export type SuggestionView = {
    recordId: string;
    kind: string;
    /**
     * The suggestion in words: "bind to lock", "new", "supported".
     */
    words: string;
    /**
     * The engine's verdict on the suggestion: accepted, statement or rejected.
     */
    outcome: string;
    /**
     * Why it was not accepted, in the engine's words; empty when it was.
     */
    reason: string;
    /**
     * The scene lines it cites, or the event's id when the scene does not hold it.
     */
    evidence: string[];
};
/**
 * What made an analysis, as Engine serves it beside the analysis in each `/analysis` entry
 * (`GET /v0/stories/{id}/analysis`, Engine 0.4.0).
 */
export type AnalysisMadeBy = {
    /**
     * The provider the model ran on.
     */
    provider: string;
    /**
     * The model.
     */
    model: string;
    /**
     * The analysis run that wrote it. Not shown.
     */
    run: string;
    /**
     * Not shown.
     */
    producer_version?: string;
};
export type Provenance = {
    /**
     * The prompt that made it; null, because Engine does not serve it.
     */
    process: string | null;
    /**
     * The model that made it and the provider it ran on, from `madeBy`; null when `madeBy` names neither.
     */
    model: string | null;
    /**
     * The Stage 1 data the analysis was shown; null, because Engine does not serve it.
     */
    storyDataChange: string | null;
    /**
     * Null, because Engine does not serve it.
     */
    fingerprint: string | null;
};
export type SceneAnalysisView = {
    title: string;
    summary: string;
    pacing: string;
    tone: string;
    role: string;
    themes: string[];
    beats: string[];
    speakers: {
        name: string;
        goal: string;
        state: string;
    }[];
    interactions: Interaction[];
    arcMoments: ArcMoment[];
    /**
     * Every suggestion the engine reviewed, accepted or not. Suggestions, never decisions.
     */
    suggestions: SuggestionView[];
    /**
     * Null when the host passes no `madeBy`.
     */
    provenance: Provenance | null;
};
/**
 * What the view looks up in the host's lists.
 */
export type ViewLookup = {
    /**
     * Characters, objects and places, to name a bind target.
     */
    names: readonly {
        id: string;
        name: string;
    }[];
    /**
     * The scene's event texts by event id, to quote a suggestion's evidence.
     */
    lines: ReadonlyMap<string, string>;
};
