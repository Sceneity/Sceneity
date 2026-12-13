/**
 * Prop & Weapon Continuity Rule
 * Verifies that hero items and weapons in characters' hands do not disappear or appear unexpectedly.
 */

export function checkPropContinuity(shotA: any, shotB: any, propsMap: Record<string, any> = {}) {
    if (!shotA || !shotB) return null;
    if (shotA.scene_id !== shotB.scene_id) return null;

    const charA = shotA.character_id;
    const charB = shotB.character_id;
    if (!charA || !charB || charA !== charB) return null;

    const propsA = Array.isArray(shotA.prop_ids) ? shotA.prop_ids : [];
    const propsB = Array.isArray(shotB.prop_ids) ? shotB.prop_ids : [];

    const promptA = (shotA.action || shotA.visual_prompt || '').toLowerCase();
    const promptB = (shotB.action || shotB.visual_prompt || '').toLowerCase();

    // Check if hero prop in Shot A vanishes in Shot B without drop/holster action
    if (propsA.length > 0 && propsB.length === 0) {
        const dropKeywords = ['drop', 'holster', 'sheath', 'threw', 'throw', 'lost', 'set down', 'disarm'];
        const hasDropped = dropKeywords.some(kw => promptA.includes(kw) || promptB.includes(kw));

        if (!hasDropped) {
            const propName = propsMap[propsA[0]]?.name || 'Held Weapon / Hero Prop';
            return {
                type: 'prop_disappearance',
                severity: 'high',
                message: `${propName} held by character in Shot ${shotA.shot_number || 1} is missing in Shot ${shotB.shot_number || 2} without holstering or dropping action.`,
                expected_value: propsA,
                actual_value: [],
                auto_fix_available: true,
                auto_fix_payload: {
                    shotId: shotB.id,
                    field: 'prop_ids',
                    suggestedValue: propsA
                }
            };
        }
    }

    return null;
}
