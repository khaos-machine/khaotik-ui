export default PlaceDetail;
type PlaceDetail = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const PlaceDetail: import("svelte").Component<{
    /**
     * The selected place: Khaos Engine's location item (`GET /v0/stories/{id}/locations/{id}`, Engine 0.11.2), as sent; null when none is selected. Its `graph_context` is passed as the detail read's `graphContext`.
     */
    place?: import("./lib/places.js").PlaceItem | null;
    /**
     * The place's detail read, which carries its analysis, its `madeBy` and its graph context.
     */
    detail?: {
        kind: "idle";
    } | {
        kind: "loading";
    } | {
        kind: "failed";
        message?: string;
    } | {
        kind: "loaded";
        analysis: Record<string, unknown> | null;
        madeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
        graphContext?: Record<string, unknown> | null;
    };
    /**
     * The engine's standing for the place's analysis.
     */
    standing?: {
        state: string;
        reasons: readonly string[];
        details: readonly string[];
    } | undefined;
    /**
     * The project's headings read. Without it there is no Headings view: Khaos Engine serves no heading decisions.
     */
    headings?: {
        kind: "loading";
    } | {
        kind: "failed";
        message: string;
    } | {
        kind: "loaded";
        read: import("./lib/places.js").HeadingLocations;
    };
    /**
     * A headings change is being written.
     */
    headingsBusy?: boolean;
    /**
     * Reports a confirmed split.
     */
    onSplit?: (merge: import("./lib/places.js").HeadingDecision) => boolean | void | Promise<boolean | void>;
    /**
     * Reports a confirmed declaration.
     */
    onKeepApart?: (here: import("./lib/places.js").HeadingOccurrence, there: import("./lib/places.js").HeadingOccurrence) => boolean | void | Promise<boolean | void>;
    /**
     * The place's images read.
     */
    images?: import("./lib/types.js").SubjectImagesRead;
    /**
     * Resolved image URLs by reference id.
     */
    imageUrls?: Readonly<Record<string, string>>;
    /**
     * Reports an activated image.
     */
    onRevealImage?: (referenceId: string) => void;
    /**
     * The place's areas read. Without it there is no Areas view: Khaos Engine serves no place builder.
     */
    areas?: import("./lib/places.js").PlaceAreasRead;
    /**
     * Reports the view chosen.
     */
    onview?: (view: "analysis" | "images" | "cast" | "headings" | "areas") => void;
    /**
     * Every place, as PlaceAnalysis takes it: the `/analysis` body's `places`, which names the places a connection or a reading points at. A prop rather than part of `detail`, because it covers the whole story, not this place.
     */
    placeList?: readonly {
        id: string;
        name: string | null;
    }[] | null;
}, {}, "">;
type Props = {
    /**
     * The selected place: Khaos Engine's location item (`GET /v0/stories/{id}/locations/{id}`, Engine 0.11.2), as sent; null when none is selected. Its `graph_context` is passed as the detail read's `graphContext`.
     */
    place?: import("./lib/places.js").PlaceItem | null;
    /**
     * The place's detail read, which carries its analysis, its `madeBy` and its graph context.
     */
    detail?: {
        kind: "idle";
    } | {
        kind: "loading";
    } | {
        kind: "failed";
        message?: string;
    } | {
        kind: "loaded";
        analysis: Record<string, unknown> | null;
        madeBy?: import("./lib/scene-analysis.js").AnalysisMadeBy | null;
        graphContext?: Record<string, unknown> | null;
    };
    /**
     * The engine's standing for the place's analysis.
     */
    standing?: {
        state: string;
        reasons: readonly string[];
        details: readonly string[];
    } | undefined;
    /**
     * The project's headings read. Without it there is no Headings view: Khaos Engine serves no heading decisions.
     */
    headings?: {
        kind: "loading";
    } | {
        kind: "failed";
        message: string;
    } | {
        kind: "loaded";
        read: import("./lib/places.js").HeadingLocations;
    };
    /**
     * A headings change is being written.
     */
    headingsBusy?: boolean;
    /**
     * Reports a confirmed split.
     */
    onSplit?: (merge: import("./lib/places.js").HeadingDecision) => boolean | void | Promise<boolean | void>;
    /**
     * Reports a confirmed declaration.
     */
    onKeepApart?: (here: import("./lib/places.js").HeadingOccurrence, there: import("./lib/places.js").HeadingOccurrence) => boolean | void | Promise<boolean | void>;
    /**
     * The place's images read.
     */
    images?: import("./lib/types.js").SubjectImagesRead;
    /**
     * Resolved image URLs by reference id.
     */
    imageUrls?: Readonly<Record<string, string>>;
    /**
     * Reports an activated image.
     */
    onRevealImage?: (referenceId: string) => void;
    /**
     * The place's areas read. Without it there is no Areas view: Khaos Engine serves no place builder.
     */
    areas?: import("./lib/places.js").PlaceAreasRead;
    /**
     * Reports the view chosen.
     */
    onview?: (view: "analysis" | "images" | "cast" | "headings" | "areas") => void;
    /**
     * Every place, as PlaceAnalysis takes it: the `/analysis` body's `places`, which names the places a connection or a reading points at. A prop rather than part of `detail`, because it covers the whole story, not this place.
     */
    placeList?: readonly {
        id: string;
        name: string | null;
    }[] | null;
};
