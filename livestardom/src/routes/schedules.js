const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { getUpcoming, getByChannel, getById, create } = require('../controllers/schedule/scheduleController');

router.get('/upcoming', getUpcoming);
router.get('/channel/:id', getByChannel);
router.get('/:id', getById);
router.post('/', authenticateToken, create);

module.exports = router;

