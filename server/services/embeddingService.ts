
import OpenAI from 'openai';
import pool from '../config/db.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const embeddingsEnabled = process.env.ENABLE_EMBEDDINGS !== 'false';

let hasPgVector: boolean | null = null;

/**
 * Detect if pgvector is available and enabled
 */
async function detectPgVector() {
  if (hasPgVector !== null) return hasPgVector;
  try {
    const res = await pool.query("SELECT 1 FROM pg_extension WHERE extname = 'vector'");
    hasPgVector = (res.rowCount ?? 0) > 0;
    console.log(`[EmbeddingService] pgvector detected: ${hasPgVector}`);
    return hasPgVector;
  } catch (err) {
    hasPgVector = false;
    return false;
  }
}

/**
 * Generate embedding for a given text
 */
export async function generateEmbedding(text: any) {
  if (!embeddingsEnabled) return null;

  try {
    const response = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: text,
      encoding_format: "float",
    });
    return response.data[0]?.embedding ?? null;
  } catch (error: any) {
    console.warn("Embedding skipped:", error.status || error.code || "", error.message);
    return null;
  }
}

/**
 * Index a message for long-term vector search
 */
export async function indexMessage(userId: any, chatId: any, messageId: any, content: any) {
  try {
    if (!content || content.length < 5) return;

    const embedding = await generateEmbedding(content);
    if (!embedding) return;

    await pool.query(
      'INSERT INTO message_embeddings (message_id, chat_id, user_id, content, embedding) VALUES ($1, $2, $3, $4, $5)',
      [messageId, chatId, userId, content, embedding]
    );
  } catch (error: any) {
    console.error("Message indexing failed:", error.message);
  }
}

/**
 * Search for similar messages using vector cosine similarity
 */
export async function searchMessages(userId: any, queryText: any, limit = 10) {
  try {
    const queryEmbedding = await generateEmbedding(queryText);
    if (!queryEmbedding) return [];

    const isVectorEnabled = await detectPgVector();
    
    let query;
    if (isVectorEnabled) {
      // Use pgvector cosine distance operator <=> (1 - cosine similarity)
      query = `
        SELECT message_id, chat_id, content, (1 - (embedding <=> $1)) as similarity 
        FROM message_embeddings 
        WHERE user_id = $2 
        ORDER BY embedding <=> $1 
        LIMIT $3
      `;
    } else {
      // Use manual fallback function
      query = `
        SELECT message_id, chat_id, content, cosine_similarity(embedding, $1) as similarity 
        FROM message_embeddings 
        WHERE user_id = $2 
        ORDER BY similarity DESC 
        LIMIT $3
      `;
    }

    const res = await pool.query(query, [queryEmbedding, userId, limit]);
    return res.rows;
  } catch (error: any) {
    console.error("Vector search failed:", error.message);
    return [];
  }
}
