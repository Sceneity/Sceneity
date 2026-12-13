import pool from '../../../config/db.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isValidUuid = (id: any) => typeof id === 'string' && UUID_REGEX.test(id);

export class FlowRunRepository {
    async createRun({ flowId, flowVersionId = null, userId, totalCredits = 0, variablesOverride = {} }: any) {
        if (!isValidUuid(flowId) || !isValidUuid(userId)) throw new Error('Invalid IDs for flow run creation');
        const query = `
            INSERT INTO flow_runs (flow_id, flow_version_id, user_id, status, total_credits, variables_override, started_at)
            VALUES ($1, $2, $3, 'QUEUED', $4, $5, NOW())
            RETURNING *
        `;
        const res = await pool.query(query, [
            flowId,
            isValidUuid(flowVersionId) ? flowVersionId : null,
            userId,
            totalCredits,
            JSON.stringify(variablesOverride || {})
        ]);
        return res.rows[0];
    }

    async getRunById(runId: any, userId: any) {
        if (!isValidUuid(runId) || !isValidUuid(userId)) return null;
        const query = `
            SELECT fr.*, f.name as flow_name
            FROM flow_runs fr
            LEFT JOIN flows f ON fr.flow_id = f.id
            WHERE fr.id = $1 AND fr.user_id = $2
        `;
        const res = await pool.query(query, [runId, userId]);
        return res.rows[0] || null;
    }

    async listRunsForFlow(flowId: any, userId: any, limit = 20) {
        if (!isValidUuid(flowId) || !isValidUuid(userId)) return [];
        const query = `
            SELECT id, flow_id, status, total_credits, credits_settled, started_at, completed_at, created_at
            FROM flow_runs
            WHERE flow_id = $1 AND user_id = $2
            ORDER BY created_at DESC
            LIMIT $3
        `;
        const res = await pool.query(query, [flowId, userId, limit]);
        return res.rows;
    }

    async getNodeRunsForRun(flowRunId: any) {
        if (!isValidUuid(flowRunId)) return [];
        const query = `
            SELECT id, node_id, node_type, status, execution_hash, inputs, outputs, credits_used, is_cached, error, started_at, completed_at
            FROM flow_node_runs
            WHERE flow_run_id = $1
            ORDER BY started_at ASC
        `;
        const res = await pool.query(query, [flowRunId]);
        return res.rows;
    }

    async updateRunStatus(runId: any, status: any, error = null) {
        if (!isValidUuid(runId)) return null;

        const query = `
            UPDATE flow_runs SET status = $1, error = $2, completed_at = CASE WHEN $1 IN ('COMPLETED', 'FAILED', 'CANCELLED') THEN NOW() ELSE completed_at END
            WHERE id = $3
            RETURNING *
        `;
        const res = await pool.query(query, [status, error, runId]);
        return res.rows[0] || null;
    }
}

export default new FlowRunRepository();
