export default ObjectDetail;
type ObjectDetail = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const ObjectDetail: import("svelte").Component<{
    /**
     * The selected object: Khaos Engine's item (`GET /v0/stories/{id}/objects/{objectId}`, Engine 0.11.2), whose `scenes` the Scenes view lists; null when none is selected.
     */
    object?: import("./lib/places.js").ObjectItem | null;
    /**
     * Reports a scene to open.
     */
    onRevealScene?: (sceneId: string) => void;
    /**
     * The object's images read.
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
     * Reports the view chosen.
     */
    onview?: (view: "scenes" | "images") => void;
}, {}, "">;
type Props = {
    /**
     * The selected object: Khaos Engine's item (`GET /v0/stories/{id}/objects/{objectId}`, Engine 0.11.2), whose `scenes` the Scenes view lists; null when none is selected.
     */
    object?: import("./lib/places.js").ObjectItem | null;
    /**
     * Reports a scene to open.
     */
    onRevealScene?: (sceneId: string) => void;
    /**
     * The object's images read.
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
     * Reports the view chosen.
     */
    onview?: (view: "scenes" | "images") => void;
};
