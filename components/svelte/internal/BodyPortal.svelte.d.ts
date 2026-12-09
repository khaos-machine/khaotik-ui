export default BodyPortal;
type BodyPortal = {
    $on?(type: string, callback: (e: any) => void): () => void;
    $set?(props: Partial<$$ComponentProps>): void;
};
declare const BodyPortal: import("svelte").Component<{
    children?: import("svelte").Snippet;
}, {}, "">;
type $$ComponentProps = {
    children?: import("svelte").Snippet;
};
