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
     * Adds the details icon button, and a click anywhere on the bar outside its controls asks for the same. Keeps the bar, holding only the button, while nothing runs.
     */
    ondetails?: () => void;
    /**
     * The details button's accessible name and tooltip.
     */
    detailsLabel?: string;
    /**
     * The details button's Phosphor glyph.
     */
    detailsIcon?: string;
    /**
     * Whether what the details button opens is open: its `aria-expanded`, and a pressed look when true.
     */
    detailsExpanded?: boolean;
    /**
     * The id of what the details button opens: its `aria-controls`.
     */
    detailsControls?: string;
    /**
     * Shows `detailsLabel` beside the icon, from 600px up.
     */
    detailsText?: boolean;
    /**
     * `'leading'` makes the details button the bar's first item.
     */
    detailsPlacement?: "leading";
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
     * Adds the details icon button, and a click anywhere on the bar outside its controls asks for the same. Keeps the bar, holding only the button, while nothing runs.
     */
    ondetails?: () => void;
    /**
     * The details button's accessible name and tooltip.
     */
    detailsLabel?: string;
    /**
     * The details button's Phosphor glyph.
     */
    detailsIcon?: string;
    /**
     * Whether what the details button opens is open: its `aria-expanded`, and a pressed look when true.
     */
    detailsExpanded?: boolean;
    /**
     * The id of what the details button opens: its `aria-controls`.
     */
    detailsControls?: string;
    /**
     * Shows `detailsLabel` beside the icon, from 600px up.
     */
    detailsText?: boolean;
    /**
     * `'leading'` makes the details button the bar's first item.
     */
    detailsPlacement?: "leading";
};
import StatusBar from './StatusBar.svelte';
