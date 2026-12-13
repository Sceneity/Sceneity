import pool from '../../config/db.js';
import { getCache, setCache, invalidateCache } from '../../config/redis.js';
export const getGuests = async (req: any, res: any) => {
    const cacheKey = 'admin:guests';
    
    try {
        // Try to get from Redis
        const cachedData = await getCache(cacheKey);
        if (cachedData) {
            console.log('📦 Returning guests from Redis cache');
            return res.json({ data: cachedData, fromCache: true });
        }

        // Fallback to PostgreSQL
        console.log('🗄️ Cache miss, fetching guests from PostgreSQL');
        const r = await pool.query("SELECT guest_id, date, count, last_seen FROM guest_usage ORDER BY last_seen DESC LIMIT 500");
        
        // Store in Redis for 5 minutes
        await setCache(cacheKey, r.rows, 300);
        
        res.json({ data: r.rows, fromCache: false });
    } catch (err) {
        console.error('admin guests', err);
        res.status(500).json({ error: 'server_error' });
    }
};

export const deleteGuest = async (req: any, res: any) => {
    try {
        const id = req.params.id;
        await pool.query('DELETE FROM guest_usage WHERE guest_id=$1', [id]);
        
        // Invalidate cache
        await invalidateCache('admin:guests');
        console.log('🗑️ Invalidated admin:guests cache');
        
        res.json({ ok: true });
    } catch (err) {
        console.error('admin delete guest', err);
        res.status(500).json({ error: 'server_error' });
    }
};
