/**
 * Damage & Distress State Continuity Rule
 * Verifies character injury and costume damage progression across contiguous shots.
 * Prevents damage state regression (e.g. heavy battle damage healing abruptly to pristine).
 */

const DAMAGE_HIERARCHY = {
    pristine: 0,
    light_wear: 1,
    torn: 2,
    heavy_damage: 3,
    bloody: 4
};

export function checkDamageState(shotA: any, shotB: any, charactersMap: Record<string, any> = {}) {
    if (!shotA || !shotB) return null;
    if (shotA.scene_id !== shotB.scene_id) return null;

    const charA = shotA.character_id;
    const charB = shotB.character_id;
    if (!charA || !charB || charA !== charB) return null;

    const damageA = (shotA.damage_state || shotA.metadata?.damage_state || 'pristine').toLowerCase();
    const damageB = (shotB.damage_state || shotB.metadata?.damage_state || 'pristine').toLowerCase();

    const hierarchy = DAMAGE_HIERARCHY as Record<string, number>;
    const rankA = hierarchy[damageA] ?? 0;
    const rankB = hierarchy[damageB] ?? 0;

    // If damage regressed without a healing or time-lapse transition
    if (rankA > 1 && rankB < rankA) {
        const charName = charactersMap[charA]?.name || 'Character';
        return {
            type: 'damage_state_regression',
            severity: rankA >= 3 ? 'critical' : 'high',
            message: `Damage state regression for ${charName}: Shot ${shotA.shot_number || 1} has "${damageA}" damage, but adjacent Shot ${shotB.shot_number || 2} reverts to "${damageB}" without a story transition.`,
            expected_value: damageA,
            actual_value: damageB,
            auto_fix_available: true,
            auto_fix_payload: {
                shotId: shotB.id,
                field: 'damage_state',
                suggestedValue: damageA
            }
        };
    }

    return null;
}
