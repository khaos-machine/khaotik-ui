export default ProjectStatusHUD;
type ProjectStatusHUD = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const ProjectStatusHUD: import("svelte").Component<{
    /**
     * The window is in front; a window behind shows no status.
     */
    active?: boolean;
    /**
     * The last action's result.
     */
    result?: import("svelte").ComponentProps<typeof StatusBar>["result"];
    /**
     * Running jobs.
     */
    jobs?: import("svelte").ComponentProps<typeof StatusBar>["jobs"];
    /**
     * Adds the details icon button, and a click anywhere on the bar outside its controls asks for the same.
     */
    ondetails?: import("svelte").ComponentProps<typeof StatusBar>["ondetails"];
    /**
     * The details button's accessible name and tooltip.
     */
    detailsLabel?: import("svelte").ComponentProps<typeof StatusBar>["detailsLabel"];
    /**
     * The details button's Phosphor glyph.
     */
    detailsIcon?: import("svelte").ComponentProps<typeof StatusBar>["detailsIcon"];
}, {}, "">;
type Props = {
    /**
     * The window is in front; a window behind shows no status.
     */
    active?: boolean;
    /**
     * The last action's result.
     */
    result?: import("svelte").ComponentProps<typeof StatusBar>["result"];
    /**
     * Running jobs.
     */
    jobs?: import("svelte").ComponentProps<typeof StatusBar>["jobs"];
    /**
     * Adds the details icon button, and a click anywhere on the bar outside its controls asks for the same.
     */
    ondetails?: import("svelte").ComponentProps<typeof StatusBar>["ondetails"];
    /**
     * The details button's accessible name and tooltip.
     */
    detailsLabel?: import("svelte").ComponentProps<typeof StatusBar>["detailsLabel"];
    /**
     * The details button's Phosphor glyph.
     */
    detailsIcon?: import("svelte").ComponentProps<typeof StatusBar>["detailsIcon"];
};
import StatusBar from './StatusBar.svelte';
