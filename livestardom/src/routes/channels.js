const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  listChannels,
  getChannelById,
  getChannelByCustomURL,
  createChannel,
  updateChannel,
  deleteChannel,
} = require('../controllers/channel/channelController');

// Public routes
router.get('/', listChannels);
router.get('/@:customURL', getChannelByCustomURL);
router.get('/:id', getChannelById);

// Protected routes
router.post('/', authenticateToken, createChannel);
router.put('/:id', authenticateToken, updateChannel);
router.delete('/:id', authenticateToken, deleteChannel);

module.exports = router;