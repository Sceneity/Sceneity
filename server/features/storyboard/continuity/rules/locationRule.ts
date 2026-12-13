/**
 * Location Rule
 * Verifies that shots in the same scene don't jump location or environment unexpectedly.
 */
export function checkLocation(shotA: any, shotB: any) {
    if (!shotA || !shotB) return null;
    if (shotA.scene_id !== shotB.scene_id) return null;

    const locA = shotA.location_id;
    const locB = shotB.location_id;

    if (locA && locB && locA !== locB) {
        return {
            type: 'location_shift',
            severity: 'high',
            message: `Spatial disconnect: Shot ${shotA.shot_number} is anchored to Location "${locA}" while Shot ${shotB.shot_number} points to "${locB}" in the same scene.`,
            expected_value: locA,
            actual_value: locB,
            auto_fix_available: true,
            auto_fix_payload: {
                shotId: shotB.id,
                field: 'location_id',
                suggestedValue: locA
            }
        };
    }

    return null;
}
