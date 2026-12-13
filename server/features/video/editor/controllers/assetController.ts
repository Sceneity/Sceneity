import pool from '../../../../config/db.js';

const TABLE_NAME = 'video_editor_assets';

export async function getAssets(req: any, res: any) {
  try {
    const { projectId } = req.params;
    const query = `
      SELECT * FROM ${TABLE_NAME}
      WHERE project_id = $1
      ORDER BY created_at DESC
    `;
    const result = await pool.query(query, [projectId || 'local-draft']);
    
    // Map db structure back to expected structure
    const assets = result.rows.map(row => ({
      ...row.asset_data, // id, url, name, etc.
      id: row.id, // override with postgres UUID or keep if it's the same
      type: row.type, // 'imported', 'generated_video', 'generated_image'
      createdAt: row.created_at
    }));
    
    res.json({ success: true, assets });
  } catch (error) {
    console.error('Error fetching assets:', error);
    res.status(500).json({ error: 'Failed to fetch assets' });
  }
}

export async function saveAsset(req: any, res: any) {
  try {
    const { project_id, type, url, asset_data } = req.body;
    
    if (!type || !url) {
      return res.status(400).json({ error: 'Type and URL are required' });
    }
    
    const pid = project_id || 'local-draft';
    const id = asset_data?.id; // keep client side ID if available
    
    let query, values;
    
    if (id) {
      // Upsert
      query = `
        INSERT INTO ${TABLE_NAME} (id, project_id, type, url, asset_data, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
        ON CONFLICT (id) DO UPDATE SET
          type = EXCLUDED.type,
          url = EXCLUDED.url,
          asset_data = EXCLUDED.asset_data
        RETURNING *;
      `;
      values = [id, pid, type, url, asset_data || {}];
    } else {
      query = `
        INSERT INTO ${TABLE_NAME} (project_id, type, url, asset_data, created_at)
        VALUES ($1, $2, $3, $4, NOW())
        RETURNING *;
      `;
      values = [pid, type, url, asset_data || {}];
    }
    
    const result = await pool.query(query, values);
    
    res.status(201).json({ success: true, asset: result.rows[0] });
  } catch (error) {
    console.error('Error saving asset:', error);
    res.status(500).json({ error: 'Failed to save asset' });
  }
}

export async function deleteAsset(req: any, res: any) {
  try {
    const { id } = req.params;
    
    const query = `DELETE FROM ${TABLE_NAME} WHERE id = $1 RETURNING *`;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Asset not found' });
    }
    
    res.json({ success: true, deleted: result.rows[0] });
  } catch (error) {
    console.error('Error deleting asset:', error);
    res.status(500).json({ error: 'Failed to delete asset' });
  }
}
