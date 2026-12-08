/**
 * The view, or null when the record holds neither a story nor a setting reading.
 * @param {Dict | undefined | null} analysis The entry's `analysis`.
 * @param {import('./scene-analysis.js').AnalysisMadeBy | Dict | null} [by] The entry's `madeBy`.
 * @param {((id: unknown) => string | null) | null} [placeName] `namesById` over the body's `places`. Without it, connections are left out and a reading names another place only by the `name` Engine stores.
 * @returns {PlaceAnalysisView | null}
 */
export function placeAnalysisView(analysis: Dict | undefined | null, by?: import("./scene-analysis.js").AnalysisMadeBy | Dict | null, placeName?: ((id: unknown) => string | null) | null): PlaceAnalysisView | null;
export type Dict = import("./analysis-labels.js").Dict;
export type Cited = import("./character-analysis.js").Cited;
export type Suggested = import("./character-analysis.js").Suggested;
/**
 * What the script's loose wording in this place's scenes means.
 */
export type Mention = {
    /**
     * "the kitchen", "his brownstone".
     */
    wording: string;
    /**
     * `means`: "This place", "Part of this place", another place's name (its `location_id` named through the place list, else the `name` Engine stores), or "Another place" when neither names it, "Elsewhere: the street", "Not a place" or "Cannot tell". `decidedBy`: "Both readers 0.88", "Analysis" or "Decision model 0.96".
     */
    readings: {
        means: string;
        decidedBy: string;
        lines: {
            scene: string;
            text: string;
        }[];
    }[];
};
/**
 * How this place joins another, with the lines that say so. Engine's `{a, b, relation,
 * decided_by, probability, evidence}`, its ends named through the place list.
 */
export type Connection = {
    /**
     * "ROOFTOP is inside FIFTH'S LOFT"; an end the list does not name reads "Another place".
     */
    sentence: string;
    /**
     * "Decision model 0.95", or "Mentions 0.93" for one the mentions imply.
     */
    decidedBy: string;
    evidence: {
        scene: string;
        words: string;
    }[];
};
export type PlaceAnalysisView = {
    summary: string;
    /**
     * True when the place has one scene and the story is that scene's own summary.
     */
    fromScene: boolean;
    role: {
        weight: string;
        does: string;
    };
    events: {
        scene: string;
        what: string;
    }[];
    change: {
        kind: string;
        what: string;
        scenes: string;
        phases: {
            state: string;
            scenes: string;
        }[];
    };
    /**
     * What the engine counted; null when the analysis carries no `facts`.
     */
    facts: {
        scenes: number;
        interiorExterior: string;
        timeOfDay: string;
        parts: string[];
        spokenOf: number;
    } | null;
    setting: {
        atmosphere: string;
        stated: Cited[];
        changes: Cited[];
        suggested: Suggested[];
    };
    /**
     * Suggestions for Review, never applied.
     */
    mentions: Mention[];
    /**
     * Suggestions, never applied. Empty when the host passes no place list to name their ends.
     */
    connections: Connection[];
    /**
     * Null when the host passes no `madeBy`.
     */
    madeBy: import("./analysis-labels.js").MadeBy | null;
};
