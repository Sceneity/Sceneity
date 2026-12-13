/**
 * ═══════════════════════════════════════════════════════════════════════════
 *                          API SERVICES
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * Services for communicating with the backend API.
 * Each service handles a specific domain of functionality.
 * 
 * SERVICES INCLUDED:
 * ──────────────────
 * • authService         - Login, signup, authentication
 * • conversationService - Chat history and messages

 * • socketService       - Real-time WebSocket communication
 * 
 * USAGE:
 * ──────
 *   import authService from './services/authService';
 *   import { saveChat, loadChat } from './services/conversationService';
 * 
 * ═══════════════════════════════════════════════════════════════════════════
 */

// Authentication (login, signup, logout, tokens)
export { default as authService } from './authService';

// Chat conversations (save, load, delete chats)
export { default as conversationService } from './conversationService';



// Billing and credits
export { default as billingService } from './billingService';



// WebSocket real-time communication
export { default as socketService } from './socketService';
