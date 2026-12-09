export default ProjectCard;
type ProjectCard = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const ProjectCard: import("svelte").Component<{
    /**
     * The story-list entry, Khaos Engine's `GET /v0/stories`: `{ storyId, title, capturedAt, sourceBytes, extraction }`. `extraction.state` names the status chip in Alpine's words (`notExtracted` "Not extracted", `admitted` "Queued", `running` "Extracting", `completed` "Extracted", `failed` "Extraction failed", `abandoned` "Extraction stopped"); with `extraction` null or absent, or a state this build does not know, no chip renders. `extraction.pending` above 0 shows "N to review"; null (no stored view yet) and 0 show nothing. `capturedAt` (RFC 3339) shows as a relative time, and nothing when it is absent, does not parse or lies in the future. `sourceBytes` shows as the script's size, and nothing when it is absent, not a finite number or negative.
     */
    project?: Readonly<import("./lib/types.js").Project>;
    /**
     * The story's summary, Khaos Engine's `GET /v0/stories/{storyId}`. Its `counts` give the character, scene and location chips; the character count is Engine's before merges are applied, and its chip says so. Omit it and no count chip renders.
     */
    summary?: Readonly<import("./lib/types.js").StorySummary>;
    /**
     * Where the story opens. With it the card is a link: ⌘-click, middle-click and "Copy link" work, Enter follows it, and `onOpen` is not called. Without it the card is a button.
     */
    href?: string;
    /**
     * Cover art (1x). With a cover the monogram is replaced and a per-story identity tint is laid over the image, so a grid of cards stays scannable when every story shares placeholder art. Without one, the card keeps its monogram.
     */
    cover?: string;
    /**
     * Optional srcset for higher-density displays. Omitted entirely when empty — an empty srcset is a candidate list browsers can fail to resolve.
     */
    coverSrcset?: string;
    /**
     * Invoked when the card is activated, when it has no `href`; with `href` the link wins and this is never called. A host that routes in-page intercepts its own links. With neither, the card is disabled.
     */
    onOpen?: (event: MouseEvent) => void;
    /**
     * When set, shows **Remove from Recents** and binds its invocation. It removes the story from the host's recent list and never deletes it (project portability plan, D1). Hidden when omitted.
     */
    onRemove?: (event: MouseEvent) => void;
    /**
     * Renames the `onRemove` control for a host whose remove is not "Remove from Recents", such as "Delete". Its accessible name becomes "<removeLabel>: <title>".
     */
    removeLabel?: string;
    /**
     * The host's content below the footer — what a failed extraction offers (a fix, Report a Problem…), which only the host can choose. Raised above the card's activate overlay so its controls take the click, and outside the `aria-hidden` footer so they are announced. Omit it and the card draws no empty slot.
     */
    children?: import("svelte").Snippet;
}, {}, "">;
type Props = {
    /**
     * The story-list entry, Khaos Engine's `GET /v0/stories`: `{ storyId, title, capturedAt, sourceBytes, extraction }`. `extraction.state` names the status chip in Alpine's words (`notExtracted` "Not extracted", `admitted` "Queued", `running` "Extracting", `completed` "Extracted", `failed` "Extraction failed", `abandoned` "Extraction stopped"); with `extraction` null or absent, or a state this build does not know, no chip renders. `extraction.pending` above 0 shows "N to review"; null (no stored view yet) and 0 show nothing. `capturedAt` (RFC 3339) shows as a relative time, and nothing when it is absent, does not parse or lies in the future. `sourceBytes` shows as the script's size, and nothing when it is absent, not a finite number or negative.
     */
    project?: Readonly<import("./lib/types.js").Project>;
    /**
     * The story's summary, Khaos Engine's `GET /v0/stories/{storyId}`. Its `counts` give the character, scene and location chips; the character count is Engine's before merges are applied, and its chip says so. Omit it and no count chip renders.
     */
    summary?: Readonly<import("./lib/types.js").StorySummary>;
    /**
     * Where the story opens. With it the card is a link: ⌘-click, middle-click and "Copy link" work, Enter follows it, and `onOpen` is not called. Without it the card is a button.
     */
    href?: string;
    /**
     * Cover art (1x). With a cover the monogram is replaced and a per-story identity tint is laid over the image, so a grid of cards stays scannable when every story shares placeholder art. Without one, the card keeps its monogram.
     */
    cover?: string;
    /**
     * Optional srcset for higher-density displays. Omitted entirely when empty — an empty srcset is a candidate list browsers can fail to resolve.
     */
    coverSrcset?: string;
    /**
     * Invoked when the card is activated, when it has no `href`; with `href` the link wins and this is never called. A host that routes in-page intercepts its own links. With neither, the card is disabled.
     */
    onOpen?: (event: MouseEvent) => void;
    /**
     * When set, shows **Remove from Recents** and binds its invocation. It removes the story from the host's recent list and never deletes it (project portability plan, D1). Hidden when omitted.
     */
    onRemove?: (event: MouseEvent) => void;
    /**
     * Renames the `onRemove` control for a host whose remove is not "Remove from Recents", such as "Delete". Its accessible name becomes "<removeLabel>: <title>".
     */
    removeLabel?: string;
    /**
     * The host's content below the footer — what a failed extraction offers (a fix, Report a Problem…), which only the host can choose. Raised above the card's activate overlay so its controls take the click, and outside the `aria-hidden` footer so they are announced. Omit it and the card draws no empty slot.
     */
    children?: import("svelte").Snippet;
};
