import shotRepository from '../repositories/shotRepository.js';

export class ContinuityFixer {
    async applyFix(issue: any) {
        if (!issue || !issue.auto_fix_payload) return false;
        const payload = issue.auto_fix_payload;
        const shotId = payload.shotId || issue.shot_id;
        if (!shotId) return false;

        const currentShot = await shotRepository.getShotById(shotId);
        if (!currentShot) return false;

        if (payload.field === 'visual_prompt' && payload.replaceWord && payload.suggestedWord) {
            const regex = new RegExp(`\\b${payload.replaceWord}\\b`, 'gi');
            const newPrompt = (currentShot.visual_prompt || '').replace(regex, payload.suggestedWord);
            await shotRepository.updateShot(shotId, { visualPrompt: newPrompt });
            return true;
        }

        if (payload.field && payload.suggestedValue !== undefined) {
            const updates: Record<string, any> = {};
            if (payload.field === 'camera_angle') updates.cameraAngle = payload.suggestedValue;
            else if (payload.field === 'movement') updates.movement = payload.suggestedValue;
            else if (payload.field === 'lighting') updates.lighting = payload.suggestedValue;
            else if (payload.field === 'outfit_id') updates.outfitId = payload.suggestedValue;
            else if (payload.field === 'character_id') updates.characterId = payload.suggestedValue;
            else if (payload.field === 'location_id') updates.locationId = payload.suggestedValue;
            else updates[payload.field] = payload.suggestedValue;

            await shotRepository.updateShot(shotId, updates);
            return true;
        }

        return false;
    }
}

export default new ContinuityFixer();
