import pool from '../../../config/db.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isValidUuid = (id: any) => typeof id === 'string' && UUID_REGEX.test(id);

export class FlowRepository {
    async createFlow({ userId, name, description, category, nodes, edges, viewport, variables, isPublic, thumbnailUrl, metadata = {} }: any) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            const insertFlowQuery = `
                INSERT INTO flows (user_id, name, description, category, nodes, edges, viewport, variables, current_version, is_public, thumbnail_url, metadata)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 1, $9, $10, $11)
                RETURNING *
            `;
            const flowRes = await client.query(insertFlowQuery, [
                isValidUuid(userId) ? userId : null,
                name || 'Untitled Flow',
                description || '',
                category || 'general',
                JSON.stringify(nodes || []),
                JSON.stringify(edges || []),
                JSON.stringify(viewport || { x: 0, y: 0, zoom: 1 }),
                JSON.stringify(variables || {}),
                Boolean(isPublic),
                thumbnailUrl || null,
                JSON.stringify(metadata || {})
            ]);
            const newFlow = flowRes.rows[0];

            // Record initial version (v1)
            const insertVersionQuery = `
                INSERT INTO flow_versions (flow_id, version, nodes, edges, viewport, variables, change_summary)
                VALUES ($1, 1, $2, $3, $4, $5, 'Initial creation')
            `;
            await client.query(insertVersionQuery, [
                newFlow.id,
                JSON.stringify(nodes || []),
                JSON.stringify(edges || []),
                JSON.stringify(viewport || { x: 0, y: 0, zoom: 1 }),
                JSON.stringify(variables || {})
            ]);

            await client.query('COMMIT');
            return newFlow;
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    async getFlowById(flowId: any, userId = null) {
        if (!isValidUuid(flowId)) return null;

        const query = `
            SELECT f.*, u.name as author_name, u.email as author_email
            FROM flows f
            LEFT JOIN users u ON f.user_id = u.id
            WHERE f.id = $1 AND (f.user_id = $2 OR f.is_public = true OR f.is_template = true)
        `;
        const res = await pool.query(query, [flowId, isValidUuid(userId) ? userId : null]);
        return res.rows[0] || null;
    }

