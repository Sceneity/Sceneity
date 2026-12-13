import sceneRepository from '../repositories/sceneRepository.js';
import shotRepository from '../repositories/shotRepository.js';

export class SceneService {
    async createScene(storyboardId: any, data: any) {
        return sceneRepository.createScene({
            storyboardId,
            sceneNumber: data.sceneNumber,
            duration: data.duration,
            description: data.description,
            musicMood: data.musicMood,
            visualPrompt: data.visualPrompt,
            locationId: data.locationId,
            timeOfDay: data.timeOfDay,
            environment: data.environment
        });
    }

    async updateScene(sceneId: any, updates: any) {
        return sceneRepository.updateScene(sceneId, updates);
    }

    async deleteScene(sceneId: any) {
        return sceneRepository.deleteScene(sceneId);
    }

    async reorderScenes(storyboardId: any, sceneOrderIds: any) {
        return sceneRepository.reorderScenes(storyboardId, sceneOrderIds);
    }

    async duplicateScene(sceneId: any) {
        const scene = await sceneRepository.getSceneById(sceneId);
        if (!scene) throw new Error('Scene not found');

        const scenes = await sceneRepository.getScenesByStoryboardId(scene.storyboard_id);
        const newScene = await sceneRepository.createScene({
            storyboardId: scene.storyboard_id,
            sceneNumber: scenes.length + 1,
            duration: scene.duration,
            description: `${scene.description || 'Scene'} (Copy)`,
            musicMood: scene.music_mood,
            visualPrompt: scene.visual_prompt,
            locationId: scene.location_id,
            timeOfDay: scene.time_of_day,
            environment: scene.environment
        });

        // Duplicate its shots
        const originalShots = await shotRepository.getShotsBySceneId(sceneId);
        for (const shot of originalShots) {
            await shotRepository.createShot({
                ...shot,
                id: undefined,
                sceneId: newScene.id
            });
        }

        return sceneRepository.getSceneById(newScene.id);
    }
}

export default new SceneService();
