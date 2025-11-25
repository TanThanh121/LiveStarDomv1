const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getStreamMessages, getUserMessages, postMessage, highlightMessage, deleteMessage, deleteUserMessages } = require('../controllers/chat/chatController');

router.get('/stream/:id', getStreamMessages);
router.get('/stream/:id/user/:userId', getUserMessages);
router.post('/stream/:id', authenticateToken, postMessage);
router.put('/:id/highlight', authenticateToken, highlightMessage);
router.delete('/:id', authenticateToken, deleteMessage);
router.delete('/stream/:id/user/:userId', authenticateToken, deleteUserMessages);

module.exports = router;

