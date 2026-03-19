const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { auth } = require('../middleware/auth');

// All routes require authentication
router.use(auth);

// Conversation routes
router.get('/conversations', chatController.getConversations);
router.get('/conversations/:userId', chatController.getOrCreateConversation);
router.get('/conversations/:conversationId/messages', chatController.getMessages);
router.post('/conversations/:conversationId/read', chatController.markMessagesAsRead);

// Group chat routes
router.post('/conversations/group', chatController.createGroupChat);
router.put('/conversations/:conversationId/group', chatController.updateGroup);
router.post('/conversations/:conversationId/leave', chatController.leaveGroup);

// Message routes
router.post('/messages', chatController.sendMessage);
router.delete('/messages/:messageId', chatController.deleteMessage);
router.put('/messages/:messageId', chatController.editMessage);

// Reaction routes
router.post('/messages/:messageId/reactions', chatController.toggleReaction);

// Shared media
router.get('/conversations/:conversationId/media', chatController.getSharedMedia);

module.exports = router;
