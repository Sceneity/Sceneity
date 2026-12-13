import shotRepository from '../repositories/shotRepository.js';
import bibleRepository from '../repositories/bibleRepository.js';

export class ShotService {
    async createShot(sceneId: any, data: any) {
        return shotRepository.createShot({
            ...data,
            sceneId
        });
    }

    async getShot(shotId: any) {
        return shotRepository.getShotById(shotId);
    }

    async updateShot(shotId: any, updates: any) {
        return shotRepository.updateShot(shotId, updates);
    }

    async deleteShot(shotId: any) {
        return shotRepository.deleteShot(shotId);
    }

    async reorderShots(sceneId: any, shotOrderIds: any) {
        return shotRepository.reorderShots(sceneId, shotOrderIds);
    }

    async moveShot(shotId: any, targetSceneId: any, targetIndex: any) {
        return shotRepository.moveShotCrossScene(shotId, targetSceneId, targetIndex);
    }

    async duplicateShot(shotId: any) {
        const original = await shotRepository.getShotById(shotId);
        if (!original) throw new Error('Shot not found');

        const shots = await shotRepository.getShotsBySceneId(original.scene_id);
        const newShotNumber = shots.length + 1;

        return shotRepository.createShot({
            ...original,
            id: undefined,
            shotNumber: newShotNumber,
            orderIndex: shots.length,
            title: `${original.title || 'Shot'} (Copy)`
        });
    }

    async composePrompt(shotId: any) {
        const shot = await shotRepository.getShotById(shotId);
        if (!shot) throw new Error('Shot not found');

        const parts: any[] = [];
        if (shot.visual_prompt) parts.push(shot.visual_prompt);

        // Add character details if present
        if (shot.character_id) {
            const char = await bibleRepository.getCharacterById(shot.character_id);
            if (char) {
                const traits: any[] = [];
                if (char.name) traits.push(char.name);
                if (char.physical_attributes?.hair) traits.push(`${char.physical_attributes.hair} hair`);
                if (char.physical_attributes?.distinctive_features) traits.push(char.physical_attributes.distinctive_features);
                if (traits.length > 0) parts.push(`Character: ${traits.join(', ')}`);
            }
        }

        // Camera and technical composition
        const cameraParts: any[] = [];
        if (shot.camera_angle) cameraParts.push(shot.camera_angle.replace(/_/g, ' '));
        if (shot.shot_type) cameraParts.push(shot.shot_type.replace(/_/g, ' '));
        if (shot.focal_length) cameraParts.push(shot.focal_length);
        if (shot.movement && shot.movement !== 'static') cameraParts.push(`${shot.movement.replace(/_/g, ' ')} movement`);
        if (cameraParts.length > 0) parts.push(`Shot framing: ${cameraParts.join(', ')}`);

        if (shot.lighting) parts.push(`Lighting: ${shot.lighting.replace(/_/g, ' ')}`);
        if (shot.style_preset) parts.push(`Style: ${shot.style_preset}`);

        const composed = parts.join(' | ');
        return {
            shotId,
            composedPrompt: composed
        };
    }
}

export default new ShotService();
