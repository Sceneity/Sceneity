import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import dotenv from 'dotenv';
import { JWT_SECRET } from '../config/auth.js';
dotenv.config();

const allowQueryToken = process.env.NODE_ENV !== 'production';


// Basic auth middleware - verifies token and attaches user to request
export async function authMiddleware(req: any, res: any, next: any) {
    let token = null;
    const auth = req.headers.authorization;

    if (auth) {
        const parts = auth.split(" ");
        if (parts.length === 2) token = parts[1];
    } else if (req.cookies && req.cookies.token) {
        token = req.cookies.token;
    } else if (allowQueryToken && req.query.token) {
        token = req.query.token;
    }

    if (!token) return res.status(401).json({ error: "missing_authorization" });
    try {
        const decoded = jwt.verify(token, JWT_SECRET) as Record<string, any>;

        // Verify user exists in DB (essential after DB resets or bans)
        const userRes = await pool.query(
            'SELECT id, role, subscription_tier as plan, email_verified FROM users WHERE id = $1 AND deleted_at IS NULL',
            [decoded.id]
        );

        if (userRes.rowCount === 0) {
            return res.status(401).json({ error: "user_not_found" });
        }

        const user = userRes.rows[0];

        // Attach fresh user data
        req.user = {
            id: user.id,
            email: decoded.email, // Keep email from token or fetch from DB if needed
            role: user.role || 'user',
            plan: user.plan || 'free',
            email_verified: Boolean(user.email_verified ?? true),
            emailVerified: Boolean(user.email_verified ?? true)
        };
        next();
    } catch (err: any) {
        console.error('Auth Middleware Error:', err.message);
        return res.status(401).json({ error: "invalid_token" });
    }
}

// Alias for authMiddleware - used in agent routes
export const authenticateToken = authMiddleware;

// Optional auth - allows unauthenticated requests but attaches user if token present
export async function optionalAuth(req: any, res: any, next: any) {
    let token = null;
    const auth = req.headers.authorization;

    if (auth) {
        const parts = auth.split(" ");
        if (parts.length === 2) token = parts[1];
    } else if (req.cookies && req.cookies.token) {
        token = req.cookies.token;
    } else if (allowQueryToken && req.query.token) {
        token = req.query.token;
    }

    if (!token) {
        req.user = null;
        return next();
    }
    try {
        const decoded = jwt.verify(token, JWT_SECRET) as Record<string, any>;
        const userRes = await pool.query(
            'SELECT id, role, subscription_tier as plan, email_verified FROM users WHERE id = $1 AND deleted_at IS NULL',
            [decoded.id]
        );

        if ((userRes.rowCount ?? 0) > 0) {
            const user = userRes.rows[0];
            req.user = {
                id: user.id,
                email: decoded.email,
                role: user.role || 'user',
                plan: user.plan || 'free',
                email_verified: Boolean(user.email_verified ?? true),
                emailVerified: Boolean(user.email_verified ?? true)
            };
        } else {
            req.user = null;
        }
    } catch (err) {
        req.user = null;
    }

    next();
}

// Role-based middleware - checks if user has required role
export function requireRole(...allowedRoles: any[]) {
    return (req: any, res: any, next: any) => {
        if (!req.user) {
            return res.status(401).json({ error: "unauthorized", message: "Authentication required" });
        }

        const userRole = req.user.role || 'user';
        if (!allowedRoles.includes(userRole)) {
            return res.status(403).json({
                error: "forbidden",
                message: `Access denied. Required role: ${allowedRoles.join(' or ')}`
            });
        }

        next();
    };
}

// Admin-only middleware - shorthand for requireRole('admin')
export function requireAdmin(req: any, res: any, next: any) {
    if (!req.user) {
        return res.status(401).json({ error: "unauthorized", message: "Authentication required" });
    }

    if (req.user.role !== 'admin') {
        return res.status(403).json({
            error: "forbidden",
            message: "Admin access required"
        });
    }

    next();
}

// Check if user is admin (utility function)
export function isAdmin(req: any) {
    return req.user && req.user.role === 'admin';
}

