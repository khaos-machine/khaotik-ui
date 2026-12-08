/**
 * The view, or null when the record holds neither a story nor a setting reading.
 * @param {Dict | undefined | null} analysis The entry's `analysis`.
 * @param {import('./scene-analysis.js').AnalysisMadeBy | Dict | null} [by] The entry's `madeBy`.
 * @returns {PlaceAnalysisView | null}
 */
export function placeAnalysisView(analysis: Dict | undefined | null, by?: import("./scene-analysis.js").AnalysisMadeBy | Dict | null): PlaceAnalysisView | null;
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
     * `means`: "This place", "Part of this place", another place's name, or "Another place" when the reading carries no name, "Elsewhere: the street", "Not a place" or "Cannot tell". `decidedBy`: "Both readers 0.88", "Analysis" or "Decision model 0.96".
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
     * Null when the host passes no `madeBy`.
     */
    madeBy: import("./analysis-labels.js").MadeBy | null;
};
