/**
 * API Keys Controller
 * Handles user API key management for external access
 */

import crypto from 'crypto';
import pool from '../config/db.js';

// Generate a secure API key
const generateApiKey = () => {
    const prefix = 'ist'; // Sceneity prefix
    const key = crypto.randomBytes(32).toString('hex');
    return `${prefix}_${key}`;
};

// Hash the API key for storage
const hashApiKey = (key: string) => {
    return crypto.createHash('sha256').update(key).digest('hex');
};

/**
 * List all API keys for a user
 */
export const getApiKeys = async (req: any, res: any) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(
            `SELECT id, name, key_prefix, permissions, rate_limit, last_used_at, expires_at, enabled, created_at
             FROM api_keys 
             WHERE user_id = $1 
             ORDER BY created_at DESC`,
            [userId]
        );

        res.json({ apiKeys: result.rows });
    } catch (err) {
        console.error('Get API Keys Error:', err);
        res.status(500).json({ error: 'Failed to fetch API keys' });
    }
};

/**
 * Create a new API key
 */
export const createApiKey = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const { name, permissions = ['read', 'write'], rateLimit = 100, expiresIn } = req.body;

        if (!name || name.trim().length === 0) {
            return res.status(400).json({ error: 'API key name is required' });
        }

        // Generate the API key
        const apiKey = generateApiKey();
        const keyHash = hashApiKey(apiKey);
        const keyPrefix = apiKey.substring(0, 12) + '...'; // First 12 chars as prefix

        // Calculate expiration if provided (in days)
        let expiresAt = null;
        if (expiresIn) {
            expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + parseInt(expiresIn));
        }

        const result = await pool.query(
            `INSERT INTO api_keys (user_id, name, key_hash, key_prefix, permissions, rate_limit, expires_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING id, name, key_prefix, permissions, rate_limit, expires_at, enabled, created_at`,
            [userId, name.trim(), keyHash, keyPrefix, permissions, rateLimit, expiresAt]
        );

        // Return the full key only once - it cannot be retrieved again
        res.json({
            message: 'API key created successfully',
            apiKey: apiKey, // Full key - show only once!
            keyInfo: result.rows[0]
        });
    } catch (err) {
        console.error('Create API Key Error:', err);
        res.status(500).json({ error: 'Failed to create API key' });
    }
};

/**
 * Update an API key
 */
export const updateApiKey = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const { keyId } = req.params;
        const { name, permissions, rateLimit, enabled } = req.body;

        // Build update query dynamically
        const updates: any[] = [];
        const values = [keyId, userId];
        let paramIndex = 3;

        if (name !== undefined) {
            updates.push(`name = $${paramIndex++}`);
            values.push(name.trim());
        }
        if (permissions !== undefined) {
            updates.push(`permissions = $${paramIndex++}`);
            values.push(permissions);
        }
        if (rateLimit !== undefined) {
            updates.push(`rate_limit = $${paramIndex++}`);
            values.push(rateLimit);
        }
        if (enabled !== undefined) {
            updates.push(`enabled = $${paramIndex++}`);
            values.push(enabled);
        }

        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }

        const result = await pool.query(
            `UPDATE api_keys 
             SET ${updates.join(', ')}
             WHERE id = $1 AND user_id = $2
             RETURNING id, name, key_prefix, permissions, rate_limit, expires_at, enabled`,
            values
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'API key not found' });
        }

        res.json({ message: 'API key updated', apiKey: result.rows[0] });
    } catch (err) {
        console.error('Update API Key Error:', err);
        res.status(500).json({ error: 'Failed to update API key' });
    }
};

/**
 * Delete an API key
 */
export const deleteApiKey = async (req: any, res: any) => {
    try {
        const userId = req.user.id;
        const { keyId } = req.params;

        const result = await pool.query(
            'DELETE FROM api_keys WHERE id = $1 AND user_id = $2 RETURNING id',
            [keyId, userId]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'API key not found' });
        }

        res.json({ message: 'API key deleted successfully' });
    } catch (err) {
        console.error('Delete API Key Error:', err);
        res.status(500).json({ error: 'Failed to delete API key' });
    }
};

/**
 * Validate an API key (for external API access)
 */
export const validateApiKey = async (apiKey: string) => {
    try {
        if (!apiKey || !apiKey.startsWith('ist_')) {
            return { valid: false, error: 'Invalid API key format' };
        }

        const keyHash = hashApiKey(apiKey);

        const result = await pool.query(
            `SELECT ak.*, u.id as user_id, u.email, u.subscription_tier, u.role
             FROM api_keys ak
             JOIN users u ON ak.user_id = u.id
             WHERE ak.key_hash = $1 AND ak.enabled = true`,
            [keyHash]
        );

        if (result.rowCount === 0) {
            return { valid: false, error: 'API key not found or disabled' };
        }

        const key = result.rows[0];

        // Check expiration
        if (key.expires_at && new Date(key.expires_at) < new Date()) {
            return { valid: false, error: 'API key has expired' };
        }

        // Update last used timestamp
        await pool.query(
            'UPDATE api_keys SET last_used_at = NOW() WHERE id = $1',
            [key.id]
        );

        return {
            valid: true,
            user: {
                id: key.user_id,
                email: key.email,
                plan: key.subscription_tier,
                role: key.role
            },
            permissions: key.permissions,
            rateLimit: key.rate_limit
        };
    } catch (err) {
        console.error('Validate API Key Error:', err);
        return { valid: false, error: 'Validation failed' };
    }
};

export default {
    getApiKeys,
    createApiKey,
    updateApiKey,
    deleteApiKey,
    validateApiKey
};
