import express from 'express';
import { indexDocument, searchSimilarChunks } from '../services/semanticSearchService.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import pool from '../config/db.js';

const router = express.Router();

// Semantic search endpoint
router.post('/semantic', async (req: any, res: any) => {
    try {
        const { query, limit = 5, minSimilarity = 0.3 } = req.body;
        const userId = req.user?.id || null;

        if (!query || typeof query !== 'string') {
            return res.status(400).json({ error: 'Query string is required' });
        }

        const results = await searchSimilarChunks(userId, query, Number(limit) || 5, Number(minSimilarity) || 0.3);

        return res.json({
            success: true,
            query,
            count: results.length,
            results
        });
    } catch (err: any) {
        console.error('Semantic search error:', err);
        return res.status(500).json({ error: `Search failed: ${err.message}` });
    }
});

// Index document endpoint
router.post('/index-document', async (req: any, res: any) => {
    try {
        const { documentName, textContent, metadata = {} } = req.body;
        const userId = req.user?.id || null;

        if (!documentName || !textContent) {
            return res.status(400).json({ error: 'documentName and textContent are required' });
        }

        const result = await indexDocument(userId, documentName, textContent, metadata);

        return res.status(201).json({
            ...result,
            success: true
        });
    } catch (err: any) {
        console.error('Document indexing error:', err);
        return res.status(500).json({ error: `Indexing failed: ${err.message}` });
    }
});

// List indexed documents
router.get('/documents', async (req: any, res: any) => {
    try {
        const userId = req.user?.id || null;
        let result;
        if (userId) {
            result = await pool.query(
                `SELECT document_name, COUNT(*) as chunk_count, MIN(created_at) as indexed_at
                 FROM document_embeddings
                 WHERE user_id = $1 OR user_id IS NULL
                 GROUP BY document_name
                 ORDER BY indexed_at DESC`,
                [userId]
            );
        } else {
            result = await pool.query(
                `SELECT document_name, COUNT(*) as chunk_count, MIN(created_at) as indexed_at
                 FROM document_embeddings
                 GROUP BY document_name
                 ORDER BY indexed_at DESC`
            );
        }

        return res.json({
            success: true,
            documents: result.rows
        });
    } catch (err: any) {
        console.error('List documents error:', err);
        return res.status(500).json({ error: `Failed to list documents: ${err.message}` });
    }
});

// Delete document embeddings
router.delete('/documents/:documentName', async (req: any, res: any) => {
    try {
        const { documentName } = req.params;
        const userId = req.user?.id || null;

        if (userId) {
            await pool.query(
                `DELETE FROM document_embeddings WHERE document_name = $1 AND (user_id = $2 OR user_id IS NULL)`,
                [documentName, userId]
            );
        } else {
            await pool.query(
                `DELETE FROM document_embeddings WHERE document_name = $1`,
                [documentName]
            );
        }

        return res.json({ success: true, message: `Deleted embeddings for "${documentName}"` });
    } catch (err: any) {
        console.error('Delete document error:', err);
        return res.status(500).json({ error: `Failed to delete document: ${err.message}` });
    }
});

export default router;
