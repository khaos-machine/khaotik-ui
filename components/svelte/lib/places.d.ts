/**
 * A place's row: Khaos Engine's `GET /v0/stories/{id}/locations` Row (Engine 0.11.1), as sent.
 * @typedef {Object} PlaceRecord
 * @property {string} id
 * @property {string} name
 * @property {number} [scenes] The scenes set there.
 */
/**
 * A place's item: Khaos Engine's `GET /v0/stories/{id}/locations/{id}` (Engine 0.11.1), as sent.
 * `PlaceDetail` takes it as its `place`; the host passes its `graph_context` as the detail
 * read's `graphContext`.
 * @typedef {Object} PlaceItem
 * @property {string} id
 * @property {string} name
 * @property {readonly { id: string, index: number, heading: string }[]} [scenes] The scenes set there. Not read.
 * @property {readonly string[]} [aliases] Not read.
 * @property {readonly Record<string, unknown>[]} [mentions] Where the screenplay names the place. Not read.
 * @property {Record<string, unknown>} [graph_context] Who speaks in the place's scenes: `{scenes, characters}`.
 * @property {string} [version] The story version read.
 */
/**
 * @typedef {Object} PlaceRow
 * @property {string} id
 * @property {string} name
 * @property {number | null} scenes The scenes set there; null when Engine sent no count. Never invented.
 * @property {number | null} pages Null: Engine measures no page count, so the cell is blank (D96).
 * @property {number | null} named Null: Engine sends no count of the scenes that only name the place, so the cell is blank (D96).
 * @property {string} origin '': Engine's Row carries no origin.
 */
/** @param {readonly PlaceRecord[]} places @returns {PlaceRow[]} */
export function placeRows(places: readonly PlaceRecord[]): PlaceRow[];
/**
 * The fields of khaosd's object row (`/api/v1/dashboard/objects`) the destination reads.
 * @typedef {Object} ObjectRecord
 * @property {string} id
 * @property {string} name
 * @property {number} [scene_count]
 * @property {readonly string[]} [mentionedSceneIds]
 * @property {'individual' | 'group' | string} [identityKind]
 * @property {readonly string[]} [members] A group's members, by id.
 * @property {readonly string[]} [memberOf] The groups an object belongs to, by id.
 * @property {readonly { sceneId: string }[]} [appearances]
 */
/**
 * @typedef {Object} ObjectRow
 * @property {string} id
 * @property {string} name
 * @property {number} scenes
 * @property {number} named
 * @property {string} group "group of 2", "one of glasses" (RFC 0078 §3.1), or '' for a plain object.
 */
/** @param {readonly ObjectRecord[]} objects @returns {ObjectRow[]} */
export function objectRows(objects: readonly ObjectRecord[]): ObjectRow[];
/**
 * Where a heading sits in the screenplay, as khaosd read it.
 * @typedef {Object} HeadingSpan
 * @property {number} lineNumber
 * @property {string} lineText
 * @property {number} startByte
 * @property {number} endByte
 * @property {string} sourcePhrase
 */
/**
 * One scene's heading and the place the engine resolved it to.
 * @typedef {Object} HeadingOccurrence
 * @property {string} locationId
 * @property {string} sourceHash The screenplay revision it was read from; a declaration sends it back as read.
 * @property {{ sceneId: string, span: HeadingSpan }} evidence
 */
/**
 * A landed decision between two headings: a merge, or a declaration.
 * @typedef {Object} HeadingDecision
 * @property {'merged' | 'declaredSame' | 'declaredDifferent' | 'split'} state
 * @property {number} decisionSeq
 * @property {string} canonicalId
 * @property {string} retiredId
 * @property {string} sourceHash
 * @property {{ sceneId: string, span: HeadingSpan }} canonical
 * @property {{ sceneId: string, span: HeadingSpan }} retired
 * @property {boolean} inEffect
 * @property {number} [mergeSeq] For a split: the merge it undid.
 */
/**
 * The project's headings as khaosd serves them (`/api/v1/locations/headings`).
 * @typedef {Object} HeadingLocations
 * @property {string} sourceHash
 * @property {readonly HeadingOccurrence[]} occurrences
 * @property {readonly HeadingDecision[]} decisions
 */
/**
 * What a place's Headings view shows.
 * @typedef {Object} PlaceHeadings
 * @property {HeadingOccurrence[]} occurrences This place's headings, in scene order.
 * @property {HeadingDecision[]} merges Merges into this place that are in effect: the headings it absorbed.
 * @property {HeadingDecision[]} keptApart Declarations in effect that keep this place apart from another.
 */
/**
 * A screenplay line the place builder cites for an area.
 * @typedef {Object} AreaCitation
 * @property {'space' | 'fixedFeature' | 'dressing' | 'lighting'} field The part of the brief it supports.
 * @property {string} detail The engine's sentence.
 * @property {readonly number[]} [sceneNumbers] The scenes it comes from; absent until the engine sends them.
 */
/**
 * An area of a place, as the place builder prepares it (`preparation.areas[]`).
 * @typedef {Object} PlaceArea
 * @property {string} name
 * @property {{ spatialDescription: string, fixedFeatures: readonly string[], dressing: string, lighting: string, unknowns: readonly string[] }} brief
 * @property {readonly AreaCitation[]} cited
 */
