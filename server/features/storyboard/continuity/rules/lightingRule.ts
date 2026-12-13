/**
 * Lighting Rule
 * Verifies illumination setup and time-of-day harmony across consecutive shots in the same scene.
 */
export function checkLighting(shotA: any, shotB: any) {
    if (!shotA || !shotB) return null;
    if (shotA.scene_id !== shotB.scene_id) return null;

    const lightA = shotA.lighting || 'natural';
    const lightB = shotB.lighting || 'natural';

    const dayLights = ['natural', 'golden_hour', 'studio_soft'];
    const nightLights = ['low_key', 'neon_noir', 'rim_light'];

    const isADay = dayLights.includes(lightA);
    const isBDay = dayLights.includes(lightB);
    const isANight = nightLights.includes(lightA);
    const isBNight = nightLights.includes(lightB);

    if ((isADay && isBNight) || (isANight && isBDay)) {
        return {
            type: 'lighting_shift',
            severity: 'critical',
            message: `Lighting discordance: Shot ${shotA.shot_number} is set to "${lightA}" while Shot ${shotB.shot_number} abruptly jumps to "${lightB}".`,
            expected_value: lightA,
            actual_value: lightB,
            auto_fix_available: true,
            auto_fix_payload: {
                shotId: shotB.id,
                field: 'lighting',
                suggestedValue: lightA
            }
        };
    }

    // Direct lighting mismatch if distinctly configured
    if (lightA !== lightB && lightA !== 'natural' && lightB !== 'natural') {
        return {
            type: 'lighting_shift',
            severity: 'medium',
            message: `Minor lighting variation: Shot ${shotA.shot_number} uses "${lightA}" whereas Shot ${shotB.shot_number} uses "${lightB}".`,
            expected_value: lightA,
            actual_value: lightB,
            auto_fix_available: true,
            auto_fix_payload: {
                shotId: shotB.id,
                field: 'lighting',
                suggestedValue: lightA
            }
        };
    }

    return null;
}
