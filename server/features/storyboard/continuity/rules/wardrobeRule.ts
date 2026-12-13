/**
 * Wardrobe Consistency Rule
 * Checks if the same character changes outfits or has conflicting visual wardrobe descriptions within a scene.
 */
export function checkWardrobe(shotA: any, shotB: any, charactersMap: Record<string, any> = {}) {
    if (!shotA || !shotB) return null;
    if (shotA.scene_id !== shotB.scene_id) return null;

    const charA = shotA.character_id;
    const charB = shotB.character_id;
    if (!charA || !charB || charA !== charB) return null;

    const outfitA = shotA.outfit_id;
    const outfitB = shotB.outfit_id;

    // Explicit outfit change in same continuous scene
    if (outfitA && outfitB && outfitA !== outfitB) {
        const charName = charactersMap[charA]?.name || 'Character';
        return {
            type: 'wardrobe_mismatch',
            severity: 'high',
            message: `Wardrobe inconsistency: ${charName} switches outfits between Shot ${shotA.shot_number} and Shot ${shotB.shot_number} within the same scene.`,
            expected_value: outfitA,
            actual_value: outfitB,
            auto_fix_available: true,
            auto_fix_payload: {
                shotId: shotB.id,
                field: 'outfit_id',
                suggestedValue: outfitA
            }
        };
    }

    // Visual prompt keyword clash (e.g. trenchcoat in Shot A vs leather jacket in Shot B)
    const promptA = (shotA.visual_prompt || '').toLowerCase();
    const promptB = (shotB.visual_prompt || '').toLowerCase();

    const attireKeywords = ['trenchcoat', 'suit', 'jacket', 'hoodie', 'dress', 'armor', 'kimono', 'uniform', 'robe'];
    const detectedA = attireKeywords.filter(k => promptA.includes(k));
    const detectedB = attireKeywords.filter(k => promptB.includes(k));

    if (detectedA.length > 0 && detectedB.length > 0 && detectedA[0] !== detectedB[0]) {
        const charName = charactersMap[charA]?.name || 'Character';
        return {
            type: 'wardrobe_mismatch',
            severity: 'high',
            message: `Attire description shift for ${charName}: Shot ${shotA.shot_number} specifies "${detectedA[0]}" but Shot ${shotB.shot_number} mentions "${detectedB[0]}".`,
            expected_value: detectedA[0],
            actual_value: detectedB[0],
            auto_fix_available: true,
            auto_fix_payload: {
                shotId: shotB.id,
                field: 'visual_prompt',
                replaceWord: detectedB[0],
                suggestedWord: detectedA[0]
            }
        };
    }

    return null;
}
