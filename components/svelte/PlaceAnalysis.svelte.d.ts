export default PlaceAnalysis;
type PlaceAnalysis = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const PlaceAnalysis: import("svelte").Component<{
    /**
     * The place's analysis: Khaos Engine's `GET /v0/stories/{id}/analysis`, a `places[]` entry's `analysis` (Engine 0.4.0). Null, or a record with neither a story nor a setting reading, draws nothing.
     */
    analysis?: Record<string, unknown> | null;
    /**
     * What made it: the same entry's `madeBy`. The Made by section shows its model and provider, and is left out without it.
     */
    madeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
    /**
     * Every place, to name the others by id: the same body's `places` (Khaos Engine's `GET /v0/stories/{id}/analysis`, Engine 0.4.0). With it, Connections are shown and a reading names the place its `location_id` stands for. Without it (`undefined` or `null`), there is no Connections section, and a reading names another place only by the `name` Engine stores, else "Another place".
     */
    placeList?: readonly {
        id: string;
        name: string | null;
    }[] | null;
}, {}, "">;
type Props = {
    /**
     * The place's analysis: Khaos Engine's `GET /v0/stories/{id}/analysis`, a `places[]` entry's `analysis` (Engine 0.4.0). Null, or a record with neither a story nor a setting reading, draws nothing.
     */
    analysis?: Record<string, unknown> | null;
    /**
     * What made it: the same entry's `madeBy`. The Made by section shows its model and provider, and is left out without it.
     */
    madeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
    /**
     * Every place, to name the others by id: the same body's `places` (Khaos Engine's `GET /v0/stories/{id}/analysis`, Engine 0.4.0). With it, Connections are shown and a reading names the place its `location_id` stands for. Without it (`undefined` or `null`), there is no Connections section, and a reading names another place only by the `name` Engine stores, else "Another place".
     */
    placeList?: readonly {
        id: string;
        name: string | null;
    }[] | null;
};
