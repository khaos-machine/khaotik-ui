export default Toolbar;
type Toolbar = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const Toolbar: import("svelte").Component<{
    /**
     * Current document/scene context, right aligned before pane toggles.
     */
    context?: string;
    /**
     * The window's title: the story's name.
     */
    title?: string;
    /**
     * The workspaces, for the switcher. None hides it.
     */
    modes?: {
        value: string;
        label: string;
    }[];
    /**
     * The current workspace.
     */
    mode?: string;
    /**
     * Asked with a workspace.
     */
    onmode?: (mode: string) => void;
    /**
     * The toolbar's command buttons, in order.
     */
    commands?: import("./lib/commands.js").Command[];
    /**
     * Asked with an enabled command's id.
     */
    onrun?: (id: string) => void;
    /**
     * The pane toggles, in order.
     */
    panes?: {
        id: string;
        /**
         * The toggle's accessible name.
         */
        label: string;
        /**
         * Phosphor icon name.
         */
        icon?: string;
        /**
         * Whether the pane is shown now.
         */
        shown: boolean;
    }[];
    /**
     * Asked with a pane's id.
     */
    ontogglepane?: (id: string) => void;
    /**
     * The filter text. `null` hides the field.
     */
    filter?: string | null;
    /**
     * The filter's accessible name: name the list it filters.
     */
    filterLabel?: string;
    /**
     * Called with the new filter text.
     */
    onfilter?: (value: string) => void;
    /**
     * Below 600px of its own width, the phone row: 44px targets, a row that scrolls with a fade, the title's floor. Off unless the host opts in.
     */
    phone?: boolean;
    /**
     * The toolbar's width in px. 0 measures it.
     */
    width?: number;
    /**
     * Below this width the switcher becomes a pop-up button.
     */
    compactBelow?: number;
    /**
     * The `data-ui-id` prefix (audit §3.14).
     */
    uiId?: string;
    /**
     * Where you are, first: the host's home cell, drawn before the title and outside the drag region. It keeps its width. At phone width the title's floor gives up whatever a leading cell leaves the row short: a wider cell costs the story's name more.
     */
    leading?: import("svelte").Snippet;
    /**
     * More of where you are, right after the switcher: a workspace switch.
     */
    lead?: import("svelte").Snippet;
    /**
     * More of what you can do, after the pane toggles.
     */
    tools?: import("svelte").Snippet;
    /**
     * Status at the trailing edge, before the settings gear: a failure and its Retry, and any lasting cells a host keeps there (a budget, an account menu), as direct children. Mark the message `data-toolbar-message`: at phone width, short of room, it alone truncates with an ellipsis (its text, accessible name and role kept). Everything else, a wrapper included, stays whole. Unmarked, nothing in the status truncates: it stays whole, the title can fall below its floor, and focused controls in the row can sit under the fade. Mark your message to keep the title.
     */
    status?: import("svelte").Snippet;
    /**
     * Opens settings. Absent, no gear is drawn.
     */
    onsettings?: () => void;
    /**
     * The gear's accessible name and tooltip.
     */
    settingsLabel?: string;
}, {}, "">;
type Props = {
    /**
     * Current document/scene context, right aligned before pane toggles.
     */
    context?: string;
    /**
     * The window's title: the story's name.
     */
    title?: string;
    /**
     * The workspaces, for the switcher. None hides it.
     */
    modes?: {
        value: string;
        label: string;
    }[];
    /**
     * The current workspace.
     */
    mode?: string;
    /**
     * Asked with a workspace.
     */
    onmode?: (mode: string) => void;
    /**
     * The toolbar's command buttons, in order.
     */
    commands?: import("./lib/commands.js").Command[];
    /**
     * Asked with an enabled command's id.
     */
    onrun?: (id: string) => void;
    /**
     * The pane toggles, in order.
     */
    panes?: {
        id: string;
        /**
         * The toggle's accessible name.
         */
        label: string;
        /**
         * Phosphor icon name.
         */
        icon?: string;
        /**
         * Whether the pane is shown now.
         */
        shown: boolean;
    }[];
    /**
     * Asked with a pane's id.
     */
    ontogglepane?: (id: string) => void;
    /**
     * The filter text. `null` hides the field.
     */
    filter?: string | null;
    /**
     * The filter's accessible name: name the list it filters.
     */
    filterLabel?: string;
    /**
     * Called with the new filter text.
     */
    onfilter?: (value: string) => void;
    /**
     * Below 600px of its own width, the phone row: 44px targets, a row that scrolls with a fade, the title's floor. Off unless the host opts in.
     */
    phone?: boolean;
    /**
     * The toolbar's width in px. 0 measures it.
     */
    width?: number;
    /**
     * Below this width the switcher becomes a pop-up button.
     */
    compactBelow?: number;
    /**
     * The `data-ui-id` prefix (audit §3.14).
     */
    uiId?: string;
    /**
     * Where you are, first: the host's home cell, drawn before the title and outside the drag region. It keeps its width. At phone width the title's floor gives up whatever a leading cell leaves the row short: a wider cell costs the story's name more.
     */
    leading?: import("svelte").Snippet;
    /**
     * More of where you are, right after the switcher: a workspace switch.
     */
    lead?: import("svelte").Snippet;
    /**
     * More of what you can do, after the pane toggles.
     */
    tools?: import("svelte").Snippet;
    /**
     * Status at the trailing edge, before the settings gear: a failure and its Retry, and any lasting cells a host keeps there (a budget, an account menu), as direct children. Mark the message `data-toolbar-message`: at phone width, short of room, it alone truncates with an ellipsis (its text, accessible name and role kept). Everything else, a wrapper included, stays whole. Unmarked, nothing in the status truncates: it stays whole, the title can fall below its floor, and focused controls in the row can sit under the fade. Mark your message to keep the title.
     */
    status?: import("svelte").Snippet;
    /**
     * Opens settings. Absent, no gear is drawn.
     */
    onsettings?: () => void;
    /**
     * The gear's accessible name and tooltip.
     */
    settingsLabel?: string;
};
