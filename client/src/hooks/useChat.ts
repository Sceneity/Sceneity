/**
 * useChat Hook - React hook for managing chat state and interactions
 */

import { useState, useCallback, useRef } from 'react';
import {
    sendMessage,
    sendMessageStream,
    loadMessages,
    createConversation,
    generateSessionId,
    type ArtifactInput,
    type ConversationContext
} from '../services/conversationService';

export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    artifacts?: ArtifactInput[];
    next_actions?: unknown[];
    timestamp: string;
    isThinking?: boolean;
    isError?: boolean;
}

export interface UseChatOptions {
    conversationId?: string | null;
    streaming?: boolean;
    onError?: (err: unknown) => void;
    onMessageStart?: () => void;
    onMessageComplete?: (response: unknown) => void;
}

interface RawConversationMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    metadata?: { artifacts?: ArtifactInput[] };
    created_at: string;
}

function getLastAssistantIndex(list: ChatMessage[]): number {
    for (let i = list.length - 1; i >= 0; i--) {
        if (list[i]?.role === 'assistant') return i;
    }
    return -1;
}

export function useChat(options: UseChatOptions = {}) {
    const {
        conversationId: initialConversationId = null,
        streaming = true,
        onError,
        onMessageStart,
        onMessageComplete
    } = options;

    // State
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [conversationId, setConversationId] = useState<string | null>(initialConversationId);
    const [isGenerating, setIsGenerating] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    // Refs
    const abortControllerRef = useRef<AbortController | null>(null);
    const sessionIdRef = useRef<string>(generateSessionId());

    /**
     * Load existing conversation
     */
    const loadConversation = useCallback(async (convId: string) => {
        try {
            const result = await loadMessages(convId);
            if (result.success && result.messages) {
                setMessages((result.messages as RawConversationMessage[]).map(msg => ({
                    id: msg.id,
                    role: msg.role,
                    content: msg.content,
                    artifacts: msg.metadata?.artifacts || [],
                    timestamp: msg.created_at
                })));
                setConversationId(convId);
            }
            return result;
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to load conversation';
            setError(message);
            onError?.(err);
            return { success: false, error: message };
        }
    }, [onError]);

    /**
     * Send a message
     */
    const send = useCallback(async (content: string, context: ConversationContext = {}) => {
        if (!content.trim() || isGenerating) return;

        setError(null);
        setIsGenerating(true);
        onMessageStart?.();

        // Add user message
        const userMessage: ChatMessage = {
            id: `msg_${Date.now()}_user`,
            role: 'user',
            content: content.trim(),
            timestamp: new Date().toISOString()
        };

        // Add thinking indicator
        const thinkingMessage: ChatMessage = {
            id: `msg_${Date.now()}_thinking`,
            role: 'assistant',
            content: '',
            isThinking: true,
            timestamp: new Date().toISOString()
        };

        setMessages(prev => [...prev, userMessage, thinkingMessage]);

        try {
            const requestContext: ConversationContext & { conversationId?: string | null } = {
                sessionId: sessionIdRef.current,
                conversationId,
                previousMessages: messages.slice(-10),
                ...context
            };

            let response: {
                success: boolean;
                message?: string;
                artifacts?: ArtifactInput[];
                next_actions?: unknown[];
                error?: string;
            };

            if (streaming) {
                // Stream response
                let fullContent = '';

                response = await sendMessageStream(
                    content.trim(),
                    requestContext,
                    (chunk) => {
                        if (chunk.type === 'content') {
                            fullContent = chunk.full;
                            setMessages(prev => {
                                const updated = [...prev];
                                const thinkingIdx = updated.findIndex(m => m.isThinking);
                                if (thinkingIdx >= 0 && updated[thinkingIdx]) {
                                    updated[thinkingIdx] = {
                                        ...updated[thinkingIdx],
                                        content: fullContent,
                                        isThinking: false
                                    } as ChatMessage;
                                }
                                return updated;
                            });
                        } else if (chunk.type === 'artifact') {
                            setMessages(prev => {
                                const updated = [...prev];
                                const lastAssistant = getLastAssistantIndex(updated);
                                if (lastAssistant >= 0 && updated[lastAssistant]) {
                                    updated[lastAssistant] = {
                                        ...updated[lastAssistant],
                                        artifacts: [
                                            ...(updated[lastAssistant].artifacts || []),
                                            chunk.artifact
                                        ]
                                    } as ChatMessage;
                                }
                                return updated;
                            });
                        }
                    }
                );
            } else {
                // Non-streaming response
                response = await sendMessage(content.trim(), requestContext);
            }

            // Update final message
            if (response.success) {
                setMessages(prev => {
                    const updated = [...prev];
                    const thinkingIdx = updated.findIndex(m => m.isThinking);
                    if (thinkingIdx >= 0) {
                        updated[thinkingIdx] = {
                            id: `msg_${Date.now()}_assistant`,
                            role: 'assistant',
                            content: response.message || '',
                            artifacts: response.artifacts || [],
                            next_actions: response.next_actions || [],
                            timestamp: new Date().toISOString(),
                            isThinking: false
                        };
                    }
                    return updated;
                });

                onMessageComplete?.(response);
            } else {
                throw new Error(response.error || 'Failed to get response');
            }

        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to send message';
            setError(message);
            onError?.(err);

            // Remove thinking message and add error
            setMessages(prev => {
                const updated = prev.filter(m => !m.isThinking);
                updated.push({
                    id: `msg_${Date.now()}_error`,
                    role: 'assistant',
                    content: `Sorry, I encountered an error: ${message}`,
                    isError: true,
                    timestamp: new Date().toISOString()
                });
                return updated;
            });
        } finally {
            setIsGenerating(false);
        }
    }, [conversationId, messages, isGenerating, streaming, onError, onMessageStart, onMessageComplete]);

    /**
     * Stop generation
     */
    const stop = useCallback(() => {
        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
            abortControllerRef.current = null;
        }
        setIsGenerating(false);

        // Update thinking message
        setMessages(prev =>
            prev.map(m => m.isThinking ? { ...m, isThinking: false, content: m.content || '(Generation stopped)' } : m)
        );
    }, []);

    /**
     * Retry last message
     */
    const retry = useCallback(async () => {
        const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
        if (lastUserMessage) {
            // Remove last assistant message
            setMessages(prev => {
                const lastAssistantIdx = getLastAssistantIndex(prev);
                if (lastAssistantIdx >= 0) {
                    return prev.slice(0, lastAssistantIdx);
                }
                return prev;
            });

            await send(lastUserMessage.content);
        }
    }, [messages, send]);

    /**
     * Clear conversation
     */
    const clear = useCallback(() => {
        setMessages([]);
        sessionIdRef.current = generateSessionId();
        setConversationId(null);
        setError(null);
    }, []);

    /**
     * Start new conversation
     */
    const startNew = useCallback(async (title = 'New Chat') => {
        clear();
        const result = await createConversation(title);
        if (result.success && result.conversation) {
            setConversationId(result.conversation.id);
        }
        return result;
    }, [clear]);

    return {
        // State
        messages,
        conversationId,
        isGenerating,
        error,
        sessionId: sessionIdRef.current,

        // Actions
        send,
        stop,
        retry,
        clear,
        startNew,
        loadConversation,

        // Setters
        setMessages,
        setConversationId
    };
}

export default useChat;
