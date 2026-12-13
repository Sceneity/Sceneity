/**
 * Conversation Service - AI Conversation Format Handler
 * Implements the Manus-style conversation format with proper request/response handling
 */

import apiClient from './apiClient';
import { API_BASE } from '../utils/api';

export interface ConversationContext {
    sessionId?: string;
    userId?: string | null;
    page?: string;
    language?: string;
    goal?: string;
    projectId?: string | null;
    previousMessages?: unknown[];
    attachments?: unknown[];
    metadata?: Record<string, unknown>;
}

export interface ArtifactInput {
    id?: string;
    type?: string;
    language?: string | null;
    title?: string | null;
    content?: string;
    metadata?: Record<string, unknown>;
}

export interface RawAIResponse {
    type?: string;
    message?: string;
    content?: string;
    artifacts?: ArtifactInput[];
    next_actions?: unknown[];
    thought?: unknown;
    plan?: unknown;
    tools_used?: unknown[];
    model?: string;
    tokens?: unknown;
    duration?: number | null;
    timestamp?: string;
}

export type StreamChunk =
    | { type: 'content'; content: string; full: string }
    | { type: 'artifact'; artifact: ArtifactInput }
    | { type: 'done'; data: unknown };

function extractApiError(error: unknown): string {
    const err = error as { response?: { data?: { error?: string } }; message?: string };
    return err?.response?.data?.error || err?.message || 'Unknown error';
}

/**
 * Generate a unique session ID
 */
export function generateSessionId(): string {
    return crypto.randomUUID ? crypto.randomUUID() :
        'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
            const r = Math.random() * 16 | 0;
            return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
        });
}

/**
 * Create a conversation request in Manus format
 * @param message - User message
 * @param context - Additional context
 * @returns Formatted request
 */
export function createConversationRequest(message: string, context: ConversationContext = {}) {
    return {
        session_id: context.sessionId || generateSessionId(),
        user_id: context.userId || null,
        message: message,
        context: {
            page: context.page || 'chat',
            language: context.language || 'en',
            goal: context.goal || detectGoal(message),
            project_id: context.projectId || null,
            previous_messages: context.previousMessages || [],
            attachments: context.attachments || [],
            metadata: context.metadata || {}
        },
        timestamp: new Date().toISOString()
    };
}

/**
 * Detect the goal type from message content
 */
function detectGoal(message: string): string {
    const lowerMessage = message.toLowerCase();

    if (lowerMessage.includes('fix') || lowerMessage.includes('debug') || lowerMessage.includes('error')) {
        return 'debug';
    }

    if (lowerMessage.includes('explain') || lowerMessage.includes('how')) {
        return 'explain';
    }

    if (lowerMessage.includes('optimize') || lowerMessage.includes('improve')) {
        return 'optimize';
    }

    return 'general';
}

/**
 * Parse AI response into structured format
 * @param response - Raw AI response
 * @returns Parsed response
 */
export function parseAIResponse(response: RawAIResponse) {
    return {
        type: response.type || 'assistant',
        message: response.message || response.content || '',
        artifacts: parseArtifacts(response.artifacts || []),
        next_actions: response.next_actions || [],
        thought: response.thought || null,
        plan: response.plan || null,
        tools_used: response.tools_used || [],
        metadata: {
            model: response.model || 'unknown',
            tokens: response.tokens || null,
            duration: response.duration || null,
            timestamp: response.timestamp || new Date().toISOString()
        }
    };
}

/**
 * Parse artifacts from response
 */
function parseArtifacts(artifacts: ArtifactInput[]) {
    return artifacts.map(artifact => ({
        id: artifact.id || generateSessionId(),
        type: artifact.type || 'text', // code, image, file, chart, react, html
        language: artifact.language || null,
        title: artifact.title || null,
        content: artifact.content || '',
        metadata: artifact.metadata || {}
    }));
}

/**
 * Get auth headers (retained for streaming function only)
 */
function getHeaders() {
    return {
        'Content-Type': 'application/json'
    };
}

// ═══════════════════════════════════════════════════════════
// CONVERSATION API
// ═══════════════════════════════════════════════════════════

