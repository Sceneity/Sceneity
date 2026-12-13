import express from 'express';
import jwt from 'jsonwebtoken';
import {
    checkEmail,
    sendOTP,
    verifyOTP,
    updateProfile,
    googleAuth,
    googleCallback,
    googleToken,
    updateUserPlan,
    logout,
    login
} from '../controllers/authcontroller.js';
import { authMiddleware, requireAdmin } from '../middlewares/authMiddleware.js';
import pool from '../config/db.js';
import { JWT_EXPIRES_IN, JWT_SECRET } from '../config/auth.js';

const router = express.Router();

// ─── Public routes ───
router.post('/check-email', checkEmail);
router.post('/send-otp', sendOTP);
router.post('/verify-otp', verifyOTP);
router.post('/login', login);
router.post('/logout', logout);

// ─── Google OAuth ───
router.get('/google', googleAuth);
router.get('/google/callback', googleCallback);
router.post('/google/token', googleToken);

// ─── Protected routes ───
router.put('/profile', authMiddleware, updateProfile);

// Get current user info
router.get('/me', authMiddleware, async (req: any, res: any) => {
    try {
        const result = await pool.query(
            "SELECT id, email, subscription_tier as plan, name, role, credits, next_credit_reset_at, email_verified FROM users WHERE id = $1",
            [req.user.id]
        );
        if (result.rowCount === 0) {
            return res.status(404).json({ error: "User not found" });
        }
        const user = result.rows[0];
        const isVerified = Boolean(user.email_verified ?? true);
        const token = jwt.sign(
            { id: user.id, email: user.email, plan: user.plan, role: user.role || 'user', email_verified: isVerified },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN as any }
        );

        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                plan: user.plan,
                name: user.name,
                role: user.role || 'user',
                credits: user.credits || 0,
                nextCreditReset: user.next_credit_reset_at ? new Date(user.next_credit_reset_at).toISOString() : null,
                email_verified: isVerified,
                emailVerified: isVerified
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server_error" });
    }
});

// ─── Admin routes ───
router.get('/admin/users', authMiddleware, requireAdmin, async (req: any, res: any) => {
    try {
        const result = await pool.query(
            "SELECT id, email, subscription_tier as plan, name, role, created_at FROM users ORDER BY created_at DESC"
        );
        res.json({ users: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server_error" });
    }
});

router.put('/admin/users/:userId/role', authMiddleware, requireAdmin, async (req: any, res: any) => {
    try {
        const { userId } = req.params;
        const { role } = req.body;

        if (!role || !['user', 'admin'].includes(role)) {
            return res.status(400).json({ error: "Invalid role. Must be 'user' or 'admin'" });
        }

        const result = await pool.query(
            "UPDATE users SET role = $1 WHERE id = $2 RETURNING id, email, subscription_tier as plan, name, role",
            [role, userId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json({ user: result.rows[0], message: `User role updated to ${role}` });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server_error" });
    }
});

router.put('/admin/users/:userId/plan', authMiddleware, requireAdmin, updateUserPlan);

router.delete('/admin/users/:userId', authMiddleware, requireAdmin, async (req: any, res: any) => {
    try {
        const { userId } = req.params;

        if (parseInt(userId) === req.user.id) {
            return res.status(400).json({ error: "Cannot delete your own account" });
        }

        const result = await pool.query("DELETE FROM users WHERE id = $1 RETURNING id", [userId]);

        if (result.rowCount === 0) {
            return res.status(404).json({ error: "User not found" });
        }

        res.json({ message: "User deleted successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server_error" });
    }
});

router.get('/admin/stats', authMiddleware, requireAdmin, async (req: any, res: any) => {
    try {
        const userCount = await pool.query("SELECT COUNT(*) FROM users");
        const adminCount = await pool.query("SELECT COUNT(*) FROM users WHERE role = 'admin'");
        const verifiedCount = await pool.query("SELECT COUNT(*) FROM users WHERE email_verified = true");
        
        res.json({
            stats: {
                totalUsers: parseInt(userCount.rows[0].count),
                admins: parseInt(adminCount.rows[0].count),
                verifiedUsers: parseInt(verifiedCount.rows[0].count),
                revenue: 0
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "server_error" });
    }
});

export default router;
