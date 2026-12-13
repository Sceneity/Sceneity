import express from 'express';
import { chat, getChats, saveChat, deleteChat, updateChat, clearHistory, searchConversations } from '../controllers/chatcontroller.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/chat', authMiddleware, chat);
router.get('/chats', authMiddleware, getChats); // History
router.get('/search', authMiddleware, searchConversations); // Semantic Search
router.post('/chats', authMiddleware, saveChat); // Save History
router.delete('/chats', authMiddleware, clearHistory); // Clear All History
router.patch('/chats/:id', authMiddleware, updateChat); // Update History (Rename/Move)
router.delete('/chats/:id', authMiddleware, deleteChat);

export default router;
