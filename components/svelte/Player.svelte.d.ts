export default Player;
type Player = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<Props>): void;
};
declare const Player: import("svelte").Component<{
    /**
     * The composition read.
     */
    state?: {
        kind: "loading";
    } | {
        kind: "uncomposed";
    } | {
        kind: "failed";
        message: string;
    } | {
        kind: "loaded";
    };
    /**
     * Khaos Engine's composition item's `segments` (`GET /v0/stories/{id}/compositions/{id}`, Engine 0.11.2), as StoryPlayer takes them.
     */
    segments?: readonly any[];
    /**
     * The same segments as `buildTimeline(segments, { characters, sceneEvents })` builds them (lib/timeline.js).
     */
    timeline?: {
        segments: readonly {
            sceneId?: string;
            sectionId?: string;
            label: string | null;
            duration?: number | null;
            events: readonly {
                elementId: string;
                elementType: string;
                characterName?: string | null;
                text?: string | null;
                duration: number | null;
            }[];
        }[];
    };
    /**
     * The composition item's `characters` (`GET /v0/stories/{id}/compositions/{id}`, Engine 0.11.2), id → name; passed to the timeline.
     */
    characters?: Readonly<Record<string, string>> | null;
    /**
     * The Scene items' events (`GET /v0/stories/{id}/scenes/{id}`, Engine 0.11.2), by event id; passed to the timeline. May be partial.
     */
    sceneEvents?: readonly {
        id: string;
        text?: string;
        parenthetical?: string;
    }[] | null;
    /**
     * The composition list row's `durationMs` (`GET /v0/stories/{id}/compositions`, Engine 0.11.2): printed as the total, and passed to the timeline. None given, only the elapsed time prints.
     */
    durationMs?: number | null;
    /**
     * The playing scene's position in the timeline, or -1.
     */
    currentSceneIndex?: number;
    /**
     * The inspected scene's position, or -1.
     */
    selectedSceneIndex?: number;
    /**
     * The beat under the playhead, as the composition holds it.
     */
    focus?: {
        elementId: string;
        elementType: string;
        characterName?: string;
        text?: string;
    } | null;
    /**
     * The scene under the playhead.
     */
    playingScene?: {
        sceneId?: string;
        sectionId?: string;
        label: string | null;
        duration?: number | null;
        events: readonly {
            elementId: string;
            elementType: string;
            characterName?: string | null;
            text?: string | null;
            duration: number | null;
        }[];
    } | null;
    /**
     * The selected scene. Null, with no beat selected either, closes the inspector.
     */
    inspected?: {
        sceneId?: string;
        sectionId?: string;
        label: string | null;
        duration?: number | null;
        events: readonly {
            elementId: string;
            elementType: string;
            characterName?: string | null;
            text?: string | null;
            duration: number | null;
        }[];
    } | null;
    /**
     * The speaking character, or ''.
     */
    activeCharacterName?: string;
    /**
     * The selected scene's text; 'none' when the engine has none.
     */
    sceneText?: {
        kind: "idle";
    } | {
        kind: "loading";
    } | {
        kind: "text";
        text: string;
    } | {
        kind: "none";
    } | {
        kind: "failed";
        message: string;
    };
    /**
     * The playhead, in seconds.
     */
    currentTime?: number;
    /**
     * Whether the transport is running.
     */
    playing?: boolean;
    /**
     * The timeline's zoom.
     */
    scale?: number;
    /**
     * The beat chosen on the timeline, or ''.
     */
    selectedElementId?: string;
    /**
     * Whether the player is on screen; the keyboard waits while it is not.
     */
    active?: boolean;
    /**
     * Reports a scene chosen for the inspector; -1 when Close or Esc clears it.
     */
    onSelectScene?: (index: number) => void;
    /**
     * Asks to move the playhead to a scene (double-click).
     */
    onGoToScene?: (index: number) => void;
    /**
     * Reports a beat chosen; '' when Close or Esc clears it.
     */
    onSelect?: (elementId: string) => void;
    /**
     * Asks to move the playhead.
     */
    onSeek?: (seconds: number) => void;
    /**
     * Asks to play or pause (Space).
     */
    onTogglePlay?: () => void;
    /**
     * Reports the timeline zoomed.
     */
    onScaleChange?: (scale: number) => void;
    /**
     * → key.
     */
    onNextBeat?: () => void;
    /**
     * ← key.
     */
    onPreviousBeat?: () => void;
    /**
     * ↓ key.
     */
    onNextScene?: () => void;
    /**
     * ↑ key.
     */
    onPreviousScene?: () => void;
    /**
     * Home.
     */
    onToStart?: () => void;
    /**
     * End.
     */
    onToEnd?: () => void;
}, {}, "">;
type Props = {
    /**
     * The composition read.
     */
    state?: {
        kind: "loading";
    } | {
        kind: "uncomposed";
    } | {
        kind: "failed";
        message: string;
    } | {
        kind: "loaded";
    };
    /**
     * Khaos Engine's composition item's `segments` (`GET /v0/stories/{id}/compositions/{id}`, Engine 0.11.2), as StoryPlayer takes them.
     */
    segments?: readonly any[];
    /**
     * The same segments as `buildTimeline(segments, { characters, sceneEvents })` builds them (lib/timeline.js).
     */
    timeline?: {
        segments: readonly {
            sceneId?: string;
            sectionId?: string;
            label: string | null;
            duration?: number | null;
            events: readonly {
                elementId: string;
                elementType: string;
                characterName?: string | null;
                text?: string | null;
                duration: number | null;
            }[];
        }[];
    };
    /**
     * The composition item's `characters` (`GET /v0/stories/{id}/compositions/{id}`, Engine 0.11.2), id → name; passed to the timeline.
     */
    characters?: Readonly<Record<string, string>> | null;
    /**
     * The Scene items' events (`GET /v0/stories/{id}/scenes/{id}`, Engine 0.11.2), by event id; passed to the timeline. May be partial.
     */
    sceneEvents?: readonly {
        id: string;
        text?: string;
        parenthetical?: string;
    }[] | null;
    /**
     * The composition list row's `durationMs` (`GET /v0/stories/{id}/compositions`, Engine 0.11.2): printed as the total, and passed to the timeline. None given, only the elapsed time prints.
     */
    durationMs?: number | null;
    /**
     * The playing scene's position in the timeline, or -1.
     */
    currentSceneIndex?: number;
    /**
     * The inspected scene's position, or -1.
     */
    selectedSceneIndex?: number;
    /**
     * The beat under the playhead, as the composition holds it.
     */
    focus?: {
        elementId: string;
        elementType: string;
        characterName?: string;
        text?: string;
    } | null;
    /**
     * The scene under the playhead.
     */
    playingScene?: {
        sceneId?: string;
        sectionId?: string;
        label: string | null;
        duration?: number | null;
        events: readonly {
            elementId: string;
            elementType: string;
            characterName?: string | null;
            text?: string | null;
            duration: number | null;
        }[];
    } | null;
    /**
     * The selected scene. Null, with no beat selected either, closes the inspector.
     */
    inspected?: {
        sceneId?: string;
        sectionId?: string;
        label: string | null;
        duration?: number | null;
        events: readonly {
            elementId: string;
            elementType: string;
            characterName?: string | null;
            text?: string | null;
            duration: number | null;
        }[];
    } | null;
    /**
     * The speaking character, or ''.
     */
    activeCharacterName?: string;
    /**
     * The selected scene's text; 'none' when the engine has none.
     */
    sceneText?: {
        kind: "idle";
    } | {
        kind: "loading";
    } | {
        kind: "text";
        text: string;
    } | {
        kind: "none";
    } | {
        kind: "failed";
        message: string;
    };
    /**
     * The playhead, in seconds.
     */
    currentTime?: number;
    /**
     * Whether the transport is running.
     */
    playing?: boolean;
    /**
     * The timeline's zoom.
     */
    scale?: number;
    /**
     * The beat chosen on the timeline, or ''.
     */
    selectedElementId?: string;
    /**
     * Whether the player is on screen; the keyboard waits while it is not.
     */
    active?: boolean;
    /**
     * Reports a scene chosen for the inspector; -1 when Close or Esc clears it.
     */
    onSelectScene?: (index: number) => void;
    /**
     * Asks to move the playhead to a scene (double-click).
     */
    onGoToScene?: (index: number) => void;
    /**
     * Reports a beat chosen; '' when Close or Esc clears it.
     */
    onSelect?: (elementId: string) => void;
    /**
     * Asks to move the playhead.
     */
    onSeek?: (seconds: number) => void;
    /**
     * Asks to play or pause (Space).
     */
    onTogglePlay?: () => void;
    /**
     * Reports the timeline zoomed.
     */
    onScaleChange?: (scale: number) => void;
    /**
     * → key.
     */
    onNextBeat?: () => void;
    /**
     * ← key.
     */
    onPreviousBeat?: () => void;
    /**
     * ↓ key.
     */
    onNextScene?: () => void;
    /**
     * ↑ key.
     */
    onPreviousScene?: () => void;
    /**
     * Home.
     */
    onToStart?: () => void;
    /**
     * End.
     */
    onToEnd?: () => void;
};
