/**
 * A node's size from its own `scene_count`: 64 at 0, 210 at its kind's cap and above, by area in
 * between. A scene is 66.
 */
export function nodeSizeFor(node: any): number;
/**
 * Geometry only: every lens, neighborhood and region membership is Khaos Engine's
 * (`GET /v0/stories/{id}/atlas`). Nodes are placed in each lens's own order, and each carries
 * that index as `order`, by which its label is kept (frame ruling (g)).
 */
export function createLayouts(atlas: any): {
    layout: (variant: any, selectedId: any) => any;
    contributionLayout: (kind: any) => {
        nodes: any[];
        edges: any;
        width: number;
        height: number;
        contribution: boolean;
    };
    sequenceLayout: () => {
        nodes: any;
        edges: any;
        sequence: any;
        labelSpacing: number;
        width: number;
        height: number;
    };
    withSequence: (graph: any) => any;
    neighbors: (id: any) => Set<any>;
    nodes: any;
};
/**
 * Which labels to keep, as geometry alone (frame ruling (g), M7). Each entry is
 * `{pinned, order, nameBox, countBox}`, boxes as `{l, r, t, b}` and `countBox` null when no count
 * is drawn. Pinned entries go first, then by `order`, Engine's node order. A pinned entry keeps its
 * name and count. Otherwise the name with its count is kept if it collides with nothing kept; if
 * it does, the name is kept alone if that fits; otherwise both are hidden. A count is never kept
 * without its name. Returns `{name, count}` per entry, in the entries' order.
 * @param {readonly { pinned: boolean, order: number, nameBox: { l: number, r: number, t: number, b: number }, countBox: { l: number, r: number, t: number, b: number } | null }[]} entries
 * @returns {{ name: boolean, count: boolean }[]}
 */
export function keepLabels(entries: readonly {
    pinned: boolean;
    order: number;
    nameBox: {
        l: number;
        r: number;
        t: number;
        b: number;
    };
    countBox: {
        l: number;
        r: number;
        t: number;
        b: number;
    } | null;
}[]): {
    name: boolean;
    count: boolean;
}[];
export namespace SIZE_CAP {
    let character: number;
    let location: number;
}
