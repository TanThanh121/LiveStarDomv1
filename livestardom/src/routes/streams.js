const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  createStream,
  getLiveStreams,
  getStreamById,
  getStreamByChannel,
  updateStream,
  endStream,
} = require('../controllers/stream/streamController');

router.post('/', authenticateToken, createStream);
router.get('/live', getLiveStreams);
router.get('/:id', getStreamById);
router.get('/channel/:id', getStreamByChannel);
router.put('/:id', authenticateToken, updateStream);
router.put('/:id/end', authenticateToken, endStream);

module.exports = router;

