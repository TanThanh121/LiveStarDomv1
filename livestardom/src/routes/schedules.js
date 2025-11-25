const express = require('express');
const router = express.Router();
const { getUpcoming, getByChannel, getById } = require('../controllers/schedule/scheduleController');

router.get('/upcoming', getUpcoming);
router.get('/channel/:id', getByChannel);
router.get('/:id', getById);

module.exports = router;

