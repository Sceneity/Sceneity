/**
 * Feedback Controller
 * Handles user feedback and error logging
 */

import pool from '../config/db.js';

/**
 * Submit feedback for a message or task
 */
export const submitFeedback = async (req: any, res: any) => {
    try {
        const userId = req.user?.id;
        const { messageId, rating, feedbackType, comment, metadata = {} } = req.body;

        if (!feedbackType || !['positive', 'negative', 'suggestion', 'bug'].includes(feedbackType)) {
            return res.status(400).json({ error: 'Valid feedback type is required (positive, negative, suggestion, bug)' });
        }

        if (rating && (rating < 1 || rating > 5)) {
            return res.status(400).json({ error: 'Rating must be between 1 and 5' });
        }

        const result = await pool.query(
            `INSERT INTO feedback (user_id, message_id, rating, feedback_type, comment, metadata)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, feedback_type, rating, created_at`,
            [userId, messageId || null, rating || null, feedbackType, comment || null, metadata]
        );

        res.json({
            message: 'Feedback submitted successfully',
            feedback: result.rows[0]
        });
    } catch (err) {
        console.error('Submit Feedback Error:', err);
        res.status(500).json({ error: 'Failed to submit feedback' });
    }
};

/**
 * Get user's feedback history
 */
export const getUserFeedback = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const { limit = 20, offset = 0 } = req.query;

        const result = await pool.query(
            `SELECT id, message_id, rating, feedback_type, comment, created_at
             FROM feedback
             WHERE user_id = $1
             ORDER BY created_at DESC
             LIMIT $2 OFFSET $3`,
            [userId, parseInt(limit), parseInt(offset)]
        );

        res.json({ feedback: result.rows });
    } catch (err) {
        console.error('Get User Feedback Error:', err);
        res.status(500).json({ error: 'Failed to fetch feedback' });
    }
};

/**
 * Get all feedback (admin only)
 */
export const getAllFeedback = async (req: any, res: any) => {
    try {
        const { limit = 50, offset = 0, type, minRating } = req.query;

        let query = `
            SELECT f.*, u.email, u.name
            FROM feedback f
            LEFT JOIN users u ON f.user_id = u.id
            WHERE 1=1
        `;
        const values: any[] = [];
        let paramIndex = 1;

        if (type) {
            query += ` AND f.feedback_type = $${paramIndex++}`;
            values.push(type);
        }

        if (minRating) {
            query += ` AND f.rating >= $${paramIndex++}`;
            values.push(parseInt(minRating));
        }

        query += ` ORDER BY f.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
        values.push(parseInt(limit), parseInt(offset));

        const result = await pool.query(query, values);

        // Get counts by type
        const statsResult = await pool.query(`
            SELECT feedback_type, COUNT(*) as count, AVG(rating) as avg_rating
            FROM feedback
            GROUP BY feedback_type
        `);

        res.json({
            feedback: result.rows,
            stats: statsResult.rows
        });
    } catch (err) {
        console.error('Get All Feedback Error:', err);
        res.status(500).json({ error: 'Failed to fetch feedback' });
    }
};

/**
 * Log an error (can be called from client or server)
 */
export const logError = async (req: any, res: any) => {
    try {
        const userId = req.user?.id || null;
        const { errorType, errorMessage, stackTrace, requestPath, requestBody, metadata = {} } = req.body;

        if (!errorType || !errorMessage) {
            return res.status(400).json({ error: 'Error type and message are required' });
        }

        const result = await pool.query(
            `INSERT INTO error_logs (user_id, error_type, error_message, stack_trace, request_path, request_body, metadata)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id, created_at`,
            [userId, errorType, errorMessage, stackTrace || null, requestPath || null, requestBody || null, metadata]
        );

        res.json({
            message: 'Error logged successfully',
            errorLog: result.rows[0]
        });
    } catch (err) {
        console.error('Log Error Error:', err);
        res.status(500).json({ error: 'Failed to log error' });
    }
};

/**
 * Get error logs (admin only)
 */
export const getErrorLogs = async (req: any, res: any) => {
    try {
        const { limit = 50, offset = 0, type, startDate, endDate } = req.query;

        let query = `
            SELECT el.*, u.email
            FROM error_logs el
            LEFT JOIN users u ON el.user_id = u.id
            WHERE 1=1
        `;
        const values: any[] = [];
        let paramIndex = 1;

        if (type) {
            query += ` AND el.error_type = $${paramIndex++}`;
            values.push(type);
        }

        if (startDate) {
            query += ` AND el.created_at >= $${paramIndex++}`;
            values.push(new Date(startDate));
        }

        if (endDate) {
            query += ` AND el.created_at <= $${paramIndex++}`;
            values.push(new Date(endDate));
        }

        query += ` ORDER BY el.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
        values.push(parseInt(limit), parseInt(offset));

        const result = await pool.query(query, values);

        // Get error counts by type
        const statsResult = await pool.query(`
            SELECT error_type, COUNT(*) as count
            FROM error_logs
            WHERE created_at > NOW() - INTERVAL '7 days'
            GROUP BY error_type
            ORDER BY count DESC
        `);

        res.json({
            errors: result.rows,
            recentStats: statsResult.rows
        });
    } catch (err) {
        console.error('Get Error Logs Error:', err);
        res.status(500).json({ error: 'Failed to fetch error logs' });
    }
};

/**
 * Clear old error logs (admin only, older than 30 days)
 */
export const clearOldErrorLogs = async (req: any, res: any) => {
    try {
        const { daysOld = 30 } = req.body;

        const result = await pool.query(
            `DELETE FROM error_logs 
             WHERE created_at < NOW() - INTERVAL '1 day' * $1
             RETURNING id`,
            [parseInt(daysOld)]
        );

        res.json({
            message: `Cleared ${result.rowCount} old error logs`,
            deletedCount: result.rowCount
        });
    } catch (err) {
        console.error('Clear Error Logs Error:', err);
        res.status(500).json({ error: 'Failed to clear error logs' });
    }
};

export default {
    submitFeedback,
    getUserFeedback,
    getAllFeedback,
    logError,
    getErrorLogs,
    clearOldErrorLogs
};
