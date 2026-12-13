import pool from '../../../../config/db.js';

const TABLE_NAME = 'video_editor_assets';

export async function createVideoEditorAsset({
  id,
  projectId = 'local-draft',
  type,
  url,
  assetData,
}: any) {
  const query = `
    INSERT INTO ${TABLE_NAME} (id, project_id, type, url, asset_data, created_at)
    VALUES ($1, $2, $3, $4, $5, NOW())
    RETURNING *;
  `;

  const values = [id, projectId || 'local-draft', type, url, assetData || {}];
  const result = await pool.query(query, values);
  return result.rows[0];
}

export function mapAssetRowToMedia(row: any) {
  if (!row) return null;

  return {
    ...row.asset_data,
    id: row.id,
    dbId: row.id,
    type: row.type,
    createdAt: row.created_at,
  };
}
