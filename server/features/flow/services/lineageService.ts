import pool from '../../../config/db.js';

let initPromise: any = null;

/**
 * Ensures the asset_relations table and indices exist.
 */
export async function ensureLineageTable() {
    if (!initPromise) {
        initPromise = pool.query(`
            CREATE TABLE IF NOT EXISTS asset_relations (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                asset_id VARCHAR(255) NOT NULL,
                parent_asset_id VARCHAR(255),
                relation_type VARCHAR(100) DEFAULT 'derived',
                flow_run_id UUID,
                source_node_id VARCHAR(100),
                metadata JSONB DEFAULT '{}'::jsonb,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            );
            CREATE INDEX IF NOT EXISTS idx_asset_relations_asset_id ON asset_relations(asset_id);
            CREATE INDEX IF NOT EXISTS idx_asset_relations_parent_id ON asset_relations(parent_asset_id);
            CREATE INDEX IF NOT EXISTS idx_asset_relations_flow_run ON asset_relations(flow_run_id);
        `).catch((err) => {
            console.warn('[LineageService] Table init notice:', err.message);
        });
    }
    return initPromise;
}

/**
 * Records an asset provenance relationship.
 */
export async function recordAssetRelation({
    assetId,
    parentAssetId = null,
    relationType = 'derived',
    flowRunId = null,
    sourceNodeId = null,
    metadata = {}
}: any) {
    if (!assetId) return null;

    try {
        await ensureLineageTable();
        const query = `
            INSERT INTO asset_relations (asset_id, parent_asset_id, relation_type, flow_run_id, source_node_id, metadata)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `;
        const res = await pool.query(query, [
            assetId,
            parentAssetId,
            relationType,
            flowRunId,
            sourceNodeId,
            JSON.stringify(metadata)
        ]);
        return res.rows[0];
    } catch (err: any) {
        console.warn('[LineageService] Record relation warning:', err.message);
        return null;
    }
}

/**
 * Returns full provenance ancestry (parents) and progeny (derived children) for a given asset.
 */
export async function getAssetLineage(assetId: any) {
    if (!assetId) return null;

    try {
        await ensureLineageTable();

        // Find parent provenance
        const parentsQuery = `
            SELECT ar.*, a.type, a.url, a.model, a.metadata as asset_metadata, a.created_at as asset_created_at
            FROM asset_relations ar
            LEFT JOIN assets a ON ar.parent_asset_id = a.id
            WHERE ar.asset_id = $1
            ORDER BY ar.created_at ASC
        `;
        const parentsRes = await pool.query(parentsQuery, [assetId]);

        // Find derived children
        const childrenQuery = `
            SELECT ar.*, a.type, a.url, a.model, a.metadata as asset_metadata, a.created_at as asset_created_at
            FROM asset_relations ar
            LEFT JOIN assets a ON ar.asset_id = a.id
            WHERE ar.parent_asset_id = $1
            ORDER BY ar.created_at ASC
        `;
        const childrenRes = await pool.query(childrenQuery, [assetId]);

        // Self asset details
        const selfRes = await pool.query(
            `SELECT id, type, url, model, metadata, created_at FROM assets WHERE id = $1`,
            [assetId]
        );

        return {
            assetId,
            asset: selfRes.rows[0] || null,
            parents: parentsRes.rows,
            derived: childrenRes.rows
        };
    } catch (err: any) {
        console.error('[LineageService] Get lineage error:', err.message);
        throw err;
    }
}

/**
 * Returns all asset relations generated during a specific flow run.
 */
export async function getFlowRunLineage(flowRunId: any) {
    if (!flowRunId) return [];

    try {
        await ensureLineageTable();
        const query = `
            SELECT ar.*, 
                   a.type as asset_type, a.url as asset_url, a.model as asset_model,
                   pa.type as parent_type, pa.url as parent_url
            FROM asset_relations ar
            LEFT JOIN assets a ON ar.asset_id = a.id
            LEFT JOIN assets pa ON ar.parent_asset_id = pa.id
            WHERE ar.flow_run_id = $1
            ORDER BY ar.created_at ASC
        `;
        const res = await pool.query(query, [flowRunId]);
        return res.rows;
    } catch (err: any) {
        console.error('[LineageService] Get flow run lineage error:', err.message);
        return [];
    }
}

/**
 * Returns all asset relations across all runs of a flow.
 */
export async function getFlowLineage(flowId: any) {
    if (!flowId) return [];

    try {
        await ensureLineageTable();
        const query = `
            SELECT ar.*, 
                   a.type as asset_type, a.url as asset_url, a.model as asset_model,
                   pa.type as parent_type, pa.url as parent_url,
                   fr.id as run_id, fr.started_at as run_started_at
            FROM asset_relations ar
            JOIN flow_runs fr ON ar.flow_run_id = fr.id
            LEFT JOIN assets a ON ar.asset_id = a.id
            LEFT JOIN assets pa ON ar.parent_asset_id = pa.id
            WHERE fr.flow_id = $1
            ORDER BY ar.created_at DESC
            LIMIT 100
        `;
        const res = await pool.query(query, [flowId]);
        return res.rows;
    } catch (err: any) {
        console.error('[LineageService] Get flow lineage error:', err.message);
        return [];
    }
}

export default {
    ensureLineageTable,
    recordAssetRelation,
    getAssetLineage,
    getFlowRunLineage,
    getFlowLineage
};
