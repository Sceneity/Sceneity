import express from 'express';
import { authenticateToken } from '../middlewares/authMiddleware.js';
import pool from '../config/db.js';

const router = express.Router();

// POST /api/help - Submit a help request
router.post('/', authenticateToken, async (req: any, res: any) => {
    try {
        const { subject, message } = req.body;
        const userId = req.user.id;

        if (!subject || !message) {
            return res.status(400).json({ error: 'Subject and message are required' });
        }

        const query = `
            INSERT INTO help_requests (user_id, subject, message)
            VALUES ($1, $2, $3)
            RETURNING id, status, created_at
        `;
        const values = [userId, subject, message];

        const result = await pool.query(query, values);
        
        res.status(201).json({
            success: true,
            message: 'Help request submitted successfully',
            ticket: result.rows[0]
        });
    } catch (error) {
        console.error('Error submitting help request:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/help/problem - Submit a problem / bug report
router.post('/problem', authenticateToken, async (req: any, res: any) => {
    try {
        const { title, description, category, priority, stepsToReproduce } = req.body;
        const userId = req.user.id;

        if (!title || !description || !category) {
            return res.status(400).json({ error: 'Title, description, and category are required' });
        }

        const query = `
            INSERT INTO problem_reports (user_id, title, description, category, priority, steps_to_reproduce)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id, status, priority, created_at
        `;
        const values = [
            userId, 
            title, 
            description, 
            category, 
            priority || 'Medium', 
            stepsToReproduce || null
        ];

        const result = await pool.query(query, values);

        res.status(201).json({
            success: true,
            message: 'Problem reported successfully. Our engineering team will review it.',
            report: result.rows[0]
        });
    } catch (error) {
        console.error('Error reporting problem:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /api/help/feedback - Submit feedback or suggestions
router.post('/feedback', authenticateToken, async (req: any, res: any) => {
    try {
        const { rating, feedbackType, comment } = req.body;
        const userId = req.user.id;

        if (!feedbackType || !comment) {
            return res.status(400).json({ error: 'Feedback type and comment are required' });
        }

        if (rating && (rating < 1 || rating > 5)) {
            return res.status(400).json({ error: 'Rating must be between 1 and 5' });
        }

        const query = `
            INSERT INTO feedback (user_id, rating, feedback_type, comment)
            VALUES ($1, $2, $3, $4)
            RETURNING id, feedback_type, rating, created_at
        `;
        const values = [userId, rating || null, feedbackType, comment];

        const result = await pool.query(query, values);

        res.status(201).json({
            success: true,
            message: 'Thank you for your valuable feedback!',
            feedback: result.rows[0]
        });
    } catch (error) {
        console.error('Error submitting feedback:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /api/help/my-submissions - Fetch user's tickets, reports, and feedback
router.get('/my-submissions', authenticateToken, async (req: any, res: any) => {
    try {
        const userId = req.user.id;

        const [tickets, problems, feedbacks] = await Promise.all([
            pool.query('SELECT id, subject as title, message as description, status, created_at, \'help\' as type FROM help_requests WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20', [userId]),
            pool.query('SELECT id, title, description, category, priority, status, created_at, \'problem\' as type FROM problem_reports WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20', [userId]),
            pool.query('SELECT id, feedback_type as title, comment as description, rating, created_at, \'feedback\' as type FROM feedback WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20', [userId])
        ]);

        const allSubmissions = [
            ...tickets.rows,
            ...problems.rows,
            ...feedbacks.rows
        ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

        res.json({
            success: true,
            submissions: allSubmissions
        });
    } catch (error) {
        console.error('Error fetching submissions:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