/** @typedef {{ kind: 'loading' } | { kind: 'failed', message: string } | { kind: 'loaded', areas?: readonly PlaceArea[] }} PlaceAreasRead */
/** @param {HeadingLocations} read @param {string} locationId @returns {PlaceHeadings} */
export function headingsFor(read: HeadingLocations, locationId: string): PlaceHeadings;
export function placeCastBars(graphContext: Record<string, unknown> | null | undefined): {
    label: string;
    value: number;
}[];
export function headingsOtherThan(read: HeadingLocations, locationId: string): HeadingOccurrence[];
/**
 * A place's row: Khaos Engine's `GET /v0/stories/{id}/locations` Row (Engine 0.11.1), as sent.
 */
export type PlaceRecord = {
    id: string;
    name: string;
    /**
     * The scenes set there.
     */
    scenes?: number;
};
/**
 * A place's item: Khaos Engine's `GET /v0/stories/{id}/locations/{id}` (Engine 0.11.1), as sent.
 * `PlaceDetail` takes it as its `place`; the host passes its `graph_context` as the detail
 * read's `graphContext`.
 */
export type PlaceItem = {
    id: string;
    name: string;
    /**
     * The scenes set there. Not read.
     */
    scenes?: readonly {
        id: string;
        index: number;
        heading: string;
    }[];
    /**
     * Not read.
     */
    aliases?: readonly string[];
    /**
     * Where the screenplay names the place. Not read.
     */
    mentions?: readonly Record<string, unknown>[];
    /**
     * Who speaks in the place's scenes: `{scenes, characters}`.
     */
    graph_context?: Record<string, unknown>;
    /**
     * The story version read.
     */
    version?: string;
};
export type PlaceRow = {
    id: string;
    name: string;
    /**
     * The scenes set there; null when Engine sent no count. Never invented.
     */
    scenes: number | null;
    /**
     * Null: Engine measures no page count, so the cell is blank (D96).
     */
    pages: number | null;
    /**
     * Null: Engine sends no count of the scenes that only name the place, so the cell is blank (D96).
     */
    named: number | null;
    /**
     * '': Engine's Row carries no origin.
     */
    origin: string;
};
/**
 * The fields of khaosd's object row (`/api/v1/dashboard/objects`) the destination reads.
 */
export type ObjectRecord = {
    id: string;
    name: string;
    scene_count?: number;
    mentionedSceneIds?: readonly string[];
    identityKind?: "individual" | "group" | string;
    /**
     * A group's members, by id.
     */
    members?: readonly string[];
    /**
     * The groups an object belongs to, by id.
     */
    memberOf?: readonly string[];
    appearances?: readonly {
        sceneId: string;
    }[];
};
export type ObjectRow = {
    id: string;
    name: string;
    scenes: number;
    named: number;
    /**
     * "group of 2", "one of glasses" (RFC 0078 §3.1), or '' for a plain object.
     */
    group: string;
};
/**
 * Where a heading sits in the screenplay, as khaosd read it.
 */
export type HeadingSpan = {
    lineNumber: number;
    lineText: string;
    startByte: number;
    endByte: number;
    sourcePhrase: string;
};
/**
 * One scene's heading and the place the engine resolved it to.
 */
export type HeadingOccurrence = {
    locationId: string;
    /**
     * The screenplay revision it was read from; a declaration sends it back as read.
     */
    sourceHash: string;
    evidence: {
        sceneId: string;
        span: HeadingSpan;
    };
};
/**
 * A landed decision between two headings: a merge, or a declaration.
 */
export type HeadingDecision = {
    state: "merged" | "declaredSame" | "declaredDifferent" | "split";
    decisionSeq: number;
    canonicalId: string;
    retiredId: string;
    sourceHash: string;
    canonical: {
        sceneId: string;
        span: HeadingSpan;
    };
    retired: {
        sceneId: string;
        span: HeadingSpan;
    };
    inEffect: boolean;
    /**
     * For a split: the merge it undid.
     */
    mergeSeq?: number;
};
/**
 * The project's headings as khaosd serves them (`/api/v1/locations/headings`).
 */
export type HeadingLocations = {
    sourceHash: string;
    occurrences: readonly HeadingOccurrence[];
    decisions: readonly HeadingDecision[];
};
/**
 * What a place's Headings view shows.
 */
export type PlaceHeadings = {
    /**
     * This place's headings, in scene order.
     */
    occurrences: HeadingOccurrence[];
    /**
     * Merges into this place that are in effect: the headings it absorbed.
     */
    merges: HeadingDecision[];
    /**
     * Declarations in effect that keep this place apart from another.
     */
    keptApart: HeadingDecision[];
};
/**
 * A screenplay line the place builder cites for an area.
 */
export type AreaCitation = {
    /**
     * The part of the brief it supports.
     */
    field: "space" | "fixedFeature" | "dressing" | "lighting";
    /**
     * The engine's sentence.
     */
    detail: string;
    /**
     * The scenes it comes from; absent until the engine sends them.
     */
    sceneNumbers?: readonly number[];
};
/**
 * An area of a place, as the place builder prepares it (`preparation.areas[]`).
 */
export type PlaceArea = {
    name: string;
    brief: {
        spatialDescription: string;
        fixedFeatures: readonly string[];
        dressing: string;
        lighting: string;
        unknowns: readonly string[];
    };
    cited: readonly AreaCitation[];
};
export type PlaceAreasRead = {
    kind: "loading";
} | {
    kind: "failed";
    message: string;
} | {
    kind: "loaded";
    areas?: readonly PlaceArea[];
};
