import pool from '../config/db.js';

class CreditService {
  /**
   * Grants credits by creating a new bucket for a user/subscription.
   */
  async grantCredits({ userId, subscriptionId, amount, periodStart, periodEnd, source }: any) {
    try {
      const result = await pool.query(
        `INSERT INTO credit_buckets 
          (user_id, subscription_id, credits_granted, credits_remaining, period_start, period_end, source) 
         VALUES ($1, $2, $3, $3, $4, $5, $6)
         RETURNING *`,
        [userId, subscriptionId, amount, periodStart || new Date(), periodEnd, source]
      );
      
      return { success: true, bucket: result.rows[0] };
    } catch (error: any) {
      console.error('Error granting credits:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Gets the total remaining credits for a user from all currently valid buckets.
   */
  async getRemainingCredits(userId: any) {
    try {
      const result = await pool.query(
        `SELECT SUM(credits_remaining) as total
         FROM credit_buckets
         WHERE user_id = $1 
           AND period_end >= NOW() 
           AND period_start <= NOW()`,
        [userId]
      );
      
      return parseInt(result.rows[0].total || '0', 10);
    } catch (error) {
      console.error('Error getting remaining credits:', error);
      return 0;
    }
  }

  /**
   * Deducts a specific amount of credits from the user's active buckets.
   * Consumes credits from the buckets expiring soonest first.
   */
  async deductCredits(userId: any, amount: any) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Get all active buckets ordered by expiration (earliest first)
      const result = await client.query(
        `SELECT id, credits_remaining 
         FROM credit_buckets 
         WHERE user_id = $1 
           AND period_end >= NOW() 
           AND period_start <= NOW() 
           AND credits_remaining > 0
         ORDER BY period_end ASC`,
        [userId]
      );
      
      let remainingToDeduct = amount;
      
      for (const bucket of result.rows) {
        if (remainingToDeduct <= 0) break;
        
        const deductFromBucket = Math.min(bucket.credits_remaining, remainingToDeduct);
        
        await client.query(
          `UPDATE credit_buckets 
           SET credits_used = credits_used + $1,
               credits_remaining = credits_remaining - $1
           WHERE id = $2`,
          [deductFromBucket, bucket.id]
        );
        
        remainingToDeduct -= deductFromBucket;
      }
      
      if (remainingToDeduct > 0) {
        throw new Error('Insufficient credits in active buckets.');
      }
      
      // Update legacy users table for backwards compatibility (temporary)
      await client.query(
        `UPDATE users SET credits = credits - $1 WHERE id = $2`,
        [amount, userId]
      );

      await client.query('COMMIT');
      return { success: true, deducted: amount };
    } catch (error: any) {
      await client.query('ROLLBACK');
      console.error('Error deducting credits:', error);
      return { success: false, error: error.message };
    } finally {
      client.release();
    }
  }
}

export default new CreditService();
