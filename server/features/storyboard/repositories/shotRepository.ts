import pool from '../../../config/db.js';

export function formatCanonicalShot(shot: any) {
    if (!shot) return null;
    let locks = shot.continuity_lock;
    if (typeof locks === 'string') {
        try { locks = JSON.parse(locks); } catch { locks = {}; }
    }
    locks = locks || {};
    return {
        visual: {
            prompt: shot.visual_prompt || '',
            negativePrompt: shot.negative_prompt || '',
            style: shot.style_preset || '',
            mood: shot.mood || '',
            framing: shot.framing || 'medium',
            action: shot.action || ''
        },
        camera: {
            angle: shot.camera_angle || 'eye_level',
            movement: shot.movement || 'static',
            focalLength: shot.focal_length || '35mm',
            shotType: shot.shot_type || 'medium'
        },
        lighting: {
            setup: shot.lighting || 'natural'
        },
        audio: {
            dialogue: shot.dialogue || '',
            voiceover: shot.voiceover_text || '',
            sfx: shot.sfx_text || '',
            music: shot.music || null
        },
        continuity: {
            locks: {
                character: Boolean(locks.character),
                location: Boolean(locks.location),
                style: Boolean(locks.style),
                lighting: Boolean(locks.lighting),
                camera: Boolean(locks.camera)
            }
        }
    };
}

