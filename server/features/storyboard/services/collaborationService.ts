/**
 * collaborationService.js
 * 
 * Collaboration & Review Engine for Blockbuster Productions.
 * 
 * Supports:
 * - Realtime multi-user editing, comments pinned to frame coordinates (x_pct, y_pct), @mentions.
 * - Approvals & Director Sign-Off with shot lifecycle locking:
 *   (idea -> planned -> boarded -> generated -> approved -> locked).
 * - Full version history with visual diff & one-click restore.
 * - Shareable review links with custom watermarks, expiry, and read-only preview.
 * - Activity feed and audit trail.
 */

import pool from '../../../config/db.js';
import storyboardRepository from '../repositories/storyboardRepository.js';
import shotRepository from '../repositories/shotRepository.js';

export class CollaborationService {
    /**
     * Shot lifecycle status progression
     */
    static SHOT_STATUS_CYCLE = ['idea', 'planned', 'boarded', 'generated', 'approved', 'locked'];

    /**
     * Add a comment (optionally pinned to a frame coordinate)
     */
    async addComment({ storyboardId, shotId, userId, userName, userAvatar, content, xPct = null, yPct = null, mentions = [] }: any) {
        if (!storyboardId) throw new Error('Storyboard ID is required');
        if (!content || !content.trim()) throw new Error('Comment content cannot be empty');

        const commentId = `comment_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

        // Verify table existence or create on demand
        await pool.query(`
            CREATE TABLE IF NOT EXISTS storyboard_comments (
                id VARCHAR(100) PRIMARY KEY,
                storyboard_id VARCHAR(100) NOT NULL,
                shot_id VARCHAR(100),
                user_id VARCHAR(100),
                user_name VARCHAR(150),
                user_avatar TEXT,
                content TEXT NOT NULL,
                comment TEXT,
                x_pct NUMERIC(5, 2),
                y_pct NUMERIC(5, 2),
                mentions JSONB DEFAULT '[]'::jsonb,
                is_resolved BOOLEAN DEFAULT false,
                resolved_by VARCHAR(100),
                resolved_at TIMESTAMP WITH TIME ZONE,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
            CREATE INDEX IF NOT EXISTS idx_sb_comments_shot ON storyboard_comments(shot_id);
            CREATE INDEX IF NOT EXISTS idx_sb_comments_sb ON storyboard_comments(storyboard_id);
        `);

        const res = await pool.query(`
            INSERT INTO storyboard_comments (
                id, storyboard_id, shot_id, user_id, user_name, user_avatar, content, comment, x_pct, y_pct, mentions, is_resolved
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $8, $9, $10, false)
            RETURNING *;
        `, [
            commentId,
            storyboardId,
            shotId || null,
            userId || 'anonymous',
            userName || 'Production Crew',
            userAvatar || null,
            content.trim(),
            xPct,
            yPct,
            JSON.stringify(mentions || [])
        ]);

        // Record in activity feed
        await this.logActivity({
            storyboardId,
            userId,
            userName,
            action: 'COMMENT_ADDED',
            details: `Added comment${shotId ? ` on Shot ${shotId}` : ''}: "${content.substring(0, 50)}${content.length > 50 ? '...' : ''}"`,
            entityId: commentId
        });

        return res.rows[0];
    }

    /**
     * List comments for a storyboard or filtered by shot
     */
    async listComments(storyboardId: any, shotId = null) {
        let query = `
            SELECT * FROM storyboard_comments 
            WHERE storyboard_id = $1
        `;
        const params = [storyboardId];
        if (shotId) {
            query += ` AND shot_id = $2`;
            params.push(shotId);
        }
        query += ` ORDER BY created_at ASC;`;

        try {
            const res = await pool.query(query, params);
            return res.rows;
        } catch (err) {
            // If table does not exist yet
            return [];
        }
    }

    /**
     * Resolve a comment
     */
    async resolveComment(commentId: any, userId: any) {
        const res = await pool.query(`
            UPDATE storyboard_comments
            SET is_resolved = true, resolved_by = $1, resolved_at = NOW(), updated_at = NOW()
            WHERE id = $2
            RETURNING *;
        `, [userId || null, commentId]);

        return res.rows[0] || null;
    }

    /**
     * Delete a comment
     */
    async deleteComment(commentId: any) {
        const res = await pool.query('DELETE FROM storyboard_comments WHERE id = $1 RETURNING *;', [commentId]);
        return res.rows[0] || null;
    }

    /**
     * Director Approval & Shot Locking
     * Status cycle: 'idea' | 'planned' | 'boarded' | 'generated' | 'approved' | 'locked'
     */
    async updateShotApproval(shotId: any, { status, isApproved, isLocked, directorNotes, userId, userName }: any) {
        const shot = await shotRepository.getShotById(shotId);
        if (!shot) throw new Error('Shot not found');

        const updates: Record<string, any> = {};
        if (status) updates.status = status;
        if (isApproved !== undefined) updates.is_approved = isApproved;
        if (isLocked !== undefined) updates.is_locked = isLocked;
        if (directorNotes !== undefined) updates.director_notes = directorNotes;

        // Persist update
        const updatedShot = await shotRepository.updateShot(shotId, updates);

        await this.logActivity({
            storyboardId: shot.storyboard_id,
            userId,
            userName: userName || 'Director',
            action: isLocked ? 'SHOT_LOCKED' : isApproved ? 'DIRECTOR_APPROVED' : 'STATUS_CHANGED',
            details: `Shot ${shot.shot_number || shotId} status updated to [${status || (isLocked ? 'LOCKED' : 'APPROVED')}].`,
            entityId: shotId
        });

        return updatedShot;
    }

    /**
     * Generate Shareable Client Review Link with watermark and expiry
     */
    async createReviewLink(storyboardId: any, { watermarkText = 'CONFIDENTIAL — SCENEITY PREVIEW', expiresInHours = 72, allowComments = true, password = null, createdBy = null }: Record<string, any>) {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS storyboard_review_links (
                id VARCHAR(100) PRIMARY KEY,
                token VARCHAR(100) UNIQUE NOT NULL,
                storyboard_id VARCHAR(100) NOT NULL,
                watermark_text VARCHAR(255) DEFAULT 'CONFIDENTIAL — SCENEITY PREVIEW',
                expires_at TIMESTAMP WITH TIME ZONE,
                allow_comments BOOLEAN DEFAULT true,
                password_hash VARCHAR(255),
                views_count INT DEFAULT 0,
                created_by VARCHAR(100),
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
            CREATE INDEX IF NOT EXISTS idx_review_links_token ON storyboard_review_links(token);
        `);

        const token = (await import('crypto')).randomBytes(16).toString('hex');
        const linkId = `rev_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const expiresAt = expiresInHours > 0 ? new Date(Date.now() + (expiresInHours * 3600 * 1000)) : null;

        const res = await pool.query(`
            INSERT INTO storyboard_review_links (
                id, token, storyboard_id, watermark_text, expires_at, allow_comments, created_by
            ) VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *;
        `, [
            linkId,
            token,
            storyboardId,
            watermarkText,
            expiresAt,
            allowComments,
            createdBy
        ]);

        return {
            ...res.rows[0],
            shareUrl: `/review/${token}`
        };
    }

    /**
     * Retrieve review link data & read-only storyboard projection
     */
    async getReviewLinkData(token: any) {
        const res = await pool.query(`
            SELECT * FROM storyboard_review_links WHERE token = $1;
        `, [token]);

        if (res.rows.length === 0) throw new Error('Review link not found or expired');
        const link = res.rows[0];

        if (link.expires_at && new Date(link.expires_at) < new Date()) {
            throw new Error('This review link has expired. Please contact the director for a new link.');
        }

        // Increment views
        await pool.query('UPDATE storyboard_review_links SET views_count = views_count + 1 WHERE id = $1', [link.id]);

        const sb = await storyboardRepository.getStoryboardById(link.storyboard_id);
        const comments = await this.listComments(link.storyboard_id);

        return {
            reviewLink: {
                watermarkText: link.watermark_text,
                allowComments: link.allow_comments,
                expiresAt: link.expires_at
            },
            storyboard: sb,
            comments
        };
    }

    /**
     * Visual Diff between two versions
     */
    async compareVersions(v1Id: any, v2Id: any) {
        const [v1, v2] = await Promise.all([
            storyboardRepository.getVersion(v1Id),
            storyboardRepository.getVersion(v2Id)
        ]);

        if (!v1 || !v2) throw new Error('One or both versions not found');

        const s1 = typeof v1.snapshot === 'string' ? JSON.parse(v1.snapshot) : (v1.snapshot || {});
        const s2 = typeof v2.snapshot === 'string' ? JSON.parse(v2.snapshot) : (v2.snapshot || {});

        const scenes1 = s1.scenes || [];
        const scenes2 = s2.scenes || [];
        const shots1 = scenes1.flatMap((s: any) => s.shots || []);
        const shots2 = scenes2.flatMap((s: any) => s.shots || []);

        const duration1 = shots1.reduce((sum: any, sh: any) => sum + (parseFloat(sh.duration) || 3.0), 0);
        const duration2 = shots2.reduce((sum: any, sh: any) => sum + (parseFloat(sh.duration) || 3.0), 0);

        return {
            v1: { id: v1.id, versionNumber: v1.version_number, title: v1.title, createdAt: v1.created_at },
            v2: { id: v2.id, versionNumber: v2.version_number, title: v2.title, createdAt: v2.created_at },
            summary: {
                sceneCountDelta: scenes2.length - scenes1.length,
                shotCountDelta: shots2.length - shots1.length,
                durationDeltaSeconds: parseFloat((duration2 - duration1).toFixed(1)),
                totalDurationV1: parseFloat(duration1.toFixed(1)),
                totalDurationV2: parseFloat(duration2.toFixed(1))
            },
            scenesV1: scenes1.map((sc: any) => ({ id: sc.id, sceneNumber: sc.scene_number, shotCount: sc.shots?.length || 0 })),
            scenesV2: scenes2.map((sc: any) => ({ id: sc.id, sceneNumber: sc.scene_number, shotCount: sc.shots?.length || 0 }))
        };
    }

    /**
     * One-click Version Restore
     * Restores scenes, shots, and metadata from an archived version snapshot
     */
    async restoreVersion(versionId: any, userId: any) {
        const ver = await storyboardRepository.getVersion(versionId);
        if (!ver) throw new Error('Version snapshot not found');

        const snapshot = typeof ver.snapshot === 'string' ? JSON.parse(ver.snapshot) : (ver.snapshot || {});
        const storyboardId = ver.storyboard_id;

        // Take a safety backup of current state before restoring
        await storyboardRepository.createVersionSnapshot(storyboardId, userId, `Automatic backup before restoring v${ver.version_number}`);

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Delete current shots & scenes
            await client.query('DELETE FROM shots WHERE scene_id IN (SELECT id FROM scenes WHERE storyboard_id = $1)', [storyboardId]);
            await client.query('DELETE FROM scenes WHERE storyboard_id = $1', [storyboardId]);

            // Reinsert scenes & shots from snapshot
            for (const scene of snapshot.scenes || []) {
                const sceneId = scene.id || `scene_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
                await client.query(`
                    INSERT INTO scenes (id, storyboard_id, scene_number, duration, description, visual_prompt, time_of_day, environment, created_at, updated_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW(), NOW())
                `, [
                    sceneId,
                    storyboardId,
                    scene.scene_number || scene.sceneNumber || 1,
                    scene.duration || 10.0,
                    scene.description || '',
                    scene.visual_prompt || '',
                    scene.time_of_day || 'DAY',
                    scene.environment || 'INT'
                ]);

                for (const shot of scene.shots || []) {
                    const shotId = shot.id || `shot_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
                    await client.query(`
                        INSERT INTO shots (
                            id, scene_id, shot_number, duration, title, framing, focal_length, camera_angle, movement,
                            action, dialogue, visual_prompt, status, created_at, updated_at
                        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), NOW())
                    `, [
                        shotId,
                        sceneId,
                        shot.shot_number || 1,
                        shot.duration || 3.0,
                        shot.title || 'Shot',
                        shot.framing || 'Wide',
                        shot.focal_length || '35mm',
                        shot.camera_angle || 'eye_level',
                        shot.movement || 'Static',
                        shot.action?.description || shot.action || '',
                        shot.dialogue || '',
                        shot.visual_prompt || '',
                        shot.status || 'draft'
                    ]);
                }
            }

            await client.query('COMMIT');

            await this.logActivity({
                storyboardId,
                userId,
                userName: 'Director',
                action: 'VERSION_RESTORED',
                details: `Restored project to revision v${ver.version_number} (${ver.title}).`,
                entityId: versionId
            });

            return storyboardRepository.getStoryboardById(storyboardId);
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    /**
     * Activity logging
     */
    async logActivity({ storyboardId, userId, userName, action, details, entityId }: any) {
        try {
            await pool.query(`
                CREATE TABLE IF NOT EXISTS storyboard_activity_feed (
                    id VARCHAR(100) PRIMARY KEY,
                    storyboard_id VARCHAR(100) NOT NULL,
                    user_id VARCHAR(100),
                    user_name VARCHAR(150),
                    action VARCHAR(100) NOT NULL,
                    details TEXT,
                    entity_id VARCHAR(100),
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
                );
                CREATE INDEX IF NOT EXISTS idx_activity_sb ON storyboard_activity_feed(storyboard_id);
            `);

            const logId = `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
            await pool.query(`
                INSERT INTO storyboard_activity_feed (id, storyboard_id, user_id, user_name, action, details, entity_id)
                VALUES ($1, $2, $3, $4, $5, $6, $7);
            `, [logId, storyboardId, userId || null, userName || 'System', action, details, entityId || null]);
        } catch (e: any) {
            console.error('Failed to log activity:', e.message);
        }
    }

    /**
     * Get recent activity feed
     */
    async getActivityFeed(storyboardId: any, limit = 30) {
        try {
            const res = await pool.query(`
                SELECT * FROM storyboard_activity_feed 
                WHERE storyboard_id = $1 
                ORDER BY created_at DESC 
                LIMIT $2;
            `, [storyboardId, limit]);
            return res.rows;
        } catch (e) {
            return [];
        }
    }
}

export default new CollaborationService();
