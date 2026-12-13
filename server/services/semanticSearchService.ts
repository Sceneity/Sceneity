import axios from 'axios';
import dotenv from 'dotenv';
import pool from '../config/db.js';

dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';

/**
 * Ensure document_embeddings table exists
 */
export async function ensureEmbeddingsTable() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS document_embeddings (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            user_id UUID,
            document_name TEXT NOT NULL,
            chunk_index INT NOT NULL,
            chunk_text TEXT NOT NULL,
            embedding JSONB,
            metadata JSONB DEFAULT '{}'::jsonb,
            created_at TIMESTAMP DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS idx_doc_embeddings_user ON document_embeddings(user_id);
        CREATE INDEX IF NOT EXISTS idx_doc_embeddings_doc ON document_embeddings(document_name);
    `);
}

/**
 * Chunk raw text into overlapping token/character windows
 */
export function chunkText(text: any, chunkSize = 800, overlap = 150) {
    if (!text || typeof text !== 'string') return [];
    
    const clean = text.replace(/\r\n/g, '\n').trim();
    const chunks: any[] = [];
    let start = 0;

    while (start < clean.length) {
        let end = start + chunkSize;
        if (end < clean.length) {
            // Try to split on newline or period boundary
            const lastPeriod = clean.lastIndexOf('.', end);
            const lastNewline = clean.lastIndexOf('\n', end);
            const splitPoint = Math.max(lastPeriod, lastNewline);
            if (splitPoint > start + 200) {
                end = splitPoint + 1;
            }
        }

        const chunk = clean.slice(start, end).trim();
        if (chunk.length > 20) {
            chunks.push(chunk);
        }

        start += chunkSize - overlap;
    }

    return chunks;
}

/**
 * Generate 1536-dim vector embedding using OpenAI or Gemini
 */
export async function getEmbedding(text: any) {
    // 1. OpenAI text-embedding-3-small
    if (OPENAI_API_KEY) {
        try {
            const res = await axios.post(
                'https://api.openai.com/v1/embeddings',
                {
                    model: 'text-embedding-3-small',
                    input: text.slice(0, 8000),
                },
                {
                    headers: {
                        'Authorization': `Bearer ${OPENAI_API_KEY}`,
                        'Content-Type': 'application/json',
                    },
                    timeout: 30000,
                }
            );
            return res.data?.data?.[0]?.embedding || [];
        } catch (err: any) {
            console.warn('[SemanticSearch] OpenAI embedding failed:', err.message);
        }
    }

    // 2. Gemini text-embedding-004
    if (GEMINI_API_KEY) {
        try {
            const res = await axios.post(
                `https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=${GEMINI_API_KEY}`,
                {
                    model: 'models/text-embedding-004',
                    content: { parts: [{ text: text.slice(0, 8000) }] }
                },
                { timeout: 30000 }
            );
            return res.data?.embedding?.values || [];
        } catch (err: any) {
            console.warn('[SemanticSearch] Gemini embedding failed:', err.message);
        }
    }

    // 3. Fallback deterministic frequency vector (for testing/offline mode)
    return generateDeterministicVector(text, 128);
}

function generateDeterministicVector(text: any, dimensions = 128) {
    const vec = new Array(dimensions).fill(0);
    const words = text.toLowerCase().split(/\W+/);
    for (let i = 0; i < words.length; i++) {
        const word = words[i];
        if (!word) continue;
        let hash = 0;
        for (let j = 0; j < word.length; j++) {
            hash = (hash << 5) - hash + word.charCodeAt(j);
            hash |= 0;
        }
        const index = Math.abs(hash) % dimensions;
        vec[index] += 1;
    }

    // Normalize
    const magnitude = Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0)) || 1;
    return vec.map(v => v / magnitude);
}

/**
 * Compute cosine similarity between two vectors
 */
export function cosineSimilarity(vecA: any, vecB: any) {
    if (!vecA || !vecB || vecA.length === 0 || vecB.length === 0) return 0;
    const len = Math.min(vecA.length, vecB.length);
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < len; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }

    const denom = Math.sqrt(normA) * Math.sqrt(normB);
    return denom === 0 ? 0 : dotProduct / denom;
}

/**
 * Index a document for a user
 */
export async function indexDocument(userId: any, documentName: any, textContent: any, metadata: Record<string, any> = {}) {
    await ensureEmbeddingsTable();

    // Remove existing chunks for this document
    if (userId) {
        await pool.query(
            `DELETE FROM document_embeddings WHERE user_id = $1 AND document_name = $2`,
            [userId, documentName]
        );
    } else {
        await pool.query(
            `DELETE FROM document_embeddings WHERE user_id IS NULL AND document_name = $1`,
            [documentName]
        );
    }

    const chunks = chunkText(textContent);
    console.log(`[SemanticSearch] Indexing document "${documentName}" into ${chunks.length} chunks...`);

    let indexedCount = 0;
    for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        const embedding = await getEmbedding(chunk);

        await pool.query(
            `INSERT INTO document_embeddings
             (user_id, document_name, chunk_index, chunk_text, embedding, metadata)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [userId, documentName, i, chunk, JSON.stringify(embedding), JSON.stringify(metadata)]
        );
        indexedCount++;
    }

    return {
        documentName,
        chunksCount: indexedCount,
        success: true
    };
}

/**
 * Perform semantic similarity search
 */
export async function searchSimilarChunks(userId: any, query: any, limit = 5, minSimilarity = 0.4) {
    await ensureEmbeddingsTable();

    const queryEmbedding = await getEmbedding(query);

    let rows;
    if (userId) {
        const res = await pool.query(
            `SELECT id, document_name, chunk_index, chunk_text, embedding, metadata, created_at
             FROM document_embeddings
             WHERE user_id = $1 OR user_id IS NULL
             ORDER BY created_at DESC
             LIMIT 200`,
            [userId]
        );
        rows = res.rows;
    } else {
        const res = await pool.query(
            `SELECT id, document_name, chunk_index, chunk_text, embedding, metadata, created_at
             FROM document_embeddings
             ORDER BY created_at DESC
             LIMIT 200`
        );
        rows = res.rows;
    }

    const scored = rows.map((row) => {
        let embedding = row.embedding;
        if (typeof embedding === 'string') {
            try { embedding = JSON.parse(embedding); } catch { embedding = []; }
        }
        const score = cosineSimilarity(queryEmbedding, embedding);
        return {
            id: row.id,
            documentName: row.document_name,
            chunkIndex: row.chunk_index,
            text: row.chunk_text,
            metadata: row.metadata,
            score: Number(score.toFixed(4))
        };
    });

    // Sort descending by score
    scored.sort((a, b) => b.score - a.score);

    return scored
        .filter(item => item.score >= minSimilarity)
        .slice(0, limit);
}
