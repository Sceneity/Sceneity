import crypto from 'crypto';
import pool from '../../config/db.js';
import { calculateTaskCredits } from '../../config/credits.js';
import { deductCredits } from '../../middlewares/pricingMiddleware.js';
import { callImage, callInpaint, callUpscale, selectBestProvider } from '../../providers/router.js';
import { ACTION_TASK_MAPPING } from './actions.js';

class ImageEditorService {
    /**
     * Execute a non-destructive image editor action
     */
    async executeAction(options: Record<string, any> = {}) {
        const {
            user = {},
            assetId,
            projectId = null,
            action = 'inpaint',
            prompt = '',
            maskUrl = null,
            sourceImageUrl = null,
            quality = 'high',
            parameters = {}
        } = options;

        const userId = user.id;
        const userTier = (user.plan || user.tier || 'free').toLowerCase();
        const isAdmin = user.role === 'admin' || userTier === 'admin';

        // 1. Resolve Target Asset & Existing Version
        let currentAsset = null;
        let baseImageUrl = sourceImageUrl;
        let parentVersionId = null;
        let nextVersionNum = 1;

        if (assetId) {
            const assetRes = await pool.query('SELECT * FROM assets WHERE id = $1', [assetId]);
            if (assetRes.rows.length > 0) {
                currentAsset = assetRes.rows[0];
                baseImageUrl = baseImageUrl || currentAsset.url;

                // Get latest version number
                const verRes = await pool.query(
                    'SELECT id, version_num, url FROM asset_versions WHERE asset_id = $1 ORDER BY version_num DESC LIMIT 1',
                    [assetId]
                );
                if (verRes.rows.length > 0) {
                    parentVersionId = verRes.rows[0].id;
                    nextVersionNum = verRes.rows[0].version_num + 1;
                    baseImageUrl = baseImageUrl || verRes.rows[0].url;
                }
            }
        }

        if (!baseImageUrl && action !== 'generate') {
            throw new Error('Target image or assetId is required for editing actions');
        }

        // 2. Compute Credits for Edit Action
        const task = (ACTION_TASK_MAPPING as Record<string, string>)[action] || 'image-edit';
        const creditsNeeded = calculateTaskCredits(task, { action, quality, ...parameters });

        // 3. Execute Editor Action via Dynamic Router
        let outputUrl = '';
        const startTime = Date.now();

        if (action === 'upscale') {
            const scale = parameters.scale || 2;
            outputUrl = await callUpscale(baseImageUrl, scale, parameters);
        } else if (action === 'inpaint' || action === 'remove_object' || action === 'replace_object') {
            outputUrl = await callInpaint(baseImageUrl, maskUrl, prompt, parameters);
        } else if (action === 'remove_background') {
            // Use stability / fal remove background
            outputUrl = await callInpaint(baseImageUrl, null, 'remove background', { ...parameters, action: 'remove_bg' });
        } else {
            // General edit or style transfer
            outputUrl = await callImage({
                user: { ...user, tier: userTier },
                task,
                prompt: prompt || `Apply ${action}`,
                imageUrl: baseImageUrl,
                maskUrl,
                quality,
                ...parameters
            });
        }

        if (!outputUrl) {
            throw new Error(`Action '${action}' failed to produce an image output`);
        }

        // 4. Create or Update Asset Record
        let finalAssetId = assetId;
        if (!finalAssetId) {
            finalAssetId = `ast_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
            if (userId) {
                await pool.query(
                    `INSERT INTO assets (id, user_id, project_id, type, source, url, metadata, created_at, updated_at)
                     VALUES ($1, $2, $3, 'image', 'editor', $4, $5, NOW(), NOW())`,
                    [finalAssetId, userId, projectId, outputUrl, JSON.stringify({ action, prompt, parameters })]
                );
            }
        } else if (userId) {
            // Update main asset URL to reflect latest output
            await pool.query(
                `UPDATE assets SET url = $1, updated_at = NOW() WHERE id = $2`,
                [outputUrl, finalAssetId]
            );
        }

        // 5. Append New Non-Destructive Version
        const newVersionId = `ver_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
        if (userId) {
            await pool.query(
                `INSERT INTO asset_versions (id, asset_id, version_num, parent_version_id, type, prompt, mask_url, operation, parameters, url, created_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())`,
                [
                    newVersionId,
                    finalAssetId,
                    nextVersionNum,
                    parentVersionId,
                    action,
                    prompt,
                    maskUrl,
                    action,
                    JSON.stringify(parameters),
                    outputUrl
                ]
            );

            // Record edit operation
            await pool.query(
                `INSERT INTO image_edits (id, project_id, asset_id, action, parameters, input_version_id, output_version_id, created_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())`,
                [
                    `edit_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`,
                    projectId,
                    finalAssetId,
                    action,
                    JSON.stringify(parameters),
                    parentVersionId,
                    newVersionId
                ]
            );

            // Deduct Credits atomically for Non-Admin
            if (!isAdmin && creditsNeeded > 0) {
                await deductCredits(userId, creditsNeeded, `image_edit_${action}`, {
                    service: 'image_edit',
                    metadata: { assetId: finalAssetId, versionId: newVersionId, action }
                });
            }
        }

        // 6. Fetch Full Version Stack for Undo/Redo
        const historyRes = await pool.query(
            'SELECT * FROM asset_versions WHERE asset_id = $1 ORDER BY version_num ASC',
            [finalAssetId]
        );

        return {
            success: true,
            assetId: finalAssetId,
            currentVersion: {
                id: newVersionId,
                versionNum: nextVersionNum,
                action,
                prompt,
                url: outputUrl
            },
            versions: historyRes.rows,
            creditsCharged: isAdmin ? 0 : creditsNeeded,
            latencyMs: Date.now() - startTime
        };
    }

    /**
     * Get version stack / history for an asset
     */
    async getAssetHistory(assetId: any, userId: any) {
        const versionsRes = await pool.query(
            'SELECT * FROM asset_versions WHERE asset_id = $1 ORDER BY version_num ASC',
            [assetId]
        );
        const editsRes = await pool.query(
            'SELECT * FROM image_edits WHERE asset_id = $1 ORDER BY created_at ASC',
            [assetId]
        );

        return {
            success: true,
            assetId,
            versions: versionsRes.rows,
            edits: editsRes.rows
        };
    }
}

export const imageEditorService = new ImageEditorService();
export default imageEditorService;
