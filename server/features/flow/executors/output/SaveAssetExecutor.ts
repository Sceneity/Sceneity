import BaseExecutor from '../base/BaseExecutor.js';
import pool from '../../../../config/db.js';
import crypto from 'crypto';

export class SaveAssetExecutor extends BaseExecutor {
    constructor() {
        super('output.save_asset', 'Save Asset', 'output', 0);
    }

    async execute({ config = {}, inputs = {}, user = {} }: Record<string, any>) {
        const mediaUrl = inputs.image || inputs.video || inputs.audio || inputs.model3d || inputs.file || config.url || null;
        if (!mediaUrl) throw new Error('output.save_asset requires an input media');

        const userId = user.id || null;
        const assetId = inputs.assetId || `ast_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
        const assetType = inputs.video ? 'video' : inputs.audio ? 'audio' : inputs.model3d ? '3d' : 'image';
        const title = config.title || `Flow Asset ${new Date().toLocaleDateString()}`;

        if (userId) {
            try {
                await pool.query(
                    `INSERT INTO assets (id, user_id, type, source, url, metadata, created_at, updated_at)
                     VALUES ($1, $2, $3, 'flow', $4, $5, NOW(), NOW())
                     ON CONFLICT (id) DO UPDATE SET updated_at = NOW()`,
                    [
                        assetId,
                        userId,
                        assetType,
                        mediaUrl,
                        JSON.stringify({ title, tags: config.tags || [], savedFromFlow: true })
                    ]
                );
            } catch (err: any) {
                console.warn('[SaveAssetExecutor] Could not persist asset:', err.message);
            }
        }

        return {
            assetId,
            url: mediaUrl,
            saved: true,
            title
        };
    }
}

export default new SaveAssetExecutor();
