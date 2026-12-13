// ═══════════════════════════════════════════════════════════════════════════════
// Connection Validation & Bezier Wire Curve Math
// ═══════════════════════════════════════════════════════════════════════════════

const COMPATIBILITY_RULES: Record<string, (src: string) => boolean> = {
    any: () => true,
    text: (src) => ['text', 'prompt', 'any', 'number', 'boolean'].includes(src),
    prompt: (src) => ['text', 'prompt', 'any'].includes(src),
    number: (src) => ['number', 'any'].includes(src),
    boolean: (src) => ['boolean', 'any'].includes(src),
    json: () => true,
    image: (src) => ['image', 'asset', 'any'].includes(src),
    'image[]': (src) => ['image', 'image[]', 'asset', 'any'].includes(src),
    video: (src) => ['video', 'asset', 'any'].includes(src),
    'video[]': (src) => ['video', 'video[]', 'asset', 'any'].includes(src),
    audio: (src) => ['audio', 'voice', 'asset', 'any'].includes(src),
    'audio[]': (src) => ['audio', 'audio[]', 'voice', 'asset', 'any'].includes(src),
    voice: (src) => ['voice', 'audio', 'any'].includes(src),
    character: (src) => ['character', 'json', 'any'].includes(src),
    location: (src) => ['location', 'json', 'any'].includes(src),
    product: (src) => ['product', 'json', 'any'].includes(src),
    story: (src) => ['story', 'text', 'json', 'any'].includes(src),
    script: (src) => ['script', 'story', 'text', 'json', 'any'].includes(src),
    scene: (src) => ['scene', 'story', 'script', 'json', 'any'].includes(src),
    shot: (src) => ['shot', 'scene', 'json', 'any'].includes(src),
    shotlist: (src) => ['shotlist', 'shot', 'scene', 'json', 'any'].includes(src),
    storyboard: (src) => ['storyboard', 'shotlist', 'shot', 'image', 'json', 'any'].includes(src),
    control: (src) => ['control', 'json', 'text', 'any'].includes(src),
    grading: (src) => ['grading', 'control', 'json', 'any'].includes(src),
    agent: (src) => ['agent', 'text', 'json', 'any'].includes(src),
    asset: (src) => ['asset', 'image', 'video', 'audio', 'any'].includes(src),
    timeline: (src) => ['timeline', 'video', 'audio', 'json', 'any'].includes(src)
};

export function arePortsCompatible(sourceType: string = 'any', targetType: string = 'any'): boolean {
    if (sourceType === 'any' || targetType === 'any') return true;
    if (sourceType === targetType) return true;
    const rule = COMPATIBILITY_RULES[targetType];
    return rule ? rule(sourceType) : false;
}

/**
 * Computes an aesthetic horizontal S-curve cubic Bezier path for canvas wires.
 * Supports forward, backward, self, and steep vertical connections without ugly self-intersecting loops.
 */
export function computeBezierPath(x1: number, y1: number, x2: number, y2: number): string {
    const dx = x2 - x1;
    const dy = y2 - y1;

    // Standard forward flow: target is to the right of source
    if (dx >= 0) {
        // Control point horizontal offset scales smoothly with distance
        const horizontalOffset = Math.max(Math.min(dx * 0.55, 240), 40);
        const cx1 = x1 + horizontalOffset;
        const cy1 = y1;
        const cx2 = x2 - horizontalOffset;
        const cy2 = y2;
        return `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
    }

    // Backward flow: target is to the left of source (loops, feedback, or re-ordered nodes)
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    // Clearance offset to curve out from the source node without clipping backwards through it
    const clearance = Math.min(Math.max(absDx * 0.35, 50), 160);

    // Vertical clearance so the curve loops gracefully around cards
    const verticalOffset = absDy < 80 ? (dy >= 0 ? 70 : -70) : dy * 0.25;

    const cx1 = x1 + clearance;
    const cy1 = y1 + verticalOffset;
    const cx2 = x2 - clearance;
    const cy2 = y2 - verticalOffset;

    return `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`;
}

/**
 * Computes the center midpoint (x, y) along the cubic Bezier path.
 * Used for placing interactive connection labels, badges, or delete buttons.
 */
export function computeBezierMidpoint(x1: number, y1: number, x2: number, y2: number): { x: number; y: number } {
    const dx = x2 - x1;
    const dy = y2 - y1;

    let cx1: number, cy1: number, cx2: number, cy2: number;

    if (dx >= 0) {
        const horizontalOffset = Math.max(Math.min(dx * 0.55, 240), 40);
        cx1 = x1 + horizontalOffset;
        cy1 = y1;
        cx2 = x2 - horizontalOffset;
        cy2 = y2;
    } else {
        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);
        const clearance = Math.min(Math.max(absDx * 0.35, 50), 160);
        const verticalOffset = absDy < 80 ? (dy >= 0 ? 70 : -70) : dy * 0.25;

        cx1 = x1 + clearance;
        cy1 = y1 + verticalOffset;
        cx2 = x2 - clearance;
        cy2 = y2 - verticalOffset;
    }

    // Cubic Bezier formula at t = 0.5:
    // B(0.5) = 0.125 * P0 + 0.375 * P1 + 0.375 * P2 + 0.125 * P3
    const midX = 0.125 * x1 + 0.375 * cx1 + 0.375 * cx2 + 0.125 * x2;
    const midY = 0.125 * y1 + 0.375 * cy1 + 0.375 * cy2 + 0.125 * y2;

    return { x: midX, y: midY };
}