export class ShotRepository {
    async createShot(params: any) {
        if (params.canonical) {
            const c = params.canonical;
            if (c.visual) {
                if (c.visual.prompt !== undefined) params.visualPrompt = c.visual.prompt;
                if (c.visual.negativePrompt !== undefined) params.negativePrompt = c.visual.negativePrompt;
                if (c.visual.style !== undefined) params.stylePreset = c.visual.style;
                if (c.visual.mood !== undefined) params.mood = c.visual.mood;
                if (c.visual.framing !== undefined) params.framing = c.visual.framing;
                if (c.visual.action !== undefined) params.action = c.visual.action;
            }
            if (c.camera) {
                if (c.camera.angle !== undefined) params.cameraAngle = c.camera.angle;
                if (c.camera.movement !== undefined) params.movement = c.camera.movement;
                if (c.camera.focalLength !== undefined) params.focalLength = c.camera.focalLength;
                if (c.camera.shotType !== undefined) params.shotType = c.camera.shotType;
            }
            if (c.lighting) {
                if (c.lighting.setup !== undefined) params.lighting = c.lighting.setup;
            }
            if (c.audio) {
                if (c.audio.dialogue !== undefined) params.dialogue = c.audio.dialogue;
                if (c.audio.voiceover !== undefined) params.voiceoverText = c.audio.voiceover;
                if (c.audio.sfx !== undefined) params.sfxText = c.audio.sfx;
                if (c.audio.music !== undefined) params.music = c.audio.music;
            }
            if (c.continuity?.locks) {
                params.continuityLock = c.continuity.locks;
            }
        }

        const id = params.id || `shot_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        const query = `
            INSERT INTO shots (
                id, scene_id, shot_number, order_index, title, camera_angle, movement, duration,
                visual_prompt, negative_prompt, shot_type, focal_length, lighting, dialogue,
                voiceover_text, sfx_text, music, transition, character_id, character_ids,
                outfit_id, location_id, location_variant_id, prop_ids, props, style_preset,
                framing, composition, mood, action, continuity_lock, is_locked, subtitles,
                prompt_components, metadata, status, purpose, production_status, created_at, updated_at
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8,
                $9, $10, $11, $12, $13, $14,
                $15, $16, $17, $18, $19, $20,
                $21, $22, $23, $24, $25, $26,
                $27, $28, $29, $30, $31, $32, $33,
                $34, $35, $36, $37, $38, NOW(), NOW()
            ) RETURNING *;
        `;

        const sceneId = params.sceneId || params.scene_id;
        const shotNumber = params.shotNumber || params.shot_number || 1;
        const orderIndex = params.orderIndex ?? params.order_index ?? (shotNumber - 1);
        const continuityLock = params.continuityLock || params.continuity_lock || params.isLocked || params.is_locked || { character: false, location: false, style: false };

        const res = await pool.query(query, [
            id,
            sceneId,
            shotNumber,
            orderIndex,
            params.title || `Shot ${shotNumber}`,
            params.cameraAngle || params.camera_angle || 'eye_level',
            params.movement || 'static',
            params.duration || 3.0,
            params.visualPrompt || params.visual_prompt || '',
            params.negativePrompt || params.negative_prompt || '',
            params.shotType || params.shot_type || 'medium',
            params.focalLength || params.focal_length || '35mm',
            params.lighting || 'natural',
            params.dialogue || '',
            params.voiceoverText || params.voiceover_text || '',
            params.sfxText || params.sfx_text || '',
            params.music || null,
            params.transition || 'cut',
            params.characterId || params.character_id || null,
            JSON.stringify(params.characterIds || params.character_ids || (params.characterId || params.character_id ? [params.characterId || params.character_id] : [])),
            params.outfitId || params.outfit_id || null,
            params.locationId || params.location_id || null,
            params.locationVariantId || params.location_variant_id || null,
            JSON.stringify(params.propIds || params.prop_ids || []),
            JSON.stringify(params.props || []),
            params.stylePreset || params.style_preset || 'cinematic',
            params.framing || 'medium',
            params.composition || 'rule_of_thirds',
            params.mood || 'tense',
            params.action || '',
            JSON.stringify(continuityLock),
            JSON.stringify(continuityLock),
            JSON.stringify(params.subtitles || []),
            JSON.stringify(params.promptComponents || {}),
            JSON.stringify(params.metadata || {}),
            params.status || 'pending',
            params.purpose || '',
            params.productionStatus || params.production_status || 'DRAFT'
        ]);

        const shot = res.rows[0];

        // Sync junction tables if provided
        if (params.characterIds && Array.isArray(params.characterIds)) {
            for (const charId of params.characterIds) {
                await this.linkCharacter(id, charId).catch(() => {});
            }
        } else if (params.characterId) {
            await this.linkCharacter(id, params.characterId).catch(() => {});
        }

        if (params.propIds && Array.isArray(params.propIds)) {
            for (const propId of params.propIds) {
                await this.linkProp(id, propId).catch(() => {});
            }
        }

        shot.canonical = formatCanonicalShot(shot);
        return shot;
    }

    async getShotById(shotId: any) {
        const query = `
            SELECT s.*,
                COALESCE(
                    json_agg(DISTINCT jsonb_build_object(
                        'id', sc.id,
                        'character_id', sc.character_id,
                        'role', sc.role,
                        'screen_position', sc.screen_position,
                        'continuity_locked', sc.continuity_locked,
                        'name', c.name,
                        'face_references', c.face_references
                    )) FILTER (WHERE sc.id IS NOT NULL), '[]'
                ) as linked_characters,
                COALESCE(
                    json_agg(DISTINCT jsonb_build_object(
                        'id', sp.id,
                        'prop_id', sp.prop_id,
                        'importance', sp.importance,
                        'name', p.name
                    )) FILTER (WHERE sp.id IS NOT NULL), '[]'
                ) as linked_props,
                COALESCE(
                    json_agg(DISTINCT jsonb_build_object(
                        'id', sa.id,
                        'asset_id', sa.asset_id,
                        'role', sa.role,
                        'version', sa.version,
                        'is_primary', sa.is_primary,
                        'url', COALESCE(ma.url, ma.cdn_url, ma.original_url),
                        'thumbnail_url', ma.thumbnail_url
                    )) FILTER (WHERE sa.id IS NOT NULL), '[]'
                ) as linked_assets
            FROM shots s
            LEFT JOIN shot_characters sc ON sc.shot_id = s.id
            LEFT JOIN storyboard_characters c ON c.id = sc.character_id
            LEFT JOIN shot_props sp ON sp.shot_id = s.id
            LEFT JOIN storyboard_props p ON p.id = sp.prop_id
            LEFT JOIN shot_assets sa ON sa.shot_id = s.id
            LEFT JOIN media_assets ma ON ma.id = sa.asset_id
            WHERE s.id = $1
            GROUP BY s.id;
        `;
        const res = await pool.query(query, [shotId]);
        const row = res.rows[0];
        if (!row) return null;
        row.canonical = formatCanonicalShot(row);
        return row;
    }

    async getShotsBySceneId(sceneId: any) {
        const query = `
            SELECT s.*,
                COALESCE(
                    json_agg(DISTINCT jsonb_build_object(
                        'id', sa.id,
                        'asset_id', sa.asset_id,
                        'role', sa.role,
                        'version', sa.version,
                        'is_primary', sa.is_primary,
                        'url', COALESCE(ma.url, ma.cdn_url, ma.original_url),
                        'thumbnail_url', ma.thumbnail_url
                    )) FILTER (WHERE sa.id IS NOT NULL), '[]'
                ) as linked_assets
            FROM shots s
            LEFT JOIN shot_assets sa ON sa.shot_id = s.id
            LEFT JOIN media_assets ma ON ma.id = sa.asset_id
            WHERE s.scene_id = $1
            GROUP BY s.id
            ORDER BY COALESCE(s.order_index, s.shot_number - 1, 0) ASC;
        `;
        const res = await pool.query(query, [sceneId]);
        return res.rows.map(row => {
            const primaryAsset = row.linked_assets?.find((a: any) => a.is_primary) || row.linked_assets?.[0];
            return {
                ...row,
                canonical: formatCanonicalShot(row),
                image_url: row.image_url || row.metadata?.imageUrl || (primaryAsset?.role === 'generated_image' ? primaryAsset.url : (primaryAsset?.url || null)),
                video_url: row.video_url || row.metadata?.videoUrl || (primaryAsset?.role === 'generated_video' ? primaryAsset.url : null)
            };
        });
    }

    async updateShot(shotId: any, updates: any) {
        if (updates.canonical) {
            const c = updates.canonical;
            if (c.visual) {
                if (c.visual.prompt !== undefined) updates.visualPrompt = c.visual.prompt;
                if (c.visual.negativePrompt !== undefined) updates.negativePrompt = c.visual.negativePrompt;
                if (c.visual.style !== undefined) updates.stylePreset = c.visual.style;
                if (c.visual.mood !== undefined) updates.mood = c.visual.mood;
                if (c.visual.framing !== undefined) updates.framing = c.visual.framing;
                if (c.visual.action !== undefined) updates.action = c.visual.action;
            }
            if (c.camera) {
                if (c.camera.angle !== undefined) updates.cameraAngle = c.camera.angle;
                if (c.camera.movement !== undefined) updates.movement = c.camera.movement;
                if (c.camera.focalLength !== undefined) updates.focalLength = c.camera.focalLength;
                if (c.camera.shotType !== undefined) updates.shotType = c.camera.shotType;
            }
            if (c.lighting) {
                if (c.lighting.setup !== undefined) updates.lighting = c.lighting.setup;
            }
            if (c.audio) {
                if (c.audio.dialogue !== undefined) updates.dialogue = c.audio.dialogue;
                if (c.audio.voiceover !== undefined) updates.voiceoverText = c.audio.voiceover;
                if (c.audio.sfx !== undefined) updates.sfxText = c.audio.sfx;
                if (c.audio.music !== undefined) updates.music = c.audio.music;
            }
            if (c.continuity?.locks) {
                updates.continuityLock = c.continuity.locks;
            }
        }

        const allowedFields = {
            title: 'title',
            shotNumber: 'shot_number',
            orderIndex: 'order_index',
            cameraAngle: 'camera_angle',
            movement: 'movement',
            duration: 'duration',
            visualPrompt: 'visual_prompt',
            negativePrompt: 'negative_prompt',
            shotType: 'shot_type',
            focalLength: 'focal_length',
            lighting: 'lighting',
            dialogue: 'dialogue',
            voiceoverText: 'voiceover_text',
            sfxText: 'sfx_text',
            music: 'music',
            transition: 'transition',
            characterId: 'character_id',
            characterIds: 'character_ids',
            outfitId: 'outfit_id',
            locationId: 'location_id',
            locationVariantId: 'location_variant_id',
            propIds: 'prop_ids',
            props: 'props',
            stylePreset: 'style_preset',
            framing: 'framing',
            composition: 'composition',
            mood: 'mood',
            action: 'action',
            continuityLock: 'continuity_lock',
            isLocked: 'is_locked',
            subtitles: 'subtitles',
            promptComponents: 'prompt_components',
            metadata: 'metadata',
            status: 'status',
            imageAssetId: 'image_asset_id',
            videoAssetId: 'video_asset_id',
            audioAssetId: 'audio_asset_id',
            activeVersionId: 'active_version_id',
            purpose: 'purpose',
            productionStatus: 'production_status',
            production_status: 'production_status',
            takes: 'takes',
            selectedTakeId: 'selected_take_id',
            selected_take_id: 'selected_take_id',
            references: '"references"',
            continuityNotes: 'continuity_notes',
            continuity_notes: 'continuity_notes'
        };

        const setClauses: any[] = [];
        const values = [shotId];
        let paramIndex = 2;

        for (const [key, val] of Object.entries(updates)) {
            if ((allowedFields as Record<string, string>)[key] && val !== undefined) {
                const dbCol = (allowedFields as Record<string, string>)[key]!;
                const finalVal = (['character_ids', 'prop_ids', 'props', 'continuity_lock', 'is_locked', 'subtitles', 'prompt_components', 'metadata', 'takes', '"references"'].includes(dbCol) && typeof val === 'object')
                    ? JSON.stringify(val)
                    : val;
                setClauses.push(`${dbCol} = $${paramIndex}`);
                values.push(finalVal);
                paramIndex++;
            }
        }

        if (setClauses.length > 0) {
            setClauses.push(`updated_at = NOW()`);
            const query = `UPDATE shots SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *;`;
            await pool.query(query, values);
        }

        // Sync junction table for characters if characterIds or characterId updated
        if (updates.characterIds && Array.isArray(updates.characterIds)) {
            await pool.query('DELETE FROM shot_characters WHERE shot_id = $1', [shotId]);
            for (const charId of updates.characterIds) {
                await this.linkCharacter(shotId, charId).catch(() => {});
            }
        } else if (updates.characterId) {
            await this.linkCharacter(shotId, updates.characterId).catch(() => {});
        }

        // Sync junction table for props if propIds updated
        if (updates.propIds && Array.isArray(updates.propIds)) {
            await pool.query('DELETE FROM shot_props WHERE shot_id = $1', [shotId]);
            for (const pId of updates.propIds) {
                await this.linkProp(shotId, pId).catch(() => {});
            }
        }

        return this.getShotById(shotId);
    }

    async deleteShot(shotId: any) {
        const res = await pool.query('DELETE FROM shots WHERE id = $1 RETURNING *;', [shotId]);
        return res.rows[0] || null;
    }

    async reorderShots(sceneId: any, shotOrderIds: any) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            for (let i = 0; i < shotOrderIds.length; i++) {
                await client.query(
                    'UPDATE shots SET order_index = $1, shot_number = $2, updated_at = NOW() WHERE id = $3 AND scene_id = $4',
                    [i, i + 1, shotOrderIds[i], sceneId]
                );
            }
            await client.query('COMMIT');
            return true;
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    async moveShotCrossScene(shotId: any, targetSceneId: any, targetIndex = 0) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');
            await client.query(
                'UPDATE shots SET scene_id = $1, order_index = $2, updated_at = NOW() WHERE id = $3',
                [targetSceneId, targetIndex, shotId]
            );

            // Re-sequence destination scene
            const destShotsRes = await client.query(
                'SELECT id FROM shots WHERE scene_id = $1 ORDER BY order_index ASC, updated_at DESC',
                [targetSceneId]
            );
            for (let i = 0; i < destShotsRes.rows.length; i++) {
                await client.query(
                    'UPDATE shots SET order_index = $1, shot_number = $2 WHERE id = $3',
                    [i, i + 1, destShotsRes.rows[i].id]
                );
            }

            await client.query('COMMIT');
            return this.getShotById(shotId);
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    // ─── Junction Helpers ───
    async linkCharacter(shotId: any, characterId: any, role = 'Subject', screenPosition = 'center', continuityLocked = true) {
        const query = `
            INSERT INTO shot_characters (shot_id, character_id, role, screen_position, continuity_locked)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT (shot_id, character_id) DO UPDATE
            SET role = EXCLUDED.role, screen_position = EXCLUDED.screen_position, continuity_locked = EXCLUDED.continuity_locked
            RETURNING *;
        `;
        const res = await pool.query(query, [shotId, characterId, role, screenPosition, continuityLocked]);
        return res.rows[0];
    }

    async unlinkCharacter(shotId: any, characterId: any) {
        await pool.query('DELETE FROM shot_characters WHERE shot_id = $1 AND character_id = $2', [shotId, characterId]);
        return true;
    }

    async linkProp(shotId: any, propId: any, importance = 'secondary') {
        const query = `
            INSERT INTO shot_props (shot_id, prop_id, importance)
            VALUES ($1, $2, $3)
            ON CONFLICT (shot_id, prop_id) DO UPDATE
            SET importance = EXCLUDED.importance
            RETURNING *;
        `;
        const res = await pool.query(query, [shotId, propId, importance]);
        return res.rows[0];
    }

    async unlinkProp(shotId: any, propId: any) {
        await pool.query('DELETE FROM shot_props WHERE shot_id = $1 AND prop_id = $2', [shotId, propId]);
        return true;
    }

    async linkAsset(shotId: any, assetId: any, role = 'storyboard_image', version = 1, isPrimary = false, metadata: Record<string, any> = {}) {
        if (isPrimary) {
            await pool.query(
                'UPDATE shot_assets SET is_primary = false WHERE shot_id = $1 AND role = $2',
                [shotId, role]
            );
        }
        const query = `
            INSERT INTO shot_assets (shot_id, asset_id, role, version, is_primary, metadata)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *;
        `;
        const res = await pool.query(query, [shotId, assetId, role, version, isPrimary, JSON.stringify(metadata)]);
        return res.rows[0];
    }

    async getShotAssets(shotId: any) {
        const query = `
            SELECT sa.*, COALESCE(ma.url, ma.cdn_url, ma.original_url) as url, ma.thumbnail_url, ma.mime_type
            FROM shot_assets sa
            JOIN media_assets ma ON ma.id = sa.asset_id
            WHERE sa.shot_id = $1
            ORDER BY sa.version DESC;
        `;
        const res = await pool.query(query, [shotId]);
        return res.rows;
    }

    // ─── Takes & Multi-Panel Sequences ───
    async listTakes(shotId: any) {
        const query = `
            SELECT * FROM takes
            WHERE shot_id = $1 AND deleted_at IS NULL
            ORDER BY take_number ASC, created_at ASC;
        `;
        const res = await pool.query(query, [shotId]);
        return res.rows;
    }

    async createTake({ shotId, mediaUrl, thumbnailUrl, panelType = 'main', prompt, seed, modelName, isStarred = false, isApproved = false }: any) {
        const countRes = await pool.query('SELECT COUNT(*) as count FROM takes WHERE shot_id = $1 AND deleted_at IS NULL', [shotId]);
        const nextNum = parseInt(countRes.rows[0]?.count || 0, 10) + 1;

        const query = `
            INSERT INTO takes (
                shot_id, take_number, media_url, thumbnail_url, panel_type, prompt, seed, model_name, is_starred, is_approved
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING *;
        `;
        const res = await pool.query(query, [
            shotId, nextNum, mediaUrl, thumbnailUrl || mediaUrl, panelType, prompt || '', seed || null, modelName || 'nano-banana-pro', isStarred, isApproved
        ]);
        return res.rows[0];
    }

    async updateTake(takeId: any, { isStarred, isApproved, panelType, notes }: any) {
        const sets: any[] = [];
        const vals = [takeId];
        let idx = 2;

        if (typeof isStarred === 'boolean') {
            sets.push(`is_starred = $${idx++}`);
            vals.push(isStarred);
        }
        if (typeof isApproved === 'boolean') {
            sets.push(`is_approved = $${idx++}`);
            vals.push(isApproved);
        }
        if (panelType) {
            sets.push(`panel_type = $${idx++}`);
            vals.push(panelType);
        }
        sets.push(`updated_at = NOW()`);

        const query = `UPDATE takes SET ${sets.join(', ')} WHERE id = $1 RETURNING *;`;
        const res = await pool.query(query, vals);
        return res.rows[0] || null;
    }

    async deleteTake(takeId: any) {
        const res = await pool.query('UPDATE takes SET deleted_at = NOW() WHERE id = $1 RETURNING *;', [takeId]);
        return res.rows[0] || null;
    }
}

export default new ShotRepository();