/**
 * Send a chat message to the AI
 * @param {string} message - User message
 * @param {object} options - Options (sessionId, context, stream)
 * @returns {Promise<object>} - AI response
 */
export async function sendMessage(message: string, options: ConversationContext = {}) {
    try {
        const request = createConversationRequest(message, options);

        const response = await apiClient.post('/chat/send', request);

        return {
            success: true,
            ...parseAIResponse(response.data)
        };
    } catch (error) {
        console.error('Send message error:', error);
        return {
            success: false,
            error: extractApiError(error)
        };
    }
}

/**
 * Send a message with streaming response
 * Uses raw fetch() because axios doesn't support browser ReadableStream
 * @param message - User message
 * @param options - Options
 * @param onChunk - Callback for each chunk
 * @returns Final response
 */
export async function sendMessageStream(
    message: string,
    options: ConversationContext = {},
    onChunk?: (chunk: StreamChunk) => void
) {
    try {
        const request = createConversationRequest(message, options);

        const response = await fetch(`${API_BASE}/chat/stream`, {
            method: 'POST',
            headers: getHeaders(),
            credentials: 'include',
            body: JSON.stringify(request)
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        if (!response.body) {
            throw new Error('Response body is empty');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullContent = '';
        const artifacts: ArtifactInput[] = [];

        while (true) {
            const { done, value } = await reader.read();

            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    try {
                        const data = JSON.parse(line.slice(6)) as { type?: string; content?: string; artifact?: ArtifactInput };

                        if (data.type === 'content' && data.content) {
                            fullContent += data.content;
                            onChunk?.({ type: 'content', content: data.content, full: fullContent });
                        } else if (data.type === 'artifact' && data.artifact) {
                            artifacts.push(data.artifact);
                            onChunk?.({ type: 'artifact', artifact: data.artifact });
                        } else if (data.type === 'done') {
                            onChunk?.({ type: 'done', data });
                        }
                    } catch {
                        // Ignore parse errors for partial chunks
                    }
                }
            }
        }

        return {
            success: true,
            type: 'assistant',
            message: fullContent,
            artifacts
        };
    } catch (error) {
        console.error('Stream message error:', error);
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Stream failed'
        };
    }
}



// ═══════════════════════════════════════════════════════════
// CONVERSATION HISTORY
// ═══════════════════════════════════════════════════════════

/**
 * Load conversation history
 */
export async function loadConversations(limit = 50) {
    try {
        const response = await apiClient.get('/chat/conversations', { params: { limit } });
        return response.data;
    } catch (error) {
        return { success: false, error: extractApiError(error), conversations: [] };
    }
}

/**
 * Load messages for a conversation
 */
export async function loadMessages(conversationId: string) {
    try {
        const response = await apiClient.get(`/chat/conversations/${conversationId}/messages`);
        return response.data;
    } catch (error) {
        return { success: false, error: extractApiError(error), messages: [] };
    }
}

/**
 * Create a new conversation
 */
export async function createConversation(title = 'New Chat', projectId: string | null = null) {
    try {
        const response = await apiClient.post('/chat/conversations', { title, project_id: projectId });
        return response.data;
    } catch (error) {
        return { success: false, error: extractApiError(error) };
    }
}

/**
 * Update conversation
 */
export async function updateConversation(conversationId: string, updates: Record<string, unknown>) {
    try {
        const response = await apiClient.patch(`/chat/conversations/${conversationId}`, updates);
        return response.data;
    } catch (error) {
        return { success: false, error: extractApiError(error) };
    }
}

/**
 * Delete conversation
 */
export async function deleteConversation(conversationId: string) {
    try {
        const response = await apiClient.delete(`/chat/conversations/${conversationId}`);
        return response.data;
    } catch (error) {
        return { success: false, error: extractApiError(error) };
    }
}

// ═══════════════════════════════════════════════════════════
// EXPORTS
// ═══════════════════════════════════════════════════════════

export default {
    // Helpers
    generateSessionId,
    createConversationRequest,
    parseAIResponse,

    // Messages
    sendMessage,
    sendMessageStream,

    // Conversations
    loadConversations,
    loadMessages,
    createConversation,
    updateConversation,
    deleteConversation
};
