/**
 * Screen Direction / 180-Degree Rule
 * Checks for abrupt camera vector or screen direction reversals between consecutive shots.
 */
export function checkScreenDirection(shotA: any, shotB: any) {
    if (!shotA || !shotB) return null;
    if (shotA.scene_id !== shotB.scene_id) return null;

    const angleA = shotA.camera_angle || 'eye_level';
    const angleB = shotB.camera_angle || 'eye_level';
    const movA = shotA.movement || 'static';
    const movB = shotB.movement || 'static';

    // 1. Movement opposition (e.g., pan_left followed immediately by pan_right without buffer)
    if (
        (movA === 'pan_left' && movB === 'pan_right') ||
        (movA === 'pan_right' && movB === 'pan_left')
    ) {
        return {
            type: '180_degree',
            severity: 'critical',
            message: `180° screen direction jump: Shot ${shotA.shot_number || 1} pans ${movA.replace('_', ' ')} while Shot ${shotB.shot_number || 2} suddenly pans ${movB.replace('_', ' ')}.`,
            expected_value: movA,
            actual_value: movB,
            auto_fix_available: true,
            auto_fix_payload: {
                shotId: shotB.id,
                field: 'movement',
                suggestedValue: movA === 'pan_left' ? 'pan_left' : 'static'
            }
        };
    }

    // 2. Severe camera angle flip (low heroic directly to high looking down on same subject)
    if (
        (angleA === 'low_angle' && angleB === 'high_angle') ||
        (angleA === 'high_angle' && angleB === 'low_angle')
    ) {
        return {
            type: '180_degree',
            severity: 'medium',
            message: `Extreme perspective shift between Shot ${shotA.shot_number} (${angleA}) and Shot ${shotB.shot_number} (${angleB}).`,
            expected_value: 'eye_level',
            actual_value: angleB,
            auto_fix_available: true,
            auto_fix_payload: {
                shotId: shotB.id,
                field: 'camera_angle',
                suggestedValue: 'eye_level'
            }
        };
    }

    return null;
}
