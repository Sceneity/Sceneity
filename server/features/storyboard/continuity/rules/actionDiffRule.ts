/**
 * Action Continuity & Pose Diff Rule
 * Compares the ending kinetic pose/state of Shot N with the starting pose of Shot N+1.
 */

const MUTUALLY_EXCLUSIVE_POSES = [
    { start: 'seated', end: 'sprinting', label: 'seated to sprinting at full speed' },
    { start: 'prone', end: 'standing tall', label: 'lying down to standing upright' },
    { start: 'falling', end: 'steady stance', label: 'mid-air fall to steady ground stance' },
    { start: 'weapon holstered', end: 'firing weapon', label: 'holstered weapon to firing without draw action' }
];

export function checkActionContinuity(shotA: any, shotB: any) {
    if (!shotA || !shotB) return null;
    if (shotA.scene_id !== shotB.scene_id) return null;

    const charA = shotA.character_id;
    const charB = shotB.character_id;
    if (!charA || !charB || charA !== charB) return null;

    const actionA = (shotA.action || shotA.visual_prompt || '').toLowerCase();
    const actionB = (shotB.action || shotB.visual_prompt || '').toLowerCase();

    for (const rule of MUTUALLY_EXCLUSIVE_POSES) {
        if (actionA.includes(rule.start) && actionB.includes(rule.end)) {
            return {
                type: 'action_mismatch',
                severity: 'high',
                message: `Action continuity mismatch: Character transitions abruptly from ${rule.label} between Shot ${shotA.shot_number || 1} and Shot ${shotB.shot_number || 2}.`,
                expected_value: `Transition from ${rule.start}`,
                actual_value: rule.end,
                auto_fix_available: true,
                auto_fix_payload: {
                    shotId: shotB.id,
                    field: 'action',
                    suggestedValue: `Recovering from ${rule.start}, then ${actionB}`
                }
            };
        }
    }

    return null;
}
