import storyboardRepository from '../repositories/storyboardRepository.js';

export class StoryboardService {
    async createStoryboard(data: any, user: any) {
        return storyboardRepository.createStoryboard({
            ...data,
            userId: user?.id
        });
    }

    async getStoryboard(id: any) {
        const sb = await storyboardRepository.getStoryboardById(id);
        if (!sb) {
            const err: any = new Error('Storyboard not found');
            err.status = 404;
            throw err;
        }
        return sb;
    }

    async listStoryboards(user: any, query: Record<string, any> = {}) {
        return storyboardRepository.listStoryboardsByUser(user.id, query);
    }

    async updateStoryboard(id: any, updates: any) {
        await storyboardRepository.updateStoryboard(id, updates);
        return storyboardRepository.getStoryboardById(id);
    }

    async deleteStoryboard(id: any) {
        return storyboardRepository.deleteStoryboard(id);
    }

    async duplicateStoryboard(id: any, user: any) {
        return (storyboardRepository as any).duplicateStoryboard(id, user?.id);
    }

    async createVersion(id: any, name: any) {
        return (storyboardRepository as any).createVersionSnapshot(id, name);
    }

    async listVersions(id: any) {
        return storyboardRepository.listVersions(id);
    }

    async getVersion(versionId: any) {
        return storyboardRepository.getVersion(versionId);
    }
}

export default new StoryboardService();
