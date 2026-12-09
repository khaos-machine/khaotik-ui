export default StoryPlayer;
type StoryPlayer = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const StoryPlayer: import("svelte").Component<{
    /**
     * Optional authored picture clips in composition seconds; null omits the lane. Host owns persistence, reference choice and timing constraints.
     */
    pictures?: readonly import("./lib/picture-range.js").PictureClip[] | null;
    /**
     * Engine-resolved picture currently under the playhead, independent of selection.
     */
    activePictureId?: string;
    /**
     * Selected authored picture clip.
     */
    selectedPictureId?: string;
    /**
     * Select a picture; host chooses whether to pause/seek.
     */
    onSelectPicture?: (id: string, source?: "context") => void;
    /**
     * Commit one move/trim; no callback on cancelled gestures. Shift bypasses pointer 0.1s snapping; keyboard arrows edit by 0.1s, Shift+arrows by 1s.
     */
    onChangePicture?: (id: string, range: {
        start: number;
        duration: number;
    }) => void;
    /**
     * Explicit picture-track editing intent.
     */
    onPictureAction?: (id: string, action: "add" | "insertBefore" | "insertAfter" | "split" | "delete") => void;
    /**
     * Host tools for intentional timeline selection.
     */
    tools?: import("svelte").Snippet;
    /**
     * Show the scene heading in the transport.
     */
    showContext?: boolean;
    /**
     * Intentionally selected reading scene id.
     */
    selectedReadingId?: string;
    /**
     * Reading selection, separate from seeking.
     */
    onSelectReading?: (sceneId: string) => void;
    /**
     * Render the built-in text panel. False when the host provides its own inspector.
     */
    showInspector?: boolean;
    /**
     * Draw only the transport: no lanes, no phone mini timeline and no text panel. The unreadable notice still shows.
     */
    timelineHidden?: boolean;
    /**
     * Pane toggles in the transport row, as the Toolbar's: an icon, named by its label, pressed while its pane shows. `at: 'start'` puts one at the row's left end; the rest sit at its right end. None, no toggles.
     */
    panes?: readonly {
        id: string;
        label: string;
        icon?: string;
        shown: boolean;
        at?: "start" | "end";
    }[];
    /**
     * A pane toggle was pressed, with its id.
     */
    onTogglePane?: (id: string) => void;
    /**
     * Saved read waveforms keyed by scene id. Each recording starts at zero locally; its scene supplies its position on the story timeline. Pending and failed media keep a seekable read block.
     */
    waveforms?: Record<string, {
        state: "loading" | "ready" | "failed";
        peaks?: {
            version: number;
            channels: number;
            sample_rate: number;
            samples_per_pixel: number;
            bits: number;
            length: number;
            data: number[];
        };
        message?: string;
    }>;
    /**
     * Emphasize the recording track with neutral event bars and a brand playhead. Default false preserves the composition view.
     */
    audioEmphasis?: boolean;
    /**
     * Khaos Engine's composition item's `segments`, verbatim (`GET /v0/stories/{id}/compositions/{id}`, Engine 0.11.2). Times are integer MILLISECONDS on the way in and seconds on the way out. A scene's `durationMs` is asserted for PRESENCE: a scene missing it is reported, never sized zero. None given, nothing is drawn and the host shows its own empty state.
     */
    segments?: readonly {
        /**
         * `section` rows are STRUCTURE — an act or a sequence — drawn on the band above the ruler. They are not scenes and they are not lanes.
         */
        kind: "scene" | "section";
        /**
         * A scene's id.
         */
        sceneId?: string;
        /**
         * A scene's place in the story; with an empty heading it is named "Scene {index + 1}". Null, with a null heading, for a scene the story no longer holds.
         */
        index?: number | null;
        /**
         * A scene's heading.
         */
        heading?: string | null;
        /**
         * A scene's length, Engine's sum of its own events. **Required on a scene**: an absent key is reported on the unreadable channel, never inferred. A section has none.
         */
        durationMs?: number | null;
        /**
         * A section's id; the id `onSelectSection` reports.
         */
        sectionId?: string;
        /**
         * A section's depth, as the section document holds it: 1 is an act, deeper is a sequence. Read as a number; null or non-numeric is 1.
         */
        level?: number | string | null;
        /**
         * A section's title. Empty or null draws no text, and the band is named "Section at {start}".
         */
        title?: string | null;
        events: readonly {
            /**
             * The story graph's event id, shared with the Scene item's event.
             */
            id: string;
            /**
             * `dialogue`, `action`, `transition`, `synopsis`…
             */
            kind: string;
            /**
             * Integer milliseconds from the composition's start.
             */
            startMs: number;
            /**
             * Integer milliseconds. `0` is a measurement shorter than the timeline can express, never "unknown".
             */
            durationMs: number;
            /**
             * `estimated` shows "· estimated" beside the beat's time and in its bar's title.
             */
            timing?: "estimated" | "set";
            /**
             * Dialogue only; named through `characters`.
             */
            characterId?: string;
        }[];
    }[] | null;
    /**
     * The composition item's `characters` (`GET /v0/stories/{id}/compositions/{id}`, Engine 0.11.2), character id → name. A dialogue beat names its speaker from it; an id it lacks, or a name `""`, shows no speaker.
     */
    characters?: Readonly<Record<string, string>> | null;
    /**
     * The Scene items' events (`GET /v0/stories/{id}/scenes/{id}`, Engine 0.11.2), verbatim, which carry each beat's words under the same event id. May be partial (filled scene by scene): a beat not found shows no text.
     */
    sceneEvents?: readonly {
        id: string;
        kind?: string;
        text?: string;
        characterId?: string;
        characterName?: string;
        parenthetical?: string;
    }[] | null;
    /**
     * The composition's length, the list row's `durationMs` (`GET /v0/stories/{id}/compositions`, Engine 0.11.2, the row whose `id` is the item's). Printed as the total, and as the last section's end. None given, neither prints: it is never derived.
     */
    durationMs?: number | null;
    /**
     * Playhead position in seconds. Controlled — the host owns the clock; this component never advances it.
     */
    currentTime?: number;
    /**
     * Whether the host is playing. Drives the transport icon only; playback itself is the host's.
     */
    playing?: boolean;
    /**
     * Pixels per second, and the timeline scrolls horizontally. NOT fit-to-width: fitting a feature-length composition to a viewport puts most beats under one pixel. At the default 10, a one-second beat is 10px and still exactly proportional.
     */
    scale?: number;
    /**
     * Explicitly selected element. Takes precedence over the playhead for the content panel, so reading a beat does not fight the transport.
     */
    selectedElementId?: string;
    /**
     * Explicitly selected SECTION — an act or a sequence on the band. Its own axis, deliberately: reusing `selectedElementId` for it would merge the segment axis and the element axis that D66 keeps apart. Takes precedence over both the playhead and an element selection, because it is the more explicit act.
     */
    selectedSectionId?: string;
    /**
     * Which typed lanes to draw, in order (#22) — `scenes`, `action`, `dialogue`, `transition`, `audio`. The ruler is always drawn. **Sections are not among them** — they are structure over the ruler, and they never reach this list. The lanes are **derived from `segments`**, not supplied: every one is already recoverable from the composition's beats, so a lane prop carrying its own segment lists would be a second source for the same truth. This chooses and orders; it does not carry data. A lane with no content is omitted, and an element kind the engine adds later appears on its own lane rather than vanishing. **Values must be distinct** — this list is keyed on the lane name, so a duplicate throws `each_key_duplicate` and the timeline does not render. The same rule a `<select>` has always had. The one wrinkle its siblings do not have: empty lanes are dropped (`lib/timeline.js`), so a repeated lane only collides when it actually has content — which makes a duplicate render fine on one composition and abort on the next.
     */
    lanes?: readonly ("scenes" | "action" | "dialogue" | "transition" | "audio")[];
    /**
     * Seconds. Fired by clicking the ruler or a beat.
     */
    onSeek?: (seconds: number) => void;
    /**
     * The clicked element id.
     */
    onSelect?: (elementId: string) => void;
    /**
     * The clicked section id. Fired by the band, and by nothing else — a band click never reports on `onSelect` or moves the playhead, because selecting an act is not seeking to one.
     */
    onSelectSection?: (sectionId: string) => void;
    /**
     * Play/pause pressed.
     */
    onTogglePlay?: () => void;
    /**
     * Stop pressed.
     */
    onStop?: () => void;
    /**
     * Previous scene pressed.
     */
    onPreviousScene?: () => void;
    /**
     * Next scene pressed.
     */
    onNextScene?: () => void;
    /**
     * Previous beat pressed.
     */
    onPreviousBeat?: () => void;
    /**
     * Next beat pressed.
     */
    onNextBeat?: () => void;
    /**
     * Pointer scrubbing begins; host may pause its audio clock.
     */
    onScrubStart?: () => void;
    /**
     * Pointer gesture ends or is cancelled; host may resume playback.
     */
    onScrubEnd?: () => void;
    /**
     * New pixels-per-second from the zoom control.
     */
    onScaleChange?: (scale: number) => void;
    /**
     * The zoom control's lowest pixels-per-second. Defaults to 2.
     */
    minScale?: number;
    /**
     * The zoom control's highest pixels-per-second. Defaults to 50; a scene read goes to 400.
     */
    maxScale?: number;
    /**
     * The recording behind the timeline's clock, as khaosd's audiowaveform v2 peaks — one scene read. Given, each measured block draws its stretch of the waveform inside its button, after its name; the button's name, focus and keys are unchanged. The composition Player passes none.
     */
    peaks?: {
        version: number;
        channels: number;
        sample_rate: number;
        samples_per_pixel: number;
        bits: number;
        length: number;
        data: number[];
    } | null;
}, {}, "">;
type Props = {
    /**
     * Optional authored picture clips in composition seconds; null omits the lane. Host owns persistence, reference choice and timing constraints.
     */
    pictures?: readonly import("./lib/picture-range.js").PictureClip[] | null;
    /**
     * Engine-resolved picture currently under the playhead, independent of selection.
     */
    activePictureId?: string;
    /**
     * Selected authored picture clip.
     */
    selectedPictureId?: string;
    /**
     * Select a picture; host chooses whether to pause/seek.
     */
    onSelectPicture?: (id: string, source?: "context") => void;
    /**
     * Commit one move/trim; no callback on cancelled gestures. Shift bypasses pointer 0.1s snapping; keyboard arrows edit by 0.1s, Shift+arrows by 1s.
     */
    onChangePicture?: (id: string, range: {
        start: number;
        duration: number;
    }) => void;
    /**
     * Explicit picture-track editing intent.
     */
    onPictureAction?: (id: string, action: "add" | "insertBefore" | "insertAfter" | "split" | "delete") => void;
    /**
     * Host tools for intentional timeline selection.
     */
    tools?: import("svelte").Snippet;
    /**
     * Show the scene heading in the transport.
     */
    showContext?: boolean;
    /**
     * Intentionally selected reading scene id.
     */
    selectedReadingId?: string;
    /**
     * Reading selection, separate from seeking.
     */
    onSelectReading?: (sceneId: string) => void;
    /**
     * Render the built-in text panel. False when the host provides its own inspector.
     */
    showInspector?: boolean;
    /**
     * Draw only the transport: no lanes, no phone mini timeline and no text panel. The unreadable notice still shows.
     */
    timelineHidden?: boolean;
    /**
     * Pane toggles in the transport row, as the Toolbar's: an icon, named by its label, pressed while its pane shows. `at: 'start'` puts one at the row's left end; the rest sit at its right end. None, no toggles.
     */
    panes?: readonly {
        id: string;
        label: string;
        icon?: string;
        shown: boolean;
        at?: "start" | "end";
    }[];
    /**
     * A pane toggle was pressed, with its id.
     */
    onTogglePane?: (id: string) => void;
    /**
     * Saved read waveforms keyed by scene id. Each recording starts at zero locally; its scene supplies its position on the story timeline. Pending and failed media keep a seekable read block.
     */
    waveforms?: Record<string, {
        state: "loading" | "ready" | "failed";
        peaks?: {
            version: number;
            channels: number;
            sample_rate: number;
            samples_per_pixel: number;
            bits: number;
            length: number;
            data: number[];
        };
        message?: string;
    }>;
    /**
     * Emphasize the recording track with neutral event bars and a brand playhead. Default false preserves the composition view.
     */
    audioEmphasis?: boolean;
    /**
     * Khaos Engine's composition item's `segments`, verbatim (`GET /v0/stories/{id}/compositions/{id}`, Engine 0.11.2). Times are integer MILLISECONDS on the way in and seconds on the way out. A scene's `durationMs` is asserted for PRESENCE: a scene missing it is reported, never sized zero. None given, nothing is drawn and the host shows its own empty state.
     */
    segments?: readonly {
        /**
         * `section` rows are STRUCTURE — an act or a sequence — drawn on the band above the ruler. They are not scenes and they are not lanes.
         */
        kind: "scene" | "section";
        /**
         * A scene's id.
         */
        sceneId?: string;
        /**
         * A scene's place in the story; with an empty heading it is named "Scene {index + 1}". Null, with a null heading, for a scene the story no longer holds.
         */
        index?: number | null;
        /**
         * A scene's heading.
         */
        heading?: string | null;
        /**
         * A scene's length, Engine's sum of its own events. **Required on a scene**: an absent key is reported on the unreadable channel, never inferred. A section has none.
         */
        durationMs?: number | null;
        /**
         * A section's id; the id `onSelectSection` reports.
         */
        sectionId?: string;
        /**
         * A section's depth, as the section document holds it: 1 is an act, deeper is a sequence. Read as a number; null or non-numeric is 1.
         */
        level?: number | string | null;
        /**
         * A section's title. Empty or null draws no text, and the band is named "Section at {start}".
         */
        title?: string | null;
        events: readonly {
            /**
             * The story graph's event id, shared with the Scene item's event.
             */
            id: string;
            /**
             * `dialogue`, `action`, `transition`, `synopsis`…
             */
            kind: string;
            /**
             * Integer milliseconds from the composition's start.
             */
            startMs: number;
            /**
             * Integer milliseconds. `0` is a measurement shorter than the timeline can express, never "unknown".
             */
            durationMs: number;
            /**
             * `estimated` shows "· estimated" beside the beat's time and in its bar's title.
             */
            timing?: "estimated" | "set";
            /**
             * Dialogue only; named through `characters`.
             */
            characterId?: string;
        }[];
    }[] | null;
    /**
     * The composition item's `characters` (`GET /v0/stories/{id}/compositions/{id}`, Engine 0.11.2), character id → name. A dialogue beat names its speaker from it; an id it lacks, or a name `""`, shows no speaker.
     */
    characters?: Readonly<Record<string, string>> | null;
    /**
     * The Scene items' events (`GET /v0/stories/{id}/scenes/{id}`, Engine 0.11.2), verbatim, which carry each beat's words under the same event id. May be partial (filled scene by scene): a beat not found shows no text.
     */
    sceneEvents?: readonly {
        id: string;
        kind?: string;
        text?: string;
        characterId?: string;
        characterName?: string;
        parenthetical?: string;
    }[] | null;
    /**
     * The composition's length, the list row's `durationMs` (`GET /v0/stories/{id}/compositions`, Engine 0.11.2, the row whose `id` is the item's). Printed as the total, and as the last section's end. None given, neither prints: it is never derived.
     */
    durationMs?: number | null;
    /**
     * Playhead position in seconds. Controlled — the host owns the clock; this component never advances it.
     */
    currentTime?: number;
    /**
     * Whether the host is playing. Drives the transport icon only; playback itself is the host's.
     */
    playing?: boolean;
    /**
     * Pixels per second, and the timeline scrolls horizontally. NOT fit-to-width: fitting a feature-length composition to a viewport puts most beats under one pixel. At the default 10, a one-second beat is 10px and still exactly proportional.
     */
    scale?: number;
    /**
     * Explicitly selected element. Takes precedence over the playhead for the content panel, so reading a beat does not fight the transport.
     */
    selectedElementId?: string;
    /**
     * Explicitly selected SECTION — an act or a sequence on the band. Its own axis, deliberately: reusing `selectedElementId` for it would merge the segment axis and the element axis that D66 keeps apart. Takes precedence over both the playhead and an element selection, because it is the more explicit act.
     */
    selectedSectionId?: string;
    /**
     * Which typed lanes to draw, in order (#22) — `scenes`, `action`, `dialogue`, `transition`, `audio`. The ruler is always drawn. **Sections are not among them** — they are structure over the ruler, and they never reach this list. The lanes are **derived from `segments`**, not supplied: every one is already recoverable from the composition's beats, so a lane prop carrying its own segment lists would be a second source for the same truth. This chooses and orders; it does not carry data. A lane with no content is omitted, and an element kind the engine adds later appears on its own lane rather than vanishing. **Values must be distinct** — this list is keyed on the lane name, so a duplicate throws `each_key_duplicate` and the timeline does not render. The same rule a `<select>` has always had. The one wrinkle its siblings do not have: empty lanes are dropped (`lib/timeline.js`), so a repeated lane only collides when it actually has content — which makes a duplicate render fine on one composition and abort on the next.
     */
    lanes?: readonly ("scenes" | "action" | "dialogue" | "transition" | "audio")[];
    /**
     * Seconds. Fired by clicking the ruler or a beat.
     */
    onSeek?: (seconds: number) => void;
    /**
     * The clicked element id.
     */
    onSelect?: (elementId: string) => void;
    /**
     * The clicked section id. Fired by the band, and by nothing else — a band click never reports on `onSelect` or moves the playhead, because selecting an act is not seeking to one.
     */
    onSelectSection?: (sectionId: string) => void;
    /**
     * Play/pause pressed.
     */
    onTogglePlay?: () => void;
    /**
     * Stop pressed.
     */
    onStop?: () => void;
    /**
     * Previous scene pressed.
     */
    onPreviousScene?: () => void;
    /**
     * Next scene pressed.
     */
    onNextScene?: () => void;
    /**
     * Previous beat pressed.
     */
    onPreviousBeat?: () => void;
    /**
     * Next beat pressed.
     */
    onNextBeat?: () => void;
    /**
     * Pointer scrubbing begins; host may pause its audio clock.
     */
    onScrubStart?: () => void;
    /**
     * Pointer gesture ends or is cancelled; host may resume playback.
     */
    onScrubEnd?: () => void;
    /**
     * New pixels-per-second from the zoom control.
     */
    onScaleChange?: (scale: number) => void;
    /**
     * The zoom control's lowest pixels-per-second. Defaults to 2.
     */
    minScale?: number;
    /**
     * The zoom control's highest pixels-per-second. Defaults to 50; a scene read goes to 400.
     */
    maxScale?: number;
    /**
     * The recording behind the timeline's clock, as khaosd's audiowaveform v2 peaks — one scene read. Given, each measured block draws its stretch of the waveform inside its button, after its name; the button's name, focus and keys are unchanged. The composition Player passes none.
     */
    peaks?: {
        version: number;
        channels: number;
        sample_rate: number;
        samples_per_pixel: number;
        bits: number;
        length: number;
        data: number[];
    } | null;
};
