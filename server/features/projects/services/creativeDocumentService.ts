import pool from '../../../config/db.js';
import { v4 as uuidv4 } from 'uuid';

export async function ensureCreativeDocumentsTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS creative_documents (
            id VARCHAR(255) PRIMARY KEY,
            user_id UUID,
            project_id VARCHAR(255) NOT NULL,
            type VARCHAR(64) NOT NULL, -- 'flow_graph' | 'storyboard' | 'agent_plan'
            title VARCHAR(255) NOT NULL DEFAULT 'Untitled Document',
            status VARCHAR(64) NOT NULL DEFAULT 'draft',
            graph_data JSONB NOT NULL DEFAULT '{"nodes":[],"edges":[],"scenes":[],"metadata":{}}'::jsonb,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
            updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_creative_docs_user ON creative_documents(user_id);
        CREATE INDEX IF NOT EXISTS idx_creative_docs_project ON creative_documents(project_id);
        CREATE INDEX IF NOT EXISTS idx_creative_docs_type ON creative_documents(type);
    `);
}

export async function saveCreativeDocument({ id, userId, projectId = 'default', type = 'flow_graph', title = 'Untitled Document', graphData = {} }: any) {
    await ensureCreativeDocumentsTable();

    const docId = id || `doc_${uuidv4().replace(/-/g, '').slice(0, 16)}`;

    const query = `
        INSERT INTO creative_documents (id, user_id, project_id, type, title, graph_data, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW())
        ON CONFLICT (id) DO UPDATE SET
            title = EXCLUDED.title,
            graph_data = EXCLUDED.graph_data,
            updated_at = NOW()
        RETURNING *;
    `;

    const result = await pool.query(query, [
        docId,
        userId || null,
        projectId,
        type,
        title,
        JSON.stringify(graphData)
    ]);

    return result.rows[0];
}

export async function getCreativeDocument(id: any, userId = null) {
    await ensureCreativeDocumentsTable();

    const query = userId
        ? `SELECT * FROM creative_documents WHERE id = $1 AND (user_id = $2 OR user_id IS NULL)`
        : `SELECT * FROM creative_documents WHERE id = $1`;

    const params = userId ? [id, userId] : [id];
    const result = await pool.query(query, params);
    return result.rows[0] || null;
}

export async function listCreativeDocuments({ userId, projectId, type }: any) {
    await ensureCreativeDocumentsTable();

    const conditions: any[] = [];
    const params: any[] = [];
    let idx = 1;

    if (userId) {
        conditions.push(`user_id = $${idx++}`);
        params.push(userId);
    }
    if (projectId) {
        conditions.push(`project_id = $${idx++}`);
        params.push(projectId);
    }
    if (type) {
        conditions.push(`type = $${idx++}`);
        params.push(type);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const query = `SELECT * FROM creative_documents ${whereClause} ORDER BY updated_at DESC LIMIT 50`;

    const result = await pool.query(query, params);
    return result.rows;
}

export async function deleteCreativeDocument(id: any, userId = null) {
    await ensureCreativeDocumentsTable();

    const query = userId
        ? `DELETE FROM creative_documents WHERE id = $1 AND user_id = $2 RETURNING id`
        : `DELETE FROM creative_documents WHERE id = $1 RETURNING id`;

    const params = userId ? [id, userId] : [id];
    const result = await pool.query(query, params);
    return (result.rowCount ?? 0) > 0;
}
