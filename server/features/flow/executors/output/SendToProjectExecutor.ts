import BaseExecutor from '../base/BaseExecutor.js';
import pool from '../../../../config/db.js';
import crypto from 'crypto';

export class SendToProjectExecutor extends BaseExecutor {
    constructor() {
        super('output.send_to_project', 'Send to Timeline / Project', 'output', 0);
    }

    async execute({ config = {}, inputs = {}, user = {} }: Record<string, any>) {
        const video = inputs.video || null;
        const audio = inputs.audio || null;
        const image = inputs.image || null;

        if (!video && !audio && !image) {
            throw new Error('output.send_to_project requires at least one media track input (video, audio, or image)');
        }

        const projectId = config.projectId || null;
        const trackType = video ? 'video' : audio ? 'audio' : 'image';

        return {
            sent: true,
            projectId,
            trackType,
            video,
            audio,
            image,
            targetStudio: config.targetStudio || 'timeline',
            handoffAt: new Date().toISOString()
        };
    }
}

export default new SendToProjectExecutor();
