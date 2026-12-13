/**
 * ═══════════════════════════════════════════════════════════════════════════
 *                          CUSTOM HOOKS
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * Reusable React hooks for common functionality.
 * 
 * HOOKS INCLUDED:
 * ───────────────
 * • useChat      - Chat state management and message handling
 * • useAgent     - AI agent state and task management
 * • useWebSocket - WebSocket connection management
 * 
 * USAGE:
 * ──────
 *   import { useChat, useAgent, useWebSocket } from './hooks';
 * 
 * ═══════════════════════════════════════════════════════════════════════════
 */

// Chat functionality hook
export { default as useChat } from './useChat';



// WebSocket connection hook
export { default as useWebSocket, ConnectionStatus } from './useWebSocket';
