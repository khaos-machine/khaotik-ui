export default CharacterAnalysis;
type CharacterAnalysis = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const CharacterAnalysis: import("svelte").Component<{
    /**
     * The character's analysis: Khaos Engine's `GET /v0/stories/{id}/analysis`, a `characters[]` entry's `analysis` (Engine 0.4.0). Null, or a record with neither a story nor a casting reading, draws nothing.
     */
    analysis?: Record<string, unknown> | null;
    /**
     * What made it: the same entry's `madeBy`. The Made by section shows its model and provider, and is left out without it.
     */
    madeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
}, {}, "">;
type Props = {
    /**
     * The character's analysis: Khaos Engine's `GET /v0/stories/{id}/analysis`, a `characters[]` entry's `analysis` (Engine 0.4.0). Null, or a record with neither a story nor a casting reading, draws nothing.
     */
    analysis?: Record<string, unknown> | null;
    /**
     * What made it: the same entry's `madeBy`. The Made by section shows its model and provider, and is left out without it.
     */
    madeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
};
