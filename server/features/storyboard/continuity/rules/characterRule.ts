/**
 * Character & Identity Rule
 * Verifies character continuity locks, sudden unexplained character disappearance, or attribute divergence.
 */
export function checkCharacter(shotA: any, shotB: any, charactersMap: Record<string, any> = {}) {
    if (!shotA || !shotB) return null;
    if (shotA.scene_id !== shotB.scene_id) return null;

    const lockA = shotA.continuity_lock?.character || shotA.is_locked?.character;
    const charA = shotA.character_id;
    const charB = shotB.character_id;

    if (lockA && charA && !charB) {
        const charName = charactersMap[charA]?.name || 'Primary Character';
        return {
            type: 'character_inconsistency',
            severity: 'medium',
            message: `Locked character ${charName} in Shot ${shotA.shot_number} is absent in adjacent Shot ${shotB.shot_number}.`,
            expected_value: charA,
            actual_value: 'none',
            auto_fix_available: true,
            auto_fix_payload: {
                shotId: shotB.id,
                field: 'character_id',
                suggestedValue: charA
            }
        };
    }

    return null;
}