    async updateFlow(flowId: any, userId: any, updateData: any, createNewVersion = false, changeSummary = 'Updated workflow') {
        if (!isValidUuid(flowId)) throw new Error('Invalid flow ID');

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Verify ownership
            const check = await client.query('SELECT current_version FROM flows WHERE id = $1 AND user_id = $2 FOR UPDATE', [flowId, userId]);
            if (check.rows.length === 0) throw new Error('Flow not found or unauthorized');

            let nextVersion = check.rows[0].current_version;
            if (createNewVersion) {
                nextVersion += 1;
            }

            const updates: any[] = [];
            const values: any[] = [];
            let idx = 1;

            const fields = ['name', 'description', 'category', 'nodes', 'edges', 'viewport', 'variables', 'is_public', 'thumbnail_url', 'metadata'];
            for (const field of fields) {
                const camelField = field === 'is_public' ? 'isPublic' : field === 'thumbnail_url' ? 'thumbnailUrl' : field;
                if (updateData[camelField] !== undefined) {
                    updates.push(`${field} = $${idx}`);
                    const val = typeof updateData[camelField] === 'object' && updateData[camelField] !== null
                        ? JSON.stringify(updateData[camelField])
                        : updateData[camelField];
                    values.push(val);
                    idx++;
                }
            }

            if (createNewVersion) {
                updates.push(`current_version = $${idx}`);
                values.push(nextVersion);
                idx++;
            }

            values.push(flowId, userId);
            const updateQuery = `
                UPDATE flows SET ${updates.join(', ')}, updated_at = NOW()
                WHERE id = $${idx} AND user_id = $${idx + 1}
                RETURNING *
            `;
            const flowRes = await client.query(updateQuery, values);
            const updatedFlow = flowRes.rows[0];

            if (createNewVersion) {
                await client.query(
                    `INSERT INTO flow_versions (flow_id, version, nodes, edges, viewport, variables, change_summary)
                     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                    [
                        flowId,
                        nextVersion,
                        JSON.stringify(updatedFlow.nodes),
                        JSON.stringify(updatedFlow.edges),
                        JSON.stringify(updatedFlow.viewport),
                        JSON.stringify(updatedFlow.variables),
                        changeSummary
                    ]
                );
            }

            await client.query('COMMIT');
            return updatedFlow;
        } catch (err) {
            await client.query('ROLLBACK');
            throw err;
        } finally {
            client.release();
        }
    }

    async deleteFlow(flowId: any, userId: any) {
        if (!isValidUuid(flowId) || !isValidUuid(userId)) return false;
        const query = 'DELETE FROM flows WHERE id = $1 AND user_id = $2 RETURNING id';
        const res = await pool.query(query, [flowId, userId]);
        return res.rows.length > 0;
    }

    async duplicateFlow(flowId: any, userId: any) {
        if (!isValidUuid(flowId)) throw new Error('Invalid flow ID');
        const orig = await this.getFlowById(flowId, userId);
        if (!orig) throw new Error('Source flow not found');

        return this.createFlow({
            userId,
            name: `${orig.name} (Copy)`,
            description: orig.description,
            category: orig.category,
            nodes: orig.nodes,
            edges: orig.edges,
            viewport: orig.viewport,
            variables: orig.variables,
            isPublic: false,
            thumbnailUrl: orig.thumbnail_url
        });
    }

    async listFlows({ userId, category = null, search = null, limit = 50, offset = 0 }: any) {
        if (!isValidUuid(userId)) return [];
        let query = `
            SELECT id, user_id, name, description, category, current_version, is_template, is_public, thumbnail_url, created_at, updated_at
            FROM flows
            WHERE user_id = $1
        `;
        const values = [userId];
        let idx = 2;

        if (category) {
            query += ` AND category = $${idx}`;
            values.push(category);
            idx++;
        }

        if (search) {
            query += ` AND (name ILIKE $${idx} OR description ILIKE $${idx})`;
            values.push(`%${search}%`);
            idx++;
        }

        query += ` ORDER BY updated_at DESC LIMIT $${idx} OFFSET $${idx + 1}`;
        values.push(limit, offset);

        const res = await pool.query(query, values);
        return res.rows;
    }

    async getFlowVersions(flowId: any, userId: any) {
        if (!isValidUuid(flowId) || !isValidUuid(userId)) return [];
        const query = `
            SELECT fv.id, fv.version, fv.change_summary, fv.created_at,
                   jsonb_array_length(COALESCE(fv.nodes, '[]'::jsonb)) as node_count
            FROM flow_versions fv
            JOIN flows f ON f.id = fv.flow_id
            WHERE fv.flow_id = $1 AND f.user_id = $2
            ORDER BY fv.version DESC
        `;
        const res = await pool.query(query, [flowId, userId]);
        return res.rows;
    }

    async getFlowVersionDetails(flowId: any, version: any, userId: any) {
        if (!isValidUuid(flowId) || !isValidUuid(userId)) return null;
        const query = `
            SELECT fv.* FROM flow_versions fv
            JOIN flows f ON f.id = fv.flow_id
            WHERE fv.flow_id = $1 AND fv.version = $2 AND f.user_id = $3
        `;
        const res = await pool.query(query, [flowId, version, userId]);
        return res.rows[0] || null;
    }

    async revertFlowVersion(flowId: any, version: any, userId: any) {
        if (!isValidUuid(flowId) || !isValidUuid(userId)) throw new Error('Invalid IDs');
        const versionQuery = `
            SELECT fv.* FROM flow_versions fv
            JOIN flows f ON f.id = fv.flow_id
            WHERE fv.flow_id = $1 AND fv.version = $2 AND f.user_id = $3
        `;
        const verRes = await pool.query(versionQuery, [flowId, version, userId]);
        if (verRes.rows.length === 0) throw new Error('Target version not found');

        const v = verRes.rows[0];
        return this.updateFlow(flowId, userId, {
            nodes: v.nodes,
            edges: v.edges,
            viewport: v.viewport,
            variables: v.variables
        }, true, `Reverted to version ${version}`);
    }

    async publishTemplate({ flowId, userId, title, description, category, difficulty = 'intermediate', isFeatured = false }: any) {
        if (!isValidUuid(flowId) || !isValidUuid(userId)) throw new Error('Invalid flow ID or User ID');
        const flow = await this.getFlowById(flowId, userId);
        if (!flow) throw new Error('Flow not found');

        const templateId = `tpl_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
        const query = `
            INSERT INTO flow_templates (id, title, description, category, difficulty, nodes, edges, variables, thumbnail_url, is_featured, use_count, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 0, NOW())
            RETURNING *
        `;
        const res = await pool.query(query, [
            templateId,
            title || flow.name,
            description || flow.description || '',
            category || flow.category || 'general',
            difficulty || 'intermediate',
            JSON.stringify(flow.nodes || []),
            JSON.stringify(flow.edges || []),
            JSON.stringify(flow.variables || {}),
            flow.thumbnail_url || null,
            Boolean(isFeatured)
        ]);
        return res.rows[0];
    }

    async listTemplates(category = null) {
        let query = 'SELECT * FROM flow_templates';
        const values: any[] = [];
        if (category) {
            query += ' WHERE category = $1';
            values.push(category);
        }
        query += ' ORDER BY is_featured DESC, use_count DESC';
        const res = await pool.query(query, values);
        return res.rows;
    }

    async cloneTemplate(templateId: any, userId: any) {
        const tQuery = 'SELECT * FROM flow_templates WHERE id = $1';
        const tRes = await pool.query(tQuery, [templateId]);
        if (tRes.rows.length === 0) throw new Error('Template not found');

        const t = tRes.rows[0];
        // Increment use count
        await pool.query('UPDATE flow_templates SET use_count = use_count + 1 WHERE id = $1', [templateId]);

        return this.createFlow({
            userId,
            name: `${t.title}`,
            description: t.description,
            category: t.category,
            nodes: t.nodes,
            edges: t.edges,
            viewport: { x: 0, y: 0, zoom: 1 },
            variables: t.variables,
            isPublic: false,
            thumbnailUrl: t.thumbnail_url
        });
    }
}

export default new FlowRepository();
