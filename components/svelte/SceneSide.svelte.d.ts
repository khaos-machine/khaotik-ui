export default SceneSide;
type SceneSide = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const SceneSide: import("svelte").Component<{
    /**
     * The selected scene: Khaos Engine's `GET /v0/stories/{id}/scenes/{sceneId}` item (Engine 0.11.2), as sent; null when none is selected. It names its own speakers, place, places and objects.
     */
    scene?: import("./lib/scenes.js").SceneItem | null;
    /**
     * The host's line inspector, rendered in place of everything else while a line is selected.
     */
    line?: import("svelte").Snippet | undefined;
    /**
     * The host's scene reads, under Scene reads; the section is left out without it.
     */
    reads?: import("svelte").Snippet | undefined;
}, {}, "">;
type Props = {
    /**
     * The selected scene: Khaos Engine's `GET /v0/stories/{id}/scenes/{sceneId}` item (Engine 0.11.2), as sent; null when none is selected. It names its own speakers, place, places and objects.
     */
    scene?: import("./lib/scenes.js").SceneItem | null;
    /**
     * The host's line inspector, rendered in place of everything else while a line is selected.
     */
    line?: import("svelte").Snippet | undefined;
    /**
     * The host's scene reads, under Scene reads; the section is left out without it.
     */
    reads?: import("svelte").Snippet | undefined;
};
